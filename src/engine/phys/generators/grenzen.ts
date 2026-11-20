import type { GuidedStep } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import type { Level, TaskRef } from '../../tasks/taskNumber.ts'
import { type MotionBody, type MotionFigure, type MotionPiece, chainPieces, givenLatex, positionAt, qtyLatex } from '../motion.ts'
import { FREE_UNITS, type Wrong, numericOf, retry, textChoices, valueChoices, valueText } from './gleichfoermig.ts'
import type { PhysCalc, PhysGenerator } from './shared.ts'

// Baustein „Bewegung in Abschnitten“ (M10 Schritt 2b-2), Rechenart „fahrt-grenzen“ (alle Stufen, auch frei; docs/PHYSIK.md
// „Fahrt in Abschnitten mit verschiedenen Geschwindigkeiten“): Eine Strecke besteht aus Abschnitten mit einer Vorgabe (Tempolimit),
// das Fahrzeug hat einen Höchstwert; je Abschnitt gilt die kleinere der beiden Grenzen, t = s/v, Zeiten addieren.
// - Grundlagen: zwei Abschnitte; Gesamtzeit oder mittlere Geschwindigkeit.
// - Vertiefung: drei oder vier Abschnitte, ein kurzer in Metern; Gesamtzeit oder mittlere Geschwindigkeit.
// - Klausurniveau: zwei Fahrzeuge auf derselben Strecke, eines startet später: wie viel früher es ankommt, oder wie viel später es
//   höchstens losfahren darf, um gleichzeitig anzukommen.
// Bild „Bewegung abspielen“: x-t-Diagramm als Streckenzug, v-t-Diagramm als Treppe, Grenzen der Abschnitte gestrichelt.

const T = String.raw
const PART = 'abschnitte'
const CARD = 'phys-fahrt-grenzen'
const KMH = 'km/h'

// ---------------------------------------------------------------- Strecken und Fahrzeuge

type Domain = 'strasse' | 'schiene' | 'wasser'

export type Zone = {
  readonly id: string
  readonly domain: Domain
  // „durch einen Ort“ (nach der Länge: „2 km durch einen Ort“)
  readonly name: string
  readonly limit: number
  // Längen in km
  readonly lengths: readonly number[]
}

export const ZONES: readonly Zone[] = [
  { id: 'ort', domain: 'strasse', name: 'durch einen Ort', limit: 50, lengths: [1.5, 2, 2.5, 3] },
  { id: 'zone30', domain: 'strasse', name: 'durch eine Tempo-30-Zone', limit: 30, lengths: [0.6, 0.8, 1, 1.2] },
  { id: 'land', domain: 'strasse', name: 'über eine Landstraße', limit: 100, lengths: [6, 8, 10, 12, 15] },
  { id: 'baustelle', domain: 'strasse', name: 'durch eine Baustelle', limit: 60, lengths: [0.8, 1.2, 1.5, 2] },
  { id: 'autobahn', domain: 'strasse', name: 'auf der Autobahn mit Tempolimit', limit: 120, lengths: [12, 18, 24, 30] },
  { id: 'bahnhof', domain: 'schiene', name: 'durch einen Bahnhofsbereich', limit: 40, lengths: [0.8, 1, 1.5, 2] },
  { id: 'bruecke', domain: 'schiene', name: 'über eine alte Brücke', limit: 80, lengths: [0.6, 0.9, 1.2] },
  { id: 'altstrecke', domain: 'schiene', name: 'auf einer älteren Strecke', limit: 120, lengths: [10, 15, 20, 25] },
  { id: 'neubau', domain: 'schiene', name: 'auf einer Schnellfahrstrecke', limit: 200, lengths: [30, 40, 50] },
  { id: 'hafen', domain: 'wasser', name: 'durch den Hafen', limit: 6, lengths: [0.5, 0.8, 1] },
  { id: 'kanal', domain: 'wasser', name: 'durch einen Kanal', limit: 12, lengths: [3, 4, 6] },
  { id: 'fluss', domain: 'wasser', name: 'auf einem Fluss', limit: 20, lengths: [8, 10, 12, 15] },
  { id: 'see', domain: 'wasser', name: 'über einen See', limit: 40, lengths: [5, 6, 8] },
]

export type Vehicle = {
  readonly id: string
  readonly domain: Domain
  readonly who: string
  readonly the: string
  readonly idx: string
  readonly body: MotionBody
  readonly vmax: number
  // Zonen, die das Fahrzeug nicht befährt
  readonly avoid?: readonly string[]
}

