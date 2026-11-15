import type { ExamItem, ExamPart, ExamTask } from '../exam/types.ts'
import type { GuidedStep } from '../guided/types.ts'
import { LGSP_BUILDERS } from '../linalg/lgspTasks.ts'
import type { Built } from '../linalg/taskKit.ts'
import { type Rng, createRng } from '../random/rng.ts'
import { hasChoices, stepItem } from './items.ts'

// Klausuraufgabe „Lineares Gleichungssystem mit Parameter" (M13 Schritt 1b; in jeder der neun Klausuren, 7 bis 11 Punkte).
// Gebaut aus den Aufgaben des Bausteins „Gleichungssysteme mit Parameter" (Stufe 5, 3 × 3), alle Teile mit demselben System:
// - Gauß mit Parameter: a) Stufenform und für welche a genau eine Lösung; b) je nach Form: keine Lösung, Rang beim Sonderwert
//   und die Lösungsmenge (lgspFull), zweiter Parameter b rechts (lgspRhs) oder eine Unbekannte mit vorgegebenem Wert
//   (lgspTarget).
// - Determinante zuerst (lgspDet): a) det A und für welche a genau eine Lösung; b) die Sonderwerte einzeln mit Gauß, Rang,
//   für welche a keine bzw. unendlich viele Lösungen.
// Die Fragen in a) zeigen die Tabelle davor nicht (sie verriete die vorige Antwort); spätere Teile zeigen die Stufenform wie
// einen Kontrollwert, so zählen Folgefehler nicht doppelt.

export const LGS_EXAM_TASK = 10

type Kind = 'lgspFull' | 'lgspRhs' | 'lgspTarget' | 'lgspDet'
const KINDS: readonly Kind[] = ['lgspFull', 'lgspFull', 'lgspRhs', 'lgspTarget', 'lgspDet', 'lgspDet']

// Punkte je Schritt (geschätzt wie in den Altklausuren: eine ganze Spalte mit Parameter ist viel Arbeit)
const POINTS: Readonly<Record<string, number>> = {
  tausch: 0.5,
  spalte: 1.5,
  det: 1.5,
  bedingung: 1.5,
  stufenform: 1.5,
  sonderfall: 1.5,
  rang: 1,
  loesung: 2,
  'b-wert': 2,
  vorgabe: 2.5,
}
const TITLES: Readonly<Record<string, string>> = {
  tausch: 'Zeilen tauschen',
  det: 'Determinante',
  bedingung: 'Genau eine Lösung',
  sonderfall: 'Sonderwerte',
  rang: 'Rang',
  loesung: 'Lösungsmenge',
  'b-wert': 'Parameter rechts',
  vorgabe: 'Wert vorgegeben',
}
const baseOf = (id: string) => id.replace(/-\d+$/, '')
const firstLine = (q: string) => q.split('\n')[0]

function item(step: GuidedStep, final = false): ExamItem {
  const base = baseOf(step.id)
  const points = POINTS[base]
  if (points === undefined) throw new Error(`Klausuraufgabe Gleichungssystem: Schritt ${step.id} ohne Punkte`)
  const title = base === 'spalte' ? `Spalte ${step.id.slice(-1)}` : base === 'stufenform' ? step.title : TITLES[base]
  // Rechnen in a): weder die Tabelle davor noch die Zahl auf der Stufe zeigen (sie stammen aus der vorigen Antwort);
  // bei „genau eine Lösung" weder die Stufenform noch die Determinante, beim Rang nach Gauß in Zahlen (Determinante
  // zuerst) nicht die Stufenform beim Sonderwert: Sie sind jeweils die Antwort davor
  const question =
    base === 'spalte'
      ? `Erzeuge in Spalte ${step.id.slice(-1)} unter der Stufe Nullen. Wie sieht die Tabelle danach aus?`
      : base === 'tausch'
        ? firstLine(step.question)
        : base === 'bedingung'
          ? `Für welche $a$ hat das System genau eine Lösung${step.question.includes('egal, welches') ? ' (egal, welches $b$)' : ''}?`
          : base === 'rang' && step.question.includes('hat die Stufenform diese Gestalt')
            ? firstLine(step.question).replace(' hat die Stufenform diese Gestalt.', ':')
            : // zwei Parameter: nicht „b ≠ …, zum Beispiel b = 1" (das verriete den Wert von b)
              base === 'rang'
              ? step.question.replace(/und \$b \\ne [^$]*\$, zum Beispiel (\$b = [^$]*\$)/, 'und $1')
              : // Lösungsmenge: nicht „gibt es unendlich viele Lösungen" (das ist die Antwort beim Rang)
                base === 'loesung'
                ? step.question.replace(/^Für (\$a = [^$]*\$) gibt es unendlich viele Lösungen\. Mit (\$[^$]*\$):/, 'Für $1 mit $2:')
                : step.question
  const choiceOnly = base === 'bedingung' || base === 'sonderfall' || base === 'rang'
  // Bedingungen und Fälle nur zum Auswählen (wie bei der Determinante): Sie passen nicht in Kästchen. Alle Antworten erst
  // nach „Auf Papier gelöst": Die Antworten zu Bedingung und Sonderfall nennen die Sonderwerte und damit frühere Ergebnisse
  return stepItem(step, { id: step.id, title, points, final, paperFirst: true, question, ...(choiceOnly ? { typed: false } : {}) })
}

