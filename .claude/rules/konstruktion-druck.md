---
paths:
  - "src/engine/kon/additive.ts"
  - "src/engine/kon/additiv*.ts"
  - "src/engine/kon/amFigures.ts"
  - "src/engine/kon/print*.ts"
  - "src/engine/kon/partFigures.ts"
  - "src/engine/kon/druck*.ts"
  - "src/engine/kon/errorRulesDruck.ts"
  - "src/engine/kon/bank/additiv*.ts"
  - "src/engine/kon/bank/druckteile*.ts"
  - "src/engine/kon/misconceptions/additiv*.ts"
  - "src/engine/kon/misconceptions/druckteile*.ts"
  - "src/engine/kon/generators/am*.ts"
  - "src/engine/kon/generators/dt*.ts"
  - "src/engine/kon/exam/task5.ts"
  - "src/engine/explain/konDruck*.ts"
  - "src/ui/kon/Print*.tsx"
  - "e2e/konstruktion-druck.spec.ts"
---

# Notizen: 3D-Druck (`kon-additiv`, `kon-druckteile`, M15 Schritt 9, 31.12.2026)

Allgemeines zum Fach in `konstruktion.md`, Klausurmodus und Probeklausur in `konstruktion-klausur.md`. Stoff: docs/konstruktion/. Gebiet Urformen, Abschnitt „Additive Fertigung“, Vorlesung. Beide geführt und frei.
Unterthemen: `verfahren`, `werkstoffe`, `schichten` (Additive Fertigung, Anteil erzeugter Aufgaben 0,7, 33 Fragen, sieben Karten `kon-druck-…`); `ueberhang`, `lage`, `details` (Druckteile, 0,6, 32 Fragen, acht Karten `kon-teil-…`).

## Engine `src/engine/kon/`

- `additive.ts`: sechs Kategorien `AM_CATEGORIES` mit Verfahren und Merkmalen, Teile `AM_CASES` mit dem, was sie verlangen (`needs`, das Wichtigste zuerst), sieben Verfahren zur Wahl `AM_OFFERS` (`can`). `amMissing` nennt das erste
  fehlende Merkmal, `amLacks` den Satz dazu (`lacks` am Verfahren, wo der allgemeine nicht stimmt). Test: je Fall genau ein passendes Verfahren, strittige in `skip`. Dazu sechs Kunststoffe `PLASTICS` (Stufe und Aufbau),
  `FILAMENT_CASES`, Schichten, Druckzeit, Toleranz, Kosten (alles als Bruch), Wirkungen einer dünneren Schicht.
- `printShape.ts`: Teile als Umriss auf dem Bett. `undersides` findet Schrägen, Brücken und Auskragungen, `needsSupport(u, limits)`, `supportColumns`, `checkPose` (Stützen, Richtung der Kraft, Höhe) für vier Lagen und „flach“. Bilder und
  Aufgaben nehmen dieselben Funktionen. `USUAL` = übliche Grenzen, nur fürs Zeichnen und für Lagen mit klarem Abstand.
- `printSpots.ts`: elf Stellen gut und ungünstig (Muster `designSpots.ts`); `ON_BED` = Stellen, die auf dem Druckbett gezeichnet sind.
- Generatoren: `amVerfahren.ts` (Kategorien, Prinzipbilder, Stützen, Wahl mit geänderter Bedingung `AM_TWISTS`), `amWerkstoff.ts` (Dreieck, Kunststoff, Druckkosten, Grenze zum Spritzgießen, Kosten je Stück), `amSchicht.ts` (Schichtzahl,
  Druckzeit, Düse, Toleranz, Treppe); `dtUeberhang.ts`, `dtLage.ts`, `dtDetails.ts`. 57 Rechenfehler in `errorRulesDruck.ts`, die gemeinsamen Zahlen der Beispiele stehen oben in der Datei.
- **Klausuraufgabe 5** `exam/task5.ts` (5 Punkte): a) Zuordnen, b) Kosten, c) kurze Frage, meist mit offener Antwort. Was sich verrät, ist oben in `short` ausgeschlossen; `ALSO_PROCESS` und `ALSO_FIX` nennen gleich gute Lösungen.

## Festlegungen zum Inhalt

- **Winkel am Überhang immer gegen die Waagerechte** gemessen (90° = senkrechte Wand). Von der Senkrechten aus angegeben: umrechnen (`kon-winkel-bezug`).
- **Strittige Zahlen stehen in der Aufgabe:** Grenzwinkel, Länge von Brücke und Auskragung, Toleranz, Spalt, Anteil der Düse (20 bis 75 %). Nicht fragen: kleinste Wand als Zahl, PETG, Kategorie SHL, Zahlen zur Genauigkeit der Verfahren.
- **Anzahl der Schichten** = Höhe durch Schichtdicke, ab Klausurniveau ohne Formel. Druckzeit umgekehrt zur Schichtdicke. „Wie dick mindestens?“ wird **aufgerundet** (0,317… → 0,318), sonst reicht die Zeit nicht.
- **Stützen:** Kunststoffpulver und Sand tragen, Luft und Harz nicht. Metall im Pulverbett braucht sie trotzdem (Halt, Gewicht, Wärme).
- **Reihenfolge:** prüfen, Form ändern, drehen, erst dann stützen. Trägt das Teil Last, geht die Richtung der Kraft vor: Stützen bricht man ab, eine schwache Richtung bleibt.
- **Verzug:** „Eine große Auflage haftet besser, ein warmes Bett hilft.“ Nie „große Auflage, weniger Verzug“: Große flache Teile verziehen sich in Wirklichkeit am stärksten.
- **PC ist schlagzäh, aber nicht verschleißfest:** kein Zahnrad, kein Gleitlager in `FILAMENT_CASES`, dort müssen PA und PC beide passen. Binder Jetting kann auch bunt drucken.
- **Häufigster Fund der inhaltlichen Prüfung:** Die Erklärung eines Schritts gab die Antwort des nächsten. Fragt der nächste Schritt nach dem Grund, nennt die Erklärung davor nur das Ergebnis (`quiet`-Listen in `effectStep` und `fillStep`,
  `curveStep(order, false)`, `asked` in `generators/spots.ts`). Der Test `quiet: []` in `konTopicSuite` sucht danach.

## Bilder `src/ui/kon/`

- Ids oben in `amFigures.ts` und `partFigures.ts`, gezeichnet in `PrintProcessView.tsx`, `PrintDataView.tsx`, `PrintPartView.tsx`, `PrintSpotView.tsx`. Abläufe über `useRun(ms, at)` (`useRun.ts`, bei „Bewegung reduzieren“ sofort am Ende).
- Prinzipbilder ohne Namen in der Aufgabe, mit Namen beim Ergebnis (`kon-druckprinzip-lauf`, `data-testid="am-run"` mit `data-running`, `data-done`).
- **Zum Anfassen:** `slope-play` (Regler `slope-layer`, Werte `slope-values`), `overhang-play` (Regler `overhang-angle`, „Drucken“, `data-angle`, `-done`, `-running`, `-sag`, Urteil `overhang-verdict`; beginnt ungedruckt, damit
  man erst überlegt), `bed-play` (Teil drehen, Urteil `bed-verdict`).

## Tests

- `additiv.test.ts`, `druckteile.test.ts` (`konTopicSuite`), `druckRechnung.test.ts` (jede Zahl aus Text oder Bild mit eigenen Formeln, Wahl der Verfahren, Umrisse und Stützen, Katalogbeispiele, Karten). Browser: `e2e/konstruktion-druck.spec.ts`.
