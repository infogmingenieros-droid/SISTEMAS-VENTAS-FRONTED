import { Anchor, Badge, Card, Group, SegmentedControl, Select, Switch, Text } from "@mantine/core";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import { api, resultado } from "@/api/cliente";
import type { FilaExperiencia } from "@/api/esquema";
import { consultasReferencia } from "@/api/referencias";
import { CampoFecha, SelectorCliente, SelectorLineaServicio } from "@/diseno/campos";
import { DatosDetalle } from "@/diseno/DatosDetalle";
import { useFiltrosUrl } from "@/diseno/filtros";
import { Pagina } from "@/diseno/Pagina";
import { type ColumnaTabla, TablaDatos } from "@/diseno/TablaDatos";
import { TextoRecortado } from "@/diseno/TextoRecortado";
import { BotonesDescarga } from "@/modulos/reportes/descargar";
import { formatearEntero, formatearFecha, formatearMoneda } from "@/utilidades/formato";

const COLUMNAS: ColumnaTabla<FilaExperiencia>[] = [
  { clave: "numero", titulo: "N.°", numerica: true, ancho: 60, celda: (f) => f.numero },
  {
    clave: "cliente",
    titulo: "Contratante",
    celda: (f) => (
      <div>
        <Text size="sm">{f.cliente}</Text>
        <Text size="xs" c="dimmed">
          {f.ruc}
        </Text>
      </div>
    ),
  },
  {
    clave: "objeto",
    titulo: "Objeto",
    visibleDesde: "lg",
    celda: (f) => <TextoRecortado texto={f.objeto} lineas={2} />,
  },
  {
    clave: "comprobante",
    titulo: "Comprobante",
    ancho: 160,
    celda: (f) => (
      <div>
        <Anchor component={Link} to={`/comprobantes/${f.id_comprobante}`} size="sm" fw={600}>
          {f.comprobante}
        </Anchor>
        <Text size="xs" c="dimmed">
          {formatearFecha(f.fecha_emision)}
        </Text>
      </div>
    ),
  },
  {
    clave: "cancelacion",
    titulo: "Cancelación",
    ancho: 130,
    celda: (f) =>
      f.cancelada ? (
        formatearFecha(f.fecha_cancelacion)
      ) : (
        <Badge color="orange" variant="light" radius="sm">
          Saldo {formatearMoneda(f.saldo, f.moneda)}
        </Badge>
      ),
  },
  {
    clave: "monto",
    titulo: "Monto (S/)",
    numerica: true,
    ancho: 140,
    celda: (f) => formatearMoneda(f.monto_soles),
  },
  {
    clave: "acumulado",
    titulo: "Acumulado (S/)",
    numerica: true,
    ancho: 150,
    visibleDesde: "md",
    celda: (f) => formatearMoneda(f.acumulado_soles),
  },
];

/**
 * Anexo de experiencia para licitaciones (Ley 32069): comprobantes con su cancelación
 * documentada, filtrables por especialidad (línea de servicio y tipo de entregable).
 */
export function PaginaExperiencia() {
  const { filtros, cambiar } = useFiltrosUrl([
    "desde",
    "hasta",
    "linea",
    "entregable",
    "cliente",
    "todas",
    "orden",
  ] as const);
  const lineas = useQuery(consultasReferencia.lineasServicio());
  const entregables =
    lineas.data?.find((l) => String(l.id_linea_servicio) === filtros.linea)?.entregables ?? [];
  const parametros = {
    desde: filtros.desde || undefined,
    hasta: filtros.hasta || undefined,
    id_linea_servicio: filtros.linea ? Number(filtros.linea) : undefined,
    id_tipo_entregable: filtros.entregable ? Number(filtros.entregable) : undefined,
    id_contratante: filtros.cliente ? Number(filtros.cliente) : undefined,
    solo_canceladas: filtros.todas !== "si",
    orden: (filtros.orden || "FECHA") as "FECHA" | "MONTO",
  };
  const consulta = useQuery({
    queryKey: ["reportes", "experiencia", parametros],
    queryFn: ({ signal }) =>
      resultado(
        api.GET("/api/v1/reportes/experiencia", {
          params: { query: { ...parametros, formato: "json" } },
          signal,
        }),
      ),
  });
  return (
    <Pagina
      titulo="Experiencia"
      descripcion="Anexo de experiencia del postor (Ley 32069): monto facturado y cancelado por especialidad, con la evidencia de cada pago."
      acciones={
        <BotonesDescarga
          ruta="/api/v1/reportes/experiencia"
          parametros={parametros}
          nombre="experiencia-gm"
        />
      }
    >
      <Group gap="sm" align="flex-end" wrap="wrap">
        <SelectorLineaServicio
          label="Especialidad"
          placeholder="Todas"
          clearable
          value={filtros.linea || null}
          onChange={(linea) => cambiar({ linea, entregable: null })}
          w={260}
        />
        <Select
          label="Tipo de entregable"
          placeholder="Todos"
          clearable
          disabled={!filtros.linea}
          data={entregables.map((e) => ({ value: String(e.id_tipo_entregable), label: e.nombre }))}
          value={filtros.entregable || null}
          onChange={(entregable) => cambiar({ entregable })}
          w={240}
        />
        <SelectorCliente
          label="Contratante"
          placeholder="Todos"
          soloActivos={false}
          value={filtros.cliente || null}
          onChange={(cliente) => cambiar({ cliente })}
          w={{ base: "100%", sm: 280 }}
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
        <SegmentedControl
          value={parametros.orden}
          onChange={(orden) => cambiar({ orden: orden === "FECHA" ? null : orden })}
          data={[
            { value: "FECHA", label: "Por fecha" },
            { value: "MONTO", label: "Por monto" },
          ]}
          aria-label="Orden"
        />
        <Switch
          label="Incluir no canceladas"
          checked={filtros.todas === "si"}
          onChange={(e) => cambiar({ todas: e.currentTarget.checked ? "si" : null })}
        />
      </Group>
      {consulta.data && (
        <Card>
          <DatosDetalle
            columnas={3}
            datos={[
              {
                etiqueta: "Periodo",
                valor: `${formatearFecha(consulta.data.desde)} al ${formatearFecha(consulta.data.hasta)}`,
              },
              { etiqueta: "Comprobantes", valor: formatearEntero(consulta.data.cantidad) },
              {
                etiqueta: "Monto acreditable",
                valor: (
                  <Text fw={700} fz="lg">
                    {formatearMoneda(consulta.data.total_soles)}
                  </Text>
                ),
              },
            ]}
          />
        </Card>
      )}
      <TablaDatos
        etiqueta="Experiencia"
        columnas={COLUMNAS}
        filas={consulta.data?.filas}
        claveFila={(f) => f.id_comprobante}
        cargando={consulta.isPending}
        error={consulta.error}
        alReintentar={() => void consulta.refetch()}
        vacio="Sin comprobantes con estos filtros."
      />
    </Pagina>
  );
}
