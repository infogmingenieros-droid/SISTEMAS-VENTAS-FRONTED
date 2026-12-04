import { Text, type TextProps, Tooltip } from "@mantine/core";

/** Caracteres que caben, aproximadamente, en una línea de una columna de texto. */
const CARACTERES_POR_LINEA = 48;

/**
 * Texto largo en tablas y listas (descripciones, razones sociales, objetos de contrato):
 * muestra hasta `lineas` líneas completas y, si el texto es más largo, lo ofrece entero en un
 * globo al pasar el puntero o tocarlo. Las fichas muestran siempre el texto completo.
 */
export function TextoRecortado({
  texto,
  lineas = 2,
  vacio = "—",
  ...props
}: {
  texto: string | null | undefined;
  lineas?: number;
  /** Texto cuando no hay dato. */
  vacio?: string;
} & Omit<TextProps, "lineClamp">) {
  if (!texto) {
    return (
      <Text size="sm" c="dimmed" {...props}>
        {vacio}
      </Text>
    );
  }
  const contenido = (
    <Text size="sm" lineClamp={lineas} style={{ overflowWrap: "anywhere" }} {...props}>
      {texto}
    </Text>
  );
  if (texto.length <= CARACTERES_POR_LINEA * lineas) {
    return contenido;
  }
  return (
    <Tooltip
      label={texto}
      multiline
      w={440}
      openDelay={300}
      events={{ hover: true, focus: false, touch: true }}
      styles={{ tooltip: { whiteSpace: "pre-line", lineHeight: 1.5 } }}
    >
      {contenido}
    </Tooltip>
  );
}
