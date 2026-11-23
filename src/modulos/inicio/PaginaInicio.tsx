import { Stack } from "@mantine/core";
import { useDocumentTitle } from "@mantine/hooks";
import { useState } from "react";
import { AccesosRapidos } from "@/modulos/inicio/AccesosRapidos";
import { BannerBienvenida } from "@/modulos/inicio/BannerBienvenida";
import { SeccionCartera, SeccionDetracciones, SeccionGerencial } from "@/modulos/inicio/Secciones";
import { usePermisos } from "@/sesion/permisos";
import { hoyEnLima } from "@/utilidades/formato";

/**
 * Tablero de inicio adaptado al rol: Gerencia y Administración ven el resumen gerencial;
 * Ventas y Contabilidad, la cartera; Contabilidad, además, las alertas de detracciones; y
 * todos, los accesos a las tareas que su rol permite.
 */
export function PaginaInicio() {
  useDocumentTitle("Inicio · GM Ventas");
  const { tiene } = usePermisos();
  const anioActual = Number(hoyEnLima().slice(0, 4));
  const [anio, setAnio] = useState(anioActual);
  const esGerencial = tiene("reportes:gerenciales");

  return (
    <Stack gap="xl">
      <BannerBienvenida />
      {esGerencial && (
        <SeccionGerencial anio={anio} anioActual={anioActual} alCambiarAnio={setAnio} />
      )}
      {!esGerencial && tiene("reportes:leer") && <SeccionCartera />}
      {!esGerencial && tiene("detracciones:leer") && <SeccionDetracciones />}
      <AccesosRapidos />
    </Stack>
  );
}
