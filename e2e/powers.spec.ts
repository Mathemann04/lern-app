import { type Page, expect, test } from '@playwright/test'
import { powerErrorRule } from '../src/engine/powers/errorRules.ts'
import { factorFigure } from '../src/engine/powers/factorFigure.ts'
import { buildPowerTaskFrom } from '../src/engine/powers/tasks.ts'
import { nodeLatex } from '../src/engine/powers/term.ts'

// Seit M14 Schritt 5a im Thema „Potenzen und Wurzeln“ (vorher Terme umformen), Baustein „Potenzgesetze“ (M13 Schritt 5c-2a): eigene Gruppe „Gesetze“, „nur Potenzgesetze“ in Stufe 1,
// eine Aufgabe geführt ganz lösen, frei mit unfertigem Ergebnis, typischem Fehler und richtigem Ergebnis, Lernkarte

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

const blocks = (page: Page) => page.getByRole('region', { name: 'Was soll drankommen?' })
const start = (page: Page) => page.getByRole('link', { name: /geführt üben ·/ })
const answers = (page: Page) => page.getByRole('group', { name: 'Antworten' }).getByRole('button')
const correctFeedback = (page: Page) => page.getByText('Richtig!', { exact: true })
const wrongFeedback = (page: Page) => page.getByText('Nicht ganz. Versuch es noch einmal.')
const feedback = (page: Page) => page.locator('[aria-live="polite"]')

