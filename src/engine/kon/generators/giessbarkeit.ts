import type { GuidedStep, MatchRow } from '../../guided/types.ts'
import type { Explanation } from '../../quiz/types.ts'
import type { Rng } from '../../random/rng.ts'
import { DEFECTS, type Defect, type PhaseId, SHRINK_PHASES, defectFigureId, phaseById, shrinkFigureId } from '../castDefects.ts'
import { type Casting, CASTINGS, type FeedingScene, type Riser, castingCavityId, castingNumbersId, castingPlayId, cavities, hotSpots, isFed, spotOfBlock, spotOfRiser, thickest } from '../feeding.ts'
import { CHANGES, type Change, type Pour, flowLength, spiralId, spiralPercent } from '../fluidity.ts'
import { type KonGenerator, type KonWrong, cap, ex, konChoices, rowTrap } from './shared.ts'

// Gießbarkeit (M15 Schritt 1b): Fließen (Gießspirale, fluidity.ts), Schwindung und Speisung (feeding.ts), Gussfehler (castDefects.ts).
// - spirale-…: Wie wirkt eine Änderung auf die Länge der Spirale? Umgekehrt: Was wurde geändert?
// - fliessen-einteilen: mehrere Änderungen auf einmal
// - zuletzt, lunker: im Schnitt antippen, was zuletzt fest wird bzw. wo ein Lunker entsteht, dann den Speiser versetzen
// - phasen: Schwindung in drei Phasen und was sie ausgleicht
// - fehlerbild, fehlerfall, massnahmen: Fehler erkennen → Ursache → Abhilfe in Fertigung und Konstruktion

const hasFocus = (steps: readonly GuidedStep[], focus?: string) =>
  !focus || steps.some((s) => s.choices.some((c) => c.errorRuleId === focus) || s.match?.rows.some((r) => r.traps.some((t) => t.errorRuleId === focus)))

// ---------------------------------------------------------------- Gießspirale

const MELTS = ['Aluminium', 'Gusseisen', 'Zink', 'Messing', 'Magnesium'] as const
const start = (rng: Rng): Pour => ({ pour: 'normal', mold: rng.pick(['sand', 'metall'] as const), warm: false, alloy: rng.pick(['eutektisch', 'breit'] as const), speed: 'langsam' })
// Änderung, die am ersten Guss wirklich etwas ändert
const usableFor = (p: Pour) => CHANGES.filter((c) => Math.abs(spiralPercent(c.apply(p)) - spiralPercent(p)) >= 6)
const longer = (c: Change, p: Pour) => flowLength(c.apply(p)) > flowLength(p)
const describe = (p: Pour) => `Form aus ${p.mold === 'sand' ? 'Sand' : 'Metall'}, Legierung mit ${p.alloy === 'breit' ? 'breitem' : 'sehr engem'} Erstarrungsbereich`

// falsche Begründung je Änderung und Richtung
const WRONG_REASON: Readonly<Record<Change['id'], { readonly same: string; readonly other: string }>> = {
  heisser: { same: 'heiße Schmelze ist schwerer und schiebt stärker', other: 'heiße Schmelze gibt schneller Wärme ab' },
  kaelter: { same: 'kalte Schmelze ist leichter als heiße', other: 'kalte Schmelze gibt weniger Wärme ab' },
  metallform: { same: 'Metall ist rauer als Sand', other: 'Metall ist glatter als Sand' },
  formwarm: { same: 'die warme Form ist weiter als die kalte', other: 'die warme Form bremst die Schmelze' },
  breit: { same: 'eine solche Legierung ist immer schwerer', other: 'eine solche Legierung bleibt länger dünnflüssig' },
  schneller: { same: 'schnelle Schmelze wird unterwegs heißer', other: 'schnelle Schmelze kühlt auch schneller ab' },
}
const RIGHT_REASON: Readonly<Record<Change['id'], string>> = {
  heisser: 'sie bleibt länger flüssig',
  kaelter: 'sie erstarrt früher',
  metallform: 'Metall nimmt die Wärme schneller auf',
  formwarm: 'die warme Form nimmt weniger Wärme auf',
  breit: 'frühe Kristalle bremsen den Strom',
  schneller: 'sie kommt weiter, bevor sie erstarrt',
}

const spiraleWirkung: KonGenerator = {
  kind: 'spirale-wirkung',
  part: 'fuellen',
  weights: { 1: 2, 2: 1 },
  errors: ['kon-mis-gw-heiss-kuerzer', 'kon-mis-gw-form-egal', 'kon-mis-gw-eutektisch'],
  generate(level, rng, ref, focus) {
    const p = start(rng)
    const melt = rng.pick(MELTS)
    const c = rng.pick(usableFor(p).filter((x) => level === 1 || !['heisser', 'kaelter'].includes(x.id) || rng.chance(0.3)))
    if (!c) return null
    const far = longer(c, p)
    const [good, bad] = far ? ['weiter', 'weniger weit'] : ['weniger weit', 'weiter']
    const say = (how: string, why: string) => `${cap(how)}, denn ${why}`
    const r = WRONG_REASON[c.id]
    const step: GuidedStep = {
      id: 'spirale-wirkung',
      title: 'Gießspirale',
      question: `Beim zweiten Guss ist eines anders: ${c.text}. Wie weit fließt die Schmelze nun?`,
      choices: konChoices(
        rng,
        { content: say(good, RIGHT_REASON[c.id]) },
        [
          { content: say(bad, r.other), mis: c.mis },
          { content: say(good, r.same), mis: c.mis, why: ex('Die Richtung stimmt, der Grund nicht. Überlege, was die Schmelze unterwegs zum Stehen bringt.', 'Die Richtung stimmt, der Grund nicht.') },
          { content: 'Gleich weit, daran ändert das nichts', mis: 'kon-mis-gw-form-egal', why: ex('Doch, eines von drei Dingen ändert sich: wie lange die Schmelze flüssig ist, wie schnell sie läuft oder was in ihr schwimmt.', 'Eines ändert sich: Zeit, Tempo oder Kristalle.') },
        ],
        focus,
      ),
      hint: 'Achte auf drei Dinge: Wie lange ist die Schmelze flüssig, wie schnell läuft sie, und schwimmen schon Kristalle darin?',
      explanation: ex(c.why, `${cap(RIGHT_REASON[c.id])}.`),
      cards: ['kon-fliessen'],
      figure: spiralId(spiralPercent(p)),
    }
    if (!hasFocus([step], focus)) return null
    return {
      task: {
        ref,
        instruction: 'Fließvermögen prüfen',
        situation: `Eine Gießerei gießt ${melt} in eine lange Rinne, die wie eine Spirale gewunden ist. Je weiter die Schmelze kommt, desto besser fließt sie. Erster Guss: ${describe(p)}.`,
        steps: [step],
        cards: ['kon-fliessen'],
        resultQuestion: 'Vorher und nachher:',
        resultText: `${c.text}: Die Schmelze fließt ${good}. ${c.why}`,
        resultFigure: spiralId(spiralPercent(p), spiralPercent(c.apply(p))),
      },
      form: `spirale-wirkung:${level}:${melt}:${p.mold}:${p.alloy}:${c.id}`,
      substance: `spirale-${c.id}`,
    }
  },
}

