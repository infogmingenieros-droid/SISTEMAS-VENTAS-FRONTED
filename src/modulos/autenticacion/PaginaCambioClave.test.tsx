import { screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { describe, expect, it } from "vitest";
import { perfilDe } from "@/pruebas/datos";
import { renderizarApp } from "@/pruebas/renderizar";
import { manejadoresSesion, problema, servidor } from "@/pruebas/servidor";

describe("Cambio de contraseña", () => {
  it("valida la política antes de enviar", async () => {
    servidor.use(...manejadoresSesion(perfilDe("VENTAS", { debe_cambiar_clave: true })));
    const { usuario } = renderizarApp("/");

    await usuario.type(await screen.findByLabelText("Contraseña actual"), "anterior-123");
    await usuario.type(screen.getByLabelText("Nueva contraseña"), "mquispe-2026!");
    await usuario.type(screen.getByLabelText("Repita la nueva contraseña"), "otra-cosa");
    await usuario.click(screen.getByRole("button", { name: "Guardar nueva contraseña" }));

    expect(await screen.findByText("No debe contener su usuario.")).toBeInTheDocument();
    expect(screen.getByText("Las contraseñas no coinciden.")).toBeInTheDocument();
  });

  it("cambia la contraseña y entra al sistema", async () => {
    let debeCambiar = true;
    // MSW usa la primera respuesta que coincide: las específicas van antes que las genéricas.
    servidor.use(
      http.get("*/api/v1/auth/yo", () =>
        HttpResponse.json(perfilDe("PRACTICANTE", { debe_cambiar_clave: debeCambiar })),
      ),
      http.post("*/api/v1/auth/cambiar-clave", () => {
        debeCambiar = false;
        return new HttpResponse(null, { status: 204 });
      }),
      ...manejadoresSesion(perfilDe("PRACTICANTE")),
    );
    const { usuario, enrutador } = renderizarApp("/");

    await usuario.type(await screen.findByLabelText("Contraseña actual"), "temporal-123");
    await usuario.type(screen.getByLabelText("Nueva contraseña"), "una frase larga y segura");
    await usuario.type(
      screen.getByLabelText("Repita la nueva contraseña"),
      "una frase larga y segura",
    );
    await usuario.click(screen.getByRole("button", { name: "Guardar nueva contraseña" }));

    expect(await screen.findByText("Contraseña actualizada")).toBeInTheDocument();
    expect(enrutador.state.location.pathname).toBe("/");
  });

  it("marca la contraseña actual si el backend la rechaza", async () => {
    servidor.use(
      ...manejadoresSesion(perfilDe("PRACTICANTE")),
      http.post("*/api/v1/auth/cambiar-clave", () =>
        problema(422, "CLAVE_ACTUAL_INCORRECTA", "La contraseña actual no es correcta."),
      ),
    );
    const { usuario } = renderizarApp("/cambiar-clave");

    await usuario.type(await screen.findByLabelText("Contraseña actual"), "equivocada");
    await usuario.type(screen.getByLabelText("Nueva contraseña"), "una frase larga y segura");
    await usuario.type(
      screen.getByLabelText("Repita la nueva contraseña"),
      "una frase larga y segura",
    );
    await usuario.click(screen.getByRole("button", { name: "Guardar nueva contraseña" }));

    expect(await screen.findByText("La contraseña actual no es correcta.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Volver al inicio" })).toBeInTheDocument();
  });
});
