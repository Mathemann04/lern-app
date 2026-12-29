import type { ExamItem, ExamPart, ExamTask } from '../../exam/types.ts'
import type { GuidedStep } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import { rat, ratDiv, ratMul, ratSub, ratToNumber } from '../../rational.ts'
import { designsId, workplanId } from '../assemblyFigures.ts'
import { CHAIN_LINKS } from '../errorChains.ts'
import { countTex, euroTex } from '../format.ts'
import { HOUSINGS, REMOVED, DEVICES as PLAN_DEVICES, buildAdviceOf, buildLimitOf, buildSavingOf, mountStepOf, pickPlan, planSavingOf, planTimeOf, rowTotal } from '../generators/montageBau.ts'
import { NONE } from '../generators/montageBaugruppe.ts'
import { DEVICES, PER_YEAR, PINS, SHARES, WAGES, deviceStepOf, secTex, worthStepOf, yearSteps } from '../generators/montageFuegen.ts'
import { ex } from '../generators/shared.ts'
import { type Design, type Edge, OPERATIONS, type OperationId, assemblyCents, joinTime, pieceCents, planSeconds } from '../joining.ts'
import { examBuilder, followItem, openItem, ownValue, positive, pull, sequenceItem, stepItem, stepOf, sumPoints, valueOfContent, weighted, without } from './shared.ts'

// Klausuraufgabe 12 „Montage“ (M15 Schritt 4), 8 Punkte. In den Prüfungen wechseln viele kleine Teile mit einer großen Aufgabe
// (docs/PLAN-M15.md):
// - klein: zwei Teile zu 3 Punkten (Kostenfaktoren, Poka Yoke, Fehlerkette, Fügezeit, Arbeitsplan) und einer zu 2 (Bauweise, Verwechseln)
// - baugruppe: Baugruppe auf Montagefehler prüfen mit Abhilfe und Preis (5), dazu ein Teil zu 3
// - bauweise: ein Teil oder mehrere, durchgerechnet (5), dazu ein Teil zu 3

export const TASK12_POINTS = 8
const COURSE = 'kon-montage'
const HALF = 0.5

type Part = { readonly prompt: string; readonly items: readonly ExamItem[]; readonly form: string }

// ---------------------------------------------------------------- Teile zu 3 Punkten

const factors = (id: string): Part => ({
  prompt: 'Die Montage macht oft einen großen Teil der Kosten eines Geräts aus.',
  items: [
    openItem({
      id: `${id}-faktoren`, title: 'Kosten der Montage', points: 3, question: 'Nenne drei Dinge, die eine Montage teuer machen.',
      keys: [
        ['zeit', 'Lange Zeiten für jeden Handgriff, zum Beispiel beim Greifen und Fügen', 1],
        ['zahl', 'Viele Teile und viele Vorgänge, auch Wenden und Werkzeugwechsel', 1],
        ['messen', 'Messen, Anreißen und Ausrichten während der Montage', 1],
        ['vorrichtung', 'Vorrichtungen und besondere Werkzeuge', 1],
        ['fehler', 'Fehler beheben, vor allem an Verbindungen, die sich nicht lösen lassen', 1],
      ],
      note: 'Drei davon genügen.',
      why: ex('Bezahlt wird jede Sekunde, auch wenn dabei kein Teil dazukommt. Vieles davon legt schon die Konstruktion fest: wie viele Teile es gibt, ob man messen muss und ob sich ein Fehler wieder lösen lässt.', 'Bezahlt wird jede Sekunde, auch ohne neues Teil.'),
      cards: ['kon-montagekosten'],
    }),
  ],
  form: 'faktoren',
})

