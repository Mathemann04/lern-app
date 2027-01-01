import type { EntryGroup } from '../check/freeTask.ts'
import { judgeNumber, typedNumberTex } from '../quantity/judge.ts'
import { readNumber } from '../quantity/numberDe.ts'
import { ratSign } from '../rational.ts'
import type { ExamAnswers, ExamItem, ExamItemBuild, ExamOption, ExamPart, ExamTask, KeyPoint, OpenAnswer, SequenceAnswer } from './types.ts'

// Ablauf und Bewertung einer Klausuraufgabe (Plan M4, „Bewertung"):
// - Eine Frage ist dran, sobald alle Fragen beantwortet sind, von denen sie abhängt.
// - Richtig ist die erwartete Antwort mit den eigenen früheren Antworten (Folgefehler) oder die ganz
//   richtige Antwort; beides gibt die vollen Punkte der Frage. Manche Antworten geben einen Teil der Punkte.
// - Ist das Ergebnis eines Teils (final) richtig, gibt es die vollen Punkte des Teils; sonst zählen die
//   Punkte der richtigen Zwischenschritte (Teilpunkte). Ein Folgefehler im Ergebnis gibt die vollen Punkte
//   des Teils nur, wenn der Fehler aus einem früheren Teil stammt (alle Fragen dieses Teils voll); ein
//   Fehler im selben Teil kostet die Punkte seines Zwischenschritts. Teile ohne final zählen jede Frage für sich.
// - Eine eingetippte Zahl knapp daneben (1 bis 4 %, „fast") gibt beim Üben die vollen Punkte, in der Probeklausur nur
//   den Anteil closeShare (GradeOptions).
// - Offene Antworten zählen die abgehakten Stichpunkte, höchstens bis zur Punktzahl der Frage; bei einer Reihenfolge zählt jede Kachel
//   am richtigen Platz (M15 Schritt 4).

export const itemsOf = (task: ExamTask): ExamItem[] => task.parts.flatMap((p) => p.items)
export const totalPoints = (task: ExamTask) => task.parts.reduce((sum, p) => sum + p.points, 0)

export type ItemState = {
  readonly item: ExamItem
  // null: Fragen davor sind noch offen
  readonly build: ExamItemBuild | null
  readonly chosen: ExamOption | null
  // eingetippte Zahl 1 bis 4 % neben der erwarteten: zählt wie richtig, mit Hinweis auf die Rundung
  readonly close?: boolean
}

// --- Eingetippte Zahlen (freier Modus, S8c) ---

export const NUMBER_PREFIX = 'zahl:'
export const numberAnswer = (input: string) => `${NUMBER_PREFIX}${input}`
// eingetippter Text einer Antwort; null bei einer gewählten Antwort
export const typedText = (answer: string | undefined) => (answer?.startsWith(NUMBER_PREFIX) ? answer.slice(NUMBER_PREFIX.length) : null)

// Eingetippte Zahl → Antwort: richtig (bis 1 % neben der erwarteten oder der ganz richtigen Zahl) oder „fast"
// (bis 4 %) ergibt die erwartete bzw. richtige Antwort; sonst eine eigene Antwort mit der Zahl als Wert (spätere
// Fragen rechnen damit weiter), bei einem typischen Fehler mit dessen Id. null: keine Zahl oder keine Zahlenfrage.
export function typedOption(build: ExamItemBuild, answer: string | undefined): { option: ExamOption; close: boolean } | null {
  const text = typedText(answer)
  const numeric = build.numeric
  if (text === null || !numeric) return null
  const value = readNumber(text)
  if (!value) return null
  const byId = (id: string) => build.options.find((o) => o.id === id)!
  if (build.correctValue && build.correct !== build.expected && judgeNumber(value, { ...numeric, value: build.correctValue, also: [] }).kind === 'correct')
    return { option: byId(build.correct), close: false }
  const verdict = judgeNumber(value, numeric)
  if (verdict.kind === 'correct' || verdict.kind === 'close') return { option: byId(build.expected), close: verdict.kind === 'close' }
  const content = typedNumberTex(value, numeric)
  const error = verdict.kind === 'error' ? numeric.wrongs.find((w) => w.rule === verdict.rule) : undefined
  // mit einer Null ließe sich nicht weiterrechnen (z. B. durch die Molmasse teilen): spätere Fragen rechnen dann mit
  // der erwarteten Zahl weiter
  const carried = ratSign(value) === 0 ? byId(build.expected).value : value
  return { option: { id: answer!, content, value: carried, ...(error ? { errorRuleId: error.rule, ...(error.why ? { why: error.why } : {}) } : {}) }, close: false }
}

