import type { GuidedStep } from '../../guided/types.ts'
import { type Rational, rat, ratDiv, ratMul, ratToNumber } from '../../rational.ts'
import type { Rng } from '../../random/rng.ts'
import type { Level, TaskRef } from '../../tasks/taskNumber.ts'
import {
  COUNT_RULES,
  type CountRule,
  type Measured,
  type RangeRule,
  countOf,
  decimalsOf,
  displayOf,
  exponentOf,
  fixedLatex,
  lastPlaceOf,
  markedLatex,
  maskWith,
  measured,
  measuredLatex,
  pow10,
  rangeOf,
  roundTo,
  roundToDecimals,
  roundsUp,
  sigDigits,
  significantMask,
  valueOf,
  writeDigits,
  zeroKinds,
} from '../digits.ts'
import { rangeLine, roundLine } from '../numberLine.ts'
import { type PhysCalc, type PhysGenerator, type WrongValue, physChoices } from './shared.ts'

// Baustein „Signifikante Stellen“ (M10 Schritt 1b-1, docs/PHYSIK.md „Grundlagen: Einheiten, Messen, Runden“), drei
// Rechenarten:
// - „stellen-zaehlen“: Welche Ziffern eines Messwerts sind signifikant? (Grundlagen eine Art von Nullen, Vertiefung zwei und
//   danach die Zehnerpotenz, Klausurniveau erst in eine andere Einheit umrechnen und dann zählen)
// - „genauigkeit“: Zwischen welchen Werten liegt der wahre Wert einer gerundeten Angabe? (Grundlagen ohne Zehnerpotenz,
//   Vertiefung mit Null am Ende oder Zehnerpotenz, Klausurniveau in einer anderen Einheit)
// - „runden“: Ergebnis eines Produkts oder Quotienten sinnvoll runden (Grundlagen nur das Ergebnis, ab Vertiefung erst die
//   Zahl der Stellen; Klausurniveau mit Zwischenergebnis, das man nicht vorher runden darf, und Zehnerpotenz, wo eine Zahl
//   sonst mehrdeutig wäre).
// Typische Fehler aus PHYSIK.md: führende Nullen mitgezählt, Null am Ende oder zwischen Ziffern nicht gezählt,
// Nachkommastellen statt signifikanter Stellen, ± eine ganze Einheit, Anzeige übernommen, nach der genauesten Angabe
// gerundet, abgeschnitten, zu früh gerundet, mehrdeutig ohne Zehnerpotenz, genaue Zahlen mitgezählt. Kein freier Modus:
// Die Toleranz beim Eintippen kann das Runden nicht prüfen (docs/ENTSCHEIDUNGEN.md, 16.11.2026).

const T = String.raw

export const STELLEN_CARDS = { zaehlen: 'phys-stellen', genauigkeit: 'phys-genauigkeit', runden: 'phys-runden' } as const

