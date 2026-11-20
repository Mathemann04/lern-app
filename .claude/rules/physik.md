---
paths:
  - "src/engine/phys/**"
  - "src/engine/explain/physCards.ts"
  - "src/ui/phys/**"
  - "e2e/physik.spec.ts"
  - "docs/PLAN-M10.md"
  - "docs/PHYSIK.md"
---

# Notizen: Physik 1 (M10, Spur B)

Plan: docs/PLAN-M10.md, Inhalte in eigenen Worten: docs/PHYSIK.md. Fach `physik` („Physik 1“) in `ui/catalog.ts` mit
`activities: true`, `byArea: true` (Seite des Fachs nach Gebieten = Teilen der Vorlesung: Grundlagen, Kinematik, Dynamik,
Schwingungen; kommende Tätigkeiten blass mit „kommt noch“ über `CourseTile` mit `soonLabel`), `levelNames` wie Chemie
(drei Stufen; `ActivityScreen` zeigt dann „Wie schwer?“ mit den Namen statt der Zahlen). Tätigkeiten mit Vorsilbe `phys-`
(`isPhysCourse`, `isQuizCourse` für Chemie und Physik), Bausteine als `parts` mit `blockCombos` (`EINHEITEN_BLOCKS` in
`tasks/blocks.ts`, Gruppe `phys-einheiten`), Fehler `phys-…`, Denkfehler `phys-mis-…`.

- Engine wie Chemie, aber allgemein: `engine/quiz/topicEngine.ts` (Wissensfragen und Rechnungen, `calcShare`; Physik 0,75,
  Chemie 0,35) und `engine/quiz/calc.ts` (`Calc`, `CalcGenerator`, `tolerantWrongs`, `calcRegistry` mit Vorsilbe des
  Zufalls, `calcForm`). `phys/engine.ts`: `PHYS_CALCS`, `PHYS_TOPICS`, `physCourseEngine` (mit `exampleText` für das
  Beispiel auf der Seite der Tätigkeit), `physCardExample` (Rechnung einer Rechenart mit Untertyp `sub` für Lernkarten).
  Aufgabennummern wie Chemie (`quiz/numbers.ts`), keine Bausteine in der Nummer.
- Einheiten `phys/units.ts`: Baustein (`Atom`) mit exaktem Faktor zur SI-Einheit `Factor` = Bruch · π^k (eine Umdrehung
  2π rad) und Dimension (sieben Basisgrößen und der Winkel als eigene Größe); Vorsätze `PREFIXES` (T bis p), `atomOf`
  zerlegt „km“, „µs“, „hL“; Einheit = Liste von Bausteinen mit Hochzahl, Kurzschreibweise `unit('km/h^2')`,
  `unitLatex` (`\mathrm{kg{\cdot}m^2/s^3}`, µ als `\mu ` in `\mathrm`), `convertValue` (π genähert erst beim Wert).
- Umrechnungskette `phys/chain.ts`: Gleichheit `equality(a, b)` („1 km = 1000 m“, auch mit Hochzahlen wie 1 m³ = 1000 L),
  `prefixEquality` („1 µs = 10⁻⁶ s“), `cancelling` dreht sie so, dass der Baustein wegfällt (Potenz aus seiner Hochzahl),
  `buildChain` mit Lücken (`gap`), `cancelled` (Bausteine, die sich kürzen), `resultTex` nur im Ergebnis-Schritt,
  `done` = schon gekürzt. Bild `ui/phys/UnitChain.tsx` (Brüche als CSS mit KaTeX je Zahl und Baustein, Lücke gestrichelt,
  „Einheiten kürzen“ streicht schräg in `--vec-b`, `data-struck`, bei „Bewegung reduzieren“ ohne Bewegung); im
  Lernbildschirm über `GuidedStep.chain`, auf Lernkarten im fertigen Zustand.
- Baustein „Einheiten umrechnen“ `phys/generators/umrechnen.ts`: `CONVERSIONS` (Umrechnung, Stufen, Gleichheiten mit dem
  wegzukürzenden Baustein, Situationen mit `@` für die Größe und Werten), `WRONG_NUMBERS` (typische falsche Zahl je
  Gleichheit: 1 h = 60 s, 1 h = 100 min, 1 km = 100 m, 1 U = 1 rad oder 360 rad, 1 m³ = 10⁶ L …). Grundlagen und Vertiefung
  eine Lücke (bei zwei Faktoren eher die mit Potenz, 2π oder alter Einheit), Klausurniveau alle; kürzen beide Faktoren eine
  Einheit des Startwerts, ist die Reihenfolge frei (Form „r“/„v“). Form `umrechnen:<id>:<Stufe>:<Reihenfolge>:<Lücken>`,
  Stoff `<id>-<Situation>`.
