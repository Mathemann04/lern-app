import type { GuidedStep } from '../../guided/types.ts'
import { formatLatex } from '../../quantity/numberDe.ts'
import { tolerantWrongs } from '../../quiz/calc.ts'
import type { Rng } from '../../random/rng.ts'
import { type Rational, rat, ratCmp, ratToNumber } from '../../rational.ts'
import type { Level, TaskRef } from '../../tasks/taskNumber.ts'
import { leverShare, wkFigureById } from '../figures.ts'
import { type Phase, type PhaseSystem, diagramOf, stateAt, temperatureStep } from '../phaseDiagram.ts'
import { EUTECTIC_SYSTEMS, type LeverCase, armsOf, type StructureCase, type WrongNumber, caseAt, leverIdOf, shareStep, solidName, structureCases, structureFigureId, structureShares } from './hebel.ts'
import { type WkCalc, type WkGenerator, wkChoices } from './shared.ts'

// Erstarrungsweg in Worten mit Anteilen (M5 Schritt 3a-2, docs/WERKSTOFFKUNDE.md Kapitel 5, Schemata 6, 7 und 9): Die Senkrechte
// einer Legierung wird von oben nach unten abgelesen, Schritt für Schritt in Sätzen. Nur erfundene eutektische Systeme (Regeln
// §3); alles, was die Sätze nennen (Primärkristalle, c_E, Gefügeanteile, Konode unter der Solvus), kommt aus der Diagramm-Engine.
// - eutektisch (Vertiefung nur fest unlöslich, beschriftet; Klausurniveau auch mit Randlöslichkeit, unbeschriftet): beginn
//   (welche Kristalle zuerst), schmelze (wohin die Restschmelze wandert), gefuege (Primärkristalle und Eutektikum direkt unter
//   T_E mit Anteilen), danach (Ausscheidung oder nichts; auf Klausurniveau immer, in der Vertiefung jede zweite Aufgabe)
// - rand (Klausurniveau): Legierung im Randfeld, deren Senkrechte die eutektische Waagrechte verfehlt und die Solvus schneidet:
//   beginn, ende (ohne Eutektikum), danach (Ausscheidung), Anteil der ausgeschiedenen Phase bei einer Temperatur darunter. Falle
//   aus dem Aufgabenblatt: ein Eutektikum beschrieben, obwohl die Senkrechte die Waagrechte nicht trifft.

const T = String.raw
const WEG = ['wk-hebel-weg']

const num = (x: number) => (Number.isInteger(x) ? String(x) : String(x).replace('.', '{,}'))
const pct = (x: number) => T`${num(x)}\,\%`
const deg = (t: number) => T`${num(t)}\,^\circ\mathrm{C}`
const pctOf = (r: Rational) => T`${formatLatex(r)}\,\%`

// ---------------------------------------------------------------- Lagen

export type PathCase =
  | { readonly kind: 'eutektisch'; readonly s: PhaseSystem; readonly c0: number; readonly sc: StructureCase }
  | {
      readonly kind: 'rand'
      readonly s: PhaseSystem
      readonly c0: number
      // Phase des Randfelds und die Phase, die sich unter der Solvus ausscheidet
      readonly primary: Phase
      readonly other: Phase
      // Konode bei einer Temperatur unter der Solvus (Enden gerundet wie abgelesen)
      readonly lc: LeverCase
    }

export const pathPrimary = (pc: PathCase) => (pc.kind === 'eutektisch' ? pc.sc.primary : pc.primary)
const solubleOf = (s: PhaseSystem) => s.type === 'eutecticSolubility'

const randCache = new Map<string, readonly PathCase[]>()

