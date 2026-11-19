import { type Page, expect, test } from '@playwright/test'
import { PHYS_CALCS, physCourseEngine } from '../src/engine/phys/engine.ts'
import { formatText } from '../src/engine/quantity/numberDe.ts'
import type { Rational } from '../src/engine/rational.ts'
import type { Level } from '../src/engine/tasks/taskNumber.ts'

// Physik 1, Tätigkeit „Bewegungen“, Baustein „Beschleunigen und Bremsen“ (M10 Schritt 2a-2): Kästchen auf der Seite der
// Tätigkeit, Aufgaben geführt bis zum Bild „Bewegung abspielen“ mit Pfeil für a (beim Anfahren mit der Bewegung, beim
// Bremsen dagegen), Klausurniveau mit zwei Größen und Anhalteweg, Faktorfragen, frei rechnen mit typischem Fehler, Lernkarten.

const COURSE = 'phys-bewegung'

// erste Aufgabennummer, deren Form so beginnt (die Engine aus src/ rechnet sie aus)
function seedOf(form: string, level: Level): string {
  for (let seed = 10001; seed < 16000; seed++) if (PHYS_CALCS.generatedCalc(COURSE, { level, seed })!.form.startsWith(form)) return `${level}-${seed}`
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

test('Seite der Tätigkeit: Baustein „Beschleunigen und Bremsen“ angekreuzt, allein in allen Stufen spielbar', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto(`./#/thema/${COURSE}`)
  const box = page.getByRole('checkbox', { name: 'Beschleunigen und Bremsen', exact: true })
  await expect(box).toBeChecked()
  await page.getByRole('checkbox', { name: 'Gleichförmige Bewegung', exact: true }).uncheck()
  const levels = page.getByRole('radio', { name: /^(Grundlagen|Vertiefung|Klausurniveau):/ })
  for (const i of [0, 1, 2]) await expect(levels.nth(i)).toBeEnabled()
  await expect(page.getByTestId('example')).not.toContainText('Wird geladen')
  await expectCleanPage(page, 'Tätigkeit nur Beschleunigen')
  await page.getByRole('checkbox', { name: 'Gleichförmige Bewegung', exact: true }).check()
  expect(errors).toEqual([])
})

test('Grundlagen und Bremsen: geführt lösen, Pfeil für a mit der Bewegung bzw. dagegen', async ({ page }) => {
  const errors = collectErrors(page)
  for (const [form, level, direction] of [
    ['beschleunigt:1', 1, 'mit'],
    ['beschleunigt:2:brems', 2, 'gegen'],
    ['beschleunigt:2:an', 2, 'mit'],
  ] as const) {
    await page.goto(`./#/ueben/${COURSE}/${seedOf(form, level)}`)
    await expect(page.locator('#question')).toBeVisible()
    await expect(page.getByTestId('motion-figure')).toHaveCount(0)
    await expectCleanPage(page, `${form} Frage`)
    await solveWholeTask(page)
    const figure = page.getByTestId('motion-figure')
    await expect(figure).toHaveAttribute('data-state', 'done')
    await page.getByTestId('motion-slider').fill('500')
    await expect(figure.locator('[data-arrow="a"]')).toHaveAttribute('data-direction', direction)
    await expect(figure.locator('[data-arrow="v"]')).toBeAttached()
    await expect(page.getByTestId('motion-readout')).toContainText('a=')
    await expectCleanPage(page, `${form} mit Bild`)
  }
  expect(errors).toEqual([])
})

test('Klausurniveau: zwei Größen nacheinander, Anhalteweg, Faktorfragen', async ({ page }) => {
  const errors = collectErrors(page)
  for (const [form, level] of [
    ['beschleunigt:3:zwei:brems', 3],
    ['beschleunigt:3:anhalteweg', 3],
    ['bremsweg-faktor:2', 2],
    ['bremsweg-faktor:3', 3],
  ] as const) {
    await page.goto(`./#/ueben/${COURSE}/${seedOf(form, level)}`)
    await expect(page.locator('#question')).toBeVisible()
    await expectCleanPage(page, form)
    await solveWholeTask(page)
    await expect(page.getByTestId('motion-figure')).toBeVisible()
    await expect(page.getByTestId('motion-figure').locator('[data-arrow="a"]')).toBeAttached()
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

test('Frei: Bremsen mit a > 0 als typischer Fehler genannt, dann richtig mit Bild', async ({ page }) => {
  const errors = collectErrors(page)
  // eine Aufgabe, deren Fehler „mit a > 0 gerechnet“ ohne Zehnerpotenz eintippbar ist
  let ref = ''
  for (let seed = 10001; seed < 30000 && !ref; seed++) {
    const calc = PHYS_CALCS.generatedCalc(COURSE, { level: 2, seed })!
    if (!calc.form.startsWith('beschleunigt:2:brems')) continue
    const answer = engine.prepareFree({ level: 2, seed }).quantity!.answer
    const wrong = answer.wrongs.find((w) => w.rule === 'phys-bew-bremsen-positiv')
    if (wrong && !formatText(wrong.value).includes('10') && !formatText(answer.value).includes('10')) ref = `2-${seed}`
  }
  const [level, seed] = ref.split('-').map(Number)
  const answer = engine.prepareFree({ level: level as Level, seed }).quantity!.answer
  const unit = answer.units!.find((u) => u.latex === answer.unit)!
  await page.goto(`./#/frei/${COURSE}/${ref}`)
  await expect(pad(page)).toBeVisible()
  await expectCleanPage(page, 'frei Bremsen')
  await typeNumber(page, answer.wrongs.find((w) => w.rule === 'phys-bew-bremsen-positiv')!.value)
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

test('Lernkarten des Bausteins zeigen das Bild mit Pfeil für a', async ({ page }) => {
  const errors = collectErrors(page)
  for (const card of ['phys-beschleunigt', 'phys-bremsen', 'phys-bremsweg-faktor']) {
    await page.goto(`./#/karten/${COURSE}/${card}`)
    await expect(page.getByTestId('motion-figure').first()).toBeVisible()
    await expect(page.getByTestId('motion-figure').first().locator('[data-arrow="a"]')).toBeAttached()
    await expectCleanPage(page, card)
  }
  expect(errors).toEqual([])
})
