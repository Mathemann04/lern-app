import { tolerantWrongs } from '../../chem/generators/shared.ts'
import type { Choice, GuidedStep } from '../../guided/types.ts'
import { type Rational, rat, ratCmp, ratDiv, ratMul, ratSub, ratToNumber } from '../../rational.ts'
import type { Rng } from '../../random/rng.ts'
import type { Level, TaskRef } from '../../tasks/taskNumber.ts'
import { wkErrorRule } from '../errorRules.ts'
import { propertyFigureId } from '../propertyBars.ts'
import { CARDS, T, U, type WkCalcOrNull, dec, giv, givUnit, kennwert, nameOf, num, percent, rel, shown, toPercent, withUnit } from './ekShared.ts'
import { type WkGenerator, type WrongValue, wkChoices } from './shared.ts'

// Rechnungen „Dichte und Leichtbau“ im Thema „Eigenschaften und Kennwerte“ (M5 Schritt 5a-2; Rechenschemata 1 und 11 in
// docs/WERKSTOFFKUNDE.md, Kapitel 2 Teil 1). Alle Dichten aus der Kennwerttabelle, jede Aufgabe nennt sie.
// - ek-masse: G Masse aus Dichte und Volumen; V Masse vorher und nachher und Gewichtsersparnis (Volumen in cm³, dm³ oder m³,
//   Masse in kg); K Werkstoffwechsel ohne Volumen (Massen wie Dichten), dann Ersparnis.
// - ek-schwimmt: G Dichte eines unbekannten Werkstoffs, schwimmt oder sinkt er; V zwei gleich große Teile: wievielmal so
//   schwer, Masse des zweiten, bei Kunststoff auch schwimmt oder sinkt.
// - ek-ziel: K rückwärts: Wie dicht darf der neue Werkstoff höchstens sein, damit das Teil mindestens x % leichter wird, und
//   welcher Werkstoff der Tabelle schafft das?

const C = CARDS.dichte
const rho = (id: string) => kennwert(id, 'density')
const rhoTex = (id: string) => T`\rho_\text{${short(id)}} = ${givUnit(rho(id), U.gcm3)}`
// Kürzel für Indizes: Elementsymbol oder Kurzname ohne Leerzeichen
function short(id: string): string {
  const map: Readonly<Record<string, string>> = { pe: 'PE', pp: 'PP', pa: 'PA', pvc: 'PVC', al2o3: 'Keramik', glas: 'Glas' }
  return map[id] ?? id
}

type Thing = { readonly id: string; readonly text: string }
// Bauteile mit wechselnden Namen (Nominativ mit Artikel)
const PARTS: readonly Thing[] = [
  { id: 'halter', text: 'Ein Halter' },
  { id: 'hebel', text: 'Ein Hebel' },
  { id: 'deckel', text: 'Ein Deckel' },
  { id: 'gehaeuse', text: 'Ein Gehäuse' },
  { id: 'konsole', text: 'Eine Konsole' },
  { id: 'buegel', text: 'Ein Bügel' },
  { id: 'abdeckung', text: 'Eine Abdeckung' },
  { id: 'flansch', text: 'Ein Flansch' },
  { id: 'lagerbock', text: 'Ein Lagerbock' },
  { id: 'scheibe', text: 'Eine Scheibe' },
  { id: 'barren', text: 'Ein Barren' },
  { id: 'gewicht', text: 'Ein Ausgleichsgewicht' },
  { id: 'abschirmung', text: 'Eine Abschirmplatte' },
  { id: 'isolator', text: 'Ein Isolator' },
  { id: 'huelse', text: 'Eine Hülse' },
]
// Welche Bauteile es aus einem Werkstoff wirklich gibt (Fachprüfung 5a-2: kein Lagerbock aus Glas, kein Hebel aus Blei)
const ALL_METAL_PARTS = ['halter', 'hebel', 'deckel', 'gehaeuse', 'konsole', 'buegel', 'abdeckung', 'flansch', 'lagerbock', 'scheibe']
const PLASTIC_PARTS = ['halter', 'deckel', 'gehaeuse', 'abdeckung', 'scheibe', 'buegel']
const PARTS_OF: Readonly<Record<string, readonly string[]>> = {
  Fe: ALL_METAL_PARTS,
  Al: ALL_METAL_PARTS,
  Mg: ALL_METAL_PARTS,
  Ti: ALL_METAL_PARTS,
  Zn: ['halter', 'hebel', 'deckel', 'gehaeuse', 'konsole', 'buegel', 'abdeckung', 'scheibe'],
  Ni: ['halter', 'deckel', 'gehaeuse', 'flansch', 'scheibe'],
  Cu: ['halter', 'deckel', 'gehaeuse', 'abdeckung', 'flansch', 'scheibe'],
  Ag: ['barren'],
  Pb: ['gewicht', 'abschirmung', 'barren'],
  pe: PLASTIC_PARTS,
  pp: PLASTIC_PARTS,
  pa: [...PLASTIC_PARTS, 'hebel'],
  pvc: PLASTIC_PARTS,
  al2o3: ['isolator', 'scheibe', 'huelse'],
  glas: ['scheibe', 'deckel', 'abdeckung'],
}
// Bauteile, die es aus allen genannten Werkstoffen gibt (beim Werkstoffwechsel aus dem alten und dem neuen)
function partsFor(...ids: readonly string[]): readonly Thing[] {
  return PARTS.filter((p) => ids.every((id) => (PARTS_OF[id] ?? []).includes(p.id)))
}

