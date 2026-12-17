import type { FreeTask, FreeVerdict, PickChoice, PickGroup, PickOption, PickSetting } from '../check/freeTask.ts'
import type { Explanation } from '../explain/texts.ts'
import { list, prepareArrowTask } from './arrowFree.ts'
import { prepareArrowPartsTask } from './arrowParts.ts'
import { mechErrorRule } from './errorRules.ts'
import { type Joint, validModel } from './freeBody.ts'
import { type PairLink, pairResultText } from './freeBodyPair.ts'
import { partsResultText } from './freeBodyParts.ts'
import { capital } from './freeBodyTasks.ts'
import type { PartsThing, PartsThingTask } from './thingParts.ts'
import { type Thing, type ThingTask, MODELL_R, supportWord } from './thingTasks.ts'

// „Vom echten Ding zum Modell“ frei (M11 Schritt 2d-2b, docs/PLAN-M11.md): erst das Modell selbst bauen, dann freischneiden.
// 1. Lager wählen: je Stelle des Dings eine Reihe Kacheln, an jeder Stelle dieselben sechs (Festlager, Loslager, glatte Fläche,
//    Einspannung, Seil oder Kette, Pendelstütze), damit die Kacheln nichts verraten; ab Stufe 4 dazu je Verbindung zwischen den
//    Teilen vier (Gelenk, feste Ecke, Seil, glatte Berührung). Die Richtung einer Kraft kommt erst beim Pfeile setzen: Hier zählt nur,
//    was die Stelle überträgt. Loslager und glatte Fläche sind gleichwertig (eine Kraft senkrecht zur Fläche, wie jointModelKey), aber
//    eine glatte Fläche nur dort, wo die Kraft drückt (pushes): Das obere Scharnier einer Tür zieht sie zum Pfosten, dort nur das Loslager.
//    Prüfen nennt je falsch gewählter Stelle einen typischen Fehler: zuerst den der Verwechslung, die der geführte Modus an dieser
//    Stelle kennt (gleiche Kachel, sonst gleich viele Kräfte), sonst nach dem Vergleich der beiden Anschlüsse (supportRule).
// 2. Pfeile setzen am richtigen Modell wie in den Stufen 1 bis 3 (arrowFree.ts) bzw. 4 und 5 (arrowParts.ts).

const R = { ...MODELL_R, starr: 'tm-frei-modell-starr', einwertig: 'tm-frei-modell-einwertig' } as const
// der Fehler, den nur der freie Modus erkennt (in älteren Tests ausgenommen)
export const MODELL_FREE_RULES: readonly string[] = [R.einwertig]

export const SUPPORT_PICKS = ['fest', 'los', 'glatt', 'einspannung', 'seil', 'pendel'] as const
export type SupportPick = (typeof SUPPORT_PICKS)[number]
export const LINK_PICKS = ['gelenk', 'starr', 'seil', 'beruehrung'] as const
export type LinkPick = (typeof LINK_PICKS)[number]

const SUPPORT_WORD: Readonly<Record<SupportPick, string>> = {
  fest: 'Festlager',
  los: 'Loslager',
  glatt: 'glatte Fläche',
  einspannung: 'Einspannung',
  seil: 'Seil, Kette',
  pendel: 'Pendelstütze',
}
const LINK_WORD: Readonly<Record<LinkPick, string>> = { gelenk: 'Gelenk', starr: 'feste Ecke', seil: 'Seil', beruehrung: 'glatte Berührung' }

// Zahl der Größen, die die Kachel überträgt: eine Kraft, zwei Kräfte, zwei Kräfte und ein Moment
type Kind = 'one' | 'two' | 'three'
export const supportClass = (p: SupportPick): Kind => (p === 'fest' ? 'two' : p === 'einspannung' ? 'three' : 'one')
export const linkClass = (p: LinkPick): Kind => (p === 'gelenk' ? 'two' : p === 'starr' ? 'three' : 'one')

// Kachel eines Lagers im Modell (feder und rolle kommen an echten Dingen nicht vor)
export function pickOf(j: Joint): SupportPick {
  switch (j.kind) {
    case 'fest':
    case 'einspannung':
    case 'los':
    case 'seil':
    case 'pendel':
      return j.kind
    case 'kontakt':
    case 'kante':
      return 'glatt'
    default:
      throw new Error(`Lager ${j.kind} an einem echten Ding`)
  }
}

