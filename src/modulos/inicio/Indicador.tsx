import { Card, Group, Text, ThemeIcon } from "@mantine/core";
import { IconArrowRight, type TablerIcon } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { Link } from "react-router";

/**
 * Tarjeta de indicador: una cifra principal con su contexto debajo. Con `enlace`, toda la
 * tarjeta lleva a la vista que explica la cifra (flecha y realce al pasar el puntero).
 */
export function Indicador({
  titulo,
  valor,
  detalle,
  icono: Icono,
  color = "verde",
  enlace,
  ayuda,
  insignia,
  pie,
}: {
  titulo: string;
  valor: ReactNode;
  detalle?: ReactNode;
  icono: TablerIcon;
  color?: string;
  /** Ruta de la vista de detalle. */
  enlace?: string;
  /** Adónde lleva la tarjeta (globo del navegador). */
  ayuda?: string;
  /** Marca junto al título (p. ej. «Actual» cuando la cifra no depende del año). */
  insignia?: ReactNode;
  /** Contenido al pie, como una barra de avance. */
  pie?: ReactNode;
}) {
  const contenido = (
    <>
      <Group justify="space-between" align="flex-start" wrap="nowrap">
        <Group gap={6} component="span" style={{ minWidth: 0 }}>
          <Text size="sm" c="dimmed" fw={600} component="span">
            {titulo}
          </Text>
          {insignia}
        </Group>
        <ThemeIcon variant="light" color={color} size={36} radius="md" aria-hidden>
          <Icono size={20} stroke={1.7} />
        </ThemeIcon>
      </Group>
      {/* div: el valor puede traer varias líneas (una cifra por moneda). */}
      <Text component="div" fz={26} fw={700} ff="heading" mt={6} className="gm-numero">
        {valor}
      </Text>
      {detalle && (
        <Text size="xs" c="dimmed" mt={4} component="div">
          {detalle}
        </Text>
      )}
      {(pie || enlace) && (
        <Group justify="space-between" align="flex-end" gap="sm" mt="auto" pt="sm" wrap="nowrap">
          <div style={{ flex: 1 }}>{pie}</div>
          {enlace && <IconArrowRight size={16} className="gm-indicador-flecha" aria-hidden />}
        </Group>
      )}
    </>
  );
  if (enlace) {
    return (
      <Card padding="lg" component={Link} to={enlace} title={ayuda} className="gm-indicador-enlace">
        {contenido}
      </Card>
    );
  }
  return (
    <Card padding="lg" h="100%">
      {contenido}
    </Card>
  );
}
