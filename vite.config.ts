/// <reference types="vitest/config" />
import { fileURLToPath, URL } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  // API_DESTINO no lleva el prefijo VITE_: solo lo usa el servidor de desarrollo
  // y nunca llega al código del navegador.
  const entorno = loadEnv(mode, process.cwd(), "");
  const destino = entorno.API_DESTINO || "http://127.0.0.1:8000";

  return {
    plugins: [react()],
    resolve: {
      alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
    },
    server: {
      port: 5173,
      strictPort: true,
      // Mismo origen en desarrollo: el navegador habla con Vite y Vite reenvía /api al
      // backend, así la cookie httpOnly del token de refresco funciona sin CORS.
      proxy: { "/api": { target: destino } },
    },
    preview: { port: 4173, strictPort: true, proxy: { "/api": { target: destino } } },
    build: {
      target: "es2023",
      chunkSizeWarningLimit: 700,
    },
    test: {
      environment: "jsdom",
      setupFiles: ["./src/pruebas/configuracion.ts"],
      testTimeout: 30_000,
      restoreMocks: true,
      unstubGlobals: true,
      css: false,
      coverage: {
        provider: "v8",
        include: ["src/**/*.{ts,tsx}"],
        exclude: [
          "src/**/*.test.{ts,tsx}",
          "src/pruebas/**",
          "src/api/esquema.d.ts",
          "src/main.tsx",
          "src/app/App.tsx",
        ],
        thresholds: { lines: 80, functions: 80, branches: 75, statements: 80 },
      },
    },
  };
});
