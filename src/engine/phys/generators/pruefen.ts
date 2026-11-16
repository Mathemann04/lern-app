import type { GuidedStep } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import type { Level, TaskRef } from '../../tasks/taskNumber.ts'
import {
  CONFUSED,
  CONSTANTS,
  type Law,
  LAWS,
  type Substitution,
  UNIT_LETTERS,
  type Written,
  askable,
  baseLatex,
  derivedIn,
  formulaLatex,
  formulaLevel,
  gramLatex,
  lawById,
  lawLatex,
  legend,
  ordered,
  qty,
  qtyDim,
  sameDims,
  solveFor,
  substDim,
  substLatex,
  written,
} from '../formulas.ts'
import { ONE } from '../../rational.ts'
import { type Dim, atomOf, dimOf, factor, factorMul, unit, unitLatex } from '../units.ts'
import { type PhysCalc, type PhysGenerator, type WrongValue, physChoices } from './shared.ts'

// Baustein „Einheiten prüfen“ (M10 Schritt 1a-2, docs/PHYSIK.md „Grundlagen“): Einheit einer Formel in SI-Basiseinheiten
// (Einheiten einsetzen, Hochzahlen je Basiseinheit zusammenzählen), abgeleitete Einheiten (N, J, W, Pa, Hz) auf
// Basiseinheiten zurückführen und auf Klausurniveau unter vier Formeln die finden, die stimmen kann. Die Formeln kommen
// aus den Gesetzen in formulas.ts, nach jeder Größe umgestellt. Typische Fehler: Formelzeichen als Einheit gelesen (m als
// Meter, W als Watt), Einheit auf der falschen Seite des Bruchstrichs, Quadrat am Meter vergessen, Hochzahl der Sekunde
// daneben, Gramm statt Kilogramm, Hochzahl nur an einem Teil der Einheit, Wurzel vergessen, Einheit verwechselt.

const T = String.raw

export const PRUEFEN_CARDS = { formel: 'phys-einheit-formel', basis: 'phys-si-basis' } as const

type Formula = { readonly law: Law; readonly q: string; readonly w: Written; readonly level: 1 | 2 | 3 }

const formulaOf = (law: Law, q: string): Formula => {
  const w = written(solveFor(law, q))
  return { law, q, w, level: formulaLevel(w) }
}

export const ALL_FORMULAS: readonly Formula[] = LAWS.flatMap((law) => askable(law).map((q) => formulaOf(law, q)))

const sym = (id: string) => qty(id).sym
const unitTexOf = (u: string) => unitLatex(unit(u))
const derivedName: Readonly<Record<string, string>> = { N: 'Newton', J: 'Joule', W: 'Watt', Pa: 'Pascal', Hz: 'Hertz' }

// Definition einer abgeleiteten Einheit (Einheit, Gesetz, aus dem sie folgt)
const DEFINITION: Readonly<Record<string, { readonly law: string; readonly text: string }>> = {
  N: { law: 'newton', text: T`Ein Newton ist die Kraft, die $1\,\mathrm{kg}$ mit $1\,\mathrm{m/s^2}$ beschleunigt ($F = m a$).` },
  J: { law: 'arbeit', text: T`Ein Joule ist die Arbeit, die $1\,\mathrm{N}$ längs $1\,\mathrm{m}$ verrichtet ($W = F s$).` },
  W: { law: 'leistung-arbeit', text: T`Ein Watt ist die Leistung, die in $1\,\mathrm{s}$ die Arbeit $1\,\mathrm{J}$ verrichtet ($P = \frac{W}{t}$).` },
  Pa: { law: 'druck', text: T`Ein Pascal ist der Druck, den $1\,\mathrm{N}$ auf $1\,\mathrm{m^2}$ ausübt ($p = \frac{F}{A}$).` },
  Hz: { law: 'frequenz', text: T`Ein Hertz ist eine Schwingung je Sekunde ($f = \frac{1}{T}$).` },
}

// „1 mal Einheit“: bei Einheiten nur im Nenner als Bruch („\frac{1}{\mathrm{s}}“ statt „1\,\mathrm{1/s}“)
const oneOf = (tex: string) => {
  const m = /^\\mathrm\{1\/(.+)\}$/.exec(tex)
  return m ? T`\frac{1}{\mathrm{${m[1].replace(/^\((.*)\)$/, '$1')}}}` : T`1\,${tex}`
}