const masseStepBase = (id: string, title: string, question: string) => ({ id, title, question })

// ---------------------------------------------------------------- ek-masse

// Werkstoffe mit Dichte in der Tabelle (G)
const DENSITY_IDS = ['Mg', 'Al', 'Ti', 'Zn', 'Fe', 'Ni', 'Cu', 'Ag', 'Pb', 'pe', 'pp', 'pa', 'pvc', 'al2o3', 'glas']
const G_VOLUMES = ['8', '12', '15', '20', '24', '30', '36', '40', '45', '50', '60', '75', '80', '120', '150']

function massG(level: Level, rng: Rng, ref: TaskRef, focus?: string): WkCalcOrNull {
  const id = rng.pick(DENSITY_IDS)
  const part = rng.pick(partsFor(id))
  const v = dec(rng.pick(G_VOLUMES))
  const r = rho(id)
  const m = ratMul(r, v)
  const latex = (x: Rational) => withUnit(x, U.g)
  const wrong = tolerantWrongs(
    m,
    [
      { rule: 'wk-ek-masse-kehrwert', value: ratDiv(v, r) },
      { rule: 'wk-ek-masse-dichte-durch-volumen', value: ratDiv(r, v) },
    ],
    latex,
  )
  const vTex = givUnit(v, U.cm3)
  const step: GuidedStep = {
    ...masseStepBase('masse', 'Masse', T`Wie groß ist die Masse in $\mathrm{g}$?`),
    choices: wkChoices(rng, { key: latex(m), content: `$${latex(m)}$` }, wrong, focus),
    hint: T`Stelle $\rho = \frac{m}{V}$ nach der Masse um.`,
    explanation: {
      detailed: T`Aus $\rho = \frac{m}{V}$ folgt $m = \rho \cdot V = ${givUnit(r, U.gcm3)} \cdot ${vTex} ${rel(m)} ${latex(m)}$. Die Kubikzentimeter kürzen sich weg, es bleiben Gramm.`,
      short: T`$m = \rho \cdot V ${rel(m)} ${latex(m)}$`,
    },
    established: T`m = \rho \cdot V = ${giv(r)} \cdot ${giv(v)}\,\mathrm{g} ${rel(m)} ${latex(m)}`,
    cards: C,
  }
  if (step.choices.length < 3) return null
  return {
    task: {
      ref,
      instruction: 'Berechne die Masse',
      note: T`${part.text} aus ${nameOf(id)} hat das Volumen $V = ${vTex}$. Die Kennwerttabelle nennt $\rho = ${givUnit(r, U.gcm3)}$.`,
      functionLatex: T`\rho = ${givUnit(r, U.gcm3)}, \quad V = ${vTex}`,
      steps: [step],
      cards: C,
      resultLatex: T`m ${rel(m)} ${latex(m)}`,
    },
    form: `ek-masse:${level}:masse:${part.id}`,
    substance: id,
  }
}

// Werkstoffwechsel: alt → neu (gleiche Form)
const SWAPS: readonly (readonly [string, string])[] = [
  ['Fe', 'Al'],
  ['Fe', 'Mg'],
  ['Fe', 'Ti'],
  ['Cu', 'Al'],
  ['Zn', 'Al'],
  ['Zn', 'Mg'],
  ['Al', 'Mg'],
  ['Fe', 'pa'],
  ['Al', 'pa'],
  ['Ni', 'Ti'],
  ['Cu', 'Ti'],
  ['Zn', 'pvc'],
]

type VolumeVariant = { readonly id: 'cm3' | 'dm3' | 'm3'; readonly unit: string; readonly values: readonly string[]; readonly toDm3: Rational }
const VOLUME_VARIANTS: readonly VolumeVariant[] = [
  { id: 'cm3', unit: U.cm3, values: ['60', '80', '120', '150', '180', '240', '300', '360', '450', '600'], toDm3: rat(1, 1000) },
  { id: 'dm3', unit: U.dm3, values: ['0,4', '0,6', '0,8', '1,2', '1,5', '2', '2,4', '3'], toDm3: rat(1) },
  { id: 'm3', unit: U.m3, values: ['0,0005', '0,0008', '0,0012', '0,002', '0,003'], toDm3: rat(1000) },
]

