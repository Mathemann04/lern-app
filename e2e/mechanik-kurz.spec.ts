import { type Page, expect, test } from '@playwright/test'
import { type QuickTask, buildQuickTask } from '../src/engine/mech/quickQuestions.ts'
import { VARIANTS } from '../src/engine/quiz/numbers.ts'

// Kurze Fragen für jeden Tag in Technischer Mechanik 1 (M11 Schritt 4b): fünf am Tag über „Wiederholen“ auf der Klausur-Karte,
// falsche kommen in anderer Fassung wieder, danach „für heute erledigt“, am nächsten Tag neue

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

const TASK_URL = /#\/ueben\/mech-kurz\/1-(\d+)\?wiederholen=mechanik$/
const answers = (page: Page) => page.getByRole('group', { name: 'Antworten' }).getByRole('button')
const card = (page: Page) => page.getByRole('region', { name: 'Klausur' })
const noOf = (seed: number) => Math.floor((seed - 500_000) / VARIANTS)

// Aufgabe auf dem Bildschirm, nach ihrer Adresse; not: nicht mehr diese
async function current(page: Page, not?: number): Promise<{ task: QuickTask; seed: number }> {
  await expect.poll(() => Number(TASK_URL.exec(page.url())?.[1] ?? not ?? 0)).not.toBe(not ?? 0)
  const seed = Number(TASK_URL.exec(page.url())![1])
  return { task: buildQuickTask({ level: 1, seed }), seed }
}

async function answer(page: Page, task: QuickTask, wrongFirst = false) {
  const { choices } = task.steps[0]
  await expect(answers(page)).toHaveCount(choices.length)
  await expectCleanPage(page, `Frage ${task.ref.seed}`)
  if (wrongFirst) {
    await answers(page).nth(choices.findIndex((c) => !c.correct)).click()
    await expect(page.getByText('Nicht ganz. Versuch es noch einmal.')).toBeVisible()
  }
  await answers(page).nth(choices.findIndex((c) => c.correct)).click()
  await page.getByRole('button', { name: 'Ergebnis ansehen' }).click()
  await expect(page.getByRole('heading', { name: 'Geschafft!' })).toBeVisible()
  await expectCleanPage(page, `Ergebnis ${task.ref.seed}`)
}

const next = (page: Page) => page.getByRole('link', { name: 'Weiter', exact: true }).click()