const spiraleUrsache: KonGenerator = {
  kind: 'spirale-ursache',
  part: 'fuellen',
  weights: { 2: 2, 3: 2 },
  errors: ['kon-mis-gw-heiss-kuerzer', 'kon-mis-gw-form-egal', 'kon-mis-gw-eutektisch', 'kon-mis-gw-heiss-besser'],
  generate(level, rng, ref, focus) {
    const p = start(rng)
    const melt = rng.pick(MELTS)
    const usable = usableFor(p)
    const shorter = usable.filter((c) => !longer(c, p))
    const longerOnes = usable.filter((c) => longer(c, p))
    // eine Änderung in die eine Richtung, drei in die andere
    const [right, wrongs] = longerOnes.length >= 3 && shorter.length >= 1 ? [rng.pick(shorter), rng.shuffle(longerOnes)] : [null, []]
    if (!right || wrongs.length < 3) return null
    const first: GuidedStep = {
      id: 'spirale-ursache',
      title: 'Was wurde geändert?',
      question: 'Links siehst du den ersten Guss, rechts den zweiten. Was war beim zweiten anders?',
      choices: konChoices(rng, { content: right.text }, wrongs.map((c): KonWrong => ({ content: c.text, mis: c.mis, why: ex(`Damit käme die Schmelze weiter: ${c.why} Vergleiche die beiden Spiralen.`, 'Damit käme die Schmelze weiter, nicht weniger weit.') })), focus),
      hint: 'Welche Spirale ist kürzer? Was lässt eine Schmelze früher erstarren?',
      explanation: ex(right.why, `${cap(RIGHT_REASON[right.id])}.`),
      cards: ['kon-fliessen'],
      figure: spiralId(spiralPercent(p), spiralPercent(right.apply(p))),
    }
    const steps: GuidedStep[] = [first]
    if (level === 3) steps.push(remedyStep(rng, p, right, focus), drawbackStep(rng, focus))
    if (steps.some((s) => s.choices.length < 4) || !hasFocus(steps, focus)) return null
    return {
      task: {
        ref,
        instruction: 'Fließvermögen prüfen',
        situation: `Eine Gießerei gießt ${melt} zweimal in die Gießspirale. Erster Guss: ${describe(p)}.`,
        steps,
        cards: ['kon-fliessen'],
        resultQuestion: 'Beim zweiten Guss:',
        resultText: `${right.text}. ${right.why}`,
        resultFigure: spiralId(spiralPercent(p), spiralPercent(right.apply(p))),
      },
      form: `spirale-ursache:${level}:${melt}:${p.mold}:${p.alloy}:${right.id}${level === 3 ? `:${steps[1].choices.map((c) => c.content.length).sort((a, b) => a - b).join('')}` : ''}`,
      substance: `spirale-${right.id}`,
    }
  },
}

// Eine dünne Wand wird nicht voll: Was hilft?
function remedyStep(rng: Rng, p: Pour, done: Change, focus?: string): GuidedStep {
  const good = rng.pick(CHANGES.filter((c) => ['formwarm', 'schneller'].includes(c.id)))
  const bad = rng.shuffle(CHANGES.filter((c) => !longer(c, p) && c.id !== done.id))
  const wrong: KonWrong[] = [
    ...bad.map((c): KonWrong => ({ content: c.text, mis: c.mis, why: ex(`Das verkürzt den Weg: ${c.why}`, 'Das verkürzt den Weg der Schmelze.') })),
    { content: 'Die Wand wird noch dünner gemacht', mis: 'kon-mis-gw-form-egal', why: ex('In einer dünneren Wand gibt die Schmelze ihre Wärme noch schneller ab.', 'Dünner heißt: Die Schmelze kühlt noch schneller ab.') },
    { content: 'Ein größerer Speiser kommt auf das Teil', mis: 'kon-mis-gw-heiss-besser', why: ex('Ein Speiser hilft gegen fehlenden Nachschub beim Erstarren. Hier kommt die Schmelze gar nicht erst an.', 'Hier kommt die Schmelze gar nicht erst an.') },
  ]
  return {
    id: 'abhilfe-fliessen',
    title: 'Was hilft?',
    question: 'Mit dem zweiten Guss wird eine dünne Wand nicht voll. Was hilft, ohne die Schmelze heißer zu machen?',
    choices: konChoices(rng, { content: good.text }, wrong, focus),
    hint: 'Die Schmelze muss am Ende der Wand ankommen, bevor sie fest wird.',
    explanation: ex(good.why, `${cap(RIGHT_REASON[good.id])}.`),
    cards: ['kon-fliessen'],
  }
}

function drawbackStep(rng: Rng, focus?: string): GuidedStep {
  const options = [
    { content: 'Die Schmelze nimmt mehr Gas auf', why: 'Heiße Schmelze löst mehr Gas. Beim Erstarren kommt es wieder heraus und bildet Poren.' },
    { content: 'Die Schmelze schrumpft bis zum kalten Teil stärker', why: 'Je heißer die Schmelze beim Eingießen ist, desto weiter muss sie abkühlen und desto stärker schrumpft sie. Es droht eher ein Lunker.' },
  ]
  const right = rng.pick(options)
  return {
    id: 'nachteil-heiss',
    title: 'Und heißer gießen?',
    question: 'Heißer zu gießen würde auch helfen. Welchen Nachteil hätte das?',
    choices: konChoices(
      rng,
      { content: right.content },
      [
        { content: 'Keinen, je heißer, desto besser wird das Teil', mis: 'kon-mis-gw-heiss-besser' },
        { content: 'Die Schmelze fließt dann weniger weit', mis: 'kon-mis-gw-heiss-kuerzer' },
        { content: 'Die Schmelze erstarrt dann schon im Einguss', mis: 'kon-mis-gw-heiss-kuerzer', why: ex('Früher fest wird eine Schmelze, wenn sie kälter ist. Such einen Nachteil, der mit der Hitze selbst zu tun hat.', 'Früher fest wird nur kältere Schmelze.') },
      ],
      focus,
    ),
    hint: 'Was macht heiße Schmelze mit der Luft und Feuchtigkeit um sie herum? Und wie weit muss sie abkühlen?',
    explanation: ex(right.why, `${right.content}.`),
    cards: ['kon-fliessen', 'kon-gussfehler'],
  }
}

