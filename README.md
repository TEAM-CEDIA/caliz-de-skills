# El Cáliz de Skills

Diagnóstico orientativo, al estilo Kahoot y con ambientación mágica, de 7 competencias del equipo de IA + Transformación Digital de CEDIA:

- AI Engineering
- Data Engineering
- Data Science & Analytics
- Digital Product Engineering
- Platform Engineering
- Product Design & Management
- Applied Research

Son 14 decisiones de solo selección, tomadas de escenarios ramificados, y la sesión dura unos 10 minutos.

> No es una prueba de selección. Ninguna decisión sobre una persona se toma solo con este resultado.

## Estado

| Fase | Entregable | Estado |
|---|---|---|
| 1. Investigación | [docs/01-investigacion.md](docs/01-investigacion.md) · notas con citas en `research_notes/` | ✅ |
| 2. Spec | [docs/02-spec.md](docs/02-spec.md) | ✅ |
| 3. Banco de escenarios | `bank/` · [docs/03-muestras.md](docs/03-muestras.md) · [guía de redacción](docs/05-guia-redaccion.md) | ⏳ 3 muestras (10 formatos); banco completo tras validar el tono |
| 4. App | Vite + React + TypeScript + Zod · [docs/04-despliegue.md](docs/04-despliegue.md) | ✅ Jugable en versión de muestra (9 decisiones) |

## Desarrollo

```bash
npm ci
npm run dev            # http://localhost:5173
npm run check          # tipos, lint, tests unitarios y validación del banco
npm run e2e            # Playwright: flujo completo con ratón y solo teclado, axe, CSP
npm run bank:validate  # reglas del banco (falla hasta que esté el banco completo; usa -- --parcial)
npm run bank:muestras  # regenera docs/03-muestras.md desde bank/escenarios/*.json
```

Mientras el banco no cumpla el blueprint (≥ 24 escenarios), la app juega una **versión de muestra** con los escenarios disponibles y lo indica en pantalla.

## Resultados del equipo

Cada resultado se guarda como JSON en el navegador de quien juega. La **vista de equipo** (`#equipo`) se abre con la frase maestra y muestra las cartas de este dispositivo, los JSON importados y los que estén en `resultados/` del repo, adonde llegan solos con el botón «Guardar en el Cáliz del equipo» (un issue que valida y guarda un workflow). Detalles en [docs/04-despliegue.md](docs/04-despliegue.md).
