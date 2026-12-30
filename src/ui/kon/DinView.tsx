import { useState } from 'react'
import { COHESION, DIN_PROCESSES, type MainGroup, type MainId, MAIN_GROUPS, type SubGroup, mainGroup, subGroup, subGroupsOf } from '../../engine/kon/din8580.ts'
import type { ChainStep, ProcessChain } from '../../engine/kon/prozessketten.ts'

// Einteilung nach DIN 8580 (M15 Schritt 7): Baum mit sechs Hauptgruppen zum Aufklappen bzw. mit hervorgehobenem Weg, und eine Prozesskette mit
// ihren Hauptgruppen. Reines HTML, Daten aus engine/kon/din8580.ts und prozessketten.ts.

const Badge = ({ group, on = false }: { group: MainGroup; on?: boolean }) => (
  <span className={`inline-flex size-6 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${on ? 'bg-accent-700 text-on-accent' : 'bg-accent-100 text-accent-800'}`} aria-hidden>
    {group.no}
  </span>
)

const EXAMPLES: Partial<Record<MainId, readonly string[]>> = { beschichten: ['lackieren', 'verzinken', 'verchromen'], stoff: ['haerten', 'gluehen'] }
// Beispiele einer Gruppe; bei 5 und 6 gibt es keine Gruppen, nur Beispiele
const exampleNames = (ids: readonly string[]) => ids.map((id) => DIN_PROCESSES.find((p) => p.id === id)!.name)

function Groups({ group, marked }: { group: MainGroup; marked: SubGroup | null }) {
  const own = subGroupsOf(group.id)
  if (own.length === 0) return <p className="px-1 text-sm text-zinc-700 text-pretty">Zum Beispiel: {exampleNames(EXAMPLES[group.id] ?? []).join(', ')}</p>
  return (
    <ul className="space-y-1.5">
      {own.map((s) => {
        const on = s.no === marked?.no
        return (
          <li key={s.no} data-sub={s.no} data-marked={on || undefined} className={`rounded-lg px-2 py-1.5 text-sm ${on ? 'bg-accent-700 text-on-accent' : 'bg-zinc-100 text-zinc-800'}`}>
            <span className="font-semibold">
              {s.no} {s.name}
            </span>
            <span className="block text-pretty">{s.does}.</span>
          </li>
        )
      })}
      {group.id === 'urformen' && <li className="px-1 text-sm text-zinc-600">und weitere Gruppen</li>}
    </ul>
  )
}

const Cohesion = ({ group }: { group: MainGroup }) => (group.cohesion ? <span className="block text-sm font-normal text-zinc-600">Zusammenhalt {COHESION[group.cohesion].name}</span> : <span className="block text-sm font-normal text-zinc-600">Form bleibt, Werkstoff ändert sich</span>)

export function DinTree({ main, sub, label }: { main: MainGroup | null; sub: SubGroup | null; label: string }) {
  const [open, setOpen] = useState<MainId | null>(null)
  // fester Weg: nur die gesuchte Hauptgruppe ausführlich, die anderen als Namen
  if (main) {
    return (
      <div role="group" aria-label={label} className="space-y-2" data-testid="din-tree" data-main={main.id}>
        <section className="space-y-2 rounded-xl border border-accent-600 bg-surface p-2.5">
          <div className="flex items-start gap-2 font-semibold">
            <Badge group={main} on />
            <span className="text-pretty">
              {main.name}
              <Cohesion group={main} />
            </span>
          </div>
          <Groups group={main} marked={sub} />
        </section>
        <p className="px-1 text-sm text-zinc-600 text-pretty">
          Die anderen Hauptgruppen:{' '}
          {MAIN_GROUPS.filter((g) => g !== main)
            .map((g) => `${g.no} ${g.name}`)
            .join(', ')}
        </p>
      </div>
    )
  }
  return (
    <div className="@container">
      <div role="group" aria-label={label} className="grid items-start gap-2 @xl:grid-cols-2" data-testid="din-tree">
        {MAIN_GROUPS.map((g) => (
          <section key={g.id} className={`rounded-xl border bg-surface ${open === g.id ? 'border-accent-600' : 'border-zinc-200'}`} data-group={g.id}>
            <button type="button" aria-expanded={open === g.id} onClick={() => setOpen(open === g.id ? null : g.id)} className="flex min-h-14 w-full items-center gap-2 px-2.5 py-2 text-left font-semibold">
              <Badge group={g} on={open === g.id} />
              <span className="flex-1 text-pretty">
                {g.name}
                <Cohesion group={g} />
              </span>
              <svg viewBox="0 0 20 20" className={`size-5 shrink-0 text-zinc-500 ${open === g.id ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M5 8l5 5l5-5" />
              </svg>
            </button>
            {open === g.id && (
              <div className="space-y-2 px-2.5 pb-2.5">
                <p className="px-1 text-sm text-zinc-800 text-pretty">{g.does}.</p>
                <Groups group={g} marked={null} />
              </div>
            )}
          </section>
        ))}
      </div>
    </div>
  )
}

export function ProcessChainView({ chain, steps, label }: { chain: ProcessChain; steps: readonly ChainStep[]; label: string }) {
  return (
    <div role="group" aria-label={label} data-testid="process-chain" data-chain={chain.id}>
      <ol className="space-y-1.5">
        {steps.map((s, i) => {
          const group = mainGroup(s.main)
          return (
            <li key={s.id} className="flex items-start gap-2 rounded-xl border border-zinc-200 bg-surface px-2.5 py-2">
              <span className="w-5 shrink-0 text-right font-semibold text-zinc-600">{i + 1}.</span>
              <span className="flex-1 text-pretty">
                {s.text}
                <span className="mt-0.5 block text-sm text-accent-800">
                  {group.no} {group.name}
                  {s.sub ? `: ${subGroup(s.sub)!.name}` : ''}
                </span>
              </span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
