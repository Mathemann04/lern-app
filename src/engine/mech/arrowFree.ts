import type { ArrowChoice, ArrowGroup, ArrowOption, FreeTask, FreeVerdict } from '../check/freeTask.ts'
import type { Explanation } from '../explain/texts.ts'
import type { GuidedStep } from '../guided/types.ts'
import { createRng } from '../random/rng.ts'
import { mechErrorRule } from './errorRules.ts'
import { type Joint, acrossPart, correctArrows, figLoad, figSupport, forceName, twoSided, valence } from './freeBody.ts'
import { type FreiScene, type FreiTask, type Noun, allOf, arrowsPhrase, capital, cardsOf, denN, derN, describe, detailFigure, partNoun, ruleText, whatOf, zumN } from './freeBodyTasks.ts'
import { type Pt, unit } from './planar.ts'
import type { PlanarFigure, PlanarLoad, PlanarReaction, PlanarSupport } from './planarFigure.ts'

// Freischneiden frei: „Pfeile setzen“ (M11 Schritt 2b-2, docs/PLAN-M11.md). Je Anschluss eine Gruppe in der Leiste unter
// dem Bild: an jedem Anschluss dieselben Möglichkeiten (waagrecht, senkrecht, die schrägen Linien, die das Lager vorgibt,
// und ein Moment), damit die Leiste nichts verrät. Antippen schaltet einen Pfeil ein, dreht ihn um und nimmt ihn wieder weg
// (wie die Orbital-Kästchen der Chemie). Die Richtung einer Kraft darf man frei annehmen; ein Seil zieht nur, eine glatte
// Berührung drückt nur (dort zeigt der erste Pfeil je Aufgabe zufällig in die eine oder andere Richtung, sonst wäre er
// immer schon richtig und die Frage „zieht oder drückt?“ fiele weg). Prüfen erkennt je Anschluss die typischen Fehler des Freischneidens (dieselben wie im geführten
// Modus, errorRules.ts), das Bild zeigt jede Wahl sofort: Lager, an denen schon ein Pfeil steht, nur noch blass.

const T = String.raw
export const norm = (t: number) => ((Math.round(t * 1e6) / 1e6) % 360 + 360) % 360
// Wirkungslinie als Winkel 0 ≤ … < 180 (ganze Grad: alle Winkel der Aufgaben sind ganzzahlig)
export const lineOf = (theta: number) => Math.round(norm(theta)) % 180

// Eine Wirkungslinie an einem Anschluss (line: Winkel 0 ≤ … < 180); first: Richtung des ersten Pfeils beim Antippen (nach
// oben bzw. rechts wie die positiven Achsen; bei Seil und glatter Berührung je Aufgabe zufällig, siehe oben), der zweite
// andersherum. role: waagrecht, senkrecht, die eigene Linie des Anschlusses, quer dazu, senkrecht zum Teil (glatte
// Berührung an einer Ecke). Ohne Winkel im Bild: Den zeigt schon das blasse Lager (zweimal derselbe Winkel stieß zusammen)
export type Role = 'h' | 'v' | 'eigen' | 'quer' | 'teil'
export type Line = { readonly role: Role; readonly line: number; readonly first: number; readonly word: string; readonly speech: string }

// Anschluss in der Leiste mit seinen Linien (dazu immer ein Moment); onDisc: glatte Berührung an einer Walze (Schritt 2c-3: Eine
// falsche Linie heißt dort „falsche Richtung“, eine Ecke gibt es an einer Walze nicht)
export type ArrowJoint = { readonly joint: Joint; readonly lines: readonly Line[]; readonly onDisc?: boolean }

// Zeichen für senkrecht und parallel (als Formel gesetzt)
export const PERP = T`$\perp$`
export const PAR = T`$\parallel$`

