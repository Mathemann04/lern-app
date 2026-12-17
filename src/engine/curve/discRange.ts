import { type DEdges, type LimV, AT_LATEX, limValueLatex } from './discEdges.ts'
import { type DCrit, type DFn, type XPoint, qeLatex, xLatex, xNum } from './discFns.ts'
import { evNumber, listText } from './tangentFns.ts'

// Wertemenge und globale Extrema für die Kurvendiskussion mit e und ln (M13 Schritt 8b-2a, docs/PLAN-M13.md „Wertemenge und globale
// Extrema: so gebaut“). Auf jedem Stück von D_f (bei x/ln x zwei Stücke links und rechts der Lücke) ist f stetig: Es nimmt alle Werte
// zwischen dem kleinsten und dem größten an. Kandidaten sind die Höhen der Hoch- und Tiefpunkte (werden angenommen) und die Grenzwerte
// an den Rändern (werden nur angenähert). Daraus kommen die Wertemenge (Klammer nach innen an angenommenen Werten, nach außen an Grenzwerten und
// bei ±∞) und die globalen Extrema; die falschen Antworten rechnen dasselbe mit genau einem typischen Fehler (curveErrorRules.ts). Alles
// exakt aus der Funktion (discFns.ts, discEdges.ts), Kommazahlen nur zum Vergleichen.

// Kandidat: Höhe eines Hoch- oder Tiefpunkts (crit) oder Grenzwert an einem Rand (at: LaTeX wie „-\infty“, „0^{+}“, „1^{-}“)
type Cand = { readonly num: number; readonly latex: string; readonly crit: DCrit | null; readonly at: string | null }
// Stück von D_f mit seinen Kandidaten; LaTeX des Stücks für die Erklärung
type RPiece = { readonly latex: string; readonly cands: readonly Cand[] }

export type RBound = { readonly num: number; readonly latex: string; readonly closed: boolean }
export type RInterval = { readonly lo: RBound; readonly hi: RBound }
// globales Extremum; x null bei einem Grenzwert, der für ein Extremum gehalten wird (nur in falschen Antworten)
export type GExt = { readonly x: XPoint | null; readonly y: string; readonly num: number }
export type DGlobal = { readonly max: GExt | null; readonly min: GExt | null }
export type Opt<T> = { readonly value: T; readonly rule: string }

export type DRange = {
  readonly parts: readonly RInterval[]
  readonly global: DGlobal
  // Hoch- und Tiefpunkte (ohne Sattelpunkte) und Grenzwerte, beides für den Auftrag und die Erklärung
  readonly extrema: readonly DCrit[]
  readonly globalHow: string
  readonly rangeHow: string
  readonly globalWrongs: readonly Opt<DGlobal>[]
  readonly rangeWrongs: readonly Opt<readonly RInterval[]>[]
}

const same = (a: number, b: number) => a === b || (Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= 1e-12 * Math.max(1, Math.abs(a), Math.abs(b)))
const INF_LATEX = (v: number) => (v > 0 ? '\\infty' : '-\\infty')

// Grenzwert als Kandidat; null bei einer endlichen Zahl, die keine ganze Zahl ist (kommt bei den Formen nicht vor)
function limCand(v: LimV, at: string): Cand | null {
  if (Number.isFinite(v) && !Number.isInteger(v)) return null
  return { num: v, latex: limValueLatex(v), crit: null, at }
}
const critCand = (c: DCrit): Cand => ({ num: evNumber(c.y), latex: qeLatex(c.y), crit: c, at: null })

// Stücke von D_f mit den Hoch- und Tiefpunkten darin und den Grenzwerten an ihren Rändern
function piecesOf(fn: DFn, extrema: readonly DCrit[]): RPiece[] | null {
  const e: DEdges = fn.edges
  const left = limCand(e.left.value, AT_LATEX[e.left.at])
  const right = limCand(e.right.value, AT_LATEX[e.right.at])
  if (!left || !right) return null
  if (fn.domain !== 'pos1') return [{ latex: fn.domain === 'R' ? '\\mathbb{R}' : '\\left]0, \\infty\\right[', cands: [...extrema.map(critCand), left, right] }]
  if (!e.gap) return null
  const [gl, gr] = [limCand(e.gap.left, '1^{-}'), limCand(e.gap.right, '1^{+}')]
  if (!gl || !gr) return null
  return [
    { latex: '\\left]0, 1\\right[', cands: [...extrema.filter((c) => xNum(c.x) < 1).map(critCand), left, gl] },
    { latex: '\\left]1, \\infty\\right[', cands: [...extrema.filter((c) => xNum(c.x) > 1).map(critCand), gr, right] },
  ]
}

