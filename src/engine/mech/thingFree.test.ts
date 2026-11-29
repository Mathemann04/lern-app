import { describe, expect, it } from 'vitest'
import type { ArrowGroup, FreeTask, PickChoice } from '../check/freeTask.ts'
import { MECH_CARD_LIST } from '../explain/mechCards.ts'
import { type Level, blockSeed } from '../tasks/taskNumber.ts'
import { mechErrorRule } from './errorRules.ts'
import { type Joint, correctArrows, validModel } from './freeBody.ts'
import type { PairLink } from './freeBodyPair.ts'
import { solveParts } from './freeBodyParts.ts'
import { prepareFreiFree } from './mechEngine.ts'
import { LINK_PICKS, MODELL_FREE_RULES, SUPPORT_PICKS, thingFreeSlots } from './thingFree.ts'
import { type PartsThingTask, buildPartsThingTask } from './thingParts.ts'
import { MODELL_BLOCK, type ThingTask, buildThingTask } from './thingTasks.ts'

// „Vom echten Ding zum Modell“ frei (M11 Schritt 2d-2b): erst Lager wählen, dann Pfeile setzen. Die Tests rechnen unabhängig von
// thingFree.ts nach, was eine Kachel überträgt (Signatur: Zahl der Kräfte, Moment, Art der einen Kraft), und vergleichen damit, was
// die Engine als richtig gelten lässt und welchen Fehler sie nennt.

type Case = { readonly level: Level; readonly seed: number; readonly free: FreeTask; readonly t: ThingTask | PartsThingTask }

const CASES: Case[] = []
for (const level of [1, 2, 3, 4, 5] as Level[])
  for (let i = 1; i <= 50; i++) {
    const ref = { level, seed: blockSeed(MODELL_BLOCK, i) }
    CASES.push({ level, seed: ref.seed, free: prepareFreiFree(ref), t: level <= 3 ? buildThingTask(ref) : buildPartsThingTask(ref) })
  }
const where = (c: Case) => `modell.${c.level}-${c.seed - blockSeed(MODELL_BLOCK, 0)} ${c.t.form}`

// Was ein Anschluss überträgt: F1 eine Kraft (Loslager: senkrecht zur Gleitfläche in beide Richtungen; Druck: nur drückend senkrecht zu
// einer glatten Fläche; Zug längs eines Seils; längs eines Stabs), F2 zwei Kräfte, F2M zwei Kräfte und ein Moment
type Sig = 'F1-los' | 'F1-druck' | 'F1-zug' | 'F1-stab' | 'F2' | 'F2M'
const COUNT: Readonly<Record<Sig, number>> = { 'F1-los': 1, 'F1-druck': 1, 'F1-zug': 1, 'F1-stab': 1, F2: 2, F2M: 3 }
function jointSig(j: Joint): Sig {
  if (j.kind === 'fest') return 'F2'
  if (j.kind === 'einspannung') return 'F2M'
  if (j.kind === 'los') return 'F1-los'
  if (j.kind === 'kontakt' || j.kind === 'kante') return 'F1-druck'
  if (j.kind === 'seil') return 'F1-zug'
  if (j.kind === 'pendel') return 'F1-stab'
  throw new Error(j.kind)
}
const linkSig = (l: PairLink): Sig => (l.kind === 'gelenk' ? 'F2' : l.kind === 'seil' ? 'F1-zug' : 'F1-druck')
const SUPPORT_SIG: Readonly<Record<string, Sig>> = { fest: 'F2', los: 'F1-los', glatt: 'F1-druck', einspannung: 'F2M', seil: 'F1-zug', pendel: 'F1-stab' }
const LINK_SIG: Readonly<Record<string, Sig>> = { gelenk: 'F2', starr: 'F2M', seil: 'F1-zug', beruehrung: 'F1-druck' }

