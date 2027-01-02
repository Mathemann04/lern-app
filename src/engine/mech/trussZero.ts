import type { Explanation } from '../explain/texts.ts'
import type { Choice, GuidedStep } from '../guided/types.ts'
import { type Rng, createRng } from '../random/rng.ts'
import { isZero, rat } from '../rational.ts'
import type { TaskRef } from '../tasks/taskNumber.ts'
import { type Truss, type TrussLoad, type TrussSolution, type ZeroFind, type ZeroRule, findZeroRods, inLine, isSupported, isZeroForce, reactionList, rodsAt, ruleAt, rulesFindAll, solveTruss } from './truss.ts'
import { TRUSS_R as R } from './trussErrorRules.ts'
import { type TrussFigure, trussFigure } from './trussFigure.ts'
import { CARD_NULLSTAB, type Cand, type TrussTask, freeDirections, list, loadKey, loadNames, nodeName, options, rodNames } from './trussKit.ts'
import { type Draft, type ShapeKind, draftOf } from './trussShapes.ts'

// Baustein „Nullstäbe“ der Fachwerke (M11 Schritt 5a): die drei Regeln, alle Nullstäbe im Bild antippen, in Runden, an großen
// Fachwerken mit Fallen am Lagerknoten und mit zwei Lastfällen. Nullstab ist, was die Rechnung sagt; genommen werden nur
// Fachwerke, bei denen die Regeln genau diese Stäbe finden.

export const RULE_TEXT: Readonly<Record<ZeroRule, string>> = {
  1: 'unbelastet, zwei Stäbe nicht in einer Linie: beide sind Nullstäbe',
  2: 'zwei Stäbe, äußere Kraft in Richtung des einen: der andere ist ein Nullstab',
  3: 'unbelastet, drei Stäbe, zwei davon in einer Linie: der dritte ist ein Nullstab',
}
const NO_RULE = 'hier greift keine der drei Regeln'
const cap = (s: string) => s[0].toUpperCase() + s.slice(1)

// ---------------------------------------------------------------- Warum (nicht)?

const isLoaded = (loads: readonly TrussLoad[], n: number) => loads.some((l) => l.node === n)

// Sähe der Knoten ohne seine äußere Kraft nach einer Regel aus, die diesen Stab trifft?
function looksZeroAt(t: Truss, node: number, rod: number, active: ReadonlySet<number>): boolean {
  const rods = rodsAt(t, node).filter((r) => active.has(r))
  if (rods.length === 2) return !inLine(t, node, rods[0], rods[1])
  if (rods.length !== 3) return false
  const rest = rods.filter((r) => r !== rod)
  return inLine(t, node, rest[0], rest[1]) && !inLine(t, node, rest[0], rod)
}

export type Trap = { readonly rod: number; readonly node: number; readonly rule: string }

// Falle an einem Stab, der kein Nullstab ist: belasteter Knoten oder Lagerknoten, an dem die Regel sonst griffe
export function trapAt(t: Truss, loads: readonly TrussLoad[], rod: number, active: ReadonlySet<number>): Trap | null {
  for (const node of t.rods[rod]) {
    if (!looksZeroAt(t, node, rod, active)) continue
    if (isLoaded(loads, node)) return { rod, node, rule: R.belastet }
    if (isSupported(t, node)) return { rod, node, rule: R.lagerknoten }
  }
  return null
}

function wrongWhy(t: Truss, loads: readonly TrussLoad[], rod: number, active: ReadonlySet<number>): { readonly rule: string; readonly why: Explanation } {
  const trap = trapAt(t, loads, rod, active)
  if (trap?.rule === R.belastet)
    return {
      rule: R.belastet,
      why: { detailed: `Am Knoten ${nodeName(trap.node)} greift eine Last an. Dort gilt die Regel nicht: Der Stab ${rod + 1} hilft, diese Last aufzunehmen.`, short: `Knoten ${nodeName(trap.node)} ist belastet.` },
    }
  if (trap)
    return {
      rule: R.lagerknoten,
      why: { detailed: `Am Knoten ${nodeName(trap.node)} sitzt ein Lager. Die Lagerkraft ist eine äußere Kraft, der Knoten ist also nicht unbelastet: Der Stab ${rod + 1} hilft, sie aufzunehmen.`, short: `Am Knoten ${nodeName(trap.node)} wirkt eine Lagerkraft.` },
    }
  const [a, b] = t.rods[rod]
  return {
    rule: R.geraten,
    why: { detailed: `Weder am Knoten ${nodeName(a)} noch am Knoten ${nodeName(b)} passt für Stab ${rod + 1} eine der drei Regeln.`, short: `An ${nodeName(a)} und ${nodeName(b)} greift keine Regel.` },
  }
}

