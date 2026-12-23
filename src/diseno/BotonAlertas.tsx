import {
  ActionIcon,
  Indicator,
  Popover,
  Stack,
  Text,
  Tooltip,
  UnstyledButton,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { IconAlertTriangle, IconBell, IconCircleCheck } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import clases from "@/diseno/MarcoAplicacion.module.css";
import { consultasInicio } from "@/modulos/inicio/consultas";
import { usePermisos } from "@/sesion/permisos";
import { formatearEntero, formatearMoneda } from "@/utilidades/formato";

interface Alerta {
  clave: string;
  titulo: string;
  detalle: string;
  ruta: string;
}

function plural(cantidad: number, singular: string, varios: string) {
  return `${formatearEntero(cantidad)} ${cantidad === 1 ? singular : varios}`;
}

/**
 * Alertas rápidas de la barra superior, con los mismos datos del tablero de inicio:
 * detracciones vencidas, autodetracciones por depositar y constancias sin extracto del BN.
 */
export function BotonAlertas() {
  const { tiene } = usePermisos();
  const navegar = useNavigate();
  const [abierto, { toggle, close }] = useDisclosure(false);
  const resumen = useQuery({
    ...consultasInicio.detracciones(),
    enabled: tiene("detracciones:leer"),
    staleTime: 5 * 60_000,
  });
  if (!tiene("detracciones:leer")) {
    return null;
  }
  const datos = resumen.data;
  const alertas: Alerta[] = [];
  if (datos && datos.vencidas > 0) {
    alertas.push({
      clave: "vencidas",
      titulo: plural(datos.vencidas, "detracción vencida", "detracciones vencidas"),
      detalle: `Por depositar: ${formatearMoneda(datos.monto_vencido, "PEN")}`,
      ruta: "/detracciones",
    });
  }
  if (datos && datos.autodetracciones_requeridas > 0) {
    alertas.push({
      clave: "autodetracciones",
      titulo: plural(
        datos.autodetracciones_requeridas,
        "autodetracción por depositar",
        "autodetracciones por depositar",
      ),
      detalle: "El cliente pagó el total y GM debe depositar la detracción.",
      ruta: "/detracciones",
    });
  }
  if (datos && datos.registradas_sin_extracto > 0) {
    alertas.push({
      clave: "extracto",
      titulo: plural(
        datos.registradas_sin_extracto,
        "constancia sin extracto",
        "constancias sin extracto",
      ),
      detalle: "Detracciones registradas que aún no aparecen en el extracto del BN.",
      ruta: "/detracciones/extracto",
    });
  }
  const urgentes = (datos?.vencidas ?? 0) + (datos?.autodetracciones_requeridas ?? 0);
  const etiqueta =
    urgentes > 0 ? `Alertas: ${plural(urgentes, "pendiente", "pendientes")}` : "Alertas";

  return (
    <Popover
      opened={abierto}
      onChange={(valor) => !valor && close()}
      position="bottom-end"
      width={340}
      shadow="md"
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
        <Text size="xs" fw={600} c="dimmed" tt="uppercase" lts="0.04em" px="xs" py={4}>
          Alertas
        </Text>
        {resumen.isError ? (
          <Text size="sm" c="dimmed" p="xs">
            No se pudieron consultar las alertas.
          </Text>
        ) : alertas.length === 0 ? (
          <Text
            size="sm"
            c="dimmed"
            p="xs"
            style={{ display: "flex", gap: 8, alignItems: "center" }}
          >
            <IconCircleCheck size={16} color="var(--mantine-color-verde-6)" aria-hidden />
            {resumen.isPending ? "Consultando…" : "Sin alertas pendientes."}
          </Text>
        ) : (
          <Stack gap={2}>
            {alertas.map((alerta) => (
              <UnstyledButton
                key={alerta.clave}
                className={clases.resultado}
                onClick={() => {
                  close();
                  navegar(alerta.ruta);
                }}
              >
                <IconAlertTriangle
                  size={16}
                  color="var(--mantine-color-orange-light-color)"
                  aria-hidden
                />
                <div style={{ minWidth: 0 }}>
                  <Text size="sm" fw={600}>
                    {alerta.titulo}
                  </Text>
                  <Text size="xs" c="dimmed">
                    {alerta.detalle}
                  </Text>
                </div>
              </UnstyledButton>
            ))}
          </Stack>
        )}
      </Popover.Dropdown>
    </Popover>
  );
}
