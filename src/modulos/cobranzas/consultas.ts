import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import { api, resultado } from "@/api/cliente";
import type { CobranzaSalida } from "@/api/esquema";
import { TAMANO_PAGINA } from "@/diseno/filtros";
import type { CampoImportacion } from "@/diseno/importador/Importador";

export type EstadoCobranza = "SIN_PAGO" | "PARCIAL" | "PAGADA" | "SOBREPAGADA" | "ANULADA";
export type EstadoAjuste = "PENDIENTE" | "APROBADA" | "RECHAZADA" | "ANULADA";
export type EstadoMovimientoBanco = "PENDIENTE" | "CONCILIADO" | "OBSERVADO" | "NO_COBRANZA";

export const ESTADOS_COBRANZA: Record<EstadoCobranza, { etiqueta: string; color: string }> = {
  SIN_PAGO: { etiqueta: "Sin pago", color: "red" },
  PARCIAL: { etiqueta: "Pago parcial", color: "orange" },
  PAGADA: { etiqueta: "Pagada", color: "verde" },
  SOBREPAGADA: { etiqueta: "Sobrepagada", color: "grape" },
  ANULADA: { etiqueta: "Anulada", color: "gray" },
};

export const ESTADOS_APLICACION: Record<string, { etiqueta: string; color: string }> = {
  SIN_APLICAR: { etiqueta: "Sin aplicar", color: "orange" },
  PARCIAL: { etiqueta: "Aplicado en parte", color: "yellow" },
  APLICADO: { etiqueta: "Aplicado", color: "verde" },
};

export const ESTADOS_AJUSTE: Record<EstadoAjuste, { etiqueta: string; color: string }> = {
  PENDIENTE: { etiqueta: "Por aprobar", color: "orange" },
  APROBADA: { etiqueta: "Aprobado", color: "verde" },
  RECHAZADA: { etiqueta: "Rechazado", color: "red" },
  ANULADA: { etiqueta: "Anulado", color: "gray" },
};

export const ESTADOS_MOVIMIENTO_BANCO: Record<
  EstadoMovimientoBanco,
  { etiqueta: string; color: string }
> = {
  PENDIENTE: { etiqueta: "Por identificar", color: "orange" },
  CONCILIADO: { etiqueta: "Conciliado", color: "verde" },
  OBSERVADO: { etiqueta: "Observado", color: "red" },
  NO_COBRANZA: { etiqueta: "No es cobranza", color: "gray" },
};

export const CANALES = [
  { value: "TRANSFERENCIA", label: "Transferencia" },
  { value: "DEPOSITO_VENTANILLA", label: "Depósito en ventanilla" },
  { value: "EFECTIVO", label: "Efectivo (depositado por GM)" },
  { value: "CHEQUE", label: "Cheque" },
];

export const TIPOS_AJUSTE = [
  { value: "REDONDEO", label: "Redondeo" },
  { value: "COMISION_BANCARIA", label: "Comisión bancaria" },
  { value: "DIFERENCIA_CAMBIO", label: "Diferencia de cambio" },
  { value: "PENALIDAD", label: "Penalidad" },
  { value: "COMPENSACION", label: "Compensación" },
  { value: "LIQUIDACION", label: "Liquidación" },
  { value: "OTRO", label: "Otro" },
];

export function etiqueta(
  lista: readonly { value: string; label: string }[],
  valor: string | null | undefined,
): string {
  return lista.find((o) => o.value === valor)?.label ?? valor ?? "—";
}

