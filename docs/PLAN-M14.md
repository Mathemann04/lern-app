# M14: Einheitliche Struktur wie in Chemie und genaue Fachbegriffe

Wunsch des Nutzers (18.11.2026, „sehr wichtig“, nach den Klausuren): jedes Fach nach dem Schema von Chemie
(Fach → Gebiete → viele kleinere Themen → Unterthemen zum Ankreuzen, Stufen, „Themen mischen“, Klausur-Karte), und alle
Namen so genau, dass jemand mit Mathe-Studium sofort weiß, wo was steht. Maßstab: Kapitel von Skript und Lehrbuch
([LEHRBUCH.md](LEHRBUCH.md), [AUFGABENARTEN.md](AUFGABENARTEN.md)). Vor dem Bauen: ausführlicher Plan mit Entwurf zur
Freigabe.

**Für Mathe vorgezogen** (Nutzer, 01.12.2026, nach dem Abschluss von M13): Spur A baut M14 für Mathe schon vor den Klausuren.
Physik, Technische Mechanik und Werkstoffkunde bleiben in ihren Spuren und bekommen das Schema danach (eine Spur je Fach, sonst
stören sie sich).

**Stand (04.12.2026):** Plan für Mathe mit Schritten und Entwurf der Seiten **freigegeben 02.12.2026** (Nutzer: „Freigabe“).
**M14-1 „Seiten nach Gebieten“ fertig (04.12.2026)**, **M14-2 „Themen als Auswahl von Bausteinen; lineare Algebra geteilt“ fertig
(04.12.2026)**; als Nächstes M14-3 „Grenzwerte und Kurven“ („Hoch“). Entwurf zum Ansehen (privat, nur für den Nutzer):
https://claude.ai/artifact/3GAEKbtQGu55FVu8br7DUD. Er zeigt die Seite von Mathe, die Gebiete „Algebra“ und „Funktionen“, das Thema
„Trigonometrische, Arkus- und Hyperbelfunktionen“ und „Themen mischen“; die Zahlen darin (gelöste Aufgaben, fällige Wiederholungen)
sind Beispiele.

## Skizze für Mathe (vom Nutzer gutgeheißen, 18.11.2026; als Gliederung freigegeben 02.12.2026)

Die Gebiete und Themen der Tabelle sind freigegeben (Nutzer, 02.12.2026: „Der Entwurf passt so für mich“). Noch offen: der
Plan mit kleinen Schritten und ein Entwurf, wie die Seiten aussehen (kurze zweite Freigabe, dann wird gebaut).

Gegenüber der ersten Skizze im Chat formal berichtigt: Grenzwerte und Stetigkeit sind ein eigenes Kapitel der Analysis
(Lehrbuch 5.1 bis 5.4) und nicht Teil der Differentialrechnung; die Regel von L’Hospital dagegen gehört zur
Differentialrechnung (Lehrbuch 6.6). Geraden und Ebenen sind analytische Geometrie (Skript Kapitel 7, Lehrbuch Kapitel 10);
Mengen, Summenzeichen und Trigonometrie am Dreieck sind Grundlagen, keine Algebra. Ableitungsregeln gehören zur
Differentialrechnung: Man wendet sie mit Algebra an, sie folgen aber aus dem Grenzwert des Differenzenquotienten.

| Gebiet | Themen |
| --- | --- |
| Grundlagen | Mengen und Zahlenbereiche (Intervalle) · Summen- und Produktzeichen, Fakultät · Trigonometrie (Grad und Bogenmaß, Dreieck, Einheitskreis) |
| Algebra | Bruchrechnung · Potenzen und Wurzeln · Logarithmen · Termumformungen (Ausklammern, binomische Formeln, Faktorisieren, Polynomdivision, Partialbruchzerlegung) · Gleichungen (lineare, quadratische, Wurzel-, Exponential-, Logarithmusgleichungen, Formeln umstellen) · Ungleichungen und Beträge · Komplexe Zahlen |
| Funktionen | Grundbegriffe (Definitions- und Wertebereich, Monotonie, Symmetrie, Verkettung, Verschieben und Strecken) · Umkehrfunktionen · Polynome und gebrochen-rationale Funktionen (Nullstellen, Pole, Asymptoten) · Exponential- und Logarithmusfunktionen · Trigonometrische, Arkus- und Hyperbelfunktionen (mit Winkelgleichungen und Schwingungen) |
| Grenzwerte und Stetigkeit | Grenzwerte von Funktionen (einsetzen, kürzen, gegen unendlich) · Einseitige Grenzwerte und Pole · Stetigkeit (stückweise Funktionen) · später Folgen und Reihen |
| Differentialrechnung | Ableitungsregeln · Regel von L’Hospital · Tangenten und Linearisierung · Kurvendiskussion |
| Integralrechnung | Stammfunktionen und Integrationsregeln · Bestimmte Integrale und Flächen |
| Lineare Algebra und analytische Geometrie | Vektorrechnung (Skalar-, Kreuz-, Spatprodukt) · Geraden und Ebenen · Matrizen · Determinanten · Lineare Gleichungssysteme |

