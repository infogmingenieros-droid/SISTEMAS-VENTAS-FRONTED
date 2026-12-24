/**
 * Formatos para el Perú: separador de miles «,», decimales «.», S/ para soles y USD para
 * dólares (código ISO 4217, como en la representación impresa de SUNAT). Los montos llegan del backend como texto decimal exacto («1180.00»): para
 * mostrarlos basta convertirlos a número; los CÁLCULOS de dinero nunca se hacen con `number`.
 */
import { dividir, multiplicar } from "@/utilidades/decimal";

const SIMBOLOS: Record<string, string> = { PEN: "S/", USD: "USD" };
const ZONA_PERU = "America/Lima";

const numeroDosDecimales = new Intl.NumberFormat("es-PE", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const numeroCompacto = new Intl.NumberFormat("es-PE", {
  notation: "compact",
  maximumFractionDigits: 1,
});
const numeroEntero = new Intl.NumberFormat("es-PE", { maximumFractionDigits: 0 });
const numeroUnDecimal = new Intl.NumberFormat("es-PE", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

function aNumero(valor: string | number | null | undefined): number | null {
  if (valor === null || valor === undefined || valor === "") {
    return null;
  }
  const numero = typeof valor === "number" ? valor : Number(valor);
  return Number.isFinite(numero) ? numero : null;
}

export function simboloMoneda(moneda: string): string {
  return SIMBOLOS[moneda] ?? moneda;
}

/** «S/ 1,234.50», «USD 950.00», «-S/ 15.30». Sin dato: «—». */
export function formatearMoneda(valor: string | number | null | undefined, moneda = "PEN"): string {
  const numero = aNumero(valor);
  if (numero === null) {
    return "—";
  }
  const signo = numero < 0 ? "-" : "";
  return `${signo}${simboloMoneda(moneda)} ${numeroDosDecimales.format(Math.abs(numero))}`;
}

/**
 * Versión corta para ejes y etiquetas de gráficos: «S/ 2.5 M», «S/ 660 k». Usa espacios no
 * separables para que el monto nunca se parta en dos líneas.
 */
export function formatearMonedaCompacta(
  valor: string | number | null | undefined,
  moneda = "PEN",
): string {
  const numero = aNumero(valor);
  if (numero === null) {
    return "—";
  }
  const signo = numero < 0 ? "-" : "";
  return `${signo}${simboloMoneda(moneda)}\u00a0${numeroCompacto.format(Math.abs(numero))}`;
}

export function formatearEntero(valor: number): string {
  return numeroEntero.format(valor);
}

const numeroDecimal = new Intl.NumberFormat("es-PE", { maximumFractionDigits: 4 });

/** Decimal de la API sin ceros sobrantes («12.00» → «12», «2.5000» → «2.5»), con miles. */
export function formatearDecimal(valor: string | number | null | undefined): string {
  if (valor === null || valor === undefined || valor === "") {
    return "—";
  }
  const numero = Number(valor);
  return Number.isFinite(numero) ? numeroDecimal.format(numero) : String(valor);
}

/** «1 factura», «55 facturas» (el plural por defecto agrega «s»). */
export function plural(cantidad: number, singular: string, varias = `${singular}s`): string {
  return `${formatearEntero(cantidad)} ${cantidad === 1 ? singular : varias}`;
}

/**
 * Proporción de `parte` sobre `total` con un decimal: «83.6 %» (espacio no separable). Calculada
 * en decimal exacto; sin total (cero o vacío) devuelve «—».
 */
export function formatearPorcentaje(
  parte: string | number | null | undefined,
  total: string | number | null | undefined,
): string {
  const proporcion = proporcionDe(parte, total);
  return proporcion === null ? "—" : `${numeroUnDecimal.format(proporcion)}\u00a0%`;
}

/** Proporción en por ciento (0–100+) para dibujar barras; null si no hay total. */
export function proporcionDe(
  parte: string | number | null | undefined,
  total: string | number | null | undefined,
): number | null {
  if (parte === null || parte === undefined || total === null || total === undefined) {
    return null;
  }
  const cociente = dividir(multiplicar(parte, 100, 4) ?? "", total, 1);
  return cociente === null ? null : Number(cociente);
}

/** Palabras que las claves técnicas escriben sin tilde (y «anio», por la ñ). */
const TILDES: Record<string, string> = {
  anio: "año",
  anios: "años",
  aplicacion: "aplicación",
  codigo: "código",
  conciliacion: "conciliación",
  credito: "crédito",
  deposito: "depósito",
  descripcion: "descripción",
  detraccion: "detracción",
  direccion: "dirección",
  emision: "emisión",
  maximo: "máximo",
  migracion: "migración",
  minimo: "mínimo",
  numero: "número",
  operacion: "operación",
  razon: "razón",
  reutilizacion: "reutilización",
  sesion: "sesión",
  telefono: "teléfono",
  ultimo: "último",
  linea: "línea",
  version: "versión",
};

/**
 * Clave técnica legible para una persona: «DETRACCION_MONTO_MINIMO» → «Detracción monto mínimo»,
 * «nombre_empresa» → «Nombre empresa». Respaldo para claves sin nombre propio en la interfaz.
 */
export function textoLegible(clave: string): string {
  const texto = clave
    .split(/[_\s:.-]+/)
    .filter(Boolean)
    .map((palabra) => {
      const minuscula = palabra.toLowerCase();
      return TILDES[minuscula] ?? minuscula;
    })
    .join(" ");
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/** Fecha del backend («2026-11-23», sin zona) a «23/11/2026», sin pasar por Date. */
export function formatearFecha(fecha: string | null | undefined): string {
  if (!fecha) {
    return "—";
  }
  const [anio, mes, dia] = fecha.slice(0, 10).split("-");
  return anio && mes && dia ? `${dia}/${mes}/${anio}` : fecha;
}

const fechaHoraPeru = new Intl.DateTimeFormat("es-PE", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: ZONA_PERU,
});

/** Instante UTC del backend («…Z») a hora de Lima: «23/11/2026, 10:04». */
export function formatearFechaHora(instante: string | null | undefined): string {
  if (!instante) {
    return "—";
  }
  const fecha = new Date(instante);
  return Number.isNaN(fecha.getTime()) ? instante : fechaHoraPeru.format(fecha);
}

const MESES_CORTOS = [
  "Ene",
  "Feb",
  "Mar",
  "Abr",
  "May",
  "Jun",
  "Jul",
  "Ago",
  "Set",
  "Oct",
  "Nov",
  "Dic",
];

/** 1 → «Ene» … 12 → «Dic» (abreviaturas usadas en el Perú). */
export function mesCorto(mes: number): string {
  return MESES_CORTOS[mes - 1] ?? String(mes);
}

/** Fecha de hoy en Lima como «YYYY-MM-DD» (igual que `hoy_peru()` del backend). */
export function hoyEnLima(ahora: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: ZONA_PERU }).format(ahora);
}

/** «lunes, 23 de noviembre de 2026». */
export function fechaLarga(ahora: Date = new Date()): string {
  return new Intl.DateTimeFormat("es-PE", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: ZONA_PERU,
  }).format(ahora);
}

/** Saludo según la hora de Lima. */
export function saludo(ahora: Date = new Date()): string {
  const hora = Number(
    new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone: ZONA_PERU })
      .format(ahora)
      .slice(0, 2),
  );
  if (hora < 12) {
    return "Buenos días";
  }
  return hora < 19 ? "Buenas tardes" : "Buenas noches";
}
