import { Paper } from "@mantine/core";
import type { ReactNode } from "react";
import { DatosDetalle } from "@/diseno/DatosDetalle";

/**
 * Datos de solo lectura al inicio de un formulario (banco y número de una cuenta, cliente y
 * monto vigente de un contrato…): se leen como una ficha, no como campos deshabilitados.
 */
export function TarjetaResumen({
  datos,
  columnas = 2,
}: {
  datos: readonly { etiqueta: string; valor: ReactNode; completo?: boolean }[];
  columnas?: number;
}) {
  return (
    <Paper
      withBorder
      p="md"
      bg="var(--gm-superficie-suave)"
      aria-label="Datos que no se modifican"
      role="group"
    >
      <DatosDetalle datos={datos} columnas={columnas} compacto />
    </Paper>
  );
}
