import { useState } from 'react';
import { PracticaSchema } from '../../domain/practica.schema';
import { NarrativaEscenario } from '../organisms/NarrativaEscenario';
import { NodoInteractivo } from '../organisms/NodoInteractivo';
import practicaJson from '../../../bank/practica.json';
import '../../styles/fuentes.css';
import estilos from './PracticaPage.module.css';

const practica = PracticaSchema.parse(practicaJson);

const PASOS = ['Elige', 'Confirma', 'Lee el comentario', 'Sigue'] as const;

interface Props {
  onListo: () => void;
}

/**
 * Nodo de práctica sin puntuar (R7). Enseña el ritmo elegir → confirmar → comentario →
 * siguiente y baja la ansiedad. No guarda nada: al terminar solo llama a `onListo`.
 */
export function PracticaPage({ onListo }: Props) {
  const [etapa, setEtapa] = useState<'relato' | 'nodo' | 'comentario'>('relato');
  const pasoActivo = etapa === 'comentario' ? 2 : 0;

  return (
    <main className={estilos.pagina}>
      <p className={estilos.sello}>
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
          <path d="M12 3c1 3.5 5 5 5 10a5 5 0 0 1-10 0c0-2.6 1.5-4.2 2.3-6 .4 1.7 1.2 2.6 2 2.9-.3-2.6.1-4.8.7-6.9z" fill="currentColor" />
        </svg>
        Práctica · no cuenta
      </p>
      {etapa === 'relato' ? (
        <NarrativaEscenario
          escenario={practica}
          nivelTitulo={1}
          antetitulo="Calentamiento"
          etiquetaBoton="Probar la mecánica"
          onEmpezar={() => setEtapa('nodo')}
        />
      ) : (
        <>
          <h1 className="solo-lector">{practica.titulo}: práctica que no cuenta</h1>
          <ol className={estilos.pasos} aria-label="Cómo se juega">
            {PASOS.map((p, i) => (
              <li
                key={p}
                className={estilos.paso}
                data-estado={i < pasoActivo ? 'hecho' : i === pasoActivo || i === pasoActivo + 1 ? 'actual' : undefined}
              >
                <span className={estilos.numero} aria-hidden="true">
                  {i + 1}
                </span>
                {p}
              </li>
            ))}
          </ol>
          <div className={estilos.nodo}>
            <NodoInteractivo
              nodo={practica.nodo}
              antetitulo="Práctica: esta decisión no se guarda ni puntúa"
              etiquetaSiguiente="¡Listo! Ir a la Prueba 1"
              onConfirmado={() => setEtapa('comentario')}
              onResponder={() => onListo()}
            />
          </div>
        </>
      )}
    </main>
  );
}
