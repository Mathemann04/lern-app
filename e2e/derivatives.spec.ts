import { type Page, expect, test } from '@playwright/test'
import { derive } from '../src/engine/derive/derive.ts'
import { wrongAnswers } from '../src/engine/derive/errorRules.ts'
import { toLatex } from '../src/engine/expr/print.ts'
import { prepare, prepareMistakes } from '../src/engine/derive/prepare.ts'
import { prepareDerivativeFree } from '../src/engine/check/derivativeFree.ts'
import { buildBlockDerivative } from '../src/engine/tasks/derivativeKit.ts'
import { type DerivBlock, derivativePlan, derivativePrepare } from '../src/engine/tasks/derivativeRecipes.ts'
import { parseTaskNumber, seedBlock } from '../src/engine/tasks/taskNumber.ts'

// Ableiten mit Bausteinen (M13 Schritt 4a-1): zwei Gruppen „Funktionen“ und „Regeln“, „nur“ innerhalb der Gruppe,
// gesperrter Knopf mit Hinweis, Aufgaben nur aus angekreuzten Bausteinen, zweite Ableitung geführt und frei,
// implizit und logarithmisch mit Nummer mit Baustein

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

const blocks = (page: Page) => page.getByRole('region', { name: 'Was soll drankommen?' })
const box = (page: Page, title: string) => blocks(page).getByRole('checkbox', { name: title, exact: true })
const start = (page: Page) => page.getByRole('link', { name: /geführt üben ·/ })
const blockedStart = (page: Page) => page.getByRole('button', { name: /geführt üben ·/ })
const example = (page: Page) => page.getByTestId('example')
const answers = (page: Page) => page.getByRole('group', { name: 'Antworten' }).getByRole('button')
const correctFeedback = (page: Page) => page.getByText('Richtig!', { exact: true })
const wrongFeedback = (page: Page) => page.getByText('Nicht ganz. Versuch es noch einmal.')
const stepTitle = (page: Page, title: string) => page.getByText(title, { exact: true })

const FUNCTIONS = ['Potenzen und Wurzeln', 'e-Funktion', 'Logarithmus', 'Winkelfunktionen', 'Umkehrfunktionen', 'Hyperbelfunktionen']
const RULES = ['Produktregel', 'Quotientenregel', 'Kettenregel', 'Logarithmisch ableiten', 'Implizit ableiten', 'Zweite Ableitung']

// Bausteine einer Aufgabe aus ihrer Nummer („kette.1-4711“), ohne die Aufgabe zu bauen
function combo(number: string): string[] {
  const ref = parseTaskNumber(number)!
  const own = seedBlock(ref.seed)!
  return [...derivativePlan(own.block as DerivBlock, ref.level, own.s)!.combo]
}

async function solveStep(page: Page) {
  const count = await answers(page).count()
  for (let i = 0; i < count; i++) {
    const button = answers(page).nth(i)
    if (await button.isDisabled()) continue
    await button.click()
    await correctFeedback(page).or(wrongFeedback(page)).waitFor()
    if (await correctFeedback(page).isVisible()) return
  }
  throw new Error('Keine richtige Antwort gefunden')
}

async function solveWholeTask(page: Page, resultLabel: string) {
  for (let step = 0; step < 30; step++) {
    if (await page.getByRole('heading', { name: 'Geschafft!' }).isVisible()) break
    await expect(page.locator('#question')).toBeVisible()
    await expectCleanPage(page, `Schritt ${step + 1}`)
    await solveStep(page)
    // mit Erklärung (Fehler vom 15.11.2026: „Zusammen: (f'(x))' = …“ ragte bei langen f' seitlich heraus)
    await expectCleanPage(page, `Schritt ${step + 1} gelöst`)
    await page.getByRole('button', { name: /^(Weiter|Ergebnis ansehen)$/ }).click()
  }
  await expect(page.getByRole('heading', { name: 'Geschafft!' })).toBeVisible()
  await expect(page.getByTestId('result')).toContainText(resultLabel)
  await expectCleanPage(page, 'Abschluss')
}

