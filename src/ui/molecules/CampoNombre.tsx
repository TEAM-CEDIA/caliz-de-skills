import { useId, type Ref } from 'react';
import { LARGO_MAXIMO_NOMBRE, limpiarNombre, validarNombre, type ValidacionNombre } from '../../domain/identidad';
import estilos from './CampoNombre.module.css';

/**
 * `<CampoNombre valor onCambio mostrarVacio inputRef? />` — campo del nombre o alias (R1).
 *
 * Valida en vivo con `validarNombre`. Los avisos de largo y caracteres salen en cuanto se
 * escribe; el de vacío, solo si `mostrarVacio` (tras un intento de envío). El mensaje vive
 * en una región `aria-live` siempre montada y se enlaza con `aria-describedby`.
 */

type Motivo = Extract<ValidacionNombre, { ok: false }>['motivo'];

export function mensajeNombre(motivo: Motivo, largo: number): string {
  switch (motivo) {
    case 'vacio':
      return 'Escribe un nombre o un alias: el cáliz necesita saber a quién nombrar.';
    case 'largo':
      return `Ese nombre no cabe en el pergamino: usa ${LARGO_MAXIMO_NOMBRE} caracteres como máximo (llevas ${largo}).`;
    case 'caracteres':
      return 'Usa solo letras y espacios. Las tildes y la ñ valen; los números y los símbolos, no.';
  }
}

type Props = {
  valor: string;
  onCambio: (valor: string) => void;
  mostrarVacio: boolean;
  inputRef?: Ref<HTMLInputElement>;
};

export function CampoNombre({ valor, onCambio, mostrarVacio, inputRef }: Props) {
  const base = useId();
  const idCampo = `${base}-nombre`;
  const idPista = `${base}-pista`;
  const idMensaje = `${base}-mensaje`;

  const largo = [...limpiarNombre(valor)].length;
  const resultado = validarNombre(valor);
  const motivo = resultado.ok ? null : resultado.motivo;
  const visible = motivo !== null && (motivo !== 'vacio' || mostrarVacio);
  const mensaje = visible ? mensajeNombre(motivo, largo) : '';

  return (
    <div className={estilos.campo} data-invalido={visible}>
      <div className={estilos.encabezado}>
        <label htmlFor={idCampo} className={estilos.etiqueta}>
          Tu nombre o alias
        </label>
        <span className={estilos.contador} data-excedido={largo > LARGO_MAXIMO_NOMBRE} aria-hidden="true">
          {largo}/{LARGO_MAXIMO_NOMBRE}
        </span>
      </div>
      <p id={idPista} className={estilos.pista}>
        Puede ser un alias. No pedimos datos personales.
      </p>
      <input
        ref={inputRef}
        id={idCampo}
        className={estilos.entrada}
        type="text"
        name="nombre"
        value={valor}
        onChange={(e) => onCambio(e.target.value)}
        placeholder="Ej.: Ana o Zorro Sabio"
        autoComplete="off"
        autoCapitalize="words"
        spellCheck={false}
        enterKeyHint="go"
        aria-invalid={visible}
        aria-describedby={`${idPista} ${idMensaje}`}
      />
      <p id={idMensaje} className={estilos.mensaje} aria-live="polite">
        {visible ? (
          <>
            <svg className={estilos.icono} viewBox="0 0 20 20" aria-hidden="true" focusable="false">
              <path d="M10 2 L18.5 17 H1.5 Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
              <path d="M10 8 V11.5 M10 14 V14.2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <span>{mensaje}</span>
          </>
        ) : null}
      </p>
    </div>
  );
}
