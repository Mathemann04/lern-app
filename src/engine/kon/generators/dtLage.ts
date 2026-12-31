import type { GuidedStep, MatchRow } from '../../guided/types.ts'
import type { Explanation } from '../../quiz/types.ts'
import type { Rng } from '../../random/rng.ts'
import { type Rational, rat, ratDiv, ratMul, ratToNumber } from '../../rational.ts'
import { numberTex, withUnit } from '../format.ts'
import { infillId, bedPoseId, bedPlayId, bedPosesId } from '../partFigures.ts'
import { FAULT_NAMES, PRINT_PARTS, type PoseCheck, type PoseFault, type PrintPart, QUARTERS, checkPose } from '../printShape.ts'
import { type KonReason, reasonStep } from './amSchicht.ts'
import { amountStep, complete, equals, showsFocus } from './kostenShared.ts'
import { countStep } from './montageShared.ts'
import { type KonGenerator, type KonWrong, ex, konChoices, rowTrap, subset } from './shared.ts'

// Lage auf dem Druckbett (M15 Schritt 9, Vorlesung FGK 157–171). Stützen und Richtung der Schichten rechnet printShape.ts aus dem Umriss:
// - dt-lage: die beste Lage unter Bildern wählen, ohne Kraft (Einstieg), mit Kraft (Vertiefung)
// - dt-lagen: jede Lage beurteilen, Klausurniveau auch die beste wählen, wenn jede einen Nachteil hat
// - dt-bauhoehe (frei): Schichten in zwei Lagen und gesparte Zeit
// - dt-fuellung: wie viel Füllung zu welcher Belastung

const PART = 'lage'
export const [LAGE, FUELLUNG] = ['kon-teil-lage', 'kon-teil-fuellung']
const mm = (x: number) => withUnit(x, 'mm')

const MIS_OF: Readonly<Record<Exclude<PoseFault, 'nichts'>, string>> = { stuetzen: 'kon-mis-dt-luft', schichten: 'kon-mis-dt-last', beides: 'kon-mis-dt-last' }
const POSE_WHY: Readonly<Record<Exclude<PoseFault, 'nichts'>, Explanation>> = {
  stuetzen: ex('Schau unter das Teil: In dieser Lage hängt eine Unterseite weit in der Luft und bräuchte Stützen.', 'In dieser Lage hängt eine Unterseite weit in der Luft.'),
  schichten: ex('Schau auf den Pfeil und die Schichtlinien: In dieser Lage zieht die Kraft die Schichten voneinander weg.', 'Hier zieht die Kraft die Schichten voneinander weg.'),
  beides: ex('In dieser Lage hängt eine Unterseite in der Luft, und die Kraft zieht außerdem die Schichten voneinander weg.', 'Hier stört beides: Luft darunter und die Richtung der Kraft.'),
}
const isFeminine = (p: PrintPart) => /^(Zuglasche|Leiste|Kufe|Wandablage)/.test(p.name)
export const partSituation = (p: PrintPart) => `${isFeminine(p) ? 'Eine' : 'Ein'} ${p.name} wird gedruckt.${p.load ? ` ${p.load.text}. Am stärksten belastet ist ${isFeminine(p) ? 'sie' : 'er'} ${p.load.where}.` : ''}`

