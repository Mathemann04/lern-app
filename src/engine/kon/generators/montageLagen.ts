import type { GuidedStep } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import {
  type Hole, LAGEN, MARK_RULE, type Mark, PATTERNS, type PatternId, type Plate, VERDICT_NAME, type Verdict, allowsAllRight, countPoses, differentLooks, fits, fittingPoses, holesOf, isRight, isSafe, judgeHoles, patternById, plateCode, plateOf, verdictOf,
} from '../assembly.ts'
import { ALL_POSES, plateGameId, plateId, posesId, shiftId } from '../assemblyFigures.ts'
import { showsFocus } from './kostenShared.ts'
import { type CountWrong, countStep } from './montageShared.ts'
import { type KonGenerator, type KonWrong, cap, ex, konChoices, rowTrap } from './shared.ts'

// Poka Yoke an der Platte (M15 Schritt 3a), Unterthema „Poka Yoke“:
// - lagen-urteil: vier Lagen beurteilen (richtig, passt falsch, passt nicht)
// - lagen-antippen: die gefährliche Lage im Bild antippen, Vertiefung dazu warum
// - lagen-zaehlen: passende und falsche Lagen zählen, Klausurniveau dazu die Empfehlung (auch frei)
// - bohrbild-wahl: das Bohrbild finden, das jede richtige Lage zulässt und keine falsche
// - bohrung-versetzen: welche Änderung hilft, und was kostet sie?

const CARDS = ['kon-poka-yoke', 'kon-lagen']

// Wo die Platte vorkommt und warum ihre Lage zählt; name ohne Artikel
type Use = { readonly id: string; readonly name: string; readonly text: string }
const USES: Readonly<Record<Mark, readonly Use[]>> = {
  pfeil: [
    { id: 'klappe', name: 'Deckel eines Ventils', text: 'Der Pfeil auf dem Deckel eines Ventils zeigt, wohin das Wasser fließt.' },
    { id: 'sensor', name: 'Halteplatte eines Sensors', text: 'Auf der Halteplatte eines Sensors zeigt ein Pfeil, wo der Sensor hinschaut.' },
    { id: 'filter', name: 'Deckel eines Filters', text: 'Der Deckel eines Filters trägt einen Pfeil für die Richtung der Luft.' },
    { id: 'waage', name: 'Messplatte einer Waage', text: 'Die Messplatte einer Waage misst nur richtig, wenn ihr Pfeil nach oben zeigt.' },
  ],
  seite: [
    { id: 'dichtplatte', name: 'Dichtplatte', text: 'Eine Dichtplatte ist nur auf einer Seite mit Gummi beschichtet.' },
    { id: 'hitze', name: 'Hitzeschild', text: 'Ein Hitzeschild ist nur auf einer Seite mit einer Schutzschicht versehen.' },
    { id: 'gleit', name: 'Gleitplatte', text: 'Eine Gleitplatte ist nur auf einer Seite mit einer Gleitschicht belegt.' },
  ],
  oben: [
    { id: 'kabel', name: 'Abdeckblech mit Kabelausschnitt', text: 'Ein Abdeckblech hat am Rand eine Aussparung für ein Kabel.' },
    { id: 'oel', name: 'Blech vor einem Ölstutzen', text: 'Ein Blech hat am Rand eine Aussparung für einen Ölstutzen.' },
    { id: 'griff', name: 'Blende mit Griffmulde', text: 'Eine Blende hat am Rand eine Aussparung zum Hineingreifen.' },
  ],
  egal: [
    { id: 'blind', name: 'Blindplatte', text: 'Eine glatte Blindplatte verschließt eine Öffnung im Gehäuse.' },
    { id: 'zwischen', name: 'Zwischenplatte', text: 'Eine glatte Zwischenplatte gleicht einen Abstand aus.' },
    { id: 'gewicht', name: 'Ausgleichsgewicht', text: 'Eine glatte Platte dient als Ausgleichsgewicht.' },
  ],
}
const COLLAR = ' Hinten hat die Platte einen Bund, der in das Gehäuse greift. Mit der Rückseite nach vorn liegt sie deshalb nie an.'
const situationOf = (use: Use, plate: Plate) => `${use.text} ${MARK_RULE[plate.mark]}${plate.collar ? COLLAR : ''}`

// ohne Pfeil sehen manche Lagen gleich aus; beim Zählen gelten sie trotzdem als verschiedene
const EACH = ' Zähle jede Lage einzeln, auch wenn man sie der Platte nicht ansieht.'

const SQUARE = PATTERNS.filter((p) => !p.round).map((p) => p.id)
const pickPlate = (rng: Rng, ids: readonly PatternId[], marks: readonly Mark[], collar = 0): Plate => plateOf(rng.pick(ids), rng.pick(marks), rng.int(0, 7), rng.chance(collar))
const substanceOf = (plate: Plate) => `platte-${plate.pattern.id}`

