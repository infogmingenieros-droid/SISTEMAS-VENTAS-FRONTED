import { screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { describe, expect, it } from "vitest";
import type { BorradorSalida, ComprobanteDetalle } from "@/api/esquema";
import { perfilDe } from "@/pruebas/datos";
import { cliente, pagina, proyecto } from "@/pruebas/fabricas";
import { renderizarApp } from "@/pruebas/renderizar";
import { manejadoresSesion, problema, servidor } from "@/pruebas/servidor";

const LINEAS = [
  {
    id_linea_servicio: 1,
    codigo: "PAC",
    nombre: "Plan de Afectaciones y Compensaciones",
    descripcion: null,
    activo: true,
    entregables: [
      { id_tipo_entregable: 11, codigo: "PAC_GENERAL", nombre: "Servicio PAC", activo: true },
    ],
  },
];

function borrador(cambios: Partial<BorradorSalida> = {}): BorradorSalida {
  return {
    id_borrador: 40,
    tipo: "FACTURA",
    estado: "BORRADOR",
    cliente: {
      id_contratante: 15,
      nombre_empresa: "Consorcio Vial Andino S.A.C.",
      nro_documento: "20555841095",
    },
    id_direccion: null,
    id_proyecto: 8,
    id_contrato: null,
    moneda: "PEN",
    tipo_cambio: null,
    condicion_pago: "CREDITO",
    codigo_detraccion: "022",
    observacion: null,
    codigo_tipo_nota: null,
    motivo: null,
    sustento_multiple: null,
    conceptos: [
      {
        orden: 1,
        id_tipo_entregable: 11,
        descripcion: "Elaboración del PAC",
        cantidad: "1.000000",
        unidad_medida: "ZZ",
        valor_unitario: "10000.000000",
        importe: "10000.00",
      },
    ],
    cuotas: [{ numero: 1, vencimiento: "2026-12-31", monto: "10384.00" }],
    facturas: [],
    calculo: {
      fecha_referencia: "2026-11-23",
      valor_venta: "10000.00",
      tasa_igv: "18.00",
      igv: "1800.00",
      total: "11800.00",
      detraccion: {
        aplica: true,
        codigo_bien_servicio: "022",
        porcentaje: "12.00",
        monto_soles: "1416.00",
      },
      neto_pendiente: "10384.00",
    },
    id_comprobante: null,
    creado_por: 7,
    creado_en: "2026-11-23T15:00:00Z",
    actualizado_en: "2026-11-23T15:00:00Z",
    cerrado_en: null,
    motivo_descarte: null,
    ...cambios,
  };
}

function comprobante(cambios: Partial<ComprobanteDetalle> = {}): ComprobanteDetalle {
  return {
    serie: "E001",
    correlativo: 325,
    id_comprobante: 900,
    codigo_sunat: "01",
    tipo_comprobante: "FACTURA",
    fecha_emision: "2026-11-23",
    cliente_razon_social: "Consorcio Vial Andino S.A.C.",
    cliente_numero_documento: "20555841095",
    valor_venta: "10000.00",
    tasa_igv: "18.00",
    igv: "1800.00",
    total: "11800.00",
    moneda: "PEN",
    tipo_operacion: "1001",
    tipo_cambio: null,
    condicion_pago: "CREDITO",
    observacion: null,
    emitido_en: "2026-11-23T15:30:00Z",
    cliente: {
      id_contratante: 15,
      nombre_empresa: "Consorcio Vial Andino S.A.C.",
      tipo_documento: "6",
      nro_documento: "20555841095",
      fuente: "EMISION",
    },
    direccion: { id_direccion: 1, direccion: "Av. Aviación 170, San Miguel, Lima" },
    proyecto: { id_proyecto: 8, nombre: "PAC del Corredor Vial", id_linea_servicio: 1 },
    id_contrato: null,
    conceptos: [
      {
        id_comprobante_concepto: 1,
        orden_detalle: 1,
        clasificacion_servicio: null,
        id_tipo_entregable: 11,
        descripcion: "Elaboración del PAC",
        cantidad: "1.000000",
        unidad_medida: "ZZ",
        valor_unitario: "10000.000000",
        importe: "10000.00",
      },
    ],
    cuotas: [{ numero: 1, vencimiento: "2026-12-31", monto: "10384.00" }],
    cronograma_vigente: null,
    detraccion: {
      estado: "PENDIENTE",
      codigo_bien_servicio: "022",
      porcentaje: "12.00",
      monto: "1416.00",
      numero_constancia: null,
      fecha: null,
    },
    enlaces: { pdf: null, xml: null, cdr: null },
    nota_credito: null,
    notas_credito: [],
    numero_comprobante: "E001-325",
    ...cambios,
  };
}

function referencias() {
  return [
    http.get("*/api/v1/catalogo/lineas-servicio", () => HttpResponse.json(LINEAS)),
    http.get("*/api/v1/clientes/15", () => HttpResponse.json(cliente())),
    http.get("*/api/v1/clientes", () => HttpResponse.json(pagina([cliente()]))),
    http.get("*/api/v1/proyectos/8", () => HttpResponse.json(proyecto())),
    http.get("*/api/v1/proyectos", () => HttpResponse.json(pagina([proyecto()]))),
  ];
}

describe("Borradores", () => {
  it("Ventas arma una factura al crédito y el backend devuelve el cálculo", async () => {
    let enviado: unknown = null;
    servidor.use(
      http.post("*/api/v1/borradores", async ({ request }) => {
        enviado = await request.json();
        return HttpResponse.json(borrador(), { status: 201 });
      }),
      http.get("*/api/v1/borradores/40", () => HttpResponse.json(borrador())),
      ...referencias(),
      ...manejadoresSesion(perfilDe("VENTAS")),
    );
    const { usuario, enrutador } = renderizarApp("/borradores/nuevo?tipo=FACTURA");

    await usuario.click(await screen.findByRole("combobox", { name: /^Cliente/ }));
    await usuario.click(await screen.findByRole("option", { name: /Consorcio Vial Andino/ }));
    await usuario.click(screen.getByRole("combobox", { name: /^Proyecto/ }));
    await usuario.click(await screen.findByRole("option", { name: /PAC del Corredor Vial/ }));
    await usuario.click(screen.getByRole("combobox", { name: /^Servicio/ }));
    await usuario.click(await screen.findByRole("option", { name: "Servicio PAC" }));
    await usuario.type(
      screen.getByRole("textbox", { name: /^Descripción/ }),
      "Elaboración del PAC",
    );
    await usuario.type(screen.getByRole("textbox", { name: /Valor unitario/ }), "10000");
    // Importe de la línea y valor de venta estimado, calculados al vuelo.
    expect(screen.getAllByText("S/ 10,000.00")).toHaveLength(2);
    await usuario.click(screen.getByRole("button", { name: "Agregar cuota" }));
    await usuario.type(screen.getByRole("textbox", { name: "Monto de la cuota 1" }), "10384");
    await usuario.click(screen.getByRole("button", { name: "Guardar borrador" }));
    expect(await screen.findByText("Indique el vencimiento.")).toBeInTheDocument();
    expect(enviado).toBeNull();

    // Sin cuotas el backend recibe la factura y responde con su cálculo.
    await usuario.click(screen.getByRole("button", { name: "Quitar cuota 1" }));
    await usuario.click(screen.getByRole("button", { name: "Guardar borrador" }));
    await waitFor(() => expect(enrutador.state.location.pathname).toBe("/borradores/40"));
    expect(enviado).toMatchObject({
      tipo: "FACTURA",
      id_contratante: 15,
      id_proyecto: 8,
      moneda: "PEN",
      tipo_cambio: null,
      condicion_pago: "CREDITO",
      codigo_detraccion: "022",
      conceptos: [
        {
          id_tipo_entregable: 11,
          descripcion: "Elaboración del PAC",
          cantidad: "1.000000",
          unidad_medida: "ZZ",
          valor_unitario: "10000.000000",
        },
      ],
      cuotas: [],
    });
    expect(await screen.findByText("S/ 1,416.00 (12 %, código 022)")).toBeInTheDocument();
    expect(screen.getByText("S/ 10,384.00")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Emitir" })).not.toBeInTheDocument();
  });

  it("Contabilidad emite el borrador con la serie y la fecha", async () => {
    let enviado: unknown = null;
    servidor.use(
      http.get("*/api/v1/borradores/40", () => HttpResponse.json(borrador())),
      http.get("*/api/v1/series", () =>
        HttpResponse.json([
          {
            id_serie: 1,
            codigo_sunat: "01",
            tipo_comprobante: "FACTURA",
            serie: "E001",
            ultimo_correlativo: 324,
            activa: true,
            siguiente_correlativo: 325,
          },
        ]),
      ),
      http.post("*/api/v1/borradores/40/emitir", async ({ request }) => {
        enviado = await request.json();
        return HttpResponse.json(comprobante(), { status: 201 });
      }),
      http.get("*/api/v1/comprobantes/900", () => HttpResponse.json(comprobante())),
      ...referencias(),
      ...manejadoresSesion(perfilDe("CONTABILIDAD")),
    );
    const { usuario, enrutador } = renderizarApp("/borradores/40");

    await usuario.click(await screen.findByRole("button", { name: "Emitir" }));
    const dialogo = await screen.findByRole("dialog");
    await usuario.click(await within(dialogo).findByRole("button", { name: "Emitir E001-325" }));

    await waitFor(() => expect(enrutador.state.location.pathname).toBe("/comprobantes/900"));
    expect(enviado).toMatchObject({ serie: "E001" });
    expect(await screen.findByRole("heading", { name: "Factura E001-325" })).toBeInTheDocument();
  });

  it("muestra el rechazo del backend al emitir", async () => {
    servidor.use(
      http.get("*/api/v1/borradores/40", () => HttpResponse.json(borrador())),
      http.get("*/api/v1/series", () =>
        HttpResponse.json([
          {
            id_serie: 1,
            codigo_sunat: "01",
            tipo_comprobante: "FACTURA",
            serie: "E001",
            ultimo_correlativo: 324,
            activa: true,
            siguiente_correlativo: 325,
          },
        ]),
      ),
      http.post("*/api/v1/borradores/40/emitir", () =>
        problema(422, "CUOTAS_INVALIDAS", "Las cuotas deben sumar S/ 10,384.00."),
      ),
      ...referencias(),
      ...manejadoresSesion(perfilDe("CONTABILIDAD")),
    );
    const { usuario } = renderizarApp("/borradores/40");

    await usuario.click(await screen.findByRole("button", { name: "Emitir" }));
    await usuario.click(
      await within(await screen.findByRole("dialog")).findByRole("button", {
        name: "Emitir E001-325",
      }),
    );

    expect(await screen.findByText("Las cuotas deben sumar S/ 10,384.00.")).toBeInTheDocument();
  });

  it("descarta un borrador con su motivo", async () => {
    let enviado: unknown = null;
    servidor.use(
      http.get("*/api/v1/borradores/40", () => HttpResponse.json(borrador())),
      http.post("*/api/v1/borradores/40/descartar", async ({ request }) => {
        enviado = await request.json();
        return HttpResponse.json(borrador({ estado: "DESCARTADO", motivo_descarte: "Duplicado" }));
      }),
      ...referencias(),
      ...manejadoresSesion(perfilDe("VENTAS")),
    );
    const { usuario } = renderizarApp("/borradores/40");

    await usuario.click(await screen.findByRole("button", { name: "Descartar" }));
    const dialogo = await screen.findByRole("dialog");
    await usuario.type(within(dialogo).getByRole("textbox", { name: /Motivo/ }), "Duplicado");
    await usuario.click(within(dialogo).getByRole("button", { name: "Descartar borrador" }));

    await waitFor(() => expect(enviado).toEqual({ motivo: "Duplicado" }));
  });

  it("lista los borradores por emitir", async () => {
    servidor.use(
      http.get("*/api/v1/borradores", ({ request }) =>
        new URL(request.url).searchParams.get("estado") === "BORRADOR"
          ? HttpResponse.json(
              pagina([
                {
                  id_borrador: 40,
                  tipo: "FACTURA",
                  estado: "BORRADOR",
                  cliente: borrador().cliente,
                  moneda: "PEN",
                  total_estimado: "11800.00",
                  id_comprobante: null,
                  creado_en: "2026-11-23T15:00:00Z",
                },
              ]),
            )
          : HttpResponse.json(pagina([])),
      ),
      ...manejadoresSesion(perfilDe("VENTAS")),
    );
    renderizarApp("/borradores");

    const tabla = await screen.findByRole("table", { name: "Borradores" });
    expect(await within(tabla).findByText("N.° 40")).toBeInTheDocument();
    expect(within(tabla).getByText("S/ 11,800.00")).toBeInTheDocument();
  });
});

describe("Notas de crédito y comprobantes", () => {
  it("prepara una nota 13 desde la factura y exige el nuevo cronograma", async () => {
    let enviado: unknown = null;
    servidor.use(
      http.get("*/api/v1/comprobantes/900", () => HttpResponse.json(comprobante())),
      http.get("*/api/v1/comprobantes", () => HttpResponse.json(pagina([]))),
      http.post("*/api/v1/borradores", async ({ request }) => {
        enviado = await request.json();
        return HttpResponse.json(
          borrador({ id_borrador: 41, tipo: "NOTA_CREDITO", codigo_tipo_nota: "13" }),
          { status: 201 },
        );
      }),
      http.get("*/api/v1/borradores/41", () =>
        HttpResponse.json(
          borrador({ id_borrador: 41, tipo: "NOTA_CREDITO", codigo_tipo_nota: "13" }),
        ),
      ),
      ...referencias(),
      ...manejadoresSesion(perfilDe("VENTAS")),
    );
    const { usuario } = renderizarApp("/borradores/nuevo?tipo=NOTA_CREDITO&factura=900");

    expect(await screen.findByText("E001-325")).toBeInTheDocument();
    await usuario.click(screen.getByRole("combobox", { name: /^Tipo de nota/ }));
    await usuario.click(await screen.findByRole("option", { name: /13 · Ajuste/ }));
    await usuario.type(screen.getByRole("textbox", { name: /^Motivo/ }), "Reprogramación de pagos");
    await usuario.click(screen.getByRole("button", { name: "Guardar borrador" }));
    expect(await screen.findByText("Indique el nuevo cronograma de cuotas.")).toBeInTheDocument();
    expect(enviado).toBeNull();
  });

  it("el comprobante muestra totales, detracción y cuotas, y guarda solo los enlaces cambiados", async () => {
    let enviado: unknown = null;
    servidor.use(
      http.get("*/api/v1/comprobantes/900", () => HttpResponse.json(comprobante())),
      http.patch("*/api/v1/comprobantes/900/enlaces", async ({ request }) => {
        enviado = await request.json();
        return HttpResponse.json(comprobante());
      }),
      ...manejadoresSesion(perfilDe("CONTABILIDAD")),
    );
    const { usuario } = renderizarApp("/comprobantes/900");

    expect(await screen.findByRole("heading", { name: "Factura E001-325" })).toBeInTheDocument();
    expect(screen.getByText("S/ 11,800.00")).toBeInTheDocument();
    expect(screen.getByText("PENDIENTE")).toBeInTheDocument();
    expect(screen.getByText("S/ 1,416.00 (12 %)")).toBeInTheDocument();
    expect(screen.getByText("Sin PDF")).toBeInTheDocument();

    await usuario.click(screen.getByRole("button", { name: "Enlaces SUNAT" }));
    const dialogo = await screen.findByRole("dialog");
    await usuario.type(
      within(dialogo).getByRole("textbox", { name: "PDF" }),
      "https://drive.google.com/e001-325.pdf",
    );
    await usuario.click(within(dialogo).getByRole("button", { name: "Guardar enlaces" }));
    await waitFor(() => expect(enviado).toEqual({ pdf: "https://drive.google.com/e001-325.pdf" }));
  });

  it("lista y filtra comprobantes por número", async () => {
    const numeros: (string | null)[] = [];
    servidor.use(
      http.get("*/api/v1/comprobantes", ({ request }) => {
        numeros.push(new URL(request.url).searchParams.get("correlativo"));
        return HttpResponse.json(pagina([{ ...comprobante(), igv: "1800.00" }]));
      }),
      ...manejadoresSesion(perfilDe("VENTAS")),
    );
    const { usuario } = renderizarApp("/comprobantes");

    const tabla = await screen.findByRole("table", { name: "Comprobantes" });
    expect(await within(tabla).findByText("E001-325")).toBeInTheDocument();
    await usuario.type(screen.getByRole("textbox", { name: "Número" }), "325");
    await waitFor(() => expect(numeros).toContain("325"));
  });
});
