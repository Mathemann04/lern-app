import { describe, expect, it } from 'vitest'
import { ERRORS_BY_COURSE } from '../errorCatalog.ts'
import { MECH_CARD_LIST } from '../explain/mechCards.ts'
import type { GuidedStep } from '../guided/types.ts'
import { LAGER_PLAYABLE_COMBOS } from '../tasks/blocks.ts'
import { blockSeed, formatTaskNumber, parseTaskNumber } from '../tasks/taskNumber.ts'
import { varietyStats } from '../tasks/variety.ts'
import { LAGER_CUT_RULES, MECH_ERROR_RULES, MEHRTEILIG_CUT_RULES } from './errorRules.ts'
import { MEHRTEILIG_BLOCK, type MehrteiligTask, buildMehrteiligTask } from './gelenkTasks.ts'
import { buildMechTask, hasLagerFreeTask, mechTaskBlocks, nextLagerSeed, prepareLagerFree } from './mechEngine.ts'
import type { Pt } from './planar.ts'

// Baustein „Mehrteilig mit Gelenk“ (M11 Schritt 3b): jede Aufgabe gegen eine eigene Gegenprobe (Gleichgewicht je Teil mit
// eigenen Winkelfunktionen, Streckenlast numerisch integriert, Gelenkkräfte gegengleich), die angezeigten Gleichungen und Werte
// zurückgelesen und nachgerechnet, Wahl der Gleichungen gegen eine eigene Zählung der Unbekannten, Bestimmtheit, freier Modus
// mit Folgefehlern und typischen Fehlern, Bilder, Fehler, Lernkarten, Anschluss und Abwechslung.

const ref = (s: number) => ({ level: 4 as const, seed: blockSeed(MEHRTEILIG_BLOCK, s) })
const task = (s: number) => buildMehrteiligTask(ref(s))
const SAMPLE: MehrteiligTask[] = Array.from({ length: 200 }, (_, i) => task(i + 1))
const rad = (deg: number) => (deg * Math.PI) / 180
const dir = (theta: number) => ({ x: Math.cos(rad(theta)), y: Math.sin(rad(theta)) })
const tag = (t: MehrteiligTask) => formatTaskNumber(t.ref)
const stepOf = (t: MehrteiligTask, id: string) => t.steps.find((s) => s.id === id)
const correctOf = (s: GuidedStep) => s.choices.find((c) => c.correct)!

// ---------------------------------------------------------------- eigene Gegenprobe

type Force = { readonly name: string | null; readonly at: Pt; readonly d: Pt | null; readonly part: 0 | 1 }

// alle Kräfte und Momente je Teil: Lagerkräfte und Gelenkkräfte mit Namen und Richtung (d: null = Moment), Lasten als Zahlen
function unknownsOf(t: MehrteiligTask): Force[] {
  const sc = t.partsScene
  const out: Force[] = []
  sc.joints.forEach((j, i) => {
    const part = sc.jointPart[i]
    if (j.kind === 'fest' || j.kind === 'einspannung') {
      out.push({ name: `F_{${j.name}x}`, at: j.at, d: { x: 1, y: 0 }, part }, { name: `F_{${j.name}y}`, at: j.at, d: { x: 0, y: 1 }, part })
      if (j.kind === 'einspannung') out.push({ name: `M_${j.name}`, at: j.at, d: null, part })
    } else out.push({ name: j.kind === 'los' ? `F_${j.name}` : 'S', at: j.at, d: dir(j.dir.theta), part })
  })
  for (const part of [0, 1] as const) {
    const s = sc.positive === part ? 1 : -1
    out.push({ name: 'F_{Gx}', at: sc.hinge, d: { x: s, y: 0 }, part }, { name: 'F_{Gy}', at: sc.hinge, d: { x: 0, y: s }, part })
  }
  return out
}

