import type { GuidedStep } from '../../guided/types.ts'
import { formatLatex } from '../../quantity/numberDe.ts'
import { type Rational, rat, ratAbs, ratAdd, ratCmp, ratDiv, ratMul, ratSub, ratToNumber } from '../../rational.ts'
import type { Rng } from '../../random/rng.ts'
import type { Level, TaskRef } from '../../tasks/taskNumber.ts'
import { tolerantWrongs } from '../../quiz/calc.ts'
import { type Measured, decimalsOf, displayOf, measuredLatex, pow10, valueOf } from '../digits.ts'
import { physNumeric } from '../quantity.ts'
import {
  type Series,
  absSumOf,
  deviationsOf,
  fixedOf,
  meanOf,
  nearHalfAt,
  resultLatex,
  roundedUncertainty,
  seriesFigure,
  seriesListLatex,
  seriesOf,
  sigmaOf,
  sqrtOf,
  squareSumOf,
  threeDigits,
  totalOf,
  valueSquareSumOf,
} from '../series.ts'
import { type PhysCalc, type PhysGenerator, type WrongValue, physChoices } from './shared.ts'

// Baustein „Messreihen“ (M10 Schritt 1b-2a, docs/PHYSIK.md „Messreihe auswerten“ und „Messergebnis mit Unsicherheit“), vier
// Rechenarten:
// - „mittelwert“: Mittelwert einer Messreihe (Grundlagen vier oder fünf Werte, Vertiefung sechs bis acht)
// - „standardabweichung“: σ mit n − 1 (Grundlagen aus der Summe der Abweichungsquadrate, Vertiefung aus den Messwerten und
//   dem Mittelwert, Klausurniveau aus den Messwerten allein)
// - „messergebnis“: Ergebnis x̄ ± σ aus der Anzeige des Taschenrechners sinnvoll gerundet (Grundlagen ein Schritt, Vertiefung
//   erst die Unsicherheit, auch mit Nullen am Ende des Mittelwerts)
// - „auswertung“ (Klausurniveau): ganze Messreihe bis zum Ergebnis x̄ ± k·σ für etwa 68, 95 oder 99,7 % der Messwerte
// Typische Fehler aus PHYSIK.md: durch n geteilt, Wurzel vergessen, Abweichungen ohne Quadrat (heben sich auf), dazu Beträge
// statt Quadrate, Messwerte statt Abweichungen quadriert, Klammer unter der Wurzel vergessen, mittlere Abweichung statt σ;
// beim Ergebnis viel mehr Stellen, als die Unsicherheit hergibt, zu grob, abgeschnitten, Null am Ende vergessen, Faktor k.
// Mittelwert und Standardabweichung gibt es auch frei (Zahl eintippen); das Runden des Ergebnisses nur geführt, weil die
// Toleranz beim Eintippen das Runden nicht prüfen kann (wie bei den signifikanten Stellen).

const T = String.raw

export const MESSREIHEN_CARDS = { mittelwert: 'phys-mittelwert', sigma: 'phys-standardabweichung', ergebnis: 'phys-messergebnis' } as const

