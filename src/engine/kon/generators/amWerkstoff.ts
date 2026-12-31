import type { GuidedStep, MatchRow } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import { type Rational, rat, ratMul, ratToNumber } from '../../rational.ts'
import { FILAMENT_CASES, type FilamentCase, PLASTICS, type Plastic, type PrintJob, STRUCTURES, TIERS, type TierId, machineCost, materialCost, mouldedCost, printCost, printedCost, structure, tier, toolLimit } from '../additive.ts'
import { CURVES, CURVE_IDS, type CurveId, curvesId, pyramidId, toolCostsId } from '../amFigures.ts'
import { countTex, moneyNumber, moneyTex, numberTex, pieceTex } from '../format.ts'
import { type Amount, amountStep, complete, showsFocus } from './kostenShared.ts'
import { type KonGenerator, type KonWrong, cap, ex, konChoices, rowTrap, subset } from './shared.ts'

// Werkstoffe und Kosten der additiven Fertigung (M15 Schritt 9, Vorlesung UF 71, FGK 152–153, 159, Stoff docs/konstruktion/konstruktion-teil2.md):
// - ad-dreieck: Dreieck der Druck-Kunststoffe beschriften, Aufbau der Kunststoffe
// - ad-kunststoff: passenden Kunststoff wählen, Preis begründen
// - ad-druckkosten (frei): Maschinenzeit und Werkstoff
// - ad-werkzeug (frei): Drucken gegen Spritzgießen, Stückzahl, ab der sich das Werkzeug lohnt
// - ad-stueck: Kosten je Stück am Bild, Verschiebung ohne Zahlen

const PART = 'werkstoffe'
export const [KUNSTSTOFFE, DRUCKKOSTEN] = ['kon-druck-kunststoffe', 'kon-druck-kosten']

// ---------------------------------------------------------------- Dreieck

export const cellName = (p: Plastic) => `${tier(p.tier).name}, ${structure(p.structure).name}`
export const TIER_NAME: Readonly<Record<TierId, string>> = { einfach: 'Standardkunststoff', technisch: 'technischer Kunststoff', hoch: 'Hochleistungskunststoff' }
const plasticTrap = (right: Plastic, other: Plastic) => rowTrap(other.id, right.tier !== other.tier ? 'kon-mis-ad-stufe' : 'kon-mis-ad-amorph')

// Felder 1 bis 6 des Bilds (Reihenfolge PLASTICS) mit ihren Kunststoffen
export const fieldStep = (list: readonly Plastic[]): GuidedStep => ({
  id: 'ad-felder', title: 'Dreieck ausfüllen', question: 'Welcher Kunststoff gehört an welche Nummer?', figure: pyramidId('fields'), choices: [],
  match: {
    rows: list.map((p): MatchRow => ({ id: p.id, content: `Nummer ${PLASTICS.indexOf(p) + 1}`, spot: String(PLASTICS.indexOf(p) + 1), answer: p.id, traps: PLASTICS.filter((x) => x.id !== p.id).map((x) => plasticTrap(p, x)) })),
    targets: PLASTICS.map((p) => ({ id: p.id, content: p.name })).sort((a, b) => a.content.localeCompare(b.content)),
  },
  hint: 'Beginne unten mit den beiden Kunststoffen, die jeder zu Hause druckt.',
  explanation: ex('Unten stehen PLA und ABS, in der Mitte PA und PC, oben PEEK und PEI. Links und rechts unterscheiden sie sich im Aufbau.', 'Unten PLA und ABS, in der Mitte PA und PC, oben PEEK und PEI.'),
  cards: [KUNSTSTOFFE],
})
const AXES: readonly { readonly id: string; readonly name: string; readonly kind: 'tier' | 'structure' }[] = [...TIERS.map((t) => ({ id: t.id, name: cap(t.name), kind: 'tier' as const })), ...STRUCTURES.map((s) => ({ id: s.id, name: s.name, kind: 'structure' as const }))]
export const axisStep = (list: readonly (typeof AXES)[number][] = AXES): GuidedStep => ({
  id: 'ad-achsen', title: 'Dreieck beschriften', question: 'Was gehört an welche Nummer?', figure: pyramidId('axes'), choices: [],
  match: {
    rows: list.map((a): MatchRow => ({ id: a.id, content: `Nummer ${AXES.indexOf(a) + 1}`, spot: String(AXES.indexOf(a) + 1), answer: a.id, traps: AXES.filter((x) => x.id !== a.id).map((x) => rowTrap(x.id, a.kind === 'structure' ? 'kon-mis-ad-amorph' : 'kon-mis-ad-stufe', x.kind === a.kind ? undefined : ex('Die Nummern 1 bis 3 stehen für die Stufen, 4 und 5 für den Aufbau der Kunststoffe.', '1 bis 3 sind Stufen, 4 und 5 der Aufbau.'))) })),
    targets: AXES.map((a) => ({ id: a.id, content: a.name })),
  },
  hint: 'Von unten nach oben werden die Kunststoffe teurer. Links und rechts unterscheiden sie sich im Aufbau der Ketten.',
  explanation: ex('Oben (1) stehen die Hochleistungskunststoffe, in der Mitte (2) die technischen, unten (3) die Standardkunststoffe. Links (4) sind sie teilkristallin, rechts (5) amorph.', '1 Hochleistung, 2 technisch, 3 Standard, 4 teilkristallin, 5 amorph.'),
  cards: [KUNSTSTOFFE],
})
export function structureStep(rng: Rng, p: Plastic, focus?: string): GuidedStep {
  const right = structure(p.structure)
  const other = STRUCTURES.find((s) => s.id !== p.structure)!
  const say = (name: string, why: string) => `${cap(name)}: ${why}`
  return {
    id: 'ad-aufbau', title: 'Aufbau', question: `Wie ist ${p.name} aufgebaut?`,
    choices: konChoices(rng, { content: say(right.name, right.why) }, [
      { content: say(other.name, other.why), mis: 'kon-mis-ad-amorph', why: ex('Die Erklärung passt zum Wort. Schau noch einmal nach, auf welcher Seite des Dreiecks dieser Kunststoff steht.', 'Auf welcher Seite des Dreiecks steht er?') },
      { content: say(right.name, other.why), mis: 'kon-mis-ad-amorph' },
      { content: say(other.name, right.why), mis: 'kon-mis-ad-amorph' },
    ], focus),
    hint: 'Zwei Dinge müssen stimmen: das Wort und was es bedeutet.',
    explanation: ex(`${p.name} ist ${right.name}: ${right.why}.`, `${right.why}.`),
    cards: [KUNSTSTOFFE],
  }
}

