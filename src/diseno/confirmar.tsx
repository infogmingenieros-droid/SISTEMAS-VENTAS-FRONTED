import { Text } from "@mantine/core";
import { modals } from "@mantine/modals";
import type { ReactNode } from "react";

/**
 * Pide confirmación antes de una acción sensible. Devuelve una promesa que se resuelve con
 * `true` si el usuario confirma.
 */
export function confirmar({
  titulo,
  mensaje,
  etiquetaConfirmar = "Confirmar",
  peligrosa = false,
}: {
  titulo: string;
  mensaje: ReactNode;
  etiquetaConfirmar?: string;
  peligrosa?: boolean;
}): Promise<boolean> {
  return new Promise((resolver) => {
    modals.openConfirmModal({
      title: titulo,
      centered: true,
      children: <Text size="sm">{mensaje}</Text>,
      labels: { confirm: etiquetaConfirmar, cancel: "Cancelar" },
      confirmProps: { color: peligrosa ? "red" : undefined },
      onConfirm: () => resolver(true),
      onCancel: () => resolver(false),
      onClose: () => resolver(false),
    });
  });
}
