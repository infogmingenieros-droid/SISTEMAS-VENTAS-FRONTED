import {
  ActionIcon,
  Alert,
  Button,
  Card,
  Divider,
  Grid,
  Group,
  Paper,
  Select,
  SimpleGrid,
  Stack,
  Table,
  Text,
  Textarea,
  Title,
} from "@mantine/core";
import { schemaResolver, useForm } from "@mantine/form";
import { IconChevronDown, IconCopy, IconTrash } from "@tabler/icons-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";
import { useNavigate } from "react-router";
import { z } from "zod/v4";
import { api, resultado } from "@/api/cliente";
import { mensajeDeError } from "@/api/errores";
import type { BorradorSalida, Calculo, ComprobanteDetalle } from "@/api/esquema";
import { consultasReferencia } from "@/api/referencias";
import { CampoMonto, SelectorCliente } from "@/diseno/campos";
import { erroresPorCampo, textoOpcional } from "@/diseno/formularios";
import { TarjetaResumen } from "@/diseno/TarjetaResumen";
import { consultasClientes } from "@/modulos/clientes/consultas";
import { estimarTotales, type TotalesEstimados } from "@/modulos/facturacion/calculos";
import {
  consultasFacturacion,
  NOTAS_PARCIALES,
  NOTAS_TOTALES,
  nombreTipoNota,
  nuevaClave,
  TIPOS_NOTA,
  type TipoNota,
} from "@/modulos/facturacion/consultas";
import {
  type CuotaEditable,
  EditorCuotas,
  EditorLineas,
  type LineaEditable,
  lineaVacia,
  valorVentaEstimado,
} from "@/modulos/facturacion/EditorLineas";
import { FilaResumen, ResumenComprobante } from "@/modulos/facturacion/ResumenComprobante";
import { decimalParaApi, sumar } from "@/utilidades/decimal";
import { formatearFecha, formatearMoneda, hoyEnLima } from "@/utilidades/formato";
import { montoParaApi } from "@/utilidades/montos";

interface FacturaElegida {
  clave: string;
  id_factura: number;
  numero: string;
  total: string;
  monto_afectado: number | string;
}

export interface ValoresNota {
  codigo_tipo_nota: TipoNota;
  motivo: string;
  facturas: FacturaElegida[];
  sustento_multiple: string;
  observacion: string;
  conceptos: LineaEditable[];
  cuotas: CuotaEditable[];
}

const esquema = z
  .object({
    codigo_tipo_nota: z.string(),
    motivo: z
      .string()
      .trim()
      .min(3, { error: "Indique el motivo (se imprime en la nota)." })
      .max(1000),
    facturas: z.array(
      z.object({
        clave: z.string(),
        id_factura: z.number(),
        numero: z.string(),
        total: z.string(),
        monto_afectado: z.union([z.number(), z.string()]),
      }),
    ),
    sustento_multiple: z.string().max(500),
    observacion: z.string().max(1000),
    conceptos: z.array(z.any()),
    cuotas: z.array(
      z.object({
        clave: z.string(),
        vencimiento: z.string().nullable(),
        monto: z.union([z.number(), z.string()]),
      }),
    ),
  })
  .check((contexto) => {
    const v = contexto.value;
    const error = (path: (string | number)[], message: string) =>
      contexto.issues.push({ code: "custom", message, input: v, path });
    if (v.facturas.length === 0) error(["facturas"], "Agregue la factura que modifica la nota.");
    if (v.facturas.length > 1) {
      if (NOTAS_TOTALES.includes(v.codigo_tipo_nota) || v.codigo_tipo_nota === "13") {
        error(["facturas"], "Este tipo de nota modifica una sola factura.");
      }
      if (v.sustento_multiple.trim() === "")
        error(["sustento_multiple"], "Con varias facturas, SUNAT exige el sustento.");
      v.facturas.forEach((f, i) => {
        if (!(Number(f.monto_afectado) > 0))
          error(["facturas", i, "monto_afectado"], "Indique el importe afectado.");
      });
    }
    if (v.codigo_tipo_nota === "13") {
      if (v.cuotas.length === 0) error(["cuotas"], "Indique el nuevo cronograma de cuotas.");
      v.cuotas.forEach((c, i) => {
        if (!c.vencimiento) error(["cuotas", i, "vencimiento"], "Indique el vencimiento.");
        if (!(Number(c.monto) > 0)) error(["cuotas", i, "monto"], "Mayor que 0.");
      });
    }
  });

