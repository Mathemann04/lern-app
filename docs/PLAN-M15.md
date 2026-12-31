# M15: Konstruktion 1

Status: **freigegeben am 28.12.2026** („Das passt so alles“). Schritte 1a, 1b, 2, 3a, 3b, 4, 5, 6, 7 und 8 sind fertig (31.12.2026), als Nächstes Schritt 9.
Seit 28.12.2026 eigene **Spur E** ([SPUREN.md](SPUREN.md)): Der Nutzer möchte jetzt mit Konstruktion beginnen („Kannst du mit
Konstruktion beginnen?“). Das ersetzt die Entscheidung vom 20.11.2026, erst die vier anderen Spuren fertig zu bauen.

Entwurf zum Ansehen und Anfassen (privat, nur für den Nutzer): https://claude.ai/artifact/PJSoumxtpBmFqNxfLNsTTJ. Er zeigt die
Seite des Fachs, alle fünf Gebiete mit Themen und Unterthemen, die Platte zum Anfassen (Poka Yoke), ein Thema mit Stufen, eine Aufgabe mit
Antippen im Bild, den Gussknoten und die Rückfederung zum Anfassen, einen Kostenvergleich in drei Schritten, eine Lernkarte, den Klausur-Überblick, eine
Klausuraufgabe und die Passungen. Der Entwurf ist nur ein Muster; die App baut alles neu aus der Engine.

Grundlage sind die Notizen in [konstruktion/](konstruktion/):

| Datei | Wofür |
| --- | --- |
| [konstruktion-unterlagen.md](konstruktion/konstruktion-unterlagen.md) | Inhalt der Vorlesung in eigenen Worten: Regeln mit Grund (5), Rechenwege mit Gegenproben (6), Klausur (7), typische Fehler (8), Widersprüche (11) |
| [konstruktion-teil2.md](konstruktion/konstruktion-teil2.md) | Drei Prüfungen mit Punkten je Thema (1), Umformen, Tiefziehen, Trennen, Fügen, Montage mit Regel und Grund (2 bis 8), Fallen und Festlegungen (9) |
| [lernaufgaben-konstruktion.md](konstruktion/lernaufgaben-konstruktion.md) | Lernziele, Lernkarten, Aufgaben und Zufallsbereiche je Thema (L1 bis L9) |
| [werkzeuge-konstruktion.md](konstruktion/werkzeuge-konstruktion.md) | Rechner W1 bis W8, davon für M15 nur die Rechenwege; W7 Passungen |
| [simulator-bauauftraege-konstruktion.md](konstruktion/simulator-bauauftraege-konstruktion.md) | Simulatoren K1 bis K6; nicht Teil von M15 |

Damit ist Schritt 0 des alten Rahmens (Unterlagen auswerten) erledigt; eine eigene Datei
`KONSTRUKTION.md` braucht es nicht. Vorbild für Aufbau und Technik ist Werkstoffkunde ([PLAN-M5.md](PLAN-M5.md)).

## Warum so

- **Die Klausur** dauert 90 Minuten und ist laut Zusammenfassung des Nutzers am **25.01.2027**. Sie hat zwei Teile mit je 45 Punkten, je
  Vorlesung einen: **Fertigungsverfahren** und **Fertigungsgerechte Konstruktion**. Gefragt sind Wissen und Rechnungen;
  Formelsammlung, Tabellen und Diagramme werden gestellt.
- **Drei Prüfungen liegen vor** (Punkte je Thema: [konstruktion-teil2.md](konstruktion/konstruktion-teil2.md), Abschnitt 1): eine aktuelle Musterprüfung
  zum Teil Fertigungsverfahren vom eigenen Dozenten, die den Folien fast wörtlich folgt, und zwei ältere zum Teil Fertigungsgerechte Konstruktion.
  Zusammengerechnet (90 Punkte): Gießen 19, Grundlagen mit Kosten 24, Schweißen und Löten 9,5, Montage 8,5, Drehen und Schleifen 8,5, Biegen 6,5,
  Grundlagen des Umformens 5,5, 3D-Druck 5, Stanzen 2,5, Tiefziehen 1.
- **Keine Zahlen auswendig:** Laut Vorlesung zählen Zusammenhänge, Regeln mit Grund und Rechenwege. Tabellenwerte stehen deshalb
  immer in der Aufgabe. Wissensfragen fragen nach Richtung und Grund („dünner oder dicker als die Wand, und warum?“).
- **Der Stoff ist fast vollständig** (Stand 28.12.2026): Nur aus dem Lehrbuch kommen Trennen und Fügen als Verfahren und der Rest von Umformen;
  Beschichten und Stoffeigenschaften gibt es nur als Überblick, Kapitel 0 (Qualitätsmanagement) fehlt.
- **Die Zeit ist knapp:** In vier Wochen sind nicht alle Schritte aller fünf Spuren zu schaffen. Darum steht vorn, was in den
  Prüfungen Punkte brachte, und der Klausurmodus kommt schon nach den ersten fünf Schritten. Jeder Schritt ist für sich nützlich.

## Aufbau in der App

Fach → Gebiete → Themen → Unterthemen zum Ankreuzen → drei Stufen, oben die Klausur-Karte, dazu „Themen mischen“ und Lernkarten. Fach
`konstruktion`, Titel „Konstruktion 1“, Farbe Orange.

**Die Einteilung folgt dem Buch „Fertigungstechnik“** (Wunsch des Nutzers, 28.12.2026): Jedes Kapitel ist ein Gebiet, seine Abschnitte sind die Themen,
deren Unterpunkte die Unterthemen, in der Reihenfolge des Buchs. Jedes Verfahren endet dort mit „Gestaltung von …“; genau da gehören die Regeln aus der
Vorlesung Fertigungsgerechte Konstruktion hin. So steht zu jedem Verfahren alles beisammen, und die beiden Vorlesungen bleiben trotzdem erkennbar.
Das Inhaltsverzeichnis selbst kommt nicht ins Repo, hier stehen nur die Nummern der Abschnitte.

| Gebiet (Farbe, Kapitel) | Themen (Abschnitt im Buch) | Unterthemen |
| --- | --- | --- |
| **Einteilung und Grundlagen** (violett, 1) `kon-grundlagen` | Einteilung nach DIN 8580 (1) `kon-din8580` | Hauptgruppen und Zusammenhalt; Gruppen; Prozessketten |
| | Produktion und Verfahrenswahl (Vorlesung) `kon-produktion` | Wert und Durchlaufzeit; Anlässe und Ablauf der Auswahl; Zeit, Kosten und Qualität |
| | Kosten und Wirtschaftlichkeit (Vorlesung) `kon-kosten` | Kostenvergleich und Grenzstückzahl; Abschreibung, Zins und Maschinenstundensatz; Break-even und Gewinn; Rentabilität und Amortisation |
| | Grundsätze des Gestaltens (Vorlesung) `kon-grundsaetze` | „Gerechtigkeiten“; wer legt Kosten fest; Toleranzen und Rauheit; Nachhaltigkeit |
| | Toleranzen und Passungen `kon-passungen` | kommt noch, nur wenn sie drankommen |
| **Urformen** (orange, 2), *Gießen* `kon-urformen` | Gusswerkstoffe und Gießbarkeit (2.2 bis 2.4) `kon-gusswerkstoffe` | Eisen- und Nichteisenguss; Fließen und Form füllen; Schwindung und Speisung; Warmrisse, Gase und Gussfehler |
| | Form- und Gießverfahren (2.1, 2.5) `kon-giessverfahren` | Grundbegriffe, Form und Kern; verlorene Formen; verlorene Modelle; Dauerformen; Verfahren wählen |
| | Modell, Schwindmaß und Gusstoleranzen (2.1, Vorlesung) `kon-modell` | Modellmaß; Formschräge; Toleranz und Bearbeitungszugabe; Zeichnungskette |
| | Gestaltung von Gussteilen (2.8) `kon-gussteile` | gießgerecht: Wanddicken, Rippen, Radien, Kreismethode; beanspruchungsgerecht; fertigungsgerecht: Teilung, Formschräge, Kerne |
| *Pulvermetallurgie* | Urformen durch Sintern (2.9, 2.10) `kon-sintern` | Vom Pulver zum Teil; Einsatz und Grenzen; Sintertemperatur |
| *Additive Fertigung* | Additive Fertigungsverfahren (2.11) `kon-additiv` | Verfahren einordnen; Werkstoffe und Kosten; Schichten, Druckzeit und Toleranz |
| | Gestaltung von 3D-Druck-Teilen (Vorlesung) `kon-druckteile` | Überhang, Brücke, Auskragung; Lage auf dem Druckbett; Löcher, Spalte, Gewinde |
| **Umformen** (smaragdgrün, 3) `kon-umformen` | Grundlagen der Umformtechnik (3.1, 3.2) `kon-umformgrundlagen` | Einteilung, kalt und warm; Anisotropie, Textur und Versetzungen; Umformgrad, Fließspannung und Umformarbeit |
| | Druckumformen (3.3) `kon-druckumformen` | Walzen; Schmieden; Fließ- und Strangpressen |
| | Zug-Druck- und Zugumformen (3.4, 3.5) `kon-zugdruck` | Drahtziehen; Tiefziehen mit Ronde und Ziehverhältnis; Drücken, Kragenziehen, Streckziehen |
| | Biegen (3.6) `kon-biegen` | Biegefehler und kleinster Biegeradius; Rückfederung; gestreckte Länge und Zuschnitt |
| | Gestaltung von Umformteilen (3.9) `kon-umformteile` | Biegeteile: Mindestmaße, Loch in der Biegezone; Tiefziehteile; Teil beurteilen |
| **Trennen** (rosé, 4) `kon-trennen` | Scherschneiden (4.2) `kon-scherschneiden` | Schneidvorgang und Spalt; Feinschneiden |
| | Spanen (4.3 bis 4.7) `kon-spanen` | Winkel und Schneidstoffe; Drehen, Bohren, Fräsen; Schleifen, Honen, Läppen |
| | Abtragen und Strahlschneiden (4.8 bis 4.10) `kon-abtragen` | Funkenerosion; Brenn-, Plasma- und Laserschneiden; Wasserstrahl |
| | Gestaltung von Schnittteilen (4.11) `kon-schnittteile` | Kontur und Ecken; Abwicklung; Teile im Streifen anordnen |
| | Gestaltung spanend gefertigter Teile (4.12) `kon-spanteile` | Drehteile und Aufspannung; Gewindegrundloch; Zentrierbohrung; Schleifen und Freistich |
| **Fügen** (blau, 5) `kon-fuegen` | Schweißverfahren (5.1 bis 5.4) `kon-schweissen` | Einteilung und Wahl; Wärmeeinflusszone; Schutzgas- und Widerstandsschweißen |
| | Gestaltung von Schweißverbindungen (5.5) `kon-schweissteile` | Nähte anordnen; Nahtdicke und Kosten; Schweißverzug; Ausführungen vergleichen |
| | Löten und Kleben (5.6 bis 5.9) `kon-loeten` | Löten: Arten und Spalt; Lötverbindungen gestalten; Kleben |
| | Montagegerecht gestalten (Vorlesung) `kon-montage` | Kosten und Bauweisen; leicht fügen; Poka Yoke |

- Fünf Gebiete wie im Buch, 25 Themen und bei Bedarf Passungen. Themen ohne spielbare Stufe stehen blass mit „kommt noch“ an ihrem Platz.
- **Zwischenüberschriften** auf der Seite des Gebiets (bei Urformen: Gießen, Pulvermetallurgie, Additive Fertigung). Das kennt die App noch nicht; ein
  kleiner Zusatz am Thema (`section`), der die anderen Fächer nicht ändert.
