import { type Rational, ZERO, isZero, rat, ratAbs, ratAdd, ratCmp, ratEq, ratMul, ratNeg, ratSign, ratSub, ratToNumber } from '../rational.ts'
import { type BeamFigure, beamFigure } from './figure.ts'
import { eqTex, momentEquation, solveEq } from './lagerTasks.ts'
import { type Beam, type Load, type Reactions, type Supports, actionOf, kN, kNm, lineResultant, meter, numTex, numText, solve, unknownNames } from './model.ts'

// Spielwiese „Last verschieben“ (M11 Schritt 1b-3, docs/PLAN-M11.md „Bilder zum Anfassen“): Eine Last oder ein Lager lässt
// sich in Schritten von 0,1 m über den Balken schieben, die Lagerkräfte ändern sich sofort mit. Die Engine rechnet jede
// Stellung im Voraus (wie die Bilder mit Schieberegler bei den Vektoren): den Balken, die Lagerkräfte genau, das Bild des
// Tragwerks (das bewegliche Teil hervorgehoben), das Bild der wirklichen Kräfte (Lagerkräfte maßstäblich in ihrer
// wirklichen Richtung, beschriftet nur mit dem Betrag: Ein Name am Pfeil hieße „so angenommen“, docs/MECHANIK.md
// „Vorzeichen“), die Werte zum Ablesen mit Namen und Vorzeichen (angenommen wie in den Aufgaben: nach rechts, nach oben,
// gegen den Uhrzeigersinn) und die Gleichungen in derselben Schreibweise wie die Aufgaben. Dazu kleine Aufträge („Schieb F
// so, dass …“), die die Oberfläche abhakt, sobald eine passende Stellung gezeigt ist, mit einer Erklärung danach.

export const PLAYGROUND_IDS = ['kraft', 'schraeg', 'moment', 'strecke', 'einspannung', 'lager'] as const
export type PlaygroundId = (typeof PLAYGROUND_IDS)[number]

// Ein Wert zum Ablesen: Zeile als LaTeX („F_B = 2{,}3\,\mathrm{kN}“, gerundet mit ≈) und die Richtung in Worten
export type PlaygroundValue = {
  readonly name: string
  readonly value: Rational
  readonly tex: string
  readonly exact: boolean
  readonly note: string
}

// Eine Gleichung, so wie die App rechnet: Überschrift (Text mit Formeln) und Formel mit Ergebnis
export type PlaygroundEquation = { readonly title: string; readonly tex: string }

export type PlaygroundFrame = {
  // Stelle des beweglichen Teils (bei der Streckenlast ihre Mitte), genau und als Zahl; als LaTeX und Text für den Regler
  readonly at: Rational
  readonly x: number
  readonly atTex: string
  readonly atText: string
  readonly beam: Beam
  readonly reactions: Reactions
  // Tragwerk mit Lagern und Maßkette, das bewegliche Teil hervorgehoben
  readonly plan: BeamFigure
  // wirkliche Kräfte: Lagerkräfte maßstäblich in ihrer wirklichen Richtung, mit ihrem Betrag beschriftet (nicht mit dem
  // Namen), Streckenlast mit Ersatzkraft
  readonly body: BeamFigure
  readonly values: readonly PlaygroundValue[]
  readonly equations: readonly PlaygroundEquation[]
}

// Auftrag: reach ist geschafft, wenn eine der Stellungen at gezeigt ist (die Oberfläche hakt erst ab, wenn die Stellung
// einen Moment stehen bleibt, sonst hakte schnelles Ziehen über den ganzen Balken alles ab), visit, sobald alle einmal
// gezeigt waren
export type PlaygroundGoal = {
  readonly id: string
  readonly task: string
  readonly why: string
  readonly kind: 'reach' | 'visit'
  readonly at: readonly number[]
}

