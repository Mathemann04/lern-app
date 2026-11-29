import type { Rng } from '../random/rng.ts'
import { E_MODULI } from './materials.ts'

// σ-ε-Kurve des Zugversuchs aus Kennwerten (M5 Schritt 4a-1, docs/WERKSTOFFKUNDE.md Kapitel 2 Teil 1, Regeln §8 „σ-ε-Kurve“).
// Die Kurve zeigt die Nennspannung σ = F/S₀ über der Gesamtdehnung ε (in %): Gesamtdehnung = bleibende Dehnung + σ/E. Damit
// liegen das Maximum bei A_g + R_m/E und der Bruch bei A + σ_Bruch/E, Rückfederungsgeraden (parallel zur Hookeschen Geraden)
// treffen die ε-Achse bei A_g bzw. A. Die Kennwerte sind erfunden, aber typisch für vier Werkstoffgruppen; die E-Moduln
// kommen aus der Kennwerttabelle (materials.ts, E_MODULI).
// - Mit ausgeprägter Streckgrenze (unlegierter Baustahl): Hookesche Gerade bis R_eH, Abfall auf R_eL, Lüdersbereich bei R_eL,
//   Verfestigung bis R_m (Form R_m − (R_m − R_eL)(1 − t)²), Einschnürung bis zum Bruch (R_m − (R_m − σ_B)s²).
// - Ohne ausgeprägte Streckgrenze: stetiger Übergang nach Ramberg-Osgood (bleibende Dehnung 0,2 % · (σ/R_p0,2)ⁿ, also genau
//   0,2 % bei R_p0,2), dann Verfestigung bis R_m mit glattem Anschluss, Einschnürung wie oben.
// Maßstäblich steht die Hookesche Gerade fast senkrecht (σ/E sind Zehntelprozent, die Bruchdehnung zehn und mehr Prozent).
// Darum hat das Bild (figures.ts „wk-zv:…“, ui/wk/TensileChart.tsx) eine Lupe für den Anfang, seit Schritt 4a-2b zum Ablesen auch
// den Anfang allein über das ganze Bild (startScale) und ein Raster (rasterOf). Lage aller Teile im Bild rechnet tensileLayout, damit
// Tests Abstände und Lage prüfen können.

export type TensileClass = 'baustahl' | 'verguetung' | 'aluminium' | 'titan'

export const TENSILE_CLASSES: readonly TensileClass[] = ['baustahl', 'verguetung', 'aluminium', 'titan']

// Name im Text: „eines unlegierten Baustahls“ usw.
export const TENSILE_CLASS_NAMES: Readonly<Record<TensileClass, { readonly name: string; readonly genitive: string; readonly letter: string }>> = {
  baustahl: { name: 'unlegierter Baustahl', genitive: 'eines unlegierten Baustahls', letter: 'b' },
  verguetung: { name: 'Vergütungsstahl', genitive: 'eines Vergütungsstahls', letter: 'v' },
  aluminium: { name: 'Aluminiumlegierung', genitive: 'einer Aluminiumlegierung', letter: 'a' },
  titan: { name: 'Titanlegierung', genitive: 'einer Titanlegierung', letter: 't' },
}

export const classE = (cls: TensileClass): number => (cls === 'aluminium' ? E_MODULI.aluminium : cls === 'titan' ? E_MODULI.titan : E_MODULI.stahl)

export type YieldSpec = { readonly kind: 'ausgepraegt'; readonly ReH: number; readonly ReL: number; readonly luders: number } | { readonly kind: 'stetig'; readonly Rp: number }

export type TensileSpec = {
  readonly cls: TensileClass
  // E-Modul in GPa
  readonly E: number
  readonly yield: YieldSpec
  // Zugfestigkeit in N/mm²
  readonly Rm: number
  // Gleichmaßdehnung und Bruchdehnung in % (bleibend)
  readonly Ag: number
  readonly A: number
  // Nennspannung beim Bruch in N/mm²
  readonly fracture: number
}

// Abfall von R_eH auf R_eL über diese bleibende Dehnung (in %)
const DROP = 0.04
// Exponent n des stetigen Übergangs je Gruppe
const RO_EXPONENT: Readonly<Record<TensileClass, number>> = { baustahl: 15, verguetung: 16, aluminium: 14, titan: 18 }
// Kleinste Spannung der Kurve nach dem Anfang (Streckgrenze, Bruch) als Anteil von R_m: darunter liegt im Bild die Lupe
export const MIN_LEVEL = 0.6

