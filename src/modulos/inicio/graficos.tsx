import { BarChart } from "@mantine/charts";
import { SegmentedControl, Table, Text } from "@mantine/core";
import { useState } from "react";
import type { MesGerencial, MontoNombrado, TotalCartera, Tramos } from "@/api/esquema";
import { TarjetaGrafico } from "@/modulos/inicio/TarjetaGrafico";
import {
  formatearEntero,
  formatearMoneda,
  formatearMonedaCompacta,
  mesCorto,
} from "@/utilidades/formato";

const SERIE_1 = "var(--gm-serie-1)";
const SERIE_2 = "var(--gm-serie-2)";
const ALTURA = 280;
const CELDA_NUMERICA = { textAlign: "right", fontVariantNumeric: "tabular-nums" } as const;

/** Facturación neta de notas de crédito frente a lo cobrado, mes a mes (soles). */
export function GraficoMensual({ meses, anio }: { meses: MesGerencial[]; anio: number }) {
  const porMes = new Map(meses.map((m) => [m.mes, m]));
  const datos = Array.from({ length: 12 }, (_, i) => {
    const mes = porMes.get(i + 1);
    return {
      mes: mesCorto(i + 1),
      neto: Number(mes?.neto ?? 0),
      cobrado: Number(mes?.cobrado ?? 0),
      facturas: mes?.facturas ?? 0,
    };
  });
  return (
    <TarjetaGrafico
      titulo={`Facturación y cobranza ${anio}`}
      subtitulo="Facturado neto de notas de crédito y cobrado en el mes, en soles."
      grafico={
        <BarChart
          h={ALTURA}
          data={datos}
          dataKey="mes"
          series={[
            { name: "neto", label: "Facturado neto", color: SERIE_2 },
            { name: "cobrado", label: "Cobrado", color: SERIE_1 },
          ]}
          valueFormatter={(valor) => formatearMoneda(valor)}
          yAxisProps={{
            tickFormatter: (valor: number) => formatearMonedaCompacta(valor),
            width: 76,
          }}
          withLegend
          legendProps={{ verticalAlign: "top", height: 36 }}
          gridAxis="y"
          tickLine="none"
          maxBarWidth={16}
          barProps={{ radius: [4, 4, 0, 0] }}
        />
      }
      tabla={
        <Table.ScrollContainer minWidth={420} mah={ALTURA + 40}>
          <Table striped stickyHeader>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Mes</Table.Th>
                <Table.Th style={CELDA_NUMERICA}>Facturas</Table.Th>
                <Table.Th style={CELDA_NUMERICA}>Facturado neto</Table.Th>
                <Table.Th style={CELDA_NUMERICA}>Cobrado</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {datos.map((fila) => (
                <Table.Tr key={fila.mes}>
                  <Table.Td>{fila.mes}</Table.Td>
                  <Table.Td style={CELDA_NUMERICA}>{formatearEntero(fila.facturas)}</Table.Td>
                  <Table.Td style={CELDA_NUMERICA}>{formatearMoneda(fila.neto)}</Table.Td>
                  <Table.Td style={CELDA_NUMERICA}>{formatearMoneda(fila.cobrado)}</Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      }
    />
  );
}

/** Montos por categoría (línea de servicio, banco…) en barras horizontales ordenadas. */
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
  const datos = [...montos]
    .map((m) => ({ nombre: m.nombre, monto: Number(m.monto) }))
    .sort((a, b) => b.monto - a.monto);
  const total = datos.reduce((suma, fila) => suma + fila.monto, 0);
  return (
    <TarjetaGrafico
      titulo={titulo}
      subtitulo={subtitulo}
      grafico={
        datos.length === 0 ? (
          <Text c="dimmed" size="sm" py="xl" ta="center">
            Sin montos en el periodo.
          </Text>
        ) : (
          // Pocas categorías: cada barra lleva su monto al final y se omite el eje de valores.
          <BarChart
            h={Math.max(150, datos.length * 44 + 24)}
            data={datos}
            dataKey="nombre"
            orientation="vertical"
            series={[{ name: "monto", label: etiquetaMonto, color: SERIE_1 }]}
            valueFormatter={(valor) => formatearMoneda(valor)}
            withXAxis={false}
            yAxisProps={{ width: 132 }}
            gridAxis="none"
            tickLine="none"
            maxBarWidth={18}
            withBarValueLabel
            valueLabelProps={{
              position: "right",
              formatter: (valor: unknown) => formatearMonedaCompacta(Number(valor)),
            }}
            barChartProps={{ margin: { right: 64 } }}
            barProps={{ radius: [0, 4, 4, 0] }}
          />
        )
      }
      tabla={
        <Table striped>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>{etiquetaCategoria}</Table.Th>
              <Table.Th style={CELDA_NUMERICA}>{etiquetaMonto}</Table.Th>
              <Table.Th style={CELDA_NUMERICA}>%</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {datos.map((fila) => (
              <Table.Tr key={fila.nombre}>
                <Table.Td>{fila.nombre}</Table.Td>
                <Table.Td style={CELDA_NUMERICA}>{formatearMoneda(fila.monto)}</Table.Td>
                <Table.Td style={CELDA_NUMERICA}>
                  {total > 0 ? `${((fila.monto / total) * 100).toFixed(1)} %` : "—"}
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      }
    />
  );
}

const TRAMOS: readonly { clave: keyof Tramos; etiqueta: string }[] = [
  { clave: "por_vencer", etiqueta: "Por vencer" },
  { clave: "de_1_a_30", etiqueta: "1–30 días" },
  { clave: "de_31_a_60", etiqueta: "31–60" },
  { clave: "de_61_a_90", etiqueta: "61–90" },
  { clave: "de_91_a_180", etiqueta: "91–180" },
  { clave: "de_181_a_360", etiqueta: "181–360" },
  { clave: "mas_de_360", etiqueta: "Más de 360" },
];

/** Saldo por cobrar según días de atraso, en la moneda elegida. */
export function GraficoAntiguedad({ totales }: { totales: TotalCartera[] }) {
  const monedas = totales.map((t) => t.moneda);
  const [moneda, setMoneda] = useState(monedas[0] ?? "PEN");
  const total = totales.find((t) => t.moneda === moneda) ?? totales[0];
  if (total === undefined) {
    return null;
  }
  const datos = TRAMOS.map((tramo) => ({
    tramo: tramo.etiqueta,
    saldo: Number(total.tramos[tramo.clave]),
  }));
  const saldo = Number(total.saldo);
  return (
    <TarjetaGrafico
      titulo="Cartera por antigüedad"
      subtitulo={`Saldo de ${formatearEntero(total.facturas)} facturas: ${formatearMoneda(total.saldo, total.moneda)}, vencido ${formatearMoneda(total.vencido, total.moneda)}.`}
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
        <BarChart
          h={ALTURA}
          data={datos}
          dataKey="tramo"
          series={[{ name: "saldo", label: "Saldo", color: SERIE_1 }]}
          valueFormatter={(valor) => formatearMoneda(valor, total.moneda)}
          yAxisProps={{
            tickFormatter: (valor: number) => formatearMonedaCompacta(valor, total.moneda),
            width: 76,
          }}
          gridAxis="y"
          tickLine="none"
          maxBarWidth={36}
          barProps={{ radius: [4, 4, 0, 0] }}
        />
      }
      tabla={
        <Table striped>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Días de atraso</Table.Th>
              <Table.Th style={CELDA_NUMERICA}>Saldo</Table.Th>
              <Table.Th style={CELDA_NUMERICA}>%</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {datos.map((fila) => (
              <Table.Tr key={fila.tramo}>
                <Table.Td>{fila.tramo}</Table.Td>
                <Table.Td style={CELDA_NUMERICA}>
                  {formatearMoneda(fila.saldo, total.moneda)}
                </Table.Td>
                <Table.Td style={CELDA_NUMERICA}>
                  {saldo > 0 ? `${((fila.saldo / saldo) * 100).toFixed(1)} %` : "—"}
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      }
    />
  );
}
