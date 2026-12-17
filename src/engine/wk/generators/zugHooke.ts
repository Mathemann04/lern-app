import { tolerantWrongs } from '../../chem/generators/shared.ts'
import type { GuidedStep } from '../../guided/types.ts'
import { formatLatex, readNumber, roundSignificant } from '../../quantity/numberDe.ts'
import { type Rational, rat, ratAdd, ratCmp, ratDiv, ratMul, ratToNumber } from '../../rational.ts'
import type { Rng } from '../../random/rng.ts'
import type { Level, TaskRef } from '../../tasks/taskNumber.ts'
import { TENSILE_CLASS_NAMES, type TensileClass, classE, randomSpec, yieldStrength } from '../tensile.ts'
import { type WkCalc, type WkGenerator, type WrongValue, wkChoices } from './shared.ts'

// Rechnungen „Spannung, Dehnung und Hooke“ im Thema „Zugversuch“ (M5 Schritt 4a-1, docs/WERKSTOFFKUNDE.md Kapitel 2 Teil 1,
// Rechenschema 6: σ = F/S₀, ε = ΔL/L₀, σ = E · ε; Fallen πd² ohne /4, Radius und Durchmesser, E in GPa, ε in %, kN).
// - Grundlagen (eine Formel, glatte Zahlen): spannung (F in kN, S₀ in mm²), dehnung (ε in % aus ΔL und L₀), hooke (σ aus E und ε).
// - Vertiefung (zwei Schritte): rund (Querschnitt einer Rundprobe, dann σ), verlaengerung (ε aus σ und E, dann ΔL).
// - Klausurniveau (drei bis fünf Schritte, mit Streckgrenze und Zugfestigkeit): stab (Querschnitt, σ, gilt Hooke? und, wenn
//   ja, ε und ΔL in mm bei einer Länge in m), kraft (größte Kraft ohne bleibende Verformung, dann ε und ΔL), durchmesser
//   (kleinster Querschnitt und Durchmesser für eine Last, dann ε).
// Jede Aufgabe nennt alle Werte, mit denen sie rechnet; E-Moduln aus der Kennwerttabelle (materials.ts, über tensile.ts).

const T = String.raw
const HOOKE = ['wk-zv-hooke']
const PI = rat(314159265358979n, 100000000000000n)

const num = (r: Rational) => formatLatex(r)
const u = (unit: string) => T`\,\mathrm{${unit}}`
const shown = (r: Rational) => roundSignificant(r).value
// genaue Zahl aus einer Gleitkommazahl (für Wurzeln), zwölf gültige Ziffern
const fromNumber = (x: number) => readNumber(x.toPrecision(12))!
const sqrt = (r: Rational) => fromNumber(Math.sqrt(ratToNumber(r)))
const dec = (x: number) => readNumber(String(x))!
const eq = (r: Rational) => (ratCmp(shown(r), r) === 0 ? '=' : T`\approx`)

const material = (cls: TensileClass) => TENSILE_CLASS_NAMES[cls].name
const yieldSymbol = (cls: TensileClass) => (cls === 'baustahl' ? 'R_{eH}' : 'R_{p0{,}2}')

// Schritt mit einer Zahl als Antwort: richtige Zahl, falsche Werte aus Rechenfehlern (mindestens 6 % daneben)
function numberStep(
  rng: Rng,
  spec: { id: string; title: string; question: string; value: Rational; unit: string; wrong: readonly { rule: string; value: Rational }[]; hint: string; detailed: string; short: string; established: string },
  focus?: string,
): GuidedStep {
  const latex = (r: Rational) => `${num(r)}${u(spec.unit)}`
  const wrong = tolerantWrongs(spec.value, spec.wrong, latex)
  return {
    id: spec.id,
    title: spec.title,
    question: spec.question,
    choices: wkChoices(rng, { key: latex(spec.value), content: `$${latex(spec.value)}$` }, wrong, focus),
    hint: spec.hint,
    explanation: { detailed: spec.detailed, short: spec.short },
    established: spec.established,
    cards: HOOKE,
  }
}

// ---------------------------------------------------------------- Bausteine der Schritte

// Querschnitt einer Rundprobe aus dem Durchmesser in mm (auch für die Messwerte, zugMesswerte.ts)
export function areaStep(rng: Rng, d: Rational, focus?: string): { step: GuidedStep; s0: Rational } {
  const s0 = ratDiv(ratMul(PI, ratMul(d, d)), rat(4))
  const dT = `${num(d)}${u('mm')}`
  const step = numberStep(
    rng,
    {
      id: 'querschnitt',
      title: 'Querschnitt',
      question: T`Wie groß ist der Querschnitt $S_0$ in $\mathrm{mm^2}$?`,
      value: s0,
      unit: 'mm^2',
      wrong: [
        { rule: 'wk-zv-kreis-ohne-4', value: ratMul(PI, ratMul(d, d)) },
        { rule: 'wk-zv-kreis-umfang', value: ratMul(PI, d) },
        { rule: 'wk-zv-kreis-radius', value: ratDiv(ratMul(PI, ratMul(d, d)), rat(16)) },
      ],
      hint: 'Der Querschnitt ist eine Kreisfläche. Gegeben ist der Durchmesser, nicht der Radius.',
      detailed: T`Kreisfläche mit dem Durchmesser: $S_0 = \frac{\pi d_0^2}{4} = \frac{\pi \cdot (${dT})^2}{4} ${eq(s0)} ${num(s0)}${u('mm^2')}$.`,
      short: T`$S_0 = \frac{\pi d_0^2}{4} ${eq(s0)} ${num(s0)}${u('mm^2')}$`,
      established: T`S_0 = \frac{\pi d_0^2}{4} ${eq(s0)} ${num(s0)}${u('mm^2')}`,
    },
    focus,
  )
  return { step, s0 }
}

