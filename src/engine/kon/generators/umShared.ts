import type { GuidedStep } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import { type Rational, rat, ratToNumber } from '../../rational.ts'
import { FORM_METALS, type FormMetal, SLENDER, diameterFor, flowAfter, heightFor, idealWork, meanFlow, neededWork, sizeAfter, stagesFor, strain, stretch, sumStrain, volume } from '../forming.ts'
import { numberTex, phiNumber, withUnit } from '../format.ts'
import { type Amount, amountStep } from './kostenShared.ts'
import { ex, konChoices } from './shared.ts'

// Rechenschritte zu Umformgrad, Volumen, Fließspannung und Umformarbeit (M15 Schritt 8). Jeder Schritt ist eine eigene Funktion mit eigenen Werten,
// damit die Klausuraufgabe 6 Folgefehler daraus baut. Formeln stehen nur in den Grundlagen in der Aufgabe (sie lagen keiner Prüfung bei).

export const T = String.raw
export const num = (x: number | Rational) => (typeof x === 'number' ? x : ratToNumber(x))
export const n = (x: number | Rational, digits = 2) => numberTex(num(x), digits)
export const mm = (x: number | Rational) => withUnit(num(x), 'mm')
// negative Zahl in einer Rechnung mit Klammer
export const inSum = (phi: number | Rational) => (num(phi) < 0 ? `(${phiNumber(phi)})` : phiNumber(phi))
export const phiTex = (x: number | Rational) => `$${phiNumber(x)}$`
export const flowTex = (x: number | Rational) => T`$${n(x, 1)}\,\text{N/mm}^2$`
export const volumeTex = (x: number | Rational) => T`$${n(x, 0)}\,\text{mm}^3$`

export const [GRAD, STUFEN, VOLUMEN, FLIESS, ARBEIT] = ['kon-umformgrad', 'kon-umform-stufen', 'kon-umform-volumen', 'kon-fliessspannung', 'kon-umformarbeit']
export const PART_GRAD = 'umformgrad'

type Named = Partial<Pick<GuidedStep, 'id' | 'title' | 'question' | 'hint'>> & { readonly figure?: string }

// ---------------------------------------------------------------- Umformgrad

export type Dim = 'h' | 's' | 'b' | 'l'
export const DIMS: Readonly<Record<Dim, { readonly name: string; readonly of: string; readonly adjective: readonly [string, string] }>> = {
  h: { name: 'Höhe', of: 'der Höhe', adjective: ['niedriger', 'höher'] },
  s: { name: 'Dicke', of: 'der Dicke', adjective: ['dünner', 'dicker'] },
  b: { name: 'Breite', of: 'der Breite', adjective: ['schmaler', 'breiter'] },
  l: { name: 'Länge', of: 'der Länge', adjective: ['kürzer', 'länger'] },
}
export const phiFormula = (d: Dim) => T`\varphi = \ln\frac{${d}_1}{${d}_0}`
export const phiWork = (before: number | Rational, after: number | Rational) => T`\ln\frac{${n(after)}}{${n(before)}} \approx ${phiNumber(strain(before, after))}`

export function phiStep(rng: Rng, dim: Dim, before: number, after: number, spec: Named = {}, focus?: string): GuidedStep | null {
  const ratio = after / before
  return amountStep(
    rng,
    {
      id: 'um-phi',
      title: 'Umformgrad',
      question: `Wie groß ist der Umformgrad ${DIMS[dim].of}?`,
      hint: 'Setz das Maß nach dem Umformen ins Verhältnis zum Maß davor. Welche Taste auf dem Taschenrechner kommt dann?',
      ...spec,
      correct: strain(before, after),
      unit: 'phi',
      wrongs: rng.shuffle<Amount>([
        { rule: 'kon-grad-umgedreht', value: strain(after, before) },
        { rule: 'kon-grad-dehnung', value: stretch(before, after) },
        { rule: 'kon-grad-neu', value: rat(Math.round((1000 * (after - before)) / after), 1000) },
        { rule: 'kon-grad-verhaeltnis', value: rat(Math.round(1000 * ratio), 1000) },
        { rule: 'kon-grad-zehner', value: rat(Math.round(1000 * Math.log10(ratio)), 1000) },
      ]),
      explanation: ex(T`Das neue Maß steht oben, das alte unten: $${phiFormula(dim)} = ${phiWork(before, after)}$.`, T`$${phiFormula(dim)} = ${phiWork(before, after)}$.`),
      cards: [GRAD],
    },
    focus,
  )
}

