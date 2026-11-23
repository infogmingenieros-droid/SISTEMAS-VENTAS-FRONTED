import { screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { describe, expect, it } from "vitest";
import { perfilDe } from "@/pruebas/datos";
import { contrato, pagina, proyecto } from "@/pruebas/fabricas";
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
    expect(within(tabla).getByText("PAC")).toBeInTheDocument();
    expect(within(tabla).getByText("Consorcio Vial Andino S.A.C.")).toBeInTheDocument();
  });

  it("muestra el contrato con su adenda, el monto vigente y el enlace al documento", async () => {
    servidor.use(
      http.get("*/api/v1/proyectos/8", () => HttpResponse.json(conContratos)),
      ...manejadoresSesion(perfilDe("VENTAS")),
    );
    renderizarApp("/proyectos/8");

    expect(await screen.findByText("CONTRATO N° 012-2026-MTC")).toBeInTheDocument();
    expect(screen.getByText("S/ 120,000.00")).toBeInTheDocument();
    expect(screen.getByText("S/ 100,000.00")).toBeInTheDocument();
    expect(screen.getByText("-S/ 20,000.00")).toBeInTheDocument();
    expect(screen.getByText("Cusco".toUpperCase())).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Abrir Contrato u orden de servicio firmada" }),
    ).toHaveAttribute("href", "https://drive.google.com/contrato");
  });

  it("registra una adenda con el principal y la variación negativa", async () => {
    let enviado: unknown = null;
    servidor.use(
      http.get("*/api/v1/proyectos/8", () => HttpResponse.json(conContratos)),
      http.post("*/api/v1/proyectos/8/contratos", async ({ request }) => {
        enviado = await request.json();
        return HttpResponse.json(adenda, { status: 201 });
      }),
      ...manejadoresSesion(perfilDe("VENTAS")),
    );
    const { usuario } = renderizarApp("/proyectos/8");

    await usuario.click(await screen.findByRole("button", { name: "Adenda" }));
    expect(
      await screen.findByText(/Adenda del contrato CONTRATO N° 012-2026-MTC/),
    ).toBeInTheDocument();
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
    await usuario.type(screen.getByLabelText("Consorcio"), "Consorcio GM-Andes");
    await usuario.click(screen.getByRole("button", { name: "Registrar" }));

    expect(await screen.findByText(/Indique el consorcio y el porcentaje/)).toBeInTheDocument();
    expect(enviado).toBe(false);
  });

  it("agrega un documento con su enlace y valida que sea https", async () => {
    let enviado: unknown = null;
    servidor.use(
      http.get("*/api/v1/proyectos/8", () => HttpResponse.json(conContratos)),
      http.post("*/api/v1/contratos/30/documentos", async ({ request }) => {
        enviado = await request.json();
        return HttpResponse.json({ id_documento: 9 }, { status: 201 });
      }),
      ...manejadoresSesion(perfilDe("VENTAS")),
    );
    const { usuario } = renderizarApp("/proyectos/8");

    await usuario.click(await screen.findByRole("button", { name: "Documento" }));
    await usuario.type(screen.getByLabelText("Enlace al documento"), "http://inseguro");
    await usuario.click(screen.getByRole("button", { name: "Agregar documento" }));
    expect(await screen.findByText(/debe empezar con https/)).toBeInTheDocument();

    await usuario.clear(screen.getByLabelText("Enlace al documento"));
    await usuario.type(
      screen.getByLabelText("Enlace al documento"),
      "https://drive.google.com/acta",
    );
    await usuario.click(screen.getByRole("button", { name: "Agregar documento" }));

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

  it("sin permiso de escritura no muestra acciones", async () => {
    servidor.use(
      http.get("*/api/v1/proyectos/8", () => HttpResponse.json(conContratos)),
      ...manejadoresSesion(perfilDe("CONTABILIDAD")),
    );
    renderizarApp("/proyectos/8");

    expect(await screen.findByText("CONTRATO N° 012-2026-MTC")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Registrar contrato" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Adenda" })).not.toBeInTheDocument();
  });
});
