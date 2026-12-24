import { screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { describe, expect, it } from "vitest";
import type { AjusteSalida, CobranzaDetalle, DepositoDetalle } from "@/api/esquema";
import { perfilDe } from "@/pruebas/datos";
import { cliente, cuenta, pagina } from "@/pruebas/fabricas";
import { renderizarApp } from "@/pruebas/renderizar";
import { manejadoresSesion, servidor } from "@/pruebas/servidor";

function cobranza(cambios: Partial<CobranzaDetalle> = {}): CobranzaDetalle {
  return {
    id_comprobante: 900,
    numero_comprobante: "E001-00000325",
    fecha_emision: "2026-10-01",
    id_contratante: 15,
    cliente_razon_social: "Consorcio Vial Andino S.A.C.",
    cliente_numero_documento: "20555841095",
    moneda: "PEN",
    condicion_pago: "CREDITO",
    total: "11800.00",
    notas_credito: "0.00",
    estado_detraccion: "REGISTRADA",
    detraccion: "1416.00",
    detraccion_estimada: false,
    detraccion_a_cargo: "CLIENTE",
    importe_neto: "10384.00",
    pagado: "5000.00",
    ajustes_faltante: "0.00",
    ajustes_excedente: "0.00",
    saldo: "5384.00",
    estado: "PARCIAL",
    tolerancia: "5.00",
    diferencia_en_tolerancia: false,
    tope_pago: "5389.00",
    pagos: [],
    ajustes: [],
    ...cambios,
  };
}

function deposito(cambios: Partial<DepositoDetalle> = {}): DepositoDetalle {
  return {
    id_deposito: 60,
    id_cuenta_empresa: 1,
    id_banco: 2,
    banco: "BANCO DE CREDITO DEL PERU",
    numero_cuenta: "193-1234567-0-12",
    moneda: "PEN",
    fecha_abono: "2026-11-20",
    monto: "5384.00",
    aplicado: "5384.00",
    disponible: "0.00",
    estado_aplicacion: "APLICADO",
    numero_operacion: "0012345",
    canal: "TRANSFERENCIA",
    depositado_por: null,
    hipervinculo_voucher: null,
    tipo_cambio: null,
    observacion: null,
    estado: "VIGENTE",
    motivo_anulacion: null,
    conciliado: false,
    id_movimiento: null,
    registrado_por: "mquispe",
    registrado_en: "2026-11-20T15:00:00Z",
    aplicaciones: [
      {
        id_aplicacion: 80,
        id_deposito: 60,
        id_comprobante: 900,
        numero_comprobante: "E001-00000325",
        cliente_razon_social: "Consorcio Vial Andino S.A.C.",
        moneda_factura: "PEN",
        monto_aplicado: "5384.00",
        monto_consumido: "5384.00",
        tipo_cambio: null,
        fecha_abono: "2026-11-20",
        numero_operacion: "0012345",
        banco: "BANCO DE CREDITO DEL PERU",
        aplicado_por: "mquispe",
        aplicado_en: "2026-11-20T15:00:00Z",
      },
    ],
    ...cambios,
  };
}

function ajuste(cambios: Partial<AjusteSalida> = {}): AjusteSalida {
  return {
    id_ajuste: 3,
    id_comprobante: 900,
    numero_comprobante: "E001-00000325",
    cliente_razon_social: "Consorcio Vial Andino S.A.C.",
    moneda: "PEN",
    tipo: "REDONDEO",
    naturaleza: "FALTANTE",
    monto: "0.40",
    fecha: "2026-11-20",
    observacion: "Diferencia de redondeo",
    hipervinculo_documento: null,
    estado: "PENDIENTE",
    nivel_aprobacion: "CONTABILIDAD",
    solicitado_por: "mquispe",
    solicitado_en: "2026-11-20T15:00:00Z",
    resuelto_por: null,
    resuelto_en: null,
    motivo_rechazo: null,
    anulado_por: null,
    anulado_en: null,
    motivo_anulacion: null,
    ...cambios,
  };
}

describe("Facturas por cobrar", () => {
  it("desglosa el saldo y solicita un ajuste", async () => {
    let enviado: unknown = null;
    servidor.use(
      http.get("*/api/v1/cobranzas/facturas/900", () => HttpResponse.json(cobranza())),
      http.post("*/api/v1/cobranzas/ajustes", async ({ request }) => {
        enviado = await request.json();
        return HttpResponse.json(ajuste(), { status: 201 });
      }),
      ...manejadoresSesion(perfilDe("CONTABILIDAD")),
    );
    const { usuario } = renderizarApp("/cobranzas/facturas/900");

    expect(await screen.findByText("S/ 10,384.00")).toBeInTheDocument();
    expect(screen.getByText("S/ 5,384.00")).toBeInTheDocument();
    expect(screen.getByText("Pago parcial")).toBeInTheDocument();

    await usuario.click(screen.getByRole("button", { name: "Solicitar ajuste" }));
    const dialogo = await screen.findByRole("dialog");
    await usuario.type(within(dialogo).getByRole("textbox", { name: /^Monto/ }), "0.40");
    await usuario.type(
      within(dialogo).getByRole("textbox", { name: /^Observación/ }),
      "Diferencia de redondeo",
    );
    await usuario.click(within(dialogo).getByRole("button", { name: "Solicitar ajuste" }));
    await waitFor(() =>
      expect(enviado).toMatchObject({
        id_comprobante: 900,
        tipo: "REDONDEO",
        monto: "0.40",
        observacion: "Diferencia de redondeo",
      }),
    );
    expect(await screen.findByText(/lo aprueba Contabilidad/)).toBeInTheDocument();
  });
});

describe("Depósitos", () => {
  function catalogos() {
    return [
      http.get("*/api/v1/cuentas-empresa", () => HttpResponse.json([cuenta()])),
      http.get("*/api/v1/clientes", () => HttpResponse.json(pagina([cliente()]))),
      http.get("*/api/v1/cobranzas/facturas", () => HttpResponse.json(pagina([cobranza()]))),
      http.get("*/api/v1/cobranzas/depositos", () => HttpResponse.json(pagina([]))),
    ];
  }

  it("registra un depósito y lo aplica a la factura con saldo", async () => {
    let enviado: unknown = null;
    servidor.use(
      ...catalogos(),
      http.post("*/api/v1/cobranzas/depositos", async ({ request }) => {
        enviado = await request.json();
        return HttpResponse.json(deposito(), { status: 201 });
      }),
      http.get("*/api/v1/cobranzas/depositos/60", () => HttpResponse.json(deposito())),
      ...manejadoresSesion(perfilDe("CONTABILIDAD")),
    );
    const { usuario, enrutador } = renderizarApp("/cobranzas/depositos");

    await usuario.click(await screen.findByRole("button", { name: "Registrar depósito" }));
    const dialogo = await screen.findByRole("dialog");
    await usuario.click(within(dialogo).getByRole("combobox", { name: /^Cuenta de GM/ }));
    await usuario.click(await screen.findByRole("option", { name: /BANCO DE CREDITO/ }));
    await usuario.type(within(dialogo).getByRole("textbox", { name: /^Monto/ }), "5384");
    await usuario.type(
      within(dialogo).getByRole("textbox", { name: /N\.° de operación/ }),
      "0012345",
    );
    await usuario.click(within(dialogo).getByRole("combobox", { name: /^Cliente que pagó/ }));
    await usuario.click(await screen.findByRole("option", { name: /Consorcio Vial Andino/ }));
    await usuario.click(within(dialogo).getByRole("combobox", { name: /Agregar factura/ }));
    await usuario.click(await screen.findByRole("option", { name: /E001-00000325/ }));
    expect(
      within(dialogo).getByRole("textbox", { name: "Monto aplicado a E001-00000325" }),
    ).toHaveValue("5,384.00");
    await usuario.click(within(dialogo).getByRole("button", { name: "Registrar depósito" }));

    await waitFor(() => expect(enrutador.state.location.pathname).toBe("/cobranzas/depositos/60"));
    expect(enviado).toMatchObject({
      id_cuenta_empresa: 1,
      monto: "5384.00",
      numero_operacion: "0012345",
      canal: "TRANSFERENCIA",
      depositado_por: null,
      tipo_cambio: null,
      aplicaciones: [{ id_comprobante: 900, monto_aplicado: "5384.00", tipo_cambio: null }],
    });
  });

  it("en efectivo exige quién depositó", async () => {
    let enviado = false;
    servidor.use(
      ...catalogos(),
      http.post("*/api/v1/cobranzas/depositos", () => {
        enviado = true;
        return HttpResponse.json(deposito(), { status: 201 });
      }),
      ...manejadoresSesion(perfilDe("CONTABILIDAD")),
    );
    const { usuario } = renderizarApp("/cobranzas/depositos");

    await usuario.click(await screen.findByRole("button", { name: "Registrar depósito" }));
    const dialogo = await screen.findByRole("dialog");
    await usuario.click(within(dialogo).getByRole("combobox", { name: /^Cuenta de GM/ }));
    await usuario.click(await screen.findByRole("option", { name: /BANCO DE CREDITO/ }));
    await usuario.type(within(dialogo).getByRole("textbox", { name: /^Monto/ }), "100");
    await usuario.type(within(dialogo).getByRole("textbox", { name: /N\.° de operación/ }), "777");
    await usuario.click(within(dialogo).getByRole("combobox", { name: /^Canal/ }));
    await usuario.click(await screen.findByRole("option", { name: /Efectivo/ }));
    await usuario.click(within(dialogo).getByRole("button", { name: "Registrar depósito" }));

    expect(
      await within(dialogo).findByText("En efectivo, indique quién hizo el depósito."),
    ).toBeInTheDocument();
    expect(enviado).toBe(false);
  });

  it("revierte una aplicación con su motivo", async () => {
    let enviado: unknown = null;
    servidor.use(
      http.get("*/api/v1/cobranzas/depositos/60", () => HttpResponse.json(deposito())),
      http.post("*/api/v1/cobranzas/aplicaciones/80/revertir", async ({ request }) => {
        enviado = await request.json();
        return HttpResponse.json(cobranza());
      }),
      ...manejadoresSesion(perfilDe("CONTABILIDAD")),
    );
    const { usuario } = renderizarApp("/cobranzas/depositos/60");

    // Ficha con «Volver» y migas; en soles no se muestra el tipo de cambio.
    expect(await screen.findByText("Depósito #60")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Volver/ })).toBeInTheDocument();
    expect(screen.queryByText("Tipo de cambio")).not.toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Acciones" })).toBeInTheDocument();
    await usuario.click(
      await screen.findByRole("button", { name: "Revertir la aplicación a E001-00000325" }),
    );
    const dialogo = await screen.findByRole("dialog");
    await usuario.type(
      within(dialogo).getByRole("textbox", { name: /Motivo/ }),
      "Se aplicó a la factura equivocada",
    );
    await usuario.click(within(dialogo).getByRole("button", { name: "Revertir" }));

    await waitFor(() => expect(enviado).toEqual({ motivo: "Se aplicó a la factura equivocada" }));
  });
});