// Masse in kg aus der Dichte in g/cm³ (= kg/dm³) und dem Volumen der Aufgabe; falsche Werte: Kehrwert, Einheit
function massKgStep(rng: Rng, stepId: 'alt' | 'neu', id: string, v: Rational, variant: VolumeVariant, focus?: string): GuidedStep {
  const r = rho(id)
  const m = ratMul(r, ratMul(v, variant.toDm3))
  const latex = (x: Rational) => withUnit(x, U.kg)
  const wrong = tolerantWrongs(
    m,
    [
      { rule: 'wk-ek-masse-kehrwert', value: ratDiv(ratMul(v, variant.toDm3), r) },
      { rule: 'wk-ek-volumen-einheit', value: ratMul(m, rat(1000)) },
      { rule: 'wk-ek-volumen-einheit', value: ratDiv(m, rat(1000)) },
    ],
    latex,
  )
  const vTex = givUnit(v, variant.unit)
  const conversion =
    variant.id === 'cm3'
      ? T`Mit $\rho$ in $\mathrm{g/cm^3}$ und $V$ in $\mathrm{cm^3}$ kommt die Masse in Gramm heraus; durch 1000 geteilt in Kilogramm.`
      : variant.id === 'dm3'
        ? T`Weil $1\,\mathrm{g/cm^3} = 1\,\mathrm{kg/dm^3}$, kommt mit $V$ in $\mathrm{dm^3}$ die Masse gleich in Kilogramm heraus.`
        : T`Weil $1\,\mathrm{g/cm^3} = 1000\,\mathrm{kg/m^3}$, wird die Dichte erst in $\mathrm{kg/m^3}$ umgerechnet.`
  const which = stepId === 'alt' ? 'vorher' : 'nachher'
  return {
    id: stepId,
    title: stepId === 'alt' ? 'Masse vorher' : 'Masse nachher',
    question: T`Wie schwer ist das Teil aus ${nameOf(id)}, in $\mathrm{kg}$?`,
    choices: wkChoices(rng, { key: latex(m), content: `$${latex(m)}$` }, wrong, focus),
    hint: T`$m = \rho \cdot V$. Passen die Einheiten von Dichte und Volumen zusammen?`,
    explanation: {
      detailed: T`$m = \rho \cdot V$ mit $\rho = ${givUnit(r, U.gcm3)}$ und $V = ${vTex}$. ${conversion} Masse ${which}: $m ${rel(m)} ${latex(m)}$.`,
      short: T`$m = \rho \cdot V ${rel(m)} ${latex(m)}$`,
    },
    established: T`m_\text{${stepId}} = \rho_\text{${short(id)}} \cdot V ${rel(m)} ${latex(m)}`,
    cards: C,
  }
}

// Ersparnis in % bezogen auf den alten Werkstoff; falsche: auf den neuen bezogen, Anteil, Faktor
function savingStep(rng: Rng, oldMass: Rational, newMass: Rational, focus?: string): GuidedStep {
  const saving = toPercent(ratDiv(ratSub(oldMass, newMass), oldMass))
  const wrong = tolerantWrongs(
    saving,
    [
      { rule: 'wk-ek-ersparnis-bezug-neu', value: toPercent(ratDiv(ratSub(oldMass, newMass), newMass)) },
      { rule: 'wk-ek-ersparnis-anteil', value: toPercent(ratDiv(newMass, oldMass)) },
      { rule: 'wk-ek-ersparnis-faktor', value: toPercent(ratDiv(oldMass, newMass)) },
    ],
    percent,
  )
  return {
    id: 'ersparnis',
    title: 'Gewichtsersparnis',
    question: 'Um wie viel Prozent wird das Teil leichter?',
    choices: wkChoices(rng, { key: percent(saving), content: `$${percent(saving)}$` }, wrong, focus),
    hint: 'Eine Ersparnis bezieht sich auf das, was man vorher hatte.',
    explanation: {
      detailed: T`Ersparnis bezogen auf die alte Masse: $\frac{m_\text{alt} - m_\text{neu}}{m_\text{alt}} \cdot 100\,\% ${rel(saving)} ${percent(saving)}$. Weil das Volumen gleich bleibt, ist das dasselbe wie mit den Dichten: $\frac{\rho_\text{alt} - \rho_\text{neu}}{\rho_\text{alt}}$.`,
      short: T`$\frac{m_\text{alt} - m_\text{neu}}{m_\text{alt}} ${rel(saving)} ${percent(saving)}$`,
    },
    established: T`\frac{m_\text{alt} - m_\text{neu}}{m_\text{alt}} \cdot 100\,\% ${rel(saving)} ${percent(saving)}`,
    cards: C,
  }
}

function massV(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): WkCalcOrNull {
  const variant = VOLUME_VARIANTS.find((v) => v.id === sub) ?? rng.pick(VOLUME_VARIANTS)
  const [from, to] = rng.pick(SWAPS)
  const part = rng.pick(partsFor(from, to))
  const v = dec(rng.pick(variant.values))
  const vTex = givUnit(v, variant.unit)
  const steps = [massKgStep(rng, 'alt', from, v, variant, focus), massKgStep(rng, 'neu', to, v, variant, focus)]
  const exactOld = ratMul(rho(from), ratMul(v, variant.toDm3))
  const exactNew = ratMul(rho(to), ratMul(v, variant.toDm3))
  steps.push(savingStep(rng, exactOld, exactNew, focus))
  if (steps.some((s) => s.choices.length < 3)) return null
  const saving = toPercent(ratDiv(ratSub(exactOld, exactNew), exactOld))
  return {
    task: {
      ref,
      instruction: 'Berechne die Gewichtsersparnis',
      note: T`${part.text} aus ${nameOf(from)} hat das Volumen $V = ${vTex}$. Das Teil soll in gleicher Form aus ${nameOf(to)} gefertigt werden. Dichten aus der Kennwerttabelle: $${rhoTex(from)}$, $${rhoTex(to)}$.`,
      functionLatex: T`V = ${vTex}, \quad ${rhoTex(from)}, \quad ${rhoTex(to)}`,
      steps,
      cards: C,
      resultLatex: T`m_\text{alt} ${rel(exactOld)} ${withUnit(exactOld, U.kg)}, \quad m_\text{neu} ${rel(exactNew)} ${withUnit(exactNew, U.kg)}, \quad \text{Ersparnis} ${rel(saving)} ${percent(saving)}`,
      resultFigure: propertyFigureId('dichte', [from, to]),
    },
    form: `ek-masse:${level}:ersparnis:${variant.id}:${part.id}`,
    substance: `${from}-${to}`,
  }
}