// Draht: Länge aus den Durchmessern
export const wireStrain = (d0: number, d1: number) => rat(Math.round(2000 * Math.log(d0 / d1)), 1000)
export function wireStep(rng: Rng, d0: number, d1: number, spec: Named = {}, focus?: string): GuidedStep | null {
  const value = wireStrain(d0, d1)
  const ratio = (d0 / d1) ** 2
  const r3 = (x: number) => rat(Math.round(1000 * x), 1000)
  return amountStep(
    rng,
    {
      id: 'um-phi',
      title: 'Umformgrad der Länge',
      question: 'Wie groß ist der Umformgrad der Länge?',
      hint: 'Das Volumen bleibt gleich: Um welchen Faktor schrumpft der Querschnitt, und um welchen wächst dann die Länge?',
      ...spec,
      correct: value,
      unit: 'phi',
      wrongs: rng.shuffle<Amount>([
        { rule: 'kon-grad-durchmesser', value: r3(Math.log(d0 / d1)) },
        { rule: 'kon-grad-umgedreht', value: r3(-2 * Math.log(d0 / d1)), why: ex('Die Länge nimmt beim Ziehen zu. Passt dazu dein Vorzeichen?', 'Passt dein Vorzeichen zu einer Länge, die wächst?') },
        { rule: 'kon-grad-dehnung', value: r3(ratio - 1) },
        { rule: 'kon-grad-verhaeltnis', value: r3(ratio), why: ex('Das ist erst das Verhältnis der beiden Querschnitte. Davon brauchst du noch den natürlichen Logarithmus.', 'Es fehlt noch der natürliche Logarithmus.') },
        { rule: 'kon-grad-zehner', value: r3(2 * Math.log10(d0 / d1)) },
      ]),
      explanation: ex(
        T`Das Volumen bleibt gleich, also wächst die Länge so stark, wie der Querschnitt schrumpft: $\frac{l_1}{l_0} = \frac{A_0}{A_1} = \frac{d_0^2}{d_1^2}$. Damit ist $\varphi = \ln\frac{${n(d0)}^2}{${n(d1)}^2} \approx ${phiNumber(value)}$.`,
        T`$\varphi = \ln\frac{A_0}{A_1} = \ln\frac{${n(d0)}^2}{${n(d1)}^2} \approx ${phiNumber(value)}$.`,
      ),
      cards: [GRAD, VOLUMEN],
    },
    focus,
  )
}

// Maß nach dem Umformen aus dem Umformgrad
export function sizeStep(rng: Rng, dim: Dim, before: number, phi: Rational, spec: Named = {}, focus?: string): GuidedStep | null {
  const [f, value] = [num(phi), sizeAfter(before, phi)]
  const r1 = (x: number) => rat(Math.round(10 * x), 10)
  return amountStep(
    rng,
    {
      id: 'um-mass',
      title: `Neue ${DIMS[dim].name}`,
      question: `Wie groß ist die ${DIMS[dim].name} danach?`,
      hint: 'Der Umformgrad ist ein natürlicher Logarithmus. Welche Funktion macht ihn rückgängig?',
      ...spec,
      correct: value,
      unit: 'mm',
      wrongs: rng.shuffle<Amount>([
        { rule: 'kon-grad-zurueck-linear', value: r1(before * (1 + f)) },
        { rule: 'kon-grad-zurueck-vorzeichen', value: r1(before * Math.exp(-f)), why: ex(`Mit diesem Umformgrad wird das Teil ${DIMS[dim].adjective[f < 0 ? 0 : 1]}. Passt dein Ergebnis dazu?`, `Das Teil wird ${DIMS[dim].adjective[f < 0 ? 0 : 1]}. Passt dein Ergebnis dazu?`) },
        { rule: 'kon-grad-zurueck-zehner', value: r1(before * 10 ** f) },
        { rule: 'kon-grad-zurueck-mal', value: r1(before * Math.abs(f)) },
      ]),
      explanation: ex(
        T`Umgestellt nach dem neuen Maß: $${dim}_1 = ${dim}_0 \cdot e^{\varphi} = ${n(before)} \cdot e^{${phiNumber(phi)}} \approx ${n(value, 1)}\,\text{mm}$.`,
        T`$${dim}_1 = ${dim}_0 \cdot e^{\varphi} \approx ${n(value, 1)}\,\text{mm}$.`,
      ),
      cards: [GRAD],
    },
    focus,
  )
}

