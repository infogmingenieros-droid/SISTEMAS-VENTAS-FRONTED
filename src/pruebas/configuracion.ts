import "@testing-library/jest-dom/vitest";
import { cleanup, configure } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, expect } from "vitest";
import { servidor } from "@/pruebas/servidor";
import { almacenToken } from "@/sesion/instancia";

// jsdom no implementa estas APIs del navegador que usan Mantine y Recharts.
Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (consulta: string) => ({
    matches: false,
    media: consulta,
    onchange: null,
    addListener: () => undefined,
    removeListener: () => undefined,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    dispatchEvent: () => false,
  }),
});

class ResizeObserverDePrueba {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}
window.ResizeObserver = ResizeObserverDePrueba;
window.HTMLElement.prototype.scrollIntoView = () => undefined;
// Textarea con altura automática de Mantine escucha la carga de fuentes.
Object.defineProperty(document, "fonts", {
  configurable: true,
  value: {
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    ready: Promise.resolve(),
  },
});

// La primera carga de cada vista (división de código) es lenta en jsdom.
configure({ asyncUtilTimeout: 15_000 });

// React avisa por consola del HTML mal anidado (p. ej. un <div> dentro de un <p>), y Vitest
// oculta la consola de las pruebas que pasan: esos avisos se convierten en fallos.
const HTML_MAL_ANIDADO = /cannot be a (descendant|child) of|cannot contain a nested/;
let avisosDeAnidamiento: string[] = [];
const errorDeConsola = console.error.bind(console);
console.error = (...argumentos: unknown[]) => {
  if (typeof argumentos[0] === "string" && HTML_MAL_ANIDADO.test(argumentos[0])) {
    let i = 1;
    const mensaje = argumentos[0].replace(/%s/g, () => String(argumentos[i++]));
    avisosDeAnidamiento.push(mensaje.split("\n")[0] ?? "");
  }
  errorDeConsola(...argumentos);
};

beforeAll(() => servidor.listen({ onUnhandledFrame: "error" }));
afterEach(() => {
  const avisos = avisosDeAnidamiento;
  avisosDeAnidamiento = [];
  expect(avisos, "HTML mal anidado").toEqual([]);
});
afterEach(() => {
  cleanup();
  servidor.resetHandlers();
  almacenToken.limpiar();
  window.localStorage.clear();
});
afterAll(() => servidor.close());
