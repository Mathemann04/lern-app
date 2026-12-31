import type { GuidedStep, MatchRow } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import { type Rational, rat, ratAdd, ratMul, ratSub, ratToNumber } from '../../rational.ts'
import { numberTex, withUnit } from '../format.ts'
import { pinId, tracksId } from '../partFigures.ts'
import { PRINT_SPOTS, type PrintSpotId, printSpotId, printTilesId } from '../printSpots.ts'
import { type KonReason, reasonStep } from './amSchicht.ts'
import { amountStep, complete, showsFocus } from './kostenShared.ts'
import { countStep } from './montageShared.ts'
import { type KonGenerator, ex, konChoices, rowTrap } from './shared.ts'
import { spotGenerators } from './spots.ts'

// Löcher, Spalte, Wände und Kanten (M15 Schritt 9, Vorlesung FGK 172–183):
// - dt-bild, dt-stelle: gezeichnete Stellen (printSpots.ts), gutes Bild wählen, ungünstige Stelle finden und ändern
// - dt-loecher: welches Loch braucht welche Maßnahme
// - dt-wand (frei): Bahnen in einer Wand, dünnste Wand aus ganzen Bahnen
// - dt-spalt (frei): Loch zum Zapfen, Zapfen zum Loch, Hülse von außen

const PART = 'details'
export const [LOECHER, WAENDE, KANTEN] = ['kon-teil-loecher', 'kon-teil-waende', 'kon-teil-kanten']
const mm = (x: number | Rational, digits = 2) => withUnit(typeof x === 'number' ? x : ratToNumber(x), 'mm', digits)
const tex = (x: number | Rational) => numberTex(typeof x === 'number' ? x : ratToNumber(x))
const hundredths = (x: number) => rat(Math.round(x * 100), 100)

const CARD_OF: Readonly<Record<PrintSpotId, string>> = {
  tropfen: LOECHER, mutter: LOECHER, spalt: WAENDE, wand: WAENDE, schrift: WAENDE, bruecke: 'kon-teil-vermeiden', rand: 'kon-teil-vermeiden', fase: KANTEN, innen: KANTEN, hohl: KANTEN, auflage: 'kon-teil-lage',
}
const STELLEN = spotGenerators({
  key: 'dt',
  part: PART,
  spots: PRINT_SPOTS,
  cardOf: (x) => CARD_OF[x.id as PrintSpotId],
  baseCard: KANTEN,
  pickCards: [KANTEN, LOECHER],
  oneId: printSpotId,
  manyId: printTilesId,
  weights: { pick: { 1: 8, 2: 4 }, find: { 1: 6, 2: 8, 3: 9 } },
  text: {
    pickTitle: 'Gute Gestaltung',
    pickQuestion: 'Welche Stelle ist gut für den 3D-Druck gestaltet?',
    pickHint: 'Stell dir vor, wie die Düse Schicht für Schicht legt: Hängt etwas in der Luft, verschweißt etwas, passt eine Bahn hinein?',
    pickInstruction: 'Druckgerecht gestalten',
    imagine: 'Stell dir vor, du druckst das Teil',
    pickExplanation: 'Bei den anderen drei Bildern gibt es beim Drucken oder danach ein Problem',
    pickShort: 'Bei den anderen drei Bildern gibt es ein Problem.',
    whyQuestion: 'Warum ist diese Ausführung besser?',
    whyHint: 'Was geht dadurch beim Drucken oder im Gebrauch nicht mehr schief?',
    findQuestion: 'Welche Stelle ist ungünstig gestaltet?',
    findHint: 'Geh jede Stelle durch: Liegt jede Schicht auf, bleiben getrennte Teile getrennt, hält die Stelle später?',
    findExplanation: 'An den anderen Stellen stört nichts.',
    fixQuestion: 'Wie gestaltest du diese Stelle besser?',
    fixHint: 'Ändere die Zeichnung so, dass der Fehler gar nicht entstehen kann.',
    result: 'So wird es druckgerecht:',
  },
})

// ---------------------------------------------------------------- Löcher

