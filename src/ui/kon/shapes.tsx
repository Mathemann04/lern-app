import { useId } from 'react'
import { type Pt, type Workpiece, GATING, MOLD, halfOutline, riserFoot, riserX, runnerEnd } from '../../engine/kon/sandCasting.ts'

// Farben, Sandmuster und Umrisse für die Bilder in Konstruktion (M15 Schritt 1a); die Bausteine zum Zeichnen in parts.tsx.
// Koordinaten der Form aus der Engine (engine/kon/sandCasting.ts). Farben --kon-… in index.css (hell und dunkel).

export const K = {
  sand: 'var(--kon-sand)',
  grain: 'var(--kon-grain)',
  core: 'var(--kon-core)',
  model: 'var(--kon-model)',
  box: 'var(--kon-box)',
  metal: 'var(--kon-metal)',
  melt: 'var(--kon-melt)',
  wax: 'var(--kon-wax)',
  shell: 'var(--kon-shell)',
  gas: 'var(--kon-gas)',
  table: 'var(--kon-table)',
  line: 'var(--kon-line)',
  foam: 'var(--kon-foam)',
  air: 'var(--kon-air)',
  work: 'var(--kon-work)',
  wait: 'var(--kon-wait)',
  move: 'var(--kon-move)',
  ferrite: 'var(--kon-ferrite)',
  graphite: 'var(--kon-graphite)',
  a: 'var(--kon-a)',
  b: 'var(--kon-b)',
  c: 'var(--kon-c)',
  weld: 'var(--kon-weld)',
  solder: 'var(--kon-solder)',
} as const

export const pathOf = (points: readonly Pt[]) => `M${points.map((p) => `${round(p.x)} ${round(p.y)}`).join('L')}Z`
export const round = (x: number) => Math.round(x * 100) / 100

// Muster „Formsand“ (Körner); jedes Bild hat seines, weil Ids im Dokument eindeutig sein müssen
export function useSand() {
  const id = `sand-${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  const defs = (
    <defs>
      <pattern id={id} width="9" height="9" patternUnits="userSpaceOnUse">
        <rect width="9" height="9" fill={K.sand} />
        <circle cx="2" cy="2.2" r="0.75" fill={K.grain} />
        <circle cx="6.6" cy="4.6" r="0.6" fill={K.grain} />
        <circle cx="3.4" cy="7.2" r="0.65" fill={K.grain} />
      </pattern>
    </defs>
  )
  return { fill: `url(#${id})`, defs }
}

// Platte (Schritt 3a): halbe Breite des Gehäuses, das hinter der Platte hervorschaut, und Halbmesser einer gezeichneten Bohrung
export const CASE = 60
export const holeR = (d: number) => round(d * 0.66)

// Streifen der beschichteten Seite
export function useCoat() {
  const id = `coat-${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  const defs = (
    <defs>
      <pattern id={id} width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="9" height="9" fill={K.model} />
        <rect width="4.5" height="9" fill={K.wax} />
      </pattern>
    </defs>
  )
  return { fill: `url(#${id})`, defs }
}

// Streifen für das, was als Späne abfällt (Schritt 3b)
export function useChips() {
  const id = `chips-${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  const defs = (
    <defs>
      <pattern id={id} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="2.2" height="6" fill={K.wait} opacity="0.75" />
      </pattern>
    </defs>
  )
  return { fill: `url(#${id})`, defs }
}

// Umriss des Eingusses mit Lauf (im Oberkasten); rechnerisch wie in der Engine
export const spruePath = (): string => {
  const { sprueX: x, sprueTop: a, sprueBottom: b } = GATING
  return pathOf([
    { x: x - a, y: -MOLD.cope },
    { x: x + a, y: -MOLD.cope },
    { x: x + b, y: 0 },
    { x: x - b, y: 0 },
  ])
}
export const runnerPath = (w: Workpiece): string => {
  const left = GATING.sprueX - GATING.sprueBottom
  return `M${left} 0V${-GATING.runner}H${runnerEnd(w)}V0Z`
}
export const riserPath = (w: Workpiece): string => {
  const [x, r] = [riserX(w), GATING.riserHalf]
  return `M${x - r - 1} ${-MOLD.cope}H${x + r + 1}L${x + r} ${riserFoot(w)}H${x - r}Z`
}

// Halber Umriss des Hohlraums oben und unten zusammen, Kernmarken eingeschlossen
export const cavityPath = (w: Workpiece) => `${pathOf(halfOutline(w, 1))}${pathOf(halfOutline(w, -1))}`
