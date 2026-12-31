---
paths:
  - "src/engine/kon/**"
  - "src/engine/explain/kon*Cards.ts"
  - "src/ui/kon/**"
  - "src/ui/guided/PictureOrder.tsx"
  - "e2e/konstruktion*.spec.ts"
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

- `engine.ts`: Wissensfragen und erzeugte Aufgaben wie Werkstoffkunde (`quiz/topicEngine.ts`), Vorsilbe des Zufalls „kon“, Anteil erzeugter Aufgaben `KON_CALC_SHARE` 0,5
  (`konCalcShare(course)`: Kosten 0,7, dort wird in der Klausur gerechnet; Biegen, Schweißteile, Umformgrundlagen und Additive Fertigung 0,7; Montage, Spanteile, Umformteile, Löten und Druckteile 0,6).
  Neues Thema: Sammlung in `BANKS`, Generatoren in `GENERATORS`, Denkfehler in `misconceptions/index.ts`, Karten, Eintrag im Katalog mit `parts`.
- `bank/<thema><stufe>.ts` mit `single`, `multi`, `match`, `order` aus `bank/shared.ts` (Nummer = Stufe · 100 + n, nie neu vergeben, neue Antworten
  hinten anhängen). Mindestens 15 Fragen je Stufe (Kosten 12), ab Vertiefung mindestens die Hälfte Verständnisfragen (Test).
