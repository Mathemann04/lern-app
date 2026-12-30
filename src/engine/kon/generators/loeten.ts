import type { GuidedStep, MatchRow } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import { withUnit } from '../format.ts'
import { BASE_METALS, type BaseMetal, DRAWBACKS, HIGH_LIMIT, JOIN_CASES, type Join, type JoinCase, type JoinReason, KIND_NAMES, MARGIN, SOFT_LIMIT, SOLDERS, type Solder, type SolderKind, fitOf, joinReason, kindOf } from '../soldering.ts'
import { soldersId } from '../weldFigures.ts'
import { showsFocus } from './kostenShared.ts'
import { type KonGenerator, type KonWrong, ex, konChoices, rowTrap, subset } from './shared.ts'

// Lötarten, Lot wählen, Löten oder Schweißen (M15 Schritt 6):
// - loet-art: Lote nach ihrer Temperatur einteilen, dann eine Frage zu Flussmittel und Schmelzen
// - lot-wahl: Lot, das im Betrieb fest bleibt und flüssig wird, bevor das Bauteil schmilzt
// - loet-oder-schweiss: nach der Lage wählen und begründen, dann mit geänderter Lage noch einmal

const PART = 'arten'
const KINDS_CARD = 'kon-loet-arten'
const PICK_CARD = 'kon-lot-wahl'
const JOIN_CARD = 'kon-loet-schweiss'
const deg = (x: number) => withUnit(x, '°C', 0)
const KIND_IDS: readonly SolderKind[] = ['weich', 'hart', 'hoch']

// ---------------------------------------------------------------- Lötarten

// ein Lot ohne Namen, z. B. „Lot 2“; across: Der Schmelzbereich reicht über eine Grenze
type Nameless = { readonly name: string; readonly solidus: number; readonly liquidus: number }
const nameless = (rng: Rng, i: number, across: boolean): Nameless => {
  if (across) {
    const limit = rng.pick([SOFT_LIMIT, HIGH_LIMIT])
    return { name: `Lot ${i}`, solidus: limit - rng.pick([20, 30, 40]), liquidus: limit + rng.pick([20, 30, 50]) }
  }
  const liquidus = rng.pick([240, 320, 390, 520, 610, 680, 740, 820, 960, 1020, 1090])
  return { name: `Lot ${i}`, solidus: liquidus - rng.pick([10, 20, 40]), liquidus }
}
export function kindStep(list: readonly Nameless[], withRange: boolean): GuidedStep {
  return {
    id: 'loet-art',
    title: 'Lötarten zuordnen',
    question: 'Wie heißt das Löten mit jedem dieser Lote?',
    choices: [],
    match: {
      rows: list.map((s, i): MatchRow => {
        const answer = kindOf(s.liquidus)
        return {
          id: `lot-${i + 1}`,
          content: withRange ? `${s.name}: wird ab ${deg(s.solidus)} weich, ist ab ${deg(s.liquidus)} ganz flüssig` : `${s.name}: ganz flüssig ab ${deg(s.liquidus)}`,
          answer,
          traps: KIND_IDS.filter((k) => k !== answer).map((k) =>
            withRange && kindOf(s.solidus) === k
              ? rowTrap(k, 'kon-mis-lo-beginn')
              : rowTrap(k, 'kon-mis-lo-grenze', ex('Die drei Lötarten trennen zwei feste Temperaturen. Auf welcher Seite liegt dieses Lot?', 'Auf welcher Seite der beiden Grenzen liegt dieses Lot?')),
          ),
        }
      }),
      targets: KIND_IDS.map((k) => ({ id: k, content: KIND_NAMES[k] })),
    },
    hint: `Eine Grenze liegt bei ${deg(SOFT_LIMIT)}, die andere bei ${deg(HIGH_LIMIT)}.`,
    explanation: {
      detailed: `Es zählt die Temperatur, ab der das Lot ganz flüssig ist: bis ${deg(SOFT_LIMIT)} Weichlöten, darüber Hartlöten, über ${deg(HIGH_LIMIT)} Hochtemperaturlöten.\n${list.map((s) => `${s.name}, ${deg(s.liquidus)}: ${KIND_NAMES[kindOf(s.liquidus)]}.`).join('\n')}`,
      short: `Bis ${deg(SOFT_LIMIT)} weich, darüber hart, über ${deg(HIGH_LIMIT)} Hochtemperatur.`,
    },
    cards: [KINDS_CARD],
  }
}

