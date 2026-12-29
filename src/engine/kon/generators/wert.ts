import type { GuidedStep } from '../../guided/types.ts'
import type { Explanation } from '../../quiz/types.ts'
import type { Rng } from '../../random/rng.ts'
import { hoursTex, numberTex, percentTex } from '../format.ts'
import { CHAIN_PARTS, type ChainPart, type ChainPartId, PRODUCTS, type Product, type SketchVariant, type ValueChain, chainId, chainNumbersId, chainPart, chainPlayId, chainSketchId, hoursOf, leadTime, randomChain, scaleOf, scaled, workShare } from '../valueChain.ts'
import { type KonGenerator, type KonWrong, ex, konChoices, rowTrap } from './shared.ts'

// Wert und Durchlaufzeit (M15 Schritt 1b), alles gerechnet aus einer Kette von Stationen (valueChain.ts):
// - treppe-beschriften, treppe-tippen: Nummern im Bild benennen bzw. eine Stelle finden
// - treppe-skizze: zur Geschichte eines Teils die richtige Linie wählen (Klausur: Wert über der Zeit skizzieren)
// - treppe-rechnen: Durchlaufzeit, Anteil der Bearbeitung, Wirkung kürzerer Liegezeiten
// - treppe-hebel: Maßnahmen vergleichen, dann der Endwert
// - treppe-nachher: Wie sieht die Treppe aus, wenn man das Liegen kürzt?

const CARDS = ['kon-wertlinie', 'kon-durchlaufzeit']

// Denkfehler, wenn jemand die Stelle asked für chosen hält
export function chainMixup(asked: ChainPartId, chosen: ChainPartId): { mis: string; why?: Explanation } {
  const pair = (a: ChainPartId, b: ChainPartId) => (asked === a && chosen === b) || (asked === b && chosen === a)
  if (pair('arbeit', 'ruhe')) return { mis: 'kon-mis-pr-liegen-waechst' }
  if (pair('arbeit', 'durchlauf')) return { mis: 'kon-mis-pr-durchlauf-arbeit', why: ex('Das eine ist nur ein Stück der Linie, das andere reicht vom Anfang bis zum Ende. Achte darauf, wie weit die Stelle reicht.', 'Achte darauf, wie weit die Stelle reicht.') }
  if (pair('ruhe', 'durchlauf')) return { mis: 'kon-mis-pr-durchlauf-teil', why: ex('Das eine ist ein einzelner Abschnitt der Linie, das andere umfasst alle Abschnitte zusammen.', 'Ein Abschnitt oder alle zusammen?') }
  if (pair('start', 'ende')) return { mis: 'kon-mis-pr-start-null', why: ex('Die Zeit läuft von links nach rechts. Überlege, was der Betrieb am Anfang hat und was am Ende.', 'Die Zeit läuft von links nach rechts.') }
  return { mis: 'kon-mis-pr-achsen', why: ex('Lies zuerst die Achsen: Nach rechts läuft die Zeit, nach oben steht der Wert. Dann schau, ob die Nummer an einer Achse, auf der Linie oder unter ihr steht.', 'Steht die Nummer an einer Achse, auf der Linie oder darunter?') }
}

const isFocused = (steps: readonly GuidedStep[], focus?: string) =>
  !focus || steps.some((s) => s.choices.some((c) => c.errorRuleId === focus) || s.match?.rows.some((r) => r.traps.some((t) => t.errorRuleId === focus)))

export const product = (rng: Rng): Product => rng.pick(PRODUCTS)
// Muster der Kette (Arbeitsgänge und Pausen) für die Form der Aufgabe
export const pattern = (c: ValueChain) => c.stations.map((s) => s.kind[0]).join('')
export const listed = (c: ValueChain) => c.stations.map((s) => `${s.name} ${hoursTex(s.hours)}`).join(', ')

const MIXUP_ERRORS = ['kon-mis-pr-liegen-waechst', 'kon-mis-pr-durchlauf-arbeit', 'kon-mis-pr-durchlauf-teil', 'kon-mis-pr-start-null', 'kon-mis-pr-achsen']