- **Fundstelle zum Nachlesen:** Jedes Thema nennt klein seinen Abschnitt im Buch („Buch 2.5“). Die Gebiete bekommen **keine** Nummer davor: Im Buch ist
  Urformen Kapitel 2, in der DIN 8580 aber Hauptgruppe 1. Zwei Zählungen nebeneinander wären eine Falle.
- **Was fehlt im Buch, steht in der Vorlesung:** Produktion, Kosten, Grundsätze, 3D-druckgerecht, montagegerecht. Es steht dort, wo es im Buch hingehören
  würde. Beschichten und Stoffeigenschaften ändern haben kein Kapitel im Buch und stehen im Überblick nach DIN 8580.
- **Was im Buch steht, aber nicht in der Vorlesung,** kommt nicht in die App: Motoren- und Windkraftguss, Innenhochdruckumformen, gebaute Nockenwellen,
  Schnittkraft- und Standzeitrechnung, einzelne Schweißverfahren in der Tiefe, Fügen durch Umformen. Maß bleibt die Vorlesung.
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
- **Aufzählen** (in der Musterprüfung mehrfach drei Punkte): „Wähle alle richtigen“ mit falschen Begriffen aus Nachbarthemen; in der
  Klausuraufgabe auf Papier und dann vergleichen.
- **Offene Antwort in eigenen Worten** (30 von 45 Punkten der Musterprüfung): auf Papier schreiben, dann Stichpunkte mit ihren Punkten abhaken.
- **Zwei Ausführungen vergleichen:** Vor- und Nachteile zuordnen, dann die Wahl nach der Stückzahl begründen.
- **Montagefehler finden:** Die Engine kennt das Bohrbild und zählt die falschen Lagen, die es zulässt; Fehler, Abhilfe und deren Preis.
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
| Wert über der Zeit als Treppe mit Durchlaufzeit | Produktion | Wartezeiten kürzen, der Endwert bleibt |
| Sandguss von Hand in elf eigenen Bildern | Form- und Gießverfahren | Bilder ordnen |
| Dreieck der FDM-Kunststoffe (Stufe, teilkristallin oder amorph) | Additive Fertigungsverfahren | Kunststoffe einordnen |
| Platte und Halter mit Bohrbild, wenden und vertauschen | Montagegerecht | Bohrung versetzen, falsche Lagen verschwinden |
| Stift und Bohrung mit und ohne Fase, Balken der Fügezeit | Montagegerecht | – |
| Wellenabsatz mit Freistich E oder F, bearbeitete Flächen farbig | Dreh- und schleifgerecht | Form wählen |
| Gewindegrundloch und Zentrierbohrungen im Schnitt | Dreh- und schleifgerecht | – |
| Träger in vier Zuständen beim Schweißen | Schweißgerecht | auf Knopfdruck ablaufen lassen |
| Zwei Nähte mit gleicher Fläche und ihrem Volumen | Schweißgerecht | Nahtdicke schieben |
| Teile im Blechstreifen mit Ausnutzung in Prozent | Stanzgerecht | jedes zweite Teil drehen |
| Ronde und Napf mit gleicher Fläche | Tiefziehen | Höhe schieben |
| Zylinder vor und nach dem Stauchen mit gleichem Volumen | Umformverfahren | Höhe schieben |
| Toleranzfelder von Bohrung und Welle | Passungen | Passung wählen |

Kreis am Knoten aus Wand $s$ und Rippe $s_R$ mit Innenradius $r$ (eigene Herleitung, für die Tests):
$D = \frac{(s_R/2 + r)^2 + (s + r)^2 - r^2}{s + 2r}$, ohne Rundung $D = s + \frac{s_R^2}{4s}$. Er gilt, solange der Kreis die Rundungen
berührt ($D/2 \le s + r$). Beispiel: $s = 20$, $s_R = 14$, $r = 0$ gibt 22,45 mm, mit $r = 6$ schon 25,28 mm.

## Klausurmodus

Wie Werkstoffkunde: Klausur-Karte (Wiederholen, Probeklausur, Klausur-Überblick), Klausuraufgaben wie auf dem Blatt mit Teilen und
Punkten, „Auf Papier gelöst, Antworten zeigen“, Folgefehler, Verlauf. Der Teil **Fertigungsverfahren** folgt der aktuellen
Musterprüfung, der Teil **Fertigungsgerechte Konstruktion** den zwei älteren (gemittelt). Es sind wenige Prüfungen: Themen können wechseln, darum hat jede
Klausuraufgabe mehrere Varianten.

| Nr. | Klausuraufgabe | Teil | Punkte | Teile (Beispiele) | ab Schritt |
| --- | --- | --- | --- | --- | --- |
| 1 | Produktion und Verfahrenswahl | FV | 11 | Wert über der Zeit und Durchlaufzeit, Anlässe, Zeit, Kosten und Qualität; seit Schritt 7 auch DIN 8580 | 4 |
| 2 | Kostenvergleich | FV | 7 | Fixkosten und Gesamtkosten je Stück, Grenzstückzahl, Empfehlung mit Grund | 4 |
| 3 | Gusswerkstoffe und Gießbarkeit | FV | 7 | zwei Gruppen von Eigenschaften, Speisung, Folgen und Maßnahmen | 4 |
| 4 | Gießverfahren: Ablauf, Form und Kerne | FV | 10 | Schritte ordnen, Kernverfahren mit Aushärtung, Verfahren wählen | 4 |
| 5 | Additive Fertigung (Sintern ab Schritt 13) | FV | 5 | Kunststoffe und Verfahren zuordnen, Kosten begründen oder rechnen, kurze Frage zu Wahl, Stützen oder Gestaltung | 9 |
| 6 | Umformen (mit den Folien auch Trennen und Fügen) | FV | 5 | Anisotropie und Textur, Umformgrad mit Umformarbeit, Walzarten und Einteilung | 8 |
| 7 | Grundsätze und Nachhaltigkeit | FGK | 8 | „Gerechtigkeiten“ und Prinzipien nennen, Zielkonflikt, Toleranz wählen | 7 |
| 8 | Guss- und Druckteil gestalten | FGK | 5 | Formschräge mit Grund, Rohteil für eine Bohrung, Lage der Schichten | 11 |
| 9 | Blechteil: Biegen, Zuschnitt, Stanzen, Ziehen | FGK | 8 | gestreckte Länge, Loch in der Biegezone; ab Schritt 10 Abwicklung und Anordnen | 5 |
| 10 | Drehen und Schleifen | FGK | 8 | Freistich mit Grund und Form, Gewindegrundloch, Zentrierbohrung nachrechnen | 4 |
| 11 | Schweißen und Löten | FGK | 8 | zwei Ausführungen vergleichen, Verzug ordnen, Lage beim Löten | 6 |
| 12 | Montage | FGK | 8 | Kostenfaktoren, Fügezeit, Bauweise, Montagefehler und Abhilfe | 4 |

FV = Fertigungsverfahren, FGK = Fertigungsgerechte Konstruktion, je 45 Punkte. Nr. 10 und 12 wechseln zwischen vielen kleinen Teilen (wie die
Musterprüfung) und einer großen Aufgabe (wie die Altklausur). **Probeklausur:** zuerst nur der Teil FV (45 Minuten, 45 Punkte), sobald Nr. 1 bis
6 da sind (nach Schritt 9), danach die ganze (90 Minuten, zweimal 45). Bestanden ab 40 % als Schätzung wie bei den anderen Fächern. Der Taschenrechner ist erlaubt
(Nutzer, 28.12.2026). **Formeln:** Auf Klausurniveau stehen nur die in der Aufgabe, die auch einer Prüfung beilagen (Teil 2 der Notizen, 1.3). Beim
Kostenvergleich lag keine bei: auswendig können.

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
5. **Nicht abfragen**, bis es geklärt ist: die Lücken in den Gruppennummern von DIN 8580, Sandstrahlen, das Vorzeichen der Spannung an der
   kalten Schweißnaht, MIG oder MAG bei hochlegiertem Stahl, ob DIN 509 noch gilt, PETG als teilkristallin,
   Mindestwanddicken als Zahl, FDM-Grenzwerte ohne Vorgabe (Unterlagen, Abschnitt 11, und Teil 2, Abschnitt 9). Seit der Zusammenfassung geklärt: Sintertemperatur in Kelvin, Hot-Box härtet durch Wärme.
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
| `kon-abschreibung-halb` | Abschreibung nur vom halben Kaufpreis | 18 750 → 9375 €/Jahr |
| `kon-abschreibung-zinssatz` | Abschreibung mit dem Zinssatz statt der Nutzungsdauer | 18 750 → 12 000 €/Jahr |
| `kon-anschaffung-ganz` | ganzer Kaufpreis in einem Jahr | 26 750 → 158 000 €/Jahr |
| `kon-zins-abschreibung` | Abschreibung statt Zins ausgerechnet | 6000 → 18 750 €/Jahr |
| `kon-fix-teil`, `kon-var-teil` | einen Teil der Fixkosten bzw. der variablen Kosten vergessen | 26 750 → 20 750 €/Jahr |
| `kon-ohne-fix`, `kon-ohne-var` | Fixkosten bzw. variable Kosten vergessen | 56 900 → 46 000 €/Jahr |
| `kon-ohne-menge` | variable Kosten nicht mit der Stückzahl malgenommen | 56 900 → 10 902,30 €/Jahr |
| `kon-fix-mal` | Fixkosten mit der Stückzahl malgenommen | $20\,000 \cdot (10\,900 + 2{,}30)$ |
| `kon-stueck-kehrwert` | Stückzahl durch Kosten geteilt | 2,85 → 0,35 €/Stück |
| `kon-stueck-alles-teilt` | bei doppelter Menge die ganzen Kosten je Stück halbiert | 1,42 €/Stück |
| `kon-grenz-einheit` | Grenzstückzahl in € | 17 611 Stück/Jahr → € |
| `kon-grenz-fixsumme` | Fixkosten addiert statt abgezogen | 17 611 → 41 833 |
| `kon-grenz-eine` | nur eine Maschine eingesetzt | 17 611 → 19 107 |
| `kon-grenz-mal` | malgenommen statt geteilt | 17 611 → 14 265 |
| `kon-rueck-ohne` | rückwärts: Fixkosten der anderen Maschine vergessen | 18 000 statt 28 900 €/Jahr |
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
| `kon-zentrier-faktor` | Faktor 1,15 vor der Wurzel vergessen | 2,79 → 2,43 mm |
| `kon-zentrier-schnitt` | Faktor 2,5 beim Schnittanteil vergessen | 2,79 → 2,08 mm |
| `kon-zentrier-abrunden` | kleinere statt nächstgrößere Bohrung gewählt | 3,15 → 2,5 mm |
| `kon-naht-volumen` | Volumen aus $a \cdot L$ statt $a^2 L$: „gleich viel Schweißgut“ | 6000 gegen 12 000 mm³ → gleich |
| `kon-fuegezeit` | Fase am Stift und an der Bohrung vertauscht | 60 % → 70 % |
| `kon-fuege-abgezogen` | Anteil als Ersparnis gelesen | 3 → 2 s |
| `kon-fuege-mal` | mit dem Anteil geteilt statt malgenommen (oder umgekehrt) | 3 → 8,33 s |
| `kon-fuege-basis` | Anteil auf eine Zeit angewendet, die schon mit Fase gilt | 3 → 2,1 s |
| `kon-fuege-neu` | neue Zeit statt der Ersparnis angegeben | 2 → 3 s |
| `kon-fuege-einer` | nur eine Fügestelle gerechnet | 8 → 2 s |
| `kon-montage-anzahl` | jeden Vorgang nur einmal gezählt | 80 → 31 s |
| `kon-montage-neben` | Nebenarbeit (Messen, Werkzeug wechseln) vergessen | 80 → 60 s |
| `kon-zeit-minuten` | 100 statt 60 Sekunden je Minute | 2,5 → 1,5 min |
| `kon-zeit-stunden` | durch 60 statt durch 3600 geteilt | 2 → 120 h |
| `kon-bau-ohne-montage` | Montagekosten vergessen | 3,30 → 1,80 €/Stück |
| `kon-bau-summe` | Kosten je Stück addiert statt abgezogen | 10 000 → 5789 Stück |
| `kon-bau-eine` | Werkzeug nur durch die Kosten der einen Bauweise geteilt | 10 000 → 27 500 Stück |
| `kon-bau-seite` | Seite der Grenze vertauscht | Entscheidung |
| `kon-lagen-wenden`, `kon-lagen-drehen` | gewendete bzw. gedrehte Lagen vergessen | 4 → 2 Lagen |
| `kon-lagen-alle`, `kon-lagen-eine` | auch Lagen gezählt, die nicht passen, bzw. nur die gedachte | 4 → 8 bzw. 1 |
| `kon-lagen-richtige` | richtige Lage bei den falschen mitgezählt | 3 → 4 Lagen |
| `kon-lagen-merkmal` | falsches Merkmal geprüft | 3 → 2 Lagen |
| `kon-span-durchmesser` | Durchmesser nicht quadriert | 67,5 % → 45 % Späne |
| `kon-span-rest` | Fertigteil statt Späne angegeben | 67,5 % → 32,5 % |
| `kon-span-laenge` | dicken Bund nicht mitgezählt | 67,5 % → 75 % |
| `kon-span-basis` | durch das Fertigteil statt durch das Rohteil geteilt | 67,5 % → 207,7 % |
| `kon-span-rohteil` | ganzes Rohteil statt der Späne | 5,33 → 7,9 kg |
| `kon-span-kosten` | nur den Werkstoff der Späne bezahlt, das Zerspanen vergessen | Kosten der Späne |
| `kon-loch-ohne-auslauf`, `kon-loch-abgezogen` | Auslauf vergessen bzw. abgezogen | Kernloch 27 → 20 bzw. 13 mm |
| `kon-loch-kegel-dabei` | Bohrkegel zur Kernlochtiefe gezählt | 27 → 29,55 mm |
| `kon-loch-kegel-vergessen` | Bohrkegel bei der Spitze vergessen | 29,55 → 27 mm |
| `kon-loch-kegel-nenn`, `-halb`, `-ganz` | Kegel aus Nenndurchmesser, Radius oder so hoch wie der Durchmesser | 2,55 → 3 bzw. 1,28 bzw. 8,5 mm |
| `kon-loch-wand` | verlangte Restwand vergessen | größte Gewindelänge |
| `kon-loch-tiefe-rest` | Tiefe statt Restwand angegeben | Restwand 6,45 → 29,55 mm |
| `kon-zentrier-gewicht` | ganzes Gewicht statt des halben | 2,79 → 3,14 mm |
| `kon-zentrier-masse` | Masse statt Gewichtskraft eingesetzt | 640 → 64 N |
| `kon-zentrier-faktor` | Vorfaktor 1,15 vergessen | 2,79 → 2,43 mm |
| `kon-zentrier-schnitt` | Faktor 2,5 bei der Schnittkraft vergessen | 2,79 → 2,08 mm |
| `kon-zentrier-nur-gewicht` | Schnittkraft weggelassen | 2,79 → 1,43 mm |
| `kon-zentrier-wurzel`, `-quadrat` | Wurzel vergessen bzw. beim Umstellen nicht quadriert | 2,79 → 6,78 mm |
| `kon-zentrier-abrunden`, `-gross` | kleinere bzw. übernächste Größe gewählt | 3,15 → 2,5 bzw. 4 mm |
| `kon-umform-dehnung` | $\frac{\Delta h}{h_0}$ statt $\ln$ | −0,470 → −0,375 |
| `kon-umform-eta` | mit dem Wirkungsgrad malgenommen | 10,2 → 4,3 kJ |
| `kon-ronde-kehrwert` | $\frac{\pi}{4}$ statt $\frac{4}{\pi}$ unter der Wurzel | 120 → 94,2 mm |
| `kon-ronde-boden` | Boden des Napfs vergessen | 120 → 103,9 mm |
| `kon-zieh-kehrwert` | $\frac{d}{D}$ statt $\frac{D}{d}$ | 2,0 → 0,5 |
| `kon-sinter-celsius` | in °C statt Kelvin gerechnet | 745,5 → 813,8 °C |