type Fact = { readonly id: string; readonly question: string; readonly correct: string; readonly wrong: readonly KonWrong[]; readonly hint: string; readonly explanation: GuidedStep['explanation'] }
export const SOLDER_FACTS: readonly Fact[] = [
  {
    id: 'schmilzt',
    question: 'Was schmilzt beim Löten?',
    correct: 'Nur das Lot, die Bauteile bleiben fest',
    wrong: [
      { content: 'Lot und Bauteile, sie vermischen sich', mis: 'kon-mis-lo-schmilzt' },
      { content: 'Nur die Kanten der Bauteile, das Lot kühlt sie', mis: 'kon-mis-lo-schmilzt', why: ex('Zum Kühlen ist das Lot nicht da. Vergleiche seine Schmelztemperatur mit der des Bauteils.', 'Zum Kühlen ist das Lot nicht da.') },
      { content: 'Nur das Flussmittel, das Lot bleibt ein fester Draht', mis: 'kon-mis-lo-flussmittel', why: ex('Ein fester Draht käme nie in den schmalen Spalt hinein.', 'Ein fester Draht käme nie in den Spalt.') },
    ],
    hint: 'Denk an die Schmelztemperaturen: Welcher der Werkstoffe hat die niedrigste?',
    explanation: ex('Das Lot schmilzt bei einer niedrigeren Temperatur als die Bauteile. Deshalb lassen sich auch verschiedene Werkstoffe verbinden, und das Teil verzieht sich wenig.', 'Das Lot schmilzt bei niedrigerer Temperatur als die Bauteile.'),
  },
  {
    id: 'flussmittel',
    question: 'Wozu braucht man beim Weichlöten und Hartlöten ein Flussmittel?',
    correct: 'Es löst die Oxidhaut, damit das Lot haftet',
    wrong: [
      { content: 'Es macht das Lot fester, damit es mehr trägt', mis: 'kon-mis-lo-flussmittel' },
      { content: 'Es kühlt die Bauteile, damit sie gerade bleiben', mis: 'kon-mis-lo-flussmittel', why: ex('Gekühlt wird beim Löten nicht, die Teile müssen gerade warm werden. Was liegt auf jeder Metalloberfläche an der Luft?', 'Die Teile müssen beim Löten warm werden.') },
      { content: 'Es füllt breite Spalte, die das Lot nicht füllt', mis: 'kon-mis-lo-breit', why: ex('Zum Auffüllen taugt es nicht, es muss dem Lot sogar Platz machen.', 'Es muss dem Lot sogar Platz machen.') },
    ],
    hint: 'An der Luft überzieht sich blankes Metall mit einer dünnen Schicht.',
    explanation: ex('Blankes Metall bekommt an der Luft sofort eine Oxidhaut, beim Erwärmen noch schneller. Auf ihr perlt das Lot ab. Das Flussmittel löst sie und schützt die Stelle.', 'Auf der Oxidhaut perlt das Lot ab, das Flussmittel löst sie.'),
  },
  {
    id: 'vakuum',
    question: 'Wie kommt das Hochtemperaturlöten ohne Flussmittel aus?',
    correct: 'Gelötet wird im Vakuum oder in Schutzgas',
    wrong: [
      { content: 'Die Bauteile werden vorher dick eingefettet', mis: 'kon-mis-lo-flussmittel', why: ex('Fett verbrennt und verschmutzt die Fläche. Überlege, woher die störende Schicht auf dem Metall kommt.', 'Fett verschmutzt die Fläche.') },
      { content: 'Das Lot wird nur weich und bleibt außen fest', mis: 'kon-mis-lo-beginn', why: ex('Auch hier muss das Lot ganz flüssig werden. Überlege, was die störende Schicht auf dem Metall entstehen lässt.', 'Auch hier muss das Lot ganz flüssig werden.') },
      { content: 'Bei so viel Hitze schmelzen die Bauteile mit', mis: 'kon-mis-lo-schmilzt' },
    ],
    hint: 'Die störende Schicht auf dem Metall entsteht durch den Sauerstoff der Luft.',
    explanation: ex('Ohne Sauerstoff entsteht keine neue Oxidhaut. Deshalb steht das Teil in einem Ofen mit Vakuum oder Schutzgas.', 'Ohne Sauerstoff entsteht keine Oxidhaut.'),
  },
  {
    id: 'verzug',
    question: 'Warum verzieht sich ein Teil beim Löten weniger als beim Schweißen?',
    correct: 'Weil es weniger heiß und gleichmäßiger warm wird',
    wrong: [
      { content: 'Weil das Lot beim Abkühlen nicht schrumpft', mis: 'kon-mis-lo-verzug', why: ex('Auch Lot zieht sich beim Abkühlen zusammen. Vergleiche, wie warm die Bauteile bei beiden Verfahren werden.', 'Auch Lot schrumpft beim Abkühlen.') },
      { content: 'Weil die Bauteile beim Löten mit aufschmelzen', mis: 'kon-mis-lo-schmilzt' },
      { content: 'Weil das Flussmittel die Teile zusammenklebt', mis: 'kon-mis-lo-flussmittel', why: ex('Kleben kann das Flussmittel nicht. Vergleiche, wie warm die Bauteile bei beiden Verfahren werden.', 'Kleben kann das Flussmittel nicht.') },
    ],
    hint: 'Verzug kommt von Wärme, die nur an einer Stelle ins Teil geht.',
    explanation: ex('Beim Schweißen schmilzt das Bauteil an einer schmalen Stelle, daneben ist es kalt. Beim Löten wird die ganze Umgebung der Fuge mäßig warm.', 'Beim Schweißen schmilzt eine schmale Stelle, daneben ist es kalt.'),
  },
]
export const factStep = (rng: Rng, x: Fact, focus?: string): GuidedStep => ({ id: 'loet-wissen', title: 'Wie funktioniert Löten?', question: x.question, choices: konChoices(rng, { content: x.correct }, x.wrong, focus), hint: x.hint, explanation: x.explanation, cards: [KINDS_CARD] })

