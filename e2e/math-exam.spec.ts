import { type Page, expect, test } from '@playwright/test'
import { entryAnswer, examState, gradeExam, totalPoints, truthOf } from '../src/engine/exam/grade.ts'
import { mathExamTask } from '../src/engine/mathExam/index.ts'
import { MATH_AN_MOCK, MATH_FULL_MOCK, MATH_LA_MOCK, mathMockExam } from '../src/engine/mathExam/mock.ts'
import { type PV, pvLatex } from '../src/engine/analysis/waveTasks.ts'

// Klausurmodus Mathe (M13 Schritt 1a): Klausur-Karte auf der Seite des Fachs, Klausur-Überblick mit allen 13 Bausteinen,
// „Klausuraufgabe üben" mit Teilen, Punkten, Kontrollwert, „Auf Papier gelöst", Eintippen in Kästchen und Auswertung

function collectErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  page.on('pageerror', (error) => errors.push(error.message))
  return errors
}

async function expectCleanPage(page: Page, context: string) {
  await expect(page.locator('code.text-red-700'), context).toHaveCount(0)
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(overflow, `${context}: ragt seitlich heraus`).toBeLessThanOrEqual(0)
}

test('Klausur-Karte und Überblick: 13 Bausteine, alle mit Klausuraufgabe, „Bausteine üben" kreuzt passend an', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/fach/mathe')
  const card = page.getByRole('region', { name: 'Klausur' })
  await expect(card.getByRole('link', { name: /^Probeklausur/ }).filter({ hasText: 'Nur lineare Algebra' })).toContainText('Nur lineare Algebra: 45 Minuten, 50 Punkte')
  await card.getByRole('link', { name: /Klausur-Überblick/ }).click()
  await expect(page).toHaveURL(/#\/klausur\/mathe$/)
  const rows = page.getByTestId('exam-task-row')
  await expect(rows).toHaveCount(13)
  await expect(page.getByRole('link', { name: /^Klausuraufgabe \d+ üben$/ })).toHaveCount(13)
  await expect(page.getByRole('listitem', { name: 'Klausuraufgabe 6', exact: true })).not.toContainText('kommt noch')
  await expect(page.getByRole('listitem', { name: 'Klausuraufgabe 5', exact: true })).not.toContainText('kommt noch')
  await expect(page.getByRole('listitem', { name: 'Klausuraufgabe 1', exact: true })).not.toContainText('kommt noch')
  await expect(page.getByRole('listitem', { name: 'Klausuraufgabe 13' }).getByTestId('confidence')).toHaveText('noch nicht geübt')
  await expectCleanPage(page, 'Überblick Mathe')
  // „Bausteine üben" bei der Determinante: seit M14 Schritt 2 das Thema „Determinanten“ in Stufe 4
  await page.getByRole('listitem', { name: 'Klausuraufgabe 13' }).getByRole('link', { name: 'Bausteine üben' }).click()
  await expect(page.getByRole('heading', { name: 'Determinanten', level: 1 })).toBeVisible()
  await expect(page.getByRole('checkbox', { name: 'Determinanten', exact: true })).toBeChecked()
  await expect(page.getByRole('checkbox', { name: 'Inverse Matrix', exact: true })).toHaveCount(0)
  // … bei der Inversen: im Thema „Matrizen“ nur „Inverse Matrix“ angekreuzt
  await page.goBack()
  await page.getByRole('listitem', { name: 'Klausuraufgabe 8' }).getByRole('link', { name: 'Bausteine üben' }).click()
  await expect(page.getByRole('heading', { name: 'Matrizen', level: 1 })).toBeVisible()
  await expect(page.getByRole('checkbox', { name: 'Inverse Matrix', exact: true })).toBeChecked()
  await expect(page.getByRole('checkbox', { name: 'Matrizen rechnen', exact: true })).not.toBeChecked()
  expect(errors).toEqual([])
})

test('Determinante mit Parameter: alles richtig ausgewählt gibt alle Punkte, danach „wie sicher" im Überblick', async ({ page }) => {
  const errors = collectErrors(page)
  const seed = 4
  const task = mathExamTask(13, seed)!
  const truth = truthOf(task)
  await page.goto(`./#/klausur/mathe/aufgabe/13/${seed}`)
  await expect(page.getByRole('heading', { name: 'Determinante mit Parameter', level: 1 })).toBeVisible()
  await expect(page.getByText('Zur Kontrolle:')).toBeVisible()
  await expectCleanPage(page, 'Aufgabenblatt')
  const items = page.getByTestId('exam-item')
  const ids = task.parts.flatMap((p) => p.items.map((it) => it.id))
  for (const [i, id] of ids.entries()) {
    const item = items.nth(i)
    const reveal = item.getByRole('button', { name: 'Auf Papier gelöst, Antworten zeigen' })
    if (await reveal.isVisible()) await reveal.click()
    const { build, option } = truth.get(id)!
    await item.getByRole('group', { name: 'Antworten' }).getByRole('button').nth(build.options.findIndex((o) => o.id === option.id)).click()
  }
  await page.getByRole('button', { name: 'Abgeben', exact: true }).click()
  const max = totalPoints(task)
  await expect(page.getByTestId('exam-score')).toHaveText(`${max} von ${max} Punkten`)
  await expectCleanPage(page, 'Auswertung')
  await page.getByRole('link', { name: 'Zurück zum Klausur-Überblick' }).first().click()
  await expect(page.getByRole('listitem', { name: 'Klausuraufgabe 13' }).getByTestId('confidence')).toHaveText('sicher')
  expect(errors).toEqual([])
})

// M13 Schritt 1b und 1c: Gleichungssystem mit Parameter (10), Matrizen (12), Vektoren mit Parameter (9), Geraden und Ebenen
// (11), je in jeder Form einmal; seit Schritt 3c Grenzwert mit L'Hospital (7): Stelle ≠ 0 mit π, zwei Grenzwerte (auch mit
// 0 · ∞ einseitig), ∞ − ∞, dreimal L'Hospital, 0 · ∞ mit zweimal ∞/∞; seit Schritt 4b-1 Ableitungen (4): mit Summen, Fallen und
// ausgelassenem u'; seit Schritt 5a-2a Umkehrfunktion (3): ln(a − x), Lücke bei e hoch, Bruch, ohne Lücke, e hoch einem Bruch;
// seit Schritt 5a-2b auch mit Parameter: a/(1 + e^{−x}), c/ln(x + a) mit Lücke bei 1 − a, c/(b·e^{x} − a), d − c·e^{−kx};
// seit Schritt 5b-2a Graph ablesen (2): Kosinus mit x-Achse in Vielfachen von π und ganzzahlig, Arkustangens; seit 5b-2b
// r · 2^{ax} + b; seit 6b-2 gebrochen-rationale Funktion (1): schräg, y = 0, hebbare Lücke mit waagrechter Asymptote, Pol bei 0;
// seit 7c Tangenten (5): waagrecht mit e hoch x mal Sinus, beides, waagrecht mit Bruch, Parameter, durch P, parallel (zwei Funktionen
// und Gerade); seit 8b-3 Kurvendiskussion (6): (ax + b)·e^{x} mit allen Teilen, (x² + bx + c)·e^{−x}, e^{quadratisch} ohne Begründung,
// (ln x)/√x mit allen Teilen, x ln x, Polynom in ln x
for (const [no, seeds] of [
  [1, [1, 2, 4, 20]],
  [6, [1, 3, 15, 20, 35, 36]],
  [5, [4, 9, 13, 16, 17, 28, 44, 47]],
  [2, [1, 9, 18, 20]],
  [3, [1, 3, 4, 7, 9, 22, 30, 32]],
  [4, [3, 5]],
  [10, [1, 4, 11, 12]],
  [12, [1, 3, 5]],
  [9, [1, 3, 4]],
  [11, [1, 2, 4, 8, 11]],
  [7, [1, 6, 19, 24, 26, 29]],
] as const) {
  test(`Klausuraufgabe ${no}: Blatt passt aufs Handy, alles richtig ausgewählt gibt alle Punkte`, async ({ page }) => {
    const errors = collectErrors(page)
    for (const seed of seeds) {
      const task = mathExamTask(no, seed)!
      const truth = truthOf(task)
      await page.goto(`./#/klausur/mathe/aufgabe/${no}/${seed}`)
      await expect(page.getByRole('heading', { name: task.title, level: 1, exact: true })).toBeVisible()
      await expectCleanPage(page, `Aufgabe ${no}/${seed}`)
      const items = page.getByTestId('exam-item')
      const ids = task.parts.flatMap((p) => p.items.map((it) => it.id))
      for (const [i, id] of ids.entries()) {
        const item = items.nth(i)
        const reveal = item.getByRole('button', { name: 'Auf Papier gelöst, Antworten zeigen' })
        if (await reveal.isVisible()) await reveal.click()
        const { build, option } = truth.get(id)!
        await item.getByRole('group', { name: 'Antworten' }).getByRole('button').nth(build.options.findIndex((o) => o.id === option.id)).click()
      }
      await expectCleanPage(page, `Aufgabe ${no}/${seed} aufgedeckt`)
      await page.getByRole('button', { name: 'Abgeben', exact: true }).click()
      const max = totalPoints(task)
      await expect(page.getByTestId('exam-score')).toHaveText(`${String(max).replace('.', ',')} von ${String(max).replace('.', ',')} Punkten`)
      await expectCleanPage(page, `Aufgabe ${no}/${seed} Auswertung`)
    }
    expect(errors).toEqual([])
  })
}

