import type { Explanation, Misconception, QuestionBank } from '../quiz/types.ts'
import { type Calc, type CalcGenerator, calcRegistry } from '../quiz/calc.ts'
import { decodeSeed } from '../quiz/numbers.ts'
import { type QuizCourseEngine, type QuizTopic, topicEngine } from '../quiz/topicEngine.ts'
import type { Level, TaskRef } from '../tasks/taskNumber.ts'
import { createRng } from '../random/rng.ts'
import { BEWEGUNG_BANK } from './bank/bewegung.ts'
import { EINHEITEN_BANK } from './bank/einheiten.ts'
import { DIAGRAMME_BANK } from './bank/diagramme.ts'
import { KRAEFTE_BANK } from './bank/kraefte.ts'
import { physFreeTask } from './free.ts'
import { ABWEICHUNGEN_GENERATORS } from './generators/abweichungen.ts'
import { BESCHLEUNIGT_GENERATORS } from './generators/beschleunigt.ts'
import { ABSCHNITTE_GENERATORS } from './generators/abschnitte.ts'
import { EINHOLEN_GENERATORS } from './generators/einholen.ts'
import { FALL_GENERATORS } from './generators/fall.ts'
import { KRAEFTE_GENERATORS } from './generators/freikoerper.ts'
import { FUNKTIONEN_GENERATORS } from './generators/funktionen.ts'
import { GRUNDGESETZ_GENERATORS } from './generators/grundgesetz.ts'
import { GRAVITATION_GENERATORS } from './generators/gravitation.ts'
import { ZERLEGEN_GENERATORS } from './generators/zerlegen.ts'
import { ROLLEN_GENERATORS } from './generators/rollen.ts'
import { FEDERN_GENERATORS } from './generators/federn.ts'
import { EBENE_GENERATORS } from './generators/ebene.ts'
import { REIBUNG_GENERATORS } from './generators/reibung.ts'
import { AUFZUG_GENERATORS } from './generators/aufzug.ts'
import { KREIS_GENERATORS } from './generators/kreis.ts'
import { DIAGRAMME_GENERATORS } from './generators/diagramme.ts'
import { SEKANTE_GENERATORS } from './generators/sekante.ts'
import { GLEICHFOERMIG_GENERATORS } from './generators/gleichfoermig.ts'
import { GRENZEN_GENERATORS } from './generators/grenzen.ts'
import { MESSREIHEN_GENERATORS } from './generators/messreihen.ts'
import { PRUEFEN_GENERATORS } from './generators/pruefen.ts'
import { STELLEN_GENERATORS } from './generators/stellen.ts'
import { TEMPERATUR_GENERATORS } from './generators/temperatur.ts'
import { UMRECHNEN_GENERATORS } from './generators/umrechnen.ts'
import { VERSCHIEBUNGEN_GENERATORS } from './generators/verschiebungen.ts'
import { VORSAETZE_GENERATORS } from './generators/vorsaetze.ts'
import type { PhysGenerator } from './generators/shared.ts'
import { BEWEGUNG_MISCONCEPTIONS } from './misconceptions/bewegung.ts'
import { BEWEGUNG_WHY } from './misconceptions/bewegungWhy.ts'
import { EINHEITEN_MISCONCEPTIONS } from './misconceptions/einheiten.ts'
import { EINHEITEN_WHY } from './misconceptions/einheitenWhy.ts'
import { KRAEFTE_MISCONCEPTIONS } from './misconceptions/kraefte.ts'
import { KRAEFTE_WHY } from './misconceptions/kraefteWhy.ts'
import { DIAGRAMME_MISCONCEPTIONS } from './misconceptions/diagramme.ts'
import { DIAGRAMME_WHY } from './misconceptions/diagrammeWhy.ts'

// Engine der Physik-Tätigkeiten (M10, Ids „phys-…“) für die Oberfläche (ui/courseEngines.ts): die allgemeine Engine für
// Wissensfragen und Rechnungen (quiz/topicEngine.ts) mit den Rechnungen der Physik. Physik ist vor allem Rechnen: Drei von
// vier neuen Aufgaben sind Rechnungen (docs/PLAN-M10.md, „Grundprinzip“). Aufgabennummern wie Chemie (quiz/numbers.ts).