const COUNT_WORDS = ['', 'eine', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht']

export type Situation = {
  readonly id: string
  // # steht für die Zahl der Messungen als Wort („fünf“), etwa in „#mal“
  readonly text: string
  // Zeichen als LaTeX und als Text fürs Bild
  readonly sym: string
  readonly plain: string
  // Einheit als LaTeX und als Text
  readonly unit: string
  readonly unitPlain: string
  readonly decimals: number
  // Mitte der Messwerte in Einheiten der letzten Stelle
  readonly center: readonly [number, number]
  // größte Abweichung vom Mittelwert in Einheiten der letzten Stelle (σ dann etwa drei bis neun Einheiten); ohne: nur mit wide
  readonly spread?: readonly [number, number]
  // große Streuung (σ etwa 30 bis 90 Einheiten der letzten Stelle): Die Anzeige ist genauer als die Messung (Stoppuhr von Hand)
  readonly wide?: readonly [number, number]
  // Messgerät mit feiner Anzeige: Messreihe auch mit fast gleichen Werten (σ kleiner als eine Einheit der letzten Stelle)
  readonly fine?: boolean
}

const S = T`\mathrm{s}`
const MM = T`\mathrm{mm}`

export const SITUATIONS: readonly Situation[] = [
  { id: 'fallzeit', text: 'Eine Kugel fällt #mal aus derselben Höhe; die Fallzeit wird jedes Mal von Hand gestoppt.', sym: 't', plain: 't', unit: S, unitPlain: 's', decimals: 2, center: [40, 65], spread: [5, 14] },
  { id: 'pendel', text: 'Die Schwingungsdauer eines Fadenpendels wird #mal gestoppt.', sym: 'T', plain: 'T', unit: S, unitPlain: 's', decimals: 2, center: [120, 220], spread: [5, 14] },
  { id: 'reaktion', text: 'Bei einem Reaktionstest wird die Reaktionszeit einer Person #mal gemessen.', sym: 't', plain: 't', unit: S, unitPlain: 's', decimals: 2, center: [20, 32], spread: [5, 12] },
  { id: 'sprint', text: 'Eine Läuferin läuft #mal die 100 Meter; ihre Zeiten werden von Hand gestoppt.', sym: 't', plain: 't', unit: S, unitPlain: 's', decimals: 2, center: [1240, 1480], wide: [55, 120] },
  { id: 'modellauto', text: 'Ein Modellauto fährt #mal eine Runde auf seiner Bahn; die Rundenzeit wird gestoppt.', sym: 't', plain: 't', unit: S, unitPlain: 's', decimals: 1, center: [80, 160], spread: [5, 14] },
  { id: 'stab', text: 'Die Länge eines Metallstabs wird #mal mit dem Messschieber gemessen.', sym: 'l', plain: 'l', unit: MM, unitPlain: 'mm', decimals: 2, center: [12000, 15000], spread: [5, 14], fine: true },
  { id: 'draht', text: 'Der Durchmesser eines Drahts wird an # Stellen mit der Bügelmessschraube gemessen.', sym: 'd', plain: 'd', unit: MM, unitPlain: 'mm', decimals: 3, center: [480, 820], spread: [5, 14], fine: true },
  { id: 'muenzen', text: 'Aus einer Rolle werden # Münzen derselben Sorte einzeln gewogen.', sym: 'm', plain: 'm', unit: T`\mathrm{g}`, unitPlain: 'g', decimals: 2, center: [740, 790], spread: [5, 12], fine: true },
  { id: 'brett', text: 'Ein Brett wird #mal mit dem Zollstock gemessen.', sym: 'l', plain: 'l', unit: T`\mathrm{cm}`, unitPlain: 'cm', decimals: 1, center: [1180, 1260], spread: [5, 14] },
  { id: 'stapel', text: 'Die Höhe eines Stapels aus 100 Blatt Papier wird #mal gemessen.', sym: 'h', plain: 'h', unit: MM, unitPlain: 'mm', decimals: 1, center: [95, 110], spread: [5, 12] },
  { id: 'wasser', text: 'Die Temperatur von Wasser in einem Becherglas wird #mal abgelesen.', sym: T`\vartheta`, plain: 'ϑ', unit: T`{}^\circ\mathrm{C}`, unitPlain: '°C', decimals: 1, center: [205, 245], spread: [5, 12], fine: true },
  { id: 'echo', text: 'Vor einer Hauswand wird #mal die Zeit vom Klatschen bis zum Echo gestoppt.', sym: 't', plain: 't', unit: S, unitPlain: 's', decimals: 2, center: [30, 60], spread: [5, 14] },
  { id: 'feder', text: 'Eine Feder wird #mal mit demselben Gewichtsstück belastet; ihre Verlängerung wird gemessen.', sym: 's', plain: 's', unit: T`\mathrm{cm}`, unitPlain: 'cm', decimals: 1, center: [60, 120], spread: [5, 12] },
  { id: 'messzylinder', text: 'Ein Becher wird #mal gefüllt, das Wasser jedes Mal im Messzylinder gemessen.', sym: 'V', plain: 'V', unit: T`\mathrm{mL}`, unitPlain: 'mL', decimals: 0, center: [230, 270], spread: [5, 14] },
  { id: 'rampe', text: 'Ein Wagen rollt #mal dieselbe Rampe hinunter; die Zeit wird gestoppt.', sym: 't', plain: 't', unit: S, unitPlain: 's', decimals: 2, center: [150, 260], spread: [5, 14] },
  { id: 'schleuder', text: 'Ein Ball wird #mal mit derselben Schleuder abgeschossen; die Weite wird gemessen.', sym: 's', plain: 's', unit: T`\mathrm{m}`, unitPlain: 'm', decimals: 1, center: [32, 52], spread: [5, 12] },
  { id: 'sprunghoehe', text: 'Ein Ball wird #mal aus derselben Höhe fallen gelassen; abgelesen wird, wie hoch er zurückspringt.', sym: 'h', plain: 'h', unit: T`\mathrm{cm}`, unitPlain: 'cm', decimals: 0, center: [55, 80], spread: [5, 12] },
  { id: 'wasserkocher', text: 'Ein Wasserkocher wird #mal mit derselben Menge Wasser gefüllt; gemessen wird die Zeit, bis er abschaltet.', sym: 't', plain: 't', unit: S, unitPlain: 's', decimals: 0, center: [150, 200], spread: [5, 14] },
  { id: 'holzkugeln', text: 'Der Durchmesser von # Holzkugeln aus einer Packung wird gemessen.', sym: 'd', plain: 'd', unit: MM, unitPlain: 'mm', decimals: 1, center: [180, 260], spread: [5, 12] },
  { id: 'schrauben', text: 'Aus einer Packung werden # Schrauben herausgenommen und ihre Längen gemessen.', sym: 'l', plain: 'l', unit: MM, unitPlain: 'mm', decimals: 1, center: [395, 410], spread: [5, 12] },
  { id: 'aepfel', text: '# Äpfel aus einer Kiste werden einzeln gewogen.', sym: 'm', plain: 'm', unit: T`\mathrm{g}`, unitPlain: 'g', decimals: 0, center: [140, 190], spread: [5, 14] },
  { id: 'ultraschall', text: 'Die Laufzeit eines Ultraschallpulses durch einen Stab wird #mal gemessen.', sym: 't', plain: 't', unit: T`\mathrm{\mu s}`, unitPlain: 'µs', decimals: 1, center: [380, 420], spread: [5, 12], fine: true },
  { id: 'barometer', text: 'Ein Barometer wird an einem Vormittag #mal abgelesen.', sym: 'p', plain: 'p', unit: T`\mathrm{hPa}`, unitPlain: 'hPa', decimals: 1, center: [10100, 10200], spread: [5, 12], fine: true },
  { id: 'fahrrad', text: 'Eine Radfahrerin fährt #mal eine Runde auf dem Sportplatz; die Zeiten werden gestoppt.', sym: 't', plain: 't', unit: S, unitPlain: 's', decimals: 1, center: [380, 520], spread: [5, 14] },
  { id: 'laser', text: 'Die Länge eines Raums wird #mal mit einem Laser-Entfernungsmesser gemessen.', sym: 'l', plain: 'l', unit: T`\mathrm{m}`, unitPlain: 'm', decimals: 3, center: [7800, 8600], spread: [5, 12], fine: true },
  { id: 'federpendel', text: 'Die Zeit für zehn Schwingungen eines Federpendels wird #mal von Hand gestoppt.', sym: 't', plain: 't', unit: S, unitPlain: 's', decimals: 2, center: [820, 990], spread: [5, 14], wide: [55, 120] },
  { id: 'rohr', text: 'Der Innendurchmesser eines Rohrs wird an # Stellen gemessen.', sym: 'd', plain: 'd', unit: MM, unitPlain: 'mm', decimals: 2, center: [2400, 2600], spread: [5, 12], fine: true },
  { id: 'kugelstossen', text: 'Eine Kugelstoßerin stößt #mal; die Weiten werden auf den Zentimeter genau gemessen.', sym: 's', plain: 's', unit: T`\mathrm{m}`, unitPlain: 'm', decimals: 2, center: [900, 1200], wide: [55, 150] },
  { id: 'kart', text: 'Ein Kart fährt #mal eine Runde; die Zeit wird von Hand gestoppt, die Uhr zeigt Hundertstel.', sym: 't', plain: 't', unit: S, unitPlain: 's', decimals: 2, center: [4200, 5200], wide: [55, 150] },
]

// ---------------------------------------------------------------- Messreihen ziehen

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b))