Physik, Technische Mechanik und Werkstoffkunde bekommen dasselbe Schema; ihre Gebiete folgen den Kapiteln ihrer Skripte.
Die Ids im Code bleiben, wo es geht, damit der Fortschritt auf dem Gerät erhalten bleibt.

## Grundprinzip (Plan für Mathe, 02.12.2026)

1. **Wege wie in Chemie:** Fach → Gebiet → Thema. Die Seite von Mathe zeigt die sieben Gebiete, die Seite eines Gebiets seine
   Themen, die Seite eines Themas: Unterthemen ankreuzen, Stufe wählen, geführt oder frei üben. Heute stehen auf der Seite von
   Mathe neun große Tätigkeiten mit bis zu 18 Bausteinen; danach sind es 29 Themen mit meist zwei bis sechs Unterthemen.
2. **Ein Thema ist eine Auswahl aus dem, was es schon gibt.** Die neun Tätigkeiten von heute werden auf die Themen der Gliederung
   verteilt. Aufgaben, Rechenwege, Erklärungen und Aufgabennummern bleiben, wie sie sind; neu ist nur, wo man eine Aufgabe findet.
   M14 bringt keinen neuen Stoff. Themen ohne Aufgaben stehen blass mit „kommt noch“ an ihrem Platz in der Gliederung.
3. **Unterthemen** sind die heutigen Bausteine, wo nötig genauer benannt (z. B. „Exponentialgleichungen“ statt „e-Funktion“ unter
   Gleichungen, „Bruchterme mit Summen“ statt „Ausklammern und binomische Formeln“ unter Bruchrechnung).
4. **Keine Aufgabe geht verloren:** Jede Aufgabe jeder Stufe gehört zu mindestens einem Thema; ein Test prüft das (vorab
   nachgerechnet mit den Verzeichnissen der Aufgaben vom 02.12.2026: keine Aufgabe ohne Thema, jedes der 20 Themen mit Aufgaben hat
   alle fünf Stufen).
5. **Handwerkszeug:** Eine Aufgabe gehört zum Thema ihres spätesten Stoffs. Stoff aus früheren Themen, der in ihr vorkommt, ist dort
   Handwerkszeug und muss nicht angekreuzt sein. Beispiel: ein Doppelbruch mit Sinus und Kosinus gehört zu den trigonometrischen
   Funktionen, die Doppelbrüche sind dort Handwerkszeug. Eine Aufgabe darf in zwei Themen stehen: Gleichungen mit Sinus kommen unter
   „Gleichungen“ und unter „Trigonometrische, Arkus- und Hyperbelfunktionen“ dran.
6. **Fortschritt bleibt:** Ein Thema behält die Id seiner bisherigen Tätigkeit, wenn es deren Hauptteil übernimmt (Bruchrechnung
   `brueche`, Gleichungen `umstellen`, Umkehrfunktionen `funktionen`, Grenzwerte von Funktionen `grenzwerte`, Ableitungsregeln
   `ableiten`, Kurvendiskussion `untersuchen`, Vektorrechnung `vektoren`, Geraden und Ebenen `geraden`, Matrizen `matrizen`). Gelöste
   Aufgaben, Stufe und Auswahl bleiben dort. Neue Themen übernehmen beim ersten Öffnen die Stufe der bisherigen Tätigkeit, alle
   Unterthemen angekreuzt. Alte Adressen gelten weiter (auch die von Lesezeichen und Links in der App).
7. **Stufen:** weiter fünf, nach Verschachtelung. Jedes Thema beschreibt seine Stufen selbst (was in diesem Thema in Stufe 1 bis 5
   drankommt). Unterthemen, die es erst ab einer Stufe gibt, stehen blass mit „erst ab Stufe 4“ (wie heute).
8. **Für die Klausur ändert sich nichts:** Klausur-Karte, Klausur-Überblick, Klausuraufgaben, Probeklausuren und Wiederholen bleiben
   und sind in jedem Schritt spielbar. „Bausteine üben“ im Klausur-Überblick führt zum passenden Thema.

## Die Seiten (siehe Entwurf)

