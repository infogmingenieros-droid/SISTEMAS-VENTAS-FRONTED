import {
  ActionIcon,
  Anchor,
  Badge,
  Button,
  Card,
  Group,
  Modal,
  SimpleGrid,
  Skeleton,
  Stack,
  Table,
  Text,
  Title,
  Tooltip,
} from "@mantine/core";
import { IconAdjustmentsDollar, IconArrowBackUp, IconFileInvoice } from "@tabler/icons-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useParams } from "react-router";
import { api, resultado } from "@/api/cliente";
import { esErrorApi } from "@/api/errores";
import type { AplicacionSalida } from "@/api/esquema";
import { DialogoMotivo } from "@/diseno/DialogoMotivo";
import { ErrorDeCarga } from "@/diseno/ErrorDeCarga";
import { notificarExito } from "@/diseno/notificaciones";
import { Pagina } from "@/diseno/Pagina";
import {
  consultasCobranzas,
  ESTADOS_AJUSTE,
  etiqueta,
  TIPOS_AJUSTE,
} from "@/modulos/cobranzas/consultas";
import { FormularioAjuste } from "@/modulos/cobranzas/FormularioAjuste";
import { InsigniaCobranza } from "@/modulos/cobranzas/PaginaFacturasCobro";
import { NoEncontrada } from "@/modulos/sistema/NoEncontrada";
import { usePermisos } from "@/sesion/permisos";
import { formatearFecha, formatearMoneda } from "@/utilidades/formato";

const NUMERICA = { textAlign: "right", whiteSpace: "nowrap" } as const;

function Linea({
  etiqueta: texto,
  valor,
  signo,
  fuerte = false,
}: {
  etiqueta: string;
  valor: string;
  signo?: "−" | "+";
  fuerte?: boolean;
}) {
  return (
    <Group
      justify="space-between"
      py={4}
      style={fuerte ? { borderTop: "1px solid var(--mantine-color-default-border)" } : undefined}
    >
      <Text size="sm" fw={fuerte ? 700 : 400}>
        {signo ? `${signo} ` : ""}
        {texto}
      </Text>
      <Text size="sm" fw={fuerte ? 700 : 500} style={{ fontVariantNumeric: "tabular-nums" }}>
        {valor}
      </Text>
    </Group>
  );
}

