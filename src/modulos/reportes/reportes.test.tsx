import { screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { describe, expect, it, vi } from "vitest";
import { nombreDeArchivo } from "@/modulos/reportes/descargar";
import { perfilDe } from "@/pruebas/datos";
import { cliente, pagina } from "@/pruebas/fabricas";
import { renderizarApp } from "@/pruebas/renderizar";
import { manejadoresSesion, problema, servidor } from "@/pruebas/servidor";

const TRAMOS = {
  por_vencer: "0.00",
  de_1_a_30: "0.00",
  de_31_a_60: "0.00",
  de_61_a_90: "0.00",
  de_91_a_180: "0.00",
  de_181_a_360: "0.00",
  mas_de_360: "44000.00",
};

const CARTERA = {
  corte: "2026-11-23",
  clientes: [
    {
      id_contratante: 15,
      cliente_razon_social: "Consorcio Vial Andino S.A.C.",
      cliente_numero_documento: "20555841095",
      moneda: "PEN",
      facturas: 2,
      saldo: "44000.00",
      vencido: "44000.00",
      dias_de_atraso: 420,
      tramos: TRAMOS,
    },
  ],
  facturas: [
    {
      id_comprobante: 900,
      numero_comprobante: "E001-00000324",
      fecha_emision: "2025-08-05",
      id_contratante: 15,
      cliente_razon_social: "Consorcio Vial Andino S.A.C.",
      cliente_numero_documento: "20555841095",
      moneda: "PEN",
      condicion_pago: null,
      total: "50000.00",
      importe_neto: "44000.00",
      saldo: "44000.00",
      vencido: "44000.00",
      proximo_vencimiento: null,
      dias_de_atraso: 420,
      tramos: TRAMOS,
    },
  ],
  totales: [
    {
      moneda: "PEN",
      facturas: 2,
      saldo: "44000.00",
      vencido: "44000.00",
      tramos: TRAMOS,
      a_favor: "0.00",
      facturas_a_favor: 0,
    },
  ],
};

const ESTADO_DE_CUENTA = {
  id_contratante: 15,
  cliente_razon_social: "Consorcio Vial Andino S.A.C.",
  cliente_numero_documento: "20555841095",
  moneda: "PEN",
  desde: "2026-01-01",
  hasta: "2026-11-23",
  saldo_inicial: "0.00",
  movimientos: [
    {
      fecha: "2026-03-01",
      tipo: "FACTURA",
      documento: "E001-00000300",
      referencia: null,
      detalle: "Factura",
      cargo: "11800.00",
      abono: "0.00",
      saldo: "11800.00",
    },
    {
      fecha: "2026-04-01",
      tipo: "PAGO",
      documento: "Op. 0012345",
      referencia: "E001-00000300",
      detalle: "Depósito BCP",
      cargo: "0.00",
      abono: "10384.00",
      saldo: "1416.00",
    },
  ],
  total_cargos: "11800.00",
  total_abonos: "10384.00",
  saldo_final: "1416.00",
  detraccion_por_depositar: "1416.00",
  pendientes: [
    {
      numero_comprobante: "E001-00000300",
      fecha_emision: "2026-03-01",
      saldo: "0.00",
      detraccion_por_depositar: "1416.00",
    },
  ],
};

const FILA_EXPERIENCIA = {
  numero: 1,
  id_comprobante: 900,
  cliente: "Consorcio Vial Andino S.A.C.",
  ruc: "20555841095",
  objeto: "Elaboración del PAC",
  contrato: null,
  comprobante: "E001-00000324",
  fecha_emision: "2025-08-05",
  fecha_cancelacion: "2025-09-10",
  fecha_conformidad: null,
  experiencia_proveniente_de: null,
  porcentaje_participacion: null,
  moneda: "PEN",
  importe: "50000.00",
  tipo_cambio: null,
  monto_soles: "50000.00",
  acumulado_soles: "50000.00",
  cancelada: true,
  saldo: "0.00",
  evidencia: [],
  constancia_detraccion: null,
  enlace_comprobante: null,
  enlace_conformidad: null,
};

describe("nombreDeArchivo", () => {
  it("toma el nombre de Content-Disposition o usa el predeterminado", () => {
    expect(nombreDeArchivo('attachment; filename="cartera-2026-11-23.xlsx"', "x.xlsx")).toBe(
      "cartera-2026-11-23.xlsx",
    );
    expect(nombreDeArchivo("attachment; filename*=UTF-8''experiencia%20GM.pdf", "x.pdf")).toBe(
      "experiencia GM.pdf",
    );
    expect(nombreDeArchivo(null, "x.pdf")).toBe("x.pdf");
  });
});

describe("Reportes", () => {
  it("cuentas por cobrar: muestra la cartera y descarga el Excel con los filtros", async () => {
    const consultas: string[] = [];
    servidor.use(
      http.get("*/api/v1/reportes/cuentas-por-cobrar", ({ request }) => {
        const url = new URL(request.url);
        consultas.push(url.search);
        if (url.searchParams.get("formato") === "xlsx") {
          return new HttpResponse(new Blob(["xlsx"]), {
            headers: { "Content-Disposition": 'attachment; filename="cuentas-por-cobrar.xlsx"' },
          });
        }
        return HttpResponse.json(CARTERA);
      }),
      ...manejadoresSesion(perfilDe("CONTABILIDAD")),
    );
    // jsdom no implementa los enlaces a blobs; se simulan para todo el archivo porque la
    // descarga libera el enlace unos segundos después.
    const crearEnlace = vi.fn(() => "blob:reporte");
    Object.assign(URL, { createObjectURL: crearEnlace, revokeObjectURL: () => undefined });
    let descargado = "";
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      descargado = this.download;
    });
    const { usuario } = renderizarApp("/reportes/cuentas-por-cobrar");

    const tabla = await screen.findByRole("table", { name: "Cartera por cliente" });
    expect(await within(tabla).findByText("420 días")).toBeInTheDocument();
    await usuario.click(screen.getByRole("radio", { name: "Por factura" }));
    expect(await screen.findByRole("link", { name: "E001-00000324" })).toBeInTheDocument();

    await usuario.click(screen.getByRole("button", { name: "Excel" }));
    await waitFor(() => expect(descargado).toBe("cuentas-por-cobrar.xlsx"));
    expect(crearEnlace).toHaveBeenCalledWith(expect.any(Blob));
    expect(consultas.at(-1)).toContain("formato=xlsx");
    expect(consultas.at(-1)).toContain("agrupar=FACTURA");
    // Cambiar la agrupación no vuelve a consultar: el JSON trae clientes y facturas.
    expect(
      consultas.filter((c) => c.includes("formato=json")).every((c) => !c.includes("agrupar")),
    ).toBe(true);
  });

  it("cuentas por cobrar: indicadores y exclusión de las diferencias en tolerancia", async () => {
    const tolerada = {
      ...CARTERA.facturas[0],
      id_comprobante: 901,
      numero_comprobante: "E001-00000321",
      saldo: "0.01",
      vencido: "0.01",
    };
    servidor.use(
      http.get("*/api/v1/reportes/cuentas-por-cobrar", () =>
        HttpResponse.json({ ...CARTERA, facturas: [...CARTERA.facturas, tolerada] }),
      ),
      http.get("*/api/v1/parametros", () =>
        HttpResponse.json([
          {
            codigo: "TOLERANCIA_CONTABILIDAD_PEN",
            valor: "5.00",
            moneda: "PEN",
            descripcion: "Tolerancia",
            actualizado_en: "2026-01-01T00:00:00Z",
          },
        ]),
      ),
      ...manejadoresSesion(perfilDe("CONTABILIDAD")),
    );
    const { usuario } = renderizarApp("/reportes/cuentas-por-cobrar?agrupar=FACTURA");

    expect(await screen.findByText("Total por cobrar")).toBeInTheDocument();
    expect(screen.getByText("Clientes con saldo")).toBeInTheDocument();
    expect(screen.getByText("100.0 % del saldo en soles")).toBeInTheDocument();
    const tabla = await screen.findByRole("table", { name: "Cartera por factura" });
    expect(await within(tabla).findByText("E001-00000321")).toBeInTheDocument();
    await usuario.click(
      screen.getByRole("checkbox", { name: /Excluir las diferencias en tolerancia \(1 factura\)/ }),
    );
    await waitFor(() => expect(within(tabla).queryByText("E001-00000321")).not.toBeInTheDocument());
    expect(within(tabla).getByText("E001-00000324")).toBeInTheDocument();
  });

  it("estado de cuenta: pide el cliente antes de consultar", async () => {
    servidor.use(
      http.get("*/api/v1/clientes", () => HttpResponse.json(pagina([cliente()]))),
      ...manejadoresSesion(perfilDe("VENTAS")),
    );
    renderizarApp("/reportes/estado-de-cuenta");

    expect(
      await screen.findByText("Elija el cliente para ver su estado de cuenta."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Excel" })).toBeDisabled();
  });

  it("estado de cuenta: muestra los movimientos y la detracción por depositar", async () => {
    servidor.use(
      http.get("*/api/v1/clientes/15", () => HttpResponse.json(cliente())),
      http.get("*/api/v1/clientes", () => HttpResponse.json(pagina([cliente()]))),
      http.get("*/api/v1/reportes/estado-de-cuenta", () => HttpResponse.json(ESTADO_DE_CUENTA)),
      ...manejadoresSesion(perfilDe("VENTAS")),
    );
    renderizarApp("/reportes/estado-de-cuenta?cliente=15");

    const movimientos = await screen.findByRole("table", {
      name: "Movimientos del estado de cuenta",
    });
    expect(await within(movimientos).findByText("Op. 0012345")).toBeInTheDocument();
    expect(
      screen.getByText(/Detracción por depositar del cliente/).closest("div.mantine-Alert-root"),
    ).toHaveTextContent("Detracción por depositar del cliente: S/ 1,416.00");
    expect(screen.getByRole("link", { name: "Ver ficha del cliente" })).toBeInTheDocument();
    const pendientes = screen.getByRole("table", { name: "Facturas pendientes" });
    expect(within(pendientes).getByText("+ detracción S/ 1,416.00")).toBeInTheDocument();
  });

  it("experiencia: resume el monto acreditable y avisa si falla la descarga", async () => {
    servidor.use(
      http.get("*/api/v1/catalogo/lineas-servicio", () => HttpResponse.json([])),
      http.get("*/api/v1/reportes/experiencia", ({ request }) =>
        new URL(request.url).searchParams.get("formato") === "pdf"
          ? problema(503, "BASE_DATOS_NO_DISPONIBLE", "La base de datos no responde.")
          : HttpResponse.json({
              desde: "2011-11-23",
              hasta: "2026-11-23",
              cantidad: 2,
              total_soles: "50000.00",
              filas: [
                FILA_EXPERIENCIA,
                {
                  ...FILA_EXPERIENCIA,
                  numero: 2,
                  id_comprobante: 901,
                  comprobante: "E001-00000330",
                  fecha_cancelacion: null,
                  cancelada: false,
                  saldo: "1200.00",
                },
              ],
            }),
      ),
      ...manejadoresSesion(perfilDe("GERENCIA")),
    );
    const { usuario } = renderizarApp("/reportes/experiencia");

    expect(
      await screen.findByRole("heading", { name: "Experiencia del postor" }),
    ).toBeInTheDocument();
    expect(await screen.findByText("10/09/2025")).toBeInTheDocument();
    expect(screen.getByText("Saldo S/ 1,200.00")).toBeInTheDocument();
    expect(screen.getByText("Monto acreditable")).toBeInTheDocument();
    const consultas: string[] = [];
    servidor.events.on("request:start", ({ request }) => {
      if (request.url.includes("/reportes/experiencia")) consultas.push(request.url);
    });
    await usuario.click(screen.getByRole("radio", { name: "Incluir pendientes" }));
    await waitFor(() => expect(consultas.at(-1)).toContain("solo_canceladas=false"));
    expect(await screen.findByText("1 pendiente de cancelación")).toBeInTheDocument();
    servidor.events.removeAllListeners();
    expect(screen.getAllByText("S/ 50,000.00").length).toBeGreaterThan(0);
    await usuario.click(screen.getByRole("button", { name: "PDF" }));
    expect(await screen.findByText("No se pudo generar el reporte")).toBeInTheDocument();
  });

  it("resumen gerencial ofrece la descarga del año", async () => {
    servidor.use(
      http.get("*/api/v1/reportes/resumen-gerencial", () =>
        HttpResponse.json({
          anio: 2026,
          total_facturado: "100.00",
          total_neto: "100.00",
          total_cobrado: "0.00",
          meses: [],
          por_linea_servicio: [],
          por_banco: [],
          por_cobrar: [],
          detracciones: { vencidas: 0, monto_vencido: "0.00", autodetracciones_requeridas: 0 },
        }),
      ),
      ...manejadoresSesion(perfilDe("GERENCIA")),
    );
    renderizarApp("/reportes/resumen-gerencial");

    expect((await screen.findAllByText("S/ 100.00")).length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: "PDF" })).toBeEnabled();
    // En la página del reporte, el título y el año van en el encabezado (sin repetirse) y no
    // hay acceso «Ver reporte» a la misma página.
    expect(screen.getAllByRole("heading", { name: "Resumen gerencial" })).toHaveLength(1);
    expect(screen.queryByRole("link", { name: "Ver reporte" })).not.toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Año" })).toBeInTheDocument();
  });
});
