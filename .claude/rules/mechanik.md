---
paths:
  - "src/engine/mech/**"
  - "src/engine/explain/mechCards.ts"
  - "src/ui/draw/StaticsFigure.tsx"
  - "src/ui/draw/PlanarFigure.tsx"
  - "src/ui/draw/staticsLayout.ts"
  - "src/ui/mech/**"
  - "e2e/mechanik.spec.ts"
---

# Notizen: Technische Mechanik 1 (M11, Spur C)

Plan: docs/PLAN-M11.md, feste Schreibweisen und Wünsche des Nutzers: docs/MECHANIK.md. Fach `mechanik` („Technische
Mechanik 1“, `activities: true`, „Demnächst“ aus `soon`) in `ui/catalog.ts`; Tätigkeiten mit Vorsilbe `tm-`, Bausteine nur
aus Kleinbuchstaben (sonst liest `parseTaskNumber` die Nummer nicht), Fehler mit Vorsilbe `tm-`.

- Schreibweise (MECHANIK.md): $x$ nach rechts, $y$ nach oben, gegen den Uhrzeigersinn positiv; Moment **um** einen Punkt
  $M^{(A)}$, Einspannmoment **im** Lager $M_A$; Lagerkräfte $F_{Ax}$, $F_{Ay}$, Loslager $F_B$; Unbekannte in positiver
  Achsrichtung angenommen, ein negatives Ergebnis bleibt mit Vorzeichen stehen. Längen in m, Kräfte in kN, Zahlen mit
  Dezimalkomma (`numTex`: endliche Dezimalbrüche mit `{,}`, sonst `\tfrac`), Einheiten `\mathrm{kN}`, `\mathrm{kN{\cdot}m}`.
- `mech/model.ts`: waagrechter Balken (`Beam`: Länge, Lager `festlos` oder `einspannung` mit freiem Ende, Lasten `force`
  mit Komponenten und wahlweise Steigungsdreieck `slope` (h, v, Betrag), `moment`, `line` als Rechteck oder Dreieck `rise`
  bzw. `fall`), alles exakt mit `rational.ts`. `lineResultant` (Fläche, Schwerpunkt ein Drittel vom hohen Ende),
  `momentAbout`, `solve` (Momente um das Festlager bzw. die Einspannung, dann Kräfte), `unknownNames`.
- `mech/figure.ts`: Bild als reine Daten (`StaticsFigure`: Balken, Lager, Lasten, Punkte, Maßkette `dims`; mit
  `reactions` das Freikörperbild ohne Lager, nur mit den Namen der Lagerkräfte, die Werte stehen im Ergebnis darüber).
  `ui/draw/StaticsFigure.tsx` zeichnet es (SVG 340 × 178, Namen als KaTeX darüber mit Lichthof in der Grundfarbe;
  Festlager direkt auf der Schraffur, Loslager mit Strich und Spalt, Einspannung als Wand; Kraft nach oben beginnt am
  Balken; Streckenlast heller und dünner als Einzelkräfte, $q_0$ beim Dreieck links neben dem hohen Ende; Lagerkräfte blau `--vec-a`, Name der waagrechten unter ihrem
  Pfeil, Punktnamen dann auf der anderen Seite). **Last- und Lagerkraft-Formen als Funktionen aufrufen**, nicht als
  Bauteile: sonst sind die Beschriftungen noch nicht gesammelt, wenn sie gezeichnet werden (Fehler vom 15.11.2026).
- `mech/lagerTasks.ts`: Tätigkeit `tm-lager` „Lagerkräfte“ (Schritt 1a), Bausteine `einzelkraft`, `einzelmoment`,
  `streckenlast`, `einspannung` (Codes 45 bis 48, Gruppen `tm-lasten` und `tm-lager` in `tasks/blocks.ts`). Erst die Form
  (Zufall `geo`: Länge, Lager, Kragarm, Lage, Art und Richtung der Lasten, in Stufe 1 die gesuchte Größe), dann die
  Beträge (Zufall `mag`, je Form bis zu 40 Versuche, bis alles aufgeht: Stufe 1 Vielfache von 1/2, sonst von 1/4, höchstens
  40); so sind alle Formen gleich oft dran. Stufe 1 fragt nach $F_B$, nach $F_{Ay}$ (Momente um das Loslager) oder nach
  $M_A$; Stufe 2 alle Lagerkräfte mit Schätzen vorweg, Stufe 3 dazu „Gleichung wählen“ und Probe, ab Stufe 2 manchmal
  weitere Bausteine (`lagerTaskBlocks`). Schritte: `schaetzen` (`GuidedStep.estimate`, alle Antworten zählen, Vergleich am
  Schluss), `ersatz`, `welche`, `momente` (Gleichung als Liste von Gliedern `Term`, falsche aus typischen Fehlern mit
  `sources`), `wert`, `fy`, `fx` (nur mit waagrechter Last), `probe` (ausgerechnet, die Engine prüft, dass sie aufgeht).
  Kräfte nicht auf Lagern und nicht am Einzelmoment; die Stelle am Ende einer schrägen Kraft bleibt frei (Namen im Bild).
  Form `tm-lager|Stufe|Bausteine|Länge|Lager|Lasten` ohne Beträge.