test('Eintippen: Ergebnis in Kästchen mit der Mathe-Tastatur, nicht lesbar gibt einen Hinweis', async ({ page }) => {
  const errors = collectErrors(page)
  const seed = 4
  const task = mathExamTask(13, seed)!
  const value = truthOf(task).get('c-det')!.option.content.replace(/^\$\\det A = /, '').replace(/\$$/, '')
  await page.goto(`./#/klausur/mathe/aufgabe/13/${seed}`)
  await page.getByRole('button', { name: 'Eintippen', exact: true }).first().click()
  const item = page.getByTestId('exam-item').nth(task.parts.flatMap((p) => p.items.map((it) => it.id)).indexOf('c-det'))
  await item.getByRole('button', { name: 'Eintippen' }).click()
  const field = item.locator('math-field[data-ready][aria-label="Dein Ergebnis"]')
  await field.focus()
  await expect(field).toBeFocused()
  await item.getByRole('button', { name: 'Übernehmen' }).click()
  await expect(item.getByText('Noch nichts eingetragen.')).toBeVisible()
  await field.focus()
  await page.keyboard.type(value)
  await item.getByRole('button', { name: 'Übernehmen' }).click()
  await expect(item.getByTestId('typed-answer')).toContainText('Deine Eingabe')
  await page.getByRole('button', { name: 'Abgeben', exact: true }).click()
  await page.getByRole('button', { name: 'Ja, abgeben' }).click()
  await expect(page.getByTestId('exam-score')).toHaveText(/^0,5 von \d Punkten$/)
  expect(errors).toEqual([])
})

// M13 Schritt 3c: den Grenzwert mit der Tastatur der Grenzwerte eintippen; richtig ist das Ergebnis des Teils
test('Grenzwert mit L’Hospital: Grenzwert eintippen, richtig gibt den ganzen Teil', async ({ page }) => {
  const errors = collectErrors(page)
  const seed = 2
  const task = mathExamTask(7, seed)!
  const ids = task.parts.flatMap((p) => p.items.map((it) => it.id))
  expect(truthOf(task).get('a-wert')!.option.content).toBe('$\\frac{16}{3}$')
  await page.goto(`./#/klausur/mathe/aufgabe/7/${seed}`)
  await expect(page.getByRole('heading', { name: 'Grenzwert mit L’Hospital', level: 1 })).toBeVisible()
  await page.getByRole('button', { name: 'Eintippen', exact: true }).first().click()
  // die Ableitungen wählt man aus (zuerst auf Papier), nur der Grenzwert lässt sich eintippen
  await expect(page.getByTestId('exam-item').nth(ids.indexOf('a-ableiten-1')).getByRole('button', { name: 'Auf Papier gelöst, Antworten zeigen' })).toBeVisible()
  const item = page.getByTestId('exam-item').nth(ids.indexOf('a-wert'))
  await item.getByRole('button', { name: 'Eintippen' }).click()
  const field = item.locator('math-field[data-ready][aria-label="Dein Ergebnis"]')
  await field.focus()
  await expect(field).toBeFocused()
  await page.keyboard.type('16/3')
  await item.getByRole('button', { name: 'Übernehmen' }).click()
  await expect(item.getByTestId('typed-answer')).toContainText('Deine Eingabe')
  await expectCleanPage(page, 'Grenzwert eingetippt')
  await page.getByRole('button', { name: 'Abgeben', exact: true }).click()
  await page.getByRole('button', { name: 'Ja, abgeben' }).click()
  await expect(page.getByTestId('exam-score')).toHaveText('4 von 4 Punkten')
  await expectCleanPage(page, 'Grenzwert Auswertung')
  expect(errors).toEqual([])
})

// M13 Schritt 4b-1: ganze Ableitungen eintippen (breites Kästchen mit der Tastatur des freien Modus); richtig in anderer Form
// zählt, ein typischer Fehler wird in der Auswertung erklärt
test('Ableitungen: Ableitung eintippen, gleichwertige Form zählt, typischer Fehler wird erklärt', async ({ page }) => {
  const errors = collectErrors(page)
  const seed = 3
  const task = mathExamTask(4, seed)!
  const truth = truthOf(task)
  const ids = task.parts.flatMap((p) => p.items.map((it) => it.id))
  const typable = ids.filter((id) => truth.get(id)!.build.entries)
  const rightId = typable.filter((id) => truth.get(id)!.option.content !== '$0$').at(-1)!
  const wrongId = typable.find((id) => id !== rightId && truth.get(id)!.build.options.some((o) => o.errorRuleId))!
  const latexOf = (content: string) => content.replace(/^\$/, '').replace(/\$$/, '')
  // richtig, aber anders geschrieben (nur numerisch als gleich zu erkennen)
  const rightLatex = `${latexOf(truth.get(rightId)!.option.content)} + \\sin^{2} x + \\cos^{2} x - 1`
  const wrongOption = truth.get(wrongId)!.build.options.find((o) => o.errorRuleId)!
  const wrongLatex = latexOf(wrongOption.content)
  const expected = gradeExam(task, { [rightId]: entryAnswer([[rightLatex]]), [wrongId]: entryAnswer([[wrongLatex]]) }).points
  // anders geschrieben zählt wie die richtige Antwort, eingetippt falsch wie die falsche Antwort
  expect(expected).toBe(gradeExam(task, { [rightId]: truth.get(rightId)!.option.id, [wrongId]: wrongOption.id }).points)
  expect(expected).toBeGreaterThan(0)
  await page.goto(`./#/klausur/mathe/aufgabe/4/${seed}`)
  await expect(page.getByRole('heading', { name: 'Ableitungen', level: 1 })).toBeVisible()
  await page.getByRole('button', { name: 'Eintippen', exact: true }).first().click()
  for (const [id, latex] of [
    [rightId, rightLatex],
    [wrongId, wrongLatex],
  ] as const) {
    const item = page.getByTestId('exam-item').nth(ids.indexOf(id))
    await item.getByRole('button', { name: 'Eintippen' }).click()
    const field = item.locator('math-field[data-ready][aria-label="Deine Ableitung"]')
    await expect(field).toBeVisible()
    // ganze Formel auf einmal (Tippen mit der Tastatur des Laptops setzte Klammern als Zeichen)
    await field.evaluate((el, value) => {
      ;(el as HTMLElement & { value: string }).value = value
      el.dispatchEvent(new Event('input', { bubbles: true }))
    }, latex)
    await item.getByRole('button', { name: 'Übernehmen' }).click()
    await expect(item.getByTestId('typed-answer')).toContainText('Deine Eingabe')
  }
  await expectCleanPage(page, 'Ableitungen eingetippt')
  await page.getByRole('button', { name: 'Abgeben', exact: true }).click()
  await page.getByRole('button', { name: 'Ja, abgeben' }).click()
  const max = String(totalPoints(task)).replace('.', ',')
  await expect(page.getByTestId('exam-score')).toHaveText(`${String(expected).replace('.', ',')} von ${max} Punkten`)
  await expect(page.getByText('Warum ist das falsch?').first()).toBeVisible()
  await expectCleanPage(page, 'Ableitungen Auswertung')
  expect(errors).toEqual([])
})

