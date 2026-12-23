import {
  ActionIcon,
  Alert,
  Badge,
  Button,
  Card,
  Group,
  Modal,
  NumberInput,
  Select,
  SimpleGrid,
  Stack,
  Table,
  Tabs,
  Text,
  Textarea,
  ThemeIcon,
  Tooltip,
} from "@mantine/core";
import {
  IconBuildingBank,
  IconChecks,
  IconDownload,
  IconFileImport,
  IconLink,
  IconLinkOff,
  IconUpload,
} from "@tabler/icons-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api, resultado } from "@/api/cliente";
import { mensajeDeError } from "@/api/errores";
import type {
  app__schemas__detraccion__MovimientoSalida as MovimientoBN,
  ResultadoImportacion,
} from "@/api/esquema";
import { useFiltrosUrl } from "@/diseno/filtros";
import { Importador, type ValoresImportados } from "@/diseno/importador/Importador";
import { notificarExito } from "@/diseno/notificaciones";
import { Pagina } from "@/diseno/Pagina";
import { PestanasEstado } from "@/diseno/PestanasEstado";
import { type ColumnaTabla, TablaDatos } from "@/diseno/TablaDatos";
import {
  CAMPOS_EXTRACTO_BN,
  consultasDetracciones,
  ESTADOS_MOVIMIENTO,
  type EstadoMovimiento,
} from "@/modulos/detracciones/consultas";
import { DEPOSITANTES } from "@/modulos/detracciones/DialogosDetraccion";
import { consultasFacturacion } from "@/modulos/facturacion/consultas";
import { usePermisos } from "@/sesion/permisos";
import { formatearEntero, formatearFecha, formatearMoneda } from "@/utilidades/formato";

function ResultadoDeImportacion({ resultado: r }: { resultado: ResultadoImportacion }) {
  return (
    <Card>
      <SimpleGrid cols={{ base: 2, sm: 5 }}>
        {[
          ["Importados", r.importados, "verde"],
          ["Conciliados", r.conciliados, "verde"],
          ["Por conciliar", r.pendientes, "orange"],
          ["Observados", r.observados, "red"],
          ["Ya importados", r.duplicados, "gray"],
        ].map(([etiqueta, cantidad, color]) => (
          <div key={String(etiqueta)}>
            <Text size="xs" c="dimmed" fw={600} tt="uppercase" lts="0.04em">
              {etiqueta}
            </Text>
            <Text fz={24} fw={700} c={Number(cantidad) > 0 ? String(color) : undefined}>
              {formatearEntero(Number(cantidad))}
            </Text>
          </div>
        ))}
      </SimpleGrid>
      {r.detalle.some((d) => d.observacion) && (
        <Table mt="md" verticalSpacing={4} aria-label="Detalle de la importación">
          <Table.Tbody>
            {r.detalle
              .filter((d) => d.observacion)
              .map((d) => (
                <Table.Tr key={d.numero_constancia}>
                  <Table.Td fw={600}>{d.numero_constancia}</Table.Td>
                  <Table.Td>{d.resultado}</Table.Td>
                  <Table.Td>{d.observacion}</Table.Td>
                </Table.Tr>
              ))}
          </Table.Tbody>
        </Table>
      )}
    </Card>
  );
}

const PASOS = [
  {
    icono: IconDownload,
    titulo: "Descargue el reporte",
    texto: "SUNAT SOL (Detracciones → consulta de constancias) o el Banco de la Nación.",
  },
  {
    icono: IconUpload,
    titulo: "Suba el archivo",
    texto: "CSV, TXT o Excel: revise las columnas y la vista previa antes de importar.",
  },
  {
    icono: IconChecks,
    titulo: "Conciliación automática",
    texto: "Solo con evidencia inequívoca. Volver a importar el mismo extracto no duplica nada.",
  },
] as const;

/** Guía breve de la importación en tres pasos. */
function GuiaImportacion() {
  return (
    <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md" component="ol" className="gm-pasos">
      {PASOS.map((paso, indice) => (
        <Group key={paso.titulo} component="li" gap="sm" wrap="nowrap" align="flex-start">
          <ThemeIcon variant="light" size={36} radius="md" aria-hidden>
            <paso.icono size={19} stroke={1.7} />
          </ThemeIcon>
          <div>
            <Text size="sm" fw={600}>
              {indice + 1}. {paso.titulo}
            </Text>
            <Text size="xs" c="dimmed">
              {paso.texto}
            </Text>
          </div>
        </Group>
      ))}
    </SimpleGrid>
  );
}

