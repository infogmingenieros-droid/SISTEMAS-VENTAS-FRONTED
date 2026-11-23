import { screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { describe, expect, it } from "vitest";
import { perfilDe } from "@/pruebas/datos";
import { cliente, contrato, pagina, proyecto } from "@/pruebas/fabricas";
import { renderizarApp } from "@/pruebas/renderizar";
import { manejadoresSesion, servidor } from "@/pruebas/servidor";

const LINEAS = [
  {
    id_linea_servicio: 1,
    codigo: "PAC",
    nombre: "Plan de Afectaciones y Compensaciones",
    descripcion: null,
    activo: true,
    entregables: [],
  },
  {
    id_linea_servicio: 3,
    codigo: "AMBIENTAL",
    nombre: "Gestión Ambiental",
    descripcion: null,
    activo: true,
    entregables: [],
  },
];

describe("Edición de proyectos", () => {
  it("registra un proyecto con su cliente y su línea", async () => {
    let enviado: unknown = null;
    servidor.use(
      http.get("*/api/v1/proyectos", () => HttpResponse.json(pagina([]))),
      http.get("*/api/v1/catalogo/lineas-servicio", () => HttpResponse.json(LINEAS)),
      http.get("*/api/v1/clientes", () => HttpResponse.json(pagina([cliente()]))),
      http.post("*/api/v1/proyectos", async ({ request }) => {
        enviado = await request.json();
        return HttpResponse.json(proyecto({ id_proyecto: 77 }), { status: 201 });
      }),
      http.get("*/api/v1/proyectos/77", () => HttpResponse.json(proyecto({ id_proyecto: 77 }))),
      ...manejadoresSesion(perfilDe("VENTAS")),
    );
    const { usuario, enrutador } = renderizarApp("/proyectos");

    await usuario.click(await screen.findByRole("button", { name: "Nuevo proyecto" }));
    const dialogo = await screen.findByRole("dialog");
    await usuario.type(
      within(dialogo).getByRole("textbox", { name: /^Nombre del proyecto/ }),
      "EIA de la Variante Puno–Juliaca",
    );
    await usuario.click(within(dialogo).getByRole("combobox", { name: /^Línea de servicio/ }));
    await usuario.click(await screen.findByRole("option", { name: "Gestión Ambiental" }));
    await usuario.click(within(dialogo).getByRole("combobox", { name: /^Cliente/ }));
    await usuario.click(await screen.findByRole("option", { name: /Consorcio Vial Andino/ }));
    await usuario.click(within(dialogo).getByRole("button", { name: "Registrar proyecto" }));

    await waitFor(() => expect(enrutador.state.location.pathname).toBe("/proyectos/77"));
    expect(enviado).toEqual({
      nombre: "EIA de la Variante Puno–Juliaca",
      id_linea_servicio: 3,
      ubicaciones: [],
      clientes: [15],
    });
  });

  it("edita el proyecto, asocia y quita clientes", async () => {
    const cambios: unknown[] = [];
    const asociados: unknown[] = [];
    let quitado = false;
    const dosClientes = proyecto({
      clientes: [
        {
          id_contratante: 15,
          nombre_empresa: "Consorcio Vial Andino S.A.C.",
          nro_documento: "20555841095",
        },
        { id_contratante: 16, nombre_empresa: "Provías Nacional", nro_documento: "20503503639" },
      ],
    });
    servidor.use(
      http.get("*/api/v1/proyectos/8", () => HttpResponse.json(dosClientes)),
      http.get("*/api/v1/catalogo/lineas-servicio", () => HttpResponse.json(LINEAS)),
      http.get("*/api/v1/clientes", () =>
        HttpResponse.json(
          pagina([cliente({ id_contratante: 20, nombre_empresa: "Municipalidad de Lima" })]),
        ),
      ),
      http.patch("*/api/v1/proyectos/8", async ({ request }) => {
        cambios.push(await request.json());
        return HttpResponse.json(dosClientes);
      }),
      http.post("*/api/v1/proyectos/8/clientes", async ({ request }) => {
        asociados.push(await request.json());
        return HttpResponse.json(dosClientes);
      }),
      http.delete("*/api/v1/proyectos/8/clientes/16", () => {
        quitado = true;
        return HttpResponse.json(dosClientes);
      }),
      ...manejadoresSesion(perfilDe("VENTAS")),
    );
    const { usuario } = renderizarApp("/proyectos/8");

    await usuario.click(await screen.findByRole("button", { name: "Editar" }));
    let dialogo = await screen.findByRole("dialog");
    const nombre = within(dialogo).getByRole("textbox", { name: /^Nombre del proyecto/ });
    await usuario.clear(nombre);
    await usuario.type(nombre, "PAC Interoceánico Sur, tramo 2");
    await usuario.click(within(dialogo).getByRole("button", { name: "Guardar cambios" }));
    await waitFor(() => expect(cambios).toEqual([{ nombre: "PAC Interoceánico Sur, tramo 2" }]));

    await usuario.click(await screen.findByRole("button", { name: "Asociar cliente" }));
    dialogo = await screen.findByRole("dialog");
    await usuario.click(within(dialogo).getByRole("combobox", { name: /^Cliente/ }));
    await usuario.click(await screen.findByRole("option", { name: /Municipalidad de Lima/ }));
    await usuario.click(within(dialogo).getByRole("button", { name: "Asociar" }));
    await waitFor(() => expect(asociados).toEqual([{ id_contratante: 20 }]));

    await usuario.click(await screen.findByRole("button", { name: "Quitar a Provías Nacional" }));
    await usuario.click(await screen.findByRole("button", { name: "Quitar" }));
    await waitFor(() => expect(quitado).toBe(true));
  });

  it("edita un contrato enviando solo lo que cambió y corrige un documento", async () => {
    const cambios: unknown[] = [];
    const documentos: unknown[] = [];
    const conDocumento = proyecto({
      contratos: [
        contrato({
          documentos: [
            {
              id_documento: 5,
              tipo_documento: "CONSTANCIA",
              numero_documento: "C-1",
              fecha_documento: null,
              hipervinculo: null,
              observacion: null,
              activo: true,
            },
          ],
        }),
      ],
    });
    servidor.use(
      http.get("*/api/v1/proyectos/8", () => HttpResponse.json(conDocumento)),
      http.patch("*/api/v1/contratos/30", async ({ request }) => {
        cambios.push(await request.json());
        return HttpResponse.json(contrato());
      }),
      http.patch("*/api/v1/contratos/30/documentos/5", async ({ request }) => {
        documentos.push(await request.json());
        return HttpResponse.json({});
      }),
      ...manejadoresSesion(perfilDe("VENTAS")),
    );
    const { usuario } = renderizarApp("/proyectos/8");

    const tarjeta = (await screen.findByText("CONTRATO N° 012-2026-MTC")).closest(
      "div.mantine-Card-root",
    ) as HTMLElement;
    await usuario.click(within(tarjeta).getByRole("button", { name: "Editar" }));
    let dialogo = await screen.findByRole("dialog");
    const importe = within(dialogo).getByRole("textbox", { name: /^Importe total/ });
    await usuario.clear(importe);
    await usuario.type(importe, "125000");
    await usuario.click(within(dialogo).getByRole("checkbox", { name: /Contrato vigente/ }));
    await usuario.click(within(dialogo).getByRole("button", { name: "Guardar cambios" }));
    await waitFor(() => expect(cambios).toEqual([{ importe_total: "125000.00", activo: false }]));

    await usuario.click(await screen.findByRole("button", { name: "Editar documento" }));
    dialogo = await screen.findByRole("dialog");
    await usuario.type(
      within(dialogo).getByRole("textbox", { name: /^Observación/ }),
      "Conformidad final",
    );
    await usuario.click(within(dialogo).getByRole("button", { name: "Guardar cambios" }));
    await waitFor(() => expect(documentos).toEqual([{ observacion: "Conformidad final" }]));
  });
});

describe("Edición de clientes", () => {
  it("corrige datos, desactiva el cliente y gestiona sus direcciones", async () => {
    const cambios: unknown[] = [];
    const direcciones: unknown[] = [];
    servidor.use(
      http.get("*/api/v1/clientes/15", () => HttpResponse.json(cliente())),
      http.patch("*/api/v1/clientes/15", async ({ request }) => {
        cambios.push(await request.json());
        return HttpResponse.json(cliente());
      }),
      http.post("*/api/v1/clientes/15/direcciones", async ({ request }) => {
        direcciones.push(await request.json());
        return HttpResponse.json({}, { status: 201 });
      }),
      http.patch("*/api/v1/clientes/15/direcciones/2", async ({ request }) => {
        direcciones.push(await request.json());
        return HttpResponse.json({});
      }),
      ...manejadoresSesion(perfilDe("VENTAS")),
    );
    const { usuario } = renderizarApp("/clientes/15");

    await usuario.click(await screen.findByRole("button", { name: "Editar" }));
    let dialogo = await screen.findByRole("dialog");
    const razon = within(dialogo).getByRole("textbox", { name: /^Razón social/ });
    await usuario.clear(razon);
    await usuario.type(razon, "Consorcio Vial Andino S.A.");
    await usuario.click(within(dialogo).getByRole("button", { name: "Guardar cambios" }));
    await waitFor(() =>
      expect(cambios).toEqual([{ nombre_empresa: "Consorcio Vial Andino S.A." }]),
    );

    await usuario.click(await screen.findByRole("button", { name: "Desactivar" }));
    await usuario.click(
      within(await screen.findByRole("dialog")).getByRole("button", { name: "Desactivar" }),
    );
    await waitFor(() => expect(cambios).toContainEqual({ activo: false }));

    await usuario.click(screen.getByRole("button", { name: "Agregar dirección" }));
    dialogo = await screen.findByRole("dialog");
    await usuario.type(
      within(dialogo).getByRole("textbox", { name: /^Dirección/ }),
      "Calle Los Pinos 120, Arequipa",
    );
    await usuario.click(within(dialogo).getByRole("checkbox", { name: /dirección principal/ }));
    await usuario.click(within(dialogo).getByRole("button", { name: "Agregar dirección" }));
    await waitFor(() =>
      expect(direcciones).toEqual([
        { direccion: "Calle Los Pinos 120, Arequipa", es_principal: true },
      ]),
    );

    await usuario.click(screen.getByRole("button", { name: "Acciones de Jr. Puno 455, Cusco" }));
    await usuario.click(await screen.findByRole("menuitem", { name: "Desactivar" }));
    await waitFor(() => expect(direcciones).toContainEqual({ activa: false }));
  });
});
