import type { GuidedStep } from '../../guided/types.ts'
import { roundSignificant } from '../../quantity/numberDe.ts'
import { type Rational, parseDecimal, rat, ratAdd, ratEq, ratMul, ratSub, ratToNumber } from '../../rational.ts'
import type { Rng } from '../../random/rng.ts'
import type { Level, TaskRef } from '../../tasks/taskNumber.ts'
import { TEMPERATURE_TOLERANCE, physNumeric } from '../quantity.ts'
import { type Scale, type ThermoFigure, SCALE_NAME, ZERO_C, convertDelta, convertTemp, tempLatex, tempNumber, thermoFigure, unitTex } from '../thermo.ts'
import { type PhysCalc, type PhysGenerator, type WrongValue, physChoices } from './shared.ts'

// Baustein „Temperatur“ (M10 Schritt 1a-2, docs/PHYSIK.md „Grundlagen“): zwischen Grad Celsius, Kelvin und Grad Fahrenheit
// umrechnen, Temperaturänderungen umrechnen (ohne 273,15 und ohne 32) und auf Klausurniveau von Fahrenheit nach Kelvin über
// Celsius. Jede Aufgabe hat das Bild „drei Skalen“ (thermo.ts). Typische Fehler: 273 statt 273,15, Vorzeichen, Zahl
// unverändert, 32 an der falschen Stelle, 9/5 und 5/9 vertauscht, 32 mit falschem Vorzeichen oder vergessen, 273,15 oder 32
// bei einer Änderung, eine Temperatur statt der Änderung.

const T = String.raw

export const TEMP_CARDS = { kelvin: 'phys-temperatur', fahrenheit: 'phys-fahrenheit', differenz: 'phys-temp-differenz' } as const

type Situation = { readonly id: string; readonly scale: Scale; readonly values: readonly string[]; readonly text: string }

