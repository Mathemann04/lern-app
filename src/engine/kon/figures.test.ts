import { describe, expect, it } from 'vitest'
import { cardsInTopic } from '../explain/cards.ts'
import { GENERATED_MIN } from '../quiz/numbers.ts'
import { correctOptionsOf } from '../quiz/types.ts'
import { KON_CALCS, KON_TOPICS } from './engine.ts'
import { AXIS_TEXT_END, MACHINE_NAMES, countLabels, ASSET_SKETCHES, ASSET_SKETCH_TEXT, COST_PARTS, COST_SKETCHES, COST_SKETCH_TEXT, COST_VIEW, type CostSketch, assetEnds, costScale, lineXY, marksClear, sketchLines, tableCell } from './costFigures.ts'
import { crossoverNumber, randomLines } from './costs.ts'
import { createRng } from '../random/rng.ts'
import { JOINTS, jointId } from './joints.ts'
import { coresId, isKonFigureId, konFigure, konFigureText, moldFocusId, moldNamesId, moldNumbersId } from './figures.ts'
import { PICTURED, PROCESSES, processFigureId, treeFigureId } from './processes.ts'
import { CORE_METHODS, GATING, MOLD, MOLD_PARTS, MOLD_VIEW, type MoldPartId, type Pt, SAND_STEPS, TAPER, WORKPIECES, type Workpiece, coreOutline, halfOutline, heightOf, moldMarks, moldPoint, riserFoot, riserX, runnerEnd, sandFigureId, sandFlowId } from './sandCasting.ts'

// Bilder der Gießverfahren (M15 Schritt 1a): Jede Id in Fragen, Aufgaben und Karten ergibt ein Bild, die Beschreibung für
// Vorlesehilfen verrät keine Antwort, und die Form ist gießbar: Das Modell lässt sich ziehen, der Kern steckt in seinen Marken,
// Einguss, Lauf und Speiser hängen am Gussteil, jede Nummer zeigt auf ihr Teil.

const COURSE = 'kon-giessverfahren'
const bankOf = (course: string) => KON_TOPICS.find((t) => t.bank.course === course)!.bank.questions
const questions = bankOf(COURSE)

function usedIds(course: string): Set<string> {
  const ids = new Set<string>()
  const add = (id?: string) => id !== undefined && ids.add(id)
  for (const q of bankOf(course)) {
    add(q.figure)
    add(q.resultFigure)
  }
  for (const card of cardsInTopic(course)) for (const id of card.figures ?? []) add(id)
  for (const level of [1, 2, 3] as const) {
    for (let i = 0; i < 400; i++) {
      const { task } = KON_CALCS.generatedCalc(course, { level, seed: GENERATED_MIN + i * 7919 })!
      add(task.resultFigure)
      for (const s of task.steps) {
        add(s.figure)
        for (const c of s.choices) add(c.figure)
        for (const item of s.order?.items ?? []) add(item.figure)
      }
    }
  }
  return ids
}

