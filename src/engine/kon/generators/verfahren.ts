import type { GuidedStep, MatchRow } from '../../guided/types.ts'
import type { Explanation } from '../../quiz/types.ts'
import { BRANCHES, type BranchId, FILLS, type FillId, PICTURED, PROCESSES, type Process, type ProcessId, processFigureId, treeFigureId } from '../processes.ts'
import { type KonGenerator, type KonWrong, ex, konChoices, rowTrap } from './shared.ts'

// Gießverfahren einteilen, erkennen und vergleichen (M15 Schritt 1a); alles aus den Daten in processes.ts:
// - einteilen: fünf Verfahren den drei Ästen des Baums zuordnen (Grundlagen Namen, Vertiefung nur Beschreibungen)
// - bild-…: Prinzipbild → Name, dann eine Frage zu Form und Modell oder zur Füllung; Vertiefung umgekehrt: Name → Bild
// - vergleich-…: Aussagen „gilt für beide“, „nur für A“, „nur für B“, „für keins“ (ab Vertiefung)
// Je Unterthema eine eigene Rechenart, damit das Ankreuzen der Unterthemen wirkt.

type PartId = 'verloreneform' | 'verlorenesmodell' | 'dauerform'
const TREE = PROCESSES.filter((p) => p.branch !== null)
const partOf = (p: Process): PartId => (p.branch === 'dauermodell' ? 'verloreneform' : p.branch === 'verlorenesmodell' ? 'verlorenesmodell' : 'dauerform')

const CARD: Readonly<Record<ProcessId, string>> = {
  hand: 'kon-sandguss',
  maschine: 'kon-maske',
  maske: 'kon-maske',
  feinguss: 'kon-feinguss',
  vollform: 'kon-feinguss',
  kokille: 'kon-kokille',
  niederdruck: 'kon-kokille',
  warmkammer: 'kon-druckguss',
  kaltkammer: 'kon-druckguss',
  schleuder: 'kon-schleuder',
  strang: 'kon-schleuder',
}

// ---------------------------------------------------------------- Äste

// Denkfehler, wenn jemand das Verfahren p auf den Ast chosen setzt
export function branchMixup(p: Process, chosen: BranchId): { mis: string; why?: Explanation } {
  if (chosen === 'verlorenesmodell') return p.branch === 'dauermodell' ? { mis: 'kon-mis-modell-verloren' } : { mis: 'kon-mis-dauer-modell' }
  if (chosen === 'dauermodell') {
    if (p.id === 'feinguss') return { mis: 'kon-mis-wachs-dauer' }
    if (p.id === 'vollform') return { mis: 'kon-mis-schaum-ziehen' }
    return { mis: 'kon-mis-dauer-modell' }
  }
  return { mis: 'kon-mis-form-modell', why: ex('Eine Dauerform besteht aus Metall und wird nach dem Erstarren geöffnet. Frag dich, woraus die Form hier ist und wie man das Gussteil herausbekommt.', 'Woraus ist die Form, und wie kommt das Teil heraus?') }
}

// Beschreibungen ohne den Namen (Vertiefung)
const DESCRIPTION: Partial<Readonly<Record<ProcessId, string>>> = {
  hand: 'Sand von Hand um ein Holzmodell stampfen',
  maschine: 'Anlage verdichtet Sand um eine Modellplatte',
  maske: 'Sand mit Harz backt auf heißer Platte zu Schalen',
  feinguss: 'Schale aus Keramik um Teile aus Wachs',
  vollform: 'Schmelze ersetzt einen Körper aus Schaumstoff im Sand',
  kokille: 'Schmelze läuft durch ihr Gewicht in eine Form aus Metall',
  niederdruck: 'Gas schiebt Schmelze von unten in eine Form aus Metall',
  warmkammer: 'Kolben im Schmelzebad presst Zink in eine Form aus Stahl',
  kaltkammer: 'Kolben schießt einzeln eingefüllte Schmelze in eine Form aus Stahl',
  schleuder: 'Drehende Form aus Metall, Schmelze legt sich an die Wand',
}

