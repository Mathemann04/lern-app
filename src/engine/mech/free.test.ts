import { describe, expect, it } from 'vitest'
import { ratToNumber } from '../rational.ts'
import { type Level, blockSeed } from '../tasks/taskNumber.ts'
import { MECH_ERROR_RULES } from './errorRules.ts'
import { MECH_BLOCK_IDS, buildFrameTask } from './frameTasks.ts'
import { type MechAnswer, answerDigits, checkMechEntries, readMechEntry } from './free.ts'
import { LAGER_BLOCK_IDS, buildLagerTask } from './lagerTasks.ts'
import { prepareLagerFree } from './mechEngine.ts'
import { unknownNames } from './model.ts'
import { polarAngle } from './planar.ts'

// Freier Modus der Lagerkräfte (M11 Schritt 1b-2a): Kästchen und Werte passen zur Lösung der Engine, richtige Eingaben
// gelten (auch als Bruch, mit Einheit, gerundet), jeder typische Fehler wird erkannt, Folgefehler werden nicht doppelt
// angestrichen, Ziffern-Tipp.

const LOW = LAGER_BLOCK_IDS.flatMap((block) => ([1, 2, 3] as Level[]).flatMap((level) => Array.from({ length: 25 }, (_, i) => buildLagerTask({ level, seed: blockSeed(block, i + 1) }))))
const HIGH = MECH_BLOCK_IDS.flatMap((block) => Array.from({ length: 30 }, (_, i) => buildFrameTask({ level: 4, seed: blockSeed(block, i + 1) })))
const ALL = [...LOW, ...HIGH]

// Zahl als Eingabe mit Dezimalkomma, gerundet auf digits Stellen
function typed(v: number, digits = 4): string {
  const f = 10 ** digits
  let s = (Math.round(v * f) / f).toFixed(digits)
  if (s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, '')
  if (s === '-0') s = '0'
  return s.replace('.', '{,}')
}

const rows = (values: readonly string[]) => values.map((v) => [v])
const rightInput = (answers: readonly MechAnswer[]) => rows(answers.map((a) => typed(a.value, a.decimals ?? 2)))
const marked = (marks: readonly (readonly boolean[])[] | undefined) => (marks ?? []).flatMap((row, i) => (row[0] ? [i] : []))

