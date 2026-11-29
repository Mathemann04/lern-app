import { tolerantWrongs } from '../../chem/generators/shared.ts'
import type { GuidedStep } from '../../guided/types.ts'
import { formatLatex, roundSignificant } from '../../quantity/numberDe.ts'
import { type Rational, parseDecimal, rat, ratAdd, ratCmp, ratDiv, ratMul } from '../../rational.ts'
import type { Rng } from '../../random/rng.ts'
import type { Level, TaskRef } from '../../tasks/taskNumber.ts'
import { tensileFigureId, wkFigureById } from '../figures.ts'
import {
  SLOPE_MAX_LEVEL,
  TENSILE_CLASSES,
  TENSILE_CLASS_NAMES,
  type TensileClass,
  type TensileSpec,
  mainScale,
  randomSpec,
  rasterOf,
  startScale,
  tensilePoint,
  tensileSpecId,
  yieldStrength,
} from '../tensile.ts'
import { type WkCalc, type WkGenerator, type WrongValue, wkChoices } from './shared.ts'

// „Kennwerte aus der Kurve ablesen“ im Thema „Zugversuch“ (M5 Schritt 4a-2b, Unterthema „Kennwerte aus Kurve und Messwerten“;
// docs/WERKSTOFFKUNDE.md Kapitel 2 Teil 1, Kennwerte entlang der Kurve; Regeln §6 „Ablesen“ und §8 „σ-ε-Kurve“). Die σ-ε-Kurve
// hat ein Raster (Bild-Zusatz „raster“); Streckgrenzen und die Hookesche Gerade liest man im großen Anfang (Zusatz „anfang“), weil
// sie in der Lupe am Handy zu klein wären. Richtig ist der genaue Wert der Kurve; jede falsche Antwort liegt mindestens einen
// ganzen Rasterschritt von ihm und von den anderen entfernt (dann ist die richtige auch mit einem halben Rasterschritt Toleranz
// eindeutig die nächste). Falsche Antworten: typische Fehler mit eigener Stelle (Bruch statt Maximum, Fließen statt Maximum,
// R_eH und R_eL vertauscht, 0,2 % Gesamtdehnung, A_g und A vertauscht) und Rasterlinien falsch gezählt.
// - Grundlagen: R_m (Kennwerte mit Namen), Streckgrenze im großen Anfang (mit Namen, Parallele eingezeichnet), A oder A_g mit
//   eingezeichneten Rückfederungsgeraden.
// - Vertiefung: dasselbe ohne Namen (R_p0,2 mit eingezeichneter Parallele, A und A_g ohne Rückfederungsgeraden) und der E-Modul:
//   einen Punkt der Hookeschen Geraden ablesen, dann E = σ/ε in GPa.
// - Klausurniveau: Streckgrenze (R_p0,2 ohne Parallele), R_m und A nacheinander; oder E-Modul, Streckgrenze und die Gesamtdehnung
//   an der Streckgrenze (0,2 % + R_p0,2/E bzw. R_eH/E).
// Rechnungen nennen die abgelesenen Werte: Sie stehen unter „Bisher“ und werden so weiterverwendet.

const T = String.raw
const KARTE = ['wk-zv-ablesen']
const DEHNGRENZE = ['wk-zv-dehngrenze']
const BLEIBEND = ['wk-zv-bleibend']
const VERZAEHLT = 'wk-zv-ab-verzaehlt'
const NMM = T`\,\mathrm{N/mm^2}`
const PC = T`\,\%`
const GPA = T`\,\mathrm{GPa}`

const dec = (x: number) => parseDecimal(String(Math.round(x * 1e6) / 1e6))!
// Zahl genau wie gegeben (Ablesewerte sind ganze Zahlen oder Teile eines Rasterschritts), ab fünf Stellen mit Abstand: 210 000
const group = (latex: string) => (/^\d{5,}$/.test(latex) ? latex.replace(/\B(?=(\d{3})+(?!\d))/g, '\\,') : latex)
const exact = (r: Rational) => group(formatLatex(r, { significant: 8, scientific: false }))
const num = (x: number) => exact(dec(x))
// Rechenergebnis auf drei gültige Ziffern
const shown = (r: Rational) => formatLatex(r)
const eq = (r: Rational) => (ratCmp(roundSignificant(r).value, r) === 0 ? '=' : T`\approx`)