// Rest von ΣF_x, ΣF_y und ΣM um p am Teil k mit den Werten value
function balance(t: MehrteiligTask, k: 0 | 1, value: (name: string) => number, p: Pt) {
  let fx = 0
  let fy = 0
  let m = 0
  const point = (at: Pt, px: number, py: number) => {
    fx += px
    fy += py
    m += (at.x - p.x) * py - (at.y - p.y) * px
  }
  for (const u of unknownsOf(t)) {
    if (u.part !== k) continue
    const v = value(u.name!)
    if (u.d === null) m += v
    else point(u.at, v * u.d.x, v * u.d.y)
  }
  t.partsScene.loads.forEach((l, i) => {
    if (t.partsScene.loadPart[i] !== k) return
    if (l.kind === 'moment') m += l.m
    else if (l.kind === 'line') {
      const steps = 3000
      const dx = (l.x2 - l.x1) / steps
      for (let s = 0; s < steps; s++) {
        const x = l.x1 + (s + 0.5) * dx
        const r = (x - l.x1) / (l.x2 - l.x1)
        const q = l.shape === 'rect' ? l.q0 : l.shape === 'rise' ? l.q0 * r : l.q0 * (1 - r)
        point({ x, y: l.y }, 0, -q * dx)
      }
    } else if (l.kind === 'force') {
      const d = dir(l.dir.theta)
      point(l.at, l.magnitude * d.x, l.magnitude * d.y)
    } else throw new Error('Seil über eine Rolle kommt hier nicht vor')
  })
  return { fx, fy, m }
}

// ---------------------------------------------------------------- Formeln aus den Antworten lesen

const toJs = (tex: string) =>
  tex
    .replace(/\\(sin|cos) (\d+)\^\\circ/g, '*Math.$1($2*Math.PI/180)')
    .replace(/\{,\}/g, '.')
    .replace(/\{-\}/g, '-')
    .replace(/\\cdot/g, '*')
    .replace(/\\,/g, '*')

const escape = (s: string) => s.replace(/[\\{}()^$]/g, '\\$&')
const NAME = /F_\{[A-C][xy]\}|F_\{G[xy]\}|F_[A-C]|M_[A-C]|S(?![a-z])/g
const namesIn = (tex: string) => [...new Set(tex.match(NAME) ?? [])]

// linke Seite einer Gleichung „… = 0“ als Funktion der Unbekannten
function lhsOf(content: string, names: readonly string[]): (...v: number[]) => number {
  let lhs = content.replace(/^\$/, '').replace(/\$$/, '').replace(/ = 0$/, '')
  names.forEach((n, i) => (lhs = lhs.replace(new RegExp(`${escape(n)}(?![\\w{])`, 'g'), `u${i}`)))
  return Function(...names.map((_, i) => `u${i}`), `return ${toJs(lhs)}`) as (...v: number[]) => number
}

// Zahl aus „$F_B = -2{,}5\,\mathrm{kN}$“ (die k-te)
const numbersIn = (content: string) => [...content.matchAll(/= (-?[\d{},]+)\\,\\mathrm/g)].map((m) => Number(m[1].replace('{,}', '.')))

const SUM_TAG = /^\\text\{(ganz|links|rechts):\}\\ (?=(\{-\})?F_)/
const close = (a: number, b: number, rel = 0.01) => Math.abs(a - b) <= Math.max(rel * Math.abs(b), 0.011)

// Gerundet weitergerechnet: Jeder Wert ist auf 0,005 gerundet, dazu kommt die Rundung der eingesetzten Werte mal ihrem Einfluss
function roundingBounds(t: MehrteiligTask): number[] {
  const out: number[] = []
  t.answers.forEach((a, i) => {
    const terms = a.follow?.kind === 'sum' ? a.follow.terms : []
    out[i] = 0.0051 + terms.reduce((acc, x) => acc + Math.abs(x.slope) * out[x.from], 0)
  })
  return out
}

// ---------------------------------------------------------------- Tests

