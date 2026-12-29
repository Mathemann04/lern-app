import type { ExamItem, ExamPart, ExamTask } from '../../exam/types.ts'
import type { Rng } from '../../random/rng.ts'
import { rat, ratToNumber } from '../../rational.ts'
import { SIZES, centreD1, maxForce, nextSize, roundTo } from '../centre.ts'
import { withUnit } from '../format.ts'
import { ex } from '../generators/shared.ts'
import { CONE_RULE, NOTHING, PLACES, coneStepOf, depthStepOf, fitsStepOf, given, maxStepOf, restStepOf } from '../generators/spanGewinde.ts'
import { CENTRE_FORMULA, G, PIECES, backStepOf, carriesStepOf, changesOf, clear, cutOf, cutText, d1Step, loadStepOf, massStepOf, sizeStep, sizesText } from '../generators/spanZentrier.ts'
import { METRICS, coneHeight, coreDepth, fullDepth, maxThread } from '../thread.ts'
import { centreLoadOpenId, holeId } from '../turnFigures.ts'
import { examBuilder, followItem, openItem, ownValue, positive, pull, rowItems, stepItem, stepOf, weighted, without } from './shared.ts'

// die lange Formel in eine eigene Zeile: Am Handy bräche sie sonst mitten im Produkt um
const ownLine = (text: string) => text.replace(` ${CENTRE_FORMULA} `, () => `\n${CENTRE_FORMULA}\n`)

// Klausuraufgabe 10 „Drehen und Schleifen“ (M15 Schritt 4), 8 Punkte. In den Prüfungen wechseln viele kleine Teile mit einer großen
// Aufgabe (docs/PLAN-M15.md):
// - klein: Freistich (3), Gewindegrundloch (3), Zentrierbohrung oder Drehteil (2)
// - spitzen: Zentrierbohrung nachrechnen (5), Freistich (3)
// - loch: Tiefe eines Gewindegrundlochs rechnen (4), Freistich (2), Zentrierbohrung oder Drehteil (2)

export const TASK10_POINTS = 8
const COURSE = 'kon-spanteile'
const HALF = 0.5

type Part = { readonly prompt: string; readonly items: readonly ExamItem[]; readonly form: string }
const mm = (x: number) => withUnit(x, 'mm')

// ---------------------------------------------------------------- Freistich

const UNDERCUT_KEYS = [
  ['auslauf', 'Die Schleifscheibe kann frei auslaufen, der Sitz wird bis ans Ende maßhaltig'],
  ['kerbe', 'Der runde Grund der Rille macht den Übergang weniger scharf, die Kerbwirkung sinkt'],
  ['anlage', 'Das Gegenstück kommt bis an die Schulter und liegt dort an'],
] as const
const UNDERCUT_WHY = ex('Ohne Rille käme die runde Kante der Scheibe nicht bis in die Ecke. Stehen bliebe eine Rundung, an der das Gegenstück anstößt. Eine scharfe Ecke wäre wegen der Kerbwirkung keine Lösung.', 'Scheibe läuft aus, Kerbwirkung sinkt, Gegenstück liegt an.')
const reasons = (id: string, points: 1 | 2): ExamItem =>
  openItem({
    id, title: 'Zweck', points,
    question: `Wozu dient ein Freistich an einer Welle? Nenne ${points === 1 ? 'einen Grund' : 'zwei Gründe'}.`,
    keys: UNDERCUT_KEYS.map(([key, text]) => [key, text, 1] as const),
    note: points === 1 ? 'Einer davon genügt.' : 'Zwei davon genügen.', why: UNDERCUT_WHY, cards: ['kon-freistich'],
  })

// Woran man die Ursache erkennt (Ziele aus freistich-grund)
const CAUSE_WHY: Readonly<Record<string, string>> = {
  auslauf: 'Die Scheibe hatte in der Ecke keinen Platz zum Auslaufen. Das zeigt sich am Maß neben der Schulter oder an der Scheibe selbst.',
  kerbe: 'Risse beginnen dort, wo die Spannung am größten ist. Das ist eine scharfe Innenecke.',
  anlage: 'Eine Rundung in der Ecke hält das Gegenstück auf Abstand.',
}