// exakt: 'zero' Mittelwert genau in der Mitte (Abweichungen zusammen 0), 'd' mit den Nachkommastellen der Messwerte, 'd1'
// höchstens eine mehr, null: egal. roundCenter: Mitte mit 0 an der letzten Stelle
type DrawOptions = { readonly exact: 'zero' | 'd' | 'd1' | null; readonly spread: number; readonly roundCenter?: boolean }

// Messwerte als ganze Zahlen in Einheiten der letzten Stelle; mindestens drei verschiedene Werte
function drawInts(s: Situation, n: number, rng: Rng, o: DrawOptions): number[] | null {
  let center = rng.int(s.center[0], s.center[1])
  if (o.roundCenter) center = Math.round(center / 10) * 10
  const devs = Array.from({ length: n - 1 }, () => rng.int(-o.spread, o.spread))
  const partial = devs.reduce((a, b) => a + b, 0)
  const mod = o.exact === 'd' ? n : o.exact === 'd1' ? n / gcd(n, 10) : 1
  const last: number[] = []
  for (let x = -o.spread; x <= o.spread; x++) if (o.exact === 'zero' ? partial + x === 0 : (((partial + x) % mod) + mod) % mod === 0) last.push(x)
  if (last.length === 0) return null
  devs.push(rng.pick(last))
  const ints = rng.shuffle(devs.map((d) => center + d))
  if (ints.some((v) => v <= 0) || new Set(ints).size < 3) return null
  return ints
}

// Nachkommastellen, mit denen der Mittelwert genau dasteht (d oder d + 1); null, wenn er mehr bräuchte
function meanDecimals(series: Series): number | null {
  const m = meanOf(series)
  for (const d of [series.decimals, series.decimals + 1]) if (ratMul(m, pow10(d)).d === 1n) return d
  return null
}

// Wiederholt versuchen, bis etwas Brauchbares herauskommt
function find<X>(tries: number, f: () => X | null): X | null {
  for (let i = 0; i < tries; i++) {
    const x = f()
    if (x !== null) return x
  }
  return null
}

const pickSituation = (rng: Rng, sub: string | undefined, ok: (s: Situation) => boolean = (s) => s.spread !== undefined) => {
  const pool = SITUATIONS.filter(ok)
  return pool.find((s) => s.id === sub) ?? rng.pick(pool)
}

// ---------------------------------------------------------------- Schreiben

const withUnit = (tex: string, unit: string) => T`${tex}\,${unit}`
const bar = (sym: string) => T`\bar{${sym}}`
// Einheit im Quadrat: „\mathrm{s}“ → „\mathrm{s^2}“, „{}^\circ\mathrm{C}“ → „({}^\circ\mathrm{C})^2“
const squared = (unit: string) => (/^\\mathrm\{[^}]+\}$/.test(unit) ? unit.replace(/\}$/, '^2}') : T`(${unit})^2`)
const fixedTex = (r: Rational, d: number, mode: 'round' | 'cut' = 'round') => measuredLatex(fixedOf(r, d, mode))
// Zahl mit Vorzeichen (Abweichungen)
const signedTex = (r: Rational, d: number) => (r.n < 0n ? `-${fixedTex(ratMul(r, rat(-1)), d)}` : fixedTex(r, d))
// Anzeige des Taschenrechners (acht Ziffern), 0 als „0“
const displayTex = (r: Rational) => (r.n === 0n ? '0' : measuredLatex(displayOf(r)))
// Zwischenergebnis mit drei gültigen Ziffern
const threeTex = (r: Rational) => formatLatex(r, { scientific: r.n !== 0n && Math.abs(ratToNumber(r)) < 1e-3 })
const sumSymbol = (sym: string) => T`\sum (${sym}_i - ${bar(sym)})^2`
const ORDINALS = ['', 'ersten', 'zweiten', 'dritten', 'vierten', 'fünften', 'sechsten']
const placeName = (d: number) => (d === 0 ? 'an der Einerstelle' : `an der ${ORDINALS[d]} Stelle nach dem Komma`)