const fliessenEinteilen: KonGenerator = {
  kind: 'fliessen-einteilen',
  part: 'fuellen',
  weights: { 1: 1, 2: 1, 3: 1 },
  errors: ['kon-mis-gw-heiss-kuerzer', 'kon-mis-gw-form-egal', 'kon-mis-gw-eutektisch', 'kon-mis-gw-fliessen-fuellen'],
  generate(level, rng, ref, focus) {
    const count = level === 1 ? 4 : 5
    const shown = rng.shuffle(FLOW_CLAIMS.filter((x) => level > 1 || x.effect !== 'gleich')).slice(0, count)
    const used = new Set(shown.map((x) => x.effect))
    if (used.size < (level === 1 ? 2 : 3) || [...used].some((e) => shown.filter((x) => x.effect === e).length > 3)) return null
    const targets = (['weiter', 'kuerzer', 'gleich'] as const).filter((e) => level > 1 || e !== 'gleich')
    const melt = rng.pick(MELTS)
    const rows: MatchRow[] = shown.map((x) => ({
      id: x.id,
      content: x.text,
      answer: x.effect,
      traps: targets.filter((t) => t !== x.effect).map((t) => rowTrap(t, x.mis, x.trap)),
    }))
    const step: GuidedStep = {
      id: 'fliessen',
      title: 'Was wirkt wie?',
      question: 'Wie ändert sich der Weg, den die Schmelze schafft? Ordne zu.',
      choices: [],
      match: { rows, targets: targets.map((t) => ({ id: t, content: { weiter: 'fließt weiter', kuerzer: 'fließt weniger weit', gleich: 'ändert daran nichts' }[t] })) },
      hint: 'Frag jedes Mal: Bleibt die Schmelze länger flüssig, läuft sie schneller, oder bremst sie etwas?',
      explanation: ex(shown.map((x) => `${x.text}: ${x.why}`).join('\n'), 'Länger flüssig oder schneller heißt weiter. Was bremst oder kühlt, verkürzt den Weg.'),
      cards: ['kon-fliessen'],
    }
    if (!hasFocus([step], focus)) return null
    return {
      task: {
        ref,
        instruction: `${melt} fließt durch eine dünne Wand`,
        steps: [step],
        cards: ['kon-fliessen'],
        resultQuestion: 'So wirkt es:',
        resultText: shown.map((x) => `${x.text}: ${{ weiter: 'fließt weiter', kuerzer: 'fließt weniger weit', gleich: 'ändert daran nichts' }[x.effect]}`).join('\n'),
      },
      form: `fliessen:${level}:${shown.map((x) => x.id).sort().join('-')}`,
      substance: `fliessen-${shown[0].id}`,
    }
  },
}
type FlowClaim = { readonly id: string; readonly text: string; readonly effect: 'weiter' | 'kuerzer' | 'gleich'; readonly why: string; readonly mis: string; readonly trap?: Explanation }
const change = (id: Change['id'], text: string, effect: 'weiter' | 'kuerzer'): FlowClaim => {
  const c = CHANGES.find((x) => x.id === id)!
  return { id, text, effect, why: c.why, mis: c.mis }
}
export const FLOW_CLAIMS: readonly FlowClaim[] = [
  change('heisser', 'heißer gießen', 'weiter'),
  change('kaelter', 'kälter gießen', 'kuerzer'),
  change('metallform', 'Form aus Metall statt aus Sand', 'kuerzer'),
  change('formwarm', 'Form vorwärmen', 'weiter'),
  change('breit', 'Legierung, die über einen breiten Temperaturbereich erstarrt', 'kuerzer'),
  change('schneller', 'Schmelze schneller einlaufen lassen', 'weiter'),
  { id: 'duennewand', text: 'Wand dünner machen', effect: 'kuerzer', why: 'Eine dünne Wand hat viel Oberfläche für wenig Schmelze. Die Wärme ist schnell weg.', mis: 'kon-mis-gw-form-egal', trap: ex('Vergleiche einen dünnen und einen dicken Strahl: Welcher kühlt in der Form schneller ab?', 'Was kühlt schneller ab: dünn oder dick?') },
  { id: 'oxid', text: 'Oxidhaut auf der Schmelze', effect: 'kuerzer', why: 'Die zähe Haut hält die Schmelze zurück wie ein Sack.', mis: 'kon-mis-gw-form-egal', trap: ex('Auf der Schmelze liegt dann eine feste, zähe Haut. Überlege, ob sie den Strom bremst oder nicht.', 'Eine zähe Haut liegt auf der Schmelze.') },
  { id: 'eutektikum', text: 'Legierung, die bei nur einer Temperatur erstarrt', effect: 'weiter', why: 'Bis kurz vor dem Festwerden schwimmen keine Kristalle in der Schmelze, sie bleibt dünnflüssig.', mis: 'kon-mis-gw-eutektisch' },
  { id: 'farbe', text: 'Teil später anders lackieren', effect: 'gleich', why: 'Beim Lackieren ist das Metall längst fest.', mis: 'kon-mis-gw-fliessen-fuellen', trap: ex('Beim Lackieren ist das Metall längst fest. Kann das noch etwas am Weg der Schmelze ändern?', 'Beim Lackieren ist das Metall längst fest.') },
  { id: 'loesen', text: 'Speiser nach dem Erkalten absägen', effect: 'gleich', why: 'Abgesägt wird am kalten Teil. Da fließt nichts mehr.', mis: 'kon-mis-gw-fliessen-fuellen', trap: ex('Achte auf den Zeitpunkt: Fließt nach dem Erkalten noch etwas?', 'Achte auf den Zeitpunkt.') },
]

// ---------------------------------------------------------------- Erstarren und Speisen

const scene = (casting: Casting, ...risers: readonly Riser[]): FeedingScene => ({ casting, risers })
const spotName = (n: string) => `Stelle ${n}`