const fromMaterial = (cls: TensileClass) => (cls === 'baustahl' ? 'aus unlegiertem Baustahl' : cls === 'verguetung' ? 'aus einem Vergütungsstahl' : `aus einer ${TENSILE_CLASS_NAMES[cls].name}`)
// Name in der Kennwerttabelle (materials.ts, E_MODULI)
const tableName = (cls: TensileClass) => (cls === 'aluminium' ? 'Aluminium' : cls === 'titan' ? 'Titan' : 'Stahl')

// ---------------------------------------------------------------- Schritt mit einem abgelesenen Wert

type Reading = {
  readonly id: string
  readonly title: string
  readonly question: string
  readonly value: number
  // Einheit als LaTeX mit kleinem Abstand davor
  readonly unit: string
  // Rasterschritt der Achse, auf der man abliest, und ihr Ende
  readonly step: number
  readonly max: number
  // typische Fehler mit eigener Stelle der Kurve
  readonly concept: readonly { readonly rule: string; readonly value: number }[]
  // Werte „Rasterlinien falsch gezählt“ in Gruppen (erst die erste Gruppe, darin gemischt); ohne Angabe ein und zwei Linien daneben
  readonly offsets?: readonly (readonly number[])[]
  // weitere Stellen, an denen man vernünftig ablesen könnte (Ende der Kurve neben A): keine falsche Antwort in ihrer Nähe
  readonly avoid?: readonly number[]
  readonly hint: string
  readonly detailed: string
  readonly short: string
  readonly established: string
  readonly cards: readonly string[]
  readonly figure: string
}

// Falsche Antworten: höchstens zwei typische Fehler (der gesuchte zuerst), dann falsch gezählte Linien, zusammen höchstens drei;
// jede positiv, auf der Achse und mindestens einen Rasterschritt von der richtigen, den Stellen aus avoid und den anderen entfernt.
// Falsch gezählte Linien liegen auch nie an der Stelle eines typischen Fehlers, der hier wegfiel (zu nah an der richtigen oder an
// einem anderen): Sonst stünde dort ein Wert mit dem falschen Fehlernamen (Hinweis der unabhängigen Prüfung).
export function readingWrongs(rng: Rng, r: Reading, focus?: string): { rule: string; value: number }[] {
  const near = (a: number, b: number) => Math.abs(a - b) < r.step - 1e-9
  const kept: { rule: string; value: number }[] = []
  const fits = (w: number) => w > 0 && w <= r.max + 1e-9 && !near(w, r.value) && !(r.avoid ?? []).some((a) => near(w, a)) && kept.every((k) => !near(w, k.value))
  const concept = rng.shuffle(r.concept).sort((a, b) => Number(b.rule === focus) - Number(a.rule === focus))
  for (const c of concept) if (kept.length < 2 && fits(c.value)) kept.push(c)
  const groups = r.offsets ?? [
    [r.value + r.step, r.value - r.step],
    [r.value + 2 * r.step, r.value - 2 * r.step],
  ]
  const spots = r.concept.map((c) => c.value)
  for (const g of groups) for (const v of rng.shuffle(g)) if (kept.length < 3 && fits(v) && !spots.some((x) => near(v, x))) kept.push({ rule: VERZAEHLT, value: v })
  return kept
}

function readStep(rng: Rng, r: Reading, focus?: string): GuidedStep {
  const latex = (x: number) => `${num(x)}${r.unit}`
  const wrong: WrongValue[] = readingWrongs(rng, r, focus).map((k) => ({ rule: k.rule, key: latex(k.value), content: `$${latex(k.value)}$` }))
  return {
    id: r.id,
    title: r.title,
    question: r.question,
    choices: wkChoices(rng, { key: latex(r.value), content: `$${latex(r.value)}$` }, wrong, focus),
    hint: r.hint,
    explanation: { detailed: r.detailed, short: r.short },
    established: r.established,
    cards: r.cards,
    figure: r.figure,
  }
}

const lineValue = (step: number, unit: string) => T`Eine Rasterlinie steht für $${num(step)}${unit}$.`

// ---------------------------------------------------------------- Zugfestigkeit

