import { SimpleGrid, Stack, Text } from "@mantine/core";
import type { ReactNode } from "react";

/** Pares etiqueta–valor de una ficha (datos de un cliente, un contrato, un usuario…). */
export function DatosDetalle({
  datos,
  columnas = 3,
}: {
  datos: readonly { etiqueta: string; valor: ReactNode }[];
  columnas?: number;
}) {
  return (
    <SimpleGrid cols={{ base: 1, sm: 2, lg: columnas }} spacing="lg" verticalSpacing="md">
      {datos.map(({ etiqueta, valor }) => (
        <Stack key={etiqueta} gap={2}>
          <Text size="xs" c="dimmed" fw={600} tt="uppercase" lts="0.04em">
            {etiqueta}
          </Text>
          <Text size="sm" component="div" className="gm-valor-ficha">
            {valor === null || valor === undefined || valor === "" ? "—" : valor}
          </Text>
        </Stack>
      ))}
    </SimpleGrid>
  );
}