const zuletzt: KonGenerator = {
  kind: 'zuletzt',
  part: 'speisung',
  weights: { 1: 1.5 },
  errors: ['kon-mis-gw-lunker-duenn', 'kon-mis-gw-schwund', 'kon-mis-gw-fehlerbild', 'kon-mis-gw-dicker-besser'],
  generate(level, rng, ref, focus) {
    const c = rng.pick(CASTINGS)
    const first = rng.chance(0.5)
    const heights = c.blocks.map((x) => x.height)
    const target = first ? thickest(c) : heights.indexOf(Math.min(...heights))
    // die dünnste Stelle muss eindeutig sein
    if (heights.filter((h) => h === heights[target]).length > 1) return null
    const s = scene(c)
    const step: GuidedStep = {
      id: 'zuletzt',
      title: 'Im Bild antippen',
      question: first ? 'Welche Stelle dieses Gussteils wird zuletzt fest?' : 'Welche Stelle dieses Gussteils wird zuerst fest?',
      choices: c.blocks.map((_, i) => {
        const base = { id: i === target ? 'richtig' : `stelle-${i + 1}`, content: spotName(spotOfBlock(i)), spot: spotOfBlock(i), correct: i === target }
        return i === target ? base : { ...base, errorRuleId: 'kon-mis-gw-lunker-duenn', whyWrong: ex('Vergleiche die Dicken: Aus einer dünnen Wand ist die Wärme schnell heraus, aus einer dicken dauert es lange.', 'Dünn kühlt schnell, dick kühlt langsam.') }
      }),
      hint: 'Wo steckt am meisten Wärme, und wie weit ist es bis zum kalten Sand?',
      explanation: ex(first ? `Stelle ${spotOfBlock(target)} ist am dicksten. Dort steckt am meisten Wärme, und der Weg nach außen ist am längsten.` : `Stelle ${spotOfBlock(target)} ist am dünnsten. Dort ist wenig Wärme, und sie ist schnell im Sand.`, first ? 'Die dickste Stelle wird zuletzt fest.' : 'Die dünnste Stelle wird zuerst fest.'),
      cards: ['kon-speisung'],
      figure: castingNumbersId(s),
    }
    const next: GuidedStep = {
      id: 'folge-dick',
      title: 'Was droht dort?',
      question: 'Welche Gefahr besteht an der Stelle, die zuletzt fest wird?',
      choices: konChoices(
        rng,
        { content: 'Ein Hohlraum, weil keine Schmelze mehr nachfließt' },
        [
          { content: 'Eine Beule, weil sich das Metall beim Erstarren ausdehnt', mis: 'kon-mis-gw-schwund' },
          { content: 'Eine Lücke, weil die Schmelze nicht bis dorthin kommt', mis: 'kon-mis-gw-fehlerbild', why: ex('Bis zu einer dicken Stelle kommt die Schmelze leicht. Gefährlich wird es dort erst später, beim Erstarren.', 'Eine dicke Stelle füllt sich leicht.') },
          { content: 'Keine, dicke Stellen sind immer am sichersten', mis: 'kon-mis-gw-dicker-besser' },
        ],
        focus,
      ),
      hint: 'Was macht das Metall beim Erstarren mit seinem Platzbedarf?',
      explanation: ex('Beim Erstarren braucht fast jedes Metall weniger Platz. Ringsum ist dann schon alles fest, also kann nichts nachfließen. In der Mitte bleibt ein Hohlraum, der Lunker.', 'Ringsum ist alles fest, es fehlt Nachschub: ein Lunker.'),
      cards: ['kon-speisung'],
    }
    const steps = [step, next]
    if (!hasFocus(steps, focus)) return null
    return {
      task: {
        ref,
        instruction: `Gussteil im Schnitt: ${c.name}`,
        steps,
        cards: ['kon-speisung'],
        resultQuestion: 'So erstarrt das Teil:',
        resultText: `Zuerst fest: die dünnen Stellen\nZuletzt fest: Stelle ${spotOfBlock(thickest(c))}, dort droht ein Lunker`,
        resultFigure: castingPlayId(s),
      },
      form: `zuletzt:${level}:${c.id}:${first ? 'l' : 'e'}`,
      substance: `teil-${c.id}`,
    }
  },
}

// Szenen mit genau einem Ergebnis: ein Lunker im Teil oder alles gespeist (dann sitzt er im Speiser)
export function feedingScenes(level: 1 | 2 | 3): FeedingScene[] {
  const out: FeedingScene[] = []
  for (const c of CASTINGS) {
    const at = c.blocks.map((_, i) => i)
    const hot = hotSpots(c)
    if (level === 1) out.push(...at.map((i) => scene(c, { at: i })))
    // dünner Speiser auf der dicken Stelle; bei zwei dicken Stellen auch ein guter und ein dünner
    if (level === 2) out.push(...at.map((i) => scene(c, { at: i })), ...hot.map((i) => scene(c, { at: i, thin: true })))
    if (level === 3 && hot.length > 1) out.push(...hot.flatMap((i) => [scene(c, { at: i }), ...hot.filter((j) => j !== i).map((j) => scene(c, ...[{ at: i }, { at: j, thin: true }].sort((x, y) => x.at - y.at)))]))
    if (level === 3) out.push(...at.map((i) => scene(c, { at: i })), ...hot.map((i) => scene(c, { at: i, thin: true })))
  }
  return out.filter((s) => cavities(s.casting, s.risers).length <= 1)
}

const lunker: KonGenerator = {
  kind: 'lunker',
  part: 'speisung',
  weights: { 1: 2, 2: 3, 3: 2.5 },
  errors: ['kon-mis-gw-lunker-duenn', 'kon-mis-gw-speiser-ort', 'kon-mis-gw-speiser-klein', 'kon-mis-gw-dicker-besser', 'kon-mis-gw-massnahme', 'kon-mis-gw-phasen'],
  generate(level, rng, ref, focus) {
    const lv = level as 1 | 2 | 3
    const s = rng.pick(feedingScenes(lv))
    const c = s.casting
    const holes = cavities(c, s.risers)
    const hole = holes[0]
    const inRiser = holes.length === 0
    const thinRiser = s.risers.find((r) => r.thin)
    // ohne Fehler im Teil nur ein Speiser, sonst wäre die Antwort nicht eindeutig
    if (inRiser && (s.risers.length > 1 || hotSpots(c).length > 1)) return null
    const right = inRiser ? spotOfRiser(s, 0) : spotOfBlock(hole)
    const spots = [...c.blocks.map((_, i) => spotOfBlock(i)), ...s.risers.map((_, k) => spotOfRiser(s, k))]
    const wrongFor = (spot: string): { mis: string; why: Explanation } => {
      const k = Number(spot) - 1 - c.blocks.length
      if (k >= 0) {
        if (s.risers[k].thin) return { mis: 'kon-mis-gw-speiser-klein', why: ex('Dann wäre das Teil dicht. Vergleiche aber die Dicke: Dieser Speiser ist dünn und deshalb früh fest. Wo fehlt danach Schmelze?', 'Dieser Speiser ist dünn und früh fest.') }
        return { mis: 'kon-mis-gw-speiser-ort', why: ex('Dann wäre das Teil dicht. Such eine dicke Stelle, die von diesem Speiser durch ein dünnes Stück getrennt ist.', 'Dann wäre das Teil dicht. Erreicht dieser Speiser jede dicke Stelle?') }
      }
      const i = Number(spot) - 1
      if (hotSpots(c).includes(i) && isFed(c, i, s.risers)) return { mis: 'kon-mis-gw-speiser-ort', why: ex('Diese Stelle ist dick, aber direkt am Speiser. Er liefert ihr Schmelze nach, bis sie fest ist.', 'Diese Stelle bekommt Schmelze aus dem Speiser.') }
      return { mis: 'kon-mis-gw-lunker-duenn', why: ex('Diese Stelle ist vor ihren dickeren Nachbarn fest und holt sich von dort Schmelze. Such, wo es zuletzt noch flüssig ist.', 'Diese Stelle ist vor ihren dickeren Nachbarn fest.') }
    }
    const where: GuidedStep = {
      id: 'lunker-ort',
      title: 'Lunker im Teil?',
      question: `Oben ${s.risers.length > 1 ? 'sitzen zwei Speiser' : 'sitzt ein Speiser'}. Wo im Gussteil entsteht ein Lunker? Bleibt es dicht, tippe auf ${s.risers.length > 1 ? 'einen Speiser' : 'den Speiser'}.`,
      choices: spots.map((spot) => {
        const base = { id: spot === right ? 'richtig' : `stelle-${spot}`, content: spotName(spot), spot, correct: spot === right }
        if (spot === right) return base
        const m = wrongFor(spot)
        return { ...base, errorRuleId: m.mis, whyWrong: m.why }
      }),
      hint: 'Dünne Stellen werden zuerst fest. Ist danach eine dicke Stelle vom Speiser abgeschnitten, oder kommt überall noch Schmelze an?',
      explanation: inRiser
        ? ex(`Alle Stellen sind mit dem Speiser verbunden, bis sie fest sind. Er ist am dicksten und erstarrt zuletzt. Der Hohlraum entsteht in ihm, und ihn sägt man ab.`, 'Der Speiser erstarrt zuletzt, also liegt der Hohlraum in ihm.')
        : ex(`Stelle ${right} ist dicker als ihre Nachbarn und wird nach ihnen fest. ${thinRiser && s.risers.some((r) => r.at === hole) ? 'Der dünne Speiser darüber ist dann schon erstarrt und liefert nichts mehr.' : 'Das dünne Stück zum Speiser ist dann schon fest, es kommt keine Schmelze mehr an.'}`, `Stelle ${right} ist zuletzt flüssig und bekommt keinen Nachschub.`),
      cards: ['kon-speisung'],
      figure: castingNumbersId(s),
    }
    const steps: GuidedStep[] = [where]
    if (level >= 2) steps.push(inRiser ? goodStep(rng, focus) : fixStep(rng, s, hole, focus))
    if (level === 3) steps.push(designStep(rng, focus))
    if (!hasFocus(steps, focus)) return null
    return {
      task: {
        ref,
        instruction: `Gussteil im Schnitt: ${c.name}`,
        steps,
        cards: ['kon-speisung'],
        resultQuestion: 'Nach dem Erstarren:',
        resultText: inRiser ? 'Der Lunker sitzt im Speiser, das Teil ist dicht.' : `Der Lunker sitzt an Stelle ${right}. Dort fehlte beim Erstarren Nachschub.`,
        resultFigure: level === 3 ? castingCavityId(s) : castingPlayId(s),
      },
      form: `lunker:${level}:${c.id}:${s.risers.map((r) => `${r.at}${r.thin ? 'd' : ''}`).join('-')}:${steps.slice(1).map((x) => x.id.slice(0, 4) + x.choices.map((ch) => ch.content.length % 7).sort().join('')).join(':')}`,
      substance: `teil-${c.id}`,
    }
  },
}

