import type { ExamItem, ExamTask } from '../../exam/types.ts'
import type { GuidedStep } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import { rat, ratToNumber } from '../../rational.ts'
import { euroTex } from '../format.ts'
import { type Amount, amountStep } from '../generators/kostenShared.ts'
import { justiceRow, justiceTargets } from '../generators/grundGerecht.ts'
import { principleRow } from '../generators/grundNachhaltig.ts'
import { ex } from '../generators/shared.ts'
import { balanceId, wasteId } from '../grundFigures.ts'
import { CONFLICTS, GOALS, JUSTICES, JUSTICE_CASES, type JusticeId, TARGET_CASES, justice, targetCost } from '../principles.ts'
import { PRINCIPLES, PRINCIPLE_CASES, type PrincipleId, VARIANTS, WASTE_LEVELS, WASTE_PRODUCTS, type WasteId, principle, wasteLevel } from '../sustain.ts'
import { examBuilder, followItem, hasStep, openItem, ownValue, pull, rowItems, sequenceItem, stepItem, stepOf, weighted } from './shared.ts'

// Klausuraufgabe 7 „Grundsätze und Nachhaltigkeit“ (M15 Schritt 7), 8 Punkte (docs/PLAN-M15.md):
// a) Anforderungen (3): sechs nennen, oder vier Maßnahmen zuordnen und zwei Begriffe erklären
// b) Nachhaltigkeit (3): Prinzipien nennen und erkennen, Rangfolge ordnen und begründen, oder zwei Varianten vergleichen
// c) Abwägen (2): Zielkonflikt, Toleranz, Flächen oder Zielkosten
// Alle Teile stehen auf einem Blatt: Was einen anderen beantworten würde, schließen fits und die Listen in a) aus.

export const TASK7_POINTS = 8
const COURSE = 'kon-grundsaetze'
const HALF = 0.5

type Part<K extends string> = { readonly kind: K; readonly prompt: string; readonly items: readonly ExamItem[]; readonly form: string }
type FirstKind = 'nennen' | 'zuordnen'
type SecondKind = 'prinzipien' | 'rangfolge' | 'varianten'
type ThirdKind = 'konflikt' | 'abwaegen' | 'eintragen' | 'treppe' | 'flaechen' | 'zielkosten'

// Was nebeneinander stehen darf:
// - sechs Anforderungen nennen: nicht neben Zielkonflikten und Zielkosten, dort stehen Montage und Kosten als Ziele
// - Prinzipien und weitere Maßnahmen nennen: nicht neben Zielkonflikten, die solche Maßnahmen zeigen
const fits = (a: FirstKind, b: SecondKind, c: ThirdKind) => {
  const conflict = c === 'konflikt' || c === 'abwaegen'
  return !(a === 'nennen' && (conflict || c === 'zielkosten')) && !(b !== 'rangfolge' && conflict)
}

// ---------------------------------------------------------------- a) Anforderungen