export type Playground = {
  readonly id: PlaygroundId
  readonly title: string
  readonly intro: string
  // vor der Stelle am Regler („Kraft $F$ bei“) und für Vorlesehilfen („Stelle der Kraft F“)
  readonly mover: string
  readonly moverText: string
  readonly frames: readonly PlaygroundFrame[]
  readonly start: number
  // besondere Stellungen (Balkenende, Lager, feste Last): Beim Ziehen rastet das Teil dort ein (snapPosition)
  readonly marks: readonly number[]
  readonly goals: readonly PlaygroundGoal[]
}

const T = String.raw
const n = ratToNumber

// Stellen von from bis to in Schritten von 0,1 m (genau)
function positions(from: number, to: number): Rational[] {
  const list: Rational[] = []
  for (let k = Math.round(from * 10); k <= Math.round(to * 10); k++) list.push(rat(k, 10))
  return list
}

// Zahl genau, wenn sie höchstens zwei Nachkommastellen hat, sonst auf zwei gerundet (beim Verschieben des Lagers kommen
// Brüche wie 12/4,3 vor)
function shown(v: Rational): { readonly tex: string; readonly exact: boolean } {
  if (ratMul(v, rat(100)).d === 1n) return { tex: numTex(v), exact: true }
  return { tex: numTex(rat(Math.round(n(v) * 100), 100)), exact: false }
}

type Dir = 'x' | 'y' | 'm'

// „F_B = 2{,}3\,\mathrm{kN}“, „F_B \approx 2{,}79\,\mathrm{kN}“, „F_{Ax} = 0“
function valueTex(name: string, v: Rational, dir: Dir): { readonly tex: string; readonly exact: boolean } {
  if (isZero(v)) return { tex: `${name} = 0`, exact: true }
  const s = shown(v)
  const unit = dir === 'm' ? T`\,\mathrm{kN{\cdot}m}` : T`\,\mathrm{kN}`
  return { tex: `${name} ${s.exact ? '=' : T`\approx`} ${s.tex}${unit}`, exact: s.exact }
}

// Richtung in Worten; angenommen ist wie in den Aufgaben die positive Richtung (docs/MECHANIK.md „Vorzeichen“), ein
// negativer Wert heißt: Die Kraft wirkt andersherum
function noteOf(dir: Dir, v: Rational): string {
  const sign = ratSign(v)
  if (sign === 0) return ''
  const other = ': andersherum als angenommen'
  if (dir === 'm') return sign > 0 ? 'gegen den Uhrzeigersinn' : `im Uhrzeigersinn${other}`
  if (dir === 'x') return sign > 0 ? 'nach rechts' : `nach links${other}`
  return sign > 0 ? 'nach oben' : `nach unten${other}`
}

// Betrag als Beschriftung eines Pfeils im Bild der wirklichen Kräfte: „0{,}7\,\mathrm{kN}“ (ohne Namen und Vorzeichen,
// denn der Pfeil zeigt schon die wirkliche Richtung; ein Name hieße dort „angenommene Richtung“)
function sizeTex(v: Rational, dir: Dir): string {
  const s = shown(ratAbs(v))
  return `${s.tex}${dir === 'm' ? T`\,\mathrm{kN{\cdot}m}` : T`\,\mathrm{kN}`}`
}

// Lagerkräfte in der Reihenfolge des Freikörperbilds (figure.ts): F_Ax, F_Ay, dann F_B bzw. M_A
function reactionList(s: Supports, re: Reactions): { readonly name: string; readonly value: Rational; readonly dir: Dir }[] {
  if (s.kind === 'festlos' && re.kind === 'festlos') {
    const names = unknownNames(s)
    return [
      { name: names.x, value: re.festX, dir: 'x' },
      { name: names.y, value: re.festY, dir: 'y' },
      { name: `F_${s.los.name}`, value: re.los, dir: 'y' },
    ]
  }
  if (s.kind === 'einspannung' && re.kind === 'einspannung') {
    const names = unknownNames(s)
    return [
      { name: names.x, value: re.x, dir: 'x' },
      { name: names.y, value: re.y, dir: 'y' },
      { name: `M_${s.name}`, value: re.m, dir: 'm' },
    ]
  }
  throw new Error('Lager und Lagerkräfte passen nicht zusammen')
}

