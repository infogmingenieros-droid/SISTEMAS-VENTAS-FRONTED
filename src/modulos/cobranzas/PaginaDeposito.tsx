import {
  Alert,
  Anchor,
  Badge,
  Button,
  Card,
  Group,
  Modal,
  Skeleton,
  Stack,
  Table,
  Text,
  Title,
  Tooltip,
} from "@mantine/core";
import {
  IconArrowBackUp,
  IconBan,
  IconEdit,
  IconExternalLink,
  IconPlus,
} from "@tabler/icons-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useParams } from "react-router";
import { api, resultado } from "@/api/cliente";
import { esErrorApi, mensajeDeError } from "@/api/errores";
import type { AplicacionSalida, DepositoDetalle } from "@/api/esquema";
import { SelectorCliente } from "@/diseno/campos";
import { DatosDetalle } from "@/diseno/DatosDetalle";
import { DialogoMotivo } from "@/diseno/DialogoMotivo";
import { ErrorDeCarga } from "@/diseno/ErrorDeCarga";
import { notificarExito } from "@/diseno/notificaciones";
import { Pagina } from "@/diseno/Pagina";
import {
  CANALES,
  consultasCobranzas,
  ESTADOS_APLICACION,
  etiqueta,
} from "@/modulos/cobranzas/consultas";
import {
  type AplicacionEditable,
  aplicacionesParaApi,
  EditorAplicaciones,
} from "@/modulos/cobranzas/EditorAplicaciones";
import { FormularioDeposito } from "@/modulos/cobranzas/FormularioDeposito";
import { NoEncontrada } from "@/modulos/sistema/NoEncontrada";
import { usePermisos } from "@/sesion/permisos";
import { formatearFecha, formatearFechaHora, formatearMoneda } from "@/utilidades/formato";

const NUMERICA = { textAlign: "right", whiteSpace: "nowrap" } as const;

function AplicarDeposito({
  deposito,
  alTerminar,
}: {
  deposito: DepositoDetalle;
  alTerminar: () => void;
}) {
  const clienteConsultas = useQueryClient();
  const [idCliente, setIdCliente] = useState<string | null>(null);
  const [aplicaciones, setAplicaciones] = useState<AplicacionEditable[]>([]);
  const aplicar = useMutation({
    mutationFn: () =>
      resultado(
        api.POST("/api/v1/cobranzas/depositos/{id_deposito}/aplicaciones", {
          params: { path: { id_deposito: deposito.id_deposito } },
          body: { aplicaciones: aplicacionesParaApi(aplicaciones) },
        }),
      ),
    onSuccess: async () => {
      await clienteConsultas.invalidateQueries({ queryKey: ["cobranzas"] });
      notificarExito("El depósito quedó aplicado a las facturas.");
      alTerminar();
    },
  });
  return (
    <Stack>
      {aplicar.isError && <Alert color="red">{mensajeDeError(aplicar.error)}</Alert>}
      <SelectorCliente
        label="Cliente que pagó"
        soloActivos={false}
        value={idCliente}
        onChange={(v) => {
          setIdCliente(v);
          setAplicaciones([]);
        }}
      />
      <EditorAplicaciones
        idCliente={idCliente ? Number(idCliente) : null}
        monedaDeposito={deposito.moneda}
        disponible={deposito.disponible}
        aplicaciones={aplicaciones}
        alCambiar={setAplicaciones}
      />
      <Group justify="flex-end">
        <Button variant="default" onClick={alTerminar}>
          Cancelar
        </Button>
        <Button
          disabled={aplicacionesParaApi(aplicaciones).length === 0}
          loading={aplicar.isPending}
          onClick={() => aplicar.mutate()}
        >
          Aplicar
        </Button>
      </Group>
    </Stack>
  );
}

