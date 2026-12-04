import { z } from 'zod';

/**
 * Modelo de datos del banco de escenarios (spec §3). Zod es la fuente de verdad;
 * `npm run bank:schema` genera `bank/schema.json` con `z.toJSONSchema()`.
 *
 * Este archivo valida la FORMA. Las reglas que cruzan nodos (caminos, cobertura,
 * mezcla de formatos, duración…) viven en el validador del banco.
 */

export const COMPETENCIAS = [
  'ai',
  'data_eng',
  'data_sci',
  'product_eng',
  'platform',
  'product_mgmt',
  'research',
] as const;

export const CompetenciaSchema = z.enum(COMPETENCIAS);
export type Competencia = z.infer<typeof CompetenciaSchema>;

/** Nombres visibles, en inglés tal cual la presentación del equipo (spec §6). */
export const NOMBRE_COMPETENCIA: Readonly<Record<Competencia, string>> = {
  ai: 'AI Engineering',
  data_eng: 'Data Engineering',
  data_sci: 'Data Science & Analytics',
  product_eng: 'Digital Product Engineering',
  platform: 'Platform Engineering',
  product_mgmt: 'Product Design & Management',
  research: 'Applied Research',
};

export const NivelSchema = z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]);
export type Nivel = z.infer<typeof NivelSchema>;

export const TIPOS_INTERACCION = [
  'eleccion_unica',
  'elegir_k',
  'ordenar',
  'presupuesto',
  'zona',
  'mejor_peor',
  'secuenciar',
  'conectar',
  'armar',
  'insertar',
] as const;
export const TipoInteraccionSchema = z.enum(TIPOS_INTERACCION);
export type TipoInteraccion = z.infer<typeof TipoInteraccionSchema>;

const Id = z.string().regex(/^[a-z0-9]+(?:[-_][a-z0-9]+)*$/, 'id en kebab/snake case, minúsculas');
const Semver = z.string().regex(/^\d+\.\d+\.\d+$/, 'versión semver');
const Texto = z.string().trim().min(1);

/**
 * Pesos parciales: solo se escriben los distintos de 0. Exactamente uno vale 1 (la lente)
 * y los demás valen 0,5 o menos (R3). El "solo dentro de competencias_objetivo" se valida
 * en el escenario.
 */
export const PesosSchema = z
  .partialRecord(CompetenciaSchema, z.number().min(0).max(1))
  .refine((p) => Object.values(p).filter((w) => w === 1).length === 1, {
    message: 'exactamente un peso debe valer 1 (la lente)',
  })
  .refine((p) => Object.values(p).every((w) => w === 1 || w <= 0.5), {
    message: 'los pesos secundarios valen 0,5 o menos',
  });
export type Pesos = z.infer<typeof PesosSchema>;

export const OpcionSchema = z.strictObject({
  id: Id,
  texto: Texto.max(160),
  pesos: PesosSchema,
  nivel: NivelSchema,
  /** Ramificación: solo en eleccion_unica, zona, insertar y mejor_peor (según la «mejor»). */
  siguiente_nodo: Id.optional(),
  /** Una línea lúdica que comenta la lente, nunca la calidad (R6). */
  feedback: Texto.max(140),
  /** Razón experta, para el informe y la revisión; no se muestra durante el juego. */
  justificacion: Texto,
});
export type Opcion = z.infer<typeof OpcionSchema>;

/**
 * Diagrama de la interacción `zona`. Se dibuja en SVG desde datos, sin assets externos,
 * y cada caja clicable es un botón accesible por teclado. (Sustituye a `asset` + `forma`
 * del borrador v0.1: no hay imágenes de terceros y la CSP no cambia.)
 */
export const DiagramaSchema = z.strictObject({
  ancho: z.number().int().positive(),
  alto: z.number().int().positive(),
  cajas: z
    .array(
      z.strictObject({
        id: Id,
        etiqueta: Texto.max(40),
        x: z.number(),
        y: z.number(),
        w: z.number().positive(),
        h: z.number().positive(),
        /** Opción a la que corresponde si la caja es una zona clicable. */
        opcion_id: Id.optional(),
      }),
    )
    .min(2),
  flechas: z.array(z.strictObject({ de: Id, a: Id, etiqueta: Texto.max(24).optional() })).default([]),
});
export type Diagrama = z.infer<typeof DiagramaSchema>;

