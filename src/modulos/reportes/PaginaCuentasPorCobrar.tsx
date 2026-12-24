import {
  Anchor,
  Checkbox,
  Group,
  SegmentedControl,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
} from "@mantine/core";
import {
  IconAlertTriangle,
  IconFileInvoice,
  IconReportMoney,
  IconUsers,
} from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import { api, resultado } from "@/api/cliente";
import type { ClienteCartera, FacturaCartera, TotalCartera } from "@/api/esquema";
import { consultasReferencia } from "@/api/referencias";
import { CampoFecha, SelectorCliente } from "@/diseno/campos";
import { useFiltrosUrl } from "@/diseno/filtros";
import { Pagina } from "@/diseno/Pagina";
import { type ColumnaTabla, TablaDatos } from "@/diseno/TablaDatos";
import { TextoRecortado } from "@/diseno/TextoRecortado";
import { GraficoAntiguedad } from "@/modulos/inicio/graficos";
import { Indicador } from "@/modulos/inicio/Indicador";
import { BotonesDescarga } from "@/modulos/reportes/descargar";
import { usePermisos } from "@/sesion/permisos";
import { comparar, restar } from "@/utilidades/decimal";
import {
  formatearEntero,
  formatearFecha,
  formatearMoneda,
  formatearPorcentaje,
  hoyEnLima,
  plural,
} from "@/utilidades/formato";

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
      <Text size="sm" fw={700} className="gm-numero">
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
      <Anchor
        component={Link}
        to={`/cobranzas/facturas/${f.id_comprobante}`}
        fw={600}
        className="gm-numero"
      >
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
      <Text size="sm" fw={700} className="gm-numero">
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
        <Text size="sm" c="red" className="gm-numero">
          {formatearEntero(f.dias_de_atraso)} días
        </Text>
      ) : (
        "Al día"
      ),
  },
];

/** Una cifra por moneda (soles y dólares no se suman). */
function PorMoneda({ totales, campo }: { totales: TotalCartera[]; campo: "saldo" | "vencido" }) {
  if (totales.length === 0) {
    return <>{formatearMoneda(0)}</>;
  }
  return (
    <Stack gap={0}>
      {totales.map((t) => (
        <span key={t.moneda}>{formatearMoneda(t[campo], t.moneda)}</span>
      ))}
    </Stack>
  );
}

/** Factura cuya diferencia está dentro de la tolerancia de Contabilidad (no es deuda real). */
function enTolerancia(f: FacturaCartera, tolerancias: Map<string, string>): boolean {
  const tolerancia = tolerancias.get(f.moneda);
  if (tolerancia === undefined || comparar(f.saldo, 0) === 0) {
    return false;
  }
  const absoluto = comparar(f.saldo, 0) === -1 ? (restar(0, f.saldo) ?? f.saldo) : f.saldo;
  return comparar(absoluto, tolerancia) !== 1;
}

