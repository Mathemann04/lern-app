import type { Choice, GuidedStep } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import type { Level, TaskRef } from '../../tasks/taskNumber.ts'
import { wkErrorRule } from '../errorRules.ts'
import { tensileFigureId, wkFigureById } from '../figures.ts'
import { TENSILE_CLASSES, TENSILE_CLASS_NAMES, TENSILE_REGIONS, type TensileClass, type TensilePointKind, type TensileRegion, type TensileSpec, randomSpec, sortPoints, tensileSpecId } from '../tensile.ts'
import type { WkCalc, WkGenerator } from './shared.ts'

// „Im Bild antippen“ in der σ-ε-Kurve (M5 Schritt 4a-1, Unterthema „Kennwerte aus der Kurve“; allgemeine Frageart
// Choice.spot): Stellen der Kurve (Streckgrenzen in der Lupe, Zugfestigkeit, Bruch, der Punkt bei 0,2 % Gesamtdehnung) und
// Bereiche (elastisch, Lüdersbereich, gleichmäßige Dehnung, Einschnürung) sind nummeriert; jede falsche Stelle trägt den
// typischen Fehler, der genau zu ihr führt (errorRulesZug.ts). Kennwerte erfunden, aber typisch (tensile.ts, randomSpec).
// - Grundlagen: nach dem Namen eines Kennwerts („Tippe auf die Stelle, an der man R_m abliest“).
// - Vertiefung: nach der Bedeutung einer Stelle (bleibende Verformung beginnt, Einschnürung beginnt, höchste Nennspannung,
//   Fließen) oder nach einem Bereich (nur mit ausgeprägter Streckgrenze).
// - Klausurniveau: zwei Schritte; ohne ausgeprägte Streckgrenze erst R_p0,2 ohne eingezeichnete Parallele (falsche Stelle bei
//   0,2 % Gesamtdehnung), dann eine Bedeutung; mit ausgeprägter Streckgrenze erst eine Bedeutung, dann ein Bereich.

const T = String.raw
const KURVE = ['wk-zv-kurve']
const DEHNGRENZE = ['wk-zv-dehngrenze']

// ---------------------------------------------------------------- Fragen nach Stellen

export type PointQuestion = {
  readonly id: string
  readonly answer: TensilePointKind
  readonly question: string
  readonly hint: string
  readonly detailed: string
  readonly short: string
}

