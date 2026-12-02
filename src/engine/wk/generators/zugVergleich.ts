import { tolerantWrongs } from '../../chem/generators/shared.ts'
import { stepShowsError } from '../../guided/match.ts'
import type { GuidedStep } from '../../guided/types.ts'
import { formatLatex, readNumber, roundSignificant } from '../../quantity/numberDe.ts'
import { type Rational, ratCmp, ratDiv } from '../../rational.ts'
import type { Rng } from '../../random/rng.ts'
import type { Level, TaskRef } from '../../tasks/taskNumber.ts'
import {
  CLASS_SHAPES,
  type Criterion,
  MATERIAL_CLASSES,
  MATERIAL_CLASS_NAMES,
  type MaterialClass,
  type Verdict,
  comparePair,
  toughness,
  verdictOf,
  yieldRatio,
} from '../compare.ts'
import { classesFigureId, compareFigureId } from '../figures.ts'
import { TENSILE_CLASSES, TENSILE_CLASS_NAMES, type TensileClass, type TensileSpec, randomSpec, yieldStrength } from '../tensile.ts'
import { type WkCalc, type WkGenerator, type WrongValue, wkChoices } from './shared.ts'

// Rechenarten „Werkstoffe vergleichen“ im Thema „Zugversuch“ (M5 Schritt 4b-2, docs/WERKSTOFFKUNDE.md Kapitel 2 Teil 1, Schema 10):
// - zv-vergleich: zwei σ-ε-Kurven A und B aus erfundenen, typischen Kennwerten (tensile.ts). Grundlagen: fester oder steifer? (ein
//   Schritt); Vertiefung: drei der vier Fragen fester, steifer, besser umformbar, zäher; Klausurniveau: steifer, Streckgrenzenverhältnis
//   aus der Liste der Kennwerte, besser umformbar, zäher. Gefragt wird nur, was eindeutig ist (verdictOf in compare.ts); jede falsche
//   Antwort trägt den Fehler, mit dem man auf sie käme (falsches Merkmal der Kurve), sonst „Unterschied übersehen“.
// - zv-klassen: drei schematische Kurven (Keramik, Metall, Thermoplast) mit Nummern. Grundlagen: Welche Kurve gehört zu …?
//   Vertiefung: zwei Klassen zuordnen, dann eine Eigenschaft (am steifsten, am weitesten dehnbar, spröde, am wenigsten fest).

const T = String.raw
const VERGLEICH = ['wk-zv-vergleich']
const KLASSEN = ['wk-zv-klassen']

const num = (r: Rational) => formatLatex(r)
const shown = (r: Rational) => roundSignificant(r).value
const eq = (r: Rational) => (ratCmp(shown(r), r) === 0 ? '=' : T`\approx`)
const dec = (x: number) => readNumber(String(x))!
const deText = (x: number) => String(x).replace('.', '{,}')

// ---------------------------------------------------------------- Zwei Kurven A und B

const SENTENCES: Readonly<Record<Criterion, { readonly one: (x: 'A' | 'B') => string; readonly same: string; readonly question: string; readonly title: string }>> = {
  fest: { one: (x) => `Werkstoff ${x} ist fester.`, same: 'Beide sind gleich fest.', question: 'Welcher Werkstoff ist fester?', title: 'Fester' },
  steif: { one: (x) => `Werkstoff ${x} ist steifer.`, same: 'Beide sind gleich steif.', question: 'Welcher Werkstoff ist steifer?', title: 'Steifer' },
  umform: { one: (x) => `Werkstoff ${x} lässt sich leichter umformen.`, same: 'Beide lassen sich gleich leicht umformen.', question: 'Welcher Werkstoff lässt sich besser umformen?', title: 'Besser umformbar' },
  zaeh: { one: (x) => `Werkstoff ${x} ist zäher.`, same: 'Beide sind gleich zäh.', question: 'Welcher Werkstoff ist zäher?', title: 'Zäher' },
}

const HINTS: Readonly<Record<Criterion, string>> = {
  fest: 'Festigkeit ist die höchste Spannung, die der Werkstoff erträgt. Wo steht sie in der Kurve?',
  steif: 'Steifigkeit zeigt sich am Anfang der Kurve. Schalte auf „Anfang“ um, wenn du die Geraden nicht unterscheiden kannst.',
  umform: 'Umformen heißt bleibend verformen, ohne dass es bricht. Welche zwei Kennwerte sagen das?',
  zaeh: 'Zäh heißt: viel Arbeit aufnehmen, bevor es bricht. Wie zeigt sich Arbeit im σ-ε-Diagramm?',
}

