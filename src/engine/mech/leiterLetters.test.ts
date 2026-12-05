import { describe, expect, it } from 'vitest'
import { ERRORS_BY_COURSE } from '../errorCatalog.ts'
import { evaluate } from '../expr/evaluate.ts'
import { MECH_CARD_LIST } from '../explain/mechCards.ts'
import type { GuidedStep } from '../guided/types.ts'
import { parseLatex } from '../parse/latex.ts'
import { createRng } from '../random/rng.ts'
import { blockSeed, formatTaskNumber } from '../tasks/taskNumber.ts'
import { varietyStats } from '../tasks/variety.ts'
import { MEHRTEILIG_BLOCK } from './gelenkTasks.ts'
import { LEITER_SHARE, type LeiterLetterTask, buildLeiterLetterTask, isLeiterRef } from './leiterLetters.ts'
import { type LetterEnv, type Poly, pAdd, pScale, pShift, pTex, pValue } from './letters.ts'
import { buildMechTask, prepareLagerFree } from './mechEngine.ts'
import type { Pt } from './planar.ts'

// Baustein „Mehrteilig mit Gelenk“ in Stufe 5, Stehleiter mit Seil (M11 Schritt 3c-2a). Gegenprobe: Gleichgewicht je Schenkel mit
// Zahlen für die Buchstaben und eigener Rechnung (Seil aus dem Bild: zieht an beiden Enden zum anderen Schenkel hin, Gelenkkräfte
// gegengleich, Boden glatt), angezeigte Gleichungen mit dem Einlesen der Mathe-Engine zurückgelesen und gelöst, Schritte und
// Texte, freier Modus, Bilder, Fehler, Karten, Anteil und Abwechslung.

const ref = (s: number) => ({ level: 5 as const, seed: blockSeed(MEHRTEILIG_BLOCK, s) })
const SAMPLE: LeiterLetterTask[] = Array.from({ length: 150 }, (_, i) => buildLeiterLetterTask(ref(i + 1)))
const ENVS: LetterEnv[] = Array.from({ length: 3 }, (_, i) => {
  const r = createRng(`tm5-leiter-test:${i}`)
  return { F: 0.5 + 3 * r.next(), G: 1, q: 1, M: 1, L: 0.6 + 2 * r.next() }
})
const tag = (t: LeiterLetterTask) => formatTaskNumber(t.ref)
const vars = (env: LetterEnv): Record<string, number> => ({ F: env.F, a: env.L })
const correctOf = (st: GuidedStep) => st.choices.find((c) => c.correct)!
const value = (t: LeiterLetterTask, name: string, env: LetterEnv) => pValue(t.values.get(name)!, env)
const NAMES = ['F_A', 'F_B', 'S', 'F_{Gx}', 'F_{Gy}']

// ---------------------------------------------------------------- eigene Gegenprobe

type Force = { readonly name: string; readonly at: Pt; readonly d: Pt; readonly part: 0 | 1 }

// alle Kräfte je Schenkel aus dem Bild der Aufgabe: Füße drücken senkrecht (glatter Boden), das Seil zieht an seinen Enden C und D
// zum anderen Ende hin, Gelenkkräfte am Schenkel positive in Achsrichtung, am anderen gegengleich
function forcesOf(t: LeiterLetterTask): Force[] {
  const ls = t.letterScene
  const seil = t.pairScene.links.find((l) => l.kind === 'seil')!
  if (seil.kind !== 'seil') throw new Error('kein Seil')
  const toward = (p: Pt, q: Pt) => {
    const n = Math.hypot(q.x - p.x, q.y - p.y)
    return { x: (q.x - p.x) / n, y: (q.y - p.y) / n }
  }
  const out: Force[] = ls.sups.map(({ s, part }) => ({ name: `F_${s.name}`, at: s.at, d: { x: 0, y: 1 }, part }))
  out.push({ name: 'S', at: seil.a, d: toward(seil.a, seil.b), part: 0 }, { name: 'S', at: seil.b, d: toward(seil.b, seil.a), part: 1 })
  for (const part of [0, 1] as const) {
    const k = t.positive === part ? 1 : -1
    out.push({ name: 'F_{Gx}', at: ls.hinge, d: { x: k, y: 0 }, part }, { name: 'F_{Gy}', at: ls.hinge, d: { x: 0, y: k }, part })
  }
  return out
}