function ImportarExtracto() {
  const clienteConsultas = useQueryClient();
  const [ultimo, setUltimo] = useState<ResultadoImportacion | null>(null);
  const importar = useMutation({
    mutationFn: (filas: ValoresImportados[]) =>
      resultado(
        api.POST("/api/v1/detracciones/movimientos", {
          body: {
            movimientos: filas.map((f) => ({
              numero_constancia: f.numero_constancia ?? "",
              fecha_deposito: f.fecha_deposito ?? "",
              monto: f.monto ?? "0",
              ruc_depositante: f.ruc_depositante,
              codigo_bien_servicio: f.codigo_bien_servicio,
              periodo_tributario: f.periodo_tributario,
              serie_comprobante: f.serie_comprobante,
              numero_comprobante: f.numero_comprobante ? Number(f.numero_comprobante) : null,
            })),
          },
        }),
      ),
    onSuccess: async (r) => {
      setUltimo(r);
      await clienteConsultas.invalidateQueries({ queryKey: ["detracciones"] });
      notificarExito(
        `${r.importados} constancias importadas, ${r.conciliados} conciliadas automáticamente.`,
        "Extracto importado",
      );
    },
  });
  return (
    <Stack>
      {importar.isError && <Alert color="red">{mensajeDeError(importar.error)}</Alert>}
      {ultimo && <ResultadoDeImportacion resultado={ultimo} />}
      <Importador
        campos={CAMPOS_EXTRACTO_BN}
        ayuda={<GuiaImportacion />}
        etiquetaConfirmar={(n) => `Importar ${formatearEntero(n)} constancias`}
        cargando={importar.isPending}
        alConfirmar={(filas) => importar.mutate(filas)}
      />
    </Stack>
  );
}

function Conciliar({
  movimiento,
  alTerminar,
}: {
  movimiento: MovimientoBN;
  alTerminar: () => void;
}) {
  const clienteConsultas = useQueryClient();
  const [numero, setNumero] = useState<number | string>(movimiento.numero_comprobante ?? "");
  const [idFactura, setIdFactura] = useState<string | null>(null);
  const [depositante, setDepositante] = useState<string | null>(null);
  const facturas = useQuery({
    ...consultasFacturacion.comprobantes({
      tipo: "01",
      correlativo: Number(numero) || undefined,
      desplazamiento: 0,
    }),
    enabled: Number(numero) > 0,
  });
  const conciliar = useMutation({
    mutationFn: () =>
      resultado(
        api.POST("/api/v1/detracciones/movimientos/{id_movimiento}/conciliar", {
          params: { path: { id_movimiento: movimiento.id_movimiento } },
          body: {
            id_comprobante: Number(idFactura),
            depositado_por: (depositante as "CLIENTE" | "PROVEEDOR" | null) ?? null,
          },
        }),
      ),
    onSuccess: async () => {
      await clienteConsultas.invalidateQueries({ queryKey: ["detracciones"] });
      notificarExito(`La constancia ${movimiento.numero_constancia} quedó conciliada.`);
      alTerminar();
    },
  });
  return (
    <Stack>
      {conciliar.isError && <Alert color="red">{mensajeDeError(conciliar.error)}</Alert>}
      <Text size="sm">
        Constancia {movimiento.numero_constancia} del {formatearFecha(movimiento.fecha_deposito)}{" "}
        por {formatearMoneda(movimiento.monto, "PEN")}
        {movimiento.ruc_depositante ? ` · RUC ${movimiento.ruc_depositante}` : ""}.
      </Text>
      <SimpleGrid cols={2}>
        <NumberInput
          label="N.° de la factura"
          hideControls
          min={1}
          value={numero}
          onChange={setNumero}
        />
        <Select
          label="Factura"
          placeholder="Elija la factura"
          data={(facturas.data?.items ?? []).map((f) => ({
            value: String(f.id_comprobante),
            label: `${f.numero_comprobante} · ${f.cliente_razon_social}`,
          }))}
          value={idFactura}
          onChange={setIdFactura}
          nothingFoundMessage="Sin facturas con ese número"
        />
      </SimpleGrid>
      <Select
        label="Depositó"
        description="Vacío: se deduce del RUC del depositante."
        clearable
        data={DEPOSITANTES}
        value={depositante}
        onChange={setDepositante}
      />
      <Group justify="flex-end">
        <Button variant="default" onClick={alTerminar}>
          Cancelar
        </Button>
        <Button
          disabled={idFactura === null}
          loading={conciliar.isPending}
          onClick={() => conciliar.mutate()}
        >
          Conciliar
        </Button>
      </Group>
    </Stack>
  );
}

