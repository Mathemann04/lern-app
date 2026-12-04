---
paths:
  - "src/engine/wk/tensile.ts"
  - "src/engine/wk/zug.test.ts"
  - "src/engine/wk/zugMesswerte.test.ts"
  - "src/engine/wk/zugAblesen.test.ts"
  - "src/engine/wk/errorRulesZug.ts"
  - "src/engine/wk/bank/zug.ts"
  - "src/engine/wk/misconceptions/zug*.ts"
  - "src/engine/wk/generators/zug*.ts"
  - "src/ui/wk/TensileChart.tsx"
  - "src/engine/wk/machine.ts"
  - "src/engine/wk/zugMaschine.test.ts"
  - "src/ui/wk/MachineView.tsx"
  - "src/engine/wk/specimen.ts"
  - "src/engine/wk/errorRulesProben.ts"
  - "src/engine/wk/bank/zug3.ts"
  - "src/engine/wk/zugProben.test.ts"
  - "src/ui/wk/SpecimenView.tsx"
  - "src/ui/wk/ForceChart.tsx"
  - "src/engine/wk/compare.ts"
  - "src/engine/wk/errorRulesVergleich.ts"
  - "src/engine/wk/bank/zug4.ts"
  - "src/engine/wk/zugVergleich.test.ts"
  - "src/ui/wk/CompareCharts.tsx"
---

# Notizen: Zugversuch (M5 ab Schritt 4a-1, Spur D)

Allgemeines zur Werkstoffkunde in `werkstoffkunde.md` (Bank, Denkfehler, Rechenfehler, Lernkarten, Antippen). Plan: docs/PLAN-M5.md,
Schritt 4 (geteilt in 4a-1, 4a-2a bis 4a-2c, 4b-1, 4b-2, 4c); Inhalte docs/WERKSTOFFKUNDE.md, Kapitel 2 Teil 1; Regeln §2 (Zeichen $S_0$, $L_0$, $R_{eH}$,
$R_{p0,2}$, $A_g$, $A$) und §8 („σ-ε-Kurve“: Gesamtdehnung).

- Engine `wk/tensile.ts`: Kennwerte `TensileSpec` (Gruppe `baustahl` mit ausgeprägter Streckgrenze `{ ReH, ReL, luders }`, sonst
  `verguetung`, `aluminium`, `titan` mit `{ Rp }`; E in GPa aus `E_MODULI` in `materials.ts`, Spannungen in N/mm², Dehnungen in %),
  Id-Text `tensileSpecId`/`parseTensileSpec` („b_210_355_330_2_510_18_28_420“ bzw. „a_70_250_300_8_12_260“), `validSpec`
  (Streckgrenze und Bruch mindestens `MIN_LEVEL` 0,6 · $R_m$, sonst läge die Kurve im Kasten der Lupe), `randomSpec(rng, Gruppe)`
  (erfundene, typische Werte; verwirft Kennwerte, deren Bild mit Lupe nicht geht). Kurve `tensileCurve` (Gesamtdehnung =
  bleibend + `elasticStrain` σ/(10 E)): Gerade bis $R_{eH}$, Abfall über `DROP` 0,04 % auf $R_{eL}$, Lüdersbereich; ohne ausgeprägte
  Streckgrenze Ramberg-Osgood 0,2 % · (σ/R_p)ⁿ (n je Gruppe, genau 0,2 % bei $R_{p0,2}$); Verfestigung `stressAtPlastic` bis $R_m$ mit
  waagrechter Tangente genau bei $A_g$ (`hardening`: mit Streckgrenze 1 − (1 − t)², sonst halb steil, halb quadratisch, damit die
  Kurve nicht lange vor $A_g$ waagrecht liegt); Einschnürung $R_m - (R_m - \sigma_B)\,s^2$. `stressAtStrain` tastet ab.
- Stellen `tensilePoint`: `ReH`, `ReL` (Punkt im Lüdersbereich bei 62 % der Lupenbreite), `Rp`, `tot02` (auf der Kurve bei 0,2 %
  Gesamtdehnung, nur wenn noch unter 0,9 · $R_{p0,2}$; falsche Antwort für die Dehngrenze), `Rm`, `bruch`; `pointsOf`, `sortPoints`
  (Nummern: erst die Lupe, dann von links nach rechts). Bereiche `TENSILE_REGIONS` (elastisch, lueders, gleichmass, einschnuerung,
  nur mit ausgeprägter Streckgrenze), `regionPoints`.
