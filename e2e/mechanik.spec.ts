import { type Locator, type Page, expect, test } from '@playwright/test'

// Technische Mechanik 1 (M11 Schritt 1a, 1b-1, 2a, 2b-1, 2b-2, 2c-1, 2c-2a, 2c-2b, 2c-3, 3b, 3c-1, 3c-2a, 3c-2b, 3c-3): Fach mit den Tätigkeiten „Freischneiden“ (frei: Pfeile setzen; Stufe 4 mit zwei Teilen und Gelenk, Stufe 5 mit drei Teilen, Walzen und Stehleiter) und „Lagerkräfte“, Seite der Tätigkeit mit sieben
// Bausteinen und Beispielbild, Aufgaben jedes Bausteins in den Stufen 1 bis 3 und in Stufe 4 (Winkel, Rahmen, schräge Lager,
// Seile) geführt lösen (mit Bild der Aufgabe und Freikörperbild am Schluss, dort „Typischen Fehler zeigen“, Schritt 1b-2b),
// Stufe 5 mit Buchstaben (allgemein, Grenzfall, Überlagern, frei als Term, Schritt 1b-2c), Lernkarten mit Bild und Rechenweg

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
const estimateFeedback = (page: Page) => page.getByTestId('estimate-feedback')

// „Typischen Fehler zeigen“ (Schritt 1b-2b): rote Lagerkräfte im Freikörperbild und die Erklärung darunter, wieder
// ausblendbar
async function showMistake(page: Page, context: string) {
  const result = page.getByRole('figure', { name: 'Freikörperbild mit den Lagerkräften' })
  const button = page.getByRole('button', { name: 'Typischen Fehler zeigen' })
  await expect(result.locator('[data-bad]')).toHaveCount(0)
  await button.click()
  await expect(page.getByRole('button', { name: 'Fehler ausblenden' })).toHaveAttribute('aria-pressed', 'true')
  await expect(result).toHaveAttribute('data-mistake', 'on')
  await expect(result.locator('[data-reaction][data-bad]').first()).toBeVisible()
  const caption = page.getByTestId('mistake-caption')
  await expect(caption).toContainText('Rot: Wer')
  await expect(caption.locator('.katex').first()).toBeVisible()
  await expectCleanPage(page, `${context}: Fehler gezeigt`)
  await page.getByRole('button', { name: 'Fehler ausblenden' }).click()
  await expect(caption).toHaveCount(0)
  await expect(result.locator('[data-bad]')).toHaveCount(0)
}

// den aktuellen Schritt lösen (ohne „Weiter“)
async function solveStep(page: Page) {
  if (await correctFeedback(page).isVisible()) return
  const count = await answers(page).count()
  for (let i = 0; i < count; i++) {
    const button = answers(page).nth(i)
    if (await button.isDisabled()) continue
    await button.click()
    await correctFeedback(page).or(wrongFeedback(page)).waitFor()
    if (await correctFeedback(page).isVisible()) return
  }
}

async function solveWholeTask(page: Page) {
  for (let step = 0; step < 30; step++) {
    if (await page.getByRole('heading', { name: 'Geschafft!' }).isVisible()) return
    await expect(page.locator('#question')).toBeVisible()
    const count = await answers(page).count()
    for (let i = 0; i < count; i++) {
      const button = answers(page).nth(i)
      if (await button.isDisabled()) continue
      await button.click()
      await correctFeedback(page).or(wrongFeedback(page)).or(estimateFeedback(page)).waitFor()
      if (await estimateFeedback(page).isVisible()) break
      if (await correctFeedback(page).isVisible()) break
    }
    await page.getByRole('button', { name: /^(Weiter|Ergebnis ansehen)$/ }).click()
  }
  await expect(page.getByRole('heading', { name: 'Geschafft!' })).toBeVisible()
}

test('Fach „Technische Mechanik 1“ mit der Tätigkeit „Lagerkräfte“, ihren Bausteinen und Beispielbild', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/fach/mechanik')
  await expect(page.getByRole('heading', { name: 'Technische Mechanik 1', level: 1 })).toBeVisible()
  await expect(page.getByText(/Fachwerke/)).toBeVisible()
  await page.getByRole('link', { name: /Lagerkräfte/ }).first().click()
  await expect(page.getByRole('heading', { name: 'Lagerkräfte', level: 1 })).toBeVisible()
  for (const name of ['Einzelkräfte', 'Einzelmomente', 'Streckenlasten', 'Einspannung', 'Schräges Loslager und Pendelstütze', 'Seile und Rollen', 'Winkel und Rahmen', 'Statische Bestimmtheit', 'Mehrteilig mit Gelenk', 'Ausnahmewinkel'])
    await expect(page.getByRole('checkbox', { name, exact: true })).toBeChecked()
  // Beispielbild mit Namen der Punkte und Lasten
  const example = page.getByTestId('statics').first()
  await expect(example).toBeVisible()
  await expect(example.locator('.katex').first()).toBeVisible()
  await expectCleanPage(page, 'Tätigkeit Lagerkräfte')
  // Stufen 1 bis 5 wählbar (Stufe 5 seit Schritt 1b-2c)
  const levels = page.getByRole('radio', { name: /^Stufe \d/ })
  await expect(levels).toHaveCount(5)
  for (const i of [0, 1, 2, 3, 4]) await expect(levels.nth(i)).toBeEnabled()
  // Stufe 4: Beispiel als ebenes Tragwerk
  await levels.nth(3).check({ force: true })
  await expect(page.getByTestId('example').locator('[data-kind="planar"] .katex').first()).toBeVisible()
  await expectCleanPage(page, 'Tätigkeit Lagerkräfte, Stufe 4')
  // Stufe 5: Beispiel mit Buchstaben, Maßkette in a bzw. l. Das Beispiel ist ausgelost, und „Statische Bestimmtheit“ hat keine Maße
  // (etwa jedes zehnte Beispiel, deshalb scheiterte der Test am 28.12.2026 beim Veröffentlichen): vorher abwählen
  await page.getByRole('checkbox', { name: 'Statische Bestimmtheit', exact: true }).uncheck({ force: true })
  await levels.nth(4).check({ force: true })
  await expect(page.getByTestId('example').locator('[data-kind="planar"] .katex').first()).toBeVisible()
  await expect(page.getByTestId('example').locator('[data-kind="planar"] tspan').first()).toHaveText(/^[al]$/)
  await expectCleanPage(page, 'Tätigkeit Lagerkräfte, Stufe 5')
  expect(errors).toEqual([])
})

for (const block of ['einzelkraft', 'einzelmoment', 'streckenlast', 'einspannung'])
  test(`Lagerkräfte, ${block}: Aufgaben der Stufen 1 bis 3 lassen sich lösen`, async ({ page }) => {
    test.setTimeout(90_000)
    const errors = collectErrors(page)
    for (const level of [1, 2, 3]) {
      await page.goto(`./#/ueben/tm-lager/${block}.${level}-${20 + level}`)
      // Bild der Aufgabe mit Namen, ohne Lagerkräfte
      await expect(page.getByTestId('statics')).toHaveCount(1)
      await expect(page.getByTestId('statics').locator('.katex').first()).toBeVisible()
      await expectCleanPage(page, `${block}.${level}`)
      await solveWholeTask(page)
      // Freikörperbild mit den Lagerkräften
      await expect(page.getByRole('figure', { name: 'Freikörperbild mit den Lagerkräften' })).toBeVisible()
      if (level >= 2) await expect(page.getByTestId('estimate-result')).toHaveCount(1)
      await expectCleanPage(page, `${block}.${level} fertig`)
      await showMistake(page, `${block}.${level}`)
    }
    expect(errors).toEqual([])
  })

// Stufe 4: je Baustein eine Aufgabe; Bild der Aufgabe mit Lager bzw. Seil und Freikörperbild mit den Lagerkräften
for (const [block, seed] of [
  ['schraeglager', 3],
  ['schraeglager', 1],
  ['seil', 1],
  ['seil', 2],
  ['rahmen', 4],
  ['einspannung', 1],
  ['einzelkraft', 3],
] as const)
  test(`Lagerkräfte Stufe 4, ${block}.4-${seed}: Aufgabe lässt sich lösen`, async ({ page }) => {
    test.setTimeout(90_000)
    const errors = collectErrors(page)
    await page.goto(`./#/ueben/tm-lager/${block}.4-${seed}`)
    const figure = page.locator('[data-testid="statics"][data-kind="planar"]')
    await expect(figure).toHaveCount(1)
    await expect(figure.locator('.katex').first()).toBeVisible()
    await expect(figure.locator('[data-support], [data-load="rope"]').first()).toBeVisible()
    await expectCleanPage(page, `${block}.4-${seed}`)
    await solveWholeTask(page)
    const result = page.getByRole('figure', { name: 'Freikörperbild mit den Lagerkräften' })
    await expect(result).toBeVisible()
    await expect(result.locator('[data-reaction]')).toHaveCount(3)
    await expectCleanPage(page, `${block}.4-${seed} fertig`)
    await showMistake(page, `${block}.4-${seed}`)
    expect(errors).toEqual([])
  })

// Stufe 5 (Schritt 1b-2c): mit Buchstaben, je Art eine Aufgabe; beim Überlagern zeigt jeder Lastfall sein eigenes Bild
for (const [id, kind] of [
  ['einzelkraft.5-2', 'allgemein'],
  ['streckenlast.5-6', 'grenzfall'],
  ['einzelmoment.5-7', 'ueberlagern'],
] as const)
  test(`Lagerkräfte Stufe 5, ${id} (${kind}): Aufgabe mit Buchstaben lässt sich lösen`, async ({ page }) => {
    test.setTimeout(90_000)
    const errors = collectErrors(page)
    await page.goto(`./#/ueben/tm-lager/${id}`)
    const figure = page.locator('[data-testid="statics"][data-kind="planar"]')
    await expect(figure.first().locator('.katex').first()).toBeVisible()
    // Maßkette mit Buchstaben
    await expect(figure.first().locator('tspan').first()).toHaveText(/^[al]$/)
    if (kind === 'ueberlagern') {
      // erst freischneiden (Schritt 2d-3), dann der erste Lastfall mit eigenem Bild
      await solveStep(page)
      await page.getByRole('button', { name: 'Weiter' }).click()
      await expect(page.getByText('Lastfall 1', { exact: true })).toBeVisible()
      await expect(figure).toHaveCount(2)
    }
    if (kind === 'allgemein') await expect(figure.first().locator('[data-slope="4:3"], [data-slope="3:4"]').first()).toBeVisible()
    await expectCleanPage(page, id)
    await solveWholeTask(page)
    const result = page.getByRole('figure', { name: 'Freikörperbild mit den Lagerkräften' })
    await expect(result).toBeVisible()
    await expect(result.locator('[data-reaction]')).toHaveCount(3)
    if (kind === 'grenzfall') await expect(page.getByText(/Im Grenzfall/)).toBeVisible()
    await expectCleanPage(page, `${id} fertig`)
    await showMistake(page, id)
    expect(errors).toEqual([])
  })

// Schritt 2d-3: ab Stufe 3 beginnen die Lagerkraft-Aufgaben mit dem Freischneiden (vier Freikörperbilder untereinander, ein
// falsches erklärt seinen Fehler), danach geht es mit dem Rechnen weiter
for (const id of ['streckenlast.3-23', 'seil.4-1', 'einzelkraft.5-2'])
  test(`Lagerkräfte ${id}: erst freischneiden, dann rechnen`, async ({ page }) => {
    const errors = collectErrors(page)
    await page.goto(`./#/ueben/tm-lager/${id}`)
    await expect(page.getByRole('heading', { name: 'Freischneiden' })).toBeVisible()
    await expect(page.locator('#question')).toContainText('Erst freischneiden, dann rechnen')
    await expect(answers(page)).toHaveCount(4)
    await expect(answers(page).first().getByTestId('statics-choice').locator('[data-reaction]').first()).toBeVisible()
    await expectCleanPage(page, `${id} Freischneiden`)
    const count = await answers(page).count()
    for (let i = 0; i < count; i++) {
      await answers(page).nth(i).click()
      await correctFeedback(page).or(wrongFeedback(page)).waitFor()
      if (await wrongFeedback(page).isVisible()) break
    }
    await expect(wrongFeedback(page)).toBeVisible()
    await expect(page.getByText(/einwertig|Festlager|Moment|entfernen|Lager|Kraft|Seil|Last/).first()).toBeVisible()
    await expectCleanPage(page, `${id} falsches Bild`)
    await solveStep(page)
    await expect(page.getByText(/Unbekannt/).first()).toBeVisible()
    await page.getByRole('button', { name: 'Weiter' }).click()
    await expect(page.getByRole('heading', { name: 'Freischneiden' })).toHaveCount(0)
    await expectCleanPage(page, `${id} nach dem Freischneiden`)
    expect(errors).toEqual([])
  })

