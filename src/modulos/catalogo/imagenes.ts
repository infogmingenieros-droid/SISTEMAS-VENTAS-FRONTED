import ambiental from "@/assets/lineas/ambiental.webp";
import capacitacion from "@/assets/lineas/capacitacion.webp";
import general from "@/assets/lineas/general.webp";
import pac from "@/assets/lineas/pac.webp";
import predial from "@/assets/lineas/predial.webp";
import social from "@/assets/lineas/social.webp";
import sst from "@/assets/lineas/sst.webp";
import supervision from "@/assets/lineas/supervision.webp";
import vial from "@/assets/lineas/vial.webp";

/** Foto de cada línea de servicio (de los proyectos publicados en gmingenieros.com.pe). */
const IMAGENES: Record<string, string> = {
  PAC: pac,
  SST: sst,
  AMBIENTAL: ambiental,
  SOCIAL: social,
  PREDIAL: predial,
  VIAL: vial,
  SUPERVISION: supervision,
  CAPACITACION: capacitacion,
};

export function imagenDeLinea(codigo: string): string {
  return IMAGENES[codigo] ?? general;
}
