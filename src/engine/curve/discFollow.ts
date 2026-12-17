import type { DCurv, DInfl, XVal } from './discCurv.ts'
import { xv, yv } from './discCurv.ts'
import type { LimV } from './discEdges.ts'
import { type DFn, type XPoint, qeLatex, xEq, xLatex } from './discFns.ts'
import { type DRange, rangeOf } from './discRange.ts'
import {
  type CPart,
  type Ext,
  type Mono,
  curvPartsOf,
  curvText,
  curvVariants,
  extremaOf,
  extremaText,
  extremaVariants,
  inflText,
  monoOf,
  monoText,
  monoWrongs,
  pairContent,
  pairVariants,
  piecesOf,
} from './discTasks.ts'
import type { EVal } from './tangentFns.ts'

// Folgefehler der Klausuraufgabe „Kurvendiskussion“ (M13 Schritt 8b-3, mathExam/curveDiscussion.ts, docs/PLAN-M13.md
// „Klausuraufgabe Kurvendiskussion: so gebaut“): die Werte jeder Antwort einer Frage der Tätigkeit (Grenzwerte, Monotonie, Extrema,
// Krümmung) und was aus einer (auch falschen) Antwort folgt: Hoch-, Tief- und Sattelpunkte aus der eigenen Monotonie, Wendepunkte aus
// der eigenen Krümmung, globale Extrema und Wertemenge aus den eigenen Grenzwerten und Extrema. Höhen nur, wo sie ohne neue Rechnung
// feststehen (an den Stellen mit f' = 0 und f'' = 0 aus der Aufgabe, an Nullstellen); sonst kein Folgefehler (null).

// Antwort, die aus einer eigenen früheren Antwort folgt, mit Rechenweg
export type OwnAnswer = { readonly content: string; readonly how: string }
export type OwnExtrema = OwnAnswer & { readonly exts: readonly Ext[] }

export type DiscFollow = {
  // Antwort zu „Grenzwerte an den Rändern“ → Grenzwerte links und rechts
  readonly edges: ReadonlyMap<string, readonly [LimV, LimV]>
  // Antwort zu „Monotonie“ → Hoch-, Tief- und Sattelpunkte, die dazu passen (null: Höhe nicht ohne neue Rechnung bekannt)
  readonly extremaOfMono: ReadonlyMap<string, OwnExtrema | null>
  // Antwort zu „Extrema“ → ihre Punkte (richtig, typische Fehler und die aus einer eigenen Monotonie)
  readonly extrema: ReadonlyMap<string, readonly Ext[]>
  // Antwort zu „Krümmung“ → Wendepunkte, die dazu passen (null: Höhe nicht bekannt)
  readonly inflOfCurv: ReadonlyMap<string, OwnAnswer | null>
}

// Höhe an einer Stelle, wenn sie ohne neue Rechnung feststeht: Stelle mit f' = 0 oder Nullstelle
function heightAt(fn: DFn, x: XPoint): EVal | null {
  const c = fn.crit.find((k) => xEq(k.x, x))
  if (c) return c.y
  return fn.zeros?.some((z) => xEq(z.x, x)) ? [] : null
}
const sameVal = (a: XVal, b: XVal) => a.latex === b.latex && Math.abs(a.num - b.num) <= 1e-9 * Math.max(1, Math.abs(a.num))
function heightAtVal(fn: DFn, c: DCurv, x: XVal): XVal | null {
  const z = c.zeros.find((p) => sameVal(p.x, x))
  if (z) return z.y
  const k = fn.crit.find((p) => sameVal(xv(p.x), x))
  if (k) return yv(k.y)
  return fn.zeros?.some((p) => sameVal(xv(p.x), x)) ? { latex: '0', num: 0 } : null
}