// äußere Kraft am Knoten in Worten (Regel 2)
function forceWords(t: Truss, sol: TrussSolution, loads: readonly TrussLoad[], node: number): string {
  if (isLoaded(loads, node)) return 'Die Last'
  const own = reactionList(t).flatMap((r, i) => (r.node === node && !isZero(sol.reactions[i]) ? [r.name] : []))
  const none = reactionList(t).flatMap((r, i) => (r.node === node && isZero(sol.reactions[i]) ? [r.name] : []))
  return `Die Lagerkraft $${own[0]}$${none.length > 0 ? ` (hier ist $${none[0]} = 0$)` : ''}`
}

export function findWhy(t: Truss, sol: TrussSolution, loads: readonly TrussLoad[], f: ZeroFind, gone: readonly number[]): string {
  const node = nodeName(f.node)
  const left = rodsAt(t, f.node).filter((r) => !gone.includes(r))
  const after = gone.some((r) => t.rods[r].includes(f.node)) ? 'ohne die schon gefundenen Nullstäbe ' : ''
  if (f.rule === 1) return `Knoten ${node} ist unbelastet, und ${after}treffen sich dort nur die Stäbe ${rodNames(left)}, nicht in einer Linie: beide null.`
  if (f.rule === 3) {
    const pair = left.filter((r) => r !== f.rod)
    return `Knoten ${node} ist unbelastet, ${after}bleiben dort drei Stäbe. Die Stäbe ${rodNames(pair)} liegen in einer Linie, quer dazu hält nichts gegen: Stab ${f.rod + 1} ist null.`
  }
  const other = left.find((r) => r !== f.rod)!
  return `Am Knoten ${node} ${after}enden nur zwei Stäbe. ${forceWords(t, sol, loads, f.node)} wirkt genau in Richtung von Stab ${other + 1}; quer dazu hält nichts gegen: Stab ${f.rod + 1} ist null.`
}

// Die Gründe einer Runde, jeder Knoten einmal
function roundWhy(t: Truss, sol: TrussSolution, loads: readonly TrussLoad[], found: readonly ZeroFind[], rounds: readonly number[]): string {
  const seen = new Set<string>()
  return found
    .filter((f) => rounds.includes(f.round))
    .flatMap((f) => {
      const key = `${f.node}:${f.rule}`
      if (seen.has(key)) return []
      seen.add(key)
      return [findWhy(t, sol, loads, f, found.filter((g) => g.round < f.round).map((g) => g.rod))]
    })
    .join(' ')
}

// ---------------------------------------------------------------- Schritte

