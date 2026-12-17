import { type Page, expect, test } from '@playwright/test'
import { examState, totalPoints, truthOf } from '../src/engine/exam/grade.ts'
import type { ExamAnswers } from '../src/engine/exam/types.ts'
import { buildTask3 } from '../src/engine/wk/exam/task3.ts'
import { buildTask9 } from '../src/engine/wk/exam/task9.ts'
import { wkCourseEngine } from '../src/engine/wk/engine.ts'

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
  // seit Schritt 4a-1 ist der Zugversuch spielbar, seit 5a-1 auch „Eigenschaften und Kennwerte“: nichts kommt mehr bald
  await expect(page.getByText('kommt bald')).toHaveCount(0)
  await expect(page.getByRole('link', { name: /^Zugversuch/ })).toHaveAttribute('href', '#/thema/wk-zugversuch')
  await expect(page.getByRole('link', { name: /^Eigenschaften und Kennwerte/ })).toHaveAttribute('href', '#/thema/wk-eigenschaften')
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
  await page.goto('./#/ueben/wk-zustandsdiagramme/1-10002')
  const figure = page.locator('[data-testid="phase-figure"]').first()
  await expect(figure).toHaveAttribute('data-system', 'ab-peritektisch-2')
  await expect(figure.locator('[data-label]').first()).toBeVisible()
  await expect(figure.locator('[data-point]')).toHaveCount(0)
  await expectCleanPage(page, 'Feld ablesen')
  await solveWholeTask(page)
  await expect(page.locator('[data-testid="phase-figure"] [data-point="80@300"]')).toBeVisible()
  await expectCleanPage(page, 'Feld ablesen gelöst')

  // Vertiefung: Linie hervorgehoben, ohne Namen der Felder; eine falsche Antwort erklärt den Fehler
  await page.goto('./#/ueben/wk-zustandsdiagramme/2-10108')
  await expect(page.locator('[data-testid="phase-figure"] [data-highlight="true"]')).toBeVisible()
  await expect(page.locator('[data-testid="phase-figure"] [data-label]')).toHaveCount(0)
  const names = await answers(page).allTextContents()
  await answers(page).nth(names.findIndex((t) => !t.includes('Liquiduslinie'))).click()
  await expect(wrongFeedback(page)).toBeVisible()
  await page.getByRole('button', { name: 'Warum ist das falsch?' }).click()
  await expect(page.getByText(/Solidus|Solvus/).first()).toBeVisible()
  await solveWholeTask(page)

  // Vertiefung: Punkt im unbeschrifteten Diagramm; auch die Vorlesehilfe nennt das Feld nicht
  await page.goto('./#/ueben/wk-zustandsdiagramme/2-10003')
  const svg = page.locator('[data-testid="phase-figure"] svg[role="img"]').first()
  await expect(svg).toHaveAttribute('aria-label', /Punkt: 50 % B bei 800 °C\.$/)
  await solveWholeTask(page)

  // Klausurniveau (Typ, Feld, Abkühlkurve im unbeschrifteten Diagramm): Das Diagramm steht in jedem Schritt
  await page.goto('./#/ueben/wk-zustandsdiagramme/3-10001')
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
  await expect(page.locator('[data-testid="phase-figure"] [data-point="35@850"]')).toBeVisible()

  // Abkühlkurve und Temperatur durch alle Schritte
  for (const ref of ['2-10026', '1-10003']) {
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
  await page.goto('./#/ueben/wk-zustandsdiagramme/3-10092')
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

// „Im Bild antippen“ (Schritt 2c-1): eine Stelle antippen, an der document.elementFromPoint die Fläche bzw. den Streifen der
// Stelle findet (nicht nur die Nummer), dann mit der Maus dorthin klicken
async function tapSpot(page: Page, figure: string, spot: string) {
  const point = await page.evaluate(
    async ({ figure, spot }) => {
      const svg = document.querySelector(`[data-testid="${figure}"] svg[role="img"]`)!
      // nach einer falschen Wahl rollt die Seite sanft zur Rückmeldung: erst das Bild zeigen und warten, bis es ruhig steht
      // (sonst traf der Tipp unter Last eine Stelle, die inzwischen weitergerollt war; seit Schritt 3b-1)
      const frame = () => new Promise((resolve) => requestAnimationFrame(resolve))
      let last = Number.NaN
      for (let i = 0; i < 120; i++) {
        svg.scrollIntoView({ block: 'center', behavior: 'instant' })
        await frame()
        await frame()
        const top = svg.getBoundingClientRect().top
        if (top === last) break
        last = top
      }
      const box = svg.getBoundingClientRect()
      for (let y = box.top + 2; y < box.bottom; y += 3) {
        for (let x = box.left + 2; x < box.right; x += 3) {
          const hit = document.elementFromPoint(x, y)
          if (hit?.getAttribute('data-tap') === spot && hit.tagName === 'path') return { x, y }
        }
      }
      return null
    },
    { figure, spot },
  )
  expect(point, `Stelle ${spot} lässt sich antippen`).not.toBeNull()
  await page.mouse.click(point!.x, point!.y)
}

test('Im Bild antippen (Schritt 2c-1): Feld im Diagramm und Abschnitt der Abkühlkurve, Abkühlkurve als Bild', async ({ page }) => {
  const errors = collectErrors(page)
  // Grundlagen: Felder mit Nummern, farbige Linien mit Legende, keine Namen; gefragt ist die Schmelze (Feld 1)
  await page.goto('./#/ueben/wk-zustandsdiagramme/1-10000')
  const figure = page.locator('[data-testid="phase-figure"]')
  await expect(page.locator('#question')).toHaveText('Tippe auf das Feld, in dem nur Schmelze vorliegt.')
  await expect(figure.locator('[data-spot]')).toHaveCount(6)
  await expect(figure.locator('[data-label]')).toHaveCount(0)
  await expect(page.getByRole('list', { name: 'Linien' })).toBeVisible()
  await expect(page.getByText('Tippe die Stelle im Bild an oder wähle ihre Nummer.')).toBeVisible()
  await expect(answers(page)).toHaveText(['Feld 1', 'Feld 2', 'Feld 3', 'Feld 4', 'Feld 5', 'Feld 6'])
  await expectCleanPage(page, 'Feld antippen')
  // falsches Feld (α + β) in der Fläche angetippt: rot, mit Erklärung des Fehlers
  await tapSpot(page, 'phase-figure', '6')
  await expect(wrongFeedback(page)).toBeVisible()
  await expect(figure.locator('[data-spot="6"]')).toHaveAttribute('data-state', 'wrong')
  await expect(answers(page).nth(5)).toBeDisabled()
  await page.getByRole('button', { name: 'Warum ist das falsch?' }).click()
  await expect(page.getByText(/von oben nach unten/).first()).toBeVisible()
  // das richtige Feld in der Fläche angetippt: grün, danach das beschriftete Diagramm im Ergebnis
  await tapSpot(page, 'phase-figure', '1')
  await expect(correctFeedback(page)).toBeVisible()
  await expect(figure.locator('[data-spot="1"]')).toHaveAttribute('data-state', 'found')
  await expect(figure.locator('[data-tap]')).toHaveCount(0)
  await expectCleanPage(page, 'Feld antippen gelöst')
  await page.getByRole('button', { name: 'Ergebnis ansehen' }).click()
  await expect(page.getByRole('heading', { name: 'Geschafft!' })).toBeVisible()
  await expect(page.locator('[data-testid="phase-figure"] [data-label]').first()).toBeVisible()

  // Klausurniveau: Abkühlkurve neben dem Diagramm ohne Namen; gefragt ist der Abschnitt mit A- und B-Kristallen (4)
  await page.goto('./#/ueben/wk-zustandsdiagramme/3-10120')
  const cooling = page.locator('[data-testid="cooling-figure"]')
  await expect(cooling).toHaveAttribute('data-alloy', '10')
  await expect(cooling.locator('[data-spot]')).toHaveCount(4)
  await expect(cooling.locator('[data-label]')).toHaveCount(0)
  await expect(cooling.locator('[data-vertical="10"]')).toBeAttached()
  await expectCleanPage(page, 'Abschnitt antippen')
  // der Haltepunkt (3) ist falsch: Erklärung, wie Kurve und Diagramm zusammengehören
  await tapSpot(page, 'cooling-figure', '3')
  await expect(wrongFeedback(page)).toBeVisible()
  await expect(cooling.locator('[data-spot="3"]')).toHaveAttribute('data-state', 'wrong')
  await page.getByRole('button', { name: 'Warum ist das falsch?' }).click()
  await expect(page.getByText(/Kurve und Diagramm gehören zusammen/).first()).toBeVisible()
  // richtig über den Knopf
  await answers(page).nth(3).click()
  await expect(correctFeedback(page)).toBeVisible()
  await expect(cooling.locator('[data-spot="4"]')).toHaveAttribute('data-state', 'found')
  await page.getByRole('button', { name: 'Ergebnis ansehen' }).click()
  // im Ergebnis die beschriftete Abkühlkurve mit der Liste der Knicke und Haltepunkte
  await expect(page.getByRole('list', { name: 'Knicke und Haltepunkte' })).toContainText('Haltepunkt bei')
  await expectCleanPage(page, 'Abschnitt antippen gelöst')

  // Lernkarte „Abkühlkurve aus dem Diagramm“ mit zwei Abkühlkurven als Bild
  await page.goto('./#/karten/wk-zustandsdiagramme/wk-zd-abkuehlkurve')
  await expect(page.locator('[data-testid="cooling-figure"]')).toHaveCount(2)
  await expect(page.locator('[data-testid="cooling-figure"] [data-event]').first()).toBeVisible()
  await expectCleanPage(page, 'Karte Abkühlkurve')
  expect(errors).toEqual([])
})

// „Beschriften“ (Schritt 2c-2): Namen der Reihe nach im Feld unter dem Bild wählen; i ist die Stelle des Namens dort
const picker = (page: Page) => page.getByTestId('label-picker')
async function label(page: Page, spot: number, target: number) {
  await expect(picker(page)).toHaveAttribute('data-spot', String(spot))
  await picker(page).getByRole('button').nth(target).click()
}

test('Beschriften (Schritt 2c-2): Felder und Linien eines Diagramms ohne Namen, Abschnitte der Abkühlkurve', async ({ page }) => {
  const errors = collectErrors(page)
  // Vertiefung, Felder von ab-rand-1; Namen unter dem Bild in dieser Reihenfolge (aus der Engine)
  const FIELD_TARGETS = ['alpha+beta', 'alpha', 'beta', 'S+alpha', 'S', 'S+beta']
  const FIELD_ANSWERS = ['S', 'S+alpha', 'S+beta', 'alpha', 'beta', 'alpha+beta']
  await page.goto('./#/ueben/wk-zustandsdiagramme/2-10004')
  const figure = page.locator('[data-testid="phase-figure"]')
  await expect(page.locator('#question')).toHaveText('Welches Feld ist welches? Gib jeder Nummer den Namen ihres Felds.')
  await expect(figure.locator('[data-spot]')).toHaveCount(6)
  await expect(figure.locator('[data-label]')).toHaveCount(0)
  await expect(figure.locator('[data-spot="1"]')).toHaveAttribute('data-state', 'active')
  await expect(page.getByRole('button', { name: 'Prüfen' })).toBeDisabled()
  await expectCleanPage(page, 'Felder beschriften')
  // Feld 6 im Bild antippen wählt seine Nummer
  await tapSpot(page, 'phase-figure', '6')
  await expect(picker(page)).toHaveAttribute('data-spot', '6')
  await expect(figure.locator('[data-spot="6"]')).toHaveAttribute('data-state', 'active')
  // in der Liste zurück zu Nummer 1, dann der Reihe nach; Feld 2 (S + α) bekommt falsch nur S
  await page.getByRole('list', { name: 'Beschriftung' }).locator('[data-row="1"]').click()
  for (const [i, answer] of FIELD_ANSWERS.entries()) await label(page, i + 1, FIELD_TARGETS.indexOf(i === 1 ? 'S' : answer))
  await expect(picker(page)).toHaveCount(0)
  await page.getByRole('button', { name: 'Prüfen' }).click()
  await expect(page.getByText('Oben steht bei jeder Nummer, was richtig war.')).toBeVisible()
  await expect(figure.locator('[data-spot="2"]')).toHaveAttribute('data-state', 'wrong')
  await expect(figure.locator('[data-spot="1"]')).toHaveAttribute('data-state', 'found')
  const wrongRow = page.locator('li[data-row="2"]')
  await expect(wrongRow).toHaveAttribute('data-verdict', 'wrong')
  await wrongRow.getByRole('button', { name: 'Warum ist das falsch?' }).click()
  await expect(wrongRow).toContainText('Phasen')
  await expectCleanPage(page, 'Felder beschriftet')
  await page.getByRole('button', { name: 'Ergebnis ansehen' }).click()
  await expect(page.getByText('Nicht alles richtig beschriftet.')).toBeVisible()
  await expect(page.getByText('Richtige Beschriftung')).toBeVisible()
  await expect(page.locator('[data-testid="phase-figure"] [data-label]').first()).toBeVisible()

  // Vertiefung, Linien von ab-peritektisch-3: sieben Nummern auf den Linien; die peritektische Waagrechte (3) als „Soliduslinie“
  // zählt, mit Hinweis auf ihren eigenen Namen
  const LINE_TARGETS = ['peritectic', 'solidus', 'liquidus', 'solvus']
  const LINE_ANSWERS = ['liquidus', 'solidus', 'peritectic', 'solidus', 'liquidus', 'solvus', 'solvus']
  await page.goto('./#/ueben/wk-zustandsdiagramme/2-10010')
  await expect(figure.locator('[data-spot]')).toHaveCount(7)
  await expect(page.getByText('Derselbe Name kann zu mehreren Nummern passen.', { exact: false })).toBeVisible()
  await expectCleanPage(page, 'Linien beschriften')
  // die Nummer einer Linie selbst antippen (an Ecken liegen die Streifen zweier Linien übereinander)
  await figure.locator('[data-spot="4"] circle[data-tap="4"]').click()
  await expect(picker(page)).toHaveAttribute('data-spot', '4')
  await page.getByRole('list', { name: 'Beschriftung' }).locator('[data-row="1"]').click()
  for (const [i, answer] of LINE_ANSWERS.entries()) await label(page, i + 1, LINE_TARGETS.indexOf(i === 2 ? 'solidus' : answer))
  await page.getByRole('button', { name: 'Prüfen' }).click()
  await expect(correctFeedback(page)).toBeVisible()
  await expect(page.locator('li[data-row="3"]')).toHaveAttribute('data-verdict', 'right')
  await expect(page.locator('li[data-row="3"]')).toContainText('Ihr eigener Name ist peritektische Waagrechte.')
  await expect(figure.locator('[data-spot="3"]')).toHaveAttribute('data-state', 'found')
  await expectCleanPage(page, 'Linien beschriftet')
  await page.getByRole('button', { name: 'Ergebnis ansehen' }).click()
  await expect(page.getByText('Alles beim ersten Versuch richtig.')).toBeVisible()

  // Klausurniveau: Abkühlkurve neben dem Diagramm ohne Namen, vier Abschnitte
  const COOLING_TARGETS = ['S', 'halt-eutectic-250', 'S+A', 'A+B']
  const COOLING_ANSWERS = ['S', 'S+A', 'halt-eutectic-250', 'A+B']
  await page.goto('./#/ueben/wk-zustandsdiagramme/3-10010')
  const cooling = page.locator('[data-testid="cooling-figure"]')
  await expect(cooling.locator('[data-spot]')).toHaveCount(4)
  await expect(cooling.locator('[data-label]')).toHaveCount(0)
  await expectCleanPage(page, 'Abkühlkurve beschriften')
  for (const [i, answer] of COOLING_ANSWERS.entries()) await label(page, i + 1, COOLING_TARGETS.indexOf(answer))
  await page.getByRole('button', { name: 'Prüfen' }).click()
  await expect(correctFeedback(page)).toBeVisible()
  await expect(cooling.locator('[data-state="found"]')).toHaveCount(4)
  await expectCleanPage(page, 'Abkühlkurve beschriftet')
  expect(errors).toEqual([])
})

// Hebelgesetz und Gefüge (Schritt 3a-1): Thema mit vier Unterthemen, Rechnung mit dem Bild „Hebel“ unter der Frage (ohne
// Anteile) und im Ergebnis (mit Anteilsbalken), Gefügeanteile auf Klausurniveau, Lernkarte mit Bild
test('Hebelgesetz und Gefüge (Schritt 3a-1)', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/thema/wk-hebelgesetz')
  await expect(page.getByRole('heading', { name: 'Hebelgesetz und Gefüge', level: 1 })).toBeVisible()
  for (const name of ['Hebelgesetz', 'Phasenanteile unter der eutektischen Temperatur', 'Gefügeanteile', 'Massen der Phasen']) {
    await expect(page.getByRole('checkbox', { name, exact: true })).toBeChecked()
  }
  await expectCleanPage(page, 'Thema Hebelgesetz')

  // Hebelarm a und Anteil im Feld α + β
  await page.goto('./#/ueben/wk-hebelgesetz/1-10003')
  await expect(page.locator('#question')).toContainText('Wie lang ist der Hebelarm')
  const question = page.locator('[data-testid="lever-figure"]')
  await expect(question).toHaveAttribute('data-left', 'alpha')
  await expect(question).toHaveAttribute('data-right', 'beta')
  await expect(page.locator('[data-testid="lever-shares"]')).toHaveCount(0)
  await expectCleanPage(page, 'Hebelarm')
  await solveWholeTask(page)
  await expect(page.locator('[data-testid="lever-figure"][data-shares="true"]')).toBeVisible()
  await expect(page.locator('[data-testid="lever-shares"] [data-share="left"]')).toBeAttached()
  await expectCleanPage(page, 'Hebelarm gelöst')

  // Gefügeanteile auf Klausurniveau: Primärkristalle, ihr Anteil und der des Eutektikums (Nummer seit Schritt 3b-2)
  await page.goto('./#/ueben/wk-hebelgesetz/3-10012')
  await expect(page.locator('#question')).toContainText('als Erstes')
  await expectCleanPage(page, 'Gefügeanteile')
  await solveWholeTask(page)
  await expect(page.locator('[data-testid="lever-figure"][data-shares="true"]')).toHaveAttribute('data-left', 'E')
  await expectCleanPage(page, 'Gefügeanteile gelöst')

  await page.goto('./#/karten/wk-hebelgesetz/wk-hebel-gesetz')
  await expect(page.getByRole('heading', { name: 'Hebelgesetz', exact: true })).toBeVisible()
  await expect(page.locator('[data-testid="lever-figure"]')).toBeVisible()
  await expectCleanPage(page, 'Karte Hebelgesetz')
  expect(errors).toEqual([])
})

