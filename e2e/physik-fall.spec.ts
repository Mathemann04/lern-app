import { type Page, expect, test } from '@playwright/test'
import { PHYS_CALCS, physCourseEngine } from '../src/engine/phys/engine.ts'
import { formatText } from '../src/engine/quantity/numberDe.ts'
import type { Rational } from '../src/engine/rational.ts'
import type { Level } from '../src/engine/tasks/taskNumber.ts'

// Physik 1, Tätigkeit „Bewegungen“, Baustein „Freier Fall und senkrechter Wurf“ (M10 Schritt 2a-3): Kästchen auf der Seite der
// Tätigkeit, Aufgaben geführt bis zum senkrechten Bild „Bewegung abspielen“ (Achse z nach oben, Boden, Pfeil für a immer nach
// unten, Pfeil für v nach oben bzw. unten), Klausurniveau mit quadratischer Gleichung (auch beim Bremsen), frei rechnen mit dem
// Vorzeichenfehler, Lernkarten.

const COURSE = 'phys-bewegung'

// erste Aufgabennummer, deren Form so beginnt (die Engine aus src/ rechnet sie aus)
function seedOf(form: string, level: Level): string {
  for (let seed = 10001; seed < 30000; seed++) if (PHYS_CALCS.generatedCalc(COURSE, { level, seed })!.form.startsWith(form)) return `${level}-${seed}`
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

test('Seite der Tätigkeit: Baustein „Freier Fall und senkrechter Wurf“ angekreuzt, allein in allen Stufen spielbar', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto(`./#/thema/${COURSE}`)
  await expect(page.getByRole('checkbox', { name: 'Freier Fall und senkrechter Wurf', exact: true })).toBeChecked()
  await page.getByRole('checkbox', { name: 'Gleichförmige Bewegung', exact: true }).uncheck()
  await page.getByRole('checkbox', { name: 'Beschleunigen und Bremsen', exact: true }).uncheck()
  const levels = page.getByRole('radio', { name: /^(Grundlagen|Vertiefung|Klausurniveau):/ })
  for (const i of [0, 1, 2]) await expect(levels.nth(i)).toBeEnabled()
  await expect(page.getByTestId('example')).not.toContainText('Wird geladen')
  await expectCleanPage(page, 'Tätigkeit nur Fall')
  expect(errors).toEqual([])
})

test('Fall und Wurf geführt: senkrechtes Bild, a immer nach unten, v nach oben und nach unten', async ({ page }) => {
  const errors = collectErrors(page)
  for (const [form, level, vAtEnd] of [
    ['fall:1:h-', 1, 'down'],
    ['fall:2:aufprall-v', 2, 'down'],
    ['fall:2:gipfel-t', 2, 'none'],
    ['fall:2:v-zurueck', 2, 'down'],
  ] as const) {
    await page.goto(`./#/ueben/${COURSE}/${seedOf(form, level)}`)
    await expect(page.locator('#question')).toBeVisible()
    await expectCleanPage(page, `${form} Frage`)
    await solveWholeTask(page)
    const figure = page.getByTestId('motion-figure')
    await expect(figure).toHaveAttribute('data-state', 'done')
    await expect(figure.getByTestId('motion-track')).toHaveAttribute('data-orientation', 'vertical')
    await expect(figure.locator('[data-arrow="a"]')).toHaveAttribute('data-pointing', 'down')
    if (vAtEnd === 'none') await expect(figure.locator('[data-arrow="v"]')).toHaveCount(0)
    else await expect(figure.locator('[data-arrow="v"]')).toHaveAttribute('data-pointing', vAtEnd)
    await expect(page.getByTestId('motion-readout')).toContainText('z=')
    // beim Wurf nach oben zeigt v zu Beginn nach oben, a dagegen
    if (form !== 'fall:1:h-' && form !== 'fall:2:aufprall-v') {
      await page.getByTestId('motion-slider').fill('100')
      await expect(figure.locator('[data-arrow="v"]')).toHaveAttribute('data-pointing', 'up')
      await expect(figure.locator('[data-arrow="a"]')).toHaveAttribute('data-direction', 'gegen')
    } else await expect(figure.locator('[data-ground]')).toBeAttached()
    await expectCleanPage(page, `${form} mit Bild`)
  }
  expect(errors).toEqual([])
})