export const SITUATIONS: readonly Situation[] = [
  { id: 'koerper', scale: 'C', values: ['37', '36,8', '36,5'], text: 'Die Körpertemperatur eines gesunden Menschen liegt bei etwa @.' },
  { id: 'fieber', scale: 'C', values: ['38,5', '39', '39,5'], text: 'Bei Fieber zeigt das Thermometer @.' },
  { id: 'hoersaal', scale: 'C', values: ['20', '22', '21'], text: 'Im Hörsaal ist es @ warm.' },
  { id: 'gefrier', scale: 'C', values: ['-18', '-20', '-24'], text: 'Ein Gefrierschrank kühlt auf @.' },
  { id: 'sieden', scale: 'C', values: ['100'], text: 'Wasser siedet bei Normaldruck bei @.' },
  { id: 'eis', scale: 'C', values: ['0'], text: 'Eis schmilzt bei Normaldruck bei @.' },
  { id: 'kaffee', scale: 'C', values: ['85', '80', '90'], text: 'Frisch gebrühter Kaffee hat etwa @.' },
  { id: 'backofen', scale: 'C', values: ['180', '200', '220'], text: 'Ein Backofen heizt auf @.' },
  { id: 'zinn', scale: 'C', values: ['232'], text: 'Reines Zinn schmilzt bei etwa @.' },
  { id: 'winter', scale: 'C', values: ['-5', '-12', '-8'], text: 'An einem Wintermorgen zeigt das Thermometer @.' },
  { id: 'sommer', scale: 'C', values: ['35', '32', '38'], text: 'An einem heißen Sommertag misst man @ im Schatten.' },
  { id: 'kuehlwasser', scale: 'C', values: ['90', '95'], text: 'Das Kühlwasser eines Automotors hat im Betrieb etwa @.' },
  { id: 'sauna', scale: 'C', values: ['80', '90', '85'], text: 'In einer Sauna ist es @ heiß.' },
  { id: 'trockeneis', scale: 'C', values: ['-78,5'], text: 'Trockeneis (festes Kohlendioxid) hat eine Temperatur von etwa @.' },
  { id: 'kuehlschrank', scale: 'C', values: ['4', '5', '7'], text: 'Ein Kühlschrank kühlt auf @.' },
  { id: 'pizza', scale: 'C', values: ['400', '450'], text: 'Ein Pizzaofen mit Holzfeuer erreicht @.' },
  { id: 'nordsee', scale: 'C', values: ['17', '18', '16'], text: 'Das Wasser der Nordsee hat im Sommer etwa @.' },
  { id: 'tee', scale: 'C', values: ['70', '75'], text: 'Für grünen Tee soll das Wasser nur etwa @ heiß sein.' },
  { id: 'bremse', scale: 'C', values: ['500', '600'], text: 'Eine Bremsscheibe wird bei einer Vollbremsung bis zu @ heiß.' },
  { id: 'ethanol', scale: 'C', values: ['78'], text: 'Alkohol (Ethanol) siedet bei etwa @.' },
  { id: 'loetkolben', scale: 'C', values: ['350', '320'], text: 'Ein Lötkolben ist auf @ eingestellt.' },
  { id: 'werkstatt', scale: 'C', values: ['15', '12'], text: 'In einer ungeheizten Werkstatt sind es @.' },
  { id: 'dusche', scale: 'C', values: ['38', '40'], text: 'Angenehmes Duschwasser hat etwa @.' },
  { id: 'kuehlhaus', scale: 'C', values: ['-25', '-30'], text: 'In einem Kühlhaus für Tiefkühlkost herrschen @.' },
  { id: 'motoroel', scale: 'C', values: ['110', '120'], text: 'Motoröl wird im Betrieb bis zu @ warm.' },
  { id: 'sibirien', scale: 'C', values: ['-40'], text: 'Im sibirischen Winter fällt die Temperatur auf @.' },
  { id: 'stickstoff', scale: 'K', values: ['77'], text: 'Flüssiger Stickstoff siedet bei etwa @.' },
  { id: 'helium', scale: 'K', values: ['4,2'], text: 'Flüssiges Helium siedet bei etwa @.' },
  { id: 'weltall', scale: 'K', values: ['2,7'], text: 'Die Hintergrundstrahlung des Weltalls entspricht etwa @.' },
  { id: 'supraleiter', scale: 'K', values: ['92'], text: 'Ein Hochtemperatur-Supraleiter leitet unterhalb von @ ohne Widerstand.' },
  { id: 'probe', scale: 'K', values: ['250', '200', '150'], text: 'Eine Probe im Labor wird auf @ gekühlt.' },
  { id: 'gasflasche', scale: 'K', values: ['300', '310', '290'], text: 'Das Gas in einer Druckflasche hat @.' },
  { id: 'mond', scale: 'K', values: ['100', '120'], text: 'Auf der Nachtseite des Mondes sinkt die Temperatur auf etwa @.' },
  { id: 'raumluft', scale: 'K', values: ['293', '295'], text: 'Die Raumluft hat @.' },
  { id: 'abgas', scale: 'K', values: ['900', '1000'], text: 'Das Abgas eines Motors verlässt den Zylinder mit etwa @.' },
  { id: 'argon', scale: 'K', values: ['87'], text: 'Flüssiges Argon siedet bei etwa @.' },
  { id: 'gas-k', scale: 'K', values: ['220', '180'], text: 'Ein Gas wird in einem Versuch auf @ abgekühlt.' },
  { id: 'tiefkuehl-k', scale: 'K', values: ['193', '183'], text: 'Ein Tiefkühlschrank im Labor erreicht @.' },
  // seit Schritt 1b-1 (mehr Abwechslung im Klausurniveau)
  { id: 'eisbad', scale: 'K', values: ['273,15'], text: 'Ein Eisbad hat @.' },
  { id: 'sommer-k', scale: 'K', values: ['303,15', '308,15'], text: 'An einem heißen Tag hat die Luft @.' },
  { id: 'kessel', scale: 'K', values: ['373,15', '393,15'], text: 'Wasserdampf in einem Kessel hat @.' },
  { id: 'trockeneis-k', scale: 'K', values: ['194,65'], text: 'Trockeneis hat eine Temperatur von etwa @.' },
  { id: 'newyork', scale: 'F', values: ['68', '86', '50', '77'], text: 'Der Wetterbericht für New York meldet @.' },
  { id: 'chicago', scale: 'F', values: ['14', '23', '5'], text: 'In Chicago ist es an einem Wintertag @ kalt.' },
  { id: 'fieber-us', scale: 'F', values: ['98,6', '100,4', '102,2'], text: 'Ein Fieberthermometer aus den USA zeigt @.' },
  { id: 'ofen-us', scale: 'F', values: ['356', '392', '428'], text: 'Ein amerikanisches Rezept verlangt einen Ofen mit @.' },
  { id: 'pool', scale: 'F', values: ['82,4', '80,6'], text: 'Das Wasser im Pool eines Hotels in Florida hat @.' },
  { id: 'kuehl-us', scale: 'F', values: ['39,2', '37,4'], text: 'Ein Kühlschrank in den USA ist auf @ eingestellt.' },
  { id: 'deathvalley', scale: 'F', values: ['113', '122'], text: 'Im Death Valley werden im Sommer oft @ gemessen.' },
  { id: 'kaffee-us', scale: 'F', values: ['158', '167'], text: 'Ein Coffeeshop in Boston serviert Kaffee mit @.' },
  { id: 'sieden-us', scale: 'F', values: ['212'], text: 'Ein amerikanisches Lehrbuch nennt als Siedepunkt des Wassers bei Normaldruck @.' },
  { id: 'kanada', scale: 'F', values: ['32'], text: 'Ein Thermometer in Kanada zeigt genau @.' },
  { id: 'texas', scale: 'F', values: ['95', '104'], text: 'In Texas zeigt das Thermometer mittags @.' },
  { id: 'colorado', scale: 'F', values: ['21,2', '17,6'], text: 'Auf einer Skipiste in Colorado sind es @.' },
  { id: 'sauna-us', scale: 'F', values: ['176', '194'], text: 'Eine Sauna in Minnesota ist auf @ geheizt.' },
  { id: 'alaska', scale: 'F', values: ['-4', '-22'], text: 'In Alaska zeigt das Thermometer im Januar @.' },
  { id: 'seattle', scale: 'F', values: ['59', '71,6'], text: 'An einem Frühlingstag in Seattle sind es @.' },
  { id: 'grill-us', scale: 'F', values: ['248', '320'], text: 'Ein Grill in Texas läuft mit @.' },
]

