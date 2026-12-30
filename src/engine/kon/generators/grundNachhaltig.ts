import type { GuidedStep, MatchRow } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import { wasteId } from '../grundFigures.ts'
import { PRINCIPLES, PRINCIPLE_CASES, type PrincipleCase, type PrincipleId, VARIANTS, WASTE_LEVELS, WASTE_PRODUCTS, type WasteId, principle, wasteLevel, wasteMixup, wasteOrderTrap, wasteRank } from '../sustain.ts'
import { showsFocus } from './kostenShared.ts'
import { type KonGenerator, type KonWrong, ex, konChoices, rowTrap, subset } from './shared.ts'

// Nachhaltig gestalten (M15 Schritt 7), alles aus sustain.ts:
// - abfall-ordnen: Maßnahmen für ein Produkt nach der Rangfolge am Lebensende
// - abfall-zuordnen: Maßnahme und Stufe
// - prinzip-zuordnen: Maßnahme und Prinzip
// - varianten: zwei Ausführungen vergleichen, mit Grund, Klausurniveau dazu das Prinzip

const listed = (texts: readonly string[]) => texts.map((t, i) => `${i + 1}. ${t}`).join('\n')

const ordnen: KonGenerator = {
  kind: 'abfall-ordnen',
  part: 'nachhaltig',
  weights: { 1: 1.3, 2: 1.4, 3: 1.2 },
  errors: ['kon-mis-gs-verbrennen', 'kon-mis-gs-wieder-recyceln', 'kon-mis-gs-vermeiden', 'kon-mis-gs-rangfolge', 'kon-mis-gs-recyceln'],
  generate(level, rng, ref, focus) {
    const product = rng.pick(WASTE_PRODUCTS)
    const levels = subset(rng, WASTE_LEVELS, level === 1 ? 4 : rng.pick([4, 5, 5]))
    const ids = levels.map((l) => l.id as string)
    let start = rng.shuffle(ids)
    if (start.join() === ids.join()) start = [...start].reverse()
    const step: GuidedStep = {
      id: 'abfall-ordnen',
      title: 'Rangfolge',
      question: `${product.name}: Ordne die Möglichkeiten. Was für die Umwelt am besten ist, kommt zuerst.`,
      choices: [],
      order: {
        items: levels.map((l) => ({ id: l.id, content: product.acts[l.id] })),
        start,
        first: 'am besten',
        last: 'am schlechtesten',
        traps: levels.flatMap((worse, i) => levels.slice(0, i).reverse().map((better) => {
          const t = wasteOrderTrap(worse.id, better.id)
          return { kind: 'swap' as const, before: worse.id, after: better.id, errorRuleId: t.mis, whyWrong: t.why }
        })),
      },
      hint: 'Was bleibt jeweils erhalten: das ganze Teil, der Werkstoff, nur Wärme oder gar nichts?',
      explanation: ex(levels.map((l, i) => `${i + 1}. ${l.name}: ${product.acts[l.id]}. ${l.means}.`).join('\n'), listed(levels.map((l) => l.name))),
      cards: ['kon-gs-rangfolge'],
    }
    const steps = [step]
    let asked: Pair | null = null
    if (level === 3) {
      const pair = rng.pick(RANK_PAIRS.filter((w) => ids.includes(w.better) && ids.includes(w.worse)))
      asked = pair
      steps.push({
        id: 'abfall-grund',
        title: 'Begründung',
        question: `Warum steht „${product.acts[pair.better]}“ vor „${product.acts[pair.worse]}“?`,
        choices: konChoices(rng, { content: pair.reason }, pair.wrong, focus),
        hint: 'Vergleiche, was man danach noch hat und wie viel Energie es gekostet hat.',
        explanation: ex(`${pair.reason}. Darum steht „${wasteLevel(pair.better).name}“ in der Rangfolge weiter oben.`, `${pair.reason}.`),
        cards: ['kon-gs-rangfolge'],
      })
    }
    if (!showsFocus(steps, focus)) return null
    return {
      task: { ref, instruction: 'Rangfolge am Ende der Lebensdauer', steps, cards: ['kon-gs-rangfolge'], resultQuestion: 'Vom Besten zum Schlechtesten:', resultText: levels.map((l, i) => `${i + 1}. ${l.name}: ${product.acts[l.id]}`).join('\n'), resultFigure: wasteId(product, levels.map((l) => WASTE_LEVELS.indexOf(l))) },
      form: `abfall-ordnen:${level}:${product.id}:${ids.join('-')}${asked ? `:${asked.better}` : ''}`,
      substance: `abfall-${product.id}`,
    }
  },
}
// Warum steht eine Stufe vor der anderen? Je Paar ein Grund und drei falsche
type Pair = { readonly better: WasteId; readonly worse: WasteId; readonly reason: string; readonly wrong: readonly KonWrong[] }
const RANK_PAIRS: readonly Pair[] = [
  {
    better: 'vermeiden',
    worse: 'recyceln',
    reason: 'Dann muss niemand etwas sammeln und aufbereiten',
    wrong: [
      { content: 'Beim Recyceln geht der Werkstoff vollständig verloren', mis: 'kon-mis-gs-rangfolge', why: ex('Verloren geht er nicht, er wird ja neu genutzt. Was kostet das Recyceln trotzdem?', 'Verloren geht er nicht. Was kostet das Recyceln?') },
      { content: 'Beides ist gleich gut, die Reihenfolge ist Zufall', mis: 'kon-mis-gs-recyceln', why: ex('Zähl auf, was beim Recyceln alles zu tun ist: abholen, sortieren, reinigen, neu verarbeiten.', 'Zähl auf, was beim Recyceln alles zu tun ist.') },
      { content: 'Vermeiden ist in jedem Fall billiger für den Hersteller', mis: 'kon-mis-gs-rangfolge', why: ex('Um das Geld des Herstellers geht es in dieser Rangfolge nicht. Worum geht es?', 'Um das Geld des Herstellers geht es hier nicht.') },
    ],
  },
  {
    better: 'wieder',
    worse: 'recyceln',
    reason: 'Es bleibt, wie es ist, das Aufbereiten entfällt',
    wrong: [
      { content: 'Beides ist dasselbe, nur mit einem anderen Namen', mis: 'kon-mis-gs-wieder-recyceln' },
      { content: 'Recycelter Werkstoff ist immer unbrauchbar', mis: 'kon-mis-gs-rangfolge', why: ex('Aus altem Aluminium wird jeden Tag neues. Schau lieber auf den Aufwand.', 'Aus altem Aluminium wird jeden Tag neues.') },
      { content: 'Ein gebrauchtes Teil ist besser als ein neues Teil', mis: 'kon-mis-gs-wieder-recyceln', why: ex('Besser wird es durch den Gebrauch nicht. Was spart man, wenn man es behält?', 'Besser wird es durch den Gebrauch nicht.') },
    ],
  },
  {
    better: 'recyceln',
    worse: 'verbrennen',
    reason: 'Der Werkstoff lässt sich noch einmal nutzen',
    wrong: [
      { content: 'Beim Recyceln braucht man überhaupt keine Energie', mis: 'kon-mis-gs-recyceln', why: ex('Sammeln und Aufbereiten brauchen Energie. Was hat man am Ende trotzdem in der Hand?', 'Sammeln und Aufbereiten brauchen Energie.') },
      { content: 'Beim Verbrennen entsteht keine nutzbare Wärme', mis: 'kon-mis-gs-verbrennen', why: ex('Wärme gewinnt man schon, sogar für ganze Stadtviertel. Was ist danach vom Werkstoff übrig?', 'Wärme gewinnt man schon. Was ist vom Werkstoff übrig?') },
      { content: 'Verbrennen ist überall streng verboten', mis: 'kon-mis-gs-verbrennen', why: ex('Verboten ist es nicht, es gibt dafür eigene Kraftwerke. Was ist danach vom Werkstoff übrig?', 'Verboten ist es nicht.') },
    ],
  },
  {
    better: 'verbrennen',
    worse: 'deponieren',
    reason: 'So gewinnt man wenigstens noch ein wenig Wärme daraus',
    wrong: [
      { content: 'Beim Verbrennen bleibt der Werkstoff vollständig erhalten', mis: 'kon-mis-gs-verbrennen' },
      { content: 'Auf der Halde wird aus altem Abfall mit der Zeit neuer Rohstoff', mis: 'kon-mis-gs-rangfolge', why: ex('Abfall liegt dort sehr lange einfach nur da. Was hat man von beiden Wegen?', 'Abfall liegt dort sehr lange einfach nur da.') },
      { content: 'Verbrennen ist die beste Lösung für jeden Abfall', mis: 'kon-mis-gs-verbrennen', why: ex('Dann stünde es ganz oben. Hier geht es nur um den Vergleich mit der Halde.', 'Dann stünde es ganz oben.') },
    ],
  },
]

