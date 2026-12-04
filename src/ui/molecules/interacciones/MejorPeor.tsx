import { useId, useState, type CSSProperties } from 'react';
import { useSonido } from '../../sonido';
import { TextoConGlosario } from '../Glosario';
import { BarraConfirmar } from './BarraConfirmar';
import { GlifoOpcion, IconoMejor, IconoPeor } from './Iconos';
import { elegirMejorPeor, type EstadoMejorPeor } from './logica';
import { colorCarta, type PropsInteraccion } from './tipos';
import estilos from './Interacciones.module.css';

/**
 * Mejor y peor: dos grupos de radio (uno «Mejor», otro «Peor») intercalados por opción.
 * Tab salta entre grupos y las flechas recorren cada grupo. Nunca son la misma opción.
 */
export function MejorPeor({ nodo, onConfirmar, deshabilitado, etiquetadoPor }: PropsInteraccion) {
  const id = useId();
  const sonar = useSonido();
  const [estado, setEstado] = useState<EstadoMejorPeor>({});
  const { mejor, peor } = estado;

  const elegir = (rol: 'mejor' | 'peor', opcion: string) => {
    setEstado((e) => elegirMejorPeor(e, rol, opcion));
    sonar('seleccion');
  };

  const pista =
    mejor && peor
      ? '¡Listo! Puedes confirmar.'
      : !mejor && !peor
        ? 'Marca una como mejor y otra como peor.'
        : mejor
          ? 'Ahora marca la peor.'
          : 'Ahora marca la mejor.';

  return (
    <div className={estilos.interaccion}>
      <p className={estilos.instruccion} id={`${id}-i`}>
        Marca <strong>una mejor</strong> y <strong>una peor</strong>. No pueden ser la misma.
      </p>
      <fieldset className={estilos.grupo} aria-labelledby={etiquetadoPor} aria-describedby={`${id}-i`} disabled={deshabilitado}>
        <ul className={estilos.mpLista}>
          {nodo.opciones.map((o, i) => {
            const rol = mejor === o.id ? 'mejor' : peor === o.id ? 'peor' : undefined;
            return (
              <li
                key={o.id}
                className={estilos.mpCarta}
                data-rol={rol}
                style={{ '--color-carta': colorCarta(i) } as CSSProperties}
              >
                <div className={estilos.mpCuerpo}>
                  <span className={estilos.glifo}>
                    <GlifoOpcion indice={i} />
                  </span>
                  <p className={estilos.mpTexto}>
                    <TextoConGlosario texto={o.texto} interactivo={false} />
                  </p>
                  {rol && (
                    <span className={estilos.mpSello} aria-hidden="true">
                      {rol === 'mejor' ? <IconoMejor width={18} height={18} /> : <IconoPeor width={18} height={18} />}
                      {rol === 'mejor' ? 'Mejor' : 'Peor'}
                    </span>
                  )}
                </div>
                <div className={estilos.mpBotones}>
                  <label className={estilos.mpToggle} data-tipo="mejor" data-activo={mejor === o.id || undefined}>
                    <input
                      className={estilos.entrada}
                      type="radio"
                      name={`${id}-mejor`}
                      value={o.id}
                      checked={mejor === o.id}
                      onChange={() => elegir('mejor', o.id)}
                    />
                    <IconoMejor />
                    <span>
                      Mejor<span className="solo-lector">: {o.texto}</span>
                    </span>
                  </label>
                  <label className={estilos.mpToggle} data-tipo="peor" data-activo={peor === o.id || undefined}>
                    <input
                      className={estilos.entrada}
                      type="radio"
                      name={`${id}-peor`}
                      value={o.id}
                      checked={peor === o.id}
                      onChange={() => elegir('peor', o.id)}
                    />
                    <IconoPeor />
                    <span>
                      Peor<span className="solo-lector">: {o.texto}</span>
                    </span>
                  </label>
                </div>
              </li>
            );
          })}
        </ul>
      </fieldset>
      <BarraConfirmar
        listo={Boolean(mejor && peor)}
        deshabilitado={deshabilitado}
        pista={<span aria-live="polite">{pista}</span>}
        onConfirmar={() => mejor && peor && onConfirmar({ tipo: 'mejor_peor', mejor, peor })}
      />
    </div>
  );
}