function Desconciliar({
  movimiento,
  alTerminar,
}: {
  movimiento: MovimientoBN;
  alTerminar: () => void;
}) {
  const clienteConsultas = useQueryClient();
  const [motivo, setMotivo] = useState("");
  const desconciliar = useMutation({
    mutationFn: () =>
      resultado(
        api.POST("/api/v1/detracciones/movimientos/{id_movimiento}/desconciliar", {
          params: { path: { id_movimiento: movimiento.id_movimiento } },
          body: { motivo: motivo.trim() },
        }),
      ),
    onSuccess: async () => {
      await clienteConsultas.invalidateQueries({ queryKey: ["detracciones"] });
      notificarExito(
        `La constancia ${movimiento.numero_constancia} volvió a quedar por conciliar.`,
      );
      alTerminar();
    },
  });
  return (
    <Stack>
      {desconciliar.isError && <Alert color="red">{mensajeDeError(desconciliar.error)}</Alert>}
      <Textarea
        label="Motivo"
        withAsterisk
        autosize
        value={motivo}
        onChange={(e) => setMotivo(e.currentTarget.value)}
      />
      <Group justify="flex-end">
        <Button variant="default" onClick={alTerminar}>
          Cancelar
        </Button>
        <Button
          color="red"
          disabled={motivo.trim() === ""}
          loading={desconciliar.isPending}
          onClick={() => desconciliar.mutate()}
        >
          Deshacer conciliación
        </Button>
      </Group>
    </Stack>
  );
}

function Movimientos({ alImportar }: { alImportar?: () => void }) {
  const { tiene } = usePermisos();
  const gestiona = tiene("detracciones:gestionar");
  const [dialogo, setDialogo] = useState<{
    tipo: "conciliar" | "desconciliar";
    movimiento: MovimientoBN;
  } | null>(null);
  const { filtros, desplazamiento, limite, cambiar, cambiarLimite, irADesplazamiento } =
    useFiltrosUrl(["estado"] as const);
  const consulta = useQuery(
    consultasDetracciones.movimientos({
      estado: (filtros.estado || undefined) as EstadoMovimiento | undefined,
      desplazamiento,
      limite,
    }),
  );
  const resumen = useQuery(consultasDetracciones.resumen());
  const porEstado = resumen.data?.movimientos_por_estado;
  const conteo = (estado: EstadoMovimiento) => (porEstado ? (porEstado[estado] ?? 0) : undefined);
  const total = porEstado ? Object.values(porEstado).reduce((suma, n) => suma + n, 0) : undefined;
  const columnas: ColumnaTabla<MovimientoBN>[] = [
    {
      clave: "constancia",
      titulo: "Constancia",
      ancho: 140,
      celda: (m) => (
        <Text size="sm" fw={600} className="gm-numero">
          {m.numero_constancia}
        </Text>
      ),
    },
    {
      clave: "fecha",
      titulo: "Depósito",
      ancho: 110,
      celda: (m) => <span className="gm-numero">{formatearFecha(m.fecha_deposito)}</span>,
    },
    {
      clave: "monto",
      titulo: "Monto",
      numerica: true,
      ancho: 120,
      celda: (m) => formatearMoneda(m.monto, "PEN"),
    },
    {
      clave: "ruc",
      titulo: "RUC depositante",
      ancho: 140,
      visibleDesde: "md",
      celda: (m) => <span className="gm-numero">{m.ruc_depositante ?? "—"}</span>,
    },
    {
      clave: "comprobante",
      titulo: "Comprobante",
      ancho: 130,
      celda: (m) => (
        <span className="gm-numero">
          {m.serie_comprobante && m.numero_comprobante
            ? `${m.serie_comprobante}-${m.numero_comprobante}`
            : "—"}
        </span>
      ),
    },
    {
      clave: "estado",
      titulo: "Estado",
      celda: (m) => (
        <div>
          <Badge color={ESTADOS_MOVIMIENTO[m.estado].color} variant="light" radius="sm">
            {ESTADOS_MOVIMIENTO[m.estado].etiqueta}
          </Badge>
          {m.observacion && (
            <Text size="xs" c="dimmed" mt={2}>
              {m.observacion}
            </Text>
          )}
        </div>
      ),
    },
    ...(gestiona
      ? [
          {
            clave: "acciones",
            titulo: "",
            ancho: 56,
            celda: (m: MovimientoBN) => {
              const conciliado = m.estado === "CONCILIADO";
              const etiqueta = conciliado ? "Deshacer conciliación" : "Conciliar con una factura";
              return (
                <Tooltip label={etiqueta} withArrow openDelay={150}>
                  <ActionIcon
                    variant="subtle"
                    color={conciliado ? "red" : "verde"}
                    aria-label={`${etiqueta} de ${m.numero_constancia}`}
                    onClick={() =>
                      setDialogo({ tipo: conciliado ? "desconciliar" : "conciliar", movimiento: m })
                    }
                  >
                    {conciliado ? <IconLinkOff size={18} /> : <IconLink size={18} />}
                  </ActionIcon>
                </Tooltip>
              );
            },
          },
        ]
      : []),
  ];
  return (
    <Stack>
      <PestanasEstado
        w="fit-content"
        etiqueta="Estado del movimiento"
        valor={(filtros.estado || "") as EstadoMovimiento | ""}
        alCambiar={(estado) => cambiar({ estado: estado || null })}
        opciones={[
          { valor: "", etiqueta: "Todos", cantidad: total },
          { valor: "PENDIENTE", etiqueta: "Por conciliar", cantidad: conteo("PENDIENTE") },
          { valor: "OBSERVADO", etiqueta: "Observados", cantidad: conteo("OBSERVADO") },
          { valor: "CONCILIADO", etiqueta: "Conciliados", cantidad: conteo("CONCILIADO") },
        ]}
      />
      <TablaDatos
        etiqueta="Movimientos del extracto"
        columnas={columnas}
        filas={consulta.data?.items}
        claveFila={(m) => m.id_movimiento}
        cargando={consulta.isPending}
        error={consulta.error}
        alReintentar={() => void consulta.refetch()}
        vacio={
          filtros.estado ? (
            "No hay movimientos en este estado."
          ) : (
            <Stack align="center" gap="xs" py="xl">
              <ThemeIcon variant="light" size={52} radius="xl" aria-hidden>
                <IconFileImport size={28} stroke={1.6} />
              </ThemeIcon>
              <Text fw={600}>Aún no se importó ningún extracto</Text>
              <Text size="sm" c="dimmed" ta="center" maw={420}>
                Importe el reporte de depósitos del Banco de la Nación para conciliar las
                constancias de detracción automáticamente.
              </Text>
              {alImportar && (
                <Button mt={4} leftSection={<IconFileImport size={18} />} onClick={alImportar}>
                  Ir a importar extracto
                </Button>
              )}
            </Stack>
          )
        }
        paginacion={
          consulta.data && {
            total: consulta.data.total,
            limite,
            desplazamiento,
            alCambiar: irADesplazamiento,
            alCambiarLimite: cambiarLimite,
          }
        }
      />
      <Modal
        opened={dialogo !== null}
        onClose={() => setDialogo(null)}
        title={dialogo?.tipo === "conciliar" ? "Conciliar constancia" : "Deshacer conciliación"}
        size="lg"
      >
        {dialogo?.tipo === "conciliar" && (
          <Conciliar movimiento={dialogo.movimiento} alTerminar={() => setDialogo(null)} />
        )}
        {dialogo?.tipo === "desconciliar" && (
          <Desconciliar movimiento={dialogo.movimiento} alTerminar={() => setDialogo(null)} />
        )}
      </Modal>
    </Stack>
  );
}