**Biegen und Biegeteile** (Schritt 5; Blech 3 mm, $c = 0{,}8$, Biegekante längs zur Walzrichtung: 3,9 mm; $k_R = 0{,}97$, Teil 90° und 12 mm innen, Blech 2 mm: 92,8° und 11,61 mm;
U-Profil 40, 60, 40 mm, 3 mm dick, $v = 6{,}7$ mm: 126,6 mm; Blech 3 mm, Innenradius 6 mm, Loch 8 mm: Lochrand 10,5 mm, Lochmitte ab Außenfläche 17,5 mm, Schenkel 24 mm, Stufe 3,6 mm):

| Id | Fehler | falsche Rechnung |
| --- | --- | --- |
| `kon-radius-walzrichtung` | Zuschlag für die Walzrichtung vergessen | $0{,}8 \cdot 3 = 2{,}4$ |
| `kon-radius-zuschlag` | Zuschlag ohne Grund dazugezählt | $(0{,}8 + 0{,}5) \cdot 3 = 3{,}9$ |
| `kon-radius-halb-mm` | 0,5 mm statt halber Blechdicke | $0{,}8 \cdot 3 + 0{,}5 = 2{,}9$ |
| `kon-radius-geteilt` | Durch den Faktor geteilt | $\frac{3}{0{,}8} = 3{,}75$ |
| `kon-radius-nur-c` | Faktor schon für den Radius gehalten | $0{,}8 + 0{,}5 = 1{,}3$ |
| `kon-feder-winkel` | Mit dem Faktor malgenommen statt geteilt | $90 \cdot 0{,}97 = 87{,}3$ |
| `kon-feder-prozent` | Prozente einfach dazugezählt | $90 \cdot 1{,}03 = 92{,}7$ |
| `kon-feder-kehrwert` | Rückfederungsfaktor umgedreht | $\frac{90}{87{,}3} \approx 1{,}03$ |
| `kon-feder-anteil` | Zurückgefederten Teil statt des Rests genommen | $\frac{90 - 87{,}3}{90} = 0{,}03$ |
| `kon-feder-ziel` | Mit dem Zielwinkel statt mit der Messung gerechnet | $\frac{90}{100} = 0{,}9$ |
| `kon-feder-radius` | Radius am Werkzeug größer gemacht | $\frac{12 + 1}{0{,}97} - 1 \approx 12{,}40$ |
| `kon-feder-mitte` | Halbe Blechdicke vergessen | $0{,}97 \cdot 12 = 11{,}64$ |
| `kon-feder-rest` | Halbe Blechdicke am Ende nicht abgezogen | $0{,}97 \cdot (12 + 1) = 12{,}61$ |
| `kon-feder-ganz` | Ganze statt halbe Blechdicke | $0{,}97 \cdot (12 + 2) - 2 = 11{,}58$ |
| `kon-zuschnitt-plus` | Ausgleichswert dazugezählt | $140 + 2 \cdot 6{,}7 = 153{,}4$ |
| `kon-zuschnitt-einmal` | Ausgleichswert nur einmal abgezogen | $140 - 6{,}7 = 133{,}3$ |
| `kon-zuschnitt-ohne` | Ausgleichswert vergessen | $40 + 60 + 40 = 140$ |
| `kon-zuschnitt-schenkel` | Schenkel statt Biegungen gezählt | $140 - 3 \cdot 6{,}7 = 119{,}9$ |
| `kon-zuschnitt-innen` | Blechdicke zusätzlich abgezogen | $140 - 4 \cdot 3 - 2 \cdot 6{,}7 = 114{,}6$ |
| `kon-zuschnitt-innenmass` | Mit Innenmaßen gerechnet | $37 + 54 + 37 - 2 \cdot 6{,}7 = 114{,}6$ |
| `kon-blechloch-radius` | Biegeradius vergessen | $1{,}5 \cdot 3 = 4{,}5$ |
| `kon-blechloch-dicke` | Blechdicke nur einfach gezählt | $6 + 3 = 9$ |
| `kon-blechloch-vertauscht` | Radius und Blechdicke vertauscht | $1{,}5 \cdot 6 + 3 = 12$ |
| `kon-blechloch-halb` | Halben Lochdurchmesser falsch verrechnet | $6 + 1{,}5 \cdot 3 + \frac{8}{2} = 14{,}5$ |
| `kon-blechloch-ganz` | Ganzen Lochdurchmesser genommen | $6 + 1{,}5 \cdot 3 + 8 = 18{,}5$ |
| `kon-blechloch-aussen` | Blechdicke des Schenkels vergessen | $6 + 1{,}5 \cdot 3 + \frac{8}{2} = 14{,}5$ |
| `kon-schenkel-dicke` | Schenkel nach der Blechdicke bemessen | $4 \cdot 3 = 12$ |
| `kon-schenkel-aussen` | Außenradius statt Innenradius | $4 \cdot (6 + 3) = 36$ |
| `kon-schenkel-faktor` | Radius nur einfach gezählt | $6 + 3 = 9$ |
| `kon-stufe-radius` | Stufe nach dem Radius bemessen | $1{,}2 \cdot 6 = 7{,}2$ |
| `kon-stufe-dicke` | Stufe genau so hoch wie das Blech | $1 \cdot 3 = 3$ |
| `kon-stufe-geteilt` | Durch den Faktor geteilt | $\frac{3}{1{,}2} = 2{,}5$ |
| `kon-masse-verwechselt` | Regel eines anderen Maßes benutzt | $4 \cdot 6 = 24$ |
| `kon-masse-vergleich` | Vorhandenes und nötiges Maß vertauscht | $8 \ge 10{,}5$ |

**Schweißteile** (Schritt 6; dünne Naht 4 mm × 300 mm: 1200 mm² und 4800 mm³, dicke Naht 10 mm × 120 mm: 1200 mm² und 12 000 mm³, 60 % gespart; stehendes Blech 150 mm × 12 mm auf einer Platte von 250 mm, beidseitig
geschweißt: 300 mm; je Seite vier Stücke von 40 mm mit Lücken von 50 mm: 320 mm; 1500 mm Naht bei 500 mm in der Minute und 72 € je Stunde: 3 min und 3,60 €, Werkzeug 1800 €: 500 Stück):

