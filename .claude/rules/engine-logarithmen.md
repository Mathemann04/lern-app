---
paths:
  - "src/engine/logs/**"
  - "src/engine/tasks/term*"
  - "src/engine/explain/logCards.ts"
---

# Notizen: Mathe-Engine – Logarithmengesetze (M13 Schritt 5c-3a, 5c-3b, 5c-3c)

Plan: docs/PLAN-M13.md, „Logarithmengesetze: so gebaut“ und „Basiswechsel und Abschätzen: so gebaut“; Entscheidungen in
docs/ENTSCHEIDUNGEN.md (19.11.2026); Bild „Hochzahlen-Leiter“ (5c-3c) unten.

- Baustein `logarithmengesetze` (Code 84, Gruppe `tu-gesetze`) der Tätigkeit „Terme umformen“ (Kurs `brueche`, seit M14 Schritt 5a im Thema
  Logarithmen, `logarithmen`, mit den Brüchen mit e und ln), eigene Engine wie
  Potenz- und Wurzelgesetze: `ui/courseEngines.ts` (`isLogRef`), `tasks/termCombos.ts` (`OWN_ENGINE_BLOCKS`), `tasks/termPick.ts`,
  gezielt üben in `ui/practice.ts` (Fehler `log-…` → `findLogTaskWithError`), Fehler in `errorCatalog.ts` seit M14-5a bei `logarithmen`.
- `logs/value.ts`: exakter Wert `LVal` = Bruch zweier Polynome in Atomen „p2“ (ln einer Primzahl) und „Lx“ (ln eines Buchstaben),
  ln e = 1; log_b u = ln u / ln b; gleich, wenn über Kreuz gleich (`lvEquals`), Zahl über `lvRational`.
- `logs/term.ts`: zwei Ebenen. Argumente `A` (num mit `dec` für Kommazahlen, e, var, pow mit Bruch-Hochzahl, root, prod, frac,
  `bpow` = Potenz mit Logarithmus in der Hochzahl, `asum` nur in falschen Antworten); Logarithmen `L` (log mit Basis `'e' | Zahl`,
  rat, `sum` aus Gliedern `{ c, l }` mit Zahl als `l = LONE`, Glied mit Summe = Klammer; nur falsch: lmul, lpow, lroot, lfrac).
  `aLatex`/`lLatex` (`\ln x^{3}`, `\ln\left(x y\right)`, `\ln\frac{x}{y}`, `\lg 0{,}01`, Malpunkt vor Ziffern und neben `bpow`),
  `aExpr`/`lExpr` für die Gegenprobe, `valueOf` (bei Argumenten ihr ln). Potenz-Form `PM` (Zahl, Hochzahl von e, Buchstaben) zum
  Zusammenfassen und für Ergebnisse (`pmOf`, `pmPow`, `pmToA`, `powerFactor`: Bruch-Hochzahl als Wurzel).
- `logs/solve.ts` (`solveLog(root, route)`): jeder Schritt eine Umformung des ganzen Terms, `err(ctx, rule, ok)` setzt einen Fehler
  an der ersten passenden Stelle. Wege: `zerlegen` (vorziehen außen, zerlegen, vorziehen, zahlen, ausmultiplizieren, sammeln),
  `zusammen` (alslog, hineinziehen innen zuerst, zusammenfassen innerste Summe, zahlen), `umkehr` (aufteilen, umkehr), `werte`
  (`valueStep`: ein Logarithmus je Schritt, Antwort nur der Wert, `part`). Je Schritt bleiben nur falsche Antworten mit anderem Wert
  (exakt, sonst mit Zahlen: `sameValue`) und einem Wert, den noch kein früherer Fehler der Aufgabe hatte (`used`).
- `logs/tasks.ts`: Familien je Stufe (`LEVEL_FAMILIES`: 1 werte, zahlsumme mit gleich häufigen Formen `SUM_SHAPES`, umkehrzahl;
  2 zerlegen; 3 zusammen, umkehr; 4 zerlegentief, zusammentief, umkehrtief; 5 vereinfachen, profizerlegen, profizusammen,
  umkehrtief), Ziel je Familie `TARGET` (zahl, summe, einlog, potenz), `buildLogTaskFrom(level, s, family?)` mit Zufall
  `logarithmengesetze:Stufe:s`, Filter `acceptable` (mindestens zwei Schritte mit je zwei falschen Antworten, Längen, Ergebnisform,
  handliche Zahlen). Stufe 1 und 3 liegen bei der Abwechslung nahe an 3 %: nach Änderungen den Test laufen lassen.
- `logs/free.ts` (`checkLogAnswer`): Vergleich an Stellen mit positiven Buchstaben; „noch nicht fertig“ je Ziel (`UNFINISHED`);
  falsche Antworten, die an den Stellen nicht definiert sind (ln(x − y), √(ln u)), über die Normalform erkannt. Tastatur `fraction`
  mit `logs: 'log'` (e, ln, lg, log_a) bzw. `'exp'` (e).
