import { ErrorApi, esErrorApi } from "@/api/errores";

interface RespuestaApi<D> {
  data?: D;
  error?: unknown;
  response: Response;
}

/**
 * Devuelve los datos de una llamada de `openapi-fetch` o lanza `ErrorApi` (Problem Details
 * del backend o falla de red). Pensado para `queryFn` y `mutationFn` de TanStack Query.
 */
export async function resultado<D>(llamada: Promise<RespuestaApi<D>>): Promise<D> {
  let respuesta: RespuestaApi<D>;
  try {
    respuesta = await llamada;
  } catch (error) {
    throw esErrorApi(error) ? error : ErrorApi.deRed(error);
  }
  if (!respuesta.response.ok) {
    throw ErrorApi.desdeRespuesta(respuesta.response, respuesta.error);
  }
  return respuesta.data as D;
}
