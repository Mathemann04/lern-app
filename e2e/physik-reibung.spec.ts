import { type Page, expect, test } from '@playwright/test'
import { PHYS_CALCS, physCourseEngine } from '../src/engine/phys/engine.ts'
import { formatText } from '../src/engine/quantity/numberDe.ts'
import type { Rational } from '../src/engine/rational.ts'
import type { Level } from '../src/engine/tasks/taskNumber.ts'

// Physik 1, Tätigkeit „Kräfte“, Baustein „Reibung“ (M10 Schritt 3c-2): Kästchen auf der Seite der Tätigkeit, geführte Aufgaben mit
// dem Bild „Reibungskraft gegen Zugkraft“ (in den Schritten nur das Gegebene, beim Ergebnis Freikörperbild, Diagramm und der Regler
// „Kraft verändern“: bis zur größten Haftreibung haftet der Körper, darüber gleitet er; „Kraft langsam steigern“, mit „Bewegung
// reduzieren“ sofort am Ende), Messung als Diagramm in der Aufgabe, frei rechnen, Lernkarten.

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

test('Seite der Tätigkeit: Baustein „Reibung“ angekreuzt, allein in allen Stufen spielbar, frei wählbar', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto(`./#/thema/${COURSE}`)
  await expect(page.getByRole('checkbox', { name: 'Reibung', exact: true })).toBeChecked()
  for (const name of ['Freikörperbild', 'Newtons Axiome', 'Kraft und Beschleunigung', 'Gewicht und Gravitation', 'Kräfte addieren und zerlegen', 'Seile und Rollen', 'Federn', 'Schiefe Ebene'])
    await page.getByRole('checkbox', { name, exact: true }).uncheck()
  const levels = page.getByRole('radio', { name: /^(Grundlagen|Vertiefung|Klausurniveau):/ })
  for (const i of [0, 1, 2]) await expect(levels.nth(i)).toBeEnabled()
  await expect(page.getByRole('radio', { name: /Selbst eintippen/ })).toBeEnabled()
  await expect(page.getByTestId('example')).not.toContainText('Wird geladen')
  await expectCleanPage(page, 'Tätigkeit nur Reibung')
  expect(errors).toEqual([])
})

test('Geführt: Reibung bei wachsender Zugkraft, im Schritt nur Gegebenes, im Ergebnis Diagramm und Regler', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto(`./#/ueben/${COURSE}/${seedOf('rb:2:zugkraft:haftet', 2)}`)
  await expect(page.locator('#question')).toBeVisible()
  const first = page.getByTestId('force-figure').first()
  await expect(first).toBeVisible()
  await expect(first.locator('[data-arrow]')).toHaveCount(2)
  await expect(first.locator('[data-arrow="fg"]')).toBeAttached()
  await expect(first.locator('[data-arrow="f"]')).toBeAttached()
  await expect(page.getByTestId('force-pull')).toHaveCount(0)
  await expectCleanPage(page, 'Zugkraft Frage')
  await solveWholeTask(page)
  const pull = page.getByTestId('force-pull')
  await expect(pull).toHaveAttribute('data-state', 'haftet')
  const start = await pull.getAttribute('data-force')
  for (const id of ['fg', 'fn', 'fr', 'f']) await expect(pull.locator(`[data-arrow="${id}"]`)).toBeAttached()
  await expect(pull.getByTestId('pull-chart').getByTestId('function-graph')).toBeVisible()
  await expect(pull.getByTestId('pull-readout')).toContainText('RH')
  // stärker als die größte Haftreibung: Er gleitet, Pfeil für a erscheint
  const slider = pull.getByTestId('pull-slider')
  await slider.fill(String(await slider.getAttribute('max')))
  await expect(pull).toHaveAttribute('data-state', 'gleitet')
  await expect(pull.locator('[data-motion="a"]')).toBeAttached()
  await expectCleanPage(page, 'Zugkraft Regler stark')
  // ohne Kraft: keine Reibung
  await slider.fill('0')
  await expect(pull).toHaveAttribute('data-state', 'ruht')
  await expect(pull.locator('[data-arrow="fr"]')).toHaveCount(0)
  // zurück auf die Kraft der Aufgabe
  await pull.getByRole('button', { name: /^Zurück auf/ }).click()
  await expect(pull).toHaveAttribute('data-force', start!)
  await expect(pull).toHaveAttribute('data-state', 'haftet')
  // „Kraft langsam steigern“ läuft bis zum Ende und reißt den Körper los
  await pull.getByRole('button', { name: 'Kraft langsam steigern' }).click()
  await expect(pull).toHaveAttribute('data-state', 'gleitet', { timeout: 8000 })
  await expect(pull.getByRole('button', { name: 'Kraft langsam steigern' })).toBeEnabled({ timeout: 8000 })
  expect(errors).toEqual([])
})

