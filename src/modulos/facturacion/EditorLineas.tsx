import {
  ActionIcon,
  Button,
  Group,
  NumberInput,
  Paper,
  Popover,
  Select,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
  TextInput,
  Tooltip,
} from "@mantine/core";
import type { UseFormReturnType } from "@mantine/form";
import { IconCalendarRepeat, IconPlus, IconTrash } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import { useState } from "react";
import { consultasReferencia } from "@/api/referencias";
import { CampoFecha, CampoMonto } from "@/diseno/campos";
import { nuevaClave, UNIDADES } from "@/modulos/facturacion/consultas";
import { comparar, multiplicar, sumar } from "@/utilidades/decimal";
import { formatearMoneda } from "@/utilidades/formato";

export interface LineaEditable {
  clave: string;
  id_tipo_entregable: string | null;
  descripcion: string;
  cantidad: number | string;
  unidad_medida: string;
  valor_unitario: number | string;
}

export interface CuotaEditable {
  clave: string;
  vencimiento: string | null;
  monto: number | string;
}

export function lineaVacia(): LineaEditable {
  return {
    clave: nuevaClave(),
    id_tipo_entregable: null,
    descripcion: "",
    cantidad: 1,
    unidad_medida: "ZZ",
    valor_unitario: "",
  };
}

export function cuotaVacia(): CuotaEditable {
  return { clave: nuevaClave(), vencimiento: null, monto: "" };
}

function aCentimos(valor: string | number): bigint | null {
  const texto = String(valor).trim();
  if (!/^\d+(\.\d{1,2})?$/.test(texto)) {
    return null;
  }
  const [entero = "0", fraccion = ""] = texto.split(".");
  return BigInt(entero) * 100n + BigInt(fraccion.padEnd(2, "0"));
}

function deCentimos(centimos: bigint): string {
  return `${centimos / 100n}.${(centimos % 100n).toString().padStart(2, "0")}`;
}

/**
 * Cuotas iguales que suman exactamente el monto (los céntimos que sobran van a la última),
 * con vencimientos cada `cadaDias` desde el primero. `null` si el monto no es válido.
 */
export function repartirCuotas(
  monto: string | number,
  cantidad: number,
  primerVencimiento: string,
  cadaDias: number,
): CuotaEditable[] | null {
  const total = aCentimos(monto);
  if (total === null || total <= 0n || cantidad < 1 || cadaDias < 1) {
    return null;
  }
  const n = BigInt(cantidad);
  const base = total / n;
  if (base === 0n) {
    return null;
  }
  return Array.from({ length: cantidad }, (_, i) => ({
    clave: nuevaClave(),
    vencimiento: dayjs(primerVencimiento)
      .add(i * cadaDias, "day")
      .format("YYYY-MM-DD"),
    monto: deCentimos(i === cantidad - 1 ? total - base * (n - 1n) : base),
  }));
}

/** «Generar cuotas»: cuotas iguales cada cierto número de días (reemplaza las actuales). */
function GeneradorCuotas({
  moneda,
  netoEsperado,
  alGenerar,
}: {
  moneda: string;
  netoEsperado?: string | null;
  alGenerar: (cuotas: CuotaEditable[]) => void;
}) {
  const [abierto, setAbierto] = useState(false);
  const [cantidad, setCantidad] = useState<number | string>(2);
  const [cadaDias, setCadaDias] = useState<number | string>(30);
  const [primero, setPrimero] = useState<string | null>(
    dayjs().add(30, "day").format("YYYY-MM-DD"),
  );
  const [monto, setMonto] = useState<number | string>(netoEsperado ?? "");
  const cuotas = primero
    ? repartirCuotas(String(monto), Number(cantidad), primero, Number(cadaDias))
    : null;
  return (
    <Popover
      opened={abierto}
      onChange={setAbierto}
      width={300}
      position="bottom-start"
      withArrow
      trapFocus
    >
      <Popover.Target>
        <Button
          variant="light"
          size="xs"
          leftSection={<IconCalendarRepeat size={14} />}
          onClick={() => {
            setMonto(netoEsperado ?? monto);
            setAbierto((a) => !a);
          }}
        >
          Generar cuotas
        </Button>
      </Popover.Target>
      <Popover.Dropdown>
        <Stack gap="xs">
          <SimpleGrid cols={2} spacing="xs">
            <NumberInput
              label="Cuotas"
              min={1}
              max={24}
              allowDecimal={false}
              value={cantidad}
              onChange={setCantidad}
            />
            <NumberInput
              label="Cada (días)"
              min={1}
              max={365}
              allowDecimal={false}
              value={cadaDias}
              onChange={setCadaDias}
            />
          </SimpleGrid>
          <CampoFecha
            label="Primer vencimiento"
            clearable={false}
            value={primero}
            onChange={setPrimero}
          />
          <CampoMonto label="Monto a repartir" moneda={moneda} value={monto} onChange={setMonto} />
          <Text size="xs" c="dimmed">
            {netoEsperado
              ? "Total menos detracción, según el último cálculo del borrador."
              : "Guarde el borrador para ver el total menos la detracción."}
          </Text>
          <Button
            size="xs"
            disabled={cuotas === null}
            onClick={() => {
              if (cuotas) {
                alGenerar(cuotas);
                setAbierto(false);
              }
            }}
          >
            Generar {cuotas ? cuotas.length : ""} cuotas
          </Button>
        </Stack>
      </Popover.Dropdown>
    </Popover>
  );
}

