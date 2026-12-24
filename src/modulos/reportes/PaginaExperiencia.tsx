import {
  Anchor,
  Badge,
  Card,
  Grid,
  Group,
  SegmentedControl,
  Select,
  SimpleGrid,
  Text,
} from "@mantine/core";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import { api, resultado } from "@/api/cliente";
import type { Experiencia, FilaExperiencia } from "@/api/esquema";
import { consultasReferencia } from "@/api/referencias";
import { CampoFecha, SelectorCliente, SelectorLineaServicio } from "@/diseno/campos";
import { useFiltrosUrl } from "@/diseno/filtros";
import { Pagina } from "@/diseno/Pagina";
import { PestanasEstado } from "@/diseno/PestanasEstado";
import { type ColumnaTabla, TablaDatos } from "@/diseno/TablaDatos";
import { TextoRecortado } from "@/diseno/TextoRecortado";
import { BotonesDescarga } from "@/modulos/reportes/descargar";
import { formatearEntero, formatearFecha, formatearMoneda, plural } from "@/utilidades/formato";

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
        <Anchor
          component={Link}
          to={`/comprobantes/${f.id_comprobante}`}
          size="sm"
          fw={600}
          className="gm-numero"
        >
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
        <Badge color="orange" variant="light" radius="sm" className="gm-numero">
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

/** Encabezado ejecutivo: el monto acreditable destaca; al lado, su contexto. */
function ResumenExperiencia({
  datos,
  soloCanceladas,
}: {
  datos: Experiencia;
  soloCanceladas: boolean;
}) {
  const contratantes = new Set(datos.filas.map((f) => f.ruc)).size;
  const pendientes = datos.filas.filter((f) => !f.cancelada).length;
  return (
    <Card>
      <Grid gap="lg" align="center">
        <Grid.Col span={{ base: 12, md: 5 }}>
          <Text size="xs" c="dimmed" fw={600} tt="uppercase" lts={0.4}>
            Monto acreditable
          </Text>
          <Text fz={32} fw={700} ff="heading" c="verde" className="gm-numero" lh={1.2}>
            {formatearMoneda(datos.total_soles)}
          </Text>
          <Text size="xs" c="dimmed" mt={2}>
            {soloCanceladas
              ? "Facturado neto de notas de crédito y cancelado, en soles."
              : "Incluye comprobantes con saldo pendiente: no todo es acreditable."}
          </Text>
        </Grid.Col>
        <Grid.Col span={{ base: 12, md: 7 }}>
          <SimpleGrid cols={{ base: 1, xs: 3 }} spacing="md" className="gm-resumen-lateral">
            <div>
              <Text size="xs" c="dimmed" fw={600} tt="uppercase" lts={0.4}>
                Comprobantes
              </Text>
              <Text fz={20} fw={700} ff="heading" className="gm-numero">
                {formatearEntero(datos.cantidad)}
              </Text>
              {!soloCanceladas && pendientes > 0 && (
                <Text size="xs" c="orange">
                  {plural(pendientes, "pendiente")} de cancelación
                </Text>
              )}
            </div>
            <div>
              <Text size="xs" c="dimmed" fw={600} tt="uppercase" lts={0.4}>
                Contratantes
              </Text>
              <Text fz={20} fw={700} ff="heading" className="gm-numero">
                {formatearEntero(contratantes)}
              </Text>
            </div>
            <div>
              <Text size="xs" c="dimmed" fw={600} tt="uppercase" lts={0.4}>
                Periodo
              </Text>
              <Text size="sm" fw={600} className="gm-numero" mt={4}>
                {formatearFecha(datos.desde)} al {formatearFecha(datos.hasta)}
              </Text>
            </div>
          </SimpleGrid>
        </Grid.Col>
      </Grid>
    </Card>
  );
}

/**
 * Anexo de experiencia para licitaciones (Ley 32069): comprobantes con su cancelación
 * documentada, filtrables por especialidad (línea de servicio y tipo de entregable).
 */
export function PaginaExperiencia() {
  const { filtros, desplazamiento, limite, cambiar, cambiarLimite, irADesplazamiento } =
    useFiltrosUrl(["desde", "hasta", "linea", "entregable", "cliente", "todas", "orden"] as const);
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
      titulo="Experiencia del postor"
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
          w={220}
        />
        <Select
          label="Tipo de entregable"
          placeholder="Todos"
          clearable
          disabled={!filtros.linea}
          data={entregables.map((e) => ({ value: String(e.id_tipo_entregable), label: e.nombre }))}
          value={filtros.entregable || null}
          onChange={(entregable) => cambiar({ entregable })}
          w={210}
        />
        <SelectorCliente
          label="Contratante"
          placeholder="Todos los contratantes"
          soloActivos={false}
          value={filtros.cliente || null}
          onChange={(cliente) => cambiar({ cliente })}
          w={{ base: "100%", sm: 290 }}
        />
        <CampoFecha
          label="Desde"
          value={filtros.desde || null}
          onChange={(desde) => cambiar({ desde })}
          w={140}
        />
        <CampoFecha
          label="Hasta"
          value={filtros.hasta || null}
          onChange={(hasta) => cambiar({ hasta })}
          w={140}
        />
      </Group>
      <Group gap="sm" justify="space-between" wrap="wrap">
        <PestanasEstado
          etiqueta="Comprobantes que cuentan"
          valor={filtros.todas === "si" ? "si" : ""}
          alCambiar={(valor) => cambiar({ todas: valor || null })}
          opciones={[
            { valor: "", etiqueta: "Solo canceladas" },
            { valor: "si", etiqueta: "Incluir pendientes" },
          ]}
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
      </Group>
      {consulta.data && (
        <ResumenExperiencia datos={consulta.data} soloCanceladas={parametros.solo_canceladas} />
      )}
      <TablaDatos
        etiqueta="Experiencia"
        columnas={COLUMNAS}
        filas={consulta.data?.filas.slice(desplazamiento, desplazamiento + limite)}
        claveFila={(f) => f.id_comprobante}
        cargando={consulta.isPending}
        error={consulta.error}
        alReintentar={() => void consulta.refetch()}
        vacio="Sin comprobantes con estos filtros."
        paginacion={
          consulta.data && {
            total: consulta.data.filas.length,
            limite,
            desplazamiento,
            alCambiar: irADesplazamiento,
            alCambiarLimite: cambiarLimite,
          }
        }
      />
    </Pagina>
  );
}
