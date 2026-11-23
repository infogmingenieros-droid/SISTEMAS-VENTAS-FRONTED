import {
  Anchor,
  Grid,
  Group,
  Select,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import {
  IconCash,
  IconCircleCheck,
  IconFileInvoice,
  IconReceiptTax,
  IconReportMoney,
  IconScale,
} from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { Link } from "react-router";
import type { TotalCartera } from "@/api/esquema";
import { ErrorDeCarga } from "@/diseno/ErrorDeCarga";
import { consultasInicio } from "@/modulos/inicio/consultas";
import { GraficoAntiguedad, GraficoMensual, GraficoMontos } from "@/modulos/inicio/graficos";
import { Indicador } from "@/modulos/inicio/Indicador";
import { formatearEntero, formatearMoneda } from "@/utilidades/formato";

/** Primer año con facturas en el sistema (histórico migrado). */
const PRIMER_ANIO = 2017;

function EncabezadoSeccion({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <Group justify="space-between" align="center" gap="sm">
      <Title order={3} fz="lg">
        {titulo}
      </Title>
      {children && <Group gap="sm">{children}</Group>}
    </Group>
  );
}

const MARCADORES = ["primero", "segundo", "tercero", "cuarto"] as const;

function CargandoIndicadores({ cantidad = 4 }: { cantidad?: number }) {
  return (
    <SimpleGrid cols={{ base: 1, sm: 2, lg: cantidad }} spacing="md" aria-busy="true">
      {MARCADORES.slice(0, cantidad).map((marcador) => (
        <Skeleton key={marcador} h={118} radius="md" />
      ))}
    </SimpleGrid>
  );
}

/** Saldos por cobrar por moneda, para el detalle de un indicador. */
function DetalleCartera({ totales }: { totales: TotalCartera[] }) {
  if (totales.length === 0) {
    return <>Sin facturas pendientes.</>;
  }
  return (
    <Stack gap={0}>
      {totales.map((total) => (
        <span key={total.moneda}>
          {formatearEntero(total.facturas)} facturas · vencido{" "}
          {formatearMoneda(total.vencido, total.moneda)}
        </span>
      ))}
    </Stack>
  );
}

function ValorCartera({ totales }: { totales: TotalCartera[] }) {
  if (totales.length === 0) {
    return <>{formatearMoneda(0)}</>;
  }
  return (
    <Stack gap={0}>
      {totales.map((total) => (
        <span key={total.moneda}>{formatearMoneda(total.saldo, total.moneda)}</span>
      ))}
    </Stack>
  );
}

/** Gerencia y Administración: el resumen gerencial del año elegido. */
export function SeccionGerencial({
  anio,
  anioActual,
  alCambiarAnio,
}: {
  anio: number;
  anioActual: number;
  alCambiarAnio: (anio: number) => void;
}) {
  const consulta = useQuery(consultasInicio.resumenGerencial(anio));
  const anios = Array.from({ length: anioActual - PRIMER_ANIO + 1 }, (_, i) =>
    String(anioActual - i),
  );

  return (
    <Stack gap="md" component="section" aria-label="Resumen gerencial">
      <EncabezadoSeccion titulo="Resumen gerencial">
        <Select
          aria-label="Año"
          data={anios}
          value={String(anio)}
          onChange={(valor) => valor && alCambiarAnio(Number(valor))}
          allowDeselect={false}
          w={110}
          size="sm"
        />
        <Anchor component={Link} to="/reportes/resumen-gerencial" size="sm">
          Ver reporte
        </Anchor>
      </EncabezadoSeccion>

      {consulta.isPending && <CargandoIndicadores />}
      {consulta.isError && (
        <ErrorDeCarga error={consulta.error} alReintentar={() => void consulta.refetch()} />
      )}
      {consulta.data && (
        <>
          <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} spacing="md">
            <Indicador
              titulo={`Facturado ${anio}`}
              valor={formatearMoneda(consulta.data.total_facturado)}
              detalle={`Neto de notas de crédito: ${formatearMoneda(consulta.data.total_neto)}`}
              icono={IconFileInvoice}
            />
            <Indicador
              titulo={`Cobrado ${anio}`}
              valor={formatearMoneda(consulta.data.total_cobrado)}
              detalle="Depósitos aplicados a facturas del año."
              icono={IconCash}
            />
            <Indicador
              titulo="Cartera por cobrar"
              valor={<ValorCartera totales={consulta.data.por_cobrar} />}
              detalle={<DetalleCartera totales={consulta.data.por_cobrar} />}
              icono={IconReportMoney}
            />
            <IndicadorDetracciones
              vencidas={consulta.data.detracciones.vencidas}
              montoVencido={consulta.data.detracciones.monto_vencido}
              autodetracciones={consulta.data.detracciones.autodetracciones_requeridas}
            />
          </SimpleGrid>
          <Grid gap="md">
            <Grid.Col span={{ base: 12, lg: 8 }}>
              <GraficoMensual meses={consulta.data.meses} anio={anio} />
            </Grid.Col>
            <Grid.Col span={{ base: 12, lg: 4 }}>
              <GraficoMontos
                titulo="Por línea de servicio"
                subtitulo={`Facturado ${anio} por especialidad, en soles.`}
                montos={consulta.data.por_linea_servicio}
                etiquetaCategoria="Línea de servicio"
                etiquetaMonto="Facturado"
              />
            </Grid.Col>
            {consulta.data.por_cobrar.length > 0 && (
              <Grid.Col span={{ base: 12, lg: 8 }}>
                <GraficoAntiguedad totales={consulta.data.por_cobrar} />
              </Grid.Col>
            )}
            <Grid.Col span={{ base: 12, lg: 4 }}>
              <GraficoMontos
                titulo="Cobrado por banco"
                subtitulo={`Depósitos de ${anio} según el banco de abono.`}
                montos={consulta.data.por_banco}
                etiquetaCategoria="Banco"
                etiquetaMonto="Cobrado"
              />
            </Grid.Col>
          </Grid>
        </>
      )}
    </Stack>
  );
}

