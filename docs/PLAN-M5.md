# Plan für Meilenstein 5: Werkstoffkunde

Status: **freigegeben** vom Nutzer am 15.11.2026 (Antworten unter „Offene Fragen an den Nutzer“). **Schritte 1a, 1b und
2a fertig** (16.11.2026), **2b-1 fertig** (17.11.2026), **2b-2 fertig** (22.11.2026), danach 2c-1 bis **3c fertig** (27.11.2026),
Schritt 4 geteilt, **4a-1 fertig** (27.11.2026), **4a-2a fertig** (28.11.2026), **4a-2b fertig** (29.11.2026), **4a-2c fertig** (30.11.2026), **4b-1 fertig**
(01.12.2026), **4b-2 fertig** (02.12.2026), **4c fertig** (04.12.2026), Schritt 5 geteilt, **5a-1 fertig** (05.12.2026), **5a-2 fertig** (07.12.2026; Stand je Schritt unter „Schritte“). Nächster Schritt: 5b (Bilder mit Bewegung: Freileitung und Becken). **Kapitel 8 und 9 gesichtet** (29.11.2026), Zuschnitt unter
„Zuschnitt der neuen Kapitel“, gebaut als Schritte 18 und 19. Seit 29.11.2026 mindestens 25 Wissensfragen je Thema und Stufe.
Grundlage: [WERKSTOFFKUNDE.md](WERKSTOFFKUNDE.md) (Kapitel 1 bis 7 geprüft am 15.11.2026, 8 und 9 am 29.11.2026). Feste Regeln für alle
Inhalte: [REGELN-WERKSTOFFKUNDE.md](REGELN-WERKSTOFFKUNDE.md). Vorbild sind Chemie ([PLAN-M4.md](PLAN-M4.md)) und der
Klausurmodus von Mathe ([PLAN-M13.md](PLAN-M13.md)).

Entwurf zum Ansehen und Anfassen (privat, nur für den Nutzer):
https://claude.ai/artifact/HhxtW1bg4A3ugZdZr5d6aR. Er zeigt die Seite des Fachs mit
Klausur-Karte, die Seite eines Themas, eine Frage mit Antippen im Bild, eine geführte Rechnung (Kerbschlag rückwärts),
das Zustandsdiagramm zum Anfassen (Temperatur und Legierung verschieben, Konode und Anteile wandern mit), eine Lernkarte,
den Klausur-Überblick und eine Klausuraufgabe. Die Seite ist nicht im Repo, weil sie nur ein Muster ist; die App baut
alles neu aus der Engine.

## Warum so

- Die Klausur (90 Minuten) liegt zwischen dem 25.01. und dem 12.02.2027, voraussichtlich spätestens am 05.02.2027; die
  Vorlesung behandelt alle 15 Kapitel vorher. Kapitel 1 bis 9 liegen vor (8 und 9 seit 26.11.2026), 10 bis 15 erscheinen
  bis kurz vor der Klausur. Deshalb: Kapitel 1 bis 7 jetzt bauen, jedes neue Kapitel sofort nach seinem Erscheinen sichten
  und zuschneiden; gebaut wird in der Reihenfolge des Plans (Entscheidung des Nutzers: Plan beibehalten), die neuen Kapitel
  also nach Schritt 17.
- Viel Wissen, wenige Rechnungen: Wissensfragen tragen das Fach, Rechnungen gibt es vor allem in Kapitel 2 (Kennwerte,
  Zugversuch, Härte, Kerbschlag), 3 (Diffusion), 5 (Hebelgesetz) und 6 (Hall-Petch); Kapitel 7 rechnet mit der
  Chemie-Engine.
- Das Aufgabenblatt zu Kapitel 2 nennt „Kerbschlag rückwärts“ ausdrücklich als Beispiel einer Prüfungsaufgabe: Rechnung
  mit Skizze, aus der man einen Wert selbst ablesen muss. So sind die Klausuraufgaben der App gebaut.
- Lernziel der Vorlesung ist die Kette **Gefüge → Eigenschaften → Anwendung** mit Schwerpunkt Stahl. Kapitel 8
  (Eisen-Kohlenstoff-Diagramm) baut direkt auf Kapitel 5 auf und kommt als Nächstes in der Vorlesung. Darum kommen die
  **Zustandsdiagramme früh**: ihre Engine ist das größte neue Stück und trägt später auch das Eisen-Kohlenstoff-Diagramm.
- Es liegen **keine Altklausuren** vor (Frage 2). Der Klausurmodus nutzt deshalb einen geschätzten Bauplan aus
  Lernzielen, Aufgabenblättern, Folienaufgaben und der Musteraufgabe; die App sagt überall, dass er geschätzt ist.

## Aufbau in der App

Wie Chemie: Fach → Gebiete → Themen → Unterthemen zum Ankreuzen → drei Stufen. In den Worten von M6 ist das Thema die
Tätigkeit und das Unterthema der Baustein. Das Fach „Werkstoffkunde“ (Farbe Cyan, schon auf der Startseite unter
„Demnächst“) bekommt oben die Klausur-Karte, darunter die Gebiete, „Themen mischen“, Lernkarten und unter „Demnächst“ die
Kapitel, die noch fehlen.

| Gebiet (Farbe) | Kapitel | Themen |
| --- | --- | --- |
| Werkstoffe und Eigenschaften (cyan) | 1, 2 Teil 1 | Werkstoffgruppen; Eigenschaften und Kennwerte; Zugversuch |
| Werkstoffprüfung (orange) | 2 Teil 2 | Härteprüfung; Kerbschlagbiegeversuch; Schwingfestigkeit; Zerstörungsfreie Prüfung |
| Aufbau der Metalle (violett) | 3 | Bindung und Kristallgitter; Gitterfehler und Diffusion |
| Erstarrung und Zustandsdiagramme (rosé) | 4, 5 | Erstarrung; Zustandsdiagramme lesen; Hebelgesetz und Gefüge |
| Ver- und Entfestigung (smaragdgrün) | 6 | Verfestigung; Glühen und Umformen |
| Stahl (blau) | 7 bis 9, später 10 und 11 | Stahlherstellung; Eisen-Kohlenstoff-Diagramm; Stahlgefüge; Glühverfahren für Stahl; Härten und Anlassen; ZTU-Schaubild und Härtbarkeit; kommt bald: Stähle bezeichnen und anwenden |
| Weitere Werkstoffe (himmelblau, kommt bald) | 12 bis 14 | Gusseisen, Nichteisenmetalle, Kunststoffe |

- 15 Themen für Kapitel 1 bis 7, dazu 5 für Kapitel 8 und 9 (29.11.2026). Gebiete und Themen ohne spielbare Stufe stehen
  blass mit „kommt bald“ da.
- Jede Themenseite zeigt, zu welchen Klausuraufgaben das Thema gehört (Klausur-Überblick).
- Ids: Gebiete `wk-werkstoffe`, `wk-pruefung`, `wk-aufbau`, `wk-zustand`, `wk-festigkeit`, `wk-stahl`, `wk-weitere`;
  Themen `wk-gruppen`, `wk-eigenschaften`, `wk-zugversuch`, `wk-haerte`, `wk-kerbschlag`, `wk-schwingfestigkeit`,
  `wk-zfp`, `wk-gitter`, `wk-gitterfehler`, `wk-erstarrung`, `wk-zustandsdiagramme`, `wk-hebelgesetz`, `wk-verfestigung`,
  `wk-gluehen`, `wk-stahlherstellung`, seit 29.11.2026 `wk-eisen-kohlenstoff`, `wk-stahlgefuege`, `wk-stahlgluehen`,
  `wk-haerten`, `wk-ztu` (Regeln für Ids wie in PLAN-M4, Teil B).

### Drei Stufen

| Stufe | Was das heißt |
| --- | --- |
| **Grundlagen** | Begriffe, Einteilungen, Merkmale in einem Schritt; im Bild etwas erkennen oder antippen; Rechnungen mit einer Formel, glatten Zahlen und vorgegebenen Einheiten. |
| **Vertiefung** | Begründen, zuordnen, ordnen, Ursache und Wirkung; Diagramme und Kurven ablesen; Rechnungen mit zwei bis drei Schritten, Einheiten umrechnen, Werte aus der Kennwerttabelle der App. |
| **Klausurniveau** | Form der Aufgabenblätter und der Musteraufgabe: rückwärts rechnen, Werte selbst aus einer Skizze ablesen, unbeschriftete Diagramme deuten, Werkstoff oder Prüfverfahren wählen und begründen, Rechnungen mit drei bis fünf Schritten, alle Fallen gemischt durch das ganze Thema. Das ist die Stufe „kaum noch schwerer“. |

Nach 8 von 10 richtig schlägt die App wie bisher die nächste Stufe vor. Die Stufen heißen überall mit Namen.

### Aufgabenarten

**Wissensfragen** wie in Chemie (alles schon gebaut): Einfachauswahl, „Wähle alle richtigen“, Zuordnen, Ordnen, Bild
wählen. Jede falsche Antwort ist ein typischer Denkfehler mit eigenem Text „Warum ist das falsch?“ (die Listen je Kapitel
in WERKSTOFFKUNDE.md). Vorlagen füllt die App aus ihren Tabellen (Metalle mit Gitter, Werkstoffe mit Gruppe und
Kennwerten, Prüfverfahren mit Eignung, Zweistoffsysteme, Erze). Wiederholung falsch beantworteter Fragen, „Frage melden“,
gezieltes Üben und Fortschritt wie in Chemie.

**Neu für Werkstoffkunde** (allgemein gebaut, auch für Physik und Mechanik nutzbar):
- **Im Bild antippen:** „Tippe auf die Stelle, an der die Einschnürung beginnt“, „Tippe auf das Feld, in dem Schmelze
  und α-Mischkristalle nebeneinander vorliegen“, „Tippe auf die Zone, in der das Eisen Kohlenstoff aufnimmt“. Große
  Flächen zum Tippen (mindestens 44 px), falsche Stellen sind typische Denkfehler mit Text. Kein Ziehen mit dem Finger.
- **Beschriften:** nummerierte Stellen in einem Bild bekommen ihre Namen (Zuordnen mit Bild): Felder und Linien eines
  Zustandsdiagramms, Teile der Zugprüfmaschine, Abschnitte des Hochofens, Glühkurve.
- **Skizzieren:** Wo die Klausur eine Skizze verlangt (Abkühlkurve, Gussblock, Blockguss), heißt es „Skizziere auf
  Papier, dann vergleiche“; danach „Welche Skizze stimmt?“ mit selbst gezeichneten Varianten, die typische Fehler zeigen.
- **Bild zum Anfassen:** Schieberegler für Temperatur und Legierung im Zustandsdiagramm, für die Kraft beim Härteeindruck,
  für die Mittelspannung im Schwingspiel; nach der Antwort und auf den Lernkarten.

**Rechnungen** (die App erzeugt und rechnet sie selbst, wie in Chemie): geführt mit Schritten, deren falsche Antworten
aus typischen Rechenfehlern kommen; frei mit Ziffernblock, auf Klausurniveau mit wählbarer Einheit. Richtig bis 1 %
neben dem genauen Wert, „Fast: prüfe deine Rundung“ bis 4 %, erkannte Fehler mit Namen (Einzelheiten in den Regeln, §6).
Jede Rechnung nennt die Werte, mit denen sie rechnet. Rechnungen mit Ablesen geben die abgelesenen Werte an oder prüfen
das Ablesen getrennt mit Toleranz.

### Beispiel einer Wissensfrage (Vertiefung, Kerbschlagbiegeversuch)

„Ein Baustahl bricht im Kerbschlagbiegeversuch mit glatter, glänzender Bruchfläche, der Schleppzeiger zeigt nur wenige
Joule. In welchem Bereich der Kerbschlag-Temperatur-Kurve lag die Prüftemperatur?“
- richtig: In der Tieflage.
- „In der Hochlage.“ → Warum falsch: Dort verformt sich die Probe stark, nimmt viel Energie auf und bricht rau und
  faserig.
- „Im Übergangsbereich, dort bricht der Stahl rein spröde.“ → Warum falsch: Im Übergangsbereich bricht die Probe
  gemischt, mit spröden und zähen Anteilen, und die Kerbschlagarbeit streut stark.
- „In keinem: Baustahl hat als kfz-Metall keinen Steilabfall.“ → Warum falsch: Baustahl ist krz, und gerade die
  krz-Metalle haben den Steilabfall.

### Beispiel einer geführten Rechnung (Klausurniveau, Kerbschlag rückwärts)

„Eine Charpy-V-Probe (Skizze mit 10 mm Breite, 10 mm Höhe und 2 mm tiefer Kerbe) hat die Kerbschlagzähigkeit
$KC = 50\ \text{J/cm}^2$. Das Pendel hat die Masse $m = 20\ \text{kg}$ und startet in $h_1 = 1{,}4\ \text{m}$ Höhe. Wie
hoch schwingt es nach dem Bruch? Rechne mit $g = 9{,}81\ \text{m/s}^2$.“

| Schritt | Richtig | Falsche Antworten (Fehler) |
| --- | --- | --- |
| 1. Querschnitt unter der Kerbe | $S = 10\ \text{mm} \cdot 8\ \text{mm} = 0{,}8\ \text{cm}^2$ | $1\ \text{cm}^2$ (voller Querschnitt); $0{,}2\ \text{cm}^2$ (Kerbtiefe statt Resthöhe); $8\ \text{cm}^2$ (mm² falsch umgerechnet) |
| 2. Kerbschlagarbeit | $K = KC \cdot S = 40\ \text{J}$ | $50\ \text{J}$ (mit dem vollen Querschnitt); $62{,}5\ \text{J}$ (geteilt statt mal); $4000\ \text{J}$ (mit mm² gerechnet) |
| 3. Höhenunterschied | $\Delta h = \frac{K}{m\,g} \approx 0{,}204\ \text{m}$ | $2\ \text{m}$ ($g$ vergessen); $4{,}91\ \text{m}$ (Bruch umgedreht) |
| 4. Endhöhe | $h_2 = h_1 - \Delta h \approx 1{,}20\ \text{m}$ | $1{,}60\ \text{m}$ ($\Delta h$ addiert); $0{,}204\ \text{m}$ ($\Delta h$ als Ergebnis) |

Danach die Probe auf Plausibilität ($0 \le h_2 < h_1$). Auf Klausurniveau wählst du einen der drei Wege der Musterlösung
(einsetzen und umstellen; erst allgemein umstellen; erst $\Delta h$, dann $h_2$), und die App fragt ihn Schritt für
Schritt ab; die Lernkarte zeigt alle drei. Die Zahlen der Musteraufgabe selbst schließen die Erzeuger aus (Regeln, §8).

## Themen im Einzelnen

Je Thema: Unterthemen, was in welcher Stufe neu dazukommt (G, V, K), Rechnungen und Bilder. Inhalte, Formeln, Fallen und
Denkfehler stehen ausführlich in WERKSTOFFKUNDE.md im Abschnitt des Kapitels. Mindestens **25 Wissensfragen je Thema und
Stufe** (Entscheidung des Nutzers, 29.11.2026; vorher 15). In Vertiefung und Klausurniveau ist mindestens die Hälfte echte
**Verständnisfragen** („Warum …?“, „Was passiert, wenn …?“, vergleichen, begründen; Vorrat: „Zusammenhänge für
Verständnisfragen“ je Kapitel in WERKSTOFFKUNDE.md, ab Kapitel 8), und jeder wichtige Punkt eines Kapitels kommt in
mindestens zwei Fragen aus verschiedenen Blickwinkeln vor. Neue Themen starten gleich mit 25 je Stufe, ihre Tests verlangen
25; die Themen von vor dem 29.11.2026 füllt Schritt 15 auf. Lernkarten je Thema mit Regel oder Formel, Merksatz, Beispiel aus
der Engine und typischen Fehlern.

**Werkstoffgruppen** (Kapitel 1). Unterthemen: Einteilungen; Leicht- und Schwermetalle; Einsatz und Werkstoffwahl;
Geschichte der Werkstoffe.
- G: Gruppe eines Werkstoffs im Baum, Bronze und Messing, Reihenfolge der Zeitalter. V: Baum beschriften, Einteilungen
  nicht vermischen, Anwendung einer Gruppe zuordnen, warum Eisen später kam (Rennofen, Hochofen). K: Werkstoffwahl für
  eigene, wechselnde Gegenstände (wichtigste Anforderung, ungeeigneter Werkstoff mit Grund), Einordnung mit Fallen
  (Hartmetall, Gusseisen, Titan).
- Rechnungen: Dichte aus Masse und Volumen → Leicht- oder Schwermetall (kg/m³, g/cm³, kg/dm³); Massen von Cu und Sn in
  Bronze aus dem Verhältnis.
- Bilder: Baum der Werkstoffgruppen zum Beschriften, Dichte-Skala mit der Grenze 5 g/cm³, Zeitstrahl in zwei Reihen
  (Werkstoff-Zeitalter und Epochen, damit die Überlappung sichtbar wird).

**Eigenschaften und Kennwerte** (Kapitel 2, Teil 1). Unterthemen: Gruppen von Eigenschaften; Dichte und Leichtbau;
Wärmeausdehnung; Elektrische Leitfähigkeit; Wärmeleitung.
- G: Eigenschaft ↔ Gruppe, Reihenfolgen ordnen (Dichte, Ausdehnung, Leitfähigkeit), Rechnungen in einem Schritt. V:
  Ursachen (Schwingung der Atome, freie Elektronen), Alltagsfälle (Gleise, Freileitung, Eiswürfel), neue Länge,
  Gewichtsersparnis in %, Wärmestrom durch eine Wand. K: Leiterwechsel in zwei Stufen (Querschnitt, dann Masse,
  Leichtbaupotenzial), Wiedemann-Franz, Werkstoff aus der Kennwerttabelle wählen.
- Rechnungen: Rechenschemata 1 bis 5 und 11 aus WERKSTOFFKUNDE.md, Kapitel 2 Teil 1.
- Bilder: Kennwert-Balken (spezifischer Widerstand logarithmisch), Stab vor und nach dem Erwärmen, Freileitung mit
  wachsendem Durchhang (Animation auf Knopfdruck), Becken mit Würfeln (schwimmt oder sinkt), Leiter, Wand.

**Zugversuch** (Kapitel 2, Teil 1). Unterthemen: Maschine und Ablauf; Spannung, Dehnung und Hooke; Kennwerte aus der
Kurve; Proben und Schraubenklassen; Werkstoffklassen vergleichen.
- G: Teile der Maschine, Ablauf ordnen, $\sigma = F/S_0$, $\varepsilon = \Delta l/l_0$, Kennwerte im Bild antippen,
  Schraube x.y lesen. V: warum Spannung statt Kraft, Kennwerte aus Messwerten, $R_{p0,2}$ über die Parallele, bleibende
  aus gesamter Dehnung, Proportionalstab rund und flach, zwei Kurven vergleichen (fester, steifer, zäher, umformbarer).
  K: alle Kennwerte aus einer Messreihe, Schraubenklasse rückwärts, gleiche Last bei anderem Werkstoff, Nenn- und wahre
  Spannung.
