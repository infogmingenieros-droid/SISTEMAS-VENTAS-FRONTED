import createClient from "openapi-fetch";
import { ORIGEN_API } from "@/api/configuracion";
import type { paths } from "@/api/esquema";
import { fetchConSesion } from "@/sesion/instancia";

export { resultado } from "@/api/resultado";

/**
 * Cliente tipado de la API: rutas, parámetros y respuestas salen del contrato OpenAPI del
 * backend (`src/api/esquema.d.ts`). Toda petición pasa por `fetchConSesion`, que añade el
 * token de acceso y lo renueva en cola cuando vence.
 */
export const api = createClient<paths, "application/json">({
  baseUrl: ORIGEN_API,
  fetch: (peticion) => fetchConSesion(peticion),
});
