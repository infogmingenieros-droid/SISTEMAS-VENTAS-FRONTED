// Ejecuta Vite o Vitest con la ruta del proyecto normalizada (letra de unidad en mayúscula).
//
// En Windows, si la terminal abre el proyecto como «c:\…» (VS Code lo hace), Vite y Vitest
// resuelven unos módulos con «c:» y otros con «C:» y los cargan dos veces: React queda
// duplicado (pantalla en blanco con «Invalid hook call») y Vitest falla con «failed to find
// the runner». En Linux y macOS (y en el CI) este archivo no cambia nada.
//
// Uso: node scripts/ejecutar.mjs <vite|vitest> [argumentos…]   (scripts de package.json)
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const ENTRADAS = {
  vite: ["vite/package.json", "bin/vite.js"],
  vitest: ["vitest/package.json", "vitest.mjs"],
};

const [herramienta, ...argumentos] = process.argv.slice(2);
const entrada = ENTRADAS[herramienta];
if (entrada === undefined) {
  process.stderr.write(`Herramienta desconocida: ${herramienta}. Use vite o vitest.\n`);
  process.exit(2);
}

const normalizar = (ruta) => ruta.replace(/^[a-z]:/, (unidad) => unidad.toUpperCase());
process.chdir(normalizar(process.cwd()));
const require = createRequire(`${pathToFileURL(process.cwd()).href}/`);
const raiz = normalizar(require.resolve(entrada[0])).replace(/package\.json$/, "");
const script = `${raiz}${entrada[1]}`;

process.argv = [process.argv[0], script, ...argumentos];
await import(pathToFileURL(script).href);
