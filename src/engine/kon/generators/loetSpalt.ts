import type { GuidedStep } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import { withUnit } from '../format.ts'
import { GAPS, type Gap, type GapShape, LAPS, SOLDER_FAULTS, type SolderFault, gapById, lapForces, smallestLap } from '../soldering.ts'
import { SOLDER_SPOTS, type SolderSpotId, solderSpotId, solderTilesId } from '../solderSpots.ts'
import { gapId, lapsId } from '../weldFigures.ts'
import { showsFocus } from './kostenShared.ts'
import { type KonGenerator, type KonWrong, ex, konChoices } from './shared.ts'
import { spotGenerators } from './spots.ts'

// Lötteile gestalten (M15 Schritt 6):
// - spalt-bild: den Spalt finden, in den sich das Lot ganz hineinzieht, und sagen, was in einem anderen geschieht
// - ueberlappung: kleinste Überlappung, die genug trägt (Beispielwerte im Bild), und warum nicht länger
// - loet-fehler: vom Aussehen auf Ursache und Abhilfe schließen
// - loet-bild, loet-stelle: Stellen gut und ungünstig gezeichnet

const PART = 'gestalten'
const GAP = 'kon-loet-spalt'
const LAP = 'kon-loet-ueberlappung'
const AIR = 'kon-loet-wege'

// ---------------------------------------------------------------- Lötspalt

const GAP_PARTS: readonly { readonly id: string; readonly shape: GapShape; readonly text: string }[] = [
  { id: 'stift', shape: 'bolzen', text: 'Ein Stift wird in einen Hebel gelötet.' },
  { id: 'gabel', shape: 'bolzen', text: 'Ein Bolzen wird in einen Gabelkopf gelötet.' },
  { id: 'achse', shape: 'bolzen', text: 'Eine kleine Achse wird in ein Zahnrad gelötet.' },
  { id: 'duese', shape: 'bolzen', text: 'Der Schaft einer Düse wird in ihren Halter gelötet.' },
  { id: 'kuehler', shape: 'bleche', text: 'Zwei Bleche eines Kühlers werden verlötet.' },
  { id: 'tank', shape: 'bleche', text: 'Der Mantel eines kleinen Tanks wird an seiner Längsnaht verlötet.' },
  { id: 'kontakt', shape: 'bleche', text: 'Ein Kontaktblech wird auf eine Kupferschiene gelötet.' },
  { id: 'abschirm', shape: 'bleche', text: 'Zwei Bleche einer Abschirmung werden verlötet.' },
]
export function gapPictureStep(rng: Rng, shape: GapShape, focus?: string): GuidedStep {
  const good = gapById('passend')!
  return {
    id: 'spalt-bild',
    title: 'Der richtige Spalt',
    question: 'In welchem Spalt zieht sich das flüssige Lot von selbst bis ans Ende?',
    choices: konChoices(rng, { content: good.name, figure: gapId(shape, 'passend') }, GAPS.filter((g) => g.id !== 'passend').map((g): KonWrong => ({ content: g.name, mis: g.mis, why: g.why, figure: gapId(shape, g.id) })), focus),
    hint: 'Denk an ein Papiertaschentuch oder einen Trinkhalm im Wasser: Wo steigt die Flüssigkeit am besten?',
    explanation: ex('Flüssigkeiten ziehen sich in enge Spalte von selbst hinein. Das heißt Kapillarwirkung. Zu breit saugt der Spalt nicht, ganz ohne Platz kommt nicht einmal das Flussmittel hinein.', 'Enge, gleichmäßige Spalte saugen das Lot an (Kapillarwirkung).'),
    cards: [GAP],
  }
}
export function gapHappensStep(rng: Rng, shape: GapShape, gap: Exclude<Gap, 'passend'>, id: string, focus?: string): GuidedStep {
  const g = gapById(gap)!
  return {
    id,
    title: 'Was geschieht hier?',
    question: 'Was macht das Lot in diesem Spalt?',
    choices: konChoices(
      rng,
      { content: g.happens },
      GAPS.filter((x) => x.id !== gap).map((x): KonWrong => ({ content: x.happens, mis: x.id === 'passend' ? g.mis : x.mis, why: x.id === 'passend' ? ex('Das klappt nur in einem Spalt mit der richtigen Breite. Vergleiche mit dem Bild.', 'Vergleiche die Breite des Spalts im Bild.') : ex('Das passiert bei einem anderen Spalt. Schau auf Breite und Form im Bild.', 'Das passiert bei einem anderen Spalt.') })),
      focus,
    ),
    hint: 'Frag zuerst, ob das Lot überhaupt hineinkommt, und dann, was es weiterzieht.',
    explanation: ex(`${g.happens}. ${GAP_WHY[gap]}`, GAP_WHY[gap]),
    cards: [GAP],
    figure: gapId(shape, gap),
  }
}
const GAP_WHY: Readonly<Record<Exclude<Gap, 'passend'>, string>> = {
  eng: 'Ohne Spiel ist kein Platz für Flussmittel und Lot.',
  breit: 'Je breiter der Spalt ist, desto schwächer saugt er.',
  schief: 'Das Lot zieht sich an die engste Stelle, die weite bleibt leer.',
}
const BAD: readonly Exclude<Gap, 'passend'>[] = ['eng', 'breit', 'schief']

