import {
  ActionIcon,
  Alert,
  Badge,
  Box,
  Button,
  Card,
  Group,
  Modal,
  Paper,
  Select,
  SimpleGrid,
  Skeleton,
  Stack,
  Tabs,
  Text,
  ThemeIcon,
  Tooltip,
} from "@mantine/core";
import {
  IconArrowBackUp,
  IconBan,
  IconFileImport,
  IconLink,
  IconPlus,
  IconRefresh,
} from "@tabler/icons-react";
import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api, resultado } from "@/api/cliente";
import { mensajeDeError } from "@/api/errores";
import type {
  app__schemas__conciliacion__MovimientoSalida as MovimientoBanco,
  ResultadoExtracto,
} from "@/api/esquema";
import { AtajosPeriodo, rangoDe } from "@/diseno/AtajosPeriodo";
import { CampoFecha } from "@/diseno/campos";
import { DialogoMotivo } from "@/diseno/DialogoMotivo";
import { ErrorDeCarga } from "@/diseno/ErrorDeCarga";
import { useFiltrosUrl } from "@/diseno/filtros";
import { Importador, type ValoresImportados } from "@/diseno/importador/Importador";
import { notificarError, notificarExito } from "@/diseno/notificaciones";
import { Pagina } from "@/diseno/Pagina";
import { PestanasEstado } from "@/diseno/PestanasEstado";
import { type ColumnaTabla, TablaDatos } from "@/diseno/TablaDatos";
import { TextoRecortado } from "@/diseno/TextoRecortado";
import {
  CAMPOS_ESTADO_CUENTA,
  CANALES,
  consultasCobranzas,
  ESTADOS_MOVIMIENTO_BANCO,
  type EstadoMovimientoBanco,
} from "@/modulos/cobranzas/consultas";
import { consultasCuentas } from "@/modulos/cuentas/PaginaCuentas";
import { usePermisos } from "@/sesion/permisos";
import { formatearEntero, formatearFecha, formatearMoneda } from "@/utilidades/formato";

