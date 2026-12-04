import { type Page, expect, test } from '@playwright/test'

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
  // bis M14-5a heißt das erste Thema noch wie die Tätigkeit
  await expect(tiles.nth(1)).toContainText('Terme umformen · Potenzen und Wurzeln · Logarithmen')
  await expect(tiles.nth(1)).toContainText('2 von 7 Themen')
  await expect(tiles.nth(2)).toContainText('1 von 5 Themen · Klausuraufgaben 1 bis 3')
  await expect(tiles.nth(3).getByRole('link')).toHaveAttribute('href', '#/gebiet/grenzwerte-stetigkeit')
  await expect(tiles.nth(3)).toContainText('1 von 3 Themen · Klausuraufgabe 7')
  await expect(tiles.nth(4)).toContainText('2 von 4 Themen · Klausuraufgaben 4 bis 7')
  await expect(tiles.nth(5)).toContainText('Integralrechnung')
  await expect(tiles.nth(5)).toContainText('kommt noch')
  await expect(tiles.nth(6)).toContainText('Lineare Algebra und analytische Geometrie')
  await expect(tiles.nth(6)).toContainText('3 von 5 Themen · Klausuraufgaben 8 bis 13')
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
  await expect(topics.nth(1)).toContainText('Potenzen und Wurzeln')
  await expect(topics.nth(1)).toContainText('Bis dahin in Terme umformen')
  await expect(topics.nth(1)).toContainText('kommt noch')
  await expect(topics.nth(1).getByRole('link')).toHaveCount(0)
  await expect(topics.nth(4).getByRole('link')).toHaveAttribute('href', '#/thema/umstellen')
  // Algebra hat keine eigene Klausuraufgabe
  const exam = page.getByRole('region', { name: 'Klausuraufgaben' })
  await expect(exam).toContainText('Algebra hat keine eigene Klausuraufgabe')
  await expect(exam.getByRole('link')).toHaveCount(0)
  await expectCleanPage(page, 'Gebiet Algebra')

  // Thema → zurück zum Gebiet → zurück zum Fach
  await topics.nth(4).getByRole('link').click()
  await expect(page.getByRole('heading', { name: 'Gleichungen lösen', level: 1 })).toBeVisible()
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

  // neues Gebiet „Grenzwerte und Stetigkeit“ mit der Tätigkeit „Grenzwerte“ und Klausuraufgabe 7
  await page.goto('./#/gebiet/grenzwerte-stetigkeit')
  await expect(page.getByRole('heading', { name: 'Grenzwerte und Stetigkeit', level: 1 })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Themen' }).getByRole('link')).toHaveAttribute('href', '#/thema/grenzwerte')
  await expect(page.getByRole('region', { name: 'Klausuraufgaben aus diesem Gebiet' }).getByRole('link')).toHaveAttribute('href', '#/klausur/mathe/aufgabe/7')
  await expectCleanPage(page, 'Gebiet Grenzwerte und Stetigkeit')
  // kommende Gebiete haben keine eigene Seite
  await page.goto('./#/gebiet/mathe-grundlagen')
  await expect(page.getByRole('heading', { level: 2, name: 'Fächer' })).toBeVisible()
  expect(errors).toEqual([])
})
