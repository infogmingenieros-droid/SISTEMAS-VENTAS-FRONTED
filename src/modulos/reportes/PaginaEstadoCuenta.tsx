import {
  Alert,
  Badge,
  Box,
  Button,
  Card,
  Group,
  SegmentedControl,
  SimpleGrid,
  Stack,
  Table,
  Text,
} from "@mantine/core";
import { IconArrowRight, IconInfoCircle } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import { api, resultado } from "@/api/cliente";
import type { EstadoDeCuenta, MovimientoCuenta } from "@/api/esquema";
import { AtajosPeriodo, rangoDe } from "@/diseno/AtajosPeriodo";
import { CampoFecha, SelectorCliente } from "@/diseno/campos";
import { ErrorDeCarga } from "@/diseno/ErrorDeCarga";
import { useFiltrosUrl } from "@/diseno/filtros";
import { Pagina } from "@/diseno/Pagina";
import { type ColumnaTabla, TablaDatos } from "@/diseno/TablaDatos";
import { TextoRecortado } from "@/diseno/TextoRecortado";
import { BotonesDescarga } from "@/modulos/reportes/descargar";
import { usePermisos } from "@/sesion/permisos";
import { comparar } from "@/utilidades/decimal";
import { formatearFecha, formatearMoneda, hoyEnLima } from "@/utilidades/formato";

const TIPOS: Record<string, { etiqueta: string; color: string }> = {
  FACTURA: { etiqueta: "Factura", color: "verde" },
  NOTA_CREDITO: { etiqueta: "Nota de crédito", color: "orange" },
  DETRACCION: { etiqueta: "Detracción", color: "grape" },
  PAGO: { etiqueta: "Pago", color: "blue" },
  AJUSTE: { etiqueta: "Ajuste", color: "gray" },
};

/** Una cifra del resumen: etiqueta, monto y, si se indica, un color semántico. */
function Cifra({
  etiqueta,
  valor,
  detalle,
  color,
  destacada = false,
}: {
  etiqueta: string;
  valor: string;
  detalle?: string;
  color?: string;
  destacada?: boolean;
}) {
  return (
    <div className={destacada ? "gm-cifra-destacada" : undefined}>
      <Text size="xs" c="dimmed" fw={600} tt="uppercase" lts={0.4}>
        {etiqueta}
      </Text>
      <Text fz={destacada ? 26 : 20} fw={700} ff="heading" c={color} className="gm-numero" mt={2}>
        {valor}
      </Text>
      {detalle && (
        <Text size="xs" c="dimmed">
          {detalle}
        </Text>
      )}
    </div>
  );
}

/** Resumen del periodo: saldo inicial + cargos − abonos = saldo final (con color semántico). */
function ResumenCuenta({
  datos,
  moneda,
  enlaceCliente,
}: {
  datos: EstadoDeCuenta;
  moneda: string;
  enlaceCliente?: string;
}) {
  const m = (valor: string) => formatearMoneda(valor, moneda);
  const signo = comparar(datos.saldo_final, 0);
  const final =
    signo === 1
      ? { color: "red", detalle: "Por cobrar al cliente" }
      : signo === -1
        ? { color: "blue", detalle: "A favor del cliente" }
        : { color: "verde", detalle: "Sin saldo pendiente" };
  return (
    <Card>
      <Group justify="space-between" align="flex-start" mb="md" gap="sm">
        <div>
          <Text fw={600}>{datos.cliente_razon_social}</Text>
          <Text size="sm" c="dimmed">
            RUC {datos.cliente_numero_documento} · del {formatearFecha(datos.desde)} al{" "}
            {formatearFecha(datos.hasta)} · {moneda === "USD" ? "dólares" : "soles"}
          </Text>
        </div>
        {enlaceCliente && (
          <Button
            component={Link}
            to={enlaceCliente}
            variant="light"
            size="xs"
            rightSection={<IconArrowRight size={14} />}
          >
            Ver ficha del cliente
          </Button>
        )}
      </Group>
      <SimpleGrid cols={{ base: 1, xs: 2, md: 4 }} spacing="lg" verticalSpacing="md">
        <Cifra
          etiqueta="Saldo inicial"
          valor={m(datos.saldo_inicial)}
          detalle="Antes del periodo"
        />
        <Cifra etiqueta="Cargos" valor={`+ ${m(datos.total_cargos)}`} detalle="Aumentan el saldo" />
        <Cifra etiqueta="Abonos" valor={`− ${m(datos.total_abonos)}`} detalle="Reducen el saldo" />
        <Cifra
          etiqueta="Saldo final"
          valor={m(datos.saldo_final)}
          detalle={final.detalle}
          color={final.color}
          destacada
        />
      </SimpleGrid>
      {comparar(datos.detraccion_por_depositar, 0) === 1 && (
        <Alert color="orange" variant="light" mt="md" icon={<IconInfoCircle />}>
          Detracción por depositar del cliente:{" "}
          <strong className="gm-numero">
            {formatearMoneda(datos.detraccion_por_depositar, "PEN")}
          </strong>{" "}
          (se deposita en el Banco de la Nación; no forma parte del saldo).
        </Alert>
      )}
    </Card>
  );
}