export type HoleCase = { readonly id: string; readonly text: string; readonly measure: string; readonly mis: string; readonly why: string }
export const HOLE_CASES: readonly HoleCase[] = [
  { id: 'passung', text: 'Senkrechtes Loch, in dem ein Stift genau sitzen soll', measure: 'Kleiner drucken und auf Maß aufbohren', mis: 'kon-mis-dt-loch', why: 'Gedruckte Löcher werden zu klein, erst der Bohrer macht sie genau' },
  { id: 'liegend', text: 'Große liegende Bohrung ohne besondere Genauigkeit', measure: 'Oben spitz wie einen Tropfen zeichnen', mis: 'kon-mis-dt-tropfen', why: 'So hängt keine Decke in der Luft' },
  { id: 'schraube', text: 'Loch für eine Schraube, die man oft löst', measure: 'Tasche für eine Mutter aus Metall vorsehen', mis: 'kon-mis-dt-gewinde', why: 'Ein gedrucktes Gewinde nutzt sich ab' },
  { id: 'gelenk', text: 'Loch, in dem sich ein mitgedruckter Zapfen drehen soll', measure: 'Ringsum einen Spalt lassen', mis: 'kon-mis-dt-spalt', why: 'Sonst verschweißen Zapfen und Loch' },
  { id: 'hohlraum', text: 'Hohlraum eines Teils aus dem Pulverbett', measure: 'Öffnung vorsehen, die ihn leer werden lässt', mis: 'kon-mis-dt-hohl', why: 'Sonst bleibt loses Pulver darin' },
]
export const holeStep = (list: readonly HoleCase[], targets: readonly HoleCase[]): GuidedStep => ({
  id: 'dt-loecher', title: 'Löcher druckgerecht', question: 'Was sieht der Konstrukteur an welcher Stelle vor?', choices: [],
  match: { rows: list.map((c): MatchRow => ({ id: c.id, content: c.text, answer: c.id, traps: targets.filter((t) => t.id !== c.id).map((t) => rowTrap(t.id, c.mis)) })), targets: targets.map((t) => ({ id: t.id, content: t.measure })) },
  hint: 'Überlege je Loch: Muss es genau sein, etwas tragen, beweglich bleiben oder leer werden?',
  explanation: ex(list.map((c) => `${c.text}: ${c.measure}. ${c.why}.`).join('\n'), list.map((c) => `${c.text}: ${c.measure}.`).join('\n')),
  cards: [LOECHER],
})
const DETAIL_WHYS: readonly KonReason[] = [
  {
    id: 'loch', question: 'Warum wird ein gedrucktes senkrechtes Loch meist zu klein?', correct: 'In der engen Kurve rutscht der weiche Strang nach innen',
    wrong: [
      { content: 'Der Bohrer verläuft im weichen Kunststoff nach außen', mis: 'kon-mis-dt-loch', why: ex('Gebohrt wird hier noch gar nicht, das Loch entsteht beim Drucken selbst.', 'Gebohrt wird hier noch gar nicht.') },
      { content: 'Der Drucker füllt jedes Loch zuerst mit einer Stütze', mis: 'kon-mis-dt-immer', why: ex('In einem senkrechten Loch hängt nichts über, dort braucht es keine Stütze.', 'In einem senkrechten Loch hängt nichts über.') },
      { content: 'Die Füllung im Inneren drückt das Loch von allen Seiten her zu', mis: 'kon-mis-dt-fuellung', why: ex('Die Füllung drückt nicht. Überlege, was der weiche Strang in einer engen Kurve macht.', 'Die Füllung drückt nicht.') },
    ],
    hint: 'Was macht ein weicher Faden, den man in einer engen Kurve ablegt?', explanation: ex('Die Düse zieht den weichen Strang in der Kurve ein Stück zur Mitte, und er wird beim Ablegen etwas breiter. Beides macht das Loch kleiner. Muss es genau sein, bohrt man es auf.', 'Der Strang rutscht in der Kurve nach innen, das Loch wird kleiner.'),
  },
  {
    id: 'rillen', question: 'Warum rundet man innere Ecken an einem belasteten Druckteil aus?', correct: 'In einer scharfen Ecke reißt das Teil unter Last zuerst',
    wrong: [
      { content: 'In eine scharfe Ecke kommt die runde Düse nicht hinein', mis: 'kon-mis-dt-innen', why: ex('Eine scharfe Ecke druckt die Düse fast scharf. Überlege, was die Kraft in der Ecke macht.', 'Überlege, was die Kraft in der Ecke macht.') },
      { content: 'In einer scharfen Ecke bleibt immer loses Pulver liegen', mis: 'kon-mis-dt-hohl', why: ex('Eine offene Ecke lässt sich ausblasen. Überlege, was die Kraft in der Ecke macht.', 'Eine offene Ecke lässt sich ausblasen.') },
      { content: 'Eine scharfe Ecke braucht beim Drucken immer eine Stütze', mis: 'kon-mis-dt-immer', why: ex('Ob eine Stütze nötig ist, hängt von der Unterseite ab. Überlege, was die Kraft in der Ecke macht.', 'Das hängt von der Unterseite ab.') },
    ],
    hint: 'Wo fängt ein Papier an zu reißen, das man eingeschnitten hat?', explanation: ex('Eine scharfe Innenecke wirkt wie eine Kerbe. Ein Radius verteilt die Spannung und kostet beim Drucken nichts extra.', 'Eine scharfe Innenecke wirkt wie eine Kerbe.'),
  },
  {
    id: 'fase', question: 'Warum bekommt die Unterkante eine Fase und keinen Radius?', correct: 'Die ersten Schichten eines Radius stehen zu weit über',
    wrong: [
      { content: 'Ein Radius lässt sich mit einer runden Düse nicht drucken', mis: 'kon-mis-dt-kante', why: ex('Drucken lässt er sich schon. Vergleiche, wie die untersten Schichten jeweils ansteigen.', 'Vergleiche, wie die untersten Schichten ansteigen.') },
      { content: 'Ein Radius macht das ganze Teil um eine Schicht höher', mis: 'kon-mis-dt-hoehe', why: ex('Die Höhe des Teils bleibt gleich. Vergleiche, wie die untersten Schichten jeweils ansteigen.', 'Die Höhe des Teils bleibt gleich.') },
      { content: 'Ein Radius wirkt an der Unterkante immer wie eine Kerbe', mis: 'kon-mis-dt-innen', why: ex('Kerben entstehen an scharfen Innenecken, nicht an runden Außenkanten.', 'Kerben entstehen an scharfen Innenecken.') },
    ],
    hint: 'Zeichne die ersten drei Schichten beider Formen auf.', explanation: ex('Ganz unten läuft ein Radius flach aus, die ersten Schichten stehen weit über und werden wellig. Eine Fase von 45° steigt von Anfang an gleichmäßig an.', 'Eine Fase von 45° steigt gleich steil genug an.'),
  },
]
const loecher: KonGenerator = {
  kind: 'dt-loecher',
  part: PART,
  weights: { 1: 4, 2: 4, 3: 3 },
  errors: ['kon-mis-dt-loch', 'kon-mis-dt-tropfen', 'kon-mis-dt-gewinde', 'kon-mis-dt-spalt', 'kon-mis-dt-hohl', 'kon-mis-dt-immer', 'kon-mis-dt-fuellung', 'kon-mis-dt-innen', 'kon-mis-dt-kante', 'kon-mis-dt-hoehe'],
  generate(level, rng, ref, focus) {
    const list = rng.shuffle(HOLE_CASES).slice(0, level === 1 ? 3 : 4)
    const targets = rng.shuffle(level === 1 ? [...list, rng.pick(HOLE_CASES.filter((c) => !list.includes(c)))] : HOLE_CASES)
    const [a, b] = rng.shuffle(DETAIL_WHYS)
    const steps = [holeStep(list, targets), ...(level === 3 ? [a, b] : [a]).map((r, i) => ({ ...reasonStep(rng, r, { id: 'dt-detailgrund', title: 'Begründung', cards: [r.id === 'loch' ? LOECHER : KANTEN] }, focus), id: `dt-detailgrund-${i + 1}` }))]
    if (!showsFocus(steps, focus)) return null
    return {
      task: { ref, instruction: 'Löcher und Kanten', steps, cards: [LOECHER, KANTEN], resultQuestion: 'Merke:', resultText: 'Genaue Löcher aufbohren, Gewinde aus Metall einlegen, bewegliche Teile mit Spalt drucken.' },
      form: `dt-loecher:${level}:${list.map((c) => c.id).sort().join('-')}:${a.id}${level === 3 ? `-${b.id}` : ''}`,
      substance: `dt-loecher-${a.id}`,
    }
  },
}