function rmStep(rng: Rng, s: TensileSpec, figure: string, labeled: boolean, focus?: string): GuidedStep {
  const r = rasterOf(s, false)
  // die Streckgrenze, die man in der ganzen Kurve sieht: das Fließen bei R_eL bzw. das Knie bei R_p0,2
  const flow = s.yield.kind === 'ausgepraegt' ? s.yield.ReL : s.yield.Rp
  return readStep(
    rng,
    {
      id: 'rm',
      title: 'Zugfestigkeit ablesen',
      question: labeled ? T`Lies die Zugfestigkeit $R_m$ ab.` : T`Lies die Zugfestigkeit $R_m$ in der Kurve ab.`,
      value: s.Rm,
      unit: NMM,
      step: r.y,
      max: mainScale(s).yMax,
      concept: [
        { rule: 'wk-zv-rm-bruch', value: s.fracture },
        { rule: 'wk-zv-rm-streckgrenze', value: flow },
      ],
      hint: labeled
        ? T`Geh vom Punkt $R_m$ waagrecht nach links zur σ-Achse. ${lineValue(r.y, NMM)}`
        : T`Welche Stelle der Kurve gehört zur Zugfestigkeit? Von dort geht es waagrecht zur σ-Achse. ${lineValue(r.y, NMM)}`,
      detailed: T`$R_m$ ist die höchste Nennspannung der ganzen Kurve. Waagrecht vom Maximum zur σ-Achse liest man $R_m = ${num(s.Rm)}${NMM}$ ab. Die Spannung beim Bruch liegt tiefer, weil die Nennspannung in der Einschnürung schon gefallen ist; die Streckgrenze liegt am Anfang, wo die Probe zu fließen beginnt.`,
      short: T`$R_m = ${num(s.Rm)}${NMM}$: Höhe des Maximums.`,
      established: T`R_m = ${num(s.Rm)}${NMM}`,
      cards: KARTE,
      figure,
    },
    focus,
  )
}

// ---------------------------------------------------------------- Streckgrenzen im großen Anfang

type YieldKind = 'ReH' | 'ReL' | 'Rp'
// namen: Kennwerte mit Namen (und Parallele); parallele: ohne Namen, Parallele eingezeichnet; frei: ohne Namen und ohne Parallele
type YieldMode = 'namen' | 'parallele' | 'frei'

const SYMBOL: Readonly<Record<YieldKind, string>> = { ReH: 'R_{eH}', ReL: 'R_{eL}', Rp: 'R_{p0{,}2}' }

function yieldValue(s: TensileSpec, kind: YieldKind): number {
  if (s.yield.kind === 'stetig') return s.yield.Rp
  return kind === 'ReL' ? s.yield.ReL : s.yield.ReH
}

// Spannung senkrecht über 0,2 % Gesamtdehnung, so abgelesen (auf 5 N/mm²); null, wenn sie nicht deutlich unter R_p0,2 liegt
function totalReading(s: TensileSpec): number | null {
  const p = tensilePoint(s, 'tot02')
  return p ? Math.round(p.sigma / 5) * 5 : null
}

