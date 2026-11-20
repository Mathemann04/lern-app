import { type Page, expect, test } from '@playwright/test'

// Tangenten (M13 Schritt 7a) in der Tätigkeit „Funktion untersuchen“: neue Bausteine zum Ankreuzen, Aufgaben aller Stufen geführt
// lösen, beim Ergebnis der Graph mit den Tangenten (und dem typischen Fehler), Lernkarte, Klausur-Überblick führt hierher; seit 7b die
// weiteren Arten (durch einen Punkt, parallel, Funktionenschar, Punktprobe); seit 7d das Bild „Berührstelle ziehen“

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

test('Funktion untersuchen hat die Bausteine „Polynome“, „Mit e-Funktion“ und „Tangenten“; „nur Tangenten“ zeigt ein Beispiel', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/thema/untersuchen')
  await expect(page.getByRole('heading', { name: 'Funktion untersuchen', level: 1 })).toBeVisible()
  for (const name of ['Polynome', 'Mit e-Funktion', 'Tangenten']) await expect(page.getByRole('checkbox', { name, exact: true })).toBeChecked()
  // nur Polynome und Tangenten: Das Beispiel ist ein Polynom
  await page.getByRole('button', { name: 'Keine' }).first().click()
  await page.getByRole('checkbox', { name: 'Polynome', exact: true }).check()
  await page.getByRole('checkbox', { name: 'Tangenten', exact: true }).check()
  await expect(page.getByTestId('example').locator('.katex').first()).toBeVisible()
  await expect(page.getByTestId('example')).not.toContainText('frac')
  await expectCleanPage(page, 'Tätigkeit mit Tangenten')
  expect(errors).toEqual([])
})

test('Tangenten aller Stufen lassen sich geführt lösen, beim Ergebnis der Graph mit Tangente und typischem Fehler', async ({ page }) => {
  test.setTimeout(150_000)
  const errors = collectErrors(page)
  for (const [number, level] of [
    ['tangenten.1-1', 1],
    ['tangenten.2-2', 2],
    ['tangenten.3-1', 3],
    ['tangenten.4-2', 4],
    ['tangenten.5-1', 5],
  ] as const) {
    await page.goto(`./#/ueben/untersuchen/${number}`)
    await expect(page.getByText(`Stufe ${level}`, { exact: false }).first()).toBeVisible()
    await expect(page.locator('.katex').first()).toBeVisible()
    await solveWholeTask(page, number)
    await expect(page.getByTestId('result').locator('.katex').first()).toBeVisible()
    const graph = page.getByTestId('function-graph')
    await expect(graph).toBeVisible()
    await expectCleanPage(page, `${number} gelöst`)
    const mistake = graph.getByRole('button', { name: 'Typischen Fehler zeigen' })
    if (await mistake.isVisible()) {
      await mistake.click()
      await expect(graph.getByRole('button', { name: 'Fehler ausblenden' })).toHaveAttribute('aria-pressed', 'true')
      await expect(graph.getByText('Rot:')).toBeVisible()
    }
  }
  expect(errors).toEqual([])
})

test('Lernkarte „Tangente an einer Stelle“ zeigt Rechenweg und Graph; der Klausur-Überblick führt mit „Bausteine üben“ zu den Tangenten', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/karten/untersuchen/unt-tangente')
  await expect(page.getByRole('heading', { name: 'Tangente an einer Stelle', level: 1 })).toBeVisible()
  await expect(page.getByText('Tangentengleichung').first()).toBeVisible()
  await expect(page.getByTestId('function-graph').first()).toBeVisible()
  await expectCleanPage(page, 'Karte Tangente')
  await page.goto('./#/klausur/mathe')
  const row = page.getByRole('listitem', { name: 'Klausuraufgabe 5', exact: true })
  await expect(row).not.toContainText('kommt noch')
  await row.getByRole('link', { name: 'Bausteine üben' }).click()
  await expect(page.getByRole('heading', { name: 'Funktion untersuchen', level: 1 })).toBeVisible()
  await expect(page.getByRole('checkbox', { name: 'Tangenten', exact: true })).toBeChecked()
  await expect(page.getByRole('checkbox', { name: 'Vorzeichen', exact: true })).not.toBeChecked()
  expect(errors).toEqual([])
})