// richtige Kacheln an einer Stelle, die des Modells zuerst: Loslager und glatte Fläche zählen gleich, die glatte Fläche aber nur, wenn
// die Kraft drückt (pushes: false am Loslager, das ziehen muss)
export function acceptedPicks(j: Joint, pushes = true): readonly SupportPick[] {
  const p = pickOf(j)
  if (p === 'los') return pushes ? ['los', 'glatt'] : ['los']
  return p === 'glatt' ? ['glatt', 'los'] : [p]
}

// Drückt die Kraft eines Loslagers der Stufen 1 bis 3 auf das Teil? Gültig bleibt das Modell dann auch mit einer glatten Berührung in
// derselben Richtung (validModel verlangt dort Druck). In den Stufen 4 und 5 sind Loslager Rollen, die tragen (rollersPush in
// thingParts.ts)
export function losPushes(t: Thing, j: Joint): boolean {
  if (j.kind !== 'los') return true
  const joints = t.spots.map((s) => (s.joint === j ? { ...j, kind: 'kontakt' as const, surface: 'flat' as const } : s.joint))
  return validModel(t.members, joints, t.loads.map((l) => l.load))
}

export const linkPickOf = (l: PairLink): LinkPick => (l.kind === 'gelenk' ? 'gelenk' : l.kind === 'seil' ? 'seil' : 'beruehrung')

// Verwechslung an einer Stelle aus dem geführten Modus (thingTasks.ts, thingParts.ts)
type Wrong = { readonly joint: Joint; readonly rule: string }

// Fehler, wenn an der Stelle mit dem Lager j und den Verwechslungen wrongs die Kachel x gewählt ist (x ist falsch)
export function supportRule(j: Joint, wrongs: readonly Wrong[], x: SupportPick, ok: readonly SupportPick[] = acceptedPicks(j)): string {
  if (ok.includes(x)) throw new Error(`${x} ist in ${j.name} richtig`)
  // Verwechslungen mit einer richtigen Kachel (nur die Richtung falsch) kommen hier nicht in Frage
  const own = wrongs.filter((w) => !ok.includes(pickOf(w.joint)))
  const exact = own.find((w) => pickOf(w.joint) === x)
  if (exact) return exact.rule
  const c = pickOf(j)
  const xc = supportClass(x)
  // zu viele oder zu wenige Größen: wie die Verwechslung dieser Stelle mit gleich vielen (rauer Boden: Reibung)
  if (supportClass(c) !== xc) {
    const same = own.find((w) => supportClass(pickOf(w.joint)) === xc)
    if (same) return same.rule
  }
  switch (c) {
    case 'einspannung':
      return R.moment
    case 'fest':
      return xc === 'three' ? R.eingespannt : R.bolzen
    case 'los':
    case 'glatt':
      return xc === 'two' ? R.gleiten : xc === 'three' ? R.eingespannt : R.einwertig
    case 'seil':
      return xc === 'one' ? R.einwertig : R.kette
    case 'pendel':
      return x === 'seil' ? R.strebe : xc === 'one' ? R.einwertig : R.unbestimmt
  }
}

// Fehler, wenn an der Verbindung l die Kachel x gewählt ist (x ist falsch)
export function linkRule(l: PairLink, x: LinkPick): string {
  const c = linkPickOf(l)
  if (c === x) throw new Error(`${x} ist richtig`)
  if (c === 'gelenk') return x === 'starr' ? R.starr : R.bolzen
  if (c === 'seil') return x === 'beruehrung' ? R.einwertig : R.kette
  return x === 'seil' ? R.einwertig : R.gleiten
}

// ---------------------------------------------------------------- Gruppen

// Gruppe der Leiste mit allem, was das Prüfen braucht: Ort im Satz („in $A$“, „zwischen $C$ und $D$“), richtige Kacheln, Fehler je
// falscher Kachel, Erklärung (warum dieses Lager)
export type Slot = {
  readonly group: PickGroup
  readonly at: string
  readonly accepted: readonly string[]
  readonly rule: (x: string) => string
  readonly why: string
  readonly short: string
  // gleichwertige Kachel gewählt (Loslager statt glatter Fläche oder umgekehrt): Satz dazu
  readonly same?: (x: string) => string | null
}

const SECTION_LAGER = 'Lager'
const SECTION_LINKS = 'Verbindungen zwischen den Teilen'

const supportOptions = (where: string): PickOption[] => SUPPORT_PICKS.map((p) => ({ id: p, word: SUPPORT_WORD[p], speech: `${SUPPORT_WORD[p]} ${where}`, icon: p }))
const linkOptions = (where: string): PickOption[] => LINK_PICKS.map((p) => ({ id: p, word: LINK_WORD[p], speech: `${LINK_WORD[p]} ${where}`, icon: p === 'seil' ? 'seil-teile' : p }))