// ---------------------------------------------------------------- Wände aus Bahnen

const NOZZLES = [0.25, 0.3, 0.4, 0.5, 0.6, 0.8] as const
export type WallCase = { readonly nozzle: number; readonly layer: number; readonly count: number; readonly min: number }
// count Bahnen ergeben die dünnste Wand, die mindestens min dick ist; min liegt klar daneben
export function drawWall(rng: Rng, nozzle: number = rng.pick(NOZZLES)): WallCase | null {
  const count = rng.int(3, 9)
  const wall = count * nozzle
  const min = Math.round((wall - nozzle * (0.3 + 0.5 * rng.next())) * 10) / 10
  const layer = rng.pick([0.1, 0.15, 0.2, 0.25, 0.3])
  return Math.ceil(min / nozzle - 1e-9) === count && min > (count - 1) * nozzle + 1e-9 && wall / min > 1.065 && layer <= 0.75 * nozzle && wall < 8 ? { nozzle, layer, count, min } : null
}
const wallOf = (c: WallCase, n = c.count) => ratMul(rat(n), hundredths(c.nozzle))
export function tracksStep(rng: Rng, c: WallCase, focus?: string): GuidedStep | null {
  const s = ratToNumber(wallOf(c))
  return countStep(rng, {
    id: 'dt-bahnen', title: 'Bahnen in der Wand', question: `Wie viele Bahnen passen nebeneinander in die Wand von ${mm(s)}?`, correct: c.count, plain: 'Bahnen',
    wrongs: rng.shuffle([
      { rule: 'kon-bahn-schicht', value: Math.round(s / c.layer) },
      { rule: 'kon-bahn-doppelt', value: 2 * c.count },
      { rule: 'kon-bahn-eine', value: c.count + 1 },
      { rule: 'kon-bahn-mal', value: Math.round(s * c.nozzle) },
    ]),
    hint: 'Eine Bahn ist etwa so breit wie die Öffnung der Düse.',
    explanation: ex(`Wanddicke durch Breite einer Bahn: $\\frac{${tex(s)}}{${tex(c.nozzle)}} = ${c.count}$ Bahnen.`, `$\\frac{${tex(s)}}{${tex(c.nozzle)}} = ${c.count}$`),
    cards: [WAENDE],
  }, focus)
}
export function thinnestStep(rng: Rng, c: WallCase, focus?: string, id = 'dt-wanddicke', question = `Die Wand muss mindestens ${mm(c.min)} dick sein. Wie dick zeichnest du sie, damit nur ganze Bahnen darin liegen?`): GuidedStep | null {
  const layers = Math.ceil(c.min / c.layer - 1e-9)
  const byLayer = ratMul(rat(layers), hundredths(c.layer))
  return amountStep(rng, {
    id, title: 'Dünnste passende Wand', question, correct: wallOf(c), unit: 'mm',
    wrongs: rng.shuffle([
      { rule: 'kon-wand-krumm', value: rat(Math.round(c.min * 10), 10) },
      { rule: 'kon-wand-ab', value: wallOf(c, c.count - 1) },
      { rule: 'kon-wand-mehr', value: wallOf(c, c.count + 1) },
      { rule: 'kon-wand-schicht', value: byLayer },
    ]),
    hint: 'Teile die Mindestdicke durch die Breite einer Bahn. Darf man hier abrunden?',
    explanation: ex(`$\\frac{${tex(c.min)}}{${tex(c.nozzle)}} ${Math.abs(c.min / c.nozzle - Math.round((c.min / c.nozzle) * 100) / 100) < 1e-9 ? '=' : '\\approx'} ${numberTex(c.min / c.nozzle, 2)}$, also mindestens $${c.count}$ Bahnen: $${c.count} \\cdot ${tex(c.nozzle)} = ${tex(wallOf(c))}\\,\\text{mm}$.`, `$${c.count} \\cdot ${tex(c.nozzle)} = ${tex(wallOf(c))}\\,\\text{mm}$`),
    cards: [WAENDE],
  }, focus)
}
// welche Wanddicke passt zur Düse, ohne Rechnung vorweg
export function fitsStep(rng: Rng, c: WallCase, focus?: string): GuidedStep | null {
  const n = c.nozzle
  // nie die Wand aus dem anderen Schritt
  const drawn = rng.int(3, 8)
  const good = (drawn === c.count ? (drawn === 8 ? 3 : drawn + 1) : drawn) * n
  const wrong = rng.shuffle([2.5, 3.5, 4.5, 5.5, 6.5]).map((k) => Math.round(k * n * 100) / 100).slice(0, 3)
  const show = (x: number) => mm(Math.round(x * 100) / 100)
  return {
    id: 'dt-passt', title: 'Welche Wand passt?', question: `Die Düse hat ${mm(n)} Durchmesser. Welche Wanddicke lässt sich ohne Lücke drucken?`,
    choices: konChoices(rng, { content: show(good) }, wrong.map((x) => ({ content: show(x), mis: 'kon-mis-dt-wand', why: ex(`Teile ${show(x)} durch die Breite einer Bahn. Kommt eine ganze Zahl heraus?`, 'Ist das ein ganzes Vielfaches der Bahnbreite?') })), focus),
    hint: 'In die Wand müssen ganze Bahnen passen.',
    explanation: ex(`$\\frac{${tex(Math.round(good * 100) / 100)}}{${tex(n)}} = ${Math.round(good / n)}$, das geht auf. Bei den anderen Dicken bliebe eine halbe Bahn übrig.`, 'Nur diese Dicke ist ein ganzes Vielfaches der Bahnbreite.'),
    cards: [WAENDE],
  }
}
export function thinnerStep(rng: Rng, a: WallCase, b: WallCase, focus?: string): GuidedStep | null {
  const [wa, wb] = [ratToNumber(wallOf(a)), ratToNumber(wallOf(b))]
  if (Math.abs(wa - wb) < 0.05) return null
  const [best, other] = wa < wb ? [a, b] : [b, a]
  const [x, y] = [best, other].map((c) => mm(wallOf(c)))
  return {
    id: 'dt-duesenwahl', title: 'Düse wählen', question: 'Mit welcher der beiden Düsen sparst du in dieser Wand mehr Kunststoff?',
    choices: konChoices(rng, { content: `Mit der von ${mm(best.nozzle)}, die Wand wird ${x} dick` }, [
      { content: `Mit der von ${mm(other.nozzle)}, die Wand wird ${y} dick`, mis: 'kon-mis-dt-wand', why: ex('Vergleiche die beiden Wanddicken: Welche Wand enthält weniger Kunststoff?', 'Welche der beiden Wände enthält weniger Kunststoff?') },
      { content: `Mit beiden gleich viel, die Wand wird genau ${mm(a.min)} dick`, mis: 'kon-mis-dt-wand' },
      { content: `Mit der von ${mm(other.nozzle)}, die Wand wird genau ${mm(a.min)} dick`, mis: 'kon-mis-dt-genau', why: ex('Auf genau dieses Maß kommt die Düse nicht, sie legt nur ganze Bahnen.', 'Die Düse legt nur ganze Bahnen.') },
    ], focus),
    hint: 'Gleiche Höhe, gleiche Länge: Es zählt nur, wie dick die Wand wirklich wird.',
    explanation: ex(`${x} gegen ${y}: Die Mindestdicke halten beide ein, die dünnere Wand braucht weniger Kunststoff.`, `${x} ist dünner als ${y}.`), cards: [WAENDE],
  }
}
const WALLS = ['Ein Kästchen', 'Eine Dose', 'Ein Rohr', 'Ein Gehäuse', 'Ein Becher', 'Ein Stiftehalter'] as const
const wand: KonGenerator = {
  kind: 'dt-wand',
  part: PART,
  weights: { 1: 5, 2: 5, 3: 6 },
  free: true,
  errors: ['kon-bahn-mal', 'kon-bahn-schicht', 'kon-bahn-doppelt', 'kon-bahn-eine', 'kon-wand-krumm', 'kon-wand-ab', 'kon-wand-mehr', 'kon-wand-schicht', 'kon-mis-dt-wand', 'kon-mis-dt-genau'],
  generate(level, rng, ref, focus) {
    const c = drawWall(rng)
    if (!c) return null
    const thing = rng.pick(WALLS)
    // zweite Düse, bei der die Wand auch klar neben einem Vielfachen liegt
    const others = NOZZLES.filter((n) => n !== c.nozzle).map((nozzle) => ({ nozzle, layer: c.layer, count: Math.ceil(c.min / nozzle - 1e-9), min: c.min })).filter((o) => o.count >= 2 && c.layer <= 0.75 * o.nozzle && (o.count * o.nozzle) / c.min >= 1.065)
    const second = level === 3 && others.length > 0 ? rng.pick(others) : null
    if (level === 3 && !second) return null
    const ask = (n: number) => `Wie dick zeichnest du die Wand für die Düse von ${mm(n)}, damit nur ganze Bahnen darin liegen?`
    const steps =
      level === 1 ? [tracksStep(rng, c, focus), fitsStep(rng, c, focus)]
      : level === 2 ? [thinnestStep(rng, c, focus), fitsStep(rng, c, focus)]
      : [thinnestStep(rng, c, focus, 'dt-wanddicke-1', ask(c.nozzle)), thinnestStep(rng, second!, focus, 'dt-wanddicke-2', ask(second!.nozzle)), thinnerStep(rng, c, second!, focus)]
    if (!complete(steps, focus)) return null
    const shown = second && second.count * second.nozzle < c.count * c.nozzle ? second : c
    return {
      task: {
        ref, instruction: 'Wand aus Bahnen',
        situation: level === 3 ? `${thing} braucht eine Wand von mindestens ${mm(c.min)}. Vorhanden sind Düsen mit ${mm(c.nozzle)} und ${mm(second!.nozzle)}, die Schichten sind ${mm(c.layer)} dick.` : `${thing} wird mit einer Düse von ${mm(c.nozzle)} und Schichten von ${mm(c.layer)} gedruckt.`,
        steps, cards: [WAENDE], resultQuestion: level === 3 ? 'Die dünnere Wand von oben:' : 'Von oben:', resultText: `$${shown.count} \\cdot ${tex(shown.nozzle)}\\,\\text{mm} = ${tex(wallOf(shown))}\\,\\text{mm}$`, resultFigure: tracksId(shown.count, shown.nozzle),
      },
      form: `dt-wand:${level}:${NOZZLES.indexOf(c.nozzle as 0.4)}${second ? `-${NOZZLES.indexOf(second.nozzle as 0.4)}` : ''}:${WALLS.indexOf(thing) % 3}`,
      substance: `dt-wand-${WALLS.indexOf(thing)}`,
    }
  },
}