/** Cartera por cobrar a una fecha de corte, con su antigüedad por tramos. */
export function PaginaCuentasPorCobrar() {
  const { tiene } = usePermisos();
  const { filtros, cambiar } = useFiltrosUrl([
    "corte",
    "cliente",
    "moneda",
    "agrupar",
    "tolerancia",
  ] as const);
  const corte = filtros.corte || hoyEnLima();
  const agrupar = (filtros.agrupar || "CLIENTE") as "CLIENTE" | "FACTURA";
  const consultaParametros = {
    corte,
    id_contratante: filtros.cliente ? Number(filtros.cliente) : undefined,
    moneda: filtros.moneda || undefined,
  };
  // El JSON trae clientes y facturas a la vez: «agrupar» solo cambia la vista y la descarga.
  const consulta = useQuery({
    queryKey: ["reportes", "cartera", consultaParametros],
    queryFn: ({ signal }) =>
      resultado(
        api.GET("/api/v1/reportes/cuentas-por-cobrar", {
          params: { query: { ...consultaParametros, formato: "json" } },
          signal,
        }),
      ),
  });
  const parametrosNegocio = useQuery(consultasReferencia.parametros());
  const tolerancias = new Map(
    (parametrosNegocio.data ?? [])
      .filter((p) => p.codigo.startsWith("TOLERANCIA_CONTABILIDAD_"))
      .map((p) => [p.codigo.replace("TOLERANCIA_CONTABILIDAD_", ""), String(p.valor)] as const),
  );
  const datos = consulta.data;
  const facturas = datos?.facturas ?? [];
  const toleradas =
    tolerancias.size > 0 ? facturas.filter((f) => enTolerancia(f, tolerancias)) : [];
  const excluir = filtros.tolerancia === "excluir" && toleradas.length > 0;
  const visibles = excluir ? facturas.filter((f) => !toleradas.includes(f)) : facturas;
  const clientes = new Set((datos?.clientes ?? []).map((c) => c.id_contratante)).size;
  const cantidad = (datos?.totales ?? []).reduce((suma, t) => suma + t.facturas, 0);

  return (
    <Pagina
      titulo="Cuentas por cobrar"
      descripcion="Saldo de cada cliente o factura a la fecha de corte y su antigüedad (por vencer, 1–30, 31–60… más de 360 días)."
      acciones={
        <BotonesDescarga
          ruta="/api/v1/reportes/cuentas-por-cobrar"
          parametros={{ ...consultaParametros, agrupar }}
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
          placeholder="Todos los clientes"
          soloActivos={false}
          value={filtros.cliente || null}
          onChange={(cliente) => cambiar({ cliente })}
          w={{ base: "100%", sm: 320 }}
        />
        <SegmentedControl
          value={filtros.moneda}
          onChange={(moneda) => cambiar({ moneda })}
          data={[
            { value: "", label: "Ambas monedas" },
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
      {consulta.isPending && (
        <SimpleGrid cols={{ base: 1, xs: 2, lg: 4 }} spacing="md" aria-busy="true">
          {["saldo", "vencido", "clientes", "facturas"].map((clave) => (
            <Skeleton key={clave} h={118} radius="md" />
          ))}
        </SimpleGrid>
      )}
      {datos && (
        <SimpleGrid cols={{ base: 1, xs: 2, lg: 4 }} spacing="md">
          <Indicador
            titulo="Total por cobrar"
            valor={<PorMoneda totales={datos.totales} campo="saldo" />}
            detalle={`Saldo al ${formatearFecha(datos.corte)}`}
            icono={IconReportMoney}
          />
          <Indicador
            titulo="Vencido"
            valor={<PorMoneda totales={datos.totales} campo="vencido" />}
            detalle={
              datos.totales.length === 0
                ? "Sin deuda vencida."
                : datos.totales
                    .map(
                      (t) =>
                        `${formatearPorcentaje(t.vencido, t.saldo)} del saldo en ${t.moneda === "USD" ? "dólares" : "soles"}`,
                    )
                    .join(" · ")
            }
            icono={IconAlertTriangle}
            color={datos.totales.some((t) => comparar(t.vencido, 0) === 1) ? "red" : "verde"}
          />
          <Indicador
            titulo="Clientes con saldo"
            valor={formatearEntero(clientes)}
            detalle="Con al menos una factura pendiente"
            icono={IconUsers}
            color="blue"
            enlace={tiene("cobranzas:leer") ? "/cobranzas/facturas" : undefined}
            ayuda="Ver las facturas por cobrar"
          />
          <Indicador
            titulo="Facturas"
            valor={formatearEntero(cantidad)}
            detalle={
              toleradas.length > 0
                ? `${plural(toleradas.length, "factura")} con diferencia en tolerancia`
                : "Con saldo a la fecha de corte"
            }
            icono={IconFileInvoice}
            color="cyan"
          />
        </SimpleGrid>
      )}
      <Stack>
        {datos && datos.totales.length > 0 && <GraficoAntiguedad totales={datos.totales} />}
        {agrupar === "FACTURA" && toleradas.length > 0 && (
          <Checkbox
            label={`Excluir las diferencias en tolerancia (${plural(toleradas.length, "factura")})`}
            description="Saldos de céntimos que Contabilidad cierra con un ajuste. Solo cambia esta tabla; los indicadores y la descarga incluyen todo."
            checked={excluir}
            onChange={(e) => cambiar({ tolerancia: e.currentTarget.checked ? "excluir" : null })}
          />
        )}
        {agrupar === "CLIENTE" ? (
          <TablaDatos
            etiqueta="Cartera por cliente"
            columnas={POR_CLIENTE}
            filas={datos?.clientes}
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
            filas={datos ? visibles : undefined}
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
