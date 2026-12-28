import type { GuidedStep, MatchRow } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import { rat } from '../../rational.ts'
import { COST_ITEMS, type CostKind } from '../costCases.ts'
import { assetId, machinesId, piecesId } from '../costFigures.ts'
import { type CostLine, type Machine, depreciation, fixedCosts, interest, lineOf, perPiece, randomAsset, randomComparison, randomLines, unitCents, yearly } from '../costs.ts'
import { centNumber, centTex, countTex, euroTex, moneyNumber, moneyTex, numberTex, pieceTex } from '../format.ts'
import { type Amount, amountStep, complete, costCase, equals, showsFocus, yearlyTex } from './kostenShared.ts'
import { type KonGenerator, type KonWrong, cap, ex, konChoices, rowTrap, subset } from './shared.ts'

// Kostenarten, Kosten je Stück, Abschreibung und Zins (M15 Schritt 2), alles gerechnet aus costs.ts:
// - kosten-art: fix oder variabel zuordnen; ab Vertiefung: Was verdoppelt sich mit der Menge?
// - kosten-stueck: Kosten im Jahr und je Stück; Vertiefung: variable Kosten zusammenstellen, dann mit größerer Menge
// - kosten-abschreibung: Abschreibung und Zins; Vertiefung: ganze Fixkosten, rückwärts zum Kaufpreis oder zur Nutzungsdauer
// - kosten-wert: Wertverlust als Skizze, Mittelwert als Grundlage für den Zins

// ---------------------------------------------------------------- Fix oder variabel

const KIND_NAME: Readonly<Record<CostKind, string>> = { fix: 'Fixkosten', variabel: 'variable Kosten' }
const FACTORS = [
  { id: 'doppelt', text: 'doppelt so viele', does: 'verdoppelt', near: 'fast' },
  { id: 'dreifach', text: 'dreimal so viele', does: 'verdreifacht', near: 'fast' },
  { id: 'halb', text: 'nur halb so viele', does: 'halbiert', near: 'fast' },
] as const

