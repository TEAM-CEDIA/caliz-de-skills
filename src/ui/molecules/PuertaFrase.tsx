import { useId, useRef, useState, type FormEvent } from 'react';
import { Boton } from '../atoms/Boton';
import estilos from './PuertaFrase.module.css';

type Props = {
  verificarFrase: (frase: string) => Promise<boolean>;
  onAbierta: () => void;
};

/** Puerta de la vista de equipo: pide la frase maestra sin dar pistas sobre ella. */
export function PuertaFrase({ verificarFrase, onAbierta }: Props) {
  const idCampo = useId();
  const idMensaje = useId();
  const idAyuda = useId();
  const campo = useRef<HTMLInputElement>(null);
  const [frase, setFrase] = useState('');
  const [estado, setEstado] = useState<'listo' | 'verificando' | 'fallo'>('listo');

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!frase.trim() || estado === 'verificando') return;
    setEstado('verificando');
    let ok = false;
    try {
      ok = await verificarFrase(frase);
    } catch {
      ok = false;
    }
    if (ok) {
      setFrase('');
      onAbierta();
    } else {
      setEstado('fallo');
      campo.current?.select();
    }
  }

  return (
    <form className={estilos.puerta} onSubmit={enviar} noValidate>
      <div className={estilos.sello} aria-hidden="true">
        <svg viewBox="0 0 48 48" width="48" height="48">
          <path d="M24 4c3 7 10 10 10 19a10 10 0 0 1-20 0c0-5 3-8 5-11 1 4 3 5 5 6-1-6-2-10 0-14z" />
        </svg>
      </div>
      <h2 className={estilos.titulo}>La puerta del salón</h2>
      <p className={estilos.texto} id={idAyuda}>
        La vista de equipo se abre con la frase maestra que comparte quien lidera el equipo.
      </p>
      <label htmlFor={idCampo} className={estilos.etiqueta}>
        Frase maestra
      </label>
      <input
        ref={campo}
        id={idCampo}
        className={estilos.campo}
        type="password"
        autoComplete="off"
        spellCheck={false}
        value={frase}
        onChange={(e) => {
          setFrase(e.target.value);
          if (estado === 'fallo') setEstado('listo');
        }}
        aria-invalid={estado === 'fallo'}
        aria-describedby={`${idAyuda} ${idMensaje}`}
      />
      <p id={idMensaje} className={estilos.mensaje} role="status">
        {estado === 'fallo' ? 'Esa frase no abrió la puerta. Puedes intentarlo de nuevo con calma.' : ''}
      </p>
      <Boton type="submit" disabled={estado === 'verificando' || !frase.trim()}>
        {estado === 'verificando' ? 'Abriendo…' : 'Abrir la vista de equipo'}
      </Boton>
    </form>
  );
}
