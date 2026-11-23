import { Button, Center, Paper, Stack, Text, ThemeIcon, Title } from "@mantine/core";
import { IconRefresh, IconWifiOff } from "@tabler/icons-react";
import type { ErrorApi } from "@/api/errores";

/** El backend no respondió al recuperar la sesión: no es un cierre de sesión. */
export function SinConexion({
  error,
  alReintentar,
}: {
  error: ErrorApi;
  alReintentar: () => void;
}) {
  return (
    <Center h="100dvh" p="md" bg="var(--gm-pagina-fondo)">
      <Paper withBorder p="xl" maw={440} w="100%">
        <Stack align="center" ta="center" gap="md">
          <ThemeIcon size={56} radius="xl" color="orange" variant="light">
            <IconWifiOff size={30} />
          </ThemeIcon>
          <Title order={3}>{error.titulo}</Title>
          <Text c="dimmed">{error.detalle ?? "Vuelva a intentarlo en unos minutos."}</Text>
          {error.idSolicitud && (
            <Text size="xs" c="dimmed">
              Código de seguimiento: {error.idSolicitud}
            </Text>
          )}
          <Button leftSection={<IconRefresh size={18} />} onClick={alReintentar}>
            Reintentar
          </Button>
        </Stack>
      </Paper>
    </Center>
  );
}
