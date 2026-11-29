import { type Page, expect, test } from '@playwright/test'
import { PHYS_CALCS, physCourseEngine } from '../src/engine/phys/engine.ts'
import { formatText } from '../src/engine/quantity/numberDe.ts'
import type { Rational } from '../src/engine/rational.ts'
import type { Level } from '../src/engine/tasks/taskNumber.ts'

// Physik 1, Tätigkeit „Kräfte“, Baustein „Federn“ (M10 Schritt 3b-3): Kästchen auf der Seite der Tätigkeit, geführte Aufgaben mit
// dem Bild „Ersatzfeder“ (in den Schritten entspannte Federn ohne Federkräfte, beim Ergebnis gedehnt mit der Ersatzfeder daneben,
// „Last anhängen“ mit Kraft und Auslenkung, mit „Bewegung reduzieren“ sofort am Ende), Kennlinie als Diagramm, Gummiband an beiden
// Enden, Kraftmesser zwischen zwei Lasten, frei rechnen, Lernkarten.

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

test('Seite der Tätigkeit: Baustein „Federn“ angekreuzt, allein in allen Stufen spielbar, frei wählbar', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto(`./#/thema/${COURSE}`)
  await expect(page.getByRole('checkbox', { name: 'Federn', exact: true })).toBeChecked()
  for (const name of ['Freikörperbild', 'Newtons Axiome', 'Kraft und Beschleunigung', 'Gewicht und Gravitation', 'Kräfte addieren und zerlegen', 'Seile und Rollen']) await page.getByRole('checkbox', { name, exact: true }).uncheck()
  const levels = page.getByRole('radio', { name: /^(Grundlagen|Vertiefung|Klausurniveau):/ })
  for (const i of [0, 1, 2]) await expect(levels.nth(i)).toBeEnabled()
  await expect(page.getByRole('radio', { name: /Selbst eintippen/ })).toBeEnabled()
  await expect(page.getByTestId('example')).not.toContainText('Wird geladen')
  await expectCleanPage(page, 'Tätigkeit nur Federn')
  expect(errors).toEqual([])
})

test('Geführt: Federn parallel, im Schritt entspannt ohne Federkräfte, im Ergebnis mit Ersatzfeder und „Last anhängen“', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto(`./#/ueben/${COURSE}/${seedOf('ers:2:parallel-last:kraft', 2)}`)
  await expect(page.locator('#question')).toBeVisible()
  const first = page.getByTestId('force-figure').first()
  await expect(first).toBeVisible()
  await expect(first.locator('[data-prop="spring"]')).toHaveCount(2)
  await expect(first.locator('[data-arrow]')).toHaveCount(1)
  await expect(first.locator('[data-spring*="ges"]')).toHaveCount(0)
  await expect(page.getByTestId('force-play')).toHaveCount(0)
  await expectCleanPage(page, 'parallel Frage')
  await solveWholeTask(page)
  const play = page.getByTestId('force-play')
  // das Ergebnis zeigt zuerst die gedehnten Federn, „Last anhängen“ spielt von vorn
  await expect(play).toHaveAttribute('data-state', 'done')
  await expect(play.locator('[data-prop="spring"]')).toHaveCount(3)
  await expect(play.locator('[data-spring*="ges"]')).toHaveCount(1)
  for (const id of ['g', 'f1', 'f2', 'eg', 'ef']) await expect(play.locator(`[data-arrow="${id}"]`)).toBeAttached()
  await play.getByRole('button', { name: 'Auf Anfang' }).click()
  await expect(play).toHaveAttribute('data-state', 'start')
  await expect(play.getByTestId('play-readout')).toHaveAttribute('data-force', '0.000')
  await play.getByRole('button', { name: 'Last anhängen' }).click()
  await expect(play).toHaveAttribute('data-state', 'done', { timeout: 8000 })
  await expect(play.getByTestId('play-readout')).not.toHaveAttribute('data-force', '0.000')
  await play.getByTestId('play-slider').fill('500')
  await expect(play).toHaveAttribute('data-state', 'pause')
  await expect(page.getByText('Last verschieben')).toBeVisible()
  await expectCleanPage(page, 'parallel fertig')
  expect(errors).toEqual([])
})

test('Geführt: mit „Bewegung reduzieren“ springt „Last anhängen“ ans Ende', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(`./#/ueben/${COURSE}/${seedOf('ers:1:reihe-d', 1)}`)
  await solveWholeTask(page)
  const play = page.getByTestId('force-play')
  await play.getByRole('button', { name: 'Auf Anfang' }).click()
  await play.getByRole('button', { name: 'Last anhängen' }).click()
  await expect(play).toHaveAttribute('data-state', 'done')
})

