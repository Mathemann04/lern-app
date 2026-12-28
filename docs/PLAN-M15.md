# M15: Konstruktion 1

Status: **Plan geschrieben am 28.12.2026, wartet auf Freigabe** („Offene Fragen an den Nutzer“). Programmiert ist noch nichts.
Seit 28.12.2026 eigene **Spur E** ([SPUREN.md](SPUREN.md)): Der Nutzer möchte jetzt mit Konstruktion beginnen („Kannst du mit
Konstruktion beginnen?“). Das ersetzt die Entscheidung vom 20.11.2026, erst die vier anderen Spuren fertig zu bauen.

Entwurf zum Ansehen und Anfassen (privat, nur für den Nutzer): https://claude.ai/artifact/PJSoumxtpBmFqNxfLNsTTJ. Er zeigt die
Seite des Fachs, das Gebiet „Gießen“, ein Thema mit Stufen und Unterthemen, eine Aufgabe mit Antippen im Bild, den Gussknoten und
die Rückfederung zum Anfassen, einen Kostenvergleich in drei Schritten, eine Lernkarte, den Klausur-Überblick, eine
Klausuraufgabe und die Passungen. Der Entwurf ist nur ein Muster; die App baut alles neu aus der Engine.

Grundlage sind die Notizen in [konstruktion/](konstruktion/):

| Datei | Wofür |
| --- | --- |
| [konstruktion-unterlagen.md](konstruktion/konstruktion-unterlagen.md) | Inhalt der Vorlesung in eigenen Worten: Regeln mit Grund (5), Rechenwege mit Gegenproben (6), Klausur (7), typische Fehler (8), Widersprüche (11) |
| [lernaufgaben-konstruktion.md](konstruktion/lernaufgaben-konstruktion.md) | Lernziele, Lernkarten, Aufgaben und Zufallsbereiche je Thema (L1 bis L9) |
| [werkzeuge-konstruktion.md](konstruktion/werkzeuge-konstruktion.md) | Rechner W1 bis W8, davon für M15 nur die Rechenwege; W7 Passungen |
| [simulator-bauauftraege-konstruktion.md](konstruktion/simulator-bauauftraege-konstruktion.md) | Simulatoren K1 bis K6; nicht Teil von M15 |

Damit ist Schritt 0 des alten Rahmens (Unterlagen auswerten) für den vorhandenen Stoff erledigt; eine eigene Datei
`KONSTRUKTION.md` braucht es nicht. Vorbild für Aufbau und Technik ist Werkstoffkunde ([PLAN-M5.md](PLAN-M5.md)).

## Warum so

- **Die Klausur** dauert 90 Minuten und liegt zwischen dem 25.01. und dem 12.02.2027. Sie hat zwei Teile mit je 45 Punkten, je
  Vorlesung einen: **Fertigungsverfahren** und **Fertigungsgerechte Konstruktion**. Gefragt sind Wissen und Rechnungen;
  Formelsammlung, Tabellen und Diagramme werden gestellt.
- **Keine Zahlen auswendig:** Laut Vorlesung zählen Zusammenhänge, Regeln mit Grund und Rechenwege. Tabellenwerte stehen deshalb
  immer in der Aufgabe. Wissensfragen fragen nach Richtung und Grund („dünner oder dicker als die Wand, und warum?“).
- **Es fehlt noch viel Stoff:** Vorhanden sind Grundlagen, Gießen, additive Fertigung, der Anfang der Pulvermetallurgie und Blech
  biegen. Es fehlen Umformen (außer Biegen), Trennen, Fügen, Beschichten, Stoffeigenschaften ändern, dazu zerspanungs- und
  fügegerechtes Gestalten. Geschätzt sind das **35 von 90 Punkten**. Die Folien dazu sind noch nicht ausgegeben (Nutzer, 28.12.2026);
  bis dahin hilft ein Lehrbuch („Fehlende Kapitel“ unter „Schritte“).
- **Die Zeit ist knapp:** In vier bis sechs Wochen sind nicht alle Schritte aller fünf Spuren zu schaffen. Darum steht vorn, was
  Punkte bringt und gerechnet wird, und der Klausurmodus kommt schon nach den ersten vier Themen. Jeder Schritt ist für sich nützlich.