function yieldStep(rng: Rng, s: TensileSpec, kind: YieldKind, figure: string, mode: YieldMode, focus?: string): GuidedStep {
  const r = rasterOf(s, true)
  const value = yieldValue(s, kind)
  const sym = SYMBOL[kind]
  const line = lineValue(r.y, NMM)
  const tot = kind === 'Rp' ? totalReading(s) : null
  let concept: { rule: string; value: number }[]
  let question: string
  let hint: string
  let detailed: string
  let short: string
  if (kind === 'Rp') {
    concept = tot === null ? [] : [{ rule: 'wk-zv-rp-gesamt', value: tot }]
    question =
      mode === 'frei'
        ? T`Lies die 0,2-%-Dehngrenze $${sym}$ ab. Die Parallele zur Hookeschen Geraden ist nicht eingezeichnet.`
        : mode === 'parallele'
          ? T`Lies die 0,2-%-Dehngrenze $${sym}$ ab. Die Parallele zur Hookeschen Geraden ist gestrichelt eingezeichnet.`
          : T`Lies die 0,2-%-Dehngrenze $${sym}$ ab.`
    hint =
      mode === 'frei'
        ? T`Denk dir die Parallele zur Hookeschen Geraden durch $0{,}2\,\%$ auf der ε-Achse. Wo schneidet sie die Kurve? ${line}`
        : T`Wo schneidet die gestrichelte Parallele die Kurve? Von dort geht es waagrecht zur σ-Achse. ${line}`
    const below = tot === null ? '' : T` Senkrecht über $0{,}2\,\%$ läge man tiefer, bei etwa $${num(tot)}${NMM}$: Dort ist ein großer Teil der Dehnung noch elastisch.`
    detailed = T`Die 0,2 % sind eine bleibende Dehnung. Die Parallele zur Hookeschen Geraden durch $0{,}2\,\%$ schneidet die Kurve bei $${sym} = ${num(value)}${NMM}$.${below}`
    short = T`$${sym} = ${num(value)}${NMM}$: Schnitt der Parallele mit der Kurve.`
  } else {
    const other: YieldKind = kind === 'ReH' ? 'ReL' : 'ReH'
    concept = [{ rule: 'wk-zv-reh-rel', value: yieldValue(s, other) }]
    const name = kind === 'ReH' ? 'obere' : 'untere'
    question = mode === 'namen' ? T`Lies die ${name} Streckgrenze $${sym}$ ab.` : T`Lies die ${name} Streckgrenze $${sym}$ in der Kurve ab.`
    hint =
      mode === 'namen'
        ? T`Geh vom Punkt $${sym}$ waagrecht nach links zur σ-Achse. ${line}`
        : kind === 'ReH'
          ? T`Wo endet die Hookesche Gerade? Von dort geht es waagrecht zur σ-Achse. ${line}`
          : T`Bei welcher Spannung fließt die Probe nach dem Ende der Hookeschen Geraden weiter? ${line}`
    const reh = yieldValue(s, 'ReH')
    const rel = yieldValue(s, 'ReL')
    detailed =
      kind === 'ReH'
        ? T`Die Hookesche Gerade endet an einer Spitze: der oberen Streckgrenze $R_{eH} = ${num(reh)}${NMM}$. Danach fällt die Spannung kurz ab, und die Probe fließt bei der unteren Streckgrenze $R_{eL} = ${num(rel)}${NMM}$ weiter.`
        : T`Nach der Spitze $R_{eH} = ${num(reh)}${NMM}$ fällt die Spannung kurz ab; dann fließt die Probe bei fast gleicher Spannung weiter. Diese Höhe ist die untere Streckgrenze $R_{eL} = ${num(rel)}${NMM}$.`
    short = kind === 'ReH' ? T`$R_{eH} = ${num(reh)}${NMM}$: Spitze am Ende der Geraden.` : T`$R_{eL} = ${num(rel)}${NMM}$: Höhe beim Fließen nach der Spitze.`
  }
  return readStep(
    rng,
    {
      id: `streckgrenze-${kind}`,
      title: kind === 'Rp' ? 'Dehngrenze ablesen' : 'Streckgrenze ablesen',
      question,
      value,
      unit: NMM,
      step: r.y,
      max: startScale(s).yMax,
      concept,
      hint,
      detailed,
      short,
      established: T`${sym} = ${num(value)}${NMM}`,
      cards: kind === 'Rp' ? [...KARTE, ...DEHNGRENZE] : KARTE,
      figure,
    },
    focus,
  )
}

// ---------------------------------------------------------------- Gleichmaß- und Bruchdehnung

function strainStep(rng: Rng, s: TensileSpec, kind: 'A' | 'Ag', figure: string, lines: boolean, focus?: string): GuidedStep {
  const r = rasterOf(s, false)
  const value = kind === 'A' ? s.A : s.Ag
  const other = kind === 'A' ? s.Ag : s.A
  // Gesamtdehnung an der Stelle (Ende der Kurve bzw. Maximum): dort läge man, wenn man senkrecht hinunterginge
  const total = tensilePoint(s, kind === 'A' ? 'bruch' : 'Rm')!.eps
  const back = formatLatex(dec(total - value), { significant: 2, scientific: false })
  const sym = kind === 'A' ? 'A' : 'A_g'
  const line = lineValue(r.x, PC)
  return readStep(
    rng,
    {
      id: `dehnung-${kind}`,
      title: kind === 'A' ? 'Bruchdehnung ablesen' : 'Gleichmaßdehnung ablesen',
      question:
        kind === 'A'
          ? lines
            ? T`Lies die Bruchdehnung $A$ ab.`
            : T`Lies die Bruchdehnung $A$ in der Kurve ab.`
          : lines
            ? T`Lies die Gleichmaßdehnung $A_g$ ab.`
            : T`Lies die Gleichmaßdehnung $A_g$ in der Kurve ab.`,
      value,
      unit: PC,
      step: r.x,
      max: mainScale(s).xMax,
      concept: [{ rule: 'wk-zv-ab-ag-a', value: other }],
      avoid: [total],
      hint: lines
        ? T`Die gestrichelten Rückfederungsgeraden enden auf der ε-Achse bei $A_g$ und $A$. ${line}`
        : T`$${sym}$ ist eine bleibende Dehnung. Von welcher Stelle der Kurve aus läuft die Entlastung parallel zur Hookeschen Geraden zur ε-Achse? Im großen Maßstab steht diese Gerade fast senkrecht. ${line}`,
      detailed:
        kind === 'A'
          ? T`Die Bruchdehnung ist bleibend. Vom Bruch läuft die Rückfederungsgerade parallel zur Hookeschen Geraden zur ε-Achse und trifft sie bei $A = ${num(s.A)}${PC}$. Weil sie maßstäblich fast senkrecht steht, liegt $A$ nur etwa $${back}${PC}$ links vom Ende der Kurve. Die Gleichmaßdehnung $A_g = ${num(s.Ag)}${PC}$ gehört zum Maximum.`
          : T`Die Gleichmaßdehnung ist bleibend und gehört zum Maximum $R_m$, wo die gleichmäßige Dehnung endet. Vom Maximum läuft die Rückfederungsgerade fast senkrecht zur ε-Achse und trifft sie bei $A_g = ${num(s.Ag)}${PC}$, etwa $${back}${PC}$ links unter dem Maximum. Die Bruchdehnung $A = ${num(s.A)}${PC}$ gehört zum Ende der Kurve.`,
      short: kind === 'A' ? T`$A = ${num(s.A)}${PC}$: Fuß der Rückfederungsgeraden vom Bruch.` : T`$A_g = ${num(s.Ag)}${PC}$: Fuß der Rückfederungsgeraden vom Maximum.`,
      established: T`${sym} = ${num(value)}${PC}`,
      cards: [...KARTE, ...BLEIBEND],
      figure,
    },
    focus,
  )
}

