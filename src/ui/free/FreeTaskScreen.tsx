import { type ReactNode, useMemo, useRef, useState } from 'react'
import type { MotionFigure as MotionFigureData } from '../../engine/phys/motion.ts'
import { MotionFigure } from '../phys/MotionFigure.tsx'
import type { DiagramFigure as DiagramFigureData } from '../../engine/phys/diagram.ts'
import { DiagramFigure } from '../phys/DiagramFigure.tsx'
import type { SecantFigure as SecantFigureData } from '../../engine/phys/secant.ts'
import type { AngleSweep } from '../../engine/mech/ausnahmeScene.ts'
import { AngleFigure } from '../mech/AngleFigure.tsx'
import { SecantFigure } from '../phys/SecantFigure.tsx'
import type { ForceFigure as ForceFigureData } from '../../engine/phys/forces.ts'
import { ForceFigure } from '../phys/ForceFigure.tsx'
import { type ArrowChoice, type FreeTask, type FreeVerdict, NO_SOLUTION_INPUT, type PickChoice } from '../../engine/check/freeTask.ts'
import { type GuidedStep, isMathTask } from '../../engine/guided/types.ts'
import type { VectorDrawing } from '../../engine/linalg/figures.ts'
import type { StaticsFigure as StaticsFigureData } from '../../engine/mech/figure.ts'
import type { TaskRef } from '../../engine/tasks/taskNumber.ts'
import { recordAttempt, recordError } from '../../state/progress.ts'
import type { ExplanationDetail } from '../../state/storage.ts'
import { FitWidth } from '../FitWidth.tsx'
import { Formula } from '../Formula.tsx'
import { RichText } from '../RichText.tsx'
import { CardSheetButton, TaskCardLinks } from '../cards/CardSheet.tsx'
import { VectorFigure } from '../draw/VectorFigure.tsx'
import { TangentGraph } from '../draw/TangentGraph.tsx'
import type { TangentInput } from '../../engine/analysis/tangent.ts'
import type { MirrorInput } from '../../engine/analysis/mirror.ts'
import { MirrorGraph } from '../draw/MirrorGraph.tsx'
import { ExponentLadder } from '../draw/ExponentLadder.tsx'
import { FactorCount } from '../draw/FactorCount.tsx'
import type { FactorFigure } from '../../engine/powers/factorFigure.ts'
import type { LadderFigure } from '../../engine/logs/ladder.ts'
import type { GraphFigure } from '../../engine/analysis/graph.ts'
import { FunctionGraph } from '../draw/FunctionGraph.tsx'
import { StaticsFigure } from '../draw/StaticsFigure.tsx'
import { DragPad } from '../draw/DragPad.tsx'
import { ArrowPalette } from '../draw/ArrowPalette.tsx'
import { PickPalette } from '../draw/PickPalette.tsx'
import type { CourseEngine } from '../courseEngines.ts'
import { courseHref, mixHref, nextTaskHref, taskHref } from '../routes.ts'
import { LevelUpSuggestion } from '../task/LevelUpSuggestion.tsx'
import { CheckBadge, FocusBanner, SkipNotice, TaskFooter, TaskIntro, TaskTopBar } from '../task/TaskParts.tsx'
import { type ExplanationMode, useExplanationMode } from '../task/explanationMode.ts'
import { EntryInput } from './EntryInput.tsx'
import { MathInput } from './MathInput.tsx'
import { NumberAnswer } from '../numeric/NumberAnswer.tsx'
import { ThermoScales } from '../phys/ThermoScales.tsx'
import type { Rational } from '../../engine/rational.ts'

