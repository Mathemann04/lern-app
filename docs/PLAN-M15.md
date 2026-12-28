# M15: Konstruktion 1

Status: **Plan geschrieben am 28.12.2026, wartet auf Freigabe** („Offene Fragen an den Nutzer“). Programmiert ist noch nichts.
Seit 28.12.2026 eigene **Spur E** ([SPUREN.md](SPUREN.md)): Der Nutzer möchte jetzt mit Konstruktion beginnen („Kannst du mit
Konstruktion beginnen?“). Das ersetzt die Entscheidung vom 20.11.2026, erst die vier anderen Spuren fertig zu bauen.

Entwurf zum Ansehen und Anfassen (privat, nur für den Nutzer): https://claude.ai/artifact/PJSoumxtpBmFqNxfLNsTTJ. Er zeigt die
Seite des Fachs, die Platte zum Anfassen (Poka Yoke), das Gebiet „Gießen“, ein Thema mit Stufen und Unterthemen, eine Aufgabe mit Antippen im Bild, den Gussknoten und
die Rückfederung zum Anfassen, einen Kostenvergleich in drei Schritten, eine Lernkarte, den Klausur-Überblick, eine
Klausuraufgabe und die Passungen. Der Entwurf ist nur ein Muster; die App baut alles neu aus der Engine.

## Umbau in Arbeit (28.12.2026)

Der Nutzer ist mit der Einteilung noch nicht ganz zufrieden und möchte sie näher am **Inhaltsverzeichnis des Buchs „Fertigungstechnik“** haben, mit
dessen Ober- und Unterbegriffen. Das Verzeichnis schickt er noch. Bis dahin gelten die Tabelle unter „Aufbau in der App“ und die Reihenfolge unter
„Schritte“ als vorläufig, **die Freigabe steht aus**. Was schon feststeht:

- **Teil Fertigungsverfahren nach der aktuellen Musterprüfung** ([konstruktion-teil2.md](konstruktion/konstruktion-teil2.md), 1.4) statt geschätzt. Neuer
  Bauplan für diesen Teil, ersetzt Nr. 1 bis 6 unter „Klausurmodus“:

| Nr. | Klausuraufgabe | Punkte | Teile (Beispiele) |
| --- | --- | --- | --- |
| 1 | Produktion und Verfahrenswahl | 11 | Wert über der Zeit und Durchlaufzeit, Anlässe für ein neues Verfahren, Zeit, Kosten und Qualität, DIN 8580 einordnen |
| 2 | Kostenvergleich | 7 | Fixkosten und Gesamtkosten je Stück, Grenzstückzahl, Empfehlung mit Grund; seltener Maschinenstundensatz, Amortisation |
| 3 | Gusswerkstoffe und Gussfehler | 7 | Gruppen von Eigenschaften, Speisung, Folgen und Maßnahmen |
| 4 | Gießverfahren: Ablauf, Form und Kerne | 10 | Schritte ordnen, Kernverfahren mit Aushärtung, Verfahren wählen |
| 5 | Additive Fertigung oder Pulvermetallurgie | 5 | Werkstoffe und Verfahren zuordnen, Kosten begründen |
| 6 | Umformen (sobald die Folien da sind, auch Trennen und Fügen) | 5 | Anisotropie und Textur, Walzarten, Umformgrad |

- **Gießen rückt nach vorn:** 17 von 45 Punkten in diesem Teil. Dazu kommen Produktion (11) und Kostenvergleich (7), beide in je einer Sitzung zu schaffen.
- **Neues Thema** „Produktion und Verfahrenswahl“ in den Grundlagen; Metallkunde des Umformens gehört in „Umformverfahren“.
- **Neue Bilder:** Wert über der Zeit als Treppe (Wartezeiten kürzen), Sandguss in elf Bildern zum Ordnen, Dreieck der FDM-Werkstoffe zum Einordnen.
- **Offene Antworten in eigenen Worten** (30 von 45 Punkten): auf Papier schreiben, dann Stichpunkte mit Punkten abhaken.

## Grundlagen des Plans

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
- **Es gibt zwei alte Prüfungen** für den Teil Fertigungsgerechte Konstruktion (Punkte je Thema:
  [konstruktion-teil2.md](konstruktion/konstruktion-teil2.md), Abschnitt 1). 71 von 90 Punkten liegen bei Montage, Schweißen und Löten,
  Biegen und Zuschnitt, Drehen, Schleifen und Stanzen, nur 4 bei Gießen. Das dreht die Reihenfolge der ersten Planfassung um.