function Resumen({
  idCuenta,
  desde,
  hasta,
  alImportar,
}: {
  idCuenta: number;
  desde: string;
  hasta: string;
  /** Lleva a la pestaña de importación (solo quien gestiona la conciliación). */
  alImportar?: () => void;
}) {
  const consulta = useQuery(consultasCobranzas.resumenConciliacion({ idCuenta, desde, hasta }));
  const r = consulta.data;
  if (consulta.isPending) {
    return <Skeleton h={150} radius="md" />;
  }
  if (consulta.isError) {
    return <ErrorDeCarga error={consulta.error} alReintentar={() => void consulta.refetch()} />;
  }
  if (!r) {
    return null;
  }
  // Sin abonos importados en el periodo no hay con qué cruzar: no se puede afirmar que esté
  // conciliado (el backend responde «conciliado» cuando no hay diferencias, aunque no haya nada).
  const abonos = Object.values(r.abonos_por_estado).reduce(
    (suma, totales) => suma + (totales?.cantidad ?? 0),
    0,
  );
  const sinExtracto = abonos === 0;
  const filas: [string, { cantidad: number; monto: string }, string][] = [
    ["Depósitos registrados", r.depositos_registrados, "verde"],
    ["Conciliados con el banco", r.depositos_conciliados, "verde"],
    ["Sin abono en el extracto", r.depositos_sin_estado_de_cuenta, "orange"],
    ["Abonos por identificar", r.abonos_por_identificar, "orange"],
  ];
  return (
    <Card>
      <Group justify="space-between" mb="sm">
        <Text fw={600}>
          {r.banco} · {r.numero_cuenta} · {formatearFecha(r.desde)} al {formatearFecha(r.hasta)}
        </Text>
        <Badge
          color={sinExtracto ? "gray" : r.conciliado ? "verde" : "orange"}
          variant="light"
          radius="sm"
        >
          {sinExtracto
            ? "Sin extracto en el período"
            : r.conciliado
              ? "Período conciliado"
              : "Con diferencias"}
        </Badge>
      </Group>
      {sinExtracto && (
        <Paper withBorder radius="md" p="md" mb="md" bg="var(--gm-superficie-suave)">
          <Group justify="space-between" align="center" gap="md">
            <Group gap="sm" wrap="nowrap" align="flex-start" style={{ flex: 1, minWidth: 260 }}>
              <ThemeIcon variant="light" color="gray" size={36} radius="md" aria-hidden>
                <IconFileImport size={20} stroke={1.7} />
              </ThemeIcon>
              <div>
                <Text size="sm" fw={600}>
                  Aún no hay abonos del banco en este período
                </Text>
                <Text size="sm" c="dimmed">
                  Importe el estado de cuenta de {r.banco} del {formatearFecha(r.desde)} al{" "}
                  {formatearFecha(r.hasta)}: cada abono se cruza con los depósitos registrados por
                  fecha, monto y número de operación.
                </Text>
              </div>
            </Group>
            {alImportar && (
              <Button leftSection={<IconFileImport size={18} />} onClick={alImportar}>
                Importar estado de cuenta
              </Button>
            )}
          </Group>
        </Paper>
      )}
      <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }}>
        {filas.map(([titulo, totales, color]) => (
          <div key={titulo}>
            <Text size="xs" c="dimmed" fw={600} tt="uppercase" lts="0.04em">
              {titulo}
            </Text>
            <Text
              fz={22}
              fw={700}
              ff="heading"
              className="gm-numero"
              c={totales.cantidad > 0 && color === "orange" ? "orange" : undefined}
            >
              {formatearEntero(totales.cantidad)}
            </Text>
            <Text size="sm" c="dimmed" className="gm-numero">
              {formatearMoneda(totales.monto, r.moneda)}
            </Text>
          </div>
        ))}
      </SimpleGrid>
      {r.depositos_historicos_sin_cuenta.cantidad > 0 && (
        <Text size="xs" c="dimmed" mt="sm">
          Además hay {formatearEntero(r.depositos_historicos_sin_cuenta.cantidad)} depósitos
          históricos sin cuenta (
          {formatearMoneda(r.depositos_historicos_sin_cuenta.monto, r.moneda)}): al conciliarse con
          el extracto se completa su cuenta.
        </Text>
      )}
    </Card>
  );
}

function Importar({ idCuenta }: { idCuenta: number }) {
  const clienteConsultas = useQueryClient();
  const [ultimo, setUltimo] = useState<ResultadoExtracto | null>(null);
  const importar = useMutation({
    mutationFn: (filas: ValoresImportados[]) =>
      resultado(
        api.POST("/api/v1/cobranzas/movimientos", {
          body: {
            id_cuenta_empresa: idCuenta,
            movimientos: filas.map((f) => ({
              fecha_operacion: f.fecha_operacion ?? "",
              numero_operacion: f.numero_operacion ?? "",
              descripcion: f.descripcion ?? "",
              referencia: f.referencia,
              monto: f.monto ?? "0",
            })),
          },
        }),
      ),
    onSuccess: async (r) => {
      setUltimo(r);
      await clienteConsultas.invalidateQueries({ queryKey: ["cobranzas"] });
      notificarExito(
        `${r.importados} abonos importados, ${r.conciliados} conciliados con depósitos registrados.`,
        "Estado de cuenta importado",
      );
    },
  });
  return (
    <Stack>
      {importar.isError && <Alert color="red">{mensajeDeError(importar.error)}</Alert>}
      {ultimo && (
        <Alert color="verde" title="Resultado de la importación">
          {ultimo.importados} importados · {ultimo.conciliados} conciliados · {ultimo.pendientes}{" "}
          por identificar · {ultimo.observados} observados · {ultimo.duplicados} ya importados
        </Alert>
      )}
      <Importador
        campos={CAMPOS_ESTADO_CUENTA}
        ayuda="Exporte de la Banca por Internet del BCP o del BBVA los movimientos de la cuenta elegida. Solo se importan los abonos (montos positivos); los cargos quedan fuera. La conciliación automática usa el mismo número de operación y monto, o una fecha y monto únicos."
        etiquetaConfirmar={(n) => `Importar ${formatearEntero(n)} abonos`}
        cargando={importar.isPending}
        alConfirmar={(filas) => importar.mutate(filas)}
      />
    </Stack>
  );
}

