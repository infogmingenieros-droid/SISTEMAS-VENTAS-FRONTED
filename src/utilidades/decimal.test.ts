import { describe, expect, it } from "vitest";
import { comparar, decimalParaApi, multiplicar, sumar } from "@/utilidades/decimal";

describe("decimal exacto", () => {
  it("multiplica sin errores de punto flotante y redondea medio hacia arriba", () => {
    expect(multiplicar("0.1", 3)).toBe("0.30");
    expect(multiplicar("1.005", 1)).toBe("1.01");
    expect(multiplicar("2.5", "1.333333")).toBe("3.33");
    expect(multiplicar("-1.005", 1)).toBe("-1.01");
    expect(multiplicar("abc", 1)).toBeNull();
  });

  it("suma importes ignorando los vacíos", () => {
    expect(sumar(["0.10", "0.20", "", "x", 0.3])).toBe("0.60");
    expect(sumar([])).toBe("0.00");
    expect(sumar(["1180.00", "-1180.00"])).toBe("0.00");
  });

  it("prepara valores para la API con sus decimales", () => {
    expect(decimalParaApi(3.7525, 4)).toBe("3.7525");
    expect(decimalParaApi("3.75255", 4)).toBe("3.7526");
    expect(decimalParaApi("1", 6)).toBe("1.000000");
    expect(decimalParaApi("", 2)).toBeNull();
    expect(decimalParaApi("1e3", 2)).toBeNull();
  });

  it("compara importes", () => {
    expect(comparar("10.00", 10)).toBe(0);
    expect(comparar("9.99", "10")).toBe(-1);
    expect(comparar("10.01", "10")).toBe(1);
    expect(comparar("x", 1)).toBeNull();
  });
});
