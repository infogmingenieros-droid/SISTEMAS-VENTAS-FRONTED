import {
  Group,
  NativeSelect,
  Pagination,
  Paper,
  Skeleton,
  Table,
  Text,
  UnstyledButton,
} from "@mantine/core";
import { IconArrowsSort, IconSortAscending, IconSortDescending } from "@tabler/icons-react";
import { type CSSProperties, type ReactNode, useState } from "react";
import { ErrorDeCarga } from "@/diseno/ErrorDeCarga";
import { TAMANOS_PAGINA } from "@/diseno/filtros";
import { formatearEntero } from "@/utilidades/formato";

export interface ColumnaTabla<T> {
  clave: string;
  titulo: ReactNode;
  celda: (fila: T) => ReactNode;
  /** Montos y cantidades: alineados a la derecha con cifras tabulares. */
  numerica?: boolean;
  ancho?: number | string;
  /** Oculta la columna en pantallas pequeñas. */
  visibleDesde?: "sm" | "md" | "lg";
  /** Valor por el que se ordenan las filas mostradas al pulsar el encabezado. */
  orden?: (fila: T) => string | number | null | undefined;
}

export interface PaginacionTabla {
  total: number;
  limite: number;
  desplazamiento: number;
  alCambiar: (desplazamiento: number) => void;
  /** Muestra el selector de filas por página (20, 50 o 100). */
  alCambiarLimite?: (limite: number) => void;
}

type Direccion = "ascending" | "descending";

const comparador = new Intl.Collator("es", { numeric: true, sensitivity: "base" });

function comparar(a: string | number | null | undefined, b: string | number | null | undefined) {
  if (a === null || a === undefined || a === "") {
    return b === null || b === undefined || b === "" ? 0 : 1;
  }
  if (b === null || b === undefined || b === "") {
    return -1;
  }
  return typeof a === "number" && typeof b === "number"
    ? a - b
    : comparador.compare(String(a), String(b));
}

/** Ordena una copia de las filas por la columna indicada (los vacíos siempre al final). */
export function ordenarFilas<T>(
  filas: readonly T[],
  valor: (fila: T) => string | number | null | undefined,
  direccion: Direccion,
): T[] {
  const signo = direccion === "ascending" ? 1 : -1;
  return [...filas].sort((x, y) => {
    const a = valor(x);
    const b = valor(y);
    const vacioA = a === null || a === undefined || a === "";
    const vacioB = b === null || b === undefined || b === "";
    if (vacioA || vacioB) {
      return comparar(a, b);
    }
    return signo * comparar(a, b);
  });
}

function IconoOrden({ direccion }: { direccion: Direccion | null }) {
  if (direccion === "ascending") {
    return <IconSortAscending size={14} aria-hidden />;
  }
  if (direccion === "descending") {
    return <IconSortDescending size={14} aria-hidden />;
  }
  return <IconArrowsSort size={14} aria-hidden style={{ opacity: 0.45 }} />;
}

const FILAS_DE_CARGA = ["a", "b", "c", "d", "e"] as const;
/** Elementos que ya tienen su propia acción dentro de una fila seleccionable. */
const INTERACTIVOS = "a, button, input, select, textarea, [role='button'], [role='menuitem']";

function estiloColumna<T>(columna: ColumnaTabla<T>): CSSProperties {
  return {
    width: columna.ancho,
    textAlign: columna.numerica ? "right" : undefined,
    fontVariantNumeric: columna.numerica ? "tabular-nums" : undefined,
    whiteSpace: columna.numerica ? "nowrap" : undefined,
  };
}

/**
 * Tabla de datos del servidor en formato APA: carga, vacío, error con reintento, orden por
 * columna (de las filas mostradas) y paginación por `limite`/`desplazamiento` (el mismo
 * esquema de páginas del backend) con selector de filas por página.
 */
