import type { GuidedStep, MatchRow } from '../../guided/types.ts'
import type { Explanation } from '../../quiz/types.ts'
import type { Rng } from '../../random/rng.ts'
import { AM_CASES, AM_CATEGORIES, AM_FEATURES, AM_NEEDS, AM_OFFERS, AM_OFFER_IDS, AM_PROCESSES, amLacks, type AmCase, type AmCategory, type AmFeature, type AmId, type AmNeedId, type AmOfferId, type AmProcess, type AmProcessId, amCategory, amMissing, amMixup, amProcess } from '../additive.ts'
import { principleId, principleRunId } from '../amFigures.ts'
import { showsFocus } from './kostenShared.ts'
import { type KonGenerator, type KonWrong, ex, konChoices, rowTrap, subset } from './shared.ts'

// Verfahren der additiven Fertigung (M15 Schritt 9, Vorlesung UF 55–92, EN 25–28, Stoff docs/konstruktion/konstruktion-teil2.md):
// - ad-ordnen: Verfahren in die sechs Kategorien ordnen
// - ad-bild: Prinzip am Bild erkennen; Bild zum Verfahren wählen
// - ad-merkmal: Kennzeichen zuordnen
// - ad-stuetzen: Welche Verfahren brauchen Stützen, und warum?
// - ad-wahl: Verfahren für ein Teil wählen, begründen, ausschließen, geänderte Bedingung

const PART = 'verfahren'
export const [VERFAHREN, WAHL] = ['kon-druck-verfahren', 'kon-druck-wahl']

const testOf = (c: AmCategory): Explanation => ex(`${c.test.replace(/^Hier/, 'Bei dieser Kategorie')} Passt das zu deiner Aufgabe?`, c.test.replace(/^Hier/, 'Bei dieser Kategorie'))
const catTargets = (ids: readonly AmId[]) => ids.map((id) => ({ id, content: amCategory(id).name }))
const catTraps = (right: AmId, ids: readonly AmId[]): MatchRow['traps'] => ids.filter((x) => x !== right).map((x) => rowTrap(x, amMixup(right, x)))

// ---------------------------------------------------------------- Ordnen

export const processStep = (list: readonly AmProcess[], ids: readonly AmId[], by: 'name' | 'does'): GuidedStep => ({
  id: 'ad-ordnen', title: 'Kategorie', question: by === 'name' ? 'Zu welcher Kategorie gehört das Verfahren?' : 'Zu welcher Kategorie gehört das, was hier geschieht?', choices: [],
  match: { rows: list.map((p) => ({ id: p.id, content: by === 'name' ? p.name : p.does, answer: p.category, traps: catTraps(p.category, ids) })), targets: catTargets(ids) },
  hint: 'Frag dich bei jedem: Womit beginnt es (Draht, Harz, Pulver), und was macht den Werkstoff fest?',
  explanation: ex(list.map((p) => `${p.name}: ${p.does}. Das ist ${amCategory(p.category).name}.`).join('\n'), list.map((p) => `${p.name}: ${amCategory(p.category).name}.`).join('\n')),
  cards: [VERFAHREN],
})
// vier Kategorien, darunter ein Paar, das man leicht verwechselt, und je mindestens ein Verfahren
const PAIRS: readonly (readonly [AmId, AmId])[] = [['pbf', 'bjt'], ['vpp', 'mjt'], ['mex', 'ded']]
export function drawProcesses(rng: Rng, count: number): { readonly list: AmProcess[]; readonly ids: AmId[] } {
  const [a, b] = rng.shuffle(PAIRS)
  const ids = AM_CATEGORIES.map((c) => c.id).filter((id) => a.includes(id) || b.includes(id))
  const first = ids.map((id) => rng.pick(AM_PROCESSES.filter((p) => p.category === id)))
  const rest = rng.shuffle(AM_PROCESSES.filter((p) => ids.includes(p.category) && !first.includes(p))).slice(0, count - first.length)
  return { list: rng.shuffle([...first, ...rest]), ids }
}