const situationText = (s: Situation, n: number) => {
  const text = s.text.replace(/#/g, COUNT_WORDS[n])
  return text.charAt(0).toUpperCase() + text.slice(1)
}
const listText = (s: Situation, series: Series) => T`Messwerte in $${s.unit}$: ${seriesListLatex(series)}.`

// ---------------------------------------------------------------- Schritte

export const MEAN_RULES = ['phys-mittel-n-minus-1', 'phys-mittel-min-max', 'phys-mittel-wert-vergessen'] as const

// Falsche Mittelwerte: durch n − 1 geteilt, Mitte zwischen kleinstem und größtem Wert, letzten Wert beim Addieren vergessen
export function meanWrongs(series: Series): { rule: string; value: Rational }[] {
  const n = series.values.length
  const total = totalOf(series)
  const nums = series.values.map(ratToNumber)
  const min = series.values[nums.indexOf(Math.min(...nums))]
  const max = series.values[nums.indexOf(Math.max(...nums))]
  return [
    { rule: 'phys-mittel-n-minus-1', value: ratDiv(total, rat(n - 1)) },
    { rule: 'phys-mittel-min-max', value: ratDiv(ratAdd(min, max), rat(2)) },
    { rule: 'phys-mittel-wert-vergessen', value: ratDiv(ratSub(total, series.values.at(-1)!), rat(n)) },
  ]
}

function meanStep(s: Situation, series: Series, rng: Rng, focus: string | undefined, free: boolean): GuidedStep | null {
  const D = meanDecimals(series)
  if (D === null) return null
  const n = series.values.length
  const mean = meanOf(series)
  const tex = (r: Rational) => {
    // genau mit D Stellen, sonst auf eine Stelle mehr als die Messwerte gerundet
    const exact = ratMul(r, pow10(D)).d === 1n
    return withUnit(fixedTex(r, exact ? D : series.decimals + 1), s.unit)
  }
  // frei: richtig höchstens ein Fünftel der letzten Stelle der Messwerte daneben (1 % wäre viel zu grob: Oft streut die ganze
  // Messreihe um weniger); auf die Stellen der Messwerte gerundet heißt es dann „Fast: Prüfe deine Rundung“
  const tolerance = { share: 0, absolute: 0.2 * 10 ** -series.decimals }
  // die Mitte zwischen kleinstem und größtem Wert nur, wenn sie deutlich daneben liegt
  const close = ratMul(rat(2), pow10(-series.decimals - 1))
  const wrongs = meanWrongs(series).filter((w) => ratCmp(ratAbs(ratSub(w.value, mean)), close) > 0)
  const wrong: WrongValue[] = wrongs.map((w) => ({ rule: w.rule, key: tex(w.value), content: `$${tex(w.value)}$`, value: w.value }))
  const right = tex(mean)
  const choices = physChoices(rng, { key: right, content: `$${right}$` }, wrong, focus)
  if (choices.length < 3) return null
  if (focus && (MEAN_RULES as readonly string[]).includes(focus) && !choices.some((c) => c.errorRuleId === focus)) return null
  const sumTex = withUnit(fixedTex(totalOf(series), series.decimals), s.unit)
  return {
    id: 'mittelwert',
    title: 'Mittelwert',
    question: T`Wie groß ist der Mittelwert $${bar(s.sym)}$?`,
    choices,
    hint: 'Addiere alle Messwerte und teile die Summe durch ihre Anzahl.',
    explanation: {
      detailed: T`Die Summe aller ${n} Messwerte ist $${sumTex}$. Geteilt durch ihre Anzahl $n = ${n}$: $${bar(s.sym)} = \frac{${sumTex}}{${n}} = ${right}$. Der Mittelwert liegt immer zwischen dem kleinsten und dem größten Messwert.`,
      short: T`$${bar(s.sym)} = ${right}$`,
    },
    established: T`${bar(s.sym)} = ${right}`,
    cards: [MESSREIHEN_CARDS.mittelwert],
    series: seriesFigure(series, s.plain, s.unitPlain, { mean: true, reveal: 'mean' }, D),
    ...(free ? { numeric: physNumeric(mean, wrongs, s.unit, { tolerance }) } : {}),
  }
}

export const SQUARE_RULES = ['phys-sigma-ohne-quadrat', 'phys-sigma-betraege', 'phys-sigma-werte-quadriert'] as const

// Falsche Summen: Abweichungen ohne Quadrat (ergibt 0), Beträge addiert, Messwerte statt Abweichungen quadriert
export const squareWrongs = (series: Series): { rule: string; value: Rational }[] => [
  { rule: 'phys-sigma-ohne-quadrat', value: rat(0) },
  { rule: 'phys-sigma-betraege', value: absSumOf(series) },
  { rule: 'phys-sigma-werte-quadriert', value: valueSquareSumOf(series) },
]

function squaresStep(s: Situation, series: Series, rng: Rng, focus: string | undefined): GuidedStep | null {
  const D = meanDecimals(series)
  if (D === null) return null
  const unit2 = squared(s.unit)
  const tex = (r: Rational) => withUnit(displayTex(r), unit2)
  const q = squareSumOf(series)
  const wrong: WrongValue[] = squareWrongs(series).map((w) => ({ rule: w.rule, key: tex(w.value), content: `$${tex(w.value)}$` }))
  const right = tex(q)
  const choices = physChoices(rng, { key: right, content: `$${right}$` }, wrong, focus)
  if (choices.length < 3) return null
  const devs = deviationsOf(series).map((d) => signedTex(d, D))
  return {
    id: 'quadrate',
    title: 'Abweichungsquadrate',
    question: T`Wie groß ist die Summe der Abweichungsquadrate $${sumSymbol(s.sym)}$?`,
    choices,
    hint: 'Ziehe von jedem Messwert den Mittelwert ab, quadriere jede Abweichung und addiere die Quadrate.',
    explanation: {
      detailed: T`Die Abweichungen vom Mittelwert in $${s.unit}$ sind ${devs.map((d) => `$${d}$`).join('; ')}. Zusammen ergeben sie $0$: Abweichungen nach oben und nach unten heben sich auf. Darum wird jede quadriert, dann zählt jede positiv. Quadriert und addiert: $${sumSymbol(s.sym)} = ${right}$.`,
      short: T`$${sumSymbol(s.sym)} = ${right}$`,
    },
    established: T`${sumSymbol(s.sym)} = ${right}`,
    cards: [MESSREIHEN_CARDS.sigma],
    series: seriesFigure(series, s.plain, s.unitPlain, { mean: true, deviations: true, reveal: null }, D),
  }
}

export const SIGMA_RULES = ['phys-sigma-durch-n', 'phys-sigma-ohne-wurzel', 'phys-sigma-klammer', 'phys-sigma-mittlere-abweichung'] as const

// Falsche Standardabweichungen aus der Summe q der Abweichungsquadrate: durch n, ohne Wurzel, Wurzel nur über der Summe;
// mit den Messwerten auch die mittlere Abweichung (Beträge durch n)
export function sigmaWrongs(q: Rational, n: number, series?: Series): { rule: string; value: Rational }[] {
  return [
    { rule: 'phys-sigma-durch-n', value: sqrtOf(ratDiv(q, rat(n))) },
    { rule: 'phys-sigma-ohne-wurzel', value: ratDiv(q, rat(n - 1)) },
    { rule: 'phys-sigma-klammer', value: ratDiv(sqrtOf(q), rat(n - 1)) },
    ...(series ? [{ rule: 'phys-sigma-mittlere-abweichung', value: ratDiv(absSumOf(series), rat(n)) }] : []),
  ]
}

function sigmaStep(s: Situation, q: Rational, n: number, rng: Rng, focus: string | undefined, free: boolean, series?: Series): GuidedStep | null {
  const sigma = sqrtOf(ratDiv(q, rat(n - 1)))
  const latex = (r: Rational) => withUnit(threeTex(r), s.unit)
  const wrong = tolerantWrongs(sigma, sigmaWrongs(q, n, series), latex)
  const right = latex(sigma)
  const choices = physChoices(rng, { key: right, content: `$${right}$` }, wrong, focus)
  if (choices.length < 3) return null
  if (focus && (SIGMA_RULES as readonly string[]).includes(focus) && (series || focus !== 'phys-sigma-mittlere-abweichung') && !choices.some((c) => c.errorRuleId === focus)) return null
  const qTex = withUnit(displayTex(q), squared(s.unit))
  const D = series ? meanDecimals(series) : null
  return {
    id: 'sigma',
    title: 'Standardabweichung',
    question: T`Wie groß ist die Standardabweichung $\sigma$?`,
    choices,
    hint: T`Teile die Summe der Abweichungsquadrate durch $n - 1$ und ziehe aus dem Ganzen die Wurzel.`,
    explanation: {
      detailed: T`$\sigma = \sqrt{\frac{${sumSymbol(s.sym)}}{n - 1}} = \sqrt{\frac{${qTex}}{${n - 1}}} \approx ${right}$. Geteilt wird durch $n - 1 = ${n - 1}$, nicht durch $n = ${n}$. Die Wurzel macht aus $${squared(s.unit)}$ wieder $${s.unit}$: $\sigma$ hat die Einheit der Messwerte.`,
      short: T`$\sigma \approx ${right}$`,
    },
    established: T`\sigma \approx ${right}`,
    cards: [MESSREIHEN_CARDS.sigma],
    ...(series && D !== null ? { series: seriesFigure(series, s.plain, s.unitPlain, { mean: true, band: { k: 1, sigma }, reveal: 'band' }, D) } : {}),
    ...(free ? { numeric: physNumeric(sigma, wrong, s.unit) } : {}),
  }
}

export const RESULT_RULES = [
  'phys-unsicherheit-alle-ziffern',
  'phys-unsicherheit-wert-zu-genau',
  'phys-unsicherheit-null-fehlt',
  'phys-unsicherheit-wert-zu-grob',
  'phys-unsicherheit-abgeschnitten',
  'phys-unsicherheit-messstelle',
  'phys-unsicherheit-faktor',
] as const

// Wie das Ergebnis gerundet wird: gleich (Unsicherheit an der letzten Stelle der Messwerte), grob (eine Stelle davor: die
// Anzeige ist genauer als die Messung), fein (eine Stelle dahinter), null (der Mittelwert braucht Nullen am Ende)
export type ResultCase = 'gleich' | 'grob' | 'fein' | 'null'

export type Rounding = {
  readonly k: number
  readonly u: Rational
  readonly place: number
  readonly unc: Measured
  readonly mean: Measured
  readonly kind: ResultCase
}

// Ergebnis x̄ ± k·σ runden; null, wenn es nicht eindeutig ist (auch nicht mit σ auf drei Ziffern gerundet)
export function roundResult(series: Series, k: number): Rounding | null {
  const mean = meanOf(series)
  const sigma = sigmaOf(series)
  const u = ratMul(rat(k), sigma)
  const r = roundedUncertainty(u)
  const r3 = roundedUncertainty(ratMul(rat(k), threeDigits(sigma)))
  if (!r || !r3 || r3.place !== r.place || r3.value.mantissa !== r.value.mantissa) return null
  const D = -r.place
  if (nearHalfAt(mean, D)) return null
  const shown = decimalsOf(displayOf(mean)) ?? 0
  const kind: ResultCase = shown < D ? 'null' : r.place > -series.decimals ? 'grob' : r.place < -series.decimals ? 'fein' : 'gleich'
  return { k, u, place: r.place, unc: r.value, mean: fixedOf(mean, D), kind }
}

// Falsche Ergebnisse (Reihenfolge = Vorrang bei gleicher Schreibweise). known: Die Unsicherheit ist schon gerundet (Vertiefung,
// zweiter Schritt); dann geht es nur noch um den Mittelwert
export function resultWrongs(series: Series, r: Rounding, unit: string, known: boolean, askedK: boolean): { rule: string; latex: string }[] {
  const mean = meanOf(series)
  const D = -r.place
  const meanShown = displayOf(mean)
  const out: { rule: string; latex: string }[] = []
  if (!known) out.push({ rule: 'phys-unsicherheit-alle-ziffern', latex: resultLatex(meanShown, displayOf(r.u), unit) })
  out.push({ rule: 'phys-unsicherheit-wert-zu-genau', latex: resultLatex(fixedOf(mean, D + 1), r.unc, unit) })
  if (r.kind === 'null') out.push({ rule: 'phys-unsicherheit-null-fehlt', latex: resultLatex(meanShown, r.unc, unit) })
  if (D >= 1) out.push({ rule: 'phys-unsicherheit-wert-zu-grob', latex: resultLatex(fixedOf(mean, D - 1), r.unc, unit) })
  out.push({ rule: 'phys-unsicherheit-abgeschnitten', latex: resultLatex(fixedOf(mean, D, 'cut'), known ? r.unc : fixedOf(r.u, D, 'cut'), unit) })
  if (!known && D > series.decimals) {
    const coarse = fixedOf(r.u, series.decimals)
    if (valueOf(coarse).n !== 0n) out.push({ rule: 'phys-unsicherheit-messstelle', latex: resultLatex(fixedOf(mean, series.decimals), coarse, unit) })
  }
  if (askedK) {
    const other = r.k === 1 ? 2 : 1
    const u = ratMul(rat(other), sigmaOf(series))
    const place = Math.min(0, Math.floor(Math.log10(ratToNumber(u))))
    out.push({ rule: 'phys-unsicherheit-faktor', latex: resultLatex(fixedOf(mean, -place), fixedOf(u, -place), unit) })
  }
  return out
}

const PERCENT: Readonly<Record<number, string>> = { 1: '68 %', 2: '95 %', 3: '99,7 %' }

// Ziffer nach der Stelle der Unsicherheit (für den Text „die nächste Ziffer ist eine 7“)
const nextDigit = (u: Rational, place: number) => Math.floor(ratToNumber(ratMul(u, pow10(-place + 1)))) % 10

function resultStep(s: Situation, series: Series, r: Rounding, rng: Rng, focus: string | undefined, o: { known: boolean; askedK: boolean; question: string }): GuidedStep | null {
  const right = resultLatex(r.mean, r.unc, s.unit)
  const wrong: WrongValue[] = resultWrongs(series, r, s.unit, o.known, o.askedK).map((w) => ({ rule: w.rule, key: w.latex, content: `$${w.latex}$` }))
  const choices = physChoices(rng, { key: right, content: `$${right}$` }, wrong, focus)
  if (choices.length < 3) return null
  const D = -r.place
  const mean = meanOf(series)
  const shown = displayOf(mean)
  const kText = r.k === 1 ? '' : T`Im Bereich $${bar(s.sym)} \pm ${r.k}\sigma$ liegen etwa ${PERCENT[r.k]} der Messwerte, die Unsicherheit ist also $${r.k}\sigma \approx ${threeTex(r.u)}\,${s.unit}$. `
  const uTex = r.k === 1 ? displayTex(r.u) : threeTex(r.u)
  const zeros = decimalsOf(shown) ?? 0
  const zeroNote =
    r.kind === 'null'
      ? ` Der Taschenrechner lässt Nullen am Ende weg; im Ergebnis ${D - zeros === 1 ? 'gehört eine Null' : 'gehören Nullen'} dazu, denn so genau ist der Mittelwert bekannt.`
      : ''
  const meanPart =
    measuredLatex(shown) === measuredLatex(r.mean)
      ? T`Der Mittelwert $${measuredLatex(shown)}$ endet schon an dieser Stelle.`
      : r.kind === 'null'
        ? T`Bis zu dieser Stelle schreibst du auch den Mittelwert: $${measuredLatex(shown)} = ${measuredLatex(r.mean)}$.`
        : T`Auf dieselbe Stelle rundest du den Mittelwert: $${measuredLatex(shown)} \approx ${measuredLatex(r.mean)}$.`
  const uncPart = o.known
    ? T`Die Unsicherheit $${measuredLatex(r.unc)}\,${s.unit}$ steht ${placeName(D)}.`
    : T`${kText}Die Unsicherheit rundest du auf eine signifikante Stelle: $${uTex} \approx ${measuredLatex(r.unc)}$ (die nächste Ziffer ist eine $${nextDigit(r.u, r.place)}$). Sie steht ${placeName(D)}.`
  return {
    id: 'ergebnis',
    title: 'Ergebnis',
    question: o.question,
    choices,
    hint: o.known
      ? 'Runde den Mittelwert auf dieselbe Stelle wie die Unsicherheit.'
      : 'Runde zuerst die Unsicherheit auf eine signifikante Stelle, dann den Mittelwert auf dieselbe Stelle.',
    explanation: {
      detailed: T`${uncPart} ${meanPart}${zeroNote} Ergebnis: $${s.sym} = ${right}$.`,
      short: T`$${s.sym} = ${right}$`,
    },
    established: T`${s.sym} = ${right}`,
    cards: [MESSREIHEN_CARDS.ergebnis],
  }
}

// Unsicherheit runden (Vertiefung, erster Schritt): abgeschnitten, alle Ziffern, auf die Stelle der Messwerte
function uncertaintyStep(s: Situation, series: Series, r: Rounding, rng: Rng, focus: string | undefined): GuidedStep | null {
  const tex = (m: Measured) => withUnit(measuredLatex(m), s.unit)
  const D = -r.place
  const wrong: WrongValue[] = [
    { rule: 'phys-unsicherheit-abgeschnitten', key: tex(fixedOf(r.u, D, 'cut')), content: `$${tex(fixedOf(r.u, D, 'cut'))}$` },
    { rule: 'phys-unsicherheit-alle-ziffern', key: tex(displayOf(r.u)), content: `$${tex(displayOf(r.u))}$` },
  ]
  if (D > series.decimals) {
    const coarse = fixedOf(r.u, series.decimals)
    if (valueOf(coarse).n !== 0n) wrong.push({ rule: 'phys-unsicherheit-messstelle', key: tex(coarse), content: `$${tex(coarse)}$` })
  }
  const right = tex(r.unc)
  const choices = physChoices(rng, { key: right, content: `$${right}$` }, wrong, focus)
  if (choices.length < 3) return null
  return {
    id: 'unsicherheit',
    title: 'Unsicherheit runden',
    question: T`Wie rundest du die Unsicherheit $\sigma = ${displayTex(r.u)}\,${s.unit}$?`,
    choices,
    hint: 'Eine Unsicherheit bekommt eine signifikante Stelle. Schau auf die Ziffer danach.',
    explanation: {
      detailed: T`Die Unsicherheit ist selbst nur ungefähr bekannt, darum bekommt sie eine signifikante Stelle. Die erste Ziffer, die nicht $0$ ist, steht ${placeName(D)}; die nächste ist eine $${nextDigit(r.u, r.place)}$, also wird aufgerundet: $\sigma \approx ${right}$. Wie genau die Messwerte angezeigt werden, spielt dafür keine Rolle.`,
      short: T`$\sigma \approx ${right}$`,
    },
    established: T`\sigma \approx ${right}`,
    cards: [MESSREIHEN_CARDS.ergebnis],
  }
}

// ---------------------------------------------------------------- Rechenarten

function mittelwertTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): PhysCalc | null {
  const s = pickSituation(rng, sub)
  const n = level === 1 ? rng.pick([4, 5]) : rng.pick([6, 7, 8])
  const ints = drawInts(s, n, rng, { exact: 'd1', spread: rng.int(s.spread![0], s.spread![1]) })
  if (!ints) return null
  const series = seriesOf(ints, s.decimals)
  const step = meanStep(s, series, rng, focus, true)
  if (!step) return null
  const exact = meanDecimals(series) === s.decimals
  return {
    task: {
      ref,
      instruction: 'Bilde den Mittelwert',
      note: `${situationText(s, n)} ${listText(s, series)}`,
      functionLatex: T`${bar(s.sym)} = \frac{1}{n} \sum ${s.sym}_i = \;?`,
      steps: [step],
      cards: [MESSREIHEN_CARDS.mittelwert],
      answerLabel: bar(s.sym),
      resultLatex: step.established as string,
    },
    form: `mittelwert:${level}:${n}:${exact ? 'glatt' : 'mehr'}`,
    substance: s.id,
  }
}

function sigmaTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): PhysCalc | null {
  const s = pickSituation(rng, sub)
  const n = level === 3 ? rng.pick([6, 7, 8]) : rng.pick([4, 5, 6])
  // Vertiefung: Mittelwert mit den Stellen der Messwerte (glatte Abweichungen); Klausurniveau auch eine Stelle mehr
  const ints = drawInts(s, n, rng, { exact: level === 2 ? 'd' : 'd1', spread: rng.int(s.spread![0], s.spread![1]) })
  if (!ints) return null
  const series = seriesOf(ints, s.decimals)
  const q = squareSumOf(series)
  const steps: GuidedStep[] = []
  if (level === 3) {
    const mean = meanStep(s, series, rng, focus, false)
    if (!mean) return null
    steps.push(mean)
  }
  if (level >= 2) {
    const squares = squaresStep(s, series, rng, focus)
    if (!squares) return null
    steps.push(squares)
  }
  const sigma = sigmaStep(s, q, n, rng, focus, true, level >= 2 ? series : undefined)
  if (!sigma) return null
  steps.push(sigma)
  const qTex = withUnit(displayTex(q), squared(s.unit))
  const D = meanDecimals(series)!
  const meanTex = withUnit(fixedTex(meanOf(series), D), s.unit)
  const note =
    level === 1
      ? T`${situationText(s, n)} Für die Summe der Abweichungsquadrate ergibt sich $${sumSymbol(s.sym)} = ${qTex}$.`
      : level === 2
        ? T`${situationText(s, n)} ${listText(s, series)} Ihr Mittelwert ist $${bar(s.sym)} = ${meanTex}$.`
        : `${situationText(s, n)} ${listText(s, series)}`
  return {
    task: {
      ref,
      instruction: 'Berechne die Standardabweichung',
      note,
      functionLatex: T`\sigma = \sqrt{\frac{${sumSymbol(s.sym)}}{n - 1}} = \;?`,
      steps,
      cards: [...new Set(steps.flatMap((x) => x.cards))],
      answerLabel: T`\sigma`,
      resultLatex: sigma.established as string,
    },
    form: `sigma:${level}:${n}${level === 3 ? `:${D === s.decimals ? 'glatt' : 'mehr'}` : ''}`,
    substance: s.id,
  }
}

