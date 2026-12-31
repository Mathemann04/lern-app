import type { GuidedStep, MatchRow } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import { DIN_TREE_ID } from '../dinFigures.ts'
import { FORMING, type FormingProcess, HEATS, HEAT_CASES, HEAT_FEATURES, type Heat, type HeatCase, type HeatFeature, SHAPES, STRESSES, type Shape, type Stress, heatFeature, processLine, stressGroup } from '../formingKinds.ts'
import { showsFocus } from './kostenShared.ts'
import { type KonGenerator, type KonWrong, ex, konChoices, rowTrap } from './shared.ts'

// Einteilung des Umformens, kalt und warm (M15 Schritt 8, Vorlesung FV-Um 4–7):
// - um-spannung: Verfahren nach der Spannung ordnen, die überwiegt
// - um-massiv: Massiv- oder Blechumformung, danach eine Begründung
// - um-merkmale: Merkmale kalt oder warm zuordnen
// - um-kaltwarm: für ein Teil wählen und begründen; Klausurniveau: auch den Nachteil nennen

const PART = 'einteilung'
export const [EINTEILUNG, KALTWARM] = ['kon-umform-einteilung', 'kon-kalt-warm']

// „Drücken“ sagt im Namen nichts vom Ziehen
const stressMis = (p: FormingProcess, chosen: Stress) => (p.stress === 'zugdruck' && chosen === 'zug' && /ziehen/i.test(p.name) ? 'kon-mis-um-ziehen' : 'kon-mis-um-spannung')
export const stressRow = (p: FormingProcess, targets: readonly Stress[]): MatchRow => ({
  id: p.id, content: p.name, answer: p.stress,
  traps: targets.filter((t) => t !== p.stress).map((t) => rowTrap(t, stressMis(p, t), stressMis(p, t) === 'kon-mis-um-ziehen' ? undefined : stressGroup(t).test)),
})
export const stressTargets = (ids: readonly Stress[]) => STRESSES.filter((s) => ids.includes(s.id)).map((s) => ({ id: s.id, content: s.name }))

export function pickForming(rng: Rng, groups: readonly Stress[], count: number, pool = FORMING): FormingProcess[] {
  const chosen: FormingProcess[] = []
  for (let i = 0; chosen.length < count && i < 40; i++) {
    const rest = pool.filter((p) => p.stress === groups[i % groups.length] && !chosen.includes(p))
    if (rest.length > 0) chosen.push(rng.pick(rest))
  }
  return rng.shuffle(chosen)
}

const spannung: KonGenerator = {
  kind: 'um-spannung',
  part: PART,
  weights: { 1: 1.5, 2: 1.5 },
  errors: ['kon-mis-um-spannung', 'kon-mis-um-ziehen'],
  generate(level, rng, ref, focus) {
    const groups: Stress[] = level === 1 ? ['druck', 'zugdruck', ...rng.shuffle<Stress>(['zug', 'biegung', 'schub']).slice(0, 1)] : ['druck', 'zugdruck', 'zug', ...rng.shuffle<Stress>(['biegung', 'schub']).slice(0, 1)]
    const list = pickForming(rng, rng.shuffle(groups), level === 1 ? 4 : 5)
    const targets = level === 1 ? groups : STRESSES.map((s) => s.id)
    const step: GuidedStep = {
      id: 'um-spannung',
      title: 'Spannung',
      question: 'Welche Spannung überwiegt bei jedem Verfahren?',
      choices: [],
      match: { rows: list.map((p) => stressRow(p, targets)), targets: stressTargets(targets) },
      hint: 'Stell dir die Stelle vor, die sich gerade verformt: Wird sie gedrückt, gezogen, gebogen, verdreht oder zweierlei zugleich?',
      explanation: ex(list.map((p) => `${processLine(p)}. Es überwiegt: ${stressGroup(p.stress).name}.`).join('\n'), list.map((p) => `${p.name}: ${stressGroup(p.stress).name}.`).join('\n')),
      cards: [EINTEILUNG],
    }
    if (!showsFocus([step], focus)) return null
    return {
      task: { ref, instruction: 'Umformverfahren einteilen', steps: [step], cards: [EINTEILUNG], resultQuestion: 'Die Einteilung:', resultText: list.map((p) => `${p.name}: ${stressGroup(p.stress).name}`).join('\n'), resultFigure: DIN_TREE_ID },
      form: `um-spannung:${level}:${list.map((p) => p.id).sort().join('-')}`,
      substance: `um-spannung-${list[0].id}`,
    }
  },
}