describe('Lagerkräfte frei: Kästchen und Werte', () => {
  it('Stufen 1 bis 3: genau die Lagerkräfte der Engine, die gesuchte Größe zuerst', () => {
    for (const t of LOW) {
      const level = t.ref.level
      expect(t.answers[0].name).toBe(t.target.name)
      expect(t.answers[0].value).toBe(ratToNumber(t.target.value))
      if (level === 1) {
        expect(t.answers).toHaveLength(1)
        continue
      }
      const n = unknownNames(t.beam.supports)
      expect(t.answers.map((a) => a.name)).toEqual([t.target.name, n.y, n.x])
      const re = t.reactions
      const expected = re.kind === 'festlos' ? [re.los, re.festY, re.festX] : re.kind === 'einspannung' ? [re.m, re.y, re.x] : []
      expect(t.answers.map((a) => a.value)).toEqual(expected.map(ratToNumber))
      for (const a of t.answers) {
        expect(a.decimals).toBeNull()
        expect(a.exact).toBe(a.value)
      }
    }
  })

  it('Stufe 4: gerundet wie im Lösungsweg, genauer Wert aus der Lösung, Betrag und Winkel mit eigener Rechnung', () => {
    for (const t of HIGH) {
      const value = (name: string) => t.solution.values[t.solution.unknowns.findIndex((u) => u.name === name)]
      const [target, fy, fx, mag, angle] = t.answers
      expect(target.name).toBe(t.target.name)
      expect(target.exact).toBeCloseTo(t.target.value, 9)
      expect(fy.name).toMatch(/^F_\{[AB]y\}$/)
      expect(fx.name).toMatch(/^F_\{[AB]x\}$/)
      for (const a of [target, fy, fx]) {
        expect(a.decimals).toBe(2)
        expect(Math.abs(a.exact - (value(a.name) ?? 0))).toBeLessThan(1e-9)
        // gezeigt: auf zwei Stellen, höchstens um die Rundung der gesuchten Größe daneben
        expect(Math.round(a.value * 100)).toBeCloseTo(a.value * 100, 6)
        expect(Math.abs(a.value - a.exact)).toBeLessThanOrEqual(0.011)
      }
      if (!mag) continue
      expect(t.answers).toHaveLength(5)
      expect(mag.exact).toBeCloseTo(Math.hypot(fx.exact, fy.exact), 9)
      expect(mag.value).toBeCloseTo(Math.round(Math.hypot(fx.value, fy.value) * 100) / 100, 9)
      // eigene Rechnung des Winkels: arctan des spitzen Winkels, dann der Quadrant
      const ref = (Math.atan(Math.abs(fy.exact) / Math.abs(fx.exact)) * 180) / Math.PI
      const own = fx.exact > 0 ? (fy.exact > 0 ? ref : 360 - ref) : fy.exact > 0 ? 180 - ref : 180 + ref
      expect(angle.exact).toBeCloseTo(own, 9)
      expect(angle.angle).toBe(true)
      expect(angle.decimals).toBe(1)
      expect(Math.abs(angle.value - polarAngle(fx.value, fy.value))).toBeLessThanOrEqual(0.05 + 1e-9)
    }
  })

  it('Kästchen: je Größe eines mit Namen und Einheit, Ziffern-Tipp zu jeder Größe', () => {
    for (const t of ALL.slice(0, 200)) {
      const free = prepareLagerFree(t.ref)
      expect(free.entries).toHaveLength(t.answers.length)
      free.entries!.forEach((g, i) => {
        expect(g.shape).toBe('number')
        expect(g.label).toBe(`${t.answers[i].name} =`)
        expect(g.suffix).toMatch(t.answers[i].angle ? /^\^\\circ$/ : /\\mathrm\{kN(\{\\cdot\}m)?\}$/)
      })
      expect(free.digits?.map((d) => d.label)).toEqual(t.answers.map((a) => a.name))
    }
  })

  it('Einspannmoment in kN·m, Kräfte in kN', () => {
    for (const t of ALL) for (const a of t.answers) expect(a.unit).toBe(a.angle ? '^\\circ' : a.name.startsWith('M') ? '\\mathrm{kN{\\cdot}m}' : '\\mathrm{kN}')
  })
})

