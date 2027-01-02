import { useMemo, useState } from 'react'
import { findError, isErrorOf } from '../../engine/errorCatalog.ts'
import { type Card, type CardExample as Example, type ChemCardExample, type FunctionCardExample, type LimitCardExample, type MathCardExample, type MechCardExample, type PhysCardExample, type VectorCardExample, type WkCardExample, examplesFor, isChemExample, isFunctionExample, isPowerExample, type PowerCardExample, isRootExample, type RootCardExample, isLogExample, type LogCardExample, isCurveExample, type CurveCardExample, isTangentExample, type TangentCardExample, isDiscExample, type DiscCardExample, isLimitExample, isMechExample, isPhysExample, isVectorExample, isWkExample } from '../../engine/explain/cards.ts'
import { buildMechTask } from '../../engine/mech/mechEngine.ts'
import { physCardExample } from '../../engine/phys/engine.ts'
import { thermoAllKnown } from '../../engine/phys/thermo.ts'
import { ThermoScales } from '../phys/ThermoScales.tsx'
import { NumberLine } from '../phys/NumberLine.tsx'
import { SeriesChart } from '../phys/SeriesChart.tsx'
import { MotionFigure } from '../phys/MotionFigure.tsx'
import { DiagramFigure } from '../phys/DiagramFigure.tsx'
import { AngleFigure } from '../mech/AngleFigure.tsx'
import { SecantFigure } from '../phys/SecantFigure.tsx'
import { ForceFigure } from '../phys/ForceFigure.tsx'
import { GaussCurve } from '../phys/GaussCurve.tsx'
import { TargetFigure } from '../phys/TargetFigure.tsx'
import { gaussAllShown } from '../../engine/phys/deviation.ts'
import { seriesAllShown } from '../../engine/phys/series.ts'
import { wkCardExample } from '../../engine/wk/engine.ts'
import { UnitChain } from '../phys/UnitChain.tsx'
import { StaticsFigure } from '../draw/StaticsFigure.tsx'
import { buildLimitTask } from '../../engine/analysis/limitTasks.ts'
import { buildInverseTask } from '../../engine/analysis/inverseTasks.ts'
import { buildDomainTask } from '../../engine/analysis/domainTasks.ts'
import { buildWaveTask, waveBlockOf } from '../../engine/analysis/waveTasks.ts'
import { buildCurveTask } from '../../engine/curve/curveTasks.ts'
import { buildTangentTask } from '../../engine/curve/tangentTasks.ts'
import { DISC_NUMBER, buildDiscTask } from '../../engine/curve/discTasks.ts'
import { planPowerTask } from '../../engine/powers/powerEngine.ts'
import { planRootTask } from '../../engine/roots/rootEngine.ts'
import { planLogTask } from '../../engine/logs/logEngine.ts'
import type { GuidedTaskBase } from '../../engine/guided/types.ts'
import { buildVectorTask } from '../../engine/linalg/vectorTasks.ts'
import { blockSeed } from '../../engine/tasks/taskNumber.ts'
import { FalkScheme } from '../draw/FalkScheme.tsx'
import { JordanScheme } from '../draw/JordanScheme.tsx'
import { SarrusScheme } from '../draw/SarrusScheme.tsx'
import { VectorFigure } from '../draw/VectorFigure.tsx'
import { FunctionGraph } from '../draw/FunctionGraph.tsx'
import { TangentGraph } from '../draw/TangentGraph.tsx'
import { CurveSketch } from '../draw/CurveSketch.tsx'
import { SetLines } from '../draw/SetLines.tsx'
import { MirrorGraph } from '../draw/MirrorGraph.tsx'
import { ExponentLadder } from '../draw/ExponentLadder.tsx'
import { FactorCount } from '../draw/FactorCount.tsx'
import { cardExample, exampleTangent } from '../../engine/explain/example.ts'
import type { Expr } from '../../engine/expr/types.ts'
import { useProgress } from '../../state/progress.ts'
import { useSettings } from '../../state/settings.ts'
import { ErrorShape } from '../ErrorShape.tsx'
import { FitWidth } from '../FitWidth.tsx'
import { Formula } from '../Formula.tsx'
import { RichText } from '../RichText.tsx'
import { AVAILABLE_COURSES, type Course, courseOfCards, playableLevel, savedLevel } from '../catalog.ts'
import { practiceHref } from '../routes.ts'
import { FigureById } from '../FigureById.tsx'

