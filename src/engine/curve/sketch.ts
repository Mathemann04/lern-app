import type { GraphView, Pt } from '../analysis/graph.ts'
import { polyAt, polyValue } from '../analysis/signChart.ts'
import type { GuidedStep } from '../guided/types.ts'
import { rat, ratDiv, ratToNumber } from '../rational.ts'
import { type Asymptote, asymptoteLatex, asymptoteOf, ratPolyLatex } from './asymptote.ts'
import { type Analysis, type RationalFn, analyze, fnValue, ratLatex, reducedValue, sidePoly } from './rationalFn.ts'
import { type SignScheme, schemeOf, signPoints, rightSign, sameScheme } from './signScheme.ts'

// Bild „Graph entsteht mit“ (M13 Schritt 6a-3, Tätigkeit „Funktion untersuchen“): Nach jeder Antwort kommt das Merkmal ins Bild,
// das sie geklärt hat. Definitionsbereich: grau gestrichelte Senkrechten (Art noch offen); Art der Lücke: Pol als gestrichelte
// Senkrechte (P1, P2), hebbare Lücke mit „H“; Wert an der hebbaren Lücke: Kringel auf dieser Höhe; Nullstellen: Punkte auf der
// x-Achse (N1, N2); Vorzeichenschema: Felder über bzw. unter der Achse getönt, darunter das Schema selbst. Beim Ergebnis die ganze
// Kurve, dazu „Typischen Fehler zeigen“ (hebbare Lücke als Pol, Pol im Vorzeichenschema vergessen).
// Hier stehen nur exakte Daten (Stellen, Ordnungen, Werte, Schema, Sätze); Ausschnitt und Stützstellen rechnet sketchFigure erst
// beim Zeigen. Ein Merkmal erscheint nie vor dem Schritt, der danach fragt (sonst verriete das Bild die nächste Antwort): Die Höhe
// einer hebbaren Lücke kommt erst mit ihrem Wert bzw. beim Ergebnis, die Vorzeichen erst mit dem Schema.
// Seit Schritt 6b-1 mit Asymptoten: senkrechte als Pole (Ordnung noch offen: order 0), die Asymptote für x → ±∞ gestrichelt nach
// ihrer Frage, nach der Frage zur Annäherung die Enden der Kurve (auf der richtigen Seite), als Fehler die Gerade nur aus den
// höchsten Potenzen. Seit Schritt 6b-2 nach der Frage zum Schnittpunkt mit der y-Achse dieser Punkt.

export type SketchMark =
  // nicht im Definitionsbereich, Art noch offen
  | { readonly kind: 'excluded'; readonly at: number }
  // order 0: Pol (senkrechte Asymptote), Ordnung noch nicht gefragt
  | { readonly kind: 'pole'; readonly at: number; readonly order: number }
  // value: Höhe des Kringels (null: noch offen, nur „H“ an der Achse); valueLatex exakt
  | { readonly kind: 'hole'; readonly at: number; readonly value: number | null; readonly valueLatex?: string }
  | { readonly kind: 'zero'; readonly at: number; readonly order: number }

export type SketchStage = {
  // was im Bild steht, nach der Stelle geordnet
  readonly marks: readonly SketchMark[]
  // Vorzeichenschema (Felder getönt, Schema unter dem Bild)
  readonly signs: SignScheme | null
  // die ganze Kurve (nur beim Ergebnis)
  readonly curve: boolean
  // Stellen, die mit diesem Schritt dazugekommen sind oder sich geändert haben (hervorgehoben); bei den Vorzeichen leer
  readonly fresh: readonly number[]
  // Satz unter dem Bild (Text mit Formeln)
  readonly caption: string
  // Asymptote für x → ±∞ (Koeffizienten aufsteigend als Kommazahlen, LaTeX „y = …“) und die Seiten der Annäherung (Enden der Kurve)
  readonly asymptote?: SketchAsymptote
  readonly approach?: { readonly right: 1 | -1; readonly left: 1 | -1 }
  // mit diesem Schritt neu: die Asymptote bzw. die Enden der Kurve (Hof)
  readonly freshAsy?: 'line' | 'ends'
  // Schnittpunkt mit der y-Achse (Schritt 6b-2; nur mit 0 in D_f und f(0) ≠ 0, sonst steht dort schon eine Nullstelle), freshY: neu
  readonly yAxis?: { readonly value: number; readonly valueLatex: string }
  readonly freshY?: true
}
export type SketchAsymptote = { readonly coefs: readonly number[]; readonly latex: string }