- `mech/errorRules.ts`: 21 Fehler `tm-…` mit Katalogbeispiel und Text (Katalog in docs/PLAN-M11.md, „Typische Fehler“),
  `errorCatalog.ts` unter `tm-lager`; Lernkarten `explain/mechCards.ts` (Ordner `mechanik`, Beispiele
  `{ mech: { block, level, seed } }`, in `CardBody.tsx` mit Bild und Rechenweg). Texte mit LaTeX immer als `T\`…\``
  (`String.raw`), sonst wird `\cos` zu „cos“ (oxlint meldet `no-useless-escape`).
- `mech/mechEngine.ts`: Anschluss an `ui/courseEngines.ts` (`exampleFigure` statt `exampleLatex`: Beispielbild auf der
  Seite der Tätigkeit), `buildMechTask` wählt nach der Stufe (1 bis 3 `lagerTasks.ts`, ab 4 `frameTasks.ts`),
  `nextLagerSeed` zieht, bis alle Bausteine der Aufgabe angekreuzt sind. Freier Modus seit Schritt 1b-2a (`prepareLagerFree`).
- Stufe 4 (Schritt 1b-1), mit Kommazahlen: `mech/planar.ts` (ebenes Tragwerk `Frame`: gerade Teile, Lager `fest`,
  `einspannung` mit Wand `left`/`right`/`down`, `los` mit Richtung der Lagerkraft, `pendel`/`seil` mit anderem Ende
  `anchor` und Richtung als Zug; Lasten `force`, `moment`, `line` auf waagrechten Teilen, `rope` = Gewicht über eine feste
  Rolle; Richtung `Direction` = Winkel θ ab der x-Achse und wie er gegeben ist, `AngleRef` 'h' oder 'v'; `component`
  liefert Vorzeichen und sin/cos; `solveFrame` mit Gauß, null bei Determinante 0; `dec` rundet mit Dezimalkomma).
  `mech/frameTasks.ts`: sieben Bausteine `MECH_BLOCK_IDS` (neu `schraeglager`, `seil`, `rahmen`, Codes 56 bis 58, nur ab
  Stufe 4; Einspannung nie mit `schraeglager`), Formen `balken`, `winkel` (w1: Stiel mit Lager unten, Arm oben; w2: Arm auf
  zwei Lagern, Stiel oben), `rahmen`; Namen links A, rechts B. Gleichungen als Glieder `Term` (Hebelarm, Betrag, sin/cos;
  `unknownTerms`, `loadTerms`), falsche aus Fehlern, zuerst die dieser Aufgabe (höchstens zwei), dann allgemeine. Schritte
  `schaetzen`, `ersatz`, `welche`, `momente`, `wert`, `fy`, `fx`, `betrag`, `probe` (gerundete Ergebnisse, unter „Bisher“
  in Zeilen zu drei Gliedern). Alle Zahlen in den Gleichungen genau (Dreieckslast nur 1,5/3/4,5/6 m mit $q_0$ 2 oder 4).
  Seil als Lager immer nach außen oben, Rolle beim Balken 2,4 m entfernt (Gewicht hängt frei). Tests:
  `mech/frameTasks.test.ts` (Gleichgewicht mit eigenen Winkelfunktionen, Gleichungen zurückgelesen und gelöst, Betrag
  und Winkel mit atan2, Bilder, Bausteine, Abwechslung).
- Bild ab Stufe 4: `mech/planarFigure.ts` (`PlanarFigure` mit `kind: 'planar'`; `StaticsFigure` in `figure.ts` ist
  `BeamFigure | PlanarFigure`, `ui/draw/StaticsFigure.tsx` verzweigt), gezeichnet von `ui/draw/PlanarFigure.tsx`: Maßstab
  höchstens 250 × 150 px, Ausschnitt wächst mit dem Inhalt; Pfeile nach unten drücken, nach oben ziehen, und wechseln die
  Seite, wenn sie sonst einen Stab kreuzen (`blocked`); schräge Pfeile 52 px mit Winkel an der gestrichelten Verlängerung
  über ihr freies Ende hinaus; Namen der Punkte in die freieste Richtung (`occupied`); Beschriftungen rücken auseinander
  (`spread`), danach erst die Maßketten (unten und rechts) und das Achsenkreuz.
- Lernbildschirm: `task.statics` unter der Aufgabe, `task.resultStatics` beim Ergebnis (Name „Freikörperbild mit den
  Lagerkräften“), Schätzungen mit `data-testid="estimate-feedback"` und `estimate-result`.