- Rechnungen: Rechenschemata 6 bis 10 und 12 bis 14.
- Bilder: σ-ε-Kurve aus Kennwerten (mit und ohne ausgeprägte Streckgrenze, Kennwerte antippen, 0,2-%-Parallele,
  Rückfederungsgerade, Bereiche; für den steilen Anfang eine Lupe, weil die Hookesche Gerade maßstäblich fast senkrecht
  steht), zwei Kurven A und B, drei Werkstoffklassen, Kraft-Verlängerung für verschiedene Proben, Proben rund und flach,
  Zugprüfmaschine zum Beschriften, Spröd- und Verformungsbruch.

**Härteprüfung** (Kapitel 2, Teil 2). Unterthemen: Verfahren und Grenzen; Brinell; Vickers; Rockwell; Kurzzeichen und
Zugfestigkeit.
- G: Eindringkörper ↔ Verfahren, was gemessen wird, Kurzzeichen lesen. V: Verfahren für einen Werkstoff mit
  Ausschlussgrund, Brinell und Vickers rechnen, HRC aus der bleibenden Tiefe, Vorteile gegenüber dem Zugversuch,
  $R_m$ aus der Härte als Bereich. K: Kurzzeichen bilden, negatives HRC deuten, kp und N, Härteverlauf einer Randschicht.
- Rechnungen: Rechenschemata 1 bis 4 und 9 aus Kapitel 2 Teil 2.
- Bilder: Eindruck je Verfahren mit Schieberegler für die Kraft, Rockwell-Ablauf (Tiefe über der Zeit), Band $R_m$ über
  HB, Härteverlauf über dem Abstand zur Oberfläche.

**Kerbschlagbiegeversuch** (Kapitel 2, Teil 2). Unterthemen: Ablauf und Probe; Kerbschlagarbeit berechnen; Tieflage,
Übergang, Hochlage; krz und kfz; Einflüsse und Schadensfälle.
- G: Ablauf ordnen, Kerbe zeigt vom Hammer weg, Bereiche und Bruchflächen, $K = m\,g\,\Delta h$. V: $KC = K/S$ mit dem
  Restquerschnitt, Einflüsse von Temperatur, Kerbe und Geschwindigkeit, Kurven von krz und kfz deuten, Schadensfälle,
  Crashtest. K: **Kerbschlag rückwärts** wie die Musteraufgabe (Endhöhe, auch Querschnitt oder Masse gesucht, Werte aus
  der Skizze, Plausibilität), Kurven zweier Stähle vergleichen.
- Bilder: Probe mit markiertem Restquerschnitt, Pendel mit $h_1$ und $h_2$ (schwingt auf Knopfdruck),
  Kerbschlagarbeit über der Temperatur (krz mit Steilabfall, kfz waagrecht), Bruchdehnung über der Temperatur
  (ungekerbt langsam, gekerbt langsam, gekerbt schnell; getrennt vom vorigen Bild).

**Schwingfestigkeit** (Kapitel 2, Teil 2). Unterthemen: Schwingspiel und Kenngrößen; Beanspruchungsbereiche;
Wöhlerkurve; Dauerbruch.
- G: Kenngrößen im Bild, $\sigma_a$ und $\sigma_m$ aus Ober- und Unterspannung, Bruchfläche benennen. V: $R$ und Bereich,
  Wöhlerkurve ablesen (logarithmische Achse), Ablauf des Versuchs ordnen. K: Kenngrößen rückwärts, Bereich aus den
  Vorzeichen, Schadensfall deuten.
- Bilder: Schwingspiel mit allen Kenngrößen und Bereichsleiste (Schieberegler für die Mittelspannung), Wöhlerkurve mit
  drei Bereichen, Bruchfläche mit Anriss, Rastlinien und Restbruch.

**Zerstörungsfreie Prüfung** (Kapitel 2, Teil 2, weniger Gewicht). Unterthemen: Verfahren im Überblick;
Farbeindringprüfung; Ultraschall; Röntgen und CT; Prüfplan.
- G: Verfahren ↔ was es findet, zerstörend oder zerstörungsfrei. V: Verfahren mit Ausschlussgrund (ferromagnetisch,
  leitend, nur offene Fehler), Farbeindringprüfung ordnen, Ultraschall-Anzeige deuten. K: Prüfplan für ein Bauteil (mehrere
  richtige Kombinationen, „Wähle alle richtigen“), Tiefe eines Fehlers aus den Laufzeiten, CT-Aufbau beschriften.
- Bilder: Ultraschall-Anzeige (Impuls-Echo und Durchschallung), CT-Aufbau, Kärtchen der Farbeindringprüfung.

**Bindung und Kristallgitter** (Kapitel 3). Unterthemen: Metallische Eigenschaften und Bindungsarten; Kristallin und
amorph; Kristallsysteme; krz, kfz und hdp; Gleitsysteme und Verformung.
- G: Bindungsart ↔ Merkmal und Energiebereich, Gitter eines Metalls, amorph oder kristallin, elastisch oder plastisch.
  V: Kristallsystem aus den Achsen, Atome je Zelle zählen, Gleitsysteme, Packungsdichte (Werte der Vorlesung),
  Stapelfolge, warum Metalle leiten. K: begründen (kfz und hdp gleich dicht, hdp trotzdem spröde), metallische Gläser,
  Kraft-Abstand-Kurve deuten. Packungsdichte, Koordinationszahl und Dichte aus der Gitterkonstante rechnen erst nach der
  Antwort auf Frage 4.
- Bilder: Kraft-Abstand-Kurve (Tangente im Gleichgewichtsabstand, Maximum), Elementarzellen zum Drehen (Punkte oder
  Kugeln), Gleitebenen mit Richtungspfeilen, Stapelfolge als farbige Lagen.

**Gitterfehler und Diffusion** (Kapitel 3). Unterthemen: Gitterfehler nach Dimension; Mischkristalle; Korngrenzen,
Ausscheidungen und Dispersion; Diffusion; Versetzungen.
- G: Fehler ↔ Dimension, Fehler im Bild antippen, Substitution oder Einlagerung. V: Wirkungen der Korngrenzen,
  Mechanismen der Diffusion, Fick 1 rechnen, Schubfestigkeit abschätzen, Aufkohlen. K: Diffusionstiefe vorwärts und nach
  der Zeit, Cu-Ni-Kurven deuten, Ausscheidung oder Dispersion, kohärent bis inkohärent.
- Bilder: zweidimensionales Gitter mit eingebautem Fehler, Versetzung wandert wie eine Teppichfalte (Animation),
  Konzentrationsprofil zu drei Zeiten, Härteverlauf nach dem Aufkohlen, drei Phasengrenzen.

**Erstarrung** (Kapitel 4). Unterthemen: Phasenregel und Zustandsbild eines Stoffs; Haltepunkte und Abkühlkurven;
Keimbildung und Unterkühlung; Gussgefüge; Kornformen.
- G: Phasenregel an Feld, Linie und Tripelpunkt, Haltepunkt, Erstarren gibt Wärme ab, viele Keime → feines Korn. V:
  Erwärmungskurve, homogene und heterogene Keimbildung, Impfkeime, kritischer Radius, Zonen des Gussblocks, p-T-Diagramm
  ablesen. K: Gefüge eines Bauteils mit dicken und dünnen Wänden in Metall- und Sandform begründen (Kette von der
  Wärmeleitung der Form bis zu den Eigenschaften), Abkühlkurve skizzieren und wählen, Zinkblumen.
- Bilder: Abkühlkurve mit Unterkühlungsnase, Erwärmungskurve, p-T-Diagramm eines eigenen Stoffs, Energie über dem
  Keimradius, Gussblock-Querschnitt, Bauteil mit Korngröße je Bereich, Raster aus Kornformen und Korngrößen.

**Zustandsdiagramme lesen** (Kapitel 5). Unterthemen: Begriffe und Gültigkeit; Diagrammtypen; Felder und Linien; Zustand
und Konode; Abkühlkurven; Peritektikum und intermetallische Phasen.
- G: Begriffe (Phase, Liquidus, Solidus, Solvus), Diagrammtyp erkennen, Feld bei Legierung und Temperatur ablesen,
  Kurznamen wie CuNi25 lesen. V: Felder und Linien beschriften, Konode und Zusammensetzungen ablesen, Abkühlkurve aus dem
  Diagramm, Phasenregel, Mischkristall oder Kristallgemisch. K: unbeschriftetes Diagramm deuten (Mischbarkeit,
  eutektische Zusammensetzung, Erstarrungsweg mit Ausscheidung an der Solvus), Diagramm aus Abkühlkurven, Erstarrungsintervall,
  Massenanteil einer intermetallischen Phase aus Molmassen.
- Bilder: Zweistoffdiagramm in allen Typen aus Eckdaten (fiktive Systeme A–B und vereinfachte echte), Konode mit
  Schiebereglern für Temperatur und Legierung, Konstruktion aus Abkühlkurven, Fe-Pb als Schichtbild, Kugelraster für
  Mischkristall und Kristallgemisch.

**Hebelgesetz und Gefüge** (Kapitel 5). Unterthemen: Hebelgesetz; Phasenanteile unter der eutektischen Temperatur;
Gefügeanteile; Massen der Phasen; Erstarrungsweg beschreiben.
- G: Hebelarme ablesen, Anteil aus gegebenen Zusammensetzungen. V: Verhältnis und Anteil, Probe über die Massenbilanz,
  Anteile von α und β, Grenzfälle auf einer Linie. K: Gefügeanteile von Primärkristallen und Eutektikum (Hauptfalle:
  Phase und Gefüge verwechselt), Massen in kg, Gewichts- und Atomprozent, Erstarrungsweg in Worten mit Anteilen.
- Bilder: Hebelansicht mit Konode und Anteilsbalken, Abkühlkurve neben dem Diagramm mit Gefügekreisen an Knick und
  Haltepunkt, $R_m$ über der Zusammensetzung.

**Verfestigung** (Kapitel 6). Unterthemen: Gemeinsames Prinzip; Kaltverfestigung; Mischkristallhärtung; Ausscheidungs-
und Dispersionshärtung; Feinkornhärtung; Umwandlungshärtung.
- G: Mechanismus ↔ Hindernis, Verfestigung heißt fester und weniger dehnbar, „kalt“ heißt unter der
  Rekristallisationstemperatur. V: Ausscheidungshärtung in vier Schritten ordnen und begründen, Hall-Petch, Teppichbilder,
  Zustände von Aluminium ordnen. K: Eignet sich eine Legierung zum Ausscheidungshärten (Diagramm wählen, Zusammensetzung,
  Temperatur zum Lösungsglühen), Hall-Petch rückwärts und aus zwei Messpunkten, Mechanismus für hohe Temperatur,
  Feinkorn als einziger Mechanismus mit besserer Duktilität.
- Bilder: Hall-Petch-Gerade, Versetzungsstau an der Korngrenze, Orowan in drei Bildern (Animation), Gefüge vor und nach
  dem Auslagern, Diagramm-Ausschnitt mit Löslichkeitslinie neben dem Temperatur-Zeit-Bild der Ausscheidungshärtung.

**Glühen und Umformen** (Kapitel 6). Unterthemen: Ablauf einer Glühung; Erholung und Spannungsarmglühen;
Rekristallisation; Kalt- und Warmumformung; Diffusionsglühen.
- G: Glühverfahren ↔ Zweck, Rand und Kern. V: Rekristallisationstemperatur in Kelvin, kalt oder warm umgeformt,
  Härtereihe, Glühkurve beschriften. K: Verfahren für eine Anforderung wählen (Kalt- oder Warmwalzen), Blei und Zinn bei
  Raumtemperatur „warm“, Korngröße nach starker Verformung, Ursachen von Eigenspannungen.
- Bilder: Glühkurve mit Rand und Kern, Glühverfahren als Temperaturtreppe, Gefüge verformt → erholt → rekristallisiert
  (Animation), Körner im Walzspalt.

**Stahlherstellung** (Kapitel 7). Unterthemen: Erze und Aufbereitung; Hochofen; Direktreduktion; Frischen;
Sekundärmetallurgie; Gießen.
- G: Schritt → Anlage → Eingang → Ausgang, Begriffe (Möller, Koks, Gangart, Schlacke, Gichtgas). V: Prozesskette
  ergänzen, Hochofen beschriften, Zonen ordnen, Ablauf im Konverter, vier Maßnahmen in der Pfanne, beruhigt oder
  unberuhigt. K: Rechnungen über die Chemie-Engine (Eisenanteil eines Erzes, Erzbedarf mit Gangart, CO und CO₂ je Tonne
  Eisen, Normkubikmeter, was wird reduziert), „Warum braucht die Anlage mehr als die Mindestmenge?“, steigender und
  fallender Blockguss.
- Bilder: Prozesskette mit zwei Wegen, Hochofen mit Zonen und Temperaturen, Schachtofen daneben, Konverter in vier
  Bildern, Pfanne, Block beruhigt und unberuhigt, Strangguss mit flüssigem Kern.

### Zuschnitt der neuen Kapitel (ab 29.11.2026)

Je neues Kapitel ein kurzer Zuschnitt nach der Sichtung (Inhalte in WERKSTOFFKUNDE.md im Abschnitt des Kapitels, dort auch
die **Zusammenhänge für Verständnisfragen**, aus denen ab Vertiefung mindestens die Hälfte der Wissensfragen entsteht). Alle
neuen Themen starten mit 25 Wissensfragen je Stufe. Gebaut wird in der Reihenfolge des Plans (Schritte 18 und 19 unter
„Schritte“). „wie bisher“ heißt: vorhandene Bild- oder Aufgabenart mit neuen Daten; **neu** heißt: neue Art, die vor dem Bau
dem Nutzer zur Freigabe gezeigt wird (offene Frage 7).

**Eisen-Kohlenstoff-Diagramm** (`wk-eisen-kohlenstoff`, Kapitel 8, Gebiet Stahl). Wissens- und Ablesethema; das Skript
rechnet nichts. Unterthemen: Allotropie des Eisens (Modifikationen, Gitter, Curie-Temperatur, Abkühlkurve des reinen Eisens);
Löslichkeit von Kohlenstoff (α, γ, δ und warum); Stahl und Gusseisen (Grenze 2,06 %, Ende bei 6,67 %, Fe-Fe₃C); metastabil
und stabil; Punkte, Linien und Felder (Phasen- und Gefügenamen, drei Waagrechten); Peritektikum.
- G: Modifikation ↔ Gitter ↔ Temperaturbereich, Allotropie erklären, Stahl oder Gusseisen nach dem C-Gehalt, warum das
  Diagramm bei 6,67 % endet, wie der Kohlenstoff im metastabilen und stabilen System vorliegt, Feld und Peritektikum im
  beschrifteten Bild antippen. V: Abkühlkurve des reinen Eisens beschriften (Haltepunkt ↔ Gitterwechsel), Löslichkeit
  ordnen und begründen, Grenze 2,06 % begründen, C-Gehalt von Fe₃C aus Molmassen, Stahlecke beschriften (Felder, Linien GS, ES, PSK, PQ), Phasen- und
  Gefügename eines Felds, drei Waagrechten mit Reaktion, Temperatur und C-Gehalt zuordnen, metastabil und stabil
  vergleichen. K: ganzes Diagramm unbeschriftet deuten (Art jeder Waagrechten, Peritektikum mit Reaktion S + δ → γ),
  Gewichts- und Atomprozent bei Fe₃C, Gießfehler peritektischer Stähle und Volumensprung
  bei 911 °C begründen (Ergänzungen).
- Rechnungen: Schema 10 (Fe₃C aus Molmassen, ab V), Gewichts- und Atomprozent über `prozent.ts` (K); Ableseschemata 1 bis 3,
  12 und 13.
- Bilder: Fe-Fe₃C-Diagramm als ganzes Diagramm, Stahlecke (bis etwa 2,2 % C, wahlweise ohne δ-Gebiet wie die Fallbeispiele)
  und Lupe auf das δ-Gebiet (Engine **neu**, Aussehen wie die Zustandsdiagramme bisher); Felder umschaltbar zwischen Phasen-
  und Gefügenamen (**neu**); Abkühlkurve des reinen Eisens (wie bisher) mit Gitterwürfel je Abschnitt (**neu**); Leiste der
  Modifikationen über der Temperatur (**neu**); metastabile und stabile Linien übereinander (**neu**); krz und kfz mit Lücke
  für das C-Atom (**neu**, Ergänzung; auf der Elementarzelle aus Schritt 9 aufbauen); Antippen und Beschriften (wie bisher).

**Stahlgefüge** (`wk-stahlgefuege`, Kapitel 8, Gebiet Stahl). Unterthemen: Perlit (Phasengemisch, eutektoider Zerfall,
Lamellen, Abkühlgeschwindigkeit); unter-, eu- und übereutektoid (Schliffbilder, Korngrenzenzementit); Umwandlungsweg und
Abkühlkurve (mit dem Schema der Stahlgefüge); Gefüge- und Phasenanteile (ab V, Ergänzung nach Kapitel 5); Eigenschaften
(ab V, teils Ergänzung, mehr mit Kapitel 10 und 11).
- G: Perlit ist ein Gefüge aus Ferrit und Zementit, keine Phase; Stahl nach dem C-Gehalt unter-, eu- oder übereutektoid;
  Gefüge bei Raumtemperatur je Gruppe; Gefügebild wählen; fein oder grob nach der Abkühlung. V: Umwandlungsweg ordnen
  (Felder nacheinander mit abgelesenen Temperaturen), Abkühlkurve mit Knicken und Haltepunkt bei 723 °C, Schema der
  Stahlgefüge beschriften (Anreicherung und Verarmung des Austenits), Gefügeanteile beider Seiten und Phasenanteile mit dem
  Hebel, Schliffbild ↔ C-Gehalt. K: Weg eines Stahls im unbeschrifteten Diagramm mit Temperaturen (wie das Aufgabenblatt mit
  1,8 % C, und eigene C-Gehalte), Abkühlkurve „auf Papier skizzieren, dann wählen“, C-Gehalt rückwärts aus dem Perlitanteil
  (auch beide Lösungen, wenn die Seite offen ist), Phase oder Gefüge (Hauptfalle), Hebel über 723 °C, Weg durch das
  Peritektikum in der Lupe.