const beschriften: KonGenerator = {
  kind: 'treppe-beschriften',
  part: 'wert',
  weights: { 1: 2, 2: 1 },
  errors: MIXUP_ERRORS,
  generate(level, rng, ref, focus) {
    const p = product(rng)
    const chain = randomChain(rng, p, rng.int(2, 3), 0)
    const needed: readonly ChainPartId[] = ['arbeit', 'ruhe', 'durchlauf']
    const others = rng.shuffle(CHAIN_PARTS.map((x) => x.id).filter((id) => !needed.includes(id)))
    const parts = rng.shuffle([...needed, ...others.slice(0, level === 1 ? 2 : 4)])
    const step: GuidedStep = {
      id: 'treppe-beschriften',
      title: 'Wert über der Zeit',
      question: 'Was zeigt welche Stelle? Gib jeder Nummer ihren Namen.',
      choices: [],
      match: {
        rows: parts.map((id, i) => ({
          id: `stelle-${i + 1}`,
          content: `Stelle ${i + 1}`,
          spot: String(i + 1),
          answer: id,
          traps: parts.filter((o) => o !== id).map((o) => {
            const m = chainMixup(id, o)
            return rowTrap(o, m.mis, m.why)
          }),
        })),
        targets: rng.shuffle(parts.map((id) => ({ id, content: chainPart(id).name }))),
      },
      hint: 'Beginne mit der Linie: Wo steigt sie, wo ist sie waagerecht?',
      explanation: ex(parts.map((id, i) => `${i + 1}: ${chainPart(id).name}. ${chainPart(id).why}`).join('\n'), `${parts.map((id, i) => `${i + 1}: ${chainPart(id).name}`).join(', ')}.`),
      cards: CARDS,
      figure: chainNumbersId(chain, parts),
    }
    if (!isFocused([step], focus)) return null
    return {
      task: {
        ref,
        instruction: `Fertigung: ${p.name}`,
        steps: [step],
        cards: CARDS,
        resultQuestion: 'Die Stellen im Bild:',
        resultText: parts.map((id, i) => `${i + 1}: ${chainPart(id).name}`).join('\n'),
        resultFigure: chainId(chain),
      },
      form: `treppe-beschriften:${level}:${p.id}:${pattern(chain)}:${[...parts].sort().join('-')}`,
      substance: `treppe-${p.id}`,
    }
  },
}

const tippen: KonGenerator = {
  kind: 'treppe-tippen',
  part: 'wert',
  weights: { 1: 2 },
  errors: MIXUP_ERRORS,
  generate(level, rng, ref, focus) {
    const p = product(rng)
    const chain = randomChain(rng, p, rng.int(2, 3), 0)
    const asked = rng.pick(CHAIN_PARTS)
    const parts = rng.shuffle([...CHAIN_PARTS])
    const number = (x: ChainPart) => parts.indexOf(x) + 1
    const step: GuidedStep = {
      id: 'treppe-tippen',
      title: 'Im Bild antippen',
      question: asked.asks,
      choices: parts.map((x) => {
        const base = { id: x === asked ? 'richtig' : `stelle-${number(x)}`, content: `Stelle ${number(x)}`, spot: String(number(x)), correct: x === asked }
        return x === asked ? base : { ...base, errorRuleId: chainMixup(asked.id, x.id).mis, whyWrong: ex(`Stelle ${number(x)} zeigt etwas anderes: ${x.name}. ${x.why}`, `Diese Stelle zeigt: ${x.name}.`) }
      }),
      hint: 'Nach rechts läuft die Zeit, nach oben steht der Wert des Teils.',
      explanation: ex(asked.why, `${asked.name}.`),
      cards: CARDS,
      figure: chainNumbersId(chain, parts.map((x) => x.id)),
    }
    if (!isFocused([step], focus)) return null
    return {
      task: {
        ref,
        instruction: `Fertigung: ${p.name}`,
        steps: [step],
        cards: CARDS,
        resultQuestion: `Stelle ${number(asked)}:`,
        resultText: `${asked.name}. ${asked.why}`,
        resultFigure: chainId(chain),
      },
      form: `treppe-tippen:${level}:${asked.id}:${p.id}`,
      substance: asked.id,
    }
  },
}

// ---------------------------------------------------------------- Skizze wählen