test('Geführt: mit „Bewegung reduzieren“ steht der Regler nach „Kraft langsam steigern“ gleich am Ende', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(`./#/ueben/${COURSE}/${seedOf('rb:1:losreissen', 1)}`)
  await solveWholeTask(page)
  const pull = page.getByTestId('force-pull')
  await expect(pull).toHaveAttribute('data-state', 'haftet')
  await pull.getByRole('button', { name: 'Kraft langsam steigern' }).click()
  await expect(pull).toHaveAttribute('data-state', 'gleitet')
  await expect(pull).toHaveAttribute('data-force', Number(await pull.getByTestId('pull-slider').getAttribute('max')).toFixed(3))
})

test('Geführt: alle Arten bis zum Ergebnis mit Bild, die Messung als Diagramm schon in der Aufgabe', async ({ page }) => {
  const errors = collectErrors(page)
  for (const [form, level] of [
    ['rb:1:gleiten:roll', 1],
    ['rb:1:messen', 1],
    ['rb:2:ausgleiten', 2],
    ['rb:2:rollwagen', 2],
    ['rb:3:ruck', 3],
    ['rb:3:diagramm', 3],
    ['rb:3:abs', 3],
    ['rb-s:1:normal:drueck', 1],
    ['rb-s:2:los:zieh', 2],
    ['rb-s:3:gleichfoermig:drueck', 3],
    ['rb-s:3:winkel', 3],
  ] as const) {
    await page.goto(`./#/ueben/${COURSE}/${seedOf(form, level)}`)
    await expect(page.locator('#question')).toBeVisible()
    if (form === 'rb:3:diagramm') await expect(page.getByTestId('function-graph').first()).toBeVisible()
    // schräg: Winkel im Bild
    if (form.startsWith('rb-s')) await expect(page.getByTestId('force-figure').first().locator('[data-prop="arc"]')).toHaveCount(1)
    await expectCleanPage(page, `${form} Frage`)
    await solveWholeTask(page)
    const pulled = ['rb:1:messen', 'rb:3:ruck', 'rb:3:diagramm', 'rb-s:2:los:zieh']
    if (pulled.includes(form)) await expect(page.getByTestId('force-pull').getByTestId('pull-slider')).toBeVisible()
    else await expect(page.getByTestId('force-figure').last()).toBeVisible()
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

test('Frei: Haftreibung als Höchstwert genommen wird als typischer Fehler genannt, dann richtig mit dem Regler', async ({ page }) => {
  const errors = collectErrors(page)
  const ref = freeRef('rb:2:zugkraft:haftet', 2, 'phys-rol-haft-maximal')
  const [level, seed] = ref.split('-').map(Number)
  const answer = engine.prepareFree({ level: level as Level, seed }).quantity!.answer
  const unit = answer.units!.find((u) => u.latex === answer.unit)!
  await page.goto(`./#/frei/${COURSE}/${ref}`)
  await expect(pad(page)).toBeVisible()
  await expectCleanPage(page, 'frei Reibung')
  await typeNumber(page, answer.wrongs.find((w) => w.rule === 'phys-rol-haft-maximal')!.value)
  await page.getByRole('group', { name: 'Einheit' }).getByRole('button', { name: unit.words, exact: true }).click()
  await pad(page).getByRole('button', { name: 'Prüfen' }).click()
  await expect(page.getByText('Nicht ganz.', { exact: true })).toBeVisible()
  await expect(page.getByText(/^Typischer Fehler:/)).toBeVisible()
  await typeNumber(page, answer.value)
  await pad(page).getByRole('button', { name: 'Prüfen' }).click()
  await expect(page.getByText('Richtig!', { exact: true })).toBeVisible()
  await expect(page.getByTestId('force-pull').first().getByTestId('pull-slider')).toBeVisible()
  await expectCleanPage(page, 'frei gelöst')
  expect(errors).toEqual([])
})

test('Frei: Reibungszahl aus dem Diagramm ohne Einheit eintippen, das Diagramm steht in der Aufgabe', async ({ page }) => {
  const errors = collectErrors(page)
  const ref = freeRef('rb:3:diagramm:haft', 3, 'phys-rb-haft-gleit-vertauscht')
  const [level, seed] = ref.split('-').map(Number)
  const answer = engine.prepareFree({ level: level as Level, seed }).quantity!.answer
  expect(answer.units).toBeUndefined()
  await page.goto(`./#/frei/${COURSE}/${ref}`)
  await expect(pad(page)).toBeVisible()
  await expect(page.getByTestId('function-graph').first()).toBeVisible()
  await typeNumber(page, answer.value)
  await pad(page).getByRole('button', { name: 'Prüfen' }).click()
  await expect(page.getByText('Richtig!', { exact: true })).toBeVisible()
  await expectCleanPage(page, 'frei Diagramm')
  expect(errors).toEqual([])
})

test('Lernkarten des Bausteins zeigen das Bild', async ({ page }) => {
  const errors = collectErrors(page)
  for (const card of ['phys-reibungsarten', 'phys-reibung-zugkraft', 'phys-reibung-bremsen', 'phys-reibung-schraeg']) {
    await page.goto(`./#/karten/${COURSE}/${card}`)
    await expect(page.getByTestId('force-figure').first()).toBeVisible()
    await expectCleanPage(page, card)
  }
  expect(errors).toEqual([])
})
