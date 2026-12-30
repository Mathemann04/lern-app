import { type Page, expect, test } from '@playwright/test'
import { KON_CALCS, konCourseEngine } from '../src/engine/kon/engine.ts'
import { GAP_PLAY } from '../src/engine/kon/soldering.ts'
import { ratToNumber } from '../src/engine/rational.ts'

// Konstruktion 1 (M15 Schritt 6): „Gestaltung von Schweißverbindungen“ mit dem Verzug als Ablauf auf Knopfdruck und der Naht zum Anfassen,
// „Löten und Kleben“ (Teil Löten) mit dem Lötspalt zum Anfassen; Stellen antippen, Abhilfen zuordnen, frei mit Zahlen zum Eintippen.

type Course = 'kon-schweissteile' | 'kon-loeten'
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

// Zahl auf dem Ziffernblock
async function typeNumber(page: Page, value: number) {
  const pad = page.getByRole('group', { name: 'Zahl eingeben' })
  for (let i = 0; i < 12; i++) await pad.getByRole('button', { name: 'Löschen' }).click()
  for (const c of String(Math.round(value * 100) / 100)) await pad.getByRole('button', { name: c === '.' ? 'Komma' : c, exact: true }).click()
  await pad.getByRole('button', { name: 'Prüfen' }).click()
}

test('Schweißen: Thema im Gebiet Fügen, Bilder ordnen und im Ergebnis den Verzug ablaufen lassen', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/fach/konstruktion')
  await page.getByRole('link', { name: /^Fügen/ }).click()
  await expect(page.getByRole('link', { name: /^Löten und Kleben/ })).toBeVisible()
  await page.getByRole('link', { name: /^Gestaltung von Schweißverbindungen/ }).click()
  await expect(page).toHaveURL(/#\/thema\/kon-schweissteile$/)
  for (const name of ['Nähte und Bleche anordnen', 'Nahtdicke und Schweißgut', 'Schweißverzug', 'Ausführungen vergleichen']) await expect(page.getByRole('checkbox', { name, exact: true })).toBeChecked()
  await expect(page.getByRole('radio', { name: /^Frei/ })).toBeEnabled()
  await expectCleanPage(page, 'Thema')

  const { seed, task } = taskOf('kon-schweissteile', 1, 'verzug-bilder', /-oben:/)
  await page.goto(`./#/ueben/kon-schweissteile/1-${seed}`)
  const board = page.getByTestId('picture-order')
  await expect(board.getByTestId('kon-beam')).toHaveCount(4)
  for (const { id } of task.steps[0].order!.items) await board.locator(`button[data-item="${id}"]`).click()
  await board.getByRole('button', { name: 'Prüfen' }).click()
  await expect(correctFeedback(page)).toBeVisible()
  await expectCleanPage(page, 'Bilder ordnen')
  await next(page).click()
  await answers(page).nth(task.steps[1].choices.findIndex((c) => c.correct)).click()
  await next(page).click()

  // läuft nur auf Knopfdruck: gerade, Nahtseite außen, gerade, Nahtseite innen
  const play = page.getByTestId('beam-play')
  await expect(play).toHaveAttribute('data-running', 'false')
  await expect(play).toHaveAttribute('data-stage', 'vorher')
  await play.getByRole('button', { name: 'Schweißen und abkühlen lassen' }).click()
  await expect(play).toHaveAttribute('data-stage', 'heiss')
  await expect(play.getByTestId('beam-lengths')).toHaveAttribute('data-longer', 'naht')
  await expect(play).toHaveAttribute('data-stage', 'kalt', { timeout: 15_000 })
  await expect(play).toHaveAttribute('data-running', 'false', { timeout: 15_000 })
  await expect(play.getByTestId('beam-lengths')).toHaveAttribute('data-longer', 'gegen')
  await expectCleanPage(page, 'Verzug')
  // von Hand zurück an den Anfang
  await play.getByTestId('beam-time').fill('0')
  await expect(play).toHaveAttribute('data-stage', 'vorher')
  expect(errors).toEqual([])
})