// Freier Modus: das Ergebnis selbst eintippen. Die Engine des Themas (engine) prüft auf
// Gleichwertigkeit und ob das Ergebnis fertig ist, erkennt typische Fehler und kann den Lösungsweg
// Schritt für Schritt aufdecken (aus dem geführten Modus). Vektoren (M7 Schritt 1b): je Eintrag ein Kästchen
// (EntryInput, FreeTask.entries), dazu die Bilder der Aufgabe. Freischneiden (M11 Schritt 2b-2): Pfeile aus einer Leiste
// unter dem Bild setzen (ArrowPalette, FreeTask.arrows); das Bild zeigt die Wahl sofort und ersetzt das Bild der Aufgabe.
// „Vom echten Ding zum Modell“ (M11 Schritt 2d-2b): vorher je Stelle ein Lager wählen (PickPalette, FreeTask.picks) unter dem
// Bild des Dings; stimmt alles, geht es mit „Weiter: Pfeile setzen“ zu den Pfeilen (zählt erst dann als gelöst).

// Wahl der Pfeile als Text, unabhängig von der Reihenfolge der Einträge (zum Vergleich mit der zuletzt geprüften)
const arrowKey = (choice: ArrowChoice | PickChoice) => JSON.stringify(Object.keys(choice).sort().map((k) => [k, choice[k]]))

// mix: Id des Fachs, wenn die Aufgabe aus „Themen mischen" kommt (weiter geht es dann in der Mischung)
type Props = { course: string; engine: CourseEngine; taskRef: TaskRef; focus?: string | null; mix?: string | null }

