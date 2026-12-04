import { type Page, expect, test } from '@playwright/test'
import { PHYS_CALCS, physCourseEngine } from '../src/engine/phys/engine.ts'
import { formatText } from '../src/engine/quantity/numberDe.ts'
import type { Rational } from '../src/engine/rational.ts'
import type { Level } from '../src/engine/tasks/taskNumber.ts'

// Physik 1, Tätigkeit „Diagramme“, Baustein „Steigung und Fläche“ (M10 Schritt 4a-1): Seite der Tätigkeit, geführte Aufgaben mit dem
// Diagramm der Aufgabe (ohne Fläche und Dreieck) und beim Ergebnis dem Bild „Diagramm zum Verschieben“ (Regler „Zeit verschieben“,
// Steigungsdreieck bzw. Fläche, „Fläche füllen“; mit „Bewegung reduzieren“ gleich am Ende), frei rechnen, Lernkarten.

const COURSE = 'phys-diagramme'

function seedOf(form: string, level: Level): string {
  for (let seed = 10001; seed < 60000; seed++) {
    const calc = PHYS_CALCS.generatedCalc(COURSE, { level, seed })
    if (calc?.form.startsWith(form)) return `${level}-${seed}`
  }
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

const tOf = async (page: Page) => Number(await page.getByTestId('diagram-figure').getAttribute('data-t'))

test('Seite der Tätigkeit: Baustein angekreuzt, drei Stufen, frei wählbar, Beispiel', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto(`./#/thema/${COURSE}`)
  await expect(page.getByRole('heading', { name: 'Diagramme', level: 1 })).toBeVisible()
  await expect(page.getByRole('checkbox', { name: 'Steigung und Fläche', exact: true })).toBeChecked()
  const levels = page.getByRole('radio', { name: /^(Grundlagen|Vertiefung|Klausurniveau):/ })
  await expect(levels).toHaveCount(3)
  for (const i of [0, 1, 2]) await expect(levels.nth(i)).toBeEnabled()
  await expect(page.getByRole('radio', { name: /Selbst eintippen/ })).toBeEnabled()
  await expect(page.getByTestId('example')).not.toContainText('Wird geladen')
  await expectCleanPage(page, 'Tätigkeit Diagramme')
  expect(errors).toEqual([])
})

test('Geführt: ganze Strecke aus Teilflächen, im Schritt nur das Diagramm, im Ergebnis Fläche füllen und verschieben', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto(`./#/ueben/${COURSE}/${seedOf('fl:2:gesamt', 2)}`)
  await expect(page.locator('#question')).toBeVisible()
  const graph = page.getByTestId('function-graph').first()
  await expect(graph).toBeVisible()
  await expect(graph.locator('[data-area]')).toHaveCount(0)
  await expect(page.getByTestId('diagram-figure')).toHaveCount(0)
  await expectCleanPage(page, 'Teilflächen Frage')
  await solveWholeTask(page)
  const fig = page.getByTestId('diagram-figure')
  await expect(fig).toHaveAttribute('data-mode', 'area')
  await expect(fig.locator('polygon[data-area="a"]').first()).toBeAttached()
  await expect(fig.getByTestId('diagram-readout')).toContainText('Δx')
  const at = await tOf(page)
  // Regler ganz nach links: keine Fläche mehr
  const slider = fig.getByTestId('diagram-slider')
  await slider.fill('0')
  await expect(fig.locator('polygon[data-area]')).toHaveCount(0)
  // „Fläche füllen“ läuft von vorn bis zum Ergebnis der Aufgabe
  await fig.getByRole('button', { name: 'Fläche füllen' }).click()
  await expect(fig).toHaveAttribute('data-filling', 'true')
  await expect(fig).toHaveAttribute('data-filling', 'false', { timeout: 10000 })
  expect(await tOf(page)).toBeCloseTo(at, 6)
  await expect(fig.locator('polygon[data-area="a"]').first()).toBeAttached()
  await expectCleanPage(page, 'Teilflächen fertig')
  expect(errors).toEqual([])
})

test('Geführt: Steigung in einem Abschnitt, Steigungsdreieck wandert mit dem Regler', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto(`./#/ueben/${COURSE}/${seedOf('st:2:abschnitt-vt', 2)}`)
  await solveWholeTask(page)
  const fig = page.getByTestId('diagram-figure')
  await expect(fig).toHaveAttribute('data-mode', 'slope')
  await expect(fig.getByRole('button', { name: 'Fläche füllen' })).toHaveCount(0)
  await expect(fig.getByTestId('diagram-readout')).toContainText('Δv')
  const slider = fig.getByTestId('diagram-slider')
  await slider.fill('0')
  await expect(fig).toHaveAttribute('data-section', '1')
  await slider.fill('1000')
  await expect(fig).toHaveAttribute('data-section', '3')
  await expectCleanPage(page, 'Abschnitt fertig')
  expect(errors).toEqual([])
})