const kinds: KonGenerator = {
  kind: 'loet-art',
  part: PART,
  weights: { 1: 7, 2: 5, 3: 5 },
  errors: ['kon-mis-lo-grenze', 'kon-mis-lo-beginn', 'kon-mis-lo-schmilzt', 'kon-mis-lo-flussmittel', 'kon-mis-lo-breit', 'kon-mis-lo-verzug'],
  generate(level, rng, ref, focus) {
    const list: Nameless[] = level === 1 ? rng.shuffle(subset(rng, SOLDERS, 4)) : level === 2 ? rng.shuffle([...subset(rng, SOLDERS, 3), nameless(rng, 1, true)]) : Array.from({ length: 4 }, (_, i) => nameless(rng, i + 1, i < 2)).map((s, i, all) => ({ ...s, name: `Lot ${all.length - i}` })).reverse()
    if (new Set(list.map((s) => kindOf(s.liquidus))).size < 2 || new Set(list.map((s) => s.liquidus)).size < 4) return null
    const fact = rng.pick(SOLDER_FACTS)
    const steps = [kindStep(list, level > 1), factStep(rng, fact, focus)]
    if (!showsFocus(steps, focus)) return null
    return {
      task: { ref, instruction: 'Lötarten unterscheiden', situation: `Vier Lote liegen bereit.${level === 1 ? '' : ' Jedes schmilzt nicht auf einen Schlag, sondern über einen Bereich.'} Die Temperaturen sind gerundete Beispielwerte.`, steps, cards: [KINDS_CARD], resultQuestion: 'Merke:', resultText: `Weichlöten bis ${deg(SOFT_LIMIT)}, Hartlöten darüber, Hochtemperaturlöten über ${deg(HIGH_LIMIT)}.` },
      form: `loet-art:${level}:${list.map((s) => s.liquidus).sort((a, b) => a - b).join('-')}:${fact.id}`,
      substance: `loet-art-${fact.id}`,
    }
  },
}

