import type { Banco } from '../domain/bank.schema';
import { normalizarResultado } from '../domain/resultado.schema';
import type { ResultadoSesion, ResultsRepository } from '../domain/tipos';
import type { ResultadoCrudo } from './resultadosEmpaquetados';

/**
 * Adaptadores del puerto `ResultsRepository` (spec §5, §7). Todo resultado que entra
 * (guardado, importado, leído del almacenamiento o del repo) pasa por
 * `normalizarResultado`: se valida con Zod y SE RE-PUNTÚA desde las respuestas.
 */

export type InformeImportacion = Awaited<ReturnType<ResultsRepository['importBundle']>>;

/** Clave de duplicado: misma persona y misma hora de fin. */
export const claveResultado = (r: ResultadoSesion) => `${r.persona.id}|${r.terminado_en}`;

const porFin = (a: ResultadoSesion, b: ResultadoSesion) => a.terminado_en.localeCompare(b.terminado_en);

/** El último resultado de cada persona, en orden alfabético por nombre (sin ranking). */
export function ultimoPorPersona(resultados: readonly ResultadoSesion[]): ResultadoSesion[] {
  const ultimo = new Map<string, ResultadoSesion>();
  for (const r of resultados) {
    const previo = ultimo.get(r.persona.id);
    if (!previo || porFin(previo, r) < 0) ultimo.set(r.persona.id, r);
  }
  return [...ultimo.values()].sort(
    (a, b) => a.persona.nombre.localeCompare(b.persona.nombre, 'es', { sensitivity: 'base' }) || a.persona.id.localeCompare(b.persona.id),
  );
}

/** Une listas sin duplicados (gana la primera aparición). */
export function deduplicar(...listas: readonly (readonly ResultadoSesion[])[]): ResultadoSesion[] {
  const vistos = new Set<string>();
  const salida: ResultadoSesion[] = [];
  for (const r of listas.flat()) {
    const k = claveResultado(r);
    if (vistos.has(k)) continue;
    vistos.add(k);
    salida.push(r);
  }
  return salida;
}

/** Elementos de un paquete importado: un resultado, un arreglo o `{ resultados: [...] }`. */
export function elementosDelPaquete(json: unknown): unknown[] {
  if (Array.isArray(json)) return json;
  if (typeof json === 'object' && json !== null && 'resultados' in json && Array.isArray(json.resultados)) return json.resultados;
  return [json];
}

/** Valida y re-puntúa una lista; devuelve los aceptados y los motivos de rechazo. */
export function procesarElementos(
  banco: Banco,
  elementos: readonly ResultadoCrudo[],
): { aceptados: ResultadoSesion[]; rechazados: string[] } {
  const aceptados: ResultadoSesion[] = [];
  const rechazados: string[] = [];
  for (const { origen, dato } of elementos) {
    const n = normalizarResultado(banco, dato);
    if (n.ok) aceptados.push(n.resultado);
    else rechazados.push(`${origen}: ${n.motivo}`);
  }
  return { aceptados, rechazados };
}

export function exportarJson(resultados: readonly ResultadoSesion[]): Blob {
  return new Blob([`${JSON.stringify(resultados, null, 2)}\n`], { type: 'application/json' });
}

function guardarUno(banco: Banco, r: ResultadoSesion): ResultadoSesion {
  const n = normalizarResultado(banco, r);
  if (!n.ok) throw new Error(`resultado inválido: ${n.motivo}`);
  return n.resultado;
}

/** Base con la lógica común; las subclases deciden dónde viven los datos. */
abstract class RepositorioLista implements ResultsRepository {
  constructor(protected readonly banco: Banco) {}

  protected abstract leer(): ResultadoSesion[];
  protected abstract escribir(resultados: ResultadoSesion[]): void;

  async save(r: ResultadoSesion): Promise<void> {
    const n = guardarUno(this.banco, r);
    this.escribir(deduplicar([n], this.leer()));
  }

  async listByPerson(personaId: string): Promise<ResultadoSesion[]> {
    return this.leer()
      .filter((r) => r.persona.id === personaId)
      .sort(porFin);
  }

