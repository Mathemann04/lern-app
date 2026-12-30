import type { ExamItem, ExamPart, ExamTask } from '../../exam/types.ts'
import type { GuidedStep } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import { type Rational, rat, ratAdd, ratMul, ratSub, ratToNumber } from '../../rational.ts'
import { bendHoleId, profileId, unfoldId } from '../bendFigures.ts'
import { type Profile, flatLength, minHole, minLeg, tableDeduction, tableFactor } from '../bending.ts'
import { type WorkWrong, METALS, degTex, f, mmTex, r100, resultTex, sheetPart, texOf, workStep } from '../generators/bendShared.ts'
import { BOTH_FORMULA, INDEX, SHAPES, SPRING_ANGLES, TRIAL_ANGLES, probeStep, toolAngleStep, toolRadiusStep } from '../generators/biegenFeder.ts'
import { BEND_SHEETS, FLAT_FORMULA, flatStep, randomProfile } from '../generators/biegenZuschnitt.ts'
import { HOLES, HOLE_SHEETS, centreStep, foundStep, holeOkStep, holeStep } from '../generators/blechMasse.ts'
import { ex, konChoices } from '../generators/shared.ts'
import { examBuilder, followItem, openItem, ownValue, positive, pull, rowItems, stepItem, stepOf, valueOfContent, weighted } from './shared.ts'

// Klausuraufgabe 9 „Blechteil: Biegen, Zuschnitt und Stanzen“ (M15 Schritt 5), 8 Punkte (docs/PLAN-M15.md):
// a) Zuschnitt aus Außenmaßen, danach begründen, einen Schenkel anfügen oder einen Streifen prüfen (3)
// b) Rückfederung (Probe, Winkel, Radius oder Einflüsse), kleinster Biegeradius oder Biegefehler (2)
// c) Loch neben der Biegung prüfen oder bemaßen, Stellen ändern oder Regeln mit Grund (3)
// Die Formeln für Rückfederung und gestreckte Länge stehen dabei wie in der Prüfung, die anderen nicht. Stanzen kommt mit Schritt 10.

export const TASK9_POINTS = 8
const [BIEGEN, TEILE] = ['kon-biegen', 'kon-umformteile']
const HALF = 0.5
// Beim Biegen wird auf 0,1 mm bzw. 0,1° geprüft: Ein eigenes Zwischenergebnis zählt schon bei kleinem Unterschied als eigenes
const SAME = 0.0001
// falsche Antworten müssen in der Klausur deutlich daneben liegen
const APART = 0.035

type Part = { readonly prompt: string; readonly items: readonly ExamItem[]; readonly form: string }

// Rechenschritt für die Klausur: nur Ergebnisse zur Wahl, der Rechenweg verriete die Formel. null: zu wenige Antworten bleiben übrig
function bare(step: GuidedStep | null): GuidedStep | null {
  if (!step) return null
  const cut = step.choices.map((c) => ({ ...c, content: `$${c.content.slice(1).split(/ (?:=|\\approx) /).at(-1)!}` }))
  const value = (content: string) => {
    const v = valueOfContent(content)
    return v && ratToNumber(v)
  }
  const right = cut.find((c) => c.correct)!
  const kept = [right]
  for (const c of cut) {
    const x = value(c.content)
    if (!c.correct && x !== null && kept.every((k) => Math.abs(x / value(k.content)! - 1) > APART)) kept.push(c)
  }
  return value(right.content) !== null && kept.length >= 3 ? { ...step, choices: cut.filter((c) => kept.includes(c)) } : null
}

// ---------------------------------------------------------------- a) Zuschnitt

const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0)