- **Seite von Mathe:** oben die Klausur-Karte wie heute. Unter „Üben“ die sieben Gebiete als Kacheln in der Reihenfolge von Skript und
  Lehrbuch; jede Kachel nennt ihre Themen, „4 von 7 Themen“ und ihre Klausuraufgaben („Klausuraufgaben 1 bis 3“). Gebiete ohne Thema
  mit Aufgaben (Grundlagen, Integralrechnung) stehen blass mit „kommt noch“ an ihrem Platz, damit die Reihenfolge der des Buchs
  entspricht. Darunter „Themen mischen“, unter „Nachlesen“ die Lernkarten.
- **Seite eines Gebiets:** die Themen als Kacheln mit Name, was drankommt und „5 Stufen · 6 Unterthemen · 42 gelöst“; kommende blass
  mit „kommt noch“ und, wenn es Aufgaben dazu schon in einem anderen Thema gibt, wo („Partialbrüche bis dahin in Bruchrechnung, Stufe
  5“). Darunter „Klausuraufgaben aus diesem Gebiet“ mit Punkten, je eine Kachel zum Üben. Ein Gebiet ohne eigene Klausuraufgabe sagt
  das in einem Satz (Algebra steckt in jeder Klausuraufgabe).
- **Seite eines Themas:** wie heute die Seite einer Tätigkeit (Was soll drankommen? mit Gruppen, „Alle“, „Keine“, „nur“; Wie
  verschachtelt? mit Beispiel aus der Auswahl; geführt oder frei; Knopf zum Üben; Lernkarten). Neu: eine Zeile „Kommt noch: …“ für
  Unterthemen der Gliederung, die fehlen; eine Kachel „Klausuraufgabe N üben“, wenn das Thema zu einer gehört; ein Satz, wenn Aufgaben
  auch in einem anderen Thema drankommen. „Zurück“ führt zum Gebiet.
- **Themen mischen:** wie in Chemie: Stufe wählen, Themen nach Gebieten ankreuzen (Unterthemen aufklappbar, dieselbe Auswahl wie auf
  der Seite des Themas), gemischt üben; über jeder Aufgabe steht ihr Thema, Fortschritt und Fehler zählen beim Thema.
- **Klausuraufgaben über zwei Themen** (Aufgabe 2: Graph ablesen bei Schwingungen, Arkustangens und e-Funktion; Aufgabe 7: erst
  einsetzen und kürzen, dann L’Hospital): „Bausteine üben“ mischt die beiden Themen wie in Werkstoffkunde.

## Was wohin kommt

Heutige Tätigkeiten: TU Terme umformen, GL Gleichungen lösen, FK Funktionen, GW Grenzwerte, AB Ableiten, UN Funktion untersuchen, VE
Vektoren, GE Geraden und Ebenen, MA Matrizen und Gleichungssysteme; dahinter der heutige Baustein. „ab 4“: erst ab Stufe 4. KA:
Klausuraufgabe. Neue Ids bekommen die Themen erst beim Bauen (Muster: kurz, deutsch, ohne Umlaute).

**Grundlagen** (neues Gebiet, neue Id; die Id `grundlagen` gehört seit M13 Schritt 5c-1 zur Algebra)

| Thema | Unterthemen | KA |
| --- | --- | --- |
| Mengen und Zahlenbereiche | kommt noch | |
| Summen- und Produktzeichen, Fakultät | kommt noch (Teleskopsummen bis dahin in Bruchrechnung, Stufe 5) | |
| Trigonometrie | kommt noch | |

**Algebra** (Id `grundlagen`)

| Thema | Unterthemen | KA |
| --- | --- | --- |
| Bruchrechnung (`brueche`) | Zahlenbrüche · Bruchterme mit Produkten · Bruchterme mit Summen: ausklammern, binomische Formeln (ab 3) · Bruchterme zerlegen (ab 4) · Summe und Differenz dritter Potenzen (5) · Doppelbrüche; Gruppe „Aus späteren Kapiteln“, nur Stufe 5: Partialbruchzerlegung, Teleskopsummen, Brüche mit komplexen Zahlen (alles TU) | |
| Potenzen und Wurzeln | Potenzgesetze · Wurzelgesetze · Brüche mit Wurzeln (5) (TU) | |
| Logarithmen | Logarithmengesetze · Brüche mit e und ln (ab 4) (TU) | |
| Termumformungen | kommt noch (siehe „Danach“; Partialbruchzerlegung bis dahin in Bruchrechnung, Stufe 5) | |
| Gleichungen (`umstellen`) | alles aus GL, benannt nach der Art der Gleichung: lineare Gleichungen · Bruchgleichungen · Wurzelgleichungen · Potenzgleichungen · Exponentialgleichungen · Logarithmusgleichungen · quadratische Gleichungen · Gleichungen mit Winkelfunktionen · Gleichungen mit Hyperbelfunktionen; Gruppe „Formeln aus späteren Kapiteln“, nur Stufe 5: Ableitungen, Integrale, Summen und Reihen, Grenzwerte, Differentialgleichungen, Determinanten, komplexe Zahlen, Vektoren | |
| Ungleichungen und Beträge | kommt noch (Ungleichungen für Definitionsbereiche gibt es unter Grundbegriffe) | |
| Komplexe Zahlen | kommt noch (erste Aufgaben in Bruchrechnung und Gleichungen, Stufe 5) | |

