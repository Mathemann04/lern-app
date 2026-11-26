import { type Diagram, type Field, stateAt } from './phaseDiagram.ts'

// Festigkeit R_m über der Zusammensetzung (M5 Schritt 3b-2, docs/WERKSTOFFKUNDE.md Kapitel 5 „Festigkeit über der
// Zusammensetzung“ und Kapitel 3 „Mischkristallverfestigung“): schematisch und ohne Zahlen, für Legierungen nach langsamem
// Abkühlen, also mit den Feldern am unteren Rand des Diagramms. Die Engine rechnet die Kurve aus den Feldern dort:
// - Feld mit einem Mischkristall: R_m steigt mit dem gelösten Anteil (Mischkristallverfestigung, „jedes Metall verfestigt das
//   andere“); vollständig löslich (Linse): Maximum zwischen den reinen Metallen.
// - Feld mit zwei festen Phasen: R_m liegt etwa auf einer Geraden zwischen den Werten an den Grenzen des Felds. Das Eutektikum
//   liegt darüber (feines Gefüge); zwischen Grenze und c_E verbindet eine Gerade die Werte, wie die Gefügeanteile (Hebel)
//   zwischen Primärkristallen und Eutektikum wechseln.
// Die Zahlen unten bestimmen nur die Form im Bild (relative Höhe ohne Einheit), keine Aufgabe fragt sie ab.

export type StrengthBand = {
  readonly from: number
  readonly to: number
  readonly field: Field
  // ein Mischkristall (sonst zwei feste Phasen nebeneinander)
  readonly solution: boolean
}
export type StrengthPt = { readonly c: number; readonly r: number }

export type StrengthCurve = {
  readonly bands: readonly StrengthBand[]
  readonly points: readonly StrengthPt[]
  // Gerade im Feld mit zwei festen Phasen zwischen den Werten an seinen Grenzen (null ohne ein solches Feld)
  readonly chord: readonly [StrengthPt, StrengthPt] | null
  // Wert der Kurve bei c_E (nur eutektische Systeme)
  readonly eutectic: StrengthPt | null
  // größter Wert der Kurve
  readonly peak: StrengthPt
}

// Falsche Verläufe typischer Fehler (Antworten in „Welcher Verlauf passt?“, generators/festigkeit.ts):
// - tal: das Eutektikum als Tiefpunkt (wie die Schmelztemperatur)
// - gerade: im Feld mit zwei Phasen nur die Gerade, das feine Eutektikum ohne Wirkung
// - mk-sinkt: gelöste Fremdatome machen den Mischkristall weicher
// - mk-gerade: Mischkristall ohne Verfestigung, R_m auf der Geraden zwischen den reinen Metallen
// - wie-mk: auch die Felder mit zwei Phasen verfestigen wie ein Mischkristall (Bogen über alles)
export const WRONG_STRENGTHS = ['tal', 'gerade', 'mk-sinkt', 'mk-gerade', 'wie-mk'] as const
export type WrongStrength = (typeof WRONG_STRENGTHS)[number]

// Reine Metalle: das mit der höheren Schmelztemperatur etwas fester (nur für die Form, damit die Gerade nicht waagrecht liegt)
const R_SOFT = 1
const R_HARD = 1.3
// Mischkristallverfestigung, im falschen Verlauf „weicher“ mit umgekehrtem Vorzeichen
const SOLUTION = 0.55
const SOFTENING = -0.3
// Eutektikum über bzw. (falsch) unter der Geraden
const EUTECTIC = 0.6
const DIP = 0.45

const EPS = 1e-9
const cache = new Map<string, readonly StrengthBand[]>()

// Felder am unteren Rand des Diagramms von links nach rechts, Grenzen durch Halbieren auf 1e-6 % genau
export function strengthBands(d: Diagram): readonly StrengthBand[] {
  const s = d.system
  const known = cache.get(s.id)
  if (known) return known
  const t = s.tMin + 0.001 * (s.tMax - s.tMin)
  const fieldAt = (c: number) => stateAt(d, c, t)?.field ?? null
  const samples: { c: number; field: Field }[] = []
  for (let i = 0; i < 1000; i++) {
    const c = 0.05 + i * 0.1
    const field = fieldAt(c)
    if (field) samples.push({ c, field })
  }
  const bands: StrengthBand[] = []
  let from = 0
  for (let i = 1; i <= samples.length; i++) {
    const prev = samples[i - 1]
    const next = samples[i]
    if (next && next.field.id === prev.field.id) continue
    let to = 100
    if (next) {
      let [lo, hi] = [prev.c, next.c]
      while (hi - lo > 1e-6) {
        const mid = (lo + hi) / 2
        if (fieldAt(mid)?.id === prev.field.id) lo = mid
        else hi = mid
      }
      to = (lo + hi) / 2
    }
    bands.push({ from, to, field: prev.field, solution: prev.field.phases.length === 1 })
    from = to
  }
  cache.set(s.id, bands)
  return bands
}

