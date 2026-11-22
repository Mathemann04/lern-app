import { type Page, expect, test } from '@playwright/test'

// Werkstoffkunde (M5 Schritt 1a): Seite des Fachs mit Gebieten (kommende unter „Demnächst“), Gebiet mit Thema und
// kommenden Themen, Thema „Werkstoffgruppen“ mit drei benannten Stufen und Unterthemen, eine Wissensfrage, eine Rechnung
// durch alle Schritte, Lernkarte mit einer Rechnung als Beispiel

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

// Alle Schritte lösen: Antworten durchprobieren, bis eine richtig ist
async function solveWholeTask(page: Page) {
  for (let step = 0; step < 8; step++) {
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

test('Werkstoffkunde: Start → Fach → Gebiet → Thema, kommende Gebiete unter „Demnächst“', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./')
  await page.getByRole('link', { name: /^Werkstoffkunde/ }).click()
  await expect(page).toHaveURL(/#\/fach\/werkstoffkunde$/)
  await expect(page.getByRole('heading', { name: 'Werkstoffkunde', level: 1 })).toBeVisible()
  await expect(page.getByRole('link', { name: /^Werkstoffe und Eigenschaften/ })).toHaveAttribute('href', '#/gebiet/wk-werkstoffe')
  await expect(page.getByRole('link', { name: /^Themen mischen/ })).toHaveAttribute('href', '#/mischen/werkstoffkunde')
  await expect(page.getByText(/^Demnächst: Werkstoffprüfung, Aufbau der Metalle/)).toBeVisible()
  await expect(page.getByRole('link', { name: /^Werkstoffprüfung/ })).toHaveCount(0)
  await expectCleanPage(page, 'Fach')

  await page.getByRole('link', { name: /^Werkstoffe und Eigenschaften/ }).click()
  await expect(page.getByRole('heading', { name: 'Werkstoffe und Eigenschaften', level: 1 })).toBeVisible()
  await expect(page.getByText('kommt bald')).toHaveCount(2)
  await expectCleanPage(page, 'Gebiet')

  await page.getByRole('link', { name: /^Werkstoffgruppen/ }).click()
  await expect(page).toHaveURL(/#\/thema\/wk-gruppen$/)
  await expect(page.getByRole('heading', { name: 'Werkstoffgruppen', level: 1 })).toBeVisible()
  await expect(page.getByRole('radio', { name: /^Grundlagen/ })).toBeChecked()
  await expect(page.getByRole('radio', { name: /^Klausurniveau/ })).toBeEnabled()
  for (const name of ['Einteilungen und Baum', 'Leicht- und Schwermetalle', 'Einsatz und Werkstoffwahl', 'Geschichte und Bronze']) {
    await expect(page.getByRole('checkbox', { name, exact: true })).toBeChecked()
  }
  await expectCleanPage(page, 'Thema')
  await page.getByRole('link', { name: 'Grundlagen geführt üben' }).click()
  await expect(page).toHaveURL(/#\/ueben\/wk-gruppen\/1-\d+$/)
  await expect(page.getByText(/^Grundlagen · /)).toBeVisible()
  expect(errors).toEqual([])
})

test('Werkstoffgruppen: Wissensfrage mit „Warum ist das falsch?“ und Rechnung durch alle Schritte', async ({ page }) => {
  const errors = collectErrors(page)
  // Frage 101 (Gusseisen im Baum), Fassung 0
  await page.goto('./#/ueben/wk-gruppen/1-505050')
  await expect(page.locator('#question')).toContainText('Gusseisen')
  await expect(answers(page)).toHaveCount(4)
  await expectCleanPage(page, 'Frage')
  // eine falsche Antwort zeigt ihren Denkfehler
  const all = await answers(page).allTextContents()
  const wrongIndex = all.findIndex((t) => !t.includes('Eisengusswerkstoffe'))
  await answers(page).nth(wrongIndex).click()
  await expect(wrongFeedback(page)).toBeVisible()
  await page.getByRole('button', { name: 'Warum ist das falsch?' }).click()
  await expect(page.getByText(/Eisenwerkstoff|Eisen/).first()).toBeVisible()
  await solveWholeTask(page)
  await expectCleanPage(page, 'Frage gelöst')
  // Ergebnis-Bild (Schritt 1b): Baum mit Gusseisen am Zweig der Eisengusswerkstoffe
  await expect(page.locator('[data-testid="wk-figure"][data-kind="tree"]')).toBeVisible()
  await expect(page.locator('[data-row="eisenguss"] [data-chip="Gusseisen"]')).toBeVisible()

  // Rechnungen der Vertiefung und des Klausurniveaus: alle Schritte, Formeln ohne Fehler
  for (const ref of ['2-10003', '2-10021', '3-10007', '3-10040']) {
    await page.goto(`./#/ueben/wk-gruppen/${ref}`)
    await expect(page.locator('#question')).toBeVisible()
    await expectCleanPage(page, `Rechnung ${ref}`)
    await solveWholeTask(page)
    await expectCleanPage(page, `Rechnung ${ref} gelöst`)
  }
  expect(errors).toEqual([])
})

test('Bilder (Schritt 1b): Baum, Zeitstrahl und Dichte-Skala im Ergebnis, nicht unter der Frage; Lernkarten', async ({ page }) => {
  const errors = collectErrors(page)
  // Frage 204 (oberste Stufe im Baum): kein Bild, solange die Frage offen ist; im Ergebnis die drei Gruppen hervorgehoben
  await page.goto('./#/ueben/wk-gruppen/2-510200')
  await expect(page.locator('#question')).toBeVisible()
  await expect(page.locator('[data-testid="wk-figure"]')).toHaveCount(0)
  await solveWholeTask(page)
  const result = page.locator('[data-testid="wk-figure"][data-kind="tree"]')
  await expect(result.locator('[data-marked="true"]')).toHaveCount(4)
  await expect(result.locator('[data-row="verbund"][data-marked="true"]')).toBeVisible()
  await expectCleanPage(page, 'Baum im Ergebnis')

  // Frage 213 (Eisenzeit und Antike): Zeitstrahl mit Überlappung im Ergebnis
  await page.goto('./#/ueben/wk-gruppen/2-510650')
  await solveWholeTask(page)
  await expect(page.locator('[data-testid="wk-figure"][data-kind="timeline"] svg[data-overlap="true"]')).toBeVisible()
  await expectCleanPage(page, 'Zeitstrahl')

  // Rechnung: Dichte-Skala mit der Marke der Aufgabe im Ergebnis
  await page.goto('./#/ueben/wk-gruppen/2-10021')
  await solveWholeTask(page)
  await expect(page.locator('[data-testid="wk-figure"][data-kind="density"] [data-testid="density-sample"]')).toBeVisible()
  await expectCleanPage(page, 'Dichte-Skala')

  // Lernkarten mit Bild
  for (const [card, kind] of [['wk-baum', 'tree'], ['wk-leicht-schwer', 'density'], ['wk-zeitalter', 'timeline']]) {
    await page.goto(`./#/karten/wk-gruppen/${card}`)
    await expect(page.locator(`[data-testid="wk-figure"][data-kind="${kind}"]`)).toBeVisible()
    await expectCleanPage(page, `Karte ${card}`)
  }
  expect(errors).toEqual([])
})

test('Lernkarte „Leicht- und Schwermetalle“ mit einer Rechnung als Beispiel', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/karten/wk-gruppen/wk-leicht-schwer')
  await expect(page.getByRole('heading', { name: 'Leicht- und Schwermetalle' })).toBeVisible()
  await expect(page.getByText('Leicht- oder Schwermetall?').first()).toBeVisible()
  await page.getByRole('button', { name: 'Anderes Beispiel' }).click()
  await expect(page.locator('.katex').first()).toBeVisible()
  await expectCleanPage(page, 'Karte')
  expect(errors).toEqual([])
})

test('Zustandsdiagramme (Schritt 2a): Ordner der Lernkarten vor dem Thema, Diagramm zum Anfassen mit Schiebereglern', async ({ page }) => {
  const errors = collectErrors(page)
  // Der Ordner steht unter den Lernkarten, obwohl man das Thema noch nicht üben kann
  await page.goto('./#/karten')
  await page.getByRole('link', { name: /Werkstoffkunde: Zustandsdiagramme lesen/ }).click()
  await page.getByRole('link', { name: /Typen von Zweistoffsystemen/ }).click()
  const figure = page.locator('[data-testid="phase-figure"]')
  await expect(figure).toHaveAttribute('data-system', 'fe-pb')
  await expectCleanPage(page, 'Karte Typen')

  // Umschalten auf Bi-Cd: Startpunkt im Feld mit Schmelze und Bi-Kristallen, Konode sichtbar
  await page.getByRole('button', { name: /eutektisch.*Bi-Cd/ }).click()
  await expect(figure).toHaveAttribute('data-system', 'bi-cd')
  await expect(page.getByRole('button', { name: /eutektisch.*Bi-Cd/ })).toHaveAttribute('aria-pressed', 'true')
  const svg = figure.locator('svg[role="img"]')
  await expect(svg).toHaveAttribute('data-field', 'S+A')
  await expect(figure.locator('[data-testid="phase-tie"]')).toBeVisible()

  // Schieberegler: über die Liquidus in die Schmelze (eine Phase, keine Konode), dann unter die eutektische Waagrechte
  await figure.getByRole('slider', { name: 'Temperatur' }).fill('300')
  await expect(svg).toHaveAttribute('data-field', 'S')
  await expect(figure.locator('[data-testid="phase-tie"]')).toHaveCount(0)
  await expect(figure.locator('[data-testid="phase-readout"]')).toContainText('Eine Phase')
  await figure.getByRole('slider', { name: 'Temperatur' }).fill('100')
  await expect(svg).toHaveAttribute('data-field', 'A+B')
  await expect(figure.locator('[data-testid="phase-readout"]')).toContainText('Bi- und Cd-Kristalle')
  await figure.getByRole('slider', { name: 'Legierung' }).fill('0')
  await expect(figure.locator('[data-testid="phase-readout"]')).toContainText('Reines Bi')
  await expectCleanPage(page, 'Karte Typen nach dem Verschieben')

  // Karte „Felder und Linien“: beschriftetes Diagramm Ag-Cu mit Namen der Felder und Erklärung der Linien
  await page.goto('./#/karten/wk-zustandsdiagramme/wk-zd-felder')
  await expect(page.locator('[data-testid="phase-figure"] [data-label="alpha+beta"]')).toBeVisible()
  await expect(page.getByRole('list', { name: 'Linien' })).toContainText('Solvuslinie')
  await expectCleanPage(page, 'Karte Felder und Linien')
  expect(errors).toEqual([])
})

test('Zustandsdiagramme lesen (Schritt 2b-1): Thema mit Unterthemen, Ableseaufgaben mit Diagramm in allen Stufen', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/gebiet/wk-zustand')
  await page.getByRole('link', { name: /^Zustandsdiagramme lesen/ }).click()
  await expect(page).toHaveURL(/#\/thema\/wk-zustandsdiagramme$/)
  await expect(page.getByRole('heading', { name: 'Zustandsdiagramme lesen', level: 1 })).toBeVisible()
  for (const name of ['Begriffe und Gültigkeit', 'Diagrammtypen', 'Felder und Linien', 'Zustand und Konode', 'Peritektikum und intermetallische Phasen']) {
    await expect(page.getByRole('checkbox', { name, exact: true })).toBeChecked()
  }
  await expectCleanPage(page, 'Thema')

  // Grundlagen: Feld im beschrifteten Diagramm über die Achsen suchen; im Ergebnis der Punkt im Diagramm
  await page.goto('./#/ueben/wk-zustandsdiagramme/1-10000')
  const figure = page.locator('[data-testid="phase-figure"]').first()
  await expect(figure).toHaveAttribute('data-system', 'ab-peritektisch-3')
  await expect(figure.locator('[data-label]').first()).toBeVisible()
  await expect(figure.locator('[data-point]')).toHaveCount(0)
  await expectCleanPage(page, 'Feld ablesen')
  await solveWholeTask(page)
  await expect(page.locator('[data-testid="phase-figure"] [data-point="90@300"]')).toBeVisible()
  await expectCleanPage(page, 'Feld ablesen gelöst')

  // Vertiefung: Linie hervorgehoben, ohne Namen der Felder; eine falsche Antwort erklärt den Fehler
  await page.goto('./#/ueben/wk-zustandsdiagramme/2-10001')
  await expect(page.locator('[data-testid="phase-figure"] [data-highlight="true"]')).toBeVisible()
  await expect(page.locator('[data-testid="phase-figure"] [data-label]')).toHaveCount(0)
  const names = await answers(page).allTextContents()
  await answers(page).nth(names.findIndex((t) => !t.includes('Liquiduslinie'))).click()
  await expect(wrongFeedback(page)).toBeVisible()
  await page.getByRole('button', { name: 'Warum ist das falsch?' }).click()
  await expect(page.getByText(/Solidus|Solvus/).first()).toBeVisible()
  await solveWholeTask(page)

  // Vertiefung: Punkt im unbeschrifteten Diagramm; auch die Vorlesehilfe nennt das Feld nicht
  await page.goto('./#/ueben/wk-zustandsdiagramme/2-10000')
  const svg = page.locator('[data-testid="phase-figure"] svg[role="img"]').first()
  await expect(svg).toHaveAttribute('aria-label', /Punkt: 80 % B bei 1000 °C\.$/)
  await solveWholeTask(page)

  // Klausurniveau (Typ, Feld, Abkühlkurve im unbeschrifteten Diagramm): Das Diagramm steht in jedem Schritt
  await page.goto('./#/ueben/wk-zustandsdiagramme/3-10000')
  for (let step = 0; step < 3; step++) {
    await expect(page.locator('#question')).toBeVisible()
    await expect(page.locator('[data-testid="phase-figure"]')).toHaveCount(1)
    await expect(page.locator('[data-testid="phase-figure"] [data-label]')).toHaveCount(0)
    const count = await answers(page).count()
    for (let i = 0; i < count; i++) {
      await answers(page).nth(i).click()
      await correctFeedback(page).or(wrongFeedback(page)).waitFor()
      if (await correctFeedback(page).isVisible()) break
    }
    await page.getByRole('button', { name: /^(Weiter|Ergebnis ansehen)$/ }).click()
  }
  await expect(page.getByRole('heading', { name: 'Geschafft!' })).toBeVisible()
  await expect(page.locator('[data-testid="phase-figure"] [data-point="40@1050"]')).toBeVisible()

  // Abkühlkurve und Temperatur durch alle Schritte
  for (const ref of ['2-10009', '1-10003']) {
    await page.goto(`./#/ueben/wk-zustandsdiagramme/${ref}`)
    await expect(page.locator('#question')).toBeVisible()
    await expectCleanPage(page, `Aufgabe ${ref}`)
    await solveWholeTask(page)
    await expectCleanPage(page, `Aufgabe ${ref} gelöst`)
  }
  expect(errors).toEqual([])
})

test('Zustandsdiagramme lesen (Schritt 2b-2): Erstarrungsintervall auf Klausurniveau, neue Lernkarte, Frage mit Molmassen', async ({ page }) => {
  const errors = collectErrors(page)
  // Klausurniveau: erst die Linie, an der die Erstarrung endet, dann ΔT; das Diagramm ohne Namen steht in beiden Schritten
  await page.goto('./#/ueben/wk-zustandsdiagramme/3-10001')
  await expect(page.locator('#question')).toContainText('ganz erstarrt')
  await expect(page.locator('[data-testid="phase-figure"]')).toHaveCount(1)
  await expect(page.locator('[data-testid="phase-figure"] [data-label]')).toHaveCount(0)
  const names = await answers(page).allTextContents()
  await answers(page).nth(names.findIndex((t) => t.includes('Liquiduslinie'))).click()
  await expect(wrongFeedback(page)).toBeVisible()
  await page.getByRole('button', { name: 'Warum ist das falsch?' }).click()
  await expect(page.getByText(/beginnt die Erstarrung erst/).first()).toBeVisible()
  await expectCleanPage(page, 'Ende der Erstarrung')
  await solveWholeTask(page)
  await expect(page.getByRole('heading', { name: 'Geschafft!' })).toBeVisible()
  await expect(page.locator('[data-testid="phase-figure"]').first()).toHaveAttribute('data-system', 'ab-eutektisch-1')
  await expectCleanPage(page, 'Erstarrungsintervall gelöst')

  // Neue Lernkarte mit dem Erstarrungsintervall als Formel und einem Beispiel aus der Engine
  await page.goto('./#/karten/wk-zustandsdiagramme/wk-zd-erstarrung')
  await expect(page.getByRole('heading', { name: 'Erstarrungsweg und Erstarrungsintervall' })).toBeVisible()
  await expect(page.getByText('Beginn an der Liquidus').first()).toBeVisible()
  await expectCleanPage(page, 'Karte Erstarrungsweg')

  // Wissensfrage 314 (Atom- und Gewichtsprozent): Bruch mit den Molmassen in der Erklärung setzt sich sauber
  await page.goto('./#/ueben/wk-zustandsdiagramme/3-515700')
  await expect(page.locator('#question')).toBeVisible()
  await solveWholeTask(page)
  await expectCleanPage(page, 'Frage Atom- und Gewichtsprozent gelöst')
  expect(errors).toEqual([])
})
