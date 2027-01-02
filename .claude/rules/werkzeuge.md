---
paths:
  - "src/ui/tools.ts"
  - "src/ui/tools.test.ts"
  - "src/ui/ToolsScreen.tsx"
  - "public/simulatoren/**"
  - "e2e/werkzeuge.spec.ts"
  - "docs/simulatoren/**"
---

# Notizen: Werkzeuge und Simulatoren (M16)

Stand und Herkunft: docs/simulatoren/STAND.md; Regeln für neue Simulatoren: docs/konstruktion/simulator-regeln.md.

- **Aufbau:** `src/ui/tools.ts` (nur Daten: `TOOL_SUBJECTS` in der Reihenfolge der Seite, Gruppen, Werkzeuge; ohne Engine und ohne
  `catalog.ts`, weil `routes.ts` sie liest), `ToolsScreen.tsx` (eigener Teil, lazy): `ToolsScreen` (Kachel je Fach; ohne Werkzeuge blass
  mit „kommt noch“, `soon`, kein Link), `ToolSubjectScreen` (Gruppen), `ToolPage` (ein Simulator), `SimulatorLinks` („Im Simulator
  ausprobieren“, unten auf `CourseScreen` und `ActivityScreen`).
- **Adressen:** `#/werkzeuge`, `#/werkzeuge/werkstoffkunde`, `#/werkzeug/zugversuch` (mit `?thema=wk-zugversuch` führt „zurück“ zum
  Thema), `#/spielwiese/tm-lager?von=werkzeuge` (zurück zu den Werkzeugen). Unbekanntes führt zur Übersicht. In einem Simulator kein
  Hauptmenü (`showNav` in `App.tsx`).
- **Neuer Simulator:** Seite nach `public/simulatoren/<id>.html`, Eintrag in `tools.ts` mit den Themen (`topics`, auch kommende: Der Link
  erscheint, sobald das Thema spielbar ist), Zeile in STAND.md, Id in `SIMULATORS` in `e2e/werkzeuge.spec.ts`.
- **Die Seiten sind fertige, eigenständige HTML-Seiten** (WebGL 2, eigenes CSS mit denselben Farben wie die App), gezeigt in einem iframe
  (`ToolPage`). Nicht umbauen, nicht durch Tailwind ersetzen. Jede beginnt mit demselben kleinen Skript: Es liest `settings.theme` aus dem
  Speicher der App (Schlüssel `rechenweg`, wie `index.html`) und setzt `data-theme`; bei „Automatisch“ entscheidet das Gerät. Schrift
  aus `schrift/` (Inter, lateinisch und griechisch, mit Lizenz). `vite-plugin-pwa` nimmt die Seiten von selbst in den Offline-Speicher.
- **Nichts von außen laden, keine Aufgaben oder Beispiele aus den Unterlagen;** `tools.test.ts` prüft beides. Werte der Vorlesung
  (Kennwerte, pK_S, feste Punkte im Diagramm) sind erlaubt, der Schalter heißt „Skript“ und „Literaturwerte“.
- **Große Dateien** (je 90 bis 180 KB): nie ganz lesen, gezielt mit `grep` suchen.
- **Browser-Test** braucht WebGL: `test.use({ launchOptions: … swiftshader })` in der Spec.
- **Leiste unten mit fünf Bereichen:** Bei 360 px hat jede Beschriftung 72 px. „Einstellungen“ passt nur mit 11 px Schrift und `tracking-tight`, auch solange
  die breitere Ersatzschrift zu sehen ist (auf GitHub der Fall). Ein sechster Bereich passt so nicht mehr (`e2e/navigation.spec.ts` prüft das).
