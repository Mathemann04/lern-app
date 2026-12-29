import type { GuidedStep } from '../../guided/types.ts'
import type { Explanation } from '../../quiz/types.ts'
import type { Rng } from '../../random/rng.ts'
import { rat } from '../../rational.ts'
import { konWhy } from '../misconceptions/index.ts'
import { type KonWrong, konChoices } from './shared.ts'

// Gemeinsame Schritte der Aufgaben zu „Montagegerecht gestalten“ (M15 Schritt 3a)

export type CountWrong = { readonly rule: string; readonly value: number; readonly why?: Explanation }
export type CountSpec = Pick<GuidedStep, 'id' | 'title' | 'question' | 'hint' | 'explanation' | 'cards'> & {
  readonly figure?: string
  readonly correct: number
  // Einheit hinter dem Feld im freien Modus, z. B. „Lagen“
  readonly plain: string
  readonly wrongs: readonly CountWrong[]
}

// Schritt mit einer Anzahl als Ergebnis (muss genau stimmen, auch 0); null, wenn weniger als drei verschiedene falsche Werte bleiben
export function countStep(rng: Rng, { correct, plain, wrongs, ...rest }: CountSpec, focus?: string): GuidedStep | null {
  const kept: CountWrong[] = []
  // der gesuchte Fehler gewinnt, wenn zwei Fehler auf dieselbe Zahl führen
  const sorted = [...wrongs.filter((w) => w.rule === focus), ...wrongs.filter((w) => w.rule !== focus)]
  for (const w of sorted) if (w.value !== correct && w.value >= 0 && !kept.some((k) => k.value === w.value)) kept.push(w)
  if (kept.length < 3) return null
  const show = (n: number) => `$${n}$`
  return {
    ...rest,
    choices: konChoices(rng, { content: show(correct) }, kept.map((w): KonWrong => ({ content: show(w.value), mis: w.rule, ...(w.why ? { why: w.why } : {}) })), focus),
    numeric: { value: rat(correct), unit: '', plain, exact: true, wrongs: kept.map((w) => ({ rule: w.rule, value: rat(w.value), why: w.why ?? konWhy(w.rule) })) },
  }
}

export const wrongsOf = (list: readonly (readonly [text: string, misconception: string, why?: Explanation])[]): KonWrong[] => list.map(([content, mis, why]) => ({ content, mis, ...(why ? { why } : {}) }))
