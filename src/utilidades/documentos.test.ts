import { describe, expect, it } from "vitest";
import { ErrorApi } from "@/api/errores";
import { cambiosDe, erroresPorCampo, textoOpcional } from "@/diseno/formularios";
import { errorDocumento, esRucValido, nombreTipoDocumento } from "@/utilidades/documentos";
import { montoParaApi, montoParaCampo } from "@/utilidades/montos";

describe("documentos de identidad", () => {
  it.each([
    ["20555841095", true], // RUC de GM Ingenieros y Consultores
    ["20555841096", false], // dígito verificador errado
    ["30555841095", false], // prefijo inexistente
    ["2055584109", false], // 10 dígitos
  ])("RUC %s → %s", (ruc, valido) => {
    expect(esRucValido(ruc)).toBe(valido);
  });

  it("valida según el tipo de documento", () => {
    expect(errorDocumento("6", "20555841095")).toBeNull();
    expect(errorDocumento("6", "123")).toBe("El RUC debe tener 11 dígitos.");
    expect(errorDocumento("6", "30555841095")).toMatch(/RUC no válido/);
    expect(errorDocumento("1", "4567890")).toBe("El DNI debe tener 8 dígitos.");
    expect(errorDocumento("1", "45678901")).toBeNull();
    expect(errorDocumento("7", " ab-1234 ")).toBeNull();
    expect(errorDocumento("4", "x")).toMatch(/de 4 a 15/);
    expect(nombreTipoDocumento("4")).toBe("Carné de extranjería");
    expect(nombreTipoDocumento("9")).toBe("9");
  });
});

describe("formularios", () => {
  it("lleva los errores del backend a los campos", () => {
    const validacion = new ErrorApi({
      estado: 422,
      codigo: "VALIDACION",
      titulo: "Datos inválidos",
      errores: [
        { campo: "body.nombre_empresa", mensaje: "Muy corto.", tipo: "string_too_short" },
        { campo: "body.otro", mensaje: "Ignorado.", tipo: "x" },
      ],
    });
    expect(erroresPorCampo(validacion, ["nombre_empresa"])).toEqual({
      nombre_empresa: "Muy corto.",
    });

    const regla = new ErrorApi({
      estado: 409,
      codigo: "CLIENTE_DUPLICADO",
      titulo: "Conflicto",
      detalle: "Ya existe.",
    });
    expect(
      erroresPorCampo(regla, ["nro_documento"], { CLIENTE_DUPLICADO: "nro_documento" }),
    ).toEqual({
      nro_documento: "Ya existe.",
    });
    expect(erroresPorCampo(regla, ["nro_documento"])).toBeNull();
    expect(erroresPorCampo(new Error("x"), ["a"])).toBeNull();
  });

  it("envía en un PATCH solo lo que cambió", () => {
    expect(cambiosDe({ a: 1, b: "x", c: [1] }, { a: 1, b: "y", c: [1, 2] })).toEqual({
      b: "y",
      c: [1, 2],
    });
    expect(textoOpcional("  ")).toBeNull();
    expect(textoOpcional(" Lima ")).toBe("Lima");
  });

  it("convierte montos al texto decimal del backend", () => {
    expect(montoParaApi(1180)).toBe("1180.00");
    expect(montoParaApi("-15.5")).toBe("-15.50");
    expect(montoParaApi("")).toBeNull();
    expect(montoParaApi("abc")).toBeNull();
    expect(montoParaApi(Number.NaN)).toBeNull();
    expect(montoParaCampo("120.50")).toBe(120.5);
    expect(montoParaCampo(null)).toBe("");
  });
});