const einteilen: KonGenerator = {
  kind: 'einteilen',
  part: 'begriffe',
  weights: { 1: 2, 2: 1 },
  errors: ['kon-mis-modell-verloren', 'kon-mis-dauer-modell', 'kon-mis-wachs-dauer', 'kon-mis-schaum-ziehen', 'kon-mis-form-modell'],
  generate(level, rng, ref, focus) {
    const shown = rng.shuffle(TREE).slice(0, 5)
    const branches = Object.keys(BRANCHES) as BranchId[]
    const counts = branches.map((b) => shown.filter((p) => p.branch === b).length)
    if (counts.some((c) => c === 0 || c > 3)) return null
    const rows: MatchRow[] = shown.map((p) => ({
      id: p.id,
      content: level === 1 ? p.name : DESCRIPTION[p.id]!,
      answer: p.branch!,
      traps: branches.filter((b) => b !== p.branch).map((b) => {
        const m = branchMixup(p, b)
        return rowTrap(b, m.mis, m.why)
      }),
    }))
    if (focus && !rows.some((r) => r.traps.some((t) => t.errorRuleId === focus))) return null
    return {
      task: {
        ref,
        instruction: 'Gießverfahren einteilen',
        steps: [
          {
            id: 'einteilen',
            title: 'Form und Modell',
            question: 'Was ist nach dem Abguss verloren, was bleibt? Ordne zu.',
            choices: [],
            match: { rows, targets: rng.shuffle(branches.map((b) => ({ id: b, content: BRANCHES[b].name }))) },
            hint: 'Zwei Fragen: Woraus ist die Form? Und kommt ein Modell vor dem Gießen heil heraus?',
            explanation: {
              detailed: branches.map((b) => `${BRANCHES[b].name}: ${shown.filter((p) => p.branch === b).map((p) => p.name).join(', ')}. ${BRANCHES[b].why}`).join('\n'),
              short: branches.map((b) => `${BRANCHES[b].name}: ${shown.filter((p) => p.branch === b).map((p) => p.name).join(', ')}`).join('. ') + '.',
            },
            cards: ['kon-verfahrenswahl', 'kon-begriffe'],
          },
        ],
        cards: ['kon-verfahrenswahl', 'kon-begriffe'],
        resultQuestion: 'Einteilung der Gießverfahren:',
        resultText: shown.map((p) => `${p.name}: ${BRANCHES[p.branch!].name}`).join('\n'),
        resultFigure: treeFigureId(...shown.map((p) => p.id)),
      },
      form: `einteilen:${level}:${shown.map((p) => p.id).sort().join('-')}`,
      substance: 'einteilen',
    }
  },
}

// ---------------------------------------------------------------- Bild erkennen

// Denkfehler, wenn jemand das Bild von p für das Verfahren other hält
export function processMixup(p: ProcessId, other: ProcessId): { mis: string; why?: Explanation } {
  const pair = (a: ProcessId, b: ProcessId) => (p === a && other === b) || (p === b && other === a)
  if (pair('warmkammer', 'kaltkammer')) return { mis: 'kon-mis-fuellung', why: ex('Beide Verfahren haben einen Kolben und eine Form aus Stahl. Achte darauf, wo die Gießkammer steht: ständig in der Schmelze oder daneben?', 'Achte darauf, ob die Kammer in der Schmelze steht.') }
  if (pair('niederdruck', 'warmkammer') || pair('niederdruck', 'kaltkammer')) return { mis: 'kon-mis-niederdruck-schnell', why: ex('Einmal drückt ein Kolben schnell und stark, einmal nur etwas Gas langsam von unten. Such im Bild nach dem, was drückt.', 'Kolben oder Gas? Such im Bild nach dem, was drückt.') }
  if (pair('kokille', 'warmkammer') || pair('kokille', 'kaltkammer')) return { mis: 'kon-mis-kokille-druck', why: ex('Beide Verfahren nutzen eine Form aus Metall. Der Unterschied: Bei einem läuft die Schmelze nur durch ihr Gewicht, beim anderen presst ein Kolben.', 'Gewicht oder Kolben: Was bringt die Schmelze hinein?') }
  if (pair('feinguss', 'vollform')) return { mis: 'kon-mis-fuellung', why: ex('Bei beiden ist das Modell verloren. Bei einem ist die Form beim Gießen aber schon leer, beim anderen steckt das Modell noch darin.', 'Ist die Form beim Gießen leer oder noch voll?') }
  if (pair('schleuder', 'strang')) return { mis: 'kon-mis-strang-formteil', why: ex('Beide liefern Teile mit gleichem Querschnitt. Bei einem dreht sich die Form, beim anderen zieht man das erstarrte Metall unten heraus.', 'Dreht sich etwas, oder wird etwas herausgezogen?') }
  return { mis: 'kon-mis-fuellung' }
}

