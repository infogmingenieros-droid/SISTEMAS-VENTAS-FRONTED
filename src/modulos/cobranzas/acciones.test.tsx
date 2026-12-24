import { screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { describe, expect, it } from "vitest";
import { perfilDe } from "@/pruebas/datos";
import { cliente, cuenta, pagina } from "@/pruebas/fabricas";
import { renderizarApp } from "@/pruebas/renderizar";
import { manejadoresSesion, servidor } from "@/pruebas/servidor";

const ABONO = {
  id_movimiento: 9,
  id_cuenta_empresa: 1,
  fecha_operacion: "2026-11-20",
  numero_operacion: "0012345",
  descripcion: "TRAN.CTAS.TERC. CONSORCIO VIAL",
  referencia: null,
  monto: "5384.00",
  id_deposito: null,
  estado: "PENDIENTE",
  observacion: null,
  importado_en: "2026-11-23T15:00:00Z",
  conciliado_en: null,
};

const DEPOSITO = {
  id_deposito: 61,
  id_cuenta_empresa: 1,
  id_banco: 2,
  banco: "BANCO DE CREDITO DEL PERU",
  numero_cuenta: "193-1234567-0-12",
  moneda: "PEN",
  fecha_abono: "2026-11-20",
  monto: "6000.00",
  aplicado: "0.00",
  disponible: "6000.00",
  estado_aplicacion: "SIN_APLICAR",
  numero_operacion: "0099999",
  canal: "TRANSFERENCIA",
  depositado_por: null,
  hipervinculo_voucher: "https://drive.google.com/voucher",
  tipo_cambio: null,
  observacion: null,
  estado: "VIGENTE",
  motivo_anulacion: null,
  conciliado: false,
  id_movimiento: null,
  registrado_por: "mquispe",
  registrado_en: "2026-11-20T15:00:00Z",
  aplicaciones: [],
};

function capturar(lista: unknown[], respuesta: Record<string, unknown> = {}) {
  return async ({ request }: { request: Request }) => {
    lista.push(await request.json().catch(() => null));
    return HttpResponse.json(respuesta);
  };
}

describe("Acciones de conciliación bancaria", () => {
  it("excluye, concilia, registra y reprocesa abonos", async () => {
    const llamadas: Record<string, unknown[]> = {
      excluir: [],
      conciliar: [],
      registrar: [],
      reabrir: [],
      reprocesar: [],
    };
    servidor.use(
      http.get("*/api/v1/cuentas-empresa", () => HttpResponse.json([cuenta()])),
      http.get("*/api/v1/cobranzas/movimientos", () =>
        HttpResponse.json(
          pagina([
            ABONO,
            {
              ...ABONO,
              id_movimiento: 10,
              numero_operacion: "0012400",
              estado: "CONCILIADO",
              id_deposito: 60,
            },
          ]),
        ),
      ),
      http.get("*/api/v1/cobranzas/depositos", () => HttpResponse.json(pagina([DEPOSITO]))),
      http.post(
        "*/api/v1/cobranzas/movimientos/9/excluir",
        capturar(llamadas.excluir as unknown[]),
      ),
      http.post(
        "*/api/v1/cobranzas/movimientos/9/conciliar",
        capturar(llamadas.conciliar as unknown[]),
      ),
      http.post(
        "*/api/v1/cobranzas/movimientos/9/registrar-deposito",
        capturar(llamadas.registrar as unknown[]),
      ),
      http.post(
        "*/api/v1/cobranzas/movimientos/10/reabrir",
        capturar(llamadas.reabrir as unknown[]),
      ),
      http.post(
        "*/api/v1/cobranzas/movimientos/reprocesar",
        capturar(llamadas.reprocesar as unknown[], {
          revisados: 2,
          conciliados: 1,
          observados: 0,
          pendientes: 1,
          detalle: [],
        }),
      ),
      ...manejadoresSesion(perfilDe("CONTABILIDAD")),
    );
    const { usuario } = renderizarApp("/cobranzas/conciliacion?vista=abonos");

    // Acciones visibles en cada fila, nombradas por el abono al que se aplican.
    const nombres = new Map<string, (op: string) => string>([
      ["No es cobranza", (op) => `Marcar el abono ${op} como no cobranza`],
      ["Conciliar con un depósito", (op) => `Conciliar el abono ${op} con un depósito`],
      ["Registrar como depósito", (op) => `Registrar el abono ${op} como depósito`],
      ["Reabrir", (op) => `Reabrir el abono ${op}`],
    ]);
    const abrir = async (operacion: string, opcion: string) => {
      const nombre = nombres.get(opcion)?.(operacion) ?? opcion;
      await usuario.click(await screen.findByRole("button", { name: nombre }));
      return screen.findByRole("dialog");
    };

    let dialogo = await abrir("0012345", "No es cobranza");
    await usuario.type(
      within(dialogo).getByRole("textbox", { name: /Motivo/ }),
      "Traspaso entre cuentas de GM",
    );
    await usuario.click(within(dialogo).getByRole("button", { name: "Marcar como no cobranza" }));
    await waitFor(() =>
      expect(llamadas.excluir).toEqual([{ motivo: "Traspaso entre cuentas de GM" }]),
    );

    dialogo = await abrir("0012345", "Conciliar con un depósito");
    await usuario.click(within(dialogo).getByRole("combobox", { name: /Depósito registrado/ }));
    await usuario.click(await screen.findByRole("option", { name: /0099999/ }));
    await usuario.click(within(dialogo).getByRole("button", { name: "Conciliar" }));
    await waitFor(() => expect(llamadas.conciliar).toEqual([{ id_deposito: 61 }]));

    dialogo = await abrir("0012345", "Registrar como depósito");
    await usuario.click(within(dialogo).getByRole("button", { name: "Registrar depósito" }));
    await waitFor(() => expect(llamadas.registrar).toEqual([{ canal: "TRANSFERENCIA" }]));

    dialogo = await abrir("0012400", "Reabrir");
    await usuario.type(
      within(dialogo).getByRole("textbox", { name: /Motivo/ }),
      "Depósito equivocado",
    );
    await usuario.click(within(dialogo).getByRole("button", { name: "Reabrir" }));
    await waitFor(() => expect(llamadas.reabrir).toEqual([{ motivo: "Depósito equivocado" }]));

    await usuario.click(screen.getByRole("button", { name: "Reprocesar" }));
    await waitFor(() => expect(llamadas.reprocesar).toEqual([{ id_cuenta_empresa: 1 }]));
  });
});

describe("Acciones sobre depósitos y ajustes", () => {
  it("aplica el saldo libre, corrige y anula un depósito", async () => {
    const llamadas: Record<string, unknown[]> = { aplicar: [], corregir: [], anular: [] };
    servidor.use(
      http.get("*/api/v1/cobranzas/depositos/61", () => HttpResponse.json(DEPOSITO)),
      http.get("*/api/v1/cuentas-empresa", () => HttpResponse.json([cuenta()])),
      http.get("*/api/v1/clientes", () => HttpResponse.json(pagina([cliente()]))),
      http.get("*/api/v1/cobranzas/facturas", () =>
        HttpResponse.json(
          pagina([
            {
              id_comprobante: 901,
              numero_comprobante: "E001-00000326",
              saldo: "6000.00",
              tope_pago: "6005.00",
              moneda: "PEN",
            },
          ]),
        ),
      ),
      http.post(
        "*/api/v1/cobranzas/depositos/61/aplicaciones",
        capturar(llamadas.aplicar as unknown[], DEPOSITO),
      ),
      http.patch(
        "*/api/v1/cobranzas/depositos/61",
        capturar(llamadas.corregir as unknown[], DEPOSITO),
      ),
      http.post(
        "*/api/v1/cobranzas/depositos/61/anular",
        capturar(llamadas.anular as unknown[], DEPOSITO),
      ),
      ...manejadoresSesion(perfilDe("CONTABILIDAD")),
    );
    const { usuario } = renderizarApp("/cobranzas/depositos/61");

    await usuario.click(await screen.findByRole("button", { name: "Aplicar a facturas" }));
    let dialogo = await screen.findByRole("dialog");
    await usuario.click(within(dialogo).getByRole("combobox", { name: /^Cliente que pagó/ }));
    await usuario.click(await screen.findByRole("option", { name: /Consorcio Vial Andino/ }));
    await usuario.click(within(dialogo).getByRole("combobox", { name: /Agregar factura/ }));
    await usuario.click(await screen.findByRole("option", { name: /E001-00000326/ }));
    await usuario.click(within(dialogo).getByRole("button", { name: "Aplicar" }));
    await waitFor(() =>
      expect(llamadas.aplicar).toEqual([
        { aplicaciones: [{ id_comprobante: 901, monto_aplicado: "6000.00", tipo_cambio: null }] },
      ]),
    );

    await usuario.click(screen.getByRole("button", { name: "Corregir" }));
    dialogo = await screen.findByRole("dialog");
    const operacion = within(dialogo).getByRole("textbox", { name: /N\.° de operación/ });
    await usuario.clear(operacion);
    await usuario.type(operacion, "0099990");
    await usuario.click(within(dialogo).getByRole("button", { name: "Guardar cambios" }));
    await waitFor(() => expect(llamadas.corregir).toEqual([{ numero_operacion: "0099990" }]));

    await usuario.click(screen.getByRole("button", { name: "Anular" }));
    dialogo = await screen.findByRole("dialog");
    await usuario.type(
      within(dialogo).getByRole("textbox", { name: /Motivo/ }),
      "Registrado dos veces",
    );
    await usuario.click(within(dialogo).getByRole("button", { name: "Anular depósito" }));
    await waitFor(() => expect(llamadas.anular).toEqual([{ motivo: "Registrado dos veces" }]));
  });

  it("rechaza un ajuste pendiente y anula uno aprobado", async () => {
    const llamadas: Record<string, unknown[]> = { rechazar: [], anular: [] };
    const base = {
      id_comprobante: 900,
      numero_comprobante: "E001-00000325",
      cliente_razon_social: "Consorcio Vial Andino S.A.C.",
      moneda: "PEN",
      tipo: "REDONDEO",
      naturaleza: "EXCEDENTE",
      monto: "0.40",
      fecha: "2026-11-20",
      observacion: null,
      hipervinculo_documento: null,
      nivel_aprobacion: "CONTABILIDAD",
      solicitado_por: "mquispe",
      solicitado_en: "2026-11-20T15:00:00Z",
      resuelto_por: null,
      resuelto_en: null,
      motivo_rechazo: null,
      anulado_por: null,
      anulado_en: null,
      motivo_anulacion: null,
    };
    servidor.use(
      http.get("*/api/v1/cobranzas/ajustes", ({ request }) =>
        new URL(request.url).searchParams.get("estado") === "APROBADA"
          ? HttpResponse.json(
              pagina([
                { ...base, id_ajuste: 6, numero_comprobante: "E001-00000330", estado: "APROBADA" },
              ]),
            )
          : HttpResponse.json(pagina([{ ...base, id_ajuste: 5, estado: "PENDIENTE" }])),
      ),
      http.post("*/api/v1/cobranzas/ajustes/5/rechazar", capturar(llamadas.rechazar as unknown[])),
      http.post("*/api/v1/cobranzas/ajustes/6/anular", capturar(llamadas.anular as unknown[])),
      ...manejadoresSesion(perfilDe("GERENCIA")),
    );
    const { usuario } = renderizarApp("/cobranzas/ajustes");

    await usuario.click(
      await screen.findByRole("button", { name: "Rechazar el ajuste de E001-00000325" }),
    );
    let dialogo = await screen.findByRole("dialog");
    await usuario.type(within(dialogo).getByRole("textbox", { name: /Motivo/ }), "No corresponde");
    await usuario.click(within(dialogo).getByRole("button", { name: "Rechazar" }));
    await waitFor(() => expect(llamadas.rechazar).toEqual([{ motivo: "No corresponde" }]));

    await usuario.click(screen.getByRole("radio", { name: /^Aprobados/ }));
    await usuario.click(
      await screen.findByRole("button", { name: "Anular el ajuste de E001-00000330" }),
    );
    dialogo = await screen.findByRole("dialog");
    await usuario.type(
      within(dialogo).getByRole("textbox", { name: /Motivo/ }),
      "Se aprobó por error",
    );
    await usuario.click(within(dialogo).getByRole("button", { name: "Anular" }));
    await waitFor(() => expect(llamadas.anular).toEqual([{ motivo: "Se aprobó por error" }]));
  });

  it("lista facturas por cobrar y depósitos con sus filtros", async () => {
    const consultas: string[] = [];
    servidor.use(
      http.get("*/api/v1/cobranzas/facturas", ({ request }) => {
        consultas.push(new URL(request.url).search);
        return HttpResponse.json(
          pagina([
            {
              id_comprobante: 900,
              numero_comprobante: "E001-00000325",
              fecha_emision: "2026-10-01",
              cliente_razon_social: "Consorcio Vial Andino S.A.C.",
              moneda: "PEN",
              importe_neto: "10384.00",
              pagado: "0.00",
              saldo: "10384.00",
              estado: "SIN_PAGO",
              diferencia_en_tolerancia: true,
            },
          ]),
        );
      }),
      http.get("*/api/v1/cobranzas/depositos", () => HttpResponse.json(pagina([DEPOSITO]))),
      ...manejadoresSesion(perfilDe("VENTAS")),
    );
    const { usuario } = renderizarApp("/cobranzas/facturas");

    // La vista «Con saldo» trae toda la cartera viva y oculta, por defecto, lo que está en
    // tolerancia: los indicadores la cuentan aparte.
    expect(
      await screen.findByText("No hay facturas con saldo con estos filtros."),
    ).toBeInTheDocument();
    expect(consultas.some((c) => c.includes("con_saldo=true") && c.includes("limite=100"))).toBe(
      true,
    );
    expect(screen.getByRole("button", { name: /En tolerancia/ })).toHaveTextContent("1");
    await usuario.click(screen.getByRole("checkbox", { name: "Ocultar en tolerancia (1)" }));
    const tabla = await screen.findByRole("table", { name: "Facturas por cobrar" });
    expect(await within(tabla).findByText("E001-00000325")).toBeInTheDocument();
    expect(within(tabla).getByText("En tolerancia")).toBeInTheDocument();

    const consultasPrevias = consultas.length;
    await usuario.click(screen.getByRole("radio", { name: /^Todas las facturas/ }));
    await waitFor(() =>
      expect(consultas.slice(consultasPrevias).some((c) => !c.includes("con_saldo"))).toBe(true),
    );

    await usuario.click(screen.getByRole("link", { name: "Depósitos" }));
    const operacion = await screen.findByText("Op. 0099999");
    expect(operacion.parentElement).toHaveTextContent("Op. 0099999 · Transferencia");
    expect(screen.queryByRole("button", { name: "Registrar depósito" })).not.toBeInTheDocument();
  });
});