// Wörter für die eigene Linie eines Anschlusses und die Linie quer dazu (Knopf, Vorlesehilfe)
function ownWords(j: Joint): { own: [string, string]; across: [string, string] } {
  switch (j.kind) {
    case 'los':
      return { own: [`${PERP} Gleitfläche`, 'senkrecht zur Gleitfläche'], across: [`${PAR} Gleitfläche`, 'parallel zur Gleitfläche'] }
    case 'pendel':
      return { own: [`${PAR} Stütze`, 'längs der Pendelstütze'], across: [`${PERP} Stütze`, 'quer zur Pendelstütze'] }
    case 'feder':
      return { own: [`${PAR} Feder`, 'längs der Feder'], across: [`${PERP} Feder`, 'quer zur Feder'] }
    case 'seil':
    case 'rolle':
      return { own: [`${PAR} Seil`, 'längs des Seils'], across: [`${PERP} Seil`, 'quer zum Seil'] }
    case 'kontakt':
      return { own: [`${PERP} Fläche`, 'senkrecht zur Fläche'], across: [`${PAR} Fläche`, 'parallel zur Fläche'] }
    case 'kante':
      return { own: [`${PERP} Balken`, 'senkrecht zum Balken'], across: [`${PAR} Balken`, 'parallel zum Balken'] }
    default:
      return { own: ['', ''], across: ['', ''] }
  }
}

// Linien eines Anschlusses: waagrecht, senkrecht, dann (wenn schräg) seine eigene Linie, die Linie quer dazu und bei einer
// glatten Berührung die Linie senkrecht zum Teil. Jede Linie nur einmal (achsparallele heißen waagrecht bzw. senkrecht)
// flip(role): erster Pfeil andersherum (nur bei Seil und glatter Berührung, je Aufgabe zufällig)
export function jointLines(scene: FreiScene, j: Joint, flip: (role: Role) => boolean = () => false): Line[] {
  return linesFor(j, partNoun(scene), flip)
}

// dasselbe mit dem Namen des Teils für die Linie senkrecht zum Teil („⊥ Balken“; ab Stufe 4 je Teil, Schritt 2c-3; als Noun gebeugt,
// „senkrecht zur Leiter“, Schritt 2d-2b)
export function linesFor(j: Joint, part: string | Noun, flip: (role: Role) => boolean = () => false): Line[] {
  const word = typeof part === 'string' ? part : part.word
  const zum = typeof part === 'string' ? `zum ${part}` : zumN(part)
  const out: Line[] = []
  const add = (role: Role, theta: number, words: readonly [string, string]) => {
    const line = lineOf(theta)
    if (out.some((l) => l.line === line)) return
    out.push({ role, line, first: !twoSided(j.kind) && flip(role) ? line + 180 : line, word: words[0], speech: words[1] })
  }
  add('h', 0, ['waagrecht', 'waagrecht'])
  add('v', 90, ['senkrecht', 'senkrecht'])
  if (j.kind === 'fest' || j.kind === 'einspannung') return out
  const w = ownWords(j)
  add('eigen', j.dir.theta, w.own)
  // quer zur eigenen Linie (bei der Kante längs des Balkens: kein typischer Fehler, aber sonst wäre die eine schräge Kachel
  // schon die Antwort)
  add('quer', j.dir.theta + 90, w.across)
  if (j.kind === 'kontakt') add('teil', acrossPart(j), [`${PERP} ${word}`, `senkrecht ${zum}`])
  return out
}

// Was die Leiste über eine Aufgabe wissen muss: Nummer und Szene (eine Aufgabe zum Freischneiden der Stufen 1 bis 3 oder das Modell
// eines echten Dings, thingFree.ts)
export type ArrowSource = Pick<FreiTask, 'ref' | 'scene'>

// Anschlüsse in der Leiste: Stufe 1 nur der eine, nach dem gefragt ist, sonst alle (Lager und Seil über die Rolle)
export function arrowJoints(task: ArrowSource): ArrowJoint[] {
  const scene = task.scene
  const joints = task.ref.level === 1 ? [scene.special] : [...allOf(scene)].sort((p, q) => p.name.localeCompare(q.name))
  const flip = (joint: Joint) => (role: Role) => createRng(`tm-pfeile:${task.ref.level}:${task.ref.seed}:${joint.name}:${role}`).chance(0.5)
  return joints.map((joint) => ({ joint, lines: jointLines(scene, joint, flip(joint)) }))
}

