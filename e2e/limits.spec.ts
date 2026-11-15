import { type Page, expect, test } from '@playwright/test'

// Grenzwerte (M13 Schritt 3a): Kachel auf der Mathe-Seite, Seite der Tätigkeit mit vier Bausteinen, Aufgaben jedes
// Bausteins geführt lösen (Stufe 1, 3 und 5), Lernkarte mit Rechenweg, freier Modus mit typischem Fehler und
// „Existiert nicht“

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

test('Mathe-Seite zeigt die Kachel „Grenzwerte“, die Seite der Tätigkeit hat vier Bausteine', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/fach/mathe')
  await page.getByRole('link', { name: /Grenzwerte/ }).first().click()
  await expect(page.getByRole('heading', { name: 'Grenzwerte', level: 1 })).toBeVisible()
  for (const name of ['Einsetzen und Kürzen', 'L’Hospital', 'Produkte, Differenzen, Potenzen', 'Einseitige Grenzwerte']) await expect(page.getByRole('checkbox', { name, exact: true })).toBeChecked()
  await expect(page.getByTestId('example').locator('.katex').first()).toBeVisible()
  await expectCleanPage(page, 'Tätigkeit Grenzwerte')
  expect(errors).toEqual([])
})

for (const block of ['kuerzen', 'hospital', 'umformen', 'einseitig'])
  test(`Grenzwerte, ${block}: Aufgaben der Stufen 1, 3 und 5 lassen sich lösen`, async ({ page }) => {
    test.setTimeout(90_000)
    const errors = collectErrors(page)
    for (const level of [1, 3, 5]) {
      await page.goto(`./#/ueben/grenzwerte/${block}.${level}-${10 + level}`)
      await solveWholeTask(page)
      await expectCleanPage(page, `${block} Stufe ${level}`)
    }
    expect(errors).toEqual([])
  })

test('Grenzwerte: Lernkarte mit Rechenweg', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/karten/grenzwerte/lim-hospital')
  await expect(page.getByRole('heading', { name: 'Regel von L’Hospital' })).toBeVisible()
  await expect(page.getByLabel('Beispiel').locator('.katex').first()).toBeVisible()
  await expectCleanPage(page, 'Lernkarte L’Hospital')
  expect(errors).toEqual([])
})

test('Frei: Grenzwert eintippen, Vorzeichenfehler erkannt; „Existiert nicht“ beim Pol', async ({ page }) => {
  const errors = collectErrors(page)
  // kuerzen.1-2: \lim_{x \to 3} \frac{-2x + 6}{2x^2 - 16x + 30} = \frac{1}{2}
  await page.goto('./#/frei/grenzwerte/kuerzen.1-2')
  const field = page.locator('math-field[data-ready]').first()
  await field.focus()
  await expect(field).toBeFocused()
  await page.keyboard.type('-1/2')
  await page.getByRole('button', { name: 'Prüfen' }).click()
  await expect(page.getByText('Typischer Fehler: Vorzeichen beim Einsetzen falsch.')).toBeVisible()
  await field.focus()
  await page.keyboard.press('Control+A')
  await page.keyboard.press('Backspace')
  await page.keyboard.type('1/2')
  await page.getByRole('button', { name: 'Prüfen' }).click()
  await expect(page.getByText('Richtig!', { exact: true })).toBeVisible()
  await expectCleanPage(page, 'Grenzwert frei')
  // einseitig.1-1: Pol mit verschiedenen Seiten
  await page.goto('./#/frei/grenzwerte/einseitig.1-1')
  await page.getByRole('button', { name: 'Existiert nicht' }).click()
  await expect(page.getByText('Richtig!', { exact: true })).toBeVisible()
  expect(errors).toEqual([])
})