// Inhalt einer Lernkarte: Formel, Merksatz, wann man die Regel braucht, ein durchgerechnetes
// Beispiel (von der Engine; bei Wissenskarten in Chemie als Text) und die typischen Fehler. Karten
// ohne Formel (Wissenskarten) haben keinen Formel-Kasten.
// heading: Ebene der Abschnitts-Überschriften; practice: Knöpfe „Gezielt üben" zeigen
// (nicht innerhalb einer Aufgabe, sonst ginge sie verloren); task: die Aufgabe, aus der die
// Karte geöffnet wurde (deren Teile kommen nicht als Beispiel)

type Heading = 'h2' | 'h3' | 'h4'
type Props = { card: Card; heading: Heading; practice: boolean; task?: Expr }

export function CardBody({ card, heading: H, practice, task }: Props) {
  const headingClass = 'text-sm font-semibold text-accent-700'
  return (
    <div className="space-y-6">
      {card.formulas.length > 0 && (
        <div className="space-y-2 rounded-2xl bg-accent-50 px-4 py-4" aria-label="Formel">
          {card.formulas.map((tex, i) => (
            <FitWidth key={i} className="text-xl">
              <Formula tex={tex} />
            </FitWidth>
          ))}
        </div>
      )}

      <section className="space-y-2">
        <H className={headingClass}>Merksatz</H>
        <RichText text={card.memo} className="text-lg font-medium" />
        {card.note && <RichText text={card.note} className="text-zinc-600" />}
      </section>

      {card.figures?.map((id) => <FigureById key={id} id={id} />)}

      {card.when && (
        <section className="space-y-2">
          <H className={headingClass}>Wann brauchst du sie?</H>
          <RichText text={card.when} className="text-zinc-700" />
        </section>
      )}

      <CardExample key={card.id} examples={examplesFor(card, task)} heading={H} headingClass={headingClass} />

      {card.errors.length > 0 && <CardErrors card={card} heading={H} headingClass={headingClass} practice={practice} />}
    </div>
  )
}

function CardExample({ examples, heading: H, headingClass }: { examples: readonly Example[]; heading: Heading; headingClass: string }) {
  const [index, setIndex] = useState(0)
  const current = examples[index]
  return (
    <section className="space-y-3" aria-label="Beispiel">
      <div className="flex items-baseline justify-between gap-3">
        <H className={headingClass}>Beispiel</H>
        {examples.length > 1 && (
          <p className="text-sm text-zinc-500">
            {index + 1} von {examples.length}
          </p>
        )}
      </div>
      {isChemExample(current) ? (
        <ChemExample key={index} example={current} />
      ) : isVectorExample(current) ? (
        <VectorExample key={index} example={current} />
      ) : isLimitExample(current) ? (
        <LimitExample key={index} example={current} />
      ) : isFunctionExample(current) ? (
        <FunctionExample key={index} example={current} />
      ) : isMechExample(current) ? (
        <MechExample key={index} example={current} />
      ) : isPhysExample(current) ? (
        <PhysExample key={index} example={current} />
      ) : isWkExample(current) ? (
        <WkExample key={index} example={current} />
      ) : isPowerExample(current) ? (
        <PowerExample key={index} example={current} />
      ) : isRootExample(current) ? (
        <RootExample key={index} example={current} />
      ) : isLogExample(current) ? (
        <LogExample key={index} example={current} />
      ) : isCurveExample(current) ? (
        <CurveExample key={index} example={current} />
      ) : isTangentExample(current) ? (
        <TangentExample key={index} example={current} />
      ) : isDiscExample(current) ? (
        <DiscExample key={index} example={current} />
      ) : (
        <WorkedExample key={index} example={current} />
      )}
      {examples.length > 1 && (
        <button
          type="button"
          onClick={() => setIndex((i) => (i + 1) % examples.length)}
          className="rounded-xl border border-accent-600 px-4 py-2.5 font-medium text-accent-800 hover:bg-accent-50"
        >
          Anderes Beispiel
        </button>
      )}
    </section>
  )
}

