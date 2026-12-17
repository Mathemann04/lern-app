import { tolerantWrongs } from '../../chem/generators/shared.ts'
import type { GuidedStep } from '../../guided/types.ts'
import { formatLatex, readNumber, roundSignificant } from '../../quantity/numberDe.ts'
import { type Rational, rat, ratAdd, ratCmp, ratDiv, ratMul, ratSub, ratToNumber } from '../../rational.ts'
import type { Rng } from '../../random/rng.ts'
import type { Level, TaskRef } from '../../tasks/taskNumber.ts'
import { TENSILE_CLASSES, TENSILE_CLASS_NAMES, type TensileClass, type TensileSpec, randomSpec, stressAtPlastic, yieldStrength } from '../tensile.ts'
import { type WkCalc, type WkGenerator, wkChoices } from './shared.ts'
import { areaStep } from './zugHooke.ts'

// Rechnungen „Kennwerte aus Messwerten“ und „bleibende Dehnung“ im Thema „Zugversuch“ (M5 Schritt 4a-2a, docs/WERKSTOFFKUNDE.md
// Kapitel 2 Teil 1, Rechenschemata 7 und 13). Unterthema „Kennwerte aus Kurve und Messwerten“.
// - Schema 7: Eine Rundprobe (d₀, Messlänge L₀ = 5 d₀) wird gezogen; gemessen sind die Kräfte an der Streckgrenze (F_eH und F_eL
//   bzw. F_p0,2), die Höchstkraft F_m, die Kraft beim Bruch und nach dem Bruch L_u und d_u. Daraus S₀, R_eH bzw. R_p0,2, R_m, A, Z
//   und das Streckgrenzenverhältnis. Fallen: Gesamt- statt bleibender Dehnung, R_m durch S_u, 0,2 statt 0,002, R_eL statt R_eH im
//   Verhältnis, Z nicht in %.
// - Schema 13: bleibende Dehnung aus der Gesamtdehnung, ε_bl = ε_ges − σ/E (vorwärts), und rückwärts beim Umformen: Wie weit muss
//   man ziehen, damit nach dem Entlasten ε_bl bleibt? Fallen: E in GPa, Prozent und Zahl, Rückfederung vergessen oder falsch herum.
// Vertiefung: festigkeit (S₀, dann R_eH bzw. R_p0,2 oder R_m), bruch (A und Z), bleibend (vorwärts). Klausurniveau: messreihe (alle
// Kennwerte), dehngrenze (Verlängerung für die Parallele, dann R_p0,2, R_m und Verhältnis), rueckfederung (vorwärts mit der
// bleibenden Verlängerung in mm), umformen (rückwärts mit der Verlängerung unter Last in mm).
// Die Kennwerte sind erfunden, aber typisch (tensile.ts, randomSpec); jede Aufgabe nennt alle Werte, mit denen sie rechnet, und
// rechnet mit den gezeigten (gerundeten) Messwerten.

const T = String.raw
const MESSWERTE = ['wk-zv-messwerte']
const BLEIBEND = ['wk-zv-bleibend']
const PI = rat(314159265358979n, 100000000000000n)
const ZERO = rat(0)
const HUNDRED = rat(100)
const THOUSAND = rat(1000)

const num = (r: Rational) => formatLatex(r)
const u = (unit: string) => T`\,\mathrm{${unit}}`
const shown = (r: Rational) => roundSignificant(r).value
const eq = (r: Rational) => (ratCmp(shown(r), r) === 0 ? '=' : T`\approx`)
const fromNumber = (x: number) => readNumber(x.toPrecision(12))!
const dec = (x: number) => readNumber(String(x))!
// Messwerte: Kräfte auf drei gültige Ziffern, Längen auf Zehntelmillimeter, Dehnungen auf Hundertstelprozent
const three = (x: number) => roundSignificant(fromNumber(x)).value
const tenth = (x: number) => dec(Math.round(x * 10) / 10)
const hundredth = (x: number) => dec(Math.round(x * 100) / 100)
const circle = (d: Rational) => ratDiv(ratMul(PI, ratMul(d, d)), rat(4))
const percent = (r: Rational) => ratMul(r, HUNDRED)

// Werkstoff im Text: „aus unlegiertem Baustahl“, „aus einer Aluminiumlegierung“
export const fromMaterial = (cls: TensileClass) => (cls === 'baustahl' ? 'aus unlegiertem Baustahl' : cls === 'verguetung' ? 'aus einem Vergütungsstahl' : `aus einer ${TENSILE_CLASS_NAMES[cls].name}`)
const sharp = (cls: TensileClass) => cls === 'baustahl'
export const yieldSymbol = (cls: TensileClass) => (sharp(cls) ? 'R_{eH}' : 'R_{p0{,}2}')
const yieldForce = (cls: TensileClass) => (sharp(cls) ? 'F_{eH}' : 'F_{p0{,}2}')
const kn = (r: Rational) => `${num(r)}${u('kN')}`
const mm = (r: Rational) => `${num(r)}${u('mm')}`
const nmm = (r: Rational) => `${num(r)}${u('N/mm^2')}`
const pc = (r: Rational) => `${num(r)}${u('\\%')}`
// gegebene Werte genau so, wie die Aufgabe mit ihnen rechnet (nicht auf drei Ziffern gerundet, z. B. L_u = 101,6 mm)
const exact = (r: Rational) => formatLatex(r, { significant: 8 })
const mmG = (r: Rational) => `${exact(r)}${u('mm')}`
const nmmG = (r: Rational) => `${exact(r)}${u('N/mm^2')}`
const pcG = (r: Rational) => `${exact(r)}${u('\\%')}`

