import {
  IconAdjustmentsDollar,
  IconArrowsExchange,
  IconBriefcase,
  IconBuildingBank,
  IconBuildingSkyscraper,
  IconCash,
  IconCategory,
  IconCertificate,
  IconChartBar,
  IconCoins,
  IconFileImport,
  IconFileInvoice,
  IconFilePencil,
  IconFileSpreadsheet,
  IconHistory,
  IconLayoutDashboard,
  IconReceiptTax,
  IconReportMoney,
  IconSettings,
  IconUsers,
  type TablerIcon,
} from "@tabler/icons-react";
import type { Permiso, Permisos } from "@/sesion/permisos";

/** Entregas de la Fase 10 que aún no implementan la vista (se muestra «en preparación»). */
export type EntregaPendiente = "10b" | "10c" | "10d" | "10e" | "10f";

export interface ItemMenu {
  etiqueta: string;
  ruta: string;
  icono: TablerIcon;
  /** Basta con tener UNO de estos permisos. Vacío: cualquier usuario autenticado. */
  permisos: readonly Permiso[];
  descripcion: string;
  entrega?: EntregaPendiente;
}

export interface SeccionMenu {
  titulo: string | null;
  items: readonly ItemMenu[];
}

/**
 * Única fuente del menú lateral, de las rutas y de sus permisos: una opción que el usuario
 * no puede ver tampoco se puede abrir escribiendo su dirección.
 */