| Id | Fehler | Beispiel (falsch) |
| --- | --- | --- |
| `kon-naht-flaeche-quadrat` | Nahtdicke bei der Tragfläche quadriert | $4^2 \cdot 300 = 4800$ |
| `kon-naht-flaeche-schenkel` | Breite der Naht statt ihrer Dicke genommen | $2 \cdot 4 \cdot 300 = 2400$ |
| `kon-naht-flaeche-halb` | Tragfläche halbiert | $\frac{4 \cdot 300}{2} = 600$ |
| `kon-naht-seite` | Nur eine Seite gezählt | $4 \cdot 150 = 600$ |
| `kon-naht-volumen-einfach` | Mit der Tragfläche statt dem Querschnitt gerechnet | $4 \cdot 300 = 1200$ |
| `kon-naht-volumen-halb` | Grundseite des Dreiecks zu kurz angenommen | $\frac{4 \cdot 4}{2} \cdot 300 = 2400$ |
| `kon-naht-volumen-doppelt` | Dreieck wie ein Rechteck gerechnet | $2 \cdot 4 \cdot 4 \cdot 300 = 9600$ |
| `kon-naht-umfang` | Seiten ohne Naht mitgezählt | $2 \cdot (150 + 12) = 324$ |
| `kon-naht-platte` | Mit der Platte statt dem aufgeschweißten Teil gerechnet | $2 \cdot 250 = 500$ |
| `kon-naht-luecken` | Lücken zwischen den Nahtstücken mitgezählt | $2 \cdot (4 \cdot 40 + 3 \cdot 50) = 620$ |
| `kon-naht-stuecke` | Nur ein Nahtstück gezählt | $2 \cdot 40 = 80$ |
| `kon-naht-eine` | Gesamtlänge statt Länge je Seite | $\frac{1200}{4} = 300$ |
| `kon-naht-laenge-quadrat` | Durch das Quadrat der Nahtdicke geteilt | $\frac{1200}{2 \cdot 4^2} = 37{,}5$ |
| `kon-naht-laenge-mal` | Malgenommen statt geteilt | $\frac{1200 \cdot 4}{2} = 2400$ |
| `kon-naht-laenge-gleich` | Länge unverändert gelassen | $L = 120$ |
| `kon-naht-laenge-umgekehrt` | Verhältnis der Nahtdicken umgedreht | $\frac{120 \cdot 4}{10} = 48$ |
| `kon-naht-laenge-quadratisch` | Schweißgut statt Tragfläche gleich gelassen | $\frac{10^2 \cdot 120}{4^2} = 750$ |
| `kon-naht-platz` | Platz und Nahtlänge falsch verglichen | $300 \le 240$ |
| `kon-naht-anteil` | Rest statt Ersparnis angegeben | $\frac{4800}{12000} \cdot 100\,\% = 40\,\%$ |
| `kon-naht-bezug` | Auf die falsche Naht bezogen | $\frac{12000 - 4800}{4800} \cdot 100\,\% = 150\,\%$ |
| `kon-naht-quadrat-ersparnis` | Längere Naht nicht berücksichtigt | $\frac{12000 - 4^2 \cdot 120}{12000} \cdot 100\,\% = 84\,\%$ |
| `kon-naht-traegt` | Zu schwache Naht gewählt | $4 \cdot 250 = 1000 < 1200$ |
| `kon-naht-mehr-gut` | Naht mit mehr Schweißgut gewählt | $10^2 \cdot 120 > 4^2 \cdot 300$ |
| `kon-schweiss-zeit-umgekehrt` | Bruch umgedreht | $\frac{500}{1500} \approx 0{,}33$ |
| `kon-schweiss-zeit-kanten` | Zwei Kanten doppelt gezählt | $2 \cdot \frac{1500}{500} = 6$ |
| `kon-schweiss-zeit-stunde` | Sekunden statt Minuten | $60 \cdot \frac{1500}{500} = 180$ |
| `kon-schweiss-lohn-stunde` | Minuten mit dem Preis der Stunde malgenommen | $3 \cdot 72 = 216$ |
| `kon-schweiss-lohn-ganz` | Eine ganze Stunde je Stück gerechnet | $1 \cdot 72 = 72$ |
| `kon-schweiss-lohn-geteilt` | Preis durch die Zeit geteilt | $\frac{72}{3} = 24$ |
| `kon-schweiss-lohn-hundert` | Mit 100 Minuten je Stunde gerechnet | $\frac{3 \cdot 72}{100} = 2{,}16$ |
| `kon-schweiss-stueck-lohn` | Durch den Preis der Stunde geteilt | $\frac{1800}{72} = 25$ |
| `kon-schweiss-stueck-mal` | Malgenommen statt geteilt | $1800 \cdot 3{,}60 = 6480$ |
| `kon-schweiss-stueck-zeit` | Euro durch Minuten geteilt | $\frac{1800}{3} = 600$ |
| `kon-schweiss-seite` | Stückzahl falsch verglichen | $900 < 500$ |

**Umformen** (Schritt 8, gebaut, `errorRulesUmform.ts`). Beispiele: Zylinder mit 30 mm Durchmesser, von 40 mm auf 25 mm gestaucht; Fließspannung 400 am Anfang und 600 N/mm² am Ende, Wirkungsgrad 0,65;
Draht von 4 mm auf 3 mm; Block in zwei Stufen von 60 auf 45 und 30 mm.

| Fehler | Bedeutung | Beispiel (falsch) |
| --- | --- | --- |
| `kon-grad-umgedreht` | Anfang und Ende im Bruch vertauscht | $\ln\frac{40}{25} \approx 0{,}470$ |
| `kon-grad-dehnung` | Änderung durch Anfangsmaß statt Logarithmus | $\frac{25 - 40}{40} = -0{,}375$ |
| `kon-grad-neu` | Änderung auf das neue Maß bezogen | $\frac{25 - 40}{25} = -0{,}6$ |
| `kon-grad-verhaeltnis` | Logarithmus vergessen | $\frac{25}{40} = 0{,}625$ |
| `kon-grad-zehner` | Zehnerlogarithmus genommen | $\lg\frac{25}{40} \approx -0{,}204$ |
| `kon-grad-durchmesser` | Durchmesser statt Querschnitt eingesetzt | $\ln\frac{4}{3} \approx 0{,}288$ |
| `kon-grad-zurueck-linear` | Umformgrad wie Prozent benutzt | $40 \cdot (1 - 0{,}470) = 21{,}2$ |
| `kon-grad-zurueck-vorzeichen` | Vorzeichen des Umformgrads verloren | $40 \cdot e^{0{,}470} \approx 64$ |
| `kon-grad-zurueck-zehner` | Zehn statt e als Basis | $40 \cdot 10^{-0{,}470} \approx 13{,}6$ |
| `kon-grad-zurueck-mal` | Maß mit dem Umformgrad malgenommen | $40 \cdot 0{,}470 = 18{,}8$ |
| `kon-stufen-letzte` | Nur eine Stufe gezählt | $\ln\frac{30}{45} \approx -0{,}405$ |
| `kon-stufen-prozent` | Prozentuale Änderungen addiert | $\frac{45 - 60}{60} + \frac{30 - 45}{45} \approx -0{,}583$ |
| `kon-stufen-mal` | Umformgrade malgenommen | $0{,}288 \cdot 0{,}405 \approx 0{,}117$ |
| `kon-stufen-ab` | Anzahl der Stufen abgerundet | $\frac{0{,}693}{0{,}3} \approx 2$ |
| `kon-stufen-mehr` | Eine Stufe zu viel | $3 + 1 = 4$ |
| `kon-stufen-dehnung` | Mit der prozentualen Änderung statt dem Umformgrad gerechnet | $\frac{0{,}5}{0{,}3} \approx 2$ |
| `kon-stufen-geteilt` | Malgenommen statt geteilt | $0{,}693 \cdot 0{,}3 \approx 0{,}208$ |
| `kon-richtung-gleich` | Vorzeichen der dritten Richtung vergessen | $-0{,}5 + 0{,}1 = -0{,}4$ |
| `kon-richtung-halb` | Auf zwei Richtungen verteilt | $\frac{0{,}5}{2} = 0{,}25$ |
| `kon-richtung-eine` | Eine Richtung übersehen | $-(-0{,}5) = 0{,}5$ |
| `kon-richtung-betrag` | Vorzeichen beim Addieren verloren | $0{,}5 + 0{,}1 = 0{,}6$ |
| `kon-umvol-radius` | Durchmesser wie einen Radius benutzt | $\pi \cdot 30^2 \cdot 40 \approx 113\,097$ |
| `kon-umvol-neu` | Neue Höhe mit altem Durchmesser gerechnet | $\frac{\pi}{4} \cdot 30^2 \cdot 25 \approx 17\,671$ |
| `kon-umvol-quader` | Kreis wie ein Quadrat gerechnet | $30^2 \cdot 40 = 36\,000$ |
| `kon-umvol-mantel` | Mantelfläche statt Volumen | $\pi \cdot 30 \cdot 40 \approx 3770$ |
| `kon-umvol-linear` | Wurzel beim Durchmesser vergessen | $30 \cdot \frac{40}{25} = 48$ |
| `kon-umvol-gleich` | Durchmesser unverändert gelassen | $d_1 = 30$ |
| `kon-umvol-umgekehrt` | Verhältnis der Höhen umgedreht | $30 \cdot \sqrt{\frac{25}{40}} \approx 23{,}7$ |
| `kon-fliess-ende` | Nur der Wert am Ende | $k_f = 600$ |
| `kon-fliess-anfang` | Nur der Wert am Anfang | $k_f = 400$ |
| `kon-fliess-summe` | Zwei Werte addiert, aber nicht halbiert | $400 + 600 = 1000$ |
| `kon-fliess-unterschied` | Unterschied statt Mittelwert | $600 - 400 = 200$ |
| `kon-umarbeit-dehnung` | Mit der prozentualen Änderung statt dem Umformgrad | $\frac{28\,274 \cdot 500 \cdot 0{,}375}{10^6} \approx 5{,}30$ |
| `kon-umarbeit-grad` | Umformgrad vergessen | $\frac{28\,274 \cdot 500}{10^6} \approx 14{,}14$ |
| `kon-umarbeit-ende` | Fließspannung am Ende statt Mittelwert | $\frac{28\,274 \cdot 600 \cdot 0{,}470}{10^6} \approx 7{,}97$ |
| `kon-umarbeit-anfang` | Fließspannung am Anfang statt Mittelwert | $\frac{28\,274 \cdot 400 \cdot 0{,}470}{10^6} \approx 5{,}32$ |
| `kon-umarbeit-einheit` | Falsch in Kilojoule umgerechnet | $\frac{28\,274 \cdot 500 \cdot 0{,}470}{10^3} \approx 6644{,}39$ |
| `kon-umarbeit-teilen` | Volumen durch den Umformgrad geteilt | $\frac{28\,274 \cdot 500}{0{,}470 \cdot 10^6} \approx 30{,}08$ |
| `kon-umarbeit-eta-mal` | Mit dem Wirkungsgrad malgenommen | $6{,}64 \cdot 0{,}65 \approx 4{,}32$ |
| `kon-umarbeit-eta-weg` | Reibung nicht berücksichtigt | $W = 6{,}64$ |
| `kon-umarbeit-eta-rest` | Verlust auf die ideelle Arbeit aufgeschlagen | $6{,}64 \cdot (1 + 0{,}35) \approx 8{,}96$ |
| `kon-umarbeit-eta-durch` | Durch den Verlust statt durch den Wirkungsgrad geteilt | $\frac{6{,}64}{0{,}35} \approx 18{,}97$ |
| `kon-schichtzahl-mal` | Höhe mal Schichtdicke statt geteilt | $36 \cdot 0{,}2 = 7{,}2$ |
| `kon-schichtzahl-komma` | Komma um eine Stelle verrutscht | $\frac{36}{2} = 18$ |
| `kon-schichtzahl-duese` | Durch die Düse statt durch die Schichtdicke geteilt | $\frac{36}{0{,}4} = 90$ |
| `kon-schichtzahl-breite` | Falsches Maß des Teils genommen | $\frac{50}{0{,}2} = 250$ |
| `kon-schichtzahl-umgekehrt` | Schichtdicke durch Höhe geteilt | $\frac{0{,}2}{36} \approx 0{,}006$ |
| `kon-druckzeit-gleich` | Druckzeit unverändert gelassen | $t = 45$ |
| `kon-druckzeit-aufschlag` | Änderung der Schichtdicke in Prozent auf die Zeit gerechnet | $45 \cdot (1 + 0{,}5) = 67{,}5$ |
| `kon-druckzeit-quadrat` | Verhältnis zweimal angewendet | $45 \cdot \left(\frac{0{,}2}{0{,}1}\right)^2 = 180$ |
| `kon-duese-ganz` | Schicht so dick wie die Düse | $h = 0{,}4$ |
| `kon-duese-vertauscht` | Obere und untere Grenze vertauscht | $0{,}2 \cdot 0{,}4 = 0{,}08$ |
| `kon-duese-geteilt` | Durchmesser durch den Anteil geteilt | $\frac{0{,}4}{0{,}75} \approx 0{,}533$ |
| `kon-duese-abzug` | Anteil abgezogen statt genommen | $0{,}4 \cdot (1 - 0{,}75) = 0{,}1$ |
| `kon-toleranz-immer` | Immer den Mindestwert genommen | $T = 0{,}3$ |
| `kon-toleranz-summe` | Anteil und Mindestwert addiert | $0{,}18 + 0{,}3 = 0{,}48$ |
| `kon-toleranz-prozent` | Komma bei Prozent verrutscht | $0{,}03 \cdot 60 = 1{,}8$ |
| `kon-toleranz-grenze-hundert` | Prozent wie eine gewöhnliche Zahl benutzt | $\frac{0{,}3}{0{,}5} = 0{,}6$ |
| `kon-toleranz-grenze-umgekehrt` | Anteil durch Mindestwert geteilt | $\frac{0{,}5}{0{,}3} \cdot 100 \approx 166{,}7$ |
| `kon-toleranz-grenze-mal` | Mindestwert mit dem Anteil malgenommen | $0{,}3 \cdot 0{,}5 \cdot 100 = 15$ |
| `kon-spiel-eins` | Nur eines der beiden Teile berücksichtigt | $s = 0{,}3$ |
| `kon-spiel-doppelt` | Abweichung nach oben und unten zusammengezählt | $4 \cdot 0{,}3 = 1{,}2$ |
| `kon-spiel-halb` | Abweichung halbiert | $\frac{0{,}3}{2} = 0{,}15$ |
| `kon-druckkosten-ohne` | Werkstoff vergessen | $2{,}5 \cdot 20 = 50$ |
| `kon-druckkosten-gramm` | Preis je Kilogramm auf jedes Gramm angewendet | $40 \cdot 30 = 1200$ |
| `kon-druckkosten-zeit` | Minuten wie Hundertstel einer Stunde gelesen | $2{,}30 \cdot 20 = 46$ |
| `kon-druckkosten-nur` | Nur den Werkstoff gerechnet | $0{,}04 \cdot 30 = 1{,}20$ |
| `kon-druckkosten-angefangen` | Auf ganze Stunden gerundet | $3 \cdot 20 = 60$ |
| `kon-werkzeug-ohne` | Kosten je Spritzgussteil vergessen | $\frac{6000}{14} \approx 429$ |
| `kon-werkzeug-summe` | Kosten je Stück addiert | $\frac{6000}{14 + 2} = 375$ |
| `kon-werkzeug-guss` | Durch die Kosten des Spritzgussteils geteilt | $\frac{6000}{2} = 3000$ |
| `kon-werkzeug-gedruckt` | Werkzeug auch beim Drucken gerechnet | $6000 + 300 \cdot 14 = 10\,200$ |
| `kon-werkzeug-weg` | Werkzeug vergessen | $300 \cdot 2 = 600$ |
| `kon-werkzeug-einmal` | Nur ein Stück gerechnet | $6000 + 2 = 6002$ |
| `kon-winkel-bezug` | Winkel zur Senkrechten nicht umgerechnet | $35$ |
| `kon-winkel-gestreckt` | Von 180° statt von 90° abgezogen | $180 - 35 = 145$ |
| `kon-winkel-plus` | Winkel zu 90° addiert | $90 + 35 = 125$ |
| `kon-winkel-tausch` | Höhe und Weite vertauscht | $\frac{30}{20} = 1{,}5$ |
| `kon-winkel-prozent` | Steigung in Prozent für den Winkel gehalten | $\frac{20}{30} \cdot 100 \approx 66{,}7$ |
| `kon-winkel-sinus` | Sinus statt Tangens benutzt | $\frac{20}{30} \approx 0{,}667$ |
| `kon-winkel-fest` | Immer mit 45° gerechnet | $h = w = 20$ |
| `kon-lage-mass` | Maß der anderen Lage genommen | $\frac{60}{0{,}2} = 300$ |
| `kon-lage-mal` | Höhe mal Schichtdicke statt geteilt | $15 \cdot 0{,}2 = 3$ |
| `kon-lage-duese` | Durch die Düse statt durch die Schichtdicke geteilt | $\frac{15}{0{,}4} = 37{,}5$ |
| `kon-lage-summe` | Schichten beider Lagen addiert | $300 + 75 = 375$ |
| `kon-wand-krumm` | Mindestdicke nicht auf ganze Bahnen gebracht | $s = 2{,}5$ |
| `kon-wand-ab` | Auf weniger Bahnen abgerundet | $6 \cdot 0{,}4 = 2{,}4$ |
| `kon-wand-mehr` | Eine Bahn mehr als nötig | $8 \cdot 0{,}4 = 3{,}2$ |
| `kon-wand-schicht` | Mit der Schichtdicke statt mit der Düse gerechnet | $13 \cdot 0{,}2 = 2{,}6$ |
| `kon-bahn-mal` | Dicke mal Düse statt geteilt | $6 \cdot 0{,}5 = 3$ |
| `kon-bahn-schicht` | Durch die Schichtdicke geteilt | $\frac{6}{0{,}2} = 30$ |
| `kon-bahn-doppelt` | Beide Seiten doppelt gezählt | $2 \cdot \frac{6}{0{,}4} = 30$ |
| `kon-bahn-eine` | Eine Bahn zu viel gezählt | $15 + 1 = 16$ |
| `kon-spalt-einseitig` | Spalt nur auf einer Seite gerechnet | $5 + 0{,}5 = 5{,}5$ |
| `kon-spalt-weg` | Spalt vergessen | $d = 5$ |
| `kon-spalt-minus` | Spalt abgezogen statt addiert | $5 - 2 \cdot 0{,}5 = 4$ |
| `kon-spalt-mal` | Spalt dreifach gerechnet | $5 + 3 \cdot 0{,}5 = 6{,}5$ |

