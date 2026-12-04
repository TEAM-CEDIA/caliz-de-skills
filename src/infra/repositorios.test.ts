import { describe, expect, it } from 'vitest';
import { generarBancoSintetico } from '../domain/__fixtures__/bancoSintetico';
import { personaId } from '../domain/identidad';
import { mulberry32 } from '../domain/prng';
import { construirResultado } from '../domain/resultado.schema';
import { simularSesion } from '../domain/simulacion';
import type { ResultadoSesion } from '../domain/tipos';
import {
  CLAVE_LOCAL_STORAGE,
  ErrorAlmacenamiento,
  RepositorioEnMemoria,
  RepositorioEquipo,
  RepositorioLocalStorage,
  type AlmacenamientoLike,
} from './repositorios';
import { aplanarResultados } from './resultadosEmpaquetados';

const banco = generarBancoSintetico();

async function resultado(nombre: string, minuto: number): Promise<ResultadoSesion> {
  const { respuestas } = simularSesion(banco, minuto, mulberry32(minuto));
  return construirResultado(banco, {
    persona: { id: await personaId(nombre), nombre },
    aviso_version: '1',
    semilla: minuto,
    iniciado_en: '2026-12-04T09:00:00.000Z',
    terminado_en: `2026-12-04T10:${String(minuto).padStart(2, '0')}:00.000Z`,
    respuestas,
  });
}

class AlmacenMemoria implements AlmacenamientoLike {
  datos = new Map<string, string>();
  falla = false;
  getItem(k: string) {
    if (this.falla) throw new Error('SecurityError');
    return this.datos.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    if (this.falla) throw new Error('QuotaExceededError');
    this.datos.set(k, v);
  }
  removeItem(k: string) {
    this.datos.delete(k);
  }
}

describe.each([
  ['InMemory', () => new RepositorioEnMemoria(banco)],
  ['LocalStorage', () => new RepositorioLocalStorage(banco, new AlmacenMemoria())],
])('%s', (_, crear) => {
  it('guarda, lista por persona, lista el equipo (último por persona) y borra', async () => {
    const repo = crear();
    const a1 = await resultado('Ana', 1);
    const a2 = await resultado('ana', 5);
    const b = await resultado('Bruno', 3);
    await repo.save(a2);
    await repo.save(a1);
    await repo.save(b);
    await repo.save(a1); // duplicado
    expect(await repo.listByPerson(a1.persona.id)).toEqual([a1, a2]);
    expect((await repo.listTeam()).map((r) => r.terminado_en)).toEqual([a2.terminado_en, b.terminado_en]);
    await repo.deletePerson(a1.persona.id);
    expect(await repo.listTeam()).toEqual([b]);
  });

  it('importa re-puntuando, rechaza inválidos con motivo y exporta JSON', async () => {
    const repo = crear();
    const a = await resultado('Ana', 1);
    const trucado = { ...structuredClone(a), terminado_en: '2026-12-04T11:00:00.000Z', puntajes: 'falso' };
    const informe = await repo.importBundle([trucado, { schema: 'x' }, a]);
    expect(informe.importados).toBe(2);
    expect(informe.rechazados).toHaveLength(1);
    expect(informe.rechazados[0]).toMatch(/^elemento 1:/);
    const lista = await repo.listByPerson(a.persona.id);
    expect(lista[1]?.puntajes).toEqual(a.puntajes);
    const otra = await repo.importBundle(a);
    expect(otra).toEqual({ importados: 0, rechazados: [expect.stringMatching(/ya estaba/)] });
    const blob = await repo.exportAll();
    expect(blob.type).toBe('application/json');
    expect(JSON.parse(await blob.text())).toEqual(lista);
  });
});

describe('LocalStorage tolerante', () => {
  it('usa la clave caliz.resultados.v1 y lee como vacío los datos corruptos, apartándolos', async () => {
    const almacen = new AlmacenMemoria();
    almacen.setItem(CLAVE_LOCAL_STORAGE, '{no es json');
    const repo = new RepositorioLocalStorage(banco, almacen);
    expect(await repo.listTeam()).toEqual([]);
    expect(almacen.getItem(`${CLAVE_LOCAL_STORAGE}.corrupto`)).toBe('{no es json');
    const a = await resultado('Ana', 1);
    await repo.save(a);
    expect(JSON.parse(almacen.getItem(CLAVE_LOCAL_STORAGE) ?? '')).toEqual([a]);
  });

  it('descarta elementos inválidos y sobrevive a excepciones del almacenamiento', async () => {
    const almacen = new AlmacenMemoria();
    const a = await resultado('Ana', 1);
    almacen.setItem(CLAVE_LOCAL_STORAGE, JSON.stringify([a, { basura: true }]));
    const repo = new RepositorioLocalStorage(banco, almacen);
    expect(await repo.listTeam()).toEqual([a]);
    expect(repo.descartados).toHaveLength(1);
    almacen.falla = true;
    expect(await repo.listTeam()).toEqual([]);
    await expect(repo.save(a)).rejects.toBeInstanceOf(ErrorAlmacenamiento);
    await expect(new RepositorioLocalStorage(banco, null).save(a)).rejects.toBeInstanceOf(ErrorAlmacenamiento);
  });
});

describe('RepositorioEquipo', () => {
  it('une local + empaquetados + importados, deduplica, re-puntúa y ordena alfabéticamente', async () => {
    const local = new RepositorioEnMemoria(banco);
    const a = await resultado('Zoe', 1);
    const b = await resultado('Bruno', 2);
    const c = await resultado('Carla', 3);
    await local.save(a);
    const empaquetados = aplanarResultados({
      '../../resultados/equipo.json': [b, { ...structuredClone(a), puntajes: null }],
      '../../resultados/roto.json': { schema: 'caliz.resultado/v1' },
    });
    const equipo = new RepositorioEquipo(banco, local, empaquetados, { persistirImportados: false });
    expect(equipo.rechazadosEmpaquetados).toHaveLength(1);
    expect(equipo.rechazadosEmpaquetados[0]).toMatch(/^resultados\/roto\.json:/);
    expect((await equipo.importBundle({ resultados: [c, b] })).importados).toBe(1);
    expect((await equipo.listTeam()).map((r) => r.persona.nombre)).toEqual(['Bruno', 'Carla', 'Zoe']);
    expect(JSON.parse(await (await equipo.exportAll()).text())).toHaveLength(3);
    // Los empaquetados no se pueden borrar del repo, pero se ocultan.
    await equipo.deletePerson(b.persona.id);
    expect((await equipo.listTeam()).map((r) => r.persona.nombre)).toEqual(['Carla', 'Zoe']);
  });

  it('por defecto persiste lo importado en el repositorio local', async () => {
    const local = new RepositorioEnMemoria(banco);
    const equipo = new RepositorioEquipo(banco, local);
    const a = await resultado('Ana', 7);
    await equipo.importBundle([a]);
    expect(await local.listTeam()).toEqual([a]);
  });
});
