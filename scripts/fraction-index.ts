// Verzeichnis der Aufgaben von „Terme umformen“ nach Bausteinen (M13 Schritt 5c-1, wie scripts/rearrange-index.ts): für
// die Nummern 1 bis N jeder Stufe, welche Bausteine die Aufgabe hat. Damit findet die App zu jeder Auswahl sofort passende
// Aufgaben (auch seltene wie „nur Hyperbelfunktionen“), ohne viele Aufgaben zur Probe zu bauen.
// Aufruf nach jeder Änderung an Baukasten, Vorlagen, Bruch-Engine oder Bausteinen (fractionBlocks.ts):
//   node scripts/fraction-index.ts
// Dauert etwa zwei Minuten. Schreibt src/engine/tasks/fractionIndex.ts (Nummern, nur für die Engine) und
// src/engine/tasks/fractionCombos.ts (welche Bausteine zusammen vorkommen, für die Seiten ohne Engine).
// Der Test in fractionBlocks.test.ts prüft Stichproben und meldet, wenn das Verzeichnis veraltet ist.
import { writeFileSync } from 'node:fs'
import { fractionTaskBlocks } from '../src/engine/tasks/fractionBlocks.ts'
import { FRACTION_INDEX_LEVELS } from '../src/engine/tasks/fractionIndexFormat.ts'
import { generateFractionTask } from '../src/engine/tasks/fractionTerms.ts'
import { INDEX_ALPHABET } from '../src/engine/tasks/rearrangeIndexFormat.ts'

type Level = 1 | 2 | 3 | 4 | 5

const comboLines: string[] = []
const indexLines: string[] = []
const widthLines: string[] = []

for (const [levelText, size] of Object.entries(FRACTION_INDEX_LEVELS)) {
  const level = Number(levelText) as Level
  const keys: string[] = []
  const started = Date.now()
  for (let seed = 1; seed <= size; seed++) {
    keys.push(fractionTaskBlocks(generateFractionTask({ level, seed })).join('+'))
    if (seed % 1000 === 0) console.log(`Stufe ${level}: ${seed} von ${size} (${Math.round((Date.now() - started) / 1000)} s)`)
  }
  // Kombinationen nach Häufigkeit, bei Gleichstand alphabetisch (stabil bei erneutem Erzeugen)
  const counts = new Map<string, number>()
  for (const key of keys) counts.set(key, (counts.get(key) ?? 0) + 1)
  const combos = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([key]) => key)
  const width = combos.length <= INDEX_ALPHABET.length ? 1 : 2
  if (combos.length > INDEX_ALPHABET.length ** 2) throw new Error(`Stufe ${level}: zu viele Kombinationen`)
  const position = new Map(combos.map((key, i) => [key, i]))
  const code = (i: number) => (width === 1 ? INDEX_ALPHABET[i] : INDEX_ALPHABET[Math.floor(i / INDEX_ALPHABET.length)] + INDEX_ALPHABET[i % INDEX_ALPHABET.length])
  const codes = keys.map((key) => code(position.get(key)!)).join('')
  const chunks = codes.match(/.{1,100}/g) ?? []
  comboLines.push(`  ${level}: [\n${combos.map((key) => `    '${key}',`).join('\n')}\n  ],`)
  indexLines.push(`  ${level}: [\n${chunks.map((chunk) => `    '${chunk}',`).join('\n')}\n  ].join(''),`)
  widthLines.push(`  ${level}: ${width},`)
  console.log(`Stufe ${level}: ${combos.length} Kombinationen, ${Math.round((Date.now() - started) / 1000)} s`)
}

const header = '// Erzeugt von scripts/fraction-index.ts, nicht von Hand ändern.\n'

writeFileSync(
  'src/engine/tasks/fractionCombos.ts',
  `${header}// Terme umformen: welche Bausteine (Ids aus blocks.ts, mit + verbunden) zusammen in einer Aufgabe vorkommen, je Stufe,
// die häufigsten zuerst, gezählt unter den Nummern 1 bis N des Verzeichnisses (fractionIndex.ts). Reine Daten für die
// Seiten ohne Engine (Kästchen blass, Üben-Knopf gesperrt).

export const FRACTION_COMBOS: Readonly<Record<1 | 2 | 3 | 4 | 5, readonly string[]>> = {
${comboLines.join('\n')}
}
`,
)

writeFileSync(
  'src/engine/tasks/fractionIndex.ts',
  `${header}// Terme umformen: je Stufe für die Nummern 1 bis N, welche Kombination von Bausteinen die Aufgabe hat, als Stelle in
// FRACTION_COMBOS (fractionCombos.ts), geschrieben mit INDEX_ALPHABET in fester Breite (rearrangeIndexFormat.ts).

export const FRACTION_INDEX_WIDTH: Readonly<Record<1 | 2 | 3 | 4 | 5, number>> = {
${widthLines.join('\n')}
}

export const FRACTION_INDEX_CODES: Readonly<Record<1 | 2 | 3 | 4 | 5, string>> = {
${indexLines.join('\n')}
}
`,
)
console.log('Fertig.')
