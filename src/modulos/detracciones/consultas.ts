import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import { api, resultado } from "@/api/cliente";
import { TAMANO_PAGINA } from "@/diseno/filtros";
import type { CampoImportacion } from "@/diseno/importador/Importador";

export type EstadoDetraccion = "PENDIENTE" | "REGISTRADA" | "NO_UBICADA" | "NO_APLICA";
export type EstadoMovimiento = "PENDIENTE" | "CONCILIADO" | "OBSERVADO";

export const ESTADOS_DETRACCION: Record<EstadoDetraccion, { etiqueta: string; color: string }> = {
  PENDIENTE: { etiqueta: "Por depositar", color: "orange" },
  REGISTRADA: { etiqueta: "Registrada", color: "verde" },
  NO_UBICADA: { etiqueta: "No ubicada", color: "red" },
  NO_APLICA: { etiqueta: "No aplica", color: "gray" },
};

export const ESTADOS_MOVIMIENTO: Record<EstadoMovimiento, { etiqueta: string; color: string }> = {
  PENDIENTE: { etiqueta: "Por conciliar", color: "orange" },
  CONCILIADO: { etiqueta: "Conciliado", color: "verde" },
  OBSERVADO: { etiqueta: "Observado", color: "red" },
};

export const consultasDetracciones = {
  resumen: () =>
    queryOptions({
      queryKey: ["detracciones", "resumen"],
      queryFn: ({ signal }) => resultado(api.GET("/api/v1/detracciones/resumen", { signal })),
    }),
  /** Detracción de una factura, con quién la depositó y el enlace a la constancia. */
  deFactura: (idComprobante: number) =>
    queryOptions({
      queryKey: ["detracciones", "factura", idComprobante],
      queryFn: ({ signal }) =>
        resultado(
          api.GET("/api/v1/detracciones/{id_comprobante}", {
            params: { path: { id_comprobante: idComprobante } },
            signal,
          }),
        ),
    }),
  lista: (f: {
    estado?: EstadoDetraccion;
    idCliente?: number;
    desde?: string;
    hasta?: string;
    desplazamiento: number;
    limite?: number;
  }) =>
    queryOptions({
      queryKey: ["detracciones", "lista", f],
      queryFn: ({ signal }) =>
        resultado(
          api.GET("/api/v1/detracciones", {
            params: {
              query: {
                estado: f.estado,
                id_contratante: f.idCliente,
                desde: f.desde || undefined,
                hasta: f.hasta || undefined,
                limite: f.limite ?? TAMANO_PAGINA,
                desplazamiento: f.desplazamiento,
              },
            },
            signal,
          }),
        ),
      placeholderData: keepPreviousData,
    }),
  vencimientos: (f: {
    soloVencidas: boolean;
    obligado?: string;
    desplazamiento: number;
    limite?: number;
  }) =>
    queryOptions({
      queryKey: ["detracciones", "vencimientos", f],
      queryFn: ({ signal }) =>
        resultado(
          api.GET("/api/v1/detracciones/vencimientos", {
            params: {
              query: {
                solo_vencidas: f.soloVencidas,
                obligado: f.obligado || undefined,
                limite: f.limite ?? TAMANO_PAGINA,
                desplazamiento: f.desplazamiento,
              },
            },
            signal,
          }),
        ),
      placeholderData: keepPreviousData,
    }),
  movimientos: (f: { estado?: EstadoMovimiento; desplazamiento: number; limite?: number }) =>
    queryOptions({
      queryKey: ["detracciones", "movimientos", f],
      queryFn: ({ signal }) =>
        resultado(
          api.GET("/api/v1/detracciones/movimientos", {
            params: {
              query: {
                estado: f.estado,
                limite: f.limite ?? TAMANO_PAGINA,
                desplazamiento: f.desplazamiento,
              },
            },
            signal,
          }),
        ),
      placeholderData: keepPreviousData,
    }),
};

/**
 * Columnas del extracto de constancias de detracción (Banco de la Nación / SUNAT). Los
 * sinónimos reconocen los encabezados habituales; el usuario puede corregir el mapeo.
 */
export const CAMPOS_EXTRACTO_BN: readonly CampoImportacion[] = [
  {
    clave: "numero_constancia",
    etiqueta: "N.° de constancia",
    tipo: "texto",
    obligatorio: true,
    sinonimos: ["numero de constancia", "nro constancia", "constancia"],
  },
  {
    clave: "fecha_deposito",
    etiqueta: "Fecha de depósito",
    tipo: "fecha",
    obligatorio: true,
    sinonimos: ["fecha de deposito", "fecha deposito", "fecha de pago", "fecha"],
  },
  {
    clave: "monto",
    etiqueta: "Monto",
    tipo: "monto",
    obligatorio: true,
    positivo: true,
    sinonimos: ["monto del deposito", "importe", "monto"],
  },
  {
    clave: "ruc_depositante",
    etiqueta: "RUC del depositante",
    tipo: "ruc",
    obligatorio: false,
    sinonimos: [
      "ruc del adquiriente",
      "ruc del adquirente",
      "ruc depositante",
      "documento del adquiriente",
      "ruc",
    ],
  },
  {
    clave: "codigo_bien_servicio",
    etiqueta: "Código de bien o servicio",
    tipo: "codigo",
    obligatorio: false,
    sinonimos: ["tipo de bien", "bien o servicio", "codigo de bien", "bien servicio"],
  },
  {
    clave: "periodo_tributario",
    etiqueta: "Período",
    tipo: "periodo",
    obligatorio: false,
    sinonimos: ["periodo tributario", "periodo"],
  },
  {
    clave: "serie_comprobante",
    etiqueta: "Serie",
    tipo: "serie",
    obligatorio: false,
    sinonimos: ["serie de comprobante", "serie"],
  },
  {
    clave: "numero_comprobante",
    etiqueta: "N.° de comprobante",
    tipo: "entero",
    obligatorio: false,
    sinonimos: ["numero de comprobante", "nro comprobante", "numero comprobante", "correlativo"],
  },
];