const gapKind: KonGenerator = {
  kind: 'spalt-bild',
  part: PART,
  weights: { 1: 6, 2: 5 },
  errors: ['kon-mis-lo-eng', 'kon-mis-lo-breit', 'kon-mis-lo-ungleich'],
  generate(level, rng, ref, focus) {
    const p = rng.pick(GAP_PARTS)
    const [a, b] = rng.shuffle(BAD)
    const steps = level === 1 ? [gapPictureStep(rng, p.shape, focus), gapHappensStep(rng, p.shape, a, 'spalt-folge', focus)] : [gapHappensStep(rng, p.shape, a, 'spalt-folge', focus), gapHappensStep(rng, p.shape, b, 'spalt-folge-2', focus)]
    if (!showsFocus(steps, focus)) return null
    return {
      task: { ref, instruction: 'Der Lötspalt', situation: `${p.text} Die Bilder zeigen den Spalt stark vergrößert.`, steps, cards: [GAP], resultQuestion: 'So soll der Spalt sein:', resultText: 'Eng, überall gleich breit und gerade so weit, dass Flussmittel und Lot hineinpassen.', resultFigure: gapId(p.shape, 'passend', true) },
      form: `spalt-bild:${level}:${p.id}:${a}${level === 1 ? '' : `-${b}`}`,
      substance: `spalt-${a}`,
    }
  },
}

// ---------------------------------------------------------------- Überlappung

