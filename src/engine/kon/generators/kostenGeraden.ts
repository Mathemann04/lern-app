import type { GuidedStep } from '../../guided/types.ts'
import type { Explanation } from '../../quiz/types.ts'
import type { Rng } from '../../random/rng.ts'
import { COST_PARTS, COST_SKETCH_TEXT, type CostPart, type CostPartId, type CostSketch, costLinesId, costNumbersId, costPart, costPlayId, costSketchId, machinesId, marksClear } from '../costFigures.ts'
import { type CostLine, crossover, randomLines } from '../costs.ts'
import { centTex, countTex, euroTex } from '../format.ts'
import { costCase, showsFocus, twoMachines } from './kostenShared.ts'
import { type KonGenerator, type KonWrong, ex, konChoices, rowTrap } from './shared.ts'

// Kostengeraden als Bild (M15 Schritt 2):
// - geraden-beschriften, geraden-tippen: Nummern im Bild benennen bzw. eine Stelle finden
// - geraden-skizze: zu zwei Maschinen das richtige Bild wählen, dann ablesen, was der Schnittpunkt bedeutet

const CARDS = ['kon-kostengeraden']
const NOTE = 'A hat kleine Fixkosten und hohe variable Kosten, bei B ist es umgekehrt.'

// Denkfehler, wenn jemand die Stelle asked für chosen hält
export function costMixup(asked: CostPartId, chosen: CostPartId): { mis: string; why?: Explanation } {
  const among = (...ids: CostPartId[]) => ids.includes(asked) && ids.includes(chosen)
  if (among('links', 'rechts')) return { mis: 'kon-mis-ko-seite' }
  if (among('fixA', 'fixB')) return { mis: 'kon-mis-ko-steigung', why: ex('Beide Stellen zeigen den Anfang einer Geraden. Lies in der Aufgabe, welche Maschine die kleineren Fixkosten hat.', 'Welche Maschine hat laut Aufgabe die kleineren Fixkosten?') }
  if (among('geradeA', 'geradeB')) return { mis: 'kon-mis-ko-steigung', why: ex('Vergleiche, wie steil die Linien sind. Je mehr ein Stück kostet, desto stärker geht es nach oben.', 'Vergleiche, wie steil die Linien sind.') }
  if (among('fixA', 'fixB', 'geradeA', 'geradeB')) return { mis: 'kon-mis-ko-steigung' }
  if (among('gleich', 'grenze')) return { mis: 'kon-mis-ko-diagramm', why: ex('Das eine ist ein Punkt auf den Linien, das andere eine Zahl an einer Achse. Sieh nach, wo die Nummer hinzeigt.', 'Zeigt die Nummer auf eine Linie oder auf eine Achse?') }
  return { mis: 'kon-mis-ko-diagramm' }
}
const PARTNER: Readonly<Record<CostPartId, CostPartId>> = { kosten: 'menge', menge: 'kosten', fixA: 'fixB', fixB: 'fixA', geradeA: 'geradeB', geradeB: 'geradeA', gleich: 'grenze', grenze: 'gleich', links: 'rechts', rechts: 'links' }
// Wird nach einer Achse gefragt, zeigt keine andere Nummer auf dieselbe Achse, sonst wäre sie auch richtig
const ON_AXIS: Readonly<Partial<Record<CostPartId, readonly CostPartId[]>>> = { kosten: ['fixA', 'fixB'], menge: ['grenze', 'links', 'rechts'] }
const MIXUPS = ['kon-mis-ko-seite', 'kon-mis-ko-steigung', 'kon-mis-ko-diagramm']

// zwei Maschinen, deren Zeichnung Platz für alle Nummern lässt
export function clearLines(rng: Rng): { readonly a: CostLine; readonly b: CostLine } | null {
  const lines = randomLines(rng)
  return lines && marksClear(lines.a, lines.b) ? lines : null
}