const whyRight = (mark: Mark) => (mark === 'seite' ? 'die Beschichtung liegt hinten' : mark === 'oben' ? 'die Aussparung ist oben' : mark === 'egal' ? 'bei dieser Platte ist jede Lage richtig' : 'der Pfeil zeigt nach oben, und die Vorderseite ist vorn')
const whyWrong = (plate: Plate, lage: number) => {
  const { turn, back } = LAGEN[lage]
  if (plate.mark === 'seite') return 'die Beschichtung liegt vorn'
  if (plate.mark === 'oben') return 'die Aussparung ist nicht oben'
  return back ? (turn === 0 ? 'die Rückseite ist vorn' : 'die Rückseite ist vorn, und der Pfeil zeigt nicht nach oben') : 'der Pfeil zeigt nicht nach oben'
}
const lageText = (plate: Plate, lage: number, n: number) => {
  const v = verdictOf(plate, LAGEN[lage])
  return `Lage ${n}: ${VERDICT_NAME[v]}${v === 'nicht' ? ', nicht jede Bohrung liegt über einem Gewinde' : `, ${v === 'richtig' ? whyRight(plate.mark) : whyWrong(plate, lage)}`}.`
}

// ---------------------------------------------------------------- Vier Lagen beurteilen

const VERDICTS: readonly Verdict[] = ['richtig', 'falsch', 'nicht']
const urteilTrap = (plate: Plate, lage: number, is: Verdict, said: Verdict) => {
  const { back, turn } = LAGEN[lage]
  if (is === 'nicht') return said === 'falsch' ? rowTrap(said, 'kon-mis-mo-passt-nicht', ex('Geh die Bohrungen einzeln durch: Liegt wirklich jede über einem Gewinde, auch in der Größe?', 'Liegt wirklich jede Bohrung über einem Gewinde?')) : rowTrap(said, 'kon-lagen-alle')
  if (said === 'nicht') return rowTrap(said, is === 'falsch' && plate.pattern.base !== plate.pattern.id ? 'kon-mis-mo-versetzt' : 'kon-lagen-eine', ex('Vergleiche Bohrung für Bohrung mit den Gewinden. Liegt wirklich eine daneben?', 'Liegt wirklich eine Bohrung neben ihrem Gewinde?'))
  if (is === 'richtig') return rowTrap(said, 'kon-lagen-merkmal')
  return rowTrap(said, back && turn === 0 ? 'kon-mis-mo-wenden' : 'kon-mis-mo-passt-richtig')
}

const urteil: KonGenerator = {
  kind: 'lagen-urteil',
  part: 'pokayoke',
  weights: { 1: 4, 2: 3 },
  errors: ['kon-mis-mo-passt-nicht', 'kon-lagen-alle', 'kon-mis-mo-versetzt', 'kon-lagen-eine', 'kon-lagen-merkmal', 'kon-mis-mo-wenden', 'kon-mis-mo-passt-richtig'],
  generate(level, rng, ref, focus) {
    const plate = level === 1 ? pickPlate(rng, ['rechteck', 'zwei', 'quadrat'], ['pfeil', 'seite']) : pickPlate(rng, ['schraeg', 'trapez', 'gross', 'rechteck', 'seitlich'], ['pfeil', 'oben', 'seite'])
    const use = rng.pick(USES[plate.mark])
    const by = (v: Verdict) => rng.shuffle(ALL_POSES.filter((l) => verdictOf(plate, LAGEN[l]) === v))
    const first = VERDICTS.flatMap((v) => by(v).slice(0, 1))
    // jede Ansicht nur einmal, sonst zeigten zwei Nummern dasselbe Bild
    const poses = rng.shuffle(differentLooks(plate, [...first, ...rng.shuffle(ALL_POSES.filter((l) => !first.includes(l)))]).slice(0, 4))
    if (poses.length < 4 || new Set(poses.map((l) => verdictOf(plate, LAGEN[l]))).size < 2) return null
    const step: GuidedStep = {
      id: 'lagen-urteil',
      title: 'Lagen beurteilen',
      question: 'Lässt sich die Platte in dieser Lage anschrauben, und sitzt sie dann richtig?',
      choices: [],
      match: {
        rows: poses.map((l, i) => {
          const answer = verdictOf(plate, LAGEN[l])
          return { id: `lage-${i + 1}`, content: `Lage ${i + 1}`, spot: String(i + 1), answer, traps: VERDICTS.filter((v) => v !== answer).map((v) => urteilTrap(plate, l, answer, v)) }
        }),
        targets: VERDICTS.map((v) => ({ id: v, content: VERDICT_NAME[v] })),
      },
      hint: 'Zwei Fragen der Reihe nach: Liegt jede Bohrung über einem gestrichelten Gewinde? Und stimmt dann auch das Merkmal der Platte?',
      explanation: { detailed: poses.map((l, i) => lageText(plate, l, i + 1)).join('\n'), short: poses.map((l, i) => `${i + 1}: ${VERDICT_NAME[verdictOf(plate, LAGEN[l])]}`).join(', ') + '.' },
      cards: CARDS,
      figure: posesId(plate, poses),
    }
    if (!showsFocus([step], focus)) return null
    return {
      task: {
        ref,
        instruction: 'Platte in vier Lagen',
        situation: situationOf(use, plate),
        steps: [step],
        cards: CARDS,
        resultQuestion: 'So sind die vier Lagen zu beurteilen:',
        resultText: poses.map((l, i) => `Lage ${i + 1}: ${VERDICT_NAME[verdictOf(plate, LAGEN[l])]}`).join('\n'),
        resultFigure: posesId(plate, poses, true),
      },
      form: `lagen-urteil:${level}:${plateCode(plate)}:${use.id}:${poses.join('')}`,
      substance: substanceOf(plate),
    }
  },
}