function balance(t: LeiterLetterTask, k: 0 | 1, env: LetterEnv, p: Pt) {
  let fx = 0
  let fy = 0
  let m = 0
  const point = (at: Pt, px: number, py: number) => {
    fx += px
    fy += py
    m += (at.x - p.x) * env.L * py - (at.y - p.y) * env.L * px
  }
  for (const u of forcesOf(t)) if (u.part === k) point(u.at, value(t, u.name, env) * u.d.x, value(t, u.name, env) * u.d.y)
  for (const { l, part } of t.letterScene.loads) {
    if (part !== k) continue
    if (l.kind !== 'force') throw new Error('an der Leiter nur Einzelkräfte')
    point(l.at, 0, -pValue(l.mag, env))
  }
  return { fx, fy, m }
}

// ---------------------------------------------------------------- Formeln lesen

const plain = (tex: string) =>
  tex
    .replace(/^\$/, '')
    .replace(/\$$/, '')
    .replace(/^\\text\{[^}]*\}\\? ?/, '')
    .replace(/\\left\(/g, '(')
    .replace(/\\right\)/g, ')')
    .replace(/\{-\}/g, '-')

const parse = (t: LeiterLetterTask, tex: string) => {
  const parsed = parseLatex(tex)
  if (!parsed.ok) throw new Error(`${tag(t)}: ${tex} nicht lesbar: ${parsed.message}`)
  return parsed.expr
}

// „… = 0“ nach name aufgelöst; schon bekannte Größen stehen beim Namen da und bekommen ihren Wert aus der Engine
function solveFor(t: LeiterLetterTask, content: string, name: string, env: LetterEnv): number | null {
  let lhs = plain(content).replace(/ = 0$/, '')
  const known: Record<string, number> = {}
  ;[...NAMES]
    .filter((n) => n !== name)
    .sort((a, b) => b.length - a.length)
    .forEach((n, i) => {
      if (!lhs.includes(n)) return
      lhs = lhs.split(n).join(`k_{${i}}`)
      known[`k_${i}`] = value(t, n, env)
    })
  lhs = lhs.split(name).join('u')
  const expr = parse(t, lhs)
  const at = (u: number) => evaluate(expr, { ...vars(env), ...known, u })
  const a = at(1) - at(0)
  return Math.abs(a) < 1e-12 ? null : -at(0) / a
}

const termAfter = (t: LeiterLetterTask, tex: string, env: LetterEnv) => evaluate(parse(t, plain(tex).slice(plain(tex).lastIndexOf('=') + 1)), vars(env))
const close = (a: number, b: number) => Math.abs(a - b) <= 1e-7 * Math.max(1, Math.abs(a), Math.abs(b))
const stepOf = (t: LeiterLetterTask, id: string) => t.steps.find((s) => s.id === id)!
// Schenkel, an dem S und die Gelenkkräfte gerechnet werden (gegengleich)
const legOf = (t: LeiterLetterTask) => (t.positive === 0 ? 1 : 0)

// ---------------------------------------------------------------- Tests

describe('Stehleiter Stufe 5: Gegenprobe mit Zahlen', () => {
  it('Gleichgewicht je Schenkel in x, y und um den Ursprung, das Gelenk, beide Füße und beide Enden des Seils (eigene Rechnung)', () => {
    for (const t of SAMPLE)
      for (const env of ENVS.slice(0, 2)) {
        const seil = t.pairScene.links.find((l) => l.kind === 'seil')!
        const ends = seil.kind === 'seil' ? [seil.a, seil.b] : []
        for (const k of [0, 1] as const)
          for (const p of [{ x: 0, y: 0 }, t.letterScene.hinge, ...t.letterScene.sups.map((x) => x.s.at), ...ends]) {
            const b = balance(t, k, env, p)
            for (const r of [b.fx, b.fy, b.m]) expect(Math.abs(r), `${tag(t)} Schenkel ${k}`).toBeLessThan(1e-5)
          }
      }
  })

  it('fünf Unbekannte, alle in den Werten und im freien Modus; nur senkrechte Lasten, Füße auf glattem Boden', () => {
    for (const t of SAMPLE) {
      expect([...t.values.keys()].sort(), tag(t)).toEqual([...NAMES].sort())
      expect(t.answers.map((a) => a.name).sort(), tag(t)).toEqual([...NAMES].sort())
      for (const { l } of t.letterScene.loads) expect(l.kind === 'force' && l.dir.ux.n === 0n && l.dir.uy.n < 0n, tag(t)).toBe(true)
      for (const { s } of t.letterScene.sups) expect(s.kind === 'los' && s.dir.ux.n === 0n, tag(t)).toBe(true)
    }
  })

  it('Seil zieht, Füße drücken, keine Kraft ist null (bei allen Werten der Buchstaben)', () => {
    for (const t of SAMPLE)
      for (const env of ENVS) {
        for (const n of ['F_A', 'F_B', 'S']) expect(value(t, n, env), `${tag(t)} ${n}`).toBeGreaterThan(0)
        for (const n of NAMES) expect(Math.abs(value(t, n, env)), `${tag(t)} ${n}`).toBeGreaterThan(1e-6)
      }
  })
})

