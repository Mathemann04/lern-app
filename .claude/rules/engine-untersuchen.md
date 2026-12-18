---
paths:
  - "src/engine/curve/**"
  - "src/engine/explain/curveCards.ts"
  - "e2e/curve.spec.ts"
  - "e2e/tangents.spec.ts"
  - "e2e/discussion.spec.ts"
  - "src/ui/draw/CurveSketch.tsx"
  - "src/ui/draw/CurveChoice.tsx"
  - "src/ui/draw/DiscChoice.tsx"
---

# Notizen: Tätigkeit „Funktion untersuchen“ (M13 ab Schritt 6a-1)

Plan: docs/PLAN-M13.md (Schritte 6a bis 8b-4 fertig, 8b-5 offen; Einzelheiten unter „… : so gebaut“); Nachtrag Tangenten: docs/PLAN-M14.md.

- Seit M14-3 drei Themen daraus (`gliederung.md`): `rationale-funktionen`, `tangenten`, `untersuchen` (Kurvendiskussion).
- Tätigkeit `untersuchen` (`CURVE` in `ui/catalog.ts`, Gebiet `differentialrechnung` nach „Ableiten“, Ton `fuchsia`, Bild `curve` in
  `AreaIcon.tsx`, Lernkarten-Ordner `untersuchen`, `free: false`, `onlyInGroup`). Bausteine `CURVE_BLOCKS` in `tasks/blocks.ts`: Gruppe
  `unt-funktionen` (`gebrochen`, ohne Nummern) und `unt-fragen` (`luecken` Code 86, `nullstellen` Code 87, `vorzeichen` Code 88; 85
  frei gelassen), `CURVE_PLAYABLE_COMBOS` (Stufe 1, 2 einzeln, ab 3 alle Mengen). Im Klausur-Überblick Aufgabe 1 mit `practice` hierher (seit 6b-2
  `ready: true`, die Klausuraufgabe steht in `mathExam/rationalFunction.ts`).
- `curve/rationalFn.ts`: `Side` = Zahl `c` · Linearfaktoren `Lin` (ganze Nullstelle, Hochzahl) · höchstens ein `quad` ($x^2 + q$, $q > 0$);
  `RationalFn` = Zähler und Nenner; `analyze` (Lücken `Gap` hebbar oder Pol mit Ordnung nach dem Kürzen, `numMult`/`denMult` vor dem
  Kürzen; Nullstellen `Zero` nur aus $D_f$; gekürzte Form `reduced`; `common`), `reducedValue` (Wert an der hebbaren Lücke, exakt).
  Schreibweisen `Writing` aus `Piece` (`lin` mit `k`: 1 normal, −1 als $(a - x)$, sonst wie $2x - 6$; `quad`; `expanded` mit `order`
  desc/asc): `canonical`, `expanded`, `outC`, `xOut`, `split`, `scaledAt`, `flippedAt` (nur positive Nullstellen, nie zwei Minus);
  `writingPoly` muss `sidePoly` gleich sein (`acceptable` wirft sonst). LaTeX: `polyLatex`, `writingLatex`, `fracLatex`, `domainLatex`,
  `ratLatex`. Polynome aus `analysis/signChart.ts`.
- `curve/curveTasks.ts`: `CONFIGS` je Stufe (Zahl der Nullstellen, Hochzahlen, gemeinsame Faktoren `shared`/`kinds`/`twoShared`,
  `quad`, Zahlen vorn, Stile mit Gewichten, `ascending`, `mustFactor`, `maxHidden`: Grad, der nach Zahl und $x$ noch zu zerlegen ist,
  3 = Nullstelle raten erst ab Stufe 4). `randomSpec` → `acceptable` (Lücken 1 bis 3, Koeffizienten bis 60, LaTeX bis 72 Zeichen,
  nicht konstant nach dem Kürzen) → `stepsOf`: `zerlegen-nenner`, `definition`, `zerlegen-zaehler` (bei Nullstellen oder gemeinsamen
  Faktoren), `kuerzen` (ab Stufe 2, nur mit mindestens zwei Fehlern), je Lücke `luecke-k` und bei hebbaren ab Stufe 2 `wert-k`,
  `nullstellen`. `factorChain` (Zahl ausklammern, $x^r$ ausklammern, Nullstelle raten mit Polynomdivision, binomisch/Vieta/$x^2 + q$)
  für Erklärung, Tipp und Fehler; `factoredLike` lässt schon dastehende Faktoren vorn. Falsche Antworten nur aus typischen Fehlern
  (`factorWrongs`, `domainStep`, `cancelStep` mit `sameFn` über Kreuz, `gapStep`, `valueStep`, `zerosStep`), höchstens drei, verschiedene
  Fehler zuerst (`choiceStep`). `curvePlan(main, level, s)` (eigener Zufall, ab Stufe 3 `BOTH_SHARE` mehrere: `luecken`/`nullstellen`
  immer beide wie seit 6a-1, `vorzeichen` mit `WITH_SIGNS`), `buildCurveTask(ref, questions?)`. Fragen immer in der Reihenfolge von
  `CURVE_QUESTIONS` (Schlüssel wie `luecken+vorzeichen`). Form `Stufe:Fragen:Stile:Muster der Lücken und Nullstellen (mit Vorzeichen
  dazu R+/R−):formOfLatex`.
