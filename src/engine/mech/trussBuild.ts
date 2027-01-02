import type { Choice, GuidedStep } from '../guided/types.ts'
import { type Rng, createRng } from '../random/rng.ts'
import type { TaskRef } from '../tasks/taskNumber.ts'
import type { Pt } from './planar.ts'
import { type Truss, type TrussCount, type TrussRod, type TrussSupport, countTruss, reactionsOf, rodsAt, valence } from './truss.ts'
import { TRUSS_R as R } from './trussErrorRules.ts'
import { type TrussFigure, trussFigure, wobbleMoves } from './trussFigure.ts'
import { CARD_BEWEGLICH, CARD_FACHWERK, type Cand, T, type TrussTask, choice, list, nodeName, options } from './trussKit.ts'
import { type Draft, SHAPE_NOUN, type ShapeKind, draftOf } from './trussShapes.ts'

// Baustein „Aufbau und Bestimmtheit“ der Fachwerke (M11 Schritt 5a): Knoten, Stäbe und Lagerkräfte zählen, f = 2k − s − a,
// deuten, umbauen, das Bildungsgesetz. Ab Stufe 4 auch Fachwerke, bei denen die Zahl stimmt und die trotzdem beweglich sind
// („So wackelt es“), in Stufe 5 mit Bildern von Umbauten. Ob etwas beweglich ist und warum, sagt immer die Rechnung
// (truss.ts, Rang und Bewegung), nie die Vorlage.

export type Verdict =
  | { readonly kind: 'bestimmt' }
  | { readonly kind: 'unbestimmt'; readonly k: number }
  | { readonly kind: 'verschieblich' }
  // f ≤ 0 und trotzdem beweglich: ein Feld ohne Diagonale, ein Knoten an Stäben auf einer Geraden, Lager alle parallel
  | { readonly kind: 'beweglich'; readonly why: 'feld' | 'gerade' | 'lager' }

const FOLD = ['', 'einfach', 'zweifach', 'dreifach']

// Grund der Bewegung aus der Bewegung selbst: alle Knoten gleich verschoben (das Ganze rutscht), nur einer bewegt sich, sonst
// ein Feld
export function motionKind(mode: readonly Pt[]): 'feld' | 'gerade' | 'lager' {
  const max = Math.max(...mode.map((m) => Math.hypot(m.x, m.y)))
  const near = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y) < 1e-9 * max
  if (mode.every((m) => near(m, mode[0]))) return 'lager'
  if (mode.filter((m) => !near(m, { x: 0, y: 0 })).length === 1) return 'gerade'
  return 'feld'
}

export function verdictOf(c: TrussCount): Verdict {
  if (c.mobility === 0) return c.f === 0 ? { kind: 'bestimmt' } : { kind: 'unbestimmt', k: -c.f }
  if (c.f > 0) return { kind: 'verschieblich' }
  return { kind: 'beweglich', why: motionKind(c.mode!) }
}

const WHY: Readonly<Record<'feld' | 'gerade' | 'lager', string>> = {
  feld: 'ein Feld ohne Diagonale kann sich verschieben',
  gerade: 'ein Knoten hängt nur an zwei Stäben auf einer Geraden',
  lager: 'alle Lagerkräfte sind parallel, das Ganze rutscht',
}

export function verdictText(v: Verdict): string {
  switch (v.kind) {
    case 'bestimmt':
      return 'statisch bestimmt'
    case 'unbestimmt':
      return `${FOLD[v.k]} statisch unbestimmt`
    case 'verschieblich':
      return 'verschieblich: Es fehlt ein Stab oder eine Lagerkraft'
    case 'beweglich':
      return `beweglich: ${WHY[v.why][0].toUpperCase()}${WHY[v.why].slice(1)}`
  }
}
const shortText = (v: Verdict) => (v.kind === 'verschieblich' ? 'verschieblich' : v.kind === 'beweglich' ? 'beweglich' : verdictText(v))

// ---------------------------------------------------------------- Umbauten

const key = (a: number, b: number) => `${Math.min(a, b)}-${Math.max(a, b)}`
const hasRod = (t: Truss, a: number, b: number) => t.rods.some((r) => key(...r) === key(a, b))
const without = (t: Truss, rod: number): Truss => ({ ...t, rods: t.rods.filter((_, i) => i !== rod) })
const plusRod = (t: Truss, a: number, b: number): Truss => ({ ...t, rods: [...t.rods, [Math.min(a, b), Math.max(a, b)]] })

// liegt ein anderer Knoten auf der Strecke a–b? (dann wäre es kein einzelner Stab)
function blocked(t: Truss, a: number, b: number): boolean {
  const p = t.nodes[a]
  const q = t.nodes[b]
  return t.nodes.some((n, i) => {
    if (i === a || i === b) return false
    const cross = (q.x - p.x) * (n.y - p.y) - (q.y - p.y) * (n.x - p.x)
    const along = (n.x - p.x) * (q.x - p.x) + (n.y - p.y) * (q.y - p.y)
    return Math.abs(cross) < 1e-9 && along > 0 && along < (q.x - p.x) ** 2 + (q.y - p.y) ** 2
  })
}

