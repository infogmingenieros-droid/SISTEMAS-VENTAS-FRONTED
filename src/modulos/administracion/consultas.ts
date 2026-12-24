import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import { api, resultado } from "@/api/cliente";
import type { UsuarioDetalle } from "@/api/esquema";
import { TAMANO_PAGINA } from "@/diseno/filtros";

export const consultasAdministracion = {
  usuarios: (f: {
    texto?: string;
    activo?: boolean;
    rol?: string;
    desplazamiento: number;
    limite?: number;
  }) =>
    queryOptions({
      queryKey: ["usuarios", "lista", f],
      queryFn: ({ signal }) =>
        resultado(
          api.GET("/api/v1/usuarios", {
            params: {
              query: {
                texto: f.texto || undefined,
                activo: f.activo,
                rol: f.rol || undefined,
                limite: f.limite ?? TAMANO_PAGINA,
                desplazamiento: f.desplazamiento,
              },
            },
            signal,
          }),
        ),
      placeholderData: keepPreviousData,
    }),
  /** Todos los usuarios (para mostrar nombres y elegirlos en los filtros de la auditoría). */
  todosLosUsuarios: () =>
    queryOptions({
      queryKey: ["usuarios", "todos"],
      queryFn: async ({ signal }) => {
        const usuarios: UsuarioDetalle[] = [];
        for (let desplazamiento = 0; ; desplazamiento += 100) {
          const lote = await resultado(
            api.GET("/api/v1/usuarios", {
              params: { query: { limite: 100, desplazamiento } },
              signal,
            }),
          );
          usuarios.push(...lote.items);
          if (usuarios.length >= lote.total || lote.items.length === 0) {
            return usuarios;
          }
        }
      },
      staleTime: 5 * 60_000,
    }),
  usuario: (id: number) =>
    queryOptions({
      queryKey: ["usuarios", "detalle", id],
      queryFn: ({ signal }) =>
        resultado(
          api.GET("/api/v1/usuarios/{id_usuario}", {
            params: { path: { id_usuario: id } },
            signal,
          }),
        ),
    }),
  parametros: () =>
    queryOptions({
      queryKey: ["parametros"],
      queryFn: ({ signal }) => resultado(api.GET("/api/v1/parametros", { signal })),
    }),
  tasas: () =>
    queryOptions({
      queryKey: ["tasas"],
      queryFn: ({ signal }) => resultado(api.GET("/api/v1/tasas", { signal })),
    }),
  series: () =>
    queryOptions({
      queryKey: ["series"],
      queryFn: ({ signal }) => resultado(api.GET("/api/v1/series", { signal })),
    }),
  feriados: (anio: number) =>
    queryOptions({
      queryKey: ["feriados", anio],
      queryFn: ({ signal }) =>
        resultado(api.GET("/api/v1/feriados", { params: { query: { anio } }, signal })),
    }),
};

const ALFABETO = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";

/**
 * Contraseña temporal aleatoria (cuatro grupos de cuatro caracteres, sin caracteres
 * ambiguos como 0/O o 1/l), generada con el generador criptográfico del navegador.
 * Cumple la política del backend: el usuario deberá cambiarla en su primer ingreso.
 */
export function generarClaveTemporal(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const caracteres = Array.from(bytes, (b) => ALFABETO[b % ALFABETO.length]);
  return [0, 4, 8, 12].map((i) => caracteres.slice(i, i + 4).join("")).join("-");
}

/** Permisos agrupados por módulo (para las casillas de roles y permisos directos). */
export function agruparPorModulo<T extends { modulo: string }>(
  permisos: readonly T[],
): [string, T[]][] {
  const grupos = new Map<string, T[]>();
  for (const permiso of permisos) {
    grupos.set(permiso.modulo, [...(grupos.get(permiso.modulo) ?? []), permiso]);
  }
  return [...grupos];
}