// Von der Engine durchgerechnet (Mathe)
function WorkedExample({ example: e }: { example: MathCardExample }) {
  const example = useMemo(() => cardExample(e), [e])
  // Ableiten (M13 Schritt 4b-2): Bild „Tangente und Steigung“ unter dem Rechenweg
  const tangent = useMemo(() => exampleTangent(e, example.result), [e, example])
  return (
    <>
      <FitWidth className="text-xl">
        <Formula tex={example.functionLatex} />
      </FitWidth>
      <ol className="space-y-3 border-l-2 border-accent-200 pl-4">
        {example.lines.map((line, i) => (
          <li key={i} className="space-y-1">
            <RichText text={line.label} className="text-sm text-zinc-600" inline />
            <FitWidth className="text-lg">
              <Formula tex={line.latex} />
            </FitWidth>
          </li>
        ))}
      </ol>
      {tangent && <TangentGraph input={tangent} />}
    </>
  )
}

// Vektoren (M7): Aufgabe des Baukastens mit Bild und den Zeilen des Rechenwegs, von der Engine gerechnet
function VectorExample({ example }: { example: VectorCardExample }) {
  const task = useMemo(() => buildVectorTask({ level: example.vector.level, seed: blockSeed('rechnen', example.vector.seed) }, example.vector.kind), [example])
  // Falk-Schema (Schritt 8b): das des ganzen Produkts, also des letzten Schritts mit Schema
  const falk = task.steps.findLast((s) => s.falk)?.falk
  // Sarrus (Schritt 9b): nur bei genau einem Schritt mit Sarrus (sonst wäre unklar, welche Determinante gemeint ist)
  const sarrusSteps = task.steps.filter((s) => s.sarrus)
  const sarrus = sarrusSteps.length === 1 ? sarrusSteps[0].sarrus : undefined
  // Gauß-Jordan (Schritt 12c): hängt am letzten Schritt des Verfahrens
  const jordan = task.steps.find((s) => s.jordan)?.jordan
  // Bild: zum Ergebnis oder (Gauß, Schritt 10b) das des ersten Schritts mit Bild nach der Antwort
  const picture = example.vector.picture === 'step' ? task.steps.find((s) => s.solvedDrawing)?.solvedDrawing : task.resultDrawing
  return (
    <>
      <RichText text={task.instruction} className="text-lg font-medium" />
      {task.functionLatex && (
        <FitWidth className="text-lg">
          <Formula tex={task.functionLatex} />
        </FitWidth>
      )}
      {picture && <VectorFigure drawing={picture} />}
      {falk && <FalkScheme falk={falk} done />}
      {sarrus && <SarrusScheme sarrus={sarrus} done />}
      {jordan && <JordanScheme jordan={jordan} />}
      <ol className="space-y-3 border-l-2 border-accent-200 pl-4">
        {task.steps.map((step) => (
          <li key={step.id} className="space-y-1">
            <RichText text={step.title} className="text-sm text-zinc-600" inline />
            {(Array.isArray(step.established) ? step.established : step.established ? [step.established] : []).map((line, i) => (
              <FitWidth key={i} className="text-lg">
                <Formula tex={line} />
              </FitWidth>
            ))}
          </li>
        ))}
      </ol>
    </>
  )
}

// Grenzwerte (M13 Schritt 3a): Aufgabe des Baukastens mit den Zeilen des Rechenwegs, von der Engine gerechnet
function LimitExample({ example }: { example: LimitCardExample }) {
  const task = useMemo(() => buildLimitTask({ level: example.limit.level, seed: blockSeed(example.limit.block, example.limit.seed) }, example.limit.kind), [example])
  return <TaskLines task={task} />
}

// Potenzgesetze (M13 Schritt 5c-2a): Aufgabe des Baukastens mit den Zeilen des Rechenwegs, von der Engine gerechnet
function PowerExample({ example }: { example: PowerCardExample }) {
  const { level, family, seed } = example.pot
  const task = useMemo(() => planPowerTask({ level, seed: blockSeed('potenzgesetze', seed) }, undefined, family), [level, family, seed])
  // seit M13 Schritt 5c-2c mit dem Bild „Faktoren zählen“ unter dem Rechenweg (nur Aufgaben ohne n)
  return (
    <>
      <TaskLines task={task} />
      {task.resultFactors && <FactorCount figure={task.resultFactors} />}
    </>
  )
}