// alle Nullstäbe (der Runden rounds) antippen; gone: schon gefundene (stehen gestrichelt im Bild, nicht zur Wahl)
export function tapStep(t: Truss, sol: TrussSolution, loads: readonly TrussLoad[], found: readonly ZeroFind[], names: readonly string[], opts: { readonly id: string; readonly title: string; readonly question: string; readonly rounds: readonly number[]; readonly gone?: readonly number[] }): GuidedStep {
  const gone = opts.gone ?? []
  const now = found.filter((f) => opts.rounds.includes(f.round))
  const active = new Set(t.rods.map((_, i) => i).filter((i) => !gone.includes(i)))
  // am Ende übrige Stäbe: für die Gründe, warum ein Stab keiner ist, auch nach den späteren Runden
  const last = new Set([...active].filter((i) => !now.some((f) => f.rod === i)))
  const choices: Choice[] = [...active].map((rod): Choice => {
    const hit = now.find((f) => f.rod === rod)
    const base = { id: `stab-${rod + 1}`, content: `Stab ${rod + 1}`, rod }
    if (hit) {
      const why = findWhy(t, sol, loads, hit, found.filter((g) => g.round < hit.round).map((g) => g.rod))
      return { ...base, correct: true, missedRuleId: hit.round > opts.rounds[0] || gone.length > 0 ? R.runde : R.uebersehen, whyMissed: { detailed: why, short: why } }
    }
    // in Runde 1 erst später ein Nullstab: kein Fehler gegen die Regel, nur noch nicht zu sehen
    const later = found.find((f) => f.rod === rod)
    if (later) {
      const text = `Stab ${rod + 1} wird erst ein Nullstab, wenn du die anderen weggedacht hast. Jetzt greift an seinen Knoten noch keine Regel.`
      return { ...base, correct: false, errorRuleId: R.geraten, whyWrong: { detailed: text, short: text } }
    }
    const w = wrongWhy(t, loads, rod, trapAt(t, loads, rod, active) ? active : last)
    return { ...base, correct: false, errorRuleId: w.rule, whyWrong: w.why }
  })
  const why = roundWhy(t, sol, loads, found, opts.rounds)
  const rods = now.map((f) => f.rod)
  return {
    id: opts.id,
    title: opts.title,
    question: opts.question,
    multi: true,
    statics: { ...trussFigure(t, loads, { loadNames: names, title: 'Fachwerk zum Antippen', state: (r) => (gone.includes(r) ? 'null' : undefined) }), dimsX: [], dimsY: [] },
    choices,
    hint: gone.length > 0 ? 'Denk dir die gestrichelten Stäbe weg. An welchen Knoten bleiben jetzt nur noch zwei oder drei Stäbe?' : 'Geh die Knoten der Reihe nach durch: Ist er unbelastet? Wie viele Stäbe enden dort, und liegen zwei davon in einer Linie?',
    explanation: { detailed: why, short: `Nullstäbe: ${rodNames(rods)}.` },
    established: [`\\text{${gone.length > 0 ? 'dazu ' : ''}Nullst${rods.length === 1 ? 'ab' : 'äbe'}: ${rodNames(rods)}}`],
    cards: [CARD_NULLSTAB],
  }
}

// Stufe 1: Welche Regel gilt an diesem Knoten?
function ruleStep(rng: Rng, c: Case, node: number): GuidedStep | null {
  const all = new Set(c.t.rods.map((_, i) => i))
  const hit = ruleAt(c.t, c.sol, c.loads, node, all)
  // Regel 2 am Festlager setzt F_Ax = 0 voraus: erst ab Stufe 4
  if (hit?.rule === 2 && c.t.supports.some((s) => s.node === node && s.kind === 'fest')) return null
  const right = hit ? cap(RULE_TEXT[hit.rule]) : cap(NO_RULE)
  const wrong: Cand[] = ([1, 2, 3] as const).filter((r) => r !== hit?.rule).map((r) => ({ content: cap(RULE_TEXT[r]), rule: isLoaded(c.loads, node) && r !== 2 ? R.belastet : isSupported(c.t, node) && r !== 2 ? R.lagerknoten : R.regel }))
  if (hit) wrong.push({ content: cap(NO_RULE), rule: R.uebersehen })
  const choices = options(rng, right, rng.shuffle(wrong))
  if (!choices) return null
  const rods = rodsAt(c.t, node)
  const count = `Am Knoten ${nodeName(node)} enden ${['', 'ein Stab', 'zwei Stäbe', 'drei Stäbe', 'vier Stäbe', 'fünf Stäbe'][rods.length] ?? `${rods.length} Stäbe`}`
  const why = hit
    ? findWhy(c.t, c.sol, c.loads, { rod: hit.rods[0], rule: hit.rule, node, round: 1 }, [])
    : `${count}${isLoaded(c.loads, node) ? ', und eine Last greift an' : isSupported(c.t, node) ? ', und eine Lagerkraft wirkt' : ''}. Dazu passt keine der drei Regeln: Hier musst du rechnen oder an anderen Knoten anfangen.`
  return {
    id: 'regel',
    title: `Knoten ${nodeName(node)}`,
    question: `Schau dir Knoten ${nodeName(node)} an. Was gilt dort?`,
    statics: trussFigure(c.t, c.loads, { loadNames: c.names, focus: node, title: `Fachwerk, Knoten ${nodeName(node)} hervorgehoben` }),
    choices,
    hint: 'Drei Fragen: Greift eine äußere Kraft an (Last oder Lagerkraft)? Wie viele Stäbe enden hier? Liegen zwei davon in einer Linie?',
    explanation: { detailed: why, short: right },
    established: [`\\text{Knoten ${nodeName(node)}: ${hit ? `Regel ${hit.rule}` : 'keine Regel'}}`],
    cards: [CARD_NULLSTAB],
  }
}