export default function FreeTaskScreen({ course, engine, taskRef, focus = null, mix = null }: Props) {
  const { level, seed } = taskRef
  const { free, plan } = useMemo(() => {
    // Den freien Modus gibt es nur für Aufgaben mit Term und Ergebnis (Mathe), mit Kästchen (Vektoren) oder mit einer Größe
    // als Ergebnis (Physik)
    const plan = engine.planGuidedTask({ level, seed })
    const free = engine.prepareFree({ level, seed })
    if (!free.entries && !free.drag && !free.quantity && !free.arrows && !isMathTask(plan)) throw new Error(`Aufgabe ${level}-${seed} hat keinen freien Modus`)
    return { free, plan }
  }, [engine, level, seed])
  const { mode, detail, cycle } = useExplanationMode()
  const [latex, setLatex] = useState('')
  // Pfeile setzen (M11): gewählte Pfeile je Möglichkeit
  const [arrowChoice, setArrowChoice] = useState<ArrowChoice>({})
  // Erst wählen (M11 Schritt 2d-2b): gewählte Kacheln, Urteil, sobald alles stimmt, und ob es schon zu den Pfeilen weiterging
  const [pickChoice, setPickChoice] = useState<PickChoice>({})
  const [picked, setPicked] = useState<FreeVerdict | null>(null)
  const [pickDone, setPickDone] = useState(false)
  const picking = free.picks !== undefined && !pickDone
  const introRef = useRef<HTMLElement>(null)
  // Eingabe in Kästchen: je Teil und Eintrag (in einer Ref, damit Enter im letzten Feld den neuesten Stand prüft)
  const entriesRef = useRef<string[][]>(free.entries?.map((g) => Array.from({ length: g.count }, () => '')) ?? [])
  const [verdict, setVerdict] = useState<FreeVerdict | null>(null)
  // Zahl der Prüfungen: Bei Größen (Physik) erscheint jede Rückmeldung neu, auch wenn sie gleich lautet
  const [checks, setChecks] = useState(0)
  // Zieh-Aufgabe (M7 Schritt 2b): Stelle im Bild; bei Aufgaben mit Ergebnis nur zum Ausprobieren
  const firstDrag = plan.steps[0]?.drag
  const [dragAt, setDragAt] = useState<readonly number[]>(() => firstDrag?.start ?? [])
  const [hintOpen, setHintOpen] = useState(false)
  const [digitsOpen, setDigitsOpen] = useState(false)
  const [revealed, setRevealed] = useState(0)
  const [keyboardHeight, setKeyboardHeight] = useState(0)
  const feedbackRef = useRef<HTMLDivElement>(null)
  // zuletzt geprüfte Eingabe: Die Rückmeldung bleibt, bis sich die Eingabe davon unterscheidet
  const submittedRef = useRef<string | null>(null)
  const solved = verdict?.kind === 'correct'

  // Für den Fortschritt: Gab es eine falsche (lesbare) Antwort oder den aufgedeckten Lösungsweg
  // vor dem Lösen? Typische Fehler je Aufgabe nur einmal zählen.
  const tally = useRef({ mistake: false, helped: false, errors: new Set<string>(), recorded: false })

  function submit(value: string) {
    let result: FreeVerdict
    if (picking) {
      submittedRef.current = arrowKey(pickChoice)
      result = free.checkPicks!(pickChoice)
      // alles richtig gewählt: noch nicht gelöst, erst kommen die Pfeile
      if (result.kind === 'correct') {
        setPicked(result)
        setVerdict(null)
        return
      }
    } else if (free.arrows) {
      submittedRef.current = arrowKey(arrowChoice)
      result = free.checkArrows!(arrowChoice)
    } else if (free.drag) {
      submittedRef.current = JSON.stringify(dragAt)
      result = free.checkDrag!(dragAt)
    } else if (free.entries) {
      const input = entriesRef.current.map((row) => [...row])
      submittedRef.current = JSON.stringify(input)
      result = free.checkEntries!(input)
    } else {
      setLatex(value)
      submittedRef.current = value
      result = free.check(value)
    }
    judged(result)
  }

  // Größe mit Einheit (Physik, M10 Schritt 1a-3): Zahl über den Ziffernblock, Einheit fest oder angetippt
  function submitQuantity(value: Rational, unit: string | null) {
    judged(free.checkQuantity!(value, unit))
  }

  // Rückmeldung zeigen und für den Fortschritt zählen
  function judged(result: FreeVerdict) {
    setChecks((n) => n + 1)
    setVerdict(result)
    const t = tally.current
    if (result.kind === 'correct') {
      if (!t.recorded) {
        t.recorded = true
        recordAttempt({ course, level, mode: 'free', clean: !t.mistake && !t.helped })
      }
    } else if (result.kind === 'wrong') {
      // Unlesbares und richtig Gerechnetes, das noch nicht fertig ist, zählen nicht als Fehler
      t.mistake = true
      const id = result.error?.id
      if (id && !t.errors.has(id)) {
        t.errors.add(id)
        recordError(id)
      }
    }
    // Rückmeldung sichtbar machen, auch wenn die Bildschirm-Tastatur offen ist
    requestAnimationFrame(() => feedbackRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }))
  }

  return (
    <main className="space-y-6" style={{ paddingBottom: keyboardHeight }}>
      <TaskTopBar course={course} mix={mix} mode={mode} onCycleMode={cycle} />

      {focus && <FocusBanner focus={focus} />}
      <SkipNotice course={course} seed={seed} />

      <section className="scroll-mt-4 space-y-3" ref={introRef}>
        <TaskIntro course={course} mix={mix} taskRef={taskRef} functionLatex={plan.functionLatex} instruction={free.instruction ?? plan.instruction} note={plan.note} />
        {/* Bild des Tragwerks (M11); beim Pfeile setzen mit den gewählten Pfeilen */}
        {free.arrows && !picking ? (
          <StaticsFigure figure={free.arrows.figure(arrowChoice)} label="Dein Freikörperbild" />
        ) : (
          plan.statics && <StaticsFigure figure={plan.statics} />
        )}
        {/* Graph ablesen (M13 Schritt 5b-1): Der Graph ist die Aufgabe */}
        {plan.graph && <FunctionGraph graph={plan.graph} />}
      </section>

      {/* Bild zur Aufgabe (Vektoren): das des ersten Schritts, es zeigt nur Gegebenes */}
      {firstDrag && plan.steps[0].drawing ? (
        <DragPad
          step={firstDrag}
          drawing={plan.steps[0].drawing}
          at={dragAt}
          onMove={
            solved
              ? undefined
              : (next) => {
                  setDragAt(next)
                  if (free.drag && JSON.stringify(next) !== submittedRef.current) setVerdict(null)
                }
          }
        />
      ) : (
        plan.steps[0]?.drawing && <VectorFigure drawing={plan.steps[0].drawing} />
      )}
      {/* Bild „drei Skalen“ (Physik, Temperatur): die gefragte Skala mit Fragezeichen bis zur richtigen Antwort */}
      {free.quantity?.thermo && <ThermoScales figure={free.quantity.thermo} solved={solved} />}

      <section className="space-y-3" aria-label="Deine Antwort">
        {picking ? (
          <div className="space-y-3">
            <RichText text={free.picks!.prompt} className="block" />
            <PickPalette
              groups={free.picks!.groups}
              choice={pickChoice}
              disabled={picked !== null}
              marks={verdict?.marks ?? null}
              markTone={verdict?.kind === 'wrong' ? 'red' : 'amber'}
              onChange={(next) => {
                setPickChoice(next)
                if (arrowKey(next) !== submittedRef.current) setVerdict(null)
              }}
            />
          </div>
        ) : free.arrows ? (
          <div className="space-y-3">
            {picked?.explanation && <RichText text={`Das Modell: ${picked.explanation.short}`} className="block text-sm text-zinc-600" />}
            <RichText text={free.arrows.prompt} className="block" />
            <ArrowPalette
              groups={free.arrows.groups}
              choice={arrowChoice}
              disabled={solved}
              marks={verdict?.marks ?? null}
              markTone={verdict?.kind === 'wrong' ? 'red' : 'amber'}
              onChange={(next) => {
                setArrowChoice(next)
                if (!solved && arrowKey(next) !== submittedRef.current) setVerdict(null)
              }}
            />
          </div>
        ) : free.drag ? null : free.quantity ? (
          <NumberAnswer answer={free.quantity.answer} label={free.quantity.label} disabled={solved} onSubmit={(value, _text, unit) => submitQuantity(value, unit)} />
        ) : free.entries ? (
          <EntryInput
            groups={free.entries}
            keyboard={free.keyboard}
            readOnly={solved}
            marks={verdict?.marks ?? null}
            markTone={verdict?.kind === 'wrong' ? 'red' : 'amber'}
            onInput={(group, entry, value) => {
              entriesRef.current[group][entry] = value
              if (!solved && JSON.stringify(entriesRef.current) !== submittedRef.current) setVerdict(null)
            }}
            onSubmit={() => submit('')}
            onKeyboardHeight={setKeyboardHeight}
          />
        ) : (
          <div className="flex items-center gap-2 rounded-2xl border-2 border-zinc-200 bg-surface px-3 py-2 focus-within:border-accent-600">
            <span className="shrink-0 text-2xl">
              <Formula tex={free.answerLabel} />
            </span>
            <MathInput
              label={free.inputLabel}
              keyboard={free.keyboard}
              readOnly={solved}
              onInput={(value) => {
                setLatex(value)
                if (!solved && value !== submittedRef.current) setVerdict(null)
              }}
              onSubmit={submit}
              onKeyboardHeight={setKeyboardHeight}
            />
          </div>
        )}
        {/* Der Ziffernblock hat seinen eigenen Knopf „Prüfen“ */}
        {!solved && !free.quantity && !(picking && picked) && (
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => submit(latex)}
              className="flex-1 rounded-xl bg-accent-700 px-4 py-3 text-lg font-medium text-on-accent hover:bg-accent-800"
            >
              Prüfen
            </button>
            {/* Gleichungen mit Zahlen (M6 Schritt 4b-3): statt einer Zahl „keine Lösung" */}
            {free.noSolution && (
              <button
                type="button"
                onClick={() => submit(NO_SOLUTION_INPUT)}
                className="rounded-xl border-2 border-accent-700 px-4 py-3 text-lg font-medium text-accent-700 hover:bg-accent-50"
              >
                {free.noSolutionLabel ?? 'Keine Lösung'}
              </button>
            )}
          </div>
        )}
      </section>

      <div ref={feedbackRef} aria-live="polite">
        {/* Modell richtig gewählt: Erklärung und weiter zu den Pfeilen */}
        {picking && picked && (
          <Box tone="green" title={picked.title}>
            {picked.message && <RichText text={picked.message} />}
            {picked.explanation && <RichText text={picked.explanation[detail]} className="text-zinc-800" />}
            <button
              type="button"
              onClick={() => {
                setPickDone(true)
                setVerdict(null)
                submittedRef.current = null
                requestAnimationFrame(() => introRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
              }}
              className="w-full rounded-xl bg-accent-700 px-4 py-3 text-lg font-medium text-on-accent hover:bg-accent-800"
            >
              {free.picks!.next}
            </button>
          </Box>
        )}
        {verdict && (
          // Zieh-Aufgabe ohne eindeutiges Ergebnis: die Rechnung mit der eigenen Stelle statt eines Ergebnisses
          <Feedback
            key={free.quantity ? checks : undefined}
            verdict={verdict}
            resultLatex={free.drag ? '' : (plan.resultLatex ?? '')}
            resultNote={plan.resultNote}
            resultDrawing={free.drag ? undefined : plan.resultDrawing}
            resultStatics={plan.resultStatics}
            tangent={plan.resultTangent}
            mirror={plan.resultMirror}
            factors={plan.resultFactors}
            ladder={plan.resultLadder}
            graph={plan.resultGraph}
            motion={plan.resultMotion}
            diagram={plan.resultDiagram}
            secant={plan.resultSecant}
            angle={plan.resultAngle}
            forces={plan.resultForces}
            detail={detail}
            mode={mode}
          />
        )}
      </div>

      {solved && !mix && <LevelUpSuggestion course={course} level={level} mode="free" />}

      {solved ? (
        <div className="space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row">
            <a
              href={nextTaskHref(course, level, 'free', focus, mix)}
              className="flex-1 rounded-xl bg-accent-700 px-4 py-3 text-center text-lg font-medium text-on-accent hover:bg-accent-800"
            >
              Nächste Aufgabe
            </a>
            <a
              href={mix ? mixHref(mix) : courseHref(course)}
              className="flex-1 rounded-xl border border-zinc-300 px-4 py-3 text-center text-lg font-medium hover:bg-zinc-50"
            >
              Zur Übersicht
            </a>
          </div>
          <TaskCardLinks ids={plan.cards} />
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {!hintOpen && plan.ruleHint && (
            <button type="button" onClick={() => setHintOpen(true)} className="rounded-xl px-3 py-2.5 font-medium text-amber-800 hover:bg-amber-50">
              Tipp anzeigen
            </button>
          )}
          {/* Ziffern-Tipp (M11): zählt wie der Tipp nicht als Hilfe */}
          {!digitsOpen && free.digits && (
            <button type="button" onClick={() => setDigitsOpen(true)} className="rounded-xl px-3 py-2.5 font-medium text-amber-800 hover:bg-amber-50">
              Ziffern zeigen
            </button>
          )}
          {revealed === 0 && (
            <button
              type="button"
              onClick={() => {
                tally.current.helped = true
                setRevealed(1)
              }}
              className="rounded-xl px-3 py-2.5 font-medium text-accent-700 hover:bg-accent-50"
            >
              Lösungsweg aufdecken
            </button>
          )}
          <CardSheetButton ids={plan.cards} title={plan.cards.length === 1 ? 'Lernkarte zu dieser Aufgabe' : 'Lernkarten zu dieser Aufgabe'}
            task={plan.expr}
          />
          <a href={taskHref(course, taskRef, 'guided', focus, mix)} className="rounded-xl px-3 py-2.5 font-medium text-accent-700 hover:bg-accent-50">
            Geführt lösen
          </a>
        </div>
      )}

      {hintOpen && !solved && plan.ruleHint && (
        <div className="rounded-2xl bg-amber-50 px-4 py-3 text-zinc-800">
          <p className="mb-1 text-sm font-semibold text-amber-800">Tipp</p>
          <RichText text={plan.ruleHint.short} />
        </div>
      )}

      {digitsOpen && !solved && free.digits && <DigitsHint digits={free.digits} />}

      {solved && revealed === 0 && (
        <button type="button" onClick={() => setRevealed(1)} className="rounded-xl px-3 py-2.5 font-medium text-accent-700 hover:bg-accent-50">
          Lösungsweg ansehen
        </button>
      )}

      {revealed > 0 && (
        <SolutionPath
          // Schätzen (M11) gehört nicht zum Lösungsweg: Dort zählt jede Antwort. Pfeile setzen: je Anschluss ein Schritt
          steps={(free.solution ?? plan.steps).filter((st) => !st.estimate)}
          revealed={revealed}
          resultLatex={plan.resultLatex ?? ''}
          resultText={plan.resultLatex === undefined ? plan.resultText : undefined}
          resultDrawing={plan.resultDrawing}
          resultStatics={plan.resultStatics}
          resultMirror={plan.resultMirror}
          resultFactors={plan.resultFactors}
          resultLadder={plan.resultLadder}
          resultGraph={plan.resultGraph}
          resultMotion={plan.resultMotion}
          resultDiagram={plan.resultDiagram}
          resultSecant={plan.resultSecant}
          resultAngle={plan.resultAngle}
          resultForces={plan.resultForces}
          mode={mode}
          onNext={() => setRevealed((n) => n + 1)}
        />
      )}

      <TaskFooter course={course} taskRef={taskRef} skipHref={solved ? null : nextTaskHref(course, level, 'free', focus, mix)} />
    </main>
  )
}