const K_MASSES: readonly { readonly unit: 'kg' | 'g'; readonly values: readonly string[] }[] = [
  { unit: 'kg', values: ['0,45', '0,8', '1,2', '1,6', '2,4', '3,5', '4,2', '5,6', '7,5', '12'] },
  { unit: 'g', values: ['180', '320', '450', '640', '900'] },
]

// neue Masse bei gleichem Volumen: m_neu = m_alt · ρ_neu / ρ_alt
function swapMassStep(rng: Rng, from: string, to: string, mOld: Rational, unit: string, focus?: string): GuidedStep {
  const [rOld, rNew] = [rho(from), rho(to)]
  const mNew = ratDiv(ratMul(mOld, rNew), rOld)
  const latex = (x: Rational) => withUnit(x, unit)
  const difference = ratSub(mOld, ratSub(rOld, rNew))
  const wrong = tolerantWrongs(
    mNew,
    [
      { rule: 'wk-ek-dichteverhaeltnis-kehrwert', value: ratDiv(ratMul(mOld, rOld), rNew) },
      { rule: 'wk-ek-nur-volumen', value: ratDiv(mOld, rOld) },
      ...(ratCmp(difference, rat(0)) > 0 ? [{ rule: 'wk-ek-dichte-differenz', value: difference }] : []),
    ],
    latex,
  )
  return {
    id: 'neu',
    title: 'Masse nachher',
    question: T`Wie schwer wird das Teil aus ${nameOf(to)}?`,
    choices: wkChoices(rng, { key: latex(mNew), content: `$${latex(mNew)}$` }, wrong, focus),
    hint: 'Das Volumen bleibt gleich. Wie verhalten sich dann die Massen zueinander?',
    explanation: {
      detailed: T`Bei gleichem Volumen verhalten sich die Massen wie die Dichten: $\frac{m_\text{neu}}{m_\text{alt}} = \frac{\rho_\text{neu}}{\rho_\text{alt}}$. Also $m_\text{neu} = ${givUnit(mOld, unit)} \cdot \frac{${giv(rNew)}}{${giv(rOld)}} ${rel(mNew)} ${latex(mNew)}$.`,
      short: T`$m_\text{neu} = m_\text{alt} \cdot \frac{\rho_\text{neu}}{\rho_\text{alt}} ${rel(mNew)} ${latex(mNew)}$`,
    },
    established: T`m_\text{neu} = m_\text{alt} \cdot \frac{\rho_\text{neu}}{\rho_\text{alt}} ${rel(mNew)} ${latex(mNew)}`,
    cards: C,
  }
}

function massK(level: Level, rng: Rng, ref: TaskRef, focus?: string): WkCalcOrNull {
  const [from, to] = rng.pick(SWAPS)
  const part = rng.pick(partsFor(from, to))
  const masses = rng.pick(K_MASSES)
  const unit = masses.unit === 'kg' ? U.kg : U.g
  const mOld = dec(rng.pick(masses.values))
  const mNew = ratDiv(ratMul(mOld, rho(to)), rho(from))
  const steps = [swapMassStep(rng, from, to, mOld, unit, focus), savingStep(rng, mOld, mNew, focus)]
  if (steps.some((s) => s.choices.length < 3)) return null
  const saving = toPercent(ratDiv(ratSub(mOld, mNew), mOld))
  return {
    task: {
      ref,
      instruction: 'Werkstoffwechsel im Leichtbau',
      note: T`${part.text} aus ${nameOf(from)} wiegt $m_\text{alt} = ${givUnit(mOld, unit)}$. Das Teil soll in genau gleicher Form aus ${nameOf(to)} gefertigt werden. Dichten aus der Kennwerttabelle: $${rhoTex(from)}$, $${rhoTex(to)}$.`,
      functionLatex: T`m_\text{alt} = ${givUnit(mOld, unit)}, \quad ${rhoTex(from)}, \quad ${rhoTex(to)}`,
      steps,
      cards: C,
      resultLatex: T`m_\text{neu} ${rel(mNew)} ${withUnit(mNew, unit)}, \quad \text{Ersparnis} ${rel(saving)} ${percent(saving)}`,
      resultFigure: propertyFigureId('dichte', [from, to]),
    },
    form: `ek-masse:${level}:tausch:${masses.unit}:${part.id}`,
    substance: `${from}-${to}`,
  }
}

// ---------------------------------------------------------------- ek-schwimmt

// Satz zum Urteil: „Es schwimmt, denn $0{,}96\,\mathrm{g/cm^3} < 1\,\mathrm{g/cm^3}$.“ bzw. „Es sinkt ab, denn …“ (beide gleich
// lang, damit die Länge nichts verrät)
function verdict(floats: boolean, value: Rational): string {
  const less = ratCmp(value, rat(1)) < 0
  return T`${floats ? 'Es schwimmt' : 'Es sinkt ab'}, denn $${withUnit(value, U.gcm3)} ${less ? '<' : '>'} 1\,\mathrm{g/cm^3}$.`
}

