/**
 * Origen de la API. Por defecto es el MISMO origen del frontend: en desarrollo Vite
 * reenvía /api al backend y en producción lo hará el proxy inverso. Así la cookie
 * httpOnly del token de refresco nunca necesita SameSite=None.
 */
const origenConfigurado = import.meta.env.VITE_API_ORIGEN as string | undefined;

export const ORIGEN_API: string = origenConfigurado
  ? new URL(origenConfigurado).origin
  : window.location.origin;