// Knoten und Stäbe nach einem Umbau neu nummerieren (links nach rechts, unten vor oben)
export function renumber(t: Truss): { readonly truss: Truss; readonly at: readonly number[] } {
  const order = t.nodes.map((_, i) => i).sort((i, j) => t.nodes[i].x - t.nodes[j].x || t.nodes[i].y - t.nodes[j].y)
  const at: number[] = []
  order.forEach((old, i) => (at[old] = i))
  const nodes = order.map((i) => t.nodes[i])
  const mid = ([a, b]: TrussRod) => ({ x: nodes[a].x + nodes[b].x, y: nodes[a].y + nodes[b].y })
  const rods = t.rods
    .map(([a, b]): TrussRod => [Math.min(at[a], at[b]), Math.max(at[a], at[b])])
    .sort((r, q) => mid(r).x - mid(q).x || mid(r).y - mid(q).y || r[0] - q[0] || r[1] - q[1])
  const supports = t.supports
    .map((s) => ({ ...s, node: at[s.node] }))
    .sort((a, b) => a.node - b.node)
    .map((s, i): TrussSupport => ({ ...s, name: 'ABCD'[i] }))
  return { truss: { nodes, rods, supports }, at }
}

// ---------------------------------------------------------------- Vorlagen je Stufe

type Built = { readonly shape: ShapeKind; readonly truss: Truss; readonly count: TrussCount; readonly verdict: Verdict; readonly crossings: number; readonly tag: string }

// Kreuzungen zweier Stäbe ohne Knoten
function crossingsOf(t: Truss): number {
  let n = 0
  const side = (p: Pt, q: Pt, r: Pt) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x))
  t.rods.forEach(([a, b], i) =>
    t.rods.slice(i + 1).forEach(([c, d]) => {
      if (a === c || a === d || b === c || b === d) return
      const [A, B, P, Q] = [a, b, c, d].map((k) => t.nodes[k])
      if (side(A, B, P) * side(A, B, Q) < 0 && side(P, Q, A) * side(P, Q, B) < 0) n++
    }),
  )
  return n
}

const built = (d: Draft, t: Truss, tag: string): Built => {
  const { truss } = renumber(t)
  const count = countTruss(truss)
  return { shape: d.shape, truss, count, verdict: verdictOf(count), crossings: crossingsOf(truss), tag: `${d.tag}!${tag}` }
}

const swapKind = (t: Truss, i: number, kind: 'fest' | 'los'): Truss => ({ ...t, supports: t.supports.map((s, j) => (j === i ? { ...s, kind } : s)) })

const shapesAt = (level: number): readonly (readonly [ShapeKind, number, number])[] =>
  level === 1
    ? [['traeger', 1, 2], ['strebe', 2, 2], ['dach', 2, 2], ['dach', 4, 4], ['krag', 1, 2], ['kragspitz', 2, 2], ['mast', 1, 2], ['trapez', 3, 3]]
    : level <= 3
      ? [['traeger', 2, 3], ['strebe', 2, 4], ['dach', 4, 4], ['krag', 2, 3], ['kragspitz', 2, 3], ['mast', 2, 3], ['trapez', 3, 4]]
      : [['traeger', 2, 4], ['dach', 4, 4], ['krag', 2, 3], ['kragspitz', 3, 3], ['mast', 2, 3], ['trapez', 4, 4]]

const base = (rng: Rng, level: number): Draft => {
  const [kind, lo, hi] = rng.pick(shapesAt(level))
  return draftOf(rng, kind, rng.int(lo, hi))
}

const otherDiag = (d: Draft, i: number): [number, number] => {
  const c = d.bays[i].corners
  return hasRod(d.truss, c[0], c[2]) ? [c[1], c[3]] : [c[0], c[2]]
}

// Stufen 1 bis 3: f = −1, 0 oder 1, ohne Ausnahmefälle
function simpleDraft(rng: Rng, level: number): Built | null {
  const d = base(rng, level)
  const t = d.truss
  const kind = rng.pick(level === 3 ? ['null', 'kreuz', 'kreuz', 'kreuz', 'minus', 'fest', 'zweikreuz'] : ['null', 'null', 'null', 'minus', 'minus', 'fest', 'fest', 'los'])
  const fest = t.supports.findIndex((s) => s.kind === 'fest')
  const los = t.supports.findIndex((s) => s.kind === 'los')
  if (kind === 'null') return built(d, t, '0')
  if (kind === 'fest') return built(d, swapKind(t, los, 'fest'), 'ff')
  if (kind === 'los') return built(d, swapKind(t, fest, 'los'), 'll')
  if (kind === 'minus') {
    const rod = rng.int(0, t.rods.length - 1)
    // jeder Knoten behält mindestens zwei Stäbe
    if (t.rods[rod].some((n) => rodsAt(t, n).length <= 2)) return null
    return built(d, without(t, rod), `-${rod}`)
  }
  if (d.bays.length === 0) return null
  const i = rng.int(0, d.bays.length - 1)
  const one = plusRod(t, ...otherDiag(d, i))
  if (kind === 'kreuz') return built(d, one, `+${i}`)
  if (d.bays.length < 2) return null
  const j = (i + 1) % d.bays.length
  return built(d, plusRod(one, ...otherDiag(d, j)), `+${i}+${j}`)
}

