import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Ladder, LadderFigure, LadderMistake } from '../../engine/logs/ladder.ts'
import { Formula } from '../Formula.tsx'
import { RichText } from '../RichText.tsx'
import { reducedMotion } from './graphAxes.ts'
import { type LadderMoment, ladderDuration, ladderMoment, ladderStart } from './ladderTimeline.ts'

// Bild „Hochzahlen-Leiter“ (M13 Schritt 5c-3c, Logarithmengesetze Stufe 1): eine Zahlengerade mit den Potenzen der Basis in
// gleichen Abständen; über der Linie die Zahl, darunter ihre Stelle (der Logarithmus). Je Logarithmus der Aufgabe eine Zeile mit
// einem Pfeil. „Aneinandersetzen“ streckt die Pfeile mit der Zahl davor (ein Minus dreht sie um) und setzt sie aneinander, dann
// wächst der Pfeil des Ganzen (violett). „Abzählen“ lässt jeden Pfeil Schritt für Schritt wachsen. „Typischen Fehler zeigen“ zeigt
// unter der Leiter richtig (grau) und falsch (rot) auf derselben Leiter. Reines HTML mit KaTeX, alles rechnet die Engine
// (engine/logs/ladder.ts), den Ablauf ui/draw/ladderTimeline.ts. Bei „Bewegung reduzieren“ gleich das Ende.

// Breite eines Abschnitts der Leiter; kurze Leitern werden breiter gezogen
const UNIT_EM = 2.7
const MIN_TRACK_EM = 13
const COLOR = { arrow: 'var(--vec-a)', total: 'var(--vec-r)', muted: 'var(--vec-muted)', bad: 'var(--vec-bad)' }

const BUTTON =
  'inline-flex min-h-11 items-center gap-2 rounded-xl border-2 px-4 font-medium shadow-[0_3px_0_var(--color-zinc-300)] active:translate-y-0.5 active:shadow-[0_1px_0_var(--color-zinc-300)]'

type Segment = { readonly from: number; readonly to: number; readonly tip: string | null; readonly color: string }
type Row = { readonly key: string; readonly kind: 'term' | 'total' | 'right' | 'wrong'; readonly label: ReactNode; readonly segments: readonly Segment[] }

// Setzt den Inhalt einmal (und beim Drehen des Handys) kleiner, bis er passt; nicht bei jedem Bild des Ablaufs
function useFit(content: unknown) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    const fit = () => {
      element.style.fontSize = ''
      const base = Number.parseFloat(getComputedStyle(element).fontSize)
      let size = base
      while (element.scrollWidth > element.clientWidth + 1 && size > base * 0.6) {
        size -= base * 0.05
        element.style.fontSize = `${size}px`
      }
    }
    fit()
    void document.fonts?.ready.then(fit)
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [content])
  return ref
}

const xOf = (l: Ladder, p: number) => `${((p - l.lo) / (l.hi - l.lo)) * 100}%`

function Arrow({ ladder, segment }: { ladder: Ladder; segment: Segment }) {
  const { from, to, color, tip } = segment
  const right = to >= from
  const visible = Math.abs(to - from) > 0.02
  return (
    <>
      <span className="absolute top-[70%] size-[0.4em] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ left: xOf(ladder, from), background: color }} />
      {visible && (
        <>
          <span
            className="absolute top-[70%] h-[0.2em] -translate-y-1/2 rounded-full"
            style={{ left: xOf(ladder, Math.min(from, to)), width: `${(Math.abs(to - from) / (ladder.hi - ladder.lo)) * 100}%`, background: color }}
            data-arrow
            data-from={from.toFixed(3)}
            data-to={to.toFixed(3)}
          />
          <svg
            viewBox="0 0 10 10"
            className={`absolute top-[70%] size-[0.75em] -translate-y-1/2 ${right ? '-translate-x-full' : ''}`}
            style={{ left: xOf(ladder, to) }}
            aria-hidden
          >
            <path d={right ? 'M0 0L10 5L0 10z' : 'M10 0L0 5L10 10z'} fill={color} />
          </svg>
        </>
      )}
      {tip !== null && visible && (
        <span className="absolute bottom-[42%] -translate-x-1/2 whitespace-nowrap text-[0.85em] leading-none" style={{ left: xOf(ladder, to), color }} data-tip>
          <Formula tex={tip} />
        </span>
      )}
    </>
  )
}