const FILL_WRONG: Readonly<Record<FillId, string>> = { schwerkraft: 'kon-mis-fuellung', gas: 'kon-mis-niederdruck-schnell', kolben: 'kon-mis-kokille-druck', flieh: 'kon-mis-fuellung', strang: 'kon-mis-strang-formteil' }
const fillWhy = (f: FillId): Explanation => ex(`Dann müsste im Bild etwas anderes zu sehen sein: ${FILLS[f].text}.`, 'Das zeigt das Bild nicht.')

function fillStep(rng: Parameters<KonGenerator['generate']>[1], p: Process, focus?: string): GuidedStep {
  // beim Stranggießen läuft die Schmelze auch durch ihr Gewicht nach, das wäre also keine falsche Antwort
  const wrong = rng.shuffle((Object.keys(FILLS) as FillId[]).filter((f) => f !== p.fill && !(p.id === 'strang' && f === 'schwerkraft'))).map((f): KonWrong => ({ content: FILLS[f].text, mis: FILL_WRONG[f], why: fillWhy(f) }))
  return {
    id: 'fuellung',
    title: 'Wie kommt die Schmelze hinein?',
    question: `Was geschieht ${p.at} mit der Schmelze?`,
    choices: konChoices(rng, { content: FILLS[p.fill].text }, wrong, focus),
    hint: 'Such im Bild nach dem, was die Schmelze bewegt.',
    explanation: ex(p.sign, `${p.name}: ${FILLS[p.fill].short}.`),
    cards: [CARD[p.id]],
    figure: processFigureId(p.id),
  }
}

function branchStep(rng: Parameters<KonGenerator['generate']>[1], p: Process, focus?: string): GuidedStep {
  const wrong = (Object.keys(BRANCHES) as BranchId[]).filter((b) => b !== p.branch).map((b): KonWrong => ({ content: BRANCHES[b].name, ...branchMixup(p, b) }))
  return {
    id: 'ast',
    title: 'Form und Modell',
    question: `Welche Art von Form und Modell braucht man ${p.at}?`,
    choices: konChoices(rng, { content: BRANCHES[p.branch!].name }, wrong, focus),
    hint: 'Prüfe Form und Modell getrennt.',
    explanation: ex(`${p.sign} ${BRANCHES[p.branch!].why}`, BRANCHES[p.branch!].why),
    cards: [CARD[p.id], 'kon-begriffe'],
    figure: processFigureId(p.id),
  }
}

// Denkfehler je Unterthema (neben „Gießverfahren verwechselt“)
const BILD_ERRORS: Readonly<Record<PartId, readonly string[]>> = {
  verloreneform: ['kon-mis-modell-verloren', 'kon-mis-form-modell'],
  verlorenesmodell: ['kon-mis-wachs-dauer', 'kon-mis-schaum-ziehen', 'kon-mis-form-modell'],
  dauerform: ['kon-mis-niederdruck-schnell', 'kon-mis-kokille-druck', 'kon-mis-strang-formteil', 'kon-mis-dauer-modell'],
}