export const PHYS_CALC_SHARE = 0.75

const GENERATORS: Readonly<Record<string, readonly PhysGenerator[]>> = {
  'phys-einheiten': [...UMRECHNEN_GENERATORS, ...VORSAETZE_GENERATORS, ...PRUEFEN_GENERATORS, ...TEMPERATUR_GENERATORS, ...STELLEN_GENERATORS, ...MESSREIHEN_GENERATORS, ...ABWEICHUNGEN_GENERATORS, ...VERSCHIEBUNGEN_GENERATORS],
  // seit Schritt 2a-1: Bewegungen (Baustein „Gleichförmige Bewegung“), seit 2a-2 „Beschleunigen und Bremsen“, seit 2a-3 „Freier Fall
  // und senkrechter Wurf“, seit 2b-1 „Einholen und Treffen“, seit 2b-2 „Bewegung in Abschnitten“, seit 2b-3 „Bewegungsfunktionen“
  'phys-bewegung': [...GLEICHFOERMIG_GENERATORS, ...BESCHLEUNIGT_GENERATORS, ...FALL_GENERATORS, ...EINHOLEN_GENERATORS, ...ABSCHNITTE_GENERATORS, ...GRENZEN_GENERATORS, ...FUNKTIONEN_GENERATORS],
  // seit Schritt 3a-1: Kräfte (Bausteine „Freikörperbild“ und „Newtons Axiome“), seit 3a-2 „Kraft und Beschleunigung“, seit 3a-3
  // „Gewicht und Gravitation“, seit 3b-1 „Kräfte addieren und zerlegen“, seit 3b-2 „Seile und Rollen“, seit 3b-3 „Federn“, seit 3c-1
  // „Schiefe Ebene“, seit 3c-2 „Reibung“, seit 3d-1 „Aufzug und Trägheitskräfte“, seit 3d-2 „Kreisbewegung“
  'phys-kraefte': [...KRAEFTE_GENERATORS, ...GRUNDGESETZ_GENERATORS, ...GRAVITATION_GENERATORS, ...ZERLEGEN_GENERATORS, ...ROLLEN_GENERATORS, ...FEDERN_GENERATORS, ...EBENE_GENERATORS, ...REIBUNG_GENERATORS, ...AUFZUG_GENERATORS, ...KREIS_GENERATORS],
  // seit Schritt 4a-1: Diagramme (Baustein „Steigung und Fläche“), seit 4a-2 „Sekante und Tangente“
  'phys-diagramme': [...DIAGRAMME_GENERATORS, ...SEKANTE_GENERATORS],
}

export const PHYS_CALCS = calcRegistry('phys', GENERATORS as Readonly<Record<string, readonly CalcGenerator[]>>)

const BANKS: readonly { readonly bank: QuestionBank; readonly misconceptions: readonly { id: string; name: string; wrongText: string }[]; readonly why: Readonly<Record<string, Explanation>> }[] = [
  { bank: EINHEITEN_BANK, misconceptions: EINHEITEN_MISCONCEPTIONS, why: EINHEITEN_WHY },
  { bank: BEWEGUNG_BANK, misconceptions: BEWEGUNG_MISCONCEPTIONS, why: BEWEGUNG_WHY },
  { bank: KRAEFTE_BANK, misconceptions: KRAEFTE_MISCONCEPTIONS, why: KRAEFTE_WHY },
  { bank: DIAGRAMME_BANK, misconceptions: DIAGRAMME_MISCONCEPTIONS, why: DIAGRAMME_WHY },
]

export const PHYS_TOPICS: readonly QuizTopic[] = BANKS.map(({ bank, misconceptions, why }) => ({
  bank,
  misconceptions: misconceptions.map((m): Misconception => ({ ...m, why: why[m.id] ?? { detailed: '', short: '' } })),
}))

export const physTopic = (course: string) => PHYS_TOPICS.find((t) => t.bank.course === course)

// Rechenarten einer Tätigkeit (alle Stufen), z. B. für Tests und Lernkarten
export const physGenerators = (course: string): readonly PhysGenerator[] => GENERATORS[course] ?? []

