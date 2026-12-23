/**
 * Documentos de identidad del catálogo SUNAT 06, con las mismas reglas que el backend
 * (`dominio/documentos.py`): la validación aquí solo adelanta el aviso al usuario.
 */
export type TipoDocumento = "0" | "1" | "4" | "6" | "7";

export const TIPOS_DOCUMENTO: readonly { value: TipoDocumento; label: string }[] = [
  { value: "6", label: "RUC" },
  { value: "1", label: "DNI" },
  { value: "4", label: "Carné de extranjería" },
  { value: "7", label: "Pasaporte" },
  { value: "0", label: "Doc. tributario de no domiciliado" },
];

export function nombreTipoDocumento(tipo: string): string {
  return TIPOS_DOCUMENTO.find((t) => t.value === tipo)?.label ?? tipo;
}

const PESOS_RUC = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2] as const;

/** RUC válido: 11 dígitos, prefijo 10/15/16/17/20 y dígito verificador módulo 11. */
export function esRucValido(numero: string): boolean {
  if (!/^(10|15|16|17|20)\d{9}$/.test(numero)) {
    return false;
  }
  const suma = PESOS_RUC.reduce((total, peso, i) => total + Number(numero[i]) * peso, 0);
  return (11 - (suma % 11)) % 10 === Number(numero[10]);
}

/** Mensaje de error del número según su tipo, o null si es válido. */
export function errorDocumento(tipo: string, numero: string): string | null {
  const limpio = numero.trim().toUpperCase();
  if (tipo === "6") {
    if (!/^\d{11}$/.test(limpio)) {
      return "El RUC debe tener 11 dígitos.";
    }
    return esRucValido(limpio)
      ? null
      : "RUC no válido: debe empezar en 10, 15, 16, 17 o 20 y tener el dígito verificador correcto.";
  }
  if (tipo === "1") {
    return /^\d{8}$/.test(limpio) ? null : "El DNI debe tener 8 dígitos.";
  }
  return /^[A-Z0-9-]{4,15}$/.test(limpio)
    ? null
    : "El documento debe tener de 4 a 15 caracteres alfanuméricos.";
}
