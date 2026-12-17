import type { BarClass, PropertyFigure } from '../../engine/wk/propertyBars.ts'

// Bild „Kennwert-Balken“ (M5 Schritt 5a-1): Werkstoffe als waagrechte Balken einer Größe, größter Wert oben. Daten aus
// engine/wk/propertyBars.ts; hier wird nur gezeichnet (SVG, hell und dunkel über die Farben der App). Ohne Bewegung.

const W = 340
const ROW = 24
const TOP = 6
const RIGHT = 74
const NAME_SIZE = 11.5

// Breite eines Textes, geschätzt wie in WkFigure.tsx
function textWidth(text: string, size: number): number {
  let units = 0
  for (const ch of text) units += /[A-ZÄÖÜ]/.test(ch) ? 0.66 : /[ijlt.,:;'’ ]/.test(ch) ? 0.3 : /[mw]/.test(ch) ? 0.8 : 0.53
  return units * size
}

// Farbe je Werkstoffklasse: Metalle in der Farbe des Fachs, Stahl grau wie Eisen in der Dichte-Skala, Kunststoff, Keramik und
// Glas, Holz in den Farben der Bilder
const FILL: Readonly<Record<BarClass, { className?: string; fill?: string }>> = {
  metall: { className: 'fill-accent-600' },
  stahl: { className: 'fill-zinc-400' },
  kunststoff: { fill: 'var(--vec-c)' },
  keramik: { fill: 'var(--vec-a)' },
  glas: { fill: 'var(--vec-a)' },
  holz: { fill: 'var(--vec-b)' },
}

const tickText = (v: number) => String(Number(v.toPrecision(6))).replace('.', ',')

export function PropertyBarsView({ figure }: { figure: PropertyFigure }) {
  // fette Schrift ist breiter als die Schätzung, dazu Abstand zum Balken
  const nameW = Math.max(...figure.bars.map((b) => textWidth(b.name, NAME_SIZE))) * 1.15 + 14
  const x0 = Math.min(Math.max(nameW, 60), 140)
  const x1 = W - RIGHT
  const px = (v: number) => x0 + (v / figure.max) * (x1 - x0)
  // mit Wasser oben Platz für dessen Namen über den Balken (unten stünde er auf den Werten)
  const top = figure.water === null ? TOP : TOP + 14
  const axisY = top + figure.bars.length * ROW + 4
  const height = axisY + 38
  return (
    <svg viewBox={`0 0 ${W} ${height}`} role="img" aria-label={figure.description} className="mx-auto block h-auto w-full max-w-md" data-testid="property-bars" data-quantity={figure.quantity}>
      {/* Gitterlinien an den Strichen der Achse */}
      {figure.ticks.map((v) => (
        <line key={`g${v}`} x1={px(v)} x2={px(v)} y1={top} y2={axisY} stroke="var(--vec-grid)" strokeWidth={1} />
      ))}
      {figure.bars.map((b, i) => {
        const y = top + i * ROW
        const end = b.value === null ? x0 : px(b.value)
        const style = FILL[b.cls]
        return (
          <g key={b.id} data-bar={b.id} data-value={b.value ?? ''}>
            <text x={x0 - 8} y={y + ROW / 2 + 4} fontSize={NAME_SIZE} fontWeight={600} textAnchor="end" className="fill-zinc-800">
              {b.name}
            </text>
            {b.value !== null && <rect x={x0} y={y + 4} width={Math.max(end - x0, 1.5)} height={ROW - 8} rx={3} className={style.className} fill={style.fill} />}
            <text x={end + 6} y={y + ROW / 2 + 4} fontSize={11} className={b.value === null ? 'fill-zinc-500' : 'fill-zinc-700'} fontStyle={b.value === null ? 'italic' : undefined}>
              {b.text}
            </text>
          </g>
        )
      })}
      {/* Wasser zum Vergleich (nur Dichte) */}
      {figure.water !== null && (
        <g data-testid="property-water">
          <line x1={px(figure.water)} x2={px(figure.water)} y1={top - 14} y2={axisY} className="stroke-zinc-500" strokeWidth={1.5} strokeDasharray="4 3" />
          <text x={px(figure.water) + 4} y={top - 5} fontSize={10.5} className="fill-zinc-600">
            Wasser
          </text>
        </g>
      )}
      <line x1={x0} x2={x1} y1={axisY} y2={axisY} stroke="var(--vec-axis)" strokeWidth={2} strokeLinecap="round" />
      {figure.ticks.map((v) => (
        <g key={`t${v}`}>
          <line x1={px(v)} x2={px(v)} y1={axisY} y2={axisY + 5} stroke="var(--vec-axis)" strokeWidth={1.2} />
          <text x={px(v)} y={axisY + 17} fontSize={11} textAnchor="middle" className="fill-zinc-700">
            {tickText(v)}
          </text>
        </g>
      ))}
      <text x={x1} y={axisY + 33} fontSize={11} textAnchor="end" className="fill-zinc-600">
        {figure.unit}
      </text>
    </svg>
  )
}