- Freier Modus (Schritt 1b-2a): `mech/free.ts`. Jede Aufgabe hat `answers` (`MechAnswer`: Name, Einheit `UNIT_KN`,
  `UNIT_KNM`, `UNIT_DEG`, gezeigter und genauer Wert, `decimals` null = genau, sonst Stellen, `angle`, `wrongs`, `follow`),
  gebaut in den Schritten `wert`, `fy`, `fx` und `betrag` aus deren falschen Werten (`exactAnswer` in `lagerTasks.ts`,
  `roundedAnswer` in `frameTasks.ts`; im freien Modus jede vergessene bzw. nicht zerlegte Last), ohne den Zufall zu
  ändern (alte Nummern bleiben dieselben Aufgaben). Reihenfolge: gesuchte Größe, $F_{Ay}$, $F_{Ax}$ (auch 0 ohne
  waagrechte Last), Stufe 4 dazu Betrag und $\alpha$. `follow`: linear von Index 0 (Steigung −1 bzw. −Anteil der
  Lagerrichtung), Betrag und Winkel aus den Kästchen 2 und 1; erlaubt die Rundung des eigenen Werts (`TYPED_ROUNDING`),
  Winkel über den kürzeren Weg. `checkMechEntries`: richtig → Folgefehler → Winkel um 360° → typischer Fehler → „Fast“
  (Stufe 4, 4 %) → falsch; Stufen 1 bis 3 genau, typische Fehler dort auf 0,005 (gerundete Drittel), Stufe 4 1 % bzw.
  0,01, Winkel 0,3°. `answerDigits` für „Ziffern zeigen“ (`FreeTask.digits`). Tastatur `vector`. Tests:
  `mech/free.test.ts` (Werte gegen die Lösung, jeder Fehler erkannt, Folgefehler aus dem Gleichgewicht nachgerechnet).
- „Typischen Fehler zeigen“ (Schritt 1b-2b): `mech/mistake.ts` (`StaticsMistake`: Regel, Art `moment` oder `ersatz`,
  `values` = gesuchte Größe zuerst, dann die Lagerkräfte, die sich ändern, mit Zahlen und LaTeX; `load` = Nummer in
  `figure.loads`; `probe` = Rest der Probe um den anderen Punkt; `caption`), nur an `resultStatics.mistake`. Gebaut in
  `lagerMistake` (lagerTasks.ts, genau) bzw. `frameMistake` (frameTasks.ts) aus den falschen Gleichungen von
  `wrongEquations`, die dafür `how` (Nebensatz nach „Wer“) und `load` tragen (ohne den Zufall zu ändern), oder aus
  `ersatzMistakes`/`frameErsatz` (Streckenlast durch eine Einzelkraft ersetzt, neu gelöst). Wahl mit eigenem Zufall
  `mistakeRng` (`tm-fehlerbild:Stufe:Nummer`), `pickMistake`: mit Streckenlast halb und halb. Fehler am Modell einer Kraft
  (nicht zerlegt, Anteile vertauscht, Lagerkraft senkrecht, Seil) und Drehsinn heißen „in $\sum M^{(A)} = 0$ …“, weil nur
  diese Gleichung falsch ist; bei zwei Gliedern derselben Kraft nennt der Text den Anteil (`comp` auch an Gliedern der
  Unbekannten). Oberfläche: `StaticsFigure` mit Knopf „Typischen Fehler zeigen“/„Fehler ausblenden“ (`aria-pressed`, Zustand
  je Bild), `Highlight` (in PlanarFigure.tsx) färbt Lagerkräfte nach Namen und die Last rot (`--vec-bad`, `data-bad`, Bild
  `data-mistake="on"`), Erklärung `data-testid="mistake-caption"`. Tests: `mech/mistake.test.ts` (jeder falsche Wert aus der
  Beschreibung des Fehlers neu gerechnet, mit dem Wortlaut der Erklärung; Folgewerte und Probe mit eigenen Summen,
  Ersatzkraft mit eigener Cramerscher Regel, Streckenlast mit Simpsonregel; Abwechslung).
- Tests: `mech/lagerTasks.test.ts` (Gleichgewicht mit Kommazahlen um vier Punkte, Streckenlast numerisch integriert,
  Gleichungen und Werte der Antworten nachgerechnet, falsche nie gleich, Schritte je Stufe, jeder Fehler kommt vor und
  steht auf einer Karte, Bilder, Ziehen, Abwechslung je Stufe und Baustein), Browser-Test `e2e/mechanik.spec.ts`.