**Funktionen** (Id `funktionen-graphen`)

| Thema | Unterthemen | KA |
| --- | --- | --- |
| Grundbegriffe | Definitionsbereich und Wertemenge (FK `bereiche`); kommt noch: Monotonie, Symmetrie, Verkettung, Verschieben und Strecken | |
| Umkehrfunktionen (`funktionen`) | Umkehrfunktion bilden (FK `umkehr`) · Definitions- und Wertebereich (FK `bereiche`, auch unter Grundbegriffe) | 3 |
| Polynome und gebrochen-rationale Funktionen | Funktion: gebrochen-rational (UN `gebrochen`); Fragen: Definitionsbereich und Lücken · Nullstellen mit Ordnung · Vorzeichen · Asymptoten und Randverhalten · Skizze; kommt noch: Polynome allein (Horner-Schema, Linearfaktoren) | 1 |
| Exponential- und Logarithmusfunktionen | e-Funktion am Graphen ablesen (aus FK `ablesen`); kommt noch: weitere Aufgaben zu e- und ln-Funktion | 2 |
| Trigonometrische, Arkus- und Hyperbelfunktionen | Graphen: Schwingungen ablesen, Arkustangens ablesen (aus FK `ablesen`) · Terme: mit Winkelfunktionen (ab 4), mit Hyperbelfunktionen (5) (TU) · Gleichungen: mit Winkelfunktionen, mit Hyperbelfunktionen (GL, auch unter Gleichungen) | 2 |

**Grenzwerte und Stetigkeit** (neues Gebiet, neue Id)

| Thema | Unterthemen | KA |
| --- | --- | --- |
| Grenzwerte von Funktionen (`grenzwerte`) | Einsetzen, kürzen und erweitern (GW `kuerzen`) · Grenzwerte mit Bruchtermen (5) (TU `grenzwert`) | 7 |
| Einseitige Grenzwerte und Pole | einseitige Grenzwerte an Polstellen (GW `einseitig`) | |
| Stetigkeit | kommt noch (später auch Folgen und Reihen) | |

**Differentialrechnung** (Id `differentialrechnung`)

| Thema | Unterthemen | KA |
| --- | --- | --- |
| Ableitungsregeln (`ableiten`) | alles aus AB (Funktionen und Regeln wie heute) · Differenzenquotient (5) (TU `diffquot`) | 4 |
| Regel von L’Hospital | L’Hospital (GW `hospital`) · unbestimmte Ausdrücke: null mal unendlich, unendlich minus unendlich, eins hoch unendlich (GW `umformen`) | 7 |
| Tangenten und Linearisierung | Funktionen: Polynome, gebrochen-rational, mit e-Funktion; Frage: Tangenten (UN); kommt noch: Linearisierung | 5 |
| Kurvendiskussion (`untersuchen`) | Funktionen: mit e-Funktion, mit ln; Fragen: Definitionsbereich und Lücken · Nullstellen · Asymptoten und Randverhalten · Monotonie und Extrema · Krümmung und Wendepunkte · Wertemenge und globale Extrema · Skizze (UN) | 6 |

**Integralrechnung** (Id `integralrechnung`): Stammfunktionen und Integrationsregeln · Bestimmte Integrale und Flächen, beide kommt
noch (kein Stoff der Klausur MB1).

**Lineare Algebra und analytische Geometrie** (Id `lineare-algebra`)

| Thema | Unterthemen | KA |
| --- | --- | --- |
| Vektorrechnung (`vektoren`) | alles aus VE (Rechnen und Länge, Skalarprodukt und Winkel, Projektion, Kräfte, Kreuzprodukt, Spatprodukt, Linearkombination und Basis) | 9 |
| Geraden und Ebenen (`geraden`) | alles aus GE | 11 |
| Matrizen (`matrizen`) | Matrizen rechnen · Inverse Matrix · Matrizengleichungen (MA) | 8, 12 |
| Determinanten | Determinanten (MA `determinante`) | 13 |
| Lineare Gleichungssysteme | Gauß-Verfahren · Einsetzen, Gleichsetzen, Addieren · Cramersche Regel · Gleichungssysteme mit Parameter (MA) | 10 |

