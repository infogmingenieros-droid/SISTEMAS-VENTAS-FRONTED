import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import { api, resultado } from "@/api/cliente";
import { TAMANO_PAGINA } from "@/diseno/filtros";

export interface FiltrosClientes {
  texto?: string;
  activo?: boolean;
  desplazamiento?: number;
  limite?: number;
}

export const consultasClientes = {
  todas: ["clientes"] as const,
  lista: ({ texto, activo, desplazamiento = 0, limite = TAMANO_PAGINA }: FiltrosClientes) =>
    queryOptions({
      queryKey: ["clientes", "lista", { texto, activo, desplazamiento, limite }],
      queryFn: ({ signal }) =>
        resultado(
          api.GET("/api/v1/clientes", {
            params: { query: { texto: texto || undefined, activo, limite, desplazamiento } },
            signal,
          }),
        ),
      placeholderData: keepPreviousData,
    }),
  detalle: (id: number) =>
    queryOptions({
      queryKey: ["clientes", "detalle", id],
      queryFn: ({ signal }) =>
        resultado(
          api.GET("/api/v1/clientes/{id_contratante}", {
            params: { path: { id_contratante: id } },
            signal,
          }),
        ),
    }),
};