export const VEHICLES: readonly Vehicle[] = [
  { id: 'traktor', domain: 'strasse', who: 'Ein Traktor', the: 'der Traktor', idx: 'T', body: 'vehicle', vmax: 40, avoid: ['autobahn'] },
  { id: 'lkw', domain: 'strasse', who: 'Ein Lkw', the: 'der Lkw', idx: 'L', body: 'vehicle', vmax: 80 },
  { id: 'reisebus', domain: 'strasse', who: 'Ein Reisebus', the: 'der Reisebus', idx: 'B', body: 'vehicle', vmax: 100 },
  { id: 'gespann', domain: 'strasse', who: 'Ein Auto mit Wohnwagen', the: 'das Auto mit Wohnwagen', idx: 'W', body: 'vehicle', vmax: 80 },
  { id: 'oldtimer', domain: 'strasse', who: 'Ein Oldtimer', the: 'der Oldtimer', idx: 'O', body: 'vehicle', vmax: 70 },
  { id: 'regionalzug', domain: 'schiene', who: 'Ein Regionalzug', the: 'der Regionalzug', idx: 'R', body: 'vehicle', vmax: 160 },
  { id: 'gueterzug', domain: 'schiene', who: 'Ein Güterzug', the: 'der Güterzug', idx: 'G', body: 'vehicle', vmax: 100 },
  { id: 'museumszug', domain: 'schiene', who: 'Ein Museumszug', the: 'der Museumszug', idx: 'M', body: 'vehicle', vmax: 60, avoid: ['neubau'] },
  { id: 'ausflugsschiff', domain: 'wasser', who: 'Ein Ausflugsschiff', the: 'das Ausflugsschiff', idx: 'A', body: 'vehicle', vmax: 18 },
  { id: 'motorboot', domain: 'wasser', who: 'Ein Motorboot', the: 'das Motorboot', idx: 'M', body: 'vehicle', vmax: 30 },
  { id: 'schubverband', domain: 'wasser', who: 'Ein Schubverband', the: 'der Schubverband', idx: 'S', body: 'vehicle', vmax: 10 },
]

// ---------------------------------------------------------------- Hilfen

type Section = { readonly zone: Zone; readonly km: number; readonly inMeters: boolean }
type Speeds = { readonly right: readonly number[]; readonly limit: readonly number[]; readonly vehicle: readonly number[]; readonly larger: readonly number[] }

const speedsOf = (route: readonly Section[], vmax: number): Speeds => ({
  right: route.map((s) => Math.min(s.zone.limit, vmax)),
  limit: route.map((s) => s.zone.limit),
  vehicle: route.map(() => vmax),
  larger: route.map((s) => Math.max(s.zone.limit, vmax)),
})
const same = (a: readonly number[], b: readonly number[]) => a.every((x, i) => Math.abs(x - b[i]) < 1e-9)
// alle vier Folgen verschieden: Dann zeigt jede falsche Grenze eine andere Antwort
const distinctSpeeds = (sp: Speeds) => {
  const all = [sp.right, sp.limit, sp.vehicle, sp.larger]
  return all.every((a, i) => all.every((b, j) => i === j || !same(a, b)))
}
const timeOf = (route: readonly Section[], speeds: readonly number[]) => route.reduce((sum, s, i) => sum + s.km / speeds[i], 0)
const kmOf = (route: readonly Section[]) => route.reduce((sum, s) => sum + s.km, 0)
const near = (a: number, b: number) => Math.abs(a - b) <= 1e-9 * Math.max(Math.abs(a), Math.abs(b), 1)
const has = (steps: readonly GuidedStep[], rule: string) => steps.some((st) => st.choices.some((c) => c.errorRuleId === rule))
const pron = (the: string) => (the.startsWith('die ') ? 'sie' : the.startsWith('das ') ? 'es' : 'er')

const lengthLatex = (s: Section) => (s.inMeters ? givenLatex(s.km * 1000, 'm', 0) : givenLatex(s.km, 'km', 2))
const minLatex = (h: number) => qtyLatex(h * 60, 'min')
const listLatex = (sym: string, values: readonly number[], f: (x: number) => string) => values.map((x, i) => T`$${sym}_${i + 1} = ${f(x)}$`).join(', ')
const kmhLatex = (x: number) => givenLatex(x, KMH, 1)

// Strecke würfeln: n Abschnitte der Fahrzeugart, keiner doppelt; ein kurzer (unter 2 km) auf Wunsch in Metern
function drawRoute(rng: Rng, v: Vehicle, n: number, meters: boolean): Section[] {
  const pool = rng.shuffle(ZONES.filter((z) => z.domain === v.domain && !(v.avoid ?? []).includes(z.id)))
  const route = pool.slice(0, n).map((zone) => ({ zone, km: rng.pick(zone.lengths), inMeters: false }))
  if (meters) {
    const short = route.findIndex((s) => s.km < 2)
    if (short >= 0) route[short] = { ...route[short], inMeters: true }
  }
  return route
}