- Stufe 5 „Profi“ (Schritt 1b-2c), alles mit Buchstaben: `mech/letters.ts` (Terme `Poly` = Summe von Gliedern `Mono`
  Zahl·Buchstabe·Länge^pow mit Buchstaben `F`, `G`, `q` = $q_0$, `M` = $M_0$; `FORCE_POW` sagt die Hochzahl in einer Kraft:
  F, G 0, q 1, M −1, im Moment je eins mehr; `pDim` = Einheitenprobe; `pTex` mit `\frac`, klein `\tfrac`; `lenTex`,
  `lenText` für Längen in a bzw. l). `mech/letterTasks.ts`: eigenes Modell `SFrame` (Koordinaten in Rasterschritten, ein
  Schritt = `scale` mal a bzw. l; Richtungen `SDir` mit genauen Anteilen, achsparallel oder Steigungsdreieck 3 : 4 bzw.
  4 : 3, schräge Seite 5), `solveExact` (Gauß-Jordan mit Brüchen, rechts Terme), `numericFrame` (Zahlen statt Buchstaben,
  für Bild und Gegenprobe mit `solveFrame`). Arten `allgemein`, `grenzfall` (nicht mit Einspannung), `ueberlagern`, Anteil
  vorab mit eigenem Zufall `tm-lager5-art`, geht eine Art nicht, die nächste. Bausteine wie Stufe 4 (`frameTaskBlocks` mit
  Stufe 5). Kräfte F mit verschiedenen Vielfachen (Namen = Wert im Bild, z. B. $2F$); keine Einzellast unter einer
  Streckenlast. Grenzfall: Kraft F am Kragarm hinter dem Festlager bzw. nach oben neben dem zweiten Lager, Gewicht G im Feld;
  `limitOf` sucht einen Buchstaben (F oder G), der gegen alle anderen wirkt; Schritte `bedingung` und `grenze`. Überlagern:
  `splitCases` (F gegen den Rest, sonst geteilt), Schritte `lastfall-1`, `lastfall-2` (je `GuidedStep.statics`, ein Bild nur
  mit den Lasten des Lastfalls), `summe`. Lastfälle mit Worten: Name `F_B\,{\scriptsize\text{(Lastfall 1)}}`, unter „Bisher“
  „Lastfall 1:“ (nie $F_B^{(1)}$, docs/MECHANIK.md). Seil als Lager außerhalb des Grenzfalls immer mit positiven Gliedern.
  Falsche Antworten wie Stufe 4 (`wrongEquations`), dazu `tm-einheit` (`unitSlip`, `einheitWhy` mit der Längeneinheit),
  Einzelmoment mit Abstand malgenommen als $2a\cdot M_0$ (falsche Einheit). „Typischen Fehler zeigen“: `letterMistake`
  (Momentengleichung, Lastfall oder Ersatzkraft; Erklärung nennt Einheitenprobe, Probe oder „merkt das nicht“). Bild:
  `letterFigure` über `frameFigure` mit `dimLabelsX/Y` (Maßkette in a bzw. l, in `PlanarFigure.tsx` in KaTeX-Schrift) und
  `FigAngle.slope` (Steigungsdreieck statt Winkelbogen, an Seil und Pendelstütze `upright`, am Seil über die Rolle ein Stück
  längs des Seils), schräges Loslager `slope` der Gleitfläche. Frei: `mech/letterFree.ts` (Vergleich an vier Stellen
  `ENVS`, jede gleichwertige Form; Folgefehler `follow` linear und `limitFollow` beim Grenzfall; „Fast“ bis 1 % der Summe der
  Beträge der Glieder; `hasDim` Einheitenprobe → `tm-einheit`; fremde Buchstaben nicht lesbar; Tastatur `rearrange` mit
  den Buchstaben der Aufgabe, ohne Ziffern-Tipp). Lernkarten `tm-buchstaben`, `tm-grenzfall`, `tm-ueberlagern`. Tests:
  `mech/letterTasks.test.ts` (Gegenprobe mit Zahlen und eigener Rechnung, Gleichungen mit `parseLatex` zurückgelesen,
  Grenzfall und Überlagern mit `solveFrame`, Einheiten, Seile, Fehler, Karten, Bilder, Bausteine, Abwechslung),
  `mech/letterFree.test.ts`.
- Spielwiese „Last verschieben“ (Schritt 1b-3): `mech/playground.ts`, sechs Spielwiesen `PLAYGROUND_IDS` (`kraft`, `schraeg`,
  `moment`, `strecke`, `einspannung`, `lager`), je ein `Spec` (Balken zur Stelle `beamAt`, Stellen in Schritten von 0,1 m,
  Start, bewegliches Teil `move`, Aufträge). `buildPlayground` rechnet jede Stellung im Voraus (`PlaygroundFrame`: Balken,
  Lagerkräfte genau, `plan` = Tragwerk mit `move`, `body` = wirkliche Kräfte mit `forceScale`/`momentScale` (größte Kraft
  bzw. größtes Moment der Spielwiese = 1), Lagerkräfte mit `value` und als `label` nur dem Betrag (ein Name am Pfeil hieße
  „so angenommen“, docs/MECHANIK.md „Vorzeichen“), `resultants` = Ersatzkraft $F_q$, `dims: []`; `values` mit Namen und
  Vorzeichen, „nach unten: andersherum als angenommen“; `equations` mit `momentEquation`, `eqTex`, `solveEq` aus
  `lagerTasks.ts`, gerundet auf zwei Stellen mit `\approx` nur beim verschobenen Lager). `marks` = Balkenenden, Lager, feste
  Last: `snapPosition` rastet dort ein (0,12 m). Aufträge `PlaygroundGoal`: `reach` (Stellungen `at`, genau die, an denen es
  gilt) oder `visit` (beide Enden), `goalReached`. Zeichnen: `BeamStatics` in `ui/draw/StaticsFigure.tsx` mit `move` (Farbe
  `--color-accent-600`, `data-move`), `forceScale` (`scaledReaction`: Pfeil in wirklicher Richtung, `data-dir` plus/minus,
  null ohne Pfeil; senkrecht nach unten zieht er am Balken), `resultantShape` (gestrichelt), ohne Maßkette 150 statt 178
  hoch; Maßketten-Zahlen der Spielwiese, die zusammenstoßen, entfallen (`fittingDims`). Seite `ui/mech/PlaygroundPage.tsx`
  (`#/spielwiese/tm-lager`, `playground` am Thema im Katalog, Kachel in `ActivityScreen.tsx`): Ziehen im Bild über
  `beamXAt` (`ui/draw/staticsLayout.ts`), Regler mit „−“/„+“, „reach“ wird erst abgehakt, wenn die Stellung 450 ms stehen
  bleibt (sonst hakte schnelles Ziehen alles ab). Nichts wird gespeichert. Tests: `mech/playground.test.ts` (Gleichgewicht
  mit Kommazahlen, Werte und Gleichungen zurückgelesen, Bilder maßstäblich, Aufträge mit eigener Rechnung, Zahlen der
  Erklärungen, Aussagen der Erklärungen, Sog, KaTeX), Browser-Test in `e2e/mechanik.spec.ts` (Regler, „+“, Ziehen,
  Pfeilrichtung, Aufträge).