test('falsche Gleichung zeigt „Warum ist das falsch?“ mit eigenem Text', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/ueben/tm-lager/einzelkraft.1-5')
  // Gleichung wählen: alle Antworten durchgehen, bis eine falsch ist
  await expect(page.locator('#question')).toBeVisible()
  const count = await answers(page).count()
  for (let i = 0; i < count; i++) {
    await answers(page).nth(i).click()
    await correctFeedback(page).or(wrongFeedback(page)).waitFor()
    if (await wrongFeedback(page).isVisible()) break
  }
  await expect(wrongFeedback(page)).toBeVisible()
  await expect(page.getByText(/Momentengleichung|Unbekannte|Gleichung/).first()).toBeVisible()
  expect(errors).toEqual([])
})

// Freischneiden (Schritt 2a): Tätigkeit mit drei Bausteinen, Stufen 1 und 2 mit Bildern als Antworten, „Warum ist das
// falsch?“ mit eigenem Text, am Schluss das Freikörperbild mit „Lager lösen“

test('Freischneiden: Tätigkeit mit vier Bausteinen, Beispielbild, alle fünf Stufen spielbar', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/fach/mechanik')
  await page.getByRole('link', { name: /Freischneiden/ }).click()
  await expect(page.getByRole('heading', { name: 'Freischneiden', level: 1 })).toBeVisible()
  for (const name of ['Lager', 'Seile, Rollen und Federn', 'Glatte Berührung', 'Gelenke und mehrere Teile'])
    await expect(page.getByRole('checkbox', { name, exact: true })).toBeChecked()
  const example = page.getByTestId('statics').first()
  await expect(example).toBeVisible()
  await expect(example.locator('.katex').first()).toBeVisible()
  const levels = page.getByRole('radio', { name: /^Stufe \d/ })
  await expect(levels).toHaveCount(5)
  for (const i of [0, 1, 2, 3, 4]) await expect(levels.nth(i)).toBeEnabled()
  // Stufe 4: Beispielbild mit Gelenk; Stufe 5 mit zwei Gelenken (Schritt 2c-2a), zwei Walzen oder einer Stehleiter mit Gelenk und
  // Seil (Schritt 2c-2b); seit Schritt 2d-2a in beiden auch ein echtes Ding aus mehreren Teilen (das Beispiel ist zufällig)
  await levels.nth(3).check({ force: true })
  const four = page.getByTestId('statics').first()
  await expect(async () => {
    const thing = (await four.getAttribute('data-thing')) !== null
    const hinges = await four.locator('[data-hinge]').count()
    expect(thing || hinges === 1, `${hinges} Gelenke`).toBe(true)
  }).toPass()
  await levels.nth(4).check({ force: true })
  const five = page.getByTestId('statics').first()
  await expect(async () => {
    const thing = (await five.getAttribute('data-thing')) !== null
    const [hinges, discs, ties] = await Promise.all(['[data-hinge]', '[data-disc]', '[data-tie]'].map((s) => five.locator(s).count()))
    expect(thing || hinges === 2 || discs === 2 || (hinges === 1 && ties === 1), `${hinges} Gelenke, ${discs} Walzen, ${ties} Seile`).toBe(true)
  }).toPass()
  await expectCleanPage(page, 'Tätigkeit Freischneiden')
  expect(errors).toEqual([])
})

// Stufe 4 (Schritt 2c-1): zwei Teile mit Gelenk. Ganzes Tragwerk (Bilder als Antworten), im Gelenk trennen (Bild der Frage mit
// den Kräften am einen Teil, Ausschnitte als Antworten), getrennte Teile, am Schluss das Bild der getrennten Teile mit „Lager
// lösen“

for (const seed of [2, 6, 13])
  test(`Freischneiden Stufe 4, gelenke.4-${seed}: ganzes Tragwerk, im Gelenk trennen, getrennte Teile`, async ({ page }) => {
    test.setTimeout(90_000)
    const errors = collectErrors(page)
    await page.goto(`./#/ueben/tm-frei/gelenke.4-${seed}`)
    await expect(page.locator('#question')).toHaveText('Welches Freikörperbild des ganzen Tragwerks ist richtig?')
    // Bild der Aufgabe mit dem Gelenk, die Antworten sind ganze Freikörperbilder (auch sie mit dem Gelenk)
    await expect(page.getByTestId('statics')).toHaveCount(1)
    await expect(page.getByTestId('statics').locator('[data-hinge]')).toHaveCount(1)
    await expect(answers(page)).toHaveCount(4)
    await expect(answers(page).first().getByTestId('statics-choice').locator('[data-hinge]')).toHaveCount(1)
    await expectCleanPage(page, `gelenke.4-${seed} ganz`)
    // der Reihe nach wählen, bis es stimmt; die erste falsche Wahl zeigt „Warum ist das falsch?“ mit eigenem Text
    let explained = false
    for (let i = 0; i < 4; i++) {
      await answers(page).nth(i).click()
      await correctFeedback(page).or(wrongFeedback(page)).waitFor()
      if (await correctFeedback(page).isVisible()) break
      if (!explained) {
        await page.getByRole('button', { name: 'Warum ist das falsch?' }).click()
        // der Text steht im Kasten der Rückmeldung (nicht nur in der Aufgabe, die immer von Gelenk und Lagern spricht)
        const box = page.locator('div').filter({ has: wrongFeedback(page) }).last()
        await expect(box).toContainText(/Gelenk|Lager|Kraft|Moment|Seil|Fläche|Last/)
        await expect(box.getByRole('button', { name: 'Warum ist das falsch?' })).toHaveCount(0)
        explained = true
      }
    }
    await expect(correctFeedback(page)).toBeVisible()
    await page.getByRole('button', { name: 'Weiter' }).click()
    // im Gelenk trennen: Bild der Frage mit zwei Stücken, Antworten sind Stücke eines Teils
    await expect(page.locator('#question')).toContainText('Welche Kräfte wirken in')
    await expect(page.getByRole('figure', { name: 'Im Gelenk trennen' })).toBeVisible()
    await expect(page.getByRole('figure', { name: 'Im Gelenk trennen' }).locator('[data-reaction]')).toHaveCount(2)
    await expect(answers(page)).toHaveCount(4)
    await expectCleanPage(page, `gelenke.4-${seed} Gelenk`)
    await solveStep(page)
    await page.getByRole('button', { name: 'Weiter' }).click()
    await expect(page.locator('#question')).toHaveText('Welches Freikörperbild der beiden Teile ist richtig?')
    await expect(answers(page)).toHaveCount(4)
    await expectCleanPage(page, `gelenke.4-${seed} Teile`)
    await solveWholeTask(page)
    const result = page.getByRole('figure', { name: 'Freikörperbild mit den Lagerkräften' })
    await expect(result).toHaveAttribute('data-release', 'done')
    // vier Lagergrößen und vier Gelenkkräfte (an jedem Teil zwei)
    await expect(result.locator('[data-reaction]')).toHaveCount(8)
    await page.getByTestId('release-play').click()
    await expect(result).toHaveAttribute('data-release', 'done', { timeout: 6000 })
    await expect(page.getByText('Gelenke: im Gelenk trennen')).toBeVisible()
    await expectCleanPage(page, `gelenke.4-${seed} fertig`)
    expect(errors).toEqual([])
  })

// Stufe 5 (Schritt 2c-2a): drei Teile mit zwei Gelenken. Ganzes Tragwerk, dann Teil für Teil (Antworten sind Bilder eines Teils,
// über der Frage das Gelenkstück des Teils davor), am Schluss die drei getrennten Teile mit „Lager lösen“. Nummer 1: Mast mit
// Streckenlast über dem Gelenk, 2: Gelenkträger mit Streckenlast über dem Gelenk, 3: Gelenkträger ohne
for (const seed of [1, 2, 3])
  test(`Freischneiden Stufe 5, gelenke.5-${seed}: ganzes Tragwerk, dann Teil für Teil`, async ({ page }) => {
    test.setTimeout(120_000)
    const errors = collectErrors(page)
    await page.goto(`./#/ueben/tm-frei/gelenke.5-${seed}`)
    await expect(page.locator('#question')).toHaveText('Welches Freikörperbild des ganzen Tragwerks ist richtig?')
    await expect(page.getByTestId('statics')).toHaveCount(1)
    await expect(page.getByTestId('statics').locator('[data-hinge]')).toHaveCount(2)
    await expect(answers(page)).toHaveCount(4)
    await expect(answers(page).first().getByTestId('statics-choice').locator('[data-hinge]')).toHaveCount(2)
    await expectCleanPage(page, `gelenke.5-${seed} ganz`)
    await solveStep(page)
    await page.getByRole('button', { name: 'Weiter' }).click()
    await expect(page.locator('#question')).toHaveText('Welches Freikörperbild des linken Teils ist richtig?')
    await expect(answers(page)).toHaveCount(4)
    // ein Teil allein: kein Gelenkring, die Gelenkkräfte stehen als Pfeile da
    await expect(answers(page).first().getByTestId('statics-choice').locator('[data-hinge]')).toHaveCount(0)
    await expectCleanPage(page, `gelenke.5-${seed} links`)
    await solveStep(page)
    await page.getByRole('button', { name: 'Weiter' }).click()
    for (const [title, before, nom] of [
      ['Mittlerer Teil', 'linken', 'mittleren'],
      ['Rechter Teil', 'mittleren', 'rechten'],
    ]) {
      await expect(page.locator('#question')).toContainText(`Am ${before} Teil wirken im Gelenk`)
      await expect(page.locator('#question')).toContainText(`Welches Freikörperbild des ${nom} Teils ist richtig?`)
      const shown = page.getByRole('figure', { name: title, exact: true })
      await expect(shown).toBeVisible()
      await expect(shown.locator('[data-reaction]')).toHaveCount(2)
      await expect(answers(page)).toHaveCount(4)
      await expectCleanPage(page, `gelenke.5-${seed} ${title}`)
      if (title === 'Rechter Teil') break
      await solveStep(page)
      await page.getByRole('button', { name: 'Weiter' }).click()
    }
    await solveWholeTask(page)
    const result = page.getByRole('figure', { name: 'Freikörperbild mit den Lagerkräften' })
    await expect(result).toHaveAttribute('data-release', 'done')
    // fünf Lagergrößen und acht Gelenkkräfte (je Gelenk an zwei Teilen zwei)
    await expect(result.locator('[data-reaction]')).toHaveCount(13)
    await page.getByTestId('release-play').click()
    await expect(result).toHaveAttribute('data-release', 'done', { timeout: 6000 })
    await expect(page.getByText('Mehrere Gelenke: Teil für Teil')).toBeVisible()
    await expectCleanPage(page, `gelenke.5-${seed} fertig`)
    expect(errors).toEqual([])
  })