function ConciliarConDeposito({
  movimiento,
  moneda,
  alTerminar,
}: {
  movimiento: MovimientoBanco;
  moneda: string;
  alTerminar: () => void;
}) {
  const clienteConsultas = useQueryClient();
  const [idDeposito, setIdDeposito] = useState<string | null>(null);
  const candidatos = useQuery(
    consultasCobranzas.depositos({
      conciliado: false,
      estado: "VIGENTE",
      desde: movimiento.fecha_operacion,
      hasta: movimiento.fecha_operacion,
      desplazamiento: 0,
      limite: 100,
    }),
  );
  const conciliar = useMutation({
    mutationFn: () =>
      resultado(
        api.POST("/api/v1/cobranzas/movimientos/{id_movimiento}/conciliar", {
          params: { path: { id_movimiento: movimiento.id_movimiento } },
          body: { id_deposito: Number(idDeposito) },
        }),
      ),
    onSuccess: async () => {
      await clienteConsultas.invalidateQueries({ queryKey: ["cobranzas"] });
      notificarExito("El abono quedó conciliado con el depósito.");
      alTerminar();
    },
  });
  return (
    <Stack>
      {conciliar.isError && <Alert color="red">{mensajeDeError(conciliar.error)}</Alert>}
      <Text size="sm">
        Abono del {formatearFecha(movimiento.fecha_operacion)} por{" "}
        {formatearMoneda(movimiento.monto, moneda)} · op. {movimiento.numero_operacion}
      </Text>
      <Select
        label="Depósito registrado ese día"
        data={(candidatos.data?.items ?? []).map((d) => ({
          value: String(d.id_deposito),
          label: `${formatearMoneda(d.monto, d.moneda)} · op. ${d.numero_operacion ?? "—"} · ${d.banco}`,
        }))}
        value={idDeposito}
        onChange={setIdDeposito}
        nothingFoundMessage="No hay depósitos sin conciliar en esa fecha: regístrelo desde el abono."
      />
      <Group justify="flex-end">
        <Button variant="default" onClick={alTerminar}>
          Cancelar
        </Button>
        <Button
          disabled={idDeposito === null}
          loading={conciliar.isPending}
          onClick={() => conciliar.mutate()}
        >
          Conciliar
        </Button>
      </Group>
    </Stack>
  );
}

function RegistrarDesdeAbono({
  movimiento,
  moneda,
  alTerminar,
}: {
  movimiento: MovimientoBanco;
  moneda: string;
  alTerminar: () => void;
}) {
  const clienteConsultas = useQueryClient();
  const [canal, setCanal] = useState<string>("TRANSFERENCIA");
  const registrar = useMutation({
    mutationFn: () =>
      resultado(
        api.POST("/api/v1/cobranzas/movimientos/{id_movimiento}/registrar-deposito", {
          params: { path: { id_movimiento: movimiento.id_movimiento } },
          body: { canal: canal as "TRANSFERENCIA" },
        }),
      ),
    onSuccess: async () => {
      await clienteConsultas.invalidateQueries({ queryKey: ["cobranzas"] });
      notificarExito(
        "El depósito quedó registrado y conciliado; aplíquelo a las facturas del cliente desde Depósitos.",
      );
      alTerminar();
    },
  });
  return (
    <Stack>
      {registrar.isError && <Alert color="red">{mensajeDeError(registrar.error)}</Alert>}
      <Text size="sm">
        Se registrará un depósito por {formatearMoneda(movimiento.monto, moneda)} con la fecha y la
        operación del abono ({movimiento.descripcion}).
      </Text>
      <Select
        label="Canal"
        data={CANALES.filter((c) => c.value !== "EFECTIVO")}
        value={canal}
        onChange={(v) => v && setCanal(v)}
        allowDeselect={false}
      />
      <Group justify="flex-end">
        <Button variant="default" onClick={alTerminar}>
          Cancelar
        </Button>
        <Button loading={registrar.isPending} onClick={() => registrar.mutate()}>
          Registrar depósito
        </Button>
      </Group>
    </Stack>
  );
}