## Aufbau in der App

Wie Werkstoffkunde und Chemie: Fach → Gebiete → Themen → Unterthemen zum Ankreuzen → drei Stufen, oben die Klausur-Karte, dazu
„Themen mischen“ und Lernkarten. Fach `konstruktion`, Titel „Konstruktion 1“, Farbe Orange.

| Gebiet (Farbe) | Themen | Unterthemen |
| --- | --- | --- |
| **Grundlagen der Fertigung** (violett) `kon-grundlagen` | Kosten und Wirtschaftlichkeit `kon-kosten` | Kostenarten; Abschreibung, Zins und Maschinenstundensatz; Kostenvergleich und Grenzstückzahl; Break-even und Gewinn; Rentabilität und Amortisation |
| | Fertigungsverfahren nach DIN 8580 `kon-din8580` | Hauptgruppen und Zusammenhalt; Gruppen; Prozessketten; Verfahren nach Stückzahl |
| | Grundsätze des fertigungsgerechten Gestaltens `kon-grundsaetze` | Wer legt Kosten fest; Toleranzen und Rauheit; Nachhaltigkeit; Checkliste |
| **Gießen** (orange) `kon-giessen` | Gießverfahren `kon-giessverfahren` | Form und Modell; Abläufe; Verfahren wählen; Gussfehler |
| | Modell, Schwindung und Gusstoleranzen `kon-modell` | Modell, Form und Kern; Modellmaß; Formschräge; Toleranz und Bearbeitungszugabe; Zeichnungskette |
| | Gießgerecht gestalten `kon-giessgerecht` | Wanddicken und Übergänge; Rippen, Radien und Knoten; Kreismethode und Speiser; Kerne und Hinterschneidungen; Teilung, Formschräge, Entformen |
| **Additive Fertigung und Pulvermetallurgie** (himmelblau) `kon-additiv` | Additive Verfahren `kon-additivverfahren` | Verfahren einordnen; Stärken und Grenzen; Schichten, Druckzeit und Toleranz |
| | 3D-druckgerecht gestalten `kon-druckgerecht` | Überhang, Brücke, Auskragung; Lage auf dem Druckbett; Löcher, Spalte, Gewinde |
| | Pulvermetallurgie `kon-pulver` | Kette vom Pulver zum Teil; Einsatz und Grenzen; Sintertemperatur |
| **Blech umformen** (smaragdgrün) `kon-blech` | Biegeradius und Rückfederung `kon-biegen` | Biegefehler; kleinster Biegeradius; Rückfederung |
| | Zuschnitt und biegegerechtes Gestalten `kon-zuschnitt` | Zuschnittlänge; Mindestmaße (Loch, Stufe, Schenkel); Teil beurteilen |
| **Trennen, Fügen, Beschichten** (rosé) `kon-weitere` | kommt noch | sobald Folien oder Lehrbuch da sind; auch Tiefziehen und Massivumformen |
| **Technisches Zeichnen** (indigo) `kon-zeichnen` | kommt noch | Toleranzen und Passungen (unsicher, ob sie drankommen; Tabellen würden gestellt) |

- Elf Themen mit vorhandenem Stoff. Themen und Gebiete ohne spielbare Stufe stehen blass mit „kommt noch“ an ihrem Platz.
- Die Ids sind fest, sobald der erste Schritt veröffentlicht ist (Regeln wie in PLAN-M4, Teil B).
- **CAx 1** („Räumliches Vorstellen“) gehört nicht zu dieser Klausur und kommt frühestens nach den Klausuren.

### Drei Stufen

Die fünf Stufen der Lernaufgaben werden zu dreien zusammengefasst:

