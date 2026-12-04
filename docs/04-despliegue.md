# Despliegue de «El Cáliz de Skills»

La app es estática (Vite + React): el resultado de `npm run build` es la carpeta `dist/`, con rutas relativas (`base: './'`). Hay dos formas de publicarla: GitHub Pages (principal) y una imagen Docker con nginx sin root (alternativa para la infraestructura de CEDIA). Ver `docs/02-spec.md` §7 y §8.

## 1. GitHub Pages (principal)

### Activarlo (una sola vez)

1. En el repositorio: **Settings → Pages**.
2. En **Build and deployment → Source**, elegir **GitHub Actions**.
3. Hacer push a `main` (o lanzar a mano el workflow **Pages** desde la pestaña Actions con *Run workflow*).

El workflow `.github/workflows/pages.yml` compila (`npm ci`, `npm run build`), sube `dist/` como artefacto y lo despliega con `actions/deploy-pages`. Dos despliegues no se pisan: el grupo de concurrencia `pages` los encola y no cancela el que está en curso.

### URL

`https://<organización>.github.io/<repositorio>/`

Como el build usa rutas relativas, funciona bajo ese subdirectorio y también con un dominio propio, sin cambiar nada.

### Seguridad en Pages

Pages no permite cabeceras HTTP propias. Por eso la CSP va en una etiqueta `<meta http-equiv="Content-Security-Policy">` que `vite.config.ts` inyecta en el build. Limitaciones:

- no incluye `frame-ancestors` (los navegadores lo ignoran en `<meta>`);
- no hay HSTS (lo aplica GitHub en su dominio `github.io`).

Si se necesita ese control, usar la imagen Docker.

## 2. Imagen Docker con nginx sin root (alternativa)

El `Dockerfile` es multi-stage: compila con `node:22-alpine` (`npm ci --ignore-scripts`, `npm run build`) y copia solo `dist/` a `nginxinc/nginx-unprivileged`. Ambas imágenes base están fijadas por digest. Al actualizarlas hay que volver a consultar el digest en el registro y cambiarlo en el `Dockerfile`.

```bash
docker build -t caliz-de-skills .
docker run --rm --read-only --tmpfs /tmp -p 8080:8080 caliz-de-skills
# abrir http://localhost:8080
```

- Corre como usuario 101 (no root) y escucha en el puerto 8080.
- `--read-only` es compatible: el pid y los temporales de nginx están en `/tmp`, por eso el `--tmpfs /tmp`.
- Aquí la CSP va en **cabecera** HTTP (`nginx/security-headers.conf`) y sí incluye `frame-ancestors 'none'`, además de `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` y `Cross-Origin-Opener-Policy`.
- HSTS está comentado: el TLS termina en el balanceador o proxy de CEDIA, que debe añadirlo.
- Solo se aceptan GET y HEAD; las rutas desconocidas devuelven `index.html`. `/assets/` (con hash) se cachea un año; `index.html` no se cachea.

El job `docker` de `.github/workflows/ci.yml` valida en cada push (CA10): construye la imagen, la ejecuta con `--read-only --tmpfs /tmp`, comprueba que `/` responde 200 con la cabecera CSP y que `id -u` no es 0.

## 3. Cómo se consolidan los resultados del equipo

No hay backend. Los resultados se guardan como JSON en el navegador de cada persona, y la vista de equipo junta tres fuentes:

1. **Este navegador.** Sirve si el equipo juega en un dispositivo compartido.
2. **JSON importados.** Cada persona descarga su JSON desde la pantalla de resultados y se lo pasa a quien lidera. El líder abre la vista de equipo con la frase maestra (que se le entrega por un canal aparte; **no está escrita en el repo ni en estos documentos**; en el código solo va su SHA-256) y arrastra los archivos para importarlos.
3. **Carpeta `resultados/`.** El líder sube los JSON al repositorio. Se empaquetan en el siguiente build (Pages o Docker) y se ven desde cualquier dispositivo.

Al importar o cargar, los puntajes siempre se recalculan a partir de las respuestas. La frase maestra es una barrera blanda: el repo es público y todo corre en el cliente, lo que se acepta porque no se guardan datos sensibles.
