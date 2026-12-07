import type { GuidedStep } from '../../guided/types.ts'
import { type Rational, rat, ratAdd, ratCmp, ratDiv, ratMul, ratSub, ratToNumber } from '../../rational.ts'
import type { Rng } from '../../random/rng.ts'
import type { Level, TaskRef } from '../../tasks/taskNumber.ts'
import { conductorFigureId, conductorPairId, wallFigureId, wallPairId } from '../propertySketches.ts'
import { CARDS, LORENZ, T, U, type WkCalcOrNull, dec, decLatex, degree, giv, givUnit, kennwert, nameOf, num, numberStep, rel, shown, signedPercent, toPercent, withUnit } from './ekShared.ts'
import type { WkGenerator } from './shared.ts'

// Rechnungen „Elektrische Leitfähigkeit“ und „Wärmeleitung“ im Thema „Eigenschaften und Kennwerte“ (M5 Schritt 5a-2;
// Rechenschemata 3, 4 und 5 in docs/WERKSTOFFKUNDE.md, Kapitel 2 Teil 1). Kennwerte aus der Tabelle (materials.ts), jede
// Aufgabe nennt sie. Bilder „Leiter“ und „Wand“ unter der ersten Frage, mit den ausgerechneten Werten beim Ergebnis.
// - ek-widerstand: G R = ρ_el · l / A; V mit Durchmesser (erst der Querschnitt) oder rückwärts den Querschnitt
// - ek-leiter: K Leiterwechsel bei gleicher Länge und gleichem Widerstand: neuer Querschnitt, Änderung in %, Masse in %
// - ek-wand: G Wärme in SI-Einheiten; V Wärmestrom, dann Wärme in einer Zeit; K Dicke rückwärts oder zwei Wände vergleichen
// - ek-wiedemann: K λ = L · κ · T vorwärts (λ aus ρ_el) und rückwärts (ρ_el aus λ); nur Cu, Al, Mg, Ag, Au (Regeln §3),
//   rückwärts ohne Al (dort weicht die Formel mehr als 15 % von der Tabelle ab)

const PI = rat(314159265358979n, 100000000000000n)
const MICRO = rat(1, 1_000_000)
const THOUSAND = rat(1000)
const rhoEl = (id: string) => kennwert(id, 'rhoEl')
const density = (id: string) => kennwert(id, 'density')
const lambdaOf = (id: string) => kennwert(id, 'lambda')
const rhoElTex = (id: string) => T`\rho_\text{el} = ${givUnit(rhoEl(id), U.rhoEl)}`
const densityTex = (id: string) => T`\rho = ${givUnit(density(id), U.gcm3)}`
const lambdaTex = (id: string) => T`\lambda = ${givUnit(lambdaOf(id), U.lambda)}`
const ohm = (r: Rational) => withUnit(r, U.ohm)
const mm2 = (r: Rational) => withUnit(r, U.mm2)
const kelvinTex = (k: Rational) => T`${giv(k)}\,\mathrm{K}`
// Länge in m als Dezimalzahl (0,004 m statt 4 · 10⁻³ m)
const metersTex = (r: Rational) => T`${decLatex(r)}\,${U.m}`

type Thing = { readonly id: string; readonly text: string }

// ---------------------------------------------------------------- ek-widerstand

const CL = CARDS.leiter
const R_LENGTHS = ['2', '3', '8', '10', '12', '15', '25', '30', '40', '50', '80', '120']
const R_AREAS = ['0,5', '0,75', '1', '1,5', '2,5', '4', '6', '10', '16', '25']
// Leiter mit den Metallen, aus denen es so etwas wirklich gibt (keine Stromschiene aus Chrom, keine Zuleitung aus Blei)
type Conductor = Thing & { readonly metals: readonly string[] }
const R_THINGS: readonly Conductor[] = [
  { id: 'draht', text: 'Ein Draht', metals: ['Cu', 'Al', 'Ag', 'Au', 'Fe', 'Ni', 'W', 'Pb', 'Sn'] },
  { id: 'ader', text: 'Eine Ader eines Kabels', metals: ['Cu', 'Al'] },
  { id: 'zuleitung', text: 'Eine Zuleitung', metals: ['Cu', 'Al'] },
  { id: 'band', text: 'Ein Metallband', metals: ['Cu', 'Al', 'Fe', 'Ni', 'Zn', 'Sn', 'Mg'] },
  { id: 'schiene', text: 'Eine Stromschiene', metals: ['Cu', 'Al'] },
]
// Leiter und Metall; allowed: nur diese Metalle (Leiter ohne passendes Metall fallen weg)
function pickConductor(rng: Rng, allowed?: readonly string[]): readonly [Conductor, string] {
  const things = R_THINGS.filter((t) => !allowed || t.metals.some((m) => allowed.includes(m)))
  const thing = rng.pick(things)
  return [thing, rng.pick(thing.metals.filter((m) => !allowed || allowed.includes(m)))]
}

// Widerstand R = ρ_el · l / A (l in m, A in mm²); extra: weitere falsche Werte
function resistanceStep(rng: Rng, id: string, lM: Rational, area: Rational, areaTex: string, extra: readonly { rule: string; value: Rational }[], focus?: string, figure?: string): GuidedStep {
  const r = ratDiv(ratMul(rhoEl(id), lM), area)
  return numberStep(
    rng,
    {
      id: 'r',
      title: 'Widerstand',
      question: T`Wie groß ist der Widerstand $R$ des Leiters?`,
      correct: r,
      latex: ohm,
      wrongs: [{ rule: 'wk-ek-r-kehrwert', value: ratDiv(area, ratMul(rhoEl(id), lM)) }, ...extra],
      hint: T`$R = \rho_\text{el} \cdot \frac{l}{A}$: Ein langer Leiter hat mehr Widerstand, ein dicker weniger. Mit $\rho_\text{el}$ in $\Omega\,\mathrm{mm^2/m}$ gehört $l$ in Meter und $A$ in $\mathrm{mm^2}$.`,
      detailed: T`$R = \rho_\text{el} \cdot \frac{l}{A} = ${giv(rhoEl(id))}\,\Omega\,\mathrm{mm^2/m} \cdot \frac{${givUnit(lM, U.m)}}{${areaTex}} ${rel(r)} ${ohm(r)}$. Meter und Quadratmillimeter kürzen sich weg, es bleibt Ohm.`,
      short: T`$R = \rho_\text{el} \cdot \frac{l}{A} ${rel(r)} ${ohm(r)}$`,
      established: T`R = \rho_\text{el} \cdot \frac{l}{A} ${rel(r)} ${ohm(r)}`,
      cards: CL,
      ...(figure ? { figure } : {}),
    },
    focus,
  )
}

function resistanceG(level: Level, rng: Rng, ref: TaskRef, focus?: string): WkCalcOrNull {
  const [thing, id] = pickConductor(rng)
  const l = dec(rng.pick(R_LENGTHS))
  const a = dec(rng.pick(R_AREAS))
  const r = ratDiv(ratMul(rhoEl(id), l), a)
  if (ratToNumber(r) < 0.01 || ratToNumber(r) > 1000) return null
  const figure = conductorFigureId(id, { l: ratToNumber(l), a: ratToNumber(a), r: '?' })
  const step = resistanceStep(
    rng,
    id,
    l,
    a,
    givUnit(a, U.mm2),
    [
      { rule: 'wk-ek-r-produkt', value: ratMul(ratMul(rhoEl(id), l), a) },
      { rule: 'wk-ek-r-vertauscht', value: ratDiv(ratMul(rhoEl(id), a), l) },
    ],
    focus,
    figure,
  )
  if (step.choices.length < 3) return null
  return {
    task: {
      ref,
      instruction: 'Berechne den Widerstand',
      note: T`${thing.text} aus ${nameOf(id)} ist $l = ${givUnit(l, U.m)}$ lang und hat den Querschnitt $A = ${givUnit(a, U.mm2)}$. Aus der Kennwerttabelle: $${rhoElTex(id)}$.`,
      functionLatex: T`l = ${givUnit(l, U.m)}, \quad A = ${givUnit(a, U.mm2)}, \quad ${rhoElTex(id)}`,
      steps: [step],
      cards: CL,
      resultLatex: T`R ${rel(r)} ${ohm(r)}`,
      resultFigure: conductorFigureId(id, { l: ratToNumber(l), a: ratToNumber(a), r: '?' }, true),
    },
    form: `ek-widerstand:${level}:r:${thing.id}`,
    substance: id,
  }
}

