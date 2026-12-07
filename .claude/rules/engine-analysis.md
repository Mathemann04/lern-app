---
paths:
  - "src/engine/analysis/**"
  - "src/engine/explain/limitCards.ts"
  - "src/engine/explain/functionCards.ts"
---

# Notizen: Analysis-Engine und Tätigkeit „Grenzwerte“ (M13 ab Schritt 3a)

Plan: docs/PLAN-M13.md (Schritt 3 geteilt: 3a Tätigkeit, 3b Graphen und Bild „Hineinzoomen“, 3c Klausuraufgabe).

- Seit M14 Schritt 3 drei Themen aus dieser Tätigkeit (`gliederung.md`): `grenzwerte` (kuerzen), `einseitig`, `hospital` (hospital,
  umformen); Engine, Nummern und Lernkarten-Ordner `grenzwerte` bleiben gemeinsam.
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
  `limitTasks.test.ts` (Reihen gegen die Ableitungen der Engine, jeder Fehler kommt vor und steht auf einer Karte, Katalogbeispiele mit Endwert zeigen numerisch einen falschen Wert),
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
- Tätigkeit „Funktionen“ (M13 Schritt 5a-1; 5a geteilt: 5a-2 Klausuraufgabe, 5a-3 „Definitionsbereich und Wertemenge“, 5a-4
  Bild „Spiegeln“): Gebiet `funktionen-graphen` (pink, Bild `inverse`), Tätigkeit `funktionen`, Baustein `umkehr` (Code 62; der Zufall nimmt nur den Startwert ohne Code,
  `FUNCTION_BLOCKS`, Gruppe `fkt-bausteine`), Engine `analysis/functionEngine.ts` (an `ui/courseEngines.ts`; frei: $f^{-1}(x)$
  eintippen, Tastatur `inverse`, `checkInverseAnswer`: gleichwertig an `samplesIn(W_f)`, y statt x → `fkt-not-swapped`,
  `wrongInverses` → deren Fehler, f selbst → Hinweis).
  - `analysis/interval.ts`: Grenzen `Pt` (Zahl, `exp` = e^r, `ln` = ln r, ±∞), Intervalle, Mengen (`normalizeSet`,
    `setLatex`: ℝ, ℝ \ {c}, ]a, b[ \ {c}, sonst ∪; Mengenklammern als `\left\{…\right\}`, sonst meldet `latexChecks` „Faktor 1“).
  - `analysis/chain.ts`: `Unit` von innen nach außen (lin mit `first` für „3 + 2e^x“, exp, ln, sqrt, cube, cbrt, recip, mob
    = (au + b)/(cu + d), square mit Ast); `chainExpr` (Kehrwert mit Faktor danach in den Zähler), `chainValue` (Gegenprobe),
    `analyze` (Stücke mit Richtung, Grund jeder Grenze `Cause` ln/sqrt/recip/given, `injective`; mob zerlegt in lin, recip,
    lin; null bei Grenzen, die keine einfache Zahl sind), rechte Seiten `Frac` (p·t + q)/(r·t + s) mit Baustein t in y
    (`fracExpr`: ganze Zahlen, möglichst wenig Minus vorn; `powerOf`: (N/S)^n als N^n/S^n, (−u)² = u²), `invertUnit`,
    `stepCondition` (für „Wertemenge über die Umkehrfunktion“), `monotonyText(units, split)` (bei Polstelle „auf jedem Teil“).
  - `analysis/inverseTasks.ts`: Familien je Stufe `INVERSE_FAMILIES` (Liste mit Wiederholung = häufiger), `BUILDERS`,
    `buildInverse` (Filter: injektiv, einfache Grenzen, kürzbare Brüche verboten `lowestTerms`, Länge, Gegenprobe; Bausteine
    „mal 1 plus 0“ fallen weg), Schritte `definition` (Stufe 4/5), `monotonie` (Stufe 4), `wertemenge` (Stufe 3/4 vorher, 5
    danach; nicht bei W = ℝ), `aufloesen-k` (`solveSteps`: Segmente je Baustein, lin(1, b) und Schritte mit weniger als zwei
    Fehlern gehen im inneren auf, der innerste im äußeren; falsche Antworten `unitWrongs` mit `level` (ln einer Summe springt
    eine Ebene tiefer), weitergerechnet bis zum Ende = `wrongInverses`; kein Bruch direkt im Bruch `hasNestedFrac`), mob in drei
    Schritten `bruch-mal`, `bruch-ausklammern`, `bruch-teilen` (`mobSteps`, nur mit einfacher rechter Seite), `tauschen`
    (Kehrwert und −f in schöner Form über `outerMobius`), `bereiche` (`domainWrongs`, `rangeWrongs`: Lücke nur bei einzelnen
    Stellen, „nur ein Teil“ bei mehreren Teilen). Fehler `fkt-…` (42) in `analysis/functionErrorRules.ts`, Karten in
    `explain/functionCards.ts` (Beispiele `{ fkt: { family, level, seed } }`, in `CardBody.tsx` als `TaskLines`).
  - Tests: `analysis/inverseTasks.test.ts` (Bereiche exakt an Beispielen; je Stufe 200 Aufgaben: f^{-1}(f(x)) = x, Bereiche innen
    und außen, richtige Gleichungen gelten auf dem Graphen, falsche verfehlen ihn, lesbar, Abwechslung, Fehler und Karten),
    `analysis/functionEngine.test.ts` (frei), `e2e/functions.spec.ts`.
