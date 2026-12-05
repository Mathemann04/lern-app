import { type Page, expect, test } from '@playwright/test'

// Kurvendiskussion mit e und ln (M13 Schritt 8a-1) in der Tätigkeit „Funktion untersuchen“: neue Bausteine „Mit ln“ und „Monotonie und
// Extrema“, Aufgaben aller Stufen geführt lösen, beim Ergebnis der Graph mit steigenden (blau) und fallenden (orange) Stücken,
// Lernkarte, Klausur-Überblick führt mit „Bausteine üben“ hierher; seit 8b-2b „Skizze wählen“ mit vier Skizzen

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

test('Kurvendiskussion hat die Bausteine „Mit ln“ und „Monotonie und Extrema“; „nur“ diese zeigt ein Beispiel mit ln', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/thema/untersuchen')
  await expect(page.getByRole('heading', { name: 'Kurvendiskussion', level: 1 })).toBeVisible()
  // seit M14 Schritt 3 ohne die Bausteine der anderen Themen
  for (const name of ['Gebrochen-rational', 'Vorzeichen', 'Tangenten']) await expect(page.getByRole('checkbox', { name, exact: true })).toHaveCount(0)
  for (const name of ['Mit e-Funktion', 'Mit ln', 'Monotonie und Extrema']) await expect(page.getByRole('checkbox', { name, exact: true })).toBeChecked()
  await page.getByRole('button', { name: 'Keine' }).first().click()
  await page.getByRole('checkbox', { name: 'Mit ln', exact: true }).check()
  await page.getByRole('checkbox', { name: 'Monotonie und Extrema', exact: true }).check()
  await expect(page.getByTestId('example').locator('.katex').first()).toBeVisible()
  await expect(page.getByTestId('example')).toContainText('ln')
  await expectCleanPage(page, 'Tätigkeit mit ln')
  expect(errors).toEqual([])
})

test('Kurvendiskussionen aller Stufen lassen sich geführt lösen, beim Ergebnis der Graph in zwei Farben', async ({ page }) => {
  test.setTimeout(180_000)
  const errors = collectErrors(page)
  for (const [number, level, mono] of [
    ['diskussion.1-2', 1, true],
    // 2-3 fragt seit 8a-2 nach dem Randverhalten (Test unten)
    // 2-11 und 5-16 fragen seit 8b-2b nach der Skizze (Test unten), darum andere mit derselben Form
    ['diskussion.2-374', 2, true],
    ['diskussion.3-4', 3, true],
    // 4-3 und 5-1 fragen seit 8b-2a nur nach der Wertemenge (Test unten), darum andere
    ['diskussion.4-11', 4, true],
    ['diskussion.5-2', 5, false],
    ['diskussion.5-2120', 5, true],
  ] as const) {
    await page.goto(`./#/ueben/untersuchen/${number}`)
    await expect(page.getByText(`Stufe ${level}`, { exact: false }).first()).toBeVisible()
    await expect(page.locator('.katex').first()).toBeVisible()
    await solveWholeTask(page, number)
    await expect(page.getByTestId('result').locator('.katex').first()).toBeVisible()
    const graph = page.getByTestId('function-graph')
    await expect(graph).toBeVisible()
    if (mono) {
      // steigende Stücke blau, fallende orange, dazu Hoch- oder Tiefpunkt
      await expect(graph.locator('path[stroke="var(--vec-a)"]').first()).toBeAttached()
      await expect(graph.locator('path[stroke="var(--vec-b)"]').first()).toBeAttached()
      await expect(page.getByText('Blau:', { exact: false }).first()).toBeVisible()
    }
    await expectCleanPage(page, `${number} gelöst`)
  }
  expect(errors).toEqual([])
})

