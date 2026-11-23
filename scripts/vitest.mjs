// Ejecuta Vitest con la ruta del proyecto normalizada (letra de unidad en mayúscula).
//
// En Windows, si la terminal abre el proyecto como «c:\…» (VS Code lo hace), Vitest 5 carga
// su propio módulo dos veces —una con «c:» y otra con «C:»— y falla con «Vitest failed to
// find the runner». En Linux y macOS (y en el CI) este archivo no cambia nada.
//
// Uso: los scripts `test`, `test:watch` y `coverage` de package.json.
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const normalizar = (ruta) => ruta.replace(/^[a-z]:/, (unidad) => unidad.toUpperCase());

process.chdir(normalizar(process.cwd()));
const require = createRequire(`${pathToFileURL(process.cwd()).href}/`);
const entrada = normalizar(require.resolve("vitest/package.json")).replace(
  /package\.json$/,
  "vitest.mjs",
);
await import(pathToFileURL(entrada).href);