// kleinster und größter Kandidat; Klammer nach innen, wenn ein Hoch- oder Tiefpunkt den Wert annimmt
function boundOf(cands: readonly Cand[], v: number): RBound {
  if (!Number.isFinite(v)) return { num: v, latex: INF_LATEX(v), closed: false }
  const hit = cands.find((c) => c.crit && same(c.num, v))
  return { num: v, latex: (hit ?? cands.find((c) => same(c.num, v))!).latex, closed: hit !== undefined }
}
function intervalOf(cands: readonly Cand[]): RInterval {
  const nums = cands.map((c) => c.num)
  return { lo: boundOf(cands, Math.min(...nums)), hi: boundOf(cands, Math.max(...nums)) }
}

// Intervalle vereinigen (überlappend oder an einer Klammer nach innen zusammenstoßend)
function merge(ivs: readonly RInterval[]): RInterval[] {
  const sorted = [...ivs].sort((a, b) => (same(a.lo.num, b.lo.num) ? 0 : a.lo.num - b.lo.num))
  const out: RInterval[] = []
  for (const iv of sorted) {
    const last = out.at(-1)
    if (last && (iv.lo.num < last.hi.num || (same(iv.lo.num, last.hi.num) && (iv.lo.closed || last.hi.closed)))) {
      const hi = same(iv.hi.num, last.hi.num) ? { ...last.hi, closed: last.hi.closed || iv.hi.closed } : iv.hi.num > last.hi.num ? iv.hi : last.hi
      const lo = same(iv.lo.num, last.lo.num) ? { ...last.lo, closed: last.lo.closed || iv.lo.closed } : last.lo
      out[out.length - 1] = { lo, hi }
    } else out.push(iv)
  }
  return out
}
const rangeOfPieces = (ps: readonly RPiece[]): RInterval[] => merge(ps.map((p) => intervalOf(p.cands)))

const extOf = (c: DCrit): GExt => ({ x: c.x, y: qeLatex(c.y), num: evNumber(c.y) })
// globale Extrema: größter bzw. kleinster Kandidat aller Stücke, wenn ein Hoch- bzw. Tiefpunkt ihn annimmt
function globalOfPieces(ps: readonly RPiece[]): DGlobal {
  const all = ps.flatMap((p) => p.cands)
  const iv = intervalOf(all)
  const at = (b: RBound) => (b.closed ? extOf(all.find((c) => c.crit && same(c.num, b.num))!.crit!) : null)
  return { max: at(iv.hi), min: at(iv.lo) }
}

// ---------------------------------------------------------------- Schreibweise

const ivLatex = (iv: RInterval): string =>
  iv.lo.num === -Infinity && iv.hi.num === Infinity ? '\\mathbb{R}' : `\\left${iv.lo.closed ? '[' : ']'}${iv.lo.latex}, ${iv.hi.latex}\\right${iv.hi.closed ? ']' : '['}`
export const rangeLatex = (ps: readonly RInterval[]): string => ps.map(ivLatex).join(' \\cup ')
export const rangeText = (ps: readonly RInterval[]): string => `$W_f = ${rangeLatex(ps)}$`
export const sameRange = (a: readonly RInterval[], b: readonly RInterval[]): boolean => rangeLatex(a) === rangeLatex(b)

