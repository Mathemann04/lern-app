---
paths:
  - "src/engine/kon/**"
  - "src/engine/explain/konCards.ts"
  - "src/ui/kon/**"
  - "src/ui/guided/PictureOrder.tsx"
  - "e2e/konstruktion.spec.ts"
  - "docs/PLAN-M15.md"
  - "docs/konstruktion/**"
---

# Notizen: Konstruktion 1 (M15, Spur E)

Plan: docs/PLAN-M15.md („Feste Regeln für die Inhalte“ gelten für alles), Stoff in eigenen Worten: docs/konstruktion/. Skripte, Prüfungen und
Buch liegen den Sitzungen nicht vor: nur aus diesen Dateien schreiben, Unklares als Frage in den Plan. Fundstellen (Kürzel und Folie) nur als
Kommentar im Code, nie in der App; Bilder selbst zeichnen, nie nach Folien, Buch oder Prüfung.

## Fach und Gliederung (Schritt 1a, 28.12.2026)

- Fach `konstruktion` in `ui/catalog.ts` mit `outline: true` wie Mathe (Seite des Fachs mit allen Gebieten, kommende blass), drei Stufen
  (`levelNames`), `mix`. Fünf Gebiete `kon-grundlagen` (violett), `kon-urformen` (orange), `kon-umformen` (smaragdgrün), `kon-trennen` (rosé),
  `kon-fuegen` (blau). Kommende Themen baut `konSoon(id, title, place, description, icon, { section, meanwhile })`; wird ein Thema gebaut,
  ersetzt es seinen Eintrag an derselben Stelle, Id und `place` bleiben.
- `Course.section` = Zwischenüberschrift (aufeinanderfolgende Themen mit derselben stehen zusammen, `sectionsOf` in `catalog.ts`),
  `Course.place` = Fundstelle klein auf der Kachel („Buch 2.1 und 2.5“, „Vorlesung“). Beides allgemein, andere Fächer ohne Änderung.
- Themen-Ids `kon-…` (`isKonCourse`, in `isQuizCourse` enthalten), Engine über `ui/courseEngines.ts`, gezielt üben über `konFinder` in
  `ui/practice.ts` (`kon/focus.ts`), Bilder über `ui/FigureById.tsx`, Fehlerkatalog `errorCatalog.ts`, Lernkarten `explain/konCards.ts`
  (Ordner = Id des Themas). Test der Gliederung in `ui/catalog.test.ts`.

## Engine `src/engine/kon/`

- `engine.ts`: Wissensfragen und erzeugte Aufgaben wie Werkstoffkunde (`quiz/topicEngine.ts`), Vorsilbe des Zufalls „kon“, `KON_CALC_SHARE` 0,5.
  Neues Thema: Sammlung in `BANKS`, Generatoren in `GENERATORS`, Denkfehler in `misconceptions/index.ts`, Karten, Eintrag im Katalog mit `parts`.
- `bank/<thema><stufe>.ts` mit `single`, `multi`, `match`, `order` aus `bank/shared.ts` (Nummer = Stufe · 100 + n, nie neu vergeben, neue Antworten
  hinten anhängen). Mindestens 15 Fragen je Stufe, ab Vertiefung mindestens die Hälfte Verständnisfragen (Test).
- **Eine Liste von Fehlern:** Erzeugte Aufgaben tragen dieselben Denkfehler `kon-mis-…` wie die Fragen, keine eigenen Rechenfehler, solange nicht
  gerechnet wird. Name und falsche Aussage in `misconceptions/<thema>.ts`, „Warum ist das falsch?“ in `<thema>Why.ts` (nennt nie die Antwort;
  passt der allgemeine Text nicht, eigenes `why` an der Antwort). Jeder Generator nennt in `errors` genau die Denkfehler, die er zeigen kann
  (Test); sonst findet „Gezielt üben“ nichts.
- Daten statt Texte: `sandCasting.ts` (Maße der Sandform, fünf Werkstücke, elf Schritte `SAND_STEPS`, Teile `MOLD_PARTS`, drei Kernverfahren) und
  `processes.ts` (elf Verfahren `PROCESSES` mit Ast, Füllung, Werkstoffen; `PART_CASES` = Teile mit passendem Verfahren; `reasonsAgainst` rechnet
  aus Werkstoff, Stückzahl, Masse und Merkmal, was gegen ein Verfahren spricht; `falseReasons` = Gründe, die nie zutreffen; `twisted` = geänderte
  Bedingung mit neuer Wahl). Fragen, Bilder und Erklärungen lesen dieselben Daten. Ein neuer Fall braucht genau ein bestes Verfahren
  (Test: jedes andere angebotene hat einen Grund gegen sich, von den Gründen zur Auswahl stimmt genau einer).