// ---------------------------------------------------------------- Leiste

const optionId = (j: Joint, key: Role | 'm') => `${j.name}:${key}`

// Richtung in Worten (schräg: „nach oben rechts“)
export function senseWord(theta: number): string {
  const t = Math.round(norm(theta))
  if (t === 0) return 'nach rechts'
  if (t === 180) return 'nach links'
  if (t === 90) return 'nach oben'
  if (t === 270) return 'nach unten'
  const u = unit(t)
  return `nach ${u.y > 0 ? 'oben' : 'unten'} ${u.x > 0 ? 'rechts' : 'links'}`
}

// Bezeichnung ohne Artikel und Ort: „Festlager“, „schräges Loslager“, „Seil über die Rolle“
export function nounOf(j: Joint): string {
  if (j.kind === 'rolle') return 'Seil über die Rolle'
  return whatOf(j)
    .replace(/ in \$[A-Z]\$$/, '')
    .replace(/^das schräge /, 'schräges ')
    .replace(/^(das|die|der) /, '')
}

export function groupOf(aj: ArrowJoint): ArrowGroup {
  const j = aj.joint
  const n = j.name
  const options: ArrowOption[] = aj.lines.map((l) => ({
    id: optionId(j, l.role),
    word: l.word,
    speech: `${l.speech} in ${n}`,
    senses: [l.first, norm(l.first + 180)] as const,
    senseWords: [senseWord(l.first), senseWord(l.first + 180)],
  }))
  options.push({ id: optionId(j, 'm'), word: 'Moment', speech: `Moment in ${n}`, senses: null, senseWords: ['gegen den Uhrzeigersinn', 'im Uhrzeigersinn'] })
  return { id: n, title: `$${n}$: ${nounOf(j)}`, options }
}

// ---------------------------------------------------------------- gewählte Pfeile

export type UserForce = { readonly line: Line; readonly theta: number }
export type UserJoint = { readonly forces: readonly UserForce[]; readonly moment: 0 | 1 | 2 }

// gewählte Pfeile einer Gruppe (Kennung der Möglichkeiten: Gruppe:Linie bzw. Gruppe:m)
export function userOf(group: string, lines: readonly Line[], choice: ArrowChoice): UserJoint {
  const forces: UserForce[] = []
  for (const l of lines) {
    const s = choice[`${group}:${l.role}`] ?? 0
    if (s > 0) forces.push({ line: l, theta: norm(s === 1 ? l.first : l.first + 180) })
  }
  return { forces, moment: choice[`${group}:m`] ?? 0 }
}

export const userAt = (aj: ArrowJoint, choice: ArrowChoice): UserJoint => userOf(aj.joint.name, aj.lines, choice)

export const touched = (u: UserJoint) => u.forces.length > 0 || u.moment > 0

// Namen der selbst gesetzten Pfeile: Festlager und Einspannung in x und y; ein einwertiger Anschluss mit einer Kraft heißt wie
// im Skript ($F_B$, $S$, $F_F$, $G$), mit mehreren Kräften die achsparallelen $F_{Bx}$, $F_{By}$; doppelte Namen mit Strich
export function forceLabels(j: Joint, forces: readonly UserForce[]): string[] {
  const n = j.name
  const multi = j.kind === 'fest' || j.kind === 'einspannung' || forces.length > 1
  const names = forces.map((f) => (multi && f.line.role === 'h' ? `F_{${n}x}` : multi && f.line.role === 'v' ? `F_{${n}y}` : j.kind === 'fest' || j.kind === 'einspannung' ? `F_${n}` : forceName(j)))
  return names.map((name, i) => (names.slice(0, i).includes(name) ? `${name}'` : name))
}