const isAusgepraegt = (s: TensileSpec): s is TensileSpec & { yield: Extract<YieldSpec, { kind: 'ausgepraegt' }> } => s.yield.kind === 'ausgepraegt'

// elastische Dehnung in % zu σ in N/mm² und E in GPa: σ/(E · 1000) · 100
export const elasticStrain = (s: TensileSpec, sigma: number) => sigma / (10 * s.E)

// Streckgrenze: R_eH bzw. R_p0,2
export const yieldStrength = (s: TensileSpec) => (s.yield.kind === 'ausgepraegt' ? s.yield.ReH : s.yield.Rp)

// ---------------------------------------------------------------- Kennwerte als Text der Id

// „b_210_355_330_2_510_18_28_420“ (Gruppe, E, R_eH, R_eL, Lüdersdehnung, R_m, A_g, A, σ_Bruch) bzw. „a_70_250_300_8_12_260“
// (Gruppe, E, R_p0,2, R_m, A_g, A, σ_Bruch)
export function tensileSpecId(s: TensileSpec): string {
  const y = s.yield.kind === 'ausgepraegt' ? [s.yield.ReH, s.yield.ReL, s.yield.luders] : [s.yield.Rp]
  return [TENSILE_CLASS_NAMES[s.cls].letter, s.E, ...y, s.Rm, s.Ag, s.A, s.fracture].join('_')
}

export function parseTensileSpec(text: string): TensileSpec | null {
  const parts = text.split('_')
  const cls = TENSILE_CLASSES.find((c) => TENSILE_CLASS_NAMES[c].letter === parts[0])
  const nums = parts.slice(1).map(Number)
  if (!cls || nums.some((x) => !Number.isFinite(x) || x <= 0) || parts.slice(1).some((p) => !/^\d+(\.\d+)?$/.test(p))) return null
  let spec: TensileSpec
  if (cls === 'baustahl' && nums.length === 8) {
    const [E, ReH, ReL, luders, Rm, Ag, A, fracture] = nums
    spec = { cls, E, yield: { kind: 'ausgepraegt', ReH, ReL, luders }, Rm, Ag, A, fracture }
  } else if (cls !== 'baustahl' && nums.length === 6) {
    const [E, Rp, Rm, Ag, A, fracture] = nums
    spec = { cls, E, yield: { kind: 'stetig', Rp }, Rm, Ag, A, fracture }
  } else return null
  return validSpec(spec) ? spec : null
}

// Kennwerte, aus denen sich eine Kurve zeichnen lässt: Reihenfolge der Kennwerte, Streckgrenze und Bruch hoch genug für die
// Lupe darunter, Dehnungen in der richtigen Folge
export function validSpec(s: TensileSpec): boolean {
  if (s.Ag >= s.A || s.fracture >= s.Rm || s.fracture < MIN_LEVEL * s.Rm || s.E < 20 || s.E > 500) return false
  if (s.yield.kind === 'ausgepraegt') {
    const { ReH, ReL, luders } = s.yield
    return ReH > ReL && ReL >= MIN_LEVEL * s.Rm && ReH < s.Rm && luders > DROP && luders < s.Ag
  }
  return s.yield.Rp >= MIN_LEVEL * s.Rm && s.yield.Rp < s.Rm && s.Ag > 0.5
}

// ---------------------------------------------------------------- Kurve

export type CurvePoint = { readonly eps: number; readonly sigma: number }

// bleibende Dehnung des stetigen Übergangs zu σ ≤ R_p0,2
const roPlastic = (s: TensileSpec, sigma: number) => 0.2 * (sigma / yieldStrength(s)) ** RO_EXPONENT[s.cls]

// Anteil der Verfestigung g(t) von 0 bis 1 mit g'(1) = 0 (Maximum genau bei A_g). Mit ausgeprägter Streckgrenze 1 − (1 − t)².
// Ohne: Mischung aus einem steilen Teil (Steigung am Anfang wie die des Übergangs bei R_p0,2, glatter Anschluss) und einem
// quadratischen Teil, damit die Kurve nicht schon lange vor A_g fast waagrecht auf R_m liegt
function hardening(s: TensileSpec, t: number): number {
  if (s.yield.kind === 'ausgepraegt') return 1 - (1 - t) ** 2
  const rp = s.yield.Rp
  // Steigung des Übergangs bei R_p0,2 in N/mm² je % bleibender Dehnung: R_p / (n · 0,2), als Steigung von g
  const q = ((rp / (RO_EXPONENT[s.cls] * 0.2)) * (s.Ag - 0.2)) / (s.Rm - rp)
  const k = Math.max(2, 2 * q - 2)
  return 0.5 * (1 - (1 - t) ** k) + 0.5 * (1 - (1 - t) ** 2)
}

