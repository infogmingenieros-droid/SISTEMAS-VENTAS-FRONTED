import { useState } from "react";
import { createBrowserRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { crearClienteConsultas } from "@/app/consultas";
import { Proveedores } from "@/app/Proveedores";
import { rutas } from "@/app/rutas";

const enrutador = createBrowserRouter(rutas);

export function App() {
  const [clienteConsultas] = useState(crearClienteConsultas);
  return (
    <Proveedores clienteConsultas={clienteConsultas}>
      <RouterProvider router={enrutador} />
    </Proveedores>
  );
}
