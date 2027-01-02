import type { Explanation } from '../explain/texts.ts'
import type { Choice, GuidedStep } from '../guided/types.ts'
import { type Rng, createRng } from '../random/rng.ts'
import { type Rational, ZERO, isZero, rat, ratAbs, ratAdd, ratDiv, ratMul, ratNeg, ratSign, ratSub, ratToNumber } from '../rational.ts'
import { type TaskRef, seedBlock } from '../tasks/taskNumber.ts'
import { type MechAnswer, type MechAnswerWrong, UNIT_KN, freeWrongs } from './free.ts'
import type { Pt } from './planar.ts'
import { type Force, type NodePlan, type Truss, type TrussLoad, type TrussSolution, type TrussUnit, type ZeroFind, countTruss, divForce, findZeroRods, forceTex, forceValue, isExactDecimal, isSupported, isZeroForce, planNode, ratForce, reactionList, rodLength, rodVector, rodsAt, round2, rulesFindAll, shareOf, signOf, slopeOf, solveTruss } from './truss.ts'
import { TRUSS_R as R } from './trussErrorRules.ts'
import { type JointFigure, type TrussFigure, jointFigure, solvedFigure, trussFigure } from './trussFigure.ts'
import { CARD_FACHWERK, CARD_KNOTEN, CARD_LAST, CARD_NULLSTAB, type Cand, SHARED_NOTE, T, type TrussTask, choice, freeDirections, list, loadKey, loadNames, loadValues, nodeName, options, rodNames, stabTex } from './trussKit.ts'
import { type Draft, type ShapeKind, draftOf } from './trussShapes.ts'
import { placeLoads, tapStep } from './trussZero.ts'

// Baustein „Knotenpunktverfahren“ der Fachwerke (M11 Schritt 5a): Lagerkräfte, Knoten mit höchstens zwei unbekannten
// Stabkräften, zwei Kräftesummen, am Ende die Stabkrafttabelle mit Zug und Druck. Alles exakt (truss.ts); gerundet wird nur für
// die Anzeige. Falsche Werte sind die Lösungen der falschen Gleichungen.

type Ctx = {
  readonly t: Truss
  readonly loads: readonly TrussLoad[]
  readonly names: readonly string[]
  readonly sol: TrussSolution
  readonly unit: TrussUnit
}

const tex = (c: Ctx, f: Force) => forceTex(f, c.unit)
const kindWord = (f: Force) => (isZeroForce(f) ? 'Nullstab' : signOf(f) > 0 ? 'Zugstab' : 'Druckstab')
const forceLine = (c: Ctx, rod: number, f: Force) => `$${stabTex(rod)} = ${tex(c, f)}$ (${kindWord(f)})`

// ---------------------------------------------------------------- Gleichung an einem Knoten

// Glied einer Kräftesumme: Vorzeichen, Anteil (leer = 1), Name; part: genauer Beitrag zur Summe (nur bei Bekannten)
type Term = { readonly sign: 1 | -1; readonly share: string; readonly name: string; readonly rod?: number; readonly part: Rational; readonly value: Force | null }

// Beitrag einer bekannten Stabkraft in Richtung der Achse: S·Δ/L = (coef/coef_L)·Δ
function partOf(c: Ctx, rod: number, node: number, axis: 'x' | 'y'): Rational {
  const S = c.sol.rods[rod]
  if (isZeroForce(S)) return ZERO
  const v = rodVector(c.t, rod, node)
  return ratMul(ratDiv(S.coef, rodLength(c.t, rod).coef), axis === 'x' ? v.dx : v.dy)
}

// Glieder der Kräftesumme am Knoten; zero: Nullstäbe, die schon weggelassen sind
function termsOf(c: Ctx, node: number, axis: 'x' | 'y', open: number, zero: ReadonlySet<number>): Term[] {
  const out: Term[] = []
  for (const rod of rodsAt(c.t, node)) {
    if (zero.has(rod) && rod !== open) continue
    const s = shareOf(c.t, rod, node, axis)
    if (s.sign === 0) continue
    out.push({ sign: s.sign, share: s.tex, name: stabTex(rod), rod, part: rod === open ? ZERO : partOf(c, rod, node, axis), value: rod === open ? null : c.sol.rods[rod] })
  }
  reactionList(c.t).forEach((r, i) => {
    if (r.node === node && r.axis === axis) out.push({ sign: 1, share: '', name: r.name, part: c.sol.reactions[i], value: ratForce(c.sol.reactions[i]) })
  })
  c.loads.forEach((l, i) => {
    const v = axis === 'x' ? l.fx : l.fy
    if (l.node === node && !isZero(v)) out.push({ sign: ratSign(v) > 0 ? 1 : -1, share: '', name: c.names[i], part: v, value: ratForce(ratAbs(v)) })
  })
  return out
}

const joinTerms = (terms: readonly Term[], body: (t: Term) => string) => terms.map((t, i) => `${t.sign < 0 ? '-' : i > 0 ? '+' : ''} ${t.share} ${body(t)}`.replace(/\s+/g, ' ').trim()).join(' ')
const eqTex = (axis: 'x' | 'y', terms: readonly Term[]) => T`\sum F_${axis} = 0\colon\ ${joinTerms(terms, (t) => t.name)} = 0`

// Zahlen eingesetzt: negative Werte in Klammern, Anteil mit Malpunkt
function insertedTex(c: Ctx, terms: readonly Term[]): string {
  const bare = (f: Force) => (c.unit === 'kN' ? forceTex(f, 'kN').replace(T`\,\mathrm{kN}`, '') : forceTex(f, 'F'))
  return `${joinTerms(terms, (t) => {
    if (t.value === null) return t.name
    const v = bare(t.value)
    return `${t.share ? T`\cdot ` : ''}${signOf(t.value) < 0 ? `(${v})` : v}`
  })} = 0`
}

// Lösung der Gleichung für die offene Stabkraft, wenn in Richtung der Achse die Strecke d (statt der richtigen) zählt
const solveFor = (c: Ctx, rod: number, known: Rational, d: Rational): Force => {
  const L = rodLength(c.t, rod)
  const q = ratDiv(ratNeg(known), d)
  return { coef: ratMul(q, L.coef), rad: isZero(q) ? 1n : L.rad }
}

type Eq = { readonly terms: readonly Term[]; readonly axis: 'x' | 'y'; readonly rod: number; readonly node: number; readonly value: Force }
type WrongEq = { readonly rule: string; readonly terms?: readonly Term[]; readonly value?: Force }

function equation(c: Ctx, node: number, axis: 'x' | 'y', rod: number, zero: ReadonlySet<number>): Eq {
  return { terms: termsOf(c, node, axis, rod, zero), axis, rod, node, value: c.sol.rods[rod] }
}

const sumParts = (terms: readonly Term[]) => terms.reduce((s, t) => ratAdd(s, t.part), ZERO)