- Verhalten am Rand (M13 Schritt 5a-2a, für Klausuraufgabe 3): `analysis/edges.ts`. `edgePairs(analysis)` (äußere Ränder, je Lücke
  beide Seiten; null bei einem Rand, der dazugehört), `edgeTrace(units, x)` (von innen nach außen über `layersOf`, `imagePt`,
  `dirOf` aus `chain.ts`, mit Seite: `Lim` = Stelle und Annäherung von oben/unten), `edgeSteps(rng, units, analysis)` (je Paar
  eine Frage `rand`, `luecke`, Gegenprobe gegen die Bereiche der Untersuchung). Falsche Antworten: `unitFaults` je Baustein
  (lin: Minus übersehen, außen Verschiebung vergessen; exp: $e^{-\infty}$ als $-\infty$ oder 1, Richtung, $e^0 = 0$; ln: $\ln 0^+$
  als 0 oder $+\infty$, $\ln 1 = 1$; recip: Vorzeichen am Pol, $\frac{c}{0} = 0$ bzw. im Exponenten „gegen 0“, $\frac{c}{\infty}$
  als unendlich; mob: $\frac{\infty}{\infty} = 1$, Wachstum), danach richtig weitergerechnet, an beiden Rändern oder an einem
  (`pairWrongs`, Gewichte `WEIGHT`, verschiedene Fehler zuerst). Fehler aus „Grenzwerte“ mit ihrer Karte (`LIMIT_RULE_CARDS`),
  neue `fkt-edge-…` (`EDGE_ERROR_IDS` in `functionErrorRules.ts`, Karte `fkt-rand`). Tests `analysis/edges.test.ts` (Grenzwerte
  numerisch an Stellen immer näher am Rand, gerechnet bis die Zahlen zu groß werden; je Familie 120 Aufgaben).
- Seit 5a-2a in `chain.ts`: $-\ln r$ als $\ln\frac{1}{r}$ (`isMinusOne`), so gibt es Lücken bei $e^{-x}$; `interval.ts`: $\ln\frac{1}{n}$
  als $-\ln n$, `ptSideLatex` (Stelle mit Seite, Klammern außer bei natürlichen Zahlen); `inverseTasks.ts`: exportiert
  `domainWrongs` (mit `negExp`), `rangeWrongs`, `expInDenominator`, `negExponent`, `inverseRangesContent`; logisticGap auch mit
  Nenner $b\,e^{x} - a$, Verschiebung zur Hälfte.