// Was das Vorzeichen sagt
export function signStep(rng: Rng, dim: Dim, shrinks: boolean, focus?: string): GuidedStep {
  const { name, adjective } = DIMS[dim]
  const say = (i: number) => `Das Teil ist dabei ${adjective[i]} geworden`
  return {
    id: 'um-vorzeichen',
    title: 'Vorzeichen',
    question: `Der Umformgrad ist ${shrinks ? 'negativ' : 'positiv'}. Was sagt das?`,
    choices: konChoices(
      rng,
      { content: say(shrinks ? 0 : 1) },
      [
        { content: say(shrinks ? 1 : 0), mis: 'kon-mis-um-vorzeichen', why: ex(`Vergleiche die ${name} vorher und nachher. Der Logarithmus einer Zahl unter eins ist negativ.`, 'Der Logarithmus einer Zahl unter eins ist negativ.') },
        ...rng.shuffle([
          { content: shrinks ? 'Das Volumen ist kleiner geworden' : 'Das Volumen ist größer geworden', mis: 'kon-mis-um-volumen' },
          shrinks ? { content: 'Beim Umformen ist Energie frei geworden', mis: 'kon-mis-um-vorzeichen' } : { content: 'Die Presse musste das Teil auseinanderziehen, Drücken ergäbe immer ein Minus', mis: 'kon-mis-um-vorzeichen' },
          shrinks ? { content: 'Es ist ein Rechenfehler, denn ein Umformgrad ist nie negativ', mis: 'kon-mis-um-vorzeichen' } : { content: 'Der Werkstoff ist weicher geworden', mis: 'kon-mis-um-verfestigung', why: ex('Der Umformgrad vergleicht nur Maße. Wie hart der Werkstoff ist, steht nicht darin.', 'Der Umformgrad vergleicht nur Maße.') },
        ]),
      ],
      focus,
    ),
    hint: 'Schau, welches der beiden Maße im Bruch das größere ist.',
    explanation: shrinks ? ex(`Das neue Maß ist kleiner als das alte, der Bruch also kleiner als eins. Sein Logarithmus ist negativ: Die ${name} nimmt ab.`, `Bruch unter eins, Logarithmus negativ: Die ${name} nimmt ab.`) : ex(`Das neue Maß ist größer als das alte, der Bruch also größer als eins. Sein Logarithmus ist positiv: Die ${name} nimmt zu.`, `Bruch über eins, Logarithmus positiv: Die ${name} nimmt zu.`),
    cards: [GRAD],
  }
}

// ---------------------------------------------------------------- mehrere Stufen

// Summe zweier Stufen; sizes = Maße vor, zwischen und nach den Stufen
export function totalStep(rng: Rng, sizes: readonly [number, number, number], spec: Named & { readonly own?: readonly [Rational, Rational] } = {}, focus?: string): GuidedStep | null {
  const { own, ...named } = spec
  const [a, b] = own ?? [strain(sizes[0], sizes[1]), strain(sizes[1], sizes[2])]
  const value = sumStrain(a, b)
  return amountStep(
    rng,
    {
      id: 'um-gesamt',
      title: 'Gesamter Umformgrad',
      question: 'Wie groß ist der Umformgrad beider Stufen zusammen?',
      hint: 'Aus dem Logarithmus eines Produkts wird eine Summe. Was heißt das für zwei Stufen nacheinander?',
      ...named,
      correct: value,
      unit: 'phi',
      wrongs: rng.shuffle<Amount>([
        { rule: 'kon-stufen-letzte', value: b },
        { rule: 'kon-stufen-prozent', value: sumStrain(stretch(sizes[0], sizes[1]), stretch(sizes[1], sizes[2])) },
        { rule: 'kon-stufen-mal', value: rat(Math.round(1000 * num(a) * num(b)), 1000) },
        { rule: 'kon-grad-umgedreht', value: sumStrain(-num(a), -num(b)), why: ex('Beide Stufen gehen in dieselbe Richtung. Welches Vorzeichen haben sie?', 'Welches Vorzeichen haben die beiden Stufen?') },
      ]),
      explanation: ex(
        T`Umformgrade darf man addieren: $\varphi = ${inSum(a)} + ${inSum(b)} = ${phiNumber(value)}$.${own ? '' : ' Dasselbe kommt heraus, wenn man nur das erste und das letzte Maß nimmt.'}`,
        T`$\varphi = \varphi_1 + \varphi_2 = ${phiNumber(value)}$.`,
      ),
      cards: [STUFEN],
    },
    focus,
  )
}

