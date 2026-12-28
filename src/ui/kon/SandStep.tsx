import type { ReactNode } from 'react'
import { type SandStep, type Workpiece, GATING, MOLD, halfOutline, heightOf, riserFoot, riserX } from '../../engine/kon/sandCasting.ts'
import { Arrow, Core, FallingSand, Frame, Ladle, ModelHalf, Rods } from './parts.tsx'
import { K, cavityPath, pathOf, riserPath, runnerPath, spruePath, useSand } from './shapes.tsx'

// Die elf Bilder „Sandguss von Hand“ (M15 Schritt 1a, engine/kon/sandCasting.ts): alle aus demselben Werkstück gerechnet, im Schnitt,
// ohne Beschriftung (sonst wäre das Ordnen verraten). Ausschnitt 200 × 140.

const VIEW = { w: 200, h: 140 } as const

export function SandStepView({ w, step, label }: { w: Workpiece; step: SandStep; label?: string }) {
  const sand = useSand()
  return (
    <svg viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} className="block h-auto w-full" role="img" aria-label={label ?? step.seen} data-step={step.n}>
      {sand.defs}
      {DRAW[step.n - 1](w, sand.fill)}
    </svg>
  )
}

const Table = ({ y = 122 }: { y?: number }) => (
  <g fill={K.table}>
    <rect x={6} y={y} width={188} height={5} rx={1.5} />
    <rect x={18} y={y + 5} width={5} height={13} />
    <rect x={177} y={y + 5} width={5} height={13} />
  </g>
)

// Kernkasten: Block mit Aussparung in der Form des Kerns (Länge begrenzt), oben offen
function CoreBox({ w, x, y, scale, filled, sand }: { w: Workpiece; x: number; y: number; scale: number; filled: boolean; sand: string }) {
  const [r, h] = [w.core * scale, coreHeight(w) * scale]
  const wall = 7
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={`M${-r - wall} ${-h - 4}H${-r}V-6H${r}V${-h - 4}H${r + wall}V0H${-r - wall}Z`} fill={K.metal} stroke={K.line} strokeWidth={0.9} strokeLinejoin="round" />
      {filled && <rect x={-r + 0.5} y={-h * 0.72} width={2 * r - 1} height={h * 0.72 - 6.5} fill={sand} />}
    </g>
  )
}
const coreHeight = (w: Workpiece) => heightOf(w.lower) + heightOf(w.upper) + 2 * w.mark

const at = (x: number, y: number, s: number, children: ReactNode, turn = false) => <g transform={`translate(${x} ${y}) scale(${s}${turn ? ` ${-s}` : ''})`}>{children}</g>

// Kasten mit Sand um eine Modellhälfte; Teilungsebene bei y = 0, offen gezeigt (cut: Modell schon herausgezogen)
function OpenHalf({ w, side, sand, cut }: { w: Workpiece; side: 1 | -1; sand: string; cut: boolean }) {
  const [top, bottom] = side === 1 ? [0, MOLD.drag] : [-MOLD.cope, 0]
  return (
    <g>
      <rect x={0} y={top} width={MOLD.width} height={bottom - top} fill={sand} />
      {side === -1 && (
        <g fill={K.air} stroke={K.line} strokeWidth={0.7}>
          <path d={runnerPath(w)} />
          <path d={spruePath()} />
          <path d={riserPath(w)} />
        </g>
      )}
      <path d={pathOf(halfOutline(w, side))} fill={cut ? K.air : K.model} stroke={K.line} strokeWidth={0.9} strokeLinejoin="round" />
      <Frame top={top} bottom={bottom} />
    </g>
  )
}