type FeedbackProps = {
  verdict: FreeVerdict
  resultLatex: string
  resultNote?: string
  resultDrawing?: VectorDrawing
  resultStatics?: StaticsFigureData
  // Bild „Tangente und Steigung“ (Ableiten, M13 Schritt 4b-2) mit der eigenen Ableitung
  tangent?: TangentInput
  // Bild „Spiegeln“ (Umkehrfunktion, M13 Schritt 5a-4), wenn die Antwort stimmt
  mirror?: MirrorInput
  // Bild „Faktoren zählen“ (Potenzgesetze ohne n, M13 Schritt 5c-2c), wenn die Antwort stimmt
  factors?: FactorFigure
  // Bild „Hochzahlen-Leiter“ (Logarithmengesetze Stufe 1, M13 Schritt 5c-3c), wenn die Antwort stimmt
  ladder?: LadderFigure
  // Graph mit den abgelesenen Maßen (Graph ablesen, M13 Schritt 5b-1), wenn die Antwort stimmt
  graph?: GraphFigure
  // Bild „Bewegung abspielen“ (Physik, M10 Schritt 2a-1), wenn die Antwort stimmt
  motion?: MotionFigureData
  // Diagramm zum Verschieben (Physik, M10 Schritt 4a-1), wenn die Antwort stimmt
  diagram?: DiagramFigureData
  // Sekante wird zur Tangente (Physik, M10 Schritt 4a-2), wenn die Antwort stimmt
  secant?: SecantFigureData
  // Stütze drehen (Ausnahmewinkel, M11 Schritt 3c-3), wenn die Antwort stimmt
  angle?: AngleSweep
  // Freikörperbild zum Ergebnis (Physik, seit M10 Schritt 3a-3 auch frei), wenn die Antwort stimmt
  forces?: ForceFigureData
  detail: ExplanationDetail
  mode: ExplanationMode
}