- Vorzeichen (6a-2): `curve/signScheme.ts` (`SignPoint` mit `mark` N/P/H, `order`, `change`; `signPoints`, `rightSign` = Vorzeichen von
  `num.c · den.c`, `schemeOf(points, right)` von rechts nach links, `sameScheme`, `pointsText`/`pointsLatex`, `schemeLatex(s, vzw)`
  als `array` mit Zeile `f(x)`, mit `vzw` die Zeile VZW/kein VZW als `smallmatrix`, `factorTableLatex` (gekürzte Form, negative Zahl als
  Zeile, Linearfaktoren, $x^2 + q$), `leadTerm` (Quotient der Leitterme, gekürzt, Vorzeichen rechts und links)). In `curveTasks.ts`:
  `pointsStep` (`stellen`, nur ohne `luecken`+`nullstellen`), `schemeStep` (`vorzeichen`), falsche Antworten `pointWrongs` und
  `schemeWrongs` (dieselbe Liste der Stellen bzw. dasselbe Schema nur mit einem Fehler, `squaresSplit` für $x^2 + q$). `acceptable`:
  mit Vorzeichen mindestens ein Pol und 2 bis `MAX_SIGN_POINTS` (4) Stellen. Die Erklärung des Schemas hat zwei Absätze (Text, dann
  die Tabelle); der Test liest die Tabelle aus dem zweiten.
- `curve/curveEngine.ts` (an `ui/courseEngines.ts`): `nextCurveSeed` (erst eine angekreuzte Frage, dann Nummern, deren Fragen alle
  angekreuzt sind), `hasCurveFreeTask` immer nein (frei = geführt), `curveExampleLatex`.
- Fehler `CURVE_ERROR_RULES` (49, Vorsilbe `unt-`, Feld `card`; seit 6a-2 `unt-sign-…`, 6b-1 `unt-asy-…`/`unt-div-…`, 6b-2 `unt-yint-…`) in `curve/curveErrorRules.ts`, Katalog
  `untersuchen` in `errorCatalog.ts`; zwölf Karten in `explain/curveCards.ts` (seit 6a-2 `unt-vorzeichen`, 6b-2 `unt-achsenabschnitt`) (Beispiele `{ unt: { questions, level, seed } }`, `isCurveExample`, in
  `CardBody.tsx` als `TaskLines`). Jeder Fehler steht auf genau der Karte aus seinem Feld `card`.
- Tests `curve/curveTasks.test.ts`: je Stufe und Fragen 200 Aufgaben gegen die angezeigte Funktion (Parser, Kommazahlen): Lücken,
  Ordnung aus dem Wachstum (Schritte 10⁻² und 10⁻³; kleinere verlieren Stellen bei ausmultiplizierten dritten Potenzen), Wert an der
  Lücke mit Richardson, Zerlegungen und gekürzte Formen, jede falsche Antwort mit anderem Wert; Stellen und Vorzeichen je Stück
  (`numericPoints`, `parseScheme`, `piecesOf`), Faktoren-Tabelle, Leitterm; Formeln setzbar; Abwechslung; Fehler und Karten;
  Katalogbeispiele; Ziehen. Browser-Test `e2e/curve.spec.ts`.
- Bild „Graph entsteht mit“ (6a-3): `curve/sketch.ts`. `sketchStages(fn, an, steps, questions)` geht die Schritt-Ids durch (`definition` →
  `excluded`, `luecke-k` → `pole`/`hole` ohne Höhe, `wert-k` → Höhe, `nullstellen`/`stellen` → `zero`, `vorzeichen` → `signs`; `stellen` ohne neue
  Stelle bekommt kein Bild) und liefert je Schritt `SketchStage` (`marks`, `signs`, `curve`, `fresh`, `caption`) oder null, dazu das Ergebnis
  (alle Stellen mit Höhe, Kurve, Schema nur mit `vorzeichen`). `sketchMistake`: `pole-forgotten` (rechtester Pol ungerader Ordnung, `wrong` =
  Schema ohne ihn) bzw. `hole-as-pole`. `buildCurve` hängt `GuidedStep.sketch` und `resultSketch` an (`SketchInput` = `fn`, `stage`, `mistake`).
  `sketchFigure(fn)` (erst in der Oberfläche): `view` (symmetrisch, `HEIGHT_QUANTILE`, `BRANCH_VISIBLE`, `NARROW`, `BRANCH_CAP`), `curve` (gekürzte
  Form, an Polen getrennt, bis 6-mal über den Rand), `poles`, `hidden` (schmale Äste ganz außerhalb, Pfeil). Tests `curve/sketch.test.ts`.