// ---------------------------------------------------------------- Die gefährliche Lage antippen

const antippen: KonGenerator = {
  kind: 'lagen-antippen',
  part: 'pokayoke',
  weights: { 1: 3, 2: 3 },
  errors: ['kon-lagen-merkmal', 'kon-mis-mo-passt-nicht', 'kon-mis-mo-passt-richtig', 'kon-mis-mo-beschriften', 'kon-mis-mo-sorgfalt'],
  generate(level, rng, ref, focus) {
    const plate = level === 1 ? pickPlate(rng, ['rechteck', 'zwei'], ['pfeil', 'seite', 'oben']) : pickPlate(rng, ['schraeg', 'trapez', 'gross', 'rechteck'], ['pfeil', 'seite', 'oben'])
    const use = rng.pick(USES[plate.mark])
    const of = (v: Verdict) => rng.shuffle(ALL_POSES.filter((l) => verdictOf(plate, LAGEN[l]) === v))
    const [bad, right, not] = [of('falsch'), differentLooks(plate, of('richtig')), differentLooks(plate, of('nicht'))]
    if (bad.length === 0 || right.length === 0 || not.length < 2) return null
    const poses = rng.shuffle([bad[0], right[0], ...not.slice(0, level === 1 ? 2 : 3), ...(level === 2 ? right.slice(1, 2) : [])])
    const at = poses.indexOf(bad[0]) + 1
    const tap: GuidedStep = {
      id: 'lagen-antippen',
      title: 'Gefährliche Lage',
      question: 'In welcher Lage lässt sich die Platte anschrauben, obwohl sie falsch sitzt?',
      choices: poses.map((l, i) => {
        const base = { id: l === bad[0] ? 'richtig' : `lage-${i + 1}`, content: `Lage ${i + 1}`, spot: String(i + 1), correct: l === bad[0] }
        if (l === bad[0]) return base
        return verdictOf(plate, LAGEN[l]) === 'richtig'
          ? { ...base, errorRuleId: 'kon-lagen-merkmal', whyWrong: ex('Diese Lage ist die gewünschte: Bohrungen und Merkmal stimmen. Gesucht ist eine, in der nur die Bohrungen stimmen.', 'Hier stimmt auch das Merkmal der Platte.') }
          : { ...base, errorRuleId: 'kon-mis-mo-passt-nicht', whyWrong: ex('Hier liegt mindestens eine Bohrung neben ihrem Gewinde. Wer das versucht, merkt es sofort.', 'Hier liegt eine Bohrung neben ihrem Gewinde.') }
      }),
      hint: 'Suche zuerst alle Lagen, in denen jede Bohrung über einem Gewinde liegt. Prüfe erst dann das Merkmal.',
      explanation: ex(`Alle Bohrungen liegen über den Gewinden, aber ${whyWrong(plate, bad[0])}.`, `In Lage ${at} greifen alle Schrauben, aber ${whyWrong(plate, bad[0])}.`),
      cards: CARDS,
      figure: posesId(plate, poses),
    }
    const reason: GuidedStep = {
      id: 'lagen-gefahr',
      title: 'Warum gefährlich?',
      question: `Warum ist gerade Lage ${at} gefährlich?`,
      choices: konChoices(
        rng,
        { content: rng.pick(['Alle Schrauben greifen, beim Anschrauben fällt nichts auf', 'Beim Anschrauben spürt niemand einen Unterschied']) },
        rng.shuffle<KonWrong>([
          { content: 'Mindestens eine Schraube findet hier kein Gewinde', mis: 'kon-mis-mo-passt-nicht', why: ex('Schau dir die Kreise in dieser Lage noch einmal an: Fehlt irgendwo ein Gewinde?', 'Fehlt in dieser Lage irgendwo ein Gewinde?') },
          { content: 'Gar nicht, denn was sich anschrauben lässt, sitzt richtig', mis: 'kon-mis-mo-passt-richtig' },
          { content: 'Gar nicht, solange auf der Platte ein Aufkleber klebt', mis: 'kon-mis-mo-beschriften' },
          { content: 'Nur unaufmerksame Leute bauen sie so ein', mis: 'kon-mis-mo-sorgfalt' },
        ]),
        focus,
      ),
      hint: 'Stell dir vor, du schraubst die Platte in dieser Lage fest. Was merkst du?',
      explanation: ex('Passt eine Lage gar nicht, dreht man das Teil sofort um. Passt sie, obwohl sie falsch ist, merkt man den Fehler erst viel später, vielleicht erst beim Kunden.', 'Was nicht passt, fällt sofort auf. Was falsch passt, erst später.'),
      cards: ['kon-poka-yoke', 'kon-fehlerkette'],
    }
    const steps = level === 1 ? [tap] : [tap, reason]
    if (!showsFocus(steps, focus)) return null
    return {
      task: {
        ref,
        instruction: 'Welche Lage ist gefährlich?',
        situation: situationOf(use, plate),
        steps,
        cards: CARDS,
        resultQuestion: 'Die gefährliche Lage:',
        resultText: `Lage ${at}: Alle Schrauben greifen, aber ${whyWrong(plate, bad[0])}.`,
        resultFigure: posesId(plate, poses, true),
      },
      form: `lagen-antippen:${level}:${plateCode(plate)}:${use.id}:${poses.join('')}`,
      substance: substanceOf(plate),
    }
  },
}