const SKETCH_MIS: Readonly<Record<SketchVariant, string>> = { faellt: 'kon-mis-pr-liegen-faellt', immer: 'kon-mis-pr-liegen-waechst', vertauscht: 'kon-mis-pr-liegen-waechst', null: 'kon-mis-pr-start-null' }
const SKETCH_SEEN: Readonly<Record<SketchVariant, string>> = {
  faellt: 'Linie steigt beim Bearbeiten und fällt beim Liegen',
  immer: 'Linie steigt vom Anfang bis zum Ende gleichmäßig',
  vertauscht: 'Linie steigt beim Liegen und ist beim Bearbeiten waagerecht',
  null: 'Treppe, die bei null beginnt',
}
const SKETCH_WHY: Readonly<Record<SketchVariant, Explanation>> = {
  faellt: ex('In diesem Bild geht es zwischendurch abwärts. Überlege, ob das Teil in dieser Zeit etwas verliert.', 'Hier geht es zwischendurch abwärts. Verliert das Teil etwas?'),
  immer: ex('Dieses Bild sieht aus, als würde ohne Pause am Teil gearbeitet. Vergleiche mit den Stationen in der Aufgabe.', 'So sähe es aus, wenn ohne Pause gearbeitet würde.'),
  vertauscht: ex('Vergleiche die Dauern: In diesem Bild steigt die Linie gerade in den langen Abschnitten. Wird da am Teil gearbeitet?', 'Hier steigt die Linie in den langen Abschnitten. Wird da gearbeitet?'),
  null: ex('In diesem Bild ist das Teil vor dem ersten Arbeitsgang nichts wert. Überlege, was der Betrieb schon eingekauft hat.', 'Hier ist das Teil anfangs nichts wert. Und das Material?'),
}

export function sketchStep(rng: Rng, p: Product, chain: ValueChain, focus?: string): GuidedStep {
  const variants = rng.shuffle(['faellt', 'immer', 'vertauscht', 'null'] as const)
  const wrong = variants.map((v): KonWrong => ({ content: SKETCH_SEEN[v], mis: SKETCH_MIS[v], why: SKETCH_WHY[v], figure: chainSketchId(chain, v, scaleOf(chain)) }))
  return {
    id: 'skizze',
    title: 'Skizze wählen',
    question: `Welche Linie zeigt, wie sich der Wert über der Zeit ändert? Nach rechts läuft die Zeit, nach oben steht der Wert.`,
    choices: konChoices(rng, { content: 'Treppe mit waagerechten Stücken, die über null beginnt', figure: chainSketchId(chain, undefined, scaleOf(chain)) }, wrong, focus),
    hint: 'Geh die Stationen einzeln durch: Ändert sich dabei etwas am Teil?',
    explanation: ex(`Der Wert wächst nur beim Bearbeiten (${chain.stations.filter((s) => s.kind === 'arbeit').map((s) => s.name).join(', ')}). Beim Liegen und beim Transport bleibt die Linie waagerecht. Sie beginnt nicht bei null, weil das Material (${p.material}) schon Geld gekostet hat.`, 'Beim Bearbeiten steigt die Linie, sonst bleibt sie waagerecht. Sie beginnt beim Wert des Materials.'),
    cards: CARDS,
  }
}

const skizze: KonGenerator = {
  kind: 'treppe-skizze',
  part: 'wert',
  weights: { 1: 2, 2: 1.5 },
  errors: ['kon-mis-pr-liegen-faellt', 'kon-mis-pr-liegen-waechst', 'kon-mis-pr-start-null'],
  generate(level, rng, ref, focus) {
    const p = product(rng)
    const chain = randomChain(rng, p, level === 1 ? 2 + rng.int(0, 1) : 3 + rng.int(0, 1), level === 1 ? 0 : 1)
    const step = sketchStep(rng, p, chain, focus)
    if (!isFocused([step], focus)) return null
    return {
      task: {
        ref,
        instruction: `Fertigung: ${p.name}`,
        situation: `Eingekauft wird: ${p.material}. Danach folgen: ${listed(chain)}.`,
        steps: [step],
        cards: CARDS,
        resultQuestion: 'So wächst der Wert:',
        resultText: `Bearbeiten: Die Linie steigt.\nLiegen und Transport: Die Linie bleibt waagerecht.\nDie ganze Länge ist die Durchlaufzeit: ${hoursTex(leadTime(chain))}.`,
        resultFigure: chainPlayId(chain),
      },
      form: `treppe-skizze:${level}:${p.id}:${chain.stations.filter((s) => s.kind === 'arbeit').map((s) => p.work.indexOf(s.name)).join('')}:${pattern(chain)}`,
      substance: `treppe-${p.id}`,
    }
  },
}

// ---------------------------------------------------------------- Rechnen

