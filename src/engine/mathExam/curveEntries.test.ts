import { describe, expect, it } from 'vitest'
import { entriesContent } from '../exam/grade.ts'
import { numberEntries, readList, termEntries } from './curveEntries.ts'

// Eintippen in den Klausuraufgaben 1, 5 und 6: Ein Name vor der Antwort darf stehen („x = 2“, „t(x) = …“), wie man es auf
// Papier schreibt (übernommen aus der GitHub-Fassung von M13 Schritt 7c beim Rückweg am 17.12.2026).
const kind = (e: ReturnType<typeof numberEntries>, raw: string) => e.check([[raw]]).kind

describe('Name vor der Antwort', () => {
  it('Listen: „x = “ vor jeder Stelle', () => {
    expect(readList('x = 1; x = -2')).toEqual([1, -2])
    expect(readList('x=3')).toEqual([3])
    expect(readList('1; -2')).toEqual([1, -2])
  })

  it('eine Zahl: „a = “ oder „u = “ davor', () => {
    const e = numberEntries('a =', 3, [])
    expect(kind(e, 'a = 3')).toBe('correct')
    expect(kind(e, 'u=3')).toBe('correct')
    expect(kind(e, '3')).toBe('correct')
    expect(kind(e, 'a = 4')).toBe('wrong')
  })

  it('Term: „y =“, „t(x) =“, „f′(x) =“ und „f_a(x) =“ davor', () => {
    const e = termEntries('t(x) =', 'Deine Tangente', (x) => 2 * x + 1, [])
    for (const raw of ['2x+1', 'y = 2x+1', 't(x) = 2x+1', 't\\left(x\\right)=2x+1', "f'(x) = 2x+1", 'f^{\\prime}(x)=2x+1', 'f_a(x) = 2x+1', 't_{a}(x)=2x+1'])
      expect(kind(e, raw), raw).toBe('correct')
    expect(kind(e, 't(x) = 2x+2')).toBe('wrong')
    // ein anderer Buchstabe bleibt unlesbar, der Name davor verschluckt nichts
    expect(kind(e, 't(x) = 2u+1')).toBe('unreadable')
  })

  it('die Antwort zeigt denselben Namen nur einmal, einen anderen Namen so, wie er eingetippt wurde', () => {
    const shown = (e: ReturnType<typeof numberEntries>, raw: string) => entriesContent(e.groups, [[raw]])
    const t = termEntries('t(x) =', 'Deine Tangente', (x) => 2 * x + 1, [])
    expect(shown(t, 't(x) = 2x+1')).toBe('$t(x) = 2x+1$')
    expect(shown(t, 't\\left(x\\right)=2x+1')).toBe('$t(x) = 2x+1$')
    expect(shown(t, '2x+1')).toBe('$t(x) = 2x+1$')
    expect(shown(t, 'y = 2x+1')).toBe('$t(x) = y = 2x+1$')
    expect(shown(t, 't(x) =')).toBe('$t(x) = \\square$')
    const d = termEntries("f'(x) =", 'Deine Ableitung', (x) => 2 * x, [])
    expect(shown(d, 'f^{\\prime}(x)=2x')).toBe("$f'(x) = 2x$")
    const a = numberEntries('a =', 3, [])
    expect(shown(a, 'a = 3')).toBe('$a = 3$')
    expect(shown(a, 'u = 3')).toBe('$a = u = 3$')
  })
})
