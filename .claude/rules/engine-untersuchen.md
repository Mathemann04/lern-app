---
paths:
  - "src/engine/curve/**"
  - "src/engine/explain/curveCards.ts"
  - "e2e/curve.spec.ts"
---

# Notizen: Tätigkeit „Funktion untersuchen“ (M13 ab Schritt 6a-1)

Plan: docs/PLAN-M13.md (Schritt 6a geteilt: 6a-1 Lücken, Pole, Nullstellen; 6a-2 Vorzeichenschema; 6a-3 Bild „Graph entsteht mit“),
Einzelheiten unter „Lücken, Pole und Nullstellen: so gebaut“.

- Tätigkeit `untersuchen` (`CURVE` in `ui/catalog.ts`, Gebiet `differentialrechnung` nach „Ableiten“, Ton `fuchsia`, Bild `curve` in
  `AreaIcon.tsx`, Lernkarten-Ordner `untersuchen`, `free: false`, `onlyInGroup`). Bausteine `CURVE_BLOCKS` in `tasks/blocks.ts`: Gruppe
  `unt-funktionen` (`gebrochen`, ohne Nummern) und `unt-fragen` (`luecken` Code 86, `nullstellen` Code 87; 85 frei gelassen),
  `CURVE_PLAYABLE_COMBOS` (Stufe 1, 2 einzeln, ab 3 auch beide). Im Klausur-Überblick Aufgabe 1 mit `practice` hierher (`ready: false`
  bis zur Klausuraufgabe in 6b).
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
  Fehler zuerst (`choiceStep`). `curvePlan(main, level, s)` (eigener Zufall, ab Stufe 3 `BOTH_SHARE` beide Fragen), `buildCurveTask(ref,
  questions?)`. Form `Stufe:Fragen:Stile:Muster der Lücken und Nullstellen:formOfLatex`.
- `curve/curveEngine.ts` (an `ui/courseEngines.ts`): `nextCurveSeed` (erst eine angekreuzte Frage, dann Nummern, deren Fragen alle
  angekreuzt sind), `hasCurveFreeTask` immer nein (frei = geführt), `curveExampleLatex`.
- Fehler `CURVE_ERROR_RULES` (28, Vorsilbe `unt-`, Feld `card`) in `curve/curveErrorRules.ts`, Katalog `untersuchen` in
  `errorCatalog.ts`; sieben Karten in `explain/curveCards.ts` (Beispiele `{ unt: { questions, level, seed } }`, `isCurveExample`, in
  `CardBody.tsx` als `TaskLines`). Jeder Fehler steht auf genau der Karte aus seinem Feld `card`.
- Tests `curve/curveTasks.test.ts`: je Stufe und Fragen 200 Aufgaben gegen die angezeigte Funktion (Parser, Kommazahlen): Lücken,
  Ordnung aus dem Wachstum (Schritte 10⁻² und 10⁻³; kleinere verlieren Stellen bei ausmultiplizierten dritten Potenzen), Wert an der
  Lücke mit Richardson, Zerlegungen und gekürzte Formen, jede falsche Antwort mit anderem Wert; Formeln setzbar; Abwechslung; Fehler und
  Karten; Ziehen. Browser-Test `e2e/curve.spec.ts`.
