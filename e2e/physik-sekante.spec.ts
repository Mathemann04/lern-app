import { type Page, expect, test } from '@playwright/test'
import { PHYS_CALCS, physCourseEngine } from '../src/engine/phys/engine.ts'
import { formatText } from '../src/engine/quantity/numberDe.ts'
import type { Rational } from '../src/engine/rational.ts'
import type { Level } from '../src/engine/tasks/taskNumber.ts'

// Physik 1, Tätigkeit „Diagramme“, Baustein „Sekante und Tangente“ (M10 Schritt 4a-2): Seite der Tätigkeit mit beiden Bausteinen,
// geführte Aufgaben mit gekrümmter Kurve und beim Ergebnis dem Bild „Sekante wird zur Tangente“ (Regler, „Q an P heranführen“ bzw.
// „Tangente wandern lassen“; mit „Bewegung reduzieren“ gleich am Ziel), frei rechnen, Lernkarten.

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

const figure = (page: Page) => page.getByTestId('secant-figure').first()

test('Seite der Tätigkeit: beide Bausteine angekreuzt, „Sekante und Tangente“ allein spielbar', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto(`./#/thema/${COURSE}`)
  await expect(page.getByRole('heading', { name: 'Diagramme', level: 1 })).toBeVisible()
  const block = page.getByRole('checkbox', { name: 'Sekante und Tangente', exact: true })
  await expect(block).toBeChecked()
  await expect(page.getByRole('checkbox', { name: 'Steigung und Fläche', exact: true })).toBeChecked()
  await page.getByRole('checkbox', { name: 'Steigung und Fläche', exact: true }).click()
  // allein angekreuzt: Üben ist ein Link (gesperrt wäre es ein Knopf)
  await expect(page.getByRole('link', { name: /üben · 1 Baustein/ })).toBeVisible()
  await expect(page.getByTestId('example')).not.toContainText('Wird geladen')
  await expectCleanPage(page, 'Tätigkeit Diagramme')
  expect(errors).toEqual([])
})

test('Geführt: mittlere Geschwindigkeit, im Schritt keine Tangente, im Ergebnis rückt Q bis auf P', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto(`./#/ueben/${COURSE}/${seedOf('sk:1:xt', 1)}`)
  await expect(page.locator('#question')).toBeVisible()
  await expect(page.getByTestId('function-graph').first()).toBeVisible()
  await expect(page.getByTestId('secant-figure')).toHaveCount(0)
  await expectCleanPage(page, 'Sekante Frage')
  await solveWholeTask(page)
  const fig = figure(page)
  await expect(fig).toHaveAttribute('data-mode', 'secant')
  await expect(fig).toHaveAttribute('data-touching', 'false')
  await expect(fig.getByTestId('secant-readout')).toContainText('Tangente in')
  // Regler: Q wandert, die Steigung der Sekante ändert sich
  const before = Number(await fig.getByTestId('secant-readout').getAttribute('data-slope'))
  const slider = fig.getByTestId('secant-slider')
  const now = Number(await slider.inputValue())
  await slider.fill(Math.abs(now - 500) > 100 ? '500' : '950')
  await expect(fig.getByTestId('secant-readout')).not.toHaveAttribute('data-slope', String(before))
  // „Q an P heranführen“ endet mit der Tangente
  await fig.getByRole('button', { name: 'Q an P heranführen' }).click()
  await expect(fig).toHaveAttribute('data-running', 'true')
  await expect(fig).toHaveAttribute('data-running', 'false', { timeout: 10000 })
  await expect(fig).toHaveAttribute('data-touching', 'true')
  const readout = fig.getByTestId('secant-readout')
  expect(Number(await readout.getAttribute('data-slope'))).toBeCloseTo(Number(await readout.getAttribute('data-tangent')), 9)
  await expectCleanPage(page, 'Sekante fertig')
  expect(errors).toEqual([])
})

