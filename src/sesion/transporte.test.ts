import { HttpResponse, http } from "msw";
import { describe, expect, it, vi } from "vitest";
import { ErrorApi } from "@/api/errores";
import { problema, servidor } from "@/pruebas/servidor";
import { crearFetchConSesion, motivoDeCierre } from "@/sesion/transporte";

const URL_CLIENTES = `${window.location.origin}/api/v1/clientes`;

function crearTransporte(tokens: string[] = ["token-1"]) {
  const pendientes = [...tokens];
  const cola = {
    obtener: vi.fn(async () => tokens[0] ?? ""),
    renovar: vi.fn(async (_rechazado?: string) => {
      pendientes.shift();
      return pendientes[0] ?? "sin-token";
    }),
  };
  const alTerminar = vi.fn();
  return { fetchConSesion: crearFetchConSesion({ cola, alTerminar }), cola, alTerminar };
}

describe("fetchConSesion", () => {
  it("envía el token de acceso en la cabecera Authorization", async () => {
    servidor.use(
      http.get(URL_CLIENTES, ({ request }) =>
        HttpResponse.json({ autorizacion: request.headers.get("Authorization") }),
      ),
    );
    const { fetchConSesion } = crearTransporte();

    const respuesta = await fetchConSesion(new Request(URL_CLIENTES));

    await expect(respuesta.json()).resolves.toEqual({ autorizacion: "Bearer token-1" });
  });

  it("ante TOKEN_EXPIRADO renueva y reintenta una vez con el mismo cuerpo", async () => {
    const recibidos: { token: string | null; cuerpo: unknown }[] = [];
    servidor.use(
      http.post(URL_CLIENTES, async ({ request }) => {
        recibidos.push({
          token: request.headers.get("Authorization"),
          cuerpo: await request.json(),
        });
        return request.headers.get("Authorization") === "Bearer token-2"
          ? HttpResponse.json({ id: 1 }, { status: 201 })
          : problema(401, "TOKEN_EXPIRADO", "La sesión expiró.");
      }),
    );
    const { fetchConSesion, cola, alTerminar } = crearTransporte(["token-1", "token-2"]);

    const respuesta = await fetchConSesion(
      new Request(URL_CLIENTES, { method: "POST", body: JSON.stringify({ nombre: "ACME" }) }),
    );

    expect(respuesta.status).toBe(201);
    expect(cola.renovar).toHaveBeenCalledExactlyOnceWith("token-1");
    expect(recibidos).toEqual([
      { token: "Bearer token-1", cuerpo: { nombre: "ACME" } },
      { token: "Bearer token-2", cuerpo: { nombre: "ACME" } },
    ]);
    expect(alTerminar).not.toHaveBeenCalled();
  });

  it("un 401 que no es de vencimiento termina la sesión sin reintentar", async () => {
    servidor.use(http.get(URL_CLIENTES, () => problema(401, "SESION_REVOCADA")));
    const { fetchConSesion, cola, alTerminar } = crearTransporte();

    const respuesta = await fetchConSesion(new Request(URL_CLIENTES));

    expect(respuesta.status).toBe(401);
    expect(cola.renovar).not.toHaveBeenCalled();
    expect(alTerminar).toHaveBeenCalledExactlyOnceWith("revocada");
  });

  it("si la renovación es rechazada (401), termina la sesión y propaga el error", async () => {
    const fallo = new ErrorApi({ estado: 401, codigo: "SESION_EXPIRADA", titulo: "Sesión" });
    const alTerminar = vi.fn();
    const fetchConSesion = crearFetchConSesion({
      cola: { obtener: vi.fn().mockRejectedValue(fallo), renovar: vi.fn() },
      alTerminar,
    });

    await expect(fetchConSesion(new Request(URL_CLIENTES))).rejects.toBe(fallo);
    expect(alTerminar).toHaveBeenCalledExactlyOnceWith("expirada");
  });

  it("una falla de red al renovar NO cierra la sesión", async () => {
    const alTerminar = vi.fn();
    const fetchConSesion = crearFetchConSesion({
      cola: {
        obtener: vi.fn().mockRejectedValue(ErrorApi.deRed(new TypeError())),
        renovar: vi.fn(),
      },
      alTerminar,
    });

    await expect(fetchConSesion(new Request(URL_CLIENTES))).rejects.toMatchObject({
      codigo: "SIN_CONEXION",
    });
    expect(alTerminar).not.toHaveBeenCalled();
  });

  it("si el reintento también es rechazado, termina la sesión", async () => {
    servidor.use(http.get(URL_CLIENTES, () => problema(401, "TOKEN_EXPIRADO")));
    const { fetchConSesion, alTerminar } = crearTransporte(["token-1", "token-2"]);

    const respuesta = await fetchConSesion(new Request(URL_CLIENTES));

    expect(respuesta.status).toBe(401);
    expect(alTerminar).toHaveBeenCalledExactlyOnceWith("invalida");
  });
});

describe("motivoDeCierre", () => {
  it.each([
    ["SESION_EXPIRADA", "expirada"],
    ["SESION_REVOCADA", "revocada"],
    ["USUARIO_INACTIVO", "inactivo"],
    ["TOKEN_INVALIDO", "invalida"],
    ["", "invalida"],
  ])("%s → %s", (codigo, motivo) => {
    expect(motivoDeCierre(codigo)).toBe(motivo);
  });
});