// Falsche Antworten nur mit dem anderen Urteil (Fachprüfung 5a-2): Ein Rechenfehler, der zufällig dasselbe Urteil ergibt,
// wäre auf die Frage „schwimmt oder sinkt?“ keine falsche Antwort.
function floatStep(rng: Rng, value: Rational, inverse: Rational | null, product: Rational | null, focus?: string): GuidedStep {
  const floats = ratCmp(shown(value), rat(1)) < 0
  const right = verdict(floats, shown(value))
  const below = (r: Rational) => ratCmp(shown(r), rat(1)) < 0
  const wrong: WrongValue[] = [{ rule: 'wk-ek-schwimmt-richtung', key: 'richtung', content: verdict(!floats, shown(value)) }]
  if (inverse && below(inverse) !== floats) wrong.push({ rule: 'wk-ek-dichte-kehrwert', key: 'kehrwert', content: verdict(below(inverse), shown(inverse)) })
  if (product && below(product) !== floats) wrong.push({ rule: 'wk-ek-dichte-produkt', key: 'produkt', content: verdict(below(product), shown(product)) })
  return {
    id: 'urteil',
    title: 'Schwimmt oder sinkt?',
    question: 'Schwimmt das Teil in Wasser oder sinkt es?',
    choices: wkChoices(rng, { key: 'richtig', content: right }, wrong, focus),
    hint: T`Wasser hat knapp $1\,\mathrm{g/cm^3}$. Was schwimmt oben: das Dichtere oder das weniger Dichte?`,
    explanation: {
      detailed: T`Was weniger dicht ist als Wasser (knapp $1\,\mathrm{g/cm^3}$), schwimmt; was dichter ist, sinkt. Hier ist $\rho ${rel(value)} ${withUnit(value, U.gcm3)}$, also ${floats ? 'weniger' : 'mehr'} als bei Wasser.`,
      short: T`$${withUnit(value, U.gcm3)}$ liegt ${floats ? 'unter' : 'über'} $1\,\mathrm{g/cm^3}$: ${floats ? 'es schwimmt' : 'es sinkt'}.`,
    },
    established: T`\rho ${rel(value)} ${withUnit(value, U.gcm3)} ${floats ? '<' : '>'} 1\,\mathrm{g/cm^3}`,
    cards: C,
  }
}

// G: unbekannter Werkstoff, Dichte aus Masse und Volumen, dann schwimmt oder sinkt
const FLOAT_IDS = ['pe', 'pp', 'pa', 'pvc', 'Mg', 'Al', 'glas']
// ids: Werkstoffe, aus denen es das Ding gibt (der Schwimmer nur aus einem, der wirklich schwimmt)
const FLOAT_THINGS: readonly (Thing & { readonly ids: readonly string[] })[] = [
  { id: 'reststueck', text: 'Ein Reststück', ids: FLOAT_IDS },
  { id: 'stopfen', text: 'Ein Stopfen', ids: ['pe', 'pp', 'pa', 'pvc', 'Al', 'glas'] },
  { id: 'spielzeug', text: 'Ein Teil eines Spielzeugs', ids: ['pe', 'pp', 'pa', 'pvc', 'Al'] },
  { id: 'schwimmer', text: 'Ein Schwimmer für einen Tank', ids: ['pe', 'pp'] },
  { id: 'kappe', text: 'Eine Schutzkappe', ids: ['pe', 'pp', 'pa', 'pvc', 'Al'] },
]
const FLOAT_VOLUMES = ['10', '12', '15', '20', '25', '30', '40', '50']

function floatG(level: Level, rng: Rng, ref: TaskRef, focus?: string): WkCalcOrNull {
  const id = rng.pick(FLOAT_IDS)
  const thing = rng.pick(FLOAT_THINGS.filter((t) => t.ids.includes(id)))
  const v = dec(rng.pick(FLOAT_VOLUMES))
  const m = shown(ratMul(rho(id), v))
  const r = ratDiv(m, v)
  const latex = (x: Rational) => withUnit(x, U.gcm3)
  const wrong = tolerantWrongs(
    r,
    [
      { rule: 'wk-ek-dichte-kehrwert', value: ratDiv(v, m) },
      { rule: 'wk-ek-dichte-produkt', value: ratMul(m, v) },
    ],
    latex,
  )
  const [mTex, vTex] = [givUnit(m, U.g), givUnit(v, U.cm3)]
  const steps: GuidedStep[] = [
    {
      id: 'dichte',
      title: 'Dichte',
      question: T`Wie groß ist die Dichte in $\mathrm{g/cm^3}$?`,
      choices: wkChoices(rng, { key: latex(r), content: `$${latex(r)}$` }, wrong, focus),
      hint: 'Die Dichte ist Masse je Volumen. Was steht oben im Bruch?',
      explanation: {
        detailed: T`$\rho = \frac{m}{V} = \frac{${mTex}}{${vTex}} ${rel(r)} ${latex(r)}$.`,
        short: T`$\rho = \frac{m}{V} ${rel(r)} ${latex(r)}$`,
      },
      established: T`\rho = \frac{m}{V} ${rel(r)} ${latex(r)}`,
      cards: C,
    },
    floatStep(rng, r, ratDiv(v, m), ratMul(m, v), focus),
  ]
  if (steps.some((s) => s.choices.length < 3)) return null
  const floats = ratCmp(shown(r), rat(1)) < 0
  return {
    task: {
      ref,
      instruction: 'Schwimmt es oder sinkt es?',
      note: T`${thing.text} aus einem unbekannten Werkstoff wiegt $m = ${mTex}$ und hat das Volumen $V = ${vTex}$.`,
      functionLatex: T`m = ${mTex}, \quad V = ${vTex}`,
      steps,
      cards: C,
      resultText: floats ? 'Es schwimmt.' : 'Es sinkt.',
      resultQuestion: 'Schwimmt das Teil in Wasser oder sinkt es?',
      resultNote: T`Die Dichte passt zu ${nameOf(id)} ($${givUnit(rho(id), U.gcm3)}$ laut Tabelle).`,
      resultFigure: propertyFigureId('dichte', [...new Set([id, 'pe', 'pvc', 'Al'])], true),
    },
    form: `ek-schwimmt:${level}:dichte:${thing.id}`,
    substance: id,
  }
}