// Seite, auf der das Lager bzw. das Seil am Punkt sitzt (Richtung vom Punkt dorthin): Dort steht der Pfeil im Bild, gleich
// in welche Richtung er zeigt (darum springt er beim Umdrehen nicht auf die andere Seite)
export function outOf(j: Joint): Pt {
  switch (j.kind) {
    case 'fest':
      return { x: 0, y: -1 }
    case 'einspannung':
      return j.wall === 'left' ? { x: -1, y: 0 } : j.wall === 'right' ? { x: 1, y: 0 } : { x: 0, y: -1 }
    case 'los':
    case 'kontakt':
    case 'kante': {
      const u = unit(j.dir.theta)
      return { x: -u.x, y: -u.y }
    }
    default:
      return unit(j.dir.theta)
  }
}

function centerOf(scene: FreiScene): Pt {
  const xs = scene.members.flatMap(([a, b]) => [a.x, b.x])
  const ys = scene.members.flatMap(([a, b]) => [a.y, b.y])
  return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 }
}

// Läuft vom Punkt p aus in Richtung theta ein Teil weiter? (Ein Pfeil dort läge auf dem Teil)
function onPart(members: readonly (readonly [Pt, Pt])[], p: Pt, theta: number): boolean {
  const d = unit(theta)
  return members.some(([a, b]) => {
    const len = Math.hypot(b.x - a.x, b.y - a.y)
    const ux = (b.x - a.x) / len
    const uy = (b.y - a.y) / len
    // p auf dem Teil?
    if (Math.abs(ux * (p.y - a.y) - uy * (p.x - a.x)) > 1e-6) return false
    const s = ux * (p.x - a.x) + uy * (p.y - a.y)
    if (s < -1e-6 || s > len + 1e-6) return false
    const dot = d.x * ux + d.y * uy
    return (dot > 0.999 && s < len - 1e-6) || (dot < -0.999 && s > 1e-6)
  })
}

// Halbgerade, auf der die Pfeile einer Linie im Bild stehen (Richtung vom Punkt aus, Grad), für beide Richtungen dieselbe,
// damit ein Pfeil beim Umdrehen nicht springt: auf der Seite des Lagers; quer dazu (z. B. waagrecht am Loslager) weg von der
// Mitte des Tragwerks, genau in der Mitte zur Seite des ersten Sinns. Läge er dort auf dem Teil (waagrecht an einer schrägen
// Pendelstütze am Balkenende), auf der anderen Seite, wie es auch das Bild tut (pushes in ui/draw/PlanarFigure.tsx)
function halfLine(scene: FreiScene, j: Joint, line: number): number {
  return halfLineAt(j.at, outOf(j), centerOf(scene), scene.members, line)
}

// dasselbe allgemein: Punkt, Seite des Lagers bzw. der Verbindung (out), Mitte und Stäbe des Teils (ab Stufe 4 je Teil)
export function halfLineAt(at: Pt, o: Pt, c: Pt, members: readonly (readonly [Pt, Pt])[], line: number): number {
  const d = unit(line)
  const k = d.x * o.x + d.y * o.y
  const a = d.x * (at.x - c.x) + d.y * (at.y - c.y)
  const side = k > 0.05 || (k >= -0.05 && a >= -1e-9) ? line : line + 180
  return norm(onPart(members, at, side) && !onPart(members, at, side + 180) ? side + 180 : side)
}

// pull: der Pfeil beginnt am Punkt und zeigt von ihm weg; push: er endet am Punkt
function styleOf(scene: FreiScene, j: Joint, f: UserForce): 'push' | 'pull' {
  return Math.round(halfLine(scene, j, f.line.line)) === Math.round(norm(f.theta)) ? 'pull' : 'push'
}

function reactionsOf(scene: FreiScene, aj: ArrowJoint, u: UserJoint): PlanarReaction[] {
  const j = aj.joint
  const labels = forceLabels(j, u.forces)
  const forces = u.forces.map((f, i): PlanarReaction => ({ at: j.at, kind: styleOf(scene, j, f), theta: f.theta, label: labels[i], angle: null }))
  if (u.moment === 0) return forces
  return [...forces, { at: j.at, kind: 'm', theta: 0, label: `M_${j.name}`, angle: null, ...(u.moment === 2 ? { cw: true } : {}) }]
}