- Freischneiden (Schritt 2a): Tätigkeit `tm-frei` (`MECH_FREI`, orange, Bild `freebody`, vor `tm-lager` im Katalog, Ordner der
  Lernkarten `mechanik` geteilt, darum Farbe des Gebiets über `cardsTone`), Bausteine `lagerarten`, `seilefedern`, `kontakt`
  (Codes 59 bis 61, Gruppe `tm-schnitt`, `FREI_BLOCKS`, `FREI_PLAYABLE_COMBOS` Stufen 1 bis 3, in Stufe 3 auch Paare), freier
  Modus seit Schritt 2b-2 (`free: true`, `freeHint`, `prepareFreiFree`, siehe unten). `mechEngine.ts`: `buildMechTask` baut bei Nummern mit diesen Bausteinen eine
  Aufgabe zum Freischneiden (auch für Lernkarten), `planFreiTask`, `freiForm`, `nextFreiSeed` (ein Baustein je Aufgabe).
  `mech/freeBody.ts`: Anschluss `Joint` (`fest`, `los` auch schräg mit `tilt`, `einspannung` mit `wall`, `pendel`, `seil`,
  `feder`, `kontakt` mit `surface` flat/slope/wall, `kante`, `rolle` = Seil über eine feste Rolle als Last), `dir` = Richtung der
  einen Kraft (Druck auf das Teil bzw. Zug zum anderen Ende), `into` = Richtung ins Teil; `correctArrows` (Namen wie im Skript,
  Feder $F_F$, Berührung $F_B$), `wrongVariants` (typische Fehler, nie gleichwertig: `jointKey` = Wirkungslinie bei frei
  wählbarer Richtung, Richtung bei Seil und Berührung), `validModel` (mit `solveFrame`: |det| ≥ 0,3, Seil zieht, Berührung
  drückt), `figSupport`, `figReaction`, `figLoad`. `mech/freeBodyTasks.ts`: Gestalten `balken`, `winkel` (ab Stufe 2), `mast`
  (Einspannung), `schraeg` (Wand, Kante), Lasten mit Beträgen nur für die Gültigkeit, Spiegeln danach, Namen der Lager von links
  A, B, der Lasten danach (`nameLoads`); Schritte `kraefte` (Ausschnitt `detailFigure`), `wertigkeit` (Stufe 1, Fehler
  `tm-frei-wertigkeit` ohne die Zahl), `bild` (Stufe 2, ganzes `freeBodyFigure`, `pictureColumns: 1`); Antworten neutral
  beschrieben (`describe`, `describeWhole`); Form `tm-frei|Stufe|Baustein|Fall|Gestalt|gespiegelt|Lasten` mit Lage der Last in
  Dritteln. Ergebnis: `resultStatics` mit `release` (alle Lager) für „Lager lösen“. Elf Fehler `tm-frei-…` (eigener Katalog
  `tm-frei`), Karten `tm-freischneiden`, `tm-wertigkeit`, `tm-glatt` (dazu `tm-frei-rolle` auf `tm-rolle`). Tests:
  `mech/freeBodyTasks.test.ts` (Freikörperbild aus der Lagertabelle mit der Richtung aus dem Bild, Gleichgewicht mit Cramer,
  falsche nie gleichwertig, Flächen schneiden das Teil nicht, Fehler, Karten, Abwechslung), Browser-Test in
  `e2e/mechanik.spec.ts`.