// Die Leiter mit ihren Zeilen: oben die Pfeile, dann die Zahlen über der Linie und die Stellen darunter
function Grid({ ladder, rows }: { ladder: Ladder; rows: readonly Row[] }) {
  const width = `${Math.max((ladder.hi - ladder.lo) * UNIT_EM, MIN_TRACK_EM)}em`
  const last = rows.length + 1
  return (
    <div className="grid w-max items-stretch" style={{ gridTemplateColumns: `max-content calc(${width} + 2.4em)` }}>
      {/* Sprossen der Leiter: an jeder ganzen Stelle eine senkrechte Linie bis zur Zahlengerade */}
      <div className="pointer-events-none relative mx-[1.2em]" style={{ gridColumn: 2, gridRow: `1 / ${last + 1}` }} aria-hidden>
        {ladder.ticks.map((t) => (
          <span key={t.pos} className={`absolute inset-y-0 w-px ${t.pos === 0 ? 'bg-zinc-400' : 'bg-zinc-200'}`} style={{ left: xOf(ladder, t.pos) }} />
        ))}
      </div>
      {rows.map((r, i) => (
        <div key={r.key} className="contents" data-row={r.kind}>
          <div className="flex h-[2.9em] items-center justify-end pr-[0.6em] text-[0.9em]" style={{ gridColumn: 1, gridRow: i + 1 }}>
            {r.label}
          </div>
          <div className="relative mx-[1.2em] h-[2.9em]" style={{ gridColumn: 2, gridRow: i + 1 }}>
            {r.segments.map((s, j) => (
              <Arrow key={j} ladder={ladder} segment={s} />
            ))}
          </div>
        </div>
      ))}
      <span className="flex items-end justify-end pr-[0.6em] pb-[0.2em] text-[0.8em] text-zinc-600" style={{ gridColumn: 1, gridRow: last }}>
        Zahl
      </span>
      <div className="relative mx-[1.2em] h-[2.2em]" style={{ gridColumn: 2, gridRow: last }}>
        {ladder.ticks.map((t) => (
          <span key={t.pos} className="absolute bottom-[0.2em] -translate-x-1/2 bg-surface px-[0.1em] text-[0.85em] leading-none" style={{ left: xOf(ladder, t.pos) }} data-tick={t.pos}>
            <Formula tex={t.latex} />
          </span>
        ))}
      </div>
      <span className="flex items-start justify-end pt-[0.25em] pr-[0.6em] text-[0.8em] text-zinc-600" style={{ gridColumn: 1, gridRow: last + 1 }}>
        Stelle
      </span>
      <div className="relative mx-[1.2em] h-[1.7em] border-t-2 border-zinc-500" style={{ gridColumn: 2, gridRow: last + 1 }} data-line="axis">
        {ladder.ticks.map((t) => (
          <span key={t.pos} className="absolute top-0 flex -translate-x-1/2 flex-col items-center text-[0.85em] leading-none text-zinc-600" style={{ left: xOf(ladder, t.pos) }}>
            <span className="h-[0.35em] w-0.5 bg-zinc-500" />
            <span className="mt-[0.15em]">
              <Formula tex={`${t.pos}`} />
            </span>
          </span>
        ))}
      </div>
    </div>
  )
}

// Name vor einer Zeile: beide Fassungen übereinander, damit die Breite beim Wechsel nicht springt
function RowLabel({ start, full, showFull }: { start: string; full: string; showFull: boolean }) {
  return (
    <span className="grid justify-items-end">
      <span className={`[grid-area:1/1] ${showFull ? 'invisible' : ''}`}>
        <Formula tex={start} />
      </span>
      <span className={`[grid-area:1/1] ${showFull ? '' : 'invisible'}`}>
        <Formula tex={full} />
      </span>
    </span>
  )
}

function LadderPanel({ ladder, index, moment, mistake }: { ladder: Ladder; index: number; moment: LadderMoment; mistake?: LadderMistake }) {
  const states = moment.rows[index]
  const total = moment.totals[index]
  const rows: Row[] = ladder.rows.map((r, i) => ({
    key: `r${i}`,
    kind: 'term',
    label: <RowLabel start={r.startLabel} full={r.label} showFull={states[i].full} />,
    segments: states[i].shown ? [{ from: states[i].from, to: states[i].to, tip: states[i].tip, color: COLOR.arrow }] : [],
  }))
  if (ladder.total) {
    rows.push({
      key: 'total',
      kind: 'total',
      label: <span className={`text-[0.9em] ${total ? '' : 'invisible'}`}>zusammen</span>,
      segments: total ? [{ from: 0, to: total.to, tip: moment.done ? ladder.total.tip : null, color: COLOR.total }] : [],
    })
  }
  const ref = useFit(ladder)
  return (
    <div className="space-y-1" data-ladder={ladder.key} data-mode={ladder.mode}>
      <RichText text={`Potenzen von $${ladder.baseLatex}$`} className="block text-sm font-medium text-zinc-700" inline />
      <div ref={ref} className="overflow-x-auto">
        <Grid ladder={ladder} rows={rows} />
      </div>
      <RichText text={moment.done ? ladder.endText : ladder.startText} className="block text-sm text-zinc-700" inline />
      {mistake && <MistakeBox ladder={ladder} mistake={mistake} />}
    </div>
  )
}

