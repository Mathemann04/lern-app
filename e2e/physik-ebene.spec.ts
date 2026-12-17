import { type Page, expect, test } from '@playwright/test'
import { PHYS_CALCS, physCourseEngine } from '../src/engine/phys/engine.ts'
import { formatText } from '../src/engine/quantity/numberDe.ts'
import type { Rational } from '../src/engine/rational.ts'
import type { Level } from '../src/engine/tasks/taskNumber.ts'

// Physik 1, Tätigkeit „Kräfte“, Baustein „Schiefe Ebene“ (M10 Schritt 3c-1): Kästchen auf der Seite der Tätigkeit, geführte
// Aufgaben mit dem Bild „Schiefe Ebene“ (in den Schritten nur Körper und Gewichtskraft, beim Ergebnis alle Kräfte mit dem Regler
// „Neigung verändern“: bis zum Grenzwinkel haftet der Körper, darüber rutscht er, „Loslassen“ lässt ihn hinabgleiten, mit
// „Bewegung reduzieren“ sofort unten), frei rechnen, Lernkarten.

const COURSE = 'phys-kraefte'

// erste Aufgabennummer, deren Form so beginnt (die Engine aus src/ rechnet sie aus). Bei der Neigung aus Maßen eine, in der beide
// Maßlinien zu sehen sind: Kürzere als 12 Bildpunkte (Höhe bei 5 % Steigung) zeigt das Bild nicht (seit 3c-2 verteilen sich die Nummern
// der Tätigkeit anders)
function seedOf(form: string, level: Level): string {
  for (let seed = 10001; seed < 60000; seed++) {
    const calc = PHYS_CALCS.generatedCalc(COURSE, { level, seed })!
    if (!calc.form.startsWith(form)) continue
    const spans = calc.task.steps[0].forces?.props.flatMap((p) => (p.kind === 'span' ? [Math.hypot(p.to.x - p.from.x, p.to.y - p.from.y)] : [])) ?? []
    if (form.includes('neigung') && spans.some((l) => l < 14)) continue
    return `${level}-${seed}`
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

test('Seite der Tätigkeit: Baustein „Schiefe Ebene“ angekreuzt, allein in allen Stufen spielbar, frei wählbar', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto(`./#/thema/${COURSE}`)
  await expect(page.getByRole('checkbox', { name: 'Schiefe Ebene', exact: true })).toBeChecked()
  for (const name of ['Freikörperbild', 'Newtons Axiome', 'Kraft und Beschleunigung', 'Gewicht und Gravitation', 'Kräfte addieren und zerlegen', 'Seile und Rollen', 'Federn'])
    await page.getByRole('checkbox', { name, exact: true }).uncheck()
  const levels = page.getByRole('radio', { name: /^(Grundlagen|Vertiefung|Klausurniveau):/ })
  for (const i of [0, 1, 2]) await expect(levels.nth(i)).toBeEnabled()
  await expect(page.getByRole('radio', { name: /Selbst eintippen/ })).toBeEnabled()
  await expect(page.getByTestId('example')).not.toContainText('Wird geladen')
  await expectCleanPage(page, 'Tätigkeit nur schiefe Ebene')
  expect(errors).toEqual([])
})

test('Geführt: Haften oder Gleiten, im Schritt nur die Gewichtskraft, im Ergebnis der Neigungsregler', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto(`./#/ueben/${COURSE}/${seedOf('se-r:2:loslassen:haftet', 2)}`)
  await expect(page.locator('#question')).toBeVisible()
  const first = page.getByTestId('force-figure').first()
  await expect(first).toBeVisible()
  await expect(first.locator('[data-arrow]')).toHaveCount(1)
  await expect(first.locator('[data-arrow="fg"]')).toBeAttached()
  await expect(page.getByTestId('force-tilt')).toHaveCount(0)
  await expectCleanPage(page, 'Haften Frage')
  await solveWholeTask(page)
  const tilt = page.getByTestId('force-tilt')
  await expect(tilt).toHaveAttribute('data-state', 'haftet')
  const start = await tilt.getAttribute('data-angle')
  for (const id of ['fg', 'fh', 'fq', 'fn', 'fr']) await expect(tilt.locator(`[data-arrow="${id}"]`)).toBeAttached()
  await expect(tilt.getByRole('button', { name: 'Haftet' })).toBeDisabled()
  await expect(tilt.getByTestId('tilt-readout')).toContainText('haftet')
  // steiler als der Grenzwinkel: Er rutscht, Gleitreibung und Beschleunigung erscheinen
  const slider = tilt.getByTestId('tilt-slider')
  await slider.fill(String(await slider.getAttribute('max')))
  await expect(tilt).toHaveAttribute('data-state', 'rutscht')
  await expect(tilt.locator('[data-motion="a"]')).toBeAttached()
  await tilt.getByRole('button', { name: 'Loslassen' }).click()
  await expect(tilt).toHaveAttribute('data-slid', 'true', { timeout: 6000 })
  await expectCleanPage(page, 'Haften Regler steil')
  // zurück auf den Winkel der Aufgabe
  await tilt.getByRole('button', { name: /^Zurück auf/ }).click()
  await expect(tilt).toHaveAttribute('data-angle', start!)
  await expect(tilt).toHaveAttribute('data-state', 'haftet')
  await expect(tilt).toHaveAttribute('data-slid', 'false')
  expect(errors).toEqual([])
})

