---
paths:
  - "src/engine/phys/**"
  - "src/engine/explain/physCards.ts"
  - "src/ui/phys/**"
  - "src/ui/draw/FunctionGraph.tsx"
  - "e2e/physik-diagramme.spec.ts"
  - "docs/PLAN-M10.md"
  - "docs/PHYSIK.md"
---

# Notizen: Physik 1, Tätigkeit „Diagramme“ (M10 Schritt 4, Spur B)

Das Fach, die allgemeine Engine und der freie Modus in `physik.md`, die Bewegungen (Formeln, `MotionFigure`) in `physik-bewegung.md`.

- Tätigkeit „Diagramme“ (4a-1, Id `phys-diagramme`, Ton `sky`, Bild `diagram`, Gebiet Kinematik, `free: true`, `focus: true`; `DIAGRAMME_BLOCKS`
  und `DIAGRAMME_PLAYABLE_COMBOS` in `tasks/blocks.ts`, Gruppe `phys-diagramme`; Stufen `diagrammeLevels` in `ui/catalog.ts`). Baustein
  „Steigung und Fläche“ (Id `steigung-flaeche`); 4a-2 „Sekante und Tangente“ und 4b kommen als weitere Bausteine dazu. Fragen
  `bank/diagramme.ts` (`DIAGRAMME_BANK`, Ids `ph-d-…`, Nummern Stufe · 100 + 1 bis 4), Denkfehler `misconceptions/diagramme.ts` (17,
  `phys-mis-dia-…`) und `diagrammeWhy.ts`, Fehler `phys-dia-…` (15) mit `course: 'phys-diagramme'` in `errorRules.ts`, Karten
  `phys-dia-steigung`, `phys-dia-flaeche`, `phys-dia-verschiebung-weg`, `phys-dia-weiter` (`physCards.ts`, Ordner `phys-diagramme` in
  `cards.ts`), Fehlerstatistik in `errorCatalog.ts`. In `phys/engine.ts`: `GENERATORS['phys-diagramme']` und ein Eintrag in `BANKS`.
- Diagramm-Daten `phys/diagram.ts`: `Diagram` (Art `x`/`v`/`a`, Stücke `DiaSegment` t0, t1, y0, y1 lückenlos in der Zeit, bei a(t) mit Sprüngen;
  Einheiten der Achsen `tUnit`/`yUnit` in Kurzschreibweise, Gitter `tStep`/`yStep`, `slopeUnit`/`slopeFactor` und `areaUnit`/`areaFactor` zum
  Umrechnen in die Einheit der Antwort). Namen `Y_NAME`, `SLOPE_NAME`, `AREA_NAME`, `DIA_TEX` („$x$-$t$-Diagramm“). Rechnen: `segmentIndexAt`,
  `diaValue`, `segSlope`, `diaArea(d, a, b)` (mit Vorzeichen), `diaPath` (Summe der Beträge, Stücke an Nullstellen geteilt), `zeroCrossings`,
  `cornersOf`. `diaChart(d, extra)` macht das `GraphFigure` (Achsennamen „$v$ in m/s“, feste Gitterzahlen `ticks`, Ausschnitt mit Rand; die
  Kurve hat Farbe `a`, nicht gestrichelt, die Tests lesen die Stücke daraus). `GraphFigure.areas` (`GraphArea`: Vieleck, Farbe) ist neu in
  `analysis/graph.ts`; `FunctionGraph.tsx` füllt sie blass (0,22) unter allen Linien, `polygon[data-area]` (im Browser-Test mit `polygon`, weil
  die Anzeige auch `data-area` trägt).
- Bild „Diagramm zum Verschieben“: `DiagramFigure` (diagram, `mode` slope/area, Regler `from`/`to`, Start `at` = Ergebnis der Aufgabe, `start`
  = x₀ bzw. v₀ für „x = x₀ + Δx“, `caption`) als `task.resultDiagram` (`guided/types.ts`). `diagramAt(fig, t)` gibt `DiagramState` (fertiges
  `graph`, Anzeige `lines`, Satz `words`, `section` ab 1, `slope`, `area`, `path`): bei slope Punkt und Steigungsdreieck des Stücks unter dem
  Regler (gestrichelt, Δt und Δx/Δv als Namen), bei area Fläche von `from` bis t, je Teil mit gleichem Vorzeichen ein Vieleck (über der Achse
  `a` blau, darunter `r` violett; Stücke ohne Breite fallen weg). `ui/phys/DiagramFigure.tsx`: `data-testid="diagram-figure"` mit `data-mode`,
  `data-kind`, `data-t`, `data-section`, `data-filling`; Anzeige `diagram-readout` (`data-area` bzw. `data-slope`), Knopf „Fläche füllen“/„Anhalten“
  (nur bei area, 2,5 s von `from` bis `at`, mit „Bewegung reduzieren“ sofort), Regler `diagram-slider` „Zeit verschieben“ (0 bis 1000,
  `aria-valuetext` „3,5 s“, `relative z-10` über dem Satz). Gezeigt beim Ergebnis (`TaskScreen.tsx`), frei nach „Richtig!“ und am Ende des
  Lösungswegs (`FreeTaskScreen.tsx`), auf Lernkarten (`CardBody.tsx`). Ein neues Bild beginnt wieder bei `at` (Zustand `shownFor`, ohne Effekt).
