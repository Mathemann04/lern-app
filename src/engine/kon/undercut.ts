import type { Pt } from './sandCasting.ts'

// Wellenabsatz im Schnitt (M15 Schritt 3b, Vorlesung FGK-V 213–222): Die fertige Mantelfläche liegt auf y = 0 (links, z < 0), die fertige
// Schulter auf z = 0 (nach oben, y > 0); die Ecke ist der Ursprung. Der Werkstoff liegt unter dem Mantel und rechts der Schulter. Maße in
// Vielfachen der Zeichnung, nicht nach Tabelle. Aus derselben Kontur rechnen Bild und Urteil: Läuft die Schleifscheibe frei, liegt das
// Gegenstück an, wie scharf ist der Übergang?

export type CornerForm = 'scharf' | 'rund' | 'E' | 'F'
export const CORNER_FORMS: readonly CornerForm[] = ['scharf', 'rund', 'E', 'F']
export const CORNER_NAME: Readonly<Record<CornerForm, string>> = { scharf: 'Scharfe Ecke', rund: 'Große Rundung', E: 'Freistich Form E', F: 'Freistich Form F' }
// Welche Flächen werden geschliffen?
export type Faces = 'mantel' | 'beide'

export const FILLET = 9
const RELIEF = { width: 21, depth: 4, r: 5.5, slope: Math.tan((15 * Math.PI) / 180), back: 3.5, height: 15 }
// Fase am Gegenstück und Rundung der Kante der Schleifscheibe
export const RING_CHAMFER = 4
export const WHEEL_EDGE = 3

const arc = (cx: number, cy: number, r: number, from: number, to: number, steps = 12): Pt[] =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / steps) * Math.PI) / 180
    return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) }
  })

// Kontur von links (Mantel) nach oben (Schulter); x = z (längs), y nach außen
export function cornerContour(form: CornerForm, left: number, top: number): Pt[] {
  const start = { x: -left, y: 0 }
  const end = { x: 0, y: top }
  const { width, depth, r, slope, back, height } = RELIEF
  if (form === 'scharf') return [start, { x: 0, y: 0 }, end]
  if (form === 'rund') return [start, ...arc(-FILLET, FILLET, FILLET, -90, 0), end]
  const ramp = { x: -width, y: 0 }
  const foot = -width + depth / slope
  // E schneidet nur in den Mantel, F auch in die Schulter
  if (form === 'E') return [start, ramp, { x: Math.min(-r, foot), y: -depth }, ...arc(-r, -depth + r, r, -90, 0), end]
  return [start, ramp, { x: Math.min(back - r, foot), y: -depth }, ...arc(back - r, -depth + r, r, -90, 0), { x: 0, y: height }, end]
}

const between = (points: readonly Pt[]): Pt[] => points.slice(1).flatMap((b, i) => Array.from({ length: 24 }, (_, k) => ({ x: points[i].x + ((b.x - points[i].x) * k) / 24, y: points[i].y + ((b.y - points[i].y) * k) / 24 })))
const dense = (form: CornerForm) => between(cornerContour(form, 40, 40))
const DENSE: Readonly<Record<CornerForm, readonly Pt[]>> = { scharf: dense('scharf'), rund: dense('rund'), E: dense('E'), F: dense('F') }

// Die Kante einer Schleifscheibe ist nie ganz scharf: Vor der Ecke muss der Werkstoff schon fehlen, sonst bleibt dort ein Rest stehen.
// Wird nur der Mantel geschliffen, hält die Scheibe etwas Abstand zur Schulter.
export function wheelRunsFree(form: CornerForm, faces: Faces): boolean {
  const gap = faces === 'mantel' ? 1 : 0
  const inEdge = (v: number) => v > gap + 0.01 && v < gap + WHEEL_EDGE
  const mantel = DENSE[form].filter((p) => inEdge(-p.x) && p.y < 20).every((p) => p.y < -0.01)
  const face = DENSE[form].filter((p) => inEdge(p.y) && p.x > -20).every((p) => p.x > 0.01)
  return mantel && (faces === 'mantel' || face)
}
// Spalt zwischen Gegenstück und Schulter: So weit steht der Werkstoff in den Platz des aufgeschobenen Rings (mit kleiner Fase)
export const ringGap = (form: CornerForm): number => Math.round(Math.max(0, ...DENSE[form].filter((p) => p.y > 1e-9).map((p) => -p.x - Math.max(0, RING_CHAMFER - p.y))) * 10) / 10
// Kerbwirkung: Ein scharfer Übergang erhöht die Spannung in der Ecke stark, eine Rundung mindert sie
export const isSharp = (form: CornerForm) => form === 'scharf'
// passt die Eckform zu dem, was geschliffen wird? F ginge auch, wenn nur der Mantel geschliffen wird, schneidet dann aber unnötig in die Schulter
export const bestForm = (faces: Faces): CornerForm => (faces === 'mantel' ? 'E' : 'F')