function routeText(route: readonly Section[]): string {
  const parts = route.map((s) => T`$${lengthLatex(s)}$ ${s.zone.name} (höchstens $${kmhLatex(s.zone.limit)}$)`)
  return parts.length === 2 ? `erst ${parts[0]}, dann ${parts[1]}` : `erst ${parts.slice(0, -1).join(', dann ')} und zuletzt ${parts.at(-1)}`
}

// Schritt „Geschwindigkeiten je Abschnitt“: die kleinere Grenze; falsch: nur Vorgabe, nur Höchstwert, die größere
function speedStep(rng: Rng, focus: string | undefined, sp: Speeds, the: string, vmax: number, idx = ''): GuidedStep {
  const sym = idx ? T`v_{${idx},` : 'v'
  const close = idx ? '}' : ''
  const show = (vals: readonly number[]) => vals.map((x, i) => T`$${sym}${idx ? `${i + 1}${close}` : `_${i + 1}`} = ${kmhLatex(x)}$`).join(', ')
  return {
    id: idx ? `grenzen-${idx}` : 'grenzen',
    title: idx ? `Geschwindigkeiten ${idx}` : 'Geschwindigkeit je Abschnitt',
    question: `Mit welcher Geschwindigkeit fährt ${the} in den Abschnitten?`,
    choices: textChoices(
      rng,
      show(sp.right),
      [
        { rule: 'phys-abs-nur-limit', content: show(sp.limit) },
        { rule: 'phys-abs-nur-hoechstwert', content: show(sp.vehicle) },
        { rule: 'phys-abs-groessere-grenze', content: show(sp.larger) },
      ],
      focus,
    ),
    hint: T`Zwei Grenzen gelten zugleich: die Vorgabe der Strecke und der Höchstwert des Fahrzeugs ($${kmhLatex(vmax)}$). Welche bremst ${the} in jedem Abschnitt?`,
    explanation: {
      detailed: T`In jedem Abschnitt gilt die kleinere Grenze: Schneller als die Vorgabe darf ${the} nicht, schneller als $${kmhLatex(vmax)}$ kann ${pron(the)} nicht. Also ${show(sp.right)}.`,
      short: show(sp.right),
    },
    established: show(sp.right).replace(/\$/g, ''),
    cards: [CARD],
  }
}

type Built = { readonly step: GuidedStep; readonly shown: readonly Wrong[] }

function valueStep(rng: Rng, focus: string | undefined, o: { id: string; title: string; question: string; right: number; wrong: readonly Wrong[]; show: (x: number) => string; hint: string; detailed: string; unit?: string; unitFactor?: number }): Built | null {
  // eine Regel, ein Wert (der erste gewinnt)
  const wrong = o.wrong.filter((w, i, all) => all.findIndex((x) => x.rule === w.rule) === i)
  const c = valueChoices(rng, o.right, wrong, o.show, focus, { positive: true })
  if (c.choices.length < 3) return null
  const f = o.unitFactor ?? 1
  return {
    shown: c.kept.filter((k) => c.choices.some((ch) => ch.errorRuleId === k.rule)),
    step: {
      id: o.id,
      title: o.title,
      question: o.question,
      choices: c.choices,
      hint: o.hint,
      explanation: { detailed: o.detailed, short: `$${o.show(o.right)}$` },
      established: o.show(o.right),
      cards: [CARD],
      ...(o.unit ? { numeric: numericOf(o.right * f, c.kept.map((k) => ({ ...k, value: k.value * f })), o.unit, FREE_UNITS[o.unit] ?? null) } : {}),
    },
  }
}

// Zeiten (in h) je Abschnitt mit den Geschwindigkeiten einer falschen Wahl
const shownSpeedRules = (step: GuidedStep, sp: Speeds): { rule: string; speeds: readonly number[] }[] =>
  [
    { rule: 'phys-abs-nur-limit', speeds: sp.limit },
    { rule: 'phys-abs-nur-hoechstwert', speeds: sp.vehicle },
    { rule: 'phys-abs-groessere-grenze', speeds: sp.larger },
  ].filter((x) => step.choices.some((c) => c.errorRuleId === x.rule))

// Bild: Streckenzug in km und min (v in km/h), Grenzen der Abschnitte
function routePieces(route: readonly Section[], speeds: readonly number[], wait = 0, until?: number): MotionPiece[] {
  const parts = [...(wait > 0 ? [{ duration: wait * 60, v: 0 }] : []), ...route.map((s, i) => ({ duration: (s.km / speeds[i]) * 60, v: speeds[i] / 60 }))]
  const total = parts.reduce((sum, p) => sum + p.duration, 0)
  if (until !== undefined && until * 60 > total + 1e-9) parts.push({ duration: until * 60 - total, v: 0 })
  return chainPieces({ t: 0, x: 0 }, parts)
}