const art: KonGenerator = {
  kind: 'kosten-art',
  part: 'arten',
  weights: { 1: 2, 2: 1.2 },
  errors: ['kon-mis-ko-fix-variabel', 'kon-mis-ko-variabel-fix', 'kon-mis-ko-fix-sinkt', 'kon-mis-ko-var-sinkt', 'kon-mis-ko-stueck-fest'],
  generate(level, rng, ref, focus) {
    const c = costCase(rng)
    const count = level === 1 ? 5 : 6
    const fixes = rng.int(2, count - 2)
    const items = rng.shuffle([...subset(rng, COST_ITEMS.filter((i) => i.kind === 'fix'), fixes), ...subset(rng, COST_ITEMS.filter((i) => i.kind === 'variabel'), count - fixes)])
    const rows: MatchRow[] = items.map((i) => {
      const other: CostKind = i.kind === 'fix' ? 'variabel' : 'fix'
      return { id: i.id, content: cap(i.name), answer: i.kind, traps: [rowTrap(other, i.kind === 'fix' ? 'kon-mis-ko-fix-variabel' : 'kon-mis-ko-variabel-fix')] }
    })
    const steps: GuidedStep[] = [
      {
        id: 'art-zuordnen',
        title: 'Fix oder variabel?',
        question: 'Ordne jede Kostenart zu.',
        choices: [],
        match: { rows, targets: (['fix', 'variabel'] as const).map((k) => ({ id: k, content: KIND_NAME[k] })) },
        hint: 'Stell dir vor, die Maschine steht ein ganzes Jahr still. Was kostet trotzdem Geld?',
        explanation: ex(items.map((i) => `${cap(i.name)}: ${KIND_NAME[i.kind]}. ${i.why}`).join('\n'), 'Fix ist, was auch bei Stillstand anfällt. Variabel ist, was mit jedem Stück dazukommt.'),
        cards: ['kon-kostenarten'],
      },
    ]
    const f = rng.pick(FACTORS)
    if (level === 2) {
      steps.push({
        id: 'art-menge',
        title: 'Andere Menge',
        question: `Im nächsten Jahr entstehen ${f.text} Teile. Was ${f.does} sich dadurch?`,
        choices: konChoices(
          rng,
          { content: 'Die variablen Kosten im Jahr' },
          rng.shuffle<KonWrong>([
            { content: 'Die Fixkosten im ganzen Jahr', mis: 'kon-mis-ko-fix-variabel', why: ex('Geh einen Posten durch: Verlangt der Vermieter einen anderen Betrag, wenn sich die Menge ändert?', 'Verlangt der Vermieter dann einen anderen Betrag?') },
            { content: 'Die variablen Kosten je Stück', mis: 'kon-mis-ko-var-sinkt', why: ex('Ein einzelnes Teil braucht danach gleich viel Material und Arbeit wie vorher. Unterscheide ein Teil und das ganze Jahr.', 'Unterscheide ein Teil und das ganze Jahr.') },
            { content: 'Alle Kosten im Jahr zusammen', mis: 'kon-mis-ko-stueck-fest', why: ex('In der Summe steckt auch die Miete der Halle. Ändert die sich mit der Menge?', 'In der Summe stecken auch Miete und Abschreibung.') },
            { content: 'Der Anteil der Miete je Stück', mis: 'kon-mis-ko-fix-sinkt', why: ex('Die Miete bleibt im Jahr gleich und verteilt sich auf eine andere Zahl von Teilen. Rechne es mit kleinen Zahlen durch.', 'Dieselbe Miete, verteilt auf andere viele Teile.') },
          ]),
          focus,
        ),
        hint: 'Unterscheide: ein Stück oder das ganze Jahr.',
        explanation: ex(`Jedes Teil kostet weiter gleich viel Material, Lohn und Energie. Bei anderer Menge ändert sich deshalb die Summe im Jahr im selben Verhältnis. Die Fixkosten bleiben im Jahr gleich.`, 'Je Stück gleich viel, also im Jahr im selben Verhältnis wie die Menge.'),
        cards: ['kon-kostenarten', 'kon-stueckkosten'],
      })
    }
    if (!showsFocus(steps, focus)) return null
    return {
      task: {
        ref,
        instruction: 'Fixkosten und variable Kosten',
        situation: `Ein Betrieb fertigt ${c.parts}.`,
        steps,
        cards: ['kon-kostenarten'],
        resultQuestion: 'Die Kostenarten:',
        resultText: `Fixkosten: ${items.filter((i) => i.kind === 'fix').map((i) => i.name).join(', ')}\nVariable Kosten: ${items.filter((i) => i.kind === 'variabel').map((i) => i.name).join(', ')}`,
      },
      form: `kosten-art:${level}:${items.map((i) => i.id).sort().join('-')}${level === 2 ? `:${f.id}` : ''}`,
      substance: `art-${items[0].id}`,
    }
  },
}

// ---------------------------------------------------------------- Kosten im Jahr und je Stück

// Fehler bei den Kosten je Stück bei count Stück; before: Kosten je Stück bei kleinerer Menge (dann wird nach der neuen Menge gefragt)
export function pieceWrongs(l: CostLine, count: number, before?: { readonly count: number }): Amount[] {
  const list: Amount[] = [
    { rule: 'kon-ohne-fix', value: rat(l.unit, 100) },
    { rule: 'kon-ohne-var', value: rat(l.fixed, count) },
    { rule: 'kon-stueck-kehrwert', value: rat(100 * count, 100 * l.fixed + l.unit * count) },
  ]
  if (!before) return list
  const old = perPiece(l, before.count)
  return [{ rule: 'kon-stueck-alles-teilt', value: rat(old.n * BigInt(before.count), old.d * BigInt(count)) }, { rule: 'kon-mis-ko-stueck-fest', value: old }, ...list]
}
export const pieceFormula = (l: CostLine, count: number) => {
  const value = perPiece(l, count)
  return `$\\frac{${numberTex(l.fixed)}}{${numberTex(count)}} + ${centNumber(l.unit)} ${equals(rat(value.n * 100n, value.d))} ${moneyNumber(value, 2)}$\u00a0€`
}

// Menge, bei der der Anteil der Fixkosten je Stück deutlich ist: zwischen einem Drittel und dem Dreifachen der variablen Kosten
function visibleCount(rng: Rng, l: CostLine): number | null {
  const equal = (100 * l.fixed) / l.unit
  const options = [1000, 1500, 2000, 2500, 4000, 5000, 6000, 8000, 10_000, 12_000, 15_000, 20_000, 25_000, 30_000, 40_000, 50_000].filter((n) => n >= equal / 3 && n <= 2.2 * equal)
  return options.length > 0 ? rng.pick(options) : null
}

