---
paths:
  - "src/engine/wk/materials.ts"
  - "src/engine/wk/propertyBars.ts"
  - "src/engine/wk/eigenschaften.test.ts"
  - "src/engine/wk/bank/eigenschaften*.ts"
  - "src/engine/wk/misconceptions/eigenschaften*.ts"
  - "src/engine/explain/wkEigenschaftenCards.ts"
  - "src/ui/wk/PropertyBars.tsx"
  - "src/engine/wk/generators/ek*.ts"
  - "src/engine/wk/errorRulesEigenschaften.ts"
  - "src/engine/wk/propertySketches.ts"
  - "src/engine/wk/eigenschaftenRechnen.test.ts"
  - "src/ui/wk/PropertySketches.tsx"
---

# Notizen: Werkstoffkunde – Eigenschaften und Kennwerte (M5 Schritt 5)

Plan: docs/PLAN-M5.md (Schritt 5, geteilt in 5a-1, 5a-2, 5b, 5c), Inhalte: docs/WERKSTOFFKUNDE.md, Kapitel 2 Teil 1. Allgemeines zur
Werkstoffkunde in `werkstoffkunde.md`.

- **Kennwerttabelle** `wk/materials.ts` (seit 5a-1 vollständig): reine Metalle zusätzlich mit `alpha` (10⁻⁶/K, 25 °C), `rhoEl` (Ω·mm²/m,
  20 °C, drei gültige Ziffern) und `lambda` (W/(m·K), 300 K); Quelle CRC Handbook über die Datenseiten der Wikipedia (`PHYSICAL_SOURCES`),
  Gegenprobe in `materials.test.ts`. `kappaOf` = 1/ρ_el in MS/m. Weitere Werkstoffe `OTHER_MATERIALS` (pe, pp, pa, pvc, al2o3, glas, holz,
  edelstahl, invar) mit `group`, `short`, typischem Wert und `range` (Spanne je nach Sorte), `insulator`; `WATER_DENSITY` = 1.
- **Bild „Kennwert-Balken“** `wk/propertyBars.ts`: Id `wk-kw:<dichte|ausdehnung|leitfaehigkeit|waerme>,<Ids>[,wasser]` (`propertyFigureId`;
  2 bis `MAX_BARS` 8 Werkstoffe, keiner doppelt; `wasser` nur bei der Dichte; ein Werkstoff ohne Wert für die Größe macht die Id ungültig;
  bei der Leitfähigkeit Isolatoren mit `value: null`, mindestens ein Leiter). Balken absteigend sortiert, Achse 1/2/2,5/5 mal 10^k, Texte
  `deNumber` (drei gültige Ziffern), weitere Werkstoffe mit „etwa“. Gezeichnet von `ui/wk/PropertyBars.tsx` (SVG 340 breit; Namen fett links,
  Breite geschätzt × 1,15; Metalle `fill-accent-600`, Stahl `zinc-400`, Kunststoff `--vec-c`, Keramik und Glas `--vec-a`, Holz `--vec-b`;
  Wasser gestrichelt mit Namen über den Balken; Einheit unter der Achse rechts). Tests: `data-testid="property-bars"`, `data-quantity`,
  `data-bar`, `data-value`, `property-water`. Leitfähigkeit linear in κ (nicht ρ_el logarithmisch wie im Plan): Isolatoren stehen ohne Balken da.
- **Thema** `wk-eigenschaften` (`WK_EIGENSCHAFTEN` im Katalog), Unterthemen `gruppen`, `dichte`, `ausdehnung`, `elektrisch`, `waerme`, alle
  in drei Stufen. Fragen `bank/eigenschaften.ts` (G, 101–125), `eigenschaften2.ts` (V, 201–225), `eigenschaften3.ts` (K, 301–325), Ids
  `wk-ek-…`; gemeinsame Bausteine in `bank/eigenschaftenShared.ts`: Bild-Ids, Karten, `kw(Größe, Id)` (Tabellenwert für eine Formel, Komma
  als `{,}`), `rhoElTex`, berechnete Zahlen (`W_MG_RATIO`, `FE_AL`, `CU_AL_LEITER`, `HEAT_FROM`/`HEAT_TO` …) mit `check` beim Laden. Nie eine
  Zahl der Tabelle von Hand in einen Text schreiben. Denkfehler `misconceptions/eigenschaften.ts` (`wk-mis-ek-…`, 61) mit
  `eigenschaftenWhy.ts` (Reihenfolgen-Texte neutral: „An einer Stelle stimmt die Reihenfolge nicht“). Rechnungen seit 5a-2 (unten),
  Anteil 0,4 (`WK_CALC_SHARES`).