// Stufe 5 (Schritt 2c-2b): zwei Walzen aufeinander (Nummer 5: in einer Kiste) und eine Stehleiter mit Seil (Nummer 13). Das Ganze,
// dann Teil für Teil; über der Frage nach dem zweiten Teil das Freikörperbild des ersten; am Schluss die getrennten Teile
for (const [seed, plan] of [
  [5, 'walzen'],
  [13, 'leiter'],
] as const)
  test(`Freischneiden Stufe 5, gelenke.5-${seed}: ${plan === 'walzen' ? 'Walzen aufeinander' : 'Stehleiter mit Seil'}`, async ({ page }) => {
    test.setTimeout(120_000)
    const errors = collectErrors(page)
    const walzen = plan === 'walzen'
    await page.goto(`./#/ueben/tm-frei/gelenke.5-${seed}`)
    await expect(page.locator('#question')).toHaveText(walzen ? 'Welches Freikörperbild der beiden Walzen zusammen ist richtig?' : 'Welches Freikörperbild der ganzen Leiter ist richtig?')
    const task = page.getByTestId('statics')
    await expect(task).toHaveCount(1)
    if (walzen) {
      // zwei Walzen, Boden und Wände als lange glatte Flächen
      await expect(task.locator('[data-disc]')).toHaveCount(2)
      await expect(task.locator('[data-face]')).toHaveCount(3)
    } else {
      await expect(task.locator('[data-hinge]')).toHaveCount(1)
      await expect(task.locator('[data-tie]')).toHaveCount(1)
    }
    await expect(answers(page)).toHaveCount(4)
    // am Ganzen bleiben Walzen bzw. Gelenk und Seil im Bild
    await expect(answers(page).first().getByTestId('statics-choice').locator(walzen ? '[data-disc]' : '[data-tie]')).toHaveCount(walzen ? 2 : 1)
    await expectCleanPage(page, `gelenke.5-${seed} ganz`)
    // die erste falsche Wahl zeigt „Warum ist das falsch?“ mit eigenem Text
    let explained = false
    for (let i = 0; i < 4; i++) {
      await answers(page).nth(i).click()
      await correctFeedback(page).or(wrongFeedback(page)).waitFor()
      if (await correctFeedback(page).isVisible()) break
      if (!explained) {
        await page.getByRole('button', { name: 'Warum ist das falsch?' }).click()
        const box = page.locator('div').filter({ has: wrongFeedback(page) }).last()
        await expect(box).toContainText(/Gelenk|Lager|Kraft|Seil|Fläche|Last|Berühr/)
        explained = true
      }
    }
    await page.getByRole('button', { name: 'Weiter' }).click()
    await expect(page.locator('#question')).toHaveText(walzen ? 'Welches Freikörperbild der unteren Walze ist richtig?' : 'Welches Freikörperbild des linken Schenkels ist richtig?')
    await expect(answers(page)).toHaveCount(4)
    // ein Teil allein: eine Walze bzw. ein Schenkel, ohne Gelenkring und Seil
    const one = answers(page).first().getByTestId('statics-choice')
    if (walzen) await expect(one.locator('[data-disc]')).toHaveCount(1)
    else await expect(one.locator('[data-hinge], [data-tie]')).toHaveCount(0)
    await expectCleanPage(page, `gelenke.5-${seed} erster Teil`)
    await solveStep(page)
    await page.getByRole('button', { name: 'Weiter' }).click()
    const title = walzen ? 'Obere Walze' : 'Rechter Schenkel'
    await expect(page.locator('#question')).toContainText(walzen ? 'Auf die untere Walze wirkt in' : 'Auf den linken Schenkel wirken in')
    const shown = page.getByRole('figure', { name: title, exact: true })
    await expect(shown).toBeVisible()
    // das Freikörperbild des ersten Teils: Walzen F_A, F_B, F_C; Schenkel F_A, S, F_Gx, F_Gy
    await expect(shown.locator('[data-reaction]')).toHaveCount(walzen ? 3 : 4)
    await expect(answers(page)).toHaveCount(4)
    await expectCleanPage(page, `gelenke.5-${seed} ${title}`)
    await solveWholeTask(page)
    const result = page.getByRole('figure', { name: 'Freikörperbild mit den Lagerkräften' })
    await expect(result).toHaveAttribute('data-release', 'done')
    // Walzen: F_A, F_B, F_D und zweimal F_C; Leiter: F_A, F_B, zweimal S und viermal Gelenkkräfte
    await expect(result.locator('[data-reaction]')).toHaveCount(walzen ? 5 : 8)
    await page.getByTestId('release-play').click()
    await expect(result).toHaveAttribute('data-release', 'done', { timeout: 6000 })
    await expect(page.getByText(walzen ? 'Walzen: Kräfte durch den Mittelpunkt' : 'Stehleiter: Seil zwischen zwei Teilen')).toBeVisible()
    await expectCleanPage(page, `gelenke.5-${seed} fertig`)
    expect(errors).toEqual([])
  })

test('Lernkarte „Walzen: Kräfte durch den Mittelpunkt“ zeigt zwei Walzen und den neuen typischen Fehler', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/karten/mechanik/tm-walzen')
  await expect(page.getByRole('heading', { name: 'Walzen: Kräfte durch den Mittelpunkt' })).toBeVisible()
  await expect(page.getByTestId('statics').first().locator('[data-disc]')).toHaveCount(2)
  await expect(page.getByRole('figure', { name: 'Freikörperbild mit den Lagerkräften' }).first()).toBeVisible()
  await expect(page.getByText('Kraft zwischen zwei Walzen nicht durch die Mittelpunkte')).toBeVisible()
  await expectCleanPage(page, 'Karte Walzen')
  expect(errors).toEqual([])
})

test('Lernkarte „Mehrere Gelenke: Teil für Teil“ zeigt ein Beispiel mit zwei Gelenken und den typischen Fehler', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/karten/mechanik/tm-gelenke-drei')
  await expect(page.getByRole('heading', { name: 'Mehrere Gelenke: Teil für Teil' })).toBeVisible()
  await expect(page.getByTestId('statics').first().locator('[data-hinge]')).toHaveCount(2)
  await expect(page.getByRole('figure', { name: 'Freikörperbild mit den Lagerkräften' }).first()).toBeVisible()
  await expect(page.getByText('Streckenlast über dem Gelenk vor dem Trennen ersetzt')).toBeVisible()
  await expectCleanPage(page, 'Karte Mehrere Gelenke')
  expect(errors).toEqual([])
})

test('Lernkarte „Gelenke: im Gelenk trennen“ zeigt ein Beispiel mit Gelenk und die getrennten Teile', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/karten/mechanik/tm-gelenk')
  await expect(page.getByRole('heading', { name: 'Gelenke: im Gelenk trennen' })).toBeVisible()
  await expect(page.getByTestId('statics').first().locator('[data-hinge]')).toHaveCount(1)
  await expect(page.getByRole('figure', { name: 'Freikörperbild mit den Lagerkräften' }).first()).toBeVisible()
  await expectCleanPage(page, 'Karte Gelenke')
  expect(errors).toEqual([])
})

for (const block of ['lagerarten', 'seilefedern', 'kontakt'])
  test(`Freischneiden, ${block}: Stufen 1 und 2 mit Bildern als Antworten lösen, dann „Lager lösen“`, async ({ page }) => {
    test.setTimeout(90_000)
    const errors = collectErrors(page)
    for (const level of [1, 2]) {
      await page.goto(`./#/ueben/tm-frei/${block}.${level}-${10 + level}`)
      await expect(page.getByTestId('statics')).toHaveCount(1)
      // Antworten sind Bilder: Ausschnitt am Lager bzw. ganzes Freikörperbild
      await expect(answers(page).first().getByTestId('statics-choice')).toBeVisible()
      await expect(answers(page)).toHaveCount(4)
      await expectCleanPage(page, `${block}.${level}`)
      await solveWholeTask(page)
      const result = page.getByRole('figure', { name: 'Freikörperbild mit den Lagerkräften' })
      await expect(result).toHaveAttribute('data-release', 'done')
      await expect(result.locator('[data-reaction]').first()).toBeVisible()
      await page.getByTestId('release-play').click()
      await expect(result).toHaveAttribute('data-release', 'done', { timeout: 6000 })
      await expectCleanPage(page, `${block}.${level} fertig`)
    }
    expect(errors).toEqual([])
  })

test('Freischneiden: falsches Bild zeigt „Warum ist das falsch?“ mit eigenem Text', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/ueben/tm-frei/lagerarten.1-3')
  await expect(page.locator('#question')).toBeVisible()
  const count = await answers(page).count()
  for (let i = 0; i < count; i++) {
    await answers(page).nth(i).click()
    await correctFeedback(page).or(wrongFeedback(page)).waitFor()
    if (await wrongFeedback(page).isVisible()) break
  }
  await expect(wrongFeedback(page)).toBeVisible()
  await expect(page.getByText(/einwertig|Festlager|Moment|entfernen|Lager|Kraft/).first()).toBeVisible()
  await expectCleanPage(page, 'Freischneiden falsch')
  expect(errors).toEqual([])
})

// Stufe 3 (Schritt 2b-1): „Welcher Pfeil ist falsch?“ im Bild antippen (oder als Knopf), dann den Anschluss richtig
// freischneiden; der gefundene Pfeil wird rot, am Schluss das richtige Freikörperbild

// Stelle im Bild (relativ zum Bild), an der ein Antippen beim Pfeil mit diesem Namen ankommt: auf seiner Fläche gesucht, wie
// ein Finger sie träfe (oben liegende Flächen anderer Pfeile zählen mit); null, wenn der Pfeil nirgends anzutippen ist
async function tapPoint(figure: Locator, name: string) {
  await figure.scrollIntoViewIfNeeded()
  return figure.evaluate((fig, label) => {
    const svg = fig.querySelector('svg')!.getBoundingClientRect()
    for (const el of fig.querySelectorAll(`[data-taps] [data-tap="${CSS.escape(label)}"]`)) {
      const g = el as SVGGeometryElement
      const m = g.getScreenCTM()
      if (!m) continue
      const pts: DOMPoint[] = []
      if (g.tagName === 'circle' && g.getAttribute('fill') === 'transparent') {
        const b = g.getBBox()
        pts.push(new DOMPoint(b.x + b.width / 2, b.y + b.height / 2))
      } else for (const f of [0.5, 0.7, 0.3, 0.85, 0.15]) pts.push(g.getPointAtLength(g.getTotalLength() * f))
      for (const p of pts) {
        const x = m.a * p.x + m.c * p.y + m.e
        const y = m.b * p.x + m.d * p.y + m.f
        if (document.elementFromPoint(x, y)?.getAttribute('data-tap') === label) return { x: x - svg.left, y: y - svg.top }
      }
    }
    return null
  }, name)
}

for (const [block, seed] of [
  ['lagerarten', 2],
  ['seilefedern', 1],
  ['kontakt', 6],
] as const)
  test(`Freischneiden Stufe 3, ${block}.3-${seed}: falschen Pfeil im Bild antippen, dann richtig freischneiden`, async ({ page }) => {
    const errors = collectErrors(page)
    await page.goto(`./#/ueben/tm-frei/${block}.3-${seed}`)
    await expect(page.locator('#question')).toHaveText('Welcher Pfeil ist falsch?')
    // Bild der Aufgabe und Freikörperbild zum Prüfen
    await expect(page.getByTestId('statics')).toHaveCount(2)
    const check = page.getByRole('figure', { name: 'Freikörperbild prüfen' })
    const names = check.locator('[data-taps] circle[r="14"]')
    const count = await names.count()
    expect(count).toBeGreaterThanOrEqual(4)
    await expect(answers(page)).toHaveCount(count)
    await expectCleanPage(page, `${block}.3 Pfeile`)
    // jeder Pfeil lässt sich irgendwo antippen, und dort kommt das Antippen bei ihm an
    const labels = await names.evaluateAll((els) => els.map((e) => e.getAttribute('data-tap') ?? ''))
    for (const name of labels) expect(await tapPoint(check, name), name).not.toBeNull()
    // im Bild antippen, bis der falsche Pfeil gefunden ist; eine falsche Wahl erklärt, warum dieser Pfeil stimmt
    for (const name of labels) {
      if (await correctFeedback(page).isVisible()) break
      // nach einer falschen Wahl rollt die Seite zur Rückmeldung; click wartet, bis das Bild still steht
      const wrongBefore = await answers(page).and(page.getByLabel('Falsche Antwort')).count()
      const at = await tapPoint(check, name)
      await check.locator('svg').click({ position: at! })
      // das Antippen zählt: richtig, oder eine falsche Antwort mehr
      await expect(async () => {
        const solved = await correctFeedback(page).isVisible()
        expect(solved || (await answers(page).and(page.getByLabel('Falsche Antwort')).count()) === wrongBefore + 1).toBe(true)
      }).toPass({ timeout: 5000 })
      if (await wrongFeedback(page).isVisible()) {
        await page.getByRole('button', { name: 'Warum ist das falsch?' }).click()
        await expect(page.getByText(/stimmt\./).first()).toBeVisible()
      }
    }
    await expect(correctFeedback(page)).toBeVisible()
    await expect(check).toHaveAttribute('data-found', /.+/)
    await expect(check.locator('[data-bad]').first()).toBeVisible()
    await expect(check.locator('[data-taps]')).toHaveCount(1)
    await expect(check.locator('[data-taps] [data-tap]')).toHaveCount(0)
    await expectCleanPage(page, `${block}.3 gefunden`)
    await page.getByRole('button', { name: 'Weiter' }).click()
    // richtig freischneiden: Ausschnitte als Antworten
    await expect(answers(page).first().getByTestId('statics-choice')).toBeVisible()
    await expect(answers(page)).toHaveCount(4)
    await solveWholeTask(page)
    const result = page.getByRole('figure', { name: 'Freikörperbild mit den Lagerkräften' })
    await expect(result.locator('[data-reaction]').first()).toBeVisible()
    await expectCleanPage(page, `${block}.3 fertig`)
    expect(errors).toEqual([])
  })