// Warum ist Stab … ein Nullstab?
function reasonStep(rng: Rng, c: Case): GuidedStep | null {
  const f = rng.pick(c.found)
  const t = c.t
  const gone = c.found.filter((g) => g.round < f.round).map((g) => g.rod)
  const line = (node: number, rule: ZeroRule) => `Knoten ${nodeName(node)}: ${RULE_TEXT[rule]}`
  const other = t.rods[f.rod].find((n) => n !== f.node)!
  // am anderen Ende darf keine Regel denselben Stab liefern (sonst gäbe es zwei richtige Gründe)
  const active = new Set(t.rods.map((_, i) => i).filter((i) => !gone.includes(i)))
  const there = ruleAt(t, c.sol, c.loads, other, active)
  if (there?.rods.includes(f.rod)) return null
  const rule = (n: number) => (isLoaded(c.loads, n) ? R.belastet : isSupported(t, n) ? R.lagerknoten : R.regel)
  const choices = options(rng, line(f.node, f.rule), [
    ...rng.shuffle([1, 2, 3] as const).filter((r) => r !== f.rule).map((r) => ({ content: line(f.node, r), rule: R.regel })).slice(0, 1),
    ...rng.shuffle([1, 3] as const).map((r) => ({ content: line(other, r), rule: rule(other) })),
  ])
  if (!choices) return null
  const why = findWhy(t, c.sol, c.loads, f, gone)
  return {
    id: 'grund',
    title: 'Begründen',
    question: `Warum ist Stab ${f.rod + 1} ein Nullstab?`,
    statics: trussFigure(t, c.loads, { loadNames: c.names, title: `Fachwerk, Stab ${f.rod + 1} hervorgehoben`, state: (r) => (r === f.rod ? 'mark' : gone.includes(r) ? 'null' : undefined) }),
    choices,
    hint: 'Sieh dir beide Enden des Stabs an. An welchem passt alles: äußere Kraft, Zahl der Stäbe und gemeinsame Linie?',
    explanation: { detailed: why, short: line(f.node, f.rule) },
    established: [`\\text{Stab ${f.rod + 1}: Regel ${f.rule} am Knoten ${nodeName(f.node)}}`],
    cards: [CARD_NULLSTAB],
  }
}

// Falle: Warum ist Stab … kein Nullstab?
function trapStep(rng: Rng, c: Case): GuidedStep | null {
  const left = new Set(c.t.rods.map((_, i) => i).filter((i) => !c.found.some((f) => f.rod === i)))
  const traps = [...left].flatMap((r) => trapAt(c.t, c.loads, r, left) ?? [])
  if (traps.length === 0) return null
  const trap = rng.pick(traps)
  const node = nodeName(trap.node)
  const loaded = trap.rule === R.belastet
  const right = loaded ? `Am Knoten ${node} greift eine Last an` : `Am Knoten ${node} wirkt eine Lagerkraft`
  const other = c.t.rods[trap.rod].find((n) => n !== trap.node)!
  const choices = options(rng, right, [
    { content: 'Doch, er ist einer: Die Regel passt zu den Stäben', rule: trap.rule },
    { content: `Am Knoten ${node} enden zu viele Stäbe`, rule: R.regel },
    ...(isLoaded(c.loads, other) || isSupported(c.t, other) ? [] : [{ content: `Am Knoten ${nodeName(other)} greift eine Last an`, rule: R.regel }]),
  ])
  if (!choices) return null
  return {
    id: 'falle',
    title: 'Genau hinsehen',
    question: `Am Knoten ${node} sieht es nach einer Nullstab-Regel aus. Warum ist Stab ${trap.rod + 1} trotzdem kein Nullstab?`,
    statics: trussFigure(c.t, c.loads, { loadNames: c.names, focus: trap.node, title: `Fachwerk, Stab ${trap.rod + 1} hervorgehoben`, state: (r) => (r === trap.rod ? 'mark' : left.has(r) ? undefined : 'null') }),
    choices,
    hint: 'Welche Bedingung steht in jeder Regel ganz vorn?',
    explanation: {
      detailed: `${right}. Die Regeln 1 und 3 gelten nur am unbelasteten Knoten, und ${loaded ? 'die Last' : 'die Lagerkraft'} wirkt hier nicht so, dass Regel 2 diesen Stab trifft. Stab ${trap.rod + 1} muss mithalten.`,
      short: `${right}, der Knoten ist nicht unbelastet.`,
    },
    established: [`\\text{Stab ${trap.rod + 1}: kein Nullstab}`],
    cards: [CARD_NULLSTAB],
  }
}

