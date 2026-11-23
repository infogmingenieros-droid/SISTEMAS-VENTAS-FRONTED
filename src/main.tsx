import "@fontsource-variable/open-sans";
import "@fontsource/poppins/500.css";
import "@fontsource/poppins/600.css";
import "@fontsource/poppins/700.css";
import "@mantine/core/styles.css";
import "@mantine/dates/styles.css";
import "@mantine/notifications/styles.css";
import "@mantine/charts/styles.css";
import "@/app/estilos.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "@/app/App";

const raiz = document.getElementById("raiz");
if (raiz === null) {
  throw new Error("No se encontró el elemento #raiz en index.html.");
}

createRoot(raiz).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