// Spannung aus der Kraft in kN und dem Querschnitt in mm² (der Querschnitt ist gegeben oder steht schon aus einem Schritt davor fest)
function stressStep(rng: Rng, fKn: Rational, s0: Rational, focus?: string): { step: GuidedStep; sigma: Rational } {
  const fN = ratMul(fKn, rat(1000))
  const sigma = ratDiv(fN, s0)
  const s0T = `${num(s0)}${u('mm^2')}`
  const step = numberStep(
    rng,
    {
      id: 'spannung',
      title: 'Spannung',
      question: T`Wie groß ist die Spannung $\sigma$ in $\mathrm{N/mm^2}$?`,
      value: sigma,
      unit: 'N/mm^2',
      wrong: [
        { rule: 'wk-zv-kn', value: ratDiv(fKn, s0) },
        { rule: 'wk-zv-kehrwert', value: ratDiv(s0, fN) },
        { rule: 'wk-zv-produkt', value: ratMul(fN, s0) },
      ],
      hint: 'Spannung ist Kraft je Fläche. In welcher Einheit muss die Kraft stehen, damit $\\mathrm{N/mm^2}$ herauskommt?',
      detailed: T`$\sigma = \frac{F}{S_0} = \frac{${num(fN)}${u('N')}}{${s0T}} ${eq(sigma)} ${num(sigma)}${u('N/mm^2')}$ (mit $${num(fKn)}${u('kN')} = ${num(fN)}${u('N')}$).`,
      short: T`$\sigma = \frac{F}{S_0} ${eq(sigma)} ${num(sigma)}${u('N/mm^2')}$`,
      established: T`\sigma = \frac{F}{S_0} ${eq(sigma)} ${num(sigma)}${u('N/mm^2')}`,
    },
    focus,
  )
  return { step, sigma }
}

// Dehnung in % aus der Spannung in N/mm² und E in GPa
function strainStep(rng: Rng, sigma: Rational, e: number, focus?: string): { step: GuidedStep; eps: Rational } {
  const eN = rat(e * 1000)
  const eps = ratMul(ratDiv(sigma, eN), rat(100))
  const step = numberStep(
    rng,
    {
      id: 'dehnung',
      title: 'Dehnung',
      question: T`Wie groß ist die Dehnung $\varepsilon$ in Prozent?`,
      value: eps,
      unit: '\\%',
      wrong: [
        { rule: 'wk-zv-e-gpa', value: ratMul(eps, rat(1000)) },
        { rule: 'wk-zv-dehnung-zahl', value: ratDiv(eps, rat(100)) },
        { rule: 'wk-zv-hooke-kehrwert', value: ratMul(ratDiv(eN, sigma), rat(100)) },
      ],
      hint: 'Stelle $\\sigma = E \\cdot \\varepsilon$ nach $\\varepsilon$ um. Rechne den E-Modul vorher in $\\mathrm{N/mm^2}$ um.',
      detailed: T`$\varepsilon = \frac{\sigma}{E} = \frac{${num(sigma)}${u('N/mm^2')}}{${num(eN)}${u('N/mm^2')}} ${eq(ratDiv(sigma, eN))} ${num(ratDiv(sigma, eN))} = ${num(eps)}${u('\\%')}$ (mit $E = ${e}${u('GPa')} = ${num(eN)}${u('N/mm^2')}$).`,
      short: T`$\varepsilon = \frac{\sigma}{E} ${eq(eps)} ${num(eps)}${u('\\%')}$`,
      established: T`\varepsilon = \frac{\sigma}{E} ${eq(eps)} ${num(eps)}${u('\\%')}`,
    },
    focus,
  )
  return { step, eps }
}

// Verlängerung in mm aus der Dehnung in % und der Länge (in mm oder in m)
function lengtheningStep(rng: Rng, eps: Rational, l0: Rational, inMeters: boolean, symbol: 'L' | 'l', focus?: string): { step: GuidedStep; dl: Rational } {
  const l0mm = inMeters ? ratMul(l0, rat(1000)) : l0
  const dl = ratMul(ratDiv(eps, rat(100)), l0mm)
  const lT = `${num(l0)}${u(inMeters ? 'm' : 'mm')}`
  const D = T`\Delta ${symbol}`
  const step = numberStep(
    rng,
    {
      id: 'verlaengerung',
      title: 'Verlängerung',
      question: T`Um wie viel verlängert sich ${symbol === 'L' ? 'die Messlänge' : 'der Stab'}? Gib $${D}$ in $\mathrm{mm}$ an.`,
      value: dl,
      unit: 'mm',
      wrong: [
        { rule: 'wk-zv-dehnung-prozent', value: ratMul(dl, rat(100)) },
        { rule: 'wk-zv-neue-laenge', value: ratAdd(l0mm, dl) },
        ...(inMeters ? [{ rule: 'wk-zv-m-mm', value: ratDiv(dl, rat(1000)) }] : [{ rule: 'wk-zv-dehnung-kehrwert', value: ratDiv(l0mm, ratDiv(eps, rat(100))) }]),
      ],
      hint: T`Die Dehnung ist $\frac{${D}}{${symbol}_0}$. Setze sie als Zahl ohne Prozent ein und achte auf die Einheit der Länge.`,
      detailed: T`$${D} = \varepsilon \cdot ${symbol}_0 = ${num(ratDiv(eps, rat(100)))} \cdot ${inMeters ? `${num(l0mm)}${u('mm')}` : lT} ${eq(dl)} ${num(dl)}${u('mm')}$${inMeters ? T` (mit $${lT} = ${num(l0mm)}${u('mm')}$)` : ''}.`,
      short: T`$${D} = \varepsilon \cdot ${symbol}_0 ${eq(dl)} ${num(dl)}${u('mm')}$`,
      established: T`${D} = \varepsilon \cdot ${symbol}_0 ${eq(dl)} ${num(dl)}${u('mm')}`,
    },
    focus,
  )
  return { step, dl }
}

