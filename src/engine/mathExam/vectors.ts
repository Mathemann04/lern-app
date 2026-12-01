import type { ExamItem, ExamPart, ExamTask } from '../exam/types.ts'
import type { GuidedStep } from '../guided/types.ts'
import { type PVec, type Shape, areaStep, crossStep, linLatex, quadLatex } from '../linalg/crossTasks.ts'
import { constant, names, pickTriple, pvecLatex, sarrusOne, sarrusPlus, sarrusStep, spatProduct, tripleQuad, withParam } from '../linalg/spatTasks.ts'
import { CARD, PARAMS, type Wrong, choiceStep, math } from '../linalg/taskKit.ts'
import { type Vec, ratLatex, vecLatex } from '../linalg/vec.ts'
import { type Rng, createRng } from '../random/rng.ts'
import { type Rational, isZero, rat, ratAdd, ratDiv, ratEq, ratMul, ratNeg, ratSign, ratSub } from '../rational.ts'
import { hasChoices, stepItem } from './items.ts'

// Klausuraufgabe „Vektoren mit Parameter" (M13 Schritt 1c; in 15 der 16 Altklausuren, 9 bis 12 Punkte). Wie in der
// Klausur gelten die Vektoren für alle Teile: a und b fest, c mit dem Parameter in einem Eintrag.
// a) Für welche Werte des Parameters ist der Winkel zwischen a (bzw. b) und c spitz bzw. stumpf? Bedingung und Ungleichung.
// b) Für welchen Wert sind a, b, c komplanar? Spatprodukt mit Sarrus, dann der Wert.
// c) manchmal: Für welche Werte hat der Spat bzw. das Tetraeder das Volumen V? Betrag, zwei Lösungen (eine Frage: Die
//    Antworten zur Gleichung davor zeigten das Spatprodukt aus b).
// d) Fläche des Dreiecks bzw. Parallelogramms aus a und b: Kreuzprodukt, dann die Fläche.

export const VEC_EXAM_TASK = 9

type Body = 'spat' | 'tetra'
const FACTOR: Readonly<Record<Body, Rational>> = { spat: rat(1), tetra: rat(1, 6) }
const nice = (x: Rational, den = 3) => x.d <= BigInt(den) && Math.abs(Number(x.n) / Number(x.d)) <= 10
const num = (x: Rational) => Number(x.n) / Number(x.d)
const dot = (u: Vec, v: Vec) => u.reduce((s, x, i) => ratAdd(s, ratMul(x, v[i])), rat(0))

// Stellen t, an denen c(t) parallel zu x ist (c(t) × x = 0): dort ist der Winkel 0° bzw. 180°, weder spitz noch stumpf.
// null = keine Stelle, 'immer' = für jedes t (Prüfung von M13 Schritt 10: etwa jede 20. Aufgabe hatte so eine Stelle in der Lösung)
const cross = (u: Vec, v: Vec): Vec => [0, 1, 2].map((i) => ratSub(ratMul(u[(i + 1) % 3], v[(i + 2) % 3]), ratMul(u[(i + 2) % 3], v[(i + 1) % 3])))
function parallelAt(x: Vec, C: PVec): Rational | 'immer' | null {
  const b = cross(C.base, x)
  const s = cross(C.slope, x)
  const i = s.findIndex((v) => !isZero(v))
  if (i < 0) return b.every(isZero) ? 'immer' : null
  const tp = ratDiv(ratNeg(b[i]), s[i])
  return b.every((v, l) => ratEq(ratAdd(v, ratMul(tp, s[l])), rat(0))) ? tp : null
}

