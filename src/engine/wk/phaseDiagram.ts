import { meltingPointOf } from './materials.ts'

// Zweistoffsysteme (M5 Schritt 2a, docs/PLAN-M5.md „Teil B: Technik“, Inhalte docs/WERKSTOFFKUNDE.md Kapitel 5): Ein
// System besteht aus Eckdaten je Diagrammtyp; daraus baut die Engine Linien und Felder. Zu jeder Legierung c₀ (Gew.-% des
// rechten Stoffs B) und Temperatur T (°C) kennt sie das Feld, die Enden der Konode, die Phasenanteile (Hebelgesetz) und
// die Knicke und Haltepunkte der Abkühlkurve. Nichts ist von Folien abgezeichnet (Regeln §3 und §8): echte Systeme nur mit
// Eckwerten aus frei zugänglichen Quellen und eigener, vereinfachter Linienform; dazu erfundene Systeme A–B.
// So gebaut, dass später das Eisen-Kohlenstoff-Diagramm (Kapitel 8) mit eigenen Eckdaten dazukommen kann.

export type DiagramType = 'immiscible' | 'lens' | 'eutectic' | 'eutecticSolubility' | 'peritectic'

// Einteilung der Vorlesung (docs/WERKSTOFFKUNDE.md, Kapitel 5), in der Reihenfolge der Folien
export const DIAGRAM_TYPES: readonly DiagramType[] = ['immiscible', 'lens', 'eutectic', 'eutecticSolubility', 'peritectic']

export const DIAGRAM_TYPE_NAMES: Readonly<Record<DiagramType, string>> = {
  immiscible: 'flüssig und fest vollständig unmischbar',
  lens: 'flüssig und fest vollständig mischbar',
  eutectic: 'eutektisch, fest unmischbar',
  eutecticSolubility: 'eutektisch, fest begrenzt mischbar',
  peritectic: 'peritektisch, fest begrenzt mischbar',
}

// Punkt im Diagramm: Zusammensetzung c in Gew.-% B, Temperatur t in °C
export type Pt = { readonly c: number; readonly t: number }

// Linie als Zusammensetzung über der Temperatur, von from nach to und dazwischen um bow Prozentpunkte gebogen:
// c(s) = c_from + (c_to − c_from)·s + bow·s·(1 − s) mit s = (t − t_from)/(t_to − t_from). Mit |bow| < |c_to − c_from|
// bleibt die Linie monoton (Test), zu jeder Zusammensetzung gehört also höchstens eine Temperatur auf ihr.
// Senkrechte Linien (Achsen der reinen Stoffe) haben c_from = c_to und bow = 0.
export type Curve = { readonly from: Pt; readonly to: Pt; readonly bow: number }

type SystemBase = {
  readonly id: string
  // Elementsymbole bzw. „A“ und „B“ bei erfundenen Systemen; B steht rechts, die x-Achse zeigt Gew.-% B
  readonly a: string
  readonly b: string
  // Schmelztemperaturen der reinen Stoffe in °C
  readonly tA: number
  readonly tB: number
  // gezeigter Bereich der Temperatur in °C
  readonly tMin: number
  readonly tMax: number
  // echtes System, vereinfacht (Quelle der Eckwerte), sonst erfunden
  readonly source?: string
}

export type ImmiscibleSystem = SystemBase & { readonly type: 'immiscible' }
// Linse: width ist die Wölbung beider Linien in Prozentpunkten (Liquidus und Solidus liegen in der Mitte des
// Temperaturbereichs um width/2 auseinander)
export type LensSystem = SystemBase & { readonly type: 'lens'; readonly width: number }
export type EutecticSystem = SystemBase & { readonly type: 'eutectic'; readonly tE: number; readonly cE: number }
// Randlöslichkeit: alphaMax und betaMax sind die Grenzen von α und β bei T_E (in Gew.-% B), alphaMin und betaMin bei tMin
export type EutecticSolubilitySystem = SystemBase & {
  readonly type: 'eutecticSolubility'
  readonly tE: number
  readonly cE: number
  readonly alphaMax: number
  readonly betaMax: number
  readonly alphaMin: number
  readonly betaMin: number
}
// Peritektikum S + α → β mit dem höher schmelzenden Stoff A links (tA > tP > tB): die drei Punkte auf der Waagrechten
// (α, β, Schmelze) und die Grenzen von α und β bei tMin
export type PeritecticSystem = SystemBase & {
  readonly type: 'peritectic'
  readonly tP: number
  readonly alphaP: number
  readonly betaP: number
  readonly liquidP: number
  readonly alphaMin: number
  readonly betaMin: number
}

export type PhaseSystem = ImmiscibleSystem | LensSystem | EutecticSystem | EutecticSolubilitySystem | PeritecticSystem

// Phasen: Schmelze S, bei Fe-Pb zwei getrennte Schmelzen, Mischkristalle α und β, reine Kristalle von A oder B
export type PhaseId = 'S' | 'SA' | 'SB' | 'alpha' | 'beta' | 'A' | 'B'
// symbol und index für Bilder ohne Formelsatz (S mit Index Fe für die Fe-Schmelze)
export type Phase = { readonly id: PhaseId; readonly latex: string; readonly name: string; readonly symbol: string; readonly index?: string }

export type Band = { readonly tLo: number; readonly tHi: number; readonly left: Curve; readonly right: Curve }

// Feld: Phasen von links nach rechts (so liegen die Enden der Konode), Name als Formel wie in der Vorlesung („S + α“) und
// in Worten; die Fläche besteht aus waagrechten Bändern (jede Waagrechte schneidet ein Feld in höchstens einem Stück)
export type Field = {
  readonly id: string
  readonly phases: readonly Phase[]
  // Reihenfolge im Namen: Schmelze zuerst (bei getrennten Schmelzen von links nach rechts)
  readonly display: readonly Phase[]
  readonly latex: string
  readonly name: string
  readonly bands: readonly Band[]
}

export type LineKind = 'liquidus' | 'solidus' | 'solvus' | 'eutectic' | 'peritectic' | 'melting'

export const LINE_NAMES: Readonly<Record<LineKind, string>> = {
  liquidus: 'Liquiduslinie',
  solidus: 'Soliduslinie',
  solvus: 'Solvuslinie',
  eutectic: 'eutektische Waagrechte',
  peritectic: 'peritektische Waagrechte',
  melting: 'Waagrechte bei der Schmelztemperatur',
}

