import { screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { describe, expect, it } from "vitest";
import { perfilDe } from "@/pruebas/datos";
import { pagina } from "@/pruebas/fabricas";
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
    expect(consultas[0]).toContain("limite=50");

    await usuario.type(screen.getByRole("textbox", { name: "ID de usuario" }), "7a");
    await waitFor(() => expect(consultas.at(-1)).toContain("id_usuario=7"));

    await usuario.click(screen.getByRole("button", { name: "Ver evento 501" }));
    const dialogo = await screen.findByRole("dialog");
    expect(within(dialogo).getByText("mquispe (ID 7)")).toBeInTheDocument();
    expect(within(dialogo).getByText("abc123")).toBeInTheDocument();
    const cambios = within(dialogo).getByRole("table", { name: "Cambios del evento" });
    expect(within(cambios).getByText("Consorcio Vial Andino S.A.C.")).toBeInTheDocument();
    expect(within(cambios).getByText("Consorcio Vial Andino S.A.")).toBeInTheDocument();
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
    expect(await within(tabla).findByText("Inicio sesion fallido")).toBeInTheDocument();
    expect(within(tabla).getByText("Sistema")).toBeInTheDocument();
    await usuario.click(screen.getByRole("button", { name: "Ver evento 502" }));
    const dialogo = await screen.findByRole("dialog");
    expect(
      within(dialogo).getByText("El evento no registra cambios de datos."),
    ).toBeInTheDocument();
  });
});
