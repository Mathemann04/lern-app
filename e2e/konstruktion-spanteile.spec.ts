import { type Page, expect, test } from '@playwright/test'
import { KON_CALCS, konCourseEngine } from '../src/engine/kon/engine.ts'
import { ratToNumber } from '../src/engine/rational.ts'

// Konstruktion 1 (M15 Schritt 3b): „Gestaltung spanend gefertigter Teile“ mit dem Kernloch zum Anfassen (Tiefe einstellen, Gewinde
// schneiden) und dem Wellenabsatz zum Anfassen (Ecke wählen, schleifen, Ring aufschieben), Stellen im Bild antippen, Freistiche zuordnen,
// Wellen als Bild wählen, frei mit Zahlen zum Eintippen.

const COURSE = 'kon-spanteile'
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

test('Spanteile: Thema mit vier Bereichen, Zeichnung wählen und im Ergebnis das Kernloch ausprobieren', async ({ page }) => {
  const errors = collectErrors(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./#/fach/konstruktion')
  await page.getByRole('link', { name: /^Trennen/ }).click()
  await page.getByRole('link', { name: /^Gestaltung spanend gefertigter Teile/ }).click()
  for (const name of ['Drehteile und Aufspannung', 'Gewindegrundloch', 'Zentrierbohrung', 'Schleifen und Freistich']) await expect(page.getByRole('checkbox', { name, exact: true })).toBeChecked()
  // in jeder Stufe gibt es etwas zu rechnen
  await expect(page.getByRole('radio', { name: /Frei/ })).toHaveCount(3)
  await expectCleanPage(page, 'Thema')

  const { seed, task } = taskOf(1, 'grundloch-bild')
  await page.goto(`./#/ueben/${COURSE}/1-${seed}`)
  for (const step of task.steps) {
    await expect(page.locator('#question')).toContainText(step.question.split('$')[0])
    await answers(page).nth(step.choices.findIndex((c) => c.correct)).click()
    await expect(correctFeedback(page)).toBeVisible()
    await expectCleanPage(page, step.id)
    await next(page).click()
  }
  await expect(page.getByRole('heading', { name: 'Geschafft!' })).toBeVisible()

  // 20 mm Gewinde und 7 mm Auslauf: bei 22 mm fehlen 5 mm, 27 mm reichen, ab 34 mm bricht die Spitze durch die 36 mm dicke Wand
  const play = page.getByTestId('hole-play')
  await play.getByRole('button', { name: 'Gewinde schneiden' }).click()
  await expect(play).toHaveAttribute('data-verdict', 'kurz')
  await expect(play.getByTestId('hole-verdict')).toContainText('Zu flach: Es fehlen 5 mm volles Gewinde.')
  await play.getByTestId('hole-depth').fill('27')
  await expect(play).toHaveAttribute('data-verdict', 'offen')
  await play.getByRole('button', { name: 'Gewinde schneiden' }).click()
  await expect(play).toHaveAttribute('data-verdict', 'gut')
  await play.getByTestId('hole-depth').fill('34')
  await expect(play).toHaveAttribute('data-verdict', 'durch')
  await expect(play.getByRole('button', { name: 'Gewinde schneiden' })).toBeDisabled()
  await expectCleanPage(page, 'Kernloch')
  expect(errors).toEqual([])
})

test('Spanteile: Am Wellenabsatz schleifen und den Ring aufschieben', async ({ page }) => {
  const errors = collectErrors(page)
  const { seed, task } = taskOf(1, 'freistich-stelle')
  await page.goto(`./#/ueben/${COURSE}/1-${seed}`)
  await page.getByTestId('kon-seats').locator(`[data-tap="${task.steps[0].choices.find((c) => c.correct)!.spot}"]`).first().click()
  await expect(correctFeedback(page)).toBeVisible()
  await next(page).click()
  await answers(page).nth(task.steps[1].choices.findIndex((c) => c.correct)).click()
  await next(page).click()

  const play = page.getByTestId('shoulder-play')
  const check = (name: string) => play.locator(`[data-check="${name}"]`)
  await play.getByRole('button', { name: 'Scharfe Ecke' }).click()
  await play.getByRole('button', { name: 'Nur den Mantel' }).click()
  await expect(play.getByRole('button', { name: 'Ring aufschieben' })).toBeDisabled()
  // die Bewegung läuft nur auf Knopfdruck
  await expect(play).toHaveAttribute('data-running', 'false')
  await play.getByRole('button', { name: 'Schleifen' }).click()
  await expect(check('Scheibe läuft frei')).toHaveAttribute('data-state', 'schlecht')
  await expect(check('Kerbwirkung')).toHaveAttribute('data-state', 'schlecht')

  await play.getByRole('button', { name: 'Freistich Form E' }).click()
  await play.getByRole('button', { name: 'Schleifen' }).click()
  await expect(check('Scheibe läuft frei')).toHaveAttribute('data-state', 'gut')
  await play.getByRole('button', { name: 'Ring aufschieben' }).click()
  await expect(check('Ring liegt an')).toHaveAttribute('data-state', 'gut')

  // wird auch die Schulter geschliffen, reicht Form E nicht mehr
  await play.getByRole('button', { name: 'Mantel und Schulter' }).click()
  await play.getByRole('button', { name: 'Schleifen' }).click()
  await expect(check('Scheibe läuft frei')).toHaveAttribute('data-state', 'schlecht')
  await play.getByRole('button', { name: 'Freistich Form F' }).click()
  await play.getByRole('button', { name: 'Schleifen' }).click()
  await expect(check('Scheibe läuft frei')).toHaveAttribute('data-state', 'gut')
  await expectCleanPage(page, 'Absatz')
  expect(errors).toEqual([])
})

test('Spanteile: Stellen antippen, Freistiche zuordnen, Welle als Bild wählen', async ({ page }) => {
  const errors = collectErrors(page)
  for (const [level, kind, figure] of [[2, 'welle-stelle', 'kon-shaft'], [2, 'dreh-stelle', 'kon-turnspots'], [1, 'zentrier-form', 'kon-centres'], [2, 'freistich-stelle', 'kon-seats']] as const) {
    const { seed, task } = taskOf(level, kind)
    await page.goto(`./#/ueben/${COURSE}/${level}-${seed}`)
    await expect(page.getByTestId(figure)).toBeVisible()
    const choice = task.steps[0].choices.find((c) => c.correct)!
    await page.getByTestId(figure).locator(`[data-tap="${choice.spot}"]`).first().click()
    await expect(correctFeedback(page), kind).toBeVisible()
    await expectCleanPage(page, kind)
  }

  const sorting = taskOf(3, 'freistich-stelle')
  await page.goto(`./#/ueben/${COURSE}/3-${sorting.seed}`)
  const { rows, targets } = sorting.task.steps[0].match!
  // nach jeder Wahl springt die Aufgabe von selbst zur nächsten Stelle
  for (const [i, row] of rows.entries()) await page.getByRole('group', { name: `Namen für Stelle ${i + 1}` }).getByRole('button', { name: targets.find((t) => t.id === row.answer)!.content, exact: true }).click()
  await page.getByRole('button', { name: 'Prüfen' }).click()
  await expect(correctFeedback(page)).toBeVisible()
  await expectCleanPage(page, 'Zuordnen')

  const picking = taskOf(1, 'welle-bild')
  await page.goto(`./#/ueben/${COURSE}/1-${picking.seed}`)
  await expect(answers(page).first().getByTestId('kon-shaft')).toBeVisible()
  await answers(page).nth(picking.task.steps[0].choices.findIndex((c) => c.correct)).click()
  await expect(correctFeedback(page)).toBeVisible()
  await expectCleanPage(page, 'Welle')
  expect(errors).toEqual([])
})

// Zahl auf dem Ziffernblock
async function typeNumber(page: Page, value: number) {
  const pad = page.getByRole('group', { name: 'Zahl eingeben' })
  for (let i = 0; i < 12; i++) await pad.getByRole('button', { name: 'Löschen' }).click()
  for (const c of String(Math.round(value * 100) / 100)) await pad.getByRole('button', { name: c === '.' ? 'Komma' : c, exact: true }).click()
  await pad.getByRole('button', { name: 'Prüfen' }).click()
}

test('Spanteile frei: Zentrierbohrung mit Zahlen zum Eintippen, typischer Fehler erkannt', async ({ page }) => {
  const errors = collectErrors(page)
  const { seed, task } = taskOf(3, 'zentrier-rechnen', 'vorschub')
  await page.goto(`./#/frei/${COURSE}/3-${seed}`)
  await expect(page.getByRole('group', { name: 'Zahl eingeben' })).toBeVisible()
  await typeNumber(page, ratToNumber(task.steps[0].numeric!.wrongs[0].value))
  await expect(page.getByText(/^Das passt zu einem typischen Fehler:/)).toBeVisible()
  await expectCleanPage(page, 'Fehler')
  for (const step of task.steps) {
    await expect(page.locator('#question')).toContainText(step.question.split('$')[0])
    if (step.numeric) await typeNumber(page, ratToNumber(step.numeric.value))
    else await answers(page).nth(step.choices.findIndex((c) => c.correct)).click()
    await expect(correctFeedback(page), step.id).toBeVisible()
    await expectCleanPage(page, step.id)
    await next(page).click()
  }
  await expect(page.getByText(/^Gelöst mit 1 Fehlversuch\./)).toBeVisible()
  expect(errors).toEqual([])
})
