import "@testing-library/jest-dom/vitest";
import { cleanup, configure } from "@testing-library/react";
import { afterAll, afterEach, beforeAll } from "vitest";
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

beforeAll(() => servidor.listen({ onUnhandledFrame: "error" }));
afterEach(() => {
  cleanup();
  servidor.resetHandlers();
  almacenToken.limpiar();
  window.localStorage.clear();
});
afterAll(() => servidor.close());
