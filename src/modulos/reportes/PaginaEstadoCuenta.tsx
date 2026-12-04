import { Alert, Badge, Card, Group, SegmentedControl, Table, Text } from "@mantine/core";
import { IconInfoCircle } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { api, resultado } from "@/api/cliente";
import type { MovimientoCuenta } from "@/api/esquema";
import { CampoFecha, SelectorCliente } from "@/diseno/campos";
import { DatosDetalle } from "@/diseno/DatosDetalle";
import { ErrorDeCarga } from "@/diseno/ErrorDeCarga";
import { useFiltrosUrl } from "@/diseno/filtros";
import { Pagina } from "@/diseno/Pagina";
import { type ColumnaTabla, TablaDatos } from "@/diseno/TablaDatos";
import { TextoRecortado } from "@/diseno/TextoRecortado";
import { BotonesDescarga } from "@/modulos/reportes/descargar";
import { formatearFecha, formatearMoneda } from "@/utilidades/formato";

const TIPOS: Record<string, { etiqueta: string; color: string }> = {
  FACTURA: { etiqueta: "Factura", color: "verde" },
  NOTA_CREDITO: { etiqueta: "Nota de crédito", color: "orange" },
  DETRACCION: { etiqueta: "Detracción", color: "grape" },
  PAGO: { etiqueta: "Pago", color: "blue" },
  AJUSTE: { etiqueta: "Ajuste", color: "gray" },
};