// Legierungen im Randfeld (ganze Prozent, mindestens 2 % von der Grenze bei T_E und von der Solvus unten), je Legierung alle
// Temperaturen im halben Raster der Achse, bei denen die Konode unter der Solvus Arme von mindestens MIN_ARM hat
export function randCases(s: PhaseSystem): readonly PathCase[] {
  const known = randCache.get(s.id)
  if (known) return known
  const out: PathCase[] = []
  if (s.type === 'eutecticSolubility') {
    const d = diagramOf(s)
    const ab = d.fields.find((f) => f.id === 'alpha+beta')!
    const [alpha, beta] = ab.phases
    const step = temperatureStep(s)
    const sides = [
      { from: Math.ceil(s.alphaMin) + 2, to: Math.floor(s.alphaMax) - 2, primary: alpha, other: beta },
      { from: Math.ceil(s.betaMax) + 2, to: Math.floor(s.betaMin) - 2, primary: beta, other: alpha },
    ]
    for (const side of sides) {
      for (let c0 = side.from; c0 <= side.to; c0++) {
        // knapp unter T_E noch einphasig, ganz unten im Feld α + β
        if (stateAt(d, c0, s.tE - 1)?.field.id !== side.primary.id || stateAt(d, c0, s.tMin + 1)?.field.id !== 'alpha+beta') continue
        for (let t = s.tMin + step / 2; t < s.tE; t += step / 2) {
          const lc = caseAt(s, c0, t)
          if (lc?.field.id === 'alpha+beta') out.push({ kind: 'rand', s, c0, primary: side.primary, other: side.other, lc })
        }
      }
    }
  }
  randCache.set(s.id, out)
  return out
}

export const eutecticPathCases = (s: PhaseSystem): readonly PathCase[] => structureCases(s).map((sc) => ({ kind: 'eutektisch', s, c0: sc.c0, sc }))

// Punkt der Legierung oben in der Schmelze (Mitte des obersten Rasterschritts), für das Bild der Aufgabe
function meltPoint(s: PhaseSystem, c0: number): number {
  const t = s.tMax - temperatureStep(s) / 2
  if (stateAt(diagramOf(s), c0, t)?.field.id !== 'S') throw new Error(`${s.id}: ${c0} % B oben nicht flüssig`)
  return t
}
export const pathFigureId = (pc: PathCase, blank: boolean) => [`wk-zd:${pc.s.id}`, ...(blank ? ['leer'] : []), `p${pc.c0}@${meltPoint(pc.s, pc.c0)}`].join(',')

// ---------------------------------------------------------------- Sätze

type WrongText = { readonly rule: string; readonly text: string }
const choicesOf = (rng: Rng, correct: string, wrong: readonly WrongText[], focus?: string) =>
  wkChoices(rng, { key: correct, content: correct }, wrong.map((w) => ({ rule: w.rule, key: w.text, content: w.text })), focus)

const enough = (steps: readonly GuidedStep[]) => steps.every((x) => x.choices.length >= 3)
const shows = (steps: readonly GuidedStep[], focus: string | undefined) => !focus || steps.some((x) => x.choices.some((ch) => ch.errorRuleId === focus))

// „etwas gelöstem B“ bzw. „A“: was ein Mischkristall der Seite lösen würde
const otherElement = (p: Phase) => (p.id === 'alpha' || p.id === 'A' ? 'B' : 'A')
const mixedName = (p: Phase) => (p.id === 'A' ? 'α-Mischkristalle' : 'β-Mischkristalle')

const firstText = (p: Phase) => `Als Erstes wachsen ${solidName(p)} aus der Schmelze.`

