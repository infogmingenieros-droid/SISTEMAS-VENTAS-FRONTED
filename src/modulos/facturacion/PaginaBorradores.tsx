import { Anchor, Badge, Button, Group, SegmentedControl, Stack, Text } from "@mantine/core";
import { IconFilePlus, IconReceiptRefund } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import type { BorradorResumen } from "@/api/esquema";
import { SelectorCliente } from "@/diseno/campos";
import { TAMANO_PAGINA, useFiltrosUrl } from "@/diseno/filtros";
import { Pagina } from "@/diseno/Pagina";
import { type ColumnaTabla, TablaDatos } from "@/diseno/TablaDatos";
import {
  consultasFacturacion,
  ESTADOS_BORRADOR,
  type EstadoBorrador,
  type TipoBorrador,
} from "@/modulos/facturacion/consultas";
import { usePermisos } from "@/sesion/permisos";
import { formatearFechaHora, formatearMoneda } from "@/utilidades/formato";

const COLUMNAS: ColumnaTabla<BorradorResumen>[] = [
  {
    clave: "borrador",
    titulo: "Borrador",
    ancho: 130,
    celda: (b) => (
      <Anchor component={Link} to={`/borradores/${b.id_borrador}`} fw={600}>
        N.° {b.id_borrador}
      </Anchor>
    ),
  },
  {
    clave: "tipo",
    titulo: "Tipo",
    ancho: 150,
    celda: (b) => (
      <Stack gap={4} align="flex-start">
        <Badge variant="outline" radius="sm" color={b.tipo === "FACTURA" ? "verde" : "orange"}>
          {b.tipo === "FACTURA" ? "Factura" : "Nota de crédito"}
        </Badge>
        {b.correccion_de && (
          <Badge variant="light" radius="sm" color="yellow">
            Corrige {b.correccion_de}
          </Badge>
        )}
      </Stack>
    ),
  },
  {
    clave: "cliente",
    titulo: "Cliente",
    celda: (b) => (
      <div>
        <Text size="sm">{b.cliente.nombre_empresa}</Text>
        <Text size="xs" c="dimmed">
          {b.cliente.nro_documento}
        </Text>
      </div>
    ),
  },
  {
    clave: "total",
    titulo: "Total estimado",
    numerica: true,
    ancho: 150,
    celda: (b) => formatearMoneda(b.total_estimado, b.moneda),
  },
  {
    clave: "estado",
    titulo: "Estado",
    ancho: 120,
    celda: (b) => (
      <Badge color={ESTADOS_BORRADOR[b.estado].color} variant="light" radius="sm">
        {ESTADOS_BORRADOR[b.estado].etiqueta}
      </Badge>
    ),
  },
  {
    clave: "creado",
    titulo: "Creado",
    visibleDesde: "md",
    ancho: 170,
    celda: (b) => formatearFechaHora(b.creado_en),
  },
];

/** Comprobantes en preparación: Ventas los arma y Contabilidad los emite. */
export function PaginaBorradores() {
  const { tiene } = usePermisos();
  const { filtros, desplazamiento, cambiar, irADesplazamiento } = useFiltrosUrl([
    "estado",
    "tipo",
    "cliente",
  ] as const);
  const estado = (filtros.estado || "BORRADOR") as EstadoBorrador | "TODOS";
  const consulta = useQuery(
    consultasFacturacion.borradores({
      estado: estado === "TODOS" ? undefined : estado,
      tipo: (filtros.tipo || undefined) as TipoBorrador | undefined,
      idCliente: filtros.cliente ? Number(filtros.cliente) : undefined,
      desplazamiento,
    }),
  );
  return (
    <Pagina
      titulo="Borradores"
      descripcion="Facturas y notas de crédito en preparación, antes de su numeración y emisión."
      acciones={
        tiene("comprobantes:borrador") && (
          <>
            <Button
              variant="default"
              leftSection={<IconReceiptRefund size={18} />}
              component={Link}
              to="/borradores/nuevo?tipo=NOTA_CREDITO"
            >
              Nota de crédito
            </Button>
            <Button
              leftSection={<IconFilePlus size={18} />}
              component={Link}
              to="/borradores/nuevo?tipo=FACTURA"
            >
              Nueva factura
            </Button>
          </>
        )
      }
    >
      <Group gap="sm" align="flex-end" wrap="wrap">
        <SegmentedControl
          value={estado}
          onChange={(valor) => cambiar({ estado: valor === "BORRADOR" ? null : valor })}
          data={[
            { value: "BORRADOR", label: "Por emitir" },
            { value: "EMITIDO", label: "Emitidos" },
            { value: "DESCARTADO", label: "Descartados" },
            { value: "TODOS", label: "Todos" },
          ]}
          aria-label="Estado"
        />
        <SegmentedControl
          value={filtros.tipo}
          onChange={(tipo) => cambiar({ tipo })}
          data={[
            { value: "", label: "Ambos" },
            { value: "FACTURA", label: "Facturas" },
            { value: "NOTA_CREDITO", label: "Notas" },
          ]}
          aria-label="Tipo"
        />
        <SelectorCliente
          aria-label="Cliente"
          placeholder="Todos los clientes"
          soloActivos={false}
          value={filtros.cliente || null}
          onChange={(cliente) => cambiar({ cliente })}
          w={{ base: "100%", sm: 320 }}
        />
      </Group>
      <TablaDatos
        etiqueta="Borradores"
        columnas={COLUMNAS}
        filas={consulta.data?.items}
        claveFila={(b) => b.id_borrador}
        cargando={consulta.isPending}
        error={consulta.error}
        alReintentar={() => void consulta.refetch()}
        vacio="No hay borradores con estos filtros."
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