const zuordnen: KonGenerator = {
  kind: 'abfall-zuordnen',
  part: 'nachhaltig',
  weights: { 1: 1.2, 2: 1 },
  errors: ['kon-mis-gs-verbrennen', 'kon-mis-gs-wieder-recyceln', 'kon-mis-gs-vermeiden', 'kon-mis-gs-rangfolge'],
  generate(level, rng, ref, focus) {
    const count = level === 1 ? 4 : 5
    const products = rng.shuffle(WASTE_PRODUCTS).slice(0, count)
    const targets = level === 1 ? subset(rng, WASTE_LEVELS, 4) : WASTE_LEVELS
    // eine Stufe doppelt, eine leer
    const [, twice, ...once] = rng.shuffle(targets)
    const list = rng.shuffle([twice, twice, ...once]).map((l, i) => ({ id: products[i].id, level: l.id, text: `${products[i].name}: ${products[i].acts[l.id]}` }))
    const rows: MatchRow[] = list.map((x) => ({
      id: x.id,
      content: x.text,
      answer: x.level,
      traps: targets.filter((t) => t.id !== x.level).map((t) => {
        const m = wasteMixup(x.level, t.id)
        return rowTrap(t.id, m.mis, m.why)
      }),
    }))
    const step: GuidedStep = {
      id: 'abfall-zuordnen',
      title: 'Stufen der Rangfolge',
      question: 'Zu welcher Stufe gehört jede Maßnahme? Eine Stufe bleibt übrig.',
      choices: [],
      match: { rows, targets: targets.map((t) => ({ id: t.id, content: t.name })) },
      hint: 'Entsteht hier überhaupt Abfall? Wenn ja: Bleibt das Teil ganz, bleibt der Werkstoff, oder bleibt nur Wärme?',
      explanation: ex(list.map((x) => `${x.text}. ${wasteLevel(x.level).name}: ${wasteLevel(x.level).means}.`).join('\n'), list.map((x) => `${x.text}: ${wasteLevel(x.level).name}.`).join('\n')),
      cards: ['kon-gs-rangfolge'],
    }
    if (!showsFocus([step], focus)) return null
    return {
      task: { ref, instruction: 'Was geschieht am Ende?', steps: [step], cards: step.cards, resultQuestion: 'Die Stufen:', resultText: [...list].sort((a, b) => wasteRank(a.level) - wasteRank(b.level)).map((x) => `${wasteLevel(x.level).name}: ${x.text}`).join('\n'), resultFigure: wasteId() },
      form: `abfall-zuordnen:${level}:${list.map((x) => `${x.id}${wasteRank(x.level)}`).sort().join('-')}`,
      substance: `abfall-${list[0].id}`,
    }
  },
}

