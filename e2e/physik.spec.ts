import { type Page, expect, test } from '@playwright/test'
import { PHYS_CALCS, physCourseEngine } from '../src/engine/phys/engine.ts'
import { formatText } from '../src/engine/quantity/numberDe.ts'
import { type Rational, parseDecimal, ratDiv, ratMul } from '../src/engine/rational.ts'
import type { Level } from '../src/engine/tasks/taskNumber.ts'

// Physik 1 (M10 Schritt 1a-1 und 1a-2): Seite des Fachs nach Teilen der Vorlesung (kommende Tätigkeiten blass), Tätigkeit
// „Einheiten und Messwerte“ mit den Bausteinen „Einheiten umrechnen“, „Vorsätze und Zehnerpotenzen“, „Einheiten prüfen“ und
// „Temperatur“ in drei benannten Stufen, Aufgaben geführt mit den Bildern „Einheiten kürzen“ und „drei Skalen“, Lernkarten
// mit Beispiel. Schritt 1a-3: frei rechnen (Zahl über den Ziffernblock, Einheit fest oder zum Antippen) und gezielt üben.
// Schritt 1b-1: Baustein „Signifikante Stellen“ mit dem Bild „Zahlenstrahl“ nach der Antwort. Schritt 1b-2a: Baustein
// „Messreihen“ mit dem Bild „Messreihe“ (Mittelwert und Band erst nach der Antwort), auch frei. Schritt 1b-2b: Baustein
// „Messabweichungen“ mit den Bildern „Zielscheibe“ (Schwerpunkt nach der Antwort, Scheiben als Antworten) und „Gauß-Kurve“
// (Anteile der Streifen nach der Antwort). Schritt 1b-3: Baustein „Skalare und Vektoren“ mit dem Bild „Pfeilkette“ (Windrose an den
// Achsen, gesuchter Pfeil erst nach der Antwort), Weg und Verschiebung, frei den Betrag eintippen

// erste Aufgabennummer einer Rechenart (die Engine aus src/ rechnet sie aus; neue Rechenarten verschieben die Nummern)
function seedOf(kind: string, level: Level): string {
  for (let seed = 10001; seed < 12000; seed++) if (PHYS_CALCS.generatorOf('phys-einheiten', { level, seed })?.kind === kind) return `${level}-${seed}`
  throw new Error(`Keine Aufgabe ${kind} in Stufe ${level}`)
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

// Alle Schritte lösen: Antworten durchprobieren, bis eine richtig ist; ist die Kette fertig, „Einheiten kürzen“ drücken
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
    const cut = page.getByRole('button', { name: 'Einheiten kürzen' })
    if (await cut.isVisible()) {
      await cut.click()
      await expect(page.getByTestId('unit-chain')).toHaveAttribute('data-struck', 'true')
    }
    await page.getByRole('button', { name: /^(Weiter|Ergebnis ansehen)$/ }).click()
  }
  await expect(page.getByRole('heading', { name: 'Geschafft!' })).toBeVisible()
}

test('Fach „Physik 1“: Tätigkeiten nach Teilen der Vorlesung, kommende blass mit „kommt noch“', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./')
  await page.getByRole('link', { name: /^Physik 1/ }).click()
  await expect(page).toHaveURL(/#\/fach\/physik$/)
  await expect(page.getByRole('heading', { name: 'Physik 1', level: 1 })).toBeVisible()
  await expect(page.getByRole('heading', { level: 3 })).toHaveText(['Grundlagen', 'Kinematik', 'Dynamik', 'Schwingungen'])
  await expect(page.getByRole('link', { name: /^Einheiten und Messwerte/ })).toHaveAttribute('href', '#/thema/phys-einheiten')
  // sechs Tätigkeiten kommen noch (ohne Link); „Bewegungen“ gibt es seit Schritt 2a-1 (e2e/physik-bewegung.spec.ts), „Kräfte“ seit
  // Schritt 3a-1 (e2e/physik-kraefte.spec.ts), „Diagramme“ seit Schritt 4a-1 (e2e/physik-diagramme.spec.ts)
  await expect(page.getByText('kommt noch', { exact: true })).toHaveCount(6)
  await expect(page.getByRole('link', { name: /^Bewegungen/ })).toHaveAttribute('href', '#/thema/phys-bewegung')
  await expect(page.getByRole('link', { name: /^Kräfte/ })).toHaveAttribute('href', '#/thema/phys-kraefte')
  await expect(page.getByRole('link', { name: /^Diagramme/ })).toHaveAttribute('href', '#/thema/phys-diagramme')
  await expect(page.getByText(/^Demnächst/)).toHaveCount(0)
  await expectCleanPage(page, 'Physik 1')
  expect(errors).toEqual([])
})

