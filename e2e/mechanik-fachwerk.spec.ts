import { type Page, expect, test } from '@playwright/test'

// Technische Mechanik 1, Tätigkeit „Fachwerke“ (M11 Schritt 5a): Aufbau und Bestimmtheit mit „So wackelt es“, Nullstäbe antippen,
// Knotenpunktverfahren mit Stabkrafttabelle und „Knoten für Knoten“, freier Modus, Lernkarten.

const answers = (page: Page) => page.getByRole('group', { name: 'Antworten' }).getByRole('button')
const correct = (page: Page) => page.getByText('Richtig!', { exact: true })
const wrong = (page: Page) => page.getByText('Nicht ganz. Versuch es noch einmal.')
const next = (page: Page) => page.getByRole('button', { name: /^(Weiter|Ergebnis ansehen)$/ })

function collectErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  return errors
}

async function expectCleanPage(page: Page, context: string) {
  await expect(page.locator('code.text-red-700'), context).toHaveCount(0)
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(overflow, `${context}: ragt seitlich heraus`).toBeLessThanOrEqual(0)
}

// löst einen Schritt: Nullstäbe antippen und prüfen oder Antworten der Reihe nach probieren
async function solveStep(page: Page) {
  await expect(page.locator('#question')).toBeVisible()
  const pick = page.getByTestId('rod-pick')
  if (await pick.isVisible()) {
    await pick.locator('button[data-rod]').first().click()
    await pick.getByRole('button', { name: 'Prüfen' }).click()
    await expect(pick.locator('button[data-verdict]').first()).toBeVisible()
  } else {
    const count = await answers(page).count()
    for (let i = 0; i < count; i++) {
      const button = answers(page).nth(i)
      if (await button.isDisabled()) continue
      await button.click()
      await correct(page).or(wrong(page)).waitFor()
      if (await correct(page).isVisible()) break
    }
  }
  await next(page).click()
}

async function solveTask(page: Page) {
  for (let step = 0; step < 30; step++) {
    if (await page.getByRole('heading', { name: 'Geschafft!' }).isVisible()) return
    await solveStep(page)
  }
  await expect(page.getByRole('heading', { name: 'Geschafft!' })).toBeVisible()
}

test('Tätigkeit „Fachwerke“: drei Bausteine, fünf Stufen, Beispielbild', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/fach/mechanik')
  await page.getByRole('link', { name: /^Fachwerke/ }).first().click()
  await expect(page.getByRole('heading', { name: 'Fachwerke', level: 1 })).toBeVisible()
  for (const name of ['Aufbau und Bestimmtheit', 'Nullstäbe', 'Knotenpunktverfahren']) await expect(page.getByRole('checkbox', { name, exact: true })).toBeChecked()
  const levels = page.getByRole('radio', { name: /^Stufe \d/ })
  await expect(levels).toHaveCount(5)
  for (let i = 0; i < 5; i++) {
    await levels.nth(i).check({ force: true })
    await expect(page.getByTestId('example').locator('[data-truss]').first()).toBeVisible()
    await expectCleanPage(page, `Stufe ${i + 1}`)
  }
  expect(errors).toEqual([])
})

for (const id of ['aufbau.1-1', 'aufbau.2-2', 'aufbau.3-3', 'aufbau.4-1', 'aufbau.5-3', 'nullstab.1-1', 'nullstab.2-3', 'nullstab.3-2', 'nullstab.4-2', 'nullstab.5-3', 'knoten.1-1', 'knoten.2-5', 'knoten.3-2', 'knoten.4-7', 'knoten.5-4'])
  test(`Fachwerke ${id} lässt sich lösen`, async ({ page }) => {
    test.setTimeout(60_000)
    const errors = collectErrors(page)
    await page.goto(`./#/ueben/tm-fachwerk/${id}`)
    await expect(page.locator('[data-truss]').first()).toBeVisible()
    await solveTask(page)
    await expect(page.locator('[data-truss]').last()).toBeVisible()
    await expectCleanPage(page, id)
    if (id.startsWith('knoten')) await expect(page.getByTestId('rod-table')).toBeVisible()
    expect(errors).toEqual([])
  })

