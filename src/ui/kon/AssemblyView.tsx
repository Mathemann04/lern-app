import type { ReactNode } from 'react'
import { type Bracket, holesOf, LAGEN } from '../../engine/kon/assembly.ts'
import { MARK_SHORT, PART_NAME, type Station } from '../../engine/kon/assemblyFigures.ts'
import { CHAIN_LINKS, LINK_MEANS, LINK_NAME } from '../../engine/kon/errorChains.ts'
import { euroTex, pieceTex, withUnit } from '../../engine/kon/format.ts'
import { type Design, type PlanRow, assemblyCents } from '../../engine/kon/joining.ts'
import { rat, ratDiv } from '../../engine/rational.ts'
import { type SpotTap, type TapShape, SpotMark, TapLayer } from '../guided/SpotTap.tsx'
import { RichText } from '../RichText.tsx'
import { Arrow } from './parts.tsx'
import { Scene } from './plateParts.tsx'
import { K, round, useCoat } from './shapes.tsx'

// Montagegerecht gestalten (M15 Schritt 3a): Halter, Baugruppe, Tabellen für Arbeitsplan und Bauweisen, die drei Bauweisen in Bildern und die
// Fehlerkette. Daten aus engine/kon/ (assembly.ts, joining.ts, errorChains.ts).

// ---------------------------------------------------------------- Halter

// Halter von vorn: Fuß mit zwei Schrauben, darauf ein Steg; Ursprung unten in der Mitte, 1 mm = 1 Einheit
function BracketShape({ b, scale = 1 }: { b: Bracket; scale?: number }) {
  const half = (b.distance * scale) / 2
  const [foot, h] = [half + 10, b.height * scale]
  const s = b.screw * scale
  return (
    <g>
      <path d={`M${-foot} 0V-8H-7V${-h}H7V-8H${foot}V0Z`} fill={K.model} stroke={K.line} strokeWidth={1.4} strokeLinejoin="round" />
      {[-half, half].map((x) => (
        <g key={x} fill={K.metal} stroke={K.line} strokeWidth={1.1}>
          <rect x={round(x - s / 2)} y={-8} width={round(s)} height={17} />
          <rect x={round(x - s * 0.85)} y={-12.5} width={round(s * 1.7)} height={4.8} rx={1} />
        </g>
      ))}
    </g>
  )
}

// Maß zwischen den Schrauben und Höhe; Schrift in Einheiten des Bilds
function BracketSizes({ b, scale = 1, font }: { b: Bracket; scale?: number; font: number }) {
  const half = (b.distance * scale) / 2
  return (
    <g className="fill-zinc-800" fontSize={font} fontWeight={600} textAnchor="middle">
      <path d={`M${-half} 11.5V18M${half} 11.5V18M${-half} 14.8H${half}`} stroke={K.line} strokeWidth={1} fill="none" />
      <text y={20 + font * 0.85}>
        {b.distance} mm, M{b.screw}
      </text>
      <text y={-b.height * scale - 6}>{b.height} mm hoch</text>
    </g>
  )
}

export function BracketsView({ brackets, label }: { brackets: readonly Bracket[]; label: string }) {
  const columns = brackets.length === 3 ? 3 : 2
  const wide = columns === 3
  const [w, h] = [wide ? 124 : 150, 132]
  const rows = Math.ceil(brackets.length / columns)
  return (
    <svg viewBox={`0 0 ${w * columns} ${h * rows}`} className={`mx-auto block h-auto w-full ${wide ? 'max-w-xl' : 'max-w-md'}`} role="img" aria-label={label} data-testid="kon-brackets">
      {brackets.map((b, i) => (
        <g key={i} transform={`translate(${w * (i % columns) + w / 2} ${h * Math.floor(i / columns) + 92})`}>
          <BracketShape b={b} />
          <BracketSizes b={b} font={wide ? 13.5 : 12.5} />
          <SpotMark x={-w / 2 + 13} y={wide ? -11 : -79} spot={String(i + 1)} />
        </g>
      ))}
    </svg>
  )
}

// ---------------------------------------------------------------- Baugruppe aus vier Teilen

