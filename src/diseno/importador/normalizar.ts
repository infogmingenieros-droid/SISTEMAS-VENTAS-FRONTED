/**
 * Normalización de los valores de un extracto bancario al formato de la API. Cada función
 * devuelve el valor normalizado o null si el texto no se puede interpretar.
 */

/** Texto para comparar encabezados: minúsculas, sin tildes ni signos. */
export function simplificar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const EXCEL_EPOCA = Date.UTC(1899, 11, 30);

/**
 * Fecha a «YYYY-MM-DD»: dd/mm/aaaa, dd-mm-aa, aaaa-mm-dd (con o sin hora) y número de serie
 * de Excel. Valida que la fecha exista.
 */
export function normalizarFecha(texto: string): string | null {
  const limpio = texto.trim();
  const iso = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(limpio);
  const peruana = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/.exec(limpio);
  let anio: number;
  let mes: number;
  let dia: number;
  if (iso) {
    [anio, mes, dia] = [Number(iso[1]), Number(iso[2]), Number(iso[3])];
  } else if (peruana) {
    [dia, mes, anio] = [Number(peruana[1]), Number(peruana[2]), Number(peruana[3])];
    if (anio < 100) {
      anio += 2000;
    }
  } else if (/^\d{5}(\.\d+)?$/.test(limpio)) {
    const fecha = new Date(EXCEL_EPOCA + Math.floor(Number(limpio)) * 86_400_000);
    [anio, mes, dia] = [fecha.getUTCFullYear(), fecha.getUTCMonth() + 1, fecha.getUTCDate()];
  } else {
    return null;
  }
  const fecha = new Date(Date.UTC(anio, mes - 1, dia));
  if (
    fecha.getUTCFullYear() !== anio ||
    fecha.getUTCMonth() !== mes - 1 ||
    fecha.getUTCDate() !== dia
  ) {
    return null;
  }
  return `${anio}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
}

/**
 * Monto a texto decimal con punto («1234.50»): acepta «1,234.50», «1.234,50», «S/ 1 234.5»
 * y negativos con signo o entre paréntesis. El último separador es el decimal.
 */
export function normalizarMonto(texto: string): string | null {
  let limpio = texto.trim();
  const negativo = /^\(.*\)$/.test(limpio) || limpio.includes("-");
  limpio = limpio.replace(/[^\d.,]/g, "");
  if (limpio === "") {
    return null;
  }
  const ultimoPunto = limpio.lastIndexOf(".");
  const ultimaComa = limpio.lastIndexOf(",");
  let decimal = "";
  if (ultimoPunto >= 0 && ultimaComa >= 0) {
    decimal = ultimoPunto > ultimaComa ? "." : ",";
  } else if (ultimaComa >= 0) {
    decimal = /,\d{1,2}$/.test(limpio) && (limpio.match(/,/g)?.length ?? 0) === 1 ? "," : "";
  } else if (ultimoPunto >= 0) {
    decimal = (limpio.match(/\./g)?.length ?? 0) === 1 ? "." : "";
  }
  const [enteros = "", decimales = ""] = decimal
    ? [limpio.slice(0, limpio.lastIndexOf(decimal)), limpio.slice(limpio.lastIndexOf(decimal) + 1)]
    : [limpio, ""];
  const numero = `${enteros.replace(/[.,]/g, "") || "0"}${decimales ? `.${decimales}` : ""}`;
  if (!/^\d+(\.\d+)?$/.test(numero)) {
    return null;
  }
  return `${negativo ? "-" : ""}${numero}`;
}

/** Período tributario a «YYYYMM»: 202611, 11/2026, 2026-11. */
export function normalizarPeriodo(texto: string): string | null {
  const limpio = texto.trim();
  const anioMes = /^(20\d{2})[-/]?(0[1-9]|1[0-2])$/.exec(limpio);
  if (anioMes) {
    return `${anioMes[1]}${anioMes[2]}`;
  }
  const mesAnio = /^(0?[1-9]|1[0-2])[-/](20\d{2})$/.exec(limpio);
  if (mesAnio) {
    return `${mesAnio[2]}${mesAnio[1]?.padStart(2, "0")}`;
  }
  return null;
}

/** Entero positivo («00000325» → «325»). */
export function normalizarEntero(texto: string): string | null {
  const limpio = texto.trim().replace(/\.0+$/, "");
  return /^\d+$/.test(limpio) && Number(limpio) > 0 ? String(Number(limpio)) : null;
}

/** RUC de 11 dígitos (se aceptan espacios o guiones). */
export function normalizarRuc(texto: string): string | null {
  const limpio = texto.replace(/[\s-]/g, "");
  return /^\d{11}$/.test(limpio) ? limpio : null;
}

/** Serie de comprobante de 4 caracteres en mayúsculas (E001, F001). */
export function normalizarSerie(texto: string): string | null {
  const limpio = texto.trim().toUpperCase();
  return /^[A-Z0-9]{4}$/.test(limpio) ? limpio : null;
}

/** Código de 3 dígitos (bien o servicio sujeto a detracción). */
export function normalizarCodigo(texto: string): string | null {
  const limpio = texto.trim();
  return /^\d{1,3}$/.test(limpio) ? limpio.padStart(3, "0") : null;
}

export type TipoCampo =
  | "texto"
  | "fecha"
  | "monto"
  | "periodo"
  | "entero"
  | "ruc"
  | "serie"
  | "codigo";

export const NORMALIZADORES: Record<TipoCampo, (texto: string) => string | null> = {
  texto: (t) => (t.trim() === "" ? null : t.trim()),
  fecha: normalizarFecha,
  monto: normalizarMonto,
  periodo: normalizarPeriodo,
  entero: normalizarEntero,
  ruc: normalizarRuc,
  serie: normalizarSerie,
  codigo: normalizarCodigo,
};