/** Depósito con sus aplicaciones: aplicar el saldo libre, revertir, corregir o anular. */
export function PaginaDeposito() {
  const id = Number(useParams().idDeposito);
  const { tiene } = usePermisos();
  const registra = tiene("cobranzas:registrar");
  const clienteConsultas = useQueryClient();
  const [dialogo, setDialogo] = useState<"aplicar" | "editar" | "anular" | null>(null);
  const [aRevertir, setARevertir] = useState<AplicacionSalida | null>(null);
  const consulta = useQuery(consultasCobranzas.deposito(id));
  const refrescar = () => clienteConsultas.invalidateQueries({ queryKey: ["cobranzas"] });

  if (consulta.isPending) {
    return <Skeleton h={420} radius="md" />;
  }
  if (consulta.isError) {
    return esErrorApi(consulta.error) && consulta.error.estado === 404 ? (
      <NoEncontrada />
    ) : (
      <ErrorDeCarga error={consulta.error} alReintentar={() => void consulta.refetch()} />
    );
  }
  const d = consulta.data;
  const vigente = d.estado === "VIGENTE";
  const aplicacion = ESTADOS_APLICACION[d.estado_aplicacion];

  return (
    <Pagina
      titulo={`Depósito de ${formatearMoneda(d.monto, d.moneda)}`}
      miga={`Depósito #${d.id_deposito}`}
      volver="/cobranzas/depositos"
      descripcion={`${d.banco} · ${d.numero_operacion ? `operación ${d.numero_operacion}` : "sin n.º de operación"} · abonado el ${formatearFecha(d.fecha_abono)}`}
      acciones={
        registra &&
        vigente && (
          <>
            <Button
              variant="default"
              color="red"
              leftSection={<IconBan size={18} />}
              onClick={() => setDialogo("anular")}
            >
              Anular
            </Button>
            <Button
              variant="default"
              leftSection={<IconEdit size={18} />}
              onClick={() => setDialogo("editar")}
            >
              Corregir
            </Button>
            {Number(d.disponible) > 0 && (
              <Button leftSection={<IconPlus size={18} />} onClick={() => setDialogo("aplicar")}>
                Aplicar a facturas
              </Button>
            )}
          </>
        )
      }
    >
      {!vigente && (
        <Alert color="gray" title="Depósito anulado">
          Motivo: {d.motivo_anulacion}
        </Alert>
      )}
      <Card>
        <DatosDetalle
          columnas={4}
          datos={[
            {
              etiqueta: "Cuenta",
              valor: d.numero_cuenta
                ? `${d.banco} · ${d.numero_cuenta}`
                : `${d.banco} (cuenta por identificar)`,
            },
            { etiqueta: "Canal", valor: etiqueta(CANALES, d.canal) },
            { etiqueta: "Depositado por", valor: d.depositado_por },
            // El tipo de cambio solo importa en un depósito en dólares.
            ...(d.moneda === "PEN" ? [] : [{ etiqueta: "Tipo de cambio", valor: d.tipo_cambio }]),
            { etiqueta: "Aplicado", valor: formatearMoneda(d.aplicado, d.moneda) },
            {
              etiqueta: "Sin aplicar",
              valor: (
                <Text fw={700} size="sm">
                  {formatearMoneda(d.disponible, d.moneda)}
                </Text>
              ),
            },
            {
              etiqueta: "Estado",
              valor: (
                <Group gap={4}>
                  {aplicacion && (
                    <Badge color={aplicacion.color} variant="light" radius="sm">
                      {aplicacion.etiqueta}
                    </Badge>
                  )}
                  <Badge color={d.conciliado ? "teal" : "gray"} variant="dot" radius="sm">
                    {d.conciliado ? "Conciliado con el banco" : "Sin conciliar"}
                  </Badge>
                </Group>
              ),
            },
            {
              etiqueta: "Voucher",
              valor: d.hipervinculo_voucher ? (
                <Button
                  component="a"
                  href={d.hipervinculo_voucher}
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="light"
                  size="compact-sm"
                  leftSection={<IconExternalLink size={14} />}
                >
                  Ver voucher
                </Button>
              ) : null,
            },
            {
              etiqueta: "Registrado",
              valor: d.registrado_por
                ? `${d.registrado_por} · ${formatearFechaHora(d.registrado_en)}`
                : "Registro histórico (migrado)",
            },
            ...(d.observacion ? [{ etiqueta: "Observación", valor: d.observacion }] : []),
          ]}
        />
      </Card>
      <Card>
        <Title order={4} fz="md" mb="sm">
          Aplicaciones
        </Title>
        {d.aplicaciones.length === 0 ? (
          <Text size="sm" c="dimmed">
            El depósito aún no se aplicó a ninguna factura.
          </Text>
        ) : (
          <Table verticalSpacing="sm" aria-label="Aplicaciones">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Factura</Table.Th>
                <Table.Th>Cliente</Table.Th>
                <Table.Th style={NUMERICA}>Aplicado</Table.Th>
                <Table.Th style={NUMERICA}>Consumido del depósito</Table.Th>
                <Table.Th>Registró</Table.Th>
                {registra && vigente && (
                  <Table.Th style={{ textAlign: "right" }}>Acciones</Table.Th>
                )}
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {d.aplicaciones.map((a) => (
                <Table.Tr key={a.id_aplicacion}>
                  <Table.Td>
                    <Anchor
                      component={Link}
                      to={`/cobranzas/facturas/${a.id_comprobante}`}
                      fw={600}
                      className="gm-numero"
                    >
                      {a.numero_comprobante}
                    </Anchor>
                  </Table.Td>
                  <Table.Td>{a.cliente_razon_social}</Table.Td>
                  <Table.Td style={NUMERICA} className="gm-numero">
                    {formatearMoneda(a.monto_aplicado, a.moneda_factura)}
                  </Table.Td>
                  <Table.Td style={NUMERICA} className="gm-numero">
                    {formatearMoneda(a.monto_consumido, d.moneda)}
                  </Table.Td>
                  <Table.Td>
                    <Text size="xs" c="dimmed">
                      {a.aplicado_por ?? "Histórico"}{" "}
                      {a.aplicado_en ? `· ${formatearFechaHora(a.aplicado_en)}` : ""}
                    </Text>
                  </Table.Td>
                  {registra && vigente && (
                    <Table.Td style={{ textAlign: "right" }}>
                      <Tooltip label="El monto vuelve a quedar disponible en el depósito">
                        <Button
                          variant="subtle"
                          color="red"
                          size="compact-sm"
                          leftSection={<IconArrowBackUp size={16} />}
                          aria-label={`Revertir la aplicación a ${a.numero_comprobante}`}
                          onClick={() => setARevertir(a)}
                        >
                          Revertir
                        </Button>
                      </Tooltip>
                    </Table.Td>
                  )}
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        )}
      </Card>
      <Modal
        opened={dialogo === "aplicar" || dialogo === "editar"}
        onClose={() => setDialogo(null)}
        title={dialogo === "aplicar" ? "Aplicar a facturas" : "Corregir depósito"}
        size="xl"
      >
        {dialogo === "aplicar" && (
          <AplicarDeposito deposito={d} alTerminar={() => setDialogo(null)} />
        )}
        {dialogo === "editar" && (
          <FormularioDeposito
            deposito={d}
            alCancelar={() => setDialogo(null)}
            alGuardar={() => {
              setDialogo(null);
              notificarExito("El depósito quedó corregido.");
            }}
          />
        )}
      </Modal>
      <DialogoMotivo
        abierto={dialogo === "anular"}
        titulo="Anular depósito"
        descripcion="Solo se anula un depósito sin aplicaciones ni conciliación. No se borra: queda anulado con su motivo."
        etiquetaBoton="Anular depósito"
        alCerrar={() => setDialogo(null)}
        alConfirmar={async (motivo) => {
          await resultado(
            api.POST("/api/v1/cobranzas/depositos/{id_deposito}/anular", {
              params: { path: { id_deposito: d.id_deposito } },
              body: { motivo },
            }),
          );
          await refrescar();
          notificarExito("El depósito quedó anulado.");
        }}
      />
      <DialogoMotivo
        abierto={aRevertir !== null}
        titulo={`Revertir la aplicación a ${aRevertir?.numero_comprobante ?? ""}`}
        descripcion="El monto vuelve a quedar disponible en el depósito y el saldo de la factura se recalcula."
        etiquetaBoton="Revertir"
        alCerrar={() => setARevertir(null)}
        alConfirmar={async (motivo) => {
          if (aRevertir) {
            await resultado(
              api.POST("/api/v1/cobranzas/aplicaciones/{id_aplicacion}/revertir", {
                params: { path: { id_aplicacion: aRevertir.id_aplicacion } },
                body: { motivo },
              }),
            );
            await refrescar();
            notificarExito("La aplicación quedó revertida.");
          }
        }}
      />
    </Pagina>
  );
}