// Dativ für Sätze wie „Der Punkt liegt auf der eutektischen Waagrechten“
export const LINE_NAMES_DATIVE: Readonly<Record<LineKind, string>> = {
  liquidus: 'Liquiduslinie',
  solidus: 'Soliduslinie',
  solvus: 'Solvuslinie',
  eutectic: 'eutektischen Waagrechten',
  peritectic: 'peritektischen Waagrechten',
  melting: 'Waagrechten bei der Schmelztemperatur',
}

export type CurveLine = { readonly id: string; readonly kind: LineKind; readonly curve: Curve }
export type HorizontalLine = { readonly id: string; readonly kind: LineKind; readonly t: number; readonly c1: number; readonly c2: number }
export type DiagramLine = CurveLine | HorizontalLine

export const isCurveLine = (line: DiagramLine): line is CurveLine => 'curve' in line
export const isHorizontalLine = (line: DiagramLine): line is HorizontalLine => !('curve' in line)

// Besondere Punkte: Schmelztemperaturen der reinen Stoffe, eutektischer und peritektischer Punkt
export type SpecialPoint = { readonly id: 'TA' | 'TB' | 'E' | 'P'; readonly c: number; readonly t: number }

export type Diagram = {
  readonly system: PhaseSystem
  readonly fields: readonly Field[]
  readonly lines: readonly DiagramLine[]
  readonly points: readonly SpecialPoint[]
}

// Abstand, ab dem ein Punkt nicht mehr auf einer Linie liegt (in % bzw. °C)
const EPS = 1e-7

// Abstand der Striche auf der Temperaturachse (höchstens neun Striche), für Bilder und Ablesefragen (Schritt 2b-1)
export const temperatureStep = (s: PhaseSystem): number => [50, 100, 200, 500].find((x) => (s.tMax - s.tMin) / x <= 8) ?? 1000

// ---------------------------------------------------------------- Linien

export function cAt(k: Curve, t: number): number {
  if (k.from.t === k.to.t) return k.from.c
  const s = (t - k.from.t) / (k.to.t - k.from.t)
  return k.from.c + (k.to.c - k.from.c) * s + k.bow * s * (1 - s)
}

// Temperatur, bei der die Linie die Zusammensetzung c hat; null, wenn sie c nicht erreicht oder senkrecht ist
export function tAt(k: Curve, c: number): number | null {
  const [c0, c1] = [k.from.c, k.to.c]
  if (c0 === c1) return null
  if (c < Math.min(c0, c1) - EPS || c > Math.max(c0, c1) + EPS) return null
  const rising = c1 > c0
  let [lo, hi] = [0, 1]
  // Halbieren: Die Linie ist monoton, genau auf etwa 1e-15 des Bereichs
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2
    const value = c0 + (c1 - c0) * mid + k.bow * mid * (1 - mid)
    if (value < c === rising) lo = mid
    else hi = mid
  }
  const s = (lo + hi) / 2
  return k.from.t + (k.to.t - k.from.t) * s
}

export const tRange = (k: Curve): [number, number] => [Math.min(k.from.t, k.to.t), Math.max(k.from.t, k.to.t)]

// Punkte entlang einer Linie zwischen zwei Temperaturen (zum Zeichnen)
export function sampleCurve(k: Curve, tFrom: number, tTo: number, n = 24): Pt[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = tFrom + ((tTo - tFrom) * i) / n
    return { c: cAt(k, t), t }
  })
}

// ---------------------------------------------------------------- Aufbau aus den Eckdaten

const LIQUIDUS_BOW = 0.1
const SOLVUS_BOW = 0.3

const curve = (from: Pt, to: Pt, bowShare = 0): Curve => ({ from, to, bow: bowShare * (to.c - from.c) })
const band = (tLo: number, tHi: number, left: Curve, right: Curve): Band => ({ tLo, tHi, left, right })

const symbolLatex = (symbol: string) => String.raw`\mathrm{${symbol}}`

function phasesOf(s: PhaseSystem) {
  const melt = (symbol: string) => ({ latex: String.raw`S_{${symbolLatex(symbol)}}`, name: `${symbol}-Schmelze`, symbol: 'S', index: symbol })
  return {
    S: { id: 'S', latex: 'S', name: 'Schmelze', symbol: 'S' },
    SA: { id: 'SA', ...melt(s.a) },
    SB: { id: 'SB', ...melt(s.b) },
    alpha: { id: 'alpha', latex: String.raw`\alpha`, name: 'α-Mischkristalle', symbol: 'α' },
    beta: { id: 'beta', latex: String.raw`\beta`, name: 'β-Mischkristalle', symbol: 'β' },
    A: { id: 'A', latex: symbolLatex(s.a), name: `${s.a}-Kristalle`, symbol: s.a },
    B: { id: 'B', latex: symbolLatex(s.b), name: `${s.b}-Kristalle`, symbol: s.b },
  } as const satisfies Record<PhaseId, Phase>
}

// Feld aus Phasen (von links nach rechts) und Bändern; der Name als Formel folgt aus den Phasen (Schmelze zuerst)
function field(id: string, name: string, phases: readonly Phase[], bands: readonly Band[]): Field {
  const display = [...phases.filter((p) => p.id === 'S'), ...phases.filter((p) => p.id !== 'S')]
  const latex = display.map((p) => p.latex).join(' + ')
  return { id, latex, name, phases, display, bands: [...bands].filter((b) => b.tHi > b.tLo).sort((x, y) => x.tLo - y.tLo) }
}

// Band der Schmelze über der Liquidus mit zwei Ästen (links von A bis zum Punkt, rechts von B bis zum Punkt)
function liquidBands(s: PhaseSystem, tLow: number, liqL: Curve, liqR: Curve, ax0: Curve, ax100: Curve): Band[] {
  const [hi, lo] = [Math.max(s.tA, s.tB), Math.min(s.tA, s.tB)]
  return [
    band(hi, s.tMax, ax0, ax100),
    s.tA > s.tB ? band(s.tB, s.tA, liqL, ax100) : band(s.tA, s.tB, ax0, liqR),
    band(tLow, lo, liqL, liqR),
  ]
}

