import { IconLock } from "@tabler/icons-react";
import { Aviso } from "@/modulos/sistema/Aviso";

export function SinPermiso() {
  return (
    <Aviso icono={IconLock} color="orange" titulo="No tiene acceso a esta opción">
      Su rol no incluye el permiso necesario. Si lo necesita para su trabajo, solicítelo al
      administrador del sistema.
    </Aviso>
  );
}