const shapeTargets = (['massiv', 'blech'] as const).map((id) => ({ id, content: SHAPES[id].name }))
const massiv: KonGenerator = {
  kind: 'um-massiv',
  part: PART,
  weights: { 1: 1 },
  errors: ['kon-mis-um-massiv'],
  generate(level, rng, ref, focus) {
    const of = (shape: Shape, k: number) => rng.shuffle(FORMING.filter((p) => p.shape === shape)).slice(0, k)
    const many = rng.int(2, 3)
    const list = rng.shuffle([...of('massiv', many), ...of('blech', 5 - many)])
    const step: GuidedStep = {
      id: 'um-massiv',
      title: 'Massiv oder Blech',
      question: 'Zählt das Verfahren zur Massiv- oder zur Blechumformung?',
      choices: [],
      match: { rows: list.map((p): MatchRow => ({ id: p.id, content: p.name, answer: p.shape!, traps: (['massiv', 'blech'] as const).filter((t) => t !== p.shape).map((t) => rowTrap(t, 'kon-mis-um-massiv', SHAPES[t].test)) })), targets: shapeTargets },
      hint: 'Womit beginnt das Verfahren: mit einem kompakten Stück oder mit etwas Flachem?',
      explanation: ex(list.map((p) => `${processLine(p)}. ${SHAPES[p.shape!].name}.`).join('\n'), list.map((p) => `${p.name}: ${SHAPES[p.shape!].name}.`).join('\n')),
      cards: [EINTEILUNG],
    }
    if (!showsFocus([step], focus)) return null
    return {
      task: { ref, instruction: 'Massiv- oder Blechumformung?', steps: [step], cards: [EINTEILUNG], resultQuestion: 'Die Einteilung:', resultText: list.map((p) => `${p.name}: ${SHAPES[p.shape!].name}`).join('\n') },
      form: `um-massiv:${level}:${list.map((p) => p.id).sort().join('-')}`,
      substance: `um-massiv-${list[0].id}`,
    }
  },
}

const heatTargets = (['kalt', 'warm'] as const).map((id) => ({ id, content: HEATS[id].name }))
const OTHER: Readonly<Record<Heat, Heat>> = { kalt: 'warm', warm: 'kalt' }
// Merkmale ohne Gegenstück: Zwei mit demselben Denkfehler machten sich gegenseitig leicht
export function drawFeatures(rng: Rng, count: number): HeatFeature[] {
  const chosen: HeatFeature[] = []
  for (const x of rng.shuffle(HEAT_FEATURES)) {
    if (chosen.length === count) break
    if (chosen.some((c) => c.mis === x.mis && (c.heat !== x.heat || c.mis !== 'kon-mis-um-genau'))) continue
    if (chosen.filter((c) => c.heat === x.heat).length >= Math.ceil(count / 2) + 1) continue
    chosen.push(x)
  }
  return chosen
}
export const featureRow = (x: HeatFeature): MatchRow => ({ id: x.id, content: x.text, answer: x.heat, traps: [rowTrap(OTHER[x.heat], x.mis)] })
const merkmale: KonGenerator = {
  kind: 'um-merkmale',
  part: PART,
  weights: { 1: 1.5, 2: 1 },
  errors: ['kon-mis-um-gekuehlt', 'kon-mis-um-verfestigung', 'kon-mis-um-genau', 'kon-mis-um-gluehen', 'kon-mis-um-kraft'],
  generate(level, rng, ref, focus) {
    const list = drawFeatures(rng, level === 1 ? 4 : 5)
    if (list.length < 4 || new Set(list.map((x) => x.heat)).size < 2) return null
    const step: GuidedStep = {
      id: 'um-merkmale',
      title: 'Kalt oder warm',
      question: 'Zu welchem Umformen passt das?',
      choices: [],
      match: { rows: list.map(featureRow), targets: heatTargets },
      hint: 'Denk an den Schmied am Feuer und an eine Büroklammer, die du ohne Hitze hin und her biegst.',
      explanation: ex(list.map((x) => `${x.text}: ${HEATS[x.heat].name}. ${x.why}.`).join('\n'), list.map((x) => `${x.text}: ${HEATS[x.heat].name}.`).join('\n')),
      cards: [KALTWARM],
    }
    if (!showsFocus([step], focus)) return null
    return {
      task: { ref, instruction: 'Kalt oder warm umformen?', situation: 'Umgeformt wird Stahl.', steps: [step], cards: [KALTWARM], resultQuestion: 'Die Merkmale:', resultText: list.map((x) => `${x.text}: ${HEATS[x.heat].name}`).join('\n') },
      form: `um-merkmale:${level}:${list.map((x) => x.id).sort().join('-')}`,
      substance: `um-merkmale-${list[0].id}`,
    }
  },
}