// Stufen 4 und 5: f ≤ 0, oft trotzdem beweglich
function trickyDraft(rng: Rng, level: number): Built | null {
  const d = base(rng, level)
  const t = d.truss
  const n = d.bays.length
  const kind = rng.pick(level === 4 ? ['feld', 'feld', 'feld', 'feld', 'gerade', 'gerade', 'gerade', 'lager', 'lager', 'fest', 'versetzt', 'kreuz'] : ['feld', 'feld', 'feld', 'feldfest', 'feldfest', 'gerade', 'gerade', 'geradefest', 'lager', 'versetzt'])
  const los = t.supports.findIndex((s) => s.kind === 'los')
  const fest = t.supports.findIndex((s) => s.kind === 'fest')
  if (n === 0) return null
  const i = rng.int(0, n - 1)
  if (kind === 'kreuz') return built(d, plusRod(t, ...otherDiag(d, i)), `+${i}`)
  if (kind === 'feld' || kind === 'feldfest') {
    if (n < 2) return null
    const j = (i + rng.int(1, n - 1)) % n
    const moved = without(plusRod(t, ...otherDiag(d, j)), d.bays[i].diag)
    return built(d, kind === 'feld' ? moved : swapKind(moved, los, 'fest'), `${kind}${i}>${j}`)
  }
  if (kind === 'gerade' || kind === 'geradefest') {
    // ein Gurtstab mit einem Zwischenknoten, dafür eine zweite Diagonale
    const edges = t.rods.flatMap(([a, b], r) => (!d.bays.some((x) => x.diag === r) && (t.nodes[a].x === t.nodes[b].x || t.nodes[a].y === t.nodes[b].y) ? [r] : []))
    if (edges.length === 0) return null
    const r = rng.pick(edges)
    const [a, b] = t.rods[r]
    const mid = { x: (t.nodes[a].x + t.nodes[b].x) / 2, y: (t.nodes[a].y + t.nodes[b].y) / 2 }
    const m = t.nodes.length
    let x: Truss = { ...without(t, r), nodes: [...t.nodes, mid] }
    x = plusRod(plusRod(plusRod(x, a, m), m, b), ...otherDiag(d, i))
    return built(d, kind === 'gerade' ? x : swapKind(x, los, 'fest'), `${kind}${r}+${i}`)
  }
  if (kind === 'lager') {
    // nur mit Lagern am Boden: zwei Loslager und eine zweite Diagonale
    if (t.supports.some((s) => s.out !== 'down')) return null
    return built(d, plusRod(swapKind(t, fest, 'los'), ...otherDiag(d, i)), `lager+${i}`)
  }
  if (kind === 'fest') {
    // zwei Festlager, dafür ein Stab weniger: bestimmt, aber kein einfaches Fachwerk
    const two = swapKind(t, los, 'fest')
    const ok = t.rods.flatMap((_, r) => (countTruss(without(two, r)).mobility === 0 && t.rods[r].every((k) => rodsAt(t, k).length > 2) ? [r] : []))
    if (ok.length === 0) return null
    const r = rng.pick(ok)
    return built(d, without(two, r), `ff-${r}`)
  }
  // Diagonale gegen die andere getauscht: bleibt bestimmt
  return built(d, t, '0')
}

// ---------------------------------------------------------------- Bilder

const figureOf = (b: Built, extra: Partial<TrussFigure> = {}): TrussFigure => ({ ...trussFigure(b.truss, [], { title: `Bild: ${SHAPE_NOUN[b.shape]}` }), ...extra })

const WOBBLE_NOTE: Readonly<Record<'feld' | 'gerade' | 'lager', string>> = {
  feld: 'Ausschlag stark vergrößert: Das Viereck ohne Diagonale schiebt sich schief, kein Stab muss dafür länger werden.',
  gerade: 'Ausschlag stark vergrößert: Im ersten Augenblick kann der Knoten quer zu den beiden Stäben ausweichen, ohne dass sie ihm etwas entgegensetzen.',
  lager: 'Ausschlag stark vergrößert: Kein Lager hält in dieser Richtung, das ganze Fachwerk rutscht.',
}

function resultFigure(b: Built): TrussFigure {
  if (!b.count.mode) return figureOf(b)
  return figureOf(b, { wobble: { moves: wobbleMoves(b.truss, b.count.mode), note: WOBBLE_NOTE[motionKind(b.count.mode)] } })
}

// ---------------------------------------------------------------- Schritte

const fTex = (c: TrussCount) => T`f = 2k - s - a = 2\cdot ${c.k} - ${c.s} - ${c.a} = ${c.f}`

const supportWords = (t: Truss) => list(t.supports.map((s) => `${s.kind === 'fest' ? 'Festlager' : 'Loslager'} ${s.name} ($${valence(s)}$)`))

function countStep(rng: Rng, b: Built, level: number): GuidedStep | null {
  const { k, s, a } = b.count
  const n = b.truss.supports.length
  const full = level >= 2
  const tex = (k1: number, s1: number, a1: number) => (full ? T`$k = ${k1},\ s = ${s1},\ a = ${a1}$` : T`$k = ${k1},\ s = ${s1}$`)
  const first: Cand[] = b.crossings > 0 ? [{ content: tex(k + b.crossings, s + 2 * b.crossings, a), rule: R.kreuzung }, { content: tex(k + b.crossings, s, a), rule: R.kreuzung }] : []
  const rest: Cand[] = [
    { content: tex(k - n, s, a), rule: R.verzaehlt },
    { content: tex(k, s - 1, a), rule: R.verzaehlt },
    { content: tex(k, s + 1, a), rule: R.verzaehlt },
    ...(full ? [{ content: tex(k, s, n), rule: R.lager }] : [{ content: tex(k - 1, s, a), rule: R.verzaehlt }]),
  ]
  const choices = options(rng, tex(k, s, a), [...first.slice(0, 2), ...rng.shuffle(rest)])
  if (!choices) return null
  const cross = b.crossings > 0 ? ' Wo sich zwei Diagonalen ohne Ring kreuzen, ist kein Knoten.' : ''
  return {
    id: 'zaehlen',
    title: 'Zählen',
    question: full ? 'Wie viele Knoten $k$, Stäbe $s$ und Lagerreaktionen $a$ hat das Fachwerk?' : 'Wie viele Knoten $k$ und Stäbe $s$ hat das Fachwerk?',
    choices,
    hint: full ? 'Die Nummern im Bild helfen: römisch die Knoten, arabisch die Stäbe. Bei den Lagern zählen die Kräfte, nicht die Lager.' : 'Die Nummern im Bild helfen: römisch die Knoten, arabisch die Stäbe.',
    explanation: {
      detailed: `Die Knoten gehen bis ${nodeName(k - 1)}, die Stäbe bis ${s}.${full ? ` Lager: ${supportWords(b.truss)}, zusammen $a = ${a}$.` : ''}${cross}`,
      short: tex(k, s, a),
    },
    established: [full ? T`k = ${k},\ s = ${s},\ a = ${a}` : T`k = ${k},\ s = ${s}`],
    cards: [CARD_FACHWERK],
  }
}

