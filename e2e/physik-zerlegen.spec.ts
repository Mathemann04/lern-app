import { type Page, expect, test } from '@playwright/test'
import { PHYS_CALCS, physCourseEngine } from '../src/engine/phys/engine.ts'
import { formatText } from '../src/engine/quantity/numberDe.ts'
import type { Rational } from '../src/engine/rational.ts'
import type { Level } from '../src/engine/tasks/taskNumber.ts'

// Physik 1, Tätigkeit „Kräfte“, Baustein „Kräfte addieren und zerlegen“ (M10 Schritt 3b-1): Kästchen auf der Seite der
// Tätigkeit, Aufgaben geführt mit dem Bild „Kräfteparallelogramm und Krafteck“ (vor dem Ergebnis nur Gegebenes, beim Ergebnis
// zum Abspielen und mit „Typischen Fehler zeigen“), frei rechnen mit typischem Fehler und Bild, Lernkarten.

const COURSE = 'phys-kraefte'

// erste Aufgabennummer, deren Form so beginnt (die Engine aus src/ rechnet sie aus)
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

test('Seite der Tätigkeit: Baustein „Kräfte addieren und zerlegen“ angekreuzt, allein in allen Stufen spielbar, frei wählbar', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto(`./#/thema/${COURSE}`)
  await expect(page.getByRole('checkbox', { name: 'Kräfte addieren und zerlegen', exact: true })).toBeChecked()
  for (const name of ['Freikörperbild', 'Newtons Axiome', 'Kraft und Beschleunigung', 'Gewicht und Gravitation']) await page.getByRole('checkbox', { name, exact: true }).uncheck()
  const levels = page.getByRole('radio', { name: /^(Grundlagen|Vertiefung|Klausurniveau):/ })
  for (const i of [0, 1, 2]) await expect(levels.nth(i)).toBeEnabled()
  await expect(page.getByRole('radio', { name: /Selbst eintippen/ })).toBeEnabled()
  await expect(page.getByTestId('example')).not.toContainText('Wird geladen')
  await expectCleanPage(page, 'Tätigkeit nur Kräfte addieren und zerlegen')
  expect(errors).toEqual([])
})

test('Geführt: Bild vor dem Ergebnis ohne Lösung, beim Ergebnis Krafteck zum Abspielen und typischer Fehler', async ({ page }) => {
  const errors = collectErrors(page)
  for (const [form, level] of [
    ['zl:1:senkrecht:res', 1],
    ['zl:1:seil:seil', 1],
    ['zl:2:schraeg', 2],
    ['zl:2:durchhang', 2],
    ['zl:3:drei', 3],
    ['zl:3:unsym', 3],
    ['zl:3:schlepper', 3],
  ] as const) {
    await page.goto(`./#/ueben/${COURSE}/${seedOf(form, level)}`)
    await expect(page.locator('#question')).toBeVisible()
    // vor dem Ergebnis: Bild mit dem Gegebenen, ohne Knopf zum Abspielen
    const given = page.getByTestId('vector-figure').first()
    await expect(given).toBeVisible()
    await expect(given.getByRole('button', { name: 'Abspielen' })).toHaveCount(0)
    await expectCleanPage(page, `${form} Frage`)
    await solveWholeTask(page)
    const result = page.getByTestId('vector-figure').last()
    await expect(result).toBeVisible()
    await result.getByRole('button', { name: 'Abspielen' }).click()
    await expect(result.locator('[data-label]').first()).toBeVisible()
    if (form === 'zl:1:senkrecht:res' || form === 'zl:2:schraeg' || form === 'zl:3:drei' || form === 'zl:1:seil:seil' || form === 'zl:3:unsym') {
      const mistake = result.getByRole('button', { name: 'Typischen Fehler zeigen' })
      await mistake.click()
      await expect(result.getByRole('button', { name: 'Fehler ausblenden' })).toHaveAttribute('aria-pressed', 'true')
      await expect(result.getByText(/Typischer Fehler \(rot\)/)).toBeVisible()
    }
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

test('Frei: Beträge einfach addiert als typischer Fehler genannt, dann richtig mit Kräfteparallelogramm', async ({ page }) => {
  const errors = collectErrors(page)
  let ref = ''
  for (let seed = 10001; seed < 60000 && !ref; seed++) {
    const calc = PHYS_CALCS.generatedCalc(COURSE, { level: 1, seed })!
    if (!calc.form.startsWith('zl:1:senkrecht:res')) continue
    const answer = engine.prepareFree({ level: 1, seed }).quantity!.answer
    const wrong = answer.wrongs.find((w) => w.rule === 'phys-zl-betraege-addiert')
    if (wrong && !formatText(wrong.value).includes('10') && !formatText(answer.value).includes('10')) ref = `1-${seed}`
  }
  const [level, seed] = ref.split('-').map(Number)
  const answer = engine.prepareFree({ level: level as Level, seed }).quantity!.answer
  const unit = answer.units!.find((u) => u.latex === answer.unit)!
  await page.goto(`./#/frei/${COURSE}/${ref}`)
  await expect(pad(page)).toBeVisible()
  // das Bild der Aufgabe zeigt nur die beiden gegebenen Kräfte
  await expect(page.getByTestId('vector-figure')).toBeVisible()
  await expectCleanPage(page, 'frei Kräfte addieren')
  await typeNumber(page, answer.wrongs.find((w) => w.rule === 'phys-zl-betraege-addiert')!.value)
  await page.getByRole('group', { name: 'Einheit' }).getByRole('button', { name: unit.words, exact: true }).click()
  await pad(page).getByRole('button', { name: 'Prüfen' }).click()
  await expect(page.getByText('Nicht ganz.', { exact: true })).toBeVisible()
  await expect(page.getByText(/^Typischer Fehler:/)).toBeVisible()
  await typeNumber(page, answer.value)
  await pad(page).getByRole('button', { name: 'Prüfen' }).click()
  await expect(page.getByText('Richtig!', { exact: true })).toBeVisible()
  await expect(page.getByTestId('vector-figure').last().getByRole('button', { name: 'Abspielen' })).toBeVisible()
  await expectCleanPage(page, 'frei gelöst')
  expect(errors).toEqual([])
})

test('Lernkarten des Bausteins zeigen ihr Bild', async ({ page }) => {
  const errors = collectErrors(page)
  for (const card of ['phys-kraft-komponenten', 'phys-kraefteparallelogramm', 'phys-krafteck', 'phys-last-zwei-seile']) {
    await page.goto(`./#/karten/${COURSE}/${card}`)
    await expect(page.getByTestId('vector-figure').first()).toBeVisible()
    await expectCleanPage(page, card)
  }
  expect(errors).toEqual([])
})