- Asymptoten (6b-1): Baustein `asymptoten` (Code 89), hinten in `CURVE_QUESTIONS` (Schlüssel der alten Nummern bleiben); `curvePlan` mit
  `WITH_ASYMPTOTES`, `asyKindOf(level, s)` (eigener Zufall, `ASY_WEIGHTS`) → `buildCurve(…, asyKind)`, `asymptoteAcceptable` (Art, Pol, Zahlen,
  `asyCrossings` bis 8). `curve/asymptote.ts`: `asymptoteOf` (gekürzte Form, `h`, `rest` über `den`, `right`/`left`; null bei Unterschied > 1),
  `polyDivide(a, b, mode)` (ok/sign/lead für die Fehler), `ratPolyLatex` (Brüche), `splitLatex` (h ± R/N), `restLeadLatex`. Schritte in
  `curveTasks.ts`: `senkrecht` (nur ohne `luecken`), `division` (null bei unter drei Antworten, dann in der Erklärung von `asymptote`),
  `asymptote`, `annaeherung` (`approachText`); Reihenfolge in `asymptoteSteps`. 14 Fehler `unt-asy-…`/`unt-div-…`, Karten `unt-asymptoten`,
  `unt-polynomdivision`, `unt-annaeherung`. Bild: `senkrecht` → Pole mit `order` 0, `asymptote` → `SketchStage.asymptote` (`freshAsy` line),
  `annaeherung` → `approach` (ends), Ergebnis mit Asymptote; `SketchInput.asy` → `sketchFigure(fn, true)` (Rand ≥ 4, Kreuzungen im Ausschnitt,
  Höhe mit Asymptote und f an den Rändern), `END_SHARE`; Fehler `lead-only`. Oberfläche: Gerade `data-asymptote`, Enden `data-curve="ends"`,
  Fehler `data-mistake="asymptote"`.
- Schnittpunkt mit der y-Achse (6b-2): Schritt `achse` (`interceptStep`, nach `nullstellen`, nur mit der Frage `nullstellen`, eigener Zufall
  `untersuchen-achse:<Funktion>`, null unter drei Antworten; dann nennt auch der Arbeitsauftrag ihn nicht). `yInterceptOf`, `yInterceptLatex`,
  `NO_Y_INTERCEPT`. Fehler `unt-yint-lead`, `-sign`, `-numerator`, `-gap` (Karte `unt-achsenabschnitt`), dazu `unt-dom-numerator`, `unt-den-as-zero`. Bild:
  `SketchStage.yAxis`/`freshY` (nur mit $0 \in D_f$ und $f(0) \ne 0$), Oberfläche `data-mark="y-intercept"`. Klausuraufgabe 1: `buildCurve(…, asyKind,
  exam)` mit `ExamCurve` (`examConfig`), Notizen in `klausur.md`.
- Skizze (6b-3): Baustein `skizze` (Code 90), hinten in `CURVE_QUESTIONS`; `curvePlan` mit `WITH_SKETCH`; braucht `asyKind` (wie Asymptoten) und
  `asymptoteAcceptable`, mindestens einen Pol, höchstens vier Stellen; Schritt `skizze` zuletzt (`sketchStep`, immer vier Antworten, sonst lehnt
  `buildCurve` die Funktion ab), Erklärung `sketchExplanation`, Form mit `S<Fehler>`; Ergebnis mit Asymptote (`asy`), Annäherung in zwei Zeilen
  (`approachLines`). `curve/sketchChoice.ts`: `SketchVariant` (right, mirror, flip mit zwei `FlipPoint`, hole-pole, side, line), `variantValue`
  (Faktor `blend` s(t) bzw. 1/s(t) in der Umgebung `eps` einer Stelle, außen ±1; `smooth` für die Übergänge an den Enden), `choiceFigure` (Ausschnitt
  aus `sketchView(fn, true)`, Kurve über `traceCurve`, Kringel, Bereich `wrong`), `sketchFeatures`/`describeSketch` (Text der Antwort),
  `sketchCandidates` (sichtbar: `VISIBLE_SHARE` 15 % der Höhe; außen dieselbe Seite der x-Achse, geprüft bis zum Zehntausendfachen der
  Bildbreite), `pickSketchWrongs` (verschiedene Fehler, mirror zuletzt, untereinander verschieden: `sketchesApart`), `sketchLabel` (Vorlesetext). Fehler `unt-sketch-sign`, `-zero-order`, `-pole-order`, `-field` (Karte `unt-skizze`), dazu bekannte (`unt-removable-as-pole`,
  `unt-asy-side`, `unt-asy-degree`, `-inverted`, `-lead-only`). `Choice.curveSketch`/`ExamOption.curveSketch` → `ui/draw/CurveChoice.tsx`.
  „Herauszoomen“: `sketch.ts` `sketchView`/`traceCurve` (aus `sketchFigure` herausgelöst), `ZOOM_FACTORS` 1, 4, 16, `zoomViews`, `edgeGap`,
  `zoomCaption` (vergleicht nur, wenn der Abstand außen kleiner ist). Klausur: Teil e) `e-skizze` (Notizen in `klausur.md`).
