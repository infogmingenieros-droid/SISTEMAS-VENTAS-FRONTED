/**
 * Aritmética decimal EXACTA para importes que se muestran mientras se edita un comprobante
 * (cantidad × valor unitario, sumas de cuotas). Usa BigInt con escala fija y redondeo
 * ROUND_HALF_UP, igual que el backend y MySQL; nunca `number` para dinero.
 */
const ESCALA = 6;
const FACTOR = 10n ** BigInt(ESCALA);

/** Texto o número a entero escalado (6 decimales). Valores inválidos → null. */
function aEscalado(valor: string | number): bigint | null {
  const texto = typeof valor === "number" ? valor.toFixed(ESCALA) : valor.trim();
  const partes = /^(-)?(\d+)(?:\.(\d+))?$/.exec(texto);
  if (partes === null) {
    return null;
  }
  const [, signo, enteros = "0", decimales = ""] = partes;
  const fraccion = decimales.slice(0, ESCALA).padEnd(ESCALA, "0");
  const magnitud = BigInt(enteros) * FACTOR + BigInt(fraccion);
  return signo ? -magnitud : magnitud;
}

/** Redondea un entero de escala `escalaOrigen` a `decimales`, ROUND_HALF_UP (alejándose del cero). */
function redondear(valor: bigint, escalaOrigen: number, decimales: number): bigint {
  const divisor = 10n ** BigInt(escalaOrigen - decimales);
  const negativo = valor < 0n;
  const magnitud = negativo ? -valor : valor;
  const resultado = (magnitud + divisor / 2n) / divisor;
  return negativo ? -resultado : resultado;
}

function aTexto(valor: bigint, decimales: number): string {
  const negativo = valor < 0n;
  const texto = (negativo ? -valor : valor).toString().padStart(decimales + 1, "0");
  const enteros = texto.slice(0, texto.length - decimales);
  const fraccion = texto.slice(texto.length - decimales);
  return `${negativo ? "-" : ""}${enteros}${decimales > 0 ? `.${fraccion}` : ""}`;
}

/** a × b redondeado a `decimales` (por defecto 2). Si algún valor no es numérico → null. */
export function multiplicar(a: string | number, b: string | number, decimales = 2): string | null {
  const x = aEscalado(a);
  const y = aEscalado(b);
  if (x === null || y === null) {
    return null;
  }
  return aTexto(redondear(x * y, ESCALA * 2, decimales), decimales);
}

/** Suma exacta redondeada a `decimales`; ignora los valores vacíos o no numéricos. */
export function sumar(valores: readonly (string | number)[], decimales = 2): string {
  const total = valores.reduce<bigint>(
    (acumulado, valor) => acumulado + (aEscalado(valor) ?? 0n),
    0n,
  );
  return aTexto(redondear(total, ESCALA, decimales), decimales);
}

/** a − b redondeado a `decimales` (por defecto 2). Si algún valor no es numérico → null. */
export function restar(a: string | number, b: string | number, decimales = 2): string | null {
  const x = aEscalado(a);
  const y = aEscalado(b);
  if (x === null || y === null) {
    return null;
  }
  return aTexto(redondear(x - y, ESCALA, decimales), decimales);
}

/**
 * Importe con IGV: base × (1 + porcentaje / 100), redondeado a 2 decimales (ROUND_HALF_UP).
 * `porcentaje` es el de la tasa del sistema («18.00»). Valores no numéricos → null.
 */
export function conIgv(base: string | number, porcentaje: string | number): string | null {
  const x = aEscalado(base);
  const p = aEscalado(porcentaje);
  if (x === null || p === null) {
    return null;
  }
  // x × (100 + p) con escala 12 es, leído con escala 14, exactamente x × (1 + p / 100).
  const producto = x * (100n * FACTOR + p);
  return aTexto(redondear(producto, ESCALA * 2 + 2, 2), 2);
}

/** base × porcentaje / 100 redondeado a `decimales` (ROUND_HALF_UP). No numérico → null. */
export function porcentajeDe(
  base: string | number,
  porcentaje: string | number,
  decimales = 2,
): string | null {
  const x = aEscalado(base);
  const p = aEscalado(porcentaje);
  if (x === null || p === null) {
    return null;
  }
  // x × p tiene escala 12; dividir entre 100 equivale a leerlo con escala 14.
  return aTexto(redondear(x * p, ESCALA * 2 + 2, decimales), decimales);
}

/** a ÷ b redondeado a `decimales` (ROUND_HALF_UP). Divisor cero o no numérico → null. */
export function dividir(a: string | number, b: string | number, decimales = 2): string | null {
  const x = aEscalado(a);
  const y = aEscalado(b);
  if (x === null || y === null || y === 0n) {
    return null;
  }
  // Cociente con escala 8 (truncado): basta para redondear bien a 2 decimales.
  const negativo = x < 0n !== y < 0n;
  const magnitud = ((x < 0n ? -x : x) * 10n ** 8n) / (y < 0n ? -y : y);
  return aTexto(redondear(negativo ? -magnitud : magnitud, 8, decimales), decimales);
}

/** Valor para la API con hasta `decimales` decimales (cantidad 6, tipo de cambio 4…). */
export function decimalParaApi(
  valor: string | number | null | undefined,
  decimales: number,
): string | null {
  if (valor === null || valor === undefined || valor === "") {
    return null;
  }
  const escalado = aEscalado(valor);
  return escalado === null ? null : aTexto(redondear(escalado, ESCALA, decimales), decimales);
}

/** Compara dos importes: -1, 0 o 1 (null si alguno no es numérico). */
export function comparar(a: string | number, b: string | number): -1 | 0 | 1 | null {
  const x = aEscalado(a);
  const y = aEscalado(b);
  if (x === null || y === null) {
    return null;
  }
  return x === y ? 0 : x < y ? -1 : 1;
}