const EXTRA: readonly (readonly [string, string, number])[] = [
  ['bedienung', 'bedienungsgerecht oder ergonomisch: Menschen können es gut und sicher benutzen', HALF],
  ['wartung', 'instandhaltungsgerecht: Es lässt sich leicht warten und reparieren', HALF],
  ['norm', 'normgerecht: Es hält sich an Normen und nutzt genormte Teile', HALF],
  ['transport', 'transportgerecht: Es lässt sich gut heben, verpacken und liefern', HALF],
  ['form', 'formgerecht: Es sieht gut aus', HALF],
  ['schutz', 'korrosionsgerecht oder verschleißgerecht: Rost und Abrieb schaden ihm wenig', HALF],
  ['ausdehnung', 'ausdehnungsgerecht: Es darf sich bei Wärme dehnen, ohne zu klemmen', HALF],
  ['umwelt', 'umweltgerecht: Herstellung, Gebrauch und Ende belasten die Umwelt wenig', HALF],
  ['anderes', 'ein anderes Wort dieser Art, das du in einem Satz erklären kannst', HALF],
]
function requirements(rng: Rng, kind: FirstKind, b: SecondKind, c: ThirdKind): Part<FirstKind> {
  if (kind === 'nennen') {
    // Das Beispiel darf in b) nichts verraten: „recyclinggerecht“ nur neben der Rangfolge, die selbst vom Recyceln spricht
    const given: JusticeId = b === 'rangfolge' ? 'recycling' : 'pruefung'
    return {
      kind,
      prompt: `Ein Bauteil soll vielen Anforderungen gerecht werden. Eine davon: Es soll ${justice(given).name} sein.`,
      items: [
        openItem({
          id: 'a-nennen', title: 'Anforderungen nennen', points: 3, question: 'Nenne sechs weitere Anforderungen dieser Art.',
          keys: [...JUSTICES.filter((j) => j.id !== given).map((j) => [j.id, `${j.name}: ${j.means}`, HALF] as const), ...EXTRA],
          note: 'Sechs davon genügen. Das Wort allein zählt, die Erklärung muss nicht dabeistehen. „Sicherheitsgerecht“ zählt wie „bedienungsgerecht“.',
          why: ex(JUSTICES.map((j) => `${j.name}: ${j.means}.`).join('\n'), `${JUSTICES.map((j) => j.name).join(', ')}.`),
          cards: ['kon-gs-gerecht'],
        }),
      ],
      form: 'nennen',
    }
  }
  // Was in b) oder c) gefragt ist, soll hier nicht als Beispiel stehen
  const banned = new Set<JusticeId>([...(b === 'rangfolge' ? [] : (['recycling'] as const)), ...(c === 'konflikt' || c === 'abwaegen' ? (['recycling', 'kosten', 'montage'] as const) : c === 'eintragen' || c === 'treppe' || c === 'flaechen' || c === 'zielkosten' ? (['kosten'] as const) : [])])
  const ids = rng.shuffle(JUSTICES.map((j) => j.id).filter((id) => !banned.has(id)))
  const asked = ids.slice(0, 4)
  const targets = [...asked, ...rng.shuffle(JUSTICES.map((j) => j.id).filter((id) => !asked.includes(id) && (b === 'rangfolge' || id !== 'recycling'))).slice(0, 2)]
  const cases = asked.map((id) => rng.pick(JUSTICE_CASES.filter((x) => x.for === id)))
  const step: GuidedStep = {
    id: 'anforderungen', title: 'Anforderung', question: '', choices: [], hint: '', cards: ['kon-gs-gerecht'], explanation: ex('', ''),
    match: { rows: cases.map((x) => justiceRow(x, targets)), targets: justiceTargets(targets) },
  }
  const words = rng.shuffle(targets.filter((id) => !banned.has(id))).slice(0, 2)
  return {
    kind,
    prompt: 'Hinter jeder Maßnahme steckt vor allem eine Anforderung. Es zählt der Zweck, der dabeisteht.',
    items: [
      ...rowItems(step, 'a-fall', HALF, (row, i) => ({ title: `Maßnahme ${i + 1}`, question: `${row}.` }), { explain: (id) => ex(`${justice(id as JusticeId).name}: ${justice(id as JusticeId).means}.`, `${justice(id as JusticeId).name}: ${justice(id as JusticeId).means}.`) }),
      openItem({
        id: 'a-erklaeren', title: 'Begriffe erklären', points: 1, question: `Erkläre in je einem Satz: Was heißt „${justice(words[0]).name}“, was heißt „${justice(words[1]).name}“?`,
        keys: words.map((id) => [id, `${justice(id).name}: ${justice(id).means}`, HALF] as const),
        why: ex(words.map((id) => `${justice(id).name}: ${justice(id).means}.`).join('\n'), words.map((id) => `${justice(id).name}: ${justice(id).means}.`).join('\n')),
        cards: ['kon-gs-gerecht'],
      }),
    ],
    form: `zuordnen-${cases.map((x) => x.id).sort().join('-')}`,
  }
}