// V: runder Draht mit Durchmesser (Länge in m oder km), erst der Querschnitt, dann der Widerstand
const D_VALUES = ['0,5', '0,8', '1,2', '1,5', '2', '2,5', '3']
const D_LENGTHS = { m: ['15', '30', '45', '60', '150', '250'], km: ['0,5', '1,2', '2', '3,5'] }

function diameterV(level: Level, rng: Rng, ref: TaskRef, focus?: string): WkCalcOrNull {
  const unit = rng.pick(['m', 'm', 'km'] as const)
  // kilometerlang leiten nur Drähte aus Kupfer und Aluminium den Strom
  const id = rng.pick(unit === 'km' ? ['Cu', 'Al'] : ['Cu', 'Al', 'Fe', 'Ag', 'Ni', 'Zn'])
  const d = dec(rng.pick(D_VALUES))
  const lGiven = dec(rng.pick(D_LENGTHS[unit]))
  const lM = unit === 'km' ? ratMul(lGiven, THOUSAND) : lGiven
  const area = ratDiv(ratMul(PI, ratMul(d, d)), rat(4))
  const r = ratDiv(ratMul(rhoEl(id), lM), area)
  if (ratToNumber(r) < 0.01 || ratToNumber(r) > 1000) return null
  const lTex = givUnit(lGiven, unit === 'km' ? U.km : U.m)
  const figure = conductorFigureId(id, { l: ratToNumber(lM), d: ratToNumber(d), r: '?' })
  const steps = [
    numberStep(
      rng,
      {
        id: 'querschnitt',
        title: 'Querschnitt',
        question: T`Wie groß ist der Querschnitt $A$ des Drahts?`,
        correct: area,
        latex: mm2,
        wrongs: [
          { rule: 'wk-ek-kreis-durchmesser', value: ratMul(PI, ratMul(d, d)) },
          { rule: 'wk-ek-kreis-umfang', value: ratMul(PI, d) },
        ],
        hint: T`Kreisfläche aus dem Durchmesser: $A = \frac{\pi}{4} \cdot d^2$.`,
        detailed: T`$A = \frac{\pi}{4} \cdot d^2 = \frac{\pi}{4} \cdot (${givUnit(d, U.mm)})^2 ${rel(area)} ${mm2(area)}$.`,
        short: T`$A = \frac{\pi}{4} \cdot d^2 ${rel(area)} ${mm2(area)}$`,
        established: T`A = \frac{\pi}{4} \cdot d^2 ${rel(area)} ${mm2(area)}`,
        cards: CL,
        figure,
      },
      focus,
    ),
    resistanceStep(
      rng,
      id,
      lM,
      area,
      mm2(area),
      [
        { rule: 'wk-ek-r-dichte', value: ratDiv(ratMul(density(id), lM), area) },
        unit === 'km' ? { rule: 'wk-ek-r-einheit', value: ratDiv(ratMul(rhoEl(id), lGiven), area) } : { rule: 'wk-ek-r-produkt', value: ratMul(ratMul(rhoEl(id), lM), area) },
      ],
      focus,
    ),
  ]
  if (steps.some((s) => s.choices.length < 3)) return null
  return {
    task: {
      ref,
      instruction: 'Widerstand eines runden Drahts',
      note: T`Ein runder Draht aus ${nameOf(id)} hat den Durchmesser $d = ${givUnit(d, U.mm)}$ und ist $l = ${lTex}$ lang. Aus der Kennwerttabelle: $${rhoElTex(id)}$, $${densityTex(id)}$.`,
      functionLatex: T`d = ${givUnit(d, U.mm)}, \quad l = ${lTex}, \quad ${rhoElTex(id)}, \quad ${densityTex(id)}`,
      steps,
      cards: CL,
      resultLatex: T`A ${rel(area)} ${mm2(area)}, \quad R ${rel(r)} ${ohm(r)}`,
      resultFigure: conductorFigureId(id, { l: ratToNumber(lM), d: ratToNumber(d), r: '?' }, true),
    },
    form: `ek-widerstand:${level}:durchmesser:${unit}`,
    substance: id,
  }
}

// V rückwärts: Welcher Querschnitt ergibt höchstens den Widerstand R?
const R_TARGETS = ['0,15', '0,2', '0,25', '0,4', '0,5', '0,8', '1,2', '1,5', '2,4', '3']

function areaV(level: Level, rng: Rng, ref: TaskRef, focus?: string): WkCalcOrNull {
  const [thing, id] = pickConductor(rng, ['Cu', 'Al', 'Fe', 'Ag', 'Zn', 'Mg'])
  const l = dec(rng.pick([...R_LENGTHS, '60', '75']))
  const r = dec(rng.pick(R_TARGETS))
  const a = ratDiv(ratMul(rhoEl(id), l), r)
  if (ratToNumber(a) < 0.3 || ratToNumber(a) > 60) return null
  const figure = conductorFigureId(id, { l: ratToNumber(l), a: '?', r: ratToNumber(r) })
  const step = numberStep(
    rng,
    {
      id: 'querschnitt',
      title: 'Querschnitt',
      question: T`Welchen Querschnitt $A$ muss der Leiter haben?`,
      correct: a,
      latex: mm2,
      wrongs: [
        { rule: 'wk-ek-r-umgestellt', value: ratDiv(ratMul(r, l), rhoEl(id)) },
        { rule: 'wk-ek-r-umgestellt', value: ratDiv(ratMul(rhoEl(id), r), l) },
        { rule: 'wk-ek-r-dichte', value: ratDiv(ratMul(density(id), l), r) },
      ],
      hint: T`Stelle $R = \rho_\text{el} \cdot \frac{l}{A}$ nach $A$ um: Mit $A$ malnehmen, dann durch $R$ teilen.`,
      detailed: T`Aus $R = \rho_\text{el} \cdot \frac{l}{A}$ folgt $A = \frac{\rho_\text{el} \cdot l}{R} = \frac{${giv(rhoEl(id))}\,\Omega\,\mathrm{mm^2/m} \cdot ${givUnit(l, U.m)}}{${givUnit(r, U.ohm)}} ${rel(a)} ${mm2(a)}$.`,
      short: T`$A = \frac{\rho_\text{el} \cdot l}{R} ${rel(a)} ${mm2(a)}$`,
      established: T`A = \frac{\rho_\text{el} \cdot l}{R} ${rel(a)} ${mm2(a)}`,
      cards: CL,
      figure,
    },
    focus,
  )
  if (step.choices.length < 3) return null
  return {
    task: {
      ref,
      instruction: 'Querschnitt für einen Widerstand',
      note: T`${thing.text} aus ${nameOf(id)} soll $l = ${givUnit(l, U.m)}$ lang sein und den Widerstand $R = ${givUnit(r, U.ohm)}$ haben. Aus der Kennwerttabelle: $${rhoElTex(id)}$, $${densityTex(id)}$.`,
      functionLatex: T`l = ${givUnit(l, U.m)}, \quad R = ${givUnit(r, U.ohm)}, \quad ${rhoElTex(id)}, \quad ${densityTex(id)}`,
      steps: [step],
      cards: CL,
      resultLatex: T`A ${rel(a)} ${mm2(a)}`,
      resultFigure: conductorFigureId(id, { l: ratToNumber(l), a: '?', r: ratToNumber(r) }, true),
    },
    form: `ek-widerstand:${level}:querschnitt:${thing.id}`,
    substance: id,
  }
}

const R_SUBS = ['durchmesser', 'querschnitt'] as const
function resistanceV(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): WkCalcOrNull {
  const kind = R_SUBS.find((k) => k === sub) ?? rng.pick(R_SUBS)
  return kind === 'durchmesser' ? diameterV(level, rng, ref, focus) : areaV(level, rng, ref, focus)
}

// ---------------------------------------------------------------- ek-leiter (K)

