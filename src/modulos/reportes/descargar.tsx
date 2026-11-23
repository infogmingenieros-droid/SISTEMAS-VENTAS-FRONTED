import { Button, Group } from "@mantine/core";
import { IconFileSpreadsheet, IconFileTypePdf } from "@tabler/icons-react";
import { useState } from "react";
import { ORIGEN_API } from "@/api/configuracion";
import { ErrorApi, leerJson } from "@/api/errores";
import { notificarError } from "@/diseno/notificaciones";
import { fetchConSesion } from "@/sesion/instancia";

export type FormatoDescarga = "xlsx" | "pdf";
type Parametros = Record<string, string | number | boolean | null | undefined>;

/** Nombre del archivo según la cabecera Content-Disposition del backend. */
export function nombreDeArchivo(cabecera: string | null, predeterminado: string): string {
  const coincidencia = cabecera ? /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(cabecera) : null;
  return coincidencia?.[1] ? decodeURIComponent(coincidencia[1]) : predeterminado;
}

/**
 * Descarga un reporte en Excel o PDF con la sesión del usuario (token y su renovación) y lo
 * entrega al navegador como archivo. Los errores llegan como Problem Details.
 */
export async function descargarReporte(
  ruta: string,
  parametros: Parametros,
  formato: FormatoDescarga,
  nombre: string,
): Promise<void> {
  const consulta = new URLSearchParams({ formato });
  for (const [clave, valor] of Object.entries(parametros)) {
    if (valor !== null && valor !== undefined && valor !== "") {
      consulta.set(clave, String(valor));
    }
  }
  let respuesta: Response;
  try {
    respuesta = await fetchConSesion(new Request(`${ORIGEN_API}${ruta}?${consulta.toString()}`));
  } catch (error) {
    throw error instanceof ErrorApi ? error : ErrorApi.deRed(error);
  }
  if (!respuesta.ok) {
    throw ErrorApi.desdeRespuesta(respuesta, await leerJson(respuesta));
  }
  const archivo = await respuesta.blob();
  const enlace = document.createElement("a");
  enlace.href = URL.createObjectURL(archivo);
  enlace.download = nombreDeArchivo(
    respuesta.headers.get("Content-Disposition"),
    `${nombre}.${formato}`,
  );
  document.body.append(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(enlace.href), 10_000);
}

/** Botones «Excel» y «PDF» de un reporte con los filtros actuales. */
export function BotonesDescarga({
  ruta,
  parametros,
  nombre,
  deshabilitado = false,
}: {
  ruta: string;
  parametros: Parametros;
  nombre: string;
  deshabilitado?: boolean;
}) {
  const [descargando, setDescargando] = useState<FormatoDescarga | null>(null);
  const descargar = async (formato: FormatoDescarga) => {
    setDescargando(formato);
    try {
      await descargarReporte(ruta, parametros, formato, nombre);
    } catch (error) {
      notificarError(error, "No se pudo generar el reporte");
    } finally {
      setDescargando(null);
    }
  };
  return (
    <Group gap="xs">
      <Button
        variant="default"
        leftSection={<IconFileSpreadsheet size={18} />}
        loading={descargando === "xlsx"}
        disabled={deshabilitado}
        onClick={() => void descargar("xlsx")}
      >
        Excel
      </Button>
      <Button
        variant="default"
        leftSection={<IconFileTypePdf size={18} />}
        loading={descargando === "pdf"}
        disabled={deshabilitado}
        onClick={() => void descargar("pdf")}
      >
        PDF
      </Button>
    </Group>
  );
}
