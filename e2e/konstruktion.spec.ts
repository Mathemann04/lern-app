import { type Page, expect, test } from '@playwright/test'
import { konCourseEngine } from '../src/engine/kon/engine.ts'

// Konstruktion 1 (M15 Schritt 1a): Fach mit fünf Gebieten (kommende Themen blass), Gebiet „Urformen“ mit Zwischenüberschriften, Thema
// „Form- und Gießverfahren“, Bilder ordnen durch Antippen, im Bild antippen, Verfahren wählen, Ablauf zum Durchblättern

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

const COURSE = 'kon-giessverfahren'
const engine = konCourseEngine(COURSE)
// erste Nummer einer Stufe, deren Aufgabe mit diesem Schritt beginnt
function seedWith(level: 1 | 2 | 3, stepId: string): number {
  for (let seed = 10000; seed < 12000; seed++) if (engine.planGuidedTask({ level, seed }).steps[0].id === stepId) return seed
  throw new Error(`Keine Aufgabe ${stepId} in Stufe ${level}`)
}
const taskOf = (level: 1 | 2 | 3, seed: number) => engine.planGuidedTask({ level, seed })
const answers = (page: Page) => page.getByRole('group', { name: 'Antworten' }).getByRole('button')
const correctFeedback = (page: Page) => page.getByText('Richtig!', { exact: true })
const next = (page: Page) => page.getByRole('button', { name: /^(Weiter|Ergebnis ansehen)$/ })
// Antwort eines Schritts: nach dem Text, bei Bildern nach ihrer Beschreibung
const choose = async (page: Page, content: string) => answers(page).filter({ hasText: content }).or(page.getByRole('group', { name: 'Antworten' }).getByRole('button', { name: content, exact: true })).first().click()