// ---------------------------------------------------------------- Lagen zählen

const basePlate = (plate: Plate): Plate => ({ ...plate, pattern: patternById(plate.pattern.base)! })
const isIrregular = (plate: Plate) => plate.pattern.base !== plate.pattern.id
const LAGEN_TOTAL = 8

function fitStep(rng: Rng, plate: Plate, focus?: string): GuidedStep | null {
  const c = countPoses(plate)
  const base = countPoses(basePlate(plate))
  const irregular = plate.pattern.base !== plate.pattern.id
  const flipOnly = fittingPoses(holesOf(plate), !plate.collar).filter((p) => p.turn === 0).length
  const wrongs: CountWrong[] = [
    ...(plate.collar ? [{ rule: 'kon-lagen-alle', value: countPoses({ ...plate, collar: false }).fit, why: ex('Lies noch einmal, was hinten an der Platte sitzt. Liegt sie dann auch gewendet flach an?', 'Was sitzt hinten an der Platte?') }] : [{ rule: 'kon-lagen-wenden', value: c.turned }]),
    ...(irregular ? [{ rule: 'kon-lagen-alle', value: base.fit }, { rule: 'kon-lagen-alle', value: base.turned }, { rule: 'kon-lagen-alle', value: 2 }] : []),
    { rule: 'kon-lagen-drehen', value: flipOnly },
    { rule: 'kon-lagen-eine', value: 1 },
    ...(plate.pattern.round ? [] : [{ rule: 'kon-lagen-alle', value: LAGEN_TOTAL }]),
  ]
  const parts = plate.collar ? `Wenden geht wegen des Bunds nicht. Durch Drehen passt die Platte in ${c.turned === 1 ? 'einer Lage' : `$${c.turned}$ Lagen`}.` : `Mit der Vorderseite vorn passt die Platte in ${c.turned === 1 ? 'einer Lage' : `$${c.turned}$ Lagen`}, mit der Rückseite vorn ${c.fit - c.turned === 0 ? 'in keiner' : c.fit - c.turned === 1 ? 'in einer' : `in $${c.fit - c.turned}$`}.`
  return countStep(
    rng,
    {
      id: 'lagen-passen',
      title: 'Passende Lagen',
      question: 'In wie vielen Lagen lässt sich die Platte anschrauben? Zähle die richtige mit.',
      correct: c.fit,
      plain: 'Lagen',
      wrongs,
      hint: 'Dreh die Platte in Gedanken einmal ganz herum und zähle, wann alle Bohrungen passen. Wende sie dann und dreh noch einmal.',
      explanation: ex(`${parts} Zusammen: $${c.fit}$.`, `Drehen: $${c.turned}$, gewendet: $${c.fit - c.turned}$, zusammen $${c.fit}$.`),
      cards: ['kon-lagen'],
      figure: plateId(plate),
    },
    focus,
  )
}

function wrongStep(rng: Rng, plate: Plate, focus?: string): GuidedStep | null {
  const c = countPoses(plate)
  const right = c.fit - c.wrong
  const base = countPoses(basePlate(plate))
  const as = (mark: Mark) => countPoses({ ...plate, mark }).wrong
  const wrongs: CountWrong[] = [
    { rule: 'kon-lagen-richtige', value: c.fit },
    { rule: 'kon-lagen-merkmal', value: as('pfeil') },
    ...(plate.collar ? [] : [{ rule: 'kon-lagen-wenden', value: c.wrongTurned }]),
    { rule: 'kon-lagen-richtige', value: right },
    ...(plate.pattern.base !== plate.pattern.id ? [{ rule: 'kon-lagen-alle', value: base.wrong }] : []),
    { rule: 'kon-lagen-merkmal', value: as('seite') },
    { rule: 'kon-lagen-merkmal', value: as('oben') },
    ...(c.wrong > 1 ? [{ rule: 'kon-lagen-eine', value: 1, why: ex('Eine falsche Lage hast du gefunden. Such weiter: Dreh und wende die Platte.', 'Eine hast du gefunden. Gibt es weitere?') }] : []),
    // Ist gar keine Lage falsch, bleiben nur Zahlen von Leuten, die unpassende Lagen mitzählen
    ...(c.wrong === 0 ? [{ rule: 'kon-lagen-alle', value: LAGEN_TOTAL - 1 }, { rule: 'kon-lagen-alle', value: 3 }] : []),
  ]
  const rightText = right === 1 ? 'Richtig ist genau eine davon' : `Richtig sind $${right}$ davon`
  return countStep(
    rng,
    {
      id: 'lagen-falsch',
      title: 'Falsche Lagen',
      question: 'In wie vielen dieser Lagen sitzt die Platte falsch, obwohl alle Schrauben greifen?',
      correct: c.wrong,
      plain: 'Lagen',
      wrongs,
      hint: 'Sortiere von den passenden Lagen zuerst die richtigen aus.',
      explanation: ex(`Die Platte passt in $${c.fit}$ ${c.fit === 1 ? 'Lage' : 'Lagen'}. ${rightText}, denn ${whyRight(plate.mark)}. Es bleib${c.wrong === 1 ? 't' : 'en'} $${c.wrong}$.`, `$${c.fit} - ${right} = ${c.wrong}$.`),
      cards: ['kon-lagen', 'kon-symmetrie'],
      figure: plateId(plate),
    },
    focus,
  )
}

