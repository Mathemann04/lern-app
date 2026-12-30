---
paths:
  - "src/engine/kon/bend*.ts"
  - "src/engine/kon/biegen*.test.ts"
  - "src/engine/kon/umformteile*.test.ts"
  - "src/engine/kon/errorRulesBiegen.ts"
  - "src/engine/kon/errorRulesUmformteile.ts"
  - "src/engine/kon/bank/biegen*.ts"
  - "src/engine/kon/bank/umformteile*.ts"
  - "src/engine/kon/generators/ben*.ts"
  - "src/engine/kon/generators/biegen*.ts"
  - "src/engine/kon/generators/blech*.ts"
  - "src/engine/kon/misconceptions/biegen*.ts"
  - "src/engine/kon/misconceptions/umformteile*.ts"
  - "src/engine/explain/konBiegenCards.ts"
  - "src/ui/kon/Bend*.tsx"
  - "src/ui/kon/bendStyle.ts"
  - "src/ui/kon/SpringView.tsx"
  - "e2e/konstruktion-biegen.spec.ts"
---

# Notizen: „Biegen“ und „Gestaltung von Umformteilen“, Biegeteile (`kon-biegen`, `kon-umformteile`, M15 Schritt 5, 30.12.2026)

Allgemeines zum Fach in `konstruktion.md`, Klausuraufgabe 9 in `konstruktion-klausur.md`. Stoff: docs/konstruktion/konstruktion-teil2.md (Umformen). Gebiet Umformen, Buch 3.6 und 3.9.
Unterthemen Biegen: `radius`, `rueckfederung`, `zuschnitt` (Anteil erzeugter Aufgaben 0,7, mindestens 12 Fragen je Stufe); Umformteile: `mindestmasse`, `biegeteile`, `beurteilen` (0,6,
mindestens 10). Beide geführt und frei. **Tiefziehteile und Schnittteile kommen mit Schritt 10** in dieselben Themen bzw. in Klausuraufgabe 9.

## Engine `src/engine/kon/`

- `bending.ts` rechnet alles als `Rational`: `minRadius(c, s, grain)`, `maxThickness`, `toolAngle`, `toolRadius`, `flatLength(legs, n, v)`, `tableDeduction(r, s)` (Ausgleichswert, gerundet auf 0,1),
  `minStep`, `minLeg`, `minHole`, `minHoleCentre`; `Profile` = Dicke, Innenradius, Schenkel als **Außenmaße**, Biegerichtungen (1 links, −1 rechts); `innerLegs`, `bendLines` (Lage der Biegelinien im Zuschnitt).
- `bendShape.ts`: Umriss des gebogenen Blechs (`bentStrip` mit `open` 0 bis 1 zum Abwickeln), Formen `formById` (winkel, u, z, aussen, innen, hut, c; nur zur Auswahl treppe, welle, stufen), `legLines` für die Maße, `collides`.
- `bendFaults.ts`: sieben Biegefehler mit Aussehen, Ursache, Abhilfe; `also` = Fehler, deren Abhilfe hier auch passen könnte, stehen nie zusammen zur Wahl.
- `bendSpots.ts`: zwölf Stellen, je gut und ungünstig (Muster `designSpots.ts`).
- Generatoren: `biegenRadius.ts` (Biegefehler, Zonen im Bogen, kleinster Radius mit Walzrichtung), `biegenFeder.ts` (Lagen am Bild, Werkzeug einstellen mit Probe, Einfluss ohne Zahlen), `biegenZuschnitt.ts`
  (Länge vorwärts, rückwärts, aus Innenmaßen, Streifen; Zuschnitt am Bild), `blechMasse.ts` (Lochabstand, Mindestmaße, Teil mit drei Stellen prüfen), `blechStellen.ts` (Stellen). Gemeinsames in `bendShared.ts`:
  `workStep` zeigt **Rechenwege** zur Wahl, weil die Ergebnisse oft weniger als 6 % auseinanderliegen; frei zählt das Ergebnis mit enger Toleranz.
- Rechenschritte sind eigene Funktionen mit eigenen Werten (`flatStep`, `probeStep`, `foundStep`, `centreStep`, …), damit die Klausur Folgefehler daraus baut.

## Festlegungen zum Inhalt