function Feedback({ verdict, resultLatex, resultNote, resultDrawing, resultStatics, tangent, mirror, factors, ladder, graph, motion, diagram, secant, angle, forces, detail, mode }: FeedbackProps) {
  const [whyOpen, setWhyOpen] = useState(false)
  const tone = verdict.kind === 'correct' ? 'green' : verdict.kind === 'wrong' ? 'red' : 'amber'
  return (
    <Box tone={tone} title={verdict.title}>
      {verdict.kind === 'correct' && (
        <>
          {resultLatex && (
            <>
              {mode !== 'off' && <p>Zusammengefasst:</p>}
              <div data-testid="result">
                <FitWidth className="text-xl">
                  <Formula tex={resultLatex} />
                </FitWidth>
              </div>
            </>
          )}
          {resultNote && <RichText text={resultNote} className="text-zinc-700" />}
          {resultDrawing && <VectorFigure drawing={resultDrawing} />}
          {resultStatics && <StaticsFigure figure={resultStatics} label="Freikörperbild mit den Lagerkräften" />}
          {mirror && <MirrorGraph input={mirror} />}
          {factors && <FactorCount figure={factors} />}
          {ladder && <ExponentLadder figure={ladder} />}
          {graph && <FunctionGraph graph={graph} />}
          {motion && <MotionFigure figure={motion} />}
          {diagram && <DiagramFigure figure={diagram} />}
          {secant && <SecantFigure figure={secant} />}
          {angle && <AngleFigure sweep={angle} />}
          {forces && <ForceFigure figure={forces} />}
        </>
      )}
      {verdict.error && (
        <p>
          Typischer Fehler: <RichText text={`${verdict.error.name}.`} className="font-medium" inline />
        </p>
      )}
      {verdict.message && <RichText text={verdict.message} />}
      {verdict.explanation && <RichText text={verdict.explanation[detail]} className="text-zinc-800" />}
      {verdict.error &&
        (whyOpen ? (
          <RichText text={verdict.error.why[detail]} className="text-zinc-800" />
        ) : (
          <button
            type="button"
            onClick={() => setWhyOpen(true)}
            className="rounded-xl border border-red-200 bg-surface px-4 py-2.5 font-medium text-red-800 hover:bg-red-100"
          >
            Warum ist das falsch?
          </button>
        ))}
      {/* Graph der eigenen Ableitung neben der Steigung der Tangente: rot, wo er nicht passt */}
      {tangent && verdict.answer && <TangentGraph input={tangent} user={verdict.answer} wrong={verdict.kind !== 'correct'} />}
    </Box>
  )
}

