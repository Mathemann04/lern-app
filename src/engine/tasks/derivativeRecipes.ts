import { type Rng, createRng } from '../random/rng.ts'
import type { Level } from './taskNumber.ts'

// Baupläne der Aufgaben zum Ableiten mit Bausteinen (M13 Schritt 4a-1, docs/PLAN-M13.md): reine Daten ohne Engine, damit
// Seiten ohne Mathe-Engine wissen, welche Bausteine zusammen vorkommen (DERIVATIVE_PLAYABLE_COMBOS), und das Ziehen einer
// Nummer ohne Bauen der Aufgabe auskommt (derivativePlan). Gebaut werden die Aufgaben in derivativeKit.ts.
//
// Eine Aufgabe hat Funktionen (Gruppe „Funktionen“) und Regeln (Gruppe „Regeln“). Die Stufe sagt nur, wie verschachtelt sie
// ist (Tiefe = Zahl der Regeln Produkt, Quotient, Kette, logarithmisch, die ineinander stecken):
// 1 Einstieg: Tiefe höchstens 1, eine Funktion, eine Regel, in einer Kette innen nur ein linearer Term wie 3x − 1
// 2 Grundlagen: Tiefe höchstens 1, sonst (mehrere Funktionen, innen eine Funktion)
// 3 Kombiniert: Tiefe 2 · 4 Klausur: Tiefe 3 · 5 Profi: Tiefe 4
// Faktor- und Summenregel und lineare Terme sind Handwerkszeug, kein Baustein.

export type DerivFnBlock = 'potenzen' | 'exp' | 'log' | 'winkel' | 'arkus' | 'hyperbel'
export type DerivRuleBlock = 'produkt' | 'quotient' | 'kette' | 'logarithmisch' | 'implizit' | 'zweite'
export type DerivBlock = DerivFnBlock | DerivRuleBlock

export const DERIV_FN_BLOCKS: readonly DerivFnBlock[] = ['potenzen', 'exp', 'log', 'winkel', 'arkus', 'hyperbel']
export const DERIV_RULE_BLOCKS: readonly DerivRuleBlock[] = ['produkt', 'quotient', 'kette', 'logarithmisch', 'implizit', 'zweite']
export const DERIV_BLOCK_IDS: readonly DerivBlock[] = [...DERIV_FN_BLOCKS, ...DERIV_RULE_BLOCKS]

export type DerivRecipe = {
  // fest (steht nicht in der Nummer, nur in Tests und Erklärungen)
  readonly id: string
  readonly level: Level
  // erlaubte Funktionen je Rolle (Rolle 1, 2, … im Bauplan); eine Aufgabe füllt jede Rolle mit einer anderen Funktion
  readonly roles: readonly (readonly DerivFnBlock[])[]
  // Regeln jeder Aufgabe dieses Bauplans
  readonly rules: readonly DerivRuleBlock[]
  // Funktionen, die immer dazukommen (z. B. Potenzen beim Polynom im Inneren)
  readonly plus?: readonly DerivFnBlock[]
  // Rollen, die als außen und innen direkt ineinander stecken (Kette): Dort sind e^{ln …}, sin(arcsin …) und arcsin(sin …)
  // verboten (CHAIN_FORBIDDEN), denn sie vereinfachen sich zu fast nichts
  readonly links?: readonly (readonly [number, number])[]
  // weitere verbotene Paare (außen, innen) nur in diesem Bauplan
  readonly avoid?: ReadonlyArray<readonly [DerivFnBlock, DerivFnBlock]>
}

// außen, innen; dazu Paare, die in Unterlagen nicht vorkommen und deren Werte riesig werden oder wild schwingen
// (e^{\sinh x}, \sinh(e^x), \sin(\cosh x), \cosh(\sin x))
export const CHAIN_FORBIDDEN: ReadonlyArray<readonly [DerivFnBlock, DerivFnBlock]> = [
  ['exp', 'log'],
  ['winkel', 'arkus'],
  ['arkus', 'winkel'],
  ['exp', 'hyperbel'],
  ['hyperbel', 'exp'],
  ['winkel', 'hyperbel'],
  ['hyperbel', 'winkel'],
  // \arctan(\sinh x), \tanh(\arctan x), \cosh(\ln x): kommen in MB1 nicht vor (und \cosh(\ln x) ist nur (x + 1/x)/2)
  ['arkus', 'hyperbel'],
  ['hyperbel', 'arkus'],
  ['hyperbel', 'log'],
]

