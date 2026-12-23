import {
  ActionIcon,
  Anchor,
  Badge,
  Button,
  Card,
  Divider,
  Group,
  Progress,
  Stack,
  Text,
  Tooltip,
} from "@mantine/core";
import {
  IconAlertTriangle,
  IconEdit,
  IconExternalLink,
  IconLink,
  IconPlus,
  IconReceipt,
} from "@tabler/icons-react";
import type { ContratoSalida, DocumentoContratoSalida } from "@/api/esquema";
import { DatosDetalle } from "@/diseno/DatosDetalle";
import { InsigniaActivo } from "@/diseno/Insignias";
import { TextoRecortado } from "@/diseno/TextoRecortado";
import {
  nombreTipoDocumentoContrato,
  TIPOS_CONTRATO,
  textoPlazo,
  tituloContrato,
} from "@/modulos/proyectos/consultas";
import { comparar } from "@/utilidades/decimal";
import { formatearFecha, formatearMoneda } from "@/utilidades/formato";

export interface AccionesContrato {
  editarContrato: (contrato: ContratoSalida) => void;
  agregarAdenda: (principal: ContratoSalida) => void;
  agregarDocumento: (contrato: ContratoSalida) => void;
  editarDocumento: (contrato: ContratoSalida, documento: DocumentoContratoSalida) => void;
}

function Documentos({
  contrato,
  acciones,
}: {
  contrato: ContratoSalida;
  acciones: AccionesContrato | null;
}) {
  if (contrato.documentos.length === 0) {
    return (
      <Text size="sm" c="dimmed">
        Sin documentos de respaldo. Adjunte el enlace al contrato firmado o a su constancia.
      </Text>
    );
  }
  return (
    <Stack gap={6}>
      {contrato.documentos.map((documento) => (
        <Group
          key={documento.id_documento}
          gap="xs"
          wrap="nowrap"
          justify="space-between"
          py={4}
          style={{ borderBottom: "1px solid var(--mantine-color-default-border)" }}
        >
          <Group gap="xs" wrap="nowrap" style={{ minWidth: 0 }}>
            <Text size="sm" fw={500} style={{ whiteSpace: "nowrap" }}>
              {nombreTipoDocumentoContrato(documento.tipo_documento)}
            </Text>
            <TextoRecortado
              c="dimmed"
              lineas={1}
              vacio=""
              texto={[
                documento.numero_documento,
                formatearFecha(documento.fecha_documento),
                documento.observacion,
              ]
                .filter((parte) => parte && parte !== "—")
                .join(" · ")}
            />
            {!documento.activo && (
              <InsigniaActivo activo={false} size="xs" textos={["Vigente", "De baja"]} />
            )}
          </Group>
          <Group gap={4} wrap="nowrap" style={{ flexShrink: 0 }}>
            {documento.hipervinculo && (
              <Button
                component="a"
                href={documento.hipervinculo}
                target="_blank"
                rel="noopener noreferrer"
                variant="subtle"
                size="compact-sm"
                leftSection={<IconExternalLink size={14} />}
                aria-label={`Abrir ${nombreTipoDocumentoContrato(documento.tipo_documento)}`}
              >
                Abrir PDF
              </Button>
            )}
            {acciones && (
              <Button
                variant="subtle"
                color="gray"
                size="compact-sm"
                leftSection={<IconEdit size={14} />}
                aria-label="Editar documento"
                onClick={() => acciones.editarDocumento(contrato, documento)}
              >
                Editar
              </Button>
            )}
          </Group>
        </Group>
      ))}
    </Stack>
  );
}

function textoFacturas(cantidad: number): string {
  return cantidad === 1 ? "1 factura" : `${cantidad} facturas`;
}

/**
 * Avance de la facturación del contrato principal: lo facturado (neto de notas de crédito, con
 * sus adendas) frente al monto vigente, y el saldo por facturar o lo facturado de más.
 */