export const NAMES: Readonly<Record<'ReH' | 'ReL' | 'Rp' | 'Rm' | 'bruch', PointQuestion>> = {
  ReH: {
    id: 'name-ReH',
    answer: 'ReH',
    question: T`Tippe auf die Stelle, an der man die obere Streckgrenze $R_{eH}$ abliest.`,
    hint: 'Wo endet die Hookesche Gerade? Schau in die Lupe: Dort sieht man, was am Anfang der Kurve geschieht.',
    detailed: T`$R_{eH}$ ist die Spitze am Ende der Hookeschen Geraden: Bis dorthin steigt die Spannung im gleichen Verhältnis wie die Dehnung, danach fällt sie kurz ab, und die Probe beginnt zu fließen. Man sieht das nur in der Lupe, weil die Gerade maßstäblich fast senkrecht steht.`,
    short: T`$R_{eH}$: Spitze am Ende der Hookeschen Geraden (in der Lupe).`,
  },
  ReL: {
    id: 'name-ReL',
    answer: 'ReL',
    question: T`Tippe auf die Stelle, an der man die untere Streckgrenze $R_{eL}$ abliest.`,
    hint: 'Was geschieht nach der Spitze am Ende der Hookeschen Geraden? Schau in die Lupe.',
    detailed: T`Nach der Spitze $R_{eH}$ fällt die Spannung kurz ab, dann fließt die Probe bei fast gleicher Spannung weiter (Lüdersbereich). Diese tiefere Spannung beim Fließen ist $R_{eL}$.`,
    short: T`$R_{eL}$: Spannung beim Fließen nach der Spitze (in der Lupe).`,
  },
  Rp: {
    id: 'name-Rp',
    answer: 'Rp',
    question: T`Tippe auf die Stelle, an der man die 0,2-%-Dehngrenze $R_{p0,2}$ abliest.`,
    hint: 'Die Kurve hat keine Spitze am Ende der Geraden. Wo würde eine Parallele zur Hookeschen Geraden durch 0,2 % auf der ε-Achse die Kurve treffen?',
    detailed: T`Ohne ausgeprägte Streckgrenze geht die Gerade allmählich in die Kurve über. Man legt deshalb bei $0{,}2\,\%$ eine Parallele zur Hookeschen Geraden; wo sie die Kurve schneidet, liegt $R_{p0,2}$: die Spannung, nach der $0{,}2\,\%$ Dehnung bleiben.`,
    short: T`$R_{p0,2}$: Schnitt der Parallele bei $0{,}2\,\%$ mit der Kurve (in der Lupe).`,
  },
  Rm: {
    id: 'name-Rm',
    answer: 'Rm',
    question: T`Tippe auf die Stelle, an der man die Zugfestigkeit $R_m$ abliest.`,
    hint: 'Die Zugfestigkeit ist ein Extremwert der Kurve. Welcher?',
    detailed: T`$R_m$ ist die höchste Nennspannung der ganzen Kurve, ihr Maximum. Danach schnürt sich die Probe ein, und die Nennspannung fällt bis zum Bruch.`,
    short: T`$R_m$: Maximum der Kurve.`,
  },
  bruch: {
    id: 'name-bruch',
    answer: 'bruch',
    question: 'Tippe auf die Stelle, an der die Probe bricht.',
    hint: 'Wo hört die Kurve auf?',
    detailed: T`Die Probe bricht am Ende der Kurve. Davor ist die Nennspannung in der Einschnürung schon gefallen; die Spannung beim Bruch liegt deshalb unter $R_m$.`,
    short: 'Bruch: Ende der Kurve, nach der Einschnürung.',
  },
}

// Fragen nach der Bedeutung einer Stelle; „Streckgrenze“ ist R_eH bzw. R_p0,2
export const meaningQuestions = (s: TensileSpec): PointQuestion[] => {
  const ausgepraegt = s.yield.kind === 'ausgepraegt'
  const yieldKind: TensilePointKind = ausgepraegt ? 'ReH' : 'Rp'
  return [
    ...(ausgepraegt
      ? [
          {
            id: 'bleibend',
            answer: yieldKind,
            question: 'Tippe auf die Stelle, ab der sich die Probe bleibend verformt.',
            hint: 'Bis wohin geht die Dehnung nach dem Entlasten noch ganz zurück?',
            detailed: T`Bis zur Streckgrenze $R_{eH}$ verformt sich die Probe elastisch: Nach dem Entlasten geht alles zurück. Darüber bleibt ein Teil der Dehnung. Die bleibende Verformung beginnt also an der Streckgrenze, lange vor der Einschnürung.`,
            short: T`Bleibend ab der Streckgrenze $R_{eH}$.`,
          },
          {
            id: 'fliessen',
            answer: 'ReL' as TensilePointKind,
            question: 'Tippe auf die Stelle, die angibt, bei welcher Spannung die Probe im Lüdersbereich fließt.',
            hint: 'Im Lüdersbereich bleibt die Spannung fast gleich. Liegt diese Spannung bei der Spitze oder danach?',
            detailed: T`Nach der Spitze $R_{eH}$ fällt die Spannung kurz ab; die Probe fließt dann bei fast gleicher, etwas tieferer Spannung weiter. Diese Spannung ist die untere Streckgrenze $R_{eL}$.`,
            short: T`Fließen im Lüdersbereich bei $R_{eL}$.`,
          },
        ]
      : []),
    {
      id: 'einschnuerung',
      answer: 'Rm',
      question: 'Tippe auf die Stelle, an der die Einschnürung beginnt.',
      hint: 'Solange die Verfestigung die Verkleinerung des Querschnitts ausgleicht, steigt die Nennspannung. Wo hört das auf?',
      detailed: T`Bis zum Maximum $R_m$ dehnt sich die Probe gleichmäßig und verfestigt sich. Ab dort wird der Querschnitt an einer Stelle schneller kleiner, als die Verfestigung ausgleichen kann: Die Einschnürung beginnt, und die Nennspannung fällt.`,
      short: T`Die Einschnürung beginnt bei $R_m$.`,
    },
    {
      id: 'hoechste',
      answer: 'Rm',
      question: 'Tippe auf die Stelle mit der höchsten Nennspannung des ganzen Versuchs.',
      hint: 'Vergleiche die Höhe der Stellen über der ε-Achse, auch die in der Lupe (sie hat einen anderen Maßstab).',
      detailed: T`Die höchste Nennspannung ist die Zugfestigkeit $R_m$, das Maximum der großen Kurve. Die Streckgrenzen in der Lupe liegen tiefer; die Lupe dehnt nur den Anfang. Beim Bruch ist die Nennspannung schon wieder gefallen.`,
      short: T`Höchste Nennspannung: $R_m$.`,
    },
  ]
}

