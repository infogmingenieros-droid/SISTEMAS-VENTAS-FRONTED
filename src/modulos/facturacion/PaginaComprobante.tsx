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
  TextInput,
  Title,
} from "@mantine/core";
import { schemaResolver, useForm } from "@mantine/form";
import { IconExternalLink, IconLink, IconReceiptRefund } from "@tabler/icons-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useParams } from "react-router";
import { z } from "zod/v4";
import { api, resultado } from "@/api/cliente";
import { esErrorApi, mensajeDeError } from "@/api/errores";
import type { ComprobanteDetalle } from "@/api/esquema";
import { DatosDetalle } from "@/diseno/DatosDetalle";
import { ErrorDeCarga } from "@/diseno/ErrorDeCarga";
import { cambiosDe, textoOpcional } from "@/diseno/formularios";
import { notificarExito } from "@/diseno/notificaciones";
import { Pagina } from "@/diseno/Pagina";
import { consultasFacturacion, nombreTipoNota } from "@/modulos/facturacion/consultas";
import { NoEncontrada } from "@/modulos/sistema/NoEncontrada";
import { usePermisos } from "@/sesion/permisos";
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

function Enlace({ etiqueta, url }: { etiqueta: string; url: string | null }) {
  return url ? (
    <Button
      component="a"
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      variant="light"
      size="xs"
      leftSection={<IconExternalLink size={14} />}
    >
      {etiqueta}
    </Button>
  ) : (
    <Badge variant="default" radius="sm">
      Sin {etiqueta}
    </Badge>
  );
}