export const LAGE_WHYS: readonly KonReason[] = [
  {
    id: 'schichten', question: 'Warum soll die Kraft entlang der Schichten wirken?', correct: 'Zwischen den Schichten hält ein Druckteil am wenigsten',
    wrong: [
      { content: 'Die Schichten werden dadurch beim Drucken gleichmäßiger dick', mis: 'kon-mis-dt-last', why: ex('Die Dicke der Schichten stellt man am Drucker ein. Überlege, wo ein Druckteil zuerst reißt.', 'Wo reißt ein Druckteil zuerst?') },
      { content: 'Die Stützen lassen sich nach dem Druck leichter abbrechen', mis: 'kon-mis-dt-stuetze', why: ex('Mit den Stützen hat die Kraft nichts zu tun. Überlege, wo ein Druckteil zuerst reißt.', 'Mit den Stützen hat die Kraft nichts zu tun.') },
      { content: 'Das Teil haftet während des Drucks fester am Druckbett', mis: 'kon-mis-dt-auflage', why: ex('Die Kraft wirkt erst am fertigen Teil. Überlege, wo es zuerst reißt.', 'Die Kraft wirkt erst am fertigen Teil.') },
    ],
    hint: 'Wo würdest du ein Druckteil am leichtesten auseinanderbrechen?', explanation: ex('Der frische Strang verbindet sich mit der schon kühleren Schicht darunter nicht ganz. Zwischen den Schichten hält das Teil deshalb weniger aus, und die Rillen wirken dort wie Kerben.', 'Zwischen den Schichten hält das Teil weniger aus.'),
  },
  {
    id: 'flach', question: 'Warum legt man ein Teil möglichst flach auf das Bett?', correct: 'Es werden weniger Schichten, der Druck geht schneller',
    wrong: [
      { content: 'Die einzelne Schicht wird dadurch dünner und feiner', mis: 'kon-mis-dt-hoehe', why: ex('Die Schichtdicke bleibt gleich. Überlege, was sich an ihrer Anzahl ändert.', 'Die Schichtdicke bleibt gleich.') },
      { content: 'Das Teil braucht dann innen überhaupt keine Füllung mehr', mis: 'kon-mis-dt-fuellung', why: ex('Die Füllung hängt von der Belastung ab. Überlege, was sich an der Anzahl der Schichten ändert.', 'Die Füllung hängt von der Belastung ab.') },
      { content: 'Die Maße werden dadurch so genau wie beim Fräsen', mis: 'kon-mis-dt-genau', why: ex('So genau druckt der Drucker in keiner Lage. Überlege, was sich an der Anzahl der Schichten ändert.', 'So genau druckt der Drucker in keiner Lage.') },
    ],
    hint: 'Was tut der Drucker nach jeder fertigen Schicht?', explanation: ex('Nach jeder Schicht hebt der Drucker den Kopf an und setzt neu an. Weniger Bauhöhe heißt weniger Wechsel, dazu haftet eine große Fläche besser am Bett.', 'Weniger Bauhöhe heißt weniger Schichten.'),
  },
  {
    id: 'drehen', question: 'Warum dreht man ein Teil lieber, als Stützen zu setzen?', correct: 'Stützen kosten Zeit und lassen raue Stellen zurück',
    wrong: [
      { content: 'Stützen kann ein Drucker mit nur einer Düse nicht drucken', mis: 'kon-mis-dt-stuetze', why: ex('Doch, er druckt sie einfach aus demselben Kunststoff mit. Überlege, was danach mit ihnen geschieht.', 'Doch, aus demselben Kunststoff.') },
      { content: 'Stützen ziehen die Schichten des Teils weit auseinander', mis: 'kon-mis-dt-last', why: ex('Stützen tragen nur, sie ziehen nicht. Überlege, was nach dem Druck mit ihnen geschieht.', 'Stützen tragen nur, sie ziehen nicht.') },
      { content: 'Stützen verkleben jedes Mal fest mit dem Druckbett', mis: 'kon-mis-dt-auflage', why: ex('Vom Bett lösen sie sich wie das Teil auch. Überlege, was an der gestützten Fläche geschieht.', 'Vom Bett lösen sie sich wie das Teil auch.') },
    ],
    hint: 'Was geschieht mit den Stützen nach dem Druck?', explanation: ex('Stützen werden mitgedruckt und danach abgebrochen. Das kostet Zeit und Kunststoff, und die Fläche, an der sie saßen, wird rau.', 'Stützen werden abgebrochen und lassen eine raue Fläche zurück.'),
  },
  {
    id: 'auflage', question: 'Warum legt man gern die größte Fläche nach unten?', correct: 'Das Teil haftet damit besser und löst sich nicht so leicht',
    wrong: [
      { content: 'Sie wird dadurch ganz ohne Schichten gedruckt', mis: 'kon-mis-dt-auflage', why: ex('Auch die unterste Fläche besteht aus Schichten. Überlege, was das Teil während des Drucks festhält.', 'Auch die unterste Fläche besteht aus Schichten.') },
      { content: 'Sie drückt das Teil so stark zusammen, dass es dichter wird', mis: 'kon-mis-dt-fuellung', why: ex('Das Teil wiegt nur wenige Gramm. Überlege, was das Teil während des Drucks festhält.', 'Das Teil wiegt nur wenige Gramm.') },
      { content: 'Sie macht jede weitere Schicht des Teils automatisch dünner', mis: 'kon-mis-dt-hoehe', why: ex('Die Schichtdicke bleibt gleich. Überlege, was das Teil während des Drucks festhält.', 'Die Schichtdicke bleibt gleich.') },
    ],
    hint: 'Stell das Teil in Gedanken auf eine schmale Kante. Was kann beim Drucken geschehen?', explanation: ex('Beim Abkühlen zieht sich der Kunststoff zusammen und zerrt am Bett. Von einer kleinen Fläche löst sich das Teil dabei leicht. Auch große Platten brauchen ein warmes Bett, sonst heben sich ihre Ecken.', 'Eine große Fläche hält das Teil besser am Bett.'),
  },
]
const why = (rng: Rng, r: KonReason, focus?: string) => reasonStep(rng, r, { id: 'dt-lagegrund', title: 'Begründung', cards: [LAGE] }, focus)

