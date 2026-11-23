import { CloseButton, TextInput, type TextInputProps } from "@mantine/core";
import { useDebouncedCallback } from "@mantine/hooks";
import { IconSearch } from "@tabler/icons-react";
import { useCallback, useState } from "react";
import { useSearchParams } from "react-router";

/** Registros por página en los listados (el backend admite hasta 100). */
export const TAMANO_PAGINA = 20;

/**
 * Filtros de un listado guardados en la dirección (?texto=…&pagina=…): se pueden compartir,
 * sobreviven a la recarga y el botón «atrás» del navegador los respeta. Cambiar un filtro
 * vuelve a la primera página.
 */
export function useFiltrosUrl<const C extends string>(claves: readonly C[]) {
  const [parametros, setParametros] = useSearchParams();
  const filtros = Object.fromEntries(claves.map((c) => [c, parametros.get(c) ?? ""])) as Record<
    C,
    string
  >;
  const pagina = Math.max(1, Number(parametros.get("pagina")) || 1);

  const cambiar = useCallback(
    (cambios: Partial<Record<C | "pagina", string | number | null | undefined>>) => {
      setParametros(
        (previos) => {
          const nuevos = new URLSearchParams(previos);
          for (const [clave, valor] of Object.entries(cambios)) {
            if (
              valor === null ||
              valor === undefined ||
              valor === "" ||
              (clave === "pagina" && valor === 1)
            ) {
              nuevos.delete(clave);
            } else {
              nuevos.set(clave, String(valor));
            }
          }
          if (!("pagina" in cambios)) {
            nuevos.delete("pagina");
          }
          return nuevos;
        },
        { replace: true },
      );
    },
    [setParametros],
  );

  return {
    filtros,
    pagina,
    desplazamiento: (pagina - 1) * TAMANO_PAGINA,
    cambiar,
    irADesplazamiento: (desplazamiento: number) =>
      cambiar({ pagina: Math.floor(desplazamiento / TAMANO_PAGINA) + 1 } as Partial<
        Record<C | "pagina", number>
      >),
  };
}

/** Caja de búsqueda que espera a que el usuario deje de escribir antes de filtrar. */
export function CampoBusqueda({
  valor,
  alCambiar,
  ...props
}: { valor: string; alCambiar: (texto: string) => void } & Omit<
  TextInputProps,
  "value" | "onChange"
>) {
  const [texto, setTexto] = useState(valor);
  const aplicar = useDebouncedCallback((nuevo: string) => alCambiar(nuevo.trim()), 350);
  return (
    <TextInput
      leftSection={<IconSearch size={16} />}
      value={texto}
      onChange={(evento) => {
        setTexto(evento.currentTarget.value);
        aplicar(evento.currentTarget.value);
      }}
      rightSection={
        texto ? (
          <CloseButton
            size="sm"
            aria-label="Limpiar búsqueda"
            onClick={() => {
              setTexto("");
              alCambiar("");
            }}
          />
        ) : null
      }
      {...props}
    />
  );
}