// ---------------------------------------------------------------- Lot wählen

export type SolderTask = { readonly base: BaseMetal; readonly service: number; readonly list: readonly Solder[]; readonly right: Solder }
export const SOLDER_SERVICE = [60, 90, 120, 160, 200, 250, 300, 400, 500, 600]
export function drawSolder(rng: Rng, base: BaseMetal, service: number, keep?: readonly Solder[]): SolderTask | null {
  const pool = keep ?? rng.shuffle(SOLDERS)
  const fitting = pool.filter((s) => fitOf(s, base, service) === 'passt')
  const good = fitting.filter((s) => (base.fits as readonly string[]).includes(s.id))
  if (keep) return fitting.length === 1 && good.length === 1 ? { base, service, list: keep, right: good[0] } : null
  if (good.length === 0) return null
  const others = pool.filter((s) => fitOf(s, base, service) !== 'passt')
  if (others.length < 3) return null
  const [right, chosen] = [good[0], others.slice(0, 3)]
  // beide Gründe zum Streichen kommen vor, wo es sie gibt
  const reasons = new Set(chosen.map((s) => fitOf(s, base, service)))
  if (reasons.size < 2 && new Set(others.map((s) => fitOf(s, base, service))).size > 1) return null
  return { base, service, list: [right, ...chosen].sort((a, b) => a.solidus - b.solidus), right }
}
// Warum ein Lot ausscheidet: wirklich zu früh weich oder zu spät flüssig, oder nur der verlangte Abstand fehlt
type Out = 'weich' | 'bauteil' | 'knapp-weich' | 'knapp-bauteil'
export const outOf = (s: Solder, base: BaseMetal, service: number): Out =>
  fitOf(s, base, service) === 'weich' ? (s.solidus <= service ? 'weich' : 'knapp-weich') : s.liquidus >= base.melts ? 'bauteil' : 'knapp-bauteil'