// Stufe 5: Was folgt aus den zwei Lastfällen?
function compareStep(rng: Rng, c1: Case, c2: Case): GuidedStep | null {
  const z1 = c1.found.map((f) => f.rod)
  const z2 = c2.found.map((f) => f.rod)
  const only1 = z1.filter((r) => !z2.includes(r))
  const both = z1.filter((r) => z2.includes(r))
  const r = only1.length > 0 ? rng.pick(only1) : rng.pick(both)
  const moving = only1.length > 0
  const right = moving ? 'Nein, im zweiten Lastfall trägt er mit' : 'Nein, er hält Knoten in ihrer Lage, und andere Lasten können kommen'
  const choices = options(rng, right, [
    { content: 'Ja, ein Nullstab hat keine Aufgabe', rule: R.weglassen },
    { content: 'Ja, aber nur, wenn man die anderen Stäbe dicker macht', rule: R.weglassen },
    { content: moving ? 'Nein, ein Nullstab trägt immer die größte Kraft' : 'Nein, in einem Nullstab wirkt immer die halbe Last', rule: R.geraten, why: { detailed: 'Nullstab heißt: Bei dieser Last ist die Stabkraft genau null. Er trägt gerade keine Kraft, auch keine kleine.', short: 'In einem Nullstab ist die Kraft genau null.' } },
  ])
  if (!choices) return null
  return {
    id: 'weglassen',
    title: 'Was folgt daraus?',
    question: `Stab ${r + 1} ist ${moving ? 'im ersten Lastfall' : 'in beiden Lastfällen'} ein Nullstab. Darf man ihn weglassen?`,
    statics: trussFigure(c2.t, c2.loads, { loadNames: c2.names, title: `Zweiter Lastfall, Stab ${r + 1} hervorgehoben`, state: (x) => (x === r ? 'mark' : undefined) }),
    choices,
    hint: 'Was passiert mit $f = 2k - s - a$, wenn ein Stab fehlt? Und bleibt die Last immer dort?',
    explanation: {
      detailed: `${moving ? `Im zweiten Lastfall hat Stab ${r + 1} eine Kraft. ` : ''}Ohne ihn wäre $f = 1$: Das Fachwerk wäre verschieblich. Nullstäbe lässt man nur beim **Rechnen** weg, nie beim Bauen.`,
      short: 'Beim Rechnen darf man ihn wegdenken, beim Bauen nicht.',
    },
    established: [`\\text{Nullstäbe bleiben eingebaut}`],
    cards: [CARD_NULLSTAB],
  }
}

// ---------------------------------------------------------------- Aufgabe

type Case = { readonly t: Truss; readonly loads: readonly TrussLoad[]; readonly names: readonly string[]; readonly sol: TrussSolution; readonly found: readonly ZeroFind[] }

const SHAPES: Readonly<Record<number, readonly (readonly [ShapeKind, number, number])[]>> = {
  1: [['traeger', 2, 2], ['traeger', 2, 2], ['dach', 2, 2], ['krag', 1, 2], ['krag', 2, 2], ['kragspitz', 2, 2], ['mast', 1, 2], ['mast', 2, 2], ['trapez', 3, 3], ['strebe', 2, 2]],
  2: [['traeger', 2, 3], ['dach', 4, 4], ['krag', 2, 2], ['kragspitz', 2, 3], ['mast', 2, 2], ['trapez', 3, 4]],
  3: [['traeger', 3, 3], ['dach', 4, 4], ['krag', 2, 3], ['kragspitz', 2, 3], ['mast', 2, 3], ['trapez', 4, 4]],
  4: [['traeger', 3, 4], ['dach', 4, 4], ['krag', 3, 3], ['kragspitz', 3, 3], ['mast', 3, 3], ['trapez', 4, 4]],
  5: [['traeger', 3, 4], ['dach', 4, 4], ['krag', 3, 3], ['kragspitz', 3, 3], ['mast', 3, 3], ['trapez', 4, 4]],
}