export const consultasCobranzas = {
  facturas: (f: {
    idCliente?: number;
    moneda?: string;
    estado?: EstadoCobranza;
    conSaldo?: boolean;
    desde?: string;
    hasta?: string;
    desplazamiento: number;
    limite?: number;
  }) =>
    queryOptions({
      queryKey: ["cobranzas", "facturas", f],
      queryFn: ({ signal }) =>
        resultado(
          api.GET("/api/v1/cobranzas/facturas", {
            params: {
              query: {
                id_contratante: f.idCliente,
                moneda: f.moneda || undefined,
                estado: f.estado,
                con_saldo: f.conSaldo,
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
  /**
   * TODAS las facturas con saldo (≠ 0) de los filtros dados, en páginas de 100: la cartera viva
   * es acotada y así los indicadores, la tolerancia y los contadores se calculan sobre el total
   * (el backend no filtra por tolerancia).
   */
  facturasConSaldo: (f: { idCliente?: number; desde?: string; hasta?: string }) =>
    queryOptions({
      queryKey: ["cobranzas", "facturas", "con-saldo", f],
      queryFn: async ({ signal }) => {
        const filas: CobranzaSalida[] = [];
        for (let pagina = 0; pagina < 50; pagina++) {
          const lote = await resultado(
            api.GET("/api/v1/cobranzas/facturas", {
              params: {
                query: {
                  id_contratante: f.idCliente,
                  con_saldo: true,
                  desde: f.desde || undefined,
                  hasta: f.hasta || undefined,
                  limite: 100,
                  desplazamiento: filas.length,
                },
              },
              signal,
            }),
          );
          filas.push(...lote.items);
          if (lote.items.length === 0 || filas.length >= lote.total) {
            break;
          }
        }
        return filas;
      },
      placeholderData: keepPreviousData,
    }),
  factura: (id: number) =>
    queryOptions({
      queryKey: ["cobranzas", "factura", id],
      queryFn: ({ signal }) =>
        resultado(
          api.GET("/api/v1/cobranzas/facturas/{id_comprobante}", {
            params: { path: { id_comprobante: id } },
            signal,
          }),
        ),
    }),
  depositos: (f: {
    idCliente?: number;
    estado?: "VIGENTE" | "ANULADO";
    aplicacion?: "SIN_APLICAR" | "PARCIAL" | "APLICADO";
    conciliado?: boolean;
    numeroOperacion?: string;
    desde?: string;
    hasta?: string;
    desplazamiento: number;
    limite?: number;
  }) =>
    queryOptions({
      queryKey: ["cobranzas", "depositos", f],
      queryFn: ({ signal }) =>
        resultado(
          api.GET("/api/v1/cobranzas/depositos", {
            params: {
              query: {
                id_contratante: f.idCliente,
                estado: f.estado,
                aplicacion: f.aplicacion,
                conciliado: f.conciliado,
                numero_operacion: f.numeroOperacion || undefined,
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
  deposito: (id: number) =>
    queryOptions({
      queryKey: ["cobranzas", "deposito", id],
      queryFn: ({ signal }) =>
        resultado(
          api.GET("/api/v1/cobranzas/depositos/{id_deposito}", {
            params: { path: { id_deposito: id } },
            signal,
          }),
        ),
    }),
  ajustes: (f: {
    estado?: EstadoAjuste;
    tipo?: string;
    idCliente?: number;
    idComprobante?: number;
    desplazamiento: number;
    limite?: number;
  }) =>
    queryOptions({
      queryKey: ["cobranzas", "ajustes", f],
      queryFn: ({ signal }) =>
        resultado(
          api.GET("/api/v1/cobranzas/ajustes", {
            params: {
              query: {
                estado: f.estado,
                tipo: (f.tipo || undefined) as never,
                id_contratante: f.idCliente,
                id_comprobante: f.idComprobante,
                limite: f.limite ?? TAMANO_PAGINA,
                desplazamiento: f.desplazamiento,
              },
            },
            signal,
          }),
        ),
      placeholderData: keepPreviousData,
    }),
  movimientos: (f: {
    idCuenta?: number;
    estado?: EstadoMovimientoBanco;
    desde?: string;
    hasta?: string;
    desplazamiento: number;
    limite?: number;
  }) =>
    queryOptions({
      queryKey: ["cobranzas", "movimientos", f],
      queryFn: ({ signal }) =>
        resultado(
          api.GET("/api/v1/cobranzas/movimientos", {
            params: {
              query: {
                id_cuenta_empresa: f.idCuenta,
                estado: f.estado,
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
  resumenConciliacion: (f: { idCuenta: number; desde: string; hasta: string }) =>
    queryOptions({
      queryKey: ["cobranzas", "conciliacion", f],
      queryFn: ({ signal }) =>
        resultado(
          api.GET("/api/v1/cobranzas/conciliacion", {
            params: {
              query: {
                id_cuenta_empresa: f.idCuenta,
                desde: f.desde,
                hasta: f.hasta,
              },
            },
            signal,
          }),
        ),
    }),
};

/**
 * Columnas de los estados de cuenta del BCP y del BBVA (solo abonos). Los sinónimos cubren
 * los encabezados habituales de Banca por Internet; el usuario puede corregir el mapeo.
 */
export const CAMPOS_ESTADO_CUENTA: readonly CampoImportacion[] = [
  {
    clave: "fecha_operacion",
    etiqueta: "Fecha de operación",
    tipo: "fecha",
    obligatorio: true,
    sinonimos: ["fecha de operacion", "f operacion", "fecha operacion", "fecha"],
  },
  {
    clave: "numero_operacion",
    etiqueta: "N.° de operación",
    tipo: "texto",
    obligatorio: true,
    sinonimos: [
      "operacion numero",
      "numero de operacion",
      "nro operacion",
      "n operacion",
      "numero de documento",
      "n doc",
      "nro doc",
      "operacion",
    ],
  },
  {
    clave: "descripcion",
    etiqueta: "Descripción",
    tipo: "texto",
    obligatorio: true,
    sinonimos: ["descripcion operacion", "descripcion", "concepto", "glosa", "detalle"],
  },
  {
    clave: "referencia",
    etiqueta: "Referencia",
    tipo: "texto",
    obligatorio: false,
    sinonimos: ["referencia2", "referencia", "codigo"],
  },
  {
    clave: "monto",
    etiqueta: "Monto (abono)",
    tipo: "monto",
    obligatorio: true,
    positivo: true,
    sinonimos: ["monto", "importe", "abono", "abonos"],
  },
];
