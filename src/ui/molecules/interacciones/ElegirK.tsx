import { useId, useState } from 'react';
import { useSonido } from '../../sonido';
import { BarraConfirmar } from './BarraConfirmar';
import { CartaOpcion } from './CartaOpcion';
import { alternarEleccion, kDe } from './logica';
import type { PropsInteraccion } from './tipos';
import estilos from './Interacciones.module.css';

/** Elegir k: cartas que se activan y desactivan, con contador; se confirma con exactamente k. */
export function ElegirK({ nodo, onConfirmar, deshabilitado, etiquetadoPor }: PropsInteraccion) {
  const id = useId();
  const sonar = useSonido();
  const k = kDe(nodo);
  const [elegidas, setElegidas] = useState<string[]>([]);
  const [lleno, setLleno] = useState(false);

  const alternar = (opcion: string) => {
    const r = alternarEleccion(elegidas, opcion, k);
    setElegidas(r.elegidas);
    setLleno(r.lleno);
    if (!r.lleno) sonar('seleccion');
  };

  return (
    <div className={estilos.interaccion}>
      <div className={estilos.instruccionFila}>
        <p className={estilos.instruccion} id={`${id}-i`}>
          Elige {k} cartas y confirma.
        </p>
        <p className={estilos.contador} data-completo={elegidas.length === k || undefined} aria-live="polite" aria-atomic="true">
          <span className="solo-lector">Elegidas: </span>
          {elegidas.length} de {k}
        </p>
      </div>
      <fieldset className={estilos.grupo} aria-labelledby={etiquetadoPor} aria-describedby={`${id}-i`} disabled={deshabilitado}>
        <div className={estilos.cartas}>
          {nodo.opciones.map((o, i) => (
            <CartaOpcion
              key={o.id}
              indice={i}
              tipo="checkbox"
              nombre={`${id}-op`}
              valor={o.id}
              texto={o.texto}
              elegida={elegidas.includes(o.id)}
              onCambiar={() => alternar(o.id)}
            />
          ))}
        </div>
      </fieldset>
      <BarraConfirmar
        listo={elegidas.length === k}
        deshabilitado={deshabilitado}
        pistaId={`${id}-p`}
        pista={
          <span aria-live="polite">
            {lleno
              ? `Ya tienes ${k}. Quita una para cambiarla.`
              : elegidas.length === k
                ? '¡Listo! Puedes confirmar.'
                : `Te ${k - elegidas.length === 1 ? 'falta 1' : `faltan ${k - elegidas.length}`}.`}
          </span>
        }
        onConfirmar={() => elegidas.length === k && onConfirmar({ tipo: 'elegir_k', opciones: elegidas })}
      />
    </div>
  );
}