// Schritt 3a-2: Erstarrungsweg mit Anteilen (Diagramm mit Punkt unter der Frage, Abkühlkurve im Ergebnis), Legierung im Randfeld,
// Gewichts- und Atomprozent einer intermetallischen Phase, neue Lernkarten
test('Erstarrungsweg und Atomprozent (Schritt 3a-2)', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/thema/wk-hebelgesetz')
  for (const name of ['Erstarrungsweg beschreiben', 'Gewichts- und Atomprozent']) await expect(page.getByRole('checkbox', { name, exact: true })).toBeChecked()

  // Nummern seit Schritt 3b-2 (neue Aufgaben „Gefügebild“ und „Festigkeit“ im Thema)
  await page.goto('./#/ueben/wk-hebelgesetz/2-11476')
  await expect(page.locator('#question')).toContainText('Liquidus')
  await expect(page.locator('[data-testid="phase-figure"]')).toHaveAttribute('data-system', 'ab-eutektisch-1')
  await expectCleanPage(page, 'Erstarrungsweg')
  await solveWholeTask(page)
  await expect(page.locator('[data-testid="cooling-figure"]')).toHaveAttribute('data-alloy', '40')
  await expectCleanPage(page, 'Erstarrungsweg gelöst')

  // Randfeld auf Klausurniveau: kein Eutektikum, Ausscheidung, Anteil mit dem Hebel
  await page.goto('./#/ueben/wk-hebelgesetz/3-10004')
  await expect(page.locator('#question')).toContainText('Liquidus')
  await solveWholeTask(page)
  await expect(page.locator('[data-testid="cooling-figure"]')).toBeVisible()
  await expectCleanPage(page, 'Randfeld gelöst')

  await page.goto('./#/ueben/wk-hebelgesetz/3-10005')
  await expect(page.locator('#question')).toContainText('Atomprozent')
  await expectCleanPage(page, 'Atomprozent')
  await solveWholeTask(page)
  await expectCleanPage(page, 'Atomprozent gelöst')

  for (const [id, title] of [
    ['wk-hebel-weg', 'Erstarrungsweg mit Anteilen beschreiben'],
    ['wk-hebel-prozent', 'Gewichts- und Atomprozent'],
  ]) {
    await page.goto(`./#/karten/wk-hebelgesetz/${id}`)
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible()
    await expectCleanPage(page, `Karte ${title}`)
  }
  expect(errors).toEqual([])
})