// Nennspannung zur bleibenden Dehnung ab dem Ende des Fließens (Lüdersbereich bzw. 0,2 %) bis zum Bruch
export function stressAtPlastic(s: TensileSpec, ep: number): number {
  const start = s.yield.kind === 'ausgepraegt' ? s.yield.luders : 0.2
  const base = s.yield.kind === 'ausgepraegt' ? s.yield.ReL : s.yield.Rp
  if (ep <= s.Ag) {
    const t = Math.min(1, Math.max(0, (ep - start) / (s.Ag - start)))
    return base + (s.Rm - base) * hardening(s, t)
  }
  const u = Math.min(1, (ep - s.Ag) / (s.A - s.Ag))
  return s.Rm - (s.Rm - s.fracture) * u * u
}

const point = (s: TensileSpec, ep: number, sigma: number): CurvePoint => ({ eps: ep + elasticStrain(s, sigma), sigma })

// Kurve als Folge von Punkten (Gesamtdehnung in %, Nennspannung in N/mm²), vom Ursprung bis zum Bruch
export function tensileCurve(s: TensileSpec): CurvePoint[] {
  const pts: CurvePoint[] = [{ eps: 0, sigma: 0 }]
  let start: number
  if (isAusgepraegt(s)) {
    const { ReH, ReL, luders } = s.yield
    pts.push(point(s, 0, ReH), point(s, DROP, ReL), point(s, luders, ReL))
    start = luders
  } else {
    const rp = yieldStrength(s)
    for (let i = 1; i <= 60; i++) {
      const sigma = rp * (0.5 + 0.5 * (i / 60))
      pts.push(point(s, roPlastic(s, sigma), sigma))
    }
    start = 0.2
  }
  // Verfestigung: am Anfang dicht (dort krümmt sich die Kurve stark und die Lupe zeigt sie)
  for (let i = 1; i <= 90; i++) {
    const ep = start + (s.Ag - start) * (i / 90) ** 2
    pts.push(point(s, ep, stressAtPlastic(s, ep)))
  }
  for (let i = 1; i <= 40; i++) {
    const ep = s.Ag + (s.A - s.Ag) * (i / 40)
    pts.push(point(s, ep, stressAtPlastic(s, ep)))
  }
  return pts
}

// Nennspannung der Kurve bei der Gesamtdehnung eps (lineare Näherung zwischen den Punkten); null hinter dem Bruch
export function stressAtStrain(s: TensileSpec, eps: number, curve = tensileCurve(s)): number | null {
  for (let i = 1; i < curve.length; i++) {
    const [a, b] = [curve[i - 1], curve[i]]
    if (eps >= a.eps && eps <= b.eps) return b.eps === a.eps ? Math.max(a.sigma, b.sigma) : a.sigma + ((b.sigma - a.sigma) * (eps - a.eps)) / (b.eps - a.eps)
  }
  return null
}

// ---------------------------------------------------------------- Kennwerte und Bereiche

// Stellen auf der Kurve: Streckgrenzen (in der Lupe), Zugfestigkeit, Bruch; tot02 ist der Punkt bei 0,2 % Gesamtdehnung
// (falsche Antwort für R_p0,2: Gesamt- statt bleibender Dehnung)
export type TensilePointKind = 'ReH' | 'ReL' | 'Rp' | 'tot02' | 'Rm' | 'bruch'
// Bereiche der Kurve mit ausgeprägter Streckgrenze
export type TensileRegion = 'elastisch' | 'lueders' | 'gleichmass' | 'einschnuerung'

export const TENSILE_REGIONS: readonly TensileRegion[] = ['elastisch', 'lueders', 'gleichmass', 'einschnuerung']
export const IN_LUPE: readonly TensilePointKind[] = ['ReH', 'ReL', 'Rp', 'tot02']
// Reihenfolge der Nummern: erst die Stellen in der Lupe, dann die der großen Kurve von links nach rechts
const POINT_ORDER: readonly TensilePointKind[] = ['tot02', 'ReH', 'Rp', 'ReL', 'Rm', 'bruch']