describe('Mehrteilig mit Gelenk: Gleichgewicht', () => {
  it('die genauen Werte erfüllen das Gleichgewicht beider Teile (um drei Punkte)', () => {
    for (const t of SAMPLE) {
      const value = (n: string) => t.model.exact.get(n)!
      for (const k of [0, 1] as const)
        for (const p of [t.partsScene.hinge, { x: 0, y: 0 }, { x: 7.3, y: -2.1 }]) {
          const b = balance(t, k, value, p)
          expect(Math.abs(b.fx) + Math.abs(b.fy) + Math.abs(b.m), `${tag(t)} Teil ${k}`).toBeLessThan(1e-3)
        }
    }
  })

  it('alle Lager- und Gelenkkräfte stehen im Ergebnis, gerundet wie gerechnet, und im freien Modus', () => {
    for (const t of SAMPLE) {
      const names = [...new Set(unknownsOf(t).map((u) => u.name!))].sort()
      expect([...t.model.exact.keys()].sort(), tag(t)).toEqual(names)
      expect(t.answers.map((a) => a.name).sort(), tag(t)).toEqual(names)
      const bounds = roundingBounds(t)
      for (const a of t.answers) {
        const exact = t.model.exact.get(a.name)!
        expect(close(a.exact, exact, 1e-9), `${tag(t)} ${a.name}`).toBe(true)
        // gerundet weitergerechnet: höchstens um die Rundung daneben, und nie mehr als 3 % bzw. 0,05
        const i = t.answers.indexOf(a)
        expect(Math.abs(a.value - exact), `${tag(t)} ${a.name}`).toBeLessThanOrEqual(bounds[i])
        expect(Math.abs(a.value - exact), `${tag(t)} ${a.name}`).toBeLessThanOrEqual(Math.max(0.03 * Math.abs(exact), 0.05))
        expect(t.shown.get(a.name), `${tag(t)} ${a.name}`).toBe(a.value)
        expect(t.resultText, tag(t)).toContain(`$${a.name} = `)
      }
    }
  })

  it('statisch bestimmt: vier Lagerreaktionen, beide Teile gehalten', () => {
    for (const t of SAMPLE) {
      const a = t.partsScene.joints.reduce((n, j) => n + (j.kind === 'fest' ? 2 : j.kind === 'einspannung' ? 3 : 1), 0)
      expect(a, tag(t)).toBe(4)
      const ab = stepOf(t, 'abzaehlen')!
      expect(correctOf(ab).content, tag(t)).toContain('= 0$, statisch bestimmt')
      expect(correctOf(ab).content, tag(t)).toContain(`a = ${a}`)
      for (const c of ab.choices.filter((x) => !x.correct)) expect(c.errorRuleId?.startsWith('tm-bestimmt-'), tag(t)).toBe(true)
    }
  })
})

// Unbekannte mit Hebelarm um p (bzw. mit Anteil in Richtung axis) am Körper body, eigene Zählung aus der Lage im Bild
function openOf(t: MehrteiligTask, body: 'ganz' | 0 | 1, eq: { p: Pt } | { axis: 'x' | 'y' }): string[] {
  const out = new Set<string>()
  for (const u of unknownsOf(t)) {
    if (body === 'ganz' ? u.name!.startsWith('F_{G') : u.part !== body) continue
    if (u.d === null) {
      if ('p' in eq) out.add(u.name!)
      continue
    }
    if ('p' in eq) {
      const mo = (u.at.x - eq.p.x) * u.d.y - (u.at.y - eq.p.y) * u.d.x
      if (Math.abs(mo) > 1e-9) out.add(u.name!)
    } else if (Math.abs(eq.axis === 'x' ? u.d.x : u.d.y) > 1e-9) out.add(u.name!)
  }
  return [...out]
}

// „$\sum M^{(G)} = 0$ am rechten Teil“ → Körper und Gleichung
function labelEq(t: MehrteiligTask, label: string): { body: 'ganz' | 0 | 1; eq: { p: Pt } | { axis: 'x' | 'y' } } {
  const body = label.endsWith('am ganzen Tragwerk') ? 'ganz' : label.endsWith('am linken Teil') ? 0 : label.endsWith('am rechten Teil') ? 1 : null
  if (body === null) throw new Error(`Körper? ${label}`)
  const m = /\\sum M\^\{\(([A-CG])\)\}/.exec(label)
  if (m) {
    const name = m[1]
    const p = name === 'G' ? t.partsScene.hinge : t.partsScene.joints.find((j) => j.name === name)!.at
    return { body, eq: { p } }
  }
  const f = /\\sum F_([xy])/.exec(label)
  if (!f) throw new Error(`Gleichung? ${label}`)
  return { body, eq: { axis: f[1] as 'x' | 'y' } }
}