// ---------------------------------------------------------------- b) Nachhaltigkeit

// je Prinzip eine Maßnahme, die für fast jedes Produkt passt
const EXAMPLE: Readonly<Record<PrincipleId, string>> = {
  lange: 'zum Beispiel vor Rost und Verschleiß schützen',
  reparatur: 'zum Beispiel schrauben statt kleben und Ersatzteile anbieten',
  material: 'zum Beispiel dünnere Wände mit Rippen oder Verfahren fast ohne Späne',
  energie: 'zum Beispiel einen sparsameren Motor oder weniger Arbeitsgänge im Ofen',
  gift: 'zum Beispiel kein Blei und keine giftigen Lacke',
  nachwachsend: 'zum Beispiel Holz oder Naturfasern',
  kreislauf: 'zum Beispiel eine einzige Sorte Kunststoff, lösbar verbunden und beschriftet',
}
const principleKeys = (without?: PrincipleId) => PRINCIPLES.filter((p) => p.id !== without).map((p) => [p.id, `${p.name}: ${EXAMPLE[p.id]}`, HALF] as const)

// Warum steht eine Stufe über der nächsten?
type WhyPair = { readonly better: WasteId; readonly worse: WasteId; readonly ask: string; readonly keys: readonly (readonly [string, string])[] }
const WHY_PAIRS: readonly WhyPair[] = [
  { better: 'wieder', worse: 'recyceln', ask: 'etwas wieder zu benutzen, als es zu recyceln', keys: [['ganz', 'Es bleibt, wie es ist, und erfüllt weiter seinen Zweck'], ['energie', 'Es muss nichts aufbereitet und neu geformt werden, das spart Energie'], ['guete', 'Beim Recyceln wird der Werkstoff oft schlechter oder ein Teil geht verloren']] },
  { better: 'recyceln', worse: 'verbrennen', ask: 'einen Werkstoff zu recyceln, als ihn zu verbrennen', keys: [['stoff', 'Der Werkstoff bleibt erhalten und ersetzt neuen Rohstoff'], ['einmal', 'Verbrennen liefert nur einmal Wärme, danach ist der Werkstoff weg'], ['neu', 'Aus altem Werkstoff etwas herzustellen braucht meist weniger Energie als aus neuem'], ['abgas', 'Beim Verbrennen entstehen Abgase, Kohlendioxid und Asche']] },
  { better: 'verbrennen', worse: 'deponieren', ask: 'Abfall zu verbrennen, als ihn auf die Deponie zu bringen', keys: [['waerme', 'Beim Verbrennen gewinnt man wenigstens noch Wärme oder Strom'], ['halde', 'Auf der Deponie wird nichts genutzt'], ['platz', 'Es bleibt viel weniger übrig, das Platz braucht'], ['boden', 'Von der Deponie können Schadstoffe in Boden und Wasser gelangen']] },
  { better: 'vermeiden', worse: 'wieder', ask: 'Abfall ganz zu vermeiden, als etwas wieder zu benutzen', keys: [['nichts', 'Es entsteht gar kein Abfall, um den sich jemand kümmern muss'], ['aufwand', 'Zurückbringen, Reinigen und Prüfen entfallen'], ['rohstoff', 'Es muss gar nichts hergestellt werden, das spart Rohstoff und Energie']] },
]