const REASON: Readonly<Record<Out, string>> = {
  weich: 'Es würde schon im Betrieb weich',
  'knapp-weich': 'Es würde nur knapp über der Betriebstemperatur weich',
  bauteil: 'Beim Löten würde schon das Bauteil schmelzen',
  'knapp-bauteil': 'Es wird erst kurz vor dem Schmelzbeginn des Bauteils ganz flüssig',
}
const LINE: Readonly<Record<Out, string>> = {
  weich: 'würde im Betrieb weich',
  'knapp-weich': 'zu wenig Abstand zur Temperatur im Betrieb',
  bauteil: 'wird erst flüssig, wenn das Bauteil schon schmilzt',
  'knapp-bauteil': 'zu wenig Abstand zum Schmelzbeginn des Bauteils',
}
export function solderStep(rng: Rng, t: SolderTask, id: string, spec: { readonly question?: string; readonly figure?: string } = {}, focus?: string): GuidedStep {
  const range = (s: Solder) => `$${s.solidus}$ bis ${deg(s.liquidus)}`
  return {
    id,
    title: 'Lot wählen',
    question: 'Welches Lot passt zu diesem Teil?',
    ...spec,
    choices: konChoices(
      rng,
      { content: t.right.name },
      t.list.filter((s) => s !== t.right).map((s): KonWrong => {
        const soft = fitOf(s, t.base, t.service) === 'weich'
        return {
          content: s.name,
          mis: soft ? 'kon-mis-lo-hitze' : 'kon-mis-lo-schmilzt',
          why: soft ? ex(`Vergleiche die ${deg(s.solidus)}, ab denen es weich wird, mit der Temperatur im Betrieb. Reicht der Abstand?`, 'Vergleiche mit der Temperatur im Betrieb.') : ex(`Vergleiche die ${deg(s.liquidus)}, bei denen es ganz flüssig ist, mit dem Schmelzbeginn des Bauteils. Reicht der Abstand?`, 'Vergleiche mit dem Schmelzbeginn des Bauteils.'),
        }
      }),
      focus,
    ),
    hint: `Prüf jedes Lot an zwei Stellen: Wird es erst ${deg(MARGIN)} über der Betriebstemperatur weich? Und ist es schon ${deg(MARGIN)} unter dem Schmelzbeginn des Bauteils ganz flüssig?`,
    explanation: {
      detailed: t.list.map((s) => `${s.name}, ${range(s)}: ${s === t.right ? 'bleibt im Betrieb fest und wird rechtzeitig flüssig' : LINE[outOf(s, t.base, t.service)]}.`).join('\n'),
      short: `${t.right.name}: ${range(t.right)}. Das liegt über dem Betrieb und unter dem Schmelzbeginn von ${t.base.name}.`,
    },
    cards: [PICK_CARD],
  }
}
export function rejectStep(rng: Rng, t: SolderTask, out: Solder, focus?: string): GuidedStep {
  const why = outOf(out, t.base, t.service)
  const fit = fitOf(out, t.base, t.service) === 'weich' ? 'weich' : 'bauteil'
  return {
    id: 'lot-streichen',
    title: 'Warum scheidet es aus?',
    question: `Warum passt ${out.name} hier nicht?`,
    choices: konChoices(
      rng,
      { content: REASON[why] },
      [
        { content: REASON[fit === 'weich' ? 'bauteil' : 'weich'], mis: fit === 'weich' ? 'kon-mis-lo-schmilzt' : 'kon-mis-lo-hitze', why: ex(`Lies den Schmelzbereich noch einmal ab und vergleiche ihn mit beiden Temperaturen der Aufgabe.`, 'Vergleiche den Schmelzbereich mit beiden Temperaturen.') },
        { content: 'Lote halten nur auf Teilen aus ihrem eigenen Metall', mis: 'kon-mis-lo-werkstoff' },
        { content: 'Ein Lot darf beim Löten nicht flüssig werden', mis: 'kon-mis-lo-beginn', why: ex('Doch, flüssig muss es werden, sonst käme es nicht in den Spalt. Vergleiche die Temperaturen.', 'Doch, flüssig muss es werden.') },
      ],
      focus,
    ),
    hint: 'Leg den Schmelzbereich dieses Lots neben die beiden Temperaturen aus der Aufgabe.',
    explanation: fit === 'weich' ? ex(`${out.name} wird ab ${deg(out.solidus)} weich, im Betrieb sind es bis zu ${deg(t.service)}. ${why === 'weich' ? '' : `Dazwischen liegen nur ${deg(out.solidus - t.service)}. `}Es braucht mindestens ${deg(MARGIN)} Abstand.`, `Weich ab ${deg(out.solidus)}, Betrieb bis ${deg(t.service)}.`) : ex(`${out.name} ist erst ab ${deg(out.liquidus)} ganz flüssig, ${t.base.name} beginnt bei ${deg(t.base.melts)} zu schmelzen. ${why === 'bauteil' ? '' : `Dazwischen liegen nur ${deg(t.base.melts - out.liquidus)}. `}Es braucht mindestens ${deg(MARGIN)} Abstand.`, `Flüssig ab ${deg(out.liquidus)}, ${t.base.name} schmilzt ab ${deg(t.base.melts)}.`),
    cards: [PICK_CARD],
  }
}
export const SOLDERED = ['Wärmetauscher', 'Verteiler', 'Gehäuse eines Sensors', 'Halter einer Düse', 'Ventil', 'Flansch einer Leitung'] as const
export const solderText = (part: string, t: SolderTask) => `${part} aus ${t.base.name}: Im Betrieb wird das Teil bis zu ${deg(t.service)} warm, ${t.base.name} beginnt bei ${deg(t.base.melts)} zu schmelzen. Zu beiden Temperaturen soll das Lot mindestens ${deg(MARGIN)} Abstand halten.`

