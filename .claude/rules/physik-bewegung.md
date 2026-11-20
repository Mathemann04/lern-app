---
paths:
  - "src/engine/phys/**"
  - "src/engine/explain/physCards.ts"
  - "src/ui/phys/**"
  - "e2e/physik.spec.ts"
  - "e2e/physik-*.spec.ts"
  - "docs/PLAN-M10.md"
  - "docs/PHYSIK.md"
---

# Notizen: Physik 1, Tätigkeit „Bewegungen“ (M10 Schritt 2, Spur B)

Ausgelagert aus `physik.md` (20.11.2026, Größengrenze); dort stehen das Fach, die allgemeine Engine, der freie Modus und „Einheiten und Messwerte“.

- Tätigkeit „Bewegungen“ (2a-1, Id `phys-bewegung`, blau, Gruppe `phys-bewegung`, `BEWEGUNG_BLOCKS` in `tasks/blocks.ts`; 2a-2 und 2a-3
  bringen „Beschleunigen und Bremsen“ und „Fall und senkrechter Wurf“): eigene Fragensammlung `bank/bewegung.ts` (Nummern Stufe · 100 + n
  ab 101), Denkfehler `misconceptions/bewegung.ts` und `bewegungWhy.ts`, Fehler `phys-bew-…` mit `course: BEWEGUNG`, Karten `phys-…` mit
  `topic: BEWEGUNG` in `explain/physCards.ts`, Ordner `phys-bewegung` in `cards.ts`, Fehlerstatistik in `errorCatalog.ts` (dazu
  `phys-zeit-dezimal` und `phys-vorsatz-falsch` aus „Einheiten und Messwerte“). Tests je Tätigkeit: `einheiten.test.ts` prüft Fehler und
  Denkfehler nur noch von `phys-einheiten`, `bewegung.test.ts` die der Bewegungen.
- Bewegungen `phys/motion.ts`: Bewegung als Stücke `MotionPiece` (t0, t1, x0, v0, a), `chainPieces`, `positionAt`, `velocityAt`,
  `displacementOf`, `pathOf`; Zahlen `valueLatex` (drei gültige Ziffern mit Nullen am Ende), `givenLatex`, `qtyLatex`, `clockText`. Bild
  „Bewegung abspielen“ `MotionFigure` (Einheiten des Bilds `xUnit`/`tUnit`/`vUnit` mit `vFactor`, `clock` für Uhrzeiten, `marks`, `secant`
  für die Gerade vom Start zum Ende) als `task.resultMotion`, gezeichnet von `ui/phys/MotionFigure.tsx` (`data-testid="motion-figure"`
  mit `data-state` start/run/pause/done, `motion-track`, `motion-readout`, `motion-xt`, `motion-vt`, `motion-slider`; Knöpfe „Abspielen“,
  „Auf Anfang“, Regler „Zeit verschieben“; ohne Abspielen das Ende) im Ergebnis, frei nach „Richtig!“ und im Lösungsweg, auf Lernkarten.
