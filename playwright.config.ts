import { defineConfig } from '@playwright/test'

// Browser-Tests gegen den fertigen Build, unter demselben Unterordner wie auf GitHub Pages.
// Vorher bauen: `npm run e2e` erledigt beides.
// Port über E2E_PORT wählbar: Auf dem PC laufen mehrere Sitzungen nebeneinander (docs/LOKAL.md), sonst nähme eine den Server
// der anderen
const port = Number(process.env.E2E_PORT ?? 4173)
const baseURL = `http://localhost:${port}/lern-app/`

export default defineConfig({
  testDir: 'e2e',
  // Die längsten Tests (Matrizen, Vektoren) brauchen allein schon 25 Sekunden; im vollen Lauf auf dem Windows-PC
  // reichten die üblichen 30 nicht.
  timeout: 60_000,
  forbidOnly: !!process.env.CI,
  // Bei GitHub einen zweiten Versuch: Vier Spuren arbeiten gleichzeitig, und ein seltener Zeitfehler soll nicht jeden
  // Pull Request liegen lassen. Wiederholte Tests stehen im Bericht als „flaky“; echte Fehler scheitern auch beim zweiten Mal.
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL },
  webServer: {
    command: `npx vite preview --port ${port} --strictPort`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    env: { BASE_PATH: '/lern-app/' },
  },
  projects: [
    {
      name: 'handy',
      use: {
        browserName: 'chromium',
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 3,
        isMobile: true,
        hasTouch: true,
      },
    },
    {
      name: 'laptop',
      use: { browserName: 'chromium', viewport: { width: 1280, height: 800 } },
    },
  ],
})