// Einheit einer abgeleiteten Einheit in Basiseinheiten als Gleichung: „1\,\mathrm{N} = 1\,\mathrm{kg{\cdot}m/s^2}“
const definitionLine = (atom: string) => T`1\,${unitTexOf(atom)} = ${oneOf(baseLatex(dimOf(unit(atom))))}`

// --- falsche Antworten ---

const wrongKey = (rule: string, latex: string): WrongValue => ({ rule, key: latex, content: `$${latex}$` })

// falsche Einheiten in SI-Basiseinheiten aus typischen Fehlern; leer (ohne Einheit) fällt weg
function resultWrongs(w: Written, right: Dim): WrongValue[] {
  const out: WrongValue[] = []
  const add = (rule: string, d: Dim | null) => {
    if (!d || sameDims(d, right)) return
    const tex = baseLatex(d)
    if (tex !== '') out.push(wrongKey(rule, tex))
  }
  // zuerst die Fehler beim Einsetzen (sie erklären eine falsche Einheit genauer), dann die beim Zusammenzählen; ergeben zwei
  // Fehler dieselbe Einheit, zählt der erste
  for (const [id] of ordered(w.terms)) if (UNIT_LETTERS.includes(sym(id)) && qty(id).unit !== sym(id)) add('phys-zeichen-einheit', substDim(w, { units: { [id]: sym(id) } }))
  for (const [id] of ordered(w.terms)) if (qty(id).unit !== '') add('phys-kehrwert-einheit', substDim(w, { flip: id }))
  add('phys-potenz-teil', substDim(w, {}, { firstAtomOnly: true }))
  if (w.root) add('phys-einheit-wurzel', substDim(w, {}, { noRoot: true }))
  for (const [id] of ordered(w.terms)) if (CONFUSED[qty(id).unit]) add('phys-einheit-verwechselt', substDim(w, { units: { [id]: CONFUSED[qty(id).unit] } }))
  const [L, M, Tm] = [right[0], right[1], right[2]]
  if (Math.abs(L) >= 2) add('phys-quadrat-vergessen', right.map((x, i) => (i === 0 ? x - Math.sign(x) : x)))
  if (Tm !== 0) for (const step of [1, -1]) add('phys-hochzahl-zeit', right.map((x, i) => (i === 2 ? x + step : x)))
  if (M !== 0) out.push(wrongKey('phys-gramm-statt-kg', gramLatex(right)))
  return out
}

// falsche Fassungen der eingesetzten Einheiten
function substWrongs(w: Written): WrongValue[] {
  const right = substLatex(w)
  const out: WrongValue[] = []
  const add = (rule: string, sub: Substitution) => {
    const tex = substLatex(w, sub)
    if (tex !== right) out.push(wrongKey(rule, tex))
  }
  for (const [id] of ordered(w.terms)) if (UNIT_LETTERS.includes(sym(id)) && qty(id).unit !== sym(id)) add('phys-zeichen-einheit', { units: { [id]: sym(id) } })
  for (const [id] of ordered(w.terms)) if (qty(id).unit !== '') add('phys-kehrwert-einheit', { flip: id })
  for (const [id] of ordered(w.terms)) if (CONFUSED[qty(id).unit]) add('phys-einheit-verwechselt', { units: { [id]: CONFUSED[qty(id).unit] } })
  return out
}

// falsche Basiseinheiten einer abgeleiteten Einheit (Schritt „In Basiseinheiten“)
function derivedWrongs(atom: string): WrongValue[] {
  const right = dimOf(unit(atom))
  const out: WrongValue[] = []
  if (Math.abs(right[0]) >= 2) out.push(wrongKey('phys-quadrat-vergessen', baseLatex(right.map((x, i) => (i === 0 ? x - Math.sign(x) : x)))))
  for (const step of [1, -1]) {
    const d = right.map((x, i) => (i === 2 ? x + step : x))
    if (baseLatex(d) !== '') out.push(wrongKey('phys-hochzahl-zeit', baseLatex(d)))
  }
  if (right[1] !== 0) out.push(wrongKey('phys-gramm-statt-kg', gramLatex(right)))
  return out
}

// --- Texte ---