// Typischer Fehler, wenn man für die gefragte Stelle die Stelle tapped wählt
export function pointMixup(asked: PointQuestion, tapped: TensilePointKind): string {
  const yieldPoints: readonly TensilePointKind[] = ['ReH', 'ReL', 'Rp']
  if (asked.answer === 'ReH' && tapped === 'ReL') return 'wk-zv-reh-rel'
  if (asked.answer === 'ReL' && tapped === 'ReH') return 'wk-zv-reh-rel'
  if (asked.answer === 'Rp' && tapped === 'tot02') return 'wk-zv-rp-gesamt'
  if (asked.id === 'bleibend' && tapped === 'Rm') return 'wk-zv-bleibend-einschnuerung'
  if (asked.id === 'einschnuerung' && yieldPoints.includes(tapped)) return 'wk-zv-einschnuerung-re'
  if ((asked.answer === 'Rm' && tapped === 'bruch') || (asked.answer === 'bruch' && tapped === 'Rm')) return 'wk-zv-rm-bruch'
  if ((asked.answer === 'Rm' && yieldPoints.includes(tapped)) || (yieldPoints.includes(asked.answer) && tapped === 'Rm')) return 'wk-zv-rm-streckgrenze'
  return 'wk-zv-punkt-verwechselt'
}

const spotChoice = (spot: string, label: string, correct: boolean, rule?: string): Choice => ({
  id: correct ? 'richtig' : `falsch-${spot}`,
  content: `${label} ${spot}`,
  spot,
  correct,
  ...(rule ? { errorRuleId: rule, whyWrong: wkErrorRule(rule).why } : {}),
})

export function pointStep(s: TensileSpec, q: PointQuestion, kinds: readonly TensilePointKind[], hideParallel: boolean): GuidedStep | null {
  const sorted = sortPoints(kinds)
  const figure = tensileFigureId(tensileSpecId(s), 'lupe', `n-${sorted.join('.')}`)
  if (!wkFigureById(figure) || !sorted.includes(q.answer)) return null
  const n = sorted.indexOf(q.answer) + 1
  const choices = sorted.map((k, i) => (k === q.answer ? spotChoice(String(i + 1), 'Stelle', true) : spotChoice(String(i + 1), 'Stelle', false, pointMixup(q, k))))
  return {
    id: q.id,
    title: 'Stelle antippen',
    question: hideParallel && q.answer === 'Rp' ? `${q.question} Die Parallele ist nicht eingezeichnet.` : q.question,
    choices,
    hint: q.hint,
    explanation: { detailed: `Stelle ${n}: ${q.detailed}`, short: `Stelle ${n}. ${q.short}` },
    established: T`\text{Stelle ${n}}`,
    cards: q.answer === 'Rp' ? DEHNGRENZE : KURVE,
    figure,
  }
}

// ---------------------------------------------------------------- Fragen nach Bereichen