- Parameter (M13 Schritt 5a-2b, Klausuraufgabe 3 mit $a > 0$ bzw. $k > 0$): `analysis/param.ts` (`Sc` = `Rational` oder `Par`,
  Bruch aus linearen Ausdrücken im Parameter, normiert; `scAdd`/`scMul`/… über Polynome mit Kürzen, `ParamError` außerhalb der
  Form; `scSign` nur für alle $p > 0$ (sonst `ParamError`), `scLead` für die Schreibweise, `scExpr`, `scValue(x, pv)`, `scAt(x,
  rational)`; `PARAM_REF` = 2,37, `paramEnv(pv)` belegt `a` und `k`). Ohne Parameter laufen alle Wege über `rational.ts` wie
  vorher (Momentaufnahme gleich). In `chain.ts` sind `lin.a`, `lin.b`, `recip.c` und die Zahlen von `Frac` vom Typ `Sc`
  (`mob` bleibt rational); `fracExpr` mit Parameter über `parFracExpr` (gemeinsamer Nenner mit Parameter wird hinübergenommen),
  `chainValue`/`fracValue`/`valueAt` mit Parameterwert, `analyze` gibt bei `ParamError` null, `paramNote(u)` („ (wegen $k > 0$)“).
  `interval.ts`: Stellen `par` und `lnpar` (`ptSc`, `scOfPt`, `ptValue(p, pv)`, `ptAt(p, rational)`, `setAt`, `inSetAt`,
  `samplesInAt`), `ln(1/a)` als $-\ln a$, `a^{-}` ohne Klammer. `edges.ts`: Hinweis „wegen …“ nur, wo das Vorzeichen des
  Parameters entscheidet (Faktor bei ±∞, Pol). `analysis/paramCheck.ts`: `paramOfUnits`, `unitsAt`, `PARAM_CHECKS` (elf Werte
  1/7 bis 40), `paramConsistent` (genau gegen die Rechnung ohne Parameter: Bereiche, Stücke, Ränder, $f(f^{-1}(y)) = y$; in
  `buildInverse` für jede Aufgabe mit Parameter). Familien `logisticPar`, `gapPar`, `negLnPar`, `recipLnPar`, `expRecipPar`,
  `expDecayK`, `logisticK` (nicht in `INVERSE_FAMILIES`), `InverseTask.param`, Karte `fkt-parameter` an jedem Schritt.
  `checkInverseAnswer` mit Parameter (`checkWithParam`: vier Werte `PARAM_TRIES`, je Stellen aus $W_f$ bei diesem Wert).
  `formulaEverywhere(e, W)` (für `fkt-domain-formula`): feines Raster und jede Grenze von $W_f$ genau (seit der Prüfung 5a-2b).
  Tests `param.test.ts`, `inverseParam.test.ts`, Familien mit Parameter auch in `edges.test.ts`.
- Baustein „Definitionsbereich und Wertemenge“ (M13 Schritt 5a-3): Id `bereiche`, Code 70 (Spur A nimmt neue Codes ab 70),
  `analysis/domainTasks.ts` (`buildDomainTask(ref, kind?)`, Zufall ohne den Code wie bei `umkehr`; `RANGE_SHARE` 40 %
  Wertemenge, sonst Definitionsbereich). `functionEngine.ts` verteilt nach dem Baustein der Nummer (`buildFunctionTask`,
  `hasFunctionFreeTask`: `bereiche` nur geführt; `prepareFunctionFree` wirft dort).
  - `analysis/signChart.ts`: `Poly` (Brüche, Grad ≤ 2), `polyRoots` (null bei irrationalen), `solveSign(N, D, rel)`
    (Vorzeichenschema, Nennernullstellen nie dabei), `intersectSets`, `unionSets`, `intersectAll`, `hasIsolatedPoint`,
    `inequalityLatex` („x < -2 \text{ oder } x \ge 1“, „x \ne a \text{ und } x \ne b“, sonst x ∈ Menge), `boundaryPoints`,
    `setLinesFigure` (Bild „Zahlengerade“: je Zeile Stücke und Punkte gefüllt/leer/keine Grenze).
  - Definitionsbereich: Teile mit Bedingungen (`Cond`: Art `Kind` sqrt/ln/den/sqrtDen/lnOne/abs, Latex, Rechnung `lhs rel rhs`,
    Lösung `set`, `solveText`, Fehler beim Lösen `solveWrongs`, beim Aufschreiben `alts` mit null = vergessen). `baseCond`
    löst linear (Fehler: falsch herum `fkt-dom-side`, Zahl ohne Gegenrechnung herüber = (rhs + b)/a, beim Nenner
    `fkt-dom-zero-sign`, sonst `fkt-ugl-sign`, nicht geteilt), quadratisch (innen/außen, eine Nullstelle, Vorzeichen) und
    Brüche (Pol mitgenommen, nur Zähler, Schema vertauscht). Verschachtelt (Stufe 5) mit `customCond(…, within)`: Lösung und
    Fehler nur, wo der Term definiert ist ($\sqrt{1 - \ln x}$: $0 < x \le e$). Stufen in `level1` bis `level5` (Vorlagen in
    `template`, Form `Stufe:D:Vorlage:Minus:Gestalt`). Filter: $D_f$ nicht leer, nicht ℝ, ohne einzelne Punkte, Grenzen bis 30,
    keine Doppelbrüche (`fracInFrac`), f auf $D_f$ nicht konstant.
  - Schritte (`domainSteps`): eine Bedingung `bedingung` + `definition`; sonst `bedingungen`, `loesen-k` (nur mit mindestens zwei
    Fehlern), `schneiden`. Falsche Listen nur, wenn ihr Schnitt nicht $D_f$ ist und keine Bedingung doppelt steht; beim Schneiden
    Vereinigung, ersetzte Bedingungen und Lösungsfehler, aber kein Fehler, der dasselbe ergibt wie „Bedingung vergessen“.
    Bedingungen in Texten als `$ {…}$` (kein Umbruch in der Formel). Karten `fkt-bedingungen`, `fkt-ungleichungen`.
  - Wertemenge: `buildRangeTask(rng, level, family)` in `inverseTasks.ts` (gemeinsame Vorbereitung `prepareChain`,
    `domainStep`; `RANGE_FAMILIES` je Stufe; Stufe 4 mit `edgeSteps`, Stufe 5 mit `solveSteps` und `rangeStep(…, inverseY)`;
    zusätzliche falsche Wertemenge „Verschiebung vergessen“ `fkt-range-shift` über `shiftForgotten`).
  - Fehler `DOMAIN_ERROR_IDS` (16) in `functionErrorRules.ts`; Beispiele der Karten `{ fkt: { family: 'bereiche', kind, level,
    seed } }`. Tests `signChart.test.ts`, `domainTasks.test.ts` (Bedeutung jeder Liste von Bedingungen an ihren Formeln, an
    Bruch-Grenzen genau mit `exactAt`; Wertemenge an Werten der Funktion bis 10^300), Browser-Test in `e2e/functions.spec.ts`.