describe('Mehrteilig mit Gelenk: Wahl der Gleichungen', () => {
  it('die richtige Gleichung enthält nur die gesuchte Unbekannte, keine falsche liefert sie allein', () => {
    for (const t of SAMPLE) {
      const start = stepOf(t, 'start')!
      if (start.question.includes('Welche zwei Gleichungen')) continue
      const target = /bekommst du \$(.+?)\$/.exec(start.question)![1]
      const right = labelEq(t, correctOf(start).content)
      expect(openOf(t, right.body, right.eq), tag(t)).toEqual([target])
      for (const c of start.choices.filter((x) => !x.correct)) {
        const w = labelEq(t, c.content)
        const open = openOf(t, w.body, w.eq)
        expect(open.length === 1 && open[0] === target, `${tag(t)} ${c.content}`).toBe(false)
        // Rahmen um das Gelenk am Ganzen: Dort steht die gesuchte mit anderen
        if (c.errorRuleId === 'tm-gelenk-am-ganzen') {
          expect(open.length > 1 && open.includes(target), tag(t)).toBe(true)
          // der Text sagt: Lagerkräfte beider Teile
          const parts = new Set(unknownsOf(t).filter((u) => open.includes(u.name!)).map((u) => u.part))
          expect(parts.size, tag(t)).toBe(2)
        }
        if (c.errorRuleId === 'tm-zwei-unbekannte') expect(open.length > 1 && open.includes(target), tag(t)).toBe(true)
        if (c.errorRuleId === 'tm-faellt-heraus' || c.errorRuleId === 'tm-kommt-nicht-vor') expect(open, tag(t)).not.toContain(target)
      }
    }
  })

  it('Gleichungssystem: beide Gleichungen enthalten genau die zwei Unbekannten, falsche Paare noch weitere', () => {
    const sys = SAMPLE.filter((t) => stepOf(t, 'system'))
    expect(sys.length).toBeGreaterThan(5)
    for (const t of sys) {
      const start = stepOf(t, 'start')!
      const names = [...start.question.matchAll(/\$(F_\{B[xy]\}|F_\{A[xy]\})\$/g)].map((m) => m[1]).sort()
      expect(names.length, tag(t)).toBe(2)
      const pairOf = (content: string) => content.split(' und ').map((l) => labelEq(t, l))
      for (const e of pairOf(correctOf(start).content)) expect(openOf(t, e.body, e.eq).sort(), tag(t)).toEqual(names)
      for (const c of start.choices.filter((x) => !x.correct)) expect(pairOf(c.content).some((e) => openOf(t, e.body, e.eq).some((n) => !names.includes(n))), `${tag(t)} ${c.content}`).toBe(true)
    }
  })

  it('Probe am Teil ohne Momentengleichung: geht auf und findet einen falschen ersten Wert', () => {
    let found = 0
    for (const t of SAMPLE) {
      const pr = stepOf(t, 'probe')!
      // der Teil, an dem schon um das Gelenk gerechnet wurde
      const partEq = t.steps
        .filter((s) => s.id.startsWith('momente-'))
        .map((s) => String(s.established))
        .find((e) => !e.startsWith(String.raw`\text{ganz:}`))!
      const k = partEq.startsWith(String.raw`\text{links:}`) ? 1 : 0
      const right = labelEq(t, correctOf(pr).content)
      expect(right.body, tag(t)).toBe(k)
      for (const c of pr.choices.filter((x) => !x.correct)) expect(c.errorRuleId, tag(t)).toBe('tm-probe-gleiche')
      const last = (Array.isArray(pr.established) ? pr.established : [pr.established]).at(-1) as string
      expect(/(= 0|\\approx 0)$/.test(last), tag(t)).toBe(true)
      if (!('p' in right.eq)) throw new Error('Probe ohne Momentenpunkt')
      const p = right.eq.p
      // mit den gezeigten Werten bis auf Rundung null (eigene Rechnung)
      const shown = balance(t, k, (n) => t.shown.get(n)!, p).m
      expect(Math.abs(shown), tag(t)).toBeLessThan(0.15)
      // erster Wert um 1 falsch, alles andere damit richtig weitergerechnet: Die Probe merkt es
      const vals = t.answers.map((a) => a.value)
      vals[0] += 1
      t.answers.forEach((a, i) => {
        if (i > 0 && a.follow?.kind === 'sum') vals[i] = a.follow.terms.reduce((acc, x) => acc + x.slope * (vals[x.from] - t.answers[x.from].value), a.value)
      })
      const byName = new Map(t.answers.map((a, i) => [a.name, vals[i]]))
      if (Math.abs(balance(t, k, (n) => byName.get(n)!, p).m) > 0.2) found++
    }
    expect(found).toBe(SAMPLE.length)
  })
})

