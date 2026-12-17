import type { ExamItem, ExamPart, ExamTask } from '../exam/types.ts'
import type { GuidedStep } from '../guided/types.ts'
import { ABSTAND_BUILDERS } from '../linalg/distTasks.ts'
import { LAGE_BUILDERS } from '../linalg/posTasks.ts'
import type { Built } from '../linalg/taskKit.ts'
import { type Rng, createRng } from '../random/rng.ts'
import { stepCheck } from '../linalg/vectorFree.ts'
import { hasChoices, stepItem } from './items.ts'

// Klausuraufgabe „Geraden und Ebenen" (M13 Schritt 1c; in 14 der 16 Altklausuren, 5 bis 12 Punkte). Zwei Teile mit je
// eigenen Angaben aus den Bausteinen „Lage" und „Abstände":
// a) Lage zweier Geraden, oft mit Parameter (posLines, meetLines)
// b) wechselnd: Abstand Punkt–Ebene (auch mit Parameter), Punkt–Gerade mit Lotfußpunkt, zwischen zwei Geraden,
//    Durchstoßpunkt einer Geraden durch eine Ebene, Abstand einer parallelen Geraden von einer Ebene
// Fragen, die eine frühere Antwort desselben Teils nennen würden, zeigen nur ihre erste Zeile; was die erste Zeile noch
// verrät, prüft ein Test.

export const GEO_EXAM_TASK = 11

type Pick = { readonly kind: string; readonly level: 3 | 4 | 5; readonly build: (rng: Rng, level: 3 | 4 | 5) => Built }
const lage = (kind: keyof typeof LAGE_BUILDERS, level: 3 | 4 | 5): Pick => ({ kind, level, build: LAGE_BUILDERS[kind] })
const dist = (kind: keyof typeof ABSTAND_BUILDERS, level: 3 | 4 | 5): Pick => ({ kind, level, build: ABSTAND_BUILDERS[kind] })

const PART_A: readonly Pick[] = [lage('posLines', 3), lage('posLines', 4), lage('posLines', 5), lage('meetLines', 4), lage('meetLines', 5)]
const PART_B: readonly Pick[] = [
  dist('distPointPlane', 3),
  dist('distPointPlane', 4),
  dist('distPointLine', 4),
  dist('distLines', 3),
  dist('distLines', 4),
  dist('distParallel', 3),
  lage('meetLinePlane', 3),
  lage('meetLinePlane', 4),
]

// Punkte je Schritt: Verbindungsvektoren sind schnell gerechnet
const pointsOf = (id: string) => (id.startsWith('verbindung') ? 0.5 : 1)