type Value = { readonly value: number; readonly mis: string; readonly why?: Explanation }
// Zahlen zur Auswahl; gleiche Anzeigen und die richtige fallen weg
function numberStep(rng: Rng, correct: number, wrong: readonly Value[], show: (x: number) => string, focus?: string) {
  const usable = wrong.filter((w) => w.value > 0 && show(w.value) !== show(correct))
  return konChoices(rng, { content: show(correct) }, usable.map((w): KonWrong => ({ content: show(w.value), mis: w.mis, ...(w.why ? { why: w.why } : {}) })), focus)
}

export function leadStep(rng: Rng, chain: ValueChain, focus?: string): GuidedStep {
  const [work, lying, transport] = [hoursOf(chain, 'arbeit'), hoursOf(chain, 'liegen'), hoursOf(chain, 'transport')]
  const lead = leadTime(chain)
  const wrong: Value[] = [
    { value: work, mis: 'kon-mis-pr-durchlauf-arbeit' },
    { value: lead - transport, mis: 'kon-mis-pr-durchlauf-teil' },
    { value: lying + transport, mis: 'kon-mis-pr-durchlauf-teil', why: ex('Du hast nur die Pausen gezählt. Auch während am Teil gearbeitet wird, läuft die Zeit weiter.', 'Auch beim Bearbeiten läuft die Zeit.') },
    { value: lying, mis: 'kon-mis-pr-durchlauf-teil', why: ex('Das ist nur die Zeit im Lager und vor den Maschinen. Es gibt noch andere Abschnitte.', 'Das ist nur das Liegen.') },
  ]
  return {
    id: 'durchlaufzeit',
    title: 'Durchlaufzeit',
    question: 'Wie lang ist die Durchlaufzeit?',
    choices: numberStep(rng, lead, wrong, hoursTex, focus),
    hint: 'Stell dir eine Stoppuhr vor, die vom ersten bis zum letzten Arbeitsgang läuft.',
    explanation: ex(`Alle Abschnitte zählen: Bearbeiten ${hoursTex(work)}, Liegen ${hoursTex(lying)}${transport > 0 ? `, Transport ${hoursTex(transport)}` : ''}.\n$${[work, lying, ...(transport > 0 ? [transport] : [])].map((x) => numberTex(x)).join(' + ')} = ${numberTex(lead)}$, also ${hoursTex(lead)}.`, `Bearbeiten, Liegen und Transport zusammen: ${hoursTex(lead)}.`),
    cards: ['kon-durchlaufzeit'],
  }
}

export function shareStep(rng: Rng, chain: ValueChain, focus?: string): GuidedStep {
  const [work, lead] = [hoursOf(chain, 'arbeit'), leadTime(chain)]
  const idle = lead - work
  const share = 100 * workShare(chain)
  const wrong: Value[] = [
    { value: (100 * work) / idle, mis: 'kon-mis-pr-anteil' },
    { value: 100 - share, mis: 'kon-mis-pr-anteil', why: ex('Das ist der Anteil, in dem das Teil liegt oder bewegt wird. Gefragt ist der andere.', 'Das ist der Anteil der Pausen.') },
    { value: (100 * idle) / work > 100 ? share / 2 : share * 2, mis: 'kon-mis-pr-anteil', why: ex('Prüfe deine Division: Bearbeitungszeit durch Durchlaufzeit, dann mal 100.', 'Teile die Bearbeitungszeit durch die Durchlaufzeit.') },
  ]
  return {
    id: 'anteil',
    title: 'Anteil der Bearbeitung',
    question: 'Wie viel Prozent der Durchlaufzeit wird am Teil gearbeitet?',
    choices: numberStep(rng, share, wrong, percentTex, focus),
    hint: 'Teile die Bearbeitungszeit durch die ganze Durchlaufzeit.',
    explanation: ex(`Gearbeitet wird ${hoursTex(work)} von ${hoursTex(lead)}.\n$\\frac{${numberTex(work)}}{${numberTex(lead)}} \\cdot 100\\,\\% \\approx ${numberTex(share, 0)}\\,\\%$\nIn der übrigen Zeit wächst der Wert nicht.`, `$\\frac{${numberTex(work)}}{${numberTex(lead)}} \\approx ${numberTex(share, 0)}\\,\\%$`),
    cards: ['kon-durchlaufzeit'],
  }
}

