import type { FreeTask } from '../engine/check/freeTask.ts'
import type { GuidedTaskBase } from '../engine/guided/types.ts'
import type { Level, TaskRef } from '../engine/tasks/taskNumber.ts'
import type { StaticsFigure } from '../engine/mech/figure.ts'
import { type Course, type CourseSource, CURVE, DERIVATIVES, FRACTIONS, FUNCTIONS, LIMITS, LINES, MATRICES, MECH_FACHWERK, MECH_FREI, MECH_KURZ, MECH_LAGER, REARRANGE, VECTORS, courseById, fitsSource, isChemCourse, isKonCourse, isPhysCourse, isWkCourse } from './catalog.ts'

// Engine je Thema für den geführten und den freien Modus, erst bei Bedarf geladen (Ladezeit;
// offline liegt sie ohnehin schon auf dem Gerät): Mathe-Engines und für alle Chemie-Themen die
// Fragen-Engine (engine/chem/engine.ts, eigener Teil)

export type CourseEngine = {
  // focus: Id einer Fehlerregel bzw. eines Denkfehlers für gezieltes Üben
  planGuidedTask(ref: TaskRef, focus?: string): GuidedTaskBase
  // Aufgabe im freien Modus: Eingabe prüfen, Tastatur (nur Mathe; Aufgaben mit isMathTask)
  prepareFree(ref: TaskRef): FreeTask
  // Form der Aufgabe ohne Zahlen (Abwechslung, engine/tasks/variety.ts)
  formOf(ref: TaskRef): string
  // Nummer einer neuen Aufgabe dieser Stufe; ohne Angabe eine zufällige (randomSeed). Wissensfragen:
  // shown sind die Fragen, die in der laufenden Runde schon dran waren (state/questionRounds.ts); parts
  // die angekreuzten Unterthemen (ohne Angabe alle; kommen sie in der Stufe nicht vor, gelten alle)
  // free: freier Modus (Chemie, S8b): nur Rechnungen mit Zahlen zum Eintippen
  nextSeed?(level: Level, shown?: ReadonlySet<number>, parts?: ReadonlySet<string>, free?: boolean): number
  // Thema mit Handwerkszeug (M14 Schritt 5a, CourseSource.tools): Nummer einer Aufgabe, deren Bausteine zur Auswahl passen (fits);
  // chosen sind die angekreuzten Bausteine des Themas, jeder kommt etwa gleich oft dran. Bisher nur „Terme umformen“
  nextSeedFitting?(level: Level, chosen: ReadonlySet<string>, fits: (blocks: readonly string[]) => boolean): number
  // Nur Wissensfragen: Nummern der Fragen, unter denen nextSeed mit diesen Unterthemen wählt (für die
  // Runde und die Mischung, ui/mix.ts)
  questionNos?(level: Level, parts?: ReadonlySet<string>): readonly number[]
  // Stufe, zu der eine Nummer gehört, null: Die Aufgabe gibt es nicht (mehr); ohne Angabe passt jede
  // Nummer zu jeder Stufe
  resolve?(ref: TaskRef): Level | null
  // Die Aufgabe als Formel, z. B. als Beispiel aus der Auswahl auf der Seite einer Tätigkeit (M6); ohne Angabe kein Beispiel
  exampleLatex?(ref: TaskRef): string
  // Beispiel als Bild eines Tragwerks (M11); hat Vorrang vor exampleLatex
  exampleFigure?(ref: TaskRef): StaticsFigure
  // Beispiel als Text mit Formeln (Physik, M10: Situation und Aufgabe); hat Vorrang vor beiden
  exampleText?(ref: TaskRef): string
  // Physik (M10 Schritt 1a-3): Gibt es die Aufgabe im freien Modus (Bildschirm des freien Modus mit prepareFree)? Sonst geht
  // sie auch im freien Modus wie in Chemie im geführten Bildschirm. Mathe (M13 Schritt 5a-3): ohne Angabe gibt es jede
  // Aufgabe frei; „Funktionen“ sagt nein bei Definitionsbereich und Wertemenge
  hasFreeTask?(ref: TaskRef): boolean
}

