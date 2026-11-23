import { useState } from "react";
import { Pagina } from "@/diseno/Pagina";
import { SeccionGerencial } from "@/modulos/inicio/Secciones";
import { BotonesDescarga } from "@/modulos/reportes/descargar";
import { hoyEnLima } from "@/utilidades/formato";

/** El resumen gerencial del tablero, con su descarga en Excel o PDF. */
export function PaginaResumenGerencial() {
  const anioActual = Number(hoyEnLima().slice(0, 4));
  const [anio, setAnio] = useState(anioActual);
  return (
    <Pagina
      titulo="Resumen gerencial"
      descripcion="Facturación, cobranza, cartera y detracciones del año, por mes, especialidad y banco."
      acciones={
        <BotonesDescarga
          ruta="/api/v1/reportes/resumen-gerencial"
          parametros={{ anio }}
          nombre={`resumen-gerencial-${anio}`}
        />
      }
    >
      <SeccionGerencial anio={anio} anioActual={anioActual} alCambiarAnio={setAnio} />
    </Pagina>
  );
}
