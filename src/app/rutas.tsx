import type { ComponentType } from "react";
import { Outlet, type RouteObject } from "react-router";
import { ITEMS_MENU } from "@/app/navegacion";
import { MarcoAplicacion } from "@/diseno/MarcoAplicacion";
import { ErrorDeRuta } from "@/modulos/sistema/ErrorDeRuta";
import { NoEncontrada } from "@/modulos/sistema/NoEncontrada";
import { PantallaCarga } from "@/modulos/sistema/PantallaCarga";
import { RequierePermiso, RutaPrivada } from "@/sesion/guardas";

/** Vista cargada bajo demanda (división de código por pantalla). */
function vista(cargar: () => Promise<ComponentType>): Pick<RouteObject, "lazy"> {
  return { lazy: async () => ({ Component: await cargar() }) };
}

/**
 * Módulo del menú: sus rutas heredan los permisos de la opción en `navegacion.ts`, así una
 * vista de detalle no puede abrirse sin el permiso de su listado.
 */
function modulo(ruta: string, hijas: RouteObject[]): RouteObject {
  const item = ITEMS_MENU.find((i) => i.ruta === ruta);
  if (item === undefined) {
    throw new Error(`La ruta ${ruta} no está en el menú.`);
  }
  return {
    path: ruta.slice(1),
    element: (
      <RequierePermiso permisos={item.permisos}>
        <Outlet />
      </RequierePermiso>
    ),
    children: hijas,
  };
}

const VISTAS_IMPLEMENTADAS: RouteObject[] = [
  modulo("/clientes", [
    {
      index: true,
      ...vista(async () => (await import("@/modulos/clientes/PaginaClientes")).PaginaClientes),
    },
    {
      path: ":idCliente",
      ...vista(async () => (await import("@/modulos/clientes/PaginaCliente")).PaginaCliente),
    },
  ]),
  modulo("/proyectos", [
    {
      index: true,
      ...vista(async () => (await import("@/modulos/proyectos/PaginaProyectos")).PaginaProyectos),
    },
    {
      path: ":idProyecto",
      ...vista(async () => (await import("@/modulos/proyectos/PaginaProyecto")).PaginaProyecto),
    },
  ]),
  modulo("/catalogo", [
    {
      index: true,
      ...vista(async () => (await import("@/modulos/catalogo/PaginaCatalogo")).PaginaCatalogo),
    },
  ]),
  modulo("/borradores", [
    {
      index: true,
      ...vista(
        async () => (await import("@/modulos/facturacion/PaginaBorradores")).PaginaBorradores,
      ),
    },
    {
      path: "nuevo",
      ...vista(async () => (await import("@/modulos/facturacion/PaginaBorrador")).PaginaBorrador),
    },
    {
      path: ":idBorrador",
      ...vista(async () => (await import("@/modulos/facturacion/PaginaBorrador")).PaginaBorrador),
    },
  ]),
  modulo("/comprobantes", [
    {
      index: true,
      ...vista(
        async () => (await import("@/modulos/facturacion/PaginaComprobantes")).PaginaComprobantes,
      ),
    },
    {
      path: ":idComprobante",
      ...vista(
        async () => (await import("@/modulos/facturacion/PaginaComprobante")).PaginaComprobante,
      ),
    },
  ]),
  modulo("/detracciones", [
    {
      index: true,
      ...vista(
        async () => (await import("@/modulos/detracciones/PaginaDetracciones")).PaginaDetracciones,
      ),
    },
  ]),
  modulo("/detracciones/extracto", [
    {
      index: true,
      ...vista(async () => (await import("@/modulos/detracciones/PaginaExtracto")).PaginaExtracto),
    },
  ]),
  modulo("/cobranzas/facturas", [
    {
      index: true,
      ...vista(
        async () => (await import("@/modulos/cobranzas/PaginaFacturasCobro")).PaginaFacturasCobro,
      ),
    },
    {
      path: ":idComprobante",
      ...vista(
        async () => (await import("@/modulos/cobranzas/PaginaFacturaCobro")).PaginaFacturaCobro,
      ),
    },
  ]),
  modulo("/cobranzas/depositos", [
    {
      index: true,
      ...vista(async () => (await import("@/modulos/cobranzas/PaginaDepositos")).PaginaDepositos),
    },
    {
      path: ":idDeposito",
      ...vista(async () => (await import("@/modulos/cobranzas/PaginaDeposito")).PaginaDeposito),
    },
  ]),
  modulo("/cobranzas/ajustes", [
    {
      index: true,
      ...vista(async () => (await import("@/modulos/cobranzas/PaginaAjustes")).PaginaAjustes),
    },
  ]),
  modulo("/cobranzas/conciliacion", [
    {
      index: true,
      ...vista(
        async () => (await import("@/modulos/cobranzas/PaginaConciliacion")).PaginaConciliacion,
      ),
    },
  ]),
  modulo("/reportes/cuentas-por-cobrar", [
    {
      index: true,
      ...vista(
        async () =>
          (await import("@/modulos/reportes/PaginaCuentasPorCobrar")).PaginaCuentasPorCobrar,
      ),
    },
  ]),
  modulo("/reportes/estado-de-cuenta", [
    {
      index: true,
      ...vista(
        async () => (await import("@/modulos/reportes/PaginaEstadoCuenta")).PaginaEstadoCuenta,
      ),
    },
  ]),
  modulo("/reportes/experiencia", [
    {
      index: true,
      ...vista(
        async () => (await import("@/modulos/reportes/PaginaExperiencia")).PaginaExperiencia,
      ),
    },
  ]),
  modulo("/reportes/resumen-gerencial", [
    {
      index: true,
      ...vista(
        async () =>
          (await import("@/modulos/reportes/PaginaResumenGerencial")).PaginaResumenGerencial,
      ),
    },
  ]),
  modulo("/auditoria", [
    {
      index: true,
      ...vista(async () => (await import("@/modulos/auditoria/PaginaAuditoria")).PaginaAuditoria),
    },
  ]),
  modulo("/cuentas", [
    {
      index: true,
      ...vista(async () => (await import("@/modulos/cuentas/PaginaCuentas")).PaginaCuentas),
    },
  ]),
  modulo("/administracion/usuarios", [
    {
      index: true,
      ...vista(
        async () => (await import("@/modulos/administracion/PaginaUsuarios")).PaginaUsuarios,
      ),
    },
    {
      path: ":idUsuario",
      ...vista(async () => (await import("@/modulos/administracion/PaginaUsuario")).PaginaUsuario),
    },
  ]),
  modulo("/administracion/parametros", [
    {
      index: true,
      ...vista(
        async () => (await import("@/modulos/administracion/PaginaParametros")).PaginaParametros,
      ),
    },
  ]),
];

