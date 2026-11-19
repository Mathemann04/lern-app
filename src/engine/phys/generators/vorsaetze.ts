import { tolerantWrongs } from '../../chem/generators/shared.ts'
import type { GuidedStep } from '../../guided/types.ts'
import { formatLatex } from '../../quantity/numberDe.ts'
import { type Rational, parseDecimal, rat, ratDiv, ratMul } from '../../rational.ts'
import type { Rng } from '../../random/rng.ts'
import type { Level, TaskRef } from '../../tasks/taskNumber.ts'
import { type ChainFactor, type ChainStep, type UnitChain, buildChain, chainValue, equalityTex, flipped, linkTex, pow10Tex, prefixEquality } from '../chain.ts'
import { physNumeric, unitChoices } from '../quantity.ts'
import { type Unit, atomOf, prefixById, unit, unitLatex } from '../units.ts'
import { type PhysCalc, type PhysGenerator, type WrongValue, physChoices } from './shared.ts'

// Baustein „Vorsätze und Zehnerpotenzen“ (M10 Schritt 1a, docs/PHYSIK.md „Grundlagen“): Vorsatz durch seine
// Zehnerpotenz ersetzen, Zehnerpotenz durch den passenden Vorsatz, von einem Vorsatz zum anderen (über die Einheit ohne
// Vorsatz) und auf Klausurniveau Größen mit Vorsätzen in eine Formel einsetzen. Typische Fehler: falsches Vorzeichen der
// Hochzahl, benachbarter Vorsatz (µ und m), großes M und kleines m verwechselt, beim Wechsel falsch herum, Hochzahlen
// beim Teilen addiert, ein Vorsatz nicht umgerechnet.

const T = String.raw

// Eine Größe mit Vorsatz in einer Situation; to: Ziel beim Wechsel des Vorsatzes
type Item = { readonly id: string; readonly p: string; readonly base: string; readonly text: string; readonly values: readonly string[]; readonly to: string }

