import type { Choice, GuidedStep, MatchRow } from '../../guided/types.ts'
import type { Explanation } from '../../quiz/types.ts'
import type { Rng } from '../../random/rng.ts'
import { type Corner, type Relief, type Seat, cornersOf, reliefAt, shapeOf, thinnerSide } from '../shaft.ts'
import { seatsId, shoulderId, shoulderPlayId, shouldersId } from '../turnFigures.ts'
import { GRINDING_SPOTS, TURNING_SPOTS, turnSpotId, turnTilesId } from '../turnSpots.ts'
import { type CornerForm, type Faces, bestForm, isSharp, ringGap, wheelRunsFree } from '../undercut.ts'
import { showsFocus } from './kostenShared.ts'
import { type KonGenerator, type KonWrong, ex, konChoices, rowTrap } from './shared.ts'
import { spotGenerators } from './spots.ts'

// Schleifen und Freistich (M15 Schritt 3b), Unterthema „Schleifen und Freistich“:
// - freistich-form: Form am Bild erkennen, dann nach den geschliffenen Flächen wählen
// - freistich-stelle: Stelle an einer Welle antippen bzw. jeder Ecke den passenden Freistich zuordnen
// - freistich-bild: zu einer Aufgabe die passende Ecke wählen, danach einen anderen Vorschlag prüfen
// - freistich-grund: Schaden bzw. Ärger in der Werkstatt → welche Aufgabe des Freistichs fehlt?
// - schleif-stelle: ungünstige Schleifstelle finden (spots.ts)

const PART = 'freistich'
const WHY = 'kon-freistich'
const FORM = 'kon-freistichform'
const GRIND = 'kon-schleifen'

const FORM_TEXT: Readonly<Record<CornerForm, string>> = { scharf: 'Scharfe Ecke ohne Rille', rund: 'Große Rundung in der Ecke', E: 'Rille nur im Mantel', F: 'Rille in Mantel und Schulter' }
const FACE_TEXT: Readonly<Record<Faces, string>> = { mantel: 'nur der Mantel', beide: 'Mantel und Schulter' }

// ---------------------------------------------------------------- Welche Aufgabe hat die Ecke?

type Case = { readonly id: string; readonly faces: Faces; readonly text: string }
const CASES: readonly Case[] = [
  { id: 'lager', faces: 'beide', text: 'Ein Wälzlager sitzt genau auf der Welle und stützt sich an der Schulter ab. Sitz und Schulter werden geschliffen.' },
  { id: 'zahnrad', faces: 'beide', text: 'Ein Zahnrad soll ohne Taumeln laufen. Deshalb werden sein Sitz und die Planfläche der Schulter geschliffen.' },
  { id: 'scheibe', faces: 'beide', text: 'Eine Kupplungsscheibe wird fest gegen die Schulter gespannt. Beide Flächen, an denen sie anliegt, werden geschliffen.' },
  { id: 'spannring', faces: 'beide', text: 'Ein Spannring muss auf dem Mantel und an der Schulter genau anliegen. Beide Flächen werden geschliffen.' },
  { id: 'dichtung', faces: 'mantel', text: 'Auf dem Mantel läuft ein Dichtring. Der Mantel wird geschliffen, die Schulter berührt nichts und bleibt gedreht.' },
  { id: 'gleitlager', faces: 'mantel', text: 'Der Zapfen läuft in einem Gleitlager und wird geschliffen. Die Schulter hat reichlich Abstand und bleibt gedreht.' },
  { id: 'nadellager', faces: 'mantel', text: 'Nadeln rollen direkt auf dem geschliffenen Zapfen. An die Schulter kommt kein Teil, sie bleibt gedreht.' },
  { id: 'buchse', faces: 'mantel', text: 'Eine Buchse wird auf den geschliffenen Mantel geschoben und endet weit vor der gedrehten Schulter.' },
]
const letter = (f: Faces) => bestForm(f) as 'E' | 'F'
const other = (l: 'E' | 'F') => (l === 'E' ? 'F' : 'E')

