import { type Page, expect, test } from '@playwright/test'
import { rootErrorRule } from '../src/engine/roots/errorRules.ts'
import { rootResultLatex } from '../src/engine/roots/rootEngine.ts'
import { buildRootTaskFrom } from '../src/engine/roots/tasks.ts'

// Seit M14 Schritt 5a im Thema „Potenzen und Wurzeln“ (vorher Terme umformen), Baustein „Wurzelgesetze“ (M13 Schritt 5c-2b): in der Gruppe „Gesetze“, „nur Wurzelgesetze“ in Stufe 1, eine
// Aufgabe geführt ganz lösen, Stufe 5 mit Wurzel in der Wurzel, frei mit unfertigem Ergebnis, typischem Fehler und richtigem
// Ergebnis (Tastatur mit n-ter Wurzel), Lernkarte; seit 5c-2b-2 Summen mit Wurzeln (binomische Formel geführt, Gegenstück frei)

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

test('„nur Wurzelgesetze“: Gruppe „Gesetze“, schon in Stufe 1, Aufgabe geführt lösen', async ({ page }) => {
  test.setTimeout(90_000)
  const errors = collectErrors(page)
  await page.goto('./#/thema/potenzen-wurzeln')
  await expect(blocks(page).getByRole('heading', { level: 3 })).toHaveText(['Gesetze', 'Brüche'])
  await page.getByText('Auswahl-Antworten').click()
  await blocks(page).getByRole('button', { name: 'Nur Wurzelgesetze' }).click()
  await expect(start(page)).toHaveText('Stufe 1 geführt üben · 1 Baustein')
  await expect(page.getByTestId('example').locator('.katex').first()).toBeVisible()
  await expectCleanPage(page, 'Tätigkeit')

  await start(page).click()
  await expect(page).toHaveURL(/#\/ueben\/potenzen-wurzeln\/wurzelgesetze\.1-\d+$/)
  await solveWholeTask(page)
  await expectCleanPage(page, 'Ergebnis')
  await page.getByRole('link', { name: 'Nächste Aufgabe' }).click()
  await expect(page).toHaveURL(/#\/ueben\/potenzen-wurzeln\/wurzelgesetze\.1-\d+$/)
  expect(errors).toEqual([])
})

test('Stufe 5 geführt: Wurzel in der Wurzel, Hinweis auf positive Buchstaben', async ({ page }) => {
  test.setTimeout(90_000)
  const errors = collectErrors(page)
  const s = Array.from({ length: 50 }, (_, i) => i + 1).find((i) => buildRootTaskFrom(5, i).family === 'verschachtelt')!
  await page.goto(`./#/ueben/potenzen-wurzeln/wurzelgesetze.5-${s}`)
  await expect(page.getByText('Alle Buchstaben stehen für positive Zahlen')).toBeVisible()
  await solveWholeTask(page)
  await expectCleanPage(page, 'Stufe 5')
  expect(errors).toEqual([])
})

test('frei: unfertig, typischer Fehler, richtig; Tastatur mit n-ter Wurzel', async ({ page }) => {
  const errors = collectErrors(page)
  const task = buildRootTaskFrom(2, 1)
  const result = rootResultLatex(task)
  const wrong = task.solution.steps[0].wrongs[0]
  await page.goto('./#/frei/potenzen-wurzeln/wurzelgesetze.2-1')
  await expect(page.locator('math-field[data-ready]')).toBeVisible()
  await expectCleanPage(page, 'Start')
  if (test.info().project.name === 'handy') {
    const field = page.locator('math-field[data-ready]')
    await field.tap()
    await expect(field).toBeFocused()
    const keycap = (value: string) => page.locator(`.MLK__keycap[data-keycap-value="${value}"]`).filter({ visible: true })
    await expect(keycap('\\\\sqrt{#0}')).toHaveCount(1)
    await expect(keycap('\\\\sqrt[#?]{#0}')).toHaveCount(1)
  }

  // richtig gerechnet, aber noch nicht gekürzt: noch nicht fertig
  await enter(page, task.solution.steps[0].correct)
  await expect(feedback(page)).toContainText('Richtig gerechnet, aber noch nicht fertig.')

  await enter(page, wrong.latex)
  await expect(feedback(page)).toContainText(rootErrorRule(wrong.rule).name.replace(/\$[^$]*\$/g, '').trim().slice(0, 20))
  await page.getByRole('button', { name: 'Warum ist das falsch?' }).click()

  await enter(page, result)
  await expect(feedback(page)).toContainText('Richtig!')
  await expectCleanPage(page, 'Richtig')
  expect(errors).toEqual([])
})

test('Lernkarte „Nenner rational machen“ mit durchgerechnetem Beispiel', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/karten/brueche/wg-rational')
  await expect(page.getByRole('heading', { name: 'Nenner rational machen' })).toBeVisible()
  await expect(page.getByText('Kürzen', { exact: true }).or(page.getByText('Nenner rational machen', { exact: true })).first()).toBeVisible()
  await expectCleanPage(page, 'Karte')
  expect(errors).toEqual([])
})

test('Summen mit Wurzeln geführt: binomische Formel bis zum Ergebnis', async ({ page }) => {
  test.setTimeout(90_000)
  const errors = collectErrors(page)
  const s = Array.from({ length: 80 }, (_, i) => i + 1).find((i) => buildRootTaskFrom(3, i).family === 'binomisch')!
  await page.goto(`./#/ueben/potenzen-wurzeln/wurzelgesetze.3-${s}`)
  await expect(page.getByText('Ausmultiplizieren', { exact: true })).toBeVisible()
  await solveWholeTask(page)
  await expectCleanPage(page, 'Summe geführt')
  expect(errors).toEqual([])
})

test('Summen mit Wurzeln frei: Gegenstück, unfertig, typischer Fehler, richtig', async ({ page }) => {
  const errors = collectErrors(page)
  const s = Array.from({ length: 200 }, (_, i) => i + 1).find((i) => {
    const t = buildRootTaskFrom(4, i)
    return t.family === 'gegenstueck' && t.solution.steps.length >= 2
  })!
  const task = buildRootTaskFrom(4, s)
  const wrong = task.solution.steps[0].wrongs[0]
  await page.goto(`./#/frei/potenzen-wurzeln/wurzelgesetze.4-${s}`)
  await expect(page.locator('math-field[data-ready]')).toBeVisible()
  await expectCleanPage(page, 'Start')

  await enter(page, task.solution.steps[0].correct)
  await expect(feedback(page)).toContainText('Richtig gerechnet, aber noch nicht fertig.')

  await enter(page, wrong.latex)
  await expect(feedback(page)).toContainText(rootErrorRule(wrong.rule).name.replace(/\$[^$]*\$/g, '').trim().slice(0, 20))

  await enter(page, rootResultLatex(task))
  await expect(feedback(page)).toContainText('Richtig!')
  await expectCleanPage(page, 'Richtig')
  expect(errors).toEqual([])
})

test('Lernkarte „Nenner rational mit dem Gegenstück“ mit durchgerechnetem Beispiel', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/karten/brueche/wg-gegenstueck')
  await expect(page.getByRole('heading', { name: 'Nenner rational mit dem Gegenstück' })).toBeVisible()
  await expect(page.getByText('Mit dem Gegenstück erweitern', { exact: true }).first()).toBeVisible()
  await expectCleanPage(page, 'Karte')
  expect(errors).toEqual([])
})