function beginStep(rng: Rng, pc: PathCase, figure: string, focus?: string): GuidedStep {
  const primary = pathPrimary(pc)
  const other = pc.kind === 'eutektisch' ? pc.sc.other : pc.other
  const pure = primary.id === 'A' || primary.id === 'B'
  const wrong: WrongText[] = [
    { rule: 'wk-hebel-unter-ueber', text: firstText(other) },
    // im Randfeld gibt es gar kein Eutektikum: dort passt der Text zu „Eutektikum im Randfeld“ (Prüfung zu Schritt 3b-1)
    { rule: pc.kind === 'rand' ? 'wk-hebel-weg-randfeld' : 'wk-hebel-eutektikum-zuerst', text: 'Die Schmelze erstarrt dort auf einmal als Eutektikum.' },
    { rule: 'wk-hebel-weg-legierung', text: T`Es wachsen erste Kristalle mit genau $c_0 = ${pct(pc.c0)}$ B.` },
    ...(pure ? [{ rule: 'wk-hebel-weg-mischkristall', text: `Es wachsen erste ${mixedName(primary)} mit gelöstem ${otherElement(primary)}.` }] : []),
  ]
  const where =
    pc.kind === 'rand'
      ? `Die Legierung liegt im Randfeld der ${primary.name}; ihre Senkrechte trifft den ${primary.id === 'alpha' ? 'linken' : 'rechten'} Ast der Liquidus.`
      : T`Die Legierung enthält ${pc.sc.hypo ? 'weniger' : 'mehr'} B als die eutektische ($c_E = ${pct(pc.sc.cE)}$), sie ist ${pc.sc.hypo ? 'untereutektisch' : 'übereutektisch'}; ihre Senkrechte trifft den ${pc.sc.hypo ? 'linken' : 'rechten'} Ast der Liquidus.`
  const crystals = pure
    ? `Weil sich A und B im Festen nicht lösen, sind es reine ${primary.symbol}-Kristalle.`
    : 'Die ersten Mischkristalle haben die Zusammensetzung am anderen Ende der Konode, auf der Solidus, nicht die der Legierung.'
  return {
    id: 'beginn',
    title: 'Beginn der Erstarrung',
    question: 'Was geschieht, wenn die Senkrechte der Legierung beim Abkühlen die Liquidus erreicht?',
    choices: choicesOf(rng, firstText(primary), wrong, focus),
    hint: T`Auf welchen Ast der Liquidus trifft die Senkrechte bei $c_0$? Welches Feld mit Schmelze und Kristallen liegt darunter?`,
    explanation: {
      detailed: `${where} Dort beginnen ${solidName(primary)} zu wachsen. ${crystals} Die Erstarrung läuft über ein Temperaturintervall, nicht auf einmal.`,
      short: `Zuerst wachsen ${solidName(primary)}.`,
    },
    established: T`\text{zuerst: } ${primary.latex}`,
    cards: WEG,
    figure,
  }
}

function meltStep(rng: Rng, pc: PathCase & { kind: 'eutektisch' }, figure: string, focus?: string): GuidedStep {
  const { sc } = pc
  const [more, less] = ['reicher', 'ärmer']
  const [right, wrongWay] = sc.hypo ? [more, less] : [less, more]
  const ce = T`$c_E = ${pct(sc.cE)}$ B`
  const wrong: WrongText[] = [
    { rule: 'wk-hebel-weg-restschmelze', text: `Sie wird ${wrongWay} an B und wandert entlang der Liquidus zum reinen ${sc.hypo ? 'A' : 'B'}.` },
    { rule: 'wk-hebel-weg-schmelze-fest', text: T`Sie behält die Zusammensetzung der Legierung, $c_0 = ${pct(pc.c0)}$ B.` },
    { rule: 'wk-hebel-weg-solidus', text: `Sie wird ${right} an B und wandert entlang der Solidus bis ${ce}.` },
  ]
  const takes = sc.hypo ? 'vor allem A' : 'vor allem B'
  return {
    id: 'schmelze',
    title: 'Restschmelze',
    question: 'Wie verändert sich die Restschmelze, während die Primärkristalle wachsen?',
    choices: choicesOf(rng, `Sie wird ${right} an B und wandert entlang der Liquidus bis ${ce}.`, wrong, focus),
    hint: 'Welchen Stoff holen sich die wachsenden Primärkristalle aus der Schmelze? Auf welcher Linie liegt das Ende der Konode, an dem die Schmelze sitzt?',
    explanation: {
      detailed: T`Die ${solidName(sc.primary)} entziehen der Schmelze ${takes}. Die Restschmelze wird deshalb ${right} an B; ihre Zusammensetzung ist das Ende der Konode auf der Liquidus und wandert beim Abkühlen an ihr entlang, bis sie bei der eutektischen Temperatur ${ce} erreicht.`,
      short: `${right.charAt(0).toUpperCase()}${right.slice(1)} an B, entlang der Liquidus bis ${ce}.`,
    },
    established: T`c_S \to c_E = ${pct(sc.cE)}`,
    cards: WEG,
    figure,
  }
}

