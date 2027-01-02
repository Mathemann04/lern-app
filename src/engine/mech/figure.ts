import { ratToNumber } from '../rational.ts'
import type { StaticsMistake } from './mistake.ts'
import { type Beam, type Reactions, lineResultant, unknownNames } from './model.ts'
import type { PlanarFigure } from './planarFigure.ts'
import type { ThingFigure } from './thingFigure.ts'
import type { JointFigure, TrussFigure } from './trussFigure.ts'

// Bild eines Tragwerks (M11): reine Daten, aus denen ui/draw/StaticsFigure.tsx zeichnet. Längen in m wie in der Aufgabe;
// Beschriftungen als LaTeX. Lager wie im Skript (docs/MECHANIK.md): Festlager direkt auf der Schraffur, Loslager mit
// Strich und Spalt, Einspannung als Wand mit Schraffur. Im Freikörperbild (reactions) sind die Lager entfernt und durch
// die Lagerkräfte in positiver Achsrichtung ersetzt.

export type FigureSupport =
  | { readonly kind: 'fest' | 'los'; readonly x: number }
  | { readonly kind: 'einspannung'; readonly x: number; readonly side: 'left' | 'right' }

export type FigureLoad =
  | { readonly kind: 'force'; readonly x: number; readonly fx: number; readonly fy: number; readonly label: string; readonly slope?: { readonly h: number; readonly v: number } }
  | { readonly kind: 'moment'; readonly x: number; readonly ccw: boolean; readonly label: string }
  | { readonly kind: 'line'; readonly x1: number; readonly x2: number; readonly q1: number; readonly q2: number; readonly label: string }

// Lagerkraft im Freikörperbild: Richtung x, y oder Moment, Name (in positiver Richtung angenommen). Mit value (Spielwiese,
// Schritt 1b-3) steht der Pfeil in seiner wirklichen Richtung und maßstäblich (BeamFigure.forceScale), bei null ohne Pfeil.
export type FigureReaction = { readonly x: number; readonly dir: 'x' | 'y' | 'm'; readonly label: string; readonly value?: number }

// Ersatzkraft einer Streckenlast (Spielwiese): gestrichelt nach unten, Betrag in kN
export type FigureResultant = { readonly x: number; readonly force: number; readonly label: string }

// Waagrechter Balken (Stufen 1 bis 3); ab Stufe 4 ein ebenes Tragwerk (planarFigure.ts)
export type BeamFigure = {
  readonly kind?: 'beam'
  readonly beam: { readonly x1: number; readonly x2: number }
  readonly supports: readonly FigureSupport[]
  readonly loads: readonly FigureLoad[]
  readonly points: readonly { readonly x: number; readonly name: string }[]
  // Stellen der Maßkette (aufsteigend), Abstände in m; leer: ohne Maßkette (Freikörperbild der Spielwiese)
  readonly dims: readonly number[]
  readonly reactions?: readonly FigureReaction[]
  // nur im Freikörperbild: typischer Fehler zum Einblenden (Schritt 1b-2b, mistake.ts)
  readonly mistake?: StaticsMistake
  // Spielwiese (Schritt 1b-3, playground.ts): das Teil zum Verschieben (Nummer in loads bzw. supports), in der Farbe der
  // Tätigkeit
  readonly move?: { readonly kind: 'load' | 'support'; readonly index: number }
  // Spielwiese: Kräfte maßstäblich, Pfeillänge = Betrag (kN) mal forceScale mal die größte Pfeillänge; Momente der Lager
  // ebenso mit momentScale (kN·m) als Größe des Bogens
  readonly forceScale?: number
  readonly momentScale?: number
  readonly resultants?: readonly FigureResultant[]
}

const n = ratToNumber

// seit Schritt 2d-1 auch ein echtes Ding (thingFigure.ts, „Vom echten Ding zum Modell“)
export type StaticsFigure = BeamFigure | PlanarFigure | ThingFigure | TrussFigure | JointFigure

export function beamFigure(beam: Beam, reactions?: Reactions): BeamFigure {
  const s = beam.supports
  const loads: FigureLoad[] = beam.loads.map((l) => {
    if (l.kind === 'force') return { kind: 'force', x: n(l.x), fx: n(l.fx), fy: n(l.fy), label: l.name, slope: l.slope ? { h: l.slope.h, v: l.slope.v } : undefined }
    if (l.kind === 'moment') return { kind: 'moment', x: n(l.x), ccw: l.m.n > 0n, label: l.name }
    const q = n(l.q0)
    return { kind: 'line', x1: n(l.x1), x2: n(l.x2), q1: l.shape === 'rise' ? 0 : q, q2: l.shape === 'fall' ? 0 : q, label: l.name }
  })
  const supports: FigureSupport[] =
    s.kind === 'festlos'
      ? [
          { kind: 'fest', x: n(s.fest.x) },
          { kind: 'los', x: n(s.los.x) },
        ]
      : [{ kind: 'einspannung', x: n(s.x), side: n(s.x) === 0 ? 'left' : 'right' }]
  const points = s.kind === 'festlos' ? [s.fest, s.los] : [{ name: s.name, x: s.x }, s.free]
  const xs = new Set<number>([0, n(beam.length), ...points.map((p) => n(p.x))])
  for (const l of beam.loads) {
    if (l.kind === 'line') {
      xs.add(n(l.x1))
      xs.add(n(l.x2))
    } else xs.add(n(l.x))
  }
  const fig: BeamFigure = {
    beam: { x1: 0, x2: n(beam.length) },
    supports: reactions ? [] : supports,
    loads,
    points: points.map((p) => ({ x: n(p.x), name: p.name })),
    dims: [...xs].sort((a, b) => a - b),
  }
  if (!reactions) return fig
  // nur die Namen: Die Werte stehen direkt darüber im Ergebnis, im Bild würden sie sich mit den Lasten überlappen
  const names = unknownNames(s)
  const list: FigureReaction[] =
    reactions.kind === 'festlos' && s.kind === 'festlos'
      ? [
          { x: n(s.fest.x), dir: 'x', label: names.x },
          { x: n(s.fest.x), dir: 'y', label: names.y },
          { x: n(s.los.x), dir: 'y', label: `F_${s.los.name}` },
        ]
      : reactions.kind === 'einspannung' && s.kind === 'einspannung'
        ? [
            { x: n(s.x), dir: 'x', label: names.x },
            { x: n(s.x), dir: 'y', label: names.y },
            { x: n(s.x), dir: 'm', label: `M_${s.name}` },
          ]
        : []
  return { ...fig, reactions: list }
}

// Ersatzkraft einer Streckenlast als Zahl (für Tests der Bilder)
export const resultantAt = (beam: Beam, i: number) => {
  const l = beam.loads[i]
  return l.kind === 'line' ? lineResultant(l) : null
}