const stueck: KonGenerator = {
  kind: 'kosten-stueck',
  part: 'arten',
  weights: { 1: 2, 2: 2 },
  errors: ['kon-ohne-fix', 'kon-ohne-var', 'kon-ohne-menge', 'kon-fix-mal', 'kon-stueck-kehrwert', 'kon-stueck-alles-teilt', 'kon-mis-ko-stueck-fest', 'kon-var-teil'],
  free: true,
  generate(level, rng, ref, focus) {
    const c = costCase(rng)
    if (level === 1) {
      const lines = randomLines(rng)
      if (!lines) return null
      const which = rng.pick(['a', 'b'] as const)
      const l = lines[which]
      const count = visibleCount(rng, l)
      if (!count) return null
      const total = yearly(l, count)
      const figure = machinesId('fv', 0, l)
      const steps = [
        amountStep(
          rng,
          {
            id: 'kosten-jahr', title: 'Kosten im Jahr', question: `Was kosten ${countTex(count)} im Jahr zusammen?`, correct: total, unit: 'jahr', figure,
            wrongs: [
              { rule: 'kon-ohne-fix', value: rat(l.unit * count, 100) },
              { rule: 'kon-ohne-menge', value: rat(100 * l.fixed + l.unit, 100) },
              { rule: 'kon-fix-mal', value: rat((100 * l.fixed + l.unit) * count, 100) },
            ],
            hint: 'Ein Teil der Kosten fällt einmal im Jahr an, der andere bei jedem Stück.',
            explanation: ex(`Fixkosten einmal, variable Kosten für jedes Stück: ${yearlyTex(l, count)}`, `${yearlyTex(l, count)}`),
            cards: ['kon-stueckkosten'],
          },
          focus,
        ),
        amountStep(
          rng,
          {
            id: 'kosten-je-stueck', title: 'Kosten je Stück', question: 'Was kostet dann ein Stück?', correct: perPiece(l, count), unit: 'stueck', figure, wrongs: pieceWrongs(l, count),
            hint: 'Alle Kosten eines Jahres verteilen sich auf alle Teile dieses Jahres.',
            explanation: ex(`$\\frac{${moneyNumber(total)}}{${numberTex(count)}} ${equals(rat(perPiece(l, count).n * 100n, perPiece(l, count).d))} ${moneyNumber(perPiece(l, count), 2)}$\u00a0€. Davon sind ${centTex(l.unit)} variabel, der Rest ist der Anteil der Fixkosten.`, `Kosten im Jahr durch Stückzahl: ${pieceTex(perPiece(l, count))}.`),
            cards: ['kon-stueckkosten'],
          },
          focus,
        ),
      ]
      if (!complete(steps, focus)) return null
      return {
        task: {
          ref,
          instruction: 'Kosten im Jahr und je Stück',
          situation: `${c.parts} entstehen auf einer Maschine (${c[which]}). Geplant sind ${countTex(count)} im Jahr.`,
          steps,
          cards: ['kon-stueckkosten'],
          resultQuestion: 'Die Kosten:',
          resultText: `Im Jahr ${moneyTex(total)}, je Stück ${pieceTex(perPiece(l, count))}`,
          resultFigure: piecesId(l, [count, 2 * count, 4 * count]),
        },
        form: `kosten-stueck:1:${c.id}:${which}:${count}`,
        substance: `stueck-${c.id}`,
      }
    }
    const pair = randomComparison(rng)
    if (!pair) return null
    const which = rng.pick(['a', 'b'] as const)
    const m = pair[which]
    const l = lineOf(m, pair.rate)
    const count = visibleCount(rng, l)
    if (!count) return null
    const factor = rng.pick([2, 3, 4])
    const figure = machinesId('flme', pair.rate, m)
    const sum = `$${centNumber(m.labour)} + ${centNumber(m.material)} + ${centNumber(m.energy)} = ${centNumber(l.unit)}$\u00a0€`
    const steps = [
      amountStep(rng, { ...unitSumSpec(m), figure, explanation: ex(`Lohn, Material und Energie: ${sum} je Stück.`, `${sum} je Stück.`) }, focus),
      amountStep(
        rng,
        {
          id: 'kosten-je-stueck', title: 'Kosten je Stück', question: `Was kostet ein Stück insgesamt, wenn ${countTex(count)} im Jahr entstehen?`, correct: perPiece(l, count), unit: 'stueck', figure, wrongs: pieceWrongs(l, count),
          hint: 'Wie viel von den Fixkosten trägt ein einzelnes Stück?',
          explanation: ex(`Anteil der Fixkosten plus variable Kosten: ${pieceFormula(l, count)}`, pieceFormula(l, count)),
          cards: ['kon-stueckkosten'],
        },
        focus,
      ),
      amountStep(
        rng,
        {
          id: 'mehr-stueck', title: 'Größere Menge', question: `Im nächsten Jahr sind es ${countTex(factor * count)}. Was kostet ein Stück dann?`, correct: perPiece(l, factor * count), unit: 'stueck', figure, wrongs: pieceWrongs(l, factor * count, { count }),
          hint: 'Welcher der beiden Teile ändert sich mit der Menge?',
          explanation: ex(`Nur der Anteil der Fixkosten schrumpft, die variablen Kosten bleiben: ${pieceFormula(l, factor * count)}`, pieceFormula(l, factor * count)),
          cards: ['kon-stueckkosten'],
        },
        focus,
      ),
    ]
    if (!complete(steps, focus)) return null
    return {
      task: {
        ref,
        instruction: 'Kosten je Stück bei wachsender Menge',
        situation: `${c.parts} entstehen auf einer Maschine (${c[which]}).`,
        steps,
        cards: ['kon-stueckkosten'],
        resultQuestion: 'Mehr Stück, weniger Kosten je Stück:',
        resultText: [count, factor * count].map((n) => `${countTex(n)}: ${pieceTex(perPiece(l, n))} je Stück`).join('\n'),
        resultFigure: piecesId(l, [count, factor * count]),
      },
      form: `kosten-stueck:2:${c.id}:${which}:${factor}`,
      substance: `stueck-${c.id}`,
    }
  },
}

