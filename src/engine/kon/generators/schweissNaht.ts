import type { GuidedStep } from '../../guided/types.ts'
import type { Explanation } from '../../quiz/types.ts'
import type { Rng } from '../../random/rng.ts'
import { type Rational, rat, ratDiv, ratEq, ratMul, ratSub, ratToNumber } from '../../rational.ts'
import { numberTex, withUnit } from '../format.ts'
import { filletId, seamsId } from '../weldFigures.ts'
import { type Weld, lengthForArea, savedPercent, weldArea, weldVolume } from '../welding.ts'
import { type Amount, amountStep, complete, equals } from './kostenShared.ts'
import { type KonGenerator, type KonWrong, cap, ex, konChoices } from './shared.ts'

// Kehlnähte rechnen (M15 Schritt 6): Tragfläche a·L, Schweißgut a²·L. Lange dünne Naht statt kurzer dicker.
// - naht-messen: Nahtlänge aus der Lage, Tragfläche, Schweißgut; Vertiefung rückwärts aus der nötigen Tragfläche (auch frei)
// - naht-tausch: dicke Naht durch eine dünne mit derselben Tragfläche ersetzen, Schweißgut sparen (auch frei)
// - naht-wahl: vier Nähte vergleichen, die sparsamste wählen, die genug trägt (auch frei)
// - naht-verhaeltnis: Nahtdicke oder Länge ändern, ohne Zahlen
// Formeln stehen nur in den Grundlagen dabei: In der Klausur muss man sie auswendig können.

const f = String.raw
const PART = 'nahtdicke'
const CARD = 'kon-naht-rechnen'
const THIN = 'kon-naht-duenn'
const n = (x: number | Rational, digits = 2) => numberTex(typeof x === 'number' ? x : ratToNumber(x), digits)
const mm = (x: number | Rational) => withUnit(typeof x === 'number' ? x : ratToNumber(x), 'mm')
export const mm2Tex = (x: Rational) => f`$${n(x)}\,\text{mm}^2$`
export const mm3Tex = (x: Rational) => f`$${n(x, 0)}\,\text{mm}^3$`
const R = (x: number | Rational) => (typeof x === 'number' ? rat(Math.round(x * 100), 100) : x)

// Wo die Naht sitzt, damit sich die Aufgaben nicht nur in den Zahlen unterscheiden
export const SEAM_PLACES = [
  { id: 'konsole', at: 'an einer Konsole' },
  { id: 'lagerbock', at: 'an einem Lagerbock' },
  { id: 'gestell', at: 'an einem Maschinengestell' },
  { id: 'pumpe', at: 'an der Halterung einer Pumpe' },
  { id: 'anhaenger', at: 'an der Deichsel eines Anhängers' },
  { id: 'gelaender', at: 'am Pfosten eines Geländers' },
  { id: 'hebebuehne', at: 'am Arm einer Hebebühne' },
  { id: 'regal', at: 'am Fuß eines Schwerlastregals' },
  { id: 'pflug', at: 'am Rahmen eines Pflugs' },
  { id: 'behaelter', at: 'an der Öse eines Behälters' },
] as const

type Named = { readonly id?: string; readonly title?: string; readonly question?: string; readonly figure?: string; readonly hint?: string }

// ---------------------------------------------------------------- Rechenschritte (auch in der Klausuraufgabe)

// half: Es gibt zwei gleiche Nähte, l ist die Länge beider zusammen
export function areaStep(rng: Rng, a: number, l: Rational, spec: Named & { readonly half?: boolean } = {}, focus?: string): GuidedStep | null {
  const { half, ...named } = spec
  const value = weldArea(a, l)
  return amountStep(
    rng,
    {
      id: 'naht-flaeche',
      title: 'Tragfläche',
      question: 'Wie groß ist die Fläche, mit der die Naht trägt?',
      hint: 'Stell dir vor, die Naht reißt an ihrer dünnsten Stelle durch. Wie breit und wie lang ist die Bruchfläche?',
      ...named,
      correct: value,
      unit: 'mm2',
      wrongs: rng.shuffle<Amount>([
        { rule: 'kon-naht-flaeche-quadrat', value: weldVolume(a, l) },
        { rule: 'kon-naht-flaeche-schenkel', value: ratMul(rat(2), value) },
        { rule: 'kon-naht-flaeche-halb', value: ratDiv(value, rat(2)) },
        ...(half ? [{ rule: 'kon-naht-seite', value: ratDiv(value, rat(2)) }] : []),
      ]),
      explanation: ex(f`Die Naht trägt dort, wo sie am dünnsten ist. Diese Fläche ist so breit wie die Nahtdicke und so lang wie die Naht: $A = a \cdot L = ${n(a)} \cdot ${n(l)} = ${n(value)}\,\text{mm}^2$.`, f`$A = a \cdot L = ${n(a)} \cdot ${n(l)} = ${n(value)}\,\text{mm}^2$.`),
      cards: [CARD],
    },
    focus,
  )
}