// Gefüge direkt unter T_E als Satz mit zwei Anteilen, auf ganze Prozent gerundet (eine Beschreibung, keine Rechnung; mit
// Nachkommastellen wäre die richtige Antwort fast immer die längste, weil die Werte typischer Fehler oft glatt sind). Der
// genaue Wert steht in der Erklärung.
export const roundedShare = (w: Rational) => Math.round(ratToNumber(w))
const structureText = (primary: Phase, wPrimary: Rational) => {
  const p = roundedShare(wPrimary)
  return T`$${p}\,\%$ primäre ${solidName(primary)} und $${100 - p}\,\%$ Eutektikum`
}

function structureStep(rng: Rng, pc: PathCase & { kind: 'eutektisch' }, figure: string, focus?: string): GuidedStep {
  const { sc } = pc
  const sh = structureShares(sc)
  const candidates: WrongNumber[] = [
    { rule: 'wk-hebel-phase-statt-gefuege', value: sh.phasePrimary.value },
    { rule: 'wk-hebel-arme-vertauscht', value: sh.eutectic.value },
    { rule: 'wk-hebel-bis-achse', value: sh.axisPrimary.value },
    { rule: 'wk-hebel-durch-100', value: rat(sh.arm) },
  ]
  // falsche Anteile der Primärkristalle mindestens 6 % neben dem richtigen und unter 100 %
  const kept = tolerantWrongs(sh.primary.value, candidates.filter((w) => ratCmp(w.value, rat(0)) > 0 && ratCmp(w.value, rat(100)) < 0), pctOf)
  const shown = roundedShare(sh.primary.value)
  const wrong = kept.filter((w) => ![0, 100, shown].includes(roundedShare(w.value!))).map((w) => ({ rule: w.rule, text: `Direkt unter der eutektischen Temperatur liegen ${structureText(sc.primary, w.value!)} vor.` }))
  const p = sc.primary.latex
  const end = sc.hypo ? sc.lo : sc.hi
  const formula = sc.hypo
    ? T`w_{${p},\text{prim}} = \frac{c_E - c_0}{c_E - ${num(end)}\,\%} = \frac{${num(sc.cE - sc.c0)}}{${num(sc.cE - end)}} ${sh.primary.sign} ${pctOf(sh.primary.value)}`
    : T`w_{${p},\text{prim}} = \frac{c_0 - c_E}{${num(end)}\,\% - c_E} = \frac{${num(sc.c0 - sc.cE)}}{${num(end - sc.cE)}} ${sh.primary.sign} ${pctOf(sh.primary.value)}`
  const limit = end === 0 || end === 100 ? 'auf der Achse (ohne Löslichkeit im Festen)' : 'an der Löslichkeitsgrenze'
  return {
    id: 'gefuege',
    title: 'Gefüge unter der eutektischen Temperatur',
    question: 'Die Restschmelze erstarrt auf der eutektischen Waagrechten. Was liegt direkt darunter vor?',
    choices: choicesOf(rng, `Direkt unter der eutektischen Temperatur liegen ${structureText(sc.primary, sh.primary.value)} vor.`, wrong, focus),
    hint: T`Der Gefügehebel liegt auf der Waagrechten zwischen den Primärkristallen und dem Eutektikum bei $c_E$.`,
    explanation: {
      detailed: T`Der Gefügehebel reicht von den Primärkristallen ${limit} bis zum Eutektikum bei $c_E$. Über Kreuz: $${formula}$, der Rest ist Eutektikum. Ein Hebel über das ganze Feld der beiden festen Phasen gäbe den Anteil einer Phase, nicht eines Gefügebestandteils.`,
      short: `$${formula}$.`,
    },
    established: formula,
    cards: WEG,
    figure,
  }
}

