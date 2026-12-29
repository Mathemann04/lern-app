---
paths:
  - "src/engine/exam/**"
  - "src/engine/mathExam/**"
  - "src/engine/wk/exam/**"
  - "src/ui/exam/**"
  - "src/ui/examOverview*"
  - "e2e/math-exam.spec.ts"
---

# Notizen: Klausurmodus (allgemein, Mathe M13, Werkstoffkunde M5)

Plan: docs/PLAN-M13.md. Konstruktion mit offenen Antworten und Reihenfolgen in
`konstruktion-klausur.md`. Chemie-Einzelheiten (Klausuraufgaben 1 bis 5, Probeklausur, Klausur-Start) in `.claude/rules/chemie.md`.

- Allgemein (`src/engine/exam/`): Typen `types.ts` (Aufgabe aus Teilen, Fragen mit `build(chosen, truth)`, `final`,
  `paperFirst`, `form` für die Abwechslung), Bewertung `grade.ts` (Folgefehler, `share`, `final`), `fromStep.ts` (Schritt einer
  geführten Aufgabe → Frage; seit M13 hier statt in `chem/exam/`), `bySubject.ts` (`examTaskFor`, `examErrorInfo` für Chemie und
  Mathe; Seiten nutzen nur das).
- Eintippen in Kästchen (M13 Schritt 1a): `ExamItemBuild.entries` (`ExamEntries`: Kästchen `EntryGroup`, Tastatur, `check` wie im
  freien Modus, `valueOf` für spätere Fragen) und `correctEntries` (gegen die ganz richtige Antwort, wenn sie wegen eines
  Folgefehlers abweicht). Antwort `eingabe:<JSON>` (`entryAnswer`, `entryInputOf`), `enteredOption` in `grade.ts`: richtig →
  erwartete Antwort, erkannter Fehler → die falsche Antwort mit diesem Fehler, sonst eigene Antwort (`entriesContent`), nicht
  fertig ausgerechnet → halbe Punkte, unlesbar → offen. Oberfläche `ui/exam/EntryEditor.tsx` (lädt erst bei Bedarf, bringt
  MathLive mit; „Übernehmen“ lehnt Unlesbares mit Hinweis ab), in `ExamParts.tsx` vor dem Ziffernblock der Chemie; mit Kästchen
  gilt `paperFirst` nicht (Tippen verrät nichts). Auswertung: einzelne Formeln (Tabellen, Matrizen) unter dem Namen in `FitWidth`
  (`LabeledAnswer`), sonst ragten sie am Handy heraus.