- Bild: `tensileLayout(spec, { lupe, points, regions, parallel, springBack })` rechnet alles in Koordinaten des SVG
  (`TENSILE_PLOT` 360 × 276, große Kurve; `LUPE_BOX`/`LUPE_PLOT` Kasten rechts unten; `mainScale`: σ-Striche 50 bis 400, 100 bis 700,
  sonst 200; `lupeScale`: ε bis 2,6 · Dehnung bei $R_{eH}$ bzw. 1,3 · bei $R_{p0,2}$, σ bis 1,3 · Streckgrenze) und gibt null, wenn
  Nummern näher als `MIN_SPOT_GAP` 26 stehen, aus dem Bild ragen, die große Kurve den Kasten berührt (`LUPE_GAP`) oder die Zusätze
  nicht passen (Bereiche und Rückfederung nur ohne Lupe, Parallele nur mit Lupe und ohne ausgeprägte Streckgrenze). Nummern
  (`markOf`): $R_{eH}$, $R_m$ darüber, $R_{eL}$ darunter, $R_{p0,2}$ links darüber, `tot02` rechts, Bruch rechts darüber.
- Id `wk-zv:<Kennwerte>[,lupe][,namen][,n-<Stellen mit Punkt>][,bereiche][,parallele][,rueck]` (`tensileFigure` in `figures.ts`,
  `tensileFigureId`); Unterschrift und Vorlesetext verraten bei Nummern nicht, welche Stelle welche ist. Gezeichnet von
  `ui/wk/TensileChart.tsx` (`data-testid="tensile-figure"`, `data-kind`, `data-lupe`; Kurve `--vec-b`, Parallele `--vec-a`
  `data-parallel`, Rückfederung `--vec-r` `data-springback`, Kasten `data-lupe-box`, Wort „Lupe“ links unten im Kasten; Stellen mit
  Namen `data-point`/`data-label`, mit Nummern Kreis-Flächen zum Antippen, Bereiche Streifen 22; mit Namen darunter die Liste
  „Bereiche“ bzw. `tensile-values` mit den Kennwerten).
- Thema `wk-zugversuch` (`WK_ZUG`, Anteil der Rechnungen 0,5): Unterthemen `hooke`, `kennwerte` („Kennwerte aus Kurve und Messwerten“; 4a-2c bringt `maschine`, 4b
  `proben` und seit 4b-2 `vergleich`). Fragen `bank/zug.ts` (Ids `wk-zv-…`, 101–109, 201–209, 301–309; Zahl im Vergleich Stahl/Aluminium aus `E_MODULI`),
  seit 4a-2a 37 Denkfehler `misconceptions/zug.ts` (`wk-mis-zv-…`) mit `zugWhy.ts`; viele Antworten mit eigener `why`, weil die allgemeinen Texte
  die Antwort der Frage verrieten. Wort „null“ in Texten meiden (Test sucht `null`).
- Rechnungen `generators/zugHooke.ts` (`zv-hooke`, Untertypen G `spannung`, `dehnung`, `hooke`; V `rund`, `verlaengerung`; K `stab`
  mit Schritt `pruefen` „Gilt Hooke?“ (Antworten „Ja, denn σ < R_e“ und „Nein, denn σ > R_e“ in beiden Fällen, dazu R_m und E als falsche Grenze; ein Drittel bleibend, dann endet die Aufgabe; elastisch höchstens 0,7 · R_e), `kraft`, `durchmesser`; Dehnung und Verlängerung an der Grenze nur bei Baustahl, weil bei R_p0,2 schon 0,2 % bleiben); Bausteine `areaStep`,
  `stressStep`, `strainStep`, `lengtheningStep`; Streckgrenze heißt je Gruppe $R_{eH}$ oder $R_{p0,2}$ (`yieldSymbol`). Antippen
  `generators/zugTippen.ts` (`zv-tippen`, Untertyp `aus`/`stetig`): G nach Namen (`NAMES`), V nach Bedeutung (`meaningQuestions`) oder
  Bereich, K $R_{p0,2}$ ohne Parallele plus Bedeutung bzw. Bedeutung plus Bereich; Fehler je Stelle `pointMixup`, je Bereich
  `regionMixup`. 43 Fehler `wk-zv-…` in `errorRulesZug.ts` (seit 4a-2a 33 Rechen-, 10 Ablesefehler). Folgefehler aus einem Schritt davor gibt es nicht, weil dessen Ergebnis schon unter „Bisher“ steht; Texte der Ablesefehler sind Prüffragen und nennen die gesuchte Stelle nicht.
