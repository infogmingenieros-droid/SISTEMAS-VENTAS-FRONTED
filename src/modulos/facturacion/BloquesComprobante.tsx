import {
  Anchor,
  Badge,
  Button,
  Card,
  Group,
  SimpleGrid,
  Stack,
  Table,
  Text,
  Title,
} from "@mantine/core";
import { IconExternalLink } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { Link } from "react-router";
import type { ComprobanteDetalle } from "@/api/esquema";
import { DatosDetalle } from "@/diseno/DatosDetalle";
import { consultasCobranzas, ESTADOS_COBRANZA } from "@/modulos/cobranzas/consultas";
import {
  consultasDetracciones,
  ESTADOS_DETRACCION,
  type EstadoDetraccion,
} from "@/modulos/detracciones/consultas";
import { usePermisos } from "@/sesion/permisos";
import { formatearFecha, formatearMoneda } from "@/utilidades/formato";

const NUMERICA = { textAlign: "right", whiteSpace: "nowrap" } as const;

/** Botón a un archivo externo (PDF, XML, CDR, constancia), abierto en otra pestaña. */
export function BotonArchivo({ etiqueta, url }: { etiqueta: string; url: string }) {
  return (
    <Button
      component="a"
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      variant="light"
      size="compact-sm"
      rightSection={<IconExternalLink size={14} />}
    >
      {etiqueta}
    </Button>
  );
}

function Bloque({
  titulo,
  accion,
  children,
}: {
  titulo: string;
  accion?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Card>
      <Group justify="space-between" align="center" mb="sm" gap="xs">
        <Title order={4} fz="md">
          {titulo}
        </Title>
        {accion}
      </Group>
      {children}
    </Card>
  );
}

/**
 * Detracción de la factura. Con permiso de lectura de detracciones se completa con quién la
 * depositó, el enlace a la constancia y el motivo cuando no aplica.
 */
function BloqueDetraccion({ comprobante: c }: { comprobante: ComprobanteDetalle }) {
  const { tiene } = usePermisos();
  const d = c.detraccion;
  const detalle = useQuery({
    ...consultasDetracciones.deFactura(c.id_comprobante),
    enabled: d !== null && d !== undefined && tiene("detracciones:leer"),
  });
  if (!d) {
    return (
      <Bloque titulo="Detracción">
        <Text size="sm" c="dimmed">
          Sin detracción registrada.
        </Text>
      </Bloque>
    );
  }
  const estado = ESTADOS_DETRACCION[d.estado as EstadoDetraccion];
  const extra = detalle.data;
  const noAplica = d.estado === "NO_APLICA";
  return (
    <Bloque
      titulo="Detracción"
      accion={
        <Badge color={estado?.color ?? "gray"} variant="light" radius="sm">
          {estado?.etiqueta ?? d.estado}
        </Badge>
      }
    >
      {noAplica ? (
        <Text size="sm" c="dimmed">
          {extra?.observacion ??
            "La factura no quedó sujeta a detracción al emitirse (monto menor al mínimo o servicio no sujeto)."}
        </Text>
      ) : (
        <Stack gap="sm">
          <DatosDetalle
            columnas={2}
            compacto
            datos={[
              {
                etiqueta: "Monto",
                valor: d.monto ? (
                  <span className="gm-numero">
                    {formatearMoneda(d.monto, "PEN")} ({Number(d.porcentaje)} %)
                  </span>
                ) : null,
              },
              { etiqueta: "Código del bien o servicio", valor: d.codigo_bien_servicio },
              {
                etiqueta: "Constancia",
                valor: d.numero_constancia ? (
                  <span className="gm-numero">
                    {d.numero_constancia} · {formatearFecha(d.fecha)}
                  </span>
                ) : (
                  "Por registrar"
                ),
              },
              ...(extra?.depositado_por
                ? [
                    {
                      etiqueta: "Depositado por",
                      valor:
                        extra.depositado_por === "PROVEEDOR" ? "GM (autodetracción)" : "Cliente",
                    },
                  ]
                : []),
            ]}
          />
          {extra?.hipervinculo && (
            <Group>
              <BotonArchivo etiqueta="Ver constancia" url={extra.hipervinculo} />
            </Group>
          )}
        </Stack>
      )}
    </Bloque>
  );
}