// Schritt 3b-1: Gefügebild wählen (Antworten sind Gefügekreise), Abkühlkurve mit Gefügekreisen im Ergebnis, neue Lernkarte
test('Gefügebild wählen (Schritt 3b-1)', async ({ page }) => {
  const errors = collectErrors(page)
  // Vertiefung: Gefüge unter der eutektischen Temperatur, vier Bilder zum Wählen
  await page.goto('./#/ueben/wk-hebelgesetz/2-10105')
  await expect(page.locator('#question')).toContainText('Welches Gefüge')
  await expect(page.locator('[data-testid="phase-figure"]')).toHaveAttribute('data-system', 'ab-eutektisch-2')
  await expect(answers(page)).toHaveCount(4)
  await expect(answers(page).locator('[data-testid="structure-figure"]')).toHaveCount(4)
  await expect(answers(page).filter({ has: page.locator('[data-name="E"]') }).first()).toBeVisible()
  await expectCleanPage(page, 'Gefügebild')
  // falsches Bild: Eutektikum als einzelne Körner
  await page.getByRole('button', { name: /Körnern.*ohne Eutektikum/ }).click()
  await expect(wrongFeedback(page)).toBeVisible()
  await page.getByRole('button', { name: 'Warum ist das falsch?' }).click()
  await expect(page.getByText(/feines Gemenge aus beiden Phasen/).first()).toBeVisible()
  await solveWholeTask(page)
  const result = page.locator('[data-testid="cooling-figure"]')
  await expect(result).toHaveAttribute('data-stages', '4')
  await expect(result.locator('[data-stage]')).toHaveCount(4)
  await expect(result.getByRole('list', { name: 'Gefüge' }).getByRole('listitem')).toHaveCount(4)
  await expectCleanPage(page, 'Gefügebild gelöst')

  // Klausurniveau: erst in der Schmelze, dann im Festen
  await page.goto('./#/ueben/wk-hebelgesetz/3-10025')
  await expect(page.locator('#question')).toContainText('Welches Gefüge')
  await solveWholeTask(page)
  await expect(page.locator('[data-testid="cooling-figure"] [data-stage]')).toHaveCount(4)

  await page.goto('./#/karten/wk-hebelgesetz/wk-hebel-gefuegebild')
  await expect(page.getByRole('heading', { name: 'Gefüge im Bild lesen', exact: true })).toBeVisible()
  await expect(page.locator('[data-testid="cooling-figure"]')).toHaveCount(2)
  await expectCleanPage(page, 'Karte Gefügebild')
  expect(errors).toEqual([])
})

// Schritt 3b-2: Festigkeit über der Zusammensetzung (Antworten sind Verläufe von R_m, Bild unter dem Diagramm im Ergebnis), auf
// Klausurniveau dazu „etwas mehr B“ an einer markierten Legierung, Wissensfrage mit Bild im Ergebnis, neue Lernkarte
test('Festigkeit über der Zusammensetzung (Schritt 3b-2)', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/thema/wk-hebelgesetz')
  await expect(page.getByRole('checkbox', { name: 'Festigkeit über der Zusammensetzung', exact: true })).toBeChecked()

  // Vertiefung: beschriftetes Diagramm, vier Verläufe zum Wählen; falsch: das Eutektikum als Tal
  await page.goto('./#/ueben/wk-hebelgesetz/2-10009')
  await expect(page.locator('#question')).toContainText('Welcher Verlauf')
  await expect(page.locator('[data-testid="phase-figure"]')).toHaveAttribute('data-system', 'ab-rand-2')
  await expect(answers(page)).toHaveCount(4)
  await expect(answers(page).locator('[data-testid="strength-figure"]')).toHaveCount(4)
  await expectCleanPage(page, 'Festigkeit')
  await answers(page).filter({ has: page.locator('[data-wrong="tal"]') }).click()
  await expect(wrongFeedback(page)).toBeVisible()
  await page.getByRole('button', { name: 'Warum ist das falsch?' }).click()
  await expect(page.getByText(/Schmelztemperatur mit der Festigkeit verwechselt/).first()).toBeVisible()
  await answers(page).filter({ has: page.locator('[data-wrong=""]') }).click()
  await solveWholeTask(page)
  const result = page.locator('[data-testid="strength-figure"][data-system="ab-rand-2"]')
  await expect(result).toHaveAttribute('data-peak', '35')
  await expect(result.locator('[data-chord]')).toBeAttached()
  await expect(result.locator('[data-eutectic]')).toBeAttached()
  await expectCleanPage(page, 'Festigkeit gelöst')

  // Klausurniveau: Diagramm ohne Namen, dann „etwas mehr B“ an der Senkrechten
  await page.goto('./#/ueben/wk-hebelgesetz/3-10002')
  await expect(page.locator('#question')).toContainText('Welcher Verlauf')
  await solveWholeTask(page)
  await expect(page.locator('[data-testid="strength-figure"] [data-mark]')).toBeAttached()
  await expectCleanPage(page, 'Festigkeit Klausurniveau gelöst')

  await page.goto('./#/karten/wk-hebelgesetz/wk-hebel-festigkeit')
  await expect(page.getByRole('heading', { name: 'Festigkeit über der Zusammensetzung', exact: true })).toBeVisible()
  await expect(page.locator('[data-testid="strength-figure"]')).toHaveCount(2)
  await expectCleanPage(page, 'Karte Festigkeit')
  expect(errors).toEqual([])
})