// a) spitz (want 0) oder stumpf (want 2): x · c(t) = k t + K, mit Ungleichung
function angleSteps(rng: Rng, xn: string, cn: string, x: Vec, C: PVec, j: number, t: string, want: 0 | 2): GuidedStep[] | null {
  const k = x[j]
  const K = dot(x, C.base)
  if (isZero(k) || isZero(K)) return null
  const t0 = ratDiv(ratNeg(K), k)
  if (!nice(t0)) return null
  // keine Stelle mit 0° bzw. 180° im Lösungsbereich (dort hätte das Skalarprodukt das gesuchte Vorzeichen)
  const par = parallelAt(x, C)
  if (par === 'immer') return null
  if (par !== null) {
    const sign = ratSign(ratAdd(K, ratMul(par, dot(x, C.slope))))
    if (sign === (want === 0 ? 1 : -1)) return null
  }
  const lin = (c0: Rational) => linLatex(c0, k, t)
  const op = want === 0 ? '>' : '<'
  const opp = want === 0 ? '<' : '>'
  const word = want === 0 ? 'spitz' : 'stumpf'
  const wrongs1: Wrong[] = [
    { content: math(`${lin(K)} ${opp} 0`), rule: 'vec-angle-sign' },
    { content: math(`${lin(K)} = 0`), rule: 'vec-angle-zero' },
  ]
  // Vorzeichenfehler bei einem Produkt mit negativem Faktor
  const slip = [0, 1, 2].find((i) => i !== j && !isZero(ratMul(x[i], C.base[i])) && (ratSign(x[i]) < 0 || ratSign(C.base[i]) < 0))
  if (slip !== undefined) wrongs1.push({ content: math(`${lin(ratSub(K, ratMul(rat(2), ratMul(x[slip], C.base[slip]))))} ${op} 0`), rule: 'vec-dot-sign' })
  const bedingung = choiceStep(rng, {
    id: 'bedingung',
    title: 'Bedingung',
    question: `Welche Bedingung muss $${t}$ erfüllen, damit der Winkel zwischen $${xn}$ und $${cn}$ ${word} ist?`,
    correct: math(`${lin(K)} ${op} 0`),
    wrongs: wrongs1,
    hint: `${want === 0 ? 'Spitz heißt: Skalarprodukt positiv.' : 'Stumpf heißt: Skalarprodukt negativ.'} Rechne das Skalarprodukt mit $${t}$ aus.`,
    explanation: {
      detailed: `${want === 0 ? 'Spitz' : 'Stumpf'} heißt $${xn} \\cdot ${cn} ${op} 0$. Hier ist $${xn} \\cdot ${cn} = ${lin(K)}$.`,
      short: `$${xn} \\cdot ${cn} = ${lin(K)} ${op} 0$.`,
    },
    cards: [CARD.senkrecht],
  })
  // k t op −K: durch k teilen, bei k < 0 umdrehen
  const rel = ratSign(k) > 0 ? op : opp
  const relOpp = ratSign(k) > 0 ? opp : op
  const wrongT = ratDiv(K, k)
  const loesung = choiceStep(rng, {
    id: 'loesung',
    title: 'Lösung',
    question: `Für welche Werte von $${t}$ ist der Winkel ${word}?`,
    correct: math(`${t} ${rel} ${ratLatex(t0)}`),
    wrongs: [
      { content: math(`${t} ${relOpp} ${ratLatex(t0)}`), rule: 'vec-ineq-flip' },
      { content: math(`${t} ${rel} ${ratLatex(wrongT)}`), rule: 'vec-param-solve' },
      { content: math(`${t} ${relOpp} ${ratLatex(wrongT)}`), rule: 'vec-param-solve' },
    ],
    hint: `Bring die Zahl auf die andere Seite und teile durch $${ratLatex(k)}$.`,
    explanation: {
      detailed: `$${lin(rat(0))} ${op} ${ratLatex(ratNeg(K))}$. ${ratSign(k) < 0 ? `Beim Teilen durch die negative Zahl $${ratLatex(k)}$ dreht sich das Zeichen um` : `Teilen durch $${ratLatex(k)}$`}: $${t} ${rel} ${ratLatex(t0)}$.`,
      short: `$${t} ${rel} ${ratLatex(t0)}$.`,
    },
    cards: [CARD.senkrecht],
  })
  return [bedingung, loesung]
}