const LOADERS: Readonly<Record<string, () => Promise<CourseEngine>>> = {
  [DERIVATIVES]: async () => {
    const [plan, free, forms, pick] = await Promise.all([
      import('../engine/guided/plan.ts'),
      import('../engine/check/derivativeFree.ts'),
      import('../engine/tasks/forms.ts'),
      import('../engine/tasks/derivativePick.ts'),
    ])
    return {
      planGuidedTask: plan.planGuidedTask,
      prepareFree: free.prepareDerivativeFree,
      formOf: forms.derivativeForm,
      // Bausteine (M13 Schritt 4a-1): parts sind die angekreuzten, ohne Angabe alle
      nextSeed: (level, _shown, parts) => pick.nextDerivativeSeed(level, parts),
      exampleLatex: pick.derivativeExampleLatex,
    }
  },
  [FRACTIONS]: async () => {
    const [plan, free, forms, pick, powers, roots, logs] = await Promise.all([
      import('../engine/guided/fractionPlan.ts'),
      import('../engine/check/fractionAnswer.ts'),
      import('../engine/tasks/forms.ts'),
      import('../engine/tasks/termPick.ts'),
      import('../engine/powers/powerEngine.ts'),
      import('../engine/roots/rootEngine.ts'),
      import('../engine/logs/logEngine.ts'),
    ])
    // Nummern mit dem Baustein „Potenzgesetze“ (M13 Schritt 5c-2a) rechnet engine/powers/, mit „Wurzelgesetze“ (5c-2b)
    // engine/roots/, alle anderen die Bruch-Engine
    const power = powers.isPowerRef
    const root = roots.isRootRef
    // … und mit „Logarithmengesetze“ (5c-3a) engine/logs/
    const lg = logs.isLogRef
    return {
      planGuidedTask: (ref, focus) => (power(ref) ? powers.planPowerTask(ref, focus) : root(ref) ? roots.planRootTask(ref, focus) : lg(ref) ? logs.planLogTask(ref, focus) : plan.planFractionTask(ref, focus)),
      prepareFree: (ref) => (power(ref) ? powers.preparePowerFree(ref) : root(ref) ? roots.prepareRootFree(ref) : lg(ref) ? logs.prepareLogFree(ref) : free.prepareFractionFree(ref)),
      formOf: (ref) => (power(ref) ? powers.powerForm(ref) : root(ref) ? roots.rootTaskForm(ref) : lg(ref) ? logs.logTaskForm(ref) : forms.fractionForm(ref)),
      // Bausteine (M13 Schritt 5c-1): parts sind die angekreuzten, ohne Angabe alle
      nextSeed: (level, _shown, parts) => pick.nextTermSeed(level, parts),
      // seit M14 Schritt 5a Quelle von Bruchrechnung, Potenzen und Wurzeln, Logarithmen (mit Handwerkszeug)
      nextSeedFitting: (level, chosen, fits) => pick.nextTermSeed(level, chosen, Math.random, fits),
      exampleLatex: pick.termExampleLatex,
    }
  },
  [REARRANGE]: async () => {
    const [plan, free, forms, pick, terms, task] = await Promise.all([
      import('../engine/guided/rearrangePlan.ts'),
      import('../engine/check/rearrangeAnswer.ts'),
      import('../engine/tasks/forms.ts'),
      import('../engine/tasks/rearrangePick.ts'),
      import('../engine/tasks/rearrangeTerms.ts'),
      import('../engine/rearrange/task.ts'),
    ])
    return {
      planGuidedTask: plan.planRearrangeTask,
      prepareFree: free.prepareRearrangeFree,
      formOf: forms.rearrangeForm,
      // Bausteine (M6 Schritt 3): parts sind die angekreuzten Bausteine, ohne Angabe alle
      nextSeed: (level, _shown, parts) => pick.nextRearrangeSeed(level, parts),
      exampleLatex: (ref) => task.taskLatex(terms.generateRearrangeTask(ref).task),
    }
  },
  [VECTORS]: async () => {
    const engine = await import('../engine/linalg/vectorEngine.ts')
    return {
      planGuidedTask: (ref) => engine.planVectorTask(ref),
      prepareFree: engine.prepareVectorFree,
      formOf: engine.vectorForm,
      // Bausteine: parts sind die angekreuzten, ohne Angabe alle
      nextSeed: (level, _shown, parts) => engine.nextVectorSeed(level, parts),
      exampleLatex: engine.vectorExampleLatex,
    }
  },
  // Geraden und Ebenen (M7 Schritt 6): Engine der Vektoren mit eigenen Bausteinen
  [LINES]: async () => {
    const engine = await import('../engine/linalg/vectorEngine.ts')
    return {
      planGuidedTask: (ref) => engine.planVectorTask(ref),
      prepareFree: engine.prepareVectorFree,
      formOf: engine.vectorForm,
      nextSeed: (level, _shown, parts) => engine.nextLineSeed(level, parts),
      exampleLatex: engine.vectorExampleLatex,
    }
  },
  // Matrizen und Gleichungssysteme (M7 Schritt 8a): Engine der Vektoren mit eigenen Bausteinen; seit M14 Schritt 2 Quelle der
  // Themen Matrizen, Determinanten und Lineare Gleichungssysteme
  [MATRICES]: async () => {
    const engine = await import('../engine/linalg/vectorEngine.ts')
    return {
      planGuidedTask: (ref) => engine.planVectorTask(ref),
      prepareFree: engine.prepareVectorFree,
      formOf: engine.vectorForm,
      nextSeed: (level, _shown, parts) => engine.nextMatrixSeed(level, parts),
      exampleLatex: engine.vectorExampleLatex,
    }
  },
  // Grenzwerte (M13 Schritt 3a): eigene Engine (engine/analysis/)
  [LIMITS]: async () => {
    const engine = await import('../engine/analysis/limitEngine.ts')
    return {
      planGuidedTask: (ref) => engine.planLimitTask(ref),
      prepareFree: engine.prepareLimitFree,
      formOf: engine.limitForm,
      nextSeed: (level, _shown, parts) => engine.nextLimitSeed(level, parts),
      exampleLatex: engine.limitExampleLatex,
    }
  },
  // Funktionen (M13 Schritt 5a-1): eigene Engine (engine/analysis/functionEngine.ts)
  [FUNCTIONS]: async () => {
    const engine = await import('../engine/analysis/functionEngine.ts')
    return {
      planGuidedTask: (ref) => engine.planFunctionTask(ref),
      prepareFree: engine.prepareFunctionFree,
      formOf: engine.functionForm,
      nextSeed: (level, _shown, parts) => engine.nextFunctionSeed(level, parts),
      exampleLatex: engine.functionExampleLatex,
      // Definitionsbereich und Wertemenge (M13 Schritt 5a-3) gehen im freien Modus geführt
      hasFreeTask: engine.hasFunctionFreeTask,
    }
  },
  // Funktion untersuchen (M13 Schritt 6a-1): eigene Engine (engine/curve/), bisher nur geführt
  [CURVE]: async () => {
    const engine = await import('../engine/curve/curveEngine.ts')
    return {
      planGuidedTask: (ref) => engine.planCurveTask(ref),
      prepareFree: engine.prepareCurveFree,
      formOf: engine.curveForm,
      nextSeed: (level, _shown, parts) => engine.nextCurveSeed(level, parts),
      exampleLatex: engine.curveExampleLatex,
      hasFreeTask: engine.hasCurveFreeTask,
    }
  },
  // Lagerkräfte (M11 Schritt 1a): eigene Engine (engine/mech/)
  [MECH_LAGER]: async () => {
    const engine = await import('../engine/mech/mechEngine.ts')
    return {
      planGuidedTask: (ref) => engine.planLagerTask(ref),
      prepareFree: engine.prepareLagerFree,
      formOf: engine.lagerForm,
      nextSeed: (level, _shown, parts) => engine.nextLagerSeed(level, parts),
      exampleFigure: engine.lagerExampleFigure,
      // „Statische Bestimmtheit“ (M11 Schritt 3a) geht im freien Modus geführt
      hasFreeTask: engine.hasLagerFreeTask,
    }
  },
  // Freischneiden (M11 Schritt 2a): dieselbe Engine, Nummern mit den Bausteinen des Freischneidens
  [MECH_FREI]: async () => {
    const engine = await import('../engine/mech/mechEngine.ts')
    return {
      planGuidedTask: (ref) => engine.planFreiTask(ref),
      prepareFree: engine.prepareFreiFree,
      formOf: engine.freiForm,
      nextSeed: (level, _shown, parts) => engine.nextFreiSeed(level, parts),
      exampleFigure: engine.freiExampleFigure,
    }
  },
  // Fachwerke (M11 Schritt 5a): dieselbe Engine, frei die Stabkräfte; Aufbau und Nullstäbe gehen auch frei geführt
  [MECH_FACHWERK]: async () => {
    const engine = await import('../engine/mech/mechEngine.ts')
    return {
      planGuidedTask: (ref) => engine.planFachwerkTask(ref),
      prepareFree: engine.prepareFachwerkFree,
      formOf: engine.fachwerkForm,
      nextSeed: (level, _shown, parts) => engine.nextFachwerkSeed(level, parts),
      exampleFigure: engine.fachwerkExampleFigure,
      hasFreeTask: engine.hasFachwerkFreeTask,
    }
  },
  // Kurze Fragen für jeden Tag (M11 Schritt 4b): Fragennummern wie bei Wissensfragen, nur geführt
  [MECH_KURZ]: async () => {
    const engine = await import('../engine/mech/quickQuestions.ts')
    return {
      planGuidedTask: (ref) => engine.buildQuickTask(ref),
      prepareFree: () => {
        throw new Error('Kurze Fragen gibt es nur geführt')
      },
      formOf: (ref) => engine.buildQuickTask(ref).form,
      nextSeed: (level, shown, parts) => engine.nextQuickSeed(level, shown, parts),
      questionNos: engine.quickQuestionNos,
      resolve: engine.resolveQuick,
    }
  },
}

