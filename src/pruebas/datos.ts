import type { PerfilUsuario, Permiso } from "@/api/esquema";

const TODOS: Permiso[] = [
  "usuarios:gestionar",
  "parametros:gestionar",
  "auditoria:leer",
  "clientes:leer",
  "clientes:escribir",
  "proyectos:leer",
  "proyectos:escribir",
  "comprobantes:leer",
  "comprobantes:borrador",
  "comprobantes:emitir",
  "comprobantes:anular",
  "detracciones:leer",
  "detracciones:gestionar",
  "cobranzas:leer",
  "cobranzas:registrar",
  "conciliacion:gestionar",
  "ajustes:aprobar_menor",
  "ajustes:aprobar_mayor",
  "reportes:leer",
  "reportes:gerenciales",
];

/** Permisos representativos de cada rol (matriz aprobada el 2026-11-20). */
export const PERMISOS_POR_ROL: Record<string, Permiso[]> = {
  ADMINISTRADOR: TODOS,
  GERENCIA: TODOS.filter((p) => !["usuarios:gestionar", "parametros:gestionar"].includes(p)),
  VENTAS: [
    "clientes:leer",
    "clientes:escribir",
    "proyectos:leer",
    "proyectos:escribir",
    "comprobantes:leer",
    "comprobantes:borrador",
    "cobranzas:leer",
    "reportes:leer",
  ],
  CONTABILIDAD: [
    "clientes:leer",
    "proyectos:leer",
    "comprobantes:leer",
    "comprobantes:emitir",
    "comprobantes:anular",
    "detracciones:leer",
    "detracciones:gestionar",
    "cobranzas:leer",
    "cobranzas:registrar",
    "conciliacion:gestionar",
    "ajustes:aprobar_menor",
    "reportes:leer",
  ],
  // El Practicante solo recibe permisos de lectura asignados uno a uno.
  PRACTICANTE: ["clientes:leer"],
};

export function perfilDe(rol: string, cambios: Partial<PerfilUsuario> = {}): PerfilUsuario {
  return {
    id_usuario: 7,
    usuario: "mquispe",
    nombre_completo: "María Quispe Rojas",
    correo: "mquispe@gm.test",
    debe_cambiar_clave: false,
    roles: [rol],
    permisos: PERMISOS_POR_ROL[rol] ?? [],
    ...cambios,
  };
}
