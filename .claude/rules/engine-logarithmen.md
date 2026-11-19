---
paths:
  - "src/engine/logs/**"
  - "src/engine/tasks/term*"
  - "src/engine/explain/logCards.ts"
---

# Notizen: Mathe-Engine – Logarithmengesetze (M13 Schritt 5c-3a)

Plan: docs/PLAN-M13.md, „Logarithmengesetze: so gebaut“; Entscheidungen in docs/ENTSCHEIDUNGEN.md (19.11.2026). Basiswechsel und
„aus zwei Werten abschätzen“ kommen mit 5c-3b, das Bild mit 5c-3c.

- Baustein `logarithmengesetze` (Code 84, Gruppe `tu-gesetze`) der Tätigkeit „Terme umformen“ (Kurs `brueche`), eigene Engine wie
  Potenz- und Wurzelgesetze: `ui/courseEngines.ts` (`isLogRef`), `tasks/termCombos.ts` (`OWN_ENGINE_BLOCKS`), `tasks/termPick.ts`,
  gezielt üben in `ui/practice.ts` (Fehler `log-…` → `findLogTaskWithError`), Fehler in `errorCatalog.ts` bei `brueche`.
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
- `logs/errorRules.ts`: 39 Fehler `log-…` mit Schritt (Test). Karten `explain/logCards.ts` (Beispiele `{ logs: { level, family, seed } }`,
  `isLogExample`, `CardBody.tsx` als `TaskLines`), Karte je Schritt `LOG_STEP_CARDS` (log-zahl, log-produkt, log-potenz, log-klammer,
  log-umkehr). Tests `logs/logs.test.ts`, Browser-Test `e2e/logs.spec.ts`. `logEngine.ts` merkt sich die zuletzt gebauten Aufgaben
  (`BUILT`), weil Stufe 5 bis zu 0,15 s je Aufgabe braucht.