Werte, die weniger als 6 % neben der Lösung liegen, fallen als falsche Antwort weg (`tolerantWrongs`). Das trifft Schwindmaß,
Bearbeitungszugabe, Rückfederung (Winkel und Radius) und oft die Zuschnittlänge: Dort zeigen die Antworten den **Rechenweg** statt nur
der Zahl, und frei zählt das Ergebnis mit enger Toleranz.

## Technik (kurz)

- **Engine** `src/engine/kon/` nach dem Vorbild von `src/engine/wk/`: `engine.ts`, `bank/<thema>.ts`, `misconceptions/`,
  `errorRules….ts` je Bereich, `generators/<thema>.ts`, `figures.ts`, `exam/`. Rechenkerne ohne Oberfläche: `costs.ts` (Kosten),
  `bending.ts` (Biegen und Zuschnitt), `section.ts` (Gussquerschnitt aus Bausteinen mit größtem Kreis), `casting.ts` (Zugaben),
  `turning.ts` (Zentrierbohrung), `assembly.ts` (falsche Lagen eines Bohrbilds), `welding.ts` (Naht), `forming.ts` (Umformgrad, Ronde), `nesting.ts` (Ausnutzung des Streifens).
  Vorsilbe des Zufalls „kon“, Lernkarten in `explain/konCards.ts`.
- **`section.ts` und `bending.ts`** so bauen, dass die Simulatoren K1 und K2 sie später nutzen können. Das beantwortet die Frage aus
  den Lernaufgaben, ob Bilder und Simulatoren denselben Rechenkern haben sollen: ja.
- **Oberfläche** `src/ui/kon/` (Bilder), Auflösung über `FigureById.tsx`, Katalog `ui/catalog.ts` mit `levelNames`, `mix`,
  `examBlocks`; Klausur über `ui/exam/`. Browser-Test `e2e/konstruktion.spec.ts`. Notizen in `.claude/rules/konstruktion.md`.
- **Gemeinsame Teile** nur ergänzen (Liste der Fächer, Engines der Themen, Fehlerkatalog, Bilder der Gebiete, Klausur).
- **Tests** wie Werkstoffkunde: Rechnungen mit Gegenrechnung aus den Angaben, falsche Antworten nie gleichwertig, Katalogbeispiele,
  jeder Fehler auf einer Karte, Bild passt zur Aufgabe, Ratefallen, Abwechslung, Klausur mit Folgefehlern. Der größte Kreis wird
  gegen ein Raster aus Punkten geprüft, die Zuschnittlänge gegen die Länge der neutralen Faser, die falschen Lagen eines Bohrbilds gegen Ausprobieren
  aller Drehungen und Spiegelungen, die Ausnutzung gegen Auszählen von Punkten.

## Schritte

Je Sitzung ein Schritt; danach lässt er sich in der App ausprobieren. Zu jedem Schritt gehören Lernkarten, Tests, Prüfung im Browser
(Handy und Laptop, hell und dunkel) und eine inhaltliche Prüfung.

| Schritt | Inhalt | Aufwand |
| --- | --- | --- |
| 0 | Plan und Entwurf (28.12.2026, am selben Tag nach drei Prüfungen und dem Inhaltsverzeichnis des Buchs umgebaut) | fertig, freigegeben 28.12.2026 |
| 1a | Fach mit fünf Gebieten und Zwischenüberschriften; „Form- und Gießverfahren“ mit Sandguss in elf Bildern und Kernverfahren | **fertig** (28.12.2026, siehe unten) |
| 1b | „Gusswerkstoffe und Gießbarkeit“; „Produktion und Verfahrenswahl“ mit der Treppe zum Anfassen | **fertig** (28.12.2026, siehe unten) |
| 2 | „Kosten und Wirtschaftlichkeit“, Teil 1: Abschreibung, Zins, Kosten je Stück, Grenzstückzahl mit Empfehlung; Kostengeraden zum Anfassen | **fertig** (29.12.2026, siehe unten) |
| 3a | „Montagegerecht gestalten“ mit Fügezeit, Bauweisen und Poka Yoke, Platte zum Anfassen | **fertig** (29.12.2026, siehe unten) |
| 3b | „Gestaltung spanend gefertigter Teile“: Freistich, Gewindegrundloch, Zentrierbohrung nachrechnen | **fertig** (29.12.2026, siehe unten) |
| 4 | Klausurmodus: Klausur-Karte, Klausur-Überblick, offene Antworten mit Stichpunkten, Klausuraufgaben 1 bis 4, 10 und 12 | **fertig** (29.12.2026, siehe unten) |
| 5 | „Biegen“ mit Rückfederung und gestreckter Länge; „Gestaltung von Umformteilen“, Biegeteile; Klausuraufgabe 9 | **fertig** (30.12.2026, siehe unten) |
| 6 | „Gestaltung von Schweißverbindungen“ mit Verzug in vier Zuständen; „Löten und Kleben“, Teil Löten; Klausuraufgabe 11 | **fertig** (30.12.2026, siehe unten) |
| 7 | „Grundsätze des Gestaltens“ mit Nachhaltigkeit; „Einteilung nach DIN 8580“; Klausuraufgabe 7 | **fertig** (30.12.2026, siehe unten) |
| 8 | „Grundlagen der Umformtechnik“ mit Anisotropie, Textur, Umformgrad; Klausuraufgabe 6 | **fertig** (31.12.2026, siehe unten) |
| 9 | „Additive Fertigungsverfahren“; „Gestaltung von 3D-Druck-Teilen“; Klausuraufgabe 5; Probeklausur Teil FV | **fertig** (31.12.2026, siehe unten) |
| 10 | „Gestaltung von Schnittteilen“ mit Anordnen im Streifen; Tiefziehteile; Klausuraufgabe 9 erweitern | Hoch |
| 11 | „Gestaltung von Gussteilen“, erst als Bildpaare mit Regel und Grund; Klausuraufgabe 8; ganze Probeklausur | Extra hoch |
| 12 | Kosten, Teil 2: Maschinenstundensatz, Break-even, Gewinn, Rentabilität, Amortisation | Hoch |
| 13 | „Modell, Schwindmaß und Gusstoleranzen“, Kreismethode mit Gussknoten zum Anfassen, „Druckumformen“, „Zug-Druck- und Zugumformen“, „Urformen durch Sintern“ (mehrere Sitzungen) | Hoch |
| 14 | Mit den Folien: „Scherschneiden“, „Spanen“, „Abtragen und Strahlschneiden“, „Schweißverfahren“, Kleben (mehrere Sitzungen) | Hoch |
| 15 | Prüfung aus mehreren Blickwinkeln, Ratefallen, Doku | Extra hoch |