- Rechnungen: Schemata 6 bis 9 und 11 (Gefügeanteile, Phasenanteile, rückwärts, Hebel über 723 °C; ab V als Ergänzung nach
  Kapitel 5, die Aufgabe sagt, ob mit 0,02 % C im Ferrit oder vereinfacht ohne gerechnet wird); Umwandlungsweg nach Schema 4
  und 5 in Sätzen wie „Erstarrungsweg“ in Kapitel 5.
- Bilder: Abkühlkurve neben der Stahlecke mit Gefügekreisen (wie bisher, auf der neuen Engine); Gefügekreise mit
  Korngrenzenzementit als Netz (**neu**) und Perlit in Lamellen (wie bisher, wie das Eutektikum); Perlit fein und grob mit
  Regler „Abkühlgeschwindigkeit“ (**neu**, Bewegung nur auf Knopfdruck); Gefüge- und Phasenanteile über dem C-Gehalt
  (**neu**, „Gefügeschaubild“); Hebel mit Ende bei 6,67 % (wie bisher); Flussbild der Stahlgefüge zum Beschriften in eigener
  Anordnung (**neu**); Gefügebild als Antwort (wie bisher).
- **Was die Diagramm-Engine neu können muss** (`wk/phaseDiagram.ts` und Nachbarn): mehrere Dreiphasen-Waagrechten in einem
  System (peritektisch 1493 °C, eutektisch 1147 °C, eutektoid 723 °C) statt eines Typs je System; Umwandlungen im Festen
  (Linien GS, ES, PQ, GP, Felder mit δ, γ, α, Fe₃C) und die eutektoide Waagrechte als neue Art (Haltepunkt im Festen, Perlit
  wie ein Eutektikum aus dem Festen); Haltepunkte des reinen Stoffs bei Gitterwechseln (1392 und 911 °C); rechter Rand als
  Verbindung (Fe₃C bei 6,67 %); Ausschnitte (Stahlecke, Lupe); Felder mit Phasen- und Gefügenamen, Gefüge in Stufen
  (voreutektoider Ferrit, dann Perlit; Ledeburit I → II); ein zweites Liniensystem zum Zeigen (stabil). Tests wie bisher
  (Felder lückenlos, Linien treffen sich in den Punkten der Tabelle in WERKSTOFFKUNDE.md, Gefügeanteile unter 723 °C gleich
  dem Hebel darüber).
- Klausuraufgabe 12 „Eisen-Kohlenstoff-Diagramm“ (Tabelle unter „Klausurmodus“).

**Kapitel 9 (Wärmebehandlung)** bekommt drei Themen statt eines: Es ist mit 47 Folien so groß wie Kapitel 5, und das
ZTU-Schaubild braucht wie das Zustandsdiagramm eine eigene Engine mit vielen Ableseaufgaben. Voraussetzung ist das
Fe-C-Bild aus Kapitel 8. Abgrenzung: „Glühen und Umformen“ (Kapitel 6) behält das Allgemeine für alle Metalle (Glühkurve
mit Rand und Kern, Erholung, Rekristallisation mit $T_R \approx 0{,}4\,T_S$, Kalt- und Warmumformung, Diffusionsglühen als
Vorgang); die neuen Themen fragen nur, was Stahl eigen ist. Keine Frage doppelt; Denkfehler aus Kapitel 6 werden über ihre
Ids mitbenutzt. „Verfahren ↔ Zweck“ fragt in Kapitel 9 nur mit mindestens einem Verfahren, das nur Stahl betrifft (Weich-,
Normal-, Grobkornglühen), oder nach der Lage im Fe-C-Diagramm; Spannungsarm-, Rekristallisations- und Diffusionsglühen allein
bleiben bei Kapitel 6. „Verfestigung“ (Kapitel 6) nennt nur das Prinzip der Umwandlungshärtung, Martensit im Einzelnen gehört zu
„Härten und Anlassen“. Begriffe nach den Regeln §4: „Härten (niedrig angelassen)“ und „Vergüten (hoch angelassen)“.

**Glühverfahren für Stahl** (`wk-stahlgluehen`, Kapitel 9 Teil 1). Unterthemen: Gleichgewicht und Ungleichgewicht;
Verfahren und Zweck (Spannungsarm-, Rekristallisations-, Weich-, Normal-, Grobkorn-, Diffusionsglühen); Temperaturen im
Fe-C-Diagramm; Gefüge vorher und nachher; Folgen in Fertigung und Schweißen.
- G: Glühen ↔ Gleichgewicht, Härten ↔ Ungleichgewicht; was eine Wärmebehandlung ändern kann (der E-Modul nicht); Verfahren
  ↔ Zweck; Band im beschrifteten Fe-C-Ausschnitt antippen. V: Bänder beschriften (wie das Aufgabenblatt), Verfahren nach
  der Temperatur ordnen, Gefügebild vorher und nachher wählen, Begründungen (warum Kugeln beim Weichglühen, warum knapp
  darüber und kurz beim Normalglühen, warum nach Grobkorn- und Diffusionsglühen normalglühen), Verfahren aus einem
  Temperatur-Zeit-Verlauf erkennen. K: Normalglüh- bzw. Austenitisiertemperatur zu einem C-Gehalt im Fe-C-Ausschnitt
  (Ergänzung 30 bis 50 K über GS bzw. SK), Fertigungsfolge planen und begründen, Wärmeeinflusszone einer Schweißnaht
  deuten, unbeschrifteten Ausschnitt deuten.
- Rechnungen: Schemata 2, 3, 4 (nur Glühverläufe) und 13 aus Kapitel 9 (Ablesen am Fe-C-Bild aus Kapitel 8); Anteil der
  Ableseaufgaben etwa 0,4.
- Bilder: Fe-C-Ausschnitt mit Glühbändern zum Antippen und Beschriften (**neu**, auf dem Fe-C-Bild aus Kapitel 8);
  Temperatur-Zeit-Verläufe der Verfahren mit A1 und A3 (**neu**, einmal bauen zusammen mit der Glühkurve aus Schritt 13);
  Gefügekreise lamellar und kugelig, fein und grob (wie bisher); zeilig und gleichmäßig (**neu**, Muster);
  Wärmeeinflusszone (**neu**).

**Härten und Anlassen** (`wk-haerten`, Kapitel 9 Teil 2 ohne ZTU). Unterthemen: Martensit und Umwandlungshärtung;
Abkühlgeschwindigkeit und Gefüge; Ablauf und Abschreckmittel; Anlassen, Härten und Vergüten; Randschichthärten
(Einsatz-, Induktions-, Laserhärten).
- G: Gitter von Ferrit, Austenit und Martensit, Löslichkeit von Kohlenstoff, Schritte des Härtens ordnen, Abschreckmittel
  ordnen, Randschichtverfahren ↔ Merkmal, Anlassfarben ordnen. V: Martensitbildung als Kette (warum schnell, warum erst
  austenitisieren), Gefüge nach der Abkühlgeschwindigkeit ordnen, Anlasstemperatur ↔ Eigenschaften, σ-ε-Kurven gehärtet,
  vergütet und normalgeglüht zuordnen, Härten oder Vergüten für ein Bauteil, Einsatzhärten nur bei C-armem Stahl,
  Selbstabschreckung beim Laser. K: Verfahren für Bauteile wählen und begründen, Fehler suchen (zu wenig C, zu langsam
  abgekühlt, nicht angelassen, unter GSK austenitisiert), Abkühlgeschwindigkeit aus einem Temperatur-Zeit-Verlauf,
  Anlasstemperatur aus dem Anlassschaubild, Aufkohlungsdauer (Ergänzung mit Kapitel 3).
- Rechnungen: Schemata 4 (nur Härten und Vergüten), 5, 10, 12 und 14; Anteil etwa 0,25 (wie `WK_CALC_SHARE`). Die
  Abkühlgeschwindigkeit wird nur eingeordnet, wenn die Aufgabe die Grenzen ihres erfundenen Stahls nennt.
- Bilder: Temperatur-Zeit-Verläufe Härten und Vergüten (**neu**, wie oben); Gitter mit Kohlenstoff in der Lücke, Martensit
  gestreckt (**neu**, mit den Elementarzellen aus Schritt 9 und dem Bild aus Kapitel 8); Anlassschaubild mit zwei Achsen
  (**neu**); σ-ε-Kurven (wie bisher, σ-ε-Kurve aus Schritt 4a-1); Härteverlauf von Rand zu Kern (**neu**, einmal bauen auch
  für Kapitel 2 und 3); Skizzen der Randschichtverfahren (**neu**); Leisten für Abschreckmittel und Anlassfarben (**neu**,
  einfach); Martensitnadeln im Gefügekreis (**neu**, Muster).

**ZTU-Schaubild und Härtbarkeit** (`wk-ztu`, Kapitel 9 Teil 2). Unterthemen: ZTU-Schaubild lesen; Gefüge und Härte aus
der Abkühlkurve; Legierung und kritische Abkühlgeschwindigkeit (Begriff Ergänzung, ab V); Stirnabschreckversuch;
Querschnitt und Abschreckmittel.
- G: Achsen (logarithmische Zeit), Felder A, F, P, B, M und $M_s$ antippen, Kurve von oben lesen, Ablauf des
  Stirnabschreckversuchs ordnen, Begriffe Härtbarkeit, Aufhärtung, Einhärtung. V: Gefüge und Härte entlang einer Kurve,
  Kurve antippen (nur Martensit, kein Martensit), Stirnabschreckkurve ablesen und zwei Stähle vergleichen (Aufhärtung vom
  C-Gehalt, Einhärtung von den Legierungselementen), Rand und Kern. K: unbeschriftetes Schaubild deuten, rückwärts (Kurve
  zu Härte oder Gefüge), „Warum so weich?“ wie das Aufgabenblatt, legierter gegen unlegierten Stahl, Durchmesser,
  Abschreckmittel und ZTU zusammen.
- Rechnungen: Schemata 6 bis 9 und 11; Anteil der Ableseaufgaben etwa 0,5 (wie „Zustandsdiagramme lesen“).
- Bilder: ZTU-Schaubild aus einem Modell erfundener Stähle (Engine **neu**: Felder über logarithmischer Zeit, Kurven mit
  fester Abkühlgeschwindigkeit, Anteile, die sich zu 100 % ergänzen, Härte aus den Anteilen; Antippen und Beschriften wie
  bisher); Stirnabschreckkurven (**neu**, Bauart wie der Härteverlauf, nur 20 bis 70 HRC); Stirnabschreckprobe als Skizze
  (**neu**, einfach); $t_{8/5}$ über dem Durchmesser (**neu**, nur K, kann entfallen).
- Nur erfundene Stähle („Stahl A“, „Stahl B“ mit C-Gehalt und legiert oder unlegiert); keine echten ZTU- oder
  Stirnabschreckdaten und keine Werte der Folien oder des Aufgabenblatts.
- Klausuraufgabe 13 „Wärmebehandlung“ (Tabelle unter „Klausurmodus“).

## Bilder

Wie bei Brilliant und wie in M7: Die Engine rechnet jedes Bild aus den Daten der Aufgabe, gezeichnet ohne
Zusatzbibliothek, hell und dunkel, am Handy lesbar (höchstens etwa ein Drittel der Bildschirmhöhe). Tests prüfen, dass
Bild und Aufgabe zusammenpassen. Animationen nur auf Knopfdruck und ohne bei „Bewegung reduzieren“. Bilder der Folien
werden nie nachgezeichnet.

Neue Zeichen-Bausteine (in der Reihenfolge der Schritte): Zweistoffdiagramm mit Feldern, Linien, Konode und
Schiebereglern; Kurven auf der Grundlage von `FunctionGraph` (σ-ε, Abkühlkurve, Kerbschlag über der Temperatur,
Wöhlerkurve mit logarithmischer Achse, Hall-Petch, Glühkurve); Skizzen mit Maßen (Proben, Pendel, Stab, Leiter, Wand,
Eindrücke); Elementarzellen zum Drehen (auf der Grundlage der räumlichen Ansicht aus M7); Gitter in der Ebene mit
Fehlern; Gefüge aus Körnern (Voronoi, fein und grob, gestreckt und gleichachsig); Flussbilder (Prozesskette, Hochofen,
Konverter, Pfanne).

## Klausurmodus

Wie bei Chemie und Mathe (PLAN-M13, „Grundprinzip“): Aufgabe wie auf dem Klausurblatt mit Teilen und Punkten, der
Rechenweg als Fragen zum Auswählen oder Eintippen, Schritte, die man selbst schreibt oder skizziert, erst nach „Auf Papier
gelöst, Antworten zeigen“, bis zur Abgabe keine Rückmeldung, Bewertung mit Folgefehlern, „Punkte nach dem Schema der
App, Teilpunkte geschätzt“, falsch gelöste Teile in die Wiederholung.

**Klausur-Karte** oben auf der Seite des Fachs: „Wiederholen“, „Probeklausur“, „Klausur-Überblick“ (wie bei Chemie und
Mathe).

**Klausur-Überblick:** je Klausuraufgabe eine Zeile mit geschätzten Punkten, „wie sicher“ (letzte drei Versuche),
„Klausuraufgabe üben“ und „Themen üben“. Oben der Hinweis „Bauplan geschätzt: Es liegen keine Altklausuren vor“. Fehlende
Kapitel stehen grau mit „kommt noch“ da.

| Nr. | Klausuraufgabe | Kapitel | Punkte (geschätzt) | Teile (Beispiele) | ab Schritt |
| --- | --- | --- | --- | --- | --- |
| 1 | Werkstoffe einordnen und wählen | 1, 2 | 6 | Gruppe im Baum, Anforderung, ungeeigneter Werkstoff, Leichtbau | 5 |
| 2 | Kennwerte rechnen | 2 | 8 | Wärmeausdehnung, Leiterwechsel oder Wärmestrom | 5 |
| 3 | Zugversuch | 2 | 10 | Kennwerte aus Messwerten, Kurve deuten, Schraubenklasse | 4 |
| 4 | Härteprüfung | 2 | 6 | Verfahren wählen, Härte rechnen, $R_m$ abschätzen | 6 |
| 5 | Kerbschlagbiegeversuch | 2 | 8 | rückwärts mit Skizze, Bereich und Bruchfläche deuten | 7 |
| 6 | Schwingfestigkeit und Prüfplan | 2 | 6 | Kenngrößen und Bereich, Wöhlerkurve, Prüfplan | 8 |
| 7 | Aufbau der Metalle | 3 | 8 | Gitter und Gleitsysteme, Gitterfehler, Diffusion rechnen | 10 |
| 8 | Erstarrung und Gussgefüge | 4 | 6 | Gefüge begründen, Abkühlkurve, Keimbildung | 11 |
| 9 | Zustandsdiagramm | 5 | 12 | unbeschriftet: Typ, Felder, Abkühlkurve, Hebelgesetz, Gefügeanteile | 3 |
| 10 | Ver- und Entfestigung | 6 | 10 | Ausscheidungshärtung, Hall-Petch, Glühen | 13 |
| 11 | Stahlherstellung | 7 | 8 | Prozesskette, Hochofen beschriften, Pfanne, Blockguss | 14 |
| 12 | Eisen-Kohlenstoff-Diagramm | 8 | 12 | Kurzfragen (Allotropie mit Gittern, Stahl gegen Gusseisen, metastabil gegen stabil); Weg eines Stahls im unbeschrifteten Diagramm mit Feldern und abgelesenen Temperaturen; Abkühlkurve skizzieren, dann wählen; Gefüge bei Raumtemperatur als Bild, „Ist Perlit eine Phase?“; Gefügeanteile mit dem Hebel (Ergänzung) oder Peritektikum mit Reaktion | 18 |
| 13 | Wärmebehandlung | 9 | 10 | Glühbänder im Fe-C-Ausschnitt beschriften; Zweck zweier Verfahren, eines mit Folgebehandlung; ZTU: Gefüge und Härte einer Kurve, dann „Warum so hart bzw. weich?“ mit Folgefehlern; wechselnd Härten oder Vergüten wählen, zwei Stirnabschreckkurven deuten oder Randschichtverfahren wählen | 19 |
| 14 bis 17 | kommt noch: Stähle bezeichnen, Stähle anwenden, Gusseisen und Nichteisenmetalle, Kunststoffe | 10 bis 14 | offen | nach dem Skript | mit dem Kapitel |

Mit den Aufgaben 12 und 13 sind schon 110 Punkte geschätzt, obwohl 14 bis 17 noch fehlen. Die Punkte werden beim Bau der
ganzen Probeklausur (90 Minuten, 100 Punkte) neu verteilt; bis dahin zeigt der Klausur-Überblick die Schätzung je Aufgabe.

**Probeklausur:** Deckblatt wie in der echten Klausur, Uhr rückwärts („Ohne Zeitdruck“ wählbar), Stand bleibt beim
Neuladen, Hauptmenü ausgeblendet, Auswertung mit Punkten je Aufgabe, „Das solltest du üben“, Verlauf (alles wie bei
Chemie und Mathe).
- Zuerst die **Probeklausur „Kapitel 1 bis 7“** (45 Minuten, genau 50 Punkte aus sechs Klausuraufgaben, z. B.
  12 + 10 + 8 + 8 + 6 + 6, das Zustandsdiagramm immer dabei; Schritt 16). Die ganze Probeklausur (90 Minuten,
  100 Punkte) kommt, wenn Kapitel 8 bis 14 da sind.
- Hilfsmittel laut Nutzer (15.11.2026, Frage 3): Taschenrechner und Formelsammlung sind erlaubt (die App rechnet mit
  Kommazahlen wie Chemie; Formeln, die in einer Formelsammlung stehen, muss die App also nicht abfragen). Punkte und
  Bestehensgrenze bleiben unbekannt: 100 Punkte für die ganze Klausur, bestanden ab 40 Punkten (wie die Schätzung bei
  Chemie und Mathe; die Auswertung nennt das als Schätzung).

## Abwechslung

Wie in Chemie (PLAN-M4, „Abwechslung“): Wissensfragen mindestens 25 je Thema und Stufe (seit 29.11.2026, mit mindestens der
Hälfte Verständnisfragen ab Vertiefung, siehe „Themen im Einzelnen“), keine doppelt, bevor alle dran
waren, derselbe Fakt nicht innerhalb von zehn Aufgaben, bei jedem Wiederkommen eine neue Fassung. Rechnungen mit den
Kennzahlen aus M2b (unter 200 Aufgaben einer Stufe mindestens 100 Formen, keine öfter als 3 von 100). Abwechslung
entsteht aus Werkstoff (Kennwerttabelle), Diagrammtyp und Lage der Legierung (links, rechts, in der Randlöslichkeit,
genau eutektisch), gefragter Größe (Verhältnis, Anteil, Masse, Zusammensetzung), Richtung (vorwärts oder rückwärts) und
Einheiten (mm und m, kp und N, °C und K, µm und mm). Wo der Vorrat klein ist (z. B. wenige Prüfverfahren), darf ein
Schritt mit Begründung hier im Plan abweichen.