export const sortPoints = (kinds: readonly TensilePointKind[]) => [...kinds].sort((a, b) => POINT_ORDER.indexOf(a) - POINT_ORDER.indexOf(b))

// Spannung auf der Kurve bei 0,2 % Gesamtdehnung (nur ohne ausgeprägte Streckgrenze und nur, wenn der Punkt noch deutlich
// unter R_p0,2 auf der Geraden liegt)
function totalPoint(s: TensileSpec): CurvePoint | null {
  if (s.yield.kind !== 'stetig') return null
  let [lo, hi] = [0, s.yield.Rp]
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2
    if (elasticStrain(s, mid) + roPlastic(s, mid) < 0.2) lo = mid
    else hi = mid
  }
  return lo < 0.9 * s.yield.Rp ? { eps: 0.2, sigma: lo } : null
}

// Lage eines Kennwerts auf der Kurve; null, wenn es ihn bei dieser Kurve nicht gibt. ReL: Punkt im Lüdersbereich bei 62 % der
// Breite der Lupe (dort steht seine Nummer), höchstens am Ende des Lüdersbereichs
export function tensilePoint(s: TensileSpec, kind: TensilePointKind): CurvePoint | null {
  if (kind === 'Rm') return point(s, s.Ag, s.Rm)
  if (kind === 'bruch') return point(s, s.A, s.fracture)
  if (kind === 'tot02') return totalPoint(s)
  if (s.yield.kind === 'ausgepraegt') {
    if (kind === 'ReH') return point(s, 0, s.yield.ReH)
    if (kind === 'ReL') {
      const ep = Math.min(s.yield.luders, Math.max(DROP * 2, 0.62 * lupeScale(s).xMax - elasticStrain(s, s.yield.ReL)))
      return point(s, ep, s.yield.ReL)
    }
    return null
  }
  return kind === 'Rp' ? point(s, 0.2, s.yield.Rp) : null
}

export const pointsOf = (s: TensileSpec): TensilePointKind[] => POINT_ORDER.filter((k) => tensilePoint(s, k) !== null)

// Bereich als Stück der Kurve (Gesamtdehnung von bis); nur mit ausgeprägter Streckgrenze
export function regionRange(s: TensileSpec, region: TensileRegion): readonly [number, number] | null {
  if (!isAusgepraegt(s)) return null
  const reh = tensilePoint(s, 'ReH')!.eps
  const ludersEnd = point(s, s.yield.luders, s.yield.ReL).eps
  const rm = tensilePoint(s, 'Rm')!.eps
  if (region === 'elastisch') return [0, reh]
  if (region === 'lueders') return [reh, ludersEnd]
  if (region === 'gleichmass') return [ludersEnd, rm]
  return [rm, tensilePoint(s, 'bruch')!.eps]
}

// Punkte der Kurve in einem Bereich (mit den Enden; der Abfall von R_eH auf R_eL gehört zum Lüdersbereich)
export function regionPoints(s: TensileSpec, region: TensileRegion): CurvePoint[] {
  if (!isAusgepraegt(s)) return []
  const { ReH, ReL, luders } = s.yield
  if (region === 'elastisch') return [{ eps: 0, sigma: 0 }, point(s, 0, ReH)]
  if (region === 'lueders') return [point(s, 0, ReH), point(s, DROP, ReL), point(s, luders, ReL)]
  const [from, to] = region === 'gleichmass' ? [luders, s.Ag] : [s.Ag, s.A]
  return Array.from({ length: 41 }, (_, i) => {
    const ep = from + (to - from) * (region === 'gleichmass' ? (i / 40) ** 1.5 : i / 40)
    return point(s, ep, stressAtPlastic(s, ep))
  })
}

// ---------------------------------------------------------------- Bild: Maßstab und Lage

// Maße des Bilds (SVG-Einheiten, ui/wk/TensileChart.tsx): große Kurve im Rahmen, Lupe als Kasten rechts unten unter der Kurve
export const TENSILE_PLOT = { width: 360, height: 276, x0: 50, x1: 348, y0: 18, y1: 236 } as const
export const LUPE_BOX = { x0: 122, x1: 344, y0: 128, y1: 230 } as const
// Zeichenfläche in der Lupe (darunter die Zahlen der ε-Achse und links unten das Wort „Lupe“)
export const LUPE_PLOT = { x0: 132, x1: 336, y0: 140, y1: 212 } as const
// Mindestabstand zweier Nummern (Mittelpunkte) und Abstand einer Nummer von ihrem Punkt
export const MIN_SPOT_GAP = 26
const MARK_OFFSET = 15
// kleinster Abstand der großen Kurve über dem Kasten der Lupe
export const LUPE_GAP = 4