- **Keine Zahlen auswendig:** Laut Vorlesung zählen Zusammenhänge, Regeln mit Grund und Rechenwege. Tabellenwerte stehen deshalb
  immer in der Aufgabe. Wissensfragen fragen nach Richtung und Grund („dünner oder dicker als die Wand, und warum?“).
- **Der Stoff ist fast vollständig** (Stand 28.12.2026): Nur aus dem Lehrbuch kommen Trennen und Fügen als Verfahren und der Rest von Umformen;
  Beschichten und Stoffeigenschaften gibt es nur als Überblick, Kapitel 0 (Qualitätsmanagement) fehlt.
- **Die Zeit ist knapp:** In vier Wochen sind nicht alle Schritte aller fünf Spuren zu schaffen. Darum steht vorn, was in den
  Prüfungen Punkte brachte, und der Klausurmodus kommt schon nach den ersten vier Themen. Jeder Schritt ist für sich nützlich.

## Aufbau in der App

Wie Werkstoffkunde und Chemie: Fach → Gebiete → Themen → Unterthemen zum Ankreuzen → drei Stufen, oben die Klausur-Karte, dazu
„Themen mischen“ und Lernkarten. Fach `konstruktion`, Titel „Konstruktion 1“, Farbe Orange.

| Gebiet (Farbe) | Themen | Unterthemen |
| --- | --- | --- |
| **Grundlagen der Fertigung** (violett) `kon-grundlagen` | Kosten und Wirtschaftlichkeit `kon-kosten` | Kostenarten; Abschreibung, Zins und Maschinenstundensatz; Kostenvergleich und Grenzstückzahl; Break-even und Gewinn; Rentabilität und Amortisation |
| | Fertigungsverfahren nach DIN 8580 `kon-din8580` | Hauptgruppen und Zusammenhalt; Gruppen; Prozessketten; Verfahren nach Stückzahl |
| | Grundsätze des fertigungsgerechten Gestaltens `kon-grundsaetze` | „Gerechtigkeiten“ und Grundregeln; wer legt Kosten fest; Toleranzen und Rauheit; Nachhaltigkeit |
| **Gießen** (orange) `kon-giessen` | Gießverfahren `kon-giessverfahren` | Form und Modell; Abläufe; Verfahren wählen; Gussfehler |
| | Modell, Schwindung und Gusstoleranzen `kon-modell` | Modell, Form und Kern; Modellmaß; Formschräge; Toleranz und Bearbeitungszugabe; Zeichnungskette |
| | Gießgerecht gestalten `kon-giessgerecht` | Wanddicken und Übergänge; Rippen, Radien und Knoten; Kreismethode und Speiser; Kerne und Hinterschneidungen; Teilung, Formschräge, Entformen |
| **Additive Fertigung und Pulvermetallurgie** (himmelblau) `kon-additiv` | Additive Verfahren `kon-additivverfahren` | Verfahren einordnen; Stärken und Grenzen; Schichten, Druckzeit und Toleranz |
| | 3D-druckgerecht gestalten `kon-druckgerecht` | Überhang, Brücke, Auskragung; Lage auf dem Druckbett; Löcher, Spalte, Gewinde |
| | Pulvermetallurgie `kon-pulver` | Kette vom Pulver zum Teil; Einsatz und Grenzen; Sintertemperatur |
| **Umformen** (smaragdgrün) `kon-umformen` | Umformverfahren `kon-umformverfahren` | Einteilung, kalt und warm; Walzen, Stauchen, Recken; weitere Verfahren; Umformgrad und Umformarbeit |
| | Biegeradius und Rückfederung `kon-biegen` | Biegefehler; kleinster Biegeradius; Rückfederung |
| | Zuschnitt und biegegerechtes Gestalten `kon-zuschnitt` | Gestreckte Länge; Mindestmaße (Loch, Stufe, Schenkel); Loch in der Biegezone; Teil beurteilen |
| | Tiefziehen `kon-tiefziehen` | Ziehfehler; günstige Formen und Sicken; Ronde und Ziehverhältnis |
| **Trennen** (rosé) `kon-trennen` | Trennverfahren `kon-trennverfahren` | Scherschneiden; Spanen und Schneidstoffe; Schleifen, Honen, Läppen; Trennen ohne Schneide |
| | Dreh- und schleifgerecht gestalten `kon-drehgerecht` | Welle und Aufspannung; Gewindegrundloch; Zentrierbohrung; Freistich |
| | Stanzgerecht gestalten `kon-stanzgerecht` | Kontur und Ecken; Abwicklung skizzieren; Teile im Streifen anordnen |
| **Fügen und Montage** (blau) `kon-fuegen` | Fügeverfahren `kon-fuegeverfahren` | Schweißen, Löten oder Kleben; Schweißverfahren; Löten und mechanisch Fügen |
| | Schweiß- und lötgerecht gestalten `kon-schweissgerecht` | Nähte anordnen; Nahtdicke und Kosten; Schweißverzug; Ausführungen vergleichen; Löten |
| | Montagegerecht gestalten `kon-montagegerecht` | Kosten und Bauweisen; leicht fügen; Poka Yoke |
| **Technisches Zeichnen** (indigo) `kon-zeichnen` | kommt noch | Toleranzen und Passungen (unsicher, ob sie drankommen; in keiner alten Prüfung; Tabellen würden gestellt) |