function valuesOf(s: Supports, re: Reactions): PlaygroundValue[] {
  return reactionList(s, re).map(({ name, value, dir }) => {
    const v = valueTex(name, value, dir)
    return { name, value, tex: v.tex, exact: v.exact, note: noteOf(dir, value) }
  })
}

// Glied einer bekannten Zahl in einer Summe: „ + 2{,}3“, „ + (-1)“, gerundet wie beim Ablesen
function knownTerm(v: Rational): string {
  const s = shown(v)
  return ratSign(v) < 0 ? ` + (${s.tex})` : ` + ${s.tex}`
}

// Glieder der Lasten in einer Summe der Kräfte: „ - 4“, „ + 3“
function loadTerms(values: readonly Rational[]): string {
  return values
    .filter((v) => !isZero(v))
    .map((v) => (ratSign(v) < 0 ? ` - ${numTex(ratAbs(v))}` : ` + ${numTex(v)}`))
    .join('')
}

// Die Gleichungen wie in den Aufgaben (ohne Einheiten: Längen in m, Kräfte in kN): Ersatzkraft der Streckenlast, Momente
// um das Festlager bzw. die Einspannung, Summe der senkrechten Kräfte mit dem schon bekannten Wert, Summe der waagrechten
function equationsOf(beam: Beam, re: Reactions): PlaygroundEquation[] {
  const s = beam.supports
  const list: PlaygroundEquation[] = []
  for (const l of beam.loads) {
    if (l.kind !== 'line') continue
    const res = lineResultant(l)
    const len = ratSub(l.x2, l.x1)
    const formula = l.shape === 'rect' ? T`F_q = q_0\,l = ${numTex(l.q0)}\cdot ${numTex(len)}\,\mathrm{kN}` : T`F_q = \tfrac{1}{2}\,q_0\,l = \tfrac{1}{2}\cdot ${numTex(l.q0)}\cdot ${numTex(len)}\,\mathrm{kN}`
    list.push({ title: 'Ersatzkraft der Streckenlast', tex: T`${formula} = ${kN(res.force)}\ \text{bei}\ x = ${meter(res.x)}` })
  }
  const list3 = reactionList(s, re)
  const eq = momentEquation(beam, s.kind === 'einspannung' ? 'einspannung' : 'los')
  const main = solveEq(eq.terms)
  if (!main) throw new Error('Momentengleichung ohne Unbekannte')
  const mainDir: Dir = s.kind === 'einspannung' ? 'm' : 'y'
  list.push({ title: T`$\sum M^{(${eq.about.name})} = 0$`, tex: T`${eqTex(eq.terms)} \;\Rightarrow\; ${valueTex(eq.unknown.name, main, mainDir).tex}` })
  const fy = list3[1]
  const known = s.kind === 'festlos' ? knownTerm(list3[2].value) : ''
  const fyLoads = loadTerms(beam.loads.map((l) => actionOf(l).fy))
  list.push({ title: T`$\sum F_y = 0$`, tex: T`${fy.name}${known}${fyLoads} = 0 \;\Rightarrow\; ${valueTex(fy.name, fy.value, 'y').tex}` })
  const fxValues = beam.loads.map((l) => actionOf(l).fx)
  if (fxValues.some((v) => !isZero(v))) {
    const fx = list3[0]
    list.push({ title: T`$\sum F_x = 0$`, tex: T`${fx.name}${loadTerms(fxValues)} = 0 \;\Rightarrow\; ${valueTex(fx.name, fx.value, 'x').tex}` })
  }
  return list
}

