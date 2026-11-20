import { type Page, expect, test } from '@playwright/test'
import { PHYS_CALCS, physCourseEngine } from '../src/engine/phys/engine.ts'
import { formatText } from '../src/engine/quantity/numberDe.ts'
import type { Rational } from '../src/engine/rational.ts'
import type { Level } from '../src/engine/tasks/taskNumber.ts'

// Physik 1, Tätigkeit „Bewegungen“, Baustein „Einholen und Treffen“ (M10 Schritt 2b-1): Kästchen auf der Seite der Tätigkeit,
// Aufgaben geführt bis zum Bild „Bewegung abspielen“ mit zwei Körpern (zwei Spuren, Namen darüber, Treffpunkt im x-t-Diagramm
// erst, wenn die Zeit dort ist), Anfahren aus dem Stand mit Pfeil für a, Fahrplan mit Uhrzeit, frei rechnen mit dem
// Fehler „Geschwindigkeiten addiert“, Lernkarten.

const COURSE = 'phys-bewegung'

// erste Aufgabennummer, deren Form so beginnt (die Engine aus src/ rechnet sie aus)
function seedOf(form: string, level: Level): string {
  for (let seed = 10001; seed < 40000; seed++) if (PHYS_CALCS.generatedCalc(COURSE, { level, seed })!.form.startsWith(form)) return `${level}-${seed}`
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

test('Seite der Tätigkeit: Baustein „Einholen und Treffen“ angekreuzt, allein in allen Stufen spielbar', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto(`./#/thema/${COURSE}`)
  await expect(page.getByRole('checkbox', { name: 'Einholen und Treffen', exact: true })).toBeChecked()
  for (const name of ['Gleichförmige Bewegung', 'Beschleunigen und Bremsen', 'Freier Fall und senkrechter Wurf']) await page.getByRole('checkbox', { name, exact: true }).uncheck()
  const levels = page.getByRole('radio', { name: /^(Grundlagen|Vertiefung|Klausurniveau):/ })
  for (const i of [0, 1, 2]) await expect(levels.nth(i)).toBeEnabled()
  await expect(page.getByTestId('example')).not.toContainText('Wird geladen')
  await expectCleanPage(page, 'Tätigkeit nur Einholen')
  expect(errors).toEqual([])
})

test('Geführt bis zum Bild mit zwei Körpern: zwei Spuren, Namen, Treffpunkt erst beim Treffen', async ({ page }) => {
  const errors = collectErrors(page)
  for (const [form, level] of [
    ['einholen:1:treffen:zeit', 1],
    ['einholen:2:spaeter:fahrzeit', 2],
  ] as const) {
    await page.goto(`./#/ueben/${COURSE}/${seedOf(form, level)}`)
    await expect(page.locator('#question')).toBeVisible()
    await expectCleanPage(page, `${form} Frage`)
    await solveWholeTask(page)
    const figure = page.getByTestId('motion-figure')
    await expect(figure).toHaveAttribute('data-bodies', '2')
    await expect(figure).toHaveAttribute('data-state', 'done')
    await expect(figure.getByTestId('motion-track')).toHaveAttribute('data-lanes', '2')
    await expect(figure.locator('[data-lane]')).toHaveCount(2)
    await expect(figure.getByTestId('motion-legend')).toBeVisible()
    // am Ende ist der Treffpunkt markiert, am Anfang noch nicht
    await expect(figure).toHaveAttribute('data-met', 'true')
    await expect(figure.getByTestId('motion-xt').locator('[data-meet]')).toBeAttached()
    await page.getByRole('button', { name: 'Auf Anfang' }).click()
    await expect(figure).toHaveAttribute('data-met', 'false')
    await expect(figure.getByTestId('motion-xt').locator('[data-meet]')).toHaveCount(0)
    await expect(page.getByTestId('motion-readout')).toContainText('x')
    await expectCleanPage(page, `${form} mit Bild`)
  }
  expect(errors).toEqual([])
})

test('Klausurniveau: Anfahren an der Ampel mit Pfeil für a, größter Abstand, Fahrplan mit Uhrzeit', async ({ page }) => {
  const errors = collectErrors(page)
  for (const [form, level] of [
    ['einholen:3:ampel:zeit:spaeter', 3],
    ['einholen:3:vorsprung:abstand', 3],
    ['fahrplan:3:treffen:uhrzeit', 3],
  ] as const) {
    await page.goto(`./#/ueben/${COURSE}/${seedOf(form, level)}`)
    await expect(page.locator('#question')).toBeVisible()
    await expectCleanPage(page, form)
    await solveWholeTask(page)
    const figure = page.getByTestId('motion-figure')
    await expect(figure).toHaveAttribute('data-bodies', '2')
    if (form.startsWith('einholen')) await expect(figure.locator('[data-arrow="a"]')).toHaveCount(1)
    else await expect(page.getByTestId('motion-readout')).toContainText('Uhr')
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

test('Frei: beim Einholen die Geschwindigkeiten addiert, als typischer Fehler genannt, dann richtig mit Bild', async ({ page }) => {
  const errors = collectErrors(page)
  let ref = ''
  for (let seed = 10001; seed < 40000 && !ref; seed++) {
    const calc = PHYS_CALCS.generatedCalc(COURSE, { level: 1, seed })!
    if (!calc.form.startsWith('einholen:1:einholen:zeit')) continue
    const answer = engine.prepareFree({ level: 1, seed }).quantity!.answer
    const wrong = answer.wrongs.find((w) => w.rule === 'phys-ein-relativ-summe')
    if (wrong && !formatText(wrong.value).includes('10') && !formatText(answer.value).includes('10')) ref = `1-${seed}`
  }
  const [level, seed] = ref.split('-').map(Number)
  const answer = engine.prepareFree({ level: level as Level, seed }).quantity!.answer
  const unit = answer.units!.find((u) => u.latex === answer.unit)!
  await page.goto(`./#/frei/${COURSE}/${ref}`)
  await expect(pad(page)).toBeVisible()
  await expectCleanPage(page, 'frei Einholen')
  await typeNumber(page, answer.wrongs.find((w) => w.rule === 'phys-ein-relativ-summe')!.value)
  await page.getByRole('group', { name: 'Einheit' }).getByRole('button', { name: unit.words }).click()
  await pad(page).getByRole('button', { name: 'Prüfen' }).click()
  await expect(page.getByText('Nicht ganz.', { exact: true })).toBeVisible()
  await expect(page.getByText(/^Typischer Fehler:/)).toBeVisible()
  await typeNumber(page, answer.value)
  await pad(page).getByRole('button', { name: 'Prüfen' }).click()
  await expect(page.getByText('Richtig!', { exact: true })).toBeVisible()
  await expect(page.getByTestId('motion-track')).toHaveAttribute('data-lanes', '2')
  await expectCleanPage(page, 'frei gelöst')
  expect(errors).toEqual([])
})

test('Lernkarten des Bausteins zeigen zwei Körper', async ({ page }) => {
  const errors = collectErrors(page)
  for (const card of ['phys-treffen', 'phys-ortsfunktionen-gleichsetzen', 'phys-einholen-anfahren']) {
    await page.goto(`./#/karten/${COURSE}/${card}`)
    await expect(page.getByTestId('motion-figure').first()).toBeVisible()
    await expect(page.getByTestId('motion-figure').first()).toHaveAttribute('data-bodies', '2')
    await expectCleanPage(page, card)
  }
  expect(errors).toEqual([])
})
