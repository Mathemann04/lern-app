import { type Page, expect, test } from '@playwright/test'

// Kurvendiskussion mit e und ln (M13 Schritt 8a-1) in der Tätigkeit „Funktion untersuchen“: neue Bausteine „Mit ln“ und „Monotonie und
// Extrema“, Aufgaben aller Stufen geführt lösen, beim Ergebnis der Graph mit steigenden (blau) und fallenden (orange) Stücken,
// Lernkarte, Klausur-Überblick führt mit „Bausteine üben“ hierher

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

const answers = (page: Page) => page.getByRole('group', { name: 'Antworten' }).getByRole('button')
const correctFeedback = (page: Page) => page.getByText('Richtig!', { exact: true })
const wrongFeedback = (page: Page) => page.getByText('Nicht ganz. Versuch es noch einmal.')

async function solveWholeTask(page: Page, context: string) {
  for (let step = 0; step < 30; step++) {
    if (await page.getByRole('heading', { name: 'Geschafft!' }).isVisible()) return
    await expect(page.locator('#question')).toBeVisible()
    await expectCleanPage(page, `${context}, Schritt ${step + 1}`)
    const count = await answers(page).count()
    for (let i = 0; i < count; i++) {
      const button = answers(page).nth(i)
      if (await button.isDisabled()) continue
      await button.click()
      await correctFeedback(page).or(wrongFeedback(page)).waitFor()
      if (await correctFeedback(page).isVisible()) break
    }
    await page.getByRole('button', { name: /^(Weiter|Ergebnis ansehen)$/ }).click()
  }
  await expect(page.getByRole('heading', { name: 'Geschafft!' })).toBeVisible()
}

test('Funktion untersuchen hat die Bausteine „Mit ln“ und „Monotonie und Extrema“; „nur“ diese zeigt ein Beispiel mit ln', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/thema/untersuchen')
  await expect(page.getByRole('heading', { name: 'Funktion untersuchen', level: 1 })).toBeVisible()
  for (const name of ['Mit e-Funktion', 'Mit ln', 'Monotonie und Extrema']) await expect(page.getByRole('checkbox', { name, exact: true })).toBeChecked()
  await page.getByRole('button', { name: 'Keine' }).first().click()
  await page.getByRole('checkbox', { name: 'Mit ln', exact: true }).check()
  await page.getByRole('checkbox', { name: 'Monotonie und Extrema', exact: true }).check()
  await expect(page.getByTestId('example').locator('.katex').first()).toBeVisible()
  await expect(page.getByTestId('example')).toContainText('ln')
  await expectCleanPage(page, 'Tätigkeit mit ln')
  expect(errors).toEqual([])
})

test('Kurvendiskussionen aller Stufen lassen sich geführt lösen, beim Ergebnis der Graph in zwei Farben', async ({ page }) => {
  test.setTimeout(180_000)
  const errors = collectErrors(page)
  for (const [number, level, mono] of [
    ['diskussion.1-2', 1, true],
    ['diskussion.2-3', 2, true],
    ['diskussion.3-4', 3, true],
    ['diskussion.4-3', 4, true],
    ['diskussion.5-2', 5, false],
    ['diskussion.5-1', 5, true],
  ] as const) {
    await page.goto(`./#/ueben/untersuchen/${number}`)
    await expect(page.getByText(`Stufe ${level}`, { exact: false }).first()).toBeVisible()
    await expect(page.locator('.katex').first()).toBeVisible()
    await solveWholeTask(page, number)
    await expect(page.getByTestId('result').locator('.katex').first()).toBeVisible()
    const graph = page.getByTestId('function-graph')
    await expect(graph).toBeVisible()
    if (mono) {
      // steigende Stücke blau, fallende orange, dazu Hoch- oder Tiefpunkt
      await expect(graph.locator('path[stroke="var(--vec-a)"]').first()).toBeAttached()
      await expect(graph.locator('path[stroke="var(--vec-b)"]').first()).toBeAttached()
      await expect(page.getByText('Blau:', { exact: false }).first()).toBeVisible()
    }
    await expectCleanPage(page, `${number} gelöst`)
  }
  expect(errors).toEqual([])
})

test('Lernkarte „Monotonie und Extrema“ zeigt Rechenweg und Graph; der Klausur-Überblick führt mit „Bausteine üben“ zur Kurvendiskussion', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/karten/untersuchen/unt-disk-monotonie')
  await expect(page.getByRole('heading', { name: /^Monotonie und Extrema/, level: 1 })).toBeVisible()
  await expect(page.getByTestId('function-graph').first()).toBeVisible()
  await expectCleanPage(page, 'Karte Monotonie')
  await page.goto('./#/klausur/mathe')
  const row = page.getByRole('listitem', { name: 'Klausuraufgabe 6', exact: true })
  await expect(row).toContainText('kommt noch')
  await row.getByRole('link', { name: 'Bausteine üben' }).click()
  await expect(page.getByRole('heading', { name: 'Funktion untersuchen', level: 1 })).toBeVisible()
  for (const name of ['Mit ln', 'Mit e-Funktion', 'Monotonie und Extrema', 'Nullstellen mit Ordnung']) await expect(page.getByRole('checkbox', { name, exact: true })).toBeChecked()
  await expect(page.getByRole('checkbox', { name: 'Tangenten', exact: true })).not.toBeChecked()
  expect(errors).toEqual([])
})
