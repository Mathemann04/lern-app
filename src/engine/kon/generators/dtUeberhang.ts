import type { GuidedStep, MatchRow } from '../../guided/types.ts'
import type { Explanation } from '../../quiz/types.ts'
import type { Rng } from '../../random/rng.ts'
import { type Rational, rat, ratToNumber } from '../../rational.ts'
import { numberTex, withUnit } from '../format.ts'
import { inclineAngleId, inclineId, testBodyId } from '../partFigures.ts'
import { type Limits, type TestBody, USUAL } from '../printShape.ts'
import { type KonReason, reasonStep } from './amSchicht.ts'
import { amountStep, complete, showsFocus } from './kostenShared.ts'
import { type KonGenerator, type KonWrong, ex, konChoices, rowTrap } from './shared.ts'

// Überhang, Brücke und Auskragung (M15 Schritt 9, Vorlesung FGK 154–165, Stoff docs/konstruktion/konstruktion-teil2.md). Der Winkel zählt gegen das
// Druckbett (Waagerechte), die Grenzen stehen immer in der Aufgabe:
// - dt-grenze: drei Unterseiten benennen und mit den Grenzen vergleichen, Klausurniveau mit zweitem Drucker
// - dt-stuetze: die eine Stelle antippen, die eine Stütze braucht, und die Zeichnung ändern
// - dt-winkel (frei): Winkel von der Senkrechten umrechnen, aus Höhe und Weite, nötige Höhe einer Schräge

const PART = 'ueberhang'
export const [UEBERHANG, WINKEL, VERMEIDEN] = ['kon-teil-ueberhang', 'kon-teil-winkel', 'kon-teil-vermeiden']
const mm = (x: number) => withUnit(x, 'mm')
export const deg = (x: number, digits = 1) => `$${numberTex(x, digits)}^{\\circ}$`

// ---------------------------------------------------------------- Prüfkörper

export type SpotNo = 1 | 2 | 3
export const SPOT_NAMES: Readonly<Record<SpotNo, string>> = { 1: 'schräger Überhang', 2: 'Brücke', 3: 'Auskragung' }
const SPOTS: readonly SpotNo[] = [1, 2, 3]
const MIS: Readonly<Record<SpotNo, string>> = { 1: 'kon-mis-dt-winkel', 2: 'kon-mis-dt-luft', 3: 'kon-mis-dt-bruecke' }
export const spotNeeds = (b: TestBody, l: Limits): Readonly<Record<SpotNo, boolean>> => ({ 1: b.angle < l.angle, 2: b.bridge > l.bridge, 3: b.lip > l.lip })
export const needing = (b: TestBody, l: Limits) => SPOTS.filter((s) => spotNeeds(b, l)[s])
export const limitsText = (l: Limits, name = 'Dieser Drucker') => `${name} druckt ohne Stütze: Schrägen ab ${deg(l.angle)} gegen das Druckbett, Brücken bis ${mm(l.bridge)} und Auskragungen bis ${mm(l.lip)}.`

// Maße mit klarem Abstand zu den Grenzen
export function drawBody(rng: Rng, l: Limits): TestBody | null {
  const angle = 5 * rng.int(4, 14)
  const bridge = rng.int(5, 26)
  const lip = rng.int(1, 9)
  return Math.abs(angle - l.angle) >= 5 && Math.abs(bridge - l.bridge) >= 2 && lip !== l.lip && lip < bridge ? { angle, bridge, lip } : null
}
export function drawLimits(rng: Rng, not?: Limits): Limits | null {
  const l = { angle: rng.pick([35, 40, 45, 50]), bridge: rng.pick([6, 8, 10, 12, 15, 18]), lip: rng.pick([2, 3, 4, 5]) }
  return not && (l.angle === not.angle || l.bridge === not.bridge || l.lip === not.lip) ? null : l
}
const describe = (b: TestBody, s: SpotNo) => (s === 1 ? `Schräge mit ${deg(b.angle)}` : s === 2 ? `Brücke von ${mm(b.bridge)}` : `Auskragung von ${mm(b.lip)}`)
const compare = (b: TestBody, l: Limits, s: SpotNo) => {
  const need = spotNeeds(b, l)[s]
  if (s === 1) return `${deg(b.angle)} ist ${need ? 'flacher' : 'steiler'} als ${deg(l.angle)}`
  const [x, max] = s === 2 ? [b.bridge, l.bridge] : [b.lip, l.lip]
  return `${mm(x)} ist ${need ? 'länger' : 'kürzer'} als ${mm(max)}`
}