- Mathe (`src/engine/mathExam/`): `index.ts` (`MATH_EXAM_TASKS` Nummer → Aufgabe, `mathErrorInfo` über `vectorErrorRule`),
  `items.ts` (`stepItem`: Frage aus einem Schritt, Kästchen über `stepCheck`/`entryGroupsOf` aus `linalg/vectorFree.ts`, mit
  `values` tragen die Antworten ihre Werte als Brüche; `typed: false` nur Auswahl; `numberOptions`/`numberEntries` für Zahlen,
  die aus früheren Antworten folgen; `rationalOf`, `valuesOfInput`). Nummern = Bausteine im Katalog (`examBlocks` am Fach Mathe
  in `ui/catalog.ts`, 13 Bausteine mit Häufigkeit, Punktespanne, Farbe, Bild, `practice` = Tätigkeit und Bausteine, `ready`);
  `catalog.test.ts` vergleicht `ready` und Punkte mit der Engine.
  - Aufgabe 8 `inverse.ts`: Gauß-Jordan aus `jordanSteps` (`invTasks.ts`, Fall plain/swap über `jordanMatrix` Stufe 4), Fragen
    ohne die Tabelle davor, alle `paperFirst`, `a-ablesen` ist `final` mit Kästchen (Matrix); manchmal b) $A\vec x = \vec b$
    mit der eigenen Inversen (`inv-side`, `inv-not-inverted`). 6 oder 7 Punkte, jede Frage mit mindestens drei Antworten.
  - Aufgabe 13 `determinant.ts`: `paramDet` aus `detTasks.ts` (gemeinsam mit `detParam` der Tätigkeit; 4 × 4 oder 5 × 5 mit
    `entwickeln-1`/`entwickeln-2`), Kontrollwert immer; b) `detConditionStep` (nur Auswahl) und `detRootsStep` (`final`); c)
    `c-det` für ein festes $a \ne 0$ (keine Nullstelle), dann 1 bis 3 Regeln (`ruleItem`, `dependsOn: ['c-det']`, Fehler aus
    `factorSlips` und `det-scalar-power`; bei eigenem Wert 0 mit dem richtigen weiter).
  - Aufgabe 10 `lgsParam.ts` (M13 Schritt 1b): ganze Aufgabe aus `LGSP_BUILDERS` Stufe 5 (lgspFull zweimal, lgspRhs,
    lgspTarget, lgspDet zweimal unter sechs), Schritte nach Id in Teile: a) bis `bedingung` (`final`), b) der Rest. Punkte je
    Schritt in `POINTS` (spalte 1,5, tausch 0,5, det 1,5, bedingung 1,5, stufenform 1,5, sonderfall 1,5, rang 1, loesung 2,
    b-wert 2, vorgabe 2,5), zusammen 7 bis 11. Fragen in a) ohne Tabelle und ohne Zahl auf der Stufe, `bedingung` ohne
    Stufenform bzw. Determinante; bei lgspDet die Rang-Frage ohne Stufenform. Teil b) zeigt die Stufenform wie einen
    Kontrollwert; `loesung` ohne „gibt es unendlich viele“, Rang bei zwei Parametern ohne „b ≠ …“. Alles `paperFirst`
    (die Antworten zu Bedingung und Sonderfall nennen die Sonderwerte); `bedingung`, `sonderfall`, `rang` nur zum Auswählen.
  - Aufgabe 12 `matrices.ts` (M13 Schritt 1b): a) fünf Ausdrücke mit drei Matrizen (`candLatex`/`candFormat` aus
    `matrixTasks.ts`), drei definiert (keine reine Summe, kein 1 × 1), einer nicht, eine Falle aus `trapsFor` (Inverse oder
    Determinante einer nicht quadratischen Matrix, Fehler `mat-inverse-nonsquare`, `mat-det-nonsquare`); je Ausdruck eine
    Frage „Definiert? Welches Format?“ (0,5, Antworten `$E \in \mathbb{R}^{m \times n}$` bzw. „ist nicht definiert“). b) die
    ersten beiden definierten der Liste ausrechnen (`productStepQ`/`combStep`, 1,5), neutral gefragt („der erste definierte
    Ausdruck aus a)“, Kästchen „Ergebnis =“), sonst verriete b), welche definiert sind. c) Matrizengleichung aus
    `MGL_BUILDERS` (mglBasic, mglFactor, mglWrap, Stufe 4 oder 5, nur 2 × 2) allgemein: ordnen 0,5, ausklammern 1,
    malnehmen 1 (`final`), Fragen ohne die Gleichung darunter. d) ausrechnen (klammer, rechts, det 0,5, inverse 1, produkt
    1,5, letztes `final`), Fragen und Kästchen (`StepItemOptions.label`: M, R, det M, M⁻¹, X) ohne die allgemeine Lösung.
    `numericItems`: det, inverse und Produkte rechnen mit den eigenen Werten davor (`ownValues`, Faktoren der Produkte aus
    `step.falk`, neu gebaut mit `detTwoStep`, `inverseWithDet`, `productStepQ`, `merged` hängt die ganz richtige Antwort an);
    nach `mgl-mult-side` in c) zählt X von derselben Seite als Folgefehler. Buchstaben von a) und c) verschieden. 8 bis 12
    Punkte.
  - Aufgabe 9 `vectors.ts` (M13 Schritt 1c): gemeinsame Vektoren a, b fest, c mit Parameter in einem Eintrag (`pickTriple`,
    `withParam`, `names` aus `spatTasks.ts`). a) spitz oder stumpf je nach Parameter (`angleSteps`: ohne Wert mit 0° oder 180° im Lösungsbereich, `parallelAt`; Bedingung nur Auswahl,
    Ungleichung `final`), b) komplanar (`sarrusStep` 2, Wert `final`), c) in etwa der Hälfte Volumen von Spat oder Tetraeder
    mit Betrag und zwei Lösungen (`volumeSteps`, mehrere V probiert; nur die Lösungen, 2,5, ohne die Frage nach der
    Gleichung: Deren Antworten zeigten das Spatprodukt aus b), d) Fläche von Dreieck oder Parallelogramm aus a und b
    (`crossStep` 2, `areaStep` 1,5 `final`). 9 bis 12 Punkte. Noch nicht als Teil: Winkel, Vektor gegebener Länge senkrecht
    zu zwei Vektoren, Projektion (in der Tätigkeit da).
  - Aufgabe 11 `geometry.ts` (M13 Schritt 1c): zwei Teile mit je eigener Angabe (Anweisung und Formel im Text des Teils,
    `givenLatex` leer): a) `posLines` Stufe 3 bis 5 oder `meetLines` 4, 5; b) `distPointPlane` 3, 4, `distPointLine` 4,
    `distLines` 3, 4, `distParallel` 3, `meetLinePlane` 3, 4. Arten für je 100 Versuche fest (sonst überwiegen die leicht zu
    bauenden). Keine gleichen Namen in a) und b), auch nicht für Punkte, die erst in einer Frage stehen (`objectNames`).
    Anweisung `neutral`: „Die Geraden … sind parallel.“ und „Zeige, dass … parallel“ werden zu „Prüfe, ob …“. Punkte je
    Schritt 1, Verbindungsvektoren 0,5, 5 bis 12.
    `final` nur bei ausgerechnetem Ergebnis (Abstand, Schnittpunkt, Punkt, Lösungen), nicht bei der Lage (raten) und nicht
    bei meetLines (Wert von a und Schnittpunkt sind zwei Ergebnisse).
    `withoutResults`: Fragen ab der zweiten nur mit der ersten Zeile, frühere Ergebnisse daraus entfernt („$t = -2$“ →
    „$t$“, „$\overrightarrow{KL} = (…)$“ → Name), Koordinatenform nach „alles auf eine Seite“ weg (dafür „auf die linke Seite, sodass rechts 0 steht“, sonst gälte die Gegenzahl auch; M13 Schritt 10); Gleichungen mit Parameter
    (`SELECT_ONLY`) nur zum Auswählen.
  - Test für alle Mathe-Aufgaben: Keine Frage enthält das Ergebnis einer früheren Frage desselben Teils (lange rechte Seiten
    und kurze Werte wie `$t = -2$`); fand auch in Aufgabe 13 „Für welche $a$ ist $\det A = 0$?“ (jetzt neutral).
  - Tests `mathExam.test.ts`: Punkte je Aufgabe in `RANGE`, alles richtig = alle Punkte (auch eingetippt), eingetippte typische Fehler werden
    erkannt, Gegenprobe mit Laplace bzw. $A \cdot A^{-1} = E$, bei 12 Formate und Ergebnisse aus den angezeigten Matrizen und $X$ in die Gleichung eingesetzt, bei 10 keine Tabelle in a), Folgefehler, Abwechslung (100 Formen unter 200, keine über 3 %).
