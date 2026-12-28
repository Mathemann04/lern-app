import { euroTex, numberTex } from '../../engine/kon/format.ts'
import { type Effect, GOALS, GOAL_NAME, type Goal, type Option } from '../../engine/kon/selection.ts'
import { RichText } from '../RichText.tsx'

// Verfahren vergleichen und das Dreieck aus Zeit, Kosten und Qualität (M15 Schritt 1b), Daten aus engine/kon/selection.ts

export function OptionsTable({ rows, tolerance, label }: { rows: readonly Option[]; tolerance: boolean; label: string }) {
  const head = 'px-1.5 py-2 text-right align-bottom font-medium text-zinc-600'
  const cell = 'px-1.5 py-2.5 text-right whitespace-nowrap'
  return (
    <table className="mx-auto w-full max-w-lg text-sm" aria-label={label} data-testid="options-table">
      <thead>
        <tr className="border-b border-zinc-300">
          <th scope="col" className="py-2 pr-1.5 text-left align-bottom font-medium text-zinc-600">
            Verfahren
          </th>
          {tolerance && (
            <th scope="col" className={head}>
              genau auf
            </th>
          )}
          <th scope="col" className={head}>
            Werkzeug einmalig
          </th>
          <th scope="col" className={head}>
            je Stück
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.name} className="border-b border-zinc-200 last:border-0">
            <th scope="row" className="py-2.5 pr-1.5 text-left font-semibold hyphens-auto text-pretty">
              {r.name}
            </th>
            {tolerance && (
              <td className={cell}>
                <RichText text={`$\\pm${numberTex(r.tolerance)}\\,\\text{mm}$`} />
              </td>
            )}
            <td className={cell}>
              <RichText text={euroTex(r.setup)} />
            </td>
            <td className={cell}>
              <RichText text={euroTex(r.unit)} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

const CORNER: Readonly<Record<Goal, { readonly x: number; readonly y: number }>> = { zeit: { x: 160, y: 34 }, kosten: { x: 62, y: 158 }, qualitaet: { x: 258, y: 158 } }
const SAID: Readonly<Record<string, { readonly text: string; readonly box: string; readonly ink: string }>> = {
  '1': { text: 'besser', box: 'fill-green-100 stroke-green-700', ink: 'fill-green-700' },
  '0': { text: 'gleich', box: 'fill-surface stroke-zinc-400', ink: 'fill-zinc-600' },
  '-1': { text: 'schlechter', box: 'fill-red-100 stroke-red-700', ink: 'fill-red-700' },
}
// Zeichen neben dem Wort, damit die Farbe nicht allein trägt
const SIGN: Readonly<Record<string, string>> = { '1': 'M0 5V-5M-4 -1L0 -5L4 -1', '0': 'M-4 -2.5H4M-4 2.5H4', '-1': 'M0 -5V5M-4 1L0 5L4 1' }

export function TriangleView({ effects, label }: { effects: Readonly<Record<Goal, Effect>> | null; label: string }) {
  const [a, b, c] = GOALS.map((g) => CORNER[g])
  return (
    <svg viewBox="0 0 320 196" className="mx-auto block h-auto w-full max-w-80" role="img" aria-label={label} data-testid="triangle">
      <path d={`M${a.x} ${a.y}L${b.x} ${b.y}L${c.x} ${c.y}Z`} fill="var(--accent-600)" fillOpacity={0.08} stroke="var(--color-zinc-400)" strokeWidth={2} strokeLinejoin="round" />
      {!effects && (
        <text x={160} y={112} textAnchor="middle" fontSize={13} className="fill-zinc-700">
          <tspan x={160}>Zieht man an einer Ecke,</tspan>
          <tspan x={160} dy={17}>
            geben die anderen nach.
          </tspan>
        </text>
      )}
      {GOALS.map((g) => {
        const { x, y } = CORNER[g]
        const e = effects ? SAID[String(effects[g])] : null
        return (
          <g key={g} data-goal={g} data-effect={effects?.[g]}>
            <rect x={x - 54} y={y - 24} width={108} height={e ? 50 : 40} rx={12} className={e ? e.box : 'fill-surface stroke-accent-600'} strokeWidth={1.8} />
            <text x={x} y={e ? y - 4 : y + 1} textAnchor="middle" fontSize={15} fontWeight={700} className="fill-zinc-900">
              {GOAL_NAME[g]}
            </text>
            {e && (
              <>
                <path d={SIGN[String(effects![g])]} transform={`translate(${x - 40} ${y + 12})`} fill="none" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" className={e.ink.replace('fill-', 'stroke-')} />
                <text x={x + 5} y={y + 16.5} textAnchor="middle" fontSize={13} fontWeight={600} className={e.ink}>
                  {e.text}
                </text>
              </>
            )}
          </g>
        )
      })}
    </svg>
  )
}