// Leiter, Wechsel von Metall zu Metall, wie es sie wirklich gibt (Kupfer und Aluminium in Leitungen und Schienen, Silber
// und Gold an Kontakten; Stahl leitet in Seilen nicht den Strom, er trägt nur), und passende Querschnitte in mm²
type SwapThing = Thing & { readonly pairs: readonly (readonly [string, string])[]; readonly areas: readonly string[] }
const SWAP_THINGS: readonly SwapThing[] = [
  { id: 'zuleitung', text: 'eine Zuleitung', pairs: [['Cu', 'Al'], ['Al', 'Cu']], areas: ['1,5', '2,5', '4', '6', '10', '16', '25', '35', '50', '70'] },
  { id: 'freileitung', text: 'ein Seil einer Freileitung', pairs: [['Cu', 'Al'], ['Al', 'Cu']], areas: ['16', '25', '35', '50', '70'] },
  { id: 'schiene', text: 'eine Stromschiene', pairs: [['Cu', 'Al'], ['Al', 'Cu']], areas: ['25', '35', '50', '70'] },
  { id: 'kabel', text: 'die Ader eines Kabels', pairs: [['Cu', 'Al'], ['Al', 'Cu']], areas: ['1,5', '2,5', '4', '6', '10', '16', '25', '35'] },
  { id: 'kontakt', text: 'einen Kontaktstreifen', pairs: [['Cu', 'Ag'], ['Ag', 'Cu'], ['Au', 'Cu'], ['Au', 'Ag'], ['Ag', 'Au']], areas: ['0,5', '0,75', '1', '1,5', '2,5'] },
]

function swapK(level: Level, rng: Rng, ref: TaskRef, focus?: string): WkCalcOrNull {
  const thing = rng.pick(SWAP_THINGS)
  const [from, to] = rng.pick(thing.pairs)
  const aOld = dec(rng.pick(thing.areas))
  const ratio = ratDiv(rhoEl(to), rhoEl(from))
  const aNew = ratMul(aOld, ratio)
  const change = toPercent(ratSub(ratio, rat(1)))
  const massRatio = ratMul(ratio, ratDiv(density(to), density(from)))
  const massChange = toPercent(ratSub(massRatio, rat(1)))
  const pct = signedPercent
  const [sf, st] = [T`\text{${from}}`, T`\text{${to}}`]
  const figure = conductorPairId(from, to, ratToNumber(aOld))
  const steps = [
    numberStep(
      rng,
      {
        id: 'querschnitt',
        title: 'Neuer Querschnitt',
        question: T`Welchen Querschnitt braucht der Leiter aus ${nameOf(to)}?`,
        correct: aNew,
        latex: mm2,
        wrongs: [
          { rule: 'wk-ek-leiter-umgedreht', value: ratDiv(aOld, ratio) },
          { rule: 'wk-ek-leiter-dichte', value: ratMul(aOld, ratDiv(density(to), density(from))) },
          { rule: 'wk-ek-leiter-gleich', value: aOld },
        ],
        hint: T`Gleiche Länge, gleicher Widerstand: $\frac{\rho_\text{el}}{A}$ muss gleich bleiben. Leitet der neue Werkstoff schlechter, muss der Leiter dicker werden.`,
        detailed: T`Aus $\rho_{\text{el},${sf}} \cdot \frac{l}{A_${sf}} = \rho_{\text{el},${st}} \cdot \frac{l}{A_${st}}$ folgt $A_${st} = A_${sf} \cdot \frac{\rho_{\text{el},${st}}}{\rho_{\text{el},${sf}}} = ${givUnit(aOld, U.mm2)} \cdot \frac{${giv(rhoEl(to))}}{${giv(rhoEl(from))}} ${rel(aNew)} ${mm2(aNew)}$.`,
        short: T`$A_${st} = A_${sf} \cdot \frac{\rho_{\text{el},${st}}}{\rho_{\text{el},${sf}}} ${rel(aNew)} ${mm2(aNew)}$`,
        established: T`A_${st} = A_${sf} \cdot \frac{\rho_{\text{el},${st}}}{\rho_{\text{el},${sf}}} ${rel(aNew)} ${mm2(aNew)}`,
        cards: CL,
        figure,
      },
      focus,
    ),
    numberStep(
      rng,
      {
        id: 'aenderung',
        title: 'Änderung des Querschnitts',
        question: 'Um wie viel Prozent ändert sich der Querschnitt (mit Vorzeichen)?',
        correct: change,
        latex: pct,
        wrongs: [
          { rule: 'wk-ek-leiter-faktor', value: toPercent(ratio) },
          { rule: 'wk-ek-ersparnis-bezug-neu', value: toPercent(ratDiv(ratSub(aNew, aOld), aNew)) },
          { rule: 'wk-ek-leiter-umgedreht', value: toPercent(ratSub(ratDiv(rat(1), ratio), rat(1))) },
        ],
        hint: T`Eine Änderung in Prozent bezieht sich auf den alten Wert: $\frac{\text{neu} - \text{alt}}{\text{alt}}$.`,
        detailed: T`$\frac{A_${st} - A_${sf}}{A_${sf}} = \frac{\rho_{\text{el},${st}}}{\rho_{\text{el},${sf}}} - 1 ${rel(change)} ${pct(change)}$.`,
        short: T`$\frac{A_${st} - A_${sf}}{A_${sf}} ${rel(change)} ${pct(change)}$`,
        established: T`\frac{A_${st} - A_${sf}}{A_${sf}} ${rel(change)} ${pct(change)}`,
        cards: CL,
      },
      focus,
    ),
    numberStep(
      rng,
      {
        id: 'masse',
        title: 'Änderung der Masse',
        question: 'Um wie viel Prozent ändert sich die Masse des Leiters (mit Vorzeichen)?',
        correct: massChange,
        latex: pct,
        wrongs: [
          { rule: 'wk-ek-leiter-nur-dichte', value: toPercent(ratSub(ratDiv(density(to), density(from)), rat(1))) },
          { rule: 'wk-ek-ersparnis-bezug-neu', value: toPercent(ratDiv(ratSub(massRatio, rat(1)), massRatio)) },
          { rule: 'wk-ek-leiter-faktor', value: toPercent(massRatio) },
        ],
        hint: T`$m = \rho \cdot A \cdot l$ mit der Dichte $\rho$: Bei gleicher Länge zählen Dichte und Querschnitt.`,
        detailed: T`$\frac{m_${st}}{m_${sf}} = \frac{\rho_${st} \cdot A_${st}}{\rho_${sf} \cdot A_${sf}} = \frac{${giv(density(to))}}{${giv(density(from))}} \cdot ${num(ratio)} ${rel(massRatio)} ${num(massRatio)}$, also eine Änderung um $${pct(massChange)}$.`,
        short: T`$\frac{m_${st}}{m_${sf}} - 1 ${rel(massChange)} ${pct(massChange)}$`,
        established: T`\frac{m_${st} - m_${sf}}{m_${sf}} ${rel(massChange)} ${pct(massChange)}`,
        cards: CL,
      },
      focus,
    ),
  ]
  if (steps.some((s) => s.choices.length < 3)) return null
  const lighter = ratCmp(massRatio, rat(1)) < 0
  return {
    task: {
      ref,
      instruction: 'Leiter aus einem anderen Metall',
      note: T`Für ${thing.text} aus ${nameOf(from)} mit dem Querschnitt $A_${sf} = ${givUnit(aOld, U.mm2)}$ soll ${nameOf(to)} genommen werden, gleich lang und mit demselben Widerstand. Aus der Kennwerttabelle: $\rho_{\text{el},${sf}} = ${givUnit(rhoEl(from), U.rhoEl)}$, $\rho_{\text{el},${st}} = ${givUnit(rhoEl(to), U.rhoEl)}$, Dichten $\rho_${sf} = ${givUnit(density(from), U.gcm3)}$, $\rho_${st} = ${givUnit(density(to), U.gcm3)}$.`,
      functionLatex: T`A_${sf} = ${givUnit(aOld, U.mm2)}, \quad \rho_{\text{el},${sf}} = ${givUnit(rhoEl(from), U.rhoEl)}, \quad \rho_{\text{el},${st}} = ${givUnit(rhoEl(to), U.rhoEl)}`,
      steps,
      cards: CL,
      resultLatex: T`A_${st} ${rel(aNew)} ${mm2(aNew)}, \quad \text{Querschnitt } ${pct(change)}, \quad \text{Masse } ${pct(massChange)}`,
      resultNote: lighter
        ? `Der Leiter aus ${nameOf(to)} wird ${ratCmp(ratio, rat(1)) > 0 ? 'dicker, aber trotzdem leichter' : 'dünner und leichter'}.`
        : `Der Leiter aus ${nameOf(to)} wird ${ratCmp(ratio, rat(1)) > 0 ? 'dicker und schwerer' : 'dünner, aber schwerer'}.`,
      resultFigure: conductorPairId(from, to, ratToNumber(aOld), true),
    },
    form: `ek-leiter:${level}:wechsel:${thing.id}`,
    substance: `${from}-${to}`,
  }
}

