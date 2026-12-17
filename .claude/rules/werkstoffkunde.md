---
paths:
  - "src/engine/wk/**"
  - "src/engine/explain/wkCards.ts"
  - "src/ui/wk/**"
  - "e2e/werkstoffkunde.spec.ts"
  - "docs/PLAN-M5.md"
  - "docs/WERKSTOFFKUNDE.md"
  - "docs/REGELN-WERKSTOFFKUNDE.md"
---

# Notizen: Werkstoffkunde (M5, Spur D)

Plan: docs/PLAN-M5.md, Inhalte in eigenen Worten: docs/WERKSTOFFKUNDE.md (Kapitel 1 bis 9; 10 bis 15 erscheinen noch),
feste Regeln für alle Inhalte: docs/REGELN-WERKSTOFFKUNDE.md (Quellen, Schreibweise, Daten, Festlegungen, was nicht
abgefragt wird, Toleranzen, Denkfehler nur als falsche Antwort, Ergänzungen erst ab Vertiefung). Automatische Sitzungen
haben die Skripte nicht: nur aus diesen Dateien schreiben, Unklares als Frage in den Plan.

- Fach `werkstoffkunde` in `ui/catalog.ts` wie Chemie (Fach → Gebiete → Themen → Unterthemen → drei Stufen, `levelNames`,
  `mix`), sieben Gebiete mit Ids `wk-…` (Farben wie im Plan: cyan, orange, violett, rosé, smaragdgrün, blau, himmelblau);
  Gebiete ohne spielbares Thema stehen auf der Seite des Fachs unter „Demnächst“, Themen ohne Stufe blass mit „kommt bald“
  (`comingSoon`). Themen-Ids `wk-…` (`isWkCourse`, `isQuizCourse` umfasst Chemie, Physik und Werkstoffkunde), Engine über
  `ui/courseEngines.ts`, gezieltes Üben über `wkFinder` in `ui/practice.ts` (`wk/focus.ts`). Bilder der Gebiete in
  `ui/AreaIcon.tsx`: `materialTree`, `testing`, `material` (Gitter), `phaseDiagram`, `grains`, `furnace`, `polymer`.
- Engine `src/engine/wk/` auf der allgemeinen Engine für Wissensfragen und Rechnungen (`engine/quiz/topicEngine.ts`,
  `quiz/calc.ts`): `engine.ts` (`WK_TOPICS`, `WK_CALCS` mit Vorsilbe des Zufalls „wk“, `WK_CALC_SHARE` 0,25: viel Wissen,
  wenige Rechnungen; `wkCourseEngine`, `wkCardExample` für Lernkarten), `bank/<thema>.ts` (Nummern Stufe · 100 + n, Ids
  `wk-g-…` für die Werkstoffgruppen), `misconceptions/<thema>.ts` (Name und falsche Aussage, Ids `wk-mis-…`) und
  `<thema>Why.ts` („Warum ist das falsch?“; verrät nie die Antwort einer Frage, in der der Denkfehler vorkommt, sonst
  eigene `why` an der Antwort), `errorRules.ts` (Rechenfehler `wk-…` mit `course`, im Fehlerkatalog `errorCatalog.ts`
  unter dem Thema), `generators/shared.ts` (`WkGenerator` wie Chemie mit `example`, `wkChoices`), `generators/<thema>.ts`.
- Kennwerttabelle `wk/materials.ts` (Regeln §3): seit Schritt 1a Dichte (g/cm³, drei Ziffern) und Schmelztemperatur der
  reinen Metalle mit Platz im Baum (`eisen`, `leicht`, `schwer`) und `forCalc` (nur Werte außerhalb von 4 bis 6 g/cm³, kein
  Zinn). Quelle CRC Handbook; in Schritt 1b mit dem Periodensystem von PubChem abgeglichen (CSV unter
  `pubchem.ncbi.nlm.nih.gov/rest/pug/periodictable/CSV`, Dichte in g/cm³, Schmelzpunkt in K): gleich bis auf Kupfer (8,933
  gegen 8,96, App bleibt bei 8,96). Die PubChem-Werte stehen als Gegenprobe in `materials.test.ts`.