- Neunzehn Themen in sechs Gebieten. Beschichten und Stoffeigenschaften ändern stehen nur im Überblick nach DIN 8580.
  Themen und Gebiete ohne spielbare Stufe stehen blass mit „kommt noch“ an ihrem Platz.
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
Punkten, „Auf Papier gelöst, Antworten zeigen“, Folgefehler, Verlauf. Der Teil **Fertigungsgerechte Konstruktion** folgt den zwei alten Prüfungen
(gemittelt, die Musterprüfung zählt für die Breite). Zum Teil **Fertigungsverfahren** gibt es keine; er ist nach dem Umfang der Folien
geschätzt, und die App sagt das.

| Nr. | Klausuraufgabe | Teil | Punkte | Teile (Beispiele) | ab Schritt |
| --- | --- | --- | --- | --- | --- |
| 1 | Fertigungsverfahren einordnen | FV | 6 | Hauptgruppe und Zusammenhalt, Gruppen des Fügens, Prozesskette ordnen | 6 |
| 2 | Kosten und Wirtschaftlichkeit | FV | 10 | Maschinenstundensatz, Grenzstückzahl, Entscheidung mit Kapazität, Amortisation | 5b |
| 3 | Gießen: Verfahren und Modell | FV | 10 | Verfahren wählen und begründen, Ablauf ordnen, Zugaben am Modell | 7 |
| 4 | 3D-Druck und Pulvermetallurgie | FV | 6 | Verfahren zuordnen, Stückkosten erklären, Einsatz begründen | 12 |
| 5 | Umformen | FV | 8 | Walzart zuordnen, Umformgrad und Umformarbeit, Grund erklären | 8 |
| 6 | Trennen und Fügen: Verfahren | FV | 5 | Verfahren wählen, Schutzgas, Schneidspalt | 12 |
| 7 | Grundsätze und Nachhaltigkeit | FGK | 8 | „Gerechtigkeiten“ und Prinzipien nennen, Zielkonflikt, Toleranz wählen | 6 |
| 8 | Guss- und Druckteil gestalten | FGK | 5 | Formschräge mit Grund, Rohteil für eine Bohrung, Lage der Schichten | 9 |
| 9 | Blechteil: Zuschnitt, Stanzen, Biegen, Ziehen | FGK | 8 | gestreckte Länge, Abwicklung prüfen, anordnen, Loch in der Biegezone | 4 |
| 10 | Drehen und Schleifen | FGK | 8 | Freistich mit Grund und Form, Gewindegrundloch, Zentrierbohrung nachrechnen | 4 |
| 11 | Schweißen und Löten | FGK | 8 | zwei Ausführungen vergleichen, Verzug ordnen, Lage beim Löten | 4 |
| 12 | Montage | FGK | 8 | Kostenfaktoren, Fügezeit, Bauweise, Montagefehler und Abhilfe | 4 |

