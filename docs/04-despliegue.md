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

No hay backend ni tokens en el cliente. La vista de equipo (protegida con la frase maestra, que se entrega por un canal aparte; **no está escrita en el repo ni en estos documentos**; en el código solo va su SHA-256) junta tres fuentes:

1. **Este navegador.** Sirve si el equipo juega en un dispositivo compartido.
2. **JSON importados.** Cada persona descarga su JSON desde la pantalla de resultados y se lo pasa a quien lidera, que lo arrastra a la vista de equipo.
3. **Carpeta `resultados/` del repo.** Se empaqueta en cada build (Pages o Docker), así que quien tenga la frase maestra ve **todos** los resultados guardados ahí desde cualquier dispositivo. Llegan solos con el botón «Guardar en el Cáliz del equipo» (abajo) o porque alguien sube los JSON a mano.

Al importar o cargar, los puntajes siempre se recalculan a partir de las respuestas. La frase maestra es una barrera blanda: el repo es público y todo corre en el cliente, lo que se acepta porque no se guardan datos sensibles.

### «Guardar en el Cáliz del equipo»: del resultado al repo

1. En la pantalla de resultados, la persona pulsa **Guardar en el Cáliz del equipo**. Se abre en una pestaña nueva el formulario de issue `.github/ISSUE_TEMPLATE/resultado.yml` del repo (`REPO_EQUIPO_URL` en `src/infra/equipoGithub.ts`) con el título «Resultado: <alias>» y el JSON compacto de la sesión ya puesto en el campo `resultado`. El JSON lleva solo la sesión (schema, persona, versiones, semilla, fechas y respuestas), sin puntajes. Si la URL pasara de 7 500 caracteres, la app pide copiar el JSON al portapapeles y abre el formulario vacío para pegarlo.
2. La persona necesita una cuenta de GitHub y pulsa «Submit new issue». La app le avisa antes de que su alias y sus respuestas quedan públicos en el repo.
3. El issue nace con la etiqueta `resultado` y dispara `.github/workflows/registrar-resultado.yml` (`issues: opened, edited, labeled`):
   - El cuerpo del issue se trata como **no confiable**: llega al job por `env:` y solo lo lee `scripts/registrar-resultado.ts` (`node --import tsx`). El script saca el bloque de código JSON, lo valida con Zod, comprueba las respuestas contra el banco, comprueba que `persona.id` sea el SHA-256 del nombre normalizado y **re-puntúa** con `normalizarResultado` (los puntajes que vengan se ignoran).
   - Deduplica por (`persona.id`, `terminado_en`) contra todo `resultados/*.json`.
   - Si lo acepta, escribe `resultados/<yyyy-mm-dd>-<12 primeros hex de persona.id>-<epoch ms>.json` (nombre armado solo con valores validados) y hace commit y push a `main` como `github-actions[bot]`. Si el push falla porque `main` avanzó, vuelve a traer `main` y repite la validación (hasta 5 intentos).
   - Un push con `GITHUB_TOKEN` no dispara otros workflows, así que lanza `pages.yml` con `gh workflow run` para volver a publicar.
   - Comenta el resultado en el issue y lo cierra. Un duplicado también se comenta y se cierra. Si lo rechaza, comenta el motivo, le pone la etiqueta `rechazado` y lo deja abierto; al editar el issue se vuelve a revisar.

### Anti-spam y aprobación de personas de fuera

- Se procesa solo si quien abrió el issue es **OWNER, MEMBER o COLLABORATOR** del repo (`author_association`).
- Si no, el workflow comenta que falta aprobación y no toca nada. Quien lidera revisa el issue y, si es un resultado legítimo, le pone la etiqueta **`aprobado`**. El workflow comprueba con la API que quien puso la etiqueta tenga permiso de escritura (`admin`, `maintain` o `write`) y entonces lo procesa igual que arriba.
- Si una persona de fuera edita su issue después de un rechazo, hay que volver a aprobarlo: quitar la etiqueta `aprobado` y ponerla de nuevo.
- Para rechazar spam, basta con cerrar el issue (o bloquear a la cuenta); un issue cerrado no se procesa.

### Etiquetas que deben existir en el repo

`resultado` (la pone el formulario; si no existe, GitHub no la aplica y el workflow no se dispara), `aprobado` y `rechazado`.

### Permisos del workflow

`contents: write` (commit en `resultados/`), `issues: write` (comentar, etiquetar, cerrar) y `actions: write` (lanzar `pages.yml`). Las acciones están fijadas por SHA, igual que en `ci.yml` y `pages.yml`. `npm ci` corre con `--ignore-scripts` y el checkout no guarda credenciales; el token solo se usa en el `git push`. Los eventos del mismo issue se serializan con un grupo de concurrencia por issue; no se usa un grupo global porque GitHub cancela los envíos pendientes cuando hay más de uno en cola.
