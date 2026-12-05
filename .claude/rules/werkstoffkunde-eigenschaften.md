---
paths:
  - "src/engine/wk/materials.ts"
  - "src/engine/wk/propertyBars.ts"
  - "src/engine/wk/eigenschaften.test.ts"
  - "src/engine/wk/bank/eigenschaften*.ts"
  - "src/engine/wk/misconceptions/eigenschaften*.ts"
  - "src/engine/explain/wkEigenschaftenCards.ts"
  - "src/ui/wk/PropertyBars.tsx"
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
  `eigenschaftenWhy.ts` (Reihenfolgen-Texte neutral: „An einer Stelle stimmt die Reihenfolge nicht“). Noch keine Rechnungen (kommen in 5a-2).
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
