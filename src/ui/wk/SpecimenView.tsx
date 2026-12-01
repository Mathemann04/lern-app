import type { SpecimenFigure, SpecimenShape, SpecimenSize } from '../../engine/wk/figures.ts'
import { sizeText } from '../../engine/wk/figures.ts'

// Probe für den Zugversuch (M5 Schritt 4b-1, Bild „wk-pr:…“ in engine/wk/figures.ts), schematisch und nicht maßstäblich: links die
// Probe von der Seite (Rundprobe mit Gewindeköpfen) bzw. von oben (Flachprobe mit Schulterköpfen), dazwischen der dünnere
// Prüfbereich mit zwei Marken der Messlänge L₀ und ihrem Maßpfeil; rechts der Querschnitt (Kreis mit d₀, Rechteck mit a₀ und b₀).
// Ohne Bewegung.

const W = 360
const ROW = 120
const CY = 48
// Probe von x 12 bis 262: Köpfe 44 breit, Übergänge 18, Prüfbereich dazwischen; Marken der Messlänge um die Mitte
const BODY = { x0: 12, x1: 262 }
const HEAD = 44
const SHOULDER = 18
const MID = (BODY.x0 + BODY.x1) / 2
const GAUGE = 52
const INSET_X = 308

type Geometry = { readonly head: number; readonly waist: number }
const GEOMETRY: Readonly<Record<SpecimenShape, Geometry>> = { rund: { head: 20, waist: 10 }, flach: { head: 25, waist: 13 } }

// Umriss der Probe: Köpfe, gerundete Übergänge, Prüfbereich
function outline(shape: SpecimenShape): string {
  const { head: h, waist: w } = GEOMETRY[shape]
  const [a, b] = [BODY.x0 + HEAD, BODY.x1 - HEAD]
  const [c, d] = [a + SHOULDER, b - SHOULDER]
  const top = `M${BODY.x0} ${CY - h} H${a} C${a + SHOULDER * 0.55} ${CY - h} ${c - SHOULDER * 0.45} ${CY - w} ${c} ${CY - w} H${d} C${d + SHOULDER * 0.45} ${CY - w} ${b - SHOULDER * 0.55} ${CY - h} ${b} ${CY - h} H${BODY.x1}`
  const bottom = `V${CY + h} H${b} C${b - SHOULDER * 0.55} ${CY + h} ${d + SHOULDER * 0.45} ${CY + w} ${d} ${CY + w} H${c} C${c - SHOULDER * 0.45} ${CY + w} ${a + SHOULDER * 0.55} ${CY + h} ${a} ${CY + h} H${BODY.x0} Z`
  return `${top} ${bottom}`
}

// Zeichen mit tiefgestellter Null und Wert: „L₀ = 50 mm“, „L₀ = ?“ oder nur „L₀“
function SizeLabel({ x, y, letter, value, anchor = 'middle', unit = 'mm' }: { x: number; y: number; letter: string; value: SpecimenSize; anchor?: 'start' | 'middle' | 'end'; unit?: string }) {
  const text = value === null ? '' : value === '?' ? ' = ?' : ` = ${sizeText(value)} ${unit}`
  return (
    <text x={x} y={y} fontSize={11.5} fontWeight={600} textAnchor={anchor} className={value === '?' ? 'fill-accent-700' : 'fill-zinc-800'} data-size={letter}>
      {letter}
      <tspan baselineShift="sub" fontSize={8.5}>
        0
      </tspan>
      {text}
    </text>
  )
}

const arrow = (x: number, y: number, dir: 1 | -1) => `M${x} ${y} l${6 * dir} -3 v6 Z`
const arrowV = (x: number, y: number, dir: 1 | -1) => `M${x} ${y} l-3 ${6 * dir} h6 Z`