- Seiten: `ExamTaskPage.tsx` für alle Fächer (`examTaskOf` im Katalog: Gebiet bei Chemie, Baustein bei Mathe; Mathe: X und
  „Zurück“ zum Klausur-Überblick, „Bausteine üben“, Nummer unten, neue Aufgabe meidet die letzten Formen über `pickFresh` und
  `recentForms('klausur-<fach>-<N>', 0)`). Klausur-Überblick `ExamOverviewPage.tsx` mit `examTasksOf` (Zeilen aus Gebieten oder
  Bausteinen; Bausteine ohne Klausuraufgabe grau „Klausuraufgabe kommt noch“), `PracticeBlocksLink` („Bausteine üben“: setzt
  `skipParts` auf die übrigen Bausteine und Stufe 4, `practiceSelection` in `examOverview.ts`). Klausur-Karte: `ExamStartCard`
  in `SubjectScreen.tsx` (Fächer mit `mock`: `MockExamCard`; Mathe: `BlockExamCard`). Route
  `#/klausur/<fach>/aufgabe/<N>` mit ein- oder zweistelliger Nummer, `#/klausur/mathe` über `examSubjectOf`.
  Browser-Test `e2e/math-exam.spec.ts`.
- Probeklausur Mathe (M13 Schritt 2): Schlüssel je Art (`mathe-la` „Nur lineare Algebra“, später Analysis und ganz) statt
  Fach: Route `#/probeklausur/<key>` (`route.key`), `MockSession.subject` und `MockRecord.subject` sind der Schlüssel
  (Chemie: `chemie`). Katalog `examBlocks.mocks` (`MockSpec`: key, label, minutes, points, blocks), `mocksOf(subject)` und
  `mockInfoOf(key)` liefern `MockInfo` für beide Fächer (Chemie aus `mock`, `part`). Engine `mathExam/mock.ts`
  (`MATH_LA_MOCK`, `MATH_MOCKS`, `MATH_PASS` 40/100/90, `mathMockExam`: je Baustein Runde für Runde eine Aufgabe mehr, bis
  `exactPick` genau 50 findet, zwischengespeichert; `pickMathMockId` meidet grobe Formen der letzten drei), allgemein
  `mockExamFor`/`pickMockIdFor` in `exam/bySubject.ts`, `MockTask.block` (Nummer des Bausteins, Chemie = `no`),
  `blockHints` in `exam/mock.ts`. `MockExamPage.tsx` für beide (`isBlockMock`): Mathe ohne Periodensystem
  (`ExamTools periodic={false} cards={MATH_LA_FORMULA_CARDS}`), Navigation mit so vielen Spalten wie Aufgaben, Eintippen
  auch bei Kästchen, `mathPassText` (hochgerechnet), `BlockHints`, Unterbrechen zur Seite des Fachs, Links zum Überblick.
  Verlauf speichert bei Mathe `blocks` und `maxes` (`examAttempts` nimmt daraus Punkte und höchste Punkte je Baustein;
  Chemie wie bisher über `mockTaskOrder`); `mockSummary(subject, history, key?)`. Antworten bis `MAX_ANSWER_LENGTH` (4000)
  Zeichen (vorher 200: Matrizen gingen beim Neuladen verloren). Wiederholung ganzer Klausuraufgaben in `state/reviews.ts`
  (`recordExamTaskReview` unter 80 % → Fach 0, fällig nach einem Tag; `examTaskReviews` → fällige Nummern; Schlüssel
  `klausur-mathe:<N>`), nachgeführt bei Abgabe der Probeklausur und von „Klausuraufgabe üben“. Kachel „Wiederholen“ und
  Überblick (`ExamReviewSection`) führen zur am längsten fälligen Klausuraufgabe. Tests `mathExam/mock.test.ts`, Browser-Test
  in `e2e/math-exam.spec.ts`. Aufgabe 11: meetLines in a) nie mit meetLinePlane in b) (`compatible`), sonst fehlte etwa
  jede tausendste Nummer.
  Seit 8b-5 `MATH_AN_MOCK` (`mathe-an`, Bausteine 1 bis 7, 50 Punkte): `spread` (zufällige unter allen genauen Wahlen der Runde,
  `exactPicks` mit Grenze und Abschneiden über kleinste/größte Restsumme; `mathe-la` nimmt die erste, Startwerte im Test festgehalten),
  `once: [4]` (Ableitungen nur in den ersten `ONCE_ROUNDS` Runden einmal). `mathMockForms`/`mockFormsFor` → `MockRecord.forms`,
  `recentMockForms` → `pickMockIdFor(key, recent, known)`. `MockSpec.scope` (Satzteil „linearen Algebra“/„Analysis“),
  `MATH_FORMULA_CARDS[key]`, `FormulaList` benennt Ordner über `courseOfCards`. Karte: je Probeklausur eine Kachel; Deckblatt zeigt
  eine andere laufende (`other`, „Andere offene Probeklausur“) und fragt vor dem Start nach.
  Seit Schritt 9 `MATH_FULL_MOCK` (`mathe-ganz`, „Ganze Klausur“, 13 Bausteine, 90 Minuten, 100 Punkte, in `MATH_MOCKS` und im Katalog
  zuerst): `sometimes` (Baustein → Anteil der Altklausuren, 2: 13/16, 3: 8/16; `blocksOf` entscheidet mit dem Zufall der Nummer vor dem
  Ziehen, darum 11 bis 13 Aufgaben, `MockTask.block` und `no` passen dazu), `candidates: 3` (`pickMockIdFor`, sonst 6). Katalog
  `MockSpec.optional` (Test gegen `sometimes` und `count/of`). Deckblatt: „11–13“, Liste mit „(nicht in jeder Klausur)“, mit Nummer die
  Aufgaben dieser Klausur; „Klausur beginnen“ zeigt „Wird vorbereitet …“ und rechnet nach dem nächsten Zeichnen. `TaskNav`: mehr als
  sieben Knöpfe am Handy in zwei gleich langen Zeilen (CSS-Variablen `--nav-phone`, `--nav-all`). `mathPassText` ohne Hochrechnung,
  wenn die Klausur 100 Punkte hat. Kachel „Klausur-Überblick“ über zwei Spalten, wenn die Zahl der Kacheln ungerade ist. Aufgabe 13
  `buildDetExam` mit bis zu 2000 Versuchen (vorher 200: etwa 2 von 1000 Nummern ohne Aufgabe, z. B. 229651).