type Change = { readonly id: string; readonly scale: Scale; readonly pairs: readonly (readonly [string, string])[]; readonly text: string }

export const CHANGES: readonly Change[] = [
  {
    id: 'werkstueck',
    scale: 'C',
    pairs: [
      ['20', '80'],
      ['15', '250'],
      ['22', '180'],
    ],
    text: 'Ein Werkstück wird von @1 auf @2 erwärmt.',
  },
  {
    id: 'nacht',
    scale: 'C',
    pairs: [
      ['18', '4'],
      ['12', '-3'],
      ['9', '-6'],
    ],
    text: 'Über Nacht kühlt die Luft von @1 auf @2 ab.',
  },
  {
    id: 'kuehlung',
    scale: 'C',
    pairs: [
      ['70', '90'],
      ['65', '88'],
    ],
    text: 'Das Kühlwasser erwärmt sich im Motor von @1 auf @2.',
  },
  {
    id: 'getraenk',
    scale: 'C',
    pairs: [
      ['25', '6'],
      ['22', '5'],
    ],
    text: 'Ein Getränk kühlt im Kühlschrank von @1 auf @2 ab.',
  },
  {
    id: 'bruecke',
    scale: 'C',
    pairs: [
      ['-15', '40'],
      ['-20', '35'],
    ],
    text: 'Eine Stahlbrücke hat im Winter @1 und im Sommer @2.',
  },
  {
    id: 'boiler',
    scale: 'C',
    pairs: [
      ['10', '60'],
      ['12', '55'],
    ],
    text: 'Ein Boiler erwärmt Wasser von @1 auf @2.',
  },
  {
    id: 'tee-d',
    scale: 'C',
    pairs: [
      ['100', '75'],
      ['95', '70'],
    ],
    text: 'Heißes Wasser für Tee kühlt in der Kanne von @1 auf @2 ab.',
  },
  {
    id: 'fieber-d',
    scale: 'C',
    pairs: [
      ['36,8', '39,2'],
      ['37', '38,5'],
    ],
    text: 'Bei Fieber steigt die Körpertemperatur von @1 auf @2.',
  },
  {
    id: 'supraleiter-d',
    scale: 'K',
    pairs: [
      ['300', '92'],
      ['290', '77'],
    ],
    text: 'Ein Supraleiter wird von @1 auf @2 abgekühlt.',
  },
  {
    id: 'kolben-d',
    scale: 'K',
    pairs: [
      ['300', '450'],
      ['290', '400'],
    ],
    text: 'Ein Gas wird in einem Kolben von @1 auf @2 erhitzt.',
  },
  {
    id: 'probe-d',
    scale: 'K',
    pairs: [
      ['77', '293'],
      ['87', '295'],
    ],
    text: 'Eine Probe wird aus einem Kältebad von @1 auf @2 erwärmt.',
  },
  // seit Schritt 1b-2a (mehr Abwechslung in der Vertiefung: Änderungen in Kelvin kommen sonst zu oft dran)
  {
    id: 'reifen-d',
    scale: 'K',
    pairs: [
      ['288', '318'],
      ['283', '323'],
    ],
    text: 'Die Luft in einem Autoreifen erwärmt sich bei der Fahrt von @1 auf @2.',
  },
  {
    id: 'gasflasche-d',
    scale: 'K',
    pairs: [
      ['303', '278'],
      ['298', '268'],
    ],
    text: 'Eine Gasflasche im Freien kühlt über Nacht von @1 auf @2 ab.',
  },
  {
    id: 'chicago-d',
    scale: 'F',
    pairs: [
      ['50', '23'],
      ['41', '14'],
    ],
    text: 'In Chicago fällt die Temperatur an einem Tag von @1 auf @2.',
  },
  {
    id: 'ofen-d',
    scale: 'F',
    pairs: [
      ['68', '356'],
      ['68', '392'],
    ],
    text: 'Ein amerikanischer Ofen heizt von @1 auf @2 auf.',
  },
  {
    id: 'texas-d',
    scale: 'F',
    pairs: [
      ['77', '104'],
      ['68', '95'],
    ],
    text: 'In Texas steigt die Temperatur von morgens @1 auf mittags @2.',
  },
]

const SYMBOL: Readonly<Record<Scale, string>> = { K: 'T', C: String.raw`\vartheta`, F: String.raw`\vartheta_F` }
// Zahlenwert einer Temperatur wie in der Vorlesung: „T/\mathrm{K}“, „\vartheta/{}^\circ\mathrm{C}“
const VALUE_OF: Readonly<Record<Scale, string>> = { K: String.raw`T/\mathrm{K}`, C: String.raw`\vartheta/{}^\circ\mathrm{C}`, F: String.raw`\vartheta_F/{}^\circ\mathrm{F}` }
const D = (r: Rational) => parseDecimal(tempNumber(r))!
// Zahl in einer Rechnung, negativ in Klammern
const numTex = (r: Rational) => {
  const t = tempNumber(r).replace(',', '{,}')
  return ratToNumber(r) < 0 ? `(${t})` : t
}
const abs = (r: Rational) => (ratToNumber(r) < 0 ? ratMul(rat(-1), r) : r)
const UNIT_PLAIN: Readonly<Record<Scale, string>> = { K: String.raw`\mathrm{K}`, C: String.raw`{}^\circ\mathrm{C}`, F: String.raw`{}^\circ\mathrm{F}` }

