import type { Rng } from '../random/rng.ts'

// Messabweichungen (M10 Schritt 1b-2b, docs/PHYSIK.md „Zufällige oder systematische Abweichung?“ und „Gauß-Kurve lesen“):
// die Daten der Bilder „Zielscheibe“ und „Gauß-Kurve“ und die Anteile der Messwerte unter der Gauß-Kurve. Die Oberfläche
// (ui/phys/TargetFigure.tsx, ui/phys/GaussCurve.tsx) zeichnet nur, was hier steht.

// ---------------------------------------------------------------- Zielscheibe

// Streuung der Treffer um ihren eigenen Schwerpunkt (zufällige Abweichung) und Versatz des Schwerpunkts gegen die Mitte
// (systematische Abweichung)
export type Spread = 'klein' | 'gross'
export type TargetClass = { readonly spread: Spread; readonly offset: boolean }

export const TARGET_CLASSES: readonly TargetClass[] = [
  { spread: 'klein', offset: false },
  { spread: 'gross', offset: false },
  { spread: 'klein', offset: true },
  { spread: 'gross', offset: true },
]

export const classKey = (c: TargetClass) => `${c.spread}-${c.offset ? 'versatz' : 'mitte'}`
export const sameClass = (a: TargetClass, b: TargetClass) => a.spread === b.spread && a.offset === b.offset

export type Point = { readonly x: number; readonly y: number }

// Scheibe mit Radius 1 und der Mitte (wahrer Wert) im Ursprung, y nach oben
export type TargetFigure = {
  readonly hits: readonly Point[]
  // Schwerpunkt der Treffer (entspricht dem Mittelwert); als Kreuz erst nach der Antwort
  readonly center: Point
  readonly cls: TargetClass
  // Name unter der Scheibe, wenn mehrere zur Wahl stehen („Scheibe A“)
  readonly label?: string
  // ganzes Bild erst nach der Antwort (es verriete sie sonst)
  readonly after: boolean
  // Beschreibung für Vorlesehilfen vor und nach der Antwort (vorher ohne die Einordnung)
  readonly words: string
  readonly solvedWords: string
}

// Grenzen der Einordnung: Streuung als mittlerer Abstand der Treffer von ihrem Schwerpunkt (quadratisch gemittelt),
// Versatz als Abstand des Schwerpunkts von der Mitte
export const SPREAD_SMALL_MAX = 0.13
export const SPREAD_LARGE_MIN = 0.2
export const OFFSET_MIN = 0.36
export const CENTERED_MAX = 0.03

export function targetStats(hits: readonly Point[]): { center: Point; rms: number; offset: number } {
  const n = hits.length
  const center = { x: hits.reduce((a, p) => a + p.x, 0) / n, y: hits.reduce((a, p) => a + p.y, 0) / n }
  const rms = Math.sqrt(hits.reduce((a, p) => a + (p.x - center.x) ** 2 + (p.y - center.y) ** 2, 0) / n)
  return { center, rms, offset: Math.hypot(center.x, center.y) }
}

// Einordnung der Treffer nach den Grenzen oben; null, wenn sie dazwischen liegen (solche Bilder zeigt die App nie)
export function classOfHits(hits: readonly Point[]): TargetClass | null {
  const { rms, offset } = targetStats(hits)
  const spread: Spread | null = rms <= SPREAD_SMALL_MAX ? 'klein' : rms >= SPREAD_LARGE_MIN ? 'gross' : null
  const shifted = offset >= OFFSET_MIN ? true : offset <= CENTERED_MAX ? false : null
  return spread === null || shifted === null ? null : { spread, offset: shifted }
}

// Normalverteilte Zufallszahl (Box-Muller)
const normal = (rng: Rng) => Math.sqrt(-2 * Math.log(1 - rng.next())) * Math.cos(2 * Math.PI * rng.next())
const round3 = (x: number) => Math.round(x * 1000) / 1000

export const CLASS_WORDS: Readonly<Record<string, string>> = {
  'klein-mitte': 'Treffer eng beieinander um die Mitte',
  'gross-mitte': 'Treffer weit gestreut um die Mitte',
  'klein-versatz': 'Treffer eng beieinander, aber gemeinsam neben der Mitte',
  'gross-versatz': 'Treffer weit gestreut und gemeinsam neben der Mitte',
}