type NumberSpec = {
  readonly id: string
  readonly title: string
  readonly question: string
  readonly value: Rational
  // Einheit als LaTeX in \mathrm (leer: Zahl ohne Einheit)
  readonly unit: string
  readonly wrong: readonly { readonly rule: string; readonly value: Rational }[]
  readonly hint: string
  readonly detailed: string
  readonly short: string
  readonly established: string
  readonly cards: readonly string[]
}

// Schritt mit einer Zahl als Antwort; falsche Werte nur positiv und mindestens 6 % daneben (tolerantWrongs)
function numberStep(rng: Rng, spec: NumberSpec, focus?: string): GuidedStep {
  const latex = (r: Rational) => (spec.unit ? `${num(r)}${u(spec.unit)}` : num(r))
  const wrong = tolerantWrongs(
    spec.value,
    spec.wrong.filter((w) => ratCmp(w.value, ZERO) > 0),
    latex,
  )
  return {
    id: spec.id,
    title: spec.title,
    question: spec.question,
    choices: wkChoices(rng, { key: latex(spec.value), content: `$${latex(spec.value)}$` }, wrong, focus),
    hint: spec.hint,
    explanation: { detailed: spec.detailed, short: spec.short },
    established: spec.established,
    cards: spec.cards,
  }
}

// ---------------------------------------------------------------- Messreihe (Schema 7)

// Brucheinschnürung in % je Gruppe (typisch: Baustahl sehr zäh, Titan- und Aluminiumlegierungen weniger)
const Z_RANGE: Readonly<Record<TensileClass, readonly [number, number]>> = { baustahl: [55, 70], verguetung: [45, 60], aluminium: [25, 45], titan: [25, 40] }
const DIAMETERS = [6, 8, 10, 12, 14, 16, 20]

export type Sample = {
  readonly spec: TensileSpec
  readonly cls: TensileClass
  readonly d0: Rational
  readonly l0: Rational
  // Querschnitt genau aus d₀
  readonly s0: Rational
  // Kraft an der Streckgrenze (F_eH bzw. F_p0,2), an der unteren Streckgrenze (nur Baustahl), Höchstkraft, Kraft beim Bruch in kN
  readonly fYield: Rational
  readonly fLow: Rational | null
  readonly fMax: Rational
  readonly fBreak: Rational
  // nach dem Bruch: Messlänge und kleinster Durchmesser in mm
  readonly lu: Rational
  readonly du: Rational
}

// Messwerte einer Rundprobe mit L₀ = 5 d₀ aus erfundenen, typischen Kennwerten
export function sample(rng: Rng, cls: TensileClass): Sample {
  const spec = randomSpec(rng, cls)
  const d = rng.pick(DIAMETERS)
  const area = (Math.PI * d * d) / 4
  const force = (sigma: number) => three((sigma * area) / 1000)
  const z = rng.int(Z_RANGE[cls][0], Z_RANGE[cls][1]) / 100
  return {
    spec,
    cls,
    d0: rat(d),
    l0: rat(5 * d),
    s0: circle(rat(d)),
    fYield: force(yieldStrength(spec)),
    fLow: spec.yield.kind === 'ausgepraegt' ? force(spec.yield.ReL) : null,
    fMax: force(spec.Rm),
    fBreak: force(spec.fracture),
    lu: tenth(5 * d * (1 + spec.A / 100)),
    du: tenth(d * Math.sqrt(1 - z)),
  }
}

// gemessene Kräfte als Text
export function forcesText(s: Sample): string {
  const rest = T`Höchstkraft $F_m = ${kn(s.fMax)}$, Kraft beim Bruch $F_\text{Bruch} = ${kn(s.fBreak)}$`
  return s.fLow
    ? T`Kraft an der oberen Streckgrenze $F_{eH} = ${kn(s.fYield)}$, an der unteren $F_{eL} = ${kn(s.fLow)}$, ${rest}`
    : T`Kraft an der 0,2-%-Dehngrenze $F_{p0{,}2} = ${kn(s.fYield)}$ (aus dem Kraft-Verlängerungs-Diagramm mit der Parallelen), ${rest}`
}

// Spannung aus einer Kraft in kN und S₀: σ in N/mm²
const stressOf = (fKn: Rational, area: Rational) => ratDiv(ratMul(fKn, THOUSAND), area)

export function yieldStep(rng: Rng, s: Sample, focus?: string): { step: GuidedStep; value: Rational } {
  const value = stressOf(s.fYield, s.s0)
  const Y = yieldSymbol(s.cls)
  const F = yieldForce(s.cls)
  const fN = ratMul(s.fYield, THOUSAND)
  const step = numberStep(
    rng,
    {
      id: 'streckgrenze',
      title: sharp(s.cls) ? 'Obere Streckgrenze' : 'Dehngrenze',
      question: sharp(s.cls) ? T`Wie groß ist die obere Streckgrenze $R_{eH}$ in $\mathrm{N/mm^2}$?` : T`Wie groß ist die 0,2-%-Dehngrenze $R_{p0,2}$ in $\mathrm{N/mm^2}$?`,
      value,
      unit: 'N/mm^2',
      wrong: [
        ...(s.fLow ? [{ rule: 'wk-zv-mw-untere', value: stressOf(s.fLow, s.s0) }] : []),
        { rule: 'wk-zv-mw-hoechstkraft', value: stressOf(s.fMax, s.s0) },
        { rule: 'wk-zv-kn', value: ratDiv(s.fYield, s.s0) },
        { rule: 'wk-zv-kehrwert', value: ratDiv(s.s0, fN) },
      ],
      hint: sharp(s.cls)
        ? 'Welche der gemessenen Kräfte gehört zur Spitze am Ende der Hookeschen Geraden? Teile sie in Newton durch den Querschnitt vor dem Versuch.'
        : 'Welche der gemessenen Kräfte gehört zum Schnitt der Parallelen mit der Kurve? Teile sie in Newton durch den Querschnitt vor dem Versuch.',
      detailed: T`$${Y} = \frac{${F}}{S_0} = \frac{${num(fN)}${u('N')}}{${num(s.s0)}${u('mm^2')}} ${eq(value)} ${nmm(value)}$ (mit $${kn(s.fYield)} = ${num(fN)}${u('N')}$).`,
      short: T`$${Y} = \frac{${F}}{S_0} ${eq(value)} ${nmm(value)}$`,
      established: T`${Y} = \frac{${F}}{S_0} ${eq(value)} ${nmm(value)}`,
      cards: MESSWERTE,
    },
    focus,
  )
  return { step, value }
}

