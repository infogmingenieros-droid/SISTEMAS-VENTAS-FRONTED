import { Box, type BoxProps, type MantineColor, Tooltip } from "@mantine/core";
import {
  type Icon,
  IconBriefcase,
  IconBuildingCommunity,
  IconClipboardCheck,
  IconHelmet,
  IconLeaf,
  IconMapPin,
  IconRoad,
  IconSchool,
  IconUsersGroup,
} from "@tabler/icons-react";

/**
 * Identidad de cada línea de servicio: un color y un ícono vectorial sobrio, iguales en el
 * catálogo, la lista de proyectos y la ficha de cada proyecto.
 */
const ESTILOS: Record<string, { color: MantineColor; icono: Icon }> = {
  PAC: { color: "teal", icono: IconBuildingCommunity },
  SST: { color: "orange", icono: IconHelmet },
  AMBIENTAL: { color: "green", icono: IconLeaf },
  SOCIAL: { color: "grape", icono: IconUsersGroup },
  PREDIAL: { color: "cyan", icono: IconMapPin },
  VIAL: { color: "indigo", icono: IconRoad },
  SUPERVISION: { color: "blue", icono: IconClipboardCheck },
  CAPACITACION: { color: "pink", icono: IconSchool },
};

const ESTILO_GENERAL = { color: "gray" as MantineColor, icono: IconBriefcase };

export function estiloDeLinea(codigo: string | null | undefined) {
  return (codigo && ESTILOS[codigo]) || ESTILO_GENERAL;
}

/**
 * Línea de servicio como texto neutro con un punto de color discreto (6 px): se lee como dato,
 * no como etiqueta llamativa. Si el nombre no cabe, se recorta con «…» y el globo lo muestra
 * completo (también con el teclado).
 */
export function InsigniaLinea({
  linea,
  ...props
}: { linea: { codigo: string; nombre: string } } & BoxProps) {
  const { color } = estiloDeLinea(linea.codigo);
  return (
    <Tooltip label={linea.nombre} openDelay={300} multiline maw={320}>
      <Box
        component="span"
        className="gm-linea-servicio"
        tabIndex={0}
        aria-label={`Línea de servicio: ${linea.nombre}`}
        {...props}
      >
        <span
          className="gm-linea-punto"
          style={{ backgroundColor: `var(--mantine-color-${color}-6)` }}
          aria-hidden
        />
        <span className="gm-linea-nombre">{linea.nombre}</span>
      </Box>
    </Tooltip>
  );
}
