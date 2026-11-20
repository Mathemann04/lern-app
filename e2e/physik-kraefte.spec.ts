import { type Page, expect, test } from '@playwright/test'
import { PHYS_CALCS } from '../src/engine/phys/engine.ts'
import type { Level } from '../src/engine/tasks/taskNumber.ts'

// Physik 1, Tätigkeit „Kräfte“ (M10 Schritt 3a-1): Seite der Tätigkeit mit den Bausteinen „Freikörperbild“ und „Newtons Axiome“,
// Freikörperbild antippen (im Bild und in der Liste, Prüfen mit „richtig“, „gehört nicht dazu“, „vergessen“, „richtig
// weggelassen“), resultierende Kraft, Vergleich im Aufzug, Gegenkraft nach dem 3. Axiom, fertiges Freikörperbild beim Ergebnis,
// Lernkarten mit Bild.

const COURSE = 'phys-kraefte'

function seedOf(form: string, level: Level): { ref: string; seed: number } {
  for (let seed = 10001; seed < 60000; seed++) if (PHYS_CALCS.generatedCalc(COURSE, { level, seed })!.form.startsWith(form)) return { ref: `${level}-${seed}`, seed }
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

// Schritte mit einer Antwort zum Auswählen: so lange antippen, bis die richtige gefunden ist
async function solveChoiceSteps(page: Page) {
  for (let step = 0; step < 6; step++) {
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

// Pfeil im Bild antippen: an der Stelle seiner Antippfläche, die der Browser ihm zuordnet
async function tapArrow(page: Page, id: string) {
  const area = page.locator(`[data-tap="${id}"]`)
  const box = (await area.boundingBox())!
  const point = await page.evaluate(
    ({ id, box }) => {
      for (let k = 0.95; k > 0.3; k -= 0.05)
        for (const [fx, fy] of [
          [k, k],
          [1 - k, k],
          [k, 1 - k],
          [1 - k, 1 - k],
          [0.5, k],
          [k, 0.5],
          [0.5, 1 - k],
          [1 - k, 0.5],
        ]) {
          const x = box.x + box.width * fx
          const y = box.y + box.height * fy
          if (document.elementFromPoint(x, y)?.getAttribute('data-tap') === id) return { x, y }
        }
      return null
    },
    { id, box },
  )
  expect(point, `Pfeil ${id} lässt sich nicht antippen`).not.toBeNull()
  await page.mouse.click(point!.x, point!.y)
}

test('Seite der Tätigkeit: Bausteine „Freikörperbild“ und „Newtons Axiome“ in allen drei Stufen', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto(`./#/thema/${COURSE}`)
  for (const name of ['Freikörperbild', 'Newtons Axiome']) await expect(page.getByRole('checkbox', { name, exact: true })).toBeChecked()
  const levels = page.getByRole('radio', { name: /^(Grundlagen|Vertiefung|Klausurniveau):/ })
  for (const i of [0, 1, 2]) await expect(levels.nth(i)).toBeEnabled()
  await page.getByRole('checkbox', { name: 'Newtons Axiome', exact: true }).uncheck()
  for (const i of [0, 1, 2]) await expect(levels.nth(i)).toBeEnabled()
  await expect(page.getByTestId('example')).not.toContainText('Wird geladen')
  await expectCleanPage(page, 'Tätigkeit Kräfte')
  expect(errors).toEqual([])
})

test('Freikörperbild antippen: im Bild und in der Liste, Prüfen mit Urteil je Kraft, fertiges Bild beim Ergebnis', async ({ page }) => {
  const errors = collectErrors(page)
  const { ref, seed } = seedOf('fk:1:liegt', 1)
  const step = PHYS_CALCS.generatedCalc(COURSE, { level: 1, seed })!.task.steps[0]
  const right = step.choices.filter((c) => c.correct).map((c) => c.id)
  const wrong = step.choices.filter((c) => !c.correct).map((c) => c.id)
  await page.goto(`./#/ueben/${COURSE}/${ref}`)
  const figure = page.getByTestId('force-figure').first()
  await expect(figure).toHaveAttribute('data-state', 'pick')
  await expectCleanPage(page, 'Freikörperbild')
  const check = page.getByRole('button', { name: 'Prüfen' })
  await expect(check).toBeDisabled()
  // die erste richtige Kraft im Bild antippen, eine falsche in der Liste; die zweite richtige bleibt vergessen
  await tapArrow(page, right[0])
  await expect(figure.locator(`[data-arrow="${right[0]}"]`)).toHaveAttribute('data-state', 'on')
  await expect(page.locator(`[data-force="${right[0]}"] button`)).toHaveAttribute('aria-pressed', 'true')
  await page.locator(`[data-force="${wrong[0]}"] button`).click()
  // nochmal antippen schaltet wieder aus, dann wieder an
  await tapArrow(page, wrong[0])
  await expect(page.locator(`[data-force="${wrong[0]}"] button`)).toHaveAttribute('aria-pressed', 'false')
  await page.locator(`[data-force="${wrong[0]}"] button`).click()
  await check.click()
  await expect(figure).toHaveAttribute('data-state', 'checked')
  await expect(page.locator(`[data-force="${right[0]}"]`)).toHaveAttribute('data-verdict', 'hit')
  await expect(page.locator(`[data-force="${wrong[0]}"]`)).toHaveAttribute('data-verdict', 'wrong')
  await expect(page.locator(`[data-force="${wrong[0]}"]`)).toContainText('gehört nicht dazu')
  for (const id of right.slice(1)) {
    await expect(page.locator(`[data-force="${id}"]`)).toHaveAttribute('data-verdict', 'missed')
    await expect(page.locator(`[data-force="${id}"]`)).toContainText('vergessen')
  }
  for (const id of wrong.slice(1)) await expect(page.locator(`[data-force="${id}"]`)).toContainText('richtig weggelassen')
  await expect(page.getByText('Oben steht bei jeder Kraft, was richtig war.')).toBeVisible()
  await expectCleanPage(page, 'geprüft')
  await page.getByRole('button', { name: 'Ergebnis ansehen' }).click()
  await expect(page.getByRole('heading', { name: 'Geschafft!' })).toBeVisible()
  const result = page.getByTestId('result').getByTestId('force-figure')
  await expect(result).toHaveAttribute('data-state', 'done')
  await expect(result.locator('[data-arrow]')).toHaveCount(right.length)
  await expectCleanPage(page, 'Ergebnis')
  expect(errors).toEqual([])
})

test('Vertiefung: alles richtig angetippt, dann die resultierende Kraft', async ({ page }) => {
  const errors = collectErrors(page)
  const { ref, seed } = seedOf('fk:2:rampe-haftet', 2)
  const calc = PHYS_CALCS.generatedCalc(COURSE, { level: 2, seed })!
  await page.goto(`./#/ueben/${COURSE}/${ref}`)
  for (const c of calc.task.steps[0].choices.filter((x) => x.correct)) await page.locator(`[data-force="${c.id}"] button`).click()
  await page.getByRole('button', { name: 'Prüfen' }).click()
  await expect(correctFeedback(page)).toBeVisible()
  await page.getByRole('button', { name: 'Weiter' }).click()
  await expect(page.locator('#question')).toContainText('resultierende Kraft')
  // das richtige Freikörperbild steht über den Antworten
  await expect(page.getByTestId('force-figure')).toHaveAttribute('data-state', 'done')
  await expectCleanPage(page, 'resultierende Kraft')
  await solveChoiceSteps(page)
  expect(errors).toEqual([])
})

test('Klausurniveau Aufzug: resultierende Kraft, dann beim Vergleich „gleich groß“ falsch mit Begründung', async ({ page }) => {
  const errors = collectErrors(page)
  const { ref, seed } = seedOf('fk:3:aufzug', 3)
  const steps = PHYS_CALCS.generatedCalc(COURSE, { level: 3, seed })!.task.steps
  await page.goto(`./#/ueben/${COURSE}/${ref}`)
  // der Pfeil der Bewegung neben der Kabine
  await expect(page.getByTestId('force-figure').locator('[data-motion="v"]')).toHaveCount(1)
  for (const c of steps[0].choices.filter((x) => x.correct)) await page.locator(`[data-force="${c.id}"] button`).click()
  await page.getByRole('button', { name: 'Prüfen' }).click()
  await page.getByRole('button', { name: 'Weiter' }).click()
  await answers(page).nth(steps[1].choices.findIndex((c) => c.correct)).click()
  await expect(correctFeedback(page)).toBeVisible()
  await page.getByRole('button', { name: 'Weiter' }).click()
  await expect(page.locator('#question')).toContainText('verglichen mit')
  await answers(page).nth(steps[2].choices.findIndex((c) => c.errorRuleId === 'phys-fk-vergleich-gleich')).click()
  await expect(wrongFeedback(page)).toBeVisible()
  await page.getByRole('button', { name: 'Warum ist das falsch?' }).click()
  await expect(page.getByText(/ruht oder sich gleichförmig bewegt/).first()).toBeVisible()
  await expectCleanPage(page, 'Vergleich')
  await solveChoiceSteps(page)
  await expect(page.getByTestId('result')).toContainText('Resultierende Kraft')
  expect(errors).toEqual([])
})

test('Gegenkraft: Szene mit der Kraft im Bild, Antwort wählen', async ({ page }) => {
  const errors = collectErrors(page)
  const { ref } = seedOf('paar:2:', 2)
  await page.goto(`./#/ueben/${COURSE}/${ref}`)
  await expect(page.locator('#question')).toContainText('Gegenkraft')
  await expect(page.getByTestId('force-figure').locator('[data-arrow]')).toHaveCount(1)
  await expectCleanPage(page, 'Gegenkraft')
  await solveChoiceSteps(page)
  expect(errors).toEqual([])
})

test('Lernkarten der Kräfte zeigen ein Freikörperbild', async ({ page }) => {
  const errors = collectErrors(page)
  for (const card of ['phys-freikoerperbild', 'phys-kraftarten', 'phys-newton-resultierende', 'phys-actio-reactio']) {
    await page.goto(`./#/karten/${COURSE}/${card}`)
    await expect(page.getByTestId('force-figure').first()).toBeVisible()
    await expectCleanPage(page, card)
  }
  expect(errors).toEqual([])
})