function sustain(rng: Rng, kind: SecondKind): Part<SecondKind> | null {
  if (kind === 'prinzipien') {
    const targets = rng.shuffle(PRINCIPLES.map((p) => p.id)).slice(0, 5)
    const asked = targets.slice(0, 2)
    const cases = asked.map((id) => rng.pick(PRINCIPLE_CASES.filter((x) => x.for === id)))
    if (asked.includes('lange') && targets.includes('reparatur')) return null
    if (asked.includes('reparatur') && targets.includes('lange')) return null
    const step: GuidedStep = {
      id: 'prinzip', title: 'Prinzip', question: '', choices: [], hint: '', cards: ['kon-gs-prinzipien'], explanation: ex('', ''),
      match: { rows: cases.map((x) => principleRow(x, targets)), targets: PRINCIPLES.filter((p) => targets.includes(p.id)).map((p) => ({ id: p.id, content: p.name })) },
    }
    return {
      kind,
      prompt: 'Ein Produkt soll möglichst nachhaltig gestaltet werden.',
      items: [
        openItem({
          id: 'b-nennen', title: 'Prinzipien nennen', points: 2, question: 'Nenne vier Prinzipien nachhaltiger Gestaltung.', keys: principleKeys(),
          note: 'Vier davon genügen. Ein Beispiel ohne den Namen des Prinzips zählt auch, wenn klar ist, was es bringt.',
          why: ex(PRINCIPLES.map((p) => `${p.name}: ${EXAMPLE[p.id]}.`).join('\n'), `${PRINCIPLES.map((p) => p.name).join(', ')}.`),
          cards: ['kon-gs-prinzipien'],
        }),
        // die Namen zur Wahl verrieten die Prinzipien: erst danach zeigen
        ...rowItems(step, 'b-fall', HALF, (row, i) => ({ title: `Beispiel ${i + 1}`, question: `${row}. Welches Prinzip steckt dahinter?` }), { explain: (id) => ex(`${principle(id as PrincipleId).name}: ${EXAMPLE[id as PrincipleId]}.`, `${principle(id as PrincipleId).name}.`) }).map((x): ExamItem => ({ ...x, dependsOn: ['b-nennen'], hideQuestion: true })),
      ],
      form: `prinzipien-${cases.map((x) => x.id).sort().join('-')}`,
    }
  }
  if (kind === 'rangfolge') {
    const product = rng.pick(WASTE_PRODUCTS)
    const drop = rng.pick(WASTE_LEVELS).id
    const levels = WASTE_LEVELS.filter((l) => l.id !== drop)
    const pair = rng.pick(WHY_PAIRS.filter((p) => p.better !== drop && p.worse !== drop))
    const text = levels.map((l, i) => `${i + 1}. ${l.name}: ${product.acts[l.id]}.`).join('\n')
    return {
      kind,
      prompt: `${product.name}: Vier Vorschläge liegen auf dem Tisch.`,
      items: [
        sequenceItem(rng, {
          id: 'b-ordnen', title: 'Rangfolge', points: levels.length * HALF, question: 'Ordne die Vorschläge, beginnend mit dem besten für die Umwelt.',
          items: levels.map((l) => ({ id: l.id, content: product.acts[l.id] })), why: ex(text, text), cards: ['kon-gs-rangfolge'],
        }),
        openItem({
          id: 'b-warum', title: 'Begründung', points: 1, question: `Warum ist es besser, ${pair.ask}? Nenne zwei Gründe.`,
          keys: pair.keys.map(([id, t]) => [id, t, HALF] as const),
          solution: wasteId(product, levels.map((l) => WASTE_LEVELS.indexOf(l))), note: 'Zwei davon genügen. Andere Gründe zählen auch, wenn sie genau diese beiden Wege vergleichen.',
          why: ex(`${wasteLevel(pair.better).name}: ${wasteLevel(pair.better).means}.\n${wasteLevel(pair.worse).name}: ${wasteLevel(pair.worse).means}.`, `${wasteLevel(pair.better).means}.`),
          cards: ['kon-gs-rangfolge'], dependsOn: ['b-ordnen'],
        }),
      ],
      form: `rangfolge-${product.id}-${drop}-${pair.better}`,
    }
  }
  const calc = pull(rng, COURSE, 'varianten', 3)
  if (!calc) return null
  const v = VARIANTS.find((x) => x.product === calc.task.instruction)!
  return {
    kind,
    prompt: `${v.product}, zwei Vorschläge.\n${calc.task.situation!}`,
    items: [
      stepItem(stepOf(calc, 'varianten'), { id: 'b-variante', points: 1 }),
      openItem({
        id: 'b-weitere', title: 'Weitere Maßnahmen', points: 1, question: 'Nenne zwei andere Maßnahmen, mit denen ein Produkt nachhaltiger wird. Sie sollen etwas anderes verbessern als das, worin sich A und B unterscheiden.',
        keys: principleKeys(v.principle), note: 'Zwei davon genügen, eigene Beispiele zählen genauso.',
        why: ex(PRINCIPLES.filter((p) => p.id !== v.principle).map((p) => `${p.name}: ${EXAMPLE[p.id]}.`).join('\n'), `${PRINCIPLES.filter((p) => p.id !== v.principle).map((p) => p.name).join(', ')}.`),
        cards: ['kon-gs-prinzipien'],
      }),
      // nennt vier Prinzipien zur Wahl: erst nach den eigenen Maßnahmen zeigen
      stepItem(stepOf(calc, 'varianten-prinzip'), { id: 'b-prinzip', points: 1, dependsOn: ['b-variante', 'b-weitere'], hideQuestion: true }),
    ],
    form: `varianten-${v.id}`,
  }
}

