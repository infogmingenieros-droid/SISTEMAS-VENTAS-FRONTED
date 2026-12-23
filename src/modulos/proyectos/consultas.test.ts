import { describe, expect, it } from "vitest";
import {
  agruparAmbito,
  nombrePropio,
  textoPlazo,
  tituloContrato,
} from "@/modulos/proyectos/consultas";

describe("Presentación de proyectos y contratos", () => {
  it("convierte los nombres del INEI a nombre propio", () => {
    expect(nombrePropio("SAN MARTIN DE PORRES")).toBe("San Martin de Porres");
    expect(nombrePropio("LOS OLIVOS")).toBe("Los Olivos");
  });

  it("agrupa los distritos por provincia sin repetirla", () => {
    const lima = { departamento: "LIMA", provincia: "LIMA" };
    expect(
      agruparAmbito([
        { ...lima, distrito: "LOS OLIVOS" },
        { ...lima, distrito: "COMAS" },
        { ...lima, distrito: "SAN MARTIN DE PORRES" },
        { departamento: "CUSCO", provincia: null, distrito: null },
      ]),
    ).toEqual(["Lima: Comas, Los Olivos, San Martin de Porres", "Cusco"]);
    expect(
      agruparAmbito([
        { ...lima, distrito: null },
        { ...lima, distrito: "COMAS" },
      ]),
    ).toEqual(["Lima (toda la provincia): Comas"]);
  });

  it("titula un contrato sin número por su tipo y describe el plazo", () => {
    expect(tituloContrato({ numero_documento: null, tipo_contrato: "PRINCIPAL" })).toBe(
      "Contrato principal",
    );
    expect(tituloContrato({ numero_documento: "OS-7", tipo_contrato: "ADENDA" })).toBe("OS-7");
    expect(textoPlazo("2026-03-01", null)).toBe("Desde 01/03/2026 (sin fecha fin)");
    expect(textoPlazo(null, "2026-12-31")).toBe("Hasta 31/12/2026");
    expect(textoPlazo("2026-03-01", "2026-12-31")).toBe("01/03/2026 al 31/12/2026");
    expect(textoPlazo(null, null)).toBeNull();
  });
});