// Betrag einer Last als Kraft (Streckenlast mit Ersatzkraft); Momente zählen nicht
function loadForce(l: Load): number {
  if (l.kind === 'moment') return 0
  if (l.kind === 'line') return n(lineResultant(l).force)
  return l.slope ? n(l.slope.magnitude) : Math.hypot(n(l.fx), n(l.fy))
}

type Spec = {
  readonly id: PlaygroundId
  readonly title: string
  readonly intro: string
  readonly mover: string
  readonly moverText: string
  readonly at: readonly Rational[]
  readonly start: Rational
  readonly beamAt: (at: Rational) => Beam
  readonly move: { readonly kind: 'load' | 'support'; readonly index: number }
  readonly goals: (frames: readonly PlaygroundFrame[]) => PlaygroundGoal[]
}

// Nummern der Stellungen, an denen etwas gilt
const where = (frames: readonly PlaygroundFrame[], test: (f: PlaygroundFrame) => boolean) => frames.flatMap((f, i) => (test(f) ? [i] : []))

function build(spec: Spec): Playground {
  const raw = spec.at.map((at) => {
    const beam = spec.beamAt(at)
    return { at, beam, reactions: solve(beam) }
  })
  // ein Maßstab für alle Stellungen: Die größte Kraft (Last, Ersatzkraft oder Lagerkraft) bekommt den längsten Pfeil
  let maxForce = 0
  let maxMoment = 0
  for (const { beam, reactions } of raw) {
    for (const l of beam.loads) maxForce = Math.max(maxForce, loadForce(l))
    for (const v of reactionList(beam.supports, reactions)) {
      if (v.dir === 'm') maxMoment = Math.max(maxMoment, Math.abs(n(v.value)))
      else maxForce = Math.max(maxForce, Math.abs(n(v.value)))
    }
  }
  const forceScale = 1 / maxForce
  const momentScale = maxMoment > 0 ? 1 / maxMoment : undefined
  const frames: PlaygroundFrame[] = raw.map(({ at, beam, reactions }) => {
    const body = beamFigure(beam, reactions)
    const list = reactionList(beam.supports, reactions)
    const resultants = beam.loads.flatMap((l) => (l.kind === 'line' ? [{ x: n(lineResultant(l).x), force: n(lineResultant(l).force), label: 'F_q' }] : []))
    return {
      at,
      x: n(at),
      atTex: `x = ${meter(at)}`,
      atText: `${numText(at)} m`,
      beam,
      reactions,
      plan: { ...beamFigure(beam), move: spec.move },
      body: {
        ...body,
        reactions: (body.reactions ?? []).map((re, i) => ({ ...re, label: sizeTex(list[i].value, list[i].dir), value: n(list[i].value) })),
        dims: [],
        forceScale,
        momentScale,
        resultants,
      },
      values: valuesOf(beam.supports, reactions),
      equations: equationsOf(beam, reactions),
    }
  })
  const start = spec.at.findIndex((a) => ratEq(a, spec.start))
  if (start < 0) throw new Error(`Startstelle fehlt: ${spec.id}`)
  // besondere Stellen: Balkenenden, Lager und Lasten, die sich nicht bewegen
  const base = raw[0].beam
  const s = base.supports
  const supportXs = s.kind === 'festlos' ? [s.fest.x, s.los.x] : [s.x, s.free.x]
  const special = [ZERO, base.length, ...supportXs.filter((_, i) => spec.move.kind !== 'support' || spec.move.index !== i)]
  base.loads.forEach((l, i) => {
    if (spec.move.kind === 'load' && spec.move.index === i) return
    if (l.kind === 'line') special.push(lineResultant(l).x)
    else special.push(l.x)
  })
  const marks = where(frames, (f) => special.some((x) => ratEq(x, f.at)))
  return { id: spec.id, title: spec.title, intro: spec.intro, mover: spec.mover, moverText: spec.moverText, frames, start, marks, goals: spec.goals(frames) }
}

// ---------------------------------------------------------------- Die sechs Spielwiesen