function goodStep(rng: Rng, focus?: string): GuidedStep {
  return {
    id: 'warum-gut',
    title: 'Warum ist das Teil dicht?',
    question: 'Warum bleibt hier das Gussteil selbst ohne Lunker?',
    choices: konChoices(
      rng,
      { content: 'Das Teil wird zum Speiser hin immer dicker, er wird zuletzt fest' },
      [
        { content: 'Der Speiser wird zuerst fest und hält das Teil in Form', mis: 'kon-mis-gw-speiser-klein', why: ex('Ein fester Speiser kann nichts nachliefern. In welcher Reihenfolge muss es also fest werden?', 'Ein fester Speiser liefert nichts mehr.') },
        { content: 'Der Platz des Speisers ist egal, er muss nur groß sein', mis: 'kon-mis-gw-speiser-ort' },
        { content: 'Der Speiser gleicht auch das Schrumpfen des kalten Teils aus', mis: 'kon-mis-gw-phasen' },
      ],
      focus,
    ),
    hint: 'In welcher Reihenfolge werden die Stellen fest?',
    explanation: ex('Erst werden die dünnen Stellen fest, dann die dicken, zuletzt der Speiser. So bleibt der Weg für den Nachschub bis zum Schluss offen. Das nennt man gelenkte Erstarrung.', 'Dünn, dick, Speiser: Der Weg bleibt bis zuletzt offen.'),
    cards: ['kon-speisung'],
  }
}

function fixStep(rng: Rng, s: FeedingScene, hole: number, focus?: string): GuidedStep {
  const c = s.casting
  const thinHere = s.risers.some((r) => r.at === hole && r.thin)
  const thinnest = c.blocks.map((_, i) => i).filter((i) => !hotSpots(c).includes(i)).sort((a, b) => c.blocks[a].height - c.blocks[b].height)[0]
  const right = thinHere ? `Den Speiser auf Stelle ${spotOfBlock(hole)} viel dicker machen` : `Einen großen Speiser auf Stelle ${spotOfBlock(hole)} setzen`
  return {
    id: 'speiser-versetzen',
    title: 'Was hilft in der Gießerei?',
    question: 'Was ändert die Gießerei am besten, damit dieser Lunker nicht mehr im Teil sitzt?',
    choices: konChoices(
      rng,
      { content: right },
      [
        { content: `Einen großen Speiser auf Stelle ${spotOfBlock(thinnest)} setzen`, mis: 'kon-mis-gw-speiser-ort', why: ex(`Stelle ${spotOfBlock(thinnest)} ist selbst dünn und früh fest. Danach kommt vom Speiser nichts mehr bei der dicken Stelle an.`, `Stelle ${spotOfBlock(thinnest)} ist selbst dünn und früh fest.`) },
        thinHere
          ? { content: `Den Speiser auf Stelle ${spotOfBlock(hole)} noch dünner machen`, mis: 'kon-mis-gw-speiser-klein' }
          : { content: `Einen dünnen Speiser auf Stelle ${spotOfBlock(hole)} setzen`, mis: 'kon-mis-gw-speiser-klein' },
        { content: `Stelle ${spotOfBlock(hole)} noch dicker machen`, mis: 'kon-mis-gw-dicker-besser' },
      ],
      focus,
    ),
    hint: 'Wohin muss Schmelze nachfließen, und wie lange muss der Speiser dafür flüssig bleiben?',
    explanation: ex(`An Stelle ${spotOfBlock(hole)} fehlt Nachschub. Ein Speiser direkt darüber, der dicker ist als die Stelle, bleibt länger flüssig und füllt den fehlenden Raum. Der Lunker sitzt dann in ihm.`, 'Der Speiser gehört auf die dicke Stelle und muss dicker sein als sie.'),
    cards: ['kon-speisung'],
    figure: castingCavityId(s),
  }
}