const niceCeil = (x: number, step: number) => Math.ceil(x / step - 1e-9) * step

export type Scale = { readonly xMax: number; readonly yMax: number; readonly xStep: number; readonly yStep: number }

// große Kurve: ε bis etwas hinter den Bruch, σ bis etwas über R_m
export function mainScale(s: TensileSpec): Scale {
  const xRaw = tensilePoint(s, 'bruch')!.eps * 1.08
  const xStep = xRaw <= 22 ? 2 : xRaw <= 45 ? 5 : 10
  const yRaw = s.Rm * 1.1
  const yStep = yRaw <= 400 ? 50 : yRaw <= 700 ? 100 : 200
  return { xMax: niceCeil(xRaw, xStep), yMax: niceCeil(yRaw, yStep), xStep, yStep }
}

// Lupe: ε von 0 bis über die Streckgrenze (mit ausgeprägter Streckgrenze das 2,6-Fache der Dehnung bei R_eH, sonst das
// 1,3-Fache der Dehnung bei R_p0,2), σ bis 1,3 · Streckgrenze; ε-Striche alle 0,1 %, beschriftet alle 0,2 %
export function lupeScale(s: TensileSpec): Scale {
  const yieldEps = s.yield.kind === 'ausgepraegt' ? elasticStrain(s, s.yield.ReH) * 2.6 : (0.2 + elasticStrain(s, s.yield.Rp)) * 1.3
  const xMax = niceCeil(yieldEps, 0.1)
  return { xMax: Math.round(xMax * 10) / 10, yMax: niceCeil(1.3 * yieldStrength(s), 50), xStep: xMax > 1.2 ? 0.2 : 0.1, yStep: 50 }
}

// Großer Anfang (Bild-Zusatz „anfang“, Schritt 4a-2b) statt der Lupe: ε wie in der Lupe, σ bis 1,3 · Streckgrenze. In der Lupe
// ließe sich am Handy nicht genau genug ablesen (50 N/mm² sind dort nur wenige Pixel), deshalb füllt der Anfang hier das Bild.
// Striche an der σ-Achse alle 50 N/mm² bis 500, alle 100 bis 1000, sonst alle 200 (mit dem Raster höchstens 20 Linien hoch).
export function startScale(s: TensileSpec): Scale {
  const l = lupeScale(s)
  const yRaw = 1.3 * yieldStrength(s)
  const yStep = yRaw <= 500 ? 50 : yRaw <= 1000 ? 100 : 200
  return { xMax: l.xMax, yMax: niceCeil(yRaw, yStep), xStep: l.xStep, yStep }
}

// Raster zum Ablesen (Bild-Zusatz „raster“): Abstand der Linien in % und N/mm², jede beschriftete Teilung halbiert (große Kurve
// z. B. 1 % und 25 N/mm², großer Anfang z. B. 0,05 % und 25 N/mm²). Ablesefragen gelten mit einem halben Rasterschritt Toleranz,
// Antworten zum Auswählen liegen mindestens einen ganzen auseinander (Regeln §6).
export type Raster = { readonly x: number; readonly y: number }
export function rasterOf(s: TensileSpec, anfang: boolean): Raster {
  const sc = anfang ? startScale(s) : mainScale(s)
  return { x: sc.xStep / 2, y: sc.yStep / 2 }
}

const mapMain = (sc: Scale) => (p: CurvePoint) => ({
  x: TENSILE_PLOT.x0 + (p.eps / sc.xMax) * (TENSILE_PLOT.x1 - TENSILE_PLOT.x0),
  y: TENSILE_PLOT.y1 - (p.sigma / sc.yMax) * (TENSILE_PLOT.y1 - TENSILE_PLOT.y0),
})
const mapLupe = (sc: Scale) => (p: CurvePoint) => ({
  x: LUPE_PLOT.x0 + (p.eps / sc.xMax) * (LUPE_PLOT.x1 - LUPE_PLOT.x0),
  y: LUPE_PLOT.y1 - (p.sigma / sc.yMax) * (LUPE_PLOT.y1 - LUPE_PLOT.y0),
})

export type Xy = { readonly x: number; readonly y: number }
export type TensileMark = { readonly spot: string; readonly kind: TensilePointKind | TensileRegion; readonly at: Xy; readonly mark: Xy; readonly lupe: boolean }