  async listTeam(): Promise<ResultadoSesion[]> {
    return ultimoPorPersona(this.leer());
  }

  async importBundle(json: unknown): Promise<InformeImportacion> {
    const elementos = elementosDelPaquete(json).map((dato, i) => ({ origen: `elemento ${i}`, dato }));
    const { aceptados, rechazados } = procesarElementos(this.banco, elementos);
    const actuales = this.leer();
    const claves = new Set(actuales.map(claveResultado));
    const nuevos: ResultadoSesion[] = [];
    for (const r of aceptados) {
      if (claves.has(claveResultado(r))) {
        rechazados.push(`${r.persona.nombre} (${r.terminado_en}): ya estaba`);
        continue;
      }
      claves.add(claveResultado(r));
      nuevos.push(r);
    }
    if (nuevos.length) this.escribir([...actuales, ...nuevos]);
    return { importados: nuevos.length, rechazados };
  }

  async exportAll(): Promise<Blob> {
    return exportarJson([...this.leer()].sort(porFin));
  }

  async deletePerson(personaId: string): Promise<void> {
    this.escribir(this.leer().filter((r) => r.persona.id !== personaId));
  }
}

/** En memoria (tests y respaldo cuando no hay almacenamiento). */
export class RepositorioEnMemoria extends RepositorioLista {
  private datos: ResultadoSesion[] = [];
  protected leer(): ResultadoSesion[] {
    return [...this.datos];
  }
  protected escribir(resultados: ResultadoSesion[]): void {
    this.datos = [...resultados];
  }
}

/** Lo mínimo de `Storage` que se usa (inyectable en tests). */
export type AlmacenamientoLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export const CLAVE_LOCAL_STORAGE = 'caliz.resultados.v1';

export class ErrorAlmacenamiento extends Error {
  override name = 'ErrorAlmacenamiento';
}

/** `localStorage` del navegador, o `null` si no está disponible (modo privado, política, Node). */
export function almacenamientoDelNavegador(): AlmacenamientoLike | null {
  try {
    const s = globalThis.localStorage;
    return s ?? null;
  } catch {
    return null;
  }
}

/**
 * `localStorage` (MVP, spec §7). Tolerante: si el almacenamiento falla al leer o trae datos
 * corruptos, se comporta como vacío y aparta una copia en `<clave>.corrupto`; los elementos
 * inválidos se descartan (ver `descartados`). Si falla al escribir, `save` rechaza con
 * `ErrorAlmacenamiento` para que la UI ofrezca descargar el JSON.
 */
export class RepositorioLocalStorage extends RepositorioLista {
  /** Motivos de los elementos descartados en la última lectura. */
  descartados: string[] = [];

  constructor(
    banco: Banco,
    private readonly almacenamiento: AlmacenamientoLike | null = almacenamientoDelNavegador(),
    private readonly clave: string = CLAVE_LOCAL_STORAGE,
  ) {
    super(banco);
  }

  protected leer(): ResultadoSesion[] {
    this.descartados = [];
    let texto: string | null;
    try {
      texto = this.almacenamiento?.getItem(this.clave) ?? null;
    } catch {
      return [];
    }
    if (texto === null) return [];
    let json: unknown;
    try {
      json = JSON.parse(texto);
    } catch {
      this.apartarCorrupto(texto);
      return [];
    }
    if (!Array.isArray(json)) {
      this.apartarCorrupto(texto);
      return [];
    }
    const { aceptados, rechazados } = procesarElementos(
      this.banco,
      json.map((dato, i) => ({ origen: `${this.clave}[${i}]`, dato })),
    );
    this.descartados = rechazados;
    return aceptados;
  }

  protected escribir(resultados: ResultadoSesion[]): void {
    if (!this.almacenamiento) throw new ErrorAlmacenamiento('no hay almacenamiento local disponible en este navegador');
    try {
      this.almacenamiento.setItem(this.clave, JSON.stringify(resultados));
    } catch (e) {
      throw new ErrorAlmacenamiento(`no se pudo guardar en este navegador: ${(e as Error).message}`);
    }
  }