// Namen der Objekte (Punkte, Geraden, Ebenen) in einem Text, damit a) und b) keine gleichen Namen für verschiedene Dinge
// haben; auch Punkte, die erst in einer Frage stehen (z. B. der Stützpunkt Q)
export function objectNames(text: string): Set<string> {
  return new Set([...text.matchAll(/(?<![\\a-zA-Z])([A-Z]|g|h)(_\{?\d\}?)?(?=\s*(?:\\colon|\(|\$| und| durch|,))/g)].map((m) => m[1] + (m[2] ?? '')))
}
const textOf = (built: Built) => `${built.instruction} ${built.functionLatex ?? ''} ${built.steps.map((s) => s.question).join(' ')}`

const SELECT_ONLY = ['einsetzen', 'system', 'bedingung', 'lotvektor', 'skalarprodukt']
const FINALS = ['abstand', 'schnittpunkt', 'punkt', 'spiegelpunkt', 'loesungen']
// zwei gefragte Ergebnisse (Wert von a und Schnittpunkt): Kein Ergebnis gibt allein die vollen Punkte
const finalOf = (b: Built) => (FINALS.includes(b.steps.at(-1)!.id) && !b.steps.some((s) => s.id === 'a') ? b.steps.at(-1)!.id : '')

// Anweisung ohne das, was eine Frage erst prüft: „Die Geraden … sind parallel.“ und „Zeige, dass“ werden zu „Prüfe, ob“
const neutral = (instruction: string) =>
  instruction
    .replace(/Die Geraden (\$[^$]*\$) und (\$[^$]*\$) sind parallel\. Wie weit sind sie voneinander entfernt\?/, 'Prüfe, ob die Geraden $1 und $2 parallel sind, und bestimme ihren Abstand.')
    .replace(/^Zeige, dass (.*) ist, und bestimme den Abstand\./, 'Prüfe, ob $1 ist, und bestimme dann den Abstand.')

// Ergebnisse früherer Schritte aus einer Frage nehmen: „KL-Pfeil = (…)“ wird zu „KL-Pfeil“ (nur der Name bleibt)
// Kurze Werte wie „$t = -2$“ werden zu „$t$“ („Setze $t$ in (II) ein“). Die Koordinatenform nach „alles auf eine Seite“
// fällt weg (sie ist die Antwort zur Koordinatenform); dafür „auf die linke Seite“, sonst wäre die Gegenzahl auch richtig (Prüfung M13 10).
function withoutResults(question: string, earlier: readonly GuidedStep[]): string {
  let q = question.replace(/alles auf eine Seite: \$[^$]*\$\./, 'alles auf die linke Seite, sodass rechts $0$ steht.')
  for (const s of earlier) {
    const m = /^\$([^$]*)\$$/.exec(s.choices.find((c) => c.correct)!.content.trim())
    if (!m) continue
    const sides = m[1].split(' = ')
    const rhs = sides.at(-1)!.trim()
    if (rhs.replace(/\s/g, '').length >= 8) q = q.split(` = ${rhs}`).join('')
    if (sides.length === 2) q = q.split(`$${m[1]}$`).join(`$${sides[0]}$`)
  }
  return q
}

function partOf(id: 'a' | 'b', built: Built, final: string): ExamPart {
  const items: ExamItem[] = built.steps.map((s: GuidedStep, i) =>
    stepItem(s, {
      id: `${id}-${s.id}`,
      title: s.title,
      points: pointsOf(s.id),
      paperFirst: true,
      final: s.id === final,
      // Gleichungen mit dem Parameter (nach dem Einsetzen, Gleichungssystem, Bedingung, Lotvektor mit Parameter) passen nicht
      // in Kästchen: nur zum Auswählen
      ...(SELECT_ONLY.includes(s.id) || (stepCheck(s)?.parts.some((p) => p.shape === 'equation') && !s.id.includes('form')) ? { typed: false } : {}),
      // nur die erste Zeile: darunter steht oft, was die Frage davor ergeben hat
      question: i === 0 ? s.question : withoutResults(s.question.split('\n')[0], built.steps.slice(0, i)),
    }),
  )
  return {
    id,
    prompt: `${neutral(built.instruction)}\n$${built.functionLatex}$`,
    points: items.reduce((sum, it) => sum + it.points, 0),
    items,
  }
}

function tryBuild(rng: Rng, pa: Pick, pb: Pick): ExamTask | null {
  const a = pa.build(rng, pa.level)
  const b = pb.build(rng, pb.level)
  if (!a.functionLatex || !b.functionLatex) return null
  if ([...a.steps, ...b.steps].some((s) => s.choices.length < 3)) return null
  const namesA = objectNames(textOf(a))
  if ([...objectNames(textOf(b))].some((n) => namesA.has(n))) return null
  // ein ausgerechnetes Ergebnis (Abstand, Schnittpunkt …) folgt aus den Schritten davor; die Lage allein nicht (raten)
  const parts = [partOf('a', a, finalOf(a)), partOf('b', b, finalOf(b))]
  const total = parts.reduce((s, p) => s + p.points, 0)
  if (total < 5 || total > 12) return null
  return {
    title: 'Geraden und Ebenen',
    intro: 'Die Teile a) und b) haben je eigene Angaben.',
    givenLatex: '',
    note: 'Ohne Taschenrechner.',
    parts,
    form: `geo11|${a.form}|${b.form}`,
  }
}

// Zwei Schnittpunkte (zweier Geraden in a), Durchstoßpunkt in b) gehen nie zusammen (gleiche Namen, zu viele Punkte);
// sonst blieb etwa jede tausendste Nummer ohne Aufgabe (M13 Schritt 2)
const compatible = (pa: Pick, pb: Pick) => !(pa.kind === 'meetLines' && pb.kind === 'meetLinePlane')

export function buildGeometryExam(seed: number): ExamTask {
  let [pa, pb] = [PART_A[0], PART_B[0]]
  for (let attempt = 0; attempt < 300; attempt++) {
    const rng = createRng(`mathe-klausur-${GEO_EXAM_TASK}:${seed}:${attempt}`)
    // Arten für 100 Versuche fest, sonst kämen die leichter zu bauenden öfter
    if (attempt % 100 === 0) {
      ;[pa, pb] = [rng.pick(PART_A), rng.pick(PART_B)]
      while (!compatible(pa, pb)) pb = rng.pick(PART_B)
    }
    const task = tryBuild(rng, pa, pb)
    if (task && hasChoices(task)) return task
  }
  throw new Error(`Klausuraufgabe Geraden und Ebenen: keine Aufgabe zu ${seed}`)
}