// ---------------------------------------------------------------- ek-wand

const CW = CARDS.waerme
type Wall = {
  readonly id: string
  readonly mat: string
  readonly text: string
  // für „Durch … gehen“
  readonly acc: string
  // Dicken in mm, Flächen in m², Temperaturen der Oberflächen innen und außen
  readonly thickness: readonly string[]
  readonly areas: readonly string[]
  temps(rng: Rng): readonly [number, number]
}
// Temperaturen der Oberflächen wie in Wirklichkeit (Fachprüfung 5a-2): Dünne Wände aus Glas, Kunststoff oder Keramik haben
// zwischen ihren beiden Oberflächen nur wenige Kelvin, den großen Unterschied zwischen Raum und Außenluft tragen die
// Luftschichten davor. Nur dicke, schlecht leitende Wände (Holztür) haben viele Kelvin. Kennwerte bei Raumtemperatur, darum
// keine heißen Öfen.
const WALLS: readonly Wall[] = [
  {
    id: 'fenster',
    mat: 'glas',
    text: 'Eine Scheibe',
    acc: 'eine Scheibe',
    thickness: ['4', '5', '6', '8'],
    areas: ['0,8', '1,2', '1,5', '2', '2,4'],
    temps: (rng) => {
      const inside = rng.int(6, 12)
      return [inside, inside - 1]
    },
  },
  { id: 'tuer', mat: 'holz', text: 'Eine Tür', acc: 'eine Tür', thickness: ['30', '36', '40', '45', '50', '60'], areas: ['1,8', '2', '2,1', '2,2'], temps: (rng) => [rng.int(15, 19), rng.pick([-8, -6, -4, -2, 3, 5])] },
  {
    id: 'tank',
    mat: 'pe',
    text: 'Die Wand eines Wassertanks',
    acc: 'die Wand eines Wassertanks',
    thickness: ['5', '6', '8', '10'],
    areas: ['0,5', '0,8', '1,2', '1,5'],
    temps: (rng) => {
      const inside = rng.int(8, 14)
      return [inside, inside + rng.pick([1, 2])]
    },
  },
  {
    id: 'abdeckung',
    mat: 'pvc',
    // liegt auf einem Becken mit warmem Wasser
    text: 'Eine Beckenabdeckung',
    acc: 'eine Beckenabdeckung',
    thickness: ['3', '4', '5', '6'],
    areas: ['0,3', '0,5', '0,6', '0,9'],
    temps: (rng) => {
      const inside = rng.pick([40, 45, 50, 55, 60])
      return [inside, inside - rng.pick([3, 4, 5, 6])]
    },
  },
  {
    id: 'waermetauscher',
    mat: 'al2o3',
    text: 'Die Wand eines Wärmetauscherrohrs',
    acc: 'die Wand eines Wärmetauscherrohrs',
    thickness: ['4', '5', '6', '8'],
    areas: ['0,05', '0,08', '0,12', '0,15'],
    temps: (rng) => {
      const inside = rng.pick([70, 75, 80, 85, 90])
      return [inside, inside - rng.pick([2, 3, 4, 5])]
    },
  },
  { id: 'topf', mat: 'edelstahl', text: 'Der Boden eines Kochtopfs', acc: 'den Boden eines Kochtopfs', thickness: ['3', '4', '5', '6'], areas: ['0,02', '0,025', '0,03', '0,035'], temps: (rng) => [100, rng.pick([102, 103, 104, 105, 106])] },
]

const watt = (r: Rational) => withUnit(r, U.W)
// Wärme in J, kJ oder MJ, so dass die Zahl unter 10 000 bleibt
type Energy = { readonly unit: string; readonly factor: Rational; readonly name: string }
const ENERGIES: readonly Energy[] = [
  { unit: U.J, factor: rat(1), name: 'J' },
  { unit: U.kJ, factor: rat(1000), name: 'kJ' },
  { unit: U.MJ, factor: rat(1_000_000), name: 'MJ' },
]
const energyFor = (q: Rational) => ENERGIES.find((e) => ratToNumber(ratDiv(q, e.factor)) < 10_000) ?? ENERGIES[2]
const energyLatex = (e: Energy) => (r: Rational) => withUnit(ratDiv(r, e.factor), e.unit)

// Situation einer Wand: Werkstoff, Temperaturen, Fläche, Dicke
type WallCase = { readonly wall: Wall; readonly id: string; readonly inside: number; readonly outside: number; readonly dT: Rational; readonly warm: number; readonly a: Rational; readonly xMm: Rational }
function wallCase(rng: Rng): WallCase {
  const wall = rng.pick(WALLS)
  const [inside, outside] = wall.temps(rng)
  return { wall, id: wall.mat, inside, outside, dT: rat(Math.abs(inside - outside)), warm: Math.max(inside, outside), a: dec(rng.pick(wall.areas)), xMm: dec(rng.pick(wall.thickness)) }
}
const sidesText = (c: WallCase) => T`Die Oberfläche hat innen $\vartheta_\text{i} = ${degree(c.inside)}$, außen $\vartheta_\text{a} = ${degree(c.outside)}$.`
const sidesLatex = (c: WallCase) => T`\vartheta_\text{i} = ${degree(c.inside)}, \quad \vartheta_\text{a} = ${degree(c.outside)}`
const deltaTText = (c: WallCase) => T`$\Delta T = ${kelvinTex(c.dT)}$ (Unterschied der beiden Seiten)`
// Wärmestrom Q/t = λ · A · ΔT / Δx in W (Δx in m)
const flowOf = (c: WallCase, xM: Rational) => ratDiv(ratMul(ratMul(lambdaOf(c.id), c.a), c.dT), xM)
const wallId = (c: WallCase, q: number | '?', x: number | '?' = ratToNumber(c.xMm), values = false) => wallFigureId(c.id, { x, inside: c.inside, outside: c.outside, a: ratToNumber(c.a), q }, values)

// G: alles in SI-Einheiten (Dicke in m, Zeit in s), gesucht die Wärme
const G_TIMES = ['20', '30', '45', '60', '90', '120', '300', '600', '900']

function wallG(level: Level, rng: Rng, ref: TaskRef, focus?: string): WkCalcOrNull {
  const c = wallCase(rng)
  const t = dec(rng.pick(G_TIMES))
  const xM = ratDiv(c.xMm, THOUSAND)
  const flow = flowOf(c, xM)
  const q = ratMul(flow, t)
  const e = energyFor(q)
  const latex = energyLatex(e)
  const lam = lambdaOf(c.id)
  const step = numberStep(
    rng,
    {
      id: 'waerme',
      title: 'Wärme',
      question: T`Wie viel Wärme $Q$ geht in dieser Zeit durch, in $\mathrm{${e.name}}$?`,
      correct: q,
      latex,
      wrongs: [
        { rule: 'wk-ek-wand-dicke-zaehler', value: ratMul(ratMul(ratMul(ratMul(lam, c.a), c.dT), t), xM) },
        { rule: 'wk-ek-wand-temperatur', value: ratMul(flowOf({ ...c, dT: rat(c.warm) }, xM), t) },
        { rule: 'wk-ek-wand-zeit-vergessen', value: flow },
      ],
      hint: T`$Q = \lambda \cdot A \cdot \frac{\Delta T}{\Delta x} \cdot t$. Die Wärme fließt wegen des Unterschieds der Temperaturen; eine dickere Wand lässt weniger durch.`,
      detailed: T`$\Delta T = ${kelvinTex(c.dT)}$. $Q = \lambda \cdot A \cdot \frac{\Delta T}{\Delta x} \cdot t = ${giv(lam)}\,\mathrm{\tfrac{W}{m\,K}} \cdot ${givUnit(c.a, U.m2)} \cdot \frac{${kelvinTex(c.dT)}}{${metersTex(xM)}} \cdot ${givUnit(t, U.s)} ${rel(ratDiv(q, e.factor))} ${latex(q)}$. Watt mal Sekunde ist Joule.`,
      short: T`$Q = \lambda \cdot A \cdot \frac{\Delta T}{\Delta x} \cdot t ${rel(ratDiv(q, e.factor))} ${latex(q)}$`,
      established: T`Q = \lambda \cdot A \cdot \frac{\Delta T}{\Delta x} \cdot t ${rel(ratDiv(q, e.factor))} ${latex(q)}`,
      cards: CW,
      figure: wallId(c, '?'),
    },
    focus,
  )
  if (step.choices.length < 3) return null
  return {
    task: {
      ref,
      instruction: 'Wärme durch eine Wand',
      note: T`${c.wall.text} aus ${nameOf(c.id)} ist $\Delta x = ${metersTex(xM)}$ dick und hat die Fläche $A = ${givUnit(c.a, U.m2)}$. ${sidesText(c)} Wie viel Wärme geht in $t = ${givUnit(t, U.s)}$ hindurch? Aus der Kennwerttabelle: $${lambdaTex(c.id)}$.`,
      functionLatex: T`\Delta x = ${metersTex(xM)}, \quad A = ${givUnit(c.a, U.m2)}, \quad ${sidesLatex(c)}, \quad t = ${givUnit(t, U.s)}, \quad ${lambdaTex(c.id)}`,
      steps: [step],
      cards: CW,
      resultLatex: T`Q ${rel(ratDiv(q, e.factor))} ${latex(q)}`,
      resultFigure: wallId(c, '?', undefined, true),
    },
    form: `ek-wand:${level}:waerme:${c.wall.id}:${e.name}`,
    substance: c.id,
  }
}

