import { type CentreForm, CENTRE_FORMS } from '../../engine/kon/centre.ts'
import { type SpotTap, type TapShape, SpotMark, TapLayer } from '../guided/SpotTap.tsx'
import { Arrow } from './parts.tsx'
import { K } from './shapes.tsx'

// Zentrierbohrungen (M15 Schritt 3b): Formen R, A, B, C im Schnitt (Stirnfläche rechts) und eine Welle zwischen zwei Spitzen. Lauffläche
// farbig, damit man sieht, worauf die Spitze sitzt.

const DARK = { stroke: K.line, strokeWidth: 1.5, strokeLinejoin: 'round' as const }
// halber Umriss der Bohrung von innen (links) nach außen: kleine Bohrung d₁, Kegel 60°, davor je nach Form die Senkung
const HALF: Readonly<Record<CentreForm, { readonly run: string; readonly tail: string; readonly endY: number }>> = {
  R: { run: 'M46 8Q62 9.5 84 24', tail: '', endY: 24 },
  A: { run: 'M46 8L84 30', tail: '', endY: 30 },
  B: { run: 'M46 8L70 22', tail: 'L84 34', endY: 34 },
  C: { run: 'M46 8L70 22', tail: 'V31L84 35', endY: 35 },
}

function CentreHole({ form }: { form: CentreForm }) {
  const h = HALF[form]
  const outline = `M16 0L20 8H46${h.run.replace(/^M46 8/, '')}${h.tail}`
  return (
    <g>
      <path d="M0 -44H84V44H0Z" fill={K.metal} {...DARK} />
      {[1, -1].map((s) => (
        <g key={s} transform={`scale(1 ${s})`}>
          <path d={`${outline}V0Z`} fill="var(--surface)" />
          <path d={outline} fill="none" {...DARK} />
          <path d={h.run} fill="none" stroke={K.b} strokeWidth={3.4} strokeLinecap="round" />
          <path d={`M84 ${h.endY}V44`} fill="none" {...DARK} />
        </g>
      ))}
      <path d="M0 -44C-6 -30 6 -14 0 0C-6 14 6 30 0 44" fill="none" stroke={K.line} strokeWidth={1} />
      <path d="M-6 0H96" stroke={K.line} strokeWidth={0.9} strokeDasharray="9 3 2 3" />
    </g>
  )
}

export const CentreView = ({ form, label }: { form: CentreForm; label: string }) => (
  <svg viewBox="-8 -50 108 100" className="mx-auto block h-auto w-full max-w-52" role="img" aria-label={label} data-testid="kon-centre" data-form={form}>
    <CentreHole form={form} />
  </svg>
)

export function CentresView({ numbers, label, tap }: { numbers: boolean; label: string; tap?: SpotTap }) {
  const at = (i: number) => ({ x: 14 + 132 * (i % 2), y: 60 + 128 * Math.floor(i / 2) })
  const shapes = CENTRE_FORMS.map((_, i): TapShape => ({ spot: String(i + 1), d: `M${at(i).x - 10} ${at(i).y - 56}h124v118h-124Z` }))
  return (
    <svg viewBox="0 0 270 256" className="mx-auto block h-auto w-full max-w-sm" role="img" aria-label={label} data-testid="kon-centres">
      {tap && <TapLayer shapes={shapes} tap={tap} part="under" />}
      {CENTRE_FORMS.map((f, i) => (
        <g key={f.id} transform={`translate(${at(i).x} ${at(i).y})`}>
          <CentreHole form={f.id} />
          {!numbers && (
            <text x={42} y={60} textAnchor="middle" fontSize={13} fontWeight={600} className="fill-zinc-900">
              {f.name}
            </text>
          )}
        </g>
      ))}
      {tap && <TapLayer shapes={shapes} tap={tap} part="over" />}
      {numbers && CENTRE_FORMS.map((f, i) => <SpotMark key={f.id} x={at(i).x + 2} y={at(i).y - 42} spot={String(i + 1)} tap={tap} />)}
    </svg>
  )
}

// Welle zwischen zwei Spitzen: Gewicht nach unten, je die Hälfte an jeder Spitze (open: ohne es zu sagen), dazu der Druck des Meißels
export function CentreLoadView({ open, label }: { open: boolean; label: string }) {
  const tip = (s: 1 | -1) => <path d={`M${s * 122} 0L${s * 140} -10H${s * 164}V10H${s * 140}Z`} fill={K.box} {...DARK} />
  return (
    <svg viewBox="-168 -58 336 124" className="mx-auto block h-auto w-full max-w-md" role="img" aria-label={label} data-testid="kon-centreload">
      <path d="M-134 -20H-52V-30H34V-20H134V20H34V30H-52V20H-134Z" fill={K.metal} {...DARK} />
      {([1, -1] as const).map((s) => (
        <g key={s}>
          <path d={`M${s * 134} -9L${s * 118} 0L${s * 134} 9Z`} fill="var(--surface)" {...DARK} strokeWidth={1.1} />
          {tip(s)}
          <Arrow from={{ x: s * 150, y: 44 }} to={{ x: s * 150, y: 14 }} color={K.move} width={2.4} head={7} />
        </g>
      ))}
      <path d="M-118 0H118" stroke={K.line} strokeWidth={0.9} strokeDasharray="9 3 2 3" />
      <Arrow from={{ x: -9, y: 2 }} to={{ x: -9, y: 50 }} color={K.b} width={2.8} head={8} />
      <path d="M84 -21L78 -38H94V-34Z" fill={K.wait} {...DARK} strokeWidth={1.1} />
      <Arrow from={{ x: 64, y: -52 }} to={{ x: 64, y: -22 }} color={K.wait} width={2.4} head={7} />
      <g fontSize={11.5} className="fill-zinc-900">
        <text x={0} y={52}>
          Gewicht
        </text>
        <text x={57} y={-42} textAnchor="end">
          Kraft des Meißels
        </text>
        {([1, -1] as const).map((s) => (
          <text key={s} x={s * 166} y={60} textAnchor={s > 0 ? 'end' : 'start'}>
            {open ? 'Spitze' : 'halbes Gewicht'}
          </text>
        ))}
      </g>
    </svg>
  )
}
