import { Anchor, Group, SegmentedControl, Stack, Text } from "@mantine/core";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import { api, resultado } from "@/api/cliente";
import type { ClienteCartera, FacturaCartera } from "@/api/esquema";
import { CampoFecha, SelectorCliente } from "@/diseno/campos";
import { useFiltrosUrl } from "@/diseno/filtros";
import { Pagina } from "@/diseno/Pagina";
import { type ColumnaTabla, TablaDatos } from "@/diseno/TablaDatos";
import { TextoRecortado } from "@/diseno/TextoRecortado";
import { GraficoAntiguedad } from "@/modulos/inicio/graficos";
import { BotonesDescarga } from "@/modulos/reportes/descargar";
import { formatearEntero, formatearFecha, formatearMoneda, hoyEnLima } from "@/utilidades/formato";

const POR_CLIENTE: ColumnaTabla<ClienteCartera>[] = [
  {
    clave: "cliente",
    titulo: "Cliente",
    celda: (c) => (
      <div>
        <Text size="sm">{c.cliente_razon_social}</Text>
        <Text size="xs" c="dimmed">
          {c.cliente_numero_documento}
        </Text>
      </div>
    ),
  },
  {
    clave: "facturas",
    titulo: "Facturas",
    numerica: true,
    ancho: 90,
    celda: (c) => formatearEntero(c.facturas),
  },
  {
    clave: "saldo",
    titulo: "Saldo",
    numerica: true,
    ancho: 140,
    celda: (c) => (
      <Text size="sm" fw={700}>
        {formatearMoneda(c.saldo, c.moneda)}
      </Text>
    ),
  },
  {
    clave: "vencido",
    titulo: "Vencido",
    numerica: true,
    ancho: 140,
    celda: (c) => formatearMoneda(c.vencido, c.moneda),
  },
  {
    clave: "atraso",
    titulo: "Atraso máx.",
    numerica: true,
    ancho: 110,
    visibleDesde: "md",
    celda: (c) => `${formatearEntero(c.dias_de_atraso)} días`,
  },
];

const POR_FACTURA: ColumnaTabla<FacturaCartera>[] = [
  {
    clave: "factura",
    titulo: "Factura",
    ancho: 150,
    celda: (f) => (
      <Anchor component={Link} to={`/cobranzas/facturas/${f.id_comprobante}`} fw={600}>
        {f.numero_comprobante}
      </Anchor>
    ),
  },
  {
    clave: "cliente",
    titulo: "Cliente",
    celda: (f) => <TextoRecortado texto={f.cliente_razon_social} lineas={1} />,
  },
  {
    clave: "emision",
    titulo: "Emisión",
    ancho: 110,
    visibleDesde: "md",
    celda: (f) => formatearFecha(f.fecha_emision),
  },
  {
    clave: "vencimiento",
    titulo: "Próximo venc.",
    ancho: 120,
    visibleDesde: "lg",
    celda: (f) => formatearFecha(f.proximo_vencimiento),
  },
  {
    clave: "saldo",
    titulo: "Saldo",
    numerica: true,
    ancho: 140,
    celda: (f) => (
      <Text size="sm" fw={700}>
        {formatearMoneda(f.saldo, f.moneda)}
      </Text>
    ),
  },
  {
    clave: "atraso",
    titulo: "Atraso",
    numerica: true,
    ancho: 100,
    celda: (f) =>
      f.dias_de_atraso > 0 ? (
        <Text size="sm" c="red">
          {formatearEntero(f.dias_de_atraso)} días
        </Text>
      ) : (
        "Al día"
      ),
  },
];

/** Cartera por cobrar a una fecha de corte, con su antigüedad por tramos. */
export function PaginaCuentasPorCobrar() {
  const { filtros, cambiar } = useFiltrosUrl(["corte", "cliente", "moneda", "agrupar"] as const);
  const corte = filtros.corte || hoyEnLima();
  const agrupar = (filtros.agrupar || "CLIENTE") as "CLIENTE" | "FACTURA";
  const parametros = {
    corte,
    id_contratante: filtros.cliente ? Number(filtros.cliente) : undefined,
    moneda: filtros.moneda || undefined,
    agrupar,
  };
  const consulta = useQuery({
    queryKey: ["reportes", "cartera", parametros],
    queryFn: ({ signal }) =>
      resultado(
        api.GET("/api/v1/reportes/cuentas-por-cobrar", {
          params: { query: { ...parametros, formato: "json" } },
          signal,
        }),
      ),
  });
  return (
    <Pagina
      titulo="Cuentas por cobrar"
      descripcion="Saldo de cada cliente o factura a la fecha de corte y su antigüedad (por vencer, 1–30, 31–60… más de 360 días)."
      acciones={
        <BotonesDescarga
          ruta="/api/v1/reportes/cuentas-por-cobrar"
          parametros={parametros}
          nombre={`cuentas-por-cobrar-${corte}`}
        />
      }
    >
      <Group gap="sm" align="flex-end" wrap="wrap">
        <CampoFecha
          label="Fecha de corte"
          value={corte}
          onChange={(valor) => cambiar({ corte: valor })}
          clearable={false}
          maxDate={hoyEnLima()}
          w={160}
        />
        <SelectorCliente
          label="Cliente"
          placeholder="Todos"
          soloActivos={false}
          value={filtros.cliente || null}
          onChange={(cliente) => cambiar({ cliente })}
          w={{ base: "100%", sm: 300 }}
        />
        <SegmentedControl
          value={filtros.moneda}
          onChange={(moneda) => cambiar({ moneda })}
          data={[
            { value: "", label: "Ambas" },
            { value: "PEN", label: "Soles" },
            { value: "USD", label: "Dólares" },
          ]}
          aria-label="Moneda"
        />
        <SegmentedControl
          value={agrupar}
          onChange={(valor) => cambiar({ agrupar: valor === "CLIENTE" ? null : valor })}
          data={[
            { value: "CLIENTE", label: "Por cliente" },
            { value: "FACTURA", label: "Por factura" },
          ]}
          aria-label="Agrupar"
        />
      </Group>
      <Stack>
        {consulta.data && consulta.data.totales.length > 0 && (
          <GraficoAntiguedad totales={consulta.data.totales} />
        )}
        {agrupar === "CLIENTE" ? (
          <TablaDatos
            etiqueta="Cartera por cliente"
            columnas={POR_CLIENTE}
            filas={consulta.data?.clientes}
            claveFila={(c) => `${c.id_contratante}-${c.moneda}`}
            cargando={consulta.isPending}
            error={consulta.error}
            alReintentar={() => void consulta.refetch()}
            vacio="Sin saldos por cobrar a la fecha."
          />
        ) : (
          <TablaDatos
            etiqueta="Cartera por factura"
            columnas={POR_FACTURA}
            filas={consulta.data?.facturas}
            claveFila={(f) => f.id_comprobante}
            cargando={consulta.isPending}
            error={consulta.error}
            alReintentar={() => void consulta.refetch()}
            vacio="Sin saldos por cobrar a la fecha."
          />
        )}
      </Stack>
    </Pagina>
  );
}