export function cutStep(rng: Rng, chain: ValueChain, focus?: string): GuidedStep {
  const lead = leadTime(chain)
  const [work, lying] = [hoursOf(chain, 'arbeit'), hoursOf(chain, 'liegen')]
  const next = lead - lying / 2
  const wrong: Value[] = [
    { value: lead / 2, mis: 'kon-mis-pr-hebel', why: ex('Du hast alles halbiert. Kürzer wird aber nur das Liegen, Bearbeiten und Transport dauern so lange wie vorher.', 'Halbiert wird nur das Liegen, nicht alles.') },
    { value: lead - work / 2, mis: 'kon-mis-pr-schneller', why: ex('Hier ist das Bearbeiten halbiert. In der Aufgabe werden andere Zeiten kürzer.', 'Hier ist das Bearbeiten halbiert, nicht das Liegen.') },
    { value: lead - lying, mis: 'kon-mis-pr-hebel', why: ex('Du hast das Liegen ganz gestrichen. Die Hälfte davon bleibt aber.', 'Die Hälfte des Liegens bleibt.') },
  ]
  return {
    id: 'kuerzen',
    title: 'Liegen kürzen',
    question: 'Die Planung halbiert alle Liegezeiten. Wie lang ist die Durchlaufzeit dann?',
    choices: numberStep(rng, next, wrong, hoursTex, focus),
    hint: 'Welche Zeiten bleiben gleich, welche werden kürzer?',
    explanation: ex(`Das Liegen sinkt von ${hoursTex(lying)} auf ${hoursTex(lying / 2)}. Bearbeiten und Transport bleiben.\n$${numberTex(lead)} - ${numberTex(lying / 2)} = ${numberTex(next)}$, also ${hoursTex(next)}.`, `Gespart wird die Hälfte des Liegens: ${hoursTex(lying / 2)}.`),
    cards: ['kon-durchlaufzeit'],
  }
}

function valueStep(rng: Rng, chain: ValueChain, focus?: string): GuidedStep {
  return {
    id: 'endwert',
    title: 'Und der Wert?',
    question: 'Die Liegezeiten werden kürzer. Was geschieht mit dem Wert des fertigen Teils?',
    choices: konChoices(
      rng,
      { content: 'Er bleibt gleich, nur früher erreicht' },
      [
        { content: 'Er sinkt, weil die Linie kürzer wird', mis: 'kon-mis-pr-endwert' },
        { content: 'Er steigt, weil weniger Wert verloren geht', mis: 'kon-mis-pr-liegen-faellt' },
        { content: 'Er halbiert sich wie die Liegezeit', mis: 'kon-mis-pr-endwert', why: ex('Beim Liegen kam nie Wert dazu. Was fehlt also am Ende, wenn man kürzer wartet?', 'Beim Liegen kam nie Wert dazu.') },
      ],
      focus,
    ),
    hint: 'Welche Abschnitte haben den Wert erhöht? Fallen sie weg?',
    explanation: ex(`Der Wert wächst nur beim Bearbeiten, und daran ändert sich nichts. Die Treppe rückt zusammen, ihr Ende bleibt gleich hoch.`, 'Die Treppe wird kürzer, aber nicht niedriger.'),
    cards: CARDS,
    figure: chainId(chain),
  }
}

const rechnen: KonGenerator = {
  kind: 'treppe-rechnen',
  part: 'wert',
  weights: { 2: 2, 3: 1.5 },
  errors: ['kon-mis-pr-durchlauf-arbeit', 'kon-mis-pr-durchlauf-teil', 'kon-mis-pr-anteil', 'kon-mis-pr-hebel', 'kon-mis-pr-schneller', 'kon-mis-pr-endwert', 'kon-mis-pr-liegen-faellt'],
  generate(level, rng, ref, focus) {
    const p = product(rng)
    const chain = randomChain(rng, p, rng.int(3, 4), rng.int(1, 2))
    const steps = level === 2 ? [leadStep(rng, chain, focus), rng.chance(0.5) ? shareStep(rng, chain, focus) : cutStep(rng, chain, focus)] : [leadStep(rng, chain, focus), shareStep(rng, chain, focus), cutStep(rng, chain, focus), valueStep(rng, chain, focus)]
    if (steps.some((s) => s.choices.length < 4) || !isFocused(steps, focus)) return null
    const lead = leadTime(chain)
    return {
      task: {
        ref,
        instruction: `Fertigung: ${p.name}`,
        situation: `So läuft ein Teil durch die Fertigung: ${listed(chain)}.`,
        steps,
        cards: CARDS,
        resultQuestion: 'Die Durchlaufzeit:',
        resultText: `Durchlaufzeit: ${hoursTex(lead)}\nDavon Bearbeiten: ${hoursTex(hoursOf(chain, 'arbeit'))}, rund ${percentTex(100 * workShare(chain))}\nMit halbem Liegen: ${hoursTex(lead - hoursOf(chain, 'liegen') / 2)}`,
        resultFigure: chainPlayId(chain),
      },
      form: `treppe-rechnen:${level}:${p.id}:${pattern(chain)}:${steps.at(-1)!.id}`,
      substance: `rechnen-${p.id}`,
    }
  },
}

