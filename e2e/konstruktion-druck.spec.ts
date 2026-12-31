import { type Page, expect, test } from '@playwright/test'
import { KON_CALCS, konCourseEngine } from '../src/engine/kon/engine.ts'
import { ratToNumber } from '../src/engine/rational.ts'

// Konstruktion 1 (M15 Schritt 9): „Additive Fertigungsverfahren“ und „Gestaltung von 3D-Druck-Teilen“ mit Druckverfahren als Ablauf auf Knopfdruck,
// Schichtdicke, Überhangwinkel und Lage auf dem Druckbett zum Anfassen; geführt und frei.

type Level = 1 | 2 | 3
type Course = 'kon-additiv' | 'kon-druckteile'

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

type Task = ReturnType<ReturnType<typeof konCourseEngine>['planGuidedTask']>
type Step = Task['steps'][number]
// erste Aufgabe einer Art (auf Wunsch mit einer Bedingung)
function taskOf(course: Course, level: Level, kind: string, fits: (task: Task) => boolean = () => true) {
  for (let i = 0; i < 4000; i++) {
    const ref = { level, seed: 10000 + i }
    if (KON_CALCS.generatorOf(course, ref)?.kind !== kind) continue
    const task = konCourseEngine(course).planGuidedTask(ref)
    if (fits(task)) return { seed: ref.seed, task }
  }
  throw new Error(`Keine Aufgabe ${kind} in Stufe ${level}`)
}
const answers = (page: Page) => page.getByRole('group', { name: 'Antworten' }).getByRole('button')
const correctFeedback = (page: Page) => page.getByText('Richtig!', { exact: true })
const next = (page: Page) => page.getByRole('button', { name: /^(Weiter|Ergebnis ansehen)$/ })

async function solve(page: Page, step: Step) {
  if (step.match?.rows.every((r) => r.spot !== undefined)) {
    // „Beschriften“: Namen der Reihe nach im Feld unter dem Bild wählen
    const picker = page.getByTestId('label-picker')
    for (const row of step.match.rows) {
      await expect(picker).toHaveAttribute('data-spot', String(row.spot))
      await picker.getByRole('button', { name: step.match.targets.find((t) => t.id === row.answer)!.content, exact: true }).click()
    }
    await page.getByRole('button', { name: 'Prüfen' }).click()
  } else if (step.match) {
    const rows = page.getByRole('list', { name: 'Zuordnungen' }).getByRole('listitem')
    for (const [i, row] of step.match.rows.entries()) await rows.nth(i).getByRole('button', { name: step.match.targets.find((t) => t.id === row.answer)!.content, exact: true }).click()
    await page.getByRole('button', { name: 'Prüfen' }).click()
  } else await answers(page).nth(step.choices.findIndex((c) => c.correct)).click()
  await expect(correctFeedback(page)).toBeVisible()
  await expectCleanPage(page, step.id)
  await next(page).click()
}
async function solveFree(page: Page, task: Task) {
  const pad = page.getByRole('group', { name: 'Zahl eingeben' })
  for (const step of task.steps) {
    if (!step.numeric) await answers(page).nth(step.choices.findIndex((c) => c.correct)).click()
    else {
      for (const c of String(Math.round(ratToNumber(step.numeric.value) * 1000) / 1000)) await pad.getByRole('button', { name: c === '.' ? 'Komma' : c, exact: true }).click()
      await pad.getByRole('button', { name: 'Prüfen' }).click()
    }
    await expect(correctFeedback(page), step.id).toBeVisible()
    await expectCleanPage(page, step.id)
    await next(page).click()
  }
  await expect(page.getByRole('heading', { name: 'Geschafft!' })).toBeVisible()
}

test('Additive Fertigung: beide Themen im Gebiet Urformen, Verfahren am Bild erkennen und auf Knopfdruck drucken', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/gebiet/kon-urformen')
  const section = page.getByRole('region', { name: 'Additive Fertigung' })
  await expect(section.getByRole('link', { name: /^Gestaltung von 3D-Druck-Teilen/ })).toHaveAttribute('href', '#/thema/kon-druckteile')
  await section.getByRole('link', { name: /^Additive Fertigungsverfahren/ }).click()
  await expect(page).toHaveURL(/#\/thema\/kon-additiv$/)
  await expect(page.getByRole('radio', { name: /^Frei/ })).toBeEnabled()
  await expectCleanPage(page, 'Thema')

  const { seed, task } = taskOf('kon-additiv', 1, 'ad-bild')
  await page.goto(`./#/ueben/kon-additiv/1-${seed}`)
  await expect(page.getByTestId('am-principle').first()).toBeVisible()
  for (const step of task.steps) await solve(page, step)
  const run = page.getByTestId('am-run').first()
  await expect(run).toHaveAttribute('data-running', 'false')
  await run.getByRole('button', { name: 'Drucken', exact: true }).click()
  await expect(run).toHaveAttribute('data-running', 'true')
  await expect(run).toHaveAttribute('data-running', 'false', { timeout: 20_000 })
  await expect(run.getByRole('button', { name: 'Noch einmal drucken' })).toBeVisible()
  await expectCleanPage(page, 'Ablauf')
  expect(errors).toEqual([])
})

