// Erstarren und Speisen (M15 Schritt 1b): ein Gussteil aus nebeneinanderliegenden Abschnitten verschiedener Dicke, dazu Speiser. Dünne
// Abschnitte erstarren zuerst (Erstarrungszeit wächst mit dem Quadrat der Dicke). Ein Lunker entsteht an jeder dicken Stelle, die beim
// Erstarren keinen offenen Weg mehr zum Speiser hat (Vorlesung UF 8, FGK 103, 107: Querschnitte zum Speiser hin wachsen lassen). Das
// Bild und alle Antworten rechnen aus denselben Abschnitten.

export type Block = { readonly width: number; readonly height: number }
export type Casting = { readonly id: string; readonly name: string; readonly the: string; readonly blocks: readonly Block[] }
const b = (width: number, height: number): Block => ({ width, height })
// Maße in Einheiten des Bilds; benachbarte Dicken unterscheiden sich deutlich
const SHAPES: readonly Casting[] = [
  { id: 'platte', name: 'Platte mit Nabe', the: 'die Platte', blocks: [b(84, 22), b(56, 54), b(84, 22)] },
  { id: 'hebel', name: 'Hebel mit zwei Augen', the: 'der Hebel', blocks: [b(56, 40), b(96, 20), b(66, 58)] },
  { id: 'fuss', name: 'Lagerbock', the: 'der Lagerbock', blocks: [b(62, 58), b(72, 34), b(78, 18)] },
  { id: 'leiste', name: 'Leiste mit Auge', the: 'die Leiste', blocks: [b(60, 18), b(52, 36), b(60, 18), b(52, 56)] },
  { id: 'gabel', name: 'Gabelstück', the: 'das Gabelstück', blocks: [b(54, 52), b(56, 20), b(48, 38), b(56, 20)] },
  { id: 'deckel', name: 'Deckel mit Rand', the: 'der Deckel', blocks: [b(50, 46), b(116, 18), b(54, 36)] },
]
// jedes Teil auch spiegelverkehrt (Id mit „-r“): dieselbe Überlegung, ein anderes Bild
export const CASTINGS: readonly Casting[] = SHAPES.flatMap((c) => [c, ...(c.id === 'platte' ? [] : [{ ...c, id: `${c.id}-r`, blocks: [...c.blocks].reverse() }])])
export const castingById = (id: string) => CASTINGS.find((c) => c.id === id)

// Dicke des Speisers: immer deutlich dicker als das Teil, damit er zuletzt fest wird; ein zu dünner erstarrt vor den dicken Stellen
export const RISER = { wide: 70, thin: 16 } as const
export type Riser = { readonly at: number; readonly thin?: boolean }

// Dicke Stelle: kein Nachbar ist dicker
export const hotSpots = (c: Casting): number[] => c.blocks.map((_, i) => i).filter((i) => [i - 1, i + 1].every((j) => (c.blocks[j]?.height ?? 0) < c.blocks[i].height))
// Offener Weg von Abschnitt i zu einem Speiser: Die Dicke nimmt bis dorthin nie ab, und der Speiser ist dicker als die Stelle darunter
export const isFed = (c: Casting, i: number, risers: readonly Riser[]): boolean =>
  risers.some((r) => {
    if ((r.thin ? RISER.thin : RISER.wide) <= c.blocks[r.at].height) return false
    const step = Math.sign(r.at - i)
    for (let j = i; j !== r.at; j += step) if (c.blocks[j + step].height < c.blocks[j].height) return false
    return true
  })
// Abschnitte mit Lunker
export const cavities = (c: Casting, risers: readonly Riser[]): number[] => hotSpots(c).filter((i) => !isFed(c, i, risers))
export const thickest = (c: Casting) => c.blocks.reduce((best, x, i) => (x.height > c.blocks[best].height ? i : best), 0)

// ---------------------------------------------------------------- Bild

export const FEED_VIEW = { width: 330, height: 196, ground: 158, top: 20 } as const
export type Rect = { readonly x: number; readonly y: number; readonly w: number; readonly h: number }
export function blockRects(c: Casting): Rect[] {
  const total = c.blocks.reduce((sum, x) => sum + x.width, 0)
  let x = (FEED_VIEW.width - total) / 2
  return c.blocks.map((block) => {
    const rect = { x, y: FEED_VIEW.ground - block.height, w: block.width, h: block.height }
    x += block.width
    return rect
  })
}
// Speiser über der Mitte seines Abschnitts, oben offen; neben einem dickeren Nachbarn etwas schmaler, damit er ihn nicht berührt
export function riserRect(c: Casting, r: Riser): Rect {
  const block = blockRects(c)[r.at]
  const w = r.thin ? RISER.thin : hotSpots(c).includes(r.at) ? RISER.wide : Math.min(RISER.wide, block.w - 6)
  return { x: block.x + (block.w - w) / 2, y: FEED_VIEW.top, w, h: block.y - FEED_VIEW.top }
}

// ---------------------------------------------------------------- Erstarren über der Zeit