## Schritte

Jeder Schritt lässt sich einzeln ausprobieren; danach Tests, Prüfung im Browser (Handy und Laptop, hell und dunkel), eine
inhaltliche Prüfung der neuen Fragen und Rechnungen (fachlich richtig, eindeutig, falsche Antworten wirklich falsch,
eigene Worte), Pull Request. Größere Schritte werden bei Bedarf geteilt (a, b).

0. **Plan, Regeln, Entwurf** (dieser Schritt, 15.11.2026): PLAN-M5.md, REGELN-WERKSTOFFKUNDE.md, Entwurf, ROADMAP.
1. **Fach und Werkstoffgruppen**, geteilt (16.11.2026, weil der erste Versuch am Nutzungslimit abbrach):
   - **1a (fertig, 16.11.2026):** Fach mit allen sieben Gebieten (spielbar nur „Werkstoffe und Eigenschaften“, die
     übrigen unter „Demnächst“, kommende Themen blass mit „kommt bald“), „Themen mischen“, Engine `src/engine/wk/` auf
     der allgemeinen Engine für Fragen und Rechnungen (`engine/quiz/`, seit M10 allgemein; nichts musste aus `chem/`
     verschoben werden), Kennwerttabelle mit Dichte und Schmelztemperatur, Thema „Werkstoffgruppen“ mit vier
     Unterthemen in drei Stufen (48 Wissensfragen, 32 Denkfehler, Rechnungen „Dichte: Leicht- oder Schwermetall?“ und
     „Bronze aus dem Massenverhältnis“ ab Vertiefung, weil sie Ergänzung sind; 13 Rechenfehler), gezieltes Üben,
     sechs Lernkarten, Bilder der Gebiete, Notizen `.claude/rules/werkstoffkunde.md`, Verweis in CLAUDE.md.
   - **1b (fertig, 16.11.2026):** Bilder „Baum der Werkstoffgruppen“, „Dichte-Skala mit der Grenze 5 g/cm³“ und
     „Zeitstrahl in zwei Reihen“ (ohne Jahreszahlen) im Ergebnis von 21 Wissensfragen und aller Dichte-Rechnungen (dort mit
     der Dichte der Aufgabe als Marke) und auf drei Lernkarten, mit Tests „Bild passt zur Aufgabe“; Kennwerttabelle mit dem
     Periodensystem von PubChem abgeglichen. Unter der Frage steht noch kein Bild: Jedes der drei Bilder verriete dort die
     Antwort (docs/ENTSCHEIDUNGEN.md); Bilder als Teil der Frage kommen mit „Im Bild antippen“ und „Beschriften“ in Schritt 2.
2. **Zustandsdiagramme lesen**, geteilt (16.11.2026, damit jeder Teil sicher in eine Sitzung passt):
   - **2a (fertig, 16.11.2026):** Engine für Zweistoffsysteme `wk/phaseDiagram.ts`: fünf Typen aus Eckdaten (unmischbar,
     Linse, eutektisch fest unmischbar, eutektisch mit Randlöslichkeit, peritektisch), Felder, Linien, besondere Punkte,
     Konode und Hebel, Gefügeanteile unter $T_E$, Knicke und Haltepunkte der Abkühlkurve, mit den Tests aus „Teil B“;
     14 Systeme: vereinfacht echt Fe-Pb, Cu-Ni, Bi-Cd, Ag-Cu (Eckwerte mit Quelle) und je zwei erfundene je Typ. Bild
     „Zustandsdiagramm“ (beschriftet oder leer, mit Punkt und Konode) und zum Anfassen (Schieberegler für Legierung und
     Temperatur, Feld, Konode und Anteile wandern mit; Umschalter zwischen den fünf Typen). Lernkarten-Ordner
     „Zustandsdiagramme lesen“ mit drei Karten (Felder und Linien, Zustand ablesen und Konode, Typen); der Ordner steht schon
     unter den Lernkarten, das Thema selbst noch auf „kommt bald“.
   - **2b-1 (fertig, 17.11.2026):** Thema spielbar in drei Stufen mit sechs Unterthemen (Begriffe und Gültigkeit,
     Diagrammtypen, Felder und Linien, Zustand und Konode, Abkühlkurven, Peritektikum und intermetallische Phasen).
     Ableseaufgaben aus der Engine (`wk/generators/zustand.ts`, jede zweite neue Aufgabe): Kurzname, Typ eines
     unbeschrifteten Diagramms (Vertiefung mit Merkmal), Feld bei Legierung und Temperatur (Grundlagen beschriftet über die
     Achsen, Vertiefung unbeschriftet mit Punkt), Beginn und Ende der Erstarrung, Linie benennen, Konode, Abkühlkurve in
     Worten, auf Klausurniveau „Deuten“ (Typ, Feld, Konode oder Abkühlkurve); nur erfundene Systeme (15, je Typ drei). 25
     Wissensfragen, 37 Denkfehler, 29 Ablesefehler, drei neue Lernkarten (Begriffe, Abkühlkurve, Peritektikum), gezieltes
     Üben, Bild im Ergebnis (beschriftet mit Punkt und Konode).
   - **2b-2 (fertig, 22.11.2026, lokal ohne GitHub):** 45 Wissensfragen (15 je Stufe; neu: Nutzen der Diagramme, Fe-Pb
     flüssig, Wozu die Konode, Al₂Cu als intermetallische Phase, eutektische Schmelze, untereutektisch; Diagramm aus
     Abkühlkurven, Typ aus Abkühlkurven, Erstarrungsweg untereutektisch, Eutektikum Al + Al₂Cu, Ausscheidung von Al₂Cu,
     Al- und Cu-Block, Mischkristalle beim Erstarren; Erstarrungsweg im Randfeld mit Ausscheidung, übereutektisch,
     Primärkristalle bei Bi-Cd, ΔT am eutektischen Punkt, Abkühlkurven deuten, Atom- und Gewichtsprozent von Al₂Cu aus den
     Molmassen der Chemie, Waagrechte als Solidus), 11 neue Denkfehler (48). Auf Klausurniveau die Ableseaufgabe
     `intervall` im unbeschrifteten Diagramm: erst „An welcher Linie ist sie ganz erstarrt?“ (Namen von Linien als
     Antworten), dann $\Delta T = T_\text{Liq} - T_\text{Sol}$ in K; sechs neue Ablesefehler (35). Getrennte Fragen nach
     Beginn und Ende als Temperatur gingen nicht: Ihre falschen Antworten lagen fast nie einen Strich auseinander
     (docs/ENTSCHEIDUNGEN.md). Lernkarte „Erstarrungsweg und Erstarrungsintervall“ (`wk-zd-erstarrung`).
   - Schritt 2c geteilt (22.11.2026, damit jeder Teil sicher in eine Sitzung passt; docs/ENTSCHEIDUNGEN.md):
   - **2c-1 (fertig, 22.11.2026, lokal ohne GitHub):** Frageart „Im Bild antippen“ allgemein (`Choice.spot`: Antworten sind
     nummerierte Stellen im Bild des Schritts; `src/ui/guided/SpotTap.tsx` mit Flächen bzw. Streifen zum Antippen, Nummern
     und Farben für falsch und richtig; dieselben Antworten als Knöpfe darunter), auch für Physik und Mechanik nutzbar.
     Bild „Abkühlkurve neben dem Diagramm“ (`wk-ak:…`, Konstruktionsansicht: Diagramm mit der Senkrechten, Kurve auf
     derselben Temperaturachse, gestrichelte Verbindungen zu den Knicken und Haltepunkten; Engine `wk/coolingCurve.ts`) im
     Ergebnis der Abkühlkurven-Aufgaben und auf der Lernkarte. Zwei Ableseaufgaben: „Feld antippen“ (Grundlagen mit farbigen
     Linien, Vertiefung ohne Namen; nummerierte Felder) und „Abschnitt der Abkühlkurve antippen“ (Vertiefung beschriftet,
     Klausurniveau ohne Namen). Zwei neue Ablesefehler (37).
   - **2c-2 (fertig, 22.11.2026, lokal ohne GitHub):** Frageart „Beschriften“ allgemein (Zuordnen mit nummerierten Stellen im
     Bild, `MatchRow.spot`; `src/ui/guided/SpotLabels.tsx`: oben das Bild, darunter die gewählte Nummer mit den Namen zum
     Antippen, dann alle Nummern und „Prüfen“; eine Nummer wählt man im Bild oder in der Liste), auch für Physik und Mechanik
     nutzbar. Zustandsdiagramm mit nummerierten Linien (`linien`, Nummern auf der Linie, `lineMarks`). Ableseaufgaben:
     „Felder beschriften“ und „Linien beschriften“ (Vertiefung; Linien nur bei Randlöslichkeit und Peritektikum), beides
     nacheinander im selben Diagramm (Klausurniveau, Schema 12), „Abkühlkurve beschriften“ (Vertiefung beschriftet, Klausurniveau ohne Namen mit mindestens vier
     Abschnitten). Die eutektische und die peritektische Waagrechte dürfen auch „Soliduslinie“ heißen (Regeln §4, mit
     Hinweis auf den eigenen Namen, `MatchRow.alsoRight`). Ein neuer Ablesefehler (38).
3. **Hebelgesetz und Gefüge**, geteilt (22.11.2026, damit jeder Teil sicher in eine Sitzung passt; docs/ENTSCHEIDUNGEN.md):
   - **3a-1 (fertig, 22.11.2026, lokal ohne GitHub):** Thema `wk-hebelgesetz` spielbar in drei Stufen mit vier Unterthemen
     (Hebelgesetz, Phasenanteile unter der eutektischen Temperatur, Gefügeanteile, Massen der Phasen; „Erstarrungsweg
     beschreiben“ kommt mit 3a-2). Rechnungen `wk/generators/hebel.ts` (zwei von drei neuen Aufgaben): Grundlagen Hebelarm $a$
     oder $b$ und Anteil, Anteil allein; Vertiefung Verhältnis der Massen und Anteil, Anteile von α und β, Gefügeanteile ohne
     Löslichkeit im Festen (Primärkristalle, dann ihr Anteil oder der des Eutektikums); Klausurniveau Gefügeanteile auch mit
     Randlöslichkeit (Primärkristalle, beide Anteile), α und β mit der Grenze von β in % A, Anteil und Masse in kg, beide Enden
     der Konode im unbeschrifteten Diagramm ablesen und dann rechnen. Zusammensetzungen aus der Diagramm-Engine, auf ganze
     Prozent gerundet wie abgelesen und in der Aufgabe genannt. Bild „Hebel“ (`wk-hebel:…`): Konode als Hebel mit Drehpunkt
     $c_0$, Armen $a$ und $b$, im Ergebnis mit Anteilsbalken und gestrichelten Linien über Kreuz. 18 Wissensfragen (sechs je
     Stufe), 19 Denkfehler, 13 Rechenfehler, drei Lernkarten (Hebelgesetz, Anteile von α und β, Gefügeanteile), gezieltes Üben.
     Abweichung vom Plan: Gefügeanteile schon in der Vertiefung, dort nur ohne Löslichkeit im Festen (Hebel bis zur Achse); die
     Hauptfalle „Phase statt Gefüge“ steht dort schon als falsche Antwort.
   - **3a-2 (fertig, 25.11.2026, lokal ohne GitHub; begonnen am 22.11.):** 45 Wissensfragen (15 je Stufe, auch Zuordnen und Ordnen), 36 Denkfehler.
     Unterthema „Erstarrungsweg beschreiben“ (`weg`, alle Stufen) mit der Rechnung `weg` (`wk/generators/hebelWeg.ts`): Sätze Schritt für
     Schritt auf der Senkrechten der Legierung (welche Kristalle zuerst, wohin die Restschmelze wandert, Gefüge direkt unter $T_E$ mit
     Anteilen auf ganze Prozent, danach Ausscheidung oder nichts); Vertiefung nur fest unlöslich im beschrifteten Diagramm, Klausurniveau
     auch mit Randlöslichkeit im unbeschrifteten Diagramm und jede dritte Aufgabe im Randfeld (kein Eutektikum, Ausscheidung an der
     Solvus, Anteil der ausgeschiedenen Phase mit dem Hebel). Unter der Frage das Diagramm mit der Legierung als Punkt in der Schmelze,
     im Ergebnis die Abkühlkurve neben dem Diagramm. Neues Unterthema „Gewichts- und Atomprozent“ (`prozent`, ab Vertiefung) mit der
     Rechnung `prozent` (`wk/generators/prozent.ts`): Gew.-% in At.-% über die Stoffmenge in 100 g (Vertiefung in zwei Schritten),
     auf Klausurniveau auch At.-% in Gew.-% über die Masse in 100 mol und intermetallische Phasen aus der Formel; Molmassen aus der
     Chemie, nur Paare mit mindestens 8 % Unterschied. 17 neue Rechenfehler (30), zwei Lernkarten („Erstarrungsweg mit Anteilen
     beschreiben“, „Gewichts- und Atomprozent“). Abweichung vom Plan: Gewichts- und Atomprozent als eigenes Unterthema statt unter
     „Massen der Phasen“ (docs/ENTSCHEIDUNGEN.md).
   - Schritt 3b geteilt (25.11.2026, damit jeder Teil sicher in eine Sitzung passt; docs/ENTSCHEIDUNGEN.md):
   - **3b-1 (fertig, 25.11.2026, lokal ohne GitHub):** Engine `wk/structure.ts` (Gefüge aus der Diagramm-Engine: Schichten je Korn
     von innen nach außen, Eutektikum mit Streifen im Verhältnis seiner Zusammensetzung, Ausscheidungen als Punkte; Körner im Kreis als
     Voronoi um feste Keime, die Flächen haben genau die Anteile). Bild „Gefüge“ `wk-gf:…` und Gefügekreise unter der Abkühlkurve
     (`wk-ak:…,gefuege`: je Abschnitt ein Kreis, Nummern an der Kurve, Liste „Gefüge“), im Ergebnis des Erstarrungswegs. Aufgabe
     „Welches Gefügebild passt?“ (`gefuegebild`, Unterthema `gefuege`, V eine Frage fest unlöslich, K zwei Fragen auch mit
     Randlöslichkeit und im Randfeld, unbeschriftet); falsche Bilder aus neun typischen Fehlern, zwei neue Rechenfehler (32). Lernkarte
     „Gefüge im Bild lesen“ mit Erstarrung eines Eutektikums und eines Peritektikums.
   - **3b-2 (fertig, 26.11.2026, lokal ohne GitHub):** Engine `wk/strength.ts` ($R_m$ schematisch aus den Feldern am unteren Rand:
     Mischkristall steigt mit dem gelösten Anteil, bei der Linse Maximum dazwischen; zwei feste Phasen auf einer Geraden, das Eutektikum
     darüber), Bild „Festigkeit unter dem Diagramm“ `wk-rm:…` (Diagramm oben, darunter auf derselben Achse die Kurve, Bänder der Felder,
     Gerade gestrichelt) und klein als Antwort (`nur`). Neues Unterthema „Festigkeit über der Zusammensetzung“ (alle Stufen): neun
     Wissensfragen (drei je Stufe, Bilder im Ergebnis, auf Klausurniveau vom Verlauf zum Diagramm), Aufgabe „Welcher Verlauf passt?“ (V
     beschriftet, K unbeschriftet und dazu „etwas mehr B“ an einer markierten Legierung), zwölf Denkfehler, acht Rechenfehler, Lernkarte
     „Festigkeit über der Zusammensetzung“. Zustandsdiagramm mit Zusatz `s<c>` (Senkrechte einer Legierung).
   - **3c (fertig, 27.11.2026, lokal ohne GitHub):** Klausur-Karte oben auf der Seite des Fachs („Wiederholen“ über die fälligen Fragen
     aller Themen wie Chemie, „Probeklausur“ kommt bald, „Klausur-Überblick“), Klausur-Überblick mit dem geschätzten Bauplan („Bauplan
     geschätzt: Es liegen keine Altklausuren vor“, Aufgaben 1 bis 17, 12 bis 17 mit „Punkte offen“, je Aufgabe „Themen üben“ = Mischung der
     passenden Themen auf Klausurniveau) und Klausuraufgabe 9 „Zustandsdiagramm“ (12 Punkte, `wk/exam/task9.ts`): unbeschriftetes Diagramm
     eines erfundenen Systems mit nummerierten Feldern auf dem Blatt; a) Typ und Merkmal (2), b) Phasen in zwei nummerierten Feldern (2),
     c) Abkühlkurve der Legierung $c_0$ (2), d) Phasen in einem markierten Punkt (eigene Legierung $c_1$ bei $T$), beide Enden der Konode
     und ein Anteil mit dem Hebelgesetz, mit den eigenen Enden weitergerechnet (4), e) für $c_0$ Primärkristalle und ihr Anteil (nur, wenn
     sie das Eutektikum trifft) oder Ende der Erstarrung und Erstarrungsintervall (2). Nach der Abgabe das beschriftete Diagramm mit Punkt und Konode und die Abkühlkurve mit den
     Gefügekreisen. Abweichung vom Plan: ohne Linse und unmischbaren Typ (docs/ENTSCHEIDUNGEN.md).