| Stufe | Was das heißt |
| --- | --- |
| **Grundlagen** | Begriffe zuordnen, ungünstig oder günstig erkennen, eine Formel mit glatten Zahlen |
| **Vertiefung** | Regel mit Grund, Schwachstelle antippen und verbessern, Rechnungen mit zwei bis drei Schritten, den richtigen Tabellenwert auswählen |
| **Klausurniveau** | Quer durch das ganze Thema: ganzes Bauteil mit mehreren Schwachstellen beurteilen, Rechnungen mit drei bis sechs Schritten und Entscheidung, rückwärts rechnen, Verfahren wählen und begründen. „Kaum noch schwerer“ |

### Aufgabenarten

Fast alles gibt es schon: Auswahl, „Wähle alle richtigen“, Zuordnen, Ordnen, im Bild antippen (`Choice.spot`), beschriften, geführte
Rechnungen, freie Eingabe mit Einheit. Die Frage aus den Lernaufgaben, ob Zuordnen, Ordnen und Antippen aufwendig sind, ist damit
beantwortet: Die App kann es seit Chemie und Werkstoffkunde.

- **Regel mit Grund** (für Konstruktion besonders wichtig): zwei Schritte in einer Aufgabe, erst die Regel, dann der Grund. Gebaut aus
  den geführten Schritten der Rechnungen, ohne neue Oberfläche.
- **Bauteil beurteilen:** Die Engine setzt einen Querschnitt aus Bausteinen zusammen (Wand, Rippe, Auge, Ecke, Übergang, Kern) und
  baut eine bis drei Schwachstellen ein. Antippen, begründen, bessere Gestalt wählen.
- **Skizzieren:** Wo die Klausur eine Skizze verlangt, heißt es „Zeichne auf Papier, dann vergleiche“; danach „Welche Skizze stimmt?“
  mit Varianten, die typische Fehler zeigen.

### Beispiel einer geführten Rechnung (Klausurniveau, Kostenvergleich)

Maschine A: Anschaffung 60 000 €, sonstige Fixkosten 1000 €/Jahr, variabel 2,30 €/Stück. Maschine B: 150 000 €, 2000 €/Jahr,
1,40 €/Stück. Beide 8 Jahre, Zins 8 %, geplant 20 000 Stück/Jahr (eigene Zahlen, nachgerechnet am 28.12.2026).

| Schritt | Richtig | Falsche Antworten (Fehler) |
| --- | --- | --- |
| 1. Zins von B | $0{,}08 \cdot 75\,000 = 6000$ €/Jahr | 12 000 (voller Wert); 18 750 (Abschreibung); 750 (Zins durch die Nutzungsdauer geteilt) |
| 2. Fixkosten | A 10 900, B 26 750 €/Jahr | ohne Zins; ohne sonstige Fixkosten |
| 3. Grenzstückzahl | $\frac{15\,850}{0{,}90} \approx 17\,611$ Stück/Jahr | dieselbe Zahl in €; 4284 (variable Kosten addiert); 21 611 (Folge des vollen Zinses) |
| 4. Entscheidung | B, 54 750 € gegen 56 900 € | A wegen der kleineren Anschaffung; „gleich teuer“ |

## Bilder

Die Engine rechnet jedes Bild aus der Aufgabe; Tests prüfen, dass Bild und Aufgabe zusammenpassen. Animationen nur auf
Knopfdruck. Bilder der Folien werden nie nachgezeichnet.

| Bild | Thema | Zum Anfassen |
| --- | --- | --- |
| Kostengeraden mit Grenzstückzahl, Kapazität und geplanter Menge; Erlös und Kosten mit Gewinnzone | Kosten | Stückzahl schieben |
| Gussquerschnitt aus Bausteinen mit eingeschriebenen Kreisen | Gießgerecht | Rippe und Radius ändern, der Kreis im Knoten wächst oder schrumpft |
| Bildpaare „ungünstig / günstig“ aus denselben Bausteinen | Gießgerecht, Druckgerecht, Zuschnitt | – |
| Fertigteil, Rohteil und Modell übereinander | Modell | Zugaben nacheinander einblenden |
| Biegeteil im Werkzeug und nach dem Zurückfedern | Biegen | Rückfederungsfaktor schieben |
| Abwicklung mit Biegelinien neben dem gebogenen Teil | Zuschnitt | Teil auf Knopfdruck abwickeln |
| Teil auf dem Druckbett mit Schichten, Überhängen und Last | Druckgerecht | Teil drehen |
| Baum der Fertigungsverfahren mit markiertem Weg | DIN 8580 | – |
| Toleranzfelder von Bohrung und Welle | Passungen | Passung wählen |

