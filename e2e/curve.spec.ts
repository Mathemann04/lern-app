import { type Page, expect, test } from '@playwright/test'

// Funktion untersuchen (M13 Schritt 6a-1, Vorzeichenschema seit 6a-2, Bild „Graph entsteht mit“ seit 6a-3, Asymptoten seit 6b-1, Skizze und
// „Herauszoomen“ seit 6b-3): Kachel auf der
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

// seit M14 Schritt 3 ein eigenes Thema im Gebiet Funktionen, nur mit den Bausteinen der gebrochen-rationalen Funktionen
test('Gebiet Funktionen zeigt „Polynome und gebrochen-rationale Funktionen“ mit Funktion und Fragen zum Ankreuzen', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/gebiet/funktionen-graphen')
  await page.getByRole('link', { name: /^Polynome und gebrochen-rationale Funktionen/ }).click()
  await expect(page.getByRole('heading', { name: 'Polynome und gebrochen-rationale Funktionen', level: 1 })).toBeVisible()
  await expect(page.getByRole('checkbox', { name: 'Gebrochen-rational', exact: true })).toBeChecked()
  await expect(page.getByRole('checkbox', { name: 'Definitionsbereich und Lücken', exact: true })).toBeChecked()
  await expect(page.getByRole('checkbox', { name: 'Nullstellen mit Ordnung', exact: true })).toBeChecked()
  await expect(page.getByRole('checkbox', { name: 'Vorzeichen', exact: true })).toBeChecked()
  await expect(page.getByRole('checkbox', { name: 'Asymptoten und Randverhalten', exact: true })).toBeChecked()
  await expect(page.getByRole('checkbox', { name: 'Skizze', exact: true })).toBeChecked()
  for (const name of ['Mit e-Funktion', 'Tangenten', 'Monotonie und Extrema']) await expect(page.getByRole('checkbox', { name, exact: true })).toHaveCount(0)
  await expect(page.getByTestId('later')).toContainText('Horner-Schema')
  await expect(page.getByTestId('example').locator('.katex').first()).toBeVisible()
  await expectCleanPage(page, 'Thema Polynome und gebrochen-rationale Funktionen')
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
    ['skizze.1-1', 1],
    ['skizze.4-3', 4],
  ] as const) {
    await page.goto(`./#/ueben/rationale-funktionen/${number}`)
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
  await page.goto('./#/ueben/rationale-funktionen/vorzeichen.5-74')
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
  await page.goto('./#/ueben/rationale-funktionen/luecken.4-44')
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
  await page.goto('./#/ueben/rationale-funktionen/asymptoten.1-2')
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

test('Skizze wählen: vier Skizzen als Bilder, falsche rot markiert, beim Ergebnis „Herauszoomen“; Lernkarte „Skizze aus den Merkmalen“', async ({ page }) => {
  test.setTimeout(60_000)
  const errors = collectErrors(page)
  // f(x) = 3x(x − 2) / ((x − 1)(x − 4)): Skizze als einziger Schritt
  await page.goto('./#/ueben/rationale-funktionen/skizze.1-1')
  await expect(page.locator('#question')).toContainText('Welche Skizze passt zu')
  const sketches = page.getByTestId('curve-choice')
  await expect(sketches).toHaveCount(4)
  for (let i = 0; i < 4; i++) {
    await expect(sketches.nth(i).locator('[data-curve]').first()).toBeAttached()
    await expect(sketches.nth(i).locator('[data-asymptote]')).toBeAttached()
    await expect(sketches.nth(i).locator('[data-pole]')).toHaveCount(2)
  }
  // alle vier im selben Ausschnitt: dieselben Stellen unter dem Bild
  const labels = await sketches.evaluateAll((svgs) => svgs.map((s) => [...s.querySelectorAll('text')].map((t) => t.textContent).join(' ')))
  expect(new Set(labels).size).toBe(1)
  expect(labels[0]).toBe('0 1 2 4')
  await expectCleanPage(page, 'Skizzen')
  // erst eine falsche: rot hinterlegt, mit Erklärung; dann die richtige
  let wrongSeen = false
  for (let i = 0; i < 4; i++) {
    const button = answers(page).nth(i)
    if (await button.isDisabled()) continue
    await button.click()
    await correctFeedback(page).or(wrongFeedback(page)).waitFor()
    if (await correctFeedback(page).isVisible()) break
    wrongSeen = true
    await expect(button.locator('[data-wrong-range]').first()).toBeAttached()
    const why = page.getByRole('button', { name: 'Warum ist das falsch?' })
    if (await why.isVisible()) {
      await why.click()
      await expect(why).toBeHidden()
    }
  }
  expect(wrongSeen).toBe(true)
  await expect(page.getByText('Nur eine der Skizzen hat alle diese Merkmale.', { exact: false })).toBeVisible()
  await page.getByRole('button', { name: /^(Weiter|Ergebnis ansehen)$/ }).click()
  await expect(page.getByRole('heading', { name: 'Geschafft!' })).toBeVisible()
  const result = page.getByTestId('result').getByTestId('curve-sketch')
  await expect(result.locator('[data-asymptote]')).toBeAttached()
  await expect(result).toHaveAttribute('data-zoom', 'start')
  await result.getByTestId('zoom-out').click()
  await expect(result).toHaveAttribute('data-zoom', 'run')
  await expect(result).toHaveAttribute('data-zoom', 'out', { timeout: 8000 })
  await expect(result.getByText('Herausgezoomt', { exact: false })).toBeVisible()
  await expect(result.getByTestId('sketch-scheme')).toHaveAttribute('opacity', '0')
  await expectCleanPage(page, 'herausgezoomt')
  await result.getByRole('button', { name: 'Zurück zum Ausschnitt' }).click()
  await expect(result).toHaveAttribute('data-zoom', 'start')
  // Lernkarte mit Beispiel der Engine und dem Bild
  await page.goto('./#/karten/untersuchen/unt-skizze')
  await expect(page.getByRole('heading', { name: 'Skizze aus den Merkmalen' })).toBeVisible()
  await expect(page.getByTestId('curve-sketch').first().getByTestId('zoom-out')).toBeVisible()
  await expectCleanPage(page, 'Karte Skizze')
  expect(errors).toEqual([])
})

test('Herauszoomen bei „Bewegung reduzieren“ springt gleich zum letzten Ausschnitt', async ({ page }) => {
  const errors = collectErrors(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./#/ueben/rationale-funktionen/asymptoten.1-2')
  await solveWholeTask(page, 'asymptoten.1-2')
  const result = page.getByTestId('result').getByTestId('curve-sketch')
  await result.getByTestId('zoom-out').click()
  // einmal lesen, ohne zu warten: Liefe die Animation (3 s), stünde hier noch „run“
  await page.waitForTimeout(300)
  expect(await result.getAttribute('data-zoom')).toBe('out')
  await expect(result.getByText('schmiegt sich an', { exact: false })).toBeVisible()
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
