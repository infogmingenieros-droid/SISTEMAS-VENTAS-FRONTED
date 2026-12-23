import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from "react";

/** Registro abierto en una vista de detalle: su nombre (para las migas) y a dónde volver. */
export interface RegistroAbierto {
  nombre: string;
  volver: string;
}

const ContextoMigas = createContext<{
  registro: RegistroAbierto | null;
  setRegistro: (registro: RegistroAbierto | null) => void;
}>({ registro: null, setRegistro: () => undefined });

/** Comparte con la barra superior el registro que muestra la vista actual. */
export function ProveedorMigas({ children }: { children: ReactNode }) {
  const [registro, setRegistro] = useState<RegistroAbierto | null>(null);
  const valor = useMemo(() => ({ registro, setRegistro }), [registro]);
  return <ContextoMigas.Provider value={valor}>{children}</ContextoMigas.Provider>;
}

export function useRegistroAbierto(): RegistroAbierto | null {
  return useContext(ContextoMigas).registro;
}

/** Una vista de detalle anuncia su registro mientras está montada. */
export function useAnunciarRegistro(nombre: string, volver: string | undefined) {
  const { setRegistro } = useContext(ContextoMigas);
  useEffect(() => {
    if (volver === undefined) {
      return;
    }
    setRegistro({ nombre, volver });
    return () => setRegistro(null);
  }, [nombre, volver, setRegistro]);
}