const beschriften: KonGenerator = {
  kind: 'geraden-beschriften',
  part: 'vergleich',
  weights: { 1: 1.4, 2: 0.7 },
  errors: MIXUPS,
  generate(level, rng, ref, focus) {
    const lines = clearLines(rng)
    if (!lines) return null
    const c = costCase(rng)
    const pick = rng.pick([['fixA', 'fixB'], ['geradeA', 'geradeB'], ['links', 'rechts']] as const)
    const rest = rng.shuffle(COST_PARTS.map((p) => p.id).filter((id) => !(pick as readonly CostPartId[]).includes(id)))
    const parts: CostPartId[] = rng.shuffle([...pick, ...rest.slice(0, level === 1 ? 3 : 5)])
    const step: GuidedStep = {
      id: 'geraden-beschriften',
      title: 'Kosten über der Stückzahl',
      question: 'Was zeigt welche Stelle? Gib jeder Nummer ihren Namen.',
      choices: [],
      match: {
        rows: parts.map((id, i) => ({
          id: `stelle-${i + 1}`,
          content: `Stelle ${i + 1}`,
          spot: String(i + 1),
          answer: id,
          traps: parts.filter((o) => o !== id).map((o) => {
            const m = costMixup(id, o)
            return rowTrap(o, m.mis, m.why)
          }),
        })),
        targets: rng.shuffle(parts.map((id) => ({ id, content: costPart(id).name }))),
      },
      hint: 'Beginne links: Welche Linie startet tiefer, und welche steigt danach steiler?',
      explanation: ex(parts.map((id, i) => `${i + 1}: ${costPart(id).name}. ${costPart(id).why}`).join('\n'), `${parts.map((id, i) => `${i + 1}: ${costPart(id).name}`).join(', ')}.`),
      cards: CARDS,
      figure: costNumbersId(lines.a, lines.b, parts),
    }
    if (!showsFocus([step], focus)) return null
    return {
      task: {
        ref,
        instruction: 'Kostengeraden lesen',
        situation: `${twoMachines(c)} ${NOTE}`,
        steps: [step],
        cards: CARDS,
        resultQuestion: 'Die Stellen im Bild:',
        resultText: parts.map((id, i) => `${i + 1}: ${costPart(id).name}`).join('\n'),
        resultFigure: costLinesId([lines.a, lines.b]),
      },
      form: `geraden-beschriften:${level}:${c.id}:${[...parts].sort().join('-')}`,
      substance: `geraden-${c.id}`,
    }
  },
}

const tippen: KonGenerator = {
  kind: 'geraden-tippen',
  part: 'vergleich',
  weights: { 1: 1.4 },
  errors: MIXUPS,
  generate(level, rng, ref, focus) {
    const lines = clearLines(rng)
    if (!lines) return null
    const c = costCase(rng)
    const asked = rng.pick(COST_PARTS)
    // die gesuchte Stelle, ihre naheliegende Verwechslung und sechs weitere
    const partner = PARTNER[asked.id]
    const others = rng.shuffle(COST_PARTS.filter((p) => p !== asked && p.id !== partner && !ON_AXIS[asked.id]?.includes(p.id))).slice(0, 6)
    const parts = rng.shuffle([asked, costPart(partner), ...others])
    const number = (p: CostPart) => parts.indexOf(p) + 1
    const step: GuidedStep = {
      id: 'geraden-tippen',
      title: 'Im Bild antippen',
      question: asked.asks,
      choices: parts.map((p) => {
        const base = { id: p === asked ? 'richtig' : `stelle-${number(p)}`, content: `Stelle ${number(p)}`, spot: String(number(p)), correct: p === asked }
        return p === asked ? base : { ...base, errorRuleId: costMixup(asked.id, p.id).mis, whyWrong: ex(`Stelle ${number(p)} zeigt etwas anderes: ${p.name}. ${p.why}`, `Diese Stelle zeigt: ${p.name}.`) }
      }),
      hint: 'Nach rechts steht die Stückzahl, nach oben stehen die Kosten im Jahr.',
      explanation: ex(asked.why, `${asked.name}.`),
      cards: CARDS,
      figure: costNumbersId(lines.a, lines.b, parts.map((p) => p.id)),
    }
    if (!showsFocus([step], focus)) return null
    return {
      task: {
        ref,
        instruction: 'Kostengeraden lesen',
        situation: `${twoMachines(c)} ${NOTE}`,
        steps: [step],
        cards: CARDS,
        resultQuestion: `Stelle ${number(asked)}:`,
        resultText: `${asked.name}. ${asked.why}`,
        resultFigure: costLinesId([lines.a, lines.b]),
      },
      form: `geraden-tippen:${level}:${asked.id}:${c.id}`,
      substance: `stelle-${asked.id}`,
    }
  },
}

// ---------------------------------------------------------------- Skizze wählen

const SKETCH_WRONG: Readonly<Record<Exclude<CostSketch, 'richtig'>, { readonly mis: string; readonly why: Explanation }>> = {
  null: { mis: 'kon-mis-ko-gerade-null', why: ex('In diesem Bild kosten beide Maschinen nichts, solange kein Teil entsteht. Was ist mit Abschreibung und Miete?', 'Hier kostet der Stillstand nichts. Stimmt das?') },
  parallel: { mis: 'kon-mis-ko-gemeinsam', why: ex('Hier kommt mit jedem Stück bei beiden gleich viel dazu. Vergleiche die variablen Kosten in der Aufgabe.', 'Hier kostet jedes weitere Stück bei beiden gleich viel.') },
  vertauscht: { mis: 'kon-mis-ko-steigung', why: ex('Prüfe eine Linie einzeln: Beginnt A in diesem Bild bei ihren Fixkosten, und kommt je Stück so viel dazu wie in der Aufgabe?', 'Prüfe die Linie von A einzeln: Anfang und Steigung.') },
  waagerecht: { mis: 'kon-ohne-var', why: ex('In diesem Bild kosten tausend Teile so viel wie eines. Was ist mit Lohn, Material und Energie?', 'Hier kosten tausend Teile so viel wie eines.') },
}

