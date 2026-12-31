import { type Locator, type Page, expect, test } from '@playwright/test'
import { examState, gradeExam, itemsOf, openAnswer, sequenceAnswer, totalPoints, withAnswer } from '../src/engine/exam/grade.ts'
import type { ExamAnswers, ExamItem, ExamItemBuild, ExamTask } from '../src/engine/exam/types.ts'
import { answersOf, gradeMock } from '../src/engine/exam/mock.ts'
import { KON_EXAM_TASKS } from '../src/engine/kon/exam/index.ts'
import { KON_FV_MOCK, konMockExam } from '../src/engine/kon/exam/mock.ts'

// Klausurmodus in Konstruktion 1 (M15 Schritt 4, Aufgabe 9 seit Schritt 5, Aufgabe 11 seit Schritt 6, Aufgabe 7 seit Schritt 7, Aufgabe 6 seit Schritt 8, Aufgabe 5 und Probeklausur seit Schritt 9): Klausur-Karte, Klausur-Überblick, Klausuraufgaben mit offenen Antworten (nach der
// Abgabe Stichpunkte abhaken), Bildern zum Ordnen, eingetippten Beträgen und Folgefehlern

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

// erste Nummer, deren Aufgabe passt
function seedWhere(no: number, fits: (items: readonly ExamItem[], task: ExamTask) => boolean): number {
  for (let seed = 1; seed < 400; seed++) {
    const task = KON_EXAM_TASKS[no](seed)
    if (fits(itemsOf(task), task)) return seed
  }
  throw new Error(`Keine passende Aufgabe ${no}`)
}

const buildOf = (task: ExamTask, answers: ExamAnswers, id: string) => examState(task, answers).find((s) => s.item.id === id)!.build!

// eine Frage auf der Seite beantworten; option: Id der Antwort, order: eigene Reihenfolge
async function answerItem(box: Locator, build: ExamItemBuild, { option = build.expected, order = build.sequence?.order }: { option?: string; order?: readonly string[] } = {}): Promise<string> {
  if (build.open) {
    await box.getByRole('button', { name: 'Auf Papier beantwortet' }).click()
    return openAnswer([])
  }
  if (build.sequence) {
    for (const id of order!) await box.locator(`[data-item="${id}"]`).click()
    return sequenceAnswer(order!)
  }
  const reveal = box.getByRole('button', { name: 'Auf Papier gelöst, Antworten zeigen' })
  if (await reveal.isVisible()) await reveal.click()
  await box.getByRole('group', { name: 'Antworten' }).getByRole('button').nth(build.options.findIndex((o) => o.id === option)).click()
  return option
}

async function openTask(page: Page, no: number, seed: number): Promise<ExamTask> {
  const task = KON_EXAM_TASKS[no](seed)
  await page.goto(`./#/klausur/konstruktion/aufgabe/${no}/${seed}`)
  await expect(page.getByRole('heading', { name: task.title, level: 1 })).toBeVisible()
  await expectCleanPage(page, `Aufgabe ${no}/${seed}`)
  return task
}

