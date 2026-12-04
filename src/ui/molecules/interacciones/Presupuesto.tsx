import { useId, useState, type CSSProperties } from 'react';
import { useSonido } from '../../sonido';
import { TextoConGlosario } from '../Glosario';
import { BarraConfirmar } from './BarraConfirmar';
import { GlifoOpcion, IconoMas } from './Iconos';
import { asignarPuntos, presupuestoDe, repartoVacio, totalReparto, type Reparto } from './logica';
import { colorCarta, type PropsInteraccion } from './tipos';
import estilos from './Interacciones.module.css';

const puntos = (n: number) => `${n} ${n === 1 ? 'punto' : 'puntos'}`;

/**
 * Presupuesto: un deslizador de enteros por opción, con botones −/+ (objetivos de 44 px).
 * Nunca deja gastar de más y solo se confirma cuando el total es exacto.
 */
export function Presupuesto({ nodo, onConfirmar, deshabilitado, etiquetadoPor }: PropsInteraccion) {
  const id = useId();
  const sonar = useSonido();
  const total = presupuestoDe(nodo);
  const [reparto, setReparto] = useState<Reparto>(() => repartoVacio(nodo));
  const usado = totalReparto(reparto);
  const restante = total - usado;

  const asignar = (opcion: string, valor: number) => {
    const nuevo = asignarPuntos(reparto, opcion, valor, total);
    if (nuevo[opcion] !== reparto[opcion]) sonar('seleccion');
    setReparto(nuevo);
  };

  // Barra segmentada: un segmento por punto, del color de la opción que lo recibió.
  const segmentos = nodo.opciones.flatMap((o, i) => Array.from({ length: reparto[o.id] ?? 0 }, () => i));

  return (
    <div className={estilos.interaccion}>
      <p className={estilos.instruccion} id={`${id}-i`}>
        Reparte exactamente {puntos(total)} entre las opciones.
      </p>
      <div className={estilos.bolsa}>
        <p className={estilos.bolsaTexto} aria-live="polite" aria-atomic="true" data-completo={restante === 0 || undefined}>
          {restante === 0 ? (
            '¡Todo repartido!'
          ) : (
            <>
              Quedan <strong>{restante}</strong> de {total} puntos
            </>
          )}
        </p>
        <div className={estilos.segmentos} aria-hidden="true">
          {Array.from({ length: total }, (_, s) => {
            const indice = segmentos[s];
            return (
              <span
                key={s}
                className={estilos.segmento}
                data-lleno={indice !== undefined || undefined}
                style={indice !== undefined ? ({ '--color-carta': colorCarta(indice) } as CSSProperties) : undefined}
              />
            );
          })}
        </div>
      </div>
      <fieldset className={estilos.grupo} aria-labelledby={etiquetadoPor} aria-describedby={`${id}-i`} disabled={deshabilitado}>
        <ul className={estilos.filas}>
          {nodo.opciones.map((o, i) => {
            const v = reparto[o.id] ?? 0;
            const estilo = {
              '--color-carta': colorCarta(i),
              '--lleno': `${(v / total) * 100}%`,
              '--tope': `${((v + restante) / total) * 100}%`,
            } as CSSProperties;
            return (
              <li key={o.id} className={estilos.fila} style={estilo} data-con-puntos={v > 0 || undefined}>
                <label className={estilos.filaTexto} htmlFor={`${id}-${o.id}`}>
                  <span className={estilos.glifoChico}>
                    <GlifoOpcion indice={i} width={20} height={20} />
                  </span>
                  <span>
                    <TextoConGlosario texto={o.texto} interactivo={false} />
                  </span>
                </label>
                <div className={estilos.control}>
                  <button
                    type="button"
                    className={estilos.paso}
                    onClick={() => asignar(o.id, v - 1)}
                    disabled={v === 0}
                    aria-label={`Quitar 1 punto a «${o.texto}»`}
                  >
                    <IconoMas menos />
                  </button>
                  <input
                    id={`${id}-${o.id}`}
                    className={estilos.deslizador}
                    type="range"
                    min={0}
                    max={total}
                    step={1}
                    value={v}
                    aria-valuetext={puntos(v)}
                    onChange={(e) => asignar(o.id, Number(e.currentTarget.value))}
                  />
                  <button
                    type="button"
                    className={estilos.paso}
                    onClick={() => asignar(o.id, v + 1)}
                    disabled={restante === 0}
                    aria-label={`Añadir 1 punto a «${o.texto}»`}
                  >
                    <IconoMas />
                  </button>
                  <span className={estilos.valor} aria-hidden="true">
                    {v}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      </fieldset>
      <BarraConfirmar
        listo={restante === 0}
        deshabilitado={deshabilitado}
        pista={restante === 0 ? '¡Listo! Puedes confirmar.' : `Reparte ${puntos(restante)} más para confirmar.`}
        onConfirmar={() => restante === 0 && onConfirmar({ tipo: 'presupuesto', reparto })}
      />
    </div>
  );
}
