import { unzipSync } from "fflate";

/**
 * Lectura de extractos bancarios en el navegador (el archivo nunca sale del equipo hasta que
 * el usuario confirma la importación): CSV/TXT con separador detectado y Excel .xlsx.
 * Devuelve una tabla de textos (filas × columnas).
 */
export type Tabla = string[][];

/** UTF-8 si el archivo lo es; si no, Windows-1252 (habitual en las exportaciones de bancos). */
export function decodificarTexto(bytes: Uint8Array): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes).replace(/^﻿/, "");
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

const SEPARADORES = [";", ",", "\t", "|"] as const;

/** Separador más frecuente y constante en las primeras líneas (fuera de comillas). */
export function detectarSeparador(texto: string): string {
  const lineas = texto
    .split(/\r?\n/)
    .filter((l) => l.trim() !== "")
    .slice(0, 20);
  let mejor: string = ",";
  let mejorPuntaje = 0;
  for (const separador of SEPARADORES) {
    const cuentas = lineas.map((l) => l.replace(/"[^"]*"/g, "").split(separador).length - 1);
    const maximo = Math.max(0, ...cuentas);
    const constantes = cuentas.filter((c) => c === maximo).length;
    const puntaje = maximo > 0 ? maximo * constantes : 0;
    if (puntaje > mejorPuntaje) {
      mejor = separador;
      mejorPuntaje = puntaje;
    }
  }
  return mejor;
}

/** CSV según RFC 4180: comillas, comillas escapadas ("") y saltos de línea dentro de campos. */
export function leerCsv(texto: string, separador = detectarSeparador(texto)): Tabla {
  const filas: Tabla = [];
  let fila: string[] = [];
  let campo = "";
  let entreComillas = false;
  for (let i = 0; i < texto.length; i += 1) {
    const caracter = texto[i];
    if (entreComillas) {
      if (caracter === '"' && texto[i + 1] === '"') {
        campo += '"';
        i += 1;
      } else if (caracter === '"') {
        entreComillas = false;
      } else {
        campo += caracter;
      }
    } else if (caracter === '"') {
      entreComillas = true;
    } else if (caracter === separador) {
      fila.push(campo);
      campo = "";
    } else if (caracter === "\n" || caracter === "\r") {
      if (caracter === "\r" && texto[i + 1] === "\n") {
        i += 1;
      }
      fila.push(campo);
      filas.push(fila);
      fila = [];
      campo = "";
    } else {
      campo += caracter;
    }
  }
  if (campo !== "" || fila.length > 0) {
    fila.push(campo);
    filas.push(fila);
  }
  return filas.filter((f) => f.some((c) => c.trim() !== "")).map((f) => f.map((c) => c.trim()));
}

function xml(texto: string): Document {
  return new DOMParser().parseFromString(texto, "application/xml");
}

function porEtiqueta(nodo: Document | Element, etiqueta: string): Element[] {
  return Array.from(nodo.getElementsByTagNameNS("*", etiqueta));
}

/** «AB12» → índice de columna 27 (base 0). */
function indiceColumna(referencia: string): number {
  const letras = /^[A-Z]+/.exec(referencia)?.[0] ?? "A";
  return [...letras].reduce((total, letra) => total * 26 + (letra.charCodeAt(0) - 64), 0) - 1;
}

/**
 * Primera hoja de un .xlsx (Office Open XML). Las fechas de Excel llegan como número de
 * serie; la normalización de cada columna las convierte.
 */
export function leerXlsx(bytes: Uint8Array): Tabla {
  const archivos = unzipSync(bytes);
  const texto = (ruta: string) => {
    const contenido = archivos[ruta];
    return contenido ? new TextDecoder("utf-8").decode(contenido) : null;
  };
  const libro = texto("xl/workbook.xml");
  if (libro === null) {
    throw new Error("El archivo no es un libro de Excel válido (.xlsx).");
  }
  const primeraHoja = porEtiqueta(xml(libro), "sheet")[0];
  const idRelacion =
    primeraHoja?.getAttribute("r:id") ??
    primeraHoja?.getAttributeNS(
      "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
      "id",
    );
  const relaciones = texto("xl/_rels/workbook.xml.rels");
  const destino = relaciones
    ? porEtiqueta(xml(relaciones), "Relationship")
        .find((r) => r.getAttribute("Id") === idRelacion)
        ?.getAttribute("Target")
    : undefined;
  const rutaHoja = destino ? `xl/${destino.replace(/^\/?xl\//, "")}` : "xl/worksheets/sheet1.xml";
  const hoja = texto(rutaHoja);
  if (hoja === null) {
    throw new Error("No se encontró la primera hoja del libro.");
  }
  const compartidas = texto("xl/sharedStrings.xml");
  const cadenas = compartidas
    ? porEtiqueta(xml(compartidas), "si").map((si) =>
        porEtiqueta(si, "t")
          .map((t) => t.textContent ?? "")
          .join(""),
      )
    : [];
  const tabla: Tabla = [];
  for (const fila of porEtiqueta(xml(hoja), "row")) {
    const valores: string[] = [];
    for (const celda of porEtiqueta(fila, "c")) {
      const indice = indiceColumna(celda.getAttribute("r") ?? "A");
      const tipo = celda.getAttribute("t");
      const valor = porEtiqueta(celda, "v")[0]?.textContent ?? "";
      let contenido: string;
      if (tipo === "s") {
        contenido = cadenas[Number(valor)] ?? "";
      } else if (tipo === "inlineStr") {
        contenido = porEtiqueta(celda, "t")
          .map((t) => t.textContent ?? "")
          .join("");
      } else if (tipo === "b") {
        contenido = valor === "1" ? "VERDADERO" : "FALSO";
      } else {
        contenido = valor;
      }
      while (valores.length < indice) {
        valores.push("");
      }
      valores[indice] = contenido.trim();
    }
    if (valores.some((v) => v !== "")) {
      tabla.push(valores);
    }
  }
  return tabla;
}

/** Lee un archivo elegido por el usuario según su extensión. */
export async function leerArchivo(archivo: File): Promise<Tabla> {
  const bytes = new Uint8Array(await archivo.arrayBuffer());
  const nombre = archivo.name.toLowerCase();
  if (nombre.endsWith(".xlsx")) {
    return leerXlsx(bytes);
  }
  if (nombre.endsWith(".xls")) {
    throw new Error(
      "El formato .xls antiguo no se puede leer: ábralo en Excel y guárdelo como .xlsx o CSV.",
    );
  }
  return leerCsv(decodificarTexto(bytes));
}