// ---------------------------------------------------------------- Lage wählen

type PoseSet = { readonly part: PrintPart; readonly good: PoseCheck; readonly bad: readonly PoseCheck[] }
// genau eine Lage ohne Nachteil unter vier Bildern; flach gelegt ist fast immer gut und steht deshalb nur zur Wahl, wenn sonst keine gut ist
export function poseSet(rng: Rng, part: PrintPart): PoseSet | null {
  const checks = QUARTERS.map((q) => checkPose(part, q))
  const good = checks.filter((c) => c.fault === 'nichts' && c.stands)
  const bad = checks.filter((c) => c.fault !== 'nichts' && (c.stands || c.support > 0))
  if (good.length > 1) return null
  const right = good[0] ?? checkPose(part, 'flach')
  return bad.length >= 3 ? { part, good: right, bad: rng.shuffle(bad).slice(0, 3) } : null
}
const poseContent = (p: PrintPart, c: PoseCheck) => `${p.name}, ${c.pose === 'flach' ? 'flach hingelegt' : c.pose === 0 ? 'nicht gedreht' : `um $${90 * c.pose}^{\\circ}$ gedreht`}`
export function poseStep(rng: Rng, set: PoseSet, focus?: string): GuidedStep {
  const { part, good, bad } = set
  const load = part.load !== undefined
  const id = (c: PoseCheck) => bedPoseId(part.id, c.pose, { load })
  const wrong: KonWrong[] = bad.map((c) => { const f = c.fault as Exclude<PoseFault, 'nichts'>; return { content: poseContent(part, c), figure: id(c), mis: MIS_OF[f], why: POSE_WHY[f] } })
  return {
    id: 'dt-lage', title: 'Lage auf dem Druckbett', question: load ? 'Welche Lage braucht keine Stützen und hält die Kraft am besten aus?' : 'In welcher Lage gelingt das Teil ohne Stützen?',
    choices: konChoices(rng, { content: poseContent(part, good), figure: id(good) }, wrong, focus),
    hint: load ? 'Zwei Fragen je Bild: Hängt unten etwas in der Luft? Und zieht der Pfeil die Schichten auseinander?' : 'Schau unter das Teil: Wo ist zwischen ihm und dem Druckbett Luft?',
    explanation: ex(`In dieser Lage liegt jede Schicht auf der darunter oder auf dem Druckbett${load ? ', und die Kraft wirkt entlang der Schichten' : ''}. Bei den anderen Lagen stört etwas.`, `Nichts hängt in der Luft${load ? ', und die Kraft wirkt entlang der Schichten' : ''}.`),
    cards: [LAGE],
  }
}
const lage: KonGenerator = {
  kind: 'dt-lage',
  part: PART,
  weights: { 1: 8, 2: 7 },
  errors: ['kon-mis-dt-luft', 'kon-mis-dt-last', 'kon-mis-dt-stuetze', 'kon-mis-dt-auflage', 'kon-mis-dt-hoehe', 'kon-mis-dt-fuellung', 'kon-mis-dt-genau'],
  generate(level, rng, ref, focus) {
    const part = rng.pick(PRINT_PARTS.filter((p) => (p.load !== undefined) === (level === 2)))
    const set = poseSet(rng, part)
    if (!set) return null
    const reason = rng.pick(LAGE_WHYS.filter((r) => level === 2 || r.id !== 'schichten'))
    const steps = [poseStep(rng, set, focus), why(rng, reason, focus)]
    if (!showsFocus(steps, focus)) return null
    return {
      task: { ref, instruction: 'Teil auf das Druckbett legen', situation: partSituation(part), steps, cards: [LAGE], resultQuestion: 'Die beste Lage:', resultText: `${poseContent(part, set.good)}.`, resultFigure: bedPlayId(part.id) },
      form: `dt-lage:${level}:${part.id}:${reason.id}`,
      substance: `dt-lage-${part.id}`,
    }
  },
}

// ---------------------------------------------------------------- Lagen beurteilen

