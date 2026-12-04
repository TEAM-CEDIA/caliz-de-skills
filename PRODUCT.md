# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Participants:** members of CEDIA's AI + Digital Transformation team. They take a ~10-minute diagnostic, on desktop or phone, under an alias if they want, and receive a stat card with their skill bands.
- **Team lead:** opens the team view with the master phrase to see everyone's saved cards, a person × skill heatmap and level totals, and uses them to form work cells and plan training.

## Product Purpose

A playful, low-stakes diagnostic of 7 engineering skills, exactly as named in the team's own material: AI Engineering, Data Engineering, Data Science & Analytics, Digital Product Engineering, Platform Engineering, Product Design & Management and Applied Research.

- **Format:** people make decisions in short hypothetical work scenarios, not quiz questions.
- **Output:** each skill gets a level band with an evidence indicator, plus the person's natural lens (their most-chosen perspective).
- **Success:** the team gets an honest skills map that starts conversations about training and team composition.

## Positioning

- **Scenarios with partial credit:** one decision can inform several skills.
- **Bands, not verdicts:** scores are ranges with evidence; a skill with little evidence reads «aún sin evidencia», never «low».
- **A map, not a podium:** results are never ranked or used to evaluate performance.
- **Grounded in research:** situational judgment tests, SFIA levels and the standards in `docs/01-investigacion.md`.

## Operating Context

- Played individually in one sitting of 14 decisions, split into 3 rounds («Pruebas»), with one unscored practice question first.
- Results are saved as JSON in the participant's browser and consolidated as JSON files in the repo (`resultados/`), which ship with the GitHub Pages site. The team view is opened with a master phrase.
- Scenario content is reviewed by the team's own experts before the full bank goes live.

## Capabilities and Constraints

- **Selection only:** the single free-text input is the name or alias (letters and spaces, max 40). Answer formats are interactive (cards, ranking, budgets, diagram zones, best/worst, sequences, plus new hands-on formats in progress).
- **No personal data and no ranking.** Nothing is decided about a person from the result.
- **Static hosting:** GitHub Pages from the public repo TEAM-CEDIA/caliz-de-skills. There is no backend, no third-party requests or analytics, fonts are self-hosted, and a strict CSP is delivered via `<meta>`. A Docker/nginx image is kept as an alternative.
- **Scoring is pure and reproducible from the saved answers.** Speed never counts toward the score; the timer is optional and off by default.
- **Undecided:** the final visual design (the team lead is redefining it) and the final question wording and bank (≥24 scenarios, pending expert review).

## Brand Commitments

- **Name:** «El Cáliz de Skills».
- **Theme:** an original chalice-of-fire world inspired by, but never copying, a famous wizard saga. Spell puns are welcome in playful copy; the saga's names, places and art are not.
- **Voice:** Spanish, warm and playful, never mocking. Technical keywords stay in English the way engineers say them («Spanglish»).
- **Level names:** Chispa → Brasa → Llama → Llama Azul → Fénix.

## Evidence on Hand

- Research report: `docs/01-investigacion.md`, with cited notes in `research_notes/`.
- Spec: `docs/02-spec.md`.
- Sample scenarios: `bank/escenarios/` and `docs/03-muestras.md`.
- No real participant results, testimonials or pilot data exist yet; do not invent them.

## Product Principles

1. Measure decisions, not trivia: every question is a realistic work scenario with defensible trade-offs.
2. Honest uncertainty: show ranges and evidence, never a single score presented as truth.
3. Low stakes, high fun: playful theme and feedback that comments on the chosen perspective, never on right or wrong.
4. Clarity over cleverness: short text, one idea per sentence, jargon explained in tooltips.
5. Privacy by design: an alias is enough, data stays as simple JSON the team controls.

## Accessibility & Inclusion

- WCAG 2.1 AA as the floor, aiming for 2.2.
- The whole game is playable with the keyboard alone, and every drag has a non-drag alternative.
- `prefers-reduced-motion` removes particles and flying elements.
- Works on phones from 360 px wide.