// Drückt die Kraft an der Stelle wirklich? Eine glatte Berührung drückt immer (das Modell ist gültig); ein Loslager nur, wenn das Modell
// mit einer drückenden Berührung an seiner Stelle gültig bleibt (Stufen 1 bis 3) bzw. seine Kraft im Gleichgewicht positiv ist (Stufe 4)
function pushes(c: Case, j: Joint): boolean {
  if (j.kind !== 'los') return true
  if ('model' in c.t) {
    const m = c.t.model
    if (m.kind !== 'parts') throw new Error('Loslager an Walzen oder Stehleiter')
    const sc = m.scene
    const sol = solveParts(
      sc.joints.map((joint, i) => ({ joint, part: sc.jointPart[i] })),
      sc.hinge,
      sc.loads.map((load, i) => ({ load, part: sc.loadPart[i] })),
    )!
    return sol.values[sol.unknowns.findIndex((u) => u.name === correctArrows(j)[0].label)] > 0
  }
  const t = c.t.thing
  return validModel(t.members, t.spots.map((s) => (s.joint === j ? { ...j, kind: 'kontakt' as const, surface: 'flat' as const } : s.joint)), t.loads.map((l) => l.load))
}

// Stellen und Verbindungen der Aufgabe mit ihrer richtigen Signatur (aus den Daten des Dings, nicht aus thingFree.ts)
type Place = { readonly id: string; readonly sig: Sig; readonly link: boolean; readonly real: string; readonly pushes: boolean }
function placesOf(c: Case): Place[] {
  if ('model' in c.t) {
    const t = c.t.thing
    const spots = [...t.spots].sort((p, q) => p.joint.name.localeCompare(q.joint.name)).map((s) => ({ id: s.joint.name, sig: jointSig(s.joint), link: false, real: s.real, pushes: pushes(c, s.joint) }))
    const links = t.links.map((l) => ({ id: l.link.kind === 'seil' ? l.link.names.join('-') : l.link.name, sig: linkSig(l.link), link: true, real: l.text, pushes: true }))
    return [...spots, ...links]
  }
  const t = c.t
  const spots = t.asked === null ? [...t.thing.spots].sort((p, q) => p.joint.name.localeCompare(q.joint.name)) : [t.thing.spots[t.asked]]
  return spots.map((s) => ({ id: s.joint.name, sig: jointSig(s.joint), link: false, real: s.real, pushes: pushes(c, s.joint) }))
}
const tileSig = (p: Place, tile: string) => (p.link ? LINK_SIG : SUPPORT_SIG)[tile]
// gleichwertig: dieselbe Signatur, oder Loslager und glatte Fläche, wo die Kraft drückt
const SURFACE: readonly Sig[] = ['F1-los', 'F1-druck']
const same = (p: Place, x: Sig) => x === p.sig || (p.pushes && SURFACE.includes(x) && SURFACE.includes(p.sig))

// Passt der genannte Fehler zur Verwechslung? (richtige Signatur, gewählte Signatur)
function fits(rule: string, right: Sig, chosen: Sig, p: Place): boolean {
  const n = COUNT[right]
  const m = COUNT[chosen]
  switch (rule) {
    case 'tm-frei-modell-reibung':
      return right === 'F2' && m === 1 && p.real.includes('rau')
    case 'tm-frei-modell-bolzen':
      return right === 'F2' && m === 1
    case 'tm-frei-modell-gleiten':
      return SURFACE.includes(right) && m >= 2
    case 'tm-frei-modell-eingespannt':
      return chosen === 'F2M' && right !== 'F2M' && right !== 'F1-zug' && right !== 'F1-stab'
    case 'tm-frei-modell-moment':
      return right === 'F2M' && chosen !== 'F2M'
    case 'tm-frei-modell-kette':
      return right === 'F1-zug' && m >= 2
    case 'tm-frei-modell-strebe':
      return right === 'F1-stab' && chosen === 'F1-zug'
    case 'tm-frei-modell-unbestimmt':
      return n === 1 && m > n
    case 'tm-frei-modell-starr':
      return p.link && right === 'F2' && chosen === 'F2M'
    case 'tm-frei-modell-einwertig':
      return n === 1 && m === 1 && !same(p, chosen)
    default:
      return false
  }
}

