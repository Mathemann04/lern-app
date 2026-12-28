---
paths:
  - "src/ui/catalog.ts"
  - "src/ui/SubjectScreen.tsx"
  - "src/ui/AreaScreen.tsx"
  - "src/ui/ActivityScreen.tsx"
  - "src/ui/courseEngines.ts"
  - "src/ui/routes.ts"
  - "e2e/gliederung.spec.ts"
  - "docs/PLAN-M14.md"
---

# Notizen: Gliederung nach Gebieten und Themen (M14)

Plan: docs/PLAN-M14.md (freigegeben 02.12.2026). Erst Mathe (Spur A), die übrigen Fächer nach den Klausuren.

- **Seit M14 Schritt 1 (04.12.2026)** hat Mathe `outline: true` statt `activities` (`catalog.ts`, Typ `Subject`). Die Seite des Fachs
  (`SubjectScreen.tsx`, `OutlineAreaTile`) zeigt alle sieben Gebiete in der Reihenfolge von Skript und Lehrbuch: Grundlagen
  (`mathe-grundlagen`, neu), Algebra (`grundlagen`), Funktionen (`funktionen-graphen`), Grenzwerte und Stetigkeit
  (`grenzwerte-stetigkeit`, neu), Differentialrechnung, Integralrechnung, Lineare Algebra und analytische Geometrie. Jede Kachel nennt
  alle Themen der Gliederung, mit „·“ getrennt (Namen enthalten selbst Kommas), „2 von 7 Themen“ und die Klausuraufgaben
  (`examTasksText`: „Klausuraufgaben 1 bis 3“). Gebiete ohne spielbares Thema blass mit „kommt noch“ (`data-testid="area-soon"`), ohne
  Seite (die Adresse führt zur Startseite, `isAreaAvailable` in `routes.ts`). Darunter „Demnächst: Themen mischen“ (`soon`, bis M14-6).
- **Seite eines Gebiets** (`AreaScreen.tsx`, `OutlineArea`): Abschnitt „Themen“ mit allen Themen der Gliederung (`CourseTile` mit
  `showParts`: „5 Stufen · 18 Bausteine“), kommende blass mit „kommt noch“ und `Course.meanwhile` („Partialbrüche bis dahin in Bruchrechnung, Stufe 5“; ein Test
  prüft, dass der genannte Ort ein spielbares Thema ist). Darunter „Klausuraufgaben aus diesem Gebiet“: je Nummer aus `Area.examTasks`
  eine Kachel mit Titel, Punkten und „in 16 von 16 Klausuren“ (`areaExamBlocks`), sonst ein Satz (`Area.examNote`, Algebra). Jede
  Klausuraufgabe steht in mindestens einem Gebiet; Aufgabe 7 in beiden (Grenzwerte und Stetigkeit, Differentialrechnung), Aufgabe 1
  unter Funktionen (Polynome und gebrochen-rationale Funktionen).
- **Kommende Themen** baut `mathSoon(id, title, description, icon, meanwhile?)` (leere `levels`, `cards: null`). Ihre Ids (`mengen`,
  `summen`, `trigonometrie`, `termumformungen`, `ungleichungen`, `komplexe-zahlen`, `stetigkeit`,
  `stammfunktionen`, `integrale`; gebaut seit M14-2 `determinanten`, `gleichungssysteme`, seit M14-3 `einseitig`, `hospital`,
  `rationale-funktionen`, `tangenten`, seit M14-4 `grundbegriffe`, `exp-log`, `trig-funktionen`, seit M14-5a `potenzen-wurzeln`, `logarithmen`) haben noch keinen Fortschritt und dürfen sich beim Bauen
  ändern. Die Tätigkeiten behalten Id, Namen und Seite, bis ihr Schritt sie teilt (M14-3 bis 5b); sie stehen am Platz des Themas, das ihre
  Id erbt (Funktionen bei Umkehrfunktionen, Ableiten bei Ableitungsregeln, Funktion untersuchen bei Kurvendiskussion; seit M14-5a heißen
  `brueche` Bruchrechnung und `umstellen` Gleichungen).
