import { screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { describe, expect, it } from "vitest";
import { correlativoBuscado } from "@/diseno/BuscadorGlobal";
import { ordenarFilas } from "@/diseno/TablaDatos";
import { perfilDe } from "@/pruebas/datos";
import { cliente, cuenta, pagina, proyecto } from "@/pruebas/fabricas";
import { renderizarApp } from "@/pruebas/renderizar";
import { manejadoresSesion, resumenDetraccionesVacio, servidor } from "@/pruebas/servidor";

const facturaResumen = {
  serie: "E001",
  correlativo: 325,
  id_comprobante: 900,
  numero_comprobante: "E001-325",
  codigo_sunat: "01",
  tipo_comprobante: "FACTURA",
  fecha_emision: "2026-11-02",
  cliente_razon_social: "Consorcio Vial Andino S.A.C.",
  cliente_numero_documento: "20555841095",
  valor_venta: "1000.00",
  tasa_igv: "18.00",
  igv: "180.00",
  total: "1180.00",
  moneda: "PEN",
};

describe("Barra superior", () => {
  it("la búsqueda rápida (Ctrl+K) encuentra clientes, proyectos y comprobantes", async () => {
    const consultasComprobantes: string[] = [];
    servidor.use(
      http.get("*/api/v1/clientes", ({ request }) => {
        const texto = new URL(request.url).searchParams.get("texto");
        return HttpResponse.json(pagina(texto === "vial" ? [cliente()] : []));
      }),
      http.get("*/api/v1/proyectos", ({ request }) => {
        const texto = new URL(request.url).searchParams.get("texto");
        return HttpResponse.json(pagina(texto === "vial" ? [proyecto()] : []));
      }),
      http.get("*/api/v1/comprobantes", ({ request }) => {
        consultasComprobantes.push(new URL(request.url).searchParams.get("correlativo") ?? "");
        return HttpResponse.json(pagina([facturaResumen]));
      }),
      http.get("*/api/v1/clientes/15", () => HttpResponse.json(cliente())),
      http.get("*/api/v1/cuentas-empresa", () => HttpResponse.json([])),
      ...manejadoresSesion(perfilDe("CONTABILIDAD")),
    );
    const { usuario, enrutador } = renderizarApp("/cuentas");

    await screen.findByRole("button", { name: "Buscar (Ctrl+K)" });
    await usuario.keyboard("{Control>}k{/Control}");
    const dialogo = await screen.findByRole("dialog", { name: "Búsqueda rápida" });
    const campo = within(dialogo).getByLabelText("Texto a buscar");
    await usuario.type(campo, "vial");
    expect(
      await within(dialogo).findByRole("option", { name: /^Consorcio Vial Andino S\.A\.C\./ }),
    ).toBeInTheDocument();
    expect(
      within(dialogo).getByRole("option", { name: /PAC del Corredor Vial Interoceánico Sur/ }),
    ).toBeInTheDocument();

    await usuario.clear(campo);
    await usuario.type(campo, "E001-325");
    expect(
      await within(dialogo).findByRole("option", { name: /Factura E001-325/ }),
    ).toBeInTheDocument();
    expect(consultasComprobantes).toContain("325");

    await usuario.clear(campo);
    await usuario.type(campo, "vial");
    await within(dialogo).findByRole("option", { name: /PAC del Corredor/ });
    await usuario.keyboard("{ArrowDown}{ArrowUp}{Enter}");
    await waitFor(() => expect(enrutador.state.location.pathname).toBe("/clientes/15"));
  });

  it("la campana resume las detracciones pendientes", async () => {
    servidor.use(
      http.get("*/api/v1/detracciones/resumen", () =>
        HttpResponse.json({
          ...resumenDetraccionesVacio,
          vencidas: 2,
          monto_vencido: "1444.00",
          autodetracciones_requeridas: 1,
          registradas_sin_extracto: 3,
        }),
      ),
      http.get("*/api/v1/cuentas-empresa", () => HttpResponse.json([cuenta()])),
      ...manejadoresSesion(perfilDe("CONTABILIDAD")),
    );
    const { usuario } = renderizarApp("/cuentas");

    await usuario.click(await screen.findByRole("button", { name: "Alertas: 3 pendientes" }));
    expect(await screen.findByText("2 detracciones vencidas")).toBeInTheDocument();
    expect(screen.getByText("Por depositar: S/ 1,444.00")).toBeInTheDocument();
    expect(screen.getByText("1 autodetracción por depositar")).toBeInTheDocument();
    expect(screen.getByText("3 constancias sin extracto")).toBeInTheDocument();
  });

  it("la campana agrupa las facturas vencidas y los depósitos sin aplicar de Cobranzas", async () => {
    servidor.use(
      http.get("*/api/v1/reportes/cuentas-por-cobrar", () =>
        HttpResponse.json({
          corte: "2026-12-23",
          clientes: [],
          facturas: [
            { ...facturaResumen, vencido: "1180.00" },
            { ...facturaResumen, id_comprobante: 901, vencido: "0.00" },
          ],
          totales: [
            {
              moneda: "PEN",
              facturas: 2,
              saldo: "2360.00",
              vencido: "1180.00",
              tramos: {},
              a_favor: "0.00",
              facturas_a_favor: 0,
            },
          ],
        }),
      ),
      http.get("*/api/v1/cobranzas/depositos", ({ request }) =>
        new URL(request.url).searchParams.get("aplicacion") === "SIN_APLICAR"
          ? HttpResponse.json({ items: [], total: 2, limite: 1, desplazamiento: 0 })
          : HttpResponse.json(pagina([])),
      ),
      http.get("*/api/v1/cuentas-empresa", () => HttpResponse.json([cuenta()])),
      ...manejadoresSesion(perfilDe("VENTAS")),
    );
    const { usuario, enrutador } = renderizarApp("/cuentas");

    await usuario.click(await screen.findByRole("button", { name: "Alertas: 3 pendientes" }));
    const grupo = await screen.findByRole("region", { name: "Cobranzas" });
    expect(within(grupo).getByText("1 factura con deuda vencida")).toBeInTheDocument();
    expect(within(grupo).getByText("Vencido: S/ 1,180.00")).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Detracciones" })).not.toBeInTheDocument();
    await usuario.click(within(grupo).getByText("2 depósitos sin aplicar"));
    await waitFor(() => expect(enrutador.state.location.search).toBe("?aplicacion=SIN_APLICAR"));
  });

  it("el Practicante no ve la campana", async () => {
    servidor.use(...manejadoresSesion(perfilDe("PRACTICANTE")));
    renderizarApp("/");
    expect(await screen.findByRole("navigation", { name: "Menú principal" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Alertas/ })).not.toBeInTheDocument();
  });

  it("sin pendientes la campana lo indica", async () => {
    servidor.use(
      http.get("*/api/v1/cuentas-empresa", () => HttpResponse.json([cuenta()])),
      ...manejadoresSesion(perfilDe("CONTABILIDAD")),
    );
    const { usuario } = renderizarApp("/cuentas");
    await usuario.click(await screen.findByRole("button", { name: "Alertas" }));
    expect(await screen.findByText("Sin alertas pendientes.")).toBeInTheDocument();
  });

  it("copia el número de cuenta y confirma", async () => {
    servidor.use(
      http.get("*/api/v1/cuentas-empresa", () => HttpResponse.json([cuenta()])),
      ...manejadoresSesion(perfilDe("VENTAS")),
    );
    const { usuario } = renderizarApp("/cuentas");

    await usuario.click(
      await screen.findByRole("button", { name: "Copiar número 193-1234567-0-12" }),
    );
    expect(await screen.findAllByText("Copiado")).not.toHaveLength(0);
    await expect(navigator.clipboard.readText()).resolves.toBe("193-1234567-0-12");
  });
});

describe("Tabla de datos", () => {
  it("ordena por columna y cambia las filas por página", async () => {
    const limites: string[] = [];
    servidor.use(
      http.get("*/api/v1/clientes", ({ request }) => {
        const consulta = new URL(request.url).searchParams;
        if (consulta.get("limite") !== "1") {
          limites.push(consulta.get("limite") ?? "");
        }
        return HttpResponse.json(
          pagina([
            cliente({ id_contratante: 1, nombre_empresa: "Zeta Ingeniería" }),
            cliente({ id_contratante: 2, nombre_empresa: "Ánfora Consultores" }),
          ]),
        );
      }),
      ...manejadoresSesion(perfilDe("VENTAS")),
    );
    const { usuario, enrutador } = renderizarApp("/clientes");

    const tabla = await screen.findByRole("table", { name: "Clientes" });
    await within(tabla).findByText("Zeta Ingeniería");
    const nombres = () =>
      within(tabla)
        .getAllByRole("link")
        .filter((enlace) => !enlace.textContent?.includes("Ver ficha"))
        .map((enlace) => enlace.textContent);
    expect(nombres()).toEqual(["Zeta Ingeniería", "Ánfora Consultores"]);

    await usuario.click(within(tabla).getByRole("button", { name: "Razón social" }));
    expect(nombres()).toEqual(["Ánfora Consultores", "Zeta Ingeniería"]);
    expect(within(tabla).getByRole("columnheader", { name: "Razón social" })).toHaveAttribute(
      "aria-sort",
      "ascending",
    );
    await usuario.click(within(tabla).getByRole("button", { name: "Razón social" }));
    expect(nombres()).toEqual(["Zeta Ingeniería", "Ánfora Consultores"]);

    await usuario.selectOptions(screen.getByLabelText("Filas por página"), "50");
    await waitFor(() => expect(enrutador.state.location.search).toBe("?por_pagina=50"));
    await waitFor(() => expect(limites).toContain("50"));
    expect(screen.getByRole("radio", { name: "Todos (4)" })).toBeInTheDocument();
  });

  it("deja los valores vacíos al final en ambos sentidos", () => {
    const filas = [{ v: "b" }, { v: null }, { v: "a" }];
    expect(ordenarFilas(filas, (f) => f.v, "ascending").map((f) => f.v)).toEqual(["a", "b", null]);
    expect(ordenarFilas(filas, (f) => f.v, "descending").map((f) => f.v)).toEqual(["b", "a", null]);
    expect(ordenarFilas([{ v: 10 }, { v: 9 }], (f) => f.v, "ascending").map((f) => f.v)).toEqual([
      9, 10,
    ]);
  });

  it("reconoce el número de comprobante en la búsqueda", () => {
    expect(correlativoBuscado("E001-0325")).toBe(325);
    expect(correlativoBuscado("e001 325")).toBe(325);
    expect(correlativoBuscado("325")).toBe(325);
    expect(correlativoBuscado("vial")).toBeNull();
  });
});