const wrongTemp = (rule: string, r: Rational, s: Scale): WrongValue => ({ rule, key: tempLatex(r, s), content: `$${tempLatex(r, s)}$`, value: r })

// falsche Werte einer Umrechnung (Kelvin und Celsius bzw. Celsius und Fahrenheit)
function conversionWrongs(value: Rational, from: Scale, to: Scale): WrongValue[] {
  const z273 = rat(273)
  const f32 = rat(32)
  const nf = rat(9, 5)
  const fn = rat(5, 9)
  if (from === 'C' && to === 'K')
    return [wrongTemp('phys-temp-273', ratAdd(value, z273), to), wrongTemp('phys-temp-vorzeichen', ratSub(value, ZERO_C), to), wrongTemp('phys-temp-gleich', value, to)]
  if (from === 'K' && to === 'C')
    return [wrongTemp('phys-temp-273', ratSub(value, z273), to), wrongTemp('phys-temp-vorzeichen', ratAdd(value, ZERO_C), to), wrongTemp('phys-temp-gleich', value, to)]
  if (from === 'C' && to === 'F')
    return [
      wrongTemp('phys-temp-32-stelle', ratMul(nf, ratAdd(value, f32)), to),
      wrongTemp('phys-temp-kehrwert', ratAdd(ratMul(fn, value), f32), to),
      wrongTemp('phys-temp-32-vorzeichen', ratSub(ratMul(nf, value), f32), to),
      wrongTemp('phys-temp-32-vergessen', ratMul(nf, value), to),
    ]
  if (from === 'F' && to === 'C')
    return [
      wrongTemp('phys-temp-32-stelle', ratSub(ratMul(fn, value), f32), to),
      wrongTemp('phys-temp-kehrwert', ratMul(nf, ratSub(value, f32)), to),
      wrongTemp('phys-temp-32-vorzeichen', ratMul(fn, ratAdd(value, f32)), to),
      wrongTemp('phys-temp-32-vergessen', ratMul(fn, value), to),
    ]
  throw new Error(`Umrechnung ${from} → ${to} nur über Celsius`)
}

// Ansatz der Fahrenheit-Rechnung als Formel; mit Fehler
function setupTex(value: Rational, from: Scale, rule?: string): string {
  // v: im Produkt (negativ in Klammern), t: in einer Summe in Klammern
  const v = numTex(value)
  const t = tempNumber(value).replace(',', '{,}')
  if (from === 'C') {
    if (rule === 'phys-temp-32-stelle') return T`\frac{9}{5} \cdot (${t} + 32)`
    if (rule === 'phys-temp-kehrwert') return T`\frac{5}{9} \cdot ${v} + 32`
    if (rule === 'phys-temp-32-vorzeichen') return T`\frac{9}{5} \cdot ${v} - 32`
    if (rule === 'phys-temp-32-vergessen') return T`\frac{9}{5} \cdot ${v}`
    return T`\frac{9}{5} \cdot ${v} + 32`
  }
  if (rule === 'phys-temp-32-stelle') return T`\frac{5}{9} \cdot ${v} - 32`
  if (rule === 'phys-temp-kehrwert') return T`\frac{9}{5} \cdot (${t} - 32)`
  if (rule === 'phys-temp-32-vorzeichen') return T`\frac{5}{9} \cdot (${t} + 32)`
  if (rule === 'phys-temp-32-vergessen') return T`\frac{5}{9} \cdot ${v}`
  return T`\frac{5}{9} \cdot (${t} - 32)`
}

const FAHRENHEIT_RULES = ['phys-temp-32-stelle', 'phys-temp-kehrwert', 'phys-temp-32-vorzeichen', 'phys-temp-32-vergessen']

// Erklärung einer Umrechnung
function conversionText(value: Rational, from: Scale, to: Scale, result: Rational): string {
  const given = tempLatex(value, from)
  const res = tempLatex(result, to)
  const number = tempNumber(result).replace(',', '{,}')
  if (from === 'C' && to === 'K') return T`Kelvin zählt vom absoluten Nullpunkt an, der $273{,}15$ Grad unter $0\,{}^\circ\mathrm{C}$ liegt: $${VALUE_OF.K} = ${numTex(value)} + 273{,}15 = ${number}$, also $${given} = ${res}$.`
  if (from === 'K' && to === 'C') return T`Von Kelvin nach Grad Celsius zieht man $273{,}15$ ab: $${VALUE_OF.C} = ${numTex(value)} - 273{,}15 = ${number}$, also $${given} = ${res}$.`
  if (from === 'C' && to === 'F') return T`Erst die Grade umrechnen (mal $\frac{9}{5}$), dann $32$ dazu: $${VALUE_OF.F} = ${setupTex(value, 'C')} = ${number}$, also $${given} = ${res}$.`
  return T`Erst $32$ abziehen, dann die Grade umrechnen (mal $\frac{5}{9}$): $${VALUE_OF.C} = ${setupTex(value, 'F')} = ${number}$, also $${given} = ${res}$.`
}

