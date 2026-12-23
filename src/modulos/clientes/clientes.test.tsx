import { screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { describe, expect, it } from "vitest";
import { perfilDe } from "@/pruebas/datos";
import { cliente, pagina } from "@/pruebas/fabricas";
import { renderizarApp } from "@/pruebas/renderizar";
import { manejadoresSesion, problema, servidor } from "@/pruebas/servidor";

describe("Clientes", () => {
  it("lista y busca clientes guardando el filtro en la dirección", async () => {
    const busquedas: (string | null)[] = [];
    servidor.use(
      http.get("*/api/v1/clientes", ({ request }) => {
        busquedas.push(new URL(request.url).searchParams.get("texto"));
        return HttpResponse.json(pagina([cliente()], 41));
      }),
      ...manejadoresSesion(perfilDe("VENTAS")),
    );
    const { usuario, enrutador } = renderizarApp("/clientes");

    const tabla = await screen.findByRole("table", { name: "Clientes" });
    expect(await within(tabla).findByText("Consorcio Vial Andino S.A.C.")).toBeInTheDocument();
    expect(screen.getByText("1–20 de 41")).toBeInTheDocument();

    await usuario.type(screen.getByLabelText("Buscar clientes"), "vial");
    await waitFor(() => expect(enrutador.state.location.search).toBe("?texto=vial"));
    await waitFor(() => expect(busquedas).toContain("vial"));
  });

  it("valida el RUC antes de registrar y abre la ficha del cliente nuevo", async () => {
    let enviado: unknown = null;
    servidor.use(
      http.post("*/api/v1/clientes", async ({ request }) => {
        enviado = await request.json();
        return HttpResponse.json(cliente({ id_contratante: 99, nombre_empresa: "Minera Andina" }), {
          status: 201,
        });
      }),
      http.get("*/api/v1/clientes/99", () =>
        HttpResponse.json(cliente({ id_contratante: 99, nombre_empresa: "Minera Andina" })),
      ),
      http.get("*/api/v1/clientes", () => HttpResponse.json(pagina([]))),
      ...manejadoresSesion(perfilDe("VENTAS")),
    );
    const { usuario, enrutador } = renderizarApp("/clientes");

    await usuario.click(await screen.findByRole("button", { name: "Nuevo cliente" }));
    await usuario.type(screen.getByLabelText(/Razón social/), "Minera Andina");
    await usuario.type(screen.getByLabelText(/Número/), "20555841096");
    await usuario.click(screen.getByRole("button", { name: "Registrar cliente" }));
    expect(await screen.findByText(/RUC no válido/)).toBeInTheDocument();
    expect(enviado).toBeNull();

    await usuario.clear(screen.getByLabelText(/Número/));
    await usuario.type(screen.getByLabelText(/Número/), "20555841095");
    await usuario.type(screen.getByLabelText(/Dirección fiscal/), "Av. Javier Prado 123, Lima");
    await usuario.click(screen.getByRole("button", { name: "Registrar cliente" }));

    await waitFor(() => expect(enrutador.state.location.pathname).toBe("/clientes/99"));
    expect(enviado).toEqual({
      nombre_empresa: "Minera Andina",
      tipo_documento: "6",
      nro_documento: "20555841095",
      direccion: "Av. Javier Prado 123, Lima",
    });
  });

  it("muestra el aviso del backend si el cliente ya existe", async () => {
    servidor.use(
      http.post("*/api/v1/clientes", () =>
        problema(409, "CLIENTE_DUPLICADO", "Ya existe un cliente con ese documento."),
      ),
      http.get("*/api/v1/clientes", () => HttpResponse.json(pagina([]))),
      ...manejadoresSesion(perfilDe("VENTAS")),
    );
    const { usuario } = renderizarApp("/clientes");

    await usuario.click(await screen.findByRole("button", { name: "Nuevo cliente" }));
    await usuario.type(screen.getByLabelText(/Razón social/), "Duplicado");
    await usuario.type(screen.getByLabelText(/Número/), "20555841095");
    expect(screen.getByText("11/11")).toBeInTheDocument();
    await usuario.click(screen.getByRole("button", { name: "Registrar cliente" }));
    expect(
      await screen.findByText("Ingrese la dirección fiscal: es obligatoria para un RUC."),
    ).toBeInTheDocument();

    await usuario.type(screen.getByLabelText(/Dirección fiscal/), "Av. Arequipa 1200, Lima");
    await usuario.click(screen.getByRole("button", { name: "Registrar cliente" }));

    expect(await screen.findByText("Ya existe un cliente con ese documento.")).toBeInTheDocument();
  });

  it("la ficha pluraliza, vuelve al listado y advierte al cambiar el RUC", async () => {
    servidor.use(
      http.get("*/api/v1/clientes/15", () =>
        HttpResponse.json(cliente({ total_proyectos: 1, total_comprobantes: 3 })),
      ),
      http.get("*/api/v1/clientes", () => HttpResponse.json(pagina([cliente()]))),
      ...manejadoresSesion(perfilDe("VENTAS")),
    );
    const { usuario, enrutador } = renderizarApp("/clientes/15");

    expect(await screen.findByText("1 proyecto")).toBeInTheDocument();
    expect(screen.getByText("3 comprobantes")).toBeInTheDocument();
    const migas = screen.getByRole("navigation", { name: "Ruta de navegación" });
    expect(within(migas).getByText("Consorcio Vial Andino S.A.C.")).toBeInTheDocument();

    await usuario.click(screen.getByRole("button", { name: "Editar" }));
    const numero = await screen.findByLabelText(/Número/);
    await usuario.clear(numero);
    await usuario.type(numero, "20100070970");
    expect(await screen.findByText("Cliente con comprobantes")).toBeInTheDocument();
    await usuario.click(screen.getByRole("button", { name: "Cancelar" }));

    await usuario.click(screen.getByRole("button", { name: "Volver" }));
    await waitFor(() => expect(enrutador.state.location.pathname).toBe("/clientes"));
  });

  it("en la ficha cambia la dirección principal", async () => {
    let cambios: unknown = null;
    servidor.use(
      http.get("*/api/v1/clientes/15", () => HttpResponse.json(cliente())),
      http.patch("*/api/v1/clientes/15/direcciones/2", async ({ request }) => {
        cambios = await request.json();
        return HttpResponse.json({
          id_direccion: 2,
          direccion: "Jr. Puno 455, Cusco",
          es_principal: true,
          activa: true,
        });
      }),
      ...manejadoresSesion(perfilDe("VENTAS")),
    );
    const { usuario } = renderizarApp("/clientes/15");

    expect(
      await screen.findByRole("heading", { name: "Consorcio Vial Andino S.A.C." }),
    ).toBeInTheDocument();
    expect(screen.getByText("Principal")).toBeInTheDocument();
    await usuario.click(
      screen.getByRole("button", { name: "Marcar como principal Jr. Puno 455, Cusco" }),
    );

    await waitFor(() => expect(cambios).toEqual({ es_principal: true }));
    expect(await screen.findByText("La dirección se actualizó.")).toBeInTheDocument();
  });

  it("sin permiso de escritura solo consulta", async () => {
    servidor.use(
      http.get("*/api/v1/clientes/15", () => HttpResponse.json(cliente({ activo: false }))),
      ...manejadoresSesion(perfilDe("PRACTICANTE")),
    );
    renderizarApp("/clientes/15");

    expect(await screen.findByText("Inactivo")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Editar" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Agregar dirección" })).not.toBeInTheDocument();
  });

  it("un cliente inexistente muestra la página no encontrada", async () => {
    servidor.use(
      http.get("*/api/v1/clientes/404", () => problema(404, "NO_ENCONTRADO")),
      ...manejadoresSesion(perfilDe("VENTAS")),
    );
    renderizarApp("/clientes/404");

    expect(await screen.findByText("Página no encontrada")).toBeInTheDocument();
  });
});
