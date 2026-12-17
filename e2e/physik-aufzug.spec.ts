import { type Page, expect, test } from '@playwright/test'
import { PHYS_CALCS, physCourseEngine } from '../src/engine/phys/engine.ts'
import { formatText } from '../src/engine/quantity/numberDe.ts'
import type { Rational } from '../src/engine/rational.ts'
import type { Level } from '../src/engine/tasks/taskNumber.ts'

// Physik 1, Tätigkeit „Kräfte“, Baustein „Aufzug und Trägheitskräfte“ (M10 Schritt 3d-1): Kästchen auf der Seite der Tätigkeit,
// geführte Aufgaben mit dem Bild „Aufzug und Trägheitskraft“ (in den Schritten nur das Gegebene, beim Ergebnis Regler
// „Beschleunigung verändern“, Sicht „Von außen“ oder im beschleunigten System mit der Trägheitskraft, im Aufzug „Fahrt abspielen“,
// mit „Bewegung reduzieren“ gleich am Ende), frei rechnen, Lernkarten.

const COURSE = 'phys-kraefte'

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

test('Seite der Tätigkeit: Baustein „Aufzug und Trägheitskräfte“ angekreuzt, allein in allen Stufen spielbar, frei wählbar', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto(`./#/thema/${COURSE}`)
  await expect(page.getByRole('checkbox', { name: 'Aufzug und Trägheitskräfte', exact: true })).toBeChecked()
  for (const name of ['Freikörperbild', 'Newtons Axiome', 'Kraft und Beschleunigung', 'Gewicht und Gravitation', 'Kräfte addieren und zerlegen', 'Seile und Rollen', 'Federn', 'Schiefe Ebene', 'Reibung'])
    await page.getByRole('checkbox', { name, exact: true }).uncheck()
  const levels = page.getByRole('radio', { name: /^(Grundlagen|Vertiefung|Klausurniveau):/ })
  for (const i of [0, 1, 2]) await expect(levels.nth(i)).toBeEnabled()
  await expect(page.getByRole('radio', { name: /Selbst eintippen/ })).toBeEnabled()
  await expect(page.getByTestId('example')).not.toContainText('Wird geladen')
  await expectCleanPage(page, 'Tätigkeit nur Aufzug')
  expect(errors).toEqual([])
})

test('Geführt: Waage im Aufzug, im Schritt nur Gegebenes, im Ergebnis Regler, Sicht im Aufzug und Fahrt', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto(`./#/ueben/${COURSE}/${seedOf('af:1:normal:brems-ab', 1)}`)
  await expect(page.locator('#question')).toBeVisible()
  const first = page.getByTestId('force-figure').first()
  await expect(first).toBeVisible()
  await expect(first.locator('[data-arrow]')).toHaveCount(1)
  await expect(first.locator('[data-arrow="fg"]')).toBeAttached()
  await expect(first.locator('[data-person="true"]')).toBeAttached()
  await expect(page.getByTestId('force-accel')).toHaveCount(0)
  await expectCleanPage(page, 'Aufzug Frage')
  await solveWholeTask(page)
  const fig = page.getByTestId('force-accel')
  // bremst bei der Fahrt nach unten: Beschleunigung nach oben, die Waage zeigt mehr
  await expect(fig).toHaveAttribute('data-state', 'schwerer')
  await expect(fig).toHaveAttribute('data-frame', 'aussen')
  for (const id of ['fg', 'fn']) await expect(fig.locator(`[data-arrow="${id}"]`)).toBeAttached()
  await expect(fig.locator('[data-arrow="ft"]')).toHaveCount(0)
  await expect(fig.getByTestId('accel-readout')).toContainText('Anzeige')
  // im Aufzug betrachtet: Trägheitskraft dazu
  await fig.getByRole('button', { name: 'Im Aufzug' }).click()
  await expect(fig).toHaveAttribute('data-frame', 'innen')
  await expect(fig.getByRole('button', { name: 'Im Aufzug' })).toHaveAttribute('aria-pressed', 'true')
  await expect(fig.locator('[data-arrow="ft"]')).toBeAttached()
  // freier Fall: Waage zeigt 0, keine Normalkraft
  const slider = fig.getByTestId('accel-slider')
  await slider.fill(String(await slider.getAttribute('min')))
  await expect(fig).toHaveAttribute('data-state', 'schwerelos')
  await expect(fig.locator('[data-arrow="fn"]')).toHaveCount(0)
  await slider.fill('0')
  await expect(fig).toHaveAttribute('data-state', 'normal')
  await expectCleanPage(page, 'Aufzug Regler')
  // Fahrt abspielen: anfahren, gleichmäßig, bremsen, am Ende steht der Aufzug
  await fig.getByRole('button', { name: 'Fahrt abspielen' }).click()
  await expect(fig.getByTestId('ride-phase')).toBeVisible()
  await expect(fig).toHaveAttribute('data-riding', 'none', { timeout: 10000 })
  await expect(fig).toHaveAttribute('data-state', 'normal')
  await fig.getByRole('button', { name: /^Zurück auf/ }).click()
  await expect(fig).toHaveAttribute('data-state', 'schwerer')
  expect(errors).toEqual([])
})

test('Geführt: mit „Bewegung reduzieren“ steht die Fahrt gleich am Ende', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(`./#/ueben/${COURSE}/${seedOf('af:1:anzeige', 1)}`)
  await solveWholeTask(page)
  const fig = page.getByTestId('force-accel')
  await fig.getByRole('button', { name: 'Fahrt abspielen' }).click()
  await expect(fig).toHaveAttribute('data-riding', 'none')
  await expect(fig).toHaveAttribute('data-accel', '0.000')
  await expect(fig.getByTestId('ride-phase')).toHaveCount(0)
})