const bild = (part: PartId, weights: KonGenerator['weights']): KonGenerator => {
  const own = PICTURED.filter((p) => partOf(p) === part)
  return {
    kind: `bild-${part}`,
    part,
    weights,
    errors: ['kon-mis-fuellung', ...BILD_ERRORS[part]],
    generate(level, rng, ref, focus) {
      const p = rng.pick(own)
      const typical = rng.shuffle(PICTURED.filter((o) => o !== p)).sort((a, b) => Number(processMixup(p.id, a.id).why === undefined) - Number(processMixup(p.id, b.id).why === undefined))
      const toPicture = level === 2 && rng.chance(0.6)
      const wrong = typical.map((o): KonWrong => {
        const m = processMixup(p.id, o.id)
        return toPicture ? { content: o.seen!, figure: processFigureId(o.id), ...m, why: ex(`Dieses Bild zeigt ein anderes Verfahren. ${o.sign}`, `Dieses Bild zeigt: ${o.name}.`) } : { content: o.name, ...m }
      })
      const first: GuidedStep = {
        id: toPicture ? 'bild-waehlen' : 'bild-erkennen',
        title: toPicture ? 'Bild wählen' : 'Verfahren erkennen',
        question: toPicture ? `Welches Bild zeigt das ${p.name}?` : 'Welches Gießverfahren zeigt das Bild?',
        choices: konChoices(rng, { content: toPicture ? p.seen! : p.name, ...(toPicture ? { figure: processFigureId(p.id) } : {}) }, wrong, focus),
        hint: 'Drei Fragen helfen: Woraus ist die Form? Steckt noch ein Modell darin? Was treibt die Schmelze?',
        explanation: ex(p.sign, p.sign),
        cards: [CARD[p.id]],
        ...(toPicture ? {} : { figure: processFigureId(p.id) }),
      }
      // zweite Frage: Füllung (sie sagt bei den Formen mit Schwerkraft wenig) oder Ast des Baums
      const second = p.branch === null || (p.fill !== 'schwerkraft' && rng.chance(0.5)) ? fillStep(rng, p, focus) : branchStep(rng, p, focus)
      if (focus && ![first, second].some((s) => s.choices.some((c) => c.errorRuleId === focus))) return null
      const shownWrong = first.choices.filter((c) => !c.correct).map((c) => (toPicture ? PICTURED.find((o) => o.seen === c.content)! : PICTURED.find((o) => o.name === c.content)!).id)
      return {
        task: {
          ref,
          instruction: 'Gießverfahren erkennen',
          steps: [first, second],
          cards: [CARD[p.id]],
          resultText: p.sign,
          resultQuestion: `${p.name}:`,
          resultFigure: p.branch === null ? processFigureId(p.id) : treeFigureId(p.id),
        },
        form: `bild:${level}:${toPicture ? 'b' : 'n'}:${p.id}:${second.id}:${shownWrong.sort().join('-')}`,
        substance: p.id,
      }
    },
  }
}

// ---------------------------------------------------------------- Zwei Verfahren vergleichen

export type PropertyId = 'formweg' | 'formbleibt' | 'gas' | 'modellneu' | 'dauermodell' | 'kolben' | 'gewicht' | 'stahl' | 'einzeln' | 'ziehen' | 'duenn'
type Property = {
  readonly id: PropertyId
  readonly text: string
  // Gilt die Aussage für das Verfahren? null: strittig oder „kommt darauf an“, dann steht sie nicht da
  readonly holds: (p: Process) => boolean | null
  // Denkfehler, wenn man sie für p zu Unrecht gelten lässt (true) bzw. übersieht (false)
  readonly mis: (p: Process, claimed: boolean) => string
  // Grund, wenn das Kennzeichen des Verfahrens (Process.sign) die Aussage nicht erklärt; claimed: zu Unrecht gelten lassen
  readonly reason?: (p: Process, claimed: boolean) => string
}

const PRESSURE: readonly ProcessId[] = ['warmkammer', 'kaltkammer']
const modelMis = (p: Process) => (p.id === 'feinguss' ? 'kon-mis-wachs-dauer' : p.id === 'vollform' ? 'kon-mis-schaum-ziehen' : p.branch === 'dauerform' ? 'kon-mis-dauer-modell' : 'kon-mis-modell-verloren')