export function tensileStep(rng: Rng, s: Sample, withDu: boolean, focus?: string): { step: GuidedStep; value: Rational } {
  const value = stressOf(s.fMax, s.s0)
  const fN = ratMul(s.fMax, THOUSAND)
  const step = numberStep(
    rng,
    {
      id: 'zugfestigkeit',
      title: 'Zugfestigkeit',
      question: T`Wie groß ist die Zugfestigkeit $R_m$ in $\mathrm{N/mm^2}$?`,
      value,
      unit: 'N/mm^2',
      wrong: [
        { rule: 'wk-zv-mw-bruchkraft', value: stressOf(s.fBreak, s.s0) },
        ...(withDu ? [{ rule: 'wk-zv-mw-su', value: stressOf(s.fMax, circle(s.du)) }] : []),
        { rule: 'wk-zv-mw-streckkraft', value: stressOf(s.fYield, s.s0) },
        { rule: 'wk-zv-kn', value: ratDiv(s.fMax, s.s0) },
      ],
      hint: 'Die Zugfestigkeit gehört zur größten Kraft des ganzen Versuchs. Auf welchen Querschnitt beziehen sich alle Spannungen der Kurve?',
      detailed: T`$R_m = \frac{F_m}{S_0} = \frac{${num(fN)}${u('N')}}{${num(s.s0)}${u('mm^2')}} ${eq(value)} ${nmm(value)}$. Wie alle Spannungen der Kurve ist $R_m$ eine Nennspannung, bezogen auf den Querschnitt $S_0$ vor dem Versuch.`,
      short: T`$R_m = \frac{F_m}{S_0} ${eq(value)} ${nmm(value)}$`,
      established: T`R_m = \frac{F_m}{S_0} ${eq(value)} ${nmm(value)}`,
      cards: MESSWERTE,
    },
    focus,
  )
  return { step, value }
}

// Streckgrenzenverhältnis R_eH/R_m bzw. R_p0,2/R_m; S₀ kürzt sich, das Verhältnis ist das der Kräfte
export function ratioStep(rng: Rng, s: Sample, withDu: boolean, focus?: string): { step: GuidedStep; value: Rational } {
  const value = ratDiv(s.fYield, s.fMax)
  const Y = yieldSymbol(s.cls)
  const re = stressOf(s.fYield, s.s0)
  const rm = stressOf(s.fMax, s.s0)
  const step = numberStep(
    rng,
    {
      id: 'verhaeltnis',
      title: 'Streckgrenzenverhältnis',
      question: T`Wie groß ist das Streckgrenzenverhältnis?`,
      value,
      unit: '',
      wrong: [
        ...(s.fLow ? [{ rule: 'wk-zv-mw-verh-untere', value: ratDiv(s.fLow, s.fMax) }] : []),
        { rule: 'wk-zv-mw-verh-kehrwert', value: ratDiv(s.fMax, s.fYield) },
        { rule: 'wk-zv-mw-bruchkraft', value: ratDiv(s.fYield, s.fBreak) },
        ...(withDu ? [{ rule: 'wk-zv-mw-su', value: ratMul(ratDiv(s.fYield, s.fMax), ratDiv(circle(s.du), s.s0)) }] : []),
      ],
      hint: sharp(s.cls)
        ? 'Das Streckgrenzenverhältnis vergleicht den Beginn der bleibenden Verformung mit der Zugfestigkeit. Welche der beiden Streckgrenzen nimmt man?'
        : 'Das Streckgrenzenverhältnis vergleicht den Beginn der bleibenden Verformung mit der Zugfestigkeit. Was steht oben, was unten?',
      detailed: T`$\frac{${Y}}{R_m} ${eq(re)} \frac{${nmm(re)}}{${nmm(rm)}} ${eq(value)} ${num(value)}$. Der Querschnitt kürzt sich heraus: Es ist auch das Verhältnis der Kräfte. Je kleiner es ist, desto mehr Spielraum bleibt zwischen Streckgrenze und Zugfestigkeit, und desto besser lässt sich der Werkstoff umformen.`,
      short: T`$\frac{${Y}}{R_m} ${eq(value)} ${num(value)}$`,
      established: T`\frac{${Y}}{R_m} ${eq(value)} ${num(value)}`,
      cards: MESSWERTE,
    },
    focus,
  )
  return { step, value }
}

export function elongationStep(rng: Rng, s: Sample, focus?: string): { step: GuidedStep; value: Rational } {
  const dl = ratSub(s.lu, s.l0)
  const value = percent(ratDiv(dl, s.l0))
  const step = numberStep(
    rng,
    {
      id: 'bruchdehnung',
      title: 'Bruchdehnung',
      question: T`Wie groß ist die Bruchdehnung $A$ in Prozent?`,
      value,
      unit: '\\%',
      wrong: [
        { rule: 'wk-zv-neue-laenge', value: percent(ratDiv(s.lu, s.l0)) },
        { rule: 'wk-zv-mw-a-lu', value: percent(ratDiv(dl, s.lu)) },
        { rule: 'wk-zv-dehnung-zahl', value: ratDiv(dl, s.l0) },
        { rule: 'wk-zv-dehnung-kehrwert', value: percent(ratDiv(s.l0, dl)) },
      ],
      hint: T`Nach dem Bruch ist die Probe entlastet: $L_u - L_0$ ist die bleibende Verlängerung. Worauf bezieht man sie, und wie kommt man auf Prozent?`,
      detailed: T`$A = \frac{L_u - L_0}{L_0} \cdot 100\,\% = \frac{${mmG(s.lu)} - ${mmG(s.l0)}}{${mmG(s.l0)}} \cdot 100\,\% ${eq(value)} ${pc(value)}$. Die aneinandergelegten Bruchstücke sind entlastet; der elastische Anteil ist schon zurückgefedert, $A$ ist eine bleibende Dehnung.`,
      short: T`$A = \frac{L_u - L_0}{L_0} \cdot 100\,\% ${eq(value)} ${pc(value)}$`,
      established: T`A = \frac{L_u - L_0}{L_0} \cdot 100\,\% ${eq(value)} ${pc(value)}`,
      cards: MESSWERTE,
    },
    focus,
  )
  return { step, value }
}

