import { screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { describe, expect, it } from "vitest";
import type { DetraccionSalida } from "@/api/esquema";
import { perfilDe } from "@/pruebas/datos";
import { pagina } from "@/pruebas/fabricas";
import { renderizarApp } from "@/pruebas/renderizar";
import { manejadoresSesion, servidor } from "@/pruebas/servidor";

const RESUMEN = {
  por_estado: [{ estado: "PENDIENTE", cantidad: 13, monto: "26079.00" }],
  vencidas: 5,
  monto_vencido: "6000.00",
  autodetracciones_requeridas: 2,
  movimientos_por_estado: {},
  registradas_sin_extracto: 175,
};

function detraccion(cambios: Partial<DetraccionSalida> = {}): DetraccionSalida {
  return {
    id_detraccion: 70,
    id_comprobante: 900,
    numero_comprobante: "E001-00000325",
    fecha_emision: "2026-10-01",
    cliente_razon_social: "Consorcio Vial Andino S.A.C.",
    cliente_numero_documento: "20555841095",
    moneda: "PEN",
    total_factura: "11800.00",
    pagado: "10384.00",
    estado: "PENDIENTE",
    codigo_bien_servicio: "022",
    porcentaje: "12.00",
    monto_detraccion: "1416.00",
    monto_depositado: null,
    numero_constancia: null,
    fecha_deposito: null,
    depositado_por: null,
    hipervinculo: null,
    observacion: null,
    conciliada: false,
    plazo: {
      obligado: "CLIENTE",
      vencimiento: "2026-11-07",
      dias_atraso: 16,
      vencida: true,
      fundamento: "Quinto día hábil del mes siguiente al pago.",
    },
    ...cambios,
  };
}

describe("Detracciones", () => {
  it("muestra el resumen, el plazo vencido y registra la constancia", async () => {
    let enviado: unknown = null;
    servidor.use(
      http.get("*/api/v1/detracciones/resumen", () => HttpResponse.json(RESUMEN)),
      http.get("*/api/v1/detracciones", () => HttpResponse.json(pagina([detraccion()]))),
      http.post("*/api/v1/detracciones/900/constancia", async ({ request }) => {
        enviado = await request.json();
        return HttpResponse.json(detraccion({ estado: "REGISTRADA" }));
      }),
      ...manejadoresSesion(perfilDe("CONTABILIDAD")),
    );
    const { usuario } = renderizarApp("/detracciones");

    expect(await screen.findByText("S/ 26,079.00")).toBeInTheDocument();
    const tabla = await screen.findByRole("table", { name: "Detracciones" });
    expect(within(tabla).getByText("16 días de atraso", { exact: false })).toBeInTheDocument();

    await usuario.click(within(tabla).getByRole("button", { name: "Acciones de E001-00000325" }));
    await usuario.click(await screen.findByRole("menuitem", { name: "Registrar constancia" }));
    const dialogo = await screen.findByRole("dialog");
    await usuario.type(
      within(dialogo).getByRole("textbox", { name: /N\.° de constancia/ }),
      "12345678",
    );
    await usuario.click(within(dialogo).getByRole("button", { name: "Registrar constancia" }));
    expect(await within(dialogo).findByText("Indique la fecha del depósito.")).toBeInTheDocument();
    expect(enviado).toBeNull();
  });

  it("consulta los vencimientos por obligado", async () => {
    const consultas: string[] = [];
    servidor.use(
      http.get("*/api/v1/detracciones/resumen", () => HttpResponse.json(RESUMEN)),
      http.get("*/api/v1/detracciones/vencimientos", ({ request }) => {
        consultas.push(new URL(request.url).search);
        return HttpResponse.json(
          pagina([
            detraccion({
              plazo: {
                obligado: "PROVEEDOR",
                vencimiento: "2026-11-07",
                dias_atraso: 16,
                vencida: true,
                fundamento: "Autodetracción",
              },
            }),
          ]),
        );
      }),
      ...manejadoresSesion(perfilDe("CONTABILIDAD")),
    );
    const { usuario } = renderizarApp("/detracciones?vista=vencimientos");

    expect(await screen.findByText("Deposita GM · 16 días de atraso")).toBeInTheDocument();
    await usuario.click(screen.getByRole("radio", { name: "Deposita GM" }));
    await waitFor(() => expect(consultas.at(-1)).toContain("obligado=PROVEEDOR"));
    expect(consultas[0]).toContain("solo_vencidas=true");
  });
});

describe("Extracto del Banco de la Nación", () => {
  it("lee el archivo, muestra la vista previa e importa solo las filas válidas", async () => {
    let enviado: { movimientos: unknown[] } | null = null;
    servidor.use(
      http.post("*/api/v1/detracciones/movimientos", async ({ request }) => {
        enviado = (await request.json()) as { movimientos: unknown[] };
        return HttpResponse.json({
          importados: 1,
          duplicados: 0,
          conciliados: 1,
          observados: 0,
          pendientes: 0,
          detalle: [
            {
              numero_constancia: "12345678",
              resultado: "CONCILIADO",
              id_movimiento: 1,
              id_comprobante: 900,
              observacion: null,
            },
          ],
        });
      }),
      http.get("*/api/v1/detracciones/movimientos", () => HttpResponse.json(pagina([]))),
      ...manejadoresSesion(perfilDe("CONTABILIDAD")),
    );
    const { usuario } = renderizarApp("/detracciones/extracto");

    const csv = [
      "Reporte de constancias de depósito",
      "Número de constancia;Fecha de depósito;Monto del depósito;RUC del adquiriente;Período tributario;Serie;Número de comprobante",
      "12345678;23/11/2026;1,416.00;20555841095;11/2026;E001;00000325",
      "87654321;fecha mala;50;;;;",
    ].join("\n");
    // FileInput de Mantine: el botón visible abre un input[type=file] oculto.
    await screen.findByText("Archivo del extracto");
    const entrada = document.querySelector('input[type="file"]') as HTMLInputElement;
    await usuario.upload(entrada, new File([csv], "constancias.csv", { type: "text/csv" }));

    expect(
      await screen.findByText("1 filas válidas de 2. Las filas con observaciones no se envían."),
    ).toBeInTheDocument();
    expect(screen.getByText("Fecha de depósito no válido («fecha mala»)")).toBeInTheDocument();
    await usuario.click(screen.getByRole("button", { name: "Importar 1 constancias" }));

    await waitFor(() =>
      expect(enviado?.movimientos).toEqual([
        {
          numero_constancia: "12345678",
          fecha_deposito: "2026-11-23",
          monto: "1416.00",
          ruc_depositante: "20555841095",
          codigo_bien_servicio: null,
          periodo_tributario: "202611",
          serie_comprobante: "E001",
          numero_comprobante: 325,
        },
      ]),
    );
    expect(await screen.findByText("Extracto importado")).toBeInTheDocument();
  });

  it("concilia manualmente un movimiento con la factura por su número", async () => {
    let enviado: unknown = null;
    servidor.use(
      http.get("*/api/v1/detracciones/movimientos", () =>
        HttpResponse.json(
          pagina([
            {
              id_movimiento: 5,
              numero_constancia: "55555555",
              fecha_deposito: "2026-11-20",
              monto: "1416.00",
              ruc_depositante: null,
              codigo_bien_servicio: "022",
              periodo_tributario: null,
              serie_comprobante: null,
              numero_comprobante: null,
              id_detraccion: null,
              estado: "PENDIENTE",
              observacion: null,
              importado_en: "2026-11-23T15:00:00Z",
              conciliado_en: null,
            },
          ]),
        ),
      ),
      http.get("*/api/v1/comprobantes", () =>
        HttpResponse.json(
          pagina([
            {
              serie: "E001",
              correlativo: 325,
              id_comprobante: 900,
              codigo_sunat: "01",
              tipo_comprobante: "FACTURA",
              fecha_emision: "2026-10-01",
              cliente_razon_social: "Consorcio Vial Andino S.A.C.",
              cliente_numero_documento: "20555841095",
              valor_venta: "10000.00",
              tasa_igv: "18.00",
              igv: "1800.00",
              total: "11800.00",
              moneda: "PEN",
              numero_comprobante: "E001-00000325",
            },
          ]),
        ),
      ),
      http.post("*/api/v1/detracciones/movimientos/5/conciliar", async ({ request }) => {
        enviado = await request.json();
        return HttpResponse.json({});
      }),
      ...manejadoresSesion(perfilDe("CONTABILIDAD")),
    );
    const { usuario } = renderizarApp("/detracciones/extracto?vista=movimientos");

    await usuario.click(await screen.findByRole("button", { name: "Acciones de 55555555" }));
    await usuario.click(await screen.findByRole("menuitem", { name: "Conciliar con una factura" }));
    const dialogo = await screen.findByRole("dialog");
    await usuario.type(within(dialogo).getByRole("textbox", { name: "N.° de la factura" }), "325");
    await usuario.click(within(dialogo).getByRole("combobox", { name: "Factura" }));
    await usuario.click(await screen.findByRole("option", { name: /E001-00000325/ }));
    await usuario.click(within(dialogo).getByRole("button", { name: "Conciliar" }));

    await waitFor(() => expect(enviado).toEqual({ id_comprobante: 900, depositado_por: null }));
  });
});