- **Fallen beim Schreiben:** Eine eingesetzte Zahl in einer Formel braucht `$${kw(…)}` (Dollar vor `${`). Hilfsskripte, die Text mit
  `String.replace` ersetzen, machen aus `$$` im Ersatz ein einzelnes `$` (so gingen in 5a-1 über 40 öffnende Dollarzeichen verloren):
  `split/join` nehmen. Kein „g/cm³“, „10⁻⁶“ als Zeichen in Texten, immer `$\mathrm{g/cm^3}$`. Das Wort „null“ in Texten meidet der Test
  (sieht aus wie ein Programmfehler): „$0$“ schreiben.
- **Regeln der Inhalte:** Keramik dehnt sich nur „meist“ am wenigsten aus; Titan gegen Keramik nie bei Ausdehnung oder Wärmeleitung (zu nah
  beieinander); Fragen zum Ordnen nur mit Werkstoffen, deren Spannen sich nicht überschneiden (Test). Jede Frage zum Ordnen zeigt im
  Ergebnis ein Bild mit genau ihren Werkstoffen. Bei Auswahlfragen verrät der allgemeine Text eines Denkfehlers fast immer die Antwort
  (er nennt die richtige Regel): Jede neue falsche Antwort bekommt eine eigene `why`, die den Fehler nennt und eine Frage stellt (in 5a-1
  rund 30 nach der inhaltlichen Prüfung nachgetragen); Erklärungen und Hinweise verweisen nie auf das Bild (es kommt erst im Ergebnis).
- **Lernkarten** `explain/wkEigenschaftenCards.ts` (`WK_EIGENSCHAFTEN_CARDS`, in `wkCards.ts` angehängt; Ordner in `cards.ts` vor den
  Zustandsdiagrammen): `wk-ek-gruppen`, `wk-ek-mechanisch`, `wk-ek-dichte`, `wk-ek-ausdehnung`, `wk-ek-elektrisch`, `wk-ek-waerme`; Beispiele
  als Text (`chemTask` mit `lines`). Typische Fehler im Verzeichnis `errorCatalog.ts` unter `wk-eigenschaften`.
- **Tests** `wk/eigenschaften.test.ts`: Sammlung (Zuordnen darf dieselbe rechte Seite mehrmals haben), Texte setzbar (gerade Zahl von `$`,
  kein Wort in einer Formel, keine Hochzahl als Zeichen), verbotene richtige Antworten, Balken gegen die Tabelle, ungültige Ids, Fragen zum
  Ordnen gegen ihr Bild, Karten, gezieltes Üben. Browser-Test „Eigenschaften und Kennwerte (Schritt 5a-1)“ in `e2e/werkstoffkunde.spec.ts`
  (Frage 109 = `1-505450`). Klausur-Überblick: Aufgabe 1 übt `gruppen`, Aufgabe 2 die vier Kennwerte (`examOverview.test.ts`).