- **Formeln der Vorlesung:** $r_{i,min} = c \cdot s_0$, Biegekante längs zur Walzrichtung $(c + 0{,}5) \cdot s_0$; $k_R = \frac{\alpha_2}{\alpha_1} = \frac{r_{i,1} + s_0/2}{r_{i,2} + s_0/2}$ mit Index 1 = Werkzeug; $L = a + b + … - n \cdot v$ mit
  Außenmaßen und Biegungen um 90°. Stufe $1{,}2 \cdot s_0$, Schenkel $4 \cdot r_i$, Lochrand $r_i + 1{,}5 \cdot s_0$ von der **Innenfläche** des anderen Schenkels.
- **Was in der Aufgabe steht:** Formeln zu Rückfederung und Zuschnitt immer (lagen der Prüfung bei), $c$, $k_R$ und $v$ als Werte („Beispielwert“, „aus der Tabelle“). Kleinster Radius und Lochabstand: ab
  Klausurniveau ohne Formel, die muss man auswendig können.
- **Winkel** ist der Biegewinkel (0° = flach), nie der zwischen den Schenkeln; das ist ein eigener Fehler (`kon-mis-bi-winkel`).
- **Rückfederung wächst** mit weiterem Bogen ($r_i/s_0$), höherer Streckgrenze und kleinerem E-Modul. Radius **und** Dicke im selben Verhältnis geändert: bleibt gleich.
- Der Radius am Werkzeug ist kleiner, der Winkel größer als am Teil. $v$ wächst mit dem Radius: weiterer Bogen, kürzerer Zuschnitt.
- **Jedes gezeichnete Profil** hält die eigene Regel ein: jeder Schenkel mindestens $4 \cdot r_i$ (Test, auch Karten und Klausur).
- Ein **kleineres Loch** an derselben Stelle hilft wirklich (sein Rand liegt weiter weg), ist also nie eine falsche Antwort; falsch ist z. B. „entgraten“.
- Abhilfen nennen die Stelle nicht beim Namen, wenn die Frage gerade davon handelt; ein Mangel (`flaw`) nimmt seine Abhilfe nicht vorweg.
- Winkel, Radius und Wulst: Die Ursache bleibt und wird nur ausgeglichen (`STAYS` in `biegenRadius.ts`), nicht „fällt weg“.
- Bohren **nach** dem Biegen macht jeden Abstand möglich, solange der Bohrer hinkommt; Aufgaben mit der Regel sagen „vor dem Biegen gebohrt“.
- Ergebnisse, die zufällig gleich einer Angabe sind, werden neu gewürfelt; falsche Rechenwege, deren Ergebnis fürs freie Eintippen noch als richtig zählte, fallen weg.

## Bilder `src/ui/kon/`

- Ids oben in `bendFigures.ts` (`kon-biegezone`, `kon-walzen`, `kon-biegefehler`, `kon-federn`, `kon-profil`, `kon-abwicklung`, `kon-abwickeln`, `kon-biegeloch`, `kon-biegeteil`, `kon-blech`, `kon-blech-stellen` und zwei
  zum Anfassen). Blech ist im Profil etwas dicker gezeichnet, das steht dabei.
- **Rückfederung zum Anfassen** `data-testid="spring-play"` (`data-verdict` offen/gut/…, `-angle`, `-factor`, `-running`): Regler `spring-angle` und `spring-factor`, „Biegen“, dann „Loslassen“, Urteil `spring-verdict`.
- **Loch zum Anfassen** `data-testid="bend-hole-play"` (`data-distance`, `-verdict` offen/rund/…): Regler `bend-hole-distance`, „Biegen“. **Abwickeln** `data-testid="unfold"` (`data-open` 0 bis 1).
- **Maßlinien** (`ProfileView`): außen am Profil; beim S-Schlag rücken sie über das Ende eines Randes hinaus. Innenmaße nur beim U-Profil mit dem längsten Steg, sonst stoßen die Zahlen aneinander.
- Im Bogen (`bend-zones`) überlappen sich die Flächen zum Antippen; Browser-Tests tippen auf die Nummer (`data-spot`), nicht auf die Mitte der Fläche.

## Tests

- `bending.test.ts` (Formeln, Umriss: abgewickelte Länge gleich der Länge der Mittellinie, Stellen, Ids), `biegen.test.ts` und `umformteile.test.ts` (`konTopicSuite`), `biegenRechnung.test.ts` und `umformteileRechnung.test.ts` (jede
  Aufgabe aus Text und Bild mit eigenen Formeln nachgerechnet, Katalogbeispiele, Karten); gemeinsame Hilfen in `bendRechnung.ts` (nur für Tests).
- Browser: `e2e/konstruktion-biegen.spec.ts` (sucht seine Aufgaben über die Art in der Engine).