test('Geführt: Kennlinie, Messreihe, Gummiband, Kraftmesser, gemischte Federn bis zum Ergebnis mit Bild', async ({ page }) => {
  const errors = collectErrors(page)
  for (const [form, level] of [
    ['fed:2:kennlinie', 2],
    ['fed:3:messreihe', 3],
    ['fed:2:enden', 2],
    ['fed:3:rollen', 3],
    ['fed:3:kennlinien', 3],
    ['ers:3:gemischt:auto', 3],
    ['ers:3:zerschneiden', 3],
    ['ers:3:auslegen', 3],
  ] as const) {
    await page.goto(`./#/ueben/${COURSE}/${seedOf(form, level)}`)
    await expect(page.locator('#question')).toBeVisible()
    // Kennlinie: das Diagramm steht unter der Aufgabe, mit Namen der Achsen
    if (form.includes('kennlinie')) {
      const graph = page.getByTestId('function-graph').first()
      await expect(graph).toBeVisible()
      await expect(graph.locator('[data-axis="x"]')).toBeVisible()
      await expect(graph.locator('[data-axis="y"]')).toBeVisible()
    }
    await expectCleanPage(page, `${form} Frage`)
    await solveWholeTask(page)
    if (form === 'fed:3:messreihe' || form === 'fed:2:kennlinie') await expect(page.getByTestId('function-graph').last()).toBeVisible()
    else await expect(page.getByTestId('force-play').getByRole('button', { name: 'Last anhängen' })).toBeVisible()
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

// erste Aufgabe einer Form, deren Lösung und Fehlerwert ohne Zehnerpotenz eintippbar sind
function freeRef(form: string, level: Level, rule: string): string {
  for (let seed = 10001; seed < 60000; seed++) {
    if (!PHYS_CALCS.generatedCalc(COURSE, { level, seed })!.form.startsWith(form)) continue
    const answer = engine.prepareFree({ level, seed }).quantity!.answer
    const wrong = answer.wrongs.find((w) => w.rule === rule)
    if (wrong && !formatText(wrong.value).includes('10') && !formatText(answer.value).includes('10')) return `${level}-${seed}`
  }
  throw new Error(`Keine freie Aufgabe ${form} mit ${rule}`)
}

test('Frei: Federn in Reihe wie parallel addiert als typischer Fehler genannt, dann richtig mit dem Bild', async ({ page }) => {
  const errors = collectErrors(page)
  const ref = freeRef('ers:1:reihe-d', 1, 'phys-fed-reihe-wie-parallel')
  const [level, seed] = ref.split('-').map(Number)
  const answer = engine.prepareFree({ level: level as Level, seed }).quantity!.answer
  const unit = answer.units!.find((u) => u.latex === answer.unit)!
  await page.goto(`./#/frei/${COURSE}/${ref}`)
  await expect(pad(page)).toBeVisible()
  await expectCleanPage(page, 'frei Federn')
  await typeNumber(page, answer.wrongs.find((w) => w.rule === 'phys-fed-reihe-wie-parallel')!.value)
  await page.getByRole('group', { name: 'Einheit' }).getByRole('button', { name: unit.words, exact: true }).click()
  await pad(page).getByRole('button', { name: 'Prüfen' }).click()
  await expect(page.getByText('Nicht ganz.', { exact: true })).toBeVisible()
  await expect(page.getByText(/^Typischer Fehler:/)).toBeVisible()
  await typeNumber(page, answer.value)
  await pad(page).getByRole('button', { name: 'Prüfen' }).click()
  await expect(page.getByText('Richtig!', { exact: true })).toBeVisible()
  await expect(page.getByTestId('force-play').first().getByRole('button', { name: 'Last anhängen' })).toBeVisible()
  await expectCleanPage(page, 'frei gelöst')
  expect(errors).toEqual([])
})

test('Lernkarten des Bausteins zeigen das Bild bzw. die Kennlinie', async ({ page }) => {
  const errors = collectErrors(page)
  for (const card of ['phys-hooke', 'phys-kennlinie', 'phys-feder-enden', 'phys-ersatzfeder']) {
    await page.goto(`./#/karten/${COURSE}/${card}`)
    if (card === 'phys-kennlinie') await expect(page.getByTestId('function-graph').first()).toBeVisible()
    else await expect(page.getByTestId('force-figure').first()).toBeVisible()
    await expectCleanPage(page, card)
  }
  expect(errors).toEqual([])
})