4. **Zugversuch**, geteilt (27.11.2026, damit jeder Teil sicher in eine Sitzung passt; docs/ENTSCHEIDUNGEN.md):
   - **4a-1 (fertig, 27.11.2026, lokal ohne GitHub):** Engine `wk/tensile.ts` (σ-ε-Kurve aus erfundenen, typischen Kennwerten
     von vier Gruppen: unlegierter Baustahl mit ausgeprägter Streckgrenze, Vergütungsstahl, Aluminium- und Titanlegierung ohne;
     Gesamtdehnung = bleibende Dehnung + σ/E nach Regeln §8, Maximum bei $A_g + R_m/E$, Bruch bei $A + \sigma_\text{Bruch}/E$;
     E-Moduln 210, 70 und 110 GPa neu in der Kennwerttabelle). Bild „σ-ε-Kurve“ `wk-zv:…` mit Lupe für den steilen Anfang (Kasten
     unter der Kurve, gestrichelter Streifen an der σ-Achse), Kennwerte mit Namen oder nummeriert zum Antippen, vier Bereiche
     nummeriert, 0,2-%-Parallele, Rückfederungsgeraden. Thema `wk-zugversuch` spielbar in drei Stufen mit den Unterthemen
     „Spannung, Dehnung und Hooke“ und „Kennwerte aus der Kurve“: Rechnungen nach Schema 6 (G: $\sigma = F/S_0$, $\varepsilon$,
     $\sigma = E\varepsilon$; V: Rundprobe, Dehnung und Verlängerung aus $E$; K: gilt Hooke?, größte Kraft ohne bleibende
     Verformung, kleinster Durchmesser, Verlängerung in mm bei Längen in m; Dehnung an der Grenze nur mit ausgeprägter Streckgrenze, weil bei $R_{p0,2}$ schon 0,2 % bleiben) und Antippen in der Kurve (G Kennwert nach Namen, V
     nach Bedeutung oder Bereich, K $R_{p0,2}$ ohne Parallele bzw. Stelle und Bereich). 18 Wissensfragen (sechs je Stufe), 28
     Denkfehler, 28 Fehler (18 Rechen-, 10 Ablesefehler), drei Lernkarten, gezieltes Üben, Klausur-Überblick: Aufgabe 3 mit
     „Themen üben“. Abweichung: Abwechslung mindestens 24 Formen unter 200 (nur zwei Aufgabenarten; mehr mit 4a-2 und 4b).
   - Schritt 4a-2 geteilt (28.11.2026, damit jeder Teil sicher in eine Sitzung passt; docs/ENTSCHEIDUNGEN.md):
   - **4a-2a (fertig, 28.11.2026, lokal ohne GitHub):** Rechenart „Kennwerte aus Messwerten“ (`zv-messwerte`,
     `generators/zugMesswerte.ts`, Unterthema „Kennwerte aus Kurve und Messwerten“, ab Vertiefung): Rundprobe mit $L_0 = 5\,d_0$,
     Messwerte aus erfundenen, typischen Kennwerten (Kräfte auf drei Ziffern, $L_u$ und $d_u$ auf Zehntelmillimeter, gerechnet mit den
     gezeigten Werten). Vertiefung `festigkeit` ($S_0$, dann $R_{eH}$ bzw. $R_{p0,2}$ oder $R_m$), `bruch` ($A$ und $Z$), `bleibend`
     ($\sigma/E$, dann $\varepsilon_\text{bl} = \varepsilon_\text{ges} - \sigma/E$, Schema 13); Klausurniveau `messreihe` ($S_0$,
     Streckgrenze, $R_m$, Streckgrenzenverhältnis, $A$ und/oder $Z$), `dehngrenze` (Beginn der Parallelen bei $0{,}002 \cdot L_0$, dann
     $R_{p0,2}$, $R_m$, Verhältnis), `rueckfederung` (vorwärts mit bleibender Verlängerung in mm bei Längen in m), `umformen` (rückwärts:
     auf welche Gesamtdehnung ziehen, Verlängerung unter Last). 15 neue Rechenfehler (43 im Thema), neun Wissensfragen (drei je Stufe,
     jetzt neun je Stufe), neun Denkfehler (37), zwei Lernkarten („Kennwerte aus Messwerten“, „Bleibende Dehnung und Rückfederung“).
     Abwechslung gemessen 33, 47 und 60 Formen unter 200 (Grundlagen noch ohne Messwerte).
   - **4a-2b (fertig, 29.11.2026, lokal ohne GitHub):** Rechenart „Kennwerte aus der Kurve ablesen“ (`zv-ablesen`,
     `generators/zugAblesen.ts`, Unterthema „Kennwerte aus Kurve und Messwerten“, alle Stufen). Bild-Zusätze „raster“ (jede beschriftete
     Teilung halbiert: große Kurve z. B. 1 % und 25 N/mm², höchstens 22 Linien je Achse), „anfang“ (Anfang der Kurve über das ganze Bild
     statt in der Lupe, Striche alle 50, 100 oder 200 N/mm²), „werte“ (Liste der Kennwerte; mit Raster nur damit) und „e-<ε₀>“ (Punkt der
     Hookeschen Geraden mit Ablesehilfen); mit Raster und Namen gestrichelte Ablesehilfen zur σ-Achse. Richtig ist der Wert der Kurve, jede
     falsche Antwort liegt mindestens einen Rasterschritt von ihr und den anderen (Regeln §6). Grundlagen `rm` (mit Namen), `streckgrenze`
     (großer Anfang mit Namen, Parallele eingezeichnet), `dehnung` ($A$ oder $A_g$ mit Rückfederungsgeraden); Vertiefung dasselbe ohne Namen
     ($A_g$ und $A$ ohne Rückfederungsgeraden, $R_{p0,2}$ mit Parallele) und `emodul` (Spannung bei $\varepsilon_0$ auf der Geraden, dann
     $E = \sigma/\varepsilon$ in GPa); Klausurniveau `kennwerte` (Streckgrenze ohne Parallele, $R_m$, $A$) und `emodul` mit Streckgrenze und
     Gesamtdehnung an der Streckgrenze ($0{,}2\,\% + R_{p0,2}/E$ bzw. $R_{eH}/E$). Vier neue Fehler (47 im Thema), neun Wissensfragen (drei je
     Stufe, jetzt zwölf je Stufe), vier Denkfehler (41), Lernkarte „Kennwerte aus der Kurve ablesen“ (`wk-zv-ablesen`). Abwechslung gemessen
     45, 61 und 58 Formen unter 200.
   - **4a-2c (fertig, 30.11.2026, lokal ohne GitHub):** Unterthema „Maschine und Ablauf“ (`maschine`, alle Stufen). Bild `wk-zpm`
     (`wk/machine.ts`, `ui/wk/MachineView.tsx`): eigene schematische Zugprüfmaschine von vorn mit zwölf Teilen (Lastrahmen, Fahrtraverse,
     Kraftmesszelle, Spannzeug, Probe, Extensometer, untere Traverse, Motor, Steuerung, Software, Handbedienung, Schutztür); Zusätze
     `n-<Teile>` (Nummern zum Beschriften und Antippen, von oben nach unten), `namen` (Liste darunter), `h-<Teil>` (hervorgehoben),
     `ablauf` („Abspielen“: Fahrtraverse fährt, Probe dehnt sich, schnürt nach dem Maximum ein und bricht, der Bildschirm zeichnet die
     σ-ε-Kurve eines Baustahls). Rechenart `zv-maschine` (`generators/zugMaschine.ts`): `beschriften` (G vier Teile mit einem leicht
     verwechselten Paar, V sechs mit zwei Paaren, K acht mit beiden Traversen, beiden Messgeräten und zwei der drei Teile zum Bedienen),
     `tippen` (G, V: „Tippe auf das Teil, das …“, der Partner ist immer dabei), `teil` (K: hervorgehobenes Teil benennen, dann seine
     Aufgabe). Den Ablauf ordnen Wissensfragen (113, 213, 313). Sieben neue Fehler `wk-zv-ma-…` (54 im Thema), 39 Wissensfragen
     (`bank/zug2.ts`, 113–125, 213–225, 313–325; jetzt 25 je Stufe, `MIN_PER_LEVEL` 25), 13 Denkfehler (54), Lernkarte
     `wk-zv-maschine`. Abwechslung gemessen 66, 89 und 78 Formen unter 200. Ergänzungen (ab Vertiefung, `ref: Ergänzung`): warum ein
     Extensometer statt des Wegs der Traverse, warum Schäden vorher prüfen, wovor die Schutztür schützt, warum die Einschnürung erst nach
     $R_m$ beginnt, warum $A_{10} < A_5$, festerer Stahl ist nicht steifer, Vermessen und Bruchstücke beim Auswerten.
   - Schritt 4b geteilt (01.12.2026, damit jeder Teil sicher in eine Sitzung passt; docs/ENTSCHEIDUNGEN.md):
   - **4b-1 (fertig, 01.12.2026, lokal ohne GitHub):** Unterthema „Proben und Schraubenklassen“ (`proben`, alle Stufen). Engine
     `wk/specimen.ts` (Proportionalstäbe, Festigkeitsklassen 4.6 bis 12.9, Kraft und Verlängerung einer Probe aus der σ-ε-Kurve bis zur
     Höchstkraft). Bild „Probe“ `wk-pr:…` (Rundprobe mit Gewindeköpfen bzw. Flachprobe mit Schulterköpfen, Messlänge zwischen zwei Marken,
     Querschnitt daneben, Maße mit Wert oder „?“) und Bild „Kraft und Verlängerung“ `wk-kv:…` (ein bis drei Proben aus demselben Werkstoff
     bis zur Höchstkraft, Knopf „Spannung und Dehnung“: die Kurven gleiten in 1,2 s auf eine σ-ε-Kurve). Rechenarten (je mit Gewicht 0,5):
     `zv-messlaenge` (Schema 8: G Rundprobe vorwärts und rückwärts; V Flachprobe und Rundprobe über $\sqrt{S_0}$; K Flachprobe mit
     $A_5$ bzw. $A_{10}$ aus $L_u$, Breite für eine gewünschte Messlänge), `zv-schraube` (Schema 9: G $R_m$ oder $R_e$ lesen; V Klasse aus
     $R_m$ und $R_e$, Streckgrenzenverhältnis; K größte Kraft ohne bleibende Verformung, schwächste ausreichende Klasse wählen),
     `zv-umrechnen` (Schema 12: G ein Maß anders, V beide, auch über Durchmesser; K zwei Rundproben als Proportionalstäbe, erst $L_0$ von
     B). 25 neue Fehler (`wk-zv-pr-…`, `wk-zv-sk-…`, `wk-zv-kv-…`; 79 im Thema), 18 Wissensfragen (`bank/zug3.ts`, 126–131, 226–231,
     326–331; jetzt 31 je Stufe), 15 Denkfehler (69), drei Lernkarten (`wk-zv-proben`, `wk-zv-schrauben`, `wk-zv-umrechnen`).
     Abwechslung des Themas gemessen in `zug.test.ts`, je Rechenart in `zugProben.test.ts`.
   - **4b-2 (fertig, 02.12.2026, lokal ohne GitHub):** Unterthema „Werkstoffe vergleichen“ (`vergleich`, alle Stufen). Engine
     `wk/compare.ts`: Fläche unter der Kurve (`toughness`, Arbeit je Volumen in J/cm³), Urteile `verdictOf` (fester: R_m mindestens 10 %
     höher und auch die Streckgrenze; steifer: größeres E, bei gleichem E „gleich steif“; besser umformbar: Bruchdehnung mindestens 20 %
     größer und Streckgrenzenverhältnis mindestens 0,03 kleiner; zäher: Fläche mindestens 20 % größer; sonst keine Frage), schematische
     Kurven von Keramik, Metall und Thermoplast in vier Fassungen, Bruchbild, Modell der wahren Spannung (bis R_m gleiches Volumen,
     σ_w = σ · (1 + ε); in der Einschnürung glatt bis σ_B/(1 − Z), Z je Gruppe so gewählt, dass σ_w steigt). Vier neue Bilder: „zwei
     Kurven“ `wk-vg` (Umschalter „Ganze Kurven“/„Anfang“, „Fläche zeigen“, Liste der Kennwerte), „drei Werkstoffklassen“ `wk-wkl`
     (schematisch, Nummern oder Namen), „Spröd- und Verformungsbruch“ `wk-bruch` (Probe von der Seite, Bruchfläche von oben),
     „Nenn- und wahre Spannung“ `wk-ws`. Rechenarten: `zv-vergleich` (Schema 10; G fester oder steifer, V drei der vier Fragen, K steifer,
     Streckgrenzenverhältnis aus der Liste, besser umformbar, zäher, jede zweite auch fester), `zv-klassen` (G Kurve zu einer Klasse, V zwei
     Klassen und eine Eigenschaft), `zv-gleiche-last` (Schema 14, K: Verlängerung des anderen Werkstoffs, auch bei anderer Länge, dann
     Durchmesser für gleiche Verlängerung; Spannungen höchstens 150 N/mm²), `zv-wahre` (K: in der Einschnürung σ, σ_w, Prozent; beim
     Bruch S_u, σ_w, Prozent). 31 neue Fehler (110 im Thema), 18 Wissensfragen (`bank/zug4.ts`, 132–137, 232–237, 332–337; jetzt 37 je
     Stufe), 18 Denkfehler (87), fünf Lernkarten (`wk-zv-vergleich`, `wk-zv-klassen`, `wk-zv-bruch`, `wk-zv-wahre`, `wk-zv-gleiche-last`).
     Abwechslung des Themas jetzt 101, 115 und 122 Formen unter 200 (Kennzahl aus M2b erreicht).
   - **4c (fertig, 04.12.2026, lokal ohne GitHub):** Klausuraufgabe 3 „Zugversuch“ (10 Punkte) im Klausurmodus, `wk/exam/task3.ts`. Angabe:
     Rundprobe aus einer der vier Werkstoffgruppen mit $d_0$, $L_0$, gemessenen Kräften, $L_u$ und $d_u$. a) Festigkeit (4 Punkte):
     Querschnitt, Streckgrenze bzw. Dehngrenze, Zugfestigkeit, Streckgrenzenverhältnis; Spannungen mit dem eigenen Querschnitt und das
     Verhältnis mit den eigenen Spannungen zählen als Folgefehler. b) Verformung (2): Bruchdehnung, Brucheinschnürung. c) Kurve deuten
     (2): σ-ε-Kurve einer zweiten Probe mit Lupe und nummerierten Stellen auf dem Blatt; welche Nummer zur Streckgrenze gehört (ohne
     ausgeprägte Streckgrenze die Dehngrenze ohne eingezeichnete Parallele) und welche zu einer Bedeutung. d) Schraube (2): Streckgrenze
     aus der Klasse und größte Kraft (Folgefehler mit der eigenen Streckgrenze) oder die Klasse rückwärts aus $R_m$ und $R_e$. Alle
     Werte und Lösungswege aus den Schritten des Themas; Antworten erst nach „Auf Papier gelöst“. Im Klausur-Überblick ist Aufgabe 3
     jetzt spielbar, „Themen üben“ wählt die Unterthemen „Spannung, Dehnung und Hooke“, „Kennwerte aus Kurve und
     Messwerten“ sowie „Proben und Schraubenklassen“.
5. **Eigenschaften und Kennwerte**, geteilt (05.12.2026, Sitzung entschieden: das Thema ist so groß wie der Zugversuch):
   - **5a-1 (fertig, 05.12.2026, lokal ohne GitHub):** Kennwerttabelle vollständig: reine Metalle mit $\alpha$, $\rho_\text{el}$ (daraus
     $\kappa$) und $\lambda$ (CRC Handbook über die Datenseiten der Wikipedia, gegengeprüft in `materials.test.ts`), dazu neun weitere
     Werkstoffe mit typischem Wert und Spanne (PE-HD, PP, PA 6, PVC, Aluminiumoxid-Keramik, Fensterglas, Nadelholz, Edelstahl
     X5CrNi18-10, Invar). Thema „Eigenschaften und Kennwerte“ (`wk-eigenschaften`) spielbar in drei Stufen mit fünf Unterthemen (Gruppen
     von Eigenschaften, Dichte und Leichtbau, Wärmeausdehnung, Elektrische Leitfähigkeit, Wärmeleitfähigkeit): 75 Wissensfragen (25 je
     Stufe; Auswahl, „Wähle alle richtigen“, Zuordnen, Ordnen; Alltagsfälle und kleine Rechnungen in einem Schritt, alle Zahlen aus der
     Tabelle), 61 Denkfehler, neues Bild „Kennwert-Balken“ (`wk-kw`: größter Wert oben, bei der Dichte Wasser als gestrichelte Linie,
     Isolatoren ohne Balken mit „Isolator“; jede Frage zum Ordnen zeigt genau ihre Werkstoffe) im Ergebnis und auf vier Lernkarten, sechs
     Lernkarten, gezieltes Üben. Klausur-Überblick: „Themen üben“ nimmt bei Aufgabe 1 die Gruppen von Eigenschaften dazu, bei Aufgabe 2
     die vier Kennwerte (beide Aufgaben kommen in 5c). Abweichungen vom Plan: Leitfähigkeit als $\kappa$ linear statt $\rho_\text{el}$
     logarithmisch (für die Reihenfolgen reicht das, Isolatoren liegen viele Zehnerpotenzen darunter); Keramik dehnt sich nur „meist“ am
     wenigsten aus; Titan gegen Keramik nie bei Ausdehnung oder Wärmeleitung (zu nah beieinander). Das Skript (PDF) ließ sich in der
     Sitzung nicht öffnen: alle Inhalte aus WERKSTOFFKUNDE.md (Kapitel 2, Teil 1) und der Kennwerttabelle. Ursachen und Alltagsfälle
     aus dem Skript (Schwingung der Atome, freie Elektronen, Freileitung, Eiswürfel) schon in den Grundlagen, einfach gefragt; Ergänzungen
     erst ab Vertiefung und in WERKSTOFFKUNDE.md aufgeführt. Inhaltliche Prüfung: fünf fachliche Fehler (u. a. ein falscher Hinweis zu
     Metall und Keramik, Magnesium „am stärksten“), rund 30 Erklärungen und fünf Hinweise, die die Antwort verrieten, und falsch
     zugeordnete Denkfehler in Frage 323 behoben.
   - **5a-2 (fertig, 07.12.2026, lokal ohne GitHub):** Rechnungen (Rechenschemata 1 bis 5 und 11) im Thema „Eigenschaften und
     Kennwerte“, zwei von fünf Aufgaben (Anteil 0,4, sonst Wissensfragen), acht Rechenarten: Masse aus Dichte und Volumen;
     Gewichtsersparnis beim Werkstoffwechsel (Vertiefung mit Volumen in $\mathrm{cm^3}$, $\mathrm{dm^3}$ oder $\mathrm{m^3}$,
     Klausurniveau aus der alten Masse in g oder kg); Dichte eines unbekannten Teils und ob es schwimmt, zwei gleich große Teile aus
     verschiedenen Werkstoffen (Faktor, Masse, mit Wasser); auf Klausurniveau der Werkstoff aus der Tabelle, der ein Ziel beim Gewicht
     erreicht. Längenänderung, neue Länge nach Erwärmen oder Abkühlen (Metall und Kunststoff), Spanne zwischen Sommer und Winter,
     Temperatur, bei der ein Spalt sich schließt. Widerstand, Querschnitt aus dem Durchmesser (Länge in m oder km), Querschnitt für einen
     Widerstand, Leiterwechsel in zwei Stufen (Querschnitt, Änderung, Masse). Wärme durch eine Wand, Wärmestrom und Wärme über eine
     Zeit, Wanddicke rückwärts, gleich gut dämmende Wand aus einem anderen Werkstoff. Wiedemann-Franz in beide Richtungen (nur Cu, Al,
     Mg, Ag, Au; höchstens 15 % neben der Tabelle, das Ergebnis nennt die Abweichung). 52 Rechenfehler (Katalog unten), drei neue
     Bilder: „Stab vor und nach dem Erwärmen“ (Δl, Spiel bis zur Wand), „Leiter“ (Querschnitt maßstäblich, beim Wechsel zwei Leiter)
     und „Wand“ (innen, außen, Wärmestrom; auch zwei gleich gut dämmende Wände) unter der ersten Frage ohne Werte, im Ergebnis mit
     Werten; vier Lernkarten zum Rechnen. Abwechslung unter 200 Rechnungen je Stufe: mindestens 60 Formen mit Werkstoff, keine öfter
     als 10-mal (ohne Werkstoff 43, 60 und 61 Formen). Zahlen der Rechenaufgaben auf den Folien kommen nicht zusammen vor; die
     Erzeuger verwerfen solche Aufgaben (`avoidingSlideTasks`). Abweichungen vom Plan: „Werkstoff aus der Kennwerttabelle wählen“
     über die Dichte (leichtester bzw. passender Werkstoff für eine Ersparnis), nicht über $\alpha$; Becken und Freileitung erst mit
     Bewegung in 5b; Stahl rechnet mit $\alpha$ von Eisen und sagt das in der Aufgabe; Bauteil und Werkstoff passen zusammen (Leiter nur
     aus Metallen, die wirklich Strom führen: Stromschienen, Zuleitungen und kilometerlange Drähte aus Kupfer oder Aluminium, Gold und
     Silber nur am Kontaktstreifen; kein Lagerbock aus Glas, kein Schwimmer aus Metall). Inhaltliche Prüfung: zwölf Punkte behoben,
     darunter ein Bild, das bei „Wanddicke rückwärts“ den gesuchten Wärmestrom schon zeigte (jetzt erst beim Schritt „Dicke“), falsche
     Urteile „schwimmt“ mit zufällig richtigem Ausgang (jetzt nur Rechenfehler mit dem anderen Urteil), „Kilo vergessen“ bei MJ mit
     dem Faktor 1000, unrealistische Temperaturen an dünnen Wänden (Glas, Kunststoff, Keramik jetzt wenige Kelvin, kein heißes
     Ofenrohr), Invar nur bis 100 °C, Kunststoffe nur so warm, wie sie aushalten (PVC bis 60 °C), Klammern um negative
     Temperaturänderungen, Formeln in Hinweisen gesetzt. Drei neue Tests sichern das (Bild verrät keine Antwort, Urteil, Temperaturen).
   - **5b:** Bilder mit Bewegung auf Knopfdruck: Freileitung mit wachsendem Durchhang, Becken mit Würfeln (schwimmt oder sinkt).
   - **5c:** Klausuraufgaben 1 und 2.