// Typische falsche Gleichungen mit ihrer Lösung (falls sie sich exakt angeben lässt)
function wrongEquations(c: Ctx, eq: Eq): WrongEq[] {
  const out: WrongEq[] = []
  const v = rodVector(c.t, eq.rod, eq.node)
  const d = eq.axis === 'x' ? v.dx : v.dy
  const o = eq.axis === 'x' ? v.dy : v.dx
  const known = sumParts(eq.terms)
  const other = eq.axis === 'x' ? 'y' : 'x'
  const sgn = (r: Rational): Rational => (ratSign(r) < 0 ? rat(-1) : rat(1))
  const open = eq.terms.findIndex((t) => t.rod === eq.rod)
  const slanted = !isZero(o)
  const swapShare = (t: Term): Term => (t.rod !== undefined && t.share !== '' ? { ...t, share: shareOf(c.t, t.rod, eq.node, other).tex } : t)
  // Anteile vertauscht: bei allen schrägen Stäben
  if (eq.terms.some((t) => t.share !== '' && swapShare(t).share !== t.share)) {
    const terms = eq.terms.map(swapShare)
    const k = eq.terms.reduce((s, t) => {
      if (t.rod === undefined || t.rod === eq.rod || t.share === '') return ratAdd(s, t.part)
      const w = partOf(c, t.rod, eq.node, other)
      return ratAdd(s, ratMul(ratAbs(w), sgn(t.part)))
    }, ZERO)
    out.push({ rule: R.anteil, terms, value: solveFor(c, eq.rod, k, slanted ? ratMul(ratAbs(o), sgn(d)) : d) })
  }
  // offene Stabkraft nicht zerlegt
  if (slanted) out.push({ rule: R.nichtZerlegt, terms: eq.terms.map((t, i) => (i === open ? { ...t, share: '' } : t)), value: ratForce(ratNeg(ratMul(known, sgn(d)))) })
  // Vorzeichen eines Glieds
  if (eq.terms.length > 1) {
    const flip = eq.terms.map((t, i) => (i === open ? { ...t, sign: (t.sign === 1 ? -1 : 1) as 1 | -1 } : t))
    out.push({ rule: R.vorzeichen, terms: flip, value: solveFor(c, eq.rod, known, ratNeg(d)) })
  }
  // eine bekannte Kraft vergessen
  eq.terms.forEach((t, i) => {
    if (i === open || isZero(t.part) || eq.terms.length < 3) return
    out.push({ rule: R.vergessen, terms: eq.terms.filter((_, j) => j !== i), value: solveFor(c, eq.rod, ratSub(known, t.part), d) })
  })
  // malgenommen statt geteilt (nur beim Auflösen)
  if (slanted) {
    const L = rodLength(c.t, eq.rod)
    // −K·d/L = −K·d/(coef·√rad) = −K·d·√rad/(coef·rad)
    const k = ratDiv(ratNeg(ratMul(known, d)), ratMul(L.coef, rat(L.rad)))
    out.push({ rule: R.umstellen, value: { coef: k, rad: isZero(k) ? 1n : L.rad } })
  }
  return out
}

// Gleichung als Zahlenreihe, um gleichwertige Antworten auszuschließen: je Name der Faktor, durch den ersten geteilt
function eqKey(c: Ctx, eq: Eq, terms: readonly Term[]): string {
  const num = (t: Term) => {
    if (t.share === '') return t.sign
    const s = slopeOf(c.t, t.rod!, eq.node)
    const a = shareOf(c.t, t.rod!, eq.node, 'x')
    return t.sign * (t.share === a.tex ? Math.abs(s.h) / s.hypValue : Math.abs(s.v) / s.hypValue)
  }
  const first = num(terms[0])
  return [...terms].map((t) => `${t.name}:${(num(t) / first).toFixed(6)}`).join(';')
}

const apart = (a: Force, b: Force) => Math.abs(forceValue(a) - forceValue(b)) > Math.max(0.02 * Math.abs(forceValue(b)), 0.02)

// ---------------------------------------------------------------- Schritte am Knoten

const slopeWords = (c: Ctx, rods: readonly number[], node: number) => {
  const slanted = rods.filter((r) => shareOf(c.t, r, node, 'x').tex !== '')
  if (slanted.length === 0) return ''
  return ` ${slanted
    .map((r) => {
      const s = slopeOf(c.t, r, node)
      return `Stab ${r + 1} hat das Steigungsdreieck ${Math.abs(s.h)} waagrecht, ${Math.abs(s.v)} senkrecht, schräg $${s.hyp}$.`
    })
    .join(' ')}`
}

function pictureStep(rng: Rng, c: Ctx, node: number): GuidedStep | null {
  const good = jointFigure(c.t, c.loads, node, c.names)
  const show = (f: JointFigure, title: string): JointFigure => ({ ...f, compact: true, title })
  const wrongs: { fig: JointFigure; text: string; rule: string; why: Explanation }[] = []
  const outer = good.arrows.filter((a) => a.kind !== 'rod')
  const rods = good.arrows.filter((a) => a.kind === 'rod')
  const drop = rng.pick(outer.length > 0 ? outer : rods)
  wrongs.push({
    fig: { ...good, arrows: good.arrows.filter((a) => a !== drop) },
    text: `Bild ohne $${drop.label}$`,
    rule: R.vergessen,
    why: { detailed: `Hier fehlt $${drop.label}$. Am freigeschnittenen Knoten stehen alle Kräfte, die dort angreifen: Stäbe, Lasten und Lagerkräfte.`, short: `$${drop.label}$ fehlt.` },
  })
  const press = rng.pick(rods)
  wrongs.push({
    fig: { ...good, arrows: good.arrows.map((a) => (a === press ? { ...a, push: true } : a)) },
    text: `Bild mit $${press.label}$ auf den Knoten zu`,
    rule: R.pfeil,
    why: { detailed: `$${press.label}$ zeigt hier auf den Knoten, ist also als Druck angesetzt. Wir setzen **jede** Stabkraft als Zug an, der Pfeil zeigt vom Knoten weg. Dann sagt das Vorzeichen am Ende, ob es Zug oder Druck ist.`, short: `$${press.label}$ ist als Druck angesetzt.` },
  })
  const others = rods.filter((r) => r !== press)
  const lost = others.length > 0 ? rng.pick(others) : null
  if (lost)
    wrongs.push({
      fig: { ...good, arrows: good.arrows.filter((a) => a !== lost) },
      text: `Bild ohne $${lost.label}$`,
      rule: R.vergessen,
      why: { detailed: `Hier fehlt $${lost.label}$: Jeder Stab, der am Knoten endet, wird durchgeschnitten und zieht mit seiner Stabkraft.`, short: `$${lost.label}$ fehlt.` },
    })
  const choices: Choice[] = rng.shuffle([
    { ...choice('richtig', `Bild mit ${list(good.arrows.map((a) => `$${a.label}$`))}, alle Stabkräfte vom Knoten weg`, true), statics: show(good, `Knoten ${nodeName(node)}, Vorschlag`) },
    ...wrongs.slice(0, 3).map((w, i) => ({ ...choice(`falsch-${i}`, w.text, false, w.rule, w.why), statics: show(w.fig, `Knoten ${nodeName(node)}, Vorschlag`) })),
  ])
  return {
    id: `bild-${node}`,
    title: `Knoten ${nodeName(node)} freischneiden`,
    question: `Welches Bild zeigt den freigeschnittenen Knoten ${nodeName(node)}?`,
    choices,
    hint: 'Schneide jeden Stab durch, der am Knoten endet, und setz jede Stabkraft als Zug an. Dann kommen die äußeren Kräfte dazu.',
    explanation: { detailed: `Am Knoten ${nodeName(node)} greifen ${list(good.arrows.map((a) => `$${a.label}$`))} an. Alle Stabkräfte zeigen vom Knoten weg: als Zug angesetzt.`, short: 'Alle Kräfte am Knoten, Stabkräfte als Zug.' },
    cards: [CARD_KNOTEN],
  }
}