/**
 * Columna derecha de `conectar`: los destinos a los que se une cada opción (síntoma → causa,
 * componente → responsabilidad…). Etiquetas cortas: caben en una columna de 360 px.
 */
export const DestinoSchema = z.strictObject({
  id: Id,
  etiqueta: Texto.max(32),
});
export type Destino = z.infer<typeof DestinoSchema>;

/**
 * Paso de un flujo lineal (pipeline) para `armar` e `insertar`. Se dibuja en HTML, no en SVG:
 * en horizontal en pantallas anchas y en vertical en el móvil, siempre legible.
 *
 * - Paso fijo: lleva `etiqueta`.
 * - `armar`: un paso con `clave` es un HUECO (sin etiqueta); `clave` es el id de la pieza
 *   (opción) que va ahí según la clave experta.
 * - `insertar`: `opcion_id` marca que meter la pieza JUSTO DESPUÉS de este paso es esa opción.
 */
export const PasoFlujoSchema = z.strictObject({
  id: Id,
  etiqueta: Texto.max(32).optional(),
  clave: Id.optional(),
  opcion_id: Id.optional(),
});
export type PasoFlujo = z.infer<typeof PasoFlujoSchema>;

/** Tipos con clave experta: la evidencia es del nodo (lente fija, pesos idénticos). */
export const TIPOS_CON_CLAVE: ReadonlySet<TipoInteraccion> = new Set<TipoInteraccion>(['ordenar', 'secuenciar', 'conectar', 'armar']);

/** Tipos que ramifican por opción: eleccion_unica, zona, insertar y mejor_peor (según la «mejor»). */
export const TIPOS_QUE_RAMIFICAN: ReadonlySet<TipoInteraccion> = new Set<TipoInteraccion>(['eleccion_unica', 'zona', 'insertar', 'mejor_peor']);

/** Huecos de un nodo `armar`, en el orden del flujo. */
export function huecosDe(n: { flujo?: PasoFlujo[] | undefined }): (PasoFlujo & { clave: string })[] {
  return (n.flujo ?? []).filter((p): p is PasoFlujo & { clave: string } => p.clave !== undefined);
}

