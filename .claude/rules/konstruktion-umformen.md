---
paths:
  - "src/engine/kon/forming*.ts"
  - "src/engine/kon/texture.ts"
  - "src/engine/kon/umFigures.ts"
  - "src/engine/kon/umShapes*.ts"
  - "src/engine/kon/umformgrundlagen*.ts"
  - "src/engine/kon/errorRulesUmform.ts"
  - "src/engine/kon/bank/umformgrundlagen*.ts"
  - "src/engine/kon/misconceptions/umformgrundlagen*.ts"
  - "src/engine/kon/generators/um*.ts"
  - "src/engine/kon/exam/task6.ts"
  - "src/engine/explain/konUmformCards.ts"
  - "src/ui/kon/UpsetView.tsx"
  - "src/ui/kon/RollView.tsx"
  - "src/ui/kon/TextureView.tsx"
  - "e2e/konstruktion-umformen.spec.ts"
---

# Notizen: „Grundlagen der Umformtechnik“ (`kon-umformgrundlagen`, M15 Schritt 8, 31.12.2026)

Allgemeines zum Fach in `konstruktion.md`, zum Klausurmodus in `konstruktion-klausur.md`. Stoff: docs/konstruktion/konstruktion-teil2.md (Abschnitt 3 und 1.4). Gebiet Umformen, Buch 3.1 und 3.2,
geführt und frei, Anteil erzeugter Aufgaben 0,7, 47 Fragen, zwölf Karten. Unterthemen: `einteilung`, `gefuege`, `umformgrad`. **Verfahren im Einzelnen** (Walzen, Schmieden, Tiefziehen) kommen mit Schritt 13.

## Engine `src/engine/kon/`

- `forming.ts` rechnet alles als `Rational`, gerundet wie angezeigt (Umformgrad auf 3 Stellen, mm auf 1, mm³ ganz, kJ auf 2): `strain`, `sumStrain`, `sizeAfter`, `volume`, `diameterFor`, `heightFor`, `meanFlow`,
  `idealWork`, `neededWork`, `stagesFor`. Die nächste Rechnung nimmt den gerundeten Wert. `FORM_METALS` = Beispielwerte der Fließkurve (`flowAfter`, auf 10 gerundet); `SLENDER` = Rohling höchstens doppelt so hoch wie dick.
- `formingKinds.ts`: fünf Spannungen `STRESSES`, Verfahren `FORMING` (`shape: null` = weder klar massiv noch Blech), kalt und warm (`HEAT_FEATURES`, `HEAT_CASES`), drei Walzarten `ROLLINGS`. `texture.ts`: Begriffe
  `TERMS`, vier Gefüge `STRUCTS`, zwei Arten der Textur, Aussagen `TERM_FACTS`, Zugproben.
- `umShapes.ts`: Körner (Voronoi-Zellen mit Schraffur), gewalztes und geglühtes Blech, Bauch beim Stauchen, Gitter mit Versetzungen. `umFigures.ts`: Ids der Bilder.
- Generatoren: `umEinteilung.ts`, `umWalzen.ts`, `umGefuege.ts`, `umGrad.ts`, `umArbeit.ts`. Rechenschritte in `umShared.ts` sind eigene Funktionen mit eigenen Werten; `task6.ts` baut Folgefehler daraus.
- `format.ts`: `phiNumber` zeigt immer drei Stellen. `texCheck.ts` kennt seitdem ln, lg, e, π und Beträge.

## Festlegungen zum Inhalt