const ordnen: KonGenerator = {
  kind: 'ad-ordnen',
  part: PART,
  weights: { 1: 1, 2: 1 },
  errors: ['kon-mis-ad-pulver', 'kon-mis-ad-harz', 'kon-mis-ad-duese', 'kon-mis-ad-prinzip'],
  generate(level, rng, ref, focus) {
    const { list, ids } = drawProcesses(rng, level === 1 ? 4 : 5)
    const by = level === 1 ? 'does' : 'name'
    const steps = [processStep(list, ids, by)]
    if (!showsFocus(steps, focus)) return null
    return {
      task: { ref, instruction: 'Druckverfahren ordnen', steps, cards: [VERFAHREN], resultQuestion: 'Merke:', resultText: ids.map((id) => `${amCategory(id).name}: ${amCategory(id).feed}`).join('\n') },
      form: `ad-ordnen:${level}:${list.map((p) => p.id).sort().join('-')}`,
      substance: `ad-ordnen-${ids.join('-')}`,
    }
  },
}

// ---------------------------------------------------------------- Bild

// Kategorien zur Auswahl neben der richtigen: die leicht verwechselte zuerst
const rivals = (rng: Rng, c: AmCategory) => {
  const others = rng.shuffle(AM_CATEGORIES.filter((x) => x.id !== c.id))
  return [...others.filter((x) => amMixup(c.id, x.id) !== 'kon-mis-ad-prinzip'), ...others.filter((x) => amMixup(c.id, x.id) === 'kon-mis-ad-prinzip')].slice(0, 3)
}
export function doesStep(rng: Rng, c: AmCategory, focus?: string): GuidedStep {
  return {
    id: 'ad-vorgang', title: 'Was geschieht?', question: 'Was geschieht in diesem Bild?', figure: principleId(c.id),
    choices: konChoices(rng, { content: c.does }, rivals(rng, c).map((x): KonWrong => ({ content: x.does, mis: amMixup(c.id, x.id) })), focus),
    hint: 'Such im Bild zuerst den Werkstoff: Kommt er von einer Rolle, liegt er als Pulver oder als Flüssigkeit bereit?',
    explanation: ex(`${c.does}. ${c.seen}`, `${c.does}.`),
    cards: [VERFAHREN],
  }
}
export function categoryStep(rng: Rng, c: AmCategory, focus?: string, figure = true): GuidedStep {
  return {
    id: 'ad-kategorie', title: 'Kategorie', question: 'Wie heißt diese Verfahrenskategorie?', ...(figure ? { figure: principleId(c.id) } : {}),
    choices: konChoices(rng, { content: c.name }, rivals(rng, c).map((x): KonWrong => ({ content: x.name, mis: amMixup(c.id, x.id), why: testOf(x) })), focus),
    hint: 'Was macht den Werkstoff fest: Abkühlen, Licht, Wärme oder ein Klebstoff?',
    explanation: ex(`${c.test} Das ist ${c.name}.`, `Das ist ${c.name}.`),
    cards: [VERFAHREN],
  }
}
export function pictureStep(rng: Rng, p: AmProcess, focus?: string): GuidedStep {
  const c = amCategory(p.category)
  const picture = (x: AmCategory) => ({ content: x.seen, figure: principleId(x.id) })
  return {
    id: 'ad-bildwahl', title: 'Bild wählen', question: `Welches Bild passt zu ${p.name}?`,
    choices: konChoices(rng, picture(c), rivals(rng, c).map((x): KonWrong => ({ ...picture(x), mis: amMixup(c.id, x.id) })), focus),
    hint: 'Überleg erst, womit das Verfahren beginnt: Draht, Harz oder Pulver.',
    explanation: ex(`${p.name}: ${p.does}. ${c.seen}`, `${p.does}.`),
    cards: [VERFAHREN],
  }
}