- **Rechnungen (Schritt 5a-2)** in `generators/ek*.ts`, zusammengefasst in `engine.ts` über `avoidingSlideTasks` (verwirft Aufgaben mit allen
  Zahlen einer Folienaufgabe desselben Gebiets, `SLIDE_TASKS`, `showsSlideTask`) und `withGivenRows` (`givenRows`: ab drei Angaben in Zeilen
  zu zweit als `gathered`, sonst am Handy abgeschnitten; Angaben in den Erzeugern immer mit „, \quad“ trennen). `ekShared.ts`: Kennwerte als exakte Brüche aus der Tabelle
  (`kennwert`, Stahl = Eisen bei $\alpha$), Zahlen für Formeln (`giv`, `decLatex` mit `{,}`, `withUnit`, `rel` für „=“ oder „≈“), Einheiten `U`,
  `LORENZ` = 2,44 · 10⁻⁸, Karten je Gebiet `CARDS`, `numberStep` (Schritt mit Zahl: `wkChoices` und `tolerantWrongs`, falsche Werte 6 % daneben).
  `ekDichte.ts`: `ek-masse` (G Masse, V Ersparnis mit Volumen in cm³/dm³/m³ als `sub`, K Tausch aus der alten Masse), `ek-schwimmt` (G Dichte
  und Urteil, V zwei gleich große Teile mit Faktor, Masse und mit Wasser), `ek-ziel` (K: Werkstoff für eine Ersparnis; falsche Werkstoffe nur
  bis $0{,}97\,\rho_\text{alt}$). Urteil „Es schwimmt“ / „Es sinkt ab“ (gleich lang, Ratefallen-Test); falsche Urteile nur mit dem anderen
  Ausgang (`floatStep`). Bauteil passt zum Werkstoff: `PARTS_OF` je Werkstoff, `partsFor(...ids)` (beim Wechsel aus beiden), `ek-ziel` nur
  mit Werkstoffen, aus denen es das Bauteil gibt; `FLOAT_THINGS` mit `ids`. `ekAusdehnung.ts`: `ek-ausdehnung`
  (G Δl, V neue Länge warm/kalt bei Metall und Kunststoff, K `spanne` Sommer/Winter oder `rueck` Temperatur, bei der der Spalt `s` zu ist);
  Δl immer in mm, $l_0$ in mm oder m; Dinge mit `ids` (`madeOf`, der Stab passt zu allem), höchste Temperatur `MAX_T` (PE 70, PP und PA 80,
  PVC 60, Invar 100 °C). `ekLeitung.ts`: `ek-widerstand` (G R, V `durchmesser` oder `querschnitt`), `ek-leiter` (K Wechsel:
  Querschnitt, Änderung, Masse), `ek-wand` (G Wärme, V Strom und Wärme über eine Zeit in min oder h, K `dicke` rückwärts, Bild erst beim
  Schritt `dicke`, oder `vergleich` zweier Wände), `ek-wiedemann` (K `vor` bei 20 °C, `rueck` bei 27 °C ohne Al; Ergebnis nennt die
  Abweichung). Leiter und Metall passen zusammen (`R_THINGS` mit `metals`, `pickConductor`; `SWAP_THINGS` mit `pairs` und `areas`: nur Kupfer
  und Aluminium, Gold und Silber nur am Kontaktstreifen; kein Stahl als Leiter außer im einfachen Draht oder Band),
  Wände `WALLS` mit Dicken, Flächen und Temperaturen der Oberflächen je Ding (dünne Wände nur wenige Kelvin, Kennwerte bei Raumtemperatur,
  ENTSCHEIDUNGEN 07.12.2026). 52 Rechenfehler `wk-ek-…` in `errorRulesEigenschaften.ts` (in `WK_ERROR_RULES`,
  im Fehlerkatalog unter `wk-eigenschaften`; `wk-ek-wand-kilo` = ein Faktor 1000 fehlt, auch bei MJ).
- **Bilder Stab, Leiter, Wand** `wk/propertySketches.ts`, gezeichnet von `ui/wk/PropertySketches.tsx` (`RodView`, `ConductorView`, `WallView`,
  SVG 340 breit): `wk-stab:<Id>,l<mm>,t<°C>,…[,s<mm>][,werte]` (Zeilen je Temperatur, `t?` gesucht, Spiel bis zur Wand; Δl farbig `--vec-b`,
  Schrumpfen gestrichelt), `wk-leiter:<Id>,l…,a…|d…,r…[,werte]` bzw. `wk-leiter:<von>.<zu>,a<mm²>[,werte]` (Querschnitt maßstäblich),
  `wk-wand:<Id>,x<mm>,i<°C>,o<°C>[,a<m²>][,q<W>][,werte]` bzw. `wk-wand:<1>.<2>,x…,i…,o…[,werte]`. Ohne `werte` zeigen sie „?“ am Gesuchten
  (unter der ersten Frage), mit `werte` die Lösung (Ergebnis, Karten). `sketchNumber` rundet wie die Antworten (1,575 → 1,58). Tests
  `data-testid="rod-figure"` (`data-rows`, `data-dl`, `data-grown`, `data-shrunk`), `conductor-figure` (`data-items`, `data-area`),
  `wall-figure` (`data-items`, `data-thickness`, `data-flow`).
- **Tests** `wk/eigenschaftenRechnen.test.ts`: liest die Angaben aus `functionLatex` (Name = Zahl mit Einheit) und rechnet jede Antwort nach,
  jede falsche gegen die Formel ihres Fehlers (Katalogbeispiele); Texte setzbar, Bilder passen zur Antwort, ungültige Ids, Wiedemann-Franz
  höchstens 15 %, jede Regel kommt vor und steht auf einer Karte, gezieltes Üben, Abwechslung (60 Formen mit Werkstoff unter 200, keine
  öfter als 10), Folienzahlen, Bild unter einer Frage zeigt deren Antwort nicht (Beschreibung des Bilds), Urteil beim Schwimmen, Temperaturen
  von Kunststoff und Invar. Lernkarten zum Rechnen `wk-ek-rechnen-dichte`, `-ausdehnung`, `-leiter`, `-waerme`. Browser-Tests „Rechnungen zu
  Eigenschaften (Schritt 5a-2)“ (`1-10009`, `1-10014`, `2-10005`, `3-10005`, `3-10029`, `3-10020`, `3-10033`) und „Lernkarten zum Rechnen mit
  Eigenschaften“.