// Wärmestrom in W aus der Dicke in mm oder cm; falsche Werte: Dicke nicht in m, Temperatur, Dicke im Zähler, Vorzeichen
function flowStep(rng: Rng, c: WallCase, xGiven: Rational, xUnit: 'mm' | 'cm', focus?: string, figure?: string): GuidedStep {
  const toM = xUnit === 'mm' ? THOUSAND : rat(100)
  const xM = ratDiv(xGiven, toM)
  const flow = flowOf(c, xM)
  const lam = lambdaOf(c.id)
  const cold = c.inside < c.outside
  return numberStep(
    rng,
    {
      id: 'strom',
      title: 'Wärmestrom',
      question: T`Wie groß ist der Wärmestrom $Q/t$ durch die ganze Fläche?`,
      correct: flow,
      latex: watt,
      wrongs: [
        { rule: 'wk-ek-wand-dicke-einheit', value: flowOf(c, xGiven) },
        { rule: 'wk-ek-wand-temperatur', value: flowOf({ ...c, dT: rat(c.warm) }, xM) },
        { rule: 'wk-ek-wand-dicke-zaehler', value: ratMul(ratMul(ratMul(lam, c.a), c.dT), xM) },
        ...(cold ? [{ rule: 'wk-ek-wand-vorzeichen', value: ratMul(flow, rat(-1)) }] : []),
      ],
      hint: T`$\frac{Q}{t} = \lambda \cdot A \cdot \frac{\Delta T}{\Delta x}$ mit $\Delta x$ in Meter. Der Strom ist ein Betrag: Er fließt immer von warm nach kalt.`,
      detailed: T`$\Delta x = ${givUnit(xGiven, xUnit === 'mm' ? U.mm : U.cm)} = ${metersTex(xM)}$, ${deltaTText(c)}. $\frac{Q}{t} = \lambda \cdot A \cdot \frac{\Delta T}{\Delta x} = ${giv(lam)}\,\mathrm{\tfrac{W}{m\,K}} \cdot ${givUnit(c.a, U.m2)} \cdot \frac{${kelvinTex(c.dT)}}{${metersTex(xM)}} ${rel(flow)} ${watt(flow)}$.${cold ? ' Die Wärme fließt von außen nach innen.' : ''}`,
      short: T`$\frac{Q}{t} = \lambda \cdot A \cdot \frac{\Delta T}{\Delta x} ${rel(flow)} ${watt(flow)}$`,
      established: T`\frac{Q}{t} = \lambda \cdot A \cdot \frac{\Delta T}{\Delta x} ${rel(flow)} ${watt(flow)}`,
      cards: CW,
      ...(figure ? { figure } : {}),
    },
    focus,
  )
}

const V_TIMES = { min: ['5', '10', '15', '30', '45'], h: ['2', '3', '8', '12', '24'] }

function wallV(level: Level, rng: Rng, ref: TaskRef, focus?: string): WkCalcOrNull {
  const c = wallCase(rng)
  // Holz in cm, sonst in mm
  const xUnit = c.wall.mat === 'holz' ? 'cm' : 'mm'
  const xGiven = xUnit === 'cm' ? ratDiv(c.xMm, rat(10)) : c.xMm
  const tUnit = rng.pick(['min', 'h'] as const)
  const tGiven = dec(rng.pick(V_TIMES[tUnit]))
  const tS = ratMul(tGiven, rat(tUnit === 'min' ? 60 : 3600))
  const flow = flowOf(c, ratDiv(c.xMm, THOUSAND))
  const q = ratMul(flow, tS)
  const e = energyFor(q)
  if (e.name === 'J') return null
  const latex = energyLatex(e)
  const tTex = givUnit(tGiven, tUnit === 'min' ? U.min : U.h)
  const steps = [
    flowStep(rng, c, xGiven, xUnit, focus, wallId(c, '?')),
    numberStep(
      rng,
      {
        id: 'waerme',
        title: 'Wärme',
        question: T`Wie viel Wärme geht in $${tTex}$ durch, in $\mathrm{${e.name}}$?`,
        correct: q,
        latex,
        wrongs: [
          { rule: 'wk-ek-wand-zeit-einheit', value: ratMul(flow, tGiven) },
          { rule: 'wk-ek-wand-kilo', value: ratMul(q, THOUSAND) },
          { rule: 'wk-ek-wand-zeit-vergessen', value: flow },
        ],
        hint: T`$Q = \frac{Q}{t} \cdot t$. Watt ist Joule je Sekunde: Die Zeit gehört in Sekunden.`,
        detailed: T`$t = ${tTex} = ${givUnit(tS, U.s)}$, also $Q = \frac{Q}{t} \cdot t = ${watt(flow)} \cdot ${givUnit(tS, U.s)} ${rel(ratDiv(q, e.factor))} ${latex(q)}$.`,
        short: T`$Q = \frac{Q}{t} \cdot t ${rel(ratDiv(q, e.factor))} ${latex(q)}$`,
        established: T`Q = \frac{Q}{t} \cdot t ${rel(ratDiv(q, e.factor))} ${latex(q)}`,
        cards: CW,
      },
      focus,
    ),
  ]
  if (steps.some((s) => s.choices.length < 3)) return null
  const xTex = givUnit(xGiven, xUnit === 'mm' ? U.mm : U.cm)
  return {
    task: {
      ref,
      instruction: 'Wärmestrom durch eine Wand',
      note: T`${c.wall.text} aus ${nameOf(c.id)} ist $\Delta x = ${xTex}$ dick und hat die Fläche $A = ${givUnit(c.a, U.m2)}$. ${sidesText(c)} Aus der Kennwerttabelle: $${lambdaTex(c.id)}$.`,
      functionLatex: T`\Delta x = ${xTex}, \quad A = ${givUnit(c.a, U.m2)}, \quad ${sidesLatex(c)}, \quad ${lambdaTex(c.id)}`,
      steps,
      cards: CW,
      resultLatex: T`\frac{Q}{t} ${rel(flow)} ${watt(flow)}, \quad Q ${rel(ratDiv(q, e.factor))} ${latex(q)}`,
      resultFigure: wallId(c, '?', undefined, true),
    },
    form: `ek-wand:${level}:strom:${c.wall.id}:${tUnit}`,
    substance: c.id,
  }
}

