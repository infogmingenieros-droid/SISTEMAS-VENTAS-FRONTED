# gm-ventas-frontend

Frontend del **Sistema de Ventas de GM Ingenieros y Consultores S.A.C.** (RUC 20555841095): facturación, detracciones, cobranzas y reportes. Es el cliente web de la API [`gm-ventas-backend`](https://github.com/eleazartamara/gm-ventas-backend) y solo se comunica con ella mediante su contrato REST (OpenAPI).

## Estado (Fase 10)

La Fase 10 se entrega en etapas, cada una en su PR hacia `dev`:

| Etapa | Alcance                                                                                                                                 | Estado    |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| 10a   | Fundaciones: proyecto, identidad visual, sesión con cola de renovación entre pestañas, menú por permisos, tablero de inicio por rol, CI | Fusionada |
| 10b   | Maestros y administración: clientes, proyectos, contratos y adendas, catálogo, cuentas de GM, usuarios, roles y parámetros              | Fusionada |
| 10c   | Facturación: borradores, emisión, comprobantes y notas de crédito (incluida la NC 13)                                                   | Fusionada |
| 10d   | Detracciones: constancias, vencimientos e importación y conciliación del extracto del Banco de la Nación                                | Fusionada |
| 10e   | Cobranzas: depósitos, aplicación a facturas, ajustes con aprobación y conciliación BCP/BBVA                                             | Fusionada |
| 10f   | Reportes (Excel/PDF) y consulta de auditoría                                                                                            | Fusionada |

Con la 10f quedan cubiertos todos los flujos del menú. Cada opción se muestra solo a los roles que tienen su permiso, y los reportes se descargan en Excel o PDF con la sesión del usuario.

### Mejoras

| Mejora | Alcance                                                                                                                                                                                                                                                                                                       | Estado      |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| M1     | Comprobantes según la especificación de la interfaz de facturación: lista por tipo y mes con descripción, IGV y estado de cobranza; ficha con cabecera y detalle; mantenimiento del registro (editar datos internos, corregir con el mismo número, eliminar un registro hecho por error); generador de cuotas | En revisión |

## Tecnología

| Área               | Elección                                                                                             |
| ------------------ | ---------------------------------------------------------------------------------------------------- |
| Base               | React 19, TypeScript 5.9 (estricto), Vite 8                                                          |
| Interfaz           | Mantine 9 (componentes, formularios, fechas, notificaciones y gráficos sobre Recharts), Tabler Icons |
| Datos del servidor | TanStack Query 5 y cliente tipado `openapi-fetch` generado desde el OpenAPI del backend              |
| Navegación         | React Router 8 (rutas de datos, cada vista se carga bajo demanda)                                    |
| Validación         | Zod 4 con el `schemaResolver` de Mantine                                                             |
| Calidad            | Biome 2 (lint y formato), Vitest 5, Testing Library y MSW 3 (backend simulado)                       |

## Arquitectura

```
src/
  api/          cliente tipado, esquema generado (esquema.d.ts) y errores RFC 9457
  app/          proveedores, tema GM, rutas y definición del menú (navegacion.ts)
  sesion/       token en memoria, cola de renovación, bloqueo y canal entre pestañas, guardas
  diseno/       marco de la aplicación (menú lateral colapsable) y componentes comunes
  modulos/      una carpeta por módulo de negocio (autenticacion, inicio, sistema…)
  utilidades/   formatos peruanos (S/, US$, fechas de Lima) y roles
  pruebas/      configuración de Vitest, backend simulado (MSW) y datos de prueba
```

### Contrato con el backend

`src/api/esquema.d.ts` se genera con `npm run api:tipos` desde el OpenAPI del backend y no se edita a mano. Si el backend cambia un endpoint, TypeScript señala cada uso afectado. Los errores llegan como Problem Details (RFC 9457) y se convierten en `ErrorApi`, que conserva el `codigo`, los errores por campo y el `request_id` para soporte.

### Sesión

- El **token de acceso** (vigencia de 15 minutos) vive solo en memoria: nunca en `localStorage` ni en `sessionStorage`.
- El **token de refresco** viaja en la cookie `gm_refresco` (httpOnly, limitada a `/api/v1/auth`), que JavaScript no puede leer. Al recargar la página, la sesión se recupera con ella.
- **Cola de renovación** (`sesion/cola-renovacion.ts`): si varias peticiones encuentran el token vencido, todas esperan una única llamada a `/auth/refrescar`. Entre pestañas, la renovación corre bajo un bloqueo exclusivo (Web Locks API) y el token nuevo se comparte por `BroadcastChannel`. Así dos pestañas nunca canjean la misma cookie: el backend rota la cookie en cada renovación y toma el canje repetido como robo, por lo que cerraría la sesión.
- Si el backend responde 401 `TOKEN_EXPIRADO` (relojes desfasados), la petición se reintenta una vez con el token renovado. Cualquier otro 401 cierra la sesión en todas las pestañas, y la pantalla de ingreso explica el motivo (expirada, revocada o usuario desactivado).
- Si el usuario debe cambiar su contraseña, solo puede ver la pantalla de cambio. El parámetro `siguiente` del ingreso solo admite rutas internas, para evitar redirecciones abiertas.

### Permisos

`app/navegacion.ts` es la única fuente del menú, de las rutas y de sus permisos: una opción que el rol no ve tampoco se abre escribiendo su dirección. El frontend solo decide qué **mostrar**; el backend vuelve a verificar cada permiso en cada petición. Si el backend niega un permiso o exige cambiar la contraseña, el perfil se recarga solo.

### Identidad visual y accesibilidad

- Colores, logo, tipografías (Poppins y Open Sans, servidas desde la propia aplicación) y fotos de proyectos tomados de [gmingenieros.com.pe](https://www.gmingenieros.com.pe/inicio_gm_ingenieros/). Hay tema claro y oscuro (en el oscuro, el fondo es el azul marino de la marca).
- Los colores de los gráficos están validados para daltonismo y contraste en ambos temas. Cada gráfico tiene una vista de tabla equivalente.
- Se respeta «reducir movimiento» (la galería del ingreso queda fija) y el foco del teclado es siempre visible.

## Puesta en marcha

Requisitos: Node 26 (`.nvmrc`) y npm 11, y el backend corriendo en local (`uv run uvicorn main:app --reload`, puerto 8000).

```bash
npm ci            # instala exactamente lo de package-lock.json, sin scripts de instalación
npm run dev       # http://localhost:5173
```

En desarrollo, Vite reenvía `/api` al backend (proxy), así que navegador, frontend y API comparten origen y la cookie de refresco funciona sin CORS. El `CORS_ORIGENES` por defecto del backend ya incluye `http://localhost:5173`. Para apuntar a otro backend, copie `.env.example` a `.env.local` y ajuste `API_DESTINO`.

| Script                                | Uso                                                            |
| ------------------------------------- | -------------------------------------------------------------- |
| `npm run dev`                         | Servidor de desarrollo                                         |
| `npm run build`                       | Tipos + compilación de producción en `dist/`                   |
| `npm run lint` / `npm run format`     | Biome: revisar / corregir                                      |
| `npm run typecheck`                   | TypeScript estricto                                            |
| `npm test` / `npm run test:watch`     | Pruebas (Vitest)                                               |
| `npm run coverage`                    | Pruebas con cobertura (mínimos: 80 % de líneas, 75 % de ramas) |
| `npm run api:tipos [-- <ruta-o-url>]` | Regenera los tipos desde el OpenAPI del backend                |

> En Windows, Vite y Vitest se lanzan con `scripts/ejecutar.mjs`. Si la terminal abre la carpeta como `c:\…` en minúscula (así lo hace VS Code), ambos cargan algunos módulos dos veces: React queda duplicado (pantalla en blanco con «Invalid hook call») y las pruebas fallan. El script normaliza la ruta antes de lanzarlos.

## Cadena de suministro

- `.npmrc`: versiones exactas (`save-exact`), solo paquetes publicados hace **14 días o más** (`min-release-age=14`), sin scripts de instalación de terceros (`ignore-scripts`) y con la versión de Node exigida (`engine-strict`).
- El CI instala con `npm ci` (lockfile con hashes de integridad), audita las dependencias de producción y usa acciones de GitHub fijadas por commit.

## Despliegue (Railway)

La imagen de producción (`Dockerfile`) compila la aplicación con Node y la sirve con [Caddy](https://caddyserver.com/) (`Caddyfile`). `railway.json` indica a Railway que construya con ese Dockerfile y use `GET /` como verificación de salud. El servidor:

- escucha en `$PORT` (Railway termina HTTPS en su borde);
- sirve `dist/` con retorno a `index.html` para las rutas de la SPA (los archivos de `/assets` inexistentes devuelven 404);
- reenvía `/api/*` al backend indicado en `BACKEND_URL`, en el **mismo origen**: la cookie de refresco conserva `SameSite=Lax` y el navegador nunca habla directo con la API;
- añade las cabeceras de seguridad (CSP, HSTS, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`), compresión y caché larga para los archivos con hash (`index.html` sin caché, para tomar cada versión).

### Variables de entorno

| Variable      | Obligatoria | Valor                                         | Notas                                                                                                     |
| ------------- | ----------- | --------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `BACKEND_URL` | Sí          | `http://<servicio-api>.railway.internal:8000` | URL base de la API (sin `/api`). Por la red privada de Railway, sin dominio público. Sin ella no arranca. |
| `PORT`        | —           | La inyecta Railway                            | Puerto de escucha; 8080 por defecto.                                                                      |

No hay variables `VITE_*` en producción: la aplicación llama a `/api/v1` en su propio origen. En el backend, `CORS_ORIGENES` debe incluir el dominio público de este frontend (además de CORS, valida el origen al renovar la sesión), y la API debe tener `PORT=8000` para que `BACKEND_URL` sea estable.

### Prueba local de la imagen

```bash
docker build -t gm-ventas-frontend .
docker run --rm -p 8080:8080 -e BACKEND_URL=http://host.docker.internal:8000 gm-ventas-frontend
# http://localhost:8080 (el backend local debe aceptar ese origen en CORS_ORIGENES)
```

## Convenciones

- Ramas: `main` (producción) ← `dev` (integración) ← `feature/...`, `fix/...`. Todo entra por pull request con el CI en verde.
- Commits: Conventional Commits en español.
- Interfaz, código y documentación en español.