- Aufgabe 7 `limit.ts` (M13 Schritt 3c, „Grenzwert mit L’Hospital“): Arten aus der Tätigkeit „Grenzwerte“ über
  `buildLimitTask(ref, kind)` (`analysis/limitTasks.ts`), Listen mit Gewicht `SINGLE` (hosp2, hospMix, hosp3, hosp1, hospAt,
  diffRecip, prodLog, prodInf, prodExp) und für zwei Grenzwerte (etwa ein Viertel, `chooseKinds` einmal je Nummer) `FIRST`
  (einmal L’Hospital) und `SECOND` (bis 4 Punkte, andere Art), zusammen höchstens 7. Ein Grenzwert: Angabe in `givenLatex`,
  Titel „Grenzwert mit L’Hospital“; zwei: Formel im Text der Teile, Titel „Grenzwerte …“. Jeder Schritt eine Frage mit 1
  Punkt, alle `paperFirst`, Ids `a-form`, `a-bruch`/`a-nenner`, `a-ableiten-k`, `a-wert` (`final`). Erneutes Einsetzen
  (`einsetzen-k`, `art-k`) fällt weg; die Frage zum k-ten Ableiten (k ≥ 2) beginnt mit „Es steht wieder $\frac{0}{0}$ da“
  (Form aus dem ausgelassenen Schritt), ihr Lösungsweg mit dessen Begründung. Die Frage zum Grenzwert nennt nie den Bruch
  davor (bei $x \to \infty$: „Lass $x \to \infty$ gehen“). Eintippen nur beim Grenzwert, wenn die Antwort eine Zahl ist
  (`limitEntries`: Tastatur `limit`, `checkLimitAnswer` aus `limitEngine.ts`, `exact` für halbe Punkte bei ungekürzt).
  `mathErrorInfo` kennt auch `lim-…` und die Fehler aus „Ableiten“ (deren Text trägt die Antwort selbst). Tests in
  `mathExam.test.ts` (Gegenprobe an der angezeigten Funktion mit Kommazahlen, Arten und Anteile, Eintippen mit π).