const FAULT_TARGETS = (['nichts', 'stuetzen', 'schichten', 'beides'] as const).map((id) => ({ id, content: id === 'nichts' ? 'Nichts, diese Lage ist gut' : id === 'beides' ? 'Stützen nötig und Schichten auseinandergezogen' : id === 'stuetzen' ? 'Nur: Es braucht Stützen' : 'Nur: Die Kraft zieht die Schichten auseinander' }))
export function faultStep(part: PrintPart, checks: readonly PoseCheck[]): GuidedStep {
  const seen = (c: PoseCheck) => `${c.support > 0 ? 'Unten hängt etwas in der Luft' : 'Unten hängt nichts in der Luft'}, die Kraft wirkt ${c.apart ? 'quer zu' : 'entlang'} den Schichten`
  const trapWhy = (c: PoseCheck, target: PoseFault): Explanation => {
    const wantsSupport = target === 'stuetzen' || target === 'beides'
    const wantsApart = target === 'schichten' || target === 'beides'
    if (wantsApart !== c.apart) return ex('Vergleiche die Richtung des Pfeils mit den Schichtlinien: Laufen die Schichten in dieser Lage mit der Kraft oder quer dazu?', 'Laufen die Schichten mit der Kraft oder quer dazu?')
    return wantsSupport ? ex('Schau noch einmal unter das Teil: Gibt es hier wirklich eine Unterseite, die weit in der Luft hängt?', 'Hängt hier wirklich etwas in der Luft?') : ex('Schau noch einmal unter das Teil: Liegt hier wirklich jede Schicht auf?', 'Liegt hier wirklich jede Schicht auf?')
  }
  const targets = FAULT_TARGETS.filter((t) => checks.some((c) => c.fault === t.id) || t.id !== 'nichts')
  return {
    id: 'dt-lagen', title: 'Lagen beurteilen', question: 'Was stört an welcher Lage?', choices: [],
    match: {
      rows: checks.map((c, i): MatchRow => ({
        id: `lage-${i + 1}`, content: `Lage ${i + 1}`, answer: c.fault,
        traps: targets.filter((t) => t.id !== c.fault).map((t) => rowTrap(t.id, (t.id === 'schichten' || t.id === 'beides') !== c.apart ? 'kon-mis-dt-last' : 'kon-mis-dt-luft', trapWhy(c, t.id))),
      })),
      targets,
    },
    hint: 'Zwei Fragen je Lage: Hängt unten etwas in der Luft? Und zieht die Kraft die Schichten auseinander?',
    explanation: ex(checks.map((c, i) => `Lage ${i + 1}: ${seen(c)}.`).join('\n'), checks.map((c, i) => `Lage ${i + 1}: ${FAULT_NAMES[c.fault]}.`).join('\n')),
    cards: [LAGE], figure: bedPosesId(part.id, checks.map((c) => c.pose), { load: true }),
  }
}
// beste Lage, wenn jede einen Nachteil hat: Kraft entlang der Schichten, dann möglichst wenig Stützen
export function compromise(checks: readonly PoseCheck[]): PoseCheck | null {
  const along = checks.filter((c) => !c.apart).sort((a, b) => a.support - b.support)
  return checks.every((c) => c.fault !== 'nichts') && along.length > 0 && (along.length === 1 || along[1].support > 1.4 * along[0].support) ? along[0] : null
}
export function compromiseStep(rng: Rng, part: PrintPart, checks: readonly PoseCheck[], focus?: string): GuidedStep | null {
  const best = compromise(checks)
  if (!best) return null
  const wrong: KonWrong[] = checks.flatMap((c, i) =>
    c === best ? [] : [{ content: `Lage ${i + 1}`, mis: c.apart ? 'kon-mis-dt-last' : 'kon-mis-dt-stuetze', why: c.apart ? ex('Hier zieht die Kraft die Schichten auseinander. Stützen kann man abbrechen, eine schwache Stelle bleibt.', 'Hier zieht die Kraft die Schichten auseinander.') : ex('Die Richtung der Kraft passt. Vergleiche aber, wie viel Stütze jede Lage braucht.', 'Die Kraft passt. Vergleiche, wie viel Stütze nötig ist.') }],
  )
  return {
    id: 'dt-kompromiss', title: 'Entscheiden', question: 'Das Teil muss viel tragen und passt flach nicht auf das Druckbett. Welche der vier Lagen nimmst du?',
    choices: konChoices(rng, { content: `Lage ${checks.indexOf(best) + 1}` }, wrong, focus).map((c) => ({ ...c, spot: c.content.slice(-1) })).sort((x, y) => x.content.localeCompare(y.content)),
    hint: 'Was lässt sich nach dem Druck noch beheben: Stützen oder eine schwache Richtung?',
    explanation: ex(`Lage ${checks.indexOf(best) + 1}: Die Kraft wirkt entlang der Schichten, und von den Lagen, für die das gilt, braucht sie am wenigsten Stützen. Stützen bricht man ab, eine schwache Richtung bleibt.`, 'Erst die Richtung der Kraft, dann möglichst wenig Stützen.'),
    cards: [LAGE], figure: bedPosesId(part.id, checks.map((c) => c.pose), { load: true, support: true }),
  }
}
const lagen: KonGenerator = {
  kind: 'dt-lagen',
  part: PART,
  weights: { 2: 5, 3: 9 },
  errors: ['kon-mis-dt-luft', 'kon-mis-dt-last', 'kon-mis-dt-stuetze', 'kon-mis-dt-auflage', 'kon-mis-dt-hoehe', 'kon-mis-dt-fuellung', 'kon-mis-dt-genau'],
  generate(level, rng, ref, focus) {
    const part = rng.pick(PRINT_PARTS.filter((p) => p.load))
    const all = QUARTERS.map((q) => checkPose(part, q)).filter((c) => c.stands || c.support > 0)
    const order = rng.shuffle(all)
    const checks = level === 2 ? order.slice(0, 3) : order
    const kinds = new Set(checks.map((c) => c.fault))
    if (checks.length < 3 || kinds.size < 2) return null
    const last = level === 3 && checks.length === 4 ? compromiseStep(rng, part, checks, focus) : null
    const reason = rng.pick(LAGE_WHYS)
    const steps = [faultStep(part, checks), last ?? why(rng, reason, focus)]
    if (!showsFocus(steps, focus)) return null
    const best = checks.find((c) => c.fault === 'nichts') ?? compromise(checks)
    return {
      task: {
        ref, instruction: 'Lagen vergleichen', situation: partSituation(part), steps, cards: [LAGE], resultQuestion: 'Merke:',
        resultText: best ? `Am günstigsten ist hier Lage ${checks.indexOf(best) + 1}.` : 'Die Kraft soll entlang der Schichten wirken, Stützen sind das kleinere Übel.', resultFigure: bedPosesId(part.id, checks.map((c) => c.pose), { load: true, support: true }),
      },
      form: `dt-lagen:${level}:${part.id}:${last ? 'wahl' : reason.id}`,
      substance: `dt-lagen-${part.id}`,
    }
  },
}

