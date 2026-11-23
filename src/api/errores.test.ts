import { describe, expect, it } from "vitest";
import { ErrorApi, esErrorApi, leerJson, mensajeDeError } from "@/api/errores";

describe("ErrorApi", () => {
  it("interpreta el Problem Details del backend", () => {
    const error = ErrorApi.desdeRespuesta(new Response(null, { status: 422 }), {
      type: "about:blank",
      title: "Datos inválidos",
      status: 422,
      detail: "Revise los campos marcados.",
      codigo: "VALIDACION",
      request_id: "abc123",
      errores: [
        { campo: "body.ruc", mensaje: "RUC inválido.", tipo: "value_error" },
        { campo: "body.ruc", mensaje: "Debe tener 11 dígitos.", tipo: "value_error" },
      ],
    });

    expect(error).toMatchObject({
      estado: 422,
      codigo: "VALIDACION",
      titulo: "Datos inválidos",
      detalle: "Revise los campos marcados.",
      idSolicitud: "abc123",
    });
    expect(error.erroresPorCampo()).toEqual({ "body.ruc": "RUC inválido. Debe tener 11 dígitos." });
    expect(mensajeDeError(error)).toBe("Revise los campos marcados.");
  });

  it("sin Problem Details usa el estado HTTP y la cabecera X-Request-ID", () => {
    const respuesta = new Response("<html>", {
      status: 502,
      headers: { "X-Request-ID": "proxy-1" },
    });

    const error = ErrorApi.desdeRespuesta(respuesta, null);

    expect(error).toMatchObject({
      estado: 502,
      codigo: "ERROR_SERVIDOR",
      titulo: "Servidor no disponible",
      idSolicitud: "proxy-1",
    });
    expect(mensajeDeError(error)).toBe("Servidor no disponible");
  });

  it("distingue una falla de red", () => {
    const error = ErrorApi.deRed(new TypeError("Failed to fetch"));

    expect(error).toMatchObject({ estado: 0, codigo: "SIN_CONEXION" });
    expect(esErrorApi(error)).toBe(true);
    expect(esErrorApi(new Error("otro"))).toBe(false);
  });

  it("da un mensaje genérico ante errores que no son de la API", () => {
    expect(mensajeDeError(new Error("x"))).toMatch(/error inesperado/);
  });
});

describe("leerJson", () => {
  it("tolera cuerpos vacíos o que no son JSON", async () => {
    await expect(leerJson(new Response(""))).resolves.toBeNull();
    await expect(leerJson(new Response("no json"))).resolves.toBeNull();
    await expect(leerJson(new Response('{"a":1}'))).resolves.toEqual({ a: 1 });
  });
});
