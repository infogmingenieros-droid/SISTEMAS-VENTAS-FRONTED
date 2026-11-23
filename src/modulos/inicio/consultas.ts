import { queryOptions } from "@tanstack/react-query";
import { api, resultado } from "@/api/cliente";

/** Consultas del tablero de inicio (claves estables para la caché de TanStack Query). */
export const consultasInicio = {
  resumenGerencial: (anio: number) =>
    queryOptions({
      queryKey: ["reportes", "resumen-gerencial", anio],
      queryFn: ({ signal }) =>
        resultado(
          api.GET("/api/v1/reportes/resumen-gerencial", {
            params: { query: { anio, formato: "json" } },
            signal,
          }),
        ),
    }),
  cartera: () =>
    queryOptions({
      queryKey: ["reportes", "cuentas-por-cobrar", "tablero"],
      queryFn: ({ signal }) =>
        resultado(
          api.GET("/api/v1/reportes/cuentas-por-cobrar", {
            params: { query: { formato: "json" } },
            signal,
          }),
        ),
    }),
  detracciones: () =>
    queryOptions({
      queryKey: ["detracciones", "resumen"],
      queryFn: ({ signal }) => resultado(api.GET("/api/v1/detracciones/resumen", { signal })),
    }),
};