const CAPTION = T`Im $x$-$t$-Diagramm ist jeder Abschnitt eine Gerade, je steiler, desto schneller; zusammen ein Streckenzug. Das $v$-$t$-Diagramm ist eine Treppe: In jedem Abschnitt bleibt $v$ gleich, an den Grenzen springt es (in Wirklichkeit dauert das Beschleunigen und Bremsen kurz). Die Fläche jeder Stufe ist die Länge ihres Abschnitts.`

function routeFigure(v: Vehicle, route: readonly Section[], speeds: readonly number[], words: string): MotionFigure {
  const pieces = routePieces(route, speeds)
  const km = kmOf(route)
  return {
    body: v.body,
    name: v.the,
    pieces,
    xUnit: 'km',
    tUnit: 'min',
    vUnit: KMH,
    vFactor: 60,
    sections: pieces.slice(1).map((p) => p.t0),
    marks: [
      { at: 0, label: 'Start' },
      { at: km, label: `${valueText(km)} km` },
    ],
    words: `Bewegung abspielen: ${words}`,
    caption: CAPTION,
  }
}

// ---------------------------------------------------------------- Grundlagen und Vertiefung: ein Fahrzeug

export type RouteAsk = 'zeit' | 'mittel'

function routeTask(rng: Rng, ref: TaskRef, focus: string | undefined, level: 1 | 2, v: Vehicle, ask: RouteAsk, n: number): PhysCalc | null {
  const route = drawRoute(rng, v, n, level === 2 && rng.chance(0.6))
  if (route.length < n) return null
  const sp = speedsOf(route, v.vmax)
  if (!distinctSpeeds(sp)) return null
  const t = timeOf(route, sp.right)
  const km = kmOf(route)
  if (!(t * 60 >= 4 && t * 60 <= 240)) return null
  const steps: GuidedStep[] = []
  const he = pron(v.the)
  const note = T`${v.who} schafft höchstens $${kmhLatex(v.vmax)}$. ${he === 'es' ? 'Es' : he === 'sie' ? 'Sie' : 'Er'} fährt ${routeText(route)}. Die Vorgaben gelten jeweils für den ganzen Abschnitt; Anfahren und Bremsen dauern so kurz, dass du sie weglassen kannst. ${ask === 'zeit' ? 'Wie lange dauert die ganze Fahrt?' : `Wie groß ist die mittlere Geschwindigkeit auf der ganzen Fahrt?`}`
  const g = speedStep(rng, focus, sp, v.the, v.vmax)
  steps.push(g)
  const wrongSpeeds = shownSpeedRules(g, sp)
  // Zeiten je Abschnitt
  const show = (times: readonly number[]) => listLatex('t', times, minLatex)
  const times = route.map((s, i) => s.km / sp.right[i])
  const meterSlip = route.some((s) => s.inMeters)
  const timeWrongs = [
    ...wrongSpeeds.map((w) => ({ rule: w.rule, content: show(route.map((s, i) => s.km / w.speeds[i])) })),
    ...(meterSlip ? [{ rule: 'phys-bew-nicht-umgerechnet', content: show(route.map((s, i) => (s.inMeters ? s.km * 1000 : s.km) / sp.right[i])) }] : []),
    { rule: 'phys-bew-kehrwert', content: show(route.map((s, i) => sp.right[i] / s.km)) },
  ]
  const zt: GuidedStep = {
    id: 'zeiten',
    title: 'Zeit je Abschnitt',
    question: 'Wie lange dauert jeder Abschnitt?',
    choices: textChoices(rng, show(times), timeWrongs, focus),
    hint: T`In jedem Abschnitt ist die Bewegung gleichförmig: $t = \frac{s}{v}$, mit $s$ in $\mathrm{km}$ und $v$ in $\mathrm{km/h}$ gibt das Stunden; mal 60 sind es Minuten.`,
    explanation: {
      detailed: T`${route.map((s, i) => T`$t_${i + 1} = \frac{${givenLatex(s.km, 'km', 3)}}{${kmhLatex(sp.right[i])}} = ${minLatex(times[i])}$`).join(', ')}.`,
      short: show(times),
    },
    established: show(times).replace(/\$/g, ''),
    cards: [CARD],
  }
  steps.push(zt)
  const shownTimes = (rule: string) => zt.choices.some((c) => c.errorRuleId === rule)
  // weitergerechnete Gesamtzeiten (in h) aus den Zeiten, die als Antwort dastanden
  const carriedT: Wrong[] = [
    ...wrongSpeeds.filter((w) => shownTimes(w.rule)).map((w) => ({ rule: w.rule, value: timeOf(route, w.speeds) })),
    ...(meterSlip && shownTimes('phys-bew-nicht-umgerechnet') ? [{ rule: 'phys-bew-nicht-umgerechnet', value: route.reduce((sum, s, i) => sum + (s.inMeters ? s.km * 1000 : s.km) / sp.right[i], 0) }] : []),
  ]
  const meanOfSpeeds = sp.right.reduce((a, b) => a + b, 0) / sp.right.length
  if (ask === 'zeit') {
    const showT = (h: number) => T`t = ${minLatex(h)}`
    const tb = valueStep(rng, focus, {
      id: 'gesamt',
      title: 'Gesamtzeit',
      question: 'Wie lange dauert die ganze Fahrt?',
      right: t,
      wrong: [...carriedT, { rule: 'phys-bew-mittel-der-geschwindigkeiten', value: km / meanOfSpeeds }],
      show: showT,
      hint: 'Die Zeiten der Abschnitte zählen zusammen.',
      detailed: T`$t = ${times.map((_, i) => `t_${i + 1}`).join(' + ')} = ${minLatex(t)}$.`,
      unit: 'min',
      unitFactor: 60,
    })
    if (!tb) return null
    steps.push(tb.step)
    if (focus !== undefined && GRENZEN_LEVEL_RULES[level].includes(focus) && !has(steps, focus)) return null
    return {
      task: {
        ref,
        instruction: 'Fahrt mit zwei Grenzen',
        note,
        steps,
        cards: [CARD],
        answerLabel: 't',
        resultLatex: showT(t),
        resultMotion: routeFigure(v, route, sp.right, `${v.the} in ${n} Abschnitten, ${valueText(km)} km in ${valueText(t * 60)} min.`),
      },
      form: `fahrt-grenzen:${level}:zeit:${n}`,
      substance: v.id,
    }
  }
  // mittlere Geschwindigkeit: erst die Gesamtzeit, dann Strecke durch Zeit
  const showT = (h: number) => T`t = ${minLatex(h)}`
  const tb = valueStep(rng, focus, {
    id: 'gesamtzeit',
    title: 'Gesamtzeit',
    question: 'Wie lange dauert die ganze Fahrt?',
    right: t,
    wrong: [...carriedT, { rule: 'phys-abs-abschnitt-vergessen', value: t - Math.min(...times) }],
    show: showT,
    hint: 'Die Zeiten der Abschnitte zählen zusammen.',
    detailed: T`$t = ${times.map((_, i) => `t_${i + 1}`).join(' + ')} = ${minLatex(t)}$.`,
  })
  if (!tb) return null
  steps.push(tb.step)
  const vbar = km / t
  const showV = (x: number) => T`\bar v = ${qtyLatex(x, KMH)}`
  const mb = valueStep(rng, focus, {
    id: 'mittel',
    title: 'Mittlere Geschwindigkeit',
    question: 'Wie groß ist die mittlere Geschwindigkeit auf der ganzen Fahrt?',
    right: vbar,
    wrong: [
      { rule: 'phys-bew-mittel-der-geschwindigkeiten', value: meanOfSpeeds },
      { rule: 'phys-zeit-dezimal', value: km / ((t * 60) / 100) },
      ...tb.shown.map((k) => ({ rule: k.rule, value: km / k.value })),
    ],
    show: showV,
    hint: T`Mittlere Geschwindigkeit: ganze Strecke durch ganze Zeit, die Zeit in Stunden.`,
    detailed: T`$\bar v = \frac{${givenLatex(km, 'km', 3)}}{${minLatex(t)}} = \frac{${givenLatex(km, 'km', 3)}}{${qtyLatex(t, 'h')}} = ${qtyLatex(vbar, KMH)}$. Weil die langsamen Abschnitte länger dauern, zählen sie mehr als im einfachen Mittelwert.`,
    unit: KMH,
  })
  if (!mb) return null
  steps.push(mb.step)
  if (focus !== undefined && GRENZEN_LEVEL_RULES[level].includes(focus) && !has(steps, focus)) return null
  return {
    task: {
      ref,
      instruction: 'Fahrt mit zwei Grenzen',
      note,
      steps,
      cards: [CARD],
      answerLabel: T`\bar v`,
      resultLatex: showV(vbar),
      resultMotion: { ...routeFigure(v, route, sp.right, `${v.the} in ${n} Abschnitten, ${valueText(km)} km in ${valueText(t * 60)} min.`), secant: true },
    },
    form: `fahrt-grenzen:${level}:mittel:${n}`,
    substance: v.id,
  }
}

