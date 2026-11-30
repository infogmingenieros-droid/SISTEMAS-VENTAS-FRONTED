import { Group, Pagination, Paper, Skeleton, Table, Text } from "@mantine/core";
import type { CSSProperties, ReactNode } from "react";
import { ErrorDeCarga } from "@/diseno/ErrorDeCarga";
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
}

export interface PaginacionTabla {
  total: number;
  limite: number;
  desplazamiento: number;
  alCambiar: (desplazamiento: number) => void;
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
 * Tabla de datos del servidor: carga, vacío, error con reintento y paginación por
 * `limite`/`desplazamiento` (el mismo esquema de páginas del backend).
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
  if (error) {
    return <ErrorDeCarga error={error} alReintentar={alReintentar} />;
  }
  const paginas = paginacion ? Math.ceil(paginacion.total / paginacion.limite) : 0;
  const pagina = paginacion ? Math.floor(paginacion.desplazamiento / paginacion.limite) + 1 : 1;

  return (
    <Paper withBorder radius="md">
      <Table.ScrollContainer minWidth={640}>
        <Table highlightOnHover verticalSpacing="sm" aria-label={etiqueta} aria-busy={cargando}>
          <Table.Thead>
            <Table.Tr>
              {columnas.map((columna) => (
                <Table.Th
                  key={columna.clave}
                  style={estiloColumna(columna)}
                  visibleFrom={columna.visibleDesde}
                >
                  {columna.titulo}
                </Table.Th>
              ))}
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
                  <Text c="dimmed" ta="center" py="lg" size="sm">
                    {vacio}
                  </Text>
                </Table.Td>
              </Table.Tr>
            )}
            {filas?.map((fila) => (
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
        <Group justify="space-between" px="md" py="sm" gap="sm">
          <Text size="sm" c="dimmed">
            {formatearEntero(paginacion.desplazamiento + 1)}–
            {formatearEntero(
              Math.min(paginacion.desplazamiento + paginacion.limite, paginacion.total),
            )}{" "}
            de {formatearEntero(paginacion.total)}
          </Text>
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