const dreieck: KonGenerator = {
  kind: 'ad-dreieck',
  part: PART,
  weights: { 1: 0.9, 2: 0.8 },
  errors: ['kon-mis-ad-stufe', 'kon-mis-ad-amorph', 'kon-mis-ad-besser'],
  generate(level, rng, ref, focus) {
    const list = level === 1 ? subset(rng, PLASTICS, 4) : PLASTICS
    const p = rng.pick(level === 1 ? PLASTICS.filter((x) => !list.includes(x)) : PLASTICS)
    const c = rng.pick(FILAMENT_CASES)
    const steps = [level === 1 ? fieldStep(list) : axisStep(), structureStep(rng, p, focus), ...(level === 2 ? [tierChoice(rng, c, rng.pick(PLASTICS.filter((x) => x.tier === c.tier)), focus)] : [])]
    if (!showsFocus(steps, focus)) return null
    return {
      task: { ref, instruction: 'Kunststoffe für den 3D-Druck', steps, cards: [KUNSTSTOFFE], resultQuestion: 'Das ganze Dreieck:', resultText: 'Nach oben wird es teurer und hitzebeständiger. Links stehen die teilkristallinen, rechts die amorphen Kunststoffe.', resultFigure: pyramidId() },
      form: `ad-dreieck:${level}:${level === 1 ? list.map((x) => x.id).join('-') : c.id}:${p.id}`,
      substance: `ad-dreieck-${p.id}`,
    }
  },
}

// ---------------------------------------------------------------- Kunststoff wählen