- Baustein „Vorsätze und Zehnerpotenzen“ `phys/generators/vorsaetze.ts`: `ITEMS` (Größe mit Vorsatz in einer Situation,
  Ziel beim Wechsel `to`), `NEIGHBORS`, `CASE_SWAP` (M und m); Rechenarten `vorsatz-potenz` (Kette zur Einheit ohne
  Vorsatz), `vorsatz-ablesen` (Zehnerpotenz → Vorsatz, ein Schritt), `vorsatz-wechsel` (über die Einheit ohne Vorsatz),
  `vorsatz-formel` (Klausurniveau: `FORMULAS` P = W/t, E = P·t, W = F·s, f = 1/T, F = m·a; einsetzen mit
  Zehnerpotenzen, in SI ausrechnen, passender Vorsatz; Gramm zählt drei Zehnerpotenzen zum Kilogramm). Eine falsche
  Antwort mit anderem Vorsatz ist immer eine andere Größe (gleiche Zahl), nie dieselbe Größe anders geschrieben.
- Fehler `phys/errorRules.ts` (`course` je Tätigkeit, in `errorCatalog.ts` unter `phys-einheiten`), Fragen
  `phys/bank/einheiten.ts` (Nummern Stufe · 100 + n, Umrechnen ab 1, Vorsätze ab 21, Prüfen ab 41, Temperatur ab 61), Denkfehler
  `phys/misconceptions/einheiten.ts` und `einheitenWhy.ts` (die Erklärung verrät nie die Antwort einer Frage, in der der
  Denkfehler vorkommt; sonst eigene `why` an der Antwort). Lernkarten `explain/physCards.ts`, Ordner je Tätigkeit
  (`phys-einheiten`), Beispiele `{ phys: { course, kind, level, seed, sub } }`, gezeigt von `CardBody.tsx` mit Kette.
- Baustein „Einheiten prüfen“ (1a-2): `phys/formulas.ts` (Größen `QTY` mit Zeichen und Einheit, Gesetze `LAWS` als
  lhs = k · Π Größe^Hochzahl mit Situationen und `say`; `solveFor` stellt nach jeder Größe um, `written` schreibt mit Wurzel
  und Faktor davor wie 2π√…, `rhsLatex`/`formulaLatex` in der Reihenfolge `ORDER` (m g h, G m₁ m₂), `substLatex` setzt
  Einheiten ein, `substDim` rechnet Hochzahlen, Fehlerfassungen über `Substitution` (andere Einheit, umgedreht) und
  `firstAtomOnly`/`noRoot`; `formulaLevel`). Generator `generators/pruefen.ts`: Rechenarten `einheit-formel` (Pool je Stufe,
  `usable`), `einheit-basis` (`BASIS_TASKS`), `formel-pruefen` (`candidates`, `CHECK_POOL`); Reihenfolge der Fehler in
  `resultWrongs` zählt (erste Regel gewinnt). `units.ts`: `baseUnit`, `baseUnitOfDim` (kg, m, s … ohne rad).
- Baustein „Temperatur“ (1a-2): `phys/thermo.ts` (`convertTemp`, `convertDelta` exakt, `tempLatex` mit `{}^\circ`, Bild-Daten
  `thermoFigure` mit `shown`, `asked`, `reveal`), Generator `generators/temperatur.ts` (`SITUATIONS` je Skala, `CHANGES`;
  Rechenarten `temp-kelvin`, `temp-fahrenheit` mit Schritt `ansatz`, `temp-differenz`, `temp-kette`). Bild
  `ui/phys/ThermoScales.tsx` über `GuidedStep.thermo` (Lernkarte: `asked: null`, alles sichtbar). In Vorlagen nie `${}`
  schreiben (`$…${}^\circ$` wird zur Einsetzung); im Fließtext nie das Wort „null“ klein.
- Frei rechnen (1a-3): nur das Ergebnis eintippen, im Bildschirm des freien Modus (`FreeTaskScreen`, `FreeTask.quantity` mit
  `checkQuantity`, gebaut von `phys/free.ts` aus dem letzten Schritt mit `numeric`; Lösungsweg aus den geführten Schritten).
  `phys/quantity.ts`: `physNumeric` (Fehlerwerte mit Texten der Physik, fällt weg, was eingetippt richtig wäre oder einem
  früheren zu nah liegt; Optionen `units`, `tolerance`, `also`), `unitChoices` (Knöpfe: gleiche Größe mit Faktor, andere
  Größe mit Hinweis „Gesucht ist …“, Namen `KINDS`/`kindOf`), `TEMPERATURE_TOLERANCE` (0,5 % oder 0,05 Grad). Urteil
  `judgeQuantity` in `quantity/judge.ts` (`units`, `tolerance` an `NumericAnswer`). Rechenarten mit Zahl als Ergebnis tragen
  `free: true` und `numeric` im letzten Schritt (`answerLabel` am Task für „f =“); Fehler früherer Schritte weitergerechnet
  (`carried`, `viaRounded` in `temperatur.ts`). Engine: `hasFreeTask`, `prepareFree`, `ruleHint` aus dem ersten Schritt,
  `nextSeed` frei nur aus der Auswahl (sonst geführt). `PracticePage`: Physik frei nur mit `hasFreeTask`, sonst geführter
  Bildschirm; gezielt üben in Physik immer geführt. Gezielt üben `phys/focus.ts` (`physFinder` in `ui/practice.ts`).
  Tests `phys/free.test.ts`, `phys/focus.test.ts`, Browser-Tests am Ende von `e2e/physik.spec.ts`.