// Wie viele gleich große Stufen? before, after: Anfangs- und Endmaß (für den Fehler mit Prozent)
export function stageStep(rng: Rng, phi: Rational, max: number, percent: number, spec: Named = {}, focus?: string): GuidedStep | null {
  const abs = Math.abs(num(phi))
  const need = stagesFor(phi, max)
  const quotient = abs / max
  // eindeutig: nicht knapp an einer ganzen Zahl
  if (need < 2 || need > 5 || Math.abs(quotient - Math.round(quotient)) < 0.08) return null
  const word = (k: number) => (k === 1 ? '1 Stufe' : `${k} Stufen`)
  const say = (top: string, k: number, q: number) => T`$\frac{${top}}{${n(max)}} \approx ${n(q)}$, also ${word(k)}`
  const p = n(percent, 3)
  // Mit Prozent kommt manchmal dieselbe Anzahl heraus: Dann steht dieser Fehler nicht zur Wahl
  const byPercent = Math.max(1, Math.ceil(percent / max))
  const wrong = [
    { content: say(phiNumber(abs), need - 1, quotient), mis: 'kon-stufen-ab' },
    { content: say(phiNumber(abs), need + 1, quotient), mis: 'kon-stufen-mehr' },
    ...(byPercent === need ? [] : [{ content: say(p, byPercent, percent / max), mis: 'kon-stufen-dehnung' }]),
    { content: T`$${phiNumber(abs)} \cdot ${n(max)} \approx ${n(abs * max)}$, also ${word(1)}`, mis: 'kon-stufen-geteilt' },
  ]
  const step: GuidedStep = {
    id: 'um-anzahl',
    title: 'Anzahl der Stufen',
    question: 'Wie viele Stufen braucht man mindestens?',
    choices: konChoices(rng, { content: say(phiNumber(abs), need, quotient) }, rng.shuffle(wrong), focus),
    hint: 'Wie oft passt der erlaubte Umformgrad einer Stufe in den gesamten?',
    explanation: ex(T`$\frac{${phiNumber(abs)}}{${n(max)}} \approx ${n(quotient)}$. Es muss eine ganze Zahl sein, und keine Stufe darf zu viel leisten. Also ${word(need)}.`, T`$\frac{${phiNumber(abs)}}{${n(max)}} \approx ${n(quotient)}$, aufgerundet ${word(need)}.`),
    cards: [STUFEN],
    numeric: {
      value: rat(need), unit: '', plain: 'Stufen', exact: true,
      wrongs: [{ rule: 'kon-stufen-ab', value: rat(need - 1) }, { rule: 'kon-stufen-mehr', value: rat(need + 1) }],
    },
    ...spec,
  }
  return step
}

// ---------------------------------------------------------------- drei Richtungen