const ORDER: readonly TierId[] = ['einfach', 'technisch', 'hoch']
export function tierChoice(rng: Rng, c: FilamentCase, right: Plastic, focus?: string): GuidedStep {
  const at = ORDER.indexOf(c.tier)
  const others = rng.shuffle(PLASTICS.filter((p) => p.tier !== c.tier))
  // aus beiden anderen Stufen mindestens einer
  const picked = [others.find((p) => p.tier === ORDER[(at + 1) % 3])!, others.find((p) => p.tier === ORDER[(at + 2) % 3])!]
  const wrong = [...picked, ...others.filter((p) => !picked.includes(p))].map((p): KonWrong => (ORDER.indexOf(p.tier) > at
    ? { content: p.name, mis: 'kon-mis-ad-besser', why: ex(`${p.name} würde halten, ist hier aber unnötig teuer. Lies noch einmal, was das Teil aushalten muss.`, `${p.name} würde halten, ist hier aber unnötig teuer.`) }
    : { content: p.name, mis: 'kon-mis-ad-stufe', why: ex(`${p.name} reicht hier nicht aus. Lies noch einmal, was das Teil aushalten muss.`, `${p.name} reicht hier nicht aus.`) }))
  return {
    id: 'ad-kunststoff', title: 'Kunststoff wählen', question: `${c.text}: Welcher Kunststoff reicht aus und kostet am wenigsten?`,
    choices: konChoices(rng, { content: right.name }, wrong, focus),
    hint: 'Welche Stufe des Dreiecks braucht das Teil? Höher als nötig heißt teurer als nötig.',
    explanation: ex(`${c.reason}. ${right.name} ist ein ${TIER_NAME[right.tier]}.`, `${c.reason}.`),
    cards: [KUNSTSTOFFE],
  }
}
export const PRICE_REASON = 'Das Filament kostet mehr, und der Drucker muss viel heißer werden'
const PRICE_WRONG: readonly KonWrong[] = [
  { content: 'Vom teuren Kunststoff geht viel mehr Draht in dasselbe Teil', mis: 'kon-mis-ad-teuer' },
  { content: 'Teure Kunststoffe brauchen ein eigenes Werkzeug für jedes Teil', mis: 'kon-mis-ad-teuer', why: ex('Beim 3D-Druck gibt es kein Werkzeug für das Teil, egal aus welchem Kunststoff. Überleg, was Hitzebeständigkeit für das Drucken bedeutet.', 'Beim 3D-Druck gibt es kein Werkzeug für das Teil.') },
  { content: 'Teure Kunststoffe druckt man kälter und deshalb langsamer', mis: 'kon-mis-ad-temperatur' },
  { content: 'Teure Kunststoffe lassen sich nur mit Laser und Pulver verarbeiten', mis: 'kon-mis-ad-teuer', why: ex('Alle sechs Kunststoffe des Dreiecks gibt es als Draht für den Strangdruck. Überleg, was Hitzebeständigkeit für das Drucken bedeutet.', 'Alle sechs gibt es als Draht.') },
]
export function priceStep(rng: Rng, high: Plastic, low: Plastic, focus?: string): GuidedStep {
  return {
    id: 'ad-preis', title: 'Preis begründen', question: `Dasselbe Teil kostet aus ${high.name} deutlich mehr als aus ${low.name}. Warum?`,
    choices: konChoices(rng, { content: PRICE_REASON }, rng.shuffle(PRICE_WRONG), focus),
    hint: 'Das Teil hat dieselbe Form. Der teure Kunststoff hält mehr Hitze aus. Was heißt das für die Düse?',
    explanation: ex(`${high.name} ist ein ${TIER_NAME[high.tier]}: Schon der Draht ist teurer. Er wird erst bei höherer Temperatur weich genug, dafür braucht es eine bessere Maschine und mehr Sorgfalt.`, 'Teurerer Draht, heißere Maschine, mehr Aufwand.'),
    cards: [KUNSTSTOFFE],
  }
}
const kunststoff: KonGenerator = {
  kind: 'ad-kunststoff',
  part: PART,
  weights: { 2: 0.7, 3: 0.8 },
  errors: ['kon-mis-ad-stufe', 'kon-mis-ad-besser', 'kon-mis-ad-teuer', 'kon-mis-ad-temperatur', 'kon-mis-ad-amorph'],
  generate(level, rng, ref, focus) {
    const [a, b] = rng.shuffle(FILAMENT_CASES)
    if (a.tier === b.tier) return null
    const right = rng.pick(PLASTICS.filter((p) => p.tier === a.tier))
    const [high, low] = [rng.pick(PLASTICS.filter((p) => p.tier === 'hoch')), rng.pick(PLASTICS.filter((p) => p.tier === (level === 2 ? 'einfach' : 'technisch')))]
    const second = rng.pick(PLASTICS.filter((p) => p.tier === b.tier))
    const steps = [tierChoice(rng, a, right, focus), ...(level === 3 ? [{ ...tierChoice(rng, b, second, focus), id: 'ad-kunststoff-2', title: 'Zweites Teil' }] : []), priceStep(rng, high, low, focus), ...(level === 3 ? [structureStep(rng, right, focus)] : [])]
    if (!showsFocus(steps, focus)) return null
    return {
      task: { ref, instruction: 'Kunststoff auswählen', situation: 'Die Teile werden aus Kunststoffdraht gedruckt.', steps, cards: [KUNSTSTOFFE], resultQuestion: 'Merke:', resultText: `Die Stufe richtet sich nach dem, was das Teil aushalten muss: ${right.name} ist hier genug.${level === 3 ? ` Für das zweite Teil: ${second.name}.` : ''}`, resultFigure: pyramidId() },
      form: `ad-kunststoff:${level}:${a.id}${level === 3 ? `-${b.id}` : ''}:${high.id}-${low.id}`,
      substance: `ad-kunststoff-${a.id}`,
    }
  },
}

// ---------------------------------------------------------------- Druckkosten