// --- Eingabe in Kästchen (Mathe, M13) ---

export const ENTRY_PREFIX = 'eingabe:'
export type EntryValues = readonly (readonly string[])[]
export const entryAnswer = (input: EntryValues) => `${ENTRY_PREFIX}${JSON.stringify(input)}`

// eingetippte Kästchen einer Antwort; null bei einer gewählten Antwort oder kaputtem Inhalt
export function entryInputOf(answer: string | undefined): EntryValues | null {
  if (!answer?.startsWith(ENTRY_PREFIX)) return null
  try {
    const raw = JSON.parse(answer.slice(ENTRY_PREFIX.length)) as unknown
    return Array.isArray(raw) && raw.every((row) => Array.isArray(row) && row.every((x) => typeof x === 'string')) ? (raw as string[][]) : null
  } catch {
    return null
  }
}

// Name, den man selbst vor die Antwort tippt („x = 2“, „t(x) = …“, „f'(x) = …“; die Mathe-Klausur liest ihn mit, seit dem
// Rückweg zu GitHub am 17.12.2026): Ist es genau der Name vor dem Kästchen, zeigt die Antwort ihn nur einmal. Ein anderer Name
// bleibt stehen, damit die Antwort nie etwas anderes zeigt, als eingetippt wurde
const nameKey = (latex: string) =>
  latex
    .replace(/\\left|\\right|\s/g, '')
    .replace(/\^\{?\\prime\}?/g, "'")
    .replace(/_\{(\w)\}/g, '_$1')
function withoutLabel(label: string | undefined, x: string): string {
  const own = label?.trim()
  if (!own?.endsWith('=')) return x
  const typed = /^([^=]*)=/.exec(x)
  return typed && nameKey(typed[1]) !== '' && nameKey(typed[1]) === nameKey(own.slice(0, -1)) ? x.slice(typed[0].length).trim() : x
}

// Eingabe als Text mit Formel, z. B. „$\det A = 12$" oder eine Matrix
export function entriesContent(groups: readonly EntryGroup[], input: EntryValues): string {
  const box = (x: string) => (x.trim() === '' ? '\\square' : x)
  const parts = groups.map((g, i) => {
    const row = (input[i] ?? []).map((x) => box(withoutLabel(g.label, x)))
    const label = g.label ? `${g.label} ` : ''
    switch (g.shape) {
      case 'number':
        return `${label}${row[0] ?? ''}${g.suffix ?? ''}`
      case 'solutions':
        return `${g.label}_1 = ${row[0]},\\; ${g.label}_2 = ${row[1]}`
      case 'vector':
        return `${label}\\begin{pmatrix} ${row.join(' \\\\ ')} \\end{pmatrix}`
      case 'matrix': {
        const cols = g.cols ?? 1
        const rows = Array.from({ length: Math.ceil(row.length / cols) }, (_, r) => row.slice(r * cols, r * cols + cols).join(' & '))
        return `${label}\\begin{pmatrix} ${rows.join(' \\\\ ')} \\end{pmatrix}`
      }
      case 'point':
        return `${g.label}(${row.join(' \\mid ')})`
      case 'choice':
        return `${label}\\text{${row[0]}}`
      case 'inequality':
        return `${label}${row[0]} ${row[1]}`
      default:
        return `${label}${row.join(',\\; ')}`
    }
  })
  return `$${parts.join(',\\; ')}$`
}

