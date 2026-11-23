import createClient from "openapi-fetch";
import { ORIGEN_API } from "@/api/configuracion";
import type { paths, SesionIniciada } from "@/api/esquema";
import { resultado } from "@/api/resultado";
import { AlmacenToken } from "@/sesion/almacen-token";
import { bloqueoEntrePestanas } from "@/sesion/bloqueo";
import { crearCanal, type MotivoCierre } from "@/sesion/canal";
import { ColaDeRenovacion } from "@/sesion/cola-renovacion";
import { crearFetchConSesion } from "@/sesion/transporte";

/**
 * Piezas de la sesión compartidas por toda la aplicación (una por pestaña).
 *
 * Los endpoints de /auth viajan con la cookie httpOnly de refresco (`credentials: include`)
 * y NO pasan por `fetchConSesion`; todos los demás usan el token de acceso en memoria.
 */
const clienteAuth = createClient<paths, "application/json">({
  baseUrl: ORIGEN_API,
  credentials: "include",
  fetch: (peticion) => globalThis.fetch(peticion),
});

export const almacenToken = new AlmacenToken();
const canal = crearCanal();
const bloqueo = bloqueoEntrePestanas("gm-ventas:sesion");

export const colaRenovacion = new ColaDeRenovacion({
  almacen: almacenToken,
  bloqueo,
  solicitarRenovacion: () => resultado(clienteAuth.POST("/api/v1/auth/refrescar")),
  difundir: (valor, expiraEn) => canal.publicar({ tipo: "token", valor, expiraEn }),
});

type OyenteCierre = (motivo: MotivoCierre) => void;
const oyentesCierre = new Set<OyenteCierre>();
const oyentesInicioRemoto = new Set<() => void>();

function cerrarLocalmente(motivo: MotivoCierre, difundir: boolean): void {
  almacenToken.limpiar();
  if (difundir) {
    canal.publicar({ tipo: "cierre", motivo });
  }
  for (const oyente of oyentesCierre) {
    oyente(motivo);
  }
}

canal.escuchar((mensaje) => {
  if (mensaje.tipo === "token") {
    const habiaSesion = almacenToken.vigente(0) !== null;
    almacenToken.fijar(mensaje.valor, mensaje.expiraEn);
    if (!habiaSesion) {
      for (const oyente of oyentesInicioRemoto) {
        oyente();
      }
    }
  } else {
    cerrarLocalmente(mensaje.motivo, false);
  }
});

/** Avisa cuando la sesión termina (en esta pestaña o en otra). Devuelve la baja. */
export function alCerrarSesion(oyente: OyenteCierre): () => void {
  oyentesCierre.add(oyente);
  return () => oyentesCierre.delete(oyente);
}

/** Avisa cuando otra pestaña inicia sesión mientras esta no tenía una. */
export function alIniciarEnOtraPestana(oyente: () => void): () => void {
  oyentesInicioRemoto.add(oyente);
  return () => oyentesInicioRemoto.delete(oyente);
}

export const fetchConSesion = crearFetchConSesion({
  cola: colaRenovacion,
  alTerminar: (motivo) => cerrarLocalmente(motivo, true),
});

/** Inicia sesión (serializado con las renovaciones de otras pestañas). */
export function iniciarSesion(usuario: string, clave: string): Promise<SesionIniciada> {
  return bloqueo(async () => {
    const sesion = await resultado(
      clienteAuth.POST("/api/v1/auth/login", { body: { usuario, clave } }),
    );
    const expiraEn = almacenToken.fijarEmitido(sesion.access_token, sesion.expires_in);
    canal.publicar({ tipo: "token", valor: sesion.access_token, expiraEn });
    return sesion;
  });
}

/** Cierra la sesión en el backend y en todas las pestañas, aunque el backend no responda. */
export async function cerrarSesion(): Promise<void> {
  try {
    await bloqueo(() => resultado(clienteAuth.POST("/api/v1/auth/logout")));
  } finally {
    cerrarLocalmente("cerrada", true);
  }
}