const ALL = DERIV_FN_BLOCKS
// Funktionen, deren erste Ableitung ohne neue Regel und ohne neue Funktion auskommt (für die zweite Ableitung in Stufe 1)
const PLAIN_TWICE: readonly DerivFnBlock[] = ['potenzen', 'exp', 'winkel', 'hyperbel']
const PRODUCT_TWICE: readonly DerivFnBlock[] = ['exp', 'winkel', 'hyperbel']

type Link = readonly [number, number]
const r = (
  id: string,
  level: Level,
  roles: readonly (readonly DerivFnBlock[])[],
  rules: readonly DerivRuleBlock[],
  plus?: readonly DerivFnBlock[] | null,
  links?: readonly Link[],
  avoid?: ReadonlyArray<readonly [DerivFnBlock, DerivFnBlock]>,
): DerivRecipe => ({
  id,
  level,
  roles,
  rules,
  ...(plus ? { plus } : {}),
  ...(links ? { links } : {}),
  ...(avoid ? { avoid } : {}),
})

// Nur hinten anhängen oder innerhalb einer Stufe ergänzen: Die Reihenfolge bestimmt mit, welche Aufgabe eine Nummer baut.
export const DERIV_RECIPES: readonly DerivRecipe[] = [
  // Stufe 1: eine Funktion, eine Regel
  r('l1-summe', 1, [ALL], []),
  r('l1-kette', 1, [ALL], ['kette']),
  r('l1-produkt', 1, [ALL], ['produkt']),
  r('l1-quotient', 1, [ALL], ['quotient']),
  r('l1-logarithmisch', 1, [], ['logarithmisch']),
  r('l1-logarithmisch-f', 1, [ALL], ['logarithmisch']),
  r('l1-implizit', 1, [ALL], ['implizit']),
  r('l1-zweite', 1, [PLAIN_TWICE], ['zweite']),
  // Stufe 2: eine Regel, mehrere Funktionen oder eine Funktion in einer anderen
  r('l2-summe', 2, [ALL, ALL], []),
  r('l2-summe3', 2, [ALL, ALL, ALL], []),
  r('l2-produkt', 2, [ALL, ALL], ['produkt']),
  r('l2-quotient', 2, [ALL, ALL], ['quotient']),
  r('l2-kette', 2, [ALL, ALL], ['kette'], null, [[0, 1]]),
  r('l2-kette-selbst', 2, [['potenzen', 'log']], ['kette']),
  r('l2-logarithmisch', 2, [ALL, ALL], ['logarithmisch']),
  r('l2-implizit', 2, [ALL], ['implizit', 'produkt']),
  r('l2-implizit-2f', 2, [ALL, ALL], ['implizit']),
  r('l2-zweite-kette', 2, [PLAIN_TWICE], ['zweite', 'kette']),
  r('l2-zweite-produkt', 2, [PRODUCT_TWICE], ['zweite', 'produkt']),
  r('l2-zweite-2f', 2, [PLAIN_TWICE, PLAIN_TWICE], ['zweite']),
  r('l2-zweite-log', 2, [['log']], ['zweite'], ['potenzen']),
  r('l2-zweite-arkus', 2, [['arkus']], ['zweite', 'quotient'], ['potenzen']),
  // Stufe 3: zwei Regeln ineinander
  r('l3-produkt-kette', 3, [ALL, ALL], ['produkt', 'kette']),
  r('l3-produkt-kette-lin', 3, [ALL], ['produkt', 'kette']),
  r('l3-produkt-kette-poly', 3, [ALL], ['produkt', 'kette'], ['potenzen']),
  r('l3-quotient-kette', 3, [ALL, ALL], ['quotient', 'kette']),
  r('l3-quotient-kette-poly', 3, [ALL], ['quotient', 'kette'], ['potenzen']),
  r('l3-kette-kette', 3, [ALL, ALL], ['kette'], null, [[0, 1]]),
  r('l3-kette-kette-poly', 3, [ALL, ALL], ['kette'], ['potenzen'], [[0, 1]]),
  r('l3-kette-produkt', 3, [ALL, ALL], ['kette', 'produkt']),
  r('l3-kette-quotient', 3, [ALL], ['kette', 'quotient']),
  r('l3-produkt3', 3, [ALL, ALL, ALL], ['produkt']),
  r('l3-produkt3-lin', 3, [ALL, ALL], ['produkt']),
  r('l3-quotient-produkt', 3, [ALL, ALL], ['quotient', 'produkt']),
  r('l3-logarithmisch', 3, [ALL], ['logarithmisch', 'kette']),
  r('l3-implizit', 3, [ALL], ['implizit', 'kette', 'produkt']),
  r('l3-zweite', 3, [PRODUCT_TWICE], ['zweite', 'produkt', 'kette']),
  r('l3-zweite-poly', 3, [PRODUCT_TWICE], ['zweite', 'produkt', 'kette'], ['potenzen']),
  r('l3-zweite-2f', 3, [PRODUCT_TWICE, PRODUCT_TWICE], ['zweite', 'produkt', 'kette']),
  // Stufe 4: drei Regeln ineinander, wie in der Klausur
  r('l4-kette3', 4, [ALL, ALL, ALL], ['kette'], null, [[0, 1], [1, 2]]),
  r('l4-produkt-kette2', 4, [ALL, ALL, ALL], ['produkt', 'kette'], null, [[1, 2]]),
  r('l4-produkt-kette2-lin', 4, [ALL, ALL], ['produkt', 'kette'], null, [[0, 1]]),
  r('l4-quotient-kette2', 4, [ALL, ALL, ALL], ['quotient', 'kette'], null, [[1, 2]]),
  r('l4-quotient-kette2-lin', 4, [ALL, ALL], ['quotient', 'kette'], null, [[0, 1]]),
  r('l4-quotient-produkt-kette', 4, [ALL, ALL], ['quotient', 'produkt', 'kette'], ['potenzen']),
  r('l4-kette-produkt-kette', 4, [ALL, ALL], ['kette', 'produkt']),
  r('l4-logarithmisch', 4, [ALL, ALL], ['logarithmisch', 'kette'], null, [[0, 1]]),
  r('l4-logarithmisch-produkt', 4, [ALL, ALL], ['logarithmisch', 'produkt', 'kette'], null, [[0, 1]]),
  r('l4-implizit', 4, [ALL, ALL], ['implizit', 'kette', 'produkt'], null, [[1, 0]]),
  r('l4-zweite', 4, [PLAIN_TWICE, PLAIN_TWICE], ['zweite', 'produkt', 'kette'], null, [[0, 1]]),
  r('l4-zweite-poly', 4, [PRODUCT_TWICE, PRODUCT_TWICE], ['zweite', 'produkt', 'kette'], ['potenzen']),
  // Stufe 5: vier Regeln ineinander
  r('l5-kette4', 5, [ALL, ALL, ALL, ALL], ['kette'], null, [[0, 1], [1, 2], [2, 3]]),
  r('l5-produkt-kette3', 5, [ALL, ALL, ALL], ['produkt', 'kette'], null, [[0, 1], [1, 2]]),
  r('l5-produkt-kette3-f', 5, [ALL, ALL, ALL, ALL], ['produkt', 'kette'], null, [[1, 2], [2, 3]]),
  r('l5-quotient-kette3', 5, [ALL, ALL, ALL], ['quotient', 'kette'], null, [[0, 1], [1, 2]]),
  r('l5-kette-produkt-kette2', 5, [ALL, ALL, ALL], ['kette', 'produkt'], null, [[1, 2]]),
  r('l5-logarithmisch', 5, [ALL, ALL, ALL], ['logarithmisch', 'kette'], null, [[0, 1], [1, 2]]),
  r('l5-implizit', 5, [ALL, ALL], ['implizit', 'kette', 'produkt'], null, [[1, 0]]),
  // \sin(e^{x^2}) schwingt wild; mit Wurzel innen bräuchte die zweite Ableitung die Quotientenregel
  r('l5-zweite', 5, [PLAIN_TWICE, PLAIN_TWICE], ['zweite', 'produkt', 'kette'], ['potenzen'], [[0, 1]], [['winkel', 'exp']]),
]

