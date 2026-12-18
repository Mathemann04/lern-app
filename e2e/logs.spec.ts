import { type Page, expect, test } from '@playwright/test'
import { logErrorRule } from '../src/engine/logs/errorRules.ts'
import { ladderFigure } from '../src/engine/logs/ladder.ts'
import { buildLogTaskFrom } from '../src/engine/logs/tasks.ts'
import { tLatex } from '../src/engine/logs/term.ts'

// Seit M14 Schritt 5a im Thema „Logarithmen“ (vorher Terme umformen), Baustein „Logarithmengesetze“ (M13 Schritt 5c-3a): Gruppe „Gesetze“, „nur Logarithmengesetze“ in Stufe 1,
// Aufgaben geführt ganz lösen (Zahlen, als Summe schreiben, zu einem Logarithmus), frei mit unfertigem Ergebnis, typischem
// Fehler und richtigem Ergebnis, Lernkarte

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

test('„nur Logarithmengesetze“: Gruppe „Gesetze“, schon in Stufe 1, Aufgabe geführt lösen', async ({ page }) => {
  test.setTimeout(90_000)
  const errors = collectErrors(page)
  await page.goto('./#/thema/logarithmen')
  await expect(blocks(page).getByRole('checkbox', { name: 'Logarithmengesetze', exact: true })).toBeChecked()
  await page.getByText('Auswahl-Antworten').click()
  await blocks(page).getByRole('button', { name: 'Nur Logarithmengesetze' }).click()
  await expect(start(page)).toHaveText('Stufe 1 geführt üben · 1 Baustein')
  await expect(page.getByTestId('example').locator('.katex').first()).toBeVisible()
  await expectCleanPage(page, 'Tätigkeit')

  await start(page).click()
  await expect(page).toHaveURL(/#\/ueben\/logarithmen\/logarithmengesetze\.1-\d+$/)
  await expect(page.getByText('Berechne ohne Taschenrechner')).toBeVisible()
  await solveWholeTask(page)
  await expectCleanPage(page, 'Ergebnis')
  await page.getByRole('link', { name: 'Nächste Aufgabe' }).click()
  await expect(page).toHaveURL(/#\/ueben\/logarithmen\/logarithmengesetze\.1-\d+$/)
  expect(errors).toEqual([])
})

test('geführt: als Summe schreiben (Stufe 2), zu einem Logarithmus (Stufe 3), Profi (Stufe 5)', async ({ page }) => {
  test.setTimeout(120_000)
  const errors = collectErrors(page)
  const zerlegen = buildLogTaskFrom(2, 3)
  await page.goto('./#/ueben/logarithmen/logarithmengesetze.2-3')
  await expect(page.getByText('Schreibe als Summe von Logarithmen')).toBeVisible()
  await expect(page.getByText('Alle Buchstaben stehen für positive Zahlen')).toBeVisible()
  await solveWholeTask(page)
  await expect(page.getByTestId('result')).toBeVisible()
  await expectCleanPage(page, `Stufe 2: ${zerlegen.latex}`)

  const level3 = [1, 2, 3, 4, 5, 6].find((s) => buildLogTaskFrom(3, s).target === 'einlog')!
  await page.goto(`./#/ueben/logarithmen/logarithmengesetze.3-${level3}`)
  await expect(page.getByText('Schreibe als einen Logarithmus')).toBeVisible()
  await solveWholeTask(page)
  await expectCleanPage(page, 'Stufe 3')

  await page.goto('./#/ueben/logarithmen/logarithmengesetze.5-2')
  await solveWholeTask(page)
  await expectCleanPage(page, 'Stufe 5')
  expect(errors).toEqual([])
})

test('frei: unfertig, typischer Fehler, richtig', async ({ page }) => {
  const errors = collectErrors(page)
  const task = buildLogTaskFrom(2, 1)
  const result = tLatex(task.solution.result)
  const wrong = task.solution.steps[0].wrongs[0]
  await page.goto('./#/frei/logarithmen/logarithmengesetze.2-1')
  const field = page.locator('math-field[data-ready]')
  await expect(field).toBeVisible()
  await expectCleanPage(page, 'Start')
  // am Handy die Tastatur mit e, ln, lg und log_a
  if (test.info().project.name === 'handy') {
    await field.tap()
    await expect(field).toBeFocused()
    const keycap = (value: string) => page.locator(`.MLK__keycap[data-keycap-value="${value}"]`).filter({ visible: true })
    await expect(keycap('e')).toHaveCount(1)
    await expect(keycap('\\\\ln\\\\left(#0\\\\right)')).toHaveCount(1)
    await expect(keycap('\\\\lg\\\\left(#0\\\\right)')).toHaveCount(1)
  }

  // richtig zerlegt, aber noch nicht fertig
  await enter(page, tLatex(task.solution.steps[0].whole))
  await expect(feedback(page)).toContainText('Richtig gerechnet, aber noch nicht fertig.')

  await enter(page, tLatex(wrong.whole))
  await expect(feedback(page)).toContainText(logErrorRule(wrong.rule).name.replace(/\$[^$]*\$/g, '').trim().slice(0, 20))
  await page.getByRole('button', { name: 'Warum ist das falsch?' }).click()

  await enter(page, result)
  await expect(feedback(page)).toContainText('Richtig!')
  await expectCleanPage(page, 'Richtig')
  expect(errors).toEqual([])
})

test('Lernkarte „Produkt und Bruch im Logarithmus“ mit durchgerechnetem Beispiel', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/karten/brueche/log-produkt')
  await expect(page.getByRole('heading', { name: 'Produkt und Bruch im Logarithmus' })).toBeVisible()
  await expect(page.locator('.katex').first()).toBeVisible()
  await expectCleanPage(page, 'Karte')
  expect(errors).toEqual([])
})

// M13 Schritt 5c-3b: Abschätzen mit Zehnerpotenzen und gegebenen Werten, vertauschte Basen, Basiswechsel; frei mit Kommazahl
const seedOf = (level: 3 | 4 | 5, family: string, pick: (t: ReturnType<typeof buildLogTaskFrom>) => boolean = () => true) =>
  Array.from({ length: 400 }, (_, i) => i + 1).find((s) => {
    const t = buildLogTaskFrom(level, s)
    return t.family === family && pick(t)
  })!

test('5c-3b geführt: abschätzen (Vorzeichen), vertauschte Basen, Basiswechsel', async ({ page }) => {
  test.setTimeout(120_000)
  const errors = collectErrors(page)
  const estimate = seedOf(4, 'abschaetzen', (t) => t.base === 10 && t.solution.steps[0].wrongs.some((w) => w.rule === 'log-sch-vorzeichen'))
  await page.goto(`./#/ueben/logarithmen/logarithmengesetze.4-${estimate}`)
  await expect(page.getByText('Berechne näherungsweise ohne Taschenrechner')).toBeVisible()
  await expect(page.getByText('Zwischen welchen ganzen Zahlen liegt')).toBeVisible()
  await solveWholeTask(page)
  await expect(page.getByTestId('result')).toBeVisible()
  await expectCleanPage(page, 'Abschätzen')

  await page.goto(`./#/ueben/logarithmen/logarithmengesetze.3-${seedOf(3, 'vertauscht')}`)
  await expect(page.getByText('Berechne ohne Taschenrechner')).toBeVisible()
  await solveWholeTask(page)
  await expectCleanPage(page, 'Vertauschte Basen')

  await page.goto(`./#/ueben/logarithmen/logarithmengesetze.5-${seedOf(5, 'vertauschtprofi', (t) => t.root.k === 'lmul' && t.root.fs.length === 3)}`)
  await solveWholeTask(page)
  await expectCleanPage(page, 'Drei Faktoren')

  const change = seedOf(3, 'basiswechsel')
  await page.goto(`./#/ueben/logarithmen/logarithmengesetze.3-${change}`)
  await expect(page.getByText('Schreibe als einen Logarithmus zur Basis')).toBeVisible()
  await expect(page.getByText('Wechsle zur Basis', { exact: true })).toBeVisible()
  await solveWholeTask(page)
  await expectCleanPage(page, 'Basiswechsel')
  expect(errors).toEqual([])
})

test('5c-3b frei: Kommazahl beim Abschätzen, Zerlegung noch nicht fertig, Lernkarte „Basiswechsel“', async ({ page }) => {
  const errors = collectErrors(page)
  const seed = seedOf(4, 'abschaetzen', (t) => t.base === 10)
  const task = buildLogTaskFrom(4, seed)
  const split = task.solution.steps.find((s) => s.kind === 'zahlzerlegen')!
  await page.goto(`./#/frei/logarithmen/logarithmengesetze.4-${seed}`)
  const field = page.locator('math-field[data-ready]')
  await expect(field).toBeVisible()
  await expect(page.getByText('Gegeben:')).toBeVisible()
  // am Handy hat die Tastatur ein Komma
  if (test.info().project.name === 'handy') {
    await field.tap()
    await expect(field).toBeFocused()
    await expect(page.locator('.MLK__keycap').filter({ visible: true, hasText: /^,$/ })).toHaveCount(1)
  }
  await enter(page, tLatex(split.whole))
  await expect(feedback(page)).toContainText('Richtig gerechnet, aber noch nicht fertig.')
  await enter(page, tLatex(task.solution.result))
  await expect(feedback(page)).toContainText('Richtig!')
  await expectCleanPage(page, 'Abschätzen frei')

  await page.goto('./#/karten/brueche/log-basis')
  await expect(page.getByRole('heading', { name: 'Basiswechsel' })).toBeVisible()
  await expect(page.locator('.katex').first()).toBeVisible()
  await expectCleanPage(page, 'Karte Basiswechsel')
  expect(errors).toEqual([])
})

// M13 Schritt 5c-3c: Bild „Hochzahlen-Leiter“ beim Ergebnis der Stufe 1: geführt aneinandersetzen und typischen Fehler zeigen,
// frei nach „Richtig!“, auf der Lernkarte mit „Bewegung reduzieren“ gleich am Ende
const level1Seed = (pick: (t: ReturnType<typeof buildLogTaskFrom>) => boolean) => Array.from({ length: 200 }, (_, i) => i + 1).find((s) => pick(buildLogTaskFrom(1, s)))!

test('Bild „Hochzahlen-Leiter“: geführt aneinandersetzen, typischen Fehler zeigen', async ({ page }) => {
  test.setTimeout(90_000)
  const errors = collectErrors(page)
  const seed = level1Seed((t) => t.family === 'zahlsumme' && ladderFigure(t)?.mistake?.rule === 'log-zus-summe')
  const fig = ladderFigure(buildLogTaskFrom(1, seed))!
  await page.goto(`./#/ueben/logarithmen/logarithmengesetze.1-${seed}`)
  await solveWholeTask(page)
  const figure = page.getByTestId('exponent-ladder')
  await expect(figure).toHaveAttribute('data-state', 'start')
  await expect(figure.locator('[data-row="term"]')).toHaveCount(fig.ladders[0].rows.length)
  await expect(figure.locator('[data-row="total"] [data-arrow]')).toHaveCount(0)
  await figure.getByRole('button', { name: 'Aneinandersetzen' }).click()
  await expect(figure).toHaveAttribute('data-state', 'run')
  await expect(figure).toHaveAttribute('data-state', 'done', { timeout: 15_000 })
  await expect(figure.locator('[data-row="total"] [data-arrow]')).toHaveAttribute('data-to', fig.ladders[0].total!.to.toFixed(3))
  await expect(figure).toContainText('Aneinandergesetzt enden die Pfeile')
  await figure.getByRole('button', { name: 'Typischen Fehler zeigen' }).click()
  await expect(figure.getByTestId('ladder-mistake')).toHaveAttribute('data-rule', 'log-zus-summe')
  await expect(figure.locator('[data-row="wrong"] [data-arrow]')).toHaveCount(1)
  await expectCleanPage(page, 'Hochzahlen-Leiter')
  expect(errors).toEqual([])
})

test('Bild „Hochzahlen-Leiter“: frei nach „Richtig!“, auf der Lernkarte ohne Bewegung gleich am Ende', async ({ page }) => {
  const errors = collectErrors(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const seed = level1Seed((t) => t.family === 'werte' && ladderFigure(t) !== null)
  const task = buildLogTaskFrom(1, seed)
  await page.goto(`./#/frei/logarithmen/logarithmengesetze.1-${seed}`)
  await expect(page.locator('math-field[data-ready]')).toBeVisible()
  await enter(page, tLatex(task.solution.result))
  await expect(feedback(page)).toContainText('Richtig!')
  await expect(feedback(page).getByTestId('exponent-ladder')).toBeVisible()
  await expectCleanPage(page, 'frei')

  await page.goto('./#/karten/brueche/log-zahl')
  const figure = page.getByTestId('exponent-ladder').first()
  await expect(figure).toBeVisible()
  await figure.getByRole('button', { name: 'Abzählen' }).click()
  await expect(figure).toHaveAttribute('data-state', 'done')
  await figure.getByRole('button', { name: 'Typischen Fehler zeigen' }).click()
  await expect(figure.getByTestId('ladder-mistake')).toHaveAttribute('data-rule', ladderFigure(buildLogTaskFrom(1, 2, 'werte'))!.mistake!.rule)
  await expectCleanPage(page, 'Lernkarte')
  expect(errors).toEqual([])
})