test('Konstruktion: Start → Fach → Gebiet mit Zwischenüberschriften → Thema', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./')
  await page.getByRole('link', { name: /^Konstruktion 1/ }).click()
  await expect(page).toHaveURL(/#\/fach\/konstruktion$/)
  await expect(page.getByRole('heading', { name: 'Konstruktion 1', level: 1 })).toBeVisible()
  // seit „Biegen“ (Schritt 5) hat jedes Gebiet ein spielbares Thema
  await expect(page.getByTestId('area-soon')).toHaveCount(0)
  await expect(page.getByRole('link', { name: /^Umformen/ })).toHaveAttribute('href', '#/gebiet/kon-umformen')
  // Fügen ist seit „Montagegerecht gestalten“ (Schritt 3a) offen, Trennen seit „Gestaltung spanend gefertigter Teile“ (3b)
  await expect(page.getByRole('link', { name: /^Trennen/ })).toHaveAttribute('href', '#/gebiet/kon-trennen')
  await expect(page.getByRole('link', { name: /^Fügen/ })).toHaveAttribute('href', '#/gebiet/kon-fuegen')
  await expect(page.getByRole('link', { name: /^Themen mischen/ })).toHaveAttribute('href', '#/mischen/konstruktion')
  await expectCleanPage(page, 'Fach')

  await page.getByRole('link', { name: /^Urformen/ }).click()
  await expect(page).toHaveURL(/#\/gebiet\/kon-urformen$/)
  await expect(page.getByRole('heading', { level: 3 })).toHaveText(['Gießen', 'Pulvermetallurgie', 'Additive Fertigung'])
  const casting = page.getByRole('region', { name: 'Gießen' })
  await expect(casting.getByRole('listitem')).toHaveCount(4)
  await expect(casting.getByRole('link', { name: /^Form- und Gießverfahren/ })).toContainText('Buch 2.1 und 2.5')
  await expectCleanPage(page, 'Gebiet')

  await casting.getByRole('link', { name: /^Form- und Gießverfahren/ }).click()
  await expect(page).toHaveURL(/#\/thema\/kon-giessverfahren$/)
  for (const name of ['Grundbegriffe, Form und Kern', 'Verlorene Formen', 'Verlorene Modelle', 'Dauerformen', 'Verfahren wählen']) await expect(page.getByRole('checkbox', { name, exact: true })).toBeChecked()
  await expectCleanPage(page, 'Thema')
  await page.getByRole('link', { name: 'Grundlagen geführt üben' }).click()
  await expect(page).toHaveURL(/#\/ueben\/kon-giessverfahren\/1-\d+$/)
  await expect(page.locator('#question')).toBeVisible()
  await expectCleanPage(page, 'Aufgabe')
  expect(errors).toEqual([])
})

test('Bilder ordnen: antippen, zurücknehmen, prüfen, richtige Reihenfolge und Ablauf zum Durchblättern', async ({ page }) => {
  const errors = collectErrors(page)
  const seed = seedWith(1, 'sandbilder')
  const order = taskOf(1, seed).steps[0].order!
  await page.goto(`./#/ueben/${COURSE}/1-${seed}`)
  const board = page.getByTestId('picture-order')
  const item = (id: string) => board.locator(`button[data-item="${id}"]`)
  await expect(board.locator('button[data-item]')).toHaveCount(5)
  const check = board.getByRole('button', { name: 'Prüfen' })
  await expect(check).toBeDisabled()
  const ids = order.items.map((i) => i.id)

  // antippen gibt die Nummer, noch einmal antippen nimmt sie zurück, die folgenden rücken auf
  await item(ids[1]).click()
  await item(ids[0]).click()
  await expect(item(ids[0]).getByTestId('order-number')).toHaveText('2')
  await item(ids[1]).click()
  await expect(item(ids[1]).getByTestId('order-number')).toHaveCount(0)
  await expect(item(ids[0]).getByTestId('order-number')).toHaveText('1')
  await expect(board.getByText('Noch 4 Bilder')).toBeVisible()
  for (const id of ids.slice(1)) await item(id).click()
  await expect(board.getByText('Alle Bilder haben eine Nummer.')).toBeVisible()
  await expectCleanPage(page, 'Bilder ordnen')
  await check.click()
  await expect(correctFeedback(page)).toBeVisible()
  await expect(board.locator('[data-verdict="right"]')).toHaveCount(5)
  await next(page).click()
  await expect(page.getByRole('heading', { name: 'Geschafft!' })).toBeVisible()

  // Ergebnis: alle elf Bilder zum Durchblättern
  const flow = page.getByTestId('sand-flow')
  await expect(flow.getByText('Bild 1 von 11')).toBeVisible()
  await expect(flow.getByRole('button', { name: 'Zurück' })).toBeDisabled()
  for (let n = 2; n <= 11; n++) {
    await flow.getByRole('button', { name: 'Weiter' }).click()
    await expect(flow.getByText(`Bild ${n} von 11`)).toBeVisible()
  }
  await expect(flow.getByRole('button', { name: 'Weiter' })).toBeDisabled()
  await expectCleanPage(page, 'Ergebnis')
  expect(errors).toEqual([])
})

test('Bilder ordnen falsch herum: jedes Bild sagt seinen Platz, der Denkfehler wird erklärt', async ({ page }) => {
  const seed = seedWith(2, 'sandbilder')
  const items = taskOf(2, seed).steps[0].order!.items
  await page.goto(`./#/ueben/${COURSE}/2-${seed}`)
  const board = page.getByTestId('picture-order')
  // ohne Unterschrift: Der Text der Schritte steht erst nach dem Prüfen da
  await expect(board.getByText(items[0].content, { exact: true })).toHaveCount(0)
  for (const { id } of [...items].reverse()) await board.locator(`button[data-item="${id}"]`).click()
  await board.getByRole('button', { name: 'Prüfen' }).click()
  await expect(page.getByText('Oben stehen die Bilder jetzt in der richtigen Reihenfolge.')).toBeVisible()
  await expect(board.getByText(items[0].content, { exact: true })).toBeVisible()
  await expect(board.locator('[data-item]').first()).toHaveAttribute('data-item', items[0].id)
  await expect(board.locator('[data-item]').first()).toContainText(`gehört an Stelle 1, deine Nummer: ${items.length}`)
  await expect(page.getByText('Ablauf des Sandgusses vertauscht')).toBeVisible()
  await page.getByRole('button', { name: 'Warum ist das falsch?' }).click()
  await expectCleanPage(page, 'Rückmeldung')
})

test('Sandform: Stelle im Bild antippen, dann den Namen wählen', async ({ page }) => {
  const errors = collectErrors(page)
  const seed = seedWith(2, 'form-tippen')
  const [spot, name] = taskOf(2, seed).steps
  await page.goto(`./#/ueben/${COURSE}/2-${seed}`)
  const figure = page.getByTestId('kon-figure')
  await expect(figure.locator('[data-spot]')).toHaveCount(6)
  // erst eine falsche Stelle, dann die richtige, beide direkt im Bild
  const wrong = spot.choices.find((c) => !c.correct)!
  const right = spot.choices.find((c) => c.correct)!
  const mark = (n: string) => figure.locator(`[data-spot="${n}"]`)
  await mark(wrong.spot!).click()
  await expect(mark(wrong.spot!)).toHaveAttribute('data-state', 'wrong')
  await mark(right.spot!).click()
  await expect(mark(right.spot!)).toHaveAttribute('data-state', 'found')
  await next(page).click()
  await choose(page, name.choices.find((c) => c.correct)!.content)
  await expect(correctFeedback(page)).toBeVisible()
  await next(page).click()
  await expect(page.getByRole('heading', { name: 'Geschafft!' })).toBeVisible()
  // Ergebnis: Teil hervorgehoben und benannt
  await expect(page.getByTestId('kon-figure')).toContainText(name.choices.find((c) => c.correct)!.content)
  await expectCleanPage(page, 'Sandform')
  expect(errors).toEqual([])
})

test('Verfahren wählen: Fall steht im Kasten, Ausschluss und geänderte Bedingung', async ({ page }) => {
  const errors = collectErrors(page)
  const seed = seedWith(3, 'wahl')
  const task = taskOf(3, seed)
  await page.goto(`./#/ueben/${COURSE}/3-${seed}`)
  await expect(page.getByTestId('situation')).toBeVisible()
  await choose(page, task.steps[0].choices.find((c) => !c.correct)!.content)
  await page.getByRole('button', { name: 'Warum ist das falsch?' }).click()
  await expectCleanPage(page, 'Verfahren wählen, falsch')
  for (const step of task.steps) {
    await expect(page.locator('#question')).toHaveText(step.question)
    await expect(page.getByTestId('situation')).toBeVisible()
    await choose(page, step.choices.find((c) => c.correct)!.content)
    await expect(correctFeedback(page)).toBeVisible()
    await next(page).click()
  }
  await expect(page.getByRole('heading', { name: 'Geschafft!' })).toBeVisible()
  await expectCleanPage(page, 'Verfahren wählen, Ergebnis')
  expect(errors).toEqual([])
})

test('Bilder in allen Aufgabenarten und auf den Lernkarten ohne Fehler, gezielt üben von der Karte', async ({ page }) => {
  const errors = collectErrors(page)
  for (const [level, step] of [[1, 'bild-erkennen'], [2, 'bild-waehlen'], [1, 'naechstes'], [2, 'naechstes'], [2, 'kerne-namen'], [1, 'form-beschriften'], [2, 'vergleich'], [1, 'einteilen'], [3, 'sandbilder']] as const) {
    await page.goto(`./#/ueben/${COURSE}/${level}-${seedWith(level, step)}`)
    await expect(page.locator('#question')).toBeVisible()
    await expectCleanPage(page, `${step}, Stufe ${level}`)
  }
  await page.goto(`./#/karten/${COURSE}`)
  await page.getByRole('link', { name: /^Druckgießen/ }).click()
  await expect(page.getByTestId('kon-figure')).toHaveCount(2)
  await expectCleanPage(page, 'Lernkarte')
  await page.getByRole('link', { name: 'Gezielt üben' }).first().click()
  await expect(page).toHaveURL(/#\/ueben\/kon-giessverfahren\/\d-\d+\?fokus=kon-mis-/)
  await expect(page.locator('#question')).toBeVisible()
  expect(errors).toEqual([])
})