// ---------------------------------------------------------------- Grundlagen

const STRESS_CONTEXTS: readonly { readonly id: string; readonly text: string }[] = [
  { id: 'probe', text: 'Eine Zugprobe mit dem Querschnitt @S wird mit der Kraft @F belastet.' },
  { id: 'stab', text: 'Ein Zugstab mit dem Querschnitt @S trägt eine Last von @F.' },
  { id: 'anker', text: 'Ein Zuganker hält eine Kraft von @F; sein Querschnitt ist @S.' },
  { id: 'seil', text: 'Ein Hängestab aus Stahl mit dem Querschnitt @S wird mit @F auf Zug belastet.' },
  { id: 'lasche', text: 'In einer Lasche mit dem tragenden Querschnitt @S wirkt die Zugkraft @F.' },
]

function simpleStress(rng: Rng, focus?: string): { steps: GuidedStep[]; note: string; form: string; result: string } {
  const s0 = rng.pick([20, 25, 40, 50, 60, 80, 100, 120, 150, 200])
  const sigma = 10 * rng.int(12, 60)
  const fKn = dec((sigma * s0) / 1000)
  const ctx = rng.pick(STRESS_CONTEXTS)
  const { step } = stressStep(rng, fKn, rat(s0), focus)
  return {
    steps: [step],
    note: ctx.text.replace('@S', T`$S_0 = ${s0}${u('mm^2')}$`).replace('@F', T`$F = ${num(fKn)}${u('kN')}$`),
    form: `spannung:${ctx.id}`,
    result: T`$\sigma = ${sigma}${u('N/mm^2')}$`,
  }
}

const STRAIN_CONTEXTS: readonly { readonly id: string; readonly symbol: 'L' | 'l'; readonly text: string }[] = [
  { id: 'messlaenge', symbol: 'L', text: 'Im Zugversuch verlängert sich die Messlänge $L_0 = @l$ einer Probe um $\\Delta L = @d$.' },
  { id: 'extensometer', symbol: 'L', text: 'Das Extensometer misst an einer Probe mit der Messlänge $L_0 = @l$ eine Verlängerung von $\\Delta L = @d$.' },
  { id: 'draht', symbol: 'l', text: 'Ein Draht der Länge $l_0 = @l$ wird unter Last um $\\Delta l = @d$ länger.' },
  { id: 'stab', symbol: 'l', text: 'Ein Stab mit der Anfangslänge $l_0 = @l$ dehnt sich unter Zug um $\\Delta l = @d$.' },
]

function simpleStrain(rng: Rng, focus?: string): { steps: GuidedStep[]; note: string; form: string; result: string } {
  const ctx = rng.pick(STRAIN_CONTEXTS)
  const l0 = rng.pick([50, 80, 100, 120, 150, 200, 250])
  // elastisch (Zehntelprozent) oder bleibend nach dem Bruch (einige Prozent)
  const plastic = ctx.symbol === 'L' && rng.chance(0.4)
  const eps = plastic ? dec(rng.int(8, 30)) : dec(rng.pick([0.08, 0.1, 0.12, 0.15, 0.2, 0.24, 0.25, 0.3, 0.4]))
  const dl = ratMul(ratDiv(eps, rat(100)), rat(l0))
  const D = T`\Delta ${ctx.symbol}`
  const step = numberStep(
    rng,
    {
      id: 'dehnung',
      title: 'Dehnung',
      question: T`Wie groß ist die Dehnung $\varepsilon$ in Prozent?`,
      value: eps,
      unit: '\\%',
      wrong: [
        { rule: 'wk-zv-dehnung-zahl', value: ratDiv(eps, rat(100)) },
        { rule: 'wk-zv-dehnung-kehrwert', value: ratMul(ratDiv(rat(l0), dl), rat(100)) },
        { rule: 'wk-zv-neue-laenge', value: ratMul(ratDiv(ratAdd(rat(l0), dl), rat(l0)), rat(100)) },
      ],
      hint: T`Die Dehnung ist die Verlängerung bezogen auf die Anfangslänge. In Prozent: noch mal $100\,\%$.`,
      detailed: T`$\varepsilon = \frac{${D}}{${ctx.symbol}_0} = \frac{${num(dl)}${u('mm')}}{${l0}${u('mm')}} = ${num(ratDiv(eps, rat(100)))} = ${num(eps)}${u('\\%')}$.`,
      short: T`$\varepsilon = \frac{${D}}{${ctx.symbol}_0} = ${num(eps)}${u('\\%')}$`,
      established: T`\varepsilon = \frac{${D}}{${ctx.symbol}_0} = ${num(eps)}${u('\\%')}`,
    },
    focus,
  )
  return {
    steps: [step],
    note: ctx.text.replace('@l', `${l0}${u('mm')}`).replace('@d', `${num(dl)}${u('mm')}`),
    form: `dehnung:${ctx.id}:${plastic ? 'bleibend' : 'elastisch'}`,
    result: T`$\varepsilon = ${num(eps)}${u('\\%')}$`,
  }
}