export const NodoSchema = z
  .strictObject({
    id: Id,
    tipo_interaccion: TipoInteraccionSchema,
    enunciado: Texto.max(220),
    opciones: z.array(OpcionSchema).min(3).max(6),
    /** elegir_k: cuántas se eligen (por defecto 2). */
    k: z.number().int().min(2).max(3).optional(),
    /** presupuesto: puntos a repartir (por defecto 10). */
    presupuesto: z.number().int().min(5).max(20).optional(),
    /** secuenciar: obligatoria. ordenar: por defecto, nivel descendente. Ids de opción. */
    clave_orden: z.array(Id).optional(),
    diagrama: DiagramaSchema.optional(),
    /** conectar: columna derecha (2–5 destinos). */
    destinos: z.array(DestinoSchema).min(2).max(5).optional(),
    /** conectar: clave experta, id de opción → id de destino. Varias opciones pueden ir al mismo destino. */
    clave_conexion: z.record(Id, Id).optional(),
    /** armar e insertar: flujo lineal de 3 a 7 pasos. */
    flujo: z.array(PasoFlujoSchema).min(3).max(7).optional(),
    /** insertar: la pieza que se mete en el flujo (p. ej. «Quality check»). */
    pieza: Texto.max(32).optional(),
    siguiente_nodo: Id.optional(),
    requiere_validacion_experto: z.boolean().optional(),
  })
  .superRefine((n, ctx) => {
    const ids = n.opciones.map((o) => o.id);
    if (new Set(ids).size !== ids.length) ctx.addIssue({ code: 'custom', message: 'ids de opción repetidos' });

    const t = n.tipo_interaccion;
    const ramifica = TIPOS_QUE_RAMIFICAN.has(t);
    if (!ramifica && n.opciones.some((o) => o.siguiente_nodo)) {
      ctx.addIssue({ code: 'custom', message: `${n.tipo_interaccion} no ramifica por opción; usa siguiente_nodo del nodo` });
    }
    if (n.tipo_interaccion === 'elegir_k' && (n.k ?? 2) >= n.opciones.length) {
      ctx.addIssue({ code: 'custom', message: 'k debe ser menor que el número de opciones' });
    }
    if (n.tipo_interaccion === 'secuenciar' && !n.clave_orden) {
      ctx.addIssue({ code: 'custom', message: 'secuenciar exige clave_orden' });
    }
    if (n.clave_orden) {
      const ok = n.clave_orden.length === ids.length && n.clave_orden.every((id) => ids.includes(id));
      if (!ok) ctx.addIssue({ code: 'custom', message: 'clave_orden debe ser una permutación de las opciones' });
    }
    if (n.tipo_interaccion === 'zona') {
      if (!n.diagrama) {
        ctx.addIssue({ code: 'custom', message: 'zona exige diagrama' });
      } else {
        const zonas = n.diagrama.cajas.filter((c) => c.opcion_id).map((c) => c.opcion_id);
        if (zonas.length !== ids.length || !ids.every((id) => zonas.includes(id))) {
          ctx.addIssue({ code: 'custom', message: 'cada opción debe tener exactamente una caja en el diagrama' });
        }
      }
    }
    if (TIPOS_CON_CLAVE.has(t)) {
      // Lente fija con pesos idénticos: la evidencia es del nodo, no de cada opción (spec §3).
      const firma = (o: Opcion) => JSON.stringify(Object.entries(o.pesos).sort());
      const primera = n.opciones[0];
      if (primera && !n.opciones.every((o) => firma(o) === firma(primera))) {
        ctx.addIssue({ code: 'custom', message: `${t} exige pesos idénticos en todas las opciones` });
      }
    }

    // Campos propios de los tipos nuevos: solo en su tipo.
    const soloEn: [keyof typeof n, readonly TipoInteraccion[]][] = [
      ['destinos', ['conectar']],
      ['clave_conexion', ['conectar']],
      ['flujo', ['armar', 'insertar']],
      ['pieza', ['insertar']],
    ];
    for (const [campo, tipos] of soloEn) {
      if (n[campo] !== undefined && !tipos.includes(t)) ctx.addIssue({ code: 'custom', message: `${String(campo)} solo aplica a ${tipos.join(' e ')}` });
    }

    if (t === 'conectar') {
      if (!n.destinos || !n.clave_conexion) {
        ctx.addIssue({ code: 'custom', message: 'conectar exige destinos y clave_conexion' });
      } else {
        const destinos = n.destinos.map((d) => d.id);
        if (new Set(destinos).size !== destinos.length) ctx.addIssue({ code: 'custom', message: 'ids de destino repetidos' });
        const clave = n.clave_conexion;
        const claves = Object.keys(clave);
        if (claves.length !== ids.length || !ids.every((id) => id in clave)) {
          ctx.addIssue({ code: 'custom', message: 'clave_conexion debe dar un destino a cada opción' });
        }
        const malos = Object.values(clave).filter((d) => !destinos.includes(d));
        if (malos.length) ctx.addIssue({ code: 'custom', message: `clave_conexion apunta a destinos inexistentes: ${malos.join(', ')}` });
        if (new Set(Object.values(clave)).size < 2) ctx.addIssue({ code: 'custom', message: 'clave_conexion debe usar al menos 2 destinos' });
      }
    }

    if (t === 'armar' || t === 'insertar') {
      if (!n.flujo) {
        ctx.addIssue({ code: 'custom', message: `${t} exige flujo` });
        return;
      }
      const pasos = n.flujo.map((p) => p.id);
      if (new Set(pasos).size !== pasos.length) ctx.addIssue({ code: 'custom', message: 'ids de paso repetidos en el flujo' });
      if (t === 'armar') {
        const huecos = huecosDe(n);
        if (huecos.length < 2 || huecos.length > 4) ctx.addIssue({ code: 'custom', message: 'armar necesita entre 2 y 4 huecos (pasos con clave)' });
        if (n.opciones.length < huecos.length) ctx.addIssue({ code: 'custom', message: 'armar necesita al menos tantas piezas (opciones) como huecos' });
        const claves = huecos.map((h) => h.clave);
        if (new Set(claves).size !== claves.length) ctx.addIssue({ code: 'custom', message: 'dos huecos no pueden tener la misma pieza en la clave' });
        for (const c of claves) if (!ids.includes(c)) ctx.addIssue({ code: 'custom', message: `la clave ${c} no es una opción` });
        for (const p of n.flujo) {
          if (p.opcion_id) ctx.addIssue({ code: 'custom', message: `${p.id}: opcion_id solo aplica a insertar` });
          if (p.clave && p.etiqueta) ctx.addIssue({ code: 'custom', message: `${p.id}: un hueco no lleva etiqueta (delataría la pieza)` });
          if (!p.clave && !p.etiqueta) ctx.addIssue({ code: 'custom', message: `${p.id}: un paso fijo necesita etiqueta` });
        }
      } else {
        if (!n.pieza) ctx.addIssue({ code: 'custom', message: 'insertar exige pieza' });
        for (const p of n.flujo) {
          if (p.clave) ctx.addIssue({ code: 'custom', message: `${p.id}: clave solo aplica a armar` });
          if (!p.etiqueta) ctx.addIssue({ code: 'custom', message: `${p.id}: cada paso de insertar necesita etiqueta` });
        }
        const puntos = n.flujo.filter((p) => p.opcion_id).map((p) => p.opcion_id);
        if (puntos.length !== ids.length || !ids.every((id) => puntos.includes(id))) {
          ctx.addIssue({ code: 'custom', message: 'cada opción debe marcar exactamente un punto del flujo (opcion_id)' });
        }
      }
    }
  });