Zusammen: 29 Themen, davon 20 mit Aufgaben und 9 „kommt noch“. Keines der 9 ist Stoff einer der 13 Klausuraufgaben.

## Grenzen

- **Vorlagen nur in Stufe 5** (Partialbrüche, Teleskopsummen, komplexe Zahlen in Brüchen; Formeln aus späteren Kapiteln beim Umstellen)
  bleiben in ihrem bisherigen Thema, solange das Thema ihres Kapitels keine eigenen Aufgaben in allen Stufen hat; sonst gäbe es Themen,
  die nur in Stufe 5 spielbar sind. Sie wandern, sobald das Thema gebaut wird (z. B. Partialbrüche mit „Termumformungen“).
- **Bruchrechnung behält ihre Stufen nach Stoff** (Zahlen, Produkte, Summen, Zerlegen, Profi), wie seit M13 Schritt 5c-1; Stufen nach
  Verschachtelung kommen mit eigenen Aufgaben je Unterthema (Vorgemerkt aus M13, unten).
- **Abwechslung:** Kleinere Themen haben weniger Formen je Stufe als die großen Tätigkeiten. Der Test der Abwechslung läuft danach je
  Thema und Stufe; ein Thema unter den Kennzahlen aus M2b steht hier mit seinen Zahlen und bekommt eigene Aufgaben.
- **„Graph ablesen“ wird geteilt** in Schwingungen, Arkustangens und e-Funktion (Schritt 4). Alte Aufgabennummern dieses Bausteins
  können danach eine andere Aufgabe zeigen; die Klausuraufgabe 2 ändert sich nicht.

## Technik (kurz)

- Ein Thema im Katalog (`catalog.ts`) bekommt seine Quellen: je Quelle die bisherige Tätigkeit (deren Rechenteil die Aufgaben
  baut), die angebotenen Bausteine (Unterthemen) und das Handwerkszeug. Ohne Angabe ist ein Thema wie heute seine eigene Quelle mit
  allen Bausteinen. Die Mengen von Bausteinen je Stufe (`blockCombos`) rechnet der Katalog aus den Quellen aus.
- Die Rechenteile mit Aufgaben aus mehreren Bausteinen (Terme umformen, Gleichungen lösen) bekommen beim Ziehen einer Aufgabe zusätzlich
  das Handwerkszeug („mindestens ein Unterthema, sonst nur Handwerkszeug“); die anderen brauchen das nicht, weil dort jede Aufgabe
  genau einen Baustein hat oder alle Bausteine im selben Thema liegen.
- Ein Thema mit mehreren Quellen zieht zuerst eine Quelle (gewichtet nach der Zahl ihrer Aufgaben in der Auswahl), dann darin eine
  Aufgabe, wie „Themen mischen“ in Chemie. Dasselbe Verfahren trägt später „Themen mischen“ für Mathe.
- Fortschritt, Stufe, Auswahl, Fehler und Runden zählen beim Thema. Lernkarten bekommen je Thema einen Ordner; jede Karte steht in genau
  einem Thema (Test).
- Tests: keine Aufgabe ohne Thema; jedes Thema mit Aufgaben in jeder angebotenen Stufe; Unterthemen und Kästchen passen zu den
  Aufgaben; alte Adressen führen zum richtigen Thema; Browser-Tests gehen die Wege über die Gebiete.

## Schritte

Jeder Schritt lässt sich einzeln ausprobieren; nach jedem ist die App vollständig spielbar. Aufwand in Claude in Klammern.

1. **M14-1 Seiten nach Gebieten** („Hoch“) ✓ **fertig 04.12.2026**: Seite von Mathe mit den sieben Gebieten wie im Entwurf, Seiten der
   Gebiete mit Themen und Klausuraufgaben, kommende Themen und Gebiete blass mit „kommt noch“. Die neun Tätigkeiten stehen vorerst als
   Themen in ihren Gebieten (Grenzwerte zieht ins neue Gebiet „Grenzwerte und Stetigkeit“, „Funktion untersuchen“ bleibt in der
   Differentialrechnung); „Zurück“ von einem Thema führt zum Gebiet. Themen, die erst ein späterer Schritt baut, stehen schon blass an
   ihrem Platz mit „Bis dahin in …“ (z. B. Potenzen und Wurzeln: „Bis dahin in Terme umformen“).
