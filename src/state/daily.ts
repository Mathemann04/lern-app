import { type KeyValueStore, browserStore } from './storage.ts'

// Kurze Fragen für jeden Tag (M11 Schritt 4b): welche Fragen eines Themas heute schon beantwortet sind, im eigenen Eintrag neben
// dem Speicherstand. Der Tag ist der Kalendertag auf dem Gerät (nicht UTC), um Mitternacht beginnt die Zählung von vorn. Gemerkt
// werden die Aufgabennummern, damit Neuladen derselben Aufgabe nicht doppelt zählt. Übersprungene zählen nicht. „Fortschritt
// löschen“ leert den Eintrag. Kaputter Inhalt ergibt einen leeren Tag statt eines Absturzes.

export const DAILY_KEY = 'rechenweg-taeglich'
// Obergrenze je Thema und Tag
export const MAX_DAILY = 200

type Day = { readonly day: string; readonly seeds: readonly number[] }
type Days = Readonly<Record<string, Day>>

// Kalendertag auf dem Gerät, z. B. „2027-01-02“
export function localDay(now: number): string {
  const d = new Date(now)
  const two = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`
}

const isSeed = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0

// Liest die Tage aus dem gespeicherten Text; Unlesbares wird einzeln weggelassen
export function parseDaily(text: string | null): Days {
  if (!text) return {}
  try {
    const raw = JSON.parse(text) as unknown
    if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return {}
    const out: Record<string, Day> = {}
    for (const [course, value] of Object.entries(raw)) {
      if (!/^[a-z-]{1,40}$/.test(course) || typeof value !== 'object' || value === null) continue
      const { day, seeds } = value as Record<string, unknown>
      if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day) || !Array.isArray(seeds)) continue
      out[course] = { day, seeds: [...new Set(seeds.filter(isSeed))].slice(-MAX_DAILY) }
    }
    return out
  } catch {
    return {}
  }
}

function load(store: KeyValueStore | null): Days {
  try {
    return parseDaily(store?.getItem(DAILY_KEY) ?? null)
  } catch {
    return {}
  }
}

function save(days: Days, store: KeyValueStore | null) {
  try {
    store?.setItem(DAILY_KEY, JSON.stringify(days))
  } catch {
    // Speicher voll oder gesperrt: Die App läuft trotzdem weiter, nur ohne Zählung
  }
}

// Heute beantwortete Aufgaben des Themas, in ihrer Reihenfolge
export function answeredToday(course: string, now = Date.now(), store: KeyValueStore | null = browserStore()): readonly number[] {
  const entry = load(store)[course]
  return entry?.day === localDay(now) ? entry.seeds : []
}

// Eine Aufgabe ist beantwortet (richtig oder falsch)
export function recordDaily(course: string, seed: number, now = Date.now(), store: KeyValueStore | null = browserStore()) {
  const seeds = answeredToday(course, now, store)
  if (seeds.includes(seed)) return
  save({ ...load(store), [course]: { day: localDay(now), seeds: [...seeds, seed].slice(-MAX_DAILY) } }, store)
}

// Für „Fortschritt löschen“
export function clearDaily(store: KeyValueStore | null = browserStore()) {
  save({}, store)
}