function equationStep(rng: Rng, c: Ctx, eq: Eq, zero: ReadonlySet<number>): GuidedStep | null {
  const right = `$${eqTex(eq.axis, eq.terms)}$`
  const keys = new Set([eqKey(c, eq, eq.terms)])
  const cands: Cand[] = []
  for (const w of rng.shuffle(wrongEquations(c, eq))) {
    if (!w.terms || w.terms.length === 0) continue
    const k = eqKey(c, eq, w.terms)
    if (keys.has(k)) continue
    keys.add(k)
    cands.push({ content: `$${eqTex(eq.axis, w.terms)}$`, rule: w.rule })
  }
  const choices = options(rng, right, cands)
  if (!choices) return null
  const dir = eq.axis === 'x' ? 'waagrechte' : 'senkrechte'
  return {
    id: `gl-${eq.node}-${eq.rod + 1}`,
    title: `Knoten ${nodeName(eq.node)}`,
    question: `Welche ${dir} Kräftesumme liefert $${stabTex(eq.rod)}$?`,
    statics: jointFigure(c.t, c.loads, eq.node, c.names, zero),
    choices,
    hint: `Geh die Pfeile ab: ${eq.axis === 'x' ? 'nach rechts plus, nach links minus' : 'nach oben plus, nach unten minus'}. Von schrägen Stabkräften zählt nur der Anteil in dieser Richtung, Kathete durch schräge Seite.`,
    explanation: {
      detailed: `In der ${dir}n Summe ist nur $${stabTex(eq.rod)}$ unbekannt.${slopeWords(c, eq.terms.flatMap((t) => (t.rod !== undefined ? [t.rod] : [])), eq.node)}`,
      short: right,
    },
    established: [eqTex(eq.axis, eq.terms)],
    cards: [CARD_KNOTEN],
  }
}

type Valued = { readonly step: GuidedStep; readonly wrongs: readonly MechAnswerWrong[] }

// Werte der falschen Gleichungen (auch für den freien Modus)
function wrongValues(c: Ctx, eq: Eq): { readonly rule: string; readonly value: Force }[] {
  const out: { rule: string; value: Force }[] = []
  if (!isZeroForce(eq.value)) out.push({ rule: R.vorzeichen, value: { coef: ratNeg(eq.value.coef), rad: eq.value.rad } })
  for (const w of wrongEquations(c, eq)) if (w.value && apart(w.value, eq.value) && !out.some((o) => !apart(o.value, w.value!))) out.push({ rule: w.rule, value: w.value })
  return out
}

function valueStep(rng: Rng, c: Ctx, eq: Eq, zero: ReadonlySet<number>, withEquation: boolean): Valued | null {
  const right = forceLine(c, eq.rod, eq.value)
  const values = wrongValues(c, eq)
  const misread: Cand[] = isZeroForce(eq.value) ? [] : [{ content: `$${stabTex(eq.rod)} = ${tex(c, eq.value)}$ (${signOf(eq.value) > 0 ? 'Druckstab' : 'Zugstab'})`, rule: R.zugDruck }]
  const cands = [...misread, ...rng.shuffle(values.map((w) => ({ content: forceLine(c, eq.rod, w.value), rule: w.rule })))]
  // „Zug und Druck verwechselt“ in zwei von drei Aufgaben dabei
  const choices = options(rng, right, rng.chance(0.66) ? cands : [...cands.slice(misread.length), ...misread])
  if (!choices) return null
  const line = eqTex(eq.axis, eq.terms)
  const sign = isZeroForce(eq.value) ? 'Die Stabkraft ist null.' : signOf(eq.value) > 0 ? 'Plus: Der Zug-Ansatz stimmt, es ist ein Zugstab.' : 'Minus: Die Kraft wirkt gegen den Zug-Ansatz, es ist ein Druckstab.'
  return {
    step: {
      id: `wert-${eq.node}-${eq.rod + 1}`,
      title: `Knoten ${nodeName(eq.node)}`,
      question: withEquation ? `Wie groß ist $${stabTex(eq.rod)}$, und ist es Zug oder Druck?` : `Jetzt die ${eq.axis === 'x' ? 'waagrechte' : 'senkrechte'} Kräftesumme: Wie groß ist $${stabTex(eq.rod)}$?`,
      statics: jointFigure(c.t, c.loads, eq.node, c.names, zero),
      choices,
      hint: withEquation ? 'Bekannte Kräfte einsetzen, auf die andere Seite bringen, dann durch den Anteil teilen. Und das Vorzeichen deuten.' : `Stell $\\sum F_${eq.axis} = 0$ am Knoten ${nodeName(eq.node)} auf und setz ein, was du schon kennst.`,
      explanation: { detailed: `${withEquation ? '' : `$${line}$. `}Eingesetzt: $${insertedTex(c, eq.terms)}$. Aufgelöst: $${stabTex(eq.rod)} = ${tex(c, eq.value)}$. ${sign}`, short: right },
      established: [`${stabTex(eq.rod)} = ${tex(c, eq.value)}${isZeroForce(eq.value) ? '' : T`\ \text{(${signOf(eq.value) > 0 ? 'Zug' : 'Druck'})}`}`],
      cards: [CARD_KNOTEN],
    },
    wrongs: values.map((w) => ({ rule: w.rule, value: forceValue(w.value) })),
  }
}

// beide Stabkräfte eines Knotens in einem Schritt (ab Stufe 4)
function bothStep(rng: Rng, c: Ctx, plan: NodePlan, zero: ReadonlySet<number>): GuidedStep | null {
  const eqs = plan.steps.map((s) => equation(c, plan.node, s.axis, s.rod, zero))
  if (eqs.length === 1) return valueStep(rng, c, eqs[0], zero, false)?.step ?? null
  const [e1, e2] = eqs
  // nach Stabnummer geordnet, gerechnet wird in der Reihenfolge der Gleichungen
  const line = (a: Force, b: Force) => {
    const both = [`${stabTex(e1.rod)} = ${tex(c, a)}`, `${stabTex(e2.rod)} = ${tex(c, b)}`]
    return `$${(e1.rod < e2.rod ? both : both.reverse()).join(',\\ ')}$`
  }
  const [lo, hi] = [e1.rod, e2.rod].sort((a, b) => a - b)
  const neg = (f: Force): Force => ({ coef: ratNeg(f.coef), rad: f.rad })
  const cands: Cand[] = []
  // falscher erster Wert, zweiter folgerichtig weitergerechnet
  const second = (first: Force): Force => {
    const L1 = rodLength(c.t, e1.rod)
    const v1 = rodVector(c.t, e1.rod, plan.node)
    const d1 = e2.axis === 'x' ? v1.dx : v1.dy
    const others = ratSub(sumParts(e2.terms), partOf(c, e1.rod, plan.node, e2.axis))
    const part = first.rad === L1.rad || isZero(first.coef) ? ratMul(ratDiv(first.coef, L1.coef), d1) : null
    const v2 = rodVector(c.t, e2.rod, plan.node)
    return part === null ? e2.value : solveFor(c, e2.rod, ratAdd(others, part), e2.axis === 'x' ? v2.dx : v2.dy)
  }
  for (const w of rng.shuffle(wrongValues(c, e1))) cands.push({ content: line(w.value, second(w.value)), rule: w.rule })
  for (const w of rng.shuffle(wrongValues(c, e2)).slice(0, 2)) cands.push({ content: line(e1.value, w.value), rule: w.rule })
  cands.push({ content: line(neg(e1.value), neg(e2.value)), rule: R.vorzeichen })
  const choices = options(rng, line(e1.value, e2.value), rng.shuffle(cands))
  if (!choices) return null
  const part = (e: Eq) => `$${eqTex(e.axis, e.terms)}$, eingesetzt $${insertedTex(c, e.terms)}$, also $${stabTex(e.rod)} = ${tex(c, e.value)}$ (${kindWord(e.value)}).`
  return {
    id: `werte-${plan.node}`,
    title: `Knoten ${nodeName(plan.node)}`,
    question: `Rechne Knoten ${nodeName(plan.node)}: Wie groß sind $${stabTex(lo)}$ und $${stabTex(hi)}$?`,
    statics: jointFigure(c.t, c.loads, plan.node, c.names, zero),
    choices,
    hint: `Fang mit der ${e1.axis === 'x' ? 'waagrechten' : 'senkrechten'} Kräftesumme an: Dort steht nur eine Unbekannte.`,
    explanation: { detailed: `${part(e1)} ${part(e2)}${slopeWords(c, [e1.rod, e2.rod], plan.node)}`, short: line(e1.value, e2.value) },
    established: eqs.map((e) => `${stabTex(e.rod)} = ${tex(c, e.value)}${isZeroForce(e.value) ? '' : T`\ \text{(${signOf(e.value) > 0 ? 'Zug' : 'Druck'})}`}`),
    cards: [CARD_KNOTEN],
  }
}