const HINT: Readonly<Record<string, string>> = {
  CK: T`Der absolute Nullpunkt liegt bei $-273{,}15\,{}^\circ\mathrm{C}$. Wird die Zahl in Kelvin größer oder kleiner?`,
  KC: T`$0\,\mathrm{K}$ ist der absolute Nullpunkt, $-273{,}15\,{}^\circ\mathrm{C}$. Wird die Zahl in Grad Celsius größer oder kleiner?`,
  CF: T`$0\,{}^\circ\mathrm{C}$ sind $32\,{}^\circ\mathrm{F}$, und $100$ Grad Celsius entsprechen $180$ Grad Fahrenheit.`,
  FC: T`$32\,{}^\circ\mathrm{F}$ sind $0\,{}^\circ\mathrm{C}$; erst den Nullpunkt abziehen, dann die Grade umrechnen.`,
}

// Ergebnis-Schritt einer Umrechnung; frei (M10 Schritt 1a-3) mit den Fehlerwerten der Auswahl und extra (Fehler eines
// Schritts davor, richtig weitergerechnet)
function resultStep(
  id: string,
  title: string,
  value: Rational,
  from: Scale,
  to: Scale,
  rng: Rng,
  focus: string | undefined,
  figure: ThermoFigure,
  cards: readonly string[],
  extra: readonly WrongValue[] = [],
  also: readonly Rational[] = [],
): GuidedStep | null {
  const result = convertTemp(value, from, to)
  const right = tempLatex(result, to)
  const choices = physChoices(rng, { key: right, content: `$${right}$` }, conversionWrongs(value, from, to), focus)
  if (choices.length < 3) return null
  return {
    id,
    title,
    question: `Wie viel ist das in ${SCALE_NAME[to]}?`,
    choices,
    hint: HINT[from + to],
    explanation: { detailed: conversionText(value, from, to, result), short: T`$${tempLatex(value, from)} = ${right}$` },
    established: T`${SYMBOL[to]} = ${right}`,
    cards,
    thermo: figure,
    numeric: physNumeric(result, [...conversionWrongs(value, from, to), ...extra], UNIT_PLAIN[to], { tolerance: TEMPERATURE_TOLERANCE, also }),
  }
}

// Fehler des ersten Schritts einer Kette (über Celsius), richtig in die Zielskala weitergerechnet
const carried = (wrong: readonly WrongValue[], to: Scale): WrongValue[] => wrong.flatMap((w) => (w.value ? [wrongTemp(w.rule, convertTemp(w.value, 'C', to), to)] : []))

// frei: mit der auf drei gültige Ziffern gerundeten Temperatur in Grad Celsius weitergerechnet ist auch richtig (Rechnen mit
// Taschenrechner, docs/PLAN-M10.md)
const viaRounded = (celsius: Rational, to: Scale): Rational[] => [convertTemp(roundSignificant(celsius).value, 'C', to)]

// Ansatz der Fahrenheit-Rechnung (Vertiefung, Klausurniveau)
function setupStep(value: Rational, from: 'C' | 'F', rng: Rng, focus: string | undefined, figure: ThermoFigure): GuidedStep | null {
  const right = setupTex(value, from)
  const to: Scale = from === 'C' ? 'F' : 'C'
  // falsche Ansätze, die denselben Wert ergeben (etwa bei 0 °C oder 32 °F), wären gleichwertig: Sie fallen weg
  const result = convertTemp(value, from, to)
  const sameValue = new Set(conversionWrongs(value, from, to).filter((w) => w.value && ratEq(w.value, result)).map((w) => w.rule))
  const wrong: WrongValue[] = FAHRENHEIT_RULES.filter((rule) => !sameValue.has(rule)).map((rule) => ({ rule, key: setupTex(value, from, rule), content: `$${setupTex(value, from, rule)}$` }))
  const choices = physChoices(rng, { key: right, content: `$${right}$` }, wrong, focus)
  if (choices.length < 3) return null
  return {
    id: 'ansatz',
    title: 'Ansatz',
    question: `Wie rechnest du in ${SCALE_NAME[to]} um?`,
    choices,
    hint: HINT[from + to],
    explanation: {
      detailed:
        from === 'C'
          ? T`$0\,{}^\circ\mathrm{C}$ sind $32\,{}^\circ\mathrm{F}$, und ein Grad Celsius ist so groß wie $\frac{9}{5}$ Grad Fahrenheit. Also erst die Grade umrechnen, dann $32$ dazuzählen: $${VALUE_OF.F} = ${right}$.`
          : T`$32\,{}^\circ\mathrm{F}$ sind $0\,{}^\circ\mathrm{C}$, und ein Grad Fahrenheit ist so groß wie $\frac{5}{9}$ Grad Celsius. Also erst $32$ abziehen, dann die Grade umrechnen: $${VALUE_OF.C} = ${right}$.`,
      short: T`$${VALUE_OF[to]} = ${right}$`,
    },
    established: T`${VALUE_OF[to]} = ${right}`,
    cards: [TEMP_CARDS.fahrenheit],
    thermo: figure,
  }
}