test('Seite „Ableiten“: Funktionen und Regeln in zwei Gruppen, alle angekreuzt, Stufen nach Verschachtelung', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/thema/ableiten')
  await expect(page.getByRole('heading', { name: 'Ableiten', level: 1 })).toBeVisible()
  await expect(blocks(page).getByRole('heading', { level: 3 })).toHaveText(['Funktionen', 'Regeln'])
  await expect(blocks(page).getByRole('checkbox')).toHaveCount(12)
  for (const title of [...FUNCTIONS, ...RULES]) await expect(box(page, title)).toBeChecked()
  // jeder Baustein hat in jeder Stufe Aufgaben
  await expect(blocks(page).getByText(/erst ab Stufe/)).toHaveCount(0)
  await expect(page.getByRole('radio', { name: /^Stufe 1: Einstieg/ })).toBeChecked()
  for (const name of ['Stufe 2: Grundlagen', 'Stufe 3: Kombiniert', 'Stufe 4: Klausur', 'Stufe 5: Profi']) {
    await expect(page.getByRole('radio', { name: new RegExp(`^${name}`) })).toBeEnabled()
  }
  await expect(start(page)).toHaveText('Stufe 1 geführt üben · alle Bausteine')
  await expect(example(page).locator('.katex').first()).toBeVisible()
  await expectCleanPage(page, 'Tätigkeit')
  expect(errors).toEqual([])
})

