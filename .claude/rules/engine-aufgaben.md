---
paths:
  - "src/engine/tasks/**"
  - "src/engine/random/**"
---

# Notizen: Mathe-Engine – Aufgaben, Vorlagen, Baukästen, Abwechslung

Wörtlich aus CLAUDE.md (Abschnitt „Aufbau“) hierher verschoben. Claude Code lädt
diese Datei automatisch, sobald eine passende Datei gelesen oder geändert wird.
Neues Wissen über diesen Bereich gehört hierher, nicht in CLAUDE.md.

Teil der Mathe-Engine `src/engine/` (reines TypeScript, ohne React).

  - `random/rng.ts`: Zufall mit Startwert; `tasks/`: Aufgaben-Nummern
    („3-48213"), Vorlagen je Stufe (`derivativeTerms.ts`,
    `fractionTerms.ts`, `rearrangeTerms.ts`; Umstellen Stufen 1 bis 4 aus dem
    Baukasten `rearrangeKit.ts`: Kern mit der Variable, Schalen drumherum, andere
    Seite, manchmal nach einem Buchstaben aufgelöst; Stufe 3 mit Kernen
    ineinander, gegeneinander oder in einer Summe (`LEVEL3_CORES`: $x$ in
    Zähler und Nenner, Bruch gleich Bruch, Brüche mit verschiedenen Nennern,
    Klammern mit $x^2$, das sich weghebt, Kehrwerte, Wurzel aus einem Bruch,
    $x^2$ unter der Wurzel, zwei Wurzeln, $\sqrt{x}$ in Zähler und Nenner,
    Klammer oder Bruch im Quadrat mit Bedingung, Doppelbrüche); Stufe 4
    verschachtelt (`LEVEL4_CORES`: $\ln$ um einen Kern, $e$ hoch einen Kern,
    Bruch aus $e^x$ oder $\ln x$, Wurzel aus $\ln$ oder $e^x$, $\ln$ einer
    Summe mit Wurzel, Wurzeln in Wurzeln, Potenzen derselben bzw.
    verschiedener Basen, mehrere Logarithmen), dazu mit festem Anteil
    (`share`, 35 %, die übrigen Nummern behalten ihre Aufgabe)
    `LEVEL4_TRIG_CORES`: Bruch aus $\sin x$ oder $\tanh x$, Winkelfunktion mit
    Schalen oder unter einer Wurzel, Umkehrfunktion um einen Kern, Quadrate mit
    $\sin^2 x + \cos^2 x = 1$, Sinus und Kosinus in jedem Summanden, $e$ hoch oder
    $\ln$ um eine Winkelfunktion, mit Bereich wie $x < \frac{\pi}{2}$; Teil 6c
    `LEVEL4_QUADRATIC_CORES` (Anteil 40 % der Nummern, die nicht schon zu 6b
    gehören): $e^{2x}$ und $e^x$, $e^x$ und $e^{-x}$, $x$ und $\sqrt{x}$,
    $\sin^2 x$ und $\sin x$ (auch $\cos^2 x = a\sin x$), Logarithmen, die danach
    quadratisch werden, $\ln^2 x$, $x^4$ und $x^2$, Bruch oder Produkt, danach
    quadratisch; so gebaut, dass genau eine Lösung der $pq$-Formel passt (nur
    Schalen, die das Vorzeichen von $q$ nicht ändern); Stufe 5
    `buildLevel5Tools` (Teil 7a): eine Ableitung oder ein Integral (auch mit
    Partialbrüchen) allein mit Schalen, im Bruch mit einem Baustein derselben
    Art, unter einer Wurzel oder im $\ln$, oder zwei Werkzeuge mit demselben
    Baustein, Integrationsvariable $t$; Teil 7b `buildLevel5Series` (eigene
    Vorlage mit Anteil 40 %): geometrische Reihen in $x$, auch abgeleitet und
    integriert, Grenzwerte auf $e^{\square}$, endliche Summen nach der Anzahl
    $n$, mit Schalen (Werkzeug hinten), im Bruch, unter Wurzel oder $\ln$, Reihe
    in einer Ableitung oder einem Integral, Grenzwert gleich Ableitung;
    Summenindex $k$, Grenzwert über $n$; Teil 7c `buildLevel5Ode` (Anteil 30 %
    der Nummern, die nicht zu 7b gehören): $f' = \pm kf$, Abkühlen, $f'' = k^2 f$,
    mit Schalen (erster Ordnung mindestens zwei), im Bruch mit $e^{kx}$, unter
    Wurzel oder $\ln$, zwei Funktionen $f$ und $g$ mit derselben Rate; Rate $k$
    oder eine Zahl, Funktionen $f$ und $g$ (diese Buchstaben sonst nicht);
    Teil 8a `buildLevel5Det` (Anteil 25 % der Nummern, die weder zu 7b noch zu 7c
    gehören, als letzte Vorlage): $2 \times 2$, danach quadratisch ($e^{x}$ und
    $e^{-x}$, $x(x + c)$, $\sqrt{x}$, $\ln x$ mit $x > 1$, $\sin x$ und $\cos x$
    mit $x < \frac{\pi}{2}$ …; allein, mit einer Schale, unter Wurzel oder $\ln$)
    oder linear (mit Schalen oder im Bruch mit seinem Baustein), $3 \times 3$ um
    einen $2 \times 2$-Kern (Eintrag nie 1, auf einem Minus-Feld des Schachbretts
    die Spalten des Kerns getauscht, ohne Schalen; keine Kerne, nach denen nur ein
    Polynom in $x$ dasteht, denn $c\left(bx^2 - ax\right) = y$ löst die Engine nicht),
    Integral gleich Determinante; in einer $2 \times 2$-Determinante keine 0, kein
    Minus vor einem Eintrag, nie derselbe Eintrag zweimal in einer Spalte;
    Teil 8b `buildLevel5Polar` (Anteil 30 % der Nummern aus 7a, als letzte
    Vorlage): Betrag (Bruch mit $x$ oben und unten, $x$ im Real- und Imaginärteil,
    Baustein, fester Faktor, Quadrat, gegen den Realteil, Euler-Form mit $x < \pi$),
    Winkel (Quadrat, fester Faktor mit Standardwinkel, Baustein, $x$ im Real- und
    Imaginärteil, Produkt mit $x$ in beiden Faktoren), Vektoren (Winkel mit einer
    Achse mit $y < \frac{\pi}{2}$, zwischen gleich langen Vektoren, Länge, Skalarprodukt,
    auch $= 0$); jeder Faktor mit $x$ hat Real- und Imaginärteil, beim Winkel einen
    positiven Realteil; $\mathrm{i}$ vor einer Funktion, Wurzel oder e-Funktion vorn
    ($a + \mathrm{i}\ln x$);
    Teil 8c `buildLevel5Theorem` (Anteil 35 % der Nummern aus 7a, als letzte Vorlage,
    immer mit $x < \frac{\pi}{2}$): Additionstheorem gegen $\sin x$ oder $\cos x$ (Beispiel
    aus dem Plan $b\sin(x + a) = y\cos x$), im Bruch damit, Bruch aus zwei
    Additionstheoremen mit verschiedenen Winkeln; $\cos(2x)$ gegen $\sin x$ oder $\cos x$
    (danach quadratisch), im Bruch damit, in einer Summe, gegen $\sin^2 x$ oder
    $\cos^2 x$; $x$ steht nie nur in einem einzigen Additionstheorem; jede Gleichung
    des Rechenwegs und jede falsche Antwort höchstens 21 em breit (in den Antworten
    passen am Handy etwa 23 em), darum keine zwei Additionstheoreme nebeneinander;
    Filter in
    `rearrangeTerms.ts`: Mindestzahl der Umformungen je Stufe, Doppelbrüche
    erst ab Stufe 3, Ergebnis höchstens 90 bzw. ab Stufe 4 120 Zeichen (Stufe
    5: 100, ohne Wurzel aus einer Summe mit Brüchen, mit Buchstaben; Länge der
    Aufgabe mit $\sum$ und $\lim$ so breit wie drei Zeichen, ohne die Zeilen
    der Differentialgleichung, die je höchstens 64 Zeichen haben; Vorlagen mit
    `narrow` (Teil 7c): Ergebnis höchstens 90 Zeichen, keine Wurzel aus mehr
    als drei Summanden, damit es am Handy in eine Zeile passt; Aufgaben mit
    Determinante, Betrag, Winkel, Vektoren oder Additionstheorem nach ihrer Breite, höchstens 12 em,
    geschätzt in `latexWidth.ts` und am Browser kalibriert (auch $\arg$,
    $\sphericalangle$, schmale Betragsstriche), ihr Ergebnis höchstens 16,5 em und
    ohne Doppelbruch; mit Additionstheorem jede Gleichung des Rechenwegs und jede
    falsche Antwort höchstens 21 em, im Ergebnis kein Minus direkt unter der Wurzel
    oder in der Klammer wie $\sqrt{-\frac{a}{y - 2a + b}}$),
    Gegenprobe der Aufgabe an den Prüfstellen), `focus.ts`, `fractionFocus.ts` und
    `rearrangeFocus.ts` (Aufgaben für
    gezieltes Üben, erst beim gezielten Üben geladen, `practice.ts`; Umstellen: reihum durch
    die Stufen, je Runde acht Versuche, seltene Fehler nur in ihrer Vorlage `focus`,
    `likelyRearrangeTemplate`; Brüche: reihum durch die Stufen, je Runde zwölf Versuche,
    seltene Fehler in ihrer Vorlage `focus`, `likelyFractionTemplate`;
    `PracticePage.tsx` zeigt während der Suche einen Hinweis); Baukasten der Brüche `fractionKit.ts` (Stufen 1 und 2:
    Rechenbaum zufällig aus Teilen, Rechenarten und Bruchteilen, mit
    Filtern gegen zu einfache oder zu lange Aufgaben; Stufen 3 und 4: je
    Aufgabe eine „Welt" aus Klammern, `level3World`/`level4World`, daraus
    Zähler und Nenner, dazu Kürzen `worldReduce` und Doppelbrüche
    `worldComplex`; Stufe 5: alles ineinander `buildLevel5Kit` mit Doppelbruch
    auch im Inneren, Doppelbruch im Doppelbruch `worldNested`,
    Differenzenquotienten `differenceQuotient`, dritte Potenzen `cubeTask`,
    Wurzeln `rootTask`, Bausteine gemischt `blockPairTask`,
    Partialbrüche `partialTask`, komplexe Zahlen `imaginaryTask`,
    Grenzwerte `limitTask`, Teleskopsummen `telescopeTask`; Hyperbelfunktionen
    `hyperbolicTask` in `fractionTerms.ts`; die
    Vorlagen der Stufe 5 haben Anteile
    `weight`, später dazugekommene Vorlagen einen festen Anteil `share`,
    vorweg mit eigenem Zufall gewählt, damit die übrigen Nummern ihre
    Aufgabe behalten); Abwechslung
    `variety.ts` (Form einer Aufgabe `formOfLatex`: Zahlen und Vorzeichen
    zusammengefasst, Buchstaben der Reihe nach benannt, auch in Produkten wie
    $ax$; Kennzahlen
    `varietyStats`; `pickFresh`) und `forms.ts` (Form je Thema;
    Partialbrüche mit eigenem Vorsatz „zerlegen:"; beim Umstellen mit der
    Differentialgleichung, `taskFormLatex`)
  - Bausteine (M6 Schritt 3): `tasks/blocks.ts` (reine Daten: Gruppen `BLOCK_GROUPS`, Bausteine
    der Tätigkeiten mit festen Ids, beim Umstellen `REARRANGE_BLOCKS`: linear, brueche, wurzeln,
    potenzen, exp, log, quadratisch, winkel, hyperbel, ableitung, integral, reihen, grenzwert, dgl,
    det, komplex, vektoren; „Beträge" kommt in Schritt 5d), `tasks/rearrangeBlocks.ts`
    (`rearrangeTaskBlocks(task, solution)`: Werkzeuge und die Teile mit der gesuchten Variable,
    auch in den Rümpfen der Werkzeuge, ohne Teile mit deren gebundener Variable; dazu `quadratisch`
    bei Substitution oder pq-Formel im Rechenweg und `potenzen` beim Wurzelziehen ohne Werkzeug;
    sonst `linear`; was erst beim Lösen entsteht, gehört zum Baustein, der es verlangt).
    Verzeichnis: `scripts/rearrange-index.ts` erzeugt `tasks/rearrangeIndex.ts` (je Stufe für die
    Nummern 1 bis N aus `rearrangeIndexFormat.ts`, welche Kombination) und `tasks/rearrangeCombos.ts`
    (die Kombinationen je Stufe, auch für die Seiten ohne Engine); **nach jeder Änderung an
    Baukasten, Vorlagen, Umstell-Engine oder Bausteinen neu erzeugen:** `node scripts/rearrange-index.ts`
    (gut drei Minuten); `rearrangeIndex.test.ts` prüft Stichproben und meldet ein veraltetes
    Verzeichnis. `tasks/rearrangePick.ts`: `nextRearrangeSeed(level, blocks)` (ohne Auswahl eine
    beliebige Nummer wie bisher, sonst eine aus dem Verzeichnis, deren Bausteine alle angekreuzt sind),
    `rearrangePool`, `indexedBlocks`. Die Aufgaben selbst und ihre Nummern bleiben unverändert.
  - Aufgaben einzelner Bausteine (M6 Schritt 4): `tasks/rearrangeFamilies.ts` (reine Daten: je Baustein die Stufen mit
    eigenen Aufgaben, `REARRANGE_FAMILY_LEVELS`; `REARRANGE_PLAYABLE_COMBOS` = Verzeichnis plus diese, für `catalog.ts`),
    `tasks/rearrangeBlockKit.ts` (je Baustein ein Baukasten aus den Teilen von `rearrangeKit.ts`: Stufe 1 ein bis zwei
    Schalen, Stufe 2 mehr Schalen oder auf beiden Seiten (`bothSides`, rechts immer mit Buchstaben davor), ab Stufe 3 in
    sich selbst, nebeneinander, mit mehr Schalen; `variant` wählt die Art und steht je Nummer vorab fest), Nummern
    `exp.1-4711` (`blockSeed`, `seedBlock`, `BLOCK_CODES` in `blocks.ts`: Baustein mal `BLOCK_SEED_BASE` plus Startwert;
    nie ändern). `generateRearrangeTask` baut sie über `generateFamilyTask` mit eigenem Filter `isGoodFamily`: genau
    dieser Baustein, Mindestzahl der Umformungen (`FAMILY_MIN_STEPS`, lineare Gleichungen weniger), Aufgabe höchstens
    16 em breit (`MAX_FAMILY_TASK_WIDTH`, am Handy mit `FitWidth` verkleinert), Ergebnis in einer Zeile, Gegenprobe an 8 × 16 Stellen, keine Summe mit der Variable, die sich an einer Stelle fast aufhebt (`cancels`,
    sonst kippt die Probe durch Rundung). Hat ein Baustein in der Stufe keine eigenen Aufgaben, baut die Nummer die alte
    Aufgabe mit dem Startwert. Quadratische Gleichungen: vor $x$ nur ein Buchstabe oder eine Zahl, andere Seite positiv
    (genau eine Lösung passt). Potenz in Potenz nur mit sicher positivem Inneren (`growing`: plus, mal, geteilt), sonst
    zweite Lösung oder dritte Wurzel aus einer negativen Zahl; ein Test prüft die Basis jeder Potenz mit $x$ für viele
    erlaubte $x$, nicht nur an der Lösung. Ziehen in `rearrangePick.ts`: `rearrangeMains` (Bausteine der Auswahl mit Aufgaben),
    `nextRearrangeSeed` erst Baustein gleich verteilt, dann `FAMILY_SHARE` (50 %) eigene Aufgaben, sonst aus dem
    Verzeichnis mit ihm und anderen angekreuzten (`mainPool`, ohne seine Einzelaufgaben, wo er eigene hat);
    `rearrangeSeedBlocks` sagt die Bausteine einer Nummer ohne sie zu bauen. Tests in `rearrangeFamilies.test.ts`
    (je Baustein und Stufe 100 Formen unter 200, keine über 3 %, genau dieser Baustein; Bausteine aus dem Verzeichnis mit
    denselben Kennzahlen; Ziehen); die großen Prüfungen (`isolate.test.ts`, `rearrangePlan.test.ts`,
    `rearrangeAnswer.test.ts`) nehmen je Baustein und Stufe einige Nummern mit Baustein mit
  - Formeln aus Technik und Physik (M6 Schritt 4b-1): `tasks/formulas.ts` (reine Daten: `FORMULAS` mit Name, LaTeX,
    Zeichen und Bedeutung, Bedingungen; `FORMULA_TASKS` = Formel und Größe mit Stufe und Bausteinen, Nummer = Stelle ab 1,
    nur hinten anhängen), `tasks/formulaTasks.ts` (`formulaRearrangeTask` mit `context`, `formulaTaskAt`, `formulaLevel`:
    bis 3 Umformungen Stufe 1, bis 5 Stufe 2, sonst 3). Nummern `formel.2-1` (Code `formel` in `BLOCK_CODES`, kein
    Baustein). Ziehen: `formulaPool`, `FORMULA_SHARE` (20 %) in `rearrangePick.ts`; spielbare Mengen auch aus den Formeln
    (`REARRANGE_PLAYABLE_COMBOS`). Test `formulaTasks.test.ts` rechnet Stufe und Bausteine nach, prüft jedes Zeichen auf
    eine Erklärung, Lösung durch Einsetzen, geführt und frei
  - Logarithmen auf beiden Seiten (M6 Schritt 4b-2): `tasks/logEquationKinds.ts` (reine Daten: `LOG_EQUATION_KINDS` mit
    Stufe 1 bis 4, Bausteinen und Anteil; `logEquationKind(level, s)` wählt die Art je Nummer vorab mit eigenem Zufall;
    Arten nur hinten anhängen, Anteile nicht ändern), `tasks/logEquationTasks.ts` (Baukasten je Art: Argumente aus `linear`,
    Basen e, 2, 3, 5, 10 oder ein Buchstabe mit Bedingung größer 1, Zahl oder Logarithmus ohne $x$ dazu, Basis hoch Zahl
    höchstens 100). Nummern `logeq.2-4711` (Code `logeq` in `BLOCK_CODES`, kein Baustein). `rearrangeTerms.ts`:
    `generateLogEquationTask` mit Filter `isGoodLogEquation` (Bausteine genau die der Art, Weg mit `logPath`, sonst wie bei
    einem Baustein, Gegenprobe `robust`). Ziehen: `logEquationPool`, `LOG_EQUATION_SHARE` (25 %) in `rearrangePick.ts`;
    spielbare Mengen auch aus den Arten. Test `logEquationTasks.test.ts` (Art und Bausteine, Gegenprobe, geführt und frei,
    Abwechslung je Stufe, Ziehen)
  - Gleichungen mit Zahlen (M6 Schritt 4b-3): `tasks/numberEquationKinds.ts` (reine Daten `NUMBER_EQUATION_KINDS`, 14
    Arten in Stufe 1 bis 4 mit Bausteinen und Anteil, `numberEquationKind(level, s)`; Arten nur hinten anhängen; spätere
    Arten mit festem Anteil `share` und eigenem Zufall, z. B. `hoch-drei` in Stufe 1 aus M6 Schritt 4c),
    `tasks/numberEquationTasks.ts` (erst die Lösung, dann die Zahlen; lineare Teile `linearWith`, Summanden wechseln Seite
    und Reihenfolge, Zahlen je Seite zusammengefasst, nie mit Minus vorn, wenn ein Plus folgt, `spread`; einige Arten mit
    Absicht ohne Lösung, `none`). Nummern `zahlen.2-4711` (Code `zahlen` in `BLOCK_CODES`). `rearrangeTerms.ts`:
    `isGoodNumberEquation` (Lösung wie gewollt, ganze Zahl, einfacher Bruch oder $\ln$ einer Zahl bis 60, bei quadratisch
    fällt etwas weg, Normalform ohne Brüche, Bausteine der Art, höchstens 16 em). Ziehen: `numberEquationPool`,
    `NUMBER_EQUATION_SHARE` (25 %, nach Formeln und Logarithmen). Gezielt üben: `NUMBER_EQUATION_ERRORS` in
    `rearrangeFocus.ts`. Test `numberEquationTasks.test.ts` (Lösung gegen eine unabhängige numerische Suche aller Lösungen,
    Abwechslung je Stufe, geführt und frei, Ziehen)
  - Ableiten mit Bausteinen (M13 Schritt 4a-1, vorher M6 Schritt 7): zwei Gruppen `abl-funktionen` (potenzen, exp, log,
    winkel, arkus, hyperbel; Ids wie beim Umstellen, wo es derselbe Stoff ist) und `abl-regeln` (produkt, quotient, kette,
    logarithmisch, implizit, zweite; Codes 49 bis 55 mit arkus) in `blocks.ts` (`DERIVATIVE_BLOCKS`). Lineare Terme, Faktor
    und Summe sind Handwerkszeug. `tasks/derivativeRecipes.ts` (reine Daten, auch für `catalog.ts`): Baupläne `DERIV_RECIPES`
    je Stufe mit Rollen (Funktion je Rolle, alle verschieden), Regeln, `plus` (Funktion, die immer dazukommt), `links`
    (Rollen, die direkt ineinander stecken; dort verboten `CHAIN_FORBIDDEN`: e^{ln}, sin(arcsin), arcsin(sin), e^{sinh},
    sinh(e^x), sin(cosh), cosh(sin), arctan(sinh), tanh(arctan), cosh(ln)) und `avoid` je Bauplan; `derivEntries` (alle
    Belegungen), `DERIVATIVE_PLAYABLE_COMBOS`, `derivativePlan(main, level, s)` (eigener Zufall: Bauplan, in dem der
    Hauptbaustein vorkommt, jeder gleich oft, dann Belegung), `derivativeMains`, `MAIN_WEIGHT` (logarithmisch, implizit,
    zweite halb so oft). Stufe = Tiefe (Regeln Produkt, Quotient, Kette, logarithmisch ineinander): 1 höchstens 1 mit einer
    Funktion, einer Regel und linearem Innerem, 2 sonst höchstens 1, 3 Tiefe 2, 4 Tiefe 3, 5 Tiefe 4.
    `tasks/derivativeKit.ts`: `derivativeProfile` liest Bausteine und Tiefe am Rechenweg ab (implizit: y², e^y gehören zum
    impliziten Ableiten; logarithmisch: nur Basis und Hochzahl zählen; zweite Ableitung: Rechenwege von f und f'),
    `levelOfProfile`; Teile `atomX` (je Ort: Summand, Faktor, Zähler, Nenner, Basis, Hochzahl, innen, `twice` für die zweite
    Ableitung ohne neue Regel), `outerOf` (mit Verschiebung wie √(e^{2x} + 1), ln(cos x + 2)), `BUILDERS` je Bauplan;
    `isGoodDerivative` baut neu, bis Bausteine und Stufe stimmen, nicht entartet (`degenerate`), nicht wild (Winkelfunktion
    von sinh/cosh, schnellem e hoch …, hoher Potenz; ln von tanh; arcsin/arccos von etwas mit tanh), höchstens
    `MAX_TASK`/`MAX_RESULT` Zeichen, auf einem festen Raster von −10 bis 10: an 30 % der definierten Stellen bei |x| ≤ 6
    Werte zwischen 10⁻⁴ und 10¹⁰ (`tame`, auch jeder Summand für sich), Differenzenquotient passt an 40 % (`agrees`),
    implizit: Kurve mit Punkten und nicht überall gleicher Steigung. Linear innen (`linInner`) nie mit innerer Ableitung 1
    (x + b), bei e hoch höchstens 3x; Zahl mal Bruch mit Zahl oben in den Zähler (`timesAtom`); zwei Funktionen desselben
    Bausteins im Produkt verschieden (`twoOf`). `buildBlockDerivative(main, level, s)`, `buildFromEntry` (Tests).
    `derivativeTerms.ts`: Nummern mit Baustein („kette.3-4711“) über den Baukasten (Merkspeicher für 200 Aufgaben), Art
    `second` (zweite Ableitung); alte Nummern („3-4711“) unverändert aus den Vorlagen. `derivativePick.ts`:
    `nextDerivativeSeed(level, parts)`, `derivativeExampleLatex`. `focus.ts`: gezielt üben mit dem Baustein der Regel des
    Fehlers (`BLOCK_OF_RULE`). Tests: `derivativeRecipes.test.ts` (Daten, Ziehen), `derivativeKit.l1.test.ts` bis `l5`
    über `derivativeKitTest.ts` (jede Belegung zweimal mit Gegenprobe, Abwechslung je Hauptbaustein 100 Formen unter 200,
    keine über 3 %, geführt und frei)
  - Fallen wie in der Klausur (M13 Schritt 4a-2): `DerivTrap` in `derivativeRecipes.ts` (reine Daten: `DERIV_TRAPS` konstante,
    faktor, x-hoch-e, quadrat, tangens; `trapsFor(combo)`: nur Fallen ohne neuen Baustein, keine bei implizit und zweiter
    Ableitung; `derivativeTrap(entry, main, level, s)` ab Stufe 3 mit eigenem Zufall `ableiten-falle:…`, Anteil `TRAP_SHARE`
    35 %, Gewichte 3/2/2/2/1). `derivativeKit.ts`: `withTrap` nach dem Bauen (Konstante `TRAP_CONSTANTS` als Summand statt
    einer reinen Zahl; als Faktor mit `mulDot` vor einem Summanden mit x, eine Zahl davor wird ersetzt; $x^e$, $x^\pi$ oder
    $\pi^x$; $\sin^2 x$ und $\sin(x^2)$ als Summanden; $\tan(kx + b)$), `buildFromEntry(entry, rng, trap)`,
    `buildBlockDerivative` liefert `trap`. Ohne Falle dieselbe Aufgabe wie vorher (`derivativeTerms.test.ts`, acht Nummern).
    Tests: je Falle jede passende Belegung gebaut, Falle sichtbar (`trapVisible`), Bausteine und Stufe wie ohne; geführt und
    frei je Falle; Anteil 30 bis 40 %. Gezieltes Üben (`focus.ts`): Fehler einer Falle (`TRAP_OF_ERROR`) suchen nur unter
    Nummern mit dieser Falle (vorab ohne Bauen, `TRAP_LOOKUPS`)
  - Vorher umformen (M13 Schritt 4a-3): `DerivPrepare` in `derivativeRecipes.ts` (`ln-zerlegen` nur mit Logarithmus,
    `potenz-schreiben` nur mit Potenzen; `preparesFor`, `derivativePrepare` ab Stufe 3 nur ohne Falle, eigener Zufall
    `ableiten-umformen:…`, `PREPARE_SHARE` 30 %). `derivativeKit.ts`: `withPrepare` hängt einen Summanden an (vor einer Zahl am
    Ende): `lnToSplit` (Logarithmus eines Produkts, Bruchs oder einer Wurzel aus Faktoren `lnFactor`: $x$, $x^3$, $x^5$, $\sqrt{x}$,
    $e^{\ldots}$, mit Kette $(2x + 1)^n$, Wurzeln daraus, mit Kette und Potenzen $x^2 + c$; Zahl davor) bzw. `powersToWrite`
    ($\frac{c}{x^n}$, $\frac{c}{\sqrt{x}}$, $\frac{1}{3x^2}$, $2x\sqrt{x}$, Bruch mit einem Glied im Nenner, mit Kette
    $\frac{c}{(2x + 1)^n}$); Aufgabe `{ kind: 'function', expr, prepare: 'ln' | 'potenz' }`. `derivativeProfile` und
    `isGoodDerivative` rechnen mit der umgeformten Funktion (`sameOnDomain`: gleiche Werte überall, wo die Aufgabe definiert ist;
    Aufgabe bis `PREPARE_EXTRA` Zeichen länger). `buildBlockDerivative` liefert `prepare`. Gezieltes Üben (`focus.ts`): Fehler
    `umf-` suchen nur unter Nummern mit der passenden Art (`findPrepared`). Tests in `derivativeKitTest.ts` (jede Belegung je
    Art, geführt und frei, Anteil 25 bis 35 %)

  - Terme umformen mit Bausteinen (M13 Schritt 5c-1, Kurs `brueche`): `FRACTION_BLOCKS` in `blocks.ts` (Gruppen `tu-zahlen`,
    `tu-terme`, dazu `funktionen` und `spaeter`; Codes 72 bis 81, vorerst ohne Nummern mit Baustein). `tasks/fractionBlocks.ts`
    (`fractionTaskBlocks`: Vorlagen mit eigenem Stoff `OWN_BLOCK` haben ihren Baustein, sonst genau einer der Leiter
    zahlenbrueche < produkte < ausklammern < zerlegen über `factorize` je Zähler und Nenner; dazu `doppelbrueche` und die
    Funktionen der Aufgabe). Verzeichnis `scripts/fraction-index.ts` → `fractionIndex.ts` und `fractionCombos.ts` (Größen in
    `fractionIndexFormat.ts`, Alphabet aus `rearrangeIndexFormat.ts`); **nach jeder Änderung an Vorlagen, Baukasten der Brüche,
    Bruch-Engine oder `fractionBlocks.ts` neu erzeugen** (gut eine Minute; der Test meldet ein veraltetes Verzeichnis).
    `tasks/fractionPick.ts`: `nextFractionSeed` (passt jede Kombination der Stufe, beliebige Nummer mit Probe, sonst gleich oft aus
    dem Verzeichnis), `fractionPool`, `fractionExampleLatex`. Tests `fractionBlocks.test.ts` (auch Abwechslung je Baustein allein,
    `NARROW` = heutige Untergrenzen der Vorlagen aus Stufe 5)
  - Seit M14 Schritt 5a ziehen `nextTermSeed`/`nextFractionSeed` mit einer Regel `fits` (Handwerkszeug eines Themas, `fitsSource` in
    `ui/catalog.ts`): Pool der Brüche `fractionPoolOf(level, fits)` (zwischengespeichert je Muster der passenden Kombinationen), Anteile
    `termShares(level, chosen, fits)` (Bausteine mit eigener Engine und angekreuzte Bausteine der Brüche, jeder gleich oft; Handwerkszeug
    zählt nicht). Ohne `fits` wie vorher: alle Bausteine der Aufgabe angekreuzt
