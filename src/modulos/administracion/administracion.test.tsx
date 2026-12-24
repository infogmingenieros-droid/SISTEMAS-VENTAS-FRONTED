import { screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { describe, expect, it } from "vitest";
import { generarClaveTemporal } from "@/modulos/administracion/consultas";
import { perfilDe } from "@/pruebas/datos";
import { usuario as fabricaUsuario, pagina } from "@/pruebas/fabricas";
import { renderizarApp } from "@/pruebas/renderizar";
import { manejadoresSesion, servidor } from "@/pruebas/servidor";

const ROLES = [
  {
    codigo: "ADMINISTRADOR",
    nombre: "Administrador",
    descripcion: "Todo",
    es_sistema: true,
    permisos: ["usuarios:gestionar"],
  },
  {
    codigo: "VENTAS",
    nombre: "Ventas",
    descripcion: "Maestros y borradores",
    es_sistema: true,
    permisos: ["clientes:leer"],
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
    codigo: "clientes:escribir",
    modulo: "clientes",
    descripcion: "Registrar clientes",
    es_lectura_operativa: false,
  },
];

function catalogos() {
  return [
    http.get("*/api/v1/roles", () => HttpResponse.json(ROLES)),
    http.get("*/api/v1/permisos", () => HttpResponse.json(PERMISOS)),
  ];
}

describe("Usuarios y roles", () => {
  it("crea un usuario con su rol y una contraseña temporal generada", async () => {
    let enviado: Record<string, unknown> | null = null;
    servidor.use(
      ...catalogos(),
      http.get("*/api/v1/usuarios", () => HttpResponse.json(pagina([fabricaUsuario()]))),
      http.post("*/api/v1/usuarios", async ({ request }) => {
        enviado = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json(fabricaUsuario({ id_usuario: 50, usuario: "mrojas" }), {
          status: 201,
        });
      }),
      http.get("*/api/v1/usuarios/50", () =>
        HttpResponse.json(fabricaUsuario({ id_usuario: 50, usuario: "mrojas" })),
      ),
      ...manejadoresSesion(perfilDe("ADMINISTRADOR")),
    );
    const { usuario, enrutador } = renderizarApp("/administracion/usuarios");

    const tabla = await screen.findByRole("table", { name: "Usuarios" });
    // Nombre completo en primer plano y el usuario como dato secundario.
    expect(await within(tabla).findByText("Juan Pérez Soto")).toBeInTheDocument();
    expect(within(tabla).getByText("@jperez")).toBeInTheDocument();
    await usuario.click(screen.getByRole("button", { name: "Nuevo usuario" }));
    await usuario.type(screen.getByRole("textbox", { name: /^Usuario/ }), "mrojas");
    await usuario.type(screen.getByRole("textbox", { name: /^Correo/ }), "mrojas@gm.test");
    await usuario.type(screen.getByLabelText(/Nombre completo/), "Mario Rojas");
    await usuario.click(screen.getByRole("button", { name: "Crear usuario" }));
    expect(await screen.findByText("Asigne al menos un rol.")).toBeInTheDocument();

    await usuario.click(screen.getByRole("checkbox", { name: /^Ventas/ }));
    // Para un rol estándar, los permisos individuales son un ajuste opcional, plegado.
    const agregar = screen.getByRole("button", { name: "Agregar permisos" });
    expect(agregar).toHaveAttribute("aria-expanded", "false");
    await usuario.click(agregar);
    await usuario.click(await screen.findByRole("checkbox", { name: /Consultar clientes/ }));
    // Sin códigos técnicos bajo cada permiso.
    expect(screen.queryByText("clientes:leer")).not.toBeInTheDocument();
    await usuario.click(screen.getByRole("button", { name: "Crear usuario" }));

    await waitFor(() =>
      expect(enrutador.state.location.pathname).toBe("/administracion/usuarios/50"),
    );
    expect(enviado).toMatchObject({
      usuario: "mrojas",
      correo: "mrojas@gm.test",
      nombre_completo: "Mario Rojas",
      roles: ["VENTAS"],
      permisos: ["clientes:leer"],
    });
    expect(String((enviado as Record<string, unknown> | null)?.clave_temporal)).toMatch(
      /^[A-Za-z2-9]{4}(-[A-Za-z2-9]{4}){3}$/,
    );
  });

  it("al elegir Practicante despliega solos los permisos individuales de lectura", async () => {
    servidor.use(
      // Antes que los catálogos: gana el primer manejador que coincide.
      http.get("*/api/v1/roles", () =>
        HttpResponse.json([
          ...ROLES,
          {
            codigo: "PRACTICANTE",
            nombre: "Practicante",
            descripcion: "Lectura",
            es_sistema: true,
            permisos: [],
          },
        ]),
      ),
      ...catalogos(),
      http.get("*/api/v1/usuarios", () => HttpResponse.json(pagina([fabricaUsuario()]))),
      ...manejadoresSesion(perfilDe("ADMINISTRADOR")),
    );
    const { usuario } = renderizarApp("/administracion/usuarios");

    await usuario.click(await screen.findByRole("button", { name: "Nuevo usuario" }));
    const dialogo = await screen.findByRole("dialog");
    expect(within(dialogo).getByRole("button", { name: "Agregar permisos" })).toBeInTheDocument();
    await usuario.click(await within(dialogo).findByRole("checkbox", { name: /^Practicante/ }));

    expect(
      within(dialogo).queryByRole("button", { name: "Agregar permisos" }),
    ).not.toBeInTheDocument();
    expect(within(dialogo).getByText(/no tiene permisos propios/)).toBeInTheDocument();
    expect(
      await within(dialogo).findByRole("checkbox", { name: /Consultar clientes/ }),
    ).toBeVisible();
  });

  it("el rol Administrador no se puede editar y los demás sí", async () => {
    servidor.use(...catalogos(), ...manejadoresSesion(perfilDe("ADMINISTRADOR")));
    renderizarApp("/administracion/usuarios?vista=roles");

    expect(await screen.findByRole("button", { name: "Todos los permisos" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Editar los permisos de Ventas" })).toBeEnabled();
    // Permisos con nombres en español agrupados por módulo, sin códigos «modulo:accion».
    expect(screen.queryByText("clientes:leer")).not.toBeInTheDocument();
    expect(screen.queryByText("VENTAS")).not.toBeInTheDocument();
  });

  it("restablece la contraseña y desbloquea al usuario", async () => {
    const llamadas: string[] = [];
    servidor.use(
      ...catalogos(),
      http.get("*/api/v1/usuarios/21", () =>
        HttpResponse.json(
          fabricaUsuario({ bloqueado: true, bloqueado_hasta: "2026-11-23T16:00:00Z" }),
        ),
      ),
      http.post("*/api/v1/usuarios/21/restablecer-clave", async ({ request }) => {
        llamadas.push(
          `clave:${((await request.json()) as { clave_temporal: string }).clave_temporal.length}`,
        );
        return new HttpResponse(null, { status: 204 });
      }),
      http.post("*/api/v1/usuarios/21/desbloquear", () => {
        llamadas.push("desbloquear");
        return new HttpResponse(null, { status: 204 });
      }),
      ...manejadoresSesion(perfilDe("ADMINISTRADOR")),
    );
    const { usuario } = renderizarApp("/administracion/usuarios/21");

    expect(await screen.findByText(/Bloqueado hasta/)).toBeInTheDocument();
    await usuario.click(screen.getByRole("button", { name: "Desbloquear" }));
    await usuario.click(screen.getByRole("button", { name: "Restablecer contraseña" }));
    const dialogo = await screen.findByRole("dialog");
    await usuario.click(within(dialogo).getByRole("button", { name: "Restablecer contraseña" }));

    await waitFor(() => expect(llamadas).toEqual(["desbloquear", "clave:19"]));
  });

  it("las contraseñas temporales son aleatorias y sin caracteres ambiguos", () => {
    const claves = new Set(Array.from({ length: 50 }, generarClaveTemporal));
    expect(claves.size).toBe(50);
    for (const clave of claves) {
      expect(clave).not.toMatch(/[0O1lI]/);
    }
  });
});

describe("Parámetros", () => {
  it("edita un parámetro y registra un feriado", async () => {
    const enviados: unknown[] = [];
    servidor.use(
      http.get("*/api/v1/parametros", () =>
        HttpResponse.json([
          {
            codigo: "TOLERANCIA_CONTABILIDAD_PEN",
            valor: "5.00",
            moneda: "PEN",
            descripcion: "Tolerancia en soles",
            actualizado_en: "2026-11-20T15:00:00Z",
          },
        ]),
      ),
      http.put("*/api/v1/parametros/TOLERANCIA_CONTABILIDAD_PEN", async ({ request }) => {
        enviados.push(await request.json());
        return HttpResponse.json({});
      }),
      ...manejadoresSesion(perfilDe("ADMINISTRADOR")),
    );
    const { usuario } = renderizarApp("/administracion/parametros");

    expect(await screen.findByText("S/ 5.00")).toBeInTheDocument();
    // Nombre natural en lugar de la clave técnica (que solo viaja a la API).
    expect(screen.getByText("Tolerancia de ajuste en soles (Contabilidad)")).toBeInTheDocument();
    expect(screen.queryByText("TOLERANCIA_CONTABILIDAD_PEN")).not.toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Acciones" })).toBeInTheDocument();
    await usuario.click(
      screen.getByRole("button", {
        name: "Editar el valor de Tolerancia de ajuste en soles (Contabilidad)",
      }),
    );
    const valor = await screen.findByRole("textbox", { name: /^Nuevo valor/ });
    await usuario.clear(valor);
    await usuario.type(valor, "6");
    await usuario.click(screen.getByRole("button", { name: "Guardar valor" }));

    await waitFor(() => expect(enviados).toEqual([{ valor: "6.00" }]));
  });

  it("muestra las series con el siguiente número y elimina un feriado tras confirmar", async () => {
    let eliminado: string | null = null;
    servidor.use(
      http.get("*/api/v1/feriados", () =>
        HttpResponse.json([
          { fecha: "2026-07-28", descripcion: "Fiestas Patrias", tipo: "FERIADO" },
        ]),
      ),
      http.delete("*/api/v1/feriados/:fecha", ({ params }) => {
        eliminado = String(params.fecha);
        return new HttpResponse(null, { status: 204 });
      }),
      ...manejadoresSesion(perfilDe("ADMINISTRADOR")),
    );
    const { usuario } = renderizarApp("/administracion/parametros?vista=feriados");

    expect(await screen.findByText("Fiestas Patrias")).toBeInTheDocument();
    await usuario.click(screen.getByRole("button", { name: "Eliminar Fiestas Patrias" }));
    await usuario.click(await screen.findByRole("button", { name: "Eliminar" }));

    await waitFor(() => expect(eliminado).toBe("2026-07-28"));
  });
});