// ---------------------------------------------------------------- Klausurniveau: zwei Fahrzeuge, späterer Start

export type PairAsk = 'vorsprung' | 'start'
const WAITS = [2, 3, 5, 8, 10, 12, 15, 20]

function pairTask(rng: Rng, ref: TaskRef, focus: string | undefined, a: Vehicle, b: Vehicle, ask: PairAsk): PhysCalc | null {
  if (a.domain !== b.domain || !(a.vmax > b.vmax)) return null
  const route = drawRoute(rng, { ...a, avoid: [...(a.avoid ?? []), ...(b.avoid ?? [])] }, 3, false)
  if (route.length < 3) return null
  const spA = speedsOf(route, a.vmax)
  const spB = speedsOf(route, b.vmax)
  if (!distinctSpeeds(spA) || !distinctSpeeds(spB)) return null
  const tA = timeOf(route, spA.right)
  const tB = timeOf(route, spB.right)
  const gap = tB - tA
  if (!(gap * 60 >= 3)) return null
  // Wartezeit in ganzen Minuten, so dass das schnellere Fahrzeug noch mindestens eine Minute früher ankommt
  const waits = WAITS.filter((w) => w <= gap * 60 - 1)
  const wait = ask === 'vorsprung' ? (waits.length > 0 ? rng.pick(waits) : Math.max(1, Math.floor(gap * 30))) / 60 : gap
  if (ask === 'vorsprung' && !(gap - wait >= 1 / 60)) return null
  const km = kmOf(route)
  const result = ask === 'vorsprung' ? gap - wait : gap
  const showM = (h: number) => T`${ask === 'vorsprung' ? T`\Delta t` : 't_0'} = ${minLatex(h)}`
  const note = T`${a.who} (höchstens $${kmhLatex(a.vmax)}$) und ${b.who.charAt(0).toLowerCase()}${b.who.slice(1)} (höchstens $${kmhLatex(b.vmax)}$) fahren dieselbe Strecke: ${routeText(route)}. Die Vorgaben gelten jeweils für den ganzen Abschnitt; Anfahren und Bremsen kannst du weglassen. ${
    ask === 'vorsprung'
      ? T`${b.the.charAt(0).toUpperCase()}${b.the.slice(1)} fährt zuerst los, ${a.the} $t_0 = ${givenLatex(wait * 60, 'min', 0)}$ später. Wie viele Minuten vor ${b.the.replace(/^(der|das) /, 'dem ').replace(/^die /, 'der ')} kommt ${a.the} an?`
      : T`${b.the.charAt(0).toUpperCase()}${b.the.slice(1)} fährt zuerst los. Wie viel später darf ${a.the} höchstens losfahren, um nicht nach ${b.the.replace(/^(der|das) /, 'dem ').replace(/^die /, 'der ')} anzukommen?`
  }`
  const steps: GuidedStep[] = []
  const gA = speedStep(rng, focus, spA, a.the, a.vmax, a.idx)
  steps.push(gA)
  const showTA = (h: number) => T`t_\mathrm{${a.idx}} = ${minLatex(h)}`
  const showTB = (h: number) => T`t_\mathrm{${b.idx}} = ${minLatex(h)}`
  const totalStep = (v: Vehicle, sp: Speeds, g: GuidedStep, t: number, showT: (h: number) => string) =>
    valueStep(rng, focus, {
      id: `zeit-${v.idx}`,
      title: `Fahrzeit ${v.idx}`,
      question: `Wie lange braucht ${v.the} für die ganze Strecke?`,
      right: t,
      wrong: [...shownSpeedRules(g, sp).map((w) => ({ rule: w.rule, value: timeOf(route, w.speeds) })), { rule: 'phys-bew-mittel-der-geschwindigkeiten', value: km / (sp.right.reduce((x, y) => x + y, 0) / sp.right.length) }],
      show: showT,
      hint: T`Je Abschnitt $t = \frac{s}{v}$ mit der kleineren Grenze, dann zusammenzählen.`,
      detailed: T`${route.map((s, i) => T`$\frac{${givenLatex(s.km, 'km', 3)}}{${kmhLatex(sp.right[i])}}$`).join(' + ')} $= ${minLatex(t)}$.`,
    })
  const zA = totalStep(a, spA, gA, tA, showTA)
  if (!zA) return null
  steps.push(zA.step)
  const gB = speedStep(rng, focus, spB, b.the, b.vmax, b.idx)
  steps.push(gB)
  const zB = totalStep(b, spB, gB, tB, showTB)
  if (!zB) return null
  steps.push(zB.step)
  const carried = [...zA.shown.map((k) => ({ rule: k.rule, value: tB - k.value - (ask === 'vorsprung' ? wait : 0) })), ...zB.shown.map((k) => ({ rule: k.rule, value: k.value - tA - (ask === 'vorsprung' ? wait : 0) }))]
  const last = valueStep(rng, focus, {
    id: ask,
    title: ask === 'vorsprung' ? 'Vorsprung bei der Ankunft' : 'Späterer Start',
    question: ask === 'vorsprung' ? `Wie viele Minuten vor ${b.the.replace(/^(der|das) /, 'dem ').replace(/^die /, 'der ')} kommt ${a.the} an?` : `Wie viel später darf ${a.the} höchstens losfahren?`,
    right: result,
    wrong:
      ask === 'vorsprung'
        ? [
            { rule: 'phys-abs-startversatz', value: gap },
            { rule: 'phys-abs-startversatz-vorzeichen', value: gap + wait },
            ...carried,
          ]
        : [{ rule: 'phys-bew-mittel-der-geschwindigkeiten', value: km / (spB.right.reduce((x, y) => x + y, 0) / 3) - km / (spA.right.reduce((x, y) => x + y, 0) / 3) }, ...carried],
    show: showM,
    hint:
      ask === 'vorsprung'
        ? T`Lege eine Uhr fest, die beim Start von ${b.the} beginnt: ${b.the} kommt nach $t_\mathrm{${b.idx}}$ an, ${a.the} erst nach $t_0 + t_\mathrm{${a.idx}}$.`
        : T`Gleichzeitig ankommen heißt: Startverspätung plus Fahrzeit von ${a.the} ist so lang wie die Fahrzeit von ${b.the}.`,
    detailed:
      ask === 'vorsprung'
        ? T`Auf der gemeinsamen Uhr kommt ${a.the} nach $t_0 + t_\mathrm{${a.idx}} = ${minLatex(wait + tA)}$ an, ${b.the} nach $${minLatex(tB)}$. Der Vorsprung ist $\Delta t = ${minLatex(tB)} - ${minLatex(wait + tA)} = ${minLatex(result)}$.`
        : T`$t_0 + t_\mathrm{${a.idx}} = t_\mathrm{${b.idx}}$, also $t_0 = ${minLatex(tB)} - ${minLatex(tA)} = ${minLatex(result)}$.`,
    unit: 'min',
    unitFactor: 60,
  })
  if (!last) return null
  steps.push(last.step)
  if (focus !== undefined && GRENZEN_LEVEL_RULES[3].includes(focus) && !has(steps, focus)) return null
  // Bild: zwei Fahrzeuge, A wartet am Start; Treffpunkt, wenn A den anderen einholt
  const end = Math.max(wait + tA, tB)
  const piecesA = routePieces(route, spA.right, wait, end)
  const piecesB = routePieces(route, spB.right, 0, end)
  let meet: { t: number; x: number } | undefined
  if (ask === 'start') meet = { t: tB * 60, x: km }
  else {
    let lo = wait * 60
    let hi = (wait + tA) * 60
    const diff = (x: number) => positionAt(piecesA, x) - positionAt(piecesB, x)
    if (diff(hi) > 0) {
      for (let i = 0; i < 80; i++) {
        const mid = (lo + hi) / 2
        if (diff(mid) >= 0) hi = mid
        else lo = mid
      }
      meet = { t: hi, x: positionAt(piecesA, hi) }
    } else if (near(diff(hi), 0)) meet = { t: hi, x: km }
  }
  return {
    task: {
      ref,
      instruction: 'Zwei Fahrzeuge, zwei Grenzen',
      note,
      steps,
      cards: [CARD],
      answerLabel: ask === 'vorsprung' ? T`\Delta t` : 't_0',
      resultLatex: showM(result),
      resultMotion: {
        body: a.body,
        name: a.the,
        idx: a.idx,
        pieces: piecesA,
        second: { body: b.body, name: b.the, idx: b.idx, pieces: piecesB },
        ...(meet ? { meet } : {}),
        xUnit: 'km',
        tUnit: 'min',
        vUnit: KMH,
        vFactor: 60,
        marks: [
          { at: 0, label: 'Start' },
          { at: km, label: `${valueText(km)} km` },
        ],
        words: `Bewegung abspielen: ${a.the} startet ${valueText(wait * 60)} min nach ${b.the.replace(/^(der|das) /, 'dem ').replace(/^die /, 'der ')}; beide fahren ${valueText(km)} km.`,
        caption: T`Zwei Streckenzüge: ${a.the} wartet erst am Start (waagerechtes Stück), fährt dann aber in den schnelleren Abschnitten steiler.${meet ? ' Wo sich die Kurven treffen, holt das schnellere Fahrzeug das langsamere ein.' : ''} Das $v$-$t$-Diagramm zeigt zwei Treppen.`,
      },
    },
    form: `fahrt-grenzen:3:${ask}`,
    substance: `${a.id}-${b.id}`,
  }
}