// ---------------------------------------------------------------- E-Modul aus der Hookeschen Geraden

// Dehnungen ε₀ für den Steigungspunkt: an beschrifteten Strichen (sonst an Rasterlinien) mit σ zwischen 35 % und
// SLOPE_MAX_LEVEL der Streckgrenze, dort ist die Kurve die Hookesche Gerade
export function slopeStrains(s: TensileSpec): number[] {
  const sc = startScale(s)
  const y = yieldStrength(s)
  const fits = (e: number) => 10 * s.E * e >= 0.35 * y && 10 * s.E * e <= SLOPE_MAX_LEVEL * y
  const at = (step: number) => Array.from({ length: Math.floor(sc.xMax / step + 1e-9) }, (_, i) => Math.round((i + 1) * step * 1000) / 1000).filter(fits)
  const labeled = at(sc.xStep)
  return labeled.length > 0 ? labeled : at(rasterOf(s, true).x)
}

function slopeStep(rng: Rng, s: TensileSpec, eps0: number, figure: string, focus?: string): GuidedStep {
  const r = rasterOf(s, true)
  const sigma = 10 * s.E * eps0
  const side = 10 * s.E * r.x
  return readStep(
    rng,
    {
      id: 'gerade',
      title: 'Punkt der Geraden ablesen',
      question: T`Lies auf der Hookeschen Geraden die Spannung bei $\varepsilon = ${num(eps0)}\,\%$ ab.`,
      value: sigma,
      unit: NMM,
      step: r.y,
      max: startScale(s).yMax,
      concept: [],
      offsets: [
        [sigma + r.y, sigma - r.y, sigma + side, sigma - side],
        [sigma + 2 * r.y, sigma - 2 * r.y],
      ],
      hint: T`Geh bei $\varepsilon = ${num(eps0)}\,\%$ senkrecht nach oben bis zur Geraden und von dort waagrecht zur σ-Achse. Eine Rasterlinie steht für $${num(r.y)}${NMM}$ bzw. $${num(r.x)}\,\%$.`,
      detailed: T`Senkrecht über $\varepsilon = ${num(eps0)}\,\%$ trifft man die Hookesche Gerade bei $\sigma = ${num(sigma)}${NMM}$. Auf der Geraden wachsen Spannung und Dehnung im gleichen Verhältnis; ein Punkt genügt deshalb für die Steigung.`,
      short: T`Bei $\varepsilon = ${num(eps0)}\,\%$ ist $\sigma = ${num(sigma)}${NMM}$.`,
      established: T`\sigma = ${num(sigma)}${NMM}\ \text{bei}\ \varepsilon = ${num(eps0)}\,\%`,
      cards: KARTE,
      figure,
    },
    focus,
  )
}