/** Estado de cobranza de una factura: cómo se llega al saldo, pagos y ajustes. */
export function PaginaFacturaCobro() {
  const id = Number(useParams().idComprobante);
  const { tiene } = usePermisos();
  const registra = tiene("cobranzas:registrar");
  const clienteConsultas = useQueryClient();
  const [ajusteAbierto, setAjusteAbierto] = useState(false);
  const [aRevertir, setARevertir] = useState<AplicacionSalida | null>(null);
  const consulta = useQuery(consultasCobranzas.factura(id));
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
  const c = consulta.data;
  const m = (valor: string) => formatearMoneda(valor, c.moneda);

  return (
    <Pagina
      titulo={`Cobranza de ${c.numero_comprobante}`}
      miga={c.numero_comprobante}
      volver="/cobranzas/facturas"
      descripcion={`${c.cliente_razon_social} · emitida el ${formatearFecha(c.fecha_emision)}`}
      acciones={
        <>
          <Button
            variant="default"
            leftSection={<IconFileInvoice size={18} />}
            component={Link}
            to={`/comprobantes/${c.id_comprobante}`}
          >
            Ver comprobante
          </Button>
          {registra && c.estado !== "ANULADA" && (
            <Button
              leftSection={<IconAdjustmentsDollar size={18} />}
              onClick={() => setAjusteAbierto(true)}
            >
              Solicitar ajuste
            </Button>
          )}
        </>
      }
    >
      <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
        <Card>
          <Group justify="space-between" mb="sm">
            <Title order={4} fz="md">
              Saldo
            </Title>
            <InsigniaCobranza cobranza={c} />
          </Group>
          <Linea etiqueta="Total de la factura" valor={m(c.total)} />
          <Linea etiqueta="Notas de crédito" valor={m(c.notas_credito)} signo="−" />
          <Linea
            etiqueta={`Detracción a cargo del cliente${c.detraccion_estimada ? " (estimada)" : ""}`}
            valor={
              c.detraccion_a_cargo === "CLIENTE"
                ? formatearMoneda(c.detraccion, "PEN")
                : formatearMoneda(0, "PEN")
            }
            signo="−"
          />
          <Linea etiqueta="Neto por cobrar" valor={m(c.importe_neto)} fuerte />
          <Linea etiqueta="Pagos aplicados" valor={m(c.pagado)} signo="−" />
          <Linea etiqueta="Ajustes por faltante" valor={m(c.ajustes_faltante)} signo="−" />
          <Linea etiqueta="Ajustes por excedente" valor={m(c.ajustes_excedente)} signo="+" />
          <Linea etiqueta="Saldo" valor={m(c.saldo)} fuerte />
        </Card>
        <Card>
          <Title order={4} fz="md" mb="sm">
            Condiciones
          </Title>
          <Stack gap={6}>
            <Text size="sm">
              Condición:{" "}
              {c.condicion_pago === "CREDITO"
                ? "al crédito"
                : c.condicion_pago === "CONTADO"
                  ? "al contado"
                  : "—"}
            </Text>
            <Text size="sm">
              Detracción: {formatearMoneda(c.detraccion, "PEN")}
              {c.estado_detraccion
                ? ` · ${c.estado_detraccion.toLowerCase().replace("_", " ")}`
                : ""}
              {c.detraccion_a_cargo
                ? ` · a cargo ${c.detraccion_a_cargo === "CLIENTE" ? "del cliente" : "de GM (autodetracción)"}`
                : ""}
            </Text>
            <Text size="sm">
              Tolerancia: {m(c.tolerancia)} (diferencias menores se cierran con un ajuste de
              redondeo)
            </Text>
            <Text size="sm">Tope del próximo pago: {m(c.tope_pago)}</Text>
          </Stack>
        </Card>
      </SimpleGrid>

      <Card>
        <Title order={4} fz="md" mb="sm">
          Pagos
        </Title>
        {c.pagos.length === 0 ? (
          <Text size="sm" c="dimmed">
            Sin pagos aplicados.
          </Text>
        ) : (
          <Table verticalSpacing="sm" aria-label="Pagos">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Abono</Table.Th>
                <Table.Th>Banco y operación</Table.Th>
                <Table.Th style={NUMERICA}>Aplicado</Table.Th>
                <Table.Th />
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {c.pagos.map((p) => (
                <Table.Tr key={p.id_aplicacion}>
                  <Table.Td>
                    <Anchor component={Link} to={`/cobranzas/depositos/${p.id_deposito}`}>
                      {formatearFecha(p.fecha_abono)}
                    </Anchor>
                  </Table.Td>
                  <Table.Td>
                    {p.banco} · op. {p.numero_operacion ?? "—"}
                    {p.tipo_cambio ? ` · T. C. ${p.tipo_cambio}` : ""}
                  </Table.Td>
                  <Table.Td style={NUMERICA}>{m(p.monto_aplicado)}</Table.Td>
                  <Table.Td w={48}>
                    {registra && (
                      <Tooltip label="Revertir aplicación">
                        <ActionIcon
                          variant="subtle"
                          color="red"
                          aria-label={`Revertir pago del ${formatearFecha(p.fecha_abono)}`}
                          onClick={() => setARevertir(p)}
                        >
                          <IconArrowBackUp size={16} />
                        </ActionIcon>
                      </Tooltip>
                    )}
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        )}
      </Card>

      <Card>
        <Title order={4} fz="md" mb="sm">
          Ajustes
        </Title>
        {c.ajustes.length === 0 ? (
          <Text size="sm" c="dimmed">
            Sin ajustes.
          </Text>
        ) : (
          <Table verticalSpacing="sm" aria-label="Ajustes de la factura">
            <Table.Tbody>
              {c.ajustes.map((a) => {
                const estado = ESTADOS_AJUSTE[a.estado as keyof typeof ESTADOS_AJUSTE];
                return (
                  <Table.Tr key={a.id_ajuste}>
                    <Table.Td>{etiqueta(TIPOS_AJUSTE, a.tipo)}</Table.Td>
                    <Table.Td>
                      {a.naturaleza === "FALTANTE" ? "Reduce el saldo" : "Aumenta el saldo"}
                    </Table.Td>
                    <Table.Td>{formatearFecha(a.fecha)}</Table.Td>
                    <Table.Td style={NUMERICA}>{m(a.monto)}</Table.Td>
                    <Table.Td>
                      <Badge color={estado?.color ?? "gray"} variant="light" radius="sm">
                        {estado?.etiqueta ?? a.estado}
                      </Badge>
                    </Table.Td>
                  </Table.Tr>
                );
              })}
            </Table.Tbody>
          </Table>
        )}
      </Card>

      <Modal
        opened={ajusteAbierto}
        onClose={() => setAjusteAbierto(false)}
        title={`Ajuste de saldo de ${c.numero_comprobante}`}
        size="lg"
      >
        {ajusteAbierto && (
          <FormularioAjuste cobranza={c} alTerminar={() => setAjusteAbierto(false)} />
        )}
      </Modal>
      <DialogoMotivo
        abierto={aRevertir !== null}
        titulo="Revertir aplicación"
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
            await clienteConsultas.invalidateQueries({ queryKey: ["cobranzas"] });
            notificarExito("La aplicación quedó revertida.");
          }
        }}
      />
    </Pagina>
  );
}