// ---------------------------------------------------------------- Maßnahmen vergleichen

export type Measure = { readonly id: string; readonly text: string; readonly saves: number; readonly kind: 'arbeit' | 'pause' }
// Maßnahmen mit den gesparten Stunden, aus der Kette gerechnet
export function measuresFor(c: ValueChain): Measure[] {
  const longest = (kind: 'arbeit' | 'liegen') => [...c.stations].filter((s) => s.kind === kind).sort((a, b) => b.hours - a.hours)[0]
  const lying = c.stations.filter((s) => s.kind === 'liegen')
  const work = longest('arbeit')
  const transport = hoursOf(c, 'transport')
  return [
    { id: 'liegen-halb', text: 'Alle Liegezeiten halbieren', saves: hoursOf(c, 'liegen') / 2, kind: 'pause' },
    { id: 'laengstes', text: 'Die längste Liegezeit ganz streichen', saves: longest('liegen').hours, kind: 'pause' },
    { id: 'kuerzestes', text: 'Die kürzeste Liegezeit halbieren', saves: Math.min(...lying.map((s) => s.hours)) / 2, kind: 'pause' },
    { id: 'arbeit-halb', text: 'Alle Arbeitsgänge doppelt so schnell machen', saves: hoursOf(c, 'arbeit') / 2, kind: 'arbeit' },
    { id: 'arbeit-lang', text: `„${work.name}“ dreimal so schnell machen`, saves: (2 * work.hours) / 3, kind: 'arbeit' },
    { id: 'arbeit-viertel', text: 'Mit besseren Werkzeugen ein Viertel der Bearbeitungszeit sparen', saves: hoursOf(c, 'arbeit') / 4, kind: 'arbeit' },
    ...(transport > 0 ? [{ id: 'transport', text: 'Den Transport ganz streichen', saves: transport, kind: 'pause' as const }] : []),
  ]
}