export function nameStep(b: TestBody, mirror: boolean): GuidedStep {
  const targets = SPOTS.map((s) => ({ id: `art-${s}`, content: SPOT_NAMES[s] }))
  const seen: Readonly<Record<SpotNo, string>> = { 1: 'steigt schräg nach außen an', 2: 'liegt an beiden Enden auf', 3: 'ist nur an einem Ende gehalten' }
  return {
    id: 'dt-namen', title: 'Unterseiten benennen', question: 'Wie heißen die drei Stellen, unter denen Luft ist?', choices: [],
    match: {
      rows: SPOTS.map((s): MatchRow => ({
        id: `stelle-${s}`, content: `Stelle ${s}`, spot: String(s), answer: `art-${s}`,
        traps: targets.filter((t) => t.id !== `art-${s}`).map((t) => rowTrap(t.id, 'kon-mis-dt-bruecke', s === 1 || t.id === 'art-1' ? ex('Achte darauf, ob die Unterseite schräg ansteigt oder waagerecht liegt.', 'Schräg oder waagerecht?') : undefined)),
      })),
      targets,
    },
    hint: 'Ist die Unterseite schräg oder waagerecht? Und an wie vielen Enden liegt sie auf?',
    explanation: ex(SPOTS.map((s) => `Stelle ${s} ${seen[s]}: ${SPOT_NAMES[s]}.`).join('\n'), SPOTS.map((s) => `Stelle ${s}: ${SPOT_NAMES[s]}.`).join('\n')),
    cards: [UEBERHANG], figure: testBodyId(b, mirror),
  }
}
const NEED = [{ id: 'stuetze', content: 'braucht eine Stütze' }, { id: 'frei', content: 'geht ohne Stütze' }]
export function needStep(b: TestBody, l: Limits, mirror: boolean, printer = 'diesem Drucker'): GuidedStep {
  const needs = spotNeeds(b, l)
  return {
    id: 'dt-noetig', title: 'Mit den Grenzen vergleichen', question: `Was braucht auf ${printer} eine Stütze?`, choices: [],
    match: {
      rows: SPOTS.map((s): MatchRow => ({ id: `stelle-${s}`, content: `Stelle ${s}: ${describe(b, s)}`, answer: needs[s] ? 'stuetze' : 'frei', traps: [needs[s] ? rowTrap('frei', MIS[s]) : rowTrap('stuetze', s === 1 ? 'kon-mis-dt-winkel' : 'kon-mis-dt-immer')] })),
      targets: NEED,
    },
    hint: 'Bei der Schräge ist die Grenze ein kleinster Winkel, bei Brücke und Auskragung eine größte Länge.',
    explanation: ex(SPOTS.map((s) => `Stelle ${s}: ${compare(b, l, s)}, also ${needs[s] ? 'mit' : 'ohne'} Stütze.`).join('\n'), SPOTS.map((s) => `Stelle ${s}: ${needs[s] ? 'mit' : 'ohne'} Stütze.`).join('\n')),
    cards: [UEBERHANG], figure: testBodyId(b, mirror),
  }
}

// ---------------------------------------------------------------- Vermeiden, drehen, stützen

