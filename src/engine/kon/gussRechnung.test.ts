import { describe, expect, it } from 'vitest'
import { DEFECTS, SHRINK_PHASES } from './castDefects.ts'
import { CAST_METALS, GRAPHITES, METAL_CASES, METAL_PROPERTIES, NEEDS, castMetal, needsAgainst } from './castMetals.ts'
import { CASTINGS, FEED_VIEW, type FeedingScene, type Riser, type SolidField, blockRects, castingNumbersId, cavities, decodeScene, depthOfBlock, hotSpots, isFed, liquidPath, riserRect, sceneCode, solidField, solidTime, spotOfBlock, spotOfRiser } from './feeding.ts'
import { konFigure, konFigureText } from './figures.ts'
import { BASE, CHANGES, type Pour, flowLength, spiralPercent } from './fluidity.ts'
import { FLOW_CLAIMS, defectMixup, feedingScenes } from './generators/giessbarkeit.ts'
import { LEVELS, byKind, correctOf } from './topicSuite.ts'

// „Gusswerkstoffe und Gießbarkeit“ (M15 Schritt 1b), nachgerechnet: Werkstoffwahl ohne strittige Antworten, Richtungen beim Fließen,
// Lunker aus dem Bild (Abstand zum Sand) statt aus der Regel, Gussfehler mit eindeutiger Zuordnung.

const COURSE = 'kon-gusswerkstoffe'

describe('Gusswerkstoffe: Werkstoff wählen', () => {
  it.each(METAL_CASES.map((c) => [c.part, c] as const))('%s: genau ein Werkstoff erfüllt alles, die anderen haben einen klaren Grund gegen sich', (_, c) => {
    expect(needsAgainst(castMetal(c.best), c)).toEqual([])
    for (const m of CAST_METALS) {
      if (m.id === c.best || c.skip?.includes(m.id)) continue
      expect(needsAgainst(m, c).length, m.name).toBeGreaterThan(0)
    }
    // Aluminium und Zink nie an heiße oder mit Stahl verschweißte Teile
    if (c.needs.includes('heiss') || c.needs.includes('schweissen')) expect(castMetal(c.best).ferrous).toBe(true)
  })

  it('jede Aufgabe: nur der beste Werkstoff erfüllt alles, von den Gründen zur Auswahl trifft genau einer auf Werkstoff und Fall zu', () => {
    const all = byKind(COURSE, 'werkstoff-wahl', LEVELS)
    expect(all.length).toBeGreaterThan(100)
    for (const { calc } of all) {
      const c = METAL_CASES.find((x) => calc.task.situation!.startsWith(`${x.part}:`))!
      for (const need of c.needs) expect(calc.task.situation).toContain(NEEDS[need].text)
      for (const step of calc.task.steps) {
        const asked = CAST_METALS.find((m) => step.id === `warum-nicht-${m.id}`)
        for (const choice of step.choices) {
          if (asked) expect(needsAgainst(asked, c).some((n) => n.fail === choice.content), `${calc.form}: ${choice.content}`).toBe(choice.correct)
          else expect(needsAgainst(CAST_METALS.find((m) => m.name === choice.content)!, c).length === 0, `${calc.form}: ${choice.content}`).toBe(choice.correct)
        }
      }
    }
  })

  it('Gefüge: Bild, Name und Folge gehören zur selben Graphitform', () => {
    for (const { calc } of byKind(COURSE, 'graphit', [1, 2])) {
      const g = GRAPHITES.find((x) => x.id === calc.substance)!
      const [first, second] = calc.task.steps
      if (first.figure) {
        expect(first.figure).toMatch(new RegExp(`^kon-gefuege:${g.id},`))
        expect(correctOf(first).content).toBe(g.name)
      } else expect(correctOf(first).figure).toMatch(new RegExp(`^kon-gefuege:${g.id},`))
      expect(second.question).toContain(g.name)
    }
  })

  it('Kurzzeichen: Buchstabe und Zahlen aus dem Kurzzeichen gelesen', () => {
    const all = byKind(COURSE, 'kurzzeichen', [1, 2])
    expect(all.length).toBeGreaterThan(40)
    for (const { calc } of all) {
      const m = /EN-GJ([LS])-(\d+)(?:-(\d+))?/.exec(calc.task.instruction)!
      expect(correctOf(calc.task.steps[0]).content).toBe(m[1] === 'L' ? 'Gusseisen mit Lamellengraphit' : 'Gusseisen mit Kugelgraphit')
      expect(correctOf(calc.task.steps[1]).content).toContain(`Zugfestigkeit: mindestens $${m[2]}`)
      expect(m[3] !== undefined).toBe(m[1] === 'S')
      const strain = calc.task.steps.find((s) => s.id === 'dehnung')
      if (strain) expect(correctOf(strain).content).toBe(`Bruchdehnung: mindestens $${m[3]}\\,\\%$`)
    }
  })

  it('Eigenschaften einteilen: Zeile und Gruppe stimmen, jede Gruppe kommt vor', () => {
    for (const { calc, level } of byKind(COURSE, 'eigenschaft-einteilen', [1, 2])) {
      const { rows, targets } = calc.task.steps[0].match!
      for (const r of rows) expect(r.answer).toBe(METAL_PROPERTIES.find((p) => p.id === r.id)!.kind)
      expect(new Set(rows.map((r) => r.answer)).size).toBe(targets.length)
      expect(targets.length).toBe(level === 1 ? 2 : 3)
    }
  })
})