// Messreihe zu einem Fall der Rundung (Grundlagen und Vertiefung: nur die Anzeige zählt, der Mittelwert muss nicht glatt sein;
// Klausurniveau: glatt bis auf eine Stelle mehr, weil die Messwerte dastehen)
function seriesFor(kind: ResultCase, k: number, level: Level, rng: Rng, sub: string | undefined): { s: Situation; series: Series; r: Rounding } | null {
  const ok = (s: Situation) => (kind === 'grob' ? s.wide !== undefined : kind === 'fein' ? s.fine === true : kind === 'null' ? s.spread !== undefined && s.decimals >= 1 : s.spread !== undefined)
  const s = pickSituation(rng, sub, ok)
  if (!ok(s)) return null
  return find(60, () => {
    const n = level === 3 ? rng.int(5, 8) : rng.int(5, 6)
    const spread = kind === 'grob' ? rng.int(s.wide![0], s.wide![1]) : kind === 'fein' ? 1 : rng.int(s.spread![0], s.spread![1])
    const exact = kind === 'null' ? 'zero' : level === 3 ? 'd1' : null
    // bei k > 1 kleinere Streuung, damit k·σ an derselben Stelle bleibt (fein nur mit k = 1)
    const scaled = kind === 'fein' ? spread : Math.max(2, Math.round(spread / k))
    const ints = drawInts(s, n, rng, { exact, spread: scaled, roundCenter: kind === 'null' })
    if (!ints) return null
    const series = seriesOf(ints, s.decimals)
    if (level === 3 && meanDecimals(series) === null) return null
    const r = roundResult(series, k)
    if (!r || r.kind !== kind) return null
    return { s, series, r }
  })
}