test('Tätigkeit „Einheiten und Messwerte“: fünf Bausteine, drei Stufen mit Namen, Beispiel, geführt und frei', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/thema/phys-einheiten')
  await expect(page.getByRole('heading', { name: 'Einheiten und Messwerte', level: 1 })).toBeVisible()
  for (const name of ['Einheiten umrechnen', 'Vorsätze und Zehnerpotenzen', 'Einheiten prüfen', 'Temperatur', 'Signifikante Stellen']) await expect(page.getByRole('checkbox', { name, exact: true })).toBeChecked()
  await expect(page.getByText('Wie schwer?')).toBeVisible()
  const levels = page.getByRole('radio', { name: /^(Grundlagen|Vertiefung|Klausurniveau):/ })
  await expect(levels).toHaveCount(3)
  for (const i of [0, 1, 2]) await expect(levels.nth(i)).toBeEnabled()
  // Beispiel aus der Auswahl, zufällig gezogen: eine Rechnung mit Formel oder eine Wissensfrage, die nicht immer eine Formel
  // hat (z. B. „Welche Zehnerpotenz gehört zu welchem Vorsatz?“); vorher wartete der Test auf eine Formel und scheiterte
  // bei einer solchen Frage
  const example = page.getByTestId('example')
  await expect(example).not.toContainText('Wird geladen')
  await expect(example.locator('.text-pretty')).not.toBeEmpty()
  // frei üben gibt es seit Schritt 1a-3
  await expect(page.getByText('kommt bald')).toHaveCount(0)
  await expect(page.getByRole('radio', { name: /^Frei/ })).toBeEnabled()
  await expectCleanPage(page, 'Tätigkeit Einheiten')
  // nur Vorsätze: Knopf zum Üben nennt einen Baustein
  await page.getByRole('button', { name: 'Nur Vorsätze und Zehnerpotenzen', exact: true }).click()
  await expect(page.getByRole('link', { name: /geführt üben · 1 Baustein$/ })).toBeVisible()
  await page.getByRole('button', { name: 'Alle', exact: true }).click()
  expect(errors).toEqual([])
})

test('Umrechnen: Lücke in der Kette, nach der Antwort „Einheiten kürzen“, Ergebnis erst nach der letzten Antwort', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/ueben/phys-einheiten/1-10003')
  const chain = page.getByTestId('unit-chain')
  await expect(chain).toBeVisible()
  await expect(page.getByTestId('chain-gap')).toHaveCount(1)
  await expect(chain).toHaveAttribute('data-struck', 'false')
  await expectCleanPage(page, 'Faktor')
  // falsche Antwort: „Warum ist das falsch?“ mit eigenem Text
  const count = await answers(page).count()
  let sawWrong = false
  for (let i = 0; i < count; i++) {
    await answers(page).nth(i).click()
    await correctFeedback(page).or(wrongFeedback(page)).waitFor()
    if (await wrongFeedback(page).isVisible()) sawWrong = true
    if (await correctFeedback(page).isVisible()) break
  }
  if (sawWrong) await expect(page.getByText(/Faktor|Stunde|Einheit|Sekunden|60/).first()).toBeVisible()
  await expect(page.getByTestId('chain-gap')).toHaveCount(0)
  await page.getByRole('button', { name: 'Einheiten kürzen' }).click()
  await expect(chain).toHaveAttribute('data-struck', 'true')
  await expect(page.getByTestId('chain-result')).toHaveCount(0)
  await page.getByRole('button', { name: /^(Weiter|Ergebnis ansehen)$/ }).click()
  // Ergebnis-Schritt: gekürzt, das Ergebnis der Kette steht erst nach der Antwort da
  await expect(page.getByTestId('unit-chain')).toHaveAttribute('data-struck', 'true')
  await expect(page.getByTestId('chain-result')).toHaveCount(0)
  await solveWholeTask(page)
  await expectCleanPage(page, 'Umrechnen fertig')
  expect(errors).toEqual([])
})

