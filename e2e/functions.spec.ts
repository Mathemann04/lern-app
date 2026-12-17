import { type Page, expect, test } from '@playwright/test'

// Funktionen (M13 Schritt 5a-1): Kachel auf der Mathe-Seite, Seite der Tätigkeit mit dem Baustein „Umkehrfunktion“,
// Aufgaben der Stufen 1, 3, 4 und 5 geführt lösen, Lernkarte mit Rechenweg, freier Modus mit typischem Fehler; seit M14 Schritt 4
// vier Themen: Grundbegriffe, Umkehrfunktionen (Id `funktionen`), Exponential- und Logarithmusfunktionen, Trigonometrische Funktionen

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

test('Gebiet Funktionen: Thema „Umkehrfunktionen“ mit den Bausteinen „Umkehrfunktion“ und „Definitionsbereich und Wertemenge“', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/gebiet/funktionen-graphen')
  await page.getByRole('link', { name: /^Umkehrfunktionen/ }).click()
  await expect(page).toHaveURL(/#\/thema\/funktionen$/)
  await expect(page.getByRole('heading', { name: 'Umkehrfunktionen', level: 1 })).toBeVisible()
  await expect(page.getByRole('checkbox', { name: 'Umkehrfunktion', exact: true })).toBeChecked()
  await expect(page.getByRole('checkbox', { name: 'Definitionsbereich und Wertemenge', exact: true })).toBeChecked()
  await expect(page.getByRole('checkbox')).toHaveCount(2)
  await expect(page.getByTestId('example').locator('.katex').first()).toBeVisible()
  await expectCleanPage(page, 'Thema Umkehrfunktionen')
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
    // Bild „Spiegeln“ (M13 Schritt 5a-4) beim Ergebnis, noch nicht gespiegelt
    await expect(page.getByTestId('mirror-graph')).toHaveAttribute('data-mirrored', '0')
    await expectCleanPage(page, `Umkehrfunktion Stufe ${level}`)
  }
  expect(errors).toEqual([])
})

// M13 Schritt 5a-4: Bild „Spiegeln“
test('Umkehrfunktion: „Spiegeln“ klappt den Graphen an y = x um, „Typischen Fehler zeigen“ zeigt −f', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/ueben/funktionen/umkehr.3-3')
  await solveWholeTask(page)
  const graph = page.getByTestId('mirror-graph')
  await expect(graph.locator('[data-curve="f"]').first()).toBeVisible()
  await expect(graph.locator('[data-curve="inverse"]')).toHaveCount(0)
  await expect(graph.locator('[data-bar="domain"]').first()).toBeAttached()
  await expect(graph.locator('[data-bar="range"]').first()).toBeAttached()
  await expect(graph.locator('[data-line="diagonal"]')).toHaveCount(1)
  await graph.getByRole('button', { name: 'Spiegeln' }).click()
  await expect(graph).toHaveAttribute('data-mirrored', '1', { timeout: 6000 })
  await expect(graph.locator('[data-curve="inverse"]').first()).toBeVisible()
  await expect(graph.getByText(/Balken haben die Achse getauscht/)).toBeVisible()
  const mistake = graph.getByRole('button', { name: 'Typischen Fehler zeigen' })
  await mistake.click()
  await expect(graph.getByRole('button', { name: 'Fehler ausblenden' })).toHaveAttribute('aria-pressed', 'true')
  await expect(graph.locator('[data-curve="mistake"]').first()).toBeVisible()
  await expect(graph.getByText(/nicht die Umkehrfunktion/)).toBeVisible()
  await expectCleanPage(page, 'Bild Spiegeln')
  expect(errors).toEqual([])
})

test('Umkehrfunktion: bei „Bewegung reduzieren“ springt „Spiegeln“ gleich ans Ende', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./#/ueben/funktionen/umkehr.2-1')
  await solveWholeTask(page)
  const graph = page.getByTestId('mirror-graph')
  await graph.getByRole('button', { name: 'Spiegeln' }).click()
  await expect(graph).toHaveAttribute('data-mirrored', '1', { timeout: 300 })
})

