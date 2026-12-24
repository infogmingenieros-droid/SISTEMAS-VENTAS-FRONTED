import { BarChart } from "@mantine/charts";
import { Group, Paper, SegmentedControl, Stack, Table, Text } from "@mantine/core";
import { type ReactNode, useState } from "react";
import type { MesGerencial, MontoNombrado, TotalCartera, Tramos } from "@/api/esquema";
import { TarjetaGrafico } from "@/modulos/inicio/TarjetaGrafico";
import { sumar } from "@/utilidades/decimal";
import {
  formatearEntero,
  formatearMoneda,
  formatearMonedaCompacta,
  formatearPorcentaje,
  mesCorto,
  plural,
  proporcionDe,
} from "@/utilidades/formato";

const COBRADO = "var(--gm-serie-1)";
const NETO = "var(--gm-serie-neto)";
const ALTURA = 280;
/** Cifras de las tablas: a la derecha, tabulares y sin partirse en dos líneas. */
const NUMERICA = { className: "gm-numero", style: { textAlign: "right" } } as const;

/** Muestra de color con su nombre: la leyenda y los globos nombran siempre cada serie. */
function Muestra({ color, children }: { color: string; children: ReactNode }) {
  return (
    <Group component="span" gap={6} wrap="nowrap">
      <span className="gm-muestra" style={{ backgroundColor: color }} aria-hidden />
      <Text component="span" size="xs" c="dimmed">
        {children}
      </Text>
    </Group>
  );
}

/** Globo de un gráfico: título y filas «serie · valor», con un pie opcional. */
function Globo({
  titulo,
  filas,
  pie,
}: {
  titulo: string;
  filas: { color: string; etiqueta: string; valor: string }[];
  pie?: ReactNode;
}) {
  return (
    <Paper shadow="md" radius="md" p="sm" withBorder miw={200}>
      <Text size="sm" fw={600} mb={6}>
        {titulo}
      </Text>
      <Stack gap={4}>
        {filas.map((fila) => (
          <Group key={fila.etiqueta} justify="space-between" gap="lg" wrap="nowrap">
            <Muestra color={fila.color}>{fila.etiqueta}</Muestra>
            <Text component="span" size="sm" fw={600} className="gm-numero">
              {fila.valor}
            </Text>
          </Group>
        ))}
      </Stack>
      {pie && (
        <Text size="xs" c="dimmed" mt={6} pt={6} className="gm-globo-pie">
          {pie}
        </Text>
      )}
    </Paper>
  );
}

/** Contenido que Recharts entrega al globo: la fila de datos bajo el cursor. */
function filaDelGlobo<T>(props: { active?: boolean; payload?: readonly unknown[] }): T | null {
  const primero = props.active ? props.payload?.[0] : undefined;
  return primero && typeof primero === "object" && "payload" in primero
    ? (primero.payload as T)
    : null;
}

interface DatoMensual {
  mes: string;
  neto: number;
  cobrado: number;
  facturas: number;
  netoExacto: string;
  cobradoExacto: string;
}

