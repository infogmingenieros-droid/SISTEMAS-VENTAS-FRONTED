import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import type { PerfilUsuario } from "@/api/esquema";

/**
 * Resumen de detracciones sin pendientes: lo consulta la campana de alertas de la barra
 * superior en cualquier vista. Las pruebas que necesiten otro lo declaran con `servidor.use`.
 */
export const resumenDetraccionesVacio = {
  por_estado: [],
  vencidas: 0,
  monto_vencido: "0.00",
  autodetracciones_requeridas: 0,
  movimientos_por_estado: {},
  registradas_sin_extracto: 0,
};

/** Backend simulado: cada prueba declara las respuestas que necesita. */
export const servidor = setupServer(
  http.get("*/api/v1/detracciones/resumen", () => HttpResponse.json(resumenDetraccionesVacio)),
);

/** Cuerpo Problem Details (RFC 9457) igual al del backend. */
export function problema(estado: number, codigo: string, detalle?: string) {
  return HttpResponse.json(
    {
      type: "about:blank",
      title: "Error",
      status: estado,
      codigo,
      detail: detalle ?? null,
      request_id: "req-prueba",
    },
    { status: estado, headers: { "Content-Type": "application/problem+json" } },
  );
}

export function tokenEmitido(valor = "token-renovado", segundos = 900) {
  return HttpResponse.json({ access_token: valor, token_type: "bearer", expires_in: segundos });
}

/**
 * Sesión simulada: la cookie de refresco es válida si `conSesion`; el perfil determina los
 * permisos. El inicio de sesión acepta la clave «clave-correcta».
 */
export function manejadoresSesion(perfil: PerfilUsuario, { conSesion = true } = {}) {
  return [
    http.post("*/api/v1/auth/refrescar", () =>
      conSesion ? tokenEmitido() : problema(401, "SESION_INVALIDA", "No hay una sesión activa."),
    ),
    http.get("*/api/v1/auth/yo", ({ request }) =>
      request.headers.get("Authorization")?.startsWith("Bearer ")
        ? HttpResponse.json(perfil)
        : problema(401, "NO_AUTENTICADO"),
    ),
    http.post("*/api/v1/auth/login", async ({ request }) => {
      const { clave } = (await request.json()) as { usuario: string; clave: string };
      if (clave !== "clave-correcta") {
        return problema(401, "CREDENCIALES_INVALIDAS", "Usuario o contraseña incorrectos.");
      }
      return HttpResponse.json({
        access_token: "token-inicial",
        token_type: "bearer",
        expires_in: 900,
        usuario: perfil,
      });
    }),
    http.post("*/api/v1/auth/logout", () => new HttpResponse(null, { status: 204 })),
  ];
}
