import { describe, expect, it } from 'vitest'
import { cardsInTopic } from '../explain/cards.ts'
import type { GuidedStep } from '../guided/types.ts'
import { createRng } from '../random/rng.ts'
import { type Hole, type Plate, LAGEN, decodePlate, differentLooks, holesOf, judgeHoles, plateOf } from './assembly.ts'
import { type AssemblyFigure, type Station } from './assemblyFigures.ts'
import { BUILDS, BUILD_CASES } from './buildCases.ts'
import { CHAIN_LINKS, ERROR_CHAINS } from './errorChains.ts'
import { konErrorRulesOf } from './errorRules.ts'
import { konFigure } from './figures.ts'
import { changesFor, wrongAfter } from './generators/montageLagen.ts'
import { JOINTS } from './joints.ts'
import { checkEquations, formulasIn, num, valueOf } from './texCheck.ts'
import { LEVELS, byKind, correctOf as correctChoice } from './topicSuite.ts'

// „Montagegerecht gestalten“ (M15 Schritt 3a), nachgerechnet: jede Zahl aus dem Aufgabentext und dem Bild mit eigenen Formeln, jede gesetzte
// Rechnung mit einem eigenen kleinen Rechner (texCheck.ts), jede Lage durch Vergleichen der Bohrungen in ganzen Graden.

const COURSE = 'kon-montage'
const KINDS = ['lagen-urteil', 'lagen-antippen', 'lagen-zaehlen', 'bohrbild-wahl', 'bohrung-versetzen', 'halter-tauschen', 'baugruppe', 'fehlerkette', 'fuege-bild', 'fuege-stelle', 'fuegezeit', 'bau-zuordnen', 'bau-wahl', 'montagezeit', 'bau-rechnen']
const tasks = KINDS.flatMap((kind) => byKind(COURSE, kind, LEVELS, 900).map(({ calc }) => ({ kind, task: calc.task, form: calc.form })))
const of = (kind: string) => tasks.filter((t) => t.kind === kind)
const correctOf = (step: GuidedStep) => correctChoice(step).content
const step = (steps: readonly GuidedStep[], id: string) => steps.find((s) => s.id === id)
const figureOf = <K extends AssemblyFigure['kind']>(id: string | undefined, kind: K) => {
  const f = konFigure(id ?? '')
  expect(f?.kind, id).toBe(kind)
  return f as Extract<AssemblyFigure, { kind: K }>
}

// Passende und falsche Lagen, durch Ausprobieren in ganzen Graden
function lagenOf(plate: Plate) {
  const list = holesOf(plate)
  const lands = (turn: number, back: boolean) => {
    const [c, s] = [Math.cos((turn * Math.PI) / 180), Math.sin((turn * Math.PI) / 180)]
    return list.every((h) => list.some((t) => t.d === h.d && Math.hypot(c * (back ? -h.x : h.x) - s * h.y - t.x, s * (back ? -h.x : h.x) + c * h.y - t.y) < 0.5))
  }
  const fit = (plate.collar ? [false] : [false, true]).flatMap((back) => Array.from({ length: 360 }, (_, turn) => ({ turn, back })).filter((p) => lands(p.turn, p.back)))
  const bad = (p: { turn: number; back: boolean }) => (plate.mark === 'pfeil' ? p.turn !== 0 || p.back : plate.mark === 'seite' ? p.back : plate.mark === 'oben' ? p.turn !== 0 : false)
  return { fit: fit.length, wrong: fit.filter(bad).length, turned: fit.filter((p) => bad(p) && !p.back).length, verdict: (p: { turn: number; back: boolean }) => (!fit.some((f) => f.turn === p.turn && f.back === p.back) ? 'nicht' : bad(p) ? 'falsch' : 'richtig') }
}

// Wirkt „eine Bohrung versetzen“ wirklich? Eine beliebige Bohrung rückt 16 mm zur Seite, auf dem Lochkreis 20° weiter
function shiftHelps(plate: Plate, round: boolean) {
  const { holes } = plate.pattern
  return holes.some((_, k) => {
    const moved = holes.map((h, i) => {
      if (i !== k) return h
      const [c, s] = [Math.cos(Math.PI / 9), Math.sin(Math.PI / 9)]
      return round ? { ...h, x: c * h.x - s * h.y, y: s * h.x + c * h.y } : { ...h, x: h.x - 16 }
    })
    return lagenOf({ ...plate, view: 0, pattern: { ...plate.pattern, holes: moved } }).wrong === 0
  })
}
// Abstände und Größen der Bohrungen: gleich bei allen, die sich gegeneinander tauschen lassen
const fingerprint = (holes: readonly Hole[]) =>
  holes.flatMap((a, i) => holes.slice(i + 1).map((b) => `${Math.min(a.d, b.d)}/${Math.max(a.d, b.d)}/${Math.round(Math.hypot(a.x - b.x, a.y - b.y))}`)).sort().join(' ')