// K rückwärts: gemessene Wärme in einer Zeit, gesucht die Dicke
function thicknessK(level: Level, rng: Rng, ref: TaskRef, focus?: string): WkCalcOrNull {
  const c = wallCase(rng)
  const tUnit = rng.pick(['min', 'h'] as const)
  const tGiven = dec(rng.pick(V_TIMES[tUnit]))
  const tS = ratMul(tGiven, rat(tUnit === 'min' ? 60 : 3600))
  // Die Aufgabe nennt Q gerundet; daraus rechnet die Engine weiter
  const exactQ = ratMul(flowOf(c, ratDiv(c.xMm, THOUSAND)), tS)
  const e = energyFor(exactQ)
  if (e.name === 'J') return null
  const qGiven = shown(ratDiv(exactQ, e.factor))
  const q = ratMul(qGiven, e.factor)
  const flow = ratDiv(q, tS)
  const lam = lambdaOf(c.id)
  const xMm = ratMul(ratDiv(ratMul(ratMul(lam, c.a), c.dT), flow), THOUSAND)
  const mm = (r: Rational) => withUnit(r, U.mm)
  const tTex = givUnit(tGiven, tUnit === 'min' ? U.min : U.h)
  const qTex = T`${giv(qGiven)}\,${e.unit}`
  const steps = [
    numberStep(
      rng,
      {
        id: 'strom',
        title: 'Wärmestrom',
        question: T`Wie groß ist der Wärmestrom $Q/t$ in $\mathrm{W}$?`,
        correct: flow,
        latex: watt,
        wrongs: [
          { rule: 'wk-ek-wand-zeit-einheit', value: ratDiv(q, tGiven) },
          // ein Faktor 1000 fehlt (kJ als J, bei MJ nur bis kJ umgerechnet), wie der Text des Fehlers sagt
          { rule: 'wk-ek-wand-kilo', value: ratDiv(ratDiv(q, THOUSAND), tS) },
        ],
        hint: T`Watt ist Joule je Sekunde: $Q$ in Joule, $t$ in Sekunden.`,
        detailed: T`$Q = ${qTex} = ${givUnit(q, U.J)}$, $t = ${tTex} = ${givUnit(tS, U.s)}$, also $\frac{Q}{t} ${rel(flow)} ${watt(flow)}$.`,
        short: T`$\frac{Q}{t} ${rel(flow)} ${watt(flow)}$`,
        established: T`\frac{Q}{t} ${rel(flow)} ${watt(flow)}`,
        // ohne Bild: Es zeigte den gesuchten Wärmestrom schon an (Fachprüfung 5a-2); das Bild kommt mit dem Schritt „Dicke“
        cards: CW,
      },
      focus,
    ),
    numberStep(
      rng,
      {
        id: 'dicke',
        title: 'Dicke',
        question: T`Wie groß ist die Dicke $\Delta x$, in $\mathrm{mm}$?`,
        correct: xMm,
        latex: mm,
        wrongs: [
          { rule: 'wk-ek-wand-kehrwert', value: ratMul(ratDiv(flow, ratMul(ratMul(lam, c.a), c.dT)), THOUSAND) },
          { rule: 'wk-ek-wand-dicke-einheit', value: ratDiv(xMm, THOUSAND) },
          { rule: 'wk-ek-wand-temperatur', value: ratMul(ratDiv(ratMul(ratMul(lam, c.a), rat(c.warm)), flow), THOUSAND) },
        ],
        hint: T`Stelle $\frac{Q}{t} = \lambda \cdot A \cdot \frac{\Delta T}{\Delta x}$ nach $\Delta x$ um. Heraus kommt Meter.`,
        detailed: T`${deltaTText(c)}. $\Delta x = \frac{\lambda \cdot A \cdot \Delta T}{Q/t} = \frac{${giv(lam)}\,\mathrm{\tfrac{W}{m\,K}} \cdot ${givUnit(c.a, U.m2)} \cdot ${kelvinTex(c.dT)}}{${watt(flow)}} ${rel(xMm)} ${metersTex(shown(ratDiv(xMm, THOUSAND)))} = ${mm(xMm)}$.`,
        short: T`$\Delta x = \frac{\lambda \cdot A \cdot \Delta T}{Q/t} ${rel(xMm)} ${mm(xMm)}$`,
        established: T`\Delta x = \frac{\lambda \cdot A \cdot \Delta T}{Q/t} ${rel(xMm)} ${mm(xMm)}`,
        cards: CW,
        figure: wallId(c, ratToNumber(shown(flow)), '?'),
      },
      focus,
    ),
  ]
  if (steps.some((s) => s.choices.length < 3)) return null
  return {
    task: {
      ref,
      instruction: 'Wie dick ist die Wand?',
      note: T`Durch ${c.wall.acc} aus ${nameOf(c.id)} mit der Fläche $A = ${givUnit(c.a, U.m2)}$ gehen in $t = ${tTex}$ genau $Q = ${qTex}$ Wärme. ${sidesText(c)} Aus der Kennwerttabelle: $${lambdaTex(c.id)}$.`,
      functionLatex: T`Q = ${qTex}, \quad t = ${tTex}, \quad A = ${givUnit(c.a, U.m2)}, \quad ${sidesLatex(c)}, \quad ${lambdaTex(c.id)}`,
      steps,
      cards: CW,
      resultLatex: T`\frac{Q}{t} ${rel(flow)} ${watt(flow)}, \quad \Delta x ${rel(xMm)} ${mm(xMm)}`,
      resultFigure: wallId(c, ratToNumber(shown(flow)), '?', true),
    },
    form: `ek-wand:${level}:dicke:${c.wall.id}:${tUnit}`,
    substance: c.id,
  }
}

// K: zwei Wände, die gleich viel Wärme durchlassen (Δx₂ = Δx₁ · λ₂ / λ₁)
const WALL_PAIRS: readonly (readonly [string, string])[] = [
  ['holz', 'glas'],
  ['pe', 'edelstahl'],
  ['glas', 'al2o3'],
  ['holz', 'pvc'],
  ['pvc', 'glas'],
  ['pp', 'pe'],
  ['holz', 'pe'],
  ['glas', 'holz'],
  ['glas', 'pvc'],
  ['pa', 'glas'],
]
const PAIR_THICKNESS: Readonly<Record<string, readonly string[]>> = { holz: ['20', '24', '30', '40'], glas: ['4', '5', '6', '8'], pe: ['3', '4', '5'], pvc: ['3', '4', '5'], pp: ['3', '4', '5'], pa: ['3', '4', '5'] }

