import { type Page, expect, test } from '@playwright/test'

// Tangenten (M13 Schritt 7a) in der Tätigkeit „Funktion untersuchen“: neue Bausteine zum Ankreuzen, Aufgaben aller Stufen geführt
// lösen, beim Ergebnis der Graph mit den Tangenten (und dem typischen Fehler), Lernkarte, Klausur-Überblick führt hierher; seit 7b die
// weiteren Arten ab Stufe 3 und ihre Lernkarten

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

test('Tangenten und Linearisierung hat die Bausteine „Polynome“, „Mit e-Funktion“ und „Tangenten“; „nur Tangenten“ zeigt ein Beispiel', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/thema/tangenten')
  await expect(page.getByRole('heading', { name: 'Tangenten und Linearisierung', level: 1 })).toBeVisible()
  // seit M14 Schritt 3 ohne Fragen der Kurvendiskussion; Linearisierung kommt noch
  for (const name of ['Vorzeichen', 'Monotonie und Extrema', 'Mit ln']) await expect(page.getByRole('checkbox', { name, exact: true })).toHaveCount(0)
  await expect(page.getByTestId('later')).toContainText('Linearisierung')
  for (const name of ['Polynome', 'Mit e-Funktion', 'Tangenten']) await expect(page.getByRole('checkbox', { name, exact: true })).toBeChecked()
  // nur Polynome und Tangenten: Das Beispiel ist ein Polynom
  await page.getByRole('button', { name: 'Keine' }).first().click()
  await page.getByRole('checkbox', { name: 'Polynome', exact: true }).check()
  await page.getByRole('checkbox', { name: 'Tangenten', exact: true }).check()
  await expect(page.getByTestId('example').locator('.katex').first()).toBeVisible()
  await expect(page.getByTestId('example')).not.toContainText('frac')
  await expectCleanPage(page, 'Thema Tangenten')
  expect(errors).toEqual([])
})