// V: zwei gleich große Teile (Schema 11): wievielmal so schwer, Masse des zweiten, bei Kunststoff schwimmt oder sinkt
const SAME_PAIRS: readonly (readonly [string, string])[] = [
  ['Pb', 'Al'],
  ['Cu', 'Al'],
  ['Fe', 'Mg'],
  ['Ag', 'Ti'],
  ['Fe', 'pa'],
  ['Al', 'pe'],
  ['Cu', 'pvc'],
  ['Fe', 'pp'],
  ['Zn', 'glas'],
  ['Ni', 'al2o3'],
  ['Pb', 'Mg'],
]
// one: „einer“ bzw. „eine“ für „…, einer aus Eisen, einer aus Aluminium“
const SAME_SHAPES: readonly (Thing & { readonly one: string })[] = [
  { id: 'wuerfel', text: 'Zwei gleich große Würfel', one: 'einer' },
  { id: 'kugeln', text: 'Zwei gleich große Kugeln', one: 'eine' },
  { id: 'scheiben', text: 'Zwei gleiche Scheiben', one: 'eine' },
  { id: 'stangen', text: 'Zwei gleich lange Stangen mit gleichem Querschnitt', one: 'eine' },
]
const SAME_MASSES = ['60', '80', '120', '150', '200', '300', '450', '600']

function floatV(level: Level, rng: Rng, ref: TaskRef, focus?: string): WkCalcOrNull {
  const [a, b] = rng.pick(SAME_PAIRS)
  const shape = rng.pick(SAME_SHAPES)
  const mA = dec(rng.pick(SAME_MASSES))
  const [rA, rB] = [rho(a), rho(b)]
  const factor = ratDiv(rA, rB)
  const factorWrong = tolerantWrongs(
    factor,
    [
      { rule: 'wk-ek-dichteverhaeltnis-kehrwert', value: ratDiv(rB, rA) },
      { rule: 'wk-ek-dichte-differenz', value: ratSub(rA, rB) },
    ],
    num,
  )
  const mB = ratDiv(mA, shown(factor))
  const latex = (x: Rational) => withUnit(x, U.g)
  const massWrong = tolerantWrongs(
    mB,
    [
      { rule: 'wk-ek-dichteverhaeltnis-kehrwert', value: ratMul(mA, shown(factor)) },
      { rule: 'wk-ek-nur-volumen', value: ratDiv(mA, rA) },
      ...(ratCmp(ratSub(mA, ratSub(rA, rB)), rat(0)) > 0 ? [{ rule: 'wk-ek-dichte-differenz', value: ratSub(mA, ratSub(rA, rB)) }] : []),
    ],
    latex,
  )
  const steps: GuidedStep[] = [
    {
      id: 'faktor',
      title: 'Verhältnis der Massen',
      question: T`Wievielmal so schwer ist das Teil aus ${nameOf(a)} wie das aus ${nameOf(b)}?`,
      choices: wkChoices(rng, { key: num(factor), content: `$${num(factor)}$` }, factorWrong, focus),
      hint: T`Beide haben dasselbe Volumen. Was bleibt vom Verhältnis der Massen, wenn man $m = \rho \cdot V$ einsetzt?`,
      explanation: {
        detailed: T`$\frac{m_\text{${short(a)}}}{m_\text{${short(b)}}} = \frac{\rho_\text{${short(a)}} \cdot V}{\rho_\text{${short(b)}} \cdot V} = \frac{${giv(rA)}}{${giv(rB)}} ${rel(factor)} ${num(factor)}$. Das Volumen kürzt sich weg; „wievielmal“ heißt teilen.`,
        short: T`$\frac{\rho_\text{${short(a)}}}{\rho_\text{${short(b)}}} ${rel(factor)} ${num(factor)}$`,
      },
      established: T`\frac{m_\text{${short(a)}}}{m_\text{${short(b)}}} = \frac{\rho_\text{${short(a)}}}{\rho_\text{${short(b)}}} ${rel(factor)} ${num(factor)}`,
      cards: C,
    },
    {
      id: 'masse',
      title: 'Masse des zweiten Teils',
      question: T`Das Teil aus ${nameOf(a)} wiegt $${givUnit(mA, U.g)}$. Wie schwer ist das aus ${nameOf(b)}?`,
      choices: wkChoices(rng, { key: latex(mB), content: `$${latex(mB)}$` }, massWrong, focus),
      hint: 'Das zweite Teil ist leichter. Durch das Verhältnis teilen oder damit malnehmen?',
      explanation: {
        detailed: T`$m_\text{${short(b)}} = \frac{m_\text{${short(a)}}}{${num(factor)}} = \frac{${givUnit(mA, U.g)}}{${num(factor)}} ${rel(mB)} ${latex(mB)}$.`,
        short: T`$m_\text{${short(b)}} ${rel(mB)} ${latex(mB)}$`,
      },
      established: T`m_\text{${short(b)}} = \frac{${giv(mA)}\,\mathrm{g}}{${num(factor)}} ${rel(mB)} ${latex(mB)}`,
      cards: C,
    },
  ]
  const nonMetal = ['pe', 'pp', 'pa', 'pvc'].includes(b)
  if (nonMetal) {
    const step = floatStep(rng, rB, null, null, focus)
    steps.push({ ...step, question: T`Schwimmt das Teil aus ${nameOf(b)} in Wasser?`, choices: wkChoices(rng, { key: 'richtig', content: verdict(ratCmp(rB, rat(1)) < 0, rB) }, [{ rule: 'wk-ek-schwimmt-richtung', key: 'r', content: verdict(ratCmp(rB, rat(1)) >= 0, rB) }, { rule: 'wk-ek-dichte-kehrwert', key: 'k', content: verdict(ratCmp(shown(ratDiv(rat(1), rB)), rat(1)) < 0, shown(ratDiv(rat(1), rB))) }], focus) })
  }
  if (steps.some((s) => s.choices.length < 3)) return null
  return {
    task: {
      ref,
      instruction: 'Gleiches Volumen, verschiedene Werkstoffe',
      note: T`${shape.text}, ${shape.one} aus ${nameOf(a)}, ${shape.one} aus ${nameOf(b)}. Dichten aus der Kennwerttabelle: $${rhoTex(a)}$, $${rhoTex(b)}$.`,
      functionLatex: T`${rhoTex(a)}, \quad ${rhoTex(b)}`,
      steps,
      cards: C,
      resultLatex: T`\frac{m_\text{${short(a)}}}{m_\text{${short(b)}}} ${rel(factor)} ${num(factor)}, \quad m_\text{${short(b)}} ${rel(mB)} ${latex(mB)}`,
      resultFigure: propertyFigureId('dichte', [a, b], true),
    },
    form: `ek-schwimmt:${level}:gleich:${shape.id}${nonMetal ? ':wasser' : ''}`,
    substance: `${a}-${b}`,
  }
}

