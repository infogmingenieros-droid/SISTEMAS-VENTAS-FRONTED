import {
  Alert,
  Badge,
  Button,
  Card,
  Group,
  Select,
  SimpleGrid,
  Stack,
  Table,
  Text,
  Title,
} from "@mantine/core";
import { IconAlertTriangle, IconUpload } from "@tabler/icons-react";
import { type ReactNode, useState } from "react";
import { leerArchivo, type Tabla } from "@/diseno/importador/archivos";
import { NORMALIZADORES, simplificar, type TipoCampo } from "@/diseno/importador/normalizar";
import { ZonaArchivo } from "@/diseno/importador/ZonaArchivo";
import { formatearEntero } from "@/utilidades/formato";

export interface CampoImportacion {
  clave: string;
  etiqueta: string;
  tipo: TipoCampo;
  obligatorio: boolean;
  /** Fragmentos de encabezado (simplificados) que identifican la columna. */
  sinonimos: readonly string[];
  /** Solo valores mayores que cero (los cargos de un estado de cuenta no son abonos). */
  positivo?: boolean;
}

export type ValoresImportados = Record<string, string | null>;

interface FilaRevisada {
  numero: number;
  valores: ValoresImportados;
  errores: string[];
}

type Mapeo = Record<string, number | null>;

function columnaDe(
  encabezados: readonly string[],
  campo: CampoImportacion,
  usadas: Set<number>,
): number | null {
  const simples = encabezados.map(simplificar);
  for (const sinonimo of campo.sinonimos) {
    const exacta = simples.findIndex((e, i) => !usadas.has(i) && e === sinonimo);
    if (exacta >= 0) {
      return exacta;
    }
  }
  for (const sinonimo of campo.sinonimos) {
    const parcial = simples.findIndex((e, i) => !usadas.has(i) && e.includes(sinonimo));
    if (parcial >= 0) {
      return parcial;
    }
  }
  return null;
}

/** Mapea cada campo a la columna cuyo encabezado coincide con alguno de sus sinónimos. */
export function mapear(encabezados: readonly string[], campos: readonly CampoImportacion[]): Mapeo {
  const usadas = new Set<number>();
  const mapeo: Mapeo = {};
  for (const campo of campos) {
    const columna = columnaDe(encabezados, campo, usadas);
    mapeo[campo.clave] = columna;
    if (columna !== null) {
      usadas.add(columna);
    }
  }
  return mapeo;
}

/** Fila de encabezados: la que reconoce más campos entre las primeras 15 (los bancos ponen títulos antes). */
export function detectarEncabezado(tabla: Tabla, campos: readonly CampoImportacion[]): number {
  let mejor = 0;
  let mejorPuntaje = -1;
  tabla.slice(0, 15).forEach((fila, indice) => {
    const puntaje = Object.values(mapear(fila, campos)).filter((c) => c !== null).length;
    if (puntaje > mejorPuntaje) {
      mejor = indice;
      mejorPuntaje = puntaje;
    }
  });
  return mejor;
}

/** Normaliza y valida cada fila de datos según el mapeo de columnas. */
export function revisar(
  tabla: Tabla,
  encabezado: number,
  mapeo: Mapeo,
  campos: readonly CampoImportacion[],
): FilaRevisada[] {
  return tabla.slice(encabezado + 1).map((fila, i) => {
    const valores: ValoresImportados = {};
    const errores: string[] = [];
    for (const campo of campos) {
      const columna = mapeo[campo.clave];
      const crudo = columna === null || columna === undefined ? "" : (fila[columna] ?? "");
      const valor = crudo.trim() === "" ? null : NORMALIZADORES[campo.tipo](crudo);
      if (crudo.trim() !== "" && valor === null) {
        errores.push(`${campo.etiqueta} no válido («${crudo}»)`);
      } else if (campo.obligatorio && valor === null) {
        errores.push(`Falta ${campo.etiqueta.toLowerCase()}`);
      } else if (campo.positivo && valor !== null && !(Number(valor) > 0)) {
        errores.push(`${campo.etiqueta}: es un cargo o está en cero (solo se importan abonos)`);
      }
      valores[campo.clave] = valor;
    }
    return { numero: encabezado + i + 2, valores, errores };
  });
}

/**
 * Importador de extractos: el usuario elige el archivo, revisa qué columna corresponde a cada
 * dato y ve la vista previa normalizada antes de enviar solo las filas válidas.
 */
