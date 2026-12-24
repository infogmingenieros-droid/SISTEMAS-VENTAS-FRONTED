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
    Badge: { defaultProps: { tt: "none", fw: 600 } },
    Card: { defaultProps: { withBorder: true, radius: "md", padding: "lg", shadow: "xs" } },
    Paper: { defaultProps: { radius: "md" } },
    Tooltip: { defaultProps: { withArrow: true, openDelay: 300, multiline: true, maw: 300 } },
    Notification: { defaultProps: { radius: "md" } },
    // Diálogos: a 5vh del borde (alto máximo 90vh) con cabecera fija y fondo translúcido.
    Modal: {
      defaultProps: {
        yOffset: "5vh",
        radius: "lg",
        overlayProps: { backgroundOpacity: 0.4, blur: 3 },
      },
    },
    Drawer: { defaultProps: { overlayProps: { backgroundOpacity: 0.4, blur: 3 } } },
  },
});

/**
 * Texto de las variantes «light» (insignias, alertas, botones claros) en modo claro: los tonos
 * por defecto de Mantine quedan por debajo de 4.5:1 sobre su propio fondo; estos lo superan
 * (WCAG 2.2 AA, 1.4.3).
 */
const TEXTO_LIGERO_LEGIBLE: Record<string, string> = {
  gray: "#495057",
  red: "#c92a2a",
  pink: "#a61e4d",
  grape: "#862e9c",
  violet: "#5f3dc4",
  indigo: "#364fc7",
  blue: "#1864ab",
  cyan: "#0b7285",
  teal: "#087f5b",
  green: "#237032",
  lime: "#4a7a0a",
  yellow: "#8a5300",
  orange: "#b2400b",
};

/**
 * Variables propias: menú lateral (siempre oscuro, como el encabezado del sitio de GM), lienzo
 * de las páginas, superficies suaves (resúmenes de solo lectura, encabezados de tabla) y el
 * vidrio de la barra superior y los menús desplegables.
 */
export const variablesCss: CSSVariablesResolver = () => ({
  variables: {
    "--gm-color-hoja": COLORES_MARCA.hoja,
  },
  // Series de los gráficos, validadas con el validador de dataviz sobre la tarjeta de cada modo
  // (blanco / #1C2837): verde GM (cobrado) frente a índigo (facturado neto), ΔE CVD ≥ 16.9 y
  // contraste ≥ 3:1; y los tres niveles de la antigüedad de cartera (al día, atraso de hasta 90
  // días y atraso mayor), que el eje y la leyenda nombran siempre (el color nunca va solo).
  light: {
    ...Object.fromEntries(
      Object.entries(TEXTO_LIGERO_LEGIBLE).map(([color, valor]) => [
        `--mantine-color-${color}-light-color`,
        valor,
      ]),
    ),
    // Texto atenuado y marcadores de posición con contraste ≥ 4.5:1 sobre blanco y el lienzo.
    "--mantine-color-dimmed": "#5B6676",
    "--mantine-color-placeholder": "#6B7480",
    "--gm-lateral-fondo": COLORES_MARCA.marino,
    "--gm-lateral-borde": "rgba(255, 255, 255, 0.08)",
    "--gm-pagina-fondo": "#F8FAFC",
    "--gm-superficie-suave": "#F1F5F9",
    "--gm-vidrio": "rgba(255, 255, 255, 0.78)",
    "--gm-serie-1": "#007F60",
    "--gm-serie-2": "#2A78D6",
    "--gm-serie-neto": "#5B5FC7",
    "--gm-tramo-al-dia": "#2F9E78",
    "--gm-tramo-atraso": "#D3961C",
    "--gm-tramo-grave": "#D04A4A",
  },
  dark: {
    // Gris «light» (insignias neutras como «Del sistema», «Histórica», íconos): el tono de
    // Mantine queda casi negro sobre las tarjetas marino; un velo claro con texto gris claro
    // (≥ 7:1) se lee como neutro.
    "--mantine-color-gray-light": "rgba(255, 255, 255, 0.08)",
    "--mantine-color-gray-light-hover": "rgba(255, 255, 255, 0.12)",
    "--mantine-color-gray-light-color": "#C9D1DB",
    "--gm-lateral-fondo": "#151F2B",
    "--gm-lateral-borde": "rgba(255, 255, 255, 0.06)",
    "--gm-pagina-fondo": "#18222F",
    "--gm-superficie-suave": "#202C3B",
    "--gm-vidrio": "rgba(28, 40, 55, 0.78)",
    "--gm-serie-1": "#1F9E78",
    "--gm-serie-2": "#3987E5",
    "--gm-serie-neto": "#8A8FF0",
    "--gm-tramo-al-dia": "#3DB389",
    "--gm-tramo-atraso": "#C99230",
    "--gm-tramo-grave": "#EA5A6E",
  },
});
