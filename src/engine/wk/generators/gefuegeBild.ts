import type { Choice, GuidedStep } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import type { Level, TaskRef } from '../../tasks/taskNumber.ts'
import { wkFigureById } from '../figures.ts'
import { type Phase, type PhaseSystem, diagramOf, stateAt, temperatureStep } from '../phaseDiagram.ts'
import { type Structure, type WrongStructure, percentText, structureAt, structureText, wrongStructure } from '../structure.ts'
import { EUTECTIC_SYSTEMS, solidName, structureCases } from './hebel.ts'
import { randCases } from './hebelWeg.ts'
import { type WkCalc, type WkGenerator, wkChoices } from './shared.ts'

// Gefügebild wählen (M5 Schritt 3b-1, docs/WERKSTOFFKUNDE.md Kapitel 5, „Gefügeschemata“; in der Klausur „Gefüge skizzieren“):
// Eine Legierung kühlt langsam ab; im Diagramm ist ein Punkt markiert. Gewählt wird das passende Gefüge im Kreis
// (engine/wk/structure.ts, Bild „wk-gf:…“); die falschen Bilder zeigen typische Fehler (WRONG_STRUCTURES). Nur erfundene
// eutektische Systeme (Regeln §3).
// - schmelze: Punkt im Feld mit Schmelze und Kristallen (wie viel ist schon kristallisiert, welche Kristalle?)
// - fest: Punkt unter der eutektischen Waagrechten (Primärkristalle und Eutektikum, mit Randlöslichkeit Ausscheidungen in den
//   Primärkristallen) bzw. im Randfeld unter der Solvus (Mischkristalle mit Ausscheidungen, kein Eutektikum)
// Vertiefung: fest unlöslich, beschriftetes Diagramm, eine Frage; Klausurniveau: alle eutektischen Systeme und jede dritte
// Aufgabe im Randfeld, unbeschriftet, beide Fragen nacheinander.

const T = String.raw
const CARDS = ['wk-hebel-gefuegebild']

// Fehlerregel je falschem Gefüge, bei Legierungen, deren Senkrechte die eutektische Waagrechte trifft
export const STRUCTURE_RULES: Readonly<Record<WrongStructure, string>> = {
  seite: 'wk-hebel-unter-ueber',
  anteile: 'wk-hebel-arme-vertauscht',
  koerner: 'wk-hebel-gf-koerner',
  schmelze: 'wk-hebel-weg-rest-erstarrt',
  // Ausscheidungen in den Primärkristallen: Die Senkrechte selbst schneidet unter T_E keine Linie mehr
  ohne: 'wk-hebel-gf-sekundaer',
  teilchen: 'wk-hebel-weg-ausscheidung-ohne',
  eutektikum: 'wk-hebel-eutektikum-zuerst',
  randfeld: 'wk-hebel-weg-randfeld',
  fest: 'wk-hebel-weg-sofort',
}
// Im Randfeld gibt es kein Eutektikum, und die Senkrechte schneidet die Solvus: dort passen andere Texte
const RAND_RULES: Partial<Record<WrongStructure, string>> = { ohne: 'wk-hebel-weg-ausscheidung', eutektikum: 'wk-hebel-weg-randfeld' }
export const structureRule = (kind: WrongStructure, rand: boolean) => (rand ? RAND_RULES[kind] : undefined) ?? STRUCTURE_RULES[kind]

const WRONG_AT: Readonly<Record<'schmelze' | 'fest', readonly WrongStructure[]>> = {
  schmelze: ['seite', 'anteile', 'eutektikum', 'fest'],
  fest: ['seite', 'anteile', 'koerner', 'schmelze', 'ohne', 'teilchen', 'randfeld'],
}

const num = (x: number) => (Number.isInteger(x) ? String(x) : String(x).replace('.', '{,}'))
const pct = (x: number) => T`${num(x)}\,\%`
const deg = (t: number) => T`${num(t)}\,^\circ\mathrm{C}`
// Anteil auf ganze Prozent mit „=“, wenn er genau so herauskommt, sonst „≈“
const approx = (w: number) => `${Math.abs(100 * w - Math.round(100 * w)) < 1e-9 ? '=' : T`\approx`} ${pct(Math.round(100 * w))}`

// ---------------------------------------------------------------- Lagen

export type BildCase = {
  readonly s: PhaseSystem
  readonly c0: number
  // Legierung, deren Senkrechte die eutektische Waagrechte trifft, oder eine im Randfeld
  readonly kind: 'eutektisch' | 'rand'
  readonly primary: Phase
  readonly hypo: boolean
  // Temperaturen im halben Raster der Achse für beide Fragen
  readonly melt: readonly number[]
  readonly solid: readonly number[]
}