// Schritt 3c: Klausur-Karte, Klausur-Überblick mit geschätztem Bauplan, Klausuraufgabe 9 „Zustandsdiagramm“ (Nummern: 4 eutektisch
// mit Randlöslichkeit und Gefüge, 1 peritektisch mit Erstarrungsintervall, 14 eutektisch fest unlöslich mit Gefüge), „Themen üben“
test('Klausur (Schritt 3c): Karte, Überblick, Klausuraufgabe 9 alles richtig, Themen üben', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/fach/werkstoffkunde')
  const card = page.getByRole('region', { name: 'Klausur' })
  await expect(card.getByTestId('review-none')).toBeVisible()
  await expect(card.getByTestId('mock-soon')).toBeVisible()
  await card.getByRole('link', { name: /Klausur-Überblick/ }).click()
  await expect(page).toHaveURL(/#\/klausur\/werkstoffkunde$/)
  await expect(page.getByTestId('plan-estimated')).toHaveText('Bauplan geschätzt: Es liegen keine Altklausuren vor.')
  await expect(page.getByTestId('exam-task-row')).toHaveCount(17)
  // seit Schritt 4c auch Aufgabe 3 „Zugversuch“
  await expect(page.getByRole('link', { name: /^Klausuraufgabe \d+ üben$/ })).toHaveCount(2)
  await expect(page.getByRole('listitem', { name: 'Klausuraufgabe 4', exact: true })).toContainText('kommt noch')
  await expect(page.getByRole('listitem', { name: 'Klausuraufgabe 17', exact: true })).toContainText('Punkte offen')
  await expect(page.getByRole('listitem', { name: 'Klausuraufgabe 9', exact: true }).getByTestId('confidence')).toHaveText('noch nicht geübt')
  await expectCleanPage(page, 'Überblick Werkstoffkunde')

  for (const seed of [4, 1, 14]) {
    const task = buildTask9(seed)
    const truth = truthOf(task)
    await page.goto(`./#/klausur/werkstoffkunde/aufgabe/9/${seed}`)
    await expect(page.getByRole('heading', { name: 'Zustandsdiagramm', level: 1 })).toBeVisible()
    await expect(page.getByRole('region', { name: 'Aufgabe' }).locator('[data-system]').first()).toBeVisible()
    await expectCleanPage(page, `Aufgabe 9/${seed}`)
    const items = page.getByTestId('exam-item')
    const ids = task.parts.flatMap((p) => p.items.map((it) => it.id))
    for (const [i, id] of ids.entries()) {
      const item = items.nth(i)
      const reveal = item.getByRole('button', { name: 'Auf Papier gelöst, Antworten zeigen' })
      if (await reveal.isVisible()) await reveal.click()
      const { build, option } = truth.get(id)!
      await item.getByRole('group', { name: 'Antworten' }).getByRole('button').nth(build.options.findIndex((o) => o.id === option.id)).click()
    }
    await page.getByRole('button', { name: 'Abgeben', exact: true }).click()
    await expect(page.getByTestId('exam-score')).toHaveText(`${totalPoints(task)} von ${totalPoints(task)} Punkten`)
    await expect(page.getByTestId('result-figures').locator('[data-system]').first()).toBeVisible()
    await expectCleanPage(page, `Aufgabe 9/${seed} Auswertung`)
  }

  await page.goto('./#/klausur/werkstoffkunde')
  await expect(page.getByRole('listitem', { name: 'Klausuraufgabe 9', exact: true }).getByTestId('confidence')).toHaveText('sicher')
  await page.getByRole('listitem', { name: 'Klausuraufgabe 9', exact: true }).getByRole('link', { name: 'Themen üben' }).click()
  await expect(page).toHaveURL(/#\/mischen\/werkstoffkunde$/)
  await expect(page.getByRole('checkbox', { name: 'Werkstoffgruppen', exact: true })).not.toBeChecked()
  await expect(page.getByRole('checkbox', { name: 'Zustandsdiagramme lesen', exact: true })).toBeChecked()
  await expect(page.getByRole('checkbox', { name: 'Hebelgesetz und Gefüge', exact: true })).toBeChecked()
  // Unterthemen: ohne „Begriffe und Gültigkeit“ bzw. ohne Massen, Atomprozent und Festigkeit
  await expect(page.getByRole('button', { name: 'Unterthemen: 5 von 6' })).toBeVisible()
  await page.getByRole('button', { name: 'Unterthemen: 4 von 7' }).click()
  await expect(page.getByRole('checkbox', { name: 'Gefügeanteile', exact: true })).toBeChecked()
  await expect(page.getByRole('checkbox', { name: 'Gewichts- und Atomprozent', exact: true })).not.toBeChecked()
  expect(errors).toEqual([])
})

// Schritt 4a-1: Thema „Zugversuch“ mit σ-ε-Kurve und Lupe, Stellen und Bereiche antippen, Rechnung auf Klausurniveau, Lernkarte
// (Nummern seit 4b-2: 2-10038 Baustahl, gefragt das Fließen = Stelle 2; 3-10424 höchste Nennspannung = Stelle 3, dann Lüdersbereich =
// Bereich 2; 3-10216 Rundstab aus einer Aluminiumlegierung)
test('Eigenschaften und Kennwerte (Schritt 5a-1): Unterthemen, Wissensfrage mit Kennwert-Balken im Ergebnis, Lernkarten', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/thema/wk-eigenschaften')
  await expect(page.getByRole('heading', { name: 'Eigenschaften und Kennwerte', level: 1 })).toBeVisible()
  for (const name of ['Gruppen von Eigenschaften', 'Dichte und Leichtbau', 'Wärmeausdehnung', 'Elektrische Leitfähigkeit', 'Wärmeleitfähigkeit'])
    await expect(page.getByRole('checkbox', { name, exact: true })).toBeChecked()
  await expectCleanPage(page, 'Thema')

  // Frage 109 (Titan): kein Bild unter der Frage, im Ergebnis die Dichte der Metalle, größte oben, Werte aus der Tabelle
  await page.goto('./#/ueben/wk-eigenschaften/1-505450')
  await expect(page.locator('#question')).toBeVisible()
  await expect(page.getByTestId('wk-figure')).toHaveCount(0)
  await solveWholeTask(page)
  const bars = page.locator('[data-testid="wk-figure"][data-kind="property"] [data-testid="property-bars"]')
  await expect(bars).toHaveAttribute('data-quantity', 'dichte')
  await expect(bars.locator('[data-bar]')).toHaveCount(5)
  await expect(bars.locator('[data-bar]').first()).toHaveAttribute('data-bar', 'Cu')
  await expect(bars.locator('[data-bar="Ti"]')).toHaveAttribute('data-value', '4.51')
  await expectCleanPage(page, 'Ergebnis')

  // Lernkarten: Dichte mit Wasser zum Vergleich, Leitfähigkeit mit Isolatoren
  await page.goto('./#/karten/wk-eigenschaften/wk-ek-dichte')
  await expect(page.getByTestId('property-water')).toBeVisible()
  await expectCleanPage(page, 'Karte Dichte')
  await page.goto('./#/karten/wk-eigenschaften/wk-ek-elektrisch')
  await expect(page.locator('[data-quantity="leitfaehigkeit"]')).toHaveCount(2)
  await expect(page.locator('[data-bar="pvc"]')).toContainText('Isolator')
  await expectCleanPage(page, 'Karte Leitfähigkeit')
  expect(errors).toEqual([])
})

// Schritt 5a-2: Rechnungen mit den Bildern Stab, Leiter und Wand. Nummern: 1-10009 Draht aus Silber (Längenänderung), 1-10014 Draht aus
// Eisen (Widerstand), 2-10005 Tür aus Holz (Wärmestrom und Wärme), 3-10005 Dachrinne (Sommer, Winter, Spanne), 3-10029 Zuleitung von
// Kupfer zu Aluminium, 3-10020 zwei gleich gut dämmende Wände, 3-10033 Dicke der Wand eines Wassertanks (Bild erst beim zweiten Schritt)
const ekEngine = wkCourseEngine('wk-eigenschaften')