- Baustein „Signifikante Stellen“ (1b-1, Id `stellen`): `phys/digits.ts` (Messwert `Measured` = Ziffern mit Komma und
  Hochzahl, `measured('0,0450')`/`'3,20e-4'`; `significantMask`, `maskWith` für die Zählfehler `COUNT_RULES`, `zeroKinds`,
  `markedLatex` mit `\underline`, `writeDigits` ohne Zehnerpotenz nur, wo eindeutig, `roundTo` exakt bei 5 auf oder `cut`,
  `roundToDecimals`, `displayOf` acht Ziffern, `rangeOf` mit den Bereichsfehlern, `fixedLatex`), `phys/numberLine.ts` (Bild
  „Zahlenstrahl“ `rangeLine`/`roundLine`, gezeichnet von `ui/phys/NumberLine.tsx` über `GuidedStep.numberLine`, nur nach der
  Antwort; Lernkarte zeigt es fertig). Generator `generators/stellen.ts`: `READINGS` (Messwerte je Situation, Stufe aus der
  Art der Nullen), `CONVERTED` (Umrechnen mit Vorsatz, Klausurniveau), `ROUND_SITUATIONS` (Formel mit `#Zeichen`, Text mit
  `@Zeichen`, Schlüssel ohne Backslash und Leerzeichen: `\bar v` → `barv`; `exact` genaue Zahl, `pi`, `middle` =
  Zwischenergebnis im Klausurniveau, `linked` = Werte paarweise); Rechenarten `stellen-zaehlen`, `genauigkeit`, `runden`, kein
  freier Modus. Falsche Antworten aus `powerWrongs`, `convertWrongs`, `roundWrongs` (Reihenfolge = Vorrang). Gezielt üben:
  Zählen und Zehnerpotenz nur mit Werten, in denen der Fehler vorkommt; Runden zieht neu, bis er dasteht (`ROUND_RULE_LEVELS`).
  Fragen ab Nummer 1101 (Hunderterstelle = Stufe), Karten `phys-stellen`, `phys-genauigkeit`, `phys-runden`. Tests
  `phys/stellen.test.ts` (Gegenrechnung mit Kommazahlen und eigenen Formeln je Situation, keine falsche Antwort
  gleichwertig, Katalogbeispiele, Bild passt). Hinweis für Skripte: in Python nie `\frac` in normalen Zeichenketten
  (wird zum Steuerzeichen), immer `r"""…"""`.
- Baustein „Messreihen“ (1b-2a, Id `messreihen`): `phys/series.ts` (Messreihe `Series` = exakte Werte mit Nachkommastellen,
  `seriesOf(ints, d)`; `meanOf`, `squareSumOf`, `absSumOf`, `valueSquareSumOf`, `sqrtOf` auf 24 Ziffern, `sigmaOf` mit n − 1;
  `fixedOf` feste Nachkommastellen gerundet oder `cut`, `roundedUncertainty` eine Stelle, nur wenn Runden = Aufrunden, erste Ziffer
  3 bis 9, Stelle ≤ 0; `resultLatex` „(x ± u)\,Einheit“; Bild-Daten `seriesFigure` mit `reveal` 'mean'/'band'/null, `words` und
  `solvedWords`, Lernkarte `seriesAllShown`). Bild `ui/phys/SeriesChart.tsx` über `GuidedStep.series` (`data-mean`, `data-band`,
  `data-deviations`), auf Lernkarten der letzte Schritt mit Bild. Generator `generators/messreihen.ts`: `SITUATIONS` (29, `#` = Zahl
  als Wort, `spread` normale Streuung mit σ etwa 3 bis 9 Einheiten der letzten Stelle, `wide` Stoppuhr von Hand, `fine` feines
  Gerät), `drawInts` (Mittelwert genau mit `exact` 'zero'/'d'/'d1'); Rechenarten `mittelwert` (frei mit eigener Toleranz: ein
  Fünftel der letzten Stelle der Messwerte), `standardabweichung` (frei;
  Stufe 1 aus der Summe, 2 mit Mittelwert, 3 aus den Messwerten), `messergebnis` (Stufe 1 und 2, Fälle `ResultCase` gleich, grob,
  fein, null; `CASE_OF_RULE` für gezieltes Üben), `auswertung` (Stufe 3, k = 1, 2, 3 nach 68/95/99,7 %, fein nur mit k = 1).
  Falsche Antworten `meanWrongs`, `squareWrongs`, `sigmaWrongs`, `resultWrongs` (Reihenfolge = Vorrang), `roundResult`. Fragen ab
  1121, 1221, 1321, Karten `phys-mittelwert`, `phys-standardabweichung`, `phys-messergebnis`. Tests `phys/messreihen.test.ts`.
