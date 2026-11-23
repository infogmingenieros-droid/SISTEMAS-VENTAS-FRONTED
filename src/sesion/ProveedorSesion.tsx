import { useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  type ReactNode,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { api, resultado } from "@/api/cliente";
import { ErrorApi, esErrorApi } from "@/api/errores";
import type { PerfilUsuario } from "@/api/esquema";
import type { MotivoCierre } from "@/sesion/canal";
import {
  alCerrarSesion,
  alIniciarEnOtraPestana,
  cerrarSesion,
  colaRenovacion,
  iniciarSesion,
} from "@/sesion/instancia";
import { motivoDeCierre } from "@/sesion/transporte";

export type EstadoSesion =
  | { estado: "verificando" }
  | { estado: "sin_conexion"; error: ErrorApi }
  | { estado: "anonima"; motivo: MotivoCierre | null }
  | { estado: "activa"; perfil: PerfilUsuario };

export interface ValorSesion {
  sesion: EstadoSesion;
  iniciar: (usuario: string, clave: string) => Promise<PerfilUsuario>;
  cerrar: () => Promise<void>;
  recargarPerfil: () => Promise<void>;
  reintentar: () => void;
}

const ContextoSesion = createContext<ValorSesion | null>(null);

const obtenerPerfil = () => resultado(api.GET("/api/v1/auth/yo"));

/** Códigos con los que /auth/refrescar indica simplemente que no hay sesión (sin aviso). */
const SIN_SESION = new Set(["SESION_INVALIDA", "NO_AUTENTICADO"]);

/** Respuestas que indican que el perfil (permisos o cambio de clave) quedó desactualizado. */
const CODIGOS_RECARGA_PERFIL = new Set(["CAMBIO_CLAVE_REQUERIDO", "PERMISO_DENEGADO"]);

/**
 * Estado de la sesión para toda la aplicación. Al cargar la página intenta recuperar la
 * sesión con la cookie httpOnly (renovación silenciosa) y luego pide el perfil con sus
 * permisos, que deciden qué menús y vistas se muestran.
 */
export function ProveedorSesion({ children }: { children: ReactNode }) {
  const clienteConsultas = useQueryClient();
  const [sesion, setSesion] = useState<EstadoSesion>({ estado: "verificando" });

  const verificar = useCallback(async () => {
    setSesion({ estado: "verificando" });
    try {
      await colaRenovacion.obtener();
      setSesion({ estado: "activa", perfil: await obtenerPerfil() });
    } catch (error) {
      if (esErrorApi(error) && error.estado === 401) {
        const motivo = SIN_SESION.has(error.codigo) ? null : motivoDeCierre(error.codigo);
        setSesion({ estado: "anonima", motivo });
      } else {
        setSesion({
          estado: "sin_conexion",
          error: esErrorApi(error) ? error : ErrorApi.deRed(error),
        });
      }
    }
  }, []);

  useEffect(() => {
    void verificar();
  }, [verificar]);

  useEffect(
    () =>
      alCerrarSesion((motivo) => {
        clienteConsultas.clear();
        setSesion({ estado: "anonima", motivo });
      }),
    [clienteConsultas],
  );

  // Si otra pestaña inicia sesión mientras esta muestra el ingreso, esta también entra.
  const estadoActual = useRef(sesion.estado);
  useEffect(() => {
    estadoActual.current = sesion.estado;
  }, [sesion.estado]);
  useEffect(
    () =>
      alIniciarEnOtraPestana(() => {
        if (estadoActual.current === "anonima") {
          void verificar();
        }
      }),
    [verificar],
  );

  const iniciar = useCallback(async (usuario: string, clave: string) => {
    const iniciada = await iniciarSesion(usuario, clave);
    setSesion({ estado: "activa", perfil: iniciada.usuario });
    return iniciada.usuario;
  }, []);

  const cerrar = useCallback(async () => {
    try {
      await cerrarSesion();
    } catch {
      // La sesión local ya se cerró; si el backend no respondió, su cookie vence sola.
    }
  }, []);

  const recargarPerfil = useCallback(async () => {
    const perfil = await obtenerPerfil();
    setSesion({ estado: "activa", perfil });
  }, []);

  // Si el backend exige cambiar la contraseña o niega un permiso, los permisos pudieron
  // cambiar (un administrador editó el rol): se recarga el perfil para ajustar el menú.
  useEffect(() => {
    const revisar = (error: unknown) => {
      if (esErrorApi(error) && CODIGOS_RECARGA_PERFIL.has(error.codigo)) {
        recargarPerfil().catch(() => undefined);
      }
    };
    const bajaConsultas = clienteConsultas.getQueryCache().subscribe((evento) => {
      if (evento.type === "updated" && evento.action.type === "error") {
        revisar(evento.action.error);
      }
    });
    const bajaMutaciones = clienteConsultas.getMutationCache().subscribe((evento) => {
      if (evento.type === "updated" && evento.action.type === "error") {
        revisar(evento.action.error);
      }
    });
    return () => {
      bajaConsultas();
      bajaMutaciones();
    };
  }, [clienteConsultas, recargarPerfil]);

  const valor = useMemo<ValorSesion>(
    () => ({
      sesion,
      iniciar,
      cerrar,
      recargarPerfil,
      reintentar: () => void verificar(),
    }),
    [sesion, iniciar, cerrar, recargarPerfil, verificar],
  );

  return <ContextoSesion value={valor}>{children}</ContextoSesion>;
}

export function useSesion(): ValorSesion {
  const valor = use(ContextoSesion);
  if (valor === null) {
    throw new Error("useSesion debe usarse dentro de <ProveedorSesion>.");
  }
  return valor;
}

/** Perfil del usuario autenticado. Solo para componentes bajo una ruta privada. */
export function usePerfil(): PerfilUsuario {
  const { sesion } = useSesion();
  if (sesion.estado !== "activa") {
    throw new Error("usePerfil requiere una sesión activa.");
  }
  return sesion.perfil;
}
