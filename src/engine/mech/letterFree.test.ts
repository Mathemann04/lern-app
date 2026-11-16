import { describe, expect, it } from 'vitest'
import { parseLatex } from '../parse/latex.ts'
import { blockSeed } from '../tasks/taskNumber.ts'
import { MECH_BLOCK_IDS, type MechBlock } from './frameTasks.ts'
import { checkLetterEntries, hasDim, prepareLetterFreeTask, readLetterEntry } from './letterFree.ts'
import { type LetterTask, buildLetterTask } from './letterTasks.ts'
import { LETTER_TEX, pScale, pTex } from './letters.ts'
import { prepareLagerFree } from './mechEngine.ts'
import { rat } from '../rational.ts'

// Freier Modus der Stufe 5 (M11 Schritt 1b-2c): Terme eintippen. Richtig in jeder gleichwertigen Form, typische Fehler und
// Folgefehler erkannt, Einheitenprobe, gerundete Kommazahlen als „Fast“, fremde Buchstaben nicht lesbar.

const task = (block: MechBlock, s: number) => buildLetterTask({ level: 5, seed: blockSeed(block, s) })
const SAMPLE: LetterTask[] = MECH_BLOCK_IDS.flatMap((block) => Array.from({ length: 25 }, (_, i) => task(block, i + 1)))
const check = (t: LetterTask, input: readonly string[]) =>
  checkLetterEntries(
    t.answers,
    t.letters,
    t.frame.unit,
    input.map((x) => [x]),
  )
const right = (t: LetterTask) => t.answers.map((a) => pTex(a.value, t.frame.unit))

describe('Lagerkräfte Stufe 5 frei: Kästchen und Werte', () => {
  it('je gesuchter Größe ein Kästchen, Tastatur mit den Buchstaben der Aufgabe', () => {
    for (const t of SAMPLE) {
      const free = prepareLagerFree(t.ref)
      expect(free.entries!.map((e) => e.label)).toEqual(t.answers.map((a) => `${a.name} =`))
      expect(free.keyboard).toEqual({ kind: 'rearrange', letters: [...t.letters.map((l) => LETTER_TEX[l]), t.frame.unit], root: false })
      expect(free.digits).toBeUndefined()
      // die Buchstaben der Aufgabe sind genau die der Lasten (und beim Grenzfall die offene Last)
      for (const a of t.answers) for (const m of a.value) expect(t.letters, `${a.name}`).toContain(m.letter)
    }
  })

  it('Antworten je Art: allgemein alle Lagerkräfte, Grenzfall Lagerkraft und Grenze, Überlagern die Lastfälle dazu', () => {
    for (const t of SAMPLE) {
      const names = t.answers.map((a) => a.name)
      if (t.kind === 'allgemein') expect(names[0]).toBe(t.target.name)
      if (t.kind === 'grenzfall') expect(names).toHaveLength(2)
      if (t.kind === 'ueberlagern') expect(names.slice(0, 3)).toEqual([`${t.target.name}\\,{\\scriptsize\\text{(Lastfall 1)}}`, `${t.target.name}\\,{\\scriptsize\\text{(Lastfall 2)}}`, t.target.name])
      for (const a of t.answers) if (t.values.has(a.name)) expect(a.value).toEqual(t.values.get(a.name))
    }
  })
})