// Typischer Fehler im Bild (rot): hebbare Lücke als Pol bzw. Pol im Vorzeichenschema vergessen (wrong: das Schema ohne den Pol)
export type SketchMistake =
  | { readonly kind: 'hole-as-pole'; readonly rule: 'unt-removable-as-pole'; readonly at: number; readonly caption: string }
  | { readonly kind: 'pole-forgotten'; readonly rule: 'unt-sign-pole-forgotten'; readonly at: number; readonly wrong: SignScheme; readonly caption: string }
  // schräge Asymptote nur aus den höchsten Potenzen (wrong: diese Gerade)
  | { readonly kind: 'lead-only'; readonly rule: 'unt-asy-lead-only'; readonly wrong: SketchAsymptote; readonly caption: string }

export type SketchInput = {
  // die Funktion der Aufgabe (ungekürzt; Ausschnitt und Kurve aus der gekürzten Form)
  readonly fn: RationalFn
  readonly stage: SketchStage
  readonly mistake?: SketchMistake
  // Aufgabe mit Asymptoten: Ausschnitt mit den Stellen, an denen die Kurve ihre Asymptote kreuzt, und mit der Asymptote am Rand
  readonly asy?: true
}

export type SketchQuestion = 'luecken' | 'nullstellen' | 'vorzeichen' | 'asymptoten' | 'skizze'

const asymptoteData = (a: Asymptote): SketchAsymptote => ({ coefs: a.h.map(ratToNumber), latex: asymptoteLatex(a.h) })

// ---------------------------------------------------------------- Merkmale je Schritt

