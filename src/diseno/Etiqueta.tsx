import { Tooltip } from "@mantine/core";
import { IconHelpCircle } from "@tabler/icons-react";

/**
 * Etiqueta de un campo con una ayuda discreta «(?)» en un globo, en lugar de un párrafo de
 * instrucciones bajo el campo.
 */
export function Etiqueta({ texto, ayuda }: { texto: string; ayuda: string }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
      {texto}
      <Tooltip label={ayuda} events={{ hover: true, focus: true, touch: true }}>
        <span style={{ display: "inline-flex", cursor: "help" }}>
          <IconHelpCircle size={14} color="var(--mantine-color-dimmed)" aria-hidden />
        </span>
      </Tooltip>
    </span>
  );
}