function AvanceFacturacion({
  contrato,
  alVerComprobantes,
}: {
  contrato: ContratoSalida;
  alVerComprobantes?: (contrato: ContratoSalida) => void;
}) {
  const modificaciones = contrato.modificaciones ?? [];
  const facturas = contrato.facturas + modificaciones.reduce((n, m) => n + m.facturas, 0);
  const facturado = contrato.facturado_acumulado ?? contrato.facturado_neto;
  const vigente = contrato.importe_vigente;
  const saldo = contrato.saldo_por_facturar;
  const excedido = saldo !== null && comparar(saldo, 0) === -1;
  // Solo para dibujar la barra: los importes se muestran con su valor exacto.
  const avance =
    vigente !== null && Number(vigente) > 0
      ? Math.min(100, (Number(facturado) / Number(vigente)) * 100)
      : 0;
  return (
    <Stack gap={6} mt="md">
      <Group justify="space-between" gap="xs">
        <Text size="xs" c="dimmed" fw={600} tt="uppercase" lts="0.04em">
          Facturación
        </Text>
        {alVerComprobantes && facturas > 0 && (
          <Button
            variant="subtle"
            size="compact-sm"
            leftSection={<IconReceipt size={14} />}
            onClick={() => alVerComprobantes(contrato)}
          >
            Ver comprobantes ({textoFacturas(facturas)})
          </Button>
        )}
      </Group>
      {facturas === 0 ? (
        <Text size="sm" c="dimmed">
          Aún no hay facturas vinculadas a este contrato.
          {vigente !== null && ` Saldo por facturar: ${formatearMoneda(vigente, contrato.moneda)}.`}
        </Text>
      ) : (
        <>
          <Group justify="space-between" gap="xs" align="baseline">
            <Text size="sm">
              Facturado (neto de notas de crédito):{" "}
              <Text span fw={700} className="gm-numero">
                {formatearMoneda(facturado, contrato.moneda)}
              </Text>
              {vigente !== null && (
                <Text span c="dimmed" className="gm-numero">
                  {" "}
                  de {formatearMoneda(vigente, contrato.moneda)}
                </Text>
              )}
            </Text>
            {vigente !== null && (
              <Text size="sm" c="dimmed" className="gm-numero">
                {Math.round((Number(facturado) / Math.max(Number(vigente), 0.01)) * 100)} %
              </Text>
            )}
          </Group>
          {vigente !== null && (
            <Progress
              value={avance}
              size="sm"
              radius="xl"
              color={excedido ? "orange" : undefined}
              aria-label="Avance de la facturación del contrato"
            />
          )}
          {saldo === null ? (
            <Text size="sm" c="dimmed">
              Registre el importe del contrato para ver el saldo por facturar.
            </Text>
          ) : excedido ? (
            <Group gap={6} wrap="nowrap" align="flex-start">
              <IconAlertTriangle
                size={16}
                color="var(--mantine-color-orange-7)"
                style={{ flexShrink: 0, marginTop: 2 }}
                aria-hidden
              />
              <Text size="sm">
                <Text span fw={700} c="orange.8">
                  Facturado de más:{" "}
                </Text>
                <Text span fw={700} className="gm-numero">
                  {formatearMoneda(saldo.replace("-", ""), contrato.moneda)}
                </Text>{" "}
                sobre el monto vigente. Revise si falta registrar una adenda.
              </Text>
            </Group>
          ) : (
            <Text size="sm">
              Saldo por facturar:{" "}
              <Text span fw={700} className="gm-numero">
                {formatearMoneda(saldo, contrato.moneda)}
              </Text>
            </Text>
          )}
        </>
      )}
    </Stack>
  );
}