// Abstand jedes Bildpunkts zum Sand: Dort wird es fest, sobald die Schale diese Dicke erreicht. Der Speiser ist oben offen und
// abgedeckt, von dort kühlt er nicht.
export type SolidField = { readonly width: number; readonly height: number; readonly depth: Float32Array; readonly max: number }
export function solidField(s: FeedingScene): SolidField {
  const [width, height] = [FEED_VIEW.width, FEED_VIEW.ground + 1]
  const depth = new Float32Array(width * height)
  const fill = (r: Rect) => {
    for (let y = Math.max(0, Math.round(r.y)); y < Math.round(r.y + r.h); y++) for (let x = Math.round(r.x); x < Math.round(r.x + r.w); x++) depth[y * width + x] = 1e6
  }
  blockRects(s.casting).forEach(fill)
  // bis über den Bildrand hinaus gefüllt: Von oben kommt keine Kälte
  s.risers.forEach((r) => fill({ ...riserRect(s.casting, r), y: 0, h: riserRect(s.casting, r).h + FEED_VIEW.top }))
  // zwei Durchläufe: Schritte gerade 1, schräg √2, Springerzug √5
  const steps: readonly (readonly [number, number, number])[] = [[-1, 0, 1], [0, -1, 1], [-1, -1, Math.SQRT2], [1, -1, Math.SQRT2], [-2, -1, 2.236], [2, -1, 2.236], [-1, -2, 2.236], [1, -2, 2.236]]
  const sweep = (sign: 1 | -1) => {
    for (let k = 0; k < width * height; k++) {
      const at = sign === 1 ? k : width * height - 1 - k
      const [x, y] = [at % width, Math.floor(at / width)]
      for (const [dx, dy, cost] of steps) {
        const [a, b] = [x + sign * dx, y + sign * dy]
        if (a < 0 || a >= width || b < 0 || b >= height) continue
        depth[at] = Math.min(depth[at], depth[b * width + a] + cost)
      }
    }
  }
  sweep(1)
  sweep(-1)
  return { width, height, depth, max: depth.reduce((m, x) => Math.max(m, x), 0) }
}
// Dicke der Schale zur Zeit t (0 bis 1): wächst mit der Wurzel der Zeit; bei 1 ist auch der dickste Punkt fest
export const shellAt = (f: SolidField, t: number) => (f.max + 0.5) * Math.sqrt(Math.max(0, Math.min(1, t)))
// noch flüssige Flächen als Pfad aus Zeilen
export function liquidPath(f: SolidField, t: number): string {
  const shell = shellAt(f, t)
  let d = ''
  for (let y = FEED_VIEW.top; y < f.height; y++) {
    for (let x = 0; x < f.width; x++) {
      if (f.depth[y * f.width + x] <= shell) continue
      const from = x
      while (x < f.width && f.depth[y * f.width + x] > shell) x++
      d += `M${from} ${y}h${x - from}v1.2h${from - x}Z`
    }
  }
  return d
}
// größter Abstand zum Sand in einem Abschnitt: Dann ist er ganz fest
export function depthOfBlock(s: FeedingScene, f: SolidField, i: number): number {
  const r = blockRects(s.casting)[i]
  let max = 0
  for (let y = Math.round(r.y); y < r.y + r.h; y++) for (let x = Math.round(r.x); x < r.x + r.w; x++) max = Math.max(max, f.depth[y * f.width + x])
  return max
}
export const solidTime = (f: SolidField, depth: number) => Math.min(1, (depth / (f.max + 0.5)) ** 2)

// ---------------------------------------------------------------- Ids der Bilder

export type FeedingScene = { readonly casting: Casting; readonly risers: readonly Riser[] }
const riserCode = (r: Riser) => `${r.at + 1}${r.thin ? 'd' : ''}`
// „hebel,3“, „hebel,1d-3“, „hebel,0“ (ohne Speiser)
export const sceneCode = (s: FeedingScene) => `${s.casting.id},${s.risers.length > 0 ? s.risers.map(riserCode).join('-') : '0'}`
export function decodeScene(parts: readonly string[]): FeedingScene | null {
  const casting = castingById(parts[0] ?? '')
  if (!casting || !/^(0|[1-9]d?(-[1-9]d?)*)$/.test(parts[1] ?? '')) return null
  const risers = parts[1] === '0' ? [] : parts[1].split('-').map((x): Riser => ({ at: Number(x[0]) - 1, ...(x.endsWith('d') ? { thin: true } : {}) }))
  return risers.every((r) => r.at < casting.blocks.length) && new Set(risers.map((r) => r.at)).size === risers.length ? { casting, risers } : null
}
// Schnitt mit Nummern an allen Abschnitten und Speisern (n), mit Lunkern (l), als Film mit Regler (kon-erstarren)
export const castingNumbersId = (s: FeedingScene) => `kon-guss:${sceneCode(s)},n`
export const castingCavityId = (s: FeedingScene) => `kon-guss:${sceneCode(s)},l`
export const castingPlainId = (s: FeedingScene) => `kon-guss:${sceneCode(s)}`
export const castingPlayId = (s: FeedingScene) => `kon-erstarren:${sceneCode(s)}`
// Nummer im Bild: erst die Abschnitte, dann die Speiser
export const spotOfBlock = (i: number) => String(i + 1)
export const spotOfRiser = (s: FeedingScene, k: number) => String(s.casting.blocks.length + k + 1)
