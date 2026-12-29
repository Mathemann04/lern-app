---
paths:
  - "src/engine/kon/assembly*.ts"
  - "src/engine/kon/jo*.ts"
  - "src/engine/kon/buildCases.ts"
  - "src/engine/kon/errorChains.ts"
  - "src/engine/kon/errorRulesMontage.ts"
  - "src/engine/kon/montage*.test.ts"
  - "src/engine/kon/texCheck.ts"
  - "src/engine/kon/bank/montage*.ts"
  - "src/engine/kon/generators/montage*.ts"
  - "src/engine/kon/misconceptions/montage*.ts"
  - "src/engine/explain/konMontageCards.ts"
  - "src/ui/kon/PlateView.tsx"
  - "src/ui/kon/plateParts.tsx"
  - "src/ui/kon/JointView.tsx"
  - "src/ui/kon/AssemblyView.tsx"
  - "e2e/konstruktion-montage.spec.ts"
---

# Notizen: „Montagegerecht gestalten“ (`kon-montage`, M15 Schritt 3a, 29.12.2026)

Allgemeines zum Fach in `konstruktion.md`. Stoff: docs/konstruktion/konstruktion-teil2.md, Abschnitt 8. Gebiet Fügen, drei Unterthemen `bauweisen`, `fuegen`, `pokayoke`,
Anteil erzeugter Aufgaben 0,6, geführt und frei.

## Engine `src/engine/kon/`

- `assembly.ts`, **Platte:** Bohrbilder `PATTERNS` (mm, Mitte = 0, y nach oben), `Plate` = Bohrbild, Ansicht 0 bis 7, Merkmal, Bund. Acht Lagen `LAGEN` (0 bis 3 gedreht um je 90° nach links, 4 bis 7 dasselbe
  mit der Rückseite vorn). `fittingPoses` sucht **alle** Lagen, in denen jede Schraube greift (auch krumme Winkel, 0,5 mm Spiel), nicht nur die acht; `countPoses` zählt passende und falsche,
  getrennt nach Drehen und Wenden. Merkmale: `pfeil` (nur eine Lage richtig), `seite` (beschichtete Seite hinten, verdreht erlaubt), `oben` (Aussparung oben, beide Seiten gleich), `egal`.
  Ein Bund verbietet das Wenden. `isSafe` = keine falsche Lage passt, `allowsAllRight` = keine verlangte Lage fällt weg.
- `lookOf`/`differentLooks`: Ohne Pfeil sehen manche Lagen gleich aus. Bilder mit mehreren Lagen zeigen jede Ansicht nur einmal; beim Zählen sagt die Aufgabe „Zähle jede Lage einzeln, auch wenn
  man sie der Platte nicht ansieht“. `plateOf` nimmt die nächste Ansicht, wenn sonst eine Bohrung an der Aussparung läge.
- **Halter** (`Bracket` = Lochabstand, Schraube, Höhe): `swappable` = gleiche Bohrungen, `swapHurts` = dazu verschiedene Höhe. Ganz gleiche Halter sind kein Fehler.
- `joints.ts` (neun Fügestellen, je gut und ungünstig, mit Mangel, Abhilfe, Grund und falschen Gründen), `joining.ts` (Anteile der Fügezeit 100/70/60 %, Vorgänge eines Arbeitsplans, Bauweise als
  `Design` = Teile in Cent, Montage in Sekunden, Werkzeug in Euro), `buildCases.ts` (Beispiele zum Zuordnen, zehn Fälle mit geänderter Bedingung), `errorChains.ts` (Quelle → Handlung → Fehler → Folge).
- Generatoren: `montageLagen.ts` (Lagen beurteilen, gefährliche Lage antippen, zählen, Bohrbild wählen, Bohrung versetzen), `montageBaugruppe.ts` (Halter tauschen, Baugruppe mit vier Teilen, Fehlerkette),
  `montageFuegen.ts` (Bild wählen, Stelle antippen, Fügezeit bis zur Ersparnis im Jahr), `montageBau.ts` (Bauweise zuordnen und wählen, Arbeitsplan, ein Teil oder mehrere). `countStep`
  (`montageShared.ts`) für Anzahlen (genau, auch 0), `amountStep` für Beträge und Zeiten.
