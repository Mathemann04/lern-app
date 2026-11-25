import { useId } from 'react'
import type { StructureFigure } from '../../engine/wk/figures.ts'
import type { Phase } from '../../engine/wk/phaseDiagram.ts'
import { type Fill, type P2, type Structure, grainLayout, layerScales, mixtureGrains, precipitateDots, scaled } from '../../engine/wk/structure.ts'

// Gefüge im Kreis (M5 Schritt 3b-1): Körner aus engine/wk/structure.ts, je Korn die Schichten von außen nach innen übermalt
// (innen liegt oben). Phasen der linken Seite (α, A) in --vec-a, der rechten (β, B) in --vec-c wie beim Hebel; Schmelze in
// der Farbe des Gebiets wie im Zustandsdiagramm; das Eutektikum als Streifen beider Phasen, je Korn (Kolonie) anders
// gedreht; Ausscheidungen als Punkte. Mit labels stehen die Namen der Bestandteile im Kreis. Ohne Bewegung.

const LEFT = new Set(['alpha', 'A'])
const colorOf = (p: Phase) => (LEFT.has(p.id) ? 'var(--vec-a)' : 'var(--vec-c)')
// Namen höchstens so weit vom Mittelpunkt (Anteil des Radius)
const LABEL_MAX = 0.78

type Props = { readonly structure: Structure; readonly layout: number; readonly cx: number; readonly cy: number; readonly r: number; readonly labels?: boolean }