// ---------------------------------------------------------------- ek-ziel

const TARGET_FROM = ['Fe', 'Cu', 'Zn', 'Ni']
const TARGET_SAVINGS = [30, 40, 60, 70, 75]
// Werkstoffe, unter denen gewählt wird (mit Dichte in der Tabelle; nur solche, aus denen es das Bauteil gibt, siehe PARTS_OF)
const CANDIDATES = ['Mg', 'Al', 'Ti', 'Zn', 'Fe', 'Ni', 'Cu', 'pe', 'pp', 'pa', 'pvc']
// Abstand zur Grenze, damit die Wahl eindeutig ist
const CLEAR = 0.03

function targetK(level: Level, rng: Rng, ref: TaskRef, focus?: string): WkCalcOrNull {
  const from = rng.pick(TARGET_FROM)
  const part = rng.pick(partsFor(from))
  const x = rng.pick(TARGET_SAVINGS)
  const rOld = rho(from)
  const limit = ratMul(rOld, rat(100 - x, 100))
  const latex = (r: Rational) => withUnit(r, U.gcm3)
  const wrong = tolerantWrongs(
    limit,
    [
      { rule: 'wk-ek-ersparnis-anteil', value: ratMul(rOld, rat(x, 100)) },
      { rule: 'wk-ek-ersparnis-bezug-neu', value: ratDiv(rOld, rat(100 + x, 100)) },
    ],
    latex,
  )
  const lim = ratToNumber(shown(limit))
  const value = (id: string) => ratToNumber(rho(id))
  const pool = CANDIDATES.filter((id) => id !== from && (PARTS_OF[id] ?? []).includes(part.id))
  const fit = pool.filter((id) => value(id) <= lim * (1 - CLEAR))
  // falsch: leichter als der alte Werkstoff, aber nicht leicht genug
  const miss = pool.filter((id) => value(id) >= lim * (1 + CLEAR) && value(id) <= value(from) * (1 - CLEAR))
  if (fit.length === 0 || miss.length < 2) return null
  const right = rng.pick(fit)
  const others = rng.shuffle(miss).slice(0, 3)
  const label = (id: string) => T`${nameOf(id)} ($${givUnit(rho(id), U.gcm3)}$)`
  const choose: Choice[] = rng.shuffle([
    { id: 'richtig', content: label(right), correct: true },
    ...others.map((id, i) => ({ id: `falsch-${i + 1}`, content: label(id), correct: false, errorRuleId: 'wk-ek-ziel-grenze', whyWrong: wkErrorRule('wk-ek-ziel-grenze').why })),
  ])
  const steps: GuidedStep[] = [
    {
      id: 'grenze',
      title: 'Höchste Dichte',
      question: T`Wie dicht darf der neue Werkstoff höchstens sein?`,
      choices: wkChoices(rng, { key: latex(limit), content: `$${latex(limit)}$` }, wrong, focus),
      hint: T`Bei gleicher Form gilt $\frac{m_\text{neu}}{m_\text{alt}} = \frac{\rho_\text{neu}}{\rho_\text{alt}}$. Wie viel Prozent der alten Masse dürfen höchstens bleiben?`,
      explanation: {
        detailed: T`Mindestens ${x} % leichter heißt: höchstens $${100 - x}\,\%$ der alten Masse bleiben. Bei gleicher Form gilt das auch für die Dichte: $\rho_\text{max} = ${giv(rOld)}\,\mathrm{g/cm^3} \cdot ${giv(rat(100 - x, 100))} ${rel(limit)} ${latex(limit)}$.`,
        short: T`$\rho_\text{max} = \rho_\text{alt} \cdot (1 - ${giv(rat(x, 100))}) ${rel(limit)} ${latex(limit)}$`,
      },
      established: T`\rho_\text{max} = ${giv(rOld)}\,\mathrm{g/cm^3} \cdot ${giv(rat(100 - x, 100))} ${rel(limit)} ${latex(limit)}`,
      cards: C,
    },
    {
      id: 'werkstoff',
      title: 'Werkstoff wählen',
      question: 'Welcher dieser Werkstoffe schafft die Ersparnis?',
      choices: choose,
      hint: 'Vergleiche jede Dichte mit der Grenze aus dem ersten Schritt.',
      explanation: {
        detailed: T`Nur ${nameOf(right)} bleibt mit $${givUnit(rho(right), U.gcm3)}$ unter $${latex(limit)}$. Die anderen sind zwar leichter als ${nameOf(from)}, sparen aber weniger als ${x} %.`,
        short: T`${nameOf(right)}: $${givUnit(rho(right), U.gcm3)} < ${latex(limit)}$`,
      },
      established: T`\rho_\text{${short(right)}} = ${givUnit(rho(right), U.gcm3)} < ${latex(limit)}`,
      cards: C,
    },
  ]
  if (steps[0].choices.length < 3) return null
  const saving = toPercent(ratDiv(ratSub(rOld, rho(right)), rOld))
  return {
    task: {
      ref,
      instruction: 'Werkstoff für den Leichtbau wählen',
      note: T`${part.text} aus ${nameOf(from)} ($${rhoTex(from)}$) soll in gleicher Form aus einem anderen Werkstoff gefertigt werden und dabei mindestens ${x} % leichter werden.`,
      functionLatex: T`${rhoTex(from)}, \quad \text{Ersparnis} \geq ${x}\,\%`,
      steps,
      cards: C,
      resultText: T`${nameOf(right)}: Das Teil wird damit etwa $${percent(saving)}$ leichter.`,
      resultQuestion: 'Welcher dieser Werkstoffe schafft die Ersparnis?',
      resultFigure: propertyFigureId('dichte', [from, right, ...others]),
    },
    form: `ek-ziel:${level}:${x}:${part.id}`,
    substance: from,
  }
}