test('Aufgaben aller drei Stufen lassen sich lösen (Umrechnen und Vorsätze)', async ({ page }) => {
  test.setTimeout(120_000)
  const errors = collectErrors(page)
  for (const level of [1, 2, 3]) {
    for (const seed of [10001, 10002, 10004, 10005]) {
      await page.goto(`./#/ueben/phys-einheiten/${level}-${seed}`)
      await expect(page.locator('#question')).toBeVisible()
      await expectCleanPage(page, `${level}-${seed}`)
      await solveWholeTask(page)
      await expectCleanPage(page, `${level}-${seed} fertig`)
    }
  }
  expect(errors).toEqual([])
})

test('Temperatur: Bild „drei Skalen“ mit Fragezeichen auf der gefragten Skala, nach der Antwort der Wert', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto(`./#/ueben/phys-einheiten/${seedOf('temp-kelvin', 1)}`)
  const figure = page.getByTestId('thermo-scales')
  await expect(figure).toBeVisible()
  await expect(figure).toHaveAttribute('data-solved', 'false')
  await expect(figure.locator('[data-label="?"]')).toHaveCount(1)
  await expectCleanPage(page, 'Temperatur')
  const count = await answers(page).count()
  for (let i = 0; i < count; i++) {
    await answers(page).nth(i).click()
    await correctFeedback(page).or(wrongFeedback(page)).waitFor()
    if (await correctFeedback(page).isVisible()) break
  }
  await expect(figure).toHaveAttribute('data-solved', 'true')
  await expect(figure.locator('[data-label="?"]')).toHaveCount(0)
  // Klausurniveau: Fahrenheit und Kelvin über Celsius, drei Schritte; nach dem Ansatz bleibt das Fragezeichen
  await page.goto(`./#/ueben/phys-einheiten/${seedOf('temp-kette', 3)}`)
  await expect(page.getByTestId('thermo-scales')).toBeVisible()
  await solveWholeTask(page)
  await expectCleanPage(page, 'Temperatur Klausurniveau')
  expect(errors).toEqual([])
})

test('Einheiten prüfen: Einheit einer Formel und „Welche Formel kann stimmen?“ lassen sich lösen', async ({ page }) => {
  test.setTimeout(90_000)
  const errors = collectErrors(page)
  for (const [kind, level] of [
    ['einheit-formel', 2],
    ['einheit-basis', 3],
    ['formel-pruefen', 3],
  ] as const) {
    await page.goto(`./#/ueben/phys-einheiten/${seedOf(kind, level)}`)
    await expect(page.locator('#question')).toBeVisible()
    await expectCleanPage(page, kind)
    await solveWholeTask(page)
    await expectCleanPage(page, `${kind} fertig`)
  }
  expect(errors).toEqual([])
})

// eine Antwort nach der anderen, bis eine richtig ist
async function answerCorrectly(page: Page) {
  const count = await answers(page).count()
  for (let i = 0; i < count; i++) {
    const button = answers(page).nth(i)
    if (await button.isDisabled()) continue
    await button.click()
    await correctFeedback(page).or(wrongFeedback(page)).waitFor()
    if (await correctFeedback(page).isVisible()) return
  }
}

test('Signifikante Stellen: Zahlenstrahl erst nach der Antwort, Aufgaben aller Stufen lassen sich lösen', async ({ page }) => {
  test.setTimeout(150_000)
  const errors = collectErrors(page)
  for (const [kind, shape] of [
    ['genauigkeit', 'bereich'],
    ['runden', 'runden'],
  ] as const) {
    await page.goto(`./#/ueben/phys-einheiten/${seedOf(kind, 1)}`)
    await expect(page.locator('#question')).toBeVisible()
    await expect(page.getByTestId('number-line')).toHaveCount(0)
    await answerCorrectly(page)
    await expect(page.getByTestId('number-line')).toHaveAttribute('data-kind', shape)
    await expectCleanPage(page, `Zahlenstrahl ${kind}`)
  }
  for (const [kind, level] of [
    ['stellen-zaehlen', 1],
    ['stellen-zaehlen', 2],
    ['stellen-zaehlen', 3],
    ['genauigkeit', 2],
    ['genauigkeit', 3],
    ['runden', 2],
    ['runden', 3],
  ] as const) {
    await page.goto(`./#/ueben/phys-einheiten/${seedOf(kind, level)}`)
    await expect(page.locator('#question')).toBeVisible()
    await expectCleanPage(page, `${kind} ${level}`)
    await solveWholeTask(page)
    await expectCleanPage(page, `${kind} ${level} fertig`)
  }
  expect(errors).toEqual([])
})

