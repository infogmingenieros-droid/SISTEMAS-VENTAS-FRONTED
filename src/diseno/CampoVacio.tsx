import { Input } from "@mantine/core";
import type { ReactNode } from "react";

/**
 * Lugar de un campo de selección que no tiene opciones (p. ej., un cliente sin dirección
 * fiscal o un proyecto sin contratos): conserva la etiqueta y el alto de un campo, dice por qué
 * está vacío y ofrece la acción para resolverlo, en vez de un desplegable vacío.
 */
export function CampoVacio({
  etiqueta,
  mensaje,
  accion,
  error,
  obligatorio = false,
}: {
  etiqueta: ReactNode;
  mensaje: string;
  accion?: ReactNode;
  error?: ReactNode;
  obligatorio?: boolean;
}) {
  return (
    <Input.Wrapper label={etiqueta} error={error} withAsterisk={obligatorio}>
      <div className="gm-campo-vacio" data-error={error ? true : undefined}>
        <span title={mensaje}>{mensaje}</span>
        {accion}
      </div>
    </Input.Wrapper>
  );
}