// M13 Schritt 5a-2a: Umkehrfunktion eintippen (Tastatur der Umkehrfunktion); Definitions- und Wertebereich von f⁻¹ rechnen mit
// der eigenen Wertemenge weiter (Folgefehler)
// M13 Schritt 5b-2a: Graph ablesen, Sinus ohne vorgegebene Form: der Graph steht mit Gitter und Zahlen auf dem Blatt, die
// Funktionsgleichung als Kosinus eingetippt (andere Form als in der Lösung) zählt, nach der Abgabe zeigt das Bild die Maße
test('Graph ablesen: Graph auf dem Blatt, Funktionsgleichung als Kosinus eingetippt, nach der Abgabe die Maße im Bild', async ({ page }) => {
  const errors = collectErrors(page)
  const seed = 8
  const task = mathExamTask(2, seed)!
  expect(task.form).toContain('|sinFree|')
  const truth = truthOf(task)
  const value = (id: string) => (truth.get(id)!.option.value as { wave: PV }).wave
  const paren = (v: PV) => `\\left(${pvLatex(v)}\\right)`
  // sin u = cos(u − π/2)
  const typed = `${paren(value('a-amplitude'))}\\cos\\left(${paren(value('b-kreisfrequenz'))}x+${paren(value('c-phase'))}-\\frac{\\pi}{2}\\right)+${paren(value('a-ruhelage'))}`
  expect(truth.get('c-funktion')!.build.entries!.check([[typed]]).kind).toBe('correct')
  await page.goto(`./#/klausur/mathe/aufgabe/2/${seed}`)
  await expect(page.getByRole('heading', { name: 'Graph ablesen', level: 1 })).toBeVisible()
  const sheet = page.getByRole('region', { name: 'Aufgabe' })
  await expect(sheet.getByTestId('function-graph')).toBeVisible()
  await expect(sheet.locator('[data-tick]').first()).toBeAttached()
  await expect(sheet.getByText(/Ein Kästchen ist/)).toBeVisible()
  await expectCleanPage(page, 'Graph ablesen')
  const items = page.getByTestId('exam-item')
  const ids = task.parts.flatMap((p) => p.items.map((it) => it.id))
  for (const [i, id] of ids.entries()) {
    const item = items.nth(i)
    await item.getByRole('button', { name: 'Auf Papier gelöst, Antworten zeigen' }).click()
    const { build, option } = truth.get(id)!
    await item.getByRole('group', { name: 'Antworten' }).getByRole('button').nth(build.options.findIndex((o) => o.id === option.id)).click()
  }
  // die Funktionsgleichung anders geschrieben eintippen
  await page.getByRole('button', { name: 'Eintippen', exact: true }).first().click()
  const fn = items.nth(ids.indexOf('c-funktion'))
  await fn.getByRole('button', { name: 'Ändern' }).click()
  const field = fn.locator('math-field[data-ready][aria-label="Deine Funktionsgleichung"]')
  await expect(field).toBeVisible()
  await field.evaluate((el, v) => {
    ;(el as HTMLElement & { value: string }).value = v
    el.dispatchEvent(new Event('input', { bubbles: true }))
  }, typed)
  await fn.getByRole('button', { name: 'Übernehmen' }).click()
  await expect(fn.getByTestId('typed-answer')).toContainText('Deine Eingabe')
  await page.getByRole('button', { name: 'Abgeben', exact: true }).click()
  await expect(page.getByTestId('exam-score')).toHaveText('5 von 5 Punkten')
  await expect(sheet.getByText(/^Im Bild:/)).toBeVisible()
  await expectCleanPage(page, 'Graph ablesen Auswertung')
  expect(errors).toEqual([])
})

test('Umkehrfunktion: eintippen, mit eigener Wertemenge weitergerechnet zählt als Folgefehler', async ({ page }) => {
  const errors = collectErrors(page)
  const seed = 2
  const task = mathExamTask(3, seed)!
  const truth = truthOf(task)
  const ids = task.parts.flatMap((p) => p.items.map((it) => it.id))
  const rangeId = ids.find((id) => id.endsWith('-wertemenge'))!
  const rangesId = ids.find((id) => id.endsWith('-bereiche'))!
  const inverseId = ids.find((id) => id.endsWith('-umkehrfunktion'))!
  const answers: Record<string, string> = Object.fromEntries([...truth].map(([id, t]) => [id, t.option.id]))
  answers[rangeId] = truth.get(rangeId)!.build.options.find((o) => o.id !== truth.get(rangeId)!.option.id)!.id
  const own = examState(task, answers).find((s) => s.item.id === rangesId)!.build!
  expect(own.expected).not.toBe(own.correct)
  answers[rangesId] = own.expected
  // anders geschrieben als in der Lösung
  const inverseLatex = truth.get(inverseId)!.option.content.replace(/^\$f\^\{-1\}\(x\) = /, '').replace(/\$$/, '')
  const typed = `\\frac{${inverseLatex} + ${inverseLatex}}{2}`
  answers[inverseId] = entryAnswer([[typed]])
  const expected = gradeExam(task, answers).points
  expect(expected).toBe(totalPoints(task) - 1)
  await page.goto(`./#/klausur/mathe/aufgabe/3/${seed}`)
  await expect(page.getByRole('heading', { name: 'Umkehrfunktion', level: 1 })).toBeVisible()
  await page.getByRole('button', { name: 'Eintippen', exact: true }).first().click()
  const items = page.getByTestId('exam-item')
  for (const [i, id] of ids.entries()) {
    const item = items.nth(i)
    if (id === inverseId) {
      await item.getByRole('button', { name: 'Eintippen' }).click()
      const field = item.locator('math-field[data-ready][aria-label="Deine Umkehrfunktion"]')
      await expect(field).toBeVisible()
      await field.evaluate((el, value) => {
        ;(el as HTMLElement & { value: string }).value = value
        el.dispatchEvent(new Event('input', { bubbles: true }))
      }, typed)
      await item.getByRole('button', { name: 'Übernehmen' }).click()
      await expect(item.getByTestId('typed-answer')).toContainText('Deine Eingabe')
      continue
    }
    const reveal = item.getByRole('button', { name: 'Auf Papier gelöst, Antworten zeigen' })
    if (await reveal.isVisible()) await reveal.click()
    const { build } = examState(task, answers).find((s) => s.item.id === id)!
    await item.getByRole('group', { name: 'Antworten' }).getByRole('button').nth(build!.options.findIndex((o) => o.id === answers[id])).click()
  }
  await expectCleanPage(page, 'Umkehrfunktion beantwortet')
  await page.getByRole('button', { name: 'Abgeben', exact: true }).click()
  const max = String(totalPoints(task)).replace('.', ',')
  await expect(page.getByTestId('exam-score')).toHaveText(`${String(expected).replace('.', ',')} von ${max} Punkten`)
  await expect(page.getByText('Richtig weitergerechnet (Folgefehler)')).toBeVisible()
  await expectCleanPage(page, 'Umkehrfunktion Auswertung')
  expect(errors).toEqual([])
})