// Schritt 1b-2a: Baustein „Messreihen“ mit dem Bild „Messreihe“
test('Messreihen: Mittelwert und Band erst nach der Antwort, Aufgaben aller Stufen lassen sich lösen', async ({ page }) => {
  test.setTimeout(150_000)
  const errors = collectErrors(page)
  await page.goto(`./#/ueben/phys-einheiten/${seedOf('mittelwert', 1)}`)
  const chart = page.getByTestId('series-chart')
  await expect(chart).toHaveAttribute('data-mean', 'hidden')
  await expectCleanPage(page, 'Mittelwert')
  await answerCorrectly(page)
  await expect(chart).toHaveAttribute('data-mean', 'shown')
  // Standardabweichung: die Abweichungen als Striche zur Linie, im nächsten Schritt das Band erst nach der Antwort
  await page.goto(`./#/ueben/phys-einheiten/${seedOf('standardabweichung', 2)}`)
  await expect(page.getByTestId('series-chart')).toHaveAttribute('data-deviations', 'shown')
  await answerCorrectly(page)
  await page.getByRole('button', { name: /^(Weiter|Ergebnis ansehen)$/ }).click()
  await expect(page.getByTestId('series-chart')).toHaveAttribute('data-band', 'hidden')
  await answerCorrectly(page)
  await expect(page.getByTestId('series-chart')).toHaveAttribute('data-band', 'shown')
  await expectCleanPage(page, 'Standardabweichung')
  for (const [kind, level] of [
    ['mittelwert', 2],
    ['standardabweichung', 1],
    ['standardabweichung', 3],
    ['messergebnis', 1],
    ['messergebnis', 2],
    ['auswertung', 3],
  ] as const) {
    await page.goto(`./#/ueben/phys-einheiten/${seedOf(kind, level)}`)
    await expect(page.locator('#question')).toBeVisible()
    await expectCleanPage(page, `${kind} ${level}`)
    await solveWholeTask(page)
    await expectCleanPage(page, `${kind} ${level} fertig`)
  }
  expect(errors).toEqual([])
})

// Schritt 1b-2b: Baustein „Messabweichungen“ mit den Bildern „Zielscheibe“ und „Gauß-Kurve“
test('Messabweichungen: Zielscheibe und Gauß-Kurve verraten nichts vor der Antwort, Aufgaben aller Stufen lassen sich lösen', async ({ page }) => {
  test.setTimeout(180_000)
  const errors = collectErrors(page)
  // Zielscheibe lesen: Schwerpunkt erst nach der Antwort
  await page.goto(`./#/ueben/phys-einheiten/${seedOf('zielscheibe', 1)}`)
  const target = page.getByTestId('target-figure')
  await expect(target).toHaveAttribute('data-center', 'hidden')
  await expectCleanPage(page, 'Zielscheibe')
  await answerCorrectly(page)
  await expect(target).toHaveAttribute('data-center', 'shown')
  // Zufällig oder systematisch: die passende Scheibe erst nach der Antwort
  await page.goto(`./#/ueben/phys-einheiten/${seedOf('abweichung-art', 1)}`)
  await expect(page.locator('#question')).toBeVisible()
  await expect(page.getByTestId('target-figure')).toHaveCount(0)
  await answerCorrectly(page)
  await expect(page.getByTestId('target-figure')).toBeVisible()
  // Welche Scheibe passt? Vier Scheiben als Antworten
  await page.goto(`./#/ueben/phys-einheiten/${seedOf('zielscheibe', 2)}`)
  await expect(answers(page)).toHaveCount(4)
  await expect(page.getByRole('group', { name: 'Antworten' }).getByTestId('target-figure')).toHaveCount(4)
  await expectCleanPage(page, 'Scheibe wählen')
  // Gauß-Kurve: eingefärbter Bereich gleich, Anteile der Streifen erst nach der Antwort
  await page.goto(`./#/ueben/phys-einheiten/${seedOf('gauss-anteil', 2)}`)
  const curve = page.getByTestId('gauss-curve')
  await expect(curve).toHaveAttribute('data-shade', 'shown')
  await expect(curve).toHaveAttribute('data-strips', 'hidden')
  await answerCorrectly(page)
  await expect(curve).toHaveAttribute('data-strips', 'shown')
  await expectCleanPage(page, 'Gauß-Kurve')
  for (const [kind, level] of [
    ['abweichung-art', 2],
    ['abweichung-art', 3],
    ['zielscheibe', 2],
    ['gauss-anteil', 1],
    ['gauss-anteil', 3],
    ['gauss-vergleich', 1],
    ['gauss-vergleich', 3],
  ] as const) {
    await page.goto(`./#/ueben/phys-einheiten/${seedOf(kind, level)}`)
    await expect(page.locator('#question')).toBeVisible()
    await expectCleanPage(page, `${kind} ${level}`)
    await solveWholeTask(page)
    await expectCleanPage(page, `${kind} ${level} fertig`)
  }
  expect(errors).toEqual([])
})