function buildImmiscible(s: ImmiscibleSystem): Diagram {
  const p = phasesOf(s)
  const ax0 = curve({ c: 0, t: s.tMax }, { c: 0, t: s.tMin })
  const ax100 = curve({ c: 100, t: s.tMax }, { c: 100, t: s.tMin })
  const [hi, lo] = [Math.max(s.tA, s.tB), Math.min(s.tA, s.tB)]
  const aHigh = s.tA > s.tB
  const fields = [
    field('SA+SB', `${s.a}-Schmelze und ${s.b}-Schmelze`, [p.SA, p.SB], [band(hi, s.tMax, ax0, ax100)]),
    aHigh
      ? field('A+SB', `festes ${s.a} und ${s.b}-Schmelze`, [p.A, p.SB], [band(lo, hi, ax0, ax100)])
      : field('SA+B', `${s.a}-Schmelze und festes ${s.b}`, [p.SA, p.B], [band(lo, hi, ax0, ax100)]),
    field('A+B', `festes ${s.a} und festes ${s.b}`, [p.A, p.B], [band(s.tMin, lo, ax0, ax100)]),
  ]
  const lines: DiagramLine[] = [
    { id: 'schmelz-a', kind: 'melting', t: s.tA, c1: 0, c2: 100 },
    { id: 'schmelz-b', kind: 'melting', t: s.tB, c1: 0, c2: 100 },
  ]
  return { system: s, fields, lines, points: meltingPoints(s) }
}

function buildLens(s: LensSystem): Diagram {
  const p = phasesOf(s)
  const ax0 = curve({ c: 0, t: s.tMax }, { c: 0, t: s.tMin })
  const ax100 = curve({ c: 100, t: s.tMax }, { c: 100, t: s.tMin })
  const [A, B] = [{ c: 0, t: s.tA }, { c: 100, t: s.tB }]
  // Die Schmelze ist ärmer am höher schmelzenden Stoff als die Kristalle daneben
  const bRising = s.tB > s.tA
  const liq: Curve = { from: A, to: B, bow: bRising ? -s.width : s.width }
  const sol: Curve = { from: A, to: B, bow: bRising ? s.width : -s.width }
  const [hi, lo] = [Math.max(s.tA, s.tB), Math.min(s.tA, s.tB)]
  const fields = [
    field('S', 'Schmelze', [p.S], [band(hi, s.tMax, ax0, ax100), bRising ? band(lo, hi, ax0, liq) : band(lo, hi, liq, ax100)]),
    field('S+alpha', 'Schmelze und α-Mischkristalle', bRising ? [p.S, p.alpha] : [p.alpha, p.S], [
      bRising ? band(lo, hi, liq, sol) : band(lo, hi, sol, liq),
    ]),
    field('alpha', 'α-Mischkristalle', [p.alpha], [bRising ? band(lo, hi, sol, ax100) : band(lo, hi, ax0, sol), band(s.tMin, lo, ax0, ax100)]),
  ]
  const lines: DiagramLine[] = [
    { id: 'liquidus', kind: 'liquidus', curve: liq },
    { id: 'solidus', kind: 'solidus', curve: sol },
  ]
  return { system: s, fields, lines, points: meltingPoints(s) }
}

function buildEutectic(s: EutecticSystem): Diagram {
  const p = phasesOf(s)
  const ax0 = curve({ c: 0, t: s.tMax }, { c: 0, t: s.tMin })
  const ax100 = curve({ c: 100, t: s.tMax }, { c: 100, t: s.tMin })
  const [A, B, E] = [{ c: 0, t: s.tA }, { c: 100, t: s.tB }, { c: s.cE, t: s.tE }]
  const liqL = curve(A, E, LIQUIDUS_BOW)
  const liqR = curve(B, E, LIQUIDUS_BOW)
  const fields = [
    field('S', 'Schmelze', [p.S], liquidBands(s, s.tE, liqL, liqR, ax0, ax100)),
    field('S+A', `Schmelze und ${s.a}-Kristalle`, [p.A, p.S], [band(s.tE, s.tA, ax0, liqL)]),
    field('S+B', `Schmelze und ${s.b}-Kristalle`, [p.S, p.B], [band(s.tE, s.tB, liqR, ax100)]),
    field('A+B', `${s.a}- und ${s.b}-Kristalle`, [p.A, p.B], [band(s.tMin, s.tE, ax0, ax100)]),
  ]
  const lines: DiagramLine[] = [
    { id: 'liquidus-a', kind: 'liquidus', curve: liqL },
    { id: 'liquidus-b', kind: 'liquidus', curve: liqR },
    { id: 'eutektikale', kind: 'eutectic', t: s.tE, c1: 0, c2: 100 },
  ]
  return { system: s, fields, lines, points: [...meltingPoints(s), { id: 'E', ...E }] }
}

function buildEutecticSolubility(s: EutecticSolubilitySystem): Diagram {
  const p = phasesOf(s)
  const ax0 = curve({ c: 0, t: s.tMax }, { c: 0, t: s.tMin })
  const ax100 = curve({ c: 100, t: s.tMax }, { c: 100, t: s.tMin })
  const [A, B, E] = [{ c: 0, t: s.tA }, { c: 100, t: s.tB }, { c: s.cE, t: s.tE }]
  const [aMax, bMax] = [{ c: s.alphaMax, t: s.tE }, { c: s.betaMax, t: s.tE }]
  const liqL = curve(A, E, LIQUIDUS_BOW)
  const liqR = curve(B, E, LIQUIDUS_BOW)
  const solL = curve(A, aMax)
  const solR = curve(B, bMax)
  const solvL = curve(aMax, { c: s.alphaMin, t: s.tMin }, SOLVUS_BOW)
  const solvR = curve(bMax, { c: s.betaMin, t: s.tMin }, SOLVUS_BOW)
  const fields = [
    field('S', 'Schmelze', [p.S], liquidBands(s, s.tE, liqL, liqR, ax0, ax100)),
    field('S+alpha', 'Schmelze und α-Mischkristalle', [p.alpha, p.S], [band(s.tE, s.tA, solL, liqL)]),
    field('S+beta', 'Schmelze und β-Mischkristalle', [p.S, p.beta], [band(s.tE, s.tB, liqR, solR)]),
    field('alpha', 'α-Mischkristalle', [p.alpha], [band(s.tE, s.tA, ax0, solL), band(s.tMin, s.tE, ax0, solvL)]),
    field('beta', 'β-Mischkristalle', [p.beta], [band(s.tE, s.tB, solR, ax100), band(s.tMin, s.tE, solvR, ax100)]),
    field('alpha+beta', 'α- und β-Mischkristalle', [p.alpha, p.beta], [band(s.tMin, s.tE, solvL, solvR)]),
  ]
  const lines: DiagramLine[] = [
    { id: 'liquidus-a', kind: 'liquidus', curve: liqL },
    { id: 'liquidus-b', kind: 'liquidus', curve: liqR },
    { id: 'solidus-a', kind: 'solidus', curve: solL },
    { id: 'solidus-b', kind: 'solidus', curve: solR },
    { id: 'eutektikale', kind: 'eutectic', t: s.tE, c1: s.alphaMax, c2: s.betaMax },
    { id: 'solvus-a', kind: 'solvus', curve: solvL },
    { id: 'solvus-b', kind: 'solvus', curve: solvR },
  ]
  return { system: s, fields, lines, points: [...meltingPoints(s), { id: 'E', ...E }] }
}