2. **M14-2 Themen als Auswahl von Bausteinen; lineare Algebra geteilt** („Hoch“) ✓ **fertig 04.12.2026**: Quellen im Katalog, neue
   Themen mit eigener Seite, Stufe und Auswahl, alte Adressen, Klausur-Überblick verweist auf Themen. Erste Teilung: „Matrizen und
   Gleichungssysteme“ wird Matrizen, Determinanten und Lineare Gleichungssysteme; „Vektoren“ heißt „Vektorrechnung“. Bis M14-7 teilen sich
   die drei Themen den Lernkarten-Ordner „Matrizen und Gleichungssysteme“ und die Liste der typischen Fehler; gelöste Aufgaben von früher
   zählen weiter bei Matrizen (ein Versuch speichert seinen Baustein nicht).
3. **M14-3 Grenzwerte und Kurven** („Hoch“) ✓ **fertig 05.12.2026**: Grenzwerte wird Grenzwerte von Funktionen, Einseitige Grenzwerte
   und Pole, Regel von L’Hospital; „Funktion untersuchen“ wird Polynome und gebrochen-rationale Funktionen (Gebiet Funktionen), Tangenten
   und Linearisierung, Kurvendiskussion. Klausuraufgabe 7 übt zwei Themen gemischt. Die Themen teilen sich Bausteine (die Fragen und
   „Mit e-Funktion“); welches Thema eine Aufgabe übt, sagt ihre Nummer („tangenten.3-47“, „diskussion.5-304“). Was noch fehlt, nennt die
   Seite des Themas unter „Kommt noch“ (Horner-Schema, Linearisierung). Die Mischung für Aufgabe 7 nutzt „Themen mischen“ ohne Kachel;
   die Kachel kommt mit M14-6.
4. **M14-4 Funktionen** („Extra hoch“) ✓ **fertig 07.12.2026**: Grundbegriffe, Umkehrfunktionen, Exponential- und Logarithmusfunktionen, Trigonometrische,
   Arkus- und Hyperbelfunktionen (vorerst nur mit den Graphen); „Graph ablesen“ geteilt in Schwingungen, Arkustangens und e-Funktion;
   Klausuraufgabe 2 übt zwei Themen gemischt. Umgesetzt: drei Bausteine `ablesen` (nur Schwingungen, alte Nummern unverändert),
   `arkustangens` (ab Stufe 3, etwa 30 % neben den Schwingungen) und `exponential` (neu in allen fünf Stufen: Stufe 1 Asymptote und Wert
   bei x = 0, Stufe 2 dazu Verdopplung, ab Stufe 3 auch unter der Asymptote, Stufe 4 wie die Klausur, Stufe 5 mit e-Form und manchmal
   ohne eigene Frage zu Asymptote oder Startwert). Grundbegriffe hat bisher nur „Definitionsbereich und Wertemenge“ (gemeinsam mit
   Umkehrfunktionen, nur geführt), der Rest steht unter „Kommt noch“. Abwechslung je 200 Aufgaben: Schwingungen 189 bis 192 Formen
   (höchstens 1,5 %), Exponentialfunktion 111 bis 152 (höchstens 2,5 %); der Arkustangens allein erreicht die Kennzahl nicht (Stufe 3:
   50 Formen, 4 %; Stufe 4 und 5: etwa 80), im Thema gemischt mit den Schwingungen aber schon (der Test misst die Mischung 140 zu 60).