function supportStep(rng: Rng, b: Built): GuidedStep | null {
  const a = b.count.a
  const n = b.truss.supports.length
  const choices = options(rng, T`$a = ${a}$`, [
    { content: T`$a = ${n}$`, rule: R.lager },
    ...rng.shuffle([{ content: T`$a = ${a + 1}$`, rule: R.lager }, ...(a - 1 > 0 ? [{ content: T`$a = ${a - 1}$`, rule: R.lager }] : []), { content: T`$a = ${a + 2}$`, rule: R.lager }]),
  ])
  if (!choices) return null
  return {
    id: 'lager',
    title: 'Lagerreaktionen',
    question: 'Wie viele Lagerreaktionen $a$ hat das Fachwerk?',
    choices,
    hint: 'Welche Bewegungen hält ein Festlager, welche ein Loslager?',
    explanation: { detailed: `${supportWords(b.truss)}, zusammen $a = ${a}$.`, short: T`$a = ${a}$` },
    established: [T`a = ${a}`],
    cards: [CARD_FACHWERK],
  }
}

const plain = (f: number): Verdict => (f === 0 ? { kind: 'bestimmt' } : f < 0 ? { kind: 'unbestimmt', k: -f } : { kind: 'verschieblich' })

// was ein f bedeutet, kurz; k mehr als drei steht als Zahl
const plainText = (f: number) => (f >= 0 || f >= -3 ? shortText(plain(f)) : `${-f}-fach statisch unbestimmt`)

function whyText(b: Built): string {
  const { f } = b.count
  const v = b.verdict
  if (v.kind === 'bestimmt') return `$${fTex(b.count)}$: so viele Gleichungen wie Unbekannte, und nichts kann sich bewegen.`
  if (v.kind === 'unbestimmt') return `$${fTex(b.count)}$: ${f === -1 ? 'eine Unbekannte' : `${-f} Unbekannte`} mehr als Gleichungen. Das Gleichgewicht allein liefert nicht alle Stabkräfte.`
  if (v.kind === 'verschieblich') return `$${fTex(b.count)}$: eine Gleichung mehr als Unbekannte. Es fehlt ein Stab oder eine Lagerkraft, das Fachwerk ist verschieblich.`
  return `$${fTex(b.count)}$: ${f === 0 ? 'so viele Gleichungen wie Unbekannte' : 'sogar mehr Unbekannte als Gleichungen'}. Trotzdem beweglich: ${WHY[v.why]}.`
}

// Stufen 1 bis 3: abzählen und deuten in einem
function verdictStep(rng: Rng, b: Built): GuidedStep | null {
  const { k, s, a, f } = b.count
  const line = (tex: string, text: string) => `$${tex}$: ${text}`
  const wrong: Cand[] = [
    { content: line(T`f = 3\cdot ${k} - ${s} - ${a} = ${3 * k - s - a}`, plainText(3 * k - s - a)), rule: R.formel },
    { content: line(T`f = 2\cdot ${k} - ${s} = ${2 * k - s}`, plainText(2 * k - s)), rule: R.formel },
  ]
  if (f !== 0) wrong.unshift({ content: line(T`f = 2\cdot ${k} - ${s} - ${a} = ${f}`, plainText(-f)), rule: R.deutung })
  else wrong.push({ content: line(T`f = 2\cdot ${k} - ${s} - ${a} = 0`, 'verschieblich'), rule: R.deutung })
  const choices = options(rng, line(T`f = 2\cdot ${k} - ${s} - ${a} = ${f}`, shortText(b.verdict)), wrong)
  if (!choices) return null
  return {
    id: 'urteil',
    title: 'Abzählen',
    question: 'Was ergibt das Abzählen?',
    choices,
    hint: 'Je Knoten gibt es zwei Gleichungen. Unbekannt sind alle Stabkräfte und alle Lagerreaktionen.',
    explanation: { detailed: whyText(b), short: shortText(b.verdict) },
    established: [fTex(b.count), T`\text{${shortText(b.verdict)}}`],
    cards: [CARD_FACHWERK],
  }
}