// M13 Schritt 5a-2b: Umkehrfunktion mit Parameter: Angabe mit a > 0, Taste für den Parameter, eingetippt mit dem Buchstaben
// (anders umgeformt als in der Lösung) gibt alle Punkte
test('Umkehrfunktion mit Parameter: Angabe, Taste a, mit dem Buchstaben eingetippt gibt alle Punkte', async ({ page }) => {
  const errors = collectErrors(page)
  const seed = 1
  const task = mathExamTask(3, seed)!
  expect(task.intro).toBe('Gegeben ist für einen Parameter $a > 0$ die Funktion')
  expect(task.givenLatex).toBe('f(x) = \\frac{a}{1 + e^{-x}}')
  const truth = truthOf(task)
  const ids = task.parts.flatMap((p) => p.items.map((it) => it.id))
  const inverseId = ids.find((id) => id.endsWith('-umkehrfunktion'))!
  const answers: Record<string, string> = Object.fromEntries([...truth].map(([id, t]) => [id, t.option.id]))
  // ln(x/(a − x)) statt −ln((a − x)/x)
  const typed = '\\ln\\left(\\frac{x}{a - x}\\right)'
  answers[inverseId] = entryAnswer([[typed]])
  expect(gradeExam(task, answers).points).toBe(totalPoints(task))
  await page.goto(`./#/klausur/mathe/aufgabe/3/${seed}`)
  await expect(page.getByText('Gegeben ist für einen Parameter')).toBeVisible()
  await expectCleanPage(page, 'Umkehrfunktion mit Parameter')
  await page.getByRole('button', { name: 'Eintippen', exact: true }).first().click()
  const items = page.getByTestId('exam-item')
  for (const [i, id] of ids.entries()) {
    const item = items.nth(i)
    if (id === inverseId) {
      await item.getByRole('button', { name: 'Eintippen' }).click()
      const field = item.locator('math-field[data-ready][aria-label="Deine Umkehrfunktion"]')
      await expect(field).toBeVisible()
      if (test.info().project.name === 'handy') {
        // Tastatur der Umkehrfunktion mit der Taste a neben x
        await field.tap()
        await expect(field).toBeFocused()
        await expect(page.locator('.MLK__keycap', { hasText: /^a$/ }).filter({ visible: true })).toHaveCount(1)
        await expect(page.locator('.MLK__keycap', { hasText: /^x$/ }).filter({ visible: true })).toHaveCount(1)
      }
      await field.evaluate((el, value) => {
        ;(el as HTMLElement & { value: string }).value = value
        el.dispatchEvent(new Event('input', { bubbles: true }))
      }, typed)
      await item.getByRole('button', { name: 'Übernehmen' }).click()
      await expect(item.getByTestId('typed-answer')).toContainText('Deine Eingabe')
      continue
    }
    const reveal = item.getByRole('button', { name: 'Auf Papier gelöst, Antworten zeigen' })
    if (await reveal.isVisible()) await reveal.click()
    const { build, option } = truth.get(id)!
    await item.getByRole('group', { name: 'Antworten' }).getByRole('button').nth(build.options.findIndex((o) => o.id === option.id)).click()
  }
  await expectCleanPage(page, 'Umkehrfunktion mit Parameter beantwortet')
  await page.getByRole('button', { name: 'Abgeben', exact: true }).click()
  const max = String(totalPoints(task)).replace('.', ',')
  await expect(page.getByTestId('exam-score')).toHaveText(`${max} von ${max} Punkten`)
  await expectCleanPage(page, 'Umkehrfunktion mit Parameter Auswertung')
  expect(errors).toEqual([])
})