Kreis am Knoten aus Wand $s$ und Rippe $s_R$ mit Innenradius $r$ (eigene Herleitung, für die Tests):
$D = \frac{(s_R/2 + r)^2 + (s + r)^2 - r^2}{s + 2r}$, ohne Rundung $D = s + \frac{s_R^2}{4s}$. Er gilt, solange der Kreis die Rundungen
berührt ($D/2 \le s + r$). Beispiel: $s = 20$, $s_R = 14$, $r = 0$ gibt 22,45 mm, mit $r = 6$ schon 25,28 mm.

## Klausurmodus

Wie Werkstoffkunde: Klausur-Karte (Wiederholen, Probeklausur, Klausur-Überblick), Klausuraufgaben wie auf dem Blatt mit Teilen und
Punkten, „Auf Papier gelöst, Antworten zeigen“, Folgefehler, Verlauf. Es liegt keine Altklausur vor; der Bauplan ist aus dem
Semesterplan und den Übungen geschätzt, und die App sagt das.

| Nr. | Klausuraufgabe | Teil | Punkte (geschätzt) | Teile (Beispiele) | ab Schritt |
| --- | --- | --- | --- | --- | --- |
| 1 | Fertigungsverfahren einordnen | FV | 5 | Hauptgruppe und Zusammenhalt, Prozesskette ordnen und zuordnen | 8 |
| 2 | Kosten und Wirtschaftlichkeit | FV | 9 | Fixkosten, Grenzstückzahl, Entscheidung mit Kapazität, Amortisation | 4 |
| 3 | Gießen: Verfahren und Modell | FV | 8 | Verfahren wählen und begründen, Ablauf ordnen, Modellmaß | 6 |
| 4 | 3D-Druck und Pulvermetallurgie | FV | 6 | Verfahren zuordnen, Schichtdicke und Zeit, Einsatz begründen | 9 |
| 5 | Umformen, Trennen, Fügen, Beschichten | FV | 17 | kommt noch | nach Unterlagen |
| 6 | Grundsätze und Kosten | FGK | 5 | Kosten festlegen, Toleranz wählen, Regelkreis | 8 |
| 7 | Gussteil beurteilen und verbessern | FGK | 9 | Schwachstellen antippen, begründen, Kreismethode, bessere Skizze wählen | 4 |
| 8 | 3D-druckgerecht gestalten | FGK | 5 | Lage wählen, Überhang prüfen, Loch und Gewinde | 7 |
| 9 | Blechteil biegen | FGK | 8 | Biegeradius prüfen, Werkzeugradius und Winkel, Zuschnitt | 4 |
| 10 | Zerspanungsgerecht gestalten | FGK | 9 | kommt noch | nach Unterlagen |
| 11 | Fügegerecht gestalten | FGK | 9 | kommt noch | nach Unterlagen |

FV = Fertigungsverfahren, FGK = Fertigungsgerechte Konstruktion, je 45 Punkte. **Probeklausur:** zuerst eine kurze aus dem, was da
ist (45 Minuten, 45 Punkte), die ganze (90 Minuten, zweimal 45) mit den fehlenden Kapiteln. Bestanden ab 40 % als Schätzung wie bei
den anderen Fächern. Der Taschenrechner ist erlaubt (Nutzer, 28.12.2026); die Aufgaben rechnen deshalb mit Zahlen wie in der Praxis.

## Feste Regeln für die Inhalte

1. **Unterlagen nie ins Repo**, alles in eigenen Worten, Bilder selbst gezeichnet, keine Zahlen aus Übungen oder Skriptbeispielen,
   keine Namen. Fundstellen (Kürzel und Folie) nur in Doku und Code, nicht in der App.
