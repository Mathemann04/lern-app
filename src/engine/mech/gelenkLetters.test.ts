import { describe, expect, it } from 'vitest'
import { ERRORS_BY_COURSE } from '../errorCatalog.ts'
import { evaluate } from '../expr/evaluate.ts'
import { MECH_CARD_LIST } from '../explain/mechCards.ts'
import type { GuidedStep } from '../guided/types.ts'
import { parseLatex } from '../parse/latex.ts'
import { createRng } from '../random/rng.ts'
import { ratToNumber } from '../rational.ts'
import { LAGER_PLAYABLE_COMBOS } from '../tasks/blocks.ts'
import { blockSeed, formatTaskNumber, parseTaskNumber } from '../tasks/taskNumber.ts'
import { varietyStats } from '../tasks/variety.ts'
import { MECH_ERROR_RULES } from './errorRules.ts'
import { type MehrteiligLetterTask, buildGelenkLetterTask } from './gelenkLetters.ts'
import { MEHRTEILIG_BLOCK } from './gelenkTasks.ts'
import { type LetterEnv, type Poly, pAdd, pDim, pScale, pShift, pTex, pValue } from './letters.ts'
import { buildMechTask, hasLagerFreeTask, mechTaskBlocks, nextLagerSeed, prepareLagerFree } from './mechEngine.ts'
import { isLeiterRef } from './leiterLetters.ts'
import { isDreiRef } from './dreiLetters.ts'
import type { Pt } from './planar.ts'

// Baustein „Mehrteilig mit Gelenk“ in Stufe 5 (M11 Schritt 3c-1): zwei Teile mit einem Gelenk, alles mit Buchstaben, auch mit
// Streckenlast über dem Gelenk. Gegenprobe: Gleichgewicht je Teil mit Zahlen für die Buchstaben und eigener Rechnung
// (Streckenlast numerisch integriert, Gelenkkräfte gegengleich), die angezeigten Gleichungen und Werte mit dem Einlesen der
// Mathe-Engine zurückgelesen und gelöst, Gleichungssystem, Probe, Streckenlast über dem Gelenk, freier Modus mit Folgefehlern
// und typischen Fehlern, Bilder, Fehler, Lernkarten, Anschluss und Abwechslung.

const ref = (s: number) => ({ level: 5 as const, seed: blockSeed(MEHRTEILIG_BLOCK, s) })
const task = (s: number) => buildGelenkLetterTask(ref(s))
// die ersten 200 Nummern mit zwei Teilen (seit Schritt 3c-2a ist etwa jede vierte Nummer eine Stehleiter, leiterLetters.test.ts;
// seit Schritt 3c-2b ein Teil der übrigen drei Teile, dreiLetters.test.ts)
const SEEDS: number[] = []
for (let s = 1; SEEDS.length < 200; s++) if (!isLeiterRef(ref(s)) && !isDreiRef(ref(s))) SEEDS.push(s)
const SAMPLE: MehrteiligLetterTask[] = SEEDS.map(task)
// seltene Fälle (Gleichungssystem, etwa 6 %) aus doppelt so vielen Nummern, damit die Stichprobe groß genug ist
const WIDE: MehrteiligLetterTask[] = [...SAMPLE]
for (let s = SEEDS[SEEDS.length - 1] + 1; WIDE.length < 400; s++) if (!isLeiterRef(ref(s)) && !isDreiRef(ref(s))) WIDE.push(task(s))
const ENVS: LetterEnv[] = Array.from({ length: 3 }, (_, i) => {
  const r = createRng(`tm5-gelenk-test:${i}`)
  return { F: 0.5 + 3 * r.next(), G: 0.5 + 3 * r.next(), q: 0.5 + 3 * r.next(), M: 0.5 + 3 * r.next(), L: 0.6 + 2 * r.next() }
})
const close = (a: number, b: number, tol = 1e-7) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b))
const tag = (t: MehrteiligLetterTask) => formatTaskNumber(t.ref)
const vars = (env: LetterEnv): Record<string, number> => ({ F: env.F, G: env.G, q_0: env.q, M_0: env.M, a: env.L })
const correctOf = (st: GuidedStep) => st.choices.find((c) => c.correct)!
const value = (t: MehrteiligLetterTask, name: string, env: LetterEnv) => pValue(t.values.get(name)!, env)

// ---------------------------------------------------------------- eigene Gegenprobe

type Force = { readonly name: string; readonly at: Pt; readonly d: Pt | null; readonly part: 0 | 1 }
const num = (r: { readonly n: bigint; readonly d: bigint }) => Number(r.n) / Number(r.d)

// alle Unbekannten je Teil aus der Lagertabelle: Festlager zwei Kräfte, Einspannung dazu ein Moment, Loslager, Pendelstütze und
// Seil eine Kraft in ihrer Richtung; Gelenkkräfte am Teil positive in Achsrichtung, am anderen gegengleich (d: null = Moment)
function unknownsOf(t: MehrteiligLetterTask): Force[] {
  const ls = t.letterScene
  const out: Force[] = []
  for (const { s, part } of ls.sups) {
    if (s.kind === 'fest' || s.kind === 'einspannung') {
      out.push({ name: `F_{${s.name}x}`, at: s.at, d: { x: 1, y: 0 }, part }, { name: `F_{${s.name}y}`, at: s.at, d: { x: 0, y: 1 }, part })
      if (s.kind === 'einspannung') out.push({ name: `M_${s.name}`, at: s.at, d: null, part })
    } else out.push({ name: s.kind === 'los' ? `F_${s.name}` : 'S', at: s.at, d: { x: num(s.dir.ux), y: num(s.dir.uy) }, part })
  }
  for (const part of [0, 1] as const) {
    const k = t.partsScene.positive === part ? 1 : -1
    out.push({ name: 'F_{Gx}', at: ls.hinge, d: { x: k, y: 0 }, part }, { name: 'F_{Gy}', at: ls.hinge, d: { x: 0, y: k }, part })
  }
  return out
}