const L5 = rat(5)
const F = rat(4)
const festlos = (b: Rational): Supports => ({ kind: 'festlos', fest: { name: 'A', x: ZERO }, los: { name: 'B', x: b } })
const verticalForce = (x: Rational, size: Rational): Load => ({ kind: 'force', name: 'F', x, fx: ZERO, fy: ratNeg(size) })

// Werte einer Stellung (festlos)
const fest = (f: PlaygroundFrame) => {
  if (f.reactions.kind !== 'festlos') throw new Error('kein Fest- und Loslager')
  return f.reactions
}
const clamped = (f: PlaygroundFrame) => {
  if (f.reactions.kind !== 'einspannung') throw new Error('keine Einspannung')
  return f.reactions
}
const at1 = (frames: readonly PlaygroundFrame[], at: readonly number[]) => frames[at[0]]

function kraftSpec(): Spec {
  const b = rat(4)
  return {
    id: 'kraft',
    title: 'Einzelkraft',
    intro: T`Balken auf dem Festlager $A$ und dem Loslager $B$, rechts mit Kragarm. Die Kraft $F = ${kN(F)}$ lässt sich über den ganzen Balken schieben.`,
    mover: 'Kraft $F$ bei',
    moverText: 'Stelle der Kraft F',
    at: positions(0, 5),
    start: rat(1),
    beamAt: (x) => ({ length: L5, supports: festlos(b), loads: [verticalForce(x, F)] }),
    move: { kind: 'load', index: 0 },
    goals: (frames) => {
      const equal = where(frames, (f) => ratEq(fest(f).festY, fest(f).los))
      const aZero = where(frames, (f) => isZero(fest(f).festY))
      const aDown = where(frames, (f) => ratSign(fest(f).festY) < 0)
      return [
        {
          id: 'gleich',
          task: 'Schieb $F$ so, dass beide Lager gleich viel tragen.',
          why: T`In der Mitte zwischen $A$ und $B$ hat $F$ um beide Lager gleich lange Hebelarme. Jedes Lager trägt die Hälfte: $F_{Ay} = F_B = ${kN(fest(at1(frames, equal)).los)}$.`,
          kind: 'reach',
          at: equal,
        },
        {
          id: 'a-null',
          task: 'Schieb $F$ so, dass das Lager $A$ nichts trägt.',
          why: T`Genau über $B$ hat $F$ um $B$ keinen Hebelarm. In $\sum M^{(B)} = 0$ bleibt nur $F_{Ay}$ übrig, also ist $F_{Ay} = 0$, und $B$ trägt die ganze Last: $F_B = ${kN(fest(at1(frames, aZero)).los)}$.`,
          kind: 'reach',
          at: aZero,
        },
        {
          id: 'a-unten',
          task: 'Schieb $F$ so, dass $F_{Ay}$ nach unten zeigt.',
          why: T`Auf dem Kragarm hinter $B$ wirkt der Balken wie eine Wippe mit $B$ als Drehpunkt: $F$ hebt ihn bei $A$ an. Das Festlager hält ihn unten fest, darum ist $F_{Ay}$ negativ, und $B$ trägt sogar mehr als $F$.`,
          kind: 'reach',
          at: aDown,
        },
      ]
    },
  }
}