- Bilder (Schritt 1b) `wk/figures.ts`, gezeichnet von `ui/wk/WkFigure.tsx` (SVG, Farben über `accent-*`, `zinc-*` und
  `--vec-*`, hell und dunkel; Breiten von Texten geschätzt mit `textWidth`): Ids `wk-baum` (voll mit Beispielen) bzw.
  `wk-baum:<Knoten|Werkstoff|Symbol|?Knoten>,…` (Weg hervorgehoben, Werkstoffe als Marke am Zweig, bei Marken an mehr als
  zwei Zweigen nur die Marken; `?Knoten` verdeckt, darunter muss alles verdeckt sein), `wk-dichte[:Symbole,Zahl,kg]` (Achse
  bis 12 bzw. 20 g/cm³, Beispiele der Vorlesung `TREE_EXAMPLE_METALS`, Wasser, Marke der Aufgabe über `densityFigureId`,
  zweite Reihe in kg/m³; Eisen immer grau), `wk-zeit[:ueberlappung]` (zwei Reihen, `from`/`to` von 0 bis 1 nur für die
  Reihenfolge, keine Ziffern in Texten). `ui/FigureById.tsx` wählt nach `isWkFigureId` zwischen Werkstoffkunde und Chemie
  (Frage `figure`, Ergebnis `resultFigure`, Karte `figures`); Wissensfragen tragen `resultFigure` (seit 1b in
  `quiz/types.ts`, weitergereicht von `quiz/plan.ts`). Bilder stehen im Ergebnis und auf Karten, nicht unter der Frage
  (sie verrieten dort die Antwort). Tests `wk/figures.test.ts` (jede Id ergibt ein Bild, Bild passt zur Antwort: Marken
  unter dem Zweig der Antwort, Weg wie die Reihenfolge, Seite der Grenze, Reihenfolge der Dichten und Zeitalter, Marke bei
  der Dichte der Rechnung); `chem/figures.test.ts` prüft Karten aller Fächer über beide Auflöser.
- Thema „Werkstoffgruppen“ (`wk-gruppen`, Schritt 1a): Unterthemen `einteilungen`, `leicht-schwer`, `einsatz`,
  `geschichte`; 48 Wissensfragen (16 je Stufe; Auswahl, „Wähle alle richtigen“, Zuordnen, Ordnen), 32 Denkfehler.
  Rechnungen erst ab Vertiefung (Ergänzung): `dichte` (Vertiefung: Masse und Volumen in g und cm³, kg und dm³ oder kg und
  m³ mit Umrechnen in g/cm³, dann Leicht- oder Schwermetall), `dichte-mass` (Klausurniveau: Volumen aus den Maßen in mm
  von Platte, Würfel oder Rundstab mit wechselnden Namen, Dichte, Einteilung), `bronze` (Anteil des Zinns aus dem
  Massenverhältnis Cu : Sn wie 9 : 1, 7 : 1, 4 : 1, 7 : 2 und Zinnmasse; Klausurniveau zusätzlich rückwärts: wie schwer
  höchstens mit dem vorrätigen Zinn). 13 Rechenfehler (Kehrwert, Produkt, Einheit nicht umgerechnet, Grenze bei Wasser,
  kg/m³ falsch herum, kg nicht in g, Volumen mit dem Faktor einer Länge oder Fläche, durch eine Million, Kreisfläche mit d, Verhältnis als Anteil, Anteile vertauscht,
  mit dem Anteil malgenommen, nur das Kupfer). Die falsche Einteilung „Grenze bei Wasser“ steht ohne Einheit da („2,7 > 1“),
  sonst wäre die richtige Antwort oft die kürzeste (Ratefallen-Test); aus demselben Grund gibt es bei Volumen und Umrechnen
  auch einen zu kleinen falschen Wert (sonst wäre die richtige Zahl immer die kleinste). Kein Eisenguss in der Eisenzeit, keine Jahreszahlen
  der Zeitalter (Regeln §5).
- Lernkarten `explain/wkCards.ts` (Ordner je Thema, `wk-gruppen`): Wissenskarten mit Text-Beispielen (`chemTask`) und
  Karten mit Rechnungen des Baukastens (`{ wk: { course, kind, level, seed, sub } }`, `isWkExample`, gezeigt von
  `WkExample` in `ui/cards/CardBody.tsx`). Jeder Denkfehler und Rechenfehler steht auf einer Karte.
- Tests: `wk/gruppen.test.ts` (Sammlung nach den Regeln von Chemie, verbotene richtige Antworten, Rechnungen mit
  Gegenrechnung aus den Angaben der Aufgabe, falsche Werte mindestens 6 % daneben, Katalogbeispiele je Rechenfehler, jeder
  Fehler kommt vor und steht auf einer Karte, gezieltes Üben, Abwechslung: unter 200 Rechnungen einer Stufe mindestens
  60 Formen, keine öfter als 10-mal), `wk/guessing.test.ts` (Ratefallen wie Chemie und Physik), `wk/materials.test.ts`;
  Browser-Test `e2e/werkstoffkunde.spec.ts`.