// Ab Stufe 4: erst die Zahl, dann das Urteil mit Blick aufs Bild
function numberStep(rng: Rng, b: Built): GuidedStep | null {
  const { k, s, a, f } = b.count
  const choices = options(rng, T`$f = ${f}$`, [
    { content: T`$f = ${3 * k - s - a}$`, rule: R.formel },
    { content: T`$f = ${2 * k - s}$`, rule: R.formel },
    { content: T`$f = ${f === 0 ? 2 : -f}$`, rule: R.formel },
  ])
  if (!choices) return null
  return {
    id: 'grad',
    title: 'Abzählen',
    question: 'Wie groß ist $f$?',
    choices,
    hint: 'Je Knoten gibt es zwei Gleichungen. Unbekannt sind alle Stabkräfte und alle Lagerreaktionen.',
    explanation: { detailed: `$${fTex(b.count)}$.`, short: T`$f = ${f}$` },
    established: [fTex(b.count)],
    cards: [CARD_FACHWERK],
  }
}

function lookStep(rng: Rng, b: Built): GuidedStep | null {
  const { f } = b.count
  const v = b.verdict
  const naive = plain(f)
  const moves = (['feld', 'gerade', 'lager'] as const).map((why): Verdict => ({ kind: 'beweglich', why }))
  const wrong: Cand[] = []
  const t = (x: Verdict, rule: string) => {
    if (verdictText(x) !== verdictText(v)) wrong.push({ content: verdictText(x), rule })
  }
  if (v.kind === 'beweglich') t(naive, R.beweglich)
  for (const m of rng.shuffle(moves)) t(m, R.grund)
  const choices = options(rng, verdictText(v), wrong)
  if (!choices) return null
  return {
    id: 'urteil',
    title: 'Blick aufs Bild',
    question: T`Die Zahl $f = ${f}$ sagt noch nicht alles. Was gilt für dieses Fachwerk?`,
    choices,
    hint: 'Prüf nacheinander: Hat jedes Viereck eine Diagonale? Hängt jeder Knoten an zwei Stäben, die nicht auf einer Geraden liegen? Hält ein Lager waagrecht?',
    explanation: {
      detailed: v.kind === 'beweglich' ? whyText(b) : `${whyText(b)} Jedes Viereck ist durch eine Diagonale oder die Lager gehalten, jeder Knoten hängt an zwei Stäben in verschiedenen Richtungen, und die Lager halten waagrecht und senkrecht.`,
      short: verdictText(v),
    },
    established: [T`\text{${shortText(v)}}`],
    cards: [CARD_FACHWERK, CARD_BEWEGLICH],
  }
}

const rodChoice = (c: Choice, rod: number): Choice => ({ ...c, arrow: `r${rod}` })
const nodeChoice = (c: Choice, node: number): Choice => ({ ...c, arrow: `n${node}` })

// f = −1: Welcher Stab darf weg?
function removeStep(rng: Rng, b: Built): GuidedStep | null {
  const t = b.truss
  const good: number[] = []
  const bad: number[] = []
  t.rods.forEach((_, r) => (countTruss(without(t, r)).mobility === 0 ? good : bad).push(r))
  if (good.length === 0 || bad.length < 3) return null
  const right = rng.pick(good)
  const wrongs = rng.shuffle(bad).slice(0, 3)
  const choices = [right, ...wrongs].sort((x, y) => x - y).map((r) => rodChoice(choice(r === right ? 'richtig' : `falsch-${r}`, `Stab ${r + 1}`, r === right, r === right ? undefined : R.stab), r))
  return {
    id: 'weg',
    title: 'Umbauen',
    question: 'Ein Stab ist zu viel. Welcher dieser vier darf weg, ohne dass das Fachwerk beweglich wird?',
    statics: figureOf(b),
    choices,
    hint: 'Denk dir den Stab weg: Bleibt dann irgendwo ein Viereck ohne Diagonale oder ein Knoten an nur einem Stab übrig?',
    explanation: {
      detailed: `Ohne Stab ${right + 1} ist $f = 0$, und alles hält noch. Ohne einen der anderen wäre zwar auch $f = 0$, aber ein Teil könnte sich bewegen, während an anderer Stelle weiter ein Stab zu viel ist.`,
      short: `Stab ${right + 1} ist überflüssig, die anderen drei nicht.`,
    },
    established: [T`\text{ohne Stab ${right + 1}: bestimmt}`],
    cards: [CARD_FACHWERK, CARD_BEWEGLICH],
  }
}

const pairs = (t: Truss): [number, number][] =>
  t.nodes.flatMap((_, a) => t.nodes.slice(a + 1).flatMap((_, k): [number, number][] => (hasRod(t, a, a + 1 + k) || blocked(t, a, a + 1 + k) ? [] : [[a, a + 1 + k]])))

const lengthOf = (t: Truss, [a, b]: readonly [number, number]) => Math.hypot(t.nodes[a].x - t.nodes[b].x, t.nodes[a].y - t.nodes[b].y)

// f = 1, weil ein Stab fehlt: Wo gehört er hin? Auch nach dem Entfernen des überzähligen Stabs (Stufen 4 und 5)
function addStep(rng: Rng, t: Truss, fig: TrussFigure, question: string, id: string): GuidedStep | null {
  const all = pairs(t)
  const good = all.filter(([a, b]) => countTruss(plusRod(t, a, b)).mobility === 0)
  const bad = all.filter(([a, b]) => countTruss(plusRod(t, a, b)).mobility > 0)
  if (good.length === 0 || bad.length < 2) return null
  // kurze Stäbe zuerst: ein Stab quer durchs ganze Fachwerk wirkt unnatürlich
  const short = (ps: [number, number][]) => [...ps].sort((p, q) => lengthOf(t, p) - lengthOf(t, q))
  const right = rng.pick(short(good).slice(0, 2))
  const wrongs = rng.shuffle(short(bad).slice(0, 4)).slice(0, 3)
  const text = ([a, b]: [number, number]) => `zwischen ${nodeName(a)} und ${nodeName(b)}`
  const choices = options(rng, text(right), wrongs.map((w) => ({ content: text(w), rule: R.stab })))
  if (!choices) return null
  return {
    id,
    title: 'Umbauen',
    question,
    statics: fig,
    choices,
    hint: 'Such den Teil, der sich bewegen kann. Der Stab muss zwei Knoten verbinden, deren Abstand sich dabei ändert.',
    explanation: {
      detailed: `Wenn sich das Fachwerk bewegt, ändert sich der Abstand der Knoten ${nodeName(right[0])} und ${nodeName(right[1])}. Ein Stab dort hält sie fest. Zwischen den anderen Paaren bleibt der Abstand ohnehin gleich: Ein Stab dort hilft nicht.`,
      short: `Der Stab gehört ${text(right)}.`,
    },
    established: [T`\text{neuer Stab: ${nodeName(right[0])} bis ${nodeName(right[1])}}`],
    cards: [CARD_FACHWERK, CARD_BEWEGLICH],
  }
}