6. **Härteprüfung** mit Klausuraufgabe 4.
7. **Kerbschlagbiegeversuch** mit Klausuraufgabe 5 (rückwärts wie die Musteraufgabe).
8. **Schwingfestigkeit** (8a) und **Zerstörungsfreie Prüfung** (8b) mit Klausuraufgabe 6.
9. **Bindung und Kristallgitter** (Elementarzellen zum Drehen).
10. **Gitterfehler und Diffusion** mit Klausuraufgabe 7.
11. **Erstarrung** mit Klausuraufgabe 8.
12. **Verfestigung** (Ausscheidungshärtung mit der Diagramm-Engine aus Schritt 2, Hall-Petch).
13. **Glühen und Umformen** mit Klausuraufgabe 10.
14. **Stahlherstellung** (Rechnungen über die Chemie-Engine) mit Klausuraufgabe 11.
15. **Wissensfragen auffüllen** (neu seit 29.11.2026, Entscheidung des Nutzers; bei Bedarf je Thema geteilt, 15a, 15b …):
    Die Themen, die mit 15 Fragen je Stufe gebaut wurden, kommen auf 25 je Stufe, mit mindestens der Hälfte
    Verständnisfragen ab Vertiefung (Regel unter „Themen im Einzelnen“): Werkstoffgruppen (jetzt 16 je Stufe),
    Zustandsdiagramme lesen (15) und Hebelgesetz und Gefüge (18). Erst dann steigt `MIN_PER_LEVEL` in `gruppen.test.ts`,
    `zustand.test.ts` und `hebel.test.ts` auf 25; bis dahin bleiben die Tests grün, und neue Themen müssen nicht warten.
    Für die Verständnisfragen zuerst je Kapitel 1 bis 7 einen Teil „Zusammenhänge für Verständnisfragen“ in
    WERKSTOFFKUNDE.md ergänzen, wie ab Kapitel 8 (die Skripte liegen auf dem PC). „Hoch“.
16. **Probeklausur „Kapitel 1 bis 7“** (45 Minuten, 50 Punkte).
17. **Abschluss Kapitel 1 bis 7:** eine unabhängige Prüfung über alle Themen (Fachinhalt an vielen erzeugten Aufgaben),
    Wortvergleich mit den Skripten (sobald sie in einer Sitzung vorliegen), Doku. Die Prüfung aus drei Blickwinkeln kommt
    erst am Ende von M5 (Regel aus CLAUDE.md).
18. **Eisen-Kohlenstoff-Diagramm und Stahlgefüge** (Kapitel 8, Zuschnitt unter „Zuschnitt der neuen Kapitel“) mit
    Klausuraufgabe 12. Vorher legt die Spur die neuen Bildarten mit einem Entwurf zum Ansehen zur Freigabe vor (offene
    Frage 7). Vorschlag zur Teilung:
    - **18a:** Engine für das Fe-C-Diagramm (mehrere Dreiphasen-Waagrechten, eutektoide Waagrechte, Gitterwechsel des reinen
      Eisens, Fe₃C als rechter Rand, Stahlecke und Lupe, Phasen- und Gefügenamen) mit Bild zum Anfassen und Lernkarten.
      „Extra hoch“.
    - **18b:** Thema „Eisen-Kohlenstoff-Diagramm“ (25 Wissensfragen je Stufe, Antippen und Beschriften, Fe₃C aus Molmassen).
      „Extra hoch“.
    - **18c:** Thema „Stahlgefüge“ mit Umwandlungsweg, Abkühlkurve und Gefügekreisen (Korngrenzenzementit als Netz).
      „Extra hoch“.
    - **18d:** Gefüge- und Phasenanteile mit dem Hebel, Gefügeschaubild, Perlit fein und grob. „Extra hoch“.
    - **18e:** Klausuraufgabe 12. „Hoch“.
19. **Wärmebehandlung** (Kapitel 9) mit Klausuraufgabe 13, nach Schritt 18 (braucht das Fe-C-Bild). Vorschlag zur Teilung:
    - **19a:** Thema „Glühverfahren für Stahl“ (Glühbänder im Fe-C-Ausschnitt, Temperatur-Zeit-Verläufe). „Extra hoch“.
    - **19b:** Thema „Härten und Anlassen“ (Gitter mit Kohlenstoff, Anlassschaubild, Härteverlauf, Randschichtverfahren).
      „Extra hoch“.
    - **19c:** Engine und Bild „ZTU-Schaubild“, Thema „ZTU-Schaubild und Härtbarkeit“ mit Stirnabschreckkurven; bei Bedarf
      geteilt. „Extra hoch“.
    - **19d:** Klausuraufgabe 13. „Hoch“.

**Neue Kapitel (8 bis 15):** Sobald der Nutzer ein neues Skript hochlädt, sichtet eine Sitzung mit den Unterlagen es
(neuer Abschnitt in WERKSTOFFKUNDE.md wie bei Kapitel 1 bis 7), dann kommt ein kurzer Abschnitt zum Zuschnitt in diesen
Plan, und die Spur baut es wie oben, mit Klausuraufgabe. Vorschlag (Teil der Freigabe, Frage 1): Passt das Kapitel ins
Muster, braucht es keine neue Freigabe; nur neue Arten von Aufgaben oder Bildern, die das Aussehen ändern, legt die Spur
zur Freigabe vor. Reihenfolge wie die Vorlesung (8 Eisen-Kohlenstoff-Diagramm zuerst), dann die ganze Probeklausur
(90 Minuten, 100 Punkte) und zum Schluss von M5 die Prüfung aus drei Blickwinkeln. Kapitel 8 und 9 sind gesichtet
(29.11.2026) und als Schritte 18 und 19 eingeplant; weitere Kapitel bekommen die nächsten Nummern.

## Teil B: Technik (kurz)

- **Engine** `src/engine/wk/` (reines TypeScript), Aufbau wie `src/engine/chem/`: `engine.ts` (`CourseEngine` für alle
  `wk-…`-Themen mit `nextSeed`, `questionNos`, `resolve`), `bank/<thema>.ts` (Wissensfragen, Nummern Stufe · 100 + n),
  `misconceptions/` (Denkfehler `wk-mis-…` mit Texten), `errorRules.ts` (Rechenfehler `wk-…`, im Fehlerkatalog beim
  Thema), `generators/<thema>.ts`, `materials.ts` (Kennwerttabelle mit Quelle und Abrufdatum je Spalte),
  `phaseDiagram.ts` (Zweistoffsysteme), `stressStrain.ts` (σ-ε-Kurve aus Kennwerten), `figures.ts` (Bilddaten),
  `exam/` (Klausuraufgaben und Probeklausur), Lernkarten in `src/engine/explain/wk/`. Allgemeines kommt aus
  `src/engine/quiz/`, `quantity/`, `exam/` (wie Chemie und Mathe), Molmassen, Formeln und Reaktionen aus
  `src/engine/chem/`.
- **Zweistoffsysteme:** Ein System besteht aus Eckdaten je Typ (Schmelztemperaturen, eutektischer oder peritektischer
  Punkt, größte Löslichkeiten, Löslichkeit bei Raumtemperatur) und daraus berechneten Linien. Die Engine kennt zu jeder
  Legierung und Temperatur das Feld, die Konodenenden, Phasen- und Gefügeanteile und die Knicke und Haltepunkte der
  Abkühlkurve. Tests: Linien treffen sich in den besonderen Punkten, Felder überdecken das Diagramm lückenlos, Anteile
  liegen zwischen 0 und 100 % und erfüllen die Massenbilanz, auf der Grenze zwischen einem Ein- und einem
  Zweiphasenfeld (Liquidus, Solidus, Solvus) ist ein Anteil 100 %, die Gefügeanteile direkt unter der eutektischen
  Temperatur passen zum Hebel direkt darüber. Auf einer Dreiphasen-Waagrechten (eutektisch, peritektisch, bei Fe-Pb die
  Schmelztemperaturen) gibt es keine Hebelfrage, nur „knapp darüber“ und „knapp darunter“. So gebaut, dass das
  Eisen-Kohlenstoff-Diagramm (Kapitel 8) mit eigenen Eckdaten hineinpasst.
- **σ-ε-Kurve:** aus E, Streckgrenze(n), $R_m$, Gleichmaß- und Bruchdehnung (bleibend); die Kurve zeigt die
  Gesamtdehnung. Tests: Das Maximum ist $R_m$ bei $A_g + R_m/E$, die Rückfederungsgerade vom Maximum trifft die ε-Achse
  bei $A_g$, der Bruch liegt bei $A + \sigma_\text{Bruch}/E$, die 0,2-%-Parallele schneidet bei $R_{p0,2}$, die
  Anfangssteigung ist $E$.
- **Oberfläche** `src/ui/wk/` (Bilder), neue Fragearten in `src/ui/guided/` (optionale Felder an `GuidedStep`, Mathe und
  Chemie unverändert), Klausur über die allgemeinen Seiten in `src/ui/exam/` (`bySubject.ts` um Werkstoffkunde ergänzt).
  Spur B plant für Physik ein Freikörperbild zum Antippen ([PLAN-M10.md](PLAN-M10.md)): Wer zuerst eine Frageart mit
  Antippen im Bild baut, baut sie allgemein, die andere Spur nutzt sie mit.
  `courseEngines.ts` lädt die Engine erst beim Üben. Katalog: Fach mit `levelNames`, `mix`, Klausur-Bausteinen wie bei
  Mathe (mit geschätzten Punkten statt Häufigkeit; ein Test vergleicht mit der Engine).
- **Tests** wie Chemie (Fragen, Rechenfehler mit Katalogbeispiel und Text, Lernkarten, Formelsatz, verbotene richtige
  Antworten, Ratefallen, Abwechslung, Klausur mit Folgefehlern) und dazu die Tests der Zweistoffsysteme, der σ-ε-Kurve
  und „Bild passt zur Aufgabe“; Browser-Tests für jede neue Frageart und jedes Bild zum Anfassen.

## Katalog der Rechenfehler

Wird je Schritt gefüllt: Rechenart, Id `wk-…`, Fehler, Katalogbeispiel (Regel aus CLAUDE.md, „Fehlerregeln“).
Startliste sind die Fallen unter „Rechenschemata“ je Kapitel in WERKSTOFFKUNDE.md. Die Katalogbeispiele prüfen
`src/engine/wk/gruppen.test.ts` und (Ablesefehler der Zustandsdiagramme, seit 2b-1) `src/engine/wk/zustand.test.ts`
(„Katalogbeispiele“).