test('Geführt: Moment mit dem mittleren Wert, Tangente parallel zur Sekante nur dort', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto(`./#/ueben/${COURSE}/${seedOf('sk:3:mitte', 3)}`)
  await solveWholeTask(page)
  const fig = figure(page)
  await expect(fig).toHaveAttribute('data-mode', 'tangent')
  await expect(fig).toHaveAttribute('data-parallel', 'true')
  // Anzeige mit Indizes ($P_1 P_2$, $\bar a$) ohne senkrechten Rollbalken (KaTeX ragt etwas nach unten)
  expect(await fig.getByTestId('secant-readout').evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(0)
  await fig.getByTestId('secant-slider').fill('0')
  await expect(fig).toHaveAttribute('data-parallel', 'false')
  await fig.getByRole('button', { name: 'Tangente wandern lassen' }).click()
  await expect(fig).toHaveAttribute('data-running', 'false', { timeout: 10000 })
  await expect(fig).toHaveAttribute('data-parallel', 'true')
  await expectCleanPage(page, 'Mitte fertig')
  expect(errors).toEqual([])
})

test('Geführt: mit „Bewegung reduzieren“ steht Q gleich auf P', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(`./#/ueben/${COURSE}/${seedOf('sk:2:umkehr', 2)}`)
  await solveWholeTask(page)
  const fig = figure(page)
  await fig.getByRole('button', { name: 'Q an P heranführen' }).click()
  await expect(fig).toHaveAttribute('data-running', 'false')
  await expect(fig).toHaveAttribute('data-touching', 'true')
})

// je Rechenart ein Test (alle Arten in einem wären unter voller Last zu lang)
const ALL_KINDS = {
  sekante: [
    ['sk:1:vt', 1],
    ['sk:2:einheit', 2],
    ['sk:3:ende', 3],
  ],
  tangente: [
    ['tg:1:xt', 1],
    ['tg:1:vt', 1],
    ['tg:2:wahl', 2],
    ['tg:2:umkehr', 2],
    ['tg:3:zwei', 3],
    ['tg:3:anfang', 3],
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
      const fig = figure(page)
      await expect(fig.getByTestId('secant-slider')).toBeVisible()
      if (form.startsWith('tg:') && form !== 'tg:3:zwei') await expect(fig).toHaveAttribute('data-touching', 'true')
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

test('Frei: Steigung der Sekante statt der Tangente wird als typischer Fehler genannt, dann richtig mit dem Bild', async ({ page }) => {
  const errors = collectErrors(page)
  const rule = 'phys-sek-sekante-statt-tangente'
  const ref = freeRef('tg:1:xt', 1, rule)
  const [level, seed] = ref.split('-').map(Number)
  const answer = engine.prepareFree({ level: level as Level, seed }).quantity!.answer
  const unit = answer.units!.find((u) => u.latex === answer.unit)!
  await page.goto(`./#/frei/${COURSE}/${ref}`)
  await expect(pad(page)).toBeVisible()
  await expectCleanPage(page, 'frei Tangente')
  await typeNumber(page, answer.wrongs.find((w) => w.rule === rule)!.value)
  await page.getByRole('group', { name: 'Einheit' }).getByRole('button', { name: unit.words, exact: true }).click()
  await pad(page).getByRole('button', { name: 'Prüfen' }).click()
  await expect(page.getByText('Nicht ganz.', { exact: true })).toBeVisible()
  await expect(page.getByText(/^Typischer Fehler:/)).toBeVisible()
  await typeNumber(page, answer.value)
  await pad(page).getByRole('button', { name: 'Prüfen' }).click()
  await expect(page.getByText('Richtig!', { exact: true })).toBeVisible()
  await expect(figure(page).getByTestId('secant-slider')).toBeVisible()
  await expectCleanPage(page, 'frei gelöst')
  expect(errors).toEqual([])
})

test('Lernkarten des Bausteins zeigen das Bild', async ({ page }) => {
  const errors = collectErrors(page)
  for (const card of ['phys-dia-sekante', 'phys-dia-tangente', 'phys-dia-sekante-tangente', 'phys-dia-gleichmaessig']) {
    await page.goto(`./#/karten/${COURSE}/${card}`)
    await expect(figure(page)).toBeVisible()
    await expectCleanPage(page, card)
  }
  expect(errors).toEqual([])
})
