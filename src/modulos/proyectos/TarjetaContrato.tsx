import {
  ActionIcon,
  Badge,
  Button,
  Card,
  Divider,
  Group,
  Stack,
  Text,
  Tooltip,
} from "@mantine/core";
import { IconEdit, IconExternalLink, IconFilePlus, IconPlus } from "@tabler/icons-react";
import type { ContratoSalida, DocumentoContratoSalida } from "@/api/esquema";
import { DatosDetalle } from "@/diseno/DatosDetalle";
import { InsigniaActivo } from "@/diseno/Insignias";
import { nombreTipoDocumentoContrato, TIPOS_CONTRATO } from "@/modulos/proyectos/consultas";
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
        Sin documentos de respaldo.
      </Text>
    );
  }
  return (
    <Stack gap={6}>
      {contrato.documentos.map((documento) => (
        <Group key={documento.id_documento} gap="xs" wrap="nowrap" justify="space-between">
          <Group gap="xs" wrap="nowrap" style={{ minWidth: 0 }}>
            <Text size="sm" fw={500} style={{ whiteSpace: "nowrap" }}>
              {nombreTipoDocumentoContrato(documento.tipo_documento)}
            </Text>
            <Text size="sm" c="dimmed" truncate>
              {[
                documento.numero_documento,
                formatearFecha(documento.fecha_documento),
                documento.observacion,
              ]
                .filter((parte) => parte && parte !== "—")
                .join(" · ")}
            </Text>
            {!documento.activo && (
              <InsigniaActivo activo={false} size="xs" textos={["Vigente", "De baja"]} />
            )}
          </Group>
          <Group gap={4} wrap="nowrap">
            {documento.hipervinculo && (
              <Tooltip label="Abrir documento">
                <ActionIcon
                  component="a"
                  href={documento.hipervinculo}
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="subtle"
                  aria-label={`Abrir ${nombreTipoDocumentoContrato(documento.tipo_documento)}`}
                >
                  <IconExternalLink size={16} />
                </ActionIcon>
              </Tooltip>
            )}
            {acciones && (
              <ActionIcon
                variant="subtle"
                aria-label="Editar documento"
                onClick={() => acciones.editarDocumento(contrato, documento)}
              >
                <IconEdit size={16} />
              </ActionIcon>
            )}
          </Group>
        </Group>
      ))}
    </Stack>
  );
}

/** Un contrato principal con sus adendas o modificatorias y los documentos de cada uno. */
export function TarjetaContrato({
  contrato,
  cliente,
  acciones,
}: {
  contrato: ContratoSalida;
  cliente: string;
  acciones: AccionesContrato | null;
}) {
  const modificaciones = contrato.modificaciones ?? [];
  return (
    <Card>
      <Group justify="space-between" align="flex-start" gap="sm">
        <div>
          <Group gap="xs">
            <Text fw={700}>{contrato.numero_documento ?? "Sin número"}</Text>
            <Badge variant="light" radius="sm">
              {TIPOS_CONTRATO[contrato.tipo_contrato]}
            </Badge>
            {!contrato.activo && <InsigniaActivo activo={false} textos={["Vigente", "De baja"]} />}
          </Group>
          <Text size="sm" c="dimmed">
            {cliente}
          </Text>
        </div>
        {acciones && (
          <Group gap="xs">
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
              leftSection={<IconFilePlus size={14} />}
              onClick={() => acciones.agregarDocumento(contrato)}
            >
              Documento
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
            etiqueta: "Importe total",
            valor: formatearMoneda(contrato.importe_total, contrato.moneda),
          },
          {
            etiqueta: "Monto vigente",
            valor: (
              <Text fw={700} size="sm">
                {formatearMoneda(contrato.importe_vigente, contrato.moneda)}
              </Text>
            ),
          },
          { etiqueta: "Suscripción", valor: formatearFecha(contrato.fecha_suscripcion) },
          {
            etiqueta: "Plazo",
            valor:
              contrato.fecha_inicio || contrato.fecha_fin
                ? `${formatearFecha(contrato.fecha_inicio)} al ${formatearFecha(contrato.fecha_fin)}`
                : null,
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
            ? [{ etiqueta: "Observación", valor: contrato.observacion }]
            : []),
        ]}
      />
      <Text size="xs" c="dimmed" fw={600} tt="uppercase" mt="md" mb={6}>
        Documentos
      </Text>
      <Documentos contrato={contrato} acciones={acciones} />

      {modificaciones.length > 0 && (
        <>
          <Text size="xs" c="dimmed" fw={600} tt="uppercase" mt="lg" mb={6}>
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
                <Group justify="space-between" gap="xs">
                  <Group gap="xs">
                    <Text size="sm" fw={600}>
                      {adenda.numero_documento ?? "Sin número"}
                    </Text>
                    <Badge size="sm" variant="outline" radius="sm">
                      {TIPOS_CONTRATO[adenda.tipo_contrato]}
                    </Badge>
                    {!adenda.activo && (
                      <InsigniaActivo size="sm" activo={false} textos={["Vigente", "De baja"]} />
                    )}
                  </Group>
                  <Group gap="xs">
                    <Text
                      size="sm"
                      fw={600}
                      c={Number(adenda.variacion_importe) < 0 ? "red" : undefined}
                    >
                      {adenda.variacion_importe === null
                        ? "Sin cambio de monto"
                        : `${Number(adenda.variacion_importe) > 0 ? "+" : ""}${formatearMoneda(adenda.variacion_importe, adenda.moneda)}`}
                    </Text>
                    {acciones && (
                      <>
                        <ActionIcon
                          variant="subtle"
                          aria-label="Editar adenda"
                          onClick={() => acciones.editarContrato(adenda)}
                        >
                          <IconEdit size={16} />
                        </ActionIcon>
                        <ActionIcon
                          variant="subtle"
                          aria-label="Agregar documento a la adenda"
                          onClick={() => acciones.agregarDocumento(adenda)}
                        >
                          <IconFilePlus size={16} />
                        </ActionIcon>
                      </>
                    )}
                  </Group>
                </Group>
                {adenda.objeto && (
                  <Text size="sm" c="dimmed" mt={4}>
                    {adenda.objeto}
                  </Text>
                )}
                <Text size="xs" c="dimmed" mt={4}>
                  Suscripción: {formatearFecha(adenda.fecha_suscripcion)}
                </Text>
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
          Monto vigente = importe total + variaciones de las adendas vigentes.
        </Text>
      )}
    </Card>
  );
}
