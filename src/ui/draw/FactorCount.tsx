import { useEffect, useRef, useState } from 'react'
import type { FactorFigure, FactorGroup, FactorMistake, FactorPanel } from '../../engine/powers/factorFigure.ts'
import { FitWidth } from '../FitWidth.tsx'
import { Formula } from '../Formula.tsx'
import { RichText } from '../RichText.tsx'
import { reducedMotion } from './graphAxes.ts'

// Bild „Faktoren zählen“ (M13 Schritt 5c-2c, Potenzgesetze): je Basis eine Tafel, oben die Kästchen des Zählers, unten die des
// Nenners, über bzw. unter jeder Reihe die Potenzen, aus denen die Kästchen stammen (orange: negative Hochzahl, die Kästchen stehen
// auf der anderen Seite). Die Kästchen stehen in Spalten, damit oben und unten Paare bilden. „Kürzen“ streicht Paar für Paar
// durch; was übrig bleibt, wird violett. „Typischen Fehler zeigen“ zeigt unter der passenden Tafel die falsche Zahl der Kästchen.
// Reines HTML mit KaTeX; alles rechnet die Engine (powers/factorFigure.ts). Bei „Bewegung reduzieren“ gleich das Ende.

const PAIR_MS = 380
const COLOR = { box: 'var(--vec-a)', rest: 'var(--vec-r)', moved: 'var(--vec-b)', muted: 'var(--vec-muted)', bad: 'var(--vec-bad)' }

const BUTTON =
  'inline-flex min-h-11 items-center gap-2 rounded-xl border-2 px-4 font-medium shadow-[0_3px_0_var(--color-zinc-300)] active:translate-y-0.5 active:shadow-[0_1px_0_var(--color-zinc-300)]'

function Box({ tex, cancelled, rest, kind }: { tex: string; cancelled: boolean; rest: boolean; kind: 'top' | 'bottom' }) {
  return (
    <span
      className={`relative flex h-[2em] items-center justify-center rounded-md border-2 bg-surface px-[0.3em] transition-opacity duration-300 motion-reduce:transition-none ${cancelled ? 'opacity-35' : ''}`}
      style={{ borderColor: rest ? COLOR.rest : COLOR.box }}
      data-box={kind}
      data-cancelled={cancelled ? 'true' : 'false'}
    >
      <Formula tex={tex} />
      {cancelled && (
        <svg className="pointer-events-none absolute inset-0 size-full" viewBox="0 0 10 10" preserveAspectRatio="none" aria-hidden>
          <line x1="1" y1="9" x2="9" y2="1" stroke={COLOR.muted} strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
        </svg>
      )}
    </span>
  )
}

// Name einer Gruppe mit Klammer zu ihren Kästchen hin (oben: Klammer darunter, unten: Klammer darüber)
function GroupLabel({ group, start, row, below }: { group: FactorGroup; start: number; row: number; below: boolean }) {
  const bracket = <span className={`mx-[0.3em] block h-[0.35em] border-x-2 border-zinc-400 ${below ? 'rounded-t border-t-2' : 'rounded-b border-b-2'}`} />
  return (
    <span
      className="flex min-w-0 flex-col text-center leading-tight"
      style={{ gridColumn: `${start} / span ${group.count}`, gridRow: row, ...(group.moved ? { color: COLOR.moved } : {}) }}
      data-group={group.moved ? 'moved' : 'plain'}
    >
      {below && bracket}
      <Formula tex={group.latex} />
      {!below && bracket}
    </span>
  )
}

