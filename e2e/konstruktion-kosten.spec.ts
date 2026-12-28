import { type Page, expect, test } from '@playwright/test'
import { KON_CALCS, konCourseEngine } from '../src/engine/kon/engine.ts'
import { ratToNumber } from '../src/engine/rational.ts'

// Konstruktion 1 (M15 Schritt 2): „Kosten und Wirtschaftlichkeit“ geführt mit den Kostengeraden zum Anfassen, frei mit Zahlen zum
// Eintippen (Einheit in Euro, typischer Fehler wird erkannt), Stelle im Bild antippen, Lernkarte mit Regler.

const COURSE = 'kon-kosten'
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

// erste Aufgabe einer Art; form: Teil der Form, z. B. „:B“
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

test('Kosten: Thema mit drei Bereichen, Grenzstückzahl geführt, Regler zur Grenzstückzahl', async ({ page }) => {
  const errors = collectErrors(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./#/fach/konstruktion')
  await page.getByRole('link', { name: /^Einteilung und Grundlagen/ }).click()
  await page.getByRole('link', { name: /^Kosten und Wirtschaftlichkeit/ }).click()
  for (const name of ['Fixe und variable Kosten', 'Abschreibung und Zins', 'Kostenvergleich und Grenzstückzahl']) await expect(page.getByRole('checkbox', { name, exact: true })).toBeChecked()
  await expect(page.getByRole('radio', { name: /Frei/ })).toHaveCount(1)
  await expectCleanPage(page, 'Thema')

  const { seed, task } = taskOf(1, 'grenze-rechnen', ':A')
  await page.goto(`./#/ueben/${COURSE}/1-${seed}`)
  await expect(page.getByTestId('machine-table')).toBeVisible()
  for (const step of task.steps) {
    await expect(page.locator('#question')).toHaveText(step.question)
    await answers(page).nth(step.choices.findIndex((c) => c.correct)).click()
    await expect(correctFeedback(page)).toBeVisible()
    await expectCleanPage(page, step.id)
    await next(page).click()
  }
  await expect(page.getByRole('heading', { name: 'Geschafft!' })).toBeVisible()

  // Regler: an der Grenzstückzahl kosten beide gleich viel, dahinter ist B billiger
  const play = page.getByTestId('cost-play')
  const limit = Math.round(ratToNumber(task.steps.find((s) => s.id === 'grenze')!.numeric!.value))
  await expect(play.getByTestId('cost-verdict')).toContainText(/^A ist um .* billiger/)
  await play.getByRole('button', { name: 'Zur Grenzstückzahl' }).click()
  await expect(play).toHaveAttribute('data-count', String(limit))
  await expect(play.getByTestId('cost-verdict')).toHaveText('Hier kosten beide Maschinen gleich viel.')
  await play.getByTestId('cost-count').press('End')
  await expect(play.getByTestId('cost-verdict')).toContainText(/^B ist um .* billiger/)
  await expect(play.getByRole('button', { name: 'Zur Grenzstückzahl' })).toBeVisible()
  await expectCleanPage(page, 'Regler')
  expect(errors).toEqual([])
})

test('Kosten: Der Regler läuft auf Knopfdruck und lässt sich anhalten', async ({ page }) => {
  await page.goto('./#/karten/kon-kosten/kon-grenzstueckzahl')
  const play = page.getByTestId('cost-play').first()
  await expect(play).toHaveAttribute('data-running', 'false')
  await play.getByRole('button', { name: 'Zur Grenzstückzahl' }).click()
  await play.getByRole('button', { name: 'Anhalten' }).click()
  await expect(play).toHaveAttribute('data-running', 'false')
  await play.getByRole('button', { name: 'Zur Grenzstückzahl' }).click()
  await expect(play).toHaveAttribute('data-count', '17611')
  await expect(play.getByTestId('cost-verdict')).toHaveText('Hier kosten beide Maschinen gleich viel.')
  await expectCleanPage(page, 'Karte')
})

// Zahl mit Komma auf dem Ziffernblock, auf Cent gerundet
async function typeAmount(page: Page, value: number) {
  const pad = page.getByRole('group', { name: 'Zahl eingeben' })
  for (let i = 0; i < 12; i++) await pad.getByRole('button', { name: 'Löschen' }).click()
  const text = String(Math.round(value * 100) / 100)
  for (const c of text) await pad.getByRole('button', { name: c === '.' ? 'Komma' : c === '-' ? 'Minus' : c, exact: true }).click()
  await pad.getByRole('button', { name: 'Prüfen' }).click()
}

test('Kosten frei: Kostenvergleich mit Zahlen zum Eintippen, typischer Fehler erkannt', async ({ page }) => {
  const errors = collectErrors(page)
  const { seed, task } = taskOf(3, 'kostenvergleich')
  await page.goto(`./#/frei/${COURSE}/3-${seed}`)
  const pad = page.getByRole('group', { name: 'Zahl eingeben' })
  await expect(pad).toBeVisible()
  const first = task.steps[0].numeric!
  // die Einheit steht als Text neben dem Feld
  await expect(page.getByText('€ im Jahr', { exact: true }).first()).toBeVisible()
  await typeAmount(page, ratToNumber(first.wrongs[0].value))
  await expect(page.getByText(/^Das passt zu einem typischen Fehler:/)).toBeVisible()
  await page.getByRole('button', { name: 'Warum ist das falsch?' }).click()
  await expectCleanPage(page, 'Fehler')

  for (const step of task.steps) {
    await expect(page.locator('#question')).toHaveText(step.question)
    if (step.numeric) await typeAmount(page, ratToNumber(step.numeric.value))
    else await answers(page).nth(step.choices.findIndex((c) => c.correct)).click()
    await expect(correctFeedback(page)).toBeVisible()
    await expectCleanPage(page, step.id)
    await next(page).click()
  }
  await expect(page.getByText(/^Gelöst mit 1 Fehlversuch\./)).toBeVisible()
  await expect(page.getByRole('link', { name: 'Nächste Aufgabe' })).toHaveAttribute('href', `#/frei/${COURSE}/3`)
  expect(errors).toEqual([])
})

test('Kosten: Stelle im Bild antippen und Kostenarten zuordnen', async ({ page }) => {
  const errors = collectErrors(page)
  const tapping = taskOf(1, 'geraden-tippen')
  await page.goto(`./#/ueben/${COURSE}/1-${tapping.seed}`)
  await expect(page.getByTestId('cost-lines')).toBeVisible()
  const right = tapping.task.steps[0].choices.findIndex((c) => c.correct)
  await answers(page).nth(right).click()
  await expect(correctFeedback(page)).toBeVisible()
  await expectCleanPage(page, 'Antippen')

  const sorting = taskOf(1, 'kosten-art')
  const step = sorting.task.steps[0]
  await page.goto(`./#/ueben/${COURSE}/1-${sorting.seed}`)
  const { rows, targets } = step.match!
  const list = page.getByRole('list', { name: 'Zuordnungen' }).getByRole('listitem')
  for (const [i, row] of rows.entries()) await list.nth(i).getByRole('button', { name: targets.find((t) => t.id === row.answer)!.content, exact: true }).click()
  await page.getByRole('button', { name: 'Prüfen' }).click()
  await expect(correctFeedback(page)).toBeVisible()
  await expectCleanPage(page, 'Zuordnen')
  expect(errors).toEqual([])
})