// alle Pfeile, die man setzen kann (beide Sinne, mit den längsten Namen): Platz im Bild, damit es beim Antippen nicht springt
function reserveOf(scene: FreiScene, ajs: readonly ArrowJoint[]): PlanarReaction[] {
  return ajs.flatMap((aj) => {
    const all: UserJoint = { forces: aj.lines.flatMap((line) => [{ line, theta: norm(line.line) }, { line, theta: norm(line.line + 180) }]), moment: 1 }
    return reactionsOf(scene, aj, all)
  })
}

export function arrowFigure(scene: FreiScene, ajs: readonly ArrowJoint[], choice: ArrowChoice): PlanarFigure {
  const users = ajs.map((aj) => ({ aj, u: userAt(aj, choice) }))
  const cut = new Set(users.filter((x) => touched(x.u)).map((x) => x.aj.joint.name))
  const sup = (j: Joint) => figSupport(j)
  const ropeCut = scene.rope !== null && cut.has(scene.rope.name)
  const loads: PlanarLoad[] = []
  const ghostLoads: PlanarLoad[] = []
  for (const l of scene.loads) (l.kind === 'rope' && ropeCut ? ghostLoads : loads).push(figLoad(l, false))
  return {
    kind: 'planar',
    members: scene.members.map(([a, b]) => ({ a, b })),
    supports: scene.joints.filter((j) => !cut.has(j.name)).map(sup).filter((s): s is PlanarSupport => s !== null),
    loads,
    points: allOf(scene).map((j) => ({ at: j.at, name: j.name })),
    dimsX: [],
    dimsY: [],
    reactions: users.flatMap((x) => reactionsOf(scene, x.aj, x.u)),
    ghosts: scene.joints.filter((j) => cut.has(j.name)).map(sup).filter((s): s is PlanarSupport => s !== null),
    ghostLoads,
    reserve: reserveOf(scene, ajs),
  }
}

// ---------------------------------------------------------------- Prüfen

// Ergebnis an einem Anschluss: richtig, leer (noch nichts gesetzt) oder der typische Fehler
export type JointVerdict = { readonly kind: 'ok' } | { readonly kind: 'empty' } | { readonly kind: 'wrong'; readonly rule: string }

export function judgeJoint(aj: ArrowJoint, u: UserJoint): JointVerdict {
  const j = aj.joint
  if (!touched(u)) return { kind: 'empty' }
  const wrong = (rule: string): JointVerdict => ({ kind: 'wrong', rule })
  if (j.kind === 'einspannung') {
    // zwei Kräfte (waagrecht und senkrecht spannen die Ebene auf) und das Moment
    if (u.forces.length < 2) return wrong('tm-frei-vergessen')
    if (u.moment === 0) return wrong('tm-frei-einspannung')
    return { kind: 'ok' }
  }
  if (u.moment > 0) return wrong('tm-frei-moment')
  if (j.kind === 'fest') return u.forces.length < 2 ? wrong('tm-frei-vergessen') : { kind: 'ok' }
  // einwertig: genau eine Kraft auf der Linie des Anschlusses, bei Seil und glatter Berührung in der richtigen Richtung
  if (u.forces.length >= 2) return wrong('tm-frei-zwei')
  const f = u.forces[0]
  const right = correctArrows(j)[0]
  if (right.kind !== 'force') throw new Error('einwertiger Anschluss ohne Kraft')
  if (f.line.line !== lineOf(right.theta)) {
    // senkrecht nach unten wie am Gewicht selbst (nach oben ist es nur eine falsche Richtung)
    if (j.kind === 'rolle' && Math.round(norm(f.theta)) === 270) return wrong('tm-frei-rolle')
    if (j.kind === 'kante' && f.line.line === 90) return wrong('tm-frei-ecke')
    if (j.kind === 'kontakt' && !aj.onDisc && f.line.line === lineOf(acrossPart(j))) return wrong('tm-frei-ecke')
    return wrong('tm-frei-richtung')
  }
  if (!twoSided(j.kind) && Math.round(norm(f.theta)) !== Math.round(norm(right.theta))) return wrong(j.kind === 'seil' || j.kind === 'rolle' ? 'tm-frei-seil-druck' : 'tm-frei-eigene')
  return { kind: 'ok' }
}