const extLatex = (e: GExt) => (e.x ? `f\\left(${xLatex(e.x)}\\right) = ${e.y}` : e.y)
// „globales Maximum $f\left(0\right) = 1$, kein globales Minimum“; immer erst das Maximum
export function globalText(g: DGlobal): string {
  if (!g.max && !g.min) return 'keine globalen Extrema'
  return [g.max ? `globales Maximum $${extLatex(g.max)}$` : 'kein globales Maximum', g.min ? `globales Minimum $${extLatex(g.min)}$` : 'kein globales Minimum'].join(', ')
}
// für den Ergebniskasten (LaTeX-Zeilen)
export function globalLatex(g: DGlobal): string[] {
  if (!g.max && !g.min) return ['\\text{keine globalen Extrema}']
  return [g.max ? `\\text{globales Maximum } ${extLatex(g.max)}` : '\\text{kein globales Maximum}', g.min ? `\\text{globales Minimum } ${extLatex(g.min)}` : '\\text{kein globales Minimum}']
}
const sameGlobal = (a: DGlobal, b: DGlobal) => globalText(a) === globalText(b)

const ART_WORD = (c: DCrit) => (c.art === 'hoch' ? 'Hochpunkt' : 'Tiefpunkt')
const LETTER = (c: DCrit) => (c.art === 'hoch' ? 'H' : 'T')
export const extremumLatex = (c: DCrit): string => `${LETTER(c)}\\left(${xLatex(c.x)} \\mid ${qeLatex(c.y)}\\right)`
// „den Hochpunkt $H(…)$ und den Tiefpunkt $T(…)$“
export const extremaFacts = (es: readonly DCrit[]): string => listText(es.map((c) => `den ${ART_WORD(c)} $${extremumLatex(c)}$`))

// ---------------------------------------------------------------- Erklärungen

const candText = (c: Cand) => (c.crit ? `${ART_WORD(c.crit)} mit $f\\left(${xLatex(c.crit.x)}\\right) = ${c.latex}$` : `$f(x) \\to ${c.latex}$ für $x \\to ${c.at}$`)
// alle Ränder mit diesem Grenzwert: „$x \to -\infty$“, „$x \to \pm\infty$“, „$x \to 0^{+}$ und $x \to \infty$“
function edgesAt(cands: readonly Cand[], v: number): string {
  const ats = cands.filter((c) => !c.crit && same(c.num, v)).map((c) => c.at!)
  if (ats.length === 2 && ats.includes('-\\infty') && ats.includes('\\infty')) return '$x \\to \\pm\\infty$'
  return listText(ats.map((a) => `$x \\to ${a}$`))
}

// ein Ende (oben oder unten) eines Stücks bzw. von ganz D_f in Worten
function endText(cands: readonly Cand[], b: RBound, top: boolean, global: boolean): string {
  const [most, side, kind] = top ? ['größte', 'oben', 'Maximum'] : ['kleinste', 'unten', 'Minimum']
  if (!Number.isFinite(b.num)) return `Für ${edgesAt(cands, b.num)} ${top ? 'wächst' : 'fällt'} $f$ über alle Grenzen${global ? `: kein globales ${kind}` : ''}.`
  if (b.closed) {
    const c = cands.find((k) => k.crit && same(k.num, b.num))!.crit!
    return `Der ${most} Wert ist $${b.latex}$ im ${ART_WORD(c)} bei $x = ${xLatex(c.x)}$${global ? `: globales ${kind}` : ', er gehört dazu (Klammer nach innen)'}.`
  }
  return `Nach ${side} kommt $f$ dem Grenzwert $${b.latex}$ für ${edgesAt(cands, b.num)} beliebig nahe, erreicht ihn aber nie${global ? `: kein globales ${kind}` : ' (Klammer nach außen)'}.`
}

// Hoch- und Tiefpunkte, die nur lokal sind
function localOnly(extrema: readonly DCrit[], g: DGlobal): string {
  const local = extrema.filter((c) => !((c.art === 'hoch' && g.max && g.max.x === c.x) || (c.art === 'tief' && g.min && g.min.x === c.x)))
  if (local.length === 0) return ''
  return ` ${listText(local.map((c) => `Der ${ART_WORD(c)} $${LETTER(c)}$`))} ${local.length === 1 ? 'ist' : 'sind'} nur ${local.length === 1 ? (local[0].art === 'hoch' ? 'ein lokales Maximum' : 'ein lokales Minimum') : 'lokal'}.`
}

// ---------------------------------------------------------------- falsche Antworten