function IndicadorDetracciones({
  vencidas,
  montoVencido,
  autodetracciones,
}: {
  vencidas: number;
  montoVencido: string;
  autodetracciones: number;
}) {
  const alerta = vencidas > 0;
  return (
    <Indicador
      titulo="Detracciones vencidas"
      valor={formatearEntero(vencidas)}
      detalle={
        alerta
          ? `${formatearMoneda(montoVencido)} por depositar · ${formatearEntero(autodetracciones)} autodetracciones`
          : "Todas las detracciones están al día."
      }
      icono={alerta ? IconReceiptTax : IconCircleCheck}
      color={alerta ? "red" : "verde"}
    />
  );
}

/** Ventas y Contabilidad (sin reportes gerenciales): la cartera actual. */
export function SeccionCartera() {
  const consulta = useQuery(consultasInicio.cartera());
  return (
    <Stack gap="md" component="section" aria-label="Cuentas por cobrar">
      <EncabezadoSeccion titulo="Cuentas por cobrar">
        <Anchor component={Link} to="/reportes/cuentas-por-cobrar" size="sm">
          Ver reporte
        </Anchor>
      </EncabezadoSeccion>
      {consulta.isPending && <CargandoIndicadores cantidad={2} />}
      {consulta.isError && (
        <ErrorDeCarga error={consulta.error} alReintentar={() => void consulta.refetch()} />
      )}
      {consulta.data &&
        (consulta.data.totales.length === 0 ? (
          <Text c="dimmed">No hay facturas con saldo por cobrar.</Text>
        ) : (
          <GraficoAntiguedad totales={consulta.data.totales} />
        ))}
    </Stack>
  );
}

/** Contabilidad: alertas de detracciones. */
export function SeccionDetracciones() {
  const consulta = useQuery(consultasInicio.detracciones());
  const pendientes = consulta.data?.por_estado.find((e) => e.estado === "PENDIENTE");
  return (
    <Stack gap="md" component="section" aria-label="Detracciones">
      <EncabezadoSeccion titulo="Detracciones">
        <Anchor component={Link} to="/detracciones" size="sm">
          Ver detracciones
        </Anchor>
      </EncabezadoSeccion>
      {consulta.isPending && <CargandoIndicadores />}
      {consulta.isError && (
        <ErrorDeCarga error={consulta.error} alReintentar={() => void consulta.refetch()} />
      )}
      {consulta.data && (
        <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} spacing="md">
          <IndicadorDetracciones
            vencidas={consulta.data.vencidas}
            montoVencido={consulta.data.monto_vencido}
            autodetracciones={consulta.data.autodetracciones_requeridas}
          />
          <Indicador
            titulo="Por depositar"
            valor={formatearEntero(pendientes?.cantidad ?? 0)}
            detalle={`${formatearMoneda(pendientes?.monto ?? 0)} en detracciones pendientes`}
            icono={IconReceiptTax}
          />
          <Indicador
            titulo="Autodetracciones requeridas"
            valor={formatearEntero(consulta.data.autodetracciones_requeridas)}
            detalle="Clientes que pagaron el 100 %: GM debe depositar la detracción."
            icono={IconScale}
            color={consulta.data.autodetracciones_requeridas > 0 ? "orange" : "verde"}
          />
          <Indicador
            titulo="Sin extracto del BN"
            valor={formatearEntero(consulta.data.registradas_sin_extracto)}
            detalle="Constancias registradas aún no vistas en el extracto del Banco de la Nación."
            icono={IconFileInvoice}
          />
        </SimpleGrid>
      )}
    </Stack>
  );
}