test('Rechnungen zu Eigenschaften (Schritt 5a-2): Stab, Leiter und Wand, Rechenfehler mit Erklärung, Lernkarten', async ({ page }) => {
  const errors = collectErrors(page)
  // Stab: unter der Frage ohne Werte, im Ergebnis mit der Längenänderung
  await page.goto('./#/ueben/wk-eigenschaften/1-10009')
  await expect(page.getByText(/Draht aus Silber/).first()).toBeVisible()
  await expect(page.locator('#question')).toContainText('länger')
  const rod = page.getByTestId('rod-figure')
  await expect(rod).toHaveCount(1)
  await expect(rod).toContainText('Δl = ?')
  await expectCleanPage(page, 'Stab')
  await solveWholeTask(page)
  await expect(rod.last()).toContainText(/Δl = \+\d/)
  await expect(rod.last().locator('[data-grown]')).toHaveCount(1)
  await expectCleanPage(page, 'Stab gelöst')

  // Leiter: eine falsche Antwort zeigt ihren Rechenfehler (Text aus der Engine), im Ergebnis der Widerstand
  const task = ekEngine.planGuidedTask({ level: 1, seed: 10014 })
  const wrongIndex = task.steps[0].choices.findIndex((c) => !c.correct)
  const wrong = task.steps[0].choices[wrongIndex]
  expect(wrong.errorRuleId).toMatch(/^wk-ek-/)
  await page.goto('./#/ueben/wk-eigenschaften/1-10014')
  await expect(page.getByTestId('conductor-figure')).toContainText('R = ?')
  await answers(page).nth(wrongIndex).click()
  await expect(wrongFeedback(page)).toBeVisible()
  await page.getByRole('button', { name: 'Warum ist das falsch?' }).click()
  // ein Stück Text ohne Formel aus der Erklärung
  const whyText = wrong
    .whyWrong!.detailed.replace(/\*\*/g, '')
    .split('$')
    .filter((_, i) => i % 2 === 0)
    .map((s) => s.trim())
    .find((s) => s.length >= 12)!
  await expect(page.getByText(whyText.slice(0, 20)).first()).toBeVisible()
  await expectCleanPage(page, 'Rechenfehler')
  await solveWholeTask(page)
  await expect(page.getByTestId('conductor-figure').last()).toContainText(/R = \d/)
  await expectCleanPage(page, 'Leiter gelöst')

  // Wand, Dachrinne, Leiterwechsel, zwei Wände, Dicke rückwärts: alle Schritte, im Ergebnis das passende Bild mit Werten
  for (const [ref, testId, count] of [
    ['2-10005', 'wall-figure', 1],
    ['3-10005', 'rod-figure', 3],
    ['3-10029', 'conductor-figure', 2],
    ['3-10020', 'wall-figure', 2],
    ['3-10033', 'wall-figure', 1],
  ] as const) {
    await page.goto(`./#/ueben/wk-eigenschaften/${ref}`)
    await expect(page.locator('#question')).toBeVisible()
    // gesucht ist zuerst der Wärmestrom: kein Bild, das ihn schon zeigt
    if (ref === '3-10033') await expect(page.getByTestId('wall-figure')).toHaveCount(0)
    await expectCleanPage(page, `Rechnung ${ref}`)
    await solveWholeTask(page)
    const figure = page.getByTestId(testId).last()
    await expect(figure).toBeVisible()
    if (testId === 'rod-figure') await expect(figure).toHaveAttribute('data-rows', String(count))
    else await expect(figure).toHaveAttribute('data-items', String(count))
    await expect(figure).not.toContainText('?')
    await expectCleanPage(page, `Rechnung ${ref} gelöst`)
  }
  expect(errors).toEqual([])
})

test('Lernkarten zum Rechnen mit Eigenschaften (Schritt 5a-2): Bilder und Beispiele aus der Engine', async ({ page }) => {
  const errors = collectErrors(page)
  for (const [card, testId] of [
    ['wk-ek-rechnen-dichte', 'property-bars'],
    ['wk-ek-rechnen-ausdehnung', 'rod-figure'],
    ['wk-ek-rechnen-leiter', 'conductor-figure'],
    ['wk-ek-rechnen-waerme', 'wall-figure'],
  ]) {
    await page.goto(`./#/karten/wk-eigenschaften/${card}`)
    await expect(page.getByTestId(testId).first()).toBeVisible()
    await page.getByRole('button', { name: 'Anderes Beispiel' }).first().click()
    await expect(page.locator('.katex').first()).toBeVisible()
    await expectCleanPage(page, `Karte ${card}`)
  }
  expect(errors).toEqual([])
})

test('Zugversuch (Schritt 4a-1): σ-ε-Kurve mit Lupe, Stellen und Bereiche antippen, Rechnung, Lernkarte', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/thema/wk-zugversuch')
  await expect(page.getByRole('heading', { name: 'Zugversuch', level: 1 })).toBeVisible()
  for (const name of ['Maschine und Ablauf', 'Spannung, Dehnung und Hooke', 'Kennwerte aus Kurve und Messwerten']) await expect(page.getByRole('checkbox', { name, exact: true })).toBeChecked()
  await expectCleanPage(page, 'Thema Zugversuch')

  await page.goto('./#/ueben/wk-zugversuch/2-10038')
  const figure = page.locator('[data-testid="tensile-figure"]')
  await expect(page.locator('#question')).toContainText('Lüdersbereich')
  await expect(figure).toHaveAttribute('data-kind', 'ausgepraegt')
  await expect(figure.locator('[data-lupe-box]')).toBeAttached()
  await expect(figure.locator('[data-spot]')).toHaveCount(4)
  await expect(figure.locator('[data-label]')).toHaveCount(0)
  await expect(answers(page)).toHaveText(['Stelle 1', 'Stelle 2', 'Stelle 3', 'Stelle 4'])
  await expectCleanPage(page, 'Stelle antippen')
  // die Spitze in der Lupe (obere Streckgrenze) ist falsch: rot, mit Erklärung zu den zwei Kennwerten in der Lupe
  await tapSpot(page, 'tensile-figure', '1')
  await expect(wrongFeedback(page)).toBeVisible()
  await expect(figure.locator('[data-spot="1"]')).toHaveAttribute('data-state', 'wrong')
  await page.getByRole('button', { name: 'Warum ist das falsch?' }).click()
  await expect(page.getByText(/zwei Kennwerte dicht beieinander/).first()).toBeVisible()
  await tapSpot(page, 'tensile-figure', '2')
  await expect(correctFeedback(page)).toBeVisible()
  await expect(figure.locator('[data-spot="2"]')).toHaveAttribute('data-state', 'found')
  await page.getByRole('button', { name: 'Ergebnis ansehen' }).click()
  await expect(page.getByRole('heading', { name: 'Geschafft!' })).toBeVisible()
  await expect(page.locator('[data-testid="tensile-figure"] [data-label="ReL"]')).toBeAttached()
  await expect(page.getByTestId('tensile-values')).toContainText('210')
  await expectCleanPage(page, 'Stelle gelöst')

  // Klausurniveau: erst eine Stelle, dann ein Bereich der Kurve ohne Lupe
  await page.goto('./#/ueben/wk-zugversuch/3-10424')
  await tapSpot(page, 'tensile-figure', '3')
  await expect(correctFeedback(page)).toBeVisible()
  await page.getByRole('button', { name: 'Weiter' }).click()
  await expect(page.locator('#question')).toContainText('Bereich')
  await expect(page.locator('[data-testid="tensile-figure"] [data-lupe-box]')).toHaveCount(0)
  await expect(page.locator('[data-testid="tensile-figure"] [data-spot]')).toHaveCount(4)
  await tapSpot(page, 'tensile-figure', '2')
  await expect(correctFeedback(page)).toBeVisible()
  await expectCleanPage(page, 'Bereich antippen')

  // Rechnung: Querschnitt, Spannung, gilt Hooke?, Dehnung, Verlängerung
  await page.goto('./#/ueben/wk-zugversuch/3-10216')
  await expect(page.getByText(/Rundstab aus einer Aluminiumlegierung/)).toBeVisible()
  await solveWholeTask(page)
  await expectCleanPage(page, 'Rechnung gelöst')

  await page.goto('./#/karten/wk-zugversuch/wk-zv-kurve')
  await expect(page.getByRole('heading', { name: 'Die σ-ε-Kurve lesen', exact: true })).toBeVisible()
  await expect(page.locator('[data-testid="tensile-figure"]')).toHaveCount(3)
  await expect(page.getByRole('list', { name: 'Bereiche' })).toBeVisible()
  await expect(page.locator('[data-springback]')).toBeAttached()
  await expectCleanPage(page, 'Karte σ-ε-Kurve')
  expect(errors).toEqual([])
})

// Schritt 4a-2a: Kennwerte aus Messwerten und bleibende Dehnung (Nummern seit 4b-2: 3-10714 Messreihe aus Baustahl mit Querschnitt,
// Streckgrenze, Zugfestigkeit, Verhältnis und Brucheinschnürung; 2-10761 bleibende Dehnung eines Blechstreifens aus Baustahl)
test('Kennwerte aus Messwerten (Schritt 4a-2a): Messreihe, bleibende Dehnung, Lernkarten', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/ueben/wk-zugversuch/3-10714')
  await expect(page.getByText(/Höchstkraft/).first()).toBeVisible()
  await expect(page.locator('#question')).toContainText('Querschnitt')
  await expectCleanPage(page, 'Messreihe')
  await solveWholeTask(page)
  await expect(page.getByText(/Verhältnis/).first()).toBeVisible()
  await expectCleanPage(page, 'Messreihe gelöst')

  await page.goto('./#/ueben/wk-zugversuch/2-10761')
  await expect(page.getByText(/Blechstreifen aus unlegiertem Baustahl/)).toBeVisible()
  await expect(page.locator('#question')).toContainText('zurück')
  await solveWholeTask(page)
  await expectCleanPage(page, 'Bleibende Dehnung gelöst')

  await page.goto('./#/karten/wk-zugversuch/wk-zv-messwerte')
  await expect(page.getByRole('heading', { name: 'Kennwerte aus Messwerten', exact: true })).toBeVisible()
  await expectCleanPage(page, 'Karte Messwerte')
  await page.goto('./#/karten/wk-zugversuch/wk-zv-bleibend')
  await expect(page.getByRole('heading', { name: 'Bleibende Dehnung und Rückfederung', exact: true })).toBeVisible()
  await expect(page.locator('[data-testid="tensile-figure"] [data-springback]').first()).toBeAttached()
  await expectCleanPage(page, 'Karte bleibende Dehnung')
  expect(errors).toEqual([])
})