type Advice = 'versetzen' | 'regelmaessig' | 'lassen'
export const adviceFor = (plate: Plate): Advice => (!isSafe(plate) ? 'versetzen' : isIrregular(plate) && isSafe(basePlate(plate)) ? 'regelmaessig' : 'lassen')
const ADVICE: Readonly<Record<Advice, string>> = {
  versetzen: 'Eine Bohrung in Platte und Gehäuse zur Seite versetzen',
  regelmaessig: 'Das Bohrbild ganz regelmäßig machen',
  lassen: 'Das Bohrbild so lassen, wie es ist',
}
function adviceStep(rng: Rng, plate: Plate, focus?: string): GuidedStep {
  const right = adviceFor(plate)
  const wrong: KonWrong[] = [
    ...(right === 'versetzen' ? [{ content: 'Das Bohrbild lassen, denn alle Schrauben greifen', mis: 'kon-mis-mo-passt-richtig' }] : []),
    ...(right === 'regelmaessig' ? [{ content: 'Noch eine zweite Bohrung versetzen', mis: 'kon-mis-mo-symmetrie-schlecht' }] : []),
    ...(right === 'lassen' && isIrregular(plate) ? [{ content: 'Das Bohrbild ganz regelmäßig machen', mis: 'kon-mis-mo-symmetrie-gut' }] : []),
    ...(right === 'lassen' && !isIrregular(plate) ? [{ content: 'Eine Bohrung in Platte und Gehäuse versetzen', mis: 'kon-mis-mo-symmetrie-schlecht' }] : []),
    ...rng.shuffle<KonWrong>([
      { content: 'Einen Aufkleber anbringen, der die Lage zeigt', mis: 'kon-mis-mo-beschriften', ...(right === 'versetzen' ? {} : { why: ex('Welchen Fehler soll der Aufkleber hier noch verhindern? Schau auf die Zahl der falschen Lagen.', 'Welchen Fehler soll der Aufkleber hier noch verhindern?') }) },
      { content: 'Am Ende der Montage die Lage jeder Platte prüfen', mis: 'kon-mis-mo-endpruefung', ...(right === 'versetzen' ? {} : { why: ex('Was soll die Prüfung hier finden? Schau auf die Zahl der falschen Lagen.', 'Was soll die Prüfung hier finden?') }) },
      { content: 'Alle bitten, beim Anschrauben aufzupassen', mis: 'kon-mis-mo-sorgfalt', ...(right === 'versetzen' ? {} : { why: ex('Worauf sollen sie achten? Schau auf die Zahl der falschen Lagen.', 'Worauf sollen sie hier achten?') }) },
    ]),
  ]
  const why: Readonly<Record<Advice, ReturnType<typeof ex>>> = {
    versetzen: ex('Mit einer versetzten Bohrung greifen in den falschen Lagen nicht mehr alle Schrauben. Der Fehler ist dann nicht mehr möglich. Der Preis: Die Platte passt nicht mehr an andere Gehäuse mit dem alten Bohrbild.', 'Dann greifen in falschen Lagen nicht mehr alle Schrauben.'),
    regelmaessig: ex('Falsch einbauen kann man diese Platte nicht. Mit einem regelmäßigen Bohrbild muss man aber nicht mehr nach der passenden Lage suchen, und das Bohrbild ist leichter zu fertigen.', 'Eine falsche Lage gibt es hier auch mit regelmäßigem Bohrbild nicht.'),
    lassen: ex('In jeder passenden Lage sitzt die Platte auch richtig. Mehr verlangt Poka Yoke nicht.', 'Keine falsche Lage passt, mehr braucht es nicht.'),
  }
  return {
    id: 'lagen-rat',
    title: 'Empfehlung',
    question: right === 'regelmaessig' ? 'Beim Anschrauben sucht man jedes Mal lange nach der passenden Lage. Was rätst du?' : 'Was rätst du für das Bohrbild dieser Platte?',
    choices: konChoices(rng, { content: ADVICE[right] }, wrong, focus),
    hint: 'Frag zuerst: Gibt es eine falsche Lage, die passt? Und: Darf die Platte in jeder Lage sitzen?',
    explanation: why[right],
    cards: ['kon-symmetrie', 'kon-poka-yoke'],
    figure: plateId(plate),
  }
}