- Tangenten (7a): Baustein `tangenten` (Code 91, `TANGENT_QUESTION`), nicht in `CURVE_QUESTIONS` (die Tests der gebrochen-rationalen Fragen gehen über
  diese Liste); Funktionen `polynome`, `efunktion` (ohne Nummern) neben `gebrochen`, Mengen `…+tangenten` in jeder Stufe (`TANGENT_COMBOS`).
  `curveEngine.ts`: `buildUntersuchenTask` verteilt nach dem Baustein der Nummer; `nextCurveSeed` nimmt die Fragen zu Brüchen nur mit `gebrochen`, die
  Tangenten nur mit einer angekreuzten Funktion (`tangentFamilyOf(level, s)`, eigener Zufall `untersuchen-tangente:…`).
  `curve/tangentFns.ts`: Werte `EVal` (Summe c·e^n, `evLatex`, `lineLatex` mit `\cdot x` bei e), Terme `TTerm` (Teile Polynom · e^(kx + n) · sin/cos,
  Nenner hoch power; `termValue`, `termExact` an ganzen Stellen, Winkelfunktionen nur bei 0, `eZero` für den Fehler e^0), `TFn` je Form mit eigener
  LaTeX-Schreibweise, falschen Ableitungen `dWrongs`, Rechenweg `dHow`, Stellen `crit` (Ordnung, Art aus dem Vorzeichen eine halbe Einheit links und
  rechts) oder `periodic` (tan x = ±1), `solve`, `solveWrongs`, `x0s`. Formen `TANGENT_SHAPES[Stufe][Funktion]` (p2, p3, p3d, p4e, p4s, p4t, p5, p5s aus
  `polyRootsOf` und `integrate`; q1, q2, q3; e0, e1 mit `solveForP`, e2). `curve/tangentTasks.ts`: Art je Nummer `tangentKindOf` (stelle, waagrecht,
  Stufe 5 auch beides; gebrochen in Stufe 1 nur stelle), Schritte `ableitung`, `stellen`, `art`, `tangenten` (waagrecht), `punkt` (Berührpunkt und
  Steigung), `gleichung`; eigenes `choiceStep` (Karten der gewählten Fehler kommen dazu). Ergebnis `resultGraph` aus `curve/tangentGraph.ts`
  (`tangentGraph`: Kurve, Tangente `t`, kurze waagrechte Striche, Punkte B/H/T/S, Fehler (x + x₀) bzw. Normale nur, wenn im Bild). Form mit Art,
  Funktion, Form, Arten und Vorzeichen der Stellen bzw. von x₀. Fehler `unt-tan-…` (34) mit Karten `unt-tan-ableiten`, `unt-tangente`, `unt-waagrecht`
  (Beispiele `{ tan: { level, seed, family?, kind? } }`, `isTangentExample`, in `CardBody.tsx` als `TangentExample`). Tests `curve/tangentTasks.test.ts`,
  Browser-Test `e2e/tangents.spec.ts`. Klausur-Überblick: Aufgabe 5 mit `practice` hierher, seit 7c `ready: true` (Klausuraufgabe in `mathExam/tangents.ts`, Notizen in `klausur.md`; dafür
  exportiert: `pointContent`, `pointCandidates`, `horizontalText`, `probeClaim`, `lineContent`, `equationCandidates`, `tangentAt`, `linesText`, `pairText`).
- Weitere Tangenten (7b): Arten `probe` (in `tangentTasks.ts`, Schritt `probe` nach `gleichung`, Q auf der Tangente, auf dem Graphen oder
  daneben) und `durch`, `parameter`, `parallel` (`curve/tangentKinds.ts`, `buildMore`, `hasMoreKind` mit `FROM_LEVEL`). `TangentKind` umfasst alle;
  `KIND_WEIGHTS` ab Stufe 3, `tangentKindOf` zieht nur unter den Arten, die es mit der Funktion gibt (`tangentKindsAt`, Stufe 1 und 2 unverändert).
  Gemeinsame Schritte in `curve/tangentSteps.ts` (`choiceStep`, `derivStep`, `equationStep`, `evOk`, `xsText`, `vietaWrong`). In `tangentFns.ts`
  `polyBasics`, `polyExpBasics`, `plainFn`, `expLineFn` (a·e^{kx} + m·x + c). Schritte: durch `ableitung`, `ansatz`, `beruehrstellen` (`x_0`),
  `tangenten` (`t_1`, `t_2`); parameter `ableitung` (mit a: `ParFn` = g + a·h, `linALatex`, `parPolyLatex`), `werte`, `parameter`, `gleichung`;
  parallel `ableitungen` (bzw. `ableitung` bei der Geraden), `stellen`, `paar` (`t_f`, `t_g` an der größten Stelle, nie 0) bzw. `tangenten`.
  `functionLatex` bei parallel als `gathered` mit f und g. `TangentTask` hat dazu `g`, `point` (P bzw. Q), `param`, `touch`. 7 Fehler
  (`unt-tan-point-p`, `-point-graph`, `-no-prime`, `-param-solve` auf Karte `unt-tan-durch`; `-param-lost` auf `unt-tan-ableiten`;
  `-parallel-fg`, `-parallel-height` auf `unt-tan-parallel`). Bild: `tangentGraph(…, second)` zeichnet g orange, Punkte mit `color`.
  Tests `curve/tangentKinds.test.ts`, Punktprobe in `tangentTasks.test.ts`, Browser-Test in `e2e/tangents.spec.ts`.