describe('Lagerkräfte Stufe 5 frei: Prüfen', () => {
  it('die Ergebnisse der Engine gelten, auch umgeformt (Bruch zusammen, Kommazahl, andere Reihenfolge)', () => {
    for (const t of SAMPLE) {
      expect(check(t, right(t)).kind, t.form).toBe('correct')
      // anders geschrieben: ganzer Term über einem Nenner bzw. Summanden vertauscht
      const swapped = t.answers.map((a) => {
        const parts = a.value.map((m) => pTex([m], t.frame.unit))
        return parts.length > 1 ? `${parts.slice(1).join('+')}+${parts[0]}`.replace(/\+-/g, '-') : parts.length === 1 ? parts[0] : '0'
      })
      expect(check(t, swapped).kind, `${t.form}: ${swapped.join(' | ')}`).toBe('correct')
    }
    const t = SAMPLE.find((x) => x.answers[0].value.length === 1 && x.answers[0].value[0].letter === 'F' && x.answers[0].value[0].pow === 0 && x.answers[0].value[0].coef.d === 4n)
    if (t) {
      const c = t.answers[0].value[0].coef
      const dec = (Number(c.n) / Number(c.d)).toString().replace('.', ',')
      expect(check(t, [`${dec}F`]).kind).toBe('unfinished')
      expect(check(t, [`${dec}F`]).title).toBe('Bisher richtig.')
    }
  })

  it('jeder typische Fehler wird erkannt und nur sein Kästchen markiert', () => {
    let tested = 0
    for (const t of SAMPLE)
      t.answers.forEach((a, i) => {
        for (const w of a.wrongs) {
          const input = right(t)
          input[i] = pTex(w.value, t.frame.unit)
          const v = check(t, input)
          // ein anderer Fehler mit demselben Wert kann zuerst gefunden werden; die Folgewerte bleiben richtig
          expect(v.kind, `${t.form} ${a.name}: ${input[i]}`).toBe('wrong')
          expect(v.error, `${t.form} ${a.name}: ${input[i]}`).toBeDefined()
          expect(v.marks![i]).toEqual([true])
          tested++
        }
      })
    expect(tested).toBeGreaterThan(300)
  })

  it('Folgefehler: mit einem falschen ersten Wert richtig weitergerechnet wird nicht angestrichen', () => {
    let tested = 0
    for (const t of SAMPLE.filter((x) => x.kind === 'allgemein')) {
      const a0 = t.answers[0]
      const fy = t.answers[1]
      if (!fy.follow) continue
      const wrong0 = pScale(a0.value, rat(2))
      // F_Ay mit dem falschen ersten Wert: richtiger Wert + Steigung · (falsch − richtig)
      const shift = pScale(a0.value, fy.follow[0].slope)
      const followed = [...fy.value, ...shift]
      const input = right(t)
      input[0] = pTex(wrong0, t.frame.unit)
      input[1] = pTex(followed, t.frame.unit)
      const v = check(t, input)
      expect(v.kind).toBe('wrong')
      expect(v.marks![0]).toEqual([true])
      expect(v.marks![1]).toEqual([false])
      tested++
    }
    expect(tested).toBeGreaterThan(20)
  })

  it('Folgefehler beim Grenzfall: aus einer falschen Lagerkraft richtig die Grenze gerechnet wird nicht angestrichen', () => {
    let tested = 0
    for (const t of SAMPLE.filter((x) => x.kind === 'grenzfall')) {
      const lim = t.limit!
      const R = t.answers[0]
      for (const w of R.wrongs) {
        // nur falsche Werte, in denen die Last einmal und als Kraft vorkommt (sonst rechnet der Test die Grenze nicht so einfach)
        const withLetter = w.value.filter((m) => m.letter === lim.letter)
        const c = withLetter[0]
        if (withLetter.length !== 1 || c.pow !== 0) continue
        // Grenze aus dem falschen R: R = 0 nach dem Buchstaben aufgelöst
        const rest = w.value.filter((m) => m !== c)
        if (rest.length === 0) continue
        const bound = pScale(rest, rat(-c.coef.d, c.coef.n))
        const v = check(t, [pTex(w.value, t.frame.unit), pTex(bound, t.frame.unit)])
        expect(v.kind).toBe('wrong')
        expect(v.marks![0], `${t.form}: ${w.rule}`).toEqual([true])
        expect(v.marks![1], `${t.form}: ${w.rule}`).toEqual([false])
        tested++
      }
    }
    expect(tested).toBeGreaterThan(20)
  })

  it('gerundete Kommazahlen statt Brüchen: „Fast“, auch wenn sich die Glieder fast aufheben', () => {
    let tested = 0
    for (const t of SAMPLE) {
      const a = t.answers[0]
      // nur Brüche ohne endliche Kommazahl (Drittel, Siebtel …)
      const repeating = (d: bigint) => {
        let x = d
        while (x % 2n === 0n) x /= 2n
        while (x % 5n === 0n) x /= 5n
        return x > 1n
      }
      if (!a.value.some((m) => repeating(m.coef.d))) continue
      const rounded = a.value
        .map((m, i) => {
          const v = (Math.round((Number(m.coef.n) / Number(m.coef.d)) * 1000) / 1000).toString().replace('.', ',')
          const sym = pTex([{ ...m, coef: rat(1) }], t.frame.unit)
          return `${i > 0 && !v.startsWith('-') ? '+' : ''}${v}\\cdot ${sym}`
        })
        .join('')
      const input = right(t)
      input[0] = rounded
      const v = check(t, input)
      expect(v.kind, `${t.form}: ${rounded}`).toBe('unfinished')
      expect(v.title).toBe('Fast: Schreibe die Zahlen genau.')
      tested++
    }
    expect(tested).toBeGreaterThan(20)
  })

  it('Einheitenprobe: ein Glied mit falscher Einheit heißt „Einheiten passen nicht“', () => {
    let tested = 0
    for (const t of SAMPLE) {
      const a = t.answers[0]
      const m = a.value.find((x) => x.letter === 'q' || x.letter === 'M')
      if (!m) continue
      const input = right(t)
      // eine Länge zu viel bei einem Glied, das sonst nicht vorkommt
      const odd = a.value.map((x) => (x === m ? { ...x, pow: x.pow + 1 } : x))
      input[0] = pTex(odd, t.frame.unit)
      const v = check(t, input)
      expect(v.kind).toBe('wrong')
      if (!a.wrongs.some((w) => w.rule === 'tm-einheit')) expect(v.error?.id, input[0]).toBe('tm-einheit')
      tested++
    }
    expect(tested).toBeGreaterThan(30)
  })

  it('leere Kästchen: „Bisher richtig“, nichts eingetragen; fremde Buchstaben nicht lesbar', () => {
    const t = SAMPLE[0]
    const input = right(t)
    input[input.length - 1] = ''
    expect(check(t, input).title).toBe('Bisher richtig.')
    expect(check(t, input.map(() => '')).kind).toBe('unreadable')
    const v = check(t, ['3x'])
    expect(v.kind).toBe('unreadable')
    expect(v.message).toContain('$x$')
  })
})

