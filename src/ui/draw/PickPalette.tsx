import type { ReactNode } from 'react'
import type { PickChoice, PickGroup, PickOption } from '../../engine/check/freeTask.ts'
import { RichText } from '../RichText.tsx'

// Erst wählen (M11 Schritt 2d-2b, docs/PLAN-M11.md; allgemein gebaut): je Gruppe (Stelle) eine Reihe Kacheln, genau eine wählbar
// (wie Antworten, aber je Stelle). Kacheln mit kleinem Bild und Wort; die Bilder der Mechanik zeigen Lager und Verbindungen schlicht
// in der Art der Freikörperbilder (Festlager, Loslager, glatte Fläche, Einspannung, Seil, Pendelstütze; Gelenk, feste Ecke, Seil
// zwischen zwei Teilen, glatte Berührung). Markierte Gruppen (falsch oder noch leer) bekommen nach dem Prüfen einen roten bzw. gelben
// Rand.

type Props = {
  groups: readonly PickGroup[]
  choice: PickChoice
  onChange: (next: PickChoice) => void
  // je Gruppe ein Eintrag: markiert?
  marks?: readonly (readonly boolean[])[] | null
  markTone?: 'red' | 'amber'
  disabled?: boolean
}

const cols = (n: number) => (n === 4 ? 'grid-cols-2 sm:grid-cols-4' : n === 6 ? 'grid-cols-3 sm:grid-cols-6' : 'grid-cols-3')

export function PickPalette({ groups, choice, onChange, marks = null, markTone = 'red', disabled = false }: Props) {
  return (
    <div className="space-y-3" data-testid="pick-palette">
      {groups.map((g, gi) => {
        const marked = marks?.[gi]?.[0] === true
        const tone = marked ? (markTone === 'red' ? 'border-red-300 bg-red-50' : 'border-amber-300 bg-amber-50') : 'border-zinc-200'
        const heading = g.section !== undefined && g.section !== groups[gi - 1]?.section ? g.section : null
        return (
          <div key={g.id} className="space-y-2">
            {heading && (
              <h3 className="pt-1 text-sm font-bold text-zinc-800" data-testid="pick-section">
                {heading}
              </h3>
            )}
            <fieldset className={`min-w-0 rounded-2xl border-2 px-3 pt-1 pb-3 ${tone}`} data-pick-group={g.id} data-marked={marked ? markTone : undefined}>
              <legend className="px-1 text-sm font-semibold text-zinc-800">
                <RichText text={g.title} inline />
              </legend>
              <div role="radiogroup" aria-label={g.title.replace(/\$/g, '')} className={`grid gap-2 ${cols(g.options.length)}`}>
                {g.options.map((o) => (
                  <PickTile key={o.id} option={o} on={choice[g.id] === o.id} disabled={disabled} onTap={() => onChange({ ...choice, [g.id]: o.id })} />
                ))}
              </div>
            </fieldset>
          </div>
        )
      })}
    </div>
  )
}

function PickTile({ option, on, disabled, onTap }: { option: PickOption; on: boolean; disabled: boolean; onTap: () => void }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={on}
      aria-label={option.speech}
      disabled={disabled}
      onClick={onTap}
      data-pick={option.id}
      data-state={on ? 'on' : 'off'}
      className={`flex min-h-16 min-w-0 flex-col items-center justify-center gap-1 rounded-xl border-2 bg-surface px-1 py-1.5 text-xs leading-tight font-medium transition-colors disabled:cursor-default ${
        on ? '' : 'border-zinc-200 text-zinc-600 hover:border-zinc-400 disabled:hover:border-zinc-200'
      }`}
      style={on ? { borderColor: 'var(--vec-a)', color: 'var(--vec-a)' } : undefined}
    >
      <PickIcon icon={option.icon} />
      <RichText text={option.word} inline className="max-w-full text-center break-words" />
    </button>
  )
}

// Schraffur unter (dir 'down') bzw. links neben (dir 'left') einer Linie
function Hatch({ x1, x2, y, dir = 'down' }: { x1: number; x2: number; y: number; dir?: 'down' | 'left' }) {
  const lines: ReactNode[] = []
  if (dir === 'down') for (let x = x1 + 2; x <= x2; x += 4) lines.push(<line key={x} x1={x} y1={y} x2={x - 3} y2={y + 3.5} />)
  else for (let yy = x1 + 2; yy <= x2; yy += 4) lines.push(<line key={yy} x1={y} y1={yy} x2={y - 3.5} y2={yy + 3} />)
  return (
    <g strokeWidth={1} opacity={0.7}>
      {lines}
    </g>
  )
}