// E aus dem abgelesenen Punkt: E = σ/(ε/100) in N/mm², durch 1000 in GPa
function modulusStep(rng: Rng, s: TensileSpec, eps0: number, sigma0: number, focus?: string): GuidedStep {
  const sigma = dec(sigma0)
  const eps = dec(eps0)
  const strain = ratDiv(eps, rat(100))
  const inNmm = ratDiv(sigma, strain)
  const value = ratDiv(inNmm, rat(1000))
  const latex = (x: Rational) => `${exact(x)}${GPA}`
  const wrong = tolerantWrongs(
    value,
    [
      { rule: 'wk-zv-ab-e-prozent', value: ratDiv(ratDiv(sigma, eps), rat(1000)) },
      { rule: 'wk-zv-e-gpa', value: inNmm },
    ],
    latex,
  )
  return {
    id: 'emodul',
    title: 'E-Modul aus der Steigung',
    question: T`Berechne aus diesem Punkt den E-Modul in $\mathrm{GPa}$.`,
    choices: wkChoices(rng, { key: latex(value), content: `$${latex(value)}$` }, wrong, focus),
    hint: T`Auf der Hookeschen Geraden gilt $\sigma = E \cdot \varepsilon$, also $E = \frac{\sigma}{\varepsilon}$. In welcher Form muss die Dehnung dabei stehen?`,
    explanation: {
      detailed: T`$E = \frac{\sigma}{\varepsilon} = \frac{${exact(sigma)}${NMM}}{${exact(strain)}} = ${exact(inNmm)}${NMM} = ${exact(value)}${GPA}$. Die Dehnung steht als Zahl ohne Einheit im Nenner ($${exact(eps)}\,\% = ${exact(strain)}$), und $1\,\mathrm{GPa} = 1000\,\mathrm{N/mm^2}$. Das passt zur Kennwerttabelle für ${tableName(s.cls)}.`,
      short: T`$E = \frac{\sigma}{\varepsilon} = ${exact(value)}${GPA}$.`,
    },
    established: T`E = ${exact(value)}${GPA}`,
    cards: KARTE,
  }
}

// Gesamtdehnung an der Streckgrenze aus den Werten davor: ohne ausgeprägte Streckgrenze 0,2 % + R_p0,2/E, sonst R_eH/E
function yieldStrainStep(rng: Rng, s: TensileSpec, re: number, e: number, focus?: string): GuidedStep {
  const stetig = s.yield.kind === 'stetig'
  const sym = stetig ? SYMBOL.Rp : SYMBOL.ReH
  // elastischer Anteil in %: R/(E · 1000) · 100
  const el = rat(re, 10 * e)
  const offset = rat(1, 5)
  const value = stetig ? ratAdd(offset, el) : el
  const latex = (x: Rational) => `${shown(x)}${PC}`
  const wrong = tolerantWrongs(
    value,
    stetig
      ? [
          { rule: 'wk-zv-bl-elastisch', value: el },
          { rule: 'wk-zv-bl-gesamt', value: offset },
          { rule: 'wk-zv-dehnung-zahl', value: ratDiv(value, rat(100)) },
          // E in GPa eingesetzt: ein zu großer Wert, damit die richtige Antwort nicht immer die größte ist (unabhängige Prüfung)
          { rule: 'wk-zv-e-gpa', value: ratAdd(offset, ratMul(el, rat(1000))) },
        ]
      : [
          { rule: 'wk-zv-ab-plus02', value: ratAdd(offset, el) },
          { rule: 'wk-zv-dehnung-zahl', value: ratDiv(value, rat(100)) },
          { rule: 'wk-zv-e-gpa', value: ratMul(value, rat(1000)) },
        ],
    latex,
  )
  const hooke = T`\frac{${sym}}{E} = \frac{${num(re)}${NMM}}{${num(e * 1000)}${NMM}} \cdot 100\,\% ${eq(el)} ${shown(el)}${PC}`
  return {
    id: 'dehnung-streckgrenze',
    title: 'Dehnung an der Streckgrenze',
    question: stetig ? T`Bei welcher Gesamtdehnung erreicht die Probe die Dehngrenze $${sym}$?` : T`Bei welcher Gesamtdehnung erreicht die Probe die obere Streckgrenze $${sym}$?`,
    choices: wkChoices(rng, { key: latex(value), content: `$${latex(value)}$` }, wrong, focus),
    hint: stetig
      ? 'Die 0,2 % im Namen sind bleibend. Welcher Anteil kommt unter Last noch dazu, und wie groß ist er nach Hooke?'
      : 'Wie verformt sich die Probe bis zur Spitze am Ende der Geraden: elastisch oder schon bleibend? Welche Dehnung gehört dann nach Hooke zu dieser Spannung?',
    explanation: {
      detailed: stetig
        ? T`Zu $${sym}$ gehören $0{,}2\,\%$ bleibende Dehnung und der elastische Anteil $${hooke}$. Zusammen: $\varepsilon_\text{ges} ${eq(value)} ${shown(value)}${PC}$. Im Bild liegt dort der Schnitt der Parallele mit der Kurve.`
        : T`Bis zur Spitze $${sym}$ verformt sich die Probe nur elastisch. Nach Hooke: $\varepsilon = ${hooke}$. Die 0,2 % bleibende Dehnung gehören zur Dehngrenze von Kurven ohne ausgeprägte Streckgrenze.`,
      short: T`$\varepsilon_\text{ges} ${eq(value)} ${shown(value)}${PC}$.`,
    },
    established: T`\varepsilon_\text{ges} ${eq(value)} ${shown(value)}${PC}`,
    cards: [...KARTE, ...BLEIBEND],
  }
}