// Anteile der beiden Schichten weit genug auseinander, dass „vertauscht“ im Bild deutlich anders aussieht
const MIN_SHARE_GAP = 0.3
const cache = new Map<string, readonly BildCase[]>()

export function bildCases(s: PhaseSystem): readonly BildCase[] {
  const known = cache.get(s.id)
  if (known) return known
  const d = diagramOf(s)
  const range = s.tMax - s.tMin
  const step = temperatureStep(s) / 2
  const grid: number[] = []
  for (let t = s.tMin + step; t < s.tMax; t += step) grid.push(t)
  // Punkt im Bild nicht auf und nicht zu nah an einer Linie
  const clear = (c0: number, t: number) => [t - 0.03 * range, t, t + 0.03 * range].every((x) => stateAt(d, c0, x)?.field.id === stateAt(d, c0, t)?.field.id) && wkFigureById(`wk-zd:${s.id},p${c0}@${t}`) !== undefined
  const out: BildCase[] = []
  const add = (c0: number, kind: BildCase['kind'], primary: Phase, hypo: boolean, solidOk: (t: number, st: Structure) => boolean) => {
    const melt = grid.filter((t) => {
      const st = structureAt(d, c0, t)
      if (!st || st.layers.length !== 2 || st.layers[1].fill.kind !== 'melt' || !clear(c0, t)) return false
      const w = st.layers[0].share
      return w >= 0.15 && w <= 0.85
    })
    const solid = grid.filter((t) => {
      const st = structureAt(d, c0, t)
      return st !== null && clear(c0, t) && solidOk(t, st)
    })
    if (melt.length > 0 && solid.length > 0) out.push({ s, c0, kind, primary, hypo, melt, solid })
  }
  for (const sc of structureCases(s)) {
    // unter T_E
    add(sc.c0, 'eutektisch', sc.primary, sc.hypo, (t, st) => t < s.tMin + 0.9 * (('tE' in s ? s.tE : s.tMax) - s.tMin) && st.layers.length === 2)
  }
  const seen = new Set<number>()
  for (const pc of randCases(s)) {
    if (pc.kind !== 'rand' || seen.has(pc.c0)) continue
    seen.add(pc.c0)
    // unter der Solvus mit sichtbaren Ausscheidungen
    add(pc.c0, 'rand', pc.primary, pc.primary.id === 'alpha', (_t, st) => st.layers.length === 1 && (st.precipitates?.share ?? 0) >= 0.03)
  }
  cache.set(s.id, out)
  return out
}

// ---------------------------------------------------------------- Frage

export const structureFigureId = (s: PhaseSystem, c0: number, t: number, wrong?: WrongStructure) => [`wk-gf:${s.id}`, `c${c0}@${t}`, ...(wrong ? [`f-${wrong}`] : [])].join(',')

// Antworten: das richtige Gefüge und die falschen, die es hier gibt und die anders aussehen (andere Beschreibung)
function structureChoices(rng: Rng, bc: BildCase, t: number, stage: 'schmelze' | 'fest', focus?: string): Choice[] {
  const d = diagramOf(bc.s)
  const truth = structureAt(d, bc.c0, t)!
  const figures = new Map<string, string>([[structureText(truth), structureFigureId(bc.s, bc.c0, t)]])
  // Anteile vertauscht nur, wenn die beiden Schichten deutlich verschieden groß sind (sonst sähe das Bild fast gleich aus)
  const kinds = WRONG_AT[stage].filter((kind) => kind !== 'anteile' || (truth.layers.length === 2 && Math.abs(2 * truth.layers[0].share - 1) >= MIN_SHARE_GAP))
  const wrong = kinds.flatMap((kind) => {
    const st = wrongStructure(d, bc.c0, t, kind)
    if (!st) return []
    const text = structureText(st)
    if (!figures.has(text)) figures.set(text, structureFigureId(bc.s, bc.c0, t, kind))
    return [{ rule: structureRule(kind, bc.kind === 'rand'), key: text, content: text }]
  })
  const text = structureText(truth)
  return wkChoices(rng, { key: text, content: text }, wrong, focus).map((c) => ({ ...c, figure: figures.get(c.content) }))
}