// Hoch-, Tief- und Sattelpunkte, die zu einer Monotonie passen: an jeder Stelle mit f' = 0 der Wechsel der Richtung
export function extremaOfMono(fn: DFn, m: Mono): OwnExtrema | null {
  const exts: Ext[] = []
  const lines: string[] = []
  for (const [i, cut] of m.cuts.entries()) {
    if (cut.kind !== 'crit') continue
    const y = heightAt(fn, cut.x)
    if (y === null) return null
    const [l, r] = [m.dirs[i], m.dirs[i + 1]]
    const art = l === r ? 'sattel' : l > 0 ? 'hoch' : 'tief'
    exts.push({ x: cut.x, art, y })
    const X = xLatex(cut.x)
    lines.push(
      art === 'sattel'
        ? `Bei $x = ${X}$ bleibt die Richtung gleich: kein Extremum.`
        : `Bei $x = ${X}$ wechselt $f$ von ${l > 0 ? 'steigend nach fallend: Hochpunkt' : 'fallend nach steigend: Tiefpunkt'}, Höhe $f\\left(${X}\\right) = ${qeLatex(y)}$.`,
    )
  }
  const content = extremaText(exts)
  return { content, exts, how: lines.length > 0 ? `Mit deiner Monotonie: ${lines.join(' ')}` : 'Mit deiner Monotonie wechselt die Richtung nirgends: keine Extrema.' }
}

// Wendepunkte, die zu einer Krümmung passen: an jeder Grenze im Inneren von D_f, an der die Krümmung wechselt (nicht an der Lücke)
export function inflOfParts(fn: DFn, c: DCurv, ps: readonly CPart[]): OwnAnswer | null {
  const pts: DInfl[] = []
  const lines: string[] = []
  for (let i = 0; i + 1 < ps.length; i++) {
    const [a, b] = [ps[i], ps[i + 1]]
    if (!a.hi || !a.hiClosed || a.dir === b.dir) continue
    const y = heightAtVal(fn, c, a.hi)
    if (!y) return null
    pts.push({ x: a.hi, y })
    lines.push(`Bei $x = ${a.hi.latex}$ wechselt die Krümmung: Wendepunkt, Höhe $f\\left(${a.hi.latex}\\right) = ${y.latex}$.`)
  }
  return { content: inflText(pts), how: lines.length > 0 ? `Mit deiner Krümmung: ${lines.join(' ')}` : 'Mit deiner Krümmung wechselt sie nirgends: keine Wendepunkte.' }
}

// Wertemenge und globale Extrema mit eigenen Grenzwerten und eigenen Hoch- und Tiefpunkten (null: nicht zu schreiben, ohne Hoch- oder
// Tiefpunkt oder bei einer Lücke in D_f)
export function rangeWith(fn: DFn, [left, right]: readonly [LimV, LimV], exts: readonly Ext[]): DRange | null {
  if (fn.domain === 'pos1') return null
  const e = fn.edges
  return rangeOf({ ...fn, edges: { ...e, left: { ...e.left, value: left }, right: { ...e.right, value: right } }, crit: exts.map((x) => ({ x: x.x, order: 1, art: x.art, y: x.y })) })
}

const setOnce = <K, V>(map: Map<K, V>, key: K, value: V) => {
  if (!map.has(key)) map.set(key, value)
}

export function discFollow(fn: DFn): DiscFollow {
  const e = fn.edges
  const edges = new Map<string, readonly [LimV, LimV]>()
  for (const v of [{ value: [e.left.value, e.right.value] as const }, ...pairVariants(e)]) setOnce(edges, pairContent(e, v.value), v.value)
  const m = monoOf(fn)
  const ofMono = new Map<string, OwnExtrema | null>()
  for (const mono of [m, ...monoWrongs(fn, m).map((w) => w.mono)]) setOnce(ofMono, monoText(piecesOf(mono), fn.domain), extremaOfMono(fn, mono))
  const extrema = new Map<string, readonly Ext[]>()
  setOnce(extrema, extremaText(extremaOf(fn)), extremaOf(fn))
  for (const v of extremaVariants(fn)) setOnce(extrema, v.content, v.exts)
  for (const own of ofMono.values()) if (own) setOnce(extrema, own.content, own.exts)
  const ofCurv = new Map<string, OwnAnswer | null>()
  if (fn.curv) {
    const ps = curvPartsOf(fn, fn.curv)
    for (const parts of [ps, ...curvVariants(fn, fn.curv, ps).map((v) => v.parts)]) setOnce(ofCurv, curvText(parts), inflOfParts(fn, fn.curv, parts))
  }
  return { edges, extremaOfMono: ofMono, extrema, inflOfCurv: ofCurv }
}