// Nach der Erstarrung: Ausscheidung an der Solvus (mit Randlöslichkeit) oder nichts (ohne)
function afterStep(rng: Rng, pc: PathCase, figure: string, focus?: string): GuidedStep {
  const soluble = solubleOf(pc.s)
  const rest = { rule: 'wk-hebel-weg-rest-erstarrt', text: 'Erst jetzt erstarrt die letzte Schmelze zwischen den Kristallen.' }
  if (pc.kind === 'rand') {
    const [p, o, x] = [pc.primary.symbol, pc.other.symbol, otherElement(pc.primary)]
    return {
      id: 'danach',
      title: 'An der Solvus',
      question: 'Weiter unten trifft die Senkrechte die Solvus. Was geschieht dort und darunter?',
      choices: choicesOf(
        rng,
        `Der ${p}-Mischkristall löst weniger ${x}: Darunter scheidet sich ${o} aus.`,
        [
          { rule: 'wk-hebel-weg-ausscheidung', text: `Nichts: ${p} bleibt bis ganz unten ein einziger, gleichmäßiger Mischkristall.` },
          { rule: 'wk-hebel-weg-loeslich-steigt', text: `Der ${p}-Mischkristall kann jetzt mehr ${x} lösen und nimmt weiteres ${x} auf.` },
          rest,
        ],
        focus,
      ),
      hint: 'Die Solvus ist die Grenze der Löslichkeit im Festen. Wie ändert sich die Löslichkeit beim Abkühlen?',
      explanation: {
        detailed: `Die Solvus zeigt, wie viel ${x} der ${p}-Mischkristall höchstens lösen kann; beim Abkühlen wird das weniger. Wo die Senkrechte die Solvus trifft, ist ${p} gesättigt; darunter scheidet sich ${o} aus. Schmelze gibt es da längst keine mehr.`,
        short: `Die Löslichkeit sinkt, ${o} scheidet sich aus ${p} aus.`,
      },
      established: T`${pc.primary.latex} \to ${pc.primary.latex} + ${pc.other.latex}`,
      cards: WEG,
      figure,
    }
  }
  const primary = pc.sc.primary
  if (soluble)
    return {
      id: 'danach',
      title: 'Unter der eutektischen Temperatur',
      question: 'Wie geht es unter der eutektischen Temperatur weiter, wenn die Legierung langsam weiter abkühlt?',
      choices: choicesOf(
        rng,
        'Die Löslichkeit sinkt: Aus α scheidet sich etwas β aus, aus β etwas α.',
        [
          { rule: 'wk-hebel-weg-ausscheidung', text: 'Nichts mehr: Unter der eutektischen Temperatur bleibt das Gefüge, wie es ist.' },
          { rule: 'wk-hebel-weg-loeslich-steigt', text: 'Die Löslichkeit steigt: Das Eutektikum löst sich in den Mischkristallen auf.' },
          rest,
        ],
        focus,
      ),
      hint: 'Unter der Waagrechten begrenzen Solvuslinien das Feld α + β. In welche Richtung neigen sie sich?',
      explanation: {
        detailed: 'Die Solvuslinien neigen sich nach unten zu den Achsen hin: Je kälter, desto weniger kann α an B und β an A lösen. Deshalb scheiden sich beim weiteren Abkühlen aus beiden Mischkristallen kleine Teilchen der anderen Phase aus. Schmelze ist unter der Waagrechten keine mehr da.',
        short: 'Die Löslichkeit sinkt, es scheidet sich die jeweils andere Phase aus.',
      },
      established: T`\alpha \to \alpha + \beta,\ \beta \to \beta + \alpha`,
      cards: WEG,
      figure,
    }
  return {
    id: 'danach',
    title: 'Unter der eutektischen Temperatur',
    question: 'Wie geht es unter der eutektischen Temperatur weiter, wenn die Legierung langsam weiter abkühlt?',
    choices: choicesOf(
      rng,
      'Nichts mehr: Ohne Löslichkeit im Festen bleibt das Gefüge.',
      [
        { rule: 'wk-hebel-weg-ausscheidung-ohne', text: `Die Löslichkeit sinkt: Aus den ${solidName(primary)}n scheidet sich ${otherElement(primary)} aus.` },
        { rule: 'wk-hebel-weg-loeslich-steigt', text: `Die ${solidName(primary)} lösen nach und nach ${otherElement(primary)} aus dem Eutektikum.` },
        rest,
      ],
      focus,
    ),
    hint: 'Was sagt die Aufgabe über die Löslichkeit im Festen? Gibt es unter der Waagrechten Solvuslinien?',
    explanation: {
      detailed: 'Ohne Löslichkeit im Festen gibt es keine Solvuslinien: Die Kristalle sind rein und können nichts abgeben. Unter der Waagrechten ändert sich das Gefüge beim langsamen Abkühlen deshalb nicht mehr; Schmelze ist keine mehr da.',
      short: 'Ohne Löslichkeit im Festen bleibt das Gefüge.',
    },
    established: T`\text{Gefüge bleibt}`,
    cards: WEG,
    figure,
  }
}