export function Importador({
  campos,
  ayuda,
  etiquetaConfirmar,
  cargando,
  alConfirmar,
}: {
  campos: readonly CampoImportacion[];
  /** Texto o guía de pasos sobre de dónde sale el archivo y qué hace la importación. */
  ayuda: ReactNode;
  etiquetaConfirmar: (cantidad: number) => string;
  cargando: boolean;
  alConfirmar: (filas: ValoresImportados[]) => void;
}) {
  const [archivo, setArchivo] = useState<File | null>(null);
  const [tabla, setTabla] = useState<Tabla>([]);
  const [encabezado, setEncabezado] = useState(0);
  const [mapeo, setMapeo] = useState<Mapeo>({});
  const [error, setError] = useState<string | null>(null);

  const elegir = async (nuevo: File | null) => {
    setArchivo(nuevo);
    setError(null);
    setTabla([]);
    if (nuevo === null) {
      return;
    }
    try {
      const leida = await leerArchivo(nuevo);
      if (leida.length < 2) {
        throw new Error("El archivo no tiene filas de datos.");
      }
      const fila = detectarEncabezado(leida, campos);
      setTabla(leida);
      setEncabezado(fila);
      setMapeo(mapear(leida[fila] ?? [], campos));
    } catch (fallo) {
      setError(fallo instanceof Error ? fallo.message : "No se pudo leer el archivo.");
    }
  };

  const encabezados = tabla[encabezado] ?? [];
  const opcionesColumna = encabezados.map((titulo, i) => ({
    value: String(i),
    label: `${String.fromCharCode(65 + (i % 26))}${i >= 26 ? Math.floor(i / 26) : ""} · ${titulo || "(sin título)"}`,
  }));
  const filas = tabla.length > 0 ? revisar(tabla, encabezado, mapeo, campos) : [];
  const validas = filas.filter((f) => f.errores.length === 0);
  const faltanObligatorios = campos.some((c) => c.obligatorio && (mapeo[c.clave] ?? null) === null);

  return (
    <Stack>
      <Card>
        <Stack gap="md">
          {typeof ayuda === "string" ? (
            <Text size="sm" c="dimmed">
              {ayuda}
            </Text>
          ) : (
            ayuda
          )}
          <ZonaArchivo
            etiqueta="Archivo del extracto"
            formatos=".csv,.txt,.xlsx,.xls"
            descripcionFormatos="CSV, TXT o Excel (.xlsx, .xls) · se revisa antes de importar"
            archivo={archivo}
            alElegir={(nuevo) => void elegir(nuevo)}
          />
          {tabla.length > 0 && (
            <Text size="xs" c="dimmed" role="status">
              {formatearEntero(Math.max(tabla.length - encabezado - 1, 0))} filas leídas ·
              encabezados en la fila {encabezado + 1}.
            </Text>
          )}
          {error && (
            <Alert color="red" icon={<IconAlertTriangle />} role="alert">
              {error}
            </Alert>
          )}
        </Stack>
      </Card>

      {tabla.length > 0 && (
        <Card>
          <Title order={4} fz="md" mb="xs">
            Columnas
          </Title>
          <Text size="xs" c="dimmed" mb="md">
            Se reconocieron por su encabezado (fila {encabezado + 1}); corrija la que no
            corresponda.
          </Text>
          <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }}>
            <Select
              label="Fila de encabezados"
              data={tabla.slice(0, 15).map((fila, i) => ({
                value: String(i),
                label: `Fila ${i + 1}: ${fila.slice(0, 3).join(" | ")}`,
              }))}
              value={String(encabezado)}
              allowDeselect={false}
              onChange={(valor) => {
                const fila = Number(valor);
                setEncabezado(fila);
                setMapeo(mapear(tabla[fila] ?? [], campos));
              }}
            />
            {campos.map((campo) => (
              <Select
                key={campo.clave}
                label={campo.etiqueta}
                withAsterisk={campo.obligatorio}
                placeholder="Sin columna"
                clearable={!campo.obligatorio}
                data={opcionesColumna}
                value={
                  mapeo[campo.clave] === null || mapeo[campo.clave] === undefined
                    ? null
                    : String(mapeo[campo.clave])
                }
                onChange={(valor) =>
                  setMapeo({ ...mapeo, [campo.clave]: valor === null ? null : Number(valor) })
                }
              />
            ))}
          </SimpleGrid>
        </Card>
      )}

      {tabla.length > 0 && (
        <Card>
          <Group justify="space-between" mb="sm">
            <div>
              <Title order={4} fz="md">
                Vista previa
              </Title>
              <Text size="xs" c="dimmed">
                {formatearEntero(validas.length)} filas válidas de {formatearEntero(filas.length)}.
                Las filas con observaciones no se envían.
              </Text>
            </div>
            <Button
              leftSection={<IconUpload size={18} />}
              disabled={validas.length === 0 || faltanObligatorios}
              loading={cargando}
              onClick={() => alConfirmar(validas.map((f) => f.valores))}
            >
              {etiquetaConfirmar(validas.length)}
            </Button>
          </Group>
          <Table.ScrollContainer minWidth={720} mah={420}>
            <Table striped stickyHeader verticalSpacing={6} aria-label="Vista previa del extracto">
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Fila</Table.Th>
                  {campos.map((c) => (
                    <Table.Th key={c.clave}>{c.etiqueta}</Table.Th>
                  ))}
                  <Table.Th>Revisión</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {filas.slice(0, 100).map((fila) => (
                  <Table.Tr key={fila.numero}>
                    <Table.Td>{fila.numero}</Table.Td>
                    {campos.map((c) => (
                      <Table.Td key={c.clave}>{fila.valores[c.clave] ?? "—"}</Table.Td>
                    ))}
                    <Table.Td>
                      {fila.errores.length === 0 ? (
                        <Badge color="verde" variant="light" radius="sm">
                          Válida
                        </Badge>
                      ) : (
                        <Text size="xs" c="red">
                          {fila.errores.join("; ")}
                        </Text>
                      )}
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        </Card>
      )}
    </Stack>
  );
}