export const PROPERTIES: readonly Property[] = [
  { id: 'formweg', text: 'Die Form wird bei jedem Abguss zerstört', holds: (p) => p.branch !== 'dauerform', mis: (_, claimed) => (claimed ? 'kon-mis-dauer-modell' : 'kon-mis-form-modell') },
  { id: 'formbleibt', text: 'Dieselbe Form dient für viele Abgüsse', holds: (p) => p.branch === 'dauerform', mis: (_, claimed) => (claimed ? 'kon-mis-form-modell' : 'kon-mis-dauer-modell') },
  { id: 'modellneu', text: 'Jedes Gussteil braucht ein neues Modell', holds: (p) => p.branch === 'verlorenesmodell', mis: modelMis },
  { id: 'dauermodell', text: 'Ein Modell dient für viele Formen', holds: (p) => p.branch === 'dauermodell', mis: modelMis },
  { id: 'kolben', text: 'Ein Kolben presst die Schmelze in die Form', holds: (p) => p.fill === 'kolben', mis: (p, claimed) => (!claimed ? 'kon-mis-fuellung' : p.id === 'niederdruck' ? 'kon-mis-niederdruck-schnell' : p.id === 'kokille' ? 'kon-mis-kokille-druck' : 'kon-mis-fuellung') },
  { id: 'gas', text: 'Leichter Gasdruck schiebt die Schmelze von unten hinein', holds: (p) => p.fill === 'gas', mis: (_, claimed) => (claimed ? 'kon-mis-fuellung' : 'kon-mis-niederdruck-schnell') },
  { id: 'gewicht', text: 'Die Schmelze füllt die Form nur durch ihr Gewicht', holds: (p) => p.fill === 'schwerkraft', mis: (p, claimed) => (!claimed && p.id === 'kokille' ? 'kon-mis-kokille-druck' : 'kon-mis-fuellung') },
  { id: 'stahl', text: 'Auch Stahl lässt sich so gießen', holds: (p) => (PRESSURE.includes(p.id) ? false : p.branch === 'dauerform' ? null : true), mis: (_, claimed) => (claimed ? 'kon-mis-druck-schmelze' : 'kon-mis-grund-fremd'), reason: (_, claimed) => (claimed ? 'Unter hohem Druck hielte die Form aus Stahl eine so heiße Schmelze nicht lange aus.' : 'Sand und Keramik vertragen auch sehr heiße Schmelzen.') },
  { id: 'einzeln', text: 'Es lohnt sich auch für ein einzelnes Teil', holds: (p) => (p.id === 'hand' || p.id === 'vollform' ? true : p.id === 'feinguss' || p.id === 'schleuder' ? null : false), mis: (_, claimed) => (claimed ? 'kon-mis-form-kleinserie' : 'kon-mis-grund-fremd'), reason: (_, claimed) => (claimed ? 'Form oder Anlage kosten viel, und ein einziges Teil müsste das allein bezahlen.' : 'Man braucht dafür weder eine teure Form noch eine Anlage.') },
  { id: 'ziehen', text: 'Vor dem Gießen zieht man ein festes Modell heraus', holds: (p) => (p.id === 'maske' ? null : p.branch === 'dauermodell'), mis: (p, claimed) => (claimed ? modelMis(p) : 'kon-mis-modell-bleibt') },
  { id: 'duenn', text: 'Es füllt auch sehr dünne Wände in Großserie', holds: (p) => (PRESSURE.includes(p.id) ? true : ['hand', 'maschine', 'kokille'].includes(p.id) ? false : null), mis: (_, claimed) => (claimed ? 'kon-mis-schwerkraft-duenn' : 'kon-mis-fuellung'), reason: (_, claimed) => (claimed ? 'Die Schmelze läuft nur durch ihr Gewicht und wird in sehr dünnen Wänden zu früh fest.' : 'Der Kolben füllt die Form so schnell, dass auch dünne Wände voll sind, bevor etwas erstarrt.') },
]

type Side = 'beide' | 'a' | 'b' | 'keins'
const sideOf = (a: boolean, b: boolean): Side => (a && b ? 'beide' : a ? 'a' : b ? 'b' : 'keins')
const claims = (side: Side) => ({ a: side === 'beide' || side === 'a', b: side === 'beide' || side === 'b' })

// Warum die Wahl nicht stimmt: das Verfahren, bei dem sie danebenliegt, mit dem Grund oder seinem Kennzeichen
function compareWhy(wrongFor: Process, prop: Property, claimed: boolean): Explanation {
  return ex(`Für das ${wrongFor.name} gilt das ${claimed ? 'nicht' : 'sehr wohl'}. ${prop.reason?.(wrongFor, claimed) ?? wrongFor.sign}`, `${prop.text}: Prüfe das ${wrongFor.name} noch einmal.`)
}

const VERGLEICH_ERRORS = ['kon-mis-dauer-modell', 'kon-mis-form-modell', 'kon-mis-modell-verloren', 'kon-mis-wachs-dauer', 'kon-mis-schaum-ziehen', 'kon-mis-fuellung', 'kon-mis-kokille-druck', 'kon-mis-niederdruck-schnell', 'kon-mis-druck-schmelze', 'kon-mis-form-kleinserie', 'kon-mis-modell-bleibt', 'kon-mis-grund-fremd']