| Rechenart | Id | Fehler | Katalogbeispiel |
| --- | --- | --- | --- |
| Dichte | `wk-dichte-kehrwert` | Volumen durch Masse | $\rho = \frac{40\ \text{cm}^3}{108\ \text{g}}$ |
| Dichte | `wk-dichte-produkt` | Masse mal Volumen | $\rho = 108\ \text{g} \cdot 40\ \text{cm}^3$ |
| Dichte | `wk-dichte-einheit` | kg/m³ ohne Umrechnen mit 5 verglichen | $2700 > 5$, also Schwermetall |
| Dichte | `wk-grenze-wasser` | Grenze bei der Dichte von Wasser | $2{,}7 > 1$, also Schwermetall |
| Dichte | `wk-kgm3-richtung` | kg/m³ nach g/cm³ malgenommen | $2700\ \text{kg/m}^3 = 2\,700\,000\ \text{g/cm}^3$ |
| Dichte | `wk-volumen-faktor` | Volumen mit dem Faktor einer Länge oder Fläche | $1\ \text{cm}^3 = 10\ \text{mm}^3$ |
| Dichte | `wk-volumen-million` | von mm³ nach cm³ durch eine Million | $24\,000\ \text{mm}^3 = 0{,}024\ \text{cm}^3$ |
| Dichte | `wk-masse-nicht-umgerechnet` | kg nicht in g umgerechnet | $2700\ \text{kg/m}^3 = 0{,}0027\ \text{g/cm}^3$ |
| Dichte | `wk-kreis-durchmesser` | Kreisfläche mit dem Durchmesser wie mit dem Radius | $A = \pi d^2$ |
| Bronze | `wk-verhaeltnis-als-anteil` | Verhältnis als Anteil gelesen | $9 : 1 \Rightarrow w_\text{Sn} = \frac{1}{9}$ |
| Bronze | `wk-anteile-vertauscht` | Anteil des Kupfers statt des Zinns | $w_\text{Sn} = \frac{9}{10}$ |
| Bronze | `wk-anteil-mal-statt-geteilt` | rückwärts mit dem Anteil malgenommen | $m = w_\text{Sn} \cdot m_\text{Sn}$ |
| Bronze | `wk-nur-kupfer` | nur das Kupfer statt des ganzen Stücks | $m = 9 \cdot m_\text{Sn}$ |
| Feld ablesen | `wk-zd-achse-a` | Achse von rechts gelesen (Anteil von A) | $c_0 = 30\,\%$ B, abgelesen bei $70\,\%$ |
| Feld ablesen | `wk-zd-hoehe` | auf der falschen Höhe abgelesen | Feld über oder unter dem Punkt |
| Feld ablesen | `wk-zd-nur-eine-phase` | nur eine Phase eines Zweiphasenfelds | $S + \alpha \to \alpha$ |
| Feld ablesen | `wk-zd-zwei-statt-eine` | zweite Phase im Einphasenfeld | $\alpha \to \alpha + \beta$ |
| Feld ablesen | `wk-zd-seite` | linke und rechte Seite ($\alpha$ und $\beta$) verwechselt | $S + \alpha \to S + \beta$ |
| Feld ablesen | `wk-zd-waagrechte` | Seite der eutektischen Waagrechten verwechselt | $T < T_E \to S + \alpha$ |
| Feld, Abkühlkurve | `wk-zd-gemeinsame-schmelze` | gemeinsame Schmelze unmischbarer Stoffe | $S_\mathrm{A} + S_\mathrm{B} \to S$ |
| Temperatur | `wk-zd-liquidus-solidus` | Liquidus und Solidus vertauscht | $T_\text{Liq} \leftrightarrow T_\text{Sol}$ |
| Temperatur | `wk-zd-schmelzpunkt-rein` | Schmelztemperatur des reinen Stoffs statt der Liquidus | $T_\text{Liq}(c_0) = T_\mathrm{A}$ |
| Typ erkennen | `wk-zd-typ-unmischbar`, `-linse`, `-eutektisch`, `-rand`, `-peritektisch` | für diesen Typ gehalten (je falsch gewähltem Typ) | Linse $\to$ „unmischbar“ |
| Linie benennen | `wk-zd-linie-liquidus`, `-solidus`, `-solvus` | für diese Linie gehalten | Solidus $\to$ „Liquidus“ |
| Linie benennen | `wk-zd-eu-peri` | Eutektikum und Peritektikum vertauscht | $S \to \alpha + \beta \leftrightarrow S + \alpha \to \beta$ |
| Konode | `wk-zd-konode-vertauscht` | Enden der Konode vertauscht | $c_S \leftrightarrow c_\alpha$ |
| Konode | `wk-zd-konode-legierung` | Zusammensetzung der Legierung statt der Phase | $c_S = c_0$ |
| Kurzname | `wk-zd-kurzname-anteil` | Zahl dem Grundmetall zugeordnet | CuNi25 $\to 25\,\%$ Cu |
| Kurzname | `wk-zd-kurzname-atom` | Zahl als Atomprozent gelesen | CuNi25 $\to 25$ At.-% Ni |
| Abkühlkurve | `wk-zd-ak-halt-im-intervall` | Haltepunkt, obwohl über einen Bereich erstarrt | Knick → Knick wird Haltepunkt |
| Abkühlkurve | `wk-zd-ak-primaer-vergessen` | Beginn an der Liquidus übersehen | Knick → Haltepunkt wird Haltepunkt |
| Abkühlkurve | `wk-zd-ak-eutektisch-mit-knick` | eutektische Legierung mit Knick | $c_0 = c_E$: Knick → Haltepunkt |
| Abkühlkurve | `wk-zd-ak-solvus-vergessen` | Ausscheidung an der Solvus übersehen | schwacher Knick fehlt |
| Abkühlkurve | `wk-zd-ak-solvus-erfunden` | Ausscheidung ohne Schnitt mit der Solvus | schwacher Knick zu viel |
| Abkühlkurve | `wk-zd-ak-eutektikum-ohne-waagrechte` | Eutektikum, obwohl die Senkrechte die Waagrechte nicht trifft | $c_0 < c_{\alpha,\max}$: Haltepunkt bei $T_E$ |
| Abkühlkurve | `wk-zd-ak-waagrechte-uebersehen` | Haltepunkt auf der Waagrechten übersehen | Knick → Haltepunkt wird Knick → Knick |
| Erstarrungsintervall | `wk-zd-ende-liquidus` | Liquidus als Ende der Erstarrung | Ende auf der eutektischen Waagrechten → „Liquiduslinie“ |
| Erstarrungsintervall | `wk-zd-ende-solvus` | Solvus als Ende der Erstarrung | $T_\text{Sol} \to T_\text{Solvus}$ (Randfeld: 570 K statt 150 K) |
| Erstarrungsintervall | `wk-zd-intervall-temperatur` | eine Temperatur statt der Differenz | $\Delta T = 510\,\text{K}$ ($T_\text{Liq}$) statt $210\,\text{K}$ |
| Erstarrungsintervall | `wk-zd-ende-waagrechte` | Waagrechte als Ende, obwohl dort nicht die letzte Schmelze erstarrt | Ende an der Solidus → „peritektische Waagrechte“ |
| Erstarrungsintervall | `wk-zd-intervall-kelvin` | Differenz wie eine Temperatur in Kelvin umgerechnet | $\Delta T = 130\,\text{K} \to 403\,\text{K}$ |
| Erstarrungsintervall | `wk-zd-intervall-null` | wegen des Haltepunkts kein Intervall | Knick → Haltepunkt: $\Delta T = 0\,\text{K}$ statt $210\,\text{K}$ |
| Erstarrungsintervall | `wk-zd-schmelzpunkt-rein`, `wk-zd-achse-a`, `wk-zd-liquidus-solidus`, `wk-zd-eu-peri` | wie oben, hier mit $\Delta T$ bzw. der Linie am Ende | $T_\mathrm{A} - T_\text{Sol}$ statt $T_\text{Liq} - T_\text{Sol}$; $-\Delta T$ |
| Feld antippen (2c-1) | `wk-zd-zwei-statt-eine`, `wk-zd-nur-eine-phase`, `wk-zd-seite`, `wk-zd-waagrechte` | wie oben, gedeutet am angetippten Feld | gesucht $S + \alpha$, getippt $\alpha$: zweite Phase im Einphasenfeld gesehen |
| Feld antippen (2c-1) | `wk-zd-feld-verwechselt` | Feld im unbeschrifteten Diagramm verwechselt (keine der Verwechslungen oben) | gesucht $S + \alpha$, getippt $\beta$ |
| Abschnitt antippen (2c-1) | `wk-zd-ak-halt-im-intervall` | Haltepunkt für den Abschnitt gehalten, in dem über einen Bereich etwas erstarrt | gesucht $S + \mathrm{A}$, getippt der Haltepunkt |
| Beschriften (2c-2) | `wk-zd-linie-waagrechte` | gebogene Linie mit dem Namen der Waagrechten beschriftet | Liquidus $\to$ „eutektische Waagrechte“ |
| Beschriften (2c-2) | Fehler wie beim Antippen, in umgekehrter Richtung | wer Feld F den Namen von G gibt, hält F für G | Feld $S + \alpha$ nur „$S$“ genannt: `wk-zd-nur-eine-phase` |
| Hebelarm (3a-1) | `wk-hebel-arme-seite` | Arme $a$ und $b$ verwechselt | $a = c_\text{rechts} - c_0$ |
| Hebelarm (3a-1) | `wk-hebel-arm-ganz` | ganze Konode als Arm | $a = 47\,\% - 12\,\% = 35\,\%$ statt $c_0 - 12\,\%$ |
| Hebel, Gefüge (3a-1) | `wk-hebel-bis-achse` | Hebel bis zur Achse statt bis zur Grenze des Felds | $a = c_0 - 0\,\%$; $w_{\alpha,\text{prim}} = \frac{c_E - c_0}{c_E}$ |
| Anteil (3a-1) | `wk-hebel-arme-vertauscht` | Arm auf der eigenen Seite statt über Kreuz | $w_S = \frac{a}{a + b}$ |
| Anteil (3a-1) | `wk-hebel-verhaeltnis` | Verhältnis der Arme als Anteil | $w_S = \frac{b}{a}$ |
| Anteil (3a-1) | `wk-hebel-durch-100` | Arm durch 100 % statt durch die Konode | $w_S = \frac{b}{100\,\%}$ |
| Verhältnis (3a-1) | `wk-hebel-anteil-statt-verhaeltnis` | Anteil statt Verhältnis | $\frac{m_S}{m_\alpha} = \frac{b}{a + b}$ |
| Verhältnis (3a-1) | `wk-hebel-zusammensetzung` | Zusammensetzungen statt Arme ins Verhältnis | $\frac{m_S}{m_\alpha} = \frac{c_S}{c_\alpha}$ |
| α und β (3a-1) | `wk-hebel-prozent-a` | Grenze in % A nicht umgerechnet | β löst $15\,\%$ A $\to c_\beta = 15\,\%$ B |
| Gefüge (3a-1) | `wk-hebel-phase-statt-gefuege` | Phasenanteil statt Gefügeanteil | $w_{\alpha,\text{prim}} = \frac{c_\beta - c_0}{c_\beta - c_\alpha}$ |
| Gefüge (3a-1) | `wk-hebel-eutektikum-zuerst` | Eutektikum als Erstes erstarrt | $c_0 \neq c_E$: primär Eutektikum |
| Gefüge (3a-1) | `wk-hebel-unter-ueber` | unter- und übereutektisch verwechselt (Lage zu $c_E$, nicht zur Mitte) | $c_0 < c_E$, aber primär β |
| Masse (3a-1) | `wk-hebel-prozent-mal` | Prozentzahl statt Anteil mal Masse | $m_S = 40 \cdot 2\,\text{kg}$ |
| Erstarrungsweg (3a-2) | `wk-hebel-weg-legierung` | erste Kristalle mit der Zusammensetzung der Legierung | erste Kristalle mit $c_0$ |
| Erstarrungsweg (3a-2) | `wk-hebel-weg-mischkristall` | Mischkristalle, obwohl sich die Stoffe im Festen nicht lösen | primär α statt reiner A-Kristalle |
| Erstarrungsweg (3a-2) | `wk-hebel-weg-restschmelze` | Restschmelze wandert in die falsche Richtung | untereutektisch: Schmelze ärmer an B |
| Erstarrungsweg (3a-2) | `wk-hebel-weg-schmelze-fest` | Restschmelze behält $c_0$ | $c_S = c_0$ |
| Erstarrungsweg (3a-2) | `wk-hebel-weg-solidus` | Restschmelze auf der Solidus gesucht | Schmelze wandert entlang der Solidus |
| Erstarrungsweg (3a-2) | `wk-hebel-weg-ausscheidung` | Ausscheidung an der Solvus vergessen | unter $T_E$ „nichts mehr“ trotz Randlöslichkeit |
| Erstarrungsweg (3a-2) | `wk-hebel-weg-ausscheidung-ohne` | Ausscheidung ohne Löslichkeit im Festen | aus reinen A-Kristallen scheidet sich B aus |
| Erstarrungsweg (3a-2) | `wk-hebel-weg-loeslich-steigt` | Löslichkeit steigt beim Abkühlen | Eutektikum löst sich in den Mischkristallen |
| Erstarrungsweg (3a-2) | `wk-hebel-weg-rest-erstarrt` | Schmelze unter der Solidus | letzte Schmelze erstarrt unter $T_E$ |
| Erstarrungsweg (3a-2) | `wk-hebel-weg-randfeld` | Eutektikum, obwohl die Senkrechte die Waagrechte nicht trifft | $c_0 < c_{\alpha,\max}$, aber Eutektikum |
| Erstarrungsweg (3a-2) | `wk-hebel-weg-sofort` | Legierung erstarrt auf einmal | alles an der Liquidus fest |
| Gew.-% und At.-% (3a-2) | `wk-hebel-at-gleich` | Gewichtsprozent als Atomprozent übernommen | $x_\mathrm{B} = w_\mathrm{B}$ |
| Gew.-% und At.-% (3a-2) | `wk-hebel-at-richtung` | mit der Molmasse malgenommen statt geteilt (oder umgekehrt) | $n = m \cdot M$ |
| Gew.-% und At.-% (3a-2) | `wk-hebel-at-molmasse` | Molmasse des anderen Stoffs | $n_\mathrm{B} = m_\mathrm{B} / M_\mathrm{A}$ |
| Gew.-% und At.-% (3a-2) | `wk-hebel-at-masse` | Anteil des anderen Stoffs eingesetzt | $n_\mathrm{B} = m_\mathrm{A} / M_\mathrm{B}$ |
| Gew.-% und At.-% (3a-2) | `wk-hebel-at-verhaeltnis` | Verhältnis statt Anteil | $x_\mathrm{B} = n_\mathrm{B} / n_\mathrm{A}$ |
| Gew.-% und At.-% (3a-2) | `wk-hebel-at-anderer` | Anteil des anderen Stoffs als Ergebnis | $x_\mathrm{B} = 1 - \frac{n_\mathrm{B}}{n_\mathrm{A} + n_\mathrm{B}}$ |
| Abschnitt antippen (2c-1) | `wk-zd-ak-abschnitt` | Abschnitt der Abkühlkurve verwechselt (Haltepunkt gegen Abschnitt, bei Unmischbarkeit jede Verwechslung) | gesucht der Haltepunkt, getippt der Abschnitt davor |

Seit Schritt 3b-1 (Gefügebild wählen, `generators/gefuegeBild.ts`): **Eutektikum als einzelne Körner** (`wk-hebel-gf-koerner`), etwa
für $c_0 = 30\,\%$ B im System mit $c_E = 60\,\%$ (fest unlöslich) bei Raumtemperatur ein Bild mit $70\,\%$ A-Körnern neben $30\,\%$
B-Körnern statt $50\,\%$ primären A-Kristallen im Eutektikum. **Ausscheidung in den Primärkristallen vergessen**
(`wk-hebel-gf-sekundaer`), etwa für $c_0 = 20\,\%$ B mit $c_{\alpha,\max} = 15\,\%$ bei Raumtemperatur ein Bild ohne β-Teilchen in den
primären α-Mischkristallen (die Senkrechte selbst schneidet unter $T_E$ keine Linie mehr, die Grenze der Primärkristalle schon). Die
übrigen falschen Bilder nutzen vorhandene Fehler: Seite verwechselt (`wk-hebel-unter-ueber`), Anteile vertauscht
(`wk-hebel-arme-vertauscht`), unter der Waagrechten noch Schmelze (`wk-hebel-weg-rest-erstarrt`), Ausscheidung im Randfeld vergessen bzw.
ohne Löslichkeit (`wk-hebel-weg-ausscheidung`, `-ausscheidung-ohne`), Eutektikum zuerst (`wk-hebel-eutektikum-zuerst`, im Randfeld
`wk-hebel-weg-randfeld`), Eutektikum im Randfeld (`wk-hebel-weg-randfeld`), alles auf einmal fest (`wk-hebel-weg-sofort`).

Seit Schritt 3b-2 (Festigkeit über der Zusammensetzung, `generators/festigkeit.ts`, Verläufe aus `wk/strength.ts`), je falscher Verlauf
ein Fehler: **Eutektikum als Tiefpunkt** (`wk-hebel-rm-tal`, wie die Schmelztemperatur), **feines Eutektikum ohne Wirkung**
(`wk-hebel-rm-gerade`, nur die Gerade), **gelöste Fremdatome machen weicher** (`wk-hebel-rm-mk-sinkt`, bei der Linse ein Bogen nach
unten), **Mischkristall ohne Verfestigung** (`wk-hebel-rm-mk-gerade`, $R_m = (1 - x)\,R_{m,\mathrm{A}} + x\,R_{m,\mathrm{B}}$),
**Kristallgemisch wie Mischkristall** (`wk-hebel-rm-wie-mk`, glatter Bogen über die ganze Breite). Bei „etwas mehr B“ (Klausurniveau):
**Mischkristall und Kristallgemisch verwechselt** (`wk-hebel-rm-feld`, Begründung mit gelöstem Stoff im Feld mit zwei Phasen oder
umgekehrt), **Seite von $c_E$ nicht beachtet** (`wk-hebel-rm-seite`, übereutektisch „mehr Eutektikum“), **gelösten Stoff verwechselt**
(`wk-hebel-rm-geloest`, im β-Mischkristall „mehr B, mehr gelöst“); „Fremdatome machen weicher“ wieder `wk-hebel-rm-mk-sinkt`.

Seit Schritt 4a-1 (Zugversuch, `errorRulesZug.ts`; Katalogbeispiele und Gegenrechnung jeder Antwort in `src/engine/wk/zug.test.ts`).
Rechnungen (`generators/zugHooke.ts`): **kN und N nicht umgerechnet** (`wk-zv-kn`, $\sigma = \frac{24\,\mathrm{kN}}{80\,\mathrm{mm^2}}$),
**Querschnitt durch Kraft** (`wk-zv-kehrwert`), **Kraft mal Querschnitt** (`wk-zv-produkt`), **$\pi d^2$ ohne /4**
(`wk-zv-kreis-ohne-4`, auch als Folgefehler in Spannung und Kraft), **Umfang statt Fläche** (`wk-zv-kreis-umfang`, $\pi d$; beim
Durchmesser $S/\pi$), **Radius und Durchmesser verwechselt** (`wk-zv-kreis-radius`, $\frac{\pi (d/2)^2}{4}$, beim Durchmesser
$\sqrt{S/\pi}$), **Dehnung als Zahl statt in %** (`wk-zv-dehnung-zahl`), **Anfangslänge durch Verlängerung**
(`wk-zv-dehnung-kehrwert`), **neue Länge statt Verlängerung** (`wk-zv-neue-laenge`, $\frac{l_0 + \Delta l}{l_0}$ bzw.
$l_0 + \Delta l$), **E in GPa nicht umgerechnet** (`wk-zv-e-gpa`, Faktor 1000), **Dehnung in % direkt eingesetzt**
(`wk-zv-dehnung-prozent`, Faktor 100), **Hooke falsch umgestellt** (`wk-zv-hooke-kehrwert`, $\varepsilon = E/\sigma$), **m nicht in
mm umgerechnet** (`wk-zv-m-mm`), **mit $R_m$ statt $R_e$ gerechnet** (`wk-zv-rm-statt-re`), **Wurzel vergessen**
(`wk-zv-wurzel-vergessen`, $d_0 = \frac{4S_0}{\pi}$), **mit $R_m$ statt $R_e$ verglichen** (`wk-zv-elastisch-rm`, „Hooke gilt, weil
$\sigma < R_m$“), **Spannung und Grenze falsch verglichen** (`wk-zv-vergleich`, „Nein, denn $\sigma > R_{eH}$“ bei kleinerer Spannung),
**E-Modul als Festigkeit** (`wk-zv-e-festigkeit`, „Ja, denn $\sigma < E$“). Antippen in der σ-ε-Kurve
(`generators/zugTippen.ts`): **obere und untere Streckgrenze verwechselt** (`wk-zv-reh-rel`), **Zugfestigkeit und Bruch verwechselt**
(`wk-zv-rm-bruch`), **Streckgrenze und Zugfestigkeit verwechselt** (`wk-zv-rm-streckgrenze`), **$R_{p0,2}$ bei 0,2 % Gesamtdehnung**
(`wk-zv-rp-gesamt`), **Einschnürung ab der Streckgrenze** (`wk-zv-einschnuerung-re`), **bleibend erst ab der Einschnürung**
(`wk-zv-bleibend-einschnuerung`), sonst **andere Stelle** (`wk-zv-punkt-verwechselt`); Bereiche: **gleichmäßige Dehnung und
Einschnürung verwechselt** (`wk-zv-bereich-einschnuerung`), **Lüdersbereich und elastisch verwechselt** (`wk-zv-bereich-lueders`), sonst
`wk-zv-bereich-verwechselt`.

Seit Schritt 4a-2a (Kennwerte aus Messwerten und bleibende Dehnung, `generators/zugMesswerte.ts`; Gegenrechnung jeder Antwort in
`src/engine/wk/zugMesswerte.test.ts`): **Kraft der unteren statt der oberen Streckgrenze** (`wk-zv-mw-untere`, $R_{eH} = F_{eL}/S_0$),
**Streckgrenze aus der Höchstkraft** (`wk-zv-mw-hoechstkraft`), **Kraft beim Bruch statt Höchstkraft** (`wk-zv-mw-bruchkraft`, auch im
Verhältnis), **$R_m$ auf $S_u$ bezogen** (`wk-zv-mw-su`, auch im Verhältnis), **Zugfestigkeit aus der Kraft an der Streckgrenze**
(`wk-zv-mw-streckkraft`), **$R_{eL}$ im Streckgrenzenverhältnis** (`wk-zv-mw-verh-untere`), **Verhältnis umgedreht**
(`wk-zv-mw-verh-kehrwert`), **Verlängerung auf $L_u$ bezogen** (`wk-zv-mw-a-lu`), **$Z$ mit Durchmessern** (`wk-zv-mw-z-durchmesser`),
**$Z$ nicht in %** (`wk-zv-mw-z-zahl`), **$Z$ auf $S_u$ bezogen** (`wk-zv-mw-z-su`), **Restquerschnitt statt Abnahme**
(`wk-zv-mw-z-rest`), **gesamte und bleibende Dehnung gleichgesetzt** (`wk-zv-bl-gesamt`, auch bei der Verlängerung), **elastischen
Anteil falsch herum verrechnet** (`wk-zv-bl-vorzeichen`), **elastischen Anteil statt der gesuchten Dehnung** (`wk-zv-bl-elastisch`).
Wieder genutzt: kN, Kehrwert, Kreisfläche, neue Länge, Dehnung als Zahl, Prozent direkt eingesetzt („0,2 statt 0,002“ beim Beginn
der Parallelen), Anfangslänge durch Verlängerung, E in GPa, Hooke umgedreht, m nicht in mm.

Seit Schritt 4a-2b (Kennwerte aus der Kurve ablesen, `generators/zugAblesen.ts`; Gegenprobe an der abgetasteten Kurve in
`src/engine/wk/zugAblesen.test.ts`): **Rasterlinien falsch gezählt** (`wk-zv-ab-verzaehlt`, eine oder zwei Linien daneben, beim Punkt der
Geraden auch eine Linie der ε-Achse daneben), **Gleichmaß- und Bruchdehnung verwechselt** (`wk-zv-ab-ag-a`), **Dehnung in Prozent in
$E = \sigma/\varepsilon$** (`wk-zv-ab-e-prozent`, E hundertmal zu klein), **0,2 % bei ausgeprägter Streckgrenze dazugezählt**
(`wk-zv-ab-plus02`, $0{,}2\,\% + R_{eH}/E$). Wieder genutzt: Bruch statt Maximum (`wk-zv-rm-bruch`), Fließen statt Maximum
(`wk-zv-rm-streckgrenze`), $R_{eH}$ und $R_{eL}$ vertauscht (`wk-zv-reh-rel`; Texte beider ohne „Lupe“, damit sie auch im großen Anfang
passen), senkrecht über 0,2 % (`wk-zv-rp-gesamt`, auf 5 N/mm² abgelesen), E in GPa, Dehnung als Zahl, gesamt gleich bleibend, nur der
elastische Anteil.