// ---------------------------------------------------------------- Spalt

export type PinCase = { readonly pin: number; readonly gap: number }
export const drawPin = (rng: Rng): PinCase => ({ pin: rng.int(6, 16) / 2, gap: rng.pick([0.4, 0.5, 0.6, 0.7]) })
const add = (p: PinCase, times: number) => ratAdd(rat(Math.round(p.pin * 10), 10), ratMul(rat(times), rat(Math.round(p.gap * 10), 10)))
export function boreStep(rng: Rng, p: PinCase, focus?: string, figure = true): GuidedStep | null {
  return amountStep(rng, {
    id: 'dt-loch', title: 'Durchmesser des Lochs', question: `Ringsum soll ein Spalt von ${mm(p.gap)} bleiben. Welchen Durchmesser bekommt das Loch?`, correct: add(p, 2), unit: 'mm',
    wrongs: rng.shuffle([{ rule: 'kon-spalt-einseitig', value: add(p, 1) }, { rule: 'kon-spalt-weg', value: add(p, 0) }, { rule: 'kon-spalt-minus', value: add(p, -2) }, { rule: 'kon-spalt-mal', value: add(p, 3) }]),
    hint: 'Geh auf einer Linie quer durch die Mitte: Was liegt links und rechts vom Zapfen?',
    explanation: ex(`Der Spalt liegt links und rechts: $${tex(p.pin)} + 2 \\cdot ${tex(p.gap)} = ${tex(add(p, 2))}\\,\\text{mm}$.`, `$${tex(p.pin)} + 2 \\cdot ${tex(p.gap)} = ${tex(add(p, 2))}\\,\\text{mm}$`),
    cards: [WAENDE], ...(figure ? { figure: pinId(p.pin, p.gap) } : {}),
  }, focus)
}
// zurück: dickster Zapfen, der sich im Loch D noch dreht
export function pinStep(rng: Rng, p: PinCase, focus?: string): GuidedStep | null {
  const D = add(p, 2)
  const g = rat(Math.round(p.gap * 10), 10)
  return amountStep(rng, {
    id: 'dt-zapfen', title: 'Dickster Zapfen', question: `Das Loch hat ${mm(D)} Durchmesser, ringsum braucht es mindestens ${mm(p.gap)} Spalt. Wie dick darf der Zapfen höchstens sein?`, correct: rat(Math.round(p.pin * 10), 10), unit: 'mm',
    wrongs: rng.shuffle([
      { rule: 'kon-spalt-einseitig', value: ratSub(D, g) },
      { rule: 'kon-spalt-weg', value: D, why: ex('So dick wie das Loch darf er nicht sein, dann berühren sich beide ringsum und verschmelzen.', 'Dann berühren sich beide ringsum.') },
      { rule: 'kon-spalt-minus', value: ratAdd(D, ratMul(rat(2), g)), why: ex('Der Zapfen soll in das Loch hineinpassen. Kann er dann dicker sein als das Loch?', 'So wäre der Zapfen dicker als das Loch.') },
      { rule: 'kon-spalt-mal', value: ratSub(D, ratMul(rat(3), g)) },
    ]),
    hint: 'Der Spalt nimmt dem Loch auf beiden Seiten etwas weg.',
    explanation: ex(`$${tex(D)} - 2 \\cdot ${tex(p.gap)} = ${tex(p.pin)}\\,\\text{mm}$. Ein dünnerer Zapfen ginge auch, er hätte nur mehr Spiel.`, `$${tex(D)} - 2 \\cdot ${tex(p.gap)} = ${tex(p.pin)}\\,\\text{mm}$`),
    cards: [WAENDE],
  }, focus)
}
// Hülse um das Loch: Außendurchmesser aus Loch und Wand
export function sleeveStep(rng: Rng, D: Rational, wall: Rational, focus?: string): GuidedStep | null {
  const at = (k: number) => ratAdd(D, ratMul(rat(k), wall))
  return amountStep(rng, {
    id: 'dt-huelse', title: 'Hülse von außen', question: 'Welchen Durchmesser hat die Hülse außen, wenn sie rings um das Loch diese Wand bekommt?', correct: at(2), unit: 'mm',
    wrongs: rng.shuffle([
      { rule: 'kon-spalt-einseitig', value: at(1), why: ex('Die Wand läuft rings um das Loch. Quer durch die Mitte kommt sie also öfter als einmal vor.', 'Die Wand läuft rings um das Loch.') },
      { rule: 'kon-spalt-weg', value: D, why: ex('Das ist erst der Durchmesser des Lochs. Außen herum liegt noch die Wand.', 'Außen herum liegt noch die Wand.') },
      { rule: 'kon-spalt-mal', value: at(3), why: ex('Zähl nach, wie oft die Wand auf einer Linie quer durch die Mitte vorkommt.', 'Wie oft kommt die Wand quer durch die Mitte vor?') },
      { rule: 'kon-spalt-minus', value: ratSub(D, wall), why: ex('So wäre die Hülse außen kleiner als ihr eigenes Loch.', 'So wäre die Hülse kleiner als ihr Loch.') },
    ]),
    hint: 'Geh wieder auf einer Linie quer durch die Mitte: Wand, Loch, Wand.',
    explanation: ex(`Loch und zweimal die Wand: $${tex(D)} + 2 \\cdot ${tex(wall)} = ${tex(at(2))}\\,\\text{mm}$.`, `$${tex(D)} + 2 \\cdot ${tex(wall)} = ${tex(at(2))}\\,\\text{mm}$`),
    cards: [WAENDE],
  }, focus)
}
const HINGES = ['Ein Scharnier', 'Ein Rad an seinem Halter', 'Eine Kette', 'Ein Drehverschluss', 'Ein Gelenkarm', 'Eine Klappe'] as const
const spalt: KonGenerator = {
  kind: 'dt-spalt',
  part: PART,
  weights: { 1: 4, 2: 5, 3: 6 },
  free: true,
  errors: ['kon-spalt-einseitig', 'kon-spalt-weg', 'kon-spalt-minus', 'kon-spalt-mal', 'kon-wand-krumm', 'kon-wand-ab', 'kon-wand-mehr', 'kon-wand-schicht', 'kon-mis-dt-loch', 'kon-mis-dt-immer', 'kon-mis-dt-fuellung', 'kon-mis-dt-innen', 'kon-mis-dt-hohl', 'kon-mis-dt-kante', 'kon-mis-dt-hoehe'],
  generate(level, rng, ref, focus) {
    const p = drawPin(rng)
    const thing = rng.pick(HINGES)
    const wall = level === 3 ? drawWall(rng, rng.pick([0.4, 0.5, 0.6])) : null
    if (level === 3 && !wall) return null
    const reason = rng.pick(DETAIL_WHYS)
    const steps =
      level === 1 ? [boreStep(rng, p, focus), reasonStep(rng, reason, { id: 'dt-detailgrund', title: 'Begründung', cards: [reason.id === 'loch' ? LOECHER : KANTEN] }, focus)]
      : level === 2 ? [pinStep(rng, p, focus), reasonStep(rng, reason, { id: 'dt-detailgrund', title: 'Begründung', cards: [reason.id === 'loch' ? LOECHER : KANTEN] }, focus)]
      : [boreStep(rng, p, focus, false), thinnestStep(rng, wall!, focus), sleeveStep(rng, add(p, 2), wallOf(wall!), focus)]
    if (!complete(steps, focus)) return null
    return {
      task: {
        ref, instruction: 'Bewegliche Teile in einem Druck',
        situation: level === 2 ? `${thing} wird in einem Stück gedruckt und soll sich danach bewegen.` : `${thing} wird in einem Stück gedruckt und soll sich danach bewegen. Der Zapfen hat ${mm(p.pin)} Durchmesser.${wall ? ` Um das Loch liegt eine Hülse mit einer Wand von mindestens ${mm(wall.min)}. Die Düse hat ${mm(wall.nozzle)}, eine Schicht ist ${mm(wall.layer)} dick.` : ''}`,
        steps, cards: [WAENDE], resultQuestion: 'Mit Spalt ringsum:', resultText: `Zapfen ${mm(p.pin)}, Loch ${mm(add(p, 2))}`, resultFigure: pinId(p.pin, p.gap, true),
      },
      form: `dt-spalt:${level}:${HINGES.indexOf(thing)}:${level === 3 ? `${wall!.nozzle}` : reason.id}`,
      substance: `dt-spalt-${HINGES.indexOf(thing)}`,
    }
  },
}

export const DT_DETAIL_GENERATORS: readonly KonGenerator[] = [...STELLEN, loecher, wand, spalt]