describe('Montage: jede Art kommt vor', () => {
  it('von jeder Art gibt es genug Aufgaben zum Nachrechnen', () => {
    for (const kind of KINDS) expect(of(kind).length, kind).toBeGreaterThan(40)
  })
})

describe('Montage: Lagen der Platte', () => {
  it('der Aufgabentext nennt das Merkmal, das im Bild steckt, und den Bund', () => {
    const said = { pfeil: /Der Pfeil muss nach oben zeigen/, seite: /beschichtete Seite muss hinten/, oben: /Aussparung am Rand muss oben/, egal: /Jede Lage ist richtig/ }
    for (const kind of ['lagen-urteil', 'lagen-antippen', 'lagen-zaehlen'])
      for (const { task, form } of of(kind)) {
        const f = konFigure(task.steps[0].figure!) as Extract<AssemblyFigure, { kind: 'plate' | 'poses' }>
        for (const [mark, pattern] of Object.entries(said)) expect(pattern.test(task.situation!), `${form} ${mark}`).toBe(mark === f.plate.mark)
        expect(/Bund/.test(task.situation!), form).toBe(f.plate.collar)
      }
  })

  it('Lagen beurteilen: jedes Urteil stimmt', () => {
    for (const { task, form } of of('lagen-urteil')) {
      const f = figureOf(task.steps[0].figure, 'poses')
      const truth = lagenOf(f.plate)
      expect(task.steps[0].match!.rows.map((r) => r.answer), form).toEqual(f.poses.map((p) => truth.verdict(LAGEN[p])))
    }
  })

  it('kein Bild zeigt zweimal dieselbe Ansicht; beim Zählen sagt der Text, dass auch gleich aussehende Lagen zählen', () => {
    for (const kind of ['lagen-urteil', 'lagen-antippen'])
      for (const { task, form } of of(kind)) {
        const f = figureOf(task.steps[0].figure, 'poses')
        expect(differentLooks(f.plate, f.poses), form).toEqual(f.poses)
      }
    for (const { task, form } of of('lagen-zaehlen')) expect(/Zähle jede Lage einzeln/.test(task.situation!), form).toBe(figureOf(task.steps[0].figure, 'plate').plate.mark !== 'pfeil')
  })

  it('gefährliche Lage antippen: genau eine Lage passt und ist falsch, und zwar die richtige Antwort', () => {
    for (const { task, form } of of('lagen-antippen')) {
      const f = figureOf(task.steps[0].figure, 'poses')
      const truth = lagenOf(f.plate)
      const bad = f.poses.flatMap((p, i) => (truth.verdict(LAGEN[p]) === 'falsch' ? [String(i + 1)] : []))
      expect(bad, form).toEqual([correctChoice(task.steps[0]).spot])
    }
  })

  it('Lagen zählen: beide Zahlen, und der Rat passt zu ihnen', () => {
    for (const { task, form } of of('lagen-zaehlen')) {
      const { plate } = figureOf(task.steps[0].figure, 'plate')
      const truth = lagenOf(plate)
      expect(num(formulasIn(correctOf(step(task.steps, 'lagen-passen')!))[0] ?? correctOf(step(task.steps, 'lagen-passen')!)), form).toBe(truth.fit)
      expect(num(formulasIn(correctOf(step(task.steps, 'lagen-falsch')!))[0] ?? correctOf(step(task.steps, 'lagen-falsch')!)), form).toBe(truth.wrong)
      const advice = step(task.steps, 'lagen-rat')
      if (!advice) continue
      const said = correctOf(advice)
      expect(/zur Seite versetzen/.test(said), `${form}: ${said}`).toBe(truth.wrong > 0)
      if (/versetzen/.test(said)) expect(shiftHelps(plate, /Lochkreis/.test(said)), `${form}: ${said}`).toBe(true)
      if (/regelmäßig/.test(said)) expect(lagenOf({ ...plate, pattern: plateOf(plate.pattern.base, plate.mark).pattern }).wrong, form).toBe(0)
    }
  })

  it('Bohrbild wählen: nur das richtige lässt keine falsche Lage zu und verbietet keine verlangte', () => {
    for (const { task, form } of of('bohrbild-wahl')) {
      for (const c of task.steps[0].choices) {
        const { plate } = figureOf(c.figure, 'plate')
        const truth = lagenOf(plate)
        const all = LAGEN.every((l) => truth.verdict(l) !== 'nicht' || (plate.mark === 'oben' ? l.turn !== 0 : plate.mark !== 'egal'))
        expect(truth.wrong === 0 && all, `${form}: ${c.content}`).toBe(c.correct)
      }
    }
  })

  it('Bohrung versetzen: jede angebotene Änderung ausprobiert, der Text nennt dieselben Maße', () => {
    const count = (list: readonly Hole[]) => {
      const f = (h: Hole) => `${h.x.toFixed(2)}`
      expect(list.map(f)).not.toContain('NaN')
      return wrongAfter(list)
    }
    for (let i = 0; i < 300; i++) {
      const rng = createRng(`versetzen-${i}`)
      const base = i % 2 === 0 ? 'quadrat' : 'rechteck'
      const start = plateOf(base, 'pfeil').pattern.holes
      const { right, wrong } = changesFor(rng, base)
      expect(count(right.holes!), right.text).toBe(0)
      for (const w of wrong) if (w.holes) expect(count(w.holes), w.text).toBeGreaterThan(0)
      for (const c of [right, ...wrong]) {
        const [left, down] = [/\$([\d{},]+)\\,\\text\{mm\}\$ nach links/, /\$([\d{},]+)\\,\\text\{mm\}\$ nach unten/].map((p) => num(p.exec(c.text)?.[1] ?? '0'))
        if (!c.holes || (left === 0 && down === 0)) continue
        const all = c.text.startsWith('Alle')
        c.holes.forEach((h, k) => expect([start[k].x - h.x, start[k].y - h.y].map((x) => Math.round(x * 100) / 100), c.text).toEqual(k === 0 || all ? [left, down] : [0, 0]))
        if (c.figure) expect(figureOf(c.figure, 'shift').after, c.figure).toEqual(c.holes)
        if (c.play) expect(figureOf(c.play, 'plateplay').start, c.play).toEqual({ base, left, down })
      }
    }
    expect(judgeHoles(plateOf('quadrat', 'pfeil').pattern.holes).wrong).toBe(7)
  })
})

