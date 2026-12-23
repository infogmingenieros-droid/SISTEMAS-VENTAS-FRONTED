import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import { api, resultado } from "@/api/cliente";
import { TAMANO_PAGINA } from "@/diseno/filtros";

export type EstadoBorrador = "BORRADOR" | "EMITIDO" | "DESCARTADO";
export type TipoBorrador = "FACTURA" | "NOTA_CREDITO";

export const consultasFacturacion = {
  borradores: (f: {
    estado?: EstadoBorrador;
    tipo?: TipoBorrador;
    idCliente?: number;
    desplazamiento: number;
    limite?: number;
  }) =>
    queryOptions({
      queryKey: ["borradores", "lista", f],
      queryFn: ({ signal }) =>
        resultado(
          api.GET("/api/v1/borradores", {
            params: {
              query: {
                estado: f.estado,
                tipo: f.tipo,
                id_contratante: f.idCliente,
                limite: f.limite ?? TAMANO_PAGINA,
                desplazamiento: f.desplazamiento,
              },
            },
            signal,
          }),
        ),
      placeholderData: keepPreviousData,
    }),
  /** Cantidad de borradores en un estado (para los contadores de las pestañas). */
  conteoBorradores: (f: { estado?: EstadoBorrador; tipo?: TipoBorrador; idCliente?: number }) =>
    queryOptions({
      queryKey: ["borradores", "conteo", f],
      queryFn: async ({ signal }) => {
        const pagina = await resultado(
          api.GET("/api/v1/borradores", {
            params: {
              query: {
                estado: f.estado,
                tipo: f.tipo,
                id_contratante: f.idCliente,
                limite: 1,
                desplazamiento: 0,
              },
            },
            signal,
          }),
        );
        return pagina.total;
      },
      placeholderData: keepPreviousData,
    }),
  borrador: (id: number) =>
    queryOptions({
      queryKey: ["borradores", "detalle", id],
      queryFn: ({ signal }) =>
        resultado(
          api.GET("/api/v1/borradores/{id_borrador}", {
            params: { path: { id_borrador: id } },
            signal,
          }),
        ),
    }),
  comprobantes: (f: {
    tipo?: "01" | "07";
    idCliente?: number;
    idProyecto?: number;
    idContrato?: number;
    desde?: string;
    hasta?: string;
    correlativo?: number;
    desplazamiento: number;
    limite?: number;
  }) =>
    queryOptions({
      queryKey: ["comprobantes", "lista", f],
      queryFn: ({ signal }) =>
        resultado(
          api.GET("/api/v1/comprobantes", {
            params: {
              query: {
                tipo: f.tipo,
                id_contratante: f.idCliente,
                id_proyecto: f.idProyecto,
                id_contrato: f.idContrato,
                desde: f.desde || undefined,
                hasta: f.hasta || undefined,
                correlativo: f.correlativo,
                limite: f.limite ?? TAMANO_PAGINA,
                desplazamiento: f.desplazamiento,
              },
            },
            signal,
          }),
        ),
      placeholderData: keepPreviousData,
    }),
  comprobante: (id: number) =>
    queryOptions({
      queryKey: ["comprobantes", "detalle", id],
      queryFn: ({ signal }) =>
        resultado(
          api.GET("/api/v1/comprobantes/{id_comprobante}", {
            params: { path: { id_comprobante: id } },
            signal,
          }),
        ),
    }),
  series: () =>
    queryOptions({
      queryKey: ["series"],
      queryFn: ({ signal }) => resultado(api.GET("/api/v1/series", { signal })),
    }),
};

/** Catálogo 09 de SUNAT: tipos de nota de crédito admitidos por el backend. */
export const TIPOS_NOTA = [
  { value: "01", label: "01 · Anulación de la operación" },
  { value: "02", label: "02 · Anulación por error en el RUC" },
  { value: "03", label: "03 · Corrección por error en la descripción" },
  { value: "04", label: "04 · Descuento global" },
  { value: "05", label: "05 · Descuento por ítem" },
  { value: "06", label: "06 · Devolución total" },
  { value: "07", label: "07 · Devolución por ítem" },
  { value: "08", label: "08 · Bonificación" },
  { value: "09", label: "09 · Disminución en el valor" },
  { value: "10", label: "10 · Otros conceptos" },
  { value: "13", label: "13 · Ajuste de montos y/o fechas de pago" },
] as const;

export type TipoNota = (typeof TIPOS_NOTA)[number]["value"];

/** Notas que anulan o devuelven todo: modifican una sola factura y copian sus líneas. */
export const NOTAS_TOTALES: readonly string[] = ["01", "02", "06"];

/** Notas parciales: el importe sale de sus propias líneas (descuentos, devoluciones por ítem…). */
export const NOTAS_PARCIALES: readonly string[] = ["04", "05", "07", "09"];

export function nombreTipoNota(codigo: string | null | undefined): string {
  return TIPOS_NOTA.find((t) => t.value === codigo)?.label ?? codigo ?? "—";
}

export const ESTADOS_BORRADOR: Record<EstadoBorrador, { etiqueta: string; color: string }> = {
  BORRADOR: { etiqueta: "Borrador", color: "blue" },
  EMITIDO: { etiqueta: "Emitido", color: "verde" },
  DESCARTADO: { etiqueta: "Descartado", color: "gray" },
};

export const UNIDADES = [
  { value: "ZZ", label: "ZZ · Servicio" },
  { value: "NIU", label: "NIU · Unidad (bienes)" },
];

/** Claves estables para las filas editables (conceptos y cuotas). */
export function nuevaClave(): string {
  return crypto.randomUUID();
}
