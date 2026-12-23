import {
  ActionIcon,
  Anchor,
  Badge,
  Button,
  Group,
  Menu,
  NumberInput,
  Tabs,
  Text,
} from "@mantine/core";
import { MonthPickerInput } from "@mantine/dates";
import { IconChevronDown, IconFilePlus, IconReceiptRefund } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import { Link, useNavigate } from "react-router";
import type { ComprobanteResumen } from "@/api/esquema";
import { SelectorCliente } from "@/diseno/campos";
import { TAMANO_PAGINA, useFiltrosUrl } from "@/diseno/filtros";
import { Pagina } from "@/diseno/Pagina";
import { type ColumnaTabla, TablaDatos } from "@/diseno/TablaDatos";
import { TextoRecortado } from "@/diseno/TextoRecortado";
import { ESTADOS_COBRANZA } from "@/modulos/cobranzas/consultas";
import { consultasFacturacion } from "@/modulos/facturacion/consultas";
import { usePermisos } from "@/sesion/permisos";
import { formatearFecha, formatearMoneda } from "@/utilidades/formato";

/** Tipos de documento: la «lista de documentos» de la especificación, como pestañas. */
const TIPOS = [
  { value: "01", label: "Facturas" },
  { value: "07", label: "Notas de crédito" },
  { value: "todos", label: "Todos" },
] as const;

/** Estado de un comprobante en las listas: la cobranza de la factura o «Nota de crédito». */
export function EstadoComprobante({ c }: { c: ComprobanteResumen }) {
  if (c.codigo_sunat === "07") {
    return (
      <Badge variant="outline" radius="sm" color="orange">
        Nota de crédito
      </Badge>
    );
  }
  const estado = c.estado_cobranza ? ESTADOS_COBRANZA[c.estado_cobranza] : null;
  return estado ? (
    <Badge variant="light" radius="sm" color={estado.color}>
      {estado.etiqueta}
    </Badge>
  ) : null;
}

const COLUMNAS: ColumnaTabla<ComprobanteResumen>[] = [
  {
    clave: "numero",
    titulo: "Número",
    ancho: 140,
    celda: (c) => (
      <Anchor
        component={Link}
        to={`/comprobantes/${c.id_comprobante}`}
        fw={600}
        style={{ whiteSpace: "nowrap" }}
      >
        {c.numero_comprobante}
      </Anchor>
    ),
  },
  { clave: "fecha", titulo: "Fecha", ancho: 100, celda: (c) => formatearFecha(c.fecha_emision) },
  {
    clave: "cliente",
    titulo: "Cliente",
    celda: (c) => (
      <div>
        <TextoRecortado texto={c.cliente_razon_social} lineas={1} />
        <Text size="xs" c="dimmed">
          {c.cliente_numero_documento}
        </Text>
      </div>
    ),
  },
  {
    clave: "descripcion",
    titulo: "Descripción",
    visibleDesde: "md",
    celda: (c) => <TextoRecortado texto={c.descripcion} vacio="Sin líneas registradas" />,
  },
  {
    clave: "valor",
    titulo: "Valor de venta",
    numerica: true,
    visibleDesde: "lg",
    ancho: 130,
    celda: (c) => formatearMoneda(c.valor_venta, c.moneda),
  },
  {
    clave: "igv",
    titulo: "IGV",
    numerica: true,
    visibleDesde: "lg",
    ancho: 110,
    celda: (c) => formatearMoneda(c.igv, c.moneda),
  },
  {
    clave: "total",
    titulo: "Total",
    numerica: true,
    ancho: 130,
    celda: (c) => formatearMoneda(c.total, c.moneda),
  },
  { clave: "estado", titulo: "Estado", ancho: 150, celda: (c) => <EstadoComprobante c={c} /> },
];

/** Rango de fechas del mes elegido (YYYY-MM), o sin rango. */
export function rangoDelMes(mes: string): { desde?: string; hasta?: string } {
  if (!/^\d{4}-\d{2}$/.test(mes)) {
    return {};
  }
  const inicio = dayjs(`${mes}-01`);
  return {
    desde: inicio.format("YYYY-MM-DD"),
    hasta: inicio.endOf("month").format("YYYY-MM-DD"),
  };
}

/**
 * Botón dividido para empezar un comprobante: la acción principal sigue a la pestaña elegida
 * (factura o nota de crédito) y el desplegable ofrece ambos tipos. Lleva al flujo de Emisión.
 */
