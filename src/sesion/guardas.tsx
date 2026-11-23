import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router";
import { PantallaCarga } from "@/modulos/sistema/PantallaCarga";
import { SinConexion } from "@/modulos/sistema/SinConexion";
import { SinPermiso } from "@/modulos/sistema/SinPermiso";
import { useSesion } from "@/sesion/ProveedorSesion";
import { type Permiso, usePermisos } from "@/sesion/permisos";

/**
 * Exige una sesión activa: mientras se recupera muestra la pantalla de carga y, sin sesión,
 * envía al ingreso recordando a dónde quería ir el usuario.
 */
export function RutaPrivada({
  children,
  exigirClaveVigente = true,
}: {
  children: ReactNode;
  /** Si el usuario debe cambiar su contraseña, solo puede ver la página de cambio. */
  exigirClaveVigente?: boolean;
}) {
  const { sesion, reintentar } = useSesion();
  const ubicacion = useLocation();

  switch (sesion.estado) {
    case "verificando":
      return <PantallaCarga />;
    case "sin_conexion":
      return <SinConexion error={sesion.error} alReintentar={reintentar} />;
    case "anonima": {
      const destino = `${ubicacion.pathname}${ubicacion.search}`;
      const consulta = destino === "/" ? "" : `?siguiente=${encodeURIComponent(destino)}`;
      return <Navigate to={`/ingresar${consulta}`} replace />;
    }
    case "activa":
      if (exigirClaveVigente && sesion.perfil.debe_cambiar_clave) {
        return <Navigate to="/cambiar-clave" replace />;
      }
      return children;
  }
}

/** Muestra el contenido solo si el usuario tiene alguno de los permisos. */
export function RequierePermiso({
  permisos,
  children,
}: {
  permisos: readonly Permiso[];
  children: ReactNode;
}) {
  const { tieneAlguno } = usePermisos();
  return tieneAlguno(permisos) ? children : <SinPermiso />;
}

/**
 * Valida el parámetro `siguiente` del ingreso: solo rutas internas, para que un enlace
 * malicioso no pueda redirigir a otro sitio tras iniciar sesión.
 */
export function destinoSeguro(siguiente: string | null): string {
  if (!siguiente?.startsWith("/") || siguiente.startsWith("//") || siguiente.includes("\\")) {
    return "/";
  }
  return siguiente.startsWith("/ingresar") ? "/" : siguiente;
}