function buildPeritectic(s: PeritecticSystem): Diagram {
  const p = phasesOf(s)
  const ax0 = curve({ c: 0, t: s.tMax }, { c: 0, t: s.tMin })
  const ax100 = curve({ c: 100, t: s.tMax }, { c: 100, t: s.tMin })
  const [A, B] = [{ c: 0, t: s.tA }, { c: 100, t: s.tB }]
  const [pAlpha, pBeta, pLiquid] = [{ c: s.alphaP, t: s.tP }, { c: s.betaP, t: s.tP }, { c: s.liquidP, t: s.tP }]
  const liqL = curve(A, pLiquid, LIQUIDUS_BOW)
  const liqR = curve(pLiquid, B, LIQUIDUS_BOW)
  const solA = curve(A, pAlpha)
  const solB = curve(pBeta, B)
  const solvA = curve(pAlpha, { c: s.alphaMin, t: s.tMin }, SOLVUS_BOW)
  const solvB = curve(pBeta, { c: s.betaMin, t: s.tMin }, SOLVUS_BOW)
  const fields = [
    field('S', 'Schmelze', [p.S], [band(s.tA, s.tMax, ax0, ax100), band(s.tP, s.tA, liqL, ax100), band(s.tB, s.tP, liqR, ax100)]),
    field('S+alpha', 'Schmelze und α-Mischkristalle', [p.alpha, p.S], [band(s.tP, s.tA, solA, liqL)]),
    field('alpha', 'α-Mischkristalle', [p.alpha], [band(s.tP, s.tA, ax0, solA), band(s.tMin, s.tP, ax0, solvA)]),
    field('S+beta', 'Schmelze und β-Mischkristalle', [p.beta, p.S], [band(s.tB, s.tP, solB, liqR)]),
    field('beta', 'β-Mischkristalle', [p.beta], [band(s.tB, s.tP, solvB, solB), band(s.tMin, s.tB, solvB, ax100)]),
    field('alpha+beta', 'α- und β-Mischkristalle', [p.alpha, p.beta], [band(s.tMin, s.tP, solvA, solvB)]),
  ]
  const lines: DiagramLine[] = [
    { id: 'liquidus-a', kind: 'liquidus', curve: liqL },
    { id: 'liquidus-b', kind: 'liquidus', curve: liqR },
    { id: 'solidus-a', kind: 'solidus', curve: solA },
    { id: 'solidus-b', kind: 'solidus', curve: solB },
    { id: 'peritektikale', kind: 'peritectic', t: s.tP, c1: s.alphaP, c2: s.liquidP },
    { id: 'solvus-a', kind: 'solvus', curve: solvA },
    { id: 'solvus-b', kind: 'solvus', curve: solvB },
  ]
  return { system: s, fields, lines, points: [...meltingPoints(s), { id: 'P', ...pBeta }] }
}

const meltingPoints = (s: PhaseSystem): SpecialPoint[] => [
  { id: 'TA', c: 0, t: s.tA },
  { id: 'TB', c: 100, t: s.tB },
]

const cache = new Map<string, Diagram>()

export function diagramOf(s: PhaseSystem): Diagram {
  const known = cache.get(s.id)
  if (known && known.system === s) return known
  const d =
    s.type === 'immiscible'
      ? buildImmiscible(s)
      : s.type === 'lens'
        ? buildLens(s)
        : s.type === 'eutectic'
          ? buildEutectic(s)
          : s.type === 'eutecticSolubility'
            ? buildEutecticSolubility(s)
            : buildPeritectic(s)
  cache.set(s.id, d)
  return d
}

// ---------------------------------------------------------------- Zustand, Konode, Hebel

// Hebelgesetz wie in der Vorlesung: Arme nach ihrer Lage, a links (c₀ − c_links), b rechts (c_rechts − c₀), Anteile über
// Kreuz: w_links = b/(a + b), w_rechts = a/(a + b)
export function lever(c0: number, cLeft: number, cRight: number): { readonly a: number; readonly b: number; readonly wLeft: number; readonly wRight: number } {
  const [a, b] = [c0 - cLeft, cRight - c0]
  return { a, b, wLeft: b / (a + b), wRight: a / (a + b) }
}

export type PhaseShare = { readonly phase: Phase; readonly c: number; readonly w: number }

// Zustand eines Punkts: Feld und Phasen von links nach rechts mit Zusammensetzung und Anteil (im Zweiphasenfeld die Enden
// der Konode). Für Punkte im Feld mit 0 < c₀ < 100; auf einer Linie (auch auf einer Dreiphasen-Waagrechten) null.
export type PointState = { readonly field: Field; readonly phases: readonly PhaseShare[] }