// ---------------------------------------------------------------- Aufgabe

const SUBS: Readonly<Partial<Record<Level, readonly string[]>>> = { 1: ['rm', 'streckgrenze', 'dehnung'], 2: ['rm', 'streckgrenze', 'emodul', 'dehnung'], 3: ['kennwerte', 'emodul'] }

const INSTRUCTIONS: Readonly<Record<string, string>> = {
  rm: 'Lies in der σ-ε-Kurve ab',
  streckgrenze: 'Lies im Anfang der σ-ε-Kurve ab',
  dehnung: 'Lies in der σ-ε-Kurve ab',
  emodul: 'Bestimme den E-Modul aus der Kurve',
  'emodul-3': 'Bestimme E-Modul und Dehnung an der Streckgrenze',
  kennwerte: 'Lies die Kennwerte in der σ-ε-Kurve ab',
}

const WHOLE = 'Das Bild zeigt die ganze Kurve mit Raster.'
const START = 'Das Bild zeigt nur den Anfang der Kurve, in ε-Richtung stark gedehnt, mit Raster.'
const BOTH = 'Für die Streckgrenze zeigt ein Bild den Anfang der Kurve gedehnt, für die übrigen Kennwerte ein zweites die ganze Kurve, beide mit Raster.'

type Built = { readonly cls: TensileClass; readonly steps: GuidedStep[]; readonly figures: readonly string[]; readonly result: string; readonly form: string; readonly view: string }

