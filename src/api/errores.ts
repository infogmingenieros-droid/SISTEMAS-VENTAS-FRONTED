import type { DetalleValidacion, Problema } from "@/api/esquema";

/**
 * Error de la API en formato RFC 9457 (Problem Details), con las extensiones del backend:
 * `codigo` estable para el frontend, `request_id` para soporte y `errores[]` por campo.
 */
export class ErrorApi extends Error {
  override readonly name = "ErrorApi";
  readonly estado: number;
  readonly codigo: string;
  readonly titulo: string;
  readonly detalle: string | null;
  readonly errores: DetalleValidacion[];
  readonly idSolicitud: string | null;

  constructor(datos: {
    estado: number;
    codigo: string;
    titulo: string;
    detalle?: string | null;
    errores?: DetalleValidacion[] | null;
    idSolicitud?: string | null;
    causa?: unknown;
  }) {
    super(datos.detalle ?? datos.titulo, { cause: datos.causa });
    this.estado = datos.estado;
    this.codigo = datos.codigo;
    this.titulo = datos.titulo;
    this.detalle = datos.detalle ?? null;
    this.errores = datos.errores ?? [];
    this.idSolicitud = datos.idSolicitud ?? null;
  }

  /** Construye el error a partir de una respuesta no exitosa y su cuerpo ya leído. */
  static desdeRespuesta(respuesta: Response, cuerpo: unknown): ErrorApi {
    const idCabecera = respuesta.headers.get("x-request-id");
    if (esProblema(cuerpo)) {
      return new ErrorApi({
        estado: cuerpo.status,
        codigo: cuerpo.codigo,
        titulo: cuerpo.title,
        detalle: cuerpo.detail ?? null,
        errores: cuerpo.errores ?? [],
        idSolicitud: cuerpo.request_id ?? idCabecera,
      });
    }
    return new ErrorApi({
      estado: respuesta.status,
      codigo: respuesta.status >= 500 ? "ERROR_SERVIDOR" : "ERROR_HTTP",
      titulo: TITULOS_HTTP[respuesta.status] ?? `Error HTTP ${respuesta.status}`,
      idSolicitud: idCabecera,
    });
  }

  /** Falla de red: el backend no respondió (caído, sin conexión o bloqueado). */
  static deRed(causa: unknown): ErrorApi {
    return new ErrorApi({
      estado: 0,
      codigo: "SIN_CONEXION",
      titulo: "No se pudo conectar con el servidor",
      detalle: "Revise su conexión a internet o vuelva a intentarlo en unos minutos.",
      causa,
    });
  }

  /** Errores de validación agrupados por campo (para mostrarlos en los formularios). */
  erroresPorCampo(): Record<string, string> {
    const porCampo: Record<string, string> = {};
    for (const { campo, mensaje } of this.errores) {
      const previo = porCampo[campo];
      porCampo[campo] = previo ? `${previo} ${mensaje}` : mensaje;
    }
    return porCampo;
  }
}

const TITULOS_HTTP: Record<number, string> = {
  400: "Solicitud inválida",
  401: "Sesión no válida",
  403: "Acceso denegado",
  404: "No encontrado",
  409: "Conflicto",
  422: "Datos inválidos",
  429: "Demasiadas solicitudes",
  500: "Error interno del servidor",
  502: "Servidor no disponible",
  503: "Servicio no disponible",
  504: "El servidor tardó demasiado en responder",
};

function esProblema(cuerpo: unknown): cuerpo is Problema {
  if (typeof cuerpo !== "object" || cuerpo === null) {
    return false;
  }
  const posible = cuerpo as Partial<Problema>;
  return (
    typeof posible.status === "number" &&
    typeof posible.title === "string" &&
    typeof posible.codigo === "string"
  );
}

export function esErrorApi(error: unknown): error is ErrorApi {
  return error instanceof ErrorApi;
}

/** Texto para mostrar al usuario a partir de cualquier error. */
export function mensajeDeError(error: unknown): string {
  if (esErrorApi(error)) {
    return error.detalle ?? error.titulo;
  }
  return "Ocurrió un error inesperado. Si persiste, comuníquese con el área de sistemas.";
}

/** Lee el cuerpo JSON de una respuesta sin fallar si está vacío o no es JSON. */
export async function leerJson(respuesta: Response): Promise<unknown> {
  const texto = await respuesta.text();
  if (!texto) {
    return null;
  }
  try {
    return JSON.parse(texto) as unknown;
  } catch {
    return null;
  }
}