export function volumeStep(rng: Rng, a: number, l: Rational, spec: Named & { readonly half?: boolean } = {}, focus?: string): GuidedStep | null {
  const { half, ...named } = spec
  const value = weldVolume(a, l)
  const square = ratMul(R(a), R(a))
  return amountStep(
    rng,
    {
      id: 'naht-gut',
      title: 'Schweißgut',
      question: 'Wie viel Schweißgut braucht die Naht?',
      hint: 'Der Querschnitt der Naht ist ein Dreieck. Seine Höhe ist die Nahtdicke, seine Grundseite ist doppelt so lang.',
      ...named,
      correct: value,
      unit: 'mm3',
      wrongs: rng.shuffle<Amount>([
        { rule: 'kon-naht-volumen-einfach', value: weldArea(a, l) },
        { rule: 'kon-naht-volumen-halb', value: ratDiv(value, rat(2)) },
        { rule: 'kon-naht-volumen-doppelt', value: ratMul(rat(2), value) },
        ...(half ? [{ rule: 'kon-naht-seite', value: ratDiv(value, rat(2)) }] : []),
      ]),
      explanation: ex(f`Der Querschnitt ist ein Dreieck mit der Höhe $a$ und der Grundseite $2 \cdot a$, also $\frac{2 \cdot a \cdot a}{2} = a^2$. Mal Länge: $V = a^2 \cdot L = ${n(square)} \cdot ${n(l)} = ${n(value, 0)}\,\text{mm}^3$.`, f`$V = a^2 \cdot L = ${n(square)} \cdot ${n(l)} = ${n(value, 0)}\,\text{mm}^3$.`),
      cards: [CARD],
    },
    focus,
  )
}

// Länge einer dünneren Naht mit derselben Tragfläche
export function sameAreaStep(rng: Rng, before: Weld, a: number, spec: Named = {}, focus?: string): GuidedStep | null {
  const area = weldArea(before.a, before.l)
  const value = lengthForArea(area, a)
  return amountStep(
    rng,
    {
      id: 'naht-neu',
      title: 'Neue Nahtlänge',
      question: 'Wie lang muss die dünnere Naht werden, damit sie mit derselben Fläche trägt?',
      hint: 'Rechne zuerst die Tragfläche der alten Naht aus.',
      ...spec,
      correct: value,
      unit: 'mm',
      wrongs: rng.shuffle<Amount>([
        { rule: 'kon-naht-laenge-gleich', value: rat(before.l) },
        { rule: 'kon-naht-laenge-umgekehrt', value: ratDiv(ratMul(R(before.l), R(a)), R(before.a)) },
        { rule: 'kon-naht-laenge-quadratisch', value: ratDiv(weldVolume(before.a, before.l), ratMul(R(a), R(a))) },
      ]),
      explanation: ex(
        f`Die alte Naht trägt mit $${n(before.a)} \cdot ${n(before.l)} = ${n(area)}\,\text{mm}^2$. Die neue braucht dafür die Länge $L = \frac{A}{a} = \frac{${n(area)}}{${n(a)}} ${equals(value)} ${n(value)}\,\text{mm}$.`,
        f`$L = \frac{A}{a} = \frac{${n(area)}}{${n(a)}} ${equals(value)} ${n(value)}\,\text{mm}$.`,
      ),
      cards: [THIN],
    },
    focus,
  )
}

// gespartes Schweißgut; after darf ein eigenes Ergebnis sein (Klausur). sameLength: Schweißgut der neuen Dicke mit der alten Länge
export function savingStep(rng: Rng, before: Rational, after: Rational, sameLength: Rational | null, spec: Named = {}, focus?: string): GuidedStep | null {
  const value = savedPercent(before, after)
  const percent = (part: Rational, whole: Rational) => ratMul(ratDiv(part, whole), rat(100))
  return amountStep(
    rng,
    {
      id: 'naht-gespart',
      title: 'Ersparnis',
      question: 'Wie viel Prozent Schweißgut spart die dünne Naht gegenüber der dicken?',
      hint: 'Der Unterschied zählt. Welche der beiden Nähte ist das Ganze, von dem du ausgehst?',
      ...spec,
      correct: value,
      unit: 'prozent',
      wrongs: rng.shuffle<Amount>([
        { rule: 'kon-naht-anteil', value: percent(after, before) },
        { rule: 'kon-naht-bezug', value: percent(ratSub(before, after), after) },
        ...(sameLength ? [{ rule: 'kon-naht-quadrat-ersparnis', value: savedPercent(before, sameLength) }] : []),
      ]),
      explanation: ex(
        f`Die dicke Naht braucht ${mm3Tex(before)}, die dünne ${mm3Tex(after)}. Gespart sind, bezogen auf die dicke Naht, $\frac{${n(before, 0)} - ${n(after, 0)}}{${n(before, 0)}} \cdot 100\,\% ${equals(ratMul(value, rat(10)))} ${n(value, 1)}\,\%$.`,
        f`$\frac{${n(before, 0)} - ${n(after, 0)}}{${n(before, 0)}} \cdot 100\,\% ${equals(ratMul(value, rat(10)))} ${n(value, 1)}\,\%$.`,
      ),
      cards: [THIN],
    },
    focus,
  )
}