- Nachtrag Tangenten (18.12.2026, aus der GitHub-Fassung von 7b): `durch` ab Stufe 4 auch Grad 3 (`durchCubic`) und $(ax^2 + bx + c)e^{kx}$
  mit P auf der x-Achse (`durchPolyExp`), 40 % bzw. 60 %: `oneRootDurch` (Lösung raten, Polynomdivision, Rest ohne Nullstelle), Form einmal je
  `buildMore`, Bild nicht zu hoch (`squeezed`); gebrochen ab Stufe 3; Ansatz mit `factorParen`. Parallel in Stufe 3 manchmal eine Stelle. Karte
  `unt-tan-parameter` (`-a-wrt`, `-param-solve`); neue Fehler `-p-order`, `-p-xy`, `-p-one`, `-p-slope`, `-q-only-b` (Karte `unt-tan-durch`),
  `-par-zero`, `-par-only-f`, `-par-missing` (bei parallel statt `unt-tan-root-missing`), `-par-divide`.
- Berührstelle ziehen (7d): nur bei `durch` (`buildDurch` gibt `tangentGraph` als achtes Argument `SweepSpec`: P, Lösungen mit Namen und Satz,
  `intro`, `done`; Linien und Punkte der Lösungen mit `hit`). `touchSweep` in `tangentGraph.ts` (Raster `SWEEP_STEPS_PER_UNIT` 20, Stellen nur
  mit Berührpunkt im Bild, `start` nächste Stelle bei x_P ohne Lösung, null ohne Stelle für eine Lösung; kein Zufall, die Aufgaben bleiben
  gleich) → `GraphFigure.sweep`. `analysis/touchSweep.ts`: `sweepAt` (Tangente, Strecke zu P, Satz), `snapSweep` (überquerte Lösung hält an; beim Annähern bis `SNAP` 3;
  mit `drag` bleibt er auf einer Lösung bis mehr als SNAP weiter),
  `foundAfter`, `decimalLatex`. Tests `curve/touchSweep.test.ts`, Browser-Test in `e2e/tangents.spec.ts`.
