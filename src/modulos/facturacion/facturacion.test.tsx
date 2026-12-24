import { screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { describe, expect, it } from "vitest";
import type { BorradorSalida, CobranzaDetalle, DetraccionSalida } from "@/api/esquema";
import { repartirCuotas } from "@/modulos/facturacion/EditorLineas";
import { motivoRepiteTipo } from "@/modulos/facturacion/PaginaComprobante";
import { rangoDelMes } from "@/modulos/facturacion/PaginaComprobantes";
import { perfilDe } from "@/pruebas/datos";
import { cliente, comprobante, contrato, pagina, proyecto } from "@/pruebas/fabricas";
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

/** Detracción de la factura 900 según `/detracciones/{id}` (con quién depositó y el enlace). */
function detraccionDe900(cambios: Partial<DetraccionSalida> = {}): DetraccionSalida {
  return {
    id_detraccion: 70,
    id_comprobante: 900,
    numero_comprobante: "E001-325",
    fecha_emision: "2026-11-23",
    cliente_razon_social: "Consorcio Vial Andino S.A.C.",
    cliente_numero_documento: "20555841095",
    moneda: "PEN",
    total_factura: "11800.00",
    pagado: "0.00",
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
    plazo: null,
    ...cambios,
  };
}

/** Cobranza de la factura 900 según `/cobranzas/facturas/{id}`. */
function cobranzaDe900(cambios: Partial<CobranzaDetalle> = {}): CobranzaDetalle {
  return {
    id_comprobante: 900,
    numero_comprobante: "E001-325",
    fecha_emision: "2026-11-23",
    id_contratante: 15,
    cliente_razon_social: "Consorcio Vial Andino S.A.C.",
    cliente_numero_documento: "20555841095",
    moneda: "PEN",
    condicion_pago: "CREDITO",
    total: "11800.00",
    notas_credito: "0.00",
    estado_detraccion: "PENDIENTE",
    detraccion: "1416.00",
    detraccion_estimada: false,
    detraccion_a_cargo: "CLIENTE",
    importe_neto: "10384.00",
    pagado: "0.00",
    ajustes_faltante: "0.00",
    ajustes_excedente: "0.00",
    saldo: "10384.00",
    estado: "SIN_PAGO",
    tolerancia: "5.00",
    diferencia_en_tolerancia: false,
    tope_pago: "10389.00",
    pagos: [],
    ajustes: [],
    ...cambios,
  };
}

function referencias() {
  return [
    http.get("*/api/v1/detracciones/900", () => HttpResponse.json(detraccionDe900())),
    http.get("*/api/v1/cobranzas/facturas/900", () => HttpResponse.json(cobranzaDe900())),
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
      // Al elegir el cliente se propone su dirección fiscal principal.
      id_direccion: 1,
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
    // El resumen lateral pasa a mostrar el cálculo del sistema.
    await screen.findByRole("button", { name: "Guardar cambios" });
    const resumen = screen.getByRole("complementary", { name: "Resumen del comprobante" });
    expect(await within(resumen).findByText("Calculado al 23/11/2026")).toBeInTheDocument();
    expect(within(resumen).getByText("1001 · Sujeta a detracción")).toBeInTheDocument();
    expect(within(resumen).getByText("022 · 12 %")).toBeInTheDocument();
    expect(within(resumen).getByText("S/ 1,416.00")).toBeInTheDocument();
    expect(within(resumen).getByText("S/ 10,384.00")).toBeInTheDocument();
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
    // El correlativo propuesto no se envía: lo asigna el backend con la serie bloqueada.
    expect(enviado).toMatchObject({ serie: "E001", correlativo: null });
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
                  correccion_de: "E001-325",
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
    expect(within(tabla).getByText("Corrige E001-325")).toBeInTheDocument();
    expect(await screen.findByRole("radio", { name: "Por emitir (1)" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Emitidos (0)" })).toBeInTheDocument();
    expect(within(tabla).getByRole("link", { name: "Editar el borrador 40" })).toBeInTheDocument();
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

    const facturas = await screen.findByRole("table", { name: "Facturas modificadas" });
    expect(within(facturas).getByText("E001-325")).toBeInTheDocument();
    await usuario.click(screen.getByRole("combobox", { name: /^Tipo de nota/ }));
    await usuario.click(await screen.findByRole("option", { name: /13 · Ajuste/ }));
    await usuario.type(screen.getByRole("textbox", { name: /^Motivo/ }), "Reprogramación de pagos");
    await usuario.click(screen.getByRole("button", { name: "Guardar borrador" }));
    expect(await screen.findByText("Indique el nuevo cronograma de cuotas.")).toBeInTheDocument();
    expect(enviado).toBeNull();
  });

  it("registra una nota 03 por error en la descripción con importes en 0.00", async () => {
    let enviado: unknown = null;
    const nota = borrador({ id_borrador: 41, tipo: "NOTA_CREDITO", codigo_tipo_nota: "03" });
    servidor.use(
      http.get("*/api/v1/comprobantes/900", () => HttpResponse.json(comprobante())),
      http.get("*/api/v1/comprobantes", () => HttpResponse.json(pagina([]))),
      http.post("*/api/v1/borradores", async ({ request }) => {
        enviado = await request.json();
        return HttpResponse.json(nota, { status: 201 });
      }),
      http.get("*/api/v1/borradores/41", () => HttpResponse.json(nota)),
      ...referencias(),
      ...manejadoresSesion(perfilDe("VENTAS")),
    );
    const { usuario } = renderizarApp("/borradores/nuevo?tipo=NOTA_CREDITO&factura=900");

    const facturas = await screen.findByRole("table", { name: "Facturas modificadas" });
    expect(within(facturas).getByText("E001-325")).toBeInTheDocument();
    await usuario.click(screen.getByRole("combobox", { name: /^Tipo de nota/ }));
    await usuario.click(await screen.findByRole("option", { name: /03 · Corrección/ }));
    expect(screen.getByText(/La nota 03 corrige la descripción/)).toBeInTheDocument();
    await usuario.type(screen.getByRole("textbox", { name: /^Motivo/ }), "ERROR EN LA DESCRIPCION");
    const descripcion = screen.getByRole("textbox", { name: /^Descripción/ });
    await usuario.clear(descripcion);
    await usuario.type(descripcion, "DICE: Servicio PAC; DEBE DECIR: Servicio PAC tramo 2");
    const valor = screen.getByRole("textbox", { name: /^Valor unitario/ });
    await usuario.clear(valor);
    await usuario.type(valor, "0");
    await usuario.click(screen.getByRole("button", { name: "Guardar borrador" }));

    await waitFor(() =>
      expect(enviado).toMatchObject({
        tipo: "NOTA_CREDITO",
        codigo_tipo_nota: "03",
        motivo: "ERROR EN LA DESCRIPCION",
        // Con una sola factura el backend toma como importe afectado el total de la nota.
        facturas: [{ id_factura: 900, monto_afectado: null }],
        conceptos: [
          {
            descripcion: "DICE: Servicio PAC; DEBE DECIR: Servicio PAC tramo 2",
            valor_unitario: "0.000000",
          },
        ],
      }),
    );
  });

  it("el comprobante muestra totales, detracción y cuotas, y guarda solo los enlaces cambiados", async () => {
    let enviado: unknown = null;
    servidor.use(
      http.get("*/api/v1/comprobantes/900", () =>
        HttpResponse.json(
          comprobante({
            detraccion: {
              estado: "REGISTRADA",
              codigo_bien_servicio: "022",
              porcentaje: "12.00",
              monto: "1416.00",
              numero_constancia: "12345678",
              fecha: "2026-12-05",
            },
          }),
        ),
      ),
      http.get("*/api/v1/detracciones/900", () =>
        HttpResponse.json(
          detraccionDe900({
            estado: "REGISTRADA",
            numero_constancia: "12345678",
            fecha_deposito: "2026-12-05",
            depositado_por: "CLIENTE",
            hipervinculo: "https://drive.google.com/constancia-325.pdf",
          }),
        ),
      ),
      http.get("*/api/v1/cobranzas/facturas/900", () =>
        HttpResponse.json(
          cobranzaDe900({
            estado: "PARCIAL",
            pagado: "5000.00",
            saldo: "5384.00",
            pagos: [
              {
                id_aplicacion: 1,
                id_deposito: 3,
                id_comprobante: 900,
                numero_comprobante: "E001-325",
                cliente_razon_social: "Consorcio Vial Andino S.A.C.",
                moneda_factura: "PEN",
                monto_aplicado: "5000.00",
                monto_consumido: "5000.00",
                tipo_cambio: null,
                fecha_abono: "2026-12-10",
                numero_operacion: "0012345",
                banco: "BCP",
                aplicado_por: null,
                aplicado_en: null,
              },
            ],
          }),
        ),
      ),
      http.patch("*/api/v1/comprobantes/900/enlaces", async ({ request }) => {
        enviado = await request.json();
        return HttpResponse.json(comprobante());
      }),
      ...referencias(),
      ...manejadoresSesion(perfilDe("CONTABILIDAD")),
    );
    const { usuario } = renderizarApp("/comprobantes/900");

    expect(await screen.findByRole("heading", { name: "Factura E001-325" })).toBeInTheDocument();
    const lineas = screen.getByRole("table", { name: "Líneas del comprobante" });
    expect(within(lineas).getAllByText("S/ 11,800.00")).toHaveLength(2); // línea y total
    expect(within(lineas).getByText("Valor unitario")).toBeInTheDocument();
    expect(await within(lineas).findByText("PAC · Servicio PAC")).toBeInTheDocument();
    expect(screen.getByText("1001 · Operación sujeta a detracción")).toBeInTheDocument();
    // Migas con el número del comprobante y «Volver».
    const migas = screen.getByRole("navigation", { name: "Ruta de navegación" });
    expect(within(migas).getByText("E001-325")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Volver" })).toBeInTheDocument();

    // Detracción: constancia, quién depositó y el enlace a la constancia.
    expect(screen.getByText("S/ 1,416.00 (12 %)")).toBeInTheDocument();
    expect(await screen.findByText("Depositado por")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver constancia" })).toHaveAttribute(
      "href",
      "https://drive.google.com/constancia-325.pdf",
    );
    // Cobranza: pagos aplicados y saldo.
    expect(await screen.findByText("S/ 5,384.00")).toBeInTheDocument();
    expect(screen.getByText("BCP · Op. 0012345")).toBeInTheDocument();
    // Sin archivos: se dice con discreción y se ofrece agregarlos.
    expect(screen.getByText("Sin archivos enlazados")).toBeInTheDocument();
    expect(screen.queryByText("Sin PDF")).toBeNull();

    await usuario.click(screen.getByRole("button", { name: "Agregar enlaces" }));
    const dialogo = await screen.findByRole("dialog");
    await usuario.type(
      within(dialogo).getByRole("textbox", { name: "PDF" }),
      "https://drive.google.com/e001-325.pdf",
    );
    await usuario.click(within(dialogo).getByRole("button", { name: "Guardar enlaces" }));
    await waitFor(() => expect(enviado).toEqual({ pdf: "https://drive.google.com/e001-325.pdf" }));
  });

  it("muestra solo los archivos enlazados y oculta en una nota los campos propios de la factura", async () => {
    servidor.use(
      http.get("*/api/v1/comprobantes/901", () =>
        HttpResponse.json(
          comprobante({
            id_comprobante: 901,
            codigo_sunat: "07",
            tipo_comprobante: "NC",
            correlativo: 80,
            numero_comprobante: "E001-80",
            tipo_operacion: null,
            condicion_pago: null,
            cuotas: [],
            detraccion: null,
            enlaces: { pdf: "https://drive.google.com/e001-80.pdf", xml: null, cdr: null },
            nota_credito: {
              codigo_tipo_nota: "01",
              tipo_afectacion: "TOTAL",
              motivo: "Anulación por error en el RUC",
              afecta_saldo: true,
              sustento_multiple: null,
              facturas: [
                {
                  serie: "E001",
                  correlativo: 325,
                  id_comprobante: 900,
                  numero_comprobante: "E001-325",
                  fecha_emision: "2026-11-23",
                  monto_afectado: "11800.00",
                },
              ],
            },
          }),
        ),
      ),
      ...referencias(),
      ...manejadoresSesion(perfilDe("CONTABILIDAD")),
    );
    renderizarApp("/comprobantes/901");

    expect(
      await screen.findByRole("heading", { name: "Nota de crédito E001-80" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver PDF" })).toHaveAttribute(
      "href",
      "https://drive.google.com/e001-80.pdf",
    );
    expect(screen.queryByRole("link", { name: "XML" })).toBeNull();
    for (const campo of ["Tipo de operación", "Cobranza", "Forma de pago"]) {
      expect(screen.queryByText(campo)).toBeNull();
    }
    expect(screen.queryByRole("button", { name: "Nota de crédito" })).toBeNull();
    expect(screen.getByRole("link", { name: "E001-325" })).toBeInTheDocument();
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

  it("filtra por año desde el tablero y el filtro se puede quitar", async () => {
    const rangos: string[] = [];
    servidor.use(
      http.get("*/api/v1/comprobantes", ({ request }) => {
        const url = new URL(request.url);
        rangos.push(`${url.searchParams.get("desde")}..${url.searchParams.get("hasta")}`);
        return HttpResponse.json(pagina([comprobante()]));
      }),
      ...manejadoresSesion(perfilDe("VENTAS")),
    );
    const { usuario } = renderizarApp("/comprobantes?anio=2025");

    expect(await screen.findByText("Año 2025")).toBeInTheDocument();
    await waitFor(() => expect(rangos).toContain("2025-01-01..2025-12-31"));
    await usuario.click(screen.getByRole("button", { name: "Quitar el filtro del año 2025" }));
    await waitFor(() => expect(rangos.at(-1)).toBe("null..null"));
    expect(screen.queryByText("Año 2025")).not.toBeInTheDocument();
  });
});

describe("Comprobantes según la especificación", () => {
  it("omite el motivo de la nota cuando solo repite su tipo", () => {
    expect(motivoRepiteTipo("ERROR EN LA DESCRIPCIÓN", "03")).toBe(true);
    expect(motivoRepiteTipo("Anulación por error en el RUC", "01")).toBe(false);
    expect(motivoRepiteTipo(null, "01")).toBe(true);
    expect(motivoRepiteTipo("Descuento acordado", null)).toBe(false);
  });

  it("reparte las cuotas al céntimo y calcula el rango del mes", () => {
    const cuotas = repartirCuotas("10384.00", 3, "2026-12-01", 30);
    expect(cuotas?.map((c) => [c.vencimiento, c.monto])).toEqual([
      ["2026-12-01", "3461.33"],
      ["2026-12-31", "3461.33"],
      ["2027-01-30", "3461.34"],
    ]);
    expect(repartirCuotas("abc", 2, "2026-12-01", 30)).toBeNull();
    expect(repartirCuotas("0.01", 2, "2026-12-01", 30)).toBeNull();
    expect(rangoDelMes("2026-02")).toEqual({ desde: "2026-02-01", hasta: "2026-02-28" });
    expect(rangoDelMes("")).toEqual({});
  });

  it("lista por tipo y mes con el estado de cobranza y abre la ficha con un clic", async () => {
    const pedidos: URLSearchParams[] = [];
    servidor.use(
      http.get("*/api/v1/comprobantes/900", () => HttpResponse.json(comprobante())),
      http.get("*/api/v1/comprobantes", ({ request }) => {
        pedidos.push(new URL(request.url).searchParams);
        return HttpResponse.json(
          pagina([
            {
              ...comprobante(),
              descripcion: "Elaboración del PAC",
              estado_cobranza: "PARCIAL",
            },
          ]),
        );
      }),
      ...referencias(),
      ...manejadoresSesion(perfilDe("VENTAS")),
    );
    const { usuario } = renderizarApp("/comprobantes?mes=2026-09");

    const tabla = await screen.findByRole("table", { name: "Comprobantes" });
    expect(await within(tabla).findByText("Pago parcial")).toBeInTheDocument();
    expect(within(tabla).getByRole("columnheader", { name: "Cobranza" })).toBeInTheDocument();
    expect(pedidos[0]?.get("tipo")).toBe("01");
    expect(pedidos[0]?.get("limite")).toBe("20");
    expect(pedidos[0]?.get("desde")).toBe("2026-09-01");
    expect(pedidos[0]?.get("hasta")).toBe("2026-09-30");
    expect(screen.getByRole("link", { name: "Nueva factura" })).toBeInTheDocument();

    await usuario.click(screen.getByRole("tab", { name: "Notas de crédito" }));
    await waitFor(() => expect(pedidos.at(-1)?.get("tipo")).toBe("07"));
    expect(screen.getByRole("link", { name: "Nueva nota de crédito" })).toBeInTheDocument();

    await usuario.click(within(tabla).getByText("Elaboración del PAC"));
    expect(await screen.findByRole("heading", { name: "Factura E001-325" })).toBeInTheDocument();
  });

  it("edita los datos internos del registro sin tocar lo emitido", async () => {
    let enviado: unknown = null;
    servidor.use(
      http.get("*/api/v1/comprobantes/900", () => HttpResponse.json(comprobante())),
      http.patch("*/api/v1/comprobantes/900", async ({ request }) => {
        enviado = await request.json();
        return HttpResponse.json(comprobante({ observacion: "Tramo 2" }));
      }),
      http.get("*/api/v1/proyectos/9", () =>
        HttpResponse.json(proyecto({ id_proyecto: 9, nombre: "PAC del Corredor, tramo 2" })),
      ),
      http.get("*/api/v1/proyectos", () =>
        HttpResponse.json(
          pagina([proyecto(), proyecto({ id_proyecto: 9, nombre: "PAC del Corredor, tramo 2" })]),
        ),
      ),
      ...referencias(),
      ...manejadoresSesion(perfilDe("VENTAS")),
    );
    const { usuario } = renderizarApp("/comprobantes/900");

    // Ventas no ve «Más» (corregir y eliminar son de Contabilidad).
    await usuario.click(await screen.findByRole("button", { name: "Editar datos internos" }));
    expect(screen.queryByRole("button", { name: "Más" })).toBeNull();
    expect(screen.getByRole("link", { name: "Nota de crédito" })).toBeInTheDocument();
    const dialogo = await screen.findByRole("dialog");
    expect(
      within(dialogo).getByText("Pida a Contabilidad que corrija el registro."),
    ).toBeInTheDocument();
    // El proyecto no tiene contratos del cliente: se explica en vez de un desplegable vacío.
    expect(await within(dialogo).findByText("Sin contratos registrados.")).toBeInTheDocument();
    expect(within(dialogo).getByRole("link", { name: "Abrir el proyecto" })).toHaveAttribute(
      "href",
      "/proyectos/8",
    );
    await usuario.click(within(dialogo).getByRole("combobox", { name: "Proyecto" }));
    await usuario.click(await screen.findByRole("option", { name: "PAC del Corredor, tramo 2" }));
    await usuario.type(within(dialogo).getByRole("textbox", { name: "Observación" }), "Tramo 2");
    await usuario.click(within(dialogo).getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() => expect(enviado).toEqual({ id_proyecto: 9, observacion: "Tramo 2" }));
  });

  it("corrige el registro: abre el borrador y emite la corrección con el mismo número", async () => {
    let pedido: unknown = null;
    let emision: unknown = null;
    const correccion = borrador({
      id_borrador: 41,
      correccion: {
        id_comprobante: 900,
        numero_comprobante: "E001-325",
        fecha_emision: "2026-11-20",
        motivo: "El importe era 12 000",
      },
    });
    servidor.use(
      http.get("*/api/v1/comprobantes/900", () => HttpResponse.json(comprobante())),
      http.post("*/api/v1/borradores/correcciones", async ({ request }) => {
        pedido = await request.json();
        return HttpResponse.json(correccion, { status: 201 });
      }),
      http.get("*/api/v1/borradores/41", () => HttpResponse.json(correccion)),
      http.get("*/api/v1/series", () => HttpResponse.json([])),
      http.post("*/api/v1/borradores/41/emitir", async ({ request }) => {
        emision = await request.json();
        return HttpResponse.json(comprobante(), { status: 201 });
      }),
      ...referencias(),
      ...manejadoresSesion(perfilDe("CONTABILIDAD")),
    );
    const { usuario } = renderizarApp("/comprobantes/900");

    await usuario.click(await screen.findByRole("button", { name: "Más" }));
    await usuario.click(await screen.findByRole("menuitem", { name: "Corregir el registro" }));
    const dialogo = await screen.findByRole("dialog");
    await usuario.type(
      within(dialogo).getByRole("textbox", { name: "Motivo" }),
      "El importe era 12 000",
    );
    await usuario.click(within(dialogo).getByRole("button", { name: "Abrir la corrección" }));

    expect(await screen.findByText(/Al emitirse, este borrador reemplazará/)).toBeInTheDocument();
    expect(pedido).toEqual({ id_comprobante: 900, motivo: "El importe era 12 000" });
    await usuario.click(screen.getByRole("button", { name: "Emitir" }));
    const emitir = await screen.findByRole("dialog");
    expect(within(emitir).getByRole("textbox", { name: "Número" })).toHaveValue("E001-325");
    await usuario.click(
      within(emitir).getByRole("button", { name: "Emitir la corrección de E001-325" }),
    );
    await waitFor(() => expect(emision).toEqual({ fecha_emision: "2026-11-20" }));
  });

  it("oculta «Eliminar» si el registro tiene dependencias y la corrección explica por qué", async () => {
    servidor.use(
      http.get("*/api/v1/comprobantes/900", () =>
        HttpResponse.json(
          comprobante({
            bloqueos: ["Tiene 1 pago(s) aplicado(s): reviértalos primero en Cobranzas."],
          }),
        ),
      ),
      ...referencias(),
      ...manejadoresSesion(perfilDe("CONTABILIDAD")),
    );
    const { usuario } = renderizarApp("/comprobantes/900");

    await usuario.click(await screen.findByRole("button", { name: "Más" }));
    expect(await screen.findByRole("menuitem", { name: "Enlaces SUNAT" })).toBeInTheDocument();
    expect(screen.queryByRole("menuitem", { name: "Eliminar registro" })).toBeNull();
    await usuario.click(screen.getByRole("menuitem", { name: "Corregir el registro" }));
    const dialogo = await screen.findByRole("dialog");

    expect(within(dialogo).getByText(/Tiene 1 pago\(s\) aplicado\(s\)/)).toBeInTheDocument();
    await usuario.click(within(dialogo).getByRole("button", { name: "Entendido" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("elimina un registro hecho por error y vuelve a la lista", async () => {
    let motivo: unknown = null;
    servidor.use(
      http.get("*/api/v1/comprobantes/900", () =>
        HttpResponse.json(comprobante({ id_borrador_correccion: null })),
      ),
      http.post("*/api/v1/comprobantes/900/eliminar", async ({ request }) => {
        motivo = await request.json();
        return new HttpResponse(null, { status: 204 });
      }),
      http.get("*/api/v1/comprobantes", () => HttpResponse.json(pagina([]))),
      ...referencias(),
      ...manejadoresSesion(perfilDe("CONTABILIDAD")),
    );
    const { usuario } = renderizarApp("/comprobantes/900");

    await usuario.click(await screen.findByRole("button", { name: "Más" }));
    await usuario.click(await screen.findByRole("menuitem", { name: "Eliminar registro" }));
    const dialogo = await screen.findByRole("dialog");
    await usuario.type(within(dialogo).getByRole("textbox", { name: "Motivo" }), "Duplicado");
    await usuario.click(within(dialogo).getByRole("button", { name: "Eliminar registro" }));

    expect(await screen.findByRole("heading", { name: "Comprobantes" })).toBeInTheDocument();
    expect(motivo).toEqual({ motivo: "Duplicado" });
  });

  it("avisa cuando la factura supera el saldo por facturar del contrato", async () => {
    const principal = contrato({
      facturas: 3,
      facturado_neto: "115000.00",
      facturado_acumulado: "115000.00",
      saldo_por_facturar: "5000.00",
    });
    servidor.use(
      http.get("*/api/v1/borradores/40", () => HttpResponse.json(borrador({ id_contrato: 30 }))),
      http.get("*/api/v1/proyectos/8", () =>
        HttpResponse.json(proyecto({ contratos: [principal] })),
      ),
      ...referencias(),
      ...manejadoresSesion(perfilDe("VENTAS")),
    );
    renderizarApp("/borradores/40");

    expect(await screen.findByText(/Saldo por facturar del contrato/)).toHaveTextContent(
      "S/ 5,000.00 de S/ 120,000.00 vigente",
    );
    // 10 000.00 + IGV 18 % = 11 800.00: excede el saldo en 6 800.00 (no impide guardar).
    expect(await screen.findByRole("status")).toHaveTextContent(
      "(S/ 11,800.00 con IGV) supera el saldo por facturar del contrato en S/ 6,800.00",
    );
    expect(screen.getByRole("button", { name: "Guardar cambios" })).toBeEnabled();
  });

  it("no compara con el saldo la corrección de una factura ya contada", async () => {
    const correccion = borrador({
      id_contrato: 30,
      correccion: {
        id_comprobante: 900,
        numero_comprobante: "E001-325",
        fecha_emision: "2026-11-20",
        motivo: "El importe era 12 000",
      },
    });
    servidor.use(
      http.get("*/api/v1/borradores/40", () => HttpResponse.json(correccion)),
      http.get("*/api/v1/proyectos/8", () =>
        HttpResponse.json(proyecto({ contratos: [contrato({ saldo_por_facturar: "0.00" })] })),
      ),
      ...referencias(),
      ...manejadoresSesion(perfilDe("VENTAS")),
    );
    renderizarApp("/borradores/40");

    expect(await screen.findByText(/Esta corrección reemplaza a una factura/)).toBeInTheDocument();
    expect(screen.queryByText(/supera el saldo por facturar/)).not.toBeInTheDocument();
  });

  it("abre la corrección del registro desde el enlace con «accion=corregir»", async () => {
    servidor.use(
      http.get("*/api/v1/comprobantes/900", () => HttpResponse.json(comprobante())),
      ...referencias(),
      ...manejadoresSesion(perfilDe("CONTABILIDAD")),
    );
    renderizarApp("/comprobantes/900?accion=corregir");

    const dialogo = await screen.findByRole("dialog");
    expect(
      within(dialogo).getByRole("button", { name: "Abrir la corrección" }),
    ).toBeInTheDocument();
  });

  it("avisa de la corrección en curso y genera cuotas iguales en el borrador", async () => {
    servidor.use(
      http.get("*/api/v1/comprobantes/900", () =>
        HttpResponse.json(comprobante({ id_borrador_correccion: 41 })),
      ),
      http.get("*/api/v1/borradores/40", () => HttpResponse.json(borrador())),
      ...referencias(),
      ...manejadoresSesion(perfilDe("VENTAS")),
    );
    const { usuario, enrutador } = renderizarApp("/comprobantes/900");

    expect(await screen.findByRole("link", { name: "borrador n.° 41" })).toBeInTheDocument();

    await enrutador.navigate("/borradores/40");
    await usuario.click(await screen.findByRole("button", { name: "Generar cuotas" }));
    await usuario.click(await screen.findByRole("button", { name: "Generar 2 cuotas" }));

    expect(await screen.findByRole("textbox", { name: "Monto de la cuota 2" })).toHaveValue(
      "5,192.00",
    );
  });
});

const SERIES = [
  {
    id_serie: 1,
    codigo_sunat: "01",
    tipo_comprobante: "FACTURA",
    serie: "E001",
    ultimo_correlativo: 324,
    activa: true,
    siguiente_correlativo: 325,
  },
];

const RESUMEN_BORRADOR = {
  id_borrador: 40,
  tipo: "FACTURA" as const,
  estado: "BORRADOR" as const,
  cliente: borrador().cliente,
  moneda: "PEN",
  total_estimado: "11800.00",
  id_comprobante: null,
  creado_en: "2026-11-23T15:00:00Z",
};

describe("Emisión", () => {
  it("emite desde el listado con un número faltante y descarta con confirmación", async () => {
    let emitido: unknown = null;
    let descartado: unknown = null;
    servidor.use(
      http.get("*/api/v1/borradores/40", () => HttpResponse.json(borrador())),
      http.get("*/api/v1/borradores", () => HttpResponse.json(pagina([RESUMEN_BORRADOR]))),
      http.get("*/api/v1/series", () => HttpResponse.json(SERIES)),
      http.post("*/api/v1/borradores/40/emitir", async ({ request }) => {
        emitido = await request.json();
        return HttpResponse.json(comprobante(), { status: 201 });
      }),
      http.post("*/api/v1/borradores/40/descartar", async ({ request }) => {
        descartado = await request.json();
        return HttpResponse.json(borrador({ estado: "DESCARTADO" }));
      }),
      http.get("*/api/v1/comprobantes/900", () => HttpResponse.json(comprobante())),
      ...referencias(),
      ...manejadoresSesion(perfilDe("ADMINISTRADOR")),
    );
    const { usuario, enrutador } = renderizarApp("/borradores");

    const tabla = await screen.findByRole("table", { name: "Borradores" });
    await usuario.click(
      await within(tabla).findByRole("button", { name: "Descartar el borrador 40" }),
    );
    let dialogo = await screen.findByRole("dialog");
    await usuario.type(within(dialogo).getByRole("textbox", { name: /Motivo/ }), "Duplicado");
    await usuario.click(within(dialogo).getByRole("button", { name: "Descartar borrador" }));
    await waitFor(() => expect(descartado).toEqual({ motivo: "Duplicado" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

    await usuario.click(within(tabla).getByRole("button", { name: "Emitir el borrador 40" }));
    dialogo = await screen.findByRole("dialog");
    expect(
      await within(dialogo).findByText("Consorcio Vial Andino S.A.C. · RUC 20555841095"),
    ).toBeInTheDocument();
    const correlativo = within(dialogo).getByRole("textbox", { name: /Correlativo/ });
    expect(correlativo).toHaveValue("325");
    await usuario.clear(correlativo);
    await usuario.type(correlativo, "326");
    expect(await within(dialogo).findByText(/no se saltan números/)).toBeInTheDocument();
    expect(within(dialogo).getByRole("button", { name: "Emitir E001-326" })).toBeDisabled();
    await usuario.clear(correlativo);
    await usuario.type(correlativo, "300");
    await usuario.click(within(dialogo).getByRole("button", { name: "Emitir E001-300" }));

    await waitFor(() => expect(enrutador.state.location.pathname).toBe("/comprobantes/900"));
    expect(emitido).toMatchObject({ serie: "E001", correlativo: 300 });
  });

  it("los emitidos enlazan al comprobante y el listado vacío invita a crear uno", async () => {
    servidor.use(
      http.get("*/api/v1/borradores", ({ request }) =>
        new URL(request.url).searchParams.get("estado") === "EMITIDO"
          ? HttpResponse.json(
              pagina([{ ...RESUMEN_BORRADOR, estado: "EMITIDO", id_comprobante: 900 }]),
            )
          : HttpResponse.json(pagina([])),
      ),
      ...manejadoresSesion(perfilDe("VENTAS")),
    );
    const { usuario } = renderizarApp("/borradores");

    expect(await screen.findByText("No hay comprobantes por emitir")).toBeInTheDocument();
    const tabla = screen.getByRole("table", { name: "Borradores" });
    expect(within(tabla).getByRole("link", { name: "Nueva factura" })).toHaveAttribute(
      "href",
      "/borradores/nuevo?tipo=FACTURA",
    );
    await usuario.click(screen.getByRole("radio", { name: /^Emitidos/ }));
    expect(await within(tabla).findByRole("link", { name: /Ver comprobante/ })).toHaveAttribute(
      "href",
      "/comprobantes/900",
    );
  });

  it("explica la dirección y el contrato vacíos y pide el tipo de cambio solo en dólares", async () => {
    servidor.use(
      http.get("*/api/v1/clientes/15", () => HttpResponse.json(cliente({ direcciones: [] }))),
      ...referencias(),
      ...manejadoresSesion(perfilDe("VENTAS")),
    );
    const { usuario } = renderizarApp("/borradores/nuevo?tipo=FACTURA");

    expect(await screen.findByRole("heading", { name: "Nueva factura" })).toBeInTheDocument();
    expect(screen.getByText(/Guarda el borrador para revisar/)).toBeInTheDocument();
    await usuario.click(await screen.findByRole("combobox", { name: /^Cliente/ }));
    await usuario.click(await screen.findByRole("option", { name: /Consorcio Vial Andino/ }));
    expect(await screen.findByText("Sin dirección fiscal registrada.")).toBeInTheDocument();
    await usuario.click(screen.getByRole("button", { name: "Agregar dirección" }));
    const alta = await screen.findByRole("dialog", { name: "Agregar dirección fiscal" });
    await usuario.click(within(alta).getByRole("button", { name: "Cancelar" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

    await usuario.click(screen.getByRole("combobox", { name: /^Proyecto/ }));
    await usuario.click(await screen.findByRole("option", { name: /PAC del Corredor Vial/ }));
    expect(await screen.findByText("Sin contratos registrados.")).toBeInTheDocument();

    expect(screen.queryByRole("textbox", { name: /Tipo de cambio/ })).not.toBeInTheDocument();
    await usuario.click(screen.getByRole("combobox", { name: "Moneda" }));
    await usuario.click(await screen.findByRole("option", { name: "Dólares (USD)" }));
    expect(screen.getByRole("textbox", { name: /Tipo de cambio \(SBS\)/ })).toBeInTheDocument();
  });

  it("una anulación afecta el 100 % y copia las líneas de la factura", async () => {
    servidor.use(
      http.get("*/api/v1/comprobantes/900", () => HttpResponse.json(comprobante())),
      http.get("*/api/v1/comprobantes", () => HttpResponse.json(pagina([]))),
      ...referencias(),
      ...manejadoresSesion(perfilDe("VENTAS")),
    );
    const { usuario } = renderizarApp("/borradores/nuevo?tipo=NOTA_CREDITO&factura=900");

    const facturas = await screen.findByRole("table", { name: "Facturas modificadas" });
    expect(within(facturas).getByText(/^100 % · S\/ 11,800.00$/)).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Datos que no se modifican" })).toHaveTextContent(
      "Consorcio Vial Andino",
    );
    expect(screen.getByText(/Las líneas se copian de la factura afectada/)).toBeInTheDocument();
    const resumen = screen.getByRole("complementary", { name: "Resumen del comprobante" });
    expect(within(resumen).getByText("S/ 11,800.00")).toBeInTheDocument();

    await usuario.click(screen.getByRole("button", { name: "Escribir las líneas" }));
    expect(screen.getByRole("textbox", { name: /^Descripción/ })).toBeInTheDocument();

    // Un descuento por ítem toma su importe de las líneas.
    await usuario.click(screen.getByRole("combobox", { name: /^Tipo de nota/ }));
    await usuario.click(await screen.findByRole("option", { name: /05 · Descuento por ítem/ }));
    await usuario.type(screen.getByRole("textbox", { name: /^Valor unitario/ }), "1000");
    expect(await within(facturas).findByText("S/ 1,180.00")).toBeInTheDocument();
  });
});