// ---------------------------------------------------------------- c) Abwägen

const OWN_LIST = 3
// Betrag zum Eintippen; null, wenn zu wenige falsche Beträge übrig bleiben
const money = (rng: Rng, id: string, title: string, question: string, value: number, wrong: readonly (readonly [number, string])[], text: string) =>
  amountStep(rng, {
    id, title, question, correct: rat(value), unit: 'euro', hint: '', explanation: ex(text, text), cards: ['kon-gs-zielkosten'],
    wrongs: wrong.filter(([x]) => x > 0).map(([x, why]): Amount => ({ rule: 'kon-mis-gs-preis', value: rat(x), why: ex(why, why) })),
  })

function targetPart(rng: Rng, key: string): Part<ThirdKind> | null {
  const x = rng.pick(TARGET_CASES)
  const shift = rng.pick([-1, 0, 1, 2]) * (x.price >= 100 ? 5 : 2)
  const c = { ...x, price: x.price + shift, draft: x.draft + shift }
  const goal = targetCost(c)
  const gap = (own: number, by: Rng) =>
    money(by, 'abstand', 'Abstand', 'Um wie viel muss die Herstellung billiger werden als im ersten Entwurf?', c.draft - own, [
      [c.price - c.draft, 'Das ist der Abstand zum Preis. Vergleiche mit dem, was die Herstellung kosten darf.'],
      [c.draft - own + c.profit, 'Der Gewinn ist schon abgezogen.'],
      [c.sales, 'So viel kostet der Verkauf.'],
      [(c.draft - own) * 2, 'Rechne noch einmal: Entwurf minus erlaubte Kosten.'],
    ], `$${c.draft} - ${own} = ${c.draft - own}$`)
  const first = money(rng, 'zielkosten', 'Zielkosten', 'Wie viel darf die Herstellung höchstens kosten?', goal, [
    [c.price - rng.pick([c.profit, c.sales]), 'Es fehlt noch etwas, das vom Preis abgeht.'],
    [c.draft - c.profit, 'Hier wird vom Entwurf aus gerechnet. Den Kunden kümmert der Entwurf nicht. Fang beim Preis an.'],
    [c.draft - c.sales, 'Hier wird vom Entwurf aus gerechnet. Den Kunden kümmert der Entwurf nicht. Fang beim Preis an.'],
    [c.price, 'So viel zahlt der Kunde. Davon geht noch etwas ab.'],
  ], `Vom Preis gehen Gewinn und Verkauf ab: $${c.price} - ${c.profit} - ${c.sales} = ${goal}$`)
  const second = gap(goal, rng)
  if (!first || !second || first.choices.length <= OWN_LIST || second.choices.length <= OWN_LIST) return null
  return {
    kind: 'zielkosten',
    prompt: `${c.product}: Kunden zahlen dafür höchstens ${euroTex(c.price)}. Davon sollen ${euroTex(c.profit)} Gewinn bleiben, der Verkauf kostet ${euroTex(c.sales)}. Nach dem ersten Entwurf kostet die Herstellung ${euroTex(c.draft)}.`,
    items: [
      stepItem(first, { id: 'c-zielkosten', points: 1 }),
      followItem(key, second, { id: 'c-abstand', points: 1, dependsOn: ['c-zielkosten'] }, (chosen, own) => {
        const v = ownValue(chosen, 'c-zielkosten')
        const mine = v && ratToNumber(v)
        return mine && Number.isInteger(mine) && mine < c.draft ? gap(mine, own) : null
      }),
    ],
    form: `zielkosten-${c.id}-${shift}`,
  }
}

