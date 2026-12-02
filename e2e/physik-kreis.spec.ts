import { type Page, expect, test } from '@playwright/test'
import { PHYS_CALCS, physCourseEngine } from '../src/engine/phys/engine.ts'
import { formatText } from '../src/engine/quantity/numberDe.ts'
import type { Rational } from '../src/engine/rational.ts'
import type { Level } from '../src/engine/tasks/taskNumber.ts'

// Physik 1, Tätigkeit „Kräfte“, Baustein „Kreisbewegung“ (M10 Schritt 3d-2): Kästchen auf der Seite der Tätigkeit, geführte Aufgaben
// mit dem Bild „Kreisbewegung“ (in den Schritten nur Bahn, Körper, Radius und v; beim Ergebnis Regler „Geschwindigkeit verändern“,
// Sicht „Von außen“ oder „Mitbewegt“ mit der Zentrifugalkraft, „Abspielen“: ein Umlauf, über der Grenze tangential weg; mit „Bewegung
// reduzieren“ gleich am Ende), frei rechnen, Lernkarten.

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

test('Seite der Tätigkeit: Baustein „Kreisbewegung“ angekreuzt, allein in allen Stufen spielbar, frei wählbar', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto(`./#/thema/${COURSE}`)
  await expect(page.getByRole('checkbox', { name: 'Kreisbewegung', exact: true })).toBeChecked()
  for (const name of ['Freikörperbild', 'Newtons Axiome', 'Kraft und Beschleunigung', 'Gewicht und Gravitation', 'Kräfte addieren und zerlegen', 'Seile und Rollen', 'Federn', 'Schiefe Ebene', 'Reibung', 'Aufzug und Trägheitskräfte'])
    await page.getByRole('checkbox', { name, exact: true }).uncheck()
  const levels = page.getByRole('radio', { name: /^(Grundlagen|Vertiefung|Klausurniveau):/ })
  for (const i of [0, 1, 2]) await expect(levels.nth(i)).toBeEnabled()
  await expect(page.getByRole('radio', { name: /Selbst eintippen/ })).toBeEnabled()
  await expect(page.getByTestId('example')).not.toContainText('Wird geladen')
  await expectCleanPage(page, 'Tätigkeit nur Kreisbewegung')
  expect(errors).toEqual([])
})

test('Geführt: Kugel an der Schnur, im Schritt nur Gegebenes, im Ergebnis Regler, mitbewegt und Abspielen', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto(`./#/ueben/${COURSE}/${seedOf('kr:2:seilmax', 2)}`)
  await expect(page.locator('#question')).toBeVisible()
  const first = page.getByTestId('force-figure').first()
  await expect(first).toBeVisible()
  await expect(first.locator('[data-arrow]')).toHaveCount(0)
  await expect(first.locator('[data-motion="v"]')).toBeAttached()
  await expect(page.getByTestId('force-circle')).toHaveCount(0)
  await expectCleanPage(page, 'Schnur Frage')
  await solveWholeTask(page)
  const fig = page.getByTestId('force-circle')
  await expect(fig).toHaveAttribute('data-state', 'kreist')
  await expect(fig).toHaveAttribute('data-frame', 'aussen')
  await expect(fig.locator('[data-arrow="f"]')).toBeAttached()
  await expect(fig.locator('[data-arrow="fz"]')).toHaveCount(0)
  await expect(fig.locator('[data-prop="rope"]')).toBeAttached()
  // mitbewegt: Zentrifugalkraft dazu, kein Pfeil für v
  await fig.getByRole('button', { name: 'Mitbewegt', exact: true }).click()
  await expect(fig).toHaveAttribute('data-frame', 'innen')
  await expect(fig.getByRole('button', { name: 'Mitbewegt', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(fig.locator('[data-arrow="fz"]')).toBeAttached()
  await expect(fig.locator('[data-motion="v"]')).toHaveCount(0)
  // schneller als erlaubt: die Schnur reißt
  const slider = fig.getByTestId('circle-slider')
  await slider.fill(String(await slider.getAttribute('max')))
  await expect(fig).toHaveAttribute('data-state', 'reisst')
  await expect(fig.locator('[data-prop="rope"]')).toHaveCount(0)
  await expect(fig.getByTestId('circle-words')).toContainText('tangential')
  await expectCleanPage(page, 'Schnur reißt')
  // Abspielen: tangential weg, am Ende hat die Kugel den Kreis verlassen
  await fig.getByRole('button', { name: 'Abspielen' }).click()
  await expect(fig).toHaveAttribute('data-frame', 'aussen')
  await expect(fig).toHaveAttribute('data-spinning', 'none', { timeout: 10000 })
  await expect(fig).toHaveAttribute('data-left', 'true')
  await fig.getByRole('button', { name: /^Zurück auf/ }).click()
  await expect(fig).toHaveAttribute('data-state', 'kreist')
  await expect(fig).toHaveAttribute('data-left', 'false')
  // ein ganzer Umlauf bei der Geschwindigkeit der Aufgabe
  await fig.getByRole('button', { name: 'Abspielen' }).click()
  await expect(fig).toHaveAttribute('data-spinning', 'kreist')
  await expect(fig).toHaveAttribute('data-spinning', 'none', { timeout: 10000 })
  await expect(fig).toHaveAttribute('data-left', 'false')
  expect(errors).toEqual([])
})

test('Geführt: Kurve, über der größten Geschwindigkeit rutscht das Auto', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto(`./#/ueben/${COURSE}/${seedOf('kr-k:2:vmax', 2)}`)
  await solveWholeTask(page)
  const fig = page.getByTestId('force-circle')
  await expect(fig).toHaveAttribute('data-state', 'kreist')
  await expect(fig.getByTestId('circle-readout')).toContainText('km/h')
  const slider = fig.getByTestId('circle-slider')
  await slider.fill(String(await slider.getAttribute('max')))
  await expect(fig).toHaveAttribute('data-state', 'rutscht')
  await expect(fig.locator('[data-prop="disk"]')).toBeAttached()
  await expectCleanPage(page, 'Kurve rutscht')
  expect(errors).toEqual([])
})

test('Geführt: mit „Bewegung reduzieren“ steht Abspielen gleich am Ende', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(`./#/ueben/${COURSE}/${seedOf('kr:3:reissen', 3)}`)
  await solveWholeTask(page)
  const fig = page.getByTestId('force-circle')
  const slider = fig.getByTestId('circle-slider')
  await slider.fill(String(await slider.getAttribute('max')))
  await fig.getByRole('button', { name: 'Abspielen' }).click()
  await expect(fig).toHaveAttribute('data-spinning', 'none')
  await expect(fig).toHaveAttribute('data-left', 'true')
})