export const AVOID_WHYS: readonly KonReason[] = [
  {
    id: 'reihenfolge', question: 'Ein Teil bräuchte Stützen. Was versuchst du zuerst?', correct: 'Die Form ändern, damit nichts mehr in der Luft hängt',
    wrong: [
      { content: 'Die Stützen setzen und nach dem Druck sauber abschleifen', mis: 'kon-mis-dt-stuetze' },
      { content: 'Das ganze Teil deutlich langsamer drucken lassen', mis: 'kon-mis-dt-abhilfe' },
      { content: 'Das Teil innen voll füllen, damit die Stellen halten', mis: 'kon-mis-dt-fuellung', why: ex('Die Füllung liegt innen und trägt nichts, was außen übersteht.', 'Die Füllung trägt nichts, was außen übersteht.') },
    ],
    hint: 'Stützen sind der letzte Ausweg. Was kommt davor?', explanation: ex('Erst die Form ändern, dann das Teil auf dem Bett drehen, und nur wenn beides nicht reicht, Stützen setzen.', 'Erst vermeiden, dann drehen, zuletzt stützen.'),
  },
  {
    id: 'flach', question: 'Was geschieht, wenn eine zu flache Schräge ohne Stütze gedruckt wird?', correct: 'Die äußeren Stränge haben zu wenig Halt und sacken ab',
    wrong: [
      { content: 'Die Schichten werden dort von selbst dünner als sonst', mis: 'kon-mis-dt-luft', why: ex('Die Dicke einer Schicht gibt der Drucker überall gleich vor. Überlege, worauf die äußeren Stränge liegen.', 'Worauf liegen die äußeren Stränge?') },
      { content: 'Die Schräge haftet zu stark am beheizten Druckbett', mis: 'kon-mis-dt-auflage', why: ex('Die Schräge berührt das Bett gar nicht. Überlege, worauf ihre äußeren Stränge liegen.', 'Die Schräge berührt das Bett gar nicht.') },
      { content: 'Die Fläche wird nur etwas glatter als eine steile Wand', mis: 'kon-mis-dt-luft', why: ex('Glatter wird sie nicht. Überlege, worauf die äußeren Stränge liegen.', 'Glatter wird sie nicht.') },
    ],
    hint: 'Wie weit steht bei einer flachen Schräge jede Schicht über die darunter hinaus?', explanation: ex('Je flacher die Schräge ist, desto weiter steht jede Schicht über. Der weiche Strang liegt dann fast ganz in der Luft und hängt durch.', 'Je flacher, desto weiter steht jede Schicht über.'),
  },
  {
    id: 'bruecke', question: 'Warum darf eine Brücke länger sein als eine Auskragung?', correct: 'Sie ist an beiden Enden gehalten, der Strang spannt sich',
    wrong: [
      { content: 'Sie wird mit dünneren Schichten gedruckt als eine Auskragung', mis: 'kon-mis-dt-bruecke', why: ex('Die Schichten sind überall gleich dick. Zähl lieber, wo der Strang aufliegt.', 'Die Schichten sind überall gleich dick.') },
      { content: 'Sie liegt immer tiefer und damit näher am warmen Druckbett', mis: 'kon-mis-dt-bruecke', why: ex('Beide können in jeder Höhe liegen. Zähl lieber, wo der Strang aufliegt.', 'Beide können in jeder Höhe liegen.') },
      { content: 'Sie wird innen voll gefüllt, eine Auskragung dagegen nicht', mis: 'kon-mis-dt-fuellung', why: ex('Um die Füllung geht es nicht, sondern um den ersten Strang über der Lücke.', 'Um die Füllung geht es nicht.') },
    ],
    hint: 'Stell dir den ersten Strang vor, der über die Lücke gelegt wird.', explanation: ex('Der erste Strang der Brücke klebt links und rechts fest und spannt sich wie ein Seil. Bei der Auskragung ist ein Ende frei und biegt sich nach unten.', 'Zwei Enden halten besser als eins.'),
  },
  {
    id: 'drucker', question: 'Ein Bekannter druckt auf seinem Gerät Brücken von 25 mm. Was heißt das für deinen Drucker?', correct: 'Nichts Sicheres, das zeigt erst ein eigener Prüfkörper',
    wrong: [
      { content: 'Auch deiner schafft 25 mm, denn der Kunststoff ist derselbe', mis: 'kon-mis-dt-grenze' },
      { content: 'Auch deiner schafft 25 mm, wenn du es eng genug tolerierst', mis: 'kon-mis-dt-genau', why: ex('Eine Zahl in der Zeichnung ändert nicht, was der Drucker kann.', 'Eine Zahl ändert nicht, was der Drucker kann.') },
      { content: 'Auskragungen schafft dein Drucker damit auch bis 25 mm', mis: 'kon-mis-dt-bruecke' },
    ],
    hint: 'Kühlung, Schichtdicke und Kunststoff sind überall anders.', explanation: ex('Die Grenzen hängen von Drucker, Kühlung, Kunststoff und Einstellung ab. Man druckt ein Prüfteil mit immer längeren Brücken und immer flacheren Schrägen und liest ab, was noch gelingt.', 'Grenzen misst man mit einem Prüfkörper für den eigenen Drucker.'),
  },
]
const whyStep = (rng: Rng, r: KonReason, focus?: string) => reasonStep(rng, r, { id: 'dt-warum', title: 'Warum?', cards: [r.id === 'reihenfolge' ? VERMEIDEN : UEBERHANG] }, focus)

// ---------------------------------------------------------------- Aufgaben am Prüfkörper

const BODIES = ['Ein Prüfkörper', 'Eine Halterung', 'Ein Gehäuseteil', 'Ein Ständer', 'Ein Adapter', 'Eine Abdeckung'] as const
const shape = (b: TestBody, l: Limits) => needing(b, l).join('')
// Körper und Grenzen, bis die Zahl der Stützen passt; einzeln gewürfelt träfe das zu selten zu
function drawCase(rng: Rng, limits: () => Limits | null, fits: (needs: number) => boolean): { limits: Limits; body: TestBody } | null {
  for (let i = 0; i < 25; i++) {
    const l = limits()
    const b = l && drawBody(rng, l)
    if (l && b && fits(needing(b, l).length)) return { limits: l, body: b }
  }
  return null
}