test('Schweißen: auf den Karten Nahtdicke schieben, ohne Bewegung springt der Verzug ans Ende', async ({ page }) => {
  const errors = collectErrors(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./#/karten/kon-schweissteile/kon-naht-duenn')
  const seam = page.getByTestId('seam-play')
  // gleiche Tragfläche 1200 mm²: 8 mm brauchen 9600 mm³, 4 mm nur 4800 mm³
  await seam.getByTestId('seam-thickness').fill('8')
  await expect(seam).toHaveAttribute('data-volume', '9600')
  await seam.getByTestId('seam-thickness').fill('4')
  await expect(seam).toHaveAttribute('data-length', '300')
  await expect(seam).toHaveAttribute('data-volume', '4800')
  await expectCleanPage(page, 'Naht')

  await page.goto('./#/karten/kon-schweissteile/kon-verzug-ablauf')
  const play = page.getByTestId('beam-play')
  await play.getByRole('button', { name: 'Schweißen und abkühlen lassen' }).click()
  await expect(play).toHaveAttribute('data-stage', 'kalt')
  await expect(play).toHaveAttribute('data-running', 'false')
  await expectCleanPage(page, 'Verzug')
  expect(errors).toEqual([])
})

test('Löten: Spalt als Bild wählen, auf der Karte die Breite schieben, Überlappung ablesen', async ({ page }) => {
  const errors = collectErrors(page)
  for (const [level, kind, figure] of [[1, 'spalt-bild', 'kon-gap'], [2, 'ueberlappung', 'kon-laps'], [1, 'lot-wahl', 'kon-solders']] as const) {
    const { seed, task } = taskOf('kon-loeten', level, kind)
    await page.goto(`./#/ueben/kon-loeten/${level}-${seed}`)
    await expect(page.getByTestId(figure).first()).toBeVisible()
    await answers(page).nth(task.steps[0].choices.findIndex((c) => c.correct)).click()
    await expect(correctFeedback(page)).toBeVisible()
    await expectCleanPage(page, kind)
  }
  await page.goto('./#/karten/kon-loeten/kon-loet-spalt')
  const play = page.getByTestId('gap-play')
  await play.getByTestId('gap-width').fill('0')
  await expect(play).toHaveAttribute('data-verdict', 'eng')
  await play.getByTestId('gap-width').fill(String(GAP_PLAY.max))
  await expect(play).toHaveAttribute('data-verdict', 'breit')
  await play.getByTestId('gap-width').fill('2')
  await expect(play).toHaveAttribute('data-verdict', 'voll')
  await expectCleanPage(page, 'Spalt')
  expect(errors).toEqual([])
})

test('Schweißen und Löten: Stelle im Bild antippen, Abhilfen und Ausführungen zuordnen', async ({ page }) => {
  const errors = collectErrors(page)
  for (const [course, kind, board] of [['kon-schweissteile', 'schweiss-stelle', 'kon-weld-spots'], ['kon-loeten', 'loet-stelle', 'kon-solder-spots']] as const) {
    const spot = taskOf(course, 2, kind)
    await page.goto(`./#/ueben/${course}/2-${spot.seed}`)
    await page.getByTestId(board).locator(`[data-tap="${spot.task.steps[0].choices.find((c) => c.correct)!.spot}"]`).first().click()
    await expect(correctFeedback(page)).toBeVisible()
    await expectCleanPage(page, kind)

    const sorting = taskOf(course, 3, kind)
    await page.goto(`./#/ueben/${course}/3-${sorting.seed}`)
    const { rows, targets } = sorting.task.steps[0].match!
    for (const [i, row] of rows.entries()) await page.getByRole('group', { name: `Namen für Stelle ${i + 1}` }).getByRole('button', { name: targets.find((t) => t.id === row.answer)!.content, exact: true }).click()
    await page.getByRole('button', { name: 'Prüfen' }).click()
    await expect(correctFeedback(page)).toBeVisible()
    await expectCleanPage(page, `${kind} zuordnen`)
  }
  const pick = taskOf('kon-schweissteile', 2, 'ausfuehrung-wahl')
  await page.goto(`./#/ueben/kon-schweissteile/2-${pick.seed}`)
  await expect(page.getByTestId('kon-weld-case')).toBeVisible()
  await answers(page).nth(pick.task.steps[0].choices.findIndex((c) => c.correct)).click()
  await expect(correctFeedback(page)).toBeVisible()
  await expectCleanPage(page, 'Ausführung')
  expect(errors).toEqual([])
})

test('Schweißen frei: dicke Naht gegen dünne, typischer Fehler erkannt', async ({ page }) => {
  const errors = collectErrors(page)
  const { seed, task } = taskOf('kon-schweissteile', 3, 'naht-tausch')
  await page.goto(`./#/frei/kon-schweissteile/3-${seed}`)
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
  await expect(page.getByTestId('kon-seams')).toBeVisible()
  expect(errors).toEqual([])
})