// Rest von ΣF_x, ΣF_y und ΣM um p (in Rasterschritten) am Teil k, Längen in a
function balance(t: MehrteiligLetterTask, k: 0 | 1, env: LetterEnv, p: Pt) {
  let fx = 0
  let fy = 0
  let m = 0
  const point = (at: Pt, px: number, py: number) => {
    fx += px
    fy += py
    m += (at.x - p.x) * env.L * py - (at.y - p.y) * env.L * px
  }
  for (const u of unknownsOf(t)) {
    if (u.part !== k) continue
    const v = value(t, u.name, env)
    if (u.d === null) m += v
    else point(u.at, v * u.d.x, v * u.d.y)
  }
  for (const { l, part } of t.letterScene.loads) {
    if (part !== k) continue
    if (l.kind === 'moment') m += (l.ccw ? 1 : -1) * pValue(l.mag, env)
    else if (l.kind === 'force') point(l.at, pValue(l.mag, env) * num(l.dir.ux), pValue(l.mag, env) * num(l.dir.uy))
    else if (l.kind === 'line') {
      const steps = 2000
      const dx = (l.x2 - l.x1) / steps
      for (let s = 0; s < steps; s++) {
        const x = l.x1 + (s + 0.5) * dx
        const r = (x - l.x1) / (l.x2 - l.x1)
        const q = num(l.k) * env.q * (l.shape === 'rect' ? 1 : l.shape === 'rise' ? r : 1 - r)
        point({ x, y: l.y }, 0, -q * dx * env.L)
      }
    } else throw new Error('Seil über eine Rolle kommt hier nicht vor')
  }
  return { fx, fy, m }
}

// ---------------------------------------------------------------- Formeln lesen

// LaTeX der Anzeige für das Einlesen: Klammern, {-} am Anfang, „links:“ usw. davor
const plain = (tex: string) =>
  tex
    .replace(/^\$/, '')
    .replace(/\$$/, '')
    .replace(/^\\text\{[^}]*\}\\? ?/, '')
    .replace(/\\left\(/g, '(')
    .replace(/\\right\)/g, ')')
    .replace(/\{-\}/g, '-')

const parse = (t: MehrteiligLetterTask, tex: string) => {
  const parsed = parseLatex(tex)
  if (!parsed.ok) throw new Error(`${tag(t)}: ${tex} nicht lesbar: ${parsed.message}`)
  return parsed.expr
}

// linke Seite von „… = 0“ als lineare Funktion der Unbekannten names: Beiwerte und Rest an der Stelle env; schon bekannte
// Größen stehen beim Namen da und bekommen ihren Wert aus der Engine
function linear(t: MehrteiligLetterTask, content: string, names: readonly string[], env: LetterEnv) {
  let lhs = plain(content).replace(/ = 0$/, '')
  const sym = ['u', 'v']
  names.forEach((n, i) => (lhs = lhs.split(n).join(sym[i])))
  const others = [...t.values.keys()].filter((n) => !names.includes(n)).sort((a, b) => b.length - a.length)
  const known: Record<string, number> = {}
  others.forEach((n, i) => {
    if (!lhs.includes(n)) return
    lhs = lhs.split(n).join(`k_{${i}}`)
    known[`k_${i}`] = value(t, n, env)
  })
  const expr = parse(t, lhs)
  const at = (u: number, v: number) => evaluate(expr, { ...vars(env), ...known, u, v })
  const c = at(0, 0)
  return { a: at(1, 0) - c, b: at(0, 1) - c, c }
}

// „… = 0“ nach name aufgelöst (null, wenn name fehlt)
function solveFor(t: MehrteiligLetterTask, content: string, name: string, env: LetterEnv): number | null {
  const { a, c } = linear(t, content, [name], env)
  return Math.abs(a) < 1e-12 ? null : -c / a
}

// Term hinter „name = “
const termAfter = (t: MehrteiligLetterTask, tex: string, env: LetterEnv) => evaluate(parse(t, plain(tex).slice(plain(tex).lastIndexOf('=') + 1)), vars(env))

// „$X = …,\ Y = …$“ → [[X, …], [Y, …]]
const pairs = (content: string) =>
  plain(content)
    .split(',\\ ')
    .map((part) => [part.split(' = ')[0], part] as const)

// Schritt-Id → gesuchte Größe der Momentengleichung (aus dem folgenden Wert-Schritt)
function targetOf(t: MehrteiligLetterTask, st: GuidedStep): string {
  const n = st.id.split('-')[1]
  const w = t.steps.find((s) => s.id === `wert-${n}`)!
  return plain(correctOf(w).content).split(' = ')[0]
}