export type TensileLayout = {
  readonly main: Scale
  readonly lupe: Scale | null
  // große Kurve und Kurve in der Lupe (bis knapp hinter den Rand der Lupe, das Bild schneidet ab) in Koordinaten des Bilds
  readonly curve: readonly Xy[]
  readonly lupeCurve: readonly Xy[]
  // Kennwerte (Punkt und Lage der Nummer bzw. des Namens), Nummer i + 1 in der Reihenfolge von sortPoints
  readonly points: readonly TensileMark[]
  // Bereiche (Stück der Kurve und Nummer), nur ohne Lupe
  readonly regions: readonly (TensileMark & { readonly path: readonly Xy[] })[]
  // 0,2-%-Parallele in der Lupe (von der ε-Achse bis R_p0,2), Rückfederungsgeraden in der großen Kurve
  readonly parallel: readonly [Xy, Xy] | null
  readonly springBack: readonly { readonly from: Xy; readonly to: Xy; readonly kind: 'Ag' | 'A' }[]
  // nur im großen Anfang: Punkt der Hookeschen Geraden bei der Dehnung ε₀ (Steigung ablesen) mit den Füßen auf beiden Achsen
  readonly slope: { readonly eps: number; readonly sigma: number; readonly at: Xy; readonly foot: Xy; readonly side: Xy } | null
  // Abstand der Rasterlinien in % und N/mm² (rasterOf)
  readonly raster: Raster
}

export type LayoutOptions = {
  readonly lupe: boolean
  readonly points: readonly TensilePointKind[]
  readonly regions: boolean
  readonly parallel: boolean
  readonly springBack: boolean
  // großer Anfang statt der ganzen Kurve (Schritt 4a-2b); slope: Punkt der Hookeschen Geraden bei dieser Dehnung in %
  readonly anfang?: boolean
  readonly slope?: number | null
}

// höchste Spannung eines Steigungspunkts als Anteil der Streckgrenze: darunter ist die Kurve noch die Hookesche Gerade
export const SLOPE_MAX_LEVEL = 0.7

// Lage aller Teile; null, wenn das Bild so nicht geht (Kennwert fehlt, Nummern zu eng, Bereiche nur ohne Lupe und nur mit
// ausgeprägter Streckgrenze, Kennwert in der Lupe ohne Lupe, Parallele nur mit Lupe und ohne ausgeprägte Streckgrenze,
// Rückfederungsgeraden nur ohne Lupe). Im großen Anfang: keine Lupe, keine Bereiche, keine Rückfederung, nur die Stellen der
// Lupe; die Parallele zeichnet er selbst; der Steigungspunkt nur dort und nur unter SLOPE_MAX_LEVEL · Streckgrenze.
export function tensileLayout(s: TensileSpec, o: LayoutOptions): TensileLayout | null {
  if (o.anfang) return startLayout(s, o)
  if (o.slope != null) return null
  if ((o.regions || o.springBack) && o.lupe) return null
  if (o.regions && !isAusgepraegt(s)) return null
  if (o.parallel && (!o.lupe || s.yield.kind !== 'stetig')) return null
  const main = mainScale(s)
  const lupe = o.lupe ? lupeScale(s) : null
  const toMain = mapMain(main)
  const curvePts = tensileCurve(s)
  const curve = curvePts.map(toMain)
  let lupeCurve: Xy[] = []
  if (lupe) {
    const toLupe = mapLupe(lupe)
    const cut = curvePts.findIndex((p) => p.eps > lupe.xMax)
    lupeCurve = curvePts.slice(0, cut < 0 ? curvePts.length : cut + 1).map(toLupe)
  }
  const points: TensileMark[] = []
  for (const [i, kind] of sortPoints(o.points).entries()) {
    const p = tensilePoint(s, kind)
    const inLupe = IN_LUPE.includes(kind)
    if (!p || (inLupe && !lupe)) return null
    const at = inLupe ? mapLupe(lupe!)(p) : toMain(p)
    points.push({ spot: String(i + 1), kind, at, mark: markOf(kind, at), lupe: inLupe })
  }
  const regions: (TensileMark & { path: readonly Xy[] })[] = []
  if (o.regions)
    for (const [i, region] of TENSILE_REGIONS.entries()) {
      const path = regionPoints(s, region).map(toMain)
      regions.push({ spot: String(i + 1), kind: region, at: path[Math.floor(path.length / 2)], mark: regionMark(s, region, path, toMain), lupe: false, path })
    }
  const marks = [...points, ...regions].map((m) => m.mark)
  if (marks.some((m, i) => marks.some((n, j) => j > i && Math.hypot(m.x - n.x, m.y - n.y) < MIN_SPOT_GAP))) return null
  // Nummern im Bild und nicht im Kasten der Lupe, wenn sie zur großen Kurve gehören
  for (const m of [...points, ...regions]) {
    if (m.mark.x < TENSILE_PLOT.x0 + 8 || m.mark.x > TENSILE_PLOT.width - 10 || m.mark.y < 10 || m.mark.y > TENSILE_PLOT.y1 - 10) return null
    const box = m.lupe ? LUPE_BOX : null
    if (box && (m.mark.x < box.x0 + 10 || m.mark.x > box.x1 - 10 || m.mark.y < box.y0 + 10 || m.mark.y > box.y1 - 10)) return null
    if (!box && lupe && m.mark.x > LUPE_BOX.x0 - 10 && m.mark.y > LUPE_BOX.y0 - 10) return null
  }
  // die große Kurve läuft über dem Kasten der Lupe (nur der steile Anfang links davon reicht tiefer)
  if (lupe && curve.some((p) => p.x > LUPE_BOX.x0 - 4 && p.y > LUPE_BOX.y0 - LUPE_GAP)) return null
  let parallel: [Xy, Xy] | null = null
  if (o.parallel && lupe && s.yield.kind === 'stetig') parallel = [mapLupe(lupe)({ eps: 0.2, sigma: 0 }), mapLupe(lupe)(tensilePoint(s, 'Rp')!)]
  const springBack = o.springBack
    ? (['Ag', 'A'] as const).map((kind) => {
        const p = tensilePoint(s, kind === 'Ag' ? 'Rm' : 'bruch')!
        return { kind, from: toMain(p), to: toMain({ eps: kind === 'Ag' ? s.Ag : s.A, sigma: 0 }) }
      })
    : []
  return { main, lupe, curve, lupeCurve, points, regions, parallel, springBack, slope: null, raster: rasterOf(s, false) }
}

