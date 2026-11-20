import { type Page, expect, test } from '@playwright/test'
import { PHYS_CALCS, physCourseEngine } from '../src/engine/phys/engine.ts'
import { formatText } from '../src/engine/quantity/numberDe.ts'
import type { Rational } from '../src/engine/rational.ts'
import type { Level } from '../src/engine/tasks/taskNumber.ts'

// Physik 1, Tätigkeit „Kräfte“, Baustein „Kraft und Beschleunigung“ (M10 Schritt 3a-2): Kästchen auf der Seite der Tätigkeit,
// Aufgaben geführt mit Kräftebild längs der Fahrt (im Ansatz und beim Ergebnis) und „Bewegung abspielen“, Faktorfragen, frei
// rechnen mit typischem Fehler, Lernkarten.

const COURSE = 'phys-kraefte'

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

test('Seite der Tätigkeit: Baustein „Kraft und Beschleunigung“ angekreuzt, allein in allen Stufen spielbar, frei wählbar', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto(`./#/thema/${COURSE}`)
  await expect(page.getByRole('checkbox', { name: 'Kraft und Beschleunigung', exact: true })).toBeChecked()
  for (const name of ['Freikörperbild', 'Newtons Axiome']) await page.getByRole('checkbox', { name, exact: true }).uncheck()
  const levels = page.getByRole('radio', { name: /^(Grundlagen|Vertiefung|Klausurniveau):/ })
  for (const i of [0, 1, 2]) await expect(levels.nth(i)).toBeEnabled()
  await expect(page.getByRole('radio', { name: /Selbst eintippen/ })).toBeEnabled()
  await expect(page.getByTestId('example')).not.toContainText('Wird geladen')
  await expectCleanPage(page, 'Tätigkeit nur Kraft und Beschleunigung')
  expect(errors).toEqual([])
})

test('Geführt: zwei Kräfte längs der Fahrt im Bild, Ergebnis mit Kräftebild und Bewegung', async ({ page }) => {
  const errors = collectErrors(page)
  for (const [form, level, motion] of [
    ['kb:1:res-gegen', 1, false],
    ['kb:2:kraft:brems', 2, true],
    ['kb:3:widerstand', 3, true],
    ['kb:3:ausrollen', 3, true],
  ] as const) {
    await page.goto(`./#/ueben/${COURSE}/${seedOf(form, level)}`)
    await expect(page.locator('#question')).toBeVisible()
    if (form !== 'kb:2:kraft:brems') {
      const figure = page.getByTestId('force-figure')
      await expect(figure).toBeVisible()
      await expect(figure.locator('[data-arrow]').first()).toBeAttached()
    }
    await expectCleanPage(page, `${form} Frage`)
    await solveWholeTask(page)
    const result = page.getByTestId('force-figure').last()
    await expect(result).toBeVisible()
    // Bremskraft und Widerstand zeigen gegen die Fahrt
    if (form === 'kb:2:kraft:brems') await expect(result.locator('[data-arrow="f"]')).toHaveAttribute('data-angle', '180')
    if (form === 'kb:3:widerstand') {
      await expect(result.locator('[data-arrow="fa"]')).toHaveAttribute('data-angle', '0')
      await expect(result.locator('[data-arrow="fw"]')).toHaveAttribute('data-angle', '180')
    }
    if (motion) {
      const fig = page.getByTestId('motion-figure')
      await expect(fig).toHaveAttribute('data-state', 'done')
      await expect(fig.locator('[data-arrow="a"]')).toHaveAttribute('data-direction', form === 'kb:3:widerstand' ? 'mit' : 'gegen')
    } else await expect(page.getByTestId('motion-figure')).toHaveCount(0)
    await expectCleanPage(page, `${form} fertig`)
  }
  expect(errors).toEqual([])
})

test('Faktorfragen: geführt bis zum Ergebnis mit Bewegung', async ({ page }) => {
  const errors = collectErrors(page)
  for (const [form, level] of [
    ['kb-faktor:2:bremsweg-m', 2],
    ['kb-faktor:3', 3],
  ] as const) {
    await page.goto(`./#/ueben/${COURSE}/${seedOf(form, level)}`)
    await expect(page.locator('#question')).toBeVisible()
    await expectCleanPage(page, form)
    await solveWholeTask(page)
    await expect(page.getByTestId('motion-figure')).toBeVisible()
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

test('Frei: Tonnen nicht umgerechnet als typischer Fehler genannt, dann richtig mit Bild', async ({ page }) => {
  const errors = collectErrors(page)
  // eine Aufgabe, deren Fehler „Masse nicht in Kilogramm“ ohne Zehnerpotenz eintippbar ist
  let ref = ''
  for (let seed = 10001; seed < 40000 && !ref; seed++) {
    const calc = PHYS_CALCS.generatedCalc(COURSE, { level: 2, seed })!
    if (!calc.form.startsWith('kb:2:kraft')) continue
    const answer = engine.prepareFree({ level: 2, seed }).quantity!.answer
    const wrong = answer.wrongs.find((w) => w.rule === 'phys-kb-masse-nicht-kg')
    if (wrong && !formatText(wrong.value).includes('10') && !formatText(answer.value).includes('10')) ref = `2-${seed}`
  }
  const [level, seed] = ref.split('-').map(Number)
  const answer = engine.prepareFree({ level: level as Level, seed }).quantity!.answer
  const unit = answer.units!.find((u) => u.latex === answer.unit)!
  await page.goto(`./#/frei/${COURSE}/${ref}`)
  await expect(pad(page)).toBeVisible()
  await expectCleanPage(page, 'frei Kraft')
  await typeNumber(page, answer.wrongs.find((w) => w.rule === 'phys-kb-masse-nicht-kg')!.value)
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

test('Lernkarten des Bausteins zeigen Kräftebild bzw. Bewegung', async ({ page }) => {
  const errors = collectErrors(page)
  for (const [card, testId] of [
    ['phys-grundgesetz', 'force-figure'],
    ['phys-kraft-bewegung', 'motion-figure'],
    ['phys-fahrwiderstand', 'force-figure'],
    ['phys-kraft-faktor', 'motion-figure'],
  ] as const) {
    await page.goto(`./#/karten/${COURSE}/${card}`)
    await expect(page.getByTestId(testId).first()).toBeVisible()
    await expectCleanPage(page, card)
  }
  expect(errors).toEqual([])
})