function designStep(rng: Rng, focus?: string): GuidedStep {
  const options = [
    { content: 'Dicke Stellen aussparen, sodass alle Wände ähnlich dick sind', why: 'Ohne Materialanhäufung gibt es keine Stelle, die viel später fest wird als ihre Umgebung.' },
    { content: 'Die Wände zum Speiser hin allmählich dicker werden lassen', why: 'Dann wird das Teil der Reihe nach zum Speiser hin fest, und der Weg für die Schmelze bleibt offen.' },
  ]
  const right = rng.pick(options)
  return {
    id: 'konstruktion',
    title: 'Und beim Konstruieren?',
    question: 'Was kann man schon auf der Zeichnung gegen Lunker tun?',
    choices: konChoices(
      rng,
      { content: right.content },
      [
        { content: 'Dicke Stellen noch verstärken, damit sie der Last beim Schrumpfen standhalten', mis: 'kon-mis-gw-dicker-besser' },
        { content: 'Einen größeren Speiser auf die Sandform setzen', mis: 'kon-mis-gw-massnahme', why: ex('Das hilft auch, ist aber Arbeit der Gießerei. Gefragt ist, was sich an der Gestalt des Teils ändern lässt.', 'Das ist Sache der Gießerei. Was ändert die Gestalt?') },
        { content: 'Das Modell um das Schwindmaß größer zeichnen', mis: 'kon-mis-gw-phasen', why: ex('Das Schwindmaß sorgt dafür, dass das kalte Teil die richtigen Maße hat. Einen Hohlraum im Inneren verhindert es nicht.', 'Das hilft bei den Maßen, nicht gegen Hohlräume.') },
      ],
      focus,
    ),
    hint: 'Welche Gestalt sorgt dafür, dass keine Stelle allein flüssig zurückbleibt?',
    explanation: ex(right.why, `${right.content}.`),
    cards: ['kon-speisung'],
  }
}

// ---------------------------------------------------------------- Drei Phasen der Schwindung

const HELPERS: Readonly<Record<PhaseId, string>> = {
  fluessig: 'Schmelze läuft aus Einguss und Speiser nach',
  erstarren: 'Nur der Speiser füllt noch nach, sonst entsteht ein Lunker',
  fest: 'Das Modell war um das Schwindmaß größer',
}
type PhaseClaim = { readonly id: string; readonly text: string; readonly phase: PhaseId }
const PHASE_CLAIMS: readonly PhaseClaim[] = [
  { id: 'hoch', text: 'Der Spiegel im Einguss sinkt, kein Kristall ist da', phase: 'fluessig' },
  { id: 'voll', text: 'Die Schmelze kühlt ab, ist aber noch ganz flüssig', phase: 'fluessig' },
  { id: 'kristalle', text: 'Kristalle wachsen von der Wand nach innen', phase: 'erstarren' },
  { id: 'lunker', text: 'In der dicken Nabe entsteht ein Hohlraum', phase: 'erstarren' },
  { id: 'speiser', text: 'Der Speiser gibt seine letzte Schmelze ab', phase: 'erstarren' },
  { id: 'mass', text: 'Das ganze Teil wird rund ein bis zwei Prozent kürzer', phase: 'fest' },
  { id: 'sand', text: 'Das feste Teil löst sich vom Sand und kühlt aus', phase: 'fest' },
  { id: 'modell', text: 'Jetzt zahlt sich aus, dass das Modell größer war', phase: 'fest' },
]
const PHASE_WHY: Readonly<Record<PhaseId, Explanation>> = {
  fluessig: ex('In dieser Phase ist noch alles flüssig. Passt das zu der Beobachtung?', 'Da ist noch alles flüssig. Passt das?'),
  erstarren: ex('In dieser Phase gibt es Schmelze und Kristalle zugleich. Passt das zu der Beobachtung?', 'Da gibt es Schmelze und Kristalle zugleich. Passt das?'),
  fest: ex('In dieser Phase ist keine Schmelze mehr da. Passt das zu der Beobachtung?', 'Da ist keine Schmelze mehr da. Passt das?'),
}

const phasen: KonGenerator = {
  kind: 'phasen',
  part: 'speisung',
  weights: { 1: 1, 2: 1 },
  errors: ['kon-mis-gw-phasen'],
  generate(level, rng, ref, focus) {
    const order = rng.shuffle(SHRINK_PHASES.map((p) => p.id))
    const names: GuidedStep = {
      id: 'phasen-bild',
      title: 'Abkühlen im Bild',
      question: 'Das Bild zeigt, wie viel Platz das Metall beim Abkühlen braucht. Welche Phase ist welche?',
      choices: [],
      match: {
        rows: order.map((id, i) => ({
          id: `stelle-${i + 1}`,
          content: `Stelle ${i + 1}`,
          spot: String(i + 1),
          answer: id,
          traps: order.filter((o) => o !== id).map((o) => rowTrap(o, 'kon-mis-gw-phasen', ex('Lies das Bild von der hohen zur niedrigen Temperatur: Erst ist alles flüssig, dann bilden sich Kristalle, zuletzt ist alles fest.', 'Heiß heißt flüssig, kalt heißt fest.'))),
        })),
        targets: SHRINK_PHASES.map((p) => ({ id: p.id, content: p.name })),
      },
      hint: 'Beginne bei der hohen Temperatur: Was ist das Metall dort?',
      explanation: ex(order.map((id, i) => `${i + 1}: ${phaseById(id).name}. ${phaseById(id).why}`).join('\n'), order.map((id, i) => `${i + 1}: ${phaseById(id).name}`).join(', ') + '.'),
      cards: ['kon-schwindung'],
      figure: shrinkFigureId(order),
    }
    const claims = rng.shuffle(SHRINK_PHASES.flatMap((p) => rng.shuffle(PHASE_CLAIMS.filter((x) => x.phase === p.id)).slice(0, p.id === 'erstarren' ? 2 : 1)))
    const match: GuidedStep = {
      id: 'phasen-zuordnen',
      title: 'Was geschieht wann?',
      question: 'In welcher Phase der Schwindung beobachtet man das? Ordne zu.',
      choices: [],
      match: { rows: claims.map((x) => ({ id: x.id, content: x.text, answer: x.phase, traps: SHRINK_PHASES.filter((p) => p.id !== x.phase).map((p) => rowTrap(p.id, 'kon-mis-gw-phasen', PHASE_WHY[p.id])) })), targets: SHRINK_PHASES.map((p) => ({ id: p.id, content: p.name })) },
      hint: 'Ist noch Schmelze da? Sind schon Kristalle da?',
      explanation: ex(SHRINK_PHASES.map((p) => `${p.name}: ${p.why}`).join('\n'), 'Flüssig, beim Erstarren, fest: Nur solange Schmelze da ist, kann etwas nachfließen.'),
      cards: ['kon-schwindung'],
    }
    const asked = rng.pick(SHRINK_PHASES)
    const help: GuidedStep = {
      id: 'ausgleich',
      title: 'Was gleicht das aus?',
      question: `${asked.told}. Was gleicht das Schrumpfen in dieser Phase aus?`,
      choices: konChoices(
        rng,
        { content: HELPERS[asked.id] },
        [
          ...SHRINK_PHASES.filter((p) => p !== asked).map((p): KonWrong => ({ content: HELPERS[p.id], mis: 'kon-mis-gw-phasen', why: PHASE_WHY[p.id] })),
          { content: 'Nichts, das Metall behält in dieser Phase seine Größe', mis: 'kon-mis-gw-phasen', why: ex('Fast jedes Metall schrumpft in allen drei Phasen, vom Eingießen bis zum kalten Teil.', 'Geschrumpft wird auch in dieser Phase.') },
        ],
        focus,
      ),
      hint: 'Kann in dieser Phase noch etwas nachfließen?',
      explanation: ex(asked.why, `${HELPERS[asked.id]}.`),
      cards: ['kon-schwindung'],
    }
    const steps = level === 1 ? (rng.chance(0.5) ? [names] : [match]) : [rng.chance(0.5) ? names : match, help]
    if (!hasFocus(steps, focus)) return null
    return {
      task: {
        ref,
        instruction: 'Metall schrumpft beim Abkühlen',
        steps,
        cards: ['kon-schwindung'],
        resultQuestion: 'Die drei Phasen:',
        resultText: SHRINK_PHASES.map((p) => `${p.name}: ${HELPERS[p.id]}`).join('\n'),
        resultFigure: shrinkFigureId(),
      },
      form: `phasen:${level}:${steps[0].id === 'phasen-bild' ? order.join('-') : claims.map((x) => x.id).sort().join('-')}${level === 2 ? `:${asked.id}` : ''}`,
      substance: `phasen-${steps[0].id}`,
    }
  },
}

