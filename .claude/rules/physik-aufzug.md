---
paths:
  - "src/engine/phys/**"
  - "src/engine/explain/physCards.ts"
  - "src/ui/phys/**"
  - "e2e/physik-aufzug.spec.ts"
  - "docs/PLAN-M10.md"
  - "docs/PHYSIK.md"
---

# Notizen: Physik 1, Tätigkeit „Kräfte“, Baustein „Aufzug und Trägheitskräfte“ (M10 Schritt 3d-1, Spur B)

Die anderen Bausteine der Kräfte in `physik-kraefte.md` und `physik-reibung.md`, das Fach und der freie Modus in `physik.md`.

- Baustein „Aufzug und Trägheitskräfte“ (3d-1, Id `aufzug`, Fragen ab Nummer 1131 mit Hunderter = Stufe in `bank/aufzug.ts`, eingebunden in
  `KRAEFTE_BANK`) `generators/aufzug.ts`, zwei Rechenarten, beide frei, je Stufe Gewicht 0,5. Helfer wie in `reibung.ts` (`valueStep` mit Arten
  N/kN/…/kg/`angle`/`factor` = Vielfaches ohne Einheit, `formulaStep`, `textStep`, `grenzStep`, `usable`, `attempt`, `levelRules`, `massSlip`,
  `givenForce`); dazu `dirStep` („Wohin zeigt die Beschleunigung?“: Gegenrichtung beim Bremsen `phys-af-fahrtrichtung`, beim Anfahren
  `phys-af-a-wie-traegheit`, „$a = 0$“ `phys-af-keine-beschleunigung`) und `liftFormula` ($m\,(g \pm a)$; Vorzeichen falsch beim Bremsen als
  `-fahrtrichtung`, sonst `-vorzeichen`; `-a-vergessen`, `-g-vergessen`, `extra` für die Kabinenmasse). Fall `Case` an-auf/brems-auf/an-ab/
  brems-ab, Beschleunigung nach oben bei an-auf und brems-ab (`aUpOf`); im Text immer der Betrag $a$.
- Situationen: `RIDERS` (7 Personen), `LIFTS` (8 Gebäude im Genitiv, Personenaufzüge höchstens 1,5 m/s², `fahrtTask` lässt bis 1,6 zu;
  `kmh` = schnelle Aufzüge, dann längere Wege und Zeiten), `LOADS` (Kabinen am Seil, t oder kg, `pron` „Sie“/„Er“/„Es“), `INSPECTORS`,
  `LIFTERS` (Last am Seil, `FMAX_TEX`, Bild-Szene `last`), `VEHICLES` (Insassen `Occupant`, Gegenstände in g, `hold` = was beim Bremsen hält:
  Haltestange, Gurt, Bügel; `holderOf` gibt bei Gegenständen die Lehnen, beim Anfahren die Rückenlehne), `PENDS` (Lote mit `cord` =
  Faden/Kabel/Riemen/Schnur mit Fällen `nom`, `dat`, `gen`, `slanted`, `indDat`, `in`; `at`; `an`/`brems` als Haupt- und Nebensatz;
  `hangText` mit der Masse), `CARGOS` (mit `gen` „eines Lkw“ und `floor` „der Ladefläche“ für Sätze). Wo die Bausteine Sätze bilden, mit
  einem Skript einige Aufgaben ausgeben und lesen (die unabhängige Prüfung fand dort Fürwörter, Satzstellung und unpassende Teile).
  `Noun` mit `poss` („ihrer“/„seiner“). Stoff `<Situation>-<Index>`. Fangvorrichtung höchstens $g$.
- Rechenart `aufzug` (`LIFT_VARIANTS`, `LIFT_RULES`, `LIFT_LEVEL_RULES`): 1 `normalTask`, `anzeigeTask` ($m_\mathrm{A}$, `MA_TEX`), `seilTask`
  (Form `af:1:<Variante>:<Fall>`); 2 `beschleunigungTask` (Anzeige auf 0,1 kg, $a$ aus der gerundeten Anzeige), `fahrtTask` (an: $v/t$ mit
  `bew-mal-statt-geteilt`, `bew-halb-vergessen` = $2v/t$; brems: $v^2/(2s)$; `:kmh`; Fehler der Beschleunigung weitergerechnet); 3
  `gegengewichtTask` (Kabine steigt oder sinkt, Form `…:auf|ab`), `maxTask` (heben/senken, $a \le 3{,}3$ wegen des Bilds), `notbremseTask`
  (Fangvorrichtung, Ergebnis $n$). Rechenart `traegheit` (`INERT_…`): 1 `kraftTask` (eigene Rückfrage statt des allgemeinen Texts von
  `phys-kb-mal-geteilt`, der $F = m\,a$ nennt), `beschlTask`; 2 `lotTask` (winkel/beschl, Bogenmaß als Fehler), `ladungTask`
  (amax/rutscht/haftet; Entscheidung wie in der Reibung: zwei „Ja“, zwei „Nein“, haftet zwischen 108 % von $\mu_\mathrm{G}\,g$ und 90 % von
  $\mu_\mathrm{H}\,g$, rutscht ab 112 %); 3 `bremswegTask`, `lotseilTask`. Form `tr:<Stufe>:<Variante>[:…]`; dritter Teil = Untertyp der
  Lernkarten. Grenzfälle in Antworten ähnlich lang halten (`guessing.test.ts`, Klausurniveau war einmal bei 41 %).