// „Was wäre, wenn …“: eine Änderung, die f verschiebt
const CHANGES: readonly { readonly text: (t: Truss) => string | null; readonly d: number; readonly why: string; readonly slips: readonly number[] }[] = [
  { text: () => 'Ein weiterer Knoten wird mit zwei Stäben angeschlossen.', d: 0, why: 'Der Knoten bringt zwei Gleichungen, die beiden Stäbe zwei Unbekannte: Es bleibt beim alten Wert.', slips: [2, -2, 1] },
  { text: (t) => (t.supports.some((s) => s.kind === 'los') ? `Das Loslager ${t.supports.find((s) => s.kind === 'los')!.name} wird durch ein Festlager ersetzt.` : null), d: -1, why: 'Ein Festlager bringt eine Lagerreaktion mehr als ein Loslager.', slips: [1, 0, -2] },
  { text: (t) => (t.supports.some((s) => s.kind === 'fest') ? `Das Festlager ${t.supports.find((s) => s.kind === 'fest')!.name} wird durch ein Loslager ersetzt.` : null), d: 1, why: 'Ein Loslager bringt eine Lagerreaktion weniger als ein Festlager.', slips: [-1, 0, 2] },
  { text: () => 'Zwischen zwei Knoten kommt ein Stab dazu.', d: -1, why: 'Ein Stab bringt eine Unbekannte und keine Gleichung.', slips: [1, 0, -2] },
  { text: () => 'Ein weiterer Knoten wird mit drei Stäben angeschlossen.', d: -1, why: 'Der Knoten bringt zwei Gleichungen, die drei Stäbe drei Unbekannte.', slips: [1, 0, 2] },
  { text: () => 'Ein Knoten kommt mit nur einem Stab dazu.', d: 1, why: 'Der Knoten bringt zwei Gleichungen, der Stab nur eine Unbekannte.', slips: [-1, 0, 2] },
]

function changeStep(rng: Rng, b: Built): GuidedStep | null {
  const c = rng.pick(CHANGES)
  const text = c.text(b.truss)
  if (!text) return null
  const f = b.count.f
  const choices = options(rng, T`$f = ${f + c.d}$`, c.slips.map((d) => ({ content: T`$f = ${f + d}$`, rule: R.umbau })))
  if (!choices) return null
  return {
    id: 'umbau',
    title: 'Was wäre, wenn …',
    question: `${text} Wie groß ist $f$ dann?`,
    choices,
    hint: 'Welche der Zahlen $k$, $s$ und $a$ ändern sich, und um wie viel?',
    explanation: { detailed: `${c.why} Aus $f = ${f}$ wird $f = ${f + c.d}$.`, short: T`$f = ${f + c.d}$` },
    established: [T`\text{nach dem Umbau: } f = ${f + c.d}`],
    cards: [CARD_FACHWERK],
  }
}

// Bildungsgesetz: Welcher Knoten kommt als Nächstes dazu?
function growStep(rng: Rng, b: Built): GuidedStep | null {
  const t = b.truss
  const tri: number[][] = []
  for (let i = 0; i < t.nodes.length; i++) for (let j = i + 1; j < t.nodes.length; j++) for (let k = j + 1; k < t.nodes.length; k++) if (hasRod(t, i, j) && hasRod(t, j, k) && hasRod(t, i, k)) tri.push([i, j, k])
  if (tri.length === 0) return null
  const set = new Set(rng.pick(tri))
  const links = (n: number) => t.nodes.reduce((c, _, m) => c + (set.has(m) && hasRod(t, n, m) ? 1 : 0), 0)
  const open = () => t.nodes.map((_, i) => i).filter((i) => !set.has(i))
  for (let grow = rng.int(0, Math.max(0, t.nodes.length - 6)); grow > 0; grow--) {
    const next = open().filter((n) => links(n) >= 2)
    if (next.length === 0) break
    set.add(rng.pick(next))
  }
  const good = open().filter((n) => links(n) === 2)
  const bad = open().filter((n) => links(n) < 2)
  if (good.length === 0 || bad.length < 2) return null
  const right = rng.pick(good)
  const wrongs = rng.shuffle(bad).slice(0, 3)
  const start = [...set].sort((x, y) => x - y)
  const choices = [right, ...wrongs].sort((x, y) => x - y).map((n) => nodeChoice(choice(n === right ? 'richtig' : `falsch-${n}`, `Knoten ${nodeName(n)}`, n === right, n === right ? undefined : R.anschluss), n))
  const inside = t.rods.flatMap(([a, c], i) => (set.has(a) && set.has(c) ? [i] : []))
  return {
    id: 'anschluss',
    title: 'Aufbau aus Dreiecken',
    question: `${set.size === 3 ? 'Der Aufbau beginnt mit dem Dreieck' : 'Fertig ist der Teil mit den Knoten'} ${list(start.map(nodeName))}. Welcher Knoten lässt sich als Nächstes mit zwei Stäben anschließen?`,
    statics: trussFigure(t, [], { title: 'Fertiger Teil hervorgehoben', state: (r) => (inside.includes(r) ? 'mark' : undefined) }),
    choices,
    hint: 'Folge von jedem Knoten aus den Stäben: Wie viele davon enden am fertigen Teil?',
    explanation: {
      detailed: `Von Knoten ${nodeName(right)} führen zwei Stäbe zum fertigen Teil. So kommt Knoten für Knoten dazu: je zwei Gleichungen und zwei Unbekannte, $f$ bleibt gleich.`,
      short: `Nur Knoten ${nodeName(right)} hängt mit zwei Stäben am fertigen Teil.`,
    },
    cards: [CARD_FACHWERK],
  }
}