const HOOKE_CLASSES: readonly TensileClass[] = ['baustahl', 'aluminium', 'titan']
// elastische Dehnungen in % je Gruppe (Spannung deutlich unter der Streckgrenze)
const ELASTIC_STRAINS: Readonly<Record<TensileClass, readonly number[]>> = {
  baustahl: [0.04, 0.05, 0.06, 0.08, 0.1, 0.12],
  verguetung: [0.1, 0.15, 0.2],
  aluminium: [0.1, 0.12, 0.15, 0.2, 0.25, 0.3],
  titan: [0.2, 0.25, 0.3, 0.4, 0.5],
}
const HOOKE_CONTEXTS: readonly { readonly id: string; readonly text: string }[] = [
  { id: 'probe', text: 'Eine Zugprobe aus @m ($E = @E$) wird elastisch um $\\varepsilon = @e$ gedehnt.' },
  { id: 'dms', text: 'Ein Dehnungsmessstreifen auf einem Bauteil aus @m ($E = @E$) zeigt $\\varepsilon = @e$; das Bauteil verformt sich elastisch.' },
  { id: 'stab', text: 'Ein Stab aus @m ($E = @E$) ist im elastischen Bereich um $\\varepsilon = @e$ gedehnt.' },
]

function simpleHooke(rng: Rng, focus?: string): { steps: GuidedStep[]; note: string; form: string; result: string } {
  const cls = rng.pick(HOOKE_CLASSES)
  const e = classE(cls)
  const eps = dec(rng.pick(ELASTIC_STRAINS[cls]))
  const eN = rat(e * 1000)
  const epsN = ratDiv(eps, rat(100))
  const sigma = ratMul(eN, epsN)
  const ctx = rng.pick(HOOKE_CONTEXTS)
  const step = numberStep(
    rng,
    {
      id: 'hooke',
      title: 'Hookesches Gesetz',
      question: T`Wie groß ist die Spannung $\sigma$ in $\mathrm{N/mm^2}$?`,
      value: sigma,
      unit: 'N/mm^2',
      wrong: [
        { rule: 'wk-zv-e-gpa', value: ratMul(rat(e), epsN) },
        { rule: 'wk-zv-dehnung-prozent', value: ratMul(eN, eps) },
        { rule: 'wk-zv-hooke-kehrwert', value: ratDiv(eN, epsN) },
      ],
      hint: T`Im elastischen Bereich gilt $\sigma = E \cdot \varepsilon$. Rechne $E$ in $\mathrm{N/mm^2}$ um und setze die Dehnung als Zahl ohne Prozent ein.`,
      detailed: T`$\sigma = E \cdot \varepsilon = ${num(eN)}${u('N/mm^2')} \cdot ${num(epsN)} = ${num(sigma)}${u('N/mm^2')}$ (mit $${e}${u('GPa')} = ${num(eN)}${u('N/mm^2')}$ und $${num(eps)}${u('\\%')} = ${num(epsN)}$).`,
      short: T`$\sigma = E \cdot \varepsilon = ${num(sigma)}${u('N/mm^2')}$`,
      established: T`\sigma = E \cdot \varepsilon = ${num(sigma)}${u('N/mm^2')}`,
    },
    focus,
  )
  return {
    steps: [step],
    note: ctx.text.replace('@m', materialText(cls)).replace('@E', `${e}${u('GPa')}`).replace('@e', `${num(eps)}${u('\\%')}`),
    form: `hooke:${ctx.id}:${cls}`,
    result: T`$\sigma = ${num(sigma)}${u('N/mm^2')}$`,
  }
}

// ---------------------------------------------------------------- Vertiefung

const ROUND_CONTEXTS: readonly { readonly id: string; readonly text: string }[] = [
  { id: 'probe', text: 'Eine Rundprobe mit dem Durchmesser $d_0 = @d$ wird mit $F = @F$ gezogen.' },
  { id: 'bolzen', text: 'Ein Bolzen mit $d_0 = @d$ wird mit der Zugkraft $F = @F$ belastet.' },
  { id: 'stange', text: 'Eine Zugstange mit dem Durchmesser $d_0 = @d$ überträgt $F = @F$.' },
  { id: 'schraube', text: 'Der Schaft einer Schraube hat den Durchmesser $d_0 = @d$ und trägt $F = @F$.' },
]

