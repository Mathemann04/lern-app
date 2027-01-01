import { type Locator, type Page, expect, test } from '@playwright/test'
import { entryAnswer, examState, gradeExam, itemsOf, withAnswer } from '../src/engine/exam/grade.ts'
import type { ExamAnswers, ExamItemBuild, ExamTask } from '../src/engine/exam/types.ts'
import { mechExamTask } from '../src/engine/mechExam/index.ts'

// Klausurmodus in Technische Mechanik 1 (M11 Schritt 4a): Klausur-Karte, Klausur-Überblick mit neun Aufgaben, Klausuraufgaben 3
// „Lagerreaktionen“ und 4 „Mehrteiliges Tragwerk“ mit Freikörperbildern als Antworten, Eintippen und Folgefehlern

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

const buildOf = (task: ExamTask, answers: ExamAnswers, id: string) => examState(task, answers).find((s) => s.item.id === id)!.build!
const boxOf = (page: Page, task: ExamTask, id: string) => page.getByTestId('exam-item').nth(itemsOf(task).findIndex((i) => i.id === id))

async function choose(box: Locator, build: ExamItemBuild, option: string) {
  const reveal = box.getByRole('button', { name: 'Auf Papier gelöst, Antworten zeigen' })
  if (await reveal.isVisible()) await reveal.click()
  await box.getByRole('group', { name: 'Antworten' }).getByRole('button').nth(build.options.findIndex((o) => o.id === option)).click()
}

// alle Fragen der Reihe nach: die erwartete Antwort, außer bei pick
async function solve(page: Page, task: ExamTask, pick: Readonly<Record<string, string>> = {}): Promise<ExamAnswers> {
  let answers: ExamAnswers = {}
  for (const { id } of itemsOf(task)) {
    const build = buildOf(task, answers, id)
    const option = pick[id] ?? build.expected
    await choose(boxOf(page, task, id), build, option)
    answers = withAnswer(task, answers, id, option)
  }
  return answers
}