function schraegSpec(): Spec {
  const b = rat(4)
  const slope = { h: 3, v: 4, magnitude: rat(5) }
  return {
    id: 'schraeg',
    title: 'Schräge Kraft',
    intro: T`Balken auf dem Festlager $A$ und dem Loslager $B$ mit Kragarm. Die Kraft $F = ${kN(slope.magnitude)}$ greift schräg an (Steigungsdreieck $${slope.h} : ${slope.v}$): waagrecht mit $${kN(rat(slope.h))}$, senkrecht mit $${kN(rat(slope.v))}$.`,
    mover: 'Kraft $F$ bei',
    moverText: 'Stelle der Kraft F',
    at: positions(0, 5),
    start: rat(1),
    beamAt: (x) => ({ length: L5, supports: festlos(b), loads: [{ kind: 'force', name: 'F', x, fx: rat(slope.h), fy: rat(-slope.v), slope }] }),
    move: { kind: 'load', index: 0 },
    goals: (frames) => {
      const ends = [0, frames.length - 1]
      const aZero = where(frames, (f) => isZero(fest(f).festY))
      const first = fest(frames[0])
      return [
        {
          id: 'quer',
          task: 'Schieb $F$ einmal von ganz links bis ganz rechts und beobachte $F_{Ax}$.',
          why: T`$F_{Ax} = ${kN(first.festX)}$ bleibt immer gleich: Den waagrechten Anteil von $F$ kann nur das Festlager aufnehmen, das Loslager trägt nur senkrecht. Der senkrechte Anteil verteilt sich auf $A$ und $B$ wie bei einer senkrechten Kraft.`,
          kind: 'visit',
          at: ends,
        },
        {
          id: 'a-null',
          task: 'Schieb $F$ so, dass $F_{Ay} = 0$ wird.',
          why: T`Über $B$ trägt $B$ den ganzen senkrechten Anteil, $F_B = ${kN(fest(at1(frames, aZero)).los)}$. Den waagrechten Anteil trägt trotzdem $A$: $F_{Ax} = ${kN(fest(at1(frames, aZero)).festX)}$.`,
          kind: 'reach',
          at: aZero,
        },
      ]
    },
  }
}

function momentSpec(): Spec {
  const b = rat(4)
  const m0 = rat(4)
  return {
    id: 'moment',
    title: 'Einzelmoment',
    intro: T`Balken auf dem Festlager $A$ und dem Loslager $B$ mit Kragarm. Statt einer Kraft greift das Einzelmoment $M_0 = ${kNm(m0)}$ an, es dreht im Uhrzeigersinn.`,
    mover: 'Moment $M_0$ bei',
    moverText: 'Stelle des Einzelmoments',
    at: positions(0, 5),
    start: rat(1),
    // im Uhrzeigersinn: negativ
    beamAt: (x) => ({ length: L5, supports: festlos(b), loads: [{ kind: 'moment', name: 'M_0', x, m: ratNeg(m0) }] }),
    move: { kind: 'load', index: 0 },
    goals: (frames) => {
      const ends = [0, frames.length - 1]
      const overB = where(frames, (f) => ratEq(f.at, b))
      const re = fest(frames[0])
      return [
        {
          id: 'quer',
          task: 'Schieb $M_0$ einmal vom Lager $A$ bis ans Ende des Kragarms.',
          why: T`Die Lagerkräfte ändern sich nicht! Ein Einzelmoment hat keinen Hebelarm: In $\sum M^{(A)} = 0$ steht es überall mit seinem vollen Wert. $F_{Ay}$ und $F_B$ bilden ein Kräftepaar, das $M_0$ ausgleicht: $F_B = \frac{${kNm(m0)}}{${meter(b)}} = ${kN(re.los)}$, $F_{Ay} = ${kN(re.festY)}$.`,
          kind: 'visit',
          at: ends,
        },
        {
          id: 'ueber-b',
          task: 'Schieb $M_0$ genau über $B$. Trägt $B$ jetzt alles?',
          why: T`Nein, auch über $B$ bleibt $F_{Ay} = ${kN(fest(at1(frames, overB)).festY)}$. Eine Kraft über $B$ hätte um $B$ keinen Hebelarm, ein Moment dreht dagegen überall gleich stark.`,
          kind: 'reach',
          at: overB,
        },
      ]
    },
  }
}

