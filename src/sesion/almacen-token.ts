/** Margen para renovar antes del vencimiento real (latencia de red y relojes). */
export const MARGEN_RENOVACION_MS = 30_000;

/**
 * Token de acceso EN MEMORIA. Nunca se guarda en localStorage ni en sessionStorage: así no
 * queda en un almacenamiento persistente que un script inyectado pueda leer, y al recargar
 * la página la sesión se recupera con la cookie httpOnly de refresco.
 */
export class AlmacenToken {
  #valor: string | null = null;
  #expiraEn = 0;
  #version = 0;
  readonly #reloj: () => number;

  constructor(reloj: () => number = Date.now) {
    this.#reloj = reloj;
  }

  /** Cambia cada vez que el token se fija o se limpia (en esta pestaña o desde otra). */
  get version(): number {
    return this.#version;
  }

  /** El token si aún le quedan más de `margenMs` de vigencia; si no, null. */
  vigente(margenMs: number = MARGEN_RENOVACION_MS): string | null {
    if (this.#valor === null || this.#reloj() + margenMs >= this.#expiraEn) {
      return null;
    }
    return this.#valor;
  }

  fijar(valor: string, expiraEn: number): void {
    this.#valor = valor;
    this.#expiraEn = expiraEn;
    this.#version += 1;
  }

  /** Fija un token del backend: `expires_in` llega en segundos, relativo al reloj local. */
  fijarEmitido(valor: string, expiraEnSegundos: number): number {
    const expiraEn = this.#reloj() + expiraEnSegundos * 1000;
    this.fijar(valor, expiraEn);
    return expiraEn;
  }

  limpiar(): void {
    this.#valor = null;
    this.#expiraEn = 0;
    this.#version += 1;
  }
}
