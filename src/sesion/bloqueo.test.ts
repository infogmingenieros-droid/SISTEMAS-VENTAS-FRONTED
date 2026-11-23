import { describe, expect, it, vi } from "vitest";
import { bloqueoEntrePestanas, bloqueoLocal } from "@/sesion/bloqueo";

describe("bloqueoLocal", () => {
  it("ejecuta las tareas de a una, en orden, aunque alguna falle", async () => {
    const bloqueo = bloqueoLocal();
    const orden: string[] = [];
    const tarea = (nombre: string, falla = false) =>
      bloqueo(async () => {
        orden.push(`inicio ${nombre}`);
        await new Promise((resolver) => setTimeout(resolver, 1));
        orden.push(`fin ${nombre}`);
        if (falla) {
          throw new Error(nombre);
        }
        return nombre;
      });

    const resultados = await Promise.allSettled([tarea("a"), tarea("b", true), tarea("c")]);

    expect(orden).toEqual(["inicio a", "fin a", "inicio b", "fin b", "inicio c", "fin c"]);
    expect(resultados.map((r) => r.status)).toEqual(["fulfilled", "rejected", "fulfilled"]);
  });
});

describe("bloqueoEntrePestanas", () => {
  it("usa la Web Locks API cuando el navegador la ofrece", async () => {
    const request = vi.fn(
      async (_nombre: string, _opciones: unknown, tarea: () => Promise<string>) => tarea(),
    );
    vi.stubGlobal("navigator", { locks: { request } });

    await expect(bloqueoEntrePestanas("gm:prueba")(async () => "listo")).resolves.toBe("listo");
    expect(request).toHaveBeenCalledWith("gm:prueba", { mode: "exclusive" }, expect.any(Function));
  });

  it("sin Web Locks serializa dentro de la pestaña", async () => {
    vi.stubGlobal("navigator", {});

    await expect(bloqueoEntrePestanas("gm:prueba")(async () => 42)).resolves.toBe(42);
  });
});
