import { type Page, expect, test } from '@playwright/test'
import { PHYS_CALCS, physCourseEngine } from '../src/engine/phys/engine.ts'
import { formatText } from '../src/engine/quantity/numberDe.ts'
import type { Rational } from '../src/engine/rational.ts'
import type { Level } from '../src/engine/tasks/taskNumber.ts'

// Physik 1, Tätigkeit „Bewegungen“ (M10 Schritt 2a-1): Seite der Tätigkeit mit dem Baustein „Gleichförmige Bewegung“, Aufgaben
// geführt bis zum Bild „Bewegung abspielen“ (abspielen, auf Anfang, Zeit verschieben, mit „Bewegung reduzieren“ gleich das Ende),
// Kilometer und Uhrzeiten, Hin und zurück mit der Geraden vom Start zum Ende, frei rechnen und Lernkarte mit Bild.

const COURSE = 'phys-bewegung'

// erste Aufgabennummer, deren Form so beginnt (die Engine aus src/ rechnet sie aus)
function seedOf(form: string, level: Level): string {
  for (let seed = 10001; seed < 14000; seed++) if (PHYS_CALCS.generatedCalc(COURSE, { level, seed })!.form.startsWith(form)) return `${level}-${seed}`
  throw new Error(`Keine Aufgabe ${form} in Stufe ${level}`)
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

// Alle Schritte lösen: Antworten durchprobieren, bis eine richtig ist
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
    await page.getByRole('button', { name: /^(Weiter|Ergebnis ansehen)$/ }).click()
  }
  await expect(page.getByRole('heading', { name: 'Geschafft!' })).toBeVisible()
}

test('Tätigkeit „Bewegungen“: Link auf der Physik-Seite, Baustein, drei Stufen, Beispiel, geführt und frei', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/fach/physik')
  await expect(page.getByRole('link', { name: /^Bewegungen/ })).toHaveAttribute('href', `#/thema/${COURSE}`)
  await page.getByRole('link', { name: /^Bewegungen/ }).click()
  await expect(page.getByRole('heading', { name: 'Bewegungen', level: 1 })).toBeVisible()
  await expect(page.getByRole('checkbox', { name: 'Gleichförmige Bewegung', exact: true })).toBeChecked()
  const levels = page.getByRole('radio', { name: /^(Grundlagen|Vertiefung|Klausurniveau):/ })
  await expect(levels).toHaveCount(3)
  for (const i of [0, 1, 2]) await expect(levels.nth(i)).toBeEnabled()
  const example = page.getByTestId('example')
  await expect(example).not.toContainText('Wird geladen')
  await expect(example.locator('.text-pretty')).not.toBeEmpty()
  await expect(page.getByRole('radio', { name: /^Frei/ })).toBeEnabled()
  await expectCleanPage(page, 'Tätigkeit Bewegungen')
  expect(errors).toEqual([])
})

test('Gleichförmig, Grundlagen: geführt lösen, dann „Bewegung abspielen“ mit Abspielen, Auf Anfang und Zeit verschieben', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto(`./#/ueben/${COURSE}/${seedOf('gleichfoermig:1', 1)}`)
  await expect(page.locator('#question')).toBeVisible()
  // vor der Antwort kein Bild (es verriete das Ergebnis)
  await expect(page.getByTestId('motion-figure')).toHaveCount(0)
  await expectCleanPage(page, 'Grundlagen Frage')
  await solveWholeTask(page)
  const figure = page.getByTestId('motion-figure')
  await expect(figure).toBeVisible()
  // ohne Abspielen zeigt das Bild das Ende
  await expect(figure).toHaveAttribute('data-state', 'done')
  await expect(page.getByTestId('motion-xt')).toBeVisible()
  await expect(page.getByTestId('motion-vt')).toBeVisible()
  await expect(page.getByTestId('motion-readout')).toContainText('=')
  await page.getByRole('button', { name: 'Abspielen', exact: true }).click()
  await expect(figure).toHaveAttribute('data-state', 'run')
  await expect(page.getByRole('button', { name: 'Pause', exact: true })).toBeVisible()
  await expect(figure).toHaveAttribute('data-state', 'done', { timeout: 10_000 })
  await page.getByRole('button', { name: 'Auf Anfang', exact: true }).click()
  await expect(figure).toHaveAttribute('data-state', 'start')
  await page.getByTestId('motion-slider').fill('500')
  await expect(figure).toHaveAttribute('data-state', 'pause')
  await expectCleanPage(page, 'Grundlagen mit Bild')
  expect(errors).toEqual([])
})