// Welche Stelle braucht nur auf dem zweiten Drucker eine Stütze?
export function secondStep(rng: Rng, b: TestBody, first: Limits, second: Limits, mirror: boolean, focus?: string): GuidedStep | null {
  const before = needing(b, first)
  const added = needing(b, second).filter((s) => !before.includes(s))
  if (added.length !== 1) return null
  const [right] = added
  const why = (s: SpotNo): Explanation => (needing(b, second).includes(s) ? ex('Diese Stelle brauchte schon auf Drucker A eine Stütze. Gesucht ist die, die neu dazukommt.', 'Die brauchte schon auf Drucker A eine Stütze.') : ex(`Vergleiche noch einmal mit Drucker B: ${s === 1 ? 'Ist die Schräge dort zu flach?' : 'Ist dieses Maß dort zu lang?'}`, 'Vergleiche noch einmal mit Drucker B.'))
  const wrong: KonWrong[] = SPOTS.filter((s) => s !== right).map((s) => ({ content: `Stelle ${s}: ${SPOT_NAMES[s]}`, mis: 'kon-mis-dt-grenze', why: why(s) }))
  wrong.push({ content: 'Keine, beide Drucker schaffen dasselbe', mis: 'kon-mis-dt-grenze' })
  return {
    id: 'dt-anderer', title: 'Auf dem anderen Drucker', question: `${limitsText(second, 'Drucker B')} Welche Stelle braucht dort zusätzlich eine Stütze?`,
    choices: konChoices(rng, { content: `Stelle ${right}: ${SPOT_NAMES[right]}` }, wrong, focus),
    hint: 'Geh nur die Stellen durch, die auf Drucker A ohne Stütze gingen.',
    explanation: ex(`Auf Drucker B gilt an Stelle ${right}: ${compare(b, second, right)}. Auf Drucker A ging es noch. Grenzen gelten nur für den Drucker, an dem man sie gemessen hat.`, `Auf Drucker B: ${compare(b, second, right)}.`),
    cards: [UEBERHANG], figure: testBodyId(b, mirror),
  }
}

const grenze: KonGenerator = {
  kind: 'dt-grenze',
  part: PART,
  weights: { 1: 7, 2: 6, 3: 7 },
  errors: ['kon-mis-dt-winkel', 'kon-mis-dt-luft', 'kon-mis-dt-bruecke', 'kon-mis-dt-immer', 'kon-mis-dt-stuetze', 'kon-mis-dt-abhilfe', 'kon-mis-dt-fuellung', 'kon-mis-dt-auflage', 'kon-mis-dt-grenze', 'kon-mis-dt-genau'],
  generate(level, rng, ref, focus) {
    const drawn = drawCase(rng, () => (level === 1 ? USUAL : drawLimits(rng)), (n) => n === 1 || n === 2)
    if (!drawn) return null
    const { limits, body } = drawn
    const needs = needing(body, limits)
    const mirror = rng.chance(0.5)
    const thing = rng.pick(BODIES)
    let second: Limits | null = null
    for (let i = 0; level === 3 && !second && i < 25; i++) {
      const l = drawLimits(rng, limits)
      if (l && secondStep(rng, body, limits, l, mirror)) second = l
    }
    const reason = rng.pick(AVOID_WHYS)
    const last = level === 1 ? needStep(body, limits, mirror) : level === 2 ? whyStep(rng, reason, focus) : second && secondStep(rng, body, limits, second, mirror, focus)
    if (!last) return null
    const steps = level === 1 ? [nameStep(body, mirror), last] : [needStep(body, limits, mirror, level === 3 ? 'Drucker A' : undefined), last]
    if (!showsFocus(steps, focus)) return null
    return {
      task: {
        ref, instruction: 'Unterseiten beurteilen',
        situation: `${thing} steht auf dem Druckbett. ${limitsText(limits, level === 3 ? 'Drucker A' : undefined)}`,
        steps, cards: [UEBERHANG], resultQuestion: level === 3 ? 'Auf Drucker A:' : 'Mit den nötigen Stützen:', resultText: `Stütze unter ${needs.map((s) => `Stelle ${s}`).join(' und ')}.`, resultFigure: testBodyId(body, mirror, limits),
      },
      form: `dt-grenze:${level}:${shape(body, limits)}:${mirror ? 'm' : '-'}${level === 1 ? BODIES.indexOf(thing) : level === 2 ? reason.id : second ? `${limits.angle < second.angle ? 'w' : ''}${limits.bridge > second.bridge ? 'b' : ''}${limits.lip > second.lip ? 'a' : ''}` : ''}`,
      substance: `dt-grenze-${BODIES.indexOf(thing)}`,
    }
  },
}

