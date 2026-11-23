/**
 * Montos para la API: el backend recibe y devuelve decimales exactos como texto («1180.00»).
 * Los campos numéricos de Mantine entregan `number | string`; aquí se normalizan a texto con
 * dos decimales, sin sumar ni restar con `number`.
 */
export type ValorNumerico = number | string;

/** «1180» → «1180.00»; vacío → null. Los textos se conservan si ya son un número válido. */
export function montoParaApi(valor: ValorNumerico | null | undefined): string | null {
  if (valor === null || valor === undefined || valor === "") {
    return null;
  }
  if (typeof valor === "number") {
    return Number.isFinite(valor) ? valor.toFixed(2) : null;
  }
  const texto = valor.trim();
  return /^-?\d+(\.\d+)?$/.test(texto) ? Number(texto).toFixed(2) : null;
}

/** Texto decimal del backend a valor para un campo numérico (vacío si no hay dato). */
export function montoParaCampo(valor: string | null | undefined): ValorNumerico {
  return valor === null || valor === undefined ? "" : Number(valor);
}