2. **Tabellenwerte stehen in der Aufgabe.** Die Tabellen des Skripts werden nicht übernommen. Ausgleichswert $v$: Formel nach DIN 6935
   (Unterlagen 6.5), auf eine Stelle gerundet. Rückfederungsfaktor $k_R$: aus der Näherung für elastisch-plastisches Biegen,
   $k_R \approx 1 - 3x + 4x^3$ mit $x = \frac{r\,R_e}{E\,s_0}$, damit er wie im Skript mit Streckgrenze und $r/s_0$ sinkt und mit dem
   E-Modul steigt (aus dem Gedächtnis, vor dem Bau an einer frei zugänglichen Quelle prüfen). Andere Faktoren als Vorgabe im
   Bereich der Lernaufgaben.
3. **Bei Widersprüchen gilt FGK** als Vorlesungsstand; die strittige Zahl steht in der Aufgabe und wird nie abgefragt.
4. **Festlegungen:** Überhangwinkel gegen die Waagerechte. $\alpha_1$, $r_{i,1}$ am Werkzeug, $\alpha_2$, $r_{i,2}$ am Werkstück,
   $k_R = \alpha_2/\alpha_1 < 1$. Kreismethode vom tiefsten Punkt zum Speiser, Flächen- statt Durchmesserverhältnis. Modellmaß
   $L_M = L_G\,(1 + S/100)$; die Form mit Division gilt auch als richtig. DCT ist die ganze Toleranz, Abmaße $\pm$ DCT/2. Rentabilität und
   Amortisation: Die Aufgabe nennt den Kapitaleinsatz. Sintertemperatur: Die Aufgabe sagt, ob in °C oder Kelvin. „FK“ nie allein
   schreiben (Fixkosten oder Fertigungskosten), sondern ausschreiben.
5. **Nicht abfragen**, bis es geklärt ist: Sintern und die Lücken in den Gruppennummern von DIN 8580, Sandstrahlen, Hot-Box gegen
   Cold-Box, PETG als teilkristallin, Mindestwanddicken als Zahl, FDM-Grenzwerte ohne Vorgabe (Unterlagen, Abschnitt 11).
6. **„Aus dem Gedächtnis“** in den Notizen heißt: vor dem Einbau an einer frei zugänglichen Quelle prüfen; Quelle und Datum in den Code.
7. **Normen:** nur mit Namen nennen. Gusstoleranzen mit den Graden der Vorlesung (ältere Ausgabe der Norm); die Aufgabe gibt die Werte.

## Abwechslung

- **Rechnungen** nach den Kennzahlen aus M2b (unter 200 Aufgaben einer Stufe mindestens 100 Formen, keine öfter als 3 von 100):
  wechselnde gesuchte Größe, vorwärts und rückwärts, Zahl der Varianten und Biegungen, Profilform, Einheiten, Maschinen und Teile.
- **Wissensfragen:** zuerst mindestens **15 je Thema und Stufe**, damit bis zur Klausur alle Themen drankommen; nach den Klausuren auf
  25 wie in Werkstoffkunde. Ab Vertiefung mindestens die Hälfte Verständnisfragen. Rechnen-Themen (Kosten, Biegen, Zuschnitt)
  bekommen mehr Rechnungen und dürfen je Stufe mit 10 Fragen beginnen.
- **Bauteile** aus Bausteinen statt fester Bilder: Lage, Zahl und Art der Schwachstellen wechseln, das Bild wird gespiegelt.

## Katalog der typischen Fehler (Rechnungen)

Wird je Schritt ergänzt; jede Regel bekommt Katalogbeispiel, eigenen Text und Lernkarte.