function undercut(rng: Rng, id: string, points: 2 | 3): Part | null {
  const kind = weighted(rng, points === 3 ? { form: 3, stelle: 3, faelle: 2 } : { form: 3, stelle: 3, faelle: 0 })
  if (kind === 'form') {
    const calc = pull(rng, COURSE, 'freistich-form', 2)
    if (!calc) return null
    return {
      prompt: 'An einer abgesetzten Welle wird geschliffen.',
      // Der Fall sagt oft, dass etwas an der Schulter anliegt: Er kommt erst nach den Gründen
      items: [reasons(`${id}-gruende`, points === 3 ? 2 : 1), stepItem(stepOf(calc, 'freistich-wahl'), { id: `${id}-form`, points: 1, dependsOn: [`${id}-gruende`], hideQuestion: true })],
      form: `form-${calc.form.split(':')[2]}`,
    }
  }
  if (kind === 'stelle') {
    const calc = pull(rng, COURSE, 'freistich-stelle', 2)
    if (!calc) return null
    const spot = stepOf(calc, 'freistich-tippen')
    return {
      prompt: 'Das Bild zeigt eine Welle. Geschliffene Flächen sind farbig gezeichnet.',
      items: [
        stepItem(spot, { id: `${id}-stelle`, points: 1, title: 'Stelle', figure: spot.figure }),
        stepItem(stepOf(calc, 'freistich-stelle-form'), { id: `${id}-form`, points: 1, question: 'Welcher Freistich gehört an diese Stelle?' }),
        ...(points === 3 ? [reasons(`${id}-gruende`, 1)] : []),
      ],
      form: `stelle-${calc.form.split(':').at(-1)}`,
    }
  }
  const calc = pull(rng, COURSE, 'freistich-grund', 2)
  if (!calc) return null
  const causes = stepOf(calc, 'freistich-ursachen')
  return {
    prompt: 'An den Absätzen mehrerer Wellen gab es Ärger. Ordne jedem Fall zu, was an der Ecke schiefging.',
    items: [
      ...rowItems(causes, `${id}-fall`, HALF, (row, i) => ({ title: `Fall ${i + 1}`, question: row }), {
        explain: (answer) => ex(CAUSE_WHY[answer], CAUSE_WHY[answer]),
      }),
      stepItem(stepOf(calc, 'freistich-abhilfe'), { id: `${id}-abhilfe`, points: 1 }),
    ],
    form: `faelle-${calc.form.split(':')[2].split('+')[0]}`,
  }
}

// ---------------------------------------------------------------- Gewindegrundloch

const HOLE = ['kon-grundloch', 'kon-grundlochtiefe']
// Was die Zeichnung ebenso richtig macht wie die Abhilfe aus der geführten Aufgabe
const ALSO_FIX: Readonly<Record<string, string>> = {
  voll: 'das Gewinde kürzer ausführen, am Grund einen Gewindefreistich vorsehen oder ganz durch die Wand bohren',
  tiefer: 'das Kernloch tiefer bohren als das Gewinde oder ganz durch die Wand bohren',
  kegel: 'das Kernloch tiefer bohren, sodass der Kegel unter dem Gewinde liegt, oder ganz durch die Wand bohren',
  flach: 'ganz durch die Wand bohren, dann gibt es keinen Grund',
}

