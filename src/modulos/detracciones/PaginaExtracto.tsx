import {
  ActionIcon,
  Alert,
  Badge,
  Button,
  Card,
  Group,
  Menu,
  Modal,
  NumberInput,
  SegmentedControl,
  Select,
  SimpleGrid,
  Stack,
  Table,
  Tabs,
  Text,
  Textarea,
} from "@mantine/core";
import { IconDots, IconLink, IconLinkOff } from "@tabler/icons-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api, resultado } from "@/api/cliente";
import { mensajeDeError } from "@/api/errores";
import type {
  app__schemas__detraccion__MovimientoSalida as MovimientoBN,
  ResultadoImportacion,
} from "@/api/esquema";
import { TAMANO_PAGINA, useFiltrosUrl } from "@/diseno/filtros";
import { Importador, type ValoresImportados } from "@/diseno/importador/Importador";
import { notificarExito } from "@/diseno/notificaciones";
import { Pagina } from "@/diseno/Pagina";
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
        ayuda="Descargue de SUNAT (SOL → Detracciones → consulta de constancias) o del Banco de la Nación el reporte de depósitos de la cuenta de detracciones de GM. El sistema concilia solo con evidencia inequívoca: el mismo número de constancia, la factura informada en el depósito o un único candidato del cliente por el mismo monto; lo demás queda por conciliar u observado. Volver a importar el mismo extracto no duplica nada."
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

function Movimientos() {
  const { tiene } = usePermisos();
  const gestiona = tiene("detracciones:gestionar");
  const [dialogo, setDialogo] = useState<{
    tipo: "conciliar" | "desconciliar";
    movimiento: MovimientoBN;
  } | null>(null);
  const { filtros, desplazamiento, cambiar, irADesplazamiento } = useFiltrosUrl([
    "estado",
  ] as const);
  const consulta = useQuery(
    consultasDetracciones.movimientos({
      estado: (filtros.estado || undefined) as EstadoMovimiento | undefined,
      desplazamiento,
    }),
  );
  const columnas: ColumnaTabla<MovimientoBN>[] = [
    {
      clave: "constancia",
      titulo: "Constancia",
      ancho: 140,
      celda: (m) => (
        <Text size="sm" fw={600}>
          {m.numero_constancia}
        </Text>
      ),
    },
    {
      clave: "fecha",
      titulo: "Depósito",
      ancho: 110,
      celda: (m) => formatearFecha(m.fecha_deposito),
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
      celda: (m) => m.ruc_depositante ?? "—",
    },
    {
      clave: "comprobante",
      titulo: "Comprobante",
      ancho: 130,
      celda: (m) =>
        m.serie_comprobante && m.numero_comprobante
          ? `${m.serie_comprobante}-${m.numero_comprobante}`
          : "—",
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
            celda: (m: MovimientoBN) => (
              <Menu position="bottom-end">
                <Menu.Target>
                  <ActionIcon variant="subtle" aria-label={`Acciones de ${m.numero_constancia}`}>
                    <IconDots size={18} />
                  </ActionIcon>
                </Menu.Target>
                <Menu.Dropdown>
                  {m.estado === "CONCILIADO" ? (
                    <Menu.Item
                      color="red"
                      leftSection={<IconLinkOff size={16} />}
                      onClick={() => setDialogo({ tipo: "desconciliar", movimiento: m })}
                    >
                      Deshacer conciliación
                    </Menu.Item>
                  ) : (
                    <Menu.Item
                      leftSection={<IconLink size={16} />}
                      onClick={() => setDialogo({ tipo: "conciliar", movimiento: m })}
                    >
                      Conciliar con una factura
                    </Menu.Item>
                  )}
                </Menu.Dropdown>
              </Menu>
            ),
          },
        ]
      : []),
  ];
  return (
    <Stack>
      <SegmentedControl
        w="fit-content"
        value={filtros.estado}
        onChange={(estado) => cambiar({ estado })}
        data={[
          { value: "", label: "Todos" },
          { value: "PENDIENTE", label: "Por conciliar" },
          { value: "OBSERVADO", label: "Observados" },
          { value: "CONCILIADO", label: "Conciliados" },
        ]}
        aria-label="Estado del movimiento"
      />
      <TablaDatos
        etiqueta="Movimientos del extracto"
        columnas={columnas}
        filas={consulta.data?.items}
        claveFila={(m) => m.id_movimiento}
        cargando={consulta.isPending}
        error={consulta.error}
        alReintentar={() => void consulta.refetch()}
        vacio="Aún no se importó ningún extracto."
        paginacion={
          consulta.data && {
            total: consulta.data.total,
            limite: TAMANO_PAGINA,
            desplazamiento,
            alCambiar: irADesplazamiento,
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

/** Extracto de la cuenta de detracciones del Banco de la Nación: importación y conciliación. */
export function PaginaExtracto() {
  const { tiene } = usePermisos();
  const { filtros, cambiar } = useFiltrosUrl(["vista"] as const);
  const importa = tiene("detracciones:gestionar");
  const vista = filtros.vista || (importa ? "importar" : "movimientos");
  return (
    <Pagina
      titulo="Extracto del BN"
      descripcion="Depósitos de detracciones del Banco de la Nación: completan quién depositó cada detracción y sus constancias."
    >
      <Tabs value={vista} onChange={(nueva) => cambiar({ vista: nueva })}>
        <Tabs.List mb="md">
          {importa && <Tabs.Tab value="importar">Importar extracto</Tabs.Tab>}
          <Tabs.Tab value="movimientos">Movimientos</Tabs.Tab>
        </Tabs.List>
        {importa && (
          <Tabs.Panel value="importar">{vista === "importar" && <ImportarExtracto />}</Tabs.Panel>
        )}
        <Tabs.Panel value="movimientos">{vista === "movimientos" && <Movimientos />}</Tabs.Panel>
      </Tabs>
    </Pagina>
  );
}