export type LapTask = { readonly forces: readonly number[]; readonly need: number; readonly right: number }
export function drawLap(rng: Rng, minRight = 0): LapTask | null {
  const forces = lapForces(rng.pick([2.4, 3.2, 4, 5, 6.4, 8]), rng.pick([8, 10, 12, 15]))
  const right = rng.int(minRight, 2)
  const below = forces[right - 1] ?? forces[0] * 0.6
  const need = Math.round(10 * (below + (forces[right] - below) * rng.pick([0.45, 0.6, 0.75]))) / 10
  // deutlich zwischen zwei Werten, sonst liest man sich nur am Bild fest
  if (need < below * 1.06 || need > forces[right] * 0.96 || smallestLap(forces, need) !== right) return null
  return { forces, need, right }
}
export function lapStep(rng: Rng, t: LapTask, id: string, question: string, focus?: string): GuidedStep {
  return {
    id,
    title: 'Überlappung wählen',
    question,
    choices: konChoices(
      rng,
      { content: withUnit(LAPS[t.right], 'mm') },
      LAPS.map((l, i) => ({ l, i })).filter(({ i }) => i !== t.right).map(({ l, i }): KonWrong => ({ content: withUnit(l, 'mm'), mis: i < t.right ? 'kon-mis-lo-stumpf' : 'kon-mis-lo-lang', why: i < t.right ? ex('Lies im Bild ab, wie viel Kraft diese Überlappung trägt, und vergleiche mit der verlangten.', 'Trägt sie die verlangte Kraft?') : ex('Tragen würde sie genug. Geht es auch mit weniger Blech, Lot und Zeit?', 'Geht es auch mit weniger?') })),
      focus,
    ),
    hint: 'Geh die Überlappungen der Reihe nach durch und halt bei der ersten an, die genügt.',
    explanation: ex(`${withUnit(LAPS[t.right], 'mm')} tragen ${withUnit(t.forces[t.right], 'kN')}, verlangt sind ${withUnit(t.need, 'kN')}.${t.right > 0 ? ` ${withUnit(LAPS[t.right - 1], 'mm')} tragen nur ${withUnit(t.forces[t.right - 1], 'kN')}.` : ''} Mehr Länge ist nicht nötig und kostet nur.`, `Die kleinste, die ${withUnit(t.need, 'kN')} trägt.`),
    cards: [LAP],
    figure: lapsId(t.forces),
  }
}
const LAP_QUESTIONS: readonly { readonly id: string; readonly question: string; readonly correct: string; readonly wrong: readonly KonWrong[]; readonly hint: string; readonly explanation: GuidedStep['explanation'] }[] = [
  {
    id: 'warum',
    question: 'Warum überlappt man nicht zur Sicherheit so weit wie möglich?',
    correct: 'Die Tragkraft wächst kaum noch, die Kosten schon',
    wrong: [
      { content: 'Sehr lange Überlappungen tragen weniger als kurze', mis: 'kon-mis-lo-lang', why: ex('Weniger trägt sie nicht. Vergleiche im Bild den Gewinn von einem Schritt zum nächsten.', 'Weniger trägt sie nicht.') },
      { content: 'Das Lot wird sonst nicht mehr heiß genug', mis: 'kon-mis-lo-beginn', why: ex('Heiß machen kann man auch eine lange Stelle. Vergleiche im Bild den Gewinn von einem Schritt zum nächsten.', 'Heiß machen kann man auch eine lange Stelle.') },
      { content: 'Die Bleche würden sonst miteinander verschmelzen', mis: 'kon-mis-lo-schmilzt' },
    ],
    hint: 'Vergleiche im Bild: Was bringt jeder weitere Schritt?',
    explanation: ex('Die Kraft geht vor allem an den beiden Enden der Überlappung über. Die Mitte trägt wenig bei, kostet aber Blech, Lot und Zeit.', 'Die Kraft geht vor allem an den Enden über, die Mitte trägt wenig bei.'),
  },
  {
    id: 'doppelt',
    question: 'Die Überlappung wird von $20$ auf $40$ mm verdoppelt. Was macht die Tragkraft?',
    correct: 'Sie wächst, aber lange nicht auf das Doppelte',
    wrong: [
      { content: 'Sie verdoppelt sich ebenfalls ganz genau', mis: 'kon-mis-lo-lang', why: ex('Lies beide Werte im Bild ab und teile sie durcheinander.', 'Lies beide Werte im Bild ab.') },
      { content: 'Sie wird viermal so groß wie vorher', mis: 'kon-mis-lo-lang', why: ex('So schnell wächst sie nicht. Lies beide Werte im Bild ab.', 'Lies beide Werte im Bild ab.') },
      { content: 'Sie sinkt, weil das Lot weiter fließen muss', mis: 'kon-mis-lo-lang', why: ex('Der Weg fürs Lot wird länger, das stimmt. Lies trotzdem beide Werte im Bild ab.', 'Lies beide Werte im Bild ab.') },
    ],
    hint: 'Lies die beiden Werte im Bild ab.',
    explanation: ex('Je länger die Überlappung, desto weniger bringt jeder weitere Millimeter.', 'Jeder weitere Millimeter bringt weniger.'),
  },
  {
    id: 'weich',
    question: 'Dasselbe Teil wird jetzt weich statt hart gelötet. Was machst du mit der Überlappung?',
    correct: 'Länger machen, denn Weichlot trägt weniger',
    wrong: [
      { content: 'Kürzer machen, denn Weichlot fließt besser', mis: 'kon-mis-lo-weichhart' },
      { content: 'Weglassen, denn Weichlot hält auch stumpf', mis: 'kon-mis-lo-stumpf', why: ex('An der schmalen Kante hält Weichlot noch schlechter als Hartlot. Welches der beiden Lote ist fester?', 'Welches der beiden Lote ist fester?') },
      { content: 'Gleich lassen, denn Lot ist überall gleich fest', mis: 'kon-mis-lo-weichhart', why: ex('Lote unterscheiden sich deutlich. Denk an Lötzinn: Lässt es sich leicht biegen?', 'Lote unterscheiden sich deutlich.') },
    ],
    hint: 'Welches Lot ist fester, und wie gleicht man fehlende Festigkeit aus?',
    explanation: ex('Weichlot ist viel weniger fest als Hartlot. Für dieselbe Kraft braucht es mehr Fläche.', 'Weichlot braucht für dieselbe Kraft mehr Fläche.'),
  },
]
export const lapQuestionStep = (rng: Rng, q: (typeof LAP_QUESTIONS)[number], figure: string, focus?: string): GuidedStep => ({ id: `lot-${q.id}`, title: 'Und warum?', question: q.question, choices: konChoices(rng, { content: q.correct }, q.wrong, focus), hint: q.hint, explanation: q.explanation, cards: [LAP], figure })
export { LAP_QUESTIONS }

