import { type Process, type ProcessId, PROCESSES } from './processes.ts'
import { type CoreMethod, type CoreMethodId, type MoldMark, type MoldPartId, type SandStep, type Workpiece, CORE_METHODS, MOLD_PARTS, SAND_STEPS, moldMarks, workpieceById } from './sandCasting.ts'

// Bilder in Konstruktion (M15): Ids und ihre Bedeutung; gezeichnet in ui/kon/. Ungültige Ids ergeben null (Tests prüfen jede Id,
// die in Fragen, Aufgaben und Karten steht).
//   kon-sand:<Werkstück>,<n>              Schritt n (1 bis 11) beim Sandguss von Hand
//   kon-ablauf:<Werkstück>                alle elf Schritte zum Durchblättern
//   kon-form:<Werkstück>[,rechts][,z-<Teil>][,n-<Teil>-<Teil>…]
//                                         geschlossene Sandform im Schnitt; mit Liste der Namen, mit z nur dieses Teil benannt und
//                                         hervorgehoben, mit n nur Nummern an diesen Teilen (in dieser Reihenfolge) ohne Namen;
//                                         rechts: gespiegelt, Einguss rechts
//   kon-kerne:<a>,<b>,<c>[,nummern]       drei Kernverfahren nebeneinander, mit Namen oder mit Nummern ohne Namen
//   kon-prinzip:<Verfahren>               Prinzipbild eines Gießverfahrens, ohne Namen
//   kon-baum[:<Verfahren>,…]              Verfahrensbaum, Verfahren hervorgehoben

export type KonFigure =
  | { readonly kind: 'sand'; readonly workpiece: Workpiece; readonly step: SandStep }
  | { readonly kind: 'flow'; readonly workpiece: Workpiece }
  | { readonly kind: 'mold'; readonly workpiece: Workpiece; readonly mirrored: boolean; readonly focus: MoldPartId | null; readonly named: boolean; readonly marks: readonly MoldMark[] }
  | { readonly kind: 'cores'; readonly methods: readonly CoreMethod[]; readonly named: boolean }
  | { readonly kind: 'process'; readonly process: Process }
  | { readonly kind: 'tree'; readonly marked: readonly ProcessId[] }

export const isKonFigureId = (id: string) => id.startsWith('kon-')

const isPart = (text: string): text is MoldPartId => MOLD_PARTS.some((p) => p.id === text)

function moldFigure(rest: readonly string[]): KonFigure | null {
  const workpiece = workpieceById(rest[0] ?? '')
  if (!workpiece) return null
  let mirrored = false
  let focus: MoldPartId | null = null
  let numbered: MoldPartId[] | null = null
  for (const flag of rest.slice(1)) {
    if (flag === 'rechts') mirrored = true
    else if (flag.startsWith('z-') && isPart(flag.slice(2))) focus = flag.slice(2) as MoldPartId
    else if (flag.startsWith('n-') && flag.slice(2).split('-').every(isPart)) numbered = flag.slice(2).split('-') as MoldPartId[]
    else return null
  }
  // Nummern und Hervorhebung zusammen verrieten die Antwort
  if (focus && numbered) return null
  if (numbered && new Set(numbered).size !== numbered.length) return null
  const all = moldMarks(workpiece, mirrored)
  const shown = numbered ?? (focus ? [focus] : MOLD_PARTS.map((p) => p.id))
  return { kind: 'mold', workpiece, mirrored, focus, named: numbered === null, marks: shown.map((id) => all.find((m) => m.part === id)!) }
}

export function konFigure(id: string): KonFigure | null {
  if (id === 'kon-baum') return { kind: 'tree', marked: [] }
  const at = id.indexOf(':')
  if (at < 0) return null
  const [name, rest] = [id.slice(0, at), id.slice(at + 1).split(',')]
  const process = (text: string) => PROCESSES.find((p) => p.id === text)
  switch (name) {
    case 'kon-sand': {
      const workpiece = workpieceById(rest[0])
      const n = /^\d{1,2}$/.test(rest[1] ?? '') ? Number(rest[1]) : 0
      const step = SAND_STEPS[n - 1]
      return rest.length === 2 && workpiece && step ? { kind: 'sand', workpiece, step } : null
    }
    case 'kon-ablauf': {
      const workpiece = workpieceById(rest[0])
      return rest.length === 1 && workpiece ? { kind: 'flow', workpiece } : null
    }
    case 'kon-form':
      return moldFigure(rest)
    case 'kon-kerne': {
      const named = rest[3] !== 'nummern'
      if (rest.length !== (named ? 3 : 4)) return null
      const methods = rest.slice(0, 3).map((m) => CORE_METHODS.find((c) => c.id === m))
      return methods.every((m) => m !== undefined) && new Set(methods).size === 3 ? { kind: 'cores', methods: methods as CoreMethod[], named } : null
    }
    case 'kon-prinzip': {
      const p = process(rest[0])
      return rest.length === 1 && p?.seen ? { kind: 'process', process: p } : null
    }
    case 'kon-baum': {
      const found = rest.map(process)
      return found.every((p) => p !== undefined && p.branch !== null) ? { kind: 'tree', marked: found.map((p) => p!.id) } : null
    }
  }
  return null
}

// Ids mit Nummern statt Namen (Beschriften, Antippen)
export const moldNumbersId = (w: Workpiece, mirrored: boolean, parts: readonly MoldPartId[]) => `kon-form:${w.id}${mirrored ? ',rechts' : ''},n-${parts.join('-')}`
export const moldNamesId = (w: Workpiece, mirrored: boolean) => `kon-form:${w.id}${mirrored ? ',rechts' : ''}`
export const moldFocusId = (w: Workpiece, mirrored: boolean, part: MoldPartId) => `${moldNamesId(w, mirrored)},z-${part}`
export const coresId = (order: readonly CoreMethodId[], numbered: boolean) => `kon-kerne:${order.join(',')}${numbered ? ',nummern' : ''}`

const branchText = (p: Process) => (p.branch === 'dauermodell' ? 'verlorene Form, Dauermodell' : p.branch === 'verlorenesmodell' ? 'verlorene Form, verlorenes Modell' : 'Dauerform')

// Beschreibung für Vorlesehilfen; Bilder mit Nummern verraten die Namen nicht
export function konFigureText(f: KonFigure): string {
  switch (f.kind) {
    case 'sand':
      return f.step.seen
    case 'flow':
      return `Sandguss von Hand in elf Bildern, Werkstück: ${f.workpiece.name}.`
    case 'mold':
      if (!f.named) return `Geschlossene Sandform im Schnitt mit ${f.marks.length} nummerierten Stellen.`
      if (f.focus) return `Geschlossene Sandform im Schnitt, hervorgehoben: ${MOLD_PARTS.find((p) => p.id === f.focus)!.name}.`
      return `Geschlossene Sandform im Schnitt mit ${MOLD_PARTS.map((p) => p.name).join(', ')}.`
    case 'cores':
      return f.methods.map((m, i) => `${f.named ? m.name : `Bild ${i + 1}`}: ${m.seen}`).join(' ')
    case 'process':
      return f.process.seen!
    case 'tree':
      return `Baum der Gießverfahren mit drei Ästen: ${f.marked.length > 0 ? `hervorgehoben ${f.marked.map((id) => { const p = PROCESSES.find((x) => x.id === id)!; return `${p.name} (${branchText(p)})` }).join(', ')}` : 'verlorene Form mit Dauermodell, verlorene Form mit verlorenem Modell, Dauerform'}.`
  }
}