export type DerivEntry = {
  readonly recipe: DerivRecipe
  // Funktion je Rolle
  readonly fill: readonly DerivFnBlock[]
  // alle Bausteine der Aufgabe, in der Reihenfolge von DERIV_BLOCK_IDS
  readonly combo: readonly DerivBlock[]
}

// Alle Belegungen der Rollen mit verschiedenen Funktionen
function fills(roles: readonly (readonly DerivFnBlock[])[], used: readonly DerivFnBlock[] = []): DerivFnBlock[][] {
  if (roles.length === 0) return [[]]
  const [first, ...rest] = roles
  return first.filter((b) => !used.includes(b)).flatMap((b) => fills(rest, [...used, b]).map((tail) => [b, ...tail]))
}

function comboOf(recipe: DerivRecipe, fill: readonly DerivFnBlock[]): DerivBlock[] {
  const set = new Set<DerivBlock>([...fill, ...(recipe.plus ?? []), ...recipe.rules])
  return DERIV_BLOCK_IDS.filter((b) => set.has(b))
}

const allowedLinks = (recipe: DerivRecipe, fill: readonly DerivFnBlock[]) =>
  (recipe.links ?? []).every(([outer, inner]) => ![...CHAIN_FORBIDDEN, ...(recipe.avoid ?? [])].some(([a, b]) => a === fill[outer] && b === fill[inner]))