// typische Fehler: Randwerte nicht verglichen (nur die Extrema), nur einen Rand bzw. ein Stück angesehen, Grenzwert als Wert,
// keine globalen Extrema, Maximum und Minimum verwechselt (nur bei genau einem Hoch- oder Tiefpunkt)
function globalWrongs(ps: readonly RPiece[], extrema: readonly DCrit[], g: DGlobal, drops: readonly RPiece[][]): Opt<DGlobal>[] {
  const out: Opt<DGlobal>[] = []
  const highs = extrema.filter((c) => c.art === 'hoch')
  const lows = extrema.filter((c) => c.art === 'tief')
  const pick = (cs: readonly DCrit[], top: boolean) => (cs.length === 0 ? null : extOf(cs.reduce((a, b) => ((evNumber(b.y) > evNumber(a.y)) === top ? b : a))))
  out.push({ value: { max: pick(highs, true), min: pick(lows, false) }, rule: 'unt-disk-range-edges' })
  for (const d of drops) out.push({ value: globalOfPieces(d), rule: 'unt-disk-range-one-edge' })
  // ein endlicher Grenzwert, der größer bzw. kleiner ist als alle Hoch- und Tiefpunkte, als globales Extremum: Ist er wirklich das
  // Supremum bzw. Infimum (kein Rand geht darüber hinaus), ist der Fehler „Grenzwert als Wert“; geht f an einem anderen Rand gegen ±∞,
  // ist der eigentliche Fehler, diesen Rand übersehen zu haben (dann kann der Wert sogar angenommen werden, etwa x·e^{-2x} bei x = 0)
  const cands = ps.flatMap((p) => p.cands)
  const finite = cands.filter((c) => Number.isFinite(c.num))
  for (const c of finite.filter((k) => !k.crit)) {
    if (cands.some((k) => k.crit && same(k.num, c.num))) continue
    const claim: GExt = { x: null, y: c.latex, num: c.num }
    const rule = (top: boolean) => (cands.every((k) => (top ? k.num <= c.num : k.num >= c.num)) ? 'unt-disk-range-limit' : 'unt-disk-range-one-edge')
    if (finite.every((k) => k.num <= c.num) && !g.max) out.push({ value: { max: claim, min: g.min }, rule: rule(true) })
    if (finite.every((k) => k.num >= c.num) && !g.min) out.push({ value: { max: g.max, min: claim }, rule: rule(false) })
  }
  if (g.max || g.min) out.push({ value: { max: null, min: null }, rule: 'unt-disk-global-none' })
  if (extrema.length === 1 && (g.max === null) !== (g.min === null)) out.push({ value: { max: g.min, min: g.max }, rule: 'unt-disk-global-swapped' })
  return out.filter((w) => !sameGlobal(w.value, g))
}

// D_f als (falsche) Wertemenge
const domainIv = (a: number, b: number): RInterval => ({
  lo: { num: a, latex: Number.isFinite(a) ? `${a}` : INF_LATEX(a), closed: false },
  hi: { num: b, latex: Number.isFinite(b) ? `${b}` : INF_LATEX(b), closed: false },
})

