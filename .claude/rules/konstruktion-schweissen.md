---
paths:
  - "src/engine/kon/weld*.ts"
  - "src/engine/kon/solder*.ts"
  - "src/engine/kon/schweissteile*.test.ts"
  - "src/engine/kon/loeten.test.ts"
  - "src/engine/kon/errorRulesSchweissteile.ts"
  - "src/engine/kon/bank/schweissteile*.ts"
  - "src/engine/kon/bank/loeten*.ts"
  - "src/engine/kon/generators/schweiss*.ts"
  - "src/engine/kon/generators/loet*.ts"
  - "src/engine/kon/misconceptions/schweissteile*.ts"
  - "src/engine/kon/misconceptions/loeten*.ts"
  - "src/engine/kon/exam/task11.ts"
  - "src/engine/explain/konFuegenCards.ts"
  - "src/ui/kon/Weld*.tsx"
  - "src/ui/kon/weldParts.tsx"
  - "src/ui/kon/Solder*.tsx"
  - "src/ui/kon/BeamView.tsx"
  - "src/ui/kon/SeamView.tsx"
  - "src/ui/kon/GapView.tsx"
  - "e2e/konstruktion-schweissen.spec.ts"
---

# Notizen: „Gestaltung von Schweißverbindungen“ und „Löten und Kleben“, Teil Löten (`kon-schweissteile`, `kon-loeten`, M15 Schritt 6, 30.12.2026)

Allgemeines zum Fach in `konstruktion.md`, zum Klausurmodus in `konstruktion-klausur.md`. Stoff: docs/konstruktion/konstruktion-teil2.md (Abschnitt 7). Gebiet Fügen, Buch 5.5 und 5.6.
Unterthemen Schweißen: `naehte`, `nahtdicke`, `verzug`, `vergleich` (Anteil erzeugter Aufgaben 0,7, mindestens 12 Fragen je Stufe, geführt und frei); Löten: `arten`, `gestalten` (0,6, mindestens 10, nur
geführt). **Kleben kommt mit Schritt 14** ins selbe Thema und in Klausuraufgabe 11.

## Engine `src/engine/kon/`

- `welding.ts`: Kehlnaht als Bruch (`weldArea` $a \cdot L$, `weldVolume` $a^2 \cdot L$, `lengthForArea`, `savedPercent`), Träger `BEAMS`, vier Zustände `STAGES` (`hotBow`, `coldBow` je Nahtseite), Maßnahmen `MEASURES`
  mit Wirkung weniger, mehr, nichts. `weldSpots.ts` zwölf, `solderSpots.ts` neun Stellen, je gut und ungünstig (Muster `designSpots.ts`). `weldCases.ts`: acht Teile mit zwei Ausführungen, Merkmale
  (`holds` eins, zwei, beide) und Lagen mit Wahl. `soldering.ts`: Lote mit Schmelzbereich, Werkstoffe, `fitOf`, Fälle Löten oder Schweißen, Lötspalt, Überlappung, Fehler nach dem Löten.
- Generatoren: `schweissNaht.ts` (messen, tauschen, sparsamste wählen, ändern ohne Zahlen), `schweissVerzug.ts` (Bilder ordnen, Gestalt, zurück zur Naht, Maßnahmen), `schweissVergleich.ts` (Merkmale, Wahl, lohnende
  Stückzahl), `schweissStellen.ts`; `loeten.ts` (Lötart, Lot, Löten oder Schweißen), `loetSpalt.ts` (Spalt, Überlappung, Fehler, Stellen). Rechenschritte sind eigene Funktionen, die Klausur baut Folgefehler daraus.
- `kostenShared.ts` kennt mm³ (`mm3`); `texCheck.ts` und `exam/shared.ts` lesen Einheiten mit Hochzahl 3 und kN.

## Festlegungen zum Inhalt

- **Formeln** zur Naht stehen nur in den Grundlagen in der Aufgabe, ab Vertiefung und in der Klausur muss man sie können. $a$ ist die Höhe des Nahtdreiecks, nicht die Schenkellänge.
- **Verzug:** heiß Nahtseite außen, dann kurz gerade, kalt Nahtseite hohl. Gefragt wird nur die Form, nie das **Vorzeichen der Spannung** an der kalten Naht (offen, Teil 2 Abschnitt 9). „Vorwärmen“ und „fest
  einspannen“ stehen nie als falsche Antwort da; beides hilft gegen Verzug, Einspannen lässt mehr Spannungen im Teil.