/** Valor de venta estimado (sin IGV) de las líneas, con aritmética decimal exacta. */
export function valorVentaEstimado(lineas: readonly LineaEditable[]): string {
  return sumar(
    lineas.map(
      (l) => multiplicar(l.cantidad, l.valor_unitario === "" ? 0 : l.valor_unitario) ?? "0",
    ),
  );
}

/** Cifras alineadas a la derecha dentro del campo, como en la representación impresa. */
const ALINEADO_DERECHA = { input: { textAlign: "right" as const } };

interface FormularioConLineas {
  conceptos: LineaEditable[];
}

interface FormularioConCuotas {
  cuotas: CuotaEditable[];
}

/** Opciones de entregable agrupadas por línea de servicio (solo las activas). */
function useOpcionesEntregable() {
  const lineas = useQuery(consultasReferencia.lineasServicio());
  return (lineas.data ?? []).map((linea) => ({
    group: linea.nombre,
    items: linea.entregables
      .filter((e) => e.activo)
      .map((e) => ({ value: String(e.id_tipo_entregable), label: e.nombre })),
  }));
}

/**
 * Líneas del comprobante: servicio del catálogo (línea de servicio → entregable),
 * descripción, cantidad, unidad y valor unitario sin IGV. El importe se calcula al vuelo.
 */
export function EditorLineas<T extends FormularioConLineas>({
  formulario,
  moneda,
  entregableObligatorio,
  soloLectura = false,
}: {
  formulario: UseFormReturnType<T>;
  moneda: string;
  entregableObligatorio: boolean;
  soloLectura?: boolean;
}) {
  const opciones = useOpcionesEntregable();
  const lineas = formulario.getValues().conceptos;
  // Rutas tipadas de forma flexible: @mantine/form acepta «conceptos.0.descripcion».
  const f = formulario as unknown as UseFormReturnType<FormularioConLineas>;
  return (
    <Stack gap="sm">
      {lineas.map((linea, i) => (
        <Paper key={linea.clave} withBorder p="sm" radius="md">
          <Group justify="space-between" mb={6} h={28}>
            <Text size="sm" fw={600}>
              Línea {i + 1}
            </Text>
            {!soloLectura && lineas.length > 1 && (
              <Tooltip label="Quitar línea">
                <ActionIcon
                  variant="subtle"
                  color="red"
                  aria-label={`Quitar línea ${i + 1}`}
                  onClick={() => f.removeListItem("conceptos", i)}
                >
                  <IconTrash size={16} />
                </ActionIcon>
              </Tooltip>
            )}
          </Group>
          <SimpleGrid cols={{ base: 1, md: 2 }} spacing="sm" verticalSpacing="sm">
            <Select
              label="Servicio (catálogo)"
              withAsterisk={entregableObligatorio}
              searchable
              clearable
              disabled={soloLectura}
              data={opciones}
              placeholder="Línea de servicio y entregable"
              key={f.key(`conceptos.${i}.id_tipo_entregable`)}
              {...f.getInputProps(`conceptos.${i}.id_tipo_entregable`)}
            />
            <Textarea
              label="Descripción"
              withAsterisk
              autosize
              minRows={1}
              placeholder="Texto que se imprime en el comprobante"
              disabled={soloLectura}
              key={f.key(`conceptos.${i}.descripcion`)}
              {...f.getInputProps(`conceptos.${i}.descripcion`)}
            />
          </SimpleGrid>
          <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="sm" verticalSpacing="sm" mt="sm">
            <NumberInput
              label="Cantidad"
              min={0}
              decimalScale={6}
              hideControls
              disabled={soloLectura}
              styles={ALINEADO_DERECHA}
              classNames={{ input: "gm-numero" }}
              key={f.key(`conceptos.${i}.cantidad`)}
              {...f.getInputProps(`conceptos.${i}.cantidad`)}
            />
            <Select
              label="Unidad SUNAT"
              data={UNIDADES}
              allowDeselect={false}
              disabled={soloLectura}
              key={f.key(`conceptos.${i}.unidad_medida`)}
              {...f.getInputProps(`conceptos.${i}.unidad_medida`)}
            />
            <CampoMonto
              label="Valor unitario (sin IGV)"
              moneda={moneda}
              allowNegative={false}
              decimalScale={6}
              fixedDecimalScale={false}
              disabled={soloLectura}
              styles={ALINEADO_DERECHA}
              key={f.key(`conceptos.${i}.valor_unitario`)}
              {...f.getInputProps(`conceptos.${i}.valor_unitario`)}
            />
            <TextInput
              label="Importe"
              readOnly
              tabIndex={-1}
              aria-label={`Importe de la línea ${i + 1}`}
              value={formatearMoneda(
                multiplicar(
                  linea.cantidad,
                  linea.valor_unitario === "" ? 0 : linea.valor_unitario,
                ) ?? 0,
                moneda,
              )}
              styles={ALINEADO_DERECHA}
              classNames={{ input: "gm-numero gm-campo-lectura" }}
              fw={600}
            />
          </SimpleGrid>
        </Paper>
      ))}
      {!soloLectura && (
        <Button
          variant="light"
          leftSection={<IconPlus size={16} />}
          onClick={() => f.insertListItem("conceptos", lineaVacia())}
          w="fit-content"
        >
          Agregar línea
        </Button>
      )}
      <Group justify="flex-end">
        <Text size="sm" c="dimmed">
          Valor de venta (sin IGV):{" "}
          <Text span fw={700} c="var(--mantine-color-text)" className="gm-numero">
            {formatearMoneda(valorVentaEstimado(lineas), moneda)}
          </Text>
        </Text>
      </Group>
    </Stack>
  );
}