export const ITEMS: readonly Item[] = [
  { id: 'licht', p: 'n', base: 'm', text: 'Grünes Licht hat die Wellenlänge @.', values: ['530', '550', '520'], to: 'µ' },
  { id: 'haar', p: 'µ', base: 'm', text: 'Ein Haar ist etwa @ dick.', values: ['70', '80', '60'], to: 'm' },
  { id: 'papier', p: 'm', base: 'm', text: 'Ein Blatt Papier ist @ dick.', values: ['0,1', '0,08', '0,12'], to: 'µ' },
  { id: 'chip', p: 'n', base: 'm', text: 'Ein Transistor auf einem Chip ist @ breit.', values: ['5', '7', '14'], to: 'µ' },
  { id: 'blitz', p: 'µ', base: 's', text: 'Ein Kamerablitz leuchtet @.', values: ['250', '100', '400'], to: 'm' },
  { id: 'reaktion', p: 'm', base: 's', text: 'Die Reaktionszeit eines Menschen ist etwa @.', values: ['200', '250', '300'], to: 'µ' },
  { id: 'takt', p: 'n', base: 's', text: 'Ein Takt eines Prozessors dauert @.', values: ['0,25', '0,4', '0,3'], to: 'p' },
  { id: 'kraftwerk', p: 'M', base: 'W', text: 'Ein Kraftwerksblock liefert @.', values: ['800', '1400', '650'], to: 'G' },
  { id: 'windrad', p: 'M', base: 'W', text: 'Ein Windrad hat eine Leistung von @.', values: ['3,6', '5', '2,3'], to: 'k' },
  { id: 'herd', p: 'k', base: 'W', text: 'Eine Herdplatte hat eine Leistung von @.', values: ['1,5', '2', '2,3'], to: 'M' },
  { id: 'led', p: 'm', base: 'W', text: 'Eine kleine LED braucht @.', values: ['60', '20', '75'], to: 'µ' },
  { id: 'wlan', p: 'G', base: 'Hz', text: 'WLAN funkt bei @.', values: ['2,4', '5'], to: 'M' },
  { id: 'radio', p: 'M', base: 'Hz', text: 'Ein Radiosender sendet bei @.', values: ['98,5', '104,3'], to: 'k' },
  { id: 'ton', p: 'k', base: 'Hz', text: 'Ein hoher Ton hat die Frequenz @.', values: ['4,4', '12', '16'], to: 'M' },
  { id: 'luftdruck', p: 'h', base: 'Pa', text: 'Der Luftdruck beträgt @.', values: ['1013', '985', '1030'], to: 'k' },
  { id: 'reifen', p: 'k', base: 'Pa', text: 'Ein Reifen hat einen Überdruck von @.', values: ['220', '250'], to: 'M' },
  { id: 'stahl', p: 'M', base: 'Pa', text: 'Ein Baustahl hält eine Spannung von @ aus.', values: ['235', '355'], to: 'k' },
  { id: 'balken', p: 'k', base: 'N', text: 'Auf einen Balken wirkt eine Kraft von @.', values: ['4,5', '12', '0,8'], to: 'M' },
  { id: 'feder', p: 'm', base: 'N', text: 'Eine feine Feder drückt mit @.', values: ['350', '120'], to: 'µ' },
  { id: 'apfel', p: 'k', base: 'J', text: 'Ein Apfel liefert @ Energie.', values: ['230', '200'], to: 'M' },
  { id: 'benzin', p: 'M', base: 'J', text: 'Ein Liter Benzin enthält etwa @ Energie.', values: ['32', '34'], to: 'G' },
  { id: 'ledstrom', p: 'm', base: 'A', text: 'Eine LED wird mit @ betrieben.', values: ['20', '15'], to: 'µ' },
  { id: 'messstrom', p: 'µ', base: 'A', text: 'Ein Messgerät zeigt einen Strom von @.', values: ['250', '40'], to: 'm' },
  { id: 'leitung', p: 'k', base: 'V', text: 'Eine Hochspannungsleitung führt @.', values: ['380', '110', '220'], to: 'M' },
  { id: 'sensor', p: 'm', base: 'V', text: 'Ein Sensor liefert eine Spannung von @.', values: ['45', '2,5'], to: 'µ' },
  { id: 'tablette', p: 'm', base: 'g', text: 'Eine Tablette enthält @ Wirkstoff.', values: ['500', '400', '250'], to: 'µ' },
  { id: 'staub', p: 'µ', base: 'g', text: 'Ein Staubkorn hat eine Masse von @.', values: ['0,8', '1,2', '3'], to: 'm' },
  { id: 'pipette', p: 'm', base: 'L', text: 'Eine Pipette gibt @ ab.', values: ['2,5', '0,5'], to: 'µ' },
  { id: 'virus', p: 'n', base: 'm', text: 'Ein Virus ist etwa @ groß.', values: ['120', '100', '80'], to: 'µ' },
  { id: 'atom', p: 'p', base: 'm', text: 'Ein Atom hat einen Radius von etwa @.', values: ['50', '140', '180'], to: 'n' },
  { id: 'zelle', p: 'µ', base: 'm', text: 'Eine rote Blutzelle ist etwa @ groß.', values: ['7,5', '8'], to: 'n' },
  { id: 'kabel', p: 'k', base: 'm', text: 'Ein Seekabel ist @ lang.', values: ['6400', '1200'], to: 'm' },
  { id: 'kamera', p: 'm', base: 's', text: 'Eine Kamera belichtet @ lang.', values: ['4', '8', '2'], to: 'µ' },
  { id: 'schall', p: 'µ', base: 's', text: 'Ein Ultraschallpuls dauert @.', values: ['20', '5'], to: 'n' },
  { id: 'lichtweg', p: 'n', base: 's', text: 'Licht braucht für einen Meter etwa @.', values: ['3,3'], to: 'p' },
  { id: 'handy', p: 'G', base: 'Hz', text: 'Ein Handy funkt bei @.', values: ['1,8', '0,9', '2,6'], to: 'M' },
  { id: 'ultraschall', p: 'k', base: 'Hz', text: 'Ein Ultraschallgerät arbeitet mit @.', values: ['40', '25'], to: 'M' },
  { id: 'hydraulik', p: 'M', base: 'Pa', text: 'Eine Hydraulikpresse arbeitet mit @.', values: ['20', '35'], to: 'k' },
  { id: 'kran', p: 'k', base: 'N', text: 'Ein Kran hebt eine Last mit der Gewichtskraft @.', values: ['25', '60'], to: 'M' },
  { id: 'akku', p: 'k', base: 'J', text: 'Ein Akku speichert @.', values: ['40', '55'], to: 'M' },
  { id: 'gewitter', p: 'G', base: 'J', text: 'Ein Blitz setzt etwa @ um.', values: ['1', '5'], to: 'M' },
  { id: 'netz', p: 'k', base: 'V', text: 'Eine Mittelspannungsleitung führt @.', values: ['20', '10'], to: 'M' },
  { id: 'ekg', p: 'm', base: 'V', text: 'Ein EKG misst Spannungen von etwa @.', values: ['1', '2,5'], to: 'µ' },
  { id: 'sicherung', p: 'm', base: 'A', text: 'Eine Feinsicherung schaltet bei @ ab.', values: ['500', '250'], to: 'µ' },
]

// Benachbarte Vorsätze (je drei Zehnerpotenzen bzw. die nächsten bei h, d, c) und groß/klein verwechselt
const NEIGHBORS: Readonly<Record<string, readonly string[]>> = { T: ['G'], G: ['M', 'T'], M: ['k', 'G'], k: ['M'], h: ['k'], d: ['c'], c: ['m', 'd'], m: ['µ', 'c'], µ: ['m', 'n'], n: ['µ', 'p'], p: ['n'] }
const CASE_SWAP: Readonly<Record<string, string>> = { M: 'm', m: 'M' }

const expOf = (p: string) => prefixById(p)!.exp
const pow10 = (k: number): Rational => (k >= 0 ? rat(10n ** BigInt(k)) : rat(1n, 10n ** BigInt(-k)))

// Größe mit Vorsatz als Formel: „530\,\mathrm{nm}“
const withPrefix = (value: Rational, p: string, base: string, significant = 4) => T`${formatLatex(value, { significant })}\,${unitLatex(unit(p + base))}`
const given = (value: Rational) => formatLatex(value, { significant: 10, scientific: false })