const hebel: KonGenerator = {
  kind: 'treppe-hebel',
  part: 'wert',
  weights: { 2: 1.5, 3: 2 },
  errors: ['kon-mis-pr-schneller', 'kon-mis-pr-hebel', 'kon-mis-pr-endwert', 'kon-mis-pr-liegen-faellt', 'kon-mis-pr-durchlauf-teil'],
  generate(level, rng, ref, focus) {
    const p = product(rng)
    const chain = randomChain(rng, p, rng.int(3, 4), rng.int(1, 2))
    const all = measuresFor(chain)
    const shown = rng.shuffle(all).slice(0, 4)
    const ranked = [...shown].sort((a, b) => b.saves - a.saves)
    const [best, second] = ranked
    // klar bester Hebel, und mindestens eine Maßnahme an der Maschine steht zum Vergleich da
    if (best.saves - second.saves < 1.5 || !shown.some((m) => m.kind === 'arbeit') || shown.every((m) => m === best || m.kind === 'arbeit')) return null
    const saved = (m: Measure) => `$${numberTex(m.saves, 1)}\\,\\text{h}$`
    const first: GuidedStep = {
      id: 'hebel',
      title: 'Größter Hebel',
      question: 'Welche Maßnahme verkürzt die Durchlaufzeit am meisten?',
      choices: konChoices(
        rng,
        { content: best.text },
        ranked.slice(1).map((m): KonWrong => ({
          content: m.text,
          mis: m.kind === 'arbeit' ? 'kon-mis-pr-schneller' : 'kon-mis-pr-hebel',
          why: ex(`Das spart ${saved(m)}. Rechne die anderen Maßnahmen genauso aus und vergleiche.`, `Das spart nur ${saved(m)}.`),
        })),
        focus,
      ),
      hint: 'Rechne für jede Maßnahme aus, wie viele Stunden sie spart.',
      explanation: ex(`Gesparte Stunden:\n${ranked.map((m) => `${m.text}: ${saved(m)}`).join('\n')}`, `${best.text} spart ${saved(best)}, mehr als jede andere Maßnahme.`),
      cards: ['kon-durchlaufzeit'],
    }
    const lead = leadTime(chain)
    const after: GuidedStep = {
      id: 'nachher',
      title: 'Neue Durchlaufzeit',
      question: 'Wie lang ist die Durchlaufzeit danach?',
      choices: numberStep(
        rng,
        lead - best.saves,
        [
          { value: best.saves, mis: 'kon-mis-pr-hebel', why: ex('Das ist die gesparte Zeit. Gefragt ist, was übrig bleibt.', 'Das ist die gesparte Zeit.') },
          { value: lead - second.saves, mis: 'kon-mis-pr-hebel', why: ex('Hier ist eine andere Maßnahme abgezogen. Nimm die aus dem ersten Schritt.', 'Hier ist eine andere Maßnahme abgezogen.') },
          { value: lead - best.saves - hoursOf(chain, 'transport'), mis: 'kon-mis-pr-durchlauf-teil' },
          { value: hoursOf(chain, 'arbeit') + best.saves, mis: 'kon-mis-pr-durchlauf-teil', why: ex('Zähle zuerst alle Abschnitte zusammen und zieh dann die gesparte Zeit ab.', 'Erst alles zusammenzählen, dann abziehen.') },
        ],
        (x) => `$${numberTex(x, 1)}\\,\\text{h}$`,
        focus,
      ),
      hint: 'Durchlaufzeit vorher minus gesparte Zeit.',
      explanation: ex(`Vorher waren es ${hoursTex(lead)}.\n$${numberTex(lead)} - ${numberTex(best.saves, 1)} = ${numberTex(lead - best.saves, 1)}$, also $${numberTex(lead - best.saves, 1)}\\,\\text{h}$.`, `$${numberTex(lead)} - ${numberTex(best.saves, 1)} = ${numberTex(lead - best.saves, 1)}$`),
      cards: ['kon-durchlaufzeit'],
    }
    const steps = level === 2 ? [first] : [first, after, ...(best.kind === 'pause' ? [valueStep(rng, chain, focus)] : [])]
    if (steps.some((s) => s.choices.length < 4) || !isFocused(steps, focus)) return null
    return {
      task: {
        ref,
        instruction: `Fertigung: ${p.name}`,
        situation: `So läuft ein Teil durch die Fertigung: ${listed(chain)}.`,
        steps,
        cards: ['kon-durchlaufzeit'],
        resultQuestion: 'Der größte Hebel:',
        resultText: `${best.text}: spart ${saved(best)}\nDurchlaufzeit vorher ${hoursTex(lead)}, danach $${numberTex(lead - best.saves, 1)}\\,\\text{h}$`,
        resultFigure: chainPlayId(chain),
      },
      form: `treppe-hebel:${level}:${p.id}:${pattern(chain)}:${shown.map((m) => m.id).sort().join('-')}`,
      substance: `hebel-${best.id}`,
    }
  },
}

// ---------------------------------------------------------------- Vorher und nachher