// Hochzahlen je Basiseinheit zusammengezählt, z. B. „$\mathrm{kg}$: $1$, $\mathrm{m}$: $1 + 2 = 3$, $\mathrm{s}$: $-2$“
function exponentSums(w: Written): string {
  const names: readonly [number, string][] = [
    [1, 'kg'],
    [0, 'm'],
    [2, 's'],
    [3, 'A'],
  ]
  const parts: string[] = []
  for (const [i, name] of names) {
    const contributions: number[] = []
    for (const [id, e] of ordered(w.terms)) {
      if (qty(id).unit === '') continue
      const d = dimOf(unit(qty(id).unit))
      if (d[i] !== 0) contributions.push(d[i] * e)
    }
    if (contributions.length === 0) continue
    const sum = contributions.reduce((a, b) => a + b, 0)
    const expr = contributions.map((c, k) => (k === 0 ? String(c) : c < 0 ? `- ${-c}` : `+ ${c}`)).join(' ')
    const value = contributions.length > 1 ? `${expr} = ${sum}` : String(sum)
    parts.push(T`$\mathrm{${name}}$: $${value}$`)
  }
  return parts.join(', ')
}

// welche Einheit für welches Zeichen
function unitList(w: Written): string {
  const items = ordered(w.terms).map(([id]) => (qty(id).unit === '' ? T`$${sym(id)}$ ohne Einheit` : T`$${sym(id)}$ in $${unitTexOf(qty(id).unit)}$`))
  return items.length === 1 ? items[0] : `${items.slice(0, -1).join(', ')} und ${items.at(-1)}`
}

const hasNumber = (w: Written) => !(w.k.pi === 0 && w.k.r.n === w.k.r.d) || !(w.outer.pi === 0 && w.outer.r.n === w.outer.r.d)
const hasAngle = (w: Written) => w.terms.some(([id]) => qty(id).unit.includes('rad'))

function substExplanation(w: Written, q: string) {
  const subst = substLatex(w)
  const extra = [hasNumber(w) ? T`Zahlen wie $2$ oder $\pi$ haben keine Einheit und fallen weg.` : '', w.root ? 'Die Wurzel bleibt stehen.' : ''].filter((x) => x !== '').join(' ')
  return {
    detailed: `Für jedes Zeichen kommt die Einheit seiner Größe hinein: ${unitList(w)}. ${extra} Also $[${sym(q)}] = ${subst}$.`.replace(/\s+/g, ' ').trim(),
    short: T`$[${sym(q)}] = ${subst}$`,
  }
}

function resultExplanation(w: Written, q: string, right: Dim) {
  const base = baseLatex(right)
  const angle = hasAngle(w) ? T` Der Radiant ist eine Zahl (Bogen durch Radius) und fällt weg: $\mathrm{rad/s} = \mathrm{1/s}$.` : ''
  const derived = derivedIn(w)
  const replaced = derived.length > 0 ? ` Dafür ${derived.length === 1 ? 'wird' : 'werden'} ${derived.map((a) => `$${definitionLine(a)}$`).join(' und ')} eingesetzt.` : ''
  const root = w.root ? ' Unter der Wurzel halbieren sich die Hochzahlen.' : ''
  return {
    detailed: `Hochzahlen je Basiseinheit zusammenzählen, Zähler plus, Nenner minus:${replaced} ${exponentSums(w)}.${root}${angle} Zusammen: $[${sym(q)}] = ${base}$.`.replace(/\s+/g, ' '),
    short: T`$[${sym(q)}] = ${base}$`,
  }
}

const SUBST_HINT = T`Schreibe für jedes Zeichen die Einheit seiner Größe hin; was in der Formel unten steht, kommt auch unten hin. Zahlen wie $\frac{1}{2}$ oder $2\pi$ haben keine Einheit.`
const RESULT_HINT = 'Ersetze Newton, Joule und Watt durch Basiseinheiten und zähle dann die Hochzahlen je Basiseinheit zusammen: im Zähler plus, im Nenner minus. Unter einer Wurzel halbieren sie sich.'

// --- Aufgaben ---

