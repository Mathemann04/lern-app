import { type Page, expect, test } from '@playwright/test'

const menu = (page: Page) => page.getByRole('navigation', { name: 'Hauptmenü' })
const isPhone = () => test.info().project.name === 'handy'

test('Hauptmenü: Start, Werkzeuge, Lernkarten, Fortschritt, Einstellungen, der aktuelle Bereich ist markiert', async ({ page }) => {
  await page.goto('./')
  await expect(menu(page).getByRole('link')).toHaveText(['Start', 'Werkzeuge', 'Lernkarten', 'Fortschritt', 'Einstellungen'])
  await expect(menu(page).getByRole('link', { name: 'Start' })).toHaveAttribute('aria-current', 'page')

  const box = (await menu(page).boundingBox())!
  const viewport = page.viewportSize()!
  if (isPhone()) {
    // Am Handy als Leiste unten
    expect(box.y + box.height).toBeCloseTo(viewport.height, 0)
    // Keine Beschriftung ist abgeschnitten oder ragt in die nächste, auch auf schmalen Handys (360 px)
    await page.setViewportSize({ width: 360, height: 740 })
    for (const link of await menu(page).getByRole('link').all()) expect(await link.evaluate((el) => el.scrollWidth - el.clientWidth), (await link.textContent())!).toBeLessThanOrEqual(0)
    await page.setViewportSize(viewport)
  } else {
    // Am Laptop oben im Kopf
    expect(box.y).toBeLessThan(100)
  }

  await menu(page).getByRole('link', { name: 'Fortschritt' }).click()
  await expect(page.getByRole('heading', { name: 'Dein Fortschritt' })).toBeVisible()
  await expect(menu(page).getByRole('link', { name: 'Fortschritt' })).toHaveAttribute('aria-current', 'page')
  await menu(page).getByRole('link', { name: 'Einstellungen' }).click()
  await expect(page).toHaveURL(/#\/einstellungen$/)
  await menu(page).getByRole('link', { name: 'Lernkarten' }).click()
  await page.getByRole('link', { name: /^Ableiten/ }).click()
  await page.getByRole('link', { name: /^Potenzregel/ }).click()
  // Auch auf einer einzelnen Karte bleibt „Lernkarten" markiert
  await expect(menu(page).getByRole('link', { name: 'Lernkarten' })).toHaveAttribute('aria-current', 'page')
  await menu(page).getByRole('link', { name: 'Start' }).click()
  await expect(page.getByRole('link', { name: /^Mathematik MB1/ })).toBeVisible()
  // Auch auf der Seite eines Fachs ist „Start" markiert
  await page.getByRole('link', { name: /^Mathematik MB1/ }).click()
  await expect(menu(page).getByRole('link', { name: 'Start' })).toHaveAttribute('aria-current', 'page')
  if (!isPhone()) {
    // Am Laptop steht oben nur das Menü, rechts: kein Logo, kein „Rechenweg"
    await expect(page.getByRole('banner').getByRole('link')).toHaveText(['Start', 'Werkzeuge', 'Lernkarten', 'Fortschritt', 'Einstellungen'])
  }
})

test('Die Leiste verdeckt nichts und ist in Aufgaben ausgeblendet', async ({ page }) => {
  await page.goto('./')
  // Erst mit der richtigen Schrift messen: Bis sie geladen ist, brechen Texte anders um, und die Seite wächst danach noch
  await expect(page.getByTestId('offline-status')).toBeVisible()
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
  // Ganz nach unten: Das Ende der Seite steht über der Leiste
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  const footer = (await page.getByTestId('offline-status').boundingBox())!
  const bar = (await menu(page).boundingBox())!
  if (isPhone()) expect(footer.y + footer.height).toBeLessThanOrEqual(bar.y)

  await page.goto('./#/ueben/1-1')
  await expect(page.locator('#question')).toBeVisible()
  await expect(menu(page)).toHaveCount(0)
  await page.getByRole('link', { name: 'Aufgabe beenden' }).click()
  await expect(menu(page)).toBeVisible()
})

test('Unterseiten haben einen Zurück-Knopf', async ({ page }) => {
  await page.goto('./#/galerie')
  await page.getByRole('main').getByRole('link', { name: 'Einstellungen', exact: true }).click()
  await expect(page).toHaveURL(/#\/einstellungen$/)
  // Themen in Mathe führen seit M14 Schritt 1 zu ihrem Gebiet, Gebiete zur Seite des Fachs
  await page.goto('./#/thema/ableiten')
  await page.getByRole('main').getByRole('link', { name: 'Differentialrechnung', exact: true }).click()
  await expect(page).toHaveURL(/#\/gebiet\/differentialrechnung$/)
  await page.goto('./#/thema/umstellen')
  await page.getByRole('main').getByRole('link', { name: 'Algebra', exact: true }).click()
  await expect(page).toHaveURL(/#\/gebiet\/grundlagen$/)
  await page.goto('./#/thema/grenzwerte')
  await page.getByRole('main').getByRole('link', { name: 'Grenzwerte und Stetigkeit', exact: true }).click()
  await expect(page).toHaveURL(/#\/gebiet\/grenzwerte-stetigkeit$/)
  await page.goto('./#/gebiet/differentialrechnung')
  await page.getByRole('main').getByRole('link', { name: 'Mathematik MB1', exact: true }).click()
  await expect(page).toHaveURL(/#\/fach\/mathe$/)
  await page.getByRole('main').getByRole('link', { name: 'Start', exact: true }).click()
  await expect(page).toHaveURL(/#\/$/)
  // Mischung und Klausur-Überblick führen zur Seite ihres Fachs zurück
  await page.goto('./#/mischen/chemie')
  await page.getByRole('main').getByRole('link', { name: 'Chemie 1', exact: true }).click()
  await expect(page).toHaveURL(/#\/fach\/chemie$/)
  await page.goto('./#/klausur/chemie')
  await page.getByRole('main').getByRole('link', { name: 'Chemie 1', exact: true }).click()
  await expect(page).toHaveURL(/#\/fach\/chemie$/)
  await page.goto('./#/karten/ableitungen/quotient')
  await page.getByRole('link', { name: 'Ableiten', exact: true }).click()
  await expect(page).toHaveURL(/#\/karten\/ableitungen$/)
  await page.getByRole('link', { name: 'Lernkarten', exact: true }).first().click()
  await expect(page).toHaveURL(/#\/karten$/)
})