const PRINT_PARTS = ['Ein Gehäusedeckel', 'Ein Halter für einen Sensor', 'Ein Lüfterrad', 'Eine Griffschale', 'Ein Winkel für ein Regal', 'Eine Kabelführung', 'Ein Muster für einen Hebel', 'Eine Abdeckkappe', 'Ein Zahnrad'] as const
export const timeText = (hours: number) => {
  const [h, m] = [Math.floor(hours), Math.round((hours % 1) * 60)]
  return m === 0 ? `$${h}\\,\\text{h}$` : `$${h}\\,\\text{h}$ $${m}\\,\\text{min}$`
}
// Minuten wie Hundertstel gelesen: 2 h 30 min → 2,30 h
const misread = (hours: number) => rat(Math.floor(hours) * 100 + Math.round((hours % 1) * 60), 100)
export function drawJob(rng: Rng, minutes: boolean): PrintJob {
  return { hours: rng.int(minutes ? 1 : 2, minutes ? 3 : 9) + (minutes ? rng.pick([0.5, 0.75]) : 0), rate: rng.int(6, 16), grams: 20 * rng.int(4, 25), perKilo: 5 * rng.int(5, 12) }
}
export const jobText = (j: PrintJob, part: string) => `${part} wird in ${timeText(j.hours)} gedruckt und braucht $${j.grams}\\,\\text{g}$ Kunststoffdraht. Die Maschine kostet ${moneyTex(j.rate)} je Stunde, der Draht ${moneyTex(j.perKilo)} je Kilogramm.`
export function machineStep(rng: Rng, j: PrintJob, focus?: string): GuidedStep | null {
  const wrongs: Amount[] = [
    { rule: 'kon-druckkosten-zeit', value: ratMul(misread(j.hours), rat(j.rate)) },
    { rule: 'kon-druckkosten-angefangen', value: rat(Math.ceil(j.hours) * j.rate) },
    { rule: 'kon-druckkosten-nur', value: materialCost(j), why: ex('Das kostet der Draht. Gefragt ist hier, was die Maschine in der Druckzeit kostet.', 'Das kostet der Draht, nicht die Maschine.') },
  ]
  return amountStep(rng, {
    id: 'ad-maschine', title: 'Maschinenkosten', question: 'Was kostet die Maschine für dieses Teil?', correct: machineCost(j), unit: 'euro', wrongs,
    hint: 'Schreib die Druckzeit zuerst als Zahl in Stunden.',
    explanation: ex(`${timeText(j.hours)} sind $${numberTex(j.hours)}\\,\\text{h}$. Mal ${moneyTex(j.rate)} je Stunde: $${numberTex(j.hours)} \\cdot ${j.rate} = ${moneyNumber(machineCost(j))}$\u00a0€.`, `$${numberTex(j.hours)} \\cdot ${j.rate} = ${moneyNumber(machineCost(j))}$\u00a0€`),
    cards: [DRUCKKOSTEN],
  }, focus)
}
const kilos = (j: PrintJob) => `${numberTex(j.grams / 1000, 3)} \\cdot ${j.perKilo}`
const costFormula = (j: PrintJob) => `$${numberTex(j.hours)} \\cdot ${j.rate} + ${numberTex(j.grams / 1000, 3)} \\cdot ${j.perKilo} = ${moneyNumber(printCost(j))}$\u00a0€`
// own: Maschinenkosten schon ausgerechnet (Klausuraufgabe 5, dort auch mit einem eigenen Wert)
export function printCostStep(rng: Rng, j: PrintJob, focus?: string, own?: Rational): GuidedStep | null {
  const add = (x: Rational, y: Rational) => rat(x.n * y.d + y.n * x.d, x.d * y.d)
  const [machine, material] = [own ?? machineCost(j), materialCost(j)]
  const whole = own !== undefined || Number.isInteger(j.hours)
  const total = add(machine, material)
  const formula = own ? `$${moneyNumber(own)} + ${kilos(j)} = ${moneyNumber(total)}$\u00a0€` : costFormula(j)
  return amountStep(rng, {
    id: 'ad-gesamt', title: 'Druckkosten', question: 'Was kostet der Druck insgesamt, also Maschine und Werkstoff?', correct: total, unit: 'euro',
    wrongs: rng.shuffle([
      { rule: 'kon-druckkosten-ohne', value: machine },
      { rule: 'kon-druckkosten-gramm', value: add(machine, rat(j.grams * j.perKilo)) },
      { rule: 'kon-druckkosten-nur', value: material },
      ...(whole ? [] : [{ rule: 'kon-druckkosten-zeit', value: add(ratMul(misread(j.hours), rat(j.rate)), material) }]),
    ]),
    hint: 'Zwei Posten: Stunden mal Preis je Stunde und Kilogramm mal Preis je Kilogramm.',
    explanation: ex(`Maschine und Werkstoff zusammen: ${formula}.`, formula),
    cards: [DRUCKKOSTEN],
  }, focus)
}
const druckkosten: KonGenerator = {
  kind: 'ad-druckkosten',
  part: PART,
  weights: { 1: 1, 2: 0.7 },
  free: true,
  errors: ['kon-druckkosten-zeit', 'kon-druckkosten-angefangen', 'kon-druckkosten-nur', 'kon-druckkosten-ohne', 'kon-druckkosten-gramm', 'kon-mis-ad-stufe', 'kon-mis-ad-besser'],
  generate(level, rng, ref, focus) {
    const j = drawJob(rng, level === 2)
    const part = rng.pick(PRINT_PARTS)
    const c = rng.pick(FILAMENT_CASES)
    // Stufe 1: nur die Summe und eine Frage zum Kunststoff; Stufe 2: Minuten umrechnen
    const steps = level === 1 ? [printCostStep(rng, j, focus), tierChoice(rng, c, rng.pick(PLASTICS.filter((x) => x.tier === c.tier)), focus)] : [machineStep(rng, j, focus), printCostStep(rng, j, focus)]
    if (!complete(steps, focus)) return null
    return {
      task: { ref, instruction: 'Druckkosten berechnen', situation: jobText(j, part), note: 'Die Preise sind erfunden.', steps, cards: [DRUCKKOSTEN, ...(level === 1 ? [KUNSTSTOFFE] : [])], resultQuestion: 'Der Druck kostet:', resultText: costFormula(j) },
      form: `ad-druckkosten:${level}:${PRINT_PARTS.indexOf(part)}${level === 1 ? `:${c.id}` : ''}`,
      substance: 'ad-druckkosten',
    }
  },
}

