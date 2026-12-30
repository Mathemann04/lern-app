import { type Page, expect, test } from '@playwright/test'
import { KON_CALCS, konCourseEngine } from '../src/engine/kon/engine.ts'
import { ratToNumber } from '../src/engine/rational.ts'

// Konstruktion 1 (M15 Schritt 5): „Biegen“ mit der Rückfederung zum Anfassen (Winkel einstellen, biegen, loslassen) und dem Teil, das sich
// abwickelt; „Gestaltung von Umformteilen“ mit dem Loch neben der Biegung zum Anfassen; Stellen antippen, frei mit Zahlen zum Eintippen.

type Course = 'kon-biegen' | 'kon-umformteile'
type Level = 1 | 2 | 3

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

// erste Aufgabe einer Art; form: Muster der Form
function taskOf(course: Course, level: Level, kind: string, form = /./) {
  for (let i = 0; i < 4000; i++) {
    const ref = { level, seed: 10000 + i }
    if (KON_CALCS.generatorOf(course, ref)?.kind === kind && form.test(KON_CALCS.generatedCalc(course, ref)!.form)) return { seed: ref.seed, task: konCourseEngine(course).planGuidedTask(ref) }
  }
  throw new Error(`Keine Aufgabe ${kind} in Stufe ${level}`)
}
const answers = (page: Page) => page.getByRole('group', { name: 'Antworten' }).getByRole('button')
const correctFeedback = (page: Page) => page.getByText('Richtig!', { exact: true })
const next = (page: Page) => page.getByRole('button', { name: /^(Weiter|Ergebnis ansehen)$/ })

async function solve(page: Page, course: Course, level: Level, found: ReturnType<typeof taskOf>) {
  await page.goto(`./#/ueben/${course}/${level}-${found.seed}`)
  for (const step of found.task.steps) {
    await expect(page.locator('#question')).toContainText(step.question.split('$')[0].trim())
    await answers(page).nth(step.choices.findIndex((c) => c.correct)).click()
    await expect(correctFeedback(page), step.id).toBeVisible()
    await expectCleanPage(page, step.id)
    await next(page).click()
  }
  await expect(page.getByRole('heading', { name: 'Geschafft!' })).toBeVisible()
}

