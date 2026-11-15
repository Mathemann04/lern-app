import { type Page, expect, test } from '@playwright/test'
import { totalPoints, truthOf } from '../src/engine/exam/grade.ts'
import { mathExamTask } from '../src/engine/mathExam/index.ts'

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

test('Klausur-Karte und Überblick: 13 Bausteine, sechs mit Klausuraufgabe, „Bausteine üben" kreuzt passend an', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/fach/mathe')
  const card = page.getByRole('region', { name: 'Klausur' })
  await expect(card.getByTestId('mock-soon')).toContainText('kommt bald')
  await card.getByRole('link', { name: /Klausur-Überblick/ }).click()
  await expect(page).toHaveURL(/#\/klausur\/mathe$/)
  const rows = page.getByTestId('exam-task-row')
  await expect(rows).toHaveCount(13)
  await expect(page.getByRole('link', { name: /^Klausuraufgabe \d+ üben$/ })).toHaveCount(6)
  await expect(page.getByRole('listitem', { name: 'Klausuraufgabe 1', exact: true })).toContainText('kommt noch')
  await expect(page.getByRole('listitem', { name: 'Klausuraufgabe 13' }).getByTestId('confidence')).toHaveText('noch nicht geübt')
  await expectCleanPage(page, 'Überblick Mathe')
  // „Bausteine üben" bei der Determinante: nur „Determinanten" angekreuzt
  await page.getByRole('listitem', { name: 'Klausuraufgabe 13' }).getByRole('link', { name: 'Bausteine üben' }).click()
  await expect(page.getByRole('heading', { name: 'Matrizen und Gleichungssysteme', level: 1 })).toBeVisible()
  await expect(page.getByRole('checkbox', { name: 'Determinanten', exact: true })).toBeChecked()
  await expect(page.getByRole('checkbox', { name: 'Inverse Matrix', exact: true })).not.toBeChecked()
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
// (11), je in jeder Form einmal
for (const [no, title, seeds] of [
  [10, 'Lineares Gleichungssystem mit Parameter', [1, 4, 11, 12]],
  [12, 'Matrizen', [1, 3, 5]],
  [9, 'Vektoren mit Parameter', [1, 3, 4]],
  [11, 'Geraden und Ebenen', [1, 2, 4, 8, 11]],
] as const) {
  test(`Klausuraufgabe ${no}: Blatt passt aufs Handy, alles richtig ausgewählt gibt alle Punkte`, async ({ page }) => {
    const errors = collectErrors(page)
    for (const seed of seeds) {
      const task = mathExamTask(no, seed)!
      const truth = truthOf(task)
      await page.goto(`./#/klausur/mathe/aufgabe/${no}/${seed}`)
      await expect(page.getByRole('heading', { name: title, level: 1, exact: true })).toBeVisible()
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