describe('Konstruktion: Ids der Bilder', () => {
  it.each(KON_TOPICS.map((t) => t.bank.course))('%s: jede Id in Fragen, Aufgaben und Karten ergibt ein Bild mit Beschreibung', (course) => {
    const ids = usedIds(course)
    expect(ids.size).toBeGreaterThan(100)
    for (const id of ids) {
      expect(isKonFigureId(id), id).toBe(true)
      const figure = konFigure(id)
      expect(figure, id).not.toBeNull()
      expect(konFigureText(figure!), id).toMatch(/\.$/)
      expect(konFigureText(figure!), id).not.toMatch(/undefined|NaN|\[object/)
    }
  })

  it('unbekannte und widersprüchliche Ids ergeben kein Bild', () => {
    const wrong = [
      'kon-sand:flansch,0', 'kon-sand:flansch,12', 'kon-sand:flansch', 'kon-sand:topf,3', 'kon-sand:flansch,3,4', 'kon-ablauf:topf', 'kon-ablauf',
      'kon-form:topf', 'kon-form:flansch,links', 'kon-form:flansch,z-topf', 'kon-form:flansch,n-kern-topf', 'kon-form:flansch,n-kern-kern', 'kon-form:flansch,z-kern,n-kern',
      'kon-kerne:hot,cold', 'kon-kerne:hot,cold,cold', 'kon-kerne:hot,cold,warm', 'kon-kerne:hot,cold,kalt,namen', 'kon-prinzip:hand', 'kon-prinzip:topf', 'kon-baum:strang', 'kon-baum:topf', 'kon-topf:flansch', 'kon-topf',
      'kon-wert:20', 'kon-wert:20,a3-15,l8', 'kon-wert:20,x3,l8,a2-5', 'kon-treppe:20,l8', 'kon-treppe', 'kon-auswahl:topf,0,0-1', 'kon-auswahl:halter,9,0-1', 'kon-dreieck:bb', 'kon-dreieck:xyz',
      'kon-gefuege:topf', 'kon-spirale:abc', 'kon-spirale', 'kon-guss:topf,0', 'kon-guss:platte,9', 'kon-erstarren:topf,0', 'kon-gussfehler:topf', 'kon-gussfehler', 'kon-schwinden:fluessig-fluessig-fest', 'kon-schwinden:topf',
      // Kosten (Schritt 2): fehlende oder doppelte Zeilen, zu viele Maschinen, Geraden ohne Schnittpunkt, Nummern mit Menge oder Skizze
      'kon-maschinen:fv,0', 'kon-maschinen:xx,0,3000-130-0', 'kon-maschinen:ff,0,3000-130-0', 'kon-maschinen:p,8,3000-130-0', 'kon-maschinen:fvc,0,3000-130-0', 'kon-maschinen:fv,0,1-1-0,2-2-0,3-3-0,4-4-0',
      'kon-geraden:3000-130-0', 'kon-geraden:3000-130-0,9000-130-0', 'kon-geraden:3000-130-0,9000-150-0', 'kon-geraden:9000-60-0,3000-130-0', 'kon-geraden:3000-130-0,9000-60-0,n-topf',
      'kon-geraden:3000-130-0,9000-60-0,n-grenze,q500', 'kon-geraden:3000-130-0,9000-60-0,n-grenze-grenze', 'kon-geraden:3000-130-0,9000-60-0,n-grenze,s', 'kon-geraden:3000-130-0,9000-60-0,s-topf',
      'kon-regler:3000-130-0,9000-60-0,s', 'kon-regler:3000-130-0,9000-60-0,12000-20-0', 'kon-wertverlust:60000-1', 'kon-wertverlust:60000-8,s-topf', 'kon-wertverlust:60000', 'kon-stueck:3000-130-0,500', 'kon-stueck:3000-130-0,900-500',
      // Montage (Schritt 3a): unbekannte Platte oder Lage, doppelte Lagen, runde Platte versetzt, zu wenige Teile, doppelte Zeilen
      'kon-platte', 'kon-platte:topf-0-pfeil', 'kon-platte:quadrat-8-pfeil', 'kon-platte:quadrat-0-topf', 'kon-platte:quadrat-0-pfeil,8', 'kon-platte:quadrat-0-pfeil,1,2', 'kon-lagen:quadrat-0-pfeil,0-1', 'kon-lagen:quadrat-0-pfeil,0-1-1',
      'kon-lagen:quadrat-0-pfeil,0-1-2,x', 'kon-versatz:kreis4,12-0', 'kon-versatz:quadrat,12', 'kon-versatz:quadrat,12-0,topf', 'kon-platte-spiel:trapez', 'kon-platte-spiel:quadrat,3-0', 'kon-platte-spiel:quadrat,28-0', 'kon-platte-spiel:schraeg,4-0', 'kon-platte-spiel:quadrat,4', 'kon-halter:36-6-50', 'kon-halter:36-6-50,99-6-50',
      'kon-fuegen:fase', 'kon-fuegen:topf-gut', 'kon-fuegen:fase-mittel', 'kon-stellen:fase-gut,absatz-gut,langloch-gut', 'kon-stellen:fase-gut,fase-gut,langloch-gut,absatz-gut', 'kon-fasen:x', 'kon-bauweisen:x', 'kon-kette:x',
      'kon-arbeitsplan:greifen-4-3', 'kon-arbeitsplan:greifen-4-3,greifen-2-3', 'kon-arbeitsplan:topf-4-3,greifen-2-3', 'kon-bauvergleich:280-120-0,200-0-16000', 'kon-bauvergleich:0-120-0,200-0-16000,36',
      'kon-baugruppe:deckel=quadrat-0-pfeil', 'kon-baugruppe:deckel=quadrat-0-pfeil,deckel=quadrat-0-pfeil,blende=quadrat-0-pfeil,schild=quadrat-0-pfeil', 'kon-baugruppe:topf=quadrat-0-pfeil,deckel=quadrat-0-pfeil,blende=quadrat-0-pfeil,schild=quadrat-0-pfeil',
      // Dreh- und Schleifteile (Schritt 3b): zu wenige Abschnitte, beide Seiten im Drehfutter, Bund dünner als die Welle, Ecke ohne Absatz, Loch dicker als die Wand, Fehler mit Nummern
      'kon-welle', 'kon-welle:28x16', 'kon-welle:28x16-52x16,links,rechts', 'kon-welle:28x16-52x16,n,n', 'kon-welle:28x16-52x16,topf', 'kon-welle:5x16-52x16', 'kon-bund:40x20,80x180', 'kon-bund:80x20', 'kon-sitze:26x20g', 'kon-sitze:26x20q-44x20',
      'kon-sitze:26x20-26x20,0i', 'kon-sitze:26x20-44x20,0i,0i', 'kon-sitze:26x20-44x20,1i', 'kon-dreh:fase', 'kon-dreh:topf-gut', 'kon-dreh:fase-mittel', 'kon-dreh-stellen:fase-gut,absatz-gut,konus-gut', 'kon-dreh-stellen:fase-gut,fase-gut,absatz-gut,konus-gut',
      'kon-grundloch', 'kon-grundloch:7-20-36', 'kon-grundloch:10-20-29', 'kon-grundloch:10-20-36,topf', 'kon-grundloch:10-20-36,voll,n', 'kon-grundloch-spiel:19', 'kon-grundloch-spiel:99', 'kon-zentrier:D', 'kon-zentrier', 'kon-zentrier-formen:x', 'kon-spitzen:x',
      'kon-absatz', 'kon-absatz:G', 'kon-absatz:E,topf', 'kon-absatz:E,mantel,beide', 'kon-absatz-formen:x', 'kon-absatz-spiel:E', 'kon-absatz-spiel:E,topf',
      // Biegen und Biegeteile (Schritt 5): Schenkel kürzer als der Bogen, unbekannte Form, Faktor außerhalb, dieselbe Kachel zweimal
      'kon-biegezone:x', 'kon-walzen', 'kon-walzen:schraeg', 'kon-walzen:quer,topf', 'kon-walzen:ab,riss', 'kon-biegefehler', 'kon-biegefehler:topf', 'kon-federn:80-2x4', 'kon-federn:95-2', 'kon-federn:95-2x4,x', 'kon-federn-spiel:87', 'kon-federn-spiel:abc',
      'kon-profil:2x4,5l60l40', 'kon-profil:2x4,40', 'kon-profil:2x4,40l40,x', 'kon-profil:0x4,40l40', 'kon-abwicklung:2x4,40l40,a', 'kon-abwickeln:2x4', 'kon-biegeloch:2x4,8', 'kon-biegeloch:2x4,1-10', 'kon-biegeloch:2x4,8-10,x', 'kon-biegeloch-spiel:19', 'kon-biegeloch-spiel:x',
      'kon-biegeteil:2x4,3-10', 'kon-biegeteil:2x4,3-10-6', 'kon-blech:loch', 'kon-blech:topf-gut', 'kon-blech:loch-mittel', 'kon-blech-stellen:loch-gut,ecke-gut,stufe-gut', 'kon-blech-stellen:loch-gut,loch-gut,stufe-gut,ecke-gut',
      // Schweißen und Löten (Schritt 6): unbekannter Träger, Naht oder Form, eine einzelne Naht zum Vergleichen, dieselbe Kachel zweimal, Kräfte, die nicht wachsen
      'kon-verzug', 'kon-verzug:topf-oben-auf', 'kon-verzug:flach-links-auf', 'kon-verzug:flach-oben-krumm', 'kon-verzug:flach-oben-auf,x', 'kon-verzug-spiel:flach-beide', 'kon-verzug-spiel:topf-oben', 'kon-kehlnaht:4', 'kon-kehlnaht:0x100', 'kon-kehlnaht:4x100,x',
      'kon-naehte:4x100', 'kon-naehte:4x100,x', 'kon-naht-spiel:4', 'kon-schweiss:rippe', 'kon-schweiss:topf-gut', 'kon-schweiss-stellen:rippe-gut,kante-gut,naht-gut', 'kon-schweiss-stellen:rippe-gut,rippe-gut,kante-gut,naht-gut', 'kon-ausfuehrungen', 'kon-ausfuehrungen:topf', 'kon-ausfuehrungen:kasten,x',
      'kon-loet:luft', 'kon-loet:luft-mittel', 'kon-loet-stellen:luft-gut,luft-gut,weit-gut,nut-gut', 'kon-spalt:bolzen', 'kon-spalt:topf-eng', 'kon-spalt:bolzen-eng,topf', 'kon-spalt-spiel:3', 'kon-lote:topf', 'kon-ueberlappung:9-8-7-6', 'kon-ueberlappung:9-12-15',
      // Umformtechnik (Schritt 8): Zylinder, der höher wird oder knicken könnte, unbekannte Walzart, Umformgrad außerhalb der Kurve, fehlende Angaben
      'kon-stauchen', 'kon-stauchen:30-25-40', 'kon-stauchen:20-50-30', 'kon-stauchen:30-40', 'kon-stauchen:30-40-25,x', 'kon-stauchen-spiel:30', 'kon-quader:40-60-100', 'kon-quader:40-60-100,30-66', 'kon-walzart', 'kon-walzart:krumm', 'kon-walzart-lauf:krumm',
      'kon-walzenform:topf', 'kon-fasern', 'kon-fasern:gegossen', 'kon-fliesskurve:stahl', 'kon-fliesskurve:topf-0.5', 'kon-fliesskurve:stahl-0', 'kon-fliesskurve:stahl-1.5', 'kon-fliesskurve:stahl-0.5,x', 'kon-kornbild:topf', 'kon-kornbild:gitter,99', 'kon-textur-spiel:x',
      'kon-proben:400-420', 'kon-napf', 'kon-napf:eckig', 'kon-versetzungen:halb',
      // Additive Fertigung (Schritt 9): unbekannte Kategorie, Schicht dicker als erlaubt oder höher als das Teil, doppelte Nummern, Druck je Stück billiger als Spritzguss
      'kon-druckprinzip', 'kon-druckprinzip:topf', 'kon-druckprinzip:mex,vpp', 'kon-druckprinzip-lauf', 'kon-druckprinzip-lauf:topf', 'kon-druckweg:x', 'kon-pyramide:topf', 'kon-pyramide:felder,achsen', 'kon-schichtstapel', 'kon-schichtstapel:40',
      'kon-schichtstapel:40-2', 'kon-schichtstapel:0-0.2', 'kon-schichtstapel:40-0.2,x', 'kon-stufen', 'kon-stufen:0.1-0.2-0.3', 'kon-stufen:3', 'kon-stufen-spiel:x', 'kon-stueckkosten:dz', 'kon-stueckkosten:ddz', 'kon-stueckkosten:dzx',
      'kon-werkzeugkosten', 'kon-werkzeugkosten:12000-1', 'kon-werkzeugkosten:12000-9-1', 'kon-werkzeugkosten:12000-1-9,x',
      // Druckteile (Schritt 9): Winkel außerhalb, unbekanntes Teil, unbekannte oder doppelte Lage, zu wenige Kacheln, dieselbe Kachel zweimal
      'kon-pruefkoerper', 'kon-pruefkoerper:30-20', 'kon-pruefkoerper:0-20-5', 'kon-pruefkoerper:30-20-5,x', 'kon-pruefkoerper:30-20-5,s45-10', 'kon-ueberhang-spiel:x', 'kon-schraege:30', 'kon-schraege:30-20,x', 'kon-schraege-winkel:0', 'kon-schraege-winkel:90',
      'kon-drucklage', 'kon-drucklage:topf-0', 'kon-drucklage:topf', 'kon-drucklagen:topf-0.1.2', 'kon-drucklage-spiel', 'kon-drucklage-spiel:topf', 'kon-druckstelle', 'kon-druckstelle:topf-gut', 'kon-druckstelle:tropfen-mittel', 'kon-druckstelle:tropfen-gut,fase-gut',
      'kon-druckstellen:tropfen-gut,fase-gut,mutter-gut', 'kon-druckstellen:tropfen-gut,tropfen-gut,fase-gut,mutter-gut', 'kon-bahnen', 'kon-bahnen:3', 'kon-bahnen:3-0.4,x', 'kon-zapfen:10', 'kon-zapfen:10-0.2,x', 'kon-fuellung:x',
    ]
    for (const id of wrong) expect(konFigure(id), id).toBeNull()
  })

  it('Bilder zur Montage: Die Beschreibung nummeriert, was im Bild eine Nummer trägt, und wertet nur, wenn das Bild es auch tut', () => {
    const text = (id: string) => konFigureText(konFigure(id)!)
    expect(text('kon-lagen:rechteck-0-pfeil,0-2-1')).not.toMatch(/richtig|falsch|passt/)
    expect(text('kon-lagen:rechteck-0-pfeil,0-2-1,u')).toMatch(/Lage 1: [^.]*richtig\. Lage 2: [^.]*passt falsch\. Lage 3: [^.]*passt nicht\./)
    expect(text('kon-stellen:fase-schlecht,absatz-gut,langloch-gut,einpressen-schlecht')).toMatch(/Stelle 1: .*Stelle 4: /)
    for (const j of JOINTS) for (const side of ['gut', 'schlecht'] as const) expect(text(jointId(j.id, side)), j.id).not.toMatch(/gut|schlecht|falsch|richtig|besser|günstig/i)
  })

  it('Bilder mit Nummern verraten in der Beschreibung keinen Namen, Prinzipbilder nicht ihr Verfahren', () => {
    for (const w of WORKPIECES) {
      const text = konFigureText(konFigure(moldNumbersId(w, false, ['einguss', 'kern', 'speiser']))!)
      for (const p of MOLD_PARTS) expect(text).not.toContain(p.name)
    }
    const cores = konFigureText(konFigure(coresId(['hot', 'kalt', 'cold'], true))!)
    for (const m of CORE_METHODS) expect(cores).not.toContain(m.name)
    for (const p of PICTURED) {
      const text = konFigureText(konFigure(processFigureId(p.id))!)
      for (const other of PROCESSES) expect(text, p.id).not.toContain(other.name)
      expect(text, p.id).not.toMatch(/Kokille|Druckguss|Niederdruck|Schleuder|Stranggu|Warmkammer|Kaltkammer|Maske|Wachs|Schaum/)
    }
    expect(new Set(PICTURED.map((p) => p.seen)).size).toBe(PICTURED.length)
    // was man im Bild sieht, nennt nicht den Schritt (sonst läse eine Vorlesehilfe die Lösung vor)
    for (const s of SAND_STEPS) expect(s.seen).not.toBe(s.text)
    expect(new Set(SAND_STEPS.map((s) => s.seen)).size).toBe(SAND_STEPS.length)
  })

  it('kennt elf Schritte in Folge, Ablauf und Baum', () => {
    expect(SAND_STEPS.map((s) => s.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11])
    for (const w of WORKPIECES) {
      expect(konFigure(sandFlowId(w))).toMatchObject({ kind: 'flow' })
      for (const s of SAND_STEPS) expect(konFigure(sandFigureId(w, s.n))).toMatchObject({ kind: 'sand', step: s })
    }
    expect(konFigure(treeFigureId())).toEqual({ kind: 'tree', marked: [] })
    expect(konFigure(treeFigureId('hand', 'kokille'))).toEqual({ kind: 'tree', marked: ['hand', 'kokille'] })
  })

  it('das Bild zu einer Antwort zeigt die Antwort: Fragen mit Prinzipbild nennen es nicht schon in der Frage', () => {
    for (const q of questions) {
      if (q.kind !== 'single' || !q.figure?.startsWith('kon-prinzip:')) continue
      const p = PROCESSES.find((x) => q.figure === processFigureId(x.id))!
      if (correctOptionsOf(q).some((c) => c.text.includes(p.name))) expect(q.prompt, q.id).not.toContain(p.name)
    }
  })
})

// ---------------------------------------------------------------- Geometrie der Sandform

const inside = (p: Pt, polygon: readonly Pt[]) => {
  let odd = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [a, b] = [polygon[i], polygon[j]]
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) odd = !odd
  }
  return odd
}