test('Biegen: Thema im Gebiet Umformen, Werkzeug einstellen und im Ergebnis die Rückfederung ausprobieren', async ({ page }) => {
  const errors = collectErrors(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./#/fach/konstruktion')
  await page.getByRole('link', { name: /^Umformen/ }).click()
  await expect(page.getByRole('link', { name: /^Gestaltung von Umformteilen/ })).toBeVisible()
  await page.getByRole('link', { name: /^Biegen/ }).click()
  await expect(page).toHaveURL(/#\/thema\/kon-biegen$/)
  for (const name of ['Biegefehler und kleinster Biegeradius', 'Rückfederung', 'Gestreckte Länge und Zuschnitt']) await expect(page.getByRole('checkbox', { name, exact: true })).toBeChecked()
  await expect(page.getByRole('radio', { name: /^Frei/ })).toBeEnabled()
  await expectCleanPage(page, 'Thema')

  await solve(page, 'kon-biegen', 1, taskOf('kon-biegen', 1, 'rueckfedern-werkzeug', /:recht:/))
  const play = page.getByTestId('spring-play')
  await play.getByTestId('spring-factor').fill('95')
  await play.getByTestId('spring-angle').fill('90')
  await expect(play).toHaveAttribute('data-verdict', 'offen')
  await play.getByRole('button', { name: 'Biegen und loslassen' }).click()
  // 90° · 0,95 = 85,5°: es fehlen 4,5°
  await expect(play).toHaveAttribute('data-verdict', 'flach')
  await expect(play.getByTestId('spring-verdict')).toContainText('Zu flach: Es fehlen 4,5°.')
  // 94,5° · 0,95 = 89,8°
  await play.getByTestId('spring-angle').fill('94.5')
  await play.getByRole('button', { name: 'Biegen und loslassen' }).click()
  await expect(play).toHaveAttribute('data-verdict', 'gut')
  await play.getByTestId('spring-angle').fill('100')
  await play.getByRole('button', { name: 'Biegen und loslassen' }).click()
  await expect(play).toHaveAttribute('data-verdict', 'weit')
  await expectCleanPage(page, 'Rückfederung')
  expect(errors).toEqual([])
})

test('Biegen: Zuschnitt lesen, danach wickelt sich das Teil auf Knopfdruck ab', async ({ page }) => {
  const errors = collectErrors(page)
  await solve(page, 'kon-biegen', 1, taskOf('kon-biegen', 1, 'zuschnitt-bild'))
  const unfold = page.getByTestId('unfold')
  // läuft nur auf Knopfdruck
  await expect(unfold).toHaveAttribute('data-open', '1')
  await expect(unfold).toHaveAttribute('data-running', 'false')
  await unfold.getByRole('button', { name: 'Abwickeln' }).click()
  await expect(unfold).toHaveAttribute('data-open', '0')
  await expect(unfold.getByText(/kürzer als alle Außenmaße zusammen/)).toBeVisible()
  await unfold.getByRole('button', { name: 'Wieder biegen' }).click()
  await expect(unfold).toHaveAttribute('data-open', '1')
  await expectCleanPage(page, 'Abwickeln')
  expect(errors).toEqual([])
})

test('Umformteile: Lochabstand berechnen und im Ergebnis das Loch neben der Biegung ausprobieren', async ({ page }) => {
  const errors = collectErrors(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await solve(page, 'kon-umformteile', 1, taskOf('kon-umformteile', 1, 'blechloch'))
  const play = page.getByTestId('bend-hole-play')
  await play.getByTestId('bend-hole-distance').fill('4')
  await play.getByRole('button', { name: 'Biegen', exact: true }).click()
  await expect(play).toHaveAttribute('data-verdict', 'oval')
  // Innenradius 6 mm und 1,5 · 3 mm: ab 10,5 mm bleibt es rund
  await play.getByTestId('bend-hole-distance').fill('10')
  await play.getByRole('button', { name: 'Biegen', exact: true }).click()
  await expect(play).toHaveAttribute('data-verdict', 'oval')
  await play.getByTestId('bend-hole-distance').fill('11')
  await expect(play).toHaveAttribute('data-verdict', 'offen')
  await play.getByRole('button', { name: 'Biegen', exact: true }).click()
  await expect(play).toHaveAttribute('data-verdict', 'rund')
  await expectCleanPage(page, 'Loch')
  expect(errors).toEqual([])
})

test('Biegen und Umformteile: Stellen im Bild antippen, Abhilfen zuordnen', async ({ page }) => {
  const errors = collectErrors(page)
  const spot = taskOf('kon-umformteile', 2, 'blech-stelle')
  await page.goto(`./#/ueben/kon-umformteile/2-${spot.seed}`)
  await page.getByTestId('bend-spots').locator(`[data-tap="${spot.task.steps[0].choices.find((c) => c.correct)!.spot}"]`).first().click()
  await expect(correctFeedback(page)).toBeVisible()
  await expectCleanPage(page, 'Stelle')

  const sorting = taskOf('kon-umformteile', 3, 'blech-stelle')
  await page.goto(`./#/ueben/kon-umformteile/3-${sorting.seed}`)
  const { rows, targets } = sorting.task.steps[0].match!
  for (const [i, row] of rows.entries()) await page.getByRole('group', { name: `Namen für Stelle ${i + 1}` }).getByRole('button', { name: targets.find((t) => t.id === row.answer)!.content, exact: true }).click()
  await page.getByRole('button', { name: 'Prüfen' }).click()
  await expect(correctFeedback(page)).toBeVisible()
  await expectCleanPage(page, 'Zuordnen')

  // Bogen im Schnitt: erst benennen, dann im Bild antippen
  const zone = taskOf('kon-biegen', 1, 'biegezone')
  await page.goto(`./#/ueben/kon-biegen/1-${zone.seed}`)
  const names = zone.task.steps[0].match!
  for (const [i, row] of names.rows.entries()) await page.getByRole('group', { name: `Namen für Stelle ${i + 1}` }).getByRole('button', { name: names.targets.find((t) => t.id === row.answer)!.content, exact: true }).click()
  await page.getByRole('button', { name: 'Prüfen' }).click()
  await next(page).click()
  // auf die Nummer, sie liegt mitten in ihrer Zone
  await page.getByTestId('bend-zones').locator(`[data-spot="${zone.task.steps[1].choices.find((c) => c.correct)!.spot}"]`).click({ force: true })
  await expect(correctFeedback(page)).toBeVisible()
  await expectCleanPage(page, 'Bogen')
  expect(errors).toEqual([])
})

// Zahl auf dem Ziffernblock
async function typeNumber(page: Page, value: number) {
  const pad = page.getByRole('group', { name: 'Zahl eingeben' })
  for (let i = 0; i < 12; i++) await pad.getByRole('button', { name: 'Löschen' }).click()
  for (const c of String(Math.round(value * 100) / 100)) await pad.getByRole('button', { name: c === '.' ? 'Komma' : c, exact: true }).click()
  await pad.getByRole('button', { name: 'Prüfen' }).click()
}

test('Biegen frei: aus der Probe zum Werkzeug, typischer Fehler erkannt', async ({ page }) => {
  const errors = collectErrors(page)
  const { seed, task } = taskOf('kon-biegen', 3, 'rueckfedern-werkzeug')
  await page.goto(`./#/frei/kon-biegen/3-${seed}`)
  await expect(page.getByRole('group', { name: 'Zahl eingeben' })).toBeVisible()
  await typeNumber(page, ratToNumber(task.steps[0].numeric!.wrongs[0].value))
  await expect(page.getByText(/^Das passt zu einem typischen Fehler:/)).toBeVisible()
  await expectCleanPage(page, 'Fehler')
  for (const step of task.steps) {
    await expect(page.locator('#question')).toContainText(step.question.split('$')[0].trim())
    if (step.numeric) await typeNumber(page, ratToNumber(step.numeric.value))
    else await answers(page).nth(step.choices.findIndex((c) => c.correct)).click()
    await expect(correctFeedback(page), step.id).toBeVisible()
    await expectCleanPage(page, step.id)
    await next(page).click()
  }
  await expect(page.getByText(/^Gelöst mit 1 Fehlversuch\./)).toBeVisible()
  expect(errors).toEqual([])
})
