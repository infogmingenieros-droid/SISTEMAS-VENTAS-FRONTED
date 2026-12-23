import {
  Alert,
  Anchor,
  Badge,
  Button,
  Card,
  Group,
  Menu,
  Modal,
  Skeleton,
  Stack,
  Table,
  Text,
  TextInput,
  Title,
  Tooltip,
} from "@mantine/core";
import { schemaResolver, useForm } from "@mantine/form";
import {
  IconChevronDown,
  IconEdit,
  IconLink,
  IconPencil,
  IconReceiptRefund,
  IconTrash,
} from "@tabler/icons-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import { z } from "zod/v4";
import { api, resultado } from "@/api/cliente";
import { esErrorApi, mensajeDeError } from "@/api/errores";
import type { ComprobanteDetalle } from "@/api/esquema";
import { consultasReferencia } from "@/api/referencias";
import { DatosDetalle } from "@/diseno/DatosDetalle";
import { DialogoMotivo } from "@/diseno/DialogoMotivo";
import { ErrorDeCarga } from "@/diseno/ErrorDeCarga";
import { cambiosDe, textoOpcional } from "@/diseno/formularios";
import { notificarExito } from "@/diseno/notificaciones";
import { Pagina } from "@/diseno/Pagina";
import { ESTADOS_COBRANZA } from "@/modulos/cobranzas/consultas";
import { DialogoBloqueado, DialogoDatosInternos } from "@/modulos/facturacion/AccionesComprobante";
import { BloquesFactura, BotonArchivo } from "@/modulos/facturacion/BloquesComprobante";
import { describirTipoOperacion } from "@/modulos/facturacion/calculos";
import { consultasFacturacion, nombreTipoNota } from "@/modulos/facturacion/consultas";
import { aplanarContratos } from "@/modulos/facturacion/FormularioFactura";
import { consultasProyectos, nombreContrato } from "@/modulos/proyectos/consultas";
import { NoEncontrada } from "@/modulos/sistema/NoEncontrada";
import { usePermisos } from "@/sesion/permisos";
import { multiplicar, sumar } from "@/utilidades/decimal";
import { formatearFecha, formatearFechaHora, formatearMoneda } from "@/utilidades/formato";

const NUMERICA = { textAlign: "right", whiteSpace: "nowrap" } as const;
const ENLACE = z
  .string()
  .trim()
  .refine((e) => e === "" || /^https:\/\/\S+$/.test(e), { error: "Debe empezar con https://" });

function DialogoEnlaces({
  comprobante,
  alCerrar,
}: {
  comprobante: ComprobanteDetalle;
  alCerrar: () => void;
}) {
  const clienteConsultas = useQueryClient();
  const iniciales = {
    pdf: comprobante.enlaces.pdf ?? "",
    xml: comprobante.enlaces.xml ?? "",
    cdr: comprobante.enlaces.cdr ?? "",
  };
  const formulario = useForm({
    mode: "uncontrolled",
    initialValues: iniciales,
    validate: schemaResolver(z.object({ pdf: ENLACE, xml: ENLACE, cdr: ENLACE }), { sync: true }),
  });
  const guardar = useMutation({
    mutationFn: (v: typeof iniciales) =>
      resultado(
        api.PATCH("/api/v1/comprobantes/{id_comprobante}/enlaces", {
          params: { path: { id_comprobante: comprobante.id_comprobante } },
          body: cambiosDe(
            {
              pdf: comprobante.enlaces.pdf,
              xml: comprobante.enlaces.xml,
              cdr: comprobante.enlaces.cdr,
            },
            { pdf: textoOpcional(v.pdf), xml: textoOpcional(v.xml), cdr: textoOpcional(v.cdr) },
          ),
        }),
      ),
    onSuccess: async () => {
      await clienteConsultas.invalidateQueries({ queryKey: ["comprobantes"] });
      notificarExito("Los enlaces del comprobante quedaron guardados.");
      alCerrar();
    },
  });
  return (
    <form onSubmit={formulario.onSubmit((v) => guardar.mutate(v))} noValidate>
      <Stack>
        {guardar.isError && <Alert color="red">{mensajeDeError(guardar.error)}</Alert>}
        <Text size="sm" c="dimmed">
          Enlaces a los archivos generados en SUNAT (por ejemplo, en Google Drive).
        </Text>
        <TextInput
          label="PDF"
          placeholder="https://…"
          key={formulario.key("pdf")}
          {...formulario.getInputProps("pdf")}
        />
        <TextInput
          label="XML"
          placeholder="https://…"
          key={formulario.key("xml")}
          {...formulario.getInputProps("xml")}
        />
        <TextInput
          label="CDR (constancia de recepción)"
          placeholder="https://…"
          key={formulario.key("cdr")}
          {...formulario.getInputProps("cdr")}
        />
        <Group justify="flex-end">
          <Button variant="default" onClick={alCerrar}>
            Cancelar
          </Button>
          <Button type="submit" loading={guardar.isPending}>
            Guardar enlaces
          </Button>
        </Group>
      </Stack>
    </form>
  );
}

