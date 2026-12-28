import type { ReactNode } from 'react'
import type { Process, ProcessId } from '../../engine/kon/processes.ts'
import { Arrow, Ladle } from './parts.tsx'
import { K, useSand } from './shapes.tsx'

// Prinzipbilder der Gießverfahren (M15 Schritt 1a, engine/kon/processes.ts, seen): selbst entworfen, im Schnitt, ohne Beschriftung.
// Gemeinsame Sprache: Schmelze orange, Formen aus Metall grau, Sand gelblich, Modell aus Wachs grün, Pfeile zeigen, was sich bewegt.

export function ProcessView({ process, label }: { process: Process; label?: string }) {
  const sand = useSand()
  const draw = DRAW[process.id]
  if (!draw) return null
  return (
    <svg viewBox="0 0 200 140" className="block h-auto w-full" role="img" aria-label={label ?? process.seen ?? ''} data-process={process.id}>
      {sand.defs}
      {draw(sand.fill)}
    </svg>
  )
}

const LINE = { stroke: K.line, strokeWidth: 1, strokeLinejoin: 'round' as const }

// Metallform in zwei Hälften mit Hohlraum (Becher mit Boden); links und rechts der Trennfuge bei x
const Die = ({ x, top, height, half }: { x: number; top: number; height: number; half: number }) => (
  <g fill={K.metal} {...LINE}>
    <rect x={x - half} y={top} width={half} height={height} />
    <rect x={x} y={top} width={half} height={height} />
  </g>
)

const Flame = ({ x, y }: { x: number; y: number }) => (
  <path d={`M${x} ${y}c-5 -5 -1.5 -8 0 -13c1.5 5 5 8 0 13z`} fill={K.melt} />
)