- Aufgabe 4 `derivatives.ts` (M13 Schritt 4b-1, „Ableitungen“): drei Funktionen $f(x)$ aus dem Baukasten „Ableiten“
  (`derivEntries` mit `EXAM_DERIV_BLOCKS`, `buildFromEntry`): a) Stufe 3, b), c) Stufe 4, drei verschiedene Baupläne, Hauptregel
  nicht dreimal gleich (`shapeOf`), keine andere Basis als $e$ (`otherBase`), reine Zahlen als Summand weg (`withoutNumbers`).
  Fallen: eine Funktion sicher mit `konstante`/`faktor`/`x-hoch-e`, in 35 % eine zweite beliebige. Bauplan und Fallen je Versuch
  (`planFunctions`), ein Teil wird mit demselben Bauplan bis zu 8-mal neu gebaut (`buildPart`), bis jede Frage drei Antworten hat.
  Fragen aus `planForExpression(…, Stufe 3)` ohne `regel`; Schritte mit weniger als drei Antworten fallen weg (außer dem Ergebnis),
  der Satz mit u und v aus einer ausgelassenen Frage nach u' kommt vor die nächste Frage. Ids `a-u`, `a-v`, `a-aussen`,
  `a-innen`, `a-ergebnis` (`final`); Summe: je Summand mit Tiefe ≥ 2 der ganze Rechenweg (`a-1-u` … `a-1-ergebnis`, nicht `final`,
  f'(x) in Frage und Lösungsweg durch $\left(\ldots\right)'$ ersetzt), sonst eine Frage `a-2` (`singleStep` aus `guided/plan.ts`,
  Konstante 0,5 Punkte); lineare Summanden ohne Frage, außer mit Konstante einer Falle ($\ln 3 \cdot x$, 0,5 Punkte). Eintippen:
  `derivativeEntries` (Form `term`, Tastatur `derivative`, `checkAnswer` wie im freien Modus, erst beim Prüfen vorbereitet, an
  Stellen mit aussagekräftigen Werten der Ableitung `checkPoints`; passt die Eingabe zu einer falschen Antwort der Frage, deren
  Fehler und Erklärung, `grade.ts` wählt bei gleichem Fehler die Antwort mit dieser Erklärung). Zwischenspeicher für 100 Nummern (Bauen etwa 0,15 s). Tests in `derivatives.test.ts` (nicht in den gemeinsamen von
  `mathExam.test.ts`): Gegenprobe numerisch am Term der Frage und an der angezeigten Funktion, Fallen, Bausteine, Eintippen.
- Aufgabe 3 `inverseFunction.ts` (M13 Schritt 5a-2a, „Umkehrfunktion“; seit 5a-2b auch mit Parameter): Familie
  einmal je Nummer aus `EXAM_FAMILIES` (logisticGap, logistic, recipLn, negLn je doppelt, expDecay, mob, expRecip, mobExp; mit
  Parameter je einmal logisticPar, gapPar, negLnPar, recipLnPar, expRecipPar, expDecayK, logisticK, gut ein Drittel),
  `buildInverse(rng, 4, family)` aus `analysis/inverseTasks.ts` (nichts mit vorgegebenem Bereich), Ränder aus
  `analysis/edges.ts` (`edgeSteps`). Teile mit Buchstaben der Reihe nach: Definitionsbereich (`-definition`, nur wenn nicht ℝ),
  Ränder (`-rand`, `-luecke`), `-monotonie` (Auftrag neutral), `-wertemenge` (nur wenn nicht ℝ), `-aufloesen-k`/`-bruch-…` (½)
  und `-umkehrfunktion` (`final`, Kästchen `term` mit `name` „Deine Umkehrfunktion“, Tastatur `inverse`, `checkInverseAnswer`
  mit den falschen Antworten der Frage zuerst), `-bereiche` (`dependsOn` Definitionsbereich und Wertemenge, `expected` =
  `inverseRangesContent(eigenes W, eigenes D)`). Antworten zu Bereichen tragen `value: { set }` (`setOf`). Fragen der Teile mit
  einer Frage kurz („Was ist $D_f$?“). Tests in `inverseFunction.test.ts` (nicht in den gemeinsamen von `mathExam.test.ts`).
  Mit Parameter (`t.param`): `intro` „Gegeben ist für einen Parameter $a > 0$ die Funktion“, Tastatur `{ kind: 'inverse', param }`,
  Fragen zu den Rändern zusätzlich mit der Karte `fkt-parameter`; die Tests prüfen für vier Werte des Parameters
  (`valuesOf`), den Parameter erkennen sie an der Angabe (`paramOf`).