// Eingabe in Kästchen → Antwort: richtig ergibt die erwartete (bzw. ganz richtige) Antwort, ein erkannter typischer Fehler
// die falsche Antwort mit diesem Fehler, wenn es sie gibt; sonst eine eigene Antwort (mit dem eingetippten Wert für spätere
// Fragen). Mit genau dem richtigen Wert, aber nicht fertig ausgerechnet (z. B. ungekürzt): halbe Punkte; gerundet oder
// sonst nicht genau: falsch. Nicht lesbar: wie nicht beantwortet. Die Auswertung zeigt immer das Eingetippte.
export function enteredOption(build: ExamItemBuild, answer: string | undefined): { option: ExamOption | null; close: boolean } | null {
  const input = entryInputOf(answer)
  const entries = build.entries
  if (!input || !entries) return null
  const byId = (id: string) => build.options.find((o) => o.id === id)!
  const other = build.correctEntries && build.correct !== build.expected ? build.correctEntries : null
  const otherVerdict = other?.check(input)
  // die Antwort der App, mit der eingetippten Zahl für spätere Fragen (keepsValue)
  const asTyped = (id: string) => {
    const typed = entries.keepsValue ? entries.valueOf?.(input) : undefined
    return typed === undefined || typed === null ? byId(id) : { ...byId(id), value: typed }
  }
  if (otherVerdict?.kind === 'correct') return { option: asTyped(build.correct), close: false }
  const verdict = entries.check(input)
  if (verdict.kind === 'correct') return { option: asTyped(build.expected), close: false }
  if (entries.close?.(input)) return { option: asTyped(build.expected), close: true }
  if (other?.close?.(input)) return { option: asTyped(build.correct), close: true }
  if (verdict.kind === 'unreadable') return { option: null, close: false }
  const content = entriesContent(entries.groups, input)
  const value = entries.valueOf?.(input) ?? null
  const unfinished = (verdict.kind === 'unfinished' && entries.exact?.(input)) || (otherVerdict?.kind === 'unfinished' && other!.exact?.(input))
  const error = verdict.kind === 'wrong' ? verdict.error : undefined
  // erkannter typischer Fehler: Name und Erklärung der falschen Antwort mit diesem Fehler, aber das Eingetippte. Haben mehrere
  // Antworten denselben Fehler (an verschiedenen Stellen), die, deren Erklärung die Prüfung genannt hat (M13 Schritt 4b-1)
  const sameRule = error ? build.options.filter((o) => o.errorRuleId === error.id && o.id !== build.expected) : []
  const known = sameRule.find((o) => o.why !== undefined && o.why === error?.why) ?? sameRule[0]
  const option: ExamOption = {
    id: answer!,
    content,
    value: value ?? byId(build.expected).value,
    ...(error ? { errorRuleId: error.id, why: known?.why ?? error.why } : {}),
    ...(unfinished ? { share: { value: 0.5, reason: 'richtig gerechnet, aber nicht fertig ausgerechnet' } } : {}),
  }
  return { option, close: false }
}

// --- Offene Antworten und Reihenfolgen (M15 Schritt 4) ---

const listOf = (prefix: string, answer: string | undefined): string[] | null => (answer?.startsWith(prefix) ? answer.slice(prefix.length).split(',').filter((x) => x !== '') : null)

// „stichpunkte:“ ohne Ids heißt: auf Papier beantwortet, noch nichts abgehakt
export const OPEN_PREFIX = 'stichpunkte:'
export const openAnswer = (ids: readonly string[]) => `${OPEN_PREFIX}${ids.join(',')}`
export const tickedIds = (answer: string | undefined) => listOf(OPEN_PREFIX, answer)
// abgehakte Stichpunkte in der Reihenfolge der Musterlösung
const tickedKeys = (open: OpenAnswer, answer: string | undefined): KeyPoint[] => {
  const ids = new Set(tickedIds(answer) ?? [])
  return open.keys.filter((k) => ids.has(k.id))
}
export const openPoints = (open: OpenAnswer, ids: readonly string[], max: number) =>
  Math.min(max, open.keys.filter((k) => ids.includes(k.id)).reduce((sum, k) => sum + k.points, 0))

export const SEQUENCE_PREFIX = 'folge:'
export const sequenceAnswer = (ids: readonly string[]) => `${SEQUENCE_PREFIX}${ids.join(',')}`
// angetippte Kacheln; erst eine vollständige Reihe ist eine Antwort
export const sequenceIds = (answer: string | undefined) => listOf(SEQUENCE_PREFIX, answer)
export const sequenceText = (sequence: SequenceAnswer, ids: readonly string[]) => ids.map((id) => sequence.items.find((x) => x.id === id)?.label ?? '?').join(', ')