function BotonNuevoComprobante({ nota }: { nota: boolean }) {
  return (
    <Group gap={0} wrap="nowrap">
      <Button
        component={Link}
        to={nota ? "/borradores/nuevo?tipo=NOTA_CREDITO" : "/borradores/nuevo?tipo=FACTURA"}
        leftSection={nota ? <IconReceiptRefund size={18} /> : <IconFilePlus size={18} />}
        style={{ borderStartEndRadius: 0, borderEndEndRadius: 0 }}
      >
        {nota ? "Nueva nota de crédito" : "Nueva factura"}
      </Button>
      <Menu position="bottom-end" width={240} shadow="lg" radius="md">
        <Menu.Target>
          <ActionIcon
            size={36}
            variant="filled"
            aria-label="Elegir el tipo de comprobante"
            style={{
              borderStartStartRadius: 0,
              borderEndStartRadius: 0,
              borderInlineStart: "1px solid rgba(255, 255, 255, 0.35)",
            }}
          >
            <IconChevronDown size={16} />
          </ActionIcon>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Label>Nuevo comprobante</Menu.Label>
          <Menu.Item
            component={Link}
            to="/borradores/nuevo?tipo=FACTURA"
            leftSection={<IconFilePlus size={16} />}
          >
            Factura (01)
          </Menu.Item>
          <Menu.Item
            component={Link}
            to="/borradores/nuevo?tipo=NOTA_CREDITO"
            leftSection={<IconReceiptRefund size={16} />}
          >
            Nota de crédito (07)
          </Menu.Item>
        </Menu.Dropdown>
      </Menu>
    </Group>
  );
}

/**
 * Comprobantes registrados por tipo y mes, como pide la especificación: se elige el tipo de
 * documento, el periodo y se abre la ficha con un clic en la fila.
 */
export function PaginaComprobantes() {
  const navegar = useNavigate();
  const { tiene } = usePermisos();
  const { filtros, desplazamiento, cambiar, irADesplazamiento } = useFiltrosUrl([
    "tipo",
    "cliente",
    "mes",
    "numero",
  ] as const);
  const tipo = (TIPOS.find((t) => t.value === filtros.tipo) ?? TIPOS[0]).value;
  const consulta = useQuery(
    consultasFacturacion.comprobantes({
      tipo: tipo === "todos" ? undefined : tipo,
      idCliente: filtros.cliente ? Number(filtros.cliente) : undefined,
      ...rangoDelMes(filtros.mes),
      correlativo: filtros.numero ? Number(filtros.numero) : undefined,
      desplazamiento,
    }),
  );
  const nuevaNota = tipo === "07";
  return (
    <Pagina
      titulo="Comprobantes"
      descripcion="Facturas y notas de crédito registradas: elija el tipo y el mes, y abra la ficha con un clic."
      acciones={tiene("comprobantes:borrador") && <BotonNuevoComprobante nota={nuevaNota} />}
    >
      <Tabs value={tipo} onChange={(valor) => cambiar({ tipo: valor === "01" ? null : valor })}>
        <Tabs.List>
          {TIPOS.map((t) => (
            <Tabs.Tab key={t.value} value={t.value}>
              {t.label}
            </Tabs.Tab>
          ))}
        </Tabs.List>
      </Tabs>
      <Group gap="sm" align="flex-end" wrap="wrap">
        <MonthPickerInput
          aria-label="Mes"
          placeholder="Todos los meses"
          valueFormat="MMMM YYYY"
          clearable
          maxDate={dayjs().endOf("month").toDate()}
          value={filtros.mes ? `${filtros.mes}-01` : null}
          onChange={(valor) => cambiar({ mes: valor ? dayjs(valor).format("YYYY-MM") : null })}
          w={190}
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
      </Group>
      <TablaDatos
        etiqueta="Comprobantes"
        columnas={COLUMNAS}
        filas={consulta.data?.items}
        claveFila={(c) => c.id_comprobante}
        cargando={consulta.isPending}
        error={consulta.error}
        alReintentar={() => void consulta.refetch()}
        alSeleccionar={(c) => navegar(`/comprobantes/${c.id_comprobante}`)}
        vacio={
          filtros.mes
            ? "No hay comprobantes de este tipo en el mes elegido."
            : "No hay comprobantes que coincidan con la búsqueda."
        }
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