// Wurzelgesetze (M13 Schritt 5c-2b): Aufgabe des Baukastens mit den Zeilen des Rechenwegs, von der Engine gerechnet
function RootExample({ example }: { example: RootCardExample }) {
  const { level, family, seed } = example.wg
  const task = useMemo(() => planRootTask({ level, seed: blockSeed('wurzelgesetze', seed) }, undefined, family), [level, family, seed])
  return <TaskLines task={task} />
}

// Logarithmengesetze (M13 Schritt 5c-3a): Aufgabe des Baukastens mit den Zeilen des Rechenwegs, von der Engine gerechnet
// seit M13 Schritt 5c-3c mit dem Bild „Hochzahlen-Leiter“ unter dem Rechenweg (Beispiele der Stufe 1)
function LogExample({ example }: { example: LogCardExample }) {
  const { level, family, seed } = example.logs
  const task = useMemo(() => planLogTask({ level, seed: blockSeed('logarithmengesetze', seed) }, undefined, family), [level, family, seed])
  return (
    <>
      <TaskLines task={task} />
      {task.resultLadder && <ExponentLadder figure={task.resultLadder} />}
    </>
  )
}

// Funktion untersuchen (M13 Schritt 6a-1): Aufgabe des Baukastens mit den Zeilen des Rechenwegs, von der Engine gerechnet
function CurveExample({ example }: { example: CurveCardExample }) {
  const { questions, level, seed } = example.unt
  const task = useMemo(() => buildCurveTask({ level, seed: blockSeed(questions[0], seed) }, questions), [questions, level, seed])
  // seit M13 Schritt 6a-3 mit dem Bild „Graph entsteht mit“ (alle Merkmale und die Kurve) unter dem Rechenweg
  return (
    <>
      <TaskLines task={task} />
      {task.resultSketch && <CurveSketch input={task.resultSketch} />}
    </>
  )
}

// Tangenten (M13 Schritt 7a): Rechenweg, darunter der Graph mit den Tangenten (zeigt TaskLines)
function TangentExample({ example }: { example: TangentCardExample }) {
  const { level, seed, family, kind } = example.tan
  const task = useMemo(() => buildTangentTask({ level, seed: blockSeed('tangenten', seed) }, family, kind), [level, seed, family, kind])
  return <TaskLines task={task} />
}

// Kurvendiskussion mit e und ln (M13 Schritt 8a-1): Rechenweg, darunter der Graph mit Nullstellen, Monotonie und Extrema (zeigt TaskLines)
function DiscExample({ example }: { example: DiscCardExample }) {
  const { level, seed, family, questions } = example.disk
  const task = useMemo(() => buildDiscTask({ level, seed: blockSeed(DISC_NUMBER, seed) }, family, questions), [level, seed, family, questions])
  return <TaskLines task={task} />
}

// Funktionen (M13 Schritt 5a-1): Aufgabe des Baukastens mit den Zeilen des Rechenwegs, von der Engine gerechnet
// seit M13 Schritt 5a-3 auch Aufgaben zu Definitionsbereich und Wertemenge, mit dem Bild „Zahlengerade“; seit 5a-4 mit dem Bild
// „Spiegeln“ (Umkehrfunktion) bzw. dem Graphen mit den Balken (Wertemenge); seit 5b-1 Graph ablesen (der Graph mit den
// abgelesenen Maßen steht unter dem Rechenweg, TaskLines; seit M14 Schritt 4 aus dem Baustein der Art)
function FunctionExample({ example }: { example: FunctionCardExample }) {
  const task = useMemo(() => {
    const e = example.fkt
    if (e.family === 'ablesen') return buildWaveTask({ level: e.level, seed: blockSeed(waveBlockOf(e.kind), e.seed) }, e.kind)
    return e.family === 'bereiche' ? buildDomainTask({ level: e.level, seed: blockSeed('bereiche', e.seed) }, e.kind) : buildInverseTask({ level: e.level, seed: blockSeed('umkehr', e.seed) }, e.family)
  }, [example])
  return (
    <>
      <TaskLines task={task} />
      {'resultSets' in task && task.resultSets && <SetLines figure={task.resultSets} />}
      {'resultMirror' in task && task.resultMirror && <MirrorGraph input={task.resultMirror} />}
    </>
  )
}

