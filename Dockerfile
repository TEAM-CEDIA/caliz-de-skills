# syntax=docker/dockerfile:1
# Imagen alternativa para infraestructura de CEDIA (spec §7-§8).
# Uso: docker run --read-only --tmpfs /tmp -p 8080:8080 caliz-de-skills

# --- Build -----------------------------------------------------------------
# node:22-alpine, digest verificado el 2026-12-04 contra registry-1.docker.io
FROM node:22-alpine@sha256:1314fb30ec37592d5845e5a160d522c0e680972aa534549940b8d73bde88481a AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts
COPY . .
# `npm run build` ejecuta tsc --noEmit y vite build (base './', CSP en <meta>).
RUN npm run build

# --- Runtime ---------------------------------------------------------------
# nginx 1.30 (stable) sobre Alpine 3.24, usuario 101, digest verificado el 2026-12-04.
# TODO: revisar el digest al actualizar la imagen base (Dependabot/Renovate).
FROM nginxinc/nginx-unprivileged:stable-alpine3.24@sha256:f5116ed4606f3eb015dd4a8e28cb9b351476dc0ad4bc6e9f93b19cec130cdf03

# Solo dist/. La configuración propia sustituye a la de la imagen (pid y temporales en /tmp).
COPY nginx/nginx.conf /etc/nginx/nginx.conf
COPY nginx/security-headers.conf /etc/nginx/snippets/security-headers.conf
COPY --from=build /app/dist /usr/share/nginx/html

USER 101
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/ || exit 1
CMD ["nginx", "-g", "daemon off;"]