const pickSolder: KonGenerator = {
  kind: 'lot-wahl',
  part: PART,
  weights: { 1: 7, 2: 6, 3: 7 },
  errors: ['kon-mis-lo-hitze', 'kon-mis-lo-schmilzt', 'kon-mis-lo-werkstoff', 'kon-mis-lo-beginn'],
  generate(level, rng, ref, focus) {
    const part = rng.pick(SOLDERED)
    const base = rng.pick(BASE_METALS)
    const t = drawSolder(rng, base, rng.pick(SOLDER_SERVICE))
    if (!t) return null
    const ids = t.list.map((s) => s.id)
    const window = { service: t.service, melts: base.melts }
    // Grundlagen: beide Temperaturen stehen schon im Bild
    const figure = soldersId(ids, level === 1 ? window : undefined)
    const steps = [solderStep(rng, t, 'lot-wahl', { figure }, focus)]
    let last = t
    if (level > 1) steps.push(rejectStep(rng, t, rng.pick(t.list.filter((s) => s !== t.right)), focus))
    if (level === 3) {
      // Nur wärmer im Betrieb genügt nicht: Dann fällt das alte Lot weg, aber keines kommt dazu. Der Werkstoff ändert sich also mit
      const later = rng.shuffle(BASE_METALS.filter((b) => b !== base).flatMap((b) => SOLDER_SERVICE.map((s) => drawSolder(rng, b, s, t.list)))).find((x) => x !== null && x.right !== t.right)
      if (!later) return null
      last = later
      steps.push(solderStep(rng, later, 'lot-neu', { question: `Ein zweites Teil ist aus ${later.base.name} (beginnt bei ${deg(later.base.melts)} zu schmelzen) und wird im Betrieb bis zu ${deg(later.service)} warm. Welches der vier Lote passt hier?`, figure }, focus))
    }
    if (!showsFocus(steps, focus)) return null
    return {
      task: { ref, instruction: 'Lot auswählen', situation: solderText(part, t), note: 'Die Temperaturen sind gerundete Beispielwerte.', steps, cards: [PICK_CARD], resultQuestion: 'Das passende Lot:', resultText: `${last === t ? '' : 'Beim zweiten Teil '}${last.right.name}: im Betrieb fest, beim Löten flüssig, und das Bauteil schmilzt nicht mit.`, resultFigure: soldersId(ids, { service: last.service, melts: last.base.melts }) },
      form: `lot-wahl:${level}:${part}:${base.id}-${t.service}:${ids.join('-')}`,
      substance: `lot-wahl-${t.right.id}`,
    }
  },
}

// ---------------------------------------------------------------- Löten oder Schweißen

