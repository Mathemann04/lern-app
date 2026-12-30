import { describe, expect, it } from 'vitest'
import { COHESION_SHAPES, cohesionScene, largestBody, sceneAt } from './cohesion.ts'
import { COHESION, COHESIONS, DIN_PROCESSES, type Cohesion, MAIN_GROUPS, SUB_GROUPS, TRICKY, cohesionMixup, mainGroup, mainMixup, process8580, subGroup, subGroupsOf, subMixup, trickyOf } from './din8580.ts'
import { KON_CALCS } from './engine.ts'
import { DIN_WHY } from './misconceptions/din8580Why.ts'
import { CHAINS_8580, TWO_WAYS } from './prozessketten.ts'

// Rechnet die Daten zu DIN 8580 nach (M15 Schritt 7): Teilchenbild gegen Zusammenhalt, Verfahren gegen Gruppen, Prozessketten

describe('Teilchenbild und Zusammenhalt', () => {
  const cells = MAIN_GROUPS.flatMap((g) => COHESION_SHAPES.map((_, shape) => [g.id, shape] as const))
  it.each(cells)('%s, Fassung %i: Der größte zusammenhängende Körper wächst oder schrumpft wie der Zusammenhalt', (id, shape) => {
    const { before, after } = cohesionScene(id, shape)
    // kein Teilchen kommt dazu oder verschwindet
    expect(after.length).toBe(before.length)
    const [vorher, nachher] = [largestBody(before), largestBody(after)]
    const seen: Cohesion | 'gleich' = vorher <= 1 && nachher > 1 ? 'schaffen' : nachher > vorher ? 'vermehren' : nachher < vorher ? 'vermindern' : 'gleich'
    expect(seen).toBe(mainGroup(id).cohesion === 'beibehalten' || mainGroup(id).cohesion === null ? 'gleich' : mainGroup(id).cohesion)
    // beim Umformen ändert sich die Gestalt, beim Ändern der Eigenschaften nur das Aussehen der Teilchen
    const places = (grains: readonly { x: number; y: number }[]) => grains.map((g) => `${g.x}|${g.y}`).sort().join()
    if (id === 'umformen') expect(places(after)).not.toBe(places(before))
    if (id === 'stoff') {
      expect(places(after)).toBe(places(before))
      expect(after.map((g) => g.look)).not.toEqual(before.map((g) => g.look))
    }
  })

  it('der Ablauf beginnt mit dem Bild vorher und endet mit dem Bild nachher', () => {
    for (const g of MAIN_GROUPS) {
      const scene = cohesionScene(g.id)
      expect(sceneAt(scene, 0).map((x) => [x.x, x.y])).toEqual(scene.before.map((x) => [x.x, x.y]))
      expect(sceneAt(scene, 1).map((x) => [x.x, x.y])).toEqual(scene.after.map((x) => [x.x, x.y]))
    }
  })
})

describe('Verfahren und Gruppen', () => {
  it('sechs Hauptgruppen mit ihren Merkmalen', () => {
    expect(MAIN_GROUPS.map((g) => [g.no, g.cohesion])).toEqual([
      [1, 'schaffen'],
      [2, 'beibehalten'],
      [3, 'vermindern'],
      [4, 'vermehren'],
      [5, 'vermehren'],
      [6, null],
    ])
    for (const c of COHESIONS) expect(COHESION[c].name).toBeTruthy()
  })

  it('jedes Verfahren steht in einer Gruppe seiner Hauptgruppe, jede Hauptgruppe hat leichte Beispiele', () => {
    expect(new Set(DIN_PROCESSES.map((p) => p.id)).size).toBe(DIN_PROCESSES.length)
    expect(new Set(DIN_PROCESSES.map((p) => p.name)).size).toBe(DIN_PROCESSES.length)
    for (const p of DIN_PROCESSES) if (p.sub) expect(subGroup(p.sub)?.main, p.id).toBe(p.main)
    for (const g of MAIN_GROUPS) {
      expect(DIN_PROCESSES.filter((p) => p.main === g.id && !p.hard).length, g.name).toBeGreaterThanOrEqual(3)
      for (const s of subGroupsOf(g.id)) expect(s.no.startsWith(`${g.no}.`), s.no).toBe(true)
    }
    // Umformen, Trennen und Fügen: zu jeder gezeigten Gruppe mindestens ein Verfahren
    for (const s of SUB_GROUPS) if (['umformen', 'trennen', 'fuegen'].includes(s.main)) expect(DIN_PROCESSES.some((p) => p.sub === s.no), s.no).toBe(true)
  })

  it('zu jeder Verwechslung gibt es einen Denkfehler mit Text', () => {
    const ok = (mis: string, label: string) => expect(DIN_WHY[mis], label).toBeDefined()
    for (const p of DIN_PROCESSES) {
      for (const g of MAIN_GROUPS) if (g.id !== p.main) ok(mainMixup(p, g.id).mis, `${p.id} als ${g.id}`)
      for (const c of COHESIONS) if (mainGroup(p.main).cohesion && c !== mainGroup(p.main).cohesion) ok(cohesionMixup(p, c).mis, `${p.id} ${c}`)
      if (p.sub) for (const s of subGroupsOf(p.main)) if (s.no !== p.sub) ok(subMixup(p.sub, s.no).mis, `${p.id} ${s.no}`)
    }
  })

  it('knifflige Verfahren haben eine Begründung und drei falsche Gründe', () => {
    for (const t of TRICKY) {
      expect(process8580(t.process), t.process).toBeDefined()
      expect(trickyOf(t.process)).toBe(t)
      expect(new Set([t.reason, ...t.wrong.map((w) => w[0])]).size, t.process).toBe(4)
    }
  })
})