// Großer Anfang: dieselben Prüfungen wie oben, aber im ganzen Rahmen (TENSILE_PLOT) mit startScale; die Kurve endet knapp hinter
// dem rechten Rand (das Bild schneidet ab)
function startLayout(s: TensileSpec, o: LayoutOptions): TensileLayout | null {
  if (o.lupe || o.regions || o.springBack) return null
  if (o.parallel && s.yield.kind !== 'stetig') return null
  const main = startScale(s)
  const toMain = mapMain(main)
  const curvePts = tensileCurve(s)
  const cut = curvePts.findIndex((p) => p.eps > main.xMax)
  const curve = curvePts.slice(0, cut < 0 ? curvePts.length : cut + 1).map(toMain)
  const points: TensileMark[] = []
  for (const [i, kind] of sortPoints(o.points).entries()) {
    const p = tensilePoint(s, kind)
    if (!p || !IN_LUPE.includes(kind)) return null
    const at = toMain(p)
    points.push({ spot: String(i + 1), kind, at, mark: markOf(kind, at), lupe: false })
  }
  const marks = points.map((m) => m.mark)
  if (marks.some((m, i) => marks.some((n, j) => j > i && Math.hypot(m.x - n.x, m.y - n.y) < MIN_SPOT_GAP))) return null
  if (marks.some((m) => m.x < TENSILE_PLOT.x0 + 8 || m.x > TENSILE_PLOT.width - 10 || m.y < 10 || m.y > TENSILE_PLOT.y1 - 10)) return null
  const parallel: [Xy, Xy] | null = o.parallel && s.yield.kind === 'stetig' ? [toMain({ eps: 0.2, sigma: 0 }), toMain(tensilePoint(s, 'Rp')!)] : null
  let slope: TensileLayout['slope'] = null
  if (o.slope != null) {
    const eps = o.slope
    const sigma = 10 * s.E * eps
    if (!(eps > 0) || eps > main.xMax || sigma > SLOPE_MAX_LEVEL * yieldStrength(s)) return null
    slope = { eps, sigma, at: toMain({ eps, sigma }), foot: toMain({ eps, sigma: 0 }), side: toMain({ eps: 0, sigma }) }
  }
  return { main, lupe: null, curve, lupeCurve: [], points, regions: [], parallel, springBack: [], slope, raster: rasterOf(s, true) }
}