export function StructureDisc({ structure, layout: variant, cx, cy, r, labels = false }: Props) {
  const uid = useId().replace(/:/g, '')
  const layout = grainLayout(variant)
  const at = (p: P2) => ({ x: cx + p.x * r, y: cy + p.y * r })
  const path = (poly: readonly P2[]) => `M${poly.map((p) => `${at(p).x.toFixed(2)} ${at(p).y.toFixed(2)}`).join(' L')} Z`
  const scales = layerScales(structure)
  const period = Math.max(3, 0.12 * r)
  const eutectic = structure.layers.find((l) => l.fill.kind === 'eutectic')?.fill
  const fillOf = (f: Fill, grain: number) =>
    f.kind === 'melt' ? { className: 'fill-accent-100' } : f.kind === 'eutectic' ? { fill: `url(#${uid}-e${grain})` } : { fill: colorOf(f.phase), fillOpacity: 0.32 }
  const outer = structure.layers.at(-1)
  const outerSolid = structure.mixture !== null || outer?.fill.kind === 'phase'
  const mix = structure.mixture ? mixtureGrains(layout, structure.mixture.shares[1]) : null
  const dots = precipitateDots(layout, structure)
  // Namen: Kern am Keim des größten Korns, äußere Schichten in der Mitte ihres Rings in Richtung der weitesten Ecke
  const names: { text: string; p: P2 }[] = []
  if (labels) {
    const order = [...layout.grains.keys()].sort((a, b) => layout.grains[b].area - layout.grains[a].area)
    if (mix && structure.mixture) {
      for (const side of [false, true]) {
        const g = order.find((i) => mix[i] === side)
        if (g !== undefined) names.push({ text: structure.mixture.phases[side ? 1 : 0].symbol, p: layout.grains[g].seed })
      }
    } else {
      structure.layers.forEach((l, j) => {
        const g = layout.grains[order[j % order.length]]
        const far = g.poly.reduce((a, b) => (Math.hypot(b.x - g.seed.x, b.y - g.seed.y) > Math.hypot(a.x - g.seed.x, a.y - g.seed.y) ? b : a))
        const k = j === 0 ? 0 : (scales[j - 1] + scales[j]) / 2
        const text = l.fill.kind === 'melt' ? 'S' : l.fill.kind === 'eutectic' ? 'E' : l.fill.phase.symbol
        const p = { x: g.seed.x + k * 0.92 * (far.x - g.seed.x), y: g.seed.y + k * 0.92 * (far.y - g.seed.y) }
        // nicht über den Rand des Kreises hinaus
        const out = Math.hypot(p.x, p.y) / LABEL_MAX
        names.push({ text, p: out > 1 ? { x: p.x / out, y: p.y / out } : p })
      })
    }
  }
  return (
    <g data-structure="" data-layers={structure.layers.map((l) => (l.fill.kind === 'phase' ? l.fill.phase.id : l.fill.kind)).join(' ')}>
      {eutectic?.kind === 'eutectic' && (
        <defs>
          {layout.grains.map((_, i) => (
            <pattern key={i} id={`${uid}-e${i}`} width={period} height={period} patternUnits="userSpaceOnUse" patternTransform={`rotate(${(i * 53 + variant * 29) % 180})`}>
              <rect width={period} height={period} fill={colorOf(eutectic.left)} fillOpacity={0.3} />
              <rect width={period * eutectic.ratio} height={period} fill={colorOf(eutectic.right)} fillOpacity={0.85} />
            </pattern>
          ))}
        </defs>
      )}
      <circle cx={cx} cy={cy} r={r} fill="var(--surface)" />
      {/* äußerste Schicht in einem Stück (sonst sähe man Nähte zwischen den Körnern); das Eutektikum je Korn anders gedreht */}
      {!mix && outer && outer.fill.kind !== 'eutectic' && <circle cx={cx} cy={cy} r={r} {...fillOf(outer.fill, 0)} data-layer={structure.layers.length - 1} />}
      {layout.grains.map((g, i) => (
        <g key={i}>
          {mix && structure.mixture ? (
            <path d={path(g.poly)} fill={colorOf(structure.mixture.phases[mix[i] ? 1 : 0])} fillOpacity={0.32} />
          ) : (
            // von außen nach innen: die inneren Schichten liegen oben, jede auf eigenem Grund (die Farben sind durchscheinend)
            structure.layers
              .map((l, j) => ({ l, j }))
              .filter(({ l, j }) => j < structure.layers.length - 1 || l.fill.kind === 'eutectic')
              .reverse()
              .map(({ l, j }) => (
                <g key={j}>
                  <path d={path(scaled(g, scales[j]))} fill="var(--surface)" />
                  <path
                    d={path(scaled(g, scales[j]))}
                    {...fillOf(l.fill, i)}
                    stroke={l.fill.kind === 'phase' && j < structure.layers.length - 1 ? colorOf(l.fill.phase) : 'none'}
                    strokeWidth={0.9}
                    data-layer={j}
                  />
                </g>
              ))
          )}
          {outerSolid && <path d={path(g.poly)} fill="none" className="stroke-zinc-500" strokeWidth={0.9} />}
        </g>
      ))}
      {dots.map((dot, i) => (
        <circle key={i} cx={at(dot.at).x} cy={at(dot.at).y} r={Math.max(0.6, dot.r * r)} fill={colorOf(structure.precipitates!.phase)} data-dot="" />
      ))}
      <circle cx={cx} cy={cy} r={r} fill="none" className="stroke-zinc-500" strokeWidth={1.3} />
      {names.map((n, i) => (
        <text
          key={i}
          x={at(n.p).x}
          y={at(n.p).y}
          fontSize={Math.max(10, 0.2 * r)}
          fontWeight={700}
          textAnchor="middle"
          dominantBaseline="central"
          className="fill-zinc-800"
          stroke="var(--surface)"
          strokeWidth={3}
          paintOrder="stroke"
          data-name={n.text}
        >
          {n.text}
        </text>
      ))}
    </g>
  )
}

// Einzelnes Gefüge („wk-gf:…“) für Lernkarten, Ergebnisse und als Antwort zum Wählen
export function StructureView({ figure, size = 'card' }: { figure: StructureFigure; size?: 'card' | 'choice' }) {
  const box = 130
  return (
    <svg
      viewBox={`0 0 ${box} ${box}`}
      role="img"
      aria-label={figure.description}
      className={size === 'card' ? 'mx-auto block h-auto w-full max-w-[13rem]' : 'mx-auto block h-auto w-full max-w-[10rem]'}
      data-testid="structure-figure"
    >
      <StructureDisc structure={figure.structure} layout={figure.layout} cx={box / 2} cy={box / 2} r={box / 2 - 3} labels />
    </svg>
  )
}