test('Additive Fertigung: dünnere Schichten auf der Karte heißen kleinere Stufen, mehr Schichten und mehr Zeit; frei rechnen', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/karten/kon-additiv/kon-druck-schichten')
  const play = page.getByTestId('slope-play')
  const count = async () => Number((await play.getByTestId('slope-values').innerText()).match(/Schichten\s+(\d+)/)![1])
  const before = await count()
  const layer = Number(await play.getAttribute('data-layer'))
  await play.getByTestId('slope-layer').fill('0')
  expect(Number(await play.getAttribute('data-layer'))).toBeLessThan(layer)
  expect(await count()).toBeGreaterThan(before)
  await expect(play.getByTestId('slope-text')).toContainText('Feiner')
  await expectCleanPage(page, 'Karte')

  const { seed, task } = taskOf('kon-additiv', 2, 'ad-schichtzahl')
  await page.goto(`./#/frei/kon-additiv/2-${seed}`)
  await solveFree(page, task)
  await expectCleanPage(page, 'Ergebnis')
  expect(errors).toEqual([])
})

test('Druckteile: flache Schräge sackt ab, steile nicht; Teil drehen zeigt andere Bauhöhe', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/karten/kon-druckteile/kon-teil-winkel')
  const play = page.getByTestId('overhang-play')
  const slider = play.getByTestId('overhang-angle')
  const print = play.getByRole('button', { name: /^(Drucken|Noch einmal drucken)$/ })
  await expect(play).toHaveAttribute('data-done', 'false')
  await slider.fill('0')
  await print.click()
  await expect(play).toHaveAttribute('data-done', 'true', { timeout: 20_000 })
  await expect(play).toHaveAttribute('data-sag', 'true')
  await expect(play.getByTestId('overhang-verdict')).toContainText('sacken ab')
  await slider.fill((await slider.getAttribute('max'))!)
  await expect(play).toHaveAttribute('data-done', 'false')
  await print.click()
  await expect(play).toHaveAttribute('data-done', 'true', { timeout: 20_000 })
  await expect(play).toHaveAttribute('data-sag', 'false')
  await expectCleanPage(page, 'Überhang')

  await page.goto('./#/karten/kon-druckteile/kon-teil-lage')
  const bed = page.getByTestId('bed-play')
  await expect(bed.getByTestId('bed-verdict')).toContainText('zieht die Schichten auseinander')
  const pose = await bed.getAttribute('data-pose')
  await bed.getByRole('button', { name: 'Teil drehen' }).click()
  expect(await bed.getAttribute('data-pose')).not.toBe(pose)
  await expect(bed.getByTestId('bed-verdict')).not.toContainText('zieht die Schichten auseinander')
  await expectCleanPage(page, 'Lage')
  expect(errors).toEqual([])
})

test('Druckteile: Überhänge benennen, vier Lagen, Stelle antippen, Zapfen im Loch; frei den Winkel ausrechnen', async ({ page }) => {
  const errors = collectErrors(page)
  // „Bewegung reduzieren“: der Druck steht sofort fertig da
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const [level, kind, figure] of [[1, 'dt-grenze', 'test-body'], [2, 'dt-lagen', 'bed-poses'], [2, 'dt-stelle', 'print-spots'], [1, 'dt-spalt', 'pin']] as const) {
    const { seed, task } = taskOf('kon-druckteile', level, kind, (t) => t.steps.some((s) => s.figure))
    await page.goto(`./#/ueben/kon-druckteile/${level}-${seed}`)
    for (const [i, step] of task.steps.entries()) {
      if (step.figure && !step.choices.some((c) => c.figure) && i === task.steps.findIndex((s) => s.figure)) await expect(page.getByTestId(figure).first(), kind).toBeVisible()
      await solve(page, step)
    }
    await expect(page.getByRole('heading', { name: 'Geschafft!' })).toBeVisible()
    await expectCleanPage(page, kind)
  }
  await page.goto('./#/karten/kon-druckteile/kon-teil-winkel')
  await page.getByTestId('overhang-play').getByRole('button', { name: 'Drucken', exact: true }).click()
  await expect(page.getByTestId('overhang-play')).toHaveAttribute('data-done', 'true', { timeout: 1000 })

  const { seed, task } = taskOf('kon-druckteile', 3, 'dt-winkel')
  await page.goto(`./#/frei/kon-druckteile/3-${seed}`)
  await solveFree(page, task)
  await expectCleanPage(page, 'Ergebnis')
  expect(errors).toEqual([])
})