const near = (a: PrincipleId, b: PrincipleId) => (a === 'lange' && b === 'reparatur') || (a === 'reparatur' && b === 'lange')
function pickPrinciples(rng: Rng, count: number, start: readonly PrincipleId[] = [], without?: PrincipleId): PrincipleId[] {
  const chosen = [...start]
  for (const p of rng.shuffle(PRINCIPLES)) if (chosen.length < count && p.id !== without && !chosen.includes(p.id) && !chosen.some((x) => near(x, p.id))) chosen.push(p.id)
  return chosen
}
export const principleRow = (x: PrincipleCase, targets: readonly PrincipleId[]): MatchRow => ({ id: x.id, content: x.text, answer: x.for, traps: targets.filter((t) => t !== x.for).map((t) => rowTrap(t, 'kon-mis-gs-prinzip', principle(t).test)) })
const prinzip: KonGenerator = {
  kind: 'prinzip-zuordnen',
  part: 'nachhaltig',
  weights: { 1: 1.3, 2: 1.1 },
  errors: ['kon-mis-gs-prinzip'],
  generate(level, rng, ref, focus) {
    const targets = pickPrinciples(rng, level === 1 ? 4 : 5)
    const cases = (id: PrincipleId) => PRINCIPLE_CASES.filter((x) => x.for === id)
    const [empty, twice, ...once] = rng.shuffle(targets)
    const list = rng.shuffle([...rng.shuffle(cases(twice)).slice(0, 2), ...once.map((id) => rng.pick(cases(id)))])
    const step: GuidedStep = {
      id: 'prinzip-zuordnen',
      title: 'Prinzipien',
      question: 'Welches Prinzip steckt hinter jeder Maßnahme? Eins bleibt übrig.',
      choices: [],
      match: { rows: list.map((x) => principleRow(x, targets)), targets: PRINCIPLES.filter((p) => targets.includes(p.id)).map((p) => ({ id: p.id, content: p.name })) },
      hint: 'Was erreicht die Maßnahme: Hält etwas länger, wird etwas gespart, ersetzt oder zurückgewonnen?',
      explanation: ex(list.map((x) => `${x.text}: ${principle(x.for).name}.`).join('\n'), list.map((x) => `${x.text}: ${principle(x.for).name}.`).join('\n')),
      cards: ['kon-gs-prinzipien'],
    }
    if (!showsFocus([step], focus)) return null
    return {
      task: { ref, instruction: 'Nachhaltig gestalten', steps: [step], cards: step.cards, resultQuestion: 'Die Prinzipien:', resultText: list.map((x) => `${x.text}: ${principle(x.for).name}`).join('\n') },
      form: `prinzip-zuordnen:${level}:${list.map((x) => x.id).sort().join('-')}:${empty}`,
      substance: `prinzip-${list[0].id}`,
    }
  },
}

