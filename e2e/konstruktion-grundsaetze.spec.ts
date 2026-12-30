import { type Page, expect, test } from '@playwright/test'
import { KON_CALCS, konCourseEngine } from '../src/engine/kon/engine.ts'
import { MAIN_GROUPS } from '../src/engine/kon/din8580.ts'
import { TOLERANCE_CHAINS } from '../src/engine/kon/tolerances.ts'

// Konstruktion 1 (M15 Schritt 7): „Einteilung nach DIN 8580“ mit Teilchenbild als Ablauf auf Knopfdruck, Baum zum Aufklappen und Prozessketten;
// „Grundsätze des Gestaltens“ mit Kostentreppe zum Schieben, Flächen im Schnitt, Rangfolge und Stellen zum Antippen.

type Course = 'kon-din8580' | 'kon-grundsaetze'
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
function taskOf(course: Course, level: Level, kind: string) {
  for (let i = 0; i < 4000; i++) {
    const ref = { level, seed: 10000 + i }
    if (KON_CALCS.generatorOf(course, ref)?.kind === kind) return { seed: ref.seed, task: konCourseEngine(course).planGuidedTask(ref) }
  }
  throw new Error(`Keine Aufgabe ${kind} in Stufe ${level}`)
}
const answers = (page: Page) => page.getByRole('group', { name: 'Antworten' }).getByRole('button')
const correctFeedback = (page: Page) => page.getByText('Richtig!', { exact: true })
const next = (page: Page) => page.getByRole('button', { name: /^(Weiter|Ergebnis ansehen)$/ })
type Step = ReturnType<typeof taskOf>['task']['steps'][number]

// einen Schritt richtig lösen: Antwort wählen, Zeilen zuordnen oder Einträge an ihren Platz schieben
async function solve(page: Page, step: Step) {
  if (step.match) {
    const rows = page.getByRole('list', { name: 'Zuordnungen' }).getByRole('listitem')
    for (const [i, row] of step.match.rows.entries()) await rows.nth(i).getByRole('button', { name: step.match.targets.find((t) => t.id === row.answer)!.content, exact: true }).click()
    await page.getByRole('button', { name: 'Prüfen' }).click()
  } else if (step.order) {
    const rows = page.getByRole('list', { name: 'Reihenfolge' }).getByRole('listitem')
    for (const [i, item] of step.order.items.entries()) {
      let from = (await rows.allTextContents()).findIndex((text) => text.includes(item.content))
      for (; from > i; from--) await rows.nth(from).getByRole('button', { name: 'Nach oben' }).click()
    }
    await page.getByRole('button', { name: 'Prüfen' }).click()
  } else await answers(page).nth(step.choices.findIndex((c) => c.correct)).click()
  await expect(correctFeedback(page)).toBeVisible()
  await expectCleanPage(page, step.id)
  await next(page).click()
}

test('DIN 8580: Thema in „Einteilung und Grundlagen“, Teilchenbild lesen und im Ergebnis ablaufen lassen', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/fach/konstruktion')
  await page.getByRole('link', { name: /^Einteilung und Grundlagen/ }).click()
  await expect(page.getByRole('link', { name: /^Grundsätze des Gestaltens/ })).toBeVisible()
  await page.getByRole('link', { name: /^Einteilung nach DIN 8580/ }).click()
  await expect(page).toHaveURL(/#\/thema\/kon-din8580$/)
  for (const name of ['Hauptgruppen und Zusammenhalt', 'Umformen, Trennen, Fügen genauer', 'Prozessketten']) await expect(page.getByRole('checkbox', { name, exact: true })).toBeChecked()
  await expectCleanPage(page, 'Thema')

  const { seed, task } = taskOf('kon-din8580', 1, 'din-bild')
  await page.goto(`./#/ueben/kon-din8580/1-${seed}`)
  await expect(page.getByTestId('kon-cohesion').first()).toBeVisible()
  for (const step of task.steps) await solve(page, step)

  // läuft nur auf Knopfdruck
  const play = page.getByTestId('cohesion-play')
  await expect(play).toHaveAttribute('data-state', 'idle')
  await play.getByRole('button', { name: 'Ablaufen lassen' }).click()
  await expect(play).toHaveAttribute('data-state', 'done', { timeout: 15_000 })
  await play.getByRole('button', { name: /Fügen$/ }).click()
  await expect(play).toHaveAttribute('data-main', 'fuegen')
  await expect(play).toHaveAttribute('data-state', 'idle')
  await play.getByTestId('cohesion-time').fill('100')
  await expect(play.getByTestId('cohesion-text')).toContainText('wird vermehrt')
  await expectCleanPage(page, 'Teilchenbild')
  expect(errors).toEqual([])
})