export function thirdStep(rng: Rng, h: Rational, b: Rational | null, spec: Named = {}, focus?: string): GuidedStep | null {
  const value = sumStrain(-num(h), b ? -num(b) : 0)
  const wrongs: Amount[] = b
    ? [
        { rule: 'kon-richtung-gleich', value: sumStrain(h, b) },
        { rule: 'kon-richtung-eine', value: sumStrain(-num(h)) },
        { rule: 'kon-richtung-betrag', value: sumStrain(Math.abs(num(h)), Math.abs(num(b))) },
        { rule: 'kon-richtung-halb', value: sumStrain(num(value) / 2), why: ex('Es gibt nur eine Richtung, die noch fehlt. Zu verteilen ist nichts.', 'Nur eine Richtung fehlt noch.') },
      ]
    : [
        { rule: 'kon-richtung-gleich', value: h },
        { rule: 'kon-richtung-halb', value: sumStrain(num(value) / 2) },
        { rule: 'kon-grad-dehnung', value: sumStrain(1 - Math.exp(num(h))), why: ex('Hier ist mit der prozentualen Änderung der Dicke gerechnet statt mit ihrem Umformgrad.', 'Das ist die prozentuale Änderung der Dicke.') },
      ]
  return amountStep(
    rng,
    {
      id: 'um-dritte',
      title: 'Umformgrad der Länge',
      question: 'Wie groß ist der Umformgrad der Länge?',
      hint: 'Das Volumen bleibt gleich. Was ergibt dann die Summe der Umformgrade in allen drei Richtungen?',
      ...spec,
      correct: value,
      unit: 'phi',
      wrongs: rng.shuffle(wrongs),
      explanation: b
        ? ex(T`Alle drei zusammen ergeben null, weil das Volumen gleich bleibt: $\varphi_l = -(\varphi_h + \varphi_b) = -(${phiNumber(h)} + ${phiNumber(b)}) = ${phiNumber(value)}$.`, T`$\varphi_l = -(\varphi_h + \varphi_b) = ${phiNumber(value)}$.`)
        : ex(T`Alle drei zusammen ergeben null, weil das Volumen gleich bleibt. Die Breite ändert sich nicht, ihr Umformgrad ist null. Also $\varphi_l = -(${phiNumber(h)}) = ${phiNumber(value)}$.`, T`Breite null, also $\varphi_l = -(${phiNumber(h)}) = ${phiNumber(value)}$.`),
      cards: [VOLUMEN],
    },
    focus,
  )
}

// ---------------------------------------------------------------- Volumen und Maße eines Zylinders

export type Upset = { readonly d: number; readonly h0: number; readonly h1: number }

export function volumeStep(rng: Rng, d: number, h: number, other: number | null, spec: Named = {}, focus?: string): GuidedStep | null {
  const value = volume(d, h)
  const r0 = (x: number) => rat(Math.round(x))
  return amountStep(
    rng,
    {
      id: 'um-volumen',
      title: 'Volumen',
      question: 'Wie groß ist das Volumen des Zylinders?',
      hint: 'Kreisfläche mal Höhe. Durchmesser und Höhe müssen zum selben Zeitpunkt gehören.',
      ...spec,
      correct: value,
      unit: 'mm3',
      wrongs: rng.shuffle<Amount>([
        { rule: 'kon-umvol-radius', value: r0(Math.PI * d * d * h) },
        { rule: 'kon-umvol-quader', value: r0(d * d * h) },
        { rule: 'kon-umvol-mantel', value: r0(Math.PI * d * h) },
        ...(other === null ? [] : [{ rule: 'kon-umvol-neu', value: volume(d, other) }]),
      ]),
      explanation: ex(T`Kreisfläche mal Höhe: $V = \frac{\pi}{4} \cdot d^2 \cdot h = \frac{\pi}{4} \cdot ${n(d)}^2 \cdot ${n(h)} \approx ${n(value, 0)}\,\text{mm}^3$.`, T`$V = \frac{\pi}{4} \cdot ${n(d)}^2 \cdot ${n(h)} \approx ${n(value, 0)}\,\text{mm}^3$.`),
      cards: [VOLUMEN],
    },
    focus,
  )
}