const ENTRIES: ReadonlyMap<Level, readonly DerivEntry[]> = new Map(
  ([1, 2, 3, 4, 5] as const).map((level) => [
    level,
    DERIV_RECIPES.filter((recipe) => recipe.level === level).flatMap((recipe) =>
      fills(recipe.roles)
        .filter((fill) => allowedLinks(recipe, fill))
        .map((fill) => ({ recipe, fill, combo: comboOf(recipe, fill) })),
    ),
  ]),
)

export const derivEntries = (level: Level): readonly DerivEntry[] => ENTRIES.get(level)!

// Mengen von Bausteinen je Stufe, die zusammen in einer Aufgabe vorkommen (wie REARRANGE_PLAYABLE_COMBOS, „a+b“)
export const DERIVATIVE_PLAYABLE_COMBOS: Readonly<Record<Level, readonly string[]>> = Object.fromEntries(
  ([1, 2, 3, 4, 5] as const).map((level) => [level, [...new Set(derivEntries(level).map((e) => e.combo.join('+')))]]),
) as unknown as Record<Level, readonly string[]>

// Belegungen eines Bauplans, in denen der Baustein vorkommt
const entriesWith = (level: Level, main: DerivBlock) => derivEntries(level).filter((e) => e.combo.includes(main))

// Welcher Bauplan und welche Funktionen zu einer Nummer gehören, ohne die Aufgabe zu bauen: erst ein Bauplan, in dem der
// Hauptbaustein vorkommen kann (jeder gleich oft), dann eine Belegung mit ihm. Eigener Zufall, damit Änderungen beim Bauen
// die Bausteine einer Nummer nicht ändern.
export function derivativePlan(main: DerivBlock, level: Level, s: number): DerivEntry | null {
  const candidates = entriesWith(level, main)
  if (candidates.length === 0) return null
  const recipes = [...new Set(candidates.map((e) => e.recipe))]
  const rng: Rng = createRng(`ableiten-plan:${main}:${level}:${s}`)
  const recipe = rng.pick(recipes)
  return rng.pick(candidates.filter((e) => e.recipe === recipe))
}

// Bausteine, die in der Stufe zu dieser Auswahl als Hauptbaustein taugen: Es gibt eine Aufgabe mit ihm, deren Bausteine
// alle angekreuzt sind
export function derivativeMains(level: Level, parts?: ReadonlySet<string>): DerivBlock[] {
  return DERIV_BLOCK_IDS.filter((main) => (parts ? parts.has(main) : true) && entriesWith(level, main).some((e) => !parts || e.combo.every((b) => parts.has(b))))
}

// ------------------------------------------------------------------ Fallen wie in der Klausur (M13 Schritt 4a-2)
// Ab Stufe 3 bekommt ein fester Anteil der Nummern eine Falle, wie sie in jeder Klausur vorkommt: eine Konstante als
// Summand (ln 3, π², e^π, arctan √π: Ableitung 0) oder als Faktor (bleibt stehen), x^e bzw. x^π (Potenzregel) oder π^x,
// sin² x neben sin(x²), der Tangens (Ableitung 1 + tan², Klammer). Gewählt mit eigenem Zufall vor dem Bauen, damit Nummern
// ohne Falle ihre Aufgabe behalten. Nur bei Aufgaben „Leite ab“ (nicht implizit, nicht die zweite Ableitung).

export type DerivTrap = 'konstante' | 'faktor' | 'x-hoch-e' | 'quadrat' | 'tangens'
export const DERIV_TRAPS: readonly DerivTrap[] = ['konstante', 'faktor', 'x-hoch-e', 'quadrat', 'tangens']

