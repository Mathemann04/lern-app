import type { Explanation } from '../quiz/types.ts'

// Toleranzen und Flächen (M15 Schritt 7; Vorlesung FGK 39–42): Jede engere Toleranz braucht irgendwann einen Arbeitsgang mehr, dann springen die
// Kosten. Die Zahlen sind für „diese Werkstatt“ erfunden und stehen immer in der Aufgabe; gezeichnet in ui/kon/ToleranceView.tsx.

const e = (detailed: string, short: string): Explanation => ({ detailed, short })

// ---------------------------------------------------------------- Kostentreppe

// limit: feinste Toleranz, die der Arbeitsgang sicher schafft (Tausendstel mm); cost: Kosten je Stück im Vergleich zum ersten Arbeitsgang
export type ToleranceStep = { readonly process: string; readonly limit: number; readonly cost: number }
export type ToleranceChain = { readonly id: string; readonly name: string; readonly of: string; readonly steps: readonly [ToleranceStep, ToleranceStep, ToleranceStep, ToleranceStep] }
const s = (process: string, limit: number, cost: number): ToleranceStep => ({ process, limit, cost })
export const TOLERANCE_CHAINS: readonly ToleranceChain[] = [
  { id: 'welle', name: 'Welle', of: 'den Durchmesser der Welle', steps: [s('Drehen', 100, 1), s('Feindrehen', 40, 1.5), s('Schleifen', 12, 2.7), s('Läppen', 4, 4.5)] },
  { id: 'bohrung', name: 'Bohrung', of: 'den Durchmesser der Bohrung', steps: [s('Bohren', 120, 1), s('Aufbohren', 45, 1.6), s('Reiben', 20, 2.4), s('Honen', 6, 4.2)] },
  { id: 'platte', name: 'Platte', of: 'die Dicke der Platte', steps: [s('Fräsen', 120, 1), s('Feinfräsen', 45, 1.6), s('Schleifen', 15, 2.8), s('Läppen', 5, 4.6)] },
  { id: 'nut', name: 'Führungsnut', of: 'die Breite der Führungsnut', steps: [s('Fräsen', 100, 1), s('Feinfräsen', 40, 1.7), s('Schleifen', 14, 3), s('Läppen', 5, 4.8)] },
]
export const toleranceChain = (id: string) => TOLERANCE_CHAINS.find((c) => c.id === id)
// erster (gröbster) Arbeitsgang, der eine Toleranz schafft; null: keiner
export function stepFor(chain: ToleranceChain, micro: number): number | null {
  const i = chain.steps.findIndex((x) => x.limit <= micro)
  return i < 0 ? null : i
}
// gröbste und feinste Toleranz im Bild
export const TOLERANCE_RANGE = { coarse: 250, fine: 4 } as const
// Kosten je Stück im Verlauf: innerhalb eines Arbeitsgangs langsam steigend, dazwischen der Sprung
export function toleranceCost(chain: ToleranceChain, micro: number): number {
  const i = stepFor(chain, micro) ?? chain.steps.length - 1
  const from = i === 0 ? TOLERANCE_RANGE.coarse : chain.steps[i - 1].limit
  const share = Math.max(0, Math.min(1, Math.log(from / micro) / Math.log(from / chain.steps[i].limit)))
  return chain.steps[i].cost * (1 + 0.12 * share)
}
// Tausendstel mm als Text in mm mit Dezimalkomma
export const milli = (micro: number) => (micro / 1000).toFixed(micro % 10 === 0 ? 2 : 3).replace('.', '{,}')

// ---------------------------------------------------------------- Welche Fläche braucht was?

