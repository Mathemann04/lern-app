import { type Page, expect, test } from '@playwright/test'
import { KON_CALCS, konCourseEngine } from '../src/engine/kon/engine.ts'
import { ratToNumber } from '../src/engine/rational.ts'

// Konstruktion 1 (M15 Schritt 8): „Grundlagen der Umformtechnik“ mit Stauchen zum Anfassen, Gefüge beim Walzen und Glühen und den Walzarten als
// Ablauf auf Knopfdruck; geführt und frei mit negativen Zahlen zum Eintippen.

const COURSE = 'kon-umformgrundlagen'
type Level = 1 | 2 | 3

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

// erste Aufgabe einer Art
function taskOf(level: Level, kind: string) {
  for (let i = 0; i < 4000; i++) {
    const ref = { level, seed: 10000 + i }
    if (KON_CALCS.generatorOf(COURSE, ref)?.kind === kind) return { seed: ref.seed, task: konCourseEngine(COURSE).planGuidedTask(ref) }
  }
  throw new Error(`Keine Aufgabe ${kind} in Stufe ${level}`)
}
const answers = (page: Page) => page.getByRole('group', { name: 'Antworten' }).getByRole('button')
const correctFeedback = (page: Page) => page.getByText('Richtig!', { exact: true })
const next = (page: Page) => page.getByRole('button', { name: /^(Weiter|Ergebnis ansehen)$/ })
type Step = ReturnType<typeof taskOf>['task']['steps'][number]

async function solve(page: Page, step: Step) {
  if (step.match) {
    const rows = page.getByRole('list', { name: 'Zuordnungen' }).getByRole('listitem')
    for (const [i, row] of step.match.rows.entries()) await rows.nth(i).getByRole('button', { name: step.match.targets.find((t) => t.id === row.answer)!.content, exact: true }).click()
    await page.getByRole('button', { name: 'Prüfen' }).click()
  } else await answers(page).nth(step.choices.findIndex((c) => c.correct)).click()
  await expect(correctFeedback(page)).toBeVisible()
  await expectCleanPage(page, step.id)
  await next(page).click()
}

test('Umformgrundlagen: Thema im Gebiet Umformen, Rohling rechnen und im Ergebnis selbst stauchen', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/fach/konstruktion')
  await page.getByRole('link', { name: /^Umformen/ }).click()
  await page.getByRole('link', { name: /^Grundlagen der Umformtechnik/ }).click()
  await expect(page).toHaveURL(/#\/thema\/kon-umformgrundlagen$/)
  await expect(page.getByRole('radio', { name: /^Frei/ })).toBeEnabled()
  await expectCleanPage(page, 'Thema')

  const { seed, task } = taskOf(1, 'um-durchmesser')
  await page.goto(`./#/ueben/${COURSE}/1-${seed}`)
  await expect(page.getByTestId('kon-upset').first()).toBeVisible()
  for (const step of task.steps) await solve(page, step)
  await expect(page.getByRole('heading', { name: 'Geschafft!' })).toBeVisible()

  // halbe Höhe: doppelte Fläche, Durchmesser mal Wurzel zwei; mit Reibung entsteht ein Bauch
  const play = page.getByTestId('upset-play')
  const start = Number(await play.getAttribute('data-height'))
  const before = Number(await play.getAttribute('data-diameter'))
  await play.getByTestId('upset-height').fill(String(start / 2))
  await expect(play).toHaveAttribute('data-height', String(start / 2))
  expect(Number(await play.getAttribute('data-diameter')) / before).toBeCloseTo(Math.SQRT2, 2)
  await expect(play.getByTestId('upset-text')).toContainText('nichts verloren gegangen')
  await play.getByRole('button', { name: 'Mit Reibung' }).click()
  await expect(play).toHaveAttribute('data-friction', 'true')
  await expect(play.getByTestId('upset-text')).toContainText('Bauch')
  await expectCleanPage(page, 'Stauchen')
  expect(errors).toEqual([])
})

