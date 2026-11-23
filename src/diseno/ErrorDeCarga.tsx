import { Alert, Button, Group, Text } from "@mantine/core";
import { IconAlertTriangle, IconRefresh } from "@tabler/icons-react";
import { esErrorApi, mensajeDeError } from "@/api/errores";

/** Error al cargar datos: mensaje del backend, código de seguimiento y reintento. */
export function ErrorDeCarga({
  error,
  alReintentar,
  titulo = "No se pudieron cargar los datos",
}: {
  error: unknown;
  alReintentar?: () => void;
  titulo?: string;
}) {
  const idSolicitud = esErrorApi(error) ? error.idSolicitud : null;
  return (
    <Alert color="red" icon={<IconAlertTriangle />} title={titulo} role="alert">
      <Text size="sm">{mensajeDeError(error)}</Text>
      <Group justify="space-between" mt="sm" gap="xs">
        {idSolicitud ? (
          <Text size="xs" c="dimmed">
            Código de seguimiento: {idSolicitud}
          </Text>
        ) : (
          <span />
        )}
        {alReintentar && (
          <Button
            size="xs"
            variant="light"
            color="red"
            leftSection={<IconRefresh size={14} />}
            onClick={alReintentar}
          >
            Reintentar
          </Button>
        )}
      </Group>
    </Alert>
  );
}
