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

// seit M14 Schritt 3 drei Themen: Grenzwerte von Funktionen und Einseitige Grenzwerte und Pole im Gebiet Grenzwerte und
// Stetigkeit, Regel von L’Hospital in der Differentialrechnung
test('Grenzwerte sind drei Themen, jedes mit seinen Bausteinen', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/gebiet/grenzwerte-stetigkeit')
  await page.getByRole('link', { name: /^Grenzwerte von Funktionen/ }).click()
  await expect(page.getByRole('heading', { name: 'Grenzwerte von Funktionen', level: 1 })).toBeVisible()
  await expect(page.getByRole('checkbox', { name: 'Einsetzen und Kürzen', exact: true })).toBeChecked()
  await expect(page.getByRole('checkbox')).toHaveCount(1)
  await expect(page.getByTestId('example').locator('.katex').first()).toBeVisible()
  await expectCleanPage(page, 'Thema Grenzwerte von Funktionen')
  await page.goto('./#/gebiet/differentialrechnung')
  await page.getByRole('link', { name: /^Regel von L’Hospital/ }).click()
  await expect(page.getByRole('heading', { name: 'Regel von L’Hospital', level: 1 })).toBeVisible()
  for (const name of ['L’Hospital', 'Produkte, Differenzen, Potenzen']) await expect(page.getByRole('checkbox', { name, exact: true })).toBeChecked()
  await expect(page.getByRole('checkbox')).toHaveCount(2)
  await expect(page.getByTestId('example').locator('.katex').first()).toBeVisible()
  await expectCleanPage(page, 'Thema Regel von L’Hospital')
  await page.goto('./#/thema/einseitig')
  await expect(page.getByRole('heading', { name: 'Einseitige Grenzwerte und Pole', level: 1 })).toBeVisible()
  await expect(page.getByRole('checkbox', { name: 'Einseitige Grenzwerte', exact: true })).toBeChecked()
  await expectCleanPage(page, 'Thema Einseitige Grenzwerte und Pole')
  expect(errors).toEqual([])
})

const TOPIC_OF: Record<string, string> = { kuerzen: 'grenzwerte', hospital: 'hospital', umformen: 'hospital', einseitig: 'einseitig' }

for (const block of ['kuerzen', 'hospital', 'umformen', 'einseitig'])
  test(`Grenzwerte, ${block}: Aufgaben der Stufen 1, 3 und 5 lassen sich lösen`, async ({ page }) => {
    test.setTimeout(90_000)
    const errors = collectErrors(page)
    for (const level of [1, 3, 5]) {
      await page.goto(`./#/ueben/${TOPIC_OF[block]}/${block}.${level}-${10 + level}`)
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
  await page.goto('./#/frei/einseitig/einseitig.1-1')
  await page.getByRole('button', { name: 'Existiert nicht' }).click()
  await expect(page.getByText('Richtig!', { exact: true })).toBeVisible()
  expect(errors).toEqual([])
})

// M13 Schritt 3b: Bild „Hineinzoomen“ beim Ergebnis (zoomt bis zum letzten Ausschnitt, Tangenten erscheinen), typischer
// Fehler beim reinen Einsetzen, Bild auf der Lernkarte
test('Bild „Hineinzoomen“ und typischer Fehler im Bild', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/ueben/hospital/hospital.1-11')
  await solveWholeTask(page)
  const graph = page.getByTestId('result').getByTestId('function-graph')
  await expect(graph).toHaveAttribute('data-view', '0')
  await graph.getByRole('button', { name: 'Hineinzoomen' }).click()
  await expect(graph).toHaveAttribute('data-view', '3', { timeout: 10_000 })
  await expect(graph.locator('[data-line]')).toHaveCount(4)
  await expect(graph.getByText('Genau das rechnet L’Hospital.')).toBeVisible()
  await expectCleanPage(page, 'Hineinzoomen')
  // kuerzen.1-3: nur einsetzen, rot die Steigungen, die L'Hospital nähme
  await page.goto('./#/ueben/grenzwerte/kuerzen.1-3')
  await solveWholeTask(page)
  const direct = page.getByTestId('result').getByTestId('function-graph')
  await direct.getByRole('button', { name: 'Typischen Fehler zeigen' }).click()
  await expect(direct.locator('[data-line="bad"]')).toHaveCount(2)
  await page.goto('./#/karten/grenzwerte/lim-hospital')
  await expect(page.getByLabel('Beispiel').getByTestId('function-graph')).toBeVisible()
  expect(errors).toEqual([])
})