// Beide Kästen aufeinander; melt: Hohlraum gefüllt
export function ClosedMold({ w, sand, melt = false, core = true }: { w: Workpiece; sand: string; melt?: boolean; core?: boolean }) {
  const fill = melt ? K.melt : K.air
  return (
    <g>
      <rect x={0} y={-MOLD.cope} width={MOLD.width} height={MOLD.cope + MOLD.drag} fill={sand} />
      <g fill={fill} stroke={K.line} strokeWidth={0.7} strokeLinejoin="round">
        <path d={spruePath()} />
        <path d={riserPath(w)} />
        <path d={cavityPath(w)} />
        <path d={runnerPath(w)} />
      </g>
      {/* Nähte innen im gleichen Ton überdecken: Einguss, Lauf, Speiser und Hohlraum hängen zusammen */}
      <g fill={fill}>
        <path d={`M${GATING.sprueX - GATING.sprueBottom + 0.4} ${-GATING.runner - 1}H${GATING.sprueX + GATING.sprueBottom - 0.4}V-0.4H${GATING.sprueX - GATING.sprueBottom + 0.4}Z`} />
        <rect x={MOLD.axis - w.upper[0].r - 0.8} y={-GATING.runner + 0.4} width={3.4} height={GATING.runner - 0.8} />
        <rect x={riserX(w) - GATING.riserHalf + 0.5} y={riserFoot(w) - 1} width={2 * GATING.riserHalf - 1} height={2.4} />
        <rect x={MOLD.axis - w.lower[0].r + 0.6} y={-0.8} width={2 * w.lower[0].r - 1.2} height={1.6} />
      </g>
      {core && <Core w={w} />}
      <Frame top={-MOLD.cope} bottom={-0.6} />
      <Frame top={0.6} bottom={MOLD.drag} />
      <path d={`M${-MOLD.wall} 0H${MOLD.axis - w.upper[0].r}M${MOLD.axis + w.upper[0].r} 0H${MOLD.width + MOLD.wall}`} stroke={K.line} strokeWidth={1} strokeDasharray="4 2.5" />
    </g>
  )
}