test('DIN 8580: Baum auf der Karte aufklappen, Bild wählen und Prozesskette ordnen', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/karten/kon-din8580/kon-din-hauptgruppen')
  const tree = page.getByTestId('din-tree')
  await expect(tree.locator('[data-group]')).toHaveCount(MAIN_GROUPS.length)
  for (const { id } of MAIN_GROUPS) {
    const group = tree.locator(`[data-group="${id}"]`)
    await group.getByRole('button').click()
    await expect(group.getByRole('button')).toHaveAttribute('aria-expanded', 'true')
    await expectCleanPage(page, `Baum ${id}`)
  }
  await expect(tree.locator('[aria-expanded="true"]')).toHaveCount(1)

  const pick = taskOf('kon-din8580', 1, 'din-bild-wahl')
  await page.goto(`./#/ueben/kon-din8580/1-${pick.seed}`)
  await expect(answers(page).getByTestId('kon-cohesion')).toHaveCount(4)
  await solve(page, pick.task.steps[0])

  const chain = taskOf('kon-din8580', 1, 'kette-ordnen')
  await page.goto(`./#/ueben/kon-din8580/1-${chain.seed}`)
  for (const step of chain.task.steps) await solve(page, step)
  await expect(page.getByTestId('process-chain').getByRole('listitem')).toHaveCount(chain.task.steps[0].order!.items.length)
  await expectCleanPage(page, 'Prozesskette')
  expect(errors).toEqual([])
})

test('Grundsätze: Flächen im Schnitt zuordnen, Rangfolge ordnen, Toleranz festlegen und Zielkonflikt abwägen', async ({ page }) => {
  const errors = collectErrors(page)
  for (const [level, kind, figure] of [[1, 'flaechen', 'part-surfaces'], [1, 'abfall-ordnen', 'waste-stairs'], [3, 'toleranz-stufen', 'tolerance-stairs'], [2, 'konflikt', 'goal-balance']] as const) {
    const { seed, task } = taskOf('kon-grundsaetze', level, kind)
    await page.goto(`./#/ueben/kon-grundsaetze/${level}-${seed}`)
    for (const step of task.steps) await solve(page, step)
    await expect(page.getByRole('heading', { name: 'Geschafft!' })).toBeVisible()
    await expect(page.getByTestId(figure)).toBeVisible()
    await expectCleanPage(page, kind)
  }
  expect(errors).toEqual([])
})

test('Grundsätze: ungünstige Stelle antippen, auf der Karte die Toleranz schieben', async ({ page }) => {
  const errors = collectErrors(page)
  const { seed, task } = taskOf('kon-grundsaetze', 2, 'grund-stelle')
  await page.goto(`./#/ueben/kon-grundsaetze/2-${seed}`)
  await page.locator(`[data-tap="${task.steps[0].choices.find((c) => c.correct)!.spot}"]`).first().click()
  await expect(correctFeedback(page)).toBeVisible()
  await expectCleanPage(page, 'Stelle')

  await page.goto('./#/karten/kon-grundsaetze/kon-gs-toleranz')
  const play = page.getByTestId('tolerance-play')
  const { steps } = TOLERANCE_CHAINS[0]
  await play.getByTestId('tolerance-slider').fill('0')
  await expect(play.locator('[data-step="0"]')).toHaveAttribute('data-active', 'true')
  await expect(play.getByTestId('tolerance-text')).not.toContainText(steps[1].process)
  // je feiner, desto mehr Arbeitsgänge
  await play.getByTestId('tolerance-slider').fill('100')
  await expect(play.locator('[data-step="3"]')).toHaveAttribute('data-active', 'true')
  await expect(play.getByTestId('tolerance-text')).toContainText(steps.map((s) => s.process).join(', dann '))
  await expectCleanPage(page, 'Kostentreppe')
  expect(errors).toEqual([])
})