- Baustein „Gleichförmige Bewegung“ (2a-1, Id `gleichfoermig`) `generators/gleichfoermig.ts`: `MOVERS` (18 Situationen, Art `kmh`/`ms`/`mms`,
  `pause` als Satz mit @ und #, `back` für Hin und zurück, `basicOnly`), `ROUTES` (9 Fahrten mit Kilometern). Rechenart `gleichfoermig`:
  Stufe 1 `plainBasic` (Formel, einsetzen), 2 `plainDeeper` (Formel, umstellen, in SI einsetzen über `givenOf` mit den Umrechnungsfehlern),
  3 `routeTask` (Varianten ort/zeit/geschwindigkeit; Achse zu größeren Kilometern im Text, Zeitspannen aus `SPANS`, Orte mit Toleranz
  1 % der gefahrenen Strecke). Rechenart `mittlere-geschwindigkeit`: `meanBasic`, `meanDeeper` (Pause über `drawPause`: km/h in Minuten
  mit Falle Zehnersystem, m/s in Sekunden), `meanBack` (Gesamtzeit, Verschiebung, $\bar v$, Tempo), `meanRest`. Antworten mit Zahlen über
  `valueChoices` (6 % zur Lösung, 3 % untereinander, `scale` für Orte, `positive` für Zeiten). Erst Situation, dann Zahlen (`retry`), sonst
  überwiegen Situationen mit oft passenden Zahlen. Gezielt üben: `GLEICH_LEVEL_RULES`, `MITTEL_LEVEL_RULES`, `MEAN_FOCUS_VARIANT`.
  Aufgabentext endet mit der Frage (`exampleText` nimmt dann nur ihn). Tests `phys/bewegung.test.ts` (Werte aus dem Text gelesen und mit
  eigener Tabelle in SI nachgerechnet, Fehlerwerte des letzten Schritts, Formeln, Bild passt, frei, gezielt, Abwechslung), Browser-Test
  `e2e/physik-bewegung.spec.ts`.
- Baustein „Beschleunigen und Bremsen“ (2a-2, Id `beschleunigt`) `generators/beschleunigt.ts`: Größen `Sym` v0, v, a, t, s in SI (`Q5`, beim
  Bremsen a < 0), `complete` rechnet aus drei Größen die übrigen; `ACCELERATORS` (19 Situationen: `start` als Satzteil mit „aus dem Stand“,
  `speeds` in km/h oder m/s, `accels`, `brakes` als Beträge, `mass` als ablenkende Angabe, `driver` für den Anhalteweg, `km` für lange
  Bremswege, `road` für nasse Straße). Grundformeln `BASE` je fehlender Größe, `SOLVED[fehlend][gesucht]` mit `right` und `alts` (typische
  Fehler als Formel mit Wert; `isolated` = schon aufgelöst), `REST` für die Grundlagen aus dem Stand (zwölf Arten). Rechenart `beschleunigt`:
  Stufe 1 `restTask`, 2 `deeperTask` (`COMBOS`), 3 `chainTask` (`CHAINS`: erst x mit der Formel ohne y, dann y mit `SOLVED[my][y]`; Fehler der
  ersten Größe mit ihren Werten `vals` weitergerechnet) oder `stopTask` (Anhalteweg, etwa 30 %). Schritte `standStep` (nur bei „aus dem
  Stand“/„bis zum Stillstand“), `axisStep` (nur beim Bremsen), `formulaStep`, `rearrangeStep`, Einsetzen mit `insertWrongs` (nicht
  umgerechnet, Umrechnungsfehler für alle Angaben einer Einheit zugleich, Bremsen mit a > 0, falsch umgestellt); falsche Formeln, die mit den
  Werten der Aufgabe auf 1 % dasselbe ergeben, fallen weg (`alike`), jeder Schritt braucht drei Antworten. Text `accelText` (Masse zuletzt
  vor der Frage), Frage `askOf`. Rechenart `bremsweg-faktor`: `FACTOR_KINDS` (Abhängigkeit als Hochzahlen, falsche mit `faktor-linear`,
  `-quadrat`, `-kehrwert`), Schritte „Wie hängt es ab?“ (nur Proportionalitäten, die Formel steht in der Frage), Stufe 3 „Faktor“, Ergebnis;
  Rechenweg mit Brüchen der angegebenen Zahlen; nasse Straße nur als Anteil in Prozent `WET_SHARES` (keine zweite Verzögerung neben dem gerundeten alten Wert). Falsche Zahlen beim Einsetzen nur aus falschen Formeln, die zur Wahl standen (`shownAlts`). Bild: `accelFigure` mit `aUnit`/`aFactor` (`MotionFigure` zeichnet dann den Pfeil
  `data-arrow="a"` mit `data-direction` mit/gegen, `--vec-b`, und $a$ in der Anzeige; ohne `aUnit` wie in 2a-1). Fragen 121–124, 221–223,
  321–323 (Teil `beschleunigt`), Karten `phys-beschleunigt`, `phys-bremsen`, `phys-bremsweg-faktor`. Tests `phys/beschleunigt.test.ts`
  (Angaben aus dem Text gelesen, eigene Formeln; Formeln zum Auswählen mit `parseLatexEquation` eingelesen und ausgewertet), `bewegung.test.ts`
  prüft nur noch `gleichfoermig`; Browser-Test `e2e/physik-beschleunigt.spec.ts`.
  Seit 2a-3 auf Klausurniveau auch `timeTask` (Form `beschleunigt:3:zeit:<an|brems>`, Untertyp `<Fahrzeug>:<an|brems>:zeit`): $s = v_0\,t +
  \frac{1}{2}\,a\,t^2$ als quadratische Gleichung, beim Bremsen die kleinere Lösung (`phys-bew-zweite-loesung`), beim Beschleunigen die positive
  (`phys-quad-negative-zeit`); `TIME_ONLY` für gezieltes Üben. In `chainTask` werden Fehler der ersten Größe nur weitergerechnet, wenn sie dort
  als Antwort standen.
- Baustein „Freier Fall und senkrechter Wurf“ (2a-3, Id `fall`) `generators/fall.ts`, Rechenart `fall`: `FALLERS` (17 Situationen: `drop` =
  Fall aus der Ruhe mit Höhen und Boden `BODEN`/`WASSER`, `up` = Wurf nach oben mit Prädikat `@` für „mit v₀“, `origin` Abwurfstelle/
  Abschussstelle/Düse, `kmh` für Pfeil und Leuchtkugel; `high` = Wurf von einer Höhe mit `down`, ob auch nach unten; `mass` ablenkend), `G` =
  9,81. Stufe 1 `BASIC` (elf Arten, Größen `h`, `t`, `v` bzw. `v0`, `ts`, `hs`, `tf`, Formel schon aufgelöst; Form `fall:1:<gegeben>-<gesucht>`).
  Stufe 2 `DEEP` (neun Arten mit Achse $z$ nach oben: Grundformeln `BASE_Z` je fehlender Größe, `BASE_PLUS` als Fehler `phys-fall-plus-g`;
  `axisStep` = eine Zeile mit allen Werten, jede falsche ändert genau einen; `topStep` „Höchster Punkt“; Umstellen mit Vorzeichen der Wurzel;
  Form `fall:2:<Art>[:kmh][:m]`). Stufe 3 `highTask` (`zeit`, `aufprall`, `gipfel`, `marke` je `auf`/`ab`; Nullpunkt am Boden, `z0 = h`;
  `ansatzStep` mit Zahlen ohne Einheiten, `rootsStep` aus `generators/quadratic.ts` mit `QUAD_SLIPS` `phys-quad-nenner` und `phys-quad-minus-b`,
  dann „Sinnvolle Lösung“ mit weitergerechneten Fehlern) und `twoTimesTask` (`zwei:hinauf`/`zwei:zurueck`, zwei positive Lösungen). Angezeigte
  Höhen mit bis zu drei Nachkommastellen, nie unter $0{,}2\,\mathrm{m}$. Gezielt üben: `FALL_LEVEL_RULES`, `firstOf` probiert die Arten
  durch, bis der Fehler dasteht. Bild: `MotionFigure` mit `vertical`, `xName: 'z'`, `ground`, `platform`, Körper `ball`
  (`ui/phys/MotionFigure.tsx`: Achse mit Pfeil nach oben, Marken links mit gestrichelten Hilfslinien, Turm, Boden schraffiert, Pfeile für $v$
  und $a$ mittig auf Höhe des Körpers, `data-orientation="vertical"`, `data-pointing` up/down, `data-ground`, `data-platform`). Fragen 141–144,
  241–244, 341–343 (dazu 324 im Teil `beschleunigt`), Karten `phys-freier-fall`, `phys-senkrechter-wurf`, `phys-zeit-quadratisch`. Tests
  `phys/fall.test.ts` (Angaben aus dem Text gelesen, eigene Formeln, jeder Fehlerwert des letzten Schritts, Formeln mit `parseLatexEquation`
  ausgewertet, Lösungen lösen die Gleichung, Bild passt), Browser-Test `e2e/physik-fall.spec.ts`.
- Baustein „Einholen und Treffen“ (2b-1, Id `einholen`) `generators/einholen.ts`, zwei Rechenarten: `einholen` (frei) und `fahrplan` (nur Stufe 3,
  nicht frei, endet mit der Uhrzeit). Körper `Agent` (who/the/acc/dat/gen, Index `idx` für $x_\mathrm{L}$, Fürwörter über den Artikel). `PAIRS`
  (16 gleichförmige Paare, `mode` treffen/einholen, `unit` kmh = km, h, km/h und Verzögerung in min bzw. ms = m, s, m/s; `kmhIn` eine
  Geschwindigkeit in km/h zum Umrechnen; `mark` für „an der Brücke vorbei“; `timetable` für den Fahrplan). Fälle `CONFIGS` treffen,
  treffen-spaeter, vorsprung, spaeter (erster Körper bei 0 ab t = 0, zweiter $x_2$ mit Formel, falschen Ortsfunktionen `x2Alts` und
  allgemeinen Lösungen `tAlts`, je mit Wert). Stufe 1 `basicTask` (Fragen zeit, weg-a, weg-b, geschwindigkeit, abstand), Stufe 2 `deepTask`
  (Ortsfunktionen, gleichsetzen, einsetzen, dann ort/weg-b/fahrzeit), Stufe 3 `startTask` mit `STARTERS` (11 Szenen ampel/vorsprung/entgegen,
  `scene` mit {v} {a} {d} {start}, `vmax` glaubhaft) und `distanceTask` (größter Abstand). Treffzeit `meetRoot(c0, cv, h, τ)` = größere Lösung
  von h (t − τ)² = c0 + cv t. Zwei Ortsfunktionen stehen untereinander in einem `aligned` (`twoLines`), sonst brach die Formel am Handy um.
  Folgefehler nur aus Antworten, die vorher wirklich dastanden (`shownKept`), eigene Fehler eines Schritts vor weitergerechneten mit
  derselben Regel (`carry`). Gezielt üben: `EINHOLEN_LEVEL_RULES`, `FAHRPLAN_RULES`. Bild: `MotionFigure` mit `idx`, `second` (Körper, Name,
  Index, eigene Stücke über dieselbe Zeit; in `linearFigure` mit `passing` schon vor $t_0$ unterwegs, sonst steht er bis $t_0$) und `meet` (Zeit und Ort in den Einheiten des Bilds; km/h-Aufgaben in min); `ui/phys/MotionFigure.tsx`
  zeichnet dann zwei Spuren (`data-lanes="2"`, `data-lane`, zweiter Körper `--vec-c`), Namen darüber (`motion-legend`), Anzeige in zwei Spalten (Tempo ohne Vorzeichen),
  zwei Kurven je Diagramm, Treffpunkt `data-meet` erst ab der Treffzeit (`data-met` am Bild), ohne Fläche unter v(t). Fragen 161–164, 261–264,
  361–364, Karten `phys-treffen`, `phys-ortsfunktionen-gleichsetzen`, `phys-einholen-anfahren`. Tests `phys/einholen.test.ts` (Angaben aus dem
  Text gelesen, auch die Reihenfolge der Platzhalter einer Szene; Formeln mit `\mathrm`-Index für den Formel-Leser zu `v_X` umgeschrieben),
  Browser-Test `e2e/physik-einholen.spec.ts`.
- Baustein „Bewegung in Abschnitten“ (2b-2, Id `abschnitte`), zwei Rechenarten, beide frei. `generators/abschnitte.ts`, Rechenart `abschnitte`:
  `MOVERS` (12, `kmh` für die Vertiefung, `accel2` zweimal beschleunigen, `noBrake`, Aufzug `vertical`); Stufe 1 `basicTask` (Varianten
  anfahren-fahren, fahren-bremsen, anfahren-bremsen, zwei-beschleunigungen; Form `abschnitte:1:<Variante>:<Frage>`), Stufe 2 `deepTask`
  (`DEEP_ASKS` strecke-a/strecke-t/zeit/mittel, erster Schritt Skizze `vtOptions`), Stufe 3 `jumpTask` (`JUMPERS`, `JUMP_ASKS`, Achse $z$ nach
  oben, a-t-Skizze), `rocketTask` (`ROCKETS`, `rocketAsks`, Feuerwerk ohne Landung) und `topTask` (Höchstgeschwindigkeit, Ansatz, Gleichung,
  Lösungen `vPairLatex`, `phys-abs-zu-schnell`). Angaben im Text immer als „$t_1 = 12\,\mathrm{s}$“ (Tests lesen sie so). Weitergerechnete Fehler
  nur aus Antworten, die dastanden (`via`, `carry`: eine Regel, ein Wert). `generators/grenzen.ts`, Rechenart `fahrt-grenzen`: `ZONES` (Vorgabe,
  Längen, Straße/Schiene/Wasser), `VEHICLES` (`avoid`), `VEHICLE_PAIRS`; Schritt `grenzen` mit vier Folgen (richtig, nur Vorgabe, nur Höchstwert,
  größere; `distinctSpeeds`), Untertyp `<Frage>:<Anzahl>:<Fahrzeug>` bzw. Stufe 3 `<Frage>:<schneller>-<langsamer>`. Skizzen als Antworten:
  `Choice.motionSketch` (`MotionSketch` in `motion.ts`: Achse, Form x/v/a, Stücke), gezeichnet von `ui/phys/MotionSketch.tsx`
  (`data-testid="motion-sketch"`, `data-shape`, `data-axis`). Bild: `MotionFigure.sections` (Grenzen `data-section`, Nummern, Anzeige
  `motion-section`, am Bild `data-sections`/`data-section`) und `aPanel` (`motion-at`, Stufen `data-step`). Fehler `phys-abs-…` (26), Fragen
  181–184, 281–284, 381–384, Karten `phys-abschnitte`, `phys-abschnitte-diagramme`, `phys-abschnitte-senkrecht`, `phys-fahrt-grenzen`. Tests
  `phys/abschnitte.test.ts` (Angaben aus dem Text, eigene Formeln, Bild ohne Sprung in v, Skizzen passen), Browser-Test `e2e/physik-abschnitte.spec.ts`.
- Baustein „Bewegungsfunktionen“ (2b-3, Id `funktionen`) `generators/funktionen.ts`, drei Rechenarten, alle frei. Polynome `phys/polynomial.ts` (`Poly` =
  Beiwerte, Index = Hochzahl; `derivePoly`, `integratePoly(p, c0)`, Fehler `deriveNoFactor`, `deriveKeepPower`, `deriveKeepConst`, `integrateNoDivide`;
  `nicePoly` höchstens drei Nachkommastellen; `polyLatex`, `fnLatex('v', p)`, `substLatex` mit Klammer um Kommazahlen in Potenzen). `MOVERS` (15, `scale`
  für alle Zahlen, `turns` = darf rückwärts; `plausible` prüft $|v| \le 15$, $|a| \le 10$ mal Maßstab im Zeitfenster). Helfer `valueStep` (ein Ergebnis von
  genau 0 gibt es nie), `polyStep` (Funktionen als Antworten, `rightContent` z. B. mit „+ C“), `deriveStep` (vier Ableitefehler), `integrateStep`
  (`swap` für vertauschte Startwerte, `derived` für „abgeleitet statt integriert“). „ortsfunktion“: Stufe 1 `ortBasic` (ort/v/a), 2 `ortDeeper`
  (mittel/momentan/a, `cubicOf`, für Menschen vorwärts), 3 `turnTask` (Nullstellen von v aus `k (t − r₁)(t − r₂)`, Fall „vorher“ r₁ < 0 bzw. „zweimal“;
  Schritte Ableiten, Bedingung, `rootsStep` aus `quadratic.ts`, sinnvolle Lösung ohne `positive`, damit die negative als Fehler dasteht; Form
  `ortsfunktion:3:<Frage>:<vorher|zweimal>`) und `fastestTask` (v = v_max − k (t − t*)²). „integrieren“: `intBasic`, `intDeeper` (ort/bedingung mit C),
  `intExam` (a(t) → v → x). „messpunkte“: `tableLatex` (array mit „t in s“), `lineSteps` (Steigung, Achsenabschnitt), `messBasic`, `messDeeper`
  (Form mit `:zurueck` bei negativer Geschwindigkeit), `messExam` (v-Messpunkte). Untertyp `<Frage>:<Situation>`; `attempt` mit `many` (160 Versuche).
  Gezielt üben: `ORT_LEVEL_RULES`, `INT_LEVEL_RULES`, `MESS_LEVEL_RULES`. Bild: `fktFigure` (ein Stück mit `j = 6 c₃`, `aPanel`, ohne bei gleichförmigen
  Messpunkten `noA`); `MotionFigure` neu `points` (Kreise `data-point` x/v), `tangent` (`data-tangent`), `secantSpan` (`data-secant` mit Endpunkten),
  `meet.label`; `MotionPiece.j`, `pieceA`, `accelerationAt` mit Ruck; v-t-Kurve mit Ruck gekrümmt (`vPoints`), a-t-Strecke schräg (`data-slope`). Fehler
  `phys-fkt-…` (33), Fragen 191–195, 291–294, 391–394, Karten `phys-ort-ableiten`, `phys-mittel-momentan`, `phys-umkehrpunkt`,
  `phys-geschwindigkeit-integrieren`, `phys-messpunkte`. Tests `phys/funktionen.test.ts` (Funktion, Zeiten und Tabelle aus dem Text gelesen; Ableitung als
  Differenzenquotient, Integrale mit Simpson, Umkehr durch Absuchen, Weg als Integral über |v|), Browser-Test `e2e/physik-funktionen.spec.ts`.
