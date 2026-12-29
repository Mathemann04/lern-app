import { type Rational, rat, ratMul } from '../rational.ts'

// Fügezeit und Montagezeit (M15 Schritt 3a, Vorlesung FGK-V 286–292). Die drei Anteile der Fügezeit stehen so in der Vorlesung, alle
// Zeiten, Löhne und Stückzahlen sind erfunden.

export type Edge = 'scharf' | 'bohrung' | 'stift'
export const EDGES: readonly Edge[] = ['scharf', 'bohrung', 'stift']
// Fügezeit im Vergleich zu scharfkantigen Teilen, in Prozent
export const EDGE_SHARE: Readonly<Record<Edge, number>> = { scharf: 100, bohrung: 70, stift: 60 }
export const EDGE_NAME: Readonly<Record<Edge, string>> = { scharf: 'beide Teile scharfkantig', bohrung: 'Bohrung angefast', stift: 'Stift angefast' }
export const joinTime = (sharp: Rational, edge: Edge): Rational => ratMul(sharp, rat(EDGE_SHARE[edge], 100))

// ---------------------------------------------------------------- Arbeitsplan einer Montage

// change: Was sich an diesem Vorgang sparen lässt (Aufgabe „geänderte Konstruktion“)
export type OperationId = 'greifen' | 'einlegen' | 'schrauben' | 'stift' | 'schluessel' | 'messen' | 'anreissen' | 'einpressen' | 'clip' | 'fett' | 'pruefen' | 'wenden'
export type Operation = { readonly id: OperationId; readonly name: string; readonly seconds: readonly number[]; readonly counts: readonly number[]; readonly side: boolean }
// side: Nebenarbeit (kein Teil kommt dazu), die man leicht vergisst
export const OPERATIONS: readonly Operation[] = [
  { id: 'greifen', name: 'Teil greifen und hinlegen', seconds: [2, 3, 4], counts: [3, 4, 5, 6], side: false },
  { id: 'einlegen', name: 'Dichtung einlegen', seconds: [5, 6, 8], counts: [1, 2], side: false },
  { id: 'schrauben', name: 'Schraube anziehen', seconds: [6, 7, 8, 9], counts: [4, 6, 8], side: false },
  { id: 'stift', name: 'Stift fügen', seconds: [3, 4, 5], counts: [2, 3, 4], side: false },
  { id: 'einpressen', name: 'Buchse einpressen', seconds: [4, 5, 6], counts: [1, 2], side: false },
  { id: 'clip', name: 'Abdeckung einrasten', seconds: [2, 3], counts: [1, 2, 3], side: false },
  { id: 'fett', name: 'Lagerstelle fetten', seconds: [5, 7], counts: [1, 2], side: false },
  { id: 'schluessel', name: 'Werkzeug wechseln', seconds: [5, 6, 8], counts: [2, 3], side: true },
  { id: 'messen', name: 'Abstand messen', seconds: [15, 20, 25], counts: [1, 2], side: true },
  { id: 'anreissen', name: 'Lage anreißen', seconds: [20, 25, 30], counts: [1, 2], side: true },
  { id: 'pruefen', name: 'Sitz prüfen', seconds: [6, 8, 10], counts: [1, 2], side: true },
  { id: 'wenden', name: 'Baugruppe wenden', seconds: [8, 10, 12], counts: [1, 2], side: true },
]
export const operationById = (id: string) => OPERATIONS.find((o) => o.id === id)
export type PlanRow = { readonly operation: Operation; readonly count: number; readonly seconds: number }
export const planSeconds = (rows: readonly PlanRow[]) => rows.reduce((sum, r) => sum + r.count * r.seconds, 0)

export const planCode = (rows: readonly PlanRow[]) => rows.map((r) => `${r.operation.id}-${r.count}-${r.seconds}`).join(',')
export function decodePlanRow(text: string): PlanRow | null {
  const m = /^([a-z]+)-(\d{1,2})-(\d{1,3})$/.exec(text)
  const operation = m && operationById(m[1])
  return operation && Number(m[2]) > 0 && Number(m[3]) > 0 ? { operation, count: Number(m[2]), seconds: Number(m[3]) } : null
}

// ---------------------------------------------------------------- Integral- gegen Differentialbauweise

// Teile je Stück in Cent, Montagezeit je Stück in Sekunden, Werkzeug einmalig in Euro
export type Design = { readonly parts: number; readonly seconds: number; readonly tool: number }
export type DesignPair = { readonly split: Design; readonly whole: Design; readonly wage: number }
// Kosten der Montage je Stück in Cent (wage in Euro je Stunde)
export const assemblyCents = (d: Design, wage: number): Rational => rat(d.seconds * wage * 100, 3600)
export const pieceCents = (d: Design, wage: number): Rational => rat(d.parts * 3600 + d.seconds * wage * 100, 3600)
export const designCode = (d: Design) => `${d.parts}-${d.seconds}-${d.tool}`
export function decodeDesign(text: string): Design | null {
  const m = /^(\d+)-(\d+)-(\d+)$/.exec(text)
  if (!m) return null
  const [parts, seconds, tool] = m.slice(1).map(Number)
  return parts > 0 ? { parts, seconds, tool } : null
}