const bodyOf = (text: string) => (text.includes('am linken Teil') ? 0 : text.includes('am rechten Teil') ? 1 : 'ganz')

// ---------------------------------------------------------------- Tests

describe('Mehrteilig Stufe 5: Gegenprobe mit Zahlen', () => {
  it('Gleichgewicht je Teil in x, y und um den Ursprung, das Gelenk und jedes Lager (eigene Rechnung)', () => {
    for (const t of SAMPLE)
      for (const env of ENVS.slice(0, 2))
        for (const k of [0, 1] as const)
          for (const p of [{ x: 0, y: 0 }, t.letterScene.hinge, ...t.letterScene.sups.map((x) => x.s.at)]) {
            const b = balance(t, k, env, p)
            for (const r of [b.fx, b.fy, b.m]) expect(Math.abs(r), `${tag(t)} Teil ${k}`).toBeLessThan(1e-5)
          }
  })

  it('Unbekannte: jeder Name einmal, alle in den Werten und im freien Modus; Kräfte sind Kräfte, Einspannmomente Momente', () => {
    for (const t of SAMPLE) {
      const names = [...new Set(unknownsOf(t).map((u) => u.name))]
      expect(names.length, tag(t)).toBe(6)
      expect([...t.values.keys()].sort(), tag(t)).toEqual(names.sort())
      expect(t.answers.map((a) => a.name).sort(), tag(t)).toEqual(names.sort())
      for (const n of names) expect(pDim(t.values.get(n)!) ?? (t.values.get(n)!.length === 0 ? 'null' : '?'), `${tag(t)} ${n}`).toMatch(n.startsWith('M_') ? /moment|null/ : /force|null/)
    }
  })

  it('null nur bei waagrechten Kräften: wenn waagrecht nichts wirkt oder die Kraft an einem Körper als einzige waagrecht wirkt', () => {
    let zeros = 0
    for (const t of SAMPLE)
      for (const [name, v] of t.values) {
        if (v.length > 0) continue
        zeros++
        expect(name, tag(t)).toMatch(/x\}$/)
      }
    expect(zeros).toBeGreaterThan(10)
  })

  it('Seile ziehen bei allen Werten der Buchstaben', () => {
    for (const t of SAMPLE) if (t.letterScene.sups.some((x) => x.s.kind === 'seil')) for (const m of t.values.get('S')!) expect(m.coef.n > 0n, tag(t)).toBe(true)
  })
})

