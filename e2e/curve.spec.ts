import { type Page, expect, test } from '@playwright/test'

// Funktion untersuchen (M13 Schritt 6a-1, Vorzeichenschema seit 6a-2): Kachel auf der Mathe-Seite, Seite der Tätigkeit mit den
// Bausteinen in zwei Gruppen, Aufgaben aller Stufen geführt lösen, „Frei“ geht geführt weiter, Lernkarte mit Rechenweg,
// Klausur-Überblick führt hierher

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

test('Mathe-Seite zeigt die Kachel „Funktion untersuchen“, die Tätigkeit hat Funktionen und Fragen zum Ankreuzen', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/fach/mathe')
  await page.getByRole('link', { name: /^Funktion untersuchen/ }).first().click()
  await expect(page.getByRole('heading', { name: 'Funktion untersuchen', level: 1 })).toBeVisible()
  await expect(page.getByRole('checkbox', { name: 'Gebrochen-rational', exact: true })).toBeChecked()
  await expect(page.getByRole('checkbox', { name: 'Definitionsbereich und Lücken', exact: true })).toBeChecked()
  await expect(page.getByRole('checkbox', { name: 'Nullstellen mit Ordnung', exact: true })).toBeChecked()
  await expect(page.getByRole('checkbox', { name: 'Vorzeichen', exact: true })).toBeChecked()
  await expect(page.getByTestId('example').locator('.katex').first()).toBeVisible()
  await expectCleanPage(page, 'Tätigkeit Funktion untersuchen')
  expect(errors).toEqual([])
})

test('Aufgaben aller Stufen lassen sich geführt lösen', async ({ page }) => {
  test.setTimeout(150_000)
  const errors = collectErrors(page)
  for (const [number, level] of [
    ['luecken.1-2', 1],
    ['nullstellen.1-4', 1],
    ['luecken.2-4', 2],
    ['nullstellen.3-2', 3],
    ['luecken.4-44', 4],
    ['luecken.5-2', 5],
    ['vorzeichen.1-1', 1],
    ['vorzeichen.5-74', 5],
  ] as const) {
    await page.goto(`./#/ueben/untersuchen/${number}`)
    await expect(page.getByText(`Stufe ${level}`, { exact: false }).first()).toBeVisible()
    await expect(page.locator('.katex').first()).toBeVisible()
    await solveWholeTask(page, number)
    await expect(page.getByTestId('result').locator('.katex').first()).toBeVisible()
    await expectCleanPage(page, `${number} gelöst`)
  }
  expect(errors).toEqual([])
})

test('„Selbst eintippen“ gibt es nicht, eine Adresse des freien Modus zeigt die Aufgabe geführt', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/frei/untersuchen/luecken.3-1')
  await expect(page.locator('#question')).toBeVisible()
  await expect(answers(page).first()).toBeVisible()
  expect(errors).toEqual([])
})

test('Lernkarten „Hebbare Lücke oder Pol“ und „Vorzeichenschema“ zeigen einen Rechenweg der Engine, der Klausur-Überblick führt zur Tätigkeit', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/karten/untersuchen/unt-luecken')
  await expect(page.getByRole('heading', { name: 'Hebbare Lücke oder Pol' })).toBeVisible()
  await expect(page.getByText('Art der Lücke').first()).toBeVisible()
  await expectCleanPage(page, 'Karte')
  await page.goto('./#/karten/untersuchen/unt-vorzeichen')
  await expect(page.getByRole('heading', { name: 'Vorzeichenschema', level: 1 })).toBeVisible()
  await expect(page.getByText('Stellen im Vorzeichenschema').first()).toBeVisible()
  await expectCleanPage(page, 'Karte Vorzeichenschema')
  await page.goto('./#/klausur/mathe')
  await expect(page.getByText('Gebrochen-rationale Funktion untersuchen').first()).toBeVisible()
  expect(errors).toEqual([])
})