- Lernkarten `wk-zv-hooke`, `wk-zv-kurve` (drei Bilder: Lupe mit Namen, Bereiche mit Liste, Rückfederung), `wk-zv-dehngrenze`
  (Parallele), seit 4a-2a `wk-zv-messwerte` und `wk-zv-bleibend` (Bild mit Rückfederung); feste Kennwerte `STEEL_CARD`,
  `SMOOTH_CARD` in `explain/wkCards.ts`.
- Messwerte (Schritt 4a-2a) `generators/zugMesswerte.ts` (`zv-messwerte`, Unterthema `kennwerte`, nur V und K): `sample(rng, Gruppe)`
  (Rundprobe mit $L_0 = 5\,d_0$, Kräfte aus den Kennwerten von `randomSpec` auf drei Ziffern, $L_u$ und $d_u$ auf Zehntelmillimeter, $Z$
  je Gruppe aus `Z_RANGE`), `springSample` (bleibende Dehnung 0,2 bis 1,2 %, beim Baustahl im Lüdersbereich bei $R_{eL}$, sonst
  `stressAtPlastic`). Gegebene Werte stehen ungerundet in der Angabe (`exact`, `mmG`: sonst zeigte $L_u = 101{,}6$ als 102, gerechnet
  wurde mit 101,6). Untertypen V `festigkeit`, `bruch`, `bleibend`; K `messreihe`, `dehngrenze` (nur ohne ausgeprägte Streckgrenze),
  `rueckfederung`, `umformen` (rückwärts). Schritte `querschnitt` (`areaStep` aus `zugHooke.ts`), `streckgrenze`, `zugfestigkeit`,
  `verhaeltnis` (falsche Werte auch unter 1: mit $S_u$, sonst wäre die richtige oft die einzige unter 1), `bruchdehnung`,
  `einschnuerung`, `parallele`, `elastisch`, `bleibend`, `gesamt`, `laenge`. 15 Fehler `wk-zv-mw-…` und `wk-zv-bl-…`.
- Tests `wk/zug.test.ts`: Sammlung, verbotene richtige Antworten, Kurve gegen ihre Kennwerte (Maximum, Bruch, Steigung E, Parallele
  schneidet bei $R_{p0,2}$, Bereiche lückenlos), Bild (Kasten frei, Nummern auseinander, $R_m$ höchster Punkt, Rückfederung parallel),
  jede Antwort jeder Rechnung aus den Angaben der Aufgabe nachgerechnet (`expectedOf`, auch die falschen gegen ihre Formel),
  Antippen gegen die Kurve, gezieltes Üben, Abwechslung (Abweichung: 30 Formen unter 200, keine öfter als 20; gemessen 33, 47, 60).
  `wk/zugMesswerte.test.ts`: Messwerte gegen die Kennwerte, jede Antwort der Messwert-Rechnungen aus der Angabe nachgerechnet.
  Browser-Tests „Zugversuch (Schritt 4a-1)“ (Aufgaben seit 4a-2b `2-10038`, `3-10053`, `3-10006`) und „Kennwerte aus Messwerten
  (Schritt 4a-2a)“ (`3-10004`, seit 4a-2b `2-10000`) in `e2e/werkstoffkunde.spec.ts`. Kommt eine Rechenart dazu, verschieben sich Nummern:
  mit `calcRegistry('wk', …)` und der alten Liste der Erzeuger die alte Aufgabe nachbauen und eine Nummer gleicher Art suchen.