const laps: KonGenerator = {
  kind: 'ueberlappung',
  part: PART,
  weights: { 2: 5, 3: 6 },
  errors: ['kon-mis-lo-stumpf', 'kon-mis-lo-lang', 'kon-mis-lo-beginn', 'kon-mis-lo-schmilzt', 'kon-mis-lo-weichhart'],
  generate(level, rng, ref, focus) {
    const t = drawLap(rng)
    if (!t) return null
    const figure = lapsId(t.forces)
    const picked = rng.shuffle([...LAP_QUESTIONS]).slice(0, level === 2 ? 1 : 2)
    const steps = [lapStep(rng, t, 'ueberlappung', 'Welche Überlappung ist die kleinste, die genug trägt?', focus), ...picked.map((q) => lapQuestionStep(rng, q, figure, focus))]
    if (!showsFocus(steps, focus)) return null
    return {
      task: { ref, instruction: 'Überlappung festlegen', situation: `Zwei Blechstreifen werden überlappt hartgelötet. Die Verbindung muss ${withUnit(t.need, 'kN')} tragen. Das Bild zeigt Beispielwerte aus einem Versuch.`, steps, cards: [LAP], resultQuestion: 'So weit überlappen die Bleche:', resultText: `${withUnit(LAPS[t.right], 'mm')}. Mehr Länge ist hier nicht nötig und kostet nur.`, resultFigure: figure },
      form: `ueberlappung:${level}:${t.forces[3]}:${t.need}:${picked.map((q) => q.id).sort().join('+')}`,
      substance: `ueberlappung-${LAPS[t.right]}`,
    }
  },
}

// ---------------------------------------------------------------- Fehler nach dem Löten