const zaehlen: KonGenerator = {
  kind: 'lagen-zaehlen',
  part: 'pokayoke',
  weights: { 1: 4, 2: 4, 3: 5 },
  free: true,
  errors: [
    'kon-lagen-wenden', 'kon-lagen-drehen', 'kon-lagen-alle', 'kon-lagen-eine', 'kon-lagen-richtige', 'kon-lagen-merkmal',
    'kon-mis-mo-passt-richtig', 'kon-mis-mo-symmetrie-schlecht', 'kon-mis-mo-symmetrie-gut', 'kon-mis-mo-beschriften', 'kon-mis-mo-endpruefung', 'kon-mis-mo-sorgfalt',
  ],
  generate(level, rng, ref, focus) {
    const plate =
      level === 1
        ? pickPlate(rng, ['quadrat', 'rechteck', 'zwei'], ['pfeil', 'seite', 'egal'])
        : level === 2
          ? pickPlate(rng, ['quadrat', 'rechteck', 'schraeg', 'seitlich', 'trapez', 'kreis3', 'kreis4', 'kreis6'], ['pfeil', 'seite', 'oben'], 0.25)
          : pickPlate(rng, PATTERNS.map((p) => p.id), ['pfeil', 'seite', 'oben', 'egal'], 0.25)
    // runde Flansche: Drehung um eine Bohrung weiter; die Ansicht dreht das Bild sonst auf krumme Winkel
    const shown: Plate = plate.pattern.round ? { ...plate, view: plate.pattern.id === 'kreis6-fehlt' ? 0 : plate.view % 4 } : plate
    // Bei nur zwei Bohrungen hilft kein Versetzen, der Rat wäre falsch
    if (level === 3 && shown.pattern.id === 'zwei' && !isSafe(shown)) return null
    const use = rng.pick(USES[shown.mark])
    const steps = [fitStep(rng, shown, focus), wrongStep(rng, shown, focus), ...(level === 3 ? [adviceStep(rng, shown, focus)] : [])]
    if (steps.some((s) => s === null) || !showsFocus(steps as GuidedStep[], focus)) return null
    const c = countPoses(shown)
    return {
      task: {
        ref,
        instruction: 'Zähle die Lagen dieser Platte',
        situation: `${situationOf(use, shown)}${shown.mark === 'pfeil' ? '' : EACH}`,
        steps: steps as GuidedStep[],
        cards: CARDS,
        resultQuestion: 'Lagen der Platte:',
        resultText: `Passend: $${c.fit}$, davon falsch: $${c.wrong}$.${level === 3 ? `\n${ADVICE[adviceFor(shown)]}.` : ''}`,
        ...(shown.pattern.round ? {} : { resultFigure: posesId(shown, ALL_POSES, true) }),
      },
      form: `lagen-zaehlen:${level}:${plateCode(shown)}`,
      substance: substanceOf(shown),
    }
  },
}

// ---------------------------------------------------------------- Bohrbild wählen

// Denkfehler hinter einem falschen Bohrbild
function patternMistake(plate: Plate): KonWrong['mis'] {
  if (isSafe(plate)) return 'kon-mis-mo-symmetrie-schlecht'
  if (plate.pattern.base === plate.pattern.id) return 'kon-mis-mo-symmetrie-gut'
  return countPoses(plate).wrongTurned === 0 ? 'kon-mis-mo-wenden' : 'kon-mis-mo-versetzt'
}
const PATTERN_WHY: Readonly<Record<string, ReturnType<typeof ex>>> = {
  'kon-mis-mo-symmetrie-schlecht': ex('Falsch einbauen lässt sich die Platte damit nicht. Aber sie verbietet auch Lagen, die richtig wären.', 'Damit sind auch richtige Lagen verboten.'),
  'kon-mis-mo-wenden': ex('Leg die Platte in Gedanken mit der Rückseite nach vorn auf und dreh sie weiter. Trifft wirklich keine Lage alle Gewinde?', 'Prüf auch die Platte mit der Rückseite nach vorn.'),
}

const GOAL: Readonly<Record<Mark, string>> = {
  pfeil: 'Welches Bohrbild lässt nur die richtige Lage zu?',
  seite: 'Mit welchem Bohrbild kann die beschichtete Seite nie vorn liegen?',
  oben: 'Welches Bohrbild lässt jede richtige Lage zu und keine falsche?',
  egal: 'Welches Bohrbild lässt jede der acht Lagen zu?',
}
const suits = (plate: Plate) => isSafe(plate) && (plate.mark === 'pfeil' || plate.mark === 'seite' || allowsAllRight(plate))

const wahl: KonGenerator = {
  kind: 'bohrbild-wahl',
  part: 'pokayoke',
  weights: { 1: 3, 2: 3, 3: 3 },
  errors: ['kon-mis-mo-symmetrie-gut', 'kon-mis-mo-symmetrie-schlecht', 'kon-mis-mo-wenden', 'kon-mis-mo-ohne-preis', 'kon-mis-mo-passt-richtig', 'kon-mis-mo-endpruefung', 'kon-mis-mo-beschriften'],
  generate(level, rng, ref, focus) {
    const mark = rng.pick(level === 1 ? (['pfeil'] as const) : level === 2 ? (['pfeil', 'seite', 'egal'] as const) : (['oben', 'egal', 'pfeil'] as const))
    const pool: readonly PatternId[] = level === 1 ? ['quadrat', 'rechteck', 'zwei', 'trapez', 'seitlich', 'recht-versetzt'] : SQUARE
    const all = rng.shuffle(pool).map((id) => plateOf(id, mark, id === 'trapez' ? 0 : rng.int(0, 7)))
    const right = all.find(suits)
    const wrong = all.filter((p) => !suits(p)).slice(0, 3)
    if (!right || wrong.length < 3) return null
    const use = rng.pick(USES[mark])
    const pick: GuidedStep = {
      id: 'bohrbild',
      title: 'Bohrbild wählen',
      question: GOAL[mark],
      choices: konChoices(
        rng,
        { content: cap(right.pattern.name), figure: plateId(right) },
        wrong.map((p) => {
          const mis = patternMistake(p)
          return { content: cap(p.pattern.name), figure: plateId(p), mis, ...(PATTERN_WHY[mis] ? { why: PATTERN_WHY[mis] } : {}) }
        }),
        focus,
      ),
      hint: 'Dreh und wende jede Platte in Gedanken und achte nur auf die Bohrungen.',
      explanation: ex(
        `Dieses Bohrbild passt in ${countPoses(right).fit === 1 ? 'genau einer Lage' : `$${countPoses(right).fit}$ Lagen`}, und dort sitzt die Platte richtig.${mark === 'egal' || mark === 'oben' ? ' Symmetrie ist gut, solange jede erlaubte Lage richtig ist.' : ''}`,
        mark === 'egal' ? 'Jede Lage ist richtig, also darf jede passen.' : 'Es passt nur, was richtig ist.',
      ),
      cards: ['kon-symmetrie', 'kon-lagen'],
    }
    const steps = [pick, ...(level > 1 && right.pattern.id !== 'quadrat' && mark !== 'oben' ? [priceStep(rng, focus)] : [])]
    if (!showsFocus(steps, focus)) return null
    return {
      task: {
        ref,
        instruction: 'Bohrbild gesucht',
        situation: situationOf(use, right),
        steps,
        cards: CARDS,
        resultQuestion: 'Das passende Bohrbild:',
        resultText: `${cap(right.pattern.name)}.`,
        resultFigure: posesId(right, ALL_POSES, true),
      },
      form: `bohrbild-wahl:${level}:${plateCode(right)}:${use.id}:${wrong.map((p) => p.pattern.id).sort().join('+')}`,
      substance: `bohrbild-${mark}`,
    }
  },
}

