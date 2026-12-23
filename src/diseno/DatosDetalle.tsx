import { SimpleGrid, Stack, Text } from "@mantine/core";
import type { ReactNode } from "react";

export interface DatoDetalle {
  etiqueta: string;
  valor: ReactNode;
  /** Ocupa todo el ancho de la ficha (observaciones, objetos y otros textos largos). */
  completo?: boolean;
}

/** Pares etiqueta–valor de una ficha (datos de un cliente, un contrato, un usuario…). */
export function DatosDetalle({
  datos,
  columnas = 3,
  compacto = false,
}: {
  datos: readonly DatoDetalle[];
  columnas?: number;
  /** Ficha dentro de un diálogo: columnas desde pantallas pequeñas y menos separación. */
  compacto?: boolean;
}) {
  return (
    <SimpleGrid
      cols={compacto ? { base: 1, xs: columnas } : { base: 1, sm: 2, lg: columnas }}
      spacing={compacto ? "md" : "lg"}
      verticalSpacing={compacto ? "sm" : "md"}
    >
      {datos.map(({ etiqueta, valor, completo }) => (
        <Stack key={etiqueta} gap={2} style={completo ? { gridColumn: "1 / -1" } : undefined}>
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