- Baustein „Messabweichungen“ (1b-2b, Id `abweichungen`): `phys/deviation.ts` (Zielscheibe `TargetFigure` mit `hits` auf Radius 1,
  `center`, `cls` = Streuung `klein`/`gross` × `offset`, `after` = ganzes Bild erst nach der Antwort; `drawTarget` zieht normal verteilt
  mit Mindestabstand, verschiebt auf den Schwerpunkt und prüft `classOfHits` mit festen Grenzen; Anteile `STRIPS` in Hundertstel
  Prozent 15/235/1350/3400 je Seite, `shareOf(lo, hi)` mit Grenzen in σ oder `null` = Rand, `insideShare`, `percentLatex`; Bild
  `GaussFigure` mit Kurven gleicher Fläche `densityAt`, `ticks` mit `name`, `shade` mit `after`, `strips` 'after'/'always', `truth`;
  Lernkarte `gaussAllShown`). Generator `generators/abweichungen.ts`: `SCENARIOS` (28, systematisch mit `remedy`, Drift mit `drift`, nicht
  im Klausurniveau), Rechenarten `abweichung-art` (Schritte art, abhilfe, wirkung je Stufe; Zielscheibe am letzten Schritt mit `after`),
  `zielscheibe` (Stufe 1 `targetReadTask`, Stufe 2 `targetPickTask` mit `Choice.target` A bis D, `DEVICES`), `gauss-anteil` (Stufe 1
  innen/bereich, 2 innen + halb/rand/gross, 3 ring/schief/rand mit `sigma` aus einem Ergebnis für 95 bzw. 99,7 % und/oder `anzahl`;
  `rangeWrongs` je Form des Bereichs, `shareExplanation`; Situationen `GAUSS_SITUATIONS` aus den Messreihen), `gauss-vergleich`
  (streuung, versatz, betrag; `drawPair`). Gezielt üben: kommt der Fehler in der Stufe nicht vor, zählt er nicht (sonst endlos `null`).
  Bilder `ui/phys/TargetFigure.tsx` (`data-class`, `data-center`, als Antwort `compact`) und `ui/phys/GaussCurve.tsx` (`data-shade`,
  `data-strips`, `data-curves`) über `GuidedStep.target` und `GuidedStep.gauss`, auf Lernkarten der letzte Schritt. Fragen ab 1141,
  1241, 1341, Karten `phys-messabweichung`, `phys-gauss-kurve`, `phys-gauss-anteile`. Tests `phys/abweichungen.test.ts` (Faustregel
  gegen eigene Tabelle und echte Normalverteilung, Treffer nachgerechnet, Bild passt, Katalogbeispiele). Rechnungen ohne Formel oben
  sind erlaubt, brauchen dann `note`.
- Baustein „Skalare und Vektoren“ (1b-3, Id `verschiebungen`): `phys/displacement.ts` (Osten $+x$, Norden $+y$; `Heading` axis/diagonal/
  angle mit `headingAngle`, `swappedAngle` = Winkel von der anderen Achse aus gelesen, `headingText`; `Bearing` = α gegen die
  Ost-West-Linie mit `ref` O/W und `side` N/S, `bearingOf`, `bearingTex`, `bearingKey`; `componentLatex` genau mit einer Nachkommastelle
  bei Zehnteln, sonst drei gültige Ziffern, `lengthLatex` drei gültige Ziffern ohne Zehnerpotenz, `columnLatex` als Spalte; Bilder
  `chainDrawing(spec, stage)` mit Stufen gegeben/komponenten/richtung/fertig, `lineDrawing` (Rückweg versetzt, Verschiebung eigene
  Zeile), `arcDrawing` (Uhrzeiger `clock`), alle als `VectorDrawing` mit `compass` und gleichem `extent`). Generator
  `generators/verschiebungen.ts`: `TRIPS` (22, `axisOnly` nicht im Klausurniveau), Rechenart `verschiebung` (Varianten summe, rueckweg,
  fehlt; Schritte schraeg (L3), komponenten bzw. rueckweg bzw. ansatz + komponenten, richtung (ab L2, bei fehlt erst L3), betrag mit
  `numeric`, also frei), `weg-verschiebung` (linie L1/L2, eck L2, bogen L3 aus `ARCS`; nur geführt). Folgefehler über `slipsOf`
  (Vorzeichen, sin/cos, Meter). Gezielt üben: `VERSCHIEBUNG_LEVEL_RULES`, `WEG_LEVEL_RULES`, `FOCUS_VARIANT`. Fragen 1161–1164,
  1261–1264, 1361–1362, Karten `phys-skalar-vektor`, `phys-verschiebungen`, `phys-vektor-richtung`, `phys-weg-verschiebung` (Lernkarten
  zeigen `task.resultDrawing`). Tests `phys/verschiebungen.test.ts` (Teilstrecken aus dem Aufgabentext gelesen und mit eigenen
  Einheitsvektoren gerechnet; jede falsche Antwort = Wert ihres Fehlers; Bild passt und zeigt nichts vor der Antwort).