// Brucheinschnürung; areaKnown: S₀ steht schon aus einem Schritt davor fest
export function reductionStep(rng: Rng, s: Sample, areaKnown: boolean, focus?: string): { step: GuidedStep; value: Rational } {
  const su = circle(s.du)
  const loss = ratSub(s.s0, su)
  const value = percent(ratDiv(loss, s.s0))
  const areas = areaKnown
    ? T`Querschnitt an der Bruchstelle $S_u = \frac{\pi d_u^2}{4} ${eq(su)} ${num(su)}${u('mm^2')}$.`
    : T`Querschnitte $S_0 = \frac{\pi d_0^2}{4} ${eq(s.s0)} ${num(s.s0)}${u('mm^2')}$ und $S_u = \frac{\pi d_u^2}{4} ${eq(su)} ${num(su)}${u('mm^2')}$.`
  const step = numberStep(
    rng,
    {
      id: 'einschnuerung',
      title: 'Brucheinschnürung',
      question: T`Wie groß ist die Brucheinschnürung $Z$ in Prozent?`,
      value,
      unit: '\\%',
      wrong: [
        { rule: 'wk-zv-mw-z-durchmesser', value: percent(ratDiv(ratSub(s.d0, s.du), s.d0)) },
        { rule: 'wk-zv-mw-z-zahl', value: ratDiv(loss, s.s0) },
        { rule: 'wk-zv-mw-z-su', value: percent(ratDiv(loss, su)) },
        { rule: 'wk-zv-mw-z-rest', value: percent(ratDiv(su, s.s0)) },
      ],
      hint: 'Die Einschnürung ist eine Abnahme der Fläche an der Bruchstelle. Rechne beide Querschnitte aus und beziehe die Abnahme auf den Querschnitt vor dem Versuch.',
      detailed: T`${areas} Dann $Z = \frac{S_0 - S_u}{S_0} \cdot 100\,\% ${eq(value)} ${pc(value)}$. Ein großes $Z$ heißt: Die Probe hat sich vor dem Bruch stark eingeschnürt, der Werkstoff ist zäh.`,
      short: T`$Z = \frac{S_0 - S_u}{S_0} \cdot 100\,\% ${eq(value)} ${pc(value)}$`,
      established: T`Z = \frac{S_0 - S_u}{S_0} \cdot 100\,\% ${eq(value)} ${pc(value)}`,
      cards: MESSWERTE,
    },
    focus,
  )
  return { step, value }
}

// Verlängerung, bei der die Parallele für R_p0,2 im Kraft-Verlängerungs-Diagramm beginnt: 0,2 % von L₀
function parallelStep(rng: Rng, s: Sample, focus?: string): { step: GuidedStep; value: Rational } {
  const share = dec(0.002)
  const value = ratMul(share, s.l0)
  const step = numberStep(
    rng,
    {
      id: 'parallele',
      title: 'Beginn der Parallelen',
      question: T`Bei welcher Verlängerung $\Delta L$ beginnt im Kraft-Verlängerungs-Diagramm die Parallele für $R_{p0,2}$? Gib $\Delta L$ in $\mathrm{mm}$ an.`,
      value,
      unit: 'mm',
      wrong: [
        { rule: 'wk-zv-dehnung-prozent', value: ratMul(dec(0.2), s.l0) },
        { rule: 'wk-zv-neue-laenge', value: ratAdd(s.l0, value) },
        { rule: 'wk-zv-dehnung-kehrwert', value: ratDiv(s.l0, share) },
      ],
      hint: 'Die Parallele beginnt bei 0,2 % bleibender Dehnung. Rechne diese Dehnung mit der Messlänge in eine Verlängerung um und setze sie dabei als Zahl ohne Prozent ein.',
      detailed: T`$\Delta L = 0{,}2\,\% \cdot L_0 = 0{,}002 \cdot ${mmG(s.l0)} = ${mm(value)}$. Von dort zieht man die Parallele zur Hookeschen Geraden; wo sie die Kurve schneidet, liest man die Kraft $F_{p0,2}$ ab.`,
      short: T`$\Delta L = 0{,}002 \cdot L_0 = ${mm(value)}$`,
      established: T`\Delta L = 0{,}002 \cdot L_0 = ${mm(value)}`,
      cards: MESSWERTE,
    },
    focus,
  )
  return { step, value }
}

type Built = { steps: GuidedStep[]; note: string; form: string; result: string }

function strengthTask(rng: Rng, focus?: string): Built {
  const cls = rng.pick(TENSILE_CLASSES)
  const s = sample(rng, cls)
  const target = rng.pick(['streckgrenze', 'zugfestigkeit'] as const)
  const area = areaStep(rng, s.d0, focus)
  const value = target === 'streckgrenze' ? yieldStep(rng, s, focus) : tensileStep(rng, s, true, focus)
  const after = target === 'zugfestigkeit' ? T` Nach dem Bruch hat die Probe an der Bruchstelle noch den Durchmesser $d_u = ${mmG(s.du)}$.` : ''
  const symbol = target === 'streckgrenze' ? yieldSymbol(cls) : 'R_m'
  return {
    steps: [area.step, value.step],
    note: T`Zugversuch an einer Rundprobe ${fromMaterial(cls)} mit dem Durchmesser $d_0 = ${mmG(s.d0)}$. Gemessen: ${forcesText(s)}.${after}`,
    form: `festigkeit:${cls}:${target}`,
    result: T`$${symbol} ${eq(value.value)} ${nmm(value.value)}$`,
  }
}