5. **M14-5a Algebra** („Extra hoch“) ✓ **fertig 18.12.2026**: Handwerkszeug beim Ziehen der Aufgaben; „Terme umformen“ wird Bruchrechnung, Potenzen und
   Wurzeln, Logarithmen; „Gleichungen lösen“ heißt „Gleichungen“, Unterthemen nach der Art der Gleichung. So gebaut:
   - **Handwerkszeug** (`fitsSource` in `catalog.ts`, `CourseSource.tools`): Eine Aufgabe passt zu einem Thema, wenn mindestens einer ihrer
     Bausteine zum Thema gehört, alle diese angekreuzt sind und die übrigen Handwerkszeug sind. Potenzen und Wurzeln hat die Bruchrechnung
     als Handwerkszeug, Logarithmen die Bruchrechnung und Potenzen und Wurzeln. So steht jede Menge von Bausteinen aus „Terme umformen“
     in genau einem Thema (Test), keine Aufgabe geht verloren. Gleichungen braucht in 5a kein Handwerkszeug (alle Bausteine im selben
     Thema); das kommt mit 5b, wenn die Gleichungen mit Winkelfunktionen zur Trigonometrie gehen.
   - **Gäste bis 5b** (`CourseSource.guests`): Terme mit Winkel- und Hyperbelfunktionen, Grenzwerte und Differenzenquotienten bleiben bis
     M14-5b in der Bruchrechnung (Stufe 4 und 5) und dürfen Brüche mit Wurzeln, e und ln dabeihaben; Partialbrüche, Teleskopsummen und
     Brüche mit komplexen Zahlen gehören laut Tabelle zur Bruchrechnung.
   - Bausteine mit eigener Engine (Potenz-, Wurzel-, Logarithmengesetze) behalten ihre Nummern („potenzgesetze.2-4711“); alte Adressen unter
     „Terme umformen“ führen zum neuen Thema. Neue Themen übernehmen die Stufe von „Terme umformen“, bis man selbst eine wählt. Typische
     Fehler je Thema nach Vorsilben (`frac-` Bruchrechnung, `pot-`/`wg-` Potenzen und Wurzeln, `log-` Logarithmen); der Lernkarten-Ordner
     „Terme umformen“ bleibt bis M14-7 gemeinsam, „Gezielt üben“ auf einer Karte führt zum Thema des Fehlers.
   - **Abwechslung** je 200 Aufgaben, gemessen ohne Zufall wie in M2b (je Baustein mit eigener Engine die Aufgaben 1, 2, 3 …, die Brüche
     gleichmäßig aus dem Verzeichnis, Anteile wie beim Ziehen): Bruchrechnung 162 bis 197 Formen (höchstens 3 %), Potenzen und Wurzeln
     Stufe 1 bis 4 163 bis 187 (höchstens 2 %), Logarithmen Stufe 1 bis 4 140 bis 183 (höchstens 2,5 %). **Unter den Kennzahlen:**
     Potenzen und Wurzeln Stufe 5 (167 Formen, häufigste 3,5 %: die Brüche mit Wurzeln haben wenige Formen) und Logarithmen Stufe 5
     (140 Formen, häufigste 10 %: die Brüche mit e und ln allein sind in Stufe 5 meist kurze Kürzaufgaben wie
     $\frac{e^{2x} - 3e^x}{e^x}$). Beide bekommen eigene Aufgaben (vorgemerkt in docs/ROADMAP.md); bis dahin verhindert das Ziehen
     dieselbe Form unter den letzten zehn Aufgaben.
6. **M14-5b Themen aus mehreren Quellen** („Extra hoch“): Trigonometrische Funktionen bekommen Terme und Gleichungen dazu, Grenzwerte
   von Funktionen die Grenzwerte mit Bruchtermen, Ableitungsregeln den Differenzenquotienten. Danach steht jedes Unterthema der Tabelle
   oben an seinem Platz.
7. **M14-6 Themen mischen** („Hoch“): Kachel und Seite wie in Chemie, mit den Themen aller Gebiete.
8. **M14-7 Lernkarten und Fortschritt nach Themen** („Hoch“): Lernkarten nach Gebieten und Themen geordnet, Seite „Fortschritt“ nach
   Gebieten und Themen, „Weitermachen“ auf der Startseite mit dem Namen des Themas.
9. **M14-8 Abschluss** („Hoch“): alle Namen gegen Skript und Lehrbuch prüfen, Prüfung aus mehreren Blickwinkeln (Ende des
   Meilensteins), gefundene Fehler beheben, Doku.

## Danach: Themen mit „kommt noch“ füllen

Nicht Teil dieser Freigabe; jedes Thema bekommt vor dem Bauen einen kurzen eigenen Plan. Keines ist Klausurstoff, deshalb nach den
Klausuren, außer der Nutzer will es früher. Vorschlag für die Reihenfolge: Termumformungen (eigene Aufgaben in allen Stufen:
ausmultiplizieren, binomische Formeln, faktorisieren, Polynomdivision, Partialbruchzerlegung; siehe „Vorgemerkt aus M13“), Ungleichungen
und Beträge, Komplexe Zahlen, Grundlagen (Mengen, Summenzeichen, Trigonometrie am Dreieck und Einheitskreis), Grundbegriffe vervollständigen,
Polynome allein, Linearisierung, Stetigkeit, Integralrechnung. Das deckt sich mit M9 (weitere Themen aus MB1), das dann in diese
Themen geht.

## Offene Fragen an den Nutzer

Keine (beantwortet am 02.12.2026).

## Antworten des Nutzers (02.12.2026)

1. **Freigabe:** „Freigabe“. Plan und Entwurf passen so (sieben Gebiete als Kacheln, Themen ohne Aufgaben blass mit „kommt noch“ an
   ihrem Platz, Schritte in dieser Reihenfolge).

## Vorgemerkt aus M13