// Freier Modus „Pfeile setzen“ (Schritt 2b-2): je Anschluss Kacheln unter dem Bild, Antippen schaltet an, dreht um, nimmt
// weg; das Bild zeigt die Pfeile sofort (Lager dort blass), Prüfen erkennt die typischen Fehler je Anschluss

const tile = (page: Page, id: string) => page.locator(`[data-option="${id}"]`)
async function tapTile(page: Page, id: string, times = 1) {
  for (let i = 0; i < times; i++) await tile(page, id).click()
}
// so oft antippen, bis der Pfeil in diese Richtung zeigt (bei Seil und glatter Berührung kommt je Aufgabe zufällig zuerst
// die eine oder die andere Richtung)
async function setTile(page: Page, id: string, sense: string) {
  for (let i = 0; i < 3 && !(await tile(page, id).getAttribute('aria-label'))?.endsWith(`: ${sense}`); i++) await tile(page, id).click()
  await expect(tile(page, id)).toHaveAttribute('aria-label', new RegExp(`: ${sense}$`))
}

test('Freischneiden frei, Stufe 3: Pfeile setzen, „Bisher richtig“, typischer Fehler, dann richtig mit Lösungsweg', async ({ page }) => {
  test.setTimeout(90_000)
  const errors = collectErrors(page)
  // A Festlager, B schräges Loslager (Gleitfläche um 60° geneigt), C Seil über eine feste Rolle
  await page.goto('./#/frei/tm-frei/seilefedern.3-1')
  await expect(page.getByText('Schneide den Balken frei', { exact: true })).toBeVisible()
  const figure = page.getByRole('figure', { name: 'Dein Freikörperbild' })
  await expect(figure).toBeVisible()
  await expect(figure.locator('[data-reaction]')).toHaveCount(0)
  await expect(figure.locator('[data-ghost]')).toHaveCount(0)
  await expect(page.getByTestId('arrow-palette').locator('fieldset')).toHaveCount(3)
  await expectCleanPage(page, 'Pfeile setzen leer')
  // nichts gesetzt: zählt nicht
  await page.getByRole('button', { name: 'Prüfen', exact: true }).click()
  await expect(page.getByText('Noch keine Pfeile gesetzt.')).toBeVisible()
  // A: waagrecht nach rechts, senkrecht zweimal (nach unten); das Lager wird blass
  await tapTile(page, 'A:h')
  await expect(tile(page, 'A:h')).toHaveAttribute('aria-pressed', 'true')
  await expect(figure.locator('[data-reaction]')).toHaveCount(1)
  await expect(figure.locator('[data-ghost]')).toHaveCount(1)
  await tapTile(page, 'A:v', 2)
  await expect(tile(page, 'A:v')).toHaveAttribute('aria-label', 'senkrecht in A: nach unten')
  await expect(figure.locator('[data-reaction][data-theta="270"]')).toHaveCount(1)
  await page.getByRole('button', { name: 'Prüfen', exact: true }).click()
  await expect(page.getByText('Bisher richtig.')).toBeVisible()
  await expect(page.locator('[data-group][data-marked="amber"]')).toHaveCount(2)
  // B längs der Gleitfläche (falsche Richtung), C: das Seil drückt (zweimal antippen)
  await tapTile(page, 'B:quer')
  await setTile(page, 'C:eigen', 'nach unten rechts')
  await expect(page.getByText('Bisher richtig.')).toHaveCount(0)
  await page.getByRole('button', { name: 'Prüfen', exact: true }).click()
  await expect(page.getByText('Typischer Fehler: Lagerkraft in der falschen Richtung angesetzt.')).toBeVisible()
  // Formeln (KaTeX) stehen doppelt im Text: nur die Wörter prüfen
  await expect(page.getByText(/Er steckt in .*Auch in .*stimmt es noch nicht\./)).toBeVisible()
  await expect(page.locator('[data-group][data-marked="red"]')).toHaveCount(2)
  await page.getByRole('button', { name: 'Warum ist das falsch?' }).click()
  await expect(page.getByText(/senkrecht zu seiner Gleitfläche/)).toBeVisible()
  await expectCleanPage(page, 'Pfeile setzen falsch')
  // richtig: B senkrecht zur Gleitfläche, C zieht zur Rolle hin
  await tapTile(page, 'B:quer', 2)
  await tapTile(page, 'B:eigen')
  await setTile(page, 'C:eigen', 'nach oben links')
  await expect(figure.locator('[data-reaction]')).toHaveCount(4)
  await expect(figure.locator('[data-ghost] [data-load="rope"]')).toHaveCount(1)
  await page.getByRole('button', { name: 'Prüfen', exact: true }).click()
  await expect(correctFeedback(page)).toBeVisible()
  await expect(page.getByText(/andersherum angenommen als üblich/)).toBeVisible()
  await expect(tile(page, 'A:h')).toBeDisabled()
  const result = page.getByRole('figure', { name: 'Freikörperbild mit den Lagerkräften' })
  await expect(result.locator('[data-reaction]').first()).toBeVisible()
  await expect(page.getByTestId('release-play')).toBeVisible()
  await expectCleanPage(page, 'Pfeile setzen richtig')
  // Lösungsweg: je Anschluss ein Schritt mit Ausschnitt, dann das Freikörperbild
  await page.getByRole('button', { name: 'Lösungsweg ansehen' }).click()
  const path = page.getByRole('region', { name: 'Lösungsweg' })
  for (let i = 0; i < 6 && !(await path.getByLabel('Ergebnis').isVisible()); i++) await page.getByRole('button', { name: /^(Nächster Schritt|Ergebnis zeigen)$/ }).click()
  await expect(path.getByText('Freischneiden in C')).toBeVisible()
  // je Anschluss ein Ausschnitt, am Ende das ganze Freikörperbild
  await expect(path.getByTestId('statics-choice')).toHaveCount(3)
  await expect(path.getByTestId('statics')).toHaveCount(1)
  await expectCleanPage(page, 'Pfeile setzen Lösungsweg')
  expect(errors).toEqual([])
})

test('Freischneiden frei, Stufe 1: von der Seite der Tätigkeit „Pfeile selbst setzen“, ein Anschluss, Moment ist falsch', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/thema/tm-frei')
  await page.getByRole('radio', { name: /^Stufe 1/ }).check({ force: true })
  // „Vom echten Ding zum Modell“ beginnt frei mit „Lager wählen“ (Schritt 2d-2b): abwählen, hier geht es nur um die Pfeile
  await page.getByRole('checkbox', { name: 'Vom echten Ding zum Modell', exact: true }).uncheck()
  await page.getByText('Pfeile selbst setzen').click()
  await page.getByRole('link', { name: /^Stufe 1 frei üben/ }).click()
  await expect(page).toHaveURL(/#\/frei\/tm-frei\/[a-z]+\.1-\d+$/)
  await expect(page.getByTestId('arrow-palette').locator('fieldset')).toHaveCount(1)
  await expectCleanPage(page, 'Pfeile setzen Stufe 1')
  // ein Moment ist nur an einer Einspannung richtig: hier entweder falsch oder (Einspannung) noch nicht fertig
  await page.goto('./#/frei/tm-frei/lagerarten.1-3')
  await expect(page.getByText(/Schneide den Balken in .* frei/)).toBeVisible()
  await tapTile(page, 'B:m')
  await expect(page.getByRole('figure', { name: 'Dein Freikörperbild' }).locator('[data-reaction="m"]')).toHaveCount(1)
  await page.getByRole('button', { name: 'Prüfen', exact: true }).click()
  await expect(page.getByText('Typischer Fehler: Moment an einem drehbaren Lager angesetzt.')).toBeVisible()
  // Pendelstütze: eine Kraft längs der Stütze, die Richtung ist frei
  await tapTile(page, 'B:m', 2)
  await tapTile(page, 'B:eigen', 2)
  await page.getByRole('button', { name: 'Prüfen', exact: true }).click()
  await expect(correctFeedback(page)).toBeVisible()
  await expectCleanPage(page, 'Pfeile setzen Stufe 1 richtig')
  expect(errors).toEqual([])
})

// Pfeile setzen an mehreren Teilen (Schritt 2c-3): die Teile schon getrennt, je Teil eine Überschrift, je Verbindung an jedem
// Teil eine Gruppe; Prüfen erkennt Kräfte nur an einem Teil, gleich gerichtete Gelenkkräfte und die Berührkraft zweier Walzen
// nicht durch die Mittelpunkte
test('Freischneiden frei, Stufe 4: nur an einem Teil, gleich gerichtet, dann richtig', async ({ page }) => {
  const errors = collectErrors(page)
  // A Einspannung am linken Teil, B Loslager am rechten, Gelenk G
  await page.goto('./#/frei/tm-frei/gelenke.4-1')
  await expect(page.getByText('Schneide jeden Teil frei', { exact: true })).toBeVisible()
  const figure = page.getByRole('figure', { name: 'Dein Freikörperbild' })
  await expect(page.getByTestId('arrow-section')).toHaveText(['Linker Teil', 'Rechter Teil'])
  await expect(page.getByTestId('arrow-palette').locator('fieldset')).toHaveCount(4)
  await expect(figure.locator('[data-reaction]')).toHaveCount(0)
  await expectCleanPage(page, 'Pfeile setzen Stufe 4 leer')
  // alles außer dem Gelenk am rechten Teil
  for (const id of ['A:h', 'A:v', 'A:m', 'G@0:h', 'G@0:v', 'B:v']) await tapTile(page, id)
  await expect(figure.locator('[data-reaction]')).toHaveCount(6)
  await page.getByRole('button', { name: 'Prüfen', exact: true }).click()
  await expect(page.getByText('Typischer Fehler: Kräfte zwischen zwei Teilen nur an einem Teil eingezeichnet.')).toBeVisible()
  await expect(page.locator('[data-group="G@1"][data-marked="red"]')).toHaveCount(1)
  // am rechten Teil waagrecht gleich gerichtet wie am linken
  await setTile(page, 'G@1:h', 'nach rechts')
  await setTile(page, 'G@1:v', 'nach unten')
  await page.getByRole('button', { name: 'Prüfen', exact: true }).click()
  await expect(page.getByText('Typischer Fehler: Kräfte zwischen zwei Teilen gleich gerichtet.')).toBeVisible()
  await expect(page.locator('[data-group^="G@"][data-marked="red"]')).toHaveCount(2)
  await expectCleanPage(page, 'Pfeile setzen Stufe 4 falsch')
  await setTile(page, 'G@1:h', 'nach links')
  await page.getByRole('button', { name: 'Prüfen', exact: true }).click()
  await expect(correctFeedback(page)).toBeVisible()
  await expect(page.getByText(/darfst du frei wählen/)).toBeVisible()
  await expect(page.getByTestId('release-play')).toBeVisible()
  await expectCleanPage(page, 'Pfeile setzen Stufe 4 richtig')
  expect(errors).toEqual([])
})

test('Freischneiden frei, Stufe 5 Walzen: Berührkraft nicht durch die Mittelpunkte, dann richtig', async ({ page }) => {
  const errors = collectErrors(page)
  // untere Walze auf dem Boden (A) und an einer Wand (B), obere an einer Wand rechts (D), dazwischen C
  await page.goto('./#/frei/tm-frei/gelenke.5-5')
  await expect(page.getByText('Schneide jede Walze frei', { exact: true })).toBeVisible()
  const figure = page.getByRole('figure', { name: 'Dein Freikörperbild' })
  await expect(figure.locator('[data-disc]')).toHaveCount(2)
  await expect(page.getByTestId('arrow-section')).toHaveText(['Untere Walze', 'Obere Walze'])
  await setTile(page, 'A:v', 'nach oben')
  await setTile(page, 'B:h', 'nach rechts')
  await setTile(page, 'C@0:eigen', 'nach unten links')
  await setTile(page, 'C@1:v', 'nach oben')
  await setTile(page, 'D:h', 'nach links')
  await page.getByRole('button', { name: 'Prüfen', exact: true }).click()
  await expect(page.getByText('Typischer Fehler: Kraft zwischen zwei Walzen nicht durch die Mittelpunkte.')).toBeVisible()
  await expect(page.locator('[data-group="C@1"][data-marked="red"]')).toHaveCount(1)
  await tapTile(page, 'C@1:v', 2)
  await setTile(page, 'C@1:eigen', 'nach oben rechts')
  await page.getByRole('button', { name: 'Prüfen', exact: true }).click()
  await expect(correctFeedback(page)).toBeVisible()
  await expectCleanPage(page, 'Pfeile setzen Walzen richtig')
  expect(errors).toEqual([])
})