export function stateAt(d: Diagram, c0: number, t: number): PointState | null {
  const s = d.system
  if (!(c0 > EPS && c0 < 100 - EPS && t >= s.tMin && t <= s.tMax)) return null
  if (d.lines.some((l) => !isCurveLine(l) && Math.abs(l.t - t) <= EPS && c0 >= l.c1 - EPS && c0 <= l.c2 + EPS)) return null
  let found: { field: Field; band: Band } | null = null
  for (const f of d.fields) {
    for (const b of f.bands) {
      if (t < b.tLo - EPS || t > b.tHi + EPS) continue
      const [l, r] = [cAt(b.left, t), cAt(b.right, t)]
      if (c0 <= l + EPS || c0 >= r - EPS) continue
      // Treffen zwei verschiedene Felder zu (an einer Waagrechten), liegt der Punkt auf der Linie
      if (found && found.field !== f) return null
      if (!found) found = { field: f, band: b }
    }
  }
  if (!found) return null
  const { field: f, band: b } = found
  if (f.phases.length === 1) return { field: f, phases: [{ phase: f.phases[0], c: c0, w: 1 }] }
  const [l, r] = [cAt(b.left, t), cAt(b.right, t)]
  const { wLeft, wRight } = lever(c0, l, r)
  return {
    field: f,
    phases: [
      { phase: f.phases[0], c: l, w: wLeft },
      { phase: f.phases[1], c: r, w: wRight },
    ],
  }
}

// Gefügeanteile direkt unter der eutektischen Temperatur (nur eutektische Systeme, Legierung zwischen dem Ende der
// Löslichkeit und dem anderen Ende der Waagrechten): Primärkristalle und Eutektikum. Der Hebel endet bei c_E.
export function eutecticStructure(d: Diagram, c0: number): { readonly primary: Phase; readonly wPrimary: number; readonly wEutectic: number } | null {
  const s = d.system
  if (s.type !== 'eutectic' && s.type !== 'eutecticSolubility') return null
  const [lo, hi] = s.type === 'eutectic' ? [0, 100] : [s.alphaMax, s.betaMax]
  if (!(c0 > lo + EPS && c0 < hi - EPS)) return null
  const p = phasesOf(s)
  if (Math.abs(c0 - s.cE) <= EPS) return { primary: s.type === 'eutectic' ? p.A : p.alpha, wPrimary: 0, wEutectic: 1 }
  if (c0 < s.cE) {
    const { wLeft } = lever(c0, lo, s.cE)
    return { primary: s.type === 'eutectic' ? p.A : p.alpha, wPrimary: wLeft, wEutectic: 1 - wLeft }
  }
  const { wRight } = lever(c0, s.cE, hi)
  return { primary: s.type === 'eutectic' ? p.B : p.beta, wPrimary: wRight, wEutectic: 1 - wRight }
}

// ---------------------------------------------------------------- Abkühlkurve

// Ereignisse beim langsamen Abkühlen einer Legierung c₀ von oben nach unten: Knick an Liquidus und Solidus, schwacher Knick
// an der Solvus (Ausscheidung beginnt), Haltepunkt auf einer Dreiphasen-Waagrechten und bei reinen Stoffen. above und
// below sind die Felder darüber und darunter (bei reinen Stoffen null). Genau am Ende einer Waagrechten (z. B. c₀ gleich
// der größten Löslichkeit) zählt der Schnitt als Knick; solche Legierungen kommen in Aufgaben nicht vor.
export type CoolingKind = 'knick' | 'halt' | 'schwach'
export type CoolingEvent = {
  readonly t: number
  readonly kind: CoolingKind
  readonly line: LineKind
  readonly above: string | null
  readonly below: string | null
}

export function coolingEvents(d: Diagram, c0: number): CoolingEvent[] {
  const s = d.system
  if (c0 <= EPS || c0 >= 100 - EPS) {
    const t = c0 <= EPS ? s.tA : s.tB
    return [{ t, kind: 'halt', line: 'melting', above: null, below: null }]
  }
  const candidates: number[] = []
  for (const f of d.fields) for (const b of f.bands) candidates.push(b.tLo, b.tHi)
  for (const line of d.lines) {
    if (!isCurveLine(line)) continue
    const t = tAt(line.curve, c0)
    if (t !== null) candidates.push(t)
  }
  const inside = candidates.filter((t) => t > s.tMin + 1e-6 && t < s.tMax - 1e-6).sort((x, y) => y - x)
  const temps = inside.filter((t, i) => i === 0 || inside[i - 1] - t > 1e-6)
  const bounds = [s.tMax, ...temps, s.tMin]
  const segments = bounds.slice(1).map((t, i) => stateAt(d, c0, (bounds[i] + t) / 2)?.field ?? null)
  const events: CoolingEvent[] = []
  for (let i = 1; i < segments.length; i++) {
    const [above, below] = [segments[i - 1], segments[i]]
    if (!above || !below || above.id === below.id) continue
    const t = bounds[i]
    const horizontal = d.lines.find((l) => !isCurveLine(l) && Math.abs(l.t - t) < 1e-6 && c0 > l.c1 + EPS && c0 < l.c2 - EPS)
    if (horizontal) {
      events.push({ t, kind: 'halt', line: horizontal.kind, above: above.id, below: below.id })
      continue
    }
    const crossing = d.lines.find((l) => isCurveLine(l) && Math.abs((tAt(l.curve, c0) ?? Number.NaN) - t) < 1e-6)
    const kind: LineKind = crossing?.kind ?? 'solidus'
    events.push({ t, kind: kind === 'solvus' ? 'schwach' : 'knick', line: kind, above: above.id, below: below.id })
  }
  return events
}

// ---------------------------------------------------------------- Für Bilder

// Umriss eines Felds zum Füllen: links von unten nach oben, rechts von oben nach unten
export function fieldOutline(f: Field, n = 16): Pt[] {
  const left = f.bands.flatMap((b) => sampleCurve(b.left, b.tLo, b.tHi, n))
  const right = [...f.bands].reverse().flatMap((b) => sampleCurve(b.right, b.tHi, b.tLo, n))
  return [...left, ...right]
}

// Zusammenhängendes Stück eines Felds auf der Senkrechten bzw. Waagrechten durch einen Punkt im Feld (in kleinen Schritten)
function verticalRun(d: Diagram, id: string, c: number, t: number): [number, number] {
  const s = d.system
  const step = (s.tMax - s.tMin) / 400
  let [lo, hi] = [t, t]
  while (lo - step >= s.tMin && stateAt(d, c, lo - step)?.field.id === id) lo -= step
  while (hi + step <= s.tMax && stateAt(d, c, hi + step)?.field.id === id) hi += step
  return [lo, hi]
}