type Dialogo = {
  tipo: "conciliar" | "registrar" | "excluir" | "reabrir";
  movimiento: MovimientoBanco;
};

const ESTADOS_ABONO: readonly { valor: EstadoMovimientoBanco | ""; etiqueta: string }[] = [
  { valor: "", etiqueta: "Todos" },
  { valor: "PENDIENTE", etiqueta: "Por identificar" },
  { valor: "OBSERVADO", etiqueta: "Observados" },
  { valor: "CONCILIADO", etiqueta: "Conciliados" },
  { valor: "NO_COBRANZA", etiqueta: "No es cobranza" },
];

function Movimientos({ idCuenta, moneda }: { idCuenta: number; moneda: string }) {
  const { tiene } = usePermisos();
  const gestiona = tiene("conciliacion:gestionar");
  const clienteConsultas = useQueryClient();
  const [dialogo, setDialogo] = useState<Dialogo | null>(null);
  const { filtros, desplazamiento, limite, cambiar, cambiarLimite, irADesplazamiento } =
    useFiltrosUrl(["estado"] as const);
  const consulta = useQuery(
    consultasCobranzas.movimientos({
      idCuenta,
      estado: (filtros.estado || undefined) as EstadoMovimientoBanco | undefined,
      desplazamiento,
      limite,
    }),
  );
  const conteos = useQueries({
    queries: ESTADOS_ABONO.map((e) =>
      consultasCobranzas.movimientos({
        idCuenta,
        estado: e.valor || undefined,
        desplazamiento: 0,
        limite: 1,
      }),
    ),
  });
  const columnas: ColumnaTabla<MovimientoBanco>[] = [
    {
      clave: "fecha",
      titulo: "Fecha",
      ancho: 110,
      celda: (m) => formatearFecha(m.fecha_operacion),
    },
    {
      clave: "operacion",
      titulo: "Operación",
      ancho: 130,
      celda: (m) => (
        <Text size="sm" ff="monospace">
          {m.numero_operacion}
        </Text>
      ),
    },
    {
      clave: "descripcion",
      titulo: "Descripción",
      celda: (m) => <TextoRecortado texto={m.descripcion} lineas={2} />,
    },
    {
      clave: "monto",
      titulo: "Abono",
      numerica: true,
      ancho: 130,
      celda: (m) => formatearMoneda(m.monto, moneda),
    },
    {
      clave: "estado",
      titulo: "Estado",
      ancho: 200,
      celda: (m) => (
        <div>
          <Badge color={ESTADOS_MOVIMIENTO_BANCO[m.estado].color} variant="light" radius="sm">
            {ESTADOS_MOVIMIENTO_BANCO[m.estado].etiqueta}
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
            titulo: "Acciones",
            ancho: 132,
            celda: (m: MovimientoBanco) => {
              const abierto = m.estado === "PENDIENTE" || m.estado === "OBSERVADO";
              const op = m.numero_operacion ?? formatearFecha(m.fecha_operacion);
              return (
                <Group gap={4} justify="flex-end" wrap="nowrap">
                  {abierto ? (
                    <>
                      <Tooltip label="Conciliar con un depósito registrado">
                        <ActionIcon
                          variant="light"
                          aria-label={`Conciliar el abono ${op} con un depósito`}
                          onClick={() => setDialogo({ tipo: "conciliar", movimiento: m })}
                        >
                          <IconLink size={16} />
                        </ActionIcon>
                      </Tooltip>
                      {tiene("cobranzas:registrar") && (
                        <Tooltip label="Registrar como depósito">
                          <ActionIcon
                            variant="subtle"
                            aria-label={`Registrar el abono ${op} como depósito`}
                            onClick={() => setDialogo({ tipo: "registrar", movimiento: m })}
                          >
                            <IconPlus size={16} />
                          </ActionIcon>
                        </Tooltip>
                      )}
                      <Tooltip label="No es cobranza (préstamo, traspaso…)">
                        <ActionIcon
                          variant="subtle"
                          color="red"
                          aria-label={`Marcar el abono ${op} como no cobranza`}
                          onClick={() => setDialogo({ tipo: "excluir", movimiento: m })}
                        >
                          <IconBan size={16} />
                        </ActionIcon>
                      </Tooltip>
                    </>
                  ) : (
                    <Tooltip label="Reabrir: vuelve a quedar por identificar">
                      <ActionIcon
                        variant="subtle"
                        color="gray"
                        aria-label={`Reabrir el abono ${op}`}
                        onClick={() => setDialogo({ tipo: "reabrir", movimiento: m })}
                      >
                        <IconArrowBackUp size={16} />
                      </ActionIcon>
                    </Tooltip>
                  )}
                </Group>
              );
            },
          },
        ]
      : []),
  ];
  const motivo = dialogo?.tipo === "excluir" || dialogo?.tipo === "reabrir" ? dialogo : null;
  return (
    <Stack>
      <PestanasEstado
        w="fit-content"
        etiqueta="Estado del abono"
        valor={(filtros.estado || "") as EstadoMovimientoBanco | ""}
        alCambiar={(estado) => cambiar({ estado })}
        opciones={ESTADOS_ABONO.map((e, i) => ({ ...e, cantidad: conteos[i]?.data?.total }))}
      />
      <TablaDatos
        etiqueta="Abonos del estado de cuenta"
        columnas={columnas}
        filas={consulta.data?.items}
        claveFila={(m) => m.id_movimiento}
        cargando={consulta.isPending}
        error={consulta.error}
        alReintentar={() => void consulta.refetch()}
        vacio="No hay abonos importados para esta cuenta."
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
        opened={dialogo?.tipo === "conciliar" || dialogo?.tipo === "registrar"}
        onClose={() => setDialogo(null)}
        title={
          dialogo?.tipo === "conciliar" ? "Conciliar abono" : "Registrar depósito desde el abono"
        }
        size="lg"
      >
        {dialogo?.tipo === "conciliar" && (
          <ConciliarConDeposito
            movimiento={dialogo.movimiento}
            moneda={moneda}
            alTerminar={() => setDialogo(null)}
          />
        )}
        {dialogo?.tipo === "registrar" && (
          <RegistrarDesdeAbono
            movimiento={dialogo.movimiento}
            moneda={moneda}
            alTerminar={() => setDialogo(null)}
          />
        )}
      </Modal>
      <DialogoMotivo
        abierto={motivo !== null}
        titulo={motivo?.tipo === "excluir" ? "El abono no es una cobranza" : "Reabrir abono"}
        descripcion={
          motivo?.tipo === "excluir"
            ? "Por ejemplo, un préstamo, una devolución o un traspaso entre cuentas de GM."
            : "Vuelve a quedar por identificar."
        }
        etiquetaBoton={motivo?.tipo === "excluir" ? "Marcar como no cobranza" : "Reabrir"}
        peligroso={motivo?.tipo === "excluir"}
        alCerrar={() => setDialogo(null)}
        alConfirmar={async (texto) => {
          if (motivo) {
            const ruta =
              motivo.tipo === "excluir"
                ? "/api/v1/cobranzas/movimientos/{id_movimiento}/excluir"
                : "/api/v1/cobranzas/movimientos/{id_movimiento}/reabrir";
            await resultado(
              api.POST(ruta, {
                params: { path: { id_movimiento: motivo.movimiento.id_movimiento } },
                body: { motivo: texto },
              }),
            );
            await clienteConsultas.invalidateQueries({ queryKey: ["cobranzas"] });
            notificarExito(
              motivo.tipo === "excluir"
                ? "El abono quedó fuera de la cobranza."
                : "El abono volvió a quedar por identificar.",
            );
          }
        }}
      />
    </Stack>
  );
}

