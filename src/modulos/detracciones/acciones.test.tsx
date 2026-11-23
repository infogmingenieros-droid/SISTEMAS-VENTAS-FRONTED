import { screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { describe, expect, it } from "vitest";
import { perfilDe } from "@/pruebas/datos";
import { pagina } from "@/pruebas/fabricas";
import { renderizarApp } from "@/pruebas/renderizar";
import { manejadoresSesion, servidor } from "@/pruebas/servidor";

const DETRACCION = {
  id_detraccion: 71,
  id_comprobante: 905,
  numero_comprobante: "E001-00000037",
  fecha_emision: "2018-09-18",
  cliente_razon_social: "CONSORCIO EPCM-GEOCONSULT",
  cliente_numero_documento: "20555841095",
  moneda: "PEN",
  total_factura: "7742.00",
  pagado: "6813.00",
  estado: "PENDIENTE",
  codigo_bien_servicio: "022",
  porcentaje: "12.00",
  monto_detraccion: "929.00",
  monto_depositado: null,
  numero_constancia: null,
  fecha_deposito: null,
  depositado_por: null,
  hipervinculo: null,
  observacion: null,
  conciliada: false,
  plazo: {
    obligado: "CLIENTE",
    vencimiento: "2018-10-05",
    dias_atraso: 2971,
    vencida: true,
    fundamento: "Quinto día hábil del mes siguiente.",
  },
};

describe("Acciones de detracciones", () => {
  it("muestra la ficha y marca una detracción como no ubicada", async () => {
    let enviado: unknown = null;
    servidor.use(
      http.get("*/api/v1/detracciones/resumen", () =>
        HttpResponse.json({
          por_estado: [],
          vencidas: 0,
          monto_vencido: "0.00",
          autodetracciones_requeridas: 0,
          movimientos_por_estado: {},
          registradas_sin_extracto: 0,
        }),
      ),
      http.get("*/api/v1/detracciones", () => HttpResponse.json(pagina([DETRACCION]))),
      http.post("*/api/v1/detracciones/905/no-ubicada", async ({ request }) => {
        enviado = await request.json();
        return HttpResponse.json({ ...DETRACCION, estado: "NO_UBICADA" });
      }),
      ...manejadoresSesion(perfilDe("CONTABILIDAD")),
    );
    const { usuario } = renderizarApp("/detracciones");

    await usuario.click(await screen.findByRole("button", { name: "Acciones de E001-00000037" }));
    await usuario.click(await screen.findByRole("menuitem", { name: "Ver detalle" }));
    let dialogo = await screen.findByRole("dialog");
    expect(within(dialogo).getByText("Quinto día hábil del mes siguiente.")).toBeInTheDocument();
    await usuario.keyboard("{Escape}");

    await usuario.click(screen.getByRole("button", { name: "Acciones de E001-00000037" }));
    await usuario.click(await screen.findByRole("menuitem", { name: "Marcar no ubicada" }));
    dialogo = await screen.findByRole("dialog");
    await usuario.type(
      within(dialogo).getByRole("textbox", { name: /Observación/ }),
      "No figura en el extracto del BN",
    );
    await usuario.click(within(dialogo).getByRole("button", { name: "Marcar no ubicada" }));
    await waitFor(() =>
      expect(enviado).toEqual({ observacion: "No figura en el extracto del BN" }),
    );
  });

  it("deshace la conciliación de una constancia con motivo", async () => {
    let enviado: unknown = null;
    servidor.use(
      http.get("*/api/v1/detracciones/movimientos", () =>
        HttpResponse.json(
          pagina([
            {
              id_movimiento: 8,
              numero_constancia: "44444444",
              fecha_deposito: "2026-11-20",
              monto: "929.00",
              ruc_depositante: "20555841095",
              codigo_bien_servicio: "022",
              periodo_tributario: "201809",
              serie_comprobante: "E001",
              numero_comprobante: 37,
              id_detraccion: 71,
              estado: "CONCILIADO",
              observacion: null,
              importado_en: "2026-11-23T15:00:00Z",
              conciliado_en: "2026-11-23T15:00:00Z",
            },
          ]),
        ),
      ),
      http.post("*/api/v1/detracciones/movimientos/8/desconciliar", async ({ request }) => {
        enviado = await request.json();
        return HttpResponse.json({});
      }),
      ...manejadoresSesion(perfilDe("CONTABILIDAD")),
    );
    const { usuario } = renderizarApp("/detracciones/extracto?vista=movimientos");

    expect(await screen.findByText("E001-37")).toBeInTheDocument();
    await usuario.click(screen.getByRole("button", { name: "Acciones de 44444444" }));
    await usuario.click(await screen.findByRole("menuitem", { name: "Deshacer conciliación" }));
    const dialogo = await screen.findByRole("dialog");
    await usuario.type(
      within(dialogo).getByRole("textbox", { name: /Motivo/ }),
      "Factura equivocada",
    );
    await usuario.click(within(dialogo).getByRole("button", { name: "Deshacer conciliación" }));
    await waitFor(() => expect(enviado).toEqual({ motivo: "Factura equivocada" }));
  });
});