function roundStress(rng: Rng, focus?: string): { steps: GuidedStep[]; note: string; form: string; result: string } {
  const d = rng.pick([6, 8, 10, 12, 14, 16, 20])
  const target = 10 * rng.int(15, 50)
  const s0exact = ratDiv(ratMul(PI, rat(d * d)), rat(4))
  const fKn = shownTwo(ratDiv(ratMul(s0exact, rat(target)), rat(1000)))
  const ctx = rng.pick(ROUND_CONTEXTS)
  const area = areaStep(rng, rat(d), focus)
  const stress = stressStep(rng, fKn, area.s0, focus)
  return {
    steps: [area.step, stress.step],
    note: ctx.text.replace('@d', `${d}${u('mm')}`).replace('@F', `${num(fKn)}${u('kN')}`),
    form: `rund:${ctx.id}`,
    result: T`$\sigma ${eq(stress.sigma)} ${num(stress.sigma)}${u('N/mm^2')}$`,
  }
}

// auf zwei gültige Ziffern gerundet (Kräfte in Aufgaben)
const shownTwo = (r: Rational) => roundSignificant(r, 2).value

const ELASTIC_STRESS: Readonly<Record<TensileClass, readonly [number, number, number]>> = {
  baustahl: [100, 200, 10],
  verguetung: [200, 400, 20],
  aluminium: [40, 150, 10],
  titan: [200, 600, 50],
}

function lengthening(rng: Rng, focus?: string): { steps: GuidedStep[]; note: string; form: string; result: string } {
  const cls = rng.pick(HOOKE_CLASSES)
  const e = classE(cls)
  const [lo, hi, step] = ELASTIC_STRESS[cls]
  const sigma = rat(lo + step * rng.int(0, (hi - lo) / step))
  const l0 = rat(rng.pick([50, 60, 80, 100, 120, 150, 200]))
  const strain = strainStep(rng, sigma, e, focus)
  const longer = lengtheningStep(rng, strain.eps, l0, false, 'L', focus)
  const who = rng.pick(['zugprobe', 'flachprobe'] as const)
  return {
    steps: [strain.step, longer.step],
    note: T`Eine ${who === 'zugprobe' ? 'Zugprobe' : 'Flachprobe'} aus ${cls === 'baustahl' ? 'unlegiertem Baustahl' : `einer ${material(cls)}`} ($E = ${e}${u('GPa')}$) mit der Messlänge $L_0 = ${num(l0)}${u('mm')}$ wird mit $\sigma = ${num(sigma)}${u('N/mm^2')}$ belastet; sie verformt sich elastisch.`,
    form: `verlaengerung:${who}:${cls}`,
    result: T`$\Delta L ${eq(longer.dl)} ${num(longer.dl)}${u('mm')}$`,
  }
}

// ---------------------------------------------------------------- Klausurniveau

// Werkstoff mit Streckgrenze und Zugfestigkeit (erfundene, typische Kennwerte aus tensile.ts)
function examMaterial(rng: Rng): { cls: TensileClass; e: number; re: number; rm: number; given: string } {
  const cls = rng.pick(HOOKE_CLASSES)
  const spec = randomSpec(rng, cls)
  const re = yieldStrength(spec)
  return { cls, e: spec.E, re, rm: spec.Rm, given: T`$E = ${spec.E}${u('GPa')}$, $${yieldSymbol(cls)} = ${re}${u('N/mm^2')}$, $R_m = ${spec.Rm}${u('N/mm^2')}$` }
}

const materialText = (cls: TensileClass) => (cls === 'baustahl' ? 'unlegiertem Baustahl' : `einer ${material(cls)}`)

// Gilt Hooke? Antworten mit Begründung, „Ja“ und „Nein“ in beiden Fällen (nach der unabhängigen Prüfung: vorher war die richtige
// Antwort oft die einzige mit „Nein“); die Zahlen stehen in der Erklärung. Ohne ausgeprägte Streckgrenze heißt die Grenze
// Dehngrenze $R_{p0,2}$ (dort bleiben 0,2 %, technisch gilt die Verformung darunter als elastisch)
function checkStep(rng: Rng, sigma: Rational, cls: TensileClass, re: number, focus?: string): GuidedStep {
  const elastic = ratCmp(sigma, rat(re)) < 0
  const sT = num(sigma)
  const Y = yieldSymbol(cls)
  const limit = cls === 'baustahl' ? 'Streckgrenze' : 'Dehngrenze'
  const below = T`Ja, denn $\sigma < ${Y}$.`
  const above = T`Nein, denn $\sigma > ${Y}$.`
  const wrong: WrongValue[] = [
    { rule: 'wk-zv-vergleich', key: 'vergleich', content: elastic ? above : below },
    { rule: 'wk-zv-elastisch-rm', key: 'rm', content: T`Ja, denn $\sigma < R_m$.` },
    { rule: 'wk-zv-e-festigkeit', key: 'e', content: T`Ja, denn $\sigma < E$.` },
  ]
  return {
    id: 'pruefen',
    title: 'Gilt Hooke?',
    question: 'Gilt hier das Hookesche Gesetz $\\sigma = E \\cdot \\varepsilon$? Wähle die Antwort mit der richtigen Begründung.',
    choices: wkChoices(rng, { key: 'richtig', content: elastic ? below : above }, wrong, focus),
    hint: 'Bis zu welcher Spannung verformt sich ein Werkstoff elastisch? Vergleiche sie mit der Spannung aus dem Schritt davor.',
    explanation: elastic
      ? { detailed: T`Das Hookesche Gesetz gilt im elastischen Bereich, also bis zur ${limit}. Hier ist $\sigma ${eq(sigma)} ${sT}${u('N/mm^2')} < ${Y} = ${re}${u('N/mm^2')}$: Der Stab verformt sich elastisch, und man darf mit $\sigma = E \cdot \varepsilon$ weiterrechnen.`, short: T`$\sigma < ${Y}$: elastisch, Hooke gilt.` }
      : { detailed: T`Das Hookesche Gesetz gilt nur bis zur ${limit}. Hier ist $\sigma ${eq(sigma)} ${sT}${u('N/mm^2')} > ${Y} = ${re}${u('N/mm^2')}$: Der Stab verformt sich bleibend. Dass $\sigma$ noch unter $R_m$ liegt, heißt nur, dass er nicht reißt. Die Verlängerung lässt sich mit $\sigma = E \cdot \varepsilon$ nicht rechnen.`, short: T`$\sigma > ${Y}$: bleibende Verformung, Hooke gilt nicht.` },
    established: elastic ? T`\sigma < ${Y}:\ \text{elastisch}` : T`\sigma > ${Y}:\ \text{bleibend}`,
    cards: HOOKE,
  }
}

