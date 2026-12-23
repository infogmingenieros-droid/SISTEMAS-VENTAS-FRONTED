import {
  ActionIcon,
  Divider,
  Indicator,
  Popover,
  Stack,
  Text,
  Tooltip,
  UnstyledButton,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import {
  IconAlertTriangle,
  IconBell,
  IconChevronRight,
  IconCircleCheck,
  IconCoins,
  IconFileAlert,
} from "@tabler/icons-react";
import { queryOptions, useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { api, resultado } from "@/api/cliente";
import clases from "@/diseno/MarcoAplicacion.module.css";
import { consultasInicio } from "@/modulos/inicio/consultas";
import { usePermisos } from "@/sesion/permisos";
import { comparar } from "@/utilidades/decimal";
import { formatearEntero, formatearMoneda } from "@/utilidades/formato";

interface Alerta {
  clave: string;
  titulo: string;
  detalle: string;
  ruta: string;
  /** Registros afectados: los urgentes suman al contador de la campana. */
  cantidad: number;
  urgente: boolean;
  icono: typeof IconAlertTriangle;
}

interface GrupoAlertas {
  titulo: string;
  alertas: Alerta[];
}

function plural(cantidad: number, singular: string, varios: string) {
  return `${formatearEntero(cantidad)} ${cantidad === 1 ? singular : varios}`;
}

const MINUTOS_VIGENCIA = 5 * 60_000;

/** Depósitos vigentes que aún no se aplican a ninguna factura (solo interesa el total). */
const depositosSinAplicar = () =>
  queryOptions({
    queryKey: ["cobranzas", "depositos", "alertas", "sin-aplicar"],
    queryFn: ({ signal }) =>
      resultado(
        api.GET("/api/v1/cobranzas/depositos", {
          params: { query: { aplicacion: "SIN_APLICAR", estado: "VIGENTE", limite: 1 } },
          signal,
        }),
      ),
  });

/**
 * Alertas rápidas de la barra superior, con los mismos datos de los tableros: detracciones
 * (vencidas, autodetracciones, constancias sin extracto) y cobranzas (facturas con deuda vencida
 * y depósitos sin aplicar). Cada grupo aparece solo si el rol puede ver su información.
 */
export function BotonAlertas() {
  const { tiene } = usePermisos();
  const navegar = useNavigate();
  const [abierto, { toggle, close }] = useDisclosure(false);
  const veDetracciones = tiene("detracciones:leer");
  const veCartera = tiene("reportes:leer");
  const veDepositos = tiene("cobranzas:leer");
  const detracciones = useQuery({
    ...consultasInicio.detracciones(),
    enabled: veDetracciones,
    staleTime: MINUTOS_VIGENCIA,
  });
  const cartera = useQuery({
    ...consultasInicio.cartera(),
    enabled: veCartera,
    staleTime: MINUTOS_VIGENCIA,
  });
  const depositos = useQuery({
    ...depositosSinAplicar(),
    enabled: veDepositos,
    staleTime: MINUTOS_VIGENCIA,
  });
  if (!veDetracciones && !veCartera && !veDepositos) {
    return null;
  }

  const grupos: GrupoAlertas[] = [];
  const d = detracciones.data;
  if (d) {
    const alertas: Alerta[] = [];
    if (d.vencidas > 0) {
      alertas.push({
        clave: "vencidas",
        cantidad: d.vencidas,
        titulo: plural(d.vencidas, "detracción vencida", "detracciones vencidas"),
        detalle: `Por depositar: ${formatearMoneda(d.monto_vencido, "PEN")}`,
        ruta: "/detracciones",
        urgente: true,
        icono: IconAlertTriangle,
      });
    }
    if (d.autodetracciones_requeridas > 0) {
      alertas.push({
        clave: "autodetracciones",
        cantidad: d.autodetracciones_requeridas,
        titulo: plural(
          d.autodetracciones_requeridas,
          "autodetracción por depositar",
          "autodetracciones por depositar",
        ),
        detalle: "El cliente pagó el total y GM debe depositar la detracción.",
        ruta: "/detracciones",
        urgente: true,
        icono: IconAlertTriangle,
      });
    }
    if (d.registradas_sin_extracto > 0) {
      alertas.push({
        clave: "extracto",
        cantidad: d.registradas_sin_extracto,
        titulo: plural(
          d.registradas_sin_extracto,
          "constancia sin extracto",
          "constancias sin extracto",
        ),
        detalle: "Detracciones registradas que aún no aparecen en el extracto del BN.",
        ruta: "/detracciones/extracto",
        urgente: false,
        icono: IconFileAlert,
      });
    }
    if (alertas.length > 0) {
      grupos.push({ titulo: "Detracciones", alertas });
    }
  }

  const cobranzas: Alerta[] = [];
  if (cartera.data) {
    const vencidas = cartera.data.facturas.filter((f) => comparar(f.vencido, 0) === 1).length;
    if (vencidas > 0) {
      const montos = cartera.data.totales
        .filter((t) => comparar(t.vencido, 0) === 1)
        .map((t) => formatearMoneda(t.vencido, t.moneda))
        .join(" · ");
      cobranzas.push({
        clave: "facturas-vencidas",
        cantidad: vencidas,
        titulo: plural(vencidas, "factura con deuda vencida", "facturas con deuda vencida"),
        detalle: `Vencido: ${montos}`,
        ruta: "/reportes/cuentas-por-cobrar",
        urgente: true,
        icono: IconFileAlert,
      });
    }
  }
  if (depositos.data && depositos.data.total > 0) {
    cobranzas.push({
      clave: "depositos-sin-aplicar",
      cantidad: depositos.data.total,
      titulo: plural(depositos.data.total, "depósito sin aplicar", "depósitos sin aplicar"),
      detalle: "Depósitos vigentes que aún no se aplican a ninguna factura.",
      ruta: "/cobranzas/depositos?aplicacion=SIN_APLICAR",
      urgente: true,
      icono: IconCoins,
    });
  }
  if (cobranzas.length > 0) {
    grupos.push({ titulo: "Cobranzas", alertas: cobranzas });
  }

  const consultas = [
    veDetracciones && detracciones,
    veCartera && cartera,
    veDepositos && depositos,
  ].filter((c) => c !== false);
  const consultando = consultas.some((c) => c.isPending);
  const conError = consultas.some((c) => c.isError);
  const urgentes = grupos
    .flatMap((g) => g.alertas)
    .filter((a) => a.urgente)
    .reduce((total, alerta) => total + alerta.cantidad, 0);
  const etiqueta =
    urgentes > 0 ? `Alertas: ${plural(urgentes, "pendiente", "pendientes")}` : "Alertas";

  return (
    <Popover
      opened={abierto}
      onChange={(valor) => !valor && close()}
      position="bottom-end"
      width={360}
      shadow="lg"
      radius="lg"
      offset={8}
    >
      <Popover.Target>
        <Indicator
          disabled={urgentes === 0}
          label={urgentes > 99 ? "99+" : urgentes}
          size={18}
          color="red"
          offset={4}
        >
          <Tooltip label={etiqueta} disabled={abierto}>
            <ActionIcon variant="default" size="lg" aria-label={etiqueta} onClick={toggle}>
              <IconBell size={18} />
            </ActionIcon>
          </Tooltip>
        </Indicator>
      </Popover.Target>
      <Popover.Dropdown p="xs">
        <Text size="sm" fw={700} px="xs" pt={4} pb={6}>
          Alertas
        </Text>
        {grupos.length === 0 ? (
          <Text
            size="sm"
            c="dimmed"
            p="xs"
            style={{ display: "flex", gap: 8, alignItems: "center" }}
          >
            {conError ? (
              "No se pudieron consultar las alertas."
            ) : (
              <>
                <IconCircleCheck size={16} color="var(--mantine-color-verde-6)" aria-hidden />
                {consultando ? "Consultando…" : "Sin alertas pendientes."}
              </>
            )}
          </Text>
        ) : (
          <Stack gap={4}>
            {grupos.map((grupo, indice) => (
              <section key={grupo.titulo} aria-label={grupo.titulo}>
                {indice > 0 && <Divider my={4} />}
                <Text size="xs" fw={600} c="dimmed" tt="uppercase" lts="0.06em" px="xs" py={4}>
                  {grupo.titulo}
                </Text>
                <Stack gap={2}>
                  {grupo.alertas.map((alerta) => {
                    const Icono = alerta.icono;
                    return (
                      <UnstyledButton
                        key={alerta.clave}
                        className={clases.resultado}
                        onClick={() => {
                          close();
                          navegar(alerta.ruta);
                        }}
                      >
                        <Icono
                          size={16}
                          color={
                            alerta.urgente
                              ? "var(--mantine-color-orange-light-color)"
                              : "var(--mantine-color-dimmed)"
                          }
                          aria-hidden
                        />
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <Text size="sm" fw={600}>
                            {alerta.titulo}
                          </Text>
                          <Text size="xs" c="dimmed">
                            {alerta.detalle}
                          </Text>
                        </div>
                        <IconChevronRight
                          size={14}
                          color="var(--mantine-color-dimmed)"
                          aria-hidden
                        />
                      </UnstyledButton>
                    );
                  })}
                </Stack>
              </section>
            ))}
          </Stack>
        )}
      </Popover.Dropdown>
    </Popover>
  );
}
