import { HIGH_LIMIT, LAPS, SOFT_LIMIT, type Solder } from '../../engine/kon/soldering.ts'
import { TEXT } from './bendStyle.ts'
import { K, round } from './shapes.tsx'

// Schmelzbereiche von Loten auf einer Temperaturachse und Tragkraft je Überlappung (M15 Schritt 6); Zahlen aus der Engine
// (engine/kon/soldering.ts), gerundete Beispielwerte.

const [LEFT, RIGHT, W] = [14, 326, 340]

export function SoldersView({ solders, window, label }: { solders: readonly Solder[]; window: { readonly service: number; readonly melts: number } | null; label: string }) {
  const top = Math.max(1100, window ? window.melts + 60 : 0)
  const x = (t: number) => round(LEFT + ((RIGHT - LEFT) * t) / top)
  const head = 38
  const row = 38
  const foot = head + row * solders.length
  const ticks = top > 1100 ? [0, 300, 600, 900, 1200, 1500].filter((t) => t <= top) : [0, 200, 400, 600, 800, 1000]
  return (
    <svg viewBox={`0 0 ${W} ${foot + 34}`} className="mx-auto block h-auto w-full max-w-lg" role="img" aria-label={label} data-testid="kon-solders">
      {window ? (
        <>
          <rect x={x(window.service)} y={head - 8} width={round(x(window.melts) - x(window.service))} height={foot - head + 8} fill={K.c} opacity={0.14} />
          <path d={`M${x(window.service)} ${head - 8}V${foot}M${x(window.melts)} ${head - 8}V${foot}`} stroke={K.c} strokeWidth={2} />
          <text x={Math.max(LEFT, x(window.service) - 20)} y={12} fontSize={11.5} className={TEXT}>
            <tspan>Betrieb</tspan>
            <tspan x={Math.max(LEFT, x(window.service) - 20)} dy={13}>
              bis {window.service} °C
            </tspan>
          </text>
          <text x={Math.min(RIGHT + 8, x(window.melts) + 34)} y={12} fontSize={11.5} textAnchor="end" className={TEXT}>
            <tspan>Bauteil schmilzt</tspan>
            <tspan x={Math.min(RIGHT + 8, x(window.melts) + 34)} dy={13}>
              ab {window.melts} °C
            </tspan>
          </text>
        </>
      ) : (
        <>
          <path d={`M${x(SOFT_LIMIT)} 8V${foot}M${x(HIGH_LIMIT)} 8V${foot}`} stroke="var(--color-zinc-400)" strokeWidth={1.2} strokeDasharray="5 4" />
          <text fontSize={11.5} textAnchor="middle" className={TEXT}>
            <tspan x={x(SOFT_LIMIT / 2)} y={18}>
              weich
            </tspan>
            <tspan x={x((SOFT_LIMIT + HIGH_LIMIT) / 2)} y={18}>
              hart
            </tspan>
            <tspan x={x((HIGH_LIMIT + top) / 2)} y={12}>
              Hoch-
            </tspan>
            <tspan x={x((HIGH_LIMIT + top) / 2)} y={25}>
              temperatur
            </tspan>
          </text>
        </>
      )}
      {solders.map((s, i) => {
        const y = head + row * i
        const [a, b] = [x(s.solidus), x(s.liquidus)]
        // Name über dem Balken, auf der Seite mit mehr Platz
        const right = a > W * 0.55
        return (
          <g key={s.id} data-solder={s.id}>
            <path d={`M${LEFT} ${y + 24}H${RIGHT}`} stroke="var(--color-zinc-200)" strokeWidth={1} />
            <rect x={a} y={y + 17} width={Math.max(4, round(b - a))} height={14} rx={3} fill={K.solder} stroke={K.line} strokeWidth={1.2} />
            <text x={right ? b : a} y={y + 11} fontSize={12} textAnchor={right ? 'end' : 'start'} className={TEXT} stroke="var(--color-zinc-50)" strokeWidth={3} paintOrder="stroke">
              <tspan fontWeight={600}>{s.name}</tspan> {s.solidus} bis {s.liquidus} °C
            </text>
          </g>
        )
      })}
      <path d={`M${LEFT} ${foot}H${RIGHT}`} stroke={K.line} strokeWidth={1.4} />
      {ticks.map((t) => (
        <g key={t}>
          <path d={`M${x(t)} ${foot}v5`} stroke={K.line} strokeWidth={1.2} />
          <text x={x(t)} y={foot + 18} fontSize={11.5} textAnchor="middle" className={TEXT}>
            {t}
          </text>
        </g>
      ))}
      <text x={W - 2} y={foot + 32} fontSize={11.5} textAnchor="end" className={TEXT}>
        °C
      </text>
    </svg>
  )
}

export function LapsView({ forces, label }: { forces: readonly number[]; label: string }) {
  const top = Math.max(...forces)
  const [base, tall, col] = [140, 98, 76]
  return (
    <svg viewBox="0 0 320 178" className="mx-auto block h-auto w-full max-w-md" role="img" aria-label={label} data-testid="kon-laps">
      <text x={4} y={14} fontSize={12} className={TEXT}>
        Tragkraft
      </text>
      {forces.map((f, i) => {
        const h = round((tall * f) / top)
        const mid = 8 + col * i + col / 2
        return (
          <g key={LAPS[i]} data-lap={LAPS[i]}>
            <rect x={mid - 21} y={base - h} width={42} height={h} rx={3} fill={K.a} />
            <text x={mid} y={base - h - 6} fontSize={13} fontWeight={600} textAnchor="middle" className="fill-zinc-900">
              {String(f).replace('.', ',')} kN
            </text>
            <text x={mid} y={base + 16} fontSize={13} textAnchor="middle" className={TEXT}>
              {LAPS[i]} mm
            </text>
          </g>
        )
      })}
      <path d={`M4 ${base}H316`} stroke={K.line} strokeWidth={1.4} />
      <text x={160} y={base + 34} fontSize={12} textAnchor="middle" className={TEXT}>
        Länge der Überlappung
      </text>
    </svg>
  )
}