// Welcher Knoten als Nächstes? Nur richtig, wenn höchstens zwei Stabkräfte unbekannt sind
function nextNodeStep(rng: Rng, c: Ctx, plan: NodePlan, known: ReadonlySet<number>): GuidedStep | null {
  const open = (n: number) => rodsAt(c.t, n).filter((r) => !known.has(r)).length
  const bad = c.t.nodes.map((_, i) => i).filter((n) => open(n) > 2)
  if (bad.length < 2) return null
  const wrongs = rng.shuffle(bad).slice(0, 3)
  const choices = [plan.node, ...wrongs]
    .sort((a, b) => a - b)
    .map((n): Choice => {
      const k = open(n)
      const why = { detailed: `Am Knoten ${nodeName(n)} sind noch ${k} Stabkräfte unbekannt (${list(rodsAt(c.t, n).filter((r) => !known.has(r)).map((r) => `$${stabTex(r)}$`))}), aber ein Knoten liefert nur zwei Gleichungen.`, short: `Am Knoten ${nodeName(n)} sind ${k} Stabkräfte unbekannt.` }
      return { ...choice(n === plan.node ? 'richtig' : `falsch-${n}`, `Knoten ${nodeName(n)}`, n === plan.node, n === plan.node ? undefined : R.knotenwahl, why), arrow: `n${n}` }
    })
  return {
    id: `wahl-${plan.node}`,
    title: 'Nächster Knoten',
    question: 'An welchem dieser Knoten kannst du jetzt weiterrechnen?',
    statics: { ...trussFigure(c.t, c.loads, { loadNames: c.names, reactions: true, title: 'Fachwerk, bekannte Stäbe farbig', state: (r) => (known.has(r) ? stateOf(c, r) : undefined) }), dimsX: [], dimsY: [] },
    choices,
    hint: 'Zähl an jedem Knoten die Stäbe, deren Kraft du noch nicht kennst. Wie viele dürfen es höchstens sein?',
    explanation: { detailed: `Am Knoten ${nodeName(plan.node)} ${open(plan.node) === 1 ? 'ist nur noch eine Stabkraft' : 'sind nur noch zwei Stabkräfte'} unbekannt: ${list(plan.steps.map((s) => s.rod).sort((a, b) => a - b).map((r) => `$${stabTex(r)}$`))}. Dafür reichen die zwei Kräftesummen.`, short: `Knoten ${nodeName(plan.node)}: höchstens zwei Unbekannte.` },
    cards: [CARD_KNOTEN],
  }
}

const stateOf = (c: Ctx, r: number) => (isZeroForce(c.sol.rods[r]) ? 'null' : signOf(c.sol.rods[r]) > 0 ? 'zug' : 'druck') as 'null' | 'zug' | 'druck'

// ---------------------------------------------------------------- Lagerkräfte

type ReactionWrong = { readonly values: readonly Rational[]; readonly rule: string }

// Moment der Lasten um den Punkt p (gegen den Uhrzeigersinn positiv)
function loadMoment(c: Ctx, p: Pt): Rational {
  return c.loads.reduce((m, l) => {
    const at = c.t.nodes[l.node]
    const q = (v: number) => rat(Math.round(v * 4), 4)
    return ratAdd(m, ratSub(ratMul(q(at.x - p.x), l.fy), ratMul(q(at.y - p.y), l.fx)))
  }, ZERO)
}

function wrongReactions(c: Ctx): ReactionWrong[] {
  const rs = reactionList(c.t)
  const v = c.sol.reactions
  const out: ReactionWrong[] = []
  const iLos = rs.findIndex((r) => c.t.supports.find((s) => s.node === r.node)!.kind === 'los')
  if (iLos < 0) return []
  const los = rs[iLos]
  const along = rs.findIndex((r, i) => i !== iLos && r.axis === los.axis)
  const total = ratAdd(v[iLos], v[along])
  const withLos = (x: Rational): Rational[] => v.map((old, i) => (i === iLos ? x : i === along ? ratSub(total, x) : old))
  // Lager vertauscht, halbiert, Drehsinn falsch
  out.push({ values: withLos(v[along]), rule: R.lagerkraft })
  out.push({ values: withLos(ratDiv(total, rat(2))), rule: R.lagerkraft })
  out.push({ values: withLos(ratNeg(v[iLos])), rule: R.lagerkraft })
  // Richtung einer Lagerkraft in der anderen Achse
  const cross = rs.findIndex((r, i) => i !== iLos && i !== along && r.axis !== los.axis)
  if (cross >= 0 && !isZero(v[cross])) out.push({ values: v.map((x, i) => (i === cross ? ratNeg(x) : x)), rule: R.lagerkraft })
  // ganze Last am Festlager
  out.push({ values: withLos(total), rule: R.lagerkraft })
  return out
}

function reactionStep(rng: Rng, c: Ctx): GuidedStep | null {
  const rs = reactionList(c.t)
  const v = c.sol.reactions
  const line = (vs: readonly Rational[]) => `$${rs.map((r, i) => `${r.name} = ${tex(c, ratForce(vs[i]))}`).join(T`,\ `)}$`
  const choices = options(rng, line(v), rng.shuffle(wrongReactions(c)).map((w) => ({ content: line(w.values), rule: w.rule })))
  if (!choices) return null
  const iLos = rs.findIndex((r) => c.t.supports.find((s) => s.node === r.node)!.kind === 'los')
  const los = rs[iLos]
  const fest = c.t.supports.find((s) => s.kind === 'fest')!
  const p = c.t.nodes[fest.node]
  const q = c.t.nodes[los.node]
  const arm = los.axis === 'y' ? q.x - p.x : -(q.y - p.y)
  const M = loadMoment(c, p)
  // Momente ohne Einheit, mit F als Vielfaches
  const bare = forceTex(ratForce(M), c.unit).replace(T`\,\mathrm{kN}`, '')
  const armTex = `${Math.abs(arm)}`.replace('.', '{,}')
  const moment = T`\sum M^{(${fest.name})} = 0\colon\ ${arm < 0 ? '-' : ''}${armTex}\cdot ${los.name} ${ratSign(M) < 0 ? '' : '+'} ${bare} = 0`
  return {
    id: 'lagerkraefte',
    title: 'Lagerkräfte',
    question: 'Wie groß sind die Lagerkräfte am ganzen Fachwerk?',
    statics: trussFigure(c.t, c.loads, { loadNames: c.names, reactions: true, title: 'Fachwerk mit den Lagerkräften' }),
    choices,
    hint: `Das ganze Fachwerk ist ein starrer Körper. Momente um ${fest.name} liefern $${los.name}$, danach kommen die beiden Kräftesummen.`,
    explanation: {
      detailed: `$${moment}$, also $${los.name} = ${tex(c, ratForce(v[iLos]))}$. Aus den Kräftesummen folgen ${list(rs.flatMap((r, i) => (i === iLos ? [] : [`$${r.name} = ${tex(c, ratForce(v[i]))}$`])))}.`,
      short: line(v),
    },
    established: rs.map((r, i) => `${r.name} = ${tex(c, ratForce(v[i]))}`),
    cards: [CARD_KNOTEN, 'tm-gleichgewicht'],
  }
}

// ---------------------------------------------------------------- Reihenfolge der Knoten