test('fünf Fragen am Tag: falsche kommt als Zusatzfrage wieder, dann erledigt, am nächsten Tag neue', async ({ page }) => {
  const errors = collectErrors(page)
  await page.clock.install({ time: new Date(2027, 0, 11, 9, 0) })
  await page.goto('./#/fach/mechanik')
  // nirgends als Thema, nur über „Wiederholen“
  await expect(page.getByRole('link', { name: /^Kurze Fragen/ })).toHaveCount(0)
  await card(page).getByRole('link', { name: 'Wiederholen 5 kurze Fragen' }).click()
  const seeds: number[] = []
  const kinds: string[] = []
  for (let i = 1; i <= 5; i++) {
    const { task, seed } = await current(page, seeds.at(-1))
    seeds.push(seed)
    kinds.push(task.kind)
    await expect(page.getByTestId('daily-position')).toHaveText(`Kurze Fragen · heute ${i} von 5`)
    await expect(page.getByText('Stufe 1')).toHaveCount(0)
    await expect(page.getByRole('link', { name: 'Aufgabe beenden' })).toHaveAttribute('href', '#/fach/mechanik')
    await answer(page, task, i === 2)
    await expect(page.getByTestId('daily-position')).toHaveText(`Kurze Fragen · heute ${i} von 5`)
    if (i === 3) {
      // Neuladen zählt nicht doppelt; unterwegs zurück zum Fach
      await page.reload()
      await expect(page.getByTestId('daily-position')).toHaveText('Kurze Fragen · heute 3 von 5')
      await page.getByRole('link', { name: 'Aufgabe beenden' }).click()
      await card(page).getByRole('link', { name: 'Wiederholen noch 2 kurze Fragen' }).click()
    } else await next(page)
  }
  expect(kinds).toEqual(['wertigkeit', 'bestimmt', 'gleichung', 'bestimmt', 'gleichung'])
  // die falsch beantwortete in einer anderen Fassung
  const extra = await current(page, seeds[4])
  expect(noOf(extra.seed)).toBe(noOf(seeds[1]))
  expect(extra.seed).not.toBe(seeds[1])
  await expect(page.getByTestId('daily-position')).toHaveText('Kurze Fragen · heute eine Zusatzfrage')
  await expect(page.getByTestId('review-note')).toBeVisible()
  // die einzige offene übersprungen: Hinweis, und über die Karte kommt sie wieder
  await page.getByRole('link', { name: 'Überspringen' }).click()
  await expect(page.getByRole('heading', { name: 'Nur noch die übersprungene Frage ist fällig' })).toBeVisible()
  await page.getByRole('link', { name: 'Zu Technische Mechanik 1' }).click()
  await card(page).getByRole('link', { name: 'Wiederholen noch 1 kurze Frage' }).click()
  const again = await current(page)
  expect(noOf(again.seed)).toBe(noOf(seeds[1]))
  await answer(page, again.task)
  await next(page)
  await expect(page.getByRole('heading', { name: 'Für heute ist alles wiederholt' })).toBeVisible()
  await expect(page.getByTestId('review-done-text')).toContainText('Morgen gibt es wieder 5 kurze Fragen. Eine Frage kommt später wieder')
  await expectCleanPage(page, 'erledigt')
  await page.getByRole('link', { name: 'Zu Technische Mechanik 1' }).click()
  await expect(card(page).getByTestId('review-none')).toHaveText(/für heute erledigt$/)
  // über Mitternacht offen geblieben: beim Zurückkommen zählt der neue Tag
  await page.clock.setFixedTime(new Date(2027, 0, 12, 7, 0))
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  await expect(card(page).getByRole('link', { name: /^Wiederholen 5 kurze Fragen/ })).toBeVisible()
  await page.clock.setFixedTime(new Date(2027, 0, 11, 22, 0))
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  await card(page).getByRole('link', { name: /Klausur-Überblick/ }).click()
  await expect(page.getByTestId('overview-daily-text')).toHaveText('Die kurzen Fragen für heute sind erledigt.')
  await expectCleanPage(page, 'Überblick')
  await page.goto('./#/fortschritt')
  await expect(page.getByRole('region', { name: 'Kurze Fragen' })).toContainText('6 gelöst · zuletzt 5 von 6 ohne Fehler')
  await expectCleanPage(page, 'Fortschritt')

  // am nächsten Tag: wieder fünf, zuerst die falsch beantwortete
  await page.clock.setFixedTime(new Date(2027, 0, 12, 10, 0))
  await page.goto('./#/klausur/mechanik')
  await expect(page.getByTestId('overview-daily-text')).toHaveText(/^Für heute sind 5 kurze Fragen offen/)
  await page.getByRole('link', { name: 'Kurze Fragen', exact: true }).click()
  const tomorrow = await current(page)
  expect(noOf(tomorrow.seed)).toBe(noOf(seeds[1]))
  await expect(page.getByTestId('daily-position')).toHaveText('Kurze Fragen · heute 1 von 5')
  // „Überspringen“: eine andere, die übersprungene zählt nicht
  await page.getByRole('link', { name: 'Überspringen' }).click()
  const other = await current(page, tomorrow.seed)
  expect(noOf(other.seed)).not.toBe(noOf(tomorrow.seed))
  await expect(page.getByTestId('daily-position')).toHaveText('Kurze Fragen · heute 1 von 5')
  expect(errors).toEqual([])
})

test('fünf erledigt und eine Klausuraufgabe fällig: Karte und Seite führen hin; Fortschritt löschen beginnt den Tag neu', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/fach/mechanik')
  await page.evaluate(() => {
    const now = new Date()
    const two = (n: number) => String(n).padStart(2, '0')
    const day = `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`
    localStorage.setItem('rechenweg-taeglich', JSON.stringify({ 'mech-kurz': { day, seeds: [505050, 510050, 515050, 510100] } }))
    localStorage.setItem('rechenweg-wiederholung', JSON.stringify({ tick: 1, last: null, items: { 'klausur-mechanik:3': { box: 0, dueTick: 0, dueAt: 5, variant: 0, answeredAt: 5 } } }))
  })
  await page.reload()
  await card(page).getByRole('link', { name: 'Wiederholen noch 1 kurze Frage, 1 Klausuraufgabe fällig' }).click()
  const { task } = await current(page)
  await answer(page, task)
  await next(page)
  await expect(page.getByRole('link', { name: 'Fällige Klausuraufgabe wiederholen' })).toHaveAttribute('href', '#/klausur/mechanik/aufgabe/3')
  await page.getByRole('link', { name: 'Zu Technische Mechanik 1' }).click()
  await expect(card(page).getByRole('link', { name: 'Wiederholen 1 Klausuraufgabe fällig' })).toHaveAttribute('href', '#/klausur/mechanik/aufgabe/3')
  await page.goto('./#/fortschritt')
  await page.getByRole('button', { name: 'Fortschritt löschen' }).click()
  await page.getByRole('button', { name: 'Ja, löschen' }).click()
  await page.goto('./#/fach/mechanik')
  await expect(card(page).getByRole('link', { name: 'Wiederholen 5 kurze Fragen' })).toBeVisible()
  expect(errors).toEqual([])
})