const vergleich = (part: PartId, weights: KonGenerator['weights']): KonGenerator => {
  const own = TREE.filter((p) => partOf(p) === part)
  return {
    kind: `vergleich-${part}`,
    part,
    weights,
    // dünne Wände stehen nur bei Hand-, Maschinenformen, Kokille und Druckguss da (bei Fein- und Vollformguss hängt es vom Fall ab)
    errors: [...VERGLEICH_ERRORS, ...(part === 'verlorenesmodell' ? [] : ['kon-mis-schwerkraft-duenn'])],
    generate(level, rng, ref, focus) {
      const first = rng.pick(own)
      const [a, b] = rng.shuffle([first, rng.pick(TREE.filter((p) => p !== first))])
      const usable = PROPERTIES.filter((x) => x.holds(a) !== null && x.holds(b) !== null)
      const count = level === 2 ? 4 : 5
      const props = rng.shuffle(usable).slice(0, count)
      // Gegenteile verrieten einander
      if (props.some((x) => x.id === 'formweg') && props.some((x) => x.id === 'formbleibt')) return null
      const answer = (x: Property) => sideOf(x.holds(a)!, x.holds(b)!)
      const used = new Set(props.map(answer))
      if (props.length < count || used.size < 3 || [...used].some((s) => props.filter((x) => answer(x) === s).length > 2)) return null
      const sides: readonly Side[] = ['beide', 'a', 'b', 'keins']
      const rows: MatchRow[] = props.map((x) => ({
        id: x.id,
        content: x.text,
        answer: answer(x),
        traps: sides
          .filter((s) => s !== answer(x))
          .map((s) => {
            const [said, truth] = [claims(s), claims(answer(x))]
            // liegt die Wahl bei beiden Verfahren daneben, zählt das erste
            const [wrongFor, claimed] = said.a !== truth.a ? [a, said.a] : [b, said.b]
            return rowTrap(s, x.mis(wrongFor, claimed), compareWhy(wrongFor, x, claimed))
          }),
      }))
      if (focus && !rows.some((r) => r.traps.some((t) => t.errorRuleId === focus))) return null
      const name: Readonly<Record<Side, string>> = { beide: 'beide', a: `nur ${a.name}`, b: `nur ${b.name}`, keins: 'keins von beiden' }
      const said = props.map((x) => `${x.text}: ${name[answer(x)]}`)
      return {
        task: {
          ref,
          instruction: `${a.name} und ${b.name}`,
          steps: [
            {
              id: 'vergleich',
              title: 'Verfahren vergleichen',
              question: 'Für welches Verfahren gilt die Aussage? Ordne zu.',
              choices: [],
              match: { rows, targets: sides.map((s) => ({ id: s, content: name[s] })) },
              hint: 'Stell dir beide Verfahren vor: Woraus ist die Form, gibt es ein Modell, was treibt die Schmelze?',
              explanation: ex(`${a.sign}\n${b.sign}`, `${said.join('. ')}.`),
              cards: [...new Set([CARD[a.id], CARD[b.id]])],
            },
          ],
          cards: [...new Set([CARD[a.id], CARD[b.id], 'kon-verfahrenswahl'])],
          resultQuestion: `${a.name} und ${b.name}:`,
          resultText: said.join('\n'),
          resultFigure: treeFigureId(a.id, b.id),
        },
        form: `vergleich:${level}:${[a.id, b.id].sort().join('-')}:${props.map((x) => x.id).sort().join('-')}`,
        substance: first.id,
      }
    },
  }
}

export const VERFAHREN_GENERATORS: readonly KonGenerator[] = [
  einteilen,
  bild('verloreneform', { 1: 0.5, 2: 0.5 }),
  bild('verlorenesmodell', { 1: 1.5, 2: 1 }),
  bild('dauerform', { 1: 2.5, 2: 2 }),
  vergleich('verloreneform', { 3: 1 }),
  vergleich('verlorenesmodell', { 2: 1, 3: 1.5 }),
  vergleich('dauerform', { 2: 1, 3: 1.5 }),
]