// falsche Hochzahlen für einen Vorsatz mit ihrer Regel
function wrongExponents(p: string): { rule: string; k: number }[] {
  const k = expOf(p)
  const result: { rule: string; k: number }[] = [{ rule: 'phys-vorsatz-vorzeichen', k: -k }]
  if (CASE_SWAP[p]) result.unshift({ rule: 'phys-gross-klein', k: expOf(CASE_SWAP[p]) })
  for (const n of NEIGHBORS[p] ?? []) result.push({ rule: 'phys-vorsatz-nachbar', k: expOf(n) })
  return result.filter((w, i, all) => w.k !== k && all.findIndex((x) => x.k === w.k) === i)
}

// Kette mit Vorsatz-Gleichheiten: von p1 zur Einheit ohne Vorsatz, wahlweise weiter zu p2
function prefixSteps(p1: string, base: string, p2?: string, exps: readonly (number | undefined)[] = []): ChainStep[] {
  const steps: ChainStep[] = [{ eq: prefixEquality(p1 + base, base, exps[0]), from: p1 + base }]
  if (p2 !== undefined) steps.push({ eq: prefixEquality(p2 + base, base, exps[1]), from: base })
  return steps
}

const factorsOf = (value: Rational, start: Unit, steps: readonly ChainStep[]) => buildChain(value, start, steps).chain.links as readonly ChainFactor[]

type WrongLink = { readonly rule: string; readonly link: ChainFactor }

// falsche Faktoren an Stelle i: falsch herum und falsche Hochzahlen
function wrongLinks(prefixes: readonly string[], base: string, i: number, value: Rational, start: Unit): WrongLink[] {
  const right = factorsOf(value, start, prefixSteps(prefixes[0], base, prefixes[1]))
  const result: WrongLink[] = [{ rule: 'phys-faktor-falsch-herum', link: flipped(right[i]) }]
  for (const w of wrongExponents(prefixes[i])) {
    const exps = i === 0 ? [w.k, undefined] : [undefined, w.k]
    result.push({ rule: w.rule, link: factorsOf(value, start, prefixSteps(prefixes[0], base, prefixes[1], exps))[i] })
  }
  return result
}

// Vorsatz durch Zehnerpotenz ersetzen (Grundlagen, Vertiefung) oder zu einem anderen Vorsatz wechseln (Vertiefung,
// Klausurniveau); Kette wie bei „Einheiten umrechnen“
function chainTask(kind: 'potenz' | 'wechsel', level: Level, rng: Rng, ref: TaskRef, focus?: string, itemId?: string): PhysCalc | null {
  const item = ITEMS.find((it) => it.id === itemId) ?? rng.pick(ITEMS)
  const value = parseDecimal(rng.pick(item.values))!
  const prefixes = kind === 'potenz' ? [item.p] : [item.p, item.to]
  const start = unit(item.p + item.base)
  const target = unit(kind === 'potenz' ? item.base : item.to + item.base)
  const steps = prefixSteps(item.p, item.base, prefixes[1])
  const plain = factorsOf(value, start, steps)
  const correct = chainValue(value, plain)
  const show = (r: Rational) => (kind === 'potenz' ? T`${formatLatex(r, { significant: 4, scientific: true })}\,${unitLatex(target)}` : T`${formatLatex(r, { significant: 4 })}\,${unitLatex(target)}`)
  const resultTex = show(correct)
  const givenTex = withPrefix(value, item.p, item.base, 10)
  const gaps = level === 3 || plain.length === 1 ? plain.map((_, i) => i) : [rng.int(0, plain.length - 1)]
  const cards = ['phys-vorsaetze']

  // das Ergebnis der Kette nur im Ergebnis-Schritt (sonst verriete das Bild nach „Einheiten kürzen“ die nächste Antwort)
  const chainWith = (open: readonly number[], done: boolean): UnitChain => ({ ...buildChain(value, start, steps, open).chain, done, resultTex: done ? T`= ${resultTex}` : '' })

  const factorSteps: GuidedStep[] = []
  for (const [k, i] of gaps.entries()) {
    const link = plain[i]
    const fromTex = unitLatex([{ atom: steps[i].from, exp: 1 }])
    const wrong: WrongValue[] = wrongLinks(prefixes, item.base, i, value, start).map((w) => ({ rule: w.rule, key: linkTex(w.link), content: `$${linkTex(w.link)}$` }))
    const choices = physChoices(rng, { key: linkTex(link), content: `$${linkTex(link)}$` }, wrong, focus)
    if (choices.length < 3) return null
    const prefix = prefixById(prefixes[i])!
    factorSteps.push({
      id: `faktor-${k + 1}`,
      title: gaps.length > 1 ? `Faktor ${k + 1} von ${gaps.length}` : 'Faktor',
      question: T`Welcher Faktor kürzt die Einheit $${fromTex}$ weg?`,
      choices,
      hint: T`Wofür steht der Vorsatz ${prefix.name}? Schreibe die Gleichheit als Bruch mit dem Wert 1, $${fromTex}$ auf der anderen Seite des Bruchstrichs.`,
      explanation: {
        detailed: T`${prefix.name} heißt $${pow10Tex(prefix.exp)}$, also $${equalityTex(steps[i].eq)}$. $${fromTex}$ steht ${i === 0 ? 'in der Größe' : 'nach dem ersten Faktor'} oben; damit es sich wegkürzt, gehört es im Faktor nach unten: $${linkTex(link)}$.`,
        short: T`$${equalityTex(steps[i].eq)}$`,
      },
      established: equalityTex(steps[i].eq),
      cards,
      chain: chainWith(gaps.slice(k), false),
    })
  }

  const wrongValues: { rule: string; value: Rational }[] = []
  for (const i of plain.keys()) for (const w of wrongLinks(prefixes, item.base, i, value, start)) wrongValues.push({ rule: w.rule, value: chainValue(value, plain.map((l, k) => (k === i ? w.link : l))) })
  if (kind === 'wechsel') wrongValues.unshift({ rule: 'phys-vorsatz-richtung', value: ratMul(value, pow10(expOf(item.to) - expOf(item.p))) })
  const wrongResults = tolerantWrongs(correct, wrongValues, show)
  const resultChoices = physChoices(rng, { key: resultTex, content: `$${resultTex}$` }, wrongResults, focus)
  if (resultChoices.length < 3) return null
  const exps = prefixes.map(expOf)
  const total = kind === 'potenz' ? exps[0] : exps[0] - exps[1]
  const resultStep: GuidedStep = {
    id: 'ergebnis',
    title: 'Ergebnis',
    question: kind === 'potenz' ? T`Wie viel ist das in $${unitLatex(target)}$, mit Zehnerpotenz?` : T`Wie viel ist das in $${unitLatex(target)}$?`,
    choices: resultChoices,
    hint: 'Kürze die Einheiten, dann verrechne die Zehnerpotenzen: oben addieren, unten abziehen.',
    explanation: {
      detailed:
        kind === 'potenz'
          ? T`$${givenTex} = ${given(value)} \cdot ${pow10Tex(exps[0])}\,${unitLatex(target)} = ${resultTex}$. Die Zahl vor der Zehnerpotenz schreibt man mit einer Ziffer vor dem Komma.`
          : T`Über die Einheit ohne Vorsatz: $${given(value)} \cdot \frac{${pow10Tex(exps[0])}}{${pow10Tex(exps[1])}} = ${given(value)} \cdot ${pow10Tex(total)}$, also $${givenTex} = ${resultTex}$. Die Einheit wird ${total > 0 ? 'kleiner, die Zahl größer' : 'größer, die Zahl kleiner'}.`,
      short: T`$${givenTex} = ${resultTex}$`,
    },
    established: T`${givenTex} = ${resultTex}`,
    cards,
    chain: chainWith([], true),
    // frei (M10 Schritt 1a-3): Zahl eintippen, die Einheit nennt die Aufgabe
    numeric: physNumeric(correct, wrongResults, unitLatex(target)),
  }
  return {
    task: {
      ref,
      instruction: kind === 'potenz' ? 'Schreibe mit Zehnerpotenz' : 'Rechne in einen anderen Vorsatz um',
      note: item.text.replace('@', `$${givenTex}$`),
      functionLatex: T`${givenTex} = \;?\;${unitLatex(target)}`,
      steps: [...factorSteps, resultStep],
      cards,
      resultLatex: T`${givenTex} = ${resultTex}`,
    },
    form: `vorsatz-${kind}:${level}:${gaps.join('+')}:${item.p}${item.base}`,
    substance: item.id,
  }
}