function meltStep(rng: Rng, bc: BildCase, t: number, figure: string, focus?: string): GuidedStep {
  const d = diagramOf(bc.s)
  const st = stateAt(d, bc.c0, t)!
  const [x, melt] = st.phases[0].phase.id === 'S' ? [st.phases[1], st.phases[0]] : [st.phases[0], st.phases[1]]
  const [cx, cs] = [Math.round(x.c), Math.round(melt.c)]
  return {
    id: 'schmelze',
    title: 'Gefüge in der Schmelze',
    question: T`Welches Gefüge hat die Legierung bei $T = ${deg(t)}$?`,
    choices: structureChoices(rng, bc, t, 'schmelze', focus),
    hint: 'In welchem Feld liegt der Punkt? Der Hebel auf der Konode sagt, wie viel schon kristallisiert ist.',
    explanation: {
      detailed: T`Der Punkt liegt im Feld $${st.field.latex}$: ${solidName(x.phase)} wachsen in der Restschmelze. Die Konode reicht von etwa $${pct(cx)}$ (Kristalle, $c_{${x.phase.latex}}$) bis etwa $${pct(cs)}$ (Schmelze, $c_S$). Über Kreuz gehört zu den Kristallen der Arm zur Schmelze hin: $w_{${x.phase.latex}} = ${cs > cx ? T`\frac{c_S - c_0}{c_S - c_{${x.phase.latex}}}` : T`\frac{c_0 - c_S}{c_{${x.phase.latex}} - c_S}`} \approx ${pct(Math.round(100 * x.w))}$.`,
      short: `Etwa ${percentText(x.w)} ${solidName(x.phase)} in der Restschmelze.`,
    },
    cards: CARDS,
    figure,
  }
}

function solidStep(rng: Rng, bc: BildCase, t: number, figure: string, focus?: string): GuidedStep {
  const s = bc.s
  const d = diagramOf(s)
  const st = structureAt(d, bc.c0, t)!
  const p = bc.primary
  let detailed: string
  if (bc.kind === 'rand') {
    const other = st.precipitates!.phase
    detailed = `Die Senkrechte trifft die eutektische Waagrechte nicht: Die Legierung ist an der Solidus ganz zu ${p.name}n erstarrt, ohne Eutektikum. Unter der Solvus kann ${p.symbol} weniger lösen, und ${other.symbol} scheidet sich als feine Teilchen aus; bei dieser Temperatur sind es etwa ${percentText(st.precipitates!.share)}.`
  } else {
    const [lo, hi] = s.type === 'eutecticSolubility' ? [s.alphaMax, s.betaMax] : [0, 100]
    const cE = 'cE' in s ? s.cE : 0
    const formula = bc.hypo ? T`w_\text{prim} = \frac{${num(cE)} - ${num(bc.c0)}}{${num(cE)} - ${num(lo)}}` : T`w_\text{prim} = \frac{${num(bc.c0)} - ${num(cE)}}{${num(hi)} - ${num(cE)}}`
    const prec = st.precipitates
      ? ` Unter der eutektischen Temperatur kann ${p.symbol} weniger lösen (Solvus): In den Primärkristallen scheiden sich feine ${st.precipitates.phase.symbol}-Teilchen aus.`
      : s.type === 'eutectic'
        ? ' Weil sich A und B im Festen nicht lösen, ändert sich darunter nichts mehr.'
        : ''
    detailed = T`Die Legierung ist ${bc.hypo ? 'untereutektisch' : 'übereutektisch'} ($c_0 ${bc.hypo ? '<' : '>'} c_E = ${pct(cE)}$): Zuerst wachsen primäre ${solidName(p)}, die Restschmelze erstarrt auf der Waagrechten als Eutektikum, einem feinen Gemenge aus beiden Phasen (Streifen, Lamellen). Gefügeanteile: $${formula} ${approx(st.layers[0].share)}$, der Rest ist Eutektikum.${prec}`
  }
  return {
    id: 'fest',
    title: 'Gefüge im Festen',
    question: T`Welches Gefüge hat die Legierung bei $T = ${deg(t)}$?`,
    choices: structureChoices(rng, bc, t, 'fest', focus),
    hint: 'Folge der Senkrechten von oben: Welche Kristalle wachsen zuerst, und trifft sie die eutektische Waagrechte? Lösen sich die Stoffe im Festen, verfolge auch die Solvus nach unten.',
    explanation: { detailed, short: `${structureText(st).replace(/^./, (c) => c.toUpperCase())}.` },
    cards: CARDS,
    figure,
  }
}

// ---------------------------------------------------------------- Aufgabe