function weigh(rng: Rng, key: string, kind: ThirdKind): Part<ThirdKind> | null {
  if (kind === 'zielkosten') return targetPart(rng, key)
  if (kind === 'konflikt' || kind === 'abwaegen') {
    const calc = pull(rng, COURSE, 'konflikt', 3)
    if (!calc) return null
    const c = CONFLICTS.find((x) => x.measure === calc.task.situation)!
    if (kind === 'konflikt')
      return { kind, prompt: c.measure, items: [stepItem(stepOf(calc, 'konflikt-plus'), { id: 'c-besser', points: 1 }), stepItem(stepOf(calc, 'konflikt-minus'), { id: 'c-schlechter', points: 1, question: 'Was wird dadurch schlechter?' })], form: `konflikt-${c.id}` }
    const list = (goals: typeof c.plus, side: 'up' | 'down') => goals.map((g) => GOALS[g][side]).join(', oder: ')
    return {
      kind,
      prompt: c.measure,
      items: [
        openItem({
          id: 'c-abwaegen', title: 'Vorteil und Nachteil', points: 1, question: 'Nenne einen Vorteil und einen Nachteil dieser Maßnahme.',
          keys: [['vorteil', `Vorteil: ${list(c.plus, 'up')}`, HALF], ['nachteil', `Nachteil: ${list(c.minus, 'down')}`, HALF]],
          solution: balanceId(c), note: 'Andere Vorteile und Nachteile zählen auch, wenn sie wirklich an dieser Maßnahme hängen.',
          why: ex(`${c.gainWhy}\n${c.loseWhy}`, `${c.gainWhy}\n${c.loseWhy}`), cards: ['kon-gs-konflikt'],
        }),
        // die Fälle nennen den Vorteil: erst danach zeigen
        stepItem(stepOf(calc, 'konflikt-wo'), { id: 'c-wo', points: 1, dependsOn: ['c-abwaegen'], hideQuestion: true }),
      ],
      form: `abwaegen-${c.id}`,
    }
  }
  if (kind === 'flaechen') {
    const calc = pull(rng, COURSE, 'flaechen', 1)
    if (!calc) return null
    const step = stepOf(calc, 'flaechen')
    const lines = step.explanation.detailed.split('\n')
    return {
      kind,
      prompt: `${step.question.split('. ')[0]}. Das Bild zeigt vier Flächen im Schnitt.`,
      items: rowItems(step, 'c-flaeche', HALF, (row, i) => ({ title: `Fläche ${i + 1}`, question: `Fläche ${row}. Welche Bearbeitung reicht?` }), {
        figure: step.figure!,
        explain: (_, row) => {
          const line = lines[step.match!.rows.findIndex((r) => r.id === row)]
          return ex(line, line)
        },
      }),
      form: `flaechen-${calc.form.split(':').slice(2).join('-')}`,
    }
  }
  const calc = pull(rng, COURSE, 'toleranz-stufen', 3, (x) => hasStep(x, 'toleranz-folge'))
  if (!calc) return null
  const figure = calc.task.resultFigure!.split(',')[0]
  const read = stepOf(calc, 'toleranz-verfahren')
  const form = calc.form.split(':').slice(2).join('-')
  const chart = 'Das Bild zeigt, was ein Teil je nach Toleranz kostet und bis zu welchem Arbeitsgang man dafür gehen muss.'
  if (kind === 'treppe')
    return {
      kind,
      prompt: `${calc.task.instruction.split(': ')[1]}: ${chart}`,
      items: [
        stepItem(read, { id: 'c-verfahren', points: 1, figure }), 
        // nennt den Arbeitsgang der ersten Frage: erst danach zeigen
        stepItem(stepOf(calc, 'toleranz-folge'), { id: 'c-folge', points: 1, dependsOn: ['c-verfahren'], hideQuestion: true }),
      ],
      form: `treppe-${form}`,
    }
  return {
    kind,
    prompt: `${calc.task.instruction.split(': ')[1]}: ${chart}`,
    items: [
      openItem({
        id: 'c-warum', title: 'Begründung', points: 1, question: 'Warum trägt man eine Toleranz nicht gröber und nicht feiner ein als nötig?',
        keys: [['grob', 'Gröber: Dann funktioniert das Teil nicht mehr sicher oder passt nicht', HALF], ['fein', 'Feiner: Dann braucht es genauere oder zusätzliche Arbeitsgänge, das Teil wird teurer, ohne besser zu funktionieren', HALF]],
        why: ex('So grob wie möglich, so fein wie nötig. Solange derselbe Arbeitsgang reicht, steigen die Kosten nur wenig, beim nächsten springen sie.', 'So grob wie möglich, so fein wie nötig.'),
        cards: ['kon-gs-toleranz'], figure,
      }),
      // Die Antworten zur Wahl nennen beide Gründe: erst danach zeigen
      stepItem(stepOf(calc, 'toleranz-eintragen'), { id: 'c-eintragen', points: 1, dependsOn: ['c-warum'], hideQuestion: true }),
    ],
    form: `eintragen-${form}`,
  }
}

