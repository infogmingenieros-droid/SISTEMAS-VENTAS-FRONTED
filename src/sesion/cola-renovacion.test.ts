import { describe, expect, it, vi } from "vitest";
import { ErrorApi } from "@/api/errores";
import { AlmacenToken } from "@/sesion/almacen-token";
import { type Bloqueo, bloqueoLocal } from "@/sesion/bloqueo";
import { ColaDeRenovacion, type TokenRenovado } from "@/sesion/cola-renovacion";

const AHORA = 1_000_000;

function crearCola({
  almacen = new AlmacenToken(() => AHORA),
  bloqueo = bloqueoLocal(),
  solicitarRenovacion = vi.fn(
    async (): Promise<TokenRenovado> => ({
      access_token: "nuevo",
      expires_in: 900,
    }),
  ),
  difundir = vi.fn(),
}: Partial<{
  almacen: AlmacenToken;
  bloqueo: Bloqueo;
  solicitarRenovacion: () => Promise<TokenRenovado>;
  difundir: (valor: string, expiraEn: number) => void;
}> = {}) {
  const cola = new ColaDeRenovacion({ almacen, bloqueo, solicitarRenovacion, difundir });
  return { cola, almacen, solicitarRenovacion, difundir };
}

describe("ColaDeRenovacion", () => {
  it("con un token vigente no canjea la cookie", async () => {
    const { cola, almacen, solicitarRenovacion } = crearCola();
    almacen.fijar("vigente", AHORA + 600_000);

    await expect(cola.obtener()).resolves.toBe("vigente");
    expect(solicitarRenovacion).not.toHaveBeenCalled();
  });

  it("renueva antes del vencimiento real (margen de 30 s)", async () => {
    const { cola, almacen, solicitarRenovacion } = crearCola();
    almacen.fijar("por-vencer", AHORA + 20_000);

    await expect(cola.obtener()).resolves.toBe("nuevo");
    expect(solicitarRenovacion).toHaveBeenCalledTimes(1);
  });

  it("varias peticiones simultáneas con el token vencido comparten UNA renovación", async () => {
    const { cola, solicitarRenovacion, difundir } = crearCola();

    const tokens = await Promise.all(Array.from({ length: 8 }, () => cola.obtener()));

    expect(tokens).toEqual(Array(8).fill("nuevo"));
    expect(solicitarRenovacion).toHaveBeenCalledTimes(1);
    expect(difundir).toHaveBeenCalledExactlyOnceWith("nuevo", AHORA + 900_000);
  });

  it("usa el token que otra pestaña difundió mientras esperaba el bloqueo", async () => {
    const almacen = new AlmacenToken(() => AHORA);
    const bloqueoConOtraPestana: Bloqueo = async (tarea) => {
      // Mientras esta pestaña espera, otra renueva y su token llega por el canal.
      almacen.fijar("de-otra-pestana", AHORA + 900_000);
      return tarea();
    };
    const { cola, solicitarRenovacion } = crearCola({ almacen, bloqueo: bloqueoConOtraPestana });

    await expect(cola.obtener()).resolves.toBe("de-otra-pestana");
    expect(solicitarRenovacion).not.toHaveBeenCalled();
  });

  it("nunca devuelve el token que el backend acaba de rechazar", async () => {
    const almacen = new AlmacenToken(() => AHORA);
    almacen.fijar("rechazado", AHORA + 900_000);
    const bloqueoQueCambiaVersion: Bloqueo = async (tarea) => {
      almacen.fijar("rechazado", AHORA + 900_000);
      return tarea();
    };
    const { cola, solicitarRenovacion } = crearCola({ almacen, bloqueo: bloqueoQueCambiaVersion });

    await expect(cola.renovar("rechazado")).resolves.toBe("nuevo");
    expect(solicitarRenovacion).toHaveBeenCalledTimes(1);
  });

  it("si la renovación falla, todas las peticiones en espera reciben el error", async () => {
    const fallo = new ErrorApi({ estado: 401, codigo: "SESION_EXPIRADA", titulo: "Sesión" });
    const solicitarRenovacion = vi
      .fn<() => Promise<TokenRenovado>>()
      .mockRejectedValueOnce(fallo)
      .mockResolvedValueOnce({ access_token: "segundo-intento", expires_in: 900 });
    const { cola } = crearCola({ solicitarRenovacion });

    const resultados = await Promise.allSettled([cola.obtener(), cola.obtener(), cola.obtener()]);

    expect(resultados.every((r) => r.status === "rejected" && r.reason === fallo)).toBe(true);
    expect(solicitarRenovacion).toHaveBeenCalledTimes(1);
    // La cola se libera: el siguiente pedido vuelve a intentar.
    await expect(cola.obtener()).resolves.toBe("segundo-intento");
  });

  it("dos pestañas con la cookie compartida nunca la canjean en paralelo", async () => {
    // Backend simulado con rotación y detección de reutilización, como /auth/refrescar.
    let cookieVigente = "cookie-1";
    const canjeadas = new Set<string>();
    let enParalelo = 0;
    let maximoEnParalelo = 0;
    const solicitarRenovacion = vi.fn(async (): Promise<TokenRenovado> => {
      const enviada = cookieVigente; // el navegador envía la cookie actual
      enParalelo += 1;
      maximoEnParalelo = Math.max(maximoEnParalelo, enParalelo);
      await new Promise((resolver) => setTimeout(resolver, 5));
      enParalelo -= 1;
      if (canjeadas.has(enviada)) {
        throw new ErrorApi({ estado: 401, codigo: "SESION_REVOCADA", titulo: "Reutilización" });
      }
      canjeadas.add(enviada);
      cookieVigente = `cookie-${canjeadas.size + 1}`;
      return { access_token: `token-${canjeadas.size}`, expires_in: 900 };
    });

    const bloqueoCompartido = bloqueoLocal(); // hace las veces de navigator.locks
    const almacenA = new AlmacenToken(() => AHORA);
    const almacenB = new AlmacenToken(() => AHORA);
    const pestanaA = crearCola({
      almacen: almacenA,
      bloqueo: bloqueoCompartido,
      solicitarRenovacion,
      difundir: (valor, expiraEn) => almacenB.fijar(valor, expiraEn),
    });
    const pestanaB = crearCola({
      almacen: almacenB,
      bloqueo: bloqueoCompartido,
      solicitarRenovacion,
      difundir: (valor, expiraEn) => almacenA.fijar(valor, expiraEn),
    });

    const [tokenA, tokenB] = await Promise.all([pestanaA.cola.obtener(), pestanaB.cola.obtener()]);

    expect(maximoEnParalelo).toBe(1);
    expect(solicitarRenovacion).toHaveBeenCalledTimes(1);
    expect(tokenA).toBe("token-1");
    expect(tokenB).toBe("token-1");
  });
});