// Anteil der Nummern mit Falle (Stufe 3 bis 5); in jeder Klausur ist etwa eine von drei Funktionen eine Falle
export const TRAP_SHARE = 0.35
// konstante Summanden kommen in jeder Klausur vor, darum am häufigsten
const TRAP_WEIGHT: Readonly<Record<DerivTrap, number>> = { konstante: 3, faktor: 2, 'x-hoch-e': 2, quadrat: 2, tangens: 1 }

// Fallen, die zu den Bausteinen passen (eine Falle bringt keinen neuen Baustein in die Aufgabe)
export function trapsFor(combo: readonly DerivBlock[]): DerivTrap[] {
  const has = (b: DerivBlock) => combo.includes(b)
  if (has('implizit') || has('zweite')) return []
  return DERIV_TRAPS.filter((t) => {
    switch (t) {
      case 'x-hoch-e':
        return has('potenzen') || has('exp')
      case 'quadrat':
        return has('kette') && has('potenzen') && (has('winkel') || has('hyperbel'))
      case 'tangens':
        return has('winkel')
      default:
        return true
    }
  })
}

export function derivativeTrap(entry: DerivEntry, main: DerivBlock, level: Level, s: number): DerivTrap | null {
  if (level < 3) return null
  const kinds = trapsFor(entry.combo)
  if (kinds.length === 0) return null
  const rng = createRng(`ableiten-falle:${main}:${level}:${s}`)
  if (!rng.chance(TRAP_SHARE)) return null
  const total = kinds.reduce((sum, k) => sum + TRAP_WEIGHT[k], 0)
  let r = rng.next() * total
  for (const k of kinds) {
    r -= TRAP_WEIGHT[k]
    if (r < 0) return k
  }
  return kinds[kinds.length - 1]
}

// ------------------------------------------------------------------ Vorher umformen (M13 Schritt 4a-3)
// Ab Stufe 3 bekommt ein fester Anteil der Nummern ohne Falle einen Summanden, den man vor dem Ableiten umformt: einen
// Logarithmus, den man mit den Logarithmengesetzen zerlegt (ln(x³e^{2x}) = 3 ln x + 2x), bzw. Wurzeln und Brüche, die man als
// Potenzen schreibt (\frac{4}{\sqrt{x}} = 4x^{-1/2}, Bruch mit einem Glied im Nenner aufteilen). Gewählt mit eigenem Zufall
// nach der Falle, damit Nummern mit Falle und Nummern ohne beides ihre Aufgabe behalten.

export type DerivPrepare = 'ln-zerlegen' | 'potenz-schreiben'
export const DERIV_PREPARES: readonly DerivPrepare[] = ['ln-zerlegen', 'potenz-schreiben']

// Anteil unter den Nummern ohne Falle (zusammen mit den Fallen hat gut jede zweite Aufgabe ab Stufe 3 etwas wie in der Klausur)
export const PREPARE_SHARE = 0.3

// Umformen bringt keinen neuen Baustein: Logarithmengesetze nur mit Logarithmus, Potenzen schreiben nur mit Potenzen
export function preparesFor(combo: readonly DerivBlock[]): DerivPrepare[] {
  const has = (b: DerivBlock) => combo.includes(b)
  if (has('implizit') || has('zweite')) return []
  return DERIV_PREPARES.filter((p) => (p === 'ln-zerlegen' ? has('log') : has('potenzen')))
}

export function derivativePrepare(entry: DerivEntry, main: DerivBlock, level: Level, s: number): DerivPrepare | null {
  if (level < 3 || derivativeTrap(entry, main, level, s)) return null
  const kinds = preparesFor(entry.combo)
  if (kinds.length === 0) return null
  const rng = createRng(`ableiten-umformen:${main}:${level}:${s}`)
  if (!rng.chance(PREPARE_SHARE)) return null
  return rng.pick(kinds)
}

// Gewicht eines Hauptbausteins beim Ziehen: logarithmisch, implizit und zweite Ableitung seltener, sonst kämen sie mit allen
// Bausteinen zu oft (sie stecken ohnehin auch in Aufgaben der Funktionen)
export const MAIN_WEIGHT: Readonly<Record<DerivBlock, number>> = {
  potenzen: 1,
  exp: 1,
  log: 1,
  winkel: 1,
  arkus: 1,
  hyperbel: 1,
  produkt: 1,
  quotient: 1,
  kette: 1,
  logarithmisch: 0.5,
  implizit: 0.5,
  zweite: 0.5,
}