// Schritt 4a-2b: Kennwerte aus der Kurve ablesen mit Raster (Nummern seit 4b-2: 1-10207 obere Streckgrenze eines Baustahls im großen
// Anfang mit Namen; 2-10061 E-Modul einer Aluminiumlegierung aus einem Punkt der Geraden; 3-10033 Dehngrenze ohne Parallele, R_m und A
// eines Vergütungsstahls)
test('Kennwerte ablesen (Schritt 4a-2b): Raster, großer Anfang, E-Modul, Lernkarte', async ({ page }) => {
  const errors = collectErrors(page)
  const figure = page.locator('[data-testid="tensile-figure"]')
  await page.goto('./#/ueben/wk-zugversuch/1-10207')
  await expect(page.locator('#question')).toContainText('obere Streckgrenze')
  await expect(figure.locator('[data-raster]')).toBeAttached()
  await expect(figure.locator('[data-curve="anfang"]')).toBeAttached()
  await expect(figure.locator('[data-lupe-box]')).toHaveCount(0)
  await expect(figure.locator('[data-label]')).toHaveCount(2)
  await expect(figure.locator('[data-reading]')).toHaveCount(2)
  // die Werte stehen unter der Frage nicht da
  await expect(page.getByTestId('tensile-values')).toHaveCount(0)
  await expectCleanPage(page, 'Streckgrenze ablesen')
  await solveWholeTask(page)
  await expect(page.getByTestId('tensile-values')).toBeVisible()
  await expectCleanPage(page, 'Streckgrenze gelöst')

  await page.goto('./#/ueben/wk-zugversuch/2-10061')
  await expect(page.locator('#question')).toContainText('Hookeschen Geraden')
  await expect(figure.locator('[data-label]')).toHaveCount(0)
  await expect(figure.locator('[data-slope]')).toHaveCount(0)
  await solveWholeTask(page)
  await expect(page.locator('[data-testid="tensile-figure"] [data-slope]')).toBeAttached()
  await expect(page.locator('[data-testid="tensile-figure"] [data-parallel]')).toBeAttached()
  await expect(page.getByTestId('tensile-values')).toContainText('70')
  await expectCleanPage(page, 'E-Modul gelöst')

  // Klausurniveau: Dehngrenze ohne Parallele im großen Anfang, dann R_m und A in der ganzen Kurve
  await page.goto('./#/ueben/wk-zugversuch/3-10033')
  await expect(page.locator('#question')).toContainText('nicht eingezeichnet')
  await expect(figure.locator('[data-parallel]')).toHaveCount(0)
  await expect(figure.locator('[data-curve="anfang"]')).toBeAttached()
  await solveWholeTask(page)
  await expect(page.locator('[data-testid="tensile-figure"] [data-springback]')).toBeAttached()
  await expectCleanPage(page, 'Kennwerte gelöst')

  await page.goto('./#/karten/wk-zugversuch/wk-zv-ablesen')
  await expect(page.getByRole('heading', { name: 'Kennwerte aus der Kurve ablesen', exact: true })).toBeVisible()
  await expect(figure).toHaveCount(2)
  await expect(figure.locator('[data-raster]')).toHaveCount(2)
  await expectCleanPage(page, 'Karte Ablesen')
  expect(errors).toEqual([])
})

// Schritt 4a-2c: Maschine und Ablauf (Nummern seit 4b-2: 2-17224 sechs Teile beschriften: 1 Software, 2 Kraftmesszelle, 3 Handbedienung,
// 4 Spannzeug, 5 Motor, 6 Steuerung; 1-10172 das Teil antippen, das die Kraft misst; 3-10136 hervorgehobene Kraftmesszelle)
test('Maschine und Ablauf (Schritt 4a-2c): Zugprüfmaschine beschriften, Teil antippen, Teil erkennen, Ablauf abspielen', async ({ page }) => {
  const errors = collectErrors(page)
  const figure = page.locator('[data-testid="machine-figure"]')
  await page.goto('./#/ueben/wk-zugversuch/2-17224')
  await expect(page.locator('#question')).toHaveText('Welches Teil ist welches? Gib jeder Nummer den Namen ihres Teils.')
  await expect(figure.locator('[data-spot]')).toHaveCount(6)
  await expect(page.getByTestId('machine-names')).toHaveCount(0)
  await expectCleanPage(page, 'Maschine beschriften')
  // den Kasten der Steuerung im Bild antippen wählt Nummer 6
  const box = (await figure.locator('[data-part="steuerung"]').boundingBox())!
  await page.mouse.click(box.x + box.width / 2, box.y + box.height * 0.3)
  await expect(picker(page)).toHaveAttribute('data-spot', '6')
  await page.getByRole('list', { name: 'Beschriftung' }).locator('[data-row="1"]').click()
  // Kraftmesszelle und Spannzeug vertauscht
  for (const [i, name] of ['Software', 'Spannzeug', 'Handbedienung', 'Kraftmesszelle', 'Motor', 'Steuerung'].entries()) {
    await expect(picker(page)).toHaveAttribute('data-spot', String(i + 1))
    await picker(page).getByRole('button', { name, exact: true }).click()
  }
  await page.getByRole('button', { name: 'Prüfen' }).click()
  await expect(figure.locator('[data-spot="2"]')).toHaveAttribute('data-state', 'wrong')
  await expect(figure.locator('[data-spot="5"]')).toHaveAttribute('data-state', 'found')
  const wrongRow = page.locator('li[data-row="2"]')
  await expect(wrongRow).toHaveAttribute('data-verdict', 'wrong')
  await wrongRow.getByRole('button', { name: 'Warum ist das falsch?' }).click()
  await expect(wrongRow).toContainText('klemmt')
  await expectCleanPage(page, 'Maschine beschriftet')
  await page.getByRole('button', { name: 'Ergebnis ansehen' }).click()
  await expect(page.getByText('Nicht alles richtig beschriftet.')).toBeVisible()
  await expect(page.getByTestId('machine-names')).toContainText('Kraftmesszelle')

  // Grundlagen: nach der Aufgabe antippen; erst das Extensometer (falsch), dann die Kraftmesszelle
  await page.goto('./#/ueben/wk-zugversuch/1-10172')
  await expect(page.locator('#question')).toContainText('die Kraft')
  // die Nummer eines Teils antippen (data-mark nennt das Teil); der leicht verwechselte Partner ist immer dabei
  const tapPart = async (part: string) => {
    await figure.scrollIntoViewIfNeeded()
    await figure.locator(`[data-mark="${part}"] circle[data-tap]`).click()
  }
  const partner = (await figure.locator('[data-mark="extensometer"]').count()) > 0 ? 'extensometer' : 'spannzeug'
  await tapPart(partner)
  await expect(wrongFeedback(page)).toBeVisible()
  await page.getByRole('button', { name: 'Warum ist das falsch?' }).click()
  await expect(page.getByText(partner === 'extensometer' ? /zweier Punkte/ : /klemmt/).first()).toBeVisible()
  await tapPart('kraftmesszelle')
  await expect(correctFeedback(page)).toBeVisible()
  await expectCleanPage(page, 'Teil angetippt')

  // Klausurniveau: hervorgehobenes Teil, erst Name, dann Aufgabe
  await page.goto('./#/ueben/wk-zugversuch/3-10136')
  await expect(figure).toHaveAttribute('data-highlight', 'kraftmesszelle')
  await expect(figure.locator('[data-spot]')).toHaveCount(0)
  await expectCleanPage(page, 'Teil erkennen')
  await solveWholeTask(page)
  await expect(page.getByTestId('machine-names')).toBeVisible()

  // Lernkarte: Bild mit allen Namen und Ablauf auf Knopfdruck bis zum Bruch
  await page.goto('./#/karten/wk-zugversuch/wk-zv-maschine')
  await expect(page.getByRole('heading', { name: 'Zugprüfmaschine und Ablauf', exact: true })).toBeVisible()
  await expect(page.getByTestId('machine-names').getByRole('listitem')).toHaveCount(12)
  await expectCleanPage(page, 'Karte Maschine')
  await page.getByTestId('machine-play').click()
  await expect(figure.nth(1)).toHaveAttribute('data-broken', '', { timeout: 15000 })
  await expect(page.getByTestId('machine-phase')).toContainText('gebrochen')
  await expect(page.getByTestId('machine-play')).toHaveText('Noch einmal')
  expect(errors).toEqual([])
})

