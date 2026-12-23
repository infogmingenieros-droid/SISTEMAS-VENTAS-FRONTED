import { Badge, Button, Divider, Group, Paper, Stack, Text, Title, Tooltip } from "@mantine/core";
import { IconDeviceFloppy } from "@tabler/icons-react";
import type { ReactNode } from "react";

/** Fila «etiqueta … valor» del resumen; los importes van alineados a la derecha. */
export function FilaResumen({
  etiqueta,
  valor,
  destacado = false,
}: {
  etiqueta: ReactNode;
  valor: ReactNode;
  destacado?: boolean;
}) {
  return (
    <Group justify="space-between" align="baseline" gap="sm" wrap="nowrap">
      <Text
        size="sm"
        c={destacado ? undefined : "dimmed"}
        fw={destacado ? 700 : 400}
        style={{ flexShrink: 0 }}
      >
        {etiqueta}
      </Text>
      <Text
        component="div"
        size={destacado ? "lg" : "sm"}
        fw={destacado ? 700 : 500}
        ta="right"
        style={{ minWidth: 0, fontVariantNumeric: "tabular-nums", overflowWrap: "anywhere" }}
      >
        {valor}
      </Text>
    </Group>
  );
}

/**
 * Panel lateral «Resumen del comprobante»: fijo al desplazar en pantallas anchas, con el origen
 * del cálculo (estimado en vivo o calculado por el sistema), las filas del comprobante y, al pie,
 * Guardar borrador y Cancelar.
 */
export function ResumenComprobante({
  calculado,
  fechaCalculo,
  children,
  soloLectura,
  guardando,
  textoGuardar,
  alCancelar,
}: {
  /** El cálculo del backend al guardar (true) o una estimación mientras se edita (false). */
  calculado: boolean;
  fechaCalculo?: string;
  children: ReactNode;
  soloLectura: boolean;
  guardando: boolean;
  textoGuardar: string;
  alCancelar: () => void;
}) {
  return (
    <Paper
      withBorder
      radius="lg"
      p="lg"
      className="gm-resumen-comprobante"
      component="aside"
      aria-label="Resumen del comprobante"
    >
      <Group justify="space-between" align="center" mb="md" gap="xs">
        <Title order={3} fz="md">
          Resumen del comprobante
        </Title>
        {calculado ? (
          <Badge color="verde" variant="light" radius="sm">
            {fechaCalculo ? `Calculado al ${fechaCalculo}` : "Calculado"}
          </Badge>
        ) : (
          <Tooltip
            label="Vista previa con las tasas de hoy; el sistema lo confirma al guardar el borrador."
            multiline
            w={260}
          >
            <Badge color="gray" variant="light" radius="sm" style={{ cursor: "help" }}>
              Estimado
            </Badge>
          </Tooltip>
        )}
      </Group>
      <Stack gap={10}>{children}</Stack>
      {!soloLectura && (
        <>
          <Divider my="md" />
          <Stack gap="xs">
            <Button
              type="submit"
              fullWidth
              loading={guardando}
              leftSection={<IconDeviceFloppy size={18} />}
            >
              {textoGuardar}
            </Button>
            <Button variant="default" fullWidth onClick={alCancelar}>
              Cancelar
            </Button>
          </Stack>
        </>
      )}
    </Paper>
  );
}

/** Recuadro de la detracción (SPOT) dentro del resumen. */
export function RecuadroDetraccion({ children }: { children: ReactNode }) {
  return (
    <Paper radius="md" p="sm" bg="var(--gm-superficie-suave)" withBorder>
      <Text size="xs" fw={700} tt="uppercase" lts="0.05em" c="dimmed" mb={8}>
        Detracción (SPOT)
      </Text>
      <Stack gap={6}>{children}</Stack>
    </Paper>
  );
}