test('Tangenten 7b: durch einen Punkt, parallel, Funktionenschar und Punktprobe lassen sich lösen; Bild mit P, Q bzw. zwei Graphen', async ({ page }) => {
  test.setTimeout(150_000)
  const errors = collectErrors(page)
  for (const [number, text, label] of [
    ['tangenten.3-5', 'die durch den Punkt', 'P'],
    ['tangenten.3-44', 'parallele Tangenten', 'g'],
    ['tangenten.3-23', 'Funktionenschar', 'P'],
    ['tangenten.4-1', 'auf ihr liegt', 'Q'],
  ] as const) {
    await page.goto(`./#/ueben/untersuchen/${number}`)
    await expect(page.getByText(text).first()).toBeVisible()
    await solveWholeTask(page, number)
    // durch einen Punkt: seit 7d „Berührstelle ziehen“ statt des festen Bilds
    const graph = page.getByTestId(number === 'tangenten.3-5' ? 'touch-graph' : 'function-graph')
    await expect(graph).toBeVisible()
    await expect(graph.locator('[data-label]').filter({ hasText: label }).first()).toBeAttached()
    await expectCleanPage(page, `${number} gelöst`)
  }
  await page.goto('./#/karten/untersuchen/unt-tan-durch')
  await expect(page.getByRole('heading', { name: 'Tangente durch einen Punkt außerhalb', level: 1 })).toBeVisible()
  await expect(page.getByTestId('touch-graph').first()).toBeVisible()
  await expectCleanPage(page, 'Karte Tangente durch einen Punkt')
  expect(errors).toEqual([])
})

test('Tangenten 7d: Berührstelle ziehen, bis die Tangente P trifft; Regler, Abfahren und typischer Fehler', async ({ page }) => {
  const errors = collectErrors(page)
  // gebrochen-rational mit Pol zwischen den beiden Berührstellen
  await page.goto('./#/ueben/untersuchen/tangenten.3-54')
  await solveWholeTask(page, 'tangenten.3-54')
  const fig = page.getByTestId('touch-graph')
  await expect(fig).toBeVisible()
  await expect(fig.getByTestId('touch-count')).toContainText('0 von 2')
  await expect(fig.locator('[data-line="miss"]')).toBeAttached()
  const hits = (await fig.getAttribute('data-hits'))!.split(',')
  expect(hits).toHaveLength(2)
  // mit dem Regler zur ersten Berührstelle: Die Tangente trifft P und bleibt stehen
  await fig.getByTestId('touch-slider').fill(hits[0])
  await expect(fig.getByTestId('touch-readout')).toContainText('Getroffen')
  await expect(fig.getByTestId('touch-tangent')).toHaveAttribute('data-hit', 'true')
  await expect(fig.locator('[data-line="miss"]')).toHaveCount(0)
  await expect(fig.getByTestId('touch-count')).toContainText('1 von 2')
  // im Bild ziehen: rastet an der zweiten Berührstelle ein
  const surface = fig.getByTestId('touch-surface')
  await surface.scrollIntoViewIfNeeded()
  const box = (await surface.boundingBox())!
  const at = Number((await fig.getAttribute('data-hit-at'))!.split(',')[1])
  await page.mouse.move(box.x + (at > 0.85 ? at - 0.08 : at + 0.08) * box.width, box.y + box.height / 2)
  await page.mouse.down()
  await expect(fig).not.toHaveAttribute('data-index', hits[1])
  await page.mouse.move(box.x + (at + 0.01) * box.width, box.y + box.height / 2, { steps: 6 })
  await page.mouse.up()
  await expect(fig).toHaveAttribute('data-index', hits[1])
  await expect(fig.getByTestId('touch-count')).toContainText('beide Tangenten')
  await expect(fig.locator('[data-line="found"]')).toHaveCount(2)
  await fig.getByRole('button', { name: 'Typischen Fehler zeigen' }).click()
  await expect(fig.locator('[data-line="mistake"]')).toBeAttached()
  await expectCleanPage(page, 'Berührstelle ziehen')
  // Abfahren bei „Bewegung reduzieren“: gleich alle gefunden
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./#/karten/untersuchen/unt-tan-durch')
  const card = page.getByTestId('touch-graph').first()
  await expect(card).toHaveAttribute('data-found', '0')
  await card.getByRole('button', { name: 'Abfahren' }).click()
  await expect(card).toHaveAttribute('data-found', (await card.getAttribute('data-hits'))!.split(',').length.toString())
  expect(errors).toEqual([])
})