describe('Lagerkräfte Stufe 5 frei: Eingabe lesen und Einheiten', () => {
  it('liest Terme mit Namen davor und alle Schreibweisen der Tastatur', () => {
    const letters = ['F', 'q', 'M'] as const
    for (const raw of ['F_B = \\frac{3}{4}F + \\frac{1}{2}q_0a', '\\frac{3F}{4}+\\frac{q_{0}a}{2}', '0,75F+0,5q_0\\cdot a', '\\frac{1}{2}q_0 a+\\frac{3}{4}F']) {
      const r = readLetterEntry(raw, letters, 'a')
      expect(r.problem, raw).toBeNull()
    }
    const a = readLetterEntry('\\frac{3}{4}F + \\frac{1}{2}q_0a', letters, 'a').values!
    const b = readLetterEntry('0,5q_0a+0,75F', letters, 'a').values!
    expect(a).toEqual(b)
    expect(readLetterEntry('2G', letters, 'a').problem).toContain('$G$')
  })

  it('Einheitenprobe: Kraft und Moment unterschieden', () => {
    const e = (s: string) => {
      const p = parseLatex(s)
      if (!p.ok) throw new Error(s)
      return p.expr
    }
    expect(hasDim(e('F + q_0a - \\frac{M_0}{a}'), 'force', 'a')).toBe(true)
    expect(hasDim(e('Fa + q_0a^2 - M_0'), 'moment', 'a')).toBe(true)
    expect(hasDim(e('F + q_0'), 'force', 'a')).toBe(false)
    expect(hasDim(e('Fa'), 'force', 'a')).toBe(false)
    expect(hasDim(e('\\frac{q_0l}{2}'), 'force', 'l')).toBe(true)
    expect(hasDim(e('0'), 'force', 'a')).toBe(true)
  })
})

describe('Lagerkräfte Stufe 5 frei: Anschluss', () => {
  it('freier Modus der Stufe 5 über die Engine der Tätigkeit', () => {
    const t = SAMPLE[3]
    const free = prepareLagerFree(t.ref)
    expect(free.checkEntries!(right(t).map((x) => [x])).kind).toBe('correct')
    expect(prepareLetterFreeTask(t.answers, t.letters, t.frame.unit).entries).toHaveLength(t.answers.length)
  })
})