// M13 Schritt 8a-2: Randverhalten mit Begründung, im Bild Asymptoten (violett gestrichelt), Kringel und „Herauszoomen“
test('Randverhalten mit e und ln: Grenzwerte, Begründung und Lücke lösen; im Bild Asymptoten, Kringel und Herauszoomen', async ({ page }) => {
  test.setTimeout(180_000)
  const errors = collectErrors(page)
  for (const [number, level, steps, marks] of [
    // (ln x + b)/x: senkrechte Asymptote x = 0, waagrechte y = 0, langsam: Herauszoomen
    // (die Nummern 2-3, 3-12 und 4-26 fragen seit 8b-1 nach der Krümmung, darum andere)
    ['diskussion.2-48', 2, ['Wohin geht', 'Warum ist'], { asymptote: true, hollow: false, zoom: true }],
    // (ax + b)e^{kx} mit allem: waagrechte Asymptote (3-81 und 5-14 fragen seit 8b-2b nach der Skizze, darum andere)
    ['diskussion.3-30', 3, ['Wohin geht', 'Warum ist', 'monoton'], { asymptote: true, hollow: false, zoom: false }],
    // a·x²·(ln x − c): Kringel bei (0 | 0)
    ['diskussion.4-44', 4, ['Wohin geht', 'Warum ist'], { asymptote: false, hollow: true, zoom: false }],
    // a·x/ln x: Lücke bei 1, Kringel, Herauszoomen
    ['diskussion.5-391', 5, ['Wohin geht', 'Warum ist', 'links und rechts der Lücke'], { asymptote: true, hollow: true, zoom: true }],
  ] as const) {
    await page.goto(`./#/ueben/untersuchen/${number}`)
    await expect(page.getByText(`Stufe ${level}`, { exact: false }).first()).toBeVisible()
    await expect(page.getByText('Rändern', { exact: false }).first()).toBeVisible()
    const questions: string[] = []
    for (let step = 0; step < 30; step++) {
      if (await page.getByRole('heading', { name: 'Geschafft!' }).isVisible()) break
      await expect(page.locator('#question')).toBeVisible()
      questions.push((await page.locator('#question').textContent()) ?? '')
      await expectCleanPage(page, `${number}, Schritt ${step + 1}`)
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
    for (const text of steps) expect(questions.some((q) => q.includes(text)), `${number}: ${text} in ${questions.join(' | ')}`).toBe(true)
    const graph = page.getByTestId('function-graph')
    await expect(graph).toBeVisible()
    await expect(page.getByText('An den Rändern:', { exact: false }).first()).toBeVisible()
    if (marks.asymptote) await expect(graph.locator('line[data-line="r"]').first()).toBeAttached()
    await expect(graph.locator('circle[data-point="hollow"]')).toHaveCount(marks.hollow ? 1 : 0)
    const zoom = page.getByRole('button', { name: 'Herauszoomen' })
    await expect(zoom).toHaveCount(marks.zoom ? 1 : 0)
    if (marks.zoom) {
      await zoom.click()
      await expect(page.getByText('Weit draußen sieht man es', { exact: false })).toBeVisible({ timeout: 8000 })
    }
    await expectCleanPage(page, `${number} gelöst`)
  }
  await page.goto('./#/karten/untersuchen/unt-disk-rand')
  await expect(page.getByRole('heading', { name: /^Randverhalten mit e und ln/, level: 1 })).toBeVisible()
  await expectCleanPage(page, 'Karte Randverhalten')
  expect(errors).toEqual([])
})

test('Lernkarte „Monotonie und Extrema“ zeigt Rechenweg und Graph; der Klausur-Überblick führt mit „Bausteine üben“ zur Kurvendiskussion', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/karten/untersuchen/unt-disk-monotonie')
  await expect(page.getByRole('heading', { name: /^Monotonie und Extrema/, level: 1 })).toBeVisible()
  await expect(page.getByTestId('function-graph').first()).toBeVisible()
  await expectCleanPage(page, 'Karte Monotonie')
  await page.goto('./#/klausur/mathe')
  const row = page.getByRole('listitem', { name: 'Klausuraufgabe 6', exact: true })
  // seit Schritt 8b-3 mit Klausuraufgabe
  await expect(row).not.toContainText('kommt noch')
  await row.getByRole('link', { name: 'Bausteine üben' }).click()
  await expect(page.getByRole('heading', { name: 'Kurvendiskussion', level: 1 })).toBeVisible()
  for (const name of ['Mit ln', 'Mit e-Funktion', 'Monotonie und Extrema', 'Nullstellen mit Ordnung', 'Asymptoten und Randverhalten', 'Krümmung und Wendepunkte', 'Wertemenge und globale Extrema', 'Skizze']) await expect(page.getByRole('checkbox', { name, exact: true })).toBeChecked()
  await expect(page.getByRole('checkbox', { name: 'Tangenten', exact: true })).toHaveCount(0)
  expect(errors).toEqual([])
})