function streckeSpec(): Spec {
  const b = rat(4)
  const q0 = rat(2)
  const half = rat(1)
  return {
    id: 'strecke',
    title: 'Streckenlast',
    intro: T`Balken auf dem Festlager $A$ und dem Loslager $B$ mit Kragarm. Die Streckenlast $q_0 = ${numTex(q0)}\,\mathrm{kN/m}$ ist $${meter(ratMul(half, rat(2)))}$ lang. Im Freikörperbild steht gestrichelt ihre Ersatzkraft $F_q$.`,
    mover: 'Mitte der Streckenlast bei',
    moverText: 'Stelle der Mitte der Streckenlast',
    // Mitte von 1 m bis 4 m: die Last bleibt auf dem Balken
    at: positions(1, 4),
    start: rat(3, 2),
    beamAt: (x) => ({ length: L5, supports: festlos(b), loads: [{ kind: 'line', name: 'q_0', x1: ratSub(x, half), x2: ratAdd(x, half), q0, shape: 'rect' }] }),
    move: { kind: 'load', index: 0 },
    goals: (frames) => {
      const equal = where(frames, (f) => ratEq(fest(f).festY, fest(f).los))
      const aZero = where(frames, (f) => isZero(fest(f).festY))
      const line = frames[0].beam.loads[0]
      const fq = line.kind === 'line' ? lineResultant(line).force : ZERO
      return [
        {
          id: 'gleich',
          task: 'Schieb die Streckenlast so, dass beide Lager gleich viel tragen.',
          why: T`Für die Lagerkräfte zählt nur die Ersatzkraft $F_q = q_0\,l = ${kN(fq)}$ in der Mitte der Streckenlast. Steht die Mitte genau zwischen $A$ und $B$, trägt jedes Lager die Hälfte: $F_{Ay} = F_B = ${kN(fest(at1(frames, equal)).los)}$.`,
          kind: 'reach',
          at: equal,
        },
        {
          id: 'a-null',
          task: 'Schieb die Streckenlast so, dass das Lager $A$ nichts trägt.',
          why: T`Die Mitte steht über $B$. Obwohl die halbe Streckenlast auf dem Kragarm liegt, trägt $B$ alles, $F_B = ${kN(fest(at1(frames, aZero)).los)}$: Es kommt nur darauf an, wo die Ersatzkraft angreift.`,
          kind: 'reach',
          at: aZero,
        },
      ]
    },
  }
}

function einspannungSpec(): Spec {
  const length = rat(4)
  return {
    id: 'einspannung',
    title: 'Einspannung',
    intro: T`Kragträger, in $A$ eingespannt, $B$ ist das freie Ende. Die Kraft $F = ${kN(F)}$ lässt sich über den ganzen Träger schieben.`,
    mover: 'Kraft $F$ bei',
    moverText: 'Stelle der Kraft F',
    at: positions(0, 4),
    start: rat(2),
    beamAt: (x) => ({ length, supports: { kind: 'einspannung', name: 'A', x: ZERO, free: { name: 'B', x: length } }, loads: [verticalForce(x, F)] }),
    move: { kind: 'load', index: 0 },
    goals: (frames) => {
      const mZero = where(frames, (f) => isZero(clamped(f).m))
      const largest = frames.reduce((best, f) => (ratCmp(ratAbs(clamped(f).m), best) > 0 ? ratAbs(clamped(f).m) : best), ZERO)
      const mMax = where(frames, (f) => ratEq(ratAbs(clamped(f).m), largest))
      const top = at1(frames, mMax)
      return [
        {
          id: 'm-null',
          task: 'Schieb $F$ so, dass das Einspannmoment null wird.',
          why: T`Direkt an der Einspannung hat $F$ keinen Hebelarm: $M_A = 0$. Die Einspannung trägt dann nur die Kraft, $F_{Ay} = ${kN(clamped(at1(frames, mZero)).y)}$.`,
          kind: 'reach',
          at: mZero,
        },
        {
          id: 'm-max',
          task: 'Schieb $F$ so, dass das Einspannmoment am größten wird.',
          why: T`$M_A = F \cdot x$ wächst mit dem Abstand der Kraft von der Einspannung. Am freien Ende ist es am größten: $M_A = ${kN(F)} \cdot ${meter(top.at)} = ${kNm(clamped(top).m)}$. $F_{Ay} = ${kN(clamped(top).y)}$ bleibt dabei immer gleich.`,
          kind: 'reach',
          at: mMax,
        },
      ]
    },
  }
}

