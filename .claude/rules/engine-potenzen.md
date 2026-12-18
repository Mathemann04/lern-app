---
paths:
  - "src/engine/powers/**"
  - "src/engine/tasks/term*"
  - "src/engine/explain/powerCards.ts"
---

# Notizen: Mathe-Engine – Potenzgesetze (M13 Schritt 5c-2a)

Plan: docs/PLAN-M13.md, „Potenzgesetze: so gebaut“; Entscheidungen in docs/ENTSCHEIDUNGEN.md (19.11.2026).

- Baustein `potenzgesetze` (Code 82, Gruppe `tu-gesetze`) der Tätigkeit „Terme umformen“ (Kurs `brueche`), seit M14 Schritt 5a im Thema
  Potenzen und Wurzeln (`potenzen-wurzeln`, `gliederung.md`). Eigene Engine, weil die
  Bruch-Engine nur Polynome kennt. `ui/courseEngines.ts` gibt Nummern mit diesem Baustein an `powers/powerEngine.ts` (`isPowerRef`), alle
  anderen an die Bruch-Engine; `catalog.ts`: `numberBlocks: ['potenzgesetze']` erlaubt trotz `plainNumbers` Adressen wie
  „potenzgesetze.2-4711“ (`hasBlockNumbers(course, block)` in `routes.ts`). Kombinationen für die Seiten `tasks/termCombos.ts`
  (`TERM_COMBOS` = Verzeichnis der Brüche plus `potenzgesetze` und seit 5c-2b `wurzelgesetze` in jeder Stufe), Ziehen `tasks/termPick.ts`
  (`nextTermSeed`: jeder angekreuzte Baustein der Stufe gleich oft), gezielt üben in `ui/practice.ts` (Fehler `pot-…` → `findPowerTaskWithError`).
- `powers/exponent.ts`: Hochzahl `Exp` = c + k·n (Brüche), `expLatex` (n zuerst, „1 - n“ statt „-n + 1“), `isNegativeExp` (für jedes
  natürliche n negativ: k ≤ 0 und c + k < 0).
- `powers/term.ts`: Aufgabe als Baum `PNode` (num, pow mit Basis Buchstabe/ganze Zahl/Summe, prod, frac, paren, neg, sum), `nodeLatex`
  (Malpunkt vor Ziffern, negative Basis in Klammern, Minus vorn ohne Klammer), `nodeExpr` (für die Gegenprobe mit `expr/evaluate.ts`),
  `flatten`/`unflatten`/`tidy` (alles auf einen Bruchstrich, Klammern bleiben Faktoren), exakter Wert `Mono` (`valueOf`; Zahlen mit n in
  der Hochzahl als Potenzen ihrer Primfaktoren), Endform `finalNode`.
- `powers/solve.ts` (`solvePower`): Schritte `ausklammern` (kleinste Potenz, Klammer immer mit der größten Hochzahl zuerst, damit gleiche
  Klammern sich kürzen), `klammer` (innerste zuerst, `raise` mit den Fehlerarten), `basis` (Zahlen als Potenzen derselben Primzahl,
  `primesToRewrite`), `zusammenfassen` (je Basis, mit `calc`; gleiche Summen-Basen oben und unten werden gekürzt, dann „Kürzen und
  zusammenfassen“), `ergebnis` (`finalWrongs`, `finalQuestion`). Jede falsche Antwort `PWrong` hat den ganzen Term danach (`whole`).
- `powers/tasks.ts`: Familien je Stufe `LEVEL_FAMILIES` (zahlen, umschreiben, hochzahl, vorzeichen; produkte; n, summenbasis, bruchklammer;
  ausklammern; profi), `rootFor`, `buildPowerTaskFrom(level, s, family?)` (Zufall `potenzgesetze:Stufe:s`, die Familie wird immer gezogen),
  Filter `acceptable` (mindestens zwei Schritte, je Schritt zwei falsche Antworten, Längen, Zahlen, keine gleiche Potenz oben und unten in
  einer Klammer). Gleiche Hochzahl mit eigenem ersten Schritt `sameExponentTask`.
- `powers/free.ts` (`checkPowerAnswer`): Vergleich an Stellen mit positiven Buchstaben und n = 2, 3, 5; `findProblem` für „noch nicht
  fertig“; falsche Eingaben gegen alle `whole` der falschen Antworten.
- `powers/errorRules.ts`: 28 Fehler `pot-…` (Katalog im Plan), in `errorCatalog.ts` seit M14-5a bei `potenzen-wurzeln`. Karten `explain/powerCards.ts`
  (Beispiele `{ pot: { level, family, seed } }`, `isPowerExample`, in `CardBody.tsx` als `TaskLines`), Karte je Schritt `POWER_STEP_CARDS`.
- Tests `powers/powers.test.ts`, Browser-Test `e2e/powers.spec.ts`. Nach Änderungen an den Baukästen die Abwechslung prüfen (Stufe 1 und 4
  liegen nahe an 3 %).
- Bild „Faktoren zählen“ (Schritt 5c-2c): `powers/factorFigure.ts` (`factorFigure(solution)`, aus `PowerSolution.combineStart`, dem Term vor dem
  Zusammenfassen): je Basis eine Tafel `FactorPanel` (Gruppen `top`/`bottom`, negative Hochzahl `moved` auf der anderen Seite, `pairs`,
  `exponent`, Sätze), Grenzen `MAX_BOXES` 12 bzw. `MAX_SUM_BOXES` 6, höchstens 3 Tafeln, zu große Basen in `dropped`; `mistake` in dieser
  Reihenfolge `pot-mal-statt-plus`, `pot-geteilt-statt-minus`, `pot-minus-uebersehen` (Hochzahlen `right`/`wrong`, negativ = unten). Nur ohne
  n, `planPowerTask` setzt `resultFactors`. Tests `powers/factorFigure.test.ts`, Oberfläche `ui/draw/FactorCount.tsx`.