// ---------------------------------------------------------------- Stelle antippen und Zeichnung ändern

type Fix = { readonly correct: string; readonly wrong: readonly KonWrong[]; readonly why: Explanation }
export const FIXES: Readonly<Record<SpotNo, readonly Fix[]>> = {
  1: [
    {
      correct: 'Die Schräge steiler zeichnen, sodass sie weniger übersteht',
      wrong: [
        { content: 'Die Schräge noch flacher zeichnen, dann ist sie kürzer', mis: 'kon-mis-dt-winkel', why: ex('Flacher heißt, dass jede Schicht noch weiter über die darunter hinaussteht.', 'Dann steht jede Schicht noch weiter über.') },
        { content: 'Die Schräge lassen und an dieser Stelle langsamer drucken', mis: 'kon-mis-dt-abhilfe' },
        { content: 'Den Winkel in der Zeichnung auf ein Zehntel Grad tolerieren', mis: 'kon-mis-dt-genau', why: ex('Der Winkel bleibt dabei derselbe, nur mit einer Toleranz mehr.', 'Der Winkel bleibt dabei derselbe.') },
      ],
      why: ex('Je steiler die Schräge ist, desto weniger steht eine Schicht über die andere hinaus. Ab der Grenze des Druckers trägt sie sich selbst.', 'Je steiler, desto weniger steht jede Schicht über.'),
    },
  ],
  2: [
    {
      correct: 'Die Decke der Öffnung wie ein Dach schräg zulaufen lassen',
      wrong: [
        { content: 'Die Öffnung noch breiter machen, damit die Düse Platz hat', mis: 'kon-mis-dt-bruecke', why: ex('Dann muss der Strang noch weiter frei tragen.', 'Dann muss der Strang noch weiter frei tragen.') },
        { content: 'Die Decke doppelt so dick machen, dann hängt sie nicht durch', mis: 'kon-mis-dt-luft', why: ex('Auch bei einer dicken Decke liegt die erste Lage über leerem Raum.', 'Die erste Lage liegt trotzdem über leerem Raum.') },
        { content: 'Die Decke lassen und an dieser Stelle langsamer drucken', mis: 'kon-mis-dt-abhilfe' },
      ],
      why: ex('Ein schräges Dach schließt die Öffnung Schicht für Schicht, ohne dass ein Strang frei hängt. Auch eine schmalere Öffnung ginge.', 'Ein schräges Dach schließt die Öffnung Schicht für Schicht.'),
    },
  ],
  3: [
    {
      correct: 'Unter dem Rand eine Schräge zeichnen, die ihn abfängt',
      wrong: [
        { content: 'Den Rand etwas weiter herausziehen, damit er sich spannt', mis: 'kon-mis-dt-bruecke', why: ex('Spannen kann sich ein Strang nur, wenn beide Enden aufliegen. Hier ist eines frei.', 'Hier ist ein Ende frei.') },
        { content: 'Den Rand doppelt so dick machen, dann hängt er nicht mehr', mis: 'kon-mis-dt-luft', why: ex('Auch bei einem dicken Rand liegt die erste Lage über leerem Raum.', 'Die erste Lage liegt trotzdem über leerem Raum.') },
        { content: 'Den Rand lassen und innen mit mehr Füllung drucken', mis: 'kon-mis-dt-fuellung', why: ex('Die Füllung liegt innen. Dem Rand fehlt etwas darunter.', 'Die Füllung liegt innen.') },
      ],
      why: ex('Über einer steilen Schräge wächst der Rand Schicht für Schicht nach außen, jede liegt fast ganz auf der darunter. Auch ein kürzerer Rand ginge.', 'Über einer Schräge wächst der Rand Schicht für Schicht nach außen.'),
    },
  ],
}
export function tapStep(rng: Rng, b: TestBody, l: Limits, mirror: boolean, focus?: string): GuidedStep | null {
  const [right, ...more] = needing(b, l)
  if (!right || more.length > 0) return null
  const wrong: KonWrong[] = SPOTS.filter((s) => s !== right).map((s) => ({ content: `Stelle ${s}`, mis: s === 1 ? 'kon-mis-dt-winkel' : 'kon-mis-dt-immer' }))
  return {
    id: 'dt-antippen', title: 'Stelle finden', question: 'Welche Stelle gelingt nicht ohne Stütze?',
    choices: konChoices(rng, { content: `Stelle ${right}` }, wrong, focus).map((c) => ({ ...c, spot: c.content.slice(-1) })).sort((x, y) => x.content.localeCompare(y.content)),
    hint: 'Vergleiche jedes Maß im Bild mit der Grenze, die dazu gehört.',
    explanation: ex(`Stelle ${right}: ${compare(b, l, right)}. Die beiden anderen halten ihre Grenze ein.`, `Stelle ${right}: ${compare(b, l, right)}.`),
    cards: [UEBERHANG], figure: testBodyId(b, mirror),
  }
}
export function fixStep(rng: Rng, spot: SpotNo, focus?: string): GuidedStep {
  const f = rng.pick(FIXES[spot])
  return {
    id: 'dt-aendern', title: 'Zeichnung ändern', question: `Wie änderst du ${spot === 1 ? 'die Schräge' : spot === 2 ? 'die Öffnung' : 'den Rand'}, damit es ohne Stütze geht?`,
    choices: konChoices(rng, { content: f.correct }, f.wrong, focus), hint: 'Jede Schicht soll möglichst ganz auf der darunter liegen.', explanation: f.why, cards: [VERMEIDEN],
  }
}
const stuetze: KonGenerator = {
  kind: 'dt-stuetze',
  part: PART,
  weights: { 1: 6, 2: 7 },
  errors: ['kon-mis-dt-winkel', 'kon-mis-dt-immer', 'kon-mis-dt-abhilfe', 'kon-mis-dt-genau', 'kon-mis-dt-bruecke', 'kon-mis-dt-luft', 'kon-mis-dt-fuellung', 'kon-mis-dt-stuetze', 'kon-mis-dt-auflage', 'kon-mis-dt-grenze'],
  generate(level, rng, ref, focus) {
    const drawn = drawCase(rng, () => (level === 1 ? USUAL : drawLimits(rng)), (n) => n === 1)
    if (!drawn) return null
    const { limits, body } = drawn
    const mirror = rng.chance(0.5)
    const tap = tapStep(rng, body, limits, mirror, focus)
    if (!tap) return null
    const [right] = needing(body, limits)
    const reason = rng.pick(AVOID_WHYS)
    const steps = [tap, fixStep(rng, right, focus), ...(level === 1 ? [] : [whyStep(rng, reason, focus)])]
    if (!showsFocus(steps, focus)) return null
    const thing = rng.pick(BODIES)
    return {
      task: { ref, instruction: 'Stützen vermeiden', situation: `${thing} soll ohne Stützen gedruckt werden. ${limitsText(limits)}`, steps, cards: [UEBERHANG, VERMEIDEN], resultQuestion: 'Ohne Änderung bräuchte es hier eine Stütze:', resultText: `Stelle ${right}, ${SPOT_NAMES[right]}.`, resultFigure: testBodyId(body, mirror, limits) },
      form: `dt-stuetze:${level}:${right}:${mirror ? 'm' : '-'}:${level === 1 ? BODIES.indexOf(thing) : reason.id}`,
      substance: `dt-stuetze-${BODIES.indexOf(thing)}`,
    }
  },
}

