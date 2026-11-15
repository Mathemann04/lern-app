import { type Page, expect, test } from '@playwright/test'

// Technische Mechanik 1 (M11 Schritt 1a): Fach mit der Tätigkeit „Lagerkräfte“, Seite der Tätigkeit mit vier Bausteinen
// und Beispielbild, Aufgaben jedes Bausteins in den Stufen 1 bis 3 geführt lösen (mit Schätzen, Bild der Aufgabe und
// Freikörperbild am Schluss), Lernkarte mit Bild und Rechenweg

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
const estimateFeedback = (page: Page) => page.getByTestId('estimate-feedback')

async function solveWholeTask(page: Page) {
  for (let step = 0; step < 30; step++) {
    if (await page.getByRole('heading', { name: 'Geschafft!' }).isVisible()) return
    await expect(page.locator('#question')).toBeVisible()
    const count = await answers(page).count()
    for (let i = 0; i < count; i++) {
      const button = answers(page).nth(i)
      if (await button.isDisabled()) continue
      await button.click()
      await correctFeedback(page).or(wrongFeedback(page)).or(estimateFeedback(page)).waitFor()
      if (await estimateFeedback(page).isVisible()) break
      if (await correctFeedback(page).isVisible()) break
    }
    await page.getByRole('button', { name: /^(Weiter|Ergebnis ansehen)$/ }).click()
  }
  await expect(page.getByRole('heading', { name: 'Geschafft!' })).toBeVisible()
}

test('Fach „Technische Mechanik 1“ mit der Tätigkeit „Lagerkräfte“, vier Bausteine und Beispielbild', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/fach/mechanik')
  await expect(page.getByRole('heading', { name: 'Technische Mechanik 1', level: 1 })).toBeVisible()
  await expect(page.getByText(/Fachwerke/)).toBeVisible()
  await page.getByRole('link', { name: /Lagerkräfte/ }).first().click()
  await expect(page.getByRole('heading', { name: 'Lagerkräfte', level: 1 })).toBeVisible()
  for (const name of ['Einzelkräfte', 'Einzelmomente', 'Streckenlasten', 'Einspannung']) await expect(page.getByRole('checkbox', { name, exact: true })).toBeChecked()
  // Beispielbild mit Namen der Punkte und Lasten
  const example = page.getByTestId('statics').first()
  await expect(example).toBeVisible()
  await expect(example.locator('.katex').first()).toBeVisible()
  await expectCleanPage(page, 'Tätigkeit Lagerkräfte')
  // Stufen 1 bis 3 wählbar, 4 und 5 kommen in Schritt 1b
  const levels = page.getByRole('radio', { name: /^Stufe \d/ })
  await expect(levels).toHaveCount(5)
  for (const i of [0, 1, 2]) await expect(levels.nth(i)).toBeEnabled()
  for (const i of [3, 4]) await expect(levels.nth(i)).toBeDisabled()
  expect(errors).toEqual([])
})

for (const block of ['einzelkraft', 'einzelmoment', 'streckenlast', 'einspannung'])
  test(`Lagerkräfte, ${block}: Aufgaben der Stufen 1 bis 3 lassen sich lösen`, async ({ page }) => {
    test.setTimeout(90_000)
    const errors = collectErrors(page)
    for (const level of [1, 2, 3]) {
      await page.goto(`./#/ueben/tm-lager/${block}.${level}-${20 + level}`)
      // Bild der Aufgabe mit Namen, ohne Lagerkräfte
      await expect(page.getByTestId('statics')).toHaveCount(1)
      await expect(page.getByTestId('statics').locator('.katex').first()).toBeVisible()
      await expectCleanPage(page, `${block}.${level}`)
      await solveWholeTask(page)
      // Freikörperbild mit den Lagerkräften
      await expect(page.getByRole('figure', { name: 'Freikörperbild mit den Lagerkräften' })).toBeVisible()
      if (level >= 2) await expect(page.getByTestId('estimate-result')).toHaveCount(1)
      await expectCleanPage(page, `${block}.${level} fertig`)
    }
    expect(errors).toEqual([])
  })

test('falsche Gleichung zeigt „Warum ist das falsch?“ mit eigenem Text', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/ueben/tm-lager/einzelkraft.1-5')
  // Gleichung wählen: alle Antworten durchgehen, bis eine falsch ist
  await expect(page.locator('#question')).toBeVisible()
  const count = await answers(page).count()
  for (let i = 0; i < count; i++) {
    await answers(page).nth(i).click()
    await correctFeedback(page).or(wrongFeedback(page)).waitFor()
    if (await wrongFeedback(page).isVisible()) break
  }
  await expect(wrongFeedback(page)).toBeVisible()
  await expect(page.getByText(/Momentengleichung|Unbekannte|Gleichung/).first()).toBeVisible()
  expect(errors).toEqual([])
})

test('Lernkarte „Schräge Kraft zerlegen“ zeigt ein Beispiel mit Bild', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/karten/mechanik/tm-schraeg')
  await expect(page.getByRole('heading', { name: 'Schräge Kraft zerlegen' })).toBeVisible()
  await expect(page.getByTestId('statics').first()).toBeVisible()
  await expectCleanPage(page, 'Karte schräge Kraft')
  expect(errors).toEqual([])
})