// Zehnerpotenz durch Vorsatz ersetzen (Grundlagen): ein Schritt
function toPrefixTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, itemId?: string): PhysCalc | null {
  const item = ITEMS.find((it) => it.id === itemId) ?? rng.pick(ITEMS)
  const value = parseDecimal(rng.pick(item.values))!
  const k = expOf(item.p)
  const givenTex = T`${given(value)} \cdot ${pow10Tex(k)}\,${unitLatex(unit(item.base))}`
  const right = withPrefix(value, item.p, item.base, 10)
  const wrongPrefixes: string[] = []
  const wrong: WrongValue[] = wrongExponents(item.p).flatMap((w) => {
    const p = [...Object.keys(NEIGHBORS)].find((id) => expOf(id) === w.k)
    if (!p) return []
    wrongPrefixes.push(p)
    const tex = withPrefix(value, p, item.base, 10)
    return [{ rule: w.rule, key: tex, content: `$${tex}$`, value: ratMul(value, pow10(w.k)) }]
  })
  const choices = physChoices(rng, { key: right, content: `$${right}$` }, wrong, focus)
  if (choices.length < 3) return null
  const prefix = prefixById(item.p)!
  const cards = ['phys-vorsaetze']
  // frei (M10 Schritt 1a-3): Zahl eintippen und die Einheit mit Vorsatz antippen (der richtige und die falschen der Auswahl,
  // nach Größe geordnet); jede passende zählt, auch 250 ps für 0,25 ns. Werte in der Einheit ohne Vorsatz
  const units = [item.p, ...wrongPrefixes].sort((a, b) => expOf(b) - expOf(a)).map((p) => p + item.base)
  const numeric = physNumeric(ratMul(value, pow10(k)), wrong, unitLatex(unit(item.base)), { units: unitChoices(item.base, units) })
  return {
    task: {
      ref,
      instruction: 'Schreibe mit Vorsatz',
      note: item.text.replace('@', `$${givenTex}$`),
      functionLatex: T`${givenTex} = \;?`,
      steps: [
        {
          id: 'vorsatz',
          title: 'Vorsatz',
          question: 'Wie schreibt man das mit einem Vorsatz?',
          choices,
          hint: T`Welcher Vorsatz steht für $${pow10Tex(k)}$? Achte auf das Vorzeichen der Hochzahl und auf groß und klein.`,
          explanation: {
            detailed: T`$${pow10Tex(k)}$ ist der Vorsatz ${prefix.name} mit dem Zeichen $\mathrm{${prefix.tex.trim()}}$. Die Zahl davor bleibt stehen: $${givenTex} = ${right}$.`,
            short: T`$${pow10Tex(k)}$ heißt ${prefix.name}.`,
          },
          established: T`${givenTex} = ${right}`,
          cards,
          numeric,
        },
      ],
      cards,
      resultLatex: T`${givenTex} = ${right}`,
    },
    form: `vorsatz-ablesen:${level}:${item.p}${item.base}`,
    substance: item.id,
  }
}

