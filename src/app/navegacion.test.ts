import { describe, expect, it } from "vitest";
import { ITEMS_MENU, itemDeRuta, MENU, menuPara } from "@/app/navegacion";
import { PERMISOS_POR_ROL } from "@/pruebas/datos";
import { crearPermisos } from "@/sesion/permisos";

const etiquetas = (rol: string) =>
  menuPara(crearPermisos(PERMISOS_POR_ROL[rol] ?? [])).flatMap((s) =>
    s.items.map((i) => i.etiqueta),
  );

describe("Menú por rol", () => {
  it("el Administrador ve todas las opciones", () => {
    expect(etiquetas("ADMINISTRADOR")).toHaveLength(ITEMS_MENU.length);
  });

  it("Gerencia ve los reportes gerenciales y la auditoría, no la administración", () => {
    const visibles = etiquetas("GERENCIA");
    expect(visibles).toEqual(
      expect.arrayContaining(["Experiencia acreditada", "Resumen gerencial", "Auditoría"]),
    );
    expect(visibles).not.toContain("Usuarios y roles");
    expect(visibles).not.toContain("Parámetros");
  });

  it("Ventas no ve detracciones ni reportes gerenciales", () => {
    const visibles = etiquetas("VENTAS");
    expect(visibles).toEqual(expect.arrayContaining(["Clientes", "Emisión", "Cuentas por cobrar"]));
    expect(visibles).not.toContain("Detracciones");
    expect(visibles).not.toContain("Experiencia acreditada");
  });

  it("no deja secciones vacías", () => {
    const secciones = menuPara(crearPermisos(PERMISOS_POR_ROL.PRACTICANTE ?? []));
    expect(secciones.map((s) => s.titulo)).toEqual([null, "Organización"]);
  });

  it("las rutas del menú son únicas", () => {
    const rutas = MENU.flatMap((s) => s.items.map((i) => i.ruta));
    expect(new Set(rutas).size).toBe(rutas.length);
  });
});

describe("itemDeRuta", () => {
  it.each([
    ["/", "Inicio"],
    ["/detracciones", "Detracciones"],
    ["/detracciones/extracto", "Extracto del BN"],
    ["/detracciones/123", "Detracciones"],
    ["/clientes/45/direcciones", "Clientes"],
  ])("%s → %s", (ruta, etiqueta) => {
    expect(itemDeRuta(ruta)?.etiqueta).toBe(etiqueta);
  });

  it("no confunde prefijos parciales", () => {
    expect(itemDeRuta("/clientesx")).toBeUndefined();
  });
});