const stellen = (n: number) => (n === 1 ? '1 Stelle' : `${n} Stellen`)
const numberWord = (n: number) => ['null', 'eine', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht'][n] ?? String(n)
const withUnit = (tex: string, unit: string) => (unit ? T`${tex}\,${unit}` : tex)

// ---------------------------------------------------------------- Messwerte (Zählen, Genauigkeit)

type Reading = { readonly id: string; readonly text: string; readonly unit: string; readonly values: readonly string[] }

const MM = T`\mathrm{mm}`
const M = T`\mathrm{m}`
const S = T`\mathrm{s}`

// @ steht für den Messwert mit Einheit
export const READINGS: readonly Reading[] = [
  { id: 'welle', text: 'Die Schieblehre zeigt für den Durchmesser einer Welle @.', unit: MM, values: ['12,50', '8,05', '20,40', '15,02', '30,0'] },
  { id: 'blech', text: 'Mit der Bügelmessschraube misst du die Dicke eines Blechs: @.', unit: MM, values: ['0,850', '1,205', '2,030', '1,50'] },
  { id: 'folie', text: 'Eine Folie ist @ dick.', unit: MM, values: ['0,075', '0,0950', '0,050', '0,105'] },
  { id: 'fallzeit', text: 'Die Stoppuhr zeigt für den Fall eines Steins @.', unit: S, values: ['1,40', '2,05', '10,30', '0,90'] },
  { id: 'probe', text: 'Die Analysenwaage zeigt für eine Probe @.', unit: T`\mathrm{g}`, values: ['0,0450', '1,2030', '0,0072', '12,500', '0,1050'] },
  { id: 'zylinder', text: 'Im Messzylinder stehen @ Wasser.', unit: T`\mathrm{mL}`, values: ['25,0', '40,5', '102,5', '8,50'] },
  { id: 'raum', text: 'Das Maßband zeigt für die Länge eines Raums @.', unit: M, values: ['4,305', '6,20', '10,05', '3,0'] },
  { id: 'faden', text: 'Ein Fadenpendel ist @ lang.', unit: M, values: ['0,800', '1,050', '0,0950', '1,20'] },
  { id: 'kugel', text: 'Eine Stahlkugel hat den Durchmesser @.', unit: M, values: ['0,0120', '0,00850', '0,0205', '0,0080'] },
  { id: 'blitz', text: 'Ein Lichtblitz dauert @.', unit: S, values: ['0,00250', '0,0405', '0,0008', '0,0012'] },
  { id: 'flasche', text: 'Eine Flasche fasst @.', unit: T`\mathrm{L}`, values: ['0,750', '1,50', '0,330', '0,0500'] },
  { id: 'turm', text: 'Ein Turm ist @ hoch.', unit: M, values: ['102,5', '60,50', '45,05', '120,0'] },
  { id: 'fallhoehe', text: 'Ein Stein fällt aus @ Höhe.', unit: M, values: ['20,0', '5,05', '12,50', '0,80'] },
  { id: 'haar', text: 'Ein Haar ist @ dick.', unit: MM, values: ['0,070', '0,0850', '0,065'] },
  { id: 'draht', text: 'Ein Draht hat den Durchmesser @.', unit: MM, values: ['0,50', '1,05', '0,250', '2,00'] },
  { id: 'periode', text: 'Ein Pendel braucht für eine Schwingung @.', unit: S, values: ['2,00', '1,050', '0,950', '1,0805'] },
  { id: 'auto', text: 'Ein Auto hat die Masse @.', unit: T`\mathrm{t}`, values: ['1,250', '1,05', '0,980'] },
  { id: 'laufbahn', text: 'Eine Laufbahn ist @ lang.', unit: M, values: ['400,0', '100,00', '1205,0'] },
  { id: 'tisch', text: 'Ein Tisch ist @ lang.', unit: M, values: ['1,600', '0,750', '2,05'] },
  { id: 'reifen', text: 'Im Reifen herrscht ein Überdruck von @.', unit: T`\mathrm{bar}`, values: ['2,50', '2,05', '1,80', '2,20'] },
  // mit Zehnerpotenz (nur Genauigkeit, Vertiefung)
  { id: 'sonne', text: 'Die Erde ist im Mittel @ von der Sonne entfernt.', unit: M, values: ['1,50e11', '1,496e11'] },
  { id: 'licht', text: 'Licht ist im Vakuum @ schnell.', unit: T`\mathrm{m/s}`, values: ['3,00e8', '2,998e8'] },
  { id: 'jahr', text: 'Ein Jahr dauert rund @.', unit: S, values: ['3,16e7', '3,2e7'] },
  { id: 'erde', text: 'Die Erde hat die Masse @.', unit: T`\mathrm{kg}`, values: ['5,97e24', '6,0e24'] },
  { id: 'gruen', text: 'Grünes Licht hat die Wellenlänge @.', unit: M, values: ['5,3e-7', '5,32e-7'] },
  { id: 'haar-m', text: 'Ein Haar ist @ dick.', unit: M, values: ['7,0e-5', '8,5e-5'] },
]

// Umrechnen und dann zählen bzw. den Bereich angeben (Klausurniveau): Angabe in from, gefragt in to; shift: Hochzahl der
// Umrechnung (2,50 km in m: 3)
type Converted = { readonly id: string; readonly text: string; readonly values: readonly string[]; readonly from: string; readonly to: string; readonly toName: string; readonly shift: number }

export const CONVERTED: readonly Converted[] = [
  { id: 'wegweiser', text: 'Ein Wegweiser nennt bis zur Hütte @.', values: ['2,50', '2,5', '12,0'], from: T`\mathrm{km}`, to: M, toName: 'Metern', shift: 3 },
  { id: 'nagel', text: 'Ein Nagel ist @ lang.', values: ['4,50', '4,5', '6,0'], from: T`\mathrm{cm}`, to: M, toName: 'Metern', shift: -2 },
  { id: 'schraube', text: 'Eine Schraube hat den Durchmesser @.', values: ['8,0', '12,50', '5,5'], from: MM, to: M, toName: 'Metern', shift: -3 },
  { id: 'zucker', text: 'Ein Stück Zucker wiegt @.', values: ['3,50', '2,8'], from: T`\mathrm{g}`, to: T`\mathrm{kg}`, toName: 'Kilogramm', shift: -3 },
  { id: 'dose', text: 'In einer Dose sind @ Saft.', values: ['250,0', '330,0', '500,0'], from: T`\mathrm{mL}`, to: T`\mathrm{L}`, toName: 'Litern', shift: -3 },
  { id: 'presse', text: 'Eine Presse drückt mit @.', values: ['1,20', '2,5', '0,85'], from: T`\mathrm{kN}`, to: T`\mathrm{N}`, toName: 'Newton', shift: 3 },
  { id: 'wlan', text: 'Ein WLAN funkt mit @.', values: ['2,4', '5,0'], from: T`\mathrm{GHz}`, to: T`\mathrm{Hz}`, toName: 'Hertz', shift: 9 },
  { id: 'windrad', text: 'Ein Windrad leistet @.', values: ['3,5', '4,20'], from: T`\mathrm{MW}`, to: T`\mathrm{W}`, toName: 'Watt', shift: 6 },
  { id: 'laserpuls', text: 'Ein Laserpuls dauert @.', values: ['4,7', '12,0'], from: T`\mathrm{\mu s}`, to: S, toName: 'Sekunden', shift: -6 },
  { id: 'lkw', text: 'Ein Lastwagen hat die Masse @.', values: ['7,5', '12,0'], from: T`\mathrm{t}`, to: T`\mathrm{kg}`, toName: 'Kilogramm', shift: 3 },
  { id: 'koffer', text: 'Ein Koffer wiegt @.', values: ['5,00', '18,5'], from: T`\mathrm{kg}`, to: T`\mathrm{g}`, toName: 'Gramm', shift: 3 },
  { id: 'lager', text: 'Das Spiel eines Lagers beträgt @.', values: ['15', '8,5'], from: T`\mathrm{\mu m}`, to: MM, toName: 'Millimetern', shift: -3 },
  { id: 'kabel', text: 'Ein Kabel ist @ dick.', values: ['0,85', '1,20'], from: T`\mathrm{cm}`, to: M, toName: 'Metern', shift: -2 },
  { id: 'loeffel', text: 'Ein Teelöffel fasst @.', values: ['5,0', '2,5'], from: T`\mathrm{mL}`, to: T`\mathrm{L}`, toName: 'Litern', shift: -3 },
  { id: 'muenze', text: 'Eine Münze wiegt @.', values: ['7,50', '3,9'], from: T`\mathrm{g}`, to: T`\mathrm{kg}`, toName: 'Kilogramm', shift: -3 },
  { id: 'reaktion', text: 'Die Reaktionszeit beträgt @.', values: ['180,5', '250,0'], from: T`\mathrm{ms}`, to: S, toName: 'Sekunden', shift: -3 },
  { id: 'schritt', text: 'Ein Schritt ist @ lang.', values: ['75,0', '82'], from: T`\mathrm{cm}`, to: M, toName: 'Metern', shift: -2 },
  { id: 'tablette', text: 'Eine Tablette enthält @ Wirkstoff.', values: ['250,0', '400,0', '125'], from: T`\mathrm{mg}`, to: T`\mathrm{g}`, toName: 'Gramm', shift: -3 },
]

const readingText = (text: string, m: Measured, unit: string) => text.replace('@', `$${withUnit(measuredLatex(m), unit)}$`)

// Art der Nullen als Kürzel für die Form: f führend, z zwischen, e am Ende
const kindsKey = (m: Measured) => {
  const k = zeroKinds(m)
  return `${k.lead ? 'f' : ''}${k.middle ? 'z' : ''}${k.trail ? 'e' : ''}` || 'o'
}
const kindCount = (m: Measured) => kindsKey(m).replace('o', '').length

// Antwort beim Zählen: Zahl mit unterstrichenen Ziffern und Anzahl
const countContent = (m: Measured, mask: readonly boolean[]) => `$${markedLatex(m, mask)}$: ${stellen(countOf(mask))}`
const countWrongs = (m: Measured): WrongValue[] =>
  COUNT_RULES.flatMap((rule) => {
    const mask = maskWith(m, rule)
    return countOf(mask) === 0 ? [] : [{ rule, key: mask.join(), content: countContent(m, mask) }]
  })

// Wie viele unterschiedliche falsche Antworten gibt es beim Zählen?
const countWrongVariety = (m: Measured) => new Set(countWrongs(m).map((w) => w.key).filter((k) => k !== significantMask(m).join())).size

function countExplanation(m: Measured): string {
  const n = sigDigits(m)
  const digits = m.mantissa.replace(',', '')
  const first = digits.search(/[1-9]/)
  const lastNonZero = digits.length - 1 - [...digits].reverse().join('').search(/[1-9]/)
  const middle = [...digits.slice(first, lastNonZero + 1)].filter((d) => d === '0').length
  const trail = digits.length - 1 - lastNonZero
  const parts = [T`Signifikant sind alle Ziffern ab der ersten, die nicht $0$ ist: $${markedLatex(m, significantMask(m))}$, also ${numberWord(n)} signifikante ${n === 1 ? 'Stelle' : 'Stellen'}.`]
  if (first === 1) parts.push('Die Null davor zeigt nur, wo das Komma steht, und zählt nicht.')
  if (first > 1) parts.push('Die Nullen davor zeigen nur, wo das Komma steht, und zählen nicht.')
  if (middle === 1) parts.push('Die Null zwischen den anderen Ziffern zählt mit.')
  if (middle > 1) parts.push('Die Nullen zwischen den anderen Ziffern zählen mit.')
  if (trail === 1) parts.push('Die Null am Ende zählt auch: Sie wurde mitgemessen.')
  if (trail > 1) parts.push('Die Nullen am Ende zählen auch: Sie wurden mitgemessen.')
  return parts.join(' ')
}

const COUNT_HINT = 'Zähle ab der ersten Ziffer, die nicht 0 ist, alle Ziffern bis zum Ende, auch Nullen.'

function countStep(m: Measured, unit: string, rng: Rng, focus: string | undefined): GuidedStep | null {
  const right = significantMask(m)
  const choices = physChoices(rng, { key: right.join(), content: countContent(m, right) }, countWrongs(m), focus)
  if (choices.length < 3) return null
  const n = sigDigits(m)
  return {
    id: 'zaehlen',
    title: 'Signifikante Stellen',
    question: `Welche Ziffern von $${withUnit(measuredLatex(m), unit)}$ sind signifikant?`,
    choices,
    hint: COUNT_HINT,
    explanation: { detailed: countExplanation(m), short: T`$${markedLatex(m, right)}$: ${stellen(n)}.` },
    established: withUnit(markedLatex(m, right), unit),
    cards: [STELLEN_CARDS.zaehlen],
  }
}

// Fehler, die nur im Schritt „Zehnerpotenz“ vorkommen (Vertiefung)
const POWER_RULES: readonly string[] = ['phys-stellen-angehaengt', 'phys-potenz-vorzeichen', 'phys-potenz-verzaehlt']

// signifikante Ziffern ohne Komma: „0,0450“ → „450“
const sigString = (m: Measured) => m.mantissa.replace(',', '').replace(/^0+/, '')

// Falsche Schreibweisen mit Zehnerpotenz: Null am Ende weggelassen, Null angehängt, Hochzahl mit falschem Vorzeichen, Komma
// um eine Stelle verzählt (dir: eine Stelle zu weit bzw. zu kurz)
export function powerWrongs(m: Measured, dir: 1 | -1): { rule: string; value: Measured }[] {
  const digits = sigString(m)
  const e = exponentOf(valueOf(m))
  const out: { rule: string; value: Measured }[] = []
  if (digits.endsWith('0')) out.push({ rule: 'phys-stellen-endnull', value: writeDigits(digits.replace(/0+$/, ''), e, true) })
  out.push({ rule: 'phys-stellen-angehaengt', value: writeDigits(`${digits}0`, e, true) })
  out.push({ rule: 'phys-potenz-vorzeichen', value: writeDigits(digits, -e, true) })
  out.push({ rule: 'phys-potenz-verzaehlt', value: writeDigits(digits, e + dir, true) })
  return out
}

// Zehnerpotenz, ohne an der Genauigkeit etwas zu ändern (Vertiefung): nur bei Zahlen ab 100 oder unter 0,01
function powerStep(m: Measured, unit: string, rng: Rng, focus: string | undefined): GuidedStep | null {
  const v = valueOf(m)
  const e = exponentOf(v)
  if (Math.abs(e) < 2) return null
  const digits = sigString(m)
  const right = writeDigits(digits, e, true)
  const tex = (x: Measured) => withUnit(measuredLatex(x), unit)
  const wrong: WrongValue[] = powerWrongs(m, rng.next() < 0.5 ? 1 : -1).map((w) => ({ rule: w.rule, key: measuredLatex(w.value), content: `$${tex(w.value)}$` }))
  const choices = physChoices(rng, { key: measuredLatex(right), content: `$${tex(right)}$` }, wrong, focus)
  if (choices.length < 3) return null
  const n = digits.length
  const move = e < 0 ? `um ${numberWord(-e)} Stellen nach rechts` : `um ${numberWord(e)} Stellen nach links`
  return {
    id: 'potenz',
    title: 'Zehnerpotenz',
    question: 'Wie schreibst du die Angabe mit Zehnerpotenz, ohne an ihrer Genauigkeit etwas zu ändern?',
    choices,
    hint: 'Vor dem Komma steht genau eine Ziffer, die nicht 0 ist. Wohin wandert das Komma, und bleiben alle signifikanten Ziffern stehen?',
    explanation: {
      detailed: T`Das Komma wandert ${move}, also ist die Hochzahl $${e}$. Alle ${numberWord(n)} signifikanten Ziffern bleiben stehen, auch Nullen am Ende: $${measuredLatex(m)} = ${measuredLatex(right)}$.`,
      short: T`$${measuredLatex(m)} = ${measuredLatex(right)}$`,
    },
    established: tex(right),
    cards: [STELLEN_CARDS.zaehlen],
  }
}

// Angabe in einer anderen Einheit (shift: Hochzahl der Umrechnung) mit denselben signifikanten Ziffern
export const convertedOf = (m: Measured, shift: number) => writeDigits(sigString(m), exponentOf(valueOf(m)) + shift)

// Falsche Umrechnungen: Null am Ende weggelassen, Null angehängt, Vorsatz um eine Zehnerpotenz daneben (dir), ohne
// Zehnerpotenz mehrdeutig
export function convertWrongs(m: Measured, shift: number, dir: 1 | -1): { rule: string; value: Measured }[] {
  const digits = sigString(m)
  const e = exponentOf(valueOf(m)) + shift
  const converted = writeDigits(digits, e)
  const out: { rule: string; value: Measured }[] = []
  if (digits.endsWith('0')) out.push({ rule: 'phys-stellen-endnull', value: writeDigits(digits.replace(/0+$/, ''), e) })
  out.push({ rule: 'phys-stellen-angehaengt', value: writeDigits(`${digits}0`, e) })
  out.push({ rule: 'phys-vorsatz-falsch', value: writeDigits(digits, e + dir) })
  if (converted.exp !== 0 && lastPlaceOf(converted) >= 0) out.push({ rule: 'phys-runden-mehrdeutig', value: { mantissa: valueOf(converted).n.toString(), exp: 0 } })
  return out
}

// Umrechnen, ohne an der Genauigkeit etwas zu ändern (Klausurniveau): dieselben signifikanten Ziffern in der neuen Einheit
function convertStep(c: Converted, m: Measured, rng: Rng, focus: string | undefined): { step: GuidedStep; converted: Measured } | null {
  const converted = convertedOf(m, c.shift)
  const tex = (x: Measured) => withUnit(measuredLatex(x), c.to)
  const wrong: WrongValue[] = convertWrongs(m, c.shift, rng.next() < 0.5 ? 1 : -1).map((w) => ({ rule: w.rule, key: measuredLatex(w.value), content: `$${tex(w.value)}$` }))
  const choices = physChoices(rng, { key: measuredLatex(converted), content: `$${tex(converted)}$` }, wrong, focus)
  if (choices.length < 3) return null
  const given = withUnit(measuredLatex(m), c.from)
  const potenz = converted.exp !== 0 && lastPlaceOf(converted) >= 0 ? ' Ohne Zehnerpotenz bräuchte die Zahl Nullen am Ende, die nicht gemessen wurden; damit wäre sie mehrdeutig.' : ''
  return {
    converted,
    step: {
      id: 'umrechnen',
      title: 'Umrechnen',
      question: `Wie schreibst du $${given}$ in ${c.toName}, ohne an der Genauigkeit etwas zu ändern?`,
      choices,
      hint: 'Beim Umrechnen mit einem Vorsatz ändert sich nur die Stelle des Kommas bzw. die Zehnerpotenz. Die signifikanten Ziffern bleiben dieselben.',
      explanation: {
        detailed: T`Umrechnen mit einem Vorsatz ändert nichts an der Genauigkeit: Die signifikanten Ziffern bleiben dieselben, nur Komma bzw. Zehnerpotenz wandern. $${given} = ${tex(converted)}$.${potenz}`,
        short: T`$${given} = ${tex(converted)}$`,
      },
      established: tex(converted),
      cards: [STELLEN_CARDS.zaehlen],
    },
  }
}

function countTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): PhysCalc | null {
  if (level === 3) return convertCountTask(rng, ref, focus, sub)
  const pool = READINGS.flatMap((r) =>
    r.values.flatMap((text) => {
      const m = measured(text)
      if (m.exp !== 0 || (level === 1 ? kindCount(m) !== 1 : kindCount(m) < 2) || countWrongVariety(m) < 2) return []
      return [{ r, m }]
    }),
  )
  // gezielt üben: nur Werte, bei denen der Fehler eine andere Antwort ergibt (Zehnerpotenz erst ab 100 oder unter 0,01)
  const shows = (m: Measured) => {
    if ((COUNT_RULES as readonly string[]).includes(focus ?? '')) return maskWith(m, focus as CountRule).join() !== significantMask(m).join()
    if (POWER_RULES.includes(focus ?? '')) return level === 2 && Math.abs(exponentOf(valueOf(m))) >= 2
    return true
  }
  const focused = pool.filter((p) => shows(p.m))
  const candidates = (focused.length > 0 ? focused : pool).filter((p) => !sub || p.r.id === sub)
  const { r, m } = rng.pick(candidates.length > 0 ? candidates : pool)
  const steps: GuidedStep[] = []
  const count = countStep(m, r.unit, rng, focus)
  if (!count) return null
  steps.push(count)
  if (level === 2) {
    const power = powerStep(m, r.unit, rng, focus)
    if (power) steps.push(power)
  }
  return {
    task: {
      ref,
      instruction: 'Bestimme die signifikanten Stellen',
      note: readingText(r.text, m, r.unit),
      functionLatex: withUnit(measuredLatex(m), r.unit),
      steps,
      cards: [STELLEN_CARDS.zaehlen],
      resultLatex: withUnit(markedLatex(m, significantMask(m)), r.unit),
      resultNote: `${stellen(sigDigits(m))}.`,
    },
    form: `stellen-zaehlen:${level}:${kindsKey(m)}:${steps.length}`,
    substance: r.id,
  }
}