// je Rechenart ein Test (alle Arten in einem überschritten unter voller Last die 60 s)
const ALL_KINDS = {
  zentripetal: [
    ['kr:1:beschleunigung', 1],
    ['kr:1:kraft', 1],
    ['kr:2:umlauf', 2],
    ['kr:2:faktor', 2],
    ['kr:3:mitbewegt', 3],
  ],
  kurve: [
    ['kr-k:1:fahrgast', 1],
    ['kr-k:1:haftkraft', 1],
    ['kr-k:2:radius', 2],
    ['kr-k:2:mu', 2],
    ['kr-k:3:scheibe', 3],
    ['kr-k:3:nass', 3],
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
      const fig = page.getByTestId('force-circle')
      await expect(fig.getByTestId('circle-slider')).toBeVisible()
      await fig.getByRole('button', { name: 'Mitbewegt', exact: true }).click()
      await expect(fig.locator('[data-arrow="fz"]')).toBeAttached()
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

test('Frei: Gleitreibung statt Haftreibung wird als typischer Fehler genannt, dann richtig in km/h mit dem Bild', async ({ page }) => {
  const errors = collectErrors(page)
  const ref = freeRef('kr-k:2:vmax', 2, 'phys-rol-gleit-statt-haft')
  const [level, seed] = ref.split('-').map(Number)
  const answer = engine.prepareFree({ level: level as Level, seed }).quantity!.answer
  const unit = answer.units!.find((u) => u.latex === answer.unit)!
  await page.goto(`./#/frei/${COURSE}/${ref}`)
  await expect(pad(page)).toBeVisible()
  await expectCleanPage(page, 'frei Kurve')
  await typeNumber(page, answer.wrongs.find((w) => w.rule === 'phys-rol-gleit-statt-haft')!.value)
  await page.getByRole('group', { name: 'Einheit' }).getByRole('button', { name: unit.words, exact: true }).click()
  await pad(page).getByRole('button', { name: 'Prüfen' }).click()
  await expect(page.getByText('Nicht ganz.', { exact: true })).toBeVisible()
  await expect(page.getByText(/^Typischer Fehler:/)).toBeVisible()
  await typeNumber(page, answer.value)
  await pad(page).getByRole('button', { name: 'Prüfen' }).click()
  await expect(page.getByText('Richtig!', { exact: true })).toBeVisible()
  await expect(page.getByTestId('force-circle').first().getByTestId('circle-slider')).toBeVisible()
  await expectCleanPage(page, 'frei gelöst')
  expect(errors).toEqual([])
})

test('Frei: Faktor ohne Einheit eintippen', async ({ page }) => {
  const errors = collectErrors(page)
  const ref = freeRef('kr:2:faktor:v', 2, 'phys-bew-faktor-linear')
  const [level, seed] = ref.split('-').map(Number)
  const answer = engine.prepareFree({ level: level as Level, seed }).quantity!.answer
  expect(answer.units).toBeUndefined()
  await page.goto(`./#/frei/${COURSE}/${ref}`)
  await expect(pad(page)).toBeVisible()
  await typeNumber(page, answer.value)
  await pad(page).getByRole('button', { name: 'Prüfen' }).click()
  await expect(page.getByText('Richtig!', { exact: true })).toBeVisible()
  await expectCleanPage(page, 'frei Faktor')
  expect(errors).toEqual([])
})

test('Lernkarten des Bausteins zeigen das Bild', async ({ page }) => {
  const errors = collectErrors(page)
  for (const card of ['phys-zentripetalkraft', 'phys-kreis-umlauf', 'phys-zentrifugalkraft', 'phys-kurvenfahrt']) {
    await page.goto(`./#/karten/${COURSE}/${card}`)
    await expect(page.getByTestId('force-figure').first()).toBeVisible()
    await expectCleanPage(page, card)
  }
  expect(errors).toEqual([])
})