describe('Mehrteilig mit Gelenk: Gleichungen und Werte', () => {
  it('Momentengleichungen mit dem richtigen Wert, falsche Gleichungen geben andere Werte', () => {
    let checked = 0
    for (const t of SAMPLE) {
      const exact = (n: string) => t.model.exact.get(n)!
      for (const st of t.steps.filter((s) => s.id.startsWith('momente-'))) {
        const right = correctOf(st).content
        const names = namesIn(right)
        if (names.length === 1) {
          const f = lhsOf(right, names)
          const b = f(0)
          const x = -b / (f(1) - b)
          // die Gleichung (mit den eingesetzten gerundeten Werten) ergibt den gezeigten Wert
          expect(Math.abs(x - t.shown.get(names[0])!), `${tag(t)} ${st.id} ${right}`).toBeLessThanOrEqual(0.0051)
          for (const c of st.choices.filter((y) => !y.correct)) {
            if (!namesIn(c.content).includes(names[0])) continue
            const g = lhsOf(c.content, names)
            const b2 = g(0)
            const x2 = -b2 / (g(1) - b2)
            expect(Math.abs(x2 - x), `${tag(t)} ${c.content}`).toBeGreaterThanOrEqual(Math.max(0.02 * Math.abs(x), 0.02) - 1e-9)
          }
        } else {
          // Gleichungssystem: mit den genauen Werten erfüllt, die falschen nicht
          expect(names.length, tag(t)).toBe(2)
          const f = lhsOf(right, names)
          const scale = Math.abs(f(0, 0)) + 1
          expect(Math.abs(f(...names.map(exact))) / scale, `${tag(t)} ${right}`).toBeLessThan(1e-6)
          for (const c of st.choices.filter((y) => !y.correct)) {
            const g = lhsOf(c.content, names)
            expect(Math.abs(g(...names.map(exact))), `${tag(t)} ${c.content}`).toBeGreaterThan(0.05)
          }
        }
        checked++
      }
    }
    expect(checked).toBeGreaterThan(300)
  })

  it('Ergebnisse der Schritte wie gerundet weitergerechnet, Summen gehen auf, falsche liegen daneben', () => {
    for (const t of SAMPLE) {
      for (const st of t.steps.filter((s) => /^(wert-|f[xy]$|gelenk$|system$)/.test(s.id))) {
        const right = correctOf(st).content
        const names = namesIn(right)
        const vals = numbersIn(right)
        expect(vals.length, `${tag(t)} ${right}`).toBe(names.length)
        names.forEach((n, i) => expect(Math.abs(vals[i] - t.shown.get(n)!), `${tag(t)} ${st.id} ${n}`).toBeLessThan(1e-9))
        // die Summen unter „Bisher“ gehen mit den gezeigten Werten auf
        const lines = (Array.isArray(st.established) ? st.established : []) as string[]
        for (const line of lines.filter((l) => SUM_TAG.test(l))) {
          const eq = line.replace(SUM_TAG, '')
          const ns = namesIn(eq)
          const f = lhsOf(`$${eq}$`, ns)
          expect(Math.abs(f(...ns.map((n) => t.shown.get(n)!))), `${tag(t)} ${line}`).toBeLessThan(0.006 * (1 + ns.length))
        }
        for (const c of st.choices.filter((y) => !y.correct)) {
          const w = numbersIn(c.content)
          expect(
            w.some((v, i) => Math.abs(v - vals[i]) >= 0.0099),
            `${tag(t)} ${c.content}`,
          ).toBe(true)
        }
      }
    }
  })

  it('Gelenkkräfte am Teil, an dem sie gegengleich wirken, mit Minus in den Summen', () => {
    for (const t of SAMPLE) {
      const g = stepOf(t, 'gelenk')!
      const neg = t.partsScene.positive === 0 ? 'rechten' : 'linken'
      expect(g.question, tag(t)).toContain(`am ${neg} Teil`)
      const est = g.established as readonly string[]
      expect(est[0], tag(t)).toMatch(/:\}\\ \{-\}F_\{Gx\}/)
      expect(est[1], tag(t)).toMatch(/:\}\\ \{-\}F_\{Gy\}/)
      // kein Minus mit Abstand wie ein Rechenzeichen am Zeilenanfang
      for (const s of t.steps) for (const line of [s.established ?? []].flat()) expect(line, `${tag(t)} ${s.id}`).not.toMatch(/(\\ |\\colon\\ |\\qquad )-/)
      const gleich = g.choices.find((c) => c.errorRuleId === 'tm-frei-gleich')!
      expect(numbersIn(gleich.content), tag(t)).toEqual(numbersIn(correctOf(g).content).map((v) => (v === 0 ? 0 : -v)))
      // frei: das Vorzeichen der Gelenkkraft verwechselt heißt „gleich gerichtet“
      for (const a of t.answers.filter((x) => x.name.startsWith('F_{G') && Math.abs(x.value) > 0.05)) {
        const w = a.wrongs.find((x) => Math.abs(x.value + a.value) < 1e-9)
        expect(w?.rule, `${tag(t)} ${a.name}`).toBe('tm-frei-gleich')
      }
    }
  })

  it('jeder Schritt: drei oder vier Antworten, genau eine richtig, eigene Ids', () => {
    for (const t of SAMPLE) {
      expect(new Set(t.steps.map((s) => s.id)).size, tag(t)).toBe(t.steps.length)
      for (const s of t.steps) {
        expect(s.choices.length, `${tag(t)} ${s.id}`).toBeGreaterThanOrEqual(3)
        expect(s.choices.filter((c) => c.correct).length, `${tag(t)} ${s.id}`).toBe(1)
        expect(new Set(s.choices.map((c) => c.content)).size, `${tag(t)} ${s.id}`).toBe(s.choices.length)
      }
      expect(t.steps.slice(0, 2).map((s) => s.id), tag(t)).toEqual(['abzaehlen', 'teile'])
      expect(t.steps.at(-1)!.id, tag(t)).toBe('probe')
    }
  })

  it('alle Gestalten kommen vor, auch mit Streckenlast, Einspannung, Pendelstütze, schrägem Loslager und Seil', () => {
    const plans = new Set(SAMPLE.map((t) => t.partsScene.plan))
    expect([...plans].sort()).toEqual(['bogen', 'drei', 'einspannung', 'haengt', 'mast', 'rahmen'])
    const kinds = new Set<string>(SAMPLE.flatMap((t) => t.partsScene.joints.map((j) => (j.kind === 'los' && j.tilt > 0 ? 'losschraeg' : j.kind))))
    for (const k of ['fest', 'los', 'losschraeg', 'einspannung', 'pendel', 'seil']) expect(kinds.has(k), k).toBe(true)
    expect(SAMPLE.some((t) => stepOf(t, 'ersatz'))).toBe(true)
    expect(SAMPLE.some((t) => t.partsScene.loads.some((l) => l.kind === 'moment'))).toBe(true)
    expect(SAMPLE.some((t) => t.partsScene.loads.some((l) => l.kind === 'force' && l.dir.given !== null))).toBe(true)
  })

  it('Zahlen in den Gleichungen sind genau: Hebelarme und Ersatzkräfte mit höchstens zwei Stellen', () => {
    for (const t of SAMPLE)
      for (const l of t.partsScene.loads)
        if (l.kind === 'line') {
          const len = l.x2 - l.x1
          const force = l.shape === 'rect' ? l.q0 * len : (l.q0 * len) / 2
          const at = l.shape === 'rect' ? (l.x1 + l.x2) / 2 : l.shape === 'rise' ? l.x2 - len / 3 : l.x1 + len / 3
          expect(Math.abs(force * 100 - Math.round(force * 100)), tag(t)).toBeLessThan(1e-9)
          expect(Math.abs(at * 100 - Math.round(at * 100)), tag(t)).toBeLessThan(1e-9)
        }
  })
})