function convertCountTask(rng: Rng, ref: TaskRef, focus?: string, sub?: string): PhysCalc | null {
  // nur Umrechnungen, nach denen führende Nullen davorstehen (dort gibt es beim Zählen Fehler)
  const pool = CONVERTED.flatMap((c) =>
    c.values.flatMap((text) => {
      const m = measured(text)
      const e = exponentOf(valueOf(m)) + c.shift
      return e < 0 && e >= -3 ? [{ c, m }] : []
    }),
  )
  const candidates = pool.filter((p) => p.c.id === sub)
  const { c, m } = rng.pick(candidates.length > 0 ? candidates : pool)
  const conv = convertStep(c, m, rng, focus)
  if (!conv) return null
  const count = countStep(conv.converted, c.to, rng, focus)
  if (!count) return null
  return {
    task: {
      ref,
      instruction: 'Rechne um und bestimme die signifikanten Stellen',
      note: readingText(c.text, m, c.from),
      functionLatex: T`${withUnit(measuredLatex(m), c.from)} = \;?\;${c.to}`,
      steps: [conv.step, count],
      cards: [STELLEN_CARDS.zaehlen],
      resultLatex: T`${withUnit(measuredLatex(m), c.from)} = ${withUnit(markedLatex(conv.converted, significantMask(conv.converted)), c.to)}`,
      resultNote: `${stellen(sigDigits(m))}, vor und nach dem Umrechnen.`,
    },
    form: `stellen-zaehlen:3:${kindsKey(conv.converted)}:${c.shift}`,
    substance: c.id,
  }
}

// ---------------------------------------------------------------- Genauigkeit einer Angabe

const RANGE_RULES: readonly Exclude<RangeRule, 'richtig'>[] = ['phys-genauigkeit-ganz', 'phys-genauigkeit-abgeschnitten', 'phys-genauigkeit-stelle']