const DRAW: readonly ((w: Workpiece, sand: string) => ReactNode)[] = [
  // 1: Teile auf dem Tisch
  (w, sand) => (
    <>
      <Table />
      {/* untere Modellhälfte steht auf ihrer ebenen Seite, darüber versetzt die obere */}
      {at(4, 122, 0.8, <ModelHalf w={w} side={-1} />)}
      {at(4, 74, 0.8, <ModelHalf w={w} side={1} />, true)}
      <rect x={22} y={74} width={72} height={3} rx={1} fill={K.table} />
      <CoreBox w={w} x={124} y={122} scale={1} filled={false} sand={sand} />
      <g fill={K.model} stroke={K.line} strokeWidth={0.9} strokeLinejoin="round">
        <path d="M155 122l1.6-38h8l1.6 38z" />
        <path d="M174 122v-34h10v34z" />
      </g>
    </>
  ),
  // 2: Kern im Kernkasten, daneben der fertige
  (w, sand) => (
    <>
      <Table />
      <CoreBox w={w} x={66} y={122} scale={1.25} filled sand={sand} />
      <FallingSand x={66} y={24} depth={122 - coreHeight(w) * 1.25 * 0.72 - 26} spread={5} />
      <path d="M48 8h36l-13 15H61z" fill={K.box} />
      <g transform={`translate(${142 - MOLD.axis} ${122 - heightOf(w.lower) - w.mark})`}>
        <Core w={w} />
      </g>
    </>
  ),
  // 3: Modellhälfte im leeren Kasten auf der Platte
  (w) => (
    <>
      <Table y={112} />
      {at(40, 112, 1, <><ModelHalf w={w} side={1} /></>, true)}
      {at(40, 112, 1, <Frame top={-MOLD.cope} bottom={0} />)}
    </>
  ),
  // 4: Sand rieselt, Kasten halb voll
  (w, sand) => (
    <>
      <Table y={112} />
      <path d={`M40 112V93Q70 88 ${40 + MOLD.axis} 84T160 94V112Z`} fill={sand} />
      {at(40, 112, 1, <ModelHalf w={w} side={1} />, true)}
      {at(40, 112, 1, <Frame top={-MOLD.cope} bottom={0} />)}
      <path d="M52 10h44l-15 17H67z" fill={K.box} />
      <FallingSand x={74} y={28} depth={58} />
    </>
  ),
  // 5: Kasten voll, Stampfer und Abziehlatte
  (w, sand) => (
    <>
      <Table y={112} />
      <rect x={40} y={112 - MOLD.drag} width={MOLD.width} height={MOLD.drag} fill={sand} />
      {at(40, 112, 1, <ModelHalf w={w} side={1} />, true)}
      {at(40, 112, 1, <Frame top={-MOLD.cope} bottom={0} />)}
      <rect x={100} y={62.5} width={72} height={5} rx={1} fill={K.metal} stroke={K.line} strokeWidth={0.8} />
      <Arrow from={{ x: 122, y: 52 }} to={{ x: 158, y: 52 }} />
      <path d="M64 18h5v36h7v14H57V54h7z" fill={K.box} />
      <Arrow from={{ x: 48, y: 26 }} to={{ x: 48, y: 52 }} />
    </>
  ),
  // 6: gewendeter Unterkasten, leerer Oberkasten, obere Modellhälfte mit Stäben
  (w, sand) => (
    <>
      <Table />
      {at(40, 78, 1, <><OpenHalf w={w} side={1} sand={sand} cut={false} /><ModelHalf w={w} side={-1} /><Rods w={w} /><Frame top={-MOLD.cope} bottom={-0.6} /></>)}
    </>
  ),
  // 7: beide Kästen voll, Stäbe ragen heraus
  (w, sand) => (
    <>
      <Table />
      {at(40, 78, 1, <>
        <OpenHalf w={w} side={1} sand={sand} cut={false} />
        <rect x={0} y={-MOLD.cope} width={MOLD.width} height={MOLD.cope} fill={sand} />
        <ModelHalf w={w} side={-1} />
        <Rods w={w} out={12} />
        <Frame top={-MOLD.cope} bottom={-0.6} />
      </>)}
      <path d="M88 6h5v14h7v12H81V20h7z" fill={K.box} />
    </>
  ),
  // 8: Kästen offen nebeneinander, Modellhälften gehen nach oben
  (w, sand) => (
    <>
      <Table />
      {at(11, 91, 0.7, <OpenHalf w={w} side={1} sand={sand} cut />)}
      {at(105, 91, 0.7, <OpenHalf w={w} side={-1} sand={sand} cut />, true)}
      {at(11, 42, 0.7, <ModelHalf w={w} side={1} />)}
      {at(105, 42, 0.7, <ModelHalf w={w} side={-1} />, true)}
      {[11, 105].map((x) => (
        <Arrow key={x} from={{ x: x + 0.7 * MOLD.axis, y: 34 }} to={{ x: x + 0.7 * MOLD.axis, y: 12 }} width={2.4} head={7} />
      ))}
    </>
  ),
  // 9: dieselben Kästen, der Kern senkt sich
  (w, sand) => (
    <>
      <Table />
      {at(11, 91, 0.7, <OpenHalf w={w} side={1} sand={sand} cut />)}
      {at(105, 91, 0.7, <OpenHalf w={w} side={-1} sand={sand} cut />, true)}
      {at(11, 80 - 0.7 * (heightOf(w.lower) + w.mark), 0.7, <Core w={w} />)}
      <Arrow from={{ x: 11 + 0.7 * MOLD.axis + 24, y: 40 }} to={{ x: 11 + 0.7 * MOLD.axis + 24, y: 72 }} width={2.4} head={7} />
    </>
  ),
  // 10: geschlossene Form, leer
  (w, sand) => (
    <>
      <Table />
      {at(40, 78, 1, <ClosedMold w={w} sand={sand} />)}
    </>
  ),
  // 11: Gießen
  (w, sand) => (
    <>
      <Table />
      {at(40, 78, 1, <ClosedMold w={w} sand={sand} melt />)}
      <Ladle x={54} y={18} drop={16} />
    </>
  ),
]