function openOption(build: ExamItemBuild, answer: string | undefined): ExamOption | null {
  if (!build.open || tickedIds(answer) === null) return null
  const keys = tickedKeys(build.open, answer)
  return { id: answer!, content: keys.length === 0 ? 'kein Stichpunkt' : keys.map((k) => k.text).join('; ') }
}

function sequenceOption(build: ExamItemBuild, answer: string | undefined): ExamOption | null {
  const ids = sequenceIds(answer)
  if (!build.sequence || !ids) return null
  const { order } = build.sequence
  if (ids.length !== order.length || new Set(ids).size !== order.length || ids.some((id) => !order.includes(id))) return null
  const hits = ids.filter((id, i) => id === order[i]).length
  if (hits === order.length) return build.options.find((o) => o.id === build.correct)!
  const reason = `${hits} von ${order.length} stehen am richtigen Platz`
  return { id: answer!, content: sequenceText(build.sequence, ids), ...(hits > 0 ? { share: { value: hits / order.length, reason } } : {}) }
}

// Antwort einer Frage mit diesen Antworten: gewählt, eingetippt, abgehakt oder geordnet
function chosenOption(build: ExamItemBuild, answer: string | undefined): { option: ExamOption | null; close: boolean } {
  if (build.open) return { option: openOption(build, answer), close: false }
  if (build.sequence) return { option: sequenceOption(build, answer), close: false }
  const entered = enteredOption(build, answer)
  if (entered) return entered
  const typed = typedOption(build, answer)
  if (typed) return typed
  return { option: build.options.find((o) => o.id === answer) ?? null, close: false }
}

// Lösungsweg mit lauter richtigen Antworten
export function truthOf(task: ExamTask): Map<string, { build: ExamItemBuild; option: ExamOption }> {
  const result = new Map<string, { build: ExamItemBuild; option: ExamOption }>()
  const truth = (id: string) => {
    const found = result.get(id)
    if (!found) throw new Error(`Frage ${id} steht nicht vor der Frage, die sie braucht`)
    return found.option
  }
  for (const item of itemsOf(task)) {
    const build = item.build(truth, truth)
    const option = build.options.find((o) => o.id === build.correct)
    if (!option) throw new Error(`Frage ${item.id}: die richtige Antwort fehlt`)
    result.set(item.id, { build, option })
  }
  return result
}

// Stand jeder Frage mit diesen Antworten
export function examState(task: ExamTask, answers: ExamAnswers): ItemState[] {
  const truthMap = truthOf(task)
  const truth = (id: string) => truthMap.get(id)!.option
  const chosenOf = new Map<string, ExamOption>()
  const chosen = (id: string) => {
    const found = chosenOf.get(id)
    if (!found) throw new Error(`Frage ${id} ist noch offen`)
    return found
  }
  return itemsOf(task).map((item) => {
    if (!item.dependsOn.every((id) => chosenOf.has(id))) return { item, build: null, chosen: null }
    const build = item.build(chosen, truth)
    const { option, close } = chosenOption(build, answers[item.id])
    if (option) chosenOf.set(item.id, option)
    return { item, build, chosen: option, ...(close ? { close } : {}) }
  })
}

// Neue Antwort; Antworten, die (auch über Umwege) davon abhängen, werden gelöscht, weil sich ihre
// Auswahl ändern kann
export function withAnswer(task: ExamTask, answers: ExamAnswers, itemId: string, optionId: string): ExamAnswers {
  if (answers[itemId] === optionId) return answers
  // Stichpunkte abhaken ändert an den Fragen danach nichts
  if (tickedIds(answers[itemId]) && tickedIds(optionId)) return { ...answers, [itemId]: optionId }
  const cleared = new Set([itemId])
  for (const item of itemsOf(task)) if (item.dependsOn.some((id) => cleared.has(id))) cleared.add(item.id)
  const next: Record<string, string> = {}
  for (const [id, value] of Object.entries(answers)) if (!cleared.has(id)) next[id] = value
  next[itemId] = optionId
  return next
}

export type ItemStatus = 'richtig' | 'folgefehler' | 'teilweise' | 'falsch' | 'offen'