async function solveWholeTask(page: Page) {
  for (let step = 0; step < 20; step++) {
    if (await page.getByRole('heading', { name: 'Geschafft!' }).isVisible()) return
    await expect(page.locator('#question')).toBeVisible()
    await expectCleanPage(page, `Schritt ${step + 1}`)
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

// Setzt die Eingabe direkt und prüft sie (das Tippen selbst testet free.spec.ts)
async function enter(page: Page, latex: string) {
  await page.evaluate((value) => {
    const element = document.querySelector('math-field') as HTMLElement & { value: string; executeCommand: (c: string) => void }
    element.value = value
    element.executeCommand('commit')
  }, latex)
}

test('„nur Potenzgesetze“: Gruppe „Gesetze“, schon in Stufe 1, Aufgabe geführt lösen', async ({ page }) => {
  test.setTimeout(90_000)
  const errors = collectErrors(page)
  await page.goto('./#/thema/potenzen-wurzeln')
  await expect(blocks(page).getByRole('heading', { level: 3 })).toHaveText(['Gesetze', 'Brüche'])
  await page.getByText('Auswahl-Antworten').click()
  await blocks(page).getByRole('button', { name: 'Nur Potenzgesetze' }).click()
  await expect(start(page)).toHaveText('Stufe 1 geführt üben · 1 Baustein')
  await expect(page.getByTestId('example').locator('.katex').first()).toBeVisible()
  await expectCleanPage(page, 'Tätigkeit')

  await start(page).click()
  await expect(page).toHaveURL(/#\/ueben\/potenzen-wurzeln\/potenzgesetze\.1-\d+$/)
  await expect(page.getByText('Berechne ohne Taschenrechner')).toBeVisible()
  await solveWholeTask(page)
  await expectCleanPage(page, 'Ergebnis')
  await page.getByRole('link', { name: 'Nächste Aufgabe' }).click()
  await expect(page).toHaveURL(/#\/ueben\/potenzen-wurzeln\/potenzgesetze\.1-\d+$/)
  expect(errors).toEqual([])
})

test('Stufe 3 geführt: Klammern, n in der Hochzahl, Hinweis auf positive Buchstaben', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/ueben/potenzen-wurzeln/potenzgesetze.3-5')
  await expect(page.getByText('Alle Buchstaben stehen für positive Zahlen')).toBeVisible()
  await solveWholeTask(page)
  await expectCleanPage(page, 'Stufe 3')
  expect(errors).toEqual([])
})

test('frei: unfertig, typischer Fehler, richtig', async ({ page }) => {
  const errors = collectErrors(page)
  const task = buildPowerTaskFrom(2, 1)
  const result = nodeLatex(task.solution.result)
  const wrong = task.solution.steps[0].wrongs[0]
  await page.goto('./#/frei/potenzen-wurzeln/potenzgesetze.2-1')
  await expect(page.locator('math-field[data-ready]')).toBeVisible()
  await expectCleanPage(page, 'Start')

  // richtig gerechnet, aber mit negativer Hochzahl: noch nicht fertig
  await enter(page, nodeLatex(task.solution.steps[0].whole))
  await expect(feedback(page)).toContainText('Richtig gerechnet, aber noch nicht fertig.')

  await enter(page, nodeLatex(wrong.whole))
  await expect(feedback(page)).toContainText(powerErrorRule(wrong.rule).name.replace(/\$[^$]*\$/g, '').trim().slice(0, 20))
  await page.getByRole('button', { name: 'Warum ist das falsch?' }).click()

  await enter(page, result)
  await expect(feedback(page)).toContainText('Richtig!')
  await expectCleanPage(page, 'Richtig')
  expect(errors).toEqual([])
})

test('Lernkarte „Klammern mit Hochzahl“ mit durchgerechnetem Beispiel', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/karten/brueche/pot-klammer')
  await expect(page.getByRole('heading', { name: 'Klammern mit Hochzahl' })).toBeVisible()
  await expect(page.getByText('Löse die Klammer auf', { exact: false }).or(page.getByText('Klammer auflösen')).first()).toBeVisible()
  await expectCleanPage(page, 'Karte')
  expect(errors).toEqual([])
})

// Bild „Faktoren zählen“ (M13 Schritt 5c-2c): beim Ergebnis geführt, „Kürzen“ streicht die Paare, typischer Fehler, frei nach
// „Richtig!“, Lernkarte, „Bewegung reduzieren“
test('Bild „Faktoren zählen“: geführt kürzen und typischen Fehler zeigen', async ({ page }) => {
  test.setTimeout(90_000)
  const errors = collectErrors(page)
  const task = buildPowerTaskFrom(3, 4)
  const fig = factorFigure(task.solution)!
  const pairs = fig.panels.reduce((s, p) => s + p.pairs, 0)
  expect(pairs).toBeGreaterThan(0)
  await page.goto('./#/ueben/potenzen-wurzeln/potenzgesetze.3-4')
  await solveWholeTask(page)
  const figure = page.getByTestId('factor-count')
  await expect(figure).toBeVisible()
  await expect(figure).toHaveAttribute('data-state', 'start')
  await expect(figure.locator('[data-panel]')).toHaveCount(fig.panels.length)
  await expect(figure.locator('[data-box][data-cancelled="true"]')).toHaveCount(0)
  await figure.getByRole('button', { name: 'Kürzen' }).click()
  await expect(figure).toHaveAttribute('data-state', 'done', { timeout: 15_000 })
  await expect(figure.locator('[data-box="top"][data-cancelled="true"]')).toHaveCount(pairs)
  await expect(figure.locator('[data-box="bottom"][data-cancelled="true"]')).toHaveCount(pairs)
  await figure.getByRole('button', { name: 'Typischen Fehler zeigen' }).click()
  await expect(figure.getByTestId('factor-mistake')).toHaveAttribute('data-rule', fig.mistake!.rule)
  await expect(figure.getByRole('button', { name: 'Fehler ausblenden' })).toHaveAttribute('aria-pressed', 'true')
  await expectCleanPage(page, 'Faktoren zählen')
  expect(errors).toEqual([])
})

test('Bild „Faktoren zählen“: frei nach „Richtig!“, auf der Lernkarte, ohne Bewegung gleich am Ende', async ({ page }) => {
  const errors = collectErrors(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const task = buildPowerTaskFrom(2, 1)
  expect(factorFigure(task.solution)).not.toBeNull()
  await page.goto('./#/frei/potenzen-wurzeln/potenzgesetze.2-1')
  await expect(page.locator('math-field[data-ready]')).toBeVisible()
  await enter(page, nodeLatex(task.solution.result))
  await expect(feedback(page)).toContainText('Richtig!')
  await expect(feedback(page).getByTestId('factor-count')).toBeVisible()
  await expectCleanPage(page, 'frei')

  await page.goto('./#/karten/brueche/pot-gleiche-basis')
  const figure = page.getByTestId('factor-count').first()
  await expect(figure).toBeVisible()
  await figure.getByRole('button', { name: 'Kürzen' }).click()
  await expect(figure).toHaveAttribute('data-state', 'done')
  await figure.getByRole('button', { name: 'Typischen Fehler zeigen' }).click()
  await expect(figure.getByTestId('factor-mistake')).toHaveAttribute('data-rule', 'pot-mal-statt-plus')
  await expect(figure.locator('[data-box="extra"]').first()).toBeVisible()
  await expectCleanPage(page, 'Lernkarte')
  expect(errors).toEqual([])
})