function examRod(rng: Rng, focus?: string): { steps: GuidedStep[]; note: string; form: string; result: string } | null {
  const m = examMaterial(rng)
  const d = 2 * rng.int(4, 15)
  const l0 = dec(rng.pick([0.5, 0.8, 1, 1.2, 1.5, 2, 2.5, 3]))
  const s0 = ratDiv(ratMul(PI, rat(d * d)), rat(4))
  const plastic = rng.chance(1 / 3)
  // elastisch höchstens 70 % der Streckgrenze: ohne ausgeprägte Streckgrenze ist die bleibende Dehnung dort noch vernachlässigbar
  const target = plastic ? m.re + (m.rm - m.re) * (0.3 + 0.4 * rng.next()) : m.re * (0.4 + 0.3 * rng.next())
  const fKn = shownTwo(ratDiv(ratMul(s0, fromNumber(target)), rat(1000)))
  const sigma = ratDiv(ratMul(fKn, rat(1000)), s0)
  // deutlich auf einer Seite der Streckgrenze (sonst entscheidet die Rundung)
  if (Math.abs(ratToNumber(sigma) / m.re - 1) < 0.06 || ratCmp(sigma, rat(m.rm)) >= 0) return null
  const area = areaStep(rng, rat(d), focus)
  const stress = stressStep(rng, fKn, area.s0, focus)
  const steps = [area.step, stress.step, checkStep(rng, sigma, m.cls, m.re, focus)]
  let result = T`Der Stab verformt sich bleibend ($\sigma > ${yieldSymbol(m.cls)}$); die Verlängerung folgt nicht aus dem Hookeschen Gesetz.`
  if (ratCmp(sigma, rat(m.re)) < 0) {
    const strain = strainStep(rng, sigma, m.e, focus)
    const longer = lengtheningStep(rng, strain.eps, l0, true, 'l', focus)
    steps.push(strain.step, longer.step)
    result = T`Elastisch, $\Delta l ${eq(longer.dl)} ${num(longer.dl)}${u('mm')}$`
  }
  return {
    steps,
    note: T`Ein Rundstab aus ${materialText(m.cls)} (${m.given}) hat den Durchmesser $d_0 = ${d}${u('mm')}$ und die Länge $l_0 = ${num(l0)}${u('m')}$. Er wird mit $F = ${num(fKn)}${u('kN')}$ auf Zug belastet.`,
    form: `stab:${m.cls}:${ratCmp(sigma, rat(m.re)) < 0 ? 'elastisch' : 'bleibend'}`,
    result,
  }
}