const form: KonGenerator = {
  kind: 'freistich-form',
  part: PART,
  weights: { 1: 5, 2: 3 },
  errors: ['kon-mis-sp-ef', 'kon-mis-sp-din76', 'kon-mis-sp-rundung', 'kon-mis-sp-schwaecht', 'kon-mis-sp-immer', 'kon-mis-sp-ort'],
  generate(level, rng, ref, focus) {
    const cards = [FORM, WHY]
    const c = rng.pick(CASES)
    const right = letter(c.faces)
    const choose: GuidedStep = {
      id: 'freistich-wahl',
      title: 'Form wählen',
      question: `${c.text} Welche Form passt?`,
      choices: konChoices(
        rng,
        { content: `Freistich Form ${right}` },
        [
          { content: `Freistich Form ${other(right)}`, mis: 'kon-mis-sp-ef' },
          { content: 'Gewindefreistich nach DIN 76', mis: 'kon-mis-sp-din76', why: ex('Diese Rille gehört ans Ende eines Gewindes. Welches Werkzeug muss hier auslaufen?', 'Diese Rille gehört ans Ende eines Gewindes.') },
          { content: 'Gar keine, die Ecke bleibt scharf', mis: 'kon-mis-sp-schwaecht' },
        ],
        focus,
      ),
      hint: 'Zähl die Flächen, die geschliffen werden.',
      explanation: ex(`Geschliffen wird hier: ${FACE_TEXT[c.faces]}. Dafür gibt es Form ${right}, ihre Rille liegt ${right === 'E' ? 'nur im Mantel' : 'in beiden Flächen'}.`, `Geschliffen wird ${FACE_TEXT[c.faces]}: Form ${right}.`),
      cards,
    }
    if (level === 1) {
      const shown = rng.pick(['E', 'F'] as const)
      const name: GuidedStep = {
        id: 'freistich-name',
        title: 'Form erkennen',
        question: 'Welche Ecke ist hier gezeichnet?',
        choices: konChoices(
          rng,
          { content: `Freistich Form ${shown}` },
          [
            { content: `Freistich Form ${other(shown)}`, mis: 'kon-mis-sp-ef', why: ex('Folge der Rille: Schneidet sie nur in eine Fläche oder in beide? Danach richtet sich der Buchstabe.', 'Schneidet die Rille in eine Fläche oder in beide?') },
            { content: 'Eine große Rundung ohne Rille', mis: 'kon-mis-sp-rundung', why: ex('Bei einer Rundung bleibt in der Ecke Werkstoff stehen. Hier fehlt dort welcher.', 'Hier fehlt in der Ecke Werkstoff.') },
            { content: 'Ein Gewindefreistich', mis: 'kon-mis-sp-din76', why: ex('Neben einem Gewindefreistich müsste ein Gewinde liegen. Siehst du hier eines?', 'Siehst du hier ein Gewinde?') },
          ],
          focus,
        ),
        hint: 'Schau, in welche Flächen die Rille hineinschneidet.',
        explanation: ex(`Die Rille liegt ${shown === 'E' ? 'nur im Mantel, die Schulter bleibt gerade' : 'im Mantel und in der Schulter'}. Das ist Form ${shown}.`, `${FORM_TEXT[shown]}: Form ${shown}.`),
        cards,
        figure: shoulderId(shown),
      }
      const steps = [name, choose]
      if (!showsFocus(steps, focus)) return null
      return {
        task: { ref, instruction: 'Freistich erkennen und wählen', steps, cards, resultQuestion: 'Zum Vergleich:', resultText: 'Form E: nur der Mantel wird geschliffen. Form F: Mantel und Schulter.', resultFigure: shouldersId },
        form: `freistich-form:1:${shown}:${c.id}`,
        substance: `freistich-form-${right.toLowerCase()}`,
      }
    }
    // Vertiefung: Bedingung dreht sich um
    const now: Faces = c.faces === 'mantel' ? 'beide' : 'mantel'
    const next = letter(now)
    const change: GuidedStep = {
      id: 'freistich-geaendert',
      title: 'Geänderte Bedingung',
      question: now === 'beide' ? 'Jetzt soll sich dort auch ein Ring genau an die Schulter anlegen, sie wird mitgeschliffen. Was ändert sich?' : 'Jetzt berührt die Schulter doch kein Teil mehr und wird nur noch gedreht. Was ändert sich?',
      choices: konChoices(
        rng,
        { content: next === 'F' ? 'Die Rille muss auch in die Schulter reichen, also Form F' : 'Die Rille im Mantel genügt, also Form E' },
        [
          { content: next === 'F' ? 'Die Rille im Mantel genügt, also Form E' : 'Die Rille muss auch in die Schulter reichen, also Form F', mis: 'kon-mis-sp-ef', why: ex('Zähl neu: Welche Flächen werden jetzt geschliffen? Nur dort braucht die Scheibe Platz.', 'Welche Flächen werden jetzt geschliffen?') },
          { content: 'Die Rille wandert an die Außenkante der Schulter', mis: 'kon-mis-sp-ort' },
          { content: 'Nichts, denn welche Form man nimmt, ist an jeder Ecke egal', mis: 'kon-mis-sp-ef', why: ex('Die Buchstaben stehen für verschiedene Rillen. Welche Flächen werden jetzt geschliffen?', 'Die Buchstaben stehen für verschiedene Rillen.') },
        ],
        focus,
      ),
      hint: 'Zähl die geschliffenen Flächen neu.',
      explanation: ex(`Jetzt wird geschliffen: ${FACE_TEXT[now]}. Also Form ${next}.`, `${FACE_TEXT[now].charAt(0).toUpperCase()}${FACE_TEXT[now].slice(1)}: Form ${next}.`),
      cards,
    }
    const corner: GuidedStep = {
      id: 'freistich-noetig',
      title: 'Und ohne Schleifen?',
      question: 'An einer anderen Schulter derselben Welle wird nichts geschliffen und nichts aufgeschoben. Was sieht man dort vor?',
      choices: konChoices(
        rng,
        { content: 'Einen einfachen kleinen Radius in der Ecke' },
        rng.shuffle<KonWrong>([
          { content: 'Zur Sicherheit auch dort einen Freistich einstechen', mis: 'kon-mis-sp-immer' },
          { content: 'Eine ganz scharfe Ecke', mis: 'kon-mis-sp-schwaecht' },
          { content: 'Eine Rille an der Außenkante', mis: 'kon-mis-sp-ort', why: ex('An der Außenkante hat keine Rille etwas zu tun. Schau in die Ecke: Was hinterlässt der Drehmeißel dort ohnehin?', 'An der Außenkante hat keine Rille etwas zu tun.') },
          { content: 'Einen Gewindefreistich', mis: 'kon-mis-sp-din76', why: ex('Ein Gewinde gibt es hier nicht. Was hinterlässt der Drehmeißel in der Ecke ohnehin?', 'Ein Gewinde gibt es hier nicht.') },
        ]),
        focus,
      ),
      hint: 'Was hinterlässt ein Drehmeißel in einer Innenecke?',
      explanation: ex('Ohne Schleifscheibe und ohne Gegenstück braucht es keine Rille. Der kleine Radius kommt vom Drehmeißel und hält die Kerbwirkung klein.', 'Ohne Schleifen genügt der Radius des Drehmeißels.'),
      cards,
    }
    const last = rng.chance(0.5) ? corner : null
    const steps = last ? [choose, change, last] : [choose, change]
    if (!showsFocus(steps, focus)) return null
    return {
      task: { ref, instruction: 'Welcher Freistich?', steps, cards, resultQuestion: 'Zum Vergleich:', resultText: 'Form E: nur der Mantel wird geschliffen. Form F: Mantel und Schulter.', resultFigure: shouldersId },
      form: `freistich-form:2:${c.id}:${last ? 'mit-ecke' : 'kurz'}`,
      substance: `freistich-form-${right.toLowerCase()}`,
    }
  },
}

// ---------------------------------------------------------------- Stelle an der Welle