- Zweistoffsysteme (Schritt 2a) `wk/phaseDiagram.ts`: System aus Eckdaten je Typ (`immiscible`, `lens`, `eutectic`,
  `eutecticSolubility`, `peritectic`; c in Gew.-% B, T in °C, `tMin`/`tMax` = gezeigter Bereich, `source` nur bei echten).
  Linien sind `Curve`s: c als Funktion von T zwischen zwei Punkten mit Wölbung `bow` (|bow| < |Δc| hält sie monoton;
  `cAt`, `tAt` per Halbieren); Waagrechten eigen (`HorizontalLine`). Felder bestehen aus waagrechten Bändern (je Band eine
  linke und rechte Linie, Achsen als senkrechte Curves); Phasen von links nach rechts = Enden der Konode, `display` mit der
  Schmelze zuerst für den Namen. `stateAt` (null auf jeder Linie und Waagrechte, auch am Punkt P), `lever` (Arme a links,
  b rechts wie die Vorlesung), `eutecticStructure` (Primärkristalle und Eutektikum direkt unter T_E), `coolingEvents`
  (Knick an Liquidus und Solidus, „schwach“ an der Solvus, Haltepunkt auf Waagrechten und bei reinen Stoffen),
  `labelSpots` (größtes Rechteck im Raster, dann in die Mitte des Felds gerückt), `defaultPoint` (unter dem Namen des ersten
  Felds mit Schmelze und Kristallen). Echte Systeme vereinfacht: Fe-Pb, Cu-Ni (Schmelztemperaturen aus `materials.ts`),
  Bi-Cd (146 °C bei 40 % Cd laut tec-science und DoITPoMS; Schmelztemperaturen 271 und 321 °C in der Zusatztabelle
  `PHASE_DIAGRAM_MELTING` in `materials.ts`, `meltingPointOf`; Dichte und Abgleich mit PubChem fehlen noch), Ag-Cu (NIST: 779 °C, 28,4 % Cu, Grenzen 8,3 und 92,5 % Cu; die
  Grenzen bei 400 °C schematisch); je Typ zwei erfundene `ab-…`. Zahlen zu Konode und Anteilen auf Karten nur bei
  erfundenen Systemen; das Diagramm zum Anfassen sagt bei echten „Werte aus dem vereinfachten Bild abgelesen“.
- Bild „Zustandsdiagramm“ (Schritt 2a): Ids `wk-zd:<System>[,leer][,p<c>@<T>][,konode][,anfassen]` und `wk-zd:typen`
  (Umschalter mit `TYPE_EXAMPLES`) in `wk/figures.ts` (ungültig: Punkt auf einer Linie, Konode ohne Zweiphasenfeld; „leer“
  verrät den Typ in Unterschrift und Beschreibung nicht, echte Systeme verraten ihn über den Namen: für Typfragen nur
  erfundene). Gezeichnet von `ui/wk/PhaseDiagram.tsx` (SVG 340 × 230; Felder: Schmelze `accent-50`, Schmelze und
  Kristalle `accent-100`, eine feste Phase weiß, zwei feste `zinc-100`; Liquidus `--vec-a`, Solidus `--vec-r`, Solvus
  `--vec-c` gestrichelt, Waagrechten `zinc-700`, ohne Beschriftung alles `zinc-700`; Legende „Linien“; Konode `--vec-b`
  mit Loten im Modus zum Anfassen; Namen der Felder über der Konode mit Rand). Zum Anfassen: Schieberegler „Legierung“
  (0 bis 100 %, Schritt 1) und „Temperatur“ (Schritt 5 °C), Anzeige `phase-readout` (Feld, Konode, Anteile; auf einer
  Linie bzw. Waagrechte ein Hinweis; bei 0 und 100 % der reine Stoff). `data-system`, `data-field`, `data-label` für Tests.
- Lernkarten-Ordner eines Themas, das noch kommt, erscheint unter „Lernkarten“, sobald es Karten hat (`CardsScreen.tsx`;
  seit 2a „Zustandsdiagramme lesen“, Katalog: `comingSoon` mit `cards`). Karten `wk-zd-felder`, `wk-zd-konode`,
  `wk-zd-typen` in `explain/wkCards.ts` (Beispiele zum Ablesen rechnet `readingExample` mit der Engine).
- Tests: `wk/phaseDiagram.test.ts` (je System: Linien monoton, Bänder im Bereich ihrer Linien und lückenlos, Felder
  überdecken das Diagramm ohne Überlappung, Linienenden an besonderen Punkten, Anteile 0 bis 100 % mit Massenbilanz, auf der
  Grenze 100 %, auf Waagrechten kein Zustand; Gefüge unter T_E gleich Hebel darüber; Abkühlkurven je Typ; Eckwerte),
  Bildtests in `wk/figures.test.ts`, Browser-Test in `e2e/werkstoffkunde.spec.ts` (Ordner, Umschalten, Schieberegler).
