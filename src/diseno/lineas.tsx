import { Badge, type BadgeProps, type MantineColor } from "@mantine/core";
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

/** Insignia de la línea de servicio con su nombre completo, color e ícono. */
export function InsigniaLinea({
  linea,
  ...props
}: { linea: { codigo: string; nombre: string } } & BadgeProps) {
  const { color, icono: Icono } = estiloDeLinea(linea.codigo);
  return (
    <Badge
      variant="light"
      color={color}
      radius="sm"
      leftSection={<Icono size={12} stroke={2} aria-hidden />}
      style={{ maxWidth: "100%" }}
      {...props}
    >
      {linea.nombre}
    </Badge>
  );
}