describe('Gusswerkstoffe: Fließen', () => {
  // Richtungen laut Quelle, unabhängig vom Modell in fluidity.ts
  const FURTHER = { heisser: true, kaelter: false, metallform: false, formwarm: true, breit: false, schneller: true } as const
  const pours: Pour[] = (['kalt', 'normal', 'heiss'] as const).flatMap((pour) => (['sand', 'metall'] as const).flatMap((mold) => [false, true].flatMap((warm) => (['eutektisch', 'breit'] as const).flatMap((alloy) => (['langsam', 'schnell'] as const).map((speed) => ({ pour, mold, warm, alloy, speed }))))))

  it('jede Änderung wirkt von jedem Anfang aus in die bekannte Richtung oder gar nicht', () => {
    for (const p of pours) {
      for (const c of CHANGES) {
        const [a, b] = [flowLength(p), flowLength(c.apply(p))]
        if (a !== b) expect(b > a, `${c.id} ${JSON.stringify(p)}`).toBe(FURTHER[c.id])
      }
      expect(spiralPercent(p)).toBeGreaterThanOrEqual(5)
      expect(spiralPercent(p)).toBeLessThanOrEqual(95)
    }
    for (const c of CHANGES) expect(flowLength(c.apply(BASE))).not.toBe(flowLength(BASE))
    for (const x of FLOW_CLAIMS) if (x.id in FURTHER) expect(x.effect).toBe(FURTHER[x.id as keyof typeof FURTHER] ? 'weiter' : 'kuerzer')
  })

  it('Aufgaben zur Spirale: Das Bild zeigt die Richtung der richtigen Antwort, falsche Ursachen gehen in die andere', () => {
    const lengths = (id: string) => /^kon-spirale:(\d+),(\d+)$/.exec(id)!.slice(1).map(Number)
    for (const { calc } of byKind(COURSE, 'spirale-wirkung', [1, 2])) {
      const [a, b] = lengths(calc.task.resultFigure!)
      expect(correctOf(calc.task.steps[0]).content.startsWith('Weiter,')).toBe(b > a)
      expect(Math.abs(b - a)).toBeGreaterThanOrEqual(6)
    }
    const all = byKind(COURSE, 'spirale-ursache', [2, 3])
    expect(all.length).toBeGreaterThan(40)
    for (const { calc } of all) {
      const step = calc.task.steps[0]
      const [a, b] = lengths(step.figure!)
      for (const choice of step.choices) {
        const c = CHANGES.find((x) => x.text === choice.content)!
        expect(FURTHER[c.id] === b > a, `${calc.form}: ${c.text}`).toBe(choice.correct)
      }
      const remedy = calc.task.steps.find((s) => s.id === 'abhilfe-fliessen')
      for (const choice of remedy?.choices ?? []) {
        const c = CHANGES.find((x) => x.text === choice.content)
        if (c) expect(FURTHER[c.id], `${calc.form}: ${c.text}`).toBe(choice.correct)
      }
    }
  })
})