// ein weiterer Schenkel am Ende: ein Außenmaß dazu, ein Ausgleichswert mehr ab
function addedStep(rng: Rng, length: Rational, leg: number, v: Rational): GuidedStep | null {
  const [L, B, V] = [texOf(length, 1), texOf(leg), texOf(v)]
  const value = ratSub(ratAdd(length, rat(leg)), v)
  return workStep(rng, {
    id: 'zuschnitt-anbau',
    title: 'Ein Schenkel mehr',
    question: `Am Ende kommt ein weiterer Schenkel mit ${mmTex(leg)} Außenmaß dazu, wieder um 90° gebogen. Die übrigen Außenmaße bleiben. Wie lang wird der Zuschnitt jetzt?`,
    correct: { setup: `${L} + ${B} - ${V}`, value },
    unit: 'mm',
    digits: 1,
    wrongs: rng.shuffle<WorkWrong>([
      { rule: 'kon-zuschnitt-ohne', setup: `${L} + ${B}`, value: ratAdd(length, rat(leg)), why: ex('Mit dem Schenkel kommt auch eine Biegung dazu. Je Biegung wird etwas abgezogen.', 'Mit dem Schenkel kommt auch eine Biegung dazu.') },
      { rule: 'kon-zuschnitt-plus', setup: `${L} + ${B} + ${V}`, value: ratAdd(ratAdd(length, rat(leg)), v) },
      { rule: 'kon-zuschnitt-schenkel', setup: f`${L} + ${B} - 2 \cdot ${V}`, value: ratSub(value, v), why: ex('Es kommt nur eine Biegung dazu, die anderen sind schon abgezogen.', 'Es kommt nur eine Biegung dazu.') },
      { rule: 'kon-zuschnitt-einmal', setup: `${L} - ${V}`, value: ratSub(length, v), why: ex('Abgezogen hast du richtig, aber der neue Schenkel selbst fehlt noch.', 'Der neue Schenkel selbst fehlt noch.') },
      { rule: 'kon-zuschnitt-ohne', setup: L, value: length, why: ex('Für den neuen Schenkel braucht man mehr Blech als vorher.', 'Der neue Schenkel braucht mehr Blech.') },
    ]),
    hint: 'Was kommt in der Formel dazu, und was wird einmal mehr abgezogen?',
    explanation: ex(`Ein Außenmaß kommt dazu und eine Biegung: $${L} + ${B} - ${V} ${resultTex(value, 1)}$.`, `$${L} + ${B} - ${V} ${resultTex(value, 1)}$.`),
    cards: ['kon-zuschnitt'],
  })
}

const ENOUGH = 'Ja, es bleibt etwas übrig'
const SHORT = 'Nein, es fehlt ein Stück'
function stripStep(rng: Rng, strip: number, count: number, length: Rational): GuidedStep {
  const need = ratMul(length, rat(count))
  const ok = ratToNumber(need) <= strip
  const L = texOf(length, 1)
  return {
    id: 'zuschnitt-streifen',
    title: 'Reicht der Streifen?',
    question: `Im Lager liegt ein ${mmTex(strip)} langer Streifen. Reicht er für $${count}$ Zuschnitte hintereinander? Der Schnittspalt zählt nicht.`,
    choices: konChoices(rng, { content: ok ? ENOUGH : SHORT }, [
      { content: ok ? SHORT : ENOUGH, mis: ok ? 'kon-mis-bi-summe' : 'kon-zuschnitt-schenkel', why: ex('Nimm deine Länge mal die Stückzahl und vergleiche mit dem Streifen.', 'Deine Länge mal Stückzahl mit dem Streifen vergleichen.') },
      { content: 'Ja, das Blech wird beim Biegen länger', mis: 'kon-mis-bi-zugabe', why: ex('Der Streifen muss reichen, bevor gebogen wird. Danach wächst kein Blech mehr nach.', 'Der Streifen muss schon vor dem Biegen reichen.') },
    ]),
    hint: 'Wie viel Länge brauchen alle Zuschnitte zusammen?',
    explanation: ex(`Gebraucht werden $${count} \\cdot ${L} ${resultTex(need, 1)}$, vorhanden sind ${mmTex(strip)}.`, `Gebraucht $${count} \\cdot ${L} ${resultTex(need, 1)}$.`),
    cards: ['kon-zuschnitt'],
  }
}

