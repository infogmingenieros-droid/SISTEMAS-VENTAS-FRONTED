import { MantineProvider } from "@mantine/core";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { AtajosPeriodo, rangoDe } from "@/diseno/AtajosPeriodo";

describe("Atajos de periodo", () => {
  it("calcula cada rango a partir de hoy", () => {
    expect(rangoDe("este-mes", "2026-12-24")).toEqual({ desde: "2026-12-01", hasta: "2026-12-24" });
    expect(rangoDe("mes-anterior", "2026-03-15")).toEqual({
      desde: "2026-02-01",
      hasta: "2026-02-28",
    });
    expect(rangoDe("mes-anterior", "2026-01-10")).toEqual({
      desde: "2025-12-01",
      hasta: "2025-12-31",
    });
    expect(rangoDe("este-anio", "2026-12-24")).toEqual({
      desde: "2026-01-01",
      hasta: "2026-12-24",
    });
    expect(rangoDe("ultimos-90", "2026-12-24")).toEqual({
      desde: "2026-09-26",
      hasta: "2026-12-24",
    });
    expect(rangoDe("hoy", "2026-12-24")).toEqual({ desde: "2026-12-24", hasta: "2026-12-24" });
    expect(rangoDe("ultimos-7", "2026-12-24")).toEqual({
      desde: "2026-12-18",
      hasta: "2026-12-24",
    });
    expect(rangoDe("ultimos-30", "2026-03-01")).toEqual({
      desde: "2026-01-31",
      hasta: "2026-03-01",
    });
    expect(rangoDe("historico", "2026-12-24")).toEqual({
      desde: "2010-01-01",
      hasta: "2026-12-24",
    });
  });

  it("marca el atajo vigente y entrega el rango elegido", async () => {
    const alElegir = vi.fn();
    const esteMes = rangoDe("este-mes");
    render(
      <AtajosPeriodo
        atajos={["este-mes", "mes-anterior", "este-anio"]}
        desde={esteMes.desde}
        hasta={esteMes.hasta}
        alElegir={alElegir}
      />,
      { wrapper: ({ children }) => <MantineProvider env="test">{children}</MantineProvider> },
    );
    expect(screen.getByRole("button", { name: "Este mes" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "Este año" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    await userEvent.click(screen.getByRole("button", { name: "Este año" }));
    expect(alElegir).toHaveBeenCalledWith(rangoDe("este-anio"));
  });
});