const RELIEF_NAME: Readonly<Record<Relief, string>> = { E: 'Freistich Form E', F: 'Freistich Form F', gewinde: 'Gewindefreistich', keiner: 'Kein Freistich' }
const DIAMETERS = [20, 26, 32, 38, 44] as const

// Welle mit geschliffenen Sitzen und höchstens einem Gewinde am Ende; benachbarte Abschnitte sind verschieden dick
function randomSeats(rng: Rng, count: number): Seat[] {
  const ds = rng.shuffle(DIAMETERS).slice(0, count)
  const thread = rng.chance(0.6) ? rng.pick([0, count - 1]) : -1
  return ds.map((d, i): Seat => {
    const l = rng.pick([22, 28, 34])
    if (i === thread) return { d, l, thread: true }
    return { d, l, ...(rng.chance(0.55) ? { ground: true } : {}) }
  })
}
// Schultern, deren Planfläche mitgeschliffen wird: nur, wo der dünnere Abschnitt selbst geschliffen ist
const withFaces = (rng: Rng, seats: readonly Seat[]): Seat[] => seats.map((s, at) => (at < seats.length - 1 && seats[thinnerSide(seats, at)].ground && rng.chance(0.5) ? { ...s, face: true } : s))
// Gewinde nur dort, wo es an einer dickeren Schulter endet, sonst ist seine Ecke keine Innenecke am Gewinde
const threadOk = (seats: readonly Seat[]) => seats.every((s, i) => !s.thread || (i === 0 ? seats[1].d > s.d : seats[i - 1].d > s.d))

const lookAt = (r: Relief): string =>
  r === 'gewinde'
    ? 'Hier endet ein Gewinde an einer Schulter.'
    : r === 'keiner'
      ? 'Hier läuft keine Scheibe und kein Gewindemeißel in eine Ecke.'
      : r === 'E'
        ? 'Hier ist nur der Mantel orange, die Schulter nicht.'
        : 'Hier sind Mantel und Schulter orange.'
function reliefWhy(seats: readonly Seat[], c: Corner, asked: Relief): { readonly mis: string; readonly why: Explanation } {
  const real = reliefAt(seats, c)
  if (c.kind === 'aussen') return { mis: 'kon-mis-sp-ort', why: ex('Das ist eine Außenkante. Über sie fährt die Scheibe einfach hinaus.', 'Das ist eine Außenkante.') }
  if (real === 'keiner') return { mis: 'kon-mis-sp-immer', why: ex('Schau auf den dünneren Abschnitt an dieser Ecke: Ist er orange gezeichnet, oder trägt er ein Gewinde?', 'Wird der dünnere Abschnitt hier geschliffen?') }
  if (asked === 'keiner') return { mis: real === 'gewinde' ? 'kon-mis-sp-auslauf' : 'kon-mis-sp-schwaecht', why: real === 'gewinde' ? ex('Hier endet ein Gewinde an einer Schulter. Wohin soll der Gewindemeißel am Ende?', 'Wohin soll der Gewindemeißel am Ende?') : ex('Hier wird bis in eine Ecke geschliffen. Kommt die Scheibe dort ganz hinein?', 'Kommt die Scheibe ganz in die Ecke?') }
  if (real === 'gewinde' || asked === 'gewinde') return { mis: 'kon-mis-sp-din76', why: ex('Schau auf den dünneren Abschnitt an dieser Ecke: Trägt er schräge Striche oder eine orange Linie?', 'Gewinde oder Schleiffläche: Was siehst du an dieser Ecke?') }
  return { mis: 'kon-mis-sp-ef', why: ex('Zähl die orangen Linien, die in dieser Ecke zusammenlaufen.', 'Zähl die orangen Linien in dieser Ecke.') }
}