// ---------------------------------------------------------------- Drucken oder Spritzgießen

export type ToolCase = { readonly tool: number; readonly moulded: number; readonly print: number }
export function drawTool(rng: Rng): ToolCase {
  return { tool: 500 * rng.int(6, 30), moulded: rng.int(2, 8), print: rng.int(12, 40) }
}
export const toolText = (t: ToolCase, part: string) => `${part} kostet gedruckt ${pieceTex(t.print)} je Stück. Beim Spritzgießen sind es nur ${pieceTex(t.moulded)} je Stück, dafür braucht man ein Werkzeug für ${moneyTex(t.tool)}.`
export function limitStep(rng: Rng, t: ToolCase, focus?: string): GuidedStep | null {
  const limit = toolLimit(t.tool, rat(t.print), t.moulded)
  const formula = `\\frac{${numberTex(t.tool)}}{${t.print} - ${t.moulded}} ${limit.d === 1n ? '=' : '\\approx'} ${numberTex(ratToNumber(limit), 0)}`
  return amountStep(rng, {
    id: 'ad-grenze', title: 'Gleich teuer', question: 'Bei welcher Stückzahl kosten beide Verfahren gleich viel?', figure: toolCostsId(t.tool, t.moulded, t.print), correct: limit, unit: 'stueckzahl',
    wrongs: rng.shuffle([
      { rule: 'kon-werkzeug-ohne', value: rat(t.tool, t.print) },
      { rule: 'kon-werkzeug-summe', value: rat(t.tool, t.print + t.moulded) },
      { rule: 'kon-werkzeug-guss', value: rat(t.tool, t.moulded) },
    ]),
    hint: 'Was spart man mit jedem gespritzten Stück? So oft muss man sparen, bis das Werkzeug bezahlt ist.',
    explanation: ex(`Jedes Stück spart $${t.print} - ${t.moulded} = ${t.print - t.moulded}$\u00a0€. Das Werkzeug ist bezahlt nach $${formula}$ Stück.`, `Werkzeug durch Ersparnis je Stück: $${formula}$ Stück.`),
    cards: [DRUCKKOSTEN],
  }, focus)
}
export function totalStep(rng: Rng, t: ToolCase, count: number, way: 'druck' | 'guss', focus?: string): GuidedStep | null {
  const print = way === 'druck'
  const correct = print ? printedCost(rat(t.print), count) : mouldedCost(t.tool, t.moulded, count)
  const formula = print ? `${numberTex(count)} \\cdot ${t.print} = ${moneyNumber(correct)}` : `${numberTex(t.tool)} + ${numberTex(count)} \\cdot ${t.moulded} = ${moneyNumber(correct)}`
  return amountStep(rng, {
    id: print ? 'ad-gedruckt' : 'ad-gespritzt', title: print ? 'Alle drucken' : 'Alle spritzgießen', question: `Was kosten ${countTex(count)}, wenn man sie ${print ? 'druckt' : 'spritzgießt'}?`, correct, unit: 'euro',
    wrongs: print
      ? [{ rule: 'kon-werkzeug-gedruckt', value: rat(t.tool + count * t.print) }, { rule: 'kon-werkzeug-einmal', value: rat(t.tool + t.print) }, { rule: 'kon-werkzeug-guss', value: rat(count * t.moulded), why: ex('Das ist der Preis eines gespritzten Stücks. Gefragt ist hier das Drucken.', 'Das ist der Preis eines gespritzten Stücks.') }]
      : [{ rule: 'kon-werkzeug-weg', value: rat(count * t.moulded) }, { rule: 'kon-werkzeug-einmal', value: rat(t.tool + t.moulded) }, { rule: 'kon-werkzeug-gedruckt', value: rat(t.tool + count * t.print), why: ex('Hier steckt der Preis eines gedruckten Stücks darin. Gefragt ist das Spritzgießen.', 'Hier steckt der Preis eines gedruckten Stücks darin.') }],
    hint: print ? 'Braucht der Drucker ein eigenes Werkzeug für das Teil?' : 'Was bezahlt man einmal, was für jedes Stück?',
    explanation: ex(`${print ? 'Der Drucker braucht kein Werkzeug, es zählt nur der Preis je Stück' : 'Das Werkzeug bezahlt man einmal, dazu kommt der Preis je Stück'}: $${formula}$\u00a0€.`, `$${formula}$\u00a0€`),
    cards: [DRUCKKOSTEN],
  }, focus)
}
const DECIDE = {
  drucken: 'Drucken, denn bei so wenigen Stücken lohnt das Werkzeug nicht',
  spritzen: 'Spritzgießen, denn die Ersparnis je Stück hat das Werkzeug bezahlt',
} as const
// own: selbst ausgerechnete Grenze (Klausuraufgabe 5, Folgefehler)
export function decideStep(rng: Rng, t: ToolCase, count: number, focus?: string, spec: Partial<Pick<GuidedStep, 'id' | 'title' | 'question'>> = {}, own?: number): GuidedStep {
  const limit = own ?? ratToNumber(toolLimit(t.tool, rat(t.print), t.moulded))
  const right = count < limit ? 'drucken' : 'spritzen'
  const other = right === 'drucken' ? 'spritzen' : 'drucken'
  const wrong: KonWrong[] = [
    { content: DECIDE[other], mis: right === 'drucken' ? 'kon-mis-ad-umwandeln' : 'kon-mis-ad-serie', why: ex(`Rechne nach, was beide Wege bei ${countTex(count)} zusammen kosten.`, `Vergleiche beide Wege bei ${countTex(count)}.`) },
    right === 'drucken'
      ? { content: 'Spritzgießen, denn ein gespritztes Stück ist für sich genommen billiger', mis: 'kon-mis-ad-umwandeln', why: ex('Dass ein gespritztes Stück für sich billiger ist, stimmt immer. Es fehlt aber ein Posten, der vor dem ersten Stück anfällt.', 'Es fehlt ein Posten, der vor dem ersten Stück anfällt.') }
      : { content: 'Drucken, denn ohne Werkzeug ist man bei jeder Stückzahl klar im Vorteil', mis: 'kon-mis-ad-serie', why: ex('Ein Werkzeug kostet einmal, der höhere Preis je Stück jedes Mal. Vergleiche beides bei dieser Stückzahl.', 'Ein Werkzeug kostet nur einmal.') },
    { content: 'Drucken, denn jedes Stück wird mit der Menge billiger', mis: 'kon-mis-ad-stueck' },
  ]
  return {
    id: 'ad-entscheiden', title: 'Entscheiden', question: `Gebraucht werden ${countTex(count)}. Welcher Weg ist billiger, und warum?`,
    choices: konChoices(rng, { content: DECIDE[right] }, wrong, focus),
    hint: 'Vergleiche die gebrauchte Stückzahl mit der, bei der beide gleich viel kosten.',
    explanation: ex(`Gleich teuer sind beide bei etwa ${countTex(limit)}. ${countTex(count)} liegen ${count < limit ? 'darunter: Das Werkzeug ist noch nicht bezahlt' : 'darüber: Das Werkzeug ist schon bezahlt'}.`, `${countTex(count)} liegen ${count < limit ? 'unter' : 'über'} der Grenze.`),
    cards: [DRUCKKOSTEN],
    ...spec,
  }
}
const round = (x: number) => (x < 100 ? 10 * Math.round(x / 10) : 50 * Math.round(x / 50))
const werkzeug: KonGenerator = {
  kind: 'ad-werkzeug',
  part: PART,
  weights: { 2: 0.9, 3: 1.2 },
  free: true,
  errors: ['kon-werkzeug-ohne', 'kon-werkzeug-summe', 'kon-werkzeug-guss', 'kon-werkzeug-gedruckt', 'kon-werkzeug-weg', 'kon-werkzeug-einmal', 'kon-mis-ad-umwandeln', 'kon-mis-ad-serie', 'kon-mis-ad-stueck'],
  generate(level, rng, ref, focus) {
    const t = drawTool(rng)
    const limit = ratToNumber(toolLimit(t.tool, rat(t.print), t.moulded))
    const below = rng.chance(0.5)
    const count = round(limit * (below ? rng.pick([0.3, 0.5, 0.7]) : rng.pick([1.4, 1.8, 2.5])))
    if (count < 20 || Math.abs(count / limit - 1) < 0.2) return null
    const part = rng.pick(PRINT_PARTS)
    const steps = level === 2 ? [totalStep(rng, t, count, 'druck', focus), totalStep(rng, t, count, 'guss', focus), decideStep(rng, t, count, focus)] : [limitStep(rng, t, focus), decideStep(rng, t, count, focus), shiftStep(rng, rng.pick(SHIFTS), focus)]
    if (!complete(steps, focus)) return null
    return {
      task: { ref, instruction: 'Drucken oder spritzgießen?', situation: toolText(t, part), note: 'Die Preise sind erfunden.', steps, cards: [DRUCKKOSTEN], resultQuestion: 'Vergleich:', resultText: `Gleich teuer bei etwa ${countTex(limit)}. Bei ${countTex(count)} ist ${count < limit ? 'Drucken' : 'Spritzgießen'} billiger.`, resultFigure: toolCostsId(t.tool, t.moulded, t.print, true) },
      form: `ad-werkzeug:${level}:${PRINT_PARTS.indexOf(part)}:${below ? 'unter' : 'ueber'}${level === 3 ? `:${steps[2].question.slice(0, 24)}` : ''}`,
      substance: 'ad-werkzeug',
    }
  },
}