// ---------------------------------------------------------------- Nahtlänge aus der Lage

export type SeamRun = { readonly kind: 'seiten' | 'ringsum' | 'stuecke'; readonly id: string; readonly text: string; readonly total: Rational; readonly half: boolean; readonly wrongs: readonly Amount[]; readonly setup: string }

export function seamRun(rng: Rng, kind: SeamRun['kind']): SeamRun {
  if (kind === 'seiten') {
    const b = rng.pick([80, 90, 110, 120, 140, 150, 160, 180, 220, 240])
    const s = rng.pick([10, 12, 15, 20].filter((x) => x / b >= 0.07))
    const plate = rng.pick([b + 60, b + 100, 2 * b + 20])
    return {
      kind, id: `${b}x${s}`, half: true, total: rat(2 * b), setup: f`2 \cdot ${b}`,
      text: `Ein Blech steht senkrecht auf einer ${mm(plate)} langen Platte. Es ist ${mm(b)} lang und ${mm(s)} dick. Geschweißt wird links und rechts an den beiden langen Seiten.`,
      wrongs: [
        { rule: 'kon-naht-seite', value: rat(b) },
        { rule: 'kon-naht-umfang', value: rat(2 * (b + s)) },
        { rule: 'kon-naht-platte', value: rat(2 * plate) },
      ],
    }
  }
  if (kind === 'ringsum') {
    const b = rng.pick([60, 80, 100, 120, 140])
    const h = rng.pick([30, 40, 50, 60, 70].filter((x) => x < b))
    const plate = rng.pick([b + 80, b + 100])
    return {
      kind, id: `${b}x${h}`, half: true, total: rat(2 * (b + h)), setup: f`2 \cdot (${b} + ${h})`,
      text: `Ein Rechteckrohr steht senkrecht auf einer quadratischen Platte mit ${mm(plate)} Kantenlänge. Außen misst es ${mm(b)} mal ${mm(h)}. Es wird ringsum angeschweißt.`,
      wrongs: [
        { rule: 'kon-naht-seite', value: rat(b + h), why: ex('Das sind nur zwei der vier Seiten. Geschweißt wird ganz herum.', 'Das sind nur zwei der vier Seiten.') },
        { rule: 'kon-naht-umfang', value: rat(b * h), why: ex('So bekommst du die Fläche, die das Rohr bedeckt. Die Naht läuft aber am Rand entlang.', 'Die Naht läuft am Rand entlang.') },
        { rule: 'kon-naht-platte', value: rat(4 * plate) },
      ],
    }
  }
  const count = rng.pick([3, 4, 5, 6])
  const l = rng.pick([30, 40, 50, 60])
  const gap = rng.pick([20, 40, 50, 80].filter((x) => x !== l))
  return {
    kind, id: `${count}x${l}-${gap}`, half: true, total: rat(2 * count * l), setup: f`2 \cdot ${count} \cdot ${l}`,
    text: `Ein langes Blech steht senkrecht auf einer Platte. Auf jeder der beiden Seiten sitzen ${count} Nahtstücke von je ${mm(l)}, dazwischen bleiben Lücken von je ${mm(gap)}.`,
    wrongs: [
      { rule: 'kon-naht-seite', value: rat(count * l) },
      { rule: 'kon-naht-luecken', value: rat(2 * (count * l + (count - 1) * gap)) },
      { rule: 'kon-naht-stuecke', value: rat(2 * l) },
    ],
  }
}

export const runStep = (rng: Rng, run: SeamRun, spec: Named = {}, focus?: string): GuidedStep | null =>
  amountStep(
    rng,
    {
      id: 'naht-laenge',
      title: 'Nahtlänge',
      question: 'Wie lang sind alle Nähte zusammen?',
      hint: 'Fahr in Gedanken mit dem Brenner an jeder Naht entlang und zähl die Wege zusammen.',
      ...spec,
      correct: run.total,
      unit: 'mm',
      wrongs: rng.shuffle([...run.wrongs]),
      explanation: ex(
        `${run.kind === 'seiten' ? 'Zwei Seiten werden geschweißt, jede so lang wie das Blech' : run.kind === 'ringsum' ? 'Ringsum heißt: der Umfang des Rohrs' : 'Es zählen nur die Nahtstücke, auf beiden Seiten'}: $L = ${run.setup} = ${n(run.total)}\\,\\text{mm}$.`,
        `$L = ${run.setup} = ${n(run.total)}\\,\\text{mm}$.`,
      ),
      cards: [CARD],
    },
    focus,
  )