function Specimen({ figure, shape, offset }: { figure: SpecimenFigure; shape: SpecimenShape; offset: number }) {
  const { head: h, waist: w } = GEOMETRY[shape]
  const [m1, m2] = [MID - GAUGE, MID + GAUGE]
  const dimY = CY + h + 14
  const threads = shape === 'rund' ? [BODY.x0, BODY.x1 - HEAD].flatMap((x) => Array.from({ length: 8 }, (_, i) => x + 4 + i * 5.2)) : []
  const named = figure.names
  return (
    <g transform={`translate(0 ${offset})`} data-shape={shape}>
      <path d={outline(shape)} className={shape === 'rund' ? 'fill-zinc-200 stroke-zinc-700' : 'fill-zinc-100 stroke-zinc-700'} strokeWidth={1.4} strokeLinejoin="round" />
      {threads.map((x) => (
        <line key={x} x1={x} x2={x + 3} y1={CY - h} y2={CY + h} className="stroke-zinc-400" strokeWidth={0.9} />
      ))}
      {shape === 'rund' && <line x1={BODY.x0 + HEAD} x2={BODY.x1 - HEAD} y1={CY} y2={CY} className="stroke-zinc-400" strokeWidth={0.8} strokeDasharray="6 2 1.5 2" />}
      {/* Marken der Messlänge und Maßpfeil darunter */}
      {[m1, m2].map((x) => (
        <g key={x}>
          <line x1={x} x2={x} y1={CY - w - 5} y2={CY + w + 5} stroke="var(--vec-b)" strokeWidth={2} data-gauge-mark="" />
          <line x1={x} x2={x} y1={CY + w + 5} y2={dimY + 4} className="stroke-zinc-500" strokeWidth={0.9} />
        </g>
      ))}
      <line x1={m1 + 5} x2={m2 - 5} y1={dimY} y2={dimY} className="stroke-zinc-700" strokeWidth={1.1} />
      <path d={`${arrow(m1, dimY, 1)} ${arrow(m2, dimY, -1)}`} className="fill-zinc-700" />
      <SizeLabel x={MID} y={dimY + 15} letter="L" value={figure.l0} />
      {named && (
        <g fontSize={10.5} className="fill-zinc-700" textAnchor="middle">
          <text x={BODY.x0 + HEAD / 2} y={CY - h - 6}>
            {shape === 'rund' ? 'Gewindekopf' : 'Schulterkopf'}
          </text>
          <text x={MID} y={CY - w - 10}>
            Prüfbereich
          </text>
          <text x={BODY.x1 - HEAD / 2} y={CY - h - 6}>
            {shape === 'rund' ? 'Gewindekopf' : 'Schulterkopf'}
          </text>
        </g>
      )}
      {/* Querschnitt */}
      <text x={INSET_X} y={CY - 30} fontSize={10.5} textAnchor="middle" className="fill-zinc-700">
        Querschnitt
      </text>
      {shape === 'rund' ? (
        <g>
          <circle cx={INSET_X} cy={CY} r={16} className="fill-zinc-200 stroke-zinc-700" strokeWidth={1.4} />
          <line x1={INSET_X - 10} x2={INSET_X + 10} y1={CY} y2={CY} className="stroke-zinc-700" strokeWidth={1.1} />
          <path d={`${arrow(INSET_X - 16, CY, 1)} ${arrow(INSET_X + 16, CY, -1)}`} className="fill-zinc-700" />
          <SizeLabel x={INSET_X} y={CY + 32} letter="d" value={figure.d0} />
        </g>
      ) : (
        <g>
          <rect x={INSET_X - 6} y={CY - 18} width={12} height={36} className="fill-zinc-100 stroke-zinc-700" strokeWidth={1.4} />
          {/* b₀ senkrecht links, a₀ waagrecht unten */}
          <line x1={INSET_X - 16} x2={INSET_X - 16} y1={CY - 12} y2={CY + 12} className="stroke-zinc-700" strokeWidth={1.1} />
          <path d={`${arrowV(INSET_X - 16, CY - 18, 1)} ${arrowV(INSET_X - 16, CY + 18, -1)}`} className="fill-zinc-700" />
          <text x={INSET_X - 22} y={CY + 4} fontSize={11.5} fontWeight={600} textAnchor="end" className="fill-zinc-800">
            b
            <tspan baselineShift="sub" fontSize={8.5}>
              0
            </tspan>
          </text>
          <text x={INSET_X + 12} y={CY + 4} fontSize={11.5} fontWeight={600} textAnchor="start" className="fill-zinc-800">
            a
            <tspan baselineShift="sub" fontSize={8.5}>
              0
            </tspan>
          </text>
          {/* Werte darunter nur, wenn es welche gibt (die Zeichen stehen schon am Rechteck) */}
          {figure.a0 !== null && <SizeLabel x={INSET_X} y={CY + 33} letter="a" value={figure.a0} />}
          {figure.b0 !== null && <SizeLabel x={INSET_X} y={CY + (figure.a0 !== null ? 47 : 33)} letter="b" value={figure.b0} />}
        </g>
      )}
    </g>
  )
}

export function SpecimenView({ figure }: { figure: SpecimenFigure }) {
  const height = ROW * figure.shapes.length
  return (
    <div className="space-y-2" data-testid="specimen-figure" data-shapes={figure.shapes.join(' ')}>
      <svg viewBox={`0 0 ${W} ${height}`} role="img" aria-label={figure.description} className="mx-auto block h-auto w-full max-w-md">
        {figure.shapes.map((shape, i) => (
          <Specimen key={shape} figure={figure} shape={shape} offset={i * ROW + 10} />
        ))}
      </svg>
    </div>
  )
}
