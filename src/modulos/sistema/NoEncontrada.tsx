import { IconMapSearch } from "@tabler/icons-react";
import { Aviso } from "@/modulos/sistema/Aviso";

export function NoEncontrada() {
  return (
    <Aviso icono={IconMapSearch} color="gray" titulo="Página no encontrada">
      La dirección no corresponde a ninguna opción del sistema. Revise el enlace o vuelva al inicio.
    </Aviso>
  );
}
