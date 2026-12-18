import { taskLatex } from '../fraction/task.ts'
import { FRACTION_BLOCKS } from './blocks.ts'
import { fractionTaskBlocks } from './fractionBlocks.ts'
import { FRACTION_COMBOS } from './fractionCombos.ts'
import { FRACTION_INDEX_CODES, FRACTION_INDEX_WIDTH } from './fractionIndex.ts'
import { generateFractionTask } from './fractionTerms.ts'
import { INDEX_ALPHABET } from './rearrangeIndexFormat.ts'
import { type Level, MAX_SEED, type TaskRef } from './taskNumber.ts'

// Neue Aufgabe von „Terme umformen“ zu angekreuzten Bausteinen (M13 Schritt 5c-1): aus dem Verzeichnis (fractionIndex.ts,
// erzeugt von scripts/fraction-index.ts) die Nummern, deren Bausteine alle angekreuzt sind. Die Aufgaben selbst kommen
// unverändert aus generateFractionTask; das Verzeichnis sagt nur, welche Nummer welche Bausteine hat.

const ALL_BLOCKS: ReadonlySet<string> = new Set(FRACTION_BLOCKS.map((block) => block.id))

// Stelle der Kombination (in FRACTION_COMBOS) je Nummer: Nummer n steht an Stelle n − 1
const decoded = new Map<Level, Uint16Array>()

function comboPositions(level: Level): Uint16Array {
  let positions = decoded.get(level)
  if (!positions) {
    const codes = FRACTION_INDEX_CODES[level]
    const width = FRACTION_INDEX_WIDTH[level]
    const base = INDEX_ALPHABET.length
    positions = new Uint16Array(codes.length / width)
    for (let i = 0; i < positions.length; i++) {
      const at = i * width
      positions[i] = width === 1 ? INDEX_ALPHABET.indexOf(codes[at]) : INDEX_ALPHABET.indexOf(codes[at]) * base + INDEX_ALPHABET.indexOf(codes[at + 1])
    }
    decoded.set(level, positions)
  }
  return positions
}

// Zahl der Nummern im Verzeichnis einer Stufe
export const fractionIndexSize = (level: Level) => comboPositions(level).length

// Bausteine der Aufgabe laut Verzeichnis; null, wenn die Nummer nicht darin steht
export function fractionIndexedBlocks(level: Level, seed: number): readonly string[] | null {
  const positions = comboPositions(level)
  if (!Number.isInteger(seed) || seed < 1 || seed > positions.length) return null
  return FRACTION_COMBOS[level][positions[seed - 1]].split('+')
}

// Nummern aus dem Verzeichnis, deren Bausteine alle in blocks stehen (je Auswahl zwischengespeichert)
export function fractionPool(level: Level, blocks: ReadonlySet<string>): readonly number[] {
  return fractionPoolOf(level, (combo) => combo.every((id) => blocks.has(id)))
}

// Nummern aus dem Verzeichnis, deren Bausteine zur Auswahl passen (fits; M14 Schritt 5a: ein Thema mit Handwerkszeug), je Muster
// der passenden Kombinationen zwischengespeichert
const pools = new Map<string, readonly number[]>()

export function fractionPoolOf(level: Level, fits: (blocks: readonly string[]) => boolean): readonly number[] {
  const allowed = FRACTION_COMBOS[level].map((combo) => fits(combo.split('+')))
  const key = `${level}:${allowed.map((a) => (a ? 1 : 0)).join('')}`
  let pool = pools.get(key)
  if (!pool) {
    const positions = comboPositions(level)
    const seeds: number[] = []
    for (let i = 0; i < positions.length; i++) if (allowed[positions[i]]) seeds.push(i + 1)
    pool = seeds
    pools.set(key, pool)
  }
  return pool
}

// Nummer einer neuen Aufgabe. Passt jede Kombination der Stufe zur Auswahl (etwa „Alle“), eine beliebige Nummer wie vor den
// Bausteinen, solange ihre Aufgabe wirklich nur angekreuzte Bausteine hat (seltene Kombinationen außerhalb des
// Verzeichnisses). Sonst eine Nummer aus dem Verzeichnis, deren Bausteine alle angekreuzt sind, jede gleich oft: So bleibt
// die Mischung der Vorlagen, wie sie für die Stufe abgestimmt ist (gleich oft je Baustein brächte die Vorlagen mit wenigen
// Formen, etwa Hyperbelfunktionen, viel zu oft). Gibt es zur Auswahl in der Stufe keine Aufgabe, eine beliebige Nummer (die
// Seiten sperren den Üben-Knopf vorher). fits (M14 Schritt 5a): statt „alle angekreuzt“ die Regel eines Themas mit Handwerkszeug
// (ui/catalog.ts, fitsSource).
export function nextFractionSeed(level: Level, blocks?: ReadonlySet<string>, random: () => number = Math.random, fits?: (blocks: readonly string[]) => boolean): number {
  const chosen = blocks ?? ALL_BLOCKS
  const fitting = fits ?? ((combo: readonly string[]) => combo.every((id) => chosen.has(id)))
  const anySeed = () => 1 + Math.floor(random() * MAX_SEED)
  if (FRACTION_COMBOS[level].every((combo) => fitting(combo.split('+')))) {
    for (let i = 0; i < 20; i++) {
      const seed = anySeed()
      if (fitting(fractionTaskBlocks(generateFractionTask({ level, seed })))) return seed
    }
  }
  const pool = fractionPoolOf(level, fitting)
  return pool.length === 0 ? anySeed() : pool[Math.floor(random() * pool.length)]
}

// Die Aufgabe als Formel, z. B. als Beispiel aus der Auswahl auf der Seite der Tätigkeit
export const fractionExampleLatex = (ref: TaskRef): string => taskLatex(generateFractionTask(ref).task)