describe('Mehrteilig Stufe 5: angezeigte Gleichungen und Werte', () => {
  it('Momentengleichung mit einer Unbekannten: die richtige liefert ihren Wert, keine falsche denselben', () => {
    let tested = 0
    let withKnown = 0
    for (const t of SAMPLE)
      for (const st of t.steps) {
        if (!st.id.startsWith('momente-') || t.steps.some((s) => s.id === 'system')) continue
        const name = targetOf(t, st)
        for (const env of ENVS.slice(0, 2)) expect(close(solveFor(t, correctOf(st).content, name, env)!, value(t, name, env)), `${tag(t)}: ${correctOf(st).content}`).toBe(true)
        for (const c of st.choices.filter((x) => !x.correct)) {
          const differs = ENVS.some((env) => {
            const v = solveFor(t, c.content, name, env)
            return v === null || !close(v, value(t, name, env))
          })
          expect(differs, `${tag(t)}: ${c.content}`).toBe(true)
        }
        tested++
        // schon bekannte Größen beim Namen; beim Auflösen nennt die Frage ihren Wert
        const others = [...t.values.keys()].filter((n) => n !== name && correctOf(st).content.includes(n))
        if (others.length > 0) {
          withKnown++
          const w = t.steps.find((s) => s.id === `wert-${st.id.split('-')[1]}`)!
          for (const n of others) expect(w.question, `${tag(t)} ${n}`).toContain(`$${n} = ${pTex(t.values.get(n)!, 'a')}$`)
        }
      }
    expect(tested).toBeGreaterThan(250)
    expect(withKnown).toBeGreaterThan(80)
  })

  it('Gleichungssystem: zwei Gleichungen mit genau den zwei Unbekannten, zusammen gelöst die Werte; falsche geben andere', () => {
    let tested = 0
    for (const t of WIDE) {
      const sys = t.steps.find((s) => s.id === 'system')
      if (!sys) continue
      const names = pairs(correctOf(sys).content).map((p) => p[0])
      const eqs = ['momente-1', 'momente-2'].map((id) => t.steps.find((s) => s.id === id)!)
      // die Wahl vorweg nennt genau diese beiden Unbekannten
      expect(t.steps.find((s) => s.id === 'start')!.question, tag(t)).toContain(`nur $${names[0]}$ und $${names[1]}$`)
      const solve = (c0: string, c1: string, env: LetterEnv) => {
        const [p, q] = [linear(t, c0, names, env), linear(t, c1, names, env)]
        const det = p.a * q.b - p.b * q.a
        if (Math.abs(det) < 1e-12) return null
        return [(-p.c * q.b + q.c * p.b) / det, (-q.c * p.a + p.c * q.a) / det]
      }
      for (const env of ENVS) {
        const sol = solve(correctOf(eqs[0]).content, correctOf(eqs[1]).content, env)!
        expect(close(sol[0], value(t, names[0], env)) && close(sol[1], value(t, names[1], env)), tag(t)).toBe(true)
        for (const [i, part] of pairs(correctOf(sys).content).entries()) expect(close(termAfter(t, part[1], env), value(t, names[i], env)), tag(t)).toBe(true)
      }
      eqs.forEach((st, k) => {
        for (const c of st.choices.filter((x) => !x.correct)) {
          const differs = ENVS.some((env) => {
            const s = k === 0 ? solve(c.content, correctOf(eqs[1]).content, env) : solve(correctOf(eqs[0]).content, c.content, env)
            return s === null || !close(s[0], value(t, names[0], env)) || !close(s[1], value(t, names[1], env))
          })
          expect(differs, `${tag(t)}: ${c.content}`).toBe(true)
        }
      })
      for (const c of sys.choices.filter((x) => !x.correct)) expect(ENVS.some((env) => pairs(c.content).some((p, i) => !close(termAfter(t, p[1], env), value(t, names[i], env)))), `${tag(t)}: ${c.content}`).toBe(true)
      tested++
    }
    expect(tested).toBeGreaterThan(8)
  })

  it('Werte in den Antworten: richtig gleich der Engine, falsch an wenigstens einer Stelle verschieden', () => {
    for (const t of SAMPLE)
      for (const st of t.steps) {
        if (!/^wert-|^fy$|^fx$|^gelenk$/.test(st.id)) continue
        const right = pairs(correctOf(st).content)
        for (const env of ENVS) for (const [name, tex] of right) expect(close(termAfter(t, tex, env), value(t, name, env)), `${tag(t)} ${st.id} ${name}`).toBe(true)
        for (const c of st.choices.filter((x) => !x.correct))
          expect(
            ENVS.some((env) => pairs(c.content).some(([name, tex]) => !close(termAfter(t, tex, env), value(t, name, env)))),
            `${tag(t)} ${st.id}: ${c.content}`,
          ).toBe(true)
      }
  })

  it('Kräftesummen und Gelenkkräfte: die gezeigte Summe liefert den gezeigten Wert', () => {
    let hinge = 0
    for (const t of SAMPLE)
      for (const st of t.steps) {
        const est = (Array.isArray(st.established) ? st.established : []) as readonly string[]
        if (st.id === 'fy' || st.id === 'fx') {
          const name = est[1].split(' = ')[0]
          for (const env of ENVS.slice(0, 2)) expect(close(solveFor(t, est[0], name, env)!, value(t, name, env)), `${tag(t)} ${st.id}: ${est[0]}`).toBe(true)
        }
        if (st.id === 'gelenk') {
          // am Teil, an dem die Gelenkkräfte gegengleich wirken: mit Minus davor
          const side = t.partsScene.positive === 0 ? 'rechts' : 'links'
          expect(est[0].startsWith(`\\text{${side}:}`), `${tag(t)}: ${est[0]}`).toBe(true)
          expect(est[0], tag(t)).toContain('{-}F_{Gx}')
          for (const [i, name] of ['F_{Gx}', 'F_{Gy}'].entries())
            for (const env of ENVS.slice(0, 2)) expect(close(solveFor(t, est[i], name, env)!, value(t, name, env)), `${tag(t)}: ${est[i]}`).toBe(true)
          hinge++
        }
      }
    expect(hinge).toBe(SAMPLE.length)
  })

  it('Probe am Teil ohne Momentengleichung, um eines seiner Lager; mit den Ergebnissen eingesetzt null', () => {
    for (const t of SAMPLE) {
      const st = t.steps.find((s) => s.id === 'probe')!
      const right = correctOf(st).content
      const body = bodyOf(right)
      expect(body, `${tag(t)}: ${right}`).not.toBe('ganz')
      const point = right.match(/M\^\{\((\w)\)\}/)![1]
      expect(
        t.letterScene.sups.filter((x) => x.part === body).map((x) => x.s.name),
        tag(t),
      ).toContain(point)
      for (const m of t.steps.filter((s) => s.id.startsWith('momente-'))) expect(bodyOf(m.question), `${tag(t)} ${m.id}`).not.toBe(body)
      // die Gleichung mit Namen (in Zeilen zu drei Gliedern): alle Ergebnisse eingesetzt geht auf
      const lines = st.established as readonly string[]
      expect(lines[lines.length - 1], tag(t)).toBe('\\text{eingesetzt: } 0 = 0\\ \\checkmark')
      const est = lines
        .slice(0, -1)
        .map((r) => r.replace(/^\\qquad /, ''))
        .join(' ')
        .split('\\colon\\ ')[1]
      const names = unknownsOf(t)
        .map((u) => u.name)
        .filter((n, i, all) => all.indexOf(n) === i)
        .sort((a, b) => b.length - a.length)
      const sym = ['u', 'v', 'w', 'x', 'y', 'z']
      let lhs = plain(est).replace(/ = 0$/, '')
      names.forEach((n, i) => (lhs = lhs.split(n).join(sym[i])))
      const expr = parse(t, lhs)
      for (const env of ENVS.slice(0, 2)) {
        const at = Object.fromEntries(names.map((n, i) => [sym[i], value(t, n, env)]))
        expect(Math.abs(evaluate(expr, { ...vars(env), ...at })), `${tag(t)}: ${est}`).toBeLessThan(1e-7)
      }
    }
  })

  it('Ergebnis nennt alle sechs Werte wie die Engine', () => {
    for (const t of SAMPLE) for (const a of t.answers) expect(t.resultText, tag(t)).toContain(`$${a.name} = ${pTex(a.value, 'a')}$`)
  })
})