// variable Kosten je Stück zusammenzählen: jede vergessene Zeile ist ein eigener falscher Wert
export function unitSumSpec(m: Machine, name?: string) {
  return {
    id: name ? `variabel-${name.toLowerCase()}` : 'variabel',
    title: name ? `Variable Kosten von ${name}` : 'Variable Kosten',
    question: `Wie hoch sind die variablen Kosten je Stück${name ? ` bei ${name}` : ''}?`,
    correct: rat(unitCents(m), 100),
    unit: 'stueck' as const,
    wrongs: [m.labour + m.material, m.material + m.energy, m.labour + m.energy].map((x) => ({ rule: 'kon-var-teil', value: rat(x, 100) })),
    hint: 'Was kommt mit jedem einzelnen Stück dazu?',
    cards: ['kon-kostenarten'],
  }
}

// ---------------------------------------------------------------- Abschreibung und Zins

type Asset = { readonly price: number; readonly years: number; readonly rate: number; readonly other: number }
const rateNumber = (rate: number) => numberTex(rate / 100)
export const depreciationTex = (m: Pick<Machine, 'price' | 'years'>) => `$\\frac{${numberTex(m.price)}}{${m.years}} = ${moneyNumber(depreciation(m))}$\u00a0€`
export const interestTex = (price: number, rate: number) => `$${rateNumber(rate)} \\cdot ${numberTex(price / 2)} = ${moneyNumber(interest({ price }, rate))}$\u00a0€`

export function interestWrongs(m: Pick<Machine, 'price' | 'years'>, rate: number): Amount[] {
  const right = interest(m, rate)
  return [
    { rule: 'kon-zins-voll', value: rat(m.price * rate, 100) },
    { rule: 'kon-zins-dauer', value: rat(m.price * rate, 200 * m.years) },
    { rule: 'kon-zins-abschreibung', value: rat(m.price, m.years) },
  ].filter((w) => Math.abs(Number(w.value.n) / Number(w.value.d) - right) > 1)
}

