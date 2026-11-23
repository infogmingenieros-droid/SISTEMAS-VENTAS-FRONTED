import { useMemo } from "react";
import type { Permiso } from "@/api/esquema";
import { useSesion } from "@/sesion/ProveedorSesion";

export type { Permiso };

export interface Permisos {
  /** El usuario tiene el permiso. */
  tiene: (permiso: Permiso) => boolean;
  /** El usuario tiene al menos uno de los permisos (una lista vacía no exige ninguno). */
  tieneAlguno: (permisos: readonly Permiso[]) => boolean;
}

export function crearPermisos(concedidos: readonly string[]): Permisos {
  const conjunto = new Set(concedidos);
  return {
    tiene: (permiso) => conjunto.has(permiso),
    tieneAlguno: (permisos) => permisos.length === 0 || permisos.some((p) => conjunto.has(p)),
  };
}

/**
 * Permisos efectivos del usuario (los de sus roles más los asignados individualmente, como
 * los de lectura del Practicante). Solo deciden qué se MUESTRA: el backend vuelve a
 * verificar cada permiso en cada petición.
 */
export function usePermisos(): Permisos {
  const { sesion } = useSesion();
  const concedidos = sesion.estado === "activa" ? sesion.perfil.permisos : [];
  return useMemo(() => crearPermisos(concedidos), [concedidos]);
}