const situationsOf = (scales: readonly Scale[]) => SITUATIONS.filter((s) => scales.includes(s.scale))

// Kelvin und Celsius (ein Schritt)
function kelvinTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): PhysCalc | null {
  const pool = situationsOf(['C', 'K'])
  const s = pool.find((x) => x.id === sub) ?? rng.pick(pool)
  const value = parseDecimal(rng.pick(s.values))!
  const to: Scale = s.scale === 'C' ? 'K' : 'C'
  const cards = [TEMP_CARDS.kelvin]
  const step = resultStep('ergebnis', 'Ergebnis', value, s.scale, to, rng, focus, thermoFigure([value], s.scale, [s.scale], to), cards)
  if (!step) return null
  const given = tempLatex(value, s.scale)
  return {
    task: {
      ref,
      instruction: `Rechne in ${SCALE_NAME[to]} um`,
      note: s.text.replace('@', `$${given}$`),
      functionLatex: T`${given} = \;?\;${unitTex(to)}`,
      steps: [step],
      cards,
      resultLatex: T`${given} = ${tempLatex(convertTemp(value, s.scale, to), to)}`,
      answerLabel: SYMBOL[to],
    },
    form: `temp-kelvin:${level}:${s.scale}${to}`,
    substance: s.id,
  }
}

// Celsius und Fahrenheit: Grundlagen ein Schritt, sonst Ansatz und Ergebnis
function fahrenheitTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): PhysCalc | null {
  const pool = situationsOf(['C', 'F'])
  const s = pool.find((x) => x.id === sub) ?? rng.pick(pool)
  const value = parseDecimal(rng.pick(s.values))!
  const from = s.scale as 'C' | 'F'
  const to: Scale = from === 'C' ? 'F' : 'C'
  const cards = [TEMP_CARDS.fahrenheit]
  const steps: GuidedStep[] = []
  if (level >= 2) {
    const setup = setupStep(value, from, rng, focus, thermoFigure([value], from, [from], to, false))
    if (!setup) return null
    steps.push(setup)
  }
  const result = resultStep('ergebnis', 'Ergebnis', value, from, to, rng, focus, thermoFigure([value], from, [from], to), cards)
  if (!result) return null
  steps.push(result)
  const given = tempLatex(value, from)
  return {
    task: {
      ref,
      instruction: `Rechne in ${SCALE_NAME[to]} um`,
      note: s.text.replace('@', `$${given}$`),
      functionLatex: T`${given} = \;?\;${unitTex(to)}`,
      steps,
      cards,
      resultLatex: T`${given} = ${tempLatex(convertTemp(value, from, to), to)}`,
      answerLabel: SYMBOL[to],
    },
    form: `temp-fahrenheit:${level}:${from}${to}`,
    substance: s.id,
  }
}

// Fahrenheit und Kelvin über Celsius (Klausurniveau): F → C mit Ansatz, dann K; K → C, dann Ansatz und F
function chainTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): PhysCalc | null {
  const pool = situationsOf(['F', 'K'])
  const s = pool.find((x) => x.id === sub) ?? rng.pick(pool)
  const value = parseDecimal(rng.pick(s.values))!
  const to: Scale = s.scale === 'F' ? 'K' : 'F'
  const celsius = convertTemp(value, s.scale, 'C')
  const cards = [TEMP_CARDS.fahrenheit, TEMP_CARDS.kelvin]
  const steps: (GuidedStep | null)[] =
    s.scale === 'F'
      ? [
          setupStep(value, 'F', rng, focus, thermoFigure([value], 'F', ['F'], 'C', false)),
          resultStep('celsius', 'In Grad Celsius', value, 'F', 'C', rng, focus, thermoFigure([value], 'F', ['F'], 'C'), [TEMP_CARDS.fahrenheit]),
          resultStep(
            'ergebnis',
            'In Kelvin',
            D(celsius),
            'C',
            'K',
            rng,
            focus,
            thermoFigure([value], 'F', ['F', 'C'], 'K'),
            [TEMP_CARDS.kelvin],
            carried(conversionWrongs(value, 'F', 'C'), 'K'),
            viaRounded(celsius, 'K'),
          ),
        ]
      : [
          resultStep('celsius', 'In Grad Celsius', value, 'K', 'C', rng, focus, thermoFigure([value], 'K', ['K'], 'C'), [TEMP_CARDS.kelvin]),
          setupStep(D(celsius), 'C', rng, focus, thermoFigure([value], 'K', ['K', 'C'], 'F', false)),
          resultStep(
            'ergebnis',
            'In Grad Fahrenheit',
            D(celsius),
            'C',
            'F',
            rng,
            focus,
            thermoFigure([value], 'K', ['K', 'C'], 'F'),
            [TEMP_CARDS.fahrenheit],
            carried(conversionWrongs(value, 'K', 'C'), 'F'),
            viaRounded(celsius, 'F'),
          ),
        ]
  if (steps.some((x) => x === null)) return null
  const given = tempLatex(value, s.scale)
  return {
    task: {
      ref,
      instruction: `Rechne in ${SCALE_NAME[to]} um`,
      note: s.text.replace('@', `$${given}$`),
      functionLatex: T`${given} = \;?\;${unitTex(to)}`,
      steps: steps as GuidedStep[],
      cards,
      resultLatex: T`${given} = ${tempLatex(convertTemp(value, s.scale, to), to)}`,
      answerLabel: SYMBOL[to],
    },
    form: `temp-kette:${level}:${s.scale}${to}`,
    substance: s.id,
  }
}

