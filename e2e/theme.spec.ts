import { expect, test } from '@playwright/test'

test('Dunkles Design: automatisch wie das Gerät oder fest gewählt', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('./')
  await expect(page.locator('html')).toHaveClass(/\bdark\b/)

  await page.goto('./#/einstellungen')
  await expect(page.getByRole('radio', { name: 'Automatisch' })).toBeChecked()
  await page.getByText('Hell', { exact: true }).click()
  await expect(page.locator('html')).not.toHaveClass(/\bdark\b/)
  // Die Wahl bleibt nach dem Neuladen (das Skript in index.html setzt sie vor dem ersten Bild)
  await page.reload()
  await expect(page.locator('html')).not.toHaveClass(/\bdark\b/)

  await page.emulateMedia({ colorScheme: 'light' })
  await page.getByText('Dunkel', { exact: true }).click()
  await expect(page.locator('html')).toHaveClass(/\bdark\b/)
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#09090b')
  // Auch die Mathe-Tastatur (MathLive) folgt der Wahl
  await expect(page.locator('body')).toHaveAttribute('theme', 'dark')
})

test('Dunkles Design: Eingabe im freien Modus ist lesbar', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('./#/frei/brueche/1-24')
  const field = page.locator('math-field[data-ready]')
  await expect(field).toBeVisible()
  // Wie auf manchen Handys: Die Schriftfarbe des Browsers für Eingabefelder bleibt schwarz
  await page.addStyleTag({ content: 'math-field { color-scheme: light; }' })
  await field.evaluate((el) => {
    ;(el as HTMLElement & { value: string }).value = '\\frac{19}{12}'
  })
  const colors = await field.evaluate((el) => ({
    text: getComputedStyle(el).color,
    page: getComputedStyle(document.body).color,
  }))
  expect(colors.text).toBe(colors.page)
})

test('Gebiete und Tätigkeiten zeigen sich in ihrer eigenen Farbe', async ({ page }) => {
  // Hintergrund des Übungsknopfs: Violett des Ableitens (eigene Farbe der Tätigkeit, M6)
  await page.goto('./#/thema/ableiten')
  const button = page.getByRole('link', { name: 'Stufe 1 geführt üben' })
  const violet = await button.evaluate((el) => getComputedStyle(el).backgroundColor)
  // In der Galerie: Ableiten violett wie auf seiner Seite, Bruchrechnung orange
  await page.goto('./#/galerie/ableiten')
  const newTasks = page.getByRole('button', { name: 'Neue Aufgaben' })
  expect(await newTasks.evaluate((el) => getComputedStyle(el).backgroundColor)).toEqual(violet)
  await page.goto('./#/galerie/brueche')
  await expect.poll(() => newTasks.evaluate((el) => getComputedStyle(el).backgroundColor)).not.toEqual(violet)
  await page.goto('./')
  // Fächer in ihrer Farbe: Mathematik blau, Chemie indigo
  await expect(page.getByRole('link', { name: /^Mathematik MB1/ })).toHaveAttribute('data-tone', 'blue')
  await expect(page.getByRole('link', { name: /^Chemie 1/ })).toHaveAttribute('data-tone', 'indigo')
  await expect(page.getByRole('region', { name: 'Los geht’s' })).toHaveAttribute('data-tone', 'violet')
  // Gebiete in ihrer Farbe (seit M14 Schritt 1), auf ihrer Seite die Themen in ihrer: Bruchrechnung, Potenzen und Wurzeln, Logarithmen
  // orange wie das Gebiet, Gleichungen blau, Ableiten violett
  await page.goto('./#/fach/mathe')
  await expect(page.getByRole('link', { name: /^Algebra/ })).toHaveAttribute('data-tone', 'orange')
  await expect(page.getByRole('link', { name: /^Grenzwerte und Stetigkeit/ })).toHaveAttribute('data-tone', 'sky')
  await page.goto('./#/gebiet/grundlagen')
  await expect(page.getByRole('link', { name: /^Bruchrechnung/ })).toHaveAttribute('data-tone', 'orange')
  await expect(page.getByRole('link', { name: /^Logarithmen/ })).toHaveAttribute('data-tone', 'orange')
  await expect(page.getByRole('link', { name: /^Gleichungen/ })).toHaveAttribute('data-tone', 'blue')
  await page.goto('./#/gebiet/differentialrechnung')
  await expect(page.getByRole('link', { name: /^Ableiten/ })).toHaveAttribute('data-tone', 'violet')
})