- **Themen aus einer Quelle (seit M14 Schritt 2):** `Course.source` = Tätigkeit (Schlüssel in `courseEngines.ts`) und angebotene
  Bausteine; `fromSource(activity, BLOCKS, COMBOS, chosen)` in `catalog.ts` liefert `parts`, `blockCombos` (nur Mengen aus eigenen
  Bausteinen) und `source`. `loadCourseEngine` lädt dann die Engine der Tätigkeit, `sourceEngine` lässt `nextSeed` nur eigene Bausteine
  ziehen. `activityOf(course)`: Tätigkeit eines Themas. Alte Adressen mit Baustein (`#/ueben/matrizen/determinante.4-3`) leitet
  `courseForBlock` in `routes.ts` zum Thema, in dem der Baustein jetzt steht. Stufe: immer über `savedLevel(course, settings.levels)` lesen
  (ein neues Thema zeigt die Stufe der Tätigkeit, bis man selbst eine wählt), nie direkt `settings.levels[id]`. Bisher geteilt:
  „Matrizen und Gleichungssysteme“ in Matrizen (`matrizen`: matrix, inverse, matgleichung), Determinanten (`determinanten`) und Lineare
  Gleichungssysteme (`gleichungssysteme`: gauss, einsetzen, cramer, lgsparam); alle drei Rosé, Lernkarten-Ordner `matrizen` und Liste der
  typischen Fehler bis M14-7 gemeinsam. „Vektoren“ heißt „Vektorrechnung“ (Id `vektoren`). Tests: `catalog.test.ts` („Themen als Auswahl
  von Bausteinen“: jeder Baustein in genau einem Thema, alle fünf Stufen, Engine zieht nur eigene), `routes.test.ts`, Browser-Test in
  `e2e/gliederung.spec.ts`.
- **Gemeinsame Bausteine (seit M14 Schritt 3):** Grenzwerte geteilt in Grenzwerte von Funktionen (`grenzwerte`: kuerzen), Einseitige
  Grenzwerte und Pole (`einseitig`, Gebiet Grenzwerte und Stetigkeit) und Regel von L’Hospital (`hospital`: hospital, umformen,
  Differentialrechnung); „Funktion untersuchen“ in Polynome und gebrochen-rationale Funktionen (`rationale-funktionen`, Gebiet
  Funktionen), Tangenten und Linearisierung (`tangenten`) und Kurvendiskussion (`untersuchen`). Die Kurven-Themen teilen sich Bausteine;
  `fromSource(…, { numbers, notes })`: `source.numbers` = Vorsilben der eigenen Nummern (`numberPrefixes`, für `courseForBlock`; ohne
  `numbers` die Ids der Bausteine), `notes` überschreibt Beschreibungen je Thema. `sourceEngine` bekommt die `blockCombos`: Ist die
  Auswahl in der Stufe nicht spielbar, zieht sie aus allen eigenen Bausteinen. `Course.later` → Zeile „Kommt noch: …“ unter der Auswahl
  (`data-testid="later"`). `courseOfCards` nimmt bei gemeinsamem Lernkarten-Ordner das Thema mit gleicher Id. Mathe hat seit M14-3 `mix`
  mit `mixHidden` (Mischung nur für Klausuraufgaben 7 und seit M14-4 2, `hasMixTile` false, bis M14-6). `isBlockSubject`: alle Themen mit Bausteinen →
  „Bausteine üben“ statt „Themen üben“.
- **Zurück:** Themen eines Fachs ohne `activities` führen zu ihrem Gebiet (`ActivityScreen.tsx` wie `CourseScreen.tsx`), Gebiete zum
  Fach. Physik und Mechanik (`activities`) bleiben beim Fach.
- Bild `sets` (zwei Mengen, Schnitt dunkler) in `AreaIcon.tsx` für Grundlagen.
- **Browser-Tests:** `e2e/gliederung.spec.ts`. Tests, die eine Mathe-Tätigkeit öffnen, gehen seit Schritt 1 über die Seite des Gebiets
  (`#/gebiet/…`) oder klicken erst das Gebiet an. Vorsicht mit Namen ohne `^`: Die Kachel eines Gebiets enthält die Namen aller Themen
  (`/Gleichungen/` trifft auf der Seite von Mathe die Kachel „Algebra“, ebenso `/Bruchrechnung · Potenzen und Wurzeln/`).
