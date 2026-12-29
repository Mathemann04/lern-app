import type { ReactNode } from 'react'
import { type SpotTap, type TapShape, SpotMark, TapLayer } from '../guided/SpotTap.tsx'

// Gezeichnete Stellen (engine/kon/designSpots.ts), eine einzelne oder vier nummerierte Kacheln zum Antippen. Zeichenfläche je Stelle 120 × 96.

const [W, H] = [120, 96]

export function SpotTile({ children, label, testId }: { children: ReactNode; label: string; testId: string }) {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto block h-auto w-full max-w-52" role="img" aria-label={label} data-testid={testId}>
      {children}
    </svg>
  )
}

export function SpotTiles({ tiles, label, tap, testId }: { tiles: readonly { readonly id: string; readonly drawing: ReactNode }[]; label: string; tap?: SpotTap; testId: string }) {
  const [gapX, gapY] = [W + 26, H + 26]
  const at = (i: number) => ({ x: 13 + gapX * (i % 2), y: 15 + gapY * Math.floor(i / 2) })
  const shapes = tiles.map((_, i): TapShape => {
    const { x, y } = at(i)
    return { spot: String(i + 1), d: `M${x - 10} ${y - 11}H${x + W + 10}V${y + H + 10}H${x - 10}Z` }
  })
  return (
    <svg viewBox={`0 0 ${2 * gapX} ${2 * gapY}`} className="mx-auto block h-auto w-full max-w-md" role="img" aria-label={label} data-testid={testId}>
      <path d={`M${gapX} 6V${2 * gapY - 6}M6 ${gapY}H${2 * gapX - 6}`} stroke="var(--color-zinc-300)" strokeWidth={1} />
      {tap && <TapLayer shapes={shapes} tap={tap} part="under" />}
      {tiles.map((t, i) => (
        <g key={i} transform={`translate(${at(i).x} ${at(i).y})`} data-joint={t.id}>
          {t.drawing}
        </g>
      ))}
      {tap && <TapLayer shapes={shapes} tap={tap} part="over" />}
      {tiles.map((_, i) => (
        <SpotMark key={i} x={at(i).x + 1} y={at(i).y + 1} spot={String(i + 1)} tap={tap} />
      ))}
    </svg>
  )
}