describe('Lagerkräfte frei: Prüfen', () => {
  it('richtige Werte gelten: als Kommazahl, in den Stufen 1 bis 3 auch als gekürzter Bruch', () => {
    for (const t of ALL) {
      expect(checkMechEntries(t.answers, rightInput(t.answers)).kind, t.form).toBe('correct')
      if (t.ref.level >= 4) continue
      const fractions = t.answers.map((a) => {
        const n = Math.round(a.value * 4)
        const d = n % 4 === 0 ? 1 : n % 2 === 0 ? 2 : 4
        const num = (n * d) / 4
        if (d === 1) return String(num)
        return num < 0 ? `-\\frac{${-num}}{${d}}` : `\\frac{${num}}{${d}}`
      })
      expect(checkMechEntries(t.answers, rows(fractions)).kind).toBe('correct')
    }
  })

  it('Stufe 4: bis 1 % bzw. 0,01 daneben gilt, um 3 % daneben heißt „Fast“, der genaue Wert gilt auch', () => {
    for (const t of HIGH) {
      const ok = t.answers.map((a) => typed(a.angle ? a.value + 0.2 : a.value + Math.max(0.009, 0.009 * Math.abs(a.value)) * (a.value < 0 ? -1 : 1), 4))
      expect(checkMechEntries(t.answers, rows(ok)).kind, t.form).toBe('correct')
      expect(checkMechEntries(t.answers, rows(t.answers.map((a) => typed(a.exact, 6)))).kind).toBe('correct')
      const target = t.answers[0]
      const off = target.value * 1.03
      if (target.wrongs.some((w) => Math.abs(w.value - off) <= Math.max(0.01 * Math.abs(off), 0.01) + 1e-9)) continue
      const input = rightInput(t.answers)
      input[0] = [typed(off)]
      const v = checkMechEntries(t.answers, input)
      expect(v.kind).toBe('unfinished')
      expect(v.title).toBe('Fast: Prüfe deine Rundung.')
      expect(marked(v.marks)).toEqual([0])
    }
  })

  it('Winkel um 360° gedreht: Richtung stimmt, zählt nicht als Fehler', () => {
    const withAngle = HIGH.filter((t) => t.answers.length === 5)
    expect(withAngle.length).toBeGreaterThan(30)
    for (const t of withAngle) {
      const input = rightInput(t.answers)
      input[4] = [typed(t.answers[4].value - 360, 1)]
      const v = checkMechEntries(t.answers, input)
      expect(v.kind).toBe('unfinished')
      expect(v.title).toBe('Fast: Die Richtung stimmt.')
    }
  })

  it('jeder typische Fehler wird erkannt und nur sein Kästchen markiert', () => {
    const seen = new Set<string>()
    for (const t of ALL)
      t.answers.forEach((a, i) => {
        for (const w of a.wrongs) {
          expect(MECH_ERROR_RULES.some((r) => r.id === w.rule)).toBe(true)
          const input = rightInput(t.answers)
          input[i] = [typed(w.value, a.decimals === null ? 2 : (a.decimals ?? 2) + 1)]
          const v = checkMechEntries(t.answers, input)
          expect(v.kind, `${t.form}: ${a.name} ${w.rule}`).toBe('wrong')
          expect(v.error?.id, `${t.form}: ${a.name} = ${w.value}`).toBe(w.rule)
          expect(marked(v.marks)).toEqual([i])
          seen.add(w.rule)
        }
      })
    // die Fehler der Rechenschritte kommen im freien Modus vor
    for (const rule of ['tm-aufloesen', 'tm-drehsinn', 'tm-hebelarm', 'tm-fy-vorzeichen', 'tm-last-vergessen', 'tm-fx-vergessen', 'tm-nicht-zerlegt', 'tm-betrag-summe', 'tm-winkel-quadrant', 'tm-winkel-vertauscht', 'tm-lager-senkrecht', 'tm-seil-umlenkung'])
      expect(seen, rule).toContain(rule)
  })

  it('Folgefehler: mit einem falschen ersten Wert richtig weitergerechnet (ungerundet, getippt gerundet) wird nicht angestrichen', () => {
    // eigene Rechnung aus dem Gleichgewicht, nicht aus den Folgewerten der Engine: Die Lasten bleiben, wie sie sind; die
    // Kraft des zweiten Lagers (Richtung θ, als Zug bzw. senkrecht zur Gleitfläche angenommen) geht mit dem falschen Wert s
    // statt mit dem richtigen S* in ΣF_x = 0 und ΣF_y = 0 ein: F_Ay(s) = F_Ay* − (s − S*) sin θ, F_Ax(s) = F_Ax* − (s − S*) cos θ.
    // Beim Fest- und Loslager der Stufen 1 bis 3 steht die Loslagerkraft senkrecht (θ = 90°), beim Einspannmoment hängen die
    // Kräfte nicht vom Moment ab.
    const ownAngle = (x: number, y: number) => {
      const ref = (Math.atan(Math.abs(y) / Math.abs(x)) * 180) / Math.PI
      return x > 0 ? (y >= 0 ? ref : 360 - ref) : x < 0 ? (y >= 0 ? 180 - ref : 180 + ref) : y > 0 ? 90 : 270
    }
    let followed = 0
    for (const delta of [2.537, -1.3217, 0.4111])
      for (const t of ALL) {
        if (t.answers.length < 2) continue
        const level = t.ref.level
        const along = level >= 4 ? 'solution' in t && t.solution.unknowns.find((u) => u.kind === 'along') : undefined
        const theta = level >= 4 ? (along && along.kind === 'along' ? along.dir.theta : null) : 'reactions' in t && t.reactions.kind === 'festlos' ? 90 : null
        const [first, fy, fx] = t.answers.map((a) => a.exact)
        // knapp daneben hieße „Fast: Prüfe deine Rundung“
        if (level >= 4 && Math.abs(delta) <= Math.max(0.05 * Math.abs(first), 0.05)) continue
        const s = first + delta
        const ownY = theta === null ? fy : fy - delta * Math.sin((theta * Math.PI) / 180)
        const ownX = theta === null ? fx : fx - delta * Math.cos((theta * Math.PI) / 180)
        const own = [s, ownY, ownX]
        if (t.answers.length === 5) own.push(Math.hypot(ownX, ownY), ownAngle(ownX, ownY))
        const input = own.map((x, i) => typed(x, t.answers[i].angle ? 1 : 2))
        const v = checkMechEntries(t.answers, rows(input))
        expect(v.kind, `${t.form}: ${input.join(' | ')}`).toBe('wrong')
        expect(marked(v.marks), `${t.form}: ${input.join(' | ')}`).toEqual([0])
        if (own.some((x, i) => i > 0 && Math.abs(x - t.answers[i].exact) > (t.answers[i].angle ? 0.5 : 0.02))) {
          expect(v.message).toMatch(/richtig weitergerechnet/)
          followed++
        }
      }
    expect(followed).toBeGreaterThan(600)
  })

  it('Folgefehler beim Winkel: 360° und 0° sind dieselbe Richtung', () => {
    const a = (name: string, value: number, extra: Partial<MechAnswer> = {}): MechAnswer => ({ name, unit: '\\mathrm{kN}', value, exact: value, decimals: 2, wrongs: [], ...extra })
    const answers = [
      a('F_{Ax}', 2),
      a('F_{Ay}', 1),
      a('F_A', Math.hypot(2, 1), { follow: { kind: 'magnitude', x: 0, y: 1 } }),
      a('\\alpha', polarAngle(2, 1), { unit: '^\\circ', decimals: 1, angle: true, follow: { kind: 'angle', x: 0, y: 1 } }),
    ]
    const v = checkMechEntries(answers, rows(['2{,}83', '0', '2{,}83', '360']))
    expect(v.kind).toBe('wrong')
    expect(marked(v.marks)).toEqual([0, 1])
  })

  it('Folgewert ohne falsche Quelle zählt nicht: falsches F_Ay bei richtigem ersten Wert wird markiert', () => {
    for (const t of ALL.filter((x) => x.answers.length >= 2)) {
      const input = rightInput(t.answers)
      input[1] = [typed(t.answers[1].value + 7.3)]
      const v = checkMechEntries(t.answers, input)
      expect(v.kind).toBe('wrong')
      expect(marked(v.marks)).toEqual([1])
    }
  })

  it('leere Kästchen: „Bisher richtig“, nichts eingetragen, unlesbar, nicht fertig', () => {
    for (const t of ALL.filter((x) => x.answers.length >= 3).slice(0, 60)) {
      const input = rightInput(t.answers).map((row, i) => (i === 0 ? row : ['']))
      const partial = checkMechEntries(t.answers, input)
      expect(partial.kind).toBe('unfinished')
      expect(partial.title).toBe('Bisher richtig.')
      expect(marked(partial.marks)).toEqual(t.answers.map((_, i) => i).filter((i) => i > 0))
      expect(checkMechEntries(t.answers, rows(t.answers.map(() => ''))).kind).toBe('unreadable')
      const letters = rightInput(t.answers)
      letters[1] = ['F']
      const unread = checkMechEntries(t.answers, letters)
      expect(unread.kind).toBe('unreadable')
      expect(marked(unread.marks)).toEqual([1])
    }
    // ungekürzter Bruch mit richtigem Wert: noch nicht fertig, zählt nicht als Fehler
    const t = LOW.find((x) => x.answers[0].value !== 0)!
    const input = rightInput(t.answers)
    input[0] = [`\\frac{${Math.round(t.answers[0].value * 8)}}{8}`]
    expect(checkMechEntries(t.answers, input).kind).toBe('unfinished')
  })
})