- Tests: `phys/pruefen.test.ts` (jede Formel mit Zahlen nachgerechnet, Einheit unabhängig über Einheitenwechsel: alle
  Größen mit 2^Hochzahl malnehmen, falsche Einheiten nie gleich, Katalogbeispiele), `phys/temperatur.test.ts` (Gegenrechnung
  mit Kommazahlen, Bild passt, Katalogbeispiele, Zahlen der Wissensfragen), `phys/einheiten.test.ts` (Gegenrechnung mit eigener Tabelle der Faktoren, Ketten kürzen sich, Katalogbeispiele,
  Schritte und Texte, jede Regel kommt vor und steht auf einer Karte, Abwechslung je Baustein und Stufe: mindestens 65
  Formen unter 200, keine über 5 % an 400 gemessen), `phys/guessing.test.ts` (Ratefallen wie Chemie), Browser-Test `e2e/physik.spec.ts`.
- Tätigkeit „Bewegungen“ (2a-1, Id `phys-bewegung`, blau, Gruppe `phys-bewegung`, `BEWEGUNG_BLOCKS` in `tasks/blocks.ts`; 2a-2 und 2a-3
  bringen „Beschleunigen und Bremsen“ und „Fall und senkrechter Wurf“): eigene Fragensammlung `bank/bewegung.ts` (Nummern Stufe · 100 + n
  ab 101), Denkfehler `misconceptions/bewegung.ts` und `bewegungWhy.ts`, Fehler `phys-bew-…` mit `course: BEWEGUNG`, Karten `phys-…` mit
  `topic: BEWEGUNG` in `explain/physCards.ts`, Ordner `phys-bewegung` in `cards.ts`, Fehlerstatistik in `errorCatalog.ts` (dazu
  `phys-zeit-dezimal` und `phys-vorsatz-falsch` aus „Einheiten und Messwerte“). Tests je Tätigkeit: `einheiten.test.ts` prüft Fehler und
  Denkfehler nur noch von `phys-einheiten`, `bewegung.test.ts` die der Bewegungen.
- Bewegungen `phys/motion.ts`: Bewegung als Stücke `MotionPiece` (t0, t1, x0, v0, a), `chainPieces`, `positionAt`, `velocityAt`,
  `displacementOf`, `pathOf`; Zahlen `valueLatex` (drei gültige Ziffern mit Nullen am Ende), `givenLatex`, `qtyLatex`, `clockText`. Bild
  „Bewegung abspielen“ `MotionFigure` (Einheiten des Bilds `xUnit`/`tUnit`/`vUnit` mit `vFactor`, `clock` für Uhrzeiten, `marks`, `secant`
  für die Gerade vom Start zum Ende) als `task.resultMotion`, gezeichnet von `ui/phys/MotionFigure.tsx` (`data-testid="motion-figure"`
  mit `data-state` start/run/pause/done, `motion-track`, `motion-readout`, `motion-xt`, `motion-vt`, `motion-slider`; Knöpfe „Abspielen“,
  „Auf Anfang“, Regler „Zeit verschieben“; ohne Abspielen das Ende) im Ergebnis, frei nach „Richtig!“ und im Lösungsweg, auf Lernkarten.
