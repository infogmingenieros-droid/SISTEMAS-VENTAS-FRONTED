import { screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { describe, expect, it } from "vitest";
import { codigoDeRol } from "@/modulos/administracion/Roles";
import { perfilDe } from "@/pruebas/datos";
import { usuario as fabricaUsuario } from "@/pruebas/fabricas";
import { renderizarApp } from "@/pruebas/renderizar";
import { manejadoresSesion, problema, servidor } from "@/pruebas/servidor";

const ROLES = [
  {
    codigo: "ADMINISTRADOR",
    nombre: "Administrador",
    descripcion: "Todo",
    es_sistema: true,
    permisos: [],
  },
  {
    codigo: "VENTAS",
    nombre: "Ventas",
    descripcion: "Maestros",
    es_sistema: true,
    permisos: ["clientes:leer"],
  },
  {
    codigo: "PRACTICANTE",
    nombre: "Practicante",
    descripcion: "Lectura",
    es_sistema: true,
    permisos: [],
  },
];
const PERMISOS = [
  {
    codigo: "clientes:leer",
    modulo: "clientes",
    descripcion: "Consultar clientes",
    es_lectura_operativa: true,
  },
  {
    codigo: "proyectos:leer",
    modulo: "proyectos",
    descripcion: "Consultar proyectos",
    es_lectura_operativa: true,
  },
  {
    codigo: "clientes:escribir",
    modulo: "clientes",
    descripcion: "Registrar clientes",
    es_lectura_operativa: false,
  },
];
const catalogos = () => [
  http.get("*/api/v1/roles", () => HttpResponse.json(ROLES)),
  http.get("*/api/v1/permisos", () => HttpResponse.json(PERMISOS)),
];

function capturar(
  metodo: "post" | "put" | "patch",
  ruta: string,
  respuesta: () => Response,
  destino: unknown[],
) {
  return http[metodo](ruta, async ({ request }) => {
    destino.push(await request.json());
    return respuesta();
  });
}

describe("Tasas, series y feriados", () => {
  it("registra una tasa nueva y muestra la vigencia anterior cerrada", async () => {
    const enviados: unknown[] = [];
    servidor.use(
      http.get("*/api/v1/tasas", () =>
        HttpResponse.json([
          {
            id_tasa: 1,
            tributo: "DETRACCION",
            codigo: "022",
            descripcion: "Otros servicios",
            porcentaje: "10.00",
            vigente_desde: "2015-01-01",
            vigente_hasta: "2018-03-31",
            base_legal: null,
          },
          {
            id_tasa: 2,
            tributo: "DETRACCION",
            codigo: "022",
            descripcion: "Otros servicios",
            porcentaje: "12.00",
            vigente_desde: "2018-04-01",
            vigente_hasta: null,
            base_legal: "R.S. 071-2018/SUNAT",
          },
        ]),
      ),
      capturar("post", "*/api/v1/tasas", () => HttpResponse.json({}, { status: 201 }), enviados),
      ...manejadoresSesion(perfilDe("ADMINISTRADOR")),
    );
    const { usuario } = renderizarApp("/administracion/parametros?vista=tasas");

    expect(await screen.findByText("01/01/2015 al 31/03/2018")).toBeInTheDocument();
    expect(screen.getByText("Desde 01/04/2018")).toBeInTheDocument();
    await usuario.click(screen.getByRole("button", { name: "Nueva tasa" }));
    const dialogo = await screen.findByRole("dialog");
    await usuario.type(within(dialogo).getByRole("textbox", { name: /^Código/ }), "037");
    await usuario.type(
      within(dialogo).getByRole("textbox", { name: /^Descripción/ }),
      "Demás servicios gravados",
    );
    await usuario.type(within(dialogo).getByRole("textbox", { name: /^Porcentaje/ }), "12");
    await usuario.click(within(dialogo).getByRole("button", { name: "Registrar tasa" }));

    await waitFor(() => expect(enviados).toHaveLength(1));
    expect(enviados[0]).toMatchObject({
      tributo: "DETRACCION",
      codigo: "037",
      porcentaje: "12.00",
      base_legal: null,
    });
  });

  it("activa o desactiva una serie y registra una nueva", async () => {
    const cambios: unknown[] = [];
    const nuevas: unknown[] = [];
    servidor.use(
      http.get("*/api/v1/series", () =>
        HttpResponse.json([
          {
            id_serie: 1,
            codigo_sunat: "01",
            tipo_comprobante: "FACTURA",
            serie: "E001",
            ultimo_correlativo: 324,
            activa: true,
            siguiente_correlativo: 325,
          },
        ]),
      ),
      capturar("patch", "*/api/v1/series/1", () => HttpResponse.json({}), cambios),
      capturar(
        "post",
        "*/api/v1/series",
        () => problema(409, "SERIE_DUPLICADA", "La serie ya existe."),
        nuevas,
      ),
      ...manejadoresSesion(perfilDe("ADMINISTRADOR")),
    );
    const { usuario } = renderizarApp("/administracion/parametros?vista=series");

    expect(await screen.findByText("E001-325")).toBeInTheDocument();
    expect(screen.getByText("Factura")).toBeInTheDocument();
    expect(screen.queryByText("FACTURA")).not.toBeInTheDocument();
    // Desactivar una serie pide confirmación (afecta la emisión).
    await usuario.click(screen.getByRole("switch", { name: "Serie E001 de factura activa" }));
    await usuario.click(
      within(await screen.findByRole("dialog")).getByRole("button", { name: "Desactivar" }),
    );
    await waitFor(() => expect(cambios).toEqual([{ activa: false }]));

    await usuario.click(screen.getByRole("button", { name: "Nueva serie" }));
    const dialogo = await screen.findByRole("dialog");
    await usuario.type(within(dialogo).getByRole("textbox", { name: /^Serie/ }), "e001");
    await usuario.click(within(dialogo).getByRole("button", { name: "Registrar serie" }));
    expect(await within(dialogo).findByText("La serie ya existe.")).toBeInTheDocument();
    expect(nuevas).toEqual([{ codigo_sunat: "01", serie: "E001" }]);
  });
});

describe("Código de un rol nuevo", () => {
  it("se forma desde el nombre, sin tildes ni signos", () => {
    expect(codigoDeRol("Jefe de proyecto")).toBe("JEFE_DE_PROYECTO");
    expect(codigoDeRol("  Asistente  contable ")).toBe("ASISTENTE_CONTABLE");
    expect(codigoDeRol("Área técnica (Piura)")).toBe("AREA_TECNICA_PIURA");
    expect(codigoDeRol("2do. supervisor")).toBe("DO_SUPERVISOR");
  });
});

describe("Roles y usuario", () => {
  it("edita los permisos de un rol y crea un rol nuevo", async () => {
    const permisos: unknown[] = [];
    const nuevos: unknown[] = [];
    servidor.use(
      ...catalogos(),
      capturar(
        "put",
        "*/api/v1/roles/VENTAS/permisos",
        () => HttpResponse.json(ROLES[1]),
        permisos,
      ),
      capturar(
        "post",
        "*/api/v1/roles",
        () => HttpResponse.json(ROLES[1], { status: 201 }),
        nuevos,
      ),
      ...manejadoresSesion(perfilDe("ADMINISTRADOR")),
    );
    const { usuario } = renderizarApp("/administracion/usuarios?vista=roles");

    await usuario.click(
      await screen.findByRole("button", { name: "Editar los permisos de Ventas" }),
    );
    let dialogo = await screen.findByRole("dialog");
    await usuario.click(within(dialogo).getByRole("checkbox", { name: /Consultar proyectos/ }));
    await usuario.click(within(dialogo).getByRole("button", { name: "Guardar permisos" }));
    await waitFor(() =>
      expect(permisos).toEqual([{ permisos: ["clientes:leer", "proyectos:leer"] }]),
    );

    await usuario.click(screen.getByRole("button", { name: "Nuevo rol" }));
    dialogo = await screen.findByRole("dialog");
    // El código interno se forma desde el nombre: la persona no lo escribe ni lo ve.
    expect(within(dialogo).queryByRole("textbox", { name: /^Código/ })).not.toBeInTheDocument();
    await usuario.type(
      within(dialogo).getByRole("textbox", { name: /^Nombre del rol/ }),
      "Jefe de proyecto",
    );
    await usuario.type(
      within(dialogo).getByRole("textbox", { name: /^Descripción/ }),
      "Consulta sus proyectos",
    );
    await usuario.click(within(dialogo).getByRole("button", { name: "Crear rol" }));
    await waitFor(() => expect(nuevos).toHaveLength(1));
    expect(nuevos[0]).toMatchObject({
      codigo: "JEFE_DE_PROYECTO",
      nombre: "Jefe de proyecto",
      permisos: [],
    });
  });

  it("corrige datos, roles y permisos del usuario y cierra sus sesiones", async () => {
    const datos: unknown[] = [];
    const roles: unknown[] = [];
    const permisos: unknown[] = [];
    let sesionesCerradas = false;
    servidor.use(
      ...catalogos(),
      http.get("*/api/v1/usuarios/21", () => HttpResponse.json(fabricaUsuario())),
      capturar("patch", "*/api/v1/usuarios/21", () => HttpResponse.json(fabricaUsuario()), datos),
      capturar(
        "put",
        "*/api/v1/usuarios/21/roles",
        () => HttpResponse.json(fabricaUsuario()),
        roles,
      ),
      capturar(
        "put",
        "*/api/v1/usuarios/21/permisos",
        () => HttpResponse.json(fabricaUsuario()),
        permisos,
      ),
      http.post("*/api/v1/usuarios/21/cerrar-sesiones", () => {
        sesionesCerradas = true;
        return HttpResponse.json({ sesiones_cerradas: 2 });
      }),
      ...manejadoresSesion(perfilDe("ADMINISTRADOR")),
    );
    const { usuario } = renderizarApp("/administracion/usuarios/21");

    expect(await screen.findByRole("heading", { name: "Juan Pérez Soto" })).toBeInTheDocument();
    await usuario.click(await screen.findByRole("checkbox", { name: /^Practicante/ }));
    await usuario.click(screen.getByRole("button", { name: "Guardar roles" }));
    await waitFor(() => expect(roles).toEqual([{ roles: ["VENTAS", "PRACTICANTE"] }]));

    await usuario.click(await screen.findByRole("checkbox", { name: /Consultar proyectos/ }));
    await usuario.click(screen.getByRole("button", { name: "Guardar permisos" }));
    await waitFor(() => expect(permisos).toEqual([{ permisos: ["proyectos:leer"] }]));

    await usuario.click(screen.getByRole("button", { name: "Editar" }));
    const dialogo = await screen.findByRole("dialog");
    const correo = within(dialogo).getByRole("textbox", { name: /^Correo/ });
    await usuario.clear(correo);
    await usuario.type(correo, "juan.perez@gm.test");
    await usuario.click(within(dialogo).getByRole("button", { name: "Guardar cambios" }));
    await waitFor(() => expect(datos).toEqual([{ correo: "juan.perez@gm.test" }]));

    await usuario.click(screen.getByRole("button", { name: "Cerrar sesiones" }));
    await usuario.click(
      within(await screen.findByRole("dialog")).getByRole("button", { name: "Cerrar sesiones" }),
    );
    await waitFor(() => expect(sesionesCerradas).toBe(true));
  });
});