/** Conciliación de los depósitos registrados con los estados de cuenta del BCP y del BBVA. */
export function PaginaConciliacion() {
  const { tiene } = usePermisos();
  const gestiona = tiene("conciliacion:gestionar");
  const clienteConsultas = useQueryClient();
  const cuentas = useQuery(consultasCuentas.lista());
  const { filtros, cambiar } = useFiltrosUrl(["cuenta", "vista", "desde", "hasta"] as const);
  const bancarias = (cuentas.data ?? []).filter((c) => c.tipo_cuenta !== "DETRACCIONES");
  const idCuenta = Number(filtros.cuenta) || bancarias[0]?.id_cuenta_empresa;
  const cuenta = bancarias.find((c) => c.id_cuenta_empresa === idCuenta);
  const vista = filtros.vista || "resumen";
  const periodo = rangoDe("este-mes");
  const desde = filtros.desde || periodo.desde;
  const hasta = filtros.hasta || periodo.hasta;
  const reprocesar = useMutation({
    mutationFn: (id: number) =>
      resultado(
        api.POST("/api/v1/cobranzas/movimientos/reprocesar", { body: { id_cuenta_empresa: id } }),
      ),
    onSuccess: async (r) => {
      await clienteConsultas.invalidateQueries({ queryKey: ["cobranzas"] });
      notificarExito(
        `${r.revisados} abonos revisados: ${r.conciliados} conciliados, ${r.pendientes} por identificar.`,
        "Conciliación reprocesada",
      );
    },
    onError: (error) => notificarError(error),
  });

  return (
    <Pagina
      titulo="Conciliación bancaria"
      descripcion="Los abonos de los estados de cuenta del BCP y del BBVA frente a los depósitos registrados."
      acciones={
        gestiona &&
        idCuenta && (
          <Button
            variant="default"
            leftSection={<IconRefresh size={18} />}
            loading={reprocesar.isPending}
            onClick={() => reprocesar.mutate(idCuenta)}
          >
            Reprocesar
          </Button>
        )
      }
    >
      {cuentas.data && bancarias.length === 0 ? (
        <Alert color="blue" title="Primero registre las cuentas de GM">
          La conciliación necesita las cuentas bancarias del BCP y del BBVA (Organización → Cuentas
          de GM).
        </Alert>
      ) : (
        <>
          <Group gap="sm" align="flex-end" wrap="wrap">
            <Select
              label="Cuenta"
              data={bancarias.map((c) => ({
                value: String(c.id_cuenta_empresa),
                label: `${c.banco} · ${c.moneda === "USD" ? "Dólares" : "Soles"} · ${c.numero_cuenta}`,
              }))}
              value={idCuenta ? String(idCuenta) : null}
              onChange={(cuenta) => cambiar({ cuenta })}
              allowDeselect={false}
              w={{ base: "100%", sm: 380 }}
            />
            {vista === "resumen" && (
              <>
                <CampoFecha
                  label="Desde"
                  clearable={false}
                  value={desde}
                  onChange={(valor) => cambiar({ desde: valor })}
                  w={150}
                />
                <CampoFecha
                  label="Hasta"
                  clearable={false}
                  value={hasta}
                  onChange={(valor) => cambiar({ hasta: valor })}
                  w={150}
                />
                <Box pb={6}>
                  <AtajosPeriodo
                    atajos={["este-mes", "mes-anterior", "este-anio"]}
                    desde={desde}
                    hasta={hasta}
                    alElegir={(rango) =>
                      cambiar(
                        rango.desde === periodo.desde && rango.hasta === periodo.hasta
                          ? { desde: null, hasta: null }
                          : rango,
                      )
                    }
                  />
                </Box>
              </>
            )}
          </Group>
          <Tabs
            value={vista}
            onChange={(nueva) => cambiar({ vista: nueva === "resumen" ? null : nueva })}
          >
            <Tabs.List>
              <Tabs.Tab value="resumen">Resumen</Tabs.Tab>
              {gestiona && <Tabs.Tab value="importar">Importar estado de cuenta</Tabs.Tab>}
              <Tabs.Tab value="abonos">Abonos</Tabs.Tab>
            </Tabs.List>
          </Tabs>
          {idCuenta && vista === "resumen" && (
            <Resumen
              idCuenta={idCuenta}
              desde={desde}
              hasta={hasta}
              alImportar={gestiona ? () => cambiar({ vista: "importar" }) : undefined}
            />
          )}
          {idCuenta && vista === "importar" && gestiona && <Importar idCuenta={idCuenta} />}
          {idCuenta && vista === "abonos" && (
            <Movimientos idCuenta={idCuenta} moneda={cuenta?.moneda ?? "PEN"} />
          )}
        </>
      )}
    </Pagina>
  );
}