- 20 Rechenfehler in `errorRulesMontage.ts`, die gemeinsamen Zahlen der Beispiele stehen oben in der Datei.

## Festlegungen zum Inhalt

- **Fügezeit:** Bohrung angefast 70 %, Stift angefast 60 % der Zeit mit scharfen Kanten. Die Anteile stehen in jeder Aufgabe, beide Fasen zusammen kommen nie vor (dazu sagt die Vorlesung nichts).
- **Gefährlich** ist die Lage, die passt und falsch ist. Was nicht passt, fällt sofort auf.
- **Schräg versetzen reicht beim Quadrat nicht:** Wird die Bohrung genau auf der Diagonale verschoben, passt die gewendete Platte noch. Dasselbe gilt für eine dickere Bohrung in der Ecke; beim Rechteck reicht beides.
- **Nur zwei Bohrungen** (`zwei`) macht kein Versetzen sicher, gedreht passen sie immer: Mit dem Rat „versetzen“ kommt dieses Bohrbild nie vor. In einer Baugruppe hat jede Platte ein eigenes
  Bohrbild, sonst gäbe es einen zweiten Fehler. Fällt im Arbeitsplan das Schrauben weg, steht kein „Werkzeug wechseln“ darin. Alles in `montageRechnung.test.ts` geprüft.
- **Symmetrisch ist nicht schlecht:** Wo jede Lage richtig ist, ist volle Symmetrie die beste Lösung. Zu jeder Abhilfe gehört ihr Preis (weniger Gleichteile, das Gehäuse muss mit geändert werden).
- **Bauweisen:** Die Fälle liegen deutlich auf einer Seite; bei „ein Teil oder mehrere“ liegt die geplante Stückzahl mindestens ein Fünftel neben der Grenze. Alle Zahlen sind erfunden.
- Folgt ein eigener Schritt (Grund, Abhilfe, Preis), nennt die Erklärung davor nur den Mangel. „Warum falsch“ zu einer guten oder schlechten Stelle nennt nie die Abhilfe.
- Gerundete Stunden nie mit „=“ weiterrechnen: Der Betrag wird mit dem Bruch $\frac{\dots}{3600}$ geschrieben (Test `checkEquations`).

## Bilder `src/ui/kon/`

- Ids oben in `assemblyFigures.ts` (13 Arten, `kon-platte` bis `kon-kette`). `PlateView.tsx` + `plateParts.tsx` (Platte, Lagen, Versatz, Platte zum Anfassen), `JointView.tsx` (Fügestellen, Fasen),
  `AssemblyView.tsx` (Halter, Baugruppe, Tabellen, Bauweisen, Kette). Gewinde gestrichelt, Bohrungen gefüllt; von hinten ist der Pfeil gestrichelt, die beschichtete Seite trägt Streifen.
- **Platte zum Anfassen** `data-testid="plate-play"` (`data-pose`, `-verdict`, `-wrong`, `-running`): Knöpfe „Drehen“ und „Wenden“, vier Bohrbilder, zwei Regler `plate-left`, `plate-down` (Schritte von 4 mm), alle acht
  Lagen zum Antippen, Urteil `plate-verdict` mit Vorteil oder Preis. Start aus der Id (`kon-platte-spiel:quadrat,16-0`), im Ergebnis von „Bohrung versetzen“ mit der eigenen Änderung.

## Tests

- `assembly.test.ts` probiert jede Platte in Schritten von einem Grad aus (eigene Formeln), `montageRechnung.test.ts` rechnet jede Aufgabe aus Text und Bild nach, `montage.test.ts` prüft Fragen, Fehler und Abwechslung.
- `texCheck.ts` (nur für Tests): kleiner Rechner für gesetzte Formeln, auch von `kostenRechnung.test.ts` benutzt.
- Browser: `e2e/konstruktion-montage.spec.ts` (sucht seine Aufgaben über die Art in der Engine).