export const NUMBER_WORDS: Readonly<Record<number, string>> = { 3: 'drei', 4: 'vier', 5: 'fünf' }

export function list(names: readonly string[]): string {
  if (names.length <= 1) return names.join('')
  return `${names.slice(0, -1).join(', ')} und ${names[names.length - 1]}`
}

// Kräfte, deren Richtung andersherum angenommen ist als üblich (positive Achsrichtung, Loslager drückend, Pendelstütze und
// Feder ziehend, Moment gegen den Uhrzeigersinn): Das ist erlaubt, ein negatives Ergebnis heißt dann nur „andersherum“
export function turnedNames(aj: ArrowJoint, u: UserJoint): string[] {
  const j = aj.joint
  const labels = forceLabels(j, u.forces)
  const usual = correctArrows(j)
  const out = u.forces.flatMap((f, i) => {
    const want = usual.find((a) => a.kind === 'force' && lineOf(a.theta) === f.line.line)
    return want && want.kind === 'force' && Math.round(norm(want.theta)) !== Math.round(norm(f.theta)) ? [labels[i]] : []
  })
  return u.moment === 2 ? [...out, `M_${j.name}`] : out
}

function summary(task: ArrowSource, ajs: readonly ArrowJoint[]): Explanation {
  const scene = task.scene
  if (task.ref.level === 1) {
    const j = ajs[0].joint
    return { detailed: ruleText(j, scene), short: `${capital(whatOf(j))}: ${arrowsPhrase(j)}.` }
  }
  const all = allOf(scene)
  const items = all.map((j) => `${arrowsPhrase(j)} in $${j.name}$`)
  const unknowns = scene.joints.reduce((s, j) => s + valence(j.kind), 0)
  return {
    detailed: `Im Freikörperbild ist ${derN(partNoun(scene))} von allen Lagern gelöst. An ihrer Stelle stehen ihre Kräfte: ${list(items)}. Die Lasten bleiben, wie sie sind. Zusammen ${unknowns === 3 ? 'drei' : unknowns} Unbekannte, so viele wie Gleichgewichtsbedingungen.`,
    short: `${list(items)}, alle Lasten`,
  }
}

