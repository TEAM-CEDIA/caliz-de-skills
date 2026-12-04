import { useEffect, useRef, useState, type FormEvent } from 'react';
import { avatarDesdeHash, type AvatarModelo } from '../../domain/avatar';
import { personaId, validarNombre } from '../../domain/identidad';
import { Boton } from '../atoms/Boton';
import { usePrefiereMovimientoReducido } from '../hooks/usePrefiereMovimientoReducido';
import { AVISO_VERSION, AvisoBreve } from '../molecules/AvisoBreve';
import { CampoNombre } from '../molecules/CampoNombre';
import { PergaminoQuemado } from '../molecules/PergaminoQuemado';
import { TarjetaQuemada } from '../molecules/TarjetaQuemada';
import { Caliz } from '../organisms/Caliz';
import { SalonPiedra } from '../organisms/SalonPiedra';
import estilos from './EntradaPage.module.css';

/**
 * Entrada al Cáliz (paso 2 de 2; viene después de `PortadaPage`).
 *
 * ```tsx
 * <EntradaPage onComenzar={(p: { id: string; nombre: string; avisoVersion: string }) => void} />
 * ```
 *
 * Fases: `formulario` → `vuelo` → `roja` → `tarjeta`.
 * 1. Formulario: nombre o alias (validado en vivo con `validarNombre`) y aviso breve
 *    (`aviso-v1`). Al montarse, el foco va al `<h1>`.
 * 2. Vuelo: el pergamino con el nombre vuela a la boca del cáliz (`data-vuelo`).
 * 3. Roja: la llama pasa de azul a roja.
 * 4. Tarjeta: sale una tarjeta de borde quemado con el avatar (`avatarDesdeHash(personaId)`)
 *    y el nombre. El foco va al nombre y una región `role="status"` lo anuncia.
 *    «Comenzar» llama a `onComenzar({ id, nombre, avisoVersion: 'aviso-v1' })`, donde
 *    `nombre` es el visible (limpio, con sus mayúsculas) e `id` es `personaId(nombre)`.
 *
 * Con `prefers-reduced-motion` no hay vuelo ni partículas: la llama cambia de color con un
 * fundido corto y la tarjeta aparece con un fundido de opacidad.
 */
type Props = { onComenzar: (p: { id: string; nombre: string; avisoVersion: string }) => void };

type Fase = 'formulario' | 'vuelo' | 'roja' | 'tarjeta';
type Persona = { id: string; nombre: string; avatar: AvatarModelo };

const DURACION_VUELO = 1500;
const DURACION_ROJA = 1100;
const DURACION_ROJA_REDUCIDA = 600;