describe('Stehleiter Stufe 5: Schritte und Gleichungen', () => {
  it('Reihenfolge: ganze Leiter, Startgleichung, Momente am Ganzen, ΣF_y, Schenkel freischneiden, Momente um G, Gelenkkräfte, Probe', () => {
    for (const t of SAMPLE) expect(t.steps.map((s) => s.id), tag(t)).toEqual(['ganz', 'start', 'momente-1', 'wert-1', 'fy', `teil-${legOf(t)}`, 'momente-2', 'wert-2', 'gelenk', 'probe'])
  })

  it('jeder Schritt: drei oder vier verschiedene Antworten, genau eine richtig, falsche mit Fehler', () => {
    for (const t of SAMPLE)
      for (const s of t.steps) {
        expect(s.choices.length, `${tag(t)} ${s.id}`).toBeGreaterThanOrEqual(3)
        expect(s.choices.filter((c) => c.correct).length, `${tag(t)} ${s.id}`).toBe(1)
        expect(new Set(s.choices.map((c) => `${c.content}|${c.id}`)).size, `${tag(t)} ${s.id}`).toBe(s.choices.length)
        for (const c of s.choices) if (!c.correct) expect(c.errorRuleId, `${tag(t)} ${s.id}`).toBeTruthy()
      }
  })

  it('Startgleichung: Momente um einen Fuß an der ganzen Leiter; die erste Gleichung liefert die Kraft am anderen Fuß', () => {
    for (const t of SAMPLE) {
      const start = correctOf(stepOf(t, 'start')).content
      const m = /M\^\{\((A|B)\)\}/.exec(start)
      expect(m, tag(t)).not.toBeNull()
      expect(start, tag(t)).toContain('an der ganzen Leiter')
      const target = m![1] === 'A' ? 'F_B' : 'F_A'
      for (const env of ENVS) {
        const v = solveFor(t, correctOf(stepOf(t, 'momente-1')).content, target, env)
        expect(close(v!, value(t, target, env)), `${tag(t)} ${target}`).toBe(true)
      }
      // falsche Gleichungen liefern einen anderen Wert (oder die Unbekannte fehlt)
      for (const c of stepOf(t, 'momente-1').choices) {
        if (c.correct) continue
        const v = solveFor(t, c.content, target, ENVS[0])
        expect(v === null || !close(v, value(t, target, ENVS[0])), `${tag(t)} ${c.content}`).toBe(true)
      }
    }
  })

  it('ΣF_y an der ganzen Leiter liefert die Kraft am anderen Fuß; ΣF_x ist von selbst erfüllt', () => {
    for (const t of SAMPLE) {
      const fy = stepOf(t, 'fy')
      const content = plain(correctOf(fy).content)
      const name = content.split(' = ')[0]
      expect(['F_A', 'F_B'], tag(t)).toContain(name)
      for (const env of ENVS) expect(close(termAfter(t, content, env), value(t, name, env)), tag(t)).toBe(true)
      expect(([] as string[]).concat(fy.established ?? []).some((e) => e.includes('von selbst erfüllt')), tag(t)).toBe(true)
    }
  })

  it('Momente um G am Schenkel liefern S; die Seilkraft hat als Hebelarm den Höhenunterschied zu G', () => {
    for (const t of SAMPLE) {
      const st = stepOf(t, 'momente-2')
      expect(st.question, tag(t)).toContain(`am ${legOf(t) === 0 ? 'linken' : 'rechten'} Schenkel`)
      expect(st.question, tag(t)).toContain('M^{(G)}')
      for (const env of ENVS) expect(close(solveFor(t, correctOf(st).content, 'S', env)!, value(t, 'S', env)), tag(t)).toBe(true)
      for (const c of st.choices) {
        if (c.correct) continue
        const v = solveFor(t, c.content, 'S', ENVS[1])
        expect(v === null || !close(v, value(t, 'S', ENVS[1])), `${tag(t)} ${c.content}`).toBe(true)
      }
      expect(correctOf(stepOf(t, 'wert-2')).content, tag(t)).toContain(pTex(t.values.get('S')!, 'a'))
    }
  })

  it('Gelenkkräfte am Schenkel, an dem sie gegengleich wirken; Probe am anderen Schenkel um seinen Fuß', () => {
    for (const t of SAMPLE) {
      const g = correctOf(stepOf(t, 'gelenk')).content
      expect(g, tag(t)).toContain(`F_{Gx} = ${pTex(t.values.get('F_{Gx}')!, 'a')}`)
      expect(g, tag(t)).toContain(`F_{Gy} = ${pTex(t.values.get('F_{Gy}')!, 'a')}`)
      const other = legOf(t) === 0 ? 1 : 0
      const foot = t.letterScene.sups.find((x) => x.part === other)!.s.name
      expect(correctOf(stepOf(t, 'probe')).content, tag(t)).toBe(`$\\sum M^{(${foot})} = 0$ am ${other === 0 ? 'linken' : 'rechten'} Schenkel`)
    }
  })

  it('Texte nennen Schenkel und Leiter, nie Teil oder Tragwerk (auch in den Antworten)', () => {
    for (const t of SAMPLE)
      for (const s of t.steps) {
        const texts = [s.question, s.hint, s.explanation.detailed, s.explanation.short, ...s.choices.map((c) => c.content)]
        for (const x of texts) expect(x, `${tag(t)} ${s.id}`).not.toMatch(/\bTeil\b|Tragwerk/)
      }
  })

  // Prüfung vom 05.12.2026: Die allgemeinen Fehlertexte passten an der Leiter nicht (am Schenkel um G steht auch S; das Seil fehlte)
  it('Fehlertexte nennen das Seil: Gelenk am Ganzen, vergessene Kraft, Kraft des anderen Schenkels', () => {
    const LEG = new Set(['momente-2', 'wert-2', 'gelenk', 'probe'])
    const whys = (rule: string, leg?: boolean) =>
      SAMPLE.flatMap((t) => t.steps.filter((s) => leg === undefined || LEG.has(s.id) === leg).flatMap((s) => s.choices.filter((c) => c.errorRuleId === rule).map((c) => c.whyWrong!.detailed)))
    const amGanzen = whys('tm-gelenk-am-ganzen')
    expect(amGanzen.length).toBe(SAMPLE.length)
    for (const w of amGanzen) {
      expect(w).toContain('$F_A$ und $F_B$')
      expect(w).toContain('Seilkraft $S$')
      expect(w).not.toMatch(/nur die Lagerkräfte/)
    }
    // am Schenkel gehören Seil und Gelenk in die Summe, an der ganzen Leiter sind sie innen
    const atLeg = whys('tm-last-vergessen', true)
    const whole = whys('tm-last-vergessen', false)
    expect(atLeg.length).toBeGreaterThan(0)
    expect(whole.length).toBeGreaterThan(0)
    for (const w of atLeg) expect(w).toContain('die Seilkraft $S$ und die Gelenkkräfte')
    for (const w of whole) {
      expect(w).toContain('die Kräfte an beiden Füßen (Gelenk und Seil sind innen)')
      expect(w).not.toMatch(/Lagerkräfte/)
    }
    const fremd = whys('tm-gelenk-fremde-last')
    expect(fremd.length).toBeGreaterThan(0)
    for (const w of fremd) expect(w).toContain('über das Gelenk und das Seil')
  })
})