- Ablesen (Schritt 4a-2b) `generators/zugAblesen.ts` (`zv-ablesen`, Unterthema `kennwerte`, alle Stufen): Bild-Zusätze in `figures.ts`
  „raster“ (`rasterOf(spec, anfang)`: jede beschriftete Teilung halbiert; `data-raster`, Linien `zinc-200`/`zinc-300`; mit Namen gestrichelte
  Ablesehilfen `data-reading` zur σ-Achse), „anfang“ (`startScale`: ε wie `lupeScale`, σ-Striche 50/100/200; `startLayout` in `tensile.ts`,
  nur Stellen der Lupe, Kurve `data-curve="anfang"` mit Ausschnitt am rechten Rand, Parallele im großen Bild), „werte“ (Liste
  `tensile-values`, mit Raster nur damit: `TensileFigure.values`), „e-<ε₀>“ (nur mit „anfang“; `layout.slope`, `data-slope`, unter
  `SLOPE_MAX_LEVEL` 0,7 · Streckgrenze). Schritte: `readStep` mit `readingWrongs` (höchstens zwei typische Fehler, dann `wk-zv-ab-verzaehlt` eine
  oder zwei Linien daneben; alle mindestens einen Rasterschritt auseinander, auf der Achse; `avoid`: Gesamtdehnung unter Maximum bzw. Bruch;
  falsch gezählte Linien nie an der Stelle eines weggefallenen typischen Fehlers; $R_{eH}$/$R_{eL}$ nur bei Abstand ≥ Rasterschritt),
  `rmStep`, `yieldStep` (Modus `namen`/`parallele`/`frei`; $R_{p0,2}$-Fehler senkrecht über 0,2 % auf 5 N/mm²), `strainStep` (A oder A_g),
  `slopeStep` (Punkt bei ε₀ aus `slopeStrains`), `modulusStep` (E in GPa aus den gezeigten Werten), `yieldStrainStep` (K). Formen
  `zv-ablesen:<Stufe>:<Gruppe>:<Art>`; gemessen 45, 61, 58 Formen unter 200. Vier Fehler `wk-zv-ab-…` (47 im Thema), Fragen 110–112,
  210–212, 310–312, vier Denkfehler (`e-zaeh`, `ag-lueders`, `e-aus-rp`, `e-prozent`; 41), Karte `wk-zv-ablesen`. Tests
  `wk/zugAblesen.test.ts` (jede Antwort an der abgetasteten Kurve, falsche gegen ihre Formel, Bild); Browser-Test „Kennwerte ablesen
  (Schritt 4a-2b)“ (`1-10021`, `2-10004`, `3-10011`).
