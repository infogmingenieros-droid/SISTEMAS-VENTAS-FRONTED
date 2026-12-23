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
    await usuario.type(screen.getByLabelText(/Nombre/), "Declaración de Impacto Ambiental");
    expect(screen.getByText("DECLARACION_DE_IMPACTO_AMBIENT")).toBeInTheDocument();
    await usuario.click(screen.getByRole("button", { name: "Ajustar código" }));
    await usuario.clear(screen.getByLabelText("Código"));
    await usuario.type(screen.getByLabelText("Código"), "dia");
    await usuario.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: "Agregar entregable" }),
    );

    await waitFor(() =>
      expect(enviado).toEqual({ codigo: "DIA", nombre: "Declaración de Impacto Ambiental" }),
    );
  });

  it("genera el código desde el nombre y muestra el duplicado en su campo", async () => {
    let enviado: unknown = null;
    servidor.use(
      http.get("*/api/v1/catalogo/lineas-servicio", () => HttpResponse.json([linea()])),
      http.post("*/api/v1/catalogo/lineas-servicio", async ({ request }) => {
        enviado = await request.json();
        return problema(409, "CODIGO_DUPLICADO", "Ya existe una línea con ese código.");
      }),
      ...manejadoresSesion(perfilDe("ADMINISTRADOR")),
    );
    const { usuario } = renderizarApp("/catalogo");

    await usuario.click(await screen.findByRole("button", { name: "Nueva línea" }));
    await usuario.type(screen.getByLabelText(/Nombre/), "Gestión ambiental");
    await usuario.click(screen.getByRole("button", { name: "Crear línea" }));

    expect(await screen.findByText("Ya existe una línea con ese código.")).toBeInTheDocument();
    expect(enviado).toEqual({
      codigo: "GESTION_AMBIENTAL",
      nombre: "Gestión ambiental",
      descripcion: null,
    });
    expect(screen.getByLabelText("Código")).toHaveValue("GESTION_AMBIENTAL");
  });

  it("separa las líneas activas de las inactivas y edita con el código a la vista", async () => {
    servidor.use(
      http.get("*/api/v1/catalogo/lineas-servicio", () =>
        HttpResponse.json([
          linea(),
          linea({ id_linea_servicio: 9, codigo: "VIAL", nombre: "Ingeniería vial", activo: false }),
        ]),
      ),
      ...manejadoresSesion(perfilDe("ADMINISTRADOR")),
    );
    const { usuario } = renderizarApp("/catalogo");

    expect(await screen.findByRole("radio", { name: "Activas (1)" })).toBeChecked();
    expect(screen.queryByRole("heading", { name: "Ingeniería vial" })).not.toBeInTheDocument();
    await usuario.click(screen.getByRole("radio", { name: "Inactivas (1)" }));
    expect(await screen.findByRole("heading", { name: "Ingeniería vial" })).toBeInTheDocument();

    await usuario.click(screen.getByRole("button", { name: "Editar línea Ingeniería vial" }));
    const dialogo = await screen.findByRole("dialog");
    expect(within(dialogo).getByText("VIAL")).toBeInTheDocument();
    expect(within(dialogo).queryByLabelText("Código")).not.toBeInTheDocument();
    expect(within(dialogo).getByRole("switch", { name: "Línea activa" })).not.toBeChecked();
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
    expect(screen.getByText("3/20")).toBeInTheDocument();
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

  it("separa activas e inactivas, formatea el CCI y edita solo lo editable", async () => {
    let enviado: unknown = null;
    servidor.use(
      http.get("*/api/v1/cuentas-empresa", () =>
        HttpResponse.json([
          cuenta({ cci: "01110800010004002382", descripcion: "Recaudación" }),
          cuenta({
            id_cuenta_empresa: 8,
            banco: "BANCO DE LA NACION",
            tipo_cuenta: "DETRACCIONES",
            numero_cuenta: "00-000-123456",
            cci: null,
            activa: false,
          }),
        ]),
      ),
      http.patch("*/api/v1/cuentas-empresa/:id", async ({ request }) => {
        enviado = await request.json();
        return HttpResponse.json(cuenta());
      }),
      ...manejadoresSesion(perfilDe("CONTABILIDAD")),
    );
    const { usuario } = renderizarApp("/cuentas");

    expect(await screen.findByText("011-108-000100040023-82")).toBeInTheDocument();
    expect(screen.getByText("Alias / Uso")).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Activas (1)" })).toBeChecked();
    expect(
      screen.getByRole("button", { name: "Copiar CCI 01110800010004002382" }),
    ).toBeInTheDocument();
    await usuario.click(screen.getByRole("radio", { name: "Inactivas (1)" }));
    expect(await screen.findByText("Detracciones (SPOT)")).toBeInTheDocument();
    await usuario.click(screen.getByRole("radio", { name: "Activas (1)" }));

    await usuario.click(
      await screen.findByRole("button", { name: "Editar cuenta 193-1234567-0-12" }),
    );
    const dialogo = await screen.findByRole("dialog");
    expect(
      within(dialogo).getByRole("group", { name: "Datos que no se modifican" }),
    ).toHaveTextContent("193-1234567-0-12");
    expect(within(dialogo).queryByLabelText(/Número de cuenta/)).not.toBeInTheDocument();
    await usuario.type(within(dialogo).getByLabelText("Alias / Uso"), " BCP");
    await usuario.click(within(dialogo).getByRole("button", { name: "Guardar cambios" }));
    await waitFor(() => expect(enviado).toEqual({ descripcion: "Recaudación BCP" }));
  });
});
