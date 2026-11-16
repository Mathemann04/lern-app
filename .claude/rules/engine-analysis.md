---
paths:
  - "src/engine/analysis/**"
  - "src/engine/explain/limitCards.ts"
---

# Notizen: Analysis-Engine und Tätigkeit „Grenzwerte“ (M13 ab Schritt 3a)

Plan: docs/PLAN-M13.md (Schritt 3 geteilt: 3a Tätigkeit, 3b Graphen und Bild „Hineinzoomen“, 3c Klausuraufgabe).

- Tätigkeit `grenzwerte` (Farbe `sky`, Bild `limit` in `AreaIcon.tsx`, Gebiet Differentialrechnung, Lernkarten-Ordner
  `grenzwerte` in `explain/limitCards.ts`), Bausteine in `tasks/blocks.ts` (`LIMIT_BLOCKS`, Gruppen `lim-umformen` und
  `lim-sonder`, `LIMIT_PLAYABLE_COMBOS`): `kuerzen` (Code 41, „Einsetzen und Kürzen“; Id nicht `einsetzen`, die gehört den
  Gleichungssystemen), `hospital` (42), `umformen` (43, „Produkte, Differenzen, Potenzen“), `einseitig` (44). Engine
  `analysis/limitEngine.ts` (an `ui/courseEngines.ts`: planen, Form, `nextLimitSeed`, Beispiel, freier Modus).
- `analysis/series.ts`: Terme mit Taylor-Reihe um die Stelle a (`Term` = Termbaum + `Series` bis `ORDER` 7), Koeffizienten
  exakt als Bruch mal π-Potenz (`Coef`; Summen nur bei gleicher π-Potenz, sonst Fehler: Baukästen mischen π nie mit
  Zahlen). Bausteine an 0 (`ZERO_ATOMS`: sin, cos, e, ln(1 + kx), tan, arctan, √(1 + kx)) und an a ≠ 0 (`powerAt`, `lnAt`,
  `expAt`, `sqrtAt`, `piTrigAt` für sin(πx), cos(πx), tan(πx), halbe Winkel bei ungeradem a). Aus der Reihe kommen alle
  Werte im Rechenweg: f^{(k)}(a) = k! · c_k (`derivAt`), Ordnung der Nullstelle `order`.
- `analysis/exact.ts`: exakter Wert eines Terms ohne x (`exactValue`, `valueAt`), besondere Werte von sin, cos, tan (bei
  Vielfachen von π/4, nur rationale), e^0, ln 1, arctan; `fault` rechnet absichtlich falsch (e^0 = 0, cos 0 = 0, ln 1 = 1)
  für falsche Antworten.
- `analysis/limitKit.ts`: `choiceStep`, Stelle `Point` (`at(a, side)`, `INF`), `limOf`, `indeterminateStep` (0/0 bzw. ∞/∞,
  falsch: „0/0 = 1“, „Zähler 0, also 0“, „Nenner 0, existiert nicht“), `derivStep` (Zähler und Nenner getrennt; falsch:
  Quotientenregel, Fehler aus „Ableiten“ (`wrongAnswers`, Text `explainError`) oben oder unten, nur oben abgeleitet; nie
  gleichwertig über `differentFractions` an Stellen nahe a), `valueStep` (falsch: noch einmal L'Hospital, Fehlwerte mit
  `fault`, Kehrwert, Vorzeichen, „existiert nicht“), `hospitalChain` (n-mal ableiten mit Werten aus den Reihen), `quotLatex`
  (Nenner 1 fällt weg).
- `analysis/limitTasks.ts`: Arten je Baustein und Stufe in `LIMIT_KINDS` (Liste darf eine Art doppelt nennen = häufiger).
  Kürzen: `factorLin`/`factorQuad`/`factorCubic` (rückwärts aus ganzen Nullstellen, manchmal Zähler und Nenner
  vertauscht, Faktoren vorn), `direct` (nur einsetzen, mit e, ln, cos), `conjugate`/`conjugateDen` (√(c ± x), auch d − √u),
  `paramFactor` (a vor x², vor x oder als Zahl; Nenner linear, mit Faktor oder quadratisch). L'Hospital: `hosp1`, `hosp2`,
  `hosp3`, `hospMix` aus `zeroOrder1/2/3` (Bausteine mit Nullstelle der Ordnung 1, 2, 3 an 0), `hospAt` (`zeroAt` bei
  a = 1, 2, −1, 4, auch π), `infLog`, `infExp` (`infChain`), `paramHosp` (B + ax über Ordnung 2: Bedingung nach dem ersten
  Ableiten). Umformen: `prodLog` ((x − a)^k ln(x − a) für x → a⁺), `prodExp` (P(x) e^{−kx}), `prodInf` (x · g(k/x), auch
  c·x und x + c vorn), `diffRecip` (1/f − 1/g mit gleichem linearem Glied, n = 2), `power` (1^∞, ln B als Reihe, Ergebnis
  e^L). Einseitig: `pole`/`poleQuad` (Vorzeichen links und rechts, Zähler auch cos(πx)), `poleCancel` (erst (x − a)
  kürzen, dann Pol), `expPole`, `expFrac` (drei Brüche), `arctanPole`; Nenner im Exponenten bzw. Argument `poleDen`
  (x − a, a − x, (x − a)²). Ergebnis `LimitAnswer` (Zahl, e hoch Zahl, ±∞, existiert nicht), einseitig mit `sides`.
  `check` (ganze Funktion, Stelle) nur für Tests. Form: Art, Gestalt, Zahl der Minus und LaTeX mit Vorzeichen (M/P).
  Nach 80 Versuchen genügen auch weniger als drei Antworten (kommt in Tests nicht vor).
