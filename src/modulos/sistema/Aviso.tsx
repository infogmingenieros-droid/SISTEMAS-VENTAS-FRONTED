import { Button, Center, Stack, Text, ThemeIcon, Title } from "@mantine/core";
import type { TablerIcon } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { Link } from "react-router";

/** Mensaje centrado dentro del marco (sin permiso, no encontrada, en preparación…). */
export function Aviso({
  icono: Icono,
  color = "verde",
  titulo,
  children,
  accion = { etiqueta: "Ir al inicio", ruta: "/" },
}: {
  icono: TablerIcon;
  color?: string;
  titulo: string;
  children: ReactNode;
  accion?: { etiqueta: string; ruta: string } | null;
}) {
  return (
    <Center mih="60vh">
      <Stack align="center" ta="center" gap="sm" maw={520}>
        <ThemeIcon size={64} radius="xl" color={color} variant="light">
          <Icono size={34} stroke={1.6} />
        </ThemeIcon>
        <Title order={3}>{titulo}</Title>
        <Text c="dimmed">{children}</Text>
        {accion && (
          <Button component={Link} to={accion.ruta} variant="light" mt="xs">
            {accion.etiqueta}
          </Button>
        )}
      </Stack>
    </Center>
  );
}