const bild: KonGenerator = {
  kind: 'ad-bild',
  part: PART,
  weights: { 1: 1, 2: 0.8 },
  errors: ['kon-mis-ad-pulver', 'kon-mis-ad-harz', 'kon-mis-ad-duese', 'kon-mis-ad-prinzip'],
  generate(level, rng, ref, focus) {
    const p = rng.pick(AM_PROCESSES)
    const c = amCategory(p.category)
    const { list, ids } = drawProcesses(rng, 4)
    if (level === 1 && list.some((x) => x.category === c.id)) return null
    const steps = level === 1 ? [doesStep(rng, c, focus), categoryStep(rng, c, focus), processStep(list, ids, 'does')] : [pictureStep(rng, p, focus), categoryStep(rng, c, focus, false)]
    if (level === 2) steps[1] = { ...steps[1], question: `Zu welcher Kategorie gehört ${p.name}?` }
    if (!showsFocus(steps, focus)) return null
    return {
      task: { ref, instruction: level === 1 ? 'Druckverfahren am Bild erkennen' : `Bild zu ${p.name} finden`, steps, cards: [VERFAHREN], resultQuestion: 'Im Bild:', resultText: `${c.name}: ${c.does}.`, resultFigure: principleRunId(c.id) },
      form: `ad-bild:${level}:${level === 1 ? `${c.id}:${list.map((x) => x.id).sort().join('-')}` : p.id}`,
      substance: `ad-bild-${c.id}`,
    }
  },
}

// ---------------------------------------------------------------- Merkmale

const fitsTarget = (f: AmFeature, ids: readonly AmId[]) => ids.includes(f.category) && !(f.also ?? []).some((a) => ids.includes(a))
export function drawFeatures(rng: Rng, level: number, count: number): { readonly list: AmFeature[]; readonly ids: AmId[] } | null {
  const ids = subset(rng, AM_CATEGORIES.map((c) => c.id), 4)
  const pool = rng.shuffle(AM_FEATURES.filter((f) => f.level <= level && fitsTarget(f, ids)))
  const list: AmFeature[] = []
  for (const f of pool) if (list.length < count && list.filter((x) => x.category === f.category).length < 2) list.push(f)
  return list.length === count && new Set(list.map((f) => f.category)).size >= 3 ? { list, ids } : null
}
export const featureStep = (list: readonly AmFeature[], ids: readonly AmId[]): GuidedStep => ({
  id: 'ad-merkmale', title: 'Merkmale zuordnen', question: 'Für welche Kategorie ist das typisch?', choices: [],
  match: { rows: list.map((f) => ({ id: f.id, content: f.text, answer: f.category, traps: catTraps(f.category, ids) })), targets: catTargets(ids) },
  hint: 'Eine Kategorie darf mehrmals vorkommen. Überleg, womit das Verfahren beginnt und was den Werkstoff fest macht.',
  explanation: ex(list.map((f) => `${f.text}: ${amCategory(f.category).name}. ${f.why}.`).join('\n'), list.map((f) => `${f.text}: ${amCategory(f.category).name}.`).join('\n')),
  cards: [VERFAHREN, WAHL],
})

// ---------------------------------------------------------------- Stützen