// Ende der Erstarrung im Randfeld: ganz zu Mischkristallen, ohne Eutektikum
function endStep(rng: Rng, pc: PathCase & { kind: 'rand' }, figure: string, focus?: string): GuidedStep {
  const name = solidName(pc.primary)
  return {
    id: 'ende',
    title: 'Ende der Erstarrung',
    question: 'Wie endet die Erstarrung dieser Legierung?',
    choices: choicesOf(
      rng,
      `An der Solidus ist alles zu ${name}n erstarrt, ohne Eutektikum.`,
      [
        { rule: 'wk-hebel-weg-randfeld', text: 'Die Restschmelze erstarrt bei der eutektischen Temperatur zuletzt als Eutektikum.' },
        { rule: 'wk-hebel-weg-sofort', text: `Schon an der Liquidus erstarrt die ganze Schmelze auf einmal zu ${name}n.` },
        { rule: 'wk-zd-ende-solvus', text: 'Ganz fest ist sie erst an der Solvus.' },
      ],
      focus,
    ),
    hint: 'Folge der Senkrechten nach unten: Trifft sie die eutektische Waagrechte oder vorher eine andere Linie?',
    explanation: {
      detailed: `Die Senkrechte liegt außerhalb der eutektischen Waagrechten und trifft unter dem Feld mit Schmelze und Kristallen die Solidus. Dort ist die letzte Schmelze aufgebraucht, alles sind ${name}. Ein Eutektikum gibt es nur bei Legierungen, deren Senkrechte die Waagrechte trifft.`,
      short: `Alles erstarrt an der Solidus zu ${name}n, ohne Eutektikum.`,
    },
    established: T`\text{fest: nur } ${pc.primary.latex}`,
    cards: WEG,
    figure,
  }
}

// ---------------------------------------------------------------- Aufgabe