function fractureTask(rng: Rng, focus?: string): Built {
  const cls = rng.pick(TENSILE_CLASSES)
  const s = sample(rng, cls)
  const a = elongationStep(rng, s, focus)
  const z = reductionStep(rng, s, false, focus)
  return {
    steps: [a.step, z.step],
    note: T`Eine Rundprobe ${fromMaterial(cls)} mit $d_0 = ${mmG(s.d0)}$ und der Messlänge $L_0 = ${mmG(s.l0)}$ ist im Zugversuch gebrochen. Die Bruchstücke werden aneinandergelegt: Messlänge $L_u = ${mmG(s.lu)}$, kleinster Durchmesser an der Bruchstelle $d_u = ${mmG(s.du)}$.`,
    form: `bruch:${cls}`,
    result: T`$A ${eq(a.value)} ${pc(a.value)}$, $Z ${eq(z.value)} ${pc(z.value)}$`,
  }
}

function seriesTask(rng: Rng, focus?: string): Built {
  const cls = rng.pick(TENSILE_CLASSES)
  const s = sample(rng, cls)
  const extras = rng.pick(['a', 'z', 'a-z'] as const)
  const area = areaStep(rng, s.d0, focus)
  const re = yieldStep(rng, s, focus)
  const rm = tensileStep(rng, s, true, focus)
  const ratio = ratioStep(rng, s, true, focus)
  const steps = [area.step, re.step, rm.step, ratio.step]
  const results = [T`$${yieldSymbol(cls)} ${eq(re.value)} ${nmm(re.value)}$`, T`$R_m ${eq(rm.value)} ${nmm(rm.value)}$`, T`Verhältnis $${eq(ratio.value)} ${num(ratio.value)}$`]
  if (extras !== 'z') {
    const a = elongationStep(rng, s, focus)
    steps.push(a.step)
    results.push(T`$A ${eq(a.value)} ${pc(a.value)}$`)
  }
  if (extras !== 'a') {
    const z = reductionStep(rng, s, true, focus)
    steps.push(z.step)
    results.push(T`$Z ${eq(z.value)} ${pc(z.value)}$`)
  }
  return {
    steps,
    note: T`Zugversuch an einer Rundprobe ${fromMaterial(cls)}: $d_0 = ${mmG(s.d0)}$, Messlänge $L_0 = ${mmG(s.l0)}$. Gemessen: ${forcesText(s)}. Nach dem Bruch: Messlänge $L_u = ${mmG(s.lu)}$, kleinster Durchmesser $d_u = ${mmG(s.du)}$.`,
    form: `messreihe:${cls}:${extras}`,
    result: results.join(', '),
  }
}

const SMOOTH: readonly TensileClass[] = ['verguetung', 'aluminium', 'titan']

function proofTask(rng: Rng, focus?: string): Built {
  const cls = rng.pick(SMOOTH)
  const s = sample(rng, cls)
  const parallel = parallelStep(rng, s, focus)
  const area = areaStep(rng, s.d0, focus)
  const rp = yieldStep(rng, s, focus)
  const rm = tensileStep(rng, s, true, focus)
  const ratio = ratioStep(rng, s, true, focus)
  return {
    steps: [parallel.step, area.step, rp.step, rm.step, ratio.step],
    note: T`Zugversuch an einer Rundprobe ${fromMaterial(cls)} ohne ausgeprägte Streckgrenze: $d_0 = ${mmG(s.d0)}$, Messlänge $L_0 = ${mmG(s.l0)}$. Aufgezeichnet wird das Kraft-Verlängerungs-Diagramm. Die Parallele für die Dehngrenze schneidet die Kurve bei $F_{p0{,}2} = ${kn(s.fYield)}$; die Höchstkraft ist $F_m = ${kn(s.fMax)}$, die Kraft beim Bruch $F_\text{Bruch} = ${kn(s.fBreak)}$. Nach dem Bruch hat die Probe an der Bruchstelle noch den Durchmesser $d_u = ${mmG(s.du)}$.`,
    form: `dehngrenze:${cls}`,
    result: T`$R_{p0,2} ${eq(rp.value)} ${nmm(rp.value)}$, $R_m ${eq(rm.value)} ${nmm(rm.value)}$, Verhältnis $${eq(ratio.value)} ${num(ratio.value)}$`,
  }
}

// ---------------------------------------------------------------- Bleibende Dehnung (Schema 13)

export type Spring = { readonly cls: TensileClass; readonly E: number; readonly sigma: Rational; readonly plastic: number }

// Punkt jenseits der Streckgrenze: bleibende Dehnung in % (0,2 bis etwa 1 %, beim Baustahl im Lüdersbereich bei R_eL) und die
// Spannung der Kurve dort, auf ganze N/mm² gerundet. So ist der elastische Anteil σ/E nicht klein gegen die bleibende Dehnung.
export function springSample(rng: Rng, cls: TensileClass): Spring {
  const spec = randomSpec(rng, cls)
  if (spec.yield.kind === 'ausgepraegt') {
    const top = Math.min(1, spec.yield.luders)
    const plastic = rng.int(2, Math.round(top * 10)) / 10
    return { cls, E: spec.E, sigma: rat(spec.yield.ReL), plastic }
  }
  const top = Math.min(1.2, Math.floor(spec.Ag * 5) / 10)
  const plastic = rng.int(2, Math.round(top * 10)) / 10
  return { cls, E: spec.E, sigma: rat(Math.round(stressAtPlastic(spec, plastic))), plastic }
}

