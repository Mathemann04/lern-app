import { type Page, expect, test } from '@playwright/test'
import { fractionTaskBlocks } from '../src/engine/tasks/fractionBlocks.ts'
import { generateFractionTask } from '../src/engine/tasks/fractionTerms.ts'
import { type Level, parseTaskNumber } from '../src/engine/tasks/taskNumber.ts'

// Terme umformen mit Bausteinen (M13 Schritt 5c-1), seit M14 Schritt 5a Bruchrechnung (Potenzen, Wurzeln und Logarithmen in eigenen
// Themen, e2e/gliederung.spec.ts): neue Namen, Bausteine in Gruppen, Stufen wie bisher, gesperrter Knopf
// mit Hinweis und „Stufe 4 wählen“, Aufgaben nur aus angekreuzten Bausteinen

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
const box = (page: Page, title: string) => blocks(page).getByRole('checkbox', { name: title, exact: true })
const start = (page: Page) => page.getByRole('link', { name: /geführt üben ·/ })
const blockedStart = (page: Page) => page.getByRole('button', { name: /geführt üben ·/ })
const example = (page: Page) => page.getByTestId('example')
const answers = (page: Page) => page.getByRole('group', { name: 'Antworten' }).getByRole('button')
const correctFeedback = (page: Page) => page.getByText('Richtig!', { exact: true })
const wrongFeedback = (page: Page) => page.getByText('Nicht ganz. Versuch es noch einmal.')

// Bausteine der Aufgabe aus der Adresse („#/ueben/brueche/4-4711“), gerechnet wie in der App
function blocksOfUrl(url: string): string[] {
  const ref = parseTaskNumber(/(\d-\d+)$/.exec(url)![1])!
  return fractionTaskBlocks(generateFractionTask({ level: ref.level as Level, seed: ref.seed }))
}