const nachher: KonGenerator = {
  kind: 'treppe-nachher',
  part: 'wert',
  weights: { 2: 1, 3: 1 },
  errors: ['kon-mis-pr-endwert', 'kon-mis-pr-schneller', 'kon-mis-pr-liegen-waechst', 'kon-mis-pr-liegen-faellt'],
  generate(level, rng, ref, focus) {
    const p = product(rng)
    const chain = randomChain(rng, p, 3, level === 2 ? 0 : 1)
    const share = rng.pick([0.25, 0.5])
    const next = scaled(chain, { arbeit: 1, liegen: share, transport: 1 })
    const m = scaleOf(chain)
    const lower: ValueChain = { ...next, stations: next.stations.map((s) => ({ ...s, gain: Math.round(s.gain * 0.6) })) }
    const faster = scaled(chain, { arbeit: 0.25, liegen: 1, transport: 1 })
    const step: GuidedStep = {
      id: 'treppe-nachher',
      title: 'Vorher und nachher',
      question: `Das Bild zeigt die Fertigung heute. Künftig liegen die Teile nur noch ${share === 0.5 ? 'halb' : 'ein Viertel'} so lange. Welche Linie passt?`,
      choices: konChoices(
        rng,
        { content: 'Gleich hohe Stufen, kürzere waagerechte Stücke', figure: chainSketchId(next, undefined, m) },
        rng.shuffle([
          { content: 'Kürzere waagerechte Stücke, das Ende liegt tiefer', mis: 'kon-mis-pr-endwert', figure: chainSketchId(lower, undefined, m) },
          { content: 'Steilere Anstiege, waagerechte Stücke so lang wie vorher', mis: 'kon-mis-pr-schneller', why: ex('Hier sind die Anstiege steiler, die Pausen aber so lang wie vorher. Das wäre schnelleres Bearbeiten.', 'Das wäre schnelleres Bearbeiten.'), figure: chainSketchId(faster, undefined, m) },
          { content: 'Eine gerade Linie ohne waagerechte Stücke', mis: 'kon-mis-pr-liegen-waechst', why: ex('Die Teile liegen weiterhin, nur kürzer. In diesem Bild gibt es gar keine Pause mehr.', 'Es wird weiterhin gelegen, nur kürzer.'), figure: chainSketchId(next, 'immer', m) },
          { content: 'Kürzere Pausen, in denen die Linie fällt', mis: 'kon-mis-pr-liegen-faellt', figure: chainSketchId(next, 'faellt', m) },
        ]),
        focus,
      ),
      hint: 'Was ändert sich an den Arbeitsgängen, was an den Pausen?',
      explanation: ex(`Die Arbeitsgänge bleiben gleich, also bleiben auch Höhe und Länge der Anstiege. Nur die waagerechten Stücke werden kürzer. Die Durchlaufzeit sinkt von ${hoursTex(leadTime(chain))} auf ${hoursTex(leadTime(next))}, der Wert am Ende ist derselbe.`, 'Nur die waagerechten Stücke werden kürzer, das Ende bleibt gleich hoch.'),
      cards: CARDS,
      figure: chainId(chain),
    }
    if (!isFocused([step], focus)) return null
    const steps = level === 2 ? [step] : [step, whyStep(rng, focus)]
    return {
      task: {
        ref,
        instruction: `Fertigung: ${p.name}`,
        steps,
        cards: CARDS,
        resultQuestion: 'Kürzer liegen:',
        resultText: `Durchlaufzeit vorher ${hoursTex(leadTime(chain))}, nachher ${hoursTex(leadTime(next))}\nWert am Ende: unverändert`,
        resultFigure: chainPlayId(chain),
      },
      form: `treppe-nachher:${level}:${p.id}:${chain.stations.filter((s) => s.kind === 'arbeit').map((s) => p.work.indexOf(s.name)).join('')}:${pattern(chain)}:${share}`,
      substance: `treppe-${p.id}`,
    }
  },
}

function whyStep(rng: Rng, focus?: string): GuidedStep {
  return {
    id: 'warum-liegen',
    title: 'Warum gerade das Liegen?',
    question: 'Warum setzt die Planung zuerst beim Liegen an und nicht an der Maschine?',
    choices: konChoices(
      rng,
      { content: 'Liegen dauert am längsten und bringt keinen Wert' },
      [
        { content: 'Teile verlieren im Lager jeden Tag an Wert', mis: 'kon-mis-pr-liegen-faellt' },
        { content: 'Maschinen arbeiten schon so schnell, wie es überhaupt geht', mis: 'kon-mis-pr-schneller', why: ex('Oft ginge es an der Maschine noch schneller. Rechne einmal, wie viel das von der ganzen Zeit ausmacht.', 'Schneller ginge oft. Aber wie viel bringt das?') },
        { content: 'Kürzeres Liegen macht das fertige Teil wertvoller', mis: 'kon-mis-pr-endwert', why: ex('Der Wert entsteht nur beim Bearbeiten. Kürzeres Liegen ändert am Teil nichts.', 'Kürzeres Liegen ändert am Teil nichts.') },
      ],
      focus,
    ),
    hint: 'Vergleiche die Längen der Abschnitte im Bild.',
    explanation: ex('Ein Teil liegt meist viel länger, als es bearbeitet wird. Dabei entsteht kein Wert, man kann diese Zeit also kürzen, ohne dass am Produkt etwas fehlt.', 'Viel Zeit, kein Wert: Hier lässt sich am meisten sparen.'),
    cards: ['kon-durchlaufzeit'],
  }
}

export const WERT_GENERATORS: readonly KonGenerator[] = [beschriften, tippen, skizze, rechnen, hebel, nachher]