- Aufgabe 2 `graphReading.ts` (M13 Schritt 5b-2a, „Graph ablesen“; 5b-2b bringt $r \cdot 2^{ax} + b$): Art einmal je Nummer aus
  `GRAPH_EXAM_KINDS` (cos sechsmal, sinFree, arctan), Aufgabe aus `buildWaveWith(rng, { level: 4, seed }, Art, Schritte)` in
  `analysis/waveTasks.ts`. Graph auf dem Blatt: `ExamTask.graph`/`resultGraph` (allgemein; `TaskGiven` in `ui/exam/ExamParts.tsx`
  zeigt nach der Abgabe `resultGraph`, auch in der Probeklausur). Ids `a-ruhelage`, `a-amplitude`, `b-periode`, `b-kreisfrequenz`,
  `c-laufzeit`, `c-phase`, bei sinFree `c-funktion` (`final`), bei arctan `a-mitte`, `a-faktor`, `a-verschiebung`; Punkte in
  `POINTS` (cos 4, sinFree 5, arctan 3), alles `paperFirst`. Antworten tragen `value: { wave: PV }`; `valueItem` (Kästchen
  `checkWaveEntries` mit einem Wert, `valueOf` über `pvOf`), Folgefehler `omegaFollow` (2π/T_eigen), `phaseFollow` (ω_eigen ·
  (φ/ω)_eigen, `normRange`), `functionItem` (Gleichung aus den eigenen Werten, falsche aus `functionWrongs`, nur mit anderer Kurve,
  Kästchen `term` „Deine Funktionsgleichung“, Tastatur `derivative` mit Konstanten, `checkWaveFunction`); Rechnungen, die aus π^−1…π^1
  hinausführen, fallen über `attempt` auf „ohne Folgefehler“ zurück. Form `abl2|Art|<Form der Tätigkeit>`. Tests in
  `graphReading.test.ts` (nicht in den gemeinsamen von `mathExam.test.ts`): Gegenprobe an den gezeichneten Punkten des Graphen.
  Seit 5b-2b Art `exp` (einmal unter neun): `expParts` mit `a-asymptote`, `a-startwert` (`startFollow`), `a-verdopplung`,
  `b-exponent` (`exponentFollow`), `b-funktion` (`expFunctionItem`, `final`, Kästchen `term`, `checkExpFunction`: Basis 2 nicht fertig),
  5 Punkte; `pvOf` erkennt auch Vielfache von ln 2 und 1/ln 2.
- Aufgabe 1 `rationalFunction.ts` (M13 Schritt 6b-2, „Gebrochen-rationale Funktion untersuchen“): `examPlan(seed)` (Stufe 4 oder 5, Art der
  Asymptote, hebbare Lücke etwa 20 %, doppelte Nullstelle etwa 80 %; Rückfall ohne doppelte, dann ohne hebbare), `buildCurve(…, asy, { hebbar })` aus
  `curve/curveTasks.ts` (`examConfig`, mit Schritt `senkrecht` auch bei Lücken). Ids `a-zerlegen`, `a-definition`, `a-kuerzen`, `a-luecken` (alle Lücken
  in einer Frage, `gapsItem`, Wert `{ gaps }`), `a-wert`, `b-zerlegen`, `b-nullstellen` (Wert `{ zeros }`), `b-achse`, `c-senkrecht`, `c-division`,
  `c-asymptote`, `c-annaeherung`, `d-vorzeichen` (`schemeItem`: `dependsOn` a-luecken, b-nullstellen, `expected` aus `ownPoints`), seit 6b-3 `e-skizze` (vier
  Skizzen, `ExamOption.curveSketch`, in Antworten und Auswertung `CurveChoice`; Annäherung ½, Skizze 1 Punkt); Punkte in `POINTS`,
  alles `paperFirst`, kein `final`. Eintippen in `curveEntries.ts`: `listEntries` (Form `number` mit `name`, `suffix`, `hint`; `readList` trennt mit
  Semikolon, Komma, `{,}`; `multi` für Nullstellen mit Vielfachheit), `numberEntries` (ungekürzt `unfinished`, `exact`), `termEntries` (Asymptote,
  Vergleich an fünf Stellen); ein Name davor darf stehen („x = 2“, „t(x) = …“, „f'(x) = …“; seit dem Rückweg zu GitHub am 17.12.2026,
  `curveEntries.test.ts`), `entriesContent` zeigt genau den Namen des Kästchens dann nur einmal; Fehler über `curveErrorRule` (auch in `mathErrorInfo`). `ExamTask.resultSketch` zeigt `TaskGiven` nach der Abgabe. Zwischenspeicher
  für 100 Nummern. Tests in `rationalFunction.test.ts` (nicht in den gemeinsamen von `mathExam.test.ts`).