test('Funktionen: Lernkarte mit Rechenweg', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/karten/funktionen/fkt-umkehr')
  await expect(page.getByRole('heading', { name: 'Umkehrfunktion: auflösen und tauschen' })).toBeVisible()
  await expect(page.getByLabel('Beispiel').locator('.katex').first()).toBeVisible()
  await expect(page.getByTestId('mirror-graph').first()).toBeVisible()
  await expectCleanPage(page, 'Lernkarte Umkehrfunktion')
  expect(errors).toEqual([])
})

test('Frei: Umkehrfunktion eintippen, „x und y nicht vertauscht“ erkannt', async ({ page }) => {
  const errors = collectErrors(page)
  // umkehr.1-7: f(x) = \frac{3 - x}{5}, f^{-1}(x) = 3 - 5x
  await page.goto('./#/frei/funktionen/umkehr.1-7')
  const field = page.locator('math-field[data-ready]').first()
  await expect(async () => {
    await field.focus()
    await expect(field).toBeFocused({ timeout: 500 })
  }).toPass()
  await page.keyboard.type('3-5y')
  await page.getByRole('button', { name: 'Prüfen' }).click()
  await expect(page.getByText(/nicht vertauscht/).first()).toBeVisible()
  await expect(async () => {
    await field.focus()
    await expect(field).toBeFocused({ timeout: 500 })
  }).toPass()
  await page.keyboard.press('Control+A')
  await page.keyboard.press('Backspace')
  await page.keyboard.type('3-5x')
  await page.getByRole('button', { name: 'Prüfen' }).click()
  await expect(page.getByText('Richtig!', { exact: true })).toBeVisible()
  await expect(page.getByTestId('mirror-graph')).toBeVisible()
  await expectCleanPage(page, 'Umkehrfunktion frei')
  expect(errors).toEqual([])
})

// M13 Schritt 5a-3: Baustein „Definitionsbereich und Wertemenge“
test('Definitionsbereich und Wertemenge: Baustein auf der Seite, Aufgaben der Stufen 1 bis 5 geführt, Zahlengerade beim Ergebnis', async ({ page }) => {
  test.setTimeout(150_000)
  const errors = collectErrors(page)
  // seit M14 Schritt 4 auch allein im Thema „Grundbegriffe“ (nur geführt, der Rest kommt noch)
  await page.goto('./#/thema/grundbegriffe')
  await expect(page.getByRole('heading', { name: 'Grundbegriffe', level: 1 })).toBeVisible()
  await expect(page.getByRole('checkbox', { name: 'Definitionsbereich und Wertemenge', exact: true })).toBeChecked()
  await expect(page.getByRole('checkbox')).toHaveCount(1)
  await expect(page.getByTestId('later')).toContainText('Kommt noch: Monotonie, Symmetrie')
  await expectCleanPage(page, 'Thema Grundbegriffe')
  // [Stufe, Nummer, Definitionsbereich (mit Zahlengerade) oder Wertemenge]
  const cases: readonly (readonly [number, number, boolean])[] = [
    [1, 1, true],
    [2, 2, true],
    [3, 2, true],
    [4, 4, true],
    [5, 5, true],
    [4, 1, false],
    [5, 1, false],
  ]
  for (const [level, seed, sets] of cases) {
    await page.goto(`./#/ueben/grundbegriffe/bereiche.${level}-${seed}`)
    await solveWholeTask(page)
    await expect(page.getByTestId('result').locator('.katex').first()).toBeVisible()
    if (sets) {
      await expect(page.getByTestId('set-lines')).toBeVisible()
      await expect(page.getByTestId('set-lines').locator('[data-row="result"]')).toHaveCount(1)
      await expect(page.getByTestId('mirror-graph')).toHaveCount(0)
    } else {
      // Wertemenge (M13 Schritt 5a-4): Graph mit D_f und W_f als Balken, ohne Spiegeln
      const graph = page.getByTestId('mirror-graph')
      await expect(graph.locator('[data-bar="range"]').first()).toBeAttached()
      await expect(graph.getByRole('button', { name: 'Spiegeln' })).toHaveCount(0)
    }
    await expectCleanPage(page, `Definitionsbereich und Wertemenge Stufe ${level}-${seed}`)
  }
  expect(errors).toEqual([])
})

