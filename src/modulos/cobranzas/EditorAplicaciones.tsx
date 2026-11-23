import { ActionIcon, Group, Select, Table, Text } from "@mantine/core";
import { IconTrash } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { CampoMonto } from "@/diseno/campos";
import { consultasCobranzas } from "@/modulos/cobranzas/consultas";
import { nuevaClave } from "@/modulos/facturacion/consultas";
import { comparar, decimalParaApi, sumar } from "@/utilidades/decimal";
import { formatearMoneda } from "@/utilidades/formato";
import { montoParaApi } from "@/utilidades/montos";

export interface AplicacionEditable {
  clave: string;
  id_comprobante: number;
  numero: string;
  moneda: string;
  saldo: string;
  tope: string;
  monto_aplicado: number | string;
  tipo_cambio: number | string;
}

/**
 * Facturas con saldo del cliente a las que se aplica un depósito. El monto propuesto es el
 * saldo de cada factura; si la moneda de la factura no es la del depósito, pide el tipo de cambio.
 */
export function EditorAplicaciones({
  idCliente,
  monedaDeposito,
  disponible,
  aplicaciones,
  alCambiar,
}: {
  idCliente: number | null;
  monedaDeposito: string;
  /** Monto del depósito aún sin aplicar (para advertir si se excede). */
  disponible: string | null;
  aplicaciones: AplicacionEditable[];
  alCambiar: (aplicaciones: AplicacionEditable[]) => void;
}) {
  const facturas = useQuery({
    ...consultasCobranzas.facturas({
      idCliente: idCliente ?? undefined,
      conSaldo: true,
      desplazamiento: 0,
      limite: 100,
    }),
    enabled: idCliente !== null,
  });
  const elegidas = new Set(aplicaciones.map((a) => a.id_comprobante));
  const total = sumar(
    aplicaciones.filter((a) => a.moneda === monedaDeposito).map((a) => a.monto_aplicado),
  );
  const excede = disponible !== null && comparar(total, disponible) === 1;
  const actualizar = (clave: string, cambios: Partial<AplicacionEditable>) =>
    alCambiar(aplicaciones.map((a) => (a.clave === clave ? { ...a, ...cambios } : a)));

  return (
    <div>
      <Select
        label="Agregar factura con saldo"
        placeholder={idCliente === null ? "Elija primero el cliente" : "Factura del cliente"}
        disabled={idCliente === null}
        searchable
        value={null}
        nothingFoundMessage="El cliente no tiene facturas con saldo"
        data={(facturas.data?.items ?? [])
          .filter((f) => !elegidas.has(f.id_comprobante))
          .map((f) => ({
            value: String(f.id_comprobante),
            label: `${f.numero_comprobante} · saldo ${formatearMoneda(f.saldo, f.moneda)}`,
          }))}
        onChange={(valor) => {
          const f = facturas.data?.items.find((x) => String(x.id_comprobante) === valor);
          if (f) {
            alCambiar([
              ...aplicaciones,
              {
                clave: nuevaClave(),
                id_comprobante: f.id_comprobante,
                numero: f.numero_comprobante,
                moneda: f.moneda,
                saldo: f.saldo,
                tope: f.tope_pago,
                monto_aplicado: Number(f.saldo) > 0 ? Number(f.saldo) : "",
                tipo_cambio: "",
              },
            ]);
          }
        }}
      />
      {aplicaciones.length > 0 && (
        <Table mt="sm" verticalSpacing="xs" aria-label="Aplicaciones del depósito">
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Factura</Table.Th>
              <Table.Th style={{ textAlign: "right" }}>Saldo</Table.Th>
              <Table.Th>Monto aplicado</Table.Th>
              <Table.Th>Tipo de cambio</Table.Th>
              <Table.Th />
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {aplicaciones.map((a) => (
              <Table.Tr key={a.clave}>
                <Table.Td fw={600}>{a.numero}</Table.Td>
                <Table.Td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                  {formatearMoneda(a.saldo, a.moneda)}
                </Table.Td>
                <Table.Td>
                  <CampoMonto
                    aria-label={`Monto aplicado a ${a.numero}`}
                    moneda={a.moneda}
                    allowNegative={false}
                    value={a.monto_aplicado}
                    onChange={(valor) => actualizar(a.clave, { monto_aplicado: valor })}
                    error={
                      a.monto_aplicado !== "" && comparar(a.monto_aplicado, a.tope) === 1
                        ? `Máximo ${formatearMoneda(a.tope, a.moneda)}`
                        : undefined
                    }
                  />
                </Table.Td>
                <Table.Td>
                  {a.moneda !== monedaDeposito ? (
                    <CampoMonto
                      aria-label={`Tipo de cambio de ${a.numero}`}
                      decimalScale={4}
                      fixedDecimalScale={false}
                      allowNegative={false}
                      value={a.tipo_cambio}
                      onChange={(valor) => actualizar(a.clave, { tipo_cambio: valor })}
                    />
                  ) : (
                    <Text size="xs" c="dimmed">
                      Misma moneda
                    </Text>
                  )}
                </Table.Td>
                <Table.Td w={48}>
                  <ActionIcon
                    variant="subtle"
                    color="red"
                    aria-label={`Quitar ${a.numero}`}
                    onClick={() => alCambiar(aplicaciones.filter((x) => x.clave !== a.clave))}
                  >
                    <IconTrash size={16} />
                  </ActionIcon>
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      )}
      {aplicaciones.length > 0 && (
        <Group justify="flex-end" mt="xs">
          <Text size="sm" c={excede ? "red" : "dimmed"}>
            Total aplicado: {formatearMoneda(total, monedaDeposito)}
            {disponible !== null
              ? ` · disponible ${formatearMoneda(disponible, monedaDeposito)}`
              : ""}
          </Text>
        </Group>
      )}
    </div>
  );
}

/** Aplicaciones listas para la API (descarta las vacías). */
export function aplicacionesParaApi(aplicaciones: readonly AplicacionEditable[]) {
  return aplicaciones
    .filter((a) => a.monto_aplicado !== "" && Number(a.monto_aplicado) > 0)
    .map((a) => ({
      id_comprobante: a.id_comprobante,
      monto_aplicado: montoParaApi(a.monto_aplicado) ?? "0",
      tipo_cambio: decimalParaApi(a.tipo_cambio, 4),
    }));
}
