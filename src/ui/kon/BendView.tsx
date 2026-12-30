import { useEffect, useRef, useState } from 'react'
import { type Grain, type Profile, fibreLength, bendLines, flatLength, innerLegs, tableDeduction } from '../../engine/kon/bending.ts'
import { type Point, bandOf, bentStrip, boxOf, drawn, formOf, legLines, outlineOf, singleBend } from '../../engine/kon/bendShape.ts'
import { BEND_ZONES, type BendZone } from '../../engine/kon/bendFigures.ts'
import { ratToNumber } from '../../engine/rational.ts'
import { reducedMotion } from '../draw/graphAxes.ts'
import { type SpotTap, type TapShape, SpotMark, TapLayer } from '../guided/SpotTap.tsx'
import { EDGE, SHEET, TEXT } from './bendStyle.ts'
import { K, pathOf, round } from './shapes.tsx'

// Gebogenes Blech (M15 Schritt 5): Zonen des Bogens, Walzrichtung, Profile mit Maßen, Zuschnitt und Abwickeln. Formen aus
// engine/kon/bendShape.ts, gerechnet aus bending.ts; Dicke und Radius sind deutlicher gezeichnet als im Maßstab.

const comma = (x: number, digits = 1) => String(Math.round(x * 10 ** digits) / 10 ** digits).replace('.', ',')

// ---------------------------------------------------------------- Zonen des Bogens

export function BendZoneView({ numbers, label, tap }: { numbers: boolean; label: string; tap?: SpotTap }) {
  const [s, r] = [54, 34]
  const strip = singleBend(90, r, s, 86, 74)
  const arc = { mid: strip.mid.slice(strip.bend[0], strip.bend[1] + 1), headings: strip.headings.slice(strip.bend[0], strip.bend[1] + 1) }
  const limits: Record<Exclude<BendZone, 'schenkel'>, [number, number]> = { aussen: [-s / 2, -10], kern: [-10, 10], innen: [10, s / 2] }
  const leg: Point[] = [
    { x: -80, y: -s / 2 },
    { x: -14, y: -s / 2 },
    { x: -14, y: s / 2 },
    { x: -80, y: s / 2 },
  ]
  // Mitte des Bogens in Richtung 45°, dort stehen die Nummern
  const centre = { x: 0, y: -(r + s / 2) }
  const at = (R: number, deg = 45) => ({ x: round(centre.x + R * Math.cos((deg * Math.PI) / 180)), y: round(centre.y + R * Math.sin((deg * Math.PI) / 180)) })
  const spots: Record<BendZone, Point> = { aussen: at(r + s - 9), kern: at(r + s / 2), innen: at(r + 9), schenkel: { x: -46, y: 0 } }
  const shapes: TapShape[] = BEND_ZONES.map((z, i) => ({ spot: String(i + 1), d: z.id === 'schenkel' ? pathOf(leg) : pathOf(bandOf(arc, ...limits[z.id])) }))
  const curve = (R: number, from: number, to: number, sweep: number) => {
    const [a, b] = [at(R, from), at(R, to)]
    return `M${a.x} ${a.y}A${R} ${R} 0 0 ${sweep} ${b.x} ${b.y}`
  }
  return (
    <svg viewBox="-96 -146 226 186" className="mx-auto block h-auto w-full max-w-72" role="img" aria-label={label} data-testid="bend-zones">
      <path d={pathOf(bandOf(strip, s / 2, -s / 2))} {...SHEET} />
      {!numbers && (
        <>
          <path d={pathOf(bandOf(arc, ...limits.aussen))} fill={K.b} opacity={0.6} />
          <path d={pathOf(bandOf(arc, ...limits.innen))} fill={K.a} opacity={0.6} />
        </>
      )}
      {tap && <TapLayer shapes={shapes} tap={tap} part="under" />}
      <path d={pathOf(bandOf(arc, -10, 10))} fill="none" stroke={K.line} strokeWidth={1} strokeDasharray="4 3" />
      <path d={pathOf(bandOf(strip, s / 2, -s / 2))} fill="none" {...EDGE} />
      {numbers ? (
        <>
          {tap && <TapLayer shapes={shapes} tap={tap} part="over" />}
          {BEND_ZONES.map((z, i) => (
            <SpotMark key={z.id} x={spots[z.id].x} y={spots[z.id].y} spot={String(i + 1)} tap={tap} />
          ))}
        </>
      ) : (
        <g fontSize={11}>
          {/* Doppelpfeil außen (gedehnt), Pfeile gegeneinander innen (gestaucht) */}
          <path d={curve(r + s + 8, 72, 18, 0)} fill="none" stroke={K.b} strokeWidth={2.2} />
          {[
            { p: at(r + s + 8, 72), deg: 72 + 90 },
            { p: at(r + s + 8, 18), deg: 18 - 90 },
          ].map(({ p, deg }) => (
            <path key={deg} d="M0 0L-7 -4V4Z" fill={K.b} transform={`translate(${p.x} ${p.y}) rotate(${deg})`} />
          ))}
          {[
            { p: at(r - 8, 50), deg: 50 - 90 },
            { p: at(r - 8, 40), deg: 40 + 90 },
          ].map(({ p, deg }) => (
            <path key={deg} d="M0 0L-7 -4V4ZM-6 0H-16" fill={K.a} stroke={K.a} strokeWidth={1.4} transform={`translate(${p.x} ${p.y}) rotate(${deg})`} />
          ))}
          <text y={-6} className={TEXT}>
            <tspan x={74} dy={24}>außen</tspan>
            <tspan x={74} dy={12}>gedehnt</tspan>
          </text>
          <text x={-14} y={-62} textAnchor="end" className={TEXT}>
            innen gestaucht
          </text>
          <text x={-78} y={4} className={TEXT}>
            Mitte elastisch
          </text>
          <path d="M4 0H34" stroke={K.line} strokeWidth={1} />
        </g>
      )}
    </svg>
  )
}

