import { K } from './shapes.tsx'

// Strich und Farbe von Blech in allen Bildern zum Biegen
export const EDGE = { stroke: K.line, strokeWidth: 1.4, strokeLinejoin: 'round' as const }
export const SHEET = { fill: K.metal, ...EDGE }
export const TEXT = 'fill-zinc-800'

// Schweißteile und Lötverbindungen (Schritt 6): Bauteil, Naht, Lot
export const PART = SHEET
export const WELD = { fill: K.weld, stroke: K.line, strokeWidth: 1, strokeLinejoin: 'round' as const }
export const SOLDER = { fill: K.solder, stroke: K.line, strokeWidth: 0.8, strokeLinejoin: 'round' as const }