- MIG oder MAG für hochlegierten Stahl fragt die App nicht.
- **Lötarten:** weich bis 450 °C, hart darüber, Hochtemperatur über 900 °C ohne Flussmittel. Es zählt die Temperatur, bei der das Lot **ganz flüssig** ist. Kein Lot liegt nahe an einer Grenze (Test).
- Schmelzbereiche, Kräfte, Preise und Tempo sind gerundete Beispielwerte und so gekennzeichnet. Lot wählen: mindestens 50 °C Abstand zu beiden Temperaturen, das steht in der Aufgabe.
  Die Begründung unterscheidet, ob ein Lot wirklich zu früh weich bzw. zu spät flüssig wird oder nur der Abstand fehlt (`outOf` in `loeten.ts`, Test).
- **Lot ist nicht „weicher als das Bauteil“** (Messinglot auf Kupfer!), sondern trägt je Fläche meist weniger.
- **Stellen, die vom Umstand abhängen** (`absatz`: große Stückzahl, `hohlraum`: wird geglüht) tragen `given` in `designSpots.ts`; `spots.ts` und Klausur 11 b schreiben es in jede Aufgabe mit dieser Stelle, egal
  ob gut oder ungünstig gezeichnet (Test). `apart` hält Stellen auseinander, deren Abhilfen vertauschbar wären (`naht`, `symmetrie`).
- „Kante biegen“ als Maßnahme gegen Verzug nur bei Teilen aus Blech, nie an Rohr, Flachstahl oder Träger.
- **Keine Spaltmaße als Zahl**, nur die Richtung: ohne Spiel kein Platz für Flussmittel, zu breit keine Kapillarwirkung.
- Beispiele mit 60 € je Stunde vermeiden: Dann sind Minuten und Euro gleich, und der Fehler „durch Minuten geteilt“ ergibt zufällig das Richtige (Fund beim Bauen, jetzt 72 €).
- In den Fragen heißt es „das Teil“, nicht „der Träger“: Gezeichnet sind auch Rohr, Schiene und Flachstahl.

## Bilder `src/ui/kon/`

- Ids oben in `weldFigures.ts`. Farben `--kon-weld` (Naht) und `--kon-solder` (Lot), Stile `PART`, `WELD`, `SOLDER` in `bendStyle.ts`, Nahtformen `Fillet` und `Bead` in `weldParts.tsx`.
- **Verzug als Ablauf** `data-testid="beam-play"` (`data-stage` vorher/heiss/dazwischen/kalt, `data-running`): Knopf „Schweißen und abkühlen lassen“ (6 s, bei „Bewegung reduzieren“ sofort am Ende), Regler `beam-time`,
  Längen beider Seiten `beam-lengths`. Steht auf der Karte und im Ergebnis von „Bilder ordnen“.
- **Naht zum Anfassen** `seam-play` (`data-thickness`, `-length`, `-volume`, Regler `seam-thickness`; Tragfläche bleibt), **Lötspalt** `gap-play` (`data-verdict` eng/voll/breit, Regler `gap-width`).
- Beschreibungen für Vorlesehilfen nennen nie gut oder ungünstig (Test).

## Klausuraufgabe 11 (`exam/task11.ts`, 8 Punkte)

- a) Verzug (3): vier Bilder ordnen, oder Gestalt kalt mit Maßnahmen (offen), oder vom krummen Teil zur Naht; immer mit offener Begründung. b) Gestaltung (3): zwei Ausführungen vergleichen und wählen, Nähte rechnen
  (Tausch, Lage, Stückzahl) oder vier Stellen mit Folgen (`WELD_HARM`). c) Löten (2): Stelle verbessern (offen, `SOLDER_OPEN`), vier Stellen, Spalt, Überlappung, Lot oder Lötart.
- **Ausgeschlossen, weil ein Teil den anderen verrät:** Maßnahmen gegen Verzug (a) neben Vergleich, den Stellen `naht`, `kante`, `symmetrie` und allen Zahlenaufgaben außer der Naht ringsum um ein Rohr; zwei gleiche Nähte (a) neben `symmetrie`; Merkmale
  zum Abkühlen in b; vier Lötstellen neben vier Schweißstellen.

## Tests

- `schweissteile.test.ts`, `loeten.test.ts` (`konTopicSuite`), `schweissteileRechnung.test.ts` (beide Themen aus Text und Bild mit eigenen Formeln nachgerechnet, Katalogbeispiele, Karten), Klausur in `konExamRechnung.test.ts`.
- Browser: `e2e/konstruktion-schweissen.spec.ts`, Klausuraufgabe 11 mit Folgefehler in `e2e/konstruktion-klausur.spec.ts`.