// Fixkosten einer Maschine mit Kaufpreis: vergessene Zeilen und Folgefehler aus Abschreibung und Zins
export function fixedWrongs(rng: Rng, m: Machine, rate: number): Amount[] {
  const [d, z, s] = [depreciation(m), interest(m, rate), m.other]
  return rng.shuffle([
    { rule: 'kon-fix-teil', value: rat(d + s) },
    { rule: 'kon-zins-voll', value: rat(d + 2 * z + s) },
    { rule: 'kon-anschaffung-ganz', value: rat(m.price + z + s) },
    { rule: 'kon-fix-teil', value: rat(d + z) },
    { rule: 'kon-abschreibung-halb', value: rat(2 * (z + s) + d, 2) },
  ])
}
export const fixedTex = (m: Machine, rate: number) => `$${moneyNumber(depreciation(m))} + ${moneyNumber(interest(m, rate))} + ${numberTex(m.other)} = ${moneyNumber(fixedCosts(m, rate))}$\u00a0€`

const asMachine = (a: Asset): Machine => ({ price: a.price, years: a.years, other: a.other, labour: 0, material: 0, energy: 0, capacity: 0 })

function interestStep(rng: Rng, m: Asset, figure: string | undefined, focus?: string): GuidedStep | null {
  return amountStep(
    rng,
    {
      id: 'zins', title: 'Kalkulatorischer Zins', question: 'Wie hoch ist der kalkulatorische Zins im Jahr?', correct: rat(m.price * m.rate, 200), unit: 'jahr', figure, wrongs: interestWrongs(m, m.rate),
      hint: 'Am Anfang steckt der ganze Kaufpreis in der Maschine, am Ende nichts mehr. Wie viel ist es im Mittel?',
      explanation: ex(`Im Mittel steckt der halbe Kaufpreis in der Maschine, also ${euroTex(m.price / 2)}. Darauf rechnet man den Zinssatz: ${interestTex(m.price, m.rate)} im Jahr.`, `Zinssatz mal halber Kaufpreis: ${interestTex(m.price, m.rate)}.`),
      cards: ['kon-zins'],
    },
    focus,
  )
}