/** Un contrato principal con sus adendas o modificatorias y los documentos de cada uno. */
export function TarjetaContrato({
  contrato,
  cliente,
  acciones,
  alVerComprobantes,
}: {
  contrato: ContratoSalida;
  cliente: string;
  acciones: AccionesContrato | null;
  /** Muestra los comprobantes vinculados al contrato (o a una de sus adendas). */
  alVerComprobantes?: (contrato: ContratoSalida) => void;
}) {
  const modificaciones = contrato.modificaciones ?? [];
  return (
    <Card>
      <Group justify="space-between" align="flex-start" gap="sm" wrap="nowrap">
        <div style={{ minWidth: 0, flex: 1 }}>
          <Group gap="xs">
            <Text fw={600} ff="heading" style={{ overflowWrap: "anywhere" }}>
              {tituloContrato(contrato)}
            </Text>
            {contrato.numero_documento ? (
              <Badge variant="light" radius="sm">
                {TIPOS_CONTRATO[contrato.tipo_contrato]}
              </Badge>
            ) : (
              <Tooltip label="Sin número de contrato u orden de servicio">
                <Badge variant="outline" color="gray" radius="sm">
                  S/N
                </Badge>
              </Tooltip>
            )}
            {!contrato.activo && <InsigniaActivo activo={false} textos={["Vigente", "De baja"]} />}
          </Group>
          <Text size="sm" c="dimmed">
            {cliente}
          </Text>
        </div>
        {acciones && (
          <Group gap="xs" wrap="nowrap" style={{ flexShrink: 0 }}>
            <Button
              size="xs"
              variant="default"
              leftSection={<IconEdit size={14} />}
              onClick={() => acciones.editarContrato(contrato)}
            >
              Editar
            </Button>
            <Button
              size="xs"
              variant="default"
              leftSection={<IconLink size={14} />}
              onClick={() => acciones.agregarDocumento(contrato)}
            >
              Adjuntar enlace
            </Button>
            <Button
              size="xs"
              variant="light"
              leftSection={<IconPlus size={14} />}
              onClick={() => acciones.agregarAdenda(contrato)}
            >
              Adenda
            </Button>
          </Group>
        )}
      </Group>

      {contrato.objeto && (
        <Text size="sm" mt="sm">
          {contrato.objeto}
        </Text>
      )}
      <Divider my="md" />
      <DatosDetalle
        columnas={4}
        datos={[
          {
            etiqueta: "Importe total (incluye IGV)",
            valor: (
              <span className="gm-numero">
                {formatearMoneda(contrato.importe_total, contrato.moneda)}
              </span>
            ),
          },
          {
            etiqueta: "Monto vigente (incluye IGV)",
            valor: (
              <Text fw={700} size="sm" className="gm-numero">
                {formatearMoneda(contrato.importe_vigente, contrato.moneda)}
              </Text>
            ),
          },
          { etiqueta: "Suscripción", valor: formatearFecha(contrato.fecha_suscripcion) },
          {
            etiqueta: "Plazo",
            valor: textoPlazo(contrato.fecha_inicio, contrato.fecha_fin),
          },
          ...(contrato.nombre_consorcio
            ? [
                {
                  etiqueta: "Consorcio",
                  valor: `${contrato.nombre_consorcio} (${Number(contrato.porcentaje_participacion)} % GM)`,
                },
              ]
            : []),
          ...(contrato.observacion
            ? [{ etiqueta: "Observación", valor: contrato.observacion, completo: true }]
            : []),
        ]}
      />
      <AvanceFacturacion contrato={contrato} alVerComprobantes={alVerComprobantes} />
      <Text size="xs" c="dimmed" fw={600} tt="uppercase" lts="0.04em" mt="md" mb={6}>
        Documentos
      </Text>
      <Documentos contrato={contrato} acciones={acciones} />

      {modificaciones.length > 0 && (
        <>
          <Text size="xs" c="dimmed" fw={600} tt="uppercase" lts="0.04em" mt="lg" mb={6}>
            Adendas y modificatorias
          </Text>
          <Stack gap="sm">
            {modificaciones.map((adenda) => (
              <Card
                key={adenda.id_contrato}
                withBorder
                padding="sm"
                bg="var(--mantine-color-default-hover)"
              >
                <Group justify="space-between" gap="xs" wrap="nowrap" align="flex-start">
                  <Group gap="xs" style={{ minWidth: 0 }}>
                    <Text size="sm" fw={600} style={{ overflowWrap: "anywhere" }}>
                      {tituloContrato(adenda)}
                    </Text>
                    <Badge size="sm" variant="outline" radius="sm">
                      {adenda.numero_documento ? TIPOS_CONTRATO[adenda.tipo_contrato] : "S/N"}
                    </Badge>
                    {!adenda.activo && (
                      <InsigniaActivo size="sm" activo={false} textos={["Vigente", "De baja"]} />
                    )}
                  </Group>
                  <Group gap="xs" wrap="nowrap" style={{ flexShrink: 0 }}>
                    <Text
                      size="sm"
                      fw={600}
                      className="gm-numero"
                      c={Number(adenda.variacion_importe) < 0 ? "red" : undefined}
                    >
                      {adenda.variacion_importe === null
                        ? "Sin cambio de monto"
                        : `${Number(adenda.variacion_importe) > 0 ? "+" : ""}${formatearMoneda(adenda.variacion_importe, adenda.moneda)}`}
                    </Text>
                    {acciones && (
                      <>
                        <Tooltip label="Editar adenda">
                          <ActionIcon
                            variant="subtle"
                            aria-label="Editar adenda"
                            onClick={() => acciones.editarContrato(adenda)}
                          >
                            <IconEdit size={16} />
                          </ActionIcon>
                        </Tooltip>
                        <Tooltip label="Adjuntar enlace a la adenda">
                          <ActionIcon
                            variant="subtle"
                            aria-label="Adjuntar enlace a la adenda"
                            onClick={() => acciones.agregarDocumento(adenda)}
                          >
                            <IconLink size={16} />
                          </ActionIcon>
                        </Tooltip>
                      </>
                    )}
                  </Group>
                </Group>
                {adenda.objeto && (
                  <Text size="sm" c="dimmed" mt={4}>
                    {adenda.objeto}
                  </Text>
                )}
                <Group gap="xs" mt={4} justify="space-between">
                  <Text size="xs" c="dimmed">
                    Suscripción: {formatearFecha(adenda.fecha_suscripcion)}
                    {adenda.facturas > 0
                      ? ` · Facturado: ${formatearMoneda(adenda.facturado_neto, adenda.moneda)} (${textoFacturas(adenda.facturas)})`
                      : " · Sin facturas propias: se facturan en el contrato principal"}
                  </Text>
                  {alVerComprobantes && adenda.facturas > 0 && (
                    <Anchor
                      component="button"
                      type="button"
                      size="xs"
                      onClick={() => alVerComprobantes(adenda)}
                    >
                      Ver sus comprobantes
                    </Anchor>
                  )}
                </Group>
                <Stack mt="xs">
                  <Documentos contrato={adenda} acciones={acciones} />
                </Stack>
              </Card>
            ))}
          </Stack>
        </>
      )}
      {modificaciones.length > 0 && (
        <Text size="xs" c="dimmed" mt="md">
          Monto vigente = importe total + variaciones de las adendas vigentes. Lo facturado suma las
          facturas del contrato y de sus adendas, menos sus notas de crédito.
        </Text>
      )}
    </Card>
  );
}
