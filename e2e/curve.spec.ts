import { type Page, expect, test } from '@playwright/test'

// Funktion untersuchen (M13 Schritt 6a-1, Vorzeichenschema seit 6a-2, Bild „Graph entsteht mit“ seit 6a-3, Asymptoten seit 6b-1): Kachel auf der
// Mathe-Seite, Seite der Tätigkeit mit den Bausteinen in zwei Gruppen, Aufgaben aller Stufen geführt lösen, „Frei“ geht geführt
// weiter, Lernkarte mit Rechenweg und Bild, Klausur-Überblick führt hierher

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
  await expect(page.getByRole('checkbox', { name: 'Asymptoten und Randverhalten', exact: true })).toBeChecked()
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
    ['asymptoten.1-2', 1],
    ['asymptoten.3-1', 3],
    ['asymptoten.5-2', 5],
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

test('Bild „Graph entsteht mit“: nach den Antworten kommen Merkmale ins Bild, beim Ergebnis die Kurve mit typischem Fehler', async ({ page }) => {
  test.setTimeout(60_000)
  const errors = collectErrors(page)
  await page.goto('./#/ueben/untersuchen/vorzeichen.5-74')
  const seen = { pole: false, fields: false }
  for (let step = 0; step < 30; step++) {
    if (await page.getByRole('heading', { name: 'Geschafft!' }).isVisible()) break
    await expect(page.locator('#question')).toBeVisible()
    // vor der Antwort kein Bild (es verriete die Antwort)
    await expect(page.getByTestId('curve-sketch')).toHaveCount(0)
    const count = await answers(page).count()
    for (let i = 0; i < count; i++) {
      const button = answers(page).nth(i)
      if (await button.isDisabled()) continue
      await button.click()
      await correctFeedback(page).or(wrongFeedback(page)).waitFor()
      if (await correctFeedback(page).isVisible()) break
    }
    const sketch = page.getByTestId('curve-sketch')
    if ((await sketch.count()) > 0) {
      await expect(sketch).toBeVisible()
      // die Kurve kommt erst beim Ergebnis
      await expect(sketch.locator('[data-curve="f"]')).toHaveCount(0)
      if ((await sketch.locator('[data-mark="pole"]').count()) > 0) seen.pole = true
      if ((await sketch.locator('[data-field]').count()) > 0) seen.fields = true
      await expectCleanPage(page, `Bild nach Schritt ${step + 1}`)
    }
    await page.getByRole('button', { name: /^(Weiter|Ergebnis ansehen)$/ }).click()
  }
  expect(seen).toEqual({ pole: true, fields: true })
  const result = page.getByTestId('result').getByTestId('curve-sketch')
  await expect(result).toBeVisible()
  await expect(result.locator('[data-curve="f"]').first()).toBeAttached()
  await expect(result.locator('[data-mark="hole"]')).toHaveCount(1)
  await expect(result.locator('[data-label="P1"]').first()).toBeAttached()
  // typischer Fehler: Pol im Vorzeichenschema vergessen, die falschen Felder rot
  await result.getByRole('button', { name: 'Typischen Fehler zeigen' }).click()
  await expect(result.locator('[data-field="mistake"]').first()).toBeAttached()
  await expect(result.getByText('im Vorzeichenschema vergessen', { exact: false })).toBeVisible()
  await result.getByRole('button', { name: 'Fehler ausblenden' }).click()
  await expect(result.locator('[data-field="mistake"]')).toHaveCount(0)
  // Nachzeichnen läuft und endet mit der ganzen Kurve
  await result.getByRole('button', { name: 'Nachzeichnen' }).click()
  await expect(result).toHaveAttribute('data-state', 'run')
  await expect(result).toHaveAttribute('data-state', 'done', { timeout: 6000 })
  await expectCleanPage(page, 'Ergebnis mit Bild')
  expect(errors).toEqual([])
})