Seit Schritt 4a-2c (Maschine und Ablauf, `generators/zugMaschine.ts`, `machineMixup`; Gegenprobe Bild gegen Aufgabe in
`src/engine/wk/zugMaschine.test.ts`), je Verwechslung zweier Teile beim Beschriften, Antippen und Erkennen: **Fahrtraverse und untere
Traverse verwechselt** (`wk-zv-ma-traverse`), **Kraftmesszelle und Extensometer verwechselt** (`wk-zv-ma-kraft-weg`), **Spannzeug mit einem
Messgerät verwechselt** (`wk-zv-ma-spannzeug`), **Lastrahmen mit einer Traverse verwechselt** (`wk-zv-ma-rahmen`), **Motor und Steuerung
verwechselt** (`wk-zv-ma-antrieb`), **Steuerung, Software und Handbedienung verwechselt** (`wk-zv-ma-bedienung`), sonst **Teile der Maschine
verwechselt** (`wk-zv-ma-verwechselt`).

Seit Schritt 4b-1 (Proben und Schraubenklassen, `errorRulesProben.ts`; jede Antwort gegen die Formel ihres Fehlers in
`src/engine/wk/zugProben.test.ts`). Proportionalstab: **kurzen und langen Stab verwechselt** (`wk-zv-pr-lang-kurz`), **Wurzel aus dem
Durchmesser** (`wk-zv-pr-wurzel-d`, $5\sqrt{d_0}$), **Radius statt Durchmesser** (`wk-zv-pr-radius`), **beim Umstellen malgenommen statt
geteilt** (`wk-zv-pr-umgestellt`), **Umfang statt Fläche** (`wk-zv-pr-umfang`, $2\,(a_0 + b_0)$), **Kreisformel bei der Flachprobe**
(`wk-zv-pr-kreis`), **nur mit der Breite gerechnet** (`wk-zv-pr-breite-quadrat`, $b_0^2$), **fünfmal die Breite** (`wk-zv-pr-breite`),
**Wurzel aus dem Querschnitt vergessen** (`wk-zv-pr-ohne-wurzel`), **Faktor der Rundprobe vor die Wurzel** (`wk-zv-pr-faktor-rund`,
$5\sqrt{S_0}$, umgekehrt $5{,}65\,d_0$). Schraubenklassen: **Klasse als Kommazahl** (`wk-zv-sk-zahl`, 8.8 als 880), **$R_m$ und $R_e$
vertauscht** (`wk-zv-sk-vertauscht`), **Faktor 10 vergessen** (`wk-zv-sk-faktor`), **Verhältnis umgedreht** (`wk-zv-sk-kehrwert`),
**Streckgrenze statt Verhältnis als zweite Zahl** (`wk-zv-sk-y-streck`), **Verhältnis nicht mal 10** (`wk-zv-sk-y-zehntel`), **Abstand statt Verhältnis** (`wk-zv-sk-y-rest`, $10 \cdot (R_m - R_e)/R_m$), **Klasse nach
der Zugfestigkeit gewählt** (`wk-zv-sk-nach-rm`), **Streckgrenze knapp unter der Spannung** (`wk-zv-sk-zu-schwach`). Umrechnen: **Wert
unverändert übernommen** (`wk-zv-kv-gleich`), **durch den Faktor geteilt** (`wk-zv-kv-umgekehrt`), **Querschnitt und Messlänge
vertauscht** (`wk-zv-kv-vertauscht`), **beide Faktoren auf eine Größe** (`wk-zv-kv-beide`), **Faktor quadriert** (`wk-zv-kv-quadrat`),
**Faktor der Durchmesser statt der Querschnitte** (`wk-zv-kv-durchmesser`). Wieder genutzt: Kreisfläche (`wk-zv-kreis-…`), Bruchdehnung
(`wk-zv-neue-laenge`, `wk-zv-mw-a-lu`, `wk-zv-dehnung-zahl`, `wk-zv-dehnung-kehrwert`), Spannung (`wk-zv-kn`, `wk-zv-kehrwert`,
`wk-zv-produkt`), $R_m$ statt $R_e$ (`wk-zv-rm-statt-re`).

Seit Schritt 4b-2 (Werkstoffe vergleichen, `errorRulesVergleich.ts`; Gegenprobe in `src/engine/wk/zugVergleich.test.ts`). Zwei Kurven: je
falsch gewähltem Werkstoff das Merkmal, mit dem man auf ihn käme: **Festigkeit an der Länge der Kurve** (`wk-zv-vg-fest-dehnung`), **an der
Steigung** (`wk-zv-vg-fest-steigung`), **Steifigkeit an der Höhe** (`wk-zv-vg-steif-fest`), **an der Bruchdehnung** (`wk-zv-vg-steif-dehnung`),
**Umformbarkeit nach der Festigkeit** (`wk-zv-vg-umform-fest`), **großes Streckgrenzenverhältnis für umformbar gehalten**
(`wk-zv-vg-umform-verhaeltnis`), **Zähigkeit nur nach der Festigkeit** (`wk-zv-vg-zaeh-fest`), **nur nach der Bruchdehnung**
(`wk-zv-vg-zaeh-dehnung`), **zäh gleich steif** (`wk-zv-vg-zaeh-steif`), **Unterschied übersehen** (`wk-zv-vg-gleich`, „beide gleich“),
sonst **falsches Merkmal** (`wk-zv-vg-merkmal`); **Abstand statt Verhältnis** (`wk-zv-vg-verh-abstand`, $\frac{R_m - R_e}{R_m}$). Drei Klassen:
**Keramik und Metall verwechselt** (`wk-zv-kl-keramik-metall`), **Metall und Thermoplast** (`wk-zv-kl-metall-kunststoff`), **Keramik und
Thermoplast** (`wk-zv-kl-keramik-kunststoff`); Eigenschaft nicht an ihrer Stelle abgelesen: **Steigung** (`wk-zv-kl-steif`), **Ende**
(`wk-zv-kl-dehnbar`), **Fließen** (`wk-zv-kl-sproede`), **Höhe** (`wk-zv-kl-fest`). Gleiche Last: **Verhältnis der E-Moduln umgedreht**
(`wk-zv-gl-umgekehrt`), **anderen Werkstoff nicht berücksichtigt** (`wk-zv-gl-gleich`), **Durchmesser wie den Querschnitt geändert**
(`wk-zv-gl-ohne-wurzel`), **andere Länge vergessen** (`wk-zv-gl-laenge`). Wahre Spannung: **mit $S_0$** (`wk-zv-ws-s0`), **Nennspannung mit $S$**
(`wk-zv-ws-vertauscht`), **Verhältnis der Durchmesser statt der Querschnitte** (`wk-zv-ws-durchmesser`), **Abnahme des Querschnitts statt Zunahme
der Spannung** (`wk-zv-ws-prozent-bezug`), **Faktor statt Unterschied** (`wk-zv-ws-faktor`), **$Z$ als Restquerschnitt** (`wk-zv-ws-z-rest`), **$Z$ am
Durchmesser** (`wk-zv-ws-z-durchmesser`), **mit dem Restanteil malgenommen** (`wk-zv-ws-mal`). Wieder genutzt: Verhältnis umgedreht und $R_{eL}$
im Verhältnis (`wk-zv-mw-verh-…`), kN, Kreisfläche ohne /4.

Seit Schritt 5a-2 (Rechnungen zu „Eigenschaften und Kennwerte“, `errorRulesEigenschaften.ts`, Vorsilbe `wk-ek-`; jede Antwort gegen die
Formel ihres Fehlers aus den Angaben der Aufgabe in `src/engine/wk/eigenschaftenRechnen.test.ts`). Dichte und Masse: **Volumen durch
Dichte** (`wk-ek-masse-kehrwert`), **Dichte durch Volumen** (`wk-ek-masse-dichte-durch-volumen`), **Einheiten von Dichte und Volumen nicht
angepasst** (`wk-ek-volumen-einheit`, $\mathrm{dm^3}$ wie $\mathrm{cm^3}$), **Änderung auf den neuen Wert bezogen** (`wk-ek-ersparnis-bezug-neu`),
**Ersparnis und verbleibender Anteil verwechselt** (`wk-ek-ersparnis-anteil`), **Verhältnis alt zu neu als Prozent** (`wk-ek-ersparnis-faktor`),
**Verhältnis der Dichten umgedreht** (`wk-ek-dichteverhaeltnis-kehrwert`), **beim Volumen stehen geblieben** (`wk-ek-nur-volumen`), **Dichten
abgezogen statt geteilt** (`wk-ek-dichte-differenz`), **nur leichter, aber nicht leicht genug** (`wk-ek-ziel-grenze`), **Volumen durch Masse**
(`wk-ek-dichte-kehrwert`), **Masse mal Volumen** (`wk-ek-dichte-produkt`), **Schwimmen und Sinken vertauscht** (`wk-ek-schwimmt-richtung`).
Wärmeausdehnung: **Zehnerpotenz von $\alpha$ vergessen** (`wk-ek-dl-ohne-potenz`), **Endtemperatur statt Änderung** (`wk-ek-dl-temperatur`),
**273,15 bei einer Temperaturänderung eingerechnet** (`wk-ek-dl-kelvin`), **Meter und Millimeter gemischt** (`wk-ek-dl-meter`), **nur die Änderung
statt der neuen Länge** (`wk-ek-dl-nur-aenderung`), **Richtung der Änderung falsch** (`wk-ek-dl-vorzeichen`), **Sommer und Winter zusammengezählt**
(`wk-ek-dl-spanne-vorzeichen`), **nur die Hälfte des Unterschieds** (`wk-ek-dl-spanne-halb`), **Änderung als Temperatur genommen**
(`wk-ek-dl-rueck-temperatur`), **falsch nach $\Delta T$ umgestellt** (`wk-ek-dl-umgestellt`). Widerstand und Leiterwechsel: **Bruch umgedreht**
(`wk-ek-r-kehrwert`), **mit dem Querschnitt malgenommen** (`wk-ek-r-produkt`), **Länge und Querschnitt vertauscht** (`wk-ek-r-vertauscht`),
**Dichte statt spezifischem Widerstand** (`wk-ek-r-dichte`), **Kilometer nicht in Meter** (`wk-ek-r-einheit`), **falsch nach dem Querschnitt
umgestellt** (`wk-ek-r-umgestellt`), **Durchmesser statt Radius in $\pi r^2$** (`wk-ek-kreis-durchmesser`), **Umfang statt Fläche**
(`wk-ek-kreis-umfang`), **Verhältnis der spezifischen Widerstände umgedreht** (`wk-ek-leiter-umgedreht`), **Dichten statt spezifischer
Widerstände** (`wk-ek-leiter-dichte`), **Querschnitt einfach behalten** (`wk-ek-leiter-gleich`), **Faktor als Änderung gelesen**
(`wk-ek-leiter-faktor`), **bei der Masse den neuen Querschnitt vergessen** (`wk-ek-leiter-nur-dichte`). Wand: **Dicke in den Zähler**
(`wk-ek-wand-dicke-zaehler`), **eine Temperatur statt des Unterschieds** (`wk-ek-wand-temperatur`), **Wärmestrom statt Wärme**
(`wk-ek-wand-zeit-vergessen`), **Dicke nicht in Meter** (`wk-ek-wand-dicke-einheit`), **negativer Wärmestrom** (`wk-ek-wand-vorzeichen`),
**Zeit nicht in Sekunden** (`wk-ek-wand-zeit-einheit`), **Joule und Kilojoule verwechselt** (`wk-ek-wand-kilo`), **falsch nach der Dicke
umgestellt** (`wk-ek-wand-kehrwert`), **Verhältnis der Wärmeleitfähigkeiten umgedreht** (`wk-ek-wand-verhaeltnis`), **Dicke einfach behalten**
(`wk-ek-wand-gleich`), **Wärmeleitfähigkeiten abgezogen statt geteilt** (`wk-ek-wand-differenz`). Wiedemann-Franz: **$\Omega\,\mathrm{mm^2/m}$ und
$\Omega\,\mathrm{m}$ verwechselt** (`wk-ek-wf-einheit`), **Leitfähigkeit und spezifischen Widerstand verwechselt** (`wk-ek-wf-kehrwert`),
**Temperatur in Grad Celsius** (`wk-ek-wf-celsius`), **durch die Temperatur geteilt** (`wk-ek-wf-geteilt`), **falsch nach der Leitfähigkeit
umgestellt** (`wk-ek-wf-umgestellt`).

## Offene Fragen an den Nutzer

1. **Freigabe** (blockiert Schritt 1): Passen Aufbau (Gebiete und Themen), drei Stufen, Reihenfolge (Zustandsdiagramme
   früh), Klausurmodus mit geschätztem Bauplan und das Aussehen im Entwurf? Und dürfen neue Kapitel, die ins Muster
   passen, ohne eigene Freigabe gebaut werden (siehe „Neue Kapitel“ unter „Schritte“)?
   **Antwort (15.11.2026): freigegeben**, wie vorgeschlagen.
2. **Altklausuren** (blockiert nicht): Gibt es alte Klausuren oder Probeklausuren in Werkstoffkunde, auch von älteren
   Semestern? Bis dahin gilt der geschätzte Bauplan.
   **Antwort (15.11.2026): Es gibt noch keine Altklausuren.** Der geschätzte Bauplan bleibt.
3. **Klausurbedingungen** (blockiert nicht): Taschenrechner, Formelsammlung, Punkte, Bestehensgrenze? Bis zur Antwort wie
   oben unter „Probeklausur“.
   **Antwort (15.11.2026): Taschenrechner und Formelsammlung sind erlaubt.** Punkte und Bestehensgrenze weiter geschätzt.
4. **Packungsdichte, Koordinationszahl, Miller-Indizes** (blockiert nicht; Frage 2 in WERKSTOFFKUNDE.md): Werden sie in
   der Klausur gerechnet? Bis zur Antwort kommen Atome je Zelle und Gleitsysteme wie in der Vorlesung (ab Vertiefung),
   die Packungsdichte nur als Wert der Vorlesung; Packungsdichte, Koordinationszahl und Dichte aus der Gitterkonstante
   rechnen und Miller-Indizes gar nicht. Ist die Antwort ja, kommen sie ab Vertiefung als gekennzeichnete Ergänzung.
5. **Korngrenzen und Duktilität** (blockiert nicht; Frage 5 in WERKSTOFFKUNDE.md): Bis zur Antwort folgt die App
   Kapitel 6 (Feinkorn verbessert die Duktilität) und fragt in Kapitel 3 nur nach der Festigkeit.
6. **Skripte für die automatischen Sitzungen** (blockiert nicht): Die Sitzungen der Spur haben die Skripte nicht und
   schreiben deshalb nur aus WERKSTOFFKUNDE.md. Möchtest du die Werkstoffkunde-Skripte im Projekt „Studium“ hochladen
   (bleibt privat, kommt nie ins Repo)? Dann können sie nachlesen und den Wortvergleich je Schritt machen. Sonst kommt
   der Wortvergleich gesammelt in Schritt 17.
7. **Neue Bildarten für Kapitel 8 und 9** (neu, 29.11.2026; blockiert erst die Schritte 18 und 19, nichts davor): Dürfen
   diese neuen Bilder gebaut werden? Für Kapitel 8: das Eisen-Kohlenstoff-Diagramm mit Ausschnitten (Stahlecke, Lupe) und
   umschaltbaren Namen (Phasen oder Gefüge), die Abkühlkurve des reinen Eisens mit Gitterwürfeln, eine Leiste der
   Eisen-Formen über der Temperatur, metastabile und stabile Linien übereinander, Gitter mit Platz für das
   Kohlenstoffatom, Gefügekreise mit Zementitnetz, Perlit fein und grob mit Regler, ein Gefügeschaubild (Anteile über dem
   Kohlenstoffgehalt) und ein Flussbild der Stahlgefüge. Für Kapitel 9: Glühbänder im Eisen-Kohlenstoff-Ausschnitt,
   Temperatur-Zeit-Verläufe der Verfahren, das ZTU-Schaubild erfundener Stähle, Stirnabschreckkurven, Anlassschaubild,
   Härteverlauf von Rand zu Kern, Skizzen der Randschichtverfahren und einfache Leisten (Abschreckmittel, Anlassfarben).
   Vor dem Bau zeigt die Spur einen Entwurf zum Ansehen.

Die übrigen Fragen aus WERKSTOFFKUNDE.md (Lösungen in der Übung, Kern und Hülle beim Peritektikum des Stahls, Vor- und
Nachteile beim Blockguss, Lehrbuchseiten, Zementit beim Rekristallisieren) blockieren nichts; die App folgt dort den
Festlegungen in den Regeln.

## Bekannte Risiken

- **Viel Text:** etwa 700 Wissensfragen mit Erklärungen. Gegenmittel: Vorlagen aus Tabellen, Texte je Denkfehler statt
  je Antwort, Themen einzeln freischalten.
- **Keine Altklausuren vorhanden:** Der Bauplan kann danebenliegen. Gegenmittel: offen als Schätzung gekennzeichnet, alle Themen
  in allen Stufen üben, Bauplan anpassen, sobald Altklausuren oder die Übungen (Kapitel 15) da sind.
- **Späte Kapitel:** Kapitel 8 bis 14 (Eisen-Kohlenstoff-Diagramm, Wärmebehandlung, Stähle) sind vermutlich große Teile
  der Klausur und kommen erst bis Mitte Januar. Gegenmittel: Diagramm-Engine früh und allgemein, jedes neue Skript sofort
  sichten. Stand 29.11.2026: Kapitel 8 und 9 sind gesichtet; gebaut werden sie in der Reihenfolge des Plans nach
  Schritt 17 (Entscheidung des Nutzers), deshalb hängt viel daran, dass die Schritte davor zügig laufen.
- **Skripte fehlen den automatischen Sitzungen:** Gegenmittel: nur aus WERKSTOFFKUNDE.md schreiben, Unklares als Frage
  in den Plan statt in die App, inhaltliche Prüfung je Schritt, Wortvergleich gesammelt (Frage 6).
- **Diagramme am Handy:** Gegenmittel: Werte in Rechnungen vorgegeben, große Flächen zum Antippen, Schieberegler statt
  Ziehen, Lupe für kleine Bereiche.
- **Parallele Spuren:** gemeinsame Dateien nur ergänzen, `main` vor dem Pull Request hineinmergen (docs/SPUREN.md).