// Lasten an üblichen Knoten, Beträge verschieden, damit sich nichts zufällig aufhebt
export function placeLoads(rng: Rng, d: Draft, n: number, sideways: number): TrussLoad[] | null {
  const spots = rng.shuffle(d.spots).slice(0, n)
  if (spots.length < n) return null
  const sizes = rng.shuffle([6, 8, 10, 12, 18])
  const out: TrussLoad[] = []
  for (const [i, node] of spots.entries()) {
    const dirs = freeDirections(d.truss, node)
    const level = dirs.filter((x) => x === 'l' || x === 'r')
    const dir = rng.chance(sideways) && level.length > 0 ? rng.pick(level) : dirs.includes('d') ? 'd' : null
    if (!dir) return null
    const v = sizes[i]
    out.push({ node, fx: rat(dir === 'r' ? v : dir === 'l' ? -v : 0), fy: rat(dir === 'd' ? -v : 0) })
  }
  return out.sort((a, b) => a.node - b.node)
}

function caseOf(d: Draft, loads: readonly TrussLoad[]): Case | null {
  const sol = solveTruss(d.truss, loads)
  if (!sol) return null
  // jedes Lager soll tragen (ein Lager ganz ohne Kraft verwirrt an dieser Stelle)
  const rs = reactionList(d.truss)
  if (d.truss.supports.some((s) => rs.every((r, i) => r.node !== s.node || isZero(sol.reactions[i])))) return null
  const found = findZeroRods(d.truss, sol, loads)
  if (found.length === 0 || !rulesFindAll(sol, found)) return null
  return { t: d.truss, loads, names: loadNames(loads, 'kN'), sol, found }
}

// Regel 2 am Festlager braucht F_Ax = 0; das sieht man erst nach dem Gedanken an die Kräftesumme: erst ab Stufe 4
const usesFixed = (c: Case) => c.found.some((f) => f.rule === 2 && c.t.supports.some((s) => s.node === f.node && s.kind === 'fest'))