| Id | Fehler | Beispiel (richtig → falsch) |
| --- | --- | --- |
| `kon-zins-voll` | Zins auf den vollen statt den halben Wert | 6000 → 12 000 €/Jahr |
| `kon-zins-dauer` | Zins durch die Nutzungsdauer geteilt | 6000 → 750 €/Jahr |
| `kon-satz-gesamtzeit` | Maschinenstundensatz durch die Gesamtzeit statt die Nutzungszeit | 12,50 → 10,00 €/h |
| `kon-grenz-einheit` | Grenzstückzahl in € | 17 611 Stück/Jahr → € |
| `kon-grenz-summe` | variable Kosten addiert statt abgezogen | 17 611 → 4284 |
| `kon-grenz-vorzeichen` | Reihenfolge nur oben getauscht | 5000 → −5000 |
| `kon-kapazitaet` | Kapazität der billigeren Maschine vergessen | Entscheidung |
| `kon-rent-prozent` | Rentabilität ohne „mal 100“ | 3,5 % → 0,035 % |
| `kon-ruck-abschreibung` | Rückfluss ohne Abschreibung | 30 000 → 11 250 €/Jahr |
| `kon-radius-walzrichtung` | Zuschlag längs zur Walzrichtung vergessen | 3,9 → 2,4 mm |
| `kon-feder-winkel` | mit $k_R$ malgenommen statt geteilt | 92,8° → 87,3° |
| `kon-feder-radius` | Werkzeug- und Werkstückradius vertauscht | 11,61 → 12,40 mm |
| `kon-feder-mitte` | halbe Blechdicke vergessen | 11,61 → 11,64 mm (zu nah, nur bei dickem Blech) |
| `kon-zuschnitt-plus` | Ausgleichswert addiert | 126,6 → 153,4 mm |
| `kon-zuschnitt-einmal` | Ausgleichswert nur einmal abgezogen | 126,6 → 133,3 mm |
| `kon-zuschnitt-innen` | Innenmaße eingesetzt | 126,6 → 114,6 mm |
| `kon-heuvers-durchmesser` | Durchmesser- statt Flächenverhältnis | 1,21 → 1,10 |
| `kon-heuvers-richtung` | vom Speiser weg gezählt | 1,21 → 0,83 |
| `kon-schwind-minus` | Schwindmaß abgezogen | 253,0 → 247,0 mm |
| `kon-schraege-grad` | 1 : 100 als 1° gelesen | 0,57° → 1° |
| `kon-dct-voll` | DCT als $\pm$-Wert gelesen | 119,1 bis 120,9 → 118,2 bis 121,8 mm |
| `kon-rma-einseitig` | Bearbeitungszugabe nur auf einer Seite | 62,8 → 61,8 mm |
| `kon-druckzeit` | halbe Schichtdicke, halbe Zeit | 90 → 22,5 min |
| `kon-toleranz-mindest` | Mindestwert der Toleranz übersehen | ±0,3 → ±0,18 mm |
| `kon-sinter-celsius` | in °C statt Kelvin gerechnet | 745,5 → 813,8 °C |

Werte, die weniger als 6 % neben der Lösung liegen, fallen als falsche Antwort weg (`tolerantWrongs`). Das trifft Schwindmaß,
Bearbeitungszugabe, Rückfederung (Winkel und Radius) und oft die Zuschnittlänge: Dort zeigen die Antworten den **Rechenweg** statt nur
der Zahl, und frei zählt das Ergebnis mit enger Toleranz.

## Technik (kurz)

- **Engine** `src/engine/kon/` nach dem Vorbild von `src/engine/wk/`: `engine.ts`, `bank/<thema>.ts`, `misconceptions/`,
  `errorRules….ts` je Bereich, `generators/<thema>.ts`, `figures.ts`, `exam/`. Rechenkerne ohne Oberfläche: `costs.ts` (Kosten),
  `bending.ts` (Biegen und Zuschnitt), `section.ts` (Gussquerschnitt aus Bausteinen mit größtem Kreis), `casting.ts` (Zugaben).
  Vorsilbe des Zufalls „kon“, Lernkarten in `explain/konCards.ts`.
- **`section.ts` und `bending.ts`** so bauen, dass die Simulatoren K1 und K2 sie später nutzen können. Das beantwortet die Frage aus
  den Lernaufgaben, ob Bilder und Simulatoren denselben Rechenkern haben sollen: ja.
- **Oberfläche** `src/ui/kon/` (Bilder), Auflösung über `FigureById.tsx`, Katalog `ui/catalog.ts` mit `levelNames`, `mix`,
  `examBlocks`; Klausur über `ui/exam/`. Browser-Test `e2e/konstruktion.spec.ts`. Notizen in `.claude/rules/konstruktion.md`.
