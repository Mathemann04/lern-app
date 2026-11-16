import { FIXED_POINTS, type Scale, type ThermoFigure, SCALES, convertTemp, tempText } from '../../engine/phys/thermo.ts'
import { ratToNumber } from '../../engine/rational.ts'

// Bild „drei Skalen“ (Physik, M10 Schritt 1a-2): Kelvin, Grad Celsius und Grad Fahrenheit nebeneinander, gleich hoch für
// dieselbe Temperatur. Festpunkte (absoluter Nullpunkt, Wasser gefriert und siedet) stehen auf jeder Skala; die Temperatur der
// Aufgabe ist eine Linie quer über alle drei. Auf der gefragten Skala steht ein Fragezeichen, bis die Frage beantwortet ist;
// bei einer Änderung zeigt eine Klammer den Abstand. So sieht man: Kelvin und Celsius sind nur verschoben, Fahrenheit hat
// kleinere Grade. Kein Abspielen nötig, darum auch bei „Bewegung reduzieren“ gleich.

const W = 320
const H = 250
const TOP = 34
const BOTTOM = 18
const X: Readonly<Record<Scale, number>> = { K: 28, C: 128, F: 228 }
const TITLE: Readonly<Record<Scale, string>> = { K: 'Kelvin', C: 'Celsius', F: 'Fahrenheit' }

export function ThermoScales({ figure, solved }: { figure: ThermoFigure; solved: boolean }) {
  const top = Math.max(400, ...figure.marks.map((m) => m.kelvin + 60))
  const y = (kelvin: number) => H - BOTTOM - (kelvin / top) * (H - TOP - BOTTOM)
  const visible = (s: Scale) => figure.shown.includes(s) || figure.asked === null || (s === figure.asked && solved && figure.reveal)
  const markYs = figure.marks.map((m) => y(m.kelvin))
  const fixed = FIXED_POINTS.map((p) => ({ name: p.name, y: y(ratToNumber(convertTemp(p.celsius, 'C', 'K'))), labels: Object.fromEntries(SCALES.map((s) => [s, tempText(convertTemp(p.celsius, 'C', s), s)])) as Record<Scale, string> }))
  // Festpunkte nahe einer Marke (oder der Beschriftung einer Änderung) ohne Beschriftung
  const spanMid = markYs.length === 2 ? (markYs[0] + markYs[1]) / 2 : null
  const crowded = (fy: number) => markYs.some((my) => fy > my - 30 && fy < my + 14) || (spanMid !== null && Math.abs(spanMid - fy) < 14)
  const label = `${figure.words}${solved && figure.asked && figure.reveal ? ` Lösung: ${figure.marks.length === 1 ? figure.marks[0].labels[figure.asked] : figure.span![figure.asked]}.` : ''}`
  return (
    <figure className="mx-auto w-full max-w-sm rounded-xl bg-zinc-50 px-2 py-3" data-testid="thermo-scales" data-asked={figure.asked ?? ''} data-solved={solved}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} className="h-auto w-full text-zinc-700">
        {SCALES.map((s) => (
          <g key={s} data-scale={s}>
            <text x={X[s]} y={14} fontSize="12" fontWeight="600" fill="currentColor">
              {TITLE[s]}
            </text>
            <line x1={X[s]} x2={X[s]} y1={TOP - 8} y2={H - BOTTOM} stroke="var(--vec-axis)" strokeWidth="2" strokeLinecap="round" />
            {fixed.map((f) => (
              <g key={f.name}>
                <line x1={X[s] - 4} x2={X[s] + 4} y1={f.y} y2={f.y} stroke="var(--vec-axis)" strokeWidth="1.5" />
                {!crowded(f.y) && (
                  <text x={X[s] + 7} y={f.y + 4} fontSize="11" className="fill-zinc-500">
                    {f.labels[s]}
                  </text>
                )}
              </g>
            ))}
          </g>
        ))}
        {figure.marks.map((m, i) => (
          <g key={i} data-mark={i}>
            <line x1={X.K - 6} x2={X.F + 70} y1={markYs[i]} y2={markYs[i]} stroke="var(--vec-a)" strokeWidth="1.5" strokeDasharray="5 4" />
            {SCALES.map((s) => (
              <g key={s}>
                <circle cx={X[s]} cy={markYs[i]} r="4" fill={visible(s) ? 'var(--vec-a)' : 'var(--surface)'} stroke="var(--vec-a)" strokeWidth="2" />
                {figure.marks.length === 1 && (visible(s) || s === figure.asked) && <MarkLabel x={X[s] + 8} y={markYs[i]} text={visible(s) ? m.labels[s] : '?'} asked={s === figure.asked} />}
              </g>
            ))}
          </g>
        ))}
        {figure.span && <Spans figure={figure} ys={markYs} visible={visible} />}
      </svg>
    </figure>
  )
}

// Wert neben der Skala, über der gestrichelten Linie; die gefragte Skala hebt ihn mit einem Rahmen hervor
function MarkLabel({ x, y, text, asked }: { x: number; y: number; text: string; asked: boolean }) {
  const width = 8 + text.length * 6.6
  return (
    <g data-label={text}>
      <rect x={x - 3} y={y - 21} width={width} height={17} rx="4" fill="var(--surface)" stroke={asked ? 'var(--vec-b)' : 'none'} strokeWidth="1.5" strokeDasharray={text === '?' ? '3 2' : undefined} />
      <text x={x + 1} y={y - 8} fontSize="12" fontWeight="600" fill="currentColor">
        {text}
      </text>
    </g>
  )
}

// Änderung: Klammer zwischen den beiden Marken mit dem Abstand je Skala
function Spans({ figure, ys, visible }: { figure: ThermoFigure; ys: readonly number[]; visible: (s: Scale) => boolean }) {
  const [a, b] = ys
  const lo = Math.min(a, b)
  const hi = Math.max(a, b)
  return (
    <>
      {SCALES.map((s) => {
        if (!visible(s) && s !== figure.asked) return null
        const x = X[s] + 14
        const text = visible(s) ? figure.span![s] : '?'
        return (
          <g key={s} data-span={s}>
            <path d={`M${x - 4} ${lo} H${x} V${hi} H${x - 4}`} fill="none" stroke={s === figure.asked ? 'var(--vec-b)' : 'var(--vec-a)'} strokeWidth="1.5" />
            <MarkLabel x={x + 6} y={(lo + hi) / 2 + 8} text={text} asked={s === figure.asked} />
          </g>
        )
      })}
    </>
  )
}
