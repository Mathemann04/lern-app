---
paths:
  - "src/engine/kon/shaft.ts"
  - "src/engine/kon/thread.ts"
  - "src/engine/kon/centre.ts"
  - "src/engine/kon/undercut.ts"
  - "src/engine/kon/turn*.ts"
  - "src/engine/kon/designSpots.ts"
  - "src/engine/kon/errorRulesSpanteile.ts"
  - "src/engine/kon/spanteile*.test.ts"
  - "src/engine/kon/bank/spanteile*.ts"
  - "src/engine/kon/generators/span*.ts"
  - "src/engine/kon/generators/spots.ts"
  - "src/engine/kon/misconceptions/spanteile*.ts"
  - "src/engine/explain/konSpanteileCards.ts"
  - "src/ui/kon/ShaftView.tsx"
  - "src/ui/kon/ThreadView.tsx"
  - "src/ui/kon/CentreView.tsx"
  - "src/ui/kon/UndercutView.tsx"
  - "src/ui/kon/TurnSpotView.tsx"
  - "src/ui/kon/SpotTiles.tsx"
  - "e2e/konstruktion-spanteile.spec.ts"
---

# Notizen: „Gestaltung spanend gefertigter Teile“ (`kon-spanteile`, M15 Schritt 3b, 29.12.2026)

Allgemeines zum Fach in `konstruktion.md`. Stoff: docs/konstruktion/konstruktion-teil2.md (Trennen). Gebiet Trennen, Buch 4.12, vier Unterthemen `drehteile`, `gewinde`, `zentrieren`,
`freistich`, Anteil erzeugter Aufgaben 0,6, geführt und frei (in jeder Stufe gibt es etwas zu rechnen).

## Engine `src/engine/kon/`

- `shaft.ts`, **Welle** aus Abschnitten von links nach rechts (`d`, `l` in mm): `reachable`/`accessOf` = von welcher Seite der Meißel hinkommt (davor nichts Dickeres), `setupsOf` = `eine`, `zwei`
  oder `tal` (ein Abschnitt zwischen zwei dickeren), `chipShare` = Anteil der Späne aus $d^2 \cdot l$ als Bruch. `reliefAt` = welcher Freistich an welche Ecke gehört (aus `ground`, `thread`, `face`).
- `thread.ts`, **Gewindegrundloch** M6 bis M16: Kernloch, Auslauf, Bohrkegel $0{,}3 \cdot d$, größte Gewindelänge; `HOLE_VARIANTS` = eine richtige und vier falsche Zeichnungen; `tapResult` für das
  Loch zum Anfassen (Anschnitt so lang wie der Auslauf).
- `centre.ts`, **Zentrierbohrung:** Formen R, A, B, C, Formel für $d_1$ mit Umkehrung `maxForce`, Stufen `SIZES`. `undercut.ts`, **Wellenabsatz:** Kontur je Eckform; `wheelRunsFree`, `ringGap` und
  `isSharp` rechnen aus derselben Kontur, die das Bild zeichnet.
- `turnSpots.ts`: elf Stellen (acht Drehen, drei Schleifen), je gut und ungünstig. **`designSpots.ts` und `generators/spots.ts` sind allgemein** (auch Montage nutzt sie): `spotGenerators` macht aus
  einer Liste solcher Stellen „Bild wählen“, „Stelle antippen und ändern“ und „Abhilfen zuordnen“. Für Schweißen, Biegen, Guss usw. wiederverwenden, Kacheln in `ui/kon/SpotTiles.tsx`.
  Beim Zuordnen stehen auch die Abhilfen der guten Stellen zur Wahl (30.12.2026), sonst verriete die Liste, welche zwei ungünstig sind.