// Einheit einer Formel: Grundlagen ein Schritt, Vertiefung Einsetzen und Ergebnis (abgeleitete Einheiten im Text erklärt),
// Klausurniveau dazu ein Schritt „In Basiseinheiten“ für eine abgeleitete Einheit
function formulaTask(level: Level, rng: Rng, ref: TaskRef, focus: string | undefined, f: Formula, contextIndex: number, mode: 'formel' | 'basis'): PhysCalc | null {
  const { law, q, w } = f
  const context = mode === 'basis' ? '' : law.contexts[contextIndex]
  const right = substDim(w)!
  const base = baseLatex(right)
  const cards = mode === 'basis' ? [PRUEFEN_CARDS.basis] : [PRUEFEN_CARDS.formel]
  const derived = derivedIn(w)
  const steps: GuidedStep[] = []
  const shownLaw = lawLatex(law)
  const formula = formulaLatex(w)

  if (level >= 2) {
    const choices = physChoices(rng, { key: substLatex(w), content: `$${substLatex(w)}$` }, substWrongs(w), focus)
    if (choices.length < 3) return null
    steps.push({
      id: 'einsetzen',
      title: 'Einheiten einsetzen',
      question: T`Was steht rechts, wenn du für jedes Zeichen die Einheit seiner Größe einsetzt?`,
      choices,
      hint: SUBST_HINT,
      explanation: substExplanation(w, q),
      established: T`[${sym(q)}] = ${substLatex(w)}`,
      cards,
    })
  }
  // Zwischenschritt „In Basiseinheiten“ nur für eine abgeleitete Einheit, die nicht schon das Ergebnis ist (sonst nähme er
  // die Schlussfrage vorweg, z. B. „1 N = ?“ bei der Gravitationskraft) und die nicht die gesuchte Einheit ist
  const inner = derived.filter((a) => baseLatex(dimOf(unit(a))) !== base && !unit(qty(q).unit).some((t) => t.atom === a))
  if (level === 3 && inner.length > 0) {
    const atom = rng.pick(inner)
    const choices = physChoices(rng, { key: baseLatex(dimOf(unit(atom))), content: `$${baseLatex(dimOf(unit(atom)))}$` }, derivedWrongs(atom), focus)
    if (choices.length < 3) return null
    steps.push({
      id: 'basis',
      title: 'In Basiseinheiten',
      question: T`Was ist $1\,${unitTexOf(atom)}$ in SI-Basiseinheiten?`,
      choices,
      hint: `Wie ist das ${derivedName[atom]} festgelegt? ${DEFINITION[atom].text}`,
      explanation: { detailed: `${DEFINITION[atom].text} Also $${definitionLine(atom)}$.`, short: `$${definitionLine(atom)}$` },
      established: definitionLine(atom),
      cards: [PRUEFEN_CARDS.basis],
    })
  }
  const resultChoices = physChoices(rng, { key: base, content: `$${base}$` }, resultWrongs(w, right), focus)
  if (resultChoices.length < 3) return null
  const isBasis = mode === 'basis'
  steps.push({
    id: 'ergebnis',
    title: 'Ergebnis',
    question: isBasis ? T`Was ist $1\,${unitTexOf(qty(q).unit)}$ in SI-Basiseinheiten?` : level === 1 ? 'Welche Einheit hat die rechte Seite, in SI-Basiseinheiten?' : 'Welche Einheit ergibt sich in SI-Basiseinheiten?',
    choices: resultChoices,
    hint: level === 1 ? T`Setze für jedes Zeichen die Einheit seiner Größe ein und fasse zusammen: Hochzahlen im Zähler plus, im Nenner minus.` : RESULT_HINT,
    explanation: resultExplanation(w, q, right),
    established: isBasis ? T`1\,${unitTexOf(qty(q).unit)} = ${oneOf(base)}` : T`[${sym(q)}] = ${base}`,
    cards: isBasis ? [PRUEFEN_CARDS.basis, PRUEFEN_CARDS.formel] : cards,
  })

  // Text: Situation, Gesetz, bei umgestellten Formeln die Formel nach der gesuchten Größe; auf Vertiefung abgeleitete
  // Einheiten als Hilfe
  const shown = law.shown ?? law.lhs
  const solved = q === shown ? '' : T` Nach $${sym(q)}$ umgestellt: $${formula}$.`
  const given = level === 2 && derived.length > 0 ? ` Es gilt ${derived.map((a) => `$${definitionLine(a)}$`).join(' und ')}.` : ''
  const constants = ordered(w.terms)
    .map(([id]) => id)
    .filter((id) => CONSTANTS.includes(id))
  const known = constants.length > 0 ? ` ${legend(law, constants, () => true)}` : ''
  const note = isBasis
    ? `${UNIT_INTRO[qty(q).unit] ?? ''} ${law.say} $${shownLaw}$.${known}${given}`.trim()
    : `${context} ${law.say} $${shownLaw}$.${solved}${known}${given}`
  return {
    task: {
      ref,
      instruction: isBasis ? 'Führe auf SI-Basiseinheiten zurück' : 'Prüfe die Einheit',
      note,
      functionLatex: isBasis ? T`1\,${unitTexOf(qty(q).unit)} = \;?` : formula,
      steps,
      cards,
      resultLatex: isBasis ? T`1\,${unitTexOf(qty(q).unit)} = ${oneOf(base)}` : T`[${sym(q)}] = ${base}`,
    },
    form: `pruefen-${mode}:${level}:${law.id}:${q}${mode === 'basis' ? '' : `:${contextIndex}`}`,
    substance: `${law.id}-${q}`,
  }
}

