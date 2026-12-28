import type { Explanation, MatchQuestion, MultiChoice, OrderQuestion, QuestionLevel, SingleChoice, WrongOption } from '../../quiz/types.ts'

// Helfer der Fragensammlungen in Konstruktion (M15). Ids der Antworten entstehen aus der Reihenfolge (r, f1, f2, …), deshalb neue
// Antworten nur hinten anhängen. Fundstellen stehen als Kommentar im Code, nie in der App (docs/PLAN-M15.md, „Feste Regeln“).

// falsche Antwort: Text, Denkfehler und, wo der allgemeine Text nicht passt, ein eigenes „Warum ist das falsch?“
export type WrongSpec = readonly [text: string, misconception: string, why?: Explanation]

const wrongOf = (list: readonly WrongSpec[]): WrongOption[] => list.map(([text, misconception, why], i) => ({ id: `f${i + 1}`, text, misconception, ...(why ? { why } : {}) }))

// Erklärung in zwei Längen
export const ex = (detailed: string, short: string): Explanation => ({ detailed, short })

type Common = 'id' | 'fact' | 'part' | 'title' | 'prompt' | 'hint' | 'explanation' | 'cards' | 'resultFigure' | 'figure'
type SingleSpec = Pick<SingleChoice, Common> & { readonly correct: string; readonly wrong: readonly WrongSpec[] }
type MultiSpec = Pick<MultiChoice, Common> & { readonly correct: readonly string[]; readonly wrong: readonly WrongSpec[] }
type MatchSpec = Pick<MatchQuestion, Common | 'pairs' | 'traps'>
type OrderSpec = Pick<OrderQuestion, Common | 'items' | 'first' | 'last' | 'traps'>

const levelOf = (no: number) => Math.floor(no / 100) as QuestionLevel

// Nummer = Stufe · 100 + laufende Nummer, nie neu vergeben
export const single = (no: number, q: SingleSpec): SingleChoice => ({ ...q, kind: 'single', no, level: levelOf(no), correct: { id: 'r', text: q.correct }, wrong: wrongOf(q.wrong) })
export const multi = (no: number, q: MultiSpec): MultiChoice => ({ ...q, kind: 'multi', no, level: levelOf(no), correct: q.correct.map((text, i) => ({ id: `r${i + 1}`, text })), wrong: wrongOf(q.wrong) })
export const match = (no: number, q: MatchSpec): MatchQuestion => ({ ...q, kind: 'match', no, level: levelOf(no) })
export const order = (no: number, q: OrderSpec): OrderQuestion => ({ ...q, kind: 'order', no, level: levelOf(no) })