- 34 Fehler `lim-…` in `analysis/limitErrorRules.ts` (Katalog `grenzwerte` in `errorCatalog.ts`, dazu die Fehler aus
  „Ableiten“), acht Karten in `explain/limitCards.ts` (Beispiele `{ limit: { block, kind, level, seed } }`, in
  `CardBody.tsx` als Rechenweg).
- Freier Modus (`checkLimitAnswer`): Zahl, Bruch, π, e hoch, ln, Wurzel, `\infty`, Knopf „Existiert nicht“
  (`FreeTask.noSolutionLabel`), Tastatur `limit` (`LIMIT_KEYBOARD`); fertig nur als einzelne gekürzte Zahl
  (`isFinishedValue`); typische Fehler aus den falschen Werten der letzten Auswahl.
- Tests: `limitTestKit.ts` mit einer Datei je Baustein (`limitTasks.<baustein>.test.ts`, laufen parallel; Gegenprobe mit
  Kommazahlen nahe der Stelle bzw. für große x, Schritte, Formeln lesbar, Abwechslung 100 unter 200, keine über 3 %),
  `limitTasks.test.ts` (Reihen gegen die Ableitungen der Engine, jeder Fehler kommt vor und steht auf einer Karte),
  `limitEngine.test.ts` (freier Modus).
  Nach der Prüfung vom 15.11.2026: Formschritte lassen falsche Antworten weg, die genau das Ergebnis behaupten (`result`),
  `limitTestKit.ts` prüft je 200 Aufgaben, dass keine falsche Zahl oder Formel gleichwertig zur richtigen ist (außer
  „ungeschickt als Bruch“, das ist gleichwertig, aber ein Irrweg).
- Bilder (Schritt 3b): `analysis/graph.ts` (reine Daten `GraphFigure`: Kurven aus Stützstellen `sampleXs` (zur Stelle hin
  dichter) und `sampleCurve` (neues Stück an Polen und bei Sprüngen), Linien, Punkte (hohl = Lücke), Ausschnitte `views`
  mit `phase` je Teil, `mistake`); `zoomFigure` (0/0: Zähler und Nenner, Höhen-Striche bei 60 % des letzten Ausschnitts,
  bei n = 1 Tangenten), `directFigure` (nur einsetzen, Fehler: Steigungen), `poleFigure`. In `limitTasks.ts` über `zoomOf`
  und `poleOf` als `GuidedTaskBase.resultGraph` (Steigungen exakt aus den Reihen bzw. Polynomen). Oberfläche
  `ui/draw/FunctionGraph.tsx`. Tests `analysis/graph.test.ts` (Stützstellen auf der Kurve, Zähler/Nenner = Aufgabe, Zoom um
  die Stelle, Höhenverhältnis, Tangenten = numerische Ableitung, Pol-Seiten wie im Ergebnis).
- Klausuraufgabe 7 (Schritt 3c) baut auf diesen Aufgaben auf (`mathExam/limit.ts`, Notizen in `.claude/rules/klausur.md`):
  Schritt-Ids und die letzte Auswahl (`wert`, für `checkLimitAnswer`) sind dort Schnittstelle. Seit 3c: „L’Hospital gleich
  aufs Produkt“ setzt $f' \cdot g'$ mit `toLatex(mul(…))` (Klammern um Summen und negative Faktoren), `limitTestKit.ts`
  verbietet `\cdot -`; `isFinishedValue` nimmt ein Minus im Zähler wie davor ($\frac{-4}{6}$ nicht fertig) und lehnt ein
  Minus im Nenner ab.
  Formschritte bekommen `result: formResultOf(v)` (0, 1 oder anderes); `limitTestKit.ts` prüft, dass keine falsche Antwort
  „der Grenzwert ist …“ mit dem richtigen Ergebnis behauptet.
- Bild „Tangente und Steigung“ (Schritt 4b-2, Ableiten): `analysis/tangent.ts`. Eingabe `TangentInput` (`f` oben, `d` unten,
  `names`, bei der zweiten Ableitung `domain` = f der Aufgabe) als `GuidedTaskBase.resultTangent` (gesetzt in `guided/plan.ts`,
  `planGuidedTask` und `planSecond`, nicht implizit) und auf Lernkarten über `exampleTangent` (`explain/example.ts`). Das Bild
  rechnet erst die Oberfläche (`tangentFigure`, etwa 10 ms): Ausschnitt `chooseWindow` (Raster −6 bis 6, Breiten 4 bis 0,2 um 0,
  92 % definiert, höchstens 6 bzw. 8 Hoch- und Tiefpunkte, Streuung und Lage des mittleren Werts `MEDIAN_MIN`), Höhe
  `panelView` (3 % bis 97 %, Achse dazu, wenn nah), Kurven `sampleTangentCurve` (Pole über den Wert in der Mitte erkannt), Spur
  `track` (121 Stellen, Berührpunkt im Bild), alles nur, wo f (und `domain`) definiert ist (`curves`). Eigene Ableitung
  `UserAnswer` → `overlay` (Höhe unten für beide, `pieces` mit `fits`, `values`, `mismatch` = Anteil sichtbar rot, `missing`);
  typischer Fehler `tangentMistake` (aus `wrongAnswers`, Gewicht `derive/typicality.ts`, rot auf 30 % bzw. das meiste Rot ab
  15 %, eigenes Bild `figure`; etwa 60 ms, darum erst beim Drücken). Freier Modus: `FreeVerdict.answer` aus
  `check/derivativeFree.ts` (mit `oddPowersAsRoots`). Tests `analysis/tangent.test.ts`.