test('Definitionsbereich: im freien Modus geführt, Lernkarte mit Zahlengerade', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/frei/funktionen/bereiche.2-2')
  await expect(page.getByRole('group', { name: 'Antworten' })).toBeVisible()
  await expect(page.locator('math-field')).toHaveCount(0)
  await page.goto('./#/karten/funktionen/fkt-bedingungen')
  await expect(page.getByRole('heading', { name: 'Definitionsbereich: Bedingungen aufschreiben und schneiden' })).toBeVisible()
  await expect(page.getByTestId('set-lines').first()).toBeVisible()
  await expectCleanPage(page, 'Lernkarte Bedingungen')
  expect(errors).toEqual([])
})

// M13 Schritt 5b-1: Baustein „Graph ablesen“, seit M14 Schritt 4 drei Bausteine in zwei Themen
async function solveGraphTasks(page: Page, topic: string, cases: readonly (readonly [string, number, number])[]) {
  for (const [block, level, seed] of cases) {
    await page.goto(`./#/ueben/${topic}/${block}.${level}-${seed}`)
    // der Graph ist die Aufgabe: Zahlen an den Achsen als Formeln
    const graph = page.getByTestId('function-graph').first()
    await expect(graph).toBeVisible()
    await expect(graph.locator('[data-tick] .katex').first()).toBeVisible()
    await solveWholeTask(page)
    await expect(page.getByTestId('result').locator('.katex').first()).toBeVisible()
    // beim Ergebnis derselbe Graph mit den abgelesenen Maßen
    await expect(page.getByTestId('function-graph')).toHaveCount(2)
    await expectCleanPage(page, `Graph ablesen ${block}.${level}-${seed}`)
  }
}

test('Trigonometrische Funktionen: Schwingungen und Arkustangens ablesen, Stufen 1 bis 5 geführt, Graph als Aufgabe und mit Maßen beim Ergebnis', async ({ page }) => {
  test.setTimeout(150_000)
  const errors = collectErrors(page)
  await page.goto('./#/thema/trig-funktionen')
  await expect(page.getByRole('heading', { name: 'Trigonometrische, Arkus- und Hyperbelfunktionen', level: 1 })).toBeVisible()
  await expect(page.getByRole('checkbox', { name: 'Schwingungen ablesen', exact: true })).toBeChecked()
  await expect(page.getByRole('checkbox', { name: 'Arkustangens ablesen', exact: true })).toBeChecked()
  await expect(page.getByTestId('later')).toContainText('Hyperbelfunktionen')
  await expectCleanPage(page, 'Thema Trigonometrische Funktionen')
  // Schwingung mit π (Stufe 1, 4, 5), ganzzahlige x-Achse (Stufe 2), Arkustangens (Stufe 3, Stufe 5 mit Minus und Formel)
  await solveGraphTasks(page, 'trig-funktionen', [
    ['ablesen', 1, 3],
    ['ablesen', 2, 3],
    ['ablesen', 4, 1],
    ['ablesen', 5, 5],
    ['arkustangens', 3, 5],
    ['arkustangens', 5, 2],
  ])
  expect(errors).toEqual([])
})

test('Exponential- und Logarithmusfunktionen: r · 2^{ax} + b ablesen, Stufen 1 bis 5 geführt', async ({ page }) => {
  test.setTimeout(150_000)
  const errors = collectErrors(page)
  await page.goto('./#/thema/exp-log')
  await expect(page.getByRole('heading', { name: 'Exponential- und Logarithmusfunktionen', level: 1 })).toBeVisible()
  await expect(page.getByRole('checkbox', { name: 'Exponentialfunktion ablesen', exact: true })).toBeChecked()
  await expect(page.getByRole('checkbox')).toHaveCount(1)
  await expectCleanPage(page, 'Thema Exponential- und Logarithmusfunktionen')
  // Stufe 1 nur die Asymptote, Stufe 3 unter der Asymptote, Stufe 4 fallend bzw. mit e-Form, Stufe 5 ohne eigene Frage zur Asymptote
  await solveGraphTasks(page, 'exp-log', [
    ['exponential', 1, 3],
    ['exponential', 2, 1],
    ['exponential', 3, 1],
    ['exponential', 4, 4],
    ['exponential', 4, 7],
    ['exponential', 5, 1],
  ])
  expect(errors).toEqual([])
})