test('Nullstäbe antippen: Stab im Bild trifft, falscher und vergessener Stab bekommen einen Grund', async ({ page }) => {
  await page.goto('./#/ueben/tm-fachwerk/nullstab.2-3')
  const pick = page.getByTestId('rod-pick')
  await expect(pick).toBeVisible()
  const check = pick.getByRole('button', { name: 'Prüfen' })
  await expect(check).toBeDisabled()
  // Stab 1 an einer echten Stelle im Bild antippen (Mitte der Linie)
  const line = pick.locator('line[data-rod="1"]').first()
  const mid = await line.evaluate((el) => {
    const l = el as SVGLineElement
    const m = l.getScreenCTM()!
    const p = new DOMPoint((l.x1.baseVal.value + l.x2.baseVal.value) / 2, (l.y1.baseVal.value + l.y2.baseVal.value) / 2).matrixTransform(m)
    return { x: p.x, y: p.y }
  })
  await page.mouse.click(mid.x, mid.y)
  const one = pick.locator('button[data-rod="1"]')
  await expect(one).toHaveAttribute('aria-pressed', 'true')
  await pick.locator('button[data-rod="11"]').click()
  await check.click()
  // Stab 1 ist kein Nullstab, 11 ist einer, 5 und 10 fehlen
  await expect(one).toHaveAttribute('data-verdict', 'wrong')
  await expect(pick.locator('button[data-rod="11"]')).toHaveAttribute('data-verdict', 'hit')
  for (const rod of ['5', '10']) await expect(pick.locator(`button[data-rod="${rod}"]`)).toHaveAttribute('data-verdict', 'missed')
  await expect(pick.locator('[data-why="wrong"]')).toHaveCount(1)
  await expect(pick.locator('[data-why="missed"]')).toHaveCount(2)
  await expectCleanPage(page, 'nach dem Prüfen')
})

test('bewegliches Fachwerk: „So wackelt es“ läuft und bleibt stehen', async ({ page }) => {
  test.setTimeout(60_000)
  await page.goto('./#/ueben/tm-fachwerk/aufbau.5-3')
  await solveTask(page)
  const figure = page.locator('[data-wobble]')
  await expect(figure).toHaveAttribute('data-wobble', 'idle')
  await page.getByRole('button', { name: 'So wackelt es' }).click()
  await expect(figure).toHaveAttribute('data-wobble', 'running')
  await expect(figure).toHaveAttribute('data-wobble', 'done', { timeout: 10_000 })
})

test('„Knoten für Knoten“ füllt Bild und Tabelle, bei „Bewegung reduzieren“ steht gleich alles da', async ({ page }) => {
  test.setTimeout(60_000)
  await page.goto('./#/ueben/tm-fachwerk/knoten.2-5')
  await solveTask(page)
  const figure = page.locator('[data-solve]')
  await expect(figure).toHaveAttribute('data-solve', 'done')
  await page.getByRole('button', { name: 'Knoten für Knoten' }).click()
  await expect(figure).toHaveAttribute('data-solve', 'running')
  await expect(figure).toHaveAttribute('data-solve', 'done', { timeout: 20_000 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.getByRole('button', { name: 'Knoten für Knoten' }).click()
  await expect(figure).toHaveAttribute('data-solve', 'done')
})

// Kästchen der Reihe nach füllen: F_Ax, F_Ay, F_B, S_3, S_4, S_5
async function fill(page: Page, values: readonly string[]) {
  const fields = page.locator('math-field[data-ready]')
  await expect(fields).toHaveCount(values.length)
  for (const [i, value] of values.entries()) {
    const field = fields.nth(i)
    // Fokus notfalls erneut setzen (wie in mechanik.spec.ts)
    await expect(async () => {
      await field.focus()
      await expect(field).toBeFocused({ timeout: 1000 })
    }).toPass({ timeout: 10_000 })
    await page.keyboard.press('Control+A')
    await page.keyboard.press('Backspace')
    await page.keyboard.type(value)
  }
  await page.getByRole('button', { name: 'Prüfen', exact: true }).click()
}

test('Knotenpunktverfahren frei: Zug statt Druck ist ein typischer Fehler, dann richtig mit Tabelle', async ({ page }) => {
  test.setTimeout(90_000)
  const errors = collectErrors(page)
  await page.goto('./#/frei/tm-fachwerk/knoten.2-5')
  await fill(page, ['0', '12', '12', '20', '32', '20'])
  await expect(page.getByText(/Zug und Druck/).first()).toBeVisible()
  await fill(page, ['0', '12', '12', '20', '-32', '20'])
  await expect(page.getByText(/^Richtig!/).first()).toBeVisible()
  await expect(page.getByTestId('rod-table')).toBeVisible()
  await expectCleanPage(page, 'frei')
  expect(errors).toEqual([])
})

for (const id of ['tm-fachwerk', 'tm-fachwerk-beweglich', 'tm-nullstab', 'tm-knotenpunkt', 'tm-fachwerk-last'])
  test(`Lernkarte ${id} zeigt ein Fachwerk`, async ({ page }) => {
    const errors = collectErrors(page)
    await page.goto(`./#/karten/mechanik/${id}`)
    await expect(page.locator('[data-truss]').first()).toBeVisible()
    await expectCleanPage(page, id)
    expect(errors).toEqual([])
  })