// Gilt der falsche Verlauf hier? (tal und gerade brauchen ein Eutektikum, mk-… einen Mischkristall, wie-mk zwei Phasen)
export function strengthApplies(d: Diagram, wrong: WrongStrength): boolean {
  const bands = strengthBands(d)
  if (wrong === 'tal' || wrong === 'gerade') return eutecticC(d) !== null
  if (wrong === 'mk-sinkt' || wrong === 'mk-gerade') return bands.some((b) => b.solution)
  return bands.some((b) => !b.solution)
}

const eutecticC = (d: Diagram): number | null => (d.system.type === 'eutectic' || d.system.type === 'eutecticSolubility' ? d.system.cE : null)

export function strengthCurve(d: Diagram, wrong?: WrongStrength): StrengthCurve | null {
  if (wrong && !strengthApplies(d, wrong)) return null
  const s = d.system
  const bands = strengthBands(d)
  const [rA, rB] = s.tA >= s.tB ? [R_HARD, R_SOFT] : [R_SOFT, R_HARD]
  const h = wrong === 'mk-sinkt' ? SOFTENING : wrong === 'mk-gerade' ? 0 : SOLUTION
  // Mischkristall mit dem Anteil x an B: Gerade zwischen den reinen Metallen plus Verfestigung durch den gelösten Stoff
  const solid = (c: number) => {
    const x = Math.min(1, Math.max(0, c / 100))
    return rA * (1 - x) + rB * x + 2 * h * Math.sqrt(x * (1 - x))
  }
  const cE = eutecticC(d)
  const bump = wrong === 'tal' ? -DIP : wrong === 'gerade' ? 0 : EUTECTIC
  let chord: [StrengthPt, StrengthPt] | null = null
  let eutectic: StrengthPt | null = null
  const valueIn = (b: StrengthBand, c: number): number => {
    if (b.solution || wrong === 'wie-mk') return solid(c)
    const [rl, rr] = [solid(b.from), solid(b.to)]
    const line = (x: number) => rl + ((rr - rl) * (x - b.from)) / (b.to - b.from)
    if (cE === null || cE <= b.from || cE >= b.to) return line(c)
    const rE = line(cE) + bump
    return c <= cE ? rl + ((rE - rl) * (c - b.from)) / (cE - b.from) : rE + ((rr - rE) * (c - cE)) / (b.to - cE)
  }
  const points: StrengthPt[] = []
  for (const b of bands) {
    const cs = new Set<number>([b.from, b.to])
    for (let c = Math.ceil(b.from * 2) / 2; c < b.to; c += 0.5) cs.add(c)
    // dicht an den reinen Metallen steigt der Mischkristall steil an
    for (const c of [0.1, 0.25, 0.5, 1, 1.5, 99, 98.5, 99.5, 99.75, 99.9]) if (c > b.from && c < b.to) cs.add(c)
    if (cE !== null && cE > b.from && cE < b.to) cs.add(cE)
    const sorted = [...cs].sort((x, y) => x - y)
    for (const c of sorted) {
      if (points.length > 0 && Math.abs(points[points.length - 1].c - c) < EPS) continue
      points.push({ c, r: valueIn(b, c) })
    }
    if (!b.solution) {
      chord = [
        { c: b.from, r: solid(b.from) },
        { c: b.to, r: solid(b.to) },
      ]
      if (cE !== null && cE > b.from && cE < b.to) eutectic = { c: cE, r: valueIn(b, cE) }
    }
  }
  const peak = points.reduce((best, p) => (p.r > best.r ? p : best), points[0])
  return { bands, points, chord: wrong === 'wie-mk' ? null : chord, eutectic: wrong === 'wie-mk' ? null : eutectic, peak }
}

const num = (x: number) => (Number.isInteger(x) ? String(x) : x.toFixed(1).replace('.', '{,}'))