- `logs/errorRules.ts`: 64 Fehler `log-…` mit Schritt (Test; 39 seit 5c-3a, 25 seit 5c-3b). Karten `explain/logCards.ts` (Beispiele `{ logs: { level, family, seed } }`,
  `isLogExample`, `CardBody.tsx` als `TaskLines`), Karte je Schritt `LOG_STEP_CARDS` (log-zahl, log-produkt, log-potenz, log-klammer,
  log-umkehr, seit 5c-3b log-basis, log-schaetzen). Tests `logs/logs.test.ts`, Browser-Test `e2e/logs.spec.ts`. `logEngine.ts` merkt sich die zuletzt gebauten Aufgaben
  (`BUILT`), weil Stufe 5 bis zu 0,15 s je Aufgabe braucht.
- 5c-3b: `solveLog(root, route, opts)` mit `LogOptions` (`target` Zielbasis, `units` Bausteine 2, 3, 5, 10, 'e'); Wege `wechsel`
  (Basiswechsel zur kleinsten Basis, dann wie `zusammen`), `vertauscht` (wechsel zu ln, `zahlzerlegen`, `kuerzen`), `abschaetzen`
  (`estimateStep` nur bei lg: Antworten sind Ungleichungen, `LStep.interval`, `whole` bleibt die Aufgabe; dann `zahlzerlegen`, `einsetzen`
  mit `KNOWN_LOGS`). `decompose(arg, units)`: mit 10 und ohne 5 wird 5 = 10 · 2⁻¹. Fehler dieser Schritte mit `sys` (überall, wo sie passen).
  `mapLogs` geht seit 5c-3b auch in `lmul` und `lfrac`; `L` `rat` mit `dec` ist der Näherungswert (Kommazahl). Beim Einsetzen vergleicht
  `makeStep` mit Toleranz (`near`) und prüft keine früheren Werte (`used`), der freie Modus nennt dann den früheren Fehler.
- `tasks.ts`: `optionsFor(family, root)`; Familien `basiswechsel*`, `vertauscht*`, `abschaetzen*` (`isChangeFamily` usw.), Ziel `naeherung`
  (`estimateOk`: drei Stellen, höchstens 0,001 am genauen Wert, falsche Werte genau und mit `approxOf` gleich oder mindestens 0,005
  auseinander). Ohne Buchstaben ab Stufe 2 nur
  vertauschte Basen und Abschätzen; vertauschte Basen dürfen längere Antworten haben (`MAX_SWAP_CHOICE`). Abschätzen zieht die Art einmal
  und versucht neue Zahlen (sonst gehen Wurzeln unter). Abwechslung der Stufen 3 bis 5 liegt bei 2,5 %: Gewichte in `LEVEL_FAMILIES` nur
  mit Test ändern.
- `free.ts`: `checkEstimate` (±0,0015 um Näherung oder genauen Wert, falsche Antworten auch über `approxOf`), Gründe `einsetzen`, `loggleich`; Tastatur mit Komma (`comma` in `KeyboardSpec` `fraction`,
  `fractionKeyboard(…, comma)`). Karten `log-basis` und `log-schaetzen`.
- Bild „Hochzahlen-Leiter“ (5c-3c): `logs/ladder.ts` (`ladderFigure(task)`, nur Familien `werte`, `zahlsumme`, `umkehrzahl`; `planLogTask` setzt
  `resultLadder` nur bei Stufe 1). `Ladder` je Basis (`lo`/`hi` ganze Stellen, `ticks` mit `tickLatex`, höchstens `MAX_SPAN` 10 Abschnitte, sonst
  `dropped` bzw. kein Bild), `LadderRow` mit drei Ständen: Anfang (`start`, `startTip`, `startLabel` = Logarithmus ohne Faktor), gestreckt (`length`,
  `stretchTip`, `label` = Glied der Aufgabe), aneinander (`from`, `to`, `chainTip` = Produkt bis hier). `mode` `count` (werte, jeder Pfeil einzeln)
  oder `chain` (eine Leiter, `total` = Ende und Zahl dort). Stellen sind Kommazahlen nur zum Zeichnen, Zahlen exakt (`number`, `value`).
  Fehler `LadderMistake` (`right`, `wrong` als Pfeil-Stücke): `log-zus-summe`/`log-auf-summe` (zwei Glieder mit Plus, beim Zusammenfassen nur mit
  Faktor 1), sonst `log-zus-minus`/`log-auf-minus`, bei `werte` ein Wert aus `numberMistakes` (Reihenfolge `VALUE_MISTAKES`); Abstand der Enden
  mindestens `MIN_MISTAKE_GAP`. Tests `logs/ladder.test.ts`; Oberfläche und Ablauf in `.claude/rules/ui.md`.