test('Geführt: mit „Bewegung reduzieren“ steht der Körper nach „Loslassen“ gleich unten', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(`./#/ueben/${COURSE}/${seedOf('se:2:glatt', 2)}`)
  await solveWholeTask(page)
  const tilt = page.getByTestId('force-tilt')
  await expect(tilt).toHaveAttribute('data-state', 'glatt')
  await tilt.getByRole('button', { name: 'Loslassen' }).click()
  await expect(tilt).toHaveAttribute('data-slid', 'true')
})

test('Geführt: Neigung aus Maßen, steilste Neigung, Hinaufziehen, waagerechte Kraft, Hinaufrollen, Grenzwinkel, Messung bis zum Ergebnis mit Bild', async ({ page }) => {
  const errors = collectErrors(page)
  for (const [form, level] of [
    ['se:1:zerlegen', 1],
    ['se:2:neigung:prozent', 2],
    ['se:2:neigung:laenge', 2],
    ['se:2:steilste', 2],
    ['se:3:hinaufziehen:vs', 3],
    ['se:3:waagerecht:n', 3],
    ['se:3:hinaufrollen:h', 3],
    ['se-r:1:grenzwinkel:mu', 1],
    ['se-r:3:bergauf', 3],
    ['se-r:3:messen', 3],
  ] as const) {
    await page.goto(`./#/ueben/${COURSE}/${seedOf(form, level)}`)
    await expect(page.locator('#question')).toBeVisible()
    // Neigung aus Maßen: Maßlinien im Bild, der Winkel heißt noch α
    if (form.includes('neigung')) await expect(page.getByTestId('force-figure').first().locator('[data-prop="span"]')).toHaveCount(2)
    await expectCleanPage(page, `${form} Frage`)
    await solveWholeTask(page)
    if (form === 'se-r:3:messen') await expect(page.getByTestId('force-figure').last()).toBeVisible()
    else await expect(page.getByTestId('force-tilt').getByTestId('tilt-slider')).toBeVisible()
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

test('Frei: Haftreibung als Höchstwert genommen wird als typischer Fehler genannt, dann richtig mit dem Neigungsregler', async ({ page }) => {
  const errors = collectErrors(page)
  const ref = freeRef('se-r:1:haftreibung', 1, 'phys-rol-haft-maximal')
  const [level, seed] = ref.split('-').map(Number)
  const answer = engine.prepareFree({ level: level as Level, seed }).quantity!.answer
  const unit = answer.units!.find((u) => u.latex === answer.unit)!
  await page.goto(`./#/frei/${COURSE}/${ref}`)
  await expect(pad(page)).toBeVisible()
  await expectCleanPage(page, 'frei schiefe Ebene')
  await typeNumber(page, answer.wrongs.find((w) => w.rule === 'phys-rol-haft-maximal')!.value)
  await page.getByRole('group', { name: 'Einheit' }).getByRole('button', { name: unit.words, exact: true }).click()
  await pad(page).getByRole('button', { name: 'Prüfen' }).click()
  await expect(page.getByText('Nicht ganz.', { exact: true })).toBeVisible()
  await expect(page.getByText(/^Typischer Fehler:/)).toBeVisible()
  await typeNumber(page, answer.value)
  await pad(page).getByRole('button', { name: 'Prüfen' }).click()
  await expect(page.getByText('Richtig!', { exact: true })).toBeVisible()
  await expect(page.getByTestId('force-tilt').first().getByTestId('tilt-slider')).toBeVisible()
  await expectCleanPage(page, 'frei gelöst')
  expect(errors).toEqual([])
})

test('Frei: Grenzwinkel in Grad eintippen, ohne Einheit zum Antippen', async ({ page }) => {
  const errors = collectErrors(page)
  const ref = freeRef('se-r:1:grenzwinkel:winkel', 1, 'phys-se-normal-mg')
  const [level, seed] = ref.split('-').map(Number)
  const answer = engine.prepareFree({ level: level as Level, seed }).quantity!.answer
  expect(answer.units).toBeUndefined()
  await page.goto(`./#/frei/${COURSE}/${ref}`)
  await expect(pad(page)).toBeVisible()
  await typeNumber(page, answer.value)
  await pad(page).getByRole('button', { name: 'Prüfen' }).click()
  await expect(page.getByText('Richtig!', { exact: true })).toBeVisible()
  await expectCleanPage(page, 'frei Grenzwinkel')
  expect(errors).toEqual([])
})

test('Lernkarten des Bausteins zeigen das Bild', async ({ page }) => {
  const errors = collectErrors(page)
  for (const card of ['phys-schiefe-ebene', 'phys-neigung', 'phys-ebene-reibung', 'phys-ebene-zusatzkraft']) {
    await page.goto(`./#/karten/${COURSE}/${card}`)
    await expect(page.getByTestId('force-figure').first()).toBeVisible()
    await expectCleanPage(page, card)
  }
  expect(errors).toEqual([])
})