function horizontalRun(d: Diagram, id: string, c: number, t: number): [number, number] {
  let [lo, hi] = [c, c]
  while (lo - 0.25 > 0 && stateAt(d, lo - 0.25, t)?.field.id === id) lo -= 0.25
  while (hi + 0.25 < 100 && stateAt(d, hi + 0.25, t)?.field.id === id) hi += 0.25
  return [lo, hi]
}

// Platz für den Namen jedes Felds: die Stelle eines Rasters, um die das größte Rechteck (doppelt so breit wie hoch) ganz
// im Feld liegt, bei gleich viel Platz die nahe der Mitte des Felds; dann senkrecht und waagrecht in die Mitte des Felds an
// dieser Stelle gerückt. Ein Feld, das keinen Rasterpunkt enthält, bekommt keinen Platz (Test: alle Felder der Systeme
// haben einen).
export function labelSpots(d: Diagram, cols = 50, rows = 34): Readonly<Record<string, Pt>> {
  const s = d.system
  const cOf = (col: number) => ((col + 0.5) / cols) * 100
  const tOf = (row: number) => s.tMax - ((row + 0.5) / rows) * (s.tMax - s.tMin)
  const grid = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, col) => stateAt(d, cOf(col), tOf(r))?.field.id ?? null))
  const fits = (id: string, r: number, col: number, k: number) => {
    for (let i = r - k; i <= r + k; i++) {
      for (let j = col - 2 * k; j <= col + 2 * k; j++) if (i < 0 || j < 0 || i >= rows || j >= cols || grid[i][j] !== id) return false
    }
    return true
  }
  const spots: Record<string, Pt> = {}
  for (const f of d.fields) {
    const cells: [number, number][] = []
    grid.forEach((row, r) => row.forEach((id, col) => id === f.id && cells.push([r, col])))
    if (cells.length === 0) continue
    const mr = cells.reduce((acc, [r]) => acc + r, 0) / cells.length
    const mc = cells.reduce((acc, [, col]) => acc + col, 0) / cells.length
    let best = { k: -1, dist: Infinity, r: 0, col: 0 }
    for (const [r, col] of cells) {
      let k = 0
      while (fits(f.id, r, col, k + 1)) k++
      const dist = (r - mr) ** 2 + ((col - mc) / 2) ** 2
      if (k > best.k || (k === best.k && dist < best.dist)) best = { k, dist, r, col }
    }
    const [lo, hi] = verticalRun(d, f.id, cOf(best.col), tOf(best.r))
    const t = (lo + hi) / 2
    const [left, right] = horizontalRun(d, f.id, cOf(best.col), t)
    spots[f.id] = { c: (left + right) / 2, t }
  }
  return spots
}

// Nummern der Felder für Bilder mit nummerierten Feldern (Schritt 2c-1, „Im Bild antippen“): nach dem Platz für den Namen
// (labelSpots) von oben nach unten in Streifen von einem Zehntel der Höhe, im Streifen von links nach rechts. Feld i + 1 ist
// fieldOrder(d)[i]; Bild und Aufgaben nehmen beide diese Reihenfolge.
const orderCache = new WeakMap<Diagram, readonly string[]>()
export function fieldOrder(d: Diagram): readonly string[] {
  const known = orderCache.get(d)
  if (known) return known
  const s = d.system
  const spots = labelSpots(d)
  const row = (t: number) => Math.floor(((s.tMax - t) / (s.tMax - s.tMin)) * 10)
  const ids = d.fields
    .map((f) => f.id)
    .filter((id) => spots[id])
    .sort((x, y) => row(spots[x].t) - row(spots[y].t) || spots[x].c - spots[y].c)
  orderCache.set(d, ids)
  return ids
}

// ---------------------------------------------------------------- Nummern der Linien (Schritt 2c-2, „Beschriften“)

// Fläche des Diagramms in Einheiten des Bilds (wie FULL_FRAME in ui/wk/phaseGeometry.ts, ein Test vergleicht): Die Nummern
// der Linien werden in diesen Abständen gesetzt
export const PHASE_PLOT = { width: 282, height: 172 } as const
// Kreise der Nummern (Radius 9,5, zum Antippen 12) überlappen sich nicht; um eine Nummer herum liegt keine andere Linie und
// kein Ende einer Linie (sonst bliebe unklar, zu welcher Linie sie gehört), und sie bleibt im Rahmen
export const MIN_LINE_MARK_GAP = 26
export const LINE_MARK_CLEAR = 13
const MARK_BORDER = 11

// Nummer einer Linie: Stelle auf der Linie (c in %, T in °C)
export type LineMark = { readonly line: string; readonly c: number; readonly t: number }

type Px = { readonly x: number; readonly y: number }

const toPx = (s: PhaseSystem, p: Pt): Px => ({ x: (p.c / 100) * PHASE_PLOT.width, y: ((s.tMax - p.t) / (s.tMax - s.tMin)) * PHASE_PLOT.height })
const fromPx = (s: PhaseSystem, p: Px): Pt => ({ c: (p.x / PHASE_PLOT.width) * 100, t: s.tMax - (p.y / PHASE_PLOT.height) * (s.tMax - s.tMin) })

// Punkte entlang einer Linie (gebogene in kleinen Schritten, Waagrechten mit ihren Enden)
export function linePoints(l: DiagramLine, n = 40): Pt[] {
  if (!isCurveLine(l)) return [{ c: l.c1, t: l.t }, { c: l.c2, t: l.t }]
  const [lo, hi] = tRange(l.curve)
  return sampleCurve(l.curve, hi, lo, n)
}

// Abstand eines Punkts von einem Linienzug (in Einheiten des Bilds)
export function distanceToPolyline(p: Px, pts: readonly Px[]): number {
  let min = Infinity
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]]
    const [dx, dy] = [b.x - a.x, b.y - a.y]
    const len = dx * dx + dy * dy
    const k = len === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len))
    min = Math.min(min, Math.hypot(p.x - a.x - k * dx, p.y - a.y - k * dy))
  }
  return min
}