// drei kleine Fragen: Zeichnung prüfen, Zeichnung skizzieren oder Restwand rechnen
function smallHole(rng: Rng, id: string, key: string): Part | null {
  const kind = weighted(rng, { pruefen: 3, skizze: 2, rechnen: 3 })
  const x = rng.pick(METRICS)
  const place = rng.pick(PLACES)
  const thread = rng.pick([1.5, 2, 2.5]) * x.m
  if (kind === 'pruefen') {
    const calc = pull(rng, COURSE, 'grundloch-fehler', 3, (c) => !c.form.endsWith(':gut'))
    if (!calc) return null
    const [flaw, effect, fix] = ['grundloch-pruefen', 'grundloch-folge', 'grundloch-abhilfe'].map((s) => stepOf(calc, s))
    const right = (s: typeof flaw) => s.choices.find((c) => c.correct)!.content
    // „Wie muss man sie ändern?“ steht daneben: Alles in Ordnung kann die Zeichnung also nicht sein
    const asked = without(flaw, NOTHING)
    if (!asked) return null
    return {
      prompt: 'Die Zeichnung zeigt ein Gewindegrundloch im Schnitt.',
      items: [
        stepItem({ ...asked, explanation: ex(`${right(flaw)}. ${right(effect)}.`, `${right(flaw)}.`) }, { id: `${id}-pruefen`, points: 1, figure: flaw.figure }),
        openItem({
          id: `${id}-folge`, title: 'Folge und Abhilfe', points: 2, question: 'Was passiert in der Werkstatt, wenn man sich an diese Zeichnung hält? Wie muss man sie ändern?',
          keys: [
            ['folge', right(effect), 1],
            ['abhilfe', `${right(fix)}. Auch richtig: ${ALSO_FIX[calc.form.split(':').at(-1)!]}`, 1],
          ],
          why: fix.explanation, cards: HOLE, ...(calc.task.resultFigure ? { solution: calc.task.resultFigure } : {}),
        }),
      ],
      form: `pruefen-${calc.form.split(':').slice(3).join('-')}`,
    }
  }
  const wall = Math.ceil(ratToNumber(fullDepth(rat(thread), x))) + rng.pick([4, 5, 6, 8])
  if (kind === 'skizze')
    return {
      prompt: `${place}: In eine ${mm(wall)} dicke Wand kommt ein Gewinde M${x.m} als Grundloch.`,
      items: [
        openItem({
          id: `${id}-skizze`, title: 'Skizze', points: 3, question: 'Skizziere das Loch mit Gewinde im Schnitt. Zeige, worauf es für die Fertigung ankommt.',
          keys: [
            ['tiefer', 'Das Kernloch ist tiefer als das Gewinde, denn der Gewindebohrer braucht unten Platz zum Auslaufen', 1],
            ['kegel', 'Unten läuft das Kernloch spitz zu, wie die Spitze des Bohrers', 1],
            ['wand', 'Unter der Spitze bleibt noch Wand stehen', HALF],
            ['weite', 'Das Kernloch ist enger als das Gewinde', HALF],
          ],
          solution: holeId(x.m, thread, wall), note: 'Auf genaue Maße kommt es nicht an.',
          why: ex('Zuerst wird das Kernloch gebohrt, dann das Gewinde geschnitten. Der Gewindebohrer ist vorn angeschnitten, dort ist das Gewinde noch nicht voll. Darum muss er tiefer eintauchen, als das nutzbare Gewinde reicht.', 'Erst bohren, dann schneiden: Unter dem Gewinde bleibt Platz, unten eine Spitze.'),
          cards: HOLE,
        }),
      ],
      form: `skizze-m${x.m}`,
    }
  const [depth, cone] = [coreDepth(rat(thread), x.runout), coneHeight(x.core)]
  const ids = { depth: `${id}-kernloch`, cone: `${id}-kegel` }
  const a = depthStepOf(rng, x, thread, { id: 'tiefe-kernloch', question: 'Wie tief muss das Kernloch mindestens gebohrt werden?' })
  const b = coneStepOf(rng, x)
  const c = restStepOf(rng, x, { wall, thread, depth, cone })
  if (!a || !b || !c) return null
  return {
    prompt: `${place}: In eine Wand kommen ${mm(thread)} nutzbares Gewinde. ${given(x)} ${CONE_RULE}`,
    items: [
      stepItem(a, { id: ids.depth, points: 1 }),
      stepItem(b, { id: ids.cone, points: 1 }),
      followItem(key, c, { id: `${id}-rest`, points: 1, dependsOn: [ids.depth, ids.cone] }, (chosen, own) => {
        const [d, k] = [ownValue(chosen, ids.depth), ownValue(chosen, ids.cone)]
        return d && k && ratToNumber(d) + ratToNumber(k) < wall ? restStepOf(own, x, { wall, thread, depth: d, cone: k }) : null
      }),
    ],
    form: `rechnen-m${x.m}-${thread / x.m}`,
  }
}

