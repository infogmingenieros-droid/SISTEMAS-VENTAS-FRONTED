import { describe, expect, it } from "vitest";
import {
  fechaLarga,
  formatearDecimal,
  formatearEntero,
  formatearFecha,
  formatearFechaHora,
  formatearMoneda,
  formatearMonedaCompacta,
  formatearPorcentaje,
  hoyEnLima,
  mesCorto,
  plural,
  proporcionDe,
  saludo,
  simboloMoneda,
  textoLegible,
} from "@/utilidades/formato";
import { iniciales, nombreDeRol } from "@/utilidades/roles";

describe("formato de montos", () => {
  it.each([
    ["1180.00", "PEN", "S/ 1,180.00"],
    ["1234567.5", "PEN", "S/ 1,234,567.50"],
    ["950", "USD", "USD 950.00"],
    [-15.3, "PEN", "-S/ 15.30"],
    [null, "PEN", "—"],
    ["abc", "PEN", "—"],
  ])("%s %s → %s", (valor, moneda, esperado) => {
    expect(formatearMoneda(valor, moneda)).toBe(esperado);
  });

  it("abrevia para ejes y tarjetas", () => {
    // Intl separa la cifra de la unidad con un espacio no separable (U+00A0).
    expect(formatearMonedaCompacta("2496018.15")).toBe("S/\u00a02.5\u00a0M");
    expect(formatearMonedaCompacta(660036, "USD")).toBe("USD\u00a0660\u00a0k");
    expect(formatearMonedaCompacta(undefined)).toBe("—");
  });

  it("usa el código si la moneda no es conocida", () => {
    expect(simboloMoneda("EUR")).toBe("EUR");
    expect(formatearEntero(1234567)).toBe("1,234,567");
  });
});

describe("formato de fechas", () => {
  it("convierte fechas del backend sin desfase de zona horaria", () => {
    expect(formatearFecha("2026-01-01")).toBe("01/01/2026");
    expect(formatearFecha(null)).toBe("—");
  });

  it("muestra los instantes UTC en hora de Lima", () => {
    expect(formatearFechaHora("2026-11-23T15:04:00Z")).toBe("23/11/2026, 10:04");
    expect(formatearFechaHora("no-es-fecha")).toBe("no-es-fecha");
    expect(formatearFechaHora(undefined)).toBe("—");
  });

  it("calcula el día y el saludo con la hora de Lima (UTC−5)", () => {
    const nocheEnLima = new Date("2026-11-24T03:30:00Z"); // 23/11 22:30 en Lima
    expect(hoyEnLima(nocheEnLima)).toBe("2026-11-23");
    expect(saludo(nocheEnLima)).toBe("Buenas noches");
    expect(saludo(new Date("2026-11-23T13:00:00Z"))).toBe("Buenos días");
    expect(saludo(new Date("2026-11-23T20:00:00Z"))).toBe("Buenas tardes");
    expect(fechaLarga(nocheEnLima)).toBe("lunes, 23 de noviembre de 2026");
  });

  it("abrevia los meses como en el Perú", () => {
    expect([1, 9, 12, 13].map(mesCorto)).toEqual(["Ene", "Set", "Dic", "13"]);
  });
});

describe("roles", () => {
  it("muestra nombres legibles e iniciales", () => {
    expect(nombreDeRol("CONTABILIDAD")).toBe("Contabilidad");
    expect(nombreDeRol("JEFE_DE_PROYECTO")).toBe("Jefe de proyecto");
    expect(iniciales("  maría   quispe rojas ")).toBe("MQ");
  });
});

describe("plural y porcentajes", () => {
  it("concuerda el número con el sustantivo", () => {
    expect(plural(1, "factura")).toBe("1 factura");
    expect(plural(55, "factura")).toBe("55 facturas");
    expect(plural(0, "factura")).toBe("0 facturas");
    expect(plural(2, "autodetracción", "autodetracciones")).toBe("2 autodetracciones");
    expect(plural(1200, "abono")).toBe("1,200 abonos");
  });

  it("calcula la proporción en decimal exacto con un decimal", () => {
    expect(formatearPorcentaje("98000.25", "120000.00")).toBe("81.7\u00a0%");
    expect(formatearPorcentaje("1", "3")).toBe("33.3\u00a0%");
    expect(formatearPorcentaje("5", "0")).toBe("—");
    expect(formatearPorcentaje(null, "10")).toBe("—");
    expect(proporcionDe("25", "100")).toBe(25);
    expect(proporcionDe("x", "100")).toBeNull();
  });

  it("vuelve legible una clave técnica, con sus tildes", () => {
    expect(textoLegible("DETRACCION_MONTO_MINIMO")).toBe("Detracción monto mínimo");
    expect(textoLegible("nombre_empresa")).toBe("Nombre empresa");
    expect(textoLegible("sistema:migracion_042")).toBe("Sistema migración 042");
    expect(textoLegible("REUTILIZACION_TOKEN")).toBe("Reutilización token");
  });

  it("muestra los decimales de la API sin ceros sobrantes", () => {
    expect(formatearDecimal("12.00")).toBe("12");
    expect(formatearDecimal("2.5000")).toBe("2.5");
    expect(formatearDecimal("1500.0000")).toBe("1,500");
    expect(formatearDecimal(null)).toBe("—");
  });
});