// --- Klausurniveau: Größen mit Vorsätzen in eine Formel einsetzen ---

type Operand = { readonly sym: string; readonly p: string; readonly base: string; readonly values: readonly string[] }
type FormulaSpec = {
  readonly id: string
  // Größe links und ihre Einheit ohne Vorsatz
  readonly sym: string
  readonly base: string
  // Teilen (a / b) oder Malnehmen (a · b); bei f = 1/T nur b
  readonly op: 'div' | 'mul' | 'inv'
  readonly a?: readonly Operand[]
  readonly b: readonly Operand[]
  readonly text: string
  // frei (M10 Schritt 1a-3): Einheit einer anderen Größe unter den Knöpfen (die einer Angabe) und, wenn genauer als der
  // Name aus der Einheit, der Name der gesuchten Größe mit Artikel
  readonly other: string
  readonly asked?: string
}

export const FORMULAS: readonly FormulaSpec[] = [
  {
    id: 'leistung',
    sym: 'P',
    base: 'W',
    op: 'div',
    a: [
      { sym: 'W', p: 'k', base: 'J', values: ['1,8', '2,4', '7,2', '0,9'] },
      { sym: 'W', p: 'M', base: 'J', values: ['3,6', '1,2'] },
      { sym: 'W', p: 'm', base: 'J', values: ['45', '12', '6'] },
    ],
    b: [
      { sym: 't', p: 'm', base: 's', values: ['30', '1,5', '12', '60'] },
      { sym: 't', p: 'µ', base: 's', values: ['40', '150'] },
      { sym: 't', p: 'k', base: 's', values: ['1,2', '3,6'] },
    ],
    text: T`Ein Gerät setzt die Energie $W$ in der Zeit $t$ um. Berechne die Leistung $P = \frac{W}{t}$.`,
    other: 'J',
  },
  {
    id: 'energie',
    sym: 'E',
    base: 'J',
    op: 'mul',
    a: [
      { sym: 'P', p: 'k', base: 'W', values: ['2,5', '1,2', '4'] },
      { sym: 'P', p: 'M', base: 'W', values: ['1,5', '2'] },
      { sym: 'P', p: 'm', base: 'W', values: ['60', '250'] },
    ],
    b: [
      { sym: 't', p: 'm', base: 's', values: ['0,4', '20', '2,5'] },
      { sym: 't', p: 'µ', base: 's', values: ['50', '8'] },
      { sym: 't', p: 'k', base: 's', values: ['3,6', '7,2'] },
    ],
    text: T`Ein Puls mit der Leistung $P$ dauert die Zeit $t$. Berechne die Energie $E = P \cdot t$.`,
    other: 'W',
  },
  {
    id: 'arbeit',
    sym: 'W',
    base: 'J',
    op: 'mul',
    a: [
      { sym: 'F', p: 'k', base: 'N', values: ['2,4', '1,5', '12'] },
      { sym: 'F', p: 'm', base: 'N', values: ['15', '250'] },
      { sym: 'F', p: 'M', base: 'N', values: ['1,2', '2,5'] },
    ],
    b: [
      { sym: 's', p: 'm', base: 'm', values: ['3,5', '20', '0,8'] },
      { sym: 's', p: 'k', base: 'm', values: ['1,2', '0,5'] },
      { sym: 's', p: 'c', base: 'm', values: ['40', '25'] },
    ],
    text: T`Eine Kraft $F$ verschiebt einen Körper um die Strecke $s$ in ihrer Richtung. Berechne die Arbeit $W = F \cdot s$.`,
    other: 'N',
    asked: 'eine Arbeit',
  },
  {
    id: 'frequenz',
    sym: 'f',
    base: 'Hz',
    op: 'inv',
    b: [
      { sym: 'T', p: 'm', base: 's', values: ['2,5', '0,8', '4', '20'] },
      { sym: 'T', p: 'µ', base: 's', values: ['40', '2', '0,5', '125'] },
      { sym: 'T', p: 'n', base: 's', values: ['0,8', '2,5', '4'] },
      { sym: 'T', p: 'p', base: 's', values: ['500', '250'] },
      { sym: 'T', p: 'k', base: 's', values: ['2', '4'] },
    ],
    text: T`Eine Schwingung hat die Periodendauer $T$. Berechne die Frequenz $f = \frac{1}{T}$.`,
    other: 's',
  },
  {
    id: 'kraft',
    sym: 'F',
    base: 'N',
    op: 'mul',
    a: [
      { sym: 'm', p: 'm', base: 'g', values: ['800', '250', '40'] },
      { sym: 'm', p: '', base: 'g', values: ['250', '40', '1500'] },
      { sym: 'm', p: 'µ', base: 'g', values: ['500', '20'] },
    ],
    b: [{ sym: 'a', p: '', base: 'm/s^2', values: ['4', '9,81', '120', '2,5'] }],
    text: T`Ein Körper mit der Masse $m$ wird mit $a$ beschleunigt. Berechne die Kraft $F = m \cdot a$.`,
    other: 'kg',
  },
]