describe('Stehleiter Stufe 5: frei', () => {
  const check = (t: LeiterLetterTask, input: readonly string[]) => prepareLagerFree(t.ref).checkEntries!(input.map((x) => [x]))
  const right = (t: LeiterLetterTask) => t.answers.map((a) => pTex(a.value, 'a'))
  const mine = SAMPLE.filter((t) => isLeiterRef(t.ref)).slice(0, 25)

  it('Nummern der Stehleiter: frei mit den fünf Größen, Ergebnisse der Engine gelten, jeder typische Fehler nur in seinem Kästchen', () => {
    expect(mine.length).toBeGreaterThan(10)
    let tested = 0
    for (const t of mine) {
      expect(prepareLagerFree(t.ref).keyboard, tag(t)).toEqual({ kind: 'rearrange', letters: ['F', 'a'], root: false })
      expect(check(t, right(t)).kind, tag(t)).toBe('correct')
      t.answers.forEach((a, i) =>
        a.wrongs.forEach((w) => {
          const input = right(t)
          input[i] = pTex(w.value, 'a')
          const v = check(t, input)
          expect(v.kind, `${tag(t)} ${a.name}: ${input[i]}`).toBe('wrong')
          expect(v.marks!.map((m) => m[0]), `${tag(t)} ${a.name}`).toEqual(t.answers.map((_, j) => j === i))
          tested++
        }),
      )
    }
    expect(tested).toBeGreaterThan(100)
  })

  it('Folgefehler über jede Größe der Kette: nur die falsche ist markiert', () => {
    let tested = 0
    for (const t of mine)
      t.answers.forEach((a, j) => {
        const shift: Poly[] = t.answers.map(() => [])
        shift[j] = a.value
        t.answers.forEach((b, i) => {
          if (i <= j || !b.follow) return
          shift[i] = pAdd(...b.follow.map((f) => pScale(pShift(shift[f.from], f.pow ?? 0), f.slope)))
        })
        const input = t.answers.map((b, i) => pTex(pAdd(b.value, shift[i]), 'a'))
        const v = check(t, input)
        expect(v.kind, `${tag(t)} ${a.name}`).toBe('wrong')
        expect(v.marks!.map((m) => m[0]), `${tag(t)} ${a.name}: ${input.join(' | ')}`).toEqual(t.answers.map((_, i) => i === j))
        if (shift.some((x, i) => i > j && x.length > 0)) tested++
      })
    expect(tested).toBeGreaterThan(60)
  })
})