const rules = (id: string): Part => ({
  prompt: 'Teile sollen sich nur richtig einbauen lassen. Dieser Grundsatz heißt Poka Yoke.',
  items: [
    openItem({
      id: `${id}-regeln`, title: 'Poka Yoke', points: 3, question: 'Nach welchen Regeln gestaltet man Teile, damit Montagefehler nicht möglich sind oder gleich auffallen? Nenne drei.',
      keys: [
        ['symmetrisch', 'Ganz symmetrisch gestalten, wenn jede Lage richtig ist', 1],
        ['unsymmetrisch', 'Sonst deutlich unsymmetrisch, sodass nur die richtige Lage passt', 1],
        ['auffallen', 'Bleibt doch ein Fehler möglich, muss er spätestens beim nächsten Teil auffallen', 1],
        ['verschieden', 'Ähnliche Teile mit verschiedenen Bohrbildern oder Anschlüssen ausführen, damit man sie nicht vertauschen kann', 1],
      ],
      note: 'Drei davon genügen. Aufkleber, Anweisungen und Endprüfungen zählen nicht: Sie verlassen sich auf die Sorgfalt.',
      why: ex('Die Form des Teils verhindert den Fehler, niemand muss dafür aufpassen. Gefährlich ist, was fast symmetrisch aussieht: Es passt auch falsch, und niemand merkt es.', 'Die Form verhindert den Fehler, nicht die Sorgfalt.'),
      cards: ['kon-poka-yoke', 'kon-symmetrie'],
    }),
  ],
  form: 'regeln',
})

function chain(rng: Rng, id: string): Part | null {
  const calc = pull(rng, COURSE, 'fehlerkette', 2)
  if (!calc) return null
  const order = stepOf(calc, 'kette-ordnen')
  const items = CHAIN_LINKS.map((link) => order.order!.items.find((x) => x.id === link)!)
  return {
    prompt: `Beispiel ${calc.task.instruction.split(': ')[1]}: Aus einer Kleinigkeit in der Konstruktion wird ein Schaden.`,
    items: [
      sequenceItem(rng, { id: `${id}-kette`, title: 'Fehlerkette', question: 'In welcher Reihenfolge entsteht der Schaden? Beginne bei der Quelle.', points: 2, items: items.map((x) => ({ id: x.id, content: x.content! })), why: order.explanation, cards: order.cards ?? [] }),
      stepItem(stepOf(calc, 'kette-eingriff'), { id: `${id}-eingriff`, points: 1, question: 'Welche Maßnahme setzt am frühesten an?', dependsOn: [`${id}-kette`] }),
    ],
    form: `kette-${calc.form.split(':')[2]}`,
  }
}

// Geld im Jahr in einem Schritt: Der Lösungsweg nennt auch die Stunden, nach denen hier nicht gefragt wird
function yearMoney(rng: Rng, spec: Parameters<typeof yearSteps>[1]): GuidedStep | null {
  const [hours, money] = yearSteps(rng, spec)
  return hours && money ? { ...money, explanation: ex(`${hours.explanation.detailed} ${money.explanation.detailed}`, money.explanation.short) } : null
}

// Lohnt sich eine Fase? Ersparnis je Gerät, im Jahr, Entscheidung
function chamfer(rng: Rng, id: string, key: string): Part | null {
  const pin = rng.pick(PINS)
  const edge = rng.pick<Edge>(['bohrung', 'stift'])
  const sharp = rat(rng.pick([5, 10, 15, 20]), rng.pick([1, 2]))
  const [n, count, wage] = [rng.pick([3, 4, 5, 6, 8]), rng.pick(PER_YEAR), rng.pick(WAGES)]
  const after = joinTime(sharp, edge)
  const single = ratSub(sharp, after)
  const perDevice = ratMul(single, rat(n))
  const money = (ratToNumber(perDevice) * count * wage) / 3600
  const worth = rng.chance(0.5)
  const cost = Math.max(1, Math.round(((100 * money) / (count * n)) * (worth ? rng.pick([0.3, 0.5]) : rng.pick([1.8, 2.5]))))
  const costYear = (cost * n * count) / 100
  if (Math.abs(costYear / money - 1) < 0.25 || costYear < money !== worth) return null
  const euros = (r: Rng, saved: typeof perDevice) => yearMoney(r, { perDevice: saved, single: ratDiv(saved, rat(n)), spent: ratMul(after, rat(n)), count, wage, singleRule: 'kon-fuege-einer', cards: ['kon-fuegezeit'] })
  const [device, year] = [deviceStepOf(rng, { many: pin.many, n, sharp, edge }), euros(rng, perDevice)]
  if (!device || !year) return null
  const ids = { device: `${id}-geraet`, year: `${id}-jahr` }
  return {
    prompt: `In jedes Gerät (${rng.pick(DEVICES)}) kommen $${n}$ ${pin.many}. Mit scharfen Kanten dauert jeder ${secTex(sharp)}. ${SHARES} Künftig soll ${edge === 'stift' ? 'jeder Stift' : 'jede Bohrung'} angefast sein. Gebaut werden ${countTex(count)} im Jahr.`,
    items: [
      stepItem(device, { id: ids.device, points: 1, question: 'Wie viel Zeit spart die Fase je Gerät?' }),
      followItem(key, year, { id: ids.year, points: 1, dependsOn: [ids.device] }, (chosen, own) => {
        const saved = ownValue(chosen, ids.device)
        return saved && euros(own, saved)
      }),
      followItem(key, worthStepOf(rng, { money, cost, n, count }), { id: `${id}-lohnt`, points: 1, paper: true, dependsOn: [ids.year] }, (chosen, own) => {
        const mine = positive(chosen, ids.year)
        return mine ? worthStepOf(own, { money: mine, cost, n, count }) : null
      }),
    ],
    form: `fase-${edge}-${pin.id}-${worth ? 'ja' : 'nein'}`,
  }
}

