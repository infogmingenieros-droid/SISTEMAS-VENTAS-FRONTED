import type { ReactNode } from "react";
import clases from "@/diseno/Dialogo.module.css";

/**
 * Pie fijo de un formulario en un diálogo: botones alineados a la derecha (y, si se indica, una
 * acción secundaria a la izquierda), visibles aunque el formulario sea largo.
 */
export function PieDialogo({ children, inicio }: { children: ReactNode; inicio?: ReactNode }) {
  return (
    <div className={clases.pie}>
      {inicio && <div className={clases.inicio}>{inicio}</div>}
      {children}
    </div>
  );
}