test('Mit „Bewegung reduzieren“ springt das Bild beim Abspielen gleich ans Ende', async ({ page }) => {
  const errors = collectErrors(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(`./#/ueben/${COURSE}/${seedOf('gleichfoermig:2', 2)}`)
  await solveWholeTask(page)
  const figure = page.getByTestId('motion-figure')
  await page.getByRole('button', { name: 'Auf Anfang', exact: true }).click()
  await expect(figure).toHaveAttribute('data-state', 'start')
  await page.getByRole('button', { name: 'Abspielen', exact: true }).click()
  await expect(figure).toHaveAttribute('data-state', 'done')
  expect(errors).toEqual([])
})

test('Klausurniveau: Kilometer und Uhrzeiten, Hin und zurück mit der Geraden vom Start zum Ende, Rest der Strecke', async ({ page }) => {
  const errors = collectErrors(page)
  for (const form of ['gleichfoermig:3:ort', 'gleichfoermig:3:zeit', 'gleichfoermig:3:geschwindigkeit', 'mittel:3:rueckweg', 'mittel:3:rest']) {
    await page.goto(`./#/ueben/${COURSE}/${seedOf(form, 3)}`)
    await expect(page.locator('#question')).toBeVisible()
    await expectCleanPage(page, form)
    await solveWholeTask(page)
    await expect(page.getByTestId('motion-figure')).toBeVisible()
    if (form.startsWith('mittel')) await expect(page.locator('[data-secant="true"]')).toBeAttached()
    if (form.startsWith('gleichfoermig:3')) await expect(page.getByTestId('motion-readout')).toContainText('Uhr')
    await expectCleanPage(page, `${form} fertig`)
  }
  for (const [form, level] of [['mittel:1', 1], ['mittel:2', 2]] as const) {
    await page.goto(`./#/ueben/${COURSE}/${seedOf(form, level)}`)
    await solveWholeTask(page)
    await expectCleanPage(page, `${form} fertig`)
  }
  expect(errors).toEqual([])
})

// --- frei rechnen ---

const engine = physCourseEngine(COURSE)

function keysOf(value: Rational): string[] {
  const [mantissa] = formatText(value).split(' · 10')
  return [...mantissa].map((c) => (c === ',' ? 'Komma' : c === '-' ? 'Minus' : c))
}
const pad = (page: Page) => page.getByRole('group', { name: 'Zahl eingeben' })
async function typeNumber(page: Page, value: Rational) {
  for (let i = 0; i < 16; i++) await pad(page).getByRole('button', { name: 'Löschen' }).click()
  for (const key of keysOf(value)) await pad(page).getByRole('button', { name: key, exact: true }).click()
}

test('Frei: mittlere Geschwindigkeit eintippen, typischer Fehler genannt, danach das Bild', async ({ page }) => {
  const errors = collectErrors(page)
  const [level, seed] = seedOf('mittel:2', 2).split('-').map(Number)
  const answer = engine.prepareFree({ level: level as Level, seed }).quantity!.answer
  // ohne Zehnerpotenz eintippbar, Einheit wie in der Aufgabe
  const unit = answer.units!.find((u) => u.latex === answer.unit)!
  await page.goto(`./#/frei/${COURSE}/${level}-${seed}`)
  await expect(pad(page)).toBeVisible()
  await expectCleanPage(page, 'frei mittlere Geschwindigkeit')
  const wrong = answer.wrongs.find((w) => w.rule === 'phys-bew-mittel-der-geschwindigkeiten') ?? answer.wrongs[0]
  await typeNumber(page, wrong.value)
  await page.getByRole('group', { name: 'Einheit' }).getByRole('button', { name: unit.words }).click()
  await pad(page).getByRole('button', { name: 'Prüfen' }).click()
  await expect(page.getByText('Nicht ganz.', { exact: true })).toBeVisible()
  await expect(page.getByText(/^Typischer Fehler:/)).toBeVisible()
  await typeNumber(page, answer.value)
  await pad(page).getByRole('button', { name: 'Prüfen' }).click()
  await expect(page.getByText('Richtig!', { exact: true })).toBeVisible()
  await expect(page.getByTestId('motion-figure')).toBeVisible()
  await expectCleanPage(page, 'frei gelöst')
  expect(errors).toEqual([])
})

test('Lernkarten der Bewegungen zeigen das Bild „Bewegung abspielen“', async ({ page }) => {
  const errors = collectErrors(page)
  for (const card of ['phys-gleichfoermig', 'phys-ortsfunktion', 'phys-mittlere-geschwindigkeit']) {
    await page.goto(`./#/karten/${COURSE}/${card}`)
    await expect(page.getByTestId('motion-figure').first()).toBeVisible()
    await expectCleanPage(page, card)
  }
  expect(errors).toEqual([])
})