function Panel({ panel, crossed, finished, mistake }: { panel: FactorPanel; crossed: number; finished: boolean; mistake?: FactorMistake }) {
  const cols = Math.max(panel.topCount, panel.bottomCount, 1)
  const hasBottom = panel.bottomCount > 0
  // Spalte, in der jede Gruppe beginnt (1-basiert wie im CSS-Raster)
  const starts = (groups: readonly FactorGroup[]) => groups.map((_, i) => 1 + groups.slice(0, i).reduce((s, g) => s + g.count, 0))
  const [topStarts, bottomStarts] = [starts(panel.top), starts(panel.bottom)]
  const boxes = (count: number, kind: 'top' | 'bottom', row: number) =>
    Array.from({ length: count }, (_, j) => (
      <span key={`${kind}${j}`} style={{ gridColumn: j + 1, gridRow: row }}>
        <Box tex={panel.boxLatex} kind={kind} cancelled={j < crossed} rest={finished && j >= panel.pairs} />
      </span>
    ))
  return (
    <div className="space-y-1" data-panel={panel.key} data-exponent={panel.exponent}>
      <RichText text={`Faktoren $${panel.nameLatex}$`} className="block text-sm font-medium text-zinc-700" inline />
      <FitWidth min={0.6}>
        <div className="grid w-max gap-x-[0.25em] gap-y-[0.2em] py-1" style={{ gridTemplateColumns: `repeat(${cols}, minmax(2em, 1fr))` }}>
          {panel.top.map((g, i) => (
            <GroupLabel key={`t${i}`} group={g} start={topStarts[i]} row={1} below={false} />
          ))}
          {panel.topCount === 0 ? (
            <span className="flex h-[2em] items-center justify-center" style={{ gridColumn: `1 / span ${cols}`, gridRow: 2 }}>
              <Formula tex="1" />
            </span>
          ) : (
            boxes(panel.topCount, 'top', 2)
          )}
          {hasBottom && (
            <>
              <span className="my-[0.15em] h-0.5 rounded-full bg-zinc-600" style={{ gridColumn: `1 / span ${cols}`, gridRow: 3 }} data-line="fraction" />
              {boxes(panel.bottomCount, 'bottom', 4)}
              {panel.bottom.map((g, i) => (
                <GroupLabel key={`b${i}`} group={g} start={bottomStarts[i]} row={5} below />
              ))}
            </>
          )}
        </div>
      </FitWidth>
      <RichText text={finished ? panel.endText : panel.startText} className="block text-sm text-zinc-700" inline />
      {panel.zeros.length > 0 && (
        <RichText text={`$${panel.zeros.join(', ')}$ ${panel.zeros.length === 1 ? 'hat' : 'haben'} keinen Faktor ${`$${panel.nameLatex}$`}: Hochzahl $0$ heißt $1$.`} className="block text-sm text-zinc-700" inline />
      )}
      {mistake && <MistakeRow mistake={mistake} />}
    </div>
  )
}

// Der Fehler als Reihe: so viele Kästchen, wie die falsche Rechnung ergibt; zu viele rot, fehlende rot gestrichelt
function MistakeRow({ mistake }: { mistake: FactorMistake }) {
  const [right, wrong] = [Math.abs(mistake.right), Math.abs(mistake.wrong)]
  const n = Math.max(right, wrong)
  const below = mistake.right < 0
  const row = (
    <span className="flex gap-[0.25em]">
      {Array.from({ length: n }, (_, j) => {
        const extra = j >= right
        const missing = j >= wrong
        return (
          <span
            key={j}
            className={`flex h-[2em] min-w-[2em] items-center justify-center rounded-md border-2 bg-surface px-[0.3em] ${missing ? 'border-dashed' : ''}`}
            style={{ borderColor: extra || missing ? COLOR.bad : COLOR.muted, ...(extra ? { color: COLOR.bad } : {}) }}
            data-box={extra ? 'extra' : missing ? 'missing' : 'mistake'}
          >
            {!missing && <Formula tex={mistake.boxLatex} />}
          </span>
        )
      })}
    </span>
  )
  return (
    <div className="space-y-1 rounded-xl border-2 px-3 py-2" style={{ borderColor: COLOR.bad }} data-testid="factor-mistake" data-rule={mistake.rule}>
      <FitWidth min={0.6} className="font-medium">
        <span style={{ color: COLOR.bad }}>
          <Formula tex={mistake.wrongLatex} />
        </span>
      </FitWidth>
      <FitWidth min={0.6}>
        <span className="inline-flex w-max flex-col items-stretch gap-[0.2em]">
          {below && (
            <>
              <span className="text-center">
                <Formula tex="1" />
              </span>
              <span className="h-0.5 rounded-full bg-zinc-600" />
            </>
          )}
          {row}
        </span>
      </FitWidth>
      <p className="text-sm text-zinc-700">{wrong > right ? 'Rot: zu viele Kästchen.' : 'Rot gestrichelt: Diese Kästchen fehlen.'}</p>
      <RichText text={mistake.text} className="block text-sm text-zinc-700" inline />
    </div>
  )
}