describe('Mehrteilig Stufe 5: Schritte', () => {
  it('jeder Schritt: drei oder vier verschiedene Antworten, genau eine richtig, falsche mit Fehler und Text; eigene Ids', () => {
    const rules = new Set(MECH_ERROR_RULES.map((r) => r.id))
    for (const t of SAMPLE) {
      expect(new Set(t.steps.map((s) => s.id)).size, tag(t)).toBe(t.steps.length)
      for (const st of t.steps) {
        expect(st.choices.length, `${tag(t)} ${st.id}`).toBeGreaterThanOrEqual(3)
        expect(st.choices.length, `${tag(t)} ${st.id}`).toBeLessThanOrEqual(4)
        expect(st.choices.filter((c) => c.correct).length, `${tag(t)} ${st.id}`).toBe(1)
        expect(new Set(st.choices.map((c) => c.content)).size, `${tag(t)} ${st.id}`).toBe(st.choices.length)
        for (const c of st.choices.filter((x) => !x.correct && x.errorRuleId)) expect(rules.has(c.errorRuleId!), `${tag(t)} ${c.errorRuleId}`).toBe(true)
      }
    }
  })

  it('Reihenfolge: abzählen, trennen, Ersatzkraft (mit Streckenlast), Startgleichung, …, Gelenkkräfte, Probe', () => {
    for (const t of SAMPLE) {
      const ids = t.steps.map((s) => s.id)
      const line = t.letterScene.loads.some((x) => x.l.kind === 'line')
      expect(ids.slice(0, line ? 4 : 3), tag(t)).toEqual(['abzaehlen', 'teile', ...(line ? ['ersatz'] : []), 'start'])
      expect(ids[ids.length - 1], tag(t)).toBe('probe')
      expect(ids, tag(t)).toContain('gelenk')
      expect(t.steps[1].title, tag(t)).toBe('Im Gelenk trennen')
      expect(correctOf(t.steps[0]).content, tag(t)).toContain('statisch bestimmt')
    }
  })

  it('Streckenlast über dem Gelenk: im Gelenk geteilt, je Stück Ersatzkraft in seiner Mitte; falsche Ersatzkräfte daneben', () => {
    let tested = 0
    for (const t of SAMPLE) {
      const span = t.letterScene.span
      if (!span) continue
      expect(span.shape, tag(t)).toBe('rect')
      const g = t.letterScene.hinge.x
      expect(span.x1 < g && g < span.x2, tag(t)).toBe(true)
      const pieces = t.letterScene.loads.filter((x) => x.l.kind === 'line')
      expect(pieces.map((x) => x.part).sort(), tag(t)).toEqual([0, 1])
      const st = t.steps.find((s) => s.id === 'ersatz')!
      expect(st.title).toBe('Streckenlast über dem Gelenk')
      const nums = (content: string, env: LetterEnv) => [...content.matchAll(/\$([^$]*)\$/g)].map((m) => termAfter(t, m[1], env))
      for (const env of ENVS) {
        const k = num(span.k) * env.q
        const want = [k * (g - span.x1) * env.L, ((span.x1 + g) / 2) * env.L, k * (span.x2 - g) * env.L, ((g + span.x2) / 2) * env.L]
        const got = nums(correctOf(st).content, env)
        expect(got.length, tag(t)).toBe(4)
        got.forEach((v, i) => expect(close(v, want[i]), `${tag(t)} ${correctOf(st).content}`).toBe(true))
      }
      for (const c of st.choices.filter((x) => !x.correct)) expect(c.errorRuleId, `${tag(t)} ${c.content}`).toMatch(/^tm-(frei-strecke-gelenk|strecke-ort|strecke-q0)$/)
      // „ganz an einem Teil“: die ganze Ersatzkraft in der Mitte der Last, am Teil, über dem diese Mitte liegt
      const whole = st.choices.filter((c) => c.errorRuleId === 'tm-frei-strecke-gelenk')
      expect(whole.length, tag(t)).toBe(1)
      const mid = (span.x1 + span.x2) / 2
      if (mid !== g) expect(whole[0].content, tag(t)).toContain(mid < g ? 'ganz am linken Teil' : 'ganz am rechten Teil')
      for (const env of ENVS.slice(0, 1)) {
        const got = nums(whole[0].content, env)
        expect(close(got[0], num(span.k) * env.q * (span.x2 - span.x1) * env.L) && close(got[1], mid * env.L), `${tag(t)} ${whole[0].content}`).toBe(true)
      }
      tested++
    }
    expect(tested).toBeGreaterThan(20)
  })
})

