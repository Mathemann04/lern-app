import { type Page, expect, test } from '@playwright/test'
import { fractionTaskBlocks } from '../src/engine/tasks/fractionBlocks.ts'
import { generateFractionTask } from '../src/engine/tasks/fractionTerms.ts'
import { parseTaskNumber } from '../src/engine/tasks/taskNumber.ts'
import { LOGARITHMS, courseById, fitsSource } from '../src/ui/catalog.ts'

// M14 Schritt 1: Mathe nach Gebieten wie im Lehrbuch (Fach → Gebiet → Thema), kommende Gebiete und Themen blass mit „kommt noch“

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

test('Seite von Mathe: sieben Gebiete in der Reihenfolge des Lehrbuchs, mit Themen und Klausuraufgaben', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/fach/mathe')
  const practice = page.getByRole('region', { name: 'Üben' })
  const tiles = practice.getByRole('listitem')
  await expect(tiles).toHaveCount(7)
  await expect(tiles.nth(0)).toContainText('Grundlagen')
  await expect(tiles.nth(0)).toContainText('kommt noch')
  await expect(tiles.nth(0).getByRole('link')).toHaveCount(0)
  await expect(tiles.nth(1).getByRole('link')).toHaveAttribute('href', '#/gebiet/grundlagen')
  // seit M14 Schritt 5a „Terme umformen“ geteilt in Bruchrechnung, Potenzen und Wurzeln, Logarithmen
  await expect(tiles.nth(1)).toContainText('Bruchrechnung · Potenzen und Wurzeln · Logarithmen · Termumformungen · Gleichungen')
  await expect(tiles.nth(1)).toContainText('4 von 7 Themen')
  // seit M14 Schritt 4 alle fünf Themen der Funktionen spielbar
  await expect(tiles.nth(2)).toContainText('5 von 5 Themen · Klausuraufgaben 1 bis 3')
  await expect(tiles.nth(3).getByRole('link')).toHaveAttribute('href', '#/gebiet/grenzwerte-stetigkeit')
  await expect(tiles.nth(3)).toContainText('2 von 3 Themen · Klausuraufgabe 7')
  await expect(tiles.nth(4)).toContainText('4 von 4 Themen · Klausuraufgaben 4 bis 7')
  await expect(tiles.nth(5)).toContainText('Integralrechnung')
  await expect(tiles.nth(5)).toContainText('kommt noch')
  await expect(tiles.nth(6)).toContainText('Lineare Algebra und analytische Geometrie')
  await expect(tiles.nth(6)).toContainText('5 von 5 Themen · Klausuraufgaben 8 bis 13')
  await expectCleanPage(page, 'Seite von Mathe')
  expect(errors).toEqual([])
})

