import { chromium } from 'playwright'
const SP = process.argv[2]
const base = 'http://localhost:5179/'
const browser = await chromium.launch()
async function solve(page) {
  for (let step = 0; step < 30; step++) {
    if (await page.getByRole('heading', { name: 'Geschafft!' }).isVisible()) return
    await page.locator('#question').waitFor()
    const answers = page.getByRole('group', { name: 'Antworten' }).getByRole('button')
    const count = await answers.count()
    for (let i = 0; i < count; i++) {
      const b = answers.nth(i)
      if (await b.isDisabled()) continue
      await b.click()
      await page.getByText('Richtig!', { exact: true }).or(page.getByText('Nicht ganz. Versuch es noch einmal.')).or(page.getByTestId('estimate-feedback')).waitFor()
      if (await page.getByTestId('estimate-feedback').isVisible()) break
      if (await page.getByText('Richtig!', { exact: true }).isVisible()) break
    }
    await page.getByRole('button', { name: /^(Weiter|Ergebnis ansehen)$/ }).click()
  }
}
const [name, hash, dark] = process.argv.slice(3)
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })
const page = await ctx.newPage()
await page.goto(base + hash)
if (dark === 'dark') await page.evaluate(() => document.documentElement.classList.add('dark'))
await page.waitForTimeout(800)
await solve(page)
await page.waitForTimeout(300)
const figs = page.getByTestId('statics')
for (let i = 0; i < await figs.count(); i++) await figs.nth(i).screenshot({ path: `${SP}/${name}-fig${i}.png` })
await browser.close()