export const weldText = (w: Weld) => f`$a = ${n(w.a)}\,\text{mm}$ dick und $L = ${n(w.l)}\,\text{mm}$ lang`

const measure: KonGenerator = {
  kind: 'naht-messen',
  part: PART,
  free: true,
  weights: { 1: 9, 2: 6, 3: 7 },
  errors: ['kon-naht-flaeche-quadrat', 'kon-naht-flaeche-schenkel', 'kon-naht-flaeche-halb', 'kon-naht-seite', 'kon-naht-volumen-einfach', 'kon-naht-volumen-halb', 'kon-naht-volumen-doppelt', 'kon-naht-umfang', 'kon-naht-platte', 'kon-naht-luecken', 'kon-naht-stuecke', 'kon-naht-laenge-mal', 'kon-naht-laenge-quadrat', 'kon-naht-eine'],
  generate(level, rng, ref, focus) {
    const place = rng.pick(SEAM_PLACES)
    if (level === 1) {
      const w: Weld = { a: rng.pick([3, 4, 5, 6, 7, 8]), l: rng.pick([80, 120, 150, 180, 200, 250, 300, 350, 400]) }
      const l = rat(w.l)
      const figure = filletId(w)
      const steps = [
        areaStep(rng, w.a, l, { question: f`Mit welcher Fläche trägt die Naht? Es gilt $A = a \cdot L$.`, figure }, focus),
        volumeStep(rng, w.a, l, { question: f`Wie viel Schweißgut braucht sie? Es gilt $V = a^2 \cdot L$.`, figure }, focus),
      ]
      if (!complete(steps, focus)) return null
      return {
        task: { ref, instruction: 'Tragfläche und Schweißgut', situation: `${cap(place.at)} sitzt eine Kehlnaht. Sie ist ${weldText(w)}.`, steps, cards: [CARD], resultQuestion: 'Diese Naht:', resultText: `Sie trägt mit ${mm2Tex(weldArea(w.a, l))} und braucht ${mm3Tex(weldVolume(w.a, l))} Schweißgut.`, resultFigure: figure },
        form: `naht-messen:1:${place.id}:${w.a}x${w.l}`,
        substance: 'naht-gerade',
      }
    }
    if (level === 2) {
      // rückwärts: aus der nötigen Tragfläche die Länge jeder der beiden Nähte
      const a = rng.pick([3, 4, 5, 6])
      const each = rng.pick([60, 80, 90, 100, 120, 150, 180, 200])
      const area = rat(2 * a * each)
      const total = rat(2 * each)
      const steps = [
        amountStep(
          rng,
          {
            id: 'naht-noetig',
            title: 'Länge je Seite',
            question: 'Wie lang muss die Naht auf jeder der beiden Seiten mindestens sein?',
            correct: rat(each),
            unit: 'mm',
            wrongs: rng.shuffle<Amount>([
              { rule: 'kon-naht-eine', value: total },
              { rule: 'kon-naht-laenge-quadrat', value: ratDiv(area, rat(2 * a * a)) },
              { rule: 'kon-naht-laenge-mal', value: ratDiv(ratMul(area, rat(a)), rat(2)) },
            ]),
            hint: 'Welche Gesamtlänge braucht eine Naht dieser Dicke, um auf die Fläche zu kommen? Und auf wie viele Seiten verteilt sie sich?',
            explanation: ex(f`Zusammen: $L = \frac{A}{a} = \frac{${n(area)}}{${a}} = ${n(total)}\,\text{mm}$. Auf zwei Seiten verteilt sind das je $\frac{${n(total)}}{2} = ${each}\,\text{mm}$.`, f`$\frac{${n(area)}}{${a}} = ${n(total)}\,\text{mm}$, je Seite die Hälfte.`),
            cards: [CARD],
          },
          focus,
        ),
        volumeStep(rng, a, total, { question: 'Wie viel Schweißgut brauchen beide Nähte zusammen?', half: true }, focus),
      ]
      if (!complete(steps, focus)) return null
      return {
        task: { ref, instruction: 'Naht auslegen', situation: `${cap(place.at)} wird ein Blech links und rechts mit je einer gleich langen Kehlnaht angeschweißt. Zusammen müssen beide mit ${mm2Tex(area)} tragen. Die Nahtdicke ist $a = ${a}\\,\\text{mm}$.`, steps, cards: [CARD], resultQuestion: 'So werden die Nähte:', resultText: `Zwei Nähte, je ${mm(each)} lang und ${mm(a)} dick, zusammen ${mm3Tex(weldVolume(a, total))} Schweißgut.` },
        form: `naht-messen:2:${place.id}:${a}x${each}`,
        substance: 'naht-rueckwaerts',
      }
    }
    const run = seamRun(rng, rng.pick(['seiten', 'ringsum', 'stuecke']))
    const a = rng.pick([3, 4, 5, 6])
    const steps = [runStep(rng, run, {}, focus), areaStep(rng, a, run.total, { question: 'Mit welcher Fläche tragen alle Nähte zusammen?', half: run.half }, focus), volumeStep(rng, a, run.total, { question: 'Wie viel Schweißgut brauchen alle Nähte zusammen?', half: run.half }, focus)]
    if (!complete(steps, focus)) return null
    return {
      task: { ref, instruction: 'Nähte berechnen', situation: `${run.text} Alle Nähte sind Kehlnähte mit der Nahtdicke $a = ${a}\\,\\text{mm}$.`, steps, cards: [CARD], resultQuestion: 'Alle Nähte zusammen:', resultText: `${mm(run.total)} lang, Tragfläche ${mm2Tex(weldArea(a, run.total))}, Schweißgut ${mm3Tex(weldVolume(a, run.total))}.` },
      form: `naht-messen:3:${run.kind}:${run.id}:${a}`,
      substance: `naht-${run.kind}`,
    }
  },
}