export const MENU: readonly SeccionMenu[] = [
  {
    titulo: null,
    items: [
      {
        etiqueta: "Inicio",
        ruta: "/",
        icono: IconLayoutDashboard,
        permisos: [],
        descripcion: "Tablero con los indicadores que corresponden a su rol.",
      },
    ],
  },
  {
    titulo: "Maestros",
    items: [
      {
        etiqueta: "Clientes",
        ruta: "/clientes",
        icono: IconBuildingSkyscraper,
        permisos: ["clientes:leer"],
        descripcion: "Contratantes, su RUC y direcciones fiscales.",
        entrega: "10b",
      },
      {
        etiqueta: "Proyectos y contratos",
        ruta: "/proyectos",
        icono: IconBriefcase,
        permisos: ["proyectos:leer"],
        descripcion: "Proyectos, contratos, adendas y sus documentos.",
        entrega: "10b",
      },
      {
        etiqueta: "Catálogo de servicios",
        ruta: "/catalogo",
        icono: IconCategory,
        permisos: [],
        descripcion: "Líneas de servicio y tipos de entregable.",
        entrega: "10b",
      },
      {
        etiqueta: "Cuentas de GM",
        ruta: "/cuentas",
        icono: IconBuildingBank,
        permisos: ["cobranzas:leer"],
        descripcion: "Cuentas bancarias de la empresa (BCP, BBVA y Banco de la Nación).",
        entrega: "10b",
      },
    ],
  },
  {
    titulo: "Facturación",
    items: [
      {
        etiqueta: "Borradores",
        ruta: "/borradores",
        icono: IconFilePencil,
        permisos: ["comprobantes:leer"],
        descripcion: "Preparación y emisión de facturas y notas de crédito.",
        entrega: "10c",
      },
      {
        etiqueta: "Comprobantes",
        ruta: "/comprobantes",
        icono: IconFileInvoice,
        permisos: ["comprobantes:leer"],
        descripcion: "Facturas y notas de crédito emitidas y su seguimiento.",
        entrega: "10c",
      },
    ],
  },
  {
    titulo: "Detracciones",
    items: [
      {
        etiqueta: "Detracciones",
        ruta: "/detracciones",
        icono: IconReceiptTax,
        permisos: ["detracciones:leer"],
        descripcion: "Constancias, vencimientos y autodetracciones.",
        entrega: "10d",
      },
      {
        etiqueta: "Extracto del BN",
        ruta: "/detracciones/extracto",
        icono: IconFileImport,
        permisos: ["detracciones:leer"],
        descripcion: "Importación y conciliación del extracto del Banco de la Nación.",
        entrega: "10d",
      },
    ],
  },
  {
    titulo: "Cobranzas",
    items: [
      {
        etiqueta: "Facturas por cobrar",
        ruta: "/cobranzas/facturas",
        icono: IconCash,
        permisos: ["cobranzas:leer"],
        descripcion: "Saldo único de cada factura y su estado de cobranza.",
        entrega: "10e",
      },
      {
        etiqueta: "Depósitos",
        ruta: "/cobranzas/depositos",
        icono: IconCoins,
        permisos: ["cobranzas:leer"],
        descripcion: "Depósitos bancarios y su aplicación a facturas.",
        entrega: "10e",
      },
      {
        etiqueta: "Ajustes de saldo",
        ruta: "/cobranzas/ajustes",
        icono: IconAdjustmentsDollar,
        permisos: ["cobranzas:leer"],
        descripcion: "Redondeos y diferencias con aprobación de Contabilidad o Gerencia.",
        entrega: "10e",
      },
      {
        etiqueta: "Conciliación bancaria",
        ruta: "/cobranzas/conciliacion",
        icono: IconArrowsExchange,
        permisos: ["cobranzas:leer"],
        descripcion: "Estados de cuenta del BCP y del BBVA frente a los depósitos.",
        entrega: "10e",
      },
    ],
  },
  {
    titulo: "Reportes",
    items: [
      {
        etiqueta: "Cuentas por cobrar",
        ruta: "/reportes/cuentas-por-cobrar",
        icono: IconReportMoney,
        permisos: ["reportes:leer"],
        descripcion: "Cartera con antigüedad de deuda a una fecha de corte.",
        entrega: "10f",
      },
      {
        etiqueta: "Estado de cuenta",
        ruta: "/reportes/estado-de-cuenta",
        icono: IconFileSpreadsheet,
        permisos: ["reportes:leer"],
        descripcion: "Cargos y abonos de un cliente en un periodo.",
        entrega: "10f",
      },
      {
        etiqueta: "Experiencia",
        ruta: "/reportes/experiencia",
        icono: IconCertificate,
        permisos: ["reportes:gerenciales"],
        descripcion: "Anexo de experiencia para licitaciones (Ley 32069).",
        entrega: "10f",
      },
      {
        etiqueta: "Resumen gerencial",
        ruta: "/reportes/resumen-gerencial",
        icono: IconChartBar,
        permisos: ["reportes:gerenciales"],
        descripcion: "Facturación, cobranza y cartera del año.",
        entrega: "10f",
      },
    ],
  },
  {
    titulo: "Control",
    items: [
      {
        etiqueta: "Auditoría",
        ruta: "/auditoria",
        icono: IconHistory,
        permisos: ["auditoria:leer"],
        descripcion: "Quién hizo qué y cuándo, con los valores antes y después.",
        entrega: "10f",
      },
      {
        etiqueta: "Usuarios y roles",
        ruta: "/administracion/usuarios",
        icono: IconUsers,
        permisos: ["usuarios:gestionar"],
        descripcion: "Usuarios, roles, permisos y bloqueos.",
        entrega: "10b",
      },
      {
        etiqueta: "Parámetros",
        ruta: "/administracion/parametros",
        icono: IconSettings,
        permisos: ["parametros:gestionar"],
        descripcion: "Tolerancias, tasas por vigencia, series y feriados.",
        entrega: "10b",
      },
    ],
  },
];

export const ITEMS_MENU: readonly ItemMenu[] = MENU.flatMap((seccion) => seccion.items);

/** Las secciones con las opciones que el usuario puede ver (sin secciones vacías). */
export function menuPara(permisos: Permisos): SeccionMenu[] {
  return MENU.map((seccion) => ({
    titulo: seccion.titulo,
    items: seccion.items.filter((item) => permisos.tieneAlguno(item.permisos)),
  })).filter((seccion) => seccion.items.length > 0);
}

/** La opción del menú que corresponde a una ruta (la más específica). */
export function itemDeRuta(ruta: string): ItemMenu | undefined {
  return [...ITEMS_MENU]
    .sort((a, b) => b.ruta.length - a.ruta.length)
    .find((item) =>
      item.ruta === "/" ? ruta === "/" : ruta === item.ruta || ruta.startsWith(`${item.ruta}/`),
    );
}