describe('Prozessketten', () => {
  it('beschichtet wird nach allem, was Hitze, Späne oder eine neue Form bringt; geschliffen erst nach dem Härten', () => {
    for (const c of CHAINS_8580) {
      const at = (test: (s: (typeof c.steps)[number]) => boolean) => c.steps.map((s, i) => (test(s) ? i : -1)).filter((i) => i >= 0)
      const coat = at((s) => s.main === 'beschichten')
      // Schweißen, Umformen und Härten verderben eine Schicht (Ausnahme: das Falzen des Deckels, die Schicht der Dose hält das aus)
      for (const i of at((s) => s.sub === '4.6' || s.main === 'umformen' || s.main === 'stoff')) for (const k of coat) expect(k, `${c.id}: ${c.steps[i].text}`).toBeGreaterThan(i)
      const hard = at((s) => /^Härten|härten/i.test(s.text))
      for (const g of at((s) => /schleif/i.test(s.text))) for (const h of hard) expect(g, c.id).toBeGreaterThan(h)
      expect(c.steps.length, c.id).toBeGreaterThanOrEqual(5)
      expect(new Set(c.steps.map((s) => s.text)).size, c.id).toBe(c.steps.length)
    }
  })

  it('erzeugte Ketten: Die Lösung steht in der Reihenfolge der Kette, der Anfang ist nie schon richtig, jedes vertauschte Paar hat eine Rückfrage', () => {
    let seen = 0
    for (const level of [1, 2, 3] as const) {
      for (let seed = 0; seed < 400; seed++) {
        const calc = KON_CALCS.generatedCalc('kon-din8580', { level, seed: 900_000 + seed * 31 })
        const order = calc?.task.steps.find((s) => s.order)?.order
        if (!order) continue
        seen++
        const ids = order.items.map((i) => i.id)
        const chain = CHAINS_8580.find((c) => ids.every((id) => c.steps.some((s) => s.id === id)) && order.items.every((i) => c.steps.some((s) => s.text === i.content)))!
        expect(chain.steps.filter((s) => ids.includes(s.id)).map((s) => s.id)).toEqual(ids)
        expect(order.start).not.toEqual(ids)
        for (let i = 0; i < ids.length; i++) for (let k = i + 1; k < ids.length; k++) expect(order.traps.some((t) => t.kind === 'swap' && t.before === ids[k] && t.after === ids[i]), `${chain.id} ${ids[k]} vor ${ids[i]}`).toBe(true)
      }
    }
    expect(seen).toBeGreaterThan(50)
  })

  it('zwei Wege: weit auseinander liegende Mengen, richtige Hauptgruppen, bei vielen Stück kein reines Spanen', () => {
    for (const w of TWO_WAYS) {
      expect(w.many / w.few, w.id).toBeGreaterThanOrEqual(1000)
      for (const way of [w.small, w.large]) expect(process8580(way.process)?.main, `${w.id} ${way.text}`).toBe(way.main)
      expect(process8580(w.large.process)?.sub, w.id).not.toBe('3.2')
    }
  })
})