// ---------------------------------------------------------------- dick gegen dünn tauschen

// alte und neue Dicke; bei 1/2 und 5/8 fielen richtige und falsche Prozente zusammen
export const SWAPS_A: readonly (readonly [before: number, after: number])[] = [[10, 4], [5, 3], [10, 6], [8, 6], [6, 4], [10, 7], [7, 4], [8, 3], [9, 4]]
export function swapWeld(rng: Rng): { readonly before: Weld; readonly a: number; readonly after: Rational } {
  const [a1, a2] = rng.pick(SWAPS_A)
  const l = rng.pick([12, 18, 24, 30, 36, 42].map((k) => k * a2).filter((x) => x >= 60 && x <= 260))
  return { before: { a: a1, l }, a: a2, after: lengthForArea(weldArea(a1, l), a2) }
}

function placeStep(rng: Rng, needed: Rational, room: number, focus?: string): GuidedStep {
  const fits = ratToNumber(needed) <= room
  const texts = { yes: 'Ja, der Platz reicht für die dünnere Naht', no: 'Nein, die dünnere Naht wird dafür zu lang' }
  const wrong: KonWrong[] = [
    { content: fits ? texts.no : texts.yes, mis: 'kon-naht-platz' },
    { content: 'Ja, denn an der Nahtlänge ändert sich nichts', mis: 'kon-mis-sn-gleich', why: ex('Eine dünnere Naht derselben Länge trägt mit weniger Fläche. Schau auf dein erstes Ergebnis.', 'Schau auf dein erstes Ergebnis.') },
    { content: 'Nein, denn eine dünne Naht hält grundsätzlich nicht', mis: 'kon-mis-sn-sicher', why: ex('Mit genügend Länge hat sie dieselbe Tragfläche wie die dicke. Entscheidend ist hier nur der Platz.', 'Entscheidend ist hier nur der Platz.') },
  ]
  return {
    id: 'naht-platz',
    title: 'Platz am Bauteil',
    question: `Am Bauteil ist Platz für Nähte von zusammen ${mm(room)} Länge. Kannst du die dicke Naht ersetzen?`,
    choices: konChoices(rng, { content: fits ? texts.yes : texts.no }, wrong, focus),
    hint: 'Vergleiche den Platz mit der Länge, die du ausgerechnet hast.',
    explanation: ex(`Nötig sind ${mm(needed)}, Platz ist für ${mm(room)}.${fits ? '' : ' Dann muss die Naht etwas dicker werden oder das Blech weiter überlappen.'}`, `Nötig sind ${mm(needed)}, Platz ist für ${mm(room)}.`),
    cards: [THIN],
  }
}