test('Bild „Graph entsteht mit“ bei „Bewegung reduzieren“: Nachzeichnen zeigt die Kurve gleich ganz, hebbare Lücke als Pol rot', async ({ page }) => {
  const errors = collectErrors(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./#/ueben/untersuchen/luecken.4-44')
  await solveWholeTask(page, 'luecken.4-44')
  const result = page.getByTestId('result').getByTestId('curve-sketch')
  await result.getByRole('button', { name: 'Nachzeichnen' }).click()
  // einmal lesen, ohne zu warten: Liefe die Animation (2,75 s), stünde hier noch „run“
  await page.waitForTimeout(400)
  expect(await result.getAttribute('data-state')).toBe('done')
  await result.getByRole('button', { name: 'Typischen Fehler zeigen' }).click()
  await expect(result.locator('[data-mistake="pole"]')).toBeAttached()
  await expect(result.getByText('als Pol', { exact: false })).toBeVisible()
  expect(errors).toEqual([])
})

test('Asymptoten: Polynomdivision, Asymptote und Enden der Kurve im Bild, typischer Fehler „nur die Leitterme“', async ({ page }) => {
  test.setTimeout(60_000)
  const errors = collectErrors(page)
  // f(x) = −2(x − 1)² / (x − 3): senkrecht x = 3, Polynomdivision, schräge Asymptote y = −2x − 2, Annäherung
  await page.goto('./#/ueben/untersuchen/asymptoten.1-2')
  const seen = { division: false, line: false, ends: false }
  for (let step = 0; step < 30; step++) {
    if (await page.getByRole('heading', { name: 'Geschafft!' }).isVisible()) break
    await expect(page.locator('#question')).toBeVisible()
    if (await page.getByText('Teile mit Polynomdivision', { exact: false }).isVisible()) seen.division = true
    const count = await answers(page).count()
    for (let i = 0; i < count; i++) {
      const button = answers(page).nth(i)
      if (await button.isDisabled()) continue
      await button.click()
      await correctFeedback(page).or(wrongFeedback(page)).waitFor()
      if (await correctFeedback(page).isVisible()) break
    }
    const sketch = page.getByTestId('curve-sketch')
    if ((await sketch.count()) > 0) {
      await expect(sketch.locator('[data-curve="f"]')).toHaveCount(0)
      if ((await sketch.locator('[data-asymptote]').count()) > 0) seen.line = true
      if ((await sketch.locator('[data-curve="ends"]').count()) > 0) seen.ends = true
      await expectCleanPage(page, `Bild nach Schritt ${step + 1}`)
    }
    await page.getByRole('button', { name: /^(Weiter|Ergebnis ansehen)$/ }).click()
  }
  expect(seen).toEqual({ division: true, line: true, ends: true })
  const result = page.getByTestId('result').getByTestId('curve-sketch')
  await expect(result).toBeVisible()
  await expect(result.locator('[data-asymptote]')).toBeAttached()
  await expect(result.locator('[data-curve="f"]').first()).toBeAttached()
  await result.getByRole('button', { name: 'Typischen Fehler zeigen' }).click()
  await expect(result.locator('[data-mistake="asymptote"]')).toBeAttached()
  await expect(result.getByText('nur die höchsten Potenzen geteilt', { exact: false })).toBeVisible()
  await expectCleanPage(page, 'Ergebnis mit Asymptote')
  // Lernkarte „Polynomdivision“ mit Rechenweg der Engine und Bild
  await page.goto('./#/karten/untersuchen/unt-polynomdivision')
  await expect(page.getByRole('heading', { name: 'Polynomdivision: Polynom plus Rest' })).toBeVisible()
  await expect(page.getByText('Polynomdivision', { exact: true }).first()).toBeVisible()
  await expect(page.getByTestId('curve-sketch').first().locator('[data-asymptote]')).toBeAttached()
  await expectCleanPage(page, 'Karte Polynomdivision')
  expect(errors).toEqual([])
})

test('„Selbst eintippen“ gibt es nicht, eine Adresse des freien Modus zeigt die Aufgabe geführt', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/frei/untersuchen/luecken.3-1')
  await expect(page.locator('#question')).toBeVisible()
  await expect(answers(page).first()).toBeVisible()
  expect(errors).toEqual([])
})

test('Lernkarten „Hebbare Lücke oder Pol“ und „Vorzeichenschema“ zeigen einen Rechenweg der Engine und das Bild, der Klausur-Überblick führt zur Tätigkeit', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/karten/untersuchen/unt-luecken')
  await expect(page.getByRole('heading', { name: 'Hebbare Lücke oder Pol' })).toBeVisible()
  await expect(page.getByText('Art der Lücke').first()).toBeVisible()
  await expectCleanPage(page, 'Karte')
  await page.goto('./#/karten/untersuchen/unt-vorzeichen')
  await expect(page.getByRole('heading', { name: 'Vorzeichenschema', level: 1 })).toBeVisible()
  await expect(page.getByText('Stellen im Vorzeichenschema').first()).toBeVisible()
  // seit 6a-3 mit dem Bild „Graph entsteht mit“ unter dem Rechenweg
  await expect(page.getByTestId('curve-sketch').first()).toBeVisible()
  await expect(page.getByTestId('curve-sketch').first().locator('[data-curve="f"]').first()).toBeAttached()
  await expectCleanPage(page, 'Karte Vorzeichenschema')
  await page.goto('./#/klausur/mathe')
  await expect(page.getByText('Gebrochen-rationale Funktion untersuchen').first()).toBeVisible()
  expect(errors).toEqual([])
})
