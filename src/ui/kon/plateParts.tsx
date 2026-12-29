import { type Hole, type Mark, type Pose, NOTCH as notch, PLATE_HALF, moved, onThread } from '../../engine/kon/assembly.ts'
import { CASE, K, holeR, round } from './shapes.tsx'

// Bausteine der Platte (M15 Schritt 3a): Umriss, Merkmal, Bund, Bohrungen, Gewinde im Gehäuse. Lagen und Bohrungen rechnet
// engine/kon/assembly.ts; dort zeigt y nach oben, im Bild nach unten. Gewinde sind gestrichelte Kreise, Bohrungen gefüllte. Von hinten
// gesehen ist der Pfeil gestrichelt, die beschichtete Seite trägt Streifen.

const H = PLATE_HALF

type Look = 'plain' | 'judged'
// Umriss mit Aussparung oben, wenn sie das Merkmal ist
const outline = (is: boolean, mark: Mark) => {
  if (is) {
    const edge = round(Math.sqrt(H * H - notch * notch))
    return mark === 'oben' ? `M${notch} ${-edge}A${H} ${H} 0 1 1 ${-notch} ${-edge}A${notch} ${notch} 0 0 0 ${notch} ${-edge}Z` : `M0 ${-H}A${H} ${H} 0 1 1 -0.01 ${-H}Z`
  }
  const top = mark === 'oben' ? `H${-notch}A${notch} ${notch} 0 0 0 ${notch} ${-H}H${H - 6}` : `H${H - 6}`
  return `M${6 - H} ${-H}${top}Q${H} ${-H} ${H} ${6 - H}V${H - 6}Q${H} ${H} ${H - 6} ${H}H${6 - H}Q${-H} ${H} ${-H} ${H - 6}V${6 - H}Q${-H} ${-H} ${6 - H} ${-H}Z`
}

// Platte in ihren eigenen Koordinaten; back: Wir sehen ihre Rückseite
export function Body({ round: isRound, mark, collar, back, holes, colorOf, coat }: { round: boolean; mark: Mark; collar: boolean; back: boolean; holes: readonly Hole[]; colorOf: (h: Hole) => 'open' | 'good' | 'bad'; coat: string }) {
  return (
    <g>
      <path d={outline(isRound, mark)} fill={mark === 'seite' && back ? coat : K.model} stroke={K.line} strokeWidth={1.6} strokeLinejoin="round" />
      {/* Bund: sitzt hinten, von vorn also verdeckt */}
      {collar && <circle r={15} fill={back ? K.metal : 'none'} stroke={K.line} strokeWidth={1.8} strokeDasharray={back ? undefined : '4 3'} />}
      {mark === 'pfeil' && (
        <g stroke={K.line} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth={back ? 3 : 4.4} strokeDasharray={back ? '3.6 5' : undefined}>
          <path d="M0 17V-15" />
          <path d="M-10 -5L0 -17L10 -5" />
        </g>
      )}
      {holes.map((h, i) => {
        const [x, y, r, state] = [round(h.x), round(-h.y), holeR(h.d), colorOf(h)]
        const c = round(r * 0.52)
        return (
          <g key={i} data-hole={state}>
            <circle cx={x} cy={y} r={r} fill={state === 'good' ? 'var(--kon-work)' : state === 'bad' ? 'var(--vec-bad)' : 'var(--surface)'} stroke={K.line} strokeWidth={1.3} />
            {state === 'bad' && <path d={`M${x - c} ${y - c}L${x + c} ${y + c}M${x + c} ${y - c}L${x - c} ${y + c}`} stroke="var(--on-accent)" strokeWidth={1.7} strokeLinecap="round" />}
          </g>
        )
      })}
    </g>
  )
}

function Threads({ holes }: { holes: readonly Hole[] }) {
  return holes.map((h, i) => <circle key={i} cx={round(h.x)} cy={round(-h.y)} r={round(holeR(h.d) + 3.2)} fill="none" stroke={K.line} strokeWidth={1.7} strokeDasharray="3 2.4" />)
}

const Case = () => <rect x={-CASE} y={-CASE} width={2 * CASE} height={2 * CASE} rx={5} fill={K.table} fillOpacity={0.55} />

// Platte in einer Lage vor dem Gehäuse; squeeze: Breite beim Wenden (−1 bis 1), extra: Winkel beim Drehen
type SceneProps = { holes: readonly Hole[]; pose: Pose; look: Look; isRound?: boolean; mark: Mark; collar?: boolean; threads?: boolean; squeeze?: number; extra?: number; coat: string }
export function Scene({ holes, pose, look, isRound = false, mark, collar = false, threads = true, squeeze = 1, extra = 0, coat }: SceneProps) {
  const colorOf = (h: Hole) => (look === 'plain' ? 'open' : onThread(moved(h, pose), holes) ? 'good' : 'bad')
  return (
    <g>
      <Case />
      <g transform={`scale(${round(squeeze)} 1) rotate(${round(-pose.turn - extra)}) scale(${pose.back ? -1 : 1} 1)`}>
        <Body round={isRound} mark={mark} collar={collar} back={pose.back} holes={holes} colorOf={colorOf} coat={coat} />
      </g>
      {threads && <Threads holes={holes} />}
    </g>
  )
}