describe('Konstruktion: Sandform', () => {
  it.each(WORKPIECES.map((w) => [w.name, w] as const))('%s: Modell lässt sich ziehen, Kern steckt in den Marken, alles passt in die Kästen', (_, w) => {
    for (const steps of [w.lower, w.upper]) {
      // jede Stufe ist höchstens so breit wie die davor am Ende (mit Schräge): keine Hinterschneidung
      for (let i = 1; i < steps.length; i++) expect(steps[i].r).toBeLessThanOrEqual(steps[i - 1].r - TAPER)
      expect(steps.at(-1)!.r - TAPER).toBeGreaterThan(w.core + 2)
    }
    // über den Kernmarken bleibt Sand
    expect(heightOf(w.lower) + w.mark).toBeLessThanOrEqual(MOLD.drag - 5)
    expect(heightOf(w.upper) + w.mark).toBeLessThanOrEqual(MOLD.cope - 5)
    // beide Hälften liegen in der Teilungsebene aufeinander
    expect(w.lower[0].r).toBe(w.upper[0].r)
    // Umriss von links nach rechts, symmetrisch zur Achse
    for (const side of [1, -1] as const) {
      const points = halfOutline(w, side)
      const mirrored = [...points].reverse().map((p) => ({ x: 2 * MOLD.axis - p.x, y: p.y }))
      points.forEach((p, i) => {
        expect(p.x).toBeCloseTo(mirrored[i].x)
        expect(p.y).toBeCloseTo(mirrored[i].y)
        expect(p.y * side).toBeGreaterThanOrEqual(0)
      })
    }
    // Der Kern füllt Bohrung und Kernmarken genau aus
    const core = coreOutline(w)
    for (const p of halfOutline(w, 1).filter((q) => q.y > heightOf(w.lower))) expect(core.some((c) => Math.abs(c.x - p.x) < 1e-9 && Math.abs(c.y - p.y) < 1e-9)).toBe(true)
  })

  it.each(WORKPIECES.map((w) => [w.name, w] as const))('%s: Einguss, Lauf und Speiser hängen am Gussteil und berühren den Kern nicht', (_, w) => {
    const cast = halfOutline(w, -1, false)
    expect(runnerEnd(w)).toBeGreaterThan(GATING.sprueX + GATING.sprueTop)
    expect(inside({ x: runnerEnd(w), y: -1 }, cast)).toBe(true)
    expect(GATING.runner).toBeLessThanOrEqual(w.upper[0].h)
    // Speiser: Fuß auf der Oberseite der obersten Stufe an der Teilung, seitlich neben der nächsten Stufe
    expect(riserFoot(w)).toBe(-w.upper[0].h)
    const [left, right] = [riserX(w) - GATING.riserHalf, riserX(w) + GATING.riserHalf]
    expect(right).toBeLessThanOrEqual(MOLD.axis + w.upper[0].r - TAPER)
    expect(left).toBeGreaterThan(MOLD.axis + w.core)
    expect(right).toBeLessThan(MOLD.width - 4)
  })

  // Teil der Form an einer Stelle: Sand, wenn sonst nichts da ist
  function partAt(w: Workpiece, p: Pt): MoldPartId | 'lager' {
    if (p.x >= MOLD.width && p.x <= MOLD.width + MOLD.wall && p.y !== 0) return p.y < 0 ? 'oberkasten' : 'unterkasten'
    if (p.y === 0 && (p.x >= MOLD.width || p.x <= 0)) return 'teilung'
    const core = inside(p, coreOutline(w))
    if (core) return 'kern'
    if (inside(p, halfOutline(w, p.y >= 0 ? 1 : -1, false))) return 'hohlraum'
    if (p.y < 0 && Math.abs(p.x - GATING.sprueX) <= GATING.sprueBottom) return 'einguss'
    if (p.y < 0 && p.y > -GATING.runner && p.x > GATING.sprueX && p.x < runnerEnd(w)) return 'lauf'
    if (p.y < riserFoot(w) && Math.abs(p.x - riserX(w)) <= GATING.riserHalf) return 'speiser'
    return 'formsand'
  }

  it.each(WORKPIECES.map((w) => [w.name, w] as const))('%s: jede Nummer bzw. ihre Linie endet im richtigen Teil', (_, w) => {
    const back = (p: Pt): Pt => ({ x: (p.x - MOLD_VIEW.left) / MOLD_VIEW.scale, y: (p.y - MOLD_VIEW.parting) / MOLD_VIEW.scale })
    for (const mark of moldMarks(w, false)) {
      const at = back(mark.to ?? mark)
      if (mark.part === 'kernmarke') {
        // Ende des Kerns: Grenze zwischen Kern und Sand
        expect(at.y).toBeCloseTo(heightOf(w.lower) + w.mark)
        expect(Math.abs(at.x - MOLD.axis)).toBeLessThan(w.core)
      } else expect(partAt(w, at), mark.part).toBe(mark.part)
      // Eine Nummer ohne Linie steht mitten in ihrem Teil, der ganze Kreis (Radius 6 Einheiten) liegt darin
      if (!mark.to && mark.part === 'formsand') for (const [dx, dy] of [[6, 0], [-6, 0], [0, 6], [0, -6]]) expect(partAt(w, { x: at.x + dx, y: at.y + dy })).toBe('formsand')
    }
  })

  it('Nummern überdecken einander nicht, liegen im Bild und wandern beim Spiegeln mit', () => {
    for (const w of WORKPIECES) {
      for (const mirrored of [false, true]) {
        const marks = moldMarks(w, mirrored)
        expect(marks.map((m) => m.part).sort()).toEqual(MOLD_PARTS.map((p) => p.id).sort())
        for (const [i, a] of marks.entries()) {
          expect(a.x, a.part).toBeGreaterThan(11)
          expect(a.x, a.part).toBeLessThan(MOLD_VIEW.width - 11)
          expect(a.y, a.part).toBeGreaterThan(11)
          expect(a.y, a.part).toBeLessThan(MOLD_VIEW.height - 11)
          for (const b of marks.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.y - b.y), `${w.id}: ${a.part}, ${b.part}`).toBeGreaterThanOrEqual(26)
        }
      }
      expect(moldPoint({ x: 10, y: 5 }, true).x).toBeCloseTo(MOLD_VIEW.width - moldPoint({ x: 10, y: 5 }, false).x)
    }
  })

  it('Nummern in der verlangten Reihenfolge, Hervorhebung nur mit Namen', () => {
    const w = WORKPIECES[0]
    const numbered = konFigure(moldNumbersId(w, true, ['kern', 'einguss']))
    expect(numbered).toMatchObject({ kind: 'mold', mirrored: true, named: false, focus: null })
    if (numbered?.kind === 'mold') expect(numbered.marks.map((m) => m.part)).toEqual(['kern', 'einguss'])
    expect(konFigure(moldFocusId(w, false, 'speiser'))).toMatchObject({ focus: 'speiser', named: true })
    const all = konFigure(moldNamesId(w, false))
    if (all?.kind === 'mold') expect(all.marks.length).toBe(MOLD_PARTS.length)
  })
})