// ---------------------------------------------------------------- Walzrichtung

const CRACKS = [-44, -30, -13, 4, 19, 37]
export function GrainView({ grain, cracked, label }: { grain: Grain | 'ab' | 'ba'; cracked: boolean; label: string }) {
  const two = grain === 'ab' || grain === 'ba'
  const across = grain === 'quer'
  const FOLD = { stroke: K.b, strokeWidth: 2.4, strokeDasharray: '7 4' }
  return (
    <svg viewBox="0 0 220 142" className="mx-auto block h-auto w-full max-w-72" role="img" aria-label={label} data-testid="grain" data-grain={grain}>
      {two ? <path d="M16 26H150V76H204V114H16Z" {...SHEET} /> : <rect x={16} y={26} width={188} height={88} {...SHEET} />}
      {Array.from({ length: 10 }, (_, i) => (
        <path key={i} d={`M${20 + ((i * 17) % 23)} ${32 + i * 8.4}h${(two && i < 6 ? 84 : 128) + ((i * 29) % 24)}`} stroke={K.line} strokeWidth={0.8} opacity={0.55} />
      ))}
      <path d="M62 13H150M150 13l-7 -4v8ZM62 13l7 -4v8Z" stroke={K.line} fill={K.line} strokeWidth={1.4} />
      <text x={16} y={16} fontSize={11} className={TEXT}>
        Walzen
      </text>
      {two ? (
        <>
          {/* ausgeklinkte Ecke, damit sich beide Kanten biegen lassen */}
          <path d="M150 70V122M8 76H156" {...FOLD} />
          <text x={156} y={132} fontSize={13} fontWeight={700} className={TEXT}>
            {grain === 'ab' ? 'A' : 'B'}
          </text>
          <text x={4} y={70} fontSize={13} fontWeight={700} className={TEXT}>
            {grain === 'ab' ? 'B' : 'A'}
          </text>
        </>
      ) : (
        <>
          <path d={across ? 'M110 18V122' : 'M8 70H212'} {...FOLD} />
          {cracked && CRACKS.map((c) => <path key={c} d={across ? `M107 ${70 + c * 0.9}l4 3l-3 3l4 4` : `M${110 + c * 1.9} 66l4 3l-1 4l5 3`} fill="none" stroke="var(--color-red-600)" strokeWidth={2} />)}
          <text x={across ? 116 : 204} y={136} fontSize={11} textAnchor={across ? 'start' : 'end'} className={TEXT}>
            Biegekante
          </text>
          <path d={across ? 'M112 122V132' : 'M172 74V126'} stroke={K.b} strokeWidth={1} />
        </>
      )}
    </svg>
  )
}