const swap: KonGenerator = {
  kind: 'naht-tausch',
  part: PART,
  free: true,
  weights: { 2: 7, 3: 8 },
  errors: ['kon-naht-laenge-gleich', 'kon-naht-laenge-umgekehrt', 'kon-naht-laenge-quadratisch', 'kon-naht-volumen-einfach', 'kon-naht-volumen-halb', 'kon-naht-volumen-doppelt', 'kon-naht-anteil', 'kon-naht-bezug', 'kon-naht-quadrat-ersparnis', 'kon-naht-platz', 'kon-mis-sn-gleich', 'kon-mis-sn-sicher'],
  generate(level, rng, ref, focus) {
    const place = rng.pick(SEAM_PLACES)
    const { before, a, after } = swapWeld(rng)
    const [v1, v2] = [weldVolume(before.a, before.l), weldVolume(a, after)]
    const same = weldVolume(a, before.l)
    const steps: (GuidedStep | null)[] = [sameAreaStep(rng, before, a, {}, focus)]
    let room = 0
    if (level === 2) {
      steps.push(volumeStep(rng, a, after, { question: 'Wie viel Schweißgut braucht die neue, dünnere Naht?' }, focus))
      steps.push(savingStep(rng, v1, v2, same, { question: `Die alte Naht brauchte ${mm3Tex(v1)}. Wie viel Prozent davon sparst du?` }, focus))
    } else {
      steps.push(savingStep(rng, v1, v2, same, {}, focus))
      const need = ratToNumber(after)
      room = 10 * Math.round((need * rng.pick([0.7, 0.8, 1.2, 1.35])) / 10)
      steps.push(placeStep(rng, after, room, focus))
    }
    if (!complete(steps, focus)) return null
    return {
      task: {
        ref,
        instruction: 'Dünner und länger schweißen',
        situation: `${cap(place.at)} sitzt eine Kehlnaht. Sie ist ${weldText(before)}. Eine dünnere Naht mit $a = ${a}\\,\\text{mm}$ soll sie ersetzen und mit derselben Fläche tragen.`,
        steps,
        cards: [THIN, CARD],
        resultQuestion: 'Dicke und dünne Naht mit derselben Tragfläche:',
        resultText: `Die dünne ist ${mm(after)} lang und braucht nur ${mm3Tex(v2)} statt ${mm3Tex(v1)} Schweißgut.`,
        resultFigure: seamsId([before, { a, l: ratToNumber(after) }]),
      },
      form: `naht-tausch:${level}:${place.id}:${before.a}x${before.l}-${a}`,
      substance: `naht-tausch-${before.a}-${a}`,
    }
  },
}

// ---------------------------------------------------------------- sparsamste Naht wählen

export type SeamChoice = { readonly need: number; readonly welds: readonly Weld[]; readonly best: number; readonly thickest: number }
export function seamChoice(rng: Rng): SeamChoice | null {
  const need = rng.pick([900, 1200, 1500, 1800, 2000, 2400, 3000])
  const as = rng.shuffle([3, 4, 5, 6, 8, 10]).slice(0, 4)
  // die dünnste und eine weitere tragen oft zu wenig, sonst gewänne immer die dünnste
  const weak = new Set([Math.min(...as), ...(rng.chance(0.4) ? [rng.pick(as)] : [])])
  const welds = as.map((a) => ({ a, l: weak.has(a) ? 10 * Math.floor((need * rng.pick([0.7, 0.8, 0.88])) / a / 10) : 10 * Math.ceil((need * rng.pick([1, 1.05, 1.15])) / a / 10) }))
  const [area, volume] = [(w: Weld) => w.a * w.l, (w: Weld) => w.a * w.a * w.l]
  const strong = welds.filter((w) => area(w) >= need).sort((x, y) => volume(x) - volume(y))
  if (strong.length < 2 || volume(strong[1]) < 1.15 * volume(strong[0])) return null
  // jede schwache Naht liegt deutlich unter der nötigen Fläche
  if (welds.some((w) => area(w) < need && area(w) > 0.93 * need)) return null
  return { need, welds, best: welds.indexOf(strong[0]), thickest: welds.indexOf(strong.at(-1)!) }
}

export function seamPickStep(rng: Rng, c: SeamChoice, spec: Named = {}, focus?: string): GuidedStep {
  const strong = (w: Weld) => w.a * w.l >= c.need
  const wrong: KonWrong[] = c.welds.flatMap((w, i): KonWrong[] =>
    i === c.best ? [] : [{ content: `Naht ${i + 1}`, mis: strong(w) ? 'kon-naht-mehr-gut' : 'kon-naht-traegt' }],
  )
  const table = c.welds.map((w, i) => f`Naht ${i + 1}: $A = ${n(w.a)} \cdot ${n(w.l)} = ${n(w.a * w.l)}\,\text{mm}^2$${strong(w) ? f`, $V = ${n(w.a * w.a)} \cdot ${n(w.l)} = ${n(w.a * w.a * w.l)}\,\text{mm}^3$` : ', das ist zu wenig'}.`).join('\n')
  const choices = konChoices(rng, { content: `Naht ${c.best + 1}` }, wrong, focus)
  return {
    id: 'naht-wahl',
    title: 'Naht wählen',
    question: 'Welche Naht trägt mit genügend Fläche und braucht dabei am wenigsten Schweißgut?',
    choices: [...choices].sort((x, y) => x.content.localeCompare(y.content)),
    hint: 'Streich zuerst die Nähte, die zu wenig tragen. Vergleiche danach nur noch das Schweißgut.',
    explanation: ex(table, `Naht ${c.best + 1} trägt genug und braucht das wenigste Schweißgut.`),
    cards: [THIN, CARD],
    ...spec,
  }
}