function compareK(level: Level, rng: Rng, ref: TaskRef, focus?: string): WkCalcOrNull {
  const [first, second] = rng.pick(WALL_PAIRS)
  const x1 = dec(rng.pick(PAIR_THICKNESS[first]))
  const inside = rng.int(18, 21)
  const outside = rng.pick([-5, -3, -2, 2, 4, 5])
  const [l1, l2] = [lambdaOf(first), lambdaOf(second)]
  const factor = ratDiv(l2, l1)
  const x2 = ratMul(x1, factor)
  // ab einem Meter in m
  const big = ratToNumber(x2) >= 1000
  const len = (r: Rational) => (big ? withUnit(ratDiv(r, THOUSAND), U.m) : withUnit(r, U.mm))
  const difference = ratSub(l2, l1)
  const [s1, s2] = [T`\text{1}`, T`\text{2}`]
  const figure = wallPairId(first, second, ratToNumber(x1), inside, outside)
  const steps = [
    numberStep(
      rng,
      {
        id: 'faktor',
        title: 'Verhältnis',
        question: T`Wievielmal so dick muss die Wand aus ${nameOf(second)} sein wie die aus ${nameOf(first)}?`,
        correct: factor,
        latex: num,
        wrongs: [
          { rule: 'wk-ek-wand-verhaeltnis', value: ratDiv(l1, l2) },
          ...(ratCmp(difference, rat(0)) > 0 ? [{ rule: 'wk-ek-wand-differenz', value: difference }] : []),
        ],
        hint: T`Gleich viel Wärme heißt: $\frac{\lambda}{\Delta x}$ ist bei beiden gleich. Leitet der Werkstoff besser, muss die Wand dicker sein.`,
        detailed: T`Aus $\lambda_${s1} \cdot \frac{\Delta T}{\Delta x_${s1}} = \lambda_${s2} \cdot \frac{\Delta T}{\Delta x_${s2}}$ folgt $\frac{\Delta x_${s2}}{\Delta x_${s1}} = \frac{\lambda_${s2}}{\lambda_${s1}} = \frac{${giv(l2)}}{${giv(l1)}} ${rel(factor)} ${num(factor)}$.`,
        short: T`$\frac{\Delta x_${s2}}{\Delta x_${s1}} = \frac{\lambda_${s2}}{\lambda_${s1}} ${rel(factor)} ${num(factor)}$`,
        established: T`\frac{\Delta x_${s2}}{\Delta x_${s1}} = \frac{\lambda_${s2}}{\lambda_${s1}} ${rel(factor)} ${num(factor)}`,
        cards: CW,
        figure,
      },
      focus,
    ),
    numberStep(
      rng,
      {
        id: 'dicke',
        title: 'Dicke',
        question: T`Wie dick muss die Wand aus ${nameOf(second)} sein?`,
        correct: x2,
        latex: len,
        wrongs: [
          { rule: 'wk-ek-wand-verhaeltnis', value: ratDiv(x1, factor) },
          { rule: 'wk-ek-wand-gleich', value: x1 },
        ],
        hint: 'Nimm die Dicke der ersten Wand mal das Verhältnis aus dem ersten Schritt.',
        detailed: T`$\Delta x_${s2} = \Delta x_${s1} \cdot \frac{\lambda_${s2}}{\lambda_${s1}} = ${givUnit(x1, U.mm)} \cdot ${num(factor)} ${rel(x2)} ${len(x2)}$.`,
        short: T`$\Delta x_${s2} ${rel(x2)} ${len(x2)}$`,
        established: T`\Delta x_${s2} = \Delta x_${s1} \cdot \frac{\lambda_${s2}}{\lambda_${s1}} ${rel(x2)} ${len(x2)}`,
        cards: CW,
      },
      focus,
    ),
  ]
  if (steps.some((s) => s.choices.length < 3)) return null
  return {
    task: {
      ref,
      instruction: 'Zwei Wände vergleichen',
      note: T`Eine Wand aus ${nameOf(first)} ist $\Delta x_${s1} = ${givUnit(x1, U.mm)}$ dick. Eine gleich große Wand aus ${nameOf(second)} soll bei denselben Temperaturen gleich viel Wärme durchlassen. Aus der Kennwerttabelle: $\lambda_${s1} = ${givUnit(l1, U.lambda)}$, $\lambda_${s2} = ${givUnit(l2, U.lambda)}$.`,
      functionLatex: T`\Delta x_${s1} = ${givUnit(x1, U.mm)}, \quad \lambda_${s1} = ${givUnit(l1, U.lambda)}, \quad \lambda_${s2} = ${givUnit(l2, U.lambda)}`,
      steps,
      cards: CW,
      resultLatex: T`\frac{\Delta x_${s2}}{\Delta x_${s1}} ${rel(factor)} ${num(factor)}, \quad \Delta x_${s2} ${rel(x2)} ${len(x2)}`,
      resultFigure: wallPairId(first, second, ratToNumber(x1), inside, outside, true),
    },
    form: `ek-wand:${level}:vergleich:${ratCmp(factor, rat(1)) > 0 ? 'dicker' : 'duenner'}`,
    substance: `${first}-${second}`,
  }
}

const WALL_K = ['dicke', 'vergleich'] as const
function wallK(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): WkCalcOrNull {
  const kind = WALL_K.find((k) => k === sub) ?? rng.pick(WALL_K)
  return kind === 'dicke' ? thicknessK(level, rng, ref, focus) : compareK(level, rng, ref, focus)
}

// ---------------------------------------------------------------- ek-wiedemann (K)

const WF_FORWARD = ['Cu', 'Al', 'Mg', 'Ag', 'Au']
const WF_BACKWARD = ['Cu', 'Mg', 'Ag', 'Au']
const KELVIN_ZERO = dec('273,15')
const sm = (r: Rational) => withUnit(r, U.sm)
const lambdaLatex = (r: Rational) => withUnit(r, U.lambda)
const lorenzTex = T`L = 2{,}44 \cdot 10^{-8}\,${U.lorenz}`
// Abweichung der Formel von der Tabelle in % (für den Hinweis beim Ergebnis)
const deviation = (formula: Rational, table: Rational) => toPercent(ratDiv(ratSub(formula, table), table))

function wiedemannForward(level: Level, rng: Rng, ref: TaskRef, focus?: string): WkCalcOrNull {
  const id = rng.pick(WF_FORWARD)
  const celsius = 20
  const tK = ratAdd(rat(celsius), KELVIN_ZERO)
  const rho = rhoEl(id)
  const rhoOhmM = ratMul(rho, MICRO)
  const kappa = ratDiv(rat(1), rhoOhmM)
  const lambda = ratMul(ratMul(LORENZ, kappa), tK)
  const off = deviation(lambda, lambdaOf(id))
  const steps = [
    numberStep(
      rng,
      {
        id: 'kappa',
        title: 'Leitfähigkeit',
        question: T`Wie groß ist die elektrische Leitfähigkeit $\kappa$ in $\mathrm{S/m}$?`,
        correct: kappa,
        latex: sm,
        wrongs: [
          { rule: 'wk-ek-wf-einheit', value: ratDiv(rat(1), rho) },
          { rule: 'wk-ek-wf-kehrwert', value: rhoOhmM },
        ],
        hint: T`$\kappa = \frac{1}{\rho_\text{el}}$. Für Siemens je Meter muss $\rho_\text{el}$ erst in $\Omega\,\mathrm{m}$ stehen: $1\,\Omega\,\mathrm{mm^2/m} = 10^{-6}\,\Omega\,\mathrm{m}$.`,
        detailed: T`$\rho_\text{el} = ${givUnit(rho, U.rhoEl)} = ${withUnit(rhoOhmM, U.ohmM)}$, also $\kappa = \frac{1}{\rho_\text{el}} ${rel(kappa)} ${sm(kappa)}$.`,
        short: T`$\kappa = \frac{1}{\rho_\text{el}} ${rel(kappa)} ${sm(kappa)}$`,
        established: T`\kappa = \frac{1}{\rho_\text{el}} ${rel(kappa)} ${sm(kappa)}`,
        cards: CW,
      },
      focus,
    ),
    numberStep(
      rng,
      {
        id: 'lambda',
        title: 'Wärmeleitfähigkeit',
        question: T`Welche Wärmeleitfähigkeit $\lambda$ sagt Wiedemann-Franz voraus?`,
        correct: lambda,
        latex: lambdaLatex,
        wrongs: [
          { rule: 'wk-ek-wf-celsius', value: ratMul(ratMul(LORENZ, kappa), rat(celsius)) },
          { rule: 'wk-ek-wf-geteilt', value: ratDiv(ratMul(LORENZ, kappa), tK) },
          { rule: 'wk-ek-wf-kehrwert', value: ratMul(ratMul(LORENZ, rhoOhmM), tK) },
        ],
        hint: T`$\lambda = L \cdot \kappa \cdot T$ mit $T$ in Kelvin.`,
        detailed: T`$T = ${degree(celsius)} + 273{,}15 = ${kelvinTex(tK)}$. $\lambda = L \cdot \kappa \cdot T = 2{,}44 \cdot 10^{-8}\,${U.lorenz} \cdot ${sm(kappa)} \cdot ${kelvinTex(tK)} ${rel(lambda)} ${lambdaLatex(lambda)}$.`,
        short: T`$\lambda = L \cdot \kappa \cdot T ${rel(lambda)} ${lambdaLatex(lambda)}$`,
        established: T`\lambda = L \cdot \kappa \cdot T ${rel(lambda)} ${lambdaLatex(lambda)}`,
        cards: CW,
      },
      focus,
    ),
  ]
  if (steps.some((s) => s.choices.length < 3)) return null
  return {
    task: {
      ref,
      instruction: 'Wärmeleitung aus der elektrischen Leitfähigkeit',
      note: T`Für ${nameOf(id)} nennt die Kennwerttabelle $${rhoElTex(id)}$. Schätze daraus mit Wiedemann-Franz ($\lambda = L \cdot \kappa \cdot T$, $${lorenzTex}$) die Wärmeleitfähigkeit bei $\vartheta = ${degree(celsius)}$.`,
      functionLatex: T`${rhoElTex(id)}, \quad ${lorenzTex}, \quad \vartheta = ${degree(celsius)}`,
      steps,
      cards: CW,
      resultLatex: T`\kappa ${rel(kappa)} ${sm(kappa)}, \quad \lambda ${rel(lambda)} ${lambdaLatex(lambda)}`,
      resultNote: T`Die Kennwerttabelle nennt $${lambdaTex(id)}$. Die Formel liegt etwa $${num(ratCmp(off, rat(0)) < 0 ? ratMul(off, rat(-1)) : off)}\,\%$ ${ratCmp(off, rat(0)) < 0 ? 'darunter' : 'darüber'}: Wiedemann-Franz gilt bei reinen Metallen nur ungefähr.`,
    },
    form: `ek-wiedemann:${level}:vor`,
    substance: id,
  }
}