export function FactorCount({ figure }: { figure: FactorFigure }) {
  const total = figure.panels.reduce((s, p) => s + p.pairs, 0)
  const [shown, setShown] = useState(figure)
  const [crossed, setCrossed] = useState(0)
  const [running, setRunning] = useState(false)
  const [showMistake, setShowMistake] = useState(false)
  const timer = useRef<number | null>(null)
  const stop = () => {
    if (timer.current !== null) window.clearTimeout(timer.current)
    timer.current = null
  }
  // ein anderes Bild beginnt von vorn
  if (shown !== figure) {
    setShown(figure)
    setCrossed(0)
    setRunning(false)
    setShowMistake(false)
  }
  // beim Verlassen und bei einem anderen Bild läuft nichts weiter
  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current)
      timer.current = null
    },
    [figure],
  )

  function play() {
    stop()
    if (reducedMotion()) {
      setRunning(false)
      setCrossed(total)
      return
    }
    setCrossed(0)
    setRunning(true)
    let k = 0
    const tick = () => {
      k++
      setCrossed(k)
      if (k < total) timer.current = window.setTimeout(tick, PAIR_MS)
      else {
        timer.current = null
        setRunning(false)
      }
    }
    timer.current = window.setTimeout(tick, 250)
  }

  const state = total === 0 || (crossed >= total && !running) ? 'done' : running ? 'run' : 'start'
  // Paare vor jeder Tafel (gekürzt wird Tafel für Tafel)
  const offsets = figure.panels.map((_, i) => figure.panels.slice(0, i).reduce((s, p) => s + p.pairs, 0))
  return (
    <figure className="space-y-3 rounded-xl border border-zinc-200 bg-surface px-3 py-3" data-testid="factor-count" data-state={state} aria-label="Faktoren zählen">
      <p className="text-sm text-zinc-600">Faktoren zählen</p>
      {figure.panels.map((p, i) => {
        const here = Math.min(p.pairs, Math.max(0, crossed - offsets[i]))
        const finished = p.pairs === 0 || here >= p.pairs
        // mehrere Tafeln durch eine Linie getrennt
        return (
          <div key={p.key} className={i > 0 ? 'border-t border-zinc-200 pt-3' : ''}>
            <Panel panel={p} crossed={here} finished={finished} mistake={showMistake && figure.mistake?.key === p.key ? figure.mistake : undefined} />
          </div>
        )
      })}
      <figcaption className="space-y-2">
        {(total > 0 || figure.mistake) && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            {total > 0 && (
              <button type="button" onClick={play} className={`${BUTTON} border-zinc-300`}>
                <svg viewBox="0 0 12 12" className="size-3" aria-hidden>
                  <path d="M2 1.2v9.6L10.4 6z" fill="currentColor" />
                </svg>
                Kürzen
              </button>
            )}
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
        )}
        <RichText text={figure.caption} className="block text-sm text-zinc-600 text-pretty" inline />
        {figure.dropped && <RichText text={figure.dropped} className="block text-sm text-zinc-600" inline />}
      </figcaption>
    </figure>
  )
}
