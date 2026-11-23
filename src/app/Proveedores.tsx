import { MantineProvider } from "@mantine/core";
import { DatesProvider } from "@mantine/dates";
import { ModalsProvider } from "@mantine/modals";
import { Notifications } from "@mantine/notifications";
import { type QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import "dayjs/locale/es";
import { tema, variablesCss } from "@/app/tema";
import { ProveedorSesion } from "@/sesion/ProveedorSesion";

/** Proveedores comunes a la aplicación y a las pruebas. */
export function Proveedores({
  clienteConsultas,
  children,
  entorno = "default",
}: {
  clienteConsultas: QueryClient;
  children: ReactNode;
  /** «test» desactiva transiciones y portales de Mantine en las pruebas. */
  entorno?: "default" | "test";
}) {
  return (
    <MantineProvider
      theme={tema}
      cssVariablesResolver={variablesCss}
      defaultColorScheme="auto"
      env={entorno}
    >
      <DatesProvider settings={{ locale: "es", firstDayOfWeek: 1 }}>
        <Notifications position="top-right" />
        <QueryClientProvider client={clienteConsultas}>
          <ProveedorSesion>
            <ModalsProvider>{children}</ModalsProvider>
          </ProveedorSesion>
        </QueryClientProvider>
      </DatesProvider>
    </MantineProvider>
  );
}
