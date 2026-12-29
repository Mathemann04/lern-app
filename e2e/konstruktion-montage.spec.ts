import { type Page, expect, test } from '@playwright/test'
import { KON_CALCS, konCourseEngine } from '../src/engine/kon/engine.ts'
import { ratToNumber } from '../src/engine/rational.ts'

// Konstruktion 1 (M15 Schritt 3a): „Montagegerecht gestalten“ mit der Platte zum Anfassen (drehen, wenden, Bohrung versetzen), gefährliche
// Lage im Bild antippen, Lagen zuordnen, Bohrbild als Bild wählen, Baugruppe, frei mit Zahlen zum Eintippen.

const COURSE = 'kon-montage'
type Level = 1 | 2 | 3
const engine = konCourseEngine(COURSE)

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

// erste Aufgabe einer Art; form: Teil der Form
function taskOf(level: Level, kind: string, form = '') {
  for (let i = 0; i < 4000; i++) {
    const ref = { level, seed: 10000 + i }
    if (KON_CALCS.generatorOf(COURSE, ref)?.kind === kind && KON_CALCS.generatedCalc(COURSE, ref)!.form.includes(form)) return { seed: ref.seed, task: engine.planGuidedTask(ref) }
  }
  throw new Error(`Keine Aufgabe ${kind} in Stufe ${level}`)
}
const answers = (page: Page) => page.getByRole('group', { name: 'Antworten' }).getByRole('button')
const correctFeedback = (page: Page) => page.getByText('Richtig!', { exact: true })
const next = (page: Page) => page.getByRole('button', { name: /^(Weiter|Ergebnis ansehen)$/ })

