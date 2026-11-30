---
paths:
  - "src/engine/phys/**"
  - "src/engine/explain/physCards.ts"
  - "src/ui/phys/**"
  - "e2e/physik-reibung.spec.ts"
  - "docs/PLAN-M10.md"
  - "docs/PHYSIK.md"
---

# Notizen: Physik 1, Tätigkeit „Kräfte“, Baustein „Reibung“ (M10 Schritt 3c-2, Spur B)

Die anderen Bausteine der Kräfte in `physik-kraefte.md`, das Fach und der freie Modus in `physik.md`.

- Baustein „Reibung“ (3c-2, Id `reibung`, Fragen ab Nummer 1121 mit Hunderter = Stufe in `bank/reibung.ts`, eingebunden in `KRAEFTE_BANK`)
  `generators/reibung.ts`, zwei Rechenarten, beide frei, je Stufe Gewicht 0,5. Zeichen aus `phys/friction.ts` (`MU_H_TEX`, `MU_G_TEX`,
  `MU_R_TEX`, `FRR_TEX`, `FR_TEX`, `F_TEX` = $F$) und `slope.ts` (`FRH_TEX`, `FRG_TEX`, `FRH_MAX_TEX`, `FN_TEX`). Helfer wie in `ebene.ts`
  (`valueStep` mit Arten N/kN/…/`angle`/`mu`, `formulaStep`, `textStep`, `grenzStep`, `usable`, `attempt`, `levelRules`), dazu `givenForce`
  (gegebene Kraft auf zwei bzw. drei gültige Ziffern, ab 10 kN in kN), `ceilNice`, `massSlip(unit, value, inverse)` (inverse: Größen mit
  $m$ im Nenner wie $\mu$ oder $a$).
- Situationen: `FLATS` (10, waagerecht gezogen oder geschoben, `push` = Kraft von links, `gauge` = Kraftmesser für Messungen, `GAUGED`),
  `ROLLERS` (6, Rollreibung, `wagon` mit Masse des leeren Wagens und Satz der Ladung, `LOADED`), `SLIDERS` (6, Ausgleiten, `kmh` beim
  Skifahrer), `CARS` mit `ROADS` (ABS), `SLANTS` (8, `push` = schräg von oben gedrückt, `how(β)` mit dem Winkel, `PULLED`). `Noun` hat
  `indDat` („einem Rollwagen“). Stoff `<Situation>-<Name>`, ABS `abs-<Straße>-<Auto>`.
- Rechenart `reibungskraft` (`KRAFT_VARIANTS`, `KRAFT_RULES`, `KRAFT_LEVEL_RULES`): 1 `gleitenTask` bzw. `rollTask` (Form `rb:1:gleiten:gleit|roll`),
  `losreissenTask`, `messenTask` (haft/gleit, $F_1$ und $F_2$ im Text); 2 `zugkraftTask` (haftet/gleitet; Entscheidung immer zwei „Ja“, zwei
  „Nein“), `beschleunigenTask`, `ausgleitenTask` (s/t), `rollwagenTask`; 3 `ruckTask`, `diagrammTask` (haft/gleit/a; Messung als `task.graph`
  über `pullChart(pull, null)` mit `grid`, Werte $F_1 = k_1 d$, $F_2 = k_2 d$ auf dem Gitter), `absTask`. Rechenart `schraeg` (`SCHRAEG_…`): 1
  `slantNormalTask`, `slantFrictionTask`; 2 `slantAccelTask`, `slantLosTask` (Form `rb-s:2:los:<zieh|drueck>:<haftet|gleitet>`); 3
  `slantSteadyTask`, `slantAngleTask` (winkel/kraft, nur gezogen). Form `rb:<Stufe>:<Variante>[:…]` bzw. `rb-s:…` (dritter Teil = Untertyp der
  Lernkarten). Gezielt üben wählt Unterfälle nach dem Fehler (`onlyMoves`, `onlyRest`, `onlyA`).
- Fehler `phys-rb-…` (14) mit `course: KRAEFTE`, dazu aus `rollen` haft-gleit, gleit-statt-haft, haft-maximal, haft-gleich-last,
  haft-unbegrenzt, reibung-vergessen, reibung-plus, aus `zerlegen` sin-cos, ganze-kraft, bogenmass, dazu masse-gewicht, masse-nicht-kg,
  grenzfall, halb-vergessen, quadrat-vergessen, nicht-umgerechnet. Karten `phys-reibungsarten`, `phys-reibung-zugkraft`,
  `phys-reibung-bremsen`, `phys-reibung-schraeg`; Denkfehler `phys-mis-reibung-…` (21, ohne die alten `-gegen-fahrt` und `-seil` aus 3a-1).
- Bild „Reibungskraft gegen Zugkraft“ `phys/friction.ts`: Typen `PullSpec` (m, muH, muG, `roll` = nur Rollreibung in muH = muG, `beta` =
  Richtung der Kraft in Grad, negativ = von oben gedrückt, `push`, `kN`, `body`) und `ForcePull` (spec, F = Start, max, caption, `grid`) in
  `forces.ts`, `ForceFigure.pull`. `pullForces(spec, F)` (ruht/haftet/gleitet/steht/rollt, Haften bis $F\cos\beta \le \mu_\mathrm{H}\,F_\mathrm{N}$),
  `breakForce`, `pullFigure({ spec, F, stage, pullGiven, angleTex, motion: 'v' | 'brake', brake })` (Kiste 64 × 40, Wagen mit Rädern,
  $F_\mathrm{G}$ 64 Bildpunkte, andere im Verhältnis, mindestens `MIN_PULL_ARROW` = 16; gezogen rechts am Seil, gedrückt links oben mit
  Stange, der Pfeil endet knapp vor dem Körper; Seil, Stange und Name des Winkels sind Hindernisse für `placeLabels`; beim Bremsen v und a
  von einem Punkt aus nach beiden Seiten), `pullAt`, `pullView` (fester Ausschnitt über alle Kräfte), `pullResult`, `pullChart(pull, F)`
  (`GraphFigure`: Linie bis $F_\mathrm{RH,max}$ mit Namen, gestrichelter Sprung, hohler Punkt, Punkt und gestrichelte Linie zur Kraft $F$; an
  der x-Achse höchstens fünf vierstellige Zahlen), `pullReadout`. `SceneProp` `arc` (Winkelbogen mit Namen, `arcLabel`).
  `ui/phys/ForceFigure.tsx`: `PullingForceFigure` (`data-testid="force-pull"`, `data-state`, `data-force` in N; `pull-readout`, `pull-chart` mit
  `FunctionGraph`, Regler `pull-slider` „Zugkraft verändern“, Knöpfe „Zug langsam steigern“ und „Zurück auf $F = …$“), Bogen `data-prop="arc"`.
- Tests `phys/reibung.test.ts` (Angaben aus dem Text, bei der Messung aus den Punkten des Diagramms; eigene Formeln für Lösung, Zwischenschritte
  und jeden Fehlerwert des letzten Schritts; Entscheidung passt zu $\mu_\mathrm{H}\,F_\mathrm{N}$; Formeln mit dem Formel-Leser; Bild: Längen
  im Verhältnis, Regler haftet genau bis $\mu_\mathrm{H}\,F_\mathrm{N}$, Diagramm mit Sprung, Werte auf dem Gitter, fester Ausschnitt, Namen
  frei), Browser-Test `e2e/physik-reibung.spec.ts`. Antworten nicht zu oft die längste (`guessing.test.ts`): Gründe in Entscheidungen und
  Grenzfällen ähnlich lang halten.