// Engine eines Themas aus einer Quelle (M14 Schritt 2): die der Tätigkeit, nur mit den Bausteinen des Themas. Ohne Auswahl
// (oder wenn die angekreuzten des Themas keine Aufgabe ergeben, seit M14 Schritt 3: „Tangenten“ ohne Funktion) wählt sie unter
// allen Bausteinen des Themas, nie unter fremden. combos: die Mengen des Themas je Stufe (Course.blockCombos). Seit M14 Schritt 5a
// mit Handwerkszeug (source.tools, source.guests): Die Engine bekommt die Regel des Themas (fitsSource) und zieht Aufgaben mit
// mindestens einem angekreuzten Baustein, die übrigen Bausteine angekreuzt oder Handwerkszeug.
export function sourceEngine(engine: CourseEngine, source: CourseSource, combos?: Course['blockCombos']): CourseEngine {
  const { nextSeed, nextSeedFitting } = engine
  if (!nextSeed) return engine
  const withTools = (source.tools !== undefined || source.guests !== undefined) && nextSeedFitting !== undefined
  return {
    ...engine,
    nextSeed: (level, shown, parts, free) => {
      const chosen = new Set(source.blocks.filter((block) => !parts || parts.has(block)))
      const playable = combos ? (combos[level] ?? []).some((combo) => combo.every((block) => chosen.has(block))) : chosen.size > 0
      const picked = playable ? chosen : new Set(source.blocks)
      if (withTools) return nextSeedFitting(level, picked, (blocks) => fitsSource(source, blocks, picked))
      return nextSeed(level, shown, picked, free)
    },
  }
}