function blank(rng: Rng, id: string, key: string): Part | null {
  const sheet = rng.pick(BEND_SHEETS.filter(([s]) => s >= 1.5))
  const formId = rng.pick(['u', 'z', 'hut', 'hut', 'c', 'aussen', 'innen'])
  const p: Profile | null = randomProfile(rng, formId, sheet, [20, 90])
  if (!p) return null
  const [s, r] = sheet
  const v = tableDeduction(r, s)
  const n = p.turns.length
  const length = flatLength(p.legs, n, v)
  const first = bare(flatStep(rng, p, v, { id: 'zuschnitt-laenge' }))
  if (!first) return null
  const ids = { length: `${id}-laenge` }
  const V = texOf(v)
  // an ein Profil, das sich nach innen schließt, passt kein weiterer Schenkel
  const next = weighted(rng, { grund: 3, anbau: formId === 'c' || formId === 'innen' ? 0 : 5, streifen: 3 })
  const third = ((): ExamItem | null => {
    if (next === 'grund')
      return openItem({
        id: `${id}-grund`, title: 'Begründung', points: 1,
        question: 'Warum zieht man für jede Biegung etwas ab, wenn man die Außenmaße zusammenzählt?',
        keys: [
          ['doppelt', 'Zwei Außenmaße gehen beide bis in die äußere Ecke, dort zählt etwas doppelt', HALF],
          ['bogen', 'Das Blech läuft an der Ecke im Bogen, sein Weg ist kürzer als der entlang der Maße', HALF],
        ],
        solution: unfoldId(p),
        why: ex('An jeder Ecke überdecken sich zwei Außenmaße, und das Blech kürzt die Ecke im Bogen ab. Der Ausgleichswert zieht genau diesen Unterschied ab, je Biegung einmal.', 'Die Maße gehen bis in die Ecke, das Blech läuft im Bogen.'),
        cards: ['kon-zuschnitt'],
      })
    if (next === 'anbau') {
      const leg = rng.pick([15, 20, 25, 30, 35, 40, 45].filter((l) => l >= ratToNumber(minLeg(rat(r)))))
      const step = bare(addedStep(rng, length, leg, v))
      return (
        step &&
        followItem(key, step, { id: `${id}-anbau`, points: 1, dependsOn: [ids.length] }, (chosen, own) => {
          const l = ownValue(chosen, ids.length)
          return l && bare(addedStep(own, l, leg, v))
        }, SAME)
      )
    }
    const count = rng.pick([2, 3, 4, 5])
    const need = ratToNumber(length) * count
    const total = sum(p.legs) * count
    // reicht nur mit der richtigen Länge, nicht mit der Summe der Außenmaße; oder reicht wirklich nicht
    const strip = Math.round(rng.chance(0.5) ? need + (total - need) * rng.pick([0.3, 0.5, 0.7]) : need - (total - need) * rng.pick([0.2, 0.4]))
    if (Math.abs(strip - need) < 1 || Math.abs(strip - total) < 1) return null
    return followItem(key, stripStep(rng, strip, count, length), { id: `${id}-streifen`, points: 1, paper: true, dependsOn: [ids.length] }, (chosen, own) => {
      const l = ownValue(chosen, ids.length)
      return l && stripStep(own, strip, count, l)
    }, SAME)
  })()
  if (!third) return null
  const part = sheetPart(rng)
  return {
    prompt: `${part} aus ${mmTex(s)} dickem Blech, Innenradius überall ${mmTex(r)}. Das Bild zeigt das Profil mit Außenmaßen in mm. Aus der Tabelle: $v = ${V}\\,\\text{mm}$ je Biegung um 90°. Formel: ${FLAT_FORMULA}.`,
    items: [stepItem({ ...first, question: 'Wie lang ist der Zuschnitt?' }, { id: ids.length, points: 2, figure: profileId(p, 'aussen') }), third],
    form: `${next}-${formId}-${s}`,
  }
}

// ---------------------------------------------------------------- b) Rückfederung, Biegeradius, Biegefehler

type Second = Part & { readonly kind: 'probe' | 'beides' | 'einfluss' | 'radius' | 'fehler'; readonly faults?: readonly string[] }