test('Lernkarten der Messabweichungen zeigen Zielscheibe und Gauß-Kurve', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/karten/phys-einheiten/phys-messabweichung')
  await expect(page.getByRole('heading', { name: 'Zufällige und systematische Abweichungen' }).first()).toBeVisible()
  await expect(page.getByTestId('target-figure').first()).toBeVisible()
  await expect(page.getByTestId('target-figure').first()).toHaveAttribute('data-center', 'shown')
  await expectCleanPage(page, 'Karte Messabweichungen')
  await page.goto('./#/karten/phys-einheiten/phys-gauss-anteile')
  await expect(page.getByRole('heading', { name: 'Anteile unter der Gauß-Kurve' }).first()).toBeVisible()
  await expect(page.getByTestId('gauss-curve').first()).toHaveAttribute('data-strips', 'shown')
  await expectCleanPage(page, 'Karte Anteile')
  await page.goto('./#/karten/phys-einheiten/phys-gauss-kurve')
  await expect(page.getByTestId('gauss-curve').first()).toHaveAttribute('data-curves', '2')
  await expectCleanPage(page, 'Karte Gauß-Kurve')
  expect(errors).toEqual([])
})

test('Lernkarte „Standardabweichung“ zeigt die Messreihe mit Band', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/karten/phys-einheiten/phys-standardabweichung')
  await expect(page.getByRole('heading', { name: 'Standardabweichung', exact: true }).first()).toBeVisible()
  const chart = page.getByTestId('series-chart').first()
  await expect(chart).toBeVisible()
  await expect(chart).toHaveAttribute('data-band', 'shown')
  await expectCleanPage(page, 'Karte Standardabweichung')
  expect(errors).toEqual([])
})

test('Lernkarte „Ergebnis sinnvoll runden“ zeigt den Zahlenstrahl', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/karten/phys-einheiten/phys-runden')
  await expect(page.getByRole('heading', { name: 'Ergebnis sinnvoll runden' })).toBeVisible()
  await expect(page.getByTestId('number-line').first()).toBeVisible()
  await expectCleanPage(page, 'Karte Runden')
  expect(errors).toEqual([])
})

test('Lernkarte „Temperatur“ zeigt die drei Skalen mit allen Werten', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/karten/phys-einheiten/phys-temperatur')
  await expect(page.getByRole('heading', { name: /Kelvin und Grad Celsius/ })).toBeVisible()
  const figure = page.getByTestId('thermo-scales').first()
  await expect(figure).toBeVisible()
  await expect(figure.locator('[data-label="?"]')).toHaveCount(0)
  await expectCleanPage(page, 'Karte Temperatur')
  expect(errors).toEqual([])
})

test('Lernkarte „Einheiten umrechnen“ zeigt ein Beispiel mit gekürzter Kette', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/karten/phys-einheiten/phys-umrechnen')
  await expect(page.getByRole('heading', { name: /Einheiten umrechnen/ })).toBeVisible()
  await expect(page.getByTestId('unit-chain')).toHaveAttribute('data-struck', 'true')
  await expectCleanPage(page, 'Karte Umrechnen')
  expect(errors).toEqual([])
})

// --- Schritt 1a-3: frei rechnen und gezielt üben ---

const engine = physCourseEngine('phys-einheiten')

