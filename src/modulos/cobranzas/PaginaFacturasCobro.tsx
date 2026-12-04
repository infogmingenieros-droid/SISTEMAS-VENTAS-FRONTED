import { Anchor, Badge, Group, SegmentedControl, Switch, Text, Tooltip } from "@mantine/core";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import type { CobranzaSalida } from "@/api/esquema";
import { CampoFecha, SelectorCliente } from "@/diseno/campos";
import { TAMANO_PAGINA, useFiltrosUrl } from "@/diseno/filtros";
import { Pagina } from "@/diseno/Pagina";
import { type ColumnaTabla, TablaDatos } from "@/diseno/TablaDatos";
import { TextoRecortado } from "@/diseno/TextoRecortado";
import {
  consultasCobranzas,
  ESTADOS_COBRANZA,
  type EstadoCobranza,
} from "@/modulos/cobranzas/consultas";
import { formatearFecha, formatearMoneda } from "@/utilidades/formato";

export function InsigniaCobranza({
  cobranza,
}: {
  cobranza: Pick<CobranzaSalida, "estado" | "diferencia_en_tolerancia">;
}) {
  const estado = ESTADOS_COBRANZA[cobranza.estado];
  return (
    <Group gap={4}>
      <Badge color={estado.color} variant="light" radius="sm">
        {estado.etiqueta}
      </Badge>
      {cobranza.diferencia_en_tolerancia && (
        <Tooltip label="La diferencia está dentro de la tolerancia: se cierra con un ajuste de redondeo.">
          <Badge color="blue" variant="dot" radius="sm">
            En tolerancia
          </Badge>
        </Tooltip>
      )}
    </Group>
  );
}

const COLUMNAS: ColumnaTabla<CobranzaSalida>[] = [
  {
    clave: "factura",
    titulo: "Factura",
    ancho: 150,
    celda: (c) => (
      <div>
        <Anchor component={Link} to={`/cobranzas/facturas/${c.id_comprobante}`} fw={600}>
          {c.numero_comprobante}
        </Anchor>
        <Text size="xs" c="dimmed">
          {formatearFecha(c.fecha_emision)}
        </Text>
      </div>
    ),
  },
  {
    clave: "cliente",
    titulo: "Cliente",
    celda: (c) => <TextoRecortado texto={c.cliente_razon_social} lineas={2} />,
  },
  {
    clave: "neto",
    titulo: "Neto por cobrar",
    numerica: true,
    visibleDesde: "lg",
    ancho: 150,
    celda: (c) => formatearMoneda(c.importe_neto, c.moneda),
  },
  {
    clave: "pagado",
    titulo: "Pagado",
    numerica: true,
    visibleDesde: "md",
    ancho: 140,
    celda: (c) => formatearMoneda(c.pagado, c.moneda),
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
    clave: "estado",
    titulo: "Estado",
    ancho: 200,
    celda: (c) => <InsigniaCobranza cobranza={c} />,
  },
];

/** Saldo único de cada factura: total − notas − detracción del cliente − pagos ∓ ajustes. */
export function PaginaFacturasCobro() {
  const { filtros, desplazamiento, cambiar, irADesplazamiento } = useFiltrosUrl([
    "estado",
    "cliente",
    "moneda",
    "todas",
    "desde",
    "hasta",
  ] as const);
  const consulta = useQuery(
    consultasCobranzas.facturas({
      estado: (filtros.estado || undefined) as EstadoCobranza | undefined,
      idCliente: filtros.cliente ? Number(filtros.cliente) : undefined,
      moneda: filtros.moneda,
      conSaldo: filtros.todas === "si" ? undefined : true,
      desde: filtros.desde,
      hasta: filtros.hasta,
      desplazamiento,
    }),
  );
  return (
    <Pagina
      titulo="Facturas por cobrar"
      descripcion="Saldo único de cada factura, con la detracción que corresponde al cliente y los ajustes aprobados."
    >
      <Group gap="sm" align="flex-end" wrap="wrap">
        <SegmentedControl
          value={filtros.estado}
          onChange={(estado) => cambiar({ estado })}
          data={[
            { value: "", label: "Todas" },
            { value: "SIN_PAGO", label: "Sin pago" },
            { value: "PARCIAL", label: "Parcial" },
            { value: "SOBREPAGADA", label: "Sobrepagadas" },
          ]}
          aria-label="Estado de cobranza"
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
        <SelectorCliente
          aria-label="Cliente"
          placeholder="Todos los clientes"
          soloActivos={false}
          value={filtros.cliente || null}
          onChange={(cliente) => cambiar({ cliente })}
          w={{ base: "100%", sm: 280 }}
        />
        <CampoFecha
          aria-label="Emitidas desde"
          placeholder="Desde"
          value={filtros.desde || null}
          onChange={(desde) => cambiar({ desde })}
          w={140}
        />
        <CampoFecha
          aria-label="Emitidas hasta"
          placeholder="Hasta"
          value={filtros.hasta || null}
          onChange={(hasta) => cambiar({ hasta })}
          w={140}
        />
        <Switch
          label="Incluir pagadas"
          checked={filtros.todas === "si"}
          onChange={(e) => cambiar({ todas: e.currentTarget.checked ? "si" : null })}
        />
      </Group>
      <TablaDatos
        etiqueta="Facturas por cobrar"
        columnas={COLUMNAS}
        filas={consulta.data?.items}
        claveFila={(c) => c.id_comprobante}
        cargando={consulta.isPending}
        error={consulta.error}
        alReintentar={() => void consulta.refetch()}
        vacio="No hay facturas con saldo con estos filtros."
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