export type PhysCourseEngine = QuizCourseEngine & {
  // Beispiel aus der Auswahl auf der Seite der Tätigkeit: Aufgabe als Text mit Formeln
  exampleText(ref: TaskRef): string
  // Gibt es die Aufgabe frei (M10 Schritt 1a-3: Rechnung mit einer Zahl als Ergebnis)? Wissensfragen und Rechnungen mit
  // anderem Ergebnis (eine Einheit, eine Formel) gehen auch im freien Modus geführt
  hasFreeTask(ref: TaskRef): boolean
}

export function physCourseEngine(course: string, random: () => number = Math.random): PhysCourseEngine {
  const topic = physTopic(course)
  if (!topic) throw new Error(`Keine Physik-Tätigkeit ${course}`)
  const engine = topicEngine(topic, random, { calcs: PHYS_CALCS, calcShare: PHYS_CALC_SHARE })
  const hasFreeTask = (ref: TaskRef) => isPhysCalc(ref.seed) && PHYS_CALCS.generatorOf(course, ref)?.free === true
  // Rechnungen mit dem Tipp für den freien Modus: dem Tipp ihres ersten Schritts (dort beginnt der Rechenweg)
  const planGuidedTask = (ref: TaskRef, focus?: string) => {
    const task = engine.planGuidedTask(ref, focus)
    if (!isPhysCalc(ref.seed) || task.ruleHint) return task
    const hint = task.steps[0].hint
    return { ...task, ruleHint: { detailed: hint, short: hint } }
  }
  return {
    ...engine,
    planGuidedTask,
    prepareFree(ref) {
      if (!hasFreeTask(ref)) throw new Error(`Aufgabe ${ref.level}-${ref.seed} hat keinen freien Modus`)
      return physFreeTask(planGuidedTask(ref))
    },
    hasFreeTask,
    // frei: nur Rechnungen mit Zahl als Ergebnis; hat die Auswahl keine (etwa nur „Einheiten prüfen“), geht es mit ihren
    // Aufgaben geführt weiter, nie mit Bausteinen, die nicht angekreuzt sind
    nextSeed(level, shown, parts, free) {
      const freeInSelection = PHYS_CALCS.generatorsOf(course, level).some((g) => g.free && (!parts || parts.has(g.part)))
      return engine.nextSeed(level, shown, parts, free && freeInSelection)
    },
    exampleText(ref) {
      const task = engine.planGuidedTask(ref)
      // Rechnung ohne Formel (etwa „Zufällig oder systematisch?“): Situation und erste Frage; steht die Frage schon in der
      // Situation (Bewegungen, seit Schritt 2a-1), nur die Situation
      if (!task.functionLatex) return isPhysCalc(ref.seed) && task.note ? (task.note.trim().endsWith('?') ? task.note : `${task.note} ${task.steps[0].question}`) : task.steps[0].question
      // Rechnung: Situation und die Frage des letzten Schritts („Wie viel ist das in m/s?“); bei Formeln die Angaben
      const last = task.steps.at(-1)!.question
      const asks = task.note?.includes('$') && last.endsWith('?') && !last.startsWith('Wie schreibt man das Ergebnis')
      return asks ? `${task.note} ${last}` : `${task.note ?? ''} Gegeben: $${task.functionLatex}$.`.trim()
    },
  }
}

// Beispiel für eine Lernkarte: Rechnung einer Rechenart (kind) mit festem Zufall, wahlweise mit Untertyp (sub)
export function physCardExample(course: string, kind: string, level: Level, seed: number, sub?: string): Calc | null {
  const generator = physGenerators(course).find((g) => g.kind === kind)
  if (!generator?.example) return null
  const rng = createRng(`phys-karte:${kind}:${sub ?? ''}:${level}:${seed}`)
  for (let attempt = 0; attempt < 100; attempt++) {
    const calc = generator.example(level, rng, sub)
    if (calc) return calc
  }
  return null
}

// Ist die Nummer eine erzeugte Rechnung?
export const isPhysCalc = (seed: number) => decodeSeed(seed)?.kind === 'generated'