- Bild „Spiegeln“ (M13 Schritt 5a-4): `analysis/mirror.ts`. Eingabe `MirrorInput` (`f`, `inverse` = $f^{-1}$ in x oder ohne,
  `domain`, `range`, `pieces` = monotone Stücke aus `analyze`, `features` aus `chainFeatures`: Inneres von $e^{u}$ bzw. $u^3$,
  $\sqrt[3]{u}$ gleich 0, von $\ln u$ gleich 1, nur bis 30) als `GuidedTaskBase.resultMirror`: in `buildInverse` (nicht mit Parameter)
  und bei der Wertemenge (`RangeTask.pieces`/`features`, `fromRange` in `domainTasks.ts`, ohne `inverse`). Das Bild rechnet erst
  die Oberfläche (`mirrorFigure`, wenige ms): `edgesOf` (Enden, senkrechte und waagrechte Asymptoten exakt aus den Stücken),
  `chooseView` (mit Umkehrfunktion Quadrat mit gleichen Grenzen für x und y, sonst wächst nur x und die Höhe folgt W_f und der
  Kurve ohne Pol-Nähe, `staticHeight`; Ursprung, Grenzen, besondere Punkte, Schnitt mit der y-Achse bis 8; wächst um 1,35,
  bis `MIN_LENGTH` Kurve zu sehen ist, `approaches` jede Asymptote auf 5 % und beim Spiegeln `pickPoint` einen Punkt findet),
  `samplePieces` (je monotones Stück, dicht an offenen Rändern bis zur letzten Kommazahl davor, verfeinert bis 0,6 % des Bildes,
  Bisektion bis zum Rand des Bereichs; Abschluss an offenen Rändern: Grenzwert selbst bzw. Punkt auf der Asymptote jenseits des
  Bildrands; seit der Prüfung muss jedes Stück im Ausschnitt zu sehen sein, `MIN_PIECE`, bis zu `STEPS` 12 Vergrößerungen),
  `barsOf` (Enden `in`/`out`/`cut`), `pickPoint` (drei Stufen `POINT_TIERS`), `pickLabel`, Fehler $-f$ (`mirror.mistake`), Sätze.
  Tests `analysis/mirror.test.ts` (unabhängig nachgeprüft: Kurve auf f über D_f, Spiegelpunkte auf $f^{-1}$, Balken, Asymptoten
  numerisch, Enden, P und P'; vor einem Pull Request einmal mit `PER_LEVEL` 300 laufen lassen).
- Baustein „Graph ablesen“ (M13 Schritt 5b-1; 5b geteilt: 5b-2 Klausuraufgabe, 5b-3 Bild „Kurve aufbauen“): Id `ablesen`, Code 71,
  `analysis/waveTasks.ts` (`buildWaveTask(ref, kind?)`, Zufall `funktionen:ablesen:Stufe:Startwert`; Art und Schritte `specFor`
  vorab, dann bis 200 Versuche nur für die Zahlen; `kind` für Lernkarten). Werte `PV` = Bruch mal π^−1/0/1 (`pvLatex`,
  `pvNum`, `normRange` in ]−P/2, P/2], `sameModulo`). Schwingung `Osc`: ω aus `OMEGA_PI` bzw. `OMEGA_INT` (x-Achse ganzzahlig,
  ω = qπ, Anteil `INT_SCALE_SHARE`), `k` Kästchen je Periode, Kästchen `d = T/k` (Filter: Nenner von d/π in `PI_GRID_DENS`, bei
  ganzzahliger Achse d in `INT_GRIDS`), φ = 2πj/k, Ablesepunkt `p = −φ/ω` (Hochpunkt bzw. steigender Durchgang, immer auf dem
  Gitter). Schritte (`valueStep`: falsche Werte bis auf `modulo` verschieden, höchstens drei, `WaveAnswer` mit allen falschen
  Werten für den freien Modus) `ruhelage`, `amplitude`, `periode`, `kreisfrequenz` (ohne `periode` mit T in der Erklärung, Stufe 5
  aus der halben Periode), `laufzeit` (modulo T), `phase` (modulo 2π; bei φ = 0 fallen Fehler zusammen, darum auch Tiefpunkt und
  Bezugspunkt als Folgen), `umrechnen` (ψ der anderen Form); Arkustangens (seit M14-4 eigener Baustein ab Stufe 3, siehe unten; r halb oder ganz, a ≠ 0,
  b = mπ/4): `mitte`, `faktor`, `verschiebung`, Stufe 5 `funktion` (Formel wählen). Höhen mit Dezimalkomma (`heightLatex`,
  `{,}`), in Formeln Brüche. Form `ablesen:Stufe:Art:Achse:Schritte:A:b:ω:k:φ` bzw. mit r, a, b. Bild `oscGraph`/`arctanGraph`
  (`GraphFigure.ticks` mit `ticksAlong`: Zahl an jeder m-ten Linie, nicht bei 0), Ergebnis `oscResultGraph` (Ruhelage immer,
  Amplitude, Periode zwischen Tief- bzw. Hochpunkten, Ablesepunkt mit gestrichelter Senkrechten, Verschiebung auf der Ruhelage)
  bzw. `arctanResultGraph`. Frei `analysis/waveFree.ts` (`checkWaveEntries`: Kästchen je Wert, Tastatur `limit`, Folgefehler ω/φ/ψ,
  „fast“ bei gerundeten Werten). Fehler `GRAPH_ERROR_IDS` (27, `fkt-gr-…`), Karten `fkt-schwingung`, `fkt-phase`, `fkt-arctan`
  (Beispiele `{ fkt: { family: 'ablesen', kind, level, seed } }`). Tests `analysis/waveTasks.test.ts` (Antworten aus ihrem LaTeX
  an der Kurve aus der Formel des Ergebnisses geprüft), Browser-Tests in `e2e/functions.spec.ts`.