- **Nachtrag Tangenten aus der GitHub-Fassung von M13 Schritt 7b** ✓ **fertig (18.12.2026)**, so gebaut: siehe unten. (Rückweg zu GitHub am 17.12.2026, Entscheidung des
  Nutzers; kleiner eigener Schritt, „Hoch“, jederzeit zwischen zwei Schritten von M14): Während der Sperre wurde 7b auf GitHub
  ein zweites Mal gebaut (Merge von #239, `1c0d753`, in der Geschichte von `main` erreichbar); es gilt die Fassung vom PC.
  Aus der GitHub-Fassung übernehmen, was am PC fehlt, mit Tests, Katalogbeispielen, Texten und Lernkarten nach den üblichen Regeln:
  - „Tangente durch einen Punkt“ auch an kubischen Polynomen (eine ganzzahlige Lösung, der Rest ein Faktor ohne Nullstelle), an
    gebrochen-rationalen Funktionen schon ab Stufe 3 (am PC erst ab 4) und an e-Formen ($P$ auf der Asymptote von
    $A\,e^{kx} + c$; $(ax^2 + bx + c)\,e^{kx}$ durch einen Punkt der $x$-Achse).
  - Fehlerregeln (Namen der GitHub-Fassung in `curve/curveErrorRules.ts`): nur der Berührpunkt liege auf der Tangente
    (`unt-tan-q-only-b`), Koordinaten von $P$ vertauscht (`unt-tan-p-xy`), nur eine Tangente durch $P$ angegeben
    (`unt-tan-p-one`), Steigung an der Stelle von $P$ statt an der Berührstelle (`unt-tan-p-slope`), parallele mit waagrechten
    Tangenten verwechselt (`unt-tan-par-zero`), $f'(x) = 0$ statt $f'(x) = g'(x)$ gelöst (`unt-tan-par-only-f`), eine Lösung von
    $f'(x) = g'(x)$ vergessen (`unt-tan-par-missing`), nicht durch die Zahl vor $x$ geteilt (`unt-tan-par-divide`), nach $a$
    statt nach $x$ abgeleitet (`unt-tan-a-wrt`). Prüfen, ob die PC-Fassung „Klammer beim Einsetzen von $P$ vertauscht“
    (`unt-tan-p-order`) schon unter anderem Namen hat; die GitHub-Fassung hat dazu eine eigene Lernkarte zu Tangenten mit Parameter.
  - In der Klausuraufgabe 5 nichts doppelt: Was die PC-Fassung schon kann, bleibt, wie es ist.
  - **So gebaut (18.12.2026):** „Tangente durch einen Punkt“ ab Stufe 4 bei Polynomen zu 40 % (Stufe 5: 60 %) mit Grad 3 und bei
    e-Funktionen ebenso oft mit $(ax^2 + bx + c)\,e^{kx}$ und $P$ auf der $x$-Achse: Die Gleichung für $x_0$ hat genau eine ganze
    Lösung; der Rechenweg rät sie (Teiler der Zahl ohne $x_0$) bzw. klammert $x_0$ aus, teilt durch den Linearfaktor und zeigt mit der
    Diskriminante, dass der Rest keine Nullstelle hat. Aufgaben mit sehr hohem Bild (Kurve fällt am Rand steil ab, $P$ und Berührpunkt in
    einem schmalen Streifen) werden verworfen. $A\,e^{kx} + c$ mit $P$ auf der Asymptote gab es am PC schon. Gebrochen-rational ab Stufe 3.
    Alle neun Fehlerregeln, dazu `unt-tan-p-order` (fehlte am PC). Parallele Tangenten: In Stufe 3 hat etwa jede dritte Aufgabe mit
    Polynomen nur eine Stelle (dort kommt „nicht durch die Zahl vor $x$ geteilt“ vor); bei parallelen Tangenten heißt „eine Lösung
    vergessen“ jetzt `unt-tan-par-missing`. Neue Lernkarte „Tangente mit Parameter: $a$ so wählen“ mit `unt-tan-a-wrt` und
    `unt-tan-param-solve` (vorher auf der Karte „Tangente durch einen gegebenen Punkt“). Klausuraufgabe 5 nutzt die Aufgaben der
    Tätigkeit und bekommt die neuen Formen und Fehler dadurch mit; nichts doppelt.
- **Terme umformen** (M13 Schritt 5c-1): Die Bausteine gibt es, aber die Stufen bringen noch Stoff (Stufe 1 Zahlenbrüche bis Stufe 5
  alles), und ein einzelner Baustein aus Stufe 5 hat wenige Formen (Differenzenquotienten 2, Hyperbelfunktionen 12 unter 200).
  Hier: eigene Aufgaben je Baustein in allen Stufen (wie M6 Schritt 4 beim Umstellen), danach Stufen nach Verschachtelung mit den
  Namen der anderen Tätigkeiten.