// Arbeitsplan: Montagezeit, Ersparnis durch eine Änderung, Geld im Jahr
function workplan(rng: Rng, id: string, key: string): Part | null {
  const change = rng.pick(Object.keys(REMOVED) as OperationId[])
  const side = rng.pick(OPERATIONS.filter((o) => o.side))
  const rows = pickPlan(rng, rng.pick([4, 5]), [...new Set<OperationId>([change, 'schrauben', side.id])])
  const changed = rows.find((r) => r.operation.id === change)!
  if (changed.count < 2 || (change === 'schrauben' && rows.some((r) => r.operation.id === 'schluessel'))) return null
  const [saved, total] = [rowTotal(changed), planSeconds(rows)]
  const [count, wage] = [rng.pick(PER_YEAR), rng.pick(WAGES)]
  const euros = (r: Rng, seconds: ReturnType<typeof rat>) => yearMoney(r, { perDevice: seconds, single: rat(changed.seconds), spent: rat(total - saved), count, wage, singleRule: 'kon-montage-anzahl', cards: ['kon-montagekosten'] })
  const [time, saving, year] = [planTimeOf(rng, rows), planSavingOf(rng, rows, change), euros(rng, rat(saved))]
  if (!time || !saving || !year) return null
  // Die ganze Montagezeit als falsche Antwort wäre der einzige Wert, der in beiden Listen steht
  const cut = { ...saving, choices: saving.choices.filter((c) => c.correct || valueOfContent(c.content)?.n !== BigInt(total)) }
  if (cut.choices.length < 3) return null
  const own = `${id}-ersparnis`
  return {
    prompt: `Der Arbeitsplan zeigt die Montage eines Geräts (${rng.pick(PLAN_DEVICES)}). Gebaut werden ${countTex(count)} im Jahr.`,
    items: [
      stepItem(time, { id: `${id}-zeit`, points: 1, figure: workplanId(rows) }),
      stepItem(cut, { id: own, points: 1 }),
      followItem(key, year, { id: `${id}-jahr`, points: 1, dependsOn: [own] }, (chosen, r) => {
        const mine = ownValue(chosen, own)
        return mine && euros(r, mine)
      }),
    ],
    form: `plan-${change}-${rows.map((r) => r.operation.id.slice(0, 3)).join('')}`,
  }
}

// ---------------------------------------------------------------- Teile zu 2 Punkten

function smallBuild(rng: Rng, id: string): Part | null {
  const calc = pull(rng, COURSE, 'bau-wahl', 3)
  if (!calc) return null
  const change = stepOf(calc, 'bau-aenderung')
  return {
    prompt: calc.task.situation!,
    items: [
      stepItem(stepOf(calc, 'bau-wahl'), { id: `${id}-bauweise`, points: 1 }),
      stepItem(change, { id: `${id}-aenderung`, title: 'Geänderte Bedingung', points: 1 }),
    ],
    form: `bauweise-${calc.form.split(':')[2]}`,
  }
}

