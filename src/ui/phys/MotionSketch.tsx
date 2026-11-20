import { type MotionSketch as SketchData, sketchValue } from '../../engine/phys/motion.ts'

// Skizze eines Diagramms als Antwort (Physik, M10 Schritt 2b-2, „Welches v-t-Diagramm passt?“): kleine Achsen ohne Zahlen,
// Name der senkrechten Achse (v, a, x oder z) und t, die Grenzen der Abschnitte gestrichelt, je Stück eine Linie in --vec-a
// (Sprünge ohne senkrechte Striche, wie im großen Bild). Liegen Werte unter null, läuft die t-Achse durch die Mitte.

const W = 168
const H = 104
const L = 20
const R = 12
const TOP = 14
const BOTTOM = 10
const SAMPLES = 24

export function MotionSketch({ sketch, label }: { sketch: SketchData; label: string }) {
  const { pieces, shape, sections } = sketch
  const t0 = pieces[0].t0
  const t1 = pieces.at(-1)!.t1
  const lines = pieces.map((p) => Array.from({ length: SAMPLES + 1 }, (_, i) => p.t0 + ((p.t1 - p.t0) * i) / SAMPLES).map((t) => ({ t, y: sketchValue(p, shape, t) })))
  const values = lines.flat().map((q) => q.y)
  let lo = Math.min(0, ...values)
  let hi = Math.max(0, ...values)
  if (hi - lo < 1e-9) {
    lo -= 1
    hi += 1
  }
  const pad = (hi - lo) * 0.08
  lo = lo < 0 ? lo - pad : lo
  hi += pad
  const x = (t: number) => L + ((t - t0) / (t1 - t0)) * (W - L - R)
  const y = (v: number) => TOP + ((hi - v) / (hi - lo)) * (H - TOP - BOTTOM)
  const zero = y(0)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto h-auto w-full max-w-[13rem]" role="img" aria-label={label} data-testid="motion-sketch" data-shape={shape} data-axis={sketch.axis}>
      {sections.map((b) => (
        <line key={b} x1={x(b)} x2={x(b)} y1={TOP - 4} y2={H - BOTTOM} stroke="var(--vec-axis)" strokeOpacity="0.5" strokeWidth="1" strokeDasharray="3 3" data-section="true" />
      ))}
      <line x1={L} x2={L} y1={H - BOTTOM} y2={4} stroke="var(--vec-axis)" strokeWidth="1.5" />
      <polygon points={`${L},${1} ${L - 3.5},${8} ${L + 3.5},${8}`} fill="var(--vec-axis)" />
      <line x1={L} x2={W - 4} y1={zero} y2={zero} stroke="var(--vec-axis)" strokeWidth="1.5" />
      <polygon points={`${W - 1},${zero} ${W - 8},${zero - 3.5} ${W - 8},${zero + 3.5}`} fill="var(--vec-axis)" />
      <text x={L - 6} y={12} fontSize="13" fontStyle="italic" textAnchor="end" fill="var(--vec-axis)" fontFamily="KaTeX_Math, serif">
        {sketch.axis}
      </text>
      <text x={W - 6} y={zero + (zero > H - 22 ? -6 : 14)} fontSize="13" fontStyle="italic" textAnchor="end" fill="var(--vec-axis)" fontFamily="KaTeX_Math, serif">
        t
      </text>
      {lines.map((pts, i) => (
        <polyline key={i} points={pts.map((q) => `${x(q.t).toFixed(1)},${y(q.y).toFixed(1)}`).join(' ')} fill="none" stroke="var(--vec-a)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </svg>
  )
}