test('Graph ablesen frei: Werte in Kästchen, „Ruhelage auf der x-Achse“ erkannt, dann richtig', async ({ page }) => {
  const errors = collectErrors(page)
  // ablesen.1-3: f(x) = \frac{1}{2}\cos\left(x + \frac{\pi}{2}\right) - 1, gefragt b = -1 und A = \frac{1}{2}
  await page.goto('./#/frei/trig-funktionen/ablesen.1-3')
  await expect(page.getByTestId('function-graph').first()).toBeVisible()
  const box = (n: number) => page.locator(`math-field[aria-label="Dein Ergebnis von Teil ${n}"]`)
  async function typeInto(n: number, text: string) {
    const field = box(n)
    await expect(async () => {
      await field.focus()
      await expect(field).toBeFocused({ timeout: 500 })
    }).toPass()
    await page.keyboard.press('Control+A')
    await page.keyboard.press('Backspace')
    await page.keyboard.type(text)
  }
  await typeInto(1, '0')
  await typeInto(2, '1/2')
  await page.getByRole('button', { name: 'Prüfen' }).click()
  await expect(page.getByText(/Ruhelage bzw\. Mitte auf der/).first()).toBeVisible()
  await typeInto(1, '-1')
  await page.getByRole('button', { name: 'Prüfen' }).click()
  await expect(page.getByText('Richtig!', { exact: true })).toBeVisible()
  await expect(page.getByTestId('function-graph')).toHaveCount(2)
  await expectCleanPage(page, 'Graph ablesen frei')
  expect(errors).toEqual([])
})

// M13 Schritt 5b-2b: r · 2^{ax} + b frei, mit k = a · ln 2
test('Graph ablesen frei: r · 2^{ax} + b, „Asymptote auf der x-Achse“ erkannt, k mit ln 2 eingetippt, dann richtig', async ({ page }) => {
  const errors = collectErrors(page)
  // exponential.5-265: f(x) = -2^{-2x} - 4 = -e^{-2x\ln 2} - 4, gefragt b = -4, r = -1, a = -2, k = -2\ln 2
  await page.goto('./#/frei/exp-log/exponential.5-265')
  await expect(page.getByTestId('function-graph').first()).toBeVisible()
  const box = (n: number) => page.locator(`math-field[aria-label="Dein Ergebnis von Teil ${n}"]`)
  async function setBox(n: number, latex: string) {
    const field = box(n)
    await expect(field).toBeVisible()
    await field.evaluate((el, v) => {
      ;(el as HTMLElement & { value: string }).value = v
      el.dispatchEvent(new Event('input', { bubbles: true }))
    }, latex)
  }
  await setBox(1, '0')
  await setBox(2, '-1')
  await setBox(3, '-2')
  await setBox(4, '-2\\ln 2')
  await page.getByRole('button', { name: 'Prüfen' }).click()
  await expect(page.getByText(/Asymptote auf der/).first()).toBeVisible()
  await setBox(1, '-4')
  await page.getByRole('button', { name: 'Prüfen' }).click()
  await expect(page.getByText('Richtig!', { exact: true })).toBeVisible()
  await expect(page.getByTestId('function-graph')).toHaveCount(2)
  await expectCleanPage(page, 'Graph ablesen frei, Exponentialfunktion')
  expect(errors).toEqual([])
})