/**
 * Rutas de la aplicación. HydrateFallback es la pantalla de la primera carga, mientras llega el
 * código de la vista pedida (sin ella, React Router deja la página en blanco).
 */
export const rutas: RouteObject[] = [
  {
    path: "/ingresar",
    HydrateFallback: PantallaCarga,
    ErrorBoundary: ErrorDeRuta,
    ...vista(async () => (await import("@/modulos/autenticacion/PaginaIngreso")).PaginaIngreso),
  },
  {
    path: "/cambiar-clave",
    HydrateFallback: PantallaCarga,
    ErrorBoundary: ErrorDeRuta,
    element: (
      <RutaPrivada exigirClaveVigente={false}>
        <Outlet />
      </RutaPrivada>
    ),
    children: [
      {
        index: true,
        ...vista(
          async () => (await import("@/modulos/autenticacion/PaginaCambioClave")).PaginaCambioClave,
        ),
      },
    ],
  },
  {
    path: "/",
    HydrateFallback: PantallaCarga,
    element: (
      <RutaPrivada>
        <MarcoAplicacion>
          <Outlet />
        </MarcoAplicacion>
      </RutaPrivada>
    ),
    children: [
      {
        ErrorBoundary: ErrorDeRuta,
        children: [
          {
            index: true,
            ...vista(async () => (await import("@/modulos/inicio/PaginaInicio")).PaginaInicio),
          },
          ...VISTAS_IMPLEMENTADAS,
          { path: "*", element: <NoEncontrada /> },
        ],
      },
    ],
  },
];
