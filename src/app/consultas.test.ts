import { describe, expect, it } from "vitest";
import { ErrorApi } from "@/api/errores";
import { crearClienteConsultas } from "@/app/consultas";

describe("crearClienteConsultas", () => {
  it("no reintenta errores 4xx y reintenta hasta dos veces los demás", () => {
    const reintentar = crearClienteConsultas().getDefaultOptions().queries?.retry as (
      intentos: number,
      error: unknown,
    ) => boolean;
    const error = (estado: number) => new ErrorApi({ estado, codigo: "X", titulo: "X" });

    expect(reintentar(0, error(404))).toBe(false);
    expect(reintentar(0, error(422))).toBe(false);
    expect(reintentar(0, error(503))).toBe(true);
    expect(reintentar(1, ErrorApi.deRed(new TypeError()))).toBe(true);
    expect(reintentar(2, error(500))).toBe(false);
  });
});
