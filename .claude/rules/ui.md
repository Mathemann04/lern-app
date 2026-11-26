---
paths:
  - "src/ui/**"
  - "src/App.tsx"
  - "src/main.tsx"
  - "src/index.css"
  - "index.html"
  - "e2e/**"
  - ".github/**"
  - "playwright.config.ts"
---

# Notizen: Oberfläche, Browser-Tests, Veröffentlichung, Farben

Wörtlich aus CLAUDE.md (Abschnitt „Aufbau“) hierher verschoben. Claude Code lädt
diese Datei automatisch, sobald eine passende Datei gelesen oder geändert wird.
Neues Wissen über diesen Bereich gehört hierher, nicht in CLAUDE.md.

- `src/ui/`: Oberfläche (React). Formeln nur über `Formula`
  (`src/ui/Formula.tsx`), das setzt alles in voller Größe (`\displaystyle`).
  Aufbau wie bei Brilliant in `catalog.ts`: Fächer (seit M6 Schritt 1 große
  Kacheln auf der Startseite mit `description`, `icon`, `tone`; Fächer ohne
  spielbares Gebiet, `isSubjectAvailable`, nur in der Zeile „Demnächst“) →
  Seite des Fachs `#/fach/<id>` (`SubjectScreen.tsx`: Klausur-Karte bei Fächern
  mit `mock`, spielbare Gebiete als Kacheln, „Themen mischen“, kommende
  Gebiete in „Demnächst“, Lernkarten unter „Nachlesen“, dort später auch
  „Nachschlagen“; in Fächern mit `activities`, also Mathe seit M6 Schritt 3, statt der Gebiete
  die Tätigkeiten als Kacheln in ihrer Farbe, `subjectCourses`, `CourseTile` aus `AreaScreen.tsx`,
  und „Demnächst“ aus `soon`) → Gebiete → Themen (Stufe und Art wählen, üben; ohne spielbare Stufe blass
  mit „kommt bald"); neue Inhalte dort eintragen. Je Thema: Stufen mit
  Vorschau-Formeln und `available` (geführt spielbar), `free` (freier
  Modus da), `focus` (gezieltes Üben da), Lernkarten-Ordner `cards`. Jedes
  Gebiet hat eine Farbe (`tone`) und ein Bild, jedes Thema ein Bild
  (`AreaIcon.tsx`, SVG in der Tonleiter `tone-*`). Die Engine eines Themas
  lädt `courseEngines.ts` erst beim Üben (`planGuidedTask` für geführt,
  `prepareFree` für frei, `formOf` für die Form einer Aufgabe). Bei einer
  neuen Aufgabe zieht `PracticePage.tsx` (`PickNewTask`) eine Nummer, deren
  Form nicht unter den letzten zehn dieser Stufe ist (`src/ui/recentForms.ts`,
  eigener Speicherschlüssel `rechenweg-formen`); Wissensfragen kommen dabei
  reihum, keine doppelt, bevor alle der Stufe und der angekreuzten
  Unterthemen dran waren (`pickNewSeed` in
  `practice.ts`, Runde je Thema und Stufe in `src/state/questionRounds.ts`,
  Schlüssel `rechenweg-fragen`, „Fortschritt löschen" leert ihn).
  Seiten über `#/…` (`routes.ts`): Start `#/` (ohne Kopf mit Logo und ohne
  Begrüßung: „Weitermachen", Klausur-Karte, Fächer, „Demnächst"), Fach
  `#/fach/chemie`, Gebiet `#/gebiet/grundlagen`, Thema `#/thema/brueche`,
  geführt üben `#/ueben/brueche/1` (neue Aufgabe) bzw.
  `#/ueben/brueche/1-4711` (bestimmte Aufgabe), frei üben
  `#/frei/ableiten/1-4711` (ohne freien Modus geht es geführt weiter),
  gezielt üben mit `?fokus=<Fehlerregel>` (z. B.
  `#/ueben/ableiten/2?fokus=cos-sign`); alte Adressen ohne Thema
  (`#/ueben/1-4711`) gehören zum Ableiten. Lernkarten in Ordnern nach
  Themen `#/karten`, `#/karten/brueche`, `#/karten/ableitungen/product`,
  `#/fortschritt` (je Fach, siehe unten),
  `#/einstellungen`, Testseite `#/galerie` (Link in den Einstellungen;
  Übersicht wie die Startseite: Fach, Gebiete, Themen aus `GALLERY_COURSES`
  in `catalog.ts`, dazu die Schreibweise-Beispiele aus `samples.ts`, auch die
  für Stufe 5 von „Gleichungen umstellen"; je Thema eine Seite
  `#/galerie/brueche` mit Stufen und Aufgaben und „Abwechslung je Stufe":
  Formen der Aufgaben 1 bis 200 je Stufe, auf Knopfdruck in kleinen Portionen
  gezählt). Startseite, Fach, Gebiet, Einstellungen, Mischseite,
  `routes.ts` und `catalog.ts` kommen ohne Mathe-Engine und KaTeX aus
  (Ladezeit); alle anderen Seiten lädt `App.tsx` erst bei Bedarf. Ob es
  eine Lernkarte oder einen typischen Fehler aus der Adresse gibt, prüfen
  `cards/cardRoute.ts` und `practice.ts`. Hauptmenü `MainNav.tsx`: am Handy
  Leiste unten (Start, Lernkarten, Fortschritt, Einstellungen), ab `md` oben
  rechts (sonst nichts im Kopf), in Aufgaben ausgeblendet (das X führt zum Thema). Unterseiten
  haben oben `BackLink` („← Ordner", eine Ebene höher; Gebiet, Mischung und
  Klausur-Überblick führen zur Seite ihres Fachs). Die Nummer einer Aufgabe
  steht klein ganz unten (`TaskFooter` in `TaskParts.tsx`), über der Aufgabe nur
  „Stufe 2 · Leite ab“. Daneben, solange die Aufgabe offen ist, „Überspringen“
  (`TaskFooter`, M6 Schritt 2; Ziel wie „Nächste Aufgabe“ über `nextTaskHref` in
  `routes.ts`; `src/ui/skip.ts` merkt sich die übersprungene Aufgabe nur im
  Arbeitsspeicher, bis eine andere gezeigt ist: `taskShown` in `useRememberForm`;
  die nächste zeigt „Aufgabe übersprungen“, `SkipNotice`). Nichts wird als
  gelöst oder Fehler gezählt; Fehler davor bleiben gezählt. Fortschritt `#/fortschritt` je Fach: geübte Themen als
  kurze Karten (zuletzt geübtes oben, letzte zehn Aufgaben, häufigster Fehler),
  „Einzelheiten“ klappt Stufen und Fehler mit „Gezielt üben“ auf; nicht
  geübte Themen in einer Zeile.
  Lernbildschirm geführt in `src/ui/guided/`, frei in `src/ui/free/`
  (für alle Themen gleich: Beschriftung, Tastatur und Prüfung kommen aus
  der Engine des Themas als `FreeTask`; MathLive mit eigener
  Bildschirm-Tastatur `keyboard.ts`, je Thema über `keyboardLayouts`:
  Ableiten mit zwei Seiten „Standard" (mit Taste y) und „Mehr Funktionen",
  Brüche mit den Buchstaben der Aufgabe, bei Bausteinen $e^x$, ln, sin,
  cos, tan, bei Hyperbelfunktionen $e^x$, sinh, cosh, tanh, bei Wurzeln √,
  bei komplexen Zahlen $\mathrm{i}$; Umstellen mit allen Buchstaben der Aufgabe
  (bis zu sieben) und √, ab Stufe 4 mit $e^x$, ln und $\log_a$, mit $\pi$ im
  Ergebnis oder einem Winkel einer komplexen Zahl in der Aufgabe (Stufe 5) $\pi$, bei Winkel- und
  Hyperbelfunktionen mit zweiter Seite „Funktionen" (sin, cos, tan, ihre
  Umkehrfunktionen, sinh, cosh, tanh, Areafunktionen; auch bei $f'' = k^2 f$,
  für arcosh und arsinh); wird erst im
  freien Modus geladen), gemeinsame Teile in
  `src/ui/task/`. Lernkarten in
  `src/ui/cards/` (`CardSheet.tsx`: Fenster über der Aufgabe, die
  Zurück-Taste schließt nur das Fenster). Lange Formeln in
  `FitWidth` (`src/ui/FitWidth.tsx`) setzen sich selbst kleiner, bis sie
  passen (ohne Umbruch); im geführten Modus nur Antworten, die eine
  einzige Formel sind, Antworten mit Text brechen um. Texte mit Formeln
  über `RichText` (Formeln zwischen `$…$`). Die Gleichung oben in einer Aufgabe steht in `FitWidth` (`TaskIntro`, Mathe
  seit M6 Schritt 4 wie Chemie; vorher brach KaTeX lange Gleichungen nach dem Gleichheitszeichen um). Arbeitsauftrag und Hinweis
  unter der Aufgabe (z. B. „Alle Buchstaben stehen für positive Zahlen.",
  `note`) zeigt `TaskIntro` in `src/ui/task/TaskParts.tsx`.
- `e2e/`: Browser-Tests (Playwright). Im freien Modus vor dem Tippen warten,
  bis das Feld bereit ist und den Fokus hat (`math-field[data-ready]`,
  `toBeFocused`): MathLive setzt den Fokus leicht verzögert. Den Fokus in einer
  Schleife setzen (`expect(...).toPass`, wie `typeInto` in `lines`, `matrices`,
  `vectors`): Bei GitHub ging er unter Last manchmal kurz danach verloren.
- `.github/workflows/app.yml`: prüft jeden Pull Request, veröffentlicht `main`. Seit 15.11.2026 laufen „Prüfen“
  (Typen, Stil, Tests, Bauen) und die Browser-Tests in zwei Hälften (`--shard`) gleichzeitig, etwa 10 statt 27 Minuten;
  bei GitHub bekommt ein gescheiterter Browser-Test einen zweiten Versuch (`retries` in `playwright.config.ts`, steht
  im Bericht als „flaky“). Ein Fehler, der auch im zweiten Versuch kommt, ist echt: Ursache suchen, nie Tests abschalten.
- Farben zentral in `src/index.css`:
  - `accent-*` ist die Farbe des Gebiets: `data-tone="blue"` an einer Seite
    oder Kachel färbt alles darin, ohne Angabe Blaugrün (App); Töne orange,
    blue, violet, pink, cyan, indigo, sky, fuchsia. `App.tsx`
    setzt den Ton je Seite (`toneOf`).
  - Dunkles Design über die Klasse `dark` am html-Element (Einstellung
    „Aussehen", `useTheme.ts`, Skript in `index.html`). Die Leitern `zinc`,
    `red`, `green`, `amber` werden dort umgedreht, deshalb `bg-surface`
    statt `bg-white`, `bg-raised` für den gewählten Teil eines Umschalters,
    `text-on-accent` auf farbigen Knöpfen, nie `text-white` auf Farbe.
  - Dort auch die dezenten Animationen (`animate-*`, aus bei „Bewegung
    reduzieren").
- `.github/workflows/app.yml` installiert den Test-Browser notfalls ohne Zusatzpakete (`--with-deps` scheitert, wenn GitHub
  die Ubuntu-Server nicht erreicht; dann fiel bis 11.11.2026 auch die Veröffentlichung aus).
- `#/klausur/<fach>` (Klausur-Überblick, Fächer mit `mock`) und `#/wiederholen/<fach>` (heute fällige Wiederholung, leitet zur Aufgabe mit
  `?wiederholen=<fach>`; Vorrang `fokus` vor `mischen` vor `wiederholen`; `taskExitHref` in `routes.ts` sagt, wohin X und „Zur
  Übersicht" führen). Beide lädt `App.tsx` erst bei Bedarf; Startseite und Überblick kommen ohne Chemie-Engine und KaTeX aus (nur
  `engine/quiz/schedule.ts` und `numbers.ts`). Der Fortschritt verweist oben auf den Klausur-Überblick.
- Tätigkeiten (M6 Schritt 3): ein Thema mit `blockCombos` (bisher „Gleichungen umstellen") hat statt
  `CourseScreen.tsx` die Seite `ActivityScreen.tsx` (gleiche Adresse `#/thema/<id>`): „Was soll
  drankommen?" (Bausteine in Gruppen, „Alle", „Keine", „nur"), „Wie verschachtelt?" (Stufen 1 bis 5 als
  Umschalter, am Handy nur die Zahl, Kurzname `name` an der Stufe; ein Beispiel aus der Auswahl über
  `exampleLatex` der Engine, „Anderes Beispiel"), Art und Knopf „Stufe 3 geführt üben · 2 Bausteine",
  gesperrt mit Hinweis und Knopf „Stufe 5 wählen". Gemeinsame Teile in `CourseParts.tsx` (`ModeSwitch`,
  `LevelProgressLine`, `CourseLinks`). Eigene Farbe eines Themas `tone` (sonst die des Gebiets,
  `courseTone`): Vereinfachen orange, Gleichungen umstellen blau, Ableiten violett. Die Tätigkeit
  „Vereinfachen" ist bis Schritt 6 die Seite der Brüche (Id `brueche`). Zurück-Links der Mathe-Themen
  und -Gebiete führen zur Seite des Fachs.
- Freier Modus (M6 Schritt 4b-3): bei Gleichungen mit Zahlen neben „Prüfen“ der Knopf „Keine Lösung“ (`FreeTask.noSolution`).
- Freier Modus mit Kästchen (M7 Schritt 1b, `FreeTask.entries`): `ui/free/EntryInput.tsx`, je Kästchen ein `MathInput`
  (`autoFocus` nur im ersten), Markierung aus `FreeVerdict.marks` (rot bei falsch, sonst gelb). Browser-Tests tippen über
  `math-field[aria-label="…"]` mit `focus()`; Enter in einem Bruch prüft nicht, darum dort „Prüfen“ klicken.
  Eine Auswahl (`shape: 'choice'`) zeigt `label` als Text vor den Knöpfen, ohne Text „Der Winkel ist“ (seit M7 Schritt 4b
  auch „Lage der drei Vektoren:“ mit Rechtssystem, Linkssystem, komplanar).
- Ein `fieldset` wird im Browser nie schmaler als sein breitester Inhalt: Steht darin eine Formel mit `FitWidth`, braucht es
  `min-w-0` (Fehler vom 12.11.2026 auf der Seite „Gleichungen umstellen“, Browser-Test in `e2e/blocks.spec.ts`).
- Seit M7 Schritt 6 gibt es den Ton `emerald` (Geraden und Ebenen, smaragdgrün wie im Plan) und im freien Modus die Kästchen
  `param` (Parameterform: Spalten in Klammern, dazwischen „+ t“, Namen „2. Eintrag des Stützvektors“, „1. Eintrag des
  Richtungsvektors“ bzw. „… des 2. Richtungsvektors“; am Handy bricht die dritte Spalte um) und `equation`
  (Koordinatenform □ x + □ y + □ z = □, Namen „Zahl vor x“ … „Rechte Seite“) in `ui/free/EntryInput.tsx`.
- Seit M7 Schritt 8a gibt es den Ton `rose` (Matrizen und Gleichungssysteme, Rosé wie im Plan) und im freien Modus die
  Kästchen `matrix` (Raster in großen Klammern, `cols` Spalten, Namen „Zeile 2, Spalte 1“; bei vier Spalten schmaler) in
  `ui/free/EntryInput.tsx`.
- Seit M7 Schritt 8b das Falk-Schema als eigenes Bild `ui/draw/FalkScheme.tsx` (CSS-Raster statt SVG, Felder mit KaTeX,
  Linien `border-zinc-400`, Hervorhebung `bg-accent-100`/`bg-accent-200` mit Rahmen `ring-accent-*`; hell und dunkel über
  die Tonleiter), seitlich wischbar, wenn es nicht passt.
- Seit M7 Schritt 9a setzt `RichText` `**…**` fett (`<strong>`, auch über eine Formel hinweg, der Zustand läuft durch den
  Absatz); vorher standen die Sternchen in Erklärungen und Fehlertexten sichtbar da. Test in `RichText.test.ts`. Auf Lernkarten
  bleiben Sternchen verboten (Test seit 8b).
- Seit M7 Schritt 9b Sarrus als eigenes Bild `ui/draw/SarrusScheme.tsx` (CSS-Raster mit fünf gleich breiten Spalten,
  darüber ein SVG mit Linien in Prozent, also ohne Messen; Plus `var(--vec-a)`, Minus `var(--vec-b)`; am Ende liegen die
  Zahlen auf `bg-surface` über den dünnen Linien). Die Rechnung steht als ein `aligned` in einer `FitWidth`.
- Seit M7 Schritt 11c der Schieberegler in `ui/draw/VectorFigure.tsx` (`SliderControls`, `data-testid="param-slider"`):
  `input type="range"` über die Nummern der Stellen (Name „Wert von a“, `aria-valuetext` „a gleich 2,75“), daneben der
  Wert als Formel, darunter Knöpfe zu den besonderen Stellen (`aria-pressed`); das Bild ist das fertige Bild der Engine
  zur Stelle (`slider.frames`), bei einem neuen Bild wieder der Startwert.
- Seit M7 Schritt 12c Gauß-Jordan als eigenes Bild `ui/draw/JordanScheme.tsx` (CSS-Raster: Zeilenname, 2n Einträge mit
  Strich in der Mitte, Umformung; Zeile mit den Namen der Hälften bleibt immer stehen, damit nichts springt), erst nach der
  Antwort; geänderte Einträge gleiten mit `animate-step-in` neu herein.
- Seit M7 Schritt 13 (Handy): `RichText` setzt einen Absatz, der nur aus einer Formel besteht, in `FitWidth` (min 0,6; vorher
  verbreiterten Tabellen in Fragen die ganze Seite); Formel und Satzzeichen bleiben nur zusammen (`gluable`), wenn die
  Formel kurz ist (höchstens 60 Zeichen LaTeX und 22 sichtbare) und höchstens ein Gleichheitszeichen hat, sonst ragten
  Rechenketten in Erklärungen heraus. Die Gleichung oben (`TaskIntro`) und Antworten aus einer Formel schrumpfen bis 0,6.
  `VectorFigure`: Höhe höchstens `FIGURE_MAX_HEIGHT` (min(260px, 32dvh)), Breite folgt; Beschriftungen (`data-label`)
  weichen nach jedem Zeichnen einander aus (`spreadLabels`: über, unter, neben den Platz per `margin`, nicht per
  `translate`, das die Mitte setzt). Sarrus-Schema am Handy `max-sm:text-sm`.
- Seit M13 Schritt 3a die Tätigkeit „Grenzwerte“ (Ton `sky`, Bild `limit` in `AreaIcon.tsx`); im freien Modus Tastatur `limit`
  (`LIMIT_KEYBOARD`: ∞, π, e hoch, ln, Wurzel) und `FreeTask.noSolutionLabel` (Knopf „Existiert nicht“ statt „Keine Lösung“);
  Lernkarten-Beispiele `{ limit: … }` zeigt `CardBody.tsx` als Rechenweg (`TaskLines`). Browser-Test `e2e/limits.spec.ts`.
- Seit M13 Schritt 4a-1 ist „Ableiten“ eine Tätigkeit mit Bausteinen (`ActivityScreen.tsx`, zwei Gruppen „Funktionen“ und
  „Regeln“, `onlyInGroup`: „nur“ wirkt in der Gruppe); die Stufen heißen wie bei den anderen Tätigkeiten. Browser-Test
  `e2e/derivatives.spec.ts`.
- Seit M13 Schritt 3b Graphen als eigenes Bild `ui/draw/FunctionGraph.tsx` (SVG 320 × 220, Gitter mit Abstand 1, 2, 5 mal
  10^k, Zahlen mit Dezimalkomma, Namen als KaTeX darüber; mehrere Ausschnitte: „Hineinzoomen“ fährt sie stetig an,
  `data-view` am Bild = erreichter Ausschnitt; „Bewegung reduzieren“ springt zum letzten; „Typischen Fehler zeigen“).
  Im Lernbildschirm beim Ergebnis (`task.resultGraph`), auf Lernkarten unter dem Rechenweg.
- Seit M11 Schritt 1b-2a im freien Modus (`FreeTaskScreen.tsx`): Bild des Tragwerks (`plan.statics`) unter der Aufgabe,
  beim Ergebnis und am Ende des Lösungswegs das Freikörperbild (`resultStatics`, dort auch `resultText`), Schritte mit
  `estimate` fehlen im Lösungsweg; Knopf „Ziffern zeigen“ (`FreeTask.digits`, Kasten `data-testid="digits-hint"`, Ziffern
  in Kästchen, zählt nicht als Hilfe). `EntryInput.tsx`: mehrere einzelne Zahlen (nur `number`) stehen in einem Raster,
  Gleichheitszeichen und Kästchen untereinander.
- Seit M10 Schritt 1a-3 (Physik frei): `ui/numeric/NumberAnswer.tsx` mit `label` vor der Zahl und Einheiten zum Antippen
  (`answer.units`: Gruppe „Einheit“, Knöpfe mit `aria-pressed` und Namen in Worten wie „Kilohertz“; „Prüfen“ erst mit Zahl und
  Einheit; `onSubmit(value, text, unit)`). `FreeTaskScreen` zeigt bei `FreeTask.quantity` den Ziffernblock statt MathLive
  (ohne eigenen Knopf „Prüfen“), das Bild „drei Skalen“ (`quantity.thermo`) und baut die Rückmeldung je Prüfung neu auf.
- Seit M13 Schritt 4a-2 hat die Tastatur beim Ableiten bei Aufgaben mit $e$ oder $\pi$ als Zahl (`KeyboardSpec.constants`,
  `needsConstantKeys` in `check/derivativeFree.ts`) die Tasten $e$ und $\pi$ statt $y$ und Komma (`derivativeKeyboard(true)`);
  Browser-Test in `e2e/derivatives.spec.ts` (Tasten über `data-keycap-value`).
- Seit M13 Schritt 4b-1 die Kästchen-Form `term` (`EntryGroup`, ein ganzer Term, bisher Ableitungen in der Klausuraufgabe 4):
  Name darüber in `FitWidth`, Kästchen über die ganze Breite, Name für Vorlesehilfen „Deine Ableitung“ (`EntryInput.tsx`), seit
  Schritt 5a-2a mit `EntryGroup.name` auch anders („Deine Umkehrfunktion“, Klausuraufgabe 3).
- Seit M11 Schritt 1b-3 Spielwiesen: `#/spielwiese/<thema>` (`routes.ts`, nur Themen mit `playground` im Katalog, Bereich
  Start), Seite `ui/mech/PlaygroundPage.tsx` (lädt `App.tsx` erst bei Bedarf), Kachel mit Bild `playground` unter dem Üben auf
  der Seite der Tätigkeit (`ActivityScreen.tsx`). Einzelheiten in `.claude/rules/mechanik.md`.
- Seit M13 Schritt 4b-2 das Bild „Tangente und Steigung“ `ui/draw/TangentGraph.tsx` (SVG 320 × 336: oben f, unten f' auf
  derselben x-Achse; Tangente und f' violett `--vec-r`, eigene Ableitung blaugrün gestrichelt `--vec-c`, rot `--vec-bad`, wo sie
  nicht passt, `data-fits`; „Tangente laufen lassen“ (6 s, `data-playing`), Regler „Stelle x“ (`data-testid="tangent-slider"`,
  `data-index` am Bild), Wertezeile `tangent-readout`, „Typischen Fehler zeigen“ ohne `user`). Beim Ergebnis
  (`task.resultTangent`), im freien Modus in der Rückmeldung mit `verdict.answer`, auf Lernkarten unter dem Rechenweg. Gitter und
  Zahlen an den Achsen gemeinsam mit `FunctionGraph` in `ui/draw/graphAxes.ts`. Formeln in Texten mit `$ {…}$` (Klammern: KaTeX
  bricht nicht am ≈ um); nie `` `$${'{'}…` `` schreiben, daraus machte der Build ungültigen Code.
- Seit M11 Schritt 2a Bilder eines Tragwerks als Antworten (`Choice.statics`, `ChoiceContent` in `TaskScreen.tsx`, zwei
  Spalten wie die Vektor-Bilder; `GuidedStep.pictureColumns: 1` stellt sie am Handy untereinander, ab `sm` zwei Spalten).
- Seit M11 Schritt 2b-1 Antworten als Pfeile im Bild (`Choice.arrow` = Name des Pfeils in `step.statics`): `TaskScreen.tsx`
  gibt dem Bild `tap` (antippen wählt die Antwort, schon falsch gewählte und nach dem Lösen keine; der gefundene Pfeil rot),
  darunter „Tippe den Pfeil im Bild an oder wähle seinen Namen.“ und die Namen als Knöpfe im Raster (3 bzw. 4 Spalten,
  `min-h-11`). Browser-Tests tippen an einer Stelle, die `document.elementFromPoint` dem Pfeil zuordnet, mit
  `click({ position })` am Bild (nach einer falschen Wahl rollt die Seite zur Rückmeldung).
- Seit M13 Schritt 5a-1 das Gebiet „Funktionen“ (`funktionen-graphen`, Ton `pink`, Bild `inverse`: Kurve und Spiegelbild an der
  gestrichelten Winkelhalbierenden) mit der Tätigkeit „Funktionen“; im freien Modus Tastatur `inverse` (`INVERSE_KEYBOARD`: x,
  Hochzahlen, Klammern, √, ∛, e hoch, ln). Lernkarten-Beispiele `{ fkt: … }` zeigt `CardBody.tsx` als Rechenweg. Browser-Test
  `e2e/functions.spec.ts` (Brüche in MathLive: nach dem Nenner mit „ArrowRight“ hinaus, sonst landet alles im Nenner).
- Seit M11 Schritt 2b-2 im freien Modus „Pfeile setzen“ (`FreeTask.arrows`, `checkArrows`): `FreeTaskScreen.tsx` zeigt statt des
  Bilds der Aufgabe `arrows.figure(choice)` („Dein Freikörperbild“), darunter `arrows.prompt` und die Leiste
  `ui/draw/ArrowPalette.tsx` (allgemein, auch für Physik: je Gruppe ein `fieldset` mit Kacheln `min-h-14`, Antippen schaltet
  kein Pfeil → Pfeil → umgedreht → kein Pfeil, Zeichen der Richtung als kleines SVG, gewählt in `--vec-a`; markierte Gruppen
  nach dem Prüfen rot bzw. gelb). Die Wahl wird ohne Reihenfolge verglichen (`arrowKey`), damit die Rückmeldung bleibt,
  solange sich nichts ändert. `FreeTask.instruction` ersetzt den Arbeitsauftrag, `FreeTask.solution` den Lösungsweg (dort
  auch Bilder eines Tragwerks als Antwort, `answer.statics`). `Course.freeHint` ersetzt „Selbst eintippen“ in `ModeSwitch`.
- Seit M13 Schritt 5a-2b hat die Tastatur der Umkehrfunktion bei Funktionen mit Parameter dessen Taste neben $x$
  (`KeyboardSpec` `{ kind: 'inverse', param: 'a' | 'k' }`, `inverseKeyboard(param)` in `ui/free/keyboard.ts`); Browser-Test in
  `e2e/math-exam.spec.ts` („Umkehrfunktion mit Parameter“, Taste über `.MLK__keycap` mit dem Text `a`).
- Seit M11 Schritt 2c-1 dürfen Bilder eines Tragwerks als Antwort größer sein (`PlanarFigure.large`: bis 200 px hoch und 340 px
  breit statt 150 und 300; zwei Teile nebeneinander wären sonst zu klein), Gelenke zwischen Teilen sind Ringe (`hinges`,
  `data-hinge`); Einzelheiten in `.claude/rules/mechanik.md`.
- Seit M13 Schritt 5a-3 das Bild „Bedingungen auf der Zahlengerade“ `ui/draw/SetLines.tsx` (`task.resultSets` beim Ergebnis, auf
  Lernkarten unter dem Rechenweg; reines HTML: Zeilen mit Balken in `--vec-a`, letzte Zeile $D_f$ in `accent-600`, gefüllte und
  leere Punkte, Stellen in gleichen Abständen, `data-testid="set-lines"`, `data-row`). Mathe-Engines dürfen `hasFreeTask` setzen:
  sagt es nein, zeigt `PracticePage.tsx` die Aufgabe auch im freien Modus geführt (bisher nur Chemie und Physik).
- Seit M13 Schritt 5a-4 das Bild „Spiegeln“ `ui/draw/MirrorGraph.tsx` (SVG 300 × 300, quadratisch; `task.resultMirror` beim Ergebnis,
  im freien Modus nach „Richtig!“ und am Ende des Lösungswegs, auf Lernkarten unter dem Rechenweg; `data-testid="mirror-graph"`,
  `data-mirrored`, Kurven `data-curve` f/inverse/mistake, Balken `data-bar` domain/range (Linien: im Browser-Test `toBeAttached`,
  nicht `toBeVisible`, weil ihre Box keine Höhe hat), `data-line="diagonal"`). „Spiegeln“ 2,4 s, Punkt (x, y) → (x + t(y − x),
  y + t(x − y)); $f$ `--vec-a`, $f^{-1}$ `--vec-r`, $D_f$ `--vec-c`, $W_f$ `--vec-b`; Namen der Balken über der x-Achse bzw. rechts
  der y-Achse (die Zahlen stehen gegenüber). Ohne `inverse` nur Graph und Balken, ohne Knöpfe.
- Seit M13 Schritt 5b-1 (Graph ablesen) kann `FunctionGraph` feste Gitterlinien zeigen (`GraphFigure.ticks`: Lage und Zahl als
  KaTeX, `data-tick`, Brüche 16 px, sonst 13 px, unter der x-Achse bzw. links der y-Achse) und Namen an einer festen Stelle
  (`GraphLine.labelAt`). `task.graph` steht unter der Aufgabe (geführt in `TaskHeader`, frei unter `TaskIntro`); der freie Modus
  zeigt `resultGraph` nach „Richtig!“ und am Ende des Lösungswegs.
- Seit M13 Schritt 5b-2a zeigen Klausuraufgaben die Ausgangslage über `TaskGiven` (`ui/exam/ExamParts.tsx`, für „Klausuraufgabe
  üben“ und die Probeklausur): Text, Formel, Hinweis, darunter `ExamTask.graph` als `FunctionGraph`, nach der Abgabe
  `resultGraph`. Browser-Test „Graph ablesen“ in `e2e/math-exam.spec.ts` (Graph im Bereich „Aufgabe“, Funktionsgleichung als
  Kosinus eingetippt).
- Seit M13 Schritt 5b-3 kann `FunctionGraph` eine Kurve aufbauen (`graph.build`): Knopf „Kurve aufbauen“, Ablauf aus
  `ui/draw/buildTimeline.ts` (`buildMoment`: Ausschnitt wächst, je Stufe Übergang und Halt, Ausschnitt zurück; Test daneben),
  während des Aufbaus `data-build="run"` (sonst `idle`/`done`), `data-stage`, Kurven `data-curve="build"` (blau) und `"target"`
  (blass gestrichelt), Hilfslinien der Stufe nur beim Halt, Liste `data-testid="build-steps"` (wächst mit, bleibt stehen); „Typischen
  Fehler zeigen“ springt ans Ende und zeigt `mistake.curves` (`data-curve="mistake"`). Der Stand gehört zu seinem `build` (ein anderer Graph beginnt von vorn, ohne Effekt).
  Browser-Tests in `e2e/functions.spec.ts`.
- Seit M13 Schritt 5c-1 heißen Gebiete und Tätigkeiten wie in Skript und Lehrbuch: Gebiet „Algebra“ (Id `grundlagen`), „Lineare Algebra
  und analytische Geometrie“ (`lineare-algebra`), Tätigkeiten „Terme umformen“ (`brueche`, orange) und „Gleichungen lösen“ (`umstellen`,
  blau), Lernkarten-Ordner ebenso. „Terme umformen“ hat Bausteine (`ActivityScreen.tsx` statt `CourseScreen.tsx`), Stufen mit Kurznamen
  Zahlen, Produkte, Summen, Zerlegen, Profi. `PartPicker.tsx` zeigt die Gruppen in der Reihenfolge ihrer Bausteine. Browser-Test
  `e2e/fraction-blocks.spec.ts`.
- Seit M13 Schritt 5c-2c das Bild „Faktoren zählen“ `ui/draw/FactorCount.tsx` (reines HTML: je Tafel ein CSS-Raster mit gleich breiten Spalten,
  `minmax(2em, 1fr)` in `w-max` und `FitWidth`, damit oben und unten Paare stehen; Kästchen `--vec-a`, übrig nach dem Kürzen `--vec-r`,
  negative Hochzahl `--vec-b`, Fehler `--vec-bad`). `task.resultFactors` beim Ergebnis, frei nach „Richtig!“ und im Lösungsweg, Lernkarten der
  Potenzgesetze unter dem Rechenweg. `data-testid="factor-count"` mit `data-state` start/run/done, `data-panel`, `data-box` top/bottom mit
  `data-cancelled`, Fehler `data-testid="factor-mistake"` mit `data-rule`, Kästchen `data-box` extra/missing. Browser-Tests in `e2e/powers.spec.ts`.
- Seit M13 Schritt 5c-3a hat die Tastatur der Brüche bei den Logarithmengesetzen die Tasten $e$, ln, lg und $\log_{a}$ (`KeyboardSpec`
  `fraction` mit `logs: 'log'`, bei e hoch ln nur $e$ mit `logs: 'exp'`; `fractionKeyboard(…, logs)` in `ui/free/keyboard.ts`). Browser-Test
  `e2e/logs.spec.ts`.
- Seit M13 Schritt 5c-3c das Bild „Hochzahlen-Leiter“ `ui/draw/ExponentLadder.tsx` (reines HTML: CSS-Raster mit Namen links und Bahn rechts,
  Breite in em, `useFit` setzt es nur beim ersten Zeichnen und beim Drehen kleiner, nicht in jedem Bild des Ablaufs; Pfeile `--vec-a`, „zusammen“
  `--vec-r`, Fehler `--vec-bad`/`--vec-muted`). Ablauf `ui/draw/ladderTimeline.ts` (reine Rechnung mit Test: `ladderStart`, `ladderMoment(figure, ms)`,
  `ladderDuration`), gezeichnet mit `requestAnimationFrame`. `task.resultLadder` beim Ergebnis, frei nach „Richtig!“ und im Lösungsweg, Lernkarten
  der Logarithmengesetze unter dem Rechenweg. `data-testid="exponent-ladder"` mit `data-state` start/run/done, `data-ladder`, Zeilen `data-row`
  term/total/right/wrong (`display: contents`, im Browser-Test die Pfeile darin prüfen), Pfeile `data-arrow` mit `data-from`/`data-to` (drei Stellen),
  Fehler `data-testid="ladder-mistake"` mit `data-rule`. Knöpfe „Aneinandersetzen“ bzw. „Abzählen“. Browser-Tests in `e2e/logs.spec.ts`.
- Seit M13 Schritt 6a-1 die Tätigkeit „Funktion untersuchen“ (Ton `fuchsia`, Bild `curve` in `AreaIcon.tsx`: zwei Äste an einer gestrichelten
  Polstelle, Kringel), nur geführt (`free: false`, „Frei kommt bald“). Lernkarten-Beispiele `{ unt: … }` als `TaskLines`. Browser-Test `e2e/curve.spec.ts`.
- Seit M13 Schritt 6a-3 das Bild „Graph entsteht mit“ `ui/draw/CurveSketch.tsx` (SVG 320 × 250: Bild 200 hoch, darunter das Schema als Streifen;
  `step.sketch` in der grünen Rückmeldung nach „Richtig!“ über „Weiter“, `task.resultSketch` beim Ergebnis, Lernkarten unter dem Rechenweg).
  `data-testid="curve-sketch"` mit `data-state` run/done, Merkmale `data-mark` excluded/pole/hole/zero (`data-at`, beim Kringel `data-value`),
  Felder `data-field` plus/minus/mistake, Kurve `data-curve="f"`, Streifen `data-testid="sketch-scheme"` mit `data-label` (N1, P2, H), verdeckter
  Ast `data-hidden-branch`, Fehler `data-mistake="pole"`; Knöpfe „Nachzeichnen“ (Ausschnitt wächst von links, 2,6 s) und „Typischen Fehler zeigen“
  (`data-rule`). Plus und Minus als gezeichnete Kreise (`SignGlyph`), nicht als Schriftzeichen. Browser-Tests in `e2e/curve.spec.ts`. Seit 6b-1 dazu
  Asymptote (`data-asymptote`), Enden der Kurve (`data-curve="ends"`), Fehler `data-mistake="asymptote"` (Notizen in `engine-untersuchen.md`).
- Seit M13 Schritt 6b-2: Tastatur `curve` (`CURVE_KEYBOARD`: Semikolon, x, Hochzahlen, Klammern), `ExamEntries.hint` über den Kästchen im
  `EntryEditor`, `EntryGroup.name` auch bei `number`; `TaskGiven` zeigt nach der Abgabe `ExamTask.resultSketch` als `CurveSketch`.
- Seit M5 Schritt 2c-1 „Im Bild antippen“ allgemein (`Choice.spot` = Nummer einer Stelle in `step.figure`): `TaskScreen.tsx`
  gibt `FigureById` ein `SpotTap` (`ui/guided/SpotTap.tsx`: `TapLayer` unter den Linien rot/grün, darüber unsichtbare Flächen
  bzw. Streifen `data-tap`, `SpotMark` mit `data-spot` und `data-state` open/wrong/found); Knöpfe darunter im Raster.
- Seit M5 Schritt 2c-2 „Beschriften“ (`MatchRow.spot`, `isLabelStep`): `ui/guided/SpotLabels.tsx` zeichnet das Bild selbst, darunter
  `label-picker` (`data-spot`, Namen als Knöpfe), Liste „Beschriftung“ (`data-row`, `data-verdict`); `SpotTap.found` ist eine Menge, neu
  `active`. Einzelheiten in `werkstoffkunde.md`.
- Seit M13 Schritt 6b-3: Skizzen als Antworten `ui/draw/CurveChoice.tsx` (`Choice.curveSketch`, `ExamOption.curveSketch`; SVG 240 breit, Stellen darunter,
  `data-testid="curve-choice"`, falsch gewählt `data-wrong-range` rot; in der Klausur zwei Spalten, Auswertung mit Bild); `CurveSketch` mit „Herauszoomen“
  (`data-testid="zoom-out"`, `data-zoom` start/run/out, dann „Zurück zum Ausschnitt“).
- Seit M13 Schritt 7b schreibt `FunctionGraph` die Namen der Punkte (`GraphPoint.label`) rechts oberhalb dazu (`data-label`).
- Seit M13 8b-2a: `GraphLine.bar` als Balken (7 px, `data-bar`), z. B. $W_f$ an der y-Achse.
- Seit M13 Schritt 7d „Berührstelle ziehen“ in `FunctionGraph` (`graph.sweep`): Zustand `sweepRun` gehört zu seinem `sweep` (anderer Graph: wieder
  das fertige Bild), `data-sweep` idle/run/on und `data-found` am Bild; Tangente `data-sweep="tangent"` mit `data-hit`, Strecke `data-sweep="gap"`,
  Punkt `data-sweep="touch"`; Teile mit `hit` erst, wenn gefunden. Regler und Sätze in `ui/draw/SweepControls.tsx` (Name „Berührstelle x0“,
  `data-testid="sweep-slider"`, `sweep-readout` mit `data-hit` = Name der Tangente oder none), `drag` über pointerdown/-up am Regler; der Regler liegt mit `relative z-10` über dem Satz, weil KaTeX unsichtbar nach oben ragt und
  sonst die Finger abfängt (auch in `TangentGraph`), Knopf „Berührstelle wandern lassen“, Ablauf
  `ui/draw/sweepTimeline.ts` (rein, mit Test).