// Technische Mechanik (M11): Aufgabe des Baukastens mit Bild, Rechenweg und Freikörperbild, von der Engine gerechnet
function MechExample({ example }: { example: MechCardExample }) {
  const task = useMemo(() => buildMechTask({ level: example.mech.level, seed: blockSeed(example.mech.block, example.mech.seed) }), [example])
  // „Welcher Pfeil ist falsch?“ (Schritt 2b-1): das geprüfte Freikörperbild mit dem falschen Pfeil in Rot
  const check = task.steps.find((s) => s.statics && s.statics.kind !== 'truss' && s.choices.some((c) => c.arrow !== undefined))
  const wrong = check?.choices.find((c) => c.correct)?.arrow
  return (
    <>
      <StaticsFigure figure={task.statics} />
      {check?.statics && wrong && <StaticsFigure figure={check.statics} label="Freikörperbild mit einem falschen Pfeil (rot)" tap={{ labels: new Set(), onTap: () => {}, found: wrong }} />}
      {/* „An welchem Knoten geht es weiter?“ (Fachwerke) hat kein Ergebnis zum Aufschreiben */}
      <TaskLines task={{ ...task, steps: task.steps.filter((s) => !s.id.startsWith('wahl-')) }} />
      <RichText text={task.resultText ?? ''} className="text-lg" />
      <StaticsFigure figure={task.resultStatics} label={task.resultStatics.kind === 'truss' ? undefined : 'Freikörperbild mit den Lagerkräften'} />
      {'resultAngle' in task && task.resultAngle && <AngleFigure sweep={task.resultAngle} />}
    </>
  )
}

// Physik (M10): Rechnung des Baukastens mit Rechenweg und, bei Umrechnungen, der gekürzten Kette, bei Temperaturen den drei
// Skalen mit allen Werten, bei Genauigkeit und Runden dem Zahlenstrahl, bei Messreihen dem Bild „Messreihe“, bei
// Messabweichungen Zielscheibe bzw. Gauß-Kurve, bei Skalaren und Vektoren der fertigen Pfeilkette bzw. dem Kreisbogen, bei
// Bewegungen dem Bild „Bewegung abspielen“, bei Kräften dem Freikörperbild
function PhysExample({ example }: { example: PhysCardExample }) {
  const { course, kind, level, seed, sub } = example.phys
  const task = useMemo(() => physCardExample(course, kind, level, seed, sub)?.task, [course, kind, level, seed, sub])
  if (!task) return null
  const chain = task.steps.at(-1)?.chain
  const thermo = task.steps.at(-1)?.thermo
  const line = task.steps.at(-1)?.numberLine
  const series = task.steps.findLast((s) => s.series)?.series
  // Messabweichungen: Zielscheibe (auch die richtige Scheibe einer Auswahl) und Gauß-Kurve des letzten Schritts
  const target = task.steps.findLast((s) => s.target)?.target ?? task.steps.at(-1)?.choices.find((c) => c.correct && c.target)?.target
  const gauss = task.steps.findLast((s) => s.gauss)?.gauss
  return (
    <>
      <TaskLines task={task} />
      {chain && <UnitChain chain={chain} solved />}
      {thermo && <ThermoScales figure={thermoAllKnown(thermo)} solved />}
      {line && <NumberLine figure={line} />}
      {series && <SeriesChart figure={seriesAllShown(series)} solved />}
      {target && <TargetFigure figure={target} solved />}
      {gauss && <GaussCurve figure={gaussAllShown(gauss)} solved />}
      {task.resultDrawing && <VectorFigure drawing={task.resultDrawing} />}
      {task.resultMotion && <MotionFigure figure={task.resultMotion} />}
      {task.resultDiagram && <DiagramFigure figure={task.resultDiagram} />}
      {task.resultSecant && <SecantFigure figure={task.resultSecant} />}
      {/* Kräfte (Schritt 3a-1): das fertige Freikörperbild bzw. bei der Gegenkraft die Kraft in der Szene */}
      {(task.resultForces ?? task.steps[0]?.forces) && <ForceFigure figure={task.resultForces ?? task.steps[0].forces!} />}
      {/* Federn (Schritt 3b-3): Kennlinie aus Diagramm oder Messreihe */}
      {task.resultGraph && <FunctionGraph graph={task.resultGraph} />}
    </>
  )
}