// M13 Schritt 2: Probeklausur „Nur lineare Algebra“
test('Probeklausur „Nur lineare Algebra“: Deckblatt, sechs Aufgaben, Formelsammlung, Abgabe, Auswertung, Verlauf', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/fach/mathe')
  await page.getByRole('region', { name: 'Klausur' }).getByRole('link', { name: /^Probeklausur/ }).filter({ hasText: 'Nur lineare Algebra' }).click()
  await expect(page).toHaveURL(/#\/probeklausur\/mathe-la$/)
  await expect(page.getByRole('heading', { name: 'Probeklausur', level: 1 })).toBeVisible()
  await expect(page.getByText('Ohne Taschenrechner.', { exact: false }).first()).toBeVisible()
  await expect(page.getByRole('listitem').filter({ hasText: /^1\. Inverse einer 3×3-Matrix$/ })).toBeVisible()
  await expectCleanPage(page, 'Deckblatt Mathe')
  await page.getByRole('button', { name: 'Klausur beginnen' }).click()
  await expect(page).toHaveURL(/#\/probeklausur\/mathe-la\/\d+$/)
  const id = Number(/(\d+)$/.exec(page.url())![1])
  const exam = mathMockExam(MATH_LA_MOCK, id)
  await expect(page.getByRole('timer')).toHaveText(/^(45:00|44:\d\d)$/)
  await expect(page.getByRole('heading', { name: /^Aufgabe 1: Inverse einer 3×3-Matrix/ })).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Aufgaben' }).getByRole('button')).toHaveCount(6)
  // Hilfsmittel: nur die Formelsammlung, mit Formeln der linearen Algebra
  await expect(page.getByRole('button', { name: 'Periodensystem', exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Formelsammlung', exact: true }).click()
  const formulas = page.getByRole('dialog', { name: 'Formelsammlung' })
  await expect(formulas.getByText('Sarrus und Volumen')).toBeVisible()
  await expect(formulas.locator('code.text-red-700')).toHaveCount(0)
  await formulas.getByRole('button', { name: 'Schließen' }).click()
  await expectCleanPage(page, 'Aufgabe 1 Mathe')

  // Aufgabe 1 ganz richtig, die übrigen offen
  const task = exam.tasks[0].task
  const truth = truthOf(task)
  const items = page.getByTestId('exam-item')
  for (const [i, id] of task.parts.flatMap((p) => p.items.map((it) => it.id)).entries()) {
    const item = items.nth(i)
    const reveal = item.getByRole('button', { name: 'Auf Papier gelöst, Antworten zeigen' })
    if (await reveal.isVisible()) await reveal.click()
    const { build, option } = truth.get(id)!
    await item.getByRole('group', { name: 'Antworten' }).getByRole('button').nth(build.options.findIndex((o) => o.id === option.id)).click()
  }
  await expect(page.getByRole('navigation', { name: 'Aufgaben' }).getByRole('button', { name: 'Aufgabe 1, fertig' })).toBeVisible()
  // springen und neu laden: Stand bleibt
  await page.getByRole('navigation', { name: 'Aufgaben' }).getByRole('button', { name: /^Aufgabe 6/ }).click()
  await expect(page.getByRole('heading', { name: /^Aufgabe 6: Determinante mit Parameter/ })).toBeVisible()
  await expectCleanPage(page, 'Aufgabe 6 Mathe')
  await page.reload()
  await expect(page.getByRole('navigation', { name: 'Aufgaben' }).getByRole('button', { name: 'Aufgabe 1, fertig' })).toBeVisible()

  await page.getByRole('button', { name: 'Klausur abgeben' }).click()
  await page.getByRole('button', { name: 'Ja, abgeben' }).click()
  const first = totalPoints(task)
  await expect(page.getByTestId('mock-score')).toHaveText(`${first} von 50 Punkten`)
  await expect(page.getByTestId('mock-pass')).toContainText(`Hochgerechnet auf die ganze Klausur wären das etwa ${Math.round(first * 2)} von 100 Punkten`)
  // „Das solltest du üben“: drei Bausteine, nicht die gelöste Inverse
  const hints = page.getByTestId('mock-block-hints').getByRole('listitem')
  await expect(hints).toHaveCount(3)
  await expect(hints.filter({ hasText: 'Inverse einer 3×3-Matrix' })).toHaveCount(0)
  await expect(hints.first().getByRole('link', { name: 'Klausuraufgabe üben' })).toBeVisible()
  await expect(hints.first().getByRole('link', { name: 'Bausteine üben' })).toBeVisible()
  await expectCleanPage(page, 'Auswertung Mathe')

  // Überblick: Ergebnis der Probeklausur, „wie sicher“ bei der Inversen, Wiederholung morgen
  await page.getByRole('link', { name: 'Zum Klausur-Überblick' }).first().click()
  await expect(page.getByTestId('overview-mock-results')).toContainText(`Zuletzt: ${first} von 50 Punkten`)
  await expect(page.getByRole('listitem', { name: 'Klausuraufgabe 8' }).getByTestId('confidence')).toHaveText('sicher')
  await expect(page.getByRole('listitem', { name: 'Klausuraufgabe 9' }).getByTestId('confidence')).toHaveText('unsicher')
  await expect(page.getByTestId('overview-review-text')).toContainText('5 Klausuraufgaben kommen später wieder')
  await page.goto('./#/fach/mathe')
  await expect(page.getByRole('region', { name: 'Klausur' }).getByRole('link', { name: /^Probeklausur/ }).filter({ hasText: 'Nur lineare Algebra' })).toContainText(
    `zuletzt ${first} von 50 Punkten`,
  )
  expect(errors).toEqual([])
})

// M13 Schritt 8b-5: Probeklausur „Nur Analysis“; gespeichert ist nur eine Probeklausur, darum warnt das Deckblatt vor dem
// Abbrechen einer anderen, die noch läuft
test('Probeklausur „Nur Analysis“: eigene Kachel, Warnung bei offener anderer, sieben Aufgaben, Formelsammlung, Abgabe', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/fach/mathe')
  const tiles = page.getByRole('region', { name: 'Klausur' }).getByRole('link', { name: /^Probeklausur/ })
  await expect(tiles).toHaveCount(3)
  await expect(tiles.filter({ hasText: 'Nur Analysis' })).toContainText('Nur Analysis: 45 Minuten, 50 Punkte')
  await expectCleanPage(page, 'Klausur-Karte mit drei Probeklausuren')
  // „Nur lineare Algebra“ beginnen, dann zur Analysis
  await tiles.filter({ hasText: 'Nur lineare Algebra' }).click()
  await page.getByRole('button', { name: 'Klausur beginnen' }).click()
  await expect(page).toHaveURL(/#\/probeklausur\/mathe-la\/\d+$/)
  const laId = Number(/(\d+)$/.exec(page.url())![1])
  await page.goto('./#/fach/mathe')
  await expect(tiles.filter({ hasText: 'Nur lineare Algebra' })).toContainText(`Nr. ${laId} läuft, weiterschreiben`)
  await tiles.filter({ hasText: 'Nur Analysis' }).click()
  await expect(page).toHaveURL(/#\/probeklausur\/mathe-an$/)
  await expect(page.getByRole('region', { name: 'Andere offene Probeklausur' })).toContainText(`Probeklausur Nr. ${laId} „Nur lineare Algebra“.`)
  await expect(page.getByText('nur mit den Aufgaben zur Analysis', { exact: false })).toBeVisible()
  await expect(page.getByRole('listitem').filter({ hasText: /^1\. Gebrochen-rationale Funktion untersuchen$/ })).toBeVisible()
  await expect(page.getByRole('listitem').filter({ hasText: /^7\. Grenzwert mit L’Hospital$/ })).toBeVisible()
  await expectCleanPage(page, 'Deckblatt Analysis')
  await page.getByRole('button', { name: 'Klausur beginnen' }).click()
  await expect(page.getByText('wird dabei abgebrochen', { exact: false })).toContainText(`Nr. ${laId} „Nur lineare Algebra“`)
  await page.getByRole('button', { name: 'Ja, neu beginnen' }).click()
  await expect(page).toHaveURL(/#\/probeklausur\/mathe-an\/\d+$/)
  const id = Number(/(\d+)$/.exec(page.url())![1])
  const exam = mathMockExam(MATH_AN_MOCK, id)
  await expect(page.getByRole('navigation', { name: 'Aufgaben' }).getByRole('button')).toHaveCount(7)
  await expect(page.getByRole('heading', { name: /^Aufgabe 1: Gebrochen-rationale Funktion untersuchen/ })).toBeVisible()
  // Formelsammlung der Analysis, nicht die der linearen Algebra
  await page.getByRole('button', { name: 'Formelsammlung', exact: true }).click()
  const formulas = page.getByRole('dialog', { name: 'Formelsammlung' })
  await expect(formulas.getByText('Regel von L’Hospital')).toBeVisible()
  // Überschriften mit dem Namen der Tätigkeit, auch beim Ordner „ableitungen“
  await expect(formulas.getByRole('heading', { name: 'Ableiten', exact: true })).toBeVisible()
  await expect(formulas.getByText('ableitungen', { exact: true })).toHaveCount(0)
  await expect(formulas.getByText('Sarrus und Volumen')).toHaveCount(0)
  await expect(formulas.locator('code.text-red-700')).toHaveCount(0)
  await formulas.getByRole('button', { name: 'Schließen' }).click()

  // Aufgabe 7 (Grenzwert) ganz richtig, die übrigen offen
  await page.getByRole('navigation', { name: 'Aufgaben' }).getByRole('button', { name: /^Aufgabe 7/ }).click()
  await expect(page.getByRole('heading', { name: /^Aufgabe 7: Grenzwert mit L’Hospital/ })).toBeVisible()
  const task = exam.tasks[6].task
  const truth = truthOf(task)
  const items = page.getByTestId('exam-item')
  for (const [i, itemId] of task.parts.flatMap((p) => p.items.map((it) => it.id)).entries()) {
    const item = items.nth(i)
    const reveal = item.getByRole('button', { name: 'Auf Papier gelöst, Antworten zeigen' })
    if (await reveal.isVisible()) await reveal.click()
    const { build, option } = truth.get(itemId)!
    await item.getByRole('group', { name: 'Antworten' }).getByRole('button').nth(build.options.findIndex((o) => o.id === option.id)).click()
  }
  await expect(page.getByRole('navigation', { name: 'Aufgaben' }).getByRole('button', { name: 'Aufgabe 7, fertig' })).toBeVisible()
  await expectCleanPage(page, 'Aufgabe 7 Analysis')
  await page.getByRole('button', { name: 'Klausur abgeben' }).click()
  await page.getByRole('button', { name: 'Ja, abgeben' }).click()
  const got = totalPoints(task)
  await expect(page.getByTestId('mock-score')).toHaveText(`${got} von 50 Punkten`)
  const hints = page.getByTestId('mock-block-hints').getByRole('listitem')
  await expect(hints).toHaveCount(3)
  await expect(hints.filter({ hasText: 'Grenzwert mit L’Hospital' })).toHaveCount(0)
  await expectCleanPage(page, 'Auswertung Analysis')

  // Überblick: eigener Abschnitt je Probeklausur, das Ergebnis steht bei „Nur Analysis“
  await page.getByRole('link', { name: 'Zum Klausur-Überblick' }).first().click()
  await expect(page.getByRole('region', { name: 'Probeklausur „Nur Analysis“' }).getByTestId('overview-mock-results')).toContainText(`Zuletzt: ${got} von 50 Punkten`)
  await expect(page.getByRole('region', { name: 'Probeklausur „Nur lineare Algebra“' })).toContainText('Noch keine Probeklausur geschrieben.')
  await page.goto('./#/fach/mathe')
  await expect(tiles.filter({ hasText: 'Nur Analysis' })).toContainText(`zuletzt ${got} von 50 Punkten`)
  await expect(tiles.filter({ hasText: 'Nur lineare Algebra' })).toContainText('Nur lineare Algebra: 45 Minuten, 50 Punkte')
  expect(errors).toEqual([])
})

// M13 Schritt 9: ganze Probeklausur, 90 Minuten, 100 Punkte, 11 bis 13 Aufgaben („Graph ablesen“ und „Umkehrfunktion“ nicht
// jedes Mal); am Handy stehen die Knöpfe der Aufgaben in zwei Zeilen
test('Ganze Probeklausur: Kachel zuerst, Deckblatt, bis zu 13 Aufgaben, beide Formelsammlungen, Abgabe mit 100 Punkten', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/fach/mathe')
  const tiles = page.getByRole('region', { name: 'Klausur' }).getByRole('link', { name: /^Probeklausur/ })
  await expect(tiles.first()).toContainText('Ganze Klausur: 90 Minuten, 100 Punkte')
  await expectCleanPage(page, 'Klausur-Karte')
  await tiles.first().click()
  await expect(page).toHaveURL(/#\/probeklausur\/mathe-ganz$/)
  await expect(page.getByText('Wie die echte Klausur: alle Aufgaben am Stück', { exact: false })).toBeVisible()
  const cover = page.getByRole('region', { name: 'Deckblatt' })
  await expect(cover.getByRole('definition').nth(0)).toHaveText('90 min')
  await expect(cover.getByRole('definition').nth(1)).toHaveText('100')
  await expect(cover.getByRole('definition').nth(2)).toHaveText('11–13')
  const blocks = cover.getByTestId('mock-blocks').getByRole('listitem')
  await expect(blocks).toHaveCount(13)
  await expect(blocks.nth(1)).toHaveText('Funktion aus einem Graphen ablesen (nicht in jeder Klausur)')
  await expect(blocks.nth(12)).toHaveText('Determinante mit Parameter')
  await expect(cover).toContainText('kommen zwei Bausteine nicht jedes Mal dran')
  await expectCleanPage(page, 'Deckblatt ganze Klausur')

  await page.getByRole('button', { name: 'Klausur beginnen' }).click()
  await expect(page).toHaveURL(/#\/probeklausur\/mathe-ganz\/\d+$/)
  const id = Number(/(\d+)$/.exec(page.url())![1])
  const exam = mathMockExam(MATH_FULL_MOCK, id)
  const n = exam.tasks.length
  await expect(page.getByRole('timer')).toHaveText(/^(90:00|89:\d\d)$/)
  await expect(page.getByRole('heading', { name: /^Aufgabe 1: Gebrochen-rationale Funktion untersuchen/ })).toBeVisible()
  const nav = page.getByRole('navigation', { name: 'Aufgaben' })
  await expect(nav.getByRole('button')).toHaveCount(n)
  // am Handy zwei Zeilen, am Laptop eine
  const firstBox = (await nav.getByRole('button').first().boundingBox())!
  const lastBox = (await nav.getByRole('button').last().boundingBox())!
  if (page.viewportSize()!.width < 768) expect(lastBox.y).toBeGreaterThan(firstBox.y + firstBox.height / 2)
  else expect(lastBox.y).toBeCloseTo(firstBox.y, 0)
  expect(firstBox.width).toBeGreaterThanOrEqual(40)
  await expectCleanPage(page, 'Aufgabe 1 ganze Klausur')
  // Formelsammlung: Analysis und lineare Algebra
  await page.getByRole('button', { name: 'Formelsammlung', exact: true }).click()
  const formulas = page.getByRole('dialog', { name: 'Formelsammlung' })
  await expect(formulas.getByText('Regel von L’Hospital')).toBeVisible()
  await expect(formulas.getByText('Sarrus und Volumen')).toBeVisible()
  await expect(formulas.locator('code.text-red-700')).toHaveCount(0)
  await formulas.getByRole('button', { name: 'Schließen' }).click()

  // letzte Aufgabe (Determinante) ganz richtig, die übrigen offen
  await nav.getByRole('button', { name: new RegExp(`^Aufgabe ${n},`) }).click()
  await expect(page.getByRole('heading', { name: new RegExp(`^Aufgabe ${n}: Determinante mit Parameter`) })).toBeVisible()
  const task = exam.tasks[n - 1].task
  const truth = truthOf(task)
  const items = page.getByTestId('exam-item')
  for (const [i, itemId] of task.parts.flatMap((p) => p.items.map((it) => it.id)).entries()) {
    const item = items.nth(i)
    const reveal = item.getByRole('button', { name: 'Auf Papier gelöst, Antworten zeigen' })
    if (await reveal.isVisible()) await reveal.click()
    const { build, option } = truth.get(itemId)!
    await item.getByRole('group', { name: 'Antworten' }).getByRole('button').nth(build.options.findIndex((o) => o.id === option.id)).click()
  }
  await expect(nav.getByRole('button', { name: `Aufgabe ${n}, fertig` })).toBeVisible()
  await page.getByRole('button', { name: 'Klausur abgeben' }).click()
  await page.getByRole('button', { name: 'Ja, abgeben' }).click()
  const got = totalPoints(task)
  await expect(page.getByTestId('mock-score')).toHaveText(`${got} von 100 Punkten`)
  // keine Hochrechnung: die Punkte selbst
  await expect(page.getByTestId('mock-pass')).toHaveText(
    `Bestanden ist die Klausur ab 40 von 100 Punkten, für eine 1,0 brauchst du etwa 90. Zum Bestehen fehlen noch ${40 - got} Punkte.`,
  )
  await expect(page.getByRole('region', { name: 'Ergebnis' }).getByRole('listitem')).toHaveCount(n)
  await expect(page.getByTestId('mock-block-hints').getByRole('listitem').filter({ hasText: 'Determinante mit Parameter' })).toHaveCount(0)
  await expectCleanPage(page, 'Auswertung ganze Klausur')

  // Überblick und Kachel
  await page.getByRole('link', { name: 'Zum Klausur-Überblick' }).first().click()
  await expect(page.getByRole('region', { name: 'Probeklausur „Ganze Klausur“' }).getByTestId('overview-mock-results')).toContainText(`Zuletzt: ${got} von 100 Punkten`)
  await page.goto('./#/fach/mathe')
  await expect(tiles.first()).toContainText(`Ganze Klausur: zuletzt ${got} von 100 Punkten`)

  // Deckblatt einer bestimmten Nummer mit weniger Aufgaben: genau ihre Aufgaben, nummeriert
  const other = [1, 2, 3, 4, 5, 6, 7, 8].map((no) => mathMockExam(MATH_FULL_MOCK, no)).find((e) => e.tasks.length < 13)!
  await page.goto(`./#/probeklausur/mathe-ganz/${other.id}`)
  await expect(cover.getByRole('definition').nth(2)).toHaveText(String(other.tasks.length))
  await expect(blocks).toHaveCount(other.tasks.length)
  await expect(blocks.nth(1)).toHaveText(/^2\. /)
  await expect(cover).not.toContainText('nicht in jeder Klausur')
  await expectCleanPage(page, 'Deckblatt mit Nummer')
  expect(errors).toEqual([])
})

// M13 Schritt 5b-2b: Graph ablesen mit r · 2^{ax} + b: Asymptote gestrichelt auf dem Blatt, die Gleichung in e-Form anders
// geschrieben eingetippt (a · ln(2) im Exponenten) zählt; mit der Basis 2 wäre sie noch nicht fertig
test('Graph ablesen: r · 2^{ax} + b, Gleichung in e-Form eingetippt gibt alle Punkte', async ({ page }) => {
  const errors = collectErrors(page)
  const seed = 20
  const task = mathExamTask(2, seed)!
  expect(task.form).toContain('|exp|')
  const truth = truthOf(task)
  const value = (id: string) => (truth.get(id)!.option.value as { wave: PV }).wave
  const paren = (v: PV) => `\\left(${pvLatex(v)}\\right)`
  const typed = `${paren(value('a-startwert'))}e^{${paren(value('a-verdopplung'))}\\ln\\left(2\\right)x}+${paren(value('a-asymptote'))}`
  const entries = truth.get('b-funktion')!.build.entries!
  expect(entries.check([[typed]]).kind).toBe('correct')
  expect(entries.check([[`${paren(value('a-startwert'))}\\cdot 2^{${paren(value('a-verdopplung'))}x}+${paren(value('a-asymptote'))}`]]).kind).toBe('unfinished')
  await page.goto(`./#/klausur/mathe/aufgabe/2/${seed}`)
  await expect(page.getByRole('heading', { name: 'Graph ablesen', level: 1 })).toBeVisible()
  const sheet = page.getByRole('region', { name: 'Aufgabe' })
  await expect(sheet.getByTestId('function-graph')).toBeVisible()
  await expect(sheet.getByText(/waagrechte Asymptote/)).toBeVisible()
  await expectCleanPage(page, 'Graph ablesen, Exponentialfunktion')
  const items = page.getByTestId('exam-item')
  const ids = task.parts.flatMap((p) => p.items.map((it) => it.id))
  for (const [i, id] of ids.entries()) {
    const item = items.nth(i)
    await item.getByRole('button', { name: 'Auf Papier gelöst, Antworten zeigen' }).click()
    const { build, option } = truth.get(id)!
    await item.getByRole('group', { name: 'Antworten' }).getByRole('button').nth(build.options.findIndex((o) => o.id === option.id)).click()
  }
  await page.getByRole('button', { name: 'Eintippen', exact: true }).first().click()
  const fn = items.nth(ids.indexOf('b-funktion'))
  await fn.getByRole('button', { name: 'Ändern' }).click()
  const field = fn.locator('math-field[data-ready][aria-label="Deine Funktionsgleichung"]')
  await expect(field).toBeVisible()
  await field.evaluate((el, v) => {
    ;(el as HTMLElement & { value: string }).value = v
    el.dispatchEvent(new Event('input', { bubbles: true }))
  }, typed)
  await fn.getByRole('button', { name: 'Übernehmen' }).click()
  await expect(fn.getByTestId('typed-answer')).toContainText('Deine Eingabe')
  await page.getByRole('button', { name: 'Abgeben', exact: true }).click()
  await expect(page.getByTestId('exam-score')).toHaveText('5 von 5 Punkten')
  await expect(sheet.getByText(/^Im Bild:/)).toBeVisible()
  await expectCleanPage(page, 'Graph ablesen, Exponentialfunktion Auswertung')
  expect(errors).toEqual([])
})

// M13 Schritt 6b-2: gebrochen-rationale Funktion untersuchen. Stellen mit Semikolon eingetippt (Hinweis über den Kästchen, Taste
// „;“), Asymptote eingetippt, in a) eine falsche Polordnung gewählt: d) rechnet mit ihr weiter (Folgefehler), nach der Abgabe die
// ganze Kurve
test('Gebrochen-rationale Funktion: Stellen und Asymptote eintippen, Vorzeichenschema mit eigener Ordnung zählt als Folgefehler', async ({ page }) => {
  const errors = collectErrors(page)
  // f(x) = (−2 + 4x − 2x²) / ((x + 1)(x − 3)) = −2(x − 1)² / ((x + 1)(x − 3)): Asymptote y = −2, f(0) = 2/3
  const seed = 6
  const task = mathExamTask(1, seed)!
  const truth = truthOf(task)
  const ids = task.parts.flatMap((p) => p.items.map((it) => it.id))
  const answers: Record<string, string> = Object.fromEntries([...truth].map(([id, t]) => [id, t.option.id]))
  // in a) eine Polordnung falsch, d) mit dem Schema aus der eigenen Ordnung
  answers['a-luecken'] = truth.get('a-luecken')!.build.options.find((o) => o.errorRuleId === 'unt-order-degree')!.id
  const own = examState(task, answers).find((s) => s.item.id === 'd-vorzeichen')!.build!
  expect(own.expected).not.toBe(own.correct)
  answers['d-vorzeichen'] = own.expected
  const typed: Record<string, string> = { 'a-definition': '-1;3', 'b-nullstellen': '1;1', 'b-achse': '2/3', 'c-senkrecht': '3;-1', 'c-asymptote': '-2' }
  for (const [id, text] of Object.entries(typed)) answers[id] = entryAnswer([[text]])
  const expected = gradeExam(task, answers).points
  expect(expected).toBe(totalPoints(task) - 1)
  await page.goto(`./#/klausur/mathe/aufgabe/1/${seed}`)
  await expect(page.getByRole('heading', { name: 'Gebrochen-rationale Funktion untersuchen', level: 1 })).toBeVisible()
  await page.getByRole('button', { name: 'Eintippen', exact: true }).first().click()
  const items = page.getByTestId('exam-item')
  for (const [i, id] of ids.entries()) {
    const item = items.nth(i)
    if (typed[id]) {
      await item.getByRole('button', { name: 'Eintippen' }).click()
      if (id === 'a-definition') await expect(item.getByText('Mehrere Stellen trennst du mit Semikolon')).toBeVisible()
      const field = item.locator('math-field[data-ready]')
      await expect(async () => {
        await field.focus()
        await expect(field).toBeFocused({ timeout: 500 })
      }).toPass()
      await page.keyboard.type(typed[id])
      await item.getByRole('button', { name: 'Übernehmen' }).click()
      await expect(item.getByTestId('typed-answer')).toContainText('Deine Eingabe')
      continue
    }
    const reveal = item.getByRole('button', { name: 'Auf Papier gelöst, Antworten zeigen' })
    if (await reveal.isVisible()) await reveal.click()
    const { build } = examState(task, answers).find((s) => s.item.id === id)!
    await item.getByRole('group', { name: 'Antworten' }).getByRole('button').nth(build!.options.findIndex((o) => o.id === answers[id])).click()
  }
  // e) Skizze (M13 Schritt 6b-3): vier Skizzen als Bilder
  await expect(items.nth(ids.indexOf('e-skizze')).getByTestId('curve-choice')).toHaveCount(4)
  await expectCleanPage(page, 'gebrochen-rational beantwortet')
  await page.getByRole('button', { name: 'Abgeben', exact: true }).click()
  const max = String(totalPoints(task)).replace('.', ',')
  await expect(page.getByTestId('exam-score')).toHaveText(`${String(expected).replace('.', ',')} von ${max} Punkten`)
  await expect(page.getByText('Richtig weitergerechnet (Folgefehler)')).toBeVisible()
  // nach der Abgabe die ganze Kurve mit Asymptote und Schnittpunkt mit der y-Achse
  const sketch = page.getByRole('region', { name: 'Aufgabe' }).getByTestId('curve-sketch')
  await expect(sketch).toBeVisible()
  await expect(sketch.locator('[data-asymptote]').first()).toBeAttached()
  await expect(sketch.locator('[data-mark="y-intercept"]')).toBeAttached()
  await expectCleanPage(page, 'gebrochen-rational Auswertung')
  expect(errors).toEqual([])
})

// M13 Schritt 7c: Tangenten mit Punktprobe; falsche Ableitung eingetippt, Berührpunkt, Tangente (eingetippt) und Punktprobe mit den eigenen
// Werten weitergerechnet: Nur die Ableitung kostet Punkte, nach der Abgabe der Graph mit der Tangente
test('Tangenten: mit eigener falscher Ableitung weitergerechnet zählen Berührpunkt, Tangente und Punktprobe als Folgefehler', async ({ page }) => {
  const errors = collectErrors(page)
  const seed = 49
  const task = mathExamTask(5, seed)!
  const truth = truthOf(task)
  const ids = task.parts.flatMap((p) => p.items.map((it) => it.id))
  expect(ids).toEqual(['a-ableitung', 'a-punkt', 'a-gleichung', 'b-probe'])
  const latexOf = (content: string) => content.replace(/^\$[^=]+= /, '').replace(/\$$/, '')
  const wrong = truth.get('a-ableitung')!.build.options.find((o) => o.errorRuleId === 'unt-tan-d-const')!
  const answers: Record<string, string> = { 'a-ableitung': entryAnswer([[latexOf(wrong.content)]]) }
  for (const id of ['a-punkt', 'a-gleichung', 'b-probe']) {
    const build = examState(task, answers).find((s) => s.item.id === id)!.build!
    expect(build.expected, id).not.toBe(build.correct)
    answers[id] = id === 'a-gleichung' ? entryAnswer([[latexOf(build.expected)]]) : build.expected
  }
  const expected = gradeExam(task, answers).points
  expect(expected).toBe(totalPoints(task) - 1.5)
  await page.goto(`./#/klausur/mathe/aufgabe/5/${seed}`)
  await expect(page.getByRole('heading', { name: 'Tangenten', level: 1, exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Eintippen', exact: true }).first().click()
  const items = page.getByTestId('exam-item')
  for (const [i, id] of ids.entries()) {
    const item = items.nth(i)
    const typed = /^eingabe:/.test(answers[id]) ? (JSON.parse(answers[id].slice('eingabe:'.length)) as string[][])[0][0] : null
    if (typed !== null) {
      await item.getByRole('button', { name: 'Eintippen' }).click()
      const field = item.locator(`math-field[data-ready][aria-label="${id === 'a-ableitung' ? 'Deine Ableitung' : 'Deine Tangente'}"]`)
      await expect(field).toBeVisible()
      await field.evaluate((el, value) => {
        ;(el as HTMLElement & { value: string }).value = value
        el.dispatchEvent(new Event('input', { bubbles: true }))
      }, typed)
      await item.getByRole('button', { name: 'Übernehmen' }).click()
      await expect(item.getByTestId('typed-answer')).toContainText('Deine Eingabe')
      continue
    }
    const reveal = item.getByRole('button', { name: 'Auf Papier gelöst, Antworten zeigen' })
    if (await reveal.isVisible()) await reveal.click()
    const { build } = examState(task, answers).find((s) => s.item.id === id)!
    await item.getByRole('group', { name: 'Antworten' }).getByRole('button').nth(build!.options.findIndex((o) => o.id === answers[id])).click()
  }
  await expectCleanPage(page, 'Tangenten beantwortet')
  await page.getByRole('button', { name: 'Abgeben', exact: true }).click()
  const max = String(totalPoints(task)).replace('.', ',')
  await expect(page.getByTestId('exam-score')).toHaveText(`${String(expected).replace('.', ',')} von ${max} Punkten`)
  await expect(page.getByText('Richtig weitergerechnet (Folgefehler)').first()).toBeVisible()
  await expect(page.getByRole('region', { name: 'Aufgabe' }).getByTestId('function-graph')).toBeVisible()
  await expectCleanPage(page, 'Tangenten Auswertung')
  expect(errors).toEqual([])
})

// M13 Schritt 8b-3: Kurvendiskussion (2x − 5)·e^{x} mit allen Teilen; Nullstellen und Stellen eingetippt, die Monotonie vertauscht und die
// Extrema damit weitergerechnet: Nur die Monotonie kostet Punkte; Skizzen als Bilder, nach der Abgabe der Graph
test('Kurvendiskussion: Stellen eintippen, Extrema aus der eigenen Monotonie zählen als Folgefehler', async ({ page }) => {
  const errors = collectErrors(page)
  const seed = 1
  const task = mathExamTask(6, seed)!
  const truth = truthOf(task)
  const ids = task.parts.flatMap((p) => p.items.map((it) => it.id))
  expect(task.givenLatex).toBe('f(x) = \\left(2x - 5\\right)e^{x}')
  const answers: Record<string, string> = Object.fromEntries([...truth].map(([id, t]) => [id, t.option.id]))
  answers['c-monotonie'] = truth.get('c-monotonie')!.build.options.find((o) => o.errorRuleId === 'unt-disk-mono-swapped')!.id
  const own = examState(task, answers).find((s) => s.item.id === 'c-extrema')!.build!
  expect(own.expected).not.toBe(own.correct)
  answers['c-extrema'] = own.expected
  const typed: Record<string, string> = { 'a-nullstellen': '5/2', 'c-stellen': '3/2', 'd-wendestellen': '1/2' }
  for (const [id, text] of Object.entries(typed)) answers[id] = entryAnswer([[text]])
  const expected = gradeExam(task, answers).points
  expect(expected).toBe(totalPoints(task) - 1)
  await page.goto(`./#/klausur/mathe/aufgabe/6/${seed}`)
  await expect(page.getByRole('heading', { name: 'Kurvendiskussion', level: 1, exact: true })).toBeVisible()
  await expect(page.getByText('Zur Kontrolle:')).toBeVisible()
  await page.getByRole('button', { name: 'Eintippen', exact: true }).first().click()
  const items = page.getByTestId('exam-item')
  for (const [i, id] of ids.entries()) {
    const item = items.nth(i)
    if (typed[id]) {
      await item.getByRole('button', { name: 'Eintippen' }).click()
      if (id === 'a-nullstellen') await expect(item.getByText('Tippe jede Nullstelle so oft')).toBeVisible()
      const field = item.locator('math-field[data-ready]')
      await expect(async () => {
        await field.focus()
        await expect(field).toBeFocused({ timeout: 500 })
      }).toPass()
      await page.keyboard.type(typed[id])
      await item.getByRole('button', { name: 'Übernehmen' }).click()
      await expect(item.getByTestId('typed-answer')).toContainText('Deine Eingabe')
      continue
    }
    const reveal = item.getByRole('button', { name: 'Auf Papier gelöst, Antworten zeigen' })
    if (await reveal.isVisible()) await reveal.click()
    const { build } = examState(task, answers).find((s) => s.item.id === id)!
    await item.getByRole('group', { name: 'Antworten' }).getByRole('button').nth(build!.options.findIndex((o) => o.id === answers[id])).click()
  }
  // f) Skizze: vier Skizzen als Bilder
  await expect(items.nth(ids.indexOf('f-skizze')).getByTestId('curve-choice')).toHaveCount(4)
  await expectCleanPage(page, 'Kurvendiskussion beantwortet')
  await page.getByRole('button', { name: 'Abgeben', exact: true }).click()
  const max = String(totalPoints(task)).replace('.', ',')
  await expect(page.getByTestId('exam-score')).toHaveText(`${String(expected).replace('.', ',')} von ${max} Punkten`)
  await expect(page.getByText('Richtig weitergerechnet (Folgefehler)').first()).toBeVisible()
  await expect(page.getByRole('region', { name: 'Aufgabe' }).getByTestId('function-graph')).toBeVisible()
  // seit 8b-4 darunter f, f′ und f″ untereinander
  await expect(page.getByRole('region', { name: 'Aufgabe' }).getByTestId('deriv-stack')).toHaveAttribute('data-panels', /^f d1/)
  await expectCleanPage(page, 'Kurvendiskussion Auswertung')
  expect(errors).toEqual([])
})
