// „Typischen Fehler zeigen“ im Freikörperbild (M11 Schritt 1b-2b, docs/PLAN-M11.md „Bilder“): Auf Knopfdruck erscheint
// das Ergebnis eines typischen Fehlers rot im selben Bild, wie bei M7 und M13. Rot werden die Lagerkräfte, die mit dem
// Fehler anders herauskämen, und die Last, bei der er passiert; die Werte nennt die Erklärung unter dem Bild (im Bild
// stehen nur die Namen, Entscheidung aus Schritt 1a). Je Aufgabe ein Fehler, und zwar eine von zwei Arten:
// - 'moment': ein Fehler in der Momentengleichung (aus den falschen Gleichungen des Schritts „Gleichung aufstellen“), die
//   übrigen Gleichungen richtig weitergerechnet. Die Probe um den anderen Punkt deckt ihn auf.
// - 'ersatz': eine falsche Ersatzkraft der Streckenlast, in allen Gleichungen gleich eingesetzt. Die Probe merkt ihn nicht.
// Welcher Fehler drankommt, zieht ein eigener Zufall je Nummer (`mistakeRng`), damit die Aufgaben selbst gleich bleiben.

import { type Rng, createRng } from '../random/rng.ts'
import type { TaskRef } from '../tasks/taskNumber.ts'

const T = String.raw

// Wert einer Lagerkraft mit dem Fehler und richtig: Zahlen (Tests) und LaTeX mit Einheit (Erklärung)
export type MistakeValue = {
  // Name wie im Bild (LaTeX), z. B. F_B, F_{Ay}, M_A, S
  readonly name: string
  readonly wrong: number
  readonly right: number
  readonly wrongTex: string
  readonly rightTex: string
}

export type StaticsMistake = {
  // Fehlerregel (Katalog in errorRules.ts)
  readonly rule: string
  readonly kind: 'moment' | 'ersatz'
  // die gesuchte Größe der Momentengleichung zuerst, dann die Lagerkräfte, die sich dadurch ändern; alle rot im Bild
  readonly values: readonly MistakeValue[]
  // Nummer der Last in figure.loads, bei der der Fehler passiert (rot im Bild); fehlt, wenn er bei der Lagerkraft passiert
  readonly load?: number
  // Probe um den anderen Punkt mit den Werten des Fehlers (nur 'moment' ab Stufe 2): was als Moment übrig bleibt
  readonly probe?: { readonly point: string; readonly rest: number }
  // Erklärung unter dem Bild (Text mit Formeln)
  readonly caption: string
}

// eigener Zufall je Nummer: Die Aufgabe selbst zieht ihre Zahlen weiter aus ihrem eigenen Zufall
export const mistakeRng = (ref: TaskRef): Rng => createRng(`tm-fehlerbild:${ref.level}:${ref.seed}`)

// Fehler ziehen: Steht eine Ersatzkraft zur Wahl, kommt sie in etwa jeder zweiten Aufgabe dran
export function pickMistake<A, B>(rng: Rng, moment: readonly A[], ersatz: readonly B[]): { readonly kind: 'moment'; readonly item: A } | { readonly kind: 'ersatz'; readonly item: B } | null {
  if (ersatz.length > 0 && (moment.length === 0 || rng.chance(0.5))) return { kind: 'ersatz', item: rng.pick(ersatz) }
  if (moment.length > 0) return { kind: 'moment', item: rng.pick(moment) }
  return null
}

const pair = (v: MistakeValue) => T`$${v.name} = ${v.wrongTex}$ statt $${v.rightTex}$`

function list(items: readonly string[]): string {
  if (items.length <= 1) return items.join('')
  return `${items.slice(0, -1).join(', ')} und ${items[items.length - 1]}`
}

// „Rot: Wer …, bekommt F_B = 3 kN statt 5 kN, mit ΣF_y = 0 weitergerechnet F_Ay = 5 kN statt 3 kN. Die Probe …“
// how: was falsch gemacht wird (Nebensatz nach „Wer“); via: Gleichungen, mit denen die übrigen Werte folgen
export function mistakeCaption(o: {
  readonly how: string
  readonly kind: 'moment' | 'ersatz'
  readonly values: readonly MistakeValue[]
  readonly via: string
  readonly probe: { readonly point: string; readonly restTex: string } | null
  // Satz zur Probe (ab Stufe 2)
  readonly withProbe: boolean
}): string {
  const [first, ...more] = o.values
  let text = T`Rot: Wer ${o.how}, bekommt ${pair(first)}`
  if (more.length > 0) text += o.kind === 'moment' ? T`, mit ${o.via} weitergerechnet ${list(more.map(pair))}` : T` und ${list(more.map(pair))}`
  text += '.'
  if (o.withProbe && o.kind === 'moment' && o.probe)
    text += T` Die Probe $\sum M^{(${o.probe.point})} = 0$ geht damit nicht auf: Übrig bleibt ein Moment von $${o.probe.restTex}$.`
  if (o.withProbe && o.kind === 'ersatz') text += ' Die Probe merkt das nicht: Sie rechnet mit derselben falschen Ersatzkraft und geht trotzdem auf.'
  return text
}