const DRAW: Partial<Record<ProcessId, (sand: string) => ReactNode>> = {
  // beheizte Modellplatte, darauf eine dünne Schale aus Sand; rechts zwei Schalen zusammengeklappt
  maske: (sand) => (
    <>
      <path d="M10 100V92H28V74L34 58H60L66 74V92H86V100Z" transform="translate(0 -12)" fill={sand} {...LINE} strokeWidth={0.9} />
      <path d="M10 96V88H33V67L38 54H56L61 67V88H86V96Z" fill={K.metal} {...LINE} />
      {[22, 38, 54, 70].map((x) => (
        <Flame key={x} x={x} y={117} />
      ))}
      <Arrow from={{ x: 94, y: 80 }} to={{ x: 114, y: 80 }} width={2.4} head={7} />
      {/* zwei Schalen an ihren flachen Rändern zusammengesetzt: überall gleich dünn, oben der Einguss */}
      <g transform="translate(154 80)" {...LINE} strokeWidth={0.9}>
        <path d="M0 -44H-6V-31L-31 -24V24L-6 31V44H0Z" fill={sand} />
        <path d="M0 -44H6V-31L31 -24V24L6 31V44H0Z" fill={sand} />
        <path d="M-6 -44H6L4 -24.5L25 -19V19L0 25.5L-25 19V-19L-4 -24.5Z" fill={K.air} />
        <path d="M0 -50V50" stroke={K.line} strokeWidth={1} strokeDasharray="4 2.5" fill="none" />
      </g>
    </>
  ),
  // Traube aus Wachsteilen in einer Schale, unten läuft das Wachs heraus
  feinguss: () => (
    <>
      <path
        d="M93 8H107V24H146V50H107V60H146V86H107V104L112 114H88L93 104V86H54V60H93V50H54V24H93Z"
        fill={K.shell}
        stroke={K.shell}
        strokeWidth={13}
        strokeLinejoin="round"
      />
      <g fill={K.wax} {...LINE}>
        <path d="M95 10H105V33H112V30H142V44H112V40H105V69H112V66H142V80H112V76H105V104L110 117H90L95 104V76H88V80H58V66H88V69H95V40H88V44H58V30H88V33H95Z" />
      </g>
      <g fill={K.wax}>
        {[
          [96, 125],
          [103, 128],
          [99, 135],
        ].map(([x, y]) => (
          <path key={y} d={`M${x} ${y - 5}c-3.4 4.5 -2.6 7 0 7s3.4 -2.5 0 -7z`} {...LINE} strokeWidth={0.7} />
        ))}
      </g>
      <Flame x={166} y={60} />
      <Flame x={166} y={98} />
      <Flame x={34} y={60} />
      <Flame x={34} y={98} />
    </>
  ),
  // Schaummodell im Sand, von oben Schmelze, Gas steigt auf
  vollform: (sand) => (
    <>
      <rect x={24} y={36} width={152} height={92} fill={sand} />
      <path d="M24 36V128H176V36" stroke={K.box} strokeWidth={5} fill="none" strokeLinejoin="round" />
      <path d="M52 36H64V66H150V108H128V88H76V108H52Z" fill={K.foam} {...LINE} />
      <g fill={K.box} opacity={0.7}>
        {BUBBLES.map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={1.5} />
        ))}
      </g>
      {/* links schon Schmelze an der Stelle des Schaums */}
      <path d="M52 36H64V66H88Q93 77 87 88H76V108H52Z" fill={K.melt} {...LINE} />
      <Ladle x={57} y={18} drop={16} />
      {[100, 114, 128].map((x, i) => (
        <path key={x} d={`M${x} ${60 - i * 3}q-4 -6 0 -12t0 -12t0 -9`} stroke={K.gas} strokeWidth={2.2} strokeLinecap="round" fill="none" />
      ))}
    </>
  ),
  // Pfanne gießt in eine zweiteilige Metallform
  kokille: () => (
    <>
      <Die x={104} top={40} height={86} half={48} />
      <path d="M90 40H118L111 52V62H128V112H80V62H97V52Z" fill={K.melt} {...LINE} />
      <path d="M104 40V126" stroke={K.line} strokeWidth={1.2} strokeDasharray="4 2.5" />
      <g fill={K.box}>
        <rect x={42} y={78} width={14} height={9} rx={2} />
        <rect x={152} y={78} width={14} height={9} rx={2} />
      </g>
      <Ladle x={103} y={19} drop={19} />
    </>
  ),
  // Behälter mit Schmelze unter der Form, Gas drückt, Steigrohr
  niederdruck: () => (
    <>
      <Die x={100} top={6} height={50} half={44} />
      <path d="M95 56V44H74V18H126V44H105V56Z" fill={K.melt} {...LINE} />
      <path d="M100 6V44" stroke={K.line} strokeWidth={1.2} strokeDasharray="4 2.5" />
      <path d="M36 62H164V126a8 8 0 0 1 -8 8H44a8 8 0 0 1 -8 -8Z" fill={K.air} stroke={K.box} strokeWidth={5} strokeLinejoin="round" />
      <path d="M39 98H161V126a5 5 0 0 1 -5 5H44a5 5 0 0 1 -5 -5Z" fill={K.melt} />
      <path d="M92 56H95V122H92ZM105 56H108V122H105Z" fill={K.box} />
      <rect x={95} y={55} width={10} height={67} fill={K.melt} />
      <rect x={30} y={56} width={140} height={6} rx={1} fill={K.box} />
      <rect x={95} y={55} width={10} height={8} fill={K.melt} />
      <Arrow from={{ x: 100, y: 112 }} to={{ x: 100, y: 72 }} color={K.line} width={1.6} head={5} />
      {[56, 74, 126, 144].map((x) => (
        <Arrow key={x} from={{ x, y: 72 }} to={{ x, y: 93 }} color={K.gas} width={2.4} head={7} />
      ))}
      <Arrow from={{ x: 6, y: 78 }} to={{ x: 34, y: 78 }} color={K.gas} width={3} head={8} />
    </>
  ),
  // Kolben im beheizten Tiegel, gebogener Kanal in die Form
  warmkammer: () => (
    <>
      <path d="M14 58V104a8 8 0 0 0 8 8H98a8 8 0 0 0 8 -8V58" fill={K.melt} stroke="none" />
      <path d="M14 46V104a8 8 0 0 0 8 8H98a8 8 0 0 0 8 -8V46" fill="none" stroke={K.box} strokeWidth={5} strokeLinejoin="round" />
      {/* Gießkammer mit Kanal nach rechts oben */}
      <path d="M36 40H62V84H80V40Q80 30 90 30H132V42H96Q92 42 92 46V96H36Z" fill={K.metal} {...LINE} />
      <path d="M42 62H56V90H86V44Q86 36 94 36H132" stroke={K.melt} strokeWidth={6} fill="none" strokeLinejoin="round" />
      <rect x={42} y={62} width={14} height={30} fill={K.melt} />
      <path d="M42 66V56H46.5V8H51.5V56H56V66Z" fill={K.line} />
      <Arrow from={{ x: 28, y: 12 }} to={{ x: 28, y: 36 }} width={2.6} head={8} />
      <rect x={132} y={10} width={26} height={78} fill={K.metal} {...LINE} />
      <rect x={158} y={10} width={26} height={78} fill={K.metal} {...LINE} />
      <path d="M132 33H146V18H166V28H172V68H166V80H146V39H132Z" fill={K.melt} {...LINE} />
      <path d="M158 10V88" stroke={K.line} strokeWidth={1.2} strokeDasharray="4 2.5" />
      {[34, 60, 86].map((x) => (
        <Flame key={x} x={x} y={132} />
      ))}
    </>
  ),
  // liegendes Rohr, von oben mit der Kelle gefüllt, Kolben schiebt seitlich in die Form
  kaltkammer: () => (
    <>
      <path d="M36 74H124V80H36ZM36 98H124V104H36Z" fill={K.metal} {...LINE} />
      <path d="M52 73H72V81H52Z" fill={K.air} />
      <rect x={42} y={82.5} width={82} height={15.5} fill={K.melt} />
      <path d="M30 81H42V97H30V92.5H4V85.5H30Z" fill={K.line} />
      <Arrow from={{ x: 6, y: 112 }} to={{ x: 34, y: 112 }} width={2.6} head={8} />
      <rect x={124} y={26} width={28} height={92} fill={K.metal} {...LINE} />
      <rect x={152} y={26} width={28} height={92} fill={K.metal} {...LINE} />
      <path d="M124 81H140V36H160V46H168V76H160V97H124Z" fill={K.melt} {...LINE} />
      <path d="M152 26V118" stroke={K.line} strokeWidth={1.2} strokeDasharray="4 2.5" />
      <Ladle x={61} y={40} drop={40} />
    </>
  ),
  // drehende runde Form auf Rollen, Schmelze als Ring
  schleuder: () => (
    <>
      <circle cx={100} cy={62} r={48} fill={K.metal} {...LINE} />
      <circle cx={100} cy={62} r={37} fill={K.melt} {...LINE} />
      <circle cx={100} cy={62} r={25} fill={K.air} {...LINE} />
      <path d="M88 57A13 13 0 1 1 90 71" stroke={K.line} strokeWidth={2.4} strokeLinecap="round" fill="none" />
      <path d="M83.5 67.5l9.5 -1l-4 8.6z" fill={K.line} />
      {[60, 140].map((x) => (
        <g key={x}>
          <circle cx={x} cy={113} r={14} fill={K.box} />
          <circle cx={x} cy={113} r={4} fill={K.air} />
        </g>
      ))}
      <rect x={34} y={128} width={132} height={6} rx={1.5} fill={K.table} />
      {[0, 90, 180, 270].map((a) => (
        <g key={a} transform={`rotate(${a + 45} 100 62)`}>
          <Arrow from={{ x: 127, y: 62 }} to={{ x: 136.5, y: 62 }} width={1.6} head={4.5} />
        </g>
      ))}
    </>
  ),
  // unten offene, gekühlte Form; Rollen ziehen den Strang
  strang: () => (
    <>
      <path d="M58 6H142L132 28H68Z" fill={K.box} />
      <path d="M63 8H137L129 26H71Z" fill={K.melt} />
      <path d="M96 26H104V42H96Z" fill={K.melt} />
      <path d="M80 38H120V72Q114 90 100 98Q86 90 80 72Z" fill={K.melt} />
      <path d="M80 60V136H120V60Q115 88 100 99Q85 88 80 60Z" fill={K.metal} {...LINE} />
      <path d="M62 34H80V74H62ZM120 34H138V74H120Z" fill={K.box} {...LINE} />
      <g fill={K.gas}>
        {[42, 54, 66].map((y) => (
          <g key={y}>
            <circle cx={71} cy={y} r={3.2} />
            <circle cx={129} cy={y} r={3.2} />
          </g>
        ))}
      </g>
      {[92, 118].map((y) => (
        <g key={y}>
          <circle cx={69} cy={y} r={10.5} fill={K.box} />
          <circle cx={131} cy={y} r={10.5} fill={K.box} />
          <circle cx={69} cy={y} r={3} fill={K.air} />
          <circle cx={131} cy={y} r={3} fill={K.air} />
        </g>
      ))}
      <Arrow from={{ x: 160, y: 92 }} to={{ x: 160, y: 128 }} width={3} head={9} />
    </>
  ),
}

// Bläschen im Schaummodell (rechts neben der Schmelze)
const BUBBLES: readonly (readonly [number, number])[] = [
  [100, 72], [110, 79], [120, 71], [130, 80], [140, 73], [146, 84], [102, 83], [120, 84], [134, 92], [144, 96], [133, 103], [145, 104],
]