// Rechenweg durch das ganze Fachwerk: immer ein Knoten, an dem höchstens zwei Stabkräfte fehlen; bevorzugt so, dass eine
// Gleichung genügt (planNode), sonst zwei Gleichungen zusammen
export function solveOrder(t: Truss, zero: readonly number[]): { readonly node: number | null; readonly rods: readonly number[] }[] {
  const known = new Set(zero)
  const out: { node: number | null; rods: readonly number[] }[] = zero.length > 0 ? [{ node: null, rods: [...zero].sort((a, b) => a - b) }] : []
  while (known.size < t.rods.length) {
    const open = (n: number) => rodsAt(t, n).filter((r) => !known.has(r))
    const nodes = t.nodes.map((_, i) => i).filter((n) => open(n).length > 0 && open(n).length <= 2)
    const node = nodes.find((n) => planNode(t, n, known) !== null) ?? nodes[0]
    if (node === undefined) return out
    const rods = open(node)
    rods.forEach((r) => known.add(r))
    out.push({ node, rods })
  }
  return out
}

// ---------------------------------------------------------------- Vorlagen

const SHAPES: Readonly<Record<number, readonly (readonly [ShapeKind, number, number])[]>> = {
  1: [['konsole', 1, 1], ['dreieck', 1, 1], ['kragspitz', 2, 2], ['strebe', 2, 2], ['dach', 2, 2], ['krag', 1, 1]],
  2: [['strebe', 2, 2], ['dach', 2, 2], ['dach', 2, 2], ['traeger', 1, 2], ['krag', 1, 2], ['kragspitz', 2, 2], ['trapez', 3, 3], ['mast', 1, 1], ['dreieck', 1, 1]],
  3: [['strebe', 2, 3], ['dach', 4, 4], ['traeger', 2, 2], ['krag', 2, 2], ['kragspitz', 2, 3], ['trapez', 3, 4], ['mast', 2, 2]],
  4: [['strebe', 3, 4], ['dach', 4, 4], ['traeger', 2, 3], ['krag', 2, 3], ['kragspitz', 3, 3], ['trapez', 4, 4], ['mast', 2, 3]],
  5: [['strebe', 3, 3], ['dach', 4, 4], ['traeger', 2, 3], ['krag', 2, 2], ['kragspitz', 2, 3], ['trapez', 3, 4]],
}

// Beträge so wählen, dass die Lagerkräfte aufgehen
const NICE_LOADS = [6, 12, 24, 18, 8, 10, 16, 4, 20, 30]

function scaleLoads(rng: Rng, t: Truss, loads: readonly TrussLoad[], unit: TrussUnit): { readonly loads: TrussLoad[]; readonly sol: TrussSolution } | null {
  for (let i = 0; i < 12; i++) {
    const scaled = loads.map((l) => {
      const v = unit === 'F' ? rng.pick([1, 1, 2]) : rng.pick(NICE_LOADS)
      return { node: l.node, fx: rat(ratSign(l.fx) * v), fy: rat(ratSign(l.fy) * v) }
    })
    const sol = solveTruss(t, scaled)
    if (!sol) return null
    if (unit === 'F' || sol.reactions.every((r) => isExactDecimal(ratForce(r)) && r.d <= 4n)) return { loads: scaled, sol }
  }
  return null
}

const blockOf = (ref: TaskRef, n: number) => createRng(`tm-fachwerk-knoten:${ref.level}:${ref.seed}:${n}`)

// Welche weiteren Bausteine nimmt die Aufgabe dazu (ab Stufe 3)? Aus der Nummer, damit die Auswahl ohne Bauen prüfen kann
export function knotenBlocks(ref: TaskRef): string[] {
  const out = ['knoten']
  if (ref.level < 3 || seedBlock(ref.seed)?.block !== 'knoten') return out
  const rng = createRng(`tm-fachwerk-bausteine:${ref.level}:${ref.seed}`)
  if (rng.chance(ref.level === 5 ? 0.25 : 0.6)) out.push('nullstab')
  if (ref.level === 3 && rng.chance(0.4)) out.push('aufbau')
  return out
}

function countStep(rng: Rng, c: Ctx): GuidedStep | null {
  const n = countTruss(c.t)
  const line = (f: string) => `$${f}$`
  const choices = options(rng, line(T`f = 2\cdot ${n.k} - ${n.s} - ${n.a} = 0`), [
    { content: line(T`f = 3\cdot ${n.k} - ${n.s} - ${n.a} = ${3 * n.k - n.s - n.a}`), rule: R.formel },
    { content: line(T`f = 2\cdot ${n.k} - ${n.s} = ${2 * n.k - n.s}`), rule: R.formel },
    { content: line(T`f = 2\cdot ${n.k} - ${n.s} - ${c.t.supports.length} = ${2 * n.k - n.s - c.t.supports.length}`), rule: R.lager },
  ])
  if (!choices) return null
  return {
    id: 'urteil',
    title: 'Bestimmt?',
    question: 'Lassen sich alle Stabkräfte mit dem Gleichgewicht ausrechnen? Zähl ab.',
    choices,
    hint: 'Je Knoten zwei Gleichungen; unbekannt sind alle Stabkräfte und alle Lagerreaktionen.',
    explanation: { detailed: T`$k = ${n.k}$ Knoten, $s = ${n.s}$ Stäbe, $a = ${n.a}$ Lagerreaktionen: $f = 2k - s - a = 0$. So viele Gleichungen wie Unbekannte, und das Dreiecksnetz hält: statisch bestimmt.`, short: '$f = 0$: statisch bestimmt.' },
    established: [T`f = 2\cdot ${n.k} - ${n.s} - ${n.a} = 0`],
    cards: [CARD_FACHWERK],
  }
}

// Antwort für den freien Modus
function forceAnswer(c: Ctx, name: string, f: Force, wrongs: readonly MechAnswerWrong[]): MechAnswer {
  const exact = forceValue(f)
  const clean = isExactDecimal(f) && f.coef.d <= 100n
  const base = { name, unit: c.unit === 'kN' ? UNIT_KN : 'F', value: clean ? exact : round2(exact), exact, decimals: clean ? null : 2, ...(f.rad > 1n ? { surd: true as const } : {}) }
  return { ...base, wrongs: freeWrongs(base, wrongs) }
}

const reactionAnswers = (c: Ctx): MechAnswer[] => {
  const wrongs = wrongReactions(c)
  return reactionList(c.t).map((r, i) => forceAnswer(c, r.name, ratForce(c.sol.reactions[i]), wrongs.map((w) => ({ rule: w.rule, value: ratToNumber(w.values[i]) }))))
}

// falsche Werte eines Stabs aus der Gleichung, mit der er im Rechenweg herauskommt
function rodAnswers(c: Ctx, rods: readonly number[], zero: readonly number[]): MechAnswer[] {
  const wrongs = new Map<number, MechAnswerWrong[]>()
  const known = new Set<number>(zero)
  const z = new Set(zero)
  for (const s of solveOrder(c.t, zero)) {
    if (s.node === null) continue
    const plan = planNode(c.t, s.node, known)
    for (const st of plan?.steps ?? []) wrongs.set(st.rod, wrongValues(c, equation(c, s.node, st.axis, st.rod, z)).map((w) => ({ rule: w.rule, value: forceValue(w.value) })))
    s.rods.forEach((r) => known.add(r))
  }
  return rods.map((r) => {
    const f = c.sol.rods[r]
    const list = wrongs.get(r) ?? (isZeroForce(f) ? [] : [{ rule: R.vorzeichen, value: -forceValue(f) }])
    // Vorzeichen ganz vorn: Zug und Druck verwechselt
    return forceAnswer(c, stabTex(r), f, isZeroForce(f) ? list : [{ rule: R.zugDruck, value: -forceValue(f) }, ...list])
  })
}

