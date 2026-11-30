// Genera src/api/esquema.d.ts a partir del contrato OpenAPI del backend.
//
// Origen (en este orden):
//   1. Primer argumento: ruta a un openapi.json o URL.
//   2. Variable de entorno API_OPENAPI.
//   3. http://127.0.0.1:8000/openapi.json (backend local con DOCS_HABILITADA=true).
//
// Uso: npm run api:tipos [-- <ruta-o-url>]
import { writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import openapiTS, { astToString } from "openapi-typescript";

const origen = process.argv[2] ?? process.env.API_OPENAPI ?? "http://127.0.0.1:8000/openapi.json";
const url = /^https?:\/\//.test(origen) ? new URL(origen) : pathToFileURL(origen);

const ast = await openapiTS(url, {
  rootTypes: true,
  rootTypesNoSchemaPrefix: true,
  rootTypesKeepCasing: true,
});
const encabezado =
  "// Archivo generado por scripts/generar-tipos-api.mjs a partir del OpenAPI del backend.\n" +
  "// No editar a mano: ejecutar `npm run api:tipos`.\n\n";
// astToString indenta con 4 espacios; el repositorio usa 2 (así el diff muestra solo los cambios).
const conDosEspacios = (texto) =>
  texto.replace(/^((?: {4})+)/gm, (sangria) => " ".repeat(sangria.length / 2));
await writeFile("src/api/esquema.d.ts", encabezado + conDosEspacios(astToString(ast)));
process.stdout.write(`Tipos generados desde ${url.href}\n`);