// ---------------------------------------------------------------- Gussfehler

// Denkfehler, wenn jemand den Fehler d für other hält
export function defectMixup(d: Defect, other: Defect): { mis: string; why: Explanation } {
  const pair = (a: string, b: string) => (d.id === a && other.id === b) || (d.id === b && other.id === a)
  const why = ex(`Daran erkennt man den Fehler „${other.name}“: ${other.sign} Vergleiche das mit deiner Stelle.`, `${other.name}: ${other.sign}`)
  if (pair('lunker', 'gas')) return { mis: 'kon-mis-gw-lunker-pore', why }
  if (pair('warmriss', 'kaltlauf')) return { mis: 'kon-mis-gw-fehlerbild', why }
  if (other.id === 'warmriss') return { mis: 'kon-mis-gw-riss-kalt', why }
  return { mis: 'kon-mis-gw-fehlerbild', why }
}
const byName = (names: readonly string[]) => names.join('-')

function nameStep(rng: Rng, d: Defect, question: string, focus?: string, figure?: string): GuidedStep {
  return {
    id: 'fehler-name',
    title: 'Welcher Gussfehler?',
    question,
    choices: konChoices(rng, { content: d.name }, rng.shuffle(DEFECTS.filter((x) => x !== d)).sort((a, b) => Number(defectMixup(d, b).mis === 'kon-mis-gw-lunker-pore') - Number(defectMixup(d, a).mis === 'kon-mis-gw-lunker-pore')).map((x): KonWrong => ({ content: x.name, ...defectMixup(d, x) })), focus),
    hint: 'Fehlt Metall, ist es gerissen, oder steckt etwas darin? Und wie sieht der Rand aus?',
    explanation: ex(`${d.sign} ${d.causeWhy}`, `${d.name}: ${d.sign}`),
    cards: ['kon-gussfehler'],
    ...(figure ? { figure } : {}),
  }
}
function causeStep(rng: Rng, d: Defect, focus?: string): GuidedStep {
  return {
    id: 'ursache',
    title: 'Ursache',
    question: 'Wie ist dieser Fehler entstanden?',
    choices: konChoices(rng, { content: d.cause }, rng.shuffle(DEFECTS.filter((x) => x !== d)).map((x): KonWrong => ({ content: x.cause, mis: defectMixup(d, x).mis, why: ex(`So entsteht ein anderer Fehler: ${x.name}. ${x.sign}`, `So entsteht ein anderer Fehler: ${x.name}.`) })), focus),
    hint: 'Was muss beim Gießen oder Erstarren geschehen sein, damit es so aussieht?',
    explanation: ex(d.causeWhy, `${d.cause}.`),
    cards: ['kon-gussfehler'],
  }
}
// both: beide Abhilfen stehen nebeneinander auf einem Blatt (Klausur). Dann steht die andere hier nicht zur Wahl: Sie wäre die einzige
// Antwort in beiden Listen und damit verraten
export function helpStep(rng: Rng, d: Defect, where: 'make' | 'design', focus?: string, both = false): GuidedStep {
  const [good, other] = where === 'make' ? [d.make, d.design] : [d.design, d.make]
  const wrong: KonWrong[] = [
    ...(both ? [] : [{ content: other, mis: 'kon-mis-gw-massnahme', why: ex(where === 'make' ? 'Das hilft auch, ändert aber die Gestalt des Teils auf der Zeichnung. Gefragt ist, was die Gießerei tun kann.' : 'Das hilft auch, ist aber Arbeit der Gießerei. Gefragt ist, was sich an der Gestalt des Teils ändern lässt.', where === 'make' ? 'Das ändert die Zeichnung. Was tut die Gießerei?' : 'Das ist Arbeit der Gießerei. Was ändert die Gestalt?') }]),
    ...rng.shuffle(DEFECTS.filter((x) => x !== d && !(where === 'design' && x.also?.includes(d.id)))).map((x): KonWrong => ({ content: x[where], mis: 'kon-mis-gw-abhilfe', why: ex(`Das hilft gegen einen anderen Fehler: ${x.name}. ${where === 'make' ? x.makeWhy : x.designWhy}`, `Das hilft gegen: ${x.name}.`) })),
  ]
  return {
    id: where === 'make' ? 'fertigung' : 'gestalt',
    title: where === 'make' ? 'Abhilfe in der Gießerei' : 'Abhilfe beim Konstruieren',
    question: where === 'make' ? 'Was kann die Gießerei dagegen tun?' : 'Was kann man an der Gestalt des Teils ändern?',
    choices: konChoices(rng, { content: good }, wrong, focus),
    hint: 'Die Abhilfe muss an der Ursache ansetzen.',
    explanation: where === 'make' ? ex(d.makeWhy, `${d.make}.`) : ex(d.designWhy, `${d.design}.`),
    cards: ['kon-gussfehler'],
  }
}
const MIX_ERRORS = ['kon-mis-gw-lunker-pore', 'kon-mis-gw-riss-kalt', 'kon-mis-gw-fehlerbild']