/**
 * Archivos de SUNAT enlazados: solo los que existen. Si no hay ninguno se dice con discreción
 * y, a quien puede, se ofrece agregarlos.
 */
function Archivos({
  enlaces,
  alAgregar,
}: {
  enlaces: ComprobanteDetalle["enlaces"];
  alAgregar?: () => void;
}) {
  const archivos = [
    ["Ver PDF", enlaces.pdf],
    ["XML", enlaces.xml],
    ["CDR", enlaces.cdr],
  ].filter((a): a is [string, string] => Boolean(a[1]));
  if (archivos.length === 0) {
    return (
      <Group gap={6} wrap="wrap">
        <Text size="sm" c="dimmed">
          Sin archivos enlazados
        </Text>
        {alAgregar && (
          <Anchor component="button" type="button" size="sm" onClick={alAgregar}>
            Agregar enlaces
          </Anchor>
        )}
      </Group>
    );
  }
  return (
    <Group gap={6}>
      {archivos.map(([etiqueta, url]) => (
        <BotonArchivo key={etiqueta} etiqueta={etiqueta} url={url} />
      ))}
    </Group>
  );
}

function simplificar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/** El motivo dice lo mismo que el nombre del tipo de nota (p. ej. «ERROR EN LA DESCRIPCIÓN»). */
export function motivoRepiteTipo(motivo: string | null, codigoTipo: string | null): boolean {
  if (!motivo || !codigoTipo) {
    return !motivo;
  }
  const tipo = simplificar(nombreTipoNota(codigoTipo));
  const texto = simplificar(motivo);
  return texto.length > 0 && tipo.includes(texto);
}

type Dialogo = "enlaces" | "datos" | "corregir" | "eliminar" | null;

/** Contrato u orden de servicio del comprobante, con su número y tipo. */
function useContrato(idProyecto: number | null, idContrato: number | null): string | null {
  const proyecto = useQuery({
    ...consultasProyectos.detalle(idProyecto ?? 0),
    enabled: idProyecto !== null && idContrato !== null,
  });
  if (idContrato === null) {
    return null;
  }
  const contrato = aplanarContratos(proyecto.data?.contratos ?? []).find(
    (x) => x.id_contrato === idContrato,
  );
  return contrato ? nombreContrato(contrato) : `Contrato ${idContrato}`;
}

/** Nombre de cada entregable del catálogo, para la columna «Código» del detalle. */
function useEntregables(): Map<number, string> {
  const lineas = useQuery(consultasReferencia.lineasServicio());
  return new Map(
    (lineas.data ?? []).flatMap((l) =>
      l.entregables.map((e) => [e.id_tipo_entregable, `${l.codigo} · ${e.nombre}`] as const),
    ),
  );
}