describe('Mehrteilig mit Gelenk: frei', () => {
  const entry = (v: number) => String(v).replace('.', '{,}')
  it('gerundete und genaue Werte sind richtig', () => {
    for (const t of SAMPLE.slice(0, 80)) {
      const free = prepareLagerFree(t.ref)
      expect(free.checkEntries!(t.answers.map((a) => [entry(a.value)])).kind, tag(t)).toBe('correct')
      expect(free.checkEntries!(t.answers.map((a) => [entry(Math.round(a.exact * 1000) / 1000)])).kind, tag(t)).toBe('correct')
    }
  })

  it('mit einem falschen Wert richtig weitergerechnet: nur dieser ist falsch', () => {
    let tested = 0
    for (const t of SAMPLE.slice(0, 80)) {
      const free = prepareLagerFree(t.ref)
      const vals = t.answers.map((a) => a.value)
      vals[0] += 1.37
      // Folgewerte wie jemand, der mit dem eigenen Wert weiterrechnet
      t.answers.forEach((a, i) => {
        if (i === 0 || a.follow?.kind !== 'sum') return
        vals[i] = a.follow.terms.reduce((acc, x) => acc + x.slope * (vals[x.from] - t.answers[x.from].value), a.value)
      })
      const v = free.checkEntries!(vals.map((x) => [entry(Math.round(x * 100) / 100)]))
      expect(v.kind, tag(t)).toBe('wrong')
      if (v.kind === 'wrong') {
        expect(v.marks!.map((m) => m[0]), tag(t)).toEqual(t.answers.map((_, i) => i === 0))
        if (t.answers.some((a) => a.follow?.kind === 'sum' && a.follow.terms.some((x) => x.from === 0))) {
          expect(v.message ?? '', tag(t)).toContain('richtig weitergerechnet')
          tested++
        }
      }
    }
    expect(tested).toBeGreaterThan(40)
  })

  // jede Größe einmal falsch, alle späteren damit weitergerechnet (auch über Größen mit dem Wert null, die in den Gleichungen nicht
  // dastehen: Befund der unabhängigen Prüfung vom 02.12.2026)
  it('Folgefehler über jede Größe der Kette, auch über eine mit dem Wert null', () => {
    let zero = 0
    for (const t of SAMPLE.slice(0, 80)) {
      const free = prepareLagerFree(t.ref)
      t.answers.forEach((a, j) => {
        if (Math.abs(a.value) > 30) return
        const vals = t.answers.map((b) => b.value)
        vals[j] += 1.37
        t.answers.forEach((b, i) => {
          if (i > j && b.follow?.kind === 'sum') vals[i] = b.follow.terms.reduce((acc, x) => acc + x.slope * (vals[x.from] - t.answers[x.from].value), b.value)
        })
        const v = free.checkEntries!(vals.map((x) => [entry(Math.round(x * 100) / 100)]))
        expect(v.kind, `${tag(t)} ${a.name}`).toBe('wrong')
        if (v.kind === 'wrong') expect(v.marks!.map((m) => m[0]), `${tag(t)} ${a.name}`).toEqual(t.answers.map((_, i) => i === j))
        if (a.value === 0 && t.answers.some((b) => b.follow?.kind === 'sum' && b.follow.terms.some((x) => x.from === j))) zero++
      })
    }
    expect(zero).toBeGreaterThan(3)
  })

  it('typische Fehler werden erkannt', () => {
    let tested = 0
    for (const t of SAMPLE.slice(0, 60)) {
      const free = prepareLagerFree(t.ref)
      t.answers.forEach((a, i) => {
        for (const w of a.wrongs.slice(0, 3)) {
          const vals = t.answers.map((b) => b.value)
          vals[i] = Math.round(w.value * 100) / 100
          const v = free.checkEntries!(vals.map((x) => [entry(x)]))
          expect(v.kind, `${tag(t)} ${a.name} ${w.rule}`).toBe('wrong')
          if (v.kind === 'wrong' && v.error) {
            expect(MECH_ERROR_RULES.some((r) => r.id === v.error!.id)).toBe(true)
            tested++
          }
        }
      })
    }
    expect(tested).toBeGreaterThan(300)
  })
})

