import { type Page, expect, test } from '@playwright/test'

function collectErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  page.on('pageerror', (error) => errors.push(error.message))
  return errors
}

async function expectCleanPage(page: Page, context: string) {
  // Rote Ersatzanzeige erscheint nur, wenn eine Formel nicht gesetzt werden konnte
  await expect(page.locator('code.text-red-700'), context).toHaveCount(0)
  // Nichts ragt seitlich über den Bildschirm hinaus
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(overflow, `${context}: ragt seitlich heraus`).toBeLessThanOrEqual(0)
}

test('Startseite: ohne Kopf und Begrüßung, „Los geht’s", Klausur-Karte, nur Fächer und „Demnächst"', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./')

  // kein Kopf mit Logo und keine Begrüßung mehr (M6)
  await expect(page.getByRole('link', { name: 'Rechenweg' })).toHaveCount(0)
  await expect(page.getByText('Schritt für Schritt selbst lösen')).toHaveCount(0)
  await expect(page.getByRole('heading', { level: 2 })).toHaveText(['Los geht’s', 'Chemie 1 · Klausur Teil 1', 'Fächer'])
  // nur die Fächer mit spielbaren Gebieten als Kacheln, keine Gebiete und kein „kommt bald"
  await expect(page.getByRole('link', { name: /^Mathematik MB1/ })).toHaveAttribute('href', '#/fach/mathe')
  await expect(page.getByRole('link', { name: /^Chemie 1/ })).toHaveAttribute('href', '#/fach/chemie')
  await expect(page.getByRole('link', { name: /^Differentialrechnung/ })).toHaveCount(0)
  await expect(page.getByText('kommt bald')).toHaveCount(0)
  // Technische Mechanik 1 als Kachel seit M11 Schritt 1a, Physik 1 seit M10 Schritt 1a
  await expect(page.getByRole('link', { name: /^Technische Mechanik 1/ })).toHaveAttribute('href', '#/fach/mechanik')
  await expect(page.getByRole('link', { name: /^Physik 1/ })).toHaveAttribute('href', '#/fach/physik')
  // Werkstoffkunde als Kachel seit M5 Schritt 1a; damit hat jedes Fach ein spielbares Gebiet, die Zeile „Demnächst“ fällt weg
  await expect(page.getByRole('link', { name: /^Werkstoffkunde/ })).toHaveAttribute('href', '#/fach/werkstoffkunde')
  // Konstruktion 1 seit M15 Schritt 1a
  await expect(page.getByRole('link', { name: /^Konstruktion 1/ })).toHaveAttribute('href', '#/fach/konstruktion')
  await expect(page.getByText(/^Demnächst/)).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Erste Aufgabe · geführt' })).toHaveAttribute('href', '#/ueben/ableiten/1')
  await expectCleanPage(page, 'Startseite')

  // Seite Chemie 1: Klausur-Karte, Gebiete, „Themen mischen", Kommendes in einer Zeile, Lernkarten
  await page.getByRole('link', { name: /^Chemie 1/ }).click()
  await expect(page).toHaveURL(/#\/fach\/chemie$/)
  await expect(page.getByRole('heading', { name: 'Chemie 1', level: 1 })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Klausur Teil 1' })).toBeVisible()
  await expect(page.getByRole('link', { name: /^Aufbau der Materie/ })).toHaveAttribute('href', '#/gebiet/chem-materie')
  await expect(page.getByRole('link', { name: /^Themen mischen/ })).toHaveAttribute('href', '#/mischen/chemie')
  await expect(page.getByText('Demnächst: Säuren und Basen, Redox und Elektrochemie')).toBeVisible()
  await expect(page.getByRole('link', { name: /^Säuren und Basen/ })).toHaveCount(0)
  await expect(page.getByRole('link', { name: /^Lernkarten/ }).first()).toBeVisible()
  await expectCleanPage(page, 'Chemie 1')

  // Seite Mathematik MB1 (seit M14 Schritt 1): die sieben Gebiete wie im Lehrbuch, kommende blass; Klausur-Karte, noch ohne Mischung
  await page.goto('./#/fach/mathe')
  await expect(page.getByRole('heading', { name: 'Mathematik MB1', level: 1 })).toBeVisible()
  await expect(page.getByRole('link', { name: /^Algebra/ })).toHaveAttribute('href', '#/gebiet/grundlagen')
  await expect(page.getByRole('link', { name: /^Differentialrechnung/ })).toHaveAttribute('href', '#/gebiet/differentialrechnung')
  await expect(page.getByRole('link', { name: /^Grundlagen/ })).toHaveCount(0)
  await expect(page.getByTestId('area-soon')).toHaveText([/^Grundlagen.*kommt noch$/, /^Integralrechnung.*kommt noch$/])
  await expect(page.getByRole('link', { name: /^Bruchrechnung/ })).toHaveCount(0)
  await expect(page.getByRole('region', { name: 'Klausur', exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: /^Themen mischen/ })).toHaveCount(0)
  await expect(page.getByText('Demnächst: Themen mischen')).toBeVisible()
  await expectCleanPage(page, 'Mathematik MB1')
  // Fächer, die es nicht gibt, haben keine Seite
  await page.goto('./#/fach/gibtsnicht')
  await expect(page.getByRole('heading', { level: 2, name: 'Fächer' })).toBeVisible()
  expect(errors).toEqual([])
})

test('Von der Startseite über Fach, Gebiet und Thema zur Aufgabe und zurück', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./')
  await page.getByRole('link', { name: /^Mathematik MB1/ }).click()
  await expect(page).toHaveURL(/#\/fach\/mathe$/)
  await expectCleanPage(page, 'Fach')

  // seit M14 Schritt 1 über das Gebiet
  await page.getByRole('link', { name: /^Differentialrechnung/ }).click()
  await expect(page).toHaveURL(/#\/gebiet\/differentialrechnung$/)
  await expectCleanPage(page, 'Gebiet')
  await page.getByRole('link', { name: /^Ableiten/ }).click()
  await expect(page).toHaveURL(/#\/thema\/ableiten$/)
  await expect(page.getByRole('heading', { name: 'Ableiten', level: 1 })).toBeVisible()
  // seit M13 Schritt 4a-1 eine Tätigkeit mit Bausteinen: Beispiel aus der Auswahl
  await expect(page.getByTestId('example').locator('.katex').first()).toBeVisible()
  await expectCleanPage(page, 'Thema')

  await page.getByRole('radio', { name: /^Stufe 3/ }).check({ force: true })
  await page.getByRole('link', { name: 'Stufe 3 geführt üben' }).click()
  await expect(page).toHaveURL(/#\/ueben\/ableiten\/[a-z]+\.3-\d+$/)
  // Die Nummer der Aufgabe steht klein ganz unten, nicht mehr über der Aufgabe
  await expect(page.getByText(/^Stufe 3 · /)).toBeVisible()
  const [, block, seed] = /([a-z]+)\.3-(\d+)$/.exec(page.url())!
  await expect(page.getByText(`Aufgabe ${block}.3-${seed}`, { exact: true })).toBeVisible()
  // Das X führt zurück zum Thema
  await page.getByRole('link', { name: 'Aufgabe beenden' }).click()
  await expect(page).toHaveURL(/#\/thema\/ableiten$/)

  // „Weitermachen" merkt sich Stufe und Art
  await page.goto('./')
  await expect(page.getByText(/Stufe 3: Kombiniert/)).toBeVisible()
  await page.getByRole('link', { name: 'Erste Aufgabe · geführt' }).click()
  await expect(page).toHaveURL(/#\/ueben\/ableiten\/[a-z]+\.3-\d+$/)
  expect(errors).toEqual([])
})

test('Gelöste Aufgaben: „Weitermachen" mit Fortschritt', async ({ page }) => {
  await page.addInitScript(() => {
    const attempts = [true, false, true].map((clean, i) => ({ level: 4, mode: 'free', clean, at: i }))
    const settings = { explanations: true, detail: 'detailed', derivativeLevel: 4, practiceMode: 'free' }
    localStorage.setItem('rechenweg', JSON.stringify({ version: 2, settings, progress: { attempts, errors: {}, suggestionDismissed: {} } }))
  })
  await page.goto('./')
  const card = page.getByRole('region', { name: 'Weitermachen' })
  await expect(card).toContainText('Stufe 4: Klausur')
  await expect(card).toContainText('3 gelöst · zuletzt 2 von 3 ohne Fehler')
  await expect(card.getByRole('link', { name: 'Weiter üben · frei' })).toHaveAttribute('href', '#/frei/ableiten/4')
  await card.getByRole('link', { name: 'Stufe oder Art ändern' }).click()
  await expect(page).toHaveURL(/#\/thema\/ableiten$/)
  await expect(page.getByRole('radio', { name: /^Stufe 4/ })).toBeChecked()
})

test('App funktioniert nach dem ersten Besuch auch offline', async ({ page, context }) => {
  await page.goto('./')
  await expect(page.getByTestId('offline-status')).toHaveText('Offline nutzbar ✓', { timeout: 15_000 })

  await context.setOffline(true)
  await page.reload()

  await expect(page.getByRole('link', { name: /^Mathematik MB1/ })).toBeVisible()
  await expect(page.getByTestId('offline-status')).toHaveText('Offline nutzbar ✓')
  await page.getByRole('link', { name: /^Mathematik MB1/ }).click()
  await page.getByRole('link', { name: /^Differentialrechnung/ }).click()
  await page.getByRole('link', { name: /^Ableiten/ }).click()
  await expect(page.locator('.katex').first()).toBeVisible()
  await page.getByRole('link', { name: 'Stufe 1 geführt üben' }).click()
  await expect(page.locator('#question')).toBeVisible()
  // Auch die Seiten, die erst bei Bedarf geladen werden, liegen schon auf dem Gerät
  await page.goto('./#/karten/ableitungen/product')
  await expect(page.getByRole('heading', { name: 'Produktregel', level: 1 })).toBeVisible()
  await page.goto('./#/fortschritt')
  await expect(page.getByRole('heading', { name: 'Dein Fortschritt' })).toBeVisible()
  await page.goto('./#/galerie')
  await expect(page.getByRole('heading', { name: 'Formel-Galerie' })).toBeVisible()
})