const L1_CASES: readonly ResultCase[] = ['gleich', 'gleich', 'grob', 'fein']
const L2_CASES: readonly ResultCase[] = ['gleich', 'grob', 'fein', 'null', 'null']
// Fehler, die nur in einem Fall vorkommen (gezielt üben: diesen Fall ziehen)
const CASE_OF_RULE: Readonly<Record<string, ResultCase>> = { 'phys-unsicherheit-null-fehlt': 'null', 'phys-unsicherheit-messstelle': 'fein' }

function messergebnisTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string, wanted?: ResultCase): PhysCalc | null {
  const forced = focus ? CASE_OF_RULE[focus] : undefined
  const kind = wanted ?? (forced && (level === 2 || forced !== 'null') ? forced : rng.pick(level === 1 ? L1_CASES : L2_CASES))
  const found = seriesFor(kind, 1, level, rng, sub)
  if (!found) return null
  const { s, series, r } = found
  const n = series.values.length
  const mean = meanOf(series)
  const steps: GuidedStep[] = []
  if (level === 2) {
    const unc = uncertaintyStep(s, series, r, rng, focus)
    if (!unc) return null
    steps.push(unc)
  }
  const result = resultStep(s, series, r, rng, focus, {
    known: level === 2,
    askedK: false,
    question: level === 2 ? T`Wie schreibst du damit das Ergebnis $${s.sym} = ${bar(s.sym)} \pm \sigma$?` : T`Wie gibst du das Ergebnis $${s.sym} = ${bar(s.sym)} \pm \sigma$ sinnvoll gerundet an?`,
  })
  if (!result) return null
  steps.push(result)
  if (focus && (RESULT_RULES as readonly string[]).includes(focus) && (forced === undefined || kind === forced) && focus !== 'phys-unsicherheit-faktor' && !steps.some((x) => x.choices.some((c) => c.errorRuleId === focus))) return null
  return {
    task: {
      ref,
      instruction: 'Gib das Ergebnis mit Unsicherheit an',
      note: T`${situationText(s, n)} Für den Mittelwert zeigt der Taschenrechner $${bar(s.sym)} = ${displayTex(mean)}\,${s.unit}$, für die Standardabweichung $\sigma = ${displayTex(r.u)}\,${s.unit}$.`,
      functionLatex: T`${s.sym} = ${bar(s.sym)} \pm \sigma = \;?`,
      steps,
      cards: [MESSREIHEN_CARDS.ergebnis],
      resultLatex: result.established as string,
    },
    form: `ergebnis:${level}:${r.kind}`,
    substance: s.id,
  }
}