// vier Rechenfragen: Kernloch, Kegel, größte Gewindelänge, Entscheidung
function deepHole(rng: Rng, id: string, key: string): Part | null {
  const x = rng.pick(METRICS)
  const place = rng.pick(PLACES)
  const wall = Math.round(x.m * rng.pick([2.5, 3, 3.5])) + x.runout
  const rest = rng.pick([3, 4, 5])
  const most = maxThread(wall, rest, x)
  const max = ratToNumber(most)
  const fits = rng.chance(0.5)
  const need = Math.round(max * (fits ? rng.pick([0.75, 0.85]) : rng.pick([1.15, 1.3])))
  if (max < 1.2 * x.m || need < x.m || Math.abs(need / max - 1) < 0.08) return null
  // Wäre das Kernloch zufällig so tief wie die Wand dick, stünde sein Ergebnis schon im Text
  if (ratToNumber(coreDepth(rat(need), x.runout)) === wall) return null
  const a = depthStepOf(rng, x, need, { id: 'tiefe-kernloch', question: `Die Schraube braucht ${mm(need)} nutzbares Gewinde. Wie tief müsste das Kernloch dafür sein?` })
  const b = coneStepOf(rng, x)
  const c = maxStepOf(rng, x, { wall, rest, cone: coneHeight(x.core) })
  if (!a || !b || !c) return null
  const ids = { cone: `${id}-kegel`, max: `${id}-groesste` }
  return {
    prompt: `${place}: Die Wand ist ${mm(wall)} dick, darin soll ein Gewindegrundloch Platz finden. ${given(x)} ${CONE_RULE}`,
    items: [
      stepItem(a, { id: `${id}-kernloch`, points: 1 }),
      stepItem(b, { id: ids.cone, points: 1 }),
      followItem(key, c, { id: ids.max, points: 1, dependsOn: [ids.cone] }, (chosen, own) => {
        const k = ownValue(chosen, ids.cone)
        return k && wall - rest - x.runout - ratToNumber(k) > 0 ? maxStepOf(own, x, { wall, rest, cone: k }) : null
      }),
      followItem(key, fitsStepOf(rng, need, most), { id: `${id}-reicht`, points: 1, paper: true, dependsOn: [ids.max] }, (chosen, own) => {
        const m = ownValue(chosen, ids.max)
        return m && fitsStepOf(own, need, m)
      }),
    ],
    form: `m${x.m}-${place}-${fits ? 'ja' : 'nein'}`,
  }
}

// ---------------------------------------------------------------- Zentrierbohrung und Drehteil