- Stufe 3 (Schritt 2b-1): `makeScene3` in `freeBodyTasks.ts` (Gestalten `PLANS3` je Hauptbaustein mit Gewicht: `geo3Fest`
  Festlager und ein besonderer Anschluss, wahlweise Seil über eine Rolle `ropeAt` (schräg weg vom Anschluss) oder Gewicht $G$
  in der Mitte; `geo3Drei` drei einwertige Lager, das mittlere bei 2 m bis L − 2 m schräg zum ferneren Ende; `geo3Leiter`
  schräger Balken mit $G$; keine Einspannung). Bausteine `blocksOf` aus den besonderen Anschlüssen (`BLOCK_OF`), ein Fehler am
  Festlager nimmt „Lager“ dazu, höchstens zwei. `FreiScene` hat `rope` (Seil über die Rolle, Name = nächster Buchstabe nach
  den Lagern), `blocks`, `slip`; `special` = Anschluss mit dem falschen Pfeil. Falscher Pfeil aus `singleSlips` (`freeBody.ts`:
  Fehler, bei denen genau ein Pfeil anders ist, ersetzt mit gleichem Namen oder ein Moment dazu; `sameArrow` wie `jointKey`),
  nie längs des Teils mitten auf dem Teil (`alongPart`). `buildLoads` mit `LoadExtras` (nur Stufe 3: `first`, `busy`, `ups`,
  `wide` = schräge Kräfte 1,5 m weg von anderen Lasten); ohne sie wie Schritt 2a (alte Nummern unverändert). Schritte
  `arrowStep` (Id `pfeil`, Bild `statics` = Freikörperbild mit dem Fehler, Antworten alle Pfeile mit `Choice.arrow`, erst
  Lagerkräfte, dann Lasten sortiert; falsche Wahl ohne Fehlerregel mit `rightWhy` „$X$ stimmt. …“, verrät den falschen nie) und
  `detailStep(…, shown)` (der gezeigte Fehler unter den falschen Bildern). Karte `tm-pruefen` (Stufe 3). `nextFreiSeed` zieht
  in Stufe 3, bis alle Bausteine angekreuzt sind (`freiTaskBlocks` baut dazu die Aufgabe). Tests: Stufe 3 in
  `freeBodyTasks.test.ts` (genau ein Pfeil gegen die Lagertabelle falsch, Antworten, Folgeschritt, nicht längs des Teils,
  Bausteine, Richtungswörter), Browser-Test mit Antippen an echten Stellen (`tapPoint`).
- Bilder seit Schritt 2a (`PlanarFigure.tsx`): Lager `feder` (Zickzack, Boden oder Decke am anderen Ende), `kontakt` (glatte
  Fläche mit „glatt“, schräg als Keil mit Winkel unten, `corner` = Kante eines schraffierten Klotzes); `compact` (Bild als
  Antwort: ohne Maßketten und Achsenkreuz, Namen kleiner, `data-testid="statics-choice"`); `release` mit Knopf „Lager lösen“
  (`data-testid="release-play"`, `data-release` running/done; Lager verblassen, Lagerkräfte wachsen, Namen zuletzt; bei
  „Bewegung reduzieren“ sofort fertig); Bilder höchstens 1,35-fach (Antwort 1,1-fach) und höchstens 320 px (150 px) hoch;
  Name der senkrechten Lagerkraft auf der Seite ohne schräg abwärts laufenden Stab; Punktname außerhalb eines Drehpfeils.
  Seit 2b-1: Ein Pfeil, der auf einem Stab läge (`along`), steht auf der anderen Seite des Punkts (`pushes`, auch für die
  Punktnamen in `occupied`); Antippen über `ArrowTap` (`tap` an `StaticsFigure`): unsichtbare Flächen `TapAreas` mit
  `data-tap` (Ringe, Streckenlasten, Namen, darüber die Pfeile), `found` färbt den gefundenen Pfeil rot (`data-found`).
- Frei „Pfeile setzen“ (Schritt 2b-2): `mech/arrowFree.ts`. `arrowJoints` (Stufe 1 nur `scene.special`, sonst `allOf` nach
  Namen), `jointLines` je Anschluss: waagrecht `h`, senkrecht `v`, schräg die eigene Linie `eigen` (`j.dir`), quer dazu `quer`
  (bei der Kante längs des Balkens), bei glatter Berührung `teil` (`acrossPart`, aus `freeBody.ts` exportiert); doppelte Linien
  fallen weg, dazu immer das Moment. Möglichkeiten `A:h`, `A:m` … (`ArrowOption`: Wort mit `$\perp$` bzw. `$\parallel$`,
  Vorlesetext, zwei Sinne `first` und andersherum: erster nach oben bzw. rechts, bei einseitigen Anschlüssen (Seil, Rolle,
  Berührung, Kante) je Aufgabe zufällig, Zufall `tm-pfeile:Stufe:Nummer:Anschluss:Linie`). Namen der gesetzten Pfeile (`forceLabels`): Festlager und Einspannung $F_{Ax}$, $F_{Ay}$; einwertig mit einer
  Kraft wie im Skript ($F_B$, $S$, $F_F$, $G$), mit mehreren $F_{Bx}$, $F_{By}$, doppelte mit Strich. Seite im Bild
  (`halfLine` je Linie, für beide Richtungen gleich, `styleOf`): auf der Seite des Lagers (`outOf`), quer dazu weg von der
  Mitte (genau in der Mitte zur Seite des ersten Sinns), nie auf dem Teil, wenn es eine andere Seite gibt (`onPart`). `arrowFigure`: Lager mit Pfeil in `ghosts`, Seil über die Rolle in `ghostLoads`, alle möglichen Pfeile in
  `reserve`, Momente im Uhrzeigersinn mit `cw`. `judgeJoint` je Anschluss: leer, richtig oder Fehler (Einspannung: weniger als
  zwei Kräfte `tm-frei-vergessen`, ohne Moment `tm-frei-einspannung`; sonst Moment `tm-frei-moment`; Festlager mit einer Kraft
  `tm-frei-vergessen`; einwertig: zwei Kräfte `tm-frei-zwei`, falsche Linie `tm-frei-rolle` (Rolle senkrecht nach unten) bzw. `tm-frei-ecke`
  (Kante senkrecht, Berührung senkrecht zum Teil) bzw. `tm-frei-richtung`, falscher Sinn `tm-frei-seil-druck` bzw.
  `tm-frei-eigene`). `checkArrowChoice`: falsch („Er steckt in $B$“, nur falsche Gruppen markiert, bei mehr als zwei Kräften „sogar drei“),
  sonst nichts gesetzt (zählt nicht), „Bisher richtig“ mit leeren Anschlüssen (markiert), richtig mit Erklärung und Satz zu
  andersherum angenommenen Kräften und Momenten.
  `prepareArrowTask`: `FreeTask` mit `arrows`, `checkArrows`, `instruction`, `solution` (je Anschluss ein Schritt mit
  `detailFigure`). Oberfläche: `ui/draw/ArrowPalette.tsx` (allgemein, Kacheln `data-option`, `data-state`, Gruppen `data-group`,
  `data-marked`), `FreeTaskScreen.tsx` zeigt `arrows.figure(choice)` statt des Bilds der Aufgabe („Dein Freikörperbild“).
  `PlanarFigure.tsx`: `ghosts`/`ghostLoads` blass (0,3) ohne Beschriftung, aber mit Platz; `reserve` nur im Ausschnitt; Namen der
  Punkte dann wie ohne Pfeile, außer auf einer Strecke aus `reserve` (`segs`); Pfeil auf einem Stab mit hellem Rand (`casing`)
  und Namen daneben; `data-theta` an Kräften, `data-cw` an Momenten. Tests: `mech/arrowFree.test.ts` (Gegenprobe mit der
  Lagertabelle aus dem Bild der Aufgabe, Wörter der Kacheln gegen die Lage im Bild, jede Wahl an einem Anschluss gegen die
  Tabelle und der genannte Fehler gegen das Gesetzte, jeder Fehler des geführten Modus wird genau so erkannt, erster Sinn
  bei Seil und Berührung etwa halb richtig, Bild und Seite der Pfeile, Lösungsweg), Browser-Test in `e2e/mechanik.spec.ts`.