- Fehler `phys-af-…` (16) mit `course: KRAEFTE`, dazu aus Einheiten/Bewegungen (`bew-…`), „Kraft und Beschleunigung“ (`kb-…`), „Seile und
  Rollen“ (`rol-…`), „Reibung“ (`rb-…`) und „Zerlegen“ (`zer-sin-cos`, `zer-bogenmass`, `zer-betraege-addiert`). Karten `phys-aufzug`,
  `phys-aufzug-seil`, `phys-traegheitskraft`, `phys-traegheit-lot`; Denkfehler `phys-mis-aufzug-…`, `-traegheit-…`, `-lot-…`,
  `-ladung-masse`, `-gegengewicht-traegheit` (12), dazu `phys-mis-fahrtrichtung`, `-traegheitskraft-echt`, `-inertialsystem-ruht`,
  `-normal-gleich-gewicht`, `-bewegung-braucht-kraft` aus 3a-1.
- Bild „Aufzug und Trägheitskraft“ `phys/inertia.ts`: Typen `AccelScene` (person, kabine, lot, kiste, fahrgast, last = Last am Seil ohne
  Schacht; `isVertical` für Aufzug und Last; Knöpfe `frameNames`: „Im Aufzug“, „Mitbewegt“, „Im Wagen“, sonst „Im Fahrzeug“; die
  Bildunterschrift nennt „Fahrt abspielen“ nur mit `ride`, ein Test prüft das), `AccelSpec` (m, `travel`
  auf/ab/stand, muH/muG, `counterTex`/`cabinTex` für die Namen der Massen, `thing` = Kiste statt Person, `kN`) und `ForceAccel` (a der
  Aufgabe, min, max, caption, `ride` = Betrag für „Fahrt abspielen“) in `forces.ts`, `ForceFigure.accel`. `ForceArrow.inertial` =
  Trägheitskraft, gestrichelt. `SceneProp` `person` (Strichfigur, `foot`, `h`, `personBody` für die Namen). `accelForces(spec, a)` (Normal-,
  Seil- bzw. Fadenkraft, $m|a|$, Reibung, Ausschlag, Anzeige, relative Beschleunigung, Zustand), `accelFigure({ spec, a, stage, frame, tall,
  yc })` (Aufzug: Schacht mit Wänden, Seil über zwei Rollen `PR` zum Gegengewicht, Kabine 124 × 120, Person bei `PX`, Waage, Anzeige als
  `text` nur beim Ergebnis; über der Kabine 124 Bildpunkte bei der Kabine, sonst 70; `tall` = hoher Schacht mit `TRAVEL` 90 für die Fahrt;
  Lot: Kugel 70 Bildpunkte unter der Aufhängung, in den Schritten senkrecht; Kiste auf der Ladefläche mit Fahrerhaus rechts;
  $F_\mathrm{G}$ 60 bzw. 56 Bildpunkte, andere im Verhältnis, mindestens `MIN_ACCEL_ARROW` = 14), `accelAt`, `accelView` (fester Ausschnitt
  über Beschleunigungen, beide Sichten und die Fahrt), `accelResult`, `frameNames`, `rideState(accel, share)` (anfahren 2 s, gleichförmig
  1,6 s, bremsen 2 s, `RIDE_MS` 5600; Weg im Bild `TRAVEL`), `accelReadout` (Zeilen, Zustand, Satz). `ui/phys/ForceFigure.tsx`:
  `AcceleratingForceFigure` (`data-testid="force-accel"`, `data-state`, `data-frame` aussen/innen, `data-accel`, `data-riding`; Knöpfe der
  Sicht mit `aria-pressed` und `data-frame-button`, Anzeige `accel-readout` mit `ride-phase` während der Fahrt, Regler `accel-slider`
  „Beschleunigung verändern“, „Fahrt abspielen“, „Zurück auf $a = …$“), Strichfigur `data-person`.
- Tests `phys/aufzug.test.ts` (Angaben aus dem Text, eigene Formeln für Lösung, Zwischenschritte und jeden Fehlerwert des letzten Schritts;
  Richtung und Entscheidung passen zum Fall; Bild: in den Schritten nur $F_\mathrm{G}$, von außen Summe der Pfeile $= m\,a$ im Maßstab, im
  beschleunigten System $0$, Trägheitskraft gegen $a$, Lot unter $\tan\varphi = a/g$ gegen die Beschleunigung, Kiste haftet genau bis
  $\mu_\mathrm{H}\,g$, fester Ausschnitt auch während der Fahrt, Namen frei, Fahrt beginnt und endet in Ruhe), Browser-Test
  `e2e/physik-aufzug.spec.ts` (Regler mit `fill`, Fahrt bis `data-riding` none, „Bewegung reduzieren“).
