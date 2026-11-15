---
paths:
  - "src/engine/exam/**"
  - "src/engine/mathExam/**"
  - "src/ui/exam/**"
  - "src/ui/examOverview*"
  - "e2e/math-exam.spec.ts"
---

# Notizen: Klausurmodus (allgemein und Mathe, M13)

Plan: docs/PLAN-M13.md. Chemie-Einzelheiten (Klausuraufgaben 1 bis 5, Probeklausur, Klausur-Start) in `.claude/rules/chemie.md`.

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
  - Tests `mathExam.test.ts`: Punkte je Aufgabe in `RANGE`, alles richtig = alle Punkte (auch eingetippt), eingetippte typische Fehler werden
    erkannt, Gegenprobe mit Laplace bzw. $A \cdot A^{-1} = E$, bei 12 Formate und Ergebnisse aus den angezeigten Matrizen und $X$ in die Gleichung eingesetzt, bei 10 keine Tabelle in a), Folgefehler, Abwechslung (100 Formen unter 200, keine über 3 %).
- Seiten: `ExamTaskPage.tsx` für alle Fächer (`examTaskOf` im Katalog: Gebiet bei Chemie, Baustein bei Mathe; Mathe: X und
  „Zurück“ zum Klausur-Überblick, „Bausteine üben“, Nummer unten, neue Aufgabe meidet die letzten Formen über `pickFresh` und
  `recentForms('klausur-<fach>-<N>', 0)`). Klausur-Überblick `ExamOverviewPage.tsx` mit `examTasksOf` (Zeilen aus Gebieten oder
  Bausteinen; Bausteine ohne Klausuraufgabe grau „Klausuraufgabe kommt noch“), `PracticeBlocksLink` („Bausteine üben“: setzt
  `skipParts` auf die übrigen Bausteine und Stufe 4, `practiceSelection` in `examOverview.ts`). Klausur-Karte: `ExamStartCard`
  in `SubjectScreen.tsx` (Fächer mit `mock`: `MockExamCard`; Mathe: `BlockExamCard` mit „Probeklausur kommt bald“). Route
  `#/klausur/<fach>/aufgabe/<N>` mit ein- oder zweistelliger Nummer, `#/klausur/mathe` über `examSubjectOf`.
  Browser-Test `e2e/math-exam.spec.ts`.