describe("Ajustes de saldo", () => {
  it("Contabilidad aprueba los menores y no ve acciones en los de Gerencia", async () => {
    let aprobado = false;
    servidor.use(
      http.get("*/api/v1/cobranzas/ajustes", () =>
        HttpResponse.json(
          pagina([
            ajuste(),
            ajuste({
              id_ajuste: 4,
              numero_comprobante: "E001-00000300",
              monto: "250.00",
              nivel_aprobacion: "GERENCIA",
              tipo: "PENALIDAD",
            }),
          ]),
        ),
      ),
      http.post("*/api/v1/cobranzas/ajustes/3/aprobar", () => {
        aprobado = true;
        return HttpResponse.json(ajuste({ estado: "APROBADA" }));
      }),
      ...manejadoresSesion(perfilDe("CONTABILIDAD")),
    );
    const { usuario } = renderizarApp("/cobranzas/ajustes");

    expect(await screen.findByText("E001-00000300")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Aprobar el ajuste de E001-00000300" }),
    ).not.toBeInTheDocument();
    await usuario.click(screen.getByRole("button", { name: "Aprobar el ajuste de E001-00000325" }));
    await waitFor(() => expect(aprobado).toBe(true));
  });
});

describe("Conciliación bancaria", () => {
  it("sin cuentas indica que primero se registren", async () => {
    servidor.use(
      http.get("*/api/v1/cuentas-empresa", () => HttpResponse.json([])),
      ...manejadoresSesion(perfilDe("CONTABILIDAD")),
    );
    renderizarApp("/cobranzas/conciliacion");

    expect(await screen.findByText("Primero registre las cuentas de GM")).toBeInTheDocument();
  });

  it("sin abonos importados en el periodo no lo da por conciliado y guía a importar", async () => {
    const cero = { cantidad: 0, monto: "0.00" };
    servidor.use(
      http.get("*/api/v1/cuentas-empresa", () => HttpResponse.json([cuenta()])),
      http.get("*/api/v1/cobranzas/conciliacion", () =>
        HttpResponse.json({
          id_cuenta_empresa: 1,
          banco: "BANCO DE CREDITO DEL PERU",
          numero_cuenta: "193-1234567-0-12",
          moneda: "PEN",
          desde: "2026-12-01",
          hasta: "2026-12-24",
          abonos_por_estado: {},
          depositos_registrados: cero,
          depositos_conciliados: cero,
          depositos_sin_estado_de_cuenta: cero,
          abonos_por_identificar: cero,
          depositos_historicos_sin_cuenta: cero,
          conciliado: true,
        }),
      ),
      ...manejadoresSesion(perfilDe("CONTABILIDAD")),
    );
    const { usuario } = renderizarApp("/cobranzas/conciliacion");

    expect(await screen.findByText("Sin extracto en el período")).toBeInTheDocument();
    expect(screen.queryByText("Período conciliado")).not.toBeInTheDocument();
    await usuario.click(screen.getByRole("button", { name: "Importar estado de cuenta" }));
    expect(await screen.findByText("Archivo del extracto")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Importar estado de cuenta" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("importa los abonos del estado de cuenta y deja fuera los cargos", async () => {
    let enviado: { id_cuenta_empresa: number; movimientos: unknown[] } | null = null;
    servidor.use(
      http.get("*/api/v1/cuentas-empresa", () => HttpResponse.json([cuenta()])),
      http.get("*/api/v1/cobranzas/conciliacion", () =>
        HttpResponse.json({
          id_cuenta_empresa: 1,
          banco: "BANCO DE CREDITO DEL PERU",
          numero_cuenta: "193-1234567-0-12",
          moneda: "PEN",
          desde: "2026-11-01",
          hasta: "2026-11-23",
          abonos_por_estado: { CONCILIADO: { cantidad: 1, monto: "5384.00" } },
          depositos_registrados: { cantidad: 2, monto: "6000.00" },
          depositos_conciliados: { cantidad: 1, monto: "5384.00" },
          depositos_sin_estado_de_cuenta: { cantidad: 1, monto: "616.00" },
          abonos_por_identificar: { cantidad: 0, monto: "0.00" },
          depositos_historicos_sin_cuenta: { cantidad: 0, monto: "0.00" },
          conciliado: false,
        }),
      ),
      http.post("*/api/v1/cobranzas/movimientos", async ({ request }) => {
        enviado = (await request.json()) as { id_cuenta_empresa: number; movimientos: unknown[] };
        return HttpResponse.json({
          importados: 1,
          duplicados: 0,
          conciliados: 1,
          observados: 0,
          pendientes: 0,
          detalle: [],
        });
      }),
      ...manejadoresSesion(perfilDe("CONTABILIDAD")),
    );
    const { usuario } = renderizarApp("/cobranzas/conciliacion");

    expect(await screen.findByText("Con diferencias")).toBeInTheDocument();
    await usuario.click(screen.getByRole("tab", { name: "Importar estado de cuenta" }));
    const csv = [
      "Fecha,Fecha valuta,Descripción operación,Monto,Saldo,Operación - Número",
      '20/11/2026,20/11/2026,TRAN.CTAS.TERC. CONSORCIO VIAL,"5,384.00","9,000.00",0012345',
      '21/11/2026,21/11/2026,MANTENIMIENTO DE CUENTA,-15.00,"8,985.00",0012399',
    ].join("\n");
    await screen.findByText("Archivo del extracto");
    await usuario.upload(
      document.querySelector('input[type="file"]') as HTMLInputElement,
      new File([csv], "bcp.csv", { type: "text/csv" }),
    );

    expect(await screen.findByText(/es un cargo o está en cero/)).toBeInTheDocument();
    await usuario.click(screen.getByRole("button", { name: "Importar 1 abonos" }));
    await waitFor(() =>
      expect(enviado).toEqual({
        id_cuenta_empresa: 1,
        movimientos: [
          {
            fecha_operacion: "2026-11-20",
            numero_operacion: "0012345",
            descripcion: "TRAN.CTAS.TERC. CONSORCIO VIAL",
            referencia: null,
            monto: "5384.00",
          },
        ],
      }),
    );
  });
});