type SupportCase = { readonly id: AmProcessId; readonly needs: boolean; readonly why: string; readonly wrong: readonly string[] }
export const SUPPORTS: readonly SupportCase[] = [
  { id: 'fdm', needs: true, why: 'Der weiche Strang hängt sonst in der Luft', wrong: ['Der Draht reißt sonst von der Rolle ab', 'Die Düse muss sich beim Fahren abstützen', 'Die Stützen halten die Düse auf Temperatur'] },
  { id: 'sla', needs: true, why: 'Im flüssigen Harz fehlt der Schicht der Halt', wrong: ['Das Harz fließt sonst aus dem Becken', 'Das Licht muss durch die Stützen geleitet werden', 'Die Stützen halten das Harz flüssig'] },
  { id: 'slm', needs: true, why: 'Loses Pulver hält das heiße Metall nicht fest', wrong: ['Das Metallpulver fällt sonst durch das Bett', 'Der Laser braucht die Stützen als Ziel', 'Die Stützen halten das Metallpulver warm und trocken'] },
  { id: 'sls', needs: false, why: 'Das lose Pulver rings um das Teil trägt es mit', wrong: ['Kunststoff ist so leicht, dass er von selbst schwebt', 'Der Laser hält die Schicht an ihrem Platz', 'Die Schichten erstarren, bevor sie das Bett berühren'] },
  { id: 'mjf', needs: false, why: 'Das lose Pulver rings um das Teil trägt es mit', wrong: ['Die Lampen trocknen das Teil von unten', 'Die Flüssigkeit wird sofort steif und trägt wie ein Gerüst', 'Das Verfahren kann keine Überhänge drucken'] },
  { id: 'sand', needs: false, why: 'Der lose Sand ringsum trägt die Form', wrong: ['Das Bindemittel zieht die Form nach oben', 'Sandformen haben nie einen Überhang', 'Der Druckkopf hält die Form fest'] },
]
const NEED_TARGETS = [{ id: 'ja', content: 'braucht Stützen' }, { id: 'nein', content: 'braucht keine Stützen' }]
const supportMis = (s: SupportCase) => (s.id === 'slm' ? 'kon-mis-ad-metall' : 'kon-mis-ad-stuetzen')
export const supportStep = (list: readonly SupportCase[]): GuidedStep => ({
  id: 'ad-stuetzen', title: 'Stützen', question: 'Ein Teil hat einen weiten, waagerechten Überhang. Braucht das Verfahren dort Stützen?', choices: [],
  match: { rows: list.map((s) => ({ id: s.id, content: amProcess(s.id).name, answer: s.needs ? 'ja' : 'nein', traps: [rowTrap(s.needs ? 'nein' : 'ja', supportMis(s))] })), targets: NEED_TARGETS },
  hint: 'Was liegt unter dem Überhang, wenn seine erste Schicht entsteht?',
  // der Grund fehlt hier mit Absicht: Danach fragt der nächste Schritt
  explanation: ex(`${list.map((s) => `${amProcess(s.id).name}: braucht dort ${s.needs ? '' : 'keine '}Stützen.`).join('\n')}\nWoran das liegt, klärt der nächste Schritt.`, list.map((s) => `${amProcess(s.id).name}: ${s.needs ? '' : 'keine '}Stützen.`).join('\n')),
  cards: [WAHL],
})
export const supportWhyStep = (rng: Rng, s: SupportCase, focus?: string): GuidedStep => ({
  id: 'ad-stuetzgrund', title: 'Begründung', question: `${amProcess(s.id).name}: Warum braucht ein Überhang hier ${s.needs ? 'Stützen' : 'keine Stützen'}?`,
  choices: konChoices(rng, { content: s.why }, s.wrong.map((content): KonWrong => ({ content, mis: supportMis(s), why: ex('Daran liegt es nicht. Stell dir die erste Schicht des Überhangs vor: Was ist direkt unter ihr?', 'Daran liegt es nicht.') })), focus),
  hint: 'Stell dir die erste Schicht des Überhangs vor. Was ist direkt unter ihr?',
  explanation: ex(`${s.why}.${s.id === 'slm' ? ' Es leitet auch die Wärme schlecht ab. Ohne Stützen würde sich die Schicht beim Abkühlen hochbiegen.' : ''}`, `${s.why}.`),
  cards: [WAHL],
})

