import { type Page, expect, test } from '@playwright/test'
import { konCourseEngine } from '../src/engine/kon/engine.ts'

// Konstruktion 1 (M15 Schritt 1b): „Produktion und Verfahrenswahl“ mit der Treppe zum Zusammenschieben und „Gusswerkstoffe und
// Gießbarkeit“ mit dem Film vom Erstarren. Eigene Datei, damit die Tests neben konstruktion.spec.ts laufen.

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

const PRODUKTION = 'kon-produktion'
const GUSS = 'kon-gusswerkstoffe'
type Level = 1 | 2 | 3
const engines = { [PRODUKTION]: konCourseEngine(PRODUKTION), [GUSS]: konCourseEngine(GUSS) }
// erste Nummer einer Stufe, deren Aufgabe mit diesem Schritt beginnt
function seedWith(course: keyof typeof engines, level: Level, stepId: string): number {
  for (let seed = 10000; seed < 12000; seed++) if (engines[course].planGuidedTask({ level, seed }).steps[0].id === stepId) return seed
  throw new Error(`Keine Aufgabe ${stepId} in Stufe ${level}`)
}
const taskOf = (course: keyof typeof engines, level: Level, seed: number) => engines[course].planGuidedTask({ level, seed })
const answers = (page: Page) => page.getByRole('group', { name: 'Antworten' }).getByRole('button')
const correctFeedback = (page: Page) => page.getByText('Richtig!', { exact: true })
const next = (page: Page) => page.getByRole('button', { name: /^(Weiter|Ergebnis ansehen)$/ })

