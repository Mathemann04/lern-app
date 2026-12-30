import { type Conflict, GOALS } from '../../engine/kon/principles.ts'
import type { WasteLevel, WasteProduct } from '../../engine/kon/sustain.ts'
import { WASTE_LEVELS } from '../../engine/kon/sustain.ts'
import { K } from './shapes.tsx'

// Bilder zu Nachhaltigkeit, Kosten und Zielkonflikten (M15 Schritt 7): Rangfolge am Lebensende als Treppe, wer Kosten festlegt, Waage.

// oben die beste Stufe; jede tiefere rückt ein Stück ein, dazu ein Beispiel aus dem Produkt
export function WasteView({ product, levels, label }: { product: WasteProduct | null; levels: readonly WasteLevel[]; label: string }) {
  return (
    <ol className="mx-auto w-full max-w-md space-y-1.5" aria-label={label} data-testid="waste-stairs">
      {levels.map((l) => {
        const rank = WASTE_LEVELS.indexOf(l)
        return (
          <li key={l.id} className="rounded-lg border border-zinc-300 bg-surface px-3 py-2" style={{ marginLeft: `${rank * 5}%` }} data-level={l.id}>
            <span className="block text-sm font-semibold text-accent-700">{l.name}</span>
            <span className="block text-sm text-zinc-700">{product ? product.acts[l.id] : l.means}</span>
          </li>
        )
      })}
    </ol>
  )
}

// nur die Richtung, ohne Zahlen: Konstruktion legt viel fest und verursacht wenig, sonst umgekehrt
const SHARES = [
  { name: 'Konstruktion', fixes: 0.72, causes: 0.08 },
  { name: 'Material, Fertigung, Montage', fixes: 0.24, causes: 0.8 },
] as const
export function CostShareView({ label }: { label: string }) {
  return (
    <div className="mx-auto w-full max-w-md space-y-3" role="img" aria-label={label} data-testid="cost-share">
      {SHARES.map((s) => (
        <div key={s.name} aria-hidden>
          <p className="text-sm font-semibold text-zinc-800">{s.name}</p>
          {(
            [
              ['legt fest', s.fixes, K.a],
              ['fällt hier an', s.causes, K.b],
            ] as const
          ).map(([text, share, color]) => (
            <div key={text} className="mt-1 flex items-center gap-2">
              <span className="w-24 shrink-0 text-sm text-zinc-700">{text}</span>
              <span className="h-4 rounded" style={{ width: `${share * 65}%`, background: color }} />
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}

// Waage: links der Gewinn, rechts der Preis dafür; sie steht schräg, je nachdem, was am Produkt wichtiger ist, darum hier waagerecht
export function BalanceView({ conflict, label }: { conflict: Conflict; label: string }) {
  const sides = [
    { title: 'Gewinn', items: conflict.plus.map((g) => GOALS[g].up), sign: '+', color: K.c },
    { title: 'Preis dafür', items: conflict.minus.map((g) => GOALS[g].down), sign: '−', color: K.b },
  ]
  return (
    <div className="mx-auto w-full max-w-md" role="group" aria-label={label} data-testid="goal-balance">
      <div className="grid grid-cols-2 gap-3">
        {sides.map((s) => (
          <div key={s.title} className="flex flex-col justify-end">
            <div className="rounded-lg border-2 bg-surface px-3 py-2" style={{ borderColor: s.color }}>
              <p className="text-sm font-semibold text-zinc-900">{s.title}</p>
              {s.items.map((text) => (
                <p key={text} className="mt-1 flex gap-1.5 text-sm text-zinc-800">
                  <span aria-hidden className="font-semibold">
                    {s.sign}
                  </span>
                  <span>{text}</span>
                </p>
              ))}
            </div>
          </div>
        ))}
      </div>
      <svg viewBox="0 0 300 46" className="block h-auto w-full" aria-hidden>
        <path d="M75 2V10M225 2V10M75 10H225" stroke={K.line} strokeWidth={3} strokeLinecap="round" fill="none" />
        <path d="M150 10L136 42H164Z" fill={K.metal} stroke={K.line} strokeWidth={1.6} strokeLinejoin="round" />
      </svg>
    </div>
  )
}