// Temperaturänderung: Celsius und Kelvin (ein Schritt), Celsius nach Fahrenheit (ein Schritt), Fahrenheit nach Kelvin
// über Celsius (Klausurniveau, zwei Schritte)
function changeTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): PhysCalc | null {
  const pool = CHANGES.filter((c) => (level === 3 ? true : c.scale !== 'F'))
  const c = pool.find((x) => x.id === sub) ?? rng.pick(pool)
  const [a, b] = rng.pick(c.pairs).map((x) => parseDecimal(x)!)
  const delta = abs(ratSub(b, a))
  const rising = ratToNumber(b) > ratToNumber(a)
  const verb = rising ? 'steigt' : 'sinkt'
  const to: Scale = c.scale === 'C' ? (level >= 2 && rng.next() < 0.35 ? 'F' : 'K') : c.scale === 'K' ? 'C' : 'K'
  const cards = [TEMP_CARDS.differenz]
  const given = (x: Rational) => tempLatex(x, c.scale)
  const figure = (shown: readonly Scale[], asked: Scale) => thermoFigure([a, b], c.scale, shown, asked)
  const deltaSym = (s: Scale) => (s === 'K' ? T`\Delta T` : s === 'C' ? T`\Delta\vartheta` : T`\Delta\vartheta_F`)
  const steps: GuidedStep[] = []

  // Schritt mit einer Änderung von from nach target
  const changeStep = (id: string, title: string, d: Rational, from: Scale, target: Scale, wrong: WrongValue[], shown: readonly Scale[], extra: readonly WrongValue[] = []): GuidedStep | null => {
    const result = convertDelta(d, from, target)
    const right = tempLatex(result, target)
    const choices = physChoices(rng, { key: right, content: `$${right}$` }, wrong, focus)
    if (choices.length < 3) return null
    const why =
      from === target || (from !== 'F' && target !== 'F')
        ? T`Ein Kelvin ist so groß wie ein Grad Celsius; bei einer Änderung fällt der Nullpunkt ($273{,}15$) weg. Also ist die Änderung in beiden gleich: $${right}$.`
        : from === 'F'
          ? T`Bei einer Änderung zählt nur die Größe der Grade, die $32$ fällt weg: $${deltaSym(target)}/${UNIT_PLAIN[target]} = \frac{5}{9} \cdot ${numTex(d)} = ${tempNumber(result).replace(',', '{,}')}$, also $${right}$.`
          : T`Bei einer Änderung zählt nur die Größe der Grade, die $32$ fällt weg: $${deltaSym(target)}/${UNIT_PLAIN[target]} = \frac{9}{5} \cdot ${numTex(d)} = ${tempNumber(result).replace(',', '{,}')}$, also $${right}$.`
    return {
      id,
      title,
      question: `Um wie viel ${target === 'K' ? 'Kelvin' : SCALE_NAME[target]} ${verb} die Temperatur?`,
      choices,
      hint: target === 'F' || from === 'F' ? T`Bei einer Änderung zählt nur die Größe der Grade: $100$ Grad Celsius sind $180$ Grad Fahrenheit.` : 'Ein Kelvin ist so groß wie ein Grad Celsius. Was passiert bei einer Änderung mit dem Nullpunkt?',
      explanation: { detailed: why, short: T`$${deltaSym(target)} = ${right}$` },
      established: T`${deltaSym(target)} = ${right}`,
      cards,
      thermo: figure(shown, target),
      // frei (M10 Schritt 1a-3); sinkt die Temperatur, ist die Änderung mit Vorzeichen auch richtig (Endwert minus Anfangswert,
      // im freien Modus steht nur „ΔT =“ vor dem Feld)
      numeric: physNumeric(result, [...wrong, ...extra], UNIT_PLAIN[target], { tolerance: TEMPERATURE_TOLERANCE, also: rising ? [] : [ratMul(rat(-1), result)] }),
    }
  }

  if (c.scale === 'F') {
    // Klausurniveau: erst die Änderung in Grad Celsius, dann in Kelvin
    const inC = convertDelta(delta, 'F', 'C')
    const celsiusWrong = [
      wrongTemp('phys-temp-differenz-32', ratMul(rat(5, 9), ratSub(delta, rat(32))), 'C'),
      wrongTemp('phys-temp-kehrwert', ratMul(rat(9, 5), delta), 'C'),
      wrongTemp('phys-temp-absolut', convertTemp(b, 'F', 'C'), 'C'),
    ]
    const step1 = changeStep('celsius', 'In Grad Celsius', delta, 'F', 'C', celsiusWrong, ['F'])
    // frei: Eine Änderung ist in Kelvin so groß wie in Grad Celsius, die Fehler des ersten Schritts bleiben dieselbe Zahl
    const step2 = changeStep(
      'ergebnis',
      'In Kelvin',
      D(inC),
      'C',
      'K',
      [wrongTemp('phys-temp-differenz-273', ratAdd(inC, ZERO_C), 'K'), wrongTemp('phys-temp-absolut', convertTemp(b, 'F', 'K'), 'K'), wrongTemp('phys-temp-absolut', convertTemp(a, 'F', 'K'), 'K')],
      ['F', 'C'],
      celsiusWrong.map((w) => wrongTemp(w.rule, w.value!, 'K')),
    )
    if (!step1 || !step2) return null
    steps.push(step1, step2)
  } else if (to === 'F') {
    const step = changeStep(
      'ergebnis',
      'Ergebnis',
      delta,
      'C',
      'F',
      [
        wrongTemp('phys-temp-differenz-32', ratAdd(ratMul(rat(9, 5), delta), rat(32)), 'F'),
        wrongTemp('phys-temp-kehrwert', ratMul(rat(5, 9), delta), 'F'),
        wrongTemp('phys-temp-absolut', convertTemp(b, 'C', 'F'), 'F'),
      ],
      ['C'],
    )
    if (!step) return null
    steps.push(step)
  } else {
    const plus = c.scale === 'C'
    const step = changeStep(
      'ergebnis',
      'Ergebnis',
      delta,
      c.scale,
      to,
      [
        wrongTemp('phys-temp-differenz-273', plus ? ratAdd(delta, ZERO_C) : abs(ratSub(delta, ZERO_C)), to),
        wrongTemp('phys-temp-absolut', convertTemp(b, c.scale, to), to),
        wrongTemp('phys-temp-absolut', convertTemp(a, c.scale, to), to),
      ],
      [c.scale],
    )
    if (!step) return null
    steps.push(step)
  }
  const target = c.scale === 'F' ? 'K' : to
  return {
    task: {
      ref,
      instruction: 'Rechne eine Temperaturänderung um',
      note: c.text.replace('@1', `$${given(a)}$`).replace('@2', `$${given(b)}$`),
      functionLatex: T`${given(a)} \to ${given(b)}`,
      steps,
      cards,
      resultLatex: T`${deltaSym(target)} = ${tempLatex(convertDelta(delta, c.scale, target), target)}`,
      answerLabel: deltaSym(target),
    },
    form: `temp-differenz:${level}:${c.scale}${target}`,
    substance: c.id,
  }
}

