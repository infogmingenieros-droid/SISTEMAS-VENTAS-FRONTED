import { describe, expect, it, vi } from "vitest";
import { crearCanal, esMensajeSesion } from "@/sesion/canal";

describe("esMensajeSesion", () => {
  it.each([
    [{ tipo: "token", valor: "t", expiraEn: 1 }, true],
    [{ tipo: "cierre", motivo: "expirada" }, true],
    [{ tipo: "cierre", motivo: "inventado" }, false],
    [{ tipo: "token", valor: 1, expiraEn: 1 }, false],
    [{ tipo: "otro" }, false],
    ["texto", false],
    [null, false],
  ])("%j → %s", (dato, esperado) => {
    expect(esMensajeSesion(dato)).toBe(esperado);
  });
});

describe("crearCanal", () => {
  it("entrega los mensajes a las demás pestañas e ignora los ajenos", async () => {
    const pestanaA = crearCanal("gm-ventas:prueba");
    const pestanaB = crearCanal("gm-ventas:prueba");
    const recibidos = vi.fn();
    const baja = pestanaB.escuchar(recibidos);
    const ajeno = new BroadcastChannel("gm-ventas:prueba");

    ajeno.postMessage({ tipo: "malicioso" });
    pestanaA.publicar({ tipo: "cierre", motivo: "cerrada" });

    await vi.waitFor(() =>
      expect(recibidos).toHaveBeenCalledExactlyOnceWith({ tipo: "cierre", motivo: "cerrada" }),
    );
    baja();
    ajeno.close();
  });

  it("sin BroadcastChannel funciona en modo aislado", () => {
    vi.stubGlobal("BroadcastChannel", undefined);
    const canal = crearCanal();

    expect(() => canal.publicar({ tipo: "cierre", motivo: "cerrada" })).not.toThrow();
    expect(canal.escuchar(() => undefined)).toBeTypeOf("function");
  });
});