// ---------------------------------------------------------------- Rechenart „fahrt-grenzen“

export const GRENZEN_LEVEL_RULES: Readonly<Record<Level, readonly string[]>> = {
  1: ['phys-abs-nur-limit', 'phys-abs-nur-hoechstwert', 'phys-abs-groessere-grenze', 'phys-bew-kehrwert', 'phys-bew-mittel-der-geschwindigkeiten', 'phys-abs-abschnitt-vergessen', 'phys-zeit-dezimal'],
  2: ['phys-abs-nur-limit', 'phys-abs-nur-hoechstwert', 'phys-abs-groessere-grenze', 'phys-bew-kehrwert', 'phys-bew-nicht-umgerechnet', 'phys-bew-mittel-der-geschwindigkeiten', 'phys-abs-abschnitt-vergessen', 'phys-zeit-dezimal'],
  3: ['phys-abs-nur-limit', 'phys-abs-nur-hoechstwert', 'phys-abs-groessere-grenze', 'phys-bew-mittel-der-geschwindigkeiten', 'phys-abs-startversatz', 'phys-abs-startversatz-vorzeichen'],
  4: [],
  5: [],
}

// zwei Fahrzeuge derselben Art, das erste schneller
// Zonen, die beide befahren; ein Paar zählt nur, wenn es dort für beide Fahrzeuge beide Grenzen gibt (Reisebus und Traktor nicht: Über
// dem Höchstwert des Busses liegt nur die Autobahn, und die fährt der Traktor nicht)
const commonZones = (a: Vehicle, b: Vehicle) => ZONES.filter((z) => z.domain === a.domain && ![...(a.avoid ?? []), ...(b.avoid ?? [])].includes(z.id))
export const VEHICLE_PAIRS: readonly (readonly [Vehicle, Vehicle])[] = VEHICLES.flatMap((a) => VEHICLES.filter((b) => b.domain === a.domain && b.vmax < a.vmax).map((b) => [a, b] as const)).filter(([a, b]) => {
  const zones = commonZones(a, b)
  return zones.length >= 3 && zones.some((z) => z.limit > a.vmax) && zones.some((z) => z.limit < b.vmax)
})

function grenzenTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): PhysCalc | null {
  const own = focus !== undefined && GRENZEN_LEVEL_RULES[level].includes(focus)
  const build = (x: string | undefined): PhysCalc | null => {
    // Untertyp: Frage:Anzahl:Fahrzeug bzw. auf Klausurniveau Frage:Fahrzeug-Fahrzeug
    const [askSub, nSub, idSub] = (x ?? '').split(':')
    if (level === 3) {
      const pair = VEHICLE_PAIRS.find(([a, b]) => `${a.id}-${b.id}` === nSub) ?? rng.pick(VEHICLE_PAIRS)
      const ask: PairAsk = askSub === 'vorsprung' || askSub === 'start' ? askSub : rng.pick(['vorsprung', 'start'] as const)
      return pairTask(rng, ref, focus, pair[0], pair[1], ask)
    }
    const v = VEHICLES.find((y) => y.id === idSub) ?? rng.pick(VEHICLES)
    const ask: RouteAsk = askSub === 'zeit' || askSub === 'mittel' ? askSub : rng.pick(['zeit', 'mittel'] as const)
    // höchstens so viele Abschnitte, wie es für das Fahrzeug Arten gibt (der Museumszug fährt keine Schnellfahrstrecke)
    const zones = ZONES.filter((z) => z.domain === v.domain && !(v.avoid ?? []).includes(z.id)).length
    const n = level === 1 ? 2 : Math.min(zones, nSub === '3' || nSub === '4' ? Number(nSub) : rng.pick([3, 4]))
    return routeTask(rng, ref, focus, level === 1 ? 1 : 2, v, ask, n)
  }
  const fix = () => {
    if (level === 3) {
      const [a, b] = rng.pick(VEHICLE_PAIRS)
      return `${rng.pick(['vorsprung', 'start'] as const)}:${a.id}-${b.id}`
    }
    return `${rng.pick(['zeit', 'mittel'] as const)}:${level === 1 ? 2 : rng.pick([3, 4])}:${rng.pick(VEHICLES).id}`
  }
  if (sub) return retry(() => build(sub))
  if (!own) {
    const fixed = fix()
    // manche Paare passen selten: dann eine andere Situation
    return retry(() => build(fixed)) ?? retry(() => build(fix()))
  }
  for (let i = 0; i < 400; i++) {
    const calc = build(undefined)
    if (calc) return calc
  }
  return null
}

export const GRENZEN_GENERATORS: readonly PhysGenerator[] = [
  {
    kind: 'fahrt-grenzen',
    part: PART,
    weights: { 1: 0.35, 2: 0.4, 3: 0.35 },
    errors: [...new Set([...GRENZEN_LEVEL_RULES[1], ...GRENZEN_LEVEL_RULES[2], ...GRENZEN_LEVEL_RULES[3]])],
    free: true,
    generate: (level, rng, ref, focus) => grenzenTask(level, rng, ref, focus),
    example: (level, rng, sub) => grenzenTask(level, rng, { level, seed: 0 }, undefined, sub),
  },
]