export function StationsView({ stations, label, tap }: { stations: readonly Station[]; label: string; tap?: SpotTap }) {
  const coat = useCoat()
  const [w, h] = [184, 178]
  const at = (i: number) => ({ x: w * (i % 2), y: h * Math.floor(i / 2) })
  const shapes = stations.map((_, i): TapShape => {
    const { x, y } = at(i)
    return { spot: String(i + 1), d: `M${x + 4} ${y + 4}h${w - 8}v${h - 8}h${8 - w}Z` }
  })
  return (
    <svg viewBox={`0 0 ${2 * w} ${2 * h}`} className="mx-auto block h-auto w-full max-w-lg" role="img" aria-label={label} data-testid="kon-stations">
      {coat.defs}
      {tap && <TapLayer shapes={shapes} tap={tap} part="under" />}
      {stations.map((s, i) => (
        <g key={i} transform={`translate(${at(i).x} ${at(i).y})`} data-part={s.name}>
          <rect x={4} y={4} width={w - 8} height={h - 8} rx={8} fill="none" stroke="var(--color-zinc-300)" strokeWidth={1} />
          {'plate' in s ? (
            <g transform={`translate(${w / 2} 74) scale(1.02)`}>
              <Scene holes={holesOf(s.plate)} pose={LAGEN[0]} look="plain" isRound={s.plate.pattern.round} mark={s.plate.mark} collar={s.plate.collar} threads={false} coat={coat.fill} />
            </g>
          ) : (
            s.pair.map((b, k) => (
              <g key={k} transform={`translate(${k === 0 ? 48 : 136} 98)`}>
                <BracketShape b={b} scale={0.85} />
                <BracketSizes b={b} scale={0.85} font={11.5} />
              </g>
            ))
          )}
          <g textAnchor="middle">
            <text x={w / 2} y={h - 27} fontSize={14} fontWeight={700} className="fill-zinc-900">
              {PART_NAME[s.name]}
            </text>
            <text x={w / 2} y={h - 12} fontSize={11.5} className="fill-zinc-700">
              {'plate' in s ? MARK_SHORT[s.plate.mark] : 'jeder an seinem Platz'}
            </text>
          </g>
        </g>
      ))}
      {tap && <TapLayer shapes={shapes} tap={tap} part="over" />}
      {stations.map((_, i) => (
        <SpotMark key={i} x={at(i).x + 17} y={at(i).y + 17} spot={String(i + 1)} tap={tap} />
      ))}
    </svg>
  )
}

// ---------------------------------------------------------------- Tabellen

const HEAD = 'px-1.5 py-2 text-right align-bottom font-medium text-zinc-600'
const CELL = 'px-1.5 py-2.5 text-right whitespace-nowrap'