type AnySpot = { readonly joint: Joint; readonly real: string; readonly why: string; readonly wrongs: readonly Wrong[] }

function spotSlot(s: AnySpot, pushes: boolean, section?: string): Slot {
  const n = s.joint.name
  const ok = acceptedPicks(s.joint, pushes)
  return {
    group: { id: n, title: `$${n}$: ${s.real}`, options: supportOptions(`in ${n}`), ...(section ? { section } : {}) },
    at: `in $${n}$`,
    accepted: ok,
    rule: (x) => supportRule(s.joint, s.wrongs, x as SupportPick, ok),
    same: (x) => (x !== ok[0] && ok.includes(x as SupportPick) ? `In $${n}$ gilt ${SUPPORT_WORD[x as SupportPick]} wie ${SUPPORT_WORD[ok[0]]}: Beide übertragen nur eine Kraft senkrecht zur Fläche, und hier drückt sie.` : null),
    why: `In $${n}$ ist ${s.real}: ${s.why} Im Modell: ${supportWord(s.joint)}.`,
    short: `${supportWord(s.joint)} in $${n}$`,
  }
}

function linkSlot(t: PartsThing, link: PairLink, text: string): Slot {
  const right = linkPickOf(link)
  if (link.kind === 'seil') {
    const [a, b] = link.names
    return {
      group: { id: `${a}-${b}`, title: `Von $${a}$ nach $${b}$`, options: linkOptions(`von ${a} nach ${b}`), section: SECTION_LINKS },
      at: `zwischen $${a}$ und $${b}$`,
      accepted: [right],
      rule: (x) => linkRule(link, x as LinkPick),
      why: text,
      short: `Seil von $${a}$ nach $${b}$`,
    }
  }
  const n = link.name
  const what = link.kind === 'gelenk' ? `wo die beiden Teile ${t.plan === 'leiter' ? 'oben ' : ''}zusammenstoßen` : 'wo sich die beiden Teile berühren'
  return {
    group: { id: n, title: `$${n}$: ${what}`, options: linkOptions(`in ${n}`), section: SECTION_LINKS },
    at: `in $${n}$`,
    accepted: [right],
    rule: (x) => linkRule(link, x as LinkPick),
    why: text,
    short: `${link.kind === 'gelenk' ? 'Gelenk' : 'glatte Berührung'} in $${n}$`,
  }
}

const byName = <S extends { readonly joint: Joint }>(xs: readonly S[]) => [...xs].sort((p, q) => p.joint.name.localeCompare(q.joint.name))

// Stufen 1 bis 3: die Stellen des Dings (Stufe 1 nur die gefragte)
function thingSlots(task: ThingTask): Slot[] {
  const t: Thing = task.thing
  const spots = task.asked === null ? byName(t.spots) : [t.spots[task.asked]]
  return spots.map((s) => spotSlot(s, losPushes(t, s.joint)))
}

// Stufen 4 und 5: die Stellen, dann die Verbindungen zwischen den Teilen
function partsSlots(task: PartsThingTask): Slot[] {
  const t = task.thing
  return [...byName(t.spots).map((s) => spotSlot(s, true, SECTION_LAGER)), ...t.links.map((l) => linkSlot(t, l.link, l.text))]
}

// ---------------------------------------------------------------- Prüfen

type Result = { readonly slot: Slot; readonly v: { readonly kind: 'ok' } | { readonly kind: 'empty' } | { readonly kind: 'wrong'; readonly rule: string } }