// Schritt 4b-1: Proben und Schraubenklassen (Nummern seit 4b-2: 1-12959 Messlänge einer Rundprobe mit d0 = 12 mm als kurzer
// Proportionalstab; 3-12593 Flachprobe 4 mm x 10 mm, kurz, mit Bruchdehnung; 2-10231 Kraft und Verlängerung zweier Rundproben aus
// Aluminium; 3-15614 Klasse für 447 N/mm², richtig 6.8, falsch 5.8 nach der Zugfestigkeit)
test('Proben und Schraubenklassen (Schritt 4b-1): Messlänge, Bruchdehnung, Umrechnen mit Umschalter, Klasse wählen, Lernkarten', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/thema/wk-zugversuch')
  await expect(page.getByRole('checkbox', { name: 'Proben und Schraubenklassen', exact: true })).toBeChecked()

  // Grundlagen: Messlänge aus dem Durchmesser; erst der lange Stab (falsch), dann richtig
  const specimen = page.locator('[data-testid="specimen-figure"]')
  await page.goto('./#/ueben/wk-zugversuch/1-12959')
  await expect(page.locator('#question')).toContainText('kurzen Proportionalstabs')
  await expect(specimen).toHaveAttribute('data-shapes', 'rund')
  await expect(specimen.locator('[data-size="L"]')).toContainText('?')
  await expect(specimen.locator('[data-size="d"]')).toContainText('12')
  await expectCleanPage(page, 'Messlänge rund')
  await answers(page).filter({ hasText: /^120/ }).click()
  await expect(wrongFeedback(page)).toBeVisible()
  await page.getByRole('button', { name: 'Warum ist das falsch?' }).click()
  await expect(page.getByText(/doppelte Messlänge des kurzen/).first()).toBeVisible()
  await solveWholeTask(page)
  await expect(page.locator('[data-testid="specimen-figure"] [data-size="L"]')).toContainText('60')
  await expectCleanPage(page, 'Messlänge gelöst')

  // Klausurniveau: Flachprobe, Querschnitt, Messlänge, Bruchdehnung; die Skizze bleibt in allen Schritten
  await page.goto('./#/ueben/wk-zugversuch/3-12593')
  await expect(specimen).toHaveAttribute('data-shapes', 'flach')
  await expect(specimen.locator('[data-size="a"]')).toContainText('4')
  await expect(specimen.locator('[data-size="b"]')).toContainText('10')
  await solveWholeTask(page)
  await expect(page.locator('[data-testid="specimen-figure"] [data-size="L"]').last()).toContainText('35,7')
  await expectCleanPage(page, 'Bruchdehnung gelöst')

  // Vertiefung: Kraft und Verlängerung auf Probe B umrechnen; im Ergebnis beide Kurven und der Umschalter
  const force = page.locator('[data-testid="force-figure"]')
  await page.goto('./#/ueben/wk-zugversuch/2-10231')
  await expect(page.locator('#question')).toContainText('Höchstkraft')
  await expect(force).toHaveAttribute('data-probes', '1')
  await expectCleanPage(page, 'Umrechnen')
  await solveWholeTask(page)
  const result = force.last()
  await expect(result).toHaveAttribute('data-probes', '2')
  await expect(result).toHaveAttribute('data-view', 'kraft')
  await expect(result.locator('[data-mark]')).toHaveCount(2)
  await result.getByTestId('force-view-strain').click()
  await expect(result).toHaveAttribute('data-view', 'spannung', { timeout: 5000 })
  await expect(result.getByTestId('force-same')).toContainText('derselben Kurve')
  await expect(result.getByTestId('force-view-strain')).toHaveAttribute('aria-pressed', 'true')
  await result.getByTestId('force-view-force').click()
  await expect(result).toHaveAttribute('data-view', 'kraft', { timeout: 5000 })
  await expectCleanPage(page, 'Umrechnen gelöst')

  // Klausurniveau: Klasse wählen; erst eine, deren Zugfestigkeit reicht, deren Streckgrenze aber nicht
  await page.goto('./#/ueben/wk-zugversuch/3-15614')
  await answers(page).filter({ hasText: /^447/ }).click()
  await page.getByRole('button', { name: 'Weiter' }).click()
  await expect(page.locator('#question')).toContainText('unter der Streckgrenze')
  await answers(page).filter({ hasText: 'Klasse 5.8' }).click()
  await expect(wrongFeedback(page)).toBeVisible()
  await page.getByRole('button', { name: 'Warum ist das falsch?' }).click()
  await expect(page.getByText(/Zugfestigkeit der Klasse reicht/).first()).toBeVisible()
  await answers(page).filter({ hasText: 'Klasse 6.8' }).click()
  await expect(correctFeedback(page)).toBeVisible()
  await expectCleanPage(page, 'Klasse gewählt')

  // Lernkarten: Proben mit Namen, Umrechnen mit drei Proben
  await page.goto('./#/karten/wk-zugversuch/wk-zv-proben')
  await expect(page.getByRole('heading', { name: 'Proben und Proportionalstäbe', exact: true })).toBeVisible()
  await expect(specimen.first()).toHaveAttribute('data-shapes', 'rund flach')
  await expect(page.getByText('Gewindekopf').first()).toBeAttached()
  await expectCleanPage(page, 'Karte Proben')
  await page.goto('./#/karten/wk-zugversuch/wk-zv-schrauben')
  await expect(page.getByRole('heading', { name: 'Festigkeitsklassen von Schrauben', exact: true })).toBeVisible()
  await expectCleanPage(page, 'Karte Schrauben')
  await page.goto('./#/karten/wk-zugversuch/wk-zv-umrechnen')
  await expect(force.first()).toHaveAttribute('data-probes', '3')
  await expectCleanPage(page, 'Karte Umrechnen')
  expect(errors).toEqual([])
})

