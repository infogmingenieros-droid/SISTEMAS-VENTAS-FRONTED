import { screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";
import { perfilDe } from "@/pruebas/datos";
import { renderizarApp } from "@/pruebas/renderizar";
import { manejadoresSesion, problema, servidor } from "@/pruebas/servidor";

const cartera = { corte: "2026-11-23", clientes: [], facturas: [], totales: [] };

async function opcionesDelMenu() {
  const menu = await screen.findByRole("navigation", { name: "Menú principal" });
  return within(menu)
    .getAllByRole("link")
    .map((enlace) => enlace.textContent);
}

describe("Marco de la aplicación", () => {
  it("el Practicante solo ve las opciones que se le concedieron", async () => {
    servidor.use(...manejadoresSesion(perfilDe("PRACTICANTE")));
    renderizarApp("/");

    expect(await opcionesDelMenu()).toEqual(["Inicio", "Clientes", "Catálogo de servicios"]);
  });

  it("Contabilidad ve facturación, detracciones y cobranzas, pero no la administración", async () => {
    servidor.use(
      ...manejadoresSesion(perfilDe("CONTABILIDAD")),
      http.get("*/api/v1/reportes/cuentas-por-cobrar", () => HttpResponse.json(cartera)),
      http.get("*/api/v1/detracciones/resumen", () => problema(503, "BASE_DATOS_NO_DISPONIBLE")),
    );
    renderizarApp("/");

    const opciones = await opcionesDelMenu();
    expect(opciones).toContain("Extracto del BN");
    expect(opciones).toContain("Conciliación bancaria");
    expect(opciones).not.toContain("Usuarios y roles");
    expect(opciones).not.toContain("Resumen gerencial");
  });

  it("una opción sin permiso no se abre aunque se escriba la dirección", async () => {
    servidor.use(...manejadoresSesion(perfilDe("VENTAS")));
    renderizarApp("/auditoria");

    expect(await screen.findByText("No tiene acceso a esta opción")).toBeInTheDocument();
  });

  it("una dirección desconocida muestra la página no encontrada", async () => {
    servidor.use(...manejadoresSesion(perfilDe("PRACTICANTE")));
    renderizarApp("/no-existe");

    expect(await screen.findByText("Página no encontrada")).toBeInTheDocument();
  });

  it("cerrar sesión vuelve al ingreso con el aviso", async () => {
    servidor.use(...manejadoresSesion(perfilDe("PRACTICANTE")));
    const { usuario, enrutador } = renderizarApp("/");

    await usuario.click(await screen.findByRole("button", { name: /Menú de María/ }));
    await usuario.click(await screen.findByRole("menuitem", { name: "Cerrar sesión" }));

    expect(await screen.findByText("Cerró su sesión correctamente.")).toBeInTheDocument();
    expect(enrutador.state.location.pathname).toBe("/ingresar");
  });

  it("«Volver» está en toda vista salvo Inicio y, sin historial, lleva al Inicio", async () => {
    servidor.use(...manejadoresSesion(perfilDe("PRACTICANTE")));
    const { usuario, enrutador } = renderizarApp("/no-existe");

    expect(await screen.findByText("Página no encontrada")).toBeInTheDocument();
    const encabezado = screen.getByRole("banner");
    await usuario.click(within(encabezado).getByRole("button", { name: "Volver" }));

    await waitFor(() => expect(enrutador.state.location.pathname).toBe("/"));
    await waitFor(() =>
      expect(
        within(screen.getByRole("banner")).queryByRole("button", { name: "Volver" }),
      ).not.toBeInTheDocument(),
    );
  });

  it("colapsa el menú lateral y recuerda la preferencia", async () => {
    servidor.use(...manejadoresSesion(perfilDe("PRACTICANTE")));
    const { usuario } = renderizarApp("/");

    await usuario.click(await screen.findByRole("button", { name: "Ocultar menú" }));

    await waitFor(() =>
      expect(window.localStorage.getItem("gm-ventas:menu-colapsado")).toBe("true"),
    );
  });

  describe("en escritorio", () => {
    afterEach(() => vi.unstubAllGlobals());

    it("el riel colapsado se despliega al pasar el puntero y se puede fijar", async () => {
      const original = window.matchMedia;
      vi.stubGlobal("matchMedia", (consulta: string) => ({
        ...original(consulta),
        matches: consulta.includes("min-width"),
      }));
      window.localStorage.setItem("gm-ventas:menu-colapsado", "true");
      servidor.use(...manejadoresSesion(perfilDe("PRACTICANTE")));
      const { usuario } = renderizarApp("/");

      const menu = await screen.findByRole("navigation", { name: "Menú principal" });
      expect(
        await within(menu).findByRole("button", { name: "Expandir menú" }),
      ).toBeInTheDocument();
      await usuario.hover(menu);
      const fijar = await within(menu).findByRole("button", { name: "Fijar menú" });
      await usuario.click(fijar);
      await waitFor(() =>
        expect(window.localStorage.getItem("gm-ventas:menu-colapsado")).toBe("false"),
      );
      expect(await within(menu).findByRole("button", { name: "Ocultar menú" })).toBeInTheDocument();
    });
  });
});