const stelle: KonGenerator = {
  kind: 'freistich-stelle',
  part: PART,
  weights: { 1: 4, 2: 5, 3: 6 },
  errors: ['kon-mis-sp-ort', 'kon-mis-sp-immer', 'kon-mis-sp-din76', 'kon-mis-sp-ef', 'kon-mis-sp-auslauf', 'kon-mis-sp-schwaecht', 'kon-mis-sp-zweck'],
  generate(level, rng, ref, focus) {
    const cards = [WHY, FORM]
    const seats = withFaces(rng, randomSeats(rng, level === 1 ? 3 : level === 2 ? 4 : rng.pick([4, 5])))
    if (!threadOk(seats)) return null
    const all = cornersOf(seats)
    const isE = (c: Corner) => ['E', 'F'].includes(reliefAt(seats, c))
    if (level < 3) {
      const hits = all.filter(isE)
      if (hits.length === 0) return null
      const target = rng.pick(hits)
      // genau eine richtige Stelle: die anderen Freistiche bekommen keine Nummer
      const outer = rng.shuffle(all.filter((c) => c.kind === 'aussen'))
      const inner = rng.shuffle(all.filter((c) => c.kind === 'innen' && !isE(c)))
      const wrong = [...inner.slice(0, 2), ...outer].slice(0, 3)
      if (wrong.length < 3 || (level === 2 && inner.length === 0)) return null
      const numbered = all.filter((c) => c === target || wrong.includes(c))
      const figure = seatsId(seats, numbered)
      const at = numbered.indexOf(target) + 1
      const kind = reliefAt(seats, target) as 'E' | 'F'
      const tap: GuidedStep = {
        id: 'freistich-tippen',
        title: 'Richtige Stelle',
        question: 'An welche dieser Stellen gehört ein Freistich nach DIN 509?',
        choices: numbered.map((c, i): Choice => {
          const base = { id: c === target ? 'richtig' : `stelle-${i + 1}`, content: `Stelle ${i + 1}`, spot: String(i + 1), correct: c === target }
          if (c === target) return base
          const { mis, why } = reliefWhy(seats, c, 'E')
          return { ...base, errorRuleId: mis, whyWrong: why }
        }),
        hint: 'Such eine Innenecke, in die eine Schleifscheibe hineinfahren müsste.',
        // Stufe 1 fragt gleich danach, wozu die Rille da ist: hier nur die Stelle erklären
        explanation: level === 1 ? ex(`Stelle ${at} liegt in einer Innenecke, und genau dort endet eine orange Fläche. An den anderen Stellen trifft beides nicht zugleich zu.`, `An Stelle ${at} endet eine orange Fläche in einer Innenecke.`) : ex(`An Stelle ${at} endet eine geschliffene Fläche in einer Innenecke. Ohne Rille käme die Scheibe nicht bis ans Ende.`, `An Stelle ${at} endet eine Schleiffläche in einer Innenecke.`),
        cards: [WHY],
        figure,
      }
      const which: GuidedStep = {
        id: 'freistich-stelle-form',
        title: 'Welche Form?',
        question: `Welcher Freistich gehört an Stelle ${at}?`,
        choices: konChoices(
          rng,
          { content: RELIEF_NAME[kind] },
          [
            { content: RELIEF_NAME[other(kind)], mis: 'kon-mis-sp-ef', why: ex('Zähl die orangen Linien, die in dieser Ecke zusammenlaufen.', 'Zähl die orangen Linien in dieser Ecke.') },
            { content: RELIEF_NAME.gewinde, mis: 'kon-mis-sp-din76' },
            { content: 'Beide Formen sind hier gleich gut', mis: 'kon-mis-sp-ef', why: ex('Eine der beiden Formen schneidet hier zu viel oder zu wenig weg. Zähl die orangen Linien in der Ecke.', 'Eine Form schneidet hier zu viel oder zu wenig weg.') },
          ],
          focus,
        ),
        hint: 'Welche Flächen sind an dieser Ecke orange?',
        explanation: ex(`${lookAt(kind)} Dazu passt Form ${kind}.`, `${lookAt(kind)}`),
        cards: [FORM],
        figure,
      }
      const PURPOSE = rng.pick(['Damit die Scheibe frei auslaufen kann', 'Damit am Ende des Sitzes kein Rest stehen bleibt'])
      const purpose: GuidedStep = {
        id: 'freistich-wozu',
        title: 'Wozu?',
        question: `Wozu braucht Stelle ${at} beim Schleifen eine Rille?`,
        choices: konChoices(
          rng,
          { content: PURPOSE },
          [
            { content: 'Damit sich dort Öl für das Lager sammeln kann', mis: 'kon-mis-sp-zweck' },
            { content: 'Damit die Welle leichter wird', mis: 'kon-mis-sp-zweck', why: ex('Eine so kleine Rille spart kaum ein Gramm. Stell dir vor, was die Scheibe in der Ecke macht.', 'Eine so kleine Rille spart kaum ein Gramm.') },
            { content: 'Damit das Gewinde an der Schulter sauber aufhört', mis: 'kon-mis-sp-din76', why: ex('An dieser Ecke endet kein Gewinde. Was bedeutet die orange Linie?', 'An dieser Ecke endet kein Gewinde.') },
          ],
          focus,
        ),
        hint: 'Die Kante einer Schleifscheibe ist nie ganz scharf.',
        explanation: ex('Die Kante der Scheibe ist leicht gerundet und käme nicht ganz in die Ecke. In der Rille ist dort schon Platz.', 'Die Kante der Scheibe käme nicht ganz in die Ecke.'),
        cards: [WHY],
        figure,
      }
      const steps = level === 1 ? [tap, purpose] : [tap, which]
      if (!showsFocus(steps, focus)) return null
      return {
        task: { ref, instruction: 'Wo gehört ein Freistich hin?', steps, cards, resultQuestion: 'Probier es aus:', resultText: `Stelle ${at}: ${RELIEF_NAME[kind]}.`, resultFigure: shoulderPlayId(kind, kind === 'E' ? 'mantel' : 'beide') },
        form: `freistich-stelle:${level}:${shapeOf(seats)}:${seats.map((s) => (s.thread ? 'w' : s.ground ? 'g' : 'o')).join('')}:${numbered.map((c) => c.kind[0]).join('')}`,
        substance: `freistich-stelle-${kind.toLowerCase()}`,
      }
    }
    const inner = all.filter((c) => c.kind === 'innen')
    const reliefs = new Set(inner.map((c) => reliefAt(seats, c)))
    if (reliefs.size < 3 || inner.length < 3) return null
    const outer = rng.shuffle(all.filter((c) => c.kind === 'aussen'))
    const numbered = all.filter((c) => c.kind === 'innen' || (inner.length < 4 && c === outer[0]))
    const figure = seatsId(seats, numbered)
    const targets = (['E', 'F', 'gewinde', 'keiner'] as const).map((id) => ({ id: id as string, content: RELIEF_NAME[id] }))
    const rows: MatchRow[] = numbered.map((c, i) => {
      const answer = reliefAt(seats, c)
      return { id: `stelle-${i + 1}`, content: `Stelle ${i + 1}`, spot: String(i + 1), answer, traps: targets.filter((t) => t.id !== answer).map((t) => rowTrap(t.id, reliefWhy(seats, c, t.id as Relief).mis, reliefWhy(seats, c, t.id as Relief).why)) }
    })
    const match: GuidedStep = {
      id: 'freistich-zuordnen',
      title: 'Jede Ecke prüfen',
      question: 'Was gehört an welche Stelle?',
      choices: [],
      match: { rows, targets },
      hint: 'Prüfe je Stelle: Innenecke oder Außenkante, geschliffen oder Gewinde, eine oder zwei orange Linien?',
      explanation: { detailed: numbered.map((c, i) => `Stelle ${i + 1}: ${RELIEF_NAME[reliefAt(seats, c)]}. ${c.kind === 'aussen' ? 'Das ist eine Außenkante.' : lookAt(reliefAt(seats, c))}`).join('\n'), short: numbered.map((c, i) => `Stelle ${i + 1}: ${RELIEF_NAME[reliefAt(seats, c)]}`).join(', ') + '.' },
      cards,
      figure,
    }
    const extra = rng.pick(EXTRA)
    const second: GuidedStep = { id: `freistich-${extra.id}`, title: extra.title, question: extra.question, choices: konChoices(rng, { content: extra.correct }, extra.wrongs, focus), hint: extra.hint, explanation: extra.explanation, cards }
    const steps = [match, second]
    if (!showsFocus(steps, focus)) return null
    return {
      task: { ref, instruction: 'Freistiche an einer Welle festlegen', steps, cards, resultQuestion: 'Zum Vergleich:', resultText: 'Form E: nur der Mantel. Form F: Mantel und Schulter. Am Gewinde: Gewindefreistich.', resultFigure: shouldersId },
      form: `freistich-stelle:3:${shapeOf(seats)}:${numbered.map((c) => reliefAt(seats, c)[0]).join('')}:${extra.id}`,
      substance: `freistich-welle-${extra.id}`,
    }
  },
}
const EXTRA: readonly { readonly id: string; readonly title: string; readonly question: string; readonly correct: string; readonly wrongs: readonly KonWrong[]; readonly hint: string; readonly explanation: Explanation }[] = [
  {
    id: 'verzicht',
    title: 'Ohne Freistich?',
    question: 'Jemand will die Freistiche weglassen, „weil jede Rille die Welle schwächt“. Was antwortest du?',
    correct: 'Eine gerundete Rille ist harmloser als eine scharfe Ecke',
    wrongs: [
      { content: 'Stimmt, eine scharfe Ecke wäre haltbarer', mis: 'kon-mis-sp-schwaecht', why: ex('Die Dicke allein entscheidet nicht. Vergleiche, wie sich die Spannung an beiden Übergängen verteilt.', 'Die Dicke allein entscheidet nicht.') },
      { content: 'Die Rille macht die Welle sogar dicker', mis: 'kon-mis-sp-schwaecht', why: ex('Eine Rille nimmt immer Werkstoff weg. Es kommt darauf an, wie der Übergang geformt ist.', 'Eine Rille nimmt immer Werkstoff weg.') },
      { content: 'Das ist egal, denn die Rille soll ohnehin nur Öl aufnehmen', mis: 'kon-mis-sp-zweck' },
    ],
    hint: 'Wo beginnen Risse: an scharfen oder an weichen Übergängen?',
    explanation: ex('Eine Rille kostet zwar etwas Querschnitt. Ihr Grund ist aber gerundet, und die Spannung verteilt sich. In einer scharfen Ecke häuft sie sich.', 'Der gerundete Grund der Rille verteilt die Spannung.'),
  },
  {
    id: 'ueberall',
    title: 'Überall?',
    question: 'Jemand will „zur Sicherheit“ an jeder Innenecke einen Freistich. Was spricht dagegen?',
    correct: 'Wo nichts geschliffen wird und nichts anliegt, kostet er nur Arbeit',
    wrongs: [
      { content: 'Nichts, ein Freistich gehört an jeden Absatz, auch an einen nur gedrehten', mis: 'kon-mis-sp-immer', why: ex('Jede Rille muss jemand einstechen. Was hätte man an einem nur gedrehten Absatz davon?', 'Jede Rille muss jemand einstechen.') },
      { content: 'Freistiche gehören nur an Außenkanten', mis: 'kon-mis-sp-ort', why: ex('Schau auf die orangen Linien: Wo kommt die Scheibe nicht bis ans Ende?', 'Wo kommt die Scheibe nicht bis ans Ende?') },
      { content: 'Eine Welle darf höchstens einen Freistich haben, sonst reißt sie', mis: 'kon-mis-sp-immer', why: ex('Eine solche Grenze gibt es nicht. Frag bei jeder Ecke neu, ob die Rille gebraucht wird.', 'Eine solche Grenze gibt es nicht.') },
    ],
    hint: 'Was kostet eine Rille, und wann nützt sie?',
    explanation: ex('Jede Rille kostet einen Arbeitsgang. Nützlich ist sie dort, wo eine Scheibe auslaufen oder ein Teil anliegen muss.', 'Jede Rille kostet einen Arbeitsgang.'),
  },
  {
    id: 'norm',
    title: 'Zwei Rillen',
    question: 'Warum bekommt das Ende eines Gewindes eine andere Rille als ein geschliffener Sitz?',
    correct: 'Dort läuft ein Gewindemeißel aus, keine Schleifscheibe',
    wrongs: [
      { content: 'Es ist dieselbe Rille, nur der Name ist anders', mis: 'kon-mis-sp-din76', why: ex('Die beiden Rillen haben verschiedene Normen und Maße. Was muss am Ende eines Gewindes heraus?', 'Die beiden Rillen haben verschiedene Normen und Maße.') },
      { content: 'Weil am Gewinde Mantel und Schulter geschliffen werden', mis: 'kon-mis-sp-ef', why: ex('Ein Gewinde wird hier geschnitten, nicht geschliffen. Welches Werkzeug muss am Ende heraus?', 'Ein Gewinde wird hier nicht geschliffen.') },
      { content: 'Weil die Rille am Gewinde Fett aufnehmen soll', mis: 'kon-mis-sp-zweck', why: ex('Fett ist nicht der Grund. Welches Werkzeug muss am Ende heraus?', 'Welches Werkzeug muss am Ende heraus?') },
    ],
    hint: 'Welches Werkzeug muss an welcher Stelle auslaufen?',
    explanation: ex('Der Gewindefreistich nach DIN 76 gibt dem Gewindewerkzeug Platz, seine Maße richten sich nach dem Gewinde. Der Freistich nach DIN 509 gehört zum Schleifen.', 'DIN 76 gehört zum Gewinde, DIN 509 zum Schleifen.'),
  },
]