- **Gemeinsame Teile** nur ergänzen (Liste der Fächer, Engines der Themen, Fehlerkatalog, Bilder der Gebiete, Klausur).
- **Tests** wie Werkstoffkunde: Rechnungen mit Gegenrechnung aus den Angaben, falsche Antworten nie gleichwertig, Katalogbeispiele,
  jeder Fehler auf einer Karte, Bild passt zur Aufgabe, Ratefallen, Abwechslung, Klausur mit Folgefehlern. Der größte Kreis wird
  gegen ein Raster aus Punkten geprüft, die Zuschnittlänge gegen die Länge der neutralen Faser.

## Schritte

Je Sitzung ein Schritt; danach lässt er sich in der App ausprobieren. Zu jedem Schritt gehören Lernkarten, Tests, Prüfung im Browser
(Handy und Laptop, hell und dunkel) und eine inhaltliche Prüfung.

| Schritt | Inhalt | Aufwand |
| --- | --- | --- |
| 0 | Plan und Entwurf (28.12.2026) | fertig, wartet auf Freigabe |
| 1a | Fach mit allen Gebieten; Thema „Kosten und Wirtschaftlichkeit“, Teil 1: Kostenarten, Abschreibung, Zins, Maschinenstundensatz | Extra hoch |
| 1b | Kosten, Teil 2: Kostenvergleich mit Grenzstückzahl und Kapazität, Break-even, Gewinn, Rentabilität, Amortisation; Bild Kostengeraden zum Anfassen | Extra hoch |
| 2a | „Biegeradius und Rückfederung“ mit Bild zum Anfassen | Hoch |
| 2b | „Zuschnitt und biegegerechtes Gestalten“ mit Abwicklung und Teil zum Beurteilen | Hoch |
| 3a | „Gießgerecht gestalten“, Teil 1: Querschnitt aus Bausteinen, Bildpaare, Schwachstelle antippen, Regel mit Grund | Extra hoch |
| 3b | Gießgerecht, Teil 2: Kreismethode, Rippe, Radius, Übergang bemessen; Gussknoten zum Anfassen | Hoch |
| 4 | Klausurmodus, Teil 1: Klausur-Karte, Klausur-Überblick, Klausuraufgaben 2, 7 und 9 | Extra hoch |
| 5 | „Gießverfahren“ mit Abläufen, Verfahrenswahl und Gussfehlern | Hoch |
| 6 | „Modell, Schwindung und Gusstoleranzen“, Klausuraufgabe 3 | Hoch |
| 7 | „Additive Verfahren“ und „3D-druckgerecht gestalten“, Klausuraufgabe 8 (bei Bedarf geteilt) | Extra hoch |
| 8 | „Fertigungsverfahren nach DIN 8580“ und „Grundsätze“, Klausuraufgaben 1 und 6 | Hoch |
| 9 | „Pulvermetallurgie“, Klausuraufgabe 4 | Hoch |
| 10 | Kurze Probeklausur (45 Minuten, 45 Punkte), Auswertung | Hoch |
| 11 | Prüfung aus mehreren Blickwinkeln, Ratefallen, Doku | Extra hoch |

**Fehlende Kapitel:** Die Folien sind noch nicht ausgegeben. Der Nutzer bietet ein Lehrbuch von Springer an, das den Stoff des
Semesters enthält. Sobald die passenden Buchkapitel oder die Folien im Chat sind, wertet eine eigene Sitzung sie aus („Extra hoch“:
Notizen in eigenen Worten nach `konstruktion/`, Zuschnitt in Themen hier im Plan). Weil dort geschätzt 35 Punkte liegen, kommen ihre
Themen **direkt nach Schritt 4**, vor den Schritten 5 bis 9. Regeln dafür (wie bei Reibung in Mechanik, wo auch das Buch der Maßstab ist):
- **Umfang aus der Gliederung der Vorlesung**, nicht aus dem Buch: Umformen, Trennen, Fügen, Beschichten, Stoffeigenschaften ändern,
  zerspanungs- und fügegerecht gestalten. Was nur das Buch bringt, kommt höchstens in die Lernkarten.