describe('Lagerkräfte frei: Eingabe lesen und Ziffern', () => {
  it('liest Kommazahlen, Brüche, mit Name, Einheit oder Gradzeichen', () => {
    expect(readMechEntry('3{,}25').value).toBe(3.25)
    expect(readMechEntry('3,25').value).toBe(3.25)
    expect(readMechEntry('-\\frac{13}{4}').value).toBe(-3.25)
    expect(readMechEntry('F_B=3{,}25').value).toBe(3.25)
    expect(readMechEntry('3{,}25\\,\\mathrm{kN}').value).toBe(3.25)
    expect(readMechEntry('3{,}25kN').value).toBe(3.25)
    expect(readMechEntry('-4{,}5\\,\\mathrm{kN{\\cdot}m}').value).toBe(-4.5)
    expect(readMechEntry('63{,}4^\\circ').value).toBeCloseTo(63.4, 12)
    expect(readMechEntry('63{,}4°').value).toBeCloseTo(63.4, 12)
    expect(readMechEntry('').problem).toBe('empty')
    expect(readMechEntry('F').problem).toMatch(/Gesucht ist eine Zahl/)
  })

  it('Ziffern ohne Komma, Einheit und Nullen am Anfang, mit Vorzeichen', () => {
    const a = (value: number, decimals: number | null): MechAnswer => ({ name: 'F_B', unit: '\\mathrm{kN}', value, exact: value, decimals, wrongs: [] })
    expect(answerDigits(a(3.25, null))).toEqual({ label: 'F_B', negative: false, digits: '325' })
    expect(answerDigits(a(-0.75, null))).toEqual({ label: 'F_B', negative: true, digits: '75' })
    expect(answerDigits(a(12, null))).toEqual({ label: 'F_B', negative: false, digits: '12' })
    expect(answerDigits(a(0, null))).toEqual({ label: 'F_B', negative: false, digits: '0' })
    expect(answerDigits(a(12.3, 2))).toEqual({ label: 'F_B', negative: false, digits: '123' })
    expect(answerDigits(a(0.07, 2))).toEqual({ label: 'F_B', negative: false, digits: '7' })
    expect(answerDigits(a(-10.05, 2))).toEqual({ label: 'F_B', negative: true, digits: '1005' })
  })

  it('Ziffern-Tipp passt zum Ergebnis, wie es die Aufgabe am Schluss zeigt', () => {
    const esc = (s: string) => s.replace(/[\\^${}()|[\]*+?.]/g, '\\$&')
    for (const t of ALL) {
      const free = prepareLagerFree(t.ref)
      free.digits!.forEach((d, i) => {
        const a = t.answers[i]
        const shown = t.resultText!.match(new RegExp(`${esc(a.name)} = (-?[0-9]+(?:\\{,\\}[0-9]+)?)`))
        // F_Ax = 0 ohne waagrechte Last steht in Stufe 1 bis 3 nicht im Ergebnis
        if (!shown) {
          expect(a.value).toBe(0)
          expect(d.digits).toBe('0')
          return
        }
        expect(d.digits).toBe(shown[1].replace('-', '').replace('{,}', '').replace(/^0+(?=\d)/, ''))
        expect(d.negative).toBe(shown[1].startsWith('-'))
      })
    }
  })
})