- Thema „Zustandsdiagramme lesen“ (`wk-zustandsdiagramme`, Schritt 2b-1, `WK_ZUSTAND` im Katalog): Unterthemen `begriffe`,
  `typen`, `felder-linien`, `zustand-konode`, `abkuehlkurven` (ab Vertiefung), `peritektikum`; Anteil der Ableseaufgaben 0,5
  (`WK_CALC_SHARES` in `engine.ts`, sonst `WK_CALC_SHARE`). Wissensfragen `bank/zustand.ts` (Ids `wk-zd-…`, seit 2b-2 45 Fragen,
  Test verlangt mindestens 15 je Stufe; Zahlen darin aus `materials.ts`, den Molmassen der Chemie `elementMolarMass` und den
  Eckwerten `phaseSystemById`, nie von Hand), Denkfehler `misconceptions/zustand.ts` (`wk-mis-zd-…`, 48) mit `zustandWhy.ts`.
  Ableseaufgaben `generators/zustand.ts` nur mit erfundenen Systemen (`READING_SYSTEMS`; mit Punkt, Linie oder Konode ohne
  den unmischbaren Typ): `kurzname` (G), `typ` (G, V mit Schritt `merkmal`, `TYPE_FEATURES`), `feld` (G beschriftet, Punkt
  über die Achsen: falsche Felder aus `locateWrongs`; V unbeschriftet mit Punkt: `conceptWrongs`), `temperatur` (G, Beginn
  oder Ende der Erstarrung, `solidification`, `temperatureWrongs`), `linie` (V, Bild-Zusatz `l-<Linie>`, `lineWrongs`; nie
  „Soliduslinie“ als falsche Antwort bei einer Waagrechten), `konode` (V mit Punkt eine Phase, K erst Feld, dann beide
  Enden; `tieWrongs`), `abkuehlkurve` (V beschriftet, K ohne Namen; Folge wie „Knick → Haltepunkt“, `coolingText`,
  falsche aus `coolingWrongs`, Legierungen aus `coolingAlloys`), `deuten` (K: Typ, Feld, dann Konode oder Abkühlkurve).
  Punkte aus `readingSpots(system, drawn)` (5-%-Raster, über die Achsen 5 % und 6 % der Spanne Abstand zu Linien,
  eingezeichnet 2,5 % und 3 %); Antworten mindestens einen Strich auseinander (10 % bzw. `temperatureStep`); Antworten mit
  Feldern als Zeichen, Name in `caption`. Form mit Lage der Legierung (`links`/`rechts`). 29 Ablesefehler `wk-zd-…` in
  `errorRulesZustand.ts` (in `WK_ERROR_RULES`), je falsch gewähltem Typ (`typeRule`) und Linie ein eigener.
- Bild „Zustandsdiagramm“ seit 2b-1: Zusatz `l-<Linie>` (dick in `--vec-b`, `data-highlight`); ohne Beschriftung nennt die
  Vorlesehilfe das Feld des Punkts nicht. `temperatureStep(system)` in `phaseDiagram.ts` (Striche der Temperaturachse, auch
  für `PhaseDiagram.tsx`). 15 Systeme: je Typ drei erfundene `ab-…-1` bis `-3` und die vier echten.
- Lernkarten seit 2b-1 zusätzlich `wk-zd-begriffe` (Gültigkeit, Phase, Phasenregel $F = K - P + 1$, Kurznamen),
  `wk-zd-abkuehlkurve` (Beispiele aus `coolingLines`), `wk-zd-peritektikum` (mit intermetallischen Phasen); alle
  Denk- und Ablesefehler stehen auf den Karten des Ordners (seit 2b-2 sieben).
- Tests `wk/zustand.test.ts`: Sammlung, verbotene richtige Antworten, Ableseaufgaben mit unabhängiger Gegenprobe (Punkt im
  Umriss des Felds, Ende der Konode an der Feldgrenze, Abkühlkurve und Temperaturen durch Abtasten der Senkrechten),
  Katalogbeispiele je Ablesefehler, gezieltes Üben, Abwechslung (60 Formen unter 200 je Stufe); Browser-Test in
  `e2e/werkstoffkunde.spec.ts` („Zustandsdiagramme lesen (Schritt 2b-1)“, Aufgaben `1-10000`, `2-10001` usw.).
- Erstarrungsintervall (Schritt 2b-2, `intervall`, nur Klausurniveau, Unterthema `felder-linien`, im unbeschrifteten Bild):
  Schritt `ende` („An welcher Linie ist sie ganz erstarrt?“, Namen von Linien als Antworten, `endLineWrongs`: Liquidus,
  Solvus, die Waagrechte des Systems bzw. die andere Waagrechte; nie „Soliduslinie“, wenn das Ende eine Waagrechte ist),
  Schritt `intervall` (ΔT in K aus `readT` von Beginn und Ende; `intervalWrongs`: null bei Knick → Haltepunkt, T_rein − T_Sol,
  Spiegelbild, bis zur Solvus, bis zu einer Waagrechten, die nicht das Ende ist, T_Liq bzw. T_Sol statt der Differenz, +273,
  −ΔT; alle einen Strich auseinander, ΔT mindestens ein halber Strich; die Aufgabe nimmt die ersten drei, die leicht
  erkennbaren `EASY_INTERVAL_RULES` (+273, −ΔT) nur als Auffüller, mindestens ein anderer muss dabei sein). Die Erklärung von
  `ende` (`endReason`) nennt keine Temperaturen. Getrennte Temperaturfragen nach Beginn und Ende gingen nicht: Ihre falschen
  Antworten lagen fast nie einen Strich auseinander. Sechs Ablesefehler `wk-zd-ende-liquidus` (eigener, neutraler Text: der von
  `wk-zd-liquidus-solidus` verriete das Ende), `wk-zd-ende-solvus`, `wk-zd-ende-waagrechte`, `wk-zd-intervall-kelvin`,
  `wk-zd-intervall-null`, `wk-zd-intervall-temperatur` (35 insgesamt). Karte `wk-zd-erstarrung` („Erstarrungsweg und
  Erstarrungsintervall“, Beispiele aus `intervalLines`); Gegenprobe in `zustand.test.ts` durch Abtasten der Senkrechten.
  Seit 2b-2 hat der Ordner sieben Karten. Wissensfragen: „Warum ist das falsch?“ der allgemeinen Denkfehler verriet in 2b-2
  dreimal die Antwort derselben Frage; neue falsche Antworten deshalb mit eigener `why`, wenn der allgemeine Text passt.