// ---------------------------------------------------------------- Bauhöhe

const LAYERS = [0.1, 0.15, 0.2, 0.25, 0.3] as const
export type BlockCase = { readonly high: number; readonly mid: number; readonly low: number; readonly layer: number }
const layersOf = (h: number, layer: number) => ratDiv(rat(h), rat(Math.round(layer * 100), 100))
export function drawBlock(rng: Rng): BlockCase | null {
  const layer = rng.pick(LAYERS)
  const [low, mid, high] = [rng.int(4, 24), rng.int(20, 60), rng.int(40, 120)]
  return [low, mid, high].every((x) => layersOf(x, layer).d === 1n) && mid > 1.4 * low && high > 1.3 * mid ? { high, mid, low, layer } : null
}
const NOZZLE = 0.4
const count = (r: Rational) => Math.round(ratToNumber(r))
export function poseLayersStep(rng: Rng, c: BlockCase, lying: boolean, focus?: string): GuidedStep | null {
  const [up, other] = lying ? [c.low, c.high] : [c.high, c.low]
  const n = count(layersOf(up, c.layer))
  return countStep(rng, {
    id: lying ? 'dt-liegend' : 'dt-stehend', title: lying ? 'Flach liegend' : 'Aufrecht stehend', question: `Wie viele Schichten braucht das Teil, wenn es ${lying ? 'flach liegt' : 'aufrecht steht'}?`, correct: n, plain: 'Schichten',
    wrongs: rng.shuffle([
      { rule: 'kon-lage-mass', value: count(layersOf(other, c.layer)) },
      { rule: 'kon-lage-duese', value: count(layersOf(up, NOZZLE)) },
      { rule: 'kon-lage-mal', value: count(ratMul(rat(up), rat(Math.round(c.layer * 100), 100))) },
      { rule: 'kon-lage-mass', value: count(layersOf(c.mid, c.layer)), why: ex('Dieses Maß zeigt in dieser Lage zur Seite. Nur nach oben liegen Schichten übereinander.', 'Dieses Maß zeigt hier zur Seite.') },
    ]),
    hint: 'Welches der drei Maße zeigt in dieser Lage nach oben?',
    explanation: ex(`Nach oben zeigt jetzt ${mm(up)}: $\\frac{${up}}{${numberTex(c.layer)}} = ${numberTex(n)}$ Schichten.`, `$\\frac{${up}}{${numberTex(c.layer)}} = ${numberTex(n)}$`),
    cards: [LAGE],
  }, focus)
}
export function savedStep(rng: Rng, c: BlockCase, focus?: string): GuidedStep | null {
  const [stand, lie] = [count(layersOf(c.high, c.layer)), count(layersOf(c.low, c.layer))]
  return countStep(rng, {
    id: 'dt-weniger', title: 'Unterschied', question: 'Wie viele Schichten sparst du, wenn du das Teil flach legst?', correct: stand - lie, plain: 'Schichten',
    wrongs: rng.shuffle([
      { rule: 'kon-lage-summe', value: stand + lie },
      { rule: 'kon-lage-duese', value: count(layersOf(c.high - c.low, NOZZLE)) },
      { rule: 'kon-lage-mal', value: count(ratMul(rat(c.high - c.low), rat(Math.round(c.layer * 100), 100))) },
      { rule: 'kon-lage-mass', value: stand - count(layersOf(c.mid, c.layer)), why: ex('Hier steckt das mittlere Maß drin. Flach liegt das Teil erst, wenn das kleinste Maß nach oben zeigt.', 'Flach heißt: Das kleinste Maß zeigt nach oben.') },
    ]),
    hint: 'Vergleiche die beiden Anzahlen miteinander.', explanation: ex(`$${stand} - ${lie} = ${stand - lie}$ Schichten weniger.`, `$${stand} - ${lie} = ${stand - lie}$`), cards: [LAGE],
  }, focus)
}
// own: selbst ausgerechnete Schichten stehend und liegend (Klausuraufgabe 5, Folgefehler)
export function changeTimeStep(rng: Rng, c: BlockCase, seconds: number, focus?: string, own?: readonly [stand: number, lie: number]): GuidedStep | null {
  const [stand, lie] = own ?? [count(layersOf(c.high, c.layer)), count(layersOf(c.low, c.layer))]
  if (stand <= lie) return null
  const t = (n: number) => rat(n * seconds, 60)
  const right = t(stand - lie)
  return amountStep(rng, {
    id: 'dt-gespart', title: 'Gesparte Zeit', question: `Jeder Wechsel zur nächsten Schicht kostet ${withUnit(seconds, 's')}. Wie viele Minuten sparst du allein dadurch, dass das Teil flach liegt?`, correct: right, unit: 'min',
    wrongs: rng.shuffle([
      { rule: 'kon-lage-summe', value: t(stand + lie) },
      { rule: 'kon-lage-duese', value: rat(Math.round(((c.high - c.low) / NOZZLE) * seconds), 60) },
      { rule: 'kon-lage-mass', value: t(stand - count(layersOf(c.mid, c.layer))), why: ex('Hier steckt das mittlere Maß drin. Flach liegt das Teil erst, wenn das kleinste Maß nach oben zeigt.', 'Flach heißt: Das kleinste Maß zeigt nach oben.') },
      { rule: 'kon-lage-mass', value: t(stand), why: ex('So viel Zeit kosten alle Wechsel im Stehen. Auch flach liegend braucht das Teil noch Schichten.', 'Auch flach liegend braucht das Teil noch Schichten.') },
    ]),
    hint: 'Rechne erst aus, wie viele Schichten wegfallen, dann ihre Zeit in Minuten.',
    explanation: ex(`Es fallen $${stand} - ${lie} = ${stand - lie}$ Wechsel weg: $${stand - lie} \\cdot ${seconds}\\,\\text{s} = ${numberTex((stand - lie) * seconds)}\\,\\text{s} ${equals(right)} ${numberTex(ratToNumber(right), 1)}\\,\\text{min}$.`, `$\\frac{${stand - lie} \\cdot ${seconds}}{60} ${equals(right)} ${numberTex(ratToNumber(right), 1)}\\,\\text{min}$`),
    cards: [LAGE],
  }, focus)
}
const BLOCKS = ['Eine Platte', 'Ein Halter', 'Ein Deckel', 'Ein Gehäuseteil', 'Eine Leiste', 'Ein Untersetzer'] as const
const bauhoehe: KonGenerator = {
  kind: 'dt-bauhoehe',
  part: PART,
  weights: { 1: 5, 2: 5, 3: 6 },
  free: true,
  errors: ['kon-lage-mass', 'kon-lage-duese', 'kon-lage-mal', 'kon-lage-summe', 'kon-mis-dt-last', 'kon-mis-dt-stuetze', 'kon-mis-dt-auflage', 'kon-mis-dt-hoehe', 'kon-mis-dt-fuellung', 'kon-mis-dt-genau'],
  generate(level, rng, ref, focus) {
    const c = drawBlock(rng)
    if (!c) return null
    const thing = rng.pick(BLOCKS)
    const lying = rng.chance(0.5)
    const seconds = rng.pick([6, 8, 9, 12, 15])
    // „Warum flach?“ nur, wo der Schritt davor es nicht schon sagt
    const reason = rng.pick(LAGE_WHYS.filter((r) => r.id !== 'flach'))
    const steps =
      level === 1 ? [poseLayersStep(rng, c, lying, focus), why(rng, LAGE_WHYS.filter((r) => r.id !== 'schichten')[LAYERS.indexOf(c.layer as 0.1) % 3], focus)]
      : level === 2 ? [poseLayersStep(rng, c, false, focus), poseLayersStep(rng, c, true, focus), savedStep(rng, c, focus)]
      : [changeTimeStep(rng, c, seconds, focus), why(rng, reason, focus)]
    if (!complete(steps, focus)) return null
    const [stand, lie] = [count(layersOf(c.high, c.layer)), count(layersOf(c.low, c.layer))]
    return {
      task: {
        ref, instruction: 'Lage und Bauhöhe', situation: `${thing} misst $${c.high} \\times ${c.mid} \\times ${c.low}\\,\\text{mm}$. Gedruckt wird mit einer Düse von ${mm(NOZZLE)} und Schichten von ${mm(c.layer)}.`, steps, cards: [LAGE],
        resultQuestion: 'Im Vergleich:', resultText: `aufrecht stehend $${numberTex(stand)}$ Schichten, flach liegend $${numberTex(lie)}$ Schichten`,
      },
      form: `dt-bauhoehe:${level}:${BLOCKS.indexOf(thing)}:${level === 1 ? `${lying ? 'l' : 's'}${LAYERS.indexOf(c.layer as 0.1) % 3}` : level === 2 ? LAYERS.indexOf(c.layer as 0.1) : `${reason.id}`}`,
      substance: `dt-bauhoehe-${BLOCKS.indexOf(thing)}`,
    }
  },
}

