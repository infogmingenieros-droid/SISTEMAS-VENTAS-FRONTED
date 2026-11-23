import { Card, Group, Text, ThemeIcon } from "@mantine/core";
import type { TablerIcon } from "@tabler/icons-react";
import type { ReactNode } from "react";

/** Tarjeta de indicador: una cifra principal con su contexto debajo. */
export function Indicador({
  titulo,
  valor,
  detalle,
  icono: Icono,
  color = "verde",
}: {
  titulo: string;
  valor: ReactNode;
  detalle?: ReactNode;
  icono: TablerIcon;
  color?: string;
}) {
  return (
    <Card padding="lg">
      <Group justify="space-between" align="flex-start" wrap="nowrap">
        <Text size="sm" c="dimmed" fw={600}>
          {titulo}
        </Text>
        <ThemeIcon variant="light" color={color} size={36} radius="md" aria-hidden>
          <Icono size={20} stroke={1.7} />
        </ThemeIcon>
      </Group>
      {/* div: el valor puede traer varias líneas (una cifra por moneda). */}
      <Text
        component="div"
        fz={26}
        fw={700}
        ff="heading"
        mt={6}
        style={{ fontVariantNumeric: "tabular-nums" }}
      >
        {valor}
      </Text>
      {detalle && (
        <Text size="xs" c="dimmed" mt={4} component="div">
          {detalle}
        </Text>
      )}
    </Card>
  );
}