describe('Mehrteilig mit Gelenk: Bilder, Fehler, Karten', () => {
  it('Bild der Aufgabe: Tragwerk mit Gelenk, Lagern und Maßketten; Ergebnis: getrennte Teile mit allen Kräften', () => {
    for (const t of SAMPLE) {
      const fig = t.statics
      expect(fig.hinges, tag(t)).toEqual([t.partsScene.hinge])
      expect(fig.supports.length, tag(t)).toBe(t.partsScene.joints.length)
      for (const j of t.partsScene.joints) expect(fig.dimsX, `${tag(t)} ${j.name}`).toContain(Math.round(j.at.x * 1000) / 1000)
      expect(fig.dimsX, tag(t)).toContain(Math.round(t.partsScene.hinge.x * 1000) / 1000)
      expect(fig.points.map((p) => p.name).sort(), tag(t)).toEqual([...t.partsScene.joints.map((j) => j.name), 'G'].sort())
      const labels = (t.resultStatics.reactions ?? []).map((r) => r.label).sort()
      expect(labels, tag(t)).toEqual(unknownsOf(t).map((u) => u.name!).sort())
    }
  })

  it('jeder Fehler steht im Katalog der Lagerkräfte und auf einer Lernkarte; die neuen kommen vor', () => {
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
    for (const id of ['tm-gelenk-am-ganzen', 'tm-gelenk-fremde-last', 'tm-gelenk-system', ...MEHRTEILIG_CUT_RULES]) expect(used.has(id), id).toBe(true)
    const frei = [...used].filter((id) => id.startsWith('tm-frei-'))
    for (const id of frei) expect([...LAGER_CUT_RULES, ...MEHRTEILIG_CUT_RULES], id).toContain(id)
  })

  it('Lernkarten der Schritte gibt es; die Karte zeigt Aufgaben des Bausteins', () => {
    const ids = new Set(MECH_CARD_LIST.map((c) => c.id))
    for (const t of SAMPLE) for (const c of t.cards) expect(ids.has(c), c).toBe(true)
    const card = MECH_CARD_LIST.find((c) => c.id === 'tm-mehrteilig')!
    for (const e of card.examples) {
      const ex = 'mech' in e ? e.mech : null
      expect(ex?.block).toBe(MEHRTEILIG_BLOCK)
      const t = buildMechTask({ level: ex!.level, seed: blockSeed(ex!.block, ex!.seed) })
      expect(t.cards).toContain('tm-mehrteilig')
    }
  })
})