// ---------------------------------------------------------------- Kosten und Wirtschaftlichkeit (Schritt 2)

describe('Konstruktion: Kostengeraden', () => {
  const pairs = Array.from({ length: 400 }, (_, i) => randomLines(createRng(`geraden-${i}`))).filter((p) => p !== null)
  const shown = usedIds('kon-kosten')
  const figures = [...shown].map((id) => ({ id, f: konFigure(id)! }))

  it('die Geraden schneiden sich im Bild an der Grenzstückzahl, der Anfang liegt bei den Fixkosten', () => {
    expect(pairs.length).toBeGreaterThan(50)
    for (const { a, b } of pairs) {
      const s = costScale([a, b], null)
      const limit = crossoverNumber(a, b)
      const [pa, pb] = [lineXY(a, limit, s), lineXY(b, limit, s)]
      expect(Math.hypot(pa.x - pb.x, pa.y - pb.y)).toBeLessThan(1e-6)
      // Mitte des Bildes, damit links und rechts Platz ist
      const share = (pa.x - COST_VIEW.left) / (COST_VIEW.right - COST_VIEW.left)
      expect(share).toBeGreaterThan(0.35)
      expect(share).toBeLessThan(0.65)
      // A beginnt tiefer und endet höher (kleineres y ist weiter oben)
      expect(lineXY(a, 0, s).y).toBeGreaterThan(lineXY(b, 0, s).y)
      expect(lineXY(a, s.count, s).y).toBeLessThan(lineXY(b, s.count, s).y)
      expect(lineXY(a, s.count, s).y).toBeGreaterThanOrEqual(COST_VIEW.top - 1e-6)
    }
  })

  it('Bilder mit Nummern: Nummern liegen frei und zeigen auf ihre Stelle, die Beschreibung verrät keine', () => {
    const own = figures.filter(({ f }) => f.kind === 'costs' && f.marks)
    expect(own.length).toBeGreaterThan(40)
    for (const { id, f } of own) {
      if (f.kind !== 'costs') continue
      const [a, b] = f.lines
      expect(marksClear(a, b), id).toBe(true)
      const s = costScale(f.lines, null)
      const limit = crossoverNumber(a, b)
      const cross = lineXY(a, limit, s)
      for (const m of f.marks!) {
        const to = m.to
        if (m.part === 'grenze') expect(to).toEqual({ x: cross.x, y: COST_VIEW.bottom })
        if (m.part === 'gleich') expect(to).toEqual(cross)
        if (m.part === 'fixA') expect(to).toEqual(lineXY(a, 0, s))
        if (m.part === 'fixB') expect(to).toEqual(lineXY(b, 0, s))
        if (m.part === 'links') expect(m.x).toBeLessThan(cross.x)
        if (m.part === 'rechts') expect(m.x).toBeGreaterThan(cross.x)
      }
      for (const p of COST_PARTS) expect(konFigureText(f), id).not.toContain(p.name)
    }
  })

  it('Skizzen: alle fünf sehen verschieden aus, die falschen widersprechen den Kosten', () => {
    for (const { a, b } of pairs.slice(0, 60)) {
      const s = costScale([a, b], null)
      const seen = (v: CostSketch) => sketchLines(a, b, v).flatMap((l) => [lineXY(l, 0, s).y, lineXY(l, s.count, s).y])
      const all = (['richtig', ...COST_SKETCHES] as const).map(seen)
      for (const [i, p] of all.entries()) for (const q of all.slice(i + 1)) expect(Math.max(...p.map((y, k) => Math.abs(y - q[k])))).toBeGreaterThan(8)
    }
    expect(new Set(Object.values(COST_SKETCH_TEXT)).size).toBe(5)
    expect(new Set(Object.values(ASSET_SKETCH_TEXT)).size).toBe(ASSET_SKETCHES.length + 1)
    // Wertverlust: richtig ist nur von oben auf null, und nur dort ist das Mittel der halbe Kaufpreis
    expect(assetEnds('richtig')).toEqual([1, 0])
    for (const v of ASSET_SKETCHES) expect(assetEnds(v)).not.toEqual([1, 0])
  })

  it('geplante Menge und Kapazitäten: Texte bleiben im Bild und werden von keiner Linie durchgestrichen', () => {
    let checked = 0
    for (const { id, f } of figures) {
      if (f.kind !== 'costs' || f.count === null) continue
      const s = costScale(f.lines, f.count)
      const marks = [{ count: f.count, text: `geplant ${f.count}` }, ...f.lines.flatMap((l, i) => (l.capacity > 0 && l.capacity < s.count ? [{ count: l.capacity, text: `${MACHINE_NAMES[i]} bis ${l.capacity}` }] : []))]
      const labels = countLabels(marks, s)
      for (const [i, l] of labels.entries()) {
        expect(l.from, id).toBeGreaterThanOrEqual(2)
        expect(l.to, id).toBeLessThanOrEqual(COST_VIEW.width - 2)
        if (l.row === 1) expect(l.from, `${id}: liegt auf „€ im Jahr“`).toBeGreaterThanOrEqual(AXIS_TEXT_END)
        // höhere Linien laufen an den Texten darunter vorbei
        for (const upper of labels.slice(0, i)) expect(upper.x > l.from - 2 && upper.x < l.to + 2, `${id}: ${l.text}`).toBe(false)
        checked++
      }
    }
    expect(checked).toBeGreaterThan(200)
  })

  it('die geplante Menge liegt im Bild, jede Tabelle hat für jede Zeile und Maschine einen Wert', () => {
    for (const { id, f } of figures) {
      if (f.kind === 'costs' && f.count !== null) expect(f.count, id).toBeLessThan(costScale(f.lines, f.count).count)
      if (f.kind !== 'machines') continue
      for (const row of f.rows) for (const c of f.columns) expect(tableCell(row, c, f.rate).value, `${id} ${row}`).toBeGreaterThan(0)
    }
  })
})