// M13 Schritt 8b-1: Krümmung und Wendepunkte, beim Ergebnis linksgekrümmte Stücke blau, rechtsgekrümmte orange, Wendepunkte W
test('Krümmung und Wendepunkte mit e und ln lösen; im Bild die Krümmung in zwei Farben und die Wendepunkte', async ({ page }) => {
  test.setTimeout(240_000)
  const errors = collectErrors(page)
  for (const [number, level, steps, infl] of [
    // Glocke 2e^{…}: Wendestellen mit Wurzel aus 2, f'' zur Kontrolle
    ['diskussion.1-1', 1, ['f\'\'(x) = 0', 'linksgekrümmt', 'Wendepunkte'], 2],
    // (a ln x + b)/x: zweite Ableitung mit der Quotientenregel (2-12 und 4-21 fragen seit 8b-2b nach der Skizze, darum andere)
    ['diskussion.2-641', 2, ['noch einmal ab', 'f\'\'(x) = 0', 'linksgekrümmt', 'Wendepunkte'], 1],
    // e^{x}/(e^{x} + 1)²: nachweisen, Wendestellen über u = e^{x}
    ['diskussion.4-1', 4, ['Welcher Ansatz führt', 'f\'\'(x) = 0', 'Wendepunkte'], 2],
    // x/ln x mit allem: Krümmung wechselt auch an der Lücke
    ['diskussion.4-370', 4, ['monoton', 'Welcher Ansatz führt', 'linksgekrümmt', 'Wendepunkte'], 1],
    // Glocke nach oben offen mit allem: keine Wendepunkte (3-21 und 5-3 fragen seit 8b-2a nach der Wertemenge, darum andere)
    ['diskussion.3-24', 3, ['monoton', 'noch einmal ab', 'linksgekrümmt'], 0],
    // (x² + bx + c)e^{-x} mit Sattelpunkt: zwei Wendestellen
    ['diskussion.5-68', 5, ['Welcher Ansatz führt', 'f\'\'(x) = 0', 'Wendepunkte'], 2],
  ] as const) {
    await page.goto(`./#/ueben/untersuchen/${number}`)
    await expect(page.getByText(`Stufe ${level}`, { exact: false }).first()).toBeVisible()
    await expect(page.getByText('Krümmung und Wendepunkte', { exact: false }).first()).toBeVisible()
    const questions: string[] = []
    for (let step = 0; step < 30; step++) {
      if (await page.getByRole('heading', { name: 'Geschafft!' }).isVisible()) break
      await expect(page.locator('#question')).toBeVisible()
      questions.push((await page.locator('#question').textContent()) ?? '')
      await expectCleanPage(page, `${number}, Schritt ${step + 1}`)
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
    for (const text of steps) expect(questions.some((q) => q.includes(text)), `${number}: ${text} in ${questions.join(' | ')}`).toBe(true)
    expect(questions.some((q) => q.includes('Bestimme die Wendepunkte')), `${number}: Frage nach Wendepunkten`).toBe(infl > 0)
    const graph = page.getByTestId('function-graph')
    await expect(graph).toBeVisible()
    await expect(page.getByText('linksgekrümmt (', { exact: false }).first()).toBeVisible()
    await expect(graph.locator('path[stroke="var(--vec-a)"]').first()).toBeAttached()
    if (infl > 0) await expect(graph.locator('[data-label]', { hasText: 'W' }).first()).toBeAttached()
    await expectCleanPage(page, `${number} gelöst`)
  }
  // Lernkarte mit Beispiel
  await page.goto('./#/karten/untersuchen/unt-disk-kruemmung')
  await expect(page.getByRole('heading', { name: /^Krümmung und Wendepunkte/, level: 1 })).toBeVisible()
  await expect(page.locator('.katex').first()).toBeVisible()
  await expectCleanPage(page, 'Lernkarte Krümmung')
  expect(errors).toEqual([])
})

// M13 Schritt 8b-2a: Wertemenge und globale Extrema, beim Ergebnis W_f als blaugrüner Balken an der y-Achse
test('Wertemenge und globale Extrema mit e und ln lösen; im Bild die Wertemenge als Balken an der y-Achse', async ({ page }) => {
  test.setTimeout(180_000)
  const errors = collectErrors(page)
  for (const [number, level, steps, bars] of [
    // (x − 5)e^{x}: Tiefpunkt und Grenzwerte stehen im Auftrag
    ['diskussion.1-9', 1, ['Welche globalen Extrema', 'Gib die Wertemenge'], 1],
    // (x − 3)e^{-x} mit allem: Hochpunkt global, nach links −∞
    ['diskussion.3-74', 3, ['monoton', 'Wohin geht', 'Welche globalen Extrema', 'Gib die Wertemenge'], 1],
    // x/ln x: Grenzwerte selbst, Wertemenge aus zwei Teilen, keine globalen Extrema (5-38 fragt seit 8b-2b nach der Skizze)
    ['diskussion.5-514', 5, ['Wohin geht', 'links und rechts der Lücke', 'Welche globalen Extrema', 'Gib die Wertemenge'], 2],
  ] as const) {
    await page.goto(`./#/ueben/untersuchen/${number}`)
    await expect(page.getByText(`Stufe ${level}`, { exact: false }).first()).toBeVisible()
    await expect(page.getByText('die Wertemenge von', { exact: false }).first()).toBeVisible()
    const questions: string[] = []
    for (let step = 0; step < 30; step++) {
      if (await page.getByRole('heading', { name: 'Geschafft!' }).isVisible()) break
      await expect(page.locator('#question')).toBeVisible()
      questions.push((await page.locator('#question').textContent()) ?? '')
      await expectCleanPage(page, `${number}, Schritt ${step + 1}`)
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
    for (const text of steps) expect(questions.some((q) => q.includes(text)), `${number}: ${text} in ${questions.join(' | ')}`).toBe(true)
    expect(questions.at(-1), number).toContain('Gib die Wertemenge')
    const graph = page.getByTestId('function-graph')
    await expect(graph).toBeVisible()
    await expect(page.getByText('Blaugrün an der', { exact: false }).first()).toBeVisible()
    await expect(graph.locator('line[data-bar="true"]')).toHaveCount(bars)
    await expectCleanPage(page, `${number} gelöst`)
  }
  await page.goto('./#/karten/untersuchen/unt-disk-wertemenge')
  await expect(page.getByRole('heading', { name: /^Wertemenge und globale Extrema/, level: 1 })).toBeVisible()
  await expect(page.getByTestId('function-graph').first()).toBeVisible()
  await expectCleanPage(page, 'Lernkarte Wertemenge')
  expect(errors).toEqual([])
})

test('Skizze wählen bei e und ln: vier Skizzen, falsch gewählt mit rotem Bereich, beim Ergebnis der ganze Graph', async ({ page }) => {
  test.setTimeout(180_000)
  const errors = collectErrors(page)
  for (const [number, level, steps] of [
    // (x + 1)e^{x}: Nullstelle, Tiefpunkt und Grenzwerte stehen im Auftrag, nur die Skizze
    ['diskussion.1-3', 1, 1],
    // x(ln x − 2): Grenzwerte selbst, dann die Skizze
    ['diskussion.2-3', 2, 2],
    // x/ln x: Grenzwerte und Lücke selbst, Pol bei x = 1
    ['diskussion.4-14', 4, 3],
    // (1 − 2x)e^{x}: ganze Untersuchung, die Skizze zum Schluss
    ['diskussion.3-5', 3, 9],
  ] as const) {
    await page.goto(`./#/ueben/untersuchen/${number}`)
    await expect(page.getByText(`Stufe ${level}`, { exact: false }).first()).toBeVisible()
    await expect(page.getByText('die passende Skizze', { exact: false }).first()).toBeVisible()
    for (let step = 1; step <= steps; step++) {
      await expect(page.locator('#question')).toBeVisible()
      await expectCleanPage(page, `${number}, Schritt ${step}`)
      if (step < steps) {
        const count = await answers(page).count()
        for (let i = 0; i < count; i++) {
          const button = answers(page).nth(i)
          if (await button.isDisabled()) continue
          await button.click()
          await correctFeedback(page).or(wrongFeedback(page)).waitFor()
          if (await correctFeedback(page).isVisible()) break
        }
        await page.getByRole('button', { name: /^(Weiter|Ergebnis ansehen)$/ }).click()
        continue
      }
      // Skizze: vier Bilder, erst eine falsche, dann die richtige
      await expect(page.locator('#question')).toContainText('Welche Skizze passt')
      await expect(page.getByTestId('curve-choice')).toHaveCount(4)
      const wrong = answers(page).filter({ has: page.locator('[data-testid="curve-choice"]:not([data-variant="right"])') }).first()
      await wrong.click()
      await expect(wrongFeedback(page)).toBeVisible()
      await expect(wrong.locator('[data-wrong-range]').first()).toBeAttached()
      await expectCleanPage(page, `${number}, falsche Skizze`)
      await answers(page).filter({ has: page.locator('[data-variant="right"]') }).click()
      await expect(correctFeedback(page)).toBeVisible()
      await page.getByRole('button', { name: /^(Weiter|Ergebnis ansehen)$/ }).click()
    }
    await expect(page.getByRole('heading', { name: 'Geschafft!' })).toBeVisible()
    await expect(page.getByTestId('function-graph')).toBeVisible()
    await expectCleanPage(page, `${number} gelöst`)
  }
  await page.goto('./#/karten/untersuchen/unt-disk-skizze')
  await expect(page.getByRole('heading', { name: /^Skizze einer Kurvendiskussion/, level: 1 })).toBeVisible()
  await expect(page.getByTestId('function-graph').first()).toBeVisible()
  await expectCleanPage(page, 'Lernkarte Skizze')
  expect(errors).toEqual([])
})

// M13 Schritt 8b-4: Bild „f, f′ und f″ untereinander“ beim Ergebnis; x/ln x mit Monotonie und Krümmung: gestrichelt vom Tiefpunkt bis f′,
// vom Wendepunkt bis f″, die Lücke bei 1 durch alle Bilder; der Regler rastet an T und W ein, „Stelle wandern lassen“ läuft und hält
test('Bild f, f′ und f″ untereinander: Linien unter Extrema und Wendepunkten, Regler rastet ein, Stelle wandern lassen', async ({ page }) => {
  test.setTimeout(180_000)
  const errors = collectErrors(page)
  await page.goto('./#/ueben/untersuchen/diskussion.5-304')
  await expect(page.getByText('Stufe 5', { exact: false }).first()).toBeVisible()
  await solveWholeTask(page, 'diskussion.5-304')
  const stack = page.getByTestId('deriv-stack')
  await expect(stack).toBeVisible()
  await expect(stack).toHaveAttribute('data-panels', 'f d1 d2')
  await expect(stack).toHaveAttribute('data-state', 'idle')
  await expect(stack.locator('[data-guide="extremum"][data-to="d1"]')).toHaveCount(1)
  await expect(stack.locator('[data-guide="inflection"][data-to="d2"]')).toHaveCount(1)
  await expect(stack.locator('[data-pole="1"]')).toHaveCount(3)
  // f′ und f″ blau über, orange unter der Achse
  for (const kind of ['d1', 'd2']) {
    await expect(stack.locator(`path[data-curve="${kind}"][data-sign="1"]`).first()).toBeAttached()
    await expect(stack.locator(`path[data-curve="${kind}"][data-sign="-1"]`).first()).toBeAttached()
  }
  await expect(stack.locator('[data-label="panel"]')).toHaveCount(3)
  await expect(stack.getByTestId('stack-readout')).toContainText('Schiebe die Stelle')
  await expectCleanPage(page, 'Bild untereinander')
  // Regler ganz nach rechts: hält am Tiefpunkt, dann weiter bis zum Wendepunkt
  const slider = stack.getByTestId('stack-slider')
  await slider.focus()
  await page.keyboard.press('End')
  await expect(stack.getByTestId('stack-readout')).toHaveAttribute('data-special', 'T')
  await expect(stack.getByTestId('stack-readout')).toContainText('Tiefpunkt')
  await expect(stack.getByTestId('stack-line')).toBeAttached()
  await expect(stack.locator('[data-mark="tangent"]')).toBeAttached()
  await page.keyboard.press('ArrowRight')
  await expect(stack.getByTestId('stack-readout')).toHaveAttribute('data-special', 'none')
  await expect(stack.getByTestId('stack-readout')).toContainText('also steigt')
  await page.keyboard.press('End')
  await expect(stack.getByTestId('stack-readout')).toHaveAttribute('data-special', 'W')
  await expect(stack.getByTestId('stack-readout')).toContainText('Im Bild von')
  // wandern lassen: läuft, hält unterwegs am Tiefpunkt
  await stack.getByRole('button', { name: 'Stelle wandern lassen' }).click()
  await expect(stack).toHaveAttribute('data-state', 'run')
  await expect(stack.getByTestId('stack-readout')).toHaveAttribute('data-special', 'T', { timeout: 8000 })
  await expect(stack).toHaveAttribute('data-state', 'on', { timeout: 15_000 })
  await expectCleanPage(page, 'Bild untereinander nach dem Wandern')
  // nur Monotonie: f und f′
  await page.goto('./#/ueben/untersuchen/diskussion.1-2')
  await solveWholeTask(page, 'diskussion.1-2')
  await expect(page.getByTestId('deriv-stack')).toHaveAttribute('data-panels', 'f d1')
  await expect(page.getByTestId('deriv-stack').locator('[data-guide="inflection"]')).toHaveCount(0)
  // Lernkarte Krümmung mit dem Bild
  await page.goto('./#/karten/untersuchen/unt-disk-kruemmung')
  await expect(page.getByTestId('deriv-stack').first()).toHaveAttribute('data-panels', 'f d1 d2')
  await expectCleanPage(page, 'Lernkarte Krümmung mit Bild untereinander')
  expect(errors).toEqual([])
})

test('Bild f, f′ und f″ untereinander bei „Bewegung reduzieren“: Der Knopf springt zur nächsten besonderen Stelle', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const errors = collectErrors(page)
  await page.goto('./#/karten/untersuchen/unt-disk-kruemmung')
  const stack = page.getByTestId('deriv-stack').first()
  await expect(stack).toBeVisible()
  const play = stack.getByRole('button', { name: 'Stelle wandern lassen' })
  await play.click()
  await expect(stack).toHaveAttribute('data-state', 'on')
  const first = await stack.getByTestId('stack-readout').getAttribute('data-special')
  expect(first).not.toBe('none')
  await play.click()
  await expect(stack.getByTestId('stack-readout')).not.toHaveAttribute('data-special', 'none')
  expect(errors).toEqual([])
})