function attempt(rng: Rng, ref: TaskRef): TrussTask | null {
  const level = ref.level
  const [kind, lo, hi] = rng.pick(SHAPES[level])
  // in Stufe 1 auch krumme Feldmaße: Gerechnet wird hier nichts
  const d = draftOf(rng, kind, rng.int(lo, hi), level === 1)
  const n = level === 1 ? 1 : level === 2 ? rng.int(1, 2) : level === 3 ? rng.int(1, 2) : level === 4 ? rng.int(1, 3) : 1
  const loads = placeLoads(rng, d, n, level === 1 ? 0.15 : 0.25)
  if (!loads) return null
  const c = caseOf(d, loads)
  if (!c) return null
  const rounds = Math.max(...c.found.map((f) => f.round))
  const many = c.found.length
  // nicht fast alles Nullstäbe: Es soll ein Fachwerk bleiben
  if (many > c.t.rods.length * (level === 3 || level === 5 ? 0.62 : 0.5)) return null
  if (level <= 3 && usesFixed(c)) return null
  const steps: (GuidedStep | null)[] = []
  const ask = 'Tippe alle Nullstäbe an.'
  let second: Case | null = null
  if (level === 1) {
    if (rounds > 1 || many > 3) return null
    const focus = rng.chance(0.75) ? rng.pick(c.found).node : rng.pick(c.t.nodes.map((_, i) => i).filter((i) => !c.found.some((f) => f.node === i) && rodsAt(c.t, i).length <= 3))
    if (focus === undefined) return null
    steps.push(ruleStep(rng, c, focus), tapStep(c.t, c.sol, c.loads, c.found, c.names, { id: 'nullstaebe', title: 'Nullstäbe', question: ask, rounds: [1] }))
  } else if (level === 2) {
    if (rounds > 1 || many < 2) return null
    steps.push(tapStep(c.t, c.sol, c.loads, c.found, c.names, { id: 'nullstaebe', title: 'Nullstäbe', question: ask, rounds: [1] }), reasonStep(rng, c))
  } else if (level === 3) {
    if (rounds < 2) return null
    const rest = Array.from({ length: rounds - 1 }, (_, i) => i + 2)
    steps.push(
      tapStep(c.t, c.sol, c.loads, c.found, c.names, { id: 'runde-1', title: 'Erste Runde', question: 'Welche Nullstäbe siehst du sofort? Tippe sie alle an.', rounds: [1] }),
      tapStep(c.t, c.sol, c.loads, c.found, c.names, { id: 'runde-2', title: 'Nächste Runde', question: 'Denk dir die gestrichelten Stäbe weg. Welche Nullstäbe kommen jetzt noch dazu (auch nacheinander)?', rounds: rest, gone: c.found.filter((f) => f.round === 1).map((f) => f.rod) }),
      rng.chance(0.5) ? (trapStep(rng, c) ?? reasonStep(rng, c)) : reasonStep(rng, c),
    )
  } else if (level === 4) {
    if (many < 3) return null
    const all = Array.from({ length: rounds }, (_, i) => i + 1)
    const trap = trapStep(rng, c)
    if (!trap) return null
    steps.push(tapStep(c.t, c.sol, c.loads, c.found, c.names, { id: 'nullstaebe', title: 'Nullstäbe', question: `${ask} Denk auch an die nächsten Runden.`, rounds: all }), trap, reasonStep(rng, c))
  } else {
    // dieselbe Last wandert an einen anderen Knoten
    const spot = rng.pick(d.spots.filter((s) => s !== loads[0].node))
    if (spot === undefined || !freeDirections(d.truss, spot).includes('d')) return null
    second = caseOf(d, [{ node: spot, fx: rat(0), fy: loads[0].fy.n < 0n ? loads[0].fy : rat(-12) }])
    if (!second || second.found.length > second.t.rods.length * 0.62) return null
    const z1 = c.found.map((f) => f.rod).join()
    if (z1 === second.found.map((f) => f.rod).join() || Math.max(many, second.found.length) < 3) return null
    const all = (x: Case) => Array.from({ length: Math.max(...x.found.map((f) => f.round)) }, (_, i) => i + 1)
    steps.push(
      tapStep(c.t, c.sol, c.loads, c.found, c.names, { id: 'lastfall-1', title: 'Lastfall 1', question: `${ask} Denk an alle Runden.`, rounds: all(c) }),
      tapStep(c.t, second.sol, second.loads, second.found, second.names, { id: 'lastfall-2', title: 'Lastfall 2', question: `Die Last wandert zum Knoten ${nodeName(spot)}. Welche Stäbe sind jetzt Nullstäbe?`, rounds: all(second) }),
      compareStep(rng, c, second),
    )
  }
  if (steps.some((s) => s === null)) return null
  const end = second ?? c
  const zero = (x: Case) => `${x.found.length === 1 ? 'Nullstab' : 'Nullstäbe'} ${rodNames(x.found.map((f) => f.rod))}`
  const result: TrussFigure = trussFigure(end.t, end.loads, { loadNames: end.names, title: second ? 'Fachwerk mit den Nullstäben im zweiten Lastfall' : 'Fachwerk mit den Nullstäben', state: (r) => (isZeroForce(end.sol.rods[r]) ? 'null' : undefined) })
  return {
    ref,
    instruction: level === 5 ? 'Finde die Nullstäbe ohne Rechnung, für zwei Lastfälle.' : 'Finde die Nullstäbe ohne Rechnung.',
    note: 'Auch eine Lagerkraft ist eine äußere Kraft.',
    steps: steps as GuidedStep[],
    cards: [CARD_NULLSTAB],
    statics: trussFigure(c.t, c.loads, { loadNames: c.names }),
    staticsInSteps: true,
    resultStatics: result,
    resultText: second ? `${list([`Lastfall 1: ${zero(c)}`])}. Lastfall 2: ${zero(second)}.` : `${zero(c)}`,
    truss: c.t,
    loads: c.loads,
    solution: c.sol,
    unit: 'kN',
    answers: [],
    blocks: ['nullstab'],
    form: `tm-fachwerk|${level}|nullstab|${d.tag}|${loadKey(c.loads)}${second ? `>${loadKey(second.loads)}` : ''}`,
  }
}

export function buildNullstabTask(ref: TaskRef): TrussTask {
  for (let i = 0; i < 3000; i++) {
    const task = attempt(createRng(`tm-fachwerk-nullstab:${ref.level}:${ref.seed}:${i}`), ref)
    if (task) return task
  }
  throw new Error(`Keine Aufgabe für nullstab.${ref.level}-${ref.seed}`)
}
