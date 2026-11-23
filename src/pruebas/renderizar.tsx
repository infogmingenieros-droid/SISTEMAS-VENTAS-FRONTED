import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { crearClienteConsultas } from "@/app/consultas";
import { Proveedores } from "@/app/Proveedores";
import { rutas } from "@/app/rutas";

/** Monta la aplicación completa (rutas, sesión, tema) en una ruta inicial. */
export function renderizarApp(ruta = "/") {
  const clienteConsultas = crearClienteConsultas();
  clienteConsultas.setDefaultOptions({ queries: { retry: false } });
  const enrutador = createMemoryRouter(rutas, { initialEntries: [ruta] });
  const usuario = userEvent.setup();
  const resultado = render(
    <Proveedores clienteConsultas={clienteConsultas} entorno="test">
      <RouterProvider router={enrutador} />
    </Proveedores>,
  );
  return { ...resultado, enrutador, usuario, clienteConsultas };
}