const enough = (steps: readonly GuidedStep[]) => steps.every((x) => x.choices.length >= 3)
const shows = (steps: readonly GuidedStep[], focus: string | undefined) => !focus || steps.some((x) => x.choices.some((ch) => ch.errorRuleId === focus))
const pointFigure = (bc: BildCase, t: number, blank: boolean) => [`wk-zd:${bc.s.id}`, ...(blank ? ['leer'] : []), `p${bc.c0}@${t}`].join(',')

function bildTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): WkCalc | null {
  const exam = level === 3
  const systems = exam ? EUTECTIC_SYSTEMS : EUTECTIC_SYSTEMS.filter((s) => s.type === 'eutectic')
  const all = systems.flatMap(bildCases)
  const eutectic = all.filter((x) => x.kind === 'eutektisch')
  const rand = all.filter((x) => x.kind === 'rand')
  for (let attempt = 0; attempt < (focus ? 80 : 5); attempt++) {
    const pool = exam && rand.length > 0 && (sub === 'rand' || (sub === undefined && rng.chance(1 / 3))) ? rand : eutectic
    const keys = [...new Set(pool.map((x) => `${x.s.id}:${x.hypo}`))]
    const key = rng.pick(keys)
    const bc = rng.pick(pool.filter((x) => `${x.s.id}:${x.hypo}` === key))
    const stages: ('schmelze' | 'fest')[] = exam ? ['schmelze', 'fest'] : [sub === 'schmelze' || sub === 'fest' ? sub : rng.pick(['schmelze', 'fest'] as const)]
    const steps = stages.map((stage) => {
      const t = rng.pick(stage === 'schmelze' ? bc.melt : bc.solid)
      const figure = pointFigure(bc, t, exam)
      return stage === 'schmelze' ? meltStep(rng, bc, t, figure, focus) : solidStep(rng, bc, t, figure, focus)
    })
    if (!enough(steps) || (!shows(steps, focus) && attempt < (focus ? 79 : 4))) continue
    return { task: taskOf(ref, bc, steps, exam), form: `gefuegebild:${level}:${bc.s.id}:${bc.kind === 'rand' ? `rand-${bc.primary.id}` : bc.hypo ? 'unter' : 'ueber'}:${stages.join('+')}`, substance: bc.s.id }
  }
  return null
}

function taskOf(ref: TaskRef, bc: BildCase, steps: GuidedStep[], exam: boolean): WkCalc['task'] {
  const s = bc.s
  const cE = 'cE' in s ? s.cE : 0
  const solubility = s.type === 'eutecticSolubility' ? T`Auf der Waagrechten löst α höchstens $${pct(s.alphaMax)}$ B und β höchstens $${pct(100 - s.betaMax)}$ A.` : 'A und B lösen sich im Festen nicht ineinander.'
  const blank = exam ? ' Das Diagramm hat keine Namen der Felder und Linien.' : ''
  const cooling = `wk-ak:${s.id},c${bc.c0}${exam ? ',leer' : ''},gefuege`
  const last = steps.at(-1)!
  const withCooling = wkFigureById(cooling) !== undefined
  const resultFigure = withCooling ? cooling : last.choices.find((c) => c.correct)!.figure!
  return {
    ref,
    instruction: 'Wähle das passende Gefügebild',
    note: T`Eutektisches System mit $c_E = ${pct(cE)}$ B. ${solubility} Eine Legierung mit $c_0 = ${pct(bc.c0)}$ B kühlt langsam aus der Schmelze ab.${blank} In den Kreisen: S Schmelze, E Eutektikum, sonst die Kristalle; die Flächen entsprechen den Anteilen.`,
    functionLatex: T`c_0 = ${pct(bc.c0)}, \quad c_E = ${pct(cE)}`,
    steps,
    cards: CARDS,
    resultText: `${withCooling ? 'Weg der Legierung im Bild: Unter der Abkühlkurve zeigt je ein Kreis das Gefüge eines Abschnitts. ' : ''}${last.explanation.short}`,
    resultFigure,
  }
}

export const GEFUEGE_BILD_GENERATORS: readonly WkGenerator[] = [
  {
    kind: 'gefuegebild',
    part: 'gefuege',
    weights: { 2: 1, 3: 1 },
    errors: [...new Set([...Object.values(STRUCTURE_RULES), ...Object.values(RAND_RULES)])],
    generate: (level, rng, ref, focus) => bildTask(level, rng, ref, focus),
    example: (level, rng, sub) => bildTask(level, rng, { level, seed: 1 }, undefined, sub),
  },
]