describe('Montage: Halter und Baugruppe', () => {
  it('Halter: genau das genannte Paar lässt sich mit Folgen tauschen, „Bei keinem Paar“ nur, wenn es keines gibt', () => {
    for (const { task, form } of of('halter-tauschen')) {
      const { brackets } = figureOf(task.steps[0].figure, 'brackets')
      const pairs = brackets.flatMap((a, i) => brackets.slice(i + 1).flatMap((b, k) => (a.distance === b.distance && a.screw === b.screw && a.height !== b.height ? [`Halter ${i + 1} und ${i + k + 2}`] : [])))
      expect(pairs.length, form).toBeLessThanOrEqual(1)
      expect(correctOf(task.steps[0]), form).toBe(pairs[0] ?? 'Bei keinem Paar')
    }
  })

  const trouble = (s: Station) => {
    if ('pair' in s) return s.pair[0].distance === s.pair[1].distance && s.pair[0].screw === s.pair[1].screw && s.pair[0].height !== s.pair[1].height ? 'vertauschen' : null
    const { wrong, turned } = lagenOf(s.plate)
    return wrong === 0 ? null : turned === 0 ? 'gewendet falsch anschrauben, nur gedreht nicht' : turned === wrong ? 'verdreht falsch anschrauben, gewendet nicht' : 'verdreht und auch gewendet falsch anschrauben'
  }
  it('Baugruppe: genau ein Teil hat eine Schwachstelle, und die Beschreibung stimmt', () => {
    for (const { task, form } of of('baugruppe')) {
      const { stations } = figureOf(task.steps[0].figure, 'stations')
      const found = stations.map(trouble)
      expect(found.filter((t) => t !== null).length, form).toBe(1)
      const at = found.findIndex((t) => t !== null)
      expect(correctChoice(task.steps[0]).spot, form).toBe(String(at + 1))
      expect(task.resultText, form).toContain(found[at])
    }
  })

  it('Baugruppe: kein Teil passt an die Stelle eines anderen (außer dem genannten Paar), und das Versetzen einer Bohrung hilft wirklich', () => {
    for (const { task, form } of of('baugruppe')) {
      const { stations } = figureOf(task.steps[0].figure, 'stations')
      const prints = stations.map((s) => ('pair' in s ? `${s.pair[0].screw}/${s.pair[0].screw}/${s.pair[0].distance}` : fingerprint(holesOf(s.plate))))
      expect(new Set(prints).size, `${form}: ${prints.join(' | ')}`).toBe(prints.length)
      const fix = step(task.steps, 'baugruppe-abhilfe')
      const bad = stations[Number(correctChoice(task.steps[0]).spot) - 1]
      if (fix && 'plate' in bad) expect(shiftHelps(bad.plate, /Lochkreis/.test(correctOf(fix))), form).toBe(true)
    }
    expect(shiftHelps(plateOf('zwei', 'pfeil'), false)).toBe(false)
  })

  it('Fehlerketten: vier Glieder, eine Maßnahme an der Quelle, alle Fälle verschieden', () => {
    expect(new Set(ERROR_CHAINS.map((c) => c.id)).size).toBe(ERROR_CHAINS.length)
    for (const c of ERROR_CHAINS) expect(new Set([...CHAIN_LINKS.map((l) => c.steps[l]), c.prevents]).size, c.id).toBe(5)
  })
})