export function EntradaPage({ onComenzar }: Props) {
  const reducido = usePrefiereMovimientoReducido();
  const [valor, setValor] = useState('');
  const [intentado, setIntentado] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [fallo, setFallo] = useState(false);
  const [persona, setPersona] = useState<Persona | null>(null);
  const [fase, setFase] = useState<Fase>('formulario');

  const tituloRef = useRef<HTMLHeadingElement>(null);
  const campoRef = useRef<HTMLInputElement>(null);
  const tituloCeremoniaRef = useRef<HTMLHeadingElement>(null);
  const nombreTarjetaRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    tituloRef.current?.focus();
  }, []);

  // Avance de la ceremonia: vuelo → roja → tarjeta.
  useEffect(() => {
    if (fase !== 'vuelo' && fase !== 'roja') return;
    const siguiente: Fase = fase === 'vuelo' ? 'roja' : 'tarjeta';
    const espera = fase === 'vuelo' ? DURACION_VUELO : reducido ? DURACION_ROJA_REDUCIDA : DURACION_ROJA;
    const temporizador = window.setTimeout(() => setFase(siguiente), espera);
    return () => window.clearTimeout(temporizador);
  }, [fase, reducido]);

  // Foco: al título de la ceremonia mientras arde; al nombre cuando sale la tarjeta.
  useEffect(() => {
    if (fase === 'vuelo' || fase === 'roja') tituloCeremoniaRef.current?.focus();
    if (fase === 'tarjeta') nombreTarjetaRef.current?.focus();
  }, [fase]);

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (enviando) return;
    const resultado = validarNombre(valor);
    if (!resultado.ok) {
      setIntentado(true);
      campoRef.current?.focus();
      return;
    }
    setEnviando(true);
    setFallo(false);
    try {
      const id = await personaId(resultado.visible);
      setPersona({ id, nombre: resultado.visible, avatar: avatarDesdeHash(id) });
      setFase(reducido ? 'roja' : 'vuelo');
    } catch {
      setFallo(true);
      setEnviando(false);
    }
  }

  const anuncio =
    fase === 'tarjeta' && persona
      ? `Tu tarjeta está lista, ${persona.nombre}. Cuando quieras, pulsa «Comenzar».`
      : fase === 'vuelo' || fase === 'roja'
        ? 'Tu nombre entró en el cáliz. La llama se vuelve roja…'
        : '';

  return (
    <main className={estilos.pagina}>
      <SalonPiedra />
      <p role="status" className="solo-lector">
        {anuncio}
      </p>

      {fase === 'formulario' || persona === null ? (
        <div className={estilos.rejilla}>
          <div className={estilos.escena}>
            <Caliz className={estilos.calizFormulario} />
          </div>

          <section className={estilos.panel} aria-labelledby="entrada-titulo">
            <h1 id="entrada-titulo" ref={tituloRef} tabIndex={-1} className={estilos.titulo}>
              Escribe tu nombre en el pergamino
            </h1>
            <p className={estilos.relato}>
              Lánzalo al cáliz y la llama te devolverá tu tarjeta. Un alias vale tanto como un nombre.
            </p>
            <form className={estilos.formulario} noValidate onSubmit={(e) => void enviar(e)}>
              <CampoNombre valor={valor} onCambio={setValor} mostrarVacio={intentado} inputRef={campoRef} />
              <AvisoBreve />
              {fallo ? (
                <p role="alert" className={estilos.fallo}>
                  Este navegador no pudo preparar tu tarjeta. Vuelve a intentarlo; si sigue igual, abre la página
                  con https o desde localhost.
                </p>
              ) : null}
              <div className={estilos.acciones}>
                <Boton type="submit" className={estilos.lanzar} disabled={enviando}>
                  Lanzar mi nombre al cáliz
                </Boton>
                <p className={estilos.letraChica}>Al lanzarlo confirmas que leíste el aviso.</p>
              </div>
            </form>
          </section>
        </div>
      ) : (
        <div className={estilos.ceremonia} data-reducido={reducido}>
          <h1 ref={tituloCeremoniaRef} tabIndex={-1} className={estilos.tituloCeremonia}>
            {fase === 'tarjeta' ? 'El cáliz ha hablado' : 'El cáliz lee tu nombre…'}
          </h1>
          <div className={estilos.altar}>
            <Caliz tono={fase === 'vuelo' ? 'azul' : 'roja'} atenuado={fase === 'tarjeta'}>
              {fase === 'vuelo' && !reducido ? (
                <div className={estilos.trayectoria} data-vuelo="al-caliz" aria-hidden="true">
                  <div className={estilos.pergaminoVuelo}>
                    <PergaminoQuemado semilla={21}>
                      <span className={estilos.nombreVuelo}>{persona.nombre}</span>
                    </PergaminoQuemado>
                  </div>
                </div>
              ) : null}
            </Caliz>
            {fase === 'tarjeta' ? (
              <div className={estilos.emergente}>
                <TarjetaQuemada
                  nombre={persona.nombre}
                  avatar={persona.avatar}
                  tituloRef={nombreTarjetaRef}
                  onComenzar={() => onComenzar({ id: persona.id, nombre: persona.nombre, avisoVersion: AVISO_VERSION })}
                />
              </div>
            ) : null}
          </div>
        </div>
      )}
    </main>
  );
}
