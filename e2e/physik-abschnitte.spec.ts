import { type Page, expect, test } from '@playwright/test'
import { PHYS_CALCS, physCourseEngine } from '../src/engine/phys/engine.ts'
import { formatText } from '../src/engine/quantity/numberDe.ts'
import type { Rational } from '../src/engine/rational.ts'
import type { Level } from '../src/engine/tasks/taskNumber.ts'

// Physik 1, Tätigkeit „Bewegungen“, Baustein „Bewegung in Abschnitten“ (M10 Schritt 2b-2): Kästchen auf der Seite der Tätigkeit,
// Aufgaben geführt bis zum Bild „Bewegung abspielen“ mit Abschnitten (gestrichelte Grenzen, Nummer in der Anzeige, a-t-Diagramm),
// Skizzen als Antworten („Welches v-t-Diagramm passt?“ mit falscher Skizze und Rückmeldung), Fallschirm senkrecht, Fahrt mit zwei
// Grenzen (Treppe ohne a-t-Diagramm), frei rechnen mit dem Fehler „größere Grenze“, Lernkarten.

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

test('Seite der Tätigkeit: Baustein „Bewegung in Abschnitten“ angekreuzt, allein in allen Stufen spielbar', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto(`./#/thema/${COURSE}`)
  await expect(page.getByRole('checkbox', { name: 'Bewegung in Abschnitten', exact: true })).toBeChecked()
  for (const name of ['Gleichförmige Bewegung', 'Beschleunigen und Bremsen', 'Freier Fall und senkrechter Wurf', 'Einholen und Treffen']) await page.getByRole('checkbox', { name, exact: true }).uncheck()
  const levels = page.getByRole('radio', { name: /^(Grundlagen|Vertiefung|Klausurniveau):/ })
  for (const i of [0, 1, 2]) await expect(levels.nth(i)).toBeEnabled()
  await expect(page.getByTestId('example')).not.toContainText('Wird geladen')
  await expectCleanPage(page, 'Tätigkeit nur Abschnitte')
  expect(errors).toEqual([])
})

test('Skizze als Antwort: falsches v-t-Diagramm mit Rückmeldung, dann das Bild mit Abschnitten und a-t-Diagramm', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto(`./#/ueben/${COURSE}/${seedOf('abschnitte:2:strecke', 2)}`)
  await expect(page.locator('#question')).toBeVisible()
  // vier Skizzen als Antworten, jede mit Namen für Vorlesehilfen
  await expect(answers(page).getByTestId('motion-sketch')).toHaveCount(4)
  await expectCleanPage(page, 'Skizze')
  const wrong = answers(page).filter({ has: page.locator('[data-shape="a"]') })
  await wrong.click()
  await expect(wrongFeedback(page)).toBeVisible()
  await page.getByRole('button', { name: 'Warum ist das falsch?' }).click()
  await expect(page.getByText(/Stufen gehören ins/).first()).toBeVisible()
  await solveWholeTask(page)
  const figure = page.getByTestId('motion-figure')
  await expect(figure).toHaveAttribute('data-sections', '3')
  await expect(figure.getByTestId('motion-at')).toBeVisible()
  await expect(figure.getByTestId('motion-xt').locator('[data-section]')).toHaveCount(2)
  await expect(figure.getByTestId('motion-section')).toHaveText('Abschnitt 3')
  await page.getByRole('button', { name: 'Auf Anfang' }).click()
  await expect(figure.getByTestId('motion-section')).toHaveText('Abschnitt 1')
  await expectCleanPage(page, 'Bild mit Abschnitten')
  expect(errors).toEqual([])
})

test('Klausurniveau: Fallschirm senkrecht mit a-t-Skizze, Rakete, Höchstgeschwindigkeit; Fahrt mit zwei Grenzen als Treppe', async ({ page }) => {
  const errors = collectErrors(page)
  for (const [form, level] of [
    ['abschnitte:3:fallschirm:zeit', 3],
    ['abschnitte:3:rakete:flugzeit', 3],
    ['abschnitte:3:hoechst:v', 3],
    ['fahrt-grenzen:2:mittel', 2],
    ['fahrt-grenzen:3:vorsprung', 3],
  ] as const) {
    await page.goto(`./#/ueben/${COURSE}/${seedOf(form, level)}`)
    await expect(page.locator('#question')).toBeVisible()
    await expectCleanPage(page, form)
    await solveWholeTask(page)
    const figure = page.getByTestId('motion-figure')
    if (form.startsWith('abschnitte')) {
      await expect(figure.getByTestId('motion-at')).toBeVisible()
      if (!form.includes('hoechst')) await expect(figure.getByTestId('motion-track')).toHaveAttribute('data-orientation', 'vertical')
    } else {
      await expect(figure.getByTestId('motion-at')).toHaveCount(0)
      if (form.includes(':3:')) await expect(figure).toHaveAttribute('data-bodies', '2')
      else await expect(figure.getByTestId('motion-vt').locator('[data-section]').first()).toBeAttached()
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

test('Frei: Fahrt mit zwei Grenzen, mit der größeren Grenze gerechnet, als typischer Fehler genannt, dann richtig mit Bild', async ({ page }) => {
  const errors = collectErrors(page)
  let ref = ''
  for (let seed = 10001; seed < 60000 && !ref; seed++) {
    const calc = PHYS_CALCS.generatedCalc(COURSE, { level: 1, seed })!
    if (!calc.form.startsWith('fahrt-grenzen:1:zeit')) continue
    const answer = engine.prepareFree({ level: 1, seed }).quantity!.answer
    const wrong = answer.wrongs.find((w) => w.rule === 'phys-abs-groessere-grenze')
    if (wrong && !formatText(wrong.value).includes('10') && !formatText(answer.value).includes('10')) ref = `1-${seed}`
  }
  const [level, seed] = ref.split('-').map(Number)
  const answer = engine.prepareFree({ level: level as Level, seed }).quantity!.answer
  const unit = answer.units!.find((u) => u.latex === answer.unit)!
  await page.goto(`./#/frei/${COURSE}/${ref}`)
  await expect(pad(page)).toBeVisible()
  await expectCleanPage(page, 'frei zwei Grenzen')
  await typeNumber(page, answer.wrongs.find((w) => w.rule === 'phys-abs-groessere-grenze')!.value)
  await page.getByRole('group', { name: 'Einheit' }).getByRole('button', { name: unit.words }).click()
  await pad(page).getByRole('button', { name: 'Prüfen' }).click()
  await expect(page.getByText('Nicht ganz.', { exact: true })).toBeVisible()
  await expect(page.getByText(/^Typischer Fehler:/)).toBeVisible()
  await typeNumber(page, answer.value)
  await pad(page).getByRole('button', { name: 'Prüfen' }).click()
  await expect(page.getByText('Richtig!', { exact: true })).toBeVisible()
  await expect(page.getByTestId('motion-figure')).toHaveAttribute('data-sections', '2')
  await expectCleanPage(page, 'frei gelöst')
  expect(errors).toEqual([])
})

test('Lernkarten des Bausteins zeigen das Bild mit Abschnitten', async ({ page }) => {
  const errors = collectErrors(page)
  for (const card of ['phys-abschnitte', 'phys-abschnitte-diagramme', 'phys-abschnitte-senkrecht', 'phys-fahrt-grenzen']) {
    await page.goto(`./#/karten/${COURSE}/${card}`)
    await expect(page.getByTestId('motion-figure').first()).toBeVisible()
    await expectCleanPage(page, card)
  }
  expect(errors).toEqual([])
})