- Generatoren: `spanDrehen.ts` (Wellen vergleichen, Abschnitte erreichen, Stellen, Späne mit Kosten), `spanGewinde.ts` (Zeichnung wählen, lesen, rechnen, prüfen), `spanZentrier.ts` (Formen, rechnen
  vorwärts, mit geänderter Bedingung und rückwärts, Einfluss ohne Zahlen), `spanFreistich.ts` (Form, Stelle, Ecke als Bild, Ursache eines Schadens, Schleifstellen). 24 Rechenfehler in
  `errorRulesSpanteile.ts`, die gemeinsamen Zahlen der Beispiele stehen oben in der Datei.

## Festlegungen zum Inhalt

- **Tabellenwerte stehen in der Aufgabe:** Kernloch, Auslauf (Größenordnung DIN 76, auf ganze mm gerundet) und die vorrätigen Zentrierbohrer. DIN 509 kommt nur mit Namen vor, Maße des Freistichs nie.
- **Form E** = nur der Mantel wird geschliffen, **Form F** = Mantel und Schulter. F ginge auch, wenn nur der Mantel geschliffen wird, schneidet dann aber unnötig; die Aufgaben fragen deshalb „ohne mehr
  Rille als nötig“.
- **Zentrierformen B und C** unterscheidet die App nicht (in freien Quellen nicht eindeutig gefunden); gefragt wird nur nach „mit Schutzsenkung“.
- **Kernlochtiefe** endet, wo der Kegel beginnt. Der Kegel zählt erst bei der Restwand.
- **Runden:** Eine 5 an der letzten Stelle wird aufgerundet. Vor dem Runden als Bruch malnehmen (`ratMul(…, rat(100))`), sonst wird aus 17,955 durch Rechenfehler 17,95. Beträge in einer Frage entweder
  alle auf ganze Euro oder alle mit Cent, sonst verrät sich die richtige (Test).
- **Freistich nur, wo geschliffen wird oder ein Teil genau anliegen muss** (nie „ohne Schleifen gar keiner“). Fragen nach der Abhilfe nennen Schleifen **und** Anliegen, sonst wäre gegen Risse
  auch eine große Rundung richtig.
- **Fehlerhafte Lochzeichnungen** überschneiden sich: Was auf ein Bild auch zutrifft, steht in `ALSO_TRUE` (`spanGewinde.ts`) und dort nicht zur Wahl.
- $d_1$ immer mit zwei Stellen (2,90), Größen der Bohrer wie im Katalog (2,5).
- Das Bild `kon-spitzen` schreibt „halbes Gewicht“ an die Spitzen; in Fragen nach dieser Kraft steht deshalb `kon-spitzen:offen`.

## Bilder `src/ui/kon/`

- Ids oben in `turnFigures.ts` (13 Arten, `kon-welle` bis `kon-absatz-spiel`). Orange = geschliffen bzw. Lauffläche der Spitze, schräge Striche = Gewinde, gestreift = Späne, gestrichelt = Rohteil.
- **Kernloch zum Anfassen** `data-testid="hole-play"` (`data-core`, `-verdict` offen/kurz/gut/durch, `-running`): Regler `hole-depth`, Knopf „Gewinde schneiden“, Urteil `hole-verdict`.
- **Wellenabsatz zum Anfassen** `data-testid="shoulder-play"` (`data-form`, `-faces`, `-free`, `-gap`, `-running`): vier Eckformen, „Nur den Mantel“ oder „Mantel und Schulter“, „Schleifen“, dann „Ring
  aufschieben“; drei Urteile in `shoulder-checks`. Beide stehen auf der Karte und im Ergebnis.

## Tests

- `turning.test.ts` (Welle, Loch, Zentrierbohrung, Kontur, Stellen, Ids), `spanteileRechnung.test.ts` (jede Aufgabe aus Text und Bild mit eigenen Formeln, Katalogbeispiele, Karten; kein Schritt verrät den nächsten), `spanteile.test.ts`
  (Fragen, Fehler, Abwechslung). `texCheck.ts` kann seitdem Wurzeln, Hochzahlen, Prozent und mm, N, kg.
- Browser: `e2e/konstruktion-spanteile.spec.ts` (sucht seine Aufgaben über die Art in der Engine).