test('Lernkarte „Freikörperbild prüfen“ zeigt ein Beispiel der Stufe 3 mit dem falschen Pfeil in Rot', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/karten/mechanik/tm-pruefen')
  await expect(page.getByRole('heading', { name: 'Freikörperbild prüfen: Pfeil für Pfeil' })).toBeVisible()
  const wrong = page.getByRole('figure', { name: 'Freikörperbild mit einem falschen Pfeil (rot)' }).first()
  await expect(wrong).toBeVisible()
  await expect(wrong.locator('[data-bad]').first()).toBeVisible()
  await expectCleanPage(page, 'Karte prüfen')
  expect(errors).toEqual([])
})

// Freier Modus (Schritt 1b-2a): alle Lagerkräfte eintippen, typischer Fehler mit Folgefehler, Ziffern-Tipp, Lösungsweg

async function typeInto(page: Page, label: string, text: string) {
  const field = page.locator(`math-field[data-ready][aria-label="${label}"]`)
  // Fokus notfalls erneut setzen (wie in vectors.spec.ts: bei GitHub ging er unter Last manchmal verloren)
  await expect(async () => {
    await field.focus()
    await expect(field).toBeFocused({ timeout: 1000 })
  }).toPass({ timeout: 10_000 })
  await page.keyboard.press('Control+A')
  await page.keyboard.press('Backspace')
  await page.keyboard.type(text)
}