function second(rng: Rng, id: string, key: string): Second | null {
  const kind = weighted(rng, { probe: 4, beides: 2, einfluss: 2, radius: 4, fehler: 2 })
  if (kind === 'einfluss') {
    const calc = pull(rng, BIEGEN, 'rueckfedern-einfluss', 3)
    if (!calc) return null
    const step = stepOf(calc, 'rueckfedern-einfluss')
    const lines = step.explanation.detailed.split('\n')
    return {
      kind,
      prompt: 'Beim Biegen ändert sich jeweils nur, was dasteht. Wie viel federt das Blech danach zurück?',
      items: rowItems(step, `${id}-fall`, HALF, (row, i) => ({ title: `Fall ${i + 1}`, question: `${row}.` }), {
        explain: (_, row) => {
          const line = lines[Number(row.slice(-1)) - 1]
          return ex(line, line)
        },
      }),
      form: `einfluss-${calc.form.split(':')[2].split('+').slice(0, 2).join('-')}`,
    }
  }
  if (kind === 'fehler') {
    const calc = pull(rng, BIEGEN, 'biegefehler', 3, (c) => c.form.startsWith('biegefehler:3:cause'))
    if (!calc) return null
    const step = stepOf(calc, 'biegefehler-ursachen')
    const lines = step.explanation.detailed.split('\n')
    const faults = calc.form.split(':')[3].split('+')
    return {
      kind,
      faults,
      prompt: 'An vier Biegeteilen ist etwas schiefgegangen. Woher kommt der Fehler jeweils?',
      items: rowItems(step, `${id}-fehler`, HALF, (row, i) => ({ title: `Teil ${i + 1}`, question: `${row}.` }), {
        explain: (_, row) => {
          const line = lines[Number(row.slice(-1)) - 1]
          return ex(line, line)
        },
      }),
      form: `fehler-${faults.join('-')}`,
    }
  }
  if (kind === 'radius') {
    const calc = pull(rng, BIEGEN, 'biegeradius', 3)
    if (!calc) return null
    const [edge, min, thick] = ['biegeradius-kante', 'biegeradius-min', 'biegeradius-dicke'].map((x) => stepOf(calc, x))
    const asked = rng.pick(['kante', 'dicke'] as const)
    const radius = bare({ ...min, question: 'Beide Kanten bekommen denselben Innenradius. Wie groß muss er mindestens sein?' })
    const other = asked === 'kante' ? edge : bare(thick)
    if (!radius || !other) return null
    const figure = edge.figure
    return {
      kind,
      prompt: `${calc.task.situation!.split(' Im Lager')[0]} Das Bild zeigt, wie das Blech gewalzt wurde.`,
      items:
        asked === 'kante'
          ? [stepItem(other, { id: `${id}-kante`, points: 1, title: 'Kante', question: 'Welche Kante bestimmt, wie groß der gemeinsame Innenradius sein muss?', figure }), stepItem(radius, { id: `${id}-radius`, points: 1 })]
          : [stepItem(radius, { id: `${id}-radius`, points: 1, figure }), stepItem(other, { id: `${id}-dicke`, points: 1 })],
      form: `radius-${asked}-${calc.form.split(':').slice(3).join('-')}`,
    }
  }
  // Blech, Radius und Werkstoff müssen zusammenpassen und die Antworten weit genug auseinanderliegen: so lange ziehen, bis es stimmt
  const which = rng.pick(['winkel', 'werkzeug'] as const)
  for (let i = 0; i < 60; i++) {
    const found = springBack(rng, id, key, kind, which)
    if (found) return found
  }
  return null
}

function springBack(rng: Rng, id: string, key: string, kind: 'probe' | 'beides', which: 'winkel' | 'werkzeug'): Second | null {
  const [s, r] = rng.pick(SHAPES)
  const k = tableFactor(r, s, rng.pick(METALS))
  if (ratToNumber(k) < 0.89 || ratToNumber(k) > 0.965) return null
  const goal = rng.pick(SPRING_ANGLES)
  const angleOf = (own: Rng, x: Rational) => bare(toolAngleStep(own, x, goal, { id: 'rueckfedern-winkel', question: `Am Teil sollen ${degTex(goal)} bleiben. Welcher Biegewinkel $\\alpha_1$ gehört ans Werkzeug?` }))
  const radiusOf = (own: Rng, x: Rational) => bare(toolRadiusStep(own, x, r, s, { id: 'rueckfedern-radius', question: `Am Teil soll der Innenradius ${mmTex(r)} herauskommen. Welchen Innenradius $r_{i,1}$ braucht das Werkzeug?` }))
  const lead = `${sheetPart(rng)} aus ${mmTex(s)} dickem Blech.`
  const tail = `Formel: ${BOTH_FORMULA}. ${INDEX}`
  if (kind === 'beides') {
    const [angle, radius] = [angleOf(rng, k), radiusOf(rng, k)]
    if (!angle || !radius) return null
    return {
      kind,
      prompt: `${lead} Laut Tabelle ist $k_R = ${texOf(k)}$. ${tail}`,
      items: [stepItem(angle, { id: `${id}-winkel`, points: 1 }), stepItem(radius, { id: `${id}-werkzeug`, points: 1 })],
      form: `beides-${goal}-${s}-${r}`,
    }
  }
  const trial = rng.pick(TRIAL_ANGLES.filter((x) => x !== goal))
  const factor = bare(probeStep(rng, k, trial, goal, { id: 'rueckfedern-probe' }))
  const build = which === 'winkel' ? angleOf : radiusOf
  const next = build(rng, k)
  if (!factor || !next) return null
  const ids = { factor: `${id}-faktor` }
  return {
    kind,
    prompt: `${lead} Bei einer Probe biegt das Werkzeug bis ${degTex(trial)}. Nach dem Loslassen misst man am Blech ${degTex(ratMul(rat(trial), k))}. ${tail}`,
    items: [
      stepItem(factor, { id: ids.factor, points: 1 }),
      followItem(key, next, { id: `${id}-${which}`, points: 1, dependsOn: [ids.factor] }, (chosen, own) => {
        const x = ownValue(chosen, ids.factor)
        return x && build(own, x)
      }, SAME),
    ],
    form: `probe-${which}-${goal}-${s}`,
  }
}