export function checkArrowChoice(task: ArrowSource, ajs: readonly ArrowJoint[], choice: ArrowChoice): FreeVerdict {
  const results = ajs.map((aj) => {
    const u = userAt(aj, choice)
    return { aj, u, v: judgeJoint(aj, u) }
  })
  // markiert: falsche Anschlüsse rot; ohne Fehler die leeren gelb
  const marksOf = (kind: JointVerdict['kind']) => results.map((r) => [r.v.kind === kind])
  const at = (kind: JointVerdict['kind']) => results.filter((r) => r.v.kind === kind).map((r) => `$${r.aj.joint.name}$`)
  const wrongs = results.filter((r) => r.v.kind === 'wrong')
  const empty = at('empty')
  const ok = at('ok')
  const okNote = ok.length > 0 ? ` In ${list(ok)} stimmt es.` : ''
  if (wrongs.length > 0) {
    const first = wrongs[0]
    const rule = mechErrorRule(first.v.kind === 'wrong' ? first.v.rule : '')
    const others = wrongs.slice(1).map((r) => `$${r.aj.joint.name}$`)
    // „zwei Kräfte“ heißt der Fehler auch bei drei oder vier: Dann sagt es ein Satz dazu
    const many = rule.id === 'tm-frei-zwei' && first.u.forces.length > 2 ? ` Dort stehen sogar ${NUMBER_WORDS[first.u.forces.length] ?? first.u.forces.length} Kräfte.` : ''
    const message =
      (ajs.length === 1 ? many : `Er steckt in $${first.aj.joint.name}$.${many}${others.length > 0 ? ` Auch in ${list(others)} stimmt es noch nicht.` : ''}`) +
      (empty.length > 0 ? ` In ${list(empty)} fehlt noch etwas.` : '') +
      okNote
    return { kind: 'wrong', title: 'Nicht ganz.', error: { id: rule.id, name: rule.name, why: rule.why }, ...(message.trim() ? { message: message.trim() } : {}), marks: marksOf('wrong') }
  }
  const marks = marksOf('empty')
  if (ok.length === 0) return { kind: 'unreadable', title: 'Noch keine Pfeile gesetzt.', message: 'Tippe unter dem Bild an, welche Kräfte und Momente wirken.', marks }
  if (empty.length > 0) return { kind: 'unfinished', title: 'Bisher richtig.', message: `In ${list(empty)} fehlt noch etwas.`, marks }
  const turnedAll = results.flatMap((r) => turnedNames(r.aj, r.u))
  const turnedNote =
    turnedAll.length === 0
      ? undefined
      : `${list(turnedAll.map((n) => `$${n}$`))} hast du andersherum angenommen als üblich. Das ist erlaubt: Die Richtung einer Lagerkraft und den Drehsinn eines Moments darfst du frei annehmen. Ein negatives Ergebnis heißt dann nur, es wirkt andersherum.`
  return { kind: 'correct', title: 'Richtig!', ...(turnedNote ? { message: turnedNote } : {}), explanation: summary(task, ajs) }
}

// ---------------------------------------------------------------- Lösungsweg und Aufgabe

// je Anschluss ein Schritt mit dem richtig freigeschnittenen Ausschnitt (für „Lösungsweg aufdecken“)
function solutionStep(scene: FreiScene, j: Joint): GuidedStep {
  const right = correctArrows(j)
  return {
    id: `pfeile-${j.name}`,
    title: `Freischneiden in $${j.name}$`,
    question: j.kind === 'rolle' ? `Welche Kraft übt das Seil in $${j.name}$ auf ${denN(partNoun(scene))} aus?` : `Welche Kräfte überträgt ${whatOf(j)} auf ${denN(partNoun(scene))}?`,
    choices: [{ id: 'richtig', content: describe(right, false), correct: true, statics: detailFigure(j, right, false) }],
    hint: '',
    explanation: { detailed: ruleText(j, scene), short: `${capital(whatOf(j))}: ${arrowsPhrase(j)}.` },
    established: [T`\text{${j.name}: }${right.map((a) => a.label).join(',\\ ')}`],
    cards: cardsOf(j),
  }
}

export function prepareArrowTask(task: ArrowSource): FreeTask {
  const scene = task.scene
  const ajs = arrowJoints(task)
  const part = denN(partNoun(scene))
  const one = task.ref.level === 1 ? ajs[0].joint : null
  const prompt = one
    ? `Setze die Kräfte und Momente, die ${whatOf(one)} auf ${part} überträgt.`
    : `Setze an jedem Anschluss die Kräfte und Momente, die er auf ${part} überträgt. Die Lasten stehen schon im Bild.`
  return {
    answerLabel: '',
    inputLabel: 'Pfeile',
    keyboard: { kind: 'vector' },
    check: () => ({ kind: 'unreadable', title: 'Setze die Pfeile über die Knöpfe unter dem Bild.' }),
    arrows: { groups: ajs.map(groupOf), prompt, figure: (choice) => arrowFigure(scene, ajs, choice) },
    checkArrows: (choice) => checkArrowChoice(task, ajs, choice),
    instruction: one ? `Schneide ${part} in $${one.name}$ frei` : `Schneide ${part} frei`,
    solution: ajs.map((aj) => solutionStep(scene, aj.joint)),
  }
}
