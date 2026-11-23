import { esErrorApi, mensajeDeError } from "@/api/errores";

/**
 * Traduce un error del backend a errores por campo del formulario.
 *
 * - Validación (422 VALIDACION): `errores[].campo` llega como «body.nombre_empresa»; los
 *   formularios usan los mismos nombres de campo que la API.
 * - Reglas de negocio (`codigo`, sin `errores[]`): `codigosPorCampo` indica a qué campo
 *   pertenece cada código (p. ej. DOCUMENTO_INVALIDO → nro_documento).
 *
 * Devuelve null si el error no corresponde a ningún campo (se muestra como aviso general).
 */
export function erroresPorCampo(
  error: unknown,
  campos: readonly string[],
  codigosPorCampo: Readonly<Record<string, string>> = {},
): Record<string, string> | null {
  if (!esErrorApi(error)) {
    return null;
  }
  const resultado: Record<string, string> = {};
  for (const { campo, mensaje } of error.errores) {
    const ruta = campo.replace(/^body\./, "");
    if (campos.includes(ruta)) {
      const previo = resultado[ruta];
      resultado[ruta] = previo ? `${previo} ${mensaje}` : mensaje;
    }
  }
  const campoDelCodigo = codigosPorCampo[error.codigo];
  if (campoDelCodigo && campos.includes(campoDelCodigo)) {
    resultado[campoDelCodigo] = mensajeDeError(error);
  }
  return Object.keys(resultado).length > 0 ? resultado : null;
}

/**
 * Solo los campos que cambiaron respecto de los valores iniciales (cuerpo de un PATCH: el
 * backend aplica únicamente los campos enviados).
 */
export function cambiosDe<T extends Record<string, unknown>>(
  iniciales: T,
  actuales: T,
): Partial<T> {
  const cambios: Partial<T> = {};
  for (const clave of Object.keys(actuales) as (keyof T)[]) {
    if (JSON.stringify(actuales[clave]) !== JSON.stringify(iniciales[clave])) {
      cambios[clave] = actuales[clave];
    }
  }
  return cambios;
}

/** Texto vacío → null (los campos opcionales del backend no aceptan textos vacíos). */
export function textoOpcional(valor: string | null | undefined): string | null {
  const limpio = valor?.trim() ?? "";
  return limpio === "" ? null : limpio;
}
