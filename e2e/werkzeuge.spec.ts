import { type Page, expect, test } from '@playwright/test'

// Werkzeuge (docs/simulatoren/STAND.md): Übersicht, Fächer und die 13 Simulatoren aus public/simulatoren/

// Die Bilder brauchen WebGL 2; ohne Grafikkarte rechnet der Prozessor
test.use({ launchOptions: { args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] } })

const SIMULATORS = ['zugversuch', 'haerte', 'kerbschlag', 'woehler', 'eisen-kohlenstoff', 'haerten', 'anlassen', 'bezeichnungen', 'bindung', 'kristall', 'diffusion', 'saeuren', 'gleichgewicht']

const menu = (page: Page) => page.getByRole('navigation', { name: 'Hauptmenü' })
const simulator = (page: Page) => page.frameLocator('iframe')

test('Werkzeuge: Übersicht mit allen Fächern, Simulator öffnen und zurück', async ({ page }) => {
  await page.goto('./')
  await menu(page).getByRole('link', { name: 'Werkzeuge' }).click()
  await expect(page.getByRole('heading', { name: 'Werkzeuge', level: 1 })).toBeVisible()
  await expect(menu(page).getByRole('link', { name: 'Werkzeuge' })).toHaveAttribute('aria-current', 'page')
  // Fächer ohne Werkzeuge blass und ohne Link
  await expect(page.getByRole('main').getByRole('link')).toHaveText([/^Technische Mechanik 1/, /^Werkstoffkunde11 Simulatoren/, /^Chemie 12 Simulatoren/])
  await expect(page.getByTestId('tools-soon')).toHaveText([/^Mathematik MB1kommt noch: Graphen/, /^Physik 1kommt noch$/, /^Konstruktion 1kommt noch: /])

  await page.getByRole('link', { name: /^Werkstoffkunde/ }).click()
  await expect(page.getByRole('heading', { level: 2 })).toHaveText(['Werkstoffprüfung', 'Stahl und Wärmebehandlung', 'Atome und Kristalle'])
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(11)
  await page.getByRole('link', { name: /^Härteprüfung/ }).click()
  await expect(simulator(page).getByRole('heading', { level: 1 })).toBeVisible()
  // Im Simulator kein Hauptmenü, oben der Weg zurück
  await expect(menu(page)).toHaveCount(0)
  await page.getByRole('link', { name: 'Werkstoffkunde' }).click()
  await expect(page).toHaveURL(/#\/werkzeuge\/werkstoffkunde$/)
  await expect(menu(page)).toBeVisible()
})

test('Spielwiese der Mechanik: von den Werkzeugen aus führt „zurück“ dorthin', async ({ page }) => {
  await page.goto('./#/werkzeuge/mechanik')
  await page.getByRole('link', { name: /^Last verschieben/ }).click()
  await expect(page.getByRole('heading', { name: 'Spielwiese: Last verschieben' })).toBeVisible()
  await expect(menu(page).getByRole('link', { name: 'Werkzeuge' })).toHaveAttribute('aria-current', 'page')
  await page.getByRole('link', { name: 'Technische Mechanik 1' }).click()
  await expect(page).toHaveURL(/#\/werkzeuge\/mechanik$/)
})

test('„Im Simulator ausprobieren“ auf den passenden Themen, zurück zum Thema', async ({ page }) => {
  for (const [topic, title, name] of [
    ['wk-zugversuch', 'Zugversuch', 'Zugversuch'],
    ['chem-mwg', 'Chemisches Gleichgewicht', 'Chemisches Gleichgewicht'],
  ]) {
    await page.goto(`./#/thema/${topic}`)
    await page.getByRole('link', { name: new RegExp(`^Im Simulator ausprobieren ?${name}`) }).click()
    await expect(simulator(page).getByRole('heading', { level: 1 })).toBeVisible()
    await page.getByRole('link', { name: title }).click()
    await expect(page).toHaveURL(new RegExp(`#/thema/${topic}$`))
  }
  await page.goto('./#/thema/brueche')
  await expect(page.getByRole('heading', { name: 'Bruchrechnung' })).toBeVisible()
  await expect(page.getByRole('link', { name: /Im Simulator ausprobieren/ })).toHaveCount(0)
})

test('Alle Simulatoren: öffnen ohne Fehler, nichts ragt heraus, große Knöpfe, Start erst auf Knopfdruck', async ({ page }) => {
  test.slow()
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
  const foreign: string[] = []
  page.on('request', (request) => new URL(request.url()).hostname !== 'localhost' && /^http/.test(request.url()) && foreign.push(request.url()))
  for (const id of SIMULATORS) {
    await page.goto(`./#/werkzeug/${id}`)
    await expect(simulator(page).getByRole('heading', { level: 1 }), id).toBeVisible()
    const body = simulator(page).locator('body')
    expect(await body.evaluate(() => document.documentElement.scrollWidth - innerWidth), id).toBeLessThanOrEqual(0)
    // Grafik läuft (sonst steht statt des Bilds ein Hinweis)
    await expect(simulator(page).locator('.fail'), id).not.toBeVisible()
    const small = await body.evaluate(() =>
      [...document.querySelectorAll('button, summary')].filter((el) => el.getBoundingClientRect().height > 0 && el.getBoundingClientRect().height < 43.5).map((el) => el.textContent!.trim()),
    )
    expect(small, id).toEqual([])
    // Der große Knopf heißt nur „Anhalten“, wenn schon etwas läuft („Kristall unter Schub“ hat daneben immer einen: Er ruht bei 0 K)
    await expect(simulator(page).locator('button.primary').filter({ hasText: 'Anhalten' }), id).toHaveCount(0)
  }
  expect(errors).toEqual([])
  expect(foreign).toEqual([])
})

test('Simulatoren offline und im dunklen Design der App', async ({ page, context }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('./#/einstellungen')
  await expect(page.getByTestId('offline-status')).toHaveText('Offline nutzbar ✓', { timeout: 15_000 })
  await page.getByText('Dunkel', { exact: true }).click()
  await context.setOffline(true)
  await page.goto('./#/werkzeug/zugversuch')
  await page.reload()
  const body = simulator(page).locator('body')
  await expect(simulator(page).getByRole('heading', { level: 1 })).toBeVisible()
  // dunkel wie die App, obwohl das Gerät hell eingestellt ist; die Schrift kommt aus dem eigenen Ordner
  expect(await body.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(await page.locator('body').evaluate((el) => getComputedStyle(el).backgroundColor))
  await expect.poll(() => body.evaluate(() => document.fonts.check("16px 'Inter Variable'") && [...document.fonts].some((font) => font.status === 'loaded'))).toBe(true)
  await simulator(page).getByRole('button', { name: 'Ziehen', exact: true }).click()
  await expect(simulator(page).getByRole('button', { name: 'Anhalten' }).first()).toBeVisible()
  await context.setOffline(false)
})