// ---------------------------------------------------------------- c) Loch, Stellen, Regeln

const HOLE = ['kon-blech-loch']
const OUTSIDE = 'von der Außenfläche des anderen Schenkels bis zur Lochmitte'

function hole(rng: Rng, id: string, key: string): Part | null {
  const kind = weighted(rng, { pruefen: 3, mitte: 2 })
  const [s, r] = rng.pick(HOLE_SHEETS)
  const d = rng.pick(HOLES)
  const need = minHole(r100(r), r100(s))
  const x = ratToNumber(need)
  const part = sheetPart(rng)
  const least = bare(holeStep(rng, s, r, d, { id: 'blechloch-abstand', question: 'Wie weit muss der Lochrand mindestens von der Innenfläche des anderen Schenkels weg sein, damit das Loch rund bleibt?' }))
  if (!least) return null
  const lead = `${part}: ein Winkel aus ${mmTex(s)} dickem Blech, Innenradius ${mmTex(r)}, mit einem Loch von ${mmTex(d)} Durchmesser. Gebohrt wird vor dem Biegen.`
  const ids = { need: `${id}-abstand`, have: `${id}-vorhanden` }
  if (kind === 'pruefen') {
    const ok = rng.chance(0.45)
    const have = Math.round(x * (ok ? rng.pick([1.2, 1.4, 1.7]) : rng.pick([0.5, 0.65, 0.8])) * 2) / 2
    if (Math.abs(have / x - 1) < 0.08 || have < 1.5) return null
    const planned = have + s + d / 2
    const found = bare(foundStep(rng, planned, s, d, { id: 'blechloch-vorhanden', question: 'Wie weit ist der Lochrand laut Zeichnung von der Innenfläche des anderen Schenkels weg?' }))
    if (!found) return null
    const question = 'Bleibt das Loch beim Biegen rund?'
    return {
      prompt: `${lead} In der Zeichnung steht ${OUTSIDE}: ${mmTex(planned)}.`,
      items: [
        stepItem(found, { id: ids.have, points: 1 }),
        stepItem(least, { id: ids.need, points: 1 }),
        followItem(key, holeOkStep(rng, have, need, { id: 'blechloch-passt', question }), { id: `${id}-passt`, points: 1, paper: true, dependsOn: [ids.have, ids.need] }, (chosen, own) => {
          const [h, n] = [positive(chosen, ids.have), ownValue(chosen, ids.need)]
          return h && n ? holeOkStep(own, h, n, { id: 'blechloch-passt', question }) : null
        }),
      ],
      form: `pruefen-${ok ? 'ja' : 'nein'}-${s}-${r}`,
    }
  }
  const spec = { id: 'blechloch-mitte', question: `Welches Maß muss in der Zeichnung ${OUTSIDE} mindestens stehen?` }
  const centre = bare(centreStep(rng, s, r, d, spec))
  if (!centre) return null
  return {
    prompt: lead,
    items: [
      stepItem(least, { id: ids.need, points: 1 }),
      followItem(key, centre, { id: `${id}-mitte`, points: 1, dependsOn: [ids.need] }, (chosen, own) => {
        const n = ownValue(chosen, ids.need)
        return n && bare(centreStep(own, s, r, d, spec, undefined, n))
      }, SAME),
      openItem({
        id: `${id}-abhilfen`, title: 'Abhilfen', points: 1,
        question: 'An einem anderen Teil sitzt das Loch zu dicht an der Biegung und darf nicht versetzt werden. Nenne zwei Möglichkeiten, wie es trotzdem rund bleibt.',
        keys: [
          ['danach', 'Erst biegen, dann bohren. Auch richtig: klein vorbohren und nach dem Biegen auf Maß bohren', HALF],
          ['schlitz', 'Einen Schlitz oder eine Aussparung auf der Biegelinie vorsehen, dann wird am Loch nicht gezogen', HALF],
          ['radius', 'Innenradius oder Blechdicke kleiner wählen, solange der kleinste erlaubte Radius eingehalten ist', HALF],
          ['kleiner', 'Das Loch kleiner machen, dann ist sein Rand weiter weg', HALF],
        ],
        note: 'Zwei davon genügen.',
        why: ex('Verzogen wird das Loch, weil das Blech neben dem Bogen mitgedehnt wird. Entweder ist das Biegen schon vorbei, wenn gebohrt wird, oder die Dehnung erreicht das Loch nicht.', 'Nach dem Biegen bohren oder die Dehnung vom Loch fernhalten.'),
        cards: HOLE, solution: bendHoleId(s, r, d, x, true),
      }),
    ],
    form: `mitte-${s}-${r}-${d}`,
  }
}

