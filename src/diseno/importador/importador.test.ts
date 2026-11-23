import { strToU8, zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import {
  decodificarTexto,
  detectarSeparador,
  leerArchivo,
  leerCsv,
  leerXlsx,
} from "@/diseno/importador/archivos";
import {
  type CampoImportacion,
  detectarEncabezado,
  mapear,
  revisar,
} from "@/diseno/importador/Importador";
import {
  normalizarCodigo,
  normalizarEntero,
  normalizarFecha,
  normalizarMonto,
  normalizarPeriodo,
  normalizarRuc,
  normalizarSerie,
  simplificar,
} from "@/diseno/importador/normalizar";

describe("lectura de archivos", () => {
  it("lee CSV con separador detectado, comillas y saltos de línea", () => {
    const texto =
      'Fecha;Monto;Glosa\r\n23/11/2026;"1,500.00";"Pago ""parcial""\nE001-325"\r\n\r\n24/11/2026;20;Otro';
    expect(detectarSeparador(texto)).toBe(";");
    expect(leerCsv(texto)).toEqual([
      ["Fecha", "Monto", "Glosa"],
      ["23/11/2026", "1,500.00", 'Pago "parcial"\nE001-325'],
      ["24/11/2026", "20", "Otro"],
    ]);
    expect(detectarSeparador("a\tb\tc\n1\t2\t3")).toBe("\t");
  });

  it("decodifica UTF-8 o, si no lo es, Windows-1252", () => {
    expect(decodificarTexto(new Uint8Array([0xef, 0xbb, 0xbf, 0x41]))).toBe("A");
    expect(decodificarTexto(new Uint8Array([0x4e, 0xfa, 0x6d]))).toBe("Núm");
  });

  it("lee la primera hoja de un .xlsx con cadenas compartidas y celdas vacías", () => {
    const libro = zipSync({
      "xl/workbook.xml": strToU8(
        '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Hoja1" sheetId="1" r:id="rId1"/></sheets></workbook>',
      ),
      "xl/_rels/workbook.xml.rels": strToU8(
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>',
      ),
      "xl/sharedStrings.xml": strToU8(
        '<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><si><t>Constancia</t></si><si><r><t>Mon</t></r><r><t>to</t></r></si></sst>',
      ),
      "xl/worksheets/sheet1.xml": strToU8(
        '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="C1" t="s"><v>1</v></c></row><row r="2"><c r="A2" t="inlineStr"><is><t>12345678</t></is></c><c r="B2" t="b"><v>1</v></c><c r="C2"><v>1416</v></c></row></sheetData></worksheet>',
      ),
    });
    expect(leerXlsx(libro)).toEqual([
      ["Constancia", "", "Monto"],
      ["12345678", "VERDADERO", "1416"],
    ]);
  });

  it("rechaza el formato .xls antiguo con una indicación", async () => {
    await expect(leerArchivo(new File(["x"], "extracto.xls"))).rejects.toThrow(
      /guárdelo como \.xlsx o CSV/,
    );
  });
});

describe("normalización", () => {
  it.each([
    ["23/11/2026", "2026-11-23"],
    ["3-1-26", "2026-01-03"],
    ["2026-11-23 10:15", "2026-11-23"],
    ["46349", "2026-11-23"],
    ["31/02/2026", null],
    ["ayer", null],
  ])("fecha %s → %s", (texto, esperado) => {
    expect(normalizarFecha(texto)).toBe(esperado);
  });

  it.each([
    ["1,234.50", "1234.50"],
    ["1.234,50", "1234.50"],
    ["S/ 1 416", "1416"],
    ["(250.00)", "-250.00"],
    ["-12,5", "-12.5"],
    ["1,234", "1234"],
    ["", null],
  ])("monto %s → %s", (texto, esperado) => {
    expect(normalizarMonto(texto)).toBe(esperado);
  });

  it("normaliza período, enteros, RUC, serie y código", () => {
    expect(normalizarPeriodo("11/2026")).toBe("202611");
    expect(normalizarPeriodo("2026-11")).toBe("202611");
    expect(normalizarPeriodo("13/2026")).toBeNull();
    expect(normalizarEntero("00000325")).toBe("325");
    expect(normalizarEntero("0")).toBeNull();
    expect(normalizarRuc("20555-841095")).toBe("20555841095");
    expect(normalizarSerie("e001")).toBe("E001");
    expect(normalizarCodigo("22")).toBe("022");
    expect(simplificar("  N° de Operación ")).toBe("n de operacion");
  });
});

describe("mapeo de columnas", () => {
  const campos: CampoImportacion[] = [
    { clave: "fecha", etiqueta: "Fecha", tipo: "fecha", obligatorio: true, sinonimos: ["fecha"] },
    {
      clave: "monto",
      etiqueta: "Monto",
      tipo: "monto",
      obligatorio: true,
      sinonimos: ["monto", "importe"],
    },
    { clave: "ruc", etiqueta: "RUC", tipo: "ruc", obligatorio: false, sinonimos: ["ruc"] },
  ];

  it("encuentra la fila de encabezados bajo los títulos del banco y valida cada fila", () => {
    const tabla = [
      ["Banco de la Nación"],
      ["Reporte de constancias", "", ""],
      ["Importe S/", "RUC del depositante", "Fecha de depósito"],
      ["1,416.00", "20555841095", "23/11/2026"],
      ["abc", "", "23/11/2026"],
    ];
    const encabezado = detectarEncabezado(tabla, campos);
    const mapeo = mapear(tabla[encabezado] ?? [], campos);

    expect(encabezado).toBe(2);
    expect(mapeo).toEqual({ fecha: 2, monto: 0, ruc: 1 });
    expect(revisar(tabla, encabezado, mapeo, campos)).toEqual([
      {
        numero: 4,
        valores: { fecha: "2026-11-23", monto: "1416.00", ruc: "20555841095" },
        errores: [],
      },
      {
        numero: 5,
        valores: { fecha: "2026-11-23", monto: null, ruc: null },
        errores: ["Monto no válido («abc»)"],
      },
    ]);
  });
});
