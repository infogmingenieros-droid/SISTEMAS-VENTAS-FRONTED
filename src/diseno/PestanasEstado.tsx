import { SegmentedControl, type SegmentedControlProps } from "@mantine/core";
import { formatearEntero } from "@/utilidades/formato";

export interface OpcionEstado<V extends string> {
  valor: V;
  etiqueta: string;
  /** Cantidad de registros en ese estado; se omite mientras no se conoce. */
  cantidad?: number;
}

/**
 * Pestañas segmentadas de estado con su contador («Activas (3) | Inactivas (1)»): reemplazan a
 * los interruptores «Mostrar inactivos» en todos los listados.
 */
export function PestanasEstado<V extends string>({
  valor,
  alCambiar,
  opciones,
  etiqueta,
  ...props
}: {
  valor: V;
  alCambiar: (valor: V) => void;
  opciones: readonly OpcionEstado<V>[];
  etiqueta: string;
} & Omit<SegmentedControlProps, "data" | "value" | "onChange">) {
  return (
    <SegmentedControl
      value={valor}
      onChange={(nuevo) => alCambiar(nuevo as V)}
      aria-label={etiqueta}
      data={opciones.map((opcion) => ({
        value: opcion.valor,
        label:
          opcion.cantidad === undefined
            ? opcion.etiqueta
            : `${opcion.etiqueta} (${formatearEntero(opcion.cantidad)})`,
      }))}
      {...props}
    />
  );
}