// b) komplanar: Spatprodukt k t + K = 0
function coplanarStep(rng: Rng, names3: readonly [string, string, string], A: PVec, B: PVec, C: PVec, t: string, s: { q1: Rational; q0: Rational }): GuidedStep | null {
  const t0 = ratDiv(ratNeg(s.q0), s.q1)
  if (!nice(t0, 2)) return null
  const line = (x: Rational) => math(`${t} = ${ratLatex(x)}`)
  const wrongs: Wrong[] = [
    { content: line(ratNeg(t0)), rule: 'vec-param-solve' },
    { content: line(ratDiv(ratNeg(s.q1), s.q0)), rule: 'vec-param-solve' },
  ]
  for (const [f, rule] of [
    [sarrusPlus, 'vec-sarrus-plus'],
    [sarrusOne, 'vec-sarrus-one-diagonal'],
  ] as const) {
    const q = tripleQuad(f, A, B, C)
    if (isZero(q.q2) && !isZero(q.q1)) wrongs.push({ content: line(ratDiv(ratNeg(q.q0), q.q1)), rule })
  }
  const [an, bn, cn] = names3
  const eq = `${quadLatex({ q2: rat(0), q1: s.q1, q0: s.q0 }, t)} = 0`
  return choiceStep(rng, {
    id: 'parameter',
    title: 'Komplanar',
    question: `Für welchen Wert von $${t}$ sind $${an}$, $${bn}$, $${cn}$ komplanar?`,
    correct: line(t0),
    wrongs,
    hint: 'Komplanar heißt: Das Spatprodukt ist $0$.',
    explanation: { detailed: `Komplanar heißt: Das Spatprodukt ist $0$, also $${eq}$ und $${t} = ${ratLatex(t0)}$.`, short: `$${eq} \\Rightarrow ${t} = ${ratLatex(t0)}$.` },
    cards: [CARD.spat, CARD.parameter],
  })
}

// c) Volumen V: |k t + K| = V / Faktor, zwei Lösungen
function volumeSteps(rng: Rng, body: Body, t: string, s: { q1: Rational; q0: Rational }, V: Rational): GuidedStep[] | null {
  const target = ratDiv(V, FACTOR[body])
  const t1 = ratDiv(ratSub(target, s.q0), s.q1)
  const t2 = ratDiv(ratSub(ratNeg(target), s.q0), s.q1)
  if (!nice(t1, 2) || !nice(t2, 2)) return null
  const [lo, hi] = num(t1) < num(t2) ? [t1, t2] : [t2, t1]
  const lin = quadLatex({ q2: rat(0), q1: s.q1, q0: s.q0 }, t)
  const abs = `\\lvert ${lin} \\rvert`
  const eqLine = (lhs: string, rhs: Rational) => math(`${lhs} = ${ratLatex(rhs)}`)
  const wrongFactor = body === 'spat' ? rat(1, 6) : rat(1, 3)
  const eqWrongs: Wrong[] = [
    { content: eqLine(lin, target), rule: 'vec-spat-abs' },
    { content: eqLine(abs, ratDiv(V, wrongFactor)), rule: 'vec-volume-factor' },
    ...(body === 'spat' ? [] : [{ content: eqLine(abs, V), rule: 'vec-volume-no-factor' }]),
  ]
  const gleichung = choiceStep(rng, {
    id: 'gleichung',
    title: 'Gleichung',
    question: `Welche Gleichung muss $${t}$ erfüllen?`,
    correct: eqLine(abs, target),
    wrongs: [eqWrongs[0], ...rng.shuffle(eqWrongs.slice(1))],
    hint: `Volumen ${body === 'spat' ? 'des Spats: $V = \\lvert (\\vec a \\times \\vec b) \\cdot \\vec c \\rvert$' : 'des Tetraeders: $V = \\frac{1}{6}\\lvert (\\vec a \\times \\vec b) \\cdot \\vec c \\rvert$'}. Der Betrag bleibt stehen.`,
    explanation: { detailed: `$V = ${body === 'spat' ? '' : '\\frac{1}{6}'}\\lvert \\ldots \\rvert = ${ratLatex(V)}$, also $${abs} = ${ratLatex(target)}$.`, short: `$${abs} = ${ratLatex(target)}$.` },
    cards: [CARD.volumen, CARD.parameter],
  })
  const sol = (x: Rational, y: Rational) => math(`${t}_1 = ${ratLatex(x)},\\; ${t}_2 = ${ratLatex(y)}`)
  const ordered = (x: Rational, y: Rational) => (num(x) < num(y) ? sol(x, y) : sol(y, x))
  const wt = ratDiv(V, wrongFactor)
  const loesungen = choiceStep(rng, {
    id: 'loesungen',
    title: 'Lösungen',
    question: `Für welche Werte von $${t}$ ist $V = ${ratLatex(V)}$?`,
    correct: sol(lo, hi),
    wrongs: [
      { content: math(`${t} = ${ratLatex(t1)}`), rule: 'vec-spat-abs' },
      { content: sol(ratNeg(hi), ratNeg(lo)), rule: 'vec-param-solve' },
      { content: ordered(ratDiv(ratSub(wt, s.q0), s.q1), ratDiv(ratSub(ratNeg(wt), s.q0), s.q1)), rule: 'vec-volume-factor' },
    ],
    hint: `Ein Betrag ist $${ratLatex(target)}$, wenn das Innere $${ratLatex(target)}$ oder $${ratLatex(ratNeg(target))}$ ist.`,
    explanation: {
      detailed: `$${lin} = ${ratLatex(target)}$ ergibt $${t} = ${ratLatex(t1)}$, $${lin} = ${ratLatex(ratNeg(target))}$ ergibt $${t} = ${ratLatex(t2)}$.`,
      short: `$${t}_1 = ${ratLatex(lo)},\\; ${t}_2 = ${ratLatex(hi)}$.`,
    },
    cards: [CARD.volumen, CARD.parameter],
  })
  return [gleichung, loesungen]
}