const choose: KonGenerator = {
  kind: 'naht-wahl',
  part: PART,
  free: true,
  weights: { 2: 5, 3: 6 },
  errors: ['kon-naht-mehr-gut', 'kon-naht-traegt', 'kon-naht-volumen-einfach', 'kon-naht-volumen-halb', 'kon-naht-volumen-doppelt', 'kon-naht-anteil', 'kon-naht-bezug', 'kon-naht-quadrat-ersparnis'],
  generate(level, rng, ref, focus) {
    const place = rng.pick(SEAM_PLACES)
    const c = seamChoice(rng)
    if (!c) return null
    const [best, thick] = [c.welds[c.best], c.welds[c.thickest]]
    const figure = seamsId(c.welds)
    const [v1, v2] = [weldVolume(thick.a, thick.l), weldVolume(best.a, best.l)]
    const steps: (GuidedStep | null)[] = [seamPickStep(rng, c, { figure }, focus), volumeStep(rng, best.a, rat(best.l), { question: 'Wie viel Schweißgut braucht diese Naht?', figure }, focus)]
    if (level === 3) steps.push(savingStep(rng, v1, v2, weldVolume(best.a, thick.l), { question: `Wie viel Prozent Schweißgut spart sie gegenüber Naht ${c.thickest + 1}?`, figure }, focus))
    if (!complete(steps, focus)) return null
    return {
      task: { ref, instruction: 'Sparsamste Naht wählen', situation: `${cap(place.at)} muss eine Kehlnaht mit mindestens ${mm2Tex(rat(c.need))} tragen. Zur Wahl stehen vier Nähte.`, steps, cards: [THIN, CARD], resultQuestion: 'Die beste Wahl:', resultText: `Naht ${c.best + 1}: ${mm(best.a)} dick, ${mm(best.l)} lang, ${mm3Tex(v2)} Schweißgut.`, resultFigure: figure },
      form: `naht-wahl:${level}:${place.id}:${c.need}:${c.welds.map((w) => w.a).join('-')}`,
      substance: `naht-wahl-${best.a}`,
    }
  },
}

// ---------------------------------------------------------------- Dicke und Länge ändern, ohne Zahlen

export type SeamChange = { readonly id: string; readonly text: string; readonly a: Rational; readonly l: Rational }
const half = rat(1, 2)
const one = rat(1)
const two = rat(2)
export const SEAM_CHANGES: readonly SeamChange[] = [
  { id: 'a2', text: 'Die Naht wird doppelt so dick, ihre Länge bleibt.', a: two, l: one },
  { id: 'a3', text: 'Die Naht wird dreimal so dick, ihre Länge bleibt.', a: rat(3), l: one },
  { id: 'ah', text: 'Die Naht wird halb so dick, ihre Länge bleibt.', a: half, l: one },
  { id: 'l2', text: 'Die Naht wird doppelt so lang, ihre Dicke bleibt.', a: one, l: two },
  { id: 'lh', text: 'Die Naht wird halb so lang, ihre Dicke bleibt.', a: one, l: half },
  { id: 'ah-l2', text: 'Die Naht wird halb so dick und doppelt so lang.', a: half, l: two },
  { id: 'a2-lh', text: 'Die Naht wird doppelt so dick und halb so lang.', a: two, l: half },
  { id: 'a2-l2', text: 'Die Naht wird doppelt so dick und doppelt so lang.', a: two, l: two },
  { id: 'ah-lh', text: 'Die Naht wird halb so dick und halb so lang.', a: half, l: half },
]
const FACTORS: readonly (readonly [Rational, string])[] = [
  [rat(1, 9), 'ein Neuntel'], [rat(1, 8), 'ein Achtel'], [rat(1, 4), 'ein Viertel'], [rat(1, 3), 'ein Drittel'], [half, 'die Hälfte'], [one, 'gleich viel'], [two, 'das Doppelte'], [rat(3), 'das Dreifache'], [rat(4), 'das Vierfache'], [rat(8), 'das Achtfache'], [rat(9), 'das Neunfache'],
]
const factorText = (x: Rational) => FACTORS.find(([r]) => ratEq(r, x))![1]