test('Tangenten aller Stufen lassen sich geführt lösen, beim Ergebnis der Graph mit Tangente und typischem Fehler', async ({ page }) => {
  test.setTimeout(150_000)
  const errors = collectErrors(page)
  for (const [number, level] of [
    ['tangenten.1-1', 1],
    ['tangenten.2-2', 2],
    ['tangenten.3-5', 3],
    ['tangenten.4-3', 4],
    ['tangenten.5-4', 5],
  ] as const) {
    await page.goto(`./#/ueben/tangenten/${number}`)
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
  await expect(row.getByRole('link', { name: 'Klausuraufgabe 5 üben' })).toBeVisible()
  await row.getByRole('link', { name: 'Bausteine üben' }).click()
  await expect(page.getByRole('heading', { name: 'Tangenten und Linearisierung', level: 1 })).toBeVisible()
  await expect(page.getByRole('checkbox', { name: 'Tangenten', exact: true })).toBeChecked()
  expect(errors).toEqual([])
})

// M13 Schritt 7b: Tangente durch einen Punkt, Parameter, parallele Tangenten und Punktprobe ab Stufe 3
test('Weitere Tangenten (durch einen Punkt, Parameter, parallel, Punktprobe) lassen sich geführt lösen, mit Bild und Punktnamen', async ({ page }) => {
  test.setTimeout(180_000)
  const errors = collectErrors(page)
  for (const [number, kind] of [
    ['tangenten.3-47', 'durch'],
    ['tangenten.4-22', 'durch'],
    // Nachtrag Tangenten: Gleichung dritten Grades (ganzrational) und P auf der x-Achse bei (x² + x + 1)e^{2x}
    ['tangenten.5-4', 'durch'],
    ['tangenten.5-13', 'durch'],
    ['tangenten.3-49', 'parameter'],
    ['tangenten.3-3', 'parallel'],
    ['tangenten.4-16', 'parallel'],
    ['tangenten.5-7', 'parallel'],
    ['tangenten.3-55', 'probe'],
  ] as const) {
    await page.goto(`./#/ueben/tangenten/${number}`)
    await expect(page.locator('.katex').first()).toBeVisible()
    await solveWholeTask(page, number)
    const graph = page.getByTestId('function-graph')
    await expect(graph).toBeVisible()
    await expectCleanPage(page, `${number} gelöst`)
    const name = { durch: 'P', parameter: 'Q', probe: 'Q', parallel: 'B' }[kind]
    if (kind !== 'parallel' || number === 'tangenten.4-16') await expect(graph.locator('[data-label]').filter({ hasText: name }).first()).toBeVisible()
    if (kind === 'durch') {
      await graph.getByRole('button', { name: 'Typischen Fehler zeigen' }).click()
      await expect(graph.getByText('Rot: die Tangente an der Stelle')).toBeVisible()
    }
  }
  expect(errors).toEqual([])
})

// M13 Schritt 7d: Bild „Berührstelle ziehen“ beim Ergebnis der Tangente durch einen Punkt
test('Berührstelle ziehen: Regler dreht die Tangente, wandern lassen findet beide Lösungen', async ({ page }) => {
  test.setTimeout(120_000)
  const errors = collectErrors(page)
  await page.goto('./#/ueben/tangenten/tangenten.4-22')
  await expect(page.locator('.katex').first()).toBeVisible()
  await solveWholeTask(page, 'tangenten.4-22')
  const graph = page.getByTestId('function-graph')
  const readout = graph.getByTestId('sweep-readout')
  // bis zum ersten Ziehen das fertige Bild mit beiden Tangenten
  await expect(graph).toHaveAttribute('data-sweep', 'idle')
  await expect(readout).toContainText('Zieh die Berührstelle')
  await expect(graph.locator('[data-label]').filter({ hasText: 'B2' }).first()).toBeVisible()
  await expect(graph.locator('[data-sweep="tangent"]')).toHaveCount(0)
  // Ziehen: Die Tangente an der Stelle des Reglers geht an P vorbei; die Lösungen sind noch nicht zu sehen
  const slider = graph.getByRole('slider', { name: 'Berührstelle x0' })
  await slider.focus()
  await page.keyboard.press('ArrowRight')
  await expect(graph).toHaveAttribute('data-sweep', 'on')
  await expect(graph.locator('[data-sweep="tangent"]')).toHaveAttribute('data-hit', 'false')
  await expect(graph.locator('[data-sweep="gap"]')).toBeAttached()
  await expect(readout).toContainText('vorbei')
  await expect(graph.locator('[data-label]').filter({ hasText: 'B2' })).toHaveCount(0)
  await expectCleanPage(page, 'Regler gezogen')
  // mit der Maus schnell über den ganzen Regler: hält an jeder überquerten Lösung, beide sind danach gefunden
  // hover wartet, bis der Regler ruhig steht und an dieser Stelle selbst getroffen wird; erst danach die Lage messen
  await slider.hover({ position: { x: 4, y: 22 } })
  const box = (await slider.boundingBox())!
  await page.mouse.down()
  await page.mouse.move(box.x + box.width - 4, box.y + box.height / 2, { steps: 12 })
  await page.mouse.up()
  await expect(graph).toHaveAttribute('data-found', '2')
  await expect(graph.locator('[data-label]').filter({ hasText: 'B2' }).first()).toBeVisible()
  // wandern lassen: hält an jeder Lösung, zum Schluss sind beide gefunden
  await graph.getByRole('button', { name: 'Berührstelle wandern lassen' }).click()
  await expect(graph).toHaveAttribute('data-sweep', 'run')
  await expect(graph.locator('[data-sweep="tangent"]')).toHaveAttribute('data-hit', 'true', { timeout: 15_000 })
  await expect(readout).toContainText('geht die Tangente durch', { timeout: 20_000 })
  await expect(graph).toHaveAttribute('data-sweep', 'on')
  await expect(graph).toHaveAttribute('data-found', '2')
  await expect(readout).toHaveAttribute('data-hit', 't_2')
  await expect(graph.locator('[data-sweep="gap"]')).toHaveCount(0)
  await expect(graph.locator('[data-label]').filter({ hasText: 'B1' }).first()).toBeVisible()
  // von der Lösung weg und zurück: rastet wieder ein
  await slider.focus()
  await page.keyboard.press('ArrowRight')
  await expect(readout).toHaveAttribute('data-hit', 'none')
  await page.keyboard.press('ArrowLeft')
  await expect(readout).toHaveAttribute('data-hit', 't_2')
  await expectCleanPage(page, 'wandern lassen')
  // „Bewegung reduzieren“: gleich alle gefunden
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./#/ueben/tangenten/tangenten.3-47')
  await expect(page.locator('.katex').first()).toBeVisible()
  await solveWholeTask(page, 'tangenten.3-47')
  await graph.getByRole('button', { name: 'Berührstelle wandern lassen' }).click()
  await expect(graph).toHaveAttribute('data-sweep', 'on')
  await expect(graph).toHaveAttribute('data-found', '2')
  await expect(readout).toContainText('Gefunden')
  expect(errors).toEqual([])
})

test('Lernkarten „Tangente durch einen gegebenen Punkt“, „Tangente mit Parameter“ und „Parallele Tangenten“ zeigen Rechenweg und Graph', async ({ page }) => {
  const errors = collectErrors(page)
  for (const [id, title] of [
    ['unt-tan-durch', 'Tangente durch einen gegebenen Punkt'],
    ['unt-tan-parameter', 'Tangente mit Parameter'],
    ['unt-tan-parallel', 'Parallele Tangenten: gleiche Steigung'],
  ] as const) {
    await page.goto(`./#/karten/untersuchen/${id}`)
    await expect(page.getByRole('heading', { name: title, level: 1 })).toBeVisible()
    await expect(page.getByTestId('function-graph').first()).toBeVisible()
    // Berührstelle ziehen (Schritt 7d) nur bei der Tangente durch einen Punkt
    await expect(page.getByRole('slider', { name: 'Berührstelle x0' })).toHaveCount(id === 'unt-tan-durch' ? 1 : 0)
    await expectCleanPage(page, id)
  }
  expect(errors).toEqual([])
})