function smallCentre(rng: Rng, id: string): Part | null {
  const kind = weighted(rng, { formen: 2, wahl: 3, einfluss: 2, drehteil: 3 })
  if (kind === 'formen' || kind === 'wahl') {
    const calc = pull(rng, COURSE, 'zentrier-form', 2)
    if (!calc) return null
    if (kind === 'wahl')
      return {
        prompt: 'Zentrierbohrungen gibt es in mehreren Formen, mit und ohne Schutzsenkung.',
        items: [
          stepItem(stepOf(calc, 'zentrier-wahl'), { id: `${id}-wahl`, points: 1 }),
          openItem({
            id: `${id}-schutz`, title: 'Schutzsenkung', points: 1, question: 'Wozu dient die Schutzsenkung, und was wäre ohne sie die Folge?',
            keys: [
              ['schutz', 'Sie schützt die Lauffläche, an der die Spitze greift, vor Schlägen', HALF],
              ['folge', 'Mit einer beschädigten Lauffläche läuft das Teil beim nächsten Spannen nicht mehr rund', HALF],
            ],
            why: ex('Stößt das Teil an seiner Stirnfläche an, trifft es nur die Senkung. Die Lauffläche dahinter bleibt heil, und das Teil läuft auch beim nächsten Spannen rund.', 'Schläge treffen nur die Senkung, die Lauffläche bleibt heil.'),
            cards: ['kon-zentrierformen'],
          }),
        ],
        form: `wahl-${calc.form.split(':').at(-1)}`,
      }
    const step = stepOf(calc, 'zentrier-formen')
    const lines = step.explanation.detailed.split('\n')
    return {
      prompt: 'Das Bild zeigt vier Zentrierbohrungen im Schnitt.',
      items: rowItems(step, `${id}-form`, HALF, (row) => ({ title: row, question: `Was erkennst du an ${row}?` }), {
        figure: step.figure!,
        explain: (_, row) => {
          const line = lines[Number(row.slice(-1)) - 1]
          return ex(line, line)
        },
      }),
      form: 'formen',
    }
  }
  if (kind === 'einfluss') {
    const calc = pull(rng, COURSE, 'zentrier-einfluss', 3)
    if (!calc) return null
    const step = stepOf(calc, 'zentrier-einfluss')
    const lines = step.explanation.detailed.split('\n')
    return {
      prompt: `${ownLine(calc.task.situation!)} Eine Bedingung ändert sich, alles andere bleibt. Was gilt für die Zentrierbohrung?`,
      items: rowItems(step, `${id}-fall`, HALF, (row, i) => ({ title: `Fall ${i + 1}`, question: `${row}.` }), {
        explain: (_, row) => {
          const line = lines[Number(row.slice(-1)) - 1]
          return ex(line, line)
        },
      }),
      form: `einfluss-${calc.form.split(':')[2].split('+')[0]}`,
    }
  }
  const calc = pull(rng, COURSE, 'dreh-stelle', 3)
  if (!calc) return null
  const step = stepOf(calc, 'dreh-abhilfen')
  const lines = step.explanation.detailed.split('\n')
  return {
    prompt: 'Das Bild zeigt vier Stellen an Drehteilen. Entscheide zu jeder, ob und wie sie besser gestaltet wird.',
    items: rowItems(step, `${id}-stelle`, HALF, (row) => ({ title: row, question: `Was änderst du an ${row}?` }), {
      figure: step.figure!,
      explain: (_, row) => {
        const line = lines[Number(row.slice(-1)) - 1]
        return ex(line, line)
      },
    }),
    form: `dreh-${calc.form.split(':')[2].split('+').slice(0, 2).join('-')}`,
  }
}

const CENTRE_LEAD = ownLine(`Formel: ${CENTRE_FORMULA} mit $F_{G1}$ in $\\text{N}$ und Maßen in $\\text{mm}$.`)