// Alle Lagerkräfte parallel: Was hilft?
function slideStep(rng: Rng, b: Built): GuidedStep | null {
  const s = rng.pick(b.truss.supports)
  const choices = options(rng, `Das Loslager ${s.name} durch ein Festlager ersetzen`, [
    { content: 'Noch eine Diagonale einbauen', rule: R.grund },
    { content: 'Noch ein Loslager auf dem Boden dazustellen', rule: R.grund },
    { content: 'Die zweite Diagonale weglassen', rule: R.grund },
  ])
  if (!choices) return null
  return {
    id: 'halten',
    title: 'Umbauen',
    question: 'Was macht das Fachwerk fest?',
    choices,
    hint: 'In welche Richtung bewegt sich das Ganze, und welches Lager hält in dieser Richtung?',
    explanation: {
      detailed: 'Das Fachwerk selbst ist starr, es rutscht nur als Ganzes waagrecht weg. Dagegen hilft kein Stab, sondern nur eine waagrechte Lagerkraft, und die hat ein Festlager.',
      short: 'Es fehlt eine waagrechte Lagerkraft.',
    },
    established: [T`\text{${s.name} als Festlager: hält}`],
    cards: [CARD_BEWEGLICH],
  }
}

// Stab versetzen (Stufe 4): Ein überzähliger Stab wandert dorthin, wo einer fehlt
function moveStep(rng: Rng, b: Built): GuidedStep | null {
  const t = b.truss
  // überzählig: ohne ihn bewegt sich nicht mehr als vorher
  const spare = t.rods.flatMap((_, r) => (countTruss(without(t, r)).mobility === b.count.mobility ? [r] : []))
  if (spare.length === 0) return null
  const r = rng.pick(spare)
  const rest = without(t, r)
  return addStep(rng, rest, trussFigure(t, [], { title: 'Der Stab, der versetzt wird, ist hervorgehoben', state: (x) => (x === r ? 'mark' : undefined) }), `Stab ${r + 1} hält nichts zusätzlich und soll versetzt werden. Wohin?`, 'versetzen')
}

// Stufe 5: Bilder von Umbauten. Beweglich: Welcher Umbau hält? Sonst: Welcher Umbau wäre beweglich, obwohl f gleich bleibt?
function pictureStep(rng: Rng, b: Built): GuidedStep | null {
  const t = b.truss
  const wantFixed = b.count.mobility > 0
  const variants: { readonly truss: Truss; readonly text: string; readonly count: TrussCount }[] = []
  const put = (x: Truss, text: string) => variants.push({ truss: x, text, count: countTruss(x) })
  const free = pairs(t).filter((p) => lengthOf(t, p) <= 1.01 * Math.max(...t.rods.map((r) => lengthOf(t, r))))
  t.rods.forEach((rod, r) => {
    if (rod.some((n) => rodsAt(t, n).length <= 2)) return
    for (const p of free) if (!p.every((n) => rod.includes(n))) put(plusRod(without(t, r), ...p), `Stab ${r + 1} versetzt: jetzt zwischen ${nodeName(p[0])} und ${nodeName(p[1])}`)
  })
  t.supports.forEach((s, i) => {
    if (s.kind === 'los') put(swapKind(t, i, 'fest'), `${s.name} als Festlager`)
    else put(swapKind(t, i, 'los'), `${s.name} als Loslager`)
  })
  // richtig: bestimmt (f = 0 und starr) bzw. beweglich bei f = 0
  const good = variants.filter((v) => (wantFixed ? v.count.mobility === 0 && v.count.f === 0 : v.count.mobility > 0 && v.count.f === 0))
  const bad = variants.filter((v) => (wantFixed ? v.count.mobility > 0 : v.count.mobility === 0 && v.count.f === 0))
  if (good.length === 0 || bad.length < 3) return null
  const right = rng.pick(good)
  const wrongs: typeof bad = []
  for (const v of rng.shuffle(bad)) {
    if (wrongs.some((w) => w.text === v.text || w.text.split(':')[0] === v.text.split(':')[0])) continue
    wrongs.push(v)
    if (wrongs.length === 3) break
  }
  if (wrongs.length < 3) return null
  const pic = (x: Truss) => trussFigure(x, [], { compact: true, title: 'Umbau' })
  const reason = (v: (typeof variants)[number]) => {
    const verdict = verdictOf(v.count)
    if (!wantFixed) return { detailed: 'In diesem Bild hält alles: Jeder Knoten hängt an Stäben in verschiedenen Richtungen, jedes Viereck ist gehalten, und die Lager halten waagrecht und senkrecht. Gesucht ist das Bild, in dem trotz gleicher Zahl etwas nachgibt.', short: 'Hier hält alles.' }
    const why = verdict.kind === 'beweglich' ? WHY[verdict.why] : 'es fehlt ein Stab oder eine Lagerkraft'
    return { detailed: `Dieses Fachwerk bewegt sich noch: ${why}. Zähl nicht nur, sondern prüf jedes Viereck, jeden Knoten und die Lager.`, short: `Noch beweglich: ${why}.` }
  }
  const choices = rng.shuffle([
    { ...choice('richtig', right.text, true), statics: pic(right.truss) },
    ...wrongs.map((w, i) => ({ ...choice(`falsch-${i}`, w.text, false, wantFixed ? R.beweglich : R.grund, reason(w)), statics: pic(w.truss) })),
  ])
  return {
    id: 'bilder',
    title: 'Umbauen',
    question: wantFixed ? 'Welcher Umbau macht das Fachwerk statisch bestimmt?' : 'Bei allen vier Umbauten bleibt $f = 0$. Welcher macht das Fachwerk beweglich?',
    choices,
    hint: 'Prüf in jedem Bild: Hat jedes Viereck eine Diagonale? Hängt jeder Knoten an zwei Stäben, die nicht auf einer Geraden liegen? Hält ein Lager waagrecht?',
    explanation: wantFixed
      ? { detailed: `${right.text}: Damit ist $f = 0$, und nichts kann sich mehr bewegen.`, short: right.text }
      : { detailed: `${right.text}: $f$ bleibt $0$, aber ${WHY[motionKind(right.count.mode!)]}.`, short: right.text },
    established: [T`\text{Umbau gefunden}`],
    cards: [CARD_BEWEGLICH],
  }
}

