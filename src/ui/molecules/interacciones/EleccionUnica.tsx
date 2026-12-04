import { useId, useState } from 'react';
import { useSonido } from '../../sonido';
import { BarraConfirmar } from './BarraConfirmar';
import { CartaOpcion } from './CartaOpcion';
import type { PropsInteraccion } from './tipos';
import estilos from './Interacciones.module.css';

/** Elección única: cartas grandes con semántica de radio (flechas para moverse y elegir). */
export function EleccionUnica({ nodo, onConfirmar, deshabilitado, etiquetadoPor }: PropsInteraccion) {
  const id = useId();
  const sonar = useSonido();
  const [elegida, setElegida] = useState<string>();

  return (
    <div className={estilos.interaccion}>
      <p className={estilos.instruccion} id={`${id}-i`}>
        Elige una carta y confirma.
      </p>
      <fieldset className={estilos.grupo} aria-labelledby={etiquetadoPor} aria-describedby={`${id}-i`} disabled={deshabilitado}>
        <div className={estilos.cartas}>
          {nodo.opciones.map((o, i) => (
            <CartaOpcion
              key={o.id}
              indice={i}
              tipo="radio"
              nombre={`${id}-op`}
              valor={o.id}
              texto={o.texto}
              elegida={elegida === o.id}
              onCambiar={() => {
                setElegida(o.id);
                sonar('seleccion');
              }}
            />
          ))}
        </div>
      </fieldset>
      <BarraConfirmar
        listo={elegida !== undefined}
        deshabilitado={deshabilitado}
        pista={elegida ? 'Carta elegida. Puedes cambiarla antes de confirmar.' : 'Aún no eliges carta.'}
        onConfirmar={() => elegida && onConfirmar({ tipo: 'eleccion_unica', opcion: elegida })}
      />
    </div>
  );
}