**Schritt 1a gebaut (28.12.2026):**

- **Fach** mit allen fünf Gebieten und 26 Themen (25 und Passungen), kommende blass mit „kommt noch“, Zwischenüberschriften bei Urformen, Fundstelle klein auf
  jeder Kachel, „Themen mischen“, Lernkarten. Scherschneiden, Spanen, Abtragen und Schweißverfahren sagen „Kommt, sobald die Folien da sind“.
- **„Form- und Gießverfahren“** in drei Stufen und fünf Unterthemen: 57 Wissensfragen (18, 20, 19) und zehn Arten erzeugter Aufgaben: Sandguss-Bilder
  ordnen (5 mit Text, 7 ohne, alle 11), „Was kommt als Nächstes?“, Sandform beschriften, Stelle antippen und benennen, Kernverfahren am Bild, Verfahren am
  Bild erkennen, passendes Bild wählen, in die drei Äste einteilen, zwei Verfahren vergleichen, Verfahren wählen (Klausurniveau: dazu ein anderes
  begründet ausschließen und mit geänderter Bedingung neu wählen).
- **Bilder,** alle aus Daten gerechnet: elf Schritte des Sandgusses für fünf Werkstücke, geschlossene Sandform mit wechselnden Nummern (auch gespiegelt), drei
  Kernverfahren, Prinzipbilder der Gießverfahren, Verfahrensbaum, Ablauf zum Durchblättern im Ergebnis und auf der Karte.
- **Neu und allgemein:** „Bilder ordnen“ durch Antippen, Kasten für die Ausgangslage einer Aufgabe. Nebenbei behoben: „Gezielt üben“ brach in allen
  Fächern mit Wissensfragen ab, wenn eine Aufgabe den gesuchten Fehler gar nicht zeigen kann.

- **Inhaltliche Prüfung** (28.12.2026): 26 Einzelfunde und eine Liste von Texten, die die Antwort verrieten, alles behoben (z. B. Feingießen erst ab 300 kg
  ausgeschlossen, Stahl beim Schleudergießen nicht mehr abgefragt, Hot-Box-Sand enthält weiter seinen Härter).

**Schritt 1b gebaut (28.12.2026):**

- **„Produktion und Verfahrenswahl“** (macht „Einteilung und Grundlagen“ spielbar) in drei Stufen und drei Unterthemen: 48 Wissensfragen und 14 Arten erzeugter
  Aufgaben: Wertlinie beschriften und antippen, passende Skizze wählen, Durchlaufzeit, Anteil der Bearbeitung und kürzeres Liegen rechnen, größten Hebel
  finden, vorher und nachher, Anlässe zuordnen und finden, Ablauf der Auswahl ordnen, mit Kosten und Genauigkeit wählen (Klausurniveau: mit geänderter
  Menge neu wählen und begründen), Wirkung einer Maßnahme auf Zeit, Kosten und Qualität.
- **„Gusswerkstoffe und Gießbarkeit“** in drei Stufen und vier Unterthemen: 48 Wissensfragen und 13 Arten erzeugter Aufgaben: Gießeigenschaft oder
  Gebrauchseigenschaft, Graphit am Bild erkennen, Kurzzeichen lesen, Werkstoff wählen und andere begründet ausschließen, Gießspirale, Stelle mit Lunker im
  Schnitt antippen und Speiser versetzen, drei Phasen der Schwindung, Gussfehler am Bild mit Ursache und Abhilfe.
- **Zum Anfassen:** Treppe zum Zusammenschieben (Liegen kürzen oder schneller bearbeiten, der Endwert bleibt) im Ergebnis und auf der Karte. Film vom Erstarren:
  Das Gussteil wird vom Sand her fest, abgeschnittene Reste werden zum Lunker, mit Speiser sitzt der Hohlraum im Speiser. Die Tests rechnen den Lunker
  aus dem gezeichneten Bild nach, nicht aus der Regel.
- **Inhaltliche Prüfung** (28.12.2026): 13 sichere Fehler, sechs strittige Stellen und 14 Texte, die die Antwort verrieten, alles behoben (z. B. zählt beim Lunker nur noch das
  Gussteil und nicht der Speiser; größere Speiser für Stahlguss, weil im Stahl kein Graphit wächst, nicht wegen des Schwindmaßes; „ein Viertel der Zeit sparen“
  statt „ein Viertel schneller“). Danach mit einem Skript nach demselben Muster gesucht, acht weitere verräterische Texte behoben und die Suche als Test aufgenommen.

**Schritt 2 gebaut (29.12.2026):**

- **„Kosten und Wirtschaftlichkeit“, Teil 1** in drei Stufen und drei Unterthemen (Fixe und variable Kosten; Abschreibung und Zins; Kostenvergleich und Grenzstückzahl): 36
  Wissensfragen und 15 Arten erzeugter Aufgaben: Kostenarten zuordnen, Kosten im Jahr und je Stück, Abschreibung und Zins, Wert der Maschine, Kostengeraden beschriften, Stelle
  antippen, passende Skizze wählen, Grenzstückzahl rechnen, rückwärts zum höchsten Kaufpreis, was die Grenzstückzahl verschiebt, neue Grenzstückzahl rechnen, Maschine wählen, knapper Fall mit
  Begründung, ganzer Kostenvergleich in Klausurlänge, drei Maschinen. Sieben von zehn neuen Aufgaben sind gerechnet.
- **Geführt und frei:** Frei tippt man die Zahlen selbst ein; 22 Rechenfehler erkennt die App und erklärt sie (Katalog oben).
- **Zum Anfassen:** Kostengeraden mit Regler für die Stückzahl. Man sieht, wer billiger ist, um wie viel, und wie sich die Kosten je Stück aufteilen; „Zur Grenzstückzahl“
  fährt an den Schnittpunkt. Steht im Ergebnis und auf der Karte.
- **Acht Lernkarten.** Die Tests rechnen jede Aufgabe aus ihrem Text mit eigenen Formeln nach.
- **Inhaltliche Prüfung** (29.12.2026): keine falsche Lösung, aber 16 sichere Fehler und sechs strittige Stellen in Begleittexten, Angaben und einem Bild, alles
  behoben (z. B. bestätigte ein Hinweis eine falsche Antwort, wenn A die Menge wirklich nicht schafft; bei B und C war von A und B die Rede; ein Bild zeigte eine
  „geplante“ Menge, die es nicht gab; „gedeckt“ klang nach Einnahmen). Die Funde, die sich messen lassen, stehen als Tests in `kostenRechnung.test.ts`.

**Schritt 3a gebaut (29.12.2026):**

- **„Montagegerecht gestalten“** (Gebiet Fügen) in drei Stufen und drei Unterthemen (Kosten und Bauweisen; Leicht fügen; Poka Yoke): 48 Wissensfragen und 15 Arten erzeugter
  Aufgaben: Lagen einer Platte beurteilen, die gefährliche antippen, falsche Lagen zählen, das passende Bohrbild wählen, eine Bohrung versetzen (mit Preis), vertauschbare Halter finden,
  Baugruppe mit vier Teilen prüfen wie in der Klausur (Fehler, Abhilfe, Preis), Fehlerkette ordnen, montagegerechte Stelle erkennen, ungünstige Stelle antippen und ändern, Fügezeit
  mit Fase bis zur Ersparnis im Jahr, Bauweise zuordnen und wählen (auch nach geänderter Bedingung), Arbeitsplan ausrechnen, ab wann sich ein Teil statt mehrerer lohnt.
- **Geführt und frei:** Lagen, Zeiten und Beträge tippt man frei selbst ein; 20 Rechenfehler erkennt die App (Katalog oben).
- **Zum Anfassen:** Platte zum Drehen und Wenden auf Knopfdruck, alle acht Lagen daneben, vier Bohrbilder und zwei Regler für die Bohrung oben rechts. Man sieht sofort, wie viele falsche Lagen
  noch passen. Steht auf der Karte und im Ergebnis, dort mit der eigenen Änderung.
- **Elf Lernkarten.** Die Tests probieren jede Platte Grad für Grad aus und rechnen jede Aufgabe aus Text und Bild mit eigenen Formeln nach.
- **Inhaltliche Prüfung** (29.12.2026): alle Zahlen, Lagen und Karten stimmen. 28 Funde, alle behoben: In etwa jeder siebten Baugruppe hatten zwei Teile dasselbe Bohrbild (ein zweiter
  Fehler, den die Aufgabe nicht kannte); bei nur zwei Bohrungen riet die App zum Versetzen, das dort nicht hilft; ohne Schrauben blieb der Werkzeugwechsel im Arbeitsplan stehen. Der Rest waren
  wieder Texte: „Warum ist das falsch?“ verriet die Antwort, oder die Erklärung nahm den nächsten Schritt vorweg. Die messbaren Funde stehen als Tests in `montageRechnung.test.ts`.

**Schritt 3b gebaut (29.12.2026):**

- **„Gestaltung spanend gefertigter Teile“** (Gebiet Trennen) in drei Stufen und vier Unterthemen (Drehteile und Aufspannung; Gewindegrundloch; Zentrierbohrung; Schleifen und
  Freistich): 48 Wissensfragen und 17 Arten erzeugter Aufgaben: Wellen vergleichen, Abschnitte finden, die der Meißel nicht erreicht, ungünstige Stellen erkennen, antippen und
  ändern, Späne in Prozent, Kilogramm und Euro mit eingesetztem Ring als Alternative, Grundloch als Zeichnung wählen, beschriften, Kernlochtiefe, Bohrkegel und Restwand rechnen,
  größte Gewindelänge, fehlerhafte Zeichnung prüfen, Zentrierformen, Größe der Zentrierbohrung mit Runden auf die nächste Stufe (auch mit geänderter Bedingung und rückwärts zur
  größten Masse), Freistich Form E und F, richtige Ecke finden, Schaden auf seine Ursache zurückführen.
- **Geführt und frei:** Tiefen, Kräfte, Durchmesser, Massen und Beträge tippt man frei selbst ein; 24 Rechenfehler erkennt die App (Katalog oben).
- **Zum Anfassen:** Kernloch mit Regler für die Tiefe, „Gewinde schneiden“ zeigt, wie weit volles Gewinde reicht. Wellenabsatz mit vier Eckformen: erst schleifen, dann den Ring
  aufschieben; man sieht, ob die Scheibe frei läuft, ob der Ring anliegt und wie stark die Kerbe ist. Beides steht auf der Karte und im Ergebnis.