// Durchmesser nach dem Stauchen
export function diameterStep(rng: Rng, u: Upset, vol: Rational, spec: Named = {}, focus?: string): GuidedStep | null {
  const value = diameterFor(vol, u.h1)
  const r1 = (x: number) => rat(Math.round(10 * x), 10)
  return amountStep(
    rng,
    {
      id: 'um-durchmesser',
      title: 'Durchmesser danach',
      question: 'Wie groß ist der Durchmesser nach dem Stauchen?',
      hint: 'Das Volumen ist danach dasselbe. Teile es durch die neue Höhe, dann hast du die neue Kreisfläche.',
      ...spec,
      correct: value,
      unit: 'mm',
      wrongs: rng.shuffle<Amount>([
        { rule: 'kon-umvol-linear', value: r1((u.d * u.h0) / u.h1) },
        { rule: 'kon-umvol-gleich', value: rat(u.d) },
        { rule: 'kon-umvol-umgekehrt', value: r1(u.d * Math.sqrt(u.h1 / u.h0)) },
        { rule: 'kon-umvol-quader', value: r1(Math.sqrt(num(vol) / u.h1)) },
      ]),
      explanation: ex(
        T`Das Volumen bleibt gleich. Nach dem Durchmesser umgestellt: $d_1 = \sqrt{\frac{4 \cdot V}{\pi \cdot h_1}} = \sqrt{\frac{4 \cdot ${n(vol, 0)}}{\pi \cdot ${n(u.h1)}}} \approx ${n(value, 1)}\,\text{mm}$.`,
        T`$d_1 = \sqrt{\frac{4 \cdot V}{\pi \cdot h_1}} \approx ${n(value, 1)}\,\text{mm}$.`,
      ),
      cards: [VOLUMEN],
    },
    focus,
  )
}

// Höhe des Rohlings aus dem Volumen des fertigen Teils
export function blankStep(rng: Rng, vol: Rational, d0: number, done: { readonly d: number; readonly h: number }, spec: Named = {}, focus?: string): GuidedStep | null {
  const value = heightFor(vol, d0)
  const r1 = (x: number) => rat(Math.round(10 * x), 10)
  return amountStep(
    rng,
    {
      id: 'um-rohling',
      title: 'Höhe des Rohlings',
      question: 'Wie lang muss das Stück sein, das man vom Rundstahl absägt?',
      hint: 'Beim Stauchen geht nichts verloren: Das Stück braucht dasselbe Volumen wie das fertige Teil.',
      ...spec,
      correct: value,
      unit: 'mm',
      wrongs: rng.shuffle<Amount>([
        { rule: 'kon-umvol-radius', value: r1(num(vol) / (Math.PI * d0 * d0)), why: ex('In die Kreisfläche geht der Radius ein, also der halbe Durchmesser. Mit dem ganzen Durchmesser wird die Fläche viermal so groß.', 'In die Kreisfläche geht der Radius ein.') },
        { rule: 'kon-umvol-quader', value: r1(num(vol) / (d0 * d0)) },
        { rule: 'kon-umvol-linear', value: r1((done.h * done.d) / d0), why: ex('Die Kreisfläche hängt vom Quadrat des Durchmessers ab. Hier ist nur das einfache Verhältnis eingesetzt.', 'Es fehlt das Quadrat beim Durchmesser.') },
        { rule: 'kon-umvol-umgekehrt', value: r1((done.h * d0 * d0) / (done.d * done.d)) },
      ]),
      explanation: ex(
        T`Das Volumen bleibt gleich. Geteilt durch die Kreisfläche des Rundstahls: $h_0 = \frac{4 \cdot V}{\pi \cdot d_0^2} = \frac{4 \cdot ${n(vol, 0)}}{\pi \cdot ${n(d0)}^2} \approx ${n(value, 1)}\,\text{mm}$.`,
        T`$h_0 = \frac{4 \cdot V}{\pi \cdot d_0^2} \approx ${n(value, 1)}\,\text{mm}$.`,
      ),
      cards: [VOLUMEN],
    },
    focus,
  )
}

// ---------------------------------------------------------------- Fließspannung und Arbeit