- Stufe 4 (Schritt 2c-1, zwei Teile mit Gelenk): `mech/freeBodyParts.ts`, Baustein `gelenke` (`PARTS_BLOCK`, Code 63, Gruppe
  `tm-teile`, nur Stufe 4; `FREI_PLAYABLE_COMBOS[4]` mit den Bausteinen der besonderen Lager, auch drei). `mechEngine.ts`:
  `buildFrei` (ab Stufe 4 `buildPartsTask`), `nextFreiSeed` ab Stufe 3 bis alle Bausteine angekreuzt; frei seit Schritt 2c-3 (unten). Gestalten `PLANS4` (`geoEinspannung`, `geoDrei`, `geoHaengt`, `geoRahmen`,
  `geoBogen`, `geoMast`; Teil 0 links, Lager mit Teil `PJoint`), Lasten `placeLoad` (je Teil mindestens eine, nicht näher als 1,5 m
  am Gelenk und an einer Einspannung, 1,25 m am Festlager, sonst 1 m; Streckenlast 1 m vom Gelenk; schräg nur auf Stäben ab 3,5 m),
  Spiegeln tauscht die Teile. `solveParts`: sechs Gleichungen (Gelenkkräfte positiv an Teil 0, gegengleich an Teil 1), `cond` =
  |det| nach Normieren, gültig ab `PARTS_COND_MIN` 0,005, Seil und glatte Fläche über 0,2. `PartsScene`: `positive` (Teil mit
  Gelenkkräften in Achsrichtung), `asked` (Schritt 2), `gap`/`pieceGap` (`gapFor`: Lücke ≥ `GAP_PX` 90 Bildpunkte mit
  `figureScale` aus `planarFigure.ts`, denselben Maßstab nutzt `PlanarFigure.tsx`). Bilder: `partsSceneFigure` (mit `hinges`),
  `wholeFigure` (`inner`: Fehler mit Gelenkkräften), `partsFigure` (rechter Teil um `gap` verschoben, `hinge`-Modus `richtig`,
  `gleich`, `moment`, `einteil`), `piecesFigure` (Stücke am Gelenk). Schritte `ganz`, `gelenk` (Bild der Frage `statics`), `teile`;
  falsche Bilder über `pickWrongs` mit Schlüssel `sceneKey`; Fehler `PARTS_RULES` (`tm-frei-innen`, `-gleich`, `-gelenk-moment`,
  `-ein-teil`), Karte `tm-gelenk`. `PlanarFigure.tsx`: `hinges` als Ring `data-hinge`, Reaktion `beside` (Name neben der Mitte,
  auf einem Stab auf der anderen Seite), `large` (Antwort bis 1,25-fach, 200 px hoch, 340 px breit). Tests:
  `mech/freeBodyParts.test.ts` (Gleichgewicht mit eigenem Gauß aus den Bildern, Lagertabelle je Teil, gegengleich, Bedeutung der
  Bilder, Lücke in Bildpunkten, Bausteine, Abwechslung), Browser-Test in `e2e/mechanik.spec.ts`. Seit 2c-1 halten schräge Kräfte
  auch in Stufen 1 und 2 1,5 m Abstand (`crowded` in `freeBodyTasks.ts`).