const fehlerbild: KonGenerator = {
  kind: 'fehlerbild',
  part: 'fehler',
  weights: { 1: 2, 2: 1 },
  errors: [...MIX_ERRORS, 'kon-mis-gw-abhilfe', 'kon-mis-gw-massnahme'],
  generate(level, rng, ref, focus) {
    const d = rng.pick(DEFECTS)
    const toPicture = rng.chance(0.4)
    const others = rng.shuffle(DEFECTS.filter((x) => x !== d))
    const first: GuidedStep = toPicture
      ? {
          id: 'fehler-bild',
          title: 'Bild wählen',
          question: level === 1 ? `Welches Bild zeigt den Fehler „${d.name}“?` : `Welches Bild passt zu dieser Ursache? ${d.cause}.`,
          choices: konChoices(rng, { content: d.seen, figure: defectFigureId(d.id) }, others.map((x): KonWrong => ({ content: x.seen, figure: defectFigureId(x.id), ...defectMixup(d, x), why: ex(`Dieses Bild zeigt etwas anderes: ${x.name}. ${x.causeWhy}`, `Dieses Bild zeigt: ${x.name}.`) })), focus),
          hint: 'Achte auf die Gestalt: rund, zackig, gerissen oder nicht voll geworden?',
          explanation: ex(`${d.sign} ${d.causeWhy}`, `${d.name}: ${d.sign}`),
          cards: ['kon-gussfehler'],
        }
      : nameStep(rng, d, 'Welchen Gussfehler zeigt das Bild?', focus, defectFigureId(d.id))
    const steps = toPicture && level === 2 ? [first, helpStep(rng, d, 'make', focus)] : [first, causeStep(rng, d, focus)]
    if (!hasFocus(steps, focus)) return null
    const shown = first.choices.filter((c) => !c.correct).map((c) => DEFECTS.find((x) => x.name === c.content || x.seen === c.content)!.id)
    return {
      task: {
        ref,
        instruction: 'Gussfehler erkennen',
        steps,
        cards: ['kon-gussfehler'],
        resultQuestion: `${d.name}:`,
        resultText: `${d.sign}\nUrsache: ${d.cause}`,
        resultFigure: defectFigureId(d.id),
      },
      form: `fehlerbild:${level}:${toPicture ? 'b' : 'n'}:${d.id}:${byName(shown.sort())}`,
      substance: `fehler-${d.id}`,
    }
  },
}

const fehlerfall: KonGenerator = {
  kind: 'fehlerfall',
  part: 'fehler',
  weights: { 2: 1.5, 3: 3 },
  errors: [...MIX_ERRORS, 'kon-mis-gw-abhilfe', 'kon-mis-gw-massnahme'],
  generate(level, rng, ref, focus) {
    const d = rng.pick(DEFECTS)
    const story = rng.pick(d.stories)
    const steps = level === 2 ? [nameStep(rng, d, 'Welcher Gussfehler ist das?', focus), helpStep(rng, d, rng.chance(0.5) ? 'make' : 'design', focus)] : [nameStep(rng, d, 'Welcher Gussfehler ist das?', focus), causeStep(rng, d, focus), helpStep(rng, d, 'make', focus), helpStep(rng, d, 'design', focus)]
    if (!hasFocus(steps, focus)) return null
    const shown = steps[0].choices.filter((c) => !c.correct).map((c) => DEFECTS.find((x) => x.name === c.content)!.id)
    const last = steps.at(-1)!.choices.filter((c) => !c.correct).map((c) => DEFECTS.find((x) => x.make === c.content || x.design === c.content)!.id)
    return {
      task: {
        ref,
        instruction: 'Gussfehler aufklären',
        situation: `${story}.`,
        steps,
        cards: ['kon-gussfehler'],
        resultQuestion: `${d.name}:`,
        resultText: `Ursache: ${d.cause}\nGießerei: ${d.make}\nKonstruktion: ${d.design}`,
        resultFigure: defectFigureId(d.id),
      },
      form: `fehlerfall:${level}:${d.id}:${d.stories.indexOf(story)}:${byName(shown.sort())}:${steps.at(-1)!.id}${byName(last.sort())}`,
      substance: `fehler-${d.id}`,
    }
  },
}

const massnahmen: KonGenerator = {
  kind: 'massnahmen',
  part: 'fehler',
  weights: { 2: 1, 3: 1.5 },
  errors: ['kon-mis-gw-massnahme', 'kon-mis-gw-abhilfe'],
  generate(level, rng, ref, focus) {
    // Vertiefung: Gießerei oder Zeichnung; Klausurniveau: welcher Fehler wird damit verhindert?
    const byDefect = level === 3
    const chosen = rng.shuffle(DEFECTS).slice(0, byDefect ? 3 : 5)
    const list = byDefect ? rng.shuffle(chosen.flatMap((d) => [{ d, where: 'make' as const }, ...(chosen.some((x) => d.also?.includes(x.id)) ? [] : [{ d, where: 'design' as const }])])).slice(0, 5) : chosen.map((d, i) => ({ d, where: i % 2 === 0 ? ('make' as const) : ('design' as const) }))
    if (byDefect && new Set(list.map((x) => x.d)).size < 3) return null
    const rows: MatchRow[] = rng.shuffle(list).map(({ d, where }) => ({
      id: `${d.id}-${where}`,
      content: d[where],
      answer: byDefect ? d.id : where,
      traps: byDefect
        ? chosen.filter((x) => x !== d).map((x) => rowTrap(x.id, 'kon-mis-gw-abhilfe', ex(`Dieser Fehler hat eine andere Ursache: ${x.cause}. Ändert die Maßnahme daran etwas?`, `Ursache dort: ${x.cause}.`)))
        : [rowTrap(where === 'make' ? 'design' : 'make', 'kon-mis-gw-massnahme')],
    }))
    const step: GuidedStep = {
      id: 'massnahmen',
      title: byDefect ? 'Wogegen hilft das?' : 'Wer kann das tun?',
      question: byDefect ? 'Welchen Gussfehler verhindert die Maßnahme? Ordne zu.' : 'Ist das eine Maßnahme der Gießerei oder der Konstruktion? Ordne zu.',
      choices: [],
      match: { rows, targets: byDefect ? rng.shuffle(chosen).map((d) => ({ id: d.id, content: d.name })) : [{ id: 'make', content: 'Gießerei' }, { id: 'design', content: 'Konstruktion' }] },
      hint: byDefect ? 'Überlege zuerst, wie jeder der drei Fehler entsteht.' : 'Ändert sich die Gestalt des Teils, oder arbeitet die Gießerei anders?',
      explanation: ex(list.map(({ d, where }) => `${d[where]}: ${byDefect ? `gegen ${d.name}` : where === 'make' ? 'Gießerei' : 'Konstruktion'}. ${where === 'make' ? d.makeWhy : d.designWhy}`).join('\n'), byDefect ? 'Jede Maßnahme setzt an einer Ursache an.' : 'Gießerei: Schmelze, Form, Speiser. Konstruktion: Gestalt des Teils.'),
      cards: ['kon-gussfehler'],
    }
    if (!hasFocus([step], focus)) return null
    return {
      task: {
        ref,
        instruction: 'Maßnahmen gegen Gussfehler',
        steps: [step],
        cards: ['kon-gussfehler'],
        resultQuestion: 'Die Maßnahmen:',
        resultText: list.map(({ d, where }) => `${d[where]}: ${byDefect ? d.name : where === 'make' ? 'Gießerei' : 'Konstruktion'}`).join('\n'),
      },
      form: `massnahmen:${level}:${list.map(({ d, where }) => `${d.id}${where[0]}`).sort().join('-')}`,
      substance: `massnahmen-${list[0].d.id}`,
    }
  },
}

export const GIESSBARKEIT_GENERATORS: readonly KonGenerator[] = [spiraleWirkung, spiraleUrsache, fliessenEinteilen, zuletzt, lunker, phasen, fehlerbild, fehlerfall, massnahmen]