// ---------------------------------------------------------------- Kosten je Stück am Bild

// Änderung ohne Zahlen: Ab welcher Stückzahl lohnt sich das Werkzeug danach?
export type Shift = { readonly id: string; readonly text: string; readonly effect: 'frueher' | 'spaeter' | 'gleich'; readonly why: string; readonly mis: string }
export const SHIFTS: readonly Shift[] = [
  { id: 'werkzeug-billig', text: 'Das Werkzeug wird günstiger', effect: 'frueher', why: 'Es ist nach weniger Stücken bezahlt', mis: 'kon-mis-ad-umwandeln' },
  { id: 'werkzeug-teuer', text: 'Das Werkzeug wird teurer', effect: 'spaeter', why: 'Bis es bezahlt ist, braucht man mehr Stücke', mis: 'kon-mis-ad-umwandeln' },
  { id: 'druck-schnell', text: 'Der Drucker wird schneller, das gedruckte Stück billiger', effect: 'spaeter', why: 'Je Stück spart das Spritzgießen weniger', mis: 'kon-mis-ad-serie' },
  { id: 'draht-teuer', text: 'Der Draht wird teurer, alles andere bleibt gleich', effect: 'frueher', why: 'Je Stück spart das Spritzgießen mehr', mis: 'kon-mis-ad-serie' },
  { id: 'granulat-teuer', text: 'Der Kunststoff für das Spritzgießen wird teurer', effect: 'spaeter', why: 'Je Stück spart das Spritzgießen weniger', mis: 'kon-mis-ad-umwandeln' },
  { id: 'bedarf', text: 'Es werden doppelt so viele Teile gebraucht', effect: 'gleich', why: 'Die Grenze hängt nur von den Kosten ab. Nur die gebrauchte Menge rückt weiter nach rechts', mis: 'kon-mis-ad-serie' },
]
const SHIFT_NAMES = { frueher: 'schon bei weniger Stücken', spaeter: 'erst bei mehr Stücken', gleich: 'bei derselben Stückzahl' } as const
export function shiftStep(rng: Rng, s: Shift, focus?: string): GuidedStep {
  const say = (e: Shift['effect'], why: string) => `${cap(SHIFT_NAMES[e])}: ${why}`
  const other = s.effect === 'frueher' ? 'spaeter' : 'frueher'
  const why = ex('Denk an die Rechnung: Werkzeug durch Ersparnis je Stück. Welcher der beiden Werte ändert sich hier, und in welche Richtung?', 'Werkzeug durch Ersparnis je Stück: Was ändert sich?')
  const wrong: KonWrong[] = [
    { content: say(other, other === 'frueher' ? 'Das Werkzeug ist schneller bezahlt' : 'Das Werkzeug ist langsamer bezahlt'), mis: s.mis, why },
    s.effect === 'gleich' ? { content: say('spaeter', 'Mehr Teile brauchen auch mehr Werkzeug'), mis: s.mis, why } : { content: say('gleich', 'Entscheidend ist nur, wie viele Teile man braucht'), mis: s.mis, why },
    { content: 'Nie mehr: Ohne Werkzeug ist man bei jeder Stückzahl klar im Vorteil', mis: 'kon-mis-ad-serie', why: ex('Der höhere Preis je Stück fällt beim Drucken jedes Mal an. Bei großen Mengen summiert sich das.', 'Der höhere Preis je Stück fällt jedes Mal an.') },
  ]
  return {
    id: 'ad-verschieben', title: 'Was ändert sich?', question: `${s.text}. Ab welcher Stückzahl lohnt sich das Spritzgießen dann?`,
    choices: konChoices(rng, { content: say(s.effect, s.why) }, wrong, focus),
    hint: 'Die Grenze ist Werkzeug durch Ersparnis je Stück.',
    explanation: ex(`${cap(SHIFT_NAMES[s.effect])}. ${s.why}.`, `${s.why}.`),
    cards: [DRUCKKOSTEN],
  }
}
// why = false: nur der Verlauf, wenn der nächste Schritt nach dem Grund fragt
export const curveStep = (order: readonly CurveId[], why = true): GuidedStep => ({
  id: 'ad-kurven', title: 'Kurven zuordnen', question: 'Welche Kurve gehört zu welchem Verfahren?', figure: curvesId(order), choices: [],
  match: {
    rows: order.map((c, i): MatchRow => ({ id: c, content: `Kurve ${i + 1}`, spot: String(i + 1), answer: c, traps: CURVE_IDS.filter((x) => x !== c).map((x) => rowTrap(x, c === 'd' || x === 'd' ? 'kon-mis-ad-stueck' : 'kon-mis-ad-umwandeln')) })),
    targets: CURVE_IDS.map((c) => ({ id: c, content: CURVES[c].name })),
  },
  hint: 'Welches Verfahren braucht vor dem ersten Stück am meisten Geld, welches fast keines?',
  explanation: why ? ex('Der 3D-Druck braucht kein Werkzeug, jedes Stück kostet fast gleich viel: Die Kurve ist fast waagerecht. Beim Spritzgießen verteilt sich ein teures Werkzeug: Am Anfang ist jedes Stück sehr teuer, bei großen Mengen am billigsten. Zerspanen liegt dazwischen.', '3D-Druck fast waagerecht, Spritzgießen fällt am stärksten, Zerspanen liegt dazwischen.') : ex('Die Kurve des 3D-Drucks ist fast waagerecht. Beim Spritzgießen sind die ersten Stücke sehr teuer, bei großen Mengen ist es am billigsten. Zerspanen liegt dazwischen.', '3D-Druck fast waagerecht, Spritzgießen fällt am stärksten, Zerspanen liegt dazwischen.'),
  cards: [DRUCKKOSTEN],
})
export const FLAT_REASON = 'Es gibt kein teures Werkzeug zum Verteilen'
export const flatStep = (rng: Rng, focus?: string): GuidedStep => ({
  id: 'ad-flach', title: 'Begründung', question: 'Warum sinken die Kosten je Stück beim 3D-Druck kaum mit der Menge?',
  choices: konChoices(rng, { content: FLAT_REASON }, rng.shuffle([
    { content: 'Der Draht wird bei großen Mengen immer teurer', mis: 'kon-mis-ad-stueck', why: ex('Wer viel kauft, zahlt je Kilogramm eher weniger. Such den Grund bei den Kosten, die nur einmal anfallen.', 'Wer viel kauft, zahlt je Kilogramm eher weniger.') },
    { content: 'Der Drucker wird mit jedem Teil langsamer', mis: 'kon-mis-ad-serie', why: ex('Der Drucker braucht für jedes Teil gleich lang. Such den Grund bei den Kosten, die nur einmal anfallen.', 'Der Drucker braucht für jedes Teil gleich lang.') },
    { content: 'Für jedes Teil braucht man ein neues Werkzeug', mis: 'kon-mis-ad-umwandeln', why: ex('Dann wäre jedes Stück sehr teuer. Woraus baut der Drucker das Teil?', 'Dann wäre jedes Stück sehr teuer.') },
    { content: 'Gedruckte Teile müssen immer einzeln verkauft werden', mis: 'kon-mis-ad-stueck', why: ex('Es geht um die Kosten beim Herstellen, nicht um den Verkauf.', 'Es geht um das Herstellen, nicht um den Verkauf.') },
  ]), focus),
  hint: 'Was wird beim Spritzgießen je Stück billiger, wenn man mehr fertigt?',
  explanation: ex('Beim Spritzgießen verteilt sich das teure Werkzeug auf alle Stücke. Beim 3D-Druck gibt es keines, und Maschinenzeit und Werkstoff fallen für jedes Stück neu an.', 'Zeit und Werkstoff fallen für jedes Stück neu an.'),
  cards: [DRUCKKOSTEN],
})
const EARLY = [{ id: 'frueher', content: cap(SHIFT_NAMES.frueher) }, { id: 'spaeter', content: cap(SHIFT_NAMES.spaeter) }, { id: 'gleich', content: cap(SHIFT_NAMES.gleich) }]
export const shiftsStep = (list: readonly Shift[]): GuidedStep => ({
  id: 'ad-verschiebungen', title: 'Was verschiebt die Grenze?', question: 'Ab welcher Stückzahl lohnt sich das Spritzgießen nach der Änderung?', choices: [],
  match: { rows: list.map((s) => ({ id: s.id, content: s.text, answer: s.effect, traps: EARLY.filter((e) => e.id !== s.effect).map((e) => rowTrap(e.id, s.mis, ex('Denk an die Rechnung: Werkzeug durch Ersparnis je Stück. Was ändert sich hier?', 'Werkzeug durch Ersparnis je Stück: Was ändert sich?'))) })), targets: EARLY },
  hint: 'Ein Werkzeug bezahlt sich über das, was man mit jedem Stück spart.',
  explanation: ex(list.map((s) => `${s.text}: ${SHIFT_NAMES[s.effect]}. ${s.why}.`).join('\n'), list.map((s) => `${s.text}: ${SHIFT_NAMES[s.effect]}.`).join('\n')),
  cards: [DRUCKKOSTEN],
})
const stueck: KonGenerator = {
  kind: 'ad-stueck',
  part: PART,
  weights: { 1: 0.6, 3: 0.7 },
  errors: ['kon-mis-ad-stueck', 'kon-mis-ad-umwandeln', 'kon-mis-ad-serie', 'kon-mis-ad-teuer', 'kon-mis-ad-temperatur'],
  generate(level, rng, ref, focus) {
    const order = rng.shuffle(CURVE_IDS)
    const list = rng.shuffle(SHIFTS).slice(0, 4)
    const [high, low] = [rng.pick(PLASTICS.filter((p) => p.tier === 'hoch')), rng.pick(PLASTICS.filter((p) => p.tier !== 'hoch'))]
    const steps = level === 1 ? [curveStep(order, false), flatStep(rng, focus)] : [curveStep(order), shiftsStep(list), priceStep(rng, high, low, focus)]
    if (!showsFocus(steps, focus)) return null
    return {
      task: { ref, instruction: 'Kosten je Stück vergleichen', situation: 'Das Bild zeigt, was ein Teil je Stück kostet, wenn man wenige oder viele fertigt.', steps, cards: [DRUCKKOSTEN], resultQuestion: 'Mit Namen:', resultText: 'Wenige Stücke: drucken. Große Serie: spritzgießen.', resultFigure: curvesId() },
      form: `ad-stueck:${level}:${order.join('')}${level === 3 ? `:${list.map((s) => s.id).sort().join('-')}:${high.id}${low.id}` : ''}`,
      substance: 'ad-stueck',
    }
  },
}

export const AM_WERKSTOFF_GENERATORS: readonly KonGenerator[] = [dreieck, kunststoff, druckkosten, werkzeug, stueck]