function wiedemannBackward(level: Level, rng: Rng, ref: TaskRef, focus?: string): WkCalcOrNull {
  const id = rng.pick(WF_BACKWARD)
  const celsius = 27
  const tK = ratAdd(rat(celsius), KELVIN_ZERO)
  const lambda = lambdaOf(id)
  const kappa = ratDiv(lambda, ratMul(LORENZ, tK))
  const rhoOhmM = ratDiv(rat(1), kappa)
  const rho = ratDiv(rhoOhmM, MICRO)
  const off = deviation(rho, rhoEl(id))
  const rhoLatex = (r: Rational) => withUnit(r, U.rhoEl)
  const steps = [
    numberStep(
      rng,
      {
        id: 'kappa',
        title: 'Leitfähigkeit',
        question: T`Welche elektrische Leitfähigkeit $\kappa$ ergibt sich aus Wiedemann-Franz?`,
        correct: kappa,
        latex: sm,
        wrongs: [
          { rule: 'wk-ek-wf-celsius', value: ratDiv(lambda, ratMul(LORENZ, rat(celsius))) },
          { rule: 'wk-ek-wf-umgestellt', value: ratMul(ratMul(lambda, LORENZ), tK) },
          { rule: 'wk-ek-wf-umgestellt', value: ratDiv(ratMul(LORENZ, tK), lambda) },
        ],
        hint: T`Stelle $\lambda = L \cdot \kappa \cdot T$ nach $\kappa$ um, $T$ in Kelvin.`,
        detailed: T`$T = ${degree(celsius)} + 273{,}15 = ${kelvinTex(tK)}$. $\kappa = \frac{\lambda}{L \cdot T} = \frac{${givUnit(lambda, U.lambda)}}{2{,}44 \cdot 10^{-8}\,${U.lorenz} \cdot ${kelvinTex(tK)}} ${rel(kappa)} ${sm(kappa)}$.`,
        short: T`$\kappa = \frac{\lambda}{L \cdot T} ${rel(kappa)} ${sm(kappa)}$`,
        established: T`\kappa = \frac{\lambda}{L \cdot T} ${rel(kappa)} ${sm(kappa)}`,
        cards: CW,
      },
      focus,
    ),
    numberStep(
      rng,
      {
        id: 'rho',
        title: 'Spezifischer Widerstand',
        question: T`Welcher spezifische Widerstand folgt daraus, in $\Omega\,\mathrm{mm^2/m}$?`,
        correct: rho,
        latex: rhoLatex,
        wrongs: [
          { rule: 'wk-ek-wf-einheit', value: rhoOhmM },
          { rule: 'wk-ek-wf-kehrwert', value: ratMul(kappa, MICRO) },
        ],
        hint: T`$\rho_\text{el} = \frac{1}{\kappa}$ kommt in $\Omega\,\mathrm{m}$ heraus; $1\,\Omega\,\mathrm{m} = 10^{6}\,\Omega\,\mathrm{mm^2/m}$.`,
        detailed: T`$\rho_\text{el} = \frac{1}{\kappa} ${rel(rhoOhmM)} ${withUnit(rhoOhmM, U.ohmM)}$, mal $10^{6}$: $${rhoLatex(rho)}$.`,
        short: T`$\rho_\text{el} = \frac{1}{\kappa} ${rel(rho)} ${rhoLatex(rho)}$`,
        established: T`\rho_\text{el} = \frac{1}{\kappa} ${rel(rho)} ${rhoLatex(rho)}`,
        cards: CW,
      },
      focus,
    ),
  ]
  if (steps.some((s) => s.choices.length < 3)) return null
  return {
    task: {
      ref,
      instruction: 'Elektrischer Widerstand aus der Wärmeleitung',
      note: T`Für ${nameOf(id)} nennt die Kennwerttabelle $${lambdaTex(id)}$. Schätze daraus mit Wiedemann-Franz ($\lambda = L \cdot \kappa \cdot T$, $${lorenzTex}$) den spezifischen Widerstand bei $\vartheta = ${degree(celsius)}$.`,
      functionLatex: T`${lambdaTex(id)}, \quad ${lorenzTex}, \quad \vartheta = ${degree(celsius)}`,
      steps,
      cards: CW,
      resultLatex: T`\kappa ${rel(kappa)} ${sm(kappa)}, \quad \rho_\text{el} ${rel(rho)} ${rhoLatex(rho)}`,
      resultNote: T`Die Kennwerttabelle nennt $${rhoElTex(id)}$. Die Formel liegt etwa $${num(ratCmp(off, rat(0)) < 0 ? ratMul(off, rat(-1)) : off)}\,\%$ ${ratCmp(off, rat(0)) < 0 ? 'darunter' : 'darüber'}: Wiedemann-Franz gilt bei reinen Metallen nur ungefähr.`,
    },
    form: `ek-wiedemann:${level}:rueck`,
    substance: id,
  }
}

const WF_SUBS = ['vor', 'rueck'] as const
function wiedemannK(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): WkCalcOrNull {
  const kind = WF_SUBS.find((k) => k === sub) ?? rng.pick(WF_SUBS)
  return kind === 'vor' ? wiedemannForward(level, rng, ref, focus) : wiedemannBackward(level, rng, ref, focus)
}

export const EK_LEITUNG_GENERATORS: readonly WkGenerator[] = [
  {
    kind: 'ek-widerstand',
    part: 'elektrisch',
    weights: { 1: 1, 2: 1 },
    errors: ['wk-ek-r-kehrwert', 'wk-ek-r-produkt', 'wk-ek-r-vertauscht', 'wk-ek-r-dichte', 'wk-ek-r-einheit', 'wk-ek-r-umgestellt', 'wk-ek-kreis-durchmesser', 'wk-ek-kreis-umfang'],
    generate: (level, rng, ref, focus) => (level === 1 ? resistanceG(level, rng, ref, focus) : resistanceV(level, rng, ref, focus)),
    example: (level, rng, sub) => (level === 1 ? resistanceG(level, rng, { level, seed: 1 }) : resistanceV(level, rng, { level, seed: 1 }, undefined, sub)),
  },
  {
    kind: 'ek-leiter',
    part: 'elektrisch',
    weights: { 3: 1 },
    errors: ['wk-ek-leiter-umgedreht', 'wk-ek-leiter-dichte', 'wk-ek-leiter-gleich', 'wk-ek-leiter-faktor', 'wk-ek-leiter-nur-dichte', 'wk-ek-ersparnis-bezug-neu'],
    generate: (level, rng, ref, focus) => swapK(level, rng, ref, focus),
    example: (level, rng) => swapK(level, rng, { level, seed: 1 }),
  },
  {
    kind: 'ek-wand',
    part: 'waerme',
    weights: { 1: 1, 2: 1, 3: 1 },
    errors: [
      'wk-ek-wand-dicke-zaehler',
      'wk-ek-wand-temperatur',
      'wk-ek-wand-zeit-vergessen',
      'wk-ek-wand-dicke-einheit',
      'wk-ek-wand-vorzeichen',
      'wk-ek-wand-zeit-einheit',
      'wk-ek-wand-kilo',
      'wk-ek-wand-kehrwert',
      'wk-ek-wand-verhaeltnis',
      'wk-ek-wand-gleich',
      'wk-ek-wand-differenz',
    ],
    generate: (level, rng, ref, focus) => (level === 1 ? wallG(level, rng, ref, focus) : level === 2 ? wallV(level, rng, ref, focus) : wallK(level, rng, ref, focus)),
    example: (level, rng, sub) => (level === 1 ? wallG(level, rng, { level, seed: 1 }) : level === 2 ? wallV(level, rng, { level, seed: 1 }) : wallK(level, rng, { level, seed: 1 }, undefined, sub)),
  },
  {
    kind: 'ek-wiedemann',
    part: 'waerme',
    weights: { 3: 1 },
    errors: ['wk-ek-wf-einheit', 'wk-ek-wf-kehrwert', 'wk-ek-wf-celsius', 'wk-ek-wf-geteilt', 'wk-ek-wf-umgestellt'],
    generate: (level, rng, ref, focus) => wiedemannK(level, rng, ref, focus),
    example: (level, rng, sub) => wiedemannK(level, rng, { level, seed: 1 }, undefined, sub),
  },
]

