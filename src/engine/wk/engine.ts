import { type Calc, type CalcGenerator, calcRegistry } from '../quiz/calc.ts'
import { decodeSeed } from '../quiz/numbers.ts'
import { type QuizCourseEngine, type QuizTopic, topicEngine } from '../quiz/topicEngine.ts'
import type { Explanation, Misconception, MisconceptionName, QuestionBank } from '../quiz/types.ts'
import { createRng } from '../random/rng.ts'
import type { Level } from '../tasks/taskNumber.ts'
import { EIGENSCHAFTEN_BANK } from './bank/eigenschaften.ts'
import { GRUPPEN_BANK } from './bank/gruppen.ts'
import { HEBEL_BANK } from './bank/hebel.ts'
import { ZUG_BANK } from './bank/zug.ts'
import { ZUSTAND_BANK } from './bank/zustand.ts'
import { GRUPPEN_GENERATORS } from './generators/gruppen.ts'
import { FESTIGKEIT_GENERATORS } from './generators/festigkeit.ts'
import { GEFUEGE_BILD_GENERATORS } from './generators/gefuegeBild.ts'
import { HEBEL_GENERATORS } from './generators/hebel.ts'
import { HEBEL_WEG_GENERATORS } from './generators/hebelWeg.ts'
import { PROZENT_GENERATORS } from './generators/prozent.ts'
import type { WkGenerator } from './generators/shared.ts'
import { ZUSTAND_GENERATORS } from './generators/zustand.ts'
import { ZUSTAND_TAP_GENERATORS } from './generators/zustandTippen.ts'
import { ZUSTAND_LABEL_GENERATORS } from './generators/zustandBeschriften.ts'
import { ZUG_ABLESEN_GENERATORS } from './generators/zugAblesen.ts'
import { ZUG_HOOKE_GENERATORS } from './generators/zugHooke.ts'
import { ZUG_MACHINE_GENERATORS } from './generators/zugMaschine.ts'
import { ZUG_MESSWERTE_GENERATORS } from './generators/zugMesswerte.ts'
import { ZUG_PROBEN_GENERATORS } from './generators/zugProben.ts'
import { ZUG_CONVERT_GENERATORS } from './generators/zugUmrechnen.ts'
import { ZUG_COMPARE_GENERATORS } from './generators/zugVergleich.ts'
import { ZUG_TRUE_GENERATORS } from './generators/zugWahre.ts'
import { ZUG_TAP_GENERATORS } from './generators/zugTippen.ts'
import { EK_AUSDEHNUNG_GENERATORS } from './generators/ekAusdehnung.ts'
import { EK_DICHTE_GENERATORS } from './generators/ekDichte.ts'
import { EK_LEITUNG_GENERATORS } from './generators/ekLeitung.ts'
import { avoidingSlideTasks, withGivenRows } from './generators/ekShared.ts'
import { EIGENSCHAFTEN_MISCONCEPTIONS } from './misconceptions/eigenschaften.ts'
import { EIGENSCHAFTEN_WHY } from './misconceptions/eigenschaftenWhy.ts'
import { GRUPPEN_MISCONCEPTIONS } from './misconceptions/gruppen.ts'
import { GRUPPEN_WHY } from './misconceptions/gruppenWhy.ts'
import { HEBEL_MISCONCEPTIONS } from './misconceptions/hebel.ts'
import { HEBEL_WHY } from './misconceptions/hebelWhy.ts'
import { ZUSTAND_MISCONCEPTIONS } from './misconceptions/zustand.ts'
import { ZUSTAND_WHY } from './misconceptions/zustandWhy.ts'
import { ZUG_MISCONCEPTIONS } from './misconceptions/zug.ts'
import { ZUG_WHY } from './misconceptions/zugWhy.ts'

// Engine der Werkstoffkunde (M5, Themen „wk-…“) für die Oberfläche (ui/courseEngines.ts): die allgemeine Engine für
// Wissensfragen und Rechnungen (quiz/topicEngine.ts) mit den Rechnungen der Werkstoffkunde. Viel Wissen, wenige
// Rechnungen (docs/PLAN-M5.md, „Warum so“): Wo eine Stufe beides hat, ist jede vierte neue Aufgabe eine Rechnung.
// Aufgabennummern wie Chemie und Physik (quiz/numbers.ts).