export const EK_DICHTE_GENERATORS: readonly WkGenerator[] = [
  {
    kind: 'ek-masse',
    part: 'dichte',
    weights: { 1: 1, 2: 1, 3: 1 },
    errors: ['wk-ek-masse-kehrwert', 'wk-ek-masse-dichte-durch-volumen', 'wk-ek-volumen-einheit', 'wk-ek-ersparnis-bezug-neu', 'wk-ek-ersparnis-anteil', 'wk-ek-ersparnis-faktor', 'wk-ek-dichteverhaeltnis-kehrwert', 'wk-ek-nur-volumen', 'wk-ek-dichte-differenz'],
    generate: (level, rng, ref, focus) => (level === 1 ? massG(level, rng, ref, focus) : level === 2 ? massV(level, rng, ref, focus) : massK(level, rng, ref, focus)),
    example: (level, rng, sub) => (level === 1 ? massG(level, rng, { level, seed: 1 }) : level === 2 ? massV(level, rng, { level, seed: 1 }, undefined, sub) : massK(level, rng, { level, seed: 1 })),
  },
  {
    kind: 'ek-schwimmt',
    part: 'dichte',
    weights: { 1: 1, 2: 1 },
    errors: ['wk-ek-dichte-kehrwert', 'wk-ek-dichte-produkt', 'wk-ek-schwimmt-richtung', 'wk-ek-dichteverhaeltnis-kehrwert', 'wk-ek-dichte-differenz', 'wk-ek-nur-volumen'],
    generate: (level, rng, ref, focus) => (level === 1 ? floatG(level, rng, ref, focus) : floatV(level, rng, ref, focus)),
    example: (level, rng) => (level === 1 ? floatG(level, rng, { level, seed: 1 }) : floatV(level, rng, { level, seed: 1 })),
  },
  {
    kind: 'ek-ziel',
    part: 'dichte',
    weights: { 3: 1 },
    errors: ['wk-ek-ersparnis-anteil', 'wk-ek-ersparnis-bezug-neu', 'wk-ek-ziel-grenze'],
    generate: (level, rng, ref, focus) => targetK(level, rng, ref, focus),
    example: (level, rng) => targetK(level, rng, { level, seed: 1 }),
  },
]