- Im Bild antippen (Schritt 2c-1, allgemein: `Choice.spot`, `ui/guided/SpotTap.tsx`, Notiz in ui.md): Zustandsdiagramm mit
  Zusatz `nummern` (nur mit `leer` oder `farbig` = ohne Namen, Linien farbig mit Legende; `PhaseFigure.colored`,
  `numbered`), Nummern am Platz des Namens nach `fieldOrder(d)` in `phaseDiagram.ts` (Streifen von oben nach unten, darin
  von links nach rechts). `PhaseDiagram.tsx` zeichnet in einen Ausschnitt (`Frame`, `PhaseLayer`), damit es auch schmal neben
  der Abkühlkurve steht. Bild `wk-ak:<System>,c<c₀>[,leer][,nummern]` (`CoolingFigure`, `ui/wk/CoolingCurve.tsx`, Maße und Linienstile in `ui/wk/phaseGeometry.ts`, SVG 360 ×
  234): links das Diagramm mit der Senkrechten (`data-vertical`), rechts die Kurve aus `wk/coolingCurve.ts` (`coolingCurve`:
  Abschnitte `field` und `halt`, Raten 1 / 0,3 mit Schmelze und Kristallen / 0,6 bei α + β, Haltepunkt 0,45;
  `curvePoints`, `pieceShape` für die Vorlesehilfe, `pieceLengths` mit `COOLING_PLOT`, `pieceMarks` = Lage der Nummern
  rechts oberhalb des Abschnitts, beim Haltepunkt darunter links; mit Nummern ungültig, wenn ein Abschnitt kürzer als 22 ist
  oder zwei Nummern näher als 26, `minMarkGap`), alles in `--vec-b`; beschriftet Punkte an den Knicken (`data-event`) und
  darunter die Liste „Knicke und Haltepunkte“. `SpotMark` mit `hit` (Radius 12) nur an der Kurve; Nummern in Feldern lassen
  den Tipp an das Feld durch. Ableseaufgaben
  `generators/zustandTippen.ts` (`ZUSTAND_TAP_GENERATORS`, in `engine.ts` an `ZUSTAND_GENERATORS` angehängt): `tippen-feld`
  (G farbig ohne Peritektikum, V leer; nie unmischbar; V nie nach der Schmelze allein), `tippen-abkuehlkurve` (V beschriftet,
  K leer; nie der erste Abschnitt; Legierungen `tapCoolingAlloys`). Fehler je angetippter Stelle: `fieldMixup` (gesucht zwei
  Phasen, getippt eine davon: `zwei-statt-eine`; umgekehrt `nur-eine-phase`; Spiegelbild `seite`; über/unter T_E
  `waagrechte`; sonst `wk-zd-feld-verwechselt`), `pieceMixup` (Haltepunkt statt Schmelze und Kristalle
  `ak-halt-im-intervall`; zwei Felder auf V wie `fieldMixup` nur bei `waagrechte`, sonst wie auf K `fieldMixup`; alles andere
  und Unmischbarkeit `wk-zd-ak-abschnitt`); 37 Ablesefehler. Ergebnis der
  Abkühlkurven-Aufgaben und Karte `wk-zd-abkuehlkurve` zeigen `wk-ak:…`. Tests `wk/coolingCurve.test.ts` und Gegenproben in
  `zustand.test.ts` (Nummer im Umriss des gefragten Felds; Abschnitte aus der abgetasteten Senkrechten); Browser-Test „Im Bild
  antippen (Schritt 2c-1)“ (Aufgaben `1-10000`, `3-10010`; tippt über `elementFromPoint` in die Fläche).