const sum = (items: readonly ExamItem[]) => items.reduce((s, it) => s + it.points, 0)

function partsOf(kind: Kind, built: Built): ExamPart[] | null {
  const steps = built.steps
  const cond = steps.find((s) => s.id === 'bedingung')
  if (!cond) return null
  const before = steps.slice(0, steps.indexOf(cond))
  const after = steps.slice(steps.indexOf(cond) + 1)
  const aItems = [...before.map((s) => item(s)), item(cond, true)]
  const bItems = after.map((s) => item(s))
  const promptA =
    kind === 'lgspDet'
      ? 'Berechne $\\det A$. Für welche Werte von $a$ hat das System genau eine Lösung?'
      : 'Bring das System mit dem Gauß-Verfahren auf Stufenform. Für welche Werte von $a$ hat es genau eine Lösung?'
  const promptB =
    kind === 'lgspDet'
      ? 'Untersuche die Werte von $a$, für die $\\det A = 0$ ist, einzeln mit dem Gauß-Verfahren.'
      : kind === 'lgspFull'
        ? 'Für welche $a$ hat das System keine Lösung? Untersuche den anderen Sonderwert und gib dort die Lösungsmenge an.'
        : kind === 'lgspRhs'
          ? 'Für welche $a$ und $b$ hat das System unendlich viele Lösungen?'
          : (built.instruction.match(/Für welche \$a\$ hat es genau eine Lösung, und zwar mit [^?]*\?/)?.[0] ?? built.instruction)
  const parts: ExamPart[] = [
    { id: 'a', prompt: promptA, points: sum(aItems), items: aItems },
    { id: 'b', prompt: kind === 'lgspDet' ? promptB : `${promptB}\nZur Kontrolle steht die Stufenform bei den Fragen.`, points: sum(bItems), items: bItems },
  ]
  return parts
}

function tryBuild(rng: Rng): ExamTask | null {
  const kind = rng.pick(KINDS)
  const built = LGSP_BUILDERS[kind](rng, 5)
  // jede Frage mit mindestens drei Antworten
  if (built.steps.some((s) => s.choices.length < 3)) return null
  const parts = partsOf(kind, built)
  if (!parts) return null
  const total = sum(parts.flatMap((p) => p.items))
  if (total < 7 || total > 11) return null
  if (!built.functionLatex) return null
  const what = built.functionLatex.startsWith('A =') ? 'das Gleichungssystem $A\\vec x = \\vec b$' : 'das Gleichungssystem'
  return {
    title: 'Lineares Gleichungssystem mit Parameter',
    intro: `Gegeben ist ${what} mit ${kind === 'lgspRhs' ? 'den Parametern $a, b \\in \\mathbb{R}$' : 'dem Parameter $a \\in \\mathbb{R}$'}:`,
    givenLatex: built.functionLatex ?? '',
    note: 'Ohne Taschenrechner.',
    parts,
    form: `lgs10|${built.form}`,
  }
}

export function buildLgsExam(seed: number): ExamTask {
  for (let attempt = 0; attempt < 100; attempt++) {
    const task = tryBuild(createRng(`mathe-klausur-${LGS_EXAM_TASK}:${seed}:${attempt}`))
    if (task && hasChoices(task)) return task
  }
  throw new Error(`Klausuraufgabe Gleichungssystem mit Parameter: keine Aufgabe zu ${seed}`)
}
