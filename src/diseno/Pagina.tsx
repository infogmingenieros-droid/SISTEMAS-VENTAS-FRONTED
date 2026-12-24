import { Group, Stack, Text, Title } from "@mantine/core";
import { useDocumentTitle } from "@mantine/hooks";
import type { ReactNode } from "react";
import { useAnunciarRegistro } from "@/diseno/migas";

/**
 * Encabezado estándar de cada vista: título (que puede ocupar varias líneas sin desplazar las
 * acciones), descripción y acciones arriba a la derecha. En una vista de detalle, `volver`
 * indica el listado de origen: el título aparece en las migas de la barra superior (con el
 * listado como enlace) y «Volver» regresa a él si se entró directo por la dirección.
 */
export function Pagina({
  titulo,
  descripcion,
  acciones,
  volver,
  miga,
  insignias,
  children,
}: {
  titulo: string;
  descripcion?: ReactNode;
  acciones?: ReactNode;
  /** Ruta del listado de origen: convierte la vista en una ficha dentro de las migas. */
  volver?: string;
  /** Nombre corto del registro en las migas (por defecto, el título). */
  miga?: string;
  /** Insignias junto al título (estado, tipo). */
  insignias?: ReactNode;
  children: ReactNode;
}) {
  useDocumentTitle(`${titulo} · GM Ventas`);
  useAnunciarRegistro(miga ?? titulo, volver);
  return (
    <Stack gap="lg">
      <Group justify="space-between" align="flex-start" gap="md" wrap="nowrap">
        <div style={{ minWidth: 0, flex: 1 }}>
          <Group gap="xs" align="center" wrap="wrap">
            <Title order={2} style={{ minWidth: 0, overflowWrap: "anywhere" }}>
              {titulo}
            </Title>
            {insignias}
          </Group>
          {descripcion && (
            // div: la descripción puede traer insignias o grupos, que no caben en un <p>.
            <Text c="dimmed" size="sm" mt={4} component="div">
              {descripcion}
            </Text>
          )}
        </div>
        {acciones && (
          <Group gap="sm" wrap="nowrap" style={{ flexShrink: 0 }}>
            {acciones}
          </Group>
        )}
      </Group>
      {children}
    </Stack>
  );
}