const varianten: KonGenerator = {
  kind: 'varianten',
  part: 'nachhaltig',
  weights: { 2: 1.1, 3: 1.4 },
  errors: ['kon-mis-gs-neu', 'kon-mis-gs-leicht', 'kon-mis-gs-spaene', 'kon-mis-gs-feiner', 'kon-mis-gs-recyceln', 'kon-mis-gs-mischen', 'kon-mis-gs-verbrennen', 'kon-mis-gs-nur-herstellung', 'kon-mis-gs-gift', 'kon-mis-gs-prinzip'],
  generate(level, rng, ref, focus) {
    const v = rng.pick(VARIANTS)
    const [good, bad] = rng.shuffle(['A', 'B'])
    const texts = { [good]: v.good, [bad]: v.bad }
    const answer = (letter: string, reason: string) => `Variante ${letter}, denn ${reason}`
    const compare: GuidedStep = {
      id: 'varianten',
      title: 'Vergleichen',
      question: 'Welche Variante ist nachhaltiger, und warum?',
      choices: konChoices(
        rng,
        { content: answer(good, v.reason) },
        [
          { content: answer(bad, v.badReason[0]), mis: v.badReason[1], why: v.badReason[2] },
          { content: answer(good, v.goodWrong[0]), mis: v.goodWrong[1], why: v.goodWrong[2] },
          { content: answer(bad, v.badReason2[0]), mis: v.badReason2[1], why: v.badReason2[2] },
        ],
        focus,
      ),
      hint: 'Denk an das ganze Leben des Produkts: Rohstoff, Herstellung, Gebrauch und Ende.',
      explanation: ex(`Variante ${good}: ${v.good}. Der Grund: ${v.reason}.`, `Variante ${good}, denn ${v.reason}.`),
      cards: ['kon-gs-reparatur', 'kon-gs-prinzipien'],
    }
    const steps = [compare]
    let rest: PrincipleId[] = []
    if (level === 3) {
      rest = pickPrinciples(rng, 4, [v.principle], v.also).slice(1)
      steps.push({
        id: 'varianten-prinzip',
        title: 'Prinzip nennen',
        question: `Welches Prinzip nachhaltiger Gestaltung verfolgt Variante ${good}?`,
        choices: konChoices(rng, { content: principle(v.principle).name }, rest.map((id): KonWrong => ({ content: principle(id).name, mis: 'kon-mis-gs-prinzip', why: principle(id).test })), focus),
        hint: 'Was erreicht die Maßnahme: Hält etwas länger, wird etwas gespart, ersetzt oder zurückgewonnen?',
        explanation: ex(`${v.good}: ${principle(v.principle).name}.`, `${principle(v.principle).name}.`),
        cards: ['kon-gs-prinzipien'],
      })
    }
    if (!showsFocus(steps, focus)) return null
    return {
      task: { ref, instruction: v.product, situation: `Variante A: ${texts.A}.\nVariante B: ${texts.B}.`, steps, cards: ['kon-gs-reparatur', 'kon-gs-prinzipien'], resultQuestion: 'Nachhaltiger ist:', resultText: `Variante ${good}, denn ${v.reason}.${level === 3 ? `\nPrinzip: ${principle(v.principle).name}` : ''}` },
      form: `varianten:${level}:${v.id}:${good}${rest.length > 0 ? `:${[...rest].sort().join('-')}` : ''}`,
      substance: `varianten-${v.id}`,
    }
  },
}

export const NACHHALTIG_GENERATORS: readonly KonGenerator[] = [ordnen, zuordnen, prinzip, varianten]