// ---------------------------------------------------------------- Lunker aus dem Bild nachgerechnet

// Bleibt beim Festwerden ein flüssiger Rest in Abschnitt i zurück, der keinen Weg zum (oben offenen) Speiser hat?
function cutOff(s: FeedingScene, f: SolidField): number[] {
  const rects = blockRects(s.casting)
  const found = new Set<number>()
  for (let shell = 1; shell < f.max; shell += 0.5) {
    const seen = new Uint8Array(f.width * f.height)
    for (let k = 0; k < f.depth.length; k++) {
      if (seen[k] || f.depth[k] <= shell) continue
      const stack = [k]
      seen[k] = 1
      let open = false
      let deepest = k
      while (stack.length > 0) {
        const at = stack.pop()!
        const [x, y] = [at % f.width, Math.floor(at / f.width)]
        if (y <= FEED_VIEW.top) open = true
        if (f.depth[at] > f.depth[deepest]) deepest = at
        for (const [a, b] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
          const n = b * f.width + a
          if (a < 0 || a >= f.width || b < 0 || b >= f.height || seen[n] || f.depth[n] <= shell) continue
          seen[n] = 1
          stack.push(n)
        }
      }
      // nur nennenswerte Reste: kleine Zipfel in Ecken zählen nicht
      if (open || f.depth[deepest] - shell < 1.5) continue
      const [x, y] = [deepest % f.width, Math.floor(deepest / f.width)]
      const i = rects.findIndex((r) => x >= r.x && x <= r.x + r.w && y >= r.y - 2)
      if (i >= 0) found.add(i)
    }
  }
  return [...found].sort((a, b) => a - b)
}