// Was der Schnittpunkt sagt (Vertiefung)
const MEANING: readonly KonWrong[] = [
  { content: 'Ab dieser Menge verdient der Betrieb Geld mit den Teilen', mis: 'kon-mis-ko-gewinn' },
  { content: 'Dort steht, wie viel beide Maschinen beim Kauf zusammen kosten', mis: 'kon-grenz-einheit', why: ex('Vom Kauf ist im Bild nichts zu sehen. Nach oben stehen die Kosten in einem Jahr, nach rechts eine Menge.', 'Im Bild stehen Kosten in einem Jahr, keine Kaufpreise.') },
  { content: 'Mehr Teile schafft Maschine A im Jahr nicht', mis: 'kon-kapazitaet', why: ex('Wie viel eine Maschine schafft, steht in ihren Daten. Die Linien zeigen nur, was die Fertigung kostet.', 'Die Linien zeigen Kosten, nicht was eine Maschine schafft.') },
]

const skizze: KonGenerator = {
  kind: 'geraden-skizze',
  part: 'vergleich',
  weights: { 1: 1.2, 2: 1.2 },
  errors: ['kon-mis-ko-gerade-null', 'kon-mis-ko-gemeinsam', 'kon-mis-ko-steigung', 'kon-ohne-var', 'kon-mis-ko-gewinn', 'kon-grenz-einheit', 'kon-kapazitaet'],
  generate(level, rng, ref, focus) {
    const lines = clearLines(rng)
    if (!lines) return null
    const c = costCase(rng)
    const { a, b } = lines
    const variants = rng.shuffle(['null', 'parallel', 'vertauscht', 'waagerecht'] as const)
    const steps: GuidedStep[] = [
      {
        id: 'geraden-skizze',
        title: 'Bild wählen',
        question: 'Welches Bild zeigt die Kosten im Jahr über der Stückzahl?',
        choices: konChoices(
          rng,
          { content: COST_SKETCH_TEXT.richtig, figure: costSketchId(a, b) },
          variants.map((v): KonWrong => ({ content: COST_SKETCH_TEXT[v], ...SKETCH_WRONG[v], figure: costSketchId(a, b, v) })),
          focus,
        ),
        hint: 'Zwei Fragen je Maschine: Was kostet sie ohne ein einziges Teil? Und wie viel kommt mit jedem Teil dazu?',
        explanation: ex(`A beginnt bei ${euroTex(a.fixed)} und steigt je Stück um ${centTex(a.unit)}. B beginnt höher, bei ${euroTex(b.fixed)}, steigt aber nur um ${centTex(b.unit)} je Stück.`, 'Anfang = Fixkosten, Steigung = variable Kosten je Stück.'),
        cards: CARDS,
        figure: machinesId('fv', 0, a, b),
      },
    ]
    if (level === 2)
      steps.push({
        id: 'schnittpunkt',
        title: 'Schnittpunkt deuten',
        question: 'Was sagt der Punkt, an dem sich die beiden Geraden schneiden?',
        choices: konChoices(rng, { content: 'Bei dieser Menge kosten beide im Jahr gleich viel' }, rng.shuffle(MEANING), focus),
        hint: 'Lies an beiden Achsen ab, was an diesem Punkt für A und für B gilt.',
        explanation: ex(`Gleiche Höhe heißt gleiche Kosten, und das bei derselben Menge. Diese Menge heißt Grenzstückzahl, hier sind es ${countTex(crossover(a, b)!)} im Jahr. Darunter ist A billiger, darüber B.`, `Dort liegt die Grenzstückzahl: ${countTex(crossover(a, b)!)} im Jahr.`),
        cards: [...CARDS, 'kon-grenzstueckzahl'],
        figure: costLinesId([a, b]),
      })
    if (!showsFocus(steps, focus)) return null
    return {
      task: {
        ref,
        instruction: 'Kosten als Bild',
        situation: twoMachines(c),
        steps,
        cards: CARDS,
        resultQuestion: 'So verlaufen die Kosten:',
        resultText: `Bis ${countTex(crossover(a, b)!)} im Jahr ist A billiger, darüber B.`,
        resultFigure: costPlayId(a, b),
      },
      form: `geraden-skizze:${level}:${c.id}:${variants.slice(0, 3).sort().join('-')}`,
      substance: `geraden-${c.id}`,
    }
  },
}

export const KOSTEN_GERADEN_GENERATORS: readonly KonGenerator[] = [beschriften, tippen, skizze]