// Zentrierbohrung nachrechnen: auslegen und mit neuer Bedingung, oder rückwärts zur größten Masse
function bigCentre(rng: Rng, id: string, key: string): Part | null {
  const piece = rng.pick(PIECES)
  const cut = cutOf(rng)
  const lead = `${piece} zwischen zwei Spitzen. ${cutText(cut)}`
  if (rng.chance(0.6)) {
    const mass = rng.pick([20, 30, 40, 50, 60, 80, 100, 120, 150])
    const force = roundTo((mass * G) / 2, 0)
    const change = rng.pick(changesOf(cut))
    const [d1, after] = [centreD1(force, cut), centreD1(force, change.cut)]
    if (!clear(ratToNumber(d1)) || !clear(ratToNumber(after))) return null
    const newSpec = { id: 'zentrier-neu', title: 'Neue Bedingung', question: `${change.text} Welches $d_1$ ist jetzt nötig? Runde wieder auf zwei Stellen.` }
    const steps = [loadStepOf(rng, mass), d1Step(rng, force, cut, { id: 'zentrier-d1' }), sizeStep(rng, d1), d1Step(rng, force, change.cut, newSpec)]
    if (steps.some((s) => !s)) return null
    const [load, d1At, size, next] = steps as NonNullable<(typeof steps)[number]>[]
    const ids = { load: `${id}-kraft`, d1: `${id}-d1` }
    return {
      prompt: `${lead} Das Teil wiegt ${withUnit(mass, 'kg')}, $g = 9{,}81\\,\\text{m/s}^2$. ${CENTRE_LEAD} ${sizesText(SIZES)}`,
      items: [
        stepItem(load, { id: ids.load, points: 1, figure: centreLoadOpenId }),
        followItem(key, d1At, { id: ids.d1, points: 2, dependsOn: [ids.load] }, (chosen, own) => {
          const f = ownValue(chosen, ids.load)
          return f && d1Step(own, f, cut, { id: 'zentrier-d1' })
        }),
        followItem(key, size, { id: `${id}-groesse`, points: 1, paper: true, dependsOn: [ids.d1] }, (chosen, own) => {
          const d = ownValue(chosen, ids.d1)
          return d && nextSize(ratToNumber(d)) ? sizeStep(own, d) : null
        }),
        followItem(key, next, { id: `${id}-neu`, points: 1, dependsOn: [ids.load] }, (chosen, own) => {
          const f = ownValue(chosen, ids.load)
          return f && d1Step(own, f, change.cut, newSpec)
        }),
      ],
      form: `auslegen-${change.id}-${cut.rm}-${piece}`,
    }
  }
  const size = rng.pick([2.5, 3.15, 4, 5, 6.3])
  const force = ratToNumber(roundTo(maxForce(size, cut), 0))
  if (force < 60 || force > 6000) return null
  const kg = (2 * force) / G
  const carries = rng.chance(0.5)
  const actual = Math.round((kg * (carries ? rng.pick([0.6, 0.75, 0.85]) : rng.pick([1.2, 1.4, 1.7]))) / 5) * 5
  if (actual < 10 || Math.abs(actual / kg - 1) < 0.1) return null
  const [back, mass] = [backStepOf(rng, size, cut), massStepOf(rng, force)]
  if (!back || !mass) return null
  const ids = { force: `${id}-kraft`, mass: `${id}-masse` }
  return {
    prompt: `${lead} $g = 9{,}81\\,\\text{m/s}^2$. ${CENTRE_LEAD}`,
    items: [
      stepItem(back, { id: ids.force, points: 2, figure: centreLoadOpenId }),
      followItem(key, mass, { id: ids.mass, points: 2, question: 'Wie viel Kilogramm darf das ganze Teil höchstens wiegen? Runde auf ganze Kilogramm.', dependsOn: [ids.force] }, (chosen, own) => {
        const f = positive(chosen, ids.force)
        return f ? massStepOf(own, f) : null
      }),
      followItem(key, carriesStepOf(rng, actual, kg), { id: `${id}-traegt`, points: 1, paper: true, dependsOn: [ids.mass] }, (chosen, own) => {
        const m = positive(chosen, ids.mass)
        return m ? carriesStepOf(own, actual, m) : null
      }),
    ],
    form: `rueckwaerts-${size}-${carries}-${cut.rm}`,
  }
}

// ---------------------------------------------------------------- Aufgabe

const part = (id: string, p: Part): ExamPart => ({ id, prompt: p.prompt, points: p.items.reduce((sum, x) => sum + x.points, 0), items: p.items })

const attempt = (rng: Rng, key: string): ExamTask | null => {
  const kind = weighted(rng, { klein: 4, spitzen: 3, loch: 3 })
  const parts =
    kind === 'klein'
      ? [undercut(rng, 'a', 3), smallHole(rng, 'b', key), smallCentre(rng, 'c')]
      : kind === 'spitzen'
        ? [bigCentre(rng, 'a', key), undercut(rng, 'b', 3)]
        : [deepHole(rng, 'a', key), undercut(rng, 'b', 2), smallCentre(rng, 'c')]
  if (parts.some((p) => !p)) return null
  const all = parts as Part[]
  return {
    title: 'Drehen und Schleifen',
    intro: `${all.length === 3 ? 'Drei' : 'Zwei'} Teile zur Gestaltung von Dreh- und Schleifteilen. Sie hängen nicht voneinander ab.`,
    givenLatex: '',
    note: '',
    parts: all.map((p, i) => part('abc'[i], p)),
    form: `kon10|${kind}|${all.map((p) => p.form).join('|')}`,
  }
}

// Klausuraufgabe 10 zur Nummer seed (gleiche Nummer, gleiche Aufgabe)
export const buildTask10 = examBuilder(10, attempt)