// ---------------------------------------------------------------- Passende Ecke als Bild

// Was spricht gegen eine Ecke? Gerechnet aus der Kontur (undercut.ts)
function against(f: CornerForm, faces: Faces): { readonly mis: string; readonly why: Explanation; readonly text: string } {
  if (f === 'rund' && faces === 'mantel') return { mis: 'kon-mis-sp-rundung', text: 'Vor der Schulter beginnt ein Bogen, dort kommt die Scheibe nicht bis ans Ende', why: ex('Fahr mit der Scheibe den Mantel entlang. Bleibt die Fläche bis zur Schulter gerade?', 'Bleibt der Mantel bis zur Schulter gerade?') }
  if (f === 'rund') return { mis: 'kon-mis-sp-rundung', text: 'Ein aufgeschobener Ring stößt an die Rundung und liegt nicht an der Schulter an', why: ex('Schieb in Gedanken einen Ring mit kleiner Fase auf. Kommt er an diesem Bogen vorbei?', 'Kommt ein Ring an diesem Bogen vorbei?') }
  if (f === 'scharf') return { mis: 'kon-mis-sp-schwaecht', text: 'In der Ecke bleibt beim Schleifen ein Rest stehen, und dort beginnen leicht Risse', why: ex('Fahr mit der Scheibe in Gedanken bis in diese Ecke. Was bleibt stehen?', 'Was bleibt in dieser Ecke stehen?') }
  if (!wheelRunsFree(f, faces)) return { mis: 'kon-mis-sp-ef', text: 'Unten an der Schulter bleibt beim Schleifen ein Rest stehen', why: ex('Auch die Schulter wird geschliffen. Wo hört die Scheibe dort unten auf?', 'Wo hört die Scheibe an der Schulter auf?') }
  return { mis: 'kon-mis-sp-ef', text: 'Die Rille schneidet unnötig in die Schulter, die gar nicht geschliffen wird', why: ex('Diese Rille schneidet in beide Flächen. Werden hier auch beide geschliffen?', 'Diese Rille schneidet in beide Flächen.') }
}
const CORNERS: readonly CornerForm[] = ['scharf', 'rund', 'E', 'F']

