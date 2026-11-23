import { MantineProvider } from "@mantine/core";
import { render, screen } from "@testing-library/react";
import { createMemoryRouter, type RouteObject } from "react-router";
import { RouterProvider } from "react-router/dom";
import { describe, expect, it, vi } from "vitest";
import { ErrorDeRuta } from "@/modulos/sistema/ErrorDeRuta";

function montar(ruta: Pick<RouteObject, "Component" | "loader">) {
  const enrutador = createMemoryRouter([{ path: "/", ErrorBoundary: ErrorDeRuta, ...ruta }]);
  render(
    <MantineProvider env="test">
      <RouterProvider router={enrutador} />
    </MantineProvider>,
  );
}

function VistaQueFalla(): never {
  throw new Error("falló la vista");
}

function VistaVacia() {
  return null;
}

describe("ErrorDeRuta", () => {
  it("ofrece recargar ante un error inesperado de la vista", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    montar({ Component: VistaQueFalla });

    expect(await screen.findByText("No se pudo mostrar esta vista")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Recargar" })).toBeInTheDocument();
  });

  it("muestra la página no encontrada ante un 404 de la ruta", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    montar({
      loader: () => {
        throw new Response("No encontrado", { status: 404 });
      },
      Component: VistaVacia,
    });

    expect(await screen.findByText("Página no encontrada")).toBeInTheDocument();
  });
});