/** Líneas con datos (las vacías no se envían: en anulaciones y en la nota 13 son opcionales). */
function lineasConDatos(lineas: readonly LineaEditable[]): LineaEditable[] {
  return lineas.filter(
    (l) => l.descripcion.trim() !== "" || (l.valor_unitario !== "" && Number(l.valor_unitario) > 0),
  );
}

export function cuerpoNota(v: ValoresNota) {
  return {
    tipo: "NOTA_CREDITO" as const,
    codigo_tipo_nota: v.codigo_tipo_nota,
    motivo: v.motivo.trim(),
    facturas: v.facturas.map((f) => ({
      id_factura: f.id_factura,
      monto_afectado:
        v.facturas.length > 1 || f.monto_afectado !== "" ? montoParaApi(f.monto_afectado) : null,
    })),
    sustento_multiple: v.facturas.length > 1 ? textoOpcional(v.sustento_multiple) : null,
    observacion: textoOpcional(v.observacion),
    conceptos: lineasConDatos(v.conceptos).map((c) => ({
      id_tipo_entregable: c.id_tipo_entregable ? Number(c.id_tipo_entregable) : null,
      descripcion: c.descripcion.trim(),
      cantidad: decimalParaApi(c.cantidad, 6) ?? "1",
      unidad_medida: c.unidad_medida as "ZZ" | "NIU",
      valor_unitario: decimalParaApi(c.valor_unitario === "" ? 0 : c.valor_unitario, 6) ?? "0",
    })),
    cuotas:
      v.codigo_tipo_nota === "13"
        ? v.cuotas.map((c, i) => ({
            numero: i + 1,
            vencimiento: c.vencimiento ?? "",
            monto: montoParaApi(c.monto) ?? "0",
          }))
        : [],
  };
}

export function valoresDeNota(b?: BorradorSalida, factura?: ComprobanteDetalle): ValoresNota {
  return {
    codigo_tipo_nota: (b?.codigo_tipo_nota as TipoNota | undefined) ?? "01",
    motivo: b?.motivo ?? "",
    facturas: b
      ? b.facturas.map((f) => ({
          clave: nuevaClave(),
          id_factura: f.id_factura,
          numero: f.numero_comprobante,
          total: f.total_factura,
          monto_afectado: f.monto_afectado ? Number(f.monto_afectado) : "",
        }))
      : factura
        ? [
            {
              clave: nuevaClave(),
              id_factura: factura.id_comprobante,
              numero: factura.numero_comprobante,
              total: factura.total ?? "0",
              monto_afectado: "",
            },
          ]
        : [],
    sustento_multiple: b?.sustento_multiple ?? "",
    observacion: b?.observacion ?? "",
    conceptos: b?.conceptos.length
      ? b.conceptos.map((c) => ({
          clave: nuevaClave(),
          id_tipo_entregable: c.id_tipo_entregable ? String(c.id_tipo_entregable) : null,
          descripcion: c.descripcion,
          cantidad: Number(c.cantidad),
          unidad_medida: c.unidad_medida,
          valor_unitario: Number(c.valor_unitario),
        }))
      : [lineaVacia()],
    cuotas:
      b?.cuotas.map((c) => ({
        clave: nuevaClave(),
        vencimiento: c.vencimiento,
        monto: Number(c.monto),
      })) ?? [],
  };
}

function Seccion({
  titulo,
  descripcion,
  destacada = false,
  children,
}: {
  titulo: string;
  descripcion?: string;
  /** Resalta la sección que define el importe de la nota (tipos parciales). */
  destacada?: boolean;
  children: ReactNode;
}) {
  return (
    <Card
      style={
        destacada
          ? { borderColor: "var(--mantine-primary-color-filled)", borderWidth: 1 }
          : undefined
      }
      withBorder
    >
      <Title order={4} fz="md">
        {titulo}
      </Title>
      {descripcion && (
        <Text size="xs" c={destacada ? undefined : "dimmed"} mb="md">
          {descripcion}
        </Text>
      )}
      <Stack mt={descripcion ? 0 : "md"}>{children}</Stack>
    </Card>
  );
}

