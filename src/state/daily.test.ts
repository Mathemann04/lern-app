import { describe, expect, it } from 'vitest'
import { DAILY_KEY, answeredToday, clearDaily, localDay, parseDaily, recordDaily } from './daily.ts'
import type { KeyValueStore } from './storage.ts'

function memoryStore(initial: Record<string, string> = {}): KeyValueStore & { data: Map<string, string> } {
  const data = new Map(Object.entries(initial))
  return { data, getItem: (key) => data.get(key) ?? null, setItem: (key, value) => void data.set(key, value) }
}

// Ortszeit, wie das Gerät sie zeigt
const at = (day: number, hour: number, minute = 0) => new Date(2027, 0, day, hour, minute).getTime()

describe('Kurze Fragen für jeden Tag: Zählung', () => {
  it('zählt je Kalendertag auf dem Gerät, dieselbe Aufgabe nur einmal', () => {
    const store = memoryStore()
    expect(answeredToday('mech-kurz', at(2, 9), store)).toEqual([])
    recordDaily('mech-kurz', 505050, at(2, 9), store)
    recordDaily('mech-kurz', 505050, at(2, 10), store)
    recordDaily('mech-kurz', 510101, at(2, 23, 59), store)
    expect(answeredToday('mech-kurz', at(2, 23, 59), store)).toEqual([505050, 510101])
    expect(answeredToday('anderes', at(2, 9), store)).toEqual([])
    // um Mitternacht von vorn
    expect(answeredToday('mech-kurz', at(3, 0), store)).toEqual([])
    recordDaily('mech-kurz', 505050, at(3, 0), store)
    expect(answeredToday('mech-kurz', at(3, 1), store)).toEqual([505050])
    clearDaily(store)
    expect(answeredToday('mech-kurz', at(3, 1), store)).toEqual([])
  })

  it('Tag in Ortszeit', () => {
    expect(localDay(at(2, 0))).toBe('2027-01-02')
    expect(localDay(at(2, 23, 59))).toBe('2027-01-02')
  })

  it('verträgt kaputten Inhalt, gesperrten Speicher und lässt Unlesbares einzeln weg', () => {
    for (const text of [null, '', 'kaputt', '[1]', 'null', '7']) expect(parseDaily(text)).toEqual({})
    const good = { day: '2027-01-02', seeds: [1, 2] }
    expect(
      parseDaily(JSON.stringify({ 'mech-kurz': { ...good, seeds: [1, 'x', 2, -1, 1] }, a: 3, b: { day: 'heute', seeds: [] }, c: { day: good.day }, '<x>': good })),
    ).toEqual({ 'mech-kurz': good })
    const locked: KeyValueStore = {
      getItem: () => {
        throw new Error('gesperrt')
      },
      setItem: () => {
        throw new Error('gesperrt')
      },
    }
    recordDaily('mech-kurz', 1, at(2, 9), locked)
    expect(answeredToday('mech-kurz', at(2, 9), locked)).toEqual([])
    expect(answeredToday('mech-kurz', at(2, 9), memoryStore({ [DAILY_KEY]: '{' }))).toEqual([])
  })
})