describe('Vom echten Ding zum Modell frei: Lager wählen', () => {
  it('jede Aufgabe hat beide Teile: erst Kacheln je Stelle, dann Pfeile', () => {
    for (const c of CASES) {
      expect(c.free.picks, where(c)).toBeDefined()
      expect(c.free.checkPicks, where(c)).toBeDefined()
      expect(c.free.arrows, where(c)).toBeDefined()
      expect(c.free.checkArrows, where(c)).toBeDefined()
      expect(c.free.picks!.next).toBe('Weiter: Pfeile setzen')
    }
  })

  it('Gruppen: Stufe 1 die gefragte Stelle, sonst alle Stellen, ab Stufe 4 dazu jede Verbindung; überall dieselben Kacheln', () => {
    for (const c of CASES) {
      const groups = c.free.picks!.groups
      const places = placesOf(c)
      expect(groups.map((g) => g.id), where(c)).toEqual(places.map((p) => p.id))
      if (c.level === 1) expect(groups, where(c)).toHaveLength(1)
      for (const [i, g] of groups.entries()) {
        expect(g.options.map((o) => o.id), where(c)).toEqual(places[i].link ? [...LINK_PICKS] : [...SUPPORT_PICKS])
        // der Titel nennt die Stelle, verrät aber das Lager nicht mit seinem Namen
        expect(g.title, where(c)).toMatch(/\$[A-Z]\$/)
        for (const word of ['Festlager', 'Loslager', 'Einspannung', 'Pendelstütze']) expect(g.title, where(c)).not.toContain(word)
      }
      if (c.level >= 4) {
        expect(groups.filter((g) => g.section === 'Lager').length, where(c)).toBe(places.filter((p) => !p.link).length)
        expect(groups.filter((g) => g.section === 'Verbindungen zwischen den Teilen').length, where(c)).toBe(places.filter((p) => p.link).length)
      } else expect(groups.every((g) => g.section === undefined), where(c)).toBe(true)
    }
  })

  it('richtig ist eine Kachel genau dann, wenn sie dasselbe überträgt wie das Lager des richtigen Modells', () => {
    let both = 0
    let pulls = 0
    for (const c of CASES) {
      const slots = thingFreeSlots(c.t)
      for (const [i, p] of placesOf(c).entries()) {
        const tiles = p.link ? LINK_PICKS : SUPPORT_PICKS
        const ok = tiles.filter((x) => same(p, tileSig(p, x)))
        if (!p.pushes) pulls++
        expect([...slots[i].accepted].sort(), `${where(c)} ${p.id}`).toEqual([...ok].sort())
        expect(ok.length, `${where(c)} ${p.id}`).toBeGreaterThan(0)
        if (ok.length === 2) both++
      }
    }
    // Loslager und glatte Fläche gelten beide (glatte Wand, Rollen), am oberen Scharnier der Tür nur das Loslager (es zieht)
    expect(both).toBeGreaterThan(0)
    expect(pulls).toBeGreaterThan(0)
  })

  it('jede falsche Kachel nennt einen Fehler, der zur Verwechslung passt; jeder dieser Fehler kommt vor und steht auf einer Karte', () => {
    const seen = new Set<string>()
    const onCards = new Set(MECH_CARD_LIST.filter((k) => k.id === 'tm-modell' || k.id === 'tm-modell-teile').flatMap((k) => k.errors))
    for (const c of CASES) {
      const slots = thingFreeSlots(c.t)
      for (const [i, p] of placesOf(c).entries())
        for (const x of p.link ? LINK_PICKS : SUPPORT_PICKS) {
          if (same(p, tileSig(p, x))) continue
          const rule = slots[i].rule(x)
          expect(fits(rule, p.sig, tileSig(p, x), p), `${where(c)} ${p.id}: ${x} → ${rule}`).toBe(true)
          expect(onCards.has(rule), rule).toBe(true)
          expect(mechErrorRule(rule).why.detailed.length).toBeGreaterThan(40)
          seen.add(rule)
        }
    }
    expect([...seen].sort()).toEqual(
      [
        'tm-frei-modell-reibung',
        'tm-frei-modell-bolzen',
        'tm-frei-modell-gleiten',
        'tm-frei-modell-eingespannt',
        'tm-frei-modell-moment',
        'tm-frei-modell-kette',
        'tm-frei-modell-strebe',
        'tm-frei-modell-unbestimmt',
        'tm-frei-modell-starr',
        ...MODELL_FREE_RULES,
      ].sort(),
    )
  })

  it('Prüfen: nichts gewählt zählt nicht, teilweise richtig ist „Bisher richtig“, ein Fehler wird benannt und markiert, alles richtig geht weiter', () => {
    for (const c of CASES) {
      const free = c.free
      const places = placesOf(c)
      const slots = thingFreeSlots(c.t)
      const right: PickChoice = Object.fromEntries(slots.map((s) => [s.group.id, s.accepted[0]]))
      expect(free.checkPicks!({}).kind, where(c)).toBe('unreadable')
      // jede Kombination der gleichwertigen Kacheln ist richtig; die andere der beiden nennt ein Satz
      const alt: PickChoice = Object.fromEntries(slots.map((s) => [s.group.id, s.accepted[s.accepted.length - 1]]))
      for (const choice of [right, alt]) {
        const v = free.checkPicks!(choice)
        expect(v.kind, where(c)).toBe('correct')
        expect(v.title).toBe('Modell richtig.')
        for (const p of places.filter((q) => !q.link)) expect(v.explanation!.detailed, where(c)).toContain(`$${p.id}$`)
        const others = slots.filter((s) => choice[s.group.id] !== s.accepted[0])
        if (others.length === 0) expect(v.message, where(c)).toBeUndefined()
        else for (const s of others) expect(v.message, where(c)).toContain(`In ${s.at.slice(3)} gilt`)
      }
      if (slots.length > 1) {
        const partial = { ...right }
        delete partial[slots[0].group.id]
        const v = free.checkPicks!(partial)
        expect(v.kind, where(c)).toBe('unfinished')
        expect(v.marks!.map((m) => m[0]), where(c)).toEqual(slots.map((_, i) => i === 0))
      }
      // an der letzten Stelle eine falsche Kachel: dieser Fehler, nur diese Gruppe rot
      const k = slots.length - 1
      const tiles = places[k].link ? LINK_PICKS : SUPPORT_PICKS
      const bad = tiles.find((x) => !slots[k].accepted.includes(x))!
      const v = free.checkPicks!({ ...right, [slots[k].group.id]: bad })
      expect(v.kind, where(c)).toBe('wrong')
      expect(v.error!.id, where(c)).toBe(slots[k].rule(bad))
      expect(v.marks!.map((m) => m[0]), where(c)).toEqual(slots.map((_, i) => i === k))
      if (slots.length > 1) expect(v.message, where(c)).toMatch(/^Er steckt (in|zwischen) /)
      // falsch, leer und richtig zusammen: alles in einem Satz je Art
      if (slots.length >= 3) {
        const wrongAt = (k: number) => (places[k].link ? LINK_PICKS : SUPPORT_PICKS).find((x) => !slots[k].accepted.includes(x))!
        const mixed: Record<string, string> = { ...right, [slots[0].group.id]: wrongAt(0), [slots[2].group.id]: wrongAt(2) }
        delete mixed[slots[1].group.id]
        const m = free.checkPicks!(mixed)
        expect(m.kind, where(c)).toBe('wrong')
        expect(m.error!.id, where(c)).toBe(slots[0].rule(wrongAt(0)))
        const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1)
        expect(m.message, where(c)).toContain(`Er steckt ${slots[0].at}. Auch ${slots[2].at}`)
        expect(m.message, where(c)).toContain(`${cap(slots[1].at)} fehlt noch die Wahl.`)
        expect(m.marks!.map((x) => x[0]), where(c)).toEqual(slots.map((_, k) => k === 0 || k === 2))
      }
    }
  })

  it('Tür: Das obere Scharnier zieht die Tür zum Pfosten, dort gilt nur das Loslager, die glatte Fläche ist ein typischer Fehler', () => {
    const doors = CASES.filter((c) => c.t.form.includes('|tuer|'))
    expect(doors.length).toBeGreaterThan(2)
    for (const c of doors) {
      const t = (c.t as ThingTask).thing
      const upper = t.spots.find((s) => s.real === 'das obere Scharnier')!
      if (c.level === 1 && (c.t as ThingTask).asked !== t.spots.indexOf(upper)) continue
      const slot = thingFreeSlots(c.t).find((s) => s.group.id === upper.joint.name)!
      expect(slot.accepted, where(c)).toEqual(['los'])
      expect(slot.rule('glatt'), where(c)).toBe('tm-frei-modell-einwertig')
    }
  })
})

