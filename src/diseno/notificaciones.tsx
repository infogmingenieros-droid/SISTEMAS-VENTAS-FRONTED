import { notifications } from "@mantine/notifications";
import { IconAlertTriangle, IconCheck } from "@tabler/icons-react";
import { esErrorApi, mensajeDeError } from "@/api/errores";

export function notificarExito(mensaje: string, titulo = "Cambios guardados") {
  notifications.show({
    color: "verde",
    title: titulo,
    message: mensaje,
    icon: <IconCheck size={18} />,
  });
}

/** Error de una operación, con el código de seguimiento para soporte. */
export function notificarError(error: unknown, titulo = "No se pudo completar la operación") {
  const id = esErrorApi(error) ? error.idSolicitud : null;
  notifications.show({
    color: "red",
    title: titulo,
    message: id ? `${mensajeDeError(error)} (código ${id})` : mensajeDeError(error),
    icon: <IconAlertTriangle size={18} />,
    autoClose: 8000,
  });
}