test('Klausurniveau: Wurf von einer Höhe, zwei Lösungen beim Wurf nach oben, Zeit bis zu einem Ort beim Bremsen', async ({ page }) => {
  const errors = collectErrors(page)
  for (const [form, level] of [
    ['fall:3:aufprall:ab', 3],
    ['fall:3:zwei:zurueck', 3],
    ['fall:3:gipfel', 3],
    ['beschleunigt:3:zeit:brems', 3],
  ] as const) {
    await page.goto(`./#/ueben/${COURSE}/${seedOf(form, level)}`)
    await expect(page.locator('#question')).toBeVisible()
    await expectCleanPage(page, form)
    await solveWholeTask(page)
    await expect(page.getByTestId('motion-figure')).toBeVisible()
    if (form.startsWith('fall:3:aufprall') || form.startsWith('fall:3:gipfel')) await expect(page.getByTestId('motion-figure').locator('[data-platform]')).toBeAttached()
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

test('Frei: Aufprallgeschwindigkeit ohne Minus als typischer Fehler genannt, dann richtig mit Bild', async ({ page }) => {
  const errors = collectErrors(page)
  let ref = ''
  for (let seed = 10001; seed < 40000 && !ref; seed++) {
    const calc = PHYS_CALCS.generatedCalc(COURSE, { level: 2, seed })!
    if (!calc.form.startsWith('fall:2:aufprall-v')) continue
    const answer = engine.prepareFree({ level: 2, seed }).quantity!.answer
    const wrong = answer.wrongs.find((w) => w.rule === 'phys-fall-vorzeichen')
    if (wrong && !formatText(wrong.value).includes('10') && !formatText(answer.value).includes('10')) ref = `2-${seed}`
  }
  const [level, seed] = ref.split('-').map(Number)
  const answer = engine.prepareFree({ level: level as Level, seed }).quantity!.answer
  const unit = answer.units!.find((u) => u.latex === answer.unit)!
  await page.goto(`./#/frei/${COURSE}/${ref}`)
  await expect(pad(page)).toBeVisible()
  await expectCleanPage(page, 'frei Fall')
  await typeNumber(page, answer.wrongs.find((w) => w.rule === 'phys-fall-vorzeichen')!.value)
  await page.getByRole('group', { name: 'Einheit' }).getByRole('button', { name: unit.words }).click()
  await pad(page).getByRole('button', { name: 'Prüfen' }).click()
  await expect(page.getByText('Nicht ganz.', { exact: true })).toBeVisible()
  await expect(page.getByText(/^Typischer Fehler:/)).toBeVisible()
  await typeNumber(page, answer.value)
  await pad(page).getByRole('button', { name: 'Prüfen' }).click()
  await expect(page.getByText('Richtig!', { exact: true })).toBeVisible()
  await expect(page.getByTestId('motion-track')).toHaveAttribute('data-orientation', 'vertical')
  await expectCleanPage(page, 'frei gelöst')
  expect(errors).toEqual([])
})

test('Lernkarten des Bausteins zeigen das senkrechte Bild', async ({ page }) => {
  const errors = collectErrors(page)
  for (const card of ['phys-freier-fall', 'phys-senkrechter-wurf', 'phys-zeit-quadratisch']) {
    await page.goto(`./#/karten/${COURSE}/${card}`)
    await expect(page.getByTestId('motion-figure').first()).toBeVisible()
    await expect(page.getByTestId('motion-track').first()).toHaveAttribute('data-orientation', 'vertical')
    await expectCleanPage(page, card)
  }
  expect(errors).toEqual([])
})