// richtige Wahl der Pfeile an einem Anschluss der Stufen 1 bis 3 (wie im Skript: Kräfte in Achsrichtung, Seil zieht)
function rightArrows(g: ArrowGroup, j: Joint): Record<string, 1 | 2> {
  const out: Record<string, 1 | 2> = {}
  const norm = (t: number) => ((Math.round(t) % 360) + 360) % 360
  for (const a of correctArrows(j)) {
    if (a.kind === 'moment') {
      out[g.options.find((o) => o.senses === null)!.id] = 1
      continue
    }
    const o = g.options.find((x) => x.senses !== null && x.senses.some((s) => norm(s) === norm(a.theta)))!
    out[o.id] = norm(o.senses![0]) === norm(a.theta) ? 1 : 2
  }
  return out
}

describe('Vom echten Ding zum Modell frei: dann Pfeile setzen', () => {
  it('Stufen 1 bis 3: die Pfeile gehören zu den gewählten Stellen; richtig gesetzt ist richtig; Lösungsweg mit dem Modell zuerst', () => {
    for (const c of CASES.filter((x) => x.level <= 3)) {
      const t = c.t as ThingTask
      const groups = c.free.arrows!.groups
      expect(groups.map((g) => g.id), where(c)).toEqual(c.free.picks!.groups.map((g) => g.id))
      const joints = t.scene.joints
      const choice = Object.assign({}, ...groups.map((g) => rightArrows(g, joints.find((j) => j.name === g.id)!)))
      const v = c.free.checkArrows!(choice)
      expect(v.kind, where(c)).toBe('correct')
      expect(c.free.solution![0], where(c)).toBe(t.steps[0])
      expect(c.free.solution!.length, where(c)).toBe(1 + groups.length)
    }
  })

  it('Stufen 4 und 5: je Teil die Lager der gewählten Stellen und je Verbindung beide Schnittufer', () => {
    for (const c of CASES.filter((x) => x.level >= 4)) {
      const groups = c.free.arrows!.groups.map((g) => g.id)
      const places = placesOf(c)
      for (const p of places.filter((q) => !q.link)) expect(groups, where(c)).toContain(p.id)
      const t = (c.t as PartsThingTask).thing
      for (const l of t.links) {
        const names = l.link.kind === 'seil' ? l.link.names : [l.link.name, l.link.name]
        expect(groups, where(c)).toContain(`${names[0]}@0`)
        expect(groups, where(c)).toContain(`${names[1]}@1`)
      }
      expect(c.free.checkArrows!({}).kind, where(c)).toBe('unreadable')
      // Lösungsweg: die Schritte des geführten Modus, das Modell zuerst
      expect(c.free.solution, where(c)).toBeUndefined()
    }
  })

  it('Texte: Name des Dings richtig gebeugt, keine Platzhalter', () => {
    for (const c of CASES) {
      const free = c.free
      const noun = c.t.thing.noun
      const texts = [
        free.instruction ?? '',
        free.picks!.prompt,
        free.arrows!.prompt,
        ...free.picks!.groups.map((g) => g.title),
        ...free.arrows!.groups.flatMap((g) => g.options.map((o) => o.speech)),
        ...(free.solution ?? []).flatMap((s) => [s.question, s.explanation.detailed]),
      ].join(' ')
      expect(texts, where(c)).not.toMatch(/undefined|\$\{|NaN/)
      // den nur männlich; zum, vom, am auch sächlich („zum Brett“), nie weiblich
      const wrongArts = noun.genus === 'f' ? ['den', 'zum', 'vom', 'am'] : noun.genus === 'n' ? ['den'] : []
      for (const art of wrongArts) expect(texts, where(c)).not.toContain(`${art} ${noun.word}`)
      if (c.level <= 3) expect(free.arrows!.prompt, where(c)).toContain(noun.genus === 'f' ? `die ${noun.word}` : noun.genus === 'n' ? `das ${noun.word}` : `den ${noun.word}`)
    }
  })
})