// gesuchte Stäbe im freien Modus: bis zu fünf, möglichst Stäbe mit Kraft und ein Nullstab, über das Bild verteilt
function freeGoals(rng: Rng, c: Ctx, n: number): number[] {
  const withForce = rng.shuffle(c.sol.rods.flatMap((f, i) => (isZeroForce(f) ? [] : [i])))
  const zero = rng.shuffle(c.sol.rods.flatMap((f, i) => (isZeroForce(f) ? [i] : [])))
  return [...withForce.slice(0, n - Math.min(1, zero.length)), ...zero.slice(0, 1)].sort((a, b) => a - b)
}

type Parts = { readonly d: Draft; readonly c: Ctx; readonly zero: readonly ZeroFind[] }

function partsOf(rng: Rng, level: number, unit: TrussUnit, loadsN: number, sideways: number): Parts | null {
  const [kind, lo, hi] = rng.pick(SHAPES[level])
  const d = draftOf(rng, kind, rng.int(lo, hi), level >= 4)
  const raw = placeLoads(rng, d, loadsN, sideways)
  if (!raw) return null
  return withLoads(rng, d, raw, unit)
}

function withLoads(rng: Rng, d: Draft, raw: readonly TrussLoad[], unit: TrussUnit): Parts | null {
  const s = scaleLoads(rng, d.truss, raw, unit)
  if (!s) return null
  const zero = findZeroRods(d.truss, s.sol, s.loads)
  if (!rulesFindAll(s.sol, zero)) return null
  const c: Ctx = { t: d.truss, loads: s.loads, names: loadNames(s.loads, unit), sol: s.sol, unit }
  return { d, c, zero }
}

const given = (c: Ctx) => (c.unit === 'kN' ? ` Gegeben: ${list(loadValues(c.loads, c.names))}.` : ' Gib sie als Vielfache von $F$ an.')

const finish = (ref: TaskRef, p: Parts, steps: readonly (GuidedStep | null)[], extra: Partial<TrussTask> & { readonly form: string; readonly answers: readonly MechAnswer[] }): TrussTask | null => {
  if (steps.length === 0 || steps.some((s) => s === null)) return null
  const c = p.c
  return {
    ref,
    instruction: `Bestimme die Stabkräfte.${given(c)}`,
    note: SHARED_NOTE,
    cards: [CARD_KNOTEN],
    statics: trussFigure(c.t, c.loads, { loadNames: c.names }),
    resultStatics: solvedFigure(c.t, c.loads, c.sol, c.unit, c.names, solveOrder(c.t, p.zero.map((z) => z.rod))),
    resultText: 'Alle Stabkräfte stehen in der Tabelle unter dem Bild.',
    truss: c.t,
    loads: c.loads,
    solution: c.sol,
    unit: c.unit,
    blocks: knotenBlocks(ref),
    ...extra,
    steps: steps as GuidedStep[],
  }
}

const formOf = (ref: TaskRef, p: Parts, tag: string) => `tm-fachwerk|${ref.level}|${knotenBlocks(ref).join('+')}|${p.d.tag}|${loadKey(p.c.loads)}|${p.c.unit}|${tag}`

// ein Knoten ausführlich: freischneiden, Gleichung, Wert, zweiter Wert
function nodeSteps(rng: Rng, c: Ctx, plan: NodePlan, zero: ReadonlySet<number>, picture: boolean): (GuidedStep | null)[] {
  const [a, b] = plan.steps.map((s) => equation(c, plan.node, s.axis, s.rod, zero))
  return [...(picture ? [pictureStep(rng, c, plan.node)] : []), equationStep(rng, c, a, zero), valueStep(rng, c, a, zero, true)?.step ?? null, ...(b ? [valueStep(rng, c, b, zero, false)?.step ?? null] : [])]
}

// Folge von Knoten, die sich der Reihe nach rechnen lassen und neue Stäbe mit Kraft liefern; first: Wunsch für den Anfang
function chainOf(rng: Rng, c: Ctx, zero: readonly number[], n: number): NodePlan[] | null {
  const known = new Set(zero)
  const out: NodePlan[] = []
  for (let i = 0; i < n; i++) {
    const plans = c.t.nodes.flatMap((_, k) => planNode(c.t, k, known) ?? []).filter((p) => p.steps.some((s) => !isZeroForce(c.sol.rods[s.rod])))
    // weiter möglichst neben dem letzten Knoten
    const last = out.at(-1)?.node
    const near = plans.filter((p) => last !== undefined && rodsAt(c.t, last).some((r) => c.t.rods[r].includes(p.node)))
    const two = (near.length > 0 ? near : plans).filter((p) => p.steps.length === 2)
    const pool = two.length > 0 ? two : near.length > 0 ? near : plans
    if (pool.length === 0) return null
    const plan = rng.pick(pool)
    out.push(plan)
    plan.steps.forEach((s) => known.add(s.rod))
  }
  return out
}

// Stufe 1: ein Knoten mit zwei Stäben; Lagerkräfte dort sind gegeben
function level1(rng: Rng, ref: TaskRef): TrussTask | null {
  const p = partsOf(rng, 1, 'kN', 1, 0.3)
  if (!p) return null
  const { c } = p
  const nodes = c.t.nodes.map((_, i) => i).filter((n) => rodsAt(c.t, n).length === 2 && (c.loads.some((l) => l.node === n) || isSupported(c.t, n)))
  if (nodes.length === 0) return null
  const node = rng.pick(nodes)
  const plan = planNode(c.t, node, new Set())
  if (!plan || plan.steps.length !== 2 || plan.steps.some((s) => isZeroForce(c.sol.rods[s.rod]))) return null
  const rs = reactionList(c.t).flatMap((r, i) => (r.node === node ? [`$${r.name} = ${tex(c, ratForce(c.sol.reactions[i]))}$`] : []))
  // an einem Festlager der Konsole wäre die Lagerkraft erst aus den Stäben bekannt
  if (p.d.shape === 'konsole' && isSupported(c.t, node)) return null
  const rods = plan.steps.map((s) => s.rod).sort((a, b) => a - b)
  const values = c.loads.some((l) => l.node === node) ? loadValues(c.loads, c.names) : []
  const info = [...values, ...rs]
  const wanted = `$${stabTex(rods[0])}$ und $${stabTex(rods[1])}$`
  const figure: TrussFigure = { ...trussFigure(c.t, c.loads, { loadNames: c.names, focus: node, state: (r) => (rods.includes(r) ? 'mark' : undefined) }) }
  return finish(ref, p, nodeSteps(rng, c, plan, new Set(), true), {
    instruction: `Bestimme ${wanted} am Knoten ${nodeName(node)}. Gegeben: ${list(info)}.`,
    freeInstruction: `Bestimme ${wanted} am Knoten ${nodeName(node)}. Gegeben: ${list(info)}.`,
    statics: figure,
    resultText: list(rods.map((r) => forceLine(c, r, c.sol.rods[r]))),
    answers: rodAnswers(c, rods, []),
    form: formOf(ref, p, `${node}`),
  })
}