// Fehler einer falschen Antwort: welches falsche Merkmal der Kurve führt auf diesen Werkstoff (y) statt auf den richtigen (x)?
function wrongLetterRule(c: Criterion, y: TensileSpec, x: TensileSpec): string {
  const more = (p: number, q: number) => p > q * 1.05
  if (c === 'fest') return more(y.A, x.A) ? 'wk-zv-vg-fest-dehnung' : y.E > x.E ? 'wk-zv-vg-fest-steigung' : 'wk-zv-vg-merkmal'
  if (c === 'steif') return more(y.Rm, x.Rm) ? 'wk-zv-vg-steif-fest' : more(y.A, x.A) || more(x.A, y.A) ? 'wk-zv-vg-steif-dehnung' : 'wk-zv-vg-merkmal'
  if (c === 'umform') return more(y.Rm, x.Rm) ? 'wk-zv-vg-umform-fest' : 'wk-zv-vg-umform-verhaeltnis'
  return more(y.Rm, x.Rm) ? 'wk-zv-vg-zaeh-fest' : more(y.A, x.A) ? 'wk-zv-vg-zaeh-dehnung' : y.E > x.E ? 'wk-zv-vg-zaeh-steif' : 'wk-zv-vg-merkmal'
}

const nameOf = (s: TensileSpec) => TENSILE_CLASS_NAMES[s.cls].name

function whyText(c: Criterion, v: Verdict, a: TensileSpec, b: TensileSpec): { detailed: string; short: string } {
  const better = v === 'B' ? 'B' : 'A'
  if (c === 'fest')
    return {
      detailed: T`Fester ist der Werkstoff, der die höhere Spannung erträgt: Sein Maximum $R_m$ liegt höher (A: $${a.Rm}\,\mathrm{N/mm^2}$, B: $${b.Rm}\,\mathrm{N/mm^2}$). Auch seine Streckgrenze liegt höher. Wie weit die Kurve nach rechts reicht oder wie steil sie beginnt, sagt über die Festigkeit nichts.`,
      short: T`Höheres Maximum $R_m$: Werkstoff ${better}.`,
    }
  if (c === 'steif')
    return v === 'gleich'
      ? {
          detailed: T`Die Steifigkeit steht in der Steigung der Hookeschen Geraden, dem E-Modul. Beide Werkstoffe sind ${E_GROUP[a.cls]} mit $E = ${a.E}\,\mathrm{GPa}$: Ihre Geraden liegen aufeinander. Dass einer fester ist, ändert daran nichts.`,
          short: T`Gleiche Steigung, gleicher E-Modul: gleich steif.`,
        }
      : {
          detailed: T`Die Steifigkeit steht in der Steigung der Hookeschen Geraden, dem E-Modul: A ist ${articleName(a)} mit $E = ${a.E}\,\mathrm{GPa}$, B ${articleName(b)} mit $E = ${b.E}\,\mathrm{GPa}$. Die steilere Gerade gehört zu ${better}; bei gleicher Spannung dehnt er sich elastisch weniger.`,
          short: T`Steilere Hookesche Gerade (größeres $E$): Werkstoff ${better}.`,
        }
  if (c === 'umform') {
    const [ra, rb] = [yieldRatio(a), yieldRatio(b)]
    return {
      detailed: T`Gut umformbar heißt: viel bleibende Dehnung bis zum Bruch und eine Streckgrenze weit unter $R_m$. ${better} hat die größere Bruchdehnung (A: $${deText(a.A)}\,\%$, B: $${deText(b.A)}\,\%$) und das kleinere Streckgrenzenverhältnis (A: $${num(shown(dec(ra)))}$, B: $${num(shown(dec(rb)))}$).`,
      short: T`Mehr Bruchdehnung, kleineres Streckgrenzenverhältnis: Werkstoff ${better}.`,
    }
  }
  const [ta, tb] = [Math.round(toughness(a)), Math.round(toughness(b))]
  return {
    detailed: T`Zäh ist, wer bis zum Bruch viel Arbeit aufnimmt. Diese Arbeit je Volumen ist die Fläche unter der σ-ε-Kurve: unter A etwa $${ta}\,\mathrm{J/cm^3}$, unter B etwa $${tb}\,\mathrm{J/cm^3}$. Höhe und Länge der Kurve zählen also beide; „Fläche zeigen“ tönt sie.`,
    short: T`Mehr Fläche unter der Kurve: Werkstoff ${better}.`,
  }
}