export function meanStep(rng: Rng, k0: number, k1: number, spec: Named = {}, focus?: string): GuidedStep | null {
  const value = meanFlow(k0, k1)
  return amountStep(
    rng,
    {
      id: 'um-mittel',
      title: 'Mittlere Fließspannung',
      question: 'Mit welcher mittleren Fließspannung rechnest du?',
      hint: 'Gesucht ist ein Wert, der für den ganzen Weg steht. Wie kommst du von den beiden Werten dorthin?',
      ...spec,
      correct: value,
      unit: 'nmm2',
      wrongs: rng.shuffle<Amount>([
        { rule: 'kon-fliess-ende', value: rat(k1) },
        { rule: 'kon-fliess-anfang', value: rat(k0) },
        { rule: 'kon-fliess-summe', value: rat(k0 + k1) },
        { rule: 'kon-fliess-unterschied', value: rat(k1 - k0) },
      ]),
      explanation: ex(T`Gerechnet wird mit dem Mittelwert aus Anfang und Ende: $k_{fm} = \frac{${n(k0)} + ${n(k1)}}{2} = ${n(value, 1)}\,\text{N/mm}^2$.`, T`$k_{fm} = \frac{${n(k0)} + ${n(k1)}}{2} = ${n(value, 1)}\,\text{N/mm}^2$.`),
      cards: [FLIESS],
    },
    focus,
  )
}

export type WorkInput = { readonly vol: Rational; readonly kfm: Rational; readonly phi: Rational; readonly flow?: readonly [number, number] }
export function idealStep(rng: Rng, w: WorkInput, spec: Named = {}, focus?: string): GuidedStep | null {
  const value = idealWork(w.vol, w.kfm, w.phi)
  const f = Math.abs(num(w.phi))
  const kj = (vol: number, k: number, x: number) => rat(Math.round((100 * vol * k * x) / 1e6), 100)
  const [vol, k] = [num(w.vol), num(w.kfm)]
  // prozentuale Änderung zum selben Umformgrad: beim Stauchen 1 − e^φ, beim Strecken e^φ − 1
  const share = Math.abs(Math.exp(num(w.phi)) - 1)
  return amountStep(
    rng,
    {
      id: 'um-ideell',
      title: 'Ideelle Umformarbeit',
      question: 'Wie groß ist die ideelle Umformarbeit, also ohne Reibung?',
      hint: T`Drei Dinge zählen: wie viel Werkstoff, wie viel Widerstand, wie weit umgeformt wird. $1\,\text{kJ}$ sind eine Million Newton mal Millimeter.`,
      ...spec,
      correct: value,
      unit: 'kj',
      wrongs: rng.shuffle<Amount>([
        { rule: 'kon-umarbeit-dehnung', value: kj(vol, k, share) },
        { rule: 'kon-umarbeit-grad', value: kj(vol, k, 1) },
        { rule: 'kon-umarbeit-einheit', value: kj(vol, k, 1000 * f) },
        { rule: 'kon-umarbeit-teilen', value: kj(vol, k, 1 / f) },
        ...(w.flow ? [{ rule: 'kon-umarbeit-ende', value: kj(vol, w.flow[1], f) }, { rule: 'kon-umarbeit-anfang', value: kj(vol, w.flow[0], f) }] : []),
      ]),
      explanation: ex(
        T`Volumen mal mittlere Fließspannung mal Betrag des Umformgrads: $W_{id} = V \cdot k_{fm} \cdot \lvert\varphi\rvert$. Das ergibt $\frac{${n(vol, 0)} \cdot ${n(k, 1)} \cdot ${phiNumber(f)}}{10^6} \approx ${n(value)}\,\text{kJ}$. Geteilt wird durch eine Million, weil $1\,\text{N} \cdot 1\,\text{mm}$ nur ein tausendstel Joule ist.`,
        T`$W_{id} = V \cdot k_{fm} \cdot \lvert\varphi\rvert$, also $\frac{${n(vol, 0)} \cdot ${n(k, 1)} \cdot ${phiNumber(f)}}{10^6} \approx ${n(value)}\,\text{kJ}$.`,
      ),
      cards: [ARBEIT],
    },
    focus,
  )
}