/** Cuenta de detracciones de GM en el Banco de la Nación, si está registrada en Cuentas. */
function CuentaDetracciones() {
  const { tiene } = usePermisos();
  const consulta = useQuery({
    queryKey: ["cuentas-empresa", { incluirInactivas: false }],
    queryFn: ({ signal }) => resultado(api.GET("/api/v1/cuentas-empresa", { signal })),
    enabled: tiene("cobranzas:leer"),
  });
  const cuenta = (consulta.data ?? []).find((c) => c.tipo_cuenta === "DETRACCIONES" && c.activa);
  if (!cuenta) {
    return null;
  }
  return (
    <Tooltip label={`Cuenta de detracciones de GM · ${cuenta.banco}`} withArrow>
      <Badge
        variant="light"
        color="gray"
        radius="sm"
        size="lg"
        leftSection={<IconBuildingBank size={14} />}
        className="gm-numero"
        tt="none"
      >
        Cta. detracciones {cuenta.numero_cuenta}
      </Badge>
    </Tooltip>
  );
}

/** Extracto de la cuenta de detracciones del Banco de la Nación: importación y conciliación. */
export function PaginaExtracto() {
  const { tiene } = usePermisos();
  const { filtros, cambiar } = useFiltrosUrl(["vista"] as const);
  const importa = tiene("detracciones:gestionar");
  const vista = filtros.vista || (importa ? "importar" : "movimientos");
  return (
    <Pagina
      titulo="Extracto BN (SPOT)"
      descripcion="Conciliación automática de depósitos de detracciones del Banco de la Nación."
      insignias={<CuentaDetracciones />}
    >
      <Tabs value={vista} onChange={(nueva) => cambiar({ vista: nueva })}>
        <Tabs.List mb="md">
          {importa && <Tabs.Tab value="importar">Importar extracto</Tabs.Tab>}
          <Tabs.Tab value="movimientos">Movimientos</Tabs.Tab>
        </Tabs.List>
        {importa && (
          <Tabs.Panel value="importar">{vista === "importar" && <ImportarExtracto />}</Tabs.Panel>
        )}
        <Tabs.Panel value="movimientos">
          {vista === "movimientos" && (
            <Movimientos alImportar={importa ? () => cambiar({ vista: "importar" }) : undefined} />
          )}
        </Tabs.Panel>
      </Tabs>
    </Pagina>
  );
}