// Schreibweise der Grenzen: ohne Zehnerpotenz, wenn der Wert zwischen 10⁻³ und 10⁶ liegt, sonst mit der des Werts
function rangeExp(m: Measured, shift: number): number {
  const e = exponentOf(valueOf(m)) + shift
  return m.exp === 0 && e >= -3 && e < 6 ? 0 : e
}

function rangeContent(m: Measured, rule: RangeRule, shift: number, unit: string): { key: string; content: string } {
  const exp = rangeExp(m, shift)
  const { lo, hi, last } = rangeOf(m, rule, shift)
  const a = fixedLatex(lo, last, exp)
  const b = fixedLatex(hi, last, exp)
  return { key: `${a}|${b}`, content: `$${withUnit(a, unit)}$ bis $${withUnit(b, unit)}$` }
}

function rangeStep(m: Measured, shift: number, unit: string, unitText: string, rng: Rng, focus: string | undefined, question: string): GuidedStep | null {
  const right = rangeContent(m, 'richtig', shift, unit)
  const wrong: WrongValue[] = RANGE_RULES.map((rule) => ({ rule, ...rangeContent(m, rule, shift, unit) }))
  const choices = physChoices(rng, right, wrong, focus)
  if (choices.length < 3) return null
  const exp = rangeExp(m, shift)
  const place = lastPlaceOf(m) + shift
  const one = withUnit(fixedLatex(pow10(place), place, exp), unit)
  const half = withUnit(fixedLatex(ratDiv(pow10(place), rat(2)), place - 1, exp), unit)
  return {
    id: 'bereich',
    title: 'Genauigkeit',
    question,
    choices,
    hint: 'Welche Stelle ist die letzte, die angegeben ist? Bis dorthin wurde gerundet.',
    explanation: {
      detailed: T`Gerundet wurde auf die letzte angegebene Stelle, hier auf $${one}$. Der wahre Wert liegt also höchstens eine halbe solche Einheit, $${half}$, darüber oder darunter: ${right.content}.`,
      short: T`Halbe Einheit der letzten Stelle nach beiden Seiten: $\pm ${half}$.`,
    },
    established: right.content.replace(/\$/g, '').replace(' bis ', T` \;\text{bis}\; `),
    cards: [STELLEN_CARDS.genauigkeit],
    numberLine: rangeLine(m, shift, exp, unitText),
  }
}

// Einheit als Text für das Bild: „\mathrm{m/s}“ → „m/s“, „\mathrm{\mu s}“ → „µs“
export const unitPlain = (tex: string) =>
  tex
    .replace(/\\mathrm\{(.*)\}$/, '$1')
    .replace(/\\mu ?/g, 'µ')
    .replace(/\^2/g, '²')
    .replace(/\^3/g, '³')
    .replace(/\{\\cdot\}|\\cdot ?/g, '·')
    .replace(/\^\{-1\}/g, '⁻¹')

function rangeTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): PhysCalc | null {
  if (level === 3) {
    const c = CONVERTED.find((x) => x.id === sub) ?? rng.pick(CONVERTED)
    const m = measured(rng.pick(c.values))
    const step = rangeStep(m, c.shift, c.to, unitPlain(c.to), rng, focus, `Die Angabe ist gerundet. Zwischen welchen Werten liegt der wahre Wert, in ${c.toName}?`)
    if (!step) return null
    const exp = rangeExp(m, c.shift)
    return {
      task: {
        ref,
        instruction: 'Gib an, wie genau die Angabe ist',
        note: readingText(c.text, m, c.from),
        functionLatex: withUnit(measuredLatex(m), c.from),
        steps: [step],
        cards: [STELLEN_CARDS.genauigkeit],
        resultText: step.choices.find((x) => x.correct)!.content,
        resultQuestion: `Zwischen welchen Werten liegt $${withUnit(measuredLatex(m), c.from)}$ in ${c.toName}?`,
      },
      form: `genauigkeit:3:${exp === 0 ? 'ohne' : 'potenz'}:${c.shift > 0 ? 'groesser' : 'kleiner'}:${m.mantissa.endsWith('0') && m.mantissa.includes(',') ? 'endnull' : 'stelle'}`,
      substance: c.id,
    }
  }
  const pool = READINGS.flatMap((r) =>
    r.values.flatMap((text) => {
      const m = measured(text)
      const ok = level === 1 ? m.exp === 0 && !m.mantissa.endsWith('0') : m.exp !== 0 || m.mantissa.endsWith('0')
      return ok ? [{ r, m }] : []
    }),
  )
  const candidates = pool.filter((p) => !sub || p.r.id === sub)
  const { r, m } = rng.pick(candidates.length > 0 ? candidates : pool)
  const step = rangeStep(m, 0, r.unit, unitPlain(r.unit), rng, focus, 'Die Angabe ist gerundet. Zwischen welchen Werten liegt der wahre Wert?')
  if (!step) return null
  const place = lastPlaceOf(m)
  return {
    task: {
      ref,
      instruction: 'Gib an, wie genau die Angabe ist',
      note: readingText(r.text, m, r.unit),
      functionLatex: withUnit(measuredLatex(m), r.unit),
      steps: [step],
      cards: [STELLEN_CARDS.genauigkeit],
      resultText: step.choices.find((x) => x.correct)!.content,
      resultQuestion: `Zwischen welchen Werten liegt $${withUnit(measuredLatex(m), r.unit)}$?`,
    },
    form: `genauigkeit:${level}:${m.exp !== 0 ? 'potenz' : m.mantissa.endsWith('0') ? 'endnull' : `stelle${place}`}`,
    substance: r.id,
  }
}

// ---------------------------------------------------------------- Ergebnis sinnvoll runden

// Taschenrechner-π (15 Ziffern): genau genug für acht angezeigte Ziffern
const PI = rat(3141592653589793n, 1000000000000000n)

type Var = { readonly sym: string; readonly unit: string; readonly values: readonly string[] }
type Result = { readonly sym: string; readonly unit: string; readonly what: string }

type RoundSituation = {
  readonly id: string
  readonly levels: readonly Level[]
  // Text mit @Zeichen für die Angaben, z. B. „Ein Blech ist @l lang und @b breit.“
  readonly text: string
  readonly vars: readonly Var[]
  // gleiche Stelle in allen Listen (Angaben, die zusammenpassen müssen)
  readonly linked?: boolean
  readonly result: Result
  // Formel mit Zeichen und mit #Zeichen für eingesetzte Angaben
  readonly formula: string
  readonly compute: (v: readonly Rational[]) => Rational
  // genaue Zahl in der Formel (zählt nicht), z. B. „$2$“
  readonly exact?: string
  // π in der Formel: zählt auch nicht (mit allen Ziffern des Taschenrechners)
  readonly pi?: boolean
  // Klausurniveau: Zwischenergebnis (wird angezeigt, nicht gerundet) und das Ergebnis daraus
  readonly middle?: Result & { readonly compute: (v: readonly Rational[]) => Rational; readonly then: (z: Rational, v: readonly Rational[]) => Rational }
}

const G = { sym: 'g', unit: T`\mathrm{m/s^2}`, values: ['9,81'] }
const mul = (a: Rational, b: Rational) => ratMul(a, b)
const div = (a: Rational, b: Rational) => ratDiv(a, b)
const half = rat(1, 2)