describe('Mehrteilig Stufe 5: frei', () => {
  const check = (t: MehrteiligLetterTask, input: readonly string[]) => prepareLagerFree(t.ref).checkEntries!(input.map((x) => [x]))
  const right = (t: MehrteiligLetterTask) => t.answers.map((a) => pTex(a.value, 'a'))

  it('Tastatur mit den Buchstaben der Aufgabe; die Ergebnisse der Engine gelten', () => {
    for (const t of SAMPLE.slice(0, 80)) {
      const free = prepareLagerFree(t.ref)
      expect(free.keyboard, tag(t)).toEqual({ kind: 'rearrange', letters: [...t.letters.map((l) => ({ F: 'F', G: 'G', q: 'q_0', M: 'M_0' })[l]), 'a'], root: false })
      expect(check(t, right(t)).kind, tag(t)).toBe('correct')
    }
  })

  it('jeder typische Fehler wird erkannt und nur sein Kästchen markiert', () => {
    let tested = 0
    for (const t of SAMPLE.slice(0, 60))
      t.answers.forEach((a, i) => {
        for (const w of a.wrongs) {
          const input = right(t)
          input[i] = pTex(w.value, 'a')
          const v = check(t, input)
          expect(v.kind, `${tag(t)} ${a.name}: ${input[i]}`).toBe('wrong')
          expect(v.marks!.map((m) => m[0]), `${tag(t)} ${a.name}: ${input[i]}`).toEqual(t.answers.map((_, j) => j === i))
          tested++
        }
      })
    expect(tested).toBeGreaterThan(500)
  })

  // jede Größe einmal falsch (doppelt so groß), alle späteren damit richtig weitergerechnet, auch Momente aus Kräften (Länge mal)
  it('Folgefehler über jede Größe der Kette: nur die falsche ist markiert', () => {
    let tested = 0
    let pow = 0
    for (const t of SAMPLE.slice(0, 80))
      t.answers.forEach((a, j) => {
        if (a.value.length === 0) return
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
        if (t.answers.some((b) => b.follow?.some((f) => f.from === j && f.pow))) pow++
      })
    expect(tested).toBeGreaterThan(150)
    expect(pow).toBeGreaterThan(5)
  })

  // unabhängig von follow selbst: Die Gleichung, aus der eine Größe kommt (Momente um einen Punkt an einem Körper, Kräftesumme am
  // Ganzen oder Gelenkkräfte am Teil), mit Beiwerten aus der Lagertabelle (unknownsOf, Hebelarme mit Länge L); die Steigung nach
  // einer Quelle ist −(ihr Beiwert)/(Beiwert der Größe), follow muss sie mit Steigung mal L^pow treffen, und jede Quelle ist schon
  // bekannt, wenn die Größe gefragt ist
  it('Folgefehler: Steigung und Länge aus dem Gleichgewicht des Körpers der Gleichung (eigene Rechnung)', () => {
    const L = 1.7
    type Spec = { readonly body: 'ganz' | 0 | 1; readonly kind: 'M' | 'x' | 'y'; readonly p?: Pt }
    const coefs = (t: MehrteiligLetterTask, spec: Spec) => {
      const m = new Map<string, number>()
      for (const u of unknownsOf(t)) {
        const hinge = u.name === 'F_{Gx}' || u.name === 'F_{Gy}'
        if (spec.body === 'ganz' ? hinge : u.part !== spec.body) continue
        let c: number
        if (spec.kind === 'M') c = u.d === null ? 1 : (u.at.x - spec.p!.x) * L * u.d.y - (u.at.y - spec.p!.y) * L * u.d.x
        else c = u.d === null ? 0 : spec.kind === 'x' ? u.d.x : u.d.y
        m.set(u.name, (m.get(u.name) ?? 0) + c)
      }
      return m
    }
    let checked = 0
    let pow = 0
    for (const t of SAMPLE) {
      const ls = t.letterScene
      const system = t.steps.some((s) => s.id === 'system')
      const pts = new Map<string, Pt>([['G', ls.hinge], ...ls.sups.map((x) => [x.s.name, x.s.at] as const)])
      const specOf = new Map<string, Spec>()
      for (const st of t.steps) {
        const est = st.established === undefined ? [] : typeof st.established === 'string' ? [st.established] : st.established
        if (st.id.startsWith('momente-') && !system) specOf.set(targetOf(t, st), { body: bodyOf(st.question), kind: 'M', p: pts.get(st.question.match(/M\^\{\((\w)\)\}/)![1]) })
        if (st.id === 'fx' || st.id === 'fy') specOf.set(est[1].split(' = ')[0], { body: 'ganz', kind: st.id === 'fx' ? 'x' : 'y' })
        if (st.id === 'gelenk') {
          const b = st.question.includes('am linken Teil') ? 0 : 1
          specOf.set('F_{Gx}', { body: b, kind: 'x' }).set('F_{Gy}', { body: b, kind: 'y' })
        }
        for (const e of est) {
          const m = e.match(/^(.*) = 0\\ \\text\{\(keine (waagrechte|senkrechte)/)
          if (m) specOf.set(m[1], { body: 'ganz', kind: m[2] === 'waagrechte' ? 'x' : 'y' })
        }
      }
      const index = new Map(t.answers.map((a, i) => [a.name, i]))
      t.answers.forEach((a, i) => {
        const spec = specOf.get(a.name)
        if (!spec) {
          // ohne eigene Gleichung nur die zwei Größen des Gleichungssystems
          expect(system, `${tag(t)}: keine Gleichung für ${a.name}`).toBe(true)
          return
        }
        const cs = coefs(t, spec)
        const own = cs.get(a.name) ?? 0
        expect(Math.abs(own), `${tag(t)}: ${a.name} nicht in seiner Gleichung`).toBeGreaterThan(1e-9)
        const want = new Map<string, number>()
        for (const [n, c] of cs) {
          if (n === a.name || Math.abs(c) < 1e-12) continue
          expect(index.get(n)!, `${tag(t)}: ${a.name} braucht ${n}`).toBeLessThan(i)
          want.set(n, -c / own)
        }
        const got = new Map<string, number>()
        for (const f of a.follow ?? []) {
          got.set(t.answers[f.from].name, num(f.slope) * L ** (f.pow ?? 0))
          if (f.pow) pow++
        }
        for (const n of new Set([...want.keys(), ...got.keys()])) expect(close(got.get(n) ?? 0, want.get(n) ?? 0, 1e-9), `${tag(t)}: ${a.name} aus ${n}`).toBe(true)
        checked++
      })
    }
    expect(checked).toBeGreaterThan(1000)
    expect(pow).toBeGreaterThan(30)
  })

  it('Einheitenprobe: ein Glied mit falscher Einheit heißt „Einheiten passen nicht“', () => {
    for (const t of SAMPLE.slice(0, 40)) {
      const input = right(t)
      const i = t.answers.findIndex((a) => a.value.length > 0 && !a.name.startsWith('M_'))
      input[i] = pTex(pShift(t.answers[i].value, 1), 'a')
      const v = check(t, input)
      expect(v.kind, tag(t)).toBe('wrong')
      expect(v.error?.id, tag(t)).toBe('tm-einheit')
    }
  })
})

describe('Mehrteilig Stufe 5: Bilder, Fehler, Karten', () => {
  it('Bild der Aufgabe: Tragwerk mit Gelenk, Lagern, Maßketten in a, Steigungsdreiecke; Ergebnis: getrennte Teile mit allen Kräften', () => {
    for (const t of SAMPLE) {
      const fig = t.statics
      const ls = t.letterScene
      expect(fig.hinges, tag(t)).toEqual([ls.hinge])
      expect(fig.supports.length, tag(t)).toBe(ls.sups.length)
      expect(fig.points.map((p) => p.name).sort(), tag(t)).toEqual([...ls.sups.map((x) => x.s.name), 'G'].sort())
      for (const x of ls.sups) expect(fig.dimsX, `${tag(t)} ${x.s.name}`).toContain(x.s.at.x)
      expect(fig.dimsX, tag(t)).toContain(ls.hinge.x)
      expect(fig.dimLabelsX!.length, tag(t)).toBe(fig.dimsX.length - 1)
      for (const l of [...fig.dimLabelsX!, ...(fig.dimLabelsY ?? [])]) expect(l, tag(t)).toMatch(/a/)
      // schräge Lasten und Lager mit Steigungsdreieck statt Winkel
      const slopes = ls.loads.some((x) => x.l.kind === 'force' && x.l.dir.slope) || ls.sups.some((x) => x.s.kind !== 'fest' && x.s.kind !== 'einspannung' && x.s.dir.slope)
      expect((t.note ?? '').includes('Steigungsdreiecke im Bild'), tag(t)).toBe(slopes)
      for (const l of fig.loads) if (l.kind === 'force' && l.angle) expect(l.angle.slope, tag(t)).toBeDefined()
      for (const s of fig.supports) if ((s.kind === 'pendel' || s.kind === 'seil') && s.angle) expect(s.angle.slope, tag(t)).toBeDefined()
      const labels = (t.resultStatics.reactions ?? []).map((r) => r.label).sort()
      expect(labels, tag(t)).toEqual(unknownsOf(t).map((u) => u.name).sort())
    }
  })

  it('jeder Fehler steht im Katalog der Lagerkräfte und auf einer Lernkarte; die besonderen kommen vor', () => {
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
    for (const id of ['tm-frei-strecke-gelenk', 'tm-gelenk-fremde-last', 'tm-einheit', 'tm-moment-mal-abstand', 'tm-frei-gleich', 'tm-frei-gelenk-moment', 'tm-aufloesen'])
      expect(used.has(id), id).toBe(true)
  })

  it('Lernkarten der Schritte gibt es; die Karte „Mehrteilige Tragwerke“ zeigt auch eine Aufgabe der Stufe 5 mit Streckenlast über dem Gelenk', () => {
    const ids = new Set(MECH_CARD_LIST.map((c) => c.id))
    for (const t of SAMPLE) for (const c of t.cards) expect(ids.has(c), c).toBe(true)
    const card = MECH_CARD_LIST.find((c) => c.id === 'tm-mehrteilig')!
    const five = card.examples.flatMap((e) => ('mech' in e && e.mech.level === 5 ? [e.mech] : []))
    expect(five.length).toBe(1)
    const t = buildMechTask({ level: 5, seed: blockSeed(five[0].block, five[0].seed) }) as MehrteiligLetterTask
    expect(t.cards).toContain('tm-mehrteilig')
    expect(t.letterScene.span).not.toBeNull()
  })
})

describe('Mehrteilig Stufe 5: Anschluss und Abwechslung', () => {
  it('Nummern mit Baustein, immer allein, spielbar in Stufe 5, frei mit Buchstaben', () => {
    const r = ref(4711)
    expect(formatTaskNumber(r)).toBe('mehrteilig.5-4711')
    expect(parseTaskNumber('mehrteilig.5-4711')).toEqual(r)
    expect(mechTaskBlocks(r)).toEqual([MEHRTEILIG_BLOCK])
    expect(hasLagerFreeTask(r)).toBe(true)
    expect(buildMechTask(r).form.startsWith(`tm-lager|5|${MEHRTEILIG_BLOCK}|`)).toBe(true)
    expect(LAGER_PLAYABLE_COMBOS[5]).toContain(MEHRTEILIG_BLOCK)
    expect(prepareLagerFree(r).keyboard?.kind).toBe('rearrange')
  })

  it('neue Nummer: nur angekreuzte Bausteine; ohne Auswahl kommt der Baustein auch dran', () => {
    for (let i = 0; i < 30; i++) expect(mechTaskBlocks({ level: 5, seed: nextLagerSeed(5, new Set([MEHRTEILIG_BLOCK])) })).toEqual([MEHRTEILIG_BLOCK])
    for (let i = 0; i < 30; i++) expect(mechTaskBlocks({ level: 5, seed: nextLagerSeed(5, new Set(['einzelkraft', 'rahmen'])) })).not.toContain(MEHRTEILIG_BLOCK)
    const seen = Array.from({ length: 300 }, () => mechTaskBlocks({ level: 5, seed: nextLagerSeed(5) }))
    expect(seen.some((b) => b.includes(MEHRTEILIG_BLOCK))).toBe(true)
  })

  it('jede Nummer baut eine Aufgabe', () => {
    for (let s = 201; s <= 400; s++) expect(() => task(s)).not.toThrow()
  })

  it('alle Gestalten kommen vor, dazu Streckenlast über dem Gelenk, Gleichungssystem, Einspannung, Pendelstütze, Seil und schräges Loslager', () => {
    const plans = new Set(SAMPLE.map((t) => t.letterScene.plan))
    expect([...plans].sort()).toEqual(['absatz', 'bogen', 'drei', 'einspannung', 'haengt', 'mast', 'rahmen'])
    const share = (f: (t: MehrteiligLetterTask) => boolean) => SAMPLE.filter(f).length / SAMPLE.length
    expect(share((t) => t.letterScene.span !== null)).toBeGreaterThan(0.1)
    expect(share((t) => t.letterScene.span !== null)).toBeLessThan(0.4)
    expect(WIDE.filter((t) => t.steps.some((s) => s.id === 'system')).length / WIDE.length).toBeGreaterThan(0.04)
    const kinds = new Set<string>(SAMPLE.flatMap((t) => t.letterScene.sups.map((x) => (x.s.kind === 'los' && x.s.dir.slope ? 'losschraeg' : x.s.kind))))
    for (const k of ['fest', 'los', 'losschraeg', 'einspannung', 'pendel', 'seil']) expect(kinds.has(k), k).toBe(true)
    const loads = new Set<string>(SAMPLE.flatMap((t) => t.letterScene.loads.map((x) => (x.l.kind === 'force' && x.l.dir.slope ? 'schraeg' : x.l.kind === 'line' ? x.l.shape : x.l.kind))))
    for (const k of ['force', 'schraeg', 'moment', 'rect', 'rise', 'fall']) expect(loads.has(k), k).toBe(true)
    // seit Schritt 3c-2a schräge Einzelkräfte öfter (vorher etwa 1 von 150 Aufgaben), auf allen langen waagrechten Stäben
    expect(share((t) => t.letterScene.loads.some((x) => x.l.kind === 'force' && !!x.l.dir.slope))).toBeGreaterThan(0.1)
  })

  it('schräge Kräfte haben Platz: andere Lasten 2a weg, Streckenlasten 1,5a, zwei schräge laufen nicht aufeinander zu', () => {
    for (const t of SAMPLE) {
      const loads = t.letterScene.loads.map((x) => x.l)
      const slanted = loads.filter((l) => l.kind === 'force' && !!l.dir.slope)
      for (const sl of slanted) {
        if (sl.kind !== 'force') continue
        for (const l of loads) {
          if (l === sl) continue
          if (l.kind === 'line') {
            if (Math.abs(l.y - sl.at.y) < 1e-9) expect(sl.at.x <= l.x1 - 1.5 + 1e-9 || sl.at.x >= l.x2 + 1.5 - 1e-9, tag(t)).toBe(true)
          } else expect(Math.hypot(l.at.x - sl.at.x, l.at.y - sl.at.y), tag(t)).toBeGreaterThanOrEqual(2 - 1e-9)
        }
      }
      // Anfänge der Pfeile (ein Schritt längs der Kraft zurück) nicht zu nah beieinander
      const tails = slanted.map((l) => (l.kind === 'force' ? [l.at.x - ratToNumber(l.dir.ux), l.at.y - ratToNumber(l.dir.uy)] : [0, 0]))
      for (let i = 0; i < tails.length; i++) for (let j = i + 1; j < tails.length; j++) expect(Math.hypot(tails[i][0] - tails[j][0], tails[i][1] - tails[j][1]), tag(t)).toBeGreaterThanOrEqual(1.3)
    }
  })

  // Kennzahlen aus docs/PLAN-M2b.md: unter 200 Aufgaben mindestens 100 Formen, keine öfter als 3 von 100
  it('mindestens 100 Formen unter 200, keine öfter als 3 %', () => {
    const stats = varietyStats(SAMPLE.map((t) => t.form))
    expect(stats.distinct).toBeGreaterThanOrEqual(100)
    expect(stats.maxShare).toBeLessThanOrEqual(0.03)
  })
})