/** Estado de cuenta de un cliente: cargos, abonos y saldo, con la detracción por depositar. */
export function PaginaEstadoCuenta() {
  const { tiene } = usePermisos();
  const { filtros, cambiar } = useFiltrosUrl(["cliente", "moneda", "desde", "hasta"] as const);
  const moneda = filtros.moneda || "PEN";
  const idCliente = filtros.cliente ? Number(filtros.cliente) : null;
  // Mismo periodo por defecto que el backend (del 1 de enero a hoy), visible en los campos.
  const porDefecto = rangoDe("este-anio");
  const desde = filtros.desde || porDefecto.desde;
  const hasta = filtros.hasta || porDefecto.hasta;
  const parametros = { id_contratante: idCliente ?? undefined, moneda, desde, hasta };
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
      ancho: 160,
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
      celda: (x) => (comparar(x.cargo, 0) ? m(x.cargo) : ""),
    },
    {
      clave: "abono",
      titulo: "Abono",
      numerica: true,
      ancho: 130,
      celda: (x) => (comparar(x.abono, 0) ? m(x.abono) : ""),
    },
    {
      clave: "saldo",
      titulo: "Saldo",
      numerica: true,
      ancho: 140,
      celda: (x) => (
        <Text size="sm" fw={600} className="gm-numero">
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
          w={{ base: "100%", sm: 300 }}
        />
        <Stack gap={4}>
          <Text component="span" size="sm" fw={500} aria-hidden>
            Moneda
          </Text>
          <SegmentedControl
            value={moneda}
            onChange={(valor) => cambiar({ moneda: valor === "PEN" ? null : valor })}
            data={[
              { value: "PEN", label: "Soles" },
              { value: "USD", label: "Dólares" },
            ]}
            aria-label="Moneda"
          />
        </Stack>
        <CampoFecha
          label="Desde"
          clearable={false}
          maxDate={hasta}
          value={desde}
          onChange={(valor) => cambiar({ desde: valor })}
          w={140}
        />
        <CampoFecha
          label="Hasta"
          clearable={false}
          maxDate={hoyEnLima()}
          value={hasta}
          onChange={(valor) => cambiar({ hasta: valor })}
          w={140}
        />
        <Box pb={6}>
          <AtajosPeriodo
            atajos={["este-anio", "ultimos-90", "historico"]}
            desde={desde}
            hasta={hasta}
            alElegir={(rango) =>
              cambiar(
                rango.desde === porDefecto.desde && rango.hasta === porDefecto.hasta
                  ? { desde: null, hasta: null }
                  : rango,
              )
            }
          />
        </Box>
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
          <ResumenCuenta
            datos={consulta.data}
            moneda={moneda}
            enlaceCliente={
              tiene("clientes:leer") ? `/clientes/${consulta.data.id_contratante}` : undefined
            }
          />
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
                      <Table.Td fw={600} className="gm-numero">
                        {p.numero_comprobante}
                      </Table.Td>
                      <Table.Td>{formatearFecha(p.fecha_emision)}</Table.Td>
                      <Table.Td style={{ textAlign: "right" }} className="gm-numero">
                        {m(p.saldo)}
                      </Table.Td>
                      <Table.Td style={{ textAlign: "right" }} className="gm-numero">
                        {comparar(p.detraccion_por_depositar, 0) === 1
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