export function WorkplanTable({ rows, label }: { rows: readonly PlanRow[]; label: string }) {
  return (
    <table className="mx-auto w-full max-w-md text-sm" aria-label={label} data-testid="workplan">
      <thead>
        <tr className="border-b border-zinc-300">
          <th scope="col" className="py-2 pr-1.5 text-left align-bottom font-medium text-zinc-600">
            Vorgang
          </th>
          <th scope="col" className={HEAD}>
            Anzahl
          </th>
          <th scope="col" className={HEAD}>
            Zeit je Vorgang
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.operation.id} className="border-b border-zinc-200 last:border-0">
            <th scope="row" className="py-2.5 pr-1.5 text-left font-medium text-pretty">
              {r.operation.name}
            </th>
            <td className={CELL}>
              <RichText inline text={`$${r.count}$`} />
            </td>
            <td className={CELL}>
              <RichText inline text={withUnit(r.seconds, 's')} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export function DesignsTable({ split, whole, wage, euros, label }: { split: Design; whole: Design; wage: number; euros: boolean; label: string }) {
  const mount = (d: Design) => (euros ? pieceTex(ratDiv(assemblyCents(d, wage), rat(100))) : withUnit(d.seconds, 's'))
  const rows: readonly (readonly [string, (d: Design) => string])[] = [
    ['Teile je Stück', (d) => pieceTex(rat(d.parts, 100))],
    [euros ? 'Montage je Stück' : 'Montagezeit je Stück', mount],
    ['Zusätzliches Werkzeug, einmalig', (d) => (d.tool === 0 ? 'keins' : euroTex(d.tool))],
  ]
  return (
    <table className="mx-auto w-full max-w-md text-sm" aria-label={label} data-testid="designs">
      <thead>
        <tr className="border-b border-zinc-300">
          <td />
          <th scope="col" className={`${HEAD} font-semibold text-zinc-900`}>
            mehrere Teile
          </th>
          <th scope="col" className={`${HEAD} font-semibold text-zinc-900`}>
            ein Teil
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([name, of]) => (
          <tr key={name} className="border-b border-zinc-200 last:border-0">
            <th scope="row" className="py-2.5 pr-1.5 text-left font-medium text-pretty text-zinc-700">
              {name}
            </th>
            {[split, whole].map((d, i) => (
              <td key={i} className={CELL}>
                <RichText inline text={of(d)} />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

// ---------------------------------------------------------------- Drei Bauweisen

const part = (color: string) => ({ fill: color, stroke: K.line, strokeWidth: 1.4, strokeLinejoin: 'round' as const })
const BUILDS: readonly { readonly name: string; readonly text: string; readonly picture: ReactNode }[] = [
  {
    name: 'Integralbauweise',
    text: 'Aus mehreren Teilen wird eins.',
    picture: (
      <>
        <rect x={6} y={46} width={44} height={11} {...part(K.a)} />
        <rect x={6} y={16} width={11} height={27} {...part(K.b)} />
        <rect x={39} y={16} width={11} height={27} {...part(K.c)} />
        <Arrow from={{ x: 62, y: 38 }} to={{ x: 82, y: 38 }} width={2.2} head={7} />
        <path d="M94 18H105V46H127V18H138V57H94Z" {...part(K.a)} />
      </>
    ),
  },
  {
    name: 'Differentialbauweise',
    text: 'Ein Teil wird nach Aufgaben zerlegt, jedes mit seinem Werkstoff.',
    picture: (
      <>
        <path d="M8 14H48V28H34V62H22V28H8Z" {...part(K.a)} />
        <Arrow from={{ x: 62, y: 38 }} to={{ x: 82, y: 38 }} width={2.2} head={7} />
        <path d="M96 10H136V24H96Z" {...part(K.metal)} />
        <rect x={110} y={30} width={12} height={34} rx={2} {...part(K.b)} />
      </>
    ),
  },
  {
    name: 'Baukasten',
    text: 'Aus wenigen Grundteilen entstehen viele Ausführungen.',
    picture: (
      <>
        <rect x={10} y={16} width={36} height={12} {...part(K.a)} />
        <rect x={10} y={42} width={16} height={12} {...part(K.b)} />
        <rect x={32} y={42} width={12} height={12} {...part(K.c)} />
        <Arrow from={{ x: 56, y: 38 }} to={{ x: 74, y: 38 }} width={2.2} head={7} />
        <g>
          <rect x={84} y={24} width={26} height={8} {...part(K.a)} />
          <rect x={84} y={14} width={11} height={8} {...part(K.b)} />
          <rect x={117} y={24} width={26} height={8} {...part(K.a)} />
          <rect x={134} y={14} width={8} height={8} {...part(K.c)} />
          <rect x={84} y={56} width={26} height={8} {...part(K.a)} />
          <rect x={84} y={46} width={26} height={8} {...part(K.a)} />
          <rect x={117} y={56} width={26} height={8} {...part(K.a)} />
          <rect x={117} y={46} width={11} height={8} {...part(K.b)} />
          <rect x={134} y={46} width={8} height={8} {...part(K.c)} />
        </g>
      </>
    ),
  },
]

export function BuildsView({ label }: { label: string }) {
  return (
    <div role="group" aria-label={label} className="@container" data-testid="kon-builds">
      <div className="grid gap-2 @xl:grid-cols-3">
        {BUILDS.map((b) => (
          <section key={b.name} className="grid grid-cols-[9.5rem_1fr] items-center gap-3 rounded-xl border border-zinc-200 bg-surface p-2.5 @xl:grid-cols-1 @xl:content-start">
            <svg viewBox="0 4 150 68" className="block h-auto w-full max-w-52 @xl:mx-auto" aria-hidden>
              {b.picture}
            </svg>
            <div>
              <p className="text-sm font-semibold hyphens-auto">{b.name}</p>
              <p className="text-sm text-pretty text-zinc-600">{b.text}</p>
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- Fehlerkette

export function ChainView({ label }: { label: string }) {
  return (
    <ol aria-label={label} className="mx-auto max-w-md space-y-1" data-testid="kon-chain">
      {CHAIN_LINKS.map((l, i) => (
        <li key={l}>
          {i > 0 && (
            <svg viewBox="0 0 20 18" className="mx-auto block h-4 w-5" aria-hidden>
              <Arrow from={{ x: 10, y: 1 }} to={{ x: 10, y: 17 }} width={2.2} head={7} />
            </svg>
          )}
          <div className={`rounded-xl border bg-surface px-3 py-2 ${i === 0 ? 'border-accent-600' : 'border-zinc-200'}`}>
            <p className="font-semibold">{LINK_NAME[l]}</p>
            <p className="text-sm text-pretty text-zinc-600">{LINK_MEANS[l]}</p>
          </div>
        </li>
      ))}
    </ol>
  )
}
