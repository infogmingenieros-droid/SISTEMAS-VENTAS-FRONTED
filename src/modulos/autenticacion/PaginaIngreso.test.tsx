import { screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { describe, expect, it } from "vitest";
import { perfilDe } from "@/pruebas/datos";
import { renderizarApp } from "@/pruebas/renderizar";
import { manejadoresSesion, problema, servidor } from "@/pruebas/servidor";

const resumenVacio = {
  anio: 2026,
  total_facturado: "0.00",
  total_neto: "0.00",
  total_cobrado: "0.00",
  meses: [],
  por_linea_servicio: [],
  por_banco: [],
  por_cobrar: [],
  detracciones: { vencidas: 0, monto_vencido: "0.00", autodetracciones_requeridas: 0 },
};

describe("Ingreso", () => {
  it("sin sesión, una ruta privada lleva al ingreso y vuelve a ella tras ingresar", async () => {
    servidor.use(...manejadoresSesion(perfilDe("PRACTICANTE"), { conSesion: false }));
    const { usuario, enrutador } = renderizarApp("/clientes");

    expect(await screen.findByRole("heading", { name: "Sistema de Ventas" })).toBeInTheDocument();
    expect(enrutador.state.location.search).toBe("?siguiente=%2Fclientes");

    await usuario.type(screen.getByLabelText("Usuario"), "mquispe");
    await usuario.type(screen.getByLabelText("Contraseña"), "clave-correcta");
    await usuario.click(screen.getByRole("button", { name: "Ingresar" }));

    expect(await screen.findByRole("heading", { name: "Clientes" })).toBeInTheDocument();
    expect(enrutador.state.location.pathname).toBe("/clientes");
  });

  it("muestra el mensaje del backend si las credenciales son incorrectas", async () => {
    servidor.use(...manejadoresSesion(perfilDe("VENTAS"), { conSesion: false }));
    const { usuario } = renderizarApp("/ingresar");

    await usuario.type(await screen.findByLabelText("Usuario"), "mquispe");
    await usuario.type(screen.getByLabelText("Contraseña"), "equivocada");
    await usuario.click(screen.getByRole("button", { name: "Ingresar" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Usuario o contraseña incorrectos.");
    expect(screen.getByLabelText("Contraseña")).toHaveValue("");
  });

  it("valida los campos antes de llamar al backend", async () => {
    servidor.use(...manejadoresSesion(perfilDe("VENTAS"), { conSesion: false }));
    const { usuario } = renderizarApp("/ingresar");

    await usuario.click(await screen.findByRole("button", { name: "Ingresar" }));

    expect(await screen.findByText("Ingrese su usuario.")).toBeInTheDocument();
    expect(screen.getByText("Ingrese su contraseña.")).toBeInTheDocument();
  });

  it("si debe cambiar la contraseña, lo lleva directo al cambio", async () => {
    servidor.use(
      ...manejadoresSesion(perfilDe("VENTAS", { debe_cambiar_clave: true }), { conSesion: false }),
    );
    const { usuario, enrutador } = renderizarApp("/ingresar");

    await usuario.type(await screen.findByLabelText("Usuario"), "mquispe");
    await usuario.type(screen.getByLabelText("Contraseña"), "clave-correcta");
    await usuario.click(screen.getByRole("button", { name: "Ingresar" }));

    expect(
      await screen.findByText("Por seguridad debe cambiar su contraseña antes de continuar."),
    ).toBeInTheDocument();
    expect(enrutador.state.location.pathname).toBe("/cambiar-clave");
  });

  it("con la sesión vigente (cookie) entra sin pedir credenciales", async () => {
    servidor.use(
      ...manejadoresSesion(perfilDe("GERENCIA")),
      http.get("*/api/v1/reportes/resumen-gerencial", () => HttpResponse.json(resumenVacio)),
    );
    const { enrutador } = renderizarApp("/ingresar");

    await waitFor(() => expect(enrutador.state.location.pathname).toBe("/"));
    expect(await screen.findByRole("heading", { name: /, María$/ })).toBeInTheDocument();
  });

  it("si el backend no responde, ofrece reintentar en lugar de cerrar la sesión", async () => {
    servidor.use(http.post("*/api/v1/auth/refrescar", () => HttpResponse.error()));
    renderizarApp("/");

    expect(await screen.findByText("No se pudo conectar con el servidor")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reintentar" })).toBeInTheDocument();
  });

  it("informa por qué se cerró la sesión", async () => {
    servidor.use(
      http.post("*/api/v1/auth/refrescar", () => problema(401, "SESION_REVOCADA", "Revocada.")),
    );
    renderizarApp("/");

    expect(await screen.findByText(/Su sesión se cerró por seguridad/)).toBeInTheDocument();
  });

  it("un solo logotipo y ayuda sin autorregistro ni correo", async () => {
    servidor.use(...manejadoresSesion(perfilDe("VENTAS"), { conSesion: false }));
    const { usuario } = renderizarApp("/ingresar");

    expect(await screen.findByLabelText("Usuario")).toHaveAttribute(
      "placeholder",
      "Ingrese su usuario",
    );
    // Dos imágenes (color y blanca) para los temas, pero el tema solo muestra una.
    const logos = screen.getAllByRole("img", { name: "GM Ingenieros y Consultores" });
    expect(logos).toHaveLength(2);
    expect(logos.filter((l) => l.className.includes("mantine-dark-hidden"))).toHaveLength(1);
    expect(screen.queryByText(/registr/i)).not.toBeInTheDocument();

    await usuario.click(screen.getByRole("button", { name: "¿Problemas para ingresar?" }));
    const dialogo = await screen.findByRole("dialog", { name: "¿Problemas para ingresar?" });
    expect(
      within(dialogo).getByText(/las gestiona el administrador del sistema/),
    ).toBeInTheDocument();
    // Textos neutros, sin detalles técnicos de seguridad (intentos, bloqueos, minutos).
    expect(within(dialogo).queryByText(/intentos|minutos|bloque/i)).not.toBeInTheDocument();
    const entendido = within(dialogo).getByRole("button", { name: "Entendido" });
    expect(entendido).toHaveAttribute("data-variant", "light"); // verde corporativo suave
    await usuario.click(entendido);
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("avisa si Bloq Mayús está activado al escribir la contraseña", async () => {
    servidor.use(...manejadoresSesion(perfilDe("VENTAS"), { conSesion: false }));
    const { usuario } = renderizarApp("/ingresar");

    await usuario.type(await screen.findByLabelText("Contraseña"), "{CapsLock}a");

    expect(await screen.findByText("Bloq Mayús está activado.")).toBeInTheDocument();
  });
});