// ---------------------------------------------------------------- Winkel rechnen

const tenth = (x: number) => rat(Math.round(x * 10), 10)
const RAD = Math.PI / 180
const angleOf = (h: number, w: number) => Math.atan2(h, w) / RAD
// von der Senkrechten auf das Druckbett umrechnen
export function convertStep(rng: Rng, beta: number, focus?: string): GuidedStep | null {
  return amountStep(rng, {
    id: 'dt-umrechnen', title: 'Winkel gegen das Druckbett', question: 'Welchen Winkel hat die Schräge gegen das Druckbett?', correct: rat(90 - beta), unit: 'grad',
    wrongs: [{ rule: 'kon-winkel-bezug', value: rat(beta) }, { rule: 'kon-winkel-gestreckt', value: rat(180 - beta) }, { rule: 'kon-winkel-plus', value: rat(90 + beta) }],
    hint: 'Druckbett und Senkrechte stehen im rechten Winkel zueinander. Die Schräge liegt dazwischen.',
    explanation: ex(`Beide Winkel ergänzen sich zu ${deg(90)}: $90^{\\circ} - ${beta}^{\\circ} = ${90 - beta}^{\\circ}$.`, `$90^{\\circ} - ${beta}^{\\circ} = ${90 - beta}^{\\circ}$`),
    cards: [WINKEL], figure: inclineAngleId(beta),
  }, focus)
}
export function inclineStep(rng: Rng, h: number, w: number, focus?: string): GuidedStep | null {
  const alpha = angleOf(h, w)
  return amountStep(rng, {
    id: 'dt-winkel', title: 'Winkel gegen das Druckbett', question: 'Welchen Winkel hat die Schräge gegen das Druckbett?', correct: tenth(alpha), unit: 'grad',
    wrongs: rng.shuffle([{ rule: 'kon-winkel-tausch', value: tenth(90 - alpha) }, { rule: 'kon-winkel-prozent', value: tenth((100 * h) / w) }, ...(h < w ? [{ rule: 'kon-winkel-sinus', value: tenth(Math.asin(h / w) / RAD) }] : [{ rule: 'kon-winkel-sinus', value: tenth(Math.asin(w / h) / RAD) }])]),
    hint: 'Zeichne das rechtwinklige Dreieck: Was liegt dem Winkel am Druckbett gegenüber, was liegt an ihm an?',
    explanation: ex(`Die Höhe liegt gegenüber, die Weite liegt an: $\\tan\\alpha = \\frac{${h}}{${w}}$, also $\\alpha \\approx ${numberTex(alpha, 1)}^{\\circ}$.`, `$\\alpha = \\arctan\\frac{${h}}{${w}} \\approx ${numberTex(alpha, 1)}^{\\circ}$`),
    cards: [WINKEL], figure: inclineId(h, w),
  }, focus)
}
// Urteil mit Begründung; other: der Winkel zur Senkrechten, den man leicht mit der Grenze vergleicht
export function judgeStep(rng: Rng, alpha: number, limit: number, focus?: string): GuidedStep {
  const other = 90 - alpha
  const text = (free: boolean, x: number) => `${free ? 'Ohne' : 'Mit'} Stütze, denn ${deg(x)} ist ${free ? 'mehr' : 'weniger'} als ${deg(limit)}`
  const free = alpha > limit
  const wrongs: KonWrong[] = [
    { content: text(other > limit, other), mis: 'kon-mis-dt-winkel' },
    { content: `${free ? 'Mit' : 'Ohne'} Stütze, denn ${deg(alpha)} ist ${free ? 'mehr' : 'weniger'} als ${deg(limit)}`, mis: free ? 'kon-mis-dt-immer' : 'kon-mis-dt-luft', why: ex('Der Vergleich stimmt, der Schluss nicht. Eine gerade Wand hat 90° und geht am leichtesten. Ist ein großer Winkel also gut oder schlecht?', 'Eine gerade Wand hat 90° und geht am leichtesten.') },
    { content: `${other > limit ? 'Mit' : 'Ohne'} Stütze, denn ${deg(other)} ist ${other > limit ? 'mehr' : 'weniger'} als ${deg(limit)}`, mis: 'kon-mis-dt-winkel' },
  ]
  return {
    id: 'dt-urteil', title: 'Mit oder ohne Stütze?', question: `Der Drucker schafft Schrägen ab ${deg(limit)} gegen das Druckbett ohne Stütze. Was gilt hier?`,
    choices: konChoices(rng, { content: text(free, alpha) }, wrongs, focus),
    hint: 'Nimm den Winkel gegen das Druckbett. Je steiler die Schräge ist, desto leichter gelingt sie.',
    explanation: ex(`Gegen das Druckbett sind es ${deg(alpha)}. Das ist ${free ? 'steiler' : 'flacher'} als die Grenze von ${deg(limit)}, die Schräge ${free ? 'trägt sich selbst' : 'braucht eine Stütze'}.`, `${deg(alpha)} ist ${free ? 'steiler' : 'flacher'} als ${deg(limit)}.`),
    cards: [WINKEL],
  }
}
const third = (x: number): Rational => rat(Math.round(x * 100), 100)
// wie hoch eine Schräge mindestens werden muss, damit sie w weit vorsteht und die Grenze einhält
export function riseStep(rng: Rng, w: number, limit: number, focus?: string): GuidedStep | null {
  const t = Math.tan(limit * RAD)
  return amountStep(rng, {
    id: 'dt-hoehe', title: 'Nötige Höhe', question: `Die Schräge soll weiter ${mm(w)} vorstehen, aber ohne Stütze gelingen. Wie hoch muss sie dafür mindestens werden?`, correct: third(w * t), unit: 'mm', show: (r) => withUnit(ratToNumber(r), 'mm', 1),
    wrongs: rng.shuffle([{ rule: 'kon-winkel-fest', value: third(w) }, { rule: 'kon-winkel-tausch', value: third(w / t) }, { rule: 'kon-winkel-sinus', value: third(w * Math.sin(limit * RAD)) }]),
    hint: `Die Weite bleibt gleich, der Winkel soll genau ${deg(limit)} werden. Welche Seite fehlt im Dreieck?`,
    explanation: ex(`$h = w \\cdot \\tan ${numberTex(limit)}^{\\circ} = ${w} \\cdot ${numberTex(t, 3)} \\approx ${numberTex(w * t, 1)}\\,\\text{mm}$. Höher geht immer, dann wird die Schräge nur steiler.`, `$h = ${w} \\cdot \\tan ${numberTex(limit)}^{\\circ} \\approx ${numberTex(w * t, 1)}\\,\\text{mm}$`),
    cards: [WINKEL],
  }, focus)
}

