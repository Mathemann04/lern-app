---
paths:
  - "src/engine/roots/**"
  - "src/engine/tasks/term*"
  - "src/engine/explain/rootCards.ts"
---

# Notizen: Mathe-Engine – Wurzelgesetze (M13 Schritt 5c-2b)

Plan: docs/PLAN-M13.md, „Wurzelgesetze: so gebaut“; Entscheidungen in docs/ENTSCHEIDUNGEN.md (19.11.2026). Teil 5c-2b-1 (Produkte und
Brüche) ist gebaut, 5c-2b-2 (Summen mit Wurzeln: gleichartige Wurzeln, binomische Formeln, Gegenstück) folgt.

- Baustein `wurzelgesetze` (Code 83, Gruppe `tu-gesetze`) der Tätigkeit „Terme umformen“ (Kurs `brueche`), eigene Engine wie die
  Potenzgesetze. `ui/courseEngines.ts` gibt Nummern mit diesem Baustein an `roots/rootEngine.ts` (`isRootRef`); `tasks/termCombos.ts`
  (`OWN_ENGINE_BLOCKS` = Potenz- und Wurzelgesetze, im Katalog `numberBlocks`), Ziehen `tasks/termPick.ts` (`nextTermSeed`: jeder
  angekreuzte Baustein der Stufe gleich oft), gezielt üben in `ui/practice.ts` (Fehler `wg-…` → `findRootTaskWithError`).
- `roots/term.ts`: Aufgabe als Bruch aus Faktoren `Flat` (`top`, `bot`, Vorzeichen) mit `Fac` (num, pow mit Buchstabe oder Zahl als Basis
  und Bruch als Hochzahl, root mit Index und Radikand als `Flat`, paren mit Hochzahl); `flatLatex` (Malpunkt vor Ziffern, nach Wurzeln,
  Klammern und Bruch-Hochzahlen, zwischen gleichen Basen), `flatExpr` für die Gegenprobe. Exakter Wert `Val` (Hochzahlen je Primzahl
  „P:2“ und Buchstabe „L:a“), `valEquals`; Endformen `rootForm` (ganze Teile vor die Wurzel, Index = kgV der Nenner, Nenner ohne
  Wurzel) und `powerForm` (negative Hochzahlen unten). `Mono` (ganze Hochzahlen) für den Wurzelweg.
- `roots/solve.ts`: `solveRoot(root, route, target)`. Wurzelweg (`solveRootRoute`, Zustand `RState`: Teile außerhalb oben und unten
  ungekürzt, Wurzeln mit gekürztem Radikanden): `eine`, `ziehen` (Bruch unter der Wurzel → Zähler- und Nennerwurzel), `erweitern`
  (`completion`: kleinste Ergänzung zur vollen Potenz), `kuerzen`. Potenzweg (`solvePowerRoute`): `potenz` (innerste Wurzeln zuerst),
  `zusammenfassen` (je Basis, auch unter einer Wurzel; `detail` = Rechnung der Hochzahlen), `klammer`, `basis`, `ergebnis` (Form nach
  `target`: potenz, zahl, wurzel; Minus-Fehler nur für Potenzen, die oben mit negativer Hochzahl dastehen). Jeder Fehler ist ein Modus
  der Umformung (`…Mode`); `buildStep` behält nur falsche Antworten mit anderem Wert (exakt), anderer Formel und einem Wert, den
  kein früherer Schritt derselben Aufgabe schon als falsche Antwort hatte (`used`): So nennt der freie Modus denselben Fehler.
- `roots/tasks.ts`: Familien je Stufe `LEVEL_FAMILIES` (zahlwurzeln, rational, bruchhoch, zahlpotenz; alspotenz, buchstabenwurzeln;
  klammer; wurzelform; verschachtelt, profi), `buildRootTaskFrom(level, s, family?)` (Zufall `wurzelgesetze:Stufe:s`), Filter
  `acceptable` (mindestens zwei Schritte mit je zwei falschen Antworten, Längen, Zahlen, Endform wie `rootForm`, keine Wurzel aus einer
  vollen Potenz eines Buchstaben, Wurzelexponenten höchstens `MAX_ROOT_INDEX` = 12). Stufe 1 und 2 liegen mit der Abwechslung bei
  2,5 % (Grenze 3 %): Nach Änderungen an den Familien den Test laufen lassen; Gewichte stehen in `LEVEL_FAMILIES`.
- `roots/free.ts` (`checkRootAnswer`): Vergleich an Stellen mit positiven Buchstaben; `findProblem` je `target` (Gründe in `UNFINISHED`).
  Tastatur `fraction` mit `root` und `nthRoot` (Taste $\sqrt[n]{\;}$, `ui/free/keyboard.ts`).
- `roots/errorRules.ts`: 38 Fehler `wg-…` mit Schritt (`step` muss zum Schritt passen, Test), in `errorCatalog.ts` bei `brueche`. Karten
  `explain/rootCards.ts` (Beispiele `{ wg: { level, family, seed } }`, `isRootExample`, `CardBody.tsx` als `TaskLines`), Karte je
  Schritt `ROOT_STEP_CARDS`. Zwei Fehler mit demselben Wert gehen nicht (der freie Modus könnte sie nicht unterscheiden).
- Tests `roots/roots.test.ts`, Browser-Test `e2e/roots.spec.ts`.
