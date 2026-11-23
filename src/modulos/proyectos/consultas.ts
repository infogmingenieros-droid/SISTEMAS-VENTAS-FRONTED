import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import { api, resultado } from "@/api/cliente";
import { TAMANO_PAGINA } from "@/diseno/filtros";

export interface FiltrosProyectos {
  texto?: string;
  idCliente?: number;
  idLinea?: number;
  desplazamiento?: number;
}

export const consultasProyectos = {
  todas: ["proyectos"] as const,
  lista: ({ texto, idCliente, idLinea, desplazamiento = 0 }: FiltrosProyectos) =>
    queryOptions({
      queryKey: ["proyectos", "lista", { texto, idCliente, idLinea, desplazamiento }],
      queryFn: ({ signal }) =>
        resultado(
          api.GET("/api/v1/proyectos", {
            params: {
              query: {
                texto: texto || undefined,
                id_contratante: idCliente,
                id_linea_servicio: idLinea,
                limite: TAMANO_PAGINA,
                desplazamiento,
              },
            },
            signal,
          }),
        ),
      placeholderData: keepPreviousData,
    }),
  detalle: (id: number) =>
    queryOptions({
      queryKey: ["proyectos", "detalle", id],
      queryFn: ({ signal }) =>
        resultado(
          api.GET("/api/v1/proyectos/{id_proyecto}", {
            params: { path: { id_proyecto: id } },
            signal,
          }),
        ),
    }),
};

export const TIPOS_CONTRATO = {
  PRINCIPAL: "Contrato principal",
  ADENDA: "Adenda",
  MODIFICATORIA: "Modificatoria",
} as const;

export const TIPOS_DOCUMENTO_CONTRATO = [
  { value: "INSTRUMENTO", label: "Contrato u orden de servicio firmada" },
  { value: "CONSTANCIA", label: "Constancia de prestación o conformidad" },
  { value: "EXPEDIENTE", label: "Expediente" },
  { value: "OTRO", label: "Otro documento" },
] as const;

export function nombreTipoDocumentoContrato(tipo: string): string {
  return TIPOS_DOCUMENTO_CONTRATO.find((t) => t.value === tipo)?.label ?? tipo;
}

/** «Lima, Lima, Lima» → texto de la ubicación según su nivel (departamento, provincia, distrito). */
export function nombreUbicacion(u: {
  departamento: string;
  provincia: string | null;
  distrito: string | null;
}): string {
  return [u.distrito, u.provincia, u.departamento].filter(Boolean).join(", ");
}