export function TablaDatos<T>({
  etiqueta,
  columnas,
  filas,
  claveFila,
  cargando,
  error,
  alReintentar,
  vacio = "No hay registros que coincidan con la búsqueda.",
  paginacion,
  alSeleccionar,
}: {
  etiqueta: string;
  columnas: readonly ColumnaTabla<T>[];
  filas: readonly T[] | undefined;
  claveFila: (fila: T) => string | number;
  cargando: boolean;
  error?: unknown;
  alReintentar?: () => void;
  vacio?: ReactNode;
  paginacion?: PaginacionTabla;
  /** Abre la fila al hacer clic en ella (los enlaces y botones de la fila conservan el suyo). */
  alSeleccionar?: (fila: T) => void;
}) {
  const [orden, setOrden] = useState<{ clave: string; direccion: Direccion } | null>(null);
  if (error) {
    return <ErrorDeCarga error={error} alReintentar={alReintentar} />;
  }
  const columnaOrden = orden ? columnas.find((c) => c.clave === orden.clave) : undefined;
  const filasVisibles =
    filas && orden && columnaOrden?.orden
      ? ordenarFilas(filas, columnaOrden.orden, orden.direccion)
      : filas;
  const alternarOrden = (clave: string) =>
    setOrden((actual) =>
      actual?.clave !== clave
        ? { clave, direccion: "ascending" }
        : actual.direccion === "ascending"
          ? { clave, direccion: "descending" }
          : null,
    );
  const paginas = paginacion ? Math.ceil(paginacion.total / paginacion.limite) : 0;
  const pagina = paginacion ? Math.floor(paginacion.desplazamiento / paginacion.limite) + 1 : 1;

  return (
    <Paper withBorder radius="md">
      <Table.ScrollContainer minWidth={640}>
        <Table
          highlightOnHover
          verticalSpacing="sm"
          horizontalSpacing="md"
          className="gm-tabla"
          aria-label={etiqueta}
          aria-busy={cargando}
        >
          <Table.Thead>
            <Table.Tr>
              {columnas.map((columna) => {
                const direccion = orden?.clave === columna.clave ? orden.direccion : null;
                return (
                  <Table.Th
                    key={columna.clave}
                    style={estiloColumna(columna)}
                    visibleFrom={columna.visibleDesde}
                    aria-sort={columna.orden ? (direccion ?? "none") : undefined}
                  >
                    {columna.orden ? (
                      <UnstyledButton
                        onClick={() => alternarOrden(columna.clave)}
                        fz="inherit"
                        fw="inherit"
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                          flexDirection: columna.numerica ? "row-reverse" : undefined,
                        }}
                      >
                        {columna.titulo}
                        <IconoOrden direccion={direccion} />
                      </UnstyledButton>
                    ) : (
                      columna.titulo
                    )}
                  </Table.Th>
                );
              })}
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {cargando && !filas
              ? FILAS_DE_CARGA.map((clave) => (
                  <Table.Tr key={clave}>
                    {columnas.map((columna) => (
                      <Table.Td key={columna.clave} visibleFrom={columna.visibleDesde}>
                        <Skeleton h={14} radius="sm" />
                      </Table.Td>
                    ))}
                  </Table.Tr>
                ))
              : null}
            {filas?.length === 0 && (
              <Table.Tr>
                <Table.Td colSpan={columnas.length}>
                  {typeof vacio === "string" ? (
                    <Text c="dimmed" ta="center" py="lg" size="sm">
                      {vacio}
                    </Text>
                  ) : (
                    vacio
                  )}
                </Table.Td>
              </Table.Tr>
            )}
            {filasVisibles?.map((fila) => (
              <Table.Tr
                key={claveFila(fila)}
                style={alSeleccionar ? { cursor: "pointer" } : undefined}
                onClick={
                  alSeleccionar
                    ? (evento) => {
                        if (!(evento.target as HTMLElement).closest(INTERACTIVOS)) {
                          alSeleccionar(fila);
                        }
                      }
                    : undefined
                }
              >
                {columnas.map((columna) => (
                  <Table.Td
                    key={columna.clave}
                    style={estiloColumna(columna)}
                    visibleFrom={columna.visibleDesde}
                  >
                    {columna.celda(fila)}
                  </Table.Td>
                ))}
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>
      {paginacion && paginacion.total > 0 && (
        <Group
          justify="space-between"
          px="md"
          py="sm"
          gap="sm"
          style={{ borderTop: "1px solid var(--mantine-color-default-border)" }}
        >
          <Group gap="md">
            <Text size="sm" c="dimmed" className="gm-numero">
              {formatearEntero(paginacion.desplazamiento + 1)}–
              {formatearEntero(
                Math.min(paginacion.desplazamiento + paginacion.limite, paginacion.total),
              )}{" "}
              de {formatearEntero(paginacion.total)}
            </Text>
            {paginacion.alCambiarLimite && (
              <Group gap={6} wrap="nowrap">
                <Text size="sm" c="dimmed" component="label" htmlFor={`${etiqueta}-filas`}>
                  Filas por página
                </Text>
                <NativeSelect
                  id={`${etiqueta}-filas`}
                  size="xs"
                  w={72}
                  data={TAMANOS_PAGINA.map(String)}
                  value={String(paginacion.limite)}
                  onChange={(evento) =>
                    paginacion.alCambiarLimite?.(Number(evento.currentTarget.value))
                  }
                />
              </Group>
            )}
          </Group>
          {paginas > 1 && (
            <Pagination
              size="sm"
              total={paginas}
              value={pagina}
              onChange={(nueva) => paginacion.alCambiar((nueva - 1) * paginacion.limite)}
              getControlProps={(control) => ({
                "aria-label": control === "next" ? "Página siguiente" : "Página anterior",
              })}
            />
          )}
        </Group>
      )}
    </Paper>
  );
}
