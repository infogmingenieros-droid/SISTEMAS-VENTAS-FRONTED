import { Group, Stack, Text, Title } from "@mantine/core";
import { useDocumentTitle } from "@mantine/hooks";
import type { ReactNode } from "react";

/** Encabezado estándar de cada vista: título, descripción y acciones a la derecha. */
export function Pagina({
  titulo,
  descripcion,
  acciones,
  children,
}: {
  titulo: string;
  descripcion?: ReactNode;
  acciones?: ReactNode;
  children: ReactNode;
}) {
  useDocumentTitle(`${titulo} · GM Ventas`);
  return (
    <Stack gap="lg">
      <Group justify="space-between" align="flex-end" gap="md">
        <div>
          <Title order={2}>{titulo}</Title>
          {descripcion && (
            // div: la descripción puede traer insignias o grupos, que no caben en un <p>.
            <Text c="dimmed" size="sm" mt={4} component="div">
              {descripcion}
            </Text>
          )}
        </div>
        {acciones && <Group gap="sm">{acciones}</Group>}
      </Group>
      {children}
    </Stack>
  );
}