- Beschriften (Schritt 2c-2, allgemein: `MatchRow.spot`; Oberfläche `ui/guided/SpotLabels.tsx`, statt des Bilds von `TaskScreen`, wenn
  alle Zeilen eine Stelle haben, `isLabelStep`: Bild, Kasten `label-picker` mit der gewählten Nummer und den Namen, Liste
  „Beschriftung“, „Prüfen“ wie beim Zuordnen; `SpotTap.active` färbt Nummer `accent-700`, Fläche `accent-100`, Streifen
  `accent-200`; nach dem Prüfen „Richtig wäre“, „Warum ist das falsch?“ und der Hinweis aus `alsoRight`; im Ergebnis „Nicht alles
  richtig beschriftet.“; „Die Frage kommt später noch einmal.“ nur noch bei Wissensfragen). Zustandsdiagramm mit
  Zusatz `linien` (nur mit `leer`, nicht mit `nummern`; `PhaseFigure.lineNumbers`): je Linie eine Nummer auf ihr aus `lineMarks(d)`
  in `phaseDiagram.ts` (Kandidaten bei 15 bis 85 % der Länge, mindestens `LINE_MARK_CLEAR` 13 von anderen Linien, Enden und
  besonderen Punkten, 11 vom Rahmen; Linien mit wenig Platz zuerst, dann möglichst weit von gesetzten Nummern; Abstand zweier
  Nummern mindestens `MIN_LINE_MARK_GAP` 26, sonst null; Reihenfolge wie `fieldOrder`). Abstände in Einheiten des Bilds über
  `PHASE_PLOT` (282 × 172 = `FULL_FRAME`, Test in `ui/wk/phaseGeometry.test.ts`); `linePoints`, `distanceToPolyline`.
  `PhaseDiagram.tsx` zeichnet Streifen entlang der Linien (`strip` 16, Farbe darunter, Tippfläche) und `SpotMark` mit `hit`.
  Ableseaufgaben `generators/zustandBeschriften.ts` (`ZUSTAND_LABEL_GENERATORS`, in `engine.ts` angehängt; nur
  `LABEL_SYSTEMS`: erfundene eutektische, mit Randlöslichkeit, peritektische; Linien nur `LINE_LABEL_SYSTEMS` ohne die eutektischen, dort
  verriete die einzige Waagrechte alles): `beschriften-felder` und `beschriften-linien`
  (V), `beschriften` (K, zwei Schritte, Form `beschriften-beide`), `beschriften-abkuehlkurve` (V beschriftet, K ohne Namen und
  mit mindestens vier Abschnitten; Namen der Abschnitte: Feld oder „Haltepunkt: $S \to \alpha + \beta$“, peritektisch
  $S + \alpha \to \beta$, unmischbar „A erstarrt“). Fehler wie beim Antippen mit vertauschten Rollen (`fieldMixup(d, Name,
  Feld)`, `pieceMixup(d, Name, Abschnitt, …)`), Linien `lineMixup` (gewählter Name: `wk-zd-linie-…`, Waagrechte für eine
  gebogene Linie: neu `wk-zd-linie-waagrechte`, 38 Ablesefehler). Waagrechte als „Soliduslinie“ ist richtig mit Hinweis
  (`alsoRight`, `engine/guided/match.ts` `isRightTarget`). Gezieltes Üben findet Fehler auch in Zeilen (`stepShowsError`).
  Gegenprobe in `zustand.test.ts` (`checkLabelStep`: Nummer im Umriss des Felds, Nummer auf einer Linie der richtigen Art,
  Abschnitte aus der abgetasteten Senkrechten, Haltepunkt mit der Umsetzung der getroffenen Waagrechten; Nummer der peritektischen
  Waagrechten zwischen α und β), Bildtests in `figures.test.ts`; Browser-Test „Beschriften (Schritt 2c-2)“
  (Aufgaben `2-10004`, `2-10010` peritektisch, `3-10010`; Nummern der Stufen 2 und 3 haben sich mit 2c-2 verschoben).
- Thema „Hebelgesetz und Gefüge“ (`wk-hebelgesetz`, `WK_HEBEL`, Schritt 3a-1): Unterthemen `hebel`, `phasen` (ab V), `gefuege`,
  `massen` (nur K), seit 3a-2 `weg` und `prozent` (ab V); Anteil der Rechnungen 2/3 (`WK_CALC_SHARES`). Fragen `bank/hebel.ts` (Ids `wk-hb-…`,
  seit 3a-2 15 je Stufe mit Zuordnen und Ordnen, Test verlangt 15; Zahlen aus Eckwerten wie `ab-rand-2` und aus `convert` in
  `prozent.ts`), Denkfehler `misconceptions/hebel.ts` (`wk-mis-hb-…`, 36) mit `hebelWhy.ts` (Texte
  bewusst neutral: Grenzfall prüfen, nicht die Lösung nennen), Rechenfehler `errorRulesHebel.ts` (`wk-hebel-…`, 13; `wk-hebel-unter-ueber` statt `wk-zd-seite` bei den Primärkristallen: unter- und übereutektisch gilt zu $c_E$, nicht zur Mitte). Rechnungen
  `generators/hebel.ts`: Lagen `leverCases(s)` (Punkte aus `readingSpots(s, true)` in Zweiphasenfeldern, Enden aus `stateAt` auf ganze
  Prozent gerundet, Arme mindestens `MIN_ARM` 3; dazu `below` E/P knapp unter der Waagrechten über α + β mit den Eckwerten),
  `structureCases(s)` (eutektische Systeme, 5-%-Raster, nicht näher als 3 an $c_E$ und den Enden), `pickCase` wählt erst System und
  Feld. Arten: `arme`, `anteil` (G), `verhaeltnis` (V, nicht im Feld α + β), `alpha-beta` (V; K mit Schritt `c-beta` aus „β löst x % A“,
  ohne Bild), `gefuege` (V nur fest unlöslich, Schritte `primaer` ohne Bild und `anteil-primaer` oder `anteil-eutektikum`; K mit
  Randlöslichkeit, alle drei), `masse` (K, `MASSES` in kg), `diagramm` (K: `tieStep` und `tieSpots` aus `zustand.ts`, jetzt exportiert,
  im Bild `leer`, dann der Anteil aus den gerundeten Enden). Falsche Werte über `tolerantWrongs` (6 %), nur positive; Verhältnis statt
  Anteil nur unter 100 %. Ergebnis immer Bild `wk-hebel:…,arme,anteile` mit beiden Anteilen im `resultText`.