// Form des Verlaufs in wenigen Worten, als einfacher Text ohne Formeln (Name der Antwort als Bild für Vorlesehilfen, nie
// sichtbar); je Verlauf eines Systems verschieden
export function strengthShape(d: Diagram, wrong?: WrongStrength): string {
  const s = d.system
  const bands = strengthBands(d)
  const cE = eutecticC(d)
  const straight = `Gerade von ${s.a} nach ${s.b}`
  if (wrong === 'wie-mk') return 'Bogen nach oben'
  if (!bands.some((b) => !b.solution)) return wrong === 'mk-sinkt' ? 'Bogen nach unten' : wrong === 'mk-gerade' ? straight : 'Bogen nach oben'
  const rim = bands.some((b) => b.solution)
  if (cE === null) {
    // ohne Eutektikum: Gerade im Feld mit zwei Phasen, daneben (peritektisch) Mischkristalle
    if (!rim) return straight
    return wrong === 'mk-sinkt' ? 'Gerade, Randfelder fallen' : wrong === 'mk-gerade' ? 'Gerade, Randfelder flach' : 'Gerade, Randfelder steigen'
  }
  const at = `${num(cE).replace('{,}', ',')} % ${s.b}`
  if (wrong === 'tal') return `Tal bei ${at}`
  if (wrong === 'gerade') return rim ? 'Gerade zwischen den Randfeldern' : straight
  if (wrong === 'mk-sinkt') return 'Spitze, Randfelder fallen'
  if (wrong === 'mk-gerade') return 'Spitze, Randfelder flach'
  return `Spitze bei ${at}`
}

// Höhe im Bild: gemeinsam für den richtigen und alle falschen Verläufe eines Systems, damit Antworten vergleichbar sind
export function strengthScale(d: Diagram): { readonly lo: number; readonly hi: number } {
  const curves = [strengthCurve(d), ...WRONG_STRENGTHS.map((w) => strengthCurve(d, w))].filter((c): c is StrengthCurve => c !== null)
  const rs = curves.flatMap((c) => c.points.map((p) => p.r))
  return { lo: Math.min(...rs) - 0.15, hi: Math.max(...rs) + 0.12 }
}

// Wert der Kurve bei c (Gerade zwischen den Stützpunkten)
export function strengthAt(curve: StrengthCurve, c: number): number {
  const pts = curve.points
  const i = pts.findIndex((p) => p.c >= c)
  if (i === -1) return pts[pts.length - 1].r
  if (i === 0) return pts[0].r
  const [a, b] = [pts[i - 1], pts[i]]
  return a.r + ((b.r - a.r) * (c - a.c)) / (b.c - a.c)
}

// ---------------------------------------------------------------- Änderung bei etwas mehr B (Klausurniveau, zweiter Schritt)

// Wie ändert sich R_m bei etwas mehr B an der Stelle c₀, und warum?
// - mehr-geloest: Mischkristall des linken Stoffs, es löst sich mehr B (steigt)
// - weniger-geloest: Mischkristall des rechten Stoffs, es ist weniger A gelöst (sinkt)
// - mehr-eutektikum: zwei feste Phasen links von c_E, der Anteil des Eutektikums wächst (steigt)
// - weniger-eutektikum: zwei feste Phasen rechts von c_E (sinkt)
export type StrengthTrend = 'mehr-geloest' | 'weniger-geloest' | 'mehr-eutektikum' | 'weniger-eutektikum'

export function strengthTrend(d: Diagram, c0: number): StrengthTrend | null {
  const band = strengthBands(d).find((b) => c0 > b.from + EPS && c0 < b.to - EPS)
  if (!band) return null
  if (band.solution) {
    // Linse: nur nahe den reinen Metallen eindeutig (dazwischen liegt das Maximum)
    if (d.system.type === 'lens') return c0 <= 15 ? 'mehr-geloest' : c0 >= 85 ? 'weniger-geloest' : null
    // gelöst ist der Stoff, der dem Mischkristall nicht den Namen gibt: links B, rechts A
    return band.from <= EPS ? 'mehr-geloest' : band.to >= 100 - EPS ? 'weniger-geloest' : null
  }
  const cE = eutecticC(d)
  if (cE === null || cE <= band.from || cE >= band.to) return null
  return c0 < cE ? 'mehr-eutektikum' : c0 > cE ? 'weniger-eutektikum' : null
}

// Richtung der Kurve an der Stelle c₀ (Gegenprobe in Tests): +1 steigt, −1 fällt
export function strengthSlope(curve: StrengthCurve, c0: number, dc = 0.25): number {
  return Math.sign(strengthAt(curve, c0 + dc) - strengthAt(curve, c0 - dc))
}