FV = Fertigungsverfahren, FGK = Fertigungsgerechte Konstruktion, je 45 Punkte. Nr. 10 und 12 wechseln zwischen vielen kleinen Teilen (wie die
Musterprüfung) und einer großen Aufgabe (wie die Altklausur). **Probeklausur:** zuerst nur der Teil FGK (45 Minuten, 45 Punkte), sobald Nr. 7 bis
12 da sind, danach die ganze (90 Minuten, zweimal 45). Bestanden ab 40 % als Schätzung wie bei den anderen Fächern. Der Taschenrechner ist erlaubt
(Nutzer, 28.12.2026). **Formeln:** Auf Klausurniveau stehen nur die in der Aufgabe, die auch der Musterprüfung beilagen (Teil 2 der Notizen, 1.3).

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
| `kon-zentrier-faktor` | Faktor 1,15 vor der Wurzel vergessen | 2,79 → 2,43 mm |
| `kon-zentrier-schnitt` | Faktor 2,5 beim Schnittanteil vergessen | 2,79 → 2,08 mm |
| `kon-zentrier-abrunden` | kleinere statt nächstgrößere Bohrung gewählt | 3,15 → 2,5 mm |
| `kon-naht-volumen` | Volumen aus $a \cdot L$ statt $a^2 L$: „gleich viel Schweißgut“ | 6000 gegen 12 000 mm³ → gleich |
| `kon-fuegezeit` | Fase am Stift und an der Bohrung vertauscht | 60 % → 70 % |
| `kon-umform-dehnung` | $\frac{\Delta h}{h_0}$ statt $\ln$ | −0,470 → −0,375 |
| `kon-umform-eta` | mit dem Wirkungsgrad malgenommen | 10,2 → 4,3 kJ |
| `kon-ronde-kehrwert` | $\frac{\pi}{4}$ statt $\frac{4}{\pi}$ unter der Wurzel | 120 → 94,2 mm |
| `kon-ronde-boden` | Boden des Napfs vergessen | 120 → 103,9 mm |
| `kon-zieh-kehrwert` | $\frac{d}{D}$ statt $\frac{D}{d}$ | 2,0 → 0,5 |
| `kon-sinter-celsius` | in °C statt Kelvin gerechnet | 745,5 → 813,8 °C |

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
| 0 | Plan und Entwurf (28.12.2026, am selben Tag nach den alten Prüfungen umgebaut) | fertig, wartet auf Freigabe |
| 1a | Fach mit allen Gebieten; „Montagegerecht gestalten“ mit Fügezeit, Bauweisen und Poka Yoke, Platte zum Anfassen | Extra hoch |
| 1b | „Dreh- und schleifgerecht gestalten“: Freistich, Gewindegrundloch, Zentrierbohrung nachrechnen | Extra hoch |
| 2a | „Zuschnitt und biegegerechtes Gestalten“ mit gestreckter Länge und Abwicklung | Extra hoch |
| 2b | „Stanzgerecht gestalten“ mit Anordnen im Streifen; „Biegeradius und Rückfederung“ | Hoch |
| 3 | „Schweiß- und lötgerecht gestalten“ mit Verzug in vier Zuständen (bei Bedarf geteilt) | Extra hoch |
| 4 | Klausurmodus, Teil 1: Klausur-Karte, Klausur-Überblick, Klausuraufgaben 9 bis 12 | Extra hoch |
| 5a | „Kosten und Wirtschaftlichkeit“, Teil 1: Kostenarten, Abschreibung, Zins, Maschinenstundensatz | Hoch |
| 5b | Kosten, Teil 2: Kostenvergleich mit Grenzstückzahl und Kapazität, Break-even, Gewinn, Rentabilität, Amortisation; Kostengeraden zum Anfassen; Klausuraufgabe 2 | Extra hoch |
| 6 | „Grundsätze“ mit Nachhaltigkeit und „Fertigungsverfahren nach DIN 8580“; Klausuraufgaben 1 und 7 | Hoch |
| 7 | „Gießverfahren“ und das Nötigste aus „Modell“ (Zugaben, Formschräge); Klausuraufgabe 3 | Hoch |
| 8 | „Umformverfahren“ mit Umformgrad und Umformarbeit; Klausuraufgabe 5 | Hoch |
| 9 | „Gießgerecht gestalten“ und „3D-druckgerecht gestalten“, erst als Bildpaare mit Regel und Grund; Klausuraufgabe 8; danach Probeklausur Teil FGK | Extra hoch |
| 10 | „Tiefziehen“ mit Ziehfehlern und Ronde | Hoch |
| 11 | Gießgerecht, Teil 2: Kreismethode, Gussknoten zum Anfassen, Bauteil aus Bausteinen; Rest von „Modell“ | Extra hoch |
| 12 | „Trennverfahren“, „Fügeverfahren“, „Additive Verfahren“, „Pulvermetallurgie“ (in zwei Sitzungen); Klausuraufgaben 4 und 6 | Hoch |
| 13 | Ganze Probeklausur (90 Minuten), Auswertung | Hoch |
| 14 | Prüfung aus mehreren Blickwinkeln, Ratefallen, Doku | Extra hoch |