function lagerSpec(): Spec {
  const xF = rat(3)
  return {
    id: 'lager',
    title: 'Lager verschieben',
    intro: T`Die Kraft $F = ${kN(F)}$ steht fest bei $x = ${meter(xF)}$. Diesmal schiebst du das Loslager $B$.`,
    mover: 'Loslager $B$ bei',
    moverText: 'Stelle des Loslagers B',
    // nicht näher an A: sonst würden die Lagerkräfte riesig
    at: positions(2, 5),
    start: rat(5),
    beamAt: (x) => ({ length: L5, supports: festlos(x), loads: [verticalForce(xF, F)] }),
    move: { kind: 'support', index: 1 },
    goals: (frames) => {
      const all = where(frames, (f) => isZero(fest(f).festY))
      const aDown = where(frames, (f) => ratSign(fest(f).festY) < 0)
      return [
        {
          id: 'b-alles',
          task: 'Schieb $B$ so, dass $B$ die ganze Last trägt.',
          why: T`Steht das Loslager genau unter $F$, hat $F$ um $B$ keinen Hebelarm: $F_{Ay} = 0$ und $F_B = F = ${kN(fest(at1(frames, all)).los)}$.`,
          kind: 'reach',
          at: all,
        },
        {
          id: 'a-unten',
          task: 'Schieb $B$ so, dass $F_{Ay}$ nach unten zeigt.',
          why: T`Steht $B$ zwischen $A$ und $F$, liegt $F$ auf einem Kragarm hinter $B$: Der Balken kippt um $B$ und hebt sich bei $A$, das Festlager hält ihn unten fest. Rückt $B$ von dort noch näher an $A$, wachsen $F_B$ und der Betrag von $F_{Ay}$, denn der Hebelarm von $F_B$ um $A$ wird kürzer.`,
          kind: 'reach',
          at: aDown,
        },
      ]
    },
  }
}

const SPECS: Readonly<Record<PlaygroundId, () => Spec>> = {
  kraft: kraftSpec,
  schraeg: schraegSpec,
  moment: momentSpec,
  strecke: streckeSpec,
  einspannung: einspannungSpec,
  lager: lagerSpec,
}

const cache = new Map<PlaygroundId, Playground>()

export function buildPlayground(id: PlaygroundId): Playground {
  const hit = cache.get(id)
  if (hit) return hit
  const pg = build(SPECS[id]())
  cache.set(id, pg)
  return pg
}

// Ist der Auftrag geschafft, wenn jetzt die Stellung pos gezeigt ist und schon die Stellungen visited gezeigt waren?
export function goalReached(goal: PlaygroundGoal, pos: number, visited: ReadonlySet<number>): boolean {
  if (goal.kind === 'reach') return goal.at.includes(pos)
  return goal.at.every((i) => i === pos || visited.has(i))
}

// Sog der besonderen Stellen beim Ziehen (in m): eine Stellung daneben rastet noch ein
const SNAP = 0.12

// Stellung zur Stelle x (in m) beim Ziehen im Bild: die nächste, an besonderen Stellen mit etwas Sog, damit der Finger
// Lager und Balkenenden trifft (Regler und „−“, „+“ erreichen jede Stellung)
export function snapPosition(pg: Playground, x: number): number {
  for (const i of pg.marks) if (Math.abs(pg.frames[i].x - x) <= SNAP) return i
  let best = 0
  for (let i = 1; i < pg.frames.length; i++) if (Math.abs(pg.frames[i].x - x) < Math.abs(pg.frames[best].x - x)) best = i
  return best
}