const CODIGOS_POR_CAMPO: Record<string, string> = {
  SUSTENTO_REQUERIDO: "sustento_multiple",
  CUOTAS_REQUERIDAS: "cuotas",
  FACTURA_AL_CONTADO: "facturas",
  AJUSTE_MULTIPLE: "facturas",
  ANULACION_MULTIPLE: "facturas",
  FACTURAS_INCOMPATIBLES: "facturas",
  FACTURA_REPETIDA: "facturas",
};

/**
 * Editor del borrador de una nota de crédito (catálogo 09). Las anulaciones y devoluciones
 * totales copian las líneas de la factura; la nota 13 reprograma las cuotas con importes 0.00.
 */
export function FormularioNotaCredito({
  borrador,
  facturaInicial,
  soloLectura,
  alGuardar,
}: {
  borrador?: BorradorSalida;
  facturaInicial?: ComprobanteDetalle;
  soloLectura: boolean;
  alGuardar: (borrador: BorradorSalida) => void;
}) {
  const clienteConsultas = useQueryClient();
  const navegar = useNavigate();
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [idCliente, setIdCliente] = useState<string | null>(
    borrador
      ? String(borrador.cliente.id_contratante)
      : facturaInicial
        ? String(facturaInicial.cliente.id_contratante)
        : null,
  );
  const moneda = borrador?.moneda ?? facturaInicial?.moneda ?? "PEN";
  const formulario = useForm<ValoresNota>({
    mode: "controlled",
    initialValues: valoresDeNota(borrador, facturaInicial),
    validate: schemaResolver(esquema, { sync: true }),
  });
  const v = formulario.getValues();
  const facturas = useQuery({
    ...consultasFacturacion.comprobantes({
      tipo: "01",
      idCliente: idCliente ? Number(idCliente) : undefined,
      desplazamiento: 0,
      limite: 100,
    }),
    enabled: idCliente !== null && !soloLectura,
  });
  const elegidas = new Set(v.facturas.map((f) => f.id_factura));
  const clienteElegido = useQuery({
    ...consultasClientes.detalle(Number(idCliente)),
    enabled: idCliente !== null && !borrador && !facturaInicial,
  });
  const [mostrarLineas, setMostrarLineas] = useState(false);
  const opcionesFactura = (facturas.data?.items ?? [])
    .filter((f) => !elegidas.has(f.id_comprobante))
    .map((f) => ({
      value: String(f.id_comprobante),
      label: `${f.numero_comprobante} · ${formatearFecha(f.fecha_emision)} · ${formatearMoneda(f.total, f.moneda)}`,
    }));
  const agregarFactura = (valor: string | null) => {
    const factura = facturas.data?.items.find((f) => String(f.id_comprobante) === valor);
    if (factura) {
      formulario.insertListItem("facturas", {
        clave: nuevaClave(),
        id_factura: factura.id_comprobante,
        numero: factura.numero_comprobante,
        total: factura.total ?? "0",
        monto_afectado: "",
      });
    }
  };

  const guardar = useMutation({
    mutationFn: (valores: ValoresNota) =>
      borrador
        ? resultado(
            api.PUT("/api/v1/borradores/{id_borrador}", {
              params: { path: { id_borrador: borrador.id_borrador } },
              body: cuerpoNota(valores),
            }),
          )
        : resultado(api.POST("/api/v1/borradores", { body: cuerpoNota(valores) })),
    onSuccess: async (guardado) => {
      await clienteConsultas.invalidateQueries({ queryKey: ["borradores"] });
      alGuardar(guardado);
    },
    onError: (error) => {
      const porCampo = erroresPorCampo(error, Object.keys(v), CODIGOS_POR_CAMPO);
      if (porCampo) {
        formulario.setErrors(porCampo);
      }
      setErrorGeneral(mensajeDeError(error));
    },
  });

  const esTotal = NOTAS_TOTALES.includes(v.codigo_tipo_nota);
  const esParcial = NOTAS_PARCIALES.includes(v.codigo_tipo_nota);
  const conLineas = lineasConDatos(v.conceptos).length > 0;
  const lineasColapsadas = esTotal && !mostrarLineas && !conLineas;
  const varias = v.facturas.length > 1;
  const tasaIgv = useQuery({ ...consultasReferencia.tasaIgv(hoyEnLima()), enabled: !soloLectura });
  const estimado = estimarTotales(valorVentaEstimado(v.conceptos), tasaIgv.data?.porcentaje);
  const datosCliente =
    borrador?.cliente ??
    (facturaInicial
      ? {
          nombre_empresa: facturaInicial.cliente_razon_social,
          nro_documento: facturaInicial.cliente_numero_documento,
        }
      : clienteElegido.data);
  const clienteFijo = soloLectura || v.facturas.length > 0;

  const totalesDescripcion = esTotal
    ? "La nota afecta el 100 % de la factura y copia sus líneas."
    : v.codigo_tipo_nota === "13"
      ? "Opcional: la nota 13 no cambia importes; sus líneas van en 0.00."
      : v.codigo_tipo_nota === "03"
        ? "La nota 03 corrige la descripción: escriba el texto correcto (DICE / DEBE DECIR) con valor 0.00."
        : "Indique los importes que se reducen (sin IGV): su total es el importe que afecta la nota.";

  /** Importe afectado de una factura cuando la nota modifica solo una (lo fija el backend). */
  const importeUnico = (f: FacturaElegida) => {
    if (esTotal) {
      return `100 % · ${formatearMoneda(f.total, moneda)}`;
    }
    if (v.codigo_tipo_nota === "13" || v.codigo_tipo_nota === "03") {
      return formatearMoneda(0, moneda);
    }
    return estimado.total ? formatearMoneda(estimado.total, moneda) : "—";
  };

  return (
    <form
      onSubmit={formulario.onSubmit((valores) => {
        setErrorGeneral(null);
        guardar.mutate(valores);
      })}
      noValidate
    >
      <Grid gap="lg">
        <Grid.Col span={{ base: 12, lg: 8 }}>
          <Stack gap="md">
            {errorGeneral && (
              <Alert color="red" role="alert">
                {errorGeneral}
              </Alert>
            )}
            <Seccion titulo="Tipo y motivo">
              <Select
                label="Tipo de nota (catálogo 09 de SUNAT)"
                data={TIPOS_NOTA}
                allowDeselect={false}
                disabled={soloLectura}
                key={formulario.key("codigo_tipo_nota")}
                {...formulario.getInputProps("codigo_tipo_nota")}
              />
              <Textarea
                label="Motivo"
                withAsterisk
                autosize
                minRows={2}
                placeholder="Sustento que se imprime en la nota"
                disabled={soloLectura}
                key={formulario.key("motivo")}
                {...formulario.getInputProps("motivo")}
              />
            </Seccion>

            <Seccion titulo="Facturas que modifica" descripcion="Todas del mismo cliente y moneda.">
              {clienteFijo ? (
                datosCliente && (
                  <TarjetaResumen
                    datos={[
                      { etiqueta: "Cliente", valor: datosCliente.nombre_empresa },
                      { etiqueta: "RUC", valor: datosCliente.nro_documento },
                    ]}
                  />
                )
              ) : (
                <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
                  <SelectorCliente
                    label="Cliente"
                    withAsterisk
                    soloActivos={false}
                    value={idCliente}
                    onChange={setIdCliente}
                  />
                  <Select
                    label="Factura"
                    placeholder={
                      idCliente ? "Busque por número de factura" : "Elija primero el cliente"
                    }
                    searchable
                    disabled={idCliente === null}
                    value={null}
                    nothingFoundMessage="Sin facturas"
                    data={opcionesFactura}
                    onChange={agregarFactura}
                  />
                </SimpleGrid>
              )}
              {clienteFijo && !soloLectura && (
                <Select
                  label="Agregar factura"
                  placeholder="Busque por número de factura"
                  searchable
                  value={null}
                  nothingFoundMessage="Sin facturas"
                  data={opcionesFactura}
                  onChange={agregarFactura}
                />
              )}
              {formulario.errors.facturas && (
                <Text size="sm" c="red">
                  {formulario.errors.facturas}
                </Text>
              )}
              {v.facturas.length > 0 && (
                <Table verticalSpacing="xs" aria-label="Facturas modificadas" className="gm-tabla">
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th>Factura</Table.Th>
                      <Table.Th style={{ textAlign: "right" }}>Total</Table.Th>
                      <Table.Th style={{ textAlign: "right" }}>Importe afectado</Table.Th>
                      <Table.Th w={48} />
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {v.facturas.map((f, i) => (
                      <Table.Tr key={f.clave}>
                        <Table.Td fw={600}>{f.numero}</Table.Td>
                        <Table.Td style={{ textAlign: "right" }} className="gm-numero">
                          {formatearMoneda(f.total, moneda)}
                        </Table.Td>
                        <Table.Td style={{ textAlign: "right" }}>
                          {varias ? (
                            <CampoMonto
                              aria-label={`Importe afectado de ${f.numero}`}
                              withAsterisk
                              placeholder="0.00"
                              moneda={moneda}
                              allowNegative={false}
                              disabled={soloLectura}
                              styles={{ input: { textAlign: "right" } }}
                              classNames={{
                                input: esParcial ? "gm-numero gm-campo-destacado" : "gm-numero",
                              }}
                              key={formulario.key(`facturas.${i}.monto_afectado`)}
                              {...formulario.getInputProps(`facturas.${i}.monto_afectado`)}
                            />
                          ) : (
                            <span
                              className={esParcial ? "gm-importe-destacado gm-numero" : "gm-numero"}
                            >
                              {importeUnico(f)}
                            </span>
                          )}
                        </Table.Td>
                        <Table.Td>
                          {!soloLectura && (
                            <ActionIcon
                              variant="subtle"
                              color="red"
                              aria-label={`Quitar ${f.numero}`}
                              onClick={() => formulario.removeListItem("facturas", i)}
                            >
                              <IconTrash size={16} />
                            </ActionIcon>
                          )}
                        </Table.Td>
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              )}
              {varias && (
                <Textarea
                  label="Sustento (varias facturas)"
                  withAsterisk
                  autosize
                  disabled={soloLectura}
                  key={formulario.key("sustento_multiple")}
                  {...formulario.getInputProps("sustento_multiple")}
                />
              )}
            </Seccion>

            <Seccion
              titulo="Líneas"
              descripcion={totalesDescripcion}
              destacada={esParcial && !soloLectura}
            >
              {lineasColapsadas ? (
                <Paper withBorder radius="md" p="md" bg="var(--gm-superficie-suave)">
                  <Group justify="space-between" gap="sm">
                    <Group gap="sm" wrap="nowrap" style={{ minWidth: 0, flex: 1 }}>
                      <IconCopy size={20} color="var(--mantine-color-dimmed)" aria-hidden />
                      <Text size="sm">
                        Las líneas se copian de la factura afectada; no necesita escribirlas.
                      </Text>
                    </Group>
                    {!soloLectura && (
                      <Button
                        variant="subtle"
                        size="compact-sm"
                        rightSection={<IconChevronDown size={14} />}
                        onClick={() => setMostrarLineas(true)}
                      >
                        Escribir las líneas
                      </Button>
                    )}
                  </Group>
                </Paper>
              ) : (
                <>
                  <EditorLineas
                    formulario={formulario}
                    moneda={moneda}
                    entregableObligatorio={false}
                    soloLectura={soloLectura}
                  />
                  {esTotal && !soloLectura && (
                    <Button
                      variant="subtle"
                      size="compact-sm"
                      w="fit-content"
                      leftSection={<IconCopy size={14} />}
                      onClick={() => {
                        formulario.setFieldValue("conceptos", [lineaVacia()]);
                        setMostrarLineas(false);
                      }}
                    >
                      Usar las líneas de la factura
                    </Button>
                  )}
                </>
              )}
            </Seccion>

            {v.codigo_tipo_nota === "13" && (
              <Seccion
                titulo="Nuevo cronograma de cuotas"
                descripcion="Reemplaza las cuotas pendientes de la factura; deben sumar su neto pendiente."
              >
                {formulario.errors.cuotas && (
                  <Text size="sm" c="red">
                    {formulario.errors.cuotas}
                  </Text>
                )}
                <EditorCuotas formulario={formulario} moneda={moneda} soloLectura={soloLectura} />
              </Seccion>
            )}

            <Seccion titulo="Observación">
              <Textarea
                aria-label="Observación"
                placeholder="Texto adicional que se imprime en la nota (opcional)"
                autosize
                minRows={2}
                disabled={soloLectura}
                key={formulario.key("observacion")}
                {...formulario.getInputProps("observacion")}
              />
            </Seccion>
          </Stack>
        </Grid.Col>
        <Grid.Col span={{ base: 12, lg: 4 }}>
          <ResumenNota
            valores={v}
            moneda={moneda}
            calculo={borrador?.calculo}
            modificado={formulario.isDirty()}
            estimado={estimado}
            tasaIgv={tasaIgv.data?.porcentaje}
            lineasDeFactura={esTotal && !conLineas}
            soloLectura={soloLectura}
            guardando={guardar.isPending}
            esNuevo={borrador === undefined}
            alCancelar={() => navegar("/borradores")}
          />
        </Grid.Col>
      </Grid>
    </form>
  );
}

/** Resumen lateral de la nota: tipo del catálogo 09, facturas afectadas e importes. */
function ResumenNota({
  valores,
  moneda,
  calculo,
  modificado,
  estimado,
  tasaIgv,
  lineasDeFactura,
  soloLectura,
  guardando,
  esNuevo,
  alCancelar,
}: {
  valores: ValoresNota;
  moneda: string;
  calculo: Calculo | null | undefined;
  modificado: boolean;
  estimado: TotalesEstimados;
  tasaIgv: string | undefined;
  /** Anulación o devolución total sin líneas propias: los importes son los de la factura. */
  lineasDeFactura: boolean;
  soloLectura: boolean;
  guardando: boolean;
  esNuevo: boolean;
  alCancelar: () => void;
}) {
  const usarCalculo = calculo !== null && calculo !== undefined && !modificado;
  const ceros = valores.codigo_tipo_nota === "13";
  const totalFacturas = sumar(valores.facturas.map((f) => f.total));
  let gravadas: string;
  let igv: string;
  let total: string;
  let porcentaje = tasaIgv;
  if (usarCalculo) {
    gravadas = formatearMoneda(calculo.valor_venta, moneda);
    igv = formatearMoneda(calculo.igv, moneda);
    total = formatearMoneda(calculo.total, moneda);
    porcentaje = calculo.tasa_igv;
  } else if (ceros) {
    gravadas = igv = total = formatearMoneda(0, moneda);
  } else if (lineasDeFactura) {
    gravadas = igv = "De la factura";
    total = valores.facturas.length > 0 ? formatearMoneda(totalFacturas, moneda) : "—";
  } else {
    gravadas = formatearMoneda(estimado.valorVenta, moneda);
    igv = formatearMoneda(estimado.igv, moneda);
    total = formatearMoneda(estimado.total, moneda);
  }
  return (
    <ResumenComprobante
      calculado={usarCalculo}
      fechaCalculo={usarCalculo ? formatearFecha(calculo.fecha_referencia) : undefined}
      soloLectura={soloLectura}
      guardando={guardando}
      textoGuardar={esNuevo ? "Guardar borrador" : "Guardar cambios"}
      alCancelar={alCancelar}
    >
      <FilaResumen etiqueta="Tipo (catálogo 09)" valor={valores.codigo_tipo_nota} />
      <Text size="sm" fw={500} mt={-6}>
        {nombreTipoNota(valores.codigo_tipo_nota).replace(/^\d+ · /, "")}
      </Text>
      <FilaResumen
        etiqueta={valores.facturas.length > 1 ? "Facturas afectadas" : "Factura afectada"}
        valor={valores.facturas.map((f) => f.numero).join(", ") || "—"}
      />
      <FilaResumen etiqueta="Moneda" valor={moneda} />
      <Divider />
      <FilaResumen etiqueta="Op. gravadas (valor de venta)" valor={gravadas} />
      <FilaResumen etiqueta={`IGV${porcentaje ? ` (${Number(porcentaje)} %)` : ""}`} valor={igv} />
      <FilaResumen etiqueta="Importe total" valor={total} destacado />
    </ResumenComprobante>
  );
}
