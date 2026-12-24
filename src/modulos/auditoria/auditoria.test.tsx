import { screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { describe, expect, it } from "vitest";
import { perfilDe } from "@/pruebas/datos";
import { usuario as fabricaUsuario, pagina } from "@/pruebas/fabricas";
import { renderizarApp } from "@/pruebas/renderizar";
import { manejadoresSesion, servidor } from "@/pruebas/servidor";

const EVENTO = {
  id_evento: 501,
  ocurrido_en: "2026-11-23T15:00:00Z",
  id_usuario: 7,
  usuario: "mquispe",
  accion: "ACTUALIZAR",
  entidad: "cliente",
  id_entidad: "15",
  antes: { nombre_empresa: "Consorcio Vial Andino S.A.C." },
  despues: { nombre_empresa: "Consorcio Vial Andino S.A." },
  request_id: "abc123",
  ip: "10.0.0.5",
  agente_usuario: "Edge",
};

describe("Auditoría", () => {
  it("filtra eventos y muestra los cambios antes y después", async () => {
    const consultas: string[] = [];
    servidor.use(
      http.get("*/api/v1/auditoria", ({ request }) => {
        consultas.push(new URL(request.url).search);
        return HttpResponse.json(pagina([EVENTO]));
      }),
      ...manejadoresSesion(perfilDe("GERENCIA")),
    );
    const { usuario } = renderizarApp("/auditoria?entidad=cliente");

    expect(await screen.findByText("Cliente 15")).toBeInTheDocument();
    expect(consultas[0]).toContain("entidad=cliente");
    expect(consultas[0]).toContain("limite=20");

    // Gerencia no administra usuarios: elige entre los autores de los eventos cargados.
    await usuario.click(screen.getByRole("combobox", { name: "Usuario" }));
    await usuario.click(await screen.findByRole("option", { name: "@mquispe" }));
    await waitFor(() => expect(consultas.at(-1)).toContain("id_usuario=7"));

    await usuario.click(screen.getByRole("button", { name: "Ver evento 501" }));
    const dialogo = await screen.findByRole("dialog");
    expect(within(dialogo).getByText("@mquispe")).toBeInTheDocument();
    expect(within(dialogo).getByText("Actualización")).toBeInTheDocument();
    expect(within(dialogo).getByText("abc123")).toBeInTheDocument();
    const cambios = within(dialogo).getByRole("table", { name: "Cambios del evento" });
    expect(within(cambios).getByText("Consorcio Vial Andino S.A.C.")).toBeInTheDocument();
    expect(within(cambios).getByText("Consorcio Vial Andino S.A.")).toBeInTheDocument();
    // Los nombres de los campos se muestran legibles, sin guiones bajos.
    expect(within(cambios).getByText("Nombre empresa")).toBeInTheDocument();
  });

  it("muestra el nombre completo del autor y filtra días completos en hora de Lima", async () => {
    const consultas: URLSearchParams[] = [];
    servidor.use(
      http.get("*/api/v1/auditoria", ({ request }) => {
        consultas.push(new URL(request.url).searchParams);
        return HttpResponse.json(
          pagina([
            EVENTO,
            { ...EVENTO, id_evento: 503, id_usuario: null, usuario: "sistema:migracion_042" },
          ]),
        );
      }),
      http.get("*/api/v1/usuarios", () =>
        HttpResponse.json(
          pagina([
            fabricaUsuario({ id_usuario: 7, usuario: "mquispe", nombre_completo: "María Quispe" }),
          ]),
        ),
      ),
      ...manejadoresSesion(perfilDe("ADMINISTRADOR")),
    );
    const { usuario } = renderizarApp("/auditoria?desde=2026-12-01&hasta=2026-12-24");

    const tabla = await screen.findByRole("table", { name: "Eventos de auditoría" });
    expect(await within(tabla).findByText("María Quispe")).toBeInTheDocument();
    expect(within(tabla).getByText("@mquispe")).toBeInTheDocument();
    expect(within(tabla).getByText("Migración 042")).toBeInTheDocument();
    expect(within(tabla).getByRole("columnheader", { name: "Detalle" })).toBeInTheDocument();
    // «Hasta» incluye todo el día: se envía el inicio del día siguiente (exclusivo).
    expect(consultas[0]?.get("desde")).toBe("2026-12-01T00:00:00-05:00");
    expect(consultas[0]?.get("hasta")).toBe("2026-12-25T00:00:00-05:00");

    await usuario.click(screen.getByRole("combobox", { name: "Usuario" }));
    expect(
      await screen.findByRole("option", { name: "María Quispe (@mquispe)" }),
    ).toBeInTheDocument();

    await usuario.click(screen.getByRole("button", { name: "Hoy" }));
    await waitFor(() => expect(consultas.at(-1)?.get("desde")).toMatch(/T00:00:00-05:00$/));
  });

  it("identifica los eventos del sistema sin cambios de datos", async () => {
    servidor.use(
      http.get("*/api/v1/auditoria", () =>
        HttpResponse.json(
          pagina([
            {
              ...EVENTO,
              id_evento: 502,
              id_usuario: null,
              usuario: null,
              accion: "INICIO_SESION_FALLIDO",
              entidad: "usuario",
              id_entidad: null,
              antes: null,
              despues: null,
              ip: null,
            },
          ]),
        ),
      ),
      ...manejadoresSesion(perfilDe("ADMINISTRADOR")),
    );
    const { usuario } = renderizarApp("/auditoria");

    const tabla = await screen.findByRole("table", { name: "Eventos de auditoría" });
    expect(await within(tabla).findByText("Inicio de sesión fallido")).toBeInTheDocument();
    expect(within(tabla).getByText("Sistema")).toBeInTheDocument();
    await usuario.click(screen.getByRole("button", { name: "Ver evento 502" }));
    const dialogo = await screen.findByRole("dialog");
    expect(
      within(dialogo).getByText("El evento no registra cambios de datos."),
    ).toBeInTheDocument();
  });
});