function examForce(rng: Rng, focus?: string): { steps: GuidedStep[]; note: string; form: string; result: string } {
  const m = examMaterial(rng)
  const d = 2 * rng.int(4, 15)
  const l0 = dec(rng.pick([0.5, 0.8, 1, 1.2, 1.5, 2, 2.5, 3]))
  const area = areaStep(rng, rat(d), focus)
  const s0 = area.s0
  const fMax = ratDiv(ratMul(rat(m.re), s0), rat(1000))
  const Y = yieldSymbol(m.cls)
  // Mit ausgeprägter Streckgrenze endet die Hookesche Gerade genau bei R_eH: Kraft, dann Dehnung und Verlängerung dort. Ohne
  // bleiben bei R_p0,2 schon 0,2 % (unabhängige Prüfung): nur die Kraft, die Grenze heißt Dehngrenze
  const sharp = m.cls === 'baustahl'
  const force = numberStep(
    rng,
    {
      id: 'kraft',
      title: 'Größte Kraft',
      question: sharp
        ? T`Welche Kraft darf höchstens wirken, ohne dass sich der Stab bleibend verformt? Gib $F_\text{max}$ in $\mathrm{kN}$ an.`
        : T`Welche Kraft darf höchstens wirken, wenn die Spannung die Dehngrenze $${Y}$ nicht überschreiten soll? Gib $F_\text{max}$ in $\mathrm{kN}$ an.`,
      value: fMax,
      unit: 'kN',
      wrong: [
        { rule: 'wk-zv-rm-statt-re', value: ratDiv(ratMul(rat(m.rm), s0), rat(1000)) },
        { rule: 'wk-zv-kn', value: ratMul(rat(m.re), s0) },
        { rule: 'wk-zv-kehrwert', value: ratDiv(s0, rat(m.re)) },
      ],
      hint: T`Welche Spannung darf höchstens erreicht werden? Stelle $\sigma = \frac{F}{S_0}$ nach $F$ um.`,
      detailed: T`${sharp ? 'Ohne bleibende Verformung darf die Spannung höchstens die Streckgrenze erreichen' : 'Die Spannung darf höchstens die Dehngrenze erreichen'}: $F_\text{max} = ${Y} \cdot S_0 = ${m.re}${u('N/mm^2')} \cdot ${num(s0)}${u('mm^2')} ${eq(ratMul(fMax, rat(1000)))} ${num(ratMul(fMax, rat(1000)))}${u('N')} ${eq(fMax)} ${num(fMax)}${u('kN')}$.`,
      short: T`$F_\text{max} = ${Y} \cdot S_0 ${eq(fMax)} ${num(fMax)}${u('kN')}$`,
      established: T`F_\text{max} = ${Y} \cdot S_0 ${eq(fMax)} ${num(fMax)}${u('kN')}`,
    },
    focus,
  )
  if (!sharp)
    return {
      steps: [area.step, force],
      note: T`Ein Rundstab aus ${materialText(m.cls)} (${m.given}) hat den Durchmesser $d_0 = ${d}${u('mm')}$. Unter Zug soll die Spannung die Dehngrenze nicht überschreiten.`,
      form: `kraft:${m.cls}`,
      result: T`$F_\text{max} ${eq(fMax)} ${num(fMax)}${u('kN')}$`,
    }
  const strain = strainStep(rng, rat(m.re), m.e, focus)
  const longer = lengtheningStep(rng, strain.eps, l0, true, 'l', focus)
  return {
    steps: [area.step, force, strain.step, longer.step],
    note: T`Ein Rundstab aus ${materialText(m.cls)} (${m.given}) hat den Durchmesser $d_0 = ${d}${u('mm')}$ und die Länge $l_0 = ${num(l0)}${u('m')}$. Er soll sich unter Zug nicht bleibend verformen. Rechne für die Dehnung mit der Spannung $\sigma = ${Y}$, dem Ende der Hookeschen Geraden.`,
    form: `kraft:${m.cls}`,
    result: T`$F_\text{max} ${eq(fMax)} ${num(fMax)}${u('kN')}$, $\Delta l ${eq(longer.dl)} ${num(longer.dl)}${u('mm')}$`,
  }
}

function examDiameter(rng: Rng, focus?: string): { steps: GuidedStep[]; note: string; form: string; result: string } {
  const m = examMaterial(rng)
  const fKn = rat(rng.pick([5, 8, 10, 12, 15, 20, 25, 30, 40, 50, 60, 80]))
  const fN = ratMul(fKn, rat(1000))
  const sMin = ratDiv(fN, rat(m.re))
  const Y = yieldSymbol(m.cls)
  const areaStepX = numberStep(
    rng,
    {
      id: 'querschnitt',
      title: 'Kleinster Querschnitt',
      question: T`Wie groß muss der Querschnitt mindestens sein? Gib $S_\text{min}$ in $\mathrm{mm^2}$ an.`,
      value: sMin,
      unit: 'mm^2',
      wrong: [
        { rule: 'wk-zv-rm-statt-re', value: ratDiv(fN, rat(m.rm)) },
        { rule: 'wk-zv-kn', value: ratDiv(fKn, rat(m.re)) },
        { rule: 'wk-zv-kehrwert', value: ratDiv(rat(m.re), fN) },
      ],
      hint: T`Die Spannung darf höchstens die Streckgrenze erreichen. Stelle $\sigma = \frac{F}{S_0}$ nach $S_0$ um.`,
      detailed: T`$S_\text{min} = \frac{F}{${Y}} = \frac{${num(fN)}${u('N')}}{${m.re}${u('N/mm^2')}} ${eq(sMin)} ${num(sMin)}${u('mm^2')}$.`,
      short: T`$S_\text{min} = \frac{F}{${Y}} ${eq(sMin)} ${num(sMin)}${u('mm^2')}$`,
      established: T`S_\text{min} = \frac{F}{${Y}} ${eq(sMin)} ${num(sMin)}${u('mm^2')}`,
    },
    focus,
  )
  const dMin = sqrt(ratDiv(ratMul(rat(4), sMin), PI))
  const diameter = numberStep(
    rng,
    {
      id: 'durchmesser',
      title: 'Kleinster Durchmesser',
      question: T`Welchen Durchmesser muss der Rundstab mindestens haben? Gib $d_\text{min}$ in $\mathrm{mm}$ an.`,
      value: dMin,
      unit: 'mm',
      wrong: [
        { rule: 'wk-zv-wurzel-vergessen', value: ratDiv(ratMul(rat(4), sMin), PI) },
        { rule: 'wk-zv-kreis-radius', value: sqrt(ratDiv(sMin, PI)) },
        { rule: 'wk-zv-kreis-umfang', value: ratDiv(sMin, PI) },
      ],
      hint: T`Stelle $S_0 = \frac{\pi d_0^2}{4}$ nach $d_0$ um.`,
      detailed: T`$d_\text{min} = \sqrt{\frac{4\,S_\text{min}}{\pi}} = \sqrt{\frac{4 \cdot ${num(sMin)}${u('mm^2')}}{\pi}} \approx ${num(dMin)}${u('mm')}$.`,
      short: T`$d_\text{min} = \sqrt{\frac{4\,S_\text{min}}{\pi}} \approx ${num(dMin)}${u('mm')}$`,
      established: T`d_\text{min} = \sqrt{\frac{4\,S_\text{min}}{\pi}} \approx ${num(dMin)}${u('mm')}`,
    },
    focus,
  )
  if (m.cls !== 'baustahl')
    return {
      steps: [areaStepX, diameter],
      note: T`Ein Rundstab aus ${materialText(m.cls)} (${m.given}) soll die Zugkraft $F = ${num(fKn)}${u('kN')}$ tragen; die Spannung darf dabei die Dehngrenze nicht überschreiten.`,
      form: `durchmesser:${m.cls}`,
      result: T`$d_\text{min} \approx ${num(dMin)}${u('mm')}$`,
    }
  const strain = strainStep(rng, rat(m.re), m.e, focus)
  return {
    steps: [areaStepX, diameter, strain.step],
    note: T`Ein Rundstab aus ${materialText(m.cls)} (${m.given}) soll die Zugkraft $F = ${num(fKn)}${u('kN')}$ tragen, ohne sich bleibend zu verformen. Für die Dehnung: Rechne mit der Spannung $\sigma = ${Y}$, dem Ende der Hookeschen Geraden, also mit dem kleinsten Durchmesser.`,
    form: `durchmesser:${m.cls}`,
    result: T`$d_\text{min} \approx ${num(dMin)}${u('mm')}$`,
  }
}