const abschreibung: KonGenerator = {
  kind: 'kosten-abschreibung',
  part: 'abschreibung',
  weights: { 1: 2, 2: 2 },
  errors: ['kon-abschreibung-halb', 'kon-abschreibung-zinssatz', 'kon-anschaffung-ganz', 'kon-zins-voll', 'kon-zins-dauer', 'kon-zins-abschreibung', 'kon-fix-teil'],
  free: true,
  generate(level, rng, ref, focus) {
    const c = costCase(rng)
    const which = rng.pick(['a', 'b'] as const)
    const m = randomAsset(rng)
    const machine = asMachine(m)
    const asked = level === 1 ? 'vorwaerts' : rng.pick(['fixkosten', 'fixkosten', 'preis', 'dauer'] as const)
    const figure = asked === 'preis' || asked === 'dauer' ? undefined : machinesId(asked === 'fixkosten' ? 'pns' : 'pn', m.rate, machine)
    const afa = depreciation(m)
    const steps: (GuidedStep | null)[] = []
    let given = `${c.parts} entstehen auf einer Maschine (${c[which]}). Der kalkulatorische Zinssatz beträgt $${m.rate}\\,\\%$.`
    if (asked === 'preis') {
      given += ` Im Jahr werden ${euroTex(afa)} abgeschrieben, $${m.years}$ Jahre lang jedes Jahr gleich viel.`
      steps.push(
        amountStep(
          rng,
          {
            id: 'kaufpreis', title: 'Rückwärts zum Kaufpreis', question: 'Was hat die Maschine gekostet?', correct: rat(m.price), unit: 'euro',
            wrongs: [
              { rule: 'kon-abschreibung-halb', value: rat(m.price, 2), why: ex('Die Hälfte braucht man nur für den Zins. Die Abschreibungen aller Jahre ergeben zusammen den ganzen Preis.', 'Halbiert wird nur beim Zins.') },
              { rule: 'kon-anschaffung-ganz', value: rat(m.price, m.years), why: ex('Das ist der Betrag für ein einzelnes Jahr. Die Maschine wird aber viele Jahre lang abgeschrieben.', 'Das ist nur ein einziges Jahr.') },
              { rule: 'kon-abschreibung-zinssatz', value: rat(100 * m.price, m.years * m.rate), why: ex('Du hast durch den Zinssatz geteilt. Der hat mit der Abschreibung nichts zu tun.', 'Der Zinssatz hat mit der Abschreibung nichts zu tun.') },
            ],
            hint: 'Jedes Jahr derselbe Betrag: Wie viel kommt über alle Jahre zusammen?',
            explanation: ex(`Alle Abschreibungen zusammen ergeben den Kaufpreis: $${m.years} \\cdot ${numberTex(afa)} = ${numberTex(m.price)}$\u00a0€`, `$${m.years} \\cdot ${numberTex(afa)} = ${numberTex(m.price)}$\u00a0€`),
            cards: ['kon-abschreibung'],
          },
          focus,
        ),
      )
    } else if (asked === 'dauer') {
      given += ` Sie hat ${euroTex(m.price)} gekostet, im Jahr werden ${euroTex(afa)} abgeschrieben.`
      steps.push(
        amountStep(
          rng,
          {
            id: 'nutzungsdauer', title: 'Rückwärts zur Nutzungsdauer', question: 'Mit welcher Nutzungsdauer rechnet der Betrieb?', correct: rat(m.years), unit: 'jahre',
            wrongs: [
              { rule: 'kon-abschreibung-halb', value: rat(m.years, 2), why: ex('Du hast nur den halben Kaufpreis verteilt. Abgeschrieben wird aber der ganze.', 'Abgeschrieben wird der ganze Kaufpreis.') },
              { rule: 'kon-abschreibung-zinssatz', value: rat(100, m.rate), why: ex('Hier steckt der Zinssatz drin. Gesucht ist, wie oft die Abschreibung in den Kaufpreis passt.', 'Der Zinssatz gehört nicht zur Abschreibung.') },
              { rule: 'kon-zins-dauer', value: rat(2 * m.years), why: ex('So viele Jahre ergäben den doppelten Kaufpreis. Rechne die Probe: Jahre mal Abschreibung.', 'Mach die Probe: Jahre mal Abschreibung.') },
            ],
            hint: 'Wie oft passt die Abschreibung eines Jahres in den Kaufpreis?',
            explanation: ex(`Kaufpreis durch Abschreibung: $\\frac{${numberTex(m.price)}}{${numberTex(afa)}} = ${m.years}$ Jahre.`, `$\\frac{${numberTex(m.price)}}{${numberTex(afa)}} = ${m.years}$ Jahre`),
            cards: ['kon-abschreibung'],
          },
          focus,
        ),
      )
    } else {
      steps.push(
        amountStep(
          rng,
          {
            id: 'abschreibung', title: 'Abschreibung', question: 'Wie hoch ist die Abschreibung im Jahr?', correct: rat(m.price, m.years), unit: 'jahr', figure,
            wrongs: [
              { rule: 'kon-abschreibung-halb', value: rat(m.price, 2 * m.years) },
              { rule: 'kon-abschreibung-zinssatz', value: rat(m.price * m.rate, 100) },
              { rule: 'kon-anschaffung-ganz', value: rat(m.price) },
            ],
            hint: 'Verteile den Kaufpreis gleichmäßig auf alle Jahre, in denen die Maschine arbeitet.',
            explanation: ex(`Kaufpreis durch Nutzungsdauer: ${depreciationTex(m)} im Jahr.`, `${depreciationTex(m)} im Jahr.`),
            cards: ['kon-abschreibung'],
          },
          focus,
        ),
      )
    }
    steps.push(interestStep(rng, m, figure, focus))
    if (asked === 'fixkosten')
      steps.push(
        amountStep(
          rng,
          {
            id: 'fixkosten', title: 'Fixkosten', question: 'Wie hoch sind die gesamten Fixkosten im Jahr?', correct: rat(fixedCosts(machine, m.rate)), unit: 'jahr', figure, wrongs: fixedWrongs(rng, machine, m.rate),
            hint: 'Was fällt im Jahr alles an, auch wenn die Maschine stillsteht?',
            explanation: ex(`Abschreibung, Zins und sonstige Fixkosten: ${fixedTex(machine, m.rate)} im Jahr.`, `${fixedTex(machine, m.rate)} im Jahr.`),
            cards: ['kon-kostenarten'],
          },
          focus,
        ),
      )
    if (!complete(steps, focus)) return null
    return {
      task: {
        ref,
        instruction: 'Abschreibung und kalkulatorischer Zins',
        situation: given,
        steps,
        cards: ['kon-abschreibung', 'kon-zins'],
        resultQuestion: 'Die Kosten der Maschine:',
        resultText: `Abschreibung ${euroTex(afa)} im Jahr${asked === 'preis' ? `, Kaufpreis ${euroTex(m.price)}` : asked === 'dauer' ? `, Nutzungsdauer $${m.years}$ Jahre` : ''}\nKalkulatorischer Zins ${moneyTex(interest(m, m.rate))} im Jahr${asked === 'fixkosten' ? `\nFixkosten zusammen ${moneyTex(fixedCosts(machine, m.rate))} im Jahr` : ''}`,
        resultFigure: assetId(m.price, m.years),
      },
      form: `kosten-abschreibung:${level}:${asked}:${c.id}:${which}`,
      substance: `asset-${c.id}`,
    }
  },
}