// M13 Schritt 5b-3: Bild „Kurve aufbauen“ beim Ergebnis
test('Graph ablesen: Kurve aufbauen aus sin x und typischer Fehler um φ statt φ/ω', async ({ page }) => {
  const errors = collectErrors(page)
  // ablesen.4-2: f(x) = 4\sin\left(\pi x + \frac{\pi}{2}\right) + 2, alle fünf Stufen, φ/ω = 1/2
  await page.goto('./#/ueben/trig-funktionen/ablesen.4-2')
  await expect(page.getByTestId('function-graph').first()).toBeVisible()
  await solveWholeTask(page)
  const graph = page.getByTestId('function-graph').nth(1)
  await expect(graph).toHaveAttribute('data-build', 'idle')
  await expect(graph.getByTestId('build-steps')).toHaveCount(0)
  await graph.getByRole('button', { name: 'Kurve aufbauen' }).click()
  await expect(graph).toHaveAttribute('data-build', 'run')
  // während des Aufbaus: die wandernde Kurve und blass das Ziel, die Liste wächst
  await expect(graph.locator('[data-curve="build"]')).toHaveCount(1)
  await expect(graph.locator('[data-curve="target"]')).toHaveCount(1)
  await expect(graph.getByTestId('build-steps').locator('li')).toHaveCount(2, { timeout: 5000 })
  await expect(graph.getByTestId('build-steps')).toContainText('Richtung strecken')
  await expect(graph.getByTestId('build-steps').locator('.katex').first()).toBeVisible()
  await expectCleanPage(page, 'Kurve aufbauen, während des Aufbaus')
  // der Fehler gehört zum fertigen Bild: Der Aufbau springt ans Ende
  await graph.getByRole('button', { name: 'Typischen Fehler zeigen' }).click()
  await expect(graph).toHaveAttribute('data-build', 'done')
  await expect(graph.getByTestId('build-steps').locator('li')).toHaveCount(5)
  await expect(graph.locator('[data-curve="mistake"]')).toHaveCount(1)
  await expect(graph.locator('[data-curve="build"]')).toHaveCount(0)
  await expect(graph.getByText(/Rot der typische Fehler/)).toBeVisible()
  await expectCleanPage(page, 'Kurve aufbauen, Fehler')
  // noch einmal ganz abspielen: am Ende wieder das Ergebnis-Bild mit allen Stufen
  await graph.getByRole('button', { name: 'Fehler ausblenden' }).click()
  await graph.getByRole('button', { name: 'Kurve aufbauen' }).click()
  await expect(graph).toHaveAttribute('data-build', 'run')
  await expect(graph).toHaveAttribute('data-build', 'done', { timeout: 20000 })
  await expect(graph.getByTestId('build-steps').locator('li')).toHaveCount(5)
  await expect(graph.getByText(/^Im Bild:/)).toBeVisible()
  expect(errors).toEqual([])
})

test('Graph ablesen: Kurve aufbauen bei „Bewegung reduzieren“ ohne Animation', async ({ page }) => {
  const errors = collectErrors(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./#/karten/funktionen/fkt-schwingung')
  const graph = page.locator('[data-testid="function-graph"][data-build]').first()
  await expect(graph).toHaveAttribute('data-build', 'idle')
  await graph.getByRole('button', { name: 'Kurve aufbauen' }).click()
  await expect(graph).toHaveAttribute('data-build', 'done')
  await expect(graph.getByTestId('build-steps').locator('li').first()).toContainText('Start')
  await expectCleanPage(page, 'Kurve aufbauen auf der Lernkarte')
  expect(errors).toEqual([])
})

test('Graph ablesen: Lernkarten mit Graph und Rechenweg', async ({ page }) => {
  const errors = collectErrors(page)
  for (const [id, title] of [
    ['fkt-schwingung', 'Schwingung ablesen: Ruhelage, Amplitude, Periode'],
    ['fkt-phase', 'Laufzeitdifferenz und Phasenwinkel'],
    ['fkt-arctan', 'Arkustangens-Graph ablesen'],
    ['fkt-exp-graph', 'Exponentialfunktion ablesen und umrechnen'],
  ]) {
    await page.goto(`./#/karten/funktionen/${id}`)
    await expect(page.getByRole('heading', { name: title })).toBeVisible()
    await expect(page.getByTestId('function-graph').first()).toBeVisible()
    await expectCleanPage(page, `Lernkarte ${id}`)
  }
  expect(errors).toEqual([])
})