function BloqueCuotas({ comprobante: c }: { comprobante: ComprobanteDetalle }) {
  const cuotas = c.cronograma_vigente?.cuotas ?? c.cuotas;
  return (
    <Bloque
      titulo={
        c.cronograma_vigente ? `Cuotas vigentes (${c.cronograma_vigente.origen_numero})` : "Cuotas"
      }
    >
      {cuotas.length === 0 ? (
        <Text size="sm" c="dimmed">
          Sin cronograma registrado.
        </Text>
      ) : (
        <Table verticalSpacing={4} aria-label="Cuotas">
          <Table.Tbody>
            {cuotas.map((q) => (
              <Table.Tr key={q.numero}>
                <Table.Td>Cuota {q.numero}</Table.Td>
                <Table.Td className="gm-numero">{formatearFecha(q.vencimiento)}</Table.Td>
                <Table.Td style={NUMERICA} className="gm-numero">
                  {formatearMoneda(q.monto, c.moneda)}
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      )}
    </Bloque>
  );
}

/** Fila «concepto … importe» del resumen de cobranza. */
function Fila({
  etiqueta,
  valor,
  fuerte = false,
}: {
  etiqueta: string;
  valor: string;
  fuerte?: boolean;
}) {
  return (
    <Group justify="space-between" gap="sm" wrap="nowrap">
      <Text size="sm" c={fuerte ? undefined : "dimmed"} fw={fuerte ? 600 : undefined}>
        {etiqueta}
      </Text>
      <Text size="sm" fw={fuerte ? 700 : 500} className="gm-numero">
        {valor}
      </Text>
    </Group>
  );
}

/** Cobranza de la factura: neto a cobrar, pagos aplicados y saldo (de `/cobranzas/facturas`). */
function BloqueCobranza({ idComprobante }: { idComprobante: number }) {
  const consulta = useQuery(consultasCobranzas.factura(idComprobante));
  const f = consulta.data;
  if (!f) {
    return null;
  }
  const estado = ESTADOS_COBRANZA[f.estado];
  return (
    <Bloque
      titulo="Cobranza"
      accion={
        <Badge color={estado.color} variant="light" radius="sm">
          {estado.etiqueta}
        </Badge>
      }
    >
      <Stack gap={6}>
        <Fila etiqueta="Neto a cobrar" valor={formatearMoneda(f.importe_neto, f.moneda)} />
        <Fila etiqueta="Pagos aplicados" valor={formatearMoneda(f.pagado, f.moneda)} />
        {Number(f.ajustes_faltante) !== 0 && (
          <Fila
            etiqueta="Ajustes por faltante"
            valor={formatearMoneda(f.ajustes_faltante, f.moneda)}
          />
        )}
        {Number(f.ajustes_excedente) !== 0 && (
          <Fila
            etiqueta="Ajustes por excedente"
            valor={formatearMoneda(f.ajustes_excedente, f.moneda)}
          />
        )}
        <Fila etiqueta="Saldo" valor={formatearMoneda(f.saldo, f.moneda)} fuerte />
        {f.pagos.length > 0 && (
          <Table verticalSpacing={2} mt={4} aria-label="Pagos aplicados">
            <Table.Tbody>
              {f.pagos.slice(0, 4).map((p) => (
                <Table.Tr key={p.id_aplicacion}>
                  <Table.Td className="gm-numero">{formatearFecha(p.fecha_abono)}</Table.Td>
                  <Table.Td>
                    <Text size="sm" truncate>
                      {p.banco}
                      {p.numero_operacion ? ` · Op. ${p.numero_operacion}` : ""}
                    </Text>
                  </Table.Td>
                  <Table.Td style={NUMERICA} className="gm-numero">
                    {formatearMoneda(p.monto_aplicado, f.moneda)}
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        )}
        <Anchor component={Link} to={`/cobranzas/facturas/${idComprobante}`} size="sm" mt={4}>
          {f.pagos.length > 4 ? `Ver los ${f.pagos.length} pagos` : "Ver la cobranza"}
        </Anchor>
      </Stack>
    </Bloque>
  );
}

/**
 * Bloque inferior de la ficha de una factura: detracción, cuotas (solo al crédito) y cobranza,
 * en columnas del mismo alto.
 */
export function BloquesFactura({ comprobante: c }: { comprobante: ComprobanteDetalle }) {
  const { tiene } = usePermisos();
  const cuotas = c.cronograma_vigente?.cuotas ?? c.cuotas;
  // Al contado no hay cronograma: la forma de pago ya lo dice en los datos generales.
  const conCuotas = cuotas.length > 0 || c.condicion_pago !== "CONTADO";
  const conCobranza = tiene("cobranzas:leer");
  const bloques = 1 + (conCuotas ? 1 : 0) + (conCobranza ? 1 : 0);
  return (
    <SimpleGrid cols={{ base: 1, md: Math.min(bloques, 2), xl: bloques }} spacing="lg">
      <BloqueDetraccion comprobante={c} />
      {conCuotas && <BloqueCuotas comprobante={c} />}
      {conCobranza && <BloqueCobranza idComprobante={c.id_comprobante} />}
    </SimpleGrid>
  );
}
