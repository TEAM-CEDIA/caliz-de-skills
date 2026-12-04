import { createContext, useContext, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { esTerminoIngles, segmentarConGlosario, terminosPresentes, type EntradaGlosario } from './glosario.logica';
import estilos from './Glosario.module.css';

/** Glosario del escenario en curso (R8). */
export const GlosarioContexto = createContext<readonly EntradaGlosario[]>([]);

const MARGEN = 12;

/**
 * Término con definición accesible: botón con `aria-describedby` y burbuja `role="tooltip"`.
 * Se abre con hover, foco o toque; se cierra con Escape (WCAG 1.4.13) o al salir.
 */
export function TerminoGlosario({ entrada, children }: { entrada: EntradaGlosario; children?: ReactNode }) {
  const id = useId();
  const [hover, setHover] = useState(false);
  const [foco, setFoco] = useState(false);
  const [fijado, setFijado] = useState(false);
  const [descartado, setDescartado] = useState(false);
  const burbuja = useRef<HTMLSpanElement>(null);
  const visible = !descartado && (hover || foco || fijado);

  // Mantiene la burbuja dentro de la pantalla en móviles (CSSOM, sin <style>).
  useLayoutEffect(() => {
    const el = burbuja.current;
    if (!el || !visible) return;
    el.style.translate = '0 0';
    const r = el.getBoundingClientRect();
    const ancho = document.documentElement.clientWidth;
    let dx = 0;
    if (r.right > ancho - MARGEN) dx = ancho - MARGEN - r.right;
    if (r.left + dx < MARGEN) dx = MARGEN - r.left;
    el.style.translate = `${Math.round(dx)}px 0`;
  }, [visible]);

  const alTeclear = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && visible) {
      e.stopPropagation();
      setDescartado(true);
      setFijado(false);
    }
  };

  return (
    <span
      className={estilos.envoltorio}
      onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(true)}
      onPointerLeave={(e) => {
        if (e.pointerType !== 'mouse') return;
        setHover(false);
        setDescartado(false);
      }}
    >
      <button
        type="button"
        className={estilos.termino}
        lang={esTerminoIngles(entrada.termino) ? 'en' : undefined}
        aria-describedby={id}
        onFocus={() => setFoco(true)}
        onBlur={() => {
          setFoco(false);
          setFijado(false);
          setDescartado(false);
        }}
        onClick={() => {
          setDescartado(false);
          setFijado((f) => !f);
        }}
        onKeyDown={alTeclear}
      >
        {children ?? entrada.termino}
      </button>
      <span ref={burbuja} id={id} role="tooltip" className={estilos.burbuja} data-visible={visible || undefined}>
        <strong className={estilos.titulo} lang={esTerminoIngles(entrada.termino) ? 'en' : undefined}>
          {entrada.termino}
        </strong>{' '}
        {entrada.definicion}
      </span>
    </span>
  );
}

/**
 * Texto con los términos del glosario marcados. Con `interactivo`, cada término es un
 * tooltip; sin él (p. ej. dentro de una carta que ya es un control), solo se marca el
 * idioma y el subrayado, y la definición queda en los chips del enunciado.
 */
export function TextoConGlosario({ texto, interactivo = true }: { texto: string; interactivo?: boolean }) {
  const glosario = useContext(GlosarioContexto);
  return (
    <>
      {segmentarConGlosario(texto, glosario).map((s, i) =>
        !s.entrada ? (
          <span key={i}>{s.texto}</span>
        ) : interactivo ? (
          <TerminoGlosario key={i} entrada={s.entrada}>
            {s.texto}
          </TerminoGlosario>
        ) : (
          <span key={i} className={estilos.marca} lang={esTerminoIngles(s.entrada.termino) ? 'en' : undefined}>
            {s.texto}
          </span>
        ),
      )}
    </>
  );
}

/** Chips con los términos que aparecen en `textos` y no en `excluir` (ya tienen tooltip). */
export function ChipsGlosario({ textos, excluir = [] }: { textos: readonly string[]; excluir?: readonly string[] }) {
  const glosario = useContext(GlosarioContexto);
  const yaVistos = new Set(terminosPresentes(excluir, glosario).map((e) => e.termino));
  const entradas = terminosPresentes(textos, glosario).filter((e) => !yaVistos.has(e.termino));
  if (entradas.length === 0) return null;
  return (
    <p className={estilos.chips}>
      <span className={estilos.chipsTitulo}>Palabras mágicas:</span>
      {entradas.map((e) => (
        <span key={e.termino} className={estilos.chip}>
          <TerminoGlosario entrada={e} />
        </span>
      ))}
    </p>
  );
}