const TONES = {
  green: { box: 'bg-green-50', title: 'text-green-800' },
  red: { box: 'bg-red-50', title: 'text-red-800' },
  amber: { box: 'bg-amber-50', title: 'text-amber-900' },
}

function Box({ tone, title, children }: { tone: keyof typeof TONES; title: string; children: ReactNode }) {
  return (
    <div className={`animate-step-in space-y-3 rounded-2xl p-4 ${TONES[tone].box}`}>
      <p className={`text-lg font-semibold ${TONES[tone].title}`}>
        {tone === 'green' && <CheckBadge />}
        {title}
      </p>
      {children}
    </div>
  )
}

// Ziffern-Tipp (M11 Schritt 1b-2a): je Größe das Vorzeichen und die Ziffern in Kästchen, ohne Komma und Einheit, wie die
// „Lösungsstellen“ der Übungsblätter
function DigitsHint({ digits }: { digits: NonNullable<FreeTask['digits']> }) {
  return (
    <div className="space-y-3 rounded-2xl bg-amber-50 px-4 py-3 text-zinc-800" data-testid="digits-hint">
      <div>
        <p className="text-sm font-semibold text-amber-800">Ziffern der Ergebnisse</p>
        <p className="text-sm text-zinc-600">Nur die Ziffern, ohne Komma, Einheit und Nullen am Anfang, wie die Lösungsstellen der Übungsblätter.</p>
      </div>
      <ul className="space-y-2">
        {digits.map((d) => (
          <li key={d.label} className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="min-w-12 text-lg">
              <Formula tex={d.label} />
            </span>
            <span className="w-24 text-sm text-zinc-600">{d.negative ? 'negativ' : d.digits === '0' ? 'null' : 'positiv'}</span>
            <span className="sr-only">Ziffern {d.digits.split('').join(' ')}</span>
            <span className="flex gap-1" aria-hidden="true" data-testid="digits">
              {d.digits.split('').map((digit, i) => (
                <span key={i} className="inline-flex h-8 w-7 items-center justify-center rounded-md border border-amber-300 bg-surface font-mono text-lg tabular-nums">
                  {digit}
                </span>
              ))}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

// Lösungsweg aus dem geführten Modus, Schritt für Schritt aufgedeckt
function SolutionPath({
  steps,
  revealed,
  resultLatex,
  resultText,
  resultDrawing,
  resultStatics,
  resultMirror,
  resultFactors,
  resultLadder,
  resultGraph,
  resultMotion,
  resultDiagram,
  resultSecant,
  resultAngle,
  resultForces,
  mode,
  onNext,
}: {
  steps: readonly GuidedStep[]
  revealed: number
  resultLatex: string
  // Ergebnis als Text mit Formeln, wenn es keine einzelne Formel ist (M11: alle Lagerkräfte)
  resultText?: string
  resultDrawing?: VectorDrawing
  resultStatics?: StaticsFigureData
  resultMirror?: MirrorInput
  resultFactors?: FactorFigure
  resultLadder?: LadderFigure
  resultGraph?: GraphFigure
  resultMotion?: MotionFigureData
  resultDiagram?: DiagramFigureData
  resultSecant?: SecantFigureData
  resultAngle?: AngleSweep
  resultForces?: ForceFigureData
  mode: ExplanationMode
  onNext: () => void
}) {
  const done = revealed > steps.length
  return (
    <section className="space-y-3" aria-label="Lösungsweg">
      <h2 className="text-xl font-semibold">Lösungsweg</h2>
      <ol className="space-y-3">
        {steps.slice(0, revealed).map((step) => {
          const answer = step.choices.find((c) => c.correct)!
          return (
            <li key={step.id} className="animate-step-in space-y-2 rounded-2xl border border-zinc-200 p-4">
              <RichText text={step.title} className="block text-sm font-medium text-accent-700" inline />
              <RichText text={step.question} className="block font-medium" />
              <div className="rounded-xl bg-accent-50 px-3 py-2">
                <FitWidth className="text-lg">
                  <RichText text={answer.content} inline />
                  {answer.caption && <RichText text={answer.caption} className="mt-1 block text-[0.78em] text-zinc-600" inline />}
                </FitWidth>
                {answer.drawing && <VectorFigure drawing={answer.drawing} compact label={answer.content.replace(/\$/g, '')} />}
                {/* Ausschnitt am Anschluss (Freischneiden, M11 Schritt 2b-2) */}
                {answer.statics && <StaticsFigure figure={answer.statics} label={`Freigeschnitten: ${answer.content.replace(/\$/g, '')}`} />}
              </div>
              {mode !== 'off' && <RichText text={step.explanation[mode]} className="text-zinc-700" />}
            </li>
          )
        })}
      </ol>
      {done ? (
        <div className="space-y-2 rounded-2xl bg-accent-50 px-4 py-4" aria-label="Ergebnis">
          {resultText !== undefined ? (
            <RichText text={resultText} className="text-xl font-medium" />
          ) : (
            <FitWidth className="text-xl">
              <Formula tex={resultLatex} />
            </FitWidth>
          )}
          {resultDrawing && <VectorFigure drawing={resultDrawing} />}
          {resultStatics && <StaticsFigure figure={resultStatics} label="Freikörperbild mit den Lagerkräften" />}
          {resultMirror && <MirrorGraph input={resultMirror} />}
          {resultFactors && <FactorCount figure={resultFactors} />}
          {resultLadder && <ExponentLadder figure={resultLadder} />}
          {resultGraph && <FunctionGraph graph={resultGraph} />}
          {resultMotion && <MotionFigure figure={resultMotion} />}
          {resultDiagram && <DiagramFigure figure={resultDiagram} />}
          {resultSecant && <SecantFigure figure={resultSecant} />}
          {resultAngle && <AngleFigure sweep={resultAngle} />}
          {resultForces && <ForceFigure figure={resultForces} />}
        </div>
      ) : (
        <button
          type="button"
          onClick={onNext}
          className="w-full rounded-xl border border-accent-600 px-4 py-3 text-lg font-medium text-accent-800 hover:bg-accent-50"
        >
          {revealed === steps.length ? 'Ergebnis zeigen' : 'Nächster Schritt'}
        </button>
      )}
    </section>
  )
}