const K_CHOICES: readonly number[] = [1, 2, 2, 3]

function auswertungTask(rng: Rng, ref: TaskRef, focus?: string, sub?: string, wanted?: { k: number; kind: ResultCase }): PhysCalc | null {
  const forced = focus ? CASE_OF_RULE[focus] : undefined
  const kind = wanted?.kind ?? forced ?? rng.pick<ResultCase>(['gleich', 'gleich', 'grob', 'fein', 'null'])
  // fast gleiche Messwerte: k·σ läge für k > 1 schon an der Stelle der Messwerte
  const k = kind === 'fein' ? 1 : (wanted?.k ?? rng.pick(K_CHOICES))
  const found = seriesFor(kind, k, 3, rng, sub)
  if (!found) return null
  const { s, series, r } = found
  const n = series.values.length
  const mean = meanStep(s, series, rng, focus, false)
  const squares = squaresStep(s, series, rng, focus)
  const sigma = sigmaStep(s, squareSumOf(series), n, rng, focus, false, series)
  if (!mean || !squares || !sigma) return null
  const result = resultStep(s, series, r, rng, focus, {
    known: false,
    askedK: true,
    question: T`Gib das Ergebnis so an, dass der Bereich etwa ${PERCENT[k]} der Messwerte umfasst.`,
  })
  if (!result) return null
  const D = meanDecimals(series)!
  const sigmaValue = sigmaOf(series)
  const steps = [mean, squares, sigma, { ...result, series: seriesFigure(series, s.plain, s.unitPlain, { mean: true, band: { k, sigma: sigmaValue }, reveal: 'band' }, D) }]
  if (focus && (RESULT_RULES as readonly string[]).includes(focus) && (forced === undefined || kind === forced) && !steps.some((x) => x.choices.some((c) => c.errorRuleId === focus))) return null
  return {
    task: {
      ref,
      instruction: 'Werte die Messreihe aus',
      note: T`${situationText(s, n)} ${listText(s, series)} Gesucht ist das Ergebnis mit dem Bereich, in dem etwa ${PERCENT[k]} der Messwerte liegen.`,
      functionLatex: T`${s.sym} = ${bar(s.sym)} \pm \;?`,
      steps,
      cards: [MESSREIHEN_CARDS.mittelwert, MESSREIHEN_CARDS.sigma, MESSREIHEN_CARDS.ergebnis],
      resultLatex: result.established as string,
    },
    form: `auswertung:3:${k}:${r.kind}`,
    substance: s.id,
  }
}

export const MESSREIHEN_RULES = [...MEAN_RULES, ...SQUARE_RULES, ...SIGMA_RULES, ...RESULT_RULES] as const

export const MESSREIHEN_GENERATORS: readonly PhysGenerator[] = [
  {
    kind: 'mittelwert',
    part: 'messreihen',
    weights: { 1: 1.4, 2: 0.8 },
    errors: [...MEAN_RULES],
    free: true,
    generate: (level, rng, ref, focus) => mittelwertTask(level, rng, ref, focus),
    example: (level, rng, sub) => mittelwertTask(level, rng, { level, seed: 1 }, undefined, sub),
  },
  {
    kind: 'standardabweichung',
    part: 'messreihen',
    weights: { 1: 1, 2: 1.4, 3: 1 },
    errors: [...MEAN_RULES, ...SQUARE_RULES, ...SIGMA_RULES],
    free: true,
    generate: (level, rng, ref, focus) => sigmaTask(level, rng, ref, focus),
    example: (level, rng, sub) => sigmaTask(level, rng, { level, seed: 1 }, undefined, sub),
  },
  {
    kind: 'messergebnis',
    part: 'messreihen',
    weights: { 1: 1.2, 2: 1.2 },
    errors: RESULT_RULES.filter((r) => r !== 'phys-unsicherheit-faktor'),
    generate: (level, rng, ref, focus) => messergebnisTask(level, rng, ref, focus),
    example: (level, rng, sub) => messergebnisTask(level, rng, { level, seed: 1 }, undefined, sub, 'gleich'),
  },
  {
    kind: 'auswertung',
    part: 'messreihen',
    weights: { 3: 1.6 },
    errors: [...MESSREIHEN_RULES],
    generate: (_level, rng, ref, focus) => auswertungTask(rng, ref, focus),
    example: (_level, rng, sub) => auswertungTask(rng, { level: 3, seed: 1 }, undefined, sub, { k: 2, kind: 'gleich' }),
  },
]