function MistakeBox({ ladder, mistake }: { ladder: Ladder; mistake: LadderMistake }) {
  const rows: Row[] = [
    { key: 'right', kind: 'right', label: <span className="text-[0.9em]">richtig</span>, segments: mistake.right.map((s) => ({ ...s, color: COLOR.muted })) },
    { key: 'wrong', kind: 'wrong', label: <span className="text-[0.9em]" style={{ color: COLOR.bad }}>falsch</span>, segments: mistake.wrong.map((s) => ({ ...s, color: COLOR.bad })) },
  ]
  const ref = useFit(mistake)
  return (
    <div className="space-y-1 rounded-xl border-2 px-3 py-2" style={{ borderColor: COLOR.bad }} data-testid="ladder-mistake" data-rule={mistake.rule}>
      <div className="overflow-x-auto font-medium" style={{ color: COLOR.bad }}>
        <Formula tex={mistake.wrongLatex} />
      </div>
      <div ref={ref} className="overflow-x-auto">
        <Grid ladder={ladder} rows={rows} />
      </div>
      <RichText text={mistake.text} className="block text-sm text-zinc-700" inline />
    </div>
  )
}

export function ExponentLadder({ figure }: { figure: LadderFigure }) {
  const [shown, setShown] = useState(figure)
  // null: Anfang, sonst Millisekunden seit dem Knopf (Infinity: Ende)
  const [ms, setMs] = useState<number | null>(null)
  const [showMistake, setShowMistake] = useState(false)
  const frame = useRef<number | null>(null)
  const stop = () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
    frame.current = null
  }
  // ein anderes Bild beginnt von vorn
  if (shown !== figure) {
    setShown(figure)
    setMs(null)
    setShowMistake(false)
  }
  // beim Verlassen und bei einem anderen Bild läuft nichts weiter
  useEffect(
    () => () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current)
      frame.current = null
    },
    [figure],
  )

  const duration = ladderDuration(figure)
  function play() {
    stop()
    if (reducedMotion()) {
      setMs(Infinity)
      return
    }
    const begin = performance.now()
    setMs(0)
    const tick = (now: number) => {
      const t = now - begin
      if (t >= duration) {
        frame.current = null
        setMs(Infinity)
        return
      }
      setMs(t)
      frame.current = requestAnimationFrame(tick)
    }
    frame.current = requestAnimationFrame(tick)
  }

  const moment = ms === null ? ladderStart(figure) : ladderMoment(figure, ms)
  const state = ms === null ? 'start' : ms === Infinity ? 'done' : 'run'
  const chain = figure.ladders.some((l) => l.mode === 'chain')
  return (
    <figure className="space-y-3 rounded-xl border border-zinc-200 bg-surface px-3 py-3" data-testid="exponent-ladder" data-state={state} aria-label="Hochzahlen-Leiter">
      <p className="text-sm text-zinc-600">Hochzahlen-Leiter</p>
      {figure.ladders.map((l, i) => (
        <div key={l.key} className={i > 0 ? 'border-t border-zinc-200 pt-3' : ''}>
          <LadderPanel ladder={l} index={i} moment={moment} mistake={showMistake && figure.mistake?.key === l.key ? figure.mistake : undefined} />
        </div>
      ))}
      <figcaption className="space-y-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <button type="button" onClick={play} className={`${BUTTON} border-zinc-300`}>
            <svg viewBox="0 0 12 12" className="size-3" aria-hidden>
              <path d="M2 1.2v9.6L10.4 6z" fill="currentColor" />
            </svg>
            {chain ? 'Aneinandersetzen' : 'Abzählen'}
          </button>
          {figure.mistake && (
            <button
              type="button"
              aria-pressed={showMistake}
              onClick={() => setShowMistake((v) => !v)}
              className={`${BUTTON} ${showMistake ? 'border-red-400 text-red-700' : 'border-zinc-300'}`}
            >
              {showMistake ? 'Fehler ausblenden' : 'Typischen Fehler zeigen'}
            </button>
          )}
        </div>
        <RichText text={figure.caption} className="block text-sm text-zinc-600 text-pretty" inline />
        {figure.dropped && <RichText text={figure.dropped} className="block text-sm text-zinc-600" inline />}
      </figcaption>
    </figure>
  )
}