// Preis der Lösung: Abhilfe und Nachteil gehören zusammen (docs/konstruktion/konstruktion-teil2.md, Abschnitt 8)
const PRICES = ['Die Platte passt nur noch an dieses Gehäuse', 'Für andere Gehäuse braucht man eine andere Platte', 'Es gibt eine Sorte Platten mehr, das macht Fertigung und Lager teurer']
export function priceStep(rng: Rng, focus?: string): GuidedStep {
  return {
    id: 'preis',
    title: 'Preis der Lösung',
    question: 'Welchen Nachteil hat ein solches unregelmäßiges Bohrbild?',
    choices: konChoices(
      rng,
      { content: rng.pick(PRICES) },
      rng.shuffle<KonWrong>([
        { content: 'Keinen, denn die Zahl der Bohrungen bleibt gleich', mis: 'kon-mis-mo-ohne-preis' },
        { content: 'Die Platte lässt sich jetzt leichter falsch einbauen', mis: 'kon-mis-mo-passt-richtig', why: ex('Zähle die Lagen, in denen jetzt noch alle Schrauben greifen. Sind es mehr oder weniger als vorher?', 'Greifen die Schrauben jetzt in mehr oder in weniger Lagen?') },
        { content: 'Jede Platte muss am Ende zusätzlich geprüft werden', mis: 'kon-mis-mo-endpruefung', why: ex('Welchen Fehler soll man da noch finden? Die Form lässt ihn nicht mehr zu.', 'Welchen Fehler soll man da noch finden?') },
        { content: 'Jede Platte braucht jetzt einen Aufkleber', mis: 'kon-mis-mo-beschriften', why: ex('Wozu? Die Bohrungen zeigen die Lage schon von selbst.', 'Die Bohrungen zeigen die Lage schon von selbst.') },
      ]),
      focus,
    ),
    hint: 'Wer hat jetzt mehr Aufwand, obwohl die Montage sicherer ist?',
    explanation: ex('Ein eigenes Bohrbild heißt: weniger gleiche Teile, eigene Bohrpläne, mehr Sorten im Lager. Diesen Preis nennt man bei einer Lösung immer mit.', 'Weniger gleiche Teile: Diesen Preis nennt man mit.'),
    cards: ['kon-poka-yoke'],
  }
}

// ---------------------------------------------------------------- Bohrung versetzen

type Change = { readonly text: string; readonly holes: readonly Hole[] | null; readonly mis?: string; readonly why?: ReturnType<typeof ex>; readonly figure?: string; readonly play?: string }
const mm = (x: number) => `$${String(x).replace('.', '{,}')}\\,\\text{mm}$`