// ---------------------------------------------------------------- Aufgabe

type Built = { steps: GuidedStep[]; note: string; form: string; result: string }
const SUBS: Readonly<Partial<Record<Level, readonly string[]>>> = { 1: ['spannung', 'dehnung', 'hooke'], 2: ['rund', 'verlaengerung'], 3: ['stab', 'kraft', 'durchmesser'] }
const build = (sub: string, rng: Rng, focus?: string): Built | null =>
  sub === 'spannung'
    ? simpleStress(rng, focus)
    : sub === 'dehnung'
      ? simpleStrain(rng, focus)
      : sub === 'hooke'
        ? simpleHooke(rng, focus)
        : sub === 'rund'
          ? roundStress(rng, focus)
          : sub === 'verlaengerung'
            ? lengthening(rng, focus)
            : sub === 'stab'
              ? examRod(rng, focus)
              : sub === 'kraft'
                ? examForce(rng, focus)
                : examDiameter(rng, focus)

const INSTRUCTIONS: Readonly<Record<string, string>> = {
  spannung: 'Berechne die Spannung',
  dehnung: 'Berechne die Dehnung',
  hooke: 'Rechne mit dem Hookeschen Gesetz',
  rund: 'Berechne die Spannung in der Rundprobe',
  verlaengerung: 'Berechne Dehnung und Verlängerung',
  stab: 'Prüfe den Stab und rechne',
  kraft: 'Berechne die größte Kraft und die Verlängerung',
  durchmesser: 'Lege den Durchmesser aus',
}

function hookeTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): WkCalc | null {
  for (let attempt = 0; attempt < (focus ? 80 : 12); attempt++) {
    const subs = SUBS[level] ?? []
    if (subs.length === 0) return null
    const kind = sub && subs.includes(sub) ? sub : rng.pick(subs)
    const built = build(kind, rng, focus)
    if (!built || built.steps.some((x) => x.choices.length < 3)) continue
    if (focus && !built.steps.some((x) => x.choices.some((c) => c.errorRuleId === focus)) && attempt < 79) continue
    return {
      task: {
        ref,
        instruction: INSTRUCTIONS[kind],
        note: built.note,
        steps: built.steps,
        cards: HOOKE,
        resultText: built.result,
      },
      form: `zv-hooke:${level}:${built.form}`,
      substance: kind,
    }
  }
  return null
}

export const ZUG_HOOKE_RULES: readonly string[] = [
  'wk-zv-vergleich',
  'wk-zv-kn',
  'wk-zv-kehrwert',
  'wk-zv-produkt',
  'wk-zv-kreis-ohne-4',
  'wk-zv-kreis-umfang',
  'wk-zv-kreis-radius',
  'wk-zv-dehnung-zahl',
  'wk-zv-dehnung-kehrwert',
  'wk-zv-neue-laenge',
  'wk-zv-e-gpa',
  'wk-zv-dehnung-prozent',
  'wk-zv-hooke-kehrwert',
  'wk-zv-m-mm',
  'wk-zv-rm-statt-re',
  'wk-zv-wurzel-vergessen',
  'wk-zv-elastisch-rm',
  'wk-zv-e-festigkeit',
]

export const ZUG_HOOKE_GENERATORS: readonly WkGenerator[] = [
  {
    kind: 'zv-hooke',
    part: 'hooke',
    weights: { 1: 1, 2: 1, 3: 1 },
    errors: ZUG_HOOKE_RULES,
    generate: (level, rng, ref, focus) => hookeTask(level, rng, ref, focus),
    example: (level, rng, sub) => hookeTask(level, rng, { level, seed: 1 }, undefined, sub),
  },
]