export const ROUND_SITUATIONS: readonly RoundSituation[] = [
  {
    id: 'rechteck',
    levels: [1, 2],
    text: 'Ein Blech ist @l lang und @b breit.',
    vars: [
      { sym: 'l', unit: M, values: ['2,4', '1,25', '3,15', '0,85'] },
      { sym: 'b', unit: M, values: ['1,8', '0,625', '1,20', '0,75'] },
    ],
    result: { sym: 'A', unit: T`\mathrm{m^2}`, what: 'die Fläche' },
    formula: T`A = #l \cdot #b`,
    compute: ([l, b]) => mul(l, b),
  },
  {
    id: 'dichte',
    levels: [1, 2],
    text: 'Ein Stein hat die Masse @m und das Volumen @V.',
    vars: [
      { sym: 'm', unit: T`\mathrm{g}`, values: ['45,2', '38,75', '52', '61,4'] },
      { sym: 'V', unit: T`\mathrm{cm^3}`, values: ['17', '14,8', '23,5', '19,0'] },
    ],
    result: { sym: T`\rho`, unit: T`\mathrm{g/cm^3}`, what: 'die Dichte' },
    formula: T`\rho = \frac{#m}{#V}`,
    compute: ([m, v]) => div(m, v),
  },
  {
    id: 'lauf',
    levels: [1, 2],
    text: 'Eine Läuferin schafft @s in @t.',
    vars: [
      { sym: 's', unit: T`\mathrm{km}`, values: ['10,0', '5,25', '8,4', '12,5'] },
      { sym: 't', unit: T`\mathrm{h}`, values: ['0,75', '1,25', '0,8', '1,05'] },
    ],
    result: { sym: T`\bar v`, unit: T`\mathrm{km/h}`, what: 'die mittlere Geschwindigkeit' },
    formula: T`\bar v = \frac{#s}{#t}`,
    compute: ([s, t]) => div(s, t),
  },
  {
    id: 'anfahren',
    levels: [1, 2],
    text: 'Ein Auto beschleunigt aus dem Stand in @t auf @v.',
    vars: [
      { sym: 't', unit: S, values: ['9,6', '4,25', '12,0', '6,4'] },
      { sym: 'v', unit: T`\mathrm{m/s}`, values: ['27,8', '12', '8,5', '22,25'] },
    ],
    result: { sym: 'a', unit: T`\mathrm{m/s^2}`, what: 'die Beschleunigung' },
    formula: T`a = \frac{#v}{#t}`,
    compute: ([t, v]) => div(v, t),
  },
  {
    id: 'schieben',
    levels: [1, 2],
    text: 'Ein Wagen der Masse @m wird mit @a beschleunigt.',
    vars: [
      { sym: 'm', unit: T`\mathrm{kg}`, values: ['72,5', '1,8', '64', '0,45'] },
      { sym: 'a', unit: T`\mathrm{m/s^2}`, values: ['2,35', '0,8', '1,25', '3,6'] },
    ],
    result: { sym: 'F', unit: T`\mathrm{N}`, what: 'die Kraft' },
    formula: T`F = #m \cdot #a`,
    compute: ([m, a]) => mul(m, a),
  },
  {
    id: 'heben',
    levels: [1, 2],
    text: 'Eine Kraft von @F verschiebt eine Kiste um @s.',
    vars: [
      { sym: 'F', unit: T`\mathrm{N}`, values: ['35,5', '12', '48,6', '7,25'] },
      { sym: 's', unit: M, values: ['4,2', '12,75', '2,05', '8,6'] },
    ],
    result: { sym: 'W', unit: T`\mathrm{J}`, what: 'die Arbeit' },
    formula: T`W = #F \cdot #s`,
    compute: ([f, s]) => mul(f, s),
  },
  {
    id: 'motor',
    levels: [1, 2],
    text: 'Ein Motor verrichtet die Arbeit @W in @t.',
    vars: [
      { sym: 'W', unit: T`\mathrm{kJ}`, values: ['4,5', '12,25', '36,8', '2,05'] },
      { sym: 't', unit: S, values: ['7,25', '15', '48,2', '3,6'] },
    ],
    result: { sym: 'P', unit: T`\mathrm{kW}`, what: 'die Leistung' },
    formula: T`P = \frac{#W}{#t}`,
    compute: ([w, t]) => div(w, t),
  },
  {
    id: 'ball',
    levels: [1, 2],
    text: 'Ein Ball der Masse @m fliegt mit @v.',
    vars: [
      { sym: 'm', unit: T`\mathrm{kg}`, values: ['0,145', '1,2', '0,43', '0,058'] },
      { sym: 'v', unit: T`\mathrm{m/s}`, values: ['38', '4,25', '6,2', '12,5'] },
    ],
    result: { sym: 'p', unit: T`\mathrm{kg{\cdot}m/s}`, what: 'den Impuls' },
    formula: T`p = #m \cdot #v`,
    compute: ([m, v]) => mul(m, v),
  },
  {
    id: 'kofferkraft',
    levels: [1, 2],
    text: 'Ein Koffer hat die Masse @m. Rechne mit @g.',
    vars: [{ sym: 'm', unit: T`\mathrm{kg}`, values: ['2,5', '0,75', '12,40', '4,125', '18,6'] }, G],
    result: { sym: T`F_G`, unit: T`\mathrm{N}`, what: 'die Gewichtskraft' },
    formula: T`F_G = #m \cdot #g`,
    compute: ([m, g]) => mul(m, g),
  },
  {
    id: 'radweg',
    levels: [1, 2],
    text: 'Ein Radfahrer fährt @t lang mit @v.',
    vars: [
      { sym: 't', unit: S, values: ['4,8', '12,5', '0,65', '7,0'] },
      { sym: 'v', unit: T`\mathrm{m/s}`, values: ['13,9', '2,5', '8,25', '5,6'] },
    ],
    result: { sym: 's', unit: M, what: 'den Weg' },
    formula: T`s = #v \cdot #t`,
    compute: ([t, v]) => mul(v, t),
  },
  {
    id: 'bauteil',
    levels: [1, 2],
    text: 'Ein Bauteil hat die Dichte @rho und das Volumen @V.',
    vars: [
      { sym: T`\rho`, unit: T`\mathrm{g/cm^3}`, values: ['7,85', '2,7', '0,92', '8,96'] },
      { sym: 'V', unit: T`\mathrm{cm^3}`, values: ['12,5', '4,0', '25,25', '3,15'] },
    ],
    result: { sym: 'm', unit: T`\mathrm{g}`, what: 'die Masse' },
    formula: T`m = #rho \cdot #V`,
    compute: ([rho, v]) => mul(rho, v),
  },
  {
    id: 'zug',
    levels: [1, 2],
    text: 'Ein Zug legt @s mit durchschnittlich @barv zurück.',
    vars: [
      { sym: 's', unit: T`\mathrm{km}`, values: ['12,5', '3,8', '25,0', '7,25'] },
      { sym: T`\bar v`, unit: T`\mathrm{km/h}`, values: ['85', '120,0', '64,5', '95'] },
    ],
    result: { sym: 't', unit: T`\mathrm{h}`, what: 'die Fahrzeit' },
    formula: T`t = \frac{#s}{#barv}`,
    compute: ([s, v]) => div(s, v),
  },
  {
    id: 'deckel',
    levels: [2],
    text: 'Ein runder Deckel hat den Radius @r.',
    vars: [{ sym: 'r', unit: T`\mathrm{cm}`, values: ['2,5', '1,25', '0,80', '4,05', '3,6'] }],
    result: { sym: 'A', unit: T`\mathrm{cm^2}`, what: 'die Fläche' },
    formula: T`A = \pi \cdot (#r)^2`,
    compute: ([r]) => mul(PI, mul(r, r)),
    pi: true,
  },
  {
    id: 'pendel',
    levels: [2],
    text: 'Ein Federpendel braucht für eine Schwingung @T.',
    vars: [{ sym: 'T', unit: S, values: ['1,25', '0,36', '2,4', '0,0625', '1,8'] }],
    result: { sym: 'f', unit: T`\mathrm{Hz}`, what: 'die Frequenz' },
    formula: T`f = \frac{1}{#T}`,
    compute: ([t]) => div(rat(1), t),
    exact: T`$1$`,
  },
  {
    id: 'wagen',
    levels: [2],
    text: 'Ein Wagen der Masse @m fährt mit @v.',
    vars: [
      { sym: 'm', unit: T`\mathrm{kg}`, values: ['0,145', '1,2', '0,50', '2,25'] },
      { sym: 'v', unit: T`\mathrm{m/s}`, values: ['12,5', '4,0', '8,25', '3,6'] },
    ],
    result: { sym: T`E_{kin}`, unit: T`\mathrm{J}`, what: 'die Bewegungsenergie' },
    formula: T`E_{kin} = \frac{1}{2} \cdot #m \cdot (#v)^2`,
    compute: ([m, v]) => mul(half, mul(m, mul(v, v))),
    exact: T`$\frac{1}{2}$`,
  },
  // Klausurniveau: mit Zwischenergebnis
  {
    id: 'wuerfel',
    levels: [3],
    text: 'Ein Würfel aus Metall hat die Kantenlänge @a und die Masse @m.',
    vars: [
      { sym: 'a', unit: T`\mathrm{cm}`, values: ['2,50', '3,0', '1,85', '4,20', '2,0', '3,50'] },
      { sym: 'm', unit: T`\mathrm{g}`, values: ['122', '72,9', '56,7', '622', '21,6', '337'] },
    ],
    // Werte paarweise: Stahl, Aluminium, Kupfer, Messing, Aluminium, Stahl
    linked: true,
    middle: { sym: 'V', unit: T`\mathrm{cm^3}`, what: 'das Volumen', compute: ([a]) => mul(a, mul(a, a)), then: (z, [, m]) => mul(div(m, z), rat(1000)) },
    result: { sym: T`\rho`, unit: T`\mathrm{kg/m^3}`, what: 'die Dichte' },
    formula: T`\rho = \frac{m}{V}, \quad V = a^3`,
    compute: ([a, m]) => mul(div(m, mul(a, mul(a, a))), rat(1000)),
  },
  {
    id: 'sprint',
    levels: [3],
    text: 'Ein Sprinter der Masse @m läuft @s in @t.',
    vars: [
      { sym: 'm', unit: T`\mathrm{kg}`, values: ['72,5', '58', '81,0', '64,5', '68', '75,5'] },
      { sym: 's', unit: M, values: ['100,0', '60,0', '42,5', '25,8', '200,0', '150,0'] },
      { sym: 't', unit: S, values: ['10,8', '7,25', '5,6', '3,95', '21,6', '17,8'] },
    ],
    // Werte als Dreier: mittlere Geschwindigkeit 6,5 bis 9,3 m/s
    linked: true,
    middle: { sym: T`\bar v`, unit: T`\mathrm{m/s}`, what: 'die mittlere Geschwindigkeit', compute: ([, s, t]) => div(s, t), then: (z, [m]) => mul(half, mul(m, mul(z, z))) },
    result: { sym: T`E_{kin}`, unit: T`\mathrm{J}`, what: 'die Bewegungsenergie bei mittlerer Geschwindigkeit' },
    formula: T`E_{kin} = \frac{1}{2} m \bar v^2, \quad \bar v = \frac{s}{t}`,
    compute: ([m, s, t]) => mul(half, mul(m, mul(div(s, t), div(s, t)))),
    exact: T`$\frac{1}{2}$`,
  },
  {
    id: 'winde',
    levels: [3],
    text: 'Eine Seilwinde zieht eine Last mit @F über @s und braucht dafür @t.',
    vars: [
      { sym: 'F', unit: T`\mathrm{N}`, values: ['355', '48,6', '7,25', '912'] },
      { sym: 's', unit: M, values: ['4,2', '12,75', '2,05', '8,6'] },
      { sym: 't', unit: S, values: ['2,5', '0,85', '12,0', '4,25'] },
    ],
    middle: { sym: 'W', unit: T`\mathrm{J}`, what: 'die Arbeit', compute: ([f, s]) => mul(f, s), then: (z, [, , t]) => div(z, t) },
    result: { sym: 'P', unit: T`\mathrm{W}`, what: 'die Leistung' },
    formula: T`P = \frac{W}{t}, \quad W = F \cdot s`,
    compute: ([f, s, t]) => div(mul(f, s), t),
  },
  {
    id: 'kiste',
    levels: [3],
    text: 'Eine Kiste der Masse @m steht auf der Fläche @A. Rechne mit @g.',
    vars: [{ sym: 'm', unit: T`\mathrm{kg}`, values: ['75,0', '62', '85,5', '4,8'] }, { sym: 'A', unit: T`\mathrm{m^2}`, values: ['0,035', '0,0125', '0,042', '0,0068'] }, G],
    middle: { sym: T`F_G`, unit: T`\mathrm{N}`, what: 'die Gewichtskraft', compute: ([m, , g]) => mul(m, g), then: (z, [, a]) => div(z, a) },
    result: { sym: 'p', unit: T`\mathrm{Pa}`, what: 'den Druck' },
    formula: T`p = \frac{F_G}{A}, \quad F_G = m \cdot g`,
    compute: ([m, a, g]) => div(mul(m, g), a),
  },
  {
    id: 'karussell',
    levels: [3],
    text: 'Ein Karussell trägt einen Sitz im Abstand @r von der Achse einmal in @T herum.',
    vars: [
      { sym: 'r', unit: M, values: ['4,5', '6,25', '2,8', '7,0'] },
      { sym: 'T', unit: S, values: ['6,2', '8,5', '4,25', '10,0'] },
    ],
    middle: { sym: 'v', unit: T`\mathrm{m/s}`, what: 'die Bahngeschwindigkeit', compute: ([r, t]) => div(mul(rat(2), mul(PI, r)), t), then: (z, [r]) => div(mul(z, z), r) },
    result: { sym: T`a_r`, unit: T`\mathrm{m/s^2}`, what: 'die Zentripetalbeschleunigung' },
    formula: T`a_r = \frac{v^2}{r}, \quad v = \frac{2\pi r}{T}`,
    compute: ([r, t]) => {
      const v = div(mul(rat(2), mul(PI, r)), t)
      return div(mul(v, v), r)
    },
    exact: T`$2$`,
  },
  {
    id: 'drehwelle',
    levels: [3],
    text: 'Eine Welle dreht sich einmal in @T.',
    vars: [{ sym: 'T', unit: S, values: ['0,025', '0,0125', '0,36', '0,048', '0,0080'] }],
    middle: { sym: 'f', unit: T`\mathrm{Hz}`, what: 'die Frequenz', compute: ([t]) => div(rat(1), t), then: (z) => mul(rat(2), mul(PI, z)) },
    result: { sym: T`\omega`, unit: T`\mathrm{s^{-1}}`, what: 'die Winkelgeschwindigkeit' },
    formula: T`\omega = 2\pi f, \quad f = \frac{1}{T}`,
    compute: ([t]) => mul(rat(2), mul(PI, div(rat(1), t))),
    exact: T`$2$`,
  },
  {
    id: 'fallversuch',
    levels: [3],
    text: 'Im Fallversuch fällt eine Kugel @s tief und braucht dafür @t.',
    vars: [
      { sym: 's', unit: M, values: ['1,5', '2,250', '4,8', '0,95'] },
      { sym: 't', unit: S, values: ['0,553', '0,677', '0,9893', '0,4401'] },
    ],
    linked: true,
    middle: { sym: T`t^2`, unit: T`\mathrm{s^2}`, what: 'das Quadrat der Fallzeit', compute: ([, t]) => mul(t, t), then: (z, [s]) => div(mul(rat(2), s), z) },
    result: { sym: 'g', unit: T`\mathrm{m/s^2}`, what: 'die Fallbeschleunigung' },
    formula: T`g = \frac{2s}{t^2}`,
    compute: ([s, t]) => div(mul(rat(2), s), mul(t, t)),
    exact: T`$2$`,
  },
  {
    id: 'bremsweg',
    levels: [3],
    text: 'Ein Auto bremst gleichmäßig von @v bis zum Stillstand und braucht dafür @t.',
    vars: [
      { sym: 'v', unit: T`\mathrm{m/s}`, values: ['27,8', '13,9', '22,2', '8,35', '33,3'] },
      { sym: 't', unit: S, values: ['4,6', '3,25', '5,8', '1,9', '4,85'] },
    ],
    // Werte paarweise: Verzögerung 3,8 bis 6,9 m/s²
    linked: true,
    middle: { sym: 'a', unit: T`\mathrm{m/s^2}`, what: 'die Verzögerung', compute: ([v, t]) => div(v, t), then: (z, [, t]) => mul(half, mul(z, mul(t, t))) },
    result: { sym: 's', unit: M, what: 'den Bremsweg' },
    formula: T`s = \frac{1}{2} a t^2, \quad a = \frac{v}{t}`,
    compute: ([v, t]) => mul(half, mul(div(v, t), mul(t, t))),
    exact: T`$\frac{1}{2}$`,
  },
  {
    id: 'hubarbeit',
    levels: [3],
    text: 'Ein Kran hebt eine Last der Masse @m um @h an. Rechne mit @g.',
    vars: [{ sym: 'm', unit: T`\mathrm{kg}`, values: ['12,5', '0,85', '45', '7,25'] }, { sym: 'h', unit: M, values: ['3,2', '12,75', '0,95', '2,05'] }, G],
    middle: { sym: T`F_G`, unit: T`\mathrm{N}`, what: 'die Gewichtskraft', compute: ([m, , g]) => mul(m, g), then: (z, [, h]) => mul(z, h) },
    result: { sym: 'W', unit: T`\mathrm{J}`, what: 'die Hubarbeit' },
    formula: T`W = F_G \cdot h, \quad F_G = m \cdot g`,
    compute: ([m, h, g]) => mul(mul(m, g), h),
  },
  {
    id: 'dosenvolumen',
    levels: [3],
    text: 'Eine Dose hat den Radius @r und die Höhe @h.',
    vars: [
      { sym: 'r', unit: T`\mathrm{cm}`, values: ['2,5', '4,05', '3,2', '3,15'] },
      { sym: 'h', unit: T`\mathrm{cm}`, values: ['12,0', '8,5', '11,25', '6,4'] },
    ],
    middle: { sym: 'A', unit: T`\mathrm{cm^2}`, what: 'die Grundfläche', compute: ([r]) => mul(PI, mul(r, r)), then: (z, [, h]) => mul(z, h) },
    result: { sym: 'V', unit: T`\mathrm{cm^3}`, what: 'das Volumen' },
    formula: T`V = A \cdot h, \quad A = \pi r^2`,
    compute: ([r, h]) => mul(mul(PI, mul(r, r)), h),
    pi: true,
  },
  {
    id: 'schuss',
    levels: [3],
    text: 'Ein ruhender Ball der Masse @m fliegt nach dem Schuss mit @v; der Fuß berührt ihn @Deltat lang.',
    vars: [
      { sym: 'm', unit: T`\mathrm{kg}`, values: ['0,43', '0,45', '0,41', '0,425'] },
      { sym: 'v', unit: T`\mathrm{m/s}`, values: ['25,0', '18', '30,5', '12,5'] },
      { sym: T`\Delta t`, unit: S, values: ['0,0085', '0,012', '0,0100', '0,015'] },
    ],
    middle: { sym: 'p', unit: T`\mathrm{kg{\cdot}m/s}`, what: 'den Impuls', compute: ([m, v]) => mul(m, v), then: (z, [, , t]) => div(z, t) },
    result: { sym: T`\bar F`, unit: T`\mathrm{N}`, what: 'die mittlere Kraft' },
    formula: T`\bar F = \frac{p}{\Delta t}, \quad p = m \cdot v`,
    compute: ([m, v, t]) => div(mul(m, v), t),
  },
  {
    id: 'kugeldichte',
    levels: [3],
    text: 'Eine Kugel mit dem Radius @r hat die Masse @m.',
    vars: [
      { sym: 'r', unit: T`\mathrm{cm}`, values: ['1,25', '2,0', '0,85', '1,50', '1,05'] },
      { sym: 'm', unit: T`\mathrm{g}`, values: ['64,2', '90,5', '29,1', '35,3', '38,0'] },
    ],
    // Werte paarweise: Stahl, Aluminium, Blei, Glas, Stahl
    linked: true,
    middle: { sym: 'V', unit: T`\mathrm{cm^3}`, what: 'das Volumen', compute: ([r]) => mul(rat(4, 3), mul(PI, mul(r, mul(r, r)))), then: (z, [, m]) => div(m, z) },
    result: { sym: T`\rho`, unit: T`\mathrm{g/cm^3}`, what: 'die Dichte' },
    formula: T`\rho = \frac{m}{V}, \quad V = \frac{4}{3}\pi r^3`,
    compute: ([r, m]) => div(m, mul(rat(4, 3), mul(PI, mul(r, mul(r, r))))),
    exact: T`$\frac{4}{3}$`,
  },
]