- **Zehn Lernkarten.** Die Tests rechnen jede Aufgabe aus Text und Bild mit eigenen Formeln nach.
- **Allgemein nutzbar:** Stellen, die gut und ungünstig gezeichnet sind (bisher nur Montage), gibt es jetzt als Baustein für jedes weitere Gestaltungsthema (Schritte 5, 6, 10, 11).
- **Inhaltliche Prüfung** (29.12.2026): alle nachgerechneten Zahlen stimmen (nur eine Schreibweise, 2,9 statt 2,90 mm). 25 Funde, alle behoben: Bei zwei fehlerhaften Zeichnungen
  trafen auch falsche Antworten zu; gegen Risse hilft auch eine große Rundung, die Frage nennt jetzt beide Bedingungen; „ohne Schleifen nie ein Freistich“ widersprach der eigenen
  Karte; Mantel, Schulter, Bund und Kerbwirkung waren nirgends erklärt. Der Rest waren wieder Texte, die die Antwort oder den nächsten Schritt verrieten. Neu als Test in
  `spanteileRechnung.test.ts`: Keine falsche Antwort trifft auf das Bild auch zu, und kein Schritt nennt die Antwort eines späteren.

**Schritt 4 gebaut (29.12.2026):**

- **Klausur-Karte und Klausur-Überblick:** alle zwölf Klausuraufgaben mit Punkten, sechs davon zum Üben (1, 2, 3, 4, 10, 12: 51 von 90 Punkten), die übrigen grau. „Themen üben“ mischt
  genau die passenden Themen. Auf der Seite jedes Gebiets stehen seine Klausuraufgaben. Der Überblick sagt, dass der Bauplan geschätzt ist und worauf er beruht.
- **Offene Antworten:** Skizzen, Erklärungen und „Nenne drei …“ schreibt man auf Papier. Nach der Abgabe steht die Musterlösung in Stichpunkten da (bei Skizzen mit Bild), man hakt ab,
  was dasteht, und die App rechnet die Punkte. Vorher verrät sie nichts.
- **Bilder und Schritte ordnen** jetzt auch in der Klausur, mit Teilpunkten für jeden richtigen Platz (Sandguss mit bis zu elf Bildern, Fehlerkette in der Montage).
- **Sechs Klausuraufgaben**, jede Nummer neu zusammengesetzt (148 bis 199 verschiedene Formen unter 200 Nummern). Zahlen tippt man auf Wunsch ein, Folgefehler zählen nicht doppelt.
- **Damals nicht dabei:** Die Frage zur Einteilung nach DIN 8580 kam mit Schritt 7 in Aufgabe 1.
- **Tests** rechnen alle Zahlen aus dem gezeigten Text nach, auch mit falschen Zwischenergebnissen, und prüfen, dass keine Frage die Lösung einer anderen zeigt.
- **Inhaltliche Prüfung** (72 Aufgaben, dazu Stichproben): keine Rechenfehler, 19 Funde, alle behoben. Der häufigste: Eine Frage oder ihre Antwortliste zeigte die Lösung der Frage daneben.
  Dazu fehlten bei offenen Antworten gleich gute andere Lösungen (Kernloch tiefer bohren statt Gewinde kürzen, andere Schraubengröße, Kühleisen). Die messbaren Funde sind jetzt Tests;
  Aufgaben, bei denen sich zwei Antwortlisten verraten, würfelt die App neu.

**Schritt 5 gebaut (30.12.2026):**

- **Biegen** (Umformen, Buch 3.6; Unterthemen Biegefehler und kleinster Biegeradius, Rückfederung, gestreckte Länge und Zuschnitt): 36 Wissensfragen und acht Arten erzeugter Aufgaben: Fehler am Bild
  erkennen, auf die Ursache zurückführen und abstellen, Zonen im Bogen antippen, kleinster Radius mit Walzrichtung (auch rückwärts zur Dicke und mit zwei Kanten über Eck), Lage im Werkzeug und nach dem
  Loslassen, Winkel und Radius am Werkzeug, aus einer Probebiegung den Faktor bestimmen, Einfluss von Dicke, Radius und Werkstoff ohne Zahlen, Zuschnitt vorwärts, rückwärts, aus Innenmaßen und aus einem
  vorhandenen Streifen, Zuschnitt mit Biegelinien zum Profil und umgekehrt.
- **Gestaltung von Umformteilen, Biegeteile** (Buch 3.9): 31 Wissensfragen und fünf Arten: Abstand eines Lochs zur Biegung rechnen und in der Zeichnung prüfen, kleinste Stufe und kürzester Schenkel, Teil mit
  drei Stellen beurteilen, gute Gestaltung unter vier Bildern finden, ungünstige Stellen antippen und ändern (zwölf Stellen).
- **Geführt und frei**, 34 Rechenfehler erkennt die App (Katalog oben). Die Antworten zeigen Rechenwege, weil die Ergebnisse oft dicht beieinanderliegen.
- **Zum Anfassen:** Rückfederung (Winkel am Werkzeug und Faktor schieben, biegen, loslassen), Loch neben der Biegung (Abstand schieben, biegen, das Loch verzieht sich oder bleibt rund), Profil auf Knopfdruck
  abwickeln. Alle drei stehen auf Karten und im Ergebnis. Elf Lernkarten.
- **Klausuraufgabe 9** (8 Punkte): Zuschnitt aus dem Bild mit Folgefrage, Rückfederung oder kleinster Radius, Loch in der Biegezone oder vier Stellen. Folgefehler zählen nicht doppelt. Abwicklung skizzieren,
  Stanzen, Anordnen und Ziehen kommen mit Schritt 10 dazu.
- **Inhaltliche Prüfung** (30.12.2026): 583 Gleichungen und über 40 Aufgaben von Hand nachgerechnet, kein Rechenfehler. 19 Funde, alle behoben. Am häufigsten verriet eine Antwort die Lösung: Folge und Abhilfe
  nannten die gefragte Stelle beim Namen, beim Zuordnen der Abhilfen standen nur die der ungünstigen Stellen zur Wahl (seitdem auch die der guten, ebenso bei Montage und Spanteilen). Dazu: Ein kleineres Loch hilft
  nach der Lochregel doch, einige gezeichnete Schenkel waren kürzer als die eigene Regel, zwei Biegefehler passten beide. Messbares sichern Tests (`biegenRechnung.test.ts`, `umformteileRechnung.test.ts`).

**Schritt 6 gebaut (30.12.2026):**

- **Gestaltung von Schweißverbindungen** (Fügen, Buch 5.5; Unterthemen Nähte und Bleche anordnen, Nahtdicke und Schweißgut, Schweißverzug, Ausführungen vergleichen): 36 Wissensfragen und dreizehn Arten erzeugter
  Aufgaben: Tragfläche und Schweißgut rechnen, Nahtlänge aus der Lage, dicke Naht durch eine dünne ersetzen, sparsamste von vier Nähten, Ändern ohne Zahlen; Verzug in vier Bildern ordnen, Gestalt heiß und kalt, vom
  krummen Teil zurück zur Naht, Maßnahmen einteilen; zwei Ausführungen von acht Teilen vergleichen und je nach Lage wählen, ab wann sich Biegen statt Schweißen lohnt; zwölf Stellen gut und ungünstig.
- **Löten und Kleben, Teil Löten** (Buch 5.6): 30 Wissensfragen und acht Arten: Lötart nach dem Schmelzbereich, Lot auswählen, löten oder schweißen, Lötspalt, kleinste Überlappung, misslungene Lötstelle, neun Stellen
  gut und ungünstig. Kleben kommt mit Schritt 14.
- **Schweißen geführt und frei**, Löten geführt (dort gibt es kaum etwas zu rechnen). 34 neue Rechenfehler (Katalog oben), fünfzehn Lernkarten.
- **Zum Anfassen:** Verzug auf Knopfdruck (schweißen, abkühlen, das Teil biegt sich erst nach der einen, dann nach der anderen Seite), Nahtdicke schieben bei gleicher Tragfläche, Lötspalt schieben.
- **Klausuraufgabe 11** (8 Punkte): Verzug mit Begründung, Vergleich oder Nahtrechnung mit Folgefehlern oder vier Stellen, dazu eine Frage zum Löten.
- **Inhaltliche Prüfung** (30.12.2026): kein Rechenfehler, 26 Funde, alle behoben. Am häufigsten verriet ein Text zu einer falschen Antwort die richtige. Dazu: Fehlte einem Lot nur der verlangte Abstand von
  50 °C, hieß es trotzdem „würde weich“; Stückzahl und Glühen, von denen zwei Stellen abhängen, standen nicht in der Aufgabe; bei zwei Stellen passten die Abhilfen gegenseitig; „ungefähr 2,5“, wo es genau 2,5
  sind. In Klausuraufgabe 11 zählen mehr richtige Antworten, und Zahlenaufgaben verraten keine Maßnahme gegen Verzug mehr. Messbares sichern Tests (`schweissteileRechnung.test.ts`, `konExamRechnung.test.ts`).

**Schritt 7 gebaut (30.12.2026):**

- **Einteilung nach DIN 8580** (Einteilung und Grundlagen, Buch 1; Unterthemen Hauptgruppen und Zusammenhalt, Umformen/Trennen/Fügen genauer, Prozessketten): 48 Wissensfragen und dreizehn Arten erzeugter
  Aufgaben: Verfahren den Hauptgruppen zuordnen, was mit dem Zusammenhalt geschieht, Teilchenbild lesen und wählen, Verfahren mit irreführendem Namen begründen, Gruppen zuordnen, das unpassende finden,
  Prozesskette ordnen und prüfen, zwei Wege zum selben Teil.
- **Grundsätze des Gestaltens** (Vorlesung; Unterthemen Anforderungen und Zielkonflikte, Kosten festlegen, Toleranzen und Flächen, Nachhaltig gestalten, Am Bild beurteilen): 48 Wissensfragen und dreizehn Arten:
  Maßnahme und Anforderung, Zielkonflikt mit „Wo lohnt es sich?“, wer Kosten festlegt und wo sie anfallen, Zielkosten vom Marktpreis her, Toleranz eintragen und an der Kostentreppe ablesen, Flächen nach
  Bearbeitung ordnen, Rangfolge am Lebensende, Prinzipien, Varianten vergleichen, neun Stellen gut und ungünstig.
- **Nur geführt:** Zu rechnen gibt es fast nichts. Zwanzig Lernkarten.
- **Zum Anfassen:** Teilchenbild für jede Hauptgruppe ablaufen lassen, Baum der Verfahren aufklappen, Toleranz schieben und sehen, wann ein Arbeitsgang mehr nötig wird und die Kosten springen.
- **Klausuraufgabe 7** (8 Punkte): Anforderungen nennen oder zuordnen, Nachhaltigkeit (Prinzipien, Rangfolge oder Varianten), Abwägen (Zielkonflikt, Toleranz, Flächen oder Zielkosten mit Folgefehler). In
  **Klausuraufgabe 1** steht in der Hälfte der Fälle eine Frage zu DIN 8580 statt der Anlässe oder statt Zeit, Kosten und Qualität.
- **Inhaltliche Prüfung** (30.12.2026): kein Rechenfehler bei den Zielkosten, 28 Funde, alle behoben. Am häufigsten verriet wieder ein Text die Antwort, in Klausuraufgabe 7 standen zweimal die Antworten der einen
  Frage neben der anderen. Dazu: Auf „Warum steht der Schritt nicht weiter vorn?“ antworteten viele Begründungen, warum er nicht weiter hinten steht; einmal waren richtige und falsche Zahl gleich (0,24 mm);
  drei Waschmaschinen zu sechs Jahren reichen keine zwanzig; Dichtflächen hießen mal fein, mal einfach bearbeitet; bei den offenen Antworten fehlten gleich gute Gründe. Messbares sichern Tests
  (`konExam.test.ts`, `grundRechnung.test.ts`).

**Schritt 8 gebaut (31.12.2026):**

