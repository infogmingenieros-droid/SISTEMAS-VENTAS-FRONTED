/**
 * Estimación en vivo del resumen de un comprobante mientras se edita: replica las reglas del
 * backend (`dominio/facturacion.py`) con aritmética decimal exacta. Es solo una vista previa:
 * el cálculo que vale es el que devuelve el backend al guardar el borrador, con las tasas
 * vigentes a la fecha de emisión.
 */
import { comparar, conIgv, dividir, multiplicar, porcentajeDe, restar } from "@/utilidades/decimal";

export interface TotalesEstimados {
  valorVenta: string;
  igv: string | null;
  total: string | null;
}

/** Valor de venta, IGV (redondeado al céntimo) y total = valor de venta + IGV. */
export function estimarTotales(valorVenta: string, tasaIgv: string | null | undefined) {
  const total = tasaIgv ? conIgv(valorVenta, tasaIgv) : null;
  return {
    valorVenta,
    igv: total === null ? null : restar(total, valorVenta),
    total,
  } satisfies TotalesEstimados;
}

export interface DetraccionEstimada {
  aplica: boolean;
  /** Monto en soles, redondeado a soles enteros (siempre se deposita en PEN). */
  montoSoles: string | null;
  /** Lo que la detracción descuenta del total, en la moneda del comprobante. */
  enMoneda: string;
  /** Total − detracción, en la moneda del comprobante. */
  neto: string | null;
}

/**
 * Detracción (SPOT) de una factura: aplica si tiene código y su total en soles supera el monto
 * mínimo. `null` si faltan datos para saberlo (tasa, umbral o tipo de cambio).
 */
export function estimarDetraccion({
  total,
  moneda,
  tipoCambio,
  sujeta,
  porcentaje,
  minimoSoles,
}: {
  total: string | null;
  moneda: string;
  tipoCambio: string | number | null;
  sujeta: boolean;
  porcentaje: string | null | undefined;
  minimoSoles: string | null | undefined;
}): DetraccionEstimada | null {
  if (total === null) {
    return null;
  }
  if (!sujeta) {
    return { aplica: false, montoSoles: null, enMoneda: "0.00", neto: total };
  }
  const tc = tipoCambio === null || tipoCambio === "" ? null : String(tipoCambio);
  const totalSoles =
    moneda === "PEN" ? total : tc && comparar(tc, 0) === 1 ? multiplicar(total, tc) : null;
  if (totalSoles === null || !minimoSoles) {
    return null;
  }
  if (comparar(totalSoles, minimoSoles) !== 1) {
    return { aplica: false, montoSoles: null, enMoneda: "0.00", neto: total };
  }
  if (!porcentaje) {
    return null;
  }
  const montoSoles = porcentajeDe(totalSoles, porcentaje, 0);
  if (montoSoles === null) {
    return null;
  }
  const enMoneda = moneda === "PEN" || tc === null ? montoSoles : dividir(montoSoles, tc);
  if (enMoneda === null) {
    return null;
  }
  return { aplica: true, montoSoles, enMoneda, neto: restar(total, enMoneda) };
}

/** Tipo de operación (catálogo 51 de SUNAT) según la detracción. */
export function tipoOperacion(detraccionAplica: boolean | null): string {
  if (detraccionAplica === null) {
    return "—";
  }
  return detraccionAplica ? "1001 · Sujeta a detracción" : "0101 · Venta interna";
}

/** Descripciones del catálogo 51 de SUNAT para los tipos de operación que registra GM. */
const TIPOS_OPERACION: Record<string, string> = {
  "0101": "Venta interna",
  "1001": "Operación sujeta a detracción",
};

/** Tipo de operación registrado (código del catálogo 51) con su descripción. */
export function describirTipoOperacion(codigo: string | null | undefined): string | null {
  const limpio = codigo?.trim();
  if (!limpio) {
    return null;
  }
  const descripcion = TIPOS_OPERACION[limpio];
  return descripcion ? `${limpio} · ${descripcion}` : limpio;
}