const bild: KonGenerator = {
  kind: 'freistich-bild',
  part: PART,
  weights: { 2: 4, 3: 4 },
  errors: ['kon-mis-sp-rundung', 'kon-mis-sp-schwaecht', 'kon-mis-sp-ef', 'kon-mis-sp-zweck', 'kon-mis-sp-ort', 'kon-mis-sp-sorgfalt'],
  generate(level, rng, ref, focus) {
    const cards = [FORM, WHY]
    const c = rng.pick(CASES)
    const best = bestForm(c.faces)
    const pick: GuidedStep = {
      id: 'freistich-bild',
      title: 'Passende Ecke',
      question: `${c.text} Welche Ecke passt, ohne mehr Rille als nötig?`,
      choices: konChoices(rng, { content: FORM_TEXT[best], figure: shoulderId(best) }, CORNERS.filter((f) => f !== best).map((f) => ({ content: FORM_TEXT[f], figure: shoulderId(f), mis: against(f, c.faces).mis, why: against(f, c.faces).why })), focus),
      hint: 'Welche Flächen werden geschliffen, und legt sich dort etwas an?',
      explanation: ex(`Geschliffen wird hier: ${FACE_TEXT[c.faces]}. Diese Ecke gibt der Scheibe genau dort Platz und ist innen gerundet.`, 'Die Scheibe läuft frei aus, und der Grund ist gerundet.'),
      cards,
    }
    // anderer Vorschlag, dessen Mangel zu begründen ist
    const wrongForms = CORNERS.filter((f) => f !== best)
    const other1 = rng.pick(wrongForms)
    const problem = against(other1, c.faces)
    const texts = ['Die Welle wird dadurch zu schwer', 'In dieser Ecke kann sich kein Öl für das Gegenstück sammeln, es läuft trocken', 'Die Außenkante der Schulter bleibt ohne Rille']
    const check: GuidedStep = {
      id: 'freistich-mangel',
      title: 'Anderer Vorschlag',
      question: 'Jemand schlägt stattdessen diese Ecke vor. Was spricht hier dagegen?',
      choices: konChoices(
        rng,
        { content: problem.text },
        rng.shuffle<KonWrong>([
          { content: texts[0], mis: 'kon-mis-sp-zweck', why: ex('Der Unterschied im Gewicht ist winzig. Denk an Scheibe, Gegenstück und Spannung.', 'Der Unterschied im Gewicht ist winzig.') },
          { content: texts[1], mis: 'kon-mis-sp-zweck', why: ex('Um Öl geht es an einer solchen Ecke nie. Denk an Scheibe, Gegenstück und Spannung.', 'Um Öl geht es an einer solchen Ecke nie.') },
          { content: texts[2], mis: 'kon-mis-sp-ort' },
          { content: 'Nichts, wenn man vorsichtig genug schleift', mis: 'kon-mis-sp-sorgfalt', why: ex('Vorsicht ändert nichts an der Form von Scheibe und Ecke. Geh die drei Aufgaben des Freistichs durch.', 'Vorsicht ändert nichts an der Form.') },
        ]),
        focus,
      ),
      hint: 'Prüfe drei Dinge: Läuft die Scheibe frei, liegt das Gegenstück an, ist der Übergang weich?',
      explanation: ex(`${problem.text}.`, `${problem.text}.`),
      cards,
      figure: shoulderId(other1, c.faces, other1 === 'rund' && c.faces === 'beide'),
    }
    const steps: GuidedStep[] = [pick, check]
    let third = ''
    if (level === 3) {
      // Klausurniveau: die drei Aufgaben an einer Ecke prüfen
      const f = rng.pick(CORNERS.filter((x) => x !== other1 && (x !== best || rng.chance(0.5))))
      third = f
      const free = wheelRunsFree(f, c.faces)
      const touches = ringGap(f) === 0
      const soft = !isSharp(f)
      const rows: MatchRow[] = [
        { id: 'scheibe', content: 'Die Schleifscheibe läuft frei aus', ok: free, yes: 'Fahr mit der Scheibe bis ans Ende jeder geschliffenen Fläche. Fehlt der Werkstoff dort schon?', mis: f === 'rund' ? 'kon-mis-sp-rundung' : f === 'scharf' ? 'kon-mis-sp-schwaecht' : 'kon-mis-sp-ef' },
        { id: 'ring', content: 'Ein Ring mit kleiner Fase kommt an der Form der Ecke vorbei', ok: touches, yes: 'Schieb den Ring in Gedanken bis zur Schulter. Steht ihm ein großer Bogen im Weg?', mis: 'kon-mis-sp-rundung' },
        { id: 'kerbe', content: 'Der Übergang ist weich, die Spannung verteilt sich', ok: soft, yes: 'Such einen Punkt, an dem zwei Flächen ohne Rundung zusammenstoßen.', mis: 'kon-mis-sp-schwaecht' },
      ].map((r) => ({ id: r.id, content: r.content, answer: r.ok ? 'ja' : 'nein', traps: [rowTrap(r.ok ? 'nein' : 'ja', r.mis, ex(r.yes, r.yes.split(/(?<=[.?]) /).at(-1)!))] }))
      steps.push({
        id: 'freistich-pruefen',
        title: 'Drei Aufgaben prüfen',
        question: `Geschliffen wird ${FACE_TEXT[c.faces]}. Was leistet diese Ecke?`,
        choices: [],
        match: { rows, targets: [{ id: 'ja', content: 'Trifft zu' }, { id: 'nein', content: 'Trifft nicht zu' }] },
        hint: 'Prüfe jede Aussage für sich, auch wenn die Ecke insgesamt nicht die beste ist.',
        explanation: { detailed: rows.map((r) => `${r.content}: ${r.answer === 'ja' ? 'trifft zu' : 'trifft nicht zu'}.`).join('\n'), short: rows.filter((r) => r.answer === 'nein').length === 0 ? 'Alle drei Aussagen treffen zu.' : `Trifft nicht zu: ${rows.filter((r) => r.answer === 'nein').map((r) => `„${r.content}“`).join(', ')}.` },
        cards,
        figure: shoulderId(f, c.faces),
      })
    }
    if (!showsFocus(steps, focus)) return null
    return {
      task: { ref, instruction: 'Die richtige Ecke finden', steps, cards, resultQuestion: 'Probier es aus:', resultText: `Hier passt Form ${best}.`, resultFigure: shoulderPlayId(best, c.faces) },
      form: `freistich-bild:${level}:${c.id}:${other1}${third ? `:${third}` : ''}`,
      substance: `freistich-bild-${other1.toLowerCase()}`,
    }
  },
}