// Treffer einer Klasse ziehen: um den gewünschten Schwerpunkt normal gestreut, danach genau dorthin verschoben; null, wenn
// ein Treffer außerhalb der Scheibe läge oder die Einordnung nicht eindeutig ist (der Aufrufer zieht neu)
export function drawTarget(cls: TargetClass, rng: Rng, options: { label?: string; after?: boolean } = {}): TargetFigure | null {
  const n = rng.int(8, 11)
  const sd = cls.spread === 'klein' ? 0.065 : 0.18
  const angle = rng.next() * 2 * Math.PI
  const dist = cls.offset ? 0.42 + rng.next() * 0.12 : 0
  const goal = { x: dist * Math.cos(angle), y: dist * Math.sin(angle) }
  // zwei Treffer nicht zu sehr übereinander (man sähe einen weniger; ein Treffer hat im Bild den Radius 0,045): jeden neuen
  // Treffer so oft neu ziehen, bis er Abstand zu den bisherigen hat
  const gap = cls.spread === 'klein' ? 0.05 : 0.06
  const raw: Point[] = []
  for (let i = 0; i < n; i++) {
    let p: Point | null = null
    for (let t = 0; t < 30 && !p; t++) {
      const q = { x: normal(rng) * sd, y: normal(rng) * sd }
      if (raw.every((r) => Math.hypot(r.x - q.x, r.y - q.y) >= gap)) p = q
    }
    if (!p) return null
    raw.push(p)
  }
  const mx = raw.reduce((a, p) => a + p.x, 0) / n
  const my = raw.reduce((a, p) => a + p.y, 0) / n
  const hits = raw.map((p) => ({ x: round3(p.x - mx + goal.x), y: round3(p.y - my + goal.y) }))
  if (hits.some((p) => Math.hypot(p.x, p.y) > 0.92)) return null
  const found = classOfHits(hits)
  if (!found || !sameClass(found, cls)) return null
  const { center } = targetStats(hits)
  const name = options.label ? `Scheibe ${options.label}` : 'Zielscheibe'
  return {
    hits,
    center: { x: round3(center.x), y: round3(center.y) },
    cls,
    ...(options.label ? { label: options.label } : {}),
    after: options.after ?? false,
    // das Bild ist die Aufgabe: Vorlesehilfen bekommen dasselbe in Worten
    words: `${name} mit ${n} Treffern: ${CLASS_WORDS[classKey(cls)]}.`,
    solvedWords: `${name} mit ${n} Treffern: ${CLASS_WORDS[classKey(cls)]}.`,
  }
}

// ---------------------------------------------------------------- Anteile unter der Gauß-Kurve

// Streifen zwischen x̄ + kσ und x̄ + (k + 1)σ in Hundertstel Prozent, von links: unter x̄ − 3σ, −3σ bis −2σ, … , über
// x̄ + 3σ. Gewählt so, dass die Faustregel der Vorlesung genau herauskommt: x̄ ± σ 68 %, x̄ ± 2σ 95 %, x̄ ± 3σ 99,7 %
// (docs/ENTSCHEIDUNGEN.md, 19.11.2026).
export const STRIPS: readonly number[] = [15, 235, 1350, 3400, 3400, 1350, 235, 15]

// Grenze in Vielfachen von σ vom Mittelwert (−3 bis 3); null: kein Ende (bis ganz links bzw. ganz rechts)
export type Bound = number | null

// Anteil der Messwerte zwischen x̄ + lo·σ und x̄ + hi·σ in Hundertstel Prozent
export function shareOf(lo: Bound, hi: Bound): number {
  const from = lo === null ? 0 : lo + 4
  const to = hi === null ? 8 : hi + 4
  if (from < 0 || to > 8 || from >= to) throw new Error(`Kein Bereich ${lo} bis ${hi}`)
  return STRIPS.slice(from, to).reduce((a, b) => a + b, 0)
}

// innerhalb von x̄ ± kσ: 6800, 9500, 9970
export const insideShare = (k: number) => shareOf(-k, k)

// Hundertstel Prozent als Zahl mit Dezimalkomma: 1350 → „13{,}5“ (LaTeX) bzw. „13,5“ (Text)
function percentNumber(h: number, comma: string): string {
  const whole = Math.floor(h / 100)
  const frac = String(h % 100).padStart(2, '0').replace(/0+$/, '')
  return frac ? `${whole}${comma}${frac}` : String(whole)
}
export const percentLatex = (h: number) => `${percentNumber(h, '{,}')}\\,\\%`
export const percentText = (h: number) => `${percentNumber(h, ',')} %`

// ---------------------------------------------------------------- Bild „Gauß-Kurve“

export type GaussCurveData = {
  // Name im Bild („A“, „B“) bei mehreren Kurven
  readonly name?: string
  readonly mean: number
  readonly sigma: number
}

// Gauß-Kurven über der Achse der Messwerte (gleiche Fläche, also gleich viele Messwerte: Die breitere Kurve ist flacher).
// Bei einer Kurve: Striche bei x̄ + kσ mit Wert und Namen, eingefärbter Bereich, nach der Antwort die Anteile der Streifen.
export type GaussFigure = {
  readonly curves: readonly GaussCurveData[]
  // Ausschnitt der Achse
  readonly from: number
  readonly to: number
  // Striche mit Wert („0,48“) und, bei einer Kurve, Namen in σ („x̄ − σ“)
  readonly ticks: readonly { readonly at: number; readonly label: string; readonly name?: string }[]
  // eingefärbter Bereich unter der ersten Kurve (Grenzen in Werten, null = bis zum Rand); after: erst nach der Antwort
  readonly shade?: { readonly lo: number | null; readonly hi: number | null; readonly after: boolean }
  // Anteile der Streifen der ersten Kurve: erst nach der Antwort oder gleich
  readonly strips?: 'after' | 'always'
  // wahrer Wert als gestrichelte Linie
  readonly truth?: { readonly at: number; readonly label: string }
  // Beschriftung der Achse, z. B. „t in s“
  readonly axis: string
  readonly words: string
  readonly solvedWords: string
}

// Höhe einer Kurve an der Stelle x (gleiche Fläche für alle Kurven)
export const densityAt = (c: GaussCurveData, x: number) => Math.exp(-((x - c.mean) ** 2) / (2 * c.sigma ** 2)) / c.sigma

// alles sichtbar (Lernkarte)
export const gaussAllShown = (f: GaussFigure): GaussFigure => ({
  ...f,
  ...(f.shade ? { shade: { ...f.shade, after: false } } : {}),
  ...(f.strips ? { strips: 'always' as const } : {}),
  words: f.solvedWords,
})