- Generator `generators/diagramme.ts`, zwei Rechenarten, beide frei, je Stufe Gewicht 0,5. Körper `MOVERS` (18, `Noun` mit `gen`, `verb`; je Körper
  passende Diagramme `xt` (`XtSpec`: Maßstab `scale` m-s/km-min/km-h, Gitter, Bereich von $v$, `back` = darf zurück, `pool` = Becken, nicht
  in Abschnitten mit Rückweg und nicht bei „weiter“), `vt` (Liste, Maßstab ms-s/kmh-s), `at`, `um` (Umkehr, `plateau`)). Diagramme
  aus Kästchen: `polyline(grid, y0, [[Dauer, Änderung] …])`, `stairs` für a(t); `shapeOf` (Vorzeichen der Steigungen bzw. Werte) geht in die Form.
  Helfer `numStep` (Zahl mit Vorzeichen in der Einheit der Antwort; falsche Werte mindestens 6 % neben der Lösung, 3 % untereinander, Verhältnis
  zur Lösung zwischen 0,01 und 100, nie 0; der geübte Fehler zuerst; `kept` für Folgefehler), `formulaStep`, `textStep` (Steigungsdreieck,
  Teilflächen, Ansatz: falsche mit dem Wert, der aus ihnen folgt), `attempt` (150 Versuche). Abgelesene Werte genau (`n`, `g`), gerechnete drei
  gültige Ziffern (`q`); `nice` = Steigung bzw. Fläche genau mit drei Ziffern darstellbar.
- Rechenart `steigung` (`ST_VARIANTS`, `ST_RULES`, `ST_LEVEL_RULES`): 1 `xtTask`, `vtTask` (Formel, ablesen, einsetzen); 2 `abschnittTask(x|v)`
  (`threePieces`: Streckenzug aus drei Stücken, ein Abschnitt gefragt; x-t in km und min → km/h, v-t in km/h und s → m/s²; bei Fokus
  `vorzeichen` nur Körper mit `back` ohne `pool`); 3 `weiterXTask` (fährt gleichförmig weiter: wann erreicht er einen Ort; Form mit `first` =
  schneller/langsamer/steht), `weiterVTask` (bremst gleichmäßig weiter: wann steht er). Rechenart `flaeche` (`FL_VARIANTS`, `FL_RULES`): 1
  `dreieckTask`, `rechteckTask`, `atTask` (Δv); 2 `gesamtTask(mean)` (`tripShape`, `areaWays` = Teilflächen richtig, ½ vergessen, Zeitpunkte statt
  Zeitspannen, alles als Rechteck; `mean` = danach $\bar v$), `atVTask` (Endgeschwindigkeit, Karten Fläche und Verschiebung/Weg); 3 `umkehrTask`
  (Verschiebung, Weg oder Ort; Fokus `weg-verrechnet` bzw. `startwert` wählt die Frage), `wannTask`. Form `st:<Stufe>:<Variante>:…` bzw.
  `fl:<Stufe>:<Variante>:…` (Browser-Tests suchen Aufgaben über den Anfang der Form). Bei „über das Diagramm hinaus“ liegt die Lösung außerhalb
  des gezeigten Ausschnitts; erst `resultDiagram` verlängert das Diagramm.
- Tests `phys/diagramme.test.ts` (Stücke aus `task.graph`, Einheiten aus den Achsennamen, Angaben aus der Notiz; eigene Rechnung in SI je
  Variante, eigene Formel für jeden Fehlerwert des letzten Schritts; falsche Werte endlich, ≥ 5,5 % neben der Lösung, Verhältnis ≤ 100,
  verschieden; Steigungsdreieck und Teilflächen passen zum Diagramm; Bild: keine Flächen in der Aufgabe, Lösung über das Diagramm hinaus
  außerhalb, Dreieck = Steigung, Schnürsenkelformel der Vielecke = Fläche, Ausschnitt, Anzeige bei `at` = Antwort; Fehler auf Karten und im
  Katalog, Texte, Rückfragen ohne Antwort, Fokus, frei, Abwechslung, Fragen). Browser-Test `e2e/physik-diagramme.spec.ts` (Regler mit `fill`,
  „Fläche füllen“ bis `data-filling` false, je Rechenart alle Formen, frei mit typischem Fehler, Lernkarten). Laufzeit des Unit-Tests etwa 55 s.
