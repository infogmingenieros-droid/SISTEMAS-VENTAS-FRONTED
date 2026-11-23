import { Outlet, type RouteObject } from "react-router";
import { ITEMS_MENU } from "@/app/navegacion";
import { MarcoAplicacion } from "@/diseno/MarcoAplicacion";
import { EnPreparacion } from "@/modulos/sistema/EnPreparacion";
import { ErrorDeRuta } from "@/modulos/sistema/ErrorDeRuta";
import { NoEncontrada } from "@/modulos/sistema/NoEncontrada";
import { RequierePermiso, RutaPrivada } from "@/sesion/guardas";

/**
 * Rutas de la aplicación. Cada vista se carga bajo demanda (división de código) y las
 * opciones del menú heredan sus permisos de `navegacion.ts`.
 */
export const rutas: RouteObject[] = [
  {
    path: "/ingresar",
    ErrorBoundary: ErrorDeRuta,
    lazy: async () => ({
      Component: (await import("@/modulos/autenticacion/PaginaIngreso")).PaginaIngreso,
    }),
  },
  {
    path: "/cambiar-clave",
    ErrorBoundary: ErrorDeRuta,
    element: (
      <RutaPrivada exigirClaveVigente={false}>
        <Outlet />
      </RutaPrivada>
    ),
    children: [
      {
        index: true,
        lazy: async () => ({
          Component: (await import("@/modulos/autenticacion/PaginaCambioClave")).PaginaCambioClave,
        }),
      },
    ],
  },
  {
    path: "/",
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
            lazy: async () => ({
              Component: (await import("@/modulos/inicio/PaginaInicio")).PaginaInicio,
            }),
          },
          ...ITEMS_MENU.filter((item) => item.entrega !== undefined).map((item) => ({
            path: item.ruta.slice(1),
            element: (
              <RequierePermiso permisos={item.permisos}>
                <EnPreparacion item={item} />
              </RequierePermiso>
            ),
          })),
          { path: "*", element: <NoEncontrada /> },
        ],
      },
    ],
  },
];