- Aufgabe 5 `tangents.ts` (M13 Schritt 7c, „Tangenten“): `examPick(seed)` (Art, Stufe, Funktion aus `EXAM_PICKS`), `buildTangentTask` der Tätigkeit,
  Fragen über `item(step, id, spec)` (`stepItem` mit `paperFirst`, Punkte aus `POINTS` je Schritt-Id oder `spec.points`, `value` je Antwort,
  `entries`, `follow`: erwartete Antwort mit den eigenen früheren Antworten, ersetzt eine gleiche falsche Antwort). Werte: `{ d }` Ableitung (auch
  eingetippt über `valueOf`), `{ y, m }` Berührpunkt, `{ m, b }` Tangente, `{ xs }` Stellen (Text über `xsOfContent`). Ids `a-ableitung`,
  `a-punkt`/`c-punkt`, `-gleichung`, `b-probe`, `a-stellen`, `b-art`, `b-tangenten`, `a-ansatz`, `a-beruehrstellen`, `a-werte`, `a-parameter`,
  `a-ableitungen`, `b-paar`. Folgefehler auch mit Brüchen als Stellen (`exactAt`, ohne e-Funktion) und lockerer Zahlengrenze (`evOwn`);
  `zerosFollow` (Stellen aus der eigenen Ableitung), `ansatzFollow` (`durchEquation`); `b-art` und `a-ansatz` mit `dependsOn`, weil ihre Antworten
  Stellen bzw. Ableitung nennen. Form `tan5|<Form der Tätigkeit>`, Zwischenspeicher für 100 Nummern. **Falle:** Kästchen ohne eigenen Wert brauchen
  `valueOf: () => null` (sonst liefert `enteredOption` über `Object.prototype.valueOf` das Kästchen-Objekt als Wert). Tests in `tangents.test.ts`
  (nicht in den gemeinsamen von `mathExam.test.ts`).
- Aufgabe 6 `curveDiscussion.ts` (M13 Schritt 8b-3, „Kurvendiskussion“): `examPlan(seed)` (Stufe, e/ln 7 : 9, Form aus `SHAPES`, Zusätze `EXTRAS`
  Krümmung/Wertemenge/Skizze, je Ableitung „zeigen“ oder „kontrolle“), `buildDiscFor(rng, level, shape, questions)` aus `curve/discTasks.ts`,
  Rückfälle `extrasChain`; ohne Krümmung `WITHOUT_CURV` (lxlog, equad); elogi fehlt (Monotonie mit nur einem Fehler). Ids `a-definition`,
  `a-nullstellen`, `b-rand`, `b-begruendung`, `c-ableitung`, `c-stellen`, `c-monotonie`, `c-extrema`, dann der Reihe nach `-ableitung2`,
  `-wendestellen`, `-kruemmung`, `-wendepunkte`, `-global`, `-wertemenge`, `-skizze`; Punkte in `POINTS`, 11 bis 16 (`DISC_EXAM_POINTS`), alles
  `paperFirst`, kein `final`. Fragen über `item(step, id, spec)` wie bei Aufgabe 5. Werte: `b-rand` → `[links, rechts]` (`follow.edges`),
  `c-extrema` → `{ exts }`. Folgefehler aus `curve/discFollow.ts` (`discFollow(fn)`: `extremaOfMono`, `inflOfCurv`, `extrema`, `edges`;
  `rangeWith`). Eintippen: `listItemEntries` (Tastatur `{ kind: 'curve', exp: true }`, `CURVE_EXP_KEYBOARD`), `valueOf: () => null`.
  `dependsOn` gegen Verraten (Notizen in docs/PLAN-M13.md). `discExamSource(seed)` gibt die Aufgabe der Tätigkeit für die Tests
  (`checkTask`). Form `kd6|<Modi>|<Form der Tätigkeit>`, Zwischenspeicher 100 Nummern. Tests in `curveDiscussion.test.ts` (nicht in den
  gemeinsamen von `mathExam.test.ts`).