test('Montage: Thema mit drei Bereichen, Platte sicher machen und im Ergebnis ausprobieren', async ({ page }) => {
  const errors = collectErrors(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./#/fach/konstruktion')
  await page.getByRole('link', { name: /^Fügen/ }).click()
  await page.getByRole('link', { name: /^Montagegerecht gestalten/ }).click()
  for (const name of ['Kosten und Bauweisen', 'Leicht fügen', 'Poka Yoke']) await expect(page.getByRole('checkbox', { name, exact: true })).toBeChecked()
  await expect(page.getByRole('radio', { name: /Frei/ })).toHaveCount(1)
  await expectCleanPage(page, 'Thema')

  const { seed, task } = taskOf(2, 'bohrung-versetzen', 'quadrat')
  await page.goto(`./#/ueben/${COURSE}/2-${seed}`)
  await expect(page.getByTestId('kon-plate')).toBeVisible()
  for (const step of task.steps) {
    await expect(page.locator('#question')).toHaveText(step.question)
    await answers(page).nth(step.choices.findIndex((c) => c.correct)).click()
    await expect(correctFeedback(page)).toBeVisible()
    await expectCleanPage(page, step.id)
    await next(page).click()
  }
  await expect(page.getByRole('heading', { name: 'Geschafft!' })).toBeVisible()

  // Die Platte im Ergebnis ist schon versetzt und damit sicher; auf dem Quadrat passen sieben falsche Lagen
  const play = page.getByTestId('plate-play')
  await expect(play).toHaveAttribute('data-wrong', '0')
  await expect(play.getByTestId('plate-verdict')).toContainText('Sicher: Nur die richtige Lage passt.')
  await play.getByRole('button', { name: 'Quadrat', exact: true }).click()
  await expect(play).toHaveAttribute('data-wrong', '7')
  await expect(play.getByTestId('plate-verdict')).toContainText('Unsicher: Sieben falsche Lagen passen auch.')
  await play.getByRole('button', { name: 'Drehen' }).click()
  await expect(play).toHaveAttribute('data-pose', '1')
  await expect(play.getByTestId('plate-pose')).toContainText('passt falsch')
  await play.getByRole('button', { name: 'Wenden' }).click()
  await expect(play).toHaveAttribute('data-pose', '7')

  // schräg verschoben passt noch eine falsche Lage, zur Seite keine
  await play.getByRole('button', { name: 'Eine schräg versetzt' }).click()
  await expect(play.getByTestId('plate-verdict')).toContainText('Unsicher: Eine falsche Lage passt auch.')
  await play.getByTestId('plate-down').press('Home')
  await expect(play.getByTestId('plate-verdict')).toContainText('Sicher: Nur die richtige Lage passt.')
  await play.getByTestId('plate-grid').getByRole('button').first().click()
  await expect(play).toHaveAttribute('data-verdict', 'richtig')
  await expectCleanPage(page, 'Platte')
  expect(errors).toEqual([])
})

test('Montage: Die Platte dreht und wendet sich auf Knopfdruck auf der Karte', async ({ page }) => {
  await page.goto('./#/karten/kon-montage/kon-lagen')
  const play = page.getByTestId('plate-play').first()
  await expect(play).toHaveAttribute('data-running', 'false')
  await play.getByRole('button', { name: 'Drehen' }).click()
  await expect(play).toHaveAttribute('data-pose', '1')
  await expect(play).toHaveAttribute('data-running', 'false')
  await play.getByRole('button', { name: 'Wenden' }).click()
  await expect(play).toHaveAttribute('data-pose', '7')
  await expect(play.getByTestId('plate-pose')).toContainText('Rückseite vorn')
  await expectCleanPage(page, 'Karte')
})

test('Montage: gefährliche Lage antippen, Lagen zuordnen, Bohrbild als Bild, Baugruppe', async ({ page }) => {
  const errors = collectErrors(page)
  for (const [level, kind, figure] of [[1, 'lagen-antippen', 'kon-poses'], [2, 'fuege-stelle', 'kon-joints'], [2, 'baugruppe', 'kon-stations']] as const) {
    const { seed, task } = taskOf(level, kind)
    await page.goto(`./#/ueben/${COURSE}/${level}-${seed}`)
    await expect(page.getByTestId(figure)).toBeVisible()
    const choice = task.steps[0].choices.find((c) => c.correct)!
    await page.getByTestId(figure).locator(`[data-tap="${choice.spot}"]`).first().click()
    await expect(correctFeedback(page), kind).toBeVisible()
    await expectCleanPage(page, kind)
  }

  const sorting = taskOf(1, 'lagen-urteil')
  await page.goto(`./#/ueben/${COURSE}/1-${sorting.seed}`)
  const { rows, targets } = sorting.task.steps[0].match!
  // nach jeder Wahl springt die Aufgabe von selbst zur nächsten Lage
  for (const [i, row] of rows.entries()) await page.getByRole('group', { name: `Namen für Lage ${i + 1}` }).getByRole('button', { name: targets.find((t) => t.id === row.answer)!.content, exact: true }).click()
  await page.getByRole('button', { name: 'Prüfen' }).click()
  await expect(correctFeedback(page)).toBeVisible()
  await expectCleanPage(page, 'Zuordnen')

  const picking = taskOf(2, 'bohrbild-wahl')
  await page.goto(`./#/ueben/${COURSE}/2-${picking.seed}`)
  await expect(answers(page).first().getByTestId('kon-plate')).toBeVisible()
  await answers(page).nth(picking.task.steps[0].choices.findIndex((c) => c.correct)).click()
  await expect(correctFeedback(page)).toBeVisible()
  await expectCleanPage(page, 'Bohrbild')
  expect(errors).toEqual([])
})

// Zahl auf dem Ziffernblock
async function typeNumber(page: Page, value: number) {
  const pad = page.getByRole('group', { name: 'Zahl eingeben' })
  for (let i = 0; i < 12; i++) await pad.getByRole('button', { name: 'Löschen' }).click()
  for (const c of String(Math.round(value * 100) / 100)) await pad.getByRole('button', { name: c === '.' ? 'Komma' : c, exact: true }).click()
  await pad.getByRole('button', { name: 'Prüfen' }).click()
}

test('Montage frei: Fügezeit im Jahr mit Zahlen zum Eintippen, typischer Fehler erkannt', async ({ page }) => {
  const errors = collectErrors(page)
  const { seed, task } = taskOf(3, 'fuegezeit')
  await page.goto(`./#/frei/${COURSE}/3-${seed}`)
  await expect(page.getByRole('group', { name: 'Zahl eingeben' })).toBeVisible()
  await typeNumber(page, ratToNumber(task.steps[0].numeric!.wrongs[0].value))
  await expect(page.getByText(/^Das passt zu einem typischen Fehler:/)).toBeVisible()
  await expectCleanPage(page, 'Fehler')
  for (const step of task.steps) {
    await expect(page.locator('#question')).toContainText(step.question.split('$')[0])
    if (step.numeric) await typeNumber(page, ratToNumber(step.numeric.value))
    else await answers(page).nth(step.choices.findIndex((c) => c.correct)).click()
    await expect(correctFeedback(page)).toBeVisible()
    await expectCleanPage(page, step.id)
    await next(page).click()
  }
  await expect(page.getByText(/^Gelöst mit 1 Fehlversuch\./)).toBeVisible()
  expect(errors).toEqual([])
})
