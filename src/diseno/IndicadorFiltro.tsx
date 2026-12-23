import { Group, Text, ThemeIcon, UnstyledButton } from "@mantine/core";
import type { TablerIcon } from "@tabler/icons-react";
import type { CSSProperties, ReactNode } from "react";

/**
 * Indicador que además filtra el listado: una cifra con su contexto y un acento semántico
 * sobrio (franja superior e icono). Es un botón conmutador (`aria-pressed`): el activo se marca
 * con el borde y el fondo del acento, y un segundo clic quita el filtro. Sin `activo`, es un
 * acceso a otra vista.
 */
export function IndicadorFiltro({
  titulo,
  valor,
  detalle,
  icono: Icono,
  color,
  activo,
  alElegir,
  ayuda,
}: {
  titulo: string;
  valor: ReactNode;
  detalle?: ReactNode;
  icono: TablerIcon;
  /** Color del tema (red, blue, yellow, gray…). */
  color: string;
  /** Sin valor: la tarjeta lleva a otra vista en vez de filtrar (no es conmutador). */
  activo?: boolean;
  alElegir: () => void;
  /** Qué hace el clic (lector de pantalla y globo del navegador). */
  ayuda: string;
}) {
  return (
    <UnstyledButton
      className="gm-indicador-filtro"
      data-activo={activo || undefined}
      aria-pressed={activo}
      title={ayuda}
      onClick={alElegir}
      style={{ "--gm-acento": `var(--mantine-color-${color}-filled)` } as CSSProperties}
    >
      <Group component="span" justify="space-between" align="flex-start" wrap="nowrap">
        <Text component="span" size="sm" c="dimmed" fw={600}>
          {titulo}
        </Text>
        <ThemeIcon variant="light" color={color} size={34} radius="md" aria-hidden>
          <Icono size={19} stroke={1.7} />
        </ThemeIcon>
      </Group>
      <Text
        component="span"
        display="block"
        fz={26}
        fw={700}
        ff="heading"
        mt={4}
        className="gm-numero"
      >
        {valor}
      </Text>
      {detalle && (
        <Text size="xs" c="dimmed" mt={2} component="span" display="block">
          {detalle}
        </Text>
      )}
    </UnstyledButton>
  );
}