async function solveWholeTask(page: Page) {
  for (let step = 0; step < 20; step++) {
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

test('Neue Namen: Gebiete „Algebra“ und „Lineare Algebra und analytische Geometrie“, Themen „Bruchrechnung“ und „Gleichungen“', async ({ page }) => {
  // alte Adressen der Gebiete gehen weiter, mit den neuen Namen; seit M14 Schritt 1 stehen die Tätigkeiten auf der Seite des Gebiets
  await page.goto('./#/gebiet/grundlagen')
  await expect(page.getByRole('heading', { name: 'Algebra', level: 1 })).toBeVisible()
  await expect(page.getByRole('link', { name: /^Bruchrechnung/ })).toHaveAttribute('href', '#/thema/brueche')
  await expect(page.getByRole('link', { name: /^Gleichungen/ })).toHaveAttribute('href', '#/thema/umstellen')
  await page.goto('./#/gebiet/lineare-algebra')
  await expect(page.getByRole('heading', { name: 'Lineare Algebra und analytische Geometrie', level: 1 })).toBeVisible()
  await expectCleanPage(page, 'Gebiet')
  // Lernkarten-Ordner: „Terme umformen“ bis M14-7 gemeinsam für Bruchrechnung, Potenzen und Wurzeln, Logarithmen
  await page.goto('./#/karten')
  await expect(page.getByRole('link', { name: /^Terme umformen/ })).toHaveAttribute('href', '#/karten/brueche')
  await expect(page.getByRole('link', { name: /^Gleichungen/ })).toHaveAttribute('href', '#/karten/umstellen')
})

test('Seite „Bruchrechnung“: Bausteine in Gruppen, alle angekreuzt, Stufen wie bisher', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/thema/brueche')
  await expect(page.getByRole('heading', { name: 'Bruchrechnung', level: 1 })).toBeVisible()
  await expect(blocks(page).getByRole('heading', { level: 3 })).toHaveText(['Zahlen', 'Terme', 'Funktionen', 'Aus späteren Kapiteln'])
  // 15 Bausteine aus Schritt 5c-1; seit M14 Schritt 5a Brüche mit Wurzeln, e und ln bei Potenzen und Wurzeln bzw. Logarithmen
  await expect(blocks(page).getByRole('checkbox')).toHaveCount(13)
  for (const title of ['Zahlenbrüche', 'Bruchterme zerlegen', 'Doppelbrüche', 'Partialbruchzerlegung', 'Brüche mit komplexen Zahlen']) await expect(box(page, title)).toBeChecked()
  await expect(box(page, 'Brüche mit Wurzeln')).toHaveCount(0)
  // in Stufe 1 nur Zahlenbrüche (auch als Doppelbruch), die übrigen erst später
  await expect(page.getByRole('radio', { name: /^Stufe 1: Zahlenbrüche/ })).toBeChecked()
  await expect(blocks(page).getByText('erst ab Stufe 5')).toHaveCount(7)
  await expect(blocks(page).getByText('erst ab Stufe 4')).toHaveCount(2)
  await expect(start(page)).toHaveText('Stufe 1 geführt üben · alle Bausteine')
  await expect(example(page).locator('.katex').first()).toBeVisible()
  await expectCleanPage(page, 'Tätigkeit')
  expect(errors).toEqual([])
})

test('„nur Bruchterme zerlegen“: in Stufe 1 gesperrt, mit „Stufe 4 wählen“ spielbar; jede Aufgabe hat nur diesen Baustein', async ({ page }) => {
  test.setTimeout(90_000)
  const errors = collectErrors(page)
  await page.goto('./#/thema/brueche')
  await page.getByText('Auswahl-Antworten').click()
  await blocks(page).getByRole('button', { name: 'Nur Bruchterme zerlegen' }).click()
  await expect(box(page, 'Bruchterme zerlegen')).toBeChecked()
  await expect(box(page, 'Bruchterme mit Summen')).not.toBeChecked()
  await expect(blockedStart(page)).toBeDisabled()
  await expect(page.getByTestId('blocked')).toContainText('Zu deiner Auswahl gibt es in Stufe 1 keine Aufgaben. In Stufe 4 und Stufe 5 gibt es welche.')
  await page.getByRole('button', { name: 'Stufe 4 wählen' }).click()
  await expect(start(page)).toHaveText('Stufe 4 geführt üben · 1 Baustein')
  await expect(example(page).locator('.katex').first()).toBeVisible()
  await expectCleanPage(page, 'nur Zerlegen')

  await start(page).click()
  await expect(page).toHaveURL(/#\/ueben\/brueche\/4-\d+$/)
  expect(blocksOfUrl(page.url()), page.url()).toEqual(['zerlegen'])
  await solveWholeTask(page)
  await page.getByRole('link', { name: 'Nächste Aufgabe' }).click()
  await expect(page).toHaveURL(/#\/ueben\/brueche\/4-\d+$/)
  expect(blocksOfUrl(page.url()), page.url()).toEqual(['zerlegen'])
  expect(errors).toEqual([])
})

// seit M14 Schritt 5a dürfen die Gäste aus späteren Themen (Hyperbelfunktionen bis M14-5b) Brüche mit Wurzeln, e und ln dabeihaben
test('Funktionen in Stufe 5: nur angekreuzte Bausteine, auch beim Beispiel; Hyperbelfunktionen mit e und ln als Handwerkszeug', async ({ page }) => {
  await page.goto('./#/thema/brueche')
  await blocks(page).getByRole('button', { name: 'Nur Hyperbelfunktionen' }).click()
  await box(page, 'Partialbruchzerlegung').check()
  await page.getByRole('button', { name: 'Stufe 5 wählen' }).click()
  await expect(start(page)).toHaveText('Stufe 5 geführt üben · 2 Bausteine')
  await expect(example(page).locator('.katex').first()).toBeVisible()
  for (let i = 0; i < 3; i++) {
    await page.goto('./#/thema/brueche')
    await start(page).click()
    await expect(page).toHaveURL(/#\/ueben\/brueche\/5-\d+$/)
    const found = blocksOfUrl(page.url())
    expect(found.some((block) => block === 'hyperbel' || block === 'partialbruch'), page.url()).toBe(true)
    for (const block of found) expect(['hyperbel', 'partialbruch', 'wurzeln', 'expln'], page.url()).toContain(block)
  }
})