describe('Gusswerkstoffe: Erstarren und Speisen', () => {
  const scenes = [...new Map(LEVELS.flatMap((level) => feedingScenes(level)).map((s) => [sceneCode(s), s])).values()]

  it.each(CASTINGS.map((c) => [c.id, c] as const))('%s: deutlich verschiedene Nachbarn, dickste Stelle eindeutig, passt ins Bild', (_, c) => {
    const h = c.blocks.map((x) => x.height)
    for (let i = 1; i < h.length; i++) expect(Math.abs(h[i] - h[i - 1])).toBeGreaterThanOrEqual(16)
    expect(h.filter((x) => x === Math.max(...h)).length).toBe(1)
    const rects = blockRects(c)
    expect(rects[0].x).toBeGreaterThan(4)
    expect(rects.at(-1)!.x + rects.at(-1)!.w).toBeLessThan(FEED_VIEW.width - 4)
  })

  it.each(scenes.map((s) => [sceneCode(s), s] as const))('%s: Lunker dort, wo im Bild ein flüssiger Rest abgeschnitten wird', (_, s) => {
    const field = solidField(s)
    expect(cutOff(s, field)).toEqual(cavities(s.casting, s.risers))
    // Speiser liegen im Bild, zwei berühren sich nicht
    const risers = s.risers.map((r) => riserRect(s.casting, r))
    for (const r of risers) {
      expect(r.x).toBeGreaterThan(2)
      expect(r.x + r.w).toBeLessThan(FEED_VIEW.width - 2)
    }
    if (risers.length === 2) expect(risers[1].x - (risers[0].x + risers[0].w)).toBeGreaterThan(10)
    expect(decodeScene(sceneCode(s).split(','))).toEqual(s)
  })

  it('Film: am Anfang alles flüssig, am Ende alles fest, dünne Abschnitte vor dicken', () => {
    for (const s of scenes.slice(0, 12)) {
      const f = solidField(s)
      expect(liquidPath(f, 0).length).toBeGreaterThan(1000)
      expect(liquidPath(f, 1)).toBe('')
      const times = s.casting.blocks.map((_, i) => solidTime(f, depthOfBlock(s, f, i)))
      // ohne Einfluss des Speisers: Vergleich mit dem Teil allein
      const alone = solidField({ casting: s.casting, risers: [] })
      const depth = s.casting.blocks.map((_, i) => depthOfBlock({ casting: s.casting, risers: [] }, alone, i))
      for (const i of hotSpots(s.casting)) for (const j of [i - 1, i + 1]) if (depth[j] !== undefined) expect(depth[j], `${sceneCode(s)} ${j} ${i}`).toBeLessThan(depth[i])
      for (const t of times) expect(t).toBeLessThanOrEqual(1)
    }
  })

  it('Aufgaben „lunker“: genau die Stelle mit Lunker ist richtig, bei dichtem Teil der einzige Speiser', () => {
    const all = byKind(COURSE, 'lunker', LEVELS)
    expect(all.length).toBeGreaterThan(200)
    for (const { calc, level } of all) {
      const step = calc.task.steps[0]
      const figure = konFigure(step.figure!)
      if (figure?.kind !== 'casting') throw new Error(step.figure)
      const { scene } = figure
      expect(step.figure).toBe(castingNumbersId(scene))
      const holes = cavities(scene.casting, scene.risers)
      expect(holes.length).toBeLessThanOrEqual(1)
      const right = correctOf(step).spot
      if (holes.length === 1) expect(right).toBe(spotOfBlock(holes[0]))
      else {
        expect(scene.risers.length).toBe(1)
        expect(scene.casting.blocks.every((_, i) => isFed(scene.casting, i, scene.risers))).toBe(true)
        expect(right).toBe(spotOfRiser(scene, 0))
      }
      expect(step.choices.length).toBe(scene.casting.blocks.length + scene.risers.length)
      expect(calc.task.steps.length).toBe(level)
      // die vorgeschlagene Abhilfe wirkt, die beiden anderen Speiser nicht
      const fix = calc.task.steps.find((s) => s.id === 'speiser-versetzen')
      for (const choice of fix?.choices ?? []) {
        const m = /(großen|dünnen) Speiser auf Stelle (\d)/.exec(choice.content)
        if (!m) continue
        const added: Riser = { at: Number(m[2]) - 1, ...(m[1] === 'dünnen' ? { thin: true } : {}) }
        const next = { casting: scene.casting, risers: [...scene.risers.filter((r) => r.at !== added.at), added] }
        expect(cavities(next.casting, next.risers).includes(holes[0]), `${calc.form}: ${choice.content}`).toBe(!choice.correct)
      }
    }
  })

  it('Aufgaben „zuletzt“: dickste bzw. dünnste Stelle', () => {
    for (const { calc } of byKind(COURSE, 'zuletzt', [1])) {
      const step = calc.task.steps[0]
      const figure = konFigure(step.figure!)
      if (figure?.kind !== 'casting') throw new Error(step.figure)
      const h = figure.scene.casting.blocks.map((b) => b.height)
      const want = step.question.includes('zuletzt') ? Math.max(...h) : Math.min(...h)
      expect(h.indexOf(want)).toBe(Number(correctOf(step).spot) - 1)
      expect(h.filter((x) => x === want).length).toBe(1)
    }
  })

  it('Schwindung: Nummern im Bild gehören zur richtigen Phase', () => {
    for (const { calc } of byKind(COURSE, 'phasen', [1, 2])) {
      const step = calc.task.steps[0]
      if (step.id !== 'phasen-bild') continue
      const figure = konFigure(step.figure!)
      if (figure?.kind !== 'shrink') throw new Error(step.figure)
      expect(step.match!.rows.map((r) => r.answer)).toEqual(figure.order)
      expect(step.match!.rows.map((r) => r.spot)).toEqual(['1', '2', '3'])
      for (const p of SHRINK_PHASES) expect(konFigureText(figure)).not.toContain(p.name)
    }
  })
})