// Nummer als Aufgabe
function refOf(kind: string, level: Level) {
  const seed = Number(seedOf(kind, level).split('-')[1])
  return { level, seed }
}

// Zahl als Tastenfolge, gerundet auf drei (oder significant) gültige Ziffern: „4,32 · 10⁴“ → 4 , 3 2 ·10ⁿ 4
function keysOf(value: Rational, significant = 3): string[] {
  const sup: Record<string, string> = { '⁻': '-', '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9' }
  const [mantissa, power] = formatText(value, { significant }).split(' · 10')
  const keys: string[] = []
  for (const c of mantissa) keys.push(c === ',' ? 'Komma' : c === '-' ? 'Minus' : c)
  if (power) {
    keys.push('mal zehn hoch')
    for (const c of [...power].map((s) => sup[s])) keys.push(c === '-' ? 'Minus' : c)
  }
  return keys
}

const pad = (page: Page) => page.getByRole('group', { name: 'Zahl eingeben' })

async function typeNumber(page: Page, value: Rational, significant = 3) {
  for (let i = 0; i < 16; i++) await pad(page).getByRole('button', { name: 'Löschen' }).click()
  for (const key of keysOf(value, significant)) await pad(page).getByRole('button', { name: key, exact: true }).click()
}

const check = (page: Page) => pad(page).getByRole('button', { name: 'Prüfen' }).click()