- Baustein „Gleichförmige Bewegung“ (2a-1, Id `gleichfoermig`) `generators/gleichfoermig.ts`: `MOVERS` (18 Situationen, Art `kmh`/`ms`/`mms`,
  `pause` als Satz mit @ und #, `back` für Hin und zurück, `basicOnly`), `ROUTES` (9 Fahrten mit Kilometern). Rechenart `gleichfoermig`:
  Stufe 1 `plainBasic` (Formel, einsetzen), 2 `plainDeeper` (Formel, umstellen, in SI einsetzen über `givenOf` mit den Umrechnungsfehlern),
  3 `routeTask` (Varianten ort/zeit/geschwindigkeit; Achse zu größeren Kilometern im Text, Zeitspannen aus `SPANS`, Orte mit Toleranz
  1 % der gefahrenen Strecke). Rechenart `mittlere-geschwindigkeit`: `meanBasic`, `meanDeeper` (Pause über `drawPause`: km/h in Minuten
  mit Falle Zehnersystem, m/s in Sekunden), `meanBack` (Gesamtzeit, Verschiebung, $\bar v$, Tempo), `meanRest`. Antworten mit Zahlen über
  `valueChoices` (6 % zur Lösung, 3 % untereinander, `scale` für Orte, `positive` für Zeiten). Erst Situation, dann Zahlen (`retry`), sonst
  überwiegen Situationen mit oft passenden Zahlen. Gezielt üben: `GLEICH_LEVEL_RULES`, `MITTEL_LEVEL_RULES`, `MEAN_FOCUS_VARIANT`.
  Aufgabentext endet mit der Frage (`exampleText` nimmt dann nur ihn). Tests `phys/bewegung.test.ts` (Werte aus dem Text gelesen und mit
  eigener Tabelle in SI nachgerechnet, Fehlerwerte des letzten Schritts, Formeln, Bild passt, frei, gezielt, Abwechslung), Browser-Test
  `e2e/physik-bewegung.spec.ts`.
- Baustein „Beschleunigen und Bremsen“ (2a-2, Id `beschleunigt`) `generators/beschleunigt.ts`: Größen `Sym` v0, v, a, t, s in SI (`Q5`, beim
  Bremsen a < 0), `complete` rechnet aus drei Größen die übrigen; `ACCELERATORS` (19 Situationen: `start` als Satzteil mit „aus dem Stand“,
  `speeds` in km/h oder m/s, `accels`, `brakes` als Beträge, `mass` als ablenkende Angabe, `driver` für den Anhalteweg, `km` für lange
  Bremswege, `road` für nasse Straße). Grundformeln `BASE` je fehlender Größe, `SOLVED[fehlend][gesucht]` mit `right` und `alts` (typische
  Fehler als Formel mit Wert; `isolated` = schon aufgelöst), `REST` für die Grundlagen aus dem Stand (zwölf Arten). Rechenart `beschleunigt`:
  Stufe 1 `restTask`, 2 `deeperTask` (`COMBOS`), 3 `chainTask` (`CHAINS`: erst x mit der Formel ohne y, dann y mit `SOLVED[my][y]`; Fehler der
  ersten Größe mit ihren Werten `vals` weitergerechnet) oder `stopTask` (Anhalteweg, etwa 30 %). Schritte `standStep` (nur bei „aus dem
  Stand“/„bis zum Stillstand“), `axisStep` (nur beim Bremsen), `formulaStep`, `rearrangeStep`, Einsetzen mit `insertWrongs` (nicht
  umgerechnet, Umrechnungsfehler für alle Angaben einer Einheit zugleich, Bremsen mit a > 0, falsch umgestellt); falsche Formeln, die mit den
  Werten der Aufgabe auf 1 % dasselbe ergeben, fallen weg (`alike`), jeder Schritt braucht drei Antworten. Text `accelText` (Masse zuletzt
  vor der Frage), Frage `askOf`. Rechenart `bremsweg-faktor`: `FACTOR_KINDS` (Abhängigkeit als Hochzahlen, falsche mit `faktor-linear`,
  `-quadrat`, `-kehrwert`), Schritte „Wie hängt es ab?“ (nur Proportionalitäten, die Formel steht in der Frage), Stufe 3 „Faktor“, Ergebnis;
  Rechenweg mit Brüchen der angegebenen Zahlen; nasse Straße nur als Anteil in Prozent `WET_SHARES` (keine zweite Verzögerung neben dem gerundeten alten Wert). Falsche Zahlen beim Einsetzen nur aus falschen Formeln, die zur Wahl standen (`shownAlts`). Bild: `accelFigure` mit `aUnit`/`aFactor` (`MotionFigure` zeichnet dann den Pfeil
  `data-arrow="a"` mit `data-direction` mit/gegen, `--vec-b`, und $a$ in der Anzeige; ohne `aUnit` wie in 2a-1). Fragen 121–124, 221–223,
  321–323 (Teil `beschleunigt`), Karten `phys-beschleunigt`, `phys-bremsen`, `phys-bremsweg-faktor`. Tests `phys/beschleunigt.test.ts`
  (Angaben aus dem Text gelesen, eigene Formeln; Formeln zum Auswählen mit `parseLatexEquation` eingelesen und ausgewertet), `bewegung.test.ts`
  prüft nur noch `gleichfoermig`; Browser-Test `e2e/physik-beschleunigt.spec.ts`.
  Seit 2a-3 auf Klausurniveau auch `timeTask` (Form `beschleunigt:3:zeit:<an|brems>`, Untertyp `<Fahrzeug>:<an|brems>:zeit`): $s = v_0\,t +
  \frac{1}{2}\,a\,t^2$ als quadratische Gleichung, beim Bremsen die kleinere Lösung (`phys-bew-zweite-loesung`), beim Beschleunigen die positive
  (`phys-quad-negative-zeit`); `TIME_ONLY` für gezieltes Üben. In `chainTask` werden Fehler der ersten Größe nur weitergerechnet, wenn sie dort
  als Antwort standen.
- Baustein „Freier Fall und senkrechter Wurf“ (2a-3, Id `fall`) `generators/fall.ts`, Rechenart `fall`: `FALLERS` (17 Situationen: `drop` =
  Fall aus der Ruhe mit Höhen und Boden `BODEN`/`WASSER`, `up` = Wurf nach oben mit Prädikat `@` für „mit v₀“, `origin` Abwurfstelle/
  Abschussstelle/Düse, `kmh` für Pfeil und Leuchtkugel; `high` = Wurf von einer Höhe mit `down`, ob auch nach unten; `mass` ablenkend), `G` =
  9,81. Stufe 1 `BASIC` (elf Arten, Größen `h`, `t`, `v` bzw. `v0`, `ts`, `hs`, `tf`, Formel schon aufgelöst; Form `fall:1:<gegeben>-<gesucht>`).
  Stufe 2 `DEEP` (neun Arten mit Achse $z$ nach oben: Grundformeln `BASE_Z` je fehlender Größe, `BASE_PLUS` als Fehler `phys-fall-plus-g`;
  `axisStep` = eine Zeile mit allen Werten, jede falsche ändert genau einen; `topStep` „Höchster Punkt“; Umstellen mit Vorzeichen der Wurzel;
  Form `fall:2:<Art>[:kmh][:m]`). Stufe 3 `highTask` (`zeit`, `aufprall`, `gipfel`, `marke` je `auf`/`ab`; Nullpunkt am Boden, `z0 = h`;
  `ansatzStep` mit Zahlen ohne Einheiten, `rootsStep` aus `generators/quadratic.ts` mit `QUAD_SLIPS` `phys-quad-nenner` und `phys-quad-minus-b`,
  dann „Sinnvolle Lösung“ mit weitergerechneten Fehlern) und `twoTimesTask` (`zwei:hinauf`/`zwei:zurueck`, zwei positive Lösungen). Angezeigte
  Höhen mit bis zu drei Nachkommastellen, nie unter $0{,}2\,\mathrm{m}$. Gezielt üben: `FALL_LEVEL_RULES`, `firstOf` probiert die Arten
  durch, bis der Fehler dasteht. Bild: `MotionFigure` mit `vertical`, `xName: 'z'`, `ground`, `platform`, Körper `ball`
  (`ui/phys/MotionFigure.tsx`: Achse mit Pfeil nach oben, Marken links mit gestrichelten Hilfslinien, Turm, Boden schraffiert, Pfeile für $v$
  und $a$ mittig auf Höhe des Körpers, `data-orientation="vertical"`, `data-pointing` up/down, `data-ground`, `data-platform`). Fragen 141–144,
  241–244, 341–343 (dazu 324 im Teil `beschleunigt`), Karten `phys-freier-fall`, `phys-senkrechter-wurf`, `phys-zeit-quadratisch`. Tests
  `phys/fall.test.ts` (Angaben aus dem Text gelesen, eigene Formeln, jeder Fehlerwert des letzten Schritts, Formeln mit `parseLatexEquation`
  ausgewertet, Lösungen lösen die Gleichung, Bild passt), Browser-Test `e2e/physik-fall.spec.ts`.
- Baustein „Einholen und Treffen“ (2b-1, Id `einholen`) `generators/einholen.ts`, zwei Rechenarten: `einholen` (frei) und `fahrplan` (nur Stufe 3,
  nicht frei, endet mit der Uhrzeit). Körper `Agent` (who/the/acc/dat/gen, Index `idx` für $x_\mathrm{L}$, Fürwörter über den Artikel). `PAIRS`
  (16 gleichförmige Paare, `mode` treffen/einholen, `unit` kmh = km, h, km/h und Verzögerung in min bzw. ms = m, s, m/s; `kmhIn` eine
  Geschwindigkeit in km/h zum Umrechnen; `mark` für „an der Brücke vorbei“; `timetable` für den Fahrplan). Fälle `CONFIGS` treffen,
  treffen-spaeter, vorsprung, spaeter (erster Körper bei 0 ab t = 0, zweiter $x_2$ mit Formel, falschen Ortsfunktionen `x2Alts` und
  allgemeinen Lösungen `tAlts`, je mit Wert). Stufe 1 `basicTask` (Fragen zeit, weg-a, weg-b, geschwindigkeit, abstand), Stufe 2 `deepTask`
  (Ortsfunktionen, gleichsetzen, einsetzen, dann ort/weg-b/fahrzeit), Stufe 3 `startTask` mit `STARTERS` (11 Szenen ampel/vorsprung/entgegen,
  `scene` mit {v} {a} {d} {start}, `vmax` glaubhaft) und `distanceTask` (größter Abstand). Treffzeit `meetRoot(c0, cv, h, τ)` = größere Lösung
  von h (t − τ)² = c0 + cv t. Zwei Ortsfunktionen stehen untereinander in einem `aligned` (`twoLines`), sonst brach die Formel am Handy um.
  Folgefehler nur aus Antworten, die vorher wirklich dastanden (`shownKept`), eigene Fehler eines Schritts vor weitergerechneten mit
  derselben Regel (`carry`). Gezielt üben: `EINHOLEN_LEVEL_RULES`, `FAHRPLAN_RULES`. Bild: `MotionFigure` mit `idx`, `second` (Körper, Name,
  Index, eigene Stücke über dieselbe Zeit; in `linearFigure` mit `passing` schon vor $t_0$ unterwegs, sonst steht er bis $t_0$) und `meet` (Zeit und Ort in den Einheiten des Bilds; km/h-Aufgaben in min); `ui/phys/MotionFigure.tsx`
  zeichnet dann zwei Spuren (`data-lanes="2"`, `data-lane`, zweiter Körper `--vec-c`), Namen darüber (`motion-legend`), Anzeige in zwei Spalten (Tempo ohne Vorzeichen),
  zwei Kurven je Diagramm, Treffpunkt `data-meet` erst ab der Treffzeit (`data-met` am Bild), ohne Fläche unter v(t). Fragen 161–164, 261–264,
  361–364, Karten `phys-treffen`, `phys-ortsfunktionen-gleichsetzen`, `phys-einholen-anfahren`. Tests `phys/einholen.test.ts` (Angaben aus dem
  Text gelesen, auch die Reihenfolge der Platzhalter einer Szene; Formeln mit `\mathrm`-Index für den Formel-Leser zu `v_X` umgeschrieben),
  Browser-Test `e2e/physik-einholen.spec.ts`.
- Baustein „Bewegung in Abschnitten“ (2b-2, Id `abschnitte`), zwei Rechenarten, beide frei. `generators/abschnitte.ts`, Rechenart `abschnitte`:
  `MOVERS` (12, `kmh` für die Vertiefung, `accel2` zweimal beschleunigen, `noBrake`, Aufzug `vertical`); Stufe 1 `basicTask` (Varianten
  anfahren-fahren, fahren-bremsen, anfahren-bremsen, zwei-beschleunigungen; Form `abschnitte:1:<Variante>:<Frage>`), Stufe 2 `deepTask`
  (`DEEP_ASKS` strecke-a/strecke-t/zeit/mittel, erster Schritt Skizze `vtOptions`), Stufe 3 `jumpTask` (`JUMPERS`, `JUMP_ASKS`, Achse $z$ nach
  oben, a-t-Skizze), `rocketTask` (`ROCKETS`, `rocketAsks`, Feuerwerk ohne Landung) und `topTask` (Höchstgeschwindigkeit, Ansatz, Gleichung,
  Lösungen `vPairLatex`, `phys-abs-zu-schnell`). Angaben im Text immer als „$t_1 = 12\,\mathrm{s}$“ (Tests lesen sie so). Weitergerechnete Fehler
  nur aus Antworten, die dastanden (`via`, `carry`: eine Regel, ein Wert). `generators/grenzen.ts`, Rechenart `fahrt-grenzen`: `ZONES` (Vorgabe,
  Längen, Straße/Schiene/Wasser), `VEHICLES` (`avoid`), `VEHICLE_PAIRS`; Schritt `grenzen` mit vier Folgen (richtig, nur Vorgabe, nur Höchstwert,
  größere; `distinctSpeeds`), Untertyp `<Frage>:<Anzahl>:<Fahrzeug>` bzw. Stufe 3 `<Frage>:<schneller>-<langsamer>`. Skizzen als Antworten:
  `Choice.motionSketch` (`MotionSketch` in `motion.ts`: Achse, Form x/v/a, Stücke), gezeichnet von `ui/phys/MotionSketch.tsx`
  (`data-testid="motion-sketch"`, `data-shape`, `data-axis`). Bild: `MotionFigure.sections` (Grenzen `data-section`, Nummern, Anzeige
  `motion-section`, am Bild `data-sections`/`data-section`) und `aPanel` (`motion-at`, Stufen `data-step`). Fehler `phys-abs-…` (26), Fragen
  181–184, 281–284, 381–384, Karten `phys-abschnitte`, `phys-abschnitte-diagramme`, `phys-abschnitte-senkrecht`, `phys-fahrt-grenzen`. Tests
  `phys/abschnitte.test.ts` (Angaben aus dem Text, eigene Formeln, Bild ohne Sprung in v, Skizzen passen), Browser-Test `e2e/physik-abschnitte.spec.ts`.