// ---------------------------------------------------------------- Drei Aufgaben

type Job = 'auslauf' | 'kerbe' | 'anlage'
// how: wie der Schaden entsteht, ohne die Abhilfe zu nennen (danach fragt der nächste Schritt)
const JOBS: Readonly<Record<Job, { readonly text: string; readonly look: string; readonly how: string }>> = {
  auslauf: { text: 'Die Scheibe konnte nicht frei auslaufen', look: 'Kommt in dem Fall überhaupt eine Schleifscheibe vor, die nicht bis ans Ende kam?', how: 'Die Kante einer Scheibe ist nie ganz scharf. In einer engen Ecke stößt sie an, oder es bleibt etwas stehen.' },
  kerbe: { text: 'Der Übergang war zu scharf', look: 'Ist in dem Fall die Welle gerissen oder gebrochen?', how: 'In einer scharfen Ecke häuft sich die Spannung, und nach vielen Umdrehungen beginnt dort ein Riss.' },
  anlage: { text: 'Das Gegenstück lag nicht an der Schulter an', look: 'Geht es in dem Fall um ein Teil, das nicht richtig sitzt?', how: 'Steht in der Ecke zu viel Werkstoff, hält er das Gegenstück auf, bevor es die Schulter erreicht.' },
}
const JOB_MIS: Readonly<Record<Job, string>> = { auslauf: 'kon-mis-sp-zugang', kerbe: 'kon-mis-sp-schwaecht', anlage: 'kon-mis-sp-rundung' }
const TROUBLES: readonly { readonly id: string; readonly job: Job; readonly text: string }[] = [
  { id: 'riss', job: 'kerbe', text: 'Nach vielen Umdrehungen ist die Welle genau in der Ecke am Absatz gerissen.' },
  { id: 'bruch', job: 'kerbe', text: 'Ein Zapfen ist im Betrieb abgebrochen. Der Bruch beginnt in der Innenecke.' },
  { id: 'anriss', job: 'kerbe', text: 'Bei der Prüfung nach einem Jahr findet man einen feinen Anriss am Übergang zur Schulter.' },
  { id: 'rest', job: 'auslauf', text: 'Am Ende des geschliffenen Sitzes blieb ein schmaler, dickerer Streifen stehen.' },
  { id: 'kante', job: 'auslauf', text: 'Beim Schleifen ist die Kante der Scheibe an der Schulter ausgebrochen.' },
  { id: 'ungenau', job: 'auslauf', text: 'Beim Messen ist der Sitz überall maßhaltig, nur auf dem letzten Millimeter vor der Schulter nicht.' },
  { id: 'schief', job: 'anlage', text: 'Das Lager sitzt schief, weil sein Innenring auf einer Rundung aufsitzt.' },
  { id: 'spalt', job: 'anlage', text: 'Zwischen Zahnrad und Schulter bleibt ein Spalt, obwohl der Sitz genau stimmt.' },
  { id: 'wandern', job: 'anlage', text: 'Ein Ring lässt sich nicht bis zur Schulter aufschieben, eine Rundung hält ihn auf.' },
]