// ---------------------------------------------------------------- Füllung

type FillId = 'wenig' | 'mittel' | 'viel'
export const FILLS: Readonly<Record<FillId, { readonly name: string; readonly why: string }>> = {
  wenig: { name: 'wenig, etwa $20\\,\\%$', why: 'Es wird kaum belastet, wenig Füllung spart Zeit und Kunststoff' },
  mittel: { name: 'mittel, etwa $50\\,\\%$', why: 'Schrauben drücken auf den Kunststoff, dort muss er dichter sein' },
  viel: { name: 'viel, etwa $75\\,\\%$', why: 'Hier wirken große Kräfte, das Teil braucht viel Querschnitt' },
}
export const FILL_CASES: readonly { readonly id: string; readonly text: string; readonly fill: FillId }[] = [
  { id: 'modell', text: 'Anschauungsmodell für den Schreibtisch', fill: 'wenig' },
  { id: 'huelle', text: 'Schutzkappe gegen Staub', fill: 'wenig' },
  { id: 'schild', text: 'Namensschild für die Tür', fill: 'wenig' },
  { id: 'vase', text: 'Deckel für eine leichte Dose', fill: 'wenig' },
  { id: 'flansch', text: 'Platte, die mit vier Schrauben befestigt wird', fill: 'mittel' },
  { id: 'gehaeuse', text: 'Gehäuseecke mit eingeschraubter Elektronik', fill: 'mittel' },
  { id: 'winkel', text: 'Leichter Haltewinkel, an die Wand geschraubt', fill: 'mittel' },
  { id: 'hebel', text: 'Hebel, an dem ständig stark gezogen wird', fill: 'viel' },
  { id: 'haken', text: 'Haken für ein Fahrrad', fill: 'viel' },
  { id: 'spanner', text: 'Spannbacke, die ein Werkstück fest einklemmt', fill: 'viel' },
]
const FILL_TARGETS = (['wenig', 'mittel', 'viel'] as const).map((id) => ({ id, content: FILLS[id].name }))
// quiet: Menge, nach deren Grund der nächste Schritt fragt
export const fillStep = (list: readonly (typeof FILL_CASES)[number][], quiet?: FillId): GuidedStep => ({
  id: 'dt-fuellung', title: 'Füllung wählen', question: 'Wie viel Füllung passt zu welchem Teil?', choices: [],
  match: { rows: list.map((c): MatchRow => ({ id: c.id, content: c.text, answer: c.fill, traps: FILL_TARGETS.filter((t) => t.id !== c.fill).map((t) => rowTrap(t.id, 'kon-mis-dt-fuellung')) })), targets: FILL_TARGETS },
  hint: 'Was muss das Teil aushalten: fast nichts, eine Verschraubung oder große Kräfte?',
  explanation: ex(list.map((c) => `${c.text}: ${c.fill}.${c.fill === quiet ? '' : ` ${FILLS[c.fill].why}.`}`).join('\n'), list.map((c) => `${c.text}: ${c.fill}.`).join('\n')),
  cards: [FUELLUNG], figure: infillId(),
})
const FILL_QUIET: Readonly<Record<string, FillId>> = { voll: 'wenig', schraube: 'mittel' }
const FILL_WHYS: readonly KonReason[] = [
  {
    id: 'voll', question: 'Warum druckt man die meisten Teile innen nicht ganz voll?', correct: 'Innen trägt es wenig, mehr Füllung kostet nur Zeit',
    wrong: [
      { content: 'Volle Teile lassen sich vom Druckbett nicht mehr lösen', mis: 'kon-mis-dt-auflage', why: ex('Wie fest das Teil am Bett sitzt, hängt von seiner Unterseite ab, nicht von der Füllung.', 'Das hängt von der Unterseite ab.') },
      { content: 'Ganz volle Teile sind viel schwächer als Teile mit Gitter', mis: 'kon-mis-dt-fuellung', why: ex('Schwächer werden sie nicht. Überlege, was mehr Füllung kostet und wo ein Teil am stärksten beansprucht wird.', 'Schwächer werden sie nicht.') },
      { content: 'Volle Teile brauchen unter jeder Fläche eine Stütze', mis: 'kon-mis-dt-immer', why: ex('Stützen hängen von der Form außen ab. Überlege, was mehr Füllung kostet.', 'Stützen hängen von der Form außen ab.') },
    ],
    hint: 'Biegt man ein Teil, wird außen viel mehr beansprucht als in der Mitte.', explanation: ex('Beim Biegen tragen vor allem die äußeren Bahnen. In der Mitte reicht ein Gitter, das spart Zeit und Kunststoff. Nur hoch belastete Teile füllt man fast ganz.', 'Außen wird am meisten beansprucht, innen reicht meist ein Gitter.'),
  },
  {
    id: 'schraube', question: 'Warum braucht ein Teil rund um eine Verschraubung mehr Füllung?', correct: 'Unter dem Schraubenkopf gäbe ein weites Gitter nach',
    wrong: [
      { content: 'Die Schraube braucht ein genau rundes Loch', mis: 'kon-mis-dt-loch', why: ex('Rund wird das Loch durch mehr Füllung nicht. Überlege, wohin die Kraft der Schraube geht.', 'Wohin geht die Kraft der Schraube?') },
      { content: 'Die Schraube hält nur, wenn das Teil viele Schichten hat', mis: 'kon-mis-dt-hoehe', why: ex('Die Anzahl der Schichten ändert sich durch die Füllung nicht. Überlege, wohin die Kraft der Schraube geht.', 'Die Anzahl der Schichten ändert sich nicht.') },
      { content: 'Die Schraube löst das Teil sonst zu früh vom Druckbett', mis: 'kon-mis-dt-auflage', why: ex('Geschraubt wird erst nach dem Druck. Überlege, wohin die Kraft der Schraube geht.', 'Geschraubt wird erst nach dem Druck.') },
    ],
    hint: 'Worauf drückt der Kopf der Schraube?', explanation: ex('Der Schraubenkopf presst den Kunststoff zusammen. Ein weites Gitter darunter würde eingedrückt, und die Schraube löst sich.', 'Unter dem Schraubenkopf wird der Kunststoff gedrückt.'),
  },
]
const fuellung: KonGenerator = {
  kind: 'dt-fuellung',
  part: PART,
  weights: { 1: 4, 2: 3 },
  errors: ['kon-mis-dt-fuellung', 'kon-mis-dt-auflage', 'kon-mis-dt-immer', 'kon-mis-dt-loch', 'kon-mis-dt-hoehe'],
  generate(level, rng, ref, focus) {
    const list = rng.shuffle(subset(rng, FILL_CASES, level === 1 ? 4 : 5))
    if (FILL_TARGETS.some((t) => list.filter((c) => c.fill === t.id).length === 0 || list.filter((c) => c.fill === t.id).length > 2)) return null
    const reason = rng.pick(FILL_WHYS)
    const steps = [fillStep(list, FILL_QUIET[reason.id]), reasonStep(rng, reason, { id: 'dt-fuellgrund', title: 'Begründung', cards: [FUELLUNG] }, focus)]
    if (!showsFocus(steps, focus)) return null
    return {
      task: { ref, instruction: 'Füllung wählen', steps, cards: [FUELLUNG], resultQuestion: 'Faustwerte:', resultText: 'üblich $20\\,\\%$, bei Verschraubung $50\\,\\%$, hoch belastet $75\\,\\%$', resultFigure: infillId() },
      form: `dt-fuellung:${level}:${list.map((c) => c.id).sort().join('-')}`,
      substance: `dt-fuellung-${list[0].id}`,
    }
  },
}

export const DT_LAGE_GENERATORS: readonly KonGenerator[] = [lage, lagen, bauhoehe, fuellung]