// Stufen 2 bis 4: Lagerkräfte, (Abzählen, Nullstäbe), dann zwei oder drei Knoten
function chainLevel(rng: Rng, ref: TaskRef): TrussTask | null {
  const level = ref.level
  const unit: TrussUnit = level === 4 && rng.chance(0.6) ? 'F' : 'kN'
  const p = partsOf(rng, level, unit, level === 2 ? 1 : rng.int(1, level === 3 ? 2 : 3), 0.2)
  if (!p) return null
  const { c } = p
  const blocks = knotenBlocks(ref)
  const withZero = blocks.includes('nullstab')
  const rods = c.t.rods.length
  if (level === 4 && (rods < 9 || rods > 15)) return null
  if (withZero && (p.zero.length < 1 || p.zero.length > rods * 0.5)) return null
  // ohne den Baustein „Nullstäbe“ höchstens einer, den man beim Rechnen findet
  if (!withZero && p.zero.length > (level === 2 ? 1 : 2)) return null
  const zero = withZero ? p.zero.map((z) => z.rod) : []
  const z = new Set(zero)
  const plans = chainOf(rng, c, zero, level === 4 ? 3 : 2)
  if (!plans || plans[0].steps.length !== 2) return null
  const steps: (GuidedStep | null)[] = []
  if (blocks.includes('aufbau')) steps.push(countStep(rng, c))
  steps.push(reactionStep(rng, c))
  if (withZero)
    steps.push(tapStep(c.t, c.sol, c.loads, p.zero, c.names, { id: 'nullstaebe', title: 'Nullstäbe', question: 'Tippe alle Nullstäbe an, auch die aus den nächsten Runden. Mit ihnen musst du nicht rechnen.', rounds: [...new Set(p.zero.map((f) => f.round))] }))
  const known = new Set(zero)
  plans.forEach((plan, i) => {
    if (level === 4) {
      const choose = nextNodeStep(rng, c, plan, known)
      if (choose) steps.push(choose)
      steps.push(bothStep(rng, c, plan, z))
    } else if (i === 0) steps.push(...nodeSteps(rng, c, plan, z, level === 2))
    else {
      if (level === 3) {
        const choose = nextNodeStep(rng, c, plan, known)
        if (choose) steps.push(choose)
      }
      plan.steps.forEach((s) => steps.push(valueStep(rng, c, equation(c, plan.node, s.axis, s.rod, z), z, false)?.step ?? null))
    }
    plan.steps.forEach((s) => known.add(s.rod))
  })
  const goals = freeGoals(rng, c, level === 2 ? 3 : level === 3 ? 4 : 5)
  return finish(ref, p, steps, {
    cards: [CARD_KNOTEN, ...(withZero ? [CARD_NULLSTAB] : []), ...(blocks.includes('aufbau') ? [CARD_FACHWERK] : [])],
    resultText: `Stabkräfte ${rodNames([...known])} geführt gerechnet; die übrigen folgen genauso, Knoten für Knoten.`,
    freeInstruction: `Bestimme die Lagerkräfte und die Stabkräfte ${list(goals.map((r) => `$${stabTex(r)}$`))}.${given(c)}`,
    answers: [...reactionAnswers(c), ...rodAnswers(c, goals, p.zero.map((f) => f.rod))],
    form: formOf(ref, p, plans.map((x) => x.node).join('>')),
  })
}

// Stufe 5a: Der am stärksten beanspruchte Stab hält nur eine bestimmte Kraft aus. Wie groß darf F sein?
function limitLevel(rng: Rng, ref: TaskRef): TrussTask | null {
  const p = partsOf(rng, 5, 'F', rng.int(1, 2), 0.15)
  if (!p) return null
  const { c } = p
  const withZero = knotenBlocks(ref).includes('nullstab')
  if (withZero ? p.zero.length === 0 || p.zero.length > c.t.rods.length * 0.5 : p.zero.length > 2) return null
  const zero = withZero ? p.zero.map((f) => f.rod) : []
  const z = new Set(zero)
  const plans = chainOf(rng, c, zero, rng.int(1, 2))
  if (!plans) return null
  const last = plans[plans.length - 1]
  // gesucht: eine schräge oder gerade Stabkraft des letzten Knotens mit brauchbarem Faktor
  const goals = last.steps.map((s) => s.rod).filter((r) => !isZeroForce(c.sol.rods[r]) && c.sol.rods[r].rad === 1n && c.sol.rods[r].coef.n !== c.sol.rods[r].coef.d && c.sol.rods[r].coef.n !== -c.sol.rods[r].coef.d)
  if (goals.length === 0) return null
  const goal = rng.pick(goals)
  const S = c.sol.rods[goal]
  const k = ratAbs(S.coef)
  const fMax = rng.pick([4, 6, 8, 10, 12, 15, 20])
  const limit = ratMul(k, rat(fMax))
  if (!isExactDecimal(ratForce(limit)) || limit.d > 2n || ratToNumber(limit) < 2) return null
  const word = signOf(S) > 0 ? 'Zug' : 'Druck'
  const kn = (r: Rational) => forceTex(ratForce(r), 'kN')
  const fLine = (f: Force) => T`$F = ${forceTex(f, 'kN')}$`
  const wrongLimits: { f: Force; rule: string }[] = [
    { f: ratForce(ratMul(limit, k)), rule: R.umkehren },
    { f: ratForce(limit), rule: R.umkehren },
    { f: divForce(limit, ratForce(ratMul(k, rat(2)))), rule: R.umkehren },
  ]
  const choices = options(rng, fLine(ratForce(rat(fMax))), wrongLimits.filter((w) => apart(w.f, ratForce(rat(fMax)))).map((w) => ({ content: fLine(w.f), rule: w.rule })))
  if (!choices) return null
  const steps: (GuidedStep | null)[] = [reactionStep(rng, c)]
  if (withZero) steps.push(tapStep(c.t, c.sol, c.loads, p.zero, c.names, { id: 'nullstaebe', title: 'Nullstäbe', question: 'Tippe alle Nullstäbe an, auch die aus den nächsten Runden.', rounds: [...new Set(p.zero.map((f) => f.round))] }))
  const known = new Set(zero)
  for (const plan of plans) {
    const choose = nextNodeStep(rng, c, plan, known)
    if (choose) steps.push(choose)
    steps.push(bothStep(rng, c, plan, z))
    plan.steps.forEach((s) => known.add(s.rod))
  }
  steps.push({
    id: 'grenze',
    title: 'Größte Last',
    question: `Es ist $${stabTex(goal)} = ${tex(c, S)}$. Stab ${goal + 1} hält höchstens $${kn(limit)}$ ${word} aus. Wie groß darf $F$ höchstens sein?`,
    choices,
    hint: 'Setz den Betrag der Stabkraft gleich der größten erlaubten Kraft und löse nach $F$ auf.',
    explanation: { detailed: T`Für die Größe zählt der Betrag: $${tex(c, { coef: k, rad: 1n })} = ${kn(limit)}$. Durch den Faktor geteilt: $F = ${kn(rat(fMax))}$. Das Vorzeichen sagt nur, dass der Stab ${word === 'Zug' ? 'gezogen' : 'gedrückt'} wird.`, short: T`$F = ${kn(rat(fMax))}$` },
    established: [T`F_{\mathrm{max}} = ${kn(rat(fMax))}`],
    cards: [CARD_KNOTEN],
  })
  const extraC: Ctx = { ...c, unit: 'kN' }
  const task = `Stab ${goal + 1} hält höchstens $${kn(limit)}$ ${word} aus (nur dieser Stab ist gefährdet). Wie groß darf $F$ höchstens sein?`
  return finish(ref, p, steps, {
    instruction: task,
    freeInstruction: task,
    statics: trussFigure(c.t, c.loads, { loadNames: c.names, state: (r) => (r === goal ? 'mark' : undefined) }),
    cards: [CARD_KNOTEN, ...(withZero ? [CARD_NULLSTAB] : [])],
    resultText: T`$F = ${kn(rat(fMax))}$`,
    answers: [...rodAnswers(c, [goal], p.zero.map((f) => f.rod)), forceAnswer(extraC, 'F', ratForce(rat(fMax)), wrongLimits.map((w) => ({ rule: w.rule, value: forceValue(w.f) })))],
    form: formOf(ref, p, `max${goal}`),
  })
}

