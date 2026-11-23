import { Button, Center, Code, Stack, Text, ThemeIcon, Title } from "@mantine/core";
import { IconAlertTriangle, IconRefresh } from "@tabler/icons-react";
import { isRouteErrorResponse, useRouteError } from "react-router";
import { NoEncontrada } from "@/modulos/sistema/NoEncontrada";

/**
 * Error inesperado al mostrar una vista (por ejemplo, una versión nueva publicada mientras
 * la pestaña estaba abierta y ya no existe el archivo que se intentaba cargar).
 */
export function ErrorDeRuta() {
  const error = useRouteError();
  if (isRouteErrorResponse(error) && error.status === 404) {
    return <NoEncontrada />;
  }
  const detalle = error instanceof Error ? error.message : null;
  return (
    <Center mih="70vh" p="md">
      <Stack align="center" ta="center" gap="sm" maw={520}>
        <ThemeIcon size={64} radius="xl" color="red" variant="light">
          <IconAlertTriangle size={34} stroke={1.6} />
        </ThemeIcon>
        <Title order={3}>No se pudo mostrar esta vista</Title>
        <Text c="dimmed">
          Recargue la página. Si el problema continúa, comuníquese con el área de sistemas e indique
          lo que estaba haciendo.
        </Text>
        {import.meta.env.DEV && detalle && <Code block>{detalle}</Code>}
        <Button leftSection={<IconRefresh size={18} />} onClick={() => window.location.reload()}>
          Recargar
        </Button>
      </Stack>
    </Center>
  );
}