- Jede Notiz nennt ihre Herkunft („nur Lehrbuch“). Kommen die Folien, wird abgeglichen; bei Widerspruch gilt die Vorlesung.
- Vom Buch kommt nichts ins Repo: keine Texte, Bilder, Tabellen oder Beispielzahlen (CLAUDE.md, Urheberrecht).

**Passungen:** ein kleines Thema (ein Schritt, „Hoch“) nach den fehlenden Kapiteln. Abmaße stehen in der Aufgabe, weil Tabellen gestellt
würden; geübt wird das Rechnen (Höchst- und Mindestmaß, Spiel und Übermaß, Art der Passung). In den Klausur-Bauplan kommen sie erst, wenn
feststeht, dass sie drankommen.

**Erst nach den Klausuren:** Simulatoren K1 bis K6, Rechner W1 bis W8, Nachschlagewerk (mit M12), Wissensfragen auf 25 je Stufe,
„Räumliches Vorstellen“ für CAx 1.

## Danach (Ausblick, noch kein Plan)

Die App wächst mit dem Studium: Zu jedem Semester kommen dessen Module nach demselben Schema dazu (2. Semester: Mathematik 2,
Physik 2, Technische Mechanik 2, Konstruktion 2; Liste in STUDIENPLAN.md), jedes mit den Unterlagen des Nutzers. Die Startseite
ordnet die Fächer dann nach Semestern (gehört zu M14).

## Bekannte Risiken

- **Fünf Spuren, vier bis sechs Wochen:** Jeder Schritt hier fehlt bei Mathe, Physik, Mechanik oder Werkstoffkunde. In Mechanik gibt es
  noch keinen Klausurmodus. Gegenmittel: zuerst nur Schritte 1 bis 4, dann neu entscheiden.
- **Fehlender Stoff:** Ohne die übrigen Kapitel deckt die App höchstens etwa 55 von 90 Punkten ab.
- **Geschätzter Bauplan:** offen so gekennzeichnet, wird mit einer Altklausur angepasst.
- **Bauteil-Bilder:** Der Querschnitt aus Bausteinen ist das größte neue Stück. Gegenmittel: in 3a mit vier Bausteinen beginnen (Wand,
  Rippe, Ecke, Auge), den Rest nachziehen.

## Offene Fragen an den Nutzer

1. **Freigabe** (blockiert Schritt 1a): Passen Aufbau, drei Stufen, Reihenfolge und Aussehen im Entwurf?
2. **Lehrbuch von Springer** (blockiert nur die fehlenden Kapitel): Wie heißt es? Zuerst reicht das Inhaltsverzeichnis im Chat; dann nennt Claude
   die Kapitel, die gebraucht werden. Folien nachreichen, sobald sie ausgegeben sind.
3. *Beantwortet (28.12.2026):* **Passungen:** unsicher, ob sie drankommen; wenn ja, werden Tabellen gestellt.
4. *Beantwortet (28.12.2026):* **Taschenrechner:** erlaubt.

Weitere Fragen zu Einzelheiten der Vorlesung stehen in [konstruktion-unterlagen.md](konstruktion/konstruktion-unterlagen.md),
Abschnitt 12; sie blockieren nichts, die App folgt den Festlegungen oben.

## Antworten des Nutzers

- **20.11.2026:** Die Klausur liegt im selben Zeitraum wie die anderen (25.01. bis 12.02.2027). Aufbau wie in Chemie passt. Damals:
  erst die vier Spuren fertig, dann M15.
- **28.12.2026:** Mit Konstruktion beginnen, Aufwand „Extra hoch“.
- **28.12.2026:** Die fehlenden Folien sind noch nicht ausgegeben. Der Nutzer kann ein Lehrbuch von Springer geben, das den Stoff des Semesters
  enthält. Toleranzen und Passungen: nicht sicher, ob sie drankommen; wenn ja, gibt es Tabellen. Taschenrechner ist erlaubt.