// elastischer Anteil σ/E in % (E in GPa)
const elasticOf = (sp: Spring) => percent(ratDiv(sp.sigma, rat(sp.E * 1000)))

function elasticStep(rng: Rng, sp: Spring, focus?: string): { step: GuidedStep; value: Rational } {
  const eN = rat(sp.E * 1000)
  const value = elasticOf(sp)
  const step = numberStep(
    rng,
    {
      id: 'elastisch',
      title: 'Elastischer Anteil',
      question: T`Welcher Teil der Dehnung federt beim Entlasten zurück? Gib $\varepsilon_\text{el}$ in Prozent an.`,
      value,
      unit: '\\%',
      wrong: [
        { rule: 'wk-zv-e-gpa', value: ratMul(value, THOUSAND) },
        { rule: 'wk-zv-dehnung-zahl', value: ratDiv(value, HUNDRED) },
        { rule: 'wk-zv-hooke-kehrwert', value: percent(ratDiv(eN, sp.sigma)) },
      ],
      hint: T`Beim Entlasten läuft die Probe parallel zur Hookeschen Geraden zurück. Zurück geht also der Teil, der nach $\sigma = E \cdot \varepsilon$ zur Spannung gehört. Rechne $E$ vorher in $\mathrm{N/mm^2}$ um.`,
      detailed: T`$\varepsilon_\text{el} = \frac{\sigma}{E} = \frac{${nmmG(sp.sigma)}}{${nmm(eN)}} ${eq(ratDiv(sp.sigma, eN))} ${num(ratDiv(sp.sigma, eN))} ${eq(value)} ${pc(value)}$ (mit $E = ${sp.E}${u('GPa')} = ${nmm(eN)}$). Dieser Teil federt beim Entlasten zurück, parallel zur Hookeschen Geraden.`,
      short: T`$\varepsilon_\text{el} = \frac{\sigma}{E} ${eq(value)} ${pc(value)}$`,
      established: T`\varepsilon_\text{el} = \frac{\sigma}{E} ${eq(value)} ${pc(value)}`,
      cards: BLEIBEND,
    },
    focus,
  )
  return { step, value }
}

// vorwärts: bleibende aus gesamter Dehnung
function permanentStep(rng: Rng, total: Rational, elastic: Rational, focus?: string): { step: GuidedStep; value: Rational } {
  const value = ratSub(total, elastic)
  const step = numberStep(
    rng,
    {
      id: 'bleibend',
      title: 'Bleibende Dehnung',
      question: T`Welche Dehnung bleibt nach dem Entlasten? Gib $\varepsilon_\text{bl}$ in Prozent an.`,
      value,
      unit: '\\%',
      wrong: [
        { rule: 'wk-zv-bl-gesamt', value: total },
        { rule: 'wk-zv-bl-vorzeichen', value: ratAdd(total, elastic) },
        { rule: 'wk-zv-bl-elastisch', value: elastic },
      ],
      hint: 'Unter Last setzt sich die Dehnung aus einem bleibenden und einem elastischen Anteil zusammen. Welcher davon ist nach dem Entlasten noch da?',
      detailed: T`$\varepsilon_\text{bl} = \varepsilon_\text{ges} - \varepsilon_\text{el} = ${pcG(total)} - ${pc(elastic)} ${eq(value)} ${pc(value)}$. Im Diagramm ist das die Rückfederungsgerade: parallel zur Hookeschen Geraden zurück bis zur ε-Achse.`,
      short: T`$\varepsilon_\text{bl} = \varepsilon_\text{ges} - \frac{\sigma}{E} ${eq(value)} ${pc(value)}$`,
      established: T`\varepsilon_\text{bl} = \varepsilon_\text{ges} - \varepsilon_\text{el} ${eq(value)} ${pc(value)}`,
      cards: BLEIBEND,
    },
    focus,
  )
  return { step, value }
}

// rückwärts: wie weit muss man ziehen, damit eine bleibende Dehnung bleibt?
function totalStep(rng: Rng, permanent: Rational, elastic: Rational, focus?: string): { step: GuidedStep; value: Rational } {
  const value = ratAdd(permanent, elastic)
  const step = numberStep(
    rng,
    {
      id: 'gesamt',
      title: 'Gesamtdehnung unter Last',
      question: T`Auf welche Gesamtdehnung muss man das Blech ziehen? Gib $\varepsilon_\text{ges}$ in Prozent an.`,
      value,
      unit: '\\%',
      wrong: [
        { rule: 'wk-zv-bl-gesamt', value: permanent },
        { rule: 'wk-zv-bl-vorzeichen', value: ratSub(permanent, elastic) },
        { rule: 'wk-zv-bl-elastisch', value: elastic },
      ],
      hint: 'Nach dem Loslassen federt das Blech ein Stück zurück. Muss man deshalb weiter oder weniger weit ziehen, als am Ende bleiben soll?',
      detailed: T`Beim Entlasten federt der elastische Anteil zurück. Damit $${pcG(permanent)}$ bleiben, muss man um ihn weiter ziehen: $\varepsilon_\text{ges} = \varepsilon_\text{bl} + \varepsilon_\text{el} = ${pcG(permanent)} + ${pc(elastic)} ${eq(value)} ${pc(value)}$.`,
      short: T`$\varepsilon_\text{ges} = \varepsilon_\text{bl} + \frac{\sigma}{E} ${eq(value)} ${pc(value)}$`,
      established: T`\varepsilon_\text{ges} = \varepsilon_\text{bl} + \varepsilon_\text{el} ${eq(value)} ${pc(value)}`,
      cards: BLEIBEND,
    },
    focus,
  )
  return { step, value }
}