export function joinStep(rng: Rng, right: JoinReason, wrong: readonly JoinReason[], spec: { readonly id: string; readonly title: string; readonly question: string }, focus?: string): GuidedStep {
  const r = joinReason(right)
  return {
    ...spec,
    choices: konChoices(rng, { content: r.text }, rng.shuffle(wrong.map(joinReason)).map((x): KonWrong => ({ content: x.text, mis: x.mis, why: x.why })), focus),
    hint: 'Drei Fragen helfen: Wie heiß wird das Teil im Betrieb, was muss es tragen, und verträgt es Verzug?',
    explanation: JOIN_WHY[right],
    cards: [JOIN_CARD],
  }
}
const JOIN_WHY: Readonly<Record<string, GuidedStep['explanation']>> = {
  'l-werkstoffe': ex('Beim Löten bleiben beide Teile fest, nur das Lot fließt. Deshalb dürfen sie aus verschiedenen Werkstoffen sein.', 'Beim Löten bleiben beide Teile fest, also dürfen sie verschieden sein.'),
  'l-verzug': ex('Beim Löten wird das Teil weniger heiß und gleichmäßiger warm als beim Schweißen. Fertige Flächen bleiben so genau.', 'Beim Löten wird das Teil weniger heiß und gleichmäßiger warm.'),
  'l-duenn': ex('Beim Schweißen muss das Bauteil selbst schmelzen, dünnes Blech brennt dabei leicht durch. Lot schmilzt schon viel früher.', 'Dünnes Blech brennt beim Schweißen leicht durch.'),
  's-hitze': ex('Jedes Lot wird bei seiner Schmelztemperatur wieder flüssig, und schon vorher verliert es an Festigkeit. Eine Schweißnaht aus demselben Werkstoff hält so viel Hitze aus wie das Bauteil.', 'Heiß genug wird jedes Lot wieder weich.'),
  's-kraft': ex('Eine Lötstelle trägt je Fläche meist viel weniger als das Bauteil. Eine Schweißnaht verbindet die Teile mit fast ihrer vollen Festigkeit.', 'Eine Lötstelle trägt meist viel weniger als das Bauteil.'),
}
export function drawbackStep(rng: Rng, join: Join, focus?: string): GuidedStep {
  const other: Join = join === 'loeten' ? 'schweissen' : 'loeten'
  const name = join === 'loeten' ? 'Löten' : 'Schweißen'
  return {
    id: 'loet-nachteil',
    title: 'Worauf musst du achten?',
    question: `Du hast dich zuletzt für das ${name} entschieden. Womit musst du dabei rechnen?`,
    choices: konChoices(
      rng,
      { content: DRAWBACKS[join] },
      [
        { content: DRAWBACKS[other], mis: join === 'loeten' ? 'kon-mis-lo-verzug' : 'kon-mis-lo-hitze', why: ex('Das ist die Schwäche des anderen Verfahrens. Was unterscheidet die beiden?', 'Das ist die Schwäche des anderen Verfahrens.') },
        { content: 'Die Teile müssen aus genau demselben Werkstoff sein, sonst hält nichts', mis: 'kon-mis-lo-werkstoff', why: join === 'loeten' ? ex('Das gilt hier gerade nicht, denn die Teile bleiben beim Löten fest.', 'Das gilt hier gerade nicht.') : ex('Ganz so streng ist es nicht: Verschiedene, gut schweißbare Stähle lassen sich verbinden.', 'Ganz so streng ist es nicht.') },
        { content: join === 'loeten' ? 'Die Bauteile schmelzen an der Fuge mit auf' : 'Der Zusatz muss flüssig werden, das Bauteil darf nie schmelzen', mis: 'kon-mis-lo-schmilzt' },
      ],
      focus,
    ),
    hint: 'Überlege, was beim Verbinden und was später im Betrieb mit der Wärme passiert.',
    explanation: join === 'loeten' ? ex('Was beim Löten flüssig wurde, wird bei derselben Temperatur wieder flüssig. Eine Lötstelle braucht deshalb Abstand zur Betriebstemperatur.', 'Heiß genug wird jedes Lot wieder flüssig.') : ex('Die Naht zieht sich beim Abkühlen zusammen und verbiegt das Teil. Genaue Flächen bearbeitet man deshalb erst nach dem Schweißen.', 'Die Naht zieht sich beim Abkühlen zusammen.'),
    cards: [JOIN_CARD],
  }
}
const joinMis = (c: JoinCase) => [...c.wrong, ...c.twist.wrong].map((id) => joinReason(id).mis)

const joining: KonGenerator = {
  kind: 'loet-oder-schweiss',
  part: PART,
  weights: { 1: 4, 2: 5, 3: 4 },
  errors: [...new Set([...JOIN_CASES.flatMap(joinMis), 'kon-mis-lo-verzug', 'kon-mis-lo-hitze', 'kon-mis-lo-werkstoff', 'kon-mis-lo-schmilzt'])],
  generate(level, rng, ref, focus) {
    const c = rng.pick(JOIN_CASES)
    const first = joinStep(rng, c.right, c.wrong, { id: 'loet-wahl', title: 'Löten oder schweißen?', question: 'Wie verbindest du die Teile, und warum?' }, focus)
    const steps = [first]
    if (level > 1) steps.push(joinStep(rng, c.twist.right, c.twist.wrong, { id: 'loet-anders', title: 'Andere Lage', question: `${c.twist.text} Was passt jetzt, und warum?` }, focus))
    const last = level > 1 ? c.twist.right : c.right
    if (level === 3) steps.push(drawbackStep(rng, joinReason(last).join, focus))
    if (!showsFocus(steps, focus)) return null
    const shown = first.choices.map((x) => x.content).sort()
    return {
      task: { ref, instruction: 'Löten oder schweißen', situation: c.text, steps, cards: [JOIN_CARD], resultQuestion: 'Deine Wahl:', resultText: `${joinReason(last).text}.` },
      form: `loet-oder-schweiss:${level}:${c.id}:${c.wrong.findIndex((w) => !shown.includes(joinReason(w).text))}`,
      substance: `loet-oder-schweiss-${c.id}`,
    }
  },
}

export const LOETEN_GENERATORS: readonly KonGenerator[] = [kinds, pickSolder, joining]
