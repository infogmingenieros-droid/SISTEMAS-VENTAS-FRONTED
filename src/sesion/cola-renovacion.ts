import type { AlmacenToken } from "@/sesion/almacen-token";
import type { Bloqueo } from "@/sesion/bloqueo";

export interface TokenRenovado {
  access_token: string;
  expires_in: number;
}

export interface DependenciasCola {
  almacen: AlmacenToken;
  /** Exclusión mutua entre pestañas (Web Locks). */
  bloqueo: Bloqueo;
  /** Canjea la cookie de refresco en el backend; lanza `ErrorApi` si falla. */
  solicitarRenovacion: () => Promise<TokenRenovado>;
  /** Comparte el token nuevo con las demás pestañas. */
  difundir: (valor: string, expiraEn: number) => void;
}

/**
 * Cola de renovación del token de acceso (vigencia de 15 minutos en el backend).
 *
 * - Dentro de una pestaña: todas las peticiones que encuentran el token vencido esperan la
 *   MISMA renovación (una sola llamada a /auth/refrescar, sin importar cuántas sean).
 * - Entre pestañas: la renovación corre bajo un bloqueo exclusivo; si al obtenerlo otra
 *   pestaña ya renovó y difundió su token, se usa ese token sin volver a canjear la cookie.
 *
 * Así se evita que dos canjes simultáneos de la misma cookie se interpreten como robo y
 * cierren la sesión.
 */
export class ColaDeRenovacion {
  readonly #d: DependenciasCola;
  #enCurso: Promise<string> | null = null;

  constructor(dependencias: DependenciasCola) {
    this.#d = dependencias;
  }

  /** Un token vigente: el actual o, si venció o está por vencer, uno renovado. */
  obtener(): Promise<string> {
    const vigente = this.#d.almacen.vigente();
    return vigente === null ? this.renovar() : Promise.resolve(vigente);
  }

  /**
   * Renueva el token. `rechazado` es el token que el backend acaba de rechazar por vencido:
   * nunca se devuelve aunque el reloj local todavía lo considere vigente.
   */
  renovar(rechazado?: string): Promise<string> {
    if (this.#enCurso === null) {
      this.#enCurso = this.#renovarConBloqueo(rechazado).finally(() => {
        this.#enCurso = null;
      });
    }
    return this.#enCurso;
  }

  async #renovarConBloqueo(rechazado: string | undefined): Promise<string> {
    const { almacen, bloqueo, solicitarRenovacion, difundir } = this.#d;
    const versionAlPedir = almacen.version;
    return bloqueo(async () => {
      if (almacen.version !== versionAlPedir) {
        // Mientras esperábamos el bloqueo, otra pestaña renovó y nos envió su token.
        const difundido = almacen.vigente();
        if (difundido !== null && difundido !== rechazado) {
          return difundido;
        }
      }
      const emitido = await solicitarRenovacion();
      const expiraEn = almacen.fijarEmitido(emitido.access_token, emitido.expires_in);
      difundir(emitido.access_token, expiraEn);
      return emitido.access_token;
    });
  }
}