const sum = (items: readonly ExamItem[]) => items.reduce((s, it) => s + it.points, 0)

function tryBuild(rng: Rng): ExamTask | null {
  const { an, bn, cn, key } = names(rng)
  const t = rng.pick(PARAMS)
  const [a, b, c0] = pickTriple(rng, 4, 1)
  const j = rng.int(0, 2)
  const A = constant(a)
  const B = constant(b)
  const C = withParam(c0, j)
  // a) Winkel zwischen a oder b und c
  const withA = rng.chance(0.5)
  const want = rng.pick([0, 2] as const)
  const angle = angleSteps(rng, withA ? an : bn, cn, withA ? a : b, C, j, t, want)
  if (!angle) return null
  // b) komplanar
  const s = tripleQuad(spatProduct, A, B, C)
  if (!isZero(s.q2) || isZero(s.q1) || isZero(s.q0)) return null
  const sarrus = sarrusStep(rng, an, bn, cn, A, B, C, t)
  const coplanar = coplanarStep(rng, [an, bn, cn], A, B, C, t, s)
  if (!coplanar) return null
  // c) manchmal das Volumen mit zwei Lösungen
  const body: Body = rng.pick(['spat', 'tetra'])
  // ein Volumen mit glatten Lösungen suchen
  let V = rat(1)
  let volume: GuidedStep[] | null = null
  if (rng.chance(0.55))
    for (const v of rng.shuffle([1, 2, 3, 4, 5, 6, 8, 9, 10, 12])) {
      volume = volumeSteps(rng, body, t, s, rat(v))
      if (volume) {
        V = rat(v)
        break
      }
    }
  // d) Fläche aus a und b
  const shape: Shape = rng.pick(['tri', 'tri', 'par'])
  const cross = crossStep(rng, an, bn, a, b)
  const area = areaStep(rng, shape, an, bn, a, b)
  const all = [...angle, sarrus, coplanar, ...(volume ?? []), cross, area]
  if (all.some((st) => st.choices.length < 3)) return null
  const itemsA = [
    stepItem(angle[0], { id: 'a-bedingung', title: 'Bedingung', points: 1, paperFirst: true, typed: false }),
    stepItem(angle[1], { id: 'a-loesung', title: 'Lösung', points: 1.5, paperFirst: true, final: true }),
  ]
  const itemsB = [
    stepItem(sarrus, { id: 'b-spat', title: 'Spatprodukt', points: 2, paperFirst: true, question: `Berechne das Spatprodukt $(${an} \\times ${bn}) \\cdot ${cn}$ mit der Regel von Sarrus. Was ergibt sich?` }),
    stepItem(coplanar, { id: 'b-parameter', title: 'Komplanar', points: 1, paperFirst: true, final: true }),
  ]
  const itemsC = volume
    ? [
        // ohne die Frage nach der Gleichung: Ihre Antworten zeigten das Spatprodukt aus b)
        stepItem(volume[1], { id: 'c-loesungen', title: 'Lösungen', points: 2.5, paperFirst: true, final: true }),
      ]
    : []
  const itemsD = [
    stepItem(cross, { id: `${volume ? 'd' : 'c'}-kreuz`, title: 'Kreuzprodukt', points: 2, paperFirst: true }),
    stepItem(area, { id: `${volume ? 'd' : 'c'}-flaeche`, title: 'Fläche', points: 1.5, paperFirst: true, final: true }),
  ]
  const word = want === 0 ? 'spitzen' : 'stumpfen'
  const bodyText = body === 'spat' ? `der Spat, den $${an}$, $${bn}$, $${cn}$ aufspannen,` : `das Tetraeder, das $${an}$, $${bn}$, $${cn}$ aufspannen,`
  const parts: ExamPart[] = [
    { id: 'a', prompt: `Für welche Werte von $${t}$ schließen $${withA ? an : bn}$ und $${cn}$ einen ${word} Winkel ein?`, points: sum(itemsA), items: itemsA },
    { id: 'b', prompt: `Für welchen Wert von $${t}$ liegen $${an}$, $${bn}$, $${cn}$ in einer Ebene (komplanar)?`, points: sum(itemsB), items: itemsB },
    ...(volume ? [{ id: 'c', prompt: `Für welche Werte von $${t}$ hat ${bodyText} das Volumen $V = ${ratLatex(V)}$?`, points: sum(itemsC), items: itemsC }] : []),
    {
      id: volume ? 'd' : 'c',
      prompt: `Berechne den Flächeninhalt ${shape === 'tri' ? 'des Dreiecks' : 'des Parallelogramms'}, das von $${an}$ und $${bn}$ aufgespannt wird.`,
      points: sum(itemsD),
      items: itemsD,
    },
  ]
  const total = sum(parts.flatMap((p) => p.items))
  if (total < 9 || total > 12) return null
  // gleiche Werte in a) und b) ergäben dieselbe Zahl in zwei Teilen
  if (ratEq(ratDiv(ratNeg(s.q0), s.q1), ratDiv(ratNeg(dot(withA ? a : b, C.base)), (withA ? a : b)[j]))) return null
  return {
    title: 'Vektoren mit Parameter',
    intro: `Gegeben sind die Vektoren $${an}$, $${bn}$ und $${cn}$ mit dem Parameter $${t} \\in \\mathbb{R}$:`,
    givenLatex: `${an} = ${vecLatex(a)},\\; ${bn} = ${vecLatex(b)},\\; ${cn} = ${pvecLatex(C, t)}`,
    note: 'Ohne Taschenrechner.',
    parts,
    form: `vec9|${key}|${t}|${j}|${withA ? 'a' : 'b'}${want}|${volume ? body : '-'}|${shape}|${a.map((x) => ratSign(x)).join('')}${b.map((x) => ratSign(x)).join('')}`,
  }
}

export function buildVectorExam(seed: number): ExamTask {
  for (let attempt = 0; attempt < 300; attempt++) {
    const task = tryBuild(createRng(`mathe-klausur-${VEC_EXAM_TASK}:${seed}:${attempt}`))
    if (task && hasChoices(task)) return task
  }
  throw new Error(`Klausuraufgabe Vektoren: keine Aufgabe zu ${seed}`)
}