// Begründungen zur Wahl: Merkmal, das den Ausschlag gibt
const REASON: Readonly<Record<string, string>> = {
  fester: 'Kalt: Die Verfestigung bleibt im Teil',
  genau: 'Kalt: Maße und Oberfläche werden gut',
  leicht: 'Warm: Das große Teil lässt sich mit kleiner Kraft formen',
  gross: 'Warm: Die große Formänderung gelingt ohne Riss und ohne Glühpause',
}
const WRONG_REASONS: readonly (KonWrong & { readonly heat: Heat })[] = [
  { heat: 'kalt', content: 'Kalt: So braucht die Presse am wenigsten Kraft', mis: 'kon-mis-um-kraft' },
  { heat: 'kalt', content: 'Kalt: So wird das Teil weicher und reißt später nicht', mis: 'kon-mis-um-verfestigung' },
  { heat: 'warm', content: 'Warm: Dabei wird der Werkstoff am festesten', mis: 'kon-mis-um-verfestigung' },
  { heat: 'warm', content: 'Warm: Dabei werden die Maße am genauesten', mis: 'kon-mis-um-genau' },
]
export function heatStep(rng: Rng, c: HeatCase, focus?: string): GuidedStep {
  const feature = heatFeature(c.reason)
  // die Gründe der Gegenseite sind für sich wahr, passen aber nicht zur Aufgabe
  const against: KonWrong = c.heat === 'kalt'
    ? { content: REASON.gross, mis: 'kon-mis-um-wahl', why: ex('Das stimmt fürs Warmumformen. Lies aber noch einmal, was von diesem Teil verlangt wird.', 'Lies noch einmal, was von diesem Teil verlangt wird.') }
    : { content: REASON.genau, mis: 'kon-mis-um-wahl', why: ex('Das stimmt fürs Kaltumformen. Kommt es hier darauf an, und reicht dafür die Kraft?', 'Kommt es hier darauf an, und reicht dafür die Kraft?') }
  const same = rng.shuffle(WRONG_REASONS.filter((w) => w.heat === c.heat && w.mis !== feature.mis)).slice(0, 1)
  const other = rng.shuffle(WRONG_REASONS.filter((w) => w.heat !== c.heat)).slice(0, 1)
  return {
    id: 'um-wahl',
    title: 'Kalt oder warm',
    question: 'Wie formst du um, und warum?',
    choices: konChoices(rng, { content: REASON[c.reason] }, [against, ...same, ...other, ...WRONG_REASONS], focus),
    hint: 'Was ist hier das Wichtigste: genaue Maße, hohe Festigkeit oder eine große Formänderung?',
    explanation: ex(`${HEATS[c.heat].name}. Entscheidend ist: ${feature.text}. ${feature.why}.`, `${HEATS[c.heat].name}: ${feature.text}.`),
    cards: [KALTWARM],
  }
}
const DRAWBACKS: Readonly<Record<string, string>> = {
  kraft: 'Die Presse braucht viel Kraft und belastet die Werkzeuge stark',
  gluehen: 'Der Werkstoff wird hart, zwischen den Stufen muss man glühen',
  zunder: 'Auf der Oberfläche entsteht Zunder',
  schwinden: 'Beim Abkühlen schwindet das Teil, die Maße werden ungenau',
}
export function drawbackStep(rng: Rng, c: HeatCase, focus?: string): GuidedStep {
  const why = (id: string) => ex(`Das ist ein Nachteil der anderen Art umzuformen. ${id === 'kraft' || id === 'gluehen' ? 'Wie verhält sich heißer Werkstoff?' : 'Was fehlt hier, damit das passieren kann?'}`, 'Das ist ein Nachteil der anderen Art.')
  const others = Object.keys(DRAWBACKS).filter((id) => heatFeature(id).heat !== c.heat)
  const wrong: KonWrong[] = [
    ...rng.shuffle(others.map((id): KonWrong => ({ content: DRAWBACKS[id], mis: heatFeature(id).mis, why: why(id) }))),
    c.heat === 'kalt' ? { content: 'Das Teil wird durch das Umformen weicher', mis: 'kon-mis-um-verfestigung' } : { content: 'Das Teil muss vorher gekühlt werden', mis: 'kon-mis-um-gekuehlt' },
  ]
  const x = heatFeature(c.price)
  return {
    id: 'um-nachteil',
    title: 'Nachteil',
    question: `Welchen Nachteil nimmt man beim ${HEATS[c.heat].name} in Kauf?`,
    choices: konChoices(rng, { content: DRAWBACKS[c.price] }, wrong, focus),
    hint: c.heat === 'kalt' ? 'Der Werkstoff leistet bei Raumtemperatur viel Widerstand.' : 'Heißer Stahl kommt an die Luft und kühlt danach ab.',
    explanation: ex(`${x.text}. ${x.why}.`, `${x.why}.`),
    cards: [KALTWARM],
  }
}
const kaltwarm: KonGenerator = {
  kind: 'um-kaltwarm',
  part: PART,
  weights: { 2: 1, 3: 1.5 },
  errors: ['kon-mis-um-wahl', 'kon-mis-um-kraft', 'kon-mis-um-verfestigung', 'kon-mis-um-genau', 'kon-mis-um-gekuehlt', 'kon-mis-um-gluehen'],
  generate(level, rng, ref, focus) {
    const c = rng.pick(HEAT_CASES)
    const list = level === 3 ? drawFeatures(rng, 3).filter((x) => x.id !== c.reason && x.id !== c.price) : []
    const check: GuidedStep[] = list.length === 3 && new Set(list.map((x) => x.heat)).size === 2
      ? [{
          id: 'um-merkmale', title: 'Zum Vergleich', question: 'Und allgemein: Zu welchem Umformen passt das?', choices: [], match: { rows: list.map(featureRow), targets: heatTargets },
          hint: 'Heißes Metall ist weich, kaltes wird beim Umformen fester.',
          explanation: ex(list.map((x) => `${x.text}: ${HEATS[x.heat].name}. ${x.why}.`).join('\n'), list.map((x) => `${x.text}: ${HEATS[x.heat].name}.`).join('\n')),
          cards: [KALTWARM],
        }]
      : []
    if (level === 3 && check.length === 0) return null
    const steps = level === 2 ? [heatStep(rng, c, focus), drawbackStep(rng, c, focus)] : [heatStep(rng, c, focus), drawbackStep(rng, c, focus), ...check]
    if (!showsFocus(steps, focus)) return null
    return {
      task: { ref, instruction: `Kalt oder warm: ${c.name}`, situation: c.text, steps, cards: [KALTWARM], resultQuestion: 'Gewählt:', resultText: `${HEATS[c.heat].name}: ${heatFeature(c.reason).text}` },
      form: `um-kaltwarm:${level}:${c.id}${list.length ? `:${list.map((x) => x.id).sort().join('-')}` : ''}`,
      substance: `um-kaltwarm-${c.id}`,
    }
  },
}

export const UM_EINTEILUNG_GENERATORS: readonly KonGenerator[] = [spannung, massiv, merkmale, kaltwarm]