// Angabe als Text mit Formel: „$l = 2{,}4\,\mathrm{m}$“
const givenTex = (v: Var, m: Measured) => T`${v.sym} = ${withUnit(measuredLatex(m), v.unit)}`
const varKey = (v: Var) => v.sym.replace(/[\\ ]/g, '')

// Liegt die Zahl so nah an der Mitte zwischen zwei gerundeten Werten, dass schon die achte Ziffer entscheidet? Dann nicht
// fragen (Abschneiden und Runden wären sonst Glückssache)
function nearHalf(r: Rational, n: number): boolean {
  const place = exponentOf(r) - n + 1
  const scaled = ratToNumber(ratDiv(r, pow10(place)))
  return Math.abs((scaled % 1) - 0.5) < 0.02
}

// Falsche Ergebnisse beim Runden der Anzeige display auf n Stellen: zu früh gerundet (early), ohne Zehnerpotenz mehrdeutig,
// Anzeige übernommen, nach der genauesten Angabe (max Stellen), mit den Nachkommastellen der Angaben (decimals),
// abgeschnitten, genaue Zahl mitgezählt (exact: eine Stelle); Reihenfolge = Vorrang bei gleichem Wert
export function roundWrongs(x: { display: Measured; n: number; max: number; decimals: number | null; early: Measured | null; exact: boolean }): { rule: string; value: Measured }[] {
  const d = valueOf(x.display)
  const right = roundTo(d, x.n)
  const out: { rule: string; value: Measured | null }[] = []
  if (x.early) out.push({ rule: 'phys-runden-zu-frueh', value: x.early })
  if (right.exp !== 0 && lastPlaceOf(right) >= 0) out.push({ rule: 'phys-runden-mehrdeutig', value: { mantissa: valueOf(right).n.toString(), exp: 0 } })
  if (sigDigits(x.display) > x.n) out.push({ rule: 'phys-runden-anzeige', value: x.display })
  if (x.max > x.n) out.push({ rule: 'phys-runden-genaueste', value: roundTo(d, x.max) })
  if (x.decimals !== null) out.push({ rule: 'phys-runden-nachkomma', value: roundToDecimals(d, x.decimals) })
  if (roundsUp(d, x.n)) out.push({ rule: 'phys-runden-abgeschnitten', value: roundTo(d, x.n, 'cut') })
  if (x.exact) out.push({ rule: 'phys-runden-genaue-zahl', value: roundTo(d, 1) })
  return out.flatMap((w) => (w.value ? [{ rule: w.rule, value: w.value }] : []))
}