- Maschine und Ablauf (Schritt 4a-2c, Unterthema `maschine`, alle Stufen): `wk/machine.ts` mit zwölf Teilen `MACHINE_PARTS` (`rahmen`,
  `fahrtraverse`, `kraftmesszelle`, `spannzeug`, `probe`, `extensometer`, `untere-traverse`, `motor`, `steuerung`, `software`,
  `handbedienung`, `schutztuer`), `MACHINE_NAMES`, Aufgaben als Nebensatz `MACHINE_CLAUSES` und als Antwort `MACHINE_JOBS` (Probe ohne).
  `machineLayout(progress)`: je Teil Vielecke (Fläche zum Antippen), Nummer `mark` und Ende des Strichs `anchor` in `MACHINE_VIEW` 360 × 300
  (gezeigt 0 10 360 282); Ablauf: `lift` bis `TRAVEL` 12 bei `BREAK_AT` 0,9, Einschnürung ab `NECK_AT` (= Maximum der Kurve von
  `SCREEN_SPEC`), gebrochen zwei Stücke der Probe, `clips` (Schneiden des Extensometers), `screen` (Kurve bis zur erreichten Dehnung).
  `numberOrder` (oben nach unten, bis 12 Einheiten gleiche Höhe: links nach rechts), `inPoly`, `distanceToPoly`. Bild `wk-zpm[:n-<Teile mit
  Punkt>][,namen][,h-<Teil>][,ablauf]` (`machineFigure` in `figures.ts`, `machineFigureId`, `numberedMachineId`; ohne Zusatz alle mit Namen;
  `n-…` muss in `numberOrder` stehen; `h-` und `ablauf` nur allein). Gezeichnet von `ui/wk/MachineView.tsx` (`data-testid="machine-figure"`,
  Teile `data-part` mit `data-state`, Nummern `data-mark=<Teil>` mit `SpotMark`, Liste `machine-names`, Knopf `machine-play`, Satz
  `machine-phase`, `data-broken`, `data-highlight`; Zustand eines Teils färbt seine Fläche, weil die Teile deckend sind).
  Rechenart `generators/zugMaschine.ts` (`zv-maschine`, Untertypen `beschriften` G 4 / V 6 / K 8 Teile über `labelParts`, `tippen` G/V,
  `teil` K mit Schritten `name` und `aufgabe`); Fehler `machineMixup` (symmetrisch) mit sieben `wk-zv-ma-…` (54 im Thema), Paare `CONFUSABLE`.
  Fragen `bank/zug2.ts` (`ZUG_QUESTIONS_4A2C`, 113–125, 213–225, 313–325; Ablauf ordnen 113, 213, 313), 13 Denkfehler (54), Karte
  `wk-zv-maschine` (Bild mit Namen und Ablauf). Tests `wk/zugMaschine.test.ts`; Browser-Test „Maschine und Ablauf (Schritt 4a-2c)“
  (`2-10020`, `1-10021`, `3-10022`; tippt über `[data-mark=…] circle[data-tap]`). Seit 4a-2c andere Nummern der älteren Browser-Tests:
  Messwerte `3-10217`, `2-10189`; Ablesen `1-10185`, `2-10051`, `3-10058` (die von 4a-1 blieben gleich).
- Ratefallen: Die neuen Verständnisfragen hatten anfangs die längste richtige Antwort (Stufe 2 40 %, Stufe 3 44 %, erlaubt 35 %); falsche
  Antworten gleich lang oder länger schreiben, nachmessen mit `visibleLength` aus `quiz/answerLength.ts`.
