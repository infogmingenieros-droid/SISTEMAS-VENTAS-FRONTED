import type { ItemMenu } from "@/app/navegacion";
import { Pagina } from "@/diseno/Pagina";
import { Aviso } from "@/modulos/sistema/Aviso";

/** Opción del menú cuya vista llega en una entrega posterior de la Fase 10. */
export function EnPreparacion({ item }: { item: ItemMenu }) {
  return (
    <Pagina titulo={item.etiqueta} descripcion={item.descripcion}>
      <Aviso icono={item.icono} titulo="Vista en preparación">
        Esta vista se entrega en la etapa {item.entrega} de la Fase 10. El backend ya ofrece la
        funcionalidad completa; aquí tendrá su pantalla.
      </Aviso>
    </Pagina>
  );
}
