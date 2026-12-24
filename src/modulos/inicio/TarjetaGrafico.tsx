import { Card, Group, SegmentedControl, Text, Title } from "@mantine/core";
import { type ReactNode, useState } from "react";

/**
 * Tarjeta para un gráfico con su vista de tabla equivalente (accesibilidad: el dato nunca
 * depende solo del color ni de ver el gráfico).
 */
export function TarjetaGrafico({
  titulo,
  subtitulo,
  grafico,
  tabla,
  acciones,
}: {
  titulo: string;
  subtitulo?: ReactNode;
  grafico: ReactNode;
  tabla: ReactNode;
  acciones?: ReactNode;
}) {
  const [vista, setVista] = useState<"grafico" | "tabla">("grafico");
  return (
    <Card padding="lg" h="100%">
      {/* El título cede ancho (y pasa a varias líneas): el selector queda siempre arriba a la
          derecha, igual en las cuatro tarjetas (en un teléfono baja bajo el título). */}
      <Group
        justify="space-between"
        align="flex-start"
        mb="md"
        gap="sm"
        className="gm-cabecera-grafico"
      >
        <div style={{ minWidth: 0, flex: 1 }}>
          <Title order={4} fz="md">
            {titulo}
          </Title>
          {subtitulo && (
            <Text size="xs" c="dimmed" mt={2}>
              {subtitulo}
            </Text>
          )}
        </div>
        <Group gap="xs" wrap="nowrap" style={{ flexShrink: 0 }}>
          {acciones}
          <SegmentedControl<"grafico" | "tabla">
            size="xs"
            value={vista}
            onChange={setVista}
            data={[
              { value: "grafico", label: "Gráfico" },
              { value: "tabla", label: "Tabla" },
            ]}
            aria-label={`Vista de ${titulo}`}
          />
        </Group>
      </Group>
      {vista === "grafico" ? grafico : tabla}
    </Card>
  );
}