// SI-Faktor eines Operanden (Gramm: 10⁻³ kg, also Vorsatz minus 3)
const siExp = (o: Operand) => (o.p === '' ? 0 : expOf(o.p)) + (o.base === 'g' ? -3 : 0)
const siBase = (o: Operand) => (o.base === 'g' ? 'kg' : o.base)

// Ergebnis mit dem Vorsatz, bei dem die Zahl zwischen 1 und 1000 liegt
const PREFIX_STEPS = ['p', 'n', 'µ', 'm', '', 'k', 'M', 'G', 'T']
function bestPrefix(value: Rational): string {
  const e = Math.floor(Math.log10(Math.abs(Number(value.n) / Number(value.d))) + 1e-12)
  const k = Math.floor(e / 3) * 3
  return PREFIX_STEPS.find((p) => (p === '' ? 0 : expOf(p)) === k) ?? ''
}

// jede Verbindung aus Formel und Einheiten der Angaben gleich oft (seit 1b-2b; vorher jede Formel gleich oft, dann kamen die
// Verbindungen von Formeln mit wenigen Einheiten zu oft dran)
const FORMULA_POOL: readonly FormulaSpec[] = FORMULAS.flatMap((f) => Array.from({ length: (f.a?.length ?? 1) * f.b.length }, () => f))

function formulaTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, formulaId?: string): PhysCalc | null {
  const spec = FORMULAS.find((f) => f.id === formulaId) ?? rng.pick(FORMULA_POOL)
  const a = spec.a ? rng.pick(spec.a) : undefined
  const b = rng.pick(spec.b)
  const va = a ? parseDecimal(rng.pick(a.values))! : rat(1)
  const vb = parseDecimal(rng.pick(b.values))!
  const ea = a ? siExp(a) : 0
  const eb = siExp(b)
  // Wert in SI: Mantissen und Zehnerpotenzen
  const combine = (xa: Rational, ka: number, xb: Rational, kb: number) => (spec.op === 'mul' ? ratMul(ratMul(xa, xb), pow10(ka + kb)) : ratMul(ratDiv(xa, xb), pow10(ka - kb)))
  const correct = combine(va, ea, vb, eb)
  const prefix = bestPrefix(correct)
  const inPrefix = ratDiv(correct, pow10(prefix === '' ? 0 : expOf(prefix)))
  // die Zahl mit Vorsatz soll höchstens drei gültige Ziffern haben (Klausur: mit Taschenrechner, aber ohne Rundung hier)
  if (formatLatex(inPrefix, { significant: 6 }) !== formatLatex(inPrefix, { significant: 3 })) return null

  const opTex = (o: Operand, x: Rational) => T`${given(x)}\,${unitLatex(unit(o.p + o.base))}`
  const siTex = (o: Operand, x: Rational, k: number) => (k === 0 ? T`${given(x)}\,${unitLatex(unit(siBase(o)))}` : T`${given(x)} \cdot ${pow10Tex(k)}\,${unitLatex(unit(siBase(o)))}`)
  const formula = (ta: string, tb: string) => (spec.op === 'mul' ? T`${spec.sym} = ${ta} \cdot ${tb}` : spec.op === 'div' ? T`${spec.sym} = \frac{${ta}}{${tb}}` : T`${spec.sym} = \frac{1}{${tb}}`)
  const givenLine = [a ? T`${a.sym} = ${opTex(a, va)}` : '', T`${b.sym} = ${opTex(b, vb)}`].filter((x) => x !== '').join(T`,\quad `)
  const cards = ['phys-vorsaetze', 'phys-zehnerpotenzen']

  // Schritt 1: einsetzen mit Zehnerpotenzen. Falsche Fassungen je Größe mit Vorsatz (oder in Gramm): nicht umgerechnet,
  // Vorzeichen der Hochzahl, benachbarter Vorsatz
  const inserted = formula(a ? siTex(a, va, ea) : '', siTex(b, vb, eb))
  type Variant = { readonly rule: string; readonly ka: number; readonly kb: number }
  const variants: Variant[] = []
  const operands = [...(a ? [{ o: a, which: 'a' as const }] : []), { o: b, which: 'b' as const }]
  for (const { o, which } of operands) {
    if (o.p === '' && o.base !== 'g') continue
    const gram = o.base === 'g' ? -3 : 0
    const put = (rule: string, x: number) => variants.push(which === 'a' ? { rule, ka: x, kb: eb } : { rule, ka: ea, kb: x })
    // nicht umgerechnet: Zahl so übernommen, als stünde die SI-Einheit da (bei Milligramm nur Gramm zu Kilogramm gerechnet)
    put('phys-vorsatz-nicht-umgerechnet', o.base === 'g' && o.p !== '' ? gram : 0)
    // Gramm in Kilogramm mit falschem Vorzeichen der Hochzahl (mal 1000 statt durch 1000)
    if (o.base === 'g' && o.p === '') put('phys-vorsatz-vorzeichen', 3)
    if (o.p !== '') {
      put('phys-vorsatz-vorzeichen', -expOf(o.p) + gram)
      for (const n of NEIGHBORS[o.p] ?? []) put('phys-vorsatz-nachbar', expOf(n) + gram)
    }
  }
  const insertWrong: WrongValue[] = variants.map((v) => {
    const tex = formula(a ? siTex(a, va, v.ka) : '', siTex(b, vb, v.kb))
    return { rule: v.rule, key: tex, content: `$${tex}$` }
  })
  const insertChoices = physChoices(rng, { key: inserted, content: `$${inserted}$` }, insertWrong, focus)
  if (insertChoices.length < 3) return null

  // Schritt 2: in SI ausrechnen; beim Teilen auch die Hochzahlen addiert
  const siResult = (r: Rational) => T`${formatLatex(r, { significant: 3, scientific: true })}\,${unitLatex(unit(spec.base))}`
  const siWrongValues: { rule: string; value: Rational }[] = []
  if (spec.op === 'div') siWrongValues.push({ rule: 'phys-potenz-addiert', value: ratMul(ratDiv(va, vb), pow10(ea + eb)) })
  if (spec.op === 'inv') siWrongValues.push({ rule: 'phys-potenz-addiert', value: ratMul(ratDiv(rat(1), vb), pow10(eb)) })
  for (const v of variants) siWrongValues.push({ rule: v.rule, value: combine(va, v.ka, vb, v.kb) })
  const siCorrect = siResult(correct)
  const siWrong = tolerantWrongs(correct, siWrongValues, siResult)
  const siChoices = physChoices(rng, { key: siCorrect, content: `$${siCorrect}$` }, siWrong, focus)
  if (siChoices.length < 3) return null

  // Schritt 3: mit passendem Vorsatz (gleiche Zahl, anderer Vorsatz ist eine andere Größe)
  const withP = (p: string) => T`${formatLatex(inPrefix, { significant: 3 })}\,${unitLatex(unit(p + spec.base))}`
  const final = withP(prefix)
  const finalWrong: WrongValue[] = []
  const mirrored = prefix === '' ? undefined : PREFIX_STEPS.find((p) => p !== '' && expOf(p) === -expOf(prefix))
  const others: { p: string; rule: string }[] = [
    ...(CASE_SWAP[prefix] ? [{ p: CASE_SWAP[prefix], rule: 'phys-gross-klein' }] : []),
    ...(mirrored && mirrored !== CASE_SWAP[prefix] ? [{ p: mirrored, rule: 'phys-vorsatz-vorzeichen' }] : []),
    ...(prefix === '' ? ['k', 'm'] : [...(NEIGHBORS[prefix] ?? []).filter((n) => PREFIX_STEPS.includes(n)), ...(prefix === 'k' || prefix === 'm' ? [''] : [])]).map((p) => ({ p, rule: 'phys-vorsatz-nachbar' })),
  ]
  for (const { p, rule } of others) finalWrong.push({ rule, key: withP(p), content: `$${withP(p)}$` })
  const finalChoices = physChoices(rng, { key: final, content: `$${final}$` }, finalWrong, focus)
  if (finalChoices.length < 3) return null

  // frei (M10 Schritt 1a-3): das Ergebnis mit einer Einheit zum Antippen. Jede passende zählt: die SI-Einheit, der passende
  // Vorsatz und einer weiter weg von SI (bei SI selbst Milli und Kilo), dazu die Einheit einer Angabe (andere Größe).
  // Fehlerwerte in SI: erst die der Rechnung, dann die falschen Vorsätze
  const step = PREFIX_STEPS.indexOf(prefix)
  const outward = step === PREFIX_STEPS.indexOf('') ? ['m', 'k'] : [PREFIX_STEPS[step > PREFIX_STEPS.indexOf('') ? step + 1 : step - 1] ?? PREFIX_STEPS[step > PREFIX_STEPS.indexOf('') ? step - 1 : step + 1]]
  const sameKind = PREFIX_STEPS.filter((p) => p === '' || p === prefix || outward.includes(p))
  const prefixValue = (p: string) => ratMul(inPrefix, pow10(p === '' ? 0 : expOf(p)))
  const numeric = physNumeric(
    correct,
    [...siWrong, ...others.map(({ p, rule }) => ({ rule, value: prefixValue(p) }))],
    unitLatex(unit(spec.base)),
    { units: unitChoices(spec.base, [...sameKind.map((p) => p + spec.base), spec.other], spec.asked) },
  )

  const kTotal = spec.op === 'mul' ? ea + eb : spec.op === 'div' ? ea - eb : -eb
  const steps: GuidedStep[] = [
    {
      id: 'einsetzen',
      title: 'Einsetzen',
      question: 'Wie sieht die Formel mit Zehnerpotenzen statt Vorsätzen aus?',
      choices: insertChoices,
      hint: 'Ersetze jeden Vorsatz durch seine Zehnerpotenz. Gramm wird zu Kilogramm: Das sind noch einmal drei Zehnerpotenzen.',
      explanation: {
        detailed: T`Jeder Vorsatz wird durch seine Zehnerpotenz ersetzt, dann stehen alle Größen in SI-Einheiten: $${inserted}$.`,
        short: T`$${inserted}$`,
      },
      established: inserted,
      cards,
    },
    {
      id: 'si',
      title: 'In SI-Einheiten',
      question: T`Wie groß ist $${spec.sym}$ in $${unitLatex(unit(spec.base))}$?`,
      choices: siChoices,
      hint: spec.op === 'mul' ? 'Zahlen malnehmen, Hochzahlen addieren.' : 'Zahlen teilen, die Hochzahl des Nenners abziehen.',
      explanation: {
        detailed: T`Zahlen und Zehnerpotenzen getrennt: ${spec.op === 'mul' ? 'beim Malnehmen werden die Hochzahlen addiert' : 'beim Teilen wird die Hochzahl des Nenners abgezogen'}, zusammen also $${pow10Tex(kTotal)}$. Ergebnis: $${spec.sym} = ${siCorrect}$.`,
        short: T`$${spec.sym} = ${siCorrect}$`,
      },
      established: T`${spec.sym} = ${siCorrect}`,
      cards,
    },
    {
      id: 'vorsatz',
      title: 'Mit Vorsatz',
      question: 'Wie schreibt man das Ergebnis mit einem passenden Vorsatz?',
      choices: finalChoices,
      hint: 'Wähle den Vorsatz so, dass die Zahl zwischen 1 und 1000 liegt.',
      explanation: {
        detailed: T`Passend ist der Vorsatz, bei dem die Zahl zwischen 1 und 1000 liegt: $${siCorrect} = ${final}$.`,
        short: T`$${spec.sym} = ${final}$`,
      },
      established: T`${spec.sym} = ${final}`,
      cards,
      numeric,
    },
  ]
  return {
    task: {
      ref,
      instruction: 'Setze ein und rechne aus',
      note: spec.text,
      functionLatex: givenLine,
      steps,
      cards,
      resultLatex: T`${spec.sym} = ${final}`,
      answerLabel: spec.sym,
    },
    form: `vorsatz-formel:${level}:${spec.id}:${a ? a.p + a.base : ''}:${b.p}${b.base}`,
    substance: spec.id,
  }
}