// Was schiefgeht, wenn eine Stelle so ungünstig bleibt (Stellen aus kon/bendSpots.ts)
export const SPOT_HARM: Readonly<Record<string, string>> = {
  loch: 'Das Loch wird oval gezogen',
  schenkel: 'Der kurze Schenkel rutscht vom Werkzeug',
  absatz: 'In den Ecken des Absatzes reißt das Blech ein',
  kontur: 'An den Enden der Kante wird ein spitzer Zipfel gequetscht oder reißt ein',
  ecke: 'Das Blech staut sich in der Ecke und reißt ein',
  spitz: 'Am niedrigen Ende fasst das Werkzeug zu wenig Blech, der Schenkel verzieht sich',
  stufe: 'Die Stufe federt großenteils zurück',
  ueberbiegen: 'Der Schenkel stößt an, das Zurückfedern lässt sich nicht ausgleichen',
  biegungen: 'Jede unnötige Biegung kostet Zeit, und die Abweichungen summieren sich',
  radius: 'Zwischen den Bögen muss die Maschine umgerüstet werden',
  wulst: 'An den Enden der Kante quillt Blech heraus und stößt an',
  scharf: 'Der Bogen reißt außen auf',
}

function spots(rng: Rng, id: string): Part | null {
  const calc = pull(rng, TEILE, 'blech-stelle', 3)
  if (!calc) return null
  const step = stepOf(calc, 'blech-abhilfen')
  const lines = step.explanation.detailed.split('\n')
  const bad = step.match!.rows.filter((row) => row.answer !== 'keine')
  const rows = rowItems(step, `${id}-stelle`, HALF, (row) => ({ title: row, question: `Was änderst du an ${row}?` }), {
    figure: step.figure!,
    explain: (_, row) => {
      const line = lines[Number(row.slice(-1)) - 1]
      return ex(line, line)
    },
  })
  return {
    prompt: 'Das Bild zeigt vier Stellen an Biegeteilen. Entscheide zu jeder, ob und wie sie besser gestaltet wird.',
    items: [
      ...rows,
      openItem({
        id: `${id}-folgen`, title: 'Folgen', points: 1,
        question: 'Zwei Stellen waren ungünstig. Was geht dort schief, wenn sie so bleiben?',
        keys: bad.map((row) => [row.answer, `${row.content}: ${SPOT_HARM[row.answer]}`, HALF] as const),
        why: ex(bad.map((row) => lines[Number(row.id.slice(-1)) - 1]).join('\n'), bad.map((row) => `${row.content}: ${SPOT_HARM[row.answer]}.`).join('\n')),
        cards: step.cards, figure: step.figure!, dependsOn: rows.map((x) => x.id),
      }),
    ],
    form: `stellen-${calc.form.split(':')[2].split('+').slice(0, 2).join('-')}`,
  }
}