// Werkstoffkunde (M5): Rechnung des Baukastens mit Rechenweg
function WkExample({ example }: { example: WkCardExample }) {
  const { course, kind, level, seed, sub } = example.wk
  const task = useMemo(() => wkCardExample(course, kind, level, seed, sub)?.task, [course, kind, level, seed, sub])
  if (!task) return null
  return (
    <>
      <TaskLines task={task} />
      {task.resultText && <RichText text={task.resultText} className="text-lg font-medium" />}
    </>
  )
}

function TaskLines({ task }: { task: GuidedTaskBase }) {
  return (
    <>
      <RichText text={task.instruction} className="text-lg font-medium" />
      {task.functionLatex && (
        <FitWidth className="text-lg">
          <Formula tex={task.functionLatex} />
        </FitWidth>
      )}
      {task.note && <RichText text={task.note} className="text-zinc-700" />}
      <ol className="space-y-3 border-l-2 border-accent-200 pl-4">
        {task.steps.map((step) => (
          <li key={step.id} className="space-y-1">
            <RichText text={step.title} className="text-sm text-zinc-600" inline />
            {(Array.isArray(step.established) ? step.established : step.established ? [step.established] : []).map((line, i) => (
              <FitWidth key={i} className="text-lg">
                <Formula tex={line} />
              </FitWidth>
            ))}
          </li>
        ))}
      </ol>
      {task.resultLatex && (
        <FitWidth className="text-lg">
          <Formula tex={task.resultLatex} />
        </FitWidth>
      )}
      {task.resultGraph && <FunctionGraph graph={task.resultGraph} />}
    </>
  )
}

// Wissenskarte (Chemie): Aufgabe als Text, Lösung in Zeilen mit Beschriftung und optional einer Formel
function ChemExample({ example }: { example: ChemCardExample }) {
  return (
    <>
      <RichText text={example.chemTask} className="text-lg font-medium" />
      <ol className="space-y-3 border-l-2 border-accent-200 pl-4">
        {example.lines.map((line, i) => (
          <li key={i} className="space-y-1">
            {/* Alle Beschriftungen gleich, ob mit Formel darunter oder ohne (in Aufzählungen sonst ungleich) */}
            <RichText text={line.label} className="block text-zinc-800" inline />
            {line.latex !== undefined && (
              <FitWidth className="text-lg">
                <Formula tex={line.latex} />
              </FitWidth>
            )}
          </li>
        ))}
      </ol>
    </>
  )
}

// Gezielt üben im Thema der Karte, wenn es das dort gibt. Teilen sich mehrere Themen den Ordner (bis M14-7), das Thema, zu dessen
// typischen Fehlern er gehört (M14 Schritt 5a: Fehler der Potenzgesetze bei Potenzen und Wurzeln, nicht bei der Bruchrechnung)
function courseOfError(folder: string, id: string): Course | undefined {
  return AVAILABLE_COURSES.find((course) => course.cards === folder && isErrorOf(course.id, id)) ?? courseOfCards(folder)?.course
}

function CardErrors({ card, heading: H, headingClass, practice }: Props & { headingClass: string }) {
  const { errors } = useProgress()
  const settings = useSettings()
  return (
    <section className="space-y-3">
      <H className={headingClass}>Typische Fehler</H>
      <ul className="space-y-3">
        {card.errors.map((id) => {
          const rule = findError(id)!
          const times = errors[id] ?? 0
          const course = courseOfError(card.topic, id)
          const canPractice = practice && course?.focus === true
          return (
            <li key={id} className="space-y-2 rounded-2xl border border-zinc-200 p-4">
              <div className="flex items-baseline justify-between gap-3">
                <RichText text={rule.name} className="block font-medium" inline />
                {times > 0 && <p className="shrink-0 text-sm text-amber-800">Dir {times}-mal passiert</p>}
              </div>
              <ErrorShape error={rule} />
              {canPractice && (
                <a
                  href={practiceHref(course.id, playableLevel(course, savedLevel(course, settings.levels)), course.free ? settings.practiceMode : 'guided', id)}
                  className="-ml-3 inline-block rounded-xl px-3 py-2.5 font-medium text-accent-700 hover:bg-accent-50"
                >
                  Gezielt üben
                </a>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