// Gruppe gleichen E-Moduls in der Mehrzahl (gleich steif)
const E_GROUP: Readonly<Record<TensileClass, string>> = { baustahl: 'Stähle', verguetung: 'Stähle', aluminium: 'Aluminiumlegierungen', titan: 'Titanlegierungen' }

const articleName = (s: TensileSpec) => `${s.cls === 'baustahl' ? 'ein unlegierter Baustahl' : s.cls === 'verguetung' ? 'ein Vergütungsstahl' : `eine ${nameOf(s)}`}`

// Entscheidungsschritt: A, B oder beide gleich; falsche Antworten mit ihrem Fehler
function decideStep(rng: Rng, c: Criterion, a: TensileSpec, b: TensileSpec, figure: string, focus?: string): GuidedStep {
  const v = verdictOf(a, b, c)!
  const s = SENTENCES[c]
  const contentOf = (x: Verdict) => (x === 'gleich' ? s.same : s.one(x))
  const wrong: WrongValue[] = (['A', 'B', 'gleich'] as const)
    .filter((x) => x !== v)
    .map((x) => {
      const rule =
        x === 'gleich' ? (c === 'fest' && a.E === b.E ? 'wk-zv-vg-fest-steigung' : 'wk-zv-vg-gleich') : wrongLetterRule(c, x === 'A' ? a : b, v === 'A' ? a : v === 'B' ? b : x === 'A' ? b : a)
      return { rule, key: contentOf(x), content: contentOf(x) }
    })
  // beide gleich richtig (gleich steif): je Buchstabe der Fehler, mit dem man ihn für steifer hielte
  const fixed = v === 'gleich' ? wrong.map((w) => ({ ...w, rule: w.key.includes(' A ') ? steifWhenSame(a, b) : steifWhenSame(b, a) })) : wrong
  const why = whyText(c, v, a, b)
  return {
    id: c,
    title: s.title,
    question: s.question,
    choices: wkChoices(rng, { key: contentOf(v), content: contentOf(v) }, fixed, focus),
    hint: HINTS[c],
    explanation: why,
    established: T`\text{${contentOf(v).replace('.', '')}}`,
    cards: VERGLEICH,
    figure,
  }
}

// gleich steif, aber Werkstoff y gewählt: höher (fester) oder anders weit dehnbar
const steifWhenSame = (y: TensileSpec, x: TensileSpec) =>
  y.Rm > x.Rm * 1.05 ? 'wk-zv-vg-steif-fest' : y.A > x.A * 1.05 || x.A > y.A * 1.05 ? 'wk-zv-vg-steif-dehnung' : 'wk-zv-vg-merkmal'

// Streckgrenzenverhältnis eines Werkstoffs aus der Liste der Kennwerte (Klausurniveau)
function ratioStep(rng: Rng, s: TensileSpec, letter: 'A' | 'B', figure: string, focus?: string): GuidedStep {
  const re = dec(yieldStrength(s))
  const rm = dec(s.Rm)
  const value = ratDiv(re, rm)
  const latex = (r: Rational) => num(shown(r))
  const wrongs = [
    { rule: 'wk-zv-mw-verh-kehrwert', value: ratDiv(rm, re) },
    { rule: 'wk-zv-vg-verh-abstand', value: dec(1 - yieldStrength(s) / s.Rm) },
    ...(s.yield.kind === 'ausgepraegt' ? [{ rule: 'wk-zv-mw-verh-untere', value: ratDiv(dec(s.yield.ReL), rm) }] : []),
  ]
  const sym = s.yield.kind === 'ausgepraegt' ? 'R_{eH}' : 'R_{p0{,}2}'
  return {
    id: 'verhaeltnis',
    title: `Streckgrenzenverhältnis von ${letter}`,
    question: T`Wie groß ist das Streckgrenzenverhältnis von Werkstoff ${letter}? Die Kennwerte stehen unter dem Bild.`,
    choices: wkChoices(rng, { key: latex(value), content: `$${latex(value)}$` }, tolerantWrongs(value, wrongs, latex), focus),
    hint: 'Das Streckgrenzenverhältnis setzt die Spannung, ab der der Werkstoff fließt, ins Verhältnis zur höchsten Spannung.',
    explanation: {
      detailed: T`$\frac{${sym}}{R_m} = \frac{${yieldStrength(s)}\,\mathrm{N/mm^2}}{${s.Rm}\,\mathrm{N/mm^2}} ${eq(value)} ${latex(value)}$. Je kleiner es ist, desto weiter liegt die Streckgrenze unter $R_m$ und desto mehr lässt sich der Werkstoff bleibend verformen, bevor er einschnürt.`,
      short: T`$\frac{${sym}}{R_m} ${eq(value)} ${latex(value)}$`,
    },
    established: T`\frac{${sym}}{R_m}\ \text{von ${letter}} ${eq(value)} ${latex(value)}`,
    cards: VERGLEICH,
    figure,
  }
}