describe('Gusswerkstoffe: Gussfehler', () => {
  it('Ursachen, Merkmale und Maßnahmen sind je Fehler verschieden, die Beschreibung nennt den Fehler nicht', () => {
    for (const key of ['name', 'seen', 'sign', 'cause', 'make', 'design'] as const) expect(new Set(DEFECTS.map((d) => d[key])).size, key).toBe(DEFECTS.length)
    for (const d of DEFECTS) {
      for (const other of DEFECTS) expect(d.seen.toLowerCase(), d.id).not.toContain(other.name.toLowerCase())
      for (const s of d.stories) expect(s.toLowerCase(), d.id).not.toContain(d.name.toLowerCase())
      for (const other of DEFECTS) if (other !== d) expect(defectMixup(d, other).why.detailed).not.toContain(d.name)
    }
  })

  it('Aufgaben: Name, Ursache und Maßnahmen gehören zum selben Fehler', () => {
    for (const kind of ['fehlerbild', 'fehlerfall']) {
      const all = byKind(COURSE, kind, LEVELS)
      expect(all.length).toBeGreaterThan(60)
      for (const { calc } of all) {
        const d = DEFECTS.find((x) => calc.substance === `fehler-${x.id}`)!
        const want: Readonly<Record<string, string>> = { 'fehler-name': d.name, 'fehler-bild': d.seen, ursache: d.cause, fertigung: d.make, gestalt: d.design }
        for (const s of calc.task.steps) expect(correctOf(s).content, `${calc.form} ${s.id}`).toBe(want[s.id])
        if (calc.task.situation) expect(d.stories.some((s) => calc.task.situation === `${s}.`)).toBe(true)
      }
    }
    for (const { calc, level } of byKind(COURSE, 'massnahmen', [2, 3])) {
      for (const r of calc.task.steps[0].match!.rows) {
        const [id, where] = r.id.split('-')
        const d = DEFECTS.find((x) => x.id === id)!
        expect(r.content).toBe(where === 'make' ? d.make : d.design)
        expect(r.answer).toBe(level === 3 ? id : where)
      }
    }
  })
})

describe('Gusswerkstoffe: Maßnahmen ohne strittige Paare', () => {
  it('eine Änderung der Gestalt, die auch gegen den zweiten Fehler hilft, steht nie neben ihm zur Wahl', () => {
    const helps = (text: string) => DEFECTS.find((d) => d.design === text)?.also ?? []
    let checked = 0
    for (const { calc } of byKind(COURSE, 'massnahmen', [3])) {
      const targets = calc.task.steps[0].match!.targets.map((t) => t.id)
      for (const r of calc.task.steps[0].match!.rows) {
        checked++
        for (const other of helps(r.content)) expect(targets, `${calc.form}: ${r.content}`).not.toContain(other)
      }
    }
    for (const kind of ['fehlerbild', 'fehlerfall']) {
      for (const { calc } of byKind(COURSE, kind, LEVELS)) {
        const step = calc.task.steps.find((s) => s.id === 'gestalt')
        for (const c of step?.choices ?? []) if (!c.correct) expect(helps(c.content).map((id) => `fehler-${id}`), `${calc.form}: ${c.content}`).not.toContain(calc.substance)
        if (step) checked++
      }
    }
    expect(checked).toBeGreaterThan(200)
  })
})