test('Lagerkräfte frei, Stufe 2: typischer Fehler mit Folgefehler, Ziffern-Tipp, dann richtig mit Freikörperbild', async ({ page }) => {
  test.setTimeout(90_000)
  const errors = collectErrors(page)
  // F_B = 7, F_Ay = 1, F_Ax = 0; Drehsinn vergessen gäbe F_B = 31/3
  await page.goto('./#/frei/tm-lager/streckenlast.2-22')
  await expect(page.getByTestId('statics')).toHaveCount(1)
  await expect(page.locator('math-field[data-ready]')).toHaveCount(3)
  await expectCleanPage(page, 'frei Stufe 2')
  await typeInto(page, 'Dein Ergebnis von Teil 1', '10,33')
  // mit dem falschen F_B richtig weitergerechnet: 1 − (10,33 − 7)
  await typeInto(page, 'Dein Ergebnis von Teil 2', '-2,33')
  await typeInto(page, 'Dein Ergebnis von Teil 3', '0')
  await page.getByRole('button', { name: 'Prüfen', exact: true }).click()
  await expect(page.getByText('Typischer Fehler: Drehsinn vergessen.')).toBeVisible()
  await expect(page.getByText(/richtig weitergerechnet/)).toBeVisible()
  await expect(page.locator('[data-testid="entry"][data-marked]')).toHaveCount(1)
  // Ziffern-Tipp: 7, 1, 0
  await page.getByRole('button', { name: 'Ziffern zeigen' }).click()
  const digits = page.getByTestId('digits-hint').getByTestId('digits')
  await expect(digits).toHaveCount(3)
  await expect(digits.nth(0)).toHaveText('7')
  await expect(digits.nth(1)).toHaveText('1')
  await expect(digits.nth(2)).toHaveText('0')
  await expectCleanPage(page, 'frei Stufe 2 mit Ziffern')
  await typeInto(page, 'Dein Ergebnis von Teil 1', '7')
  await typeInto(page, 'Dein Ergebnis von Teil 2', '1')
  await page.getByRole('button', { name: 'Prüfen', exact: true }).click()
  await expect(page.getByText('Richtig!', { exact: true })).toBeVisible()
  await expect(page.getByRole('figure', { name: 'Freikörperbild mit den Lagerkräften' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Typischen Fehler zeigen' })).toBeVisible()
  // Lösungsweg ohne Schätzen bis zum Ergebnis
  await page.getByRole('button', { name: 'Lösungsweg ansehen' }).click()
  const path = page.getByRole('region', { name: 'Lösungsweg' })
  await expect(path).toBeVisible()
  await expect(path.getByText('Erst schätzen')).toHaveCount(0)
  for (let i = 0; i < 10 && !(await path.getByLabel('Ergebnis').isVisible()); i++)
    await page.getByRole('button', { name: /^(Nächster Schritt|Ergebnis zeigen)$/ }).click()
  await expect(path.getByLabel('Ergebnis').getByRole('figure', { name: 'Freikörperbild mit den Lagerkräften' })).toBeVisible()
  await expectCleanPage(page, 'frei Stufe 2 gelöst')
  expect(errors).toEqual([])
})

test('Lagerkräfte frei, Stufe 4: Kräfte, Betrag und Winkel eintippen, Winkel um 360° gedreht zählt nicht', async ({ page }) => {
  test.setTimeout(90_000)
  const errors = collectErrors(page)
  // F_B = 23,5; F_Ay = 4,25; F_Ax = 20,35; F_A = 20,79; α = 11,8°
  await page.goto('./#/frei/tm-lager/schraeglager.4-3')
  await expect(page.locator('[data-testid="statics"][data-kind="planar"]')).toHaveCount(1)
  await expect(page.locator('math-field[data-ready]')).toHaveCount(5)
  for (const [i, v] of ['23,5', '4,25', '20,35', '20,79', '371,8'].entries()) await typeInto(page, `Dein Ergebnis von Teil ${i + 1}`, v)
  await page.getByRole('button', { name: 'Prüfen', exact: true }).click()
  await expect(page.getByText('Fast: Die Richtung stimmt.')).toBeVisible()
  await typeInto(page, 'Dein Ergebnis von Teil 5', '11,8')
  await page.getByRole('button', { name: 'Prüfen', exact: true }).click()
  await expect(page.getByText('Richtig!', { exact: true })).toBeVisible()
  await expect(page.getByRole('figure', { name: 'Freikörperbild mit den Lagerkräften' })).toBeVisible()
  await expectCleanPage(page, 'frei Stufe 4 gelöst')
  expect(errors).toEqual([])
})

test('Lagerkräfte frei, Stufe 5: Term eintippen, Einheitenprobe, dann richtig', async ({ page }) => {
  test.setTimeout(90_000)
  const errors = collectErrors(page)
  // Streckenlast 2q_0 über den ganzen Balken der Länge l: F_A = q_0 l, F_By = q_0 l, F_Bx = 0
  await page.goto('./#/frei/tm-lager/streckenlast.5-5')
  await expect(page.locator('[data-testid="statics"][data-kind="planar"]')).toHaveCount(1)
  await expect(page.locator('math-field[data-ready]')).toHaveCount(3)
  await expectCleanPage(page, 'frei Stufe 5')
  // q_0 ohne Länge: keine Kraft (Einheitenprobe)
  await typeInto(page, 'Dein Ergebnis von Teil 1', 'q_0')
  await page.getByRole('button', { name: 'Prüfen', exact: true }).click()
  await expect(page.getByText('Typischer Fehler: Einheiten passen nicht zusammen.')).toBeVisible()
  await expect(page.locator('[data-testid="entry"][data-marked]')).toHaveCount(1)
  // fremder Buchstabe: nicht lesbar
  await typeInto(page, 'Dein Ergebnis von Teil 1', '3x')
  await page.getByRole('button', { name: 'Prüfen', exact: true }).click()
  await expect(page.getByText('Das kann ich noch nicht lesen.')).toBeVisible()
  // richtig: q_0 l (nach dem Index mit der Pfeiltaste heraus)
  for (const part of [1, 2]) {
    await typeInto(page, `Dein Ergebnis von Teil ${part}`, 'q_0')
    await page.keyboard.press('ArrowRight')
    await page.keyboard.type('l')
  }
  await typeInto(page, 'Dein Ergebnis von Teil 3', '0')
  await page.getByRole('button', { name: 'Prüfen', exact: true }).click()
  await expect(page.getByText('Richtig!', { exact: true })).toBeVisible()
  await expect(page.getByRole('figure', { name: 'Freikörperbild mit den Lagerkräften' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Ziffern zeigen' })).toHaveCount(0)
  await expectCleanPage(page, 'frei Stufe 5 gelöst')
  expect(errors).toEqual([])
})

test('Lernkarte „Grenzfall: Wann hebt ein Lager ab?“ zeigt ein Beispiel der Stufe 5 mit Bild', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/karten/mechanik/tm-grenzfall')
  await expect(page.getByRole('heading', { name: 'Grenzfall: Wann hebt ein Lager ab?' })).toBeVisible()
  await expect(page.locator('[data-testid="statics"][data-kind="planar"]').first()).toBeVisible()
  await expectCleanPage(page, 'Karte Grenzfall')
  expect(errors).toEqual([])
})

test('Lernkarte „Momente am Winkel und am Rahmen“ zeigt ein Beispiel der Stufe 4 mit Bild', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/karten/mechanik/tm-rahmen')
  await expect(page.getByRole('heading', { name: 'Momente am Winkel und am Rahmen' })).toBeVisible()
  await expect(page.locator('[data-testid="statics"][data-kind="planar"]').first()).toBeVisible()
  await expectCleanPage(page, 'Karte Rahmen')
  // auch auf der Lernkarte: typischer Fehler im Freikörperbild
  await page.getByRole('button', { name: 'Typischen Fehler zeigen' }).first().click()
  await expect(page.getByTestId('mistake-caption').first()).toContainText('Rot: Wer')
  await expectCleanPage(page, 'Karte Rahmen mit Fehler')
  expect(errors).toEqual([])
})

test('Lernkarte „Schräge Kraft zerlegen“ zeigt ein Beispiel mit Bild', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/karten/mechanik/tm-schraeg')
  await expect(page.getByRole('heading', { name: 'Schräge Kraft zerlegen' })).toBeVisible()
  await expect(page.getByTestId('statics').first()).toBeVisible()
  await expectCleanPage(page, 'Karte schräge Kraft')
  expect(errors).toEqual([])
})

// Spielwiese „Last verschieben“ (Schritt 1b-3): von der Seite der Tätigkeit aus, Regler, „+“, Ziehen im Bild; die
// Lagerkräfte im Freikörperbild ändern sich mit (null: kein Pfeil, nach unten: data-dir="minus"), Aufträge werden abgehakt
test('Spielwiese „Last verschieben“: Lagerkräfte ändern sich mit, Aufträge werden abgehakt', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/thema/tm-lager')
  await page.getByRole('link', { name: /Spielwiese: Last verschieben/ }).click()
  await expect(page.getByRole('heading', { name: 'Spielwiese: Last verschieben', level: 1 })).toBeVisible()
  const plan = page.getByRole('figure', { name: 'Tragwerk zum Verschieben' })
  const body = page.getByRole('figure', { name: 'Wirkliche Lagerkräfte, maßstäblich' })
  const goals = page.getByTestId('playground-goal')
  await expect(plan.locator('[data-load][data-move]')).toHaveCount(1)
  // Start bei 1 m: F_Ay und F_B nach oben, F_Ax = 0 ohne Pfeil
  await expect(body.locator('[data-reaction="y"][data-dir="plus"]')).toHaveCount(2)
  await expect(body.locator('[data-reaction="x"]')).toHaveCount(0)
  await expect(goals).toHaveCount(3)
  await expectCleanPage(page, 'Spielwiese Start')
  // genau über B: A trägt nichts (kein Pfeil mehr bei A), Auftrag 2 geschafft
  const slider = page.getByRole('slider', { name: 'Stelle der Kraft F' })
  await slider.fill('40')
  await expect(page.getByTestId('playground-position')).toContainText('bei')
  await expect(body.locator('[data-reaction]')).toHaveCount(1)
  await expect(goals.nth(1)).toHaveAttribute('data-done', 'true')
  await expect(goals.nth(1)).toContainText('Geschafft!')
  // auf dem Kragarm: F_Ay zeigt nach unten
  await page.getByRole('button', { name: 'Ein Stück nach rechts' }).click()
  await page.getByRole('button', { name: 'Ein Stück nach rechts' }).click()
  await expect(body.locator('[data-reaction="y"][data-dir="minus"]')).toHaveCount(1)
  await expect(page.getByTestId('playground-values')).toContainText('nach unten: andersherum als angenommen')
  await expect(goals.nth(2)).toHaveAttribute('data-done', 'true')
  // Pfeile wirklich gezeichnet: die Spitze von F_Ay unter dem Balken (zieht), die von F_B oben am Balken (drückt)
  const tipBelowTail = async (dir: string) => {
    const arrow = body.locator(`[data-reaction="y"][data-dir="${dir}"]`).first()
    const tail = (await arrow.locator('line').boundingBox())!
    const tip = (await arrow.locator('path').boundingBox())!
    return tip.y + tip.height / 2 > tail.y + tail.height / 2
  }
  expect(await tipBelowTail('minus')).toBe(true)
  expect(await tipBelowTail('plus')).toBe(false)
  // im Bild nur Beträge, keine Namen an den Lagerkräften
  await expect(body).toContainText('kN')
  // im Bild ziehen: in die Mitte zwischen A und B (2 m von 5 m), beide Lager tragen gleich viel
  await plan.scrollIntoViewIfNeeded()
  const box = (await plan.boundingBox())!
  const at = (m: number) => box.x + ((52 + (m / 5) * 236) / 340) * box.width
  const y = box.y + box.height * 0.4
  await page.mouse.move(at(4.2), y)
  await page.mouse.down()
  await page.mouse.move(at(3), y, { steps: 4 })
  await page.mouse.move(at(2), y, { steps: 4 })
  await page.mouse.up()
  await expect(body.locator('[data-reaction="y"][data-dir="plus"]')).toHaveCount(2)
  await expect(goals.nth(0)).toHaveAttribute('data-done', 'true')
  await expect(page.getByRole('button', { name: /Einzelkraft/ })).toContainText('✓')
  await expectCleanPage(page, 'Spielwiese Einzelkraft geschafft')

  // Einzelmoment: Die Lagerkräfte bleiben gleich, wo es auch steht
  await page.getByRole('button', { name: 'Einzelmoment', exact: true }).click()
  const values = page.getByTestId('playground-values')
  const before = await values.innerText()
  const moment = page.getByRole('slider', { name: 'Stelle des Einzelmoments' })
  await moment.fill('0')
  await expect(page.getByTestId('playground-position')).toContainText('0')
  expect(await values.innerText()).toBe(before)
  await moment.fill('50')
  await expect(page.getByTestId('playground-position')).toContainText('5')
  expect(await values.innerText()).toBe(before)
  await expect(goals.nth(0)).toHaveAttribute('data-done', 'true')
  await expect(goals.nth(0)).toContainText('ändern sich nicht')

  // Streckenlast: gestrichelte Ersatzkraft im Freikörperbild
  await page.getByRole('button', { name: 'Streckenlast', exact: true }).click()
  await expect(body.locator('[data-resultant]')).toHaveCount(1)
  // Einspannung: Einspannmoment als Bogen
  await page.getByRole('button', { name: 'Einspannung', exact: true }).click()
  await expect(body.locator('[data-reaction="m"]')).toHaveCount(1)
  // Lager verschieben: das Loslager ist markiert
  await page.getByRole('button', { name: 'Lager verschieben', exact: true }).click()
  await expect(plan.locator('[data-support="los"][data-move]')).toHaveCount(1)
  await page.getByRole('slider', { name: 'Stelle des Loslagers B' }).fill('10')
  await expect(body.locator('[data-reaction]')).toHaveCount(1)
  await expect(goals.nth(0)).toHaveAttribute('data-done', 'true')
  await expectCleanPage(page, 'Spielwiese Lager verschieben')
  expect(errors).toEqual([])
})

// „Vom echten Ding zum Modell“ (Schritt 2d-1): Bild des echten Dings über der Aufgabe, Stufe 1 ein Lager wählen, Stufen 2 und 3
// ein Modell unter vier, dann freischneiden; falsches Modell mit „Warum ist das falsch?“; frei geht geführt weiter

// Seit Schritt 2d-2a Dinge aus mehreren Teilen: modell.4-1 Brücke mit Gelenk (Lager A, B, C und Gelenk G), modell.5-1 Rohre in einer
// Kiste (A, B, D und Berührung C), modell.5-3 Stehleiter (A, B, Gelenk G, Seil C–D)
for (const [level, seed, spots] of [
  [1, 7, 1],
  [2, 6, 2],
  [3, 9, 2],
  [4, 1, 4],
  [5, 1, 4],
  [5, 3, 5],
] as const)
  test(`Vom echten Ding zum Modell, modell.${level}-${seed}: Ding im Bild, Modell wählen, freischneiden, „Lager lösen“`, async ({ page }) => {
    test.setTimeout(90_000)
    const errors = collectErrors(page)
    await page.goto(`./#/ueben/tm-frei/modell.${level}-${seed}`)
    const thing = page.locator('[data-testid="statics"][data-thing]')
    await expect(thing).toBeVisible()
    await expect(thing.locator('[data-spot]')).toHaveCount(spots)
    if (level >= 4) await expect(thing.locator(level === 5 && seed === 1 ? '[data-item="pipe"]' : '[data-item="pin"]').first()).toBeVisible()
    await expect(thing.locator('.katex').first()).toBeVisible()
    await expect(answers(page)).toHaveCount(4)
    await expect(answers(page).first().getByTestId('statics-choice')).toBeVisible()
    await expectCleanPage(page, `modell.${level}`)
    // erst eine falsche Wahl: eigener Text zum falschen Modell
    const count = await answers(page).count()
    for (let i = 0; i < count; i++) {
      await answers(page).nth(i).click()
      await correctFeedback(page).or(wrongFeedback(page)).waitFor()
      // gleich richtig getroffen: Die übrigen Antworten sind dann gesperrt
      if ((await wrongFeedback(page).isVisible()) || (await correctFeedback(page).isVisible())) break
    }
    if (await wrongFeedback(page).isVisible()) {
      await page.getByRole('button', { name: 'Warum ist das falsch?' }).click()
      await expect(page.getByText(/Reibung|gleiten|Bolzen|drehen|einbetoniert|Richtung|Kette|Strebe|Lagergrößen|Last|Gelenk|Verbindung/).first()).toBeVisible()
    }
    await solveWholeTask(page)
    const result = page.getByRole('figure', { name: 'Freikörperbild mit den Lagerkräften' })
    await expect(result.locator('[data-reaction]').first()).toBeVisible()
    await page.getByTestId('release-play').click()
    await expect(result).toHaveAttribute('data-release', 'done', { timeout: 6000 })
    await expectCleanPage(page, `modell.${level} fertig`)
    expect(errors).toEqual([])
  })

test('Vom echten Ding zum Modell: Lernkarten mit Bild des Dings', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/karten/mechanik/tm-modell')
  await expect(page.getByRole('heading', { name: 'Vom echten Ding zum Modell' })).toBeVisible()
  await expect(page.locator('[data-testid="statics"][data-thing]').first()).toBeVisible()
  await expectCleanPage(page, 'Lernkarte Modell')
  // Schritt 2d-2a: Karte zu Dingen aus mehreren Teilen
  await page.goto('./#/karten/mechanik/tm-modell-teile')
  await expect(page.getByRole('heading', { name: 'Echte Dinge aus mehreren Teilen' })).toBeVisible()
  await expect(page.locator('[data-testid="statics"][data-thing]').first()).toBeVisible()
  await expectCleanPage(page, 'Lernkarte Modell mehrere Teile')
  expect(errors).toEqual([])
})

// Frei (Schritt 2d-2b): erst je Stelle ein Lager wählen (sechs Kacheln, ab Stufe 4 je Verbindung vier), dann Pfeile setzen
const pick = (page: Page, group: string, option: string) => page.locator(`[data-pick-group="${group}"] [data-pick="${option}"]`)
const check = (page: Page) => page.getByRole('button', { name: 'Prüfen', exact: true }).click()

test('Vom echten Ding zum Modell frei, Stufe 2: Lager wählen mit typischem Fehler, dann Pfeile setzen', async ({ page }) => {
  test.setTimeout(90_000)
  const errors = collectErrors(page)
  // Leiter: A Fuß auf rauem Boden (Festlager), B oberes Ende an der glatten Wand
  await page.goto('./#/frei/tm-frei/modell.2-6')
  await expect(page.getByText('Mach aus dem echten Ding ein Modell und schneide es frei', { exact: true })).toBeVisible()
  await expect(page.locator('[data-testid="statics"][data-thing]')).toBeVisible()
  await expect(page.getByTestId('arrow-palette')).toHaveCount(0)
  const palette = page.getByTestId('pick-palette')
  await expect(palette.locator('fieldset')).toHaveCount(2)
  await expect(palette.locator('[data-pick-group="A"] [data-pick]')).toHaveCount(6)
  await expect(palette.locator('[data-icon="fest"]').first()).toBeVisible()
  await expectCleanPage(page, 'Lager wählen leer')
  await check(page)
  await expect(page.getByText('Noch nichts gewählt.')).toBeVisible()
  // erst nur B: „Bisher richtig“, A gelb markiert
  await pick(page, 'B', 'glatt').click()
  await expect(pick(page, 'B', 'glatt')).toHaveAttribute('aria-checked', 'true')
  await check(page)
  await expect(page.getByText('Bisher richtig.')).toBeVisible()
  await expect(page.locator('[data-pick-group="A"][data-marked="amber"]')).toHaveCount(1)
  // der raue Boden als glatte Fläche ist der typische Fehler
  await pick(page, 'A', 'glatt').click()
  await check(page)
  await expect(page.getByText('Typischer Fehler: Rauer Boden mit nur einer Kraft modelliert.')).toBeVisible()
  await expect(page.locator('[data-pick-group="A"][data-marked="red"]')).toHaveCount(1)
  await page.getByRole('button', { name: 'Warum ist das falsch?' }).click()
  await expect(page.getByText(/Reibung/).first()).toBeVisible()
  await expectCleanPage(page, 'Lager wählen falsch')
  // richtig: Festlager in A, an der glatten Wand gilt auch das Loslager
  await pick(page, 'A', 'fest').click()
  await pick(page, 'B', 'los').click()
  await check(page)
  await expect(page.getByText('Modell richtig.')).toBeVisible()
  await expect(page.getByText(/gilt Loslager wie glatte Fläche/)).toBeVisible()
  await expect(pick(page, 'A', 'fest')).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Prüfen', exact: true })).toHaveCount(0)
  await expectCleanPage(page, 'Modell richtig')
  await page.getByRole('button', { name: 'Weiter: Pfeile setzen' }).click()
  // jetzt das Modell im Bild und die Pfeile darunter
  const figure = page.getByRole('figure', { name: 'Dein Freikörperbild' })
  await expect(figure).toBeVisible()
  await expect(page.getByTestId('pick-palette')).toHaveCount(0)
  await expect(page.getByTestId('arrow-palette').locator('fieldset')).toHaveCount(2)
  await expect(page.getByText(/Das Modell: Festlager in/)).toBeVisible()
  await tapTile(page, 'A:h')
  await tapTile(page, 'A:v')
  await setTile(page, 'B:h', 'nach links')
  await expect(figure.locator('[data-reaction]')).toHaveCount(3)
  await check(page)
  await expect(correctFeedback(page)).toBeVisible()
  await expect(page.getByTestId('release-play')).toBeVisible()
  await expectCleanPage(page, 'Pfeile am Modell richtig')
  // Lösungsweg: erst das Modell, dann je Stelle die Kräfte
  await page.getByRole('button', { name: 'Lösungsweg ansehen' }).click()
  const path = page.getByRole('region', { name: 'Lösungsweg' })
  await expect(path.getByText('Modell', { exact: true }).first()).toBeVisible()
  expect(errors).toEqual([])
})

test('Vom echten Ding zum Modell frei, Stufe 4: Gelenk als feste Ecke, dann Teile freischneiden', async ({ page }) => {
  test.setTimeout(90_000)
  const errors = collectErrors(page)
  // Brücke über zwei Felder: A Lagerbock mit Bolzen, B und C Rollen, G Bolzen zwischen den beiden Teilen der Fahrbahn
  await page.goto('./#/frei/tm-frei/modell.4-1')
  await expect(page.getByTestId('pick-section')).toHaveText(['Lager', 'Verbindungen zwischen den Teilen'])
  await expect(page.locator('[data-pick-group="G"] [data-pick]')).toHaveCount(4)
  const wrong: readonly (readonly [string, string])[] = [
    ['A', 'fest'],
    ['B', 'los'],
    ['C', 'los'],
    ['G', 'starr'],
  ]
  for (const [g, o] of wrong) await pick(page, g, o).click()
  await check(page)
  await expect(page.getByText('Typischer Fehler: Gelenk als feste Verbindung.')).toBeVisible()
  await expect(page.getByText(/Er steckt in .*stimmt es\./)).toBeVisible()
  await expectCleanPage(page, 'Gelenk als feste Ecke')
  await pick(page, 'G', 'gelenk').click()
  await check(page)
  await expect(page.getByText('Modell richtig.')).toBeVisible()
  await page.getByRole('button', { name: 'Weiter: Pfeile setzen' }).click()
  await expect(page.getByTestId('arrow-section')).toHaveText(['Linker Teil', 'Rechter Teil'])
  const ids = ['A:h', 'A:v', 'B:v', 'G@0:h', 'G@0:v', 'C:v']
  for (const id of ids) await tapTile(page, id)
  await setTile(page, 'G@1:h', 'nach links')
  await setTile(page, 'G@1:v', 'nach unten')
  await check(page)
  await expect(correctFeedback(page)).toBeVisible()
  await expectCleanPage(page, 'Teile am Modell richtig')
  expect(errors).toEqual([])
})

// Statische Bestimmtheit (Schritt 3a): Aufgaben aller Stufen lösen; bei beweglichen Tragwerken „So wackelt es“ abspielen (das
// bewegte Tragwerk erscheint, am Ende gestrichelt), bei Ausnahmefällen mit Wirkungslinien bzw. Gerade gestrichelte Hilfslinien
for (const [id, moving, guides] of [
  ['bestimmt.1-6', false, false],
  ['bestimmt.1-3', true, false],
  ['bestimmt.2-3', true, false],
  ['bestimmt.2-1', true, true],
  ['bestimmt.3-2', false, false],
  ['bestimmt.4-4', true, true],
  ['bestimmt.4-7', true, false],
  ['bestimmt.5-1', false, false],
] as const)
  test(`Statische Bestimmtheit ${id}: abzählen, urteilen${moving ? ', „So wackelt es“' : ''}`, async ({ page }) => {
    test.setTimeout(90_000)
    const errors = collectErrors(page)
    await page.goto(`./#/ueben/tm-lager/${id}`)
    const figure = page.getByTestId('statics')
    await expect(figure).toHaveCount(1)
    await expect(figure.locator('.katex').first()).toBeVisible()
    await expect(figure.locator('[data-load]')).toHaveCount(0)
    await expect(page.getByText('Lasten spielen dafür keine Rolle', { exact: false })).toBeVisible()
    await expectCleanPage(page, id)
    await solveWholeTask(page)
    const result = page.locator('[data-testid="statics"][data-kind="planar"]').last()
    await expect(result).toBeVisible()
    await expect(page.getByTestId('wobble-play')).toHaveCount(moving ? 1 : 0)
    if (guides) await expect(result.locator('[data-guide]').first()).toBeAttached()
    else await expect(result.locator('[data-guide]')).toHaveCount(0)
    if (moving) {
      await expect(result).toHaveAttribute('data-wobble', 'idle')
      await page.getByTestId('wobble-play').click()
      await expect(result.locator('[data-wobble-shape]')).toHaveCount(1)
      await expect(result).toHaveAttribute('data-wobble', 'done', { timeout: 6000 })
      await expect(page.getByText(/Gestrichelt: so weit ausgelenkt/)).toBeVisible()
    }
    await expectCleanPage(page, `${id} fertig`)
    expect(errors).toEqual([])
  })

test('Statische Bestimmtheit: falsches Urteil zeigt „Warum ist das falsch?“, frei geht es geführt', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/ueben/tm-lager/bestimmt.2-3')
  await expect(answers(page)).toHaveCount(4)
  await solveStep(page)
  await page.getByRole('button', { name: 'Weiter' }).click()
  await expect(answers(page).filter({ hasText: 'statisch und kinematisch bestimmt' })).toHaveCount(1)
  // „statisch und kinematisch bestimmt“ übersieht hier den Ausnahmefall
  await answers(page).filter({ hasText: 'statisch und kinematisch bestimmt' }).click()
  await expect(wrongFeedback(page)).toBeVisible()
  await page.getByRole('button', { name: 'Warum ist das falsch?' }).click()
  await expect(page.getByText(/notwendige/).first()).toBeVisible()
  await expectCleanPage(page, 'bestimmt.2-3 falsch')
  // im freien Modus dieselbe Aufgabe geführt
  await page.goto('./#/frei/tm-lager/bestimmt.2-3')
  await expect(answers(page)).toHaveCount(4)
  expect(errors).toEqual([])
})