export type Finish = 'fein' | 'mittel' | 'roh'
export const FINISHES: readonly { readonly id: Finish; readonly name: string }[] = [
  { id: 'fein', name: 'sehr genau, zum Beispiel geschliffen' },
  { id: 'mittel', name: 'einfach bearbeitet: gedreht, gefräst oder gebohrt' },
  { id: 'roh', name: 'bleibt roh' },
]
export type Surface = { readonly id: string; readonly name: string; readonly finish: Finish; readonly why: string; readonly ask: Explanation }
export type SurfacePart = { readonly id: string; readonly name: string; readonly raw: string; readonly surfaces: readonly Surface[] }
const f = (id: string, name: string, finish: Finish, why: string, ask: string): Surface => ({ id, name, finish, why, ask: e(ask, ask) })
export const SURFACE_PARTS: readonly SurfacePart[] = [
  {
    id: 'lagerbock',
    name: 'Lagerbock',
    raw: 'aus Gusseisen gegossen',
    surfaces: [
      f('bohrung', 'Bohrung für das Wälzlager', 'fein', 'Das Lager muss genau und fest sitzen', 'Was sitzt in dieser Bohrung, und wie genau muss es sitzen?'),
      f('fuss', 'Unterseite des Fußes', 'mittel', 'Sie muss nur eben auf dem Gestell liegen', 'Worauf liegt diese Fläche, und wie genau muss das sein?'),
      f('loch', 'Löcher für die Befestigungsschrauben', 'mittel', 'Die Schrauben haben ringsum Spiel, Bohren reicht', 'Wie viel Luft hat eine Schraube in ihrem Loch?'),
      f('wand', 'Schräge Außenwand', 'roh', 'Sie berührt nichts', 'Was berührt diese Fläche?'),
      f('auflage', 'Fläche unter dem Schraubenkopf', 'mittel', 'Der Kopf soll eben aufliegen, mehr nicht', 'Was drückt auf diese Stelle?'),
      f('rippe', 'Rippe', 'roh', 'Sie stützt nur und berührt nichts', 'Welche Aufgabe hat die Rippe, und berührt sie etwas?'),
    ],
  },
  {
    id: 'deckel',
    name: 'Getriebedeckel',
    raw: 'aus Aluminium gegossen',
    surfaces: [
      f('rand', 'Zentrierrand, der im Gehäuse sitzt', 'fein', 'Er legt die Lage des Deckels auf Hundertstel fest', 'Was hängt davon ab, wo der Deckel sitzt?'),
      f('dicht', 'Auflagefläche mit weicher Dichtung', 'mittel', 'Die weiche Dichtung gleicht kleine Unebenheiten aus', 'Was gleicht die weiche Dichtung aus?'),
      f('loch', 'Löcher für die Deckelschrauben', 'mittel', 'Die Schrauben haben ringsum Spiel, Bohren reicht', 'Wie viel Luft hat eine Schraube in ihrem Loch?'),
      f('aussen', 'Außenseite', 'roh', 'Sie berührt nichts', 'Was berührt diese Fläche?'),
      f('kuehl', 'Kühlrippen', 'roh', 'Luft streicht darüber, eine raue Fläche stört nicht', 'Stört es die Luft, wenn die Fläche rau ist?'),
      f('lager', 'Sitz für das Wälzlager', 'fein', 'Das Lager muss genau und fest sitzen', 'Was sitzt hier, und wie genau muss es sitzen?'),
    ],
  },
  {
    id: 'scheibe',
    name: 'Riemenscheibe',
    raw: 'aus Gusseisen gegossen',
    surfaces: [
      f('bohrung', 'Bohrung, mit der sie auf der Welle sitzt', 'fein', 'Sitzt sie schief oder locker, eiert die Scheibe', 'Was geschieht, wenn die Scheibe auf der Welle Luft hat?'),
      f('rille', 'Rillen für den Keilriemen', 'mittel', 'Der Riemen ist weich, Drehen reicht', 'Wie weich ist der Riemen, der hier läuft?'),
      f('nabe', 'Stirnseite der Nabe', 'mittel', 'Sie liegt nur an einem Absatz an', 'Was liegt an dieser Fläche an?'),
      f('steg', 'Steg zwischen Nabe und Kranz', 'roh', 'Er überträgt nur Kraft und berührt nichts', 'Was berührt diese Fläche?'),
      f('innen', 'Innenseite des Kranzes', 'roh', 'Sie berührt nichts', 'Was berührt diese Fläche?'),
      f('gewinde', 'Gewindeloch für die Klemmschraube', 'mittel', 'Bohren und Gewindeschneiden reichen', 'Was gehört in dieses Loch, und wie entsteht es?'),
    ],
  },
  {
    id: 'hebel',
    name: 'Hebel',
    raw: 'aus Stahl geschmiedet',
    surfaces: [
      f('lager', 'Auge, in dem eine Gleitbuchse sitzt', 'fein', 'Die Buchse wird eingepresst und braucht ein genaues Maß', 'Was wird hier eingepresst?'),
      f('seite', 'Seitenflächen am Auge', 'mittel', 'Sie laufen locker neben einer Scheibe', 'Wie eng läuft das Teil daneben?'),
      f('schaft', 'Schaft', 'roh', 'Er überträgt nur Kraft und berührt nichts', 'Was berührt diese Fläche?'),
      f('griff', 'Loch für einen Splint', 'mittel', 'Der Splint hat viel Spiel, Bohren reicht', 'Wie viel Luft hat ein Splint in seinem Loch?'),
      f('kante', 'Rundung am Ende', 'roh', 'Sie berührt nichts', 'Was berührt diese Fläche?'),
      f('bolzen', 'Bohrung für einen genau geführten Bolzen', 'fein', 'Der Bolzen soll sich ohne Spiel drehen', 'Wie viel Spiel darf der Bolzen haben?'),
    ],
  },
  {
    id: 'zylinder',
    name: 'Zylinder eines Kompressors',
    raw: 'aus Gusseisen gegossen',
    surfaces: [
      f('lauf', 'Lauffläche für den Kolben', 'fein', 'Der Kolben gleitet hier und muss abdichten', 'Was gleitet hier hin und her?'),
      f('flansch', 'Flansch mit weicher Dichtung', 'mittel', 'Die weiche Dichtung gleicht kleine Unebenheiten aus', 'Was gleicht die weiche Dichtung aus?'),
      f('rippen', 'Kühlrippen', 'roh', 'Luft streicht darüber, eine raue Fläche stört nicht', 'Stört es die Luft, wenn die Fläche rau ist?'),
      f('loch', 'Löcher für die Schrauben', 'mittel', 'Die Schrauben haben ringsum Spiel, Bohren reicht', 'Wie viel Luft hat eine Schraube in ihrem Loch?'),
      f('mantel', 'Außenseite', 'roh', 'Sie berührt nichts', 'Was berührt diese Fläche?'),
      f('anschluss', 'Gewinde für die Luftleitung', 'mittel', 'Bohren und Gewindeschneiden reichen', 'Was wird hier eingeschraubt?'),
    ],
  },
]
export const surfacePart = (id: string) => SURFACE_PARTS.find((p) => p.id === id)
