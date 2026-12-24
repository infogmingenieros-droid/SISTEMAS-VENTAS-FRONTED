import { fireEvent, screen, waitFor, within } from "@testing-library/react";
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
    // Contadores por estado (del resumen) y la factura como enlace a su ficha.
    expect(screen.getByRole("radio", { name: "Todos (13)" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Por depositar (13)" })).toBeInTheDocument();
    expect(within(tabla).getByRole("link", { name: "E001-00000325" })).toHaveAttribute(
      "href",
      "/comprobantes/900",
    );
    expect(within(tabla).getByText("por depositar")).toBeInTheDocument();

    await usuario.click(within(tabla).getByRole("button", { name: "Registrar constancia" }));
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

    const tabla = await screen.findByRole("table", { name: "Detracciones" });
    expect(await within(tabla).findByText("16 días de atraso")).toBeInTheDocument();
    expect(within(tabla).getByText("GM")).toBeInTheDocument();
    expect(within(tabla).getByText("por depositar")).toBeInTheDocument();
    await usuario.click(screen.getByRole("radio", { name: "Deposita GM" }));
    await waitFor(() => expect(consultas.at(-1)).toContain("obligado=PROVEEDOR"));
    expect(consultas[0]).toContain("solo_vencidas=true");
  });
});

describe("Indicadores de detracciones", () => {
  it("filtran la tabla con un clic, marcan el activo y lo quitan con otro clic", async () => {
    const consultas: string[] = [];
    servidor.use(
      http.get("*/api/v1/detracciones/resumen", () => HttpResponse.json(RESUMEN)),
      // Opciones del filtro de cliente.
      http.get("*/api/v1/clientes", () => HttpResponse.json(pagina([]))),
      http.get("*/api/v1/detracciones/vencimientos", ({ request }) => {
        consultas.push(`vencimientos${new URL(request.url).search}`);
        return HttpResponse.json(pagina([]));
      }),
      http.get("*/api/v1/detracciones", ({ request }) => {
        consultas.push(`lista${new URL(request.url).search}`);
        return HttpResponse.json(
          pagina([
            detraccion({
              estado: "REGISTRADA",
              numero_constancia: "12345678",
              fecha_deposito: "2026-11-05",
              depositado_por: "PROVEEDOR",
              hipervinculo: "https://drive.example/constancia.pdf",
              conciliada: true,
              plazo: null,
            }),
            detraccion({
              id_detraccion: 71,
              id_comprobante: 901,
              numero_comprobante: "E001-00000326",
              estado: "NO_APLICA",
              monto_detraccion: null,
              observacion: "Factura anulada por la nota de crédito E001-00000080.",
              plazo: null,
            }),
          ]),
        );
      }),
      ...manejadoresSesion(perfilDe("CONTABILIDAD")),
    );
    const { usuario } = renderizarApp("/detracciones");

    const tabla = await screen.findByRole("table", { name: "Detracciones" });
    expect(await within(tabla).findByText("12345678")).toBeInTheDocument();
    expect(within(tabla).getByText("GM")).toBeInTheDocument();
    expect(within(tabla).getByRole("link", { name: "Ver constancia" })).toHaveAttribute(
      "href",
      "https://drive.example/constancia.pdf",
    );
    // Conciliada con el extracto: ya no se edita desde aquí.
    expect(within(tabla).queryByRole("button", { name: "Editar constancia" })).toBeNull();
    expect(
      within(tabla).getByText("Factura anulada por la nota de crédito E001-00000080."),
    ).toBeInTheDocument();

    // Los indicadores dependen del resumen, que llega aparte de la tabla.
    const vencidas = await screen.findByRole("button", { name: /^Vencidas/ });
    expect(vencidas).toHaveAttribute("aria-pressed", "false");
    await usuario.click(vencidas);
    await waitFor(() => expect(consultas.at(-1)).toContain("vencimientos?solo_vencidas=true"));
    expect(screen.getByRole("button", { name: /^Vencidas/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    await usuario.click(screen.getByRole("button", { name: /^Autodetracciones/ }));
    await waitFor(() => expect(consultas.at(-1)).toContain("obligado=PROVEEDOR"));
    expect(consultas.at(-1)).toContain("solo_vencidas=false");

    await usuario.click(screen.getByRole("button", { name: /^Por depositar/ }));
    await waitFor(() => expect(consultas.at(-1)).toContain("estado=PENDIENTE"));
    await usuario.click(screen.getByRole("button", { name: /^Por depositar/ }));
    await waitFor(() => expect(consultas.at(-1)).not.toContain("estado="));
    expect(screen.getByRole("button", { name: /^Por depositar/ })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    // Las migas no repiten «Detracciones › Detracciones».
    const migas = screen.getByRole("navigation", { name: "Ruta de navegación" });
    expect(within(migas).getAllByText("Detracciones")).toHaveLength(1);

    await usuario.click(screen.getByRole("button", { name: /^Sin extracto del BN/ }));
    expect(await screen.findByRole("heading", { name: "Extracto BN (SPOT)" })).toBeInTheDocument();
    // En «Detracciones › Extracto del BN», la sección es una ruta válida: su miga es un enlace.
    const migasExtracto = screen.getByRole("navigation", { name: "Ruta de navegación" });
    expect(within(migasExtracto).getByRole("link", { name: "Detracciones" })).toHaveAttribute(
      "href",
      "/detracciones",
    );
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

    await usuario.click(
      await screen.findByRole("button", { name: "Conciliar con una factura de 55555555" }),
    );
    const dialogo = await screen.findByRole("dialog");
    await usuario.type(within(dialogo).getByRole("textbox", { name: "N.° de la factura" }), "325");
    await usuario.click(within(dialogo).getByRole("combobox", { name: "Factura" }));
    await usuario.click(await screen.findByRole("option", { name: /E001-00000325/ }));
    await usuario.click(within(dialogo).getByRole("button", { name: "Conciliar" }));

    await waitFor(() => expect(enviado).toEqual({ id_comprobante: 900, depositado_por: null }));
  });
});

describe("Extracto BN (SPOT)", () => {
  it("cuenta los movimientos por estado y, sin extracto, lleva a importarlo", async () => {
    servidor.use(
      http.get("*/api/v1/detracciones/resumen", () =>
        HttpResponse.json({
          ...RESUMEN,
          movimientos_por_estado: { PENDIENTE: 2, OBSERVADO: 1, CONCILIADO: 7 },
        }),
      ),
      http.get("*/api/v1/detracciones/movimientos", () => HttpResponse.json(pagina([]))),
      http.get("*/api/v1/cuentas-empresa", () =>
        HttpResponse.json([
          {
            id_cuenta_empresa: 4,
            id_banco: 9,
            banco: "Banco de la Nación",
            moneda: "PEN",
            tipo_cuenta: "DETRACCIONES",
            numero_cuenta: "00-000-000000",
            cci: null,
            descripcion: null,
            activa: true,
          },
        ]),
      ),
      ...manejadoresSesion(perfilDe("CONTABILIDAD")),
    );
    const { usuario } = renderizarApp("/detracciones/extracto?vista=movimientos");

    expect(await screen.findByRole("heading", { name: "Extracto BN (SPOT)" })).toBeInTheDocument();
    expect(await screen.findByText("Cta. detracciones 00-000-000000")).toBeInTheDocument();
    // Solo «Extracto del BN» queda resaltada en el menú (no también «Detracciones»).
    const menu = screen.getByRole("navigation", { name: "Menú principal" });
    expect(within(menu).getAllByRole("link", { current: "page" })).toHaveLength(1);
    expect(await screen.findByRole("radio", { name: "Todos (10)" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Por conciliar (2)" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Observados (1)" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Conciliados (7)" })).toBeInTheDocument();

    await usuario.click(await screen.findByRole("button", { name: "Ir a importar extracto" }));
    expect(await screen.findByText("1. Descargue el reporte")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Seleccionar archivo" })).toBeInTheDocument();
  });

  it("la zona de archivo acepta el archivo soltado, lo muestra y permite quitarlo", async () => {
    servidor.use(...manejadoresSesion(perfilDe("CONTABILIDAD")));
    const { usuario } = renderizarApp("/detracciones/extracto");

    const zona = await screen.findByRole("region", { name: /Archivo del extracto/ });
    const archivo = new File(["Número de constancia;Fecha\n1;2"], "bn.csv", { type: "text/csv" });
    fireEvent.dragOver(zona, { dataTransfer: { files: [archivo] } });
    fireEvent.drop(zona, { dataTransfer: { files: [archivo] } });

    expect(await screen.findByText("bn.csv")).toBeInTheDocument();
    expect(screen.getByText(/listo para revisar/)).toBeInTheDocument();
    await usuario.click(screen.getByRole("button", { name: "Quitar el archivo" }));
    expect(await screen.findByText("Arrastre el archivo aquí")).toBeInTheDocument();
  });
});
