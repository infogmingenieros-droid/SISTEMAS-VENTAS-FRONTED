import { type CSSVariablesResolver, createTheme, type MantineColorsTuple } from "@mantine/core";

/**
 * Identidad visual de GM Ingenieros y Consultores (www.gmingenieros.com.pe):
 * azul marino corporativo, verde de la hoja del logo y tipografías Poppins (títulos)
 * y Open Sans (texto), las mismas de su sitio web.
 */
export const COLORES_MARCA = {
  marino: "#1C2837",
  verde: "#007F60",
  hoja: "#00C870",
  turquesa: "#00AA95",
} as const;

/** Verde corporativo (base #007F60 en el tono 6): color primario de la aplicación. */
const verde: MantineColorsTuple = [
  "#EBF5F2",
  "#CCE5DF",
  "#9ECEC3",
  "#73B9A8",
  "#47A38D",
  "#219075",
  "#007F60",
  "#006C52",
  "#005943",
  "#004635",
];

/** Verde brillante de la hoja del logo (base #00C870 en el tono 5): acentos sobre fondo oscuro. */
const hoja: MantineColorsTuple = [
  "#E6FAF1",
  "#BFF1DB",
  "#8CE6BF",
  "#59DBA2",
  "#2BD188",
  "#00C870",
  "#00AA5F",
  "#008C4E",
  "#006E3E",
  "#00542F",
];

/** Azul marino corporativo (base #1C2837 en el tono 7). */
const marino: MantineColorsTuple = [
  "#E8EAEB",
  "#D2D4D7",
  "#B2B6BB",
  "#92989F",
  "#727A83",
  "#525C67",
  "#37424F",
  "#1C2837",
  "#17212D",
  "#121A24",
];

/** Escala oscura con matiz marino: el modo oscuro usa el azul de la marca como fondo. */
const dark: MantineColorsTuple = [
  "#D5D9DF",
  "#B4BBC5",
  "#8C96A4",
  "#667183",
  "#4A5568",
  "#364154",
  "#263244",
  "#1C2837",
  "#151F2B",
  "#0F1720",
];

const FUENTE_TEXTO =
  '"Open Sans Variable", "Open Sans", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const FUENTE_TITULOS = 'Poppins, "Open Sans Variable", system-ui, -apple-system, sans-serif';

export const tema = createTheme({
  primaryColor: "verde",
  primaryShade: { light: 6, dark: 5 },
  colors: { verde, hoja, marino, dark },
  fontFamily: FUENTE_TEXTO,
  fontFamilyMonospace: '"Cascadia Code", Consolas, "SFMono-Regular", Menlo, monospace',
  // Una sola escala de títulos: Poppins 600 con interlineado compacto (como el ingreso); el
  // texto corrido usa Open Sans con interlineado amplio para leer objetos y observaciones.
  headings: {
    fontFamily: FUENTE_TITULOS,
    fontWeight: "600",
    sizes: {
      h1: { fontSize: "2rem", lineHeight: "1.2" },
      h2: { fontSize: "1.625rem", lineHeight: "1.25" },
      h3: { fontSize: "1.25rem", lineHeight: "1.3" },
      h4: { fontSize: "1.0625rem", lineHeight: "1.35" },
      h5: { fontSize: "0.9375rem", lineHeight: "1.4" },
      h6: { fontSize: "0.875rem", lineHeight: "1.4" },
    },
  },
  lineHeights: { xs: "1.45", sm: "1.5", md: "1.55", lg: "1.6", xl: "1.65" },
  defaultRadius: "md",
  cursorType: "pointer",
  autoContrast: true,
  components: {
    Button: { defaultProps: { fw: 600 } },
    Card: { defaultProps: { withBorder: true, radius: "md", padding: "lg" } },
    Paper: { defaultProps: { radius: "md" } },
    Tooltip: { defaultProps: { withArrow: true, openDelay: 300 } },
    Notification: { defaultProps: { radius: "md" } },
  },
});

/** Variables propias para el menú lateral (siempre oscuro, como el encabezado del sitio de GM). */
export const variablesCss: CSSVariablesResolver = () => ({
  variables: {
    "--gm-color-hoja": COLORES_MARCA.hoja,
  },
  // Series de los gráficos: verde GM y azul, validadas para daltonismo (ΔE CVD ≥ 18) y
  // contraste ≥ 3:1 sobre la tarjeta de cada modo (blanco / #1C2837).
  light: {
    "--gm-lateral-fondo": COLORES_MARCA.marino,
    "--gm-lateral-borde": "rgba(255, 255, 255, 0.08)",
    "--gm-pagina-fondo": "#F4F6F8",
    "--gm-serie-1": "#007F60",
    "--gm-serie-2": "#2A78D6",
  },
  dark: {
    "--gm-lateral-fondo": "#151F2B",
    "--gm-lateral-borde": "rgba(255, 255, 255, 0.06)",
    "--gm-pagina-fondo": "#18222F",
    "--gm-serie-1": "#1F9E78",
    "--gm-serie-2": "#3987E5",
  },
});