test('Umformgrundlagen: Gefüge auf der Karte walzen und glühen, Walzart als Ablauf auf Knopfdruck', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/karten/kon-umformgrundlagen/kon-textur')
  const play = page.getByTestId('texture-play')
  await expect(play).toHaveAttribute('data-state', 'guss')
  const anneal = play.getByRole('button', { name: 'Rekristallisierend glühen' })
  await expect(anneal).toBeDisabled()
  await play.getByTestId('texture-roll').fill('10')
  await expect(play).toHaveAttribute('data-state', 'gewalzt')
  await anneal.click()
  await expect(play).toHaveAttribute('data-state', 'geglueht')
  await expectCleanPage(page, 'Gefüge')

  const { seed, task } = taskOf(1, 'um-walzart')
  await page.goto(`./#/ueben/${COURSE}/1-${seed}`)
  await expect(page.getByTestId('kon-roll').first()).toBeVisible()
  for (const step of task.steps) await solve(page, step)
  const rolling = page.getByTestId('roll-play')
  await expect(rolling).toHaveAttribute('data-state', 'idle')
  await rolling.getByRole('button', { name: 'Walzen laufen lassen' }).click()
  await expect(rolling).toHaveAttribute('data-state', 'run')
  await expect(rolling).toHaveAttribute('data-state', 'done', { timeout: 15_000 })
  await expectCleanPage(page, 'Walzen')
  expect(errors).toEqual([])
})

test('Umformgrundlagen: ohne Bewegung springt das Walzen ans Ende; Bilder zu Gefüge, Proben, Quader und Gewinde', async ({ page }) => {
  const errors = collectErrors(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const [level, kind, figure] of [[1, 'um-gefuegebild', 'kon-struct'], [2, 'um-proben', 'kon-samples'], [2, 'um-richtungen', 'kon-block'], [1, 'um-fliesskurve', 'kon-flow']] as const) {
    const { seed, task } = taskOf(level, kind)
    await page.goto(`./#/ueben/${COURSE}/${level}-${seed}`)
    await expect(page.getByTestId(figure).first(), kind).toBeVisible()
    for (const step of task.steps) await solve(page, step)
    await expect(page.getByRole('heading', { name: 'Geschafft!' })).toBeVisible()
    await expectCleanPage(page, kind)
  }
  const { seed, task } = taskOf(1, 'um-walzart')
  await page.goto(`./#/ueben/${COURSE}/1-${seed}`)
  for (const step of task.steps) await solve(page, step)
  await page.getByRole('button', { name: 'Walzen laufen lassen' }).click()
  await expect(page.getByTestId('roll-play')).toHaveAttribute('data-state', 'done', { timeout: 1000 })
  expect(errors).toEqual([])
})

test('Umformgrundlagen: frei rechnen, der Umformgrad wird mit Minus eingetippt', async ({ page }) => {
  const errors = collectErrors(page)
  const { seed, task } = taskOf(3, 'um-arbeit')
  await page.goto(`./#/frei/${COURSE}/3-${seed}`)
  const pad = page.getByRole('group', { name: 'Zahl eingeben' })
  for (const step of task.steps) {
    if (!step.numeric) {
      await answers(page).nth(step.choices.findIndex((c) => c.correct)).click()
    } else {
      const value = ratToNumber(step.numeric.value)
      if (value < 0) await pad.getByRole('button', { name: 'Minus', exact: true }).click()
      for (const c of String(Math.round(Math.abs(value) * 1000) / 1000)) await pad.getByRole('button', { name: c === '.' ? 'Komma' : c, exact: true }).click()
      await pad.getByRole('button', { name: 'Prüfen' }).click()
    }
    await expect(correctFeedback(page), step.id).toBeVisible()
    await expectCleanPage(page, step.id)
    await next(page).click()
  }
  await expect(page.getByRole('heading', { name: 'Geschafft!' })).toBeVisible()
  await expectCleanPage(page, 'Ergebnis')
  expect(errors).toEqual([])
})