// Schritt 4b-2: Werkstoffe vergleichen (Nummern: 2-10004 Aluminiumlegierung A gegen Titanlegierung B: fester, steifer, zäher; 1-10023 zwei
// Stähle, gleich steif; 2-10040 drei Klassen in der Reihenfolge Keramik, Metall, Thermoplast; 3-10087 wahre Spannung in der Einschnürung;
// 3-10017 gleiche Last, Stahl statt Titan)
test('Werkstoffe vergleichen (Schritt 4b-2): zwei Kurven mit Umschalter, Werkstoffklassen, wahre Spannung, gleiche Last', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/thema/wk-zugversuch')
  await expect(page.getByRole('checkbox', { name: 'Werkstoffe vergleichen', exact: true })).toBeChecked()

  // Vertiefung: erst „beide gleich fest“ (falsch), dann B; Steifigkeit im Anfang, Umschalter auf die ganzen Kurven und zurück
  const compare = page.locator('[data-testid="compare-figure"]')
  await page.goto('./#/ueben/wk-zugversuch/2-10004')
  await expect(page.locator('#question')).toContainText('fester')
  await expect(compare).toHaveAttribute('data-view', 'ganz')
  await expect(compare.locator('[data-curve]')).toHaveCount(2)
  await expectCleanPage(page, 'Zwei Kurven')
  await answers(page).filter({ hasText: 'Beide sind gleich fest.' }).click()
  await expect(wrongFeedback(page)).toBeVisible()
  await page.getByRole('button', { name: 'Warum ist das falsch?' }).click()
  await expect(page.getByText(/unterscheiden sich an der Stelle/).first()).toBeVisible()
  await answers(page).filter({ hasText: 'Werkstoff B ist fester.' }).click()
  await expect(correctFeedback(page)).toBeVisible()
  await page.getByRole('button', { name: 'Weiter' }).click()
  await expect(page.locator('#question')).toContainText('steifer')
  await expect(compare).toHaveAttribute('data-view', 'anfang')
  await compare.getByTestId('compare-view-whole').click()
  await expect(compare).toHaveAttribute('data-view', 'ganz')
  await expect(compare.getByTestId('compare-view-whole')).toHaveAttribute('aria-pressed', 'true')
  await compare.getByTestId('compare-view-start').click()
  await expect(compare).toHaveAttribute('data-view', 'anfang')
  await expectCleanPage(page, 'Anfang der Kurven')
  await solveWholeTask(page)
  // Ergebnis: Fläche unter beiden Kurven getönt, abschaltbar
  const result = compare.last()
  await expect(result).toHaveAttribute('data-area', '')
  await expect(result.locator('polygon[data-area]')).toHaveCount(2)
  await result.getByTestId('compare-area').click()
  await expect(result.locator('polygon[data-area]')).toHaveCount(0)
  await expectCleanPage(page, 'Vergleich gelöst')

  // Grundlagen: zwei Stähle verschiedener Festigkeit sind gleich steif
  await page.goto('./#/ueben/wk-zugversuch/1-10023')
  await expect(compare).toHaveAttribute('data-view', 'anfang')
  await answers(page).filter({ hasText: 'Beide sind gleich steif.' }).click()
  await expect(correctFeedback(page)).toBeVisible()

  // drei Werkstoffklassen: erst Kurve 2 für den Thermoplast (falsch), dann Kurve 3; danach die Keramik und die steifste Klasse
  const classes = page.locator('[data-testid="classes-figure"]')
  await page.goto('./#/ueben/wk-zugversuch/2-10040')
  await expect(page.locator('#question')).toContainText('Thermoplast')
  await expect(classes).toHaveAttribute('data-order', 'keramik.metall.kunststoff')
  await expect(classes.locator('[data-mark]')).toHaveCount(3)
  await expectCleanPage(page, 'Drei Klassen')
  await answers(page).filter({ hasText: 'Kurve 2' }).click()
  await expect(wrongFeedback(page)).toBeVisible()
  await page.getByRole('button', { name: 'Warum ist das falsch?' }).click()
  await expect(page.getByText(/beginnt aber sehr flach/).first()).toBeVisible()
  await answers(page).filter({ hasText: 'Kurve 3' }).click()
  await expect(correctFeedback(page)).toBeVisible()
  await solveWholeTask(page)
  await expect(page.locator('[data-testid="classes-figure"] [data-label="keramik"]').last()).toBeAttached()
  await expectCleanPage(page, 'Klassen gelöst')

  // Klausurniveau: wahre Spannung in der Einschnürung; im Ergebnis beide Kurven mit der Stelle
  await page.goto('./#/ueben/wk-zugversuch/3-10087')
  await expect(page.getByText(/kleinste Durchmesser in der Einschnürung/)).toBeVisible()
  await solveWholeTask(page)
  const truth = page.locator('[data-testid="true-figure"]')
  await expect(truth).toHaveAttribute('data-mark', /0\.\d+/)
  await expect(truth.locator('[data-curve="true"]')).toBeAttached()
  await expect(truth.locator('[data-point]')).toBeAttached()
  await expectCleanPage(page, 'Wahre Spannung gelöst')

  // Klausurniveau: gleiche Last, anderer Werkstoff
  await page.goto('./#/ueben/wk-zugversuch/3-10017')
  await expect(page.getByText(/zweiter Stab aus Stahl/)).toBeVisible()
  await solveWholeTask(page)
  await expectCleanPage(page, 'Gleiche Last gelöst')

  // Lernkarten: Vergleich mit zwei Bildern, Klassen mit Namen, Bruchbilder, wahre Spannung, gleiche Last
  await page.goto('./#/karten/wk-zugversuch/wk-zv-vergleich')
  await expect(page.getByRole('heading', { name: 'Zwei Werkstoffe vergleichen', exact: true })).toBeVisible()
  await expect(compare).toHaveCount(2)
  await expectCleanPage(page, 'Karte Vergleich')
  await page.goto('./#/karten/wk-zugversuch/wk-zv-klassen')
  await expect(page.locator('[data-testid="classes-figure"] [data-label]')).toHaveCount(3)
  await expectCleanPage(page, 'Karte Klassen')
  await page.goto('./#/karten/wk-zugversuch/wk-zv-bruch')
  await expect(page.locator('[data-testid="fracture-figure"]')).toHaveAttribute('data-shown', 'sproede.verformt')
  await expect(page.getByText('Verformungsbruch', { exact: true }).first()).toBeAttached()
  await expectCleanPage(page, 'Karte Bruch')
  await page.goto('./#/karten/wk-zugversuch/wk-zv-wahre')
  await expect(page.locator('[data-testid="true-figure"] [data-curve]')).toHaveCount(2)
  await expectCleanPage(page, 'Karte wahre Spannung')
  await page.goto('./#/karten/wk-zugversuch/wk-zv-gleiche-last')
  await expect(page.getByRole('heading', { name: 'Gleiche Last, anderer Werkstoff', exact: true })).toBeVisible()
  await expectCleanPage(page, 'Karte gleiche Last')
  expect(errors).toEqual([])
})

// Schritt 4c: Klausuraufgabe 3 „Zugversuch“ (Nummer 1: Titanlegierung, Kurve eines Baustahls, Klasse rückwärts; Nummer 2: Baustahl,
// Kurve eines Vergütungsstahls, Schraube 8.8 mit größter Kraft), alles richtig; dann mit falschem S₀ und Folgefehlern
test('Klausuraufgabe 3 (Schritt 4c): Zugversuch alles richtig, Folgefehler mit falschem Querschnitt', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/klausur/werkstoffkunde')
  const row = page.getByRole('listitem', { name: 'Klausuraufgabe 3', exact: true })
  await expect(row.getByTestId('confidence')).toHaveText('noch nicht geübt')
  await row.getByRole('link', { name: 'Klausuraufgabe 3 üben' }).click()
  await expect(page).toHaveURL(/#\/klausur\/werkstoffkunde\/aufgabe\/3/)
  await expect(page.getByRole('heading', { name: 'Zugversuch', level: 1 })).toBeVisible()

  // Antworten wählen: je Frage die Antwort mit dieser Id in der Reihenfolge, die die App mit den Antworten davor zeigt
  async function answerAll(task: ReturnType<typeof buildTask3>, chosen: Record<string, string>) {
    const items = page.getByTestId('exam-item')
    const ids = task.parts.flatMap((p) => p.items.map((it) => it.id))
    for (const [i, id] of ids.entries()) {
      const item = items.nth(i)
      const reveal = item.getByRole('button', { name: 'Auf Papier gelöst, Antworten zeigen' })
      if (await reveal.isVisible()) await reveal.click()
      const build = examState(task, chosen as ExamAnswers).find((x) => x.item.id === id)!.build!
      await item.getByRole('group', { name: 'Antworten' }).getByRole('button').nth(build.options.findIndex((o) => o.id === chosen[id])).click()
    }
    await page.getByRole('button', { name: 'Abgeben', exact: true }).click()
  }

  for (const seed of [1, 2]) {
    const task = buildTask3(seed)
    const truth = Object.fromEntries([...truthOf(task)].map(([id, { option }]) => [id, option.id]))
    await page.goto(`./#/klausur/werkstoffkunde/aufgabe/3/${seed}`)
    await expect(page.getByRole('heading', { name: 'Zugversuch', level: 1 })).toBeVisible()
    await expect(page.getByRole('region', { name: 'Aufgabe' }).getByTestId('tensile-figure')).toBeVisible()
    await expectCleanPage(page, `Aufgabe 3/${seed}`)
    await answerAll(task, truth)
    await expect(page.getByTestId('exam-score')).toHaveText(`${totalPoints(task)} von ${totalPoints(task)} Punkten`)
    await expect(page.getByTestId('result-figures').getByTestId('tensile-figure')).toBeVisible()
    await expectCleanPage(page, `Aufgabe 3/${seed} Auswertung`)
  }

  // Nummer 2 mit π · d₀² (ohne /4) als Querschnitt: Spannungen mit dem eigenen S₀ zählen als Folgefehler, nur S₀ kostet einen Punkt
  const task = buildTask3(2)
  const truthMap = truthOf(task)
  const area = truthMap.get('a-querschnitt')!
  const wrong = area.build.options.find((o) => o.errorRuleId === 'wk-zv-kreis-ohne-4')!
  let chosen: Record<string, string> = { ...Object.fromEntries([...truthMap].map(([id, { option }]) => [id, option.id])), 'a-querschnitt': wrong.id }
  for (const id of ['a-streckgrenze', 'a-zugfestigkeit']) chosen = { ...chosen, [id]: examState(task, chosen as ExamAnswers).find((x) => x.item.id === id)!.build!.expected }
  // erst weg von der Auswertung (dieselbe Adresse lädt die Seite nicht neu)
  await page.goto('./#/klausur/werkstoffkunde')
  await page.goto('./#/klausur/werkstoffkunde/aufgabe/3/2')
  await expect(page.getByRole('button', { name: 'Abgeben', exact: true })).toBeVisible()
  await answerAll(task, chosen)
  await expect(page.getByTestId('exam-score')).toHaveText(`${totalPoints(task) - 1} von ${totalPoints(task)} Punkten`)
  await expect(page.getByText('Richtig weitergerechnet (Folgefehler)')).toHaveCount(2)
  await expectCleanPage(page, 'Aufgabe 3/2 mit Folgefehlern')

  await page.goto('./#/klausur/werkstoffkunde')
  await page.getByRole('listitem', { name: 'Klausuraufgabe 3', exact: true }).getByRole('link', { name: 'Themen üben' }).click()
  await expect(page).toHaveURL(/#\/mischen\/werkstoffkunde$/)
  await expect(page.getByRole('checkbox', { name: 'Zugversuch', exact: true })).toBeChecked()
  await expect(page.getByRole('checkbox', { name: 'Werkstoffgruppen', exact: true })).not.toBeChecked()
  await expect(page.getByRole('button', { name: 'Unterthemen: 3 von 5' })).toBeVisible()
  expect(errors).toEqual([])
})
