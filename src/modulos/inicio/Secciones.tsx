import {
  Anchor,
  Badge,
  Grid,
  Group,
  Progress,
  Select,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
  Title,
  Tooltip,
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
import { usePermisos } from "@/sesion/permisos";
import {
  formatearEntero,
  formatearMoneda,
  formatearPorcentaje,
  plural,
  proporcionDe,
} from "@/utilidades/formato";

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
          {plural(total.facturas, "factura")} · vencido{" "}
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

/** Barra fina del avance de cobro (cobrado frente a facturado neto). */
function AvanceCobro({ cobrado, neto }: { cobrado: string; neto: string }) {
  const proporcion = proporcionDe(cobrado, neto);
  if (proporcion === null) {
    return null;
  }
  return (
    <Stack gap={4}>
      <Text size="xs" c="dimmed" component="span">
        <Text span fw={700} c="var(--mantine-color-text)" className="gm-numero">
          {formatearPorcentaje(cobrado, neto)}
        </Text>{" "}
        de lo facturado neto
      </Text>
      <Progress
        value={Math.min(100, proporcion)}
        size={6}
        radius="xl"
        color="verde"
        aria-label="Avance de cobro frente a lo facturado neto"
      />
    </Stack>
  );
}

/** Años con facturas (del actual hacia atrás), para el selector del resumen gerencial. */
export function SelectorAnio({
  anio,
  anioActual,
  alCambiar,
}: {
  anio: number;
  anioActual: number;
  alCambiar: (anio: number) => void;
}) {
  const anios = Array.from({ length: anioActual - PRIMER_ANIO + 1 }, (_, i) =>
    String(anioActual - i),
  );
  return (
    <Select
      aria-label="Año"
      data={anios}
      value={String(anio)}
      onChange={(valor) => valor && alCambiar(Number(valor))}
      allowDeselect={false}
      w={110}
      size="sm"
    />
  );
}

/**
 * Gerencia y Administración: el resumen gerencial del año elegido. En el tablero lleva su
 * encabezado con el año y el acceso al reporte; en la página del reporte (`enReporte`) el título
 * y el año ya están en el encabezado de la página.
 */
export function SeccionGerencial({
  anio,
  anioActual,
  alCambiarAnio,
  enReporte = false,
}: {
  anio: number;
  anioActual: number;
  alCambiarAnio: (anio: number) => void;
  enReporte?: boolean;
}) {
  const { tiene } = usePermisos();
  const consulta = useQuery(consultasInicio.resumenGerencial(anio));
  const datos = consulta.data;

  return (
    <Stack gap="md" component="section" aria-label="Resumen gerencial">
      {!enReporte && (
        <EncabezadoSeccion titulo="Resumen gerencial">
          <SelectorAnio anio={anio} anioActual={anioActual} alCambiar={alCambiarAnio} />
          <Anchor component={Link} to="/reportes/resumen-gerencial" size="sm">
            Ver reporte
          </Anchor>
        </EncabezadoSeccion>
      )}

      {consulta.isPending && <CargandoIndicadores />}
      {consulta.isError && (
        <ErrorDeCarga error={consulta.error} alReintentar={() => void consulta.refetch()} />
      )}
      {datos && (
        <>
          <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} spacing="md">
            <Indicador
              titulo={`Facturado ${anio}`}
              valor={formatearMoneda(datos.total_facturado)}
              detalle={`Neto de notas de crédito: ${formatearMoneda(datos.total_neto)}`}
              icono={IconFileInvoice}
              enlace={tiene("comprobantes:leer") ? `/comprobantes?anio=${anio}` : undefined}
              ayuda={`Ver las facturas emitidas en ${anio}`}
            />
            <Indicador
              titulo={`Cobrado ${anio}`}
              valor={formatearMoneda(datos.total_cobrado)}
              detalle="Depósitos del año aplicados a facturas."
              icono={IconCash}
              pie={<AvanceCobro cobrado={datos.total_cobrado} neto={datos.total_neto} />}
              enlace={
                tiene("cobranzas:leer")
                  ? `/cobranzas/depositos?desde=${anio}-01-01&hasta=${anio}-12-31`
                  : undefined
              }
              ayuda={`Ver los depósitos abonados en ${anio}`}
            />
            <Indicador
              titulo="Cartera por cobrar"
              valor={<ValorCartera totales={datos.por_cobrar} />}
              detalle={<DetalleCartera totales={datos.por_cobrar} />}
              icono={IconReportMoney}
              insignia={<InsigniaActual />}
              enlace={
                tiene("reportes:leer")
                  ? "/reportes/cuentas-por-cobrar"
                  : tiene("cobranzas:leer")
                    ? "/cobranzas/facturas"
                    : undefined
              }
              ayuda="Ver las cuentas por cobrar por cliente y antigüedad"
            />
            <IndicadorDetracciones
              vencidas={datos.detracciones.vencidas}
              montoVencido={datos.detracciones.monto_vencido}
              autodetracciones={datos.detracciones.autodetracciones_requeridas}
              enlace={tiene("detracciones:leer") ? "/detracciones?vista=vencimientos" : undefined}
            />
          </SimpleGrid>
          <Grid gap="md">
            <Grid.Col span={{ base: 12, lg: 8 }}>
              <GraficoMensual meses={datos.meses} anio={anio} />
            </Grid.Col>
            <Grid.Col span={{ base: 12, lg: 4 }}>
              <GraficoMontos
                titulo="Por línea de servicio"
                subtitulo={`Valor de venta (sin IGV) de las facturas de ${anio}, en soles.`}
                montos={datos.por_linea_servicio}
                etiquetaCategoria="Línea de servicio"
                etiquetaMonto="Valor de venta"
              />
            </Grid.Col>
            {datos.por_cobrar.length > 0 && (
              <Grid.Col span={{ base: 12, lg: 8 }}>
                <GraficoAntiguedad totales={datos.por_cobrar} />
              </Grid.Col>
            )}
            <Grid.Col span={{ base: 12, lg: 4 }}>
              <GraficoMontos
                titulo="Cobrado por banco"
                subtitulo={`Depósitos de ${anio} aplicados a facturas, según el banco de abono.`}
                montos={datos.por_banco}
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

/** Las cifras de cartera y detracciones son las de hoy, no las del año elegido. */
function InsigniaActual() {
  return (
    <Tooltip label="Situación a la fecha, sin importar el año elegido" withArrow>
      <Badge size="xs" variant="default" radius="sm" style={{ flexShrink: 0 }}>
        Actual
      </Badge>
    </Tooltip>
  );
}

function IndicadorDetracciones({
  vencidas,
  montoVencido,
  autodetracciones,
  enlace,
}: {
  vencidas: number;
  montoVencido: string;
  autodetracciones: number;
  enlace?: string;
}) {
  const alerta = vencidas > 0;
  return (
    <Indicador
      titulo="Detracciones vencidas"
      valor={formatearEntero(vencidas)}
      detalle={
        alerta
          ? `${formatearMoneda(montoVencido)} por depositar · ${plural(autodetracciones, "autodetracción", "autodetracciones")}`
          : "Todas las detracciones están al día."
      }
      icono={alerta ? IconReceiptTax : IconCircleCheck}
      color={alerta ? "red" : "verde"}
      insignia={<InsigniaActual />}
      enlace={enlace}
      ayuda="Ver las detracciones fuera de plazo"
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