const UNIT_INTRO: Readonly<Record<string, string>> = {
  N: 'Das Newton ist die Einheit der Kraft.',
  J: 'Das Joule ist die Einheit der Arbeit und der Energie.',
  W: 'Das Watt ist die Einheit der Leistung.',
  Pa: 'Das Pascal ist die Einheit des Drucks.',
  Hz: 'Das Hertz ist die Einheit der Frequenz.',
}

// Abgeleitete Einheiten auf Basiseinheiten zurückführen: Gesetz und gesuchte Größe je Stufe
export const BASIS_TASKS: readonly { readonly law: string; readonly q: string; readonly level: 1 | 2 | 3 }[] = [
  { law: 'newton', q: 'F', level: 1 },
  { law: 'gewicht', q: 'F_G', level: 1 },
  { law: 'frequenz', q: 'f', level: 1 },
  { law: 'drehzahl', q: 'f', level: 1 },
  { law: 'epot', q: 'E', level: 2 },
  { law: 'ekin', q: 'E', level: 2 },
  { law: 'arbeit', q: 'W', level: 2 },
  { law: 'druck', q: 'pd', level: 2 },
  { law: 'hubleistung', q: 'P', level: 2 },
  { law: 'zentripetalkraft', q: 'F', level: 2 },
  { law: 'leistung-arbeit', q: 'P', level: 3 },
  { law: 'leistung-kraft', q: 'P', level: 3 },
  { law: 'federenergie', q: 'E', level: 3 },
  { law: 'arbeit', q: 'W', level: 3 },
  { law: 'druck', q: 'pd', level: 3 },
]

// Formeln je Stufe, die eine brauchbare Aufgabe ergeben (genug verschiedene falsche Antworten je Schritt)
function usable(f: Formula): boolean {
  const right = substDim(f.w)
  if (!right || baseLatex(right) === '') return false
  const distinct = (list: WrongValue[], right: string) => new Set(list.map((x) => x.key).filter((k) => k !== right)).size
  if (distinct(resultWrongs(f.w, right), baseLatex(right)) < 2) return false
  if (f.level >= 2 && distinct(substWrongs(f.w), substLatex(f.w)) < 2) return false
  return true
}

const POOL: Readonly<Record<1 | 2 | 3, readonly Formula[]>> = {
  1: ALL_FORMULAS.filter((f) => f.level === 1 && usable(f)),
  2: ALL_FORMULAS.filter((f) => f.level === 2 && usable(f)),
  3: ALL_FORMULAS.filter((f) => f.level === 3 && usable(f)),
}
export const formulaPool = (level: Level) => POOL[level as 1 | 2 | 3] ?? []

function einheitTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): PhysCalc | null {
  const pool = formulaPool(level)
  const f = (sub ? pool.find((x) => `${x.law.id}:${x.q}` === sub) : undefined) ?? rng.pick(pool)
  return formulaTask(level, rng, ref, focus, f, rng.int(0, f.law.contexts.length - 1), 'formel')
}

function basisTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): PhysCalc | null {
  const list = BASIS_TASKS.filter((b) => b.level === level)
  const b = (sub ? list.find((x) => x.law === sub) : undefined) ?? rng.pick(list)
  const law = lawById(b.law)
  const f = formulaOf(law, b.q)
  return formulaTask(level, rng, ref, focus, { ...f, level: b.level }, 0, 'basis')
}

