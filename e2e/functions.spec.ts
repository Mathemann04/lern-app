import { type Page, expect, test } from '@playwright/test'

// Funktionen (M13 Schritt 5a-1): Kachel auf der Mathe-Seite, Seite der Tätigkeit mit dem Baustein „Umkehrfunktion“,
// Aufgaben der Stufen 1, 3, 4 und 5 geführt lösen, Lernkarte mit Rechenweg, freier Modus mit typischem Fehler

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

async function solveWholeTask(page: Page) {
  for (let step = 0; step < 30; step++) {
    if (await page.getByRole('heading', { name: 'Geschafft!' }).isVisible()) return
    await expect(page.locator('#question')).toBeVisible()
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

test('Mathe-Seite zeigt die Kachel „Funktionen“, die Seite der Tätigkeit hat den Baustein „Umkehrfunktion“', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/fach/mathe')
  await page.getByRole('link', { name: /^Funktionen/ }).first().click()
  await expect(page.getByRole('heading', { name: 'Funktionen', level: 1 })).toBeVisible()
  await expect(page.getByRole('checkbox', { name: 'Umkehrfunktion', exact: true })).toBeChecked()
  await expect(page.getByTestId('example').locator('.katex').first()).toBeVisible()
  await expectCleanPage(page, 'Tätigkeit Funktionen')
  expect(errors).toEqual([])
})

test('Umkehrfunktion: Aufgaben der Stufen 1, 3, 4 und 5 lassen sich geführt lösen', async ({ page }) => {
  test.setTimeout(120_000)
  const errors = collectErrors(page)
  for (const [level, seed] of [
    [1, 6],
    [3, 2],
    [4, 1],
    [4, 5],
    [5, 11],
  ]) {
    await page.goto(`./#/ueben/funktionen/umkehr.${level}-${seed}`)
    await solveWholeTask(page)
    await expect(page.getByTestId('result').locator('.katex').first()).toBeVisible()
    await expectCleanPage(page, `Umkehrfunktion Stufe ${level}`)
  }
  expect(errors).toEqual([])
})

test('Funktionen: Lernkarte mit Rechenweg', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/karten/funktionen/fkt-umkehr')
  await expect(page.getByRole('heading', { name: 'Umkehrfunktion: auflösen und tauschen' })).toBeVisible()
  await expect(page.getByLabel('Beispiel').locator('.katex').first()).toBeVisible()
  await expectCleanPage(page, 'Lernkarte Umkehrfunktion')
  expect(errors).toEqual([])
})

test('Frei: Umkehrfunktion eintippen, „x und y nicht vertauscht“ erkannt', async ({ page }) => {
  const errors = collectErrors(page)
  // umkehr.1-2: f(x) = -2(1 - x) - 6, f^{-1}(x) = \frac{x + 8}{2}
  await page.goto('./#/frei/funktionen/umkehr.1-2')
  const field = page.locator('math-field[data-ready]').first()
  await expect(async () => {
    await field.focus()
    await expect(field).toBeFocused({ timeout: 500 })
  }).toPass()
  // im Bruch: nach dem Nenner mit dem Pfeil hinaus
  await page.keyboard.type('y/2')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.type('+4')
  await page.getByRole('button', { name: 'Prüfen' }).click()
  await expect(page.getByText(/nicht vertauscht/).first()).toBeVisible()
  await expect(async () => {
    await field.focus()
    await expect(field).toBeFocused({ timeout: 500 })
  }).toPass()
  await page.keyboard.press('Control+A')
  await page.keyboard.press('Backspace')
  await page.keyboard.type('x/2')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.type('+4')
  await page.getByRole('button', { name: 'Prüfen' }).click()
  await expect(page.getByText('Richtig!', { exact: true })).toBeVisible()
  await expectCleanPage(page, 'Umkehrfunktion frei')
  expect(errors).toEqual([])
})
