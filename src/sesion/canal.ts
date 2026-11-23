/** Por qué terminó una sesión: decide el mensaje de la pantalla de ingreso. */
export type MotivoCierre = "cerrada" | "expirada" | "revocada" | "inactivo" | "invalida";

/** Mensajes entre pestañas del mismo navegador (mismo origen). */
export type MensajeSesion =
  | { tipo: "token"; valor: string; expiraEn: number }
  | { tipo: "cierre"; motivo: MotivoCierre };

export interface CanalSesion {
  publicar(mensaje: MensajeSesion): void;
  escuchar(oyente: (mensaje: MensajeSesion) => void): () => void;
}

const MOTIVOS: readonly string[] = ["cerrada", "expirada", "revocada", "inactivo", "invalida"];

export function esMensajeSesion(dato: unknown): dato is MensajeSesion {
  if (typeof dato !== "object" || dato === null) {
    return false;
  }
  const mensaje = dato as Record<string, unknown>;
  if (mensaje.tipo === "token") {
    return typeof mensaje.valor === "string" && typeof mensaje.expiraEn === "number";
  }
  return (
    mensaje.tipo === "cierre" &&
    typeof mensaje.motivo === "string" &&
    MOTIVOS.includes(mensaje.motivo)
  );
}

/**
 * Canal entre pestañas con BroadcastChannel. Si el navegador no lo soporta, cada pestaña
 * funciona por su cuenta (renueva su propio token, igual serializado por el bloqueo).
 */
export function crearCanal(nombre = "gm-ventas:sesion"): CanalSesion {
  if (typeof BroadcastChannel === "undefined") {
    return { publicar: () => undefined, escuchar: () => () => undefined };
  }
  const canal = new BroadcastChannel(nombre);
  return {
    publicar: (mensaje) => canal.postMessage(mensaje),
    escuchar: (oyente) => {
      const manejador = (evento: MessageEvent<unknown>) => {
        if (esMensajeSesion(evento.data)) {
          oyente(evento.data);
        }
      };
      canal.addEventListener("message", manejador);
      return () => canal.removeEventListener("message", manejador);
    },
  };
}
