import { type Page, expect, test } from '@playwright/test'
import { PHYS_CALCS } from '../src/engine/phys/engine.ts'
import type { Level } from '../src/engine/tasks/taskNumber.ts'

// Physik 1 (M10 Schritt 1a-1 und 1a-2): Seite des Fachs nach Teilen der Vorlesung (kommende Tätigkeiten blass), Tätigkeit
// „Einheiten und Messwerte“ mit den Bausteinen „Einheiten umrechnen“, „Vorsätze und Zehnerpotenzen“, „Einheiten prüfen“ und
// „Temperatur“ in drei benannten Stufen, Aufgaben geführt mit den Bildern „Einheiten kürzen“ und „drei Skalen“, Lernkarten
// mit Beispiel

// erste Aufgabennummer einer Rechenart (die Engine aus src/ rechnet sie aus; neue Rechenarten verschieben die Nummern)
function seedOf(kind: string, level: Level): string {
  for (let seed = 10001; seed < 12000; seed++) if (PHYS_CALCS.generatorOf('phys-einheiten', { level, seed })?.kind === kind) return `${level}-${seed}`
  throw new Error(`Keine Aufgabe ${kind} in Stufe ${level}`)
}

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

// Alle Schritte lösen: Antworten durchprobieren, bis eine richtig ist; ist die Kette fertig, „Einheiten kürzen“ drücken
async function solveWholeTask(page: Page) {
  for (let step = 0; step < 10; step++) {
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
    const cut = page.getByRole('button', { name: 'Einheiten kürzen' })
    if (await cut.isVisible()) {
      await cut.click()
      await expect(page.getByTestId('unit-chain')).toHaveAttribute('data-struck', 'true')
    }
    await page.getByRole('button', { name: /^(Weiter|Ergebnis ansehen)$/ }).click()
  }
  await expect(page.getByRole('heading', { name: 'Geschafft!' })).toBeVisible()
}

test('Fach „Physik 1“: Tätigkeiten nach Teilen der Vorlesung, kommende blass mit „kommt noch“', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./')
  await page.getByRole('link', { name: /^Physik 1/ }).click()
  await expect(page).toHaveURL(/#\/fach\/physik$/)
  await expect(page.getByRole('heading', { name: 'Physik 1', level: 1 })).toBeVisible()
  await expect(page.getByRole('heading', { level: 3 })).toHaveText(['Grundlagen', 'Kinematik', 'Dynamik', 'Schwingungen'])
  await expect(page.getByRole('link', { name: /^Einheiten und Messwerte/ })).toHaveAttribute('href', '#/thema/phys-einheiten')
  // neun Tätigkeiten kommen noch (ohne Link)
  await expect(page.getByText('kommt noch', { exact: true })).toHaveCount(9)
  await expect(page.getByRole('link', { name: /^Bewegungen/ })).toHaveCount(0)
  await expect(page.getByText(/^Demnächst/)).toHaveCount(0)
  await expectCleanPage(page, 'Physik 1')
  expect(errors).toEqual([])
})

test('Tätigkeit „Einheiten und Messwerte“: vier Bausteine, drei Stufen mit Namen, Beispiel, frei kommt noch', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/thema/phys-einheiten')
  await expect(page.getByRole('heading', { name: 'Einheiten und Messwerte', level: 1 })).toBeVisible()
  for (const name of ['Einheiten umrechnen', 'Vorsätze und Zehnerpotenzen', 'Einheiten prüfen', 'Temperatur']) await expect(page.getByRole('checkbox', { name, exact: true })).toBeChecked()
  await expect(page.getByText('Wie schwer?')).toBeVisible()
  const levels = page.getByRole('radio', { name: /^(Grundlagen|Vertiefung|Klausurniveau):/ })
  await expect(levels).toHaveCount(3)
  for (const i of [0, 1, 2]) await expect(levels.nth(i)).toBeEnabled()
  // Beispiel aus der Auswahl, zufällig gezogen: eine Rechnung mit Formel oder eine Wissensfrage, die nicht immer eine Formel
  // hat (z. B. „Welche Zehnerpotenz gehört zu welchem Vorsatz?“); vorher wartete der Test auf eine Formel und scheiterte
  // bei einer solchen Frage
  const example = page.getByTestId('example')
  await expect(example).not.toContainText('Wird geladen')
  await expect(example.locator('.text-pretty')).not.toBeEmpty()
  await expect(page.getByText('kommt bald')).toBeVisible()
  await expectCleanPage(page, 'Tätigkeit Einheiten')
  // nur Vorsätze: Knopf zum Üben nennt einen Baustein
  await page.getByRole('button', { name: 'Nur Vorsätze und Zehnerpotenzen', exact: true }).click()
  await expect(page.getByRole('link', { name: /geführt üben · 1 Baustein$/ })).toBeVisible()
  await page.getByRole('button', { name: 'Alle', exact: true }).click()
  expect(errors).toEqual([])
})