- Bild „Hebel“ (Schritt 3a-1): Id `wk-hebel:<links>-<rechts>,<c>,<c₀>,<c>[,arme][,anteile]` (Enden S, alpha, beta, A, B, E = Eutektikum;
  E nie neben S), `leverFigureId`, `leverIdOf(lc)`, `structureFigureId(sc)`; `leverShare` rechnet Anteile als Bruch mit drei gültigen
  Ziffern und „=“ oder „≈“ wie die Rechnungen. Gezeichnet von `Lever` in `ui/wk/WkFigure.tsx` (SVG 340 × 112 bzw. 168; links
  `--vec-a`, rechts `--vec-c`, Konode `--vec-b`, Drehpunkt als Dreieck; mit „anteile“ färben sich die Arme in der Farbe der Phase
  gegenüber, Balken `data-share` und gestrichelte Linien über Kreuz; `data-testid="lever-figure"`, `data-left`, `data-right`,
  `data-shares`, `lever-shares`). Lernkarten `wk-hebel-gesetz`, `wk-hebel-phasen`, `wk-hebel-gefuege` (Bilder aus Lagen der Engine).
- Tests `wk/hebel.test.ts`: Sammlung, verbotene richtige Antworten, Enden der Konode durch Abtasten der Waagrechten (0,01 %),
  Gefügeanteile gegen `eutecticStructure`, jede Antwort jeder Rechnung gegen die Formel ihres Fehlers aus den Zahlen des Bilds
  (`expectedValues`, Katalogbeispiele), Massen kleiner als die Legierung, gezieltes Üben, Abwechslung (60 Formen unter 200, keine
  öfter als 10); Browser-Test „Hebelgesetz und Gefüge (Schritt 3a-1)“ (Aufgaben `1-10003`, `3-10008`).
- Erstarrungsweg (Schritt 3a-2, `generators/hebelWeg.ts`, Art `weg`, Unterthema `weg`, V 1 / K 2): Lagen `eutecticPathCases` (aus
  `structureCases`) und `randCases(s)` (Randfeld mit Randlöslichkeit: ganze Prozent, 2 % Abstand zur Grenze bei $T_E$ und zur Solvus unten,
  dazu je Legierung alle Konoden unter der Solvus im halben Raster mit `caseAt`). Schritte als Sätze: `beginn` (`firstText`: „Als Erstes
  wachsen … aus der Schmelze.“), `schmelze`, `gefuege` (Anteile auf ganze Prozent, `roundedShare`; falsche Werte über `tolerantWrongs` am
  genauen Wert, gerundet nie 0, 100 oder gleich), `danach` (K immer, V jede zweite, Form `…:danach`), im Randfeld `ende`, `danach` und der
  Anteil der ausgeschiedenen Phase (`shareStep` aus `hebel.ts`, Konode in der Aufgabe genannt). Bild der Frage `pathFigureId`
  (`wk-zd:…,p<c₀>@<T>` oben in der Schmelze, K `leer`), Ergebnis `wk-ak:…` oder, wenn die Abkühlkurve ungültig ist (Knicke zu eng), der
  Hebel (`resultFigureOf`). Antwortlängen sind auf den Ratefallen-Test abgestimmt (`guessing.test.ts`): neue Sätze nachmessen.
- Gewichts- und Atomprozent (Schritt 3a-2, `generators/prozent.ts`, Art `prozent`, Unterthema `prozent`): `convert(a, b, x, byMass)`;
  Molmassen `elementMolarMass(…, 'pse')`, gezeigt mit `mm` (nie auf drei Ziffern runden, sonst 119 statt 118,7). `MASS_ALLOYS` (aus
  `ALLOY_NAMES` in `zustand.ts`) und `ATOM_ALLOYS` nur mit mindestens 8 % Unterschied, `PHASES` (Formeln, nie 1 : 1). Untertypen `gew-atom`
  (V: `stoffmenge` und `atom`; K nur `atom`), `atom-gew` und `formel` (K: `masse` bzw. `atom-formel`, dann `gewicht`). Sechs Rechenfehler
  `wk-hebel-at-…`. Tests mit Gegenrechnung aus den Molmassen der Aufgabe in `wk/hebelWeg.test.ts` (auch der Erstarrungsweg: Senkrechte
  abgetastet, Gefüge gegen `eutecticStructure`); `hebel.test.ts` prüft dort nur Rechnungen mit Hebel. Lernkarten `wk-hebel-weg` (Bild
  `wk-ak:…`) und `wk-hebel-prozent`. Browser-Test „Erstarrungsweg und Atomprozent (Schritt 3a-2)“ (Aufgaben seit 3b-1 `2-10020`, `3-10016`,
  `3-10050`; `3-10008` ist weiter die Gefüge-Rechnung).