// Gruppen der Paare: mit zwei Stählen (gleich steif) und gemischten Paaren
const PAIR_CLASSES: readonly TensileClass[] = TENSILE_CLASSES

function buildCompare(level: Level, rng: Rng, focus?: string): { steps: GuidedStep[]; note: string; form: string; result: string; resultFigure: string } | null {
  let asked: Criterion[]
  if (level === 1) asked = [rng.pick(['fest', 'steif'] as const)]
  else if (level === 2) {
    const all: Criterion[] = ['fest', 'steif', 'umform', 'zaeh']
    const drop = rng.pick(all)
    asked = all.filter((c) => c !== drop)
  } else asked = rng.chance(0.5) ? ['fest', 'steif', 'umform', 'zaeh'] : ['steif', 'umform', 'zaeh']
  const pair = comparePair(rng, randomSpec, PAIR_CLASSES, asked)
  if (!pair) return null
  const [a, b] = pair
  // fester nur, wenn Zugfestigkeit und Streckgrenze dasselbe sagen (beide sind Festigkeitswerte)
  if (asked.includes('fest') && (verdictOf(a, b, 'fest') === 'A') !== yieldStrength(a) > yieldStrength(b)) return null
  const whole = compareFigureId(a, b)
  const start = compareFigureId(a, b, 'anfang')
  const steps: GuidedStep[] = []
  const letter = rng.pick(['A', 'B'] as const)
  for (const c of asked) {
    if (c === 'umform' && level === 3) {
      steps.push(ratioStep(rng, letter === 'A' ? a : b, letter, compareFigureId(a, b, 'werte'), focus))
    }
    steps.push(decideStep(rng, c, a, b, c === 'steif' ? start : level === 3 ? compareFigureId(a, b, 'werte') : whole, focus))
  }
  const verdicts = asked.map((c) => `${c}-${verdictOf(a, b, c)}`)
  return {
    steps,
    note: T`Das Bild zeigt die σ-ε-Kurven zweier Werkstoffe A und B mit erfundenen, aber typischen Kennwerten.`,
    form: `${asked.join('.')}:${a.cls}-${b.cls}:${verdicts.join('.')}${level === 3 ? `:verh-${letter}` : ''}`,
    result: asked.map((c) => (verdictOf(a, b, c) === 'gleich' ? SENTENCES[c].same : SENTENCES[c].one(verdictOf(a, b, c) as 'A' | 'B'))).join(' '),
    resultFigure: compareFigureId(a, b, 'flaeche'),
  }
}


function compareTask(level: Level, rng: Rng, ref: TaskRef, focus?: string): WkCalc | null {
  for (let attempt = 0; attempt < (focus ? 80 : 30); attempt++) {
    const built = buildCompare(level, rng, focus)
    if (!built || built.steps.some((s) => s.choices.length < 3)) continue
    if (focus && !built.steps.some((s) => stepShowsError(s, focus)) && attempt < 79) continue
    return {
      task: {
        ref,
        instruction: level === 1 ? 'Vergleiche zwei Kurven' : 'Vergleiche zwei Werkstoffe',
        note: built.note,
        steps: built.steps,
        cards: VERGLEICH,
        resultText: built.result,
        resultFigure: built.resultFigure,
      },
      form: `zv-vergleich:${level}:${built.form}`,
      substance: `vergleich-${built.form.split(':')[1]}`,
    }
  }
  return null
}

export const ZUG_COMPARE_RULES: readonly string[] = [
  'wk-zv-vg-fest-dehnung',
  'wk-zv-vg-fest-steigung',
  'wk-zv-vg-steif-fest',
  'wk-zv-vg-steif-dehnung',
  'wk-zv-vg-umform-fest',
  'wk-zv-vg-umform-verhaeltnis',
  'wk-zv-vg-zaeh-fest',
  'wk-zv-vg-zaeh-dehnung',
  'wk-zv-vg-zaeh-steif',
  'wk-zv-vg-gleich',
  'wk-zv-vg-merkmal',
  'wk-zv-vg-verh-abstand',
  'wk-zv-mw-verh-kehrwert',
  'wk-zv-mw-verh-untere',
]