export function changesFor(rng: Rng, base: 'quadrat' | 'rechteck'): { right: Change; wrong: Change[] } {
  const start = patternById(base)!.holes
  const move = (left: number, down: number, all = false) => start.map((h, i) => (i === 0 || all ? { ...h, x: h.x - left, y: h.y - down } : h))
  const [big, small] = [rng.pick([12, 16, 20]), rng.pick([4, 8])]
  const where = 'Die Bohrung oben rechts'
  const good: Change[] = [
    { text: `${where} um ${mm(big)} nach links versetzen`, holes: move(big, 0), figure: shiftId(base, big, 0), play: plateGameId(base, big, 0) },
    { text: `${where} um ${mm(big)} nach unten versetzen`, holes: move(0, big), figure: shiftId(base, 0, big), play: plateGameId(base, 0, big) },
    { text: `${where} um ${mm(big)} nach links und ${mm(small)} nach unten versetzen`, holes: move(big, small), figure: shiftId(base, big, small), play: plateGameId(base, big, small) },
    ...(base === 'rechteck' ? [{ text: `${where} und ihre Schraube viel dicker ausführen`, holes: start.map((h, i) => (i === 0 ? { ...h, d: 14 } : h)), figure: plateId(plateOf('recht-gross', 'pfeil')) }] : []),
  ]
  const wrong: Change[] = [
    ...(base === 'quadrat'
      ? [
          { text: `${where} um ${mm(big)} nach links und ${mm(big)} nach unten versetzen`, holes: move(big, big), mis: 'kon-mis-mo-versetzt' },
          { text: `${where} und ihre Schraube viel dicker ausführen`, holes: start.map((h, i) => (i === 0 ? { ...h, d: 14 } : h)), mis: 'kon-mis-mo-wenden', why: ex('Gegen das Drehen hilft das. Wende die Platte aber einmal über die Diagonale durch die dicke Bohrung.', 'Wende die Platte über die Diagonale durch die dicke Bohrung.') },
        ]
      : [{ text: 'Die vier Bohrungen im Quadrat statt im Rechteck anordnen', holes: patternById('quadrat')!.holes, mis: 'kon-mis-mo-symmetrie-gut' }]),
    { text: `Alle vier Bohrungen um ${mm(big)} nach links versetzen`, holes: move(big, 0, true), mis: 'kon-mis-mo-versetzt', why: ex('Untereinander liegen die Bohrungen dann genau wie vorher. Was ändert sich für die gedrehte Platte?', 'Untereinander liegen die Bohrungen wie vorher.') },
    { text: `${where} um ${mm(0.3)} nach links versetzen`, holes: move(0.3, 0), mis: 'kon-mis-mo-versetzt', why: ex('Die Bohrungen sind $1\\,\\text{mm}$ größer als die Schrauben. Merkt man eine so kleine Verschiebung überhaupt?', 'Merkt man das bei $1\\,\\text{mm}$ Spiel überhaupt?') },
    { text: 'Die beiden oberen Bohrungen gleich weit nach innen versetzen', holes: start.map((h) => (h.y > 0 ? { ...h, x: h.x * 0.5 } : h)), mis: 'kon-mis-mo-wenden' },
    { text: 'Auf die Vorderseite groß „oben“ und „vorn“ schreiben', holes: null, mis: 'kon-mis-mo-beschriften' },
  ]
  return { right: rng.pick(good), wrong: rng.shuffle(wrong) }
}

const versetzen: KonGenerator = {
  kind: 'bohrung-versetzen',
  part: 'pokayoke',
  weights: { 2: 3, 3: 3 },
  errors: ['kon-mis-mo-versetzt', 'kon-mis-mo-wenden', 'kon-mis-mo-symmetrie-gut', 'kon-mis-mo-beschriften', 'kon-mis-mo-ohne-preis', 'kon-mis-mo-passt-richtig', 'kon-mis-mo-endpruefung'],
  generate(level, rng, ref, focus) {
    const base = rng.pick(['quadrat', 'rechteck'] as const)
    const plate = plateOf(base, 'pfeil')
    const use = rng.pick(USES.pfeil)
    const { right, wrong } = changesFor(rng, base)
    const before = countPoses(plate).wrong
    const change: GuidedStep = {
      id: 'aenderung',
      title: 'Bohrbild ändern',
      question: 'Welche Änderung an Platte und Gehäuse lässt nur noch die richtige Lage zu?',
      choices: konChoices(rng, { content: right.text }, wrong.map((w): KonWrong => ({ content: w.text, mis: w.mis!, ...(w.why ? { why: w.why } : {}) })), focus),
      hint: 'Probier jede Änderung in Gedanken aus: Platte drehen, Platte wenden, wenden und drehen. Greifen dann noch alle Schrauben?',
      explanation: ex(`Vorher gab es $${before}$ falsche Lagen, in denen alle Schrauben greifen. Nach der Änderung liegt in jeder falschen Lage mindestens eine Bohrung daneben.${base === 'quadrat' ? ' Eine Verschiebung genau auf der Diagonale würde nicht reichen: Dann passt die Platte noch gewendet.' : ''}`, `Aus $${before}$ falschen Lagen werden $0$.`),
      cards: ['kon-lagen', 'kon-symmetrie'],
      figure: plateId(plate),
    }
    const steps = level === 2 ? [change] : [change, priceStep(rng, focus)]
    if (!showsFocus(steps, focus)) return null
    return {
      task: {
        ref,
        instruction: 'Mach die Platte sicher',
        situation: `${situationOf(use, plate)} Die Bohrungen sind $1\\,\\text{mm}$ größer als die Schrauben.`,
        steps,
        cards: CARDS,
        resultQuestion: 'Diese Änderung hilft:',
        resultText: `${right.text}.`,
        // Ergebnis zum Ausprobieren: Platte mit der versetzten Bohrung drehen und wenden
        resultFigure: right.play ?? right.figure,
      },
      form: `bohrung-versetzen:${level}:${base}:${use.id}:${right.text.replace(/[^a-z0-9]/gi, '').slice(-22)}`,
      substance: `versetzen-${base}`,
    }
  },
}

// für Tests: Zahl der falschen Lagen nach einer Änderung
export const wrongAfter = (holes: readonly Hole[]) => judgeHoles(holes).wrong
export const stillFits = (plate: Plate, lage: number) => fits(holesOf(plate), LAGEN[lage]) && !isRight(plate.mark, LAGEN[lage])

export const MONTAGE_LAGEN_GENERATORS: readonly KonGenerator[] = [urteil, antippen, zaehlen, wahl, versetzen]