export const TEMPERATUR_RULES = [
  'phys-temp-273',
  'phys-temp-vorzeichen',
  'phys-temp-gleich',
  'phys-temp-32-stelle',
  'phys-temp-kehrwert',
  'phys-temp-32-vorzeichen',
  'phys-temp-32-vergessen',
  'phys-temp-differenz-273',
  'phys-temp-differenz-32',
  'phys-temp-absolut',
]

export const TEMPERATUR_GENERATORS: readonly PhysGenerator[] = [
  {
    kind: 'temp-kelvin',
    free: true,
    part: 'temperatur',
    weights: { 1: 1.8, 2: 0.5 },
    errors: ['phys-temp-273', 'phys-temp-vorzeichen', 'phys-temp-gleich'],
    generate: (level, rng, ref, focus) => kelvinTask(level, rng, ref, focus),
    example: (level, rng, sub) => kelvinTask(level, rng, { level, seed: 1 }, undefined, sub),
  },
  {
    kind: 'temp-fahrenheit',
    free: true,
    part: 'temperatur',
    weights: { 1: 1.2, 2: 1.5, 3: 0.5 },
    errors: FAHRENHEIT_RULES,
    generate: (level, rng, ref, focus) => fahrenheitTask(level, rng, ref, focus),
    example: (level, rng, sub) => fahrenheitTask(level, rng, { level, seed: 1 }, undefined, sub),
  },
  {
    kind: 'temp-differenz',
    free: true,
    part: 'temperatur',
    weights: { 2: 1, 3: 1 },
    errors: ['phys-temp-differenz-273', 'phys-temp-differenz-32', 'phys-temp-absolut', 'phys-temp-kehrwert'],
    generate: (level, rng, ref, focus) => changeTask(level, rng, ref, focus),
    example: (level, rng, sub) => changeTask(level, rng, { level, seed: 1 }, undefined, sub),
  },
  {
    kind: 'temp-kette',
    free: true,
    part: 'temperatur',
    weights: { 3: 1.5 },
    errors: [...FAHRENHEIT_RULES, 'phys-temp-273', 'phys-temp-vorzeichen', 'phys-temp-gleich'],
    generate: (level, rng, ref, focus) => chainTask(level, rng, ref, focus),
    example: (level, rng, sub) => chainTask(level, rng, { level, seed: 1 }, undefined, sub),
  },
]