- Kurvendiskussion mit e und ln (8a-1, docs/PLAN-M13.md „Kurvendiskussion: so gebaut“): Bausteine `lnfunktion` (Funktion)
  und `monotonie` (Frage), beide ohne eigene Nummern; Nummern `diskussion.3-4711` (Code 92, `DISC_NUMBER`). `curve/discTasks.ts`: `discPlan(level, s)`
  (eigener Zufall `untersuchen-diskussion:…`: Funktion e/ln und Fragen aus `SETS` N, DN, M, NM, DNM mit `PLAN_WEIGHTS`), `discSetsAt` (in `blocks.ts`
  als `DISC_SINGLE`/`DISC_MIXED` von Hand nachgebaut, `blocks.ts` lädt keine Engine; Test vergleicht), `buildDiscTask(ref, family?, questions?)`.
  Schritte `definition`, `nullstellen`, `ableitung` (ab Stufe 2; ab Stufe 4 „$f'$ nachweisen“, Stufe 1 `note` mit $f'$), `stellen`, `monotonie`
  (`monoOf` → `Mono` mit Schnitten crit/gap und Richtungen je Stück über `dValue`, `piecesOf` fasst am Sattelpunkt zusammen, `monoWrongs`), `extrema`.
  Ergebnis `discGraph` (Stücke `a` steigend, `b` fallend, Punkte N, H, T, S, Pol bei x/ln x). Form `Stufe:disk:Fragen:Familie:Form:Muster:formOfLatex`. Intervalle seit M13 Schritt 10 mit nach außen gedrehten Klammern wie in „Funktionen“.
  `curve/discFns.ts`: `XPoint` (r·e^q, q halb erlaubt), `qeLatex` (EVal mit √e), `DFn` je Form mit LaTeX, `expr`, `value`, `dValue`, Domain R/pos/pos1,
  falschen Antworten je Schritt als `Opt` (Wert + Fehler), `finish` prüft Stellen und Höhen mit Kommazahlen und bestimmt die Art. Formen `DISC_SHAPES`:
  elin, equad (Varianten d doppelte Nullstelle, q aus f' gebaut ohne schöne Nullstellen, s Sattel), egauss, elogi, lquot, lxlog, lx2log, lsqrt,
  lsqrtlog, lpoly, linv. `nextCurveSeed`: Schlüssel `disk:<Frage>` je angekreuzter Frage mit e oder ln. 21 Fehler `unt-disk-…`, Karten
  `unt-disk-bereich`, `unt-disk-ableiten`, `unt-disk-monotonie` (Beispiele `{ disk: { level, seed, family?, questions? } }`, `isDiscExample`,
  `DiscExample` in `CardBody.tsx`). Tests in `curve/discTestKit.ts` (seit 8b-2a je Stufe eine Datei `discTasks.l12|l3|l4|l5.test.ts`, die laufen gleichzeitig;
  Bausteine, Ziehen, Fehler und Karten in `discTasks.test.ts`; Gegenprobe mit Parser und Raster, Vorzeichenwechsel mit Schwelle 1e-10),
  Browser-Test `e2e/discussion.spec.ts`. Klausur-Überblick Aufgabe 6 mit `practice` hierher (seit 8a-2 auch mit `asymptoten`), seit 8b-3 `ready: true` (`mathExam/curveDiscussion.ts`, Notizen in `klausur.md`; dafür exportiert: `buildDiscFor`, `pairVariants`, `extremaVariants`, `curvVariants`, `monoOf`, `monoWrongs`, `piecesOf`).
- Randverhalten (8a-2, docs/PLAN-M13.md „Randverhalten: so gebaut“): `DiscQuestion` mit `asymptoten` (vor `monotonie` in `DISC_QUESTIONS`).
  `discPlan` zieht danach eigens (`EDGE_SHARE`, `EDGE_ALONE`, `withEdges`; die alten Nummern bleiben), `discSetsAt` hängt `EDGES_ONLY` und ab
  Stufe 3 die Mengen mit Randverhalten an (in `blocks.ts` `DISC_BASE`/`DISC_WITH_EDGES` von Hand nachgebaut). `curve/discEdges.ts`: `DEdges`
  (`left`, `right` je `DEdge` mit `at` minus/zero/plus, `value` als Zahl oder ±Infinity, `how`, `faults`; `gap` nur bei x/ln x; `reason` am
  Rand mit unbestimmter Form mit `correct`, `wrongs`, `how` (L'Hospital), `summary`; `slow` für Herauszoomen), Bauer `polyExpEdges`,
  `gaussEdges`, `logisticEdges`, `lnOverPowerEdges`, `powerLnEdges`, `lnPolyEdges`, `xOverLnEdges`; jede Form in discFns.ts setzt `edges`.
  Schritte in `discTasks.ts`: `rand` (`pairContent`: zwei Formeln je in Klammern `braced`, sonst bricht KaTeX nach „=“ um; `pairWrongs` wie in
  analysis/edges.ts), ab Stufe 2 `begruendung` (nur mit `reason`), `luecke` (`gapStep`); `edgeAsymptotes` (kurz, passt in den Ergebniskasten).
  Bild: `discGraph(…, edges)` mit `edgeMarks` (y = 0 violett gestrichelt nur auf der Seite mit Grenzwert 0, x = 0 bzw. x = 1, Kringel `hollow`
  bei (0 | 0)), zweiter Ausschnitt `WIDE` (kleinste Breite, bei der |f| am Rand halbiert bzw. verdoppelt ist) mit `zoomedCaption` und
  `playLabel` „Herauszoomen“; mit Randverhalten Ausschnitt nach allen Nullstellen und Extremstellen. 14 Fehler `unt-disk-lim-…`, Karte
  `unt-disk-rand`. Tests: `limProblem`/`limitsProblem` (Prüfstellen ±8, ±16 bei e, 10⁻⁶, 10⁻¹² und 10⁶, 10¹² bei ln, 1 ± 10⁻⁶, 10⁻⁹),
  `edgePictureCheck`.
- Krümmung und Wendepunkte (8b-1, docs/PLAN-M13.md „Krümmung und Wendepunkte: so gebaut“): `DiscQuestion` mit `kruemmung` (hinten in
  `DISC_QUESTIONS`, Baustein ohne eigene Nummern). `discPlan` zieht nach dem Randverhalten eigens (`CURV_SHARE`, `CURV_ALONE`, ab Stufe 3 nur
  zu Mengen mit `monotonie`), `discSetsAt` hängt `CURV_ONLY` und ab Stufe 3 die Mengen mit Monotonie plus `kruemmung` an (in `blocks.ts`
  `DISC_WITH_CURV` von Hand). Mit Krümmung eigene Gewichte der Formen `CURV_SHAPES` (die Nummern sind neu). `curve/discCurv.ts`: `XVal`
  (LaTeX und Kommazahl, auch $x_0 \pm \frac{\sqrt{2}}{2}$, $\frac{1}{k}\ln(2 \pm \sqrt{3})$, $e^{\frac{8}{3}}$), `DInfl` (Punkt), `DCurv` (`ddLatex`,
  `ddValue`, `ansatz`/`ansatzWrongs`, `zeros` mit Höhe, `solveWrongs`, `inflWrongs`, `infl`), Bauer `polyExpCurv`, `gaussCurv`, `logisticCurv`,
  `lnQuotCurv`, `lxLogCurv`, `lx2LogCurv`, `lnSqrtCurv`, `sqrtLogCurv`, `lnPolyCurv`, `lnInvCurv` (ziehen keinen Zufall); `finishCurv` prüft mit
  Kommazahlen und bestimmt die Wendepunkte, sonst `DFn.curv = null` (dann fragt die Nummer mit einer anderen Form). discCurv.ts und discFns.ts
  importieren sich gegenseitig (nur Funktionen, keine Werte beim Laden). Schritte in `discTasks.ts`: `ableitung2` (ab Stufe 2, ab 4 nachweisen),
  `wendestellen`, `kruemmung` (`partsOf`, `CPart`, `curvText`, `curvWrongs`: vertauscht, $f'$ statt $f''$, Rand, Lücke, verschobene Stellen),
  `wendepunkte` (nur mit Wendepunkten). `curvLatex` setzt lange Intervalle in eine eigene Zeile (dazu verkleinert der Ergebniskasten in `ui/guided/TaskScreen.tsx` seit 8b-1 bis 0,6). Bild: `discGraph(…, curv)` färbt nach der
  Krümmung, Punkte `W` (nicht auf H, T, S; N darunter weg). 9 Fehler `unt-disk-curv-…`/`unt-disk-infl-height` (Nenner gleich 0 als `unt-disk-curv-den` statt `unt-tan-den-root`), Karte `unt-disk-kruemmung`.
  Tests: `deriv2`, `ddPointsProblem`, `curvProblem`, `inflProblem`, `curvChecks` (auch Farben); Browser-Test in `e2e/discussion.spec.ts`.
- Wertemenge und globale Extrema (8b-2a, docs/PLAN-M13.md „Wertemenge und globale Extrema: so gebaut“): `DiscQuestion` mit `wertemenge`
  (hinten in `DISC_QUESTIONS`, Baustein ohne eigene Nummern). `discPlan` zieht nach der Krümmung eigens (`RANGE_SHARE`, `RANGE_ALONE`, ab
  Stufe 3 zu Mengen mit `monotonie`), `discSetsAt` hängt `RANGE_ONLY` und ab Stufe 3 alle Mengen mit Monotonie plus `wertemenge` an (in
  `blocks.ts` `DISC_WITH_RANGE` von Hand). `curve/discRange.ts`: `rangeOf(fn)` (null ohne Hoch- oder Tiefpunkt) → `DRange` (`parts` als
  `RInterval` mit `RBound` num/latex/closed, `global` mit `GExt` (x null = Grenzwert, nur in falschen Antworten), `extrema`, `globalHow`,
  `rangeHow`, `globalWrongs`, `rangeWrongs`); Kandidaten je Stück (`piecesOf`: bei pos1 zwei Stücke mit den Grenzwerten der Lücke),
  `merge`, `globalText`/`globalLatex` (immer erst das Maximum), `rangeLatex`/`rangeText`, `extremaFacts`. `same` vergleicht ±∞ nur mit
  sich selbst (sonst hielt es 0 und ∞ für gleich). Schritte in `discTasks.ts`: `global`, `wertemenge` (zuletzt); ohne `asymptoten` ab Stufe 2
  `rand` (und `luecke`) ohne Begründung (`ownLimits`), in Stufe 1 die Grenzwerte im Auftrag (`limitsFacts`), ohne `monotonie` die Extrema.
  Bild: `discGraph(…, range)` mit `rangeMarks` (Balken `GraphLine.bar` in `c` an der y-Achse, bei ln bei `x0 / 2` links daneben, damit der Kringel
  bei (0 | 0) nicht darauf liegt; Punkte `GraphPoint.bar`, nicht doppelt zu einem Punkt dort; gestrichelte Höhen `muted`), mit Wertemenge immer mit den Rändern (`edges ?? fn.edges`) und allen Extrema. 7 Fehler
  `unt-disk-range-…`/`unt-disk-global-…`, Karte `unt-disk-wertemenge`. Tests: `numericRange` (Raster, Dreiteilung, `PROBES` an den Rändern,
  NaN weit draußen zählt als ∞), `rangeProblem`, `globalProblem`, `rangePictureCheck` (kein leerer Punkt im Inneren des Balkens),
  Zuordnung von `unt-disk-range-limit` (nur am echten Supremum bzw. Infimum, sonst `unt-disk-range-one-edge`); `countOf` (ein Drittel der Aufgaben bei Mengen mit
  Wertemenge außer ihr allein).
- Skizze bei e und ln (8b-2b, docs/PLAN-M13.md „Skizze wählen bei e und ln: so gebaut“): `DiscQuestion` mit `skizze` (zuletzt in
  `DISC_QUESTIONS`, Baustein `skizze` wie bei 6b-3). `discPlan` zieht nach der Wertemenge eigens (`SKETCH_SHARE`, `SKETCH_ALONE`; ab Stufe 3
  sonst zum Schluss einer ganzen Untersuchung: `fullStudy` bzw. `withEdges(SETS.DNM)`), `discSetsAt` hängt `SKETCH_ONLY` und ab Stufe 3 alle
  Mengen mit `fullStudy` plus `skizze` an (in `blocks.ts` `DISC_WITH_SKETCH` von Hand). `buildDisc`: Grenzwerte ab Stufe 2 selbst, wenn
  Wertemenge oder Skizze sie brauchen (`ownLimits` gemeinsam), Fakten im Auftrag (`zerosFacts`, `critFacts`, `limitsFacts`), Ergebnisbild mit
  `monoOf(fn)`. `curve/discSketch.ts`: `DiscSketchVariant` (right, mirror, order mit `at`/`order`/`side`/`eps`, edge mit `end`, `value`,
  `from`, `start`, `slope`, `scale`, `to` nur zum Zeichnen), `discSketchValue` (order wie `flipFactor` in sketchChoice.ts; edge: bis `from`
  genau f, dann `tail` mit gleichem Wert und gleicher Steigung), `discSketchView` (symmetrisch, höher für falsche endliche Grenzwerte,
  flacher bei kleinen Extrema: höchstes auf etwa halber Höhe; bei pos1 bis 2,6-mal die größte Stelle), `TURN_DEPTH`/`TURN_GAP` (neue Umkehr
  sichtbar; f mit fast gleich hohen Extrema fragt nicht nach der Skizze),
  `discSketchCandidates` (Fehler aus `fn.edges.*.faults`, je Wert einmal; `edgeOk`: kein Vorzeichenwechsel bis weit draußen, so viele
  Umkehrungen wie `edgeDirs` sagt, Umkehr im Bild; `differs`), `pickDiscSketchWrongs`, `discSketchFeatures`/`describeDiscSketch` (Ereignisse
  zero/turn/pole von links nach rechts, Ränder `SketchEnd`), `discChoiceFigure` (Kurve, Asymptoten, Kringel, falscher Bereich),
  `discSketchStep`. `DiscSketch` = `{ disc, view, variant }` steht in `Choice.curveSketch`/`ExamOption.curveSketch` (Typ `SketchChoice |
  DiscSketch`, `isDiscSketch`); `ui/draw/CurveChoice.tsx` gibt sie an `DiscChoice.tsx`. `sketchLabel` kennt seit 8b-2b auch `\to`, `\infty`,
  `\sqrt` und Hochzahlen. Fehler `unt-disk-sketch-sign`, `-order` (Karte `unt-disk-skizze`), dazu die `unt-disk-lim-…`. Tests:
  `sketchProblem`, `sketchCheck` in `discTestKit.ts` (Mengen mit Skizze ab Stufe 3: ein Viertel der Aufgaben).
- Bild f, f′, f″ untereinander (8b-4, PLAN-M13.md „f, f′ und f″ untereinander: so gebaut“): `GraphFigure.stack` (`DerivStack` in
  `analysis/graph.ts`) aus `discStack` (`curve/discStack.ts`, über `discGraph(…, stackOf)` bei Monotonie oder Krümmung; `heightOf` mit `WIDE`,
  `CAP`, `VISIBLE`; f′/f″ mit `clamp`, damit die Fläche nicht mitten im Bild beginnt), `stackAt`/`snapStack` in `analysis/derivStack.ts`.
  Oberfläche `ui/draw/DerivStack.tsx` unter `FunctionGraph`: `data-testid="deriv-stack"` mit `data-panels` und `data-state` idle/run/on,
  `data-guide` extremum/saddle/inflection mit `data-to`, `data-curve` f/d1/d2 mit `data-sign`, `data-pole`, `stack-slider`, `stack-readout`
  mit `data-special`. Tests `curve/discStack.test.ts`, Browser-Tests in `e2e/discussion.spec.ts`.
- Oberfläche (aus ui.md hierher verschoben, 27.11.2026; die Datei war an der Grenze von 30 000 Zeichen):
  - Seit M13 Schritt 6a-3 das Bild „Graph entsteht mit“ `ui/draw/CurveSketch.tsx` (SVG 320 × 250: Bild 200 hoch, darunter das Schema als Streifen;
    `step.sketch` in der grünen Rückmeldung nach „Richtig!“ über „Weiter“, `task.resultSketch` beim Ergebnis, Lernkarten unter dem Rechenweg).
    `data-testid="curve-sketch"` mit `data-state` run/done, Merkmale `data-mark` excluded/pole/hole/zero (`data-at`, beim Kringel `data-value`),
    Felder `data-field` plus/minus/mistake, Kurve `data-curve="f"`, Streifen `data-testid="sketch-scheme"` mit `data-label` (N1, P2, H), verdeckter
    Ast `data-hidden-branch`, Fehler `data-mistake="pole"`; Knöpfe „Nachzeichnen“ (Ausschnitt wächst von links, 2,6 s) und „Typischen Fehler zeigen“
    (`data-rule`). Plus und Minus als gezeichnete Kreise (`SignGlyph`), nicht als Schriftzeichen. Browser-Tests in `e2e/curve.spec.ts`. Seit 6b-1 dazu
    Asymptote (`data-asymptote`), Enden der Kurve (`data-curve="ends"`), Fehler `data-mistake="asymptote"` (Notizen in `engine-untersuchen.md`).
  - Seit M13 Schritt 6b-3: Skizzen als Antworten `ui/draw/CurveChoice.tsx` (`Choice.curveSketch`, `ExamOption.curveSketch`; SVG 240 breit, Stellen darunter,
    `data-testid="curve-choice"`, falsch gewählt `data-wrong-range` rot; in der Klausur zwei Spalten, Auswertung mit Bild); `CurveSketch` mit „Herauszoomen“
    (`data-testid="zoom-out"`, `data-zoom` start/run/out, dann „Zurück zum Ausschnitt“).
  - Seit M13 Schritt 8b-2b Skizzen bei e und ln als Antworten `ui/draw/DiscChoice.tsx` (über `CurveChoice`, wenn `curveSketch` ein `DiscSketch` ist;
    gleiche Größe und Farben, `data-testid="curve-choice"`, `data-variant` right/mirror/order/edge, unter dem Bild die Zahlen der x-Achse,
    Asymptoten `data-asymptote`, Kringel `data-hole`, falsch gewählt `data-wrong-range`).