- Proben und Schraubenklassen (Schritt 4b-1, Unterthema `proben`, alle Stufen): Engine `wk/specimen.ts` (`GAUGE_KINDS` kurz/lang,
  `ROUND_FACTOR` 5/10, `ROOT_FACTOR` „5.65“/„11.3“ als Text, `GAUGE_NAMES`/`GAUGE_GENITIVE`/`GAUGE_PLURAL` für die Grammatik, `GAUGE_INDEX`;
  `BOLT_CLASSES` 4.6 bis 12.9, `boltRm` = 100 x, `boltRe` = 10 x y, `BOLTS_BY_RE`, `weakestBoltFor`; `Probe` mit `s0`, `l0`, `d0` bei
  Rundproben, `markPointOf` (`max` = R_m, `streck` = R_eH bzw. R_p0,2), `forcePoint`, `curveToMax` (Kurve nur bis zur Höchstkraft),
  `FORCE_PLOT` 360 × 240, `niceScale`, `forceLayout` mit beiden Ansichten je Kurve zum Überblenden). Bilder in `figures.ts`:
  `wk-pr:<rund|flach|beide>[,d<n|?>][,a<n>][,b<n>][,l<n|?>][,namen]` (`specimenFigureId`, `SpecimenFigure`; gezeichnet von
  `ui/wk/SpecimenView.tsx`, `data-testid="specimen-figure"`, `data-shapes`, Maße `data-size` L/d/a/b, Marken `data-gauge-mark`) und
  `wk-kv:<Kennwerte>,<Probe>…[,max|streck]` mit Proben `r<d0>x<L0>` bzw. `s<S0>x<L0>` (`forceFigureId`, `probeToken`, `ForceFigure`, ein bis
  drei Proben A, B, C; `ui/wk/ForceChart.tsx`, `data-testid="force-figure"`, `data-view` kraft/wechsel/spannung, `data-probes`, Kurven
  `data-curve`, Punkte `data-mark`, Knöpfe `force-view-force`/`force-view-strain` mit `aria-pressed`, Satz `force-same`; A `--vec-b`,
  B `--vec-a` gestrichelt, C `--vec-r` gepunktet, auch in der Liste). Rechenarten je Gewicht 0,5: `generators/zugProben.ts` mit
  `zv-messlaenge` (Untertypen G `rund` vor/rück, V `flach` inkl. Rundprobe über √S₀, K `bruch` und `breite`) und `zv-schraube` (G `lesen`,
  V `zurueck` und `verhaeltnis`, K `last` und `auswahl`; `boltMixup` ordnet falsche Klassen den Fehlern zu), `generators/zugUmrechnen.ts`
  mit `zv-umrechnen` (G ein Maß anders, V beide, auch mit Durchmessern, K zwei Proportionalstäbe mit `roundGaugeStep` aus zugProben.ts).
  Schritte ohne eigenes Bild zeigen das Bild des ersten Schritts; unter der Frage beim Umrechnen nur Probe A (`forceFigureId(spec, [a])`).
  Gegebenes L_u ungerundet (`mmExact`), gerechnet mit gezeigten Werten. 25 Fehler in `errorRulesProben.ts` (79 im Thema), Fragen
  `bank/zug3.ts` (`ZUG_QUESTIONS_4B1`, 126–131, 226–231, 326–331; 31 je Stufe), 15 Denkfehler `wk-mis-zv-pr-…`, `-sk-…`, `-kv-…` (69),
  Karten `wk-zv-proben`, `wk-zv-schrauben`, `wk-zv-umrechnen`. Tests `wk/zugProben.test.ts` (jede Antwort aus der Angabe, falsche gegen ihre
  Formel, Umrechnen zusätzlich gegen die Kurve im Bild, Abwechslung je Rechenart); Browser-Test „Proben und Schraubenklassen (Schritt
  4b-1)“ (`1-10032`, `3-10011`, `2-10057`, `3-10134`). Seit 4b-1 andere Nummern der älteren Browser-Tests: Messwerte `3-10385`, `2-10194`;
  Ablesen `1-10202`, `2-10061`, `3-10008`; Maschine `2-10030`, `1-10046`, `3-10227` (gesucht mit der alten Liste der Erzeuger und
  `calcRegistry`, gleiche Form). `calcsOf` in `zug.test.ts` sucht seit 4b-1 in zehnmal so vielen Nummern wie verlangt.