// ---------------------------------------------------------------- Drei Werkstoffklassen

const PAIR_RULE = (x: MaterialClass, y: MaterialClass) => {
  const pair = [x, y].sort().join('-')
  return pair === 'keramik-metall' ? 'wk-zv-kl-keramik-metall' : pair === 'kunststoff-metall' ? 'wk-zv-kl-metall-kunststoff' : 'wk-zv-kl-keramik-kunststoff'
}

const CLASS_LOOK: Readonly<Record<MaterialClass, string>> = {
  keramik: 'Keramik steigt am steilsten und gerade an und bricht, ohne vorher zu fließen',
  metall: 'Metall steigt steil an, fließt, verfestigt sich bis zum Maximum und schnürt ein',
  kunststoff: 'ein Thermoplast steigt flach an, erreicht nur eine kleine Spannung und dehnt sich sehr weit',
}
const DATIVE: Readonly<Record<MaterialClass, string>> = { keramik: 'einer Keramik', metall: 'einem Metall', kunststoff: 'einem Thermoplast' }

function identifyStep(rng: Rng, order: readonly MaterialClass[], cls: MaterialClass, figure: string, index: number, focus?: string): GuidedStep {
  const label = (i: number) => `Kurve ${i + 1}`
  const right = order.indexOf(cls)
  const wrong: WrongValue[] = order.flatMap((c, i) => (c === cls ? [] : [{ rule: PAIR_RULE(cls, c), key: label(i), content: label(i) }]))
  return {
    id: index === 0 ? 'klasse' : 'klasse-2',
    title: MATERIAL_CLASS_NAMES[cls],
    question: `Welche Kurve gehört zu ${DATIVE[cls]}?`,
    choices: wkChoices(rng, { key: label(right), content: label(right) }, wrong, focus),
    hint: 'Achte auf drei Dinge: wie steil die Kurve beginnt, ob sie vor dem Bruch fließt und wie weit sie nach rechts reicht.',
    explanation: {
      detailed: `${CLASS_LOOK[cls].charAt(0).toUpperCase()}${CLASS_LOOK[cls].slice(1)}: Das ist ${label(right)}.`,
      short: `${label(right)}: ${MATERIAL_CLASS_NAMES[cls]}.`,
    },
    established: T`\text{${label(right)}: ${MATERIAL_CLASS_NAMES[cls]}}`,
    cards: KLASSEN,
    figure,
  }
}

type Property = 'steif' | 'dehnbar' | 'sproede' | 'schwach'
const PROPERTIES: Readonly<Record<Property, { readonly answer: MaterialClass; readonly question: string; readonly rule: string; readonly detailed: string; readonly title: string }>> = {
  steif: {
    answer: 'keramik',
    question: 'Welcher der drei Werkstoffe ist am steifsten?',
    rule: 'wk-zv-kl-steif',
    title: 'Am steifsten',
    detailed: 'Steif heißt: großer E-Modul, also die steilste Gerade am Anfang. Das ist die Keramik; der Thermoplast ist am wenigsten steif. Steif heißt aber nicht zäh: Die Keramik bricht, ohne sich bleibend zu verformen.',
  },
  dehnbar: {
    answer: 'kunststoff',
    question: 'Welcher der drei Werkstoffe lässt sich bis zum Bruch am weitesten dehnen?',
    rule: 'wk-zv-kl-dehnbar',
    title: 'Am weitesten dehnbar',
    detailed: 'Die Bruchdehnung steht am Ende der Kurve: Am weitesten nach rechts reicht der Thermoplast, dann folgt das Metall, die Keramik bricht fast sofort. Bei der Steifigkeit ist die Reihenfolge genau umgekehrt.',
  },
  sproede: {
    answer: 'keramik',
    question: 'Welcher der drei Werkstoffe bricht spröde, ohne sich vorher bleibend zu verformen?',
    rule: 'wk-zv-kl-sproede',
    title: 'Spröde',
    detailed: 'Spröde heißt: Die Kurve bleibt bis zum Bruch eine Gerade, es gibt kein Fließen. So sieht die Kurve der Keramik aus. Metall und Thermoplast fließen vorher, das Metall schnürt sogar ein.',
  },
  schwach: {
    answer: 'kunststoff',
    question: 'Welcher der drei Werkstoffe ist am wenigsten fest?',
    rule: 'wk-zv-kl-fest',
    title: 'Am wenigsten fest',
    detailed: 'Die Festigkeit steht in der Höhe der Kurve. Der Thermoplast bleibt ganz unten; seine Zugfestigkeit liegt etwa eine Zehnerpotenz unter der eines Metalls, auch wenn er sich sehr weit dehnen lässt.',
  },
}