**Was wann abgedeckt ist** (Punkte des Bauplans): nach Schritt 4 sind es 32 von 90, nach 5b 42, nach 6 56, nach 7 66, nach 8 74, nach 9 79.

**Wenn die Zeit nicht reicht:** Die Schritte 10 bis 12 kommen zuletzt, sie bringen zusammen etwa 11 Punkte. Zum Lernen vor der Klausur hat der
Nutzer seine Zusammenfassung.

**Neue Folien** (Trennen, Fügen, Beschichten, Rest Umformen, Kapitel 0): Der Teil „nur Lehrbuch“ in den Notizen wird dann abgeglichen; bei
Widerspruch gilt die Vorlesung. Umfang aus der Gliederung der Vorlesung, nicht aus dem Buch. Von Buch, Skript und Zusammenfassung kommt nichts
wörtlich ins Repo, auch keine Bilder oder Beispielzahlen (CLAUDE.md, Urheberrecht).

**Passungen:** ein kleines Thema (ein Schritt, „Hoch“) nach Schritt 9, nur wenn feststeht, dass sie drankommen; sonst nach den Klausuren. Abmaße
stehen in der Aufgabe; geübt wird das Rechnen (Höchst- und Mindestmaß, Spiel und Übermaß, Art der Passung).

**Erst nach den Klausuren:** Simulatoren K1 bis K6, Rechner W1 bis W8, Nachschlagewerk (mit M12), Wissensfragen auf 25 je Stufe,
„Räumliches Vorstellen“ für CAx 1.

## Danach (Ausblick, noch kein Plan)

Die App wächst mit dem Studium: Zu jedem Semester kommen dessen Module nach demselben Schema dazu (2. Semester: Mathematik 2,
Physik 2, Technische Mechanik 2, Konstruktion 2; Liste in STUDIENPLAN.md), jedes mit den Unterlagen des Nutzers. Die Startseite
ordnet die Fächer dann nach Semestern (gehört zu M14).

## Bekannte Risiken

- **Fünf Spuren, vier Wochen:** Jeder Schritt hier fehlt bei Mathe, Physik, Mechanik oder Werkstoffkunde. In Mechanik gibt es
  noch keinen Klausurmodus. Gegenmittel: zuerst nur Schritte 1 bis 4, dann neu entscheiden.
- **Quelle aus zweiter Hand:** Die neuen Notizen beruhen auf einer Zusammenfassung, nicht auf den Originalen. Gegenmittel: Rechnungen und
  Fachaussagen vor dem Einbau prüfen (Teil 2, Abschnitt 9), Skizzen als eigene Festlegung mit Regel und Grund kennzeichnen.
- **Bauplan:** Die alten Prüfungen stammen von anderen Dozenten, der Teil Fertigungsverfahren ist geschätzt. Beides steht so in der App.
- **Bauteil-Bilder:** Der Querschnitt aus Bausteinen ist das größte neue Stück. Gegenmittel: in Schritt 9 zuerst feste
  Bildpaare, in 11 mit vier Bausteinen beginnen (Wand, Rippe, Ecke, Auge), den Rest nachziehen.

## Offene Fragen an den Nutzer

1. **Inhaltsverzeichnis des Buchs** (blockiert den Umbau der Einteilung), danach **Freigabe** (blockiert Schritt 1a).
2. *Teils beantwortet (28.12.2026):* **Musterprüfung:** Teil Fertigungsverfahren mit Lösung ist da. Vom Teil Fertigungsgerechte Konstruktion fehlt das
   Original mit der Formelsammlung (blockiert nichts).
3. *Beantwortet (28.12.2026):* **Passungen:** unsicher, ob sie drankommen; wenn ja, werden Tabellen gestellt.
4. *Beantwortet (28.12.2026):* **Taschenrechner:** erlaubt.
5. *Beantwortet (28.12.2026):* **Lehrbuch:** „Fertigungstechnik“ (Springer Vieweg); statt des Buchs kam eine Zusammenfassung aus Skripten, alten Prüfungen
   und Buch.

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