- Werkstoffe vergleichen (Schritt 4b-2, Unterthema `vergleich`, alle Stufen): Engine `wk/compare.ts`. Zwei Kurven: `toughness` (Fläche
  bis zum Bruch in J/cm³), `yieldRatio`, `verdictOf(a, b, Kriterium)` mit `FEST_GAP` 1,1 (R_m), `DEHN_GAP` 1,2, `ZAEH_GAP` 1,2,
  `RATIO_GAP` 0,03; „steif“ nach E, gleiches E heißt „gleich“; null = nicht eindeutig, dann keine Frage; `comparePair`; `compareLayout`
  (`CURVES_PLOT` 360 × 250, Ansicht `ganz` mit Bruch-× und Fläche, `anfang` bis zur weicheren Lupe, Namen auseinander `MIN_LABEL_GAP`).
  Klassen: `MATERIAL_CLASSES` (keramik, metall, kunststoff = Thermoplast), `CLASS_SHAPES` (vier Fassungen, Einheiten 0 bis 1),
  `classCurve`, `classSlope`/`classBreak`/`classMax`, `classesLayout` (`CLASSES_PLOT` 340 × 220). Bruch: `fractureRadius(kind, t)`,
  verformt kleinster Radius 0,6 (Z 64 %). Wahre Spannung: `trueStressCurve`, `trueInNeck(s, z, u)` (bis R_m σ · (1 + ε), dann glatt bis
  σ_B/(1 − Z); `area` = S/S₀), `trueValid` (σ_w beim Bruch ≥ 1,08 · am Maximum), `pickZ` (`Z_RANGE` je Gruppe), `trueLayout`.
  Bilder in `figures.ts`: `wk-vg:<A>,<B>[,anfang|,flaeche][,werte]` (`compareFigureId`), `wk-wkl:<k|m|t dreimal>,v<n>[,namen]`
  (`classesFigureId`; Unterschrift und Beschreibung nennen bei Nummern keine Klasse), `wk-bruch:<sproede|verformt|beide>[,namen]`,
  `wk-ws:<Kennwerte>,z<Z>[,p<u>]` (`trueFigureId`). Gezeichnet in `ui/wk/CompareCharts.tsx` (`compare-figure` mit `data-view`,
  `data-area`, Knöpfe `compare-view-whole`/`-start`/`compare-area`; `classes-figure` mit `data-order`, `data-mark`, `data-label`;
  `fracture-figure` mit `data-shown`; `true-figure` mit `data-mark`, Kurven `data-curve` nominal/true). Namen mit Rand in `--surface`.
  Rechenarten: `generators/zugVergleich.ts` mit `zv-vergleich` (G fest oder steif; V drei von vier; K steif, `verhaeltnis` aus der Liste,
  umform, zaeh, jede zweite auch fest; Antworten „Werkstoff A ist …“, „Beide sind gleich …“, gleich lang wegen der Ratefallen; Fehler je
  falschem Buchstaben über `wrongLetterRule`/`steifWhenSame`) und `zv-klassen` (G, V; Eigenschaften steif, dehnbar, sproede, schwach);
  `generators/zugWahre.ts` mit `zv-gleiche-last` und `zv-wahre` (nur K, Gewicht 0,6; `MAX_STRESS` 150 N/mm²; S_u mit dem genauen S₀;
  bei anderer Länge drehen „umgekehrt“ und „gleich“ nur den Werkstoff um). Vorlesetext von `wk-vg` nennt die Gruppen nur mit „flaeche“.
  31 Fehler in `errorRulesVergleich.ts` (110 im Thema), Fragen `bank/zug4.ts` (`ZUG_QUESTIONS_4B2`, 132–137, 232–237, 332–337; 37 je
  Stufe), 18 Denkfehler `wk-mis-zv-vg-…`, `-kl-…`, `-br-…`, `-ws-…`, `-gl-…` (87; allgemeine Texte neutral, sonst eigene `why`), Karten
  `wk-zv-vergleich`, `wk-zv-klassen`, `wk-zv-bruch`, `wk-zv-wahre`, `wk-zv-gleiche-last` (Vergütungsstahl `HARD_CARD`). Tests
  `wk/zugVergleich.test.ts` (Fläche gegen feines Raster, Urteile, Klassen, wahre Spannung, jede Antwort aus Angabe bzw. Bild, KaTeX
  streng); Browser-Test „Werkstoffe vergleichen (Schritt 4b-2)“ (`2-10004`, `1-10023`, `2-10040`, `3-10087`, `3-10017`). Seit 4b-2
  andere Nummern der älteren Browser-Tests (4a-1 `3-10424`, `3-10216`; Messwerte `3-10714`, `2-10761`; Ablesen `1-10207`, `3-10033`;
  Maschine `2-17224`, `1-10172`, `3-10136`; Proben `1-12959`, `3-12593`, `2-10231`, `3-15614`). Gleiche Nummer gefunden heißt nicht gleiche
  Aufgabe, wenn die Schritte keine Antworten haben (Beschriften): die Form vergleichen.
- Klausuraufgabe 3 (Schritt 4c, `wk/exam/task3.ts`, Notizen in `klausur.md`) nutzt die Schritte des Themas: aus `zugMesswerte.ts` exportiert
  `fromMaterial`, `yieldSymbol`, `forcesText`, `yieldStep`, `tensileStep`, `ratioStep`, `elongationStep`, `reductionStep`; aus `zugTippen.ts`
  `PointQuestion`, `NAMES`, `meaningQuestions`, `pointStep`; aus `zugProben.ts` `Built`, `boltBackwards`, neu `boltForceStep` (größte Kraft
  aus Klasse, S₀ und Streckgrenze, auch mit einer eigenen, falschen Streckgrenze) und `boltLoadParts` (die Aufgabe `last` mit Klasse und S₀).
  Ändert sich einer dieser Schritte, ändert sich auch die Klausuraufgabe (Tests in `wk/exam/task3.test.ts`).