function propertyStep(rng: Rng, p: Property, figure: string, focus?: string): GuidedStep {
  const spec = PROPERTIES[p]
  const wrong: WrongValue[] = MATERIAL_CLASSES.filter((c) => c !== spec.answer).map((c) => ({ rule: spec.rule, key: MATERIAL_CLASS_NAMES[c], content: MATERIAL_CLASS_NAMES[c] }))
  return {
    id: 'eigenschaft',
    title: spec.title,
    question: spec.question,
    choices: wkChoices(rng, { key: MATERIAL_CLASS_NAMES[spec.answer], content: MATERIAL_CLASS_NAMES[spec.answer] }, wrong, focus),
    hint: 'Lies die Eigenschaft an der Stelle der Kurve ab, an der sie steht: Steigung, Höhe oder Ende.',
    explanation: { detailed: spec.detailed, short: `${MATERIAL_CLASS_NAMES[spec.answer]}.` },
    established: T`\text{${spec.title}: ${MATERIAL_CLASS_NAMES[spec.answer]}}`,
    cards: KLASSEN,
    figure,
  }
}

function classesTask(level: Level, rng: Rng, ref: TaskRef, focus?: string): WkCalc | null {
  for (let attempt = 0; attempt < (focus ? 60 : 10); attempt++) {
    const order = rng.shuffle([...MATERIAL_CLASSES])
    const variant = rng.int(0, CLASS_SHAPES.length - 1)
    const figure = classesFigureId(order, variant)
    const first = rng.pick(MATERIAL_CLASSES)
    const steps: GuidedStep[] = [identifyStep(rng, order, first, figure, 0, focus)]
    let form = `${first}`
    if (level === 2) {
      const second = rng.pick(MATERIAL_CLASSES.filter((c) => c !== first))
      const p = rng.pick(['steif', 'dehnbar', 'sproede', 'schwach'] as const)
      steps.push(identifyStep(rng, order, second, figure, 1, focus), propertyStep(rng, p, figure, focus))
      form = `${first}.${second}:${p}`
    }
    if (focus && !steps.some((s) => stepShowsError(s, focus)) && attempt < 59) continue
    return {
      task: {
        ref,
        instruction: level === 1 ? 'Ordne die Kurve zu' : 'Ordne die Kurven zu',
        note: 'Das Bild zeigt schematisch die σ-ε-Kurven einer Keramik, eines Metalls und eines Thermoplasts, ohne Zahlen und nicht maßstäblich.',
        steps,
        cards: KLASSEN,
        resultText: order.map((c, i) => `Kurve ${i + 1}: ${MATERIAL_CLASS_NAMES[c]}`).join(', '),
        resultFigure: classesFigureId(order, variant, true),
      },
      form: `zv-klassen:${level}:${form}:${order.join('-')}:v${variant}`,
      substance: `klassen-${order.join('-')}`,
    }
  }
  return null
}

export const ZUG_CLASS_RULES: readonly string[] = ['wk-zv-kl-keramik-metall', 'wk-zv-kl-metall-kunststoff', 'wk-zv-kl-keramik-kunststoff', 'wk-zv-kl-steif', 'wk-zv-kl-dehnbar', 'wk-zv-kl-sproede', 'wk-zv-kl-fest']

export const ZUG_COMPARE_GENERATORS: readonly WkGenerator[] = [
  {
    kind: 'zv-vergleich',
    part: 'vergleich',
    weights: { 1: 0.5, 2: 0.6, 3: 0.6 },
    errors: ZUG_COMPARE_RULES,
    generate: (level, rng, ref, focus) => compareTask(level, rng, ref, focus),
    example: (level, rng) => compareTask(level, rng, { level, seed: 1 }),
  },
  {
    kind: 'zv-klassen',
    part: 'vergleich',
    weights: { 1: 0.5, 2: 0.4 },
    errors: ZUG_CLASS_RULES,
    generate: (level, rng, ref, focus) => classesTask(level, rng, ref, focus),
    example: (level, rng) => classesTask(level, rng, { level, seed: 1 }),
  },
]
