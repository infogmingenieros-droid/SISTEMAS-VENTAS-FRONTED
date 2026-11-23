import { screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { describe, expect, it } from "vitest";
import { perfilDe } from "@/pruebas/datos";
import { cuenta, linea } from "@/pruebas/fabricas";
import { renderizarApp } from "@/pruebas/renderizar";
import { manejadoresSesion, problema, servidor } from "@/pruebas/servidor";

describe("Catálogo de servicios", () => {
  it("el administrador agrega un entregable a una línea", async () => {
    let enviado: unknown = null;
    servidor.use(
      http.get("*/api/v1/catalogo/lineas-servicio", () => HttpResponse.json([linea()])),
      http.post("*/api/v1/catalogo/lineas-servicio/3/entregables", async ({ request }) => {
        enviado = await request.json();
        return HttpResponse.json(
          { id_tipo_entregable: 40, codigo: "DIA", nombre: "DIA", activo: true },
          { status: 201 },
        );
      }),
      ...manejadoresSesion(perfilDe("ADMINISTRADOR")),
    );
    const { usuario } = renderizarApp("/catalogo");

    expect(await screen.findByRole("heading", { name: "Gestión Ambiental" })).toBeInTheDocument();
    expect(screen.getByText("EIA semidetallado")).toBeInTheDocument();
    await usuario.click(screen.getByRole("button", { name: "Agregar entregable" }));
    await usuario.type(screen.getByLabelText(/Código/), "dia");
    await usuario.type(screen.getByLabelText(/Nombre/), "Declaración de Impacto Ambiental");
    await usuario.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: "Agregar entregable" }),
    );

    await waitFor(() =>
      expect(enviado).toEqual({ codigo: "DIA", nombre: "Declaración de Impacto Ambiental" }),
    );
  });

  it("muestra el código duplicado en su campo", async () => {
    servidor.use(
      http.get("*/api/v1/catalogo/lineas-servicio", () => HttpResponse.json([linea()])),
      http.post("*/api/v1/catalogo/lineas-servicio", () =>
        problema(409, "CODIGO_DUPLICADO", "Ya existe una línea con ese código."),
      ),
      ...manejadoresSesion(perfilDe("ADMINISTRADOR")),
    );
    const { usuario } = renderizarApp("/catalogo");

    await usuario.click(await screen.findByRole("button", { name: "Nueva línea" }));
    await usuario.type(screen.getByLabelText(/Código/), "AMBIENTAL");
    await usuario.type(screen.getByLabelText(/Nombre/), "Ambiental");
    await usuario.click(screen.getByRole("button", { name: "Crear línea" }));

    expect(await screen.findByText("Ya existe una línea con ese código.")).toBeInTheDocument();
  });

  it("sin permiso de parámetros solo consulta", async () => {
    servidor.use(
      http.get("*/api/v1/catalogo/lineas-servicio", () => HttpResponse.json([linea()])),
      ...manejadoresSesion(perfilDe("VENTAS")),
    );
    renderizarApp("/catalogo");

    expect(await screen.findByRole("heading", { name: "Gestión Ambiental" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Nueva línea" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Agregar entregable" })).not.toBeInTheDocument();
  });
});

describe("Cuentas de GM", () => {
  it("sin cuentas explica qué registrar y valida el CCI", async () => {
    let enviado: unknown = null;
    servidor.use(
      http.get("*/api/v1/cuentas-empresa", () => HttpResponse.json([])),
      http.get("*/api/v1/bancos", () =>
        HttpResponse.json([{ id_banco: 2, descripcion: "BANCO DE CREDITO DEL PERU" }]),
      ),
      http.post("*/api/v1/cuentas-empresa", async ({ request }) => {
        enviado = await request.json();
        return HttpResponse.json(cuenta(), { status: 201 });
      }),
      ...manejadoresSesion(perfilDe("CONTABILIDAD")),
    );
    const { usuario } = renderizarApp("/cuentas");

    expect(await screen.findByText("Aún no hay cuentas registradas")).toBeInTheDocument();
    await usuario.click(screen.getByRole("button", { name: "Registrar cuenta" }));
    await usuario.click(screen.getByRole("combobox", { name: /^Banco/ }));
    await usuario.click(await screen.findByRole("option", { name: "BANCO DE CREDITO DEL PERU" }));
    await usuario.type(screen.getByLabelText(/Número de cuenta/), "193-1234567-0-12");
    await usuario.type(screen.getByLabelText("CCI"), "123");
    const dialogo = screen.getByRole("dialog");
    await usuario.click(within(dialogo).getByRole("button", { name: "Registrar cuenta" }));
    expect(await screen.findByText("El CCI tiene 20 dígitos.")).toBeInTheDocument();

    await usuario.clear(screen.getByLabelText("CCI"));
    await usuario.click(within(dialogo).getByRole("button", { name: "Registrar cuenta" }));
    await waitFor(() =>
      expect(enviado).toEqual({
        id_banco: 2,
        moneda: "PEN",
        tipo_cuenta: "CORRIENTE",
        numero_cuenta: "193-1234567-0-12",
        cci: null,
        descripcion: null,
      }),
    );
  });

  it("Ventas consulta las cuentas sin poder registrarlas", async () => {
    servidor.use(
      http.get("*/api/v1/cuentas-empresa", () => HttpResponse.json([cuenta()])),
      ...manejadoresSesion(perfilDe("VENTAS")),
    );
    renderizarApp("/cuentas");

    expect(await screen.findByText("193-1234567-0-12")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Registrar cuenta" })).not.toBeInTheDocument();
  });
});