const Pin = ({ x, y, r = 2.2 }: { x: number; y: number; r?: number }) => <circle cx={x} cy={y} r={r} fill="var(--color-surface, white)" strokeWidth={1.4} />

// kleines Bild je Kachel (Lager und Verbindungen in der Art der Freikörperbilder)
function PickIcon({ icon }: { icon: string }) {
  let body: ReactNode = null
  switch (icon) {
    case 'fest':
      body = (
        <>
          <path d="M20 9L13.5 19H26.5Z" strokeLinejoin="round" />
          <line x1={10} y1={19} x2={30} y2={19} />
          <Hatch x1={10} x2={30} y={19} />
          <Pin x={20} y={9} />
        </>
      )
      break
    case 'los':
      body = (
        <>
          <path d="M20 7L14.5 15.5H25.5Z" strokeLinejoin="round" />
          <line x1={12} y1={18} x2={28} y2={18} />
          <line x1={10} y1={21.5} x2={30} y2={21.5} />
          <Hatch x1={10} x2={30} y={21.5} />
          <Pin x={20} y={7} />
        </>
      )
      break
    case 'glatt':
      body = (
        <>
          <line x1={11} y1={5} x2={21} y2={19} strokeWidth={3} strokeLinecap="round" />
          <line x1={8} y1={20.5} x2={32} y2={20.5} />
          <Hatch x1={8} x2={32} y={20.5} />
        </>
      )
      break
    case 'einspannung':
      body = (
        <>
          <line x1={13} y1={4} x2={13} y2={24} />
          <Hatch x1={4} x2={24} y={13} dir="left" />
          <line x1={13} y1={14} x2={33} y2={14} strokeWidth={3} strokeLinecap="round" />
        </>
      )
      break
    case 'seil':
      body = (
        <>
          {/* Seil schräg von der Wand oben rechts zum Ende eines Balkens (wie die Kette einer Zugbrücke) */}
          <line x1={32} y1={3} x2={32} y2={23} />
          <Hatch x1={3} x2={23} y={36} dir="left" />
          <line x1={32} y1={5} x2={21} y2={19} strokeWidth={1.1} />
          <line x1={6} y1={20} x2={21} y2={20} strokeWidth={3} strokeLinecap="round" />
        </>
      )
      break
    case 'pendel':
      body = (
        <>
          <line x1={20} y1={7} x2={20} y2={18} strokeWidth={2.4} />
          <Pin x={20} y={6} />
          <Pin x={20} y={19} />
          <line x1={12} y1={22} x2={28} y2={22} />
          <Hatch x1={12} x2={28} y={22} />
        </>
      )
      break
    case 'gelenk':
      body = (
        <>
          <line x1={8} y1={22} x2={20} y2={8} strokeWidth={2.6} strokeLinecap="round" />
          <line x1={20} y1={8} x2={32} y2={22} strokeWidth={2.6} strokeLinecap="round" />
          <Pin x={20} y={8} r={2.8} />
        </>
      )
      break
    case 'starr':
      body = (
        <>
          <path d="M8 22L20 8L32 22" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="miter" />
          <path d="M20 8L17 11.5H23Z" fill="currentColor" strokeWidth={0} />
        </>
      )
      break
    case 'seil-teile':
      body = (
        <>
          <line x1={9} y1={23} x2={20} y2={5} strokeWidth={2.2} strokeLinecap="round" opacity={0.55} />
          <line x1={31} y1={23} x2={20} y2={5} strokeWidth={2.2} strokeLinecap="round" opacity={0.55} />
          <line x1={13.3} y1={16} x2={26.7} y2={16} strokeWidth={1.4} />
        </>
      )
      break
    case 'beruehrung':
      body = (
        <>
          <circle cx={14.5} cy={18} r={6} />
          <circle cx={24.9} cy={12} r={6} />
          <circle cx={19.7} cy={15} r={1.1} fill="currentColor" strokeWidth={0} />
        </>
      )
      break
  }
  return (
    <svg viewBox="0 0 40 26" className="h-9 w-14" fill="none" stroke="currentColor" strokeWidth={1.6} aria-hidden data-icon={icon}>
      {body}
    </svg>
  )
}