function build(level: Level, sub: string, rng: Rng, focus?: string): Built | null {
  const cls = rng.pick(TENSILE_CLASSES)
  const s = randomSpec(rng, cls)
  const fig = (...extras: string[]) => tensileFigureId(tensileSpecId(s), ...extras)
  const stetig = s.yield.kind === 'stetig'
  const parallel = stetig ? ['parallele'] : []
  // R_eH und R_eL nur, wenn sie mindestens einen Rasterschritt auseinanderliegen: Sonst läge, wer die eine statt der anderen
  // abliest, noch in der Toleranz (Hinweis der unabhängigen Prüfung; ab R_eH über etwa 385 N/mm² ist das Raster 50 N/mm²)
  const asksYield = sub === 'streckgrenze' || sub === 'kennwerte' || (sub === 'emodul' && level === 3)
  if (asksYield && s.yield.kind === 'ausgepraegt' && s.yield.ReH - s.yield.ReL < rasterOf(s, true).y) return null
  if (sub === 'rm') {
    const labeled = level === 1
    const figure = fig('raster', ...(labeled ? ['namen'] : []))
    return { cls, steps: [rmStep(rng, s, figure, labeled, focus)], figures: [figure], result: fig('raster', 'namen', 'werte'), form: 'rm', view: WHOLE }
  }
  if (sub === 'streckgrenze') {
    const kind: YieldKind = stetig ? 'Rp' : rng.pick(['ReH', 'ReL'] as const)
    const mode: YieldMode = level === 1 ? 'namen' : stetig ? 'parallele' : 'frei'
    const figure = fig('anfang', 'raster', ...(mode === 'namen' ? ['namen'] : []), ...parallel)
    return { cls, steps: [yieldStep(rng, s, kind, figure, mode, focus)], figures: [figure], result: fig('anfang', 'raster', 'namen', ...parallel, 'werte'), form: `streckgrenze-${kind}`, view: START }
  }
  if (sub === 'dehnung') {
    const kind = rng.pick(['A', 'Ag'] as const)
    const lines = level === 1
    const figure = fig('raster', ...(lines ? ['rueck'] : []))
    return { cls, steps: [strainStep(rng, s, kind, figure, lines, focus)], figures: [figure], result: fig('raster', 'rueck', 'namen', 'werte'), form: `dehnung-${kind}`, view: WHOLE }
  }
  if (sub === 'emodul') {
    const strains = slopeStrains(s)
    if (strains.length === 0) return null
    const eps0 = rng.pick(strains)
    const sigma0 = 10 * s.E * eps0
    const start = fig('anfang', 'raster')
    const steps = [slopeStep(rng, s, eps0, start, focus), modulusStep(rng, s, eps0, sigma0, focus)]
    if (level === 3) {
      const kind: YieldKind = stetig ? 'Rp' : 'ReH'
      steps.push(yieldStep(rng, s, kind, start, 'frei', focus), yieldStrainStep(rng, s, yieldValue(s, kind), s.E, focus))
    }
    return { cls, steps, figures: [start], result: fig('anfang', 'raster', 'namen', ...parallel, `e-${eps0}`, 'werte'), form: level === 3 ? 'emodul-dehnung' : 'emodul', view: START }
  }
  // Klausurniveau: Streckgrenze im Anfang ohne Hilfen, dann R_m und A in der ganzen Kurve
  const start = fig('anfang', 'raster')
  const whole = fig('raster')
  const steps = [yieldStep(rng, s, stetig ? 'Rp' : 'ReH', start, 'frei', focus), rmStep(rng, s, whole, false, focus), strainStep(rng, s, 'A', whole, false, focus)]
  return { cls, steps, figures: [start, whole], result: fig('raster', 'rueck', 'namen', 'werte'), form: 'kennwerte', view: BOTH }
}

function readingTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): WkCalc | null {
  const subs = SUBS[level] ?? []
  if (subs.length === 0) return null
  for (let attempt = 0; attempt < (focus ? 80 : 12); attempt++) {
    const kind = sub && subs.includes(sub) ? sub : rng.pick(subs)
    const built = build(level, kind, rng, focus)
    if (!built) continue
    // jedes Bild muss gehen (Nummern und Namen im Bild), jeder Schritt braucht mindestens zwei falsche Antworten
    if ([...built.figures, built.result].some((id) => !wkFigureById(id)) || built.steps.some((x) => x.choices.length < 3)) continue
    if (focus && !built.steps.some((x) => x.choices.some((c) => c.errorRuleId === focus)) && attempt < 79) continue
    const material = built.cls
    return {
      task: {
        ref,
        instruction: INSTRUCTIONS[kind === 'emodul' && level === 3 ? 'emodul-3' : kind],
        note: `Zugversuch an einer Probe ${fromMaterial(material)}, Kennwerte erfunden, aber typisch. Die Kurve zeigt die Nennspannung über der Gesamtdehnung. ${built.view}`,
        steps: built.steps,
        cards: [...new Set(built.steps.flatMap((x) => x.cards ?? []))],
        resultText: built.steps.map((x) => x.explanation.short).join(' '),
        resultFigure: built.result,
      },
      form: `zv-ablesen:${level}:${material}:${built.form}`,
      substance: material,
    }
  }
  return null
}

export const ZUG_ABLESEN_RULES: readonly string[] = [
  'wk-zv-ab-verzaehlt',
  'wk-zv-rm-bruch',
  'wk-zv-rm-streckgrenze',
  'wk-zv-reh-rel',
  'wk-zv-rp-gesamt',
  'wk-zv-ab-ag-a',
  'wk-zv-ab-e-prozent',
  'wk-zv-e-gpa',
  'wk-zv-bl-elastisch',
  'wk-zv-bl-gesamt',
  'wk-zv-dehnung-zahl',
  'wk-zv-ab-plus02',
]

export const ZUG_ABLESEN_GENERATORS: readonly WkGenerator[] = [
  {
    kind: 'zv-ablesen',
    part: 'kennwerte',
    weights: { 1: 1, 2: 1, 3: 1 },
    errors: ZUG_ABLESEN_RULES,
    generate: (level, rng, ref, focus) => readingTask(level, rng, ref, focus),
    example: (level, rng, sub) => readingTask(level, rng, { level, seed: 1 }, undefined, sub),
  },
]