function pathTask(level: Level, rng: Rng, ref: TaskRef, focus?: string): WkCalc | null {
  const exam = level === 3
  const eutectic = (exam ? EUTECTIC_SYSTEMS : EUTECTIC_SYSTEMS.filter((s) => !solubleOf(s))).flatMap(eutecticPathCases)
  const rand = exam ? EUTECTIC_SYSTEMS.flatMap(randCases) : []
  for (let attempt = 0; attempt < (focus ? 80 : 5); attempt++) {
    // auf Klausurniveau jede dritte Aufgabe im Randfeld
    const pool = rand.length > 0 && rng.chance(1 / 3) ? rand : eutectic
    const keys = [...new Set(pool.map((x) => `${x.s.id}:${x.kind === 'eutektisch' ? x.sc.hypo : x.primary.id}`))]
    const key = rng.pick(keys)
    const pc = rng.pick(pool.filter((x) => `${x.s.id}:${x.kind === 'eutektisch' ? x.sc.hypo : x.primary.id}` === key))
    const figure = pathFigureId(pc, exam)
    // auf Klausurniveau immer, in der Vertiefung jede zweite Aufgabe mit dem Schritt „danach“
    const withAfter = exam || rng.chance(0.5)
    const steps =
      pc.kind === 'eutektisch'
        ? [beginStep(rng, pc, figure, focus), meltStep(rng, pc, figure, focus), structureStep(rng, pc, figure, focus), ...(withAfter ? [afterStep(rng, pc, figure, focus)] : [])]
        : [
            beginStep(rng, pc, figure, focus),
            endStep(rng, pc, figure, focus),
            afterStep(rng, pc, figure, focus),
            shareStep(rng, pc.lc, pc.lc.left.phase.id === pc.other.id ? 0 : 1, leverIdOf(pc.lc), focus),
          ]
    if (!enough(steps) || (!shows(steps, focus) && attempt < (focus ? 79 : 4))) continue
    return { task: taskOf(ref, pc, steps, exam), form: `${formOf(level, pc)}${withAfter ? ':danach' : ''}`, substance: pc.s.id }
  }
  return null
}

// Ergebnis: Abkühlkurve neben dem Diagramm, seit Schritt 3b-1 mit Gefügekreisen (wenn ihre Nummern Platz haben, sonst ohne);
// liegen Knicke und Haltepunkte dort zu eng (nahe an c_E), der Hebel mit den Anteilen
function resultFigureOf(pc: PathCase): string {
  const cooling = `wk-ak:${pc.s.id},c${pc.c0}`
  if (wkFigureById(`${cooling},gefuege`)) return `${cooling},gefuege`
  if (wkFigureById(cooling)) return cooling
  return pc.kind === 'eutektisch' ? structureFigureId(pc.sc, { arms: true, shares: true }) : leverIdOf(pc.lc, { arms: true, shares: true })
}

const formOf = (level: Level, pc: PathCase) => `weg:${level}:${pc.s.id}:${pc.kind === 'eutektisch' ? (pc.sc.hypo ? 'unter' : 'ueber') : `rand-${pc.primary.id}`}`