/** Cronograma de cuotas (facturas al crédito y nota tipo 13). */
export function EditorCuotas<T extends FormularioConCuotas>({
  formulario,
  moneda,
  netoEsperado,
  soloLectura = false,
}: {
  formulario: UseFormReturnType<T>;
  moneda: string;
  /** Monto que deben sumar las cuotas (total − detracción), según el último cálculo del backend. */
  netoEsperado?: string | null;
  soloLectura?: boolean;
}) {
  const f = formulario as unknown as UseFormReturnType<FormularioConCuotas>;
  const cuotas = f.getValues().cuotas;
  const suma = sumar(cuotas.map((c) => c.monto));
  return (
    <Stack gap="xs">
      {cuotas.map((cuota, i) => (
        <Group key={cuota.clave} align="flex-end" gap="sm" wrap="nowrap">
          <Text size="sm" fw={600} w={70} pb={8}>
            Cuota {i + 1}
          </Text>
          <CampoFecha
            label={i === 0 ? "Vencimiento" : undefined}
            aria-label={`Vencimiento de la cuota ${i + 1}`}
            disabled={soloLectura}
            style={{ flex: 1 }}
            key={f.key(`cuotas.${i}.vencimiento`)}
            {...f.getInputProps(`cuotas.${i}.vencimiento`)}
          />
          <CampoMonto
            label={i === 0 ? "Monto" : undefined}
            aria-label={`Monto de la cuota ${i + 1}`}
            moneda={moneda}
            allowNegative={false}
            disabled={soloLectura}
            style={{ flex: 1 }}
            key={f.key(`cuotas.${i}.monto`)}
            {...f.getInputProps(`cuotas.${i}.monto`)}
          />
          {!soloLectura && (
            <ActionIcon
              variant="subtle"
              color="red"
              mb={4}
              aria-label={`Quitar cuota ${i + 1}`}
              onClick={() => f.removeListItem("cuotas", i)}
            >
              <IconTrash size={16} />
            </ActionIcon>
          )}
        </Group>
      ))}
      <Group justify="space-between">
        {!soloLectura ? (
          <Group gap="xs">
            <Button
              variant="light"
              size="xs"
              leftSection={<IconPlus size={14} />}
              onClick={() => f.insertListItem("cuotas", cuotaVacia())}
            >
              Agregar cuota
            </Button>
            <GeneradorCuotas
              moneda={moneda}
              netoEsperado={netoEsperado}
              alGenerar={(nuevas) => f.setFieldValue("cuotas", nuevas)}
            />
          </Group>
        ) : (
          <span />
        )}
        <Text
          size="sm"
          c={netoEsperado && comparar(suma, netoEsperado) !== 0 ? "orange" : "dimmed"}
        >
          Suma de cuotas: {formatearMoneda(suma, moneda)}
          {netoEsperado
            ? ` · debe ser ${formatearMoneda(netoEsperado, moneda)} (total − detracción)`
            : ""}
        </Text>
      </Group>
    </Stack>
  );
}