/** Estado de cuenta de un cliente: cargos, abonos y saldo, con la detracción por depositar. */
export function PaginaEstadoCuenta() {
  const { filtros, cambiar } = useFiltrosUrl(["cliente", "moneda", "desde", "hasta"] as const);
  const moneda = filtros.moneda || "PEN";
  const idCliente = filtros.cliente ? Number(filtros.cliente) : null;
  const parametros = {
    id_contratante: idCliente ?? undefined,
    moneda,
    desde: filtros.desde || undefined,
    hasta: filtros.hasta || undefined,
  };
  const consulta = useQuery({
    queryKey: ["reportes", "estado-de-cuenta", parametros],
    queryFn: ({ signal }) =>
      resultado(
        api.GET("/api/v1/reportes/estado-de-cuenta", {
          params: { query: { ...parametros, id_contratante: idCliente ?? 0, formato: "json" } },
          signal,
        }),
      ),
    enabled: idCliente !== null,
  });
  const m = (valor: string) => formatearMoneda(valor, moneda);
  const columnas: ColumnaTabla<MovimientoCuenta>[] = [
    { clave: "fecha", titulo: "Fecha", ancho: 110, celda: (x) => formatearFecha(x.fecha) },
    {
      clave: "tipo",
      titulo: "Tipo",
      ancho: 140,
      celda: (x) => (
        <Badge variant="light" radius="sm" color={TIPOS[x.tipo]?.color ?? "gray"}>
          {TIPOS[x.tipo]?.etiqueta ?? x.tipo}
        </Badge>
      ),
    },
    {
      clave: "documento",
      titulo: "Documento",
      celda: (x) => (
        <div>
          <Text size="sm" fw={500}>
            {x.documento}
          </Text>
          <TextoRecortado texto={x.detalle} lineas={1} vacio="" size="xs" c="dimmed" />
        </div>
      ),
    },
    {
      clave: "cargo",
      titulo: "Cargo",
      numerica: true,
      ancho: 130,
      celda: (x) => (Number(x.cargo) ? m(x.cargo) : ""),
    },
    {
      clave: "abono",
      titulo: "Abono",
      numerica: true,
      ancho: 130,
      celda: (x) => (Number(x.abono) ? m(x.abono) : ""),
    },
    {
      clave: "saldo",
      titulo: "Saldo",
      numerica: true,
      ancho: 140,
      celda: (x) => (
        <Text size="sm" fw={600}>
          {m(x.saldo)}
        </Text>
      ),
    },
  ];
  return (
    <Pagina
      titulo="Estado de cuenta"
      descripcion="Movimientos de un cliente en un periodo: facturas, notas de crédito, detracciones, pagos y ajustes."
      acciones={
        <BotonesDescarga
          ruta="/api/v1/reportes/estado-de-cuenta"
          parametros={parametros}
          nombre="estado-de-cuenta"
          deshabilitado={idCliente === null}
        />
      }
    >
      <Group gap="sm" align="flex-end" wrap="wrap">
        <SelectorCliente
          label="Cliente"
          withAsterisk
          soloActivos={false}
          value={filtros.cliente || null}
          onChange={(cliente) => cambiar({ cliente })}
          w={{ base: "100%", sm: 320 }}
        />
        <SegmentedControl
          value={moneda}
          onChange={(valor) => cambiar({ moneda: valor === "PEN" ? null : valor })}
          data={[
            { value: "PEN", label: "Soles" },
            { value: "USD", label: "Dólares" },
          ]}
          aria-label="Moneda"
        />
        <CampoFecha
          label="Desde"
          value={filtros.desde || null}
          onChange={(desde) => cambiar({ desde })}
          w={150}
        />
        <CampoFecha
          label="Hasta"
          value={filtros.hasta || null}
          onChange={(hasta) => cambiar({ hasta })}
          w={150}
        />
      </Group>
      {idCliente === null && (
        <Alert color="blue" icon={<IconInfoCircle />}>
          Elija el cliente para ver su estado de cuenta.
        </Alert>
      )}
      {consulta.isError && (
        <ErrorDeCarga error={consulta.error} alReintentar={() => void consulta.refetch()} />
      )}
      {consulta.data && (
        <>
          <Card>
            <DatosDetalle
              columnas={5}
              datos={[
                {
                  etiqueta: "Periodo",
                  valor: `${formatearFecha(consulta.data.desde)} al ${formatearFecha(consulta.data.hasta)}`,
                },
                { etiqueta: "Saldo inicial", valor: m(consulta.data.saldo_inicial) },
                { etiqueta: "Cargos", valor: m(consulta.data.total_cargos) },
                { etiqueta: "Abonos", valor: m(consulta.data.total_abonos) },
                {
                  etiqueta: "Saldo final",
                  valor: <Text fw={700}>{m(consulta.data.saldo_final)}</Text>,
                },
              ]}
            />
            {Number(consulta.data.detraccion_por_depositar) > 0 && (
              <Text size="sm" c="orange" mt="sm">
                Detracción por depositar del cliente:{" "}
                {formatearMoneda(consulta.data.detraccion_por_depositar, "PEN")}
              </Text>
            )}
          </Card>
          <TablaDatos
            etiqueta="Movimientos del estado de cuenta"
            columnas={columnas}
            filas={consulta.data.movimientos}
            claveFila={(x) => `${x.fecha}-${x.tipo}-${x.documento}-${x.referencia ?? ""}`}
            cargando={false}
            vacio="Sin movimientos en el periodo."
          />
          {consulta.data.pendientes.length > 0 && (
            <Card>
              <Text fw={600} mb="xs">
                Facturas con saldo al cierre
              </Text>
              <Table verticalSpacing={4} aria-label="Facturas pendientes">
                <Table.Tbody>
                  {consulta.data.pendientes.map((p) => (
                    <Table.Tr key={p.numero_comprobante}>
                      <Table.Td fw={600}>{p.numero_comprobante}</Table.Td>
                      <Table.Td>{formatearFecha(p.fecha_emision)}</Table.Td>
                      <Table.Td style={{ textAlign: "right" }}>{m(p.saldo)}</Table.Td>
                      <Table.Td style={{ textAlign: "right" }}>
                        {Number(p.detraccion_por_depositar) > 0
                          ? `+ detracción ${formatearMoneda(p.detraccion_por_depositar, "PEN")}`
                          : ""}
                      </Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            </Card>
          )}
        </>
      )}
    </Pagina>
  );
}