export type ItemResult = {
  readonly item: ExamItem
  readonly chosen: ExamOption | null
  readonly status: ItemStatus
  readonly points: number
  // richtige Antwort und Lösungsweg mit lauter richtigen Antworten
  readonly correct: ExamOption
  readonly explanation: ExamItemBuild['explanation']
  // Lösungsweg mit den eigenen früheren Antworten (bei Folgefehlern)
  readonly ownExplanation: ExamItemBuild['explanation'] | null
  // eingetippte Zahl knapp daneben (1 bis 4 %): volle Punkte, Hinweis auf die Rundung
  readonly close?: boolean
  // offene Antwort: Stichpunkte der Musterlösung und welche davon abgehakt sind
  readonly open?: { readonly answer: OpenAnswer; readonly ticked: readonly string[] }
}

export type PartResult = { readonly part: ExamPart; readonly points: number; readonly items: readonly ItemResult[] }
export type ExamResult = { readonly points: number; readonly max: number; readonly parts: readonly PartResult[] }

export type GradeOptions = {
  // Anteil der Punkte für eine eingetippte Zahl knapp daneben (1 bis 4 %); 1 = volle Punkte (Üben)
  readonly closeShare?: number
}

export function gradeExam(task: ExamTask, answers: ExamAnswers, options: GradeOptions = {}): ExamResult {
  const closeShare = options.closeShare ?? 1
  const truthMap = truthOf(task)
  const states = new Map(examState(task, answers).map((s) => [s.item.id, s]))
  const parts = task.parts.map((part): PartResult => {
    // hit: richtig oder Folgefehler, auch wenn „fast" die Punkte kürzt
    const graded = part.items.map((item): { r: ItemResult; hit: 'richtig' | 'folgefehler' | null; cut: boolean } => {
      const { build, chosen, close } = states.get(item.id)!
      const truth = truthMap.get(item.id)!
      const shown = build?.open ?? truth.build.open
      const base = { item, chosen, correct: truth.option, explanation: truth.build.explanation, ...(close ? { close } : {}), ...(shown ? { open: { answer: shown, ticked: tickedIds(answers[item.id]) ?? [] } } : {}) }
      if (!build || !chosen) return { r: { ...base, status: 'offen', points: 0, ownExplanation: null }, hit: null, cut: false }
      if (build.open) {
        const earned = openPoints(build.open, tickedIds(answers[item.id]) ?? [], item.points)
        const status: ItemStatus = earned >= item.points ? 'richtig' : earned > 0 ? 'teilweise' : 'falsch'
        return { r: { ...base, status, points: earned, ownExplanation: null }, hit: status === 'richtig' ? 'richtig' : null, cut: false }
      }
      const hit = chosen.id === build.correct ? 'richtig' : chosen.id === build.expected ? 'folgefehler' : null
      const ownExplanation = hit === 'folgefehler' ? build.explanation : null
      if (hit && close && closeShare < 1) return { r: { ...base, status: 'teilweise', points: item.points * closeShare, ownExplanation }, hit, cut: true }
      if (hit) return { r: { ...base, status: hit, points: item.points, ownExplanation }, hit, cut: false }
      if (chosen.share) return { r: { ...base, status: 'teilweise', points: Math.round(item.points * chosen.share.value * 100) / 100, ownExplanation: null }, hit: null, cut: false }
      return { r: { ...base, status: 'falsch', points: 0, ownExplanation: build.expected === build.correct ? null : build.explanation }, hit: null, cut: false }
    })
    const items = graded.map((g) => g.r)
    const full = (r: ItemResult) => r.points === r.item.points
    const sum = items.reduce((s, r) => s + r.points, 0)
    let points = Math.min(part.points, sum)
    // Ergebnis des Teils richtig: volle Punkte des Teils (knapp daneben in der Probeklausur: der Anteil davon)
    const final = graded.find((g) => g.r.item.final && g.hit && (g.hit === 'richtig' || items.every((r) => r === g.r || full(r))))
    if (final) points = final.cut ? Math.max(points, part.points * closeShare) : part.points
    return { part, points, items }
  })
  return { points: parts.reduce((s, p) => s + p.points, 0), max: totalPoints(task), parts }
}
