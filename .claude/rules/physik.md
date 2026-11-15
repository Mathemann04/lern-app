---
paths:
  - "src/engine/phys/**"
  - "src/engine/explain/physCards.ts"
  - "src/ui/phys/**"
  - "e2e/physik.spec.ts"
  - "docs/PLAN-M10.md"
  - "docs/PHYSIK.md"
---

# Notizen: Physik 1 (M10, Spur B)

Plan: docs/PLAN-M10.md, Inhalte in eigenen Worten: docs/PHYSIK.md. Fach `physik` („Physik 1“) in `ui/catalog.ts` mit
`activities: true`, `byArea: true` (Seite des Fachs nach Gebieten = Teilen der Vorlesung: Grundlagen, Kinematik, Dynamik,
Schwingungen; kommende Tätigkeiten blass mit „kommt noch“ über `CourseTile` mit `soonLabel`), `levelNames` wie Chemie
(drei Stufen; `ActivityScreen` zeigt dann „Wie schwer?“ mit den Namen statt der Zahlen). Tätigkeiten mit Vorsilbe `phys-`
(`isPhysCourse`, `isQuizCourse` für Chemie und Physik), Bausteine als `parts` mit `blockCombos` (`EINHEITEN_BLOCKS` in
`tasks/blocks.ts`, Gruppe `phys-einheiten`), Fehler `phys-…`, Denkfehler `phys-mis-…`.

- Engine wie Chemie, aber allgemein: `engine/quiz/topicEngine.ts` (Wissensfragen und Rechnungen, `calcShare`; Physik 0,75,
  Chemie 0,35) und `engine/quiz/calc.ts` (`Calc`, `CalcGenerator`, `tolerantWrongs`, `calcRegistry` mit Vorsilbe des
  Zufalls, `calcForm`). `phys/engine.ts`: `PHYS_CALCS`, `PHYS_TOPICS`, `physCourseEngine` (mit `exampleText` für das
  Beispiel auf der Seite der Tätigkeit), `physCardExample` (Rechnung einer Rechenart mit Untertyp `sub` für Lernkarten).
  Aufgabennummern wie Chemie (`quiz/numbers.ts`), keine Bausteine in der Nummer.
- Einheiten `phys/units.ts`: Baustein (`Atom`) mit exaktem Faktor zur SI-Einheit `Factor` = Bruch · π^k (eine Umdrehung
  2π rad) und Dimension (sieben Basisgrößen und der Winkel als eigene Größe); Vorsätze `PREFIXES` (T bis p), `atomOf`
  zerlegt „km“, „µs“, „hL“; Einheit = Liste von Bausteinen mit Hochzahl, Kurzschreibweise `unit('km/h^2')`,
  `unitLatex` (`\mathrm{kg{\cdot}m^2/s^3}`, µ als `\mu ` in `\mathrm`), `convertValue` (π genähert erst beim Wert).
- Umrechnungskette `phys/chain.ts`: Gleichheit `equality(a, b)` („1 km = 1000 m“, auch mit Hochzahlen wie 1 m³ = 1000 L),
  `prefixEquality` („1 µs = 10⁻⁶ s“), `cancelling` dreht sie so, dass der Baustein wegfällt (Potenz aus seiner Hochzahl),
  `buildChain` mit Lücken (`gap`), `cancelled` (Bausteine, die sich kürzen), `resultTex` nur im Ergebnis-Schritt,
  `done` = schon gekürzt. Bild `ui/phys/UnitChain.tsx` (Brüche als CSS mit KaTeX je Zahl und Baustein, Lücke gestrichelt,
  „Einheiten kürzen“ streicht schräg in `--vec-b`, `data-struck`, bei „Bewegung reduzieren“ ohne Bewegung); im
  Lernbildschirm über `GuidedStep.chain`, auf Lernkarten im fertigen Zustand.
- Baustein „Einheiten umrechnen“ `phys/generators/umrechnen.ts`: `CONVERSIONS` (Umrechnung, Stufen, Gleichheiten mit dem
  wegzukürzenden Baustein, Situationen mit `@` für die Größe und Werten), `WRONG_NUMBERS` (typische falsche Zahl je
  Gleichheit: 1 h = 60 s, 1 h = 100 min, 1 km = 100 m, 1 U = 1 rad oder 360 rad, 1 m³ = 10⁶ L …). Grundlagen und Vertiefung
  eine Lücke (bei zwei Faktoren eher die mit Potenz, 2π oder alter Einheit), Klausurniveau alle; kürzen beide Faktoren eine
  Einheit des Startwerts, ist die Reihenfolge frei (Form „r“/„v“). Form `umrechnen:<id>:<Stufe>:<Reihenfolge>:<Lücken>`,
  Stoff `<id>-<Situation>`.
- Baustein „Vorsätze und Zehnerpotenzen“ `phys/generators/vorsaetze.ts`: `ITEMS` (Größe mit Vorsatz in einer Situation,
  Ziel beim Wechsel `to`), `NEIGHBORS`, `CASE_SWAP` (M und m); Rechenarten `vorsatz-potenz` (Kette zur Einheit ohne
  Vorsatz), `vorsatz-ablesen` (Zehnerpotenz → Vorsatz, ein Schritt), `vorsatz-wechsel` (über die Einheit ohne Vorsatz),
  `vorsatz-formel` (Klausurniveau: `FORMULAS` P = W/t, E = P·t, W = F·s, f = 1/T, F = m·a; einsetzen mit
  Zehnerpotenzen, in SI ausrechnen, passender Vorsatz; Gramm zählt drei Zehnerpotenzen zum Kilogramm). Eine falsche
  Antwort mit anderem Vorsatz ist immer eine andere Größe (gleiche Zahl), nie dieselbe Größe anders geschrieben.
- Fehler `phys/errorRules.ts` (`course` je Tätigkeit, in `errorCatalog.ts` unter `phys-einheiten`), Fragen
  `phys/bank/einheiten.ts` (Nummern Stufe · 100 + n, Umrechnen ab 1, Vorsätze ab 21), Denkfehler
  `phys/misconceptions/einheiten.ts` und `einheitenWhy.ts` (die Erklärung verrät nie die Antwort einer Frage, in der der
  Denkfehler vorkommt; sonst eigene `why` an der Antwort). Lernkarten `explain/physCards.ts`, Ordner je Tätigkeit
  (`phys-einheiten`), Beispiele `{ phys: { course, kind, level, seed, sub } }`, gezeigt von `CardBody.tsx` mit Kette.
- Tests: `phys/einheiten.test.ts` (Gegenrechnung mit eigener Tabelle der Faktoren, Ketten kürzen sich, Katalogbeispiele,
  Schritte und Texte, jede Regel kommt vor und steht auf einer Karte, Abwechslung je Baustein und Stufe: mindestens 65
  Formen unter 200, keine über 5 %), `phys/guessing.test.ts` (Ratefallen wie Chemie), Browser-Test `e2e/physik.spec.ts`.
