# syntax=docker/dockerfile:1
# Imagen de producción del frontend (Railway u otra plataforma de contenedores).
#
#   docker build -t gm-ventas-frontend .
#   docker run --rm -p 8080:8080 -e BACKEND_URL=http://host.docker.internal:8000 gm-ventas-frontend
#
# 1) Compila la aplicación con Node (dependencias exactas de package-lock.json).
# 2) La sirve con Caddy: archivos estáticos, retorno a index.html para las rutas de la
#    SPA y /api reenviado al backend (BACKEND_URL) en el mismo origen.
# Las imágenes base van fijadas por versión y digest: al actualizarlas, cambie ambos.

# ---------------------------------------------------------------- compilación
FROM node:26-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33 AS compilacion

WORKDIR /app
COPY package.json package-lock.json .npmrc ./
RUN npm ci

COPY . .
RUN npm run build

# ---------------------------------------------------------------- servidor
FROM caddy:2-alpine@sha256:003a97808e781aa9f7e75cc2f43d34d461099031faf5e20faefb9f61126836f0

# Usuario sin privilegios; Caddy solo escribe su estado en /data y /config.
RUN adduser -D -H -u 10001 web && chown -R web:web /data /config

COPY --chown=root:root Caddyfile /etc/caddy/Caddyfile
COPY --from=compilacion --chown=root:root /app/dist /srv

ENV PORT=8080
USER web
EXPOSE 8080

# Sin BACKEND_URL la aplicación cargaría pero toda llamada a /api fallaría: no arrancar.
CMD ["sh", "-c", "if [ -z \"$BACKEND_URL\" ]; then echo 'Falta la variable BACKEND_URL (URL de la API).' >&2; exit 1; fi; exec caddy run --config /etc/caddy/Caddyfile --adapter caddyfile"]
