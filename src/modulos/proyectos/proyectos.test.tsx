import { screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { describe, expect, it } from "vitest";
import { perfilDe } from "@/pruebas/datos";
import { comprobante, contrato, pagina, proyecto } from "@/pruebas/fabricas";
import { renderizarApp } from "@/pruebas/renderizar";
import { manejadoresSesion, servidor } from "@/pruebas/servidor";

const adenda = contrato({
  id_contrato: 31,
  tipo_contrato: "ADENDA",
  id_contrato_padre: 30,
  numero_documento: "ADENDA N° 1",
  importe_total: null,
  variacion_importe: "-20000.00",
  importe_vigente: null,
  objeto: "Reducción de metas",
});

const conContratos = proyecto({
  contratos: [
    contrato({
      importe_vigente: "100000.00",
      documentos: [
        {
          id_documento: 5,
          tipo_documento: "INSTRUMENTO",
          numero_documento: "012-2026",
          fecha_documento: "2026-03-02",
          hipervinculo: "https://drive.google.com/contrato",
          observacion: null,
          activo: true,
        },
      ],
      modificaciones: [adenda],
    }),
  ],
});

/** La ficha del proyecto lista sus comprobantes: sin datos en las pruebas que no los usan. */
const sinComprobantes = http.get("*/api/v1/comprobantes", () => HttpResponse.json(pagina([])));

describe("Proyectos y contratos", () => {
  it("lista los proyectos con su línea y sus clientes", async () => {
    servidor.use(
      http.get("*/api/v1/proyectos", () => HttpResponse.json(pagina([proyecto()]))),
      http.get("*/api/v1/catalogo/lineas-servicio", () => HttpResponse.json([])),
      ...manejadoresSesion(perfilDe("VENTAS")),
    );
    renderizarApp("/proyectos");

    const tabla = await screen.findByRole("table", { name: "Proyectos" });
    expect(
      await within(tabla).findByText("PAC del Corredor Vial Interoceánico Sur"),
    ).toBeInTheDocument();
    expect(within(tabla).getByText("Plan de Afectaciones y Compensaciones")).toBeInTheDocument();
    expect(within(tabla).getByText("Consorcio Vial Andino S.A.C.")).toBeInTheDocument();
  });

  it("muestra el contrato con su adenda, el monto vigente y el enlace al documento", async () => {
    servidor.use(
      http.get("*/api/v1/proyectos/8", () => HttpResponse.json(conContratos)),
      sinComprobantes,
      ...manejadoresSesion(perfilDe("VENTAS")),
    );
    renderizarApp("/proyectos/8");

    expect(await screen.findByText("CONTRATO N° 012-2026-MTC")).toBeInTheDocument();
    expect(screen.getByText("S/ 120,000.00")).toBeInTheDocument();
    expect(screen.getByText("S/ 100,000.00")).toBeInTheDocument();
    expect(screen.getByText("-S/ 20,000.00")).toBeInTheDocument();
    expect(screen.getByText("Cusco")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Volver" })).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Abrir Contrato u orden de servicio firmada" }),
    ).toHaveAttribute("href", "https://drive.google.com/contrato");
  });

  it("registra una adenda con el principal y la variación negativa", async () => {
    let enviado: unknown = null;
    servidor.use(
      http.get("*/api/v1/proyectos/8", () => HttpResponse.json(conContratos)),
      sinComprobantes,
      http.post("*/api/v1/proyectos/8/contratos", async ({ request }) => {
        enviado = await request.json();
        return HttpResponse.json(adenda, { status: 201 });
      }),
      ...manejadoresSesion(perfilDe("VENTAS")),
    );
    const { usuario } = renderizarApp("/proyectos/8");

    await usuario.click(await screen.findByRole("button", { name: "Adenda" }));
    const resumen = within(await screen.findByRole("dialog")).getByRole("group", {
      name: "Datos que no se modifican",
    });
    expect(resumen).toHaveTextContent("CONTRATO N° 012-2026-MTC (Contrato principal)");
    expect(resumen).toHaveTextContent("S/ 100,000.00");
    await usuario.type(screen.getByLabelText(/Número del contrato/), "ADENDA N° 2");
    await usuario.type(screen.getByLabelText(/Variación del monto/), "-500");
    await usuario.click(screen.getByRole("button", { name: "Registrar" }));

    await waitFor(() =>
      expect(enviado).toMatchObject({
        id_contratante: 15,
        tipo_contrato: "ADENDA",
        id_contrato_padre: 30,
        numero_documento: "ADENDA N° 2",
        variacion_importe: "-500.00",
        moneda: "PEN",
      }),
    );
    expect(enviado).not.toHaveProperty("importe_total");
  });

  it("exige consorcio y porcentaje juntos en el contrato principal", async () => {
    let enviado = false;
    servidor.use(
      http.get("*/api/v1/proyectos/8", () => HttpResponse.json(proyecto())),
      sinComprobantes,
      http.post("*/api/v1/proyectos/8/contratos", () => {
        enviado = true;
        return HttpResponse.json(contrato(), { status: 201 });
      }),
      ...manejadoresSesion(perfilDe("VENTAS")),
    );
    const { usuario } = renderizarApp("/proyectos/8");

    expect(
      await screen.findByText("El proyecto aún no tiene contratos registrados."),
    ).toBeInTheDocument();
    await usuario.click(screen.getByRole("button", { name: "Registrar contrato" }));
    await usuario.click(screen.getByRole("combobox", { name: /^Cliente/ }));
    await usuario.click(await screen.findByRole("option", { name: /Consorcio Vial Andino/ }));
    await usuario.type(screen.getByLabelText(/Número del contrato/), "OS-77");
    expect(screen.queryByLabelText(/^Consorcio/)).not.toBeInTheDocument();
    await usuario.click(screen.getByRole("switch", { name: "¿GM participa en consorcio?" }));
    await usuario.type(screen.getByLabelText(/^Consorcio/), "Consorcio GM-Andes");
    await usuario.click(screen.getByRole("button", { name: "Registrar" }));

    expect(await screen.findByText(/Indique el consorcio y el porcentaje/)).toBeInTheDocument();
    expect(enviado).toBe(false);
  });

  it("agrega un documento con su enlace y valida que sea https", async () => {
    let enviado: unknown = null;
    servidor.use(
      http.get("*/api/v1/proyectos/8", () => HttpResponse.json(conContratos)),
      sinComprobantes,
      http.post("*/api/v1/contratos/30/documentos", async ({ request }) => {
        enviado = await request.json();
        return HttpResponse.json({ id_documento: 9 }, { status: 201 });
      }),
      ...manejadoresSesion(perfilDe("VENTAS")),
    );
    const { usuario } = renderizarApp("/proyectos/8");

    await usuario.click(await screen.findByRole("button", { name: "Adjuntar enlace" }));
    await usuario.type(screen.getByLabelText("Enlace al documento"), "http://inseguro");
    expect(screen.getByText("Probar enlace").closest("a")).not.toHaveAttribute("href");
    await usuario.click(screen.getByRole("button", { name: "Adjuntar documento" }));
    expect(await screen.findByText(/debe empezar con https/)).toBeInTheDocument();

    await usuario.clear(screen.getByLabelText("Enlace al documento"));
    await usuario.type(
      screen.getByLabelText("Enlace al documento"),
      "https://drive.google.com/acta",
    );
    expect(screen.getByRole("link", { name: "Probar enlace" })).toHaveAttribute(
      "href",
      "https://drive.google.com/acta",
    );
    await usuario.click(screen.getByRole("button", { name: "Adjuntar documento" }));

    await waitFor(() =>
      expect(enviado).toEqual({
        tipo_documento: "INSTRUMENTO",
        numero_documento: null,
        fecha_documento: null,
        hipervinculo: "https://drive.google.com/acta",
        observacion: null,
      }),
    );
  });

  it("muestra lo facturado frente al monto vigente y avisa lo facturado de más", async () => {
    const facturado = proyecto({
      contratos: [
        contrato({
          importe_vigente: "100000.00",
          facturas: 3,
          facturado_neto: "103820.00",
          facturado_acumulado: "105000.00",
          saldo_por_facturar: "-5000.00",
          modificaciones: [{ ...adenda, facturas: 1, facturado_neto: "1180.00" }],
        }),
      ],
    });
    servidor.use(
      http.get("*/api/v1/proyectos/8", () => HttpResponse.json(facturado)),
      sinComprobantes,
      ...manejadoresSesion(perfilDe("CONTABILIDAD")),
    );
    renderizarApp("/proyectos/8");

    expect(await screen.findByText(/Facturado \(neto de notas de crédito\)/)).toHaveTextContent(
      "S/ 105,000.00 de S/ 100,000.00",
    );
    expect(screen.getByText("105 %")).toBeInTheDocument();
    expect(screen.getByText(/Facturado de más/).closest("p")).toHaveTextContent(
      "Facturado de más: S/ 5,000.00 sobre el monto vigente",
    );
    expect(screen.getByText(/Facturado: S\/ 1,180.00 \(1 factura\)/)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Ver comprobantes (4 facturas)" }),
    ).toBeInTheDocument();
  });

  it("lista los comprobantes del proyecto, los filtra por contrato y abre la reasignación", async () => {
    const pedidos: URLSearchParams[] = [];
    const conFacturas = proyecto({
      contratos: [
        contrato({
          facturas: 1,
          facturado_neto: "11800.00",
          facturado_acumulado: "11800.00",
          saldo_por_facturar: "108200.00",
        }),
      ],
    });
    servidor.use(
      http.get("*/api/v1/proyectos/8", () => HttpResponse.json(conFacturas)),
      http.get("*/api/v1/proyectos", () => HttpResponse.json(pagina([conFacturas]))),
      http.get("*/api/v1/comprobantes/900", () =>
        HttpResponse.json(comprobante({ id_contrato: 30 })),
      ),
      http.get("*/api/v1/comprobantes", ({ request }) => {
        pedidos.push(new URL(request.url).searchParams);
        return HttpResponse.json(
          pagina([
            {
              ...comprobante(),
              id_contrato: 30,
              descripcion: "Elaboración del PAC",
              estado_cobranza: "PAGADA",
            },
          ]),
        );
      }),
      http.get("*/api/v1/catalogo/lineas-servicio", () => HttpResponse.json([])),
      ...manejadoresSesion(perfilDe("CONTABILIDAD")),
    );
    const { usuario } = renderizarApp("/proyectos/8");

    const tabla = await screen.findByRole("table", { name: "Comprobantes del proyecto" });
    expect(await within(tabla).findByText("E001-325")).toBeInTheDocument();
    expect(
      within(tabla).getByText("CONTRATO N° 012-2026-MTC (Contrato principal)"),
    ).toBeInTheDocument();
    expect(pedidos[0]?.get("id_proyecto")).toBe("8");
    expect(pedidos[0]?.get("id_contrato")).toBeNull();

    await usuario.click(screen.getByRole("button", { name: "Ver comprobantes (1 factura)" }));
    await waitFor(() => expect(pedidos.at(-1)?.get("id_contrato")).toBe("30"));
    expect(screen.getByText(/Las notas de crédito no se vinculan a contratos/)).toBeInTheDocument();

    await usuario.click(within(tabla).getByRole("button", { name: "Datos internos de E001-325" }));
    const dialogo = await screen.findByRole("dialog", { name: "Datos internos de E001-325" });
    expect(
      await within(dialogo).findByText(
        "Estos datos son de control interno: no cambian lo emitido en SUNAT.",
      ),
    ).toBeInTheDocument();
    await usuario.click(within(dialogo).getByRole("button", { name: "Corregir el registro" }));
    // La ficha del comprobante se abre con la corrección del registro ya iniciada.
    expect(await screen.findByRole("button", { name: "Abrir la corrección" })).toBeInTheDocument();
  });

  it("registra un contrato histórico sin número, con el importe calculado con IGV", async () => {
    let enviado: unknown = null;
    servidor.use(
      http.get("*/api/v1/proyectos/8", () => HttpResponse.json(proyecto())),
      sinComprobantes,
      http.get("*/api/v1/tasas/vigente", ({ request }) => {
        const consulta = new URL(request.url).searchParams;
        expect(consulta.get("tributo")).toBe("IGV");
        return HttpResponse.json({
          id_tasa: 1,
          tributo: "IGV",
          codigo: "1000",
          descripcion: "IGV",
          porcentaje: "18.00",
          vigente_desde: "2011-03-01",
          vigente_hasta: null,
        });
      }),
      http.post("*/api/v1/proyectos/8/contratos", async ({ request }) => {
        enviado = await request.json();
        return HttpResponse.json(contrato({ numero_documento: null }), { status: 201 });
      }),
      ...manejadoresSesion(perfilDe("VENTAS")),
    );
    const { usuario } = renderizarApp("/proyectos/8");

    await usuario.click(await screen.findByRole("button", { name: "Registrar contrato" }));
    const dialogo = await screen.findByRole("dialog");
    await usuario.click(within(dialogo).getByRole("combobox", { name: /^Cliente/ }));
    await usuario.click(await screen.findByRole("option", { name: /Consorcio Vial Andino/ }));
    await usuario.click(within(dialogo).getByRole("radio", { name: /Más IGV/ }));
    expect(await within(dialogo).findByRole("radio", { name: "Más IGV (+18 %)" })).toBeChecked();
    await usuario.type(within(dialogo).getByLabelText("Importe total (sin IGV)"), "11630.52");
    expect(await within(dialogo).findByText("S/ 13,724.01")).toBeInTheDocument();
    await usuario.click(within(dialogo).getByRole("button", { name: "Registrar" }));

    await waitFor(() =>
      expect(enviado).toMatchObject({
        numero_documento: null,
        importe_total: "13724.01",
      }),
    );
  });

  it("sin permiso de escritura no muestra acciones", async () => {
    servidor.use(
      http.get("*/api/v1/proyectos/8", () => HttpResponse.json(conContratos)),
      sinComprobantes,
      ...manejadoresSesion(perfilDe("CONTABILIDAD")),
    );
    renderizarApp("/proyectos/8");

    expect(await screen.findByText("CONTRATO N° 012-2026-MTC")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Registrar contrato" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Adenda" })).not.toBeInTheDocument();
  });
});