export function neededStep(rng: Rng, ideal: Rational, eta: number, spec: Named = {}, focus?: string): GuidedStep | null {
  const value = neededWork(ideal, eta)
  const x = num(ideal)
  const r2 = (y: number) => rat(Math.round(100 * y), 100)
  return amountStep(
    rng,
    {
      id: 'um-noetig',
      title: 'Nötige Umformarbeit',
      question: 'Wie viel Arbeit muss die Presse wirklich leisten?',
      hint: 'Muss das Ergebnis größer oder kleiner sein als ohne Reibung?',
      ...spec,
      correct: value,
      unit: 'kj',
      wrongs: rng.shuffle<Amount>([
        { rule: 'kon-umarbeit-eta-mal', value: r2(x * eta) },
        { rule: 'kon-umarbeit-eta-rest', value: r2(x * (2 - eta)) },
        { rule: 'kon-umarbeit-eta-durch', value: r2(x / (1 - eta)) },
        { rule: 'kon-umarbeit-eta-weg', value: ideal },
      ]),
      explanation: ex(T`Nur der Anteil $\eta_F = ${n(eta)}$ der Arbeit verformt das Teil, der Rest geht in Reibung und inneres Verschieben. Also $W = \frac{W_{id}}{\eta_F} = \frac{${n(ideal)}}{${n(eta)}} \approx ${n(value)}\,\text{kJ}$.`, T`$W = \frac{W_{id}}{\eta_F} = \frac{${n(ideal)}}{${n(eta)}} \approx ${n(value)}\,\text{kJ}$.`),
      cards: [ARBEIT],
    },
    focus,
  )
}

// ---------------------------------------------------------------- Teile und Zahlen

// Zylinder zum Stauchen: Satz ohne Zahlen, damit sich die Aufgaben nicht nur in Zahlen unterscheiden
export const UPSET_JOBS = [
  { id: 'zahnrad', text: 'Ein Rohling für ein Zahnrad wird gestaucht' },
  { id: 'kupplung', text: 'Ein Rohling für eine Kupplungsscheibe wird gestaucht' },
  { id: 'flansch', text: 'Ein Rohling für einen Flansch wird gestaucht' },
  { id: 'rolle', text: 'Ein Rohling für eine Laufrolle wird gestaucht' },
  { id: 'nabe', text: 'Ein Rohling für eine Radnabe wird gestaucht' },
  { id: 'ventil', text: 'Ein Rohling für einen Ventildeckel wird gestaucht' },
  { id: 'lager', text: 'Ein Rohling für einen Lagerring wird gestaucht' },
  { id: 'kolben', text: 'Ein Rohling für einen Pumpenkolben wird gestaucht' },
  { id: 'fuss', text: 'Ein Rohling für einen Maschinenfuß wird gestaucht' },
  { id: 'riemen', text: 'Ein Rohling für eine Riemenscheibe wird gestaucht' },
] as const
export type UpsetJob = (typeof UPSET_JOBS)[number]

// Rundstahl zum Absägen (übliche Durchmesser)
export const DIAMETER_BARS: readonly number[] = [25, 28, 30, 32, 35, 36, 40, 45, 50, 55, 60, 65, 70, 75, 80]
const DIAMETERS = [20, 24, 25, 32, 35, 40, 45, 50, 60, 70, 80] as const
const HEIGHTS = [24, 30, 35, 36, 45, 48, 50, 56, 60, 64, 70, 75, 80, 90, 100, 120] as const
// Umformgrad zwischen −0,2 und −0,9; nicht zu schlank; nicht das Beispiel der Karte
export function drawUpset(rng: Rng, most = 0.85): Upset {
  for (;;) {
    const d = rng.pick(DIAMETERS)
    const h0 = rng.pick(HEIGHTS)
    if (h0 > SLENDER * d || h0 < 0.7 * d) continue
    const h1 = Math.round(h0 * (0.44 + 0.36 * rng.next()))
    const phi = -Math.log(h1 / h0)
    if (phi < 0.22 || phi > most) continue
    return { d, h0, h1 }
  }
}
export const upsetText = (u: Upset) => T`Der Zylinder ist am Anfang $d_0 = ${u.d}\,\text{mm}$ dick und $h_0 = ${u.h0}\,\text{mm}$ hoch, danach nur noch $h_1 = ${u.h1}\,\text{mm}$.`

export const ETAS = [0.55, 0.6, 0.65, 0.7, 0.75] as const
export function drawMetal(rng: Rng): FormMetal {
  return rng.pick(FORM_METALS)
}
export const flowPair = (m: FormMetal, phi: number | Rational): readonly [number, number] => [m.k0, flowAfter(m, phi)]