test('Lernkarten „Statische Bestimmtheit“ und „Beweglich trotz genug Lagern“ mit Beispiel und „So wackelt es“', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/karten/mechanik/tm-bestimmt')
  await expect(page.getByRole('heading', { name: 'Statische Bestimmtheit: abzählen' })).toBeVisible()
  await expect(page.locator('[data-testid="statics"][data-kind="planar"]').first()).toBeVisible()
  await expectCleanPage(page, 'Karte Bestimmtheit')
  await page.goto('./#/karten/mechanik/tm-kinematisch')
  await expect(page.getByRole('heading', { name: 'Beweglich trotz genug Lagern' })).toBeVisible()
  await page.getByTestId('wobble-play').first().click()
  await expect(page.locator('[data-wobble="done"]').first()).toBeVisible({ timeout: 6000 })
  await expectCleanPage(page, 'Karte Ausnahmefälle')
  expect(errors).toEqual([])
})

// Mehrteilig mit Gelenk (Schritt 3b): geführt lösen (Dreigelenkrahmen mit Gleichungssystem, Gelenkrahmen mit Pendelstütze), Bild
// mit Gelenk, am Ende die getrennten Teile mit „Lager lösen“; frei mit Folgefehler und „gleich gerichtet“; Lernkarte
for (const [id, system] of [
  ['mehrteilig.4-13', true],
  ['mehrteilig.4-3', false],
] as const)
  test(`Mehrteilig mit Gelenk ${id}: abzählen, trennen, Gleichungen${system ? ' als System' : ''}, Gelenkkräfte, Probe`, async ({ page }) => {
    test.setTimeout(90_000)
    const errors = collectErrors(page)
    await page.goto(`./#/ueben/tm-lager/${id}`)
    const figure = page.getByTestId('statics')
    await expect(figure).toHaveCount(1)
    await expect(figure.locator('[data-hinge]')).toHaveCount(1)
    await expect(page.getByText('Lässt sich das Tragwerk mit dem Gleichgewicht allein berechnen?')).toBeVisible()
    await expectCleanPage(page, id)
    await solveWholeTask(page)
    await expect(page.getByText(/^Lager- und Gelenkkräfte/)).toBeVisible()
    await expect(page.getByText(/am rechten Teil in positiver Achsrichtung|am linken Teil in positiver Achsrichtung/)).toBeVisible()
    await expect(page.getByTestId('release-play')).toBeVisible()
    await expectCleanPage(page, `${id} fertig`)
    expect(errors).toEqual([])
  })

test('Mehrteilig mit Gelenk frei: Folgefehler, Gelenkkraft gleich gerichtet, dann richtig', async ({ page }) => {
  test.setTimeout(90_000)
  const errors = collectErrors(page)
  // Dreigelenkbogen: F_By = 2,55; F_Bx = −1,55; F_Ay = 5,45; F_Ax = 1,55; F_Gx = −1,55; F_Gy = 0,55
  await page.goto('./#/frei/tm-lager/mehrteilig.4-22')
  await expect(page.locator('math-field[data-ready]')).toHaveCount(6)
  await expectCleanPage(page, 'mehrteilig frei')
  // F_By falsch (3,05), alles andere damit richtig weitergerechnet (2,65 hieße nur „Fast: Prüfe deine Rundung“)
  for (const [i, v] of ['3,05', '-2,05', '4,95', '2,05', '-2,05', '1,05'].entries()) await typeInto(page, `Dein Ergebnis von Teil ${i + 1}`, v)
  await page.getByRole('button', { name: 'Prüfen', exact: true }).click()
  await expect(page.getByText(/richtig weitergerechnet/)).toBeVisible()
  await expect(page.locator('[data-testid="entry"][data-marked]')).toHaveCount(1)
  // alles richtig, nur F_Gx mit dem Vorzeichen des anderen Teils
  for (const [i, v] of ['2,55', '-1,55', '5,45', '1,55', '1,55', '0,55'].entries()) await typeInto(page, `Dein Ergebnis von Teil ${i + 1}`, v)
  await page.getByRole('button', { name: 'Prüfen', exact: true }).click()
  await expect(page.getByText('Typischer Fehler: Kräfte zwischen zwei Teilen gleich gerichtet.')).toBeVisible()
  await typeInto(page, 'Dein Ergebnis von Teil 5', '-1,55')
  await page.getByRole('button', { name: 'Prüfen', exact: true }).click()
  await expect(page.getByText('Richtig!', { exact: true })).toBeVisible()
  await expectCleanPage(page, 'mehrteilig frei gelöst')
  expect(errors).toEqual([])
})

// Stufe 5 (Schritt 3c-1): mit Buchstaben, Gelenkträger mit Streckenlast über dem Gelenk; Maßkette in a, am Ende die getrennten Teile
test('Mehrteilig mit Gelenk Stufe 5, mehrteilig.5-14: Streckenlast über dem Gelenk, mit Buchstaben gelöst', async ({ page }) => {
  test.setTimeout(90_000)
  const errors = collectErrors(page)
  await page.goto('./#/ueben/tm-lager/mehrteilig.5-14')
  const figure = page.locator('[data-testid="statics"][data-kind="planar"]')
  await expect(figure).toHaveCount(1)
  await expect(figure.locator('[data-hinge]')).toHaveCount(1)
  await expect(figure.locator('tspan').first()).toHaveText(/a$/)
  await expectCleanPage(page, 'mehrteilig.5-14')
  await solveStep(page)
  await page.getByRole('button', { name: 'Weiter' }).click()
  await solveStep(page)
  await page.getByRole('button', { name: 'Weiter' }).click()
  await expect(page.getByText('Die Streckenlast reicht über das Gelenk.', { exact: false })).toBeVisible()
  await expectCleanPage(page, 'mehrteilig.5-14 Streckenlast')
  await solveWholeTask(page)
  await expect(page.getByText(/^Lager- und Gelenkkräfte/)).toBeVisible()
  await expect(page.getByTestId('release-play')).toBeVisible()
  await expectCleanPage(page, 'mehrteilig.5-14 fertig')
  expect(errors).toEqual([])
})

test('Mehrteilig mit Gelenk Stufe 5 frei: Folgefehler, Gelenkkraft gleich gerichtet, dann richtig', async ({ page }) => {
  test.setTimeout(90_000)
  const errors = collectErrors(page)
  // Dreigelenkbogen: F_By = 3F, F_Bx = −2F, F_Ay = 3F, F_Ax = 2F, F_Gx = −2F, F_Gy = F (Nummer 212 ist seit Schritt 3c-2a eine
  // Stehleiter)
  await page.goto('./#/frei/tm-lager/mehrteilig.5-260')
  await expect(page.locator('math-field[data-ready]')).toHaveCount(6)
  await expectCleanPage(page, 'mehrteilig frei Stufe 5')
  // F_By falsch (4F), alles andere damit richtig weitergerechnet
  for (const [i, v] of ['4F', '-3F', '2F', '3F', '-3F', '2F'].entries()) await typeInto(page, `Dein Ergebnis von Teil ${i + 1}`, v)
  await page.getByRole('button', { name: 'Prüfen', exact: true }).click()
  await expect(page.getByText(/richtig weitergerechnet/)).toBeVisible()
  await expect(page.locator('[data-testid="entry"][data-marked]')).toHaveCount(1)
  // alles richtig, nur F_Gx mit dem Vorzeichen des anderen Teils
  for (const [i, v] of ['3F', '-2F', '3F', '2F', '2F', 'F'].entries()) await typeInto(page, `Dein Ergebnis von Teil ${i + 1}`, v)
  await page.getByRole('button', { name: 'Prüfen', exact: true }).click()
  await expect(page.getByText('Typischer Fehler: Kräfte zwischen zwei Teilen gleich gerichtet.')).toBeVisible()
  await typeInto(page, 'Dein Ergebnis von Teil 5', '-2F')
  await page.getByRole('button', { name: 'Prüfen', exact: true }).click()
  await expect(page.getByText('Richtig!', { exact: true })).toBeVisible()
  await expectCleanPage(page, 'mehrteilig frei Stufe 5 gelöst')
  expect(errors).toEqual([])
})