test('„nur“ kreuzt nur in der eigenen Gruppe ab; die Aufgabe hat nur angekreuzte Bausteine', async ({ page }) => {
  test.setTimeout(90_000)
  const errors = collectErrors(page)
  await page.goto('./#/thema/ableiten')
  await blocks(page).getByRole('button', { name: 'Nur Kettenregel' }).click()
  await expect(box(page, 'Kettenregel')).toBeChecked()
  for (const title of RULES.filter((t) => t !== 'Kettenregel')) await expect(box(page, title)).not.toBeChecked()
  // die Funktionen bleiben, wie sie sind
  for (const title of FUNCTIONS) await expect(box(page, title)).toBeChecked()

  await blocks(page).getByRole('button', { name: 'Nur e-Funktion' }).click()
  await expect(box(page, 'e-Funktion')).toBeChecked()
  for (const title of FUNCTIONS.filter((t) => t !== 'e-Funktion')) await expect(box(page, title)).not.toBeChecked()
  await expect(box(page, 'Kettenregel')).toBeChecked()
  await expect(box(page, 'Produktregel')).not.toBeChecked()
  await expect(start(page)).toHaveText('Stufe 1 geführt üben · 2 Bausteine')
  await expect(example(page).locator('.katex').first()).toBeVisible()

  await start(page).click()
  await expect(page).toHaveURL(/#\/ueben\/ableiten\/(exp|kette)\.1-\d+$/)
  const number = /((exp|kette)\.1-\d+)$/.exec(page.url())![1]
  for (const block of combo(number)) expect(['exp', 'kette'], number).toContain(block)
  await expect(page.getByText(`Aufgabe ${number}`)).toBeVisible()
  await solveWholeTask(page, 'f′(x)')

  // Stufe 3 (zwei Regeln ineinander) braucht eine Funktion mehr: Hinweis, mit Potenzen spielbar
  await page.goto('./#/thema/ableiten')
  await page.getByRole('radio', { name: /^Stufe 3/ }).check({ force: true })
  await expect(blockedStart(page)).toBeDisabled()
  await expect(page.getByTestId('blocked')).toContainText('Zu deiner Auswahl gibt es in Stufe 3 keine Aufgaben. Kreuze dazu z. B.')
  await box(page, 'Potenzen und Wurzeln').check()
  await expect(start(page)).toHaveText('Stufe 3 geführt üben · 3 Bausteine')
  await start(page).click()
  await expect(page).toHaveURL(/#\/ueben\/ableiten\/(potenzen|exp|kette)\.3-\d+$/)
  const deeper = /((potenzen|exp|kette)\.3-\d+)$/.exec(page.url())![1]
  for (const block of combo(deeper)) expect(['potenzen', 'exp', 'kette'], deeper).toContain(block)
  await solveWholeTask(page, 'f′(x)')
  await page.getByRole('link', { name: 'Nächste Aufgabe' }).click()
  await expect(page).toHaveURL(/#\/ueben\/ableiten\/(potenzen|exp|kette)\.3-\d+$/)
  const next = /((potenzen|exp|kette)\.3-\d+)$/.exec(page.url())![1]
  for (const block of combo(next)) expect(['potenzen', 'exp', 'kette'], next).toContain(block)
  expect(errors).toEqual([])
})

test('„Keine“, dann nur eine Regel: gesperrt mit Hinweis, mit einer Funktion dazu spielbar', async ({ page }) => {
  await page.goto('./#/thema/ableiten')
  await blocks(page).getByRole('button', { name: 'Keine' }).click()
  for (const checkbox of await blocks(page).getByRole('checkbox').all()) await expect(checkbox).not.toBeChecked()
  await expect(blockedStart(page)).toBeDisabled()
  await expect(page.getByTestId('blocked')).toHaveText('Kreuze mindestens einen Baustein an.')

  // eine Regel allein reicht nicht, sie braucht eine Funktion
  await box(page, 'Produktregel').check()
  await expect(blockedStart(page)).toBeDisabled()
  await expect(page.getByTestId('blocked')).toContainText('Zu deiner Auswahl gibt es in Stufe 1 keine Aufgaben. Kreuze dazu z. B.')
  await expectCleanPage(page, 'gesperrt')
  await box(page, 'Potenzen und Wurzeln').check()
  await expect(start(page)).toBeEnabled()
  await expect(start(page)).toHaveText('Stufe 1 geführt üben · 2 Bausteine')

  await blocks(page).getByRole('button', { name: 'Alle' }).click()
  await expect(start(page)).toHaveText('Stufe 1 geführt üben · alle Bausteine')
})

for (const number of ['zweite.1-1', 'zweite.3-2', 'zweite.4-1', 'zweite.5-2'])
  test(`Zweite Ableitung ${number} geführt: erst f′, dann f′′`, async ({ page }) => {
    test.setTimeout(60_000)
    const errors = collectErrors(page)
    await page.goto(`./#/ueben/ableiten/${number}`)
    await expect(page.getByText(/· Bilde die zweite Ableitung$/)).toBeVisible()
    await expect(stepTitle(page, 'Erste Ableitung')).toBeVisible()
    await solveStep(page)
    await page.getByRole('button', { name: 'Weiter' }).click()
    await expect(stepTitle(page, 'Zweite Ableitung')).toBeVisible()
    await solveWholeTask(page, 'f′′(x)')
    expect(errors).toEqual([])
  })

for (const [number, label] of [
  ['implizit.2-1', 'y′'],
  ['logarithmisch.4-1', 'f′(x)'],
  ['produkt.5-1', 'f′(x)'],
] as const)
  test(`Aufgabe ${number} lässt sich geführt lösen`, async ({ page }) => {
    test.setTimeout(60_000)
    const errors = collectErrors(page)
    await page.goto(`./#/ueben/ableiten/${number}`)
    await expect(page.getByText(`Aufgabe ${number}`)).toBeVisible()
    await solveWholeTask(page, label)
    expect(errors).toEqual([])
  })

test('Zweite Ableitung frei: die erste Ableitung ist „Fast!“, die zweite richtig', async ({ page }) => {
  const errors = collectErrors(page)
  const { task } = buildBlockDerivative('zweite', 2, 3)
  if (task.kind !== 'second') throw new Error('keine zweite Ableitung')
  const first = derive(task.expr).result
  const second = derive(first).result
  await page.goto('./#/frei/ableiten/zweite.2-3')
  await expect(page.locator('math-field[data-ready]')).toBeVisible()
  await expect(page.getByLabel('Deine Antwort')).toContainText('f′′(x)=')
  await expectCleanPage(page, 'frei')

  const answer = async (latex: string) =>
    page.evaluate((value) => {
      const mf = document.querySelector('math-field') as HTMLElement & { value: string; executeCommand: (c: string) => void }
      mf.value = value
      mf.executeCommand('commit')
    }, latex)
  const feedback = page.locator('[aria-live="polite"]')
  await answer(toLatex(first))
  await expect(feedback).toContainText('erst die erste Ableitung')
  await answer(toLatex(second))
  await expect(feedback).toContainText('Richtig!')
  await expectCleanPage(page, 'frei gelöst')
  expect(errors).toEqual([])
})

// Fallen wie in der Klausur (M13 Schritt 4a-2): Nummer mit x^e als Summand finden, ohne die Oberfläche
function numberWithPowerE(): { number: string; result: string } {
  for (let s = 1; s <= 2000; s++) {
    const built = buildBlockDerivative('potenzen', 3, s)
    if (built.trap !== 'x-hoch-e' || built.task.kind !== 'function' || !toLatex(built.task.expr).includes('x^{e}')) continue
    return { number: `potenzen.3-${s}`, result: toLatex(derive(built.task.expr).result) }
  }
  throw new Error('keine Aufgabe mit x^e')
}

test('Falle x^e frei: Tasten e und π statt y und Komma, typischer Fehler wird benannt', async ({ page }) => {
  const errors = collectErrors(page)
  const { number, result } = numberWithPowerE()
  await page.goto(`./#/frei/ableiten/${number}`)
  const field = page.locator('math-field[data-ready]')
  await expect(field).toBeVisible()
  await expect(page.getByText(`Aufgabe ${number}`)).toBeVisible()
  await expectCleanPage(page, 'frei')
  if (test.info().project.name === 'handy') {
    await field.tap()
    await expect(field).toBeFocused()
    const keycap = (value: string) => page.locator(`.MLK__keycap[data-keycap-value="${value}"]`).filter({ visible: true })
    await expect(keycap('e')).toHaveCount(1)
    await expect(keycap('\\\\pi')).toHaveCount(1)
    await expect(page.locator('.MLK__keycap', { hasText: /^y$/ }).filter({ visible: true })).toHaveCount(0)
    await keycap('e').tap()
    await keycap('\\\\pi').tap()
    await expect(field).toHaveJSProperty('value', 'e\\pi')
  }
  const answer = async (latex: string) =>
    page.evaluate((value) => {
      const mf = document.querySelector('math-field') as HTMLElement & { value: string; executeCommand: (c: string) => void }
      mf.value = value
      mf.executeCommand('commit')
    }, latex)
  const feedback = page.locator('[aria-live="polite"]')
  // x^e wie eine Exponentialfunktion abgeleitet: x^e · ln x statt e · x^{e − 1}
  await answer(result.replace('ex^{e - 1}', 'x^{e}\\ln x'))
  await expect(feedback).toContainText('wie eine Exponentialfunktion')
  await answer(result)
  await expect(feedback).toContainText('Richtig!')
  await expectCleanPage(page, 'frei gelöst')
  expect(errors).toEqual([])
})

// Vorher umformen (M13 Schritt 4a-3): Nummer mit Logarithmus zum Zerlegen finden, ohne die Oberfläche; frei dazu die Ableitung
// einer Umformung mit „Logarithmus eines Produkts als Produkt der Logarithmen“, die die App als diesen Fehler erkennt
function numberToPrepare(): { number: string; wrong: string; result: string } {
  for (let s = 1; s <= 3000; s++) {
    const entry = derivativePlan('log', 3, s)
    if (!entry || derivativePrepare(entry, 'log', 3, s) !== 'ln-zerlegen') continue
    const { task } = buildBlockDerivative('log', 3, s)
    if (task.kind !== 'function' || !task.prepare) continue
    const mistake = prepareMistakes(task.expr, task.prepare).find((w) => w.mistake.id === 'umf-ln-produkt-mal')
    if (!mistake) continue
    const number = `log.3-${s}`
    const wrong = toLatex(derive(mistake.result).result)
    const verdict = prepareDerivativeFree(parseTaskNumber(number)!).check(wrong)
    if (!('error' in verdict) || verdict.error?.id !== 'umf-ln-produkt-mal') continue
    return { number, wrong, result: toLatex(derive(prepare(task.expr, task.prepare)!.result).result) }
  }
  throw new Error('keine Aufgabe zum Umformen')
}

test('Vorher umformen geführt: erst „Umformen“ mit den Logarithmengesetzen, dann ableiten', async ({ page }) => {
  test.setTimeout(60_000)
  const errors = collectErrors(page)
  const { number } = numberToPrepare()
  await page.goto(`./#/ueben/ableiten/${number}`)
  await expect(page.getByText(`Aufgabe ${number}`)).toBeVisible()
  await expect(stepTitle(page, 'Umformen')).toBeVisible()
  await expect(page.locator('#question')).toContainText('Logarithmengesetzen')
  await expectCleanPage(page, 'Umformen')
  await solveWholeTask(page, 'f′(x)')
  expect(errors).toEqual([])
})

test('Vorher umformen frei: falsch zerlegter Logarithmus wird benannt, die Ableitung zählt', async ({ page }) => {
  const errors = collectErrors(page)
  const { number, wrong, result } = numberToPrepare()
  await page.goto(`./#/frei/ableiten/${number}`)
  await expect(page.locator('math-field[data-ready]')).toBeVisible()
  const answer = async (latex: string) =>
    page.evaluate((value) => {
      const mf = document.querySelector('math-field') as HTMLElement & { value: string; executeCommand: (c: string) => void }
      mf.value = value
      mf.executeCommand('commit')
    }, latex)
  const feedback = page.locator('[aria-live="polite"]')
  await answer(wrong)
  await expect(feedback).toContainText('Logarithmus eines Produkts')
  await expectCleanPage(page, 'frei falsch umgeformt')
  await answer(result)
  await expect(feedback).toContainText('Richtig!')
  expect(errors).toEqual([])
})

// Bild „Tangente und Steigung“ (M13 Schritt 4b-2): beim Ergebnis geführt (Tangente laufen lassen, Regler, typischer Fehler
// rot), frei mit der eigenen Ableitung (rot, wo sie nicht passt; richtig ohne Rot) und auf der Lernkarte
const TANGENT_NUMBER = 'kette.3-7'
function tangentAnswers(): { wrong: string; result: string } {
  const { task } = buildBlockDerivative('kette', 3, 7)
  if (task.kind !== 'function') throw new Error('keine Funktion')
  const wrong = wrongAnswers(task.expr).find((w) => w.errorRule.id === 'chain-inner-forgotten')
  if (!wrong) throw new Error('kein Fehler „innere Ableitung vergessen“')
  return { wrong: toLatex(wrong.result), result: toLatex(derive(task.expr).result) }
}

test('Bild „Tangente und Steigung“ beim Ergebnis: Tangente läuft, Regler, typischer Fehler rot', async ({ page }) => {
  test.setTimeout(90_000)
  const errors = collectErrors(page)
  await page.goto(`./#/ueben/ableiten/${TANGENT_NUMBER}`)
  await solveWholeTask(page, 'f′(x)')
  const graph = page.getByTestId('result').getByTestId('tangent-graph')
  await expect(graph).toBeVisible()
  await expect(graph.locator('[data-curve="f"]').first()).toBeVisible()
  await expect(graph.locator('[data-curve="d"]').first()).toBeAttached()
  await expect(graph.getByTestId('tangent-line')).toBeAttached()
  await expect(graph).toHaveAttribute('data-playing', 'false')
  // Tangente laufen lassen: läuft von links los, steht am Ende ganz rechts
  await graph.getByRole('button', { name: 'Tangente laufen lassen' }).click()
  await expect(graph).toHaveAttribute('data-playing', 'true')
  await expect(graph).toHaveAttribute('data-playing', 'false', { timeout: 15_000 })
  const last = Number(await graph.getByTestId('tangent-slider').getAttribute('max'))
  await expect(graph).toHaveAttribute('data-index', String(last))
  // Regler: an den Anfang, dann drei Stellen weiter
  const slider = graph.getByTestId('tangent-slider')
  await slider.focus()
  await page.keyboard.press('Home')
  await expect(graph).toHaveAttribute('data-index', '0')
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight')
  await expect(graph).toHaveAttribute('data-index', '3')
  await expect(graph.getByTestId('tangent-readout')).toContainText('Steigung der Tangente')
  // typischer Fehler: rot, wo er nicht zur Steigung passt
  await expect(graph.locator('[data-fits]')).toHaveCount(0)
  await graph.getByRole('button', { name: 'Typischen Fehler zeigen' }).click()
  await expect(graph.locator('[data-fits="false"]').first()).toBeAttached()
  await expect(graph).toContainText('typischen Fehler')
  await expectCleanPage(page, 'Tangente geführt')
  await graph.getByRole('button', { name: 'Fehler ausblenden' }).click()
  await expect(graph.locator('[data-fits]')).toHaveCount(0)
  expect(errors).toEqual([])
})

test('Bild „Tangente und Steigung“ frei: eigene Ableitung rot, wo sie nicht passt; richtig ohne Rot; Lernkarte', async ({ page }) => {
  const errors = collectErrors(page)
  const { wrong, result } = tangentAnswers()
  await page.goto(`./#/frei/ableiten/${TANGENT_NUMBER}`)
  await expect(page.locator('math-field[data-ready]')).toBeVisible()
  const answer = async (latex: string) =>
    page.evaluate((value) => {
      const mf = document.querySelector('math-field') as HTMLElement & { value: string; executeCommand: (c: string) => void }
      mf.value = value
      mf.executeCommand('commit')
    }, latex)
  const feedback = page.locator('[aria-live="polite"]')
  const graph = feedback.getByTestId('tangent-graph')
  await answer(wrong)
  await expect(graph).toBeVisible()
  await expect(graph.locator('[data-fits="false"]').first()).toBeAttached()
  await expect(graph).toContainText('rot, wo sie nicht passt')
  // ohne eigenen Knopf für den typischen Fehler: Das Bild zeigt die eigene Ableitung
  await expect(graph.getByRole('button', { name: 'Typischen Fehler zeigen' })).toHaveCount(0)
  await expectCleanPage(page, 'Tangente frei falsch')
  await answer(result)
  await expect(feedback).toContainText('Richtig!')
  await expect(graph.locator('[data-fits="false"]')).toHaveCount(0)
  await expect(graph.locator('[data-fits="true"]').first()).toBeAttached()
  await expect(graph).toContainText('liegt überall')
  await expectCleanPage(page, 'Tangente frei richtig')
  await page.goto('./#/karten/ableitungen/chain')
  await expect(page.getByLabel('Beispiel').getByTestId('tangent-graph')).toBeVisible()
  await expectCleanPage(page, 'Lernkarte Kettenregel')
  expect(errors).toEqual([])
})
