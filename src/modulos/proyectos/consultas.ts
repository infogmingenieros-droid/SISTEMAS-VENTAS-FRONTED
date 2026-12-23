import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import { api, resultado } from "@/api/cliente";
import { TAMANO_PAGINA } from "@/diseno/filtros";
import { formatearFecha } from "@/utilidades/formato";

export interface FiltrosProyectos {
  texto?: string;
  idCliente?: number;
  idLinea?: number;
  desplazamiento?: number;
  limite?: number;
}

export const consultasProyectos = {
  todas: ["proyectos"] as const,
  lista: ({
    texto,
    idCliente,
    idLinea,
    desplazamiento = 0,
    limite = TAMANO_PAGINA,
  }: FiltrosProyectos) =>
    queryOptions({
      queryKey: ["proyectos", "lista", { texto, idCliente, idLinea, desplazamiento, limite }],
      queryFn: ({ signal }) =>
        resultado(
          api.GET("/api/v1/proyectos", {
            params: {
              query: {
                texto: texto || undefined,
                id_contratante: idCliente,
                id_linea_servicio: idLinea,
                limite,
                desplazamiento,
              },
            },
            signal,
          }),
        ),
      placeholderData: keepPreviousData,
    }),
  detalle: (id: number) =>
    queryOptions({
      queryKey: ["proyectos", "detalle", id],
      queryFn: ({ signal }) =>
        resultado(
          api.GET("/api/v1/proyectos/{id_proyecto}", {
            params: { path: { id_proyecto: id } },
            signal,
          }),
        ),
    }),
};

export const TIPOS_CONTRATO = {
  PRINCIPAL: "Contrato principal",
  ADENDA: "Adenda",
  MODIFICATORIA: "Modificatoria",
} as const;

/**
 * Nombre de un contrato en listas y selectores: su número, o su tipo y fecha de suscripción
 * si no tiene número (muchos contratos históricos no lo tienen).
 */
export function nombreContrato(c: {
  numero_documento: string | null;
  tipo_contrato: keyof typeof TIPOS_CONTRATO;
  fecha_suscripcion?: string | null;
}): string {
  const tipo = TIPOS_CONTRATO[c.tipo_contrato];
  if (c.numero_documento) {
    return `${c.numero_documento} (${tipo})`;
  }
  return c.fecha_suscripcion
    ? `${tipo} sin número, suscrito el ${formatearFecha(c.fecha_suscripcion)}`
    : `${tipo} sin número`;
}

export const TIPOS_DOCUMENTO_CONTRATO = [
  { value: "INSTRUMENTO", label: "Contrato u orden de servicio firmada" },
  { value: "CONSTANCIA", label: "Constancia de prestación o conformidad" },
  { value: "EXPEDIENTE", label: "Expediente" },
  { value: "OTRO", label: "Otro documento" },
] as const;

export function nombreTipoDocumentoContrato(tipo: string): string {
  return TIPOS_DOCUMENTO_CONTRATO.find((t) => t.value === tipo)?.label ?? tipo;
}

/** «Lima, Lima, Lima» → texto de la ubicación según su nivel (departamento, provincia, distrito). */
export function nombreUbicacion(u: {
  departamento: string;
  provincia: string | null;
  distrito: string | null;
}): string {
  return [u.distrito, u.provincia, u.departamento].filter(Boolean).join(", ");
}

const PARTICULAS = new Set(["de", "del", "la", "las", "los", "el", "y", "e"]);

/** «SAN MARTIN DE PORRES» → «San Martin de Porres» (los nombres del INEI vienen en mayúsculas). */
export function nombrePropio(texto: string): string {
  return texto
    .toLocaleLowerCase("es")
    .split(/(\s+|-)/)
    .map((parte, i) =>
      i > 0 && PARTICULAS.has(parte)
        ? parte
        : parte.charAt(0).toLocaleUpperCase("es") + parte.slice(1),
    )
    .join("");
}

/**
 * Ámbito de un proyecto agrupado sin repetir la provincia: los distritos de una misma
 * provincia en una sola línea («Lima: Comas, Los Olivos»); las provincias y departamentos
 * completos, con su nombre.
 */
export function agruparAmbito(
  ubicaciones: readonly {
    departamento: string;
    provincia: string | null;
    distrito: string | null;
  }[],
): string[] {
  const grupos = new Map<string, { nombre: string; distritos: string[]; completo: boolean }>();
  for (const u of ubicaciones) {
    const clave = `${u.departamento}|${u.provincia ?? ""}`;
    const grupo = grupos.get(clave) ?? {
      nombre: nombrePropio(u.provincia ?? u.departamento),
      distritos: [],
      completo: false,
    };
    if (u.distrito) {
      grupo.distritos.push(nombrePropio(u.distrito));
    } else {
      grupo.completo = true;
    }
    grupos.set(clave, grupo);
  }
  return [...grupos.values()].map((g) =>
    g.distritos.length === 0
      ? g.nombre
      : `${g.nombre}${g.completo ? " (toda la provincia)" : ""}: ${g.distritos.sort((a, b) => a.localeCompare(b, "es")).join(", ")}`,
  );
}

/** Título de un contrato en su tarjeta: su número o, si no lo tiene, su tipo. */
export function tituloContrato(c: {
  numero_documento: string | null;
  tipo_contrato: keyof typeof TIPOS_CONTRATO;
}): string {
  return c.numero_documento ?? TIPOS_CONTRATO[c.tipo_contrato];
}

/** Plazo de ejecución: «01/03/2026 al 31/12/2026», «Desde 01/03/2026 (sin fecha fin)»… */
export function textoPlazo(inicio: string | null, fin: string | null): string | null {
  if (inicio && fin) {
    return `${formatearFecha(inicio)} al ${formatearFecha(fin)}`;
  }
  if (inicio) {
    return `Desde ${formatearFecha(inicio)} (sin fecha fin)`;
  }
  if (fin) {
    return `Hasta ${formatearFecha(fin)}`;
  }
  return null;
}
