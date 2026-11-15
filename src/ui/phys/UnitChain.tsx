import { type ReactNode, useState } from 'react'
import type { ChainLink, Side, UnitChain as Chain } from '../../engine/phys/chain.ts'
import { atomOf } from '../../engine/phys/units.ts'
import { FitWidth } from '../FitWidth.tsx'
import { Formula } from '../Formula.tsx'

// Bild „Einheiten kürzen“ (Physik, M10 Schritt 1a, Entwurf „Einheiten“): Startwert mal Faktoren mit dem Wert 1, als Brüche
// gesetzt. Ein gesuchter Faktor steht als gestrichelte Lücke da, bis die Frage beantwortet ist (solved). Sind alle Lücken
// gefüllt, streicht „Einheiten kürzen“ die Einheiten durch, die sich wegheben (bei „Bewegung reduzieren“ ohne Bewegung);
// in späteren Schritten derselben Aufgabe ist die Kette schon gekürzt (chain.done). Das Ergebnis der Kette erscheint erst
// nach der Antwort, sonst verriete das Bild sie.

const T = String.raw

export function UnitChain({ chain, solved }: { chain: Chain; solved: boolean }) {
  const [struckNow, setStruckNow] = useState(false)
  // Lücken: die erste offene füllt sich mit der Antwort
  const firstGap = chain.links.findIndex((l) => l.gap)
  const open = (i: number) => chain.links[i].gap && !(solved && i === firstGap)
  const allFilled = chain.links.every((_, i) => !open(i))
  const struck = chain.done || struckNow
  const cancelled = new Set(chain.cancelled)
  const strike = (atom: string) => struck && cancelled.has(atom)
  const label = `${chain.words}${struck ? `. Gekürzt: ${chain.cancelled.map((a) => atomOf(a).name).join(', ')}` : ''}`
  return (
    <div className="space-y-3 rounded-xl bg-zinc-50 px-3 py-4" data-testid="unit-chain" data-struck={struck}>
      <div role="img" aria-label={label} className="flex flex-wrap items-center justify-center gap-x-2 gap-y-3 text-xl">
        <Start chain={chain} strike={strike} />
        {chain.links.map((link, i) => (
          <span key={i} className="flex items-center gap-2">
            <Dot />
            {open(i) ? <Gap /> : <Link link={link} strike={strike} fresh={solved && i === firstGap} />}
          </span>
        ))}
      </div>
      {allFilled && !struck && (
        <button
          type="button"
          onClick={() => setStruckNow(true)}
          className="mx-auto block min-h-11 rounded-xl bg-accent-700 px-5 font-medium text-on-accent hover:bg-accent-800"
        >
          Einheiten kürzen
        </button>
      )}
      {struck && chain.resultTex !== '' && solved && (
        <div className="flex justify-center" data-testid="chain-result">
          <FitWidth className="animate-step-in text-xl" min={0.6}>
            <Formula tex={chain.resultTex} />
          </FitWidth>
        </div>
      )}
    </div>
  )
}

const Dot = () => (
  <span aria-hidden className="text-zinc-500">
    ·
  </span>
)

// gestrichelte Lücke mit Fragezeichen
const Gap = () => (
  <span aria-hidden className="inline-flex h-14 w-16 items-center justify-center rounded-lg border-2 border-dashed border-zinc-400 font-semibold text-zinc-600" data-testid="chain-gap">
    ?
  </span>
)

// Bruch aus zwei Zeilen
function Frac({ top, bottom }: { top: ReactNode; bottom: ReactNode }) {
  return (
    <span className="inline-flex flex-col items-center leading-tight">
      <span className="border-b-2 border-current px-1 pb-0.5">{top}</span>
      <span className="px-1 pt-0.5">{bottom}</span>
    </span>
  )
}

// Ein Baustein einer Einheit, beim Kürzen durchgestrichen (schräger Strich in der Farbe für Fehler und Hinweise der Bilder)
function Atom({ atom, exp, struck }: { atom: string; exp: number; struck: boolean }) {
  const tex = T`\mathrm{${atomOf(atom).tex.trim()}${exp === 1 ? '' : `^${exp}`}}`
  return (
    <span className="relative inline-block" data-atom={atom} data-struck={struck}>
      <Formula tex={tex} />
      <span
        aria-hidden
        className={`pointer-events-none absolute top-1/2 -right-0.5 -left-0.5 h-0.5 origin-center -rotate-[30deg] bg-[var(--vec-b)] transition-transform duration-500 ease-out motion-reduce:transition-none ${struck ? 'scale-x-100' : 'scale-x-0'}`}
      />
    </span>
  )
}

function Start({ chain, strike }: { chain: Chain; strike: (atom: string) => boolean }) {
  const num = chain.unit.filter((t) => t.exp > 0)
  const den = chain.unit.filter((t) => t.exp < 0)
  const top = (
    <span className="inline-flex items-center gap-1">
      <Formula tex={chain.value} />
      {num.map((t) => (
        <Atom key={t.atom} atom={t.atom} exp={t.exp} struck={strike(t.atom)} />
      ))}
    </span>
  )
  if (den.length === 0) return top
  return (
    <Frac
      top={top}
      bottom={
        <span className="inline-flex items-center gap-1">
          <Formula tex="1" />
          {den.map((t) => (
            <Atom key={t.atom} atom={t.atom} exp={-t.exp} struck={strike(t.atom)} />
          ))}
        </span>
      }
    />
  )
}

function SideView({ side, strike }: { side: Side; strike: (atom: string) => boolean }) {
  return (
    <span className="inline-flex items-center gap-1">
      <Formula tex={side.tex} />
      <Atom atom={side.atom} exp={side.exp} struck={strike(side.atom)} />
    </span>
  )
}

function Link({ link, strike, fresh }: { link: ChainLink; strike: (atom: string) => boolean; fresh: boolean }) {
  const frac = <Frac top={<SideView side={link.num} strike={strike} />} bottom={<SideView side={link.den} strike={strike} />} />
  return (
    <span className={`inline-flex items-center ${fresh ? 'animate-step-in' : ''}`} data-testid="chain-link">
      {link.power > 1 ? (
        <>
          <span className="text-3xl font-light text-zinc-600">(</span>
          {frac}
          <span className="text-3xl font-light text-zinc-600">)</span>
          <sup className="-ml-0.5 self-start text-base">
            <Formula tex={String(link.power)} />
          </sup>
        </>
      ) : (
        frac
      )}
    </span>
  )
}
