import { queryOptions } from "@tanstack/react-query";
import { api, resultado } from "@/api/cliente";

/** Datos de referencia que cambian poco (catálogos): se reutilizan en toda la aplicación. */
export const consultasReferencia = {
  lineasServicio: (incluirInactivos = false) =>
    queryOptions({
      queryKey: ["catalogo", "lineas", { incluirInactivos }],
      queryFn: ({ signal }) =>
        resultado(
          api.GET("/api/v1/catalogo/lineas-servicio", {
            params: { query: { incluir_inactivos: incluirInactivos } },
            signal,
          }),
        ),
      staleTime: 5 * 60_000,
    }),
  bancos: () =>
    queryOptions({
      queryKey: ["referencias", "bancos"],
      queryFn: ({ signal }) => resultado(api.GET("/api/v1/bancos", { signal })),
      staleTime: Number.POSITIVE_INFINITY,
    }),
  roles: () =>
    queryOptions({
      queryKey: ["roles"],
      queryFn: ({ signal }) => resultado(api.GET("/api/v1/roles", { signal })),
      staleTime: 5 * 60_000,
    }),
  permisos: () =>
    queryOptions({
      queryKey: ["permisos"],
      queryFn: ({ signal }) => resultado(api.GET("/api/v1/permisos", { signal })),
      staleTime: Number.POSITIVE_INFINITY,
    }),
  /** Tasa de detracción (SPOT) vigente para un código de bien o servicio en una fecha. */
  tasaDetraccion: (codigo: string, fecha: string) =>
    queryOptions({
      queryKey: ["tasas", "vigente", "DETRACCION", codigo, fecha],
      queryFn: ({ signal }) =>
        resultado(
          api.GET("/api/v1/tasas/vigente", {
            params: { query: { tributo: "DETRACCION", codigo, fecha } },
            signal,
          }),
        ),
      staleTime: 60 * 60_000,
      retry: false,
    }),
  /** Parámetros del sistema (umbral de detracción, tolerancias…). */
  parametros: () =>
    queryOptions({
      queryKey: ["parametros"],
      queryFn: ({ signal }) => resultado(api.GET("/api/v1/parametros", { signal })),
      staleTime: 60 * 60_000,
    }),
  /** IGV vigente en una fecha (YYYY-MM-DD), del historial de tasas del sistema. */
  tasaIgv: (fecha: string) =>
    queryOptions({
      queryKey: ["tasas", "vigente", "IGV", fecha],
      queryFn: ({ signal }) =>
        resultado(
          api.GET("/api/v1/tasas/vigente", {
            params: { query: { tributo: "IGV", codigo: "1000", fecha } },
            signal,
          }),
        ),
      staleTime: 60 * 60_000,
    }),
};