export function changeStep(rng: Rng, c: SeamChange, what: 'flaeche' | 'gut', focus?: string): GuidedStep {
  const [area, volume] = [ratMul(c.a, c.l), ratMul(ratMul(c.a, c.a), c.l)]
  const correct = what === 'flaeche' ? area : volume
  const other = what === 'flaeche' ? volume : area
  const square = (x: Rational) => ratMul(x, x)
  const why = what === 'flaeche' ? ex('In der Tragfläche kommt die Nahtdicke einmal vor und die Länge einmal. Rechne beide Änderungen zusammen.', 'Nahtdicke und Länge zählen hier je einmal.') : ex('Im Schweißgut steckt der Querschnitt der Naht. Wird sie dicker, wächst er in Höhe und Breite zugleich.', 'Der Querschnitt wächst in Höhe und Breite zugleich.')
  const candidates: readonly (readonly [Rational, string])[] = [
    [other, 'kon-mis-sn-dick'],
    [one, 'kon-mis-sn-gleich'],
    [square(c.l), 'kon-mis-sn-dick'],
    [ratDiv(one, correct), 'kon-mis-sn-dick'],
    [two, 'kon-mis-sn-gleich'],
    [half, 'kon-mis-sn-gleich'],
    [rat(4), 'kon-mis-sn-dick'],
    [rat(1, 4), 'kon-mis-sn-dick'],
  ]
  const wrong = candidates.filter(([x]) => !ratEq(x, correct) && FACTORS.some(([r]) => ratEq(r, x))).map(([x, mis]): KonWrong => ({ content: factorText(x), mis, why }))
  return {
    id: `naht-faktor-${what}`,
    title: what === 'flaeche' ? 'Tragfläche' : 'Schweißgut',
    question: what === 'flaeche' ? 'Wie groß ist die Tragfläche danach, verglichen mit vorher?' : 'Wie viel Schweißgut braucht die Naht danach, verglichen mit vorher?',
    choices: konChoices(rng, { content: factorText(correct) }, wrong, focus),
    hint: what === 'flaeche' ? 'Welche beiden Maße der Naht spannen die Tragfläche auf?' : 'Zeichne den Querschnitt der Naht vorher und nachher auf.',
    explanation:
      what === 'flaeche'
        ? ex(f`$A = a \cdot L$: Beide Maße zählen einfach. Die Tragfläche ist danach ${factorText(correct)}.`, `Danach: ${factorText(correct)}.`)
        : ex(f`$V = a^2 \cdot L$: Die Nahtdicke zählt zweimal, die Länge einmal. Das Schweißgut ist danach ${factorText(correct)}.`, `Danach: ${factorText(correct)}.`),
    cards: [THIN, CARD],
  }
}

const same = (text: string): Explanation => ex(text, text)
const LESSON_WRONGS: readonly KonWrong[] = [
  { content: 'Lieber kurz und dick schweißen, das spart Schweißgut', mis: 'kon-mis-sn-dick', why: same('Vergleiche zwei Nähte mit gleicher Tragfläche: Bei welcher ist der Querschnitt groß?') },
  { content: 'Jede Naht zur Sicherheit so dick wie möglich machen', mis: 'kon-mis-sn-sicher' },
  { content: 'Dicke und Länge spielen fürs Schweißgut dieselbe Rolle', mis: 'kon-mis-sn-gleich', why: same('Verdopple in Gedanken einmal nur die Dicke, dann nur die Länge. Kommt dasselbe heraus?') },
]

const ratio: KonGenerator = {
  kind: 'naht-verhaeltnis',
  part: PART,
  weights: { 1: 6, 2: 5 },
  errors: ['kon-mis-sn-dick', 'kon-mis-sn-gleich', 'kon-mis-sn-sicher'],
  generate(level, rng, ref, focus) {
    const place = rng.pick(SEAM_PLACES)
    const single = SEAM_CHANGES.filter((c) => ratEq(c.a, one) || ratEq(c.l, one))
    const c = rng.pick(level === 1 ? single : SEAM_CHANGES)
    const steps: GuidedStep[] = [changeStep(rng, c, 'flaeche', focus), changeStep(rng, c, 'gut', focus)]
    if (level === 2)
      steps.push({
        id: 'naht-lehre',
        title: 'Was folgt daraus?',
        question: 'Welche Regel folgt daraus für eine Naht, die eine bestimmte Fläche tragen muss?',
        choices: konChoices(rng, { content: 'Lieber lang und dünn schweißen, das spart Schweißgut' }, LESSON_WRONGS, focus),
        hint: 'Die Tragfläche ist vorgegeben. Mit welchem der beiden Maße kommst du sparsamer dorthin?',
        explanation: ex(f`Bei gleicher Tragfläche $a \cdot L$ hängt das Schweißgut $a \cdot (a \cdot L)$ nur noch an der Nahtdicke. Dünn spart Zeit, Schweißgut und Verzug.`, 'Bei gleicher Tragfläche hängt das Schweißgut nur an der Nahtdicke.'),
        cards: [THIN],
      })
    if (focus && !complete(steps, focus)) return null
    return {
      task: { ref, instruction: 'Naht ändern, ohne zu rechnen', situation: `Eine Kehlnaht ${place.at} wird geändert: ${c.text}`, steps, cards: [THIN, CARD], resultQuestion: 'Danach:', resultText: `Tragfläche: ${factorText(ratMul(c.a, c.l))}. Schweißgut: ${factorText(ratMul(ratMul(c.a, c.a), c.l))}.` },
      form: `naht-verhaeltnis:${level}:${place.id}:${c.id}`,
      substance: `naht-verhaeltnis-${c.id}`,
    }
  },
}

export const SCHWEISS_NAHT_GENERATORS: readonly KonGenerator[] = [measure, swap, choose, ratio]