test('Produktion: Gebiet „Einteilung und Grundlagen“, Durchlaufzeit rechnen, Treppe zusammenschieben', async ({ page }) => {
  const errors = collectErrors(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./#/fach/konstruktion')
  await page.getByRole('link', { name: /^Einteilung und Grundlagen/ }).click()
  await page.getByRole('link', { name: /^Produktion und Verfahrenswahl/ }).click()
  for (const name of ['Wert und Durchlaufzeit', 'Anlässe und Ablauf der Auswahl', 'Zeit, Kosten und Qualität']) await expect(page.getByRole('checkbox', { name, exact: true })).toBeChecked()
  await expectCleanPage(page, 'Thema')

  const seed = seedWith(PRODUKTION, 3, 'durchlaufzeit')
  await page.goto(`./#/ueben/${PRODUKTION}/3-${seed}`)
  for (const step of taskOf(PRODUKTION, 3, seed).steps) {
    await expect(page.locator('#question')).toHaveText(step.question)
    await answers(page).nth(step.choices.findIndex((c) => c.correct)).click()
    await expect(correctFeedback(page)).toBeVisible()
    await expectCleanPage(page, step.id)
    await next(page).click()
  }
  await expect(page.getByRole('heading', { name: 'Geschafft!' })).toBeVisible()

  // Die Treppe: Pausen kürzen verkürzt die Durchlaufzeit, der Wert am Ende bleibt
  const stairs = page.getByTestId('value-stairs')
  const read = async (key: string) => Number(await stairs.getAttribute(`data-${key}`))
  const [lead, end] = [await read('lead'), await read('end')]
  await expect(stairs.getByTestId('stairs-before')).toHaveCount(0)
  await stairs.getByRole('button', { name: 'Treppe zusammenschieben' }).click()
  await expect(stairs).toHaveAttribute('data-idle', '20')
  await expect(stairs.getByTestId('stairs-before')).toBeVisible()
  await expect(stairs.getByTestId('stairs-readout')).toContainText('wie vorher')
  const pushed = await read('lead')
  expect(pushed).toBeLessThan(lead)
  expect(await read('end')).toBe(end)
  await stairs.getByRole('button', { name: 'Treppe auseinanderziehen' }).click()
  await expect(stairs).toHaveAttribute('data-lead', String(lead))
  // eine doppelt so schnelle Maschine bringt weniger als kurze Pausen
  await stairs.getByTestId('stairs-work').fill('50')
  await expect(stairs).toHaveAttribute('data-work', '50')
  expect(await read('lead')).toBeGreaterThan(pushed)
  expect(await read('end')).toBe(end)
  await expectCleanPage(page, 'Treppe')
  expect(errors).toEqual([])
})

test('Produktion: Die Treppe rückt als Bewegung zusammen und lässt sich anhalten', async ({ page }) => {
  await page.goto(`./#/karten/${PRODUKTION}`)
  await page.getByRole('link', { name: /^Durchlaufzeit verkürzen/ }).click()
  const stairs = page.getByTestId('value-stairs')
  await expect(stairs).toHaveAttribute('data-running', 'false')
  await expect(stairs).toHaveAttribute('data-idle', '100')
  await stairs.getByRole('button', { name: 'Treppe zusammenschieben' }).click()
  await expect(stairs).toHaveAttribute('data-idle', '20')
  await expect(stairs).toHaveAttribute('data-running', 'false')
})

test('Produktion: Stellen im Bild benennen, Skizze wählen, Tabelle lesen', async ({ page }) => {
  const errors = collectErrors(page)
  const seed = seedWith(PRODUKTION, 1, 'treppe-beschriften')
  const { rows, targets } = taskOf(PRODUKTION, 1, seed).steps[0].match!
  await page.goto(`./#/ueben/${PRODUKTION}/1-${seed}`)
  for (const [i, row] of rows.entries()) {
    await page.getByRole('list', { name: 'Beschriftung' }).getByRole('button').nth(i).click()
    await page.getByTestId('label-picker').getByRole('button').nth(targets.findIndex((t) => t.id === row.answer)).click()
  }
  await page.getByRole('button', { name: 'Prüfen' }).click()
  await expect(correctFeedback(page)).toBeVisible()
  await expectCleanPage(page, 'Beschriften')

  const sketch = seedWith(PRODUKTION, 2, 'skizze')
  const step = taskOf(PRODUKTION, 2, sketch).steps[0]
  await page.goto(`./#/ueben/${PRODUKTION}/2-${sketch}`)
  await expect(answers(page).getByTestId('value-sketch')).toHaveCount(4)
  await answers(page).nth(step.choices.findIndex((c) => !c.correct)).click()
  await page.getByRole('button', { name: 'Warum ist das falsch?' }).click()
  await expectCleanPage(page, 'Skizze')

  await page.goto(`./#/ueben/${PRODUKTION}/3-${seedWith(PRODUKTION, 3, 'ausschliessen')}`)
  await expect(page.getByTestId('options-table').getByRole('row')).toHaveCount(5)
  await expectCleanPage(page, 'Tabelle')
  expect(errors).toEqual([])
})

test('Gusswerkstoffe: Stelle mit Lunker im Bild antippen, danach das Erstarren als Film', async ({ page }) => {
  const errors = collectErrors(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const seed = seedWith(GUSS, 2, 'lunker-ort')
  const task = taskOf(GUSS, 2, seed)
  await page.goto(`./#/ueben/${GUSS}/2-${seed}`)
  const spot = task.steps[0].choices.find((c) => c.correct)!.spot!
  await page.getByTestId('kon-figure').locator(`[data-spot="${spot}"]`).first().click()
  await expect(correctFeedback(page)).toBeVisible()
  await next(page).click()
  await answers(page).nth(task.steps[1].choices.findIndex((c) => c.correct)).click()
  await expect(correctFeedback(page)).toBeVisible()
  await next(page).click()
  await expect(page.getByRole('heading', { name: 'Geschafft!' })).toBeVisible()

  const film = page.getByTestId('solidify')
  await expect(film.getByTestId('solidify-text')).toHaveText('Die Form ist voll, alles ist flüssig.')
  await film.getByTestId('solidify-slider').fill('50')
  await expect(film).toHaveAttribute('data-t', '0.5')
  await film.getByRole('button', { name: 'Erstarren lassen' }).click()
  await expect(film).toHaveAttribute('data-t', '1')
  await expect(film.getByTestId('solidify-text')).toContainText('Alles ist fest.')
  await expectCleanPage(page, 'Film')
  expect(errors).toEqual([])
})

test('Gusswerkstoffe: Bilder in allen Aufgabenarten und auf den Lernkarten ohne Fehler, gezielt üben von der Karte', async ({ page }) => {
  const errors = collectErrors(page)
  for (const [level, step, figure] of [[1, 'gefuege-erkennen', 'graphite'], [2, 'gefuege-waehlen', 'graphite'], [2, 'spirale-ursache', 'spiral'], [1, 'zuletzt', 'casting'], [1, 'phasen-bild', 'shrink'], [1, 'fehler-bild', 'defect'], [2, 'buchstabe', null], [3, 'massnahmen', null]] as const) {
    await page.goto(`./#/ueben/${GUSS}/${level}-${seedWith(GUSS, level, step)}`)
    await expect(page.locator('#question')).toBeVisible()
    if (figure) await expect(page.getByTestId(figure).first()).toBeVisible()
    await expectCleanPage(page, `${step}, Stufe ${level}`)
  }
  await page.goto(`./#/karten/${GUSS}`)
  await page.getByRole('link', { name: /^Gussfehler erkennen/ }).click()
  await expect(page.getByTestId('defect')).toHaveCount(5)
  await expectCleanPage(page, 'Lernkarte')
  await page.getByRole('link', { name: 'Gezielt üben' }).first().click()
  await expect(page).toHaveURL(/#\/ueben\/kon-gusswerkstoffe\/\d-\d+\?fokus=kon-mis-gw-/)
  await expect(page.locator('#question')).toBeVisible()
  expect(errors).toEqual([])
})
