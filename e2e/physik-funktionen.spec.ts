import { type Page, expect, test } from '@playwright/test'
import { PHYS_CALCS, physCourseEngine } from '../src/engine/phys/engine.ts'
import { formatText } from '../src/engine/quantity/numberDe.ts'
import type { Rational } from '../src/engine/rational.ts'
import type { Level } from '../src/engine/tasks/taskNumber.ts'

// Physik 1, Tätigkeit „Bewegungen“, Baustein „Bewegungsfunktionen“ (M10 Schritt 2b-3): Kästchen auf der Seite der Tätigkeit, Ortsfunktion
// ableiten mit falscher Ableitung und Rückmeldung, Bild „Bewegung abspielen“ mit t³ (gekrümmte v-t-Kurve, schräges a-t-Diagramm), Tangente,
// Sekante, Umkehrpunkt, Messpunkte als Kreise (Tabelle in der Aufgabe), frei rechnen mit dem Fehler „Startwert vergessen“, Lernkarten.

const COURSE = 'phys-bewegung'

function seedOf(form: string, level: Level): string {
  for (let seed = 10001; seed < 60000; seed++) if (PHYS_CALCS.generatedCalc(COURSE, { level, seed })!.form.startsWith(form)) return `${level}-${seed}`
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

test('Seite der Tätigkeit: Baustein „Bewegungsfunktionen“ angekreuzt, allein in allen Stufen spielbar', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto(`./#/thema/${COURSE}`)
  await expect(page.getByRole('checkbox', { name: 'Bewegungsfunktionen', exact: true })).toBeChecked()
  for (const name of ['Gleichförmige Bewegung', 'Beschleunigen und Bremsen', 'Freier Fall und senkrechter Wurf', 'Einholen und Treffen', 'Bewegung in Abschnitten']) await page.getByRole('checkbox', { name, exact: true }).uncheck()
  const levels = page.getByRole('radio', { name: /^(Grundlagen|Vertiefung|Klausurniveau):/ })
  for (const i of [0, 1, 2]) await expect(levels.nth(i)).toBeEnabled()
  await expect(page.getByTestId('example')).not.toContainText('Wird geladen')
  await expectCleanPage(page, 'Tätigkeit nur Bewegungsfunktionen')
  expect(errors).toEqual([])
})

test('Ableiten: falsche Ableitung mit Rückmeldung, dann das Bild mit Tangente, gekrümmter v-t-Kurve und schrägem a-t-Diagramm', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto(`./#/ueben/${COURSE}/${seedOf('ortsfunktion:2:momentan', 2)}`)
  await expect(page.locator('#question')).toBeVisible()
  await expectCleanPage(page, 'Ableiten')
  // erste Antwort, die falsch ist: sie trägt einen Fehler mit Erklärung
  const count = await answers(page).count()
  for (let i = 0; i < count; i++) {
    await answers(page).nth(i).click()
    await correctFeedback(page).or(wrongFeedback(page)).waitFor()
    if (await wrongFeedback(page).isVisible()) break
  }
  if (await wrongFeedback(page).isVisible()) {
    await page.getByRole('button', { name: 'Warum ist das falsch?' }).click()
    await expect(page.getByText(/Hochzahl|ohne \$?t|Ableiten|Integrieren/).first()).toBeVisible()
  }
  await solveWholeTask(page)
  const figure = page.getByTestId('motion-figure')
  await expect(figure.getByTestId('motion-at')).toBeVisible()
  await expect(figure.getByTestId('motion-at').locator('[data-slope]')).toHaveCount(1)
  await expect(figure.getByTestId('motion-xt').locator('[data-tangent]')).toHaveCount(1)
  // auf Anfang: die Tangente erscheint erst, wenn die Zeit dort ist
  await page.getByRole('button', { name: 'Auf Anfang' }).click()
  await expect(figure.getByTestId('motion-xt').locator('[data-tangent]')).toHaveCount(0)
  await expectCleanPage(page, 'Bild mit Tangente')
  expect(errors).toEqual([])
})

