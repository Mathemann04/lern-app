import { useState } from 'react'
import type { OrderStep } from '../../engine/guided/types.ts'
import { FigureChoice } from '../FigureById.tsx'
import { RichText } from '../RichText.tsx'

// „Bilder ordnen“ (allgemein, seit M15 Schritt 1a; engine/guided/types.ts, OrderStep mit figure an jedem Glied): Die Bilder stehen in
// einem Raster, man tippt sie der Reihe nach an; jedes bekommt seine Nummer. Noch einmal antippen nimmt es zurück, die folgenden
// rücken auf. Am Handy muss man so nichts schieben. Geprüft wird einmal wie beim Ordnen; danach steht an jedem Bild, ob seine Nummer
// stimmt, und darunter, was es zeigt; die Bilder stehen dann in der richtigen Reihenfolge.

type Props = { order: OrderStep; checked: boolean; onCheck: (placed: readonly string[]) => void }

export function PictureOrder({ order, checked, onCheck }: Props) {
  const [placed, setPlaced] = useState<readonly string[]>([])
  const correct = order.items.map((i) => i.id)
  const shown = checked ? correct : order.start
  const left = correct.length - placed.length
  const toggle = (id: string) => setPlaced((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]))
  return (
    <div className="space-y-3" data-testid="picture-order">
      <p className="text-sm text-zinc-600">
        {checked ? 'So ist die Reihenfolge richtig:' : 'Tippe zuerst das Bild an, mit dem es beginnt, dann das nächste. Noch einmal antippen nimmt ein Bild wieder heraus.'}
      </p>
      <ol className={`grid gap-2 ${shown.length > 6 ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4' : 'grid-cols-2 sm:grid-cols-3'}`} aria-label={checked ? 'Richtige Reihenfolge' : 'Bilder'}>
        {shown.map((id) => {
          const item = order.items.find((i) => i.id === id)!
          const at = placed.indexOf(id)
          const place = correct.indexOf(id) + 1
          const caption = (checked || order.captions) && <RichText text={item.content} className="block px-1 text-left text-sm font-medium text-pretty" inline />
          if (checked) {
            const right = at + 1 === place
            return (
              <li key={id} className={`relative space-y-1 rounded-2xl border-2 p-1.5 ${right ? 'border-green-600 bg-green-50' : 'border-red-300 bg-red-50'}`} data-verdict={right ? 'right' : 'wrong'} data-item={id}>
                <Badge n={place} tone={right ? 'right' : 'wrong'} />
                <FigureChoice id={item.figure!} label={item.seen ?? item.content} />
                {caption}
                <span className={`block px-1 text-sm font-semibold ${right ? 'text-green-800' : 'text-red-800'}`}>
                  {right ? '✓ richtig' : `✗ gehört an Stelle ${place}, deine Nummer: ${at + 1}`}
                </span>
              </li>
            )
          }
          return (
            <li key={id}>
              <button
                type="button"
                onClick={() => toggle(id)}
                aria-pressed={at >= 0}
                data-item={id}
                className={`relative flex h-full w-full flex-col gap-1 rounded-2xl border-2 p-1.5 transition-colors ${at >= 0 ? 'border-accent-600 bg-accent-50' : 'border-zinc-200 bg-surface hover:border-accent-600'}`}
              >
                {at >= 0 && <Badge n={at + 1} tone="chosen" />}
                {at >= 0 && <span className="sr-only">Stelle {at + 1}: </span>}
                <FigureChoice id={item.figure!} label={item.seen ?? item.content} />
                {caption}
              </button>
            </li>
          )
        })}
      </ol>
      {!checked && (
        <div className="space-y-2">
          <p className="text-center text-sm text-zinc-600" aria-live="polite">
            {left === 0 ? 'Alle Bilder haben eine Nummer.' : left === 1 ? 'Noch 1 Bild' : `Noch ${left} Bilder`}
          </p>
          <button
            type="button"
            onClick={() => onCheck(placed)}
            disabled={left > 0}
            className="w-full rounded-xl bg-accent-700 px-4 py-3 text-lg font-medium text-on-accent hover:bg-accent-800 disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-600"
          >
            Prüfen
          </button>
        </div>
      )}
    </div>
  )
}

function Badge({ n, tone }: { n: number; tone: 'chosen' | 'right' | 'wrong' }) {
  const color = tone === 'chosen' ? 'bg-accent-700 text-on-accent' : tone === 'right' ? 'border-2 border-green-700 bg-green-100 text-zinc-900' : 'border-2 border-red-700 bg-red-100 text-zinc-900'
  return (
    <span aria-hidden className={`absolute top-1.5 right-1.5 z-10 flex size-8 items-center justify-center rounded-full text-base font-bold ${color}`} data-testid="order-number">
      {n}
    </span>
  )
}