- Stufe 5 (Schritt 2c-2a, drei Teile): `mech/freeBodyThree.ts` (`buildFrei`: Stufe 5 `buildThreeTask`, Bausteine wie Stufe 4,
  `FREI_PLAYABLE_COMBOS[5]`). Kette Teil 0 – Gelenk G – Teil 1 – Gelenk H – Teil 2 (Gelenk i zwischen i und i + 1), Gestalten
  `geoGerber` (Muster p1 bis p5), `geoMast3`, `geoRahmen3`, je fünf Lagergrößen; `solveChain` (3n Gleichungen, `THREE_COND_MIN`).
  Streckenlast über dem Gelenk `placeSpan` (`loadPart` −1, `span` = Gelenk, rechteckig, a ≠ b), `spanPiece` teilt sie.
  `positive` je Gelenk. Schritte `ganz`, `teil-0` bis `teil-2` (`partFigure` je Teil, `statics` = `pieceFigure` des Teils davor,
  `fillWrongs` mit sicher „gleich“ und `tm-frei-strecke-gelenk`, `partKey`: Gelenk zum Teil danach frei). Ergebnis
  `separatedFigure` mit `width` (Maßstab des Tragwerks, Bild breiter; `figureScale(…, width)`, in `PlanarFigure.tsx` bis 600 px).
  Karte `tm-gelenke-drei`, Fehler `THREE_RULES`. Tests `mech/freeBodyThree.test.ts` (Gleichgewicht aus dem Ergebnisbild, Teile
  gegen das Ergebnis, Fehlerbilder, Streckenlast), Browser-Test in `e2e/mechanik.spec.ts`.
- Walzen und Stehleiter (Schritt 2c-2b): `mech/freeBodyPair.ts`, `buildFiveTask` (in `buildFrei`): `isPairRef` (Zufall
  `tm-frei5-art:<Nummer>`, `PAIR_SHARE`, nie mit `lagerarten`) baut `buildPairTask`, sonst die Kette. `PairScene`: Teil 0 untere
  Walze bzw. linker Schenkel, `discs`/`segs`, Verbindungen `PairLink` (`gelenk`, `seil` a→b, `kontakt` mit `theta` = Kraft auf Teil
  1); `solvePair` (6 Gleichungen, 4 bzw. 5 Unbekannte, Rest ≤ 10⁻⁴ wegen der Rundung von `P`). Bild: `PlanarFigure.discs` (Kreis,
  `data-disc`, Namen der Berührpunkte innen), `ties` (Seil zwischen Teilen, `data-tie`), glatte Berührung mit `face` (lange Fläche,
  `Hatch`, `data-face`); `scalePoints` in `planarFigure.ts` für Engine und Bild gleich. `linkArrows` mit `LinkMode`, Fehler `linkRule`;
  Ergebnis rückt Teil 1 um `gap` weg (`sideOf`). Fehler `PAIR_RULES` (`tm-frei-walze`), Karten `tm-walzen`, `tm-stehleiter`. Tests
  `mech/freeBodyPair.test.ts` (Gleichgewicht aus dem Ergebnis über Normalgleichungen, Kräfte durch die Mittelpunkte, Tabelle, Fehler).
- Frei an mehreren Teilen (Schritt 2c-3): `mech/arrowParts.ts`, `prepareFreiFree` ab Stufe 4. `modelOf` macht aus Parts-, Three- und
  PairTask ein `Model` (Teile verschoben wie im Ergebnisbild, Lasten je Teil, Streckenlast über dem Gelenk schon geteilt mit
  `partLoads`). Gruppen `Slot`: Lager wie in Stufen 1 bis 3 (`linesFor` mit dem Wort des Teils; `onDisc`: falsche Linie an einer
  Walze `tm-frei-richtung`), je Verbindung zwei Schnittufer, Id `G@0` (Name@Teil): Gelenk waagrecht, senkrecht, Moment; Berührung
  zweier Walzen dazu ⊥/∥ Berührfläche, Seil zwischen Schenkeln ∥/⊥ Seil; `ArrowGroup.section` = Überschrift je Teil
  (`ArrowPalette.tsx`). `judgeSlots`: Gelenk mit Moment `tm-frei-gelenk-moment`, eine Kraft `tm-frei-vergessen`, x oder y gleich
  gerichtet `tm-frei-gleich` (beide markiert); Berührung falsche Linie `tm-frei-walze`, Seil `tm-frei-richtung`; falsche Richtung bei
  richtigem Gegenüber `tm-frei-gleich`, sonst `tm-frei-eigene` bzw. `tm-frei-seil-druck`; ein leeres Schnittufer, wenn sonst alles
  gesetzt ist, `tm-frei-ein-teil`, sonst „Bisher richtig“. Seite der Pfeile `halfLineAt` je Teil (an Verbindungen weg vom Teil).
  Lösungsweg = Schritte des geführten Modus. `PlanarFigure.tsx`: Bilder mit `width` > 250 mindestens `WIDE_MIN` (460 px), am Handy
  seitlich wischbar (`statics-scroll`, Hinweis). Tests `mech/arrowParts.test.ts` (Tabelle und Lage aus dem Bild der Aufgabe).