const REGION_QUESTIONS: Readonly<Record<TensileRegion, { readonly question: string; readonly detailed: string; readonly short: string }>> = {
  elastisch: {
    question: 'Tippe auf den Bereich, in dem die Probe nach dem Entlasten wieder ganz ihre alte Länge hat.',
    detailed: T`Ganz zurück geht die Verformung nur im elastischen Bereich: auf der Hookeschen Geraden bis $R_{eH}$. Maßstäblich steht sie fast senkrecht, weil die elastische Dehnung nur Zehntelprozent beträgt.`,
    short: 'Elastisch: die fast senkrechte Hookesche Gerade.',
  },
  lueders: {
    question: 'Tippe auf den Bereich, in dem die Probe bei fast gleicher Spannung fließt.',
    detailed: T`Nach der Spitze $R_{eH}$ fließt die Probe bei fast gleicher Spannung $R_{eL}$ weiter: der Lüdersbereich, ein kurzes, fast waagrechtes Stück. Die Dehnung dort bleibt nach dem Entlasten.`,
    short: T`Lüdersbereich: fast waagrecht bei $R_{eL}$.`,
  },
  gleichmass: {
    question: 'Tippe auf den Bereich, in dem sich die Probe gleichmäßig verlängert und dabei fester wird.',
    detailed: T`Nach dem Lüdersbereich steigt die Spannung wieder: Der Werkstoff verfestigt sich, und die Probe dehnt sich über die ganze Messlänge gleichmäßig. Das geht bis zum Maximum $R_m$; die bleibende Dehnung dort ist die Gleichmaßdehnung $A_g$.`,
    short: T`Gleichmäßige Dehnung mit Verfestigung bis $R_m$.`,
  },
  einschnuerung: {
    question: 'Tippe auf den Bereich, in dem die Nennspannung fällt, obwohl der Werkstoff nicht schwächer wird.',
    detailed: T`Nach $R_m$ schnürt sich die Probe an einer Stelle ein. Die Nennspannung $F/S_0$ fällt, weil die Kraft kleiner wird, während man weiter durch den alten Querschnitt $S_0$ teilt. Die wahre Spannung im dünnen Querschnitt steigt dagegen bis zum Bruch.`,
    short: T`Einschnürung: nach $R_m$ bis zum Bruch.`,
  },
}

export function regionMixup(asked: TensileRegion, tapped: TensileRegion): string {
  const pair = (a: TensileRegion, b: TensileRegion) => (asked === a && tapped === b) || (asked === b && tapped === a)
  if (pair('gleichmass', 'einschnuerung')) return 'wk-zv-bereich-einschnuerung'
  if (pair('elastisch', 'lueders')) return 'wk-zv-bereich-lueders'
  return 'wk-zv-bereich-verwechselt'
}

function regionStep(s: TensileSpec, asked: TensileRegion): GuidedStep | null {
  const figure = tensileFigureId(tensileSpecId(s), 'bereiche')
  if (!wkFigureById(figure)) return null
  const n = TENSILE_REGIONS.indexOf(asked) + 1
  const q = REGION_QUESTIONS[asked]
  return {
    id: `bereich-${asked}`,
    title: 'Bereich antippen',
    question: q.question,
    choices: TENSILE_REGIONS.map((r, i) => (r === asked ? spotChoice(String(i + 1), 'Bereich', true) : spotChoice(String(i + 1), 'Bereich', false, regionMixup(asked, r)))),
    hint: 'Geh die Kurve von links nach rechts durch: Steigt die Spannung, bleibt sie fast gleich oder fällt sie? Geht die Dehnung beim Entlasten zurück?',
    explanation: { detailed: `Bereich ${n}: ${q.detailed}`, short: `Bereich ${n}. ${q.short}` },
    established: T`\text{Bereich ${n}}`,
    cards: KURVE,
    figure,
  }
}

// ---------------------------------------------------------------- Aufgabe

const STEEL: TensileClass = 'baustahl'
const SMOOTH: readonly TensileClass[] = TENSILE_CLASSES.filter((c) => c !== STEEL)

const showsFocus = (steps: readonly GuidedStep[], focus: string | undefined) => !focus || steps.some((x) => x.choices.some((c) => c.errorRuleId === focus))

function tapTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): WkCalc | null {
  for (let attempt = 0; attempt < (focus ? 80 : 8); attempt++) {
    // Untertyp: Kurve mit (aus) oder ohne (stetig) ausgeprägte Streckgrenze
    const ausgepraegt = sub === 'aus' ? true : sub === 'stetig' ? false : rng.chance(0.5)
    const cls = ausgepraegt ? STEEL : rng.pick(SMOOTH)
    const s = randomSpec(rng, cls)
    const points: TensilePointKind[] = ausgepraegt ? ['ReH', 'ReL', 'Rm', 'bruch'] : level === 1 ? ['Rp', 'Rm', 'bruch'] : ['tot02', 'Rp', 'Rm', 'bruch']
    const steps: (GuidedStep | null)[] = []
    let form: string
    if (level === 1) {
      const q = NAMES[rng.pick(points as ('ReH' | 'ReL' | 'Rp' | 'Rm' | 'bruch')[])]
      steps.push(pointStep(s, q, points, false))
      form = q.id
    } else if (level === 2) {
      const byRegion = ausgepraegt && rng.chance(0.4)
      if (byRegion) {
        const region = rng.pick(TENSILE_REGIONS)
        steps.push(regionStep(s, region))
        form = `bereich-${region}`
      } else {
        const q = rng.pick(meaningQuestions(s))
        steps.push(pointStep(s, q, points, false))
        form = q.id
      }
    } else if (!ausgepraegt) {
      const second = rng.pick(meaningQuestions(s))
      steps.push(pointStep(s, NAMES.Rp, points, true), pointStep(s, second, points, false))
      form = `rp+${second.id}`
    } else {
      const first = rng.pick(meaningQuestions(s))
      const region = rng.pick(TENSILE_REGIONS)
      steps.push(pointStep(s, first, points, false), regionStep(s, region))
      form = `${first.id}+bereich-${region}`
    }
    if (steps.some((x) => !x)) continue
    const done = steps as GuidedStep[]
    if (!showsFocus(done, focus) && attempt < (focus ? 79 : 7)) continue
    return {
      task: {
        ref,
        instruction: 'Tippe in der σ-ε-Kurve an',
        note: `Zugversuch an einer Probe aus einem Werkstoff der Gruppe „${TENSILE_CLASS_NAMES[cls].name}“, Kennwerte erfunden, aber typisch. Die Kurve zeigt die Nennspannung über der Gesamtdehnung; die Lupe dehnt den steilen Anfang.`,
        steps: done,
        cards: [...new Set(done.flatMap((x) => x.cards ?? []))],
        resultText: done.map((x) => x.explanation.short).join(' '),
        resultFigure: tensileFigureId(tensileSpecId(s), ...(done.some((x) => x.id.startsWith('bereich-')) && level !== 3 ? ['bereiche', 'namen'] : ['lupe', 'namen', ...(ausgepraegt ? [] : ['parallele'])])),
      },
      form: `zv-tippen:${level}:${cls}:${form}`,
      substance: cls,
    }
  }
  return null
}

export const ZUG_TAP_RULES: readonly string[] = [
  'wk-zv-reh-rel',
  'wk-zv-rm-bruch',
  'wk-zv-rm-streckgrenze',
  'wk-zv-rp-gesamt',
  'wk-zv-einschnuerung-re',
  'wk-zv-bleibend-einschnuerung',
  'wk-zv-punkt-verwechselt',
  'wk-zv-bereich-einschnuerung',
  'wk-zv-bereich-lueders',
  'wk-zv-bereich-verwechselt',
]

export const ZUG_TAP_GENERATORS: readonly WkGenerator[] = [
  {
    kind: 'zv-tippen',
    part: 'kennwerte',
    weights: { 1: 1, 2: 1, 3: 1 },
    errors: ZUG_TAP_RULES,
    generate: (level, rng, ref, focus) => tapTask(level, rng, ref, focus),
    example: (level, rng, sub) => tapTask(level, rng, { level, seed: 1 }, undefined, sub),
  },
]