// --- Klausurniveau: Welche Formel kann stimmen? ---

type Candidate = { readonly rule: string; readonly w: Written }

// falsche Formeln: eine Größe auf die andere Seite des Bruchstrichs, Quadrat oder Wurzel vergessen; nur solche, deren
// Einheit nicht zur gesuchten Größe passt
function candidates(f: Formula): Candidate[] {
  const right = qtyDim(f.q)
  const out: Candidate[] = []
  const add = (rule: string, w: Written) => {
    const d = substDim(w)
    if (!d || sameDims(d, right)) return
    if (out.some((c) => formulaLatex(c.w) === formulaLatex(w)) || formulaLatex(w) === formulaLatex(f.w)) return
    out.push({ rule, w })
  }
  // ganz umgedreht (Zähler und Nenner vertauscht, die Zahl bleibt), dann je eine Größe auf die andere Seite
  add('phys-formel-bruch', { ...f.w, terms: f.w.terms.map(([x, e]) => [x, -e] as const) })
  for (const [id] of f.w.terms) if (qty(id).unit !== '') add('phys-formel-bruch', { ...f.w, terms: f.w.terms.map(([x, e]) => [x, x === id ? -e : e] as const) })
  if (f.w.root) add('phys-formel-potenz', { q: f.w.q, root: false, outer: factor(ONE), k: factorMul(f.w.outer, f.w.k), terms: f.w.terms })
  for (const [id, e] of f.w.terms) if (Math.abs(e) === 2) add('phys-formel-potenz', { ...f.w, terms: f.w.terms.map(([x, y]) => [x, x === id ? Math.sign(y) : y] as const) })
  return out
}

const CHECK_POOL: readonly Formula[] = ALL_FORMULAS.filter((f) => f.level >= 2 && candidates(f).length >= 2)
export const checkPool = () => CHECK_POOL

function checkTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): PhysCalc | null {
  const f = (sub ? CHECK_POOL.find((x) => `${x.law.id}:${x.q}` === sub) : undefined) ?? rng.pick(CHECK_POOL)
  const right = qtyDim(f.q)
  const qUnit = qty(f.q).unit
  const qBase = baseLatex(right)
  const steps: GuidedStep[] = []
  const cards = [PRUEFEN_CARDS.formel]
  const derived = unit(qUnit).some((t) => ['N', 'J', 'W', 'Pa', 'Hz'].includes(t.atom))

  // Schritt 1 (bei Einheiten mit Newton, Joule, Watt …): Welche Einheit muss herauskommen?
  if (derived) {
    const wrong: WrongValue[] = []
    if (Math.abs(right[0]) >= 2) wrong.push(wrongKey('phys-quadrat-vergessen', baseLatex(right.map((x, i) => (i === 0 ? x - Math.sign(x) : x)))))
    for (const step of [1, -1]) {
      const d = right.map((x, i) => (i === 2 ? x + step : x))
      if (baseLatex(d) !== '') wrong.push(wrongKey('phys-hochzahl-zeit', baseLatex(d)))
    }
    if (right[1] !== 0) wrong.push(wrongKey('phys-gramm-statt-kg', gramLatex(right)))
    const choices = physChoices(rng, { key: qBase, content: `$${qBase}$` }, wrong, focus)
    if (choices.length < 3) return null
    const atoms = unit(qUnit).filter((t) => ['N', 'J', 'W', 'Pa', 'Hz'].includes(t.atom)).map((t) => t.atom)
    steps.push({
      id: 'ziel',
      title: 'Einheit der gesuchten Größe',
      question: T`Welche Einheit muss für $${sym(f.q)}$ herauskommen, in SI-Basiseinheiten?`,
      choices,
      hint: T`$${sym(f.q)}$ hat die Einheit $${unitTexOf(qUnit)}$. Ersetze ${atoms.map((a) => T`$\mathrm{${atomOf(a).tex}}$`).join(' und ')} durch Basiseinheiten.`,
      explanation: {
        detailed: unit(qUnit).length === 1 && unit(qUnit)[0].exp === 1 ? `${DEFINITION[atoms[0]].text} Also $${definitionLine(atoms[0])}$.` : T`${atoms.map((a) => `$${definitionLine(a)}$`).join(', ')}. Damit ist $${unitTexOf(qUnit)} = ${qBase}$.`,
        short: T`$[${sym(f.q)}] = ${qBase}$`,
      },
      established: T`[${sym(f.q)}] = ${unitTexOf(qUnit)} = ${qBase}`,
      cards: [PRUEFEN_CARDS.basis],
    })
  }

  const wrong: WrongValue[] = candidates(f).map((c) => ({ rule: c.rule, key: formulaLatex(c.w), content: `$${formulaLatex(c.w)}$` }))
  const choices = physChoices(rng, { key: formulaLatex(f.w), content: `$${formulaLatex(f.w)}$` }, wrong, focus)
  if (choices.length < 3) return null
  const unitOfChoice = (content: string) => {
    const c = candidates(f).find((x) => `$${formulaLatex(x.w)}$` === content)
    return baseLatex(substDim(c ? c.w : f.w)!)
  }
  const others = choices.filter((c) => !c.correct).map((c) => T`bei ${c.content} kommt $${unitOfChoice(c.content)}$ heraus`)
  steps.push({
    id: 'formel',
    title: 'Formel prüfen',
    question: T`Welche Formel für $${sym(f.q)}$ kann stimmen?`,
    choices,
    hint: T`Setze in jede Formel die Einheiten ein und vergleiche mit der Einheit von $${sym(f.q)}$: $${qBase}$.`,
    explanation: {
      detailed: T`Nur bei $${formulaLatex(f.w)}$ passt die Einheit: $[${sym(f.q)}] = ${substLatex(f.w)} = ${qBase}$. Dagegen ${others.join(', ')}. Passende Einheiten zeigen nur, dass die Formel stimmen kann; Zahlen wie $\frac{1}{2}$ prüfen sie nicht.`,
      short: T`$[${sym(f.q)}] = ${substLatex(f.w)} = ${qBase}$`,
    },
    established: formulaLatex(f.w),
    cards,
  })
  const contextIndex = rng.int(0, f.law.contexts.length - 1)
  const context = f.law.contexts[contextIndex]
  return {
    task: {
      ref,
      instruction: 'Welche Formel kann stimmen?',
      note: `${context} Gesucht ist $${sym(f.q)}$ in $${unitTexOf(qUnit)}$. ${legend(f.law, ordered(f.w.terms).map(([id]) => id), () => true)}`,
      functionLatex: T`${sym(f.q)} = \;?`,
      steps,
      cards,
      resultLatex: formulaLatex(f.w),
    },
    form: `pruefen-check:${level}:${f.law.id}:${f.q}:${contextIndex}`,
    substance: `${f.law.id}-${f.q}`,
  }
}

const RULES = [
  'phys-zeichen-einheit',
  'phys-kehrwert-einheit',
  'phys-quadrat-vergessen',
  'phys-hochzahl-zeit',
  'phys-gramm-statt-kg',
  'phys-potenz-teil',
  'phys-einheit-wurzel',
  'phys-einheit-verwechselt',
  'phys-formel-bruch',
  'phys-formel-potenz',
]
export const PRUEFEN_RULES = RULES

export const PRUEFEN_GENERATORS: readonly PhysGenerator[] = [
  {
    kind: 'einheit-formel',
    part: 'pruefen',
    weights: { 1: 2.7, 2: 2.6, 3: 1.3 },
    errors: RULES.slice(0, 8),
    generate: (level, rng, ref, focus) => einheitTask(level, rng, ref, focus),
    example: (level, rng, sub) => einheitTask(level, rng, { level, seed: 1 }, undefined, sub),
  },
  {
    kind: 'einheit-basis',
    part: 'pruefen',
    weights: { 1: 0.3, 2: 0.4, 3: 0.4 },
    errors: RULES.slice(0, 8),
    generate: (level, rng, ref, focus) => basisTask(level, rng, ref, focus),
    example: (level, rng, sub) => basisTask(level, rng, { level, seed: 1 }, undefined, sub),
  },
  {
    kind: 'formel-pruefen',
    part: 'pruefen',
    weights: { 3: 1.3 },
    errors: ['phys-formel-bruch', 'phys-formel-potenz', 'phys-quadrat-vergessen', 'phys-hochzahl-zeit', 'phys-gramm-statt-kg'],
    generate: (level, rng, ref, focus) => checkTask(level, rng, ref, focus),
    example: (level, rng, sub) => checkTask(level, rng, { level, seed: 1 }, undefined, sub),
  },
]
