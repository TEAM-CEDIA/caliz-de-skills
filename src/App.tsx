import { useCallback, useEffect, useMemo, useState } from 'react';
import { esFraseMaestra } from './domain/identidad';
import { construirResultado } from './domain/resultado.schema';
import type { PlanSesion, Respuesta, ResultadoSesion } from './domain/tipos';
import {
  banco,
  crearRepositorioEquipo,
  crearRepositorioLocal,
  crearSesionEmpaquetada,
  replanificarPrueba3Empaquetada,
} from './infra';
import { EntradaPage } from './ui/pages/EntradaPage';
import { EquipoPage } from './ui/pages/EquipoPage';
import { JuegoPage } from './ui/pages/JuegoPage';
import { PortadaPage } from './ui/pages/PortadaPage';
import { PracticaPage } from './ui/pages/PracticaPage';
import { ResultadoPage } from './ui/pages/ResultadoPage';
import estilos from './App.module.css';

type Persona = { id: string; nombre: string; avisoVersion: string };

type Vista =
  | { tipo: 'portada' }
  | { tipo: 'entrada' }
  | { tipo: 'practica'; persona: Persona; sesion: Sesion }
  | { tipo: 'juego'; persona: Persona; sesion: Sesion }
  | { tipo: 'resultado'; resultado: ResultadoSesion }
  | { tipo: 'equipo' };

type Sesion = { semilla: number; plan: PlanSesion; iniciadoEn: string; muestra: boolean };

const RUTA_EQUIPO = '#equipo';

function semillaAleatoria(): number {
  const u = new Uint32Array(1);
  crypto.getRandomValues(u);
  return u[0] ?? 1;
}

/**
 * Mientras el banco no tenga los escenarios suficientes para el blueprint (Fase 3b),
 * se juega una versión de muestra: un escenario de cada ronda, con todos los del banco.
 */
function planMuestra(semilla: number): PlanSesion {
  const ids = banco.escenarios.map((e) => e.id);
  const pruebas: PlanSesion['pruebas'] = [{ escenarios: [] }, { escenarios: [] }, { escenarios: [] }];
  ids.forEach((id, i) => pruebas[i % 3]?.escenarios.push(id));
  return { semilla, banco_version: banco.version, pruebas };
}

function crearSesion(): Sesion {
  const semilla = semillaAleatoria();
  const iniciadoEn = new Date().toISOString();
  try {
    return { semilla, plan: crearSesionEmpaquetada(semilla), iniciadoEn, muestra: false };
  } catch {
    return { semilla, plan: planMuestra(semilla), iniciadoEn, muestra: true };
  }
}

function vistaInicial(): Vista {
  return window.location.hash === RUTA_EQUIPO ? { tipo: 'equipo' } : { tipo: 'portada' };
}

export function App() {
  const repoLocal = useMemo(() => crearRepositorioLocal(banco), []);
  const repoEquipo = useMemo(() => crearRepositorioEquipo(banco), []);
  const [vista, setVista] = useState<Vista>(vistaInicial);
  const [nombresPrevios, setNombresPrevios] = useState<string[]>([]);

  const ir = useCallback((v: Vista) => {
    setVista(v);
    const hash = v.tipo === 'equipo' ? RUTA_EQUIPO : '';
    if (window.location.hash !== hash) window.history.replaceState(null, '', hash || window.location.pathname + window.location.search);
    window.scrollTo({ top: 0 });
  }, []);

  useEffect(() => {
    const alCambiarHash = () => setVista(vistaInicial());
    window.addEventListener('hashchange', alCambiarHash);
    return () => window.removeEventListener('hashchange', alCambiarHash);
  }, []);

  useEffect(() => {
    if (vista.tipo !== 'portada') return;
    let vigente = true;
    repoLocal
      .listTeam()
      .then((rs) => vigente && setNombresPrevios([...new Set(rs.map((r) => r.persona.nombre))]))
      .catch(() => vigente && setNombresPrevios([]));
    return () => {
      vigente = false;
    };
  }, [vista.tipo, repoLocal]);

  const terminar = useCallback(
    (persona: Persona, sesion: Sesion, respuestas: Respuesta[]) => {
      const resultado = construirResultado(banco, {
        persona: { id: persona.id, nombre: persona.nombre },
        aviso_version: persona.avisoVersion,
        semilla: sesion.semilla,
        iniciado_en: sesion.iniciadoEn,
        terminado_en: new Date().toISOString(),
        respuestas,
      });
      void repoLocal.save(resultado).catch(() => undefined);
      ir({ tipo: 'resultado', resultado });
    },
    [ir, repoLocal],
  );

  switch (vista.tipo) {
    case 'portada':
      return (
        <>
          <PortadaPage nombresPrevios={nombresPrevios} onEntrar={() => ir({ tipo: 'entrada' })} />
          <nav className={estilos.pie} aria-label="Otras vistas">
            <a href={RUTA_EQUIPO} className={estilos.enlace}>
              Vista de equipo
            </a>
          </nav>
        </>
      );
    case 'entrada':
      return <EntradaPage onComenzar={(persona) => ir({ tipo: 'practica', persona, sesion: crearSesion() })} />;
    case 'practica':
      return <PracticaPage onListo={() => ir({ tipo: 'juego', persona: vista.persona, sesion: vista.sesion })} />;
    case 'juego': {
      const { persona, sesion } = vista;
      return (
        <>
          {sesion.muestra && (
            <p className={estilos.aviso} role="note">
              Versión de muestra: el banco completo de escenarios todavía no está cargado.
            </p>
          )}
          <JuegoPage
            banco={banco}
            plan={sesion.plan}
            onReplanificar={(respuestas) => {
              if (sesion.muestra) return sesion.plan;
              try {
                return replanificarPrueba3Empaquetada(sesion.plan, respuestas);
              } catch {
                return sesion.plan;
              }
            }}
            onTerminar={(respuestas) => terminar(persona, sesion, respuestas)}
          />
        </>
      );
    }
    case 'resultado':
      return (
        <ResultadoPage
          resultado={vista.resultado}
          onVerEquipo={() => ir({ tipo: 'equipo' })}
          onBorrarMisResultados={() => {
            void repoLocal.deletePerson(vista.resultado.persona.id).finally(() => ir({ tipo: 'portada' }));
          }}
        />
      );
    case 'equipo':
      return (
        <>
          <EquipoPage repositorio={repoEquipo} verificarFrase={esFraseMaestra} />
          <nav className={estilos.pie} aria-label="Otras vistas">
            <a href="./" className={estilos.enlace} onClick={(e) => { e.preventDefault(); ir({ tipo: 'portada' }); }}>
              Volver al cáliz
            </a>
          </nav>
        </>
      );
  }
}