const RULES = ['phys-vorsatz-vorzeichen', 'phys-vorsatz-nachbar', 'phys-gross-klein', 'phys-faktor-falsch-herum', 'phys-vorsatz-richtung', 'phys-potenz-addiert', 'phys-vorsatz-nicht-umgerechnet']

export const VORSAETZE_GENERATORS: readonly PhysGenerator[] = [
  {
    kind: 'vorsatz-potenz',
    part: 'vorsaetze',
    free: true,
    weights: { 1: 2, 2: 1 },
    errors: ['phys-vorsatz-vorzeichen', 'phys-vorsatz-nachbar', 'phys-gross-klein', 'phys-faktor-falsch-herum'],
    generate: (level, rng, ref, focus) => chainTask('potenz', level, rng, ref, focus),
    example: (level, rng, sub) => chainTask('potenz', level, rng, { level, seed: 1 }, undefined, sub),
  },
  {
    kind: 'vorsatz-ablesen',
    part: 'vorsaetze',
    free: true,
    weights: { 1: 1 },
    errors: ['phys-vorsatz-vorzeichen', 'phys-vorsatz-nachbar', 'phys-gross-klein'],
    generate: (level, rng, ref, focus) => toPrefixTask(level, rng, ref, focus),
    example: (level, rng, sub) => toPrefixTask(level, rng, { level, seed: 1 }, undefined, sub),
  },
  {
    kind: 'vorsatz-wechsel',
    part: 'vorsaetze',
    free: true,
    // Klausurniveau seit 1b-2b gleich oft wie „vorsatz-formel“ (vorher 1 zu 2): Die Formeln haben nur 35 Formen, so kamen
    // unter 200 Aufgaben oft weniger als 65 verschiedene vor
    weights: { 2: 2, 3: 1.5 },
    errors: ['phys-vorsatz-vorzeichen', 'phys-vorsatz-nachbar', 'phys-gross-klein', 'phys-faktor-falsch-herum', 'phys-vorsatz-richtung'],
    generate: (level, rng, ref, focus) => chainTask('wechsel', level, rng, ref, focus),
    example: (level, rng, sub) => chainTask('wechsel', level, rng, { level, seed: 1 }, undefined, sub),
  },
  {
    kind: 'vorsatz-formel',
    part: 'vorsaetze',
    free: true,
    weights: { 3: 1.5 },
    errors: ['phys-vorsatz-vorzeichen', 'phys-vorsatz-nachbar', 'phys-gross-klein', 'phys-potenz-addiert', 'phys-vorsatz-nicht-umgerechnet'],
    generate: (level, rng, ref, focus) => formulaTask(level, rng, ref, focus),
    example: (level, rng, sub) => formulaTask(level, rng, { level, seed: 1 }, undefined, sub),
  },
]

export const VORSAETZE_RULES = RULES
export const prefixAtom = (p: string, base: string) => atomOf(p + base)