// Verlängerung in mm aus einer Dehnung in % und der Länge in m; other: die andere Dehnung (gesamt statt bleibend und umgekehrt)
function lengthStep(rng: Rng, eps: Rational, other: Rational, l0m: Rational, kind: 'bleibend' | 'gesamt', focus?: string): { step: GuidedStep; value: Rational } {
  const l0mm = ratMul(l0m, THOUSAND)
  const value = ratMul(ratDiv(eps, HUNDRED), l0mm)
  const sym = kind === 'bleibend' ? T`\varepsilon_\text{bl}` : T`\varepsilon_\text{ges}`
  const step = numberStep(
    rng,
    {
      id: 'laenge',
      title: kind === 'bleibend' ? 'Bleibende Verlängerung' : 'Verlängerung unter Last',
      question:
        kind === 'bleibend'
          ? T`Um wie viel ist der Stab nach dem Entlasten länger als vorher? Gib $\Delta l$ in $\mathrm{mm}$ an.`
          : T`Um wie viel muss man das Blech dafür unter Last verlängern? Gib $\Delta l$ in $\mathrm{mm}$ an.`,
      value,
      unit: 'mm',
      wrong: [
        { rule: 'wk-zv-m-mm', value: ratDiv(value, THOUSAND) },
        { rule: 'wk-zv-dehnung-prozent', value: ratMul(value, HUNDRED) },
        { rule: 'wk-zv-neue-laenge', value: ratAdd(l0mm, value) },
        { rule: 'wk-zv-bl-gesamt', value: ratMul(ratDiv(other, HUNDRED), l0mm) },
      ],
      hint: T`$\Delta l = \varepsilon \cdot l_0$ mit der Dehnung als Zahl ohne Prozent. Welche der beiden Dehnungen gehört zur Frage? Achte auf die Einheit der Länge.`,
      detailed: T`$\Delta l = ${sym} \cdot l_0 = ${num(ratDiv(eps, HUNDRED))} \cdot ${mm(l0mm)} ${eq(value)} ${mm(value)}$ (mit $${num(l0m)}${u('m')} = ${mm(l0mm)}$).`,
      short: T`$\Delta l = ${sym} \cdot l_0 ${eq(value)} ${mm(value)}$`,
      established: T`\Delta l = ${sym} \cdot l_0 ${eq(value)} ${mm(value)}`,
      cards: BLEIBEND,
    },
    focus,
  )
  return { step, value }
}

const SPRING_CONTEXTS: readonly { readonly id: string; readonly text: string }[] = [
  { id: 'probe', text: 'Eine Zugprobe @m ($E = @E$) wird bis $\\sigma = @s$ belastet; das Extensometer zeigt dabei die Gesamtdehnung $\\varepsilon_\\text{ges} = @e$. Dann wird sie entlastet.' },
  { id: 'richten', text: 'Ein Draht @m ($E = @E$) wird beim Richten bis $\\sigma = @s$ gezogen und ist dabei insgesamt um $\\varepsilon_\\text{ges} = @e$ gedehnt. Danach lässt man ihn los.' },
  { id: 'blech', text: 'Ein Blechstreifen @m ($E = @E$) wird beim Recken mit $\\sigma = @s$ gezogen; gemessen wird die Gesamtdehnung $\\varepsilon_\\text{ges} = @e$. Dann wird er entlastet.' },
]
const ROD_CONTEXTS: readonly { readonly id: string; readonly text: string }[] = [
  { id: 'stab', text: 'Ein Stab @m ($E = @E$) mit der Länge $l_0 = @l$ wird beim Richten bis $\\sigma = @s$ gezogen; dabei ist er insgesamt um $\\varepsilon_\\text{ges} = @e$ gedehnt. Danach wird er entlastet.' },
  { id: 'zuganker', text: 'Ein Zuganker @m ($E = @E$) mit der Länge $l_0 = @l$ wurde versehentlich bis $\\sigma = @s$ überlastet; unter dieser Last war er um $\\varepsilon_\\text{ges} = @e$ gedehnt. Dann fällt die Last weg.' },
]
const FORMING_CONTEXTS: readonly { readonly id: string; readonly text: string }[] = [
  { id: 'recken', text: 'Ein Blech @m ($E = @E$) mit der Länge $l_0 = @l$ soll nach dem Recken bleibend um $\\varepsilon_\\text{bl} = @p$ länger sein. Laut σ-ε-Kurve muss man es dafür bis $\\sigma = @s$ ziehen; die Rückfederungsgerade von dort trifft die ε-Achse bei $\\varepsilon_\\text{bl}$.' },
  { id: 'streckrichten', text: 'Ein verzogenes Blech @m ($E = @E$) mit der Länge $l_0 = @l$ wird beim Streckrichten gezogen; danach soll es bleibend um $\\varepsilon_\\text{bl} = @p$ gedehnt sein. Dazu gehört laut σ-ε-Kurve die Spannung $\\sigma = @s$.' },
]
const LENGTHS = [0.8, 1, 1.2, 1.5, 2, 2.5, 3]

const fill = (text: string, values: Readonly<Record<string, string>>) => text.replace(/@([a-zA-Z])/g, (_, k: string) => values[k] ?? `@${k}`)

function springTask(rng: Rng, withLength: boolean, focus?: string): Built {
  const cls = rng.pick(TENSILE_CLASSES)
  const sp = springSample(rng, cls)
  const total = hundredth(sp.plastic + ratToNumber(elasticOf(sp)))
  const ctx = rng.pick(withLength ? ROD_CONTEXTS : SPRING_CONTEXTS)
  const l0 = dec(rng.pick(LENGTHS))
  const el = elasticStep(rng, sp, focus)
  const bl = permanentStep(rng, total, el.value, focus)
  const steps = [el.step, bl.step]
  let result = T`$\varepsilon_\text{bl} ${eq(bl.value)} ${pc(bl.value)}$`
  if (withLength) {
    const dl = lengthStep(rng, bl.value, total, l0, 'bleibend', focus)
    steps.push(dl.step)
    result = T`${result}, $\Delta l ${eq(dl.value)} ${mm(dl.value)}$`
  }
  return {
    steps,
    note: fill(ctx.text, { m: fromMaterial(cls), E: `${sp.E}${u('GPa')}`, s: nmmG(sp.sigma), e: pcG(total), l: `${exact(l0)}${u('m')}` }),
    form: `${withLength ? 'rueckfederung' : 'bleibend'}:${ctx.id}:${cls}`,
    result,
  }
}