function taskOf(ref: TaskRef, pc: PathCase, steps: GuidedStep[], exam: boolean): WkCalc['task'] {
  const s = pc.s
  const solubility = !solubleOf(s)
    ? 'A und B lösen sich im Festen nicht ineinander.'
    : s.type === 'eutecticSolubility'
      ? T`Auf der Waagrechten löst α höchstens $${pct(s.alphaMax)}$ B und β höchstens $${pct(100 - s.betaMax)}$ A.`
      : ''
  const blank = exam ? ' Das Diagramm hat keine Namen der Felder und Linien.' : ''
  if (pc.kind === 'rand') {
    if (s.type !== 'eutecticSolubility') throw new Error(`${s.id}: Randfeld ohne Randlöslichkeit`)
    const { lc } = pc
    const [p, o] = [pc.primary.latex, pc.other.latex]
    const { a, b } = armsOf(lc)
    const w = leverShare(rat(lc.left.phase.id === pc.other.id ? b : a), rat(a + b))
    return {
      ref,
      instruction: 'Beschreibe den Erstarrungsweg mit Anteilen',
      note: T`Eutektisches System mit $c_E = ${pct(s.cE)}$ B. ${solubility} Eine Legierung mit $c_0 = ${pct(pc.c0)}$ B kühlt langsam aus der Schmelze ab.${blank} Bei $T = ${deg(lc.t)}$ reicht die Konode von $c_\alpha = ${pct(lc.left.c)}$ bis $c_\beta = ${pct(lc.right.c)}$ (abgelesen).`,
      functionLatex: T`c_0 = ${pct(pc.c0)}, \quad c_E = ${pct(s.cE)}, \quad c_{${p},\max} = ${pct(pc.primary.id === 'alpha' ? s.alphaMax : s.betaMax)}`,
      steps,
      cards: WEG,
      resultText: T`Erstarrungsweg: Ab der Liquidus wachsen ${solidName(pc.primary)}, an der Solidus ist alles $${p}$, ohne Eutektikum. Unter der Solvus scheidet sich $${o}$ aus; bei $${deg(lc.t)}$ ist $w_{${o}} ${w.sign} ${pctOf(w.value)}$.`,
      resultFigure: resultFigureOf(pc),
    }
  }
  const { sc } = pc
  const sh = structureShares(sc)
  const after = !steps.some((x) => x.id === 'danach') ? '' : solubleOf(s) ? ' Darunter scheidet sich aus α etwas β aus und aus β etwas α.' : ' Darunter ändert sich nichts mehr.'
  return {
    ref,
    instruction: 'Beschreibe den Erstarrungsweg mit Anteilen',
    note: T`Eutektisches System mit $c_E = ${pct(sc.cE)}$ B. ${solubility} Eine Legierung mit $c_0 = ${pct(sc.c0)}$ B kühlt langsam aus der Schmelze ab.${blank}`,
    functionLatex: T`c_0 = ${pct(sc.c0)}, \quad c_E = ${pct(sc.cE)}${!solubleOf(s) ? '' : sc.hypo ? T`, \quad c_{\alpha,\max} = ${pct(sc.lo)}` : T`, \quad c_{\beta,\max} = ${pct(sc.hi)}`}`,
    steps,
    cards: WEG,
    resultText: T`Erstarrungsweg: Ab der Liquidus wachsen ${solidName(sc.primary)}, die Restschmelze wandert entlang der Liquidus nach $c_E = ${pct(sc.cE)}$ und erstarrt bei der eutektischen Temperatur als Eutektikum. Direkt darunter: $w_{${sc.primary.latex},\text{prim}} ${sh.primary.sign} ${pctOf(sh.primary.value)}$ und $w_E ${sh.eutectic.sign} ${pctOf(sh.eutectic.value)}$.${after}`,
    resultFigure: resultFigureOf(pc),
  }
}

export const HEBEL_WEG_GENERATORS: readonly WkGenerator[] = [
  {
    kind: 'weg',
    part: 'weg',
    weights: { 2: 1, 3: 2 },
    errors: [
      'wk-hebel-unter-ueber',
      'wk-hebel-eutektikum-zuerst',
      'wk-hebel-weg-legierung',
      'wk-hebel-weg-mischkristall',
      'wk-hebel-weg-restschmelze',
      'wk-hebel-weg-schmelze-fest',
      'wk-hebel-weg-solidus',
      'wk-hebel-phase-statt-gefuege',
      'wk-hebel-arme-vertauscht',
      'wk-hebel-bis-achse',
      'wk-hebel-durch-100',
      'wk-hebel-weg-ausscheidung',
      'wk-hebel-weg-ausscheidung-ohne',
      'wk-hebel-weg-loeslich-steigt',
      'wk-hebel-weg-rest-erstarrt',
      'wk-hebel-weg-randfeld',
      'wk-hebel-weg-sofort',
      'wk-zd-ende-solvus',
      'wk-hebel-verhaeltnis',
    ],
    generate: pathTask,
    example: (level, rng) => pathTask(level, rng, { level, seed: 1 }),
  },
]