- Seit M13 Schritt 5b-2a (Klausuraufgabe 2): `waveTasks.ts` exportiert `buildWaveWith(rng, ref, kind, steps)` (feste Art und
  Schritte, null bei weniger als drei Antworten), `waveValueLatex`, die Rechnungen mit `PV` (`pv`, `pvAdd`, `pvNeg`, `pvScale`,
  `pvDiv`, neu `pvMul`, `pvEq`, `normRange`, `TWO_PI`, `parenNeg`), `heightLatex`, `oscRhs`, `omegaCalc`. `waveFree.ts`:
  `checkWaveFunction(latex, Kurve, Periode, falsche)` (dieselbe Kurve an 25 Stellen über zwei Perioden, `sameCurve`).
- Seit M13 Schritt 5b-2b Art `exp` ($r \cdot 2^{ax} + b$, seit M14-4 eigener Baustein in allen Stufen, siehe unten):
  `buildExp` (`EXP_A` mit Kästchenbreite, `EXP_R`, `EXP_B` ohne 0), Schritte `asymptote`, `startwert`, `verdopplung`, Stufe 5
  `exponent` (k = a ln 2) und `eform` (Wahl der Gleichung); `PV` mit `ln` (Potenz von ln 2, `lnOf`, `LN2`; `pvLatex` mit ln, nie
  zusammen mit π), `expRhs`, `kxLatex` (nie `\ln 2 x`), `eRhs`, Bilder `expGraph`/`expResultGraph` (Linien `r`, `2r`,
  `\frac{1}{a}`). Fehler `fkt-gr-ex-…` (12), Karte `fkt-exp-graph`. `waveFree.ts`: Folgefehler `startwert`/`exponent`,
  `checkExpFunction` (Kurve wie `checkWaveFunction`, mit `hasOtherBase` „nicht fertig“), `checkWaveFunction(…, hint)`.