test('Seite eines Gebiets: Themen, kommende blass mit „bis dahin in …“, Klausuraufgaben; zurück über das Gebiet', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/fach/mathe')
  await page.getByRole('link', { name: /^Algebra/ }).click()
  await expect(page).toHaveURL(/#\/gebiet\/grundlagen$/)
  await expect(page.getByRole('heading', { name: 'Algebra', level: 1 })).toBeVisible()
  const topics = page.getByRole('region', { name: 'Themen' }).getByRole('listitem')
  await expect(topics).toHaveCount(7)
  await expect(topics.nth(0).getByRole('link')).toHaveAttribute('href', '#/thema/brueche')
  await expect(topics.nth(0)).toContainText(/5 Stufen · \d+ Bausteine/)
  await expect(topics.nth(1).getByRole('link')).toHaveAttribute('href', '#/thema/potenzen-wurzeln')
  await expect(topics.nth(2).getByRole('link')).toHaveAttribute('href', '#/thema/logarithmen')
  await expect(topics.nth(3)).toContainText('Termumformungen')
  await expect(topics.nth(3)).toContainText('Partialbrüche bis dahin in Bruchrechnung, Stufe 5')
  await expect(topics.nth(3)).toContainText('kommt noch')
  await expect(topics.nth(3).getByRole('link')).toHaveCount(0)
  await expect(topics.nth(4).getByRole('link')).toHaveAttribute('href', '#/thema/umstellen')
  // Algebra hat keine eigene Klausuraufgabe
  const exam = page.getByRole('region', { name: 'Klausuraufgaben' })
  await expect(exam).toContainText('Algebra hat keine eigene Klausuraufgabe')
  await expect(exam.getByRole('link')).toHaveCount(0)
  await expectCleanPage(page, 'Gebiet Algebra')

  // Thema → zurück zum Gebiet → zurück zum Fach
  await topics.nth(4).getByRole('link').click()
  await expect(page.getByRole('heading', { name: 'Gleichungen', level: 1 })).toBeVisible()
  await page.getByRole('main').getByRole('link', { name: 'Algebra', exact: true }).click()
  await expect(page).toHaveURL(/#\/gebiet\/grundlagen$/)
  await page.getByRole('main').getByRole('link', { name: 'Mathematik MB1', exact: true }).click()
  await expect(page).toHaveURL(/#\/fach\/mathe$/)

  // Funktionen: drei Klausuraufgaben mit Punkten und wie oft sie in den Klausuren kamen
  await page.getByRole('link', { name: /^Funktionen/ }).click()
  await expect(page.getByRole('heading', { name: 'Funktionen', level: 1 })).toBeVisible()
  const tasks = page.getByRole('region', { name: 'Klausuraufgaben aus diesem Gebiet' }).getByRole('link')
  await expect(tasks).toHaveCount(3)
  await expect(tasks.nth(0)).toContainText('Klausuraufgabe 1 üben')
  await expect(tasks.nth(0)).toContainText('Gebrochen-rationale Funktion untersuchen')
  await expect(tasks.nth(0)).toContainText('8 bis 12 Punkte · in 16 von 16 Klausuren')
  await expectCleanPage(page, 'Gebiet Funktionen')
  await tasks.nth(1).click()
  await expect(page).toHaveURL(/#\/klausur\/mathe\/aufgabe\/2$/)

  // Gebiet „Grenzwerte und Stetigkeit“ mit zwei Themen (seit M14 Schritt 3) und Klausuraufgabe 7
  await page.goto('./#/gebiet/grenzwerte-stetigkeit')
  await expect(page.getByRole('heading', { name: 'Grenzwerte und Stetigkeit', level: 1 })).toBeVisible()
  const limitTopics = page.getByRole('region', { name: 'Themen' }).getByRole('link')
  await expect(limitTopics).toHaveCount(2)
  await expect(limitTopics.nth(0)).toHaveAttribute('href', '#/thema/grenzwerte')
  await expect(limitTopics.nth(1)).toHaveAttribute('href', '#/thema/einseitig')
  await expect(page.getByRole('region', { name: 'Klausuraufgaben aus diesem Gebiet' }).getByRole('link')).toHaveAttribute('href', '#/klausur/mathe/aufgabe/7')
  await expectCleanPage(page, 'Gebiet Grenzwerte und Stetigkeit')
  // kommende Gebiete haben keine eigene Seite
  await page.goto('./#/gebiet/mathe-grundlagen')
  await expect(page.getByRole('heading', { level: 2, name: 'Fächer' })).toBeVisible()
  expect(errors).toEqual([])
})

// M14 Schritt 2: „Matrizen und Gleichungssysteme“ ist geteilt in Matrizen, Determinanten und Lineare Gleichungssysteme
test('Lineare Algebra: fünf Themen, neue Themen übernehmen die Stufe, alte Adressen führen zum neuen Thema', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/gebiet/lineare-algebra')
  const topics = page.getByRole('region', { name: 'Themen' }).getByRole('listitem')
  await expect(topics).toHaveCount(5)
  const hrefs = ['#/thema/vektoren', '#/thema/geraden', '#/thema/matrizen', '#/thema/determinanten', '#/thema/gleichungssysteme']
  for (const [i, href] of hrefs.entries()) await expect(topics.nth(i).getByRole('link')).toHaveAttribute('href', href)
  await expect(topics.nth(0)).toContainText('Vektorrechnung')
  await expect(topics.nth(4)).toContainText('Lineare Gleichungssysteme')
  await expect(topics.nth(4)).toContainText(/5 Stufen · 4 Bausteine/)
  await expect(page.getByRole('region', { name: 'Themen' })).not.toContainText('kommt noch')
  await expectCleanPage(page, 'Gebiet Lineare Algebra')

  // Stufe 4 in Matrizen: Determinanten übernimmt sie, bis man dort selbst eine wählt
  await topics.nth(2).getByRole('link').click()
  await expect(page.getByRole('heading', { name: 'Matrizen', level: 1 })).toBeVisible()
  await page.getByRole('radio', { name: /^Stufe 4/ }).locator('..').click()
  await expect(page.getByRole('radio', { name: /^Stufe 4/ })).toBeChecked()
  await page.goto('./#/thema/determinanten')
  await expect(page.getByRole('heading', { name: 'Determinanten', level: 1 })).toBeVisible()
  await expect(page.getByRole('radio', { name: /^Stufe 4/ })).toBeChecked()
  await expect(page.getByRole('checkbox', { name: 'Determinanten', exact: true })).toBeChecked()
  await expect(page.getByRole('checkbox')).toHaveCount(1)
  await expect(page.getByRole('link', { name: 'Stufe 4 geführt üben · 1 Baustein', exact: true })).toHaveAttribute('href', '#/ueben/determinanten/4')
  await page.getByRole('radio', { name: /^Stufe 2/ }).locator('..').click()
  await expectCleanPage(page, 'Thema Determinanten')
  await page.goto('./#/thema/matrizen')
  await expect(page.getByRole('radio', { name: /^Stufe 4/ })).toBeChecked()

  // Lineare Gleichungssysteme: vier Bausteine; zurück führt zum Gebiet
  await page.goto('./#/thema/gleichungssysteme')
  await expect(page.getByRole('heading', { name: 'Lineare Gleichungssysteme', level: 1 })).toBeVisible()
  for (const name of ['Gauß-Verfahren', 'Einsetzen, Gleichsetzen, Addieren', 'Cramersche Regel', 'Gleichungssysteme mit Parameter'])
    await expect(page.getByRole('checkbox', { name, exact: true })).toBeChecked()
  await expectCleanPage(page, 'Thema Lineare Gleichungssysteme')
  await page.getByRole('main').getByRole('link', { name: 'Lineare Algebra und analytische Geometrie', exact: true }).click()
  await expect(page).toHaveURL(/#\/gebiet\/lineare-algebra$/)

  // alte Adresse einer Determinanten-Aufgabe: dieselbe Aufgabe, X führt zum Thema Determinanten
  await page.goto('./#/ueben/matrizen/determinante.1-2')
  await expect(page.locator('#question')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Aufgabe beenden' })).toHaveAttribute('href', '#/thema/determinanten')
  await page.goto('./#/frei/matrizen/gauss.1-1')
  await expect(page.getByRole('link', { name: 'Aufgabe beenden' })).toHaveAttribute('href', '#/thema/gleichungssysteme')
  expect(errors).toEqual([])
})

// M14 Schritt 3: „Grenzwerte“ und „Funktion untersuchen“ sind geteilt; Klausuraufgabe 7 übt zwei Themen gemischt (Mathe hat noch keine
// Kachel „Themen mischen“)
test('Grenzwerte und Kurven: alte Adressen führen zum neuen Thema, Klausuraufgabe 7 mischt zwei Themen', async ({ page }) => {
  const errors = collectErrors(page)
  // alte Adressen: dieselbe Aufgabe, X führt zum Thema, in dem der Baustein jetzt steht
  for (const [old, topic] of [
    ['ueben/grenzwerte/hospital.1-11', 'hospital'],
    ['ueben/grenzwerte/einseitig.1-1', 'einseitig'],
    ['ueben/untersuchen/luecken.1-2', 'rationale-funktionen'],
    ['ueben/untersuchen/tangenten.1-1', 'tangenten'],
    ['ueben/untersuchen/diskussion.1-2', 'untersuchen'],
  ] as const) {
    await page.goto(`./#/${old}`)
    await expect(page.locator('#question')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Aufgabe beenden' })).toHaveAttribute('href', `#/thema/${topic}`)
  }

  // keine Kachel „Themen mischen“ auf der Seite von Mathe
  await page.goto('./#/fach/mathe')
  await expect(page.getByRole('region', { name: 'Üben' })).toBeVisible()
  await expect(page.locator('a[href="#/mischen/mathe"]')).toHaveCount(0)

  // Klausuraufgabe 7: „Bausteine üben“ kreuzt beide Themen auf Stufe 4 an
  await page.goto('./#/klausur/mathe')
  const row = page.getByRole('listitem', { name: 'Klausuraufgabe 7', exact: true })
  await row.getByRole('link', { name: 'Bausteine üben' }).click()
  await expect(page).toHaveURL(/#\/mischen\/mathe$/)
  await expect(page.getByText('Aufgaben aus Grenzwerte von Funktionen und Regel von L’Hospital')).toBeVisible()
  await expect(page.getByRole('radio', { name: /^Stufe 4/ })).toBeChecked()
  await expectCleanPage(page, 'Mischen für Klausuraufgabe 7')
  await page.getByRole('link', { name: 'Stufe 4 gemischt üben' }).click()
  await expect(page).toHaveURL(/#\/ueben\/(grenzwerte\/kuerzen|hospital\/(hospital|umformen))\.4-\d+\?mischen=mathe$/)
  await expect(page.getByText(/^Themen mischen · (Grenzwerte von Funktionen|Regel von L’Hospital)$/)).toBeVisible()
  await expect(page.getByRole('link', { name: 'Aufgabe beenden' })).toHaveAttribute('href', '#/mischen/mathe')
  await expectCleanPage(page, 'gemischte Aufgabe')
  expect(errors).toEqual([])
})

// M14 Schritt 4: „Funktionen“ ist geteilt in Grundbegriffe, Umkehrfunktionen, Exponential- und Logarithmusfunktionen und
// Trigonometrische, Arkus- und Hyperbelfunktionen; Klausuraufgabe 2 übt zwei Themen gemischt
test('Funktionen: fünf Themen, alte Adressen führen zum neuen Thema, Stufe übernommen, Klausuraufgabe 2 mischt zwei Themen', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/gebiet/funktionen-graphen')
  const topics = page.getByRole('region', { name: 'Themen' }).getByRole('listitem')
  await expect(topics).toHaveCount(5)
  const hrefs = ['#/thema/grundbegriffe', '#/thema/funktionen', '#/thema/rationale-funktionen', '#/thema/exp-log', '#/thema/trig-funktionen']
  for (const [i, href] of hrefs.entries()) await expect(topics.nth(i).getByRole('link')).toHaveAttribute('href', href)
  await expect(topics.nth(1)).toContainText('Umkehrfunktionen')
  await expect(topics.nth(4)).toContainText(/5 Stufen · 2 Bausteine/)
  await expect(page.getByRole('region', { name: 'Themen' })).not.toContainText('kommt noch')
  await expectCleanPage(page, 'Gebiet Funktionen')

  // alte Adressen: dieselbe Aufgabe, X führt zum Thema, in dem der Baustein jetzt steht
  for (const [old, topic] of [
    ['ueben/funktionen/ablesen.1-3', 'trig-funktionen'],
    ['ueben/funktionen/arkustangens.3-1', 'trig-funktionen'],
    ['ueben/funktionen/exponential.2-1', 'exp-log'],
    ['ueben/funktionen/bereiche.1-1', 'funktionen'],
    ['ueben/funktionen/umkehr.1-1', 'funktionen'],
  ] as const) {
    await page.goto(`./#/${old}`)
    await expect(page.locator('#question')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Aufgabe beenden' })).toHaveAttribute('href', `#/thema/${topic}`)
  }

  // Stufe 4 in Umkehrfunktionen (bisher die Tätigkeit „Funktionen“): die neuen Themen übernehmen sie
  await page.goto('./#/thema/funktionen')
  await page.getByRole('radio', { name: /^Stufe 4/ }).locator('..').click()
  await expect(page.getByRole('radio', { name: /^Stufe 4/ })).toBeChecked()
  for (const [id, title] of [
    ['grundbegriffe', 'Grundbegriffe'],
    ['exp-log', 'Exponential- und Logarithmusfunktionen'],
    ['trig-funktionen', 'Trigonometrische, Arkus- und Hyperbelfunktionen'],
  ] as const) {
    await page.goto(`./#/thema/${id}`)
    await expect(page.getByRole('heading', { name: title, level: 1 })).toBeVisible()
    await expect(page.getByRole('radio', { name: /^Stufe 4/ })).toBeChecked()
    await expectCleanPage(page, `Thema ${title}`)
  }
  // Arkustangens erst ab Stufe 3
  await page.getByRole('radio', { name: /^Stufe 2/ }).locator('..').click()
  await expect(page.getByText(/^Arkustangens ablesen.*· erst ab Stufe 3$/)).toBeVisible()

  // Klausuraufgabe 2: „Bausteine üben“ kreuzt beide Themen auf Stufe 4 an
  await page.goto('./#/klausur/mathe')
  const row = page.getByRole('listitem', { name: 'Klausuraufgabe 2', exact: true })
  await row.getByRole('link', { name: 'Bausteine üben' }).click()
  await expect(page).toHaveURL(/#\/mischen\/mathe$/)
  await expect(page.getByText(/^Aufgaben aus .*Exponential- und Logarithmusfunktionen/)).toBeVisible()
  await expect(page.getByText(/^Aufgaben aus .*Trigonometrische, Arkus- und Hyperbelfunktionen/)).toBeVisible()
  await expect(page.getByRole('radio', { name: /^Stufe 4/ })).toBeChecked()
  await expectCleanPage(page, 'Mischen für Klausuraufgabe 2')
  await page.getByRole('link', { name: 'Stufe 4 gemischt üben' }).click()
  await expect(page).toHaveURL(/#\/ueben\/(trig-funktionen\/(ablesen|arkustangens)|exp-log\/exponential)\.4-\d+\?mischen=mathe$/)
  await expect(page.getByTestId('function-graph').first()).toBeVisible()
  await expect(page.getByRole('link', { name: 'Aufgabe beenden' })).toHaveAttribute('href', '#/mischen/mathe')
  await expectCleanPage(page, 'gemischte Aufgabe Graph ablesen')
  expect(errors).toEqual([])
})

// M14 Schritt 5a: „Terme umformen“ geteilt in Bruchrechnung, Potenzen und Wurzeln, Logarithmen; Brüche mit Wurzeln bzw. mit e und ln
// gehören zu den beiden neuen Themen, die Bruchrechnung (bei den Logarithmen auch Potenzen und Wurzeln) darin ist Handwerkszeug
test('Algebra: Terme umformen geteilt, Handwerkszeug, alte Adressen, Stufe übernommen, gezielt üben von der Lernkarte', async ({ page }) => {
  test.setTimeout(90_000)
  const errors = collectErrors(page)
  // alte Adressen: dieselbe Aufgabe, X führt zum Thema, in dem der Baustein jetzt steht
  for (const [old, topic] of [
    ['ueben/brueche/potenzgesetze.2-17', 'potenzen-wurzeln'],
    ['ueben/brueche/wurzelgesetze.3-5', 'potenzen-wurzeln'],
    ['ueben/brueche/logarithmengesetze.1-9', 'logarithmen'],
  ] as const) {
    await page.goto(`./#/${old}`)
    await expect(page.locator('#question')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Aufgabe beenden' })).toHaveAttribute('href', `#/thema/${topic}`)
  }

  // Stufe 3 in Bruchrechnung (bisher „Terme umformen“): die neuen Themen übernehmen sie
  await page.goto('./#/thema/brueche')
  await page.getByRole('radio', { name: /^Stufe 3/ }).locator('..').click()
  await expect(page.getByRole('radio', { name: /^Stufe 3/ })).toBeChecked()
  await page.goto('./#/thema/potenzen-wurzeln')
  await expect(page.getByRole('heading', { name: 'Potenzen und Wurzeln', level: 1 })).toBeVisible()
  await expect(page.getByRole('radio', { name: /^Stufe 3/ })).toBeChecked()
  const blocks = page.getByRole('region', { name: 'Was soll drankommen?' })
  await expect(blocks.getByRole('heading', { level: 3 })).toHaveText(['Gesetze', 'Brüche'])
  await expect(page.locator('#blocks-hint')).toHaveText(
    'Eine Aufgabe kommt nur dran, wenn alle ihre Bausteine angekreuzt sind; Bausteine aus „Bruchrechnung“ können als Handwerkszeug dazukommen. Deine Auswahl gilt für alle Stufen.',
  )
  await expect(page.getByText(/^Brüche mit Wurzeln.*· erst ab Stufe 5$/)).toBeVisible()
  await expectCleanPage(page, 'Thema Potenzen und Wurzeln')

  // Logarithmen: nur Brüche mit e und ln, ab Stufe 4; Ausklammern und Doppelbrüche kommen als Handwerkszeug mit
  await page.goto('./#/thema/logarithmen')
  await expect(page.getByRole('heading', { name: 'Logarithmen', level: 1 })).toBeVisible()
  await expect(page.getByRole('radio', { name: /^Stufe 3/ })).toBeChecked()
  await page.getByText('Auswahl-Antworten').click()
  await page.getByRole('radio', { name: /^Stufe 4/ }).locator('..').click()
  await blocks.getByRole('button', { name: 'Nur Brüche mit e und ln' }).click()
  const start = page.getByRole('link', { name: /geführt üben ·/ })
  await expect(start).toHaveText('Stufe 4 geführt üben · 1 Baustein')
  await expect(page.getByTestId('example').locator('.katex').first()).toBeVisible()
  await expectCleanPage(page, 'Thema Logarithmen')
  const source = courseById(LOGARITHMS)!.course.source!
  for (let i = 0; i < 3; i++) {
    await page.goto('./#/thema/logarithmen')
    await start.click()
    await expect(page).toHaveURL(/#\/ueben\/logarithmen\/4-\d+$/)
    const ref = parseTaskNumber(/(\d-\d+)$/.exec(page.url())![1])!
    const found = fractionTaskBlocks(generateFractionTask({ level: 4, seed: ref.seed }))
    expect(fitsSource(source, found, new Set(['expln'])), page.url()).toBe(true)
    await expect(page.locator('#question')).toBeVisible()
  }
  await expectCleanPage(page, 'Aufgabe Logarithmen')

  // Lernkarte im gemeinsamen Ordner „Terme umformen“: „Gezielt üben“ führt zum Thema des Fehlers
  await page.goto('./#/karten/brueche/pot-klammer')
  const focus = page.getByRole('link', { name: 'Gezielt üben' }).first()
  await expect(focus).toHaveAttribute('href', /^#\/ueben\/potenzen-wurzeln\/3\?fokus=pot-/)
  await focus.click()
  await expect(page).toHaveURL(/#\/ueben\/potenzen-wurzeln\/potenzgesetze\.\d-\d+\?fokus=pot-/)
  await expect(page.getByText(/^Gezielt üben:/)).toBeVisible()
  expect(errors).toEqual([])
})
