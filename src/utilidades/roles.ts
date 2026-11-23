/** Nombres para mostrar de los roles del sistema (los códigos vienen del backend). */
const NOMBRES_ROL: Record<string, string> = {
  ADMINISTRADOR: "Administrador",
  GERENCIA: "Gerencia",
  VENTAS: "Ventas",
  CONTABILIDAD: "Contabilidad",
  PRACTICANTE: "Practicante",
};

export function nombreDeRol(codigo: string): string {
  const conocido = NOMBRES_ROL[codigo];
  if (conocido) {
    return conocido;
  }
  const texto = codigo.replaceAll("_", " ").toLowerCase();
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/** Iniciales para el avatar: primera letra de las dos primeras palabras del nombre. */
export function iniciales(nombreCompleto: string): string {
  const palabras = nombreCompleto.trim().split(/\s+/).filter(Boolean);
  return palabras
    .slice(0, 2)
    .map((palabra) => palabra.charAt(0).toUpperCase())
    .join("");
}