test('Geführt: mit „Bewegung reduzieren“ steht „Fläche füllen“ gleich am Ende', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(`./#/ueben/${COURSE}/${seedOf('fl:3:umkehr', 3)}`)
  await solveWholeTask(page)
  const fig = page.getByTestId('diagram-figure')
  const at = await tOf(page)
  await fig.getByTestId('diagram-slider').fill('0')
  await fig.getByRole('button', { name: 'Fläche füllen' }).click()
  await expect(fig).toHaveAttribute('data-filling', 'false')
  expect(await tOf(page)).toBeCloseTo(at, 6)
  // unter der Zeitachse violett (Farbe r)
  await expect(fig.locator('polygon[data-area="r"]').first()).toBeAttached()
})

// je Rechenart ein Test (alle Arten in einem wären unter voller Last zu lang)
const ALL_KINDS = {
  steigung: [
    ['st:1:xt', 1],
    ['st:1:vt', 1],
    ['st:2:abschnitt:', 2],
    ['st:3:weiter-x', 3],
    ['st:3:weiter-v', 3],
  ],
  flaeche: [
    ['fl:1:dreieck', 1],
    ['fl:1:rechteck', 1],
    ['fl:1:at', 1],
    ['fl:2:mittel', 2],
    ['fl:2:at-v', 2],
    ['fl:3:wann', 3],
  ],
} as const

for (const [kind, forms] of Object.entries(ALL_KINDS))
  test(`Geführt: alle Arten von „${kind}“ bis zum Ergebnis mit Bild und Regler`, async ({ page }) => {
    const errors = collectErrors(page)
    for (const [form, level] of forms) {
      await page.goto(`./#/ueben/${COURSE}/${seedOf(form, level)}`)
      await expect(page.locator('#question')).toBeVisible()
      await expectCleanPage(page, `${form} Frage`)
      await solveWholeTask(page)
      const fig = page.getByTestId('diagram-figure')
      await expect(fig.getByTestId('diagram-slider')).toBeVisible()
      await expect(fig).toHaveAttribute('data-mode', kind === 'steigung' ? 'slope' : 'area')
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
function freeRef(form: string, level: Level, rule: string): string {
  for (let seed = 10001; seed < 60000; seed++) {
    if (!PHYS_CALCS.generatedCalc(COURSE, { level, seed })?.form.startsWith(form)) continue
    const answer = engine.prepareFree({ level, seed }).quantity!.answer
    const wrong = answer.wrongs.find((w) => w.rule === rule)
    if (wrong && !formatText(wrong.value).includes('10') && !formatText(answer.value).includes('10')) return `${level}-${seed}`
  }
  throw new Error(`Keine freie Aufgabe ${form} mit ${rule}`)
}

test('Frei: Dreieck als Rechteck gezählt wird als typischer Fehler genannt, dann richtig mit dem Bild', async ({ page }) => {
  const errors = collectErrors(page)
  const ref = freeRef('fl:1:dreieck', 1, 'phys-dia-halb-vergessen')
  const [level, seed] = ref.split('-').map(Number)
  const answer = engine.prepareFree({ level: level as Level, seed }).quantity!.answer
  const unit = answer.units!.find((u) => u.latex === answer.unit)!
  await page.goto(`./#/frei/${COURSE}/${ref}`)
  await expect(pad(page)).toBeVisible()
  await expectCleanPage(page, 'frei Dreieck')
  await typeNumber(page, answer.wrongs.find((w) => w.rule === 'phys-dia-halb-vergessen')!.value)
  await page.getByRole('group', { name: 'Einheit' }).getByRole('button', { name: unit.words, exact: true }).click()
  await pad(page).getByRole('button', { name: 'Prüfen' }).click()
  await expect(page.getByText('Nicht ganz.', { exact: true })).toBeVisible()
  await expect(page.getByText(/^Typischer Fehler:/)).toBeVisible()
  await typeNumber(page, answer.value)
  await pad(page).getByRole('button', { name: 'Prüfen' }).click()
  await expect(page.getByText('Richtig!', { exact: true })).toBeVisible()
  await expect(page.getByTestId('diagram-figure').first().getByTestId('diagram-slider')).toBeVisible()
  await expectCleanPage(page, 'frei gelöst')
  expect(errors).toEqual([])
})

test('Lernkarten der Tätigkeit zeigen das Bild', async ({ page }) => {
  const errors = collectErrors(page)
  for (const card of ['phys-dia-steigung', 'phys-dia-flaeche', 'phys-dia-verschiebung-weg', 'phys-dia-weiter']) {
    await page.goto(`./#/karten/${COURSE}/${card}`)
    await expect(page.getByTestId('diagram-figure').first()).toBeVisible()
    await expectCleanPage(page, card)
  }
  expect(errors).toEqual([])
})