export type Nodo = z.infer<typeof NodoSchema>;

export const EscenarioSchema = z
  .strictObject({
    id: Id,
    version: Semver,
    titulo: Texto.max(60),
    /** 80 palabras o menos (regla 7; el conteo lo hace el validador). */
    narrativa: Texto,
    contexto: z.enum(['cedia', 'industria']),
    /** 2–3; la primera es la principal. */
    competencias_objetivo: z.array(CompetenciaSchema).min(2).max(3),
    nodo_inicial: Id,
    nodos: z.array(NodoSchema).min(2).max(7),
    glosario: z.array(z.strictObject({ termino: Texto, definicion: Texto.max(160) })).optional(),
    requiere_validacion_experto: z.boolean(),
  })
  .superRefine((e, ctx) => {
    const objetivo = new Set(e.competencias_objetivo);
    if (objetivo.size !== e.competencias_objetivo.length) {
      ctx.addIssue({ code: 'custom', message: 'competencias_objetivo repetidas' });
    }
    const ids = e.nodos.map((n) => n.id);
    if (new Set(ids).size !== ids.length) ctx.addIssue({ code: 'custom', message: 'ids de nodo repetidos' });
    if (!ids.includes(e.nodo_inicial)) ctx.addIssue({ code: 'custom', message: 'nodo_inicial no existe' });

    for (const n of e.nodos) {
      for (const o of n.opciones) {
        for (const [c, w] of Object.entries(o.pesos)) {
          if (w > 0 && !objetivo.has(c as Competencia)) {
            ctx.addIssue({ code: 'custom', message: `${n.id}/${o.id}: peso en ${c}, fuera de competencias_objetivo` });
          }
        }
        if (o.siguiente_nodo && !ids.includes(o.siguiente_nodo)) {
          ctx.addIssue({ code: 'custom', message: `${n.id}/${o.id}: siguiente_nodo ${o.siguiente_nodo} no existe` });
        }
      }
      if (n.siguiente_nodo && !ids.includes(n.siguiente_nodo)) {
        ctx.addIssue({ code: 'custom', message: `${n.id}: siguiente_nodo ${n.siguiente_nodo} no existe` });
      }
    }
  });
export type Escenario = z.infer<typeof EscenarioSchema>;

export const BancoSchema = z.strictObject({
  version: Semver,
  escenarios: z.array(EscenarioSchema),
});
export type Banco = z.infer<typeof BancoSchema>;

/** Lente de una opción: la competencia con peso 1. */
export function lente(o: Opcion): Competencia {
  const entrada = Object.entries(o.pesos).find(([, w]) => w === 1);
  if (!entrada) throw new Error(`opción ${o.id} sin lente`);
  return entrada[0] as Competencia;
}