// Fehler beim Runden und die Stufen, in denen sie vorkommen können (gezielt üben zieht dort neu, bis er dasteht)
const ROUND_RULE_LEVELS: Readonly<Record<string, readonly Level[]>> = {
  'phys-runden-anzeige': [1, 2, 3],
  'phys-runden-genaueste': [1, 2, 3],
  'phys-runden-nachkomma': [1, 2, 3],
  'phys-runden-abgeschnitten': [1, 2, 3],
  'phys-runden-zu-frueh': [3],
  'phys-runden-mehrdeutig': [3],
  'phys-runden-genaue-zahl': [2, 3],
}
const possibleAt = (rule: string, level: Level) => ROUND_RULE_LEVELS[rule]?.includes(level) ?? false
// Fehler, die schon im Schritt „Signifikante Stellen“ (ab Vertiefung) stehen können
const LIMIT_RULES: readonly string[] = ['phys-runden-genaueste', 'phys-runden-nachkomma', 'phys-runden-anzeige']

type Pick = { readonly values: readonly Measured[]; readonly limit: number; readonly n: number; readonly max: number; readonly decimals: number | null }

function pickValues(s: RoundSituation, rng: Rng): Pick {
  const index = s.linked ? rng.int(0, s.vars[0].values.length - 1) : -1
  const values = s.vars.map((v) => measured(index >= 0 ? v.values[index] : rng.pick(v.values)))
  const counts = values.map(sigDigits)
  const n = Math.min(...counts)
  const max = Math.max(...counts)
  // die ungenaueste Angabe (bei Gleichstand die erste, aber nie g, wenn eine eigene Angabe gleich ungenau ist)
  const limit = counts.findIndex((c, i) => c === n && (s.vars[i] !== G || counts.filter((x) => x === n).length === 1))
  const decimals = values.map(decimalsOf).filter((d): d is number => d !== null)
  return { values, limit, n, max, decimals: decimals.length > 0 ? Math.min(...decimals) : null }
}

// Ziffer nach der n-ten signifikanten Stelle
const nextDigit = (r: Rational, n: number) => Number(roundTo(r, n + 1, 'cut', true).mantissa.slice(-1))

function limitStep(s: RoundSituation, p: Pick, display: Measured, rng: Rng, focus: string | undefined): GuidedStep | null {
  const lim = s.vars[p.limit]
  const right = { key: `sig-${p.n}`, content: `${p.n} signifikante Stellen, wie $${givenTex(lim, p.values[p.limit])}$` }
  const wrong: WrongValue[] = []
  if (p.max > p.n) {
    const i = p.values.findIndex((m) => sigDigits(m) === p.max)
    wrong.push({ rule: 'phys-runden-genaueste', key: `sig-${p.max}`, content: `${p.max} signifikante Stellen, wie $${givenTex(s.vars[i], p.values[i])}$` })
  }
  if (p.decimals !== null) {
    const i = p.values.findIndex((m) => decimalsOf(m) === p.decimals)
    const word = p.decimals === 1 ? 'Nachkommastelle' : 'Nachkommastellen'
    wrong.push({ rule: 'phys-runden-nachkomma', key: `dec-${p.decimals}`, content: `${p.decimals} ${word}, wie $${givenTex(s.vars[i], p.values[i])}$` })
  }
  if (s.exact && p.n > 1) wrong.push({ rule: 'phys-runden-genaue-zahl', key: 'sig-1', content: `1 signifikante Stelle, wie die Zahl ${s.exact} in der Formel` })
  const shown = sigDigits(display)
  if (shown > p.n) wrong.push({ rule: 'phys-runden-anzeige', key: `alle-${shown}`, content: s.middle ? 'alle Ziffern, die der Taschenrechner zeigt' : `alle ${shown} Ziffern der Anzeige des Rechners` })
  const choices = physChoices(rng, right, wrong, focus)
  if (choices.length < 3) return null
  const exact = (s.exact ? T` Genaue Zahlen wie ${s.exact} in der Formel zählen dabei nicht.` : '') + (s.pi ? T` Auch $\pi$ begrenzt nichts: Du nimmst es mit allen Ziffern des Taschenrechners.` : '')
  return {
    id: 'stellen',
    title: 'Signifikante Stellen',
    question: 'Wie viele signifikante Stellen bekommt das Ergebnis?',
    choices,
    hint: 'Zähle die signifikanten Stellen jeder Angabe. Die ungenaueste bestimmt, wie viele das Ergebnis bekommt.',
    explanation: {
      detailed: T`Bei Produkten und Quotienten bekommt das Ergebnis so viele signifikante Stellen wie die ungenaueste Angabe. Das ist $${givenTex(lim, p.values[p.limit])}$ mit ${numberWord(p.n)} ${p.n === 1 ? 'Stelle' : 'Stellen'}.${exact}`,
      short: `${stellen(p.n)}, wie die ungenaueste Angabe.`,
    },
    established: T`${p.n}\ \text{signifikante Stellen}`,
    cards: [STELLEN_CARDS.runden],
  }
}

function roundTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): PhysCalc | null {
  const pool = ROUND_SITUATIONS.filter((x) => x.levels.includes(level))
  const s = pool.find((x) => x.id === sub) ?? rng.pick(pool)
  const p = pickValues(s, rng)
  if (p.n < 2) return null
  // Zwischenergebnis: angezeigt mit acht Ziffern, damit weitergerechnet
  const middle = s.middle ? displayOf(s.middle.compute(p.values.map(valueOf))) : null
  // mit allen Ziffern (der Taschenrechner behält das Zwischenergebnis), nicht mit den acht angezeigten
  const exactResult = s.compute(p.values.map(valueOf))
  const display = displayOf(exactResult)
  const d = valueOf(display)
  if (nearHalf(d, p.n) || (p.max > p.n && nearHalf(d, p.max))) return null
  const right = roundTo(d, p.n)
  const needsPower = right.exp !== 0
  // ohne Zehnerpotenz in Grundlagen und Vertiefung; im Klausurniveau gern mit
  if (level < 3 && needsPower) return null
  const tex = (m: Measured) => withUnit(measuredLatex(m), s.result.unit)
  const early = s.middle ? roundTo(s.middle.then(valueOf(roundTo(s.middle.compute(p.values.map(valueOf)), p.n)), p.values.map(valueOf)), p.n) : null
  const trap = early !== null && measuredLatex(early) !== measuredLatex(right)
  const ambiguous = needsPower && lastPlaceOf(right) >= 0
  const wrong: WrongValue[] = roundWrongs({ display, n: p.n, max: p.max, decimals: p.decimals, early, exact: s.exact !== undefined }).map((w) => ({
    rule: w.rule,
    key: measuredLatex(w.value),
    content: `$${tex(w.value)}$`,
  }))
  const choices = physChoices(rng, { key: measuredLatex(right), content: `$${tex(right)}$` }, wrong, focus)
  if (choices.length < 3) return null
  if (focus && possibleAt(focus, level) && !wrong.some((w) => w.rule === focus) && !(level >= 2 && LIMIT_RULES.includes(focus))) return null
  const steps: GuidedStep[] = []
  if (level >= 2) {
    const limit = limitStep(s, p, display, rng, focus)
    if (!limit) return null
    steps.push(limit)
  }
  const digit = nextDigit(d, p.n)
  const lim = s.vars[p.limit]
  const intro = level === 1 ? T`Die ungenaueste Angabe, $${givenTex(lim, p.values[p.limit])}$, hat ${numberWord(p.n)} signifikante Stellen, also bekommt das Ergebnis auch ${numberWord(p.n)}. ` : ''
  const via = s.middle ? T`Mit allen Ziffern von $${s.middle.sym}$ weitergerechnet zeigt der Taschenrechner $${measuredLatex(display)}$. ` : ''
  const power = ambiguous ? T` Mit Zehnerpotenz, denn $${measuredLatex({ mantissa: valueOf(right).n.toString(), exp: 0 })}$ wäre mehrdeutig.` : ''
  const resultQuestion = level === 1 ? `Wie gibst du ${s.result.what} $${s.result.sym}$ sinnvoll gerundet an?` : `Wie gibst du ${s.result.what} $${s.result.sym}$ an?`
  steps.push({
    id: 'ergebnis',
    title: 'Ergebnis',
    question: resultQuestion,
    choices,
    hint: s.middle
      ? T`Rechne mit allen Ziffern von $${s.middle.sym}$ weiter und runde erst am Ende auf ${numberWord(p.n)} signifikante Stellen.`
      : 'Zähle die signifikanten Stellen jeder Angabe. Die ungenaueste bestimmt, wie viele das Ergebnis bekommt.',
    explanation: {
      detailed: T`${intro}${via}Die nächste Ziffer ist eine $${digit}$, also wird ${digit >= 5 ? 'aufgerundet' : 'abgerundet'}: $${measuredLatex(display)} \approx ${measuredLatex(right)}$.${power}`,
      short: T`$${s.result.sym} = ${tex(right)}$`,
    },
    established: T`${s.result.sym} = ${tex(right)}`,
    cards: [STELLEN_CARDS.runden],
    numberLine: roundLine(d, p.n, display, unitPlain(s.result.unit)),
  })
  const given = s.vars.map((v, i) => `$${givenTex(v, p.values[i])}$`)
  const text = s.vars.reduce((t, v, i) => t.replace(`@${varKey(v)}`, given[i]), s.text)
  const formula = s.vars.reduce((f, v, i) => f.replace(`#${varKey(v)}`, withUnit(measuredLatex(p.values[i]), v.unit)), s.formula)
  const shown = s.middle
    ? T` Für ${s.middle.what} $${s.middle.sym}$ zeigt der Taschenrechner $${measuredLatex(middle!)}$ (in $${s.middle.unit}$).`
    : T` Der Taschenrechner zeigt $${measuredLatex(display)}$.`
  return {
    task: {
      ref,
      instruction: s.middle ? 'Rechne weiter und runde sinnvoll' : 'Runde das Ergebnis sinnvoll',
      note: text + shown,
      functionLatex: formula,
      steps,
      cards: [STELLEN_CARDS.runden],
      resultLatex: T`${s.result.sym} = ${tex(right)}`,
    },
    form: `runden:${level}:${varKey(lim)}:${roundsUp(d, p.n) ? 'auf' : 'ab'}:${needsPower ? 'potenz' : 'ohne'}${s.middle ? `:${trap ? 'falle' : 'glatt'}` : ''}`,
    substance: s.id,
  }
}

// ---------------------------------------------------------------- Rechenarten

export const STELLEN_RULES = [
  'phys-stellen-fuehrend',
  'phys-stellen-endnull',
  'phys-stellen-zwischennull',
  'phys-stellen-nachkomma',
  'phys-stellen-angehaengt',
  'phys-potenz-vorzeichen',
  'phys-potenz-verzaehlt',
  'phys-genauigkeit-ganz',
  'phys-genauigkeit-abgeschnitten',
  'phys-genauigkeit-stelle',
  'phys-runden-anzeige',
  'phys-runden-genaueste',
  'phys-runden-nachkomma',
  'phys-runden-abgeschnitten',
  'phys-runden-zu-frueh',
  'phys-runden-mehrdeutig',
  'phys-runden-genaue-zahl',
] as const

export const STELLEN_GENERATORS: readonly PhysGenerator[] = [
  {
    kind: 'stellen-zaehlen',
    part: 'stellen',
    weights: { 1: 1.4, 2: 1.2, 3: 0.8 },
    errors: [...COUNT_RULES, ...POWER_RULES, 'phys-vorsatz-falsch'],
    generate: (level, rng, ref, focus) => countTask(level, rng, ref, focus),
    example: (level, rng, sub) => countTask(level, rng, { level, seed: 1 }, undefined, sub),
  },
  {
    kind: 'genauigkeit',
    part: 'stellen',
    weights: { 1: 1, 2: 1, 3: 0.8 },
    errors: ['phys-genauigkeit-ganz', 'phys-genauigkeit-abgeschnitten', 'phys-genauigkeit-stelle'],
    generate: (level, rng, ref, focus) => rangeTask(level, rng, ref, focus),
    example: (level, rng, sub) => rangeTask(level, rng, { level, seed: 1 }, undefined, sub),
  },
  {
    kind: 'runden',
    part: 'stellen',
    weights: { 1: 1.4, 2: 1.6, 3: 2 },
    errors: ['phys-runden-anzeige', 'phys-runden-genaueste', 'phys-runden-nachkomma', 'phys-runden-abgeschnitten', 'phys-runden-zu-frueh', 'phys-runden-mehrdeutig', 'phys-runden-genaue-zahl'],
    generate: (level, rng, ref, focus) => roundTask(level, rng, ref, focus),
    example: (level, rng, sub) => roundTask(level, rng, { level, seed: 1 }, undefined, sub),
  },
]
