import { describe, expect, it } from "vitest";
import { destinoSeguro } from "@/sesion/guardas";

describe("destinoSeguro", () => {
  it.each([
    ["/clientes?texto=acme", "/clientes?texto=acme"],
    [null, "/"],
    ["https://sitio-malicioso.example", "/"],
    ["//sitio-malicioso.example", "/"],
    ["/\\sitio-malicioso.example", "/"],
    ["clientes", "/"],
    ["/ingresar?siguiente=/x", "/"],
  ])("%s → %s", (siguiente, esperado) => {
    expect(destinoSeguro(siguiente)).toBe(esperado);
  });
});