const BUILD_KEYS = {
  Integralbauweise: {
    keys: [
      ['vorteil', 'Vorteil: weniger Teile, also weniger Montage', 1],
      ['nachteil', 'Nachteil: ein teures Werkzeug, das sich erst bei großer Stückzahl lohnt. Auch richtig: nur ein Werkstoff, oder spätere Änderungen sind schwierig', 1],
    ],
    why: ex('Aus mehreren Teilen wird eines. Fügestellen fallen weg, dafür muss ein einziges Werkzeug die ganze Form herstellen.', 'Weniger Montage gegen ein teures Werkzeug.'),
  },
  Differentialbauweise: {
    keys: [
      ['vorteil', 'Vorteil: Jeder Werkstoff sitzt dort, wo er gebraucht wird. Auch richtig: Kaufteile lassen sich gut einbauen, oder einfache Teile ohne teures Werkzeug', 1],
      ['nachteil', 'Nachteil: mehr Fügestellen und dadurch mehr Montage', 1],
    ],
    why: ex('Ein Bauteil wird nach seinen Aufgaben in mehrere zerlegt. Jedes davon darf anders aussehen und aus anderem Werkstoff sein, zusammensetzen muss man sie aber auch.', 'Passende Werkstoffe gegen mehr Montage.'),
  },
} as const
function openBuild(rng: Rng, id: string): Part {
  const name = rng.pick(Object.keys(BUILD_KEYS) as (keyof typeof BUILD_KEYS)[])
  return {
    prompt: 'Ein Bauteil lässt sich als ein einziges Stück oder aus mehreren Teilen herstellen.',
    items: [openItem({ id: `${id}-vorteile`, title: name, points: 2, question: `Nenne einen Vorteil und einen Nachteil der ${name}.`, ...BUILD_KEYS[name], cards: ['kon-bauweisen'] })],
    form: `vorteile-${name.slice(0, 4)}`,
  }
}

// mit Folge und Abhilfe in Worten; nur, wenn sich ein Paar vertauschen lässt
function swapPart(rng: Rng, id: string): Part | null {
  const calc = pull(rng, COURSE, 'halter-tauschen', 2, (c) => c.task.steps.length === 2)
  if (!calc) return null
  const [find, fix] = [without(calc.task.steps[0], NONE), calc.task.steps[1]]
  if (!find) return null
  return {
    prompt: calc.task.situation!,
    items: [
      stepItem(find, { id: `${id}-tausch`, points: 1, figure: find.figure }),
      openItem({
        id: `${id}-abhilfe`, title: 'Abhilfe', points: 1, question: 'Wie verhinderst du durch die Konstruktion, dass jemand Halter vertauscht?',
        keys: [
          ['form', 'Verschieden hohe Halter bekommen verschiedene Anschlüsse, zum Beispiel einen anderen Lochabstand oder eine andere Schraubengröße', HALF],
          ['folge', 'Dann lässt sich der falsche Halter gar nicht mehr anschrauben', HALF],
        ],
        note: 'Farben, Aufkleber oder Nachmessen genügen nicht, sie verlassen sich auf die Sorgfalt.', why: fix.explanation, cards: ['kon-baugruppe', 'kon-poka-yoke'],
      }),
    ],
    form: `halter-${calc.form.split(':')[2].split('+')[0]}`,
  }
}

// ---------------------------------------------------------------- Große Teile zu 5 Punkten

