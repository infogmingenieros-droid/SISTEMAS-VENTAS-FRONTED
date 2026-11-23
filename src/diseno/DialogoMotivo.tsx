import { Alert, Button, Group, Modal, Stack, Text, Textarea } from "@mantine/core";
import { useState } from "react";
import { mensajeDeError } from "@/api/errores";

/**
 * Acción que exige un motivo (anular, revertir, rechazar, excluir…). El motivo queda en la
 * auditoría del backend; si la acción falla, el error se muestra sin cerrar el diálogo.
 */
export function DialogoMotivo({
  abierto,
  titulo,
  descripcion,
  etiquetaBoton,
  peligroso = true,
  alConfirmar,
  alCerrar,
}: {
  abierto: boolean;
  titulo: string;
  descripcion?: string;
  etiquetaBoton: string;
  peligroso?: boolean;
  alConfirmar: (motivo: string) => Promise<unknown>;
  alCerrar: () => void;
}) {
  const [motivo, setMotivo] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const cerrar = () => {
    setMotivo("");
    setError(null);
    alCerrar();
  };
  const confirmar = async () => {
    setEnviando(true);
    setError(null);
    try {
      await alConfirmar(motivo.trim());
      cerrar();
    } catch (fallo) {
      setError(mensajeDeError(fallo));
    } finally {
      setEnviando(false);
    }
  };
  return (
    <Modal opened={abierto} onClose={cerrar} title={titulo}>
      <Stack>
        {descripcion && <Text size="sm">{descripcion}</Text>}
        {error && (
          <Alert color="red" role="alert">
            {error}
          </Alert>
        )}
        <Textarea
          label="Motivo"
          withAsterisk
          autosize
          minRows={2}
          maxLength={500}
          value={motivo}
          onChange={(e) => setMotivo(e.currentTarget.value)}
        />
        <Group justify="flex-end">
          <Button variant="default" onClick={cerrar}>
            Cancelar
          </Button>
          <Button
            color={peligroso ? "red" : undefined}
            disabled={motivo.trim() === ""}
            loading={enviando}
            onClick={() => void confirmar()}
          >
            {etiquetaBoton}
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
