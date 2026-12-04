import { Boton } from '../atoms/Boton';
import { Caliz } from '../organisms/Caliz';
import { PergaminosFlotantes } from '../organisms/PergaminosFlotantes';
import { SalonPiedra } from '../organisms/SalonPiedra';
import estilos from './PortadaPage.module.css';

/**
 * Portada del Cáliz de Skills (paso 1 de 2; el paso 2 es `EntradaPage`).
 *
 * ```tsx
 * <PortadaPage nombresPrevios={string[]} onEntrar={() => void} />
 * ```
 *
 * - `nombresPrevios`: nombres de quienes ya jugaron en este dispositivo. Flotan como
 *   pergaminos quemados (siempre como texto). Vacío → pergaminos decorativos sin nombre.
 * - `onEntrar`: la persona pulsó «Acercarse al cáliz». El padre debe montar `EntradaPage`
 *   (que mueve el foco a su título al montarse).
 *
 * Renderiza su propio `<main>` y el `<h1>`. Con `prefers-reduced-motion` no monta vuelos
 * (`data-vuelo`) ni partículas (`data-particulas`) y la llama queda quieta.
 */
type Props = { nombresPrevios: string[]; onEntrar: () => void };

export function PortadaPage({ nombresPrevios, onEntrar }: Props) {
  return (
    <main className={estilos.pagina}>
      <SalonPiedra />
      <div className={estilos.rejilla}>
        <header className={estilos.cabecera}>
          <p className={estilos.antetitulo}>CEDIA · IA + Transformación Digital</p>
          <h1 className={estilos.titulo}>
            El Cáliz <span className={estilos.de}>de</span> Skills
          </h1>
          <p className={estilos.lema}>Acércate, deja tu nombre y que la llama hable.</p>
        </header>

        <div className={estilos.escena}>
          <PergaminosFlotantes nombres={nombresPrevios} />
          <Caliz className={estilos.caliz} />
        </div>

        <section className={estilos.cuerpo} aria-labelledby="portada-que-es">
          <h2 id="portada-que-es" className="solo-lector">
            Qué es
          </h2>
          <p className={estilos.intro}>
            Es un diagnóstico orientativo de <span className={estilos.num}>7</span> skills del equipo: unos{' '}
            <span className={estilos.num}>10</span> minutos y <span className={estilos.num}>14</span> decisiones dentro
            de escenarios. No es un examen ni hay ranking, así que aquí nadie compite contra nadie. Al final, el cáliz te
            entrega una carta de stats con tu lente natural y tu próximo hechizo.
          </p>
          <ul className={estilos.datos} aria-label="En resumen">
            <li>
              <span className={estilos.cifra}>≈10</span> minutos
            </li>
            <li>
              <span className={estilos.cifra}>14</span> decisiones
            </li>
            <li>
              <span className={estilos.cifra}>7</span> skills
            </li>
          </ul>
          <Boton className={estilos.cta} onClick={onEntrar}>
            Acercarse al cáliz
            <svg className={estilos.flecha} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Boton>
        </section>
      </div>
    </main>
  );
}