describe('Stehleiter Stufe 5: Bilder, Fehler, Karten', () => {
  it('Bild der Aufgabe: Leiter mit Gelenk, Seil, Füßen, Maßketten in a; Ergebnis: getrennte Schenkel mit allen Kräften', () => {
    for (const t of SAMPLE) {
      const fig = t.statics
      const ls = t.letterScene
      expect(fig.hinges, tag(t)).toEqual([ls.hinge])
      expect(fig.ties?.length, tag(t)).toBe(1)
      expect(fig.points.map((p) => p.name).sort(), tag(t)).toEqual(['A', 'B', 'C', 'D', 'G'])
      for (const x of [0, ls.hinge.x, ...ls.loads.map(({ l }) => (l.kind === 'force' ? l.at.x : -1))]) expect(fig.dimsX, tag(t)).toContain(x)
      expect(fig.dimsY, tag(t)).toContain(ls.hinge.y)
      for (const l of [...fig.dimLabelsX!, ...(fig.dimLabelsY ?? [])]) expect(l, tag(t)).toMatch(/a$/)
      expect(fig.loads.map((l) => (l.kind === 'force' ? l.label : '')).sort(), tag(t)).toEqual(ls.loads.map(({ l }) => (l.kind === 'force' ? l.label : '')).sort())
      const labels = (t.resultStatics.reactions ?? []).map((r) => r.label).sort()
      expect(labels, tag(t)).toEqual(forcesOf(t).map((u) => u.name).sort())
    }
  })

  it('jeder Fehler steht im Katalog der Lagerkräfte und auf einer Lernkarte; Gelenk am Ganzen und Seil auf Druck kommen vor', () => {
    const catalog = new Set(ERRORS_BY_COURSE['tm-lager'].map((e) => e.id))
    const onCards = new Set(MECH_CARD_LIST.flatMap((c) => c.errors))
    const used = new Set<string>()
    for (const t of SAMPLE) {
      for (const s of t.steps) for (const c of s.choices) if (c.errorRuleId) used.add(c.errorRuleId)
      for (const a of t.answers) for (const w of a.wrongs) used.add(w.rule)
    }
    for (const id of used) {
      expect(catalog.has(id), id).toBe(true)
      expect(onCards.has(id), id).toBe(true)
    }
    for (const id of ['tm-gelenk-am-ganzen', 'tm-gelenk-fremde-last', 'tm-frei-seil-druck', 'tm-frei-gleich', 'tm-frei-innen']) expect(used.has(id), id).toBe(true)
  })

  it('Lernkarten der Schritte gibt es; die Karte „Stehleiter“ zeigt eine Stehleiter der Lagerkräfte', () => {
    const ids = new Set(MECH_CARD_LIST.map((c) => c.id))
    for (const t of SAMPLE) for (const c of t.cards) expect(ids.has(c), c).toBe(true)
    const card = MECH_CARD_LIST.find((c) => c.id === 'tm-stehleiter')!
    const lager = card.examples.flatMap((e) => ('mech' in e && e.mech.block === MEHRTEILIG_BLOCK ? [e.mech] : []))
    expect(lager.length).toBe(1)
    const t = buildMechTask({ level: 5, seed: blockSeed(lager[0].block, lager[0].seed) }) as LeiterLetterTask
    expect(t.cards).toContain('tm-stehleiter')
    expect(t.letterScene.plan).toBe('leiter')
  })
})