const stuetzen: KonGenerator = {
  kind: 'ad-stuetzen',
  part: PART,
  weights: { 2: 0.7, 3: 0.8 },
  errors: ['kon-mis-ad-stuetzen', 'kon-mis-ad-metall', 'kon-mis-ad-pulver', 'kon-mis-ad-harz', 'kon-mis-ad-duese', 'kon-mis-ad-prinzip'],
  generate(level, rng, ref, focus) {
    const [yes, no] = [rng.shuffle(SUPPORTS.filter((s) => s.needs)), rng.shuffle(SUPPORTS.filter((s) => !s.needs))]
    const list = rng.shuffle([...yes.slice(0, 2), ...no.slice(0, 2)])
    const s = rng.pick(list)
    const drawn = drawFeatures(rng, level === 2 ? 1 : 2, level === 2 ? 3 : 4)
    if (!drawn) return null
    const steps = [supportStep(list), supportWhyStep(rng, s, focus), featureStep(drawn.list, drawn.ids)]
    if (!showsFocus(steps, focus)) return null
    return {
      task: { ref, instruction: 'Stützen und Merkmale', steps, cards: [WAHL, VERFAHREN], resultQuestion: 'Merke:', resultText: 'Kunststoffpulver und Sand tragen das Teil, dort braucht es keine Stützen. In Luft, in Harz und bei Metall schon.' },
      form: `ad-stuetzen:${level}:${list.map((x) => x.id).sort().join('-')}:${s.id}:${drawn.list.map((f) => f.id).sort().join('-')}`,
      substance: `ad-stuetzen-${s.id}`,
    }
  },
}

// ---------------------------------------------------------------- Verfahren wählen

export type AmTwist = { readonly from: string; readonly text: string; readonly needs: readonly AmNeedId[]; readonly best: AmOfferId; readonly skip?: readonly AmOfferId[] }
export const AM_TWISTS: readonly AmTwist[] = [
  { from: 'kabel', text: 'Jetzt soll er für einen Messestand ganz glatt sein und feinste Schrift zeigen, tragen muss er nichts.', needs: ['glatt', 'fein'], best: 'sla', skip: ['polyjet'] },
  { from: 'lehre', text: 'Jetzt soll er aus Stahl sein und innen feine, gebogene Kanäle für Kühlwasser haben.', needs: ['metall', 'fein'], best: 'slm' },
  { from: 'schmuck', text: 'Jetzt soll das Muster in einem Druck zwei Farben zeigen.', needs: ['bunt', 'glatt'], best: 'polyjet' },
  { from: 'zahn', text: 'Jetzt sollen Zähne und Zahnfleisch in einem Druck verschiedene Farben bekommen.', needs: ['bunt', 'glatt'], best: 'polyjet' },
  { from: 'kanal', text: 'Jetzt genügt für einen Versuch ein kurzes, gerades Stück, das möglichst wenig kostet.', needs: ['guenstig', 'zaeh'], best: 'fdm' },
  { from: 'kette', text: 'Jetzt reicht ein einzelnes Glied als billiges Muster zum Anfassen.', needs: ['guenstig', 'zaeh'], best: 'fdm' },
  { from: 'einsatz', text: 'Jetzt gibt es den Einsatz schon, er ist groß, und nur eine Kante ist ausgebrochen. Sie soll neu aufgebaut werden.', needs: ['metall', 'anbau'], best: 'lmd' },
  { from: 'titan', text: 'Jetzt braucht man nur ein billiges Muster aus Kunststoff, um zu prüfen, ob der Halter in die Lücke passt.', needs: ['guenstig', 'zaeh'], best: 'fdm' },
  { from: 'pumpe', text: 'Jetzt soll statt der Form ein glattes, sehr genaues Modell des Gehäuses für eine Ausstellung entstehen.', needs: ['glatt', 'fein'], best: 'sla', skip: ['polyjet'] },
  { from: 'kern', text: 'Jetzt soll ein abgenutzter Rand an einem großen Zylinderkopf aus Metall wieder aufgebaut werden.', needs: ['metall', 'anbau'], best: 'lmd' },
  { from: 'herz', text: 'Jetzt genügt eine Farbe, Rillen stören nicht, dafür soll es möglichst wenig kosten.', needs: ['guenstig', 'zaeh'], best: 'fdm' },
  { from: 'griff', text: 'Jetzt soll der Griff wirklich benutzt werden: zäh, einfarbig und mit gewundenen Kanälen im Inneren, in die kein Werkzeug hineinkommt.', needs: ['zaeh', 'frei'], best: 'sls' },
  { from: 'welle', text: 'Jetzt geht es um eine kleine, neue Hohlwelle aus Stahl mit feinen Kanälen im Inneren.', needs: ['metall', 'fein'], best: 'slm' },
  { from: 'gesenk', text: 'Jetzt soll ein einzelnes Ersatzteil gegossen werden, und dafür braucht man sofort eine Form aus Sand.', needs: ['sand'], best: 'sand' },
]
// Gründe, die auf kein Druckverfahren zutreffen
const NEVER: readonly KonWrong[] = [
  { content: 'Es braucht für jedes neue Teil ein eigenes Werkzeug', mis: 'kon-mis-ad-umwandeln', why: ex('Kein Druckverfahren braucht ein eigenes Werkzeug für das Teil, es baut direkt aus den Daten. Such, was das Verfahren wirklich nicht kann.', 'Kein Druckverfahren braucht ein Werkzeug für das Teil.') },
  { content: 'Es lohnt sich erst ab vielen Tausend gleichen Teilen', mis: 'kon-mis-ad-serie', why: ex('Druckverfahren sind gerade bei wenigen Teilen stark, denn sie brauchen kein eigenes Werkzeug. Such, was hier wirklich dagegen spricht.', 'Gerade bei wenigen Teilen sind Druckverfahren stark.') },
]
// Vorzug eines Verfahrens, der auch auf ein anderes zutrifft
const PLUS_ALSO: Partial<Readonly<Record<AmOfferId, readonly AmOfferId[]>>> = { polyjet: ['sla'], sand: ['sls'], lmd: ['slm'], slm: ['lmd'] }

