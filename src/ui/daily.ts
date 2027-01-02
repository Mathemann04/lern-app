import { useSyncExternalStore } from 'react'
import type { CourseReviews } from '../engine/quiz/schedule.ts'
import { answeredToday, localDay } from '../state/daily.ts'
import { reviewsOf } from '../state/reviews.ts'
import type { Subject } from './catalog.ts'
import type { CourseEngine } from './courseEngines.ts'
import { pickNewSeed, questionNoOf } from './practice.ts'

// Kurze Fragen für jeden Tag (M11 Schritt 4b, Subject.daily): so viele neue Fragen am Tag, wie daily.kinds Arten nennt (Mechanik
// fünf). Fällige Wiederholungen (früher falsch beantwortet) kommen zuerst und zählen mit: Wer heute zwei wiederholt, bekommt noch
// drei neue. Sind mehr fällig als Fragen übrig, kommen trotzdem alle.

export type DailyState = {
  // heute schon beantwortet
  readonly done: number
  // noch offen: neue und fällige zusammen
  readonly open: number
  // … davon fällige Wiederholungen
  readonly due: number
  readonly total: number
}

export function dailyOf(total: number, done: number, due: number): DailyState {
  return { done, due, total, open: Math.max(due, total - done, 0) }
}

// Stand eines Fachs beim Zeigen; null: Fach ohne kurze Fragen
export function dailyState(subject: Subject): DailyState | null {
  const daily = subject.daily
  if (!daily) return null
  return dailyOf(daily.kinds.length, answeredToday(daily.course.id).length, reviewsOf(daily.course.id).due.length)
}

// … in der Oberfläche: Bleibt die App über Mitternacht offen, zeigt sie beim Zurückkommen den neuen Tag
export function useDailyState(subject: Subject): DailyState | null {
  useSyncExternalStore(onReturn, () => localDay(Date.now()))
  return dailyState(subject)
}

function onReturn(notify: () => void): () => void {
  document.addEventListener('visibilitychange', notify)
  window.addEventListener('focus', notify)
  return () => {
    document.removeEventListener('visibilitychange', notify)
    window.removeEventListener('focus', notify)
  }
}

// „5 kurze Fragen“, „1 kurze Frage“
export const questionsText = (n: number) => `${n} kurze ${n === 1 ? 'Frage' : 'Fragen'}`

// Kopf der Aufgabe: „heute 2 von 5“, nach den Fragen des Tages (es war noch eine Wiederholung fällig) „Zusatzfrage“
export function dailyPosition(answered: readonly number[], seed: number, total: number): string {
  const at = answered.indexOf(seed)
  const no = (at >= 0 ? at : answered.length) + 1
  return no <= total ? `heute ${no} von ${total}` : 'heute eine Zusatzfrage'
}

// Nächste neue Frage des Tages: Art nach ihrem Platz, darunter reihum wie bei Wissensfragen und mit anderer Form als die letzten.
// Was nicht kommen soll, in dieser Reihenfolge aufgegeben, wenn sonst nichts übrig bleibt: in dieser Runde schon gezeigt (dann
// beginnt eine neue, nos für startNewRound), heute schon beantwortet, wartet auf die Wiederholung (auch fällige: Die Seite hat sie
// schon vorgezogen, was jetzt noch fällig ist, wurde eben übersprungen), eben übersprungen (avoid)
export function pickDailyTask(input: {
  readonly engine: Pick<CourseEngine, 'formOf' | 'nextSeed' | 'questionNos'>
  readonly kinds: readonly string[]
  // heute schon beantwortete Aufgaben (state/daily.ts)
  readonly answered: readonly number[]
  readonly recent: readonly string[]
  readonly shown: ReadonlySet<number>
  readonly reviews: CourseReviews
  readonly avoid: number | null
}): { readonly seed: number; readonly newRound: boolean; readonly nos: readonly number[] } {
  const { engine, kinds, answered, recent, shown, reviews, avoid } = input
  const parts = new Set([kinds[answered.length % kinds.length]])
  const nos = engine.questionNos?.(1, parts) ?? []
  const skipped = avoid === null ? [] : [avoid]
  const waiting = [...skipped, ...reviews.waiting, ...reviews.due.map((d) => d.no)]
  const today = [...waiting, ...answered.flatMap((seed) => questionNoOf(engine, seed) ?? [])]
  const steps = [[...today, ...shown], today, waiting, skipped].map((list) => new Set(list))
  const at = steps.findIndex((blocked) => nos.some((no) => !blocked.has(no)))
  const { seed } = pickNewSeed(engine, 1, recent, steps[at] ?? new Set(), parts)
  return { seed, newRound: at !== 0, nos }
}