- **Funktionen geteilt (seit M14 Schritt 4):** Tätigkeit `funktionen` → Grundbegriffe (`grundbegriffe`: bereiche, nur geführt), Umkehrfunktionen
  (Id `funktionen`: umkehr, bereiche), Exponential- und Logarithmusfunktionen (`exp-log`: exponential), Trigonometrische, Arkus- und
  Hyperbelfunktionen (`trig-funktionen`: ablesen, arkustangens; Bild `oscillation`); alle pink, Lernkarten-Ordner `funktionen` bis M14-7
  gemeinsam. `bereiche` steht in zwei Themen (wie die Kurven-Bausteine; `courseForBlock(FUNCTIONS, 'bereiche')` bleibt). Typische Fehler je
  Thema nach Vorsilben (`errorCatalog.ts`: `fkt-gr-ex-` bei exp-log, übrige `fkt-gr-` bei trig-funktionen, sonst `fkt-` und die
  Grenzwert-Fehler am Rand `EDGE_LIMIT_IDS`). Klausuraufgabe 2
  übt TRIG und EXP_LOG gemischt (`topics`, Stufe 4). Kommt noch: Monotonie bis Strecken (Grundbegriffe), e- und ln-Funktion, Terme und
  Gleichungen mit Winkel- und Hyperbelfunktionen (bis M14-5b).
- **Algebra geteilt (seit M14 Schritt 5a):** Tätigkeit `brueche` („Terme umformen“) → Bruchrechnung (Id `brueche`), Potenzen und Wurzeln
  (`potenzen-wurzeln`: potenzgesetze, wurzelgesetze, wurzeln), Logarithmen (`logarithmen`: logarithmengesetze, expln); alle orange, Lernkarten-Ordner
  `brueche` („Terme umformen“) bis M14-7 gemeinsam. „Gleichungen lösen“ heißt „Gleichungen“ (Id `umstellen`, Ordner ebenso), Bausteine nach der Art
  der Gleichung, Gruppen „Algebra“, „Funktionen“, „Formeln aus späteren Kapiteln“ (`gl-spaeter`). **Handwerkszeug:** `fromSource(…, { tools, guests })`;
  `fitsSource(source, combo, chosen)` in `catalog.ts`: mindestens ein eigener Baustein, alle eigenen angekreuzt, der Rest in `tools` oder in den
  `guests` eines eigenen Bausteins. `blockCombos` des Themas = Mengen ohne Handwerkszeug. `sourceEngine` gibt die Regel als `fits` an
  `CourseEngine.nextSeedFitting` (nur Terme umformen: `termPick.nextTermSeed`, `fractionPick.fractionPoolOf`). Gäste bis M14-5b in der
  Bruchrechnung: winkel, hyperbel, diffquot, grenzwert dürfen wurzeln und expln dabeihaben (`TERM_GUESTS`). Nummern mit Baustein nur für die
  drei Gesetze (`numberBlocks`), sonst `plainNumbers`; `courseForBlock(FRACTIONS, 'potenzgesetze')` → `potenzen-wurzeln`. Typische Fehler nach
  Vorsilben (`errorCatalog.ts`: `frac-`, `pot-`/`wg-`, `log-`); gezielt üben sucht per `activityOf` (`practice.ts`); „Gezielt üben“ auf einer
  Lernkarte nimmt das Thema, zu dessen Fehlern sie gehören (`courseOfError` in `CardBody.tsx`). Abwechslung je Thema und Stufe ohne Zufall
  (`termShares` in `termPick.ts`; Test in `catalog.test.ts`, zwei Stufen 5 unter den Kennzahlen, Zahlen in PLAN-M14). Browser-Test in
  `e2e/gliederung.spec.ts` („Algebra: Terme umformen geteilt …“).
- **Konstruktion (seit M15 Schritt 1a)** ist das zweite Fach mit `outline`: `Course.section` = Zwischenüberschrift auf der Seite des Gebiets
  (`sectionsOf` in `catalog.ts`), `Course.place` = Fundstelle klein auf der Kachel; Einzelheiten in `konstruktion.md`.