// Stellen auf dem Linienzug bei den Anteilen shares seiner Länge
function alongPolyline(pts: readonly Px[], shares: readonly number[]): { readonly at: Px; readonly share: number }[] {
  const lengths = pts.slice(1).map((p, i) => Math.hypot(p.x - pts[i].x, p.y - pts[i].y))
  const total = lengths.reduce((a, b) => a + b, 0)
  return shares.map((share) => {
    let rest = share * total
    for (const [i, len] of lengths.entries()) {
      if (rest <= len || i === lengths.length - 1) {
        const k = len === 0 ? 0 : Math.min(1, rest / len)
        return { at: { x: pts[i].x + k * (pts[i + 1].x - pts[i].x), y: pts[i].y + k * (pts[i + 1].y - pts[i].y) }, share }
      }
      rest -= len
    }
    return { at: pts[0], share }
  })
}

const MARK_SHARES = Array.from({ length: 15 }, (_, i) => 0.15 + i * 0.05)

// Nummern der Linien für Bilder mit nummerierten Linien („Beschriften“): je Linie eine Stelle auf ihr, frei von anderen Linien,
// von Enden und vom Rahmen; die Linien mit den wenigsten möglichen Stellen zuerst, dann jede so weit wie möglich von den
// schon gesetzten Nummern (ab 40 gleich gut, dann nahe der Mitte der Linie). Nummer i + 1 ist lineMarks(d)[i], von oben nach
// unten in Streifen von einem Zehntel der Höhe, im Streifen von links nach rechts (wie fieldOrder). null, wenn zwei Nummern
// näher als MIN_LINE_MARK_GAP lägen oder eine Linie keine freie Stelle hat (dann gibt es das Bild nicht).
const markCache = new WeakMap<Diagram, readonly LineMark[] | null>()
export function lineMarks(d: Diagram): readonly LineMark[] | null {
  if (markCache.has(d)) return markCache.get(d)!
  const s = d.system
  const polylines = new Map(d.lines.map((l) => [l.id, linePoints(l).map((p) => toPx(s, p))]))
  const ends = [...d.lines.flatMap((l) => (isCurveLine(l) ? [l.curve.from, l.curve.to] : [{ c: l.c1, t: l.t }, { c: l.c2, t: l.t }])), ...d.points].map((p) => toPx(s, p))
  const inside = (p: Px) => p.x >= MARK_BORDER && p.x <= PHASE_PLOT.width - MARK_BORDER && p.y >= MARK_BORDER && p.y <= PHASE_PLOT.height - MARK_BORDER
  const candidates = d.lines.map((l) => ({
    line: l.id,
    spots: alongPolyline(polylines.get(l.id)!, MARK_SHARES).filter(
      ({ at }) =>
        inside(at) &&
        ends.every((e) => Math.hypot(e.x - at.x, e.y - at.y) >= LINE_MARK_CLEAR) &&
        d.lines.every((o) => o.id === l.id || distanceToPolyline(at, polylines.get(o.id)!) >= LINE_MARK_CLEAR),
    ),
  }))
  if (candidates.some((x) => x.spots.length === 0)) {
    markCache.set(d, null)
    return null
  }
  const placed: { readonly line: string; readonly at: Px }[] = []
  for (const { line, spots } of [...candidates].sort((x, y) => x.spots.length - y.spots.length)) {
    const gap = (p: Px) => Math.min(40, ...placed.map((q) => Math.hypot(q.at.x - p.x, q.at.y - p.y)))
    const best = [...spots].sort((x, y) => gap(y.at) - gap(x.at) || Math.abs(x.share - 0.5) - Math.abs(y.share - 0.5))[0]
    placed.push({ line, at: best.at })
  }
  const tooClose = placed.some((p, i) => placed.slice(i + 1).some((q) => Math.hypot(p.at.x - q.at.x, p.at.y - q.at.y) < MIN_LINE_MARK_GAP))
  const strip = (p: Px) => Math.floor((p.y / PHASE_PLOT.height) * 10)
  const marks = tooClose
    ? null
    : placed.sort((x, y) => strip(x.at) - strip(y.at) || x.at.x - y.at.x).map((p) => ({ line: p.line, ...fromPx(s, p.at) }))
  markCache.set(d, marks)
  return marks
}

const LIQUIDS: readonly PhaseId[] = ['S', 'SA', 'SB']

// Startpunkt zum Anfassen: im ersten Feld mit Schmelze und Kristallen (sonst im ersten Zweiphasenfeld), unter oder über
// seinem Namen (damit die Konode den Namen nicht verdeckt), auf ganze Prozent und 5 °C gerundet
export function defaultPoint(d: Diagram): Pt {
  const two = d.fields.filter((f) => f.phases.length === 2)
  const f = two.find((x) => x.phases.filter((p) => LIQUIDS.includes(p.id)).length === 1) ?? two[0] ?? d.fields[0]
  const spot = labelSpots(d)[f.id]
  const [lo, hi] = verticalRun(d, f.id, spot.c, spot.t)
  for (const share of [0.22, 0.78, 0.12, 0.88]) {
    const t = lo + (hi - lo) * share
    const [left, right] = horizontalRun(d, f.id, spot.c, t)
    const p = { c: Math.round((left + right) / 2), t: Math.round(t / 5) * 5 }
    if (stateAt(d, p.c, p.t)?.field.id === f.id) return p
  }
  return spot
}

// ---------------------------------------------------------------- Systeme

// Schmelztemperatur aus der Kennwerttabelle (materials.ts)
const melt = (symbol: string) => meltingPointOf(symbol)!

// Quellen der echten Systeme (Eckwerte; die Linienform ist eigen und vereinfacht), abgerufen am 16.11.2026
const SOURCE_AG_CU =
  'NIST, Phase Diagrams & Computational Thermodynamics, Ag-Cu (metallurgy.nist.gov/phase/solder/agcu.html): eutektisch bei 779,1 °C, Schmelze 28,41 Gew.-% Cu, (Ag) bis 8,27 Gew.-% Cu, (Cu) bis 7,47 Gew.-% Ag'