// ---------------------------------------------------------------- Profil im Schnitt

const add = (p: Point, heading: number, l: number): Point => ({ x: p.x + l * Math.cos((heading * Math.PI) / 180), y: p.y - l * Math.sin((heading * Math.PI) / 180) })

export function ProfileView({ profile, dims, label }: { profile: Profile; dims: 'aussen' | 'innen' | 'leer'; label: string }) {
  const start = formOf(profile.turns)!.start
  // erst mit Maßstab 1 messen, dann so groß wie möglich zeichnen
  const raw = boxOf(bentStrip(profile, 1, start).mid)
  const scale = Math.min(170 / raw.w, 120 / raw.h, 4)
  const p = drawn(profile, scale)
  const strip = bentStrip(p, 1, start)
  const outline = outlineOf(strip)
  const box = boxOf(outline)
  const mid = { x: box.x + box.w / 2, y: box.y + box.h / 2 }
  const inner = dims === 'innen'
  const values = inner ? innerLegs(profile) : profile.legs
  const lines = dims === 'leer' ? [] : legLines(p, start, inner)
  const pad = dims === 'leer' ? 8 : 36
  // seitlich mehr Platz: Dort stehen die Zahlen neben der Maßlinie
  const padX = dims === 'aussen' ? 50 : pad
  return (
    <svg viewBox={`${round(box.x - padX)} ${round(box.y - pad)} ${round(box.w + 2 * padX)} ${round(box.h + 2 * pad)}`} className={`mx-auto block h-auto w-full ${dims === 'leer' ? 'max-h-32 max-w-44' : 'max-h-56 max-w-80'}`} role="img" aria-label={label} data-testid="profile">
      <path d={pathOf(outline)} {...SHEET} />
      {lines.map((l, i) => {
        const m = { x: (l.from.x + l.to.x) / 2, y: (l.from.y + l.to.y) / 2 }
        const [prev, next] = [p.turns[i - 1], p.turns[i]]
        // Seite der Maßlinie: außen am Bogen, bei einem S-Schlag die Seite vom Bild weg; Innenmaße gegenüber
        const single = prev === undefined || next === undefined || prev === next
        const probe = add(m, l.heading - 90, 4)
        const away = Math.hypot(probe.x - mid.x, probe.y - mid.y) >= Math.hypot(m.x - mid.x, m.y - mid.y) ? 1 : -1
        // beim S-Schlag rückt die Maßlinie über das Ende eines Randes am Profil hinaus, damit sie ihn nicht schneidet
        const flange = single
          ? undefined
          : [
              { end: i === 1, turn: prev, l: lines[0] },
              { end: i === lines.length - 2, turn: next, l: lines[lines.length - 1] },
            ]
              .filter((x) => x.end)
              .map((x) => ({ side: -x.turn, reach: Math.hypot(x.l.to.x - x.l.from.x, x.l.to.y - x.l.from.y) }))
              .sort((x, y) => x.reach - y.reach)[0]
        const right = (single ? (prev ?? next) : (flange?.side ?? away)) * (inner ? -1 : 1)
        const gap = p.s / 2 + 13 + (flange?.reach ?? 0)
        const [a, b] = [add(l.from, l.heading - 90 * right, gap), add(l.to, l.heading - 90 * right, gap)]
        const [a0, b0] = [add(l.from, l.heading - 90 * right, inner ? p.s / 2 + 2 : 3), add(l.to, l.heading - 90 * right, inner ? p.s / 2 + 2 : 3)]
        const upright = Math.abs(Math.sin((l.heading * Math.PI) / 180)) > 0.5
        const text = add({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, l.heading - 90 * right, upright ? 5 : 9)
        const leftSide = Math.cos(((l.heading - 90 * right) * Math.PI) / 180) < -0.5
        const back = ((l.heading % 360) + 360) % 360
        return (
          <g key={i} data-dim={values[i]}>
            <path d={`M${round(a0.x)} ${round(a0.y)}L${round(a.x)} ${round(a.y)}M${round(b0.x)} ${round(b0.y)}L${round(b.x)} ${round(b.y)}`} stroke={K.line} strokeWidth={0.7} />
            <path d={`M${round(a.x)} ${round(a.y)}L${round(b.x)} ${round(b.y)}`} stroke={K.line} strokeWidth={1} />
            {[
              { q: a, deg: -back + 180 },
              { q: b, deg: -back },
            ].map(({ q, deg }, k) => (
              <path key={k} d="M0 0L-6 -2.4V2.4Z" fill={K.line} transform={`translate(${round(q.x)} ${round(q.y)}) rotate(${deg})`} />
            ))}
            <text x={round(text.x)} y={round(text.y) + 4} fontSize={12.5} textAnchor={upright ? (leftSide ? 'end' : 'start') : 'middle'} className={TEXT}>
              {comma(values[i])}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

// ---------------------------------------------------------------- Zuschnitt mit Biegelinien

export function FlatView({ profile, label }: { profile: Profile; label: string }) {
  const total = fibreLength(profile)
  const scale = 260 / total
  // liegen zwei Biegelinien dicht beieinander, rückt die zweite Beschriftung eine Zeile tiefer
  const rows: number[] = []
  bendLines(profile).forEach((x, i, all) => rows.push(i > 0 && rows[i - 1] === 0 && (x - all[i - 1]) * scale < 38 ? 1 : 0))
  return (
    <svg viewBox={`0 0 280 ${rows.includes(1) ? 121 : 108}`} className="mx-auto block h-auto w-full max-w-md" role="img" aria-label={label} data-testid="flat">
      <rect x={10} y={34} width={260} height={52} {...SHEET} />
      {bendLines(profile).map((x, i) => {
        const at = round(10 + x * scale)
        const up = profile.turns[i] > 0
        return (
          <g key={i}>
            <path d={`M${at} 28V92`} stroke={up ? K.b : K.a} strokeWidth={2.2} strokeDasharray="6 4" />
            <path d={up ? `M${at} 4l5 8h-3v7h-4v-7h-3Z` : `M${at} 19l5 -8h-3v-7h-4v7h-3Z`} fill={up ? K.b : K.a} />
            <text x={at} y={104 + 13 * rows[i]} fontSize={11} textAnchor="middle" className={TEXT}>
              {up ? 'hoch' : 'runter'}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

// ---------------------------------------------------------------- Abwickeln

const RUN_MS = 1800
const ease = (p: number) => p * p * (3 - 2 * p)

export function UnfoldView({ profile, label }: { profile: Profile; label: string }) {
  // open: 1 fertig gebogen, 0 flach
  const [open, setOpen] = useState(1)
  const [going, setGoing] = useState(false)
  const frame = useRef<number | null>(null)
  useEffect(
    () => () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current)
    },
    [],
  )
  const flat = open === 0
  function run() {
    const goal = open > 0.5 ? 0 : 1
    if (reducedMotion()) return setOpen(goal)
    const [began, from] = [performance.now(), open]
    const tick = (time: number) => {
      const p = Math.min(1, (time - began) / RUN_MS)
      setOpen(p >= 1 ? goal : from + (goal - from) * ease(p))
      if (p < 1) frame.current = requestAnimationFrame(tick)
      else setGoing(false)
    }
    setGoing(true)
    frame.current = requestAnimationFrame(tick)
  }

  const sum = profile.legs.reduce((a, b) => a + b, 0)
  const scale = 288 / sum
  const p = drawn(profile, scale)
  const start = formOf(profile.turns)!.start
  // Der Steg bleibt beim Öffnen ungefähr waagerecht: Drehung der ersten Biegungen bis zum mittleren Schenkel ausgleichen
  const base = Math.floor(profile.legs.length / 2)
  const before = profile.turns.slice(0, base).reduce<number>((a, t) => a + t, 0) * 90
  const strip = bentStrip(p, open, start + before * (1 - open))
  const box = boxOf(outlineOf(strip))
  const full = boxOf(outlineOf(bentStrip(p, 1, start)))
  const height = Math.max(full.h, 40) + 16
  const dx = 160 - (box.x + box.w / 2)
  const dy = height - 6 - (box.y + box.h)
  const flatPx = fibreLength(p)
  const v = tableDeduction(profile.r, profile.s)
  const length = ratToNumber(flatLength(profile.legs, profile.turns.length, v))
  const barY = height + 34
  return (
    <div className="space-y-3" data-testid="unfold" data-open={round(open)} data-running={going}>
      <svg viewBox={`0 0 320 ${round(height + 66)}`} className="mx-auto block h-auto w-full max-w-lg" role="img" aria-label={label}>
        <path d={pathOf(outlineOf(strip).map((q) => ({ x: q.x + dx, y: q.y + dy })))} {...SHEET} />
        {/* Vergleich: Außenmaße aneinandergelegt und der flache Zuschnitt */}
        {profile.legs.map((l, i) => {
          const x = 16 + profile.legs.slice(0, i).reduce((a, b) => a + b, 0) * scale
          return (
            <g key={i}>
              <rect x={round(x)} y={barY - 14} width={round(l * scale)} height={14} fill={i % 2 ? K.c : K.a} opacity={0.55} stroke={K.line} strokeWidth={0.8} />
              {l * scale > 18 && (
                <text x={round(x + (l * scale) / 2)} y={barY - 3.5} fontSize={10.5} textAnchor="middle" className="fill-zinc-900">
                  {comma(l)}
                </text>
              )}
            </g>
          )
        })}
        <text x={16} y={barY - 19} fontSize={11} className={TEXT}>
          Außenmaße zusammen: {comma(sum)} mm
        </text>
        {flat && (
          <>
            <rect x={16} y={barY + 4} width={round(flatPx)} height={10} {...SHEET} strokeWidth={0.8} />
            <path d={`M${round(16 + flatPx)} ${barY + 9}H${round(16 + sum * scale)}`} stroke={K.b} strokeWidth={4} />
            <text x={16} y={barY + 27} fontSize={11} className={TEXT}>
              Zuschnitt: {comma(length)} mm
            </text>
          </>
        )}
      </svg>
      <button type="button" className="min-h-11 w-full rounded-xl bg-accent-600 px-4 font-medium text-on-accent hover:bg-accent-700 disabled:opacity-60" onClick={run} disabled={going}>
        {open > 0.5 && !going ? 'Abwickeln' : going ? 'Läuft …' : 'Wieder biegen'}
      </button>
      <p className="min-h-10 px-1 text-sm text-pretty text-zinc-700" aria-live="polite">
        {flat ? `Der Zuschnitt ist ${comma(sum - length)} mm kürzer als alle Außenmaße zusammen: An jeder Ecke zählen die Außenmaße das Blech doppelt.` : 'Wickle das Teil ab und vergleiche seine Länge mit den Außenmaßen.'}
      </p>
    </div>
  )
}