async function openTask(page: Page, no: number, seed: number): Promise<ExamTask> {
  const task = mechExamTask(no, seed)!
  await page.goto(`./#/klausur/mechanik/aufgabe/${no}/${seed}`)
  await expect(page.getByRole('heading', { name: task.title, level: 1 })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Aufgabe' }).locator('svg').first()).toBeVisible()
  await expectCleanPage(page, `Aufgabe ${no}/${seed}`)
  return task
}
// erste Nummer, deren Aufgabe passt
function seedWhere(no: number, fits: (task: ExamTask) => boolean): number {
  for (let seed = 1; seed < 400; seed++) if (fits(mechExamTask(no, seed)!)) return seed
  throw new Error(`Keine passende Aufgabe ${no}`)
}

test('Klausur-Karte und Klausur-Überblick: neun Aufgaben, zwei fertig, „Bausteine üben“ kreuzt passend an', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#/fach/mechanik')
  const card = page.getByRole('region', { name: 'Klausur' })
  await expect(card.getByTestId('review-due')).toHaveText(/Wiederholen5 kurze Fragen$/)
  await expect(card.getByText('Probeklausur')).toBeVisible()
  await expect(page.getByText(/^Demnächst/)).not.toContainText('Klausur-Überblick')
  await expectCleanPage(page, 'Fach')
  await card.getByRole('link', { name: /Klausur-Überblick/ }).click()
  await expect(page).toHaveURL(/#\/klausur\/mechanik$/)
  await expect(page.getByTestId('plan-estimated')).toHaveText('Bauplan geschätzt: Es liegen keine Altklausuren vor.')
  await expect(page.getByText(/^Technische Mechanik 1: 90 Minuten\./)).toContainText('Taschenrechner und Formelsammlung sind erlaubt')
  await expect(page.getByTestId('exam-task-row')).toHaveCount(9)
  await expect(page.getByRole('link', { name: /^Klausuraufgabe \d+ üben$/ })).toHaveCount(2)
  await expect(page.getByRole('listitem', { name: 'Klausuraufgabe 3', exact: true })).toContainText('Aufgabe 3 · 10 Punkte · wie Übungsblatt 11 und 12')
  await expect(page.getByRole('listitem', { name: 'Klausuraufgabe 8', exact: true })).toContainText('Klausuraufgabe kommt noch')
  await expectCleanPage(page, 'Überblick')
  await page.getByRole('listitem', { name: 'Klausuraufgabe 4', exact: true }).getByRole('link', { name: 'Bausteine üben' }).click()
  await expect(page).toHaveURL(/#\/thema\/tm-lager$|#\/.*tm-lager/)
  await expect(page.getByRole('checkbox', { name: /^Mehrteilig mit Gelenk/ })).toBeChecked()
  await expect(page.getByRole('checkbox', { name: /^Einzelkraft|^Einzelkräfte/ })).not.toBeChecked()
  expect(errors).toEqual([])
})

test('Aufgabe 3 „Lagerreaktionen“: falsche Momentengleichung, danach richtig weitergerechnet', async ({ page }) => {
  const errors = collectErrors(page)
  const task = await openTask(page, 3, seedWhere(3, (t) => t.form!.includes('schraeglager')))
  // was die Unbekannten nennt, erscheint erst nach dem Freikörperbild
  await expect(boxOf(page, task, 'b-wert')).toContainText('Gleichung lösen')
  await expect(boxOf(page, task, 'b-wert')).toContainText('Kommt, sobald die Fragen davor beantwortet sind.')
  const build = buildOf(task, {}, 'a-bild')
  await choose(boxOf(page, task, 'a-bild'), build, build.expected)
  await expect(boxOf(page, task, 'a-bild').getByRole('group', { name: 'Antworten' }).locator('svg')).toHaveCount(build.options.length)
  await expect(boxOf(page, task, 'b-welche')).toContainText('Mit welcher Gleichung bekommst du')
  const before = withAnswer(task, { 'a-bild': build.expected }, 'b-welche', buildOf(task, { 'a-bild': build.expected }, 'b-welche').expected)
  const equation = buildOf(task, before, 'b-momente')
  const wrong = equation.options.find((o) => o.id !== equation.correct)!
  const answers = await solve(page, task, { 'b-momente': wrong.id })
  await expectCleanPage(page, 'beantwortet')
  await page.getByRole('button', { name: 'Abgeben', exact: true }).click()
  expect(gradeExam(task, answers).points).toBe(9)
  await expect(page.getByTestId('exam-score')).toHaveText('9 von 10 Punkten')
  await expect(page.getByText('Richtig weitergerechnet (Folgefehler)').first()).toBeVisible()
  await expect(page.getByText('Warum ist das falsch?')).toHaveCount(1)
  await expect(page.getByTestId('result-statics').locator('svg')).toBeVisible()
  await page.getByText('Lösungsweg', { exact: true }).nth(3).click()
  await expectCleanPage(page, 'Auswertung')
  expect(errors).toEqual([])
})

test('Aufgabe 3 eintippen: Ergebnisse in Kästchen, knapp daneben zählt, leer abgegeben kommt morgen wieder', async ({ page }) => {
  const errors = collectErrors(page)
  const task = await openTask(page, 3, seedWhere(3, (t) => t.form!.includes('einspannung')))
  await page.getByRole('button', { name: 'Eintippen', exact: true }).first().click()
  const first = buildOf(task, {}, 'a-bild')
  await choose(boxOf(page, task, 'a-bild'), first, first.expected)
  const item = boxOf(page, task, 'b-fy')
  await item.getByRole('button', { name: 'Eintippen' }).click()
  const field = item.locator('math-field[data-ready][aria-label="Dein Ergebnis"]')
  await field.focus()
  await expect(field).toBeFocused()
  await item.getByRole('button', { name: 'Übernehmen' }).click()
  await expect(item.getByText('Noch nichts eingetragen.')).toBeVisible()
  await field.focus()
  const value = (buildOf(task, { 'a-bild': first.expected }, 'b-fy').options.find((o) => o.id === buildOf(task, { 'a-bild': first.expected }, 'b-fy').correct)!.value as number) * 1.03
  const text = value.toFixed(3).replace('.', ',')
  await page.keyboard.type(text)
  await item.getByRole('button', { name: 'Übernehmen' }).click()
  await expect(item.getByTestId('typed-answer')).toContainText('Deine Eingabe')
  const answers = { 'a-bild': first.expected, 'b-fy': entryAnswer([[text.replace(',', '{,}')]]) }
  expect(gradeExam(task, answers).points).toBe(3)
  await expectCleanPage(page, 'eingetippt')
  await page.getByRole('button', { name: 'Abgeben', exact: true }).click()
  await page.getByRole('button', { name: 'Ja, abgeben' }).click()
  await expect(page.getByTestId('exam-score')).toHaveText('3 von 10 Punkten')
  await expect(page.getByText('Knapp daneben: Prüfe deine Rundung.')).toBeVisible()
  await page.getByRole('link', { name: 'Zurück zum Klausur-Überblick' }).first().click()
  await expect(page.getByTestId('overview-review-text')).toHaveText('Heute ist keine Klausuraufgabe fällig. 1 Klausuraufgabe kommt später wieder, mit neuen Zahlen.')
  await expect(page.getByRole('listitem', { name: 'Klausuraufgabe 3', exact: true })).toContainText('zuletzt 3 von 10 Punkten')
  expect(errors).toEqual([])
})

for (const system of [false, true])
  test(`Aufgabe 4 „Mehrteiliges Tragwerk“ ${system ? 'mit Gleichungssystem' : 'mit einer Unbekannten je Gleichung'}: falsch abgezählt, sonst alles richtig`, async ({ page }) => {
    const errors = collectErrors(page)
    const task = await openTask(page, 4, seedWhere(4, (t) => itemsOf(t).some((i) => i.id === 'c-momente-2') === system))
    await expect(boxOf(page, task, 'b-teile')).not.toContainText('beiden Teile')
    // die Zahl der Fragen in c und d verriete das Abzählen
    await expect(page.getByTestId('exam-item')).toHaveCount(3)
    await expect(page.getByText('Die Fragen kommen, sobald du die Teile davor beantwortet hast.')).toHaveCount(2)
    const count = buildOf(task, {}, 'a-zaehlen')
    const answers = await solve(page, task, { 'a-zaehlen': count.options.find((o) => o.id !== count.correct)!.id })
    expect(gradeExam(task, answers).points).toBe(11)
    await expectCleanPage(page, 'beantwortet')
    await page.getByRole('button', { name: 'Abgeben', exact: true }).click()
    await expect(page.getByTestId('exam-score')).toHaveText('11 von 12 Punkten')
    await expect(page.getByText('Richtig weitergerechnet (Folgefehler)')).toHaveCount(1)
    await expect(page.getByTestId('result-statics').locator('svg')).toBeVisible()
    await expectCleanPage(page, 'Auswertung')
    expect(errors).toEqual([])
  })
