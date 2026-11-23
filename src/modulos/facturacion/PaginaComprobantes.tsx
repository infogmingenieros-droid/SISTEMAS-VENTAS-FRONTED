import { Anchor, Badge, Group, NumberInput, SegmentedControl, Text } from "@mantine/core";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import type { ComprobanteResumen } from "@/api/esquema";
import { CampoFecha, SelectorCliente } from "@/diseno/campos";
import { TAMANO_PAGINA, useFiltrosUrl } from "@/diseno/filtros";
import { Pagina } from "@/diseno/Pagina";
import { type ColumnaTabla, TablaDatos } from "@/diseno/TablaDatos";
import { consultasFacturacion } from "@/modulos/facturacion/consultas";
import { formatearFecha, formatearMoneda } from "@/utilidades/formato";

const COLUMNAS: ColumnaTabla<ComprobanteResumen>[] = [
  {
    clave: "numero",
    titulo: "Comprobante",
    ancho: 150,
    celda: (c) => (
      <Anchor component={Link} to={`/comprobantes/${c.id_comprobante}`} fw={600}>
        {c.numero_comprobante}
      </Anchor>
    ),
  },
  {
    clave: "tipo",
    titulo: "Tipo",
    ancho: 110,
    celda: (c) => (
      <Badge variant="outline" radius="sm" color={c.codigo_sunat === "01" ? "verde" : "orange"}>
        {c.codigo_sunat === "01" ? "Factura" : "Nota de crédito"}
      </Badge>
    ),
  },
  { clave: "fecha", titulo: "Emisión", ancho: 110, celda: (c) => formatearFecha(c.fecha_emision) },
  {
    clave: "cliente",
    titulo: "Cliente",
    celda: (c) => (
      <div>
        <Text size="sm" lineClamp={1}>
          {c.cliente_razon_social}
        </Text>
        <Text size="xs" c="dimmed">
          {c.cliente_numero_documento}
        </Text>
      </div>
    ),
  },
  {
    clave: "valor",
    titulo: "Valor de venta",
    numerica: true,
    visibleDesde: "lg",
    ancho: 150,
    celda: (c) => formatearMoneda(c.valor_venta, c.moneda),
  },
  {
    clave: "total",
    titulo: "Total",
    numerica: true,
    ancho: 150,
    celda: (c) => formatearMoneda(c.total, c.moneda),
  },
];

/** Facturas y notas de crédito emitidas (desde la serie E001), con sus filtros en la dirección. */
export function PaginaComprobantes() {
  const { filtros, desplazamiento, cambiar, irADesplazamiento } = useFiltrosUrl([
    "tipo",
    "cliente",
    "desde",
    "hasta",
    "numero",
  ] as const);
  const consulta = useQuery(
    consultasFacturacion.comprobantes({
      tipo: (filtros.tipo || undefined) as "01" | "07" | undefined,
      idCliente: filtros.cliente ? Number(filtros.cliente) : undefined,
      desde: filtros.desde,
      hasta: filtros.hasta,
      correlativo: filtros.numero ? Number(filtros.numero) : undefined,
      desplazamiento,
    }),
  );
  return (
    <Pagina
      titulo="Comprobantes"
      descripcion="Facturas y notas de crédito emitidas, con su detalle, detracción, cuotas y enlaces a SUNAT."
    >
      <Group gap="sm" align="flex-end" wrap="wrap">
        <SegmentedControl
          value={filtros.tipo}
          onChange={(tipo) => cambiar({ tipo })}
          data={[
            { value: "", label: "Todos" },
            { value: "01", label: "Facturas" },
            { value: "07", label: "Notas de crédito" },
          ]}
          aria-label="Tipo de comprobante"
        />
        <NumberInput
          aria-label="Número"
          placeholder="N.° (p. ej. 325)"
          hideControls
          min={1}
          w={150}
          value={filtros.numero}
          onChange={(numero) => cambiar({ numero: numero === "" ? null : String(numero) })}
        />
        <SelectorCliente
          aria-label="Cliente"
          placeholder="Todos los clientes"
          soloActivos={false}
          value={filtros.cliente || null}
          onChange={(cliente) => cambiar({ cliente })}
          w={{ base: "100%", sm: 300 }}
        />
        <CampoFecha
          aria-label="Desde"
          placeholder="Desde"
          value={filtros.desde || null}
          onChange={(desde) => cambiar({ desde })}
          w={150}
        />
        <CampoFecha
          aria-label="Hasta"
          placeholder="Hasta"
          value={filtros.hasta || null}
          onChange={(hasta) => cambiar({ hasta })}
          w={150}
        />
      </Group>
      <TablaDatos
        etiqueta="Comprobantes"
        columnas={COLUMNAS}
        filas={consulta.data?.items}
        claveFila={(c) => c.id_comprobante}
        cargando={consulta.isPending}
        error={consulta.error}
        alReintentar={() => void consulta.refetch()}
        paginacion={
          consulta.data && {
            total: consulta.data.total,
            limite: TAMANO_PAGINA,
            desplazamiento,
            alCambiar: irADesplazamiento,
          }
        }
      />
    </Pagina>
  );
}