  private apartarCorrupto(texto: string): void {
    try {
      this.almacenamiento?.setItem(`${this.clave}.corrupto`, texto);
    } catch {
      // Sin espacio para la copia: se ignora; la lectura sigue como vacía.
    }
  }
}

export interface OpcionesEquipo {
  /** Guardar en el repositorio local lo que se importa (por defecto, sí). */
  persistirImportados?: boolean;
}

/**
 * Vista de equipo (spec §7): une el repositorio local, los resultados empaquetados del
 * repo y los importados; quita duplicados por (persona.id, terminado_en) y re-puntúa todo.
 * Los empaquetados no se pueden borrar desde el navegador: `deletePerson` los oculta en
 * esta sesión; para suprimirlos hay que quitar el archivo de `resultados/`.
 */
export class RepositorioEquipo implements ResultsRepository {
  /** Motivos de rechazo de los resultados empaquetados. */
  readonly rechazadosEmpaquetados: string[];
  private readonly empaquetados: ResultadoSesion[];
  private importados: ResultadoSesion[] = [];
  private readonly ocultos = new Set<string>();
  private readonly persistir: boolean;

  constructor(
    private readonly banco: Banco,
    private readonly local: ResultsRepository,
    empaquetados: readonly ResultadoCrudo[] = [],
    opciones: OpcionesEquipo = {},
  ) {
    const { aceptados, rechazados } = procesarElementos(banco, empaquetados);
    this.empaquetados = aceptados;
    this.rechazadosEmpaquetados = rechazados;
    this.persistir = opciones.persistirImportados ?? true;
  }

  private async todos(): Promise<ResultadoSesion[]> {
    const locales = await this.local.listTeam().then(async (equipo) => {
      // listTeam da el último por persona; para el historial completo se pide por persona.
      const listas = await Promise.all(equipo.map((r) => this.local.listByPerson(r.persona.id)));
      return listas.flat();
    });
    // Re-puntúa también lo local: el repositorio inyectado podría no hacerlo.
    const { aceptados } = procesarElementos(this.banco, locales.map((dato, i) => ({ origen: `local[${i}]`, dato })));
    return deduplicar(aceptados, this.empaquetados, this.importados).filter((r) => !this.ocultos.has(r.persona.id));
  }

  async save(r: ResultadoSesion): Promise<void> {
    this.ocultos.delete(r.persona.id);
    await this.local.save(r);
  }

  async listByPerson(personaId: string): Promise<ResultadoSesion[]> {
    return (await this.todos()).filter((r) => r.persona.id === personaId).sort(porFin);
  }

  async listTeam(): Promise<ResultadoSesion[]> {
    return ultimoPorPersona(await this.todos());
  }

  async importBundle(json: unknown): Promise<InformeImportacion> {
    const elementos = elementosDelPaquete(json).map((dato, i) => ({ origen: `elemento ${i}`, dato }));
    const { aceptados, rechazados } = procesarElementos(this.banco, elementos);
    const claves = new Set((await this.todos()).map(claveResultado));
    let importados = 0;
    for (const r of aceptados) {
      const k = claveResultado(r);
      if (claves.has(k)) {
        rechazados.push(`${r.persona.nombre} (${r.terminado_en}): ya estaba`);
        continue;
      }
      claves.add(k);
      this.ocultos.delete(r.persona.id);
      if (this.persistir) {
        try {
          await this.local.save(r);
        } catch {
          this.importados.push(r); // sin almacenamiento: queda en memoria esta sesión
        }
      } else {
        this.importados.push(r);
      }
      importados++;
    }
    return { importados, rechazados };
  }

  async exportAll(): Promise<Blob> {
    return exportarJson((await this.todos()).sort(porFin));
  }

  async deletePerson(personaId: string): Promise<void> {
    await this.local.deletePerson(personaId);
    this.importados = this.importados.filter((r) => r.persona.id !== personaId);
    if (this.empaquetados.some((r) => r.persona.id === personaId)) this.ocultos.add(personaId);
  }
}