function formingTask(rng: Rng, focus?: string): Built {
  const cls = rng.pick(TENSILE_CLASSES)
  const sp = springSample(rng, cls)
  const permanent = dec(sp.plastic)
  const ctx = rng.pick(FORMING_CONTEXTS)
  const l0 = dec(rng.pick(LENGTHS))
  const el = elasticStep(rng, sp, focus)
  const tot = totalStep(rng, permanent, el.value, focus)
  const dl = lengthStep(rng, tot.value, permanent, l0, 'gesamt', focus)
  return {
    steps: [el.step, tot.step, dl.step],
    note: fill(ctx.text, { m: fromMaterial(cls), E: `${sp.E}${u('GPa')}`, s: nmmG(sp.sigma), p: pcG(permanent), l: `${exact(l0)}${u('m')}` }),
    form: `umformen:${ctx.id}:${cls}`,
    result: T`$\varepsilon_\text{ges} ${eq(tot.value)} ${pc(tot.value)}$, $\Delta l ${eq(dl.value)} ${mm(dl.value)}$`,
  }
}

// ---------------------------------------------------------------- Aufgabe

const SUBS: Readonly<Partial<Record<Level, readonly string[]>>> = { 2: ['festigkeit', 'bruch', 'bleibend'], 3: ['messreihe', 'dehngrenze', 'rueckfederung', 'umformen'] }

const build = (sub: string, rng: Rng, focus?: string): Built =>
  sub === 'festigkeit'
    ? strengthTask(rng, focus)
    : sub === 'bruch'
      ? fractureTask(rng, focus)
      : sub === 'bleibend'
        ? springTask(rng, false, focus)
        : sub === 'messreihe'
          ? seriesTask(rng, focus)
          : sub === 'dehngrenze'
            ? proofTask(rng, focus)
            : sub === 'rueckfederung'
              ? springTask(rng, true, focus)
              : formingTask(rng, focus)

const INSTRUCTIONS: Readonly<Record<string, string>> = {
  festigkeit: 'Werte die Messung aus',
  bruch: 'Berechne Bruchdehnung und Brucheinschnürung',
  bleibend: 'Berechne die bleibende Dehnung',
  messreihe: 'Werte die Messreihe aus',
  dehngrenze: 'Bestimme Dehngrenze und Streckgrenzenverhältnis',
  rueckfederung: 'Berechne, was nach dem Entlasten bleibt',
  umformen: 'Berechne, wie weit man ziehen muss',
}

function measuredTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): WkCalc | null {
  const subs = SUBS[level] ?? []
  if (subs.length === 0) return null
  for (let attempt = 0; attempt < (focus ? 80 : 12); attempt++) {
    const kind = sub && subs.includes(sub) ? sub : rng.pick(subs)
    const built = build(kind, rng, focus)
    if (built.steps.some((x) => x.choices.length < 3)) continue
    if (focus && !built.steps.some((x) => x.choices.some((c) => c.errorRuleId === focus)) && attempt < 79) continue
    return {
      task: { ref, instruction: INSTRUCTIONS[kind], note: built.note, steps: built.steps, cards: kind === 'bleibend' || kind === 'rueckfederung' || kind === 'umformen' ? BLEIBEND : MESSWERTE, resultText: built.result },
      form: `zv-messwerte:${level}:${built.form}`,
      substance: kind,
    }
  }
  return null
}

export const ZUG_MESSWERTE_RULES: readonly string[] = [
  // Querschnitt (areaStep aus zugHooke.ts)
  'wk-zv-kreis-ohne-4',
  'wk-zv-kreis-umfang',
  'wk-zv-kreis-radius',
  // Kennwerte aus Kräften
  'wk-zv-mw-untere',
  'wk-zv-mw-hoechstkraft',
  'wk-zv-kn',
  'wk-zv-kehrwert',
  'wk-zv-mw-bruchkraft',
  'wk-zv-mw-su',
  'wk-zv-mw-streckkraft',
  'wk-zv-mw-verh-untere',
  'wk-zv-mw-verh-kehrwert',
  // Dehnungen und Längen
  'wk-zv-neue-laenge',
  'wk-zv-mw-a-lu',
  'wk-zv-dehnung-zahl',
  'wk-zv-dehnung-kehrwert',
  'wk-zv-dehnung-prozent',
  'wk-zv-mw-z-durchmesser',
  'wk-zv-mw-z-zahl',
  'wk-zv-mw-z-su',
  'wk-zv-mw-z-rest',
  // bleibende Dehnung
  'wk-zv-e-gpa',
  'wk-zv-hooke-kehrwert',
  'wk-zv-bl-gesamt',
  'wk-zv-bl-vorzeichen',
  'wk-zv-bl-elastisch',
  'wk-zv-m-mm',
]

export const ZUG_MESSWERTE_GENERATORS: readonly WkGenerator[] = [
  {
    kind: 'zv-messwerte',
    part: 'kennwerte',
    weights: { 2: 1, 3: 1 },
    errors: ZUG_MESSWERTE_RULES,
    generate: (level, rng, ref, focus) => measuredTask(level, rng, ref, focus),
    example: (level, rng, sub) => measuredTask(level, rng, { level, seed: 1 }, undefined, sub),
  },
]