const SOURCE_BI_CD =
  'Schmelztemperaturen aus der Kennwerttabelle der App; tec-science, „Alloys – complete insolubility of components in solid state“ (tec-science.com/?p=2213): eutektisch bei 146 °C und 40 % Cd; DoITPoMS (Universität Cambridge), Gefügebild 6: eutektische Legierung Bi 60, Cd 40 Gew.-%'
const SOURCE_TABLE = 'Schmelztemperaturen aus der Kennwerttabelle der App (CRC Handbook, abgeglichen mit PubChem)'

// Vereinfachte echte Systeme der Vorlesung (je ein Beispiel der Typen) und erfundene Systeme A–B mit gut lesbaren Feldern.
// Bei Ag-Cu sind nur die Werte bei T_E aus der Quelle; die Grenzen bei 400 °C gehören zur eigenen, schematischen Linienform
// (Regeln §3): Aufgaben fragen bei echten Systemen nur Eckwerte und Typ ab, Werte von vereinfachten Linien nur bei erfundenen.
export const PHASE_SYSTEMS: readonly PhaseSystem[] = [
  { id: 'fe-pb', type: 'immiscible', a: 'Fe', b: 'Pb', tA: melt('Fe'), tB: melt('Pb'), tMin: 0, tMax: 1700, source: SOURCE_TABLE },
  { id: 'cu-ni', type: 'lens', a: 'Cu', b: 'Ni', tA: melt('Cu'), tB: melt('Ni'), width: 25, tMin: 1000, tMax: 1500, source: SOURCE_TABLE },
  { id: 'bi-cd', type: 'eutectic', a: 'Bi', b: 'Cd', tA: melt('Bi'), tB: melt('Cd'), tE: 146, cE: 40, tMin: 0, tMax: 400, source: SOURCE_BI_CD },
  {
    id: 'ag-cu',
    type: 'eutecticSolubility',
    a: 'Ag',
    b: 'Cu',
    tA: melt('Ag'),
    tB: melt('Cu'),
    tE: 779,
    cE: 28.4,
    alphaMax: 8.3,
    betaMax: 92.5,
    alphaMin: 1.5,
    betaMin: 98.5,
    tMin: 400,
    tMax: 1200,
    source: SOURCE_AG_CU,
  },
  { id: 'ab-unmischbar-1', type: 'immiscible', a: 'A', b: 'B', tA: 1100, tB: 450, tMin: 0, tMax: 1300 },
  { id: 'ab-unmischbar-2', type: 'immiscible', a: 'A', b: 'B', tA: 350, tB: 900, tMin: 0, tMax: 1100 },
  { id: 'ab-linse-1', type: 'lens', a: 'A', b: 'B', tA: 700, tB: 1200, width: 45, tMin: 500, tMax: 1300 },
  { id: 'ab-linse-2', type: 'lens', a: 'A', b: 'B', tA: 1400, tB: 900, width: 45, tMin: 700, tMax: 1500 },
  { id: 'ab-eutektisch-1', type: 'eutectic', a: 'A', b: 'B', tA: 700, tB: 500, tE: 300, cE: 60, tMin: 0, tMax: 800 },
  { id: 'ab-eutektisch-2', type: 'eutectic', a: 'A', b: 'B', tA: 400, tB: 650, tE: 250, cE: 30, tMin: 0, tMax: 800 },
  {
    id: 'ab-rand-1',
    type: 'eutecticSolubility',
    a: 'A',
    b: 'B',
    tA: 900,
    tB: 700,
    tE: 500,
    cE: 60,
    alphaMax: 15,
    betaMax: 85,
    alphaMin: 5,
    betaMin: 95,
    tMin: 0,
    tMax: 1000,
  },
  {
    id: 'ab-rand-2',
    type: 'eutecticSolubility',
    a: 'A',
    b: 'B',
    tA: 600,
    tB: 850,
    tE: 400,
    cE: 35,
    alphaMax: 12,
    betaMax: 80,
    alphaMin: 4,
    betaMin: 92,
    tMin: 0,
    tMax: 1000,
  },
  {
    id: 'ab-peritektisch-1',
    type: 'peritectic',
    a: 'A',
    b: 'B',
    tA: 1200,
    tB: 600,
    tP: 900,
    alphaP: 20,
    betaP: 45,
    liquidP: 70,
    alphaMin: 10,
    betaMin: 55,
    tMin: 0,
    tMax: 1300,
  },
  // seit Schritt 2b-1: je ein weiteres erfundenes System für mehr Abwechslung in den Ableseaufgaben
  { id: 'ab-unmischbar-3', type: 'immiscible', a: 'A', b: 'B', tA: 650, tB: 1250, tMin: 0, tMax: 1400 },
  { id: 'ab-linse-3', type: 'lens', a: 'A', b: 'B', tA: 1050, tB: 1450, width: 40, tMin: 900, tMax: 1550 },
  { id: 'ab-eutektisch-3', type: 'eutectic', a: 'A', b: 'B', tA: 600, tB: 900, tE: 350, cE: 45, tMin: 0, tMax: 1000 },
  {
    id: 'ab-rand-3',
    type: 'eutecticSolubility',
    a: 'A',
    b: 'B',
    tA: 1000,
    tB: 800,
    tE: 600,
    cE: 55,
    alphaMax: 18,
    betaMax: 88,
    alphaMin: 6,
    betaMin: 96,
    tMin: 200,
    tMax: 1100,
  },
  {
    id: 'ab-peritektisch-3',
    type: 'peritectic',
    a: 'A',
    b: 'B',
    tA: 1100,
    tB: 500,
    tP: 800,
    alphaP: 25,
    betaP: 50,
    liquidP: 75,
    alphaMin: 15,
    betaMin: 60,
    tMin: 0,
    tMax: 1200,
  },
  {
    id: 'ab-peritektisch-2',
    type: 'peritectic',
    a: 'A',
    b: 'B',
    tA: 1000,
    tB: 400,
    tP: 750,
    alphaP: 15,
    betaP: 35,
    liquidP: 60,
    alphaMin: 8,
    betaMin: 45,
    tMin: 0,
    tMax: 1100,
  },
]

export const phaseSystemById = (id: string): PhaseSystem | undefined => PHASE_SYSTEMS.find((s) => s.id === id)

// Name eines Systems: „Ag-Cu“ bzw. „A-B“
export const systemName = (s: PhaseSystem) => `${s.a}-${s.b}`