// Stehleiter mit Seil (Schritt 3c-2a): an der ganzen Leiter um einen Fuß, dann am Schenkel um G für die Seilkraft; Maßkette in a
test('Mehrteilig Stufe 5, mehrteilig.5-18: Stehleiter mit Seil, mit Buchstaben gelöst', async ({ page }) => {
  test.setTimeout(90_000)
  const errors = collectErrors(page)
  await page.goto('./#/ueben/tm-lager/mehrteilig.5-18')
  const figure = page.locator('[data-testid="statics"][data-kind="planar"]')
  await expect(figure).toHaveCount(1)
  await expect(figure.locator('[data-hinge]')).toHaveCount(1)
  await expect(figure.locator('[data-tie]')).toHaveCount(1)
  await expect(page.getByText('Berechne die Kräfte an der Stehleiter allgemein (mit Buchstaben)')).toBeVisible()
  await expectCleanPage(page, 'mehrteilig.5-18 Stehleiter')
  await solveStep(page)
  await page.getByRole('button', { name: 'Weiter' }).click()
  await expect(page.getByText('Womit anfangen?')).toBeVisible()
  await expectCleanPage(page, 'mehrteilig.5-18 Start')
  await solveWholeTask(page)
  await expect(page.getByText(/^Kräfte an der Stehleiter/)).toBeVisible()
  await expectCleanPage(page, 'mehrteilig.5-18 fertig')
  expect(errors).toEqual([])
})

// frei: fünf Terme mit Brüchen (F_A = 4/3 F, F_B = 2/3 F, S = 1/2 F, F_Gx = −1/2 F, F_Gy = 2/3 F)
test('Mehrteilig Stufe 5 frei, Stehleiter: Gelenkkraft gleich gerichtet, dann richtig', async ({ page }) => {
  test.setTimeout(90_000)
  const errors = collectErrors(page)
  await page.goto('./#/frei/tm-lager/mehrteilig.5-18')
  await expect(page.locator('math-field[data-ready]')).toHaveCount(5)
  await expectCleanPage(page, 'Stehleiter frei')
  // im Bruch erst mit „ArrowRight“ aus dem Nenner hinaus, dann F
  const typeTerm = async (i: number, fraction: string) => {
    await typeInto(page, `Dein Ergebnis von Teil ${i}`, fraction)
    await page.keyboard.press('ArrowRight')
    await page.keyboard.type('F')
  }
  for (const [i, v] of ['4/3', '2/3', '1/2', '1/2', '2/3'].entries()) await typeTerm(i + 1, v)
  await page.getByRole('button', { name: 'Prüfen', exact: true }).click()
  await expect(page.getByText('Typischer Fehler: Kräfte zwischen zwei Teilen gleich gerichtet.')).toBeVisible()
  await typeTerm(4, '-1/2')
  await page.getByRole('button', { name: 'Prüfen', exact: true }).click()
  await expect(page.getByText('Richtig!', { exact: true })).toBeVisible()
  await expectCleanPage(page, 'Stehleiter frei gelöst')
  expect(errors).toEqual([])
})

// Drei Teile mit schrägem Loslager (Schritt 3c-2b): erst abzählen, dann den eingehängten Teil freischneiden und um H rechnen, dann
// den Rest wie bei zwei Teilen; im Bild beide Gelenke, Maßkette in a
test('Mehrteilig Stufe 5, mehrteilig.5-76: drei Teile mit schrägem Loslager, mit Buchstaben gelöst', async ({ page }) => {
  test.setTimeout(120_000)
  const errors = collectErrors(page)
  await page.goto('./#/ueben/tm-lager/mehrteilig.5-76')
  const figure = page.locator('[data-testid="statics"][data-kind="planar"]')
  await expect(figure).toHaveCount(1)
  await expect(figure.locator('[data-hinge]')).toHaveCount(2)
  await expect(figure.locator('tspan').first()).toHaveText(/a$/)
  await expect(page.getByText('Berechne die Lager- und Gelenkkräfte allgemein (mit Buchstaben)')).toBeVisible()
  await expectCleanPage(page, 'mehrteilig.5-76 drei Teile')
  await solveStep(page)
  await page.getByRole('button', { name: 'Weiter' }).click()
  await expect(page.getByText('Eingehängten Teil freischneiden')).toBeVisible()
  await expectCleanPage(page, 'mehrteilig.5-76 eingehängter Teil')
  await solveWholeTask(page)
  await expect(page.getByText(/^Lager- und Gelenkkräfte/)).toBeVisible()
  await expectCleanPage(page, 'mehrteilig.5-76 fertig')
  expect(errors).toEqual([])
})

// frei: neun Terme mit Brüchen (F_C = 5/8 F, F_Hx = 3/8 F, F_Hy = −1/2 F, F_By = 25/8 F, F_Bx = −3/4 F, F_Ay = F_Ax = F_Gx = F_Gy = 3/8 F)
test('Mehrteilig Stufe 5 frei, drei Teile: Gelenkkraft in H gleich gerichtet, dann richtig', async ({ page }) => {
  test.setTimeout(120_000)
  const errors = collectErrors(page)
  await page.goto('./#/frei/tm-lager/mehrteilig.5-3')
  await expect(page.locator('math-field[data-ready]')).toHaveCount(9)
  await expectCleanPage(page, 'drei Teile frei')
  // im Bruch erst mit „ArrowRight“ aus dem Nenner hinaus, dann F
  const typeTerm = async (i: number, fraction: string) => {
    await typeInto(page, `Dein Ergebnis von Teil ${i}`, fraction)
    await page.keyboard.press('ArrowRight')
    await page.keyboard.type('F')
  }
  for (const [i, v] of ['5/8', '-3/8', '-1/2', '25/8', '-3/4', '3/8', '3/8', '3/8', '3/8'].entries()) await typeTerm(i + 1, v)
  await page.getByRole('button', { name: 'Prüfen', exact: true }).click()
  await expect(page.getByText('Typischer Fehler: Kräfte zwischen zwei Teilen gleich gerichtet.')).toBeVisible()
  await expect(page.locator('[data-testid="entry"][data-marked]')).toHaveCount(1)
  await typeTerm(2, '3/8')
  await page.getByRole('button', { name: 'Prüfen', exact: true }).click()
  await expect(page.getByText('Richtig!', { exact: true })).toBeVisible()
  await expectCleanPage(page, 'drei Teile frei gelöst')
  expect(errors).toEqual([])
})

test('Lernkarte „Mehrteilige Tragwerke berechnen“ mit Beispiel', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/karten/mechanik/tm-mehrteilig')
  await expect(page.getByRole('heading', { name: 'Mehrteilige Tragwerke berechnen' })).toBeVisible()
  await expect(page.locator('[data-testid="statics"][data-kind="planar"] [data-hinge]').first()).toBeAttached()
  await expectCleanPage(page, 'Karte mehrteilig')
  expect(errors).toEqual([])
})

// Ausnahmewinkel (Schritt 3c-3): geführt lösen mit Pendelstütze an einem Teil, schrägem Loslager und zwei Teilen mit Gelenk; am Ende
// „So wackelt es“ und das Bild zum Drehen mit Kurve; frei mit typischem Fehler; Lernkarte
for (const [id, slider, goal] of [
  ['ausnahmewinkel.5-1', 'Stütze drehen', '45'],
  ['ausnahmewinkel.5-3', 'Gleitfläche neigen', '33.7'],
  ['ausnahmewinkel.5-8', 'Stütze drehen', ''],
] as const)
  test(`Ausnahmewinkel ${id}: Matrix, Determinante, Winkel, „So wackelt es“ und selbst drehen`, async ({ page }) => {
    test.setTimeout(90_000)
    const errors = collectErrors(page)
    await page.goto(`./#/ueben/tm-lager/${id}`)
    await expect(page.getByTestId('statics').first().locator('.katex').first()).toBeVisible()
    await expect(page.getByTestId('angle-figure')).toHaveCount(0)
    await expectCleanPage(page, id)
    await solveWholeTask(page)
    await expectCleanPage(page, `${id} fertig`)
    const result = page.locator('[data-testid="statics"][data-wobble]').first()
    await expect(result.locator('[data-guide]').first()).toBeAttached()
    await page.getByTestId('wobble-play').click()
    await expect(result).toHaveAttribute('data-wobble', 'done', { timeout: 6000 })
    // Bild zum Anfassen: erst fest, auf Knopfdruck zum Ausnahmewinkel, mit dem Regler wieder weg
    const figure = page.getByTestId('angle-figure')
    await expect(figure).toHaveAttribute('data-hit', 'false')
    await expect(figure.locator('[data-curve]').first()).toBeAttached()
    await expect(figure.locator('[data-point]')).toHaveCount(1)
    await figure.getByRole('button', { name: 'Zum Ausnahmewinkel drehen' }).click()
    await expect(figure).toHaveAttribute('data-hit', 'true', { timeout: 8000 })
    await expect(figure).toHaveAttribute('data-running', 'false', { timeout: 8000 })
    if (goal) await expect(figure).toHaveAttribute('data-deg', goal)
    await expect(page.getByTestId('angle-readout')).toContainText('beweglich')
    await expect(figure.locator('[data-point]')).toHaveCount(0)
    await expectCleanPage(page, `${id} beim Ausnahmewinkel`)
    await figure.getByLabel(slider).fill('0')
    await expect(figure).toHaveAttribute('data-deg', '0')
    await expect(figure).toHaveAttribute('data-hit', 'false')
    await expect(figure.locator('[data-point]')).toHaveCount(1)
    await expectCleanPage(page, `${id} bei 0 Grad`)
    expect(errors).toEqual([])
  })

test('Ausnahmewinkel frei: Kehrwert beim Tangens, dann richtig mit dem Bild zum Drehen', async ({ page }) => {
  test.setTimeout(90_000)
  const errors = collectErrors(page)
  // φ₀ = arctan 2/3 = 33,7°; F_B(30°) = 25,86 F
  await page.goto('./#/frei/tm-lager/ausnahmewinkel.5-3')
  await expect(page.locator('math-field[data-ready]')).toHaveCount(2)
  await expectCleanPage(page, 'Ausnahmewinkel frei')
  await typeInto(page, 'Dein Ergebnis von Teil 1', '56,3')
  await typeInto(page, 'Dein Ergebnis von Teil 2', '25,86')
  await page.getByRole('button', { name: 'Prüfen', exact: true }).click()
  await expect(page.getByText('Typischer Fehler: Kehrwert beim Tangens.')).toBeVisible()
  await expect(page.locator('[data-testid="entry"][data-marked]')).toHaveCount(1)
  await typeInto(page, 'Dein Ergebnis von Teil 1', '33,7')
  await page.getByRole('button', { name: 'Prüfen', exact: true }).click()
  await expect(page.getByText('Richtig!', { exact: true })).toBeVisible()
  await expect(page.getByTestId('angle-figure')).toBeVisible()
  await expectCleanPage(page, 'Ausnahmewinkel frei gelöst')
  expect(errors).toEqual([])
})

test('Lernkarte „Ausnahmewinkel“ mit Beispiel und Bild zum Drehen', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/karten/mechanik/tm-ausnahmewinkel')
  await expect(page.getByRole('heading', { name: /^Ausnahmewinkel/ }).first()).toBeVisible()
  await expect(page.getByTestId('angle-figure').first()).toBeVisible()
  await expectCleanPage(page, 'Karte Ausnahmewinkel')
  expect(errors).toEqual([])
})