const RULES = [
  ['loch', 'Löcher von der Biegung weghalten, sonst werden sie oval gezogen'],
  ['schenkel', 'Schenkel lang genug machen, sonst liegen sie nicht auf dem Werkzeug auf'],
  ['stufe', 'Stufen höher machen, als das Blech dick ist, sonst federn sie großenteils zurück'],
  ['radius', 'Innen einen genügend großen Radius vorsehen, sonst reißt die Außenseite'],
  ['gleich', 'Überall denselben Radius wählen, dann genügt ein Werkzeug'],
  ['absatz', 'Die Biegekante neben einen Absatz legen, sonst reißt das Blech in dessen Ecken ein'],
  ['ecke', 'Ecken freischneiden, in denen sich zwei Biegekanten treffen, sonst staut sich dort das Blech'],
  ['rand', 'Den Rand senkrecht zur Biegekante führen und nicht spitz auslaufen lassen, sonst wird das Ende gequetscht'],
  ['platz', 'Platz zum Überbiegen lassen, sonst lässt sich das Zurückfedern nicht ausgleichen'],
  ['wenige', 'Mit wenigen Biegungen auskommen, denn jede kostet Zeit und bringt eine Abweichung mit'],
  ['walzen', 'Enge Biegekanten quer zur Walzrichtung legen, sonst reißt das Blech leichter'],
  ['grob', 'Einem Maß eine grobe Toleranz geben, es nimmt die Abweichungen der anderen auf'],
] as const
const rules = (id: string): Part => ({
  prompt: 'Ein Blechteil soll sich einfach und ohne Ausschuss biegen lassen.',
  items: [
    openItem({
      id: `${id}-regeln`, title: 'Regeln', points: 3, question: 'Nenne drei Regeln für die Gestaltung von Biegeteilen, jede mit ihrem Grund.',
      keys: RULES.map(([key, text]) => [key, text, 1] as const), note: 'Drei davon genügen. Einen Punkt gibt es nur für Regel und Grund zusammen.',
      why: ex('Jede Regel verhindert einen bestimmten Fehler. Wer an die Fehler denkt (Riss, Zurückfedern, verzogenes Loch, falsche Länge), kommt auf die Regeln.', 'Zu jeder Regel gehört ein Fehler, den sie verhindert.'),
      cards: ['kon-blech-kanten', 'kon-blech-mindestmasse', 'kon-blech-werkzeuge'],
    }),
  ],
  form: 'regeln',
})

// ---------------------------------------------------------------- Aufgabe

const none = (): never => {
  throw new Error('Frage ohne Vorgänger liest frühere Antworten')
}
function rightNumber(item: ExamItem, texts: readonly string[]): boolean {
  const build = item.build(none, none)
  return build.numeric !== undefined && texts.some((t) => t.includes(build.correct))
}
const part = (id: string, p: Part): ExamPart => ({ id, prompt: p.prompt, points: p.items.reduce((total, x) => total + x.points, 0), items: p.items })

const attempt = (rng: Rng, key: string): ExamTask | null => {
  const third = weighted(rng, { loch: 5, stellen: 3, regeln: 2 })
  const [a, b] = [blank(rng, 'a', key), second(rng, 'b', key)]
  const c = third === 'loch' ? hole(rng, 'c', key) : third === 'stellen' ? spots(rng, 'c') : rules('c')
  if (!a || !b || !c) return null
  // Ursachen von Biegefehlern und die Lage zur Walzrichtung nennen Regeln, nach denen Teil c fragt
  if (third === 'regeln' && (b.kind === 'fehler' || b.kind === 'radius')) return null
  if (third === 'stellen' && b.kind === 'fehler') return null
  if (third === 'loch' && b.faults?.includes('loch')) return null
  const all = [a, b, c]
  // zwei verschiedene Bleche unter demselben Namen verwirren nur
  const names = all.map((p) => p.prompt.split(/ aus |: /)[0])
  if (new Set(names).size < 3) return null
  // Steht ein Ergebnis zufällig als Angabe auf dem Blatt (Abstand 3 mm neben 3 mm dickem Blech), wäre es verraten
  const texts = all.flatMap((p) => [p.prompt, ...p.items.map((x) => x.question)])
  if (all.some((p) => p.items.some((x) => x.dependsOn.length === 0 && rightNumber(x, texts)))) return null
  return {
    title: 'Blechteil: Biegen und Zuschnitt',
    intro: 'Drei Teile zu gebogenen Blechen. Sie hängen nicht voneinander ab.',
    givenLatex: '',
    note: '',
    parts: all.map((p, i) => part('abc'[i], p)),
    form: `kon9|${all.map((p) => p.form).join('|')}`,
  }
}

// Klausuraufgabe 9 zur Nummer seed (gleiche Nummer, gleiche Aufgabe)
export const buildTask9 = examBuilder(9, attempt)
