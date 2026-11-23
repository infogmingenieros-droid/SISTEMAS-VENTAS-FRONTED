/** Ejecuta `tarea` en exclusión mutua y devuelve su resultado. */
export type Bloqueo = <T>(tarea: () => Promise<T>) => Promise<T>;

/**
 * Exclusión mutua ENTRE PESTAÑAS con la Web Locks API: solo una pestaña a la vez canjea la
 * cookie de refresco. El backend rota la cookie en cada renovación y, si recibe una cookie ya
 * canjeada, lo interpreta como robo y cierra la sesión; por eso dos pestañas nunca deben
 * renovar en paralelo.
 */
export function bloqueoEntrePestanas(nombre: string): Bloqueo {
  const respaldo = bloqueoLocal();
  return async <T>(tarea: () => Promise<T>): Promise<T> => {
    const cerrojos = typeof navigator === "undefined" ? undefined : navigator.locks;
    if (cerrojos === undefined) {
      return respaldo(tarea);
    }
    return cerrojos.request(nombre, { mode: "exclusive" }, () => tarea());
  };
}

/** Exclusión mutua dentro de la misma pestaña (navegadores sin Web Locks y pruebas). */
export function bloqueoLocal(): Bloqueo {
  let cola: Promise<unknown> = Promise.resolve();
  return <T>(tarea: () => Promise<T>): Promise<T> => {
    const turno = cola.then(tarea, tarea);
    cola = turno.catch(() => undefined);
    return turno;
  };
}