- **Umformgrad** $\varphi = \ln\frac{\text{nachher}}{\text{vorher}}$ mit Vorzeichen; in die Umformarbeit geht der Betrag ein. Beim Draht zählt der Querschnitt ($\varphi = 2 \ln\frac{d_0}{d_1}$, Umformgrad der **Länge**, positiv).
- **Formeln** stehen nur in den Grundlagen in der Aufgabe, ab Vertiefung und in der Klausur muss man sie können.
- **Fließspannung:** Mittelwert aus Anfang und Ende. Werte und Wirkungsgrade sind Beispielwerte und so gekennzeichnet. Grenze „höchster Umformgrad je Stufe“ steht als Beispielwert in der Aufgabe.
- **Kalt und warm:** Genau genommen trennt die Rekristallisationstemperatur, bei Stahl passt „aus dem Ofen“. Nie Blei oder Zinn, die rekristallisieren schon bei Raumtemperatur.
- **Drehsinn** nur bei zwei Walzen fragen: Längswalzen gegeneinander, Quer- und Schrägwalzen im selben Sinn. **Knicken:** keine Zahl abfragen, nur „zu schlank knickt“.
- **Anisotropie, Quasi-Isotropie, Textur** wie in der Vorlesung: Einkristall, regelloser Vielkristall, ausgerichteter Vielkristall. Textur ist eine Form der Anisotropie: Zur Wahl steht deshalb nie „Anisotropie“ allein, sondern
  „Anisotropie eines Einkristalls“ (`label` in `TERMS`, Test), und gefragt wird nach dem Begriff, der **am besten** passt.
  Gefügeanisotropie (gestreckte Körner) neben Kristallanisotropie ist ergänzt, die Vorlesung nennt nur die Namen.
- **Glühen:** Rekristallisierend geglüht wachsen neue Körner; die Verfestigung ist weg, die Textur wird **meist schwächer** (nie „verschwindet sicher“). So steht es in jeder Erklärung.
- **Zipfel** hängen genau genommen daran, wie sich das Blech dehnt, nicht an der Zugfestigkeit; die Erklärung nennt die Proben deshalb nur einen Hinweis.
- **Gewinde zwischen Flachbacken:** Die Schraube rollt weiter, sie wandert nur nicht in **Längsrichtung**. „Bleibt an ihrem Platz“ gilt für runde Rollen.
- **Häufigster Fund der inhaltlichen Prüfung (31.12.2026):** Text zu einer falschen Antwort oder Tipp verrät die richtige; die Erklärung eines Schritts nimmt den nächsten vorweg (deshalb beim Gefügebild erst hinsehen, dann
  benennen; nach der Erklärung zum nahtlosen Rohr kein Produkt vom Schrägwalzen). Nennt eine falsche Rechnung zufällig die richtige Anzahl, steht sie nicht zur Wahl (`stageStep`).

## Bilder `src/ui/kon/`

- **Stauchen zum Anfassen** `data-testid="upset-play"` (`data-height`, `-diameter`, `-friction`; Regler `upset-height`, „Ohne Reibung“/„Mit Reibung“, Text `upset-text`). **Gefüge** `texture-play` (`data-state`
  guss/gewalzt/geglueht, Regler `texture-roll`, Glühen erst ab Stufe 5 von 10). **Walzarten** `roll-play` (`data-state` idle/run/done, Knopf „Walzen laufen lassen“; bei „Bewegung reduzieren“ sofort am Ende).
- Die Walzart ohne Ablauf (`kon-roll`) zeigt nur die Bewegung des Werkstücks, nie den Drehsinn der Walzen: danach wird gefragt. „Stauchen“ (`kon-upset`) zeigt statt des neuen Durchmessers ein Fragezeichen.

## Klausuraufgabe 6 (`exam/task6.ts`, 5 Punkte)

- a) Gefüge (2): Begriffe erklären (offen), drei Bilder, vier Aussagen, Arten der Textur oder Zugproben aus einem Blech. b) Umformgrad (2): Arbeit (Volumen, Fließspannung oder beides), zwei Stufen, Anzahl der Stufen, drei
  Richtungen oder Rohling. c) Verfahren (1): Walzart, Produkte, Gewinde, Bauart der Walzen, kalt und warm oder Einteilung.
- **Ausgeschlossen (`clash`), weil ein Teil den anderen verrät:** Glühen zwischen den Stufen neben Blech mit Textur oder kalt und warm; Fließspannung am Anfang und Ende neben kalt und warm.
- Negative Umformgrade gehen über `ownSigned` (`exam/shared.ts`) in den Folgefehler ein; kommt mit dem eigenen Wert null heraus, gilt der richtige.

## Tests

- `umformgrundlagen.test.ts` (`konTopicSuite`), `umformgrundlagenRechnung.test.ts` (jede Zahl aus Text und Bild mit eigenen Formeln, Bilder ohne Rechnung, Karten, Fehlerkatalog), `umShapes.test.ts`, Klausur in
  `konExamRechnung.test.ts`. Browser: `e2e/konstruktion-umformen.spec.ts`, Klausuraufgabe 6 mit Folgefehler in `e2e/konstruktion-klausur.spec.ts`.