const loaded = new Map<string, Promise<CourseEngine>>()

// Immer dasselbe Versprechen je Thema (für use() in React)
export function loadCourseEngine(course: string): Promise<CourseEngine> {
  let engine = loaded.get(course)
  if (!engine) {
    // Thema aus einer Tätigkeit mit Quelle (M14 Schritt 2): deren Engine mit den Bausteinen des Themas
    const found = courseById(course)?.course
    const source = found?.source
    const fromSource = source && LOADERS[source.activity] ? async () => sourceEngine(await LOADERS[source.activity](), source, found.blockCombos) : undefined
    const load = fromSource ?? LOADERS[course]
    const chem = isChemCourse(course) ? async () => (await import('../engine/chem/engine.ts')).chemCourseEngine(course) : undefined
    // Physik (M10): Wissensfragen und Rechnungen wie Chemie, eigene Engine (engine/phys/)
    const phys = isPhysCourse(course) ? async () => (await import('../engine/phys/engine.ts')).physCourseEngine(course) : undefined
    // Werkstoffkunde (M5): Wissensfragen und Rechnungen wie Chemie, eigene Engine (engine/wk/)
    const wk = isWkCourse(course) ? async () => (await import('../engine/wk/engine.ts')).wkCourseEngine(course) : undefined
    // Konstruktion (M15): Wissensfragen und erzeugte Aufgaben wie Chemie, eigene Engine (engine/kon/)
    const kon = isKonCourse(course) ? async () => (await import('../engine/kon/engine.ts')).konCourseEngine(course) : undefined
    const loader = load ?? chem ?? phys ?? wk ?? kon
    if (!loader) throw new Error(`Keine Engine für das Thema ${course}`)
    engine = loader()
    loaded.set(course, engine)
  }
  return engine
}