const attempt = (rng: Rng, key: string): ExamTask | null => {
  const kinds: readonly [FirstKind, SecondKind, ThirdKind] = [
    weighted(rng, { nennen: 4, zuordnen: 4 }),
    weighted(rng, { prinzipien: 7, rangfolge: 4, varianten: 4 }),
    weighted(rng, { konflikt: 6, abwaegen: 6, eintragen: 2, treppe: 2, flaechen: 3, zielkosten: 3 }),
  ]
  if (!fits(...kinds)) return null
  const a = requirements(rng, ...kinds)
  const b = sustain(rng, kinds[1])
  const c = weigh(rng, key, kinds[2])
  if (!b || !c) return null
  return {
    title: 'Grundsätze und Nachhaltigkeit',
    intro: 'Drei kurze Teile. Sie hängen nicht voneinander ab.',
    givenLatex: '',
    note: c.kind === 'zielkosten' ? 'Alle Beträge sind erfunden.' : c.kind === 'treppe' || c.kind === 'eintragen' ? 'Die Treppe gilt für eine erfundene Werkstatt.' : 'Stichpunkte genügen.',
    parts: [
      { id: 'a', prompt: a.prompt, points: 3, items: a.items },
      { id: 'b', prompt: b.prompt, points: 3, items: b.items },
      { id: 'c', prompt: c.prompt, points: 2, items: c.items },
    ],
    form: `kon7|${a.form}|${b.form}|${c.form}`,
  }
}

// Klausuraufgabe 7 zur Nummer seed (gleiche Nummer, gleiche Aufgabe)
export const buildTask7 = examBuilder(7, attempt)