const others = (rng: Rng, x: SolderFault) => rng.shuffle(SOLDER_FAULTS.filter((o) => o.id !== x.id && !x.also.includes(o.id) && !o.also.includes(x.id))).slice(0, 3)
export function causeStep(rng: Rng, x: SolderFault, wrong: readonly SolderFault[], id: string, question: string, focus?: string): GuidedStep {
  return {
    id,
    title: 'Ursache',
    question,
    choices: konChoices(rng, { content: x.cause }, wrong.map((o): KonWrong => ({ content: o.cause, mis: o.mis, why: x.why })), focus),
    hint: 'Lies die Beschreibung genau: Wo ist Lot, wo fehlt es, und wann ist etwas passiert?',
    explanation: ex(`${x.cause}. Abhilfe: ${x.remedy}.`, `${x.cause}.`),
    cards: [AIR, GAP],
  }
}
export function faultRemedyStep(rng: Rng, x: SolderFault, wrong: readonly SolderFault[], id: string, focus?: string): GuidedStep {
  return {
    id,
    title: 'Abhilfe',
    question: 'Was änderst du an der Konstruktion oder am Lot?',
    choices: konChoices(rng, { content: x.remedy }, wrong.map((o): KonWrong => ({ content: o.remedy, mis: o.mis, why: ex('Das hilft gegen einen anderen Fehler. Welche Ursache hast du gerade gefunden?', 'Das hilft gegen einen anderen Fehler.') })), focus),
    hint: 'Die Abhilfe muss genau die Ursache beseitigen.',
    explanation: ex(`Ursache: ${x.cause}. Mit dieser Änderung fällt sie weg.`, `Ursache: ${x.cause}.`),
    cards: [AIR, GAP],
  }
}
const faults: KonGenerator = {
  kind: 'loet-fehler',
  part: PART,
  weights: { 2: 4, 3: 6 },
  errors: [...new Set(SOLDER_FAULTS.map((x) => x.mis))],
  generate(level, rng, ref, focus) {
    const [x, y] = rng.shuffle([...SOLDER_FAULTS])
    const [wx, wy] = [others(rng, x), others(rng, y)]
    if (wx.length < 3 || wy.length < 3) return null
    const steps = [causeStep(rng, x, wx, 'loet-ursache', 'Was ist die Ursache?', focus), faultRemedyStep(rng, x, wx, 'loet-abhilfe', focus)]
    if (level === 3) steps.push(causeStep(rng, y, wy, 'loet-ursache-2', `Ein zweites Teil: ${y.seen} Woran liegt das?`, focus), faultRemedyStep(rng, y, wy, 'loet-abhilfe-2', focus))
    if (!showsFocus(steps, focus)) return null
    return {
      task: { ref, instruction: 'Misslungene Lötstelle', situation: x.seen, steps, cards: [AIR, GAP], resultQuestion: 'Abhilfe:', resultText: `${x.remedy}.${level === 3 ? `\nBeim zweiten Teil: ${y.remedy}.` : ''}` },
      form: level === 2 ? `loet-fehler:2:${x.id}:${wx.map((o) => o.id).sort().join('+')}` : `loet-fehler:3:${x.id}:${y.id}`,
      substance: `loet-fehler-${x.id}`,
    }
  },
}

// ---------------------------------------------------------------- Stellen gut und ungünstig

const CARD_OF: Readonly<Record<SolderSpotId, string>> = { stoss: LAP, rohr: LAP, boden: LAP, lang: LAP, weit: GAP, schief: GAP, luft: AIR, nut: AIR, lage: AIR }
const spots = spotGenerators({
  key: 'loet',
  part: PART,
  spots: SOLDER_SPOTS,
  cardOf: (x) => CARD_OF[x.id as SolderSpotId],
  baseCard: GAP,
  pickCards: [LAP, GAP],
  oneId: (id, side) => solderSpotId(id, side),
  manyId: solderTilesId,
  weights: { pick: { 1: 9, 2: 4 }, find: { 1: 6, 2: 7, 3: 8 } },
  text: {
    pickTitle: 'Gute Gestaltung',
    pickQuestion: 'Welche Lötstelle ist gut gestaltet?',
    pickHint: 'Verfolge das flüssige Lot: Saugt der Spalt es an, kommt es bis ans Ende, und hält es auf genug Fläche?',
    pickInstruction: 'Lötgerecht gestalten',
    imagine: 'Stell dir vor, du lötest das Teil',
    pickExplanation: 'Bei den anderen drei Bildern gibt es beim Löten ein Problem',
    pickShort: 'Bei den anderen drei Bildern gibt es beim Löten ein Problem.',
    whyQuestion: 'Warum ist diese Ausführung besser?',
    whyHint: 'Denk an das flüssige Lot: Wohin zieht es sich, und auf wie viel Fläche hält es?',
    findQuestion: 'Welche Lötstelle ist ungünstig gestaltet?',
    findHint: 'Geh jede Stelle durch: Ist der Spalt eng und überall gleich, kommt die Luft hinaus, ist die Fläche passend groß, liegt das Teil fest?',
    findExplanation: 'An den anderen Stellen stört nichts.',
    fixQuestion: 'Wie gestaltest du diese Stelle besser?',
    fixHint: 'Ändere die Zeichnung so, dass das Lot von selbst dorthin kommt, wo es halten soll.',
    result: 'So wird es lötgerecht:',
  },
})

export const LOET_SPALT_GENERATORS: readonly KonGenerator[] = [gapKind, laps, faults, ...spots]