function assembly(rng: Rng, id: string): Part | null {
  const calc = pull(rng, COURSE, 'baugruppe', 3)
  if (!calc) return null
  const pair = calc.form.split(':')[2] === 'halter'
  const [find, what, price] = ['baugruppe-teil', 'baugruppe-fehler', 'baugruppe-preis'].map((s) => stepOf(calc, s))
  const fix = calc.task.steps[2]
  const right = (s: typeof find) => s.choices.find((c) => c.correct)!.content
  const at = `${id}-teil`
  // Antworten zu Haltern verrieten das Teil: dort alles in Worten
  const asked = !pair && rng.chance(0.6)
  const effect = pair ? 'Der falsche Halter lässt sich dann gar nicht mehr anschrauben, zum Beispiel weil seine Bohrungen neben den Gewinden liegen' : 'Das Teil lässt sich dann in keiner falschen Lage mehr anschrauben, zum Beispiel weil eine Bohrung neben ihrem Gewinde liegt'
  const keys = [
    ...(asked ? [] : [['fehler', `Der Fehler: ${right(what)}`, 1] as const]),
    ['abhilfe', `Die Abhilfe liegt in der Form, zum Beispiel: ${right(fix)}. Auch richtig: ${pair ? 'eine andere Schraubengröße' : 'eine Nase oder ein Stift, der nur in der richtigen Lage passt'}`, 1] as const,
    ['wirkung', effect, 1] as const,
    ['preis', `Ein Nachteil der Lösung, zum Beispiel: ${right(price)}`, 1] as const,
  ]
  return {
    prompt: calc.task.situation!,
    items: [
      stepItem(find, { id: at, points: 1, figure: find.figure }),
      ...(asked ? [stepItem(what, { id: `${id}-fehler`, points: 1, question: 'Was kann bei diesem Teil falsch laufen?', dependsOn: [at] })] : []),
      openItem({
        id: `${id}-abhilfe`, title: 'Abhilfe und Preis', points: keys.length,
        question: `${asked ? '' : 'Beschreibe, was bei diesem Teil falsch laufen kann. '}Wie änderst du die Konstruktion, damit der Fehler nicht mehr möglich ist? Sag auch, warum das hilft und welchen Nachteil es hat.`,
        keys, note: 'Aufkleber, Anweisungen und Endprüfungen zählen nicht als Abhilfe.',
        why: asked ? fix.explanation : ex(`${what.explanation.detailed} ${fix.explanation.detailed}`, fix.explanation.short), cards: ['kon-baugruppe', 'kon-poka-yoke'],
      }),
    ],
    form: `baugruppe-${calc.form.split(':').slice(2, 4).join('-')}-${asked ? 'wahl' : 'offen'}`,
  }
}

// ein Teil statt mehrerer: Montagekosten, Ersparnis, Stückzahl, Empfehlung
function bigBuild(rng: Rng, id: string, key: string): Part | null {
  const h = rng.pick(HOUSINGS)
  const wage = rng.pick([36, 45, 54, 72])
  const split: Design = { parts: rng.int(11, 44) * 10, seconds: rng.pick([80, 100, 120, 160, 200, 240]), tool: 0 }
  const priceless: Design = { parts: rng.int(6, 30) * 10, seconds: rng.pick([0, 0, 20, 40]), tool: 0 }
  const saved = ratSub(pieceCents(split, wage), pieceCents(priceless, wage))
  const cents = ratToNumber(saved)
  if (cents < 60 || split.parts - priceless.parts < 40 || cents % 1 !== 0) return null
  const limit = rng.pick([4000, 5000, 6000, 8000, 10_000, 12_000, 15_000, 20_000])
  const tool = (limit * cents) / 100
  if (tool < 6000 || tool > 90_000 || tool % 50 !== 0) return null
  const whole: Design = { ...priceless, tool }
  const count = Math.round((limit * (rng.chance(0.5) ? rng.pick([1.5, 2, 3]) : rng.pick([0.25, 0.4, 0.6]))) / 500) * 500
  if (Math.abs(count / limit - 1) < 0.2 || count < 500) return null
  const plan = { split, whole, wage, figure: designsId(split, whole, wage, false) }
  const steps = [mountStepOf(rng, plan), buildSavingOf(rng, plan, assemblyCents(split, wage)), buildLimitOf(rng, plan, saved)]
  if (steps.some((s) => !s)) return null
  const [mount, saving, border] = steps as NonNullable<(typeof steps)[number]>[]
  const ids = { mount: `${id}-montage`, saving: `${id}-ersparnis`, limit: `${id}-stueckzahl` }
  const hundred = rat(100)
  return {
    prompt: `Bauteil: ${h.name}. Bisher wird es ${h.split}. Es ginge auch ${h.whole}. Dafür braucht man einmalig ein Werkzeug für ${euroTex(tool)}. Eine Stunde Montage kostet ${euroTex(wage)}.`,
    items: [
      stepItem(mount, { id: ids.mount, points: 1, figure: plan.figure }),
      followItem(key, saving, { id: ids.saving, points: 2, dependsOn: [ids.mount] }, (chosen, own) => {
        const mine = ownValue(chosen, ids.mount)
        const cost = mine && ratMul(mine, hundred)
        return cost && ratToNumber(cost) + split.parts > ratToNumber(pieceCents(whole, wage)) ? buildSavingOf(own, plan, cost) : null
      }),
      followItem(key, border, { id: ids.limit, points: 1, dependsOn: [ids.saving] }, (chosen, own) => {
        const mine = ownValue(chosen, ids.saving)
        return mine && buildLimitOf(own, plan, ratMul(mine, hundred))
      }),
      followItem(key, buildAdviceOf(rng, { limit, count, cents, tool }), { id: `${id}-empfehlung`, points: 1, paper: true, dependsOn: [ids.limit] }, (chosen, own) => {
        const mine = positive(chosen, ids.limit)
        return mine && Math.abs(count / mine - 1) > 0.02 ? buildAdviceOf(own, { limit: Math.round(mine), count, cents: (100 * tool) / mine, tool }) : null
      }),
    ],
    form: `rechnen-${h.id}-${count > limit ? 'ein' : 'mehrere'}-${wage}`,
  }
}

