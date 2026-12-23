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

/**
 * Backend simulado: cada prueba declara las respuestas que necesita. Por defecto responde las
 * consultas comunes de la barra (alertas) y las tasas y parámetros del resumen de comprobantes.
 */
export const servidor = setupServer(
  http.get("*/api/v1/detracciones/resumen", () => HttpResponse.json(resumenDetraccionesVacio)),
  http.get("*/api/v1/reportes/cuentas-por-cobrar", () =>
    HttpResponse.json({ corte: "2026-12-23", clientes: [], facturas: [], totales: [] }),
  ),
  http.get("*/api/v1/cobranzas/depositos", () =>
    HttpResponse.json({ items: [], total: 0, limite: 1, desplazamiento: 0 }),
  ),
  http.get("*/api/v1/tasas/vigente", ({ request }) => {
    const tributo = new URL(request.url).searchParams.get("tributo");
    return HttpResponse.json({
      id_tasa: tributo === "IGV" ? 1 : 2,
      tributo,
      codigo: tributo === "IGV" ? "1000" : "022",
      descripcion: tributo === "IGV" ? "IGV" : "Otros servicios empresariales",
      porcentaje: tributo === "IGV" ? "18.00" : "12.00",
      vigente_desde: "2018-04-01",
      vigente_hasta: null,
    });
  }),
  // Cuentas de la empresa (insignia de la cuenta de detracciones en el extracto del BN).
  http.get("*/api/v1/cuentas-empresa", () => HttpResponse.json([])),
  http.get("*/api/v1/parametros", () =>
    HttpResponse.json([
      {
        codigo: "DETRACCION_MONTO_MINIMO",
        valor: "700.00",
        moneda: "PEN",
        descripcion: "Monto mínimo de la operación sujeta a detracción",
        actualizado_en: "2026-11-20T00:00:00Z",
      },
    ]),
  ),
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