/** Facturación neta de notas de crédito frente a lo cobrado, mes a mes (soles). */
export function GraficoMensual({ meses, anio }: { meses: MesGerencial[]; anio: number }) {
  const porMes = new Map(meses.map((m) => [m.mes, m]));
  const datos: DatoMensual[] = Array.from({ length: 12 }, (_, i) => {
    const mes = porMes.get(i + 1);
    return {
      mes: mesCorto(i + 1),
      neto: Number(mes?.neto ?? 0),
      cobrado: Number(mes?.cobrado ?? 0),
      facturas: mes?.facturas ?? 0,
      netoExacto: mes?.neto ?? "0",
      cobradoExacto: mes?.cobrado ?? "0",
    };
  });
  const totalNeto = sumar(datos.map((d) => d.netoExacto));
  const totalCobrado = sumar(datos.map((d) => d.cobradoExacto));
  const totalFacturas = datos.reduce((suma, d) => suma + d.facturas, 0);
  return (
    <TarjetaGrafico
      titulo={`Facturación y cobranza ${anio}`}
      subtitulo="Facturado neto de notas de crédito (con IGV) y cobrado en el mes, en soles."
      grafico={
        <>
          <Group gap="md" justify="flex-end" mb={4}>
            <Muestra color={NETO}>Facturado neto</Muestra>
            <Muestra color={COBRADO}>Cobrado</Muestra>
          </Group>
          <BarChart
            h={ALTURA}
            data={datos}
            dataKey="mes"
            series={[
              { name: "neto", label: "Facturado neto", color: NETO },
              { name: "cobrado", label: "Cobrado", color: COBRADO },
            ]}
            yAxisProps={{
              tickFormatter: (valor: number) => formatearMonedaCompacta(valor),
              width: 76,
            }}
            gridAxis="x"
            strokeDasharray="0"
            tickLine="none"
            maxBarWidth={16}
            barChartProps={{ barGap: 2, barCategoryGap: "22%" }}
            barProps={{ radius: [4, 4, 0, 0] }}
            tooltipAnimationDuration={120}
            tooltipProps={{
              cursor: { fill: "var(--gm-superficie-suave)" },
              content: (props) => {
                const fila = filaDelGlobo<DatoMensual>(props);
                return fila ? (
                  <Globo
                    titulo={`${fila.mes} ${anio} · ${plural(fila.facturas, "factura")}`}
                    filas={[
                      {
                        color: NETO,
                        etiqueta: "Facturado neto",
                        valor: formatearMoneda(fila.netoExacto),
                      },
                      {
                        color: COBRADO,
                        etiqueta: "Cobrado",
                        valor: formatearMoneda(fila.cobradoExacto),
                      },
                    ]}
                    pie={`Cobrado / facturado del mes: ${formatearPorcentaje(fila.cobradoExacto, fila.netoExacto)}`}
                  />
                ) : null;
              },
            }}
          />
        </>
      }
      tabla={
        <Table.ScrollContainer minWidth={460}>
          <Table striped verticalSpacing={6} className="gm-tabla-grafico">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Mes</Table.Th>
                <Table.Th {...NUMERICA}>Facturas</Table.Th>
                <Table.Th {...NUMERICA}>Facturado neto</Table.Th>
                <Table.Th {...NUMERICA}>Cobrado</Table.Th>
                <Table.Th {...NUMERICA}>% cobro</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {datos.map((fila) => (
                <Table.Tr key={fila.mes}>
                  <Table.Td>{fila.mes}</Table.Td>
                  <Table.Td {...NUMERICA}>{formatearEntero(fila.facturas)}</Table.Td>
                  <Table.Td {...NUMERICA}>{formatearMoneda(fila.netoExacto)}</Table.Td>
                  <Table.Td {...NUMERICA}>{formatearMoneda(fila.cobradoExacto)}</Table.Td>
                  <Table.Td {...NUMERICA}>
                    {formatearPorcentaje(fila.cobradoExacto, fila.netoExacto)}
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
            <Table.Tfoot>
              <Table.Tr>
                <Table.Th>Total</Table.Th>
                <Table.Th {...NUMERICA}>{formatearEntero(totalFacturas)}</Table.Th>
                <Table.Th {...NUMERICA}>{formatearMoneda(totalNeto)}</Table.Th>
                <Table.Th {...NUMERICA}>{formatearMoneda(totalCobrado)}</Table.Th>
                <Table.Th {...NUMERICA}>{formatearPorcentaje(totalCobrado, totalNeto)}</Table.Th>
              </Table.Tr>
            </Table.Tfoot>
          </Table>
        </Table.ScrollContainer>
      }
    />
  );
}

/**
 * Montos por categoría (línea de servicio, banco…): una fila por categoría, de mayor a menor,
 * con su monto, su porcentaje del total y una barra proporcional sobre una pista común. Las
 * cifras van escritas, así que la lectura no depende del largo de la barra ni del color.
 */
export function GraficoMontos({
  titulo,
  subtitulo,
  montos,
  etiquetaCategoria,
  etiquetaMonto,
}: {
  titulo: string;
  subtitulo: string;
  montos: MontoNombrado[];
  etiquetaCategoria: string;
  etiquetaMonto: string;
}) {
  const datos = [...montos].sort((a, b) => Number(b.monto) - Number(a.monto));
  const total = sumar(datos.map((m) => m.monto));
  const vacio = (
    <Text c="dimmed" size="sm" py="xl" ta="center">
      Sin montos en el periodo.
    </Text>
  );
  return (
    <TarjetaGrafico
      titulo={titulo}
      subtitulo={subtitulo}
      grafico={
        datos.length === 0 ? (
          vacio
        ) : (
          <Stack gap="md">
            <div>
              <Text size="xs" c="dimmed" fw={600} tt="uppercase" lts={0.4}>
                Total {etiquetaMonto.toLowerCase()}
              </Text>
              <Text fz={22} fw={700} ff="heading" className="gm-numero">
                {formatearMoneda(total)}
              </Text>
            </div>
            <Stack gap="sm" component="ul" className="gm-lista-proporcional">
              {datos.map((fila) => {
                const proporcion = proporcionDe(fila.monto, total) ?? 0;
                return (
                  <li key={fila.nombre}>
                    <Group justify="space-between" align="baseline" gap="sm" wrap="nowrap">
                      <Text size="sm" fw={500} lineClamp={2}>
                        {fila.nombre}
                      </Text>
                      <Group component="span" gap={8} wrap="nowrap">
                        <Text component="span" size="sm" fw={600} className="gm-numero">
                          {formatearMoneda(fila.monto)}
                        </Text>
                        <Text
                          component="span"
                          size="xs"
                          c="dimmed"
                          className="gm-numero"
                          w={48}
                          ta="right"
                        >
                          {formatearPorcentaje(fila.monto, total)}
                        </Text>
                      </Group>
                    </Group>
                    <div className="gm-pista" aria-hidden>
                      <div
                        className="gm-pista-relleno"
                        style={{ width: `${Math.min(100, Math.max(proporcion, 0.6))}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </Stack>
          </Stack>
        )
      }
      tabla={
        datos.length === 0 ? (
          vacio
        ) : (
          <Table striped verticalSpacing={6} className="gm-tabla-grafico">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>{etiquetaCategoria}</Table.Th>
                <Table.Th {...NUMERICA}>{etiquetaMonto}</Table.Th>
                <Table.Th {...NUMERICA}>%</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {datos.map((fila) => (
                <Table.Tr key={fila.nombre}>
                  <Table.Td>{fila.nombre}</Table.Td>
                  <Table.Td {...NUMERICA}>{formatearMoneda(fila.monto)}</Table.Td>
                  <Table.Td {...NUMERICA}>{formatearPorcentaje(fila.monto, total)}</Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
            <Table.Tfoot>
              <Table.Tr>
                <Table.Th>Total</Table.Th>
                <Table.Th {...NUMERICA}>{formatearMoneda(total)}</Table.Th>
                <Table.Th {...NUMERICA}>{formatearPorcentaje(total, total)}</Table.Th>
              </Table.Tr>
            </Table.Tfoot>
          </Table>
        )
      }
    />
  );
}

/** Nivel de riesgo de un tramo de atraso: da el color y lo nombra en la leyenda y el globo. */
const NIVELES = {
  alDia: { etiqueta: "Por vencer", color: "var(--gm-tramo-al-dia)" },
  atraso: { etiqueta: "Atraso de hasta 90 días", color: "var(--gm-tramo-atraso)" },
  grave: { etiqueta: "Atraso mayor a 90 días", color: "var(--gm-tramo-grave)" },
} as const;
type Nivel = keyof typeof NIVELES;

export const TRAMOS: readonly {
  clave: keyof Tramos;
  etiqueta: string;
  /** Nombre completo, para el globo. */
  detalle: string;
  nivel: Nivel;
}[] = [
  { clave: "por_vencer", etiqueta: "Por vencer", detalle: "Por vencer", nivel: "alDia" },
  { clave: "de_1_a_30", etiqueta: "1–30 días", detalle: "1 a 30 días de atraso", nivel: "atraso" },
  { clave: "de_31_a_60", etiqueta: "31–60", detalle: "31 a 60 días de atraso", nivel: "atraso" },
  { clave: "de_61_a_90", etiqueta: "61–90", detalle: "61 a 90 días de atraso", nivel: "atraso" },
  { clave: "de_91_a_180", etiqueta: "91–180", detalle: "91 a 180 días de atraso", nivel: "grave" },
  {
    clave: "de_181_a_360",
    etiqueta: "181–360",
    detalle: "181 a 360 días de atraso",
    nivel: "grave",
  },
  {
    clave: "mas_de_360",
    etiqueta: "Más de 360",
    detalle: "Más de 360 días de atraso",
    nivel: "grave",
  },
];

interface DatoTramo extends Record<Nivel, number> {
  tramo: string;
  detalle: string;
  nivel: Nivel;
  exacto: string;
}

/**
 * Saldo por cobrar según días de atraso, en la moneda elegida. Cada barra lleva el color de su
 * nivel de riesgo (por vencer, atraso de hasta 90 días, atraso mayor): una serie por nivel
 * apilada, de modo que la leyenda nombra los colores y el eje nombra cada tramo.
 */
export function GraficoAntiguedad({ totales }: { totales: TotalCartera[] }) {
  const monedas = totales.map((t) => t.moneda);
  const [moneda, setMoneda] = useState(monedas[0] ?? "PEN");
  const total = totales.find((t) => t.moneda === moneda) ?? totales[0];
  if (total === undefined) {
    return null;
  }
  const datos: DatoTramo[] = TRAMOS.map((tramo) => {
    const exacto = total.tramos[tramo.clave];
    return {
      tramo: tramo.etiqueta,
      detalle: tramo.detalle,
      nivel: tramo.nivel,
      exacto,
      alDia: tramo.nivel === "alDia" ? Number(exacto) : 0,
      atraso: tramo.nivel === "atraso" ? Number(exacto) : 0,
      grave: tramo.nivel === "grave" ? Number(exacto) : 0,
    };
  });
  const formato = (valor: string | number) => formatearMoneda(valor, total.moneda);
  return (
    <TarjetaGrafico
      titulo="Cartera por antigüedad"
      subtitulo={`Saldo de ${plural(total.facturas, "factura")}: ${formato(total.saldo)}, vencido ${formato(total.vencido)}.`}
      acciones={
        monedas.length > 1 && (
          <SegmentedControl
            size="xs"
            value={moneda}
            onChange={setMoneda}
            data={monedas.map((m) => ({ value: m, label: m === "PEN" ? "Soles" : "Dólares" }))}
            aria-label="Moneda"
          />
        )
      }
      grafico={
        <>
          <Group gap="md" justify="flex-end" mb={4}>
            {(Object.keys(NIVELES) as Nivel[]).map((nivel) => (
              <Muestra key={nivel} color={NIVELES[nivel].color}>
                {NIVELES[nivel].etiqueta}
              </Muestra>
            ))}
          </Group>
          <BarChart
            h={ALTURA}
            data={datos}
            dataKey="tramo"
            type="stacked"
            series={(Object.keys(NIVELES) as Nivel[]).map((nivel) => ({
              name: nivel,
              label: NIVELES[nivel].etiqueta,
              color: NIVELES[nivel].color,
            }))}
            yAxisProps={{
              tickFormatter: (valor: number) => formatearMonedaCompacta(valor, total.moneda),
              width: 76,
            }}
            gridAxis="x"
            strokeDasharray="0"
            tickLine="none"
            maxBarWidth={40}
            barProps={{ radius: [4, 4, 0, 0] }}
            tooltipAnimationDuration={120}
            tooltipProps={{
              cursor: { fill: "var(--gm-superficie-suave)" },
              content: (props) => {
                const fila = filaDelGlobo<DatoTramo>(props);
                return fila ? (
                  <Globo
                    titulo={fila.detalle}
                    filas={[
                      {
                        color: NIVELES[fila.nivel].color,
                        etiqueta: "Saldo",
                        valor: formato(fila.exacto),
                      },
                    ]}
                    pie={`${formatearPorcentaje(fila.exacto, total.saldo)} del saldo por cobrar`}
                  />
                ) : null;
              },
            }}
          />
        </>
      }
      tabla={
        <Table striped verticalSpacing={6} className="gm-tabla-grafico">
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Días de atraso</Table.Th>
              <Table.Th {...NUMERICA}>Saldo</Table.Th>
              <Table.Th {...NUMERICA}>%</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {datos.map((fila) => (
              <Table.Tr key={fila.tramo}>
                <Table.Td>
                  <Muestra color={NIVELES[fila.nivel].color}>
                    <Text component="span" size="sm" c="var(--mantine-color-text)">
                      {fila.tramo}
                    </Text>
                  </Muestra>
                </Table.Td>
                <Table.Td {...NUMERICA}>{formato(fila.exacto)}</Table.Td>
                <Table.Td {...NUMERICA}>{formatearPorcentaje(fila.exacto, total.saldo)}</Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
          <Table.Tfoot>
            <Table.Tr>
              <Table.Th>Total</Table.Th>
              <Table.Th {...NUMERICA}>{formato(total.saldo)}</Table.Th>
              <Table.Th {...NUMERICA}>{formatearPorcentaje(total.saldo, total.saldo)}</Table.Th>
            </Table.Tr>
          </Table.Tfoot>
        </Table>
      }
    />
  );
}