- Generatoren (`generators/`): `sandguss.ts` (Bilder ordnen mit 5, 7, 11 Bildern; „Was kommt als Nächstes?“), `sandform.ts` (beschriften, antippen und
  benennen, Kernverfahren), `verfahren.ts` (am Bild erkennen, Bild wählen, einteilen, vergleichen), `wahl.ts` (Verfahren wählen → ausschließen →
  geänderte Bedingung).

## Festlegungen zum Inhalt (Form- und Gießverfahren)

- **Sandguss von Hand in elf Schritten**; der Kern wird gleich nach dem Bereitlegen gebaut, noch vor dem Formen. Weil die Lage dieses Schritts sonst Ansichtssache
  wäre, sagt es jede Aufgabe zum Ordnen dazu (`note`).
- **Speiser** sitzt direkt auf dem Gussteil, am besten über einer dicken Stelle, und speist beim Erstarren nach. Einguss und Speiser werden mit dem Oberkasten geformt.
- **Einteilung in drei Äste:** Dauermodell mit verlorener Form (Hand-, Maschinen-, Maskenformen), verlorenes Modell mit verlorener Form (Feinguss, Vollform),
  Dauerform ohne Modell (Kokille, Niederdruck, Druckgießen warm und kalt, Schleudern). Strangguss steht außerhalb des Baums (`branch: null`).
- **Druckgießen:** Warmkammer für niedrig schmelzende Legierungen (Zink), Kaltkammer für Aluminium; Stahl und Gusseisen nie.
- Keine Stückzahl- oder Massengrenze abfragen: Die Fälle liegen deutlich auf einer Seite (Feingießen scheidet erst ab 300 kg aus, laut Vorlesung geht es bis
  200 kg); „kommt darauf an“ steht in „Vergleichen“ nicht zur Wahl (`holds: null`, z. B. Stahl beim Schleudergießen). Teile, bei denen der übliche Grund strittig
  wäre, nennen das Verfahren in `skip` (Felge, Laufrad, Saugrohr: auch rund oder hohl, also kein Schleudergießen anbieten).
- **Häufigster Fund der inhaltlichen Prüfung (28.12.2026):** Der allgemeine Text eines Denkfehlers verriet die Antwort einer einzelnen Frage. Bei jeder neuen
  Frage die allgemeinen Texte ihrer falschen Antworten neben die richtige legen; klingt es ähnlich, ein eigenes `why` mit einer Gegenfrage schreiben.

## Bilder `src/ui/kon/`

- Ids und Bedeutung oben in `figures.ts` (`kon-sand`, `kon-ablauf`, `kon-form`, `kon-kerne`, `kon-prinzip`, `kon-baum`); ungültige Ids ergeben null
  (Test: jede Id in Fragen, Aufgaben und Karten ergibt ein Bild). Nummern und Hervorhebung zusammen sind verboten (verrieten die Antwort),
  ebenso ein Name in der Beschreibung für Vorlesehilfen (`konFigureText`).
- `KonFigure.tsx` (Rahmen, Sandform, Kernverfahren, Baum, Ablauf zum Durchblättern `data-testid="sand-flow"`), `SandStep.tsx` (elf Schritte), `ProcessView.tsx`
  (Prinzipbilder), `parts.tsx` (Kasten, Modell, Kern, Pfanne, Pfeil), `shapes.tsx` (Farben `K`, Sandmuster `useSand`, Umrisse). Koordinaten der
  Sandform nur aus `sandCasting.ts` (Teilungsebene y = 0, oben negativ), nie im Bild von Hand.
- Farben `--kon-*` in `src/index.css`, je einmal hell und dunkel: Sand, Korn, Kern, Modell, Kasten, Schmelze, Wachs, Schaum usw. Neue Stoffe dort ergänzen.
- `FigureChoice` in `FigureById.tsx` zeigt ein Bild ohne Rahmen (Antwort als Bild, Bilder ordnen).

## Tests

- `kon/giessverfahren.test.ts` (Fragen, Aufgaben, Wahl, Denkfehler, Abwechslung: 200 Aufgaben je Stufe mit mindestens 100 Formen, keine über 3 %),
  `kon/figures.test.ts` (Bild passt zur Aufgabe, Umrisse, Nummern überdecken sich nicht), `kon/guessing.test.ts` (Ratefallen; neue Themen laufen
  von selbst mit), Browser-Test `e2e/konstruktion.spec.ts` (sucht sich seine Aufgaben über `seedWith(Stufe, Schritt)` aus der Engine).