- Werkstoffkunde (M5 Schritt 3c): `examBlocks` am Fach wie Mathe, aber geschätzter Bauplan (ohne `of` und `count`; Punkte `[0, 0]` = „Punkte
  offen“), `mockNote`, `reviewQuestions` (Karte und Überblick zeigen die fälligen Fragen wie Chemie, `ExamTaskPage` legt keine Klausuraufgabe in
  die Wiederholung), `ExamBlock.topics` → „Themen üben“ (`PracticeTopicsLink`, `topicsSelection` in `ui/examOverview.ts`: Mischung auf der
  höchsten Stufe, übrige Themen und Unterthemen abgewählt; Mathe seit M14-3 bei Aufgabe 7, seit M14-4 bei Aufgabe 2 auf Stufe 4, Knopf „Bausteine üben“ über
  `topicsLabel`/`isBlockSubject`). Engine `wk/exam/index.ts` (`WK_EXAM_TASKS`, `wkErrorInfo` aus `WK_ERROR_RULES`).
  Aufgabe 9 `wk/exam/task9.ts`: Plan aus System (eutektisch, Randlöslichkeit, peritektisch 30 : 40 : 30), Punkt für d) (`leverSpots`: `tieSpots(s,
  true)` mit `caseAt`, nicht auf einer Nummer; erst das Feld, dann der Punkt) und $c_0$ für c) und e) (`alloysOf`: `coolingAlloys` mit Gefüge oder
  Intervall; erst die Folge der Abkühlkurve, dann die Legierung); e) Gefüge zu 65 %, wenn `structureCases` $c_0$ hat. Fragen aus den Schritten der
  Themen (`typeStep`, `featureStep`, `fieldStep` 'drawn' an `labelSpots` bzw. im Punkt, `coolingStep`, `tieStep`, `shareStep`, `primaryStep`,
  `primaryShareStep`, `intervalSteps`), alle `paperFirst`, Zusatzzeilen der Antworten im Text (`withCaptions`), in d) $c_0$ → $c_1$ (`asC1`). Ids
  `a-typ`, `a-merkmal`, `b-feld-<n>`, `c-abkuehlkurve`, `d-feld`, `d-links`/`d-rechts` (Wert = Zusammensetzung), `d-anteil` (`dependsOn` beide
  Enden, `shareContent`, Folgefehler nur mit Enden beiderseits von $c_1$, `SHARE_OPTIONS` 4), `e-primaer`/`e-anteil` oder `e-ende`/`e-intervall`.
  `ExamTask.figure` (Blatt, `wk-zd:…,leer,nummern,p<c₁>@<T>`) und `resultFigures` (nach der Abgabe) zeigt `TaskGiven` über `FigureById` (lazy).
  Form `zd9|System|c₀|Kurve|Felder|Feld d|Seite|e`, Zwischenspeicher 100 Nummern. Tests `wk/exam/task9.test.ts` (Gegenprobe durch Abtasten,
  Folgefehler, nichts verraten, Abwechslung auch von Kurve, Feld in d) und Teil e) je Typ), Browser-Test „Klausur (Schritt 3c)“ in
  `e2e/werkstoffkunde.spec.ts` (Nummern 4, 1, 14).
  Aufgabe 3 `wk/exam/task3.ts` (Schritt 4c, „Zugversuch“, 10 Punkte): Angabe `intro` mit Messwerten aus `sample` (Gruppe zufällig), Teile a)
  `a-querschnitt`, `a-streckgrenze`, `a-zugfestigkeit`, `a-verhaeltnis` (4), b) `b-bruchdehnung`, `b-einschnuerung` (2), c) `c-streckgrenze`,
  `c-bedeutung` (2; `pointStep` an einer zweiten Probe, Bild `figure` mit Lupe und Nummern, `resultFigures` mit Namen), d) `d-streckgrenze`,
  `d-kraft` (`boltLoadParts`, `boltForceStep`) oder `d-erste-zahl`, `d-zweite-zahl` (`boltBackwards`) (2). Antworten tragen ihren Wert
  (`valueOfContent` liest ihn aus dem KaTeX); `followItem`: mit falschen Antworten in `dependsOn` rechnet der Schritt mit den eigenen Werten
  neu (Folgefehler = `expected`), unter 3 % Abstand gilt das richtige, mindestens vier Antworten. Form `zv3|Gruppe|Gruppe c|Fragen c|Schraube`,
  Zwischenspeicher 100 Nummern. Tests `wk/exam/task3.test.ts` (Gegenprobe aus den Zahlen der Angabe, Stellen am Bild, Folgefehler, nichts
  verraten, Abwechslung), Browser-Test „Klausuraufgabe 3 (Schritt 4c)“ in `e2e/werkstoffkunde.spec.ts` (Nummern 1, 2; Folgefehler mit 2).