export const WK_CALC_SHARE = 0.25
// Ausnahme „Zustandsdiagramme lesen“ (Schritt 2b-1): Dort tragen die Ableseaufgaben aus dem Diagramm das Thema (Kern der
// Klausuraufgabe), jede zweite neue Aufgabe ist eine davon
// Ebenso „Hebelgesetz und Gefüge“ (Schritt 3a-1): Das Thema ist vor allem Rechnen, zwei von drei neuen Aufgaben sind Rechnungen
// „Zugversuch“ (Schritt 4a-1): Rechnungen und Antippen in der σ-ε-Kurve tragen das Thema wie die Ableseaufgaben, jede zweite
// „Eigenschaften und Kennwerte“ (Schritt 5a-2): sechs Rechenschemata der Vorlesung neben vielen Wissensfragen, zwei von fünf
export const WK_CALC_SHARES: Readonly<Record<string, number>> = { 'wk-zustandsdiagramme': 0.5, 'wk-hebelgesetz': 2 / 3, 'wk-zugversuch': 0.5, 'wk-eigenschaften': 0.4 }

const GENERATORS: Readonly<Record<string, readonly WkGenerator[]>> = {
  'wk-gruppen': GRUPPEN_GENERATORS,
  'wk-zustandsdiagramme': [...ZUSTAND_GENERATORS, ...ZUSTAND_TAP_GENERATORS, ...ZUSTAND_LABEL_GENERATORS],
  'wk-hebelgesetz': [...HEBEL_GENERATORS, ...HEBEL_WEG_GENERATORS, ...PROZENT_GENERATORS, ...GEFUEGE_BILD_GENERATORS, ...FESTIGKEIT_GENERATORS],
  'wk-zugversuch': [...ZUG_HOOKE_GENERATORS, ...ZUG_TAP_GENERATORS, ...ZUG_MESSWERTE_GENERATORS, ...ZUG_ABLESEN_GENERATORS, ...ZUG_MACHINE_GENERATORS, ...ZUG_PROBEN_GENERATORS, ...ZUG_CONVERT_GENERATORS, ...ZUG_COMPARE_GENERATORS, ...ZUG_TRUE_GENERATORS],
  'wk-eigenschaften': withGivenRows(avoidingSlideTasks([...EK_DICHTE_GENERATORS, ...EK_AUSDEHNUNG_GENERATORS, ...EK_LEITUNG_GENERATORS])),
}

export const WK_CALCS = calcRegistry('wk', GENERATORS as Readonly<Record<string, readonly CalcGenerator[]>>)

const BANKS: readonly { readonly bank: QuestionBank; readonly misconceptions: readonly MisconceptionName[]; readonly why: Readonly<Record<string, Explanation>> }[] = [
  { bank: GRUPPEN_BANK, misconceptions: GRUPPEN_MISCONCEPTIONS, why: GRUPPEN_WHY },
  { bank: ZUSTAND_BANK, misconceptions: ZUSTAND_MISCONCEPTIONS, why: ZUSTAND_WHY },
  { bank: HEBEL_BANK, misconceptions: HEBEL_MISCONCEPTIONS, why: HEBEL_WHY },
  { bank: ZUG_BANK, misconceptions: ZUG_MISCONCEPTIONS, why: ZUG_WHY },
  { bank: EIGENSCHAFTEN_BANK, misconceptions: EIGENSCHAFTEN_MISCONCEPTIONS, why: EIGENSCHAFTEN_WHY },
]

export const WK_TOPICS: readonly QuizTopic[] = BANKS.map(({ bank, misconceptions, why }) => ({
  bank,
  misconceptions: misconceptions.map((m): Misconception => ({ ...m, why: why[m.id] ?? { detailed: '', short: '' } })),
}))

export const wkTopic = (course: string) => WK_TOPICS.find((t) => t.bank.course === course)

// Rechenarten eines Themas (alle Stufen), z. B. für Tests und Lernkarten
export const wkGenerators = (course: string): readonly WkGenerator[] => GENERATORS[course] ?? []

export function wkCourseEngine(course: string, random: () => number = Math.random): QuizCourseEngine {
  const topic = wkTopic(course)
  if (!topic) throw new Error(`Kein Thema ${course} in Werkstoffkunde`)
  return topicEngine(topic, random, { calcs: WK_CALCS, calcShare: WK_CALC_SHARES[course] ?? WK_CALC_SHARE })
}

// Beispiel für eine Lernkarte: Rechnung einer Rechenart (kind) mit festem Zufall, wahlweise mit Untertyp (sub)
export function wkCardExample(course: string, kind: string, level: Level, seed: number, sub?: string): Calc | null {
  const generator = wkGenerators(course).find((g) => g.kind === kind)
  if (!generator?.example) return null
  const rng = createRng(`wk-karte:${kind}:${sub ?? ''}:${level}:${seed}`)
  for (let attempt = 0; attempt < 100; attempt++) {
    const calc = generator.example(level, rng, sub)
    if (calc) return calc
  }
  return null
}

// Ist die Nummer eine erzeugte Rechnung?
export const isWkCalc = (seed: number) => decodeSeed(seed)?.kind === 'generated'