- **Fehler:** Erzeugte Aufgaben tragen dieselben Denkfehler `kon-mis-…` wie die Fragen. Wo gerechnet wird, kommen Rechenfehler `kon-…` dazu
  (`errorRules.ts` mit `KON_ERROR_RULES` und `konErrorRulesOf(course)`, je Thema eine Datei wie `errorRulesKosten.ts`: Name, Beispiel als Formel, Text); Wissensfragen nutzen sie nie (Test). Name und falsche Aussage in `misconceptions/<thema>.ts`, „Warum ist das falsch?“ in `<thema>Why.ts` (nennt nie die Antwort;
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

- **Produktion** (`kon-produktion`, 1b): `valueChain.ts` (Kette aus Stationen arbeit, liegen, transport mit Stunden und Zuwachs; `leadTime`, `endValue`, `scaled` zum
  Kürzen, falsche Skizzen `variantPoints`, Nummern `chainMarks`), `selection.ts` (Anlässe `OCCASION_CASES`, Ablauf `SELECTION_STEPS`, Kostenfälle `SELECTION_CASES` mit
  `cheapest` = klarer Sieger oder null, Maßnahmen `TRADES` mit Wirkung je Ziel), Generatoren `wert.ts` und `auswahl.ts`. Zahlen, €, h und % nur über `format.ts`
  (rundet kaufmännisch, `format.test.ts`; das Eurozeichen steht hinter der Formel, KaTeX kennt es nicht; `RichText` hält es bei der Zahl, ebenso „Ø“ mit geschütztem Leerzeichen vor einer Zahl).
- **Gusswerkstoffe** (`kon-gusswerkstoffe`, 1b): `castMetals.ts` (Graphitformen, sechs Werkstoffe, `METAL_CASES` mit `needsAgainst`, Kurzzeichen), `fluidity.ts` (Modell der
  Gießspirale, nur Richtungen), `feeding.ts` (Gussteil aus Abschnitten, `cavities` = Regel, `solidField` = Abstand zum Sand für Bild und Film), `castDefects.ts` (fünf Gussfehler, drei
  Phasen der Schwindung), Generatoren `werkstoff.ts` und `giessbarkeit.ts`. Teile gibt es auch gespiegelt (Id mit „-r“).
- **Kosten** (`kon-kosten`, Schritt 2): `costs.ts` (Maschine mit Kaufpreis, Dauer, Zinssatz, sonstigen Fixkosten, Lohn, Material, Energie, Kapazität; `CostLine` = Fixkosten,
  variable Kosten, Kapazität; Grenzstückzahl, `choose`; alles als Bruch in Euro), `costCases.ts` (Teile, Menge, erfundene Maschinen), `EXAMPLE` = Zahlen der Karten. Generatoren
  `kostenArten.ts` (Arten, Kosten je Stück, Abschreibung und Zins, Wert), `kostenGeraden.ts` (beschriften, antippen, Skizze), `kostenGrenze.ts` (rechnen, rückwärts, verschieben ohne Zahlen, Änderung mit neuer Zahl),
  `kostenWahl.ts` (Maschine wählen, knapper Fall, Kostenvergleich in Klausurlänge, drei Maschinen), gemeinsame Schritte `kostenShared.ts`: `amountStep` baut aus Ergebnis und typischen
  Fehlern den Schritt für beide Arten (geführt Antworten, frei `numeric`); null, wenn weniger als drei falsche Werte bleiben (6 % neben der Lösung, 3 % voneinander).
- **Montage** (`kon-montage`, Schritt 3a): eigene Notizen in `konstruktion-montage.md`. **Spanteile** (`kon-spanteile`, 3b): `konstruktion-spanteile.md`. **Klausurmodus** (Schritt 4): `konstruktion-klausur.md`. **Biegen** und Biegeteile (`kon-biegen`, `kon-umformteile`, Schritt 5): `konstruktion-biegen.md`. **Schweißen und Löten** (`kon-schweissteile`, `kon-loeten`, Schritt 6): `konstruktion-schweissen.md`. **DIN 8580 und Grundsätze** (`kon-din8580`, `kon-grundsaetze`, Schritt 7): `konstruktion-grundsaetze.md`. **Grundlagen der Umformtechnik** (`kon-umformgrundlagen`, Schritt 8): `konstruktion-umformen.md`. **3D-Druck** (`kon-additiv`, `kon-druckteile`, Schritt 9): `konstruktion-druck.md`.
- **Stellen gut und ungünstig gezeichnet** (`designSpots.ts`, `generators/spots.ts`, `ui/kon/SpotTiles.tsx`): allgemein, für jedes Gestaltungsthema wiederverwenden (Muster `bendSpots.ts` mit `BendSpotView.tsx`).
- **Freier Modus** (Kosten, Montage, Spanteile, Biegen, Umformteile, Schweißteile, Umformgrundlagen, 3D-Druck, `free: true` am Generator, Stufen mit `free` im Katalog): wie Chemie, je Schritt Ziffernblock oder Antworten. `free` gilt für den ganzen Generator: Jede seiner Aufgaben braucht einen Schritt mit Zahl (Test), sonst teilen. `NumericAnswer.plain` = Einheit als Text („€ im Jahr“),
  Zahl ohne Zehnerpotenz mit Abständen bei den Tausendern; `also` lässt den auf Cent gerundeten Betrag gelten; `AmountSpec.round` rundet falsche Antworten (krumme Cent verrieten sie).

## Festlegungen zum Inhalt (Produktion, Gusswerkstoffe)

- Der Wert wächst nur beim Bearbeiten, Liegen und Transport sind waagerecht, die Linie beginnt über null (Rohstoffe). Durchlaufzeit = alles vom ersten bis zum letzten Arbeitsgang.
- Ablauf der Auswahl (Anforderungen → sammeln → Ungeeignete streichen → Zeit, Kosten, Qualität vergleichen → entscheiden) ist eine **eigene Festlegung** (Frage im Plan).
- Kosten: Zahlen erfunden und so gekennzeichnet; der Sieger ist mindestens ein Zehntel billiger. Die Grenzstückzahl gehört zu „Kosten und Wirtschaftlichkeit“.
- Lunker: dicke Stelle ohne offenen Weg (Dicke nimmt nie ab) zu einem Speiser, der dicker ist als die Stelle darunter. Frage immer nach dem **Gussteil** (auch im
  Speiser entsteht ein Hohlraum); bleibt es dicht, ist der Speiser die Antwort. Heuvers-Kreise erst in Schritt 13.
- Gestaltung, die gegen zwei Gussfehler hilft, steht mit `also` in `DEFECTS`; beide kommen nie zusammen vor (Test). „Keine scharfen Sprünge“ gilt für das
  Eingusssystem, nicht für das Teil.
- Speiser und Schwindmaß trennen: Der Speiser gleicht das Schrumpfen beim **Erstarren** aus (bei Gusseisen hilft der wachsende Graphit), das Schwindmaß das des festen
  Teils. „Schneller“ nur für Tempo, sonst „… der Zeit sparen“.
- Keine Zahlen zu Schwindung oder Festigkeit abfragen, nur klare Vergleiche; die Zahlen eines Kurzzeichens stehen darin.

## Festlegungen zum Inhalt (Kosten)

- „Fixkosten“ und „variable Kosten“ ausschreiben, $FK$ und $VK$ nur in der Formel der Karte mit Erklärung (FK heißt in der Vorlesung auch Fertigungskosten). Zins auf den halben
  Kaufpreis, Abschreibung gleichmäßig über die Nutzungsdauer. Lohn ist variabel, wenn er je Stück bezahlt wird; die Aufgabe sagt es dazu.
- Eindeutige Aufgaben: Menge mindestens 10 % neben der Grenzstückzahl. Knappe Fälle (`maschine-knapp`) fragen Zahl **und** Begründung (Menge wächst oder sinkt).
- Begleittexte hängen an der Lage: Kapazität nur erwähnen, wenn sie gegeben ist; stimmt eine falsche Antwort zur Hälfte, sagt der Text, welche Hälfte; Maschinennamen aus
  den Daten einsetzen (`limitStep` mit `names`); die Erklärung eines Schritts nimmt den nächsten nicht vorweg (`COST_CHANGES.shows` gegen `why`). Tests in `kostenRechnung.test.ts`.
- Klausurniveau: keine Formel in der Aufgabe. Zahlen sind erfunden, nie die aus dem Skript. Nicht hier, sondern Schritt 12: Maschinenstundensatz, Break-even, Gewinn, Rentabilität, Amortisation.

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
  In 1b wieder der häufigste Fund, auch bei erzeugten Aufgaben; `retells` in `topicSuite.ts` fängt seitdem die groben Fälle ab, die feinen nicht.

## Bilder `src/ui/kon/`

- Ids und Bedeutung oben in `figures.ts` (`kon-sand`, `kon-ablauf`, `kon-form`, `kon-kerne`, `kon-prinzip`, `kon-baum`, `kon-wert`, `kon-treppe`, `kon-auswahl`, `kon-dreieck`,
  `kon-gefuege`, `kon-spirale`, `kon-guss`, `kon-erstarren`, `kon-gussfehler`, `kon-schwinden`); ungültige Ids ergeben null
  (Test: jede Id in Fragen, Aufgaben und Karten ergibt ein Bild). Nummern und Hervorhebung zusammen sind verboten (verrieten die Antwort),
  ebenso ein Name in der Beschreibung für Vorlesehilfen (`konFigureText`).
- `KonFigure.tsx` (Rahmen, Sandform, Kernverfahren, Baum, Ablauf zum Durchblättern `data-testid="sand-flow"`), `SandStep.tsx` (elf Schritte), `ProcessView.tsx`
  (Prinzipbilder), `parts.tsx` (Kasten, Modell, Kern, Pfanne, Pfeil), `shapes.tsx` (Farben `K`, Sandmuster `useSand`, Umrisse). Koordinaten der
  Sandform nur aus `sandCasting.ts` (Teilungsebene y = 0, oben negativ), nie im Bild von Hand.
- Farben `--kon-*` in `src/index.css`, je einmal hell und dunkel: Sand, Korn, Kern, Modell, Kasten, Schmelze, Wachs, Schaum usw. Neue Stoffe dort ergänzen.
- 1b: `ValueStairs.tsx` (Wertlinie, Treppe zum Zusammenschieben `data-testid="value-stairs"`), `SelectionView.tsx` (Tabelle, Dreieck), `MetalView.tsx` (Gefüge, Spirale, Gussfehler,
  Schwindung), `CastingView.tsx` (Gussteil im Schnitt, Film `solidify`). Wo der Text von „Stelle 1“ spricht, stehen die Nummern auch im Bild.
- Kosten (2): Ids in `costFigures.ts` (`kon-geraden`, `kon-regler`, `kon-tabelle`, `kon-wertverlust`, `kon-stueck`; die Zahlen stehen in der Id), gezeichnet in `CostView.tsx`: Kostengeraden,
  Maschinentabelle `machine-table`, Kostengeraden zum Anfassen `data-testid="cost-play"` (Regler `cost-count`, Satz `cost-verdict`, Knopf „Zur Grenzstückzahl“), Wert über der Zeit, Balken je Stück.
  Maschine A, B, C immer in `--kon-a/-b/-c`. Beschriftungen weichen Linien und Rand aus: `countLabels` (oben) und `Limits` mit `avoid` (Grenzstückzahl links oder rechts der Linie).
- `FigureChoice` in `FigureById.tsx` zeigt ein Bild ohne Rahmen (Antwort als Bild, Bilder ordnen).

## Tests

- **Neues Thema:** `konTopicSuite({ course, forbidden, minCards, minQuestions, quiet: [] })` aus `kon/topicSuite.ts` in einer eigenen Testdatei aufrufen (Fragen, Aufgaben, `errors` der Generatoren genau, Denkfehler
  auf Karten, „Warum falsch“ nennt nie die Antwort, mit `quiet` auch: keine Erklärung verrät einen späteren Schritt, seit Schritt 9; Abwechslung); daneben eine Datei `…Rechnung.test.ts`, die aus dem Aufgabentext oder dem Bild nachrechnet.
- `kon/giessverfahren.test.ts` (Fragen, Aufgaben, Wahl, Denkfehler, Abwechslung: 200 Aufgaben je Stufe mit mindestens 100 Formen, keine über 3 %),
  `kon/figures.test.ts` (Bild passt zur Aufgabe, Umrisse, Nummern überdecken sich nicht), `kon/guessing.test.ts` (Ratefallen; neue Themen laufen
  von selbst mit), Browser-Tests `e2e/konstruktion.spec.ts` und `konstruktion-guss.spec.ts` (1b; sucht sich seine Aufgaben über `seedWith(Stufe, Schritt)` aus der Engine),
  `konstruktion-kosten.spec.ts` (geführt, frei, Regler), `konstruktion-montage.spec.ts`, `konstruktion-spanteile.spec.ts`, `konstruktion-biegen.spec.ts`, `konstruktion-schweissen.spec.ts`, `konstruktion-grundsaetze.spec.ts`, `konstruktion-umformen.spec.ts`, `konstruktion-druck.spec.ts`. `kostenRechnung.test.ts` liest die Zahlen aus dem Aufgabentext und rechnet mit eigenen Formeln nach.
