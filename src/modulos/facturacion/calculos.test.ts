import { describe, expect, it } from "vitest";
import {
  describirTipoOperacion,
  estimarDetraccion,
  estimarTotales,
  tipoOperacion,
} from "@/modulos/facturacion/calculos";

describe("Estimación del resumen del comprobante", () => {
  it("calcula el IGV redondeado al céntimo y el total", () => {
    expect(estimarTotales("10000.00", "18.00")).toEqual({
      valorVenta: "10000.00",
      igv: "1800.00",
      total: "11800.00",
    });
    expect(estimarTotales("0.05", "18.00")).toMatchObject({ igv: "0.01", total: "0.06" });
    expect(estimarTotales("100.00", undefined)).toMatchObject({ igv: null, total: null });
  });

  it("aplica la detracción en soles enteros sobre el monto mínimo", () => {
    const base = { moneda: "PEN", tipoCambio: null, sujeta: true, minimoSoles: "700.00" };
    expect(estimarDetraccion({ ...base, total: "11800.00", porcentaje: "12.00" })).toEqual({
      aplica: true,
      montoSoles: "1416",
      enMoneda: "1416",
      neto: "10384.00",
    });
    expect(estimarDetraccion({ ...base, total: "700.00", porcentaje: "12.00" })).toMatchObject({
      aplica: false,
      neto: "700.00",
    });
    expect(
      estimarDetraccion({ ...base, sujeta: false, total: "9000.00", porcentaje: "12.00" }),
    ).toMatchObject({ aplica: false });
    expect(estimarDetraccion({ ...base, total: "9000.00", porcentaje: undefined })).toBeNull();
    expect(estimarDetraccion({ ...base, total: null, porcentaje: "12.00" })).toBeNull();
  });

  it("en dólares convierte con el tipo de cambio y descuenta en la moneda de la factura", () => {
    const usd = { moneda: "USD", sujeta: true, porcentaje: "12.00", minimoSoles: "700.00" };
    // 1,000.00 × 3.7500 = S/ 3,750.00 → detracción S/ 450 = USD 120.00.
    expect(estimarDetraccion({ ...usd, total: "1000.00", tipoCambio: "3.7500" })).toEqual({
      aplica: true,
      montoSoles: "450",
      enMoneda: "120.00",
      neto: "880.00",
    });
    expect(estimarDetraccion({ ...usd, total: "1000.00", tipoCambio: "" })).toBeNull();
  });

  it("el tipo de operación sigue a la detracción (catálogo 51)", () => {
    expect(tipoOperacion(true)).toBe("1001 · Sujeta a detracción");
    expect(tipoOperacion(false)).toBe("0101 · Venta interna");
    expect(tipoOperacion(null)).toBe("—");
  });

  it("describe el tipo de operación registrado con el catálogo 51", () => {
    expect(describirTipoOperacion("1001")).toBe("1001 · Operación sujeta a detracción");
    expect(describirTipoOperacion("0101")).toBe("0101 · Venta interna");
    expect(describirTipoOperacion("0200")).toBe("0200");
    expect(describirTipoOperacion(null)).toBeNull();
    expect(describirTipoOperacion(" ")).toBeNull();
  });
});