test('Mittel, Umkehrpunkt, Integrieren und Messpunkte: Sekante, Umkehrpunkt, bekannter Punkt und Messpunkte im Bild', async ({ page }) => {
  const errors = collectErrors(page)
  for (const [form, level] of [
    ['ortsfunktion:2:mittel', 2],
    ['ortsfunktion:3:umkehr-ort', 3],
    ['ortsfunktion:3:schnellste', 3],
    ['integrieren:2:bedingung', 2],
    ['integrieren:3:ort', 3],
    ['messpunkte:2:zeit', 2],
    ['messpunkte:3:ort', 3],
  ] as const) {
    await page.goto(`./#/ueben/${COURSE}/${seedOf(form, level)}`)
    await expect(page.locator('#question')).toBeVisible()
    await expectCleanPage(page, form)
    await solveWholeTask(page)
    const figure = page.getByTestId('motion-figure')
    const xt = figure.getByTestId('motion-xt')
    if (form.includes('mittel')) await expect(xt.locator('[data-secant]')).toHaveCount(1)
    if (form.includes('umkehr')) await expect(xt.locator('[data-meet]')).toContainText('Umkehrpunkt')
    if (form.includes('schnellste')) await expect(xt.locator('[data-tangent]')).toHaveCount(1)
    if (form.includes('bedingung')) await expect(xt.locator('[data-point="x"]')).toHaveCount(1)
    if (form.startsWith('messpunkte:2')) {
      await expect(xt.locator('[data-point="x"]')).toHaveCount(4)
      await expect(figure.getByTestId('motion-at')).toHaveCount(0)
    }
    if (form.startsWith('messpunkte:3')) await expect(figure.getByTestId('motion-vt').locator('[data-point="v"]').first()).toBeAttached()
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

test('Frei: Geschwindigkeit integriert ohne Startort, als typischer Fehler genannt, dann richtig mit Bild', async ({ page }) => {
  const errors = collectErrors(page)
  let ref = ''
  for (let seed = 10001; seed < 60000 && !ref; seed++) {
    const calc = PHYS_CALCS.generatedCalc(COURSE, { level: 1, seed })!
    if (!calc.form.startsWith('integrieren:1:ort')) continue
    const answer = engine.prepareFree({ level: 1, seed }).quantity!.answer
    const wrong = answer.wrongs.find((w) => w.rule === 'phys-fkt-startwert-vergessen')
    if (wrong && !formatText(wrong.value).includes('10') && !formatText(answer.value).includes('10')) ref = `1-${seed}`
  }
  const [level, seed] = ref.split('-').map(Number)
  const answer = engine.prepareFree({ level: level as Level, seed }).quantity!.answer
  const unit = answer.units!.find((u) => u.latex === answer.unit)!
  await page.goto(`./#/frei/${COURSE}/${ref}`)
  await expect(pad(page)).toBeVisible()
  await expectCleanPage(page, 'frei integrieren')
  await typeNumber(page, answer.wrongs.find((w) => w.rule === 'phys-fkt-startwert-vergessen')!.value)
  await page.getByRole('group', { name: 'Einheit' }).getByRole('button', { name: unit.words, exact: true }).click()
  await pad(page).getByRole('button', { name: 'Prüfen' }).click()
  await expect(page.getByText('Nicht ganz.', { exact: true })).toBeVisible()
  await expect(page.getByText(/^Typischer Fehler:/)).toBeVisible()
  await typeNumber(page, answer.value)
  await pad(page).getByRole('button', { name: 'Prüfen' }).click()
  await expect(page.getByText('Richtig!', { exact: true })).toBeVisible()
  await expect(page.getByTestId('motion-figure').getByTestId('motion-at')).toBeVisible()
  await expectCleanPage(page, 'frei gelöst')
  expect(errors).toEqual([])
})

test('Lernkarten des Bausteins zeigen das Bild', async ({ page }) => {
  const errors = collectErrors(page)
  for (const card of ['phys-ort-ableiten', 'phys-mittel-momentan', 'phys-umkehrpunkt', 'phys-geschwindigkeit-integrieren', 'phys-messpunkte']) {
    await page.goto(`./#/karten/${COURSE}/${card}`)
    await expect(page.getByTestId('motion-figure').first()).toBeVisible()
    await expectCleanPage(page, card)
  }
  expect(errors).toEqual([])
})