const PLACES = ['Ein Griff', 'Ein Trichter', 'Ein Lampenschirm', 'Ein Fuß', 'Ein Handyhalter', 'Eine Schale'] as const
const winkel: KonGenerator = {
  kind: 'dt-winkel',
  part: PART,
  weights: { 1: 5, 2: 6, 3: 8 },
  free: true,
  errors: ['kon-winkel-bezug', 'kon-winkel-gestreckt', 'kon-winkel-plus', 'kon-winkel-tausch', 'kon-winkel-prozent', 'kon-winkel-sinus', 'kon-winkel-fest', 'kon-mis-dt-winkel', 'kon-mis-dt-immer', 'kon-mis-dt-luft'],
  generate(level, rng, ref, focus) {
    const thing = rng.pick(PLACES)
    const limit = level === 1 ? 45 : rng.pick([35, 40, 50, 55])
    if (level === 1) {
      const beta = rng.int(12, 78)
      if (Math.abs(beta - 45) < 4) return null
      const steps = [convertStep(rng, beta, focus), judgeStep(rng, 90 - beta, limit, focus)]
      if (!complete(steps, focus)) return null
      return {
        task: { ref, instruction: 'Winkel einer Schräge', situation: `${thing} wird nach oben breiter. In der Zeichnung steht der Winkel zur Senkrechten: ${deg(beta)}.`, steps, cards: [WINKEL], resultQuestion: 'Gegen das Druckbett:', resultText: `${deg(90 - beta)}, ${90 - beta > limit ? 'ohne' : 'mit'} Stütze`, resultFigure: inclineAngleId(beta, true) },
        form: `dt-winkel:1:${beta < 45 ? 'steil' : 'flach'}:${PLACES.indexOf(thing)}`,
        substance: `dt-winkel-${PLACES.indexOf(thing)}`,
      }
    }
    const [h, w] = [rng.int(8, 45), rng.int(8, 45)]
    const alpha = Math.round(angleOf(h, w) * 10) / 10
    // beide Winkel mit klarem Abstand zur Grenze, damit das Urteil eindeutig ist
    if (Math.abs(alpha - limit) < 4 || Math.abs(90 - alpha - limit) < 4 || h === w || alpha < 15 || alpha > 75) return null
    if (level === 3 && alpha > limit) return null
    const steps = [inclineStep(rng, h, w, focus), judgeStep(rng, alpha, limit, focus), ...(level === 3 ? [riseStep(rng, w, limit, focus)] : [])]
    if (!complete(steps, focus)) return null
    return {
      task: {
        ref, instruction: 'Winkel einer Schräge', situation: `${thing} wird nach oben breiter: Auf ${mm(h)} Höhe steht die Schräge ${mm(w)} vor.`, steps, cards: [WINKEL],
        resultQuestion: 'Gegen das Druckbett:', resultText: `$\\alpha \\approx ${numberTex(alpha, 1)}^{\\circ}$, ${alpha > limit ? 'ohne' : 'mit'} Stütze`, resultFigure: inclineId(h, w, true),
      },
      form: `dt-winkel:${level}:${alpha > limit ? 'frei' : 'stuetze'}:${h > w ? 'hoch' : 'weit'}:${PLACES.indexOf(thing)}${level === 3 ? `:${limit}` : ''}`,
      substance: `dt-winkel-${PLACES.indexOf(thing)}`,
    }
  },
}

export const DT_UEBERHANG_GENERATORS: readonly KonGenerator[] = [grenze, stuetze, winkel]