type Wish = Pick<AmCase, 'needs' | 'best' | 'skip'>
const offersAgainst = (c: Wish) => AM_OFFER_IDS.filter((o) => o !== c.best && !c.skip?.includes(o) && amMissing(c as AmCase, o) !== null)
export function chooseStep(rng: Rng, c: Wish, focus?: string, spec: Partial<Pick<GuidedStep, 'id' | 'title' | 'question' | 'explanation'>> = {}): GuidedStep {
  return {
    id: 'ad-wahl', title: 'Verfahren wählen', question: 'Welches Druckverfahren passt am besten?',
    choices: konChoices(rng, { content: AM_OFFERS[c.best].name }, rng.shuffle(offersAgainst(c)).map((o): KonWrong => { const lacks = amLacks(o, amMissing(c as AmCase, o)!); return { content: AM_OFFERS[o].name, mis: 'kon-mis-ad-wahl', why: ex(`${AM_OFFERS[o].name} scheidet aus: ${lacks}.`, `${lacks}.`) } }), focus),
    hint: 'Was verlangt das Teil als Wichtigstes? Streiche zuerst, was das nicht kann.',
    explanation: ex(`${AM_OFFERS[c.best].name}: ${AM_OFFERS[c.best].plus}. Genau das wird hier verlangt.`, `${AM_OFFERS[c.best].plus}.`),
    cards: [WAHL],
    ...spec,
  }
}
export function plusStep(rng: Rng, c: Wish, focus?: string): GuidedStep {
  const others = rng.shuffle(AM_OFFER_IDS.filter((o) => o !== c.best && !PLUS_ALSO[c.best]?.includes(o)))
  return {
    id: 'ad-grund', title: 'Begründung', question: `Was spricht hier für ${AM_OFFERS[c.best].name}?`,
    choices: konChoices(rng, { content: AM_OFFERS[c.best].plus }, others.map((o): KonWrong => ({ content: AM_OFFERS[o].plus, mis: 'kon-mis-ad-wahl', why: ex(`Das ist der Vorzug eines anderen Verfahrens. Überleg, womit ${AM_OFFERS[c.best].name} arbeitet.`, 'Das ist der Vorzug eines anderen Verfahrens.') })), focus),
    hint: `Überleg, mit welchem Werkstoff ${AM_OFFERS[c.best].name} arbeitet und was dabei besonders gut geht.`,
    explanation: ex(`${AM_OFFERS[c.best].plus}. Das passt zu dem, was verlangt ist.`, `${AM_OFFERS[c.best].plus}.`),
    cards: [WAHL],
  }
}
export function againstStep(rng: Rng, c: AmCase, offer: AmOfferId, focus?: string): GuidedStep {
  const lacks = amLacks(offer, amMissing(c, offer)!)
  const wrong = [...AM_OFFERS[offer].can.map((n): KonWrong => ({ content: AM_NEEDS[n].lacks, mis: 'kon-mis-ad-wahl', why: ex(`Gerade das ist bei ${AM_OFFERS[offer].name} kein Hindernis. Überleg, was hier sonst noch verlangt ist.`, 'Gerade das ist hier kein Hindernis.') })), ...NEVER]
  return {
    id: 'ad-dagegen', title: 'Ausschließen', question: `Warum nimmt man hier nicht ${AM_OFFERS[offer].name}?`,
    choices: konChoices(rng, { content: lacks }, rng.shuffle(wrong), focus),
    hint: `Womit arbeitet ${AM_OFFERS[offer].name}, und was verlangt das Teil?`,
    explanation: ex(`${lacks}. Bei diesem Teil ist das aber verlangt.`, `${lacks}.`),
    cards: [WAHL],
  }
}