describe('Stehleiter Stufe 5: Anteil und Abwechslung', () => {
  it('etwa jede vierte Nummer des Bausteins ist eine Stehleiter; die App baut dann sie', () => {
    const refs = Array.from({ length: 400 }, (_, i) => ref(i + 1))
    const share = refs.filter(isLeiterRef).length / refs.length
    expect(share).toBeGreaterThan(LEITER_SHARE - 0.07)
    expect(share).toBeLessThan(LEITER_SHARE + 0.07)
    for (const r of refs.slice(0, 60)) expect(buildMechTask(r).form.includes('|leiter|'), formatTaskNumber(r)).toBe(isLeiterRef(r))
    expect(isLeiterRef({ level: 4, seed: blockSeed(MEHRTEILIG_BLOCK, 3) })).toBe(false)
  })

  it('alle Größen der Leiter, Lasten auf beiden Schenkeln, eine und zwei Lasten, S am linken und am rechten Schenkel', () => {
    const tags = new Set(SAMPLE.map((t) => t.form.split('|')[4].replace(/g\d+/, '').replace(/r\d+$/, '')))
    expect(tags.size).toBe(4)
    const share = (f: (t: LeiterLetterTask) => boolean) => SAMPLE.filter(f).length / SAMPLE.length
    expect(share((t) => t.letterScene.loads.length === 2)).toBeGreaterThan(0.15)
    expect(share((t) => t.letterScene.loads.some((x) => x.part === 0))).toBeGreaterThan(0.3)
    expect(share((t) => t.letterScene.loads.some((x) => x.part === 1))).toBeGreaterThan(0.3)
    expect(share((t) => legOf(t) === 0)).toBeGreaterThan(0.3)
    expect(share((t) => legOf(t) === 1)).toBeGreaterThan(0.3)
  })

  // Kennzahlen aus docs/PLAN-M2b.md, für die Stehleiter allein schwächer (eine Gestalt): mindestens 60 Formen unter 150, keine
  // öfter als 4 %; zusammen mit den Aufgaben aus zwei Teilen wie überall
  it('Abwechslung: Stehleiter allein und der ganze Baustein in Stufe 5', () => {
    const own = varietyStats(SAMPLE.map((t) => t.form))
    expect(own.distinct).toBeGreaterThanOrEqual(60)
    expect(own.maxShare).toBeLessThanOrEqual(0.04)
    const all = varietyStats(Array.from({ length: 200 }, (_, i) => buildMechTask(ref(i + 1)).form))
    expect(all.distinct).toBeGreaterThanOrEqual(100)
    expect(all.maxShare).toBeLessThanOrEqual(0.03)
  })
})