- **Grundlagen der Umformtechnik** (Umformen, Buch 3.1 und 3.2; Unterthemen Einteilung/kalt und warm/Walzarten, Anisotropie/Textur/Versetzungen, Umformgrad/Fließspannung/Umformarbeit): 47 Wissensfragen und
  achtzehn Arten erzeugter Aufgaben: Verfahren nach der Spannung und nach Massiv oder Blech einteilen, kalt oder warm entscheiden, Walzart und Drehsinn am Bild, gewalztes gegen geschnittenes Gewinde, Gefüge am
  Bild lesen, zwei Arten der Textur, drei Zugproben aus einem Blech deuten; Umformgrad vorwärts und zurück, Durchmesser aus gleichem Volumen, vom fertigen Teil zum Rohling, mehrere Stufen, drei Richtungen,
  Fließkurve lesen, Umformarbeit in ein bis fünf Schritten, Einflüsse ohne Zahlen.
- **Geführt und frei**, der Umformgrad wird mit Minus eingetippt. Zwölf Lernkarten.
- **Zum Anfassen:** Zylinder stauchen (Höhe schieben, Volumen bleibt; mit Reibung entsteht ein Bauch), Blech walzen und sehen, wie sich die Körner ausrichten, danach glühen, alle drei Walzarten laufen lassen.
- **Klausuraufgabe 6** (5 Punkte): a) Gefüge, b) Umformgrad als Rechnung mit Folgefehlern, c) Walzart, Gewinde, Einteilung oder kalt und warm.
- **Inhaltliche Prüfung** (31.12.2026): kein Rechenfehler, 34 Funde, alle behoben. Am häufigsten verriet wieder ein Text zu einer falschen Antwort oder ein Tipp die richtige. Dazu: „Anisotropie“ galt beim Blech mit
  Textur als falsch, obwohl es stimmt (zur Wahl steht jetzt „Anisotropie eines Einkristalls“); beim Folgefehler in Klausuraufgabe 6 stimmte ein Satz der Erklärung nicht; bei der Zahl der Stufen nannte manchmal eine
  falsche Antwort dieselbe Anzahl wie die richtige; in der Klausur fehlten zwei gleich gute Antworten.

**Schritt 9 gebaut (31.12.2026):**

- **Additive Fertigungsverfahren** (Urformen, Vorlesung; Unterthemen Ablauf und Verfahren, Kunststoffe und Kosten, Schichten und Toleranz): 33 Wissensfragen und vierzehn Arten erzeugter Aufgaben: Verfahren
  den sechs Kategorien zuordnen und am Prinzipbild erkennen, Stützen ja oder nein mit Grund, Verfahren wählen, ausschließen und nach einer Änderung neu wählen; Dreieck der Kunststoffe ausfüllen, Kunststoff
  wählen, Druckkosten, Grenze zum Spritzgießen, Kurven der Kosten je Stück; Schichtzahl, Druckzeit, Schicht und Düse, Toleranz mit Mindestwert und Spiel, dünnere oder dickere Schichten ohne Zahlen.
- **Gestaltung von 3D-Druck-Teilen** (Urformen, Vorlesung; Unterthemen Überhang und Stützen, Lage und Füllung, Löcher, Wände und Kanten): 32 Wissensfragen und zwölf Arten: Unterseiten mit den Grenzen des
  Druckers vergleichen, Winkel umrechnen und aus Maßen, Stützen vermeiden, Lage wählen und beurteilen, Bauhöhe und Zeit, Füllung, Bohrungen, Wand in ganzen Bahnen, Spalt, elf Stellen gut und ungünstig.
- **Geführt und frei.** Fünfzehn Lernkarten, 57 Rechenfehler (Katalog oben).
- **Zum Anfassen:** sechs Druckverfahren laufen lassen, Schichtdicke an einer Schräge schieben (Stufen, Zahl der Schichten, Zeit), Überhang drucken und sehen, ab wann er absackt, ein Teil auf dem Druckbett
  drehen (Stützen, Schichten, Richtung der Kraft).
- **Klausuraufgabe 5** (5 Punkte): a) Kunststoffe oder Verfahren zuordnen, b) Kosten begründen oder rechnen mit Folgefehlern, c) eine kurze Frage zu Wahl, Stützen, Kunststoff, Schichten oder einer Stelle am Bild.
- **Probeklausur „Teil Fertigungsverfahren“:** 45 Minuten, 45 Punkte, Aufgaben 1 bis 6, mit Uhr, Unterbrechen, Selbstvergleich der offenen Antworten nach der Abgabe, Auswertung und Verlauf. Keine Aufgabe
  beantwortet eine andere. Bestanden ab 40 % ist eine Schätzung.
- **Inhaltliche Prüfung** (31.12.2026): 38 Funde, die berechtigten behoben (offen gelassen: gerundete Zwischenwerte in Klausuraufgabe 6, dort gelten beide Ergebnisse). Am häufigsten nahm die **Erklärung eines
  Schritts die Antwort des nächsten vorweg**; ein Test sucht das jetzt in beiden Themen (`quiet` in `topicSuite.ts`). Dazu: PC war als Werkstoff für ein Zahnrad richtig; Binder Jetting kann bunt drucken; große
  flache Teile verziehen sich trotz großer Auflage; 20,185 € wurden auf 20,18 statt 20,19 gerundet (im ganzen Fach behoben, `format.test.ts`); „mindestens 0,317 mm“ war abgerundet und reichte nicht.

**Einstieg für Schritt 10:** „Gestaltung von Schnittteilen“ im Gebiet Trennen mit Anordnen im Streifen, Tiefziehteile in „Gestaltung von Umformteilen“ (`kon-umformteile`), Klausuraufgabe 9 um Stanzen, Anordnen
und Abwicklung erweitern (`.claude/rules/konstruktion-biegen.md`, `konstruktion-klausur.md`). Stoff in [konstruktion/](konstruktion/). Neue Themen gleich mit `quiet: []` in `konTopicSuite` prüfen.

**Was wann abgedeckt ist** (Punkte des Bauplans von 90): nach Schritt 6 sind es 67, nach 7 75, nach 8 80 (erreicht), nach 9 85, nach 11 alle
zwölf Klausuraufgaben.

**Wenn die Zeit nicht reicht:** Die Schritte 12 bis 14 kommen zuletzt; sie kamen in den drei Prüfungen kaum vor. Zum Lernen vor der Klausur hat der
Nutzer seine Zusammenfassung.

**Neue Folien** (Trennen, Fügen, Beschichten, Rest Umformen, Kapitel 0): Der Teil „nur Lehrbuch“ in den Notizen wird dann abgeglichen; bei
Widerspruch gilt die Vorlesung. Umfang aus der Gliederung der Vorlesung, nicht aus dem Buch. Von Buch, Skript und Zusammenfassung kommt nichts
wörtlich ins Repo, auch keine Bilder oder Beispielzahlen (CLAUDE.md, Urheberrecht).

**Passungen:** ein kleines Thema (ein Schritt, „Hoch“) nach Schritt 11, nur wenn feststeht, dass sie drankommen; sonst nach den Klausuren. Abmaße
stehen in der Aufgabe; geübt wird das Rechnen (Höchst- und Mindestmaß, Spiel und Übermaß, Art der Passung).

**Erst nach den Klausuren:** Simulatoren K1 bis K6, Rechner W1 bis W8, Nachschlagewerk (mit M12), Wissensfragen auf 25 je Stufe,
„Räumliches Vorstellen“ für CAx 1.

## Danach (Ausblick, noch kein Plan)

Die App wächst mit dem Studium: Zu jedem Semester kommen dessen Module nach demselben Schema dazu (2. Semester: Mathematik 2,
Physik 2, Technische Mechanik 2, Konstruktion 2; Liste in STUDIENPLAN.md), jedes mit den Unterlagen des Nutzers. Die Startseite
ordnet die Fächer dann nach Semestern (gehört zu M14).

## Bekannte Risiken

- **Fünf Spuren, vier Wochen:** Jeder Schritt hier fehlt bei Mathe, Physik, Mechanik oder Werkstoffkunde. In Mechanik gibt es
  noch keinen Klausurmodus. Gegenmittel: zuerst nur Schritte 1 bis 4 (51 von 90 Punkten), dann neu entscheiden.
- **Quelle aus zweiter Hand:** Die neuen Notizen beruhen auf einer Zusammenfassung, nicht auf den Originalen. Gegenmittel: Rechnungen und
  Fachaussagen vor dem Einbau prüfen (Teil 2, Abschnitt 9), Skizzen als eigene Festlegung mit Regel und Grund kennzeichnen.
- **Bauplan:** Er beruht auf nur drei Prüfungen; die zum Teil Fertigungsgerechte Konstruktion stammen von anderen Dozenten. Das steht so in der App.
- **Bauteil-Bilder:** Der Querschnitt aus Bausteinen ist das größte neue Stück. Gegenmittel: in Schritt 11 zuerst feste
  Bildpaare, in 13 mit vier Bausteinen beginnen (Wand, Rippe, Ecke, Auge), den Rest nachziehen.

## Offene Fragen an den Nutzer

1. *Beantwortet (28.12.2026):* **Freigabe:** ja, Einteilung nach dem Buch, Reihenfolge und Aussehen passen.
2. *Teils beantwortet (28.12.2026):* **Musterprüfung:** Teil Fertigungsverfahren mit Lösung ist da. Vom Teil Fertigungsgerechte Konstruktion fehlt das
   Original mit der Formelsammlung (blockiert nichts).
3. *Beantwortet (28.12.2026):* **Passungen:** unsicher, ob sie drankommen; wenn ja, werden Tabellen gestellt.
4. *Beantwortet (28.12.2026):* **Taschenrechner:** erlaubt.
5. *Beantwortet (28.12.2026):* **Lehrbuch:** „Fertigungstechnik“ (Springer Vieweg); statt des Buchs kam eine Zusammenfassung aus Skripten, alten Prüfungen
   und Buch.

6. **Offen, blockiert nichts (28.12.2026):** Nennt die Vorlesung einen festen Ablauf für die Auswahl eines Verfahrens? In den Notizen stehen nur die Anlässe. Unsere
   Reihenfolge (Anforderungen, Verfahren sammeln, Ungeeignete streichen, Zeit, Kosten und Qualität vergleichen, entscheiden) ist eine eigene Festlegung.

Weitere Fragen zu Einzelheiten der Vorlesung stehen in [konstruktion-unterlagen.md](konstruktion/konstruktion-unterlagen.md),
Abschnitt 12; sie blockieren nichts, die App folgt den Festlegungen oben.

## Antworten des Nutzers

- **20.11.2026:** Die Klausur liegt im selben Zeitraum wie die anderen (25.01. bis 12.02.2027). Aufbau wie in Chemie passt. Damals:
  erst die vier Spuren fertig, dann M15.
- **28.12.2026:** Mit Konstruktion beginnen, Aufwand „Extra hoch“.
- **28.12.2026:** Die fehlenden Folien sind noch nicht ausgegeben. Der Nutzer kann ein Lehrbuch von Springer geben, das den Stoff des Semesters
  enthält. Toleranzen und Passungen: nicht sicher, ob sie drankommen; wenn ja, gibt es Tabellen. Taschenrechner ist erlaubt.
- **28.12.2026:** Zusammenfassung hochgeladen (98 Seiten, mit KI aus Skripten, zwei alten Prüfungen und dem Buch erstellt; Dateien selbst waren zu
  groß). Ausgewertet in [konstruktion-teil2.md](konstruktion/konstruktion-teil2.md).
- **28.12.2026:** Musterprüfung Fertigungsverfahren mit Lösung hochgeladen. „Mir gefällt die Einteilung noch nicht zu 100%“: Sie soll sich mehr nach dem
  Inhaltsverzeichnis des Buchs richten, mit Ober- und Unterbegriffen; das Verzeichnis folgt.
- **28.12.2026:** Inhaltsverzeichnis des Buchs hochgeladen; Einteilung, Bauplan und Schritte danach umgebaut.
- **28.12.2026:** „Das passt so alles“: Plan mit der Einteilung nach dem Buch freigegeben (auch auf die Frage, ob der Klausurtermin 25.01.2027 stimmt).
