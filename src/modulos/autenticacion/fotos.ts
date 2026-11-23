import carreteraAndina from "@/assets/fotos/carretera-andina.webp";
import equipoEnCampo from "@/assets/fotos/equipo-en-campo.webp";
import monitoreoAmbiental from "@/assets/fotos/monitoreo-ambiental.webp";
import puentePiura from "@/assets/fotos/puente-piura.webp";

/** Fotos de proyectos reales de GM (tomadas de www.gmingenieros.com.pe). */
export const FOTOS_GM = [
  { src: equipoEnCampo, descripcion: "Equipo de GM en una supervisión de túnel" },
  { src: carreteraAndina, descripcion: "Carretera afirmada en los Andes" },
  { src: puentePiura, descripcion: "Obra vial y puente en Piura" },
  { src: monitoreoAmbiental, descripcion: "Monitoreo ambiental en campo" },
] as const;