export function checkPicks(slots: readonly Slot[], choice: PickChoice, done: string, extra: string): FreeVerdict {
  const results: Result[] = slots.map((slot) => {
    const x = choice[slot.group.id]
    if (x === undefined) return { slot, v: { kind: 'empty' } }
    return { slot, v: slot.accepted.includes(x) ? { kind: 'ok' } : { kind: 'wrong', rule: slot.rule(x) } }
  })
  const at = (kind: Result['v']['kind']) => results.filter((r) => r.v.kind === kind).map((r) => r.slot.at)
  const marksOf = (kind: Result['v']['kind']) => results.map((r) => [r.v.kind === kind])
  const wrongs = results.filter((r) => r.v.kind === 'wrong')
  const empty = at('empty')
  const ok = at('ok')
  if (wrongs.length > 0) {
    const first = wrongs[0]
    const rule = mechErrorRule(first.v.kind === 'wrong' ? first.v.rule : '')
    const others = wrongs.slice(1).map((r) => r.slot.at)
    const message =
      (slots.length === 1 ? '' : `Er steckt ${first.slot.at}.${others.length > 0 ? ` Auch ${list(others)} stimmt es noch nicht.` : ''}`) +
      (empty.length > 0 ? ` ${capital(list(empty))} fehlt noch die Wahl.` : '') +
      (ok.length > 0 && slots.length > 1 ? ` ${capital(list(ok))} stimmt es.` : '')
    return { kind: 'wrong', title: 'Nicht ganz.', error: { id: rule.id, name: rule.name, why: rule.why }, ...(message.trim() ? { message: message.trim() } : {}), marks: marksOf('wrong') }
  }
  if (ok.length === 0) return { kind: 'unreadable', title: 'Noch nichts gewählt.', message: 'Tippe für jede Stelle an, was dort zum echten Ding passt.', marks: marksOf('empty') }
  if (empty.length > 0) return { kind: 'unfinished', title: 'Bisher richtig.', message: `${capital(list(empty))} fehlt noch die Wahl.`, marks: marksOf('empty') }
  const explanation: Explanation = { detailed: `${slots.map((s) => s.why).join(' ')}${extra}`, short: `${capital(list(slots.map((s) => s.short)))}.` }
  const same = slots.flatMap((s) => s.same?.(choice[s.group.id]) ?? [])
  return { kind: 'correct', title: done, ...(same.length > 0 ? { message: same.join(' ') } : {}), explanation }
}

// ---------------------------------------------------------------- Aufgabe

const DONE = 'Modell richtig.'
const NEXT = 'Weiter: Pfeile setzen'

function picksOf(slots: readonly Slot[], prompt: string): PickSetting {
  return { groups: slots.map((s) => s.group), prompt, done: DONE, next: NEXT }
}

// Stufen 1 bis 3: Lager wählen, dann Pfeile am Modell (Stufe 1 nur an der gefragten Stelle); Lösungsweg: der Schritt „Modell“ bzw.
// „Lager wählen“ des geführten Modus, dann je Anschluss ein Schritt
export function prepareThingFree(task: ThingTask): FreeTask {
  const slots = thingSlots(task)
  const arrows = prepareArrowTask(task)
  const one = task.asked !== null ? task.thing.spots[task.asked].joint.name : null
  const prompt = one ? `Welches Lager passt in $${one}$? Wähle es, danach setzt du dort die Pfeile.` : 'Wähle für jede Stelle das Lager, das zu ihr passt. Danach setzt du die Pfeile.'
  return {
    ...arrows,
    arrows: { ...arrows.arrows!, prompt: `Das Modell steht jetzt im Bild. ${arrows.arrows!.prompt}` },
    picks: picksOf(slots, prompt),
    checkPicks: (choice) => checkPicks(slots, choice, DONE, ''),
    instruction: one ? `Finde das Modell für die Stelle $${one}$ und schneide dort frei` : 'Mach aus dem echten Ding ein Modell und schneide es frei',
    solution: [task.steps[0], ...(arrows.solution ?? [])],
  }
}

// Stufen 4 und 5: Lager und Verbindungen wählen, dann Pfeile an den getrennten Teilen; Lösungsweg: die Schritte des geführten
// Modus (Modell, das Ganze, Teil für Teil)
export function preparePartsThingFree(task: PartsThingTask): FreeTask {
  const slots = partsSlots(task)
  const m = task.model
  const arrows =
    m.kind === 'parts'
      ? prepareArrowPartsTask({ ref: task.ref, resultText: partsResultText(m.scene), partsScene: m.scene })
      : prepareArrowPartsTask({ ref: task.ref, resultText: pairResultText(m.scene), pairScene: m.scene })
  const walzen = m.kind === 'pair' && m.scene.plan === 'walzen' ? ' Im Modell ist jedes Rohr eine glatte Walze.' : ''
  return {
    ...arrows,
    arrows: { ...arrows.arrows!, prompt: `Das Modell steht jetzt im Bild. ${arrows.arrows!.prompt}` },
    picks: picksOf(slots, 'Wähle für jede Stelle das Lager und für jede Verbindung zwischen den Teilen, was sie ist. Danach setzt du die Pfeile.'),
    checkPicks: (choice) => checkPicks(slots, choice, DONE, walzen),
    instruction: 'Mach aus dem echten Ding ein Modell und schneide jeden Teil frei',
  }
}

// für Tests: die Gruppen mit ihren richtigen Kacheln und Fehlern
export const thingFreeSlots = (task: ThingTask | PartsThingTask): readonly Slot[] => ('model' in task ? partsSlots(task) : thingSlots(task))