const wahl: KonGenerator = {
  kind: 'ad-wahl',
  part: PART,
  weights: { 2: 1, 3: 1.4 },
  errors: ['kon-mis-ad-wahl', 'kon-mis-ad-umwandeln', 'kon-mis-ad-serie'],
  generate(level, rng, ref, focus) {
    const c = rng.pick(AM_CASES)
    const twist = AM_TWISTS.find((t) => t.from === c.id)!
    // vor der Frage nach dem Vorzug verrät die Erklärung ihn nicht
    const chosen = chooseStep(rng, c, focus, level === 2 ? { explanation: ex(`${AM_OFFERS[c.best].name} schafft als einziges dieser Verfahren alles, was hier verlangt ist. Was genau dafür spricht, klärt der nächste Schritt.`, `Nur ${AM_OFFERS[c.best].name} schafft alles, was verlangt ist.`) } : {})
    // nach einem Verfahren fragen, das im ersten Schritt nicht zur Wahl stand: Sein Mangel stünde sonst schon im Fehlertext
    const unseen = offersAgainst(c).filter((o) => !chosen.choices.some((x) => x.content === AM_OFFERS[o].name))
    const against = rng.pick(unseen.length > 0 ? unseen : offersAgainst(c))
    const steps = level === 2
      ? [chosen, plusStep(rng, c, focus)]
      : [chosen, againstStep(rng, c, against, focus), chooseStep(rng, twist, focus, { id: 'ad-anders', title: 'Geänderte Bedingung', question: `${twist.text} Welches Verfahren nimmst du nun?` })]
    if (!showsFocus(steps, focus)) return null
    return {
      task: { ref, instruction: `Verfahren wählen: ${c.name}`, situation: c.text, steps, cards: [WAHL], resultQuestion: `${c.name}:`, resultText: `${AM_OFFERS[c.best].name}. ${AM_OFFERS[c.best].plus}.${level === 3 ? `\nGeändert: ${AM_OFFERS[twist.best].name}. ${AM_OFFERS[twist.best].plus}.` : ''}` },
      form: `ad-wahl:${level}:${c.id}${level === 3 ? `:${against}` : ''}`,
      substance: `ad-wahl-${c.id}`,
    }
  },
}

export const AM_VERFAHREN_GENERATORS: readonly KonGenerator[] = [ordnen, bild, stuetzen, wahl]