test('Frei rechnen mit fester Einheit: typischer Fehler, „fast“, richtig, dann der Lösungsweg', async ({ page }) => {
  const errors = collectErrors(page)
  const ref = refOf('umrechnen', 1)
  const answer = engine.prepareFree(ref).quantity!.answer
  await page.goto(`./#/frei/phys-einheiten/${ref.level}-${ref.seed}`)
  await expect(pad(page)).toBeVisible()
  await expect(page.getByText('Tippe das Ergebnis ein.')).toBeVisible()
  // die Einheit nennt die Aufgabe: keine Knöpfe dafür, keine Auswahl-Antworten
  await expect(page.getByRole('group', { name: 'Einheit' })).toHaveCount(0)
  await expect(page.getByRole('group', { name: 'Antworten' })).toHaveCount(0)
  await expectCleanPage(page, 'frei Umrechnen')

  await typeNumber(page, answer.wrongs[0].value)
  await check(page)
  await expect(page.getByText('Nicht ganz.', { exact: true })).toBeVisible()
  await expect(page.getByText(/^Typischer Fehler:/)).toBeVisible()
  await page.getByRole('button', { name: 'Warum ist das falsch?' }).click()
  await expect(page.getByRole('button', { name: 'Warum ist das falsch?' })).toHaveCount(0)

  await typeNumber(page, ratMul(answer.value, parseDecimal('1,02')!))
  await check(page)
  await expect(page.getByText('Fast: Prüfe deine Rundung.')).toBeVisible()

  await typeNumber(page, answer.value)
  await check(page)
  await expect(page.getByText('Richtig!', { exact: true })).toBeVisible()
  await expect(pad(page).getByRole('button', { name: 'Prüfen' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Lösungsweg ansehen' }).click()
  await expect(page.getByRole('region', { name: 'Lösungsweg' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Nächste Aufgabe' })).toHaveAttribute('href', /#\/frei\/phys-einheiten\/1/)
  await expectCleanPage(page, 'frei Umrechnen gelöst')
  expect(errors).toEqual([])
})

test('Frei: Mittelwert einer Messreihe eintippen, typischer Fehler wird genannt', async ({ page }) => {
  const errors = collectErrors(page)
  const ref = refOf('mittelwert', 1)
  const answer = engine.prepareFree(ref).quantity!.answer
  await page.goto(`./#/frei/phys-einheiten/${ref.level}-${ref.seed}`)
  await expect(pad(page)).toBeVisible()
  await expectCleanPage(page, 'frei Mittelwert')
  // mit allen Ziffern: Beim Mittelwert ist die Toleranz ein Fünftel der letzten Stelle der Messwerte
  await typeNumber(page, answer.wrongs[0].value, 8)
  await check(page)
  await expect(page.getByText('Nicht ganz.', { exact: true })).toBeVisible()
  await expect(page.getByText(/^Typischer Fehler:/)).toBeVisible()
  await typeNumber(page, answer.value, 8)
  await check(page)
  await expect(page.getByText('Richtig!', { exact: true })).toBeVisible()
  expect(errors).toEqual([])
})

test('Frei mit Einheit zum Antippen: erst Zahl und Einheit, andere Größe genannt, Einheit mit Vorsatz zählt', async ({ page }) => {
  const errors = collectErrors(page)
  const ref = refOf('vorsatz-formel', 3)
  const answer = engine.prepareFree(ref).quantity!.answer
  const units = answer.units!
  const other = units.find((u) => !u.factor)!
  const prefixed = units.find((u) => u.factor && u.latex !== answer.unit)!
  await page.goto(`./#/frei/phys-einheiten/${ref.level}-${ref.seed}`)
  await expect(page.getByText('Tippe das Ergebnis ein und wähle die Einheit.')).toBeVisible()
  const unitButtons = page.getByRole('group', { name: 'Einheit' }).getByRole('button')
  await expect(unitButtons).toHaveCount(units.length)
  await expectCleanPage(page, 'frei mit Einheit')

  // ohne Einheit lässt sich nicht prüfen
  await typeNumber(page, ratDiv(answer.value, prefixed.factor!))
  await expect(page.getByTestId('read-as')).toContainText('die Einheit fehlt noch')
  await expect(pad(page).getByRole('button', { name: 'Prüfen' })).toBeDisabled()

  // Einheit einer anderen Größe: ausdrücklich genannt
  await page.getByRole('group', { name: 'Einheit' }).getByRole('button', { name: other.words, exact: true }).click()
  await check(page)
  await expect(page.getByText('Falsche Einheit.')).toBeVisible()
  await expect(page.getByText(/^Gesucht ist/)).toBeVisible()

  // dieselbe Zahl mit der passenden Einheit mit Vorsatz
  const button = page.getByRole('group', { name: 'Einheit' }).getByRole('button', { name: prefixed.words, exact: true })
  await button.click()
  await expect(button).toHaveAttribute('aria-pressed', 'true')
  await check(page)
  await expect(page.getByText('Richtig!', { exact: true })).toBeVisible()
  await expect(page.getByTestId('number-field')).toBeVisible()
  await expectCleanPage(page, 'frei mit Einheit gelöst')
  expect(errors).toEqual([])
})

test('Temperatur frei: Bild „drei Skalen“ mit Fragezeichen, nach der richtigen Antwort der Wert', async ({ page }) => {
  const errors = collectErrors(page)
  const ref = refOf('temp-kelvin', 1)
  const answer = engine.prepareFree(ref).quantity!.answer
  await page.goto(`./#/frei/phys-einheiten/${ref.level}-${ref.seed}`)
  const figure = page.getByTestId('thermo-scales')
  await expect(figure).toHaveAttribute('data-solved', 'false')
  await expect(figure.locator('[data-label="?"]')).toHaveCount(1)
  await typeNumber(page, answer.value)
  await check(page)
  await expect(page.getByText('Richtig!', { exact: true })).toBeVisible()
  await expect(figure).toHaveAttribute('data-solved', 'true')
  await expect(figure.locator('[data-label="?"]')).toHaveCount(0)
  await expectCleanPage(page, 'frei Temperatur')
  expect(errors).toEqual([])
})

test('Frei: Aufgaben ohne Zahl als Ergebnis (Einheit einer Formel) gehen geführt', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto(`./#/frei/phys-einheiten/${seedOf('einheit-formel', 2)}`)
  await expect(answers(page).first()).toBeVisible()
  await expect(pad(page)).toHaveCount(0)
  await solveWholeTask(page)
  expect(errors).toEqual([])
})

test('Gezielt üben von der Lernkarte aus: Aufgabe mit diesem Fehler, Hinweis oben', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/karten/phys-einheiten/phys-umrechnen')
  const link = page.getByRole('link', { name: 'Gezielt üben' }).first()
  await expect(link).toBeVisible()
  await link.click()
  await expect(page).toHaveURL(/#\/ueben\/phys-einheiten\/\d-\d+\?fokus=phys-/)
  await expect(page.getByText(/^Gezielt üben:/)).toBeVisible()
  await expect(page.locator('#question')).toBeVisible()
  await expectCleanPage(page, 'gezielt üben')
  // auch aus dem freien Modus geführt: Dort steht der Fehler sicher unter den Antworten
  await page.goto('./#/frei/phys-einheiten/1?fokus=phys-temp-273')
  await expect(page).toHaveURL(/#\/ueben\/phys-einheiten\/\d-\d+\?fokus=phys-temp-273$/)
  await expect(answers(page).first()).toBeVisible()
  expect(errors).toEqual([])
})

test('Skalare und Vektoren: Pfeilkette mit Himmelsrichtungen, gesuchter Pfeil erst nach der Antwort, Aufgaben aller Stufen lassen sich lösen', async ({ page }) => {
  test.setTimeout(180_000)
  const errors = collectErrors(page)
  // Grundlagen: Pfeilkette mit Windrose an den Achsen; die Gesamtverschiebung erscheint erst nach der Antwort
  await page.goto(`./#/ueben/phys-einheiten/${seedOf('verschiebung', 1)}`)
  const figure = page.getByTestId('vector-figure').first()
  await expect(figure).toBeVisible()
  expect(await figure.locator('[data-compass]').count()).toBeGreaterThanOrEqual(2)
  await expect(figure).not.toContainText('vom Start zur Spitze des letzten Pfeils')
  await expectCleanPage(page, 'Pfeilkette')
  await answerCorrectly(page)
  await expect(page.getByTestId('vector-figure').first()).toContainText('vom Start zur Spitze des letzten Pfeils')
  for (const [kind, level] of [
    ['verschiebung', 1],
    ['verschiebung', 2],
    ['verschiebung', 3],
    ['weg-verschiebung', 1],
    ['weg-verschiebung', 2],
    ['weg-verschiebung', 3],
  ] as const) {
    await page.goto(`./#/ueben/phys-einheiten/${seedOf(kind, level)}`)
    await expect(page.locator('#question')).toBeVisible()
    await expectCleanPage(page, `${kind} ${level}`)
    await solveWholeTask(page)
    // Ergebnis mit dem fertigen Bild zum Abspielen
    await expect(page.getByRole('button', { name: 'Abspielen' }).last()).toBeVisible()
    await expectCleanPage(page, `${kind} ${level} fertig`)
  }
  expect(errors).toEqual([])
})

test('Skalare und Vektoren frei: Betrag eintippen, „Beträge addiert“ wird erkannt, Einheit zum Antippen', async ({ page }) => {
  const errors = collectErrors(page)
  const ref = refOf('verschiebung', 2)
  const answer = engine.prepareFree(ref).quantity!.answer
  const own = answer.units!.find((u) => u.latex === answer.unit)!
  const added = answer.wrongs.find((w) => w.rule === 'phys-vek-betraege-addiert')
  await page.goto(`./#/frei/phys-einheiten/${ref.level}-${ref.seed}`)
  await expect(pad(page)).toBeVisible()
  // die Pfeilkette über der Eingabe, ohne die Gesamtverschiebung
  await expect(page.getByTestId('vector-figure').first()).not.toContainText('vom Start zur Spitze des letzten Pfeils')
  await expectCleanPage(page, 'frei Verschiebung')
  await page.getByRole('group', { name: 'Einheit' }).getByRole('button', { name: own.words, exact: true }).click()
  if (added) {
    await typeNumber(page, added.value)
    await check(page)
    await expect(page.getByText('Nicht ganz.', { exact: true })).toBeVisible()
    await expect(page.getByText(/^Typischer Fehler:/)).toBeVisible()
  }
  await typeNumber(page, answer.value)
  await check(page)
  await expect(page.getByText('Richtig!', { exact: true })).toBeVisible()
  expect(errors).toEqual([])
})

test('Lernkarten „Verschiebungen addieren“ und „Weg und Verschiebung“ zeigen das fertige Bild', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/karten/phys-einheiten/phys-verschiebungen')
  await expect(page.getByRole('heading', { name: 'Verschiebungen addieren' }).first()).toBeVisible()
  await expect(page.getByTestId('vector-figure').first()).toContainText('vom Start zur Spitze des letzten Pfeils')
  await expectCleanPage(page, 'Karte Verschiebungen')
  await page.goto('./#/karten/phys-einheiten/phys-weg-verschiebung')
  await expect(page.getByRole('heading', { name: 'Weg und Verschiebung' }).first()).toBeVisible()
  await expect(page.getByTestId('vector-figure').first()).toBeVisible()
  await expectCleanPage(page, 'Karte Weg')
  expect(errors).toEqual([])
})
