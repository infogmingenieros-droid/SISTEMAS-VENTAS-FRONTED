import { screen, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { describe, expect, it } from "vitest";
import { perfilDe } from "@/pruebas/datos";
import { renderizarApp } from "@/pruebas/renderizar";
import { manejadoresSesion, problema, servidor } from "@/pruebas/servidor";
import { hoyEnLima } from "@/utilidades/formato";

const tramos = {
  por_vencer: "1000.00",
  de_1_a_30: "500.00",
  de_31_a_60: "0.00",
  de_61_a_90: "0.00",
  de_91_a_180: "0.00",
  de_181_a_360: "0.00",
  mas_de_360: "250.00",
};

const resumen = {
  anio: 2026,
  total_facturado: "125000.50",
  total_neto: "120000.00",
  total_cobrado: "98000.25",
  meses: [
    {
      mes: 1,
      facturas: 3,
      valor_venta: "10000.00",
      total: "11800.00",
      notas_credito: "0.00",
      neto: "11800.00",
      cobrado: "5000.00",
    },
  ],
  por_linea_servicio: [
    { nombre: "PAC", monto: "80000.00" },
    { nombre: "Ambiental", monto: "20000.00" },
  ],
  por_banco: [{ nombre: "BCP", monto: "98000.25" }],
  por_cobrar: [
    {
      moneda: "PEN",
      facturas: 4,
      saldo: "1750.00",
      vencido: "750.00",
      tramos,
      a_favor: "0.00",
      facturas_a_favor: 0,
    },
    {
      moneda: "USD",
      facturas: 1,
      saldo: "300.00",
      vencido: "0.00",
      tramos: { ...tramos, por_vencer: "300.00", de_1_a_30: "0.00", mas_de_360: "0.00" },
      a_favor: "0.00",
      facturas_a_favor: 0,
    },
  ],
  detracciones: { vencidas: 2, monto_vencido: "1444.00", autodetracciones_requeridas: 1 },
};

describe("Tablero de inicio", () => {
  it("Gerencia ve el resumen gerencial del año con sus indicadores", async () => {
    servidor.use(
      ...manejadoresSesion(perfilDe("GERENCIA")),
      http.get("*/api/v1/reportes/resumen-gerencial", ({ request }) =>
        new URL(request.url).searchParams.get("formato") === "json"
          ? HttpResponse.json(resumen)
          : problema(422, "VALIDACION"),
      ),
    );
    const { usuario } = renderizarApp("/");

    // El tablero abre en el año en curso.
    const anio = hoyEnLima().slice(0, 4);
    // Los indicadores llevan a la vista que explica cada cifra.
    const facturado = await screen.findByRole("link", { name: new RegExp(`Facturado ${anio}`) });
    expect(facturado).toHaveTextContent("S/ 125,000.50");
    expect(facturado).toHaveAttribute("href", `/comprobantes?anio=${anio}`);
    const cobrado = screen.getByRole("link", { name: new RegExp(`Cobrado ${anio}`) });
    expect(cobrado).toHaveTextContent("S/ 98,000.25");
    expect(cobrado).toHaveTextContent("81.7 % de lo facturado neto");
    expect(cobrado).toHaveAttribute(
      "href",
      `/cobranzas/depositos?desde=${anio}-01-01&hasta=${anio}-12-31`,
    );
    const cartera = screen.getByRole("link", { name: /Cartera por cobrar/ });
    expect(cartera).toHaveTextContent("S/ 1,750.00");
    expect(cartera).toHaveTextContent("USD 300.00");
    // Singular y plural.
    expect(cartera).toHaveTextContent("4 facturas · vencido S/ 750.00");
    expect(cartera).toHaveTextContent("1 factura · vencido USD 0.00");
    const detracciones = screen.getByRole("link", { name: /Detracciones vencidas/ });
    expect(detracciones).toHaveTextContent("S/ 1,444.00 por depositar · 1 autodetracción");
    expect(detracciones).toHaveAttribute("href", "/detracciones?vista=vencimientos");
    expect(within(detracciones).getByText("Actual")).toBeInTheDocument();

    // La base del gráfico por línea queda dicha: valor de venta, sin IGV.
    expect(screen.getByText(/Valor de venta \(sin IGV\)/)).toBeInTheDocument();

    // Cada gráfico ofrece su tabla equivalente, con la fila de total.
    const lineas = screen.getByText("Por línea de servicio").closest("div.mantine-Card-root");
    await usuario.click(within(lineas as HTMLElement).getByText("Tabla"));
    const tabla = within(lineas as HTMLElement).getByRole("table");
    expect(within(tabla).getByText("PAC")).toBeInTheDocument();
    expect(within(tabla).getByText("80.0 %")).toBeInTheDocument();
    expect(within(tabla).getByText("Total")).toBeInTheDocument();
    expect(within(tabla).getByText("S/ 100,000.00")).toBeInTheDocument();

    const mensual = screen
      .getByText(`Facturación y cobranza ${anio}`)
      .closest("div.mantine-Card-root");
    await usuario.click(within(mensual as HTMLElement).getByText("Tabla"));
    const filas = within(within(mensual as HTMLElement).getByRole("table")).getAllByRole("row");
    expect(filas.at(-1)).toHaveTextContent("Total3S/ 11,800.00S/ 5,000.0042.4 %");
  });

  it("Contabilidad ve la cartera y las alertas de detracciones", async () => {
    servidor.use(
      ...manejadoresSesion(perfilDe("CONTABILIDAD")),
      http.get("*/api/v1/reportes/cuentas-por-cobrar", () =>
        HttpResponse.json({
          corte: "2026-11-23",
          clientes: [],
          facturas: [],
          totales: resumen.por_cobrar,
        }),
      ),
      http.get("*/api/v1/detracciones/resumen", () =>
        HttpResponse.json({
          por_estado: [{ estado: "PENDIENTE", cantidad: 13, monto: "26079.00" }],
          vencidas: 5,
          monto_vencido: "6000.00",
          autodetracciones_requeridas: 2,
          movimientos_por_estado: {},
          registradas_sin_extracto: 175,
        }),
      ),
    );
    const { usuario } = renderizarApp("/");

    expect(await screen.findByText("Cartera por antigüedad")).toBeInTheDocument();
    expect(await screen.findByText("S/ 26,079.00 en detracciones pendientes")).toBeInTheDocument();
    expect(screen.getByText("175")).toBeInTheDocument();
    expect(screen.queryByText("Resumen gerencial")).not.toBeInTheDocument();

    await usuario.click(screen.getByText("Dólares"));
    expect(await screen.findByText(/USD 300.00, vencido USD 0.00/)).toBeInTheDocument();
  });

  it("si un indicador falla, muestra el error con su código de seguimiento", async () => {
    servidor.use(
      ...manejadoresSesion(perfilDe("GERENCIA")),
      http.get("*/api/v1/reportes/resumen-gerencial", () =>
        problema(503, "BASE_DATOS_NO_DISPONIBLE", "La base de datos no responde."),
      ),
    );
    renderizarApp("/");

    expect(await screen.findByText("La base de datos no responde.")).toBeInTheDocument();
    expect(screen.getByText("Código de seguimiento: req-prueba")).toBeInTheDocument();
  });

  it("el Practicante ve solo el saludo y sus accesos", async () => {
    servidor.use(...manejadoresSesion(perfilDe("PRACTICANTE")));
    renderizarApp("/");

    expect(await screen.findByText(/, María$/)).toBeInTheDocument();
    // El rol aparece en el saludo y en el menú del usuario.
    expect(screen.getAllByText("Practicante")).toHaveLength(2);
    const accesos = screen.getByRole("region", { name: "Accesos rápidos" });
    expect(within(accesos).getAllByRole("link")).toHaveLength(1);
  });
});