// Nummer neben einem Kennwert: R_eH und R_m darüber, R_eL darunter, R_p0,2 links darüber (rechts läuft die Kurve weiter),
// der Punkt bei 0,2 % Gesamtdehnung rechts darunter (rechts von der Geraden ist dort Platz), der Bruch rechts darüber
function markOf(kind: TensilePointKind, at: Xy): Xy {
  const d = MARK_OFFSET
  if (kind === 'ReH' || kind === 'Rm') return { x: at.x, y: at.y - d - 2 }
  if (kind === 'ReL') return { x: at.x, y: at.y + d + 2 }
  if (kind === 'Rp') return { x: at.x - d, y: at.y - d }
  if (kind === 'tot02') return { x: at.x + d + 2, y: at.y + d * 0.4 }
  return { x: at.x + d * 0.8, y: at.y - d * 0.8 }
}

// Nummer eines Bereichs: elastisch rechts neben der Geraden bei 30 % von R_eH, Lüdersbereich unter dem Fließen, Verfestigung
// und Einschnürung über der Mitte ihres Stücks
function regionMark(s: TensileSpec, region: TensileRegion, path: readonly Xy[], toMain: (p: CurvePoint) => Xy): Xy {
  if (!isAusgepraegt(s)) return path[0]
  if (region === 'elastisch') {
    const p = toMain({ eps: elasticStrain(s, 0.3 * s.yield.ReH), sigma: 0.3 * s.yield.ReH })
    return { x: p.x + 14, y: p.y }
  }
  if (region === 'lueders') {
    const [a, b] = [path[1] ?? path[0], path.at(-1)!]
    return { x: Math.max((a.x + b.x) / 2, TENSILE_PLOT.x0 + 14), y: b.y + MARK_OFFSET + 3 }
  }
  const mid = path[Math.floor(path.length * (region === 'gleichmass' ? 0.45 : 0.5))]
  return { x: mid.x - (region === 'gleichmass' ? 10 : 0), y: mid.y - MARK_OFFSET - 3 }
}

// ---------------------------------------------------------------- Kennwerte erzeugen

const pickStep = (rng: Rng, lo: number, hi: number, step: number) => lo + step * rng.int(0, Math.round((hi - lo) / step))
const roundTo = (x: number, step: number) => Math.round(x / step) * step

// Erfundene, typische Kennwerte einer Gruppe (gültig nach validSpec)
export function randomSpec(rng: Rng, cls: TensileClass): TensileSpec {
  const E = classE(cls)
  for (let attempt = 0; attempt < 50; attempt++) {
    let spec: TensileSpec
    if (cls === 'baustahl') {
      const Rm = pickStep(rng, 360, 620, 10)
      const ReH = roundTo(Rm * (0.66 + 0.14 * rng.next()), 5)
      const ReL = ReH - pickStep(rng, 20, 40, 5)
      const luders = pickStep(rng, 1, 3, 0.5)
      const Ag = rng.int(12, 22)
      spec = { cls, E, yield: { kind: 'ausgepraegt', ReH, ReL, luders }, Rm, Ag, A: Ag + rng.int(6, 12), fracture: roundTo(Rm * (0.7 + 0.15 * rng.next()), 10) }
    } else {
      const [rmLo, rmHi, rLo, rHi, agLo, agHi, aLo, aHi] =
        cls === 'verguetung' ? [700, 1100, 0.74, 0.9, 5, 10, 4, 8] : cls === 'aluminium' ? [200, 420, 0.66, 0.9, 6, 14, 3, 8] : [880, 1050, 0.85, 0.94, 6, 10, 3, 6]
      const Rm = pickStep(rng, rmLo, rmHi, 10)
      const Rp = roundTo(Rm * (rLo + (rHi - rLo) * rng.next()), 5)
      const Ag = rng.int(agLo, agHi)
      spec = { cls, E, yield: { kind: 'stetig', Rp }, Rm, Ag, A: Ag + rng.int(aLo, aHi), fracture: roundTo(Rm * (0.72 + 0.15 * rng.next()), 10) }
    }
    // gültig und mit Lupe und allen Stellen zu zeichnen (sehr selten liegt die Kurve zu tief über dem Kasten)
    if (validSpec(spec) && tensileLayout(spec, { lupe: true, points: pointsOf(spec), regions: false, parallel: false, springBack: false })) return spec
  }
  throw new Error(`Keine Kennwerte für ${cls}`)
}
