import { QueryClient } from "@tanstack/react-query";
import { esErrorApi } from "@/api/errores";

/**
 * Caché de datos del servidor. Los errores 4xx (validación, permisos, no encontrado) no se
 * reintentan: repetir la misma petición daría el mismo resultado.
 */
export function crearClienteConsultas(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: (intentos, error) => {
          if (esErrorApi(error) && error.estado >= 400 && error.estado < 500) {
            return false;
          }
          return intentos < 2;
        },
      },
      mutations: { retry: false },
    },
  });
}