// ---------------------------------------------------------------- Aufgabe

type Three = 'faktoren' | 'regeln' | 'kette' | 'fase' | 'plan'
const three = (rng: Rng, kind: Three, id: string, key: string): Part | null =>
  kind === 'faktoren' ? factors(id) : kind === 'regeln' ? rules(id) : kind === 'kette' ? chain(rng, id) : kind === 'fase' ? chamfer(rng, id, key) : workplan(rng, id, key)
// Arbeitsplan und Fügezeit zeigen, was Montage kostet, und verrieten die Kostenfaktoren; Regeln und Fehlerkette fragen fast dasselbe
const PAIRS: readonly (readonly [Three, Three])[] = [['faktoren', 'kette'], ['faktoren', 'kette'], ['regeln', 'fase'], ['regeln', 'plan'], ['regeln', 'plan'], ['kette', 'plan'], ['kette', 'fase']]

const part = (id: string, p: Part): ExamPart => ({ id, prompt: p.prompt, points: sumPoints(p.items), items: p.items })

const attempt = (rng: Rng, key: string): ExamTask | null => {
  const kind = weighted(rng, { klein: 5, baugruppe: 3, bauweise: 2 })
  let parts: (Part | null)[]
  if (kind === 'klein') {
    const [first, second] = rng.pick(PAIRS)
    // Wer Halter vertauscht, steht in den Regeln schon fast da
    const last = weighted(rng, { wahl: 3, vorteile: 1, tauschen: first === 'regeln' ? 0 : 3 })
    parts = [three(rng, first, 'a', key), three(rng, second, 'b', key), last === 'wahl' ? smallBuild(rng, 'c') : last === 'vorteile' ? openBuild(rng, 'c') : swapPart(rng, 'c')]
  } else if (kind === 'baugruppe') parts = [assembly(rng, 'a'), three(rng, rng.pick<Three>(['faktoren', 'fase', 'plan', 'fase', 'plan']), 'b', key)]
  else parts = [bigBuild(rng, 'a', key), three(rng, rng.pick<Three>(['regeln', 'kette', 'kette']), 'b', key)]
  if (parts.some((p) => !p)) return null
  const all = parts as Part[]
  // Die Fehlerkette mit den Haltern nennt schon die Abhilfe gegen das Vertauschen
  if (all.some((p) => p.form === 'kette-halter') && all.some((p) => p.form.startsWith('halter-'))) return null
  return {
    title: 'Montage',
    intro: `${all.length === 3 ? 'Drei' : 'Zwei'} Teile zum montagegerechten Gestalten. Sie hängen nicht voneinander ab.`,
    givenLatex: '',
    note: all.some((p) => /^(fase|plan|rechnen)-/.test(p.form)) ? 'Alle Zeiten und Preise sind erfunden.' : '',
    parts: all.map((p, i) => part('abc'[i], p)),
    form: `kon12|${kind}|${all.map((p) => p.form).join('|')}`,
  }
}

// Klausuraufgabe 12 zur Nummer seed (gleiche Nummer, gleiche Aufgabe)
export const buildTask12 = examBuilder(12, attempt)