describe('Mehrteilig mit Gelenk: Anschluss und Abwechslung', () => {
  it('Nummern mit Baustein, immer allein, in Stufen 4 und 5 (Stufe 5 mit Buchstaben, Schritt 3c-1), frei mit Zahlen', () => {
    const r = ref(4711)
    expect(formatTaskNumber(r)).toBe('mehrteilig.4-4711')
    expect(parseTaskNumber('mehrteilig.4-4711')).toEqual(r)
    expect(mechTaskBlocks(r)).toEqual([MEHRTEILIG_BLOCK])
    expect(hasLagerFreeTask(r)).toBe(true)
    expect(buildMechTask(r).form.startsWith(`tm-lager|4|${MEHRTEILIG_BLOCK}|`)).toBe(true)
    for (const level of [4, 5] as const) expect(LAGER_PLAYABLE_COMBOS[level]).toContain(MEHRTEILIG_BLOCK)
    for (const level of [1, 2, 3] as const) expect(LAGER_PLAYABLE_COMBOS[level]).not.toContain(MEHRTEILIG_BLOCK)
  })

  it('neue Nummer: nur angekreuzte Bausteine', () => {
    for (let i = 0; i < 30; i++) expect(mechTaskBlocks({ level: 4, seed: nextLagerSeed(4, new Set([MEHRTEILIG_BLOCK])) })).toEqual([MEHRTEILIG_BLOCK])
    for (let i = 0; i < 30; i++) {
      expect(mechTaskBlocks({ level: 4, seed: nextLagerSeed(4, new Set(['einzelkraft', 'rahmen'])) })).not.toContain(MEHRTEILIG_BLOCK)
      expect(mechTaskBlocks({ level: 3, seed: nextLagerSeed(3) })).not.toContain(MEHRTEILIG_BLOCK)
    }
    // ohne Auswahl kommt der Baustein in Stufe 4 auch dran
    const seen = Array.from({ length: 300 }, () => mechTaskBlocks({ level: 4, seed: nextLagerSeed(4) }))
    expect(seen.some((b) => b.includes(MEHRTEILIG_BLOCK))).toBe(true)
  })

  it('jede Nummer baut eine Aufgabe', () => {
    for (let s = 201; s <= 500; s++) expect(() => task(s)).not.toThrow()
  })

  // Kennzahlen aus docs/PLAN-M2b.md: unter 200 Aufgaben mindestens 100 Formen, keine öfter als 3 von 100
  it('mindestens 100 Formen unter 200, keine öfter als 3 %', () => {
    const stats = varietyStats(SAMPLE.map((t) => t.form))
    expect(stats.distinct).toBeGreaterThanOrEqual(100)
    expect(stats.maxShare).toBeLessThanOrEqual(0.03)
  })
})
