import { Button, Group } from "@mantine/core";
import dayjs from "dayjs";
import { hoyEnLima } from "@/utilidades/formato";

export type Atajo =
  | "hoy"
  | "ultimos-7"
  | "ultimos-30"
  | "este-mes"
  | "mes-anterior"
  | "este-anio"
  | "ultimos-90"
  | "historico";

const ETIQUETAS: Record<Atajo, string> = {
  hoy: "Hoy",
  "ultimos-7": "Últimos 7 días",
  "ultimos-30": "Últimos 30 días",
  "este-mes": "Este mes",
  "mes-anterior": "Mes anterior",
  "este-anio": "Este año",
  "ultimos-90": "Últimos 90 días",
  historico: "Todo el histórico",
};

/** Inicio del histórico migrado (antes de la primera factura registrada). */
const INICIO_HISTORICO = "2010-01-01";

/** Rango de fechas (AAAA-MM-DD) de un atajo; el histórico va desde el inicio de los registros. */
export function rangoDe(atajo: Atajo, hoy = hoyEnLima()): { desde: string; hasta: string } {
  const dia = dayjs(hoy);
  switch (atajo) {
    case "hoy":
      return { desde: hoy, hasta: hoy };
    case "ultimos-7":
      return { desde: dia.subtract(6, "day").format("YYYY-MM-DD"), hasta: hoy };
    case "ultimos-30":
      return { desde: dia.subtract(29, "day").format("YYYY-MM-DD"), hasta: hoy };
    case "este-mes":
      return { desde: dia.startOf("month").format("YYYY-MM-DD"), hasta: hoy };
    case "mes-anterior": {
      const anterior = dia.subtract(1, "month");
      return {
        desde: anterior.startOf("month").format("YYYY-MM-DD"),
        hasta: anterior.endOf("month").format("YYYY-MM-DD"),
      };
    }
    case "este-anio":
      return { desde: dia.startOf("year").format("YYYY-MM-DD"), hasta: hoy };
    case "ultimos-90":
      return { desde: dia.subtract(89, "day").format("YYYY-MM-DD"), hasta: hoy };
    case "historico":
      return { desde: INICIO_HISTORICO, hasta: hoy };
  }
}

/**
 * Atajos de periodo junto a los campos Desde/Hasta: fijan ambas fechas de un clic. El atajo
 * que coincide con las fechas actuales se marca como elegido (`aria-pressed`).
 */
export function AtajosPeriodo({
  atajos,
  desde,
  hasta,
  alElegir,
}: {
  atajos: readonly Atajo[];
  desde: string;
  hasta: string;
  alElegir: (rango: { desde: string; hasta: string }) => void;
}) {
  return (
    <Group gap={4} wrap="wrap">
      {atajos.map((atajo) => {
        const rango = rangoDe(atajo);
        const elegido = rango.desde === desde && rango.hasta === hasta;
        return (
          <Button
            key={atajo}
            size="compact-sm"
            radius="xl"
            variant={elegido ? "light" : "subtle"}
            color={elegido ? undefined : "gray"}
            aria-pressed={elegido}
            onClick={() => alElegir(rango)}
          >
            {ETIQUETAS[atajo]}
          </Button>
        );
      })}
    </Group>
  );
}