/**
 * Ficha del comprobante (cabecera y detalle) con los botones de mantenimiento de la
 * especificación: nuevo, editar y eliminar. Editar cambia los datos internos; si lo
 * registrado no coincide con lo emitido en SUNAT, se corrige el registro (mismo número).
 */
export function PaginaComprobante() {
  const id = Number(useParams().idComprobante);
  const navegar = useNavigate();
  const clienteConsultas = useQueryClient();
  const { tiene } = usePermisos();
  // «?accion=corregir» (desde los comprobantes de un proyecto) abre la corrección del registro.
  const [parametros] = useSearchParams();
  const [dialogo, setDialogo] = useState<Dialogo>(
    parametros.get("accion") === "corregir" ? "corregir" : null,
  );
  const consulta = useQuery(consultasFacturacion.comprobante(id));
  const entregables = useEntregables();
  const contrato = useContrato(
    consulta.data?.proyecto?.id_proyecto ?? null,
    consulta.data?.id_contrato ?? null,
  );
  if (consulta.isPending) {
    return <Skeleton h={480} radius="md" />;
  }
  if (consulta.isError) {
    return esErrorApi(consulta.error) && consulta.error.estado === 404 ? (
      <NoEncontrada />
    ) : (
      <ErrorDeCarga error={consulta.error} alReintentar={() => void consulta.refetch()} />
    );
  }
  const c = consulta.data;
  const esFactura = c.codigo_sunat === "01";
  const reprograma = c.nota_credito?.codigo_tipo_nota === "13";
  const bloqueos = c.bloqueos ?? [];
  const tasa = Number(c.tasa_igv) / 100;
  const estado = c.estado_cobranza ? ESTADOS_COBRANZA[c.estado_cobranza] : null;
  const puedeEditar = tiene("comprobantes:borrador") || tiene("comprobantes:emitir");
  const puedeCorregir = tiene("comprobantes:emitir");
  const puedeEliminar = tiene("comprobantes:anular") && bloqueos.length === 0;
  const puedeNota = esFactura && tiene("comprobantes:borrador") && c.estado_cobranza !== "ANULADA";
  const formaPago =
    c.condicion_pago === "CREDITO"
      ? "Al crédito"
      : c.condicion_pago === "CONTADO"
        ? "Al contado · vence en la emisión"
        : null;

  const corregir = async (motivo: string) => {
    const borrador = await resultado(
      api.POST("/api/v1/borradores/correcciones", {
        body: { id_comprobante: c.id_comprobante, motivo },
      }),
    );
    await clienteConsultas.invalidateQueries({ queryKey: ["comprobantes"] });
    notificarExito(
      `Se abrió el borrador de corrección de ${c.numero_comprobante}: al emitirlo, reemplaza al registro con el mismo número.`,
      "Corrección abierta",
    );
    navegar(`/borradores/${borrador.id_borrador}`);
  };
  const eliminar = async (motivo: string) => {
    await resultado(
      api.POST("/api/v1/comprobantes/{id_comprobante}/eliminar", {
        params: { path: { id_comprobante: c.id_comprobante } },
        body: { motivo },
      }),
    );
    await clienteConsultas.invalidateQueries({ queryKey: ["comprobantes"] });
    notificarExito(`Se eliminó el registro de ${c.numero_comprobante}; su número quedó libre.`);
    navegar("/comprobantes");
  };

  return (
    <Pagina
      titulo={`${esFactura ? "Factura" : "Nota de crédito"} ${c.numero_comprobante}`}
      miga={c.numero_comprobante}
      volver="/comprobantes"
      insignias={
        esFactura
          ? estado && (
              <Badge color={estado.color} variant="light" radius="sm">
                {estado.etiqueta}
              </Badge>
            )
          : c.nota_credito && (
              <Badge color="orange" variant="outline" radius="sm">
                {nombreTipoNota(c.nota_credito.codigo_tipo_nota)}
              </Badge>
            )
      }
      descripcion={`${c.cliente_razon_social} · emitida el ${formatearFecha(c.fecha_emision)}`}
      acciones={
        <>
          {puedeNota && (
            <Button
              variant="default"
              leftSection={<IconReceiptRefund size={18} />}
              component={Link}
              to={`/borradores/nuevo?tipo=NOTA_CREDITO&factura=${c.id_comprobante}`}
            >
              Nota de crédito
            </Button>
          )}
          {puedeEditar && (
            <Button leftSection={<IconPencil size={18} />} onClick={() => setDialogo("datos")}>
              Editar datos internos
            </Button>
          )}
          {(puedeCorregir || puedeEliminar) && (
            <Menu position="bottom-end" withinPortal width={230}>
              <Menu.Target>
                <Button variant="default" rightSection={<IconChevronDown size={16} />}>
                  Más
                </Button>
              </Menu.Target>
              <Menu.Dropdown>
                {puedeCorregir && (
                  <Menu.Item
                    leftSection={<IconEdit size={16} />}
                    onClick={() => setDialogo("corregir")}
                  >
                    Corregir el registro
                  </Menu.Item>
                )}
                {puedeCorregir && (
                  <Menu.Item
                    leftSection={<IconLink size={16} />}
                    onClick={() => setDialogo("enlaces")}
                  >
                    Enlaces SUNAT
                  </Menu.Item>
                )}
                {puedeEliminar && (
                  <>
                    {puedeCorregir && <Menu.Divider />}
                    <Menu.Item
                      color="red"
                      leftSection={<IconTrash size={16} />}
                      onClick={() => setDialogo("eliminar")}
                    >
                      Eliminar registro
                    </Menu.Item>
                  </>
                )}
              </Menu.Dropdown>
            </Menu>
          )}
        </>
      }
    >
      {c.id_borrador_correccion && (
        <Alert color="yellow" title="Corrección en curso">
          Este registro se está corrigiendo en el{" "}
          <Anchor component={Link} to={`/borradores/${c.id_borrador_correccion}`}>
            borrador n.° {c.id_borrador_correccion}
          </Anchor>
          : al emitirlo, reemplazará a este registro con el mismo número.
        </Alert>
      )}

      <Card>
        <Title order={4} fz="md" mb="sm">
          Datos generales
        </Title>
        <DatosDetalle
          columnas={4}
          datos={[
            { etiqueta: "Serie y número", valor: c.numero_comprobante },
            { etiqueta: "Fecha de emisión", valor: formatearFecha(c.fecha_emision) },
            {
              etiqueta: "Cliente",
              valor: (
                <Anchor
                  component={Link}
                  to={`/clientes/${c.cliente.id_contratante}`}
                >{`${c.cliente_numero_documento} · ${c.cliente_razon_social}`}</Anchor>
              ),
            },
            { etiqueta: "Dirección", valor: c.direccion?.direccion },
            {
              etiqueta: "Moneda",
              valor: c.tipo_cambio ? `${c.moneda} (T. C. ${c.tipo_cambio})` : c.moneda,
            },
            { etiqueta: "IGV", valor: `${Number(c.tasa_igv)} %` },
            {
              etiqueta: "Proyecto",
              valor: c.proyecto ? (
                <Anchor component={Link} to={`/proyectos/${c.proyecto.id_proyecto}`}>
                  {c.proyecto.nombre}
                </Anchor>
              ) : null,
            },
            // Campos propios de la factura: en una nota de crédito solo se muestran si tienen dato.
            ...(esFactura || contrato
              ? [{ etiqueta: "Contrato u orden de servicio", valor: contrato }]
              : []),
            ...(esFactura || reprograma ? [{ etiqueta: "Forma de pago", valor: formaPago }] : []),
            ...(esFactura
              ? [
                  {
                    etiqueta: "Cobranza",
                    valor: estado ? (
                      <Anchor component={Link} to={`/cobranzas/facturas/${c.id_comprobante}`}>
                        {estado.etiqueta}
                      </Anchor>
                    ) : null,
                  },
                  {
                    etiqueta: "Tipo de operación",
                    valor: describirTipoOperacion(c.tipo_operacion),
                  },
                ]
              : []),
            { etiqueta: "Registrado en el sistema", valor: formatearFechaHora(c.emitido_en) },
            {
              etiqueta: "Archivos",
              valor: (
                <Archivos
                  enlaces={c.enlaces}
                  alAgregar={puedeCorregir ? () => setDialogo("enlaces") : undefined}
                />
              ),
            },
            ...(c.observacion
              ? [{ etiqueta: "Observación", valor: c.observacion, completo: true }]
              : []),
          ]}
        />
      </Card>

      {c.nota_credito && (
        <Card>
          <Title order={4} fz="md" mb="sm">
            Nota de crédito
          </Title>
          <DatosDetalle
            columnas={3}
            datos={[
              // El motivo se omite si solo repite el tipo de nota que ya muestra la cabecera.
              ...(motivoRepiteTipo(c.nota_credito.motivo, c.nota_credito.codigo_tipo_nota)
                ? []
                : [{ etiqueta: "Motivo", valor: c.nota_credito.motivo }]),
              {
                etiqueta: "Afecta el saldo",
                valor: c.nota_credito.afecta_saldo
                  ? "Sí"
                  : reprograma
                    ? "No (solo reprograma las cuotas)"
                    : "No (corrige datos sin importe)",
              },
            ]}
          />
          <Text size="xs" c="dimmed" fw={600} tt="uppercase" lts="0.04em" mt="md" mb={4}>
            Facturas modificadas
          </Text>
          {c.nota_credito.facturas.map((f) => (
            <Text key={f.id_comprobante} size="sm">
              <Anchor component={Link} to={`/comprobantes/${f.id_comprobante}`}>
                {f.numero_comprobante}
              </Anchor>{" "}
              · {formatearFecha(f.fecha_emision)} · afectado{" "}
              {formatearMoneda(f.monto_afectado, c.moneda)}
            </Text>
          ))}
        </Card>
      )}

      <Card>
        <Title order={4} fz="md" mb="sm">
          Detalle
        </Title>
        <Table.ScrollContainer minWidth={760}>
          <Table verticalSpacing="sm" aria-label="Líneas del comprobante">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Descripción</Table.Th>
                <Table.Th>Unidad</Table.Th>
                <Table.Th style={NUMERICA}>Cantidad</Table.Th>
                <Table.Th style={NUMERICA}>
                  <Tooltip label="Precio por unidad sin IGV (catálogo SUNAT)" withArrow>
                    <span>Valor unitario</span>
                  </Tooltip>
                </Table.Th>
                <Table.Th style={NUMERICA}>Subtotal</Table.Th>
                <Table.Th style={NUMERICA}>IGV</Table.Th>
                <Table.Th style={NUMERICA}>Total</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {c.conceptos.map((l) => {
                const igv = l.importe ? multiplicar(l.importe, tasa) : null;
                return (
                  <Table.Tr key={l.id_comprobante_concepto}>
                    <Table.Td>
                      <Text size="sm">{l.descripcion}</Text>
                      {(l.id_tipo_entregable || l.clasificacion_servicio) && (
                        <Text size="xs" c="dimmed">
                          {(l.id_tipo_entregable && entregables.get(l.id_tipo_entregable)) ??
                            l.clasificacion_servicio}
                        </Text>
                      )}
                    </Table.Td>
                    <Table.Td>{l.unidad_medida === "NIU" ? "Unidad" : "Servicio"}</Table.Td>
                    <Table.Td style={NUMERICA}>{l.cantidad ? Number(l.cantidad) : "—"}</Table.Td>
                    <Table.Td style={NUMERICA}>
                      {formatearMoneda(l.valor_unitario, c.moneda)}
                    </Table.Td>
                    <Table.Td style={NUMERICA}>{formatearMoneda(l.importe, c.moneda)}</Table.Td>
                    <Table.Td style={NUMERICA}>{formatearMoneda(igv, c.moneda)}</Table.Td>
                    <Table.Td style={NUMERICA}>
                      {formatearMoneda(l.importe && igv ? sumar([l.importe, igv]) : null, c.moneda)}
                    </Table.Td>
                  </Table.Tr>
                );
              })}
            </Table.Tbody>
            <Table.Tfoot>
              <Table.Tr>
                <Table.Th colSpan={4} style={NUMERICA}>
                  Totales del comprobante
                </Table.Th>
                <Table.Td style={NUMERICA}>{formatearMoneda(c.valor_venta, c.moneda)}</Table.Td>
                <Table.Td style={NUMERICA}>{formatearMoneda(c.igv, c.moneda)}</Table.Td>
                <Table.Td style={NUMERICA} fw={700}>
                  {formatearMoneda(c.total, c.moneda)}
                </Table.Td>
              </Table.Tr>
            </Table.Tfoot>
          </Table>
        </Table.ScrollContainer>
      </Card>

      {esFactura && <BloquesFactura comprobante={c} />}

      {esFactura && (c.notas_credito ?? []).length > 0 && (
        <Card>
          <Title order={4} fz="md" mb="sm">
            Notas de crédito de esta factura
          </Title>
          {(c.notas_credito ?? []).map((n) => (
            <Text key={n.id_comprobante} size="sm">
              <Anchor component={Link} to={`/comprobantes/${n.id_comprobante}`}>
                {n.numero_comprobante}
              </Anchor>{" "}
              · {formatearFecha(n.fecha_emision)} · {formatearMoneda(n.monto_afectado, c.moneda)}
            </Text>
          ))}
        </Card>
      )}

      <Modal
        opened={dialogo === "enlaces"}
        onClose={() => setDialogo(null)}
        title={`Enlaces de ${c.numero_comprobante}`}
        size="lg"
      >
        {dialogo === "enlaces" && (
          <DialogoEnlaces comprobante={c} alCerrar={() => setDialogo(null)} />
        )}
      </Modal>
      <Modal
        opened={dialogo === "datos"}
        onClose={() => setDialogo(null)}
        title={`Datos internos de ${c.numero_comprobante}`}
        size="lg"
      >
        {dialogo === "datos" && (
          <DialogoDatosInternos
            comprobante={c}
            puedeCorregir={puedeCorregir}
            alCorregir={() => setDialogo("corregir")}
            alCerrar={() => setDialogo(null)}
          />
        )}
      </Modal>
      <DialogoBloqueado
        abierto={(dialogo === "corregir" || dialogo === "eliminar") && bloqueos.length > 0}
        titulo={
          dialogo === "corregir"
            ? "No se puede corregir el registro"
            : "No se puede eliminar el registro"
        }
        bloqueos={bloqueos}
        alCerrar={() => setDialogo(null)}
      />
      <DialogoMotivo
        abierto={dialogo === "corregir" && bloqueos.length === 0}
        titulo={`Corregir el registro de ${c.numero_comprobante}`}
        descripcion="Se abrirá un borrador con los datos registrados para corregirlos. Al emitirlo, reemplazará a este registro con el mismo número y fecha. Úselo cuando lo registrado no coincide con lo emitido en SUNAT."
        etiquetaBoton="Abrir la corrección"
        peligroso={false}
        alConfirmar={corregir}
        alCerrar={() => setDialogo(null)}
      />
      <DialogoMotivo
        abierto={dialogo === "eliminar" && bloqueos.length === 0}
        titulo={`Eliminar el registro de ${c.numero_comprobante}`}
        descripcion="Úselo solo si el comprobante se registró por error (por ejemplo, duplicado). El número quedará libre para registrarlo de nuevo. Lo emitido en SUNAT se corrige con una nota de crédito."
        etiquetaBoton="Eliminar registro"
        alConfirmar={eliminar}
        alCerrar={() => setDialogo(null)}
      />
    </Pagina>
  );
}