// je Rechenart ein Test: alle 14 Arten in einem überschritten unter voller Last die 60 s
const ALL_KINDS = {
  aufzug: [
    ['af:1:seil', 1, 'Im Aufzug'],
    ['af:2:beschleunigung', 2, 'Im Aufzug'],
    ['af:2:fahrt', 2, 'Im Aufzug'],
    ['af:3:gegengewicht', 3, 'Im Aufzug'],
    ['af:3:max', 3, 'Mitbewegt'],
    ['af:3:notbremse', 3, 'Im Aufzug'],
  ],
  traegheit: [
    ['tr:1:kraft', 1, 'Im Fahrzeug'],
    ['tr:1:beschl', 1, 'Im Fahrzeug'],
    ['tr:2:lot:winkel', 2, 'Im Wagen'],
    ['tr:2:lot:beschl', 2, 'Im Wagen'],
    ['tr:2:ladung:rutscht', 2, 'Im Fahrzeug'],
    ['tr:2:ladung:amax', 2, 'Im Fahrzeug'],
    ['tr:3:bremsweg', 3, 'Im Fahrzeug'],
    ['tr:3:lotseil', 3, 'Im Wagen'],
  ],
} as const

for (const [kind, forms] of Object.entries(ALL_KINDS))
  test(`Geführt: alle Arten von „${kind}“ bis zum Ergebnis mit Bild und Regler`, async ({ page }) => {
    const errors = collectErrors(page)
    for (const [form, level, inside] of forms) {
      await page.goto(`./#/ueben/${COURSE}/${seedOf(form, level)}`)
      await expect(page.locator('#question')).toBeVisible()
      await expectCleanPage(page, `${form} Frage`)
      await solveWholeTask(page)
      const fig = page.getByTestId('force-accel')
      await expect(fig.getByTestId('accel-slider')).toBeVisible()
      await fig.getByRole('button', { name: inside, exact: true }).click()
      await expect(fig.locator('[data-arrow="ft"]')).toBeAttached()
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
    if (!PHYS_CALCS.generatedCalc(COURSE, { level, seed })!.form.startsWith(form)) continue
    const answer = engine.prepareFree({ level, seed }).quantity!.answer
    const wrong = answer.wrongs.find((w) => w.rule === rule)
    if (wrong && !formatText(wrong.value).includes('10') && !formatText(answer.value).includes('10')) return `${level}-${seed}`
  }
  throw new Error(`Keine freie Aufgabe ${form} mit ${rule}`)
}

test('Frei: nach der Fahrtrichtung geurteilt wird als typischer Fehler genannt, dann richtig mit dem Bild', async ({ page }) => {
  const errors = collectErrors(page)
  const ref = freeRef('af:1:normal:brems', 1, 'phys-af-fahrtrichtung')
  const [level, seed] = ref.split('-').map(Number)
  const answer = engine.prepareFree({ level: level as Level, seed }).quantity!.answer
  const unit = answer.units!.find((u) => u.latex === answer.unit)!
  await page.goto(`./#/frei/${COURSE}/${ref}`)
  await expect(pad(page)).toBeVisible()
  await expectCleanPage(page, 'frei Aufzug')
  await typeNumber(page, answer.wrongs.find((w) => w.rule === 'phys-af-fahrtrichtung')!.value)
  await page.getByRole('group', { name: 'Einheit' }).getByRole('button', { name: unit.words, exact: true }).click()
  await pad(page).getByRole('button', { name: 'Prüfen' }).click()
  await expect(page.getByText('Nicht ganz.', { exact: true })).toBeVisible()
  await expect(page.getByText(/^Typischer Fehler:/)).toBeVisible()
  await typeNumber(page, answer.value)
  await pad(page).getByRole('button', { name: 'Prüfen' }).click()
  await expect(page.getByText('Richtig!', { exact: true })).toBeVisible()
  await expect(page.getByTestId('force-accel').first().getByTestId('accel-slider')).toBeVisible()
  await expectCleanPage(page, 'frei gelöst')
  expect(errors).toEqual([])
})

test('Frei: Vielfaches der Gewichtskraft ohne Einheit eintippen', async ({ page }) => {
  const errors = collectErrors(page)
  const ref = freeRef('af:3:notbremse', 3, 'phys-af-vielfaches-ohne-gewicht')
  const [level, seed] = ref.split('-').map(Number)
  const answer = engine.prepareFree({ level: level as Level, seed }).quantity!.answer
  expect(answer.units).toBeUndefined()
  await page.goto(`./#/frei/${COURSE}/${ref}`)
  await expect(pad(page)).toBeVisible()
  await typeNumber(page, answer.value)
  await pad(page).getByRole('button', { name: 'Prüfen' }).click()
  await expect(page.getByText('Richtig!', { exact: true })).toBeVisible()
  await expectCleanPage(page, 'frei Fangvorrichtung')
  expect(errors).toEqual([])
})

test('Lernkarten des Bausteins zeigen das Bild', async ({ page }) => {
  const errors = collectErrors(page)
  for (const card of ['phys-aufzug', 'phys-aufzug-seil', 'phys-traegheitskraft', 'phys-traegheit-lot']) {
    await page.goto(`./#/karten/${COURSE}/${card}`)
    await expect(page.getByTestId('force-figure').first()).toBeVisible()
    await expectCleanPage(page, card)
  }
  expect(errors).toEqual([])
})