// ---------------------------------------------------------------- Wert der Maschine über die Jahre

const wert: KonGenerator = {
  kind: 'kosten-wert',
  part: 'abschreibung',
  weights: { 1: 1, 2: 1 },
  errors: ['kon-mis-ko-wert-bleibt', 'kon-abschreibung-halb', 'kon-mis-ko-abschreibung-zahlung', 'kon-zins-voll', 'kon-zins-dauer', 'kon-zins-abschreibung', 'kon-mis-ko-zins-kredit'],
  free: true,
  generate(level, rng, ref, focus) {
    const c = costCase(rng)
    const which = rng.pick(['a', 'b'] as const)
    const m = randomAsset(rng)
    // Wert in der Mitte der Nutzungsdauer nur bei gerader Zahl von Jahren, sonst nach einem anderen Jahr
    const after = rng.int(2, m.years - 2)
    const sketch: GuidedStep = {
      id: 'wert-skizze',
      title: 'Wert der Maschine',
      question: 'Welches Bild zeigt den Wert der Maschine über die Nutzungsdauer?',
      choices: konChoices(
        rng,
        { content: 'Linie fällt gleichmäßig bis auf null', figure: assetId(m.price, m.years, 'richtig') },
        [
          { content: 'Linie bleibt die ganze Zeit oben', mis: 'kon-mis-ko-wert-bleibt', figure: assetId(m.price, m.years, 'konstant') },
          { content: 'Linie steigt gleichmäßig von null an', mis: 'kon-mis-ko-abschreibung-zahlung', why: ex('Hier wäre die Maschine nach dem Kauf nichts wert und am Ende am meisten. Gezeichnet ist die Summe der Abschreibungen, nicht der Wert.', 'Hier wäre die Maschine am Ende am wertvollsten.'), figure: assetId(m.price, m.years, 'steigt') },
          { content: 'Linie fällt gleichmäßig bis zur Hälfte', mis: 'kon-abschreibung-halb', why: ex('Hier wäre am Ende noch der halbe Kaufpreis übrig. Wie viel ist nach der ganzen Nutzungsdauer abgeschrieben?', 'Wie viel ist am Ende abgeschrieben?'), figure: assetId(m.price, m.years, 'halb') },
        ],
        focus,
      ),
      hint: 'Jedes Jahr wird derselbe Betrag abgeschrieben. Was bleibt am Ende übrig?',
      explanation: ex(`Am Anfang ist die Maschine ${euroTex(m.price)} wert. Jedes Jahr geht derselbe Betrag weg, nach $${m.years}$ Jahren ist nichts mehr übrig.`, 'Jedes Jahr derselbe Betrag, am Ende null.'),
      cards: ['kon-abschreibung'],
    }
    const middle = amountStep(
      rng,
      {
        id: 'mittelwert', title: 'Im Mittel gebunden', question: 'Wie viel Geld steckt über die ganze Nutzungsdauer im Mittel in der Maschine?', correct: rat(m.price, 2), unit: 'euro',
        wrongs: rng.shuffle<Amount>([
          { rule: 'kon-zins-voll', value: rat(m.price), why: ex('So viel ist es nur am ersten Tag. Mit jeder Abschreibung wird es weniger.', 'So viel ist es nur am ersten Tag.') },
          { rule: 'kon-zins-abschreibung', value: rat(m.price, m.years), why: ex('So viel verliert die Maschine in einem Jahr. Gefragt ist, wie viel noch in ihr steckt.', 'So viel verliert sie in einem Jahr.') },
          { rule: 'kon-abschreibung-halb', value: rat(m.price, 2 * m.years), why: ex('Das ist die halbe Abschreibung eines Jahres. Schau auf den Wert der Maschine am Anfang und am Ende.', 'Schau auf den Wert am Anfang und am Ende.') },
          // nur mit Zinssatz in der Aufgabe, sonst ließe sich die Zahl nicht herleiten
          ...(level === 1 ? [] : [{ rule: 'kon-mis-ko-zins-kredit', value: rat(m.price * m.rate, 100), why: ex('Du hast Zinsen gerechnet. Gefragt ist erst der Betrag, auf den der Zins anfällt.', 'Gefragt ist noch kein Zins, sondern ein Wert.') }]),
        ]),
        hint: 'Nimm den Wert am Anfang und den Wert am Ende. Was liegt genau dazwischen?',
        explanation: ex(`Der Wert fällt gleichmäßig von ${euroTex(m.price)} auf null. Im Mittel ist das die Hälfte: ${euroTex(m.price / 2)}. Auf diesen Betrag rechnet man den kalkulatorischen Zins.`, `Zwischen ${euroTex(m.price)} und null liegt die Hälfte: ${euroTex(m.price / 2)}.`),
        cards: ['kon-zins'],
      },
      focus,
    )
    const rest = amountStep(
      rng,
      {
        id: 'restwert', title: 'Restwert', question: `Wie viel ist die Maschine nach $${after}$ Jahren noch wert?`, correct: rat(m.price * (m.years - after), m.years), unit: 'euro',
        wrongs: [
          { rule: 'kon-zins-abschreibung', value: rat(m.price * after, m.years), why: ex('Das ist schon abgeschrieben. Gefragt ist, was noch übrig ist.', 'Das ist schon abgeschrieben.') },
          { rule: 'kon-mis-ko-wert-bleibt', value: rat(m.price) },
          { rule: 'kon-abschreibung-halb', value: rat(m.price * (2 * m.years - after), 2 * m.years), why: ex('Du hast je Jahr nur die Hälfte abgezogen. Halbiert wird aber nur beim Zins.', 'Je Jahr geht die ganze Abschreibung weg.') },
          { rule: 'kon-abschreibung-halb', value: rat(m.price, 2), why: ex('Die Hälfte ist der Mittelwert über alle Jahre. Zähle die Jahre, die hier wirklich vergangen sind.', 'Die Hälfte ist der Mittelwert über alle Jahre.') },
        ],
        hint: 'Rechne erst die Abschreibung eines Jahres aus.',
        explanation: ex(`Abschreibung: ${depreciationTex(m)} im Jahr. Nach $${after}$ Jahren sind noch $${m.years - after}$ Jahre übrig: $${m.years - after} \\cdot ${numberTex(depreciation(m))} = ${numberTex(depreciation(m) * (m.years - after))}$\u00a0€`, `Noch $${m.years - after}$ Jahre: $${m.years - after} \\cdot ${numberTex(depreciation(m))} = ${numberTex(depreciation(m) * (m.years - after))}$\u00a0€`),
        cards: ['kon-abschreibung'],
      },
      focus,
    )
    const steps = level === 1 ? [sketch, middle] : [rest, middle, interestStep(rng, m, undefined, focus)]
    if (!complete(steps, focus)) return null
    return {
      task: {
        ref,
        instruction: 'Wert einer Maschine',
        situation: `${c.parts}: Die Maschine (${c[which]}) kostet ${euroTex(m.price)}. Sie wird $${m.years}$ Jahre lang gleichmäßig abgeschrieben.${level === 2 ? ` Der kalkulatorische Zinssatz beträgt $${m.rate}\\,\\%$.` : ''}`,
        steps,
        cards: ['kon-abschreibung', 'kon-zins'],
        resultQuestion: 'Im Mittel steckt der halbe Kaufpreis in der Maschine:',
        resultText: `Am Anfang ${euroTex(m.price)}, nach $${m.years}$ Jahren null, im Mittel ${euroTex(m.price / 2)}`,
        resultFigure: assetId(m.price, m.years),
      },
      form: `kosten-wert:${level}:${c.id}:${which}:${m.years}`,
      substance: `wert-${c.id}`,
    }
  },
}

export const KOSTEN_ARTEN_GENERATORS: readonly KonGenerator[] = [art, stueck, abschreibung, wert]