const grund: KonGenerator = {
  kind: 'freistich-grund',
  part: PART,
  weights: { 1: 4, 2: 3 },
  errors: ['kon-mis-sp-schwaecht', 'kon-mis-sp-rundung', 'kon-mis-sp-zugang', 'kon-mis-sp-zweck', 'kon-mis-sp-ort', 'kon-mis-sp-sorgfalt'],
  generate(level, rng, ref, focus) {
    const cards = [WHY]
    const jobs = ['auslauf', 'kerbe', 'anlage'] as const
    const trap = (from: Job, to: Job) => ({ mis: JOB_MIS[from], why: ex(`${JOBS[to].look} Lies ihn noch einmal.`, JOBS[to].look) })
    const FIX = 'Einen Freistich in der Innenecke vorsehen'
    const fix: GuidedStep = {
      id: 'freistich-abhilfe',
      title: 'Abhilfe',
      // mit beiden Bedingungen, sonst wäre gegen Risse auch eine große Rundung richtig
      question: 'Der Sitz wird geschliffen, und das Gegenstück soll an der Schulter anliegen. Welche Änderung an der Welle verhindert solchen Ärger?',
      choices: konChoices(
        rng,
        { content: FIX },
        rng.shuffle<KonWrong>([
          { content: 'Die Ecke mit einer großen Rundung füllen', mis: 'kon-mis-sp-rundung' },
          { content: 'An der Außenkante der Schulter eine Rille einstechen', mis: 'kon-mis-sp-ort' },
          { content: 'Die Ecke möglichst scharf nacharbeiten', mis: 'kon-mis-sp-schwaecht' },
          { content: 'Beim Schleifen langsamer arbeiten', mis: 'kon-mis-sp-sorgfalt' },
        ]),
        focus,
      ),
      hint: 'Gesucht ist eine Form, die der Scheibe Platz gibt, weich ist und das Gegenstück nicht stört.',
      explanation: ex('Die kleine Rille gibt der Scheibe Platz, ihr runder Grund mindert die Kerbwirkung, und das Gegenstück kommt bis an die Schulter.', 'Die Rille löst alle drei Aufgaben auf einmal.'),
      cards,
    }
    if (level === 1) {
      const t = rng.pick(TROUBLES)
      const cause: GuidedStep = {
        id: 'freistich-ursache',
        title: 'Was war los?',
        question: `${t.text} Was ging an der Ecke schief?`,
        choices: konChoices(rng, { content: JOBS[t.job].text }, [...jobs.filter((j) => j !== t.job).map((j): KonWrong => ({ content: JOBS[j].text, ...trap(t.job, j) })), { content: 'In der Ecke fehlte ein Vorrat an Öl', mis: 'kon-mis-sp-zweck', why: ex('Um Öl geht es an dieser Ecke nicht. Lies noch einmal, was dort passiert ist.', 'Um Öl geht es an dieser Ecke nicht.') }], focus),
        hint: 'Drei Dinge gehen an einer Ecke schief: beim Schleifen, beim Aufschieben oder unter Last.',
        explanation: ex(`${JOBS[t.job].text}. ${JOBS[t.job].how}`, `${JOBS[t.job].text}.`),
        cards,
      }
      const steps = [cause, fix]
      if (!showsFocus(steps, focus)) return null
      return {
        task: { ref, instruction: 'Schaden an einer Ecke', steps, cards, resultQuestion: 'Probier es aus:', resultText: 'Ein Freistich löst alle drei Aufgaben.', resultFigure: shoulderPlayId() },
        form: `freistich-grund:1:${t.id}`,
        substance: `freistich-${t.job}`,
      }
    }
    // Vertiefung: vier Fälle zuordnen, jede Aufgabe kommt vor
    const list = jobs.map((j) => rng.pick(TROUBLES.filter((t) => t.job === j)))
    list.push(rng.pick(TROUBLES.filter((t) => !list.includes(t))))
    const shown = rng.shuffle(list)
    const targets = rng.shuffle(jobs.map((j) => ({ id: j as string, content: JOBS[j].text })))
    const match: GuidedStep = {
      id: 'freistich-ursachen',
      title: 'Fälle zuordnen',
      question: 'Was ging jeweils an der Ecke schief? Eine Antwort kommt zweimal vor.',
      choices: [],
      match: { rows: shown.map((t, i) => ({ id: `fall-${i + 1}`, content: t.text, answer: t.job, traps: jobs.filter((j) => j !== t.job).map((j) => rowTrap(j, trap(t.job, j).mis, trap(t.job, j).why)) })), targets },
      hint: 'Frag bei jedem Fall: Geschah es beim Schleifen, beim Aufschieben oder unter Last?',
      explanation: { detailed: shown.map((t) => `${t.text} ${JOBS[t.job].text}.`).join('\n'), short: 'Beim Schleifen fehlt der Auslauf, beim Aufschieben die Anlage, unter Last der weiche Übergang.' },
      cards,
    }
    const steps = [match, fix]
    if (!showsFocus(steps, focus)) return null
    return {
      task: { ref, instruction: 'Ärger mit Wellenabsätzen', steps, cards, resultQuestion: 'Probier es aus:', resultText: 'Ein Freistich löst alle drei Aufgaben.', resultFigure: shoulderPlayId() },
      form: `freistich-grund:2:${list.map((t) => t.id).sort().join('+')}`,
      substance: 'freistich-ursachen',
    }
  },
}

const SCHLEIFEN = spotGenerators({
  key: 'schleif',
  part: PART,
  spots: GRINDING_SPOTS,
  company: TURNING_SPOTS,
  cardOf: (s) => (s.id === 'freistich' ? WHY : GRINDING_SPOTS.some((g) => g.id === s.id) ? GRIND : 'kon-drehregeln'),
  baseCard: GRIND,
  pickCards: [GRIND],
  oneId: turnSpotId,
  manyId: turnTilesId,
  weights: { find: { 2: 3, 3: 4 } },
  text: {
    pickTitle: '', pickQuestion: '', pickHint: '', pickInstruction: '', imagine: '', pickExplanation: '', pickShort: '',
    whyQuestion: 'Warum ist diese Ausführung besser zu schleifen?',
    whyHint: 'Denk an eine große, breite Schleifscheibe. Was darf sie, was sie vorher nicht konnte?',
    findQuestion: 'Welche Stelle ist ungünstig gestaltet?',
    findHint: 'Folge an den orangen Flächen der Schleifscheibe, an den anderen dem Drehmeißel.',
    findExplanation: 'An den anderen Stellen stört nichts.',
    fixQuestion: 'Wie gestaltest du diese Stelle günstiger?',
    fixHint: 'Die Schleifscheibe ist breit und groß, und ihre Kante ist nie ganz scharf.',
    result: 'So lässt es sich gut schleifen:',
  },
})

export const SPAN_FREISTICH_GENERATORS: readonly KonGenerator[] = [form, stelle, bild, grund, ...SCHLEIFEN]