const math = (s: string) => `$${s}$`
const xIs = (a: number) => math(`x = ${a}`)
const list = (parts: readonly string[]) => (parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(', ')} und ${parts.at(-1)}`)
const holeValue = (fn: RationalFn, a: number) => {
  const v = reducedValue(fn, a)
  if (!v) throw new Error('Hebbare Lücke ohne Wert')
  return { value: ratToNumber(v), valueLatex: ratLatex(v) }
}
const sorted = (marks: Iterable<SketchMark>) => [...marks].sort((a, b) => a.at - b.at)
// f(0) als Punkt auf der y-Achse; null, wenn 0 nicht in D_f liegt oder f(0) = 0 ist (dann ist es eine Nullstelle)
function yPointOf(fn: RationalFn): { value: number; valueLatex: string } | null {
  const den = polyAt(sidePoly(fn.den), rat(0))
  if (den.n === 0n) return null
  const v = ratDiv(polyAt(sidePoly(fn.num), rat(0)), den)
  return v.n !== 0n ? { value: ratToNumber(v), valueLatex: ratLatex(v) } : null
}

// Merkmale nach jedem Schritt der Aufgabe (Ids aus curveTasks.ts) und beim Ergebnis; Schritte ohne neues Merkmal bekommen kein Bild
export function sketchStages(fn: RationalFn, an: Analysis, steps: readonly GuidedStep[], questions: readonly SketchQuestion[]): { readonly steps: readonly (SketchStage | null)[]; readonly result: SketchStage } {
  const marks = new Map<number, SketchMark>()
  let signs: SignScheme | null = null
  let asymptote: SketchAsymptote | undefined
  let approach: SketchStage['approach']
  let yAxis: SketchStage['yAxis']
  // die Asymptote gehört auch zur Skizze (Schritt 6b-3); vor dem Ergebnis kommt sie nur mit ihrer Frage ins Bild
  const asy = questions.includes('asymptoten') || questions.includes('skizze') ? asymptoteOf(fn, an) : null
  // Schnittpunkt mit der y-Achse als Punkt (nur mit 0 in D_f und f(0) ≠ 0)
  const y0 = yPointOf(fn)
  const out: (SketchStage | null)[] = []
  const stage = (fresh: readonly number[], caption: string): SketchStage => ({
    marks: sorted(marks.values()),
    signs,
    curve: false,
    fresh,
    caption,
    ...(asymptote ? { asymptote } : {}),
    ...(approach ? { approach } : {}),
    ...(yAxis ? { yAxis } : {}),
  })
  const gapMark = (k: number, withValue: boolean): SketchMark => {
    const g = an.gaps[k]
    if (g.kind === 'pol') return { kind: 'pole', at: g.at, order: g.order }
    const known = marks.get(g.at)
    if (withValue) return { kind: 'hole', at: g.at, ...holeValue(fn, g.at) }
    return known?.kind === 'hole' ? known : { kind: 'hole', at: g.at, value: null }
  }
  for (const step of steps) {
    const id = step.id
    if (id === 'definition') {
      for (const g of an.gaps) marks.set(g.at, { kind: 'excluded', at: g.at })
      const at = an.gaps.map((g) => g.at)
      out.push(
        stage(
          at,
          `Im Bild: Bei ${list(at.map(xIs))} ist $f$ nicht definiert (grau gestrichelt). Ob dort ein Pol oder eine hebbare Lücke liegt, zeigt das Kürzen.`,
        ),
      )
    } else if (id.startsWith('luecke-')) {
      const k = Number(id.slice('luecke-'.length)) - 1
      const g = an.gaps[k]
      marks.set(g.at, gapMark(k, false))
      out.push(
        stage(
          [g.at],
          g.kind === 'pol'
            ? `Im Bild: Pol ${g.order}. Ordnung bei ${xIs(g.at)} (gestrichelte Senkrechte). Dort schießt die Kurve nach oben oder unten weg.`
            : `Im Bild: hebbare Lücke bei ${xIs(g.at)} (H). Dort hat die Kurve keinen Sprung, nur ein einzelner Punkt fehlt.`,
        ),
      )
    } else if (id.startsWith('wert-')) {
      const k = Number(id.slice('wert-'.length)) - 1
      const g = an.gaps[k]
      const m = gapMark(k, true)
      marks.set(g.at, m)
      const v = m.kind === 'hole' ? m.valueLatex : ''
      out.push(stage([g.at], `Im Bild: Der Kringel bei ${math(`\\left(${g.at} \\mid ${v}\\right)`)} ist der Punkt, der der Kurve fehlt.`))
    } else if (id === 'nullstellen') {
      for (const z of an.zeros) marks.set(z.at, { kind: 'zero', at: z.at, order: z.order })
      const zs = an.zeros
      out.push(
        stage(
          zs.map((z) => z.at),
          zs.length === 0
            ? // nicht „trifft die Achse nirgends“: an einer hebbaren Lücke mit Wert 0 kommt die Kurve der Achse beliebig nahe
              'Im Bild: keine Nullstelle, denn keine Nullstelle des Zählers liegt in $D_f$.'
            : `Im Bild: ${zs.length === 1 ? 'Nullstelle' : 'Nullstellen'} bei ${list(zs.map((z) => `${xIs(z.at)} (N${z.order})`))}. Bei ungerader Ordnung geht die Kurve durch die Achse, bei gerader berührt sie sie nur.`,
        ),
      )
    } else if (id === 'stellen') {
      const fresh: number[] = []
      for (const p of signPoints(fn, an)) {
        const before = marks.get(p.at)
        const k = an.gaps.findIndex((g) => g.at === p.at)
        const m: SketchMark = p.mark === 'N' ? { kind: 'zero', at: p.at, order: p.order } : gapMark(k, false)
        if (!before || before.kind !== m.kind || (before.kind === 'pole' && m.kind === 'pole' && before.order !== m.order)) fresh.push(p.at)
        marks.set(p.at, m)
      }
      // stehen alle Stellen schon im Bild (Lücken gefragt, keine Nullstelle), gibt es nichts Neues zu zeigen
      out.push(fresh.length === 0 ? null : stage(fresh, 'Im Bild: alle Stellen des Vorzeichenschemas. Pole gestrichelt, Nullstellen als Punkte, hebbare Lücken mit H.'))
    } else if (id === 'senkrecht') {
      // Pole ohne Ordnung (die fragt erst das Vorzeichenschema); eine schon bekannte Ordnung bleibt
      const poles = an.gaps.filter((g) => g.kind === 'pol').map((g) => g.at)
      for (const at of poles) if (marks.get(at)?.kind !== 'pole') marks.set(at, { kind: 'pole', at, order: 0 })
      out.push(
        stage(
          poles,
          `Im Bild: ${poles.length === 1 ? 'senkrechte Asymptote' : 'senkrechte Asymptoten'} bei ${list(poles.map(xIs))} (gestrichelt). Dort schießt die Kurve nach oben oder unten weg.`,
        ),
      )
    } else if (id === 'asymptote' && asy) {
      asymptote = asymptoteData(asy)
      const where = asy.kind === 'null' ? 'die $x$-Achse' : asy.kind === 'waagrecht' ? `die waagrechte Asymptote $ {${asymptote.latex}}$` : `die schräge Asymptote $ {${asymptote.latex}}$`
      out.push({ ...stage([], `Im Bild: ${where} (gestrichelt). Für $x \\to \\pm\\infty$ kommt die Kurve ihr beliebig nahe.`), freshAsy: 'line' })
    } else if (id === 'annaeherung' && asy) {
      approach = { right: asy.right, left: asy.left }
      out.push({ ...stage([], `Im Bild: die Enden der Kurve. Rechts kommt sie von ${asy.right > 0 ? 'oben' : 'unten'}, links von ${asy.left > 0 ? 'oben' : 'unten'} an die Asymptote heran.`), freshAsy: 'ends' })
    } else if (id === 'achse' && y0) {
      yAxis = y0
      out.push({ ...stage([], `Im Bild: Der Graph schneidet die $y$-Achse in $S_y\\left(0 \\mid ${y0.valueLatex}\\right)$.`), freshY: true })
    } else if (id === 'vorzeichen') {
      signs = schemeOf(signPoints(fn, an), rightSign(fn))
      out.push(stage([], 'Im Bild: Wo $f(x) > 0$ ist, liegt die Kurve über der $x$-Achse, wo $f(x) < 0$ ist, darunter. Die getönten Felder zeigen, wo sie verlaufen muss.'))
    } else out.push(null)
  }
  // Ergebnis: alle Lücken mit Wert, alle Nullstellen, die Kurve; das Schema nur, wenn danach gefragt war
  for (let k = 0; k < an.gaps.length; k++) marks.set(an.gaps[k].at, gapMark(k, true))
  for (const z of an.zeros) marks.set(z.at, { kind: 'zero', at: z.at, order: z.order })
  const result: SketchStage = {
    marks: sorted(marks.values()),
    signs: questions.includes('vorzeichen') ? schemeOf(signPoints(fn, an), rightSign(fn)) : null,
    curve: true,
    fresh: [],
    caption: resultCaption(an, questions.includes('vorzeichen'), asy),
    ...(asy ? { asymptote: asymptoteData(asy) } : {}),
    ...(y0 && steps.some((st) => st.id === 'achse') ? { yAxis: y0 } : {}),
  }
  return { steps: out, result }
}

// „Der Graph von f: Er verläuft nur in den getönten Feldern, schießt am Pol weg und hat an der hebbaren Lücke nur ein Loch.“
function resultCaption(an: Analysis, signs: boolean, asy: Asymptote | null): string {
  const poles = an.gaps.filter((g) => g.kind === 'pol').length
  const holes = an.gaps.length - poles
  const parts = [
    ...(signs ? ['verläuft nur in den getönten Feldern'] : []),
    ...(asy ? [`schmiegt sich außen an ${asy.kind === 'null' ? 'die $x$-Achse' : `$ {${asymptoteLatex(asy.h)}}$`} an`] : []),
    ...(poles > 0 ? [`schießt ${poles === 1 ? 'am Pol' : 'an den Polen'} weg`] : []),
    ...(holes > 0 ? [`hat ${holes === 1 ? 'an der hebbaren Lücke' : 'an den hebbaren Lücken'} nur ein Loch`] : []),
  ]
  return parts.length === 0 ? 'Der Graph von $f$.' : `Der Graph von $f$: Er ${list(parts)}.`
}

// Typischer Fehler beim Ergebnis: mit Vorzeichenschema ein vergessener Pol ungerader Ordnung (der rechteste, dann ist links davon
// alles falsch), sonst eine hebbare Lücke als Pol; ohne passende Stelle keiner
export function sketchMistake(fn: RationalFn, an: Analysis, questions: readonly SketchQuestion[]): SketchMistake | undefined {
  // mit Asymptoten (Schritt 6b-1): schräge Asymptote nur aus den Leittermen, wenn sie dadurch verschoben ist
  const asy = questions.includes('asymptoten') ? asymptoteOf(fn, an) : null
  if (asy && asy.kind === 'schraeg' && asy.h[0] && asy.h[0].n !== 0n) {
    const slope = asy.h.slice(1)
    const wrong = [{ n: 0n, d: 1n }, ...slope]
    const offset = asy.h[0]
    return {
      kind: 'lead-only',
      rule: 'unt-asy-lead-only',
      wrong: { coefs: wrong.map(ratToNumber), latex: asymptoteLatex(wrong) },
      caption: `Typischer Fehler: nur die höchsten Potenzen geteilt, $ {${asymptoteLatex(wrong)}}$ (rot). Diese Gerade hat die richtige Steigung, liegt aber um $${ratPolyLatex([offset.n < 0n ? { n: -offset.n, d: offset.d } : offset])}$ zu ${offset.n > 0n ? 'tief' : 'hoch'}: Für $x \\to \\pm\\infty$ geht der Abstand der Kurve zu ihr gegen $${ratPolyLatex([offset.n < 0n ? { n: -offset.n, d: offset.d } : offset])}$ statt gegen $0$, sie ist keine Asymptote. Erst die Polynomdivision gibt die richtige Gerade.`,
    }
  }
  if (questions.includes('vorzeichen')) {
    const pts = signPoints(fn, an)
    const right = schemeOf(pts, rightSign(fn))
    const pole = [...pts].reverse().find((p) => p.mark === 'P' && p.change)
    if (pole) {
      const wrong = schemeOf(
        pts.filter((p) => p !== pole),
        rightSign(fn),
      )
      if (!sameScheme(wrong, right))
        return {
          kind: 'pole-forgotten',
          rule: 'unt-sign-pole-forgotten',
          at: pole.at,
          wrong,
          caption: `Typischer Fehler: den Pol bei ${xIs(pole.at)} im Vorzeichenschema vergessen. Dann wechselt das Vorzeichen dort nicht, und links davon stünde überall das falsche (rot). Die Kurve verläuft dort aber auf der anderen Seite der Achse.`,
        }
    }
  }
  const hole = an.gaps.find((g) => g.kind === 'hebbar')
  if (!hole) return undefined
  return {
    kind: 'hole-as-pole',
    rule: 'unt-removable-as-pole',
    at: hole.at,
    caption: `Typischer Fehler: ${xIs(hole.at)} als Pol (rot gestrichelt). Ein Pol hieße, dass die Kurve dort nach oben oder unten wegschießt. Weil sich der Faktor ${math(hole.at === 0 ? 'x' : `(x ${hole.at > 0 ? '-' : '+'} ${Math.abs(hole.at)})`)} im Nenner ganz wegkürzt, läuft sie aber ohne Sprung durch, nur der Punkt im Kringel fehlt.`,
  }
}

// ---------------------------------------------------------------- Ausschnitt und Kurve

// Stellen, an denen der Rest der Polynomdivision das Vorzeichen wechselt (Raster bis zur Schranke von Cauchy, wie curveTasks.ts)
export function asyCrossings(asy: Asymptote): number[] {
  const r = asy.rest
  if (r.length <= 1) return []
  const num = (c: { n: bigint; d: bigint }) => Number(c.n) / Number(c.d)
  const lc = Math.abs(num(r[r.length - 1]))
  const bound = 1 + Math.max(...r.slice(0, -1).map((c) => Math.abs(num(c)) / lc))
  const out: number[] = []
  const step = 0.01
  let prev = polyValue(r, -bound - step)
  for (let i = 0; -bound + i * step <= bound + step; i++) {
    const x = -bound + i * step
    const v = polyValue(r, x)
    if (v !== 0 && Math.sign(v) !== Math.sign(prev)) out.push(x)
    if (v !== 0) prev = v
  }
  return out
}

// Anteil der Breite an jedem Rand, in dem nach der Frage zur Annäherung die Enden der Kurve stehen
export const END_SHARE = 0.14

export type SketchFigure = {
  readonly view: GraphView
  // Stücke der Kurve (gekürzte Form, an den Polen getrennt); laufen an Polen über den Rand des Ausschnitts hinaus
  readonly curve: readonly (readonly Pt[])[]
  // Pole (für Tests und die Oberfläche)
  readonly poles: readonly number[]
  // Äste, die ganz über (side 1) bzw. unter dem Bild liegen (die Höhe wüchse sonst zu sehr): Pfeil in der Mitte des Asts
  readonly hidden: readonly { readonly from: number; readonly to: number; readonly side: 1 | -1 }[]
}

const N_UNIFORM = 480
// Anteil der Breite, den Stellen nah am Pol für die Höhe nicht zählen
const POLE_KEEP_OUT = 0.1
// Quantil der Beträge, an dem sich die Höhe ausrichtet, und wie viel Platz darüber bleibt
const HEIGHT_QUANTILE = 0.5
const HEIGHT_ROOM = 2
// Jeder Ast (Stück zwischen zwei Polen bzw. Pol und Rand) ist mindestens auf diesem Anteil seiner Breite zu sehen. Nur für einen
// schmalen Ast (unter NARROW der Bildbreite, etwa zwischen zwei nahen Polen) wächst die Höhe höchstens auf das BRANCH_CAP-fache
// (sonst würde der Rest flach); liegt er dann ganz über bzw. unter dem Bild, bekommt er einen Pfeil (hidden)
export const BRANCH_VISIBLE = 0.1
export const NARROW = 0.15
const BRANCH_CAP = 3

// Ausschnitt: alle Stellen und die y-Achse mit Rand; die Höhe symmetrisch um die x-Achse (Felder darüber und darunter gleich
// groß), nach den Werten der Kurve abseits der Pole, so dass jeder Ast zu sehen ist und jeder Kringel deutlich im Bild liegt
export function sketchFigure(fn: RationalFn, withAsymptote = false): SketchFigure {
  const { view, poles } = sketchView(fn, withAsymptote)
  const red = analyze(fn).reduced
  return { view, poles, ...traceCurve((x) => fnValue(red, x), poles, view) }
}

// Ausschnitt des Bilds (seit Schritt 6b-3 auch für die Skizzen zum Auswählen und als Anfang von „Herauszoomen“)
export function sketchView(fn: RationalFn, withAsymptote = false): { readonly view: GraphView; readonly poles: readonly number[] } {
  const an = analyze(fn)
  const red = an.reduced
  const poles = an.gaps.filter((g) => g.kind === 'pol').map((g) => g.at)
  // mit Asymptote auch die Stellen, an denen die Kurve sie kreuzt: Jenseits davon liegt sie auf der Seite der Annäherung
  const asy = withAsymptote ? asymptoteOf(fn, an) : null
  const special = [...an.gaps.map((g) => g.at), ...an.zeros.map((z) => z.at), ...(asy ? asyCrossings(asy) : [])]
  const lo = Math.min(0, ...special)
  const hi = Math.max(0, ...special)
  // mit Asymptote mehr Rand: Erst weiter außen kommt die Kurve ihr sichtbar nahe
  const pad = asy ? Math.max(4, (hi - lo) * 0.6) : Math.max(1.5, (hi - lo) * 0.25)
  const [x0, x1] = [lo - pad, hi + pad]
  const w = x1 - x0
  const uniform = Array.from({ length: N_UNIFORM + 1 }, (_, i) => x0 + (w * i) / N_UNIFORM).filter((x) => !poles.includes(x))
  const at = (x: number) => fnValue(red, x)
  // Höhe: typischer Betrag abseits der Pole
  const away = uniform.filter((x) => poles.every((p) => Math.abs(x - p) >= POLE_KEEP_OUT * w)).map((x) => Math.abs(at(x)))
  away.sort((a, b) => a - b)
  const typical = away.length > 0 ? away[Math.floor(away.length * HEIGHT_QUANTILE)] : 1
  // jeder Ast mindestens auf BRANCH_VISIBLE seiner Breite unter der Höhe
  const cuts = [x0, ...poles, x1]
  const need = { wide: 0, narrow: 0 }
  for (let k = 0; k + 1 < cuts.length; k++) {
    const vals = uniform.filter((x) => x > cuts[k] && x < cuts[k + 1]).map((x) => Math.abs(at(x)))
    if (vals.length === 0) continue
    vals.sort((a, b) => a - b)
    const q = vals[Math.min(vals.length - 1, Math.ceil(vals.length * BRANCH_VISIBLE))]
    const kind = cuts[k + 1] - cuts[k] < NARROW * w ? 'narrow' : 'wide'
    need[kind] = Math.max(need[kind], q)
  }
  const holes = an.gaps.filter((g) => g.kind === 'hebbar').map((g) => Math.abs(at(g.at)))
  // die Asymptote und die Kurve sind an beiden Rändern zu sehen (dort liegen die Enden der Kurve)
  const asyEdges = asy ? [polyValue(asy.h, x0), polyValue(asy.h, x1), at(x0), at(x1)].map((v) => Math.abs(v) * 1.25) : []
  const base = Math.max(typical * HEIGHT_ROOM, ...holes.map((v) => v * 1.35), ...asyEdges, 1e-3)
  const Y = Math.max(base, need.wide * 1.1, Math.min(need.narrow * 1.1, base * BRANCH_CAP))
  return { view: { x0, x1, y0: -Y, y1: Y }, poles }
}

// Kurve im Ausschnitt: Stützstellen gleichmäßig und zu den Polen (und zu den Stellen in dense) hin immer dichter, damit die Kurve
// über den Rand hinausläuft; Stücke neu an jedem Pol, Werte weit außerhalb fallen weg. Dazu die Äste ganz außerhalb des Bildes
export function traceCurve(at: (x: number) => number, poles: readonly number[], view: GraphView, dense: readonly number[] = []): Pick<SketchFigure, 'curve' | 'hidden'> {
  const { x0, x1 } = view
  const w = x1 - x0
  const Y = view.y1
  const xs = new Set<number>(Array.from({ length: N_UNIFORM + 1 }, (_, i) => x0 + (w * i) / N_UNIFORM).filter((x) => !poles.includes(x)))
  for (const p of poles)
    for (let k = 0; k <= 150; k++) {
      const d = w * 0.25 * Math.pow(10, -k / 30)
      if (p - d > x0) xs.add(p - d)
      if (p + d < x1) xs.add(p + d)
    }
  for (const p of dense)
    for (let k = 0; k <= 40; k++) {
      const d = w * 0.06 * Math.pow(10, -k / 20)
      if (p - d > x0) xs.add(p - d)
      if (p + d < x1) xs.add(p + d)
    }
  const sortedXs = [...xs].sort((a, b) => a - b)
  const values = sortedXs.map(at)
  // Stücke: neu an jedem Pol; Werte weit außerhalb fallen weg (die Kurve endet jenseits des Rands)
  const limit = 6 * Y
  const curve: Pt[][] = []
  let current: Pt[] = []
  let prev: number | null = null
  sortedXs.forEach((x, i) => {
    const y = values[i]
    const crosses = prev !== null && poles.some((p) => prev! < p && x > p)
    if (crosses || !Number.isFinite(y) || Math.abs(y) > limit) {
      if (current.length > 1) curve.push(current)
      current = []
    }
    if (Number.isFinite(y) && Math.abs(y) <= limit) current.push([x, y])
    prev = x
  })
  if (current.length > 1) curve.push(current)
  // Äste ganz außerhalb des Bildes: Pfeil nach oben bzw. unten
  const cuts = [x0, ...poles.filter((p) => p > x0 && p < x1).sort((a, b) => a - b), x1]
  const hidden: { from: number; to: number; side: 1 | -1 }[] = []
  for (let k = 0; k + 1 < cuts.length; k++) {
    const inside = sortedXs.map((x, i) => [x, values[i]] as const).filter(([x, y]) => x > cuts[k] && x < cuts[k + 1] && Number.isFinite(y))
    if (inside.length > 0 && inside.every(([, y]) => Math.abs(y) > Y)) hidden.push({ from: cuts[k], to: cuts[k + 1], side: inside[0][1] > 0 ? 1 : -1 })
  }
  return { curve, hidden }
}

// ---------------------------------------------------------------- Herauszoomen (Schritt 6b-3)

// Ausschnitte beim Herauszoomen: der Ausschnitt des Bilds, dann viermal und sechzehnmal so breit um dieselbe Mitte. Die Höhe bleibt,
// bis die Asymptote am Rand höher liegt (schräg: dann wächst sie mit, damit die Gerade im Bild bleibt)
export const ZOOM_FACTORS: readonly number[] = [1, 4, 16]
export function zoomViews(fn: RationalFn): GraphView[] {
  const asy = asymptoteOf(fn)
  const { view } = sketchView(fn, true)
  const cx = (view.x0 + view.x1) / 2
  const w = view.x1 - view.x0
  return ZOOM_FACTORS.map((k) => {
    if (k === 1) return view
    const [x0, x1] = [cx - (w * k) / 2, cx + (w * k) / 2]
    const Y = Math.max(view.y1, ...(asy ? [polyValue(asy.h, x0), polyValue(asy.h, x1)].map((v) => Math.abs(v) * 1.25) : []))
    return { x0, x1, y0: -Y, y1: Y }
  })
}

// Abstand der Kurve zur Asymptote am rechten Rand eines Ausschnitts (f − h, positiv: darüber)
export function edgeGap(fn: RationalFn, view: GraphView): number {
  const an = analyze(fn)
  const asy = asymptoteOf(fn, an)
  return fnValue(an.reduced, view.x1) - (asy ? polyValue(asy.h, view.x1) : 0)
}

// Zahl mit Dezimalkomma auf zwei geltende Ziffern; sehr kleine als „weniger als 0,001“
function gapLatex(d: number): string {
  const a = Math.abs(d)
  if (a < 0.001) return 'weniger als $0{,}001$'
  const digits = Math.max(0, 1 - Math.floor(Math.log10(a)))
  return `$${a.toFixed(digits).replace('.', '{,}')}$`
}

// Satz nach dem Herauszoomen: Abstand am rechten Rand; der Vergleich mit dem ersten Ausschnitt nur, wenn er dort größer war (nahe bei
// einer Nullstelle kann sich die Kurve erst noch entfernen, bevor sie sich anschmiegt)
export function zoomCaption(fn: RationalFn): string {
  const views = zoomViews(fn)
  const [first, last] = [views[0], views.at(-1)!]
  const [d0, d1] = [edgeGap(fn, first), edgeGap(fn, last)]
  const asy = asymptoteOf(fn)
  const line = !asy || asy.kind === 'null' ? 'der $x$-Achse' : 'der Asymptote'
  const where = (d: number) => (d > 0 ? 'über' : 'unter')
  const before = Math.abs(d1) < Math.abs(d0) ? `, im ersten Ausschnitt ($x \\approx ${Math.round(first.x1)}$) waren es noch ${gapLatex(d0)}` : ''
  return `Herausgezoomt: Am rechten Rand ($x \\approx ${Math.round(last.x1)}$) liegt die Kurve nur noch ${gapLatex(d1)} ${where(d1)} ${line}${before}. Für $x \\to \\pm\\infty$ geht der Abstand gegen $0$: Die Kurve schmiegt sich an.`
}
