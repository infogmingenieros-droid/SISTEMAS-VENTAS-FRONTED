import { esErrorApi, leerJson } from "@/api/errores";
import type { MotivoCierre } from "@/sesion/canal";
import type { ColaDeRenovacion } from "@/sesion/cola-renovacion";

/** Traduce el `codigo` de un 401 del backend al motivo de cierre de la sesión. */
export function motivoDeCierre(codigo: string): MotivoCierre {
  switch (codigo) {
    case "SESION_EXPIRADA":
      return "expirada";
    case "SESION_REVOCADA":
      return "revocada";
    case "USUARIO_INACTIVO":
      return "inactivo";
    default:
      return "invalida";
  }
}

export interface OpcionesTransporte {
  cola: Pick<ColaDeRenovacion, "obtener" | "renovar">;
  /** Se invoca cuando el backend da la sesión por terminada (401 sin posibilidad de renovar). */
  alTerminar: (motivo: MotivoCierre) => void;
}

async function codigoDeError(respuesta: Response): Promise<string> {
  const cuerpo = await leerJson(respuesta.clone());
  if (typeof cuerpo === "object" && cuerpo !== null && "codigo" in cuerpo) {
    return String(cuerpo.codigo);
  }
  return "";
}

/**
 * `fetch` autenticado para el cliente de la API:
 * 1. espera un token vigente (si venció, se suma a la cola de renovación);
 * 2. si el backend responde 401 TOKEN_EXPIRADO (relojes desfasados), renueva y reintenta UNA vez;
 * 3. cualquier otro 401 termina la sesión en todas las pestañas.
 */
export function crearFetchConSesion({ cola, alTerminar }: OpcionesTransporte) {
  async function conToken(obtener: () => Promise<string>): Promise<string> {
    try {
      return await obtener();
    } catch (error) {
      if (esErrorApi(error) && error.estado === 401) {
        alTerminar(motivoDeCierre(error.codigo));
      }
      throw error;
    }
  }

  return async function fetchConSesion(peticion: Request): Promise<Response> {
    const reintento = peticion.clone();
    const token = await conToken(() => cola.obtener());
    peticion.headers.set("Authorization", `Bearer ${token}`);
    const respuesta = await globalThis.fetch(peticion);
    if (respuesta.status !== 401) {
      return respuesta;
    }

    const codigo = await codigoDeError(respuesta);
    if (codigo !== "TOKEN_EXPIRADO") {
      alTerminar(motivoDeCierre(codigo));
      return respuesta;
    }

    const renovado = await conToken(() => cola.renovar(token));
    reintento.headers.set("Authorization", `Bearer ${renovado}`);
    const segunda = await globalThis.fetch(reintento);
    if (segunda.status === 401) {
      alTerminar(motivoDeCierre(await codigoDeError(segunda)));
    }
    return segunda;
  };
}