describe('Montage: Zeiten und Kosten', () => {
  const share = { bohrung: 0.7, stift: 0.6 }
  const seconds = (text: string, pattern: RegExp) => num(pattern.exec(text)?.[1] ?? 'x')
  const first = (s: GuidedStep) => num(formulasIn(correctOf(s))[0].replace(/\\,\\text\{.*$/, ''))
  const close = (a: number, b: number, context: string) => expect(Math.abs(a - b), `${context}: ${a} gegen ${b}`).toBeLessThanOrEqual(0.0051 + 1e-4 * Math.abs(b))

  it('Fügezeit: jeder Schritt aus dem Text nachgerechnet', () => {
    const seen = new Set<string>()
    for (const { task, form } of of('fuegezeit')) {
      const text = task.situation!
      expect(text, form).toMatch(/angefaster Bohrung \$70\\,\\%\$ und mit angefastem Stift \$60\\,\\%\$/)
      const later = text.slice(text.indexOf('der Zeit.'))
      const now = /Stift/.test(later) ? 'stift' : 'bohrung'
      const known = seconds(text, /dauert (?:das |jeder |)\$([\d{},]+)\\,\\text\{s\}\$/)
      const fromOther = /Bisher ist/.test(text)
      const other = now === 'stift' ? 'bohrung' : 'stift'
      const sharp = fromOther ? known / share[other] : known
      const n = seconds(task.steps.map((s) => s.question).join(' '), /stecken \$(\d+)\$/)
      const perDevice = n * sharp * (1 - share[now])
      const count = num(/bei \$([\d\\,]+)\$ Stück im Jahr/.exec(step(task.steps, 'ersparnis-stunden')?.question ?? '')?.[1] ?? 'x')
      const wage = num(/kostet \$(\d+)\$/.exec(step(task.steps, 'ersparnis-euro')?.question ?? '')?.[1] ?? 'x')
      const truth: Record<string, number> = {
        fuegezeit: sharp * share[now],
        'fuegezeit-neu': sharp * share[now],
        'fuegezeit-scharf': sharp,
        'ersparnis-stelle': sharp * (1 - share[now]),
        'ersparnis-geraet': perDevice,
        'ersparnis-stunden': (perDevice * count) / 3600,
        'ersparnis-euro': (perDevice * count * wage) / 3600,
      }
      for (const s of task.steps) {
        if (!(s.id in truth)) continue
        seen.add(s.id)
        close(first(s), truth[s.id], `${form} ${s.id}`)
      }
      const worth = step(task.steps, 'fase-lohnt')
      if (worth) {
        const price = num(/kostet \$([\d{},]+)\$/.exec(worth.question)![1])
        expect(/^Ja, die Montage/.test(correctOf(worth)), form).toBe(price * n * count < truth['ersparnis-euro'])
      }
    }
    expect(seen.size).toBe(7)
  })

  it('Arbeitsplan: Summe, Minuten, Ersparnis im Jahr und größter Posten aus der Tabelle', () => {
    for (const { task, form } of of('montagezeit')) {
      const { rows } = figureOf(task.steps[0].figure, 'workplan')
      const total = rows.reduce((s, r) => s + r.count * r.seconds, 0)
      close(first(task.steps[0]), total, form)
      const minutes = step(task.steps, 'montagezeit-minuten')
      if (minutes) close(first(minutes), total / 60, form)
      const most = step(task.steps, 'groesster-posten')
      if (most) expect(correctOf(most), form).toBe([...rows].sort((a, b) => b.count * b.seconds - a.count * a.seconds)[0].operation.name)
      const saving = step(task.steps, 'ersparnis')
      if (!saving) continue
      const gone = rows.find((r) => ({ schluessel: /Wechseln/, messen: /Messen/, anreissen: /Anreißen/, wenden: /Wenden/, schrauben: /Schrauben entfällt/ })[r.operation.id as 'wenden']?.test(saving.question))!
      close(first(saving), gone.count * gone.seconds, form)
      // ohne Schrauben auch kein Wechsel des Schraubers
      if (gone.operation.id === 'schrauben') expect(rows.some((r) => r.operation.id === 'schluessel'), form).toBe(false)
      const hours = step(task.steps, 'ersparnis-stunden')
      if (!hours) continue
      const count = num(/bei \$([\d\\,]+)\$ Stück/.exec(hours.question)![1])
      close(first(hours), (gone.count * gone.seconds * count) / 3600, form)
      const money = step(task.steps, 'ersparnis-euro')!
      close(first(money), (gone.count * gone.seconds * count * num(/kostet \$(\d+)\$/.exec(money.question)![1])) / 3600, form)
    }
  })

  it('ein Teil oder mehrere: Montagekosten, Ersparnis, Stückzahl und Entscheidung aus der Tabelle', () => {
    for (const { task, form } of of('bau-rechnen')) {
      const { split, whole, wage } = figureOf(step(task.steps, 'bau-ersparnis')!.figure, 'designs')
      const mount = (s: number) => (s / 3600) * wage
      const saved = split.parts / 100 + mount(split.seconds) - whole.parts / 100 - mount(whole.seconds)
      const cost = step(task.steps, 'montagekosten')
      if (cost) close(first(cost), mount(split.seconds), form)
      close(first(step(task.steps, 'bau-ersparnis')!), saved, form)
      const limit = first(step(task.steps, 'bau-grenze')!)
      close(limit, whole.tool / saved, form)
      const decide = step(task.steps, 'bau-entscheidung')!
      const count = num(/insgesamt \$([\d\\,]+)\$ Stück/.exec(decide.question)![1])
      expect(/^Ein Teil/.test(correctOf(decide)), `${form}: ${count} gegen ${limit}`).toBe(count * saved > whole.tool)
      expect(Math.abs(count / limit - 1), form).toBeGreaterThanOrEqual(0.2)
    }
  })

  it('jede gesetzte Rechnung stimmt, in Erklärungen, Ergebnissen und auf den Karten', () => {
    let checked = 0
    for (const { task, form } of tasks) {
      checked += checkEquations(formulasIn(task.resultText ?? ''), form)
      for (const s of task.steps) checked += checkEquations([...formulasIn(s.explanation.short), ...formulasIn(s.explanation.detailed)], `${form} ${s.id}`)
    }
    expect(checked).toBeGreaterThan(2000)
    let onCards = 0
    for (const card of cardsInTopic(COURSE)) for (const example of card.examples) if ('lines' in example) onCards += checkEquations(example.lines.flatMap((l) => (l.latex ? [l.latex] : [])), card.id)
    expect(onCards).toBeGreaterThanOrEqual(7)
  })
})

describe('Montage: Katalogbeispiele der Rechenfehler', () => {
  it('jedes Beispiel ist die falsche Rechnung zu den Zahlen oben in errorRulesMontage.ts, das Ergebnis weicht ab', () => {
    // Fügezeit scharf 5 s, Bohrung angefast 3,5 s; Plan 4 · 3 + 6 · 8 + 1 · 20 s; Teile 3,00 € + 1,50 € gegen 1,20 €, Werkzeug 33 000 €
    const plan = 4 * 3 + 6 * 8 + 20
    const saved = 3 + 1.5 - 1.2
    const rows: Record<string, readonly [wrong: number, right: number]> = {
      'kon-fuegezeit': [0.7 * 5, 0.6 * 5],
      'kon-fuege-abgezogen': [0.4 * 5, 0.6 * 5],
      'kon-fuege-mal': [5 / 0.6, 0.6 * 5],
      'kon-fuege-basis': [0.6 * 3.5, 0.6 * 5],
      'kon-fuege-neu': [0.6 * 5, 5 - 0.6 * 5],
      'kon-fuege-einer': [5 - 3, 4 * (5 - 3)],
      'kon-montage-anzahl': [3 + 8 + 20, plan],
      'kon-montage-neben': [plan - 20, plan],
      'kon-zeit-minuten': [150 / 100, 150 / 60],
      'kon-zeit-stunden': [7200 / 60, 7200 / 3600],
      'kon-bau-ohne-montage': [3 - 1.2, saved],
      'kon-bau-summe': [33_000 / (4.5 + 1.2), 33_000 / saved],
      'kon-bau-eine': [33_000 / 1.2, 33_000 / saved],
    }
    const rect = lagenOf(plateOf('rechteck', 'pfeil'))
    const counted: Record<string, readonly [wrong: number, right: number]> = {
      'kon-lagen-wenden': [2, rect.fit],
      'kon-lagen-drehen': [2, rect.fit],
      'kon-lagen-alle': [8, rect.fit],
      'kon-lagen-eine': [1, rect.fit],
      'kon-lagen-richtige': [rect.fit, rect.wrong],
      'kon-lagen-merkmal': [lagenOf(plateOf('rechteck', 'seite')).wrong, rect.wrong],
    }
    const rules = konErrorRulesOf(COURSE)
    expect(rules.map((r) => r.id).sort()).toEqual([...Object.keys(rows), ...Object.keys(counted), 'kon-bau-seite'].sort())
    for (const r of rules) {
      if (r.id in counted) {
        const [wrong, right] = counted[r.id]
        expect(r.wrongFormula, r.id).toBe(String.raw`${wrong} \text{ statt } ${right}`)
        expect(wrong, r.id).not.toBe(right)
      } else if (r.id in rows) {
        const [wrong, right] = rows[r.id]
        const sides = r.wrongFormula.split(/=|\\approx/)
        expect(Math.abs(valueOf(sides[0])! - wrong), r.id).toBeLessThan(1e-9)
        expect(checkEquations([r.wrongFormula], r.id), r.id).toBe(1)
        expect(Math.abs(wrong / right - 1), r.id).toBeGreaterThan(0.06)
      } else {
        // Grenze 10 000 Stück, geplant 6000: ein Teil lohnt sich gerade nicht
        expect(33_000 / saved).toBeCloseTo(10_000)
        expect(r.wrongFormula).toContain(String.raw`6000 < 10\,000`)
      }
    }
  })
})

describe('Montage: Fälle und Fügestellen', () => {
  it('Fügestellen: Mangel, Abhilfe und Grund sind überall verschieden, jede hat drei falsche Gründe und drei falsche Abhilfen', () => {
    for (const key of ['name', 'flaw', 'fix', 'reason'] as const) expect(new Set(JOINTS.map((j) => j[key])).size, key).toBe(JOINTS.length)
    for (const j of JOINTS) {
      expect(j.wrongReasons.length, j.id).toBeGreaterThanOrEqual(3)
      expect(j.wrongFixes.length, j.id).toBeGreaterThanOrEqual(3)
      const all = [j.reason, j.fix, ...j.wrongReasons.map((w) => w[0]), ...j.wrongFixes.map((w) => w[0])]
      expect(new Set(all).size, j.id).toBe(all.length)
      expect(j.seen.gut, j.id).not.toBe(j.seen.schlecht)
    }
  })

  it('Bauweisen: jede kommt als richtige Antwort vor, die geänderte Bedingung führt zu einer anderen', () => {
    const build = (reason: string) => (reason.startsWith('integral') ? 'integral' : reason.startsWith('diff') ? 'differential' : 'baukasten')
    const all = BUILD_CASES.flatMap((c) => [c.first.right, c.twist.right].map(build))
    for (const b of BUILDS) expect(all.filter((x) => x === b).length, b).toBeGreaterThanOrEqual(3)
    for (const c of BUILD_CASES) expect(build(c.twist.right), c.id).not.toBe(build(c.first.right))
  })

  it('Platten in Ids lassen sich lesen', () => {
    expect(decodePlate('seitlich-3-pfeil-bund')?.collar).toBe(true)
  })
})