// Stufe 5b: Die Last steht auf einem waagrechten Gurtstab zwischen zwei Knoten
function splitLevel(rng: Rng, ref: TaskRef): TrussTask | null {
  const [kind, lo, hi] = rng.pick(SHAPES[5].filter(([k]) => k !== 'dach'))
  const d = draftOf(rng, kind, rng.int(lo, hi), true)
  const t = d.truss
  const flat = t.rods.flatMap(([a, b], r) => (t.nodes[a].y === t.nodes[b].y && !t.rods.some(([x, y], q) => q !== r && crosses(t, r, x, y)) ? [r] : []))
  if (flat.length === 0) return null
  const rod = rng.pick(flat)
  const [a, b] = t.rods[rod]
  const L = t.nodes[b].x - t.nodes[a].x
  const places = [0.5, 1, 1.5, 2, 2.5, 3].filter((v) => v < L && Math.abs(v - L / 2) > 1e-9)
  if (places.length === 0) return null
  const x = rng.pick(places)
  // Anteil am linken Knoten: Abstand zum rechten durch die Länge
  const right = rat(Math.round(x * 4), Math.round(L * 4))
  const left = ratSub(rat(1), right)
  const total = rng.pick([6, 8, 12, 16, 18, 20, 24])
  const fa = ratMul(left, rat(total))
  const fb = ratMul(right, rat(total))
  if (fa.d > 2n || fb.d > 2n || !freeDirections(t, a).includes('d') || !freeDirections(t, b).includes('d')) return null
  const loads: TrussLoad[] = [
    { node: a, fx: ZERO, fy: ratNeg(fa) },
    { node: b, fx: ZERO, fy: ratNeg(fb) },
  ]
  const sol = solveTruss(t, loads)
  if (!sol || !sol.reactions.every((r) => isExactDecimal(ratForce(r)) && r.d <= 100n)) return null
  const zeroAll = findZeroRods(t, sol, loads)
  if (!rulesFindAll(sol, zeroAll)) return null
  const names = [`F_{${nodeName(a)}}`, `F_{${nodeName(b)}}`]
  const c: Ctx = { t, loads, names, sol, unit: 'kN' }
  const p: Parts = { d, c, zero: zeroAll }
  const withZero = knotenBlocks(ref).includes('nullstab')
  if (withZero ? zeroAll.length === 0 || zeroAll.length > t.rods.length * 0.5 : zeroAll.length > 2) return null
  const zero = withZero ? zeroAll.map((f) => f.rod) : []
  const plans = chainOf(rng, c, zero, 2)
  if (!plans) return null
  const kn = (r: Rational) => forceTex(ratForce(r), 'kN')
  const line = (u: Rational, v: Rational) => `$${names[0]} = ${kn(u)},\\ ${names[1]} = ${kn(v)}$`
  const F = rat(total)
  const choices = options(rng, line(fa, fb), rng.shuffle([line(fb, fa), line(ratDiv(F, rat(2)), ratDiv(F, rat(2))), line(F, F), ratToNumber(left) > 0.5 ? line(F, ZERO) : line(ZERO, F)]).map((content) => ({ content, rule: R.aufteilen })))
  if (!choices) return null
  const dist = (v: number) => `$${`${v}`.replace('.', '{,}')}\\,\\mathrm{m}$`
  const pos = { x: t.nodes[a].x + x, y: t.nodes[a].y }
  const start: TrussFigure = { ...trussFigure(t, [], {}), rodLoads: [{ at: pos, x: 0, y: -1, label: 'F' }], dimsX: [...new Set([...t.nodes.map((n) => n.x), pos.x])].sort((u, v) => u - v) }
  const steps: (GuidedStep | null)[] = [
    {
      id: 'aufteilen',
      title: 'Last auf die Knoten',
      question: `$F$ steht auf Stab ${rod + 1}, nicht auf einem Knoten. Wie verteilst du $F$ auf ${nodeName(a)} und ${nodeName(b)}?`,
      choices,
      hint: 'Denk dir Stab ' + `${rod + 1} als Balken auf zwei Lagern. Welcher Knoten ist näher an der Last, bekommt also mehr?`,
      explanation: {
        detailed: `Wie bei einem Balken: Der Anteil eines Knotens ist der Abstand zum **anderen** Knoten durch die Länge ${dist(L)}. $${names[0]} = ${kn(fa)}$ (Abstand zu ${nodeName(b)}: ${dist(L - x)}), $${names[1]} = ${kn(fb)}$ (Abstand zu ${nodeName(a)}: ${dist(x)}). Zusammen ist es wieder $F$.`,
        short: line(fa, fb),
      },
      established: [T`${names[0]} = ${kn(fa)},\ ${names[1]} = ${kn(fb)}`],
      cards: [CARD_LAST],
    },
    reactionStep(rng, c),
  ]
  if (withZero) steps.push(tapStep(t, sol, loads, zeroAll, names, { id: 'nullstaebe', title: 'Nullstäbe', question: 'Tippe alle Nullstäbe an, auch die aus den nächsten Runden.', rounds: [...new Set(zeroAll.map((f) => f.round))] }))
  const z = new Set(zero)
  const known = new Set(zero)
  for (const plan of plans) {
    const choose = nextNodeStep(rng, c, plan, known)
    if (choose) steps.push(choose)
    steps.push(bothStep(rng, c, plan, z))
    plan.steps.forEach((s) => known.add(s.rod))
  }
  const goals = freeGoals(rng, c, 3)
  return finish(ref, p, steps, {
    instruction: `Bestimme die Stabkräfte. Gegeben: $F = ${kn(F)}$.`,
    freeInstruction: `Verteile $F = ${kn(F)}$ auf die Knoten ${nodeName(a)} und ${nodeName(b)} und bestimme die Lagerkräfte und die Stabkräfte ${list(goals.map((r) => `$${stabTex(r)}$`))}.`,
    statics: start,
    cards: [CARD_LAST, CARD_KNOTEN, ...(withZero ? [CARD_NULLSTAB] : [])],
    resultText: `Stabkräfte ${rodNames([...known])} geführt gerechnet; die übrigen folgen genauso, Knoten für Knoten.`,
    answers: [forceAnswer(c, names[0], ratForce(fa), [{ rule: R.aufteilen, value: ratToNumber(fb) }, { rule: R.aufteilen, value: total / 2 }]), forceAnswer(c, names[1], ratForce(fb), [{ rule: R.aufteilen, value: ratToNumber(fa) }, { rule: R.aufteilen, value: total / 2 }]), ...reactionAnswers(c), ...rodAnswers(c, goals, zeroAll.map((f) => f.rod))],
    form: formOf(ref, p, `teil${rod}@${x}`),
  })
}

const crosses = (t: Truss, r: number, a: number, b: number) => {
  const [c, d] = t.rods[r]
  if ([a, b].some((n) => n === c || n === d)) return false
  const [A, B, P, Q] = [a, b, c, d].map((k) => t.nodes[k])
  const side = (p: Pt, q: Pt, s: Pt) => Math.sign((q.x - p.x) * (s.y - p.y) - (q.y - p.y) * (s.x - p.x))
  return side(A, B, P) * side(A, B, Q) < 0 && side(P, Q, A) * side(P, Q, B) < 0
}

export function buildKnotenTask(ref: TaskRef): TrussTask {
  const split = createRng(`tm-fachwerk-art:${ref.seed}`).chance(0.5)
  for (let i = 0; i < 3000; i++) {
    const rng = blockOf(ref, i)
    const task = ref.level === 1 ? level1(rng, ref) : ref.level <= 4 ? chainLevel(rng, ref) : split ? splitLevel(rng, ref) : limitLevel(rng, ref)
    if (task) return task
  }
  throw new Error(`Keine Aufgabe für knoten.${ref.level}-${ref.seed}`)
}