test('Klausur-Karte, Klausur-Überblick und Klausuraufgaben im Gebiet', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/fach/konstruktion')
  const card = page.getByRole('region', { name: 'Klausur' })
  await expect(card.getByText('nichts fällig')).toBeVisible()
  await expect(page.getByText(/^Demnächst/)).toHaveCount(0)
  await card.getByRole('link', { name: /Klausur-Überblick/ }).click()
  await expect(page).toHaveURL(/#\/klausur\/konstruktion$/)
  await expect(page.getByTestId('plan-estimated')).toHaveText('Bauplan geschätzt: Die Prüfung kann anders aussehen.')
  await expect(page.getByRole('link', { name: /^Klausuraufgabe \d+ üben$/ })).toHaveCount(11)
  await expect(page.getByRole('listitem', { name: 'Klausuraufgabe 8', exact: true })).toContainText('kommt noch')
  await expectCleanPage(page, 'Überblick')
  await page.getByRole('listitem', { name: 'Klausuraufgabe 12', exact: true }).getByRole('link', { name: 'Themen üben' }).click()
  await expect(page).toHaveURL(/#\/mischen\/konstruktion$/)
  await expect(page.getByRole('checkbox', { name: 'Montagegerecht gestalten', exact: true })).toBeChecked()
  await expect(page.getByRole('checkbox', { name: 'Kosten und Wirtschaftlichkeit', exact: true })).not.toBeChecked()

  await page.goto('./#/gebiet/kon-urformen')
  const tasks = page.getByRole('region', { name: 'Klausuraufgaben aus diesem Gebiet' })
  await expect(tasks.getByRole('listitem')).toHaveCount(4)
  await expect(tasks.getByRole('link', { name: /Klausuraufgabe 4 üben/ })).toHaveAttribute('href', '#/klausur/konstruktion/aufgabe/4')
  await expectCleanPage(page, 'Gebiet')
  expect(errors).toEqual([])
})

test('Offene Antwort: auf Papier, nach der Abgabe Stichpunkte abhaken, Punkte in der Auswertung', async ({ page }) => {
  const errors = collectErrors(page)
  // eine Skizze zum Selbstzeichnen, die Musterlösung ist ein Bild
  const seed = seedWhere(1, (items) => items[0].points === 3)
  const task = await openTask(page, 1, seed)
  const boxes = page.getByTestId('exam-item')
  let answers: ExamAnswers = {}
  for (const [i, item] of itemsOf(task).entries()) answers = withAnswer(task, answers, item.id, await answerItem(boxes.nth(i), buildOf(task, answers, item.id)))
  // vor der Abgabe steht nichts von der Musterlösung da
  await expect(page.getByTestId('key-points')).toHaveCount(0)
  await page.getByRole('button', { name: 'Abgeben', exact: true }).click()

  const open = itemsOf(task).filter((x) => buildOf(task, answers, x.id).open)
  const checks = page.getByTestId('key-points')
  await expect(checks).toHaveCount(open.length)
  await expect(page.getByTestId('exam-score')).toHaveCount(0)
  await expectCleanPage(page, 'Stichpunkte')
  // bei der Skizze fehlt der letzte Stichpunkt, sonst steht alles da
  for (const [i, item] of open.entries()) {
    const { keys } = buildOf(task, answers, item.id).open!
    const ticked = i === 0 ? keys.slice(0, -1) : keys
    for (const k of ticked) await checks.nth(i).getByRole('checkbox').nth(keys.indexOf(k)).check()
    answers = withAnswer(task, answers, item.id, openAnswer(ticked.map((k) => k.id)))
  }
  await expect(checks.first()).toContainText('2 von 3 Punkten')
  await page.getByRole('button', { name: 'Auswertung zeigen' }).click()
  expect(gradeExam(task, answers).points).toBe(totalPoints(task) - 1)
  await expect(page.getByTestId('exam-score')).toHaveText(`${totalPoints(task) - 1} von ${totalPoints(task)} Punkten`)
  await expect(page.getByTestId('open-result')).toHaveCount(open.length)
  await expect(page.getByTestId('open-result').first()).toContainText('verläuft sie waagerecht')
  await expectCleanPage(page, 'Auswertung')
  expect(errors).toEqual([])
})

test('Elf Bilder ordnen: zwei vertauscht kosten Teilpunkte', async ({ page }) => {
  const errors = collectErrors(page)
  const seed = seedWhere(4, (items, task) => (buildOf(task, {}, items[0].id).sequence?.order.length ?? 0) === 11)
  const task = await openTask(page, 4, seed)
  const [first] = itemsOf(task)
  const box = page.getByTestId('exam-item').first()
  const build = buildOf(task, {}, first.id)
  await expect(box.locator('[data-item] svg').nth(10)).toBeVisible()
  const order = [...build.sequence!.order]
  ;[order[3], order[4]] = [order[4], order[3]]
  const answers = withAnswer(task, {}, first.id, await answerItem(box, build, { order }))
  await expect(box.getByTestId('order-number')).toHaveCount(11)
  await page.getByRole('button', { name: 'Abgeben', exact: true }).click()
  // der Rest ist offen: Die App fragt nach
  await page.getByRole('button', { name: 'Ja, abgeben' }).click()
  await expect(page.getByTestId('exam-score')).toHaveText(`${String(gradeExam(task, answers).points).replace('.', ',')} von 10 Punkten`)
  await expect(page.getByText('9 von 11 stehen am richtigen Platz')).toBeVisible()
  await expect(page.getByTestId('sequence-result')).toContainText('Deine Reihenfolge')
  await expectCleanPage(page, 'Reihenfolge')
  expect(errors).toEqual([])
})

test('Kostenvergleich: falsche Fixkosten kosten nur einen Punkt, der Rest zählt als Folgefehler', async ({ page }) => {
  const errors = collectErrors(page)
  const seed = seedWhere(2, (items) => items[0].id === 'a-fix-a' && items.some((x) => x.id === 'b-grenze'))
  const task = await openTask(page, 2, seed)
  const boxes = page.getByTestId('exam-item')
  let answers: ExamAnswers = {}
  for (const [i, item] of itemsOf(task).entries()) {
    const build = buildOf(task, answers, item.id)
    const option = i === 0 ? build.options.find((o) => o.id !== build.correct)!.id : build.expected
    answers = withAnswer(task, answers, item.id, await answerItem(boxes.nth(i), build, { option }))
  }
  await page.getByRole('button', { name: 'Abgeben', exact: true }).click()
  expect(gradeExam(task, answers).points).toBe(6)
  await expect(page.getByTestId('exam-score')).toHaveText('6 von 7 Punkten')
  await expect(page.getByText('Richtig weitergerechnet (Folgefehler)').first()).toBeVisible()
  await expect(page.getByTestId('result-figures')).toBeVisible()
  await expectCleanPage(page, 'Folgefehler')
  // die falsch beantwortete Frage zählt im Überblick
  await page.goto('./#/klausur/konstruktion')
  await expect(page.getByRole('listitem', { name: 'Klausuraufgabe 2', exact: true }).getByTestId('confidence')).not.toHaveText('noch nicht geübt')
  expect(errors).toEqual([])
})

test('Eine Frage, deren Text die Antwort davor verriete, zeigt bis dahin nur ihren Titel', async ({ page }) => {
  const errors = collectErrors(page)
  const seed = seedWhere(3, (items) => items.some((x) => x.id === 'b-speisung'))
  const task = await openTask(page, 3, seed)
  const at = itemsOf(task).findIndex((x) => x.id === 'b-speisung')
  const next = itemsOf(task)[at + 1]
  const boxes = page.getByTestId('exam-item')
  await expect(boxes.nth(at + 1)).toContainText('Zwei Maßnahmen')
  await expect(boxes.nth(at + 1)).toContainText('Kommt, sobald die Fragen davor beantwortet sind.')
  await expect(page.getByText(next.question)).toHaveCount(0)
  await boxes.nth(at).getByRole('button', { name: 'Auf Papier beantwortet' }).click()
  await expect(boxes.nth(at + 1).getByText(next.question)).toBeVisible()
  await expect(boxes.nth(at + 1).getByRole('button', { name: 'Auf Papier beantwortet' })).toBeVisible()
  await expectCleanPage(page, 'Folgefrage')
  expect(errors).toEqual([])
})

test('Blechteil: falsche Zuschnittlänge kostet nur ihre Punkte, der angebaute Schenkel zählt als Folgefehler', async ({ page }) => {
  const errors = collectErrors(page)
  const seed = seedWhere(9, (items) => items.some((x) => x.id === 'a-anbau') && items.some((x) => x.id === 'c-passt'))
  const task = await openTask(page, 9, seed)
  const boxes = page.getByTestId('exam-item')
  await expect(boxes.first().getByTestId('profile')).toBeVisible()
  let answers: ExamAnswers = {}
  for (const [i, item] of itemsOf(task).entries()) {
    const build = buildOf(task, answers, item.id)
    const option = i === 0 ? build.options.find((o) => o.id !== build.correct)!.id : build.expected
    answers = withAnswer(task, answers, item.id, await answerItem(boxes.nth(i), build, { option }))
  }
  await page.getByRole('button', { name: 'Abgeben', exact: true }).click()
  expect(gradeExam(task, answers).points).toBe(6)
  await expect(page.getByTestId('exam-score')).toHaveText('6 von 8 Punkten')
  await expect(page.getByText('Richtig weitergerechnet (Folgefehler)').first()).toBeVisible()
  await expectCleanPage(page, 'Blechteil')
  expect(errors).toEqual([])
})

test('Schweißen und Löten: falsche Nahtlänge kostet einen Punkt, Schweißgut und Ersparnis zählen als Folgefehler', async ({ page }) => {
  const errors = collectErrors(page)
  const seed = seedWhere(11, (items) => items.some((x) => x.id === 'b-gespart') && items.some((x) => x.id === 'a-ablauf'))
  const task = await openTask(page, 11, seed)
  const boxes = page.getByTestId('exam-item')
  await expect(boxes.first().getByTestId('kon-beam')).toHaveCount(4)
  let answers: ExamAnswers = {}
  for (const [i, item] of itemsOf(task).entries()) {
    const build = buildOf(task, answers, item.id)
    const option = item.id === 'b-neu' ? build.options.find((o) => o.id !== build.correct)!.id : build.expected
    answers = withAnswer(task, answers, item.id, await answerItem(boxes.nth(i), build, { option }))
  }
  await page.getByRole('button', { name: 'Abgeben', exact: true }).click()
  // offene Fragen: alle Stichpunkte stehen auf dem Papier, angehakt werden nur so viele, wie Punkte bringen
  const checks = page.getByTestId('key-points')
  for (const [i, item] of itemsOf(task).filter((x) => buildOf(task, answers, x.id).open).entries()) {
    const { keys } = buildOf(task, answers, item.id).open!
    for (const at of keys.keys()) await checks.nth(i).getByRole('checkbox').nth(at).check()
    answers = withAnswer(task, answers, item.id, openAnswer(keys.map((k) => k.id)))
  }
  await page.getByRole('button', { name: 'Auswertung zeigen' }).click()
  expect(gradeExam(task, answers).points).toBe(7)
  await expect(page.getByTestId('exam-score')).toHaveText('7 von 8 Punkten')
  await expect(page.getByText('Richtig weitergerechnet (Folgefehler)').first()).toBeVisible()
  await expectCleanPage(page, 'Schweißen und Löten')
  expect(errors).toEqual([])
})

test('Grundsätze und Nachhaltigkeit: falsche Zielkosten kosten einen Punkt, der Abstand zählt als Folgefehler', async ({ page }) => {
  const errors = collectErrors(page)
  const wrongOf = (build: ExamItemBuild) => build.options.find((o) => o.id !== build.correct)!.id
  const seed = seedWhere(7, (items, task) => {
    if (!items.some((x) => x.id === 'b-ordnen') || !items.some((x) => x.id === 'c-abstand')) return false
    // mit der falschen Antwort muss die nächste Frage ein anderes Ergebnis haben
    const answers = withAnswer(task, {}, 'c-zielkosten', wrongOf(buildOf(task, {}, 'c-zielkosten')))
    const { expected, correct } = buildOf(task, answers, 'c-abstand')
    return expected !== correct
  })
  const task = await openTask(page, 7, seed)
  const boxes = page.getByTestId('exam-item')
  let answers: ExamAnswers = {}
  for (const [i, item] of itemsOf(task).entries()) {
    // die Begründung nennt ihre Frage erst, wenn die Rangfolge steht
    if (item.id === 'b-ordnen') await expect(page.getByText(/^Warum ist es besser/)).toHaveCount(0)
    const build = buildOf(task, answers, item.id)
    answers = withAnswer(task, answers, item.id, await answerItem(boxes.nth(i), build, { option: item.id === 'c-zielkosten' ? wrongOf(build) : build.expected }))
    if (item.id === 'b-ordnen') await expect(page.getByText(/^Warum ist es besser/)).toHaveCount(1)
  }
  await page.getByRole('button', { name: 'Abgeben', exact: true }).click()
  const checks = page.getByTestId('key-points')
  for (const [i, item] of itemsOf(task).filter((x) => buildOf(task, answers, x.id).open).entries()) {
    const { keys } = buildOf(task, answers, item.id).open!
    for (const at of keys.keys()) await checks.nth(i).getByRole('checkbox').nth(at).check()
    answers = withAnswer(task, answers, item.id, openAnswer(keys.map((k) => k.id)))
  }
  await page.getByRole('button', { name: 'Auswertung zeigen' }).click()
  expect(gradeExam(task, answers).points).toBe(7)
  await expect(page.getByTestId('exam-score')).toHaveText('7 von 8 Punkten')
  await expect(page.getByText('Richtig weitergerechnet (Folgefehler)').first()).toBeVisible()
  await expectCleanPage(page, 'Grundsätze und Nachhaltigkeit')
  expect(errors).toEqual([])
})

test('Umformtechnik: falscher Umformgrad kostet einen halben Punkt, die nächste Rechnung zählt als Folgefehler', async ({ page }) => {
  const errors = collectErrors(page)
  const wrongOf = (build: ExamItemBuild) => build.options.find((o) => o.id !== build.correct)!.id
  // erste Rechnung in Teil b, danach eine zweite, deren Ergebnis davon abhängt
  let first = ''
  const seed = seedWhere(6, (items, task) => {
    const [one, two] = items.filter((x) => x.id.startsWith('b-'))
    if (!one || !two || one.points !== 0.5 || buildOf(task, {}, one.id).open) return false
    const { expected, correct } = buildOf(task, withAnswer(task, {}, one.id, wrongOf(buildOf(task, {}, one.id))), two.id)
    first = one.id
    return expected !== correct
  })
  const task = await openTask(page, 6, seed)
  const boxes = page.getByTestId('exam-item')
  let answers: ExamAnswers = {}
  for (const [i, item] of itemsOf(task).entries()) {
    const build = buildOf(task, answers, item.id)
    answers = withAnswer(task, answers, item.id, await answerItem(boxes.nth(i), build, { option: item.id === first ? wrongOf(build) : build.expected }))
  }
  await page.getByRole('button', { name: 'Abgeben', exact: true }).click()
  const open = itemsOf(task).filter((x) => buildOf(task, answers, x.id).open)
  const checks = page.getByTestId('key-points')
  for (const [i, item] of open.entries()) {
    const { keys } = buildOf(task, answers, item.id).open!
    for (const at of keys.keys()) await checks.nth(i).getByRole('checkbox').nth(at).check()
    answers = withAnswer(task, answers, item.id, openAnswer(keys.map((k) => k.id)))
  }
  if (open.length > 0) await page.getByRole('button', { name: 'Auswertung zeigen' }).click()
  expect(gradeExam(task, answers).points).toBe(4.5)
  await expect(page.getByTestId('exam-score')).toHaveText('4,5 von 5 Punkten')
  await expect(page.getByText('Richtig weitergerechnet (Folgefehler)').first()).toBeVisible()
  await expectCleanPage(page, 'Umformtechnik')
  expect(errors).toEqual([])
})

test('3D-Druck: falscher Preis der Maschine kostet einen Punkt, der Gesamtpreis zählt als Folgefehler', async ({ page }) => {
  const errors = collectErrors(page)
  const wrongOf = (build: ExamItemBuild) => build.options.find((o) => o.id !== build.correct)!.id
  const seed = seedWhere(5, (items, task) => {
    if (!items.some((x) => x.id === 'b-maschine') || !items.some((x) => x.id === 'b-gesamt') || !items.every((x) => !buildOf(task, {}, x.id)?.open)) return false
    const { expected, correct } = buildOf(task, withAnswer(task, {}, 'b-maschine', wrongOf(buildOf(task, {}, 'b-maschine'))), 'b-gesamt')
    return expected !== correct
  })
  const task = await openTask(page, 5, seed)
  const boxes = page.getByTestId('exam-item')
  let answers: ExamAnswers = {}
  for (const [i, item] of itemsOf(task).entries()) {
    const build = buildOf(task, answers, item.id)
    answers = withAnswer(task, answers, item.id, await answerItem(boxes.nth(i), build, { option: item.id === 'b-maschine' ? wrongOf(build) : build.expected }))
  }
  await page.getByRole('button', { name: 'Abgeben', exact: true }).click()
  expect(gradeExam(task, answers).points).toBe(4)
  await expect(page.getByTestId('exam-score')).toHaveText('4 von 5 Punkten')
  await expect(page.getByText('Richtig weitergerechnet (Folgefehler)').first()).toBeVisible()
  await expectCleanPage(page, '3D-Druck')
  expect(errors).toEqual([])
})

test('Probeklausur „Teil Fertigungsverfahren“: schreiben, neu laden, abgeben, Blatt vergleichen, Auswertung, Verlauf', async ({ page }) => {
  test.slow()
  const errors = collectErrors(page)
  await page.goto('./#/fach/konstruktion')
  await page.getByRole('region', { name: 'Klausur' }).getByRole('link', { name: /^Probeklausur/ }).click()
  await expect(page).toHaveURL(/#\/probeklausur\/konstruktion-fv$/)
  await expect(page.getByRole('heading', { name: 'Probeklausur' })).toBeVisible()
  await expect(page.getByText(/Diese Grenze und die Punkte je Aufgabe sind geschätzt/)).toBeVisible()
  await expectCleanPage(page, 'Deckblatt')

  // eine bestimmte Nummer schreiben: alles beantworten, in Aufgabe 1 die erste Auswahlfrage falsch
  const id = 2
  const exam = konMockExam(KON_FV_MOCK, id)
  await page.goto(`./#/probeklausur/konstruktion-fv/${id}`)
  await page.getByRole('button', { name: 'Klausur beginnen' }).click()
  await expect(page.getByRole('timer')).toHaveText(/^(45:00|44:\d\d)$/)
  // weder Periodensystem noch Formelsammlung
  await expect(page.getByRole('button', { name: 'Formelsammlung', exact: true })).toHaveCount(0)
  let sheet: Record<string, ExamAnswers> = {}
  let wrong = ''
  for (const t of exam.tasks) {
    await expect(page.getByRole('heading', { name: new RegExp(`^Aufgabe ${t.no}:`) })).toBeVisible()
    const boxes = page.getByTestId('exam-item')
    let answers: ExamAnswers = {}
    for (const [i, item] of itemsOf(t.task).entries()) {
      const build = buildOf(t.task, answers, item.id)
      let option = build.expected
      if (!wrong && !build.open && !build.sequence) {
        wrong = item.id
        option = build.options.find((o) => o.id !== build.correct)!.id
      }
      answers = withAnswer(t.task, answers, item.id, await answerItem(boxes.nth(i), build, { option }))
    }
    sheet = { ...sheet, [String(t.no)]: answers }
    await expectCleanPage(page, `Aufgabe ${t.no}`)
    if (t.no < exam.tasks.length) await page.getByRole('button', { name: `Aufgabe ${t.no + 1} →` }).click()
  }
  await page.reload()
  await expect(page.getByRole('heading', { name: /^Aufgabe 6:/ })).toBeVisible()
  await expect(page.getByTestId('key-points')).toHaveCount(0)
  // alles beantwortet: keine Rückfrage
  await page.getByRole('button', { name: 'Klausur abgeben' }).click()

  // Zwischenseite: Die Uhr steht, Stichpunkte abhaken; neu laden verliert nichts
  await expect(page.getByRole('heading', { name: 'Vergleiche dein Blatt' })).toBeVisible()
  await expect(page.getByRole('timer')).toHaveCount(0)
  await expect(page.getByTestId('mock-score')).toHaveCount(0)
  const open = exam.tasks.flatMap((t) => itemsOf(t.task).flatMap((x) => (buildOf(t.task, sheet[t.no], x.id).open ? [{ t, item: x, keys: buildOf(t.task, sheet[t.no], x.id).open!.keys }] : [])))
  const checks = page.getByTestId('key-points')
  await expect(checks).toHaveCount(open.length)
  await expectCleanPage(page, 'Vergleich')
  for (const [i, { t, item, keys }] of open.entries()) {
    // bei der ersten offenen Frage fehlt der letzte Stichpunkt
    const ticked = i === 0 ? keys.slice(0, -1) : keys
    for (const k of ticked) await checks.nth(i).getByRole('checkbox').nth(keys.indexOf(k)).check()
    sheet = { ...sheet, [String(t.no)]: withAnswer(t.task, answersOf(sheet, t), item.id, openAnswer(ticked.map((k) => k.id))) }
  }
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Vergleiche dein Blatt' })).toBeVisible()
  await expect(checks.first().getByRole('checkbox').first()).toBeChecked()
  // unterbrechen: Die Karte im Fach führt zurück zum Vergleich
  await page.getByRole('link', { name: 'Vergleich unterbrechen' }).click()
  await page.getByRole('region', { name: 'Klausur' }).getByRole('link', { name: /noch vergleichen/ }).click()
  await page.getByRole('button', { name: 'Auswertung zeigen' }).click()

  const { points } = gradeMock(exam, sheet)
  expect(points).toBeLessThan(45)
  expect(points).toBeGreaterThan(38)
  await expect(page.getByTestId('mock-score')).toHaveText(`${String(points).replace('.', ',')} von 45 Punkten`)
  await expect(page.getByTestId('mock-pass')).toContainText('geschätzt')
  await expectCleanPage(page, 'Auswertung')
  await page.goto('./#/klausur/konstruktion')
  await expect(page.getByText(new RegExp(`Zuletzt: ${String(points).replace('.', ',')} von 45 Punkten`))).toBeVisible()
  await expect(page.getByRole('listitem', { name: 'Klausuraufgabe 6', exact: true }).getByTestId('confidence')).not.toHaveText('noch nicht geübt')
  await expectCleanPage(page, 'Überblick')
  expect(errors).toEqual([])
})