function rangeWrongs(fn: DFn, extrema: readonly DCrit[], parts: readonly RInterval[], drops: readonly RPiece[][]): Opt<readonly RInterval[]>[] {
  const out: Opt<readonly RInterval[]>[] = []
  const flip = (b: RBound, closed: boolean) => (Number.isFinite(b.num) && b.closed !== closed ? { ...b, closed } : b)
  // Grenzwerte als angenommen (Klammer nach innen), Extremwerte als nicht angenommen (nach außen)
  out.push({ value: merge(parts.map((iv) => ({ lo: iv.lo.closed ? iv.lo : flip(iv.lo, true), hi: iv.hi.closed ? iv.hi : flip(iv.hi, true) }))), rule: 'unt-disk-range-limit' })
  out.push({ value: parts.map((iv) => ({ lo: iv.lo.closed ? flip(iv.lo, false) : iv.lo, hi: iv.hi.closed ? flip(iv.hi, false) : iv.hi })), rule: 'unt-disk-range-open' })
  // nur zwischen den Extremwerten (mindestens zwei verschiedene Höhen)
  const hs = extrema.map((c) => ({ num: evNumber(c.y), latex: qeLatex(c.y) }))
  const [lo, hi] = [hs.reduce((a, b) => (b.num < a.num ? b : a)), hs.reduce((a, b) => (b.num > a.num ? b : a))]
  if (!same(lo.num, hi.num)) out.push({ value: [{ lo: { ...lo, closed: true }, hi: { ...hi, closed: true } }], rule: 'unt-disk-range-edges' })
  for (const d of drops) out.push({ value: rangeOfPieces(d), rule: 'unt-disk-range-one-edge' })
  out.push({ value: fn.domain === 'pos1' ? [domainIv(0, 1), domainIv(1, Infinity)] : fn.domain === 'pos' ? [domainIv(0, Infinity)] : [domainIv(-Infinity, Infinity)], rule: 'unt-disk-range-domain' })
  // genau ein Hoch- oder Tiefpunkt am einen Ende: an das andere Ende gesetzt (Maximum und Minimum verwechselt)
  if (extrema.length === 1 && parts.length === 1) {
    const [iv] = parts
    const inf = (v: number): RBound => ({ num: v, latex: INF_LATEX(v), closed: false })
    if (iv.hi.closed && !iv.lo.closed) out.push({ value: [{ lo: iv.hi, hi: inf(Infinity) }], rule: 'unt-disk-global-swapped' })
    else if (iv.lo.closed && !iv.hi.closed) out.push({ value: [{ lo: inf(-Infinity), hi: iv.lo }], rule: 'unt-disk-global-swapped' })
  }
  return out.filter((w) => !sameRange(w.value, parts))
}

// ---------------------------------------------------------------- Wertemenge und globale Extrema einer Funktion

// null, wenn f keinen Hoch- oder Tiefpunkt hat (dann fragt die Nummer mit einer anderen Form) oder ein Grenzwert sich nicht schreiben lässt
export function rangeOf(fn: DFn): DRange | null {
  const extrema = fn.crit.filter((c) => c.art !== 'sattel')
  if (extrema.length === 0) return null
  const ps = piecesOf(fn, extrema)
  if (!ps) return null
  const parts = rangeOfPieces(ps)
  const global = globalOfPieces(ps)
  // nur einen Rand (bzw. bei der Lücke nur ein Stück) angesehen
  const drops: RPiece[][] =
    ps.length === 2
      ? [[ps[0]], [ps[1]]].filter((d) => d[0].cands.some((c) => c.crit))
      : [0, 1].map((k) => {
          const edges = ps[0].cands.filter((c) => !c.crit)
          return [{ ...ps[0], cands: ps[0].cands.filter((c) => c !== edges[k]) }]
        })
  const all = ps.flatMap((p) => p.cands)
  const iv = intervalOf(all)
  const globalHow = `Vergleiche die Hoch- und Tiefpunkte mit den Grenzwerten an den Rändern von $D_f$: ${listText(all.map(candText))}. ${endText(all, iv.hi, true, true)} ${endText(all, iv.lo, false, true)}${localOnly(extrema, global)}`
  const pieceText = (p: RPiece) => {
    const piv = intervalOf(p.cands)
    return `${endText(p.cands, piv.lo, false, false)} ${endText(p.cands, piv.hi, true, false)}`
  }
  const rangeHow =
    ps.length === 1
      ? `$f$ ist auf $D_f$ stetig und nimmt alle Werte zwischen dem kleinsten und dem größten an. ${pieceText(ps[0])} Also $W_f = ${rangeLatex(parts)}$.`
      : `$f$ ist auf jedem Stück von $D_f$ stetig, jedes Stück für sich: ${ps.map((p) => `Auf $${p.latex}$: ${pieceText(p)}`).join(' ')} Zusammen: $W_f = ${rangeLatex(parts)}$.`
  return {
    parts,
    global,
    extrema,
    globalHow,
    rangeHow,
    globalWrongs: globalWrongs(ps, extrema, global, drops),
    rangeWrongs: rangeWrongs(fn, extrema, parts, drops),
  }
}