// ---------------------------------------------------------------- Aufgabe

const sig = (t: Truss) =>
  `${t.nodes.map((p) => `${p.x},${p.y}`).join(' ')}#${t.rods.map((r) => r.join('-')).join(' ')}#${t.supports.map((s) => `${s.kind[0]}${s.node}${s.out[0]}`).join(' ')}`

function attempt(rng: Rng, ref: TaskRef): TrussTask | null {
  const level = ref.level
  const b = level <= 3 ? simpleDraft(rng, level) : trickyDraft(rng, level)
  if (!b || b.count.mobility > 1 || b.truss.nodes.length > 11) return null
  // Stufen 1 bis 3 ohne Ausnahmefälle; in Stufe 2 und 3 ohne überladene Bilder
  if (level <= 3 && b.verdict.kind === 'beweglich') return null
  if (b.truss.rods.length > (level === 1 ? 11 : 19) || (b.verdict.kind === 'unbestimmt' && b.verdict.k > 3)) return null
  const steps: (GuidedStep | null)[] = [countStep(rng, b, level)]
  if (level === 1) steps.push(supportStep(rng, b))
  const f = b.count.f
  if (level <= 3) {
    steps.push(verdictStep(rng, b))
    const missingRod = f === 1 && reactionsOf(b.truss) === 3
    if (level >= 2) {
      const extra =
        f < 0 && f >= -1 && rng.chance(0.75)
          ? removeStep(rng, b)
          : missingRod && rng.chance(0.75)
            ? addStep(rng, b.truss, figureOf(b), 'Ein Stab fehlt. Wo gehört er hin?', 'fehlt')
            : f === 0 && rng.chance(0.6)
              ? growStep(rng, b)
              : changeStep(rng, b)
      steps.push(extra)
    }
  } else {
    steps.push(numberStep(rng, b), lookStep(rng, b))
    const v = b.verdict
    if (level === 4) steps.push(v.kind === 'beweglich' ? (v.why === 'lager' ? slideStep(rng, b) : moveStep(rng, b)) : f === -1 ? removeStep(rng, b) : changeStep(rng, b))
    else steps.push(pictureStep(rng, b))
  }
  if (steps.some((s) => s === null)) return null
  const done = steps as GuidedStep[]
  const last = done[done.length - 1].id
  return {
    ref,
    instruction: level >= 4 ? 'Prüf, ob das Fachwerk statisch bestimmt ist und ob wirklich alles hält.' : 'Prüf, ob das Fachwerk statisch bestimmt ist.',
    note: 'Lasten spielen dafür keine Rolle. Längen in m.',
    steps: done,
    cards: level >= 4 ? [CARD_FACHWERK, CARD_BEWEGLICH] : [CARD_FACHWERK],
    statics: figureOf(b),
    resultStatics: resultFigure(b),
    resultText: b.verdict.kind === 'beweglich' ? `$f = ${f}$, trotzdem ${verdictText(b.verdict)}` : `$f = ${f}$: ${shortText(b.verdict)}`,
    truss: b.truss,
    loads: [],
    solution: null,
    unit: 'kN',
    answers: [],
    blocks: ['aufbau'],
    form: `tm-fachwerk|${level}|aufbau|${last}|${sig(b.truss)}`,
  }
}

export function buildAufbauTask(ref: TaskRef): TrussTask {
  for (let i = 0; i < 400; i++) {
    const task = attempt(createRng(`tm-fachwerk-aufbau:${ref.level}:${ref.seed}:${i}`), ref)
    if (task) return task
  }
  throw new Error(`Keine Aufgabe für aufbau.${ref.level}-${ref.seed}`)
}