- Seit M13 Schritt 5b-3 Bild „Kurve aufbauen“ (nur Schwingungen): `GraphFigure.build` (`GraphBuild` in `analysis/graph.ts`:
  `base` cos/sin, `stages` mit `params` {A, omega, shift, b} für $A\,g(\omega(x + s)) + b$, `latex`, `title`, `text` (endet mit
  `$y = …$`), `lines`/`points` je Stufe; eigener Ausschnitt `view` und Gitter `ticks`), `buildValue`, `buildParamsAt` (ein Wert je
  Übergang, ω geometrisch), `buildSegments`. In `waveTasks.ts`: `oscBuild` (Stufen start, amplitude, period, shift, lift; leere
  fallen weg, mit weniger als zwei Stufen null), `oscMistake` (`GraphMistake.curves`: rot $A\,g(\omega(x + \varphi)) + b$, ab
  `MISTAKE_MIN_OFFSET` ein Achtel Periode Versatz), `factoredRhs` (ω vor der Klammer), `oscYStep`; beides in `oscResultGraph`, also
  auch in der Klausuraufgabe 2. Tests `analysis/waveBuild.test.ts`.
- **Graph ablesen in drei Bausteinen (M14 Schritt 4):** `ablesen` (nur Schwingungen, Code 71), `arkustangens` (Code 93, ab Stufe 3),
  `exponential` (Code 94); `WAVE_BLOCKS`, `isWaveBlock`, `waveBlockOf(kind)` in `waveTasks.ts`. Zufall `funktionen:<Baustein>:Stufe:Startwert`;
  bei `ablesen` ab Stufe 3 ein Zufallswert vorweg (früher die Wahl der Art), damit alte Nummern dieselbe Schwingung bauen (Test mit drei
  Nummern). Schritte der Exponentialfunktion `EXP_STEPS` je Stufe, Varianten `expSteps(level, rng)` (Stufe 1 eins oder beide von Asymptote
  und Startwert, Stufe 2 zwei oder drei, Stufe 4 in 35 % `eform` statt `exponent`, Stufe 5 in 40 % ohne `asymptote` oder `startwert`);
  `buildExp`: r > 0 in Stufe 1 und 2, negativ in Stufe 3 zu 1/3, Stufe 4 zu 1/4 (Zufallszüge der Stufe 4 wie vorher: Klausuraufgabe 2
  übergibt ihre Schritte selbst), Stufe 5 zur Hälfte. Ziehen `nextFunctionSeed(level, parts)` in `functionEngine.ts`: nur angekreuzte
  Bausteine ab ihrer Stufe (`FIRST_LEVEL`), Gewicht `WEIGHT` (Arkustangens 3/7, etwa 30 % neben den Schwingungen). Lernkarten bauen
  Beispiele mit `blockSeed(waveBlockOf(kind), seed)` (`CardBody.tsx`), die Exponentialfunktion dort immer mit `EXP_STEPS` (`withKind`). Fehlt
  die Frage nach $b$ bzw. $r$, liest der nächste Schritt den Wert selbst ab (`readB`; Test seit der Prüfung). Tests: Abwechslung je Baustein (Schwingungen, Exponentialfunktion)
  und als Mischung 140 zu 60 (der Arkustangens allein hat in Stufe 3 nur 50 Formen), Arten je Baustein und Stufe in `waveTasks.test.ts`.