- Gefüge (Schritt 3b-1) `wk/structure.ts`: `structureAt(d, c₀, T)` (Schichten von innen nach außen mit Anteil: Phase, Eutektikum mit
  `ratio`, Schmelze; `precipitates` ab 0,5 %; Weg von oben über `coolingEvents`; unmischbar null), `haltStructure` (Mitte des Haltepunkts),
  `coolingStages` (ein Kreis je Abschnitt), `wrongStructure` (`WRONG_STRUCTURES`, null wenn gleich), `structureText`; Körner `grainLayout`
  (Voronoi, drei Anordnungen), `scaled` (Faktor √Anteil um den Keim), `precipitateDots` (Sechseckraster, feiner bei kleinen Körnern,
  Radius ≤ 0,38 · Abstand). Bilder `wk-gf:<System>,c<c₀>@<T>[,f-<Fehler>][,g<n>]` (`StructureFigure`, `ui/wk/StructureDisc.tsx`: äußerste
  Schicht in einem Stück, sonst je Korn; Muster je Korn für Lamellen; Namen S, E, Kristalle mit `labels`) und `wk-ak:…,gefuege` (nicht mit
  `nummern`; Nummern an der Kurve `data-stage-mark`, Kreise `data-stage`, Liste „Gefüge“ statt der Knicke). Aufgabe
  `generators/gefuegeBild.ts` (Art `gefuegebild`, Unterthema `gefuege`, V 1 / K 1; `bildCases`; Antworten mit `Choice.figure`, in
  `TaskScreen` als Bilder) mit `structureRule` (im Randfeld andere Texte); neu `wk-hebel-gf-koerner`, `wk-hebel-gf-sekundaer` (32).
  Peritektikum: Kern α wie direkt unter T_P, Änderungen im Festen als Ausscheidung (auch in der Hülle). Karte `wk-hebel-gefuegebild`. Tests
  `wk/gefuegeBild.test.ts` (Flächen, Abtasten der Waagrechten, Eckwerte); Browser-Test „Gefügebild wählen (Schritt 3b-1)“ (`2-10038`,
  `3-10018`). Erstarrungsweg zeigt im Ergebnis die Gefügekreise.
- Festigkeit (Schritt 3b-2) `wk/strength.ts`: `strengthBands` (Felder am unteren Rand, `solution` = ein Mischkristall), `strengthCurve(d,
  wrong?)` (Mischkristall: Gerade plus $2h\sqrt{x(1-x)}$; zwei Phasen: Gerade zwischen den Grenzen, mit Eutektikum Spitze bei $c_E$; nur
  Form, ohne Zahlen), `WRONG_STRENGTHS` (tal, gerade, mk-sinkt, mk-gerade, wie-mk; `strengthApplies`), `strengthShape` (einfacher Text
  für Vorlesehilfen), `strengthScale` (gleiche Höhe für alle Verläufe eines Systems), `strengthTrend`/`strengthSlope` (etwas mehr B).
  Bild `wk-rm:<System>[,leer][,nur][,f-<Fehler>][,c<c₀>]` (`StrengthFigure`, `ui/wk/StrengthChart.tsx`: Diagramm oben ohne Zahlen der
  Achse, `PhaseLayer axisLabels={false}`, darunter die Kurve; `nur` klein als Antwort, Choice-Zweig in `TaskScreen`; `data-wrong`,
  `data-peak`, `data-chord`, `data-eutectic`, `data-mark`). Zustandsdiagramm mit Zusatz `s<c>` (Senkrechte, `PhaseFigure.vertical`).
  Unterthema `festigkeit` (alle Stufen): neun Fragen `wk-hb-rm-…` (116–118, 216–218, 316–318), zwölf Denkfehler `wk-mis-hb-rm-…`;
  Aufgabe `generators/festigkeit.ts` (Art `festigkeit`, V beschriftet, K leer und Schritt `aenderung` an `trendAlloys`), acht Fehler
  `wk-hebel-rm-…`; Karte `wk-hebel-festigkeit`. Tests `wk/festigkeit.test.ts`; Browser-Test „Festigkeit über der Zusammensetzung
  (Schritt 3b-2)“ (`2-10009`, `3-10002`; ältere Nummern der Stufen 2 und 3 seit 3b-2 verschoben).
- Klausurmodus seit 3c (Karte, Überblick, Klausuraufgaben 9 und seit 4c 3 in `wk/exam/`): Notizen in `klausur.md`. Noch nicht: freier Modus, Galerie.
- Zugversuch seit 4a-1 (`wk/tensile.ts`, σ-ε-Kurve mit Lupe, Thema `wk-zugversuch`): Notizen in `werkstoffkunde-zugversuch.md`.
- Eigenschaften und Kennwerte seit 5a-1 (Kennwerttabelle vollständig, Bild „Kennwert-Balken“ `wk-kw`, Thema `wk-eigenschaften`; seit 5a-2
  Rechnungen mit den Bildern Stab, Leiter und Wand): Notizen in
  `werkstoffkunde-eigenschaften.md`.