/** Comprobante emitido: datos, líneas, totales, cuotas, detracción, notas y enlaces de SUNAT. */
export function PaginaComprobante() {
  const id = Number(useParams().idComprobante);
  const { tiene } = usePermisos();
  const [enlacesAbierto, setEnlacesAbierto] = useState(false);
  const consulta = useQuery(consultasFacturacion.comprobante(id));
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
  const cuotas = c.cronograma_vigente?.cuotas ?? c.cuotas;

  return (
    <Pagina
      titulo={`${esFactura ? "Factura" : "Nota de crédito"} ${c.numero_comprobante}`}
      descripcion={`${c.cliente_razon_social} · emitida el ${formatearFecha(c.fecha_emision)}`}
      acciones={
        <>
          {tiene("comprobantes:emitir") && (
            <Button
              variant="default"
              leftSection={<IconLink size={18} />}
              onClick={() => setEnlacesAbierto(true)}
            >
              Enlaces SUNAT
            </Button>
          )}
          {esFactura && tiene("comprobantes:borrador") && (
            <Button
              variant="default"
              leftSection={<IconReceiptRefund size={18} />}
              component={Link}
              to={`/borradores/nuevo?tipo=NOTA_CREDITO&factura=${c.id_comprobante}`}
            >
              Nota de crédito
            </Button>
          )}
        </>
      }
    >
      <Card>
        <DatosDetalle
          columnas={4}
          datos={[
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
              etiqueta: "Proyecto",
              valor: c.proyecto ? (
                <Anchor component={Link} to={`/proyectos/${c.proyecto.id_proyecto}`}>
                  {c.proyecto.nombre}
                </Anchor>
              ) : null,
            },
            {
              etiqueta: "Condición",
              valor:
                c.condicion_pago === "CREDITO"
                  ? "Al crédito"
                  : c.condicion_pago === "CONTADO"
                    ? "Al contado"
                    : null,
            },
            {
              etiqueta: "Moneda",
              valor: c.tipo_cambio ? `${c.moneda} (T. C. ${c.tipo_cambio})` : c.moneda,
            },
            { etiqueta: "Tipo de operación", valor: c.tipo_operacion },
            { etiqueta: "Emitido en el sistema", valor: formatearFechaHora(c.emitido_en) },
            {
              etiqueta: "Enlaces",
              valor: (
                <Group gap={6}>
                  <Enlace etiqueta="PDF" url={c.enlaces.pdf} />
                  <Enlace etiqueta="XML" url={c.enlaces.xml} />
                  <Enlace etiqueta="CDR" url={c.enlaces.cdr} />
                </Group>
              ),
            },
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
              { etiqueta: "Tipo", valor: nombreTipoNota(c.nota_credito.codigo_tipo_nota) },
              { etiqueta: "Motivo", valor: c.nota_credito.motivo },
              {
                etiqueta: "Afecta el saldo",
                valor: c.nota_credito.afecta_saldo ? "Sí" : "No (solo reprograma cuotas)",
              },
            ]}
          />
          <Text size="xs" c="dimmed" fw={600} tt="uppercase" mt="md" mb={4}>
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
        <Table.ScrollContainer minWidth={640}>
          <Table verticalSpacing="sm" aria-label="Líneas del comprobante">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Descripción</Table.Th>
                <Table.Th style={NUMERICA}>Cantidad</Table.Th>
                <Table.Th style={NUMERICA}>Valor unitario</Table.Th>
                <Table.Th style={NUMERICA}>Importe</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {c.conceptos.map((l) => (
                <Table.Tr key={l.id_comprobante_concepto}>
                  <Table.Td>
                    <Text size="sm">{l.descripcion}</Text>
                    {l.clasificacion_servicio && (
                      <Text size="xs" c="dimmed">
                        {l.clasificacion_servicio}
                      </Text>
                    )}
                  </Table.Td>
                  <Table.Td style={NUMERICA}>
                    {l.cantidad ? `${Number(l.cantidad)} ${l.unidad_medida ?? ""}` : "—"}
                  </Table.Td>
                  <Table.Td style={NUMERICA}>
                    {formatearMoneda(l.valor_unitario, c.moneda)}
                  </Table.Td>
                  <Table.Td style={NUMERICA}>{formatearMoneda(l.importe, c.moneda)}</Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
            <Table.Tfoot>
              <Table.Tr>
                <Table.Th colSpan={3} style={NUMERICA}>
                  Valor de venta
                </Table.Th>
                <Table.Td style={NUMERICA}>{formatearMoneda(c.valor_venta, c.moneda)}</Table.Td>
              </Table.Tr>
              <Table.Tr>
                <Table.Th colSpan={3} style={NUMERICA}>
                  IGV ({Number(c.tasa_igv)} %)
                </Table.Th>
                <Table.Td style={NUMERICA}>{formatearMoneda(c.igv, c.moneda)}</Table.Td>
              </Table.Tr>
              <Table.Tr>
                <Table.Th colSpan={3} style={NUMERICA}>
                  Total
                </Table.Th>
                <Table.Td style={NUMERICA} fw={700}>
                  {formatearMoneda(c.total, c.moneda)}
                </Table.Td>
              </Table.Tr>
            </Table.Tfoot>
          </Table>
        </Table.ScrollContainer>
      </Card>

      {esFactura && (
        <Group grow align="stretch">
          <Card>
            <Title order={4} fz="md" mb="sm">
              Detracción
            </Title>
            {c.detraccion ? (
              <DatosDetalle
                columnas={2}
                datos={[
                  {
                    etiqueta: "Estado",
                    valor: (
                      <Badge variant="light" radius="sm">
                        {c.detraccion.estado}
                      </Badge>
                    ),
                  },
                  {
                    etiqueta: "Monto",
                    valor: c.detraccion.monto
                      ? `${formatearMoneda(c.detraccion.monto, "PEN")} (${Number(c.detraccion.porcentaje)} %)`
                      : null,
                  },
                  { etiqueta: "Código", valor: c.detraccion.codigo_bien_servicio },
                  {
                    etiqueta: "Constancia",
                    valor: c.detraccion.numero_constancia
                      ? `${c.detraccion.numero_constancia} · ${formatearFecha(c.detraccion.fecha)}`
                      : null,
                  },
                ]}
              />
            ) : (
              <Text size="sm" c="dimmed">
                Sin detracción registrada.
              </Text>
            )}
          </Card>
          <Card>
            <Title order={4} fz="md" mb="sm">
              {c.cronograma_vigente
                ? `Cuotas vigentes (${c.cronograma_vigente.origen_numero})`
                : "Cuotas"}
            </Title>
            {cuotas.length === 0 ? (
              <Text size="sm" c="dimmed">
                {c.condicion_pago === "CONTADO"
                  ? "Al contado: vence en la emisión."
                  : "Sin cronograma registrado."}
              </Text>
            ) : (
              <Table verticalSpacing={4} aria-label="Cuotas">
                <Table.Tbody>
                  {cuotas.map((q) => (
                    <Table.Tr key={q.numero}>
                      <Table.Td>Cuota {q.numero}</Table.Td>
                      <Table.Td>{formatearFecha(q.vencimiento)}</Table.Td>
                      <Table.Td style={NUMERICA}>{formatearMoneda(q.monto, c.moneda)}</Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            )}
          </Card>
        </Group>
      )}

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
        opened={enlacesAbierto}
        onClose={() => setEnlacesAbierto(false)}
        title={`Enlaces de ${c.numero_comprobante}`}
        size="lg"
      >
        {enlacesAbierto && (
          <DialogoEnlaces comprobante={c} alCerrar={() => setEnlacesAbierto(false)} />
        )}
      </Modal>
    </Pagina>
  );
}
