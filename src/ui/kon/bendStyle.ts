import { K } from './shapes.tsx'

// Strich und Farbe von Blech in allen Bildern zum Biegen
export const EDGE = { stroke: K.line, strokeWidth: 1.4, strokeLinejoin: 'round' as const }
export const SHEET = { fill: K.metal, ...EDGE }
export const TEXT = 'fill-zinc-800'