test('Umrechnen: Lücke in der Kette, nach der Antwort „Einheiten kürzen“, Ergebnis erst nach der letzten Antwort', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/ueben/phys-einheiten/1-10003')
  const chain = page.getByTestId('unit-chain')
  await expect(chain).toBeVisible()
  await expect(page.getByTestId('chain-gap')).toHaveCount(1)
  await expect(chain).toHaveAttribute('data-struck', 'false')
  await expectCleanPage(page, 'Faktor')
  // falsche Antwort: „Warum ist das falsch?“ mit eigenem Text
  const count = await answers(page).count()
  let sawWrong = false
  for (let i = 0; i < count; i++) {
    await answers(page).nth(i).click()
    await correctFeedback(page).or(wrongFeedback(page)).waitFor()
    if (await wrongFeedback(page).isVisible()) sawWrong = true
    if (await correctFeedback(page).isVisible()) break
  }
  if (sawWrong) await expect(page.getByText(/Faktor|Stunde|Einheit|Sekunden|60/).first()).toBeVisible()
  await expect(page.getByTestId('chain-gap')).toHaveCount(0)
  await page.getByRole('button', { name: 'Einheiten kürzen' }).click()
  await expect(chain).toHaveAttribute('data-struck', 'true')
  await expect(page.getByTestId('chain-result')).toHaveCount(0)
  await page.getByRole('button', { name: /^(Weiter|Ergebnis ansehen)$/ }).click()
  // Ergebnis-Schritt: gekürzt, das Ergebnis der Kette steht erst nach der Antwort da
  await expect(page.getByTestId('unit-chain')).toHaveAttribute('data-struck', 'true')
  await expect(page.getByTestId('chain-result')).toHaveCount(0)
  await solveWholeTask(page)
  await expectCleanPage(page, 'Umrechnen fertig')
  expect(errors).toEqual([])
})

test('Aufgaben aller drei Stufen lassen sich lösen (Umrechnen und Vorsätze)', async ({ page }) => {
  test.setTimeout(120_000)
  const errors = collectErrors(page)
  for (const level of [1, 2, 3]) {
    for (const seed of [10001, 10002, 10004, 10005]) {
      await page.goto(`./#/ueben/phys-einheiten/${level}-${seed}`)
      await expect(page.locator('#question')).toBeVisible()
      await expectCleanPage(page, `${level}-${seed}`)
      await solveWholeTask(page)
      await expectCleanPage(page, `${level}-${seed} fertig`)
    }
  }
  expect(errors).toEqual([])
})

test('Temperatur: Bild „drei Skalen“ mit Fragezeichen auf der gefragten Skala, nach der Antwort der Wert', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto(`./#/ueben/phys-einheiten/${seedOf('temp-kelvin', 1)}`)
  const figure = page.getByTestId('thermo-scales')
  await expect(figure).toBeVisible()
  await expect(figure).toHaveAttribute('data-solved', 'false')
  await expect(figure.locator('[data-label="?"]')).toHaveCount(1)
  await expectCleanPage(page, 'Temperatur')
  const count = await answers(page).count()
  for (let i = 0; i < count; i++) {
    await answers(page).nth(i).click()
    await correctFeedback(page).or(wrongFeedback(page)).waitFor()
    if (await correctFeedback(page).isVisible()) break
  }
  await expect(figure).toHaveAttribute('data-solved', 'true')
  await expect(figure.locator('[data-label="?"]')).toHaveCount(0)
  // Klausurniveau: Fahrenheit und Kelvin über Celsius, drei Schritte; nach dem Ansatz bleibt das Fragezeichen
  await page.goto(`./#/ueben/phys-einheiten/${seedOf('temp-kette', 3)}`)
  await expect(page.getByTestId('thermo-scales')).toBeVisible()
  await solveWholeTask(page)
  await expectCleanPage(page, 'Temperatur Klausurniveau')
  expect(errors).toEqual([])
})

test('Einheiten prüfen: Einheit einer Formel und „Welche Formel kann stimmen?“ lassen sich lösen', async ({ page }) => {
  test.setTimeout(90_000)
  const errors = collectErrors(page)
  for (const [kind, level] of [
    ['einheit-formel', 2],
    ['einheit-basis', 3],
    ['formel-pruefen', 3],
  ] as const) {
    await page.goto(`./#/ueben/phys-einheiten/${seedOf(kind, level)}`)
    await expect(page.locator('#question')).toBeVisible()
    await expectCleanPage(page, kind)
    await solveWholeTask(page)
    await expectCleanPage(page, `${kind} fertig`)
  }
  expect(errors).toEqual([])
})

test('Lernkarte „Temperatur“ zeigt die drei Skalen mit allen Werten', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/karten/phys-einheiten/phys-temperatur')
  await expect(page.getByRole('heading', { name: /Kelvin und Grad Celsius/ })).toBeVisible()
  const figure = page.getByTestId('thermo-scales').first()
  await expect(figure).toBeVisible()
  await expect(figure.locator('[data-label="?"]')).toHaveCount(0)
  await expectCleanPage(page, 'Karte Temperatur')
  expect(errors).toEqual([])
})

test('Lernkarte „Einheiten umrechnen“ zeigt ein Beispiel mit gekürzter Kette', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/karten/phys-einheiten/phys-umrechnen')
  await expect(page.getByRole('heading', { name: /Einheiten umrechnen/ })).toBeVisible()
  await expect(page.getByTestId('unit-chain')).toHaveAttribute('data-struck', 'true')
  await expectCleanPage(page, 'Karte Umrechnen')
  expect(errors).toEqual([])
})
