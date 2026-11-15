# Technische Mechanik 1: Aufgabenarten, Rechenschemata, Konventionen

Stand: 15.11.2026 (am 15.11.2026 Seite für Seite gegen alle Unterlagen geprüft, Protokoll am
Ende unter „Prüfung vom 15.11.2026“). Der Nutzer hat am 12.11.2026 die Unterlagen zu
„Technische Mechanik 1“ hochgeladen: acht Skripte (Kapitel 1 bis 8: Einführung, Grundlagen,
zentrales ebenes Kräftesystem, allgemeines ebenes Kräftesystem, ebene Tragwerke,
räumliche Statik, Schwerpunkte, Schnittgrößen) und die Übungsblätter 9 bis 19. Blatt 8
steht am Ende des Skripts zu Kapitel 3; die Blätter 11 bis 17 stehen zusätzlich am Ende
der Skripte zu Kapitel 4 bis 8.
Die Unterlagen liegen nicht im Repo (Urheberrecht, siehe CLAUDE.md). Hier steht in
eigenen Worten, **welche Arten** von Aufgaben es gibt, **nach welchem Schema** man
sie löst, welche **Fehler** naheliegen und **welche Schreibweisen** die App genauso
übernehmen muss. Aufgaben entstehen später immer aus der Engine mit eigenen Zahlen
und eigenen Bildern; Skizzen aus Skript und Lehrbuch werden nie nachgezeichnet.

Am 13.11.2026 kamen 135 Fotos des Lehrbuchs „Technische Mechanik 1 (Statik)“ des
Nutzers dazu (ganzes Buch: Kapitel 1 bis 9 und Anhang). Was das Buch ergänzt, steht im
Abschnitt „Lehrbuch“ und bei Reibung; Inhalte, die nur im Buch stehen, sind so markiert.

Grundlage für M11 (Plan mit Entwurf: [PLAN-M11.md](PLAN-M11.md), Spur C). In der Spalte
„Fehler“ steht (S), wenn das Skript selbst davor warnt; alle anderen sind aus dem
Stoff naheliegend vermutet.

## Was in den Unterlagen fehlt

- **Reibung (Kapitel 9):** Die Gliederung jedes Skripts kündigt Kapitel 9 an (Haftung,
  Gleitreibung, Coulombsches Gesetz, Seilhaftung und Seilreibung, Aufgaben); das Skript
  liegt aber nicht vor, nur die Blätter 18 und 19 (Abschnitte 9.4 und 9.5). **Geklärt seit
  13.11.2026:** Maßstab ist Kapitel 9 des Lehrbuchs (Haftung, Reibung, Haftungswinkel,
  Seilhaftung und Seilreibung). Gestapelte Körper, Fahrzeuge mit Achslasten, Backenbremse
  und Bandbremse mit Handkraft null stehen nur auf den Blättern, nicht im Buch; die Engine
  leitet sie selbst her. Zahlenwerte für Reibzahlen nimmt die App aus einer frei
  zugänglichen Tabelle, nicht aus dem Buch.
- **Lösungen:** Die meisten Blätter haben keine. „Lösungsstellen“ (nur die Ziffernfolge des
  Ergebnisses ohne Komma und Einheit, bei Blatt 9 auf drei Ziffern gerundet) haben Blatt 9,
  12 (Übung 1 bis 3), 16 und 19; nachgerechnet (Blätter 9 und 19, Teile von 16) stimmen sie.
  Sie zeigen weder Vorzeichen noch,
  zu welcher Größe sie gehören, und ihre Reihenfolge passt nicht immer zu den Teilaufgaben.
  Blatt 18 hat einen Lösungshinweis zu einer Aufgabe; Blatt 17 gibt bei zwei Aufgaben die
  Lagerreaktionen als Zwischenwerte. Bei Blatt 19 stehen die Angaben der ersten Übung nur
  in einem Kommentar der PDF-Datei (beim Drucken unsichtbar).
- **Übungsblätter 1 bis 7** werden in keiner Unterlage erwähnt; Blatt 8 steht im Skript zu
  Kapitel 3. Das Skript zu Kapitel 7 nennt ein „Beiblatt zum Übungsblatt 16“ mit Tafeln der
  Grundflächen, das nicht vorliegt (vermutlich dieselbe Tabelle wie im Skript).
- **Keine Altklausur** und keine Formelsammlung der Vorlesung (keine Unterlage erwähnt eine).
  Klausurniveau und Punkteverteilung sind noch unbekannt; laut Modulhandbuch 90 Minuten.
- Auf Blatt 17 (Aufgabe 2) stehen die gegebenen Lagerwerte als Beträge mit handgezeichneten
  Pfeilen, auf der passenden Skriptseite dieselben Werte mit Vorzeichen „bezogen auf das
  Koordinatensystem“ ($z$ nach unten, $M$ positiv um $y$). Nachgerechnet beschreiben beide
  dieselben Kräfte; Aufgabe 4 desselben Blatts nutzt die Angabe mit Vorzeichen. Lehre für
  die App: Jede Lagerreaktion steht mit ihrer eingezeichneten Bezugsrichtung da, nie als
  nackte Zahl.

## Konventionen, die die App genauso verwenden muss

**Koordinaten und Drehsinn**
- Ebene Statik (Kapitel 3 bis 5): $x$ nach rechts, $y$ nach oben. Momente gegen den
  Uhrzeigersinn sind positiv. Erster Schritt jeder Rechnung: Koordinatensystem und
  Drehsinn festlegen.
- Winkel $\alpha$ einer Kraft wird gegen den Uhrzeigersinn ab der $x$-Achse gemessen:
  $F_x = F\cos\alpha$, $F_y = F\sin\alpha$, $F = \sqrt{F_x^2 + F_y^2}$. Skript, Blätter und
  Lehrbuch geben Winkel aber meist zur Waagrechten, zur Senkrechten oder zu einer Wand an
  (dann z. B. $F_x = F\sin\alpha$); die App übt beides (Fehlerregel „sin und cos vertauscht“).
- Moment einer Kraft um $A$ in der Ebene: $M^{(A)} = (x - x_A)F_y - (y - y_A)F_x$.
  Die App schreibt das Moment **um** einen Punkt mit hochgestelltem Punkt ($M^{(A)}$, wie
  das Lehrbuch) und das Einspannmoment **im** Lager $A$ als $M_A$, damit beides nicht
  verwechselt wird. Das ist eine bewusste Abweichung vom Skript, das $M_A$, $M_{iA}$ (Moment
  der $i$-ten Kraft um $A$) und $M_{RA}$ schreibt; die Lernkarte nennt beide Schreibweisen.
- Räumlich (Kapitel 6): rechtshändiges $x$-$y$-$z$-System (Rechtsschraube), oft gedreht
  gezeichnet, auf manchen Blättern ganz ohne Achsenkreuz (dann zuerst eins festlegen).
  Moment um $A$: $\vec M^{(A)} = \vec r_A \times \vec F$, immer in dieser Reihenfolge; $\vec r_A$
  ist im Skript der Vektor **von $A$ zum Angriffspunkt**. Im Lehrbuch ist $\vec r_A$ der
  Ortsvektor von $A$, dort heißt es $(\vec r_P - \vec r_A) \times \vec F$. Komponenten:
  $M_x = yF_z - zF_y$, $M_y = zF_x - xF_z$, $M_z = xF_y - yF_x$ (um $A$ mit den
  Koordinatendifferenzen); eine Komponente ist positiv, wenn sie, von der Spitze der Achse
  aus gesehen, gegen den Uhrzeigersinn dreht. Richtungswinkel $\alpha$, $\beta$, $\gamma$ zu
  den drei Achsen mit $\cos^2\alpha + \cos^2\beta + \cos^2\gamma = 1$.
- **Schnittgrößen (Kapitel 8): $x$ entlang der Balkenachse, $z$ nach unten**, $y$ aus der
  Zeichenebene zum Betrachter (Rechtssystem). Das weicht von Kapitel 3 bis 5 ab; die App
  muss das je Aufgabe sichtbar machen (Achsenkreuz im Bild). Momente sind auch hier in der
  Ansicht gegen den Uhrzeigersinn positiv; positives $M$ dreht am linken Teil gegen, am
  rechten Teil mit dem Uhrzeigersinn. Lässt man $x$ nach links laufen (Lehrbuch), zeigt $y$
  in die Ebene, und nur $Q$ wechselt das Vorzeichen.

**Bezeichnungen**
- Kräfte $F$, $F_1, F_2, \ldots$; Resultierende $F_R$; Gewichtskraft $F_G$;
  resultierendes Moment um $A$: $M_R^{(A)}$ (Skript: $M_{RA}$, um den Ursprung $O$: $M_{RO}$);
  Einzelmoment $M_0$; Streckenlast $q$ bzw. $q_0$, ihre Resultierende $F_q$ (Skript
  Kapitel 7: $F_R$); Flächenlast $p(x, y)$. Momente in N·m bzw. kN·m (N vor m, nicht mN).
- Lagerreaktionen nach dem Punkt benannt: $F_{Ax}$, $F_{Ay}$ (Festlager), $F_B$
  (Loslager, Pendelstütze), $M_A$ (Einspannung); im Gelenk $G$: $F_{Gx}$, $F_{Gy}$ (Skript
  Kapitel 2 benennt Gelenkkräfte auch nach dem Teil, $F_{1x}$). In Kapitel 8 heißen die
  Komponenten $F_{Ax}$, $F_{Az}$ (dort steht $z$ senkrecht), bei nur senkrechten Lasten kurz
  $F_A$, $F_B$; beim Rahmen rechnet das Skript die Lager in einem globalen System mit Strich
  ($F_{Bx'}$, $F_{Bz'}$). Räumlich: $F_{Ax}$, $F_{Ay}$, $F_{Az}$, $M_{Ax}$, $M_{Ay}$, $M_{Az}$.
  $F_A$ steht in der App nur für Lagerkräfte; Lasten heißen $F$, $F_1$, … (die Blätter
  mischen das). Kontakt: Normalkraft $F_N$ senkrecht zur Fläche, Tangentialanteil $F_T$,
  ganze Kontaktkraft $F_K = F_N + F_T$; $\vec F_{12}$ ist die Kraft auf Körper 1 **von**
  Körper 2.
- Stabkräfte im Fachwerk: im Skript uneinheitlich ($F_i$ oder $S_i$). Vorschlag für
  die App: $S_1, S_2, \ldots$ (auch Pendelstützen und Seile: $S$); Knoten mit römischen
  Zahlen (Skript und Blätter auch Großbuchstaben), Stäbe arabisch; Winkel mit der
  Stabnummer als Index ($\alpha_1$).
- Schnittgrößen $N$, $Q$, $M$ als Funktionen $N(x)$, $Q(x)$, $M(x)$; räumlich $N$,
  $Q_y$, $Q_z$, $M_T$ (Torsionsmoment), $M_y$, $M_z$.
- Reibung: $\mu_0$ für Haften, $\mu$ für Gleiten; Haftungskraft $H$ (Reaktionskraft,
  Richtung frei annehmbar, Grenzwert $H_0$), Reibungskraft $R$ (eingeprägt, entgegen der
  Relativbewegung); Normalkraft wie überall $F_N$ (Lehrbuch $N$, Blatt 18 $F_n$ und $F_r$);
  Seilkräfte bei Euler-Eytelwein $S_1$, $S_2$; Moment an der Scheibe $M_d$.
- **Doppelbelegungen in den Unterlagen** (die App vermeidet sie): $F_R$ ist auf den Blättern
  auch Riemenkraft (Blatt 11) und Zahnkraft (Blatt 15); Haltekraft $F_H$ (Skript Kapitel 7)
  gegen Haftungskraft $H$; $H$ und $V$ für Hinter- und Vorderräder (Blatt 18); $G$ im Buch
  für Gewicht und Gelenkkraft, $F_G$ auf Blatt 12 auch Gaskraft; $S$ für Schwerpunkt,
  Stab- und Seilkraft und statische Momente; Wellenmoment $M_t$ (Blatt 15) neben
  Torsionsmoment $M_T$; $M_0$ (Einzelmoment) neben $M_{RO}$ (Ursprung $O$). Das Skript
  kennzeichnet Lastfälle hochgestellt in Klammern ($F^{(1)}$); weil $M^{(A)}$ in der App den
  Bezugspunkt meint, nennt die App Lastfälle mit Worten („Lastfall 1“).

**Vorzeichen**
- Unbekannte Kräfte werden in positiver Achsrichtung angenommen; Stab-, Seil- und
  Pendelstützkräfte immer als Zug (das Skript zeichnet Pendelstäbe zwischen zwei Teilen
  teils drückend; die App setzt auch sie als Zug an). Ein negatives Ergebnis heißt: Die Kraft
  zeigt in Wirklichkeit andersherum (nicht: falsch gerechnet). Das Ergebnis bleibt mit
  Vorzeichen stehen. Ausnahme: Ergibt sich eine Seilkraft oder die Kraft einer glatten
  Auflage negativ, gilt das Modell nicht mehr (das Seil wird schlaff, der Körper hebt ab).
- In Kapitel 8 zeichnet das Skript senkrechte Lagerkräfte nach oben, also gegen $z$; in den
  Gleichungen stehen sie dann mit Minus. Die App zeigt immer den Pfeil, und das Vorzeichen in
  der Gleichung folgt aus dem Pfeil.
- Fachwerk: alle Stabkräfte als Zug angesetzt (Pfeil vom Knoten weg); positiv heißt
  Zug, negativ Druck.
- Schnittgrößen: Das Schnittufer, dessen Normale in $+x$ zeigt, ist das positive
  (beim Balken das linke Teil). Dort zeigen positive $N$, $Q$ in Achsrichtung, $M$
  dreht positiv um $y$; am negativen Ufer alles gegengleich. Positive Werte werden beim
  geraden Balken im Diagramm **nach unten** aufgetragen, Flächen mit ⊕ und ⊖ und Eckwerten.
  Das Lehrbuch trägt positive Werte nach oben auf (Lernkarte; Stolperstein: „$M$ steigt“
  heißt im Bild des Skripts, dass die Linie nach unten geht). Beim Rahmen ist das Skript
  nicht einheitlich; die App trägt positive Werte in lokaler $z$-Richtung, also zur
  Strichlinie hin, auf und markiert jede Fläche mit ⊕ oder ⊖.
- Rahmen: gestrichelte Bezugsfaser, je gerades Teilstück ein eigenes $x$-$z$-System,
  $y$ aus der Ebene, $z$ zeigt zur Strichlinie (schaut man in $x$-Richtung, liegt sie rechts);
  die Strichlinie bleibt auf derselben Seite (beim Rahmen innen), die Koordinaten laufen
  gleichsinnig. Seitenwechsel oder gegenläufige Koordinaten sind laut Skript möglich, aber
  nicht empfehlenswert. Bogen: an jeder Stelle ein eigenes System, $x$ tangential, $z$ zur
  Strichlinie. Raum: jedes Teil ein eigenes Rechtssystem, $x$ von der Einspannung weg; das
  abgeschnittene freie Stück hat dann das negative Ufer. Wird am negativen Ufer geschnitten
  („Wechsel des Schnittufers“), werden alle Pfeile umgedreht (S).

**Lager in der Ebene** (Wertigkeit = Zahl der übertragenen Größen)

| Lager | überträgt | Wertigkeit |
| --- | --- | --- |
| Loslager (auch Rollen- oder Gleitlager) | Kraft senkrecht zur Gleitfläche, Zug und Druck | 1 |
| Pendelstütze, Stab | Kraft längs der Verbindungslinie der beiden Gelenke (Form beliebig, auch gekrümmt; beim geraden Stab die Stabrichtung), Zug oder Druck | 1 |
| Seil | nur Zug in Seilrichtung | 1 |
| Feder | Kraft längs der Feder, Zug oder Druck (Blatt 11) | 1 |
| Festlager | $F_x$ und $F_y$ | 2 |
| Gelenk | $F_x$ und $F_y$, kein Moment | 2 |
| Schiebehülse | Querkraft und Moment | 2 |
| Parallelführung (nur Lehrbuch) | Längskraft und Moment, quer zur Achse frei | 2 |
| Doppelstütze aus zwei Pendelstäben (nur Lehrbuch) | wie ein Festlager | 2 |
| Einspannung | $F_x$, $F_y$ und Moment | 3 |
| drei Pendelstäbe (nur Lehrbuch) | drei Kräfte längs der Stäbe | 3 |

Einwertig heißt: Wirkungslinie bekannt, offen ist nur der Betrag mit Vorzeichen; zweiwertig:
Wirkungslinie unbekannt. Glatte Berührung: Kraft senkrecht zur Berührfläche, nur Druck (der
Körper kann abheben); liegt eine Ecke an einer Fläche an, steht die Kraft senkrecht zu dieser
Fläche; an einer glatten Kreisfläche (Walze, Kalotte) geht sie durch den Mittelpunkt.
Laufrollen auf einem Tragseil wirken wie ein Loslager (Blatt 11). Drehbar gelagerte,
reibungsfreie Seilrolle: Seilkraft auf beiden Seiten gleich groß (gleicher Betrag, aber
verschiedene Vektoren); ihre Lagerkraft geht durch den Schnittpunkt der beiden
Seil-Wirkungslinien und halbiert den Winkel zwischen ihnen. Feststehender rauer Zylinder
(Poller, Trommel): Seilkräfte nach Euler-Eytelwein (siehe Reibung); im Bild muss der
Unterschied zur Rolle eindeutig sein. Reibung wird weggelassen, wenn nichts anderes dasteht.
Symbole wie im Skript: Festlager = Dreieck direkt auf der Schraffur, Loslager = Dreieck mit
zusätzlichem Strich und Spalt (oder mit Rollen); ein Lagerpunkt direkt auf der
Bodenschraffur ist fest; ein schwarzes Dreieck in einer Ecke ist eine steife Rahmenecke.

**Verbindungen zwischen Teilen** (zählen als $z$): Pendelstab 1, Gelenk 2, Parallelführung
bzw. Querkraftgelenk 2 (Längskraft und Moment, keine Querkraft; nur Lehrbuch). Ein
unbelasteter Stab mit zwei Gelenken zählt entweder als Verbindung ($z = 1$) oder als eigenes
Teil mit seinen Gelenkkräften; beides ergibt dasselbe $f$, nur nicht mischen.

**Lager im Raum** (6 Freiheitsgrade: 3 Verschiebungen, 3 Drehungen; die Wertigkeit ist die
Zahl der gesperrten, was übertragen wird, hängt von der Lagerachse ab): Pendelstütze 1 (Kraft
längs des Stabs); zweiwertige Stütze 2 (zwei Kräfte in der Ebene ihrer Stäbe); Festlager
(Bock) 3 und Kugelgelenk 3 (drei Kräfte, keine Momente); Schiebehülse 4 (zwei Kräfte und zwei
Momente quer zur Achse; längs verschieben und um die Achse drehen frei; bei eckigem
Querschnitt 5, nur Lehrbuch); Kreuzgelenk 4 (drei Kräfte und das Moment um die Wellenachse);
fünfwertiges Festlager 5 und Scharniergelenk 5 (drei Kräfte und zwei Momente; frei ist nur das
Drehen um die Achse); Einspannung 6. Achtung: Bei Wellen heißen die Lager im üblichen Sinn
„Loslager“ (2 Kräfte) und „Festlager“ (3 Kräfte); das ist nicht das fünfwertige Festlager
der Tabelle. Die App trennt beides mit eigenen Namen. Eine Welle in Los- und Festlager hat
nur 5 Lagerreaktionen und dreht sich frei; im Gleichgewicht ist sie nur mit einem passenden
Moment um die Wellenachse, das als 6. Unbekannte gesucht ist (Blatt 15).

**Statische Bestimmtheit**
- Einteilig eben: $f = 3 - a$, nötig $f = 0$, und kinematisch zulässig (Skript: „statisch
  und kinematisch bestimmt“): drei Lagerkräfte nicht alle parallel und nicht alle durch einen
  Punkt; bei einem Lagermoment (Einspannung, Schiebehülse, Parallelführung) die beiden
  Lagerkräfte nicht parallel. Sonst „kinematisch unbestimmt“ (wackelig).
- Mehrteilig eben: $f = 3n - a - z$ ($n$ Teile, $a$ Lagerreaktionen, $z$
  Zwischenreaktionen). $f = 0$: in der Regel bestimmt; $f < 0$: $|f|$-fach unbestimmt;
  $f > 0$: verschieblich. Die Bedingung ist notwendig, nicht hinreichend. Allgemein
  $f = g\,n - a - z$ mit $g = 3$ in der Ebene und $g = 6$ im Raum; $n$ zählt nur die Körper,
  die berechnet werden. Auch bei $f \le 0$ auf Beweglichkeit prüfen: Stütze am falschen Teil,
  oder Lager, Gelenk und Lager auf einer Geraden. Beweglich „im Großen“ (endliche Bewegung,
  z. B. Gelenkviereck) oder „im Kleinen“ (nur eine winzige Bewegung). Äußerlich bestimmt,
  innerlich unbestimmt ist z. B. ein geschlossener Rahmen. $f < 0$ lässt sich erst mit der
  Elastostatik (TM 2) lösen; die App lässt den Fall nur erkennen.
- Sicher entscheidet das Gleichungssystem: bestimmt genau dann, wenn die Koeffizientenmatrix
  eine Determinante ungleich 0 hat; die kinematischen Sonderfälle sind genau die Fälle mit
  Determinante 0 (passt zum Löser der Engine).
- Stolperstein im Skript: Es nennt $f = 1$, $f = -1$ und die kinematischen Sonderfälle teils
  alle „statisch unbestimmt“. Die App sagt „statisch unbestimmt“ nur bei $f < 0$, sonst
  „verschieblich“ bzw. „kinematisch unbestimmt“. Lehrbuch: $r$ statt $a$, $v$ statt $z$,
  Grad der Unbestimmtheit $x = r + v - 3n$.
- Fachwerk: $f = 2k - s - a$ ($k$ Knoten, $s$ Stäbe). Einfaches Fachwerk: aus einem Dreieck
  aufbauen, jeder neue Knoten kommt mit zwei Stäben dazu, die nicht auf einer Geraden liegen;
  dann $s = 2k - 3$, mit $a = 3$ ist $f = 0$. Trotz $f = 0$ beweglich: im Großen (Feld ohne
  Diagonale) oder im Kleinen (Knoten an zwei Stäben auf einer Geraden). Raumfachwerk (nur
  Lehrbuch): $f = 3k - s - a$.
- Räumlich einteilig: genau 6 Lagerreaktionen, und nicht beweglich (Ausnahme Welle, siehe
  „Lager im Raum“).
- Die Bestimmtheit hängt nur von der Lagerung ab, nie von der Last.

**Gleichgewicht**
- Zentral eben: $\sum F_x = 0$, $\sum F_y = 0$ (2 Gleichungen, keine Momente, höchstens 2
  Unbekannte). Zentral räumlich: $\sum F_x = \sum F_y = \sum F_z = 0$, höchstens 3 Unbekannte.
- Allgemein eben: zusätzlich $\sum M^{(A)} = 0$ um einen frei wählbaren Punkt (Skript:
  $\sum M_{iA} = 0$). Ersatzformen: mit $\sum F_x$ und zwei Momentengleichungen nur, wenn $A$
  und $B$ nicht auf einer Parallelen zur $y$-Achse liegen; mit $\sum F_y$ nur, wenn $A$ und $C$
  nicht auf einer Parallelen zur $x$-Achse liegen (allgemein: die Verbindungslinie der beiden
  Punkte steht nicht senkrecht zur Richtung der Kraftgleichung); mit drei
  Momentengleichungen nur, wenn die drei Punkte nicht auf einer Geraden liegen. Sonst kann
  eine Resultierende übrig bleiben (S). Die drei Gleichungen gehören zu den drei Bewegungen
  in der Ebene: verschieben in $x$, verschieben in $y$, drehen.
- Nur parallele Kräfte: in der Ebene 2 Gleichungen, im Raum (alle parallel zu $z$) 3:
  $\sum F_z$, $\sum M_x$, $\sum M_y$; Lagerkomponenten quer zu den Lasten sind dann null.
- Räumlich: 6 Gleichungen; Kraftgleichungen dürfen durch weitere Momentengleichungen ersetzt
  werden, jede Momentengleichung darf eine eigene Achse haben; Achsen so wählen, dass
  möglichst viele Unbekannte herausfallen (ist nur ein Lager gesucht, Achsen durch die
  anderen Lager legen).

**Weitere Regeln**
- Die vier Axiome: Trägheit, Verschiebung längs der Wirkungslinie (nur am starren
  Körper), Reaktion ($\vec F_{12} = -\vec F_{21}$), Parallelogramm. Eine Kraft ist ein
  gebundener Vektor, am starren Körper linienflüchtig. Verschieben längs der Wirkungslinie
  und Ersetzen einer verteilten Last durch ihre Resultierende gelten nur für äußere Kräfte am
  ganzen starren Körper; nach einem Schnitt zählt, auf welchem Teil eine Last sitzt (eine
  Streckenlast über einem Gelenk wird geteilt). Gleichförmige Bewegung zählt als
  Gleichgewicht.
- Schnittmethode: Schneiden macht innere Kräfte zu äußeren; ins Freikörperbild kommen nur
  Kräfte, die **auf** das Teil wirken (S); ist das Ganze im Gleichgewicht, ist es jedes Teil
  auch. Erstarrungsmethode: verbundene Teile wie einen starren Körper behandeln, die
  Verbindungskräfte fallen heraus (Probe am Ganzen).
- Zwei Kräfte im Gleichgewicht: gleiche Wirkungslinie, gleich groß, entgegengesetzt. Drei
  nicht parallele Kräfte im Gleichgewicht: Ihre Wirkungslinien schneiden sich in einem Punkt
  (drei parallele Kräfte können auch im Gleichgewicht sein).
- Kräftepaar: Resultierende null, nur Drehwirkung $M = F \cdot h$; am starren Körper frei
  verschiebbar (für Schnittgrößen zählt aber der Ort). Es zählt nur das Produkt mit
  Drehsinn, man darf es in ein Paar mit gleichem Produkt umbauen; deshalb zeichnet man es als
  Einzelmoment (Drehpfeil, räumlich Doppelpfeil nach der Rechtsschraube). Eine Kraft parallel
  zu verschieben braucht ein Versatzmoment. Momentensatz: Die Summe der Momente der
  Einzelkräfte um $A$ ist gleich dem Moment der Resultierenden um $A$. Ist $F_R = 0$ und
  $M_R^{(A)} \ne 0$, bleibt ein reines Moment, für jeden Punkt gleich groß.
- Zwei parallele Kräfte: gleich gerichtet liegt $F_R$ dazwischen, näher an der größeren;
  entgegengesetzt und ungleich groß liegt $F_R$ außerhalb, auf der Seite der größeren;
  entgegengesetzt und gleich groß ergeben sie ein Kräftepaar. Zeichnerisch (Skript 4.1, der
  Kern des Seilecks): zwei gleich große, entgegengesetzte Hilfskräfte auf einer gemeinsamen
  Linie ansetzen, je eine Zwischenresultierende bilden, beide zu ihrem Schnittpunkt
  verschieben; durch ihn geht $F_R$.
- Nullstäbe: (1) unbelasteter Knoten mit zwei Stäben, die nicht in einer Linie liegen:
  beide null; (2) belasteter Knoten mit zwei Stäben, Last in Richtung des einen: der
  andere null; (3) unbelasteter Knoten mit drei Stäben, zwei in einer Linie: der dritte
  null. Lagerkräfte zählen als äußere Kräfte: Ein Knoten mit Lager ist nie unbelastet.
- Ideales Fachwerk: gerade Stäbe, jeder an genau zwei Knoten; Knoten sind reibungsfreie
  Gelenke, die Stabachsen treffen sich im Knoten; Lasten und Lagerkräfte greifen nur an
  Knoten an (eine Last zwischen zwei Knoten wird auf die beiden Endknoten aufgeteilt).
- Ritterschnitt: durch drei Stäbe, die nicht alle am selben Knoten hängen, oder durch einen
  Stab und ein Gelenk; das Fachwerk muss in zwei Teile zerfallen. Zuerst die Lagerkräfte am
  Ganzen (unnötig, wenn man das Teil ohne Lager nimmt), dann am einfacheren Teil die
  Momentengleichung um den Ritterpunkt, den Schnittpunkt zweier geschnittener Stäbe; er darf
  außerhalb des Teils auf einer Stabverlängerung liegen. Sind zwei geschnittene Stäbe
  parallel, gibt es für den dritten keinen Ritterpunkt; dann liefert die Kraftgleichung quer
  zu den parallelen Stäben seine Kraft. Probe am anderen Teil.
- Schnittgrößen am geraden Balken: $\frac{dQ}{dx} = -q$, $\frac{dM}{dx} = Q$ (Lehrbuch:
  $Q' = -q$, $M' = Q$), $q$ positiv in $z$-Richtung, also nach unten; das gilt nicht am
  gekrümmten Bogen (S). Sprünge und Knicke: Einzelkraft quer zur Achse: Sprung in $Q$ um die
  Kraft, Knick in $M$; schräge Einzelkraft: zusätzlich Sprung in $N$ um ihren Längsanteil;
  Einzelmoment: Sprung in $M$, $Q$ bleibt, die $M$-Geraden links und rechts laufen parallel;
  Beginn oder Ende einer Streckenlast: Knick in $Q$, $M$ ohne Knick (S). Tangenten: Wo
  $q = 0$, verläuft $Q$ waagrecht; wo $Q = 0$, hat $M$ eine waagrechte Tangente (Extremum);
  wo $Q$ stetig ist, hat $M$ keinen Knick; bei $Q > 0$ steigt $M$. Der Sprung von $Q$ an
  jedem Lager ist gleich der Lagerkraft, am letzten Lager springt $Q$ auf null.
- $M = 0$ an Gelenken, am freien Ende und an gelenkigen Lagern am Balkenende, jeweils nur
  ohne Einzelmoment dort; an Lagern im Inneren (Kragarm) nicht (S). Nur senkrechte Lasten:
  $N = 0$ (S); ein schräges Loslager erzeugt aber eine Normalkraft im ganzen Balken. Die Lage
  eines Einzelmoments ist für die Lagerkräfte egal, für den $M$-Verlauf nicht.
- Rahmenecken: An unbelasteten Ecken geht $M$ stetig über, wenn die Strichlinie auf
  derselben Seite bleibt; an rechtwinkligen unbelasteten Ecken tauschen $N$ und $Q$ die
  Rollen (Vorzeichen je nach Strichlinie), an schiefwinkligen werden sie nach den neuen
  Richtungen zerlegt.
- Schnittgrößen sind die resultierende Kraft und das resultierende Moment der inneren Kräfte,
  bezogen auf den Schwerpunkt der Schnittfläche; ihre Verteilung im Querschnitt ist Stoff von
  TM 2. Das Verfahren gilt für schlanke Bauteile, der Querschnitt darf sich ändern.
- Faustregel: nur Einzellasten → $Q$ konstant, $M$ linear; konstante Streckenlast →
  linear, quadratisch; Dreieckslast → quadratisch, kubisch.
- Schwerpunkt: $x_S = \frac{\sum x_i A_i}{\sum A_i}$ (ebenso mit Gewicht, Volumen, Länge;
  Teilkörper verschiedener Dichte mit $\rho_i V_i$ gewichtet); Ausschnitte zählen negativ
  (ein Loch über der Grenze zweier Teilflächen wird einmal als Ganzes abgezogen);
  Koordinaten mit Vorzeichen. Symmetrieachsen sind Schwereachsen (eine Symmetrieebene:
  Schwerpunkt liegt darauf; zwei: auf ihrer Schnittgeraden; drei: im Schnittpunkt).
  Statische Momente (Flächenmomente 1. Ordnung, in Skript und Buch) $S_y = \int x\,dA$,
  $S_x = \int y\,dA$; um jede Schwerachse sind sie null. Voraussetzungen:
  Gewichtsschwerpunkt = Massenmittelpunkt bei konstantem $g$; = Volumenschwerpunkt nur beim
  homogenen Körper; Flächenschwerpunkt für eine Schale konstanter Dicke, Linienschwerpunkt
  für einen Draht mit konstantem Querschnitt; ebene Gebilde $z_S = 0$; ein dünnwandiges
  Profil lässt sich näherungsweise als Linie rechnen. Integration: Liegen nicht alle Punkte
  eines Streifens gleich weit von der Achse, zählt der Schwerpunkt des Streifens
  (z. B. $\frac{y}{2}$).
- Tabelle der Grundflächen im Skript (nur Flächen): rechtwinkliges und beliebiges Dreieck
  (Schwerpunkt = Mittel der drei Ecken), Parallelogramm, Trapez ($y_s$ von der Seite $a$ aus
  gemessen), Kreisausschnitt ($A = \alpha r^2$, $x_s = \frac{2}{3}r\frac{\sin\alpha}{\alpha}$),
  Halbkreis ($\frac{4r}{3\pi}$), Kreisabschnitt, Fläche zwischen $x$-Achse und einer
  quadratischen Parabel mit Scheitel im Ursprung und Achse längs $x$ ($A = \frac{2}{3}ab$,
  $x_s = \frac{3}{5}a$, $y_s = \frac{3}{8}b$; nicht verwechseln mit der Fläche unter
  $y = b\left(\frac{x}{a}\right)^2$: $A = \frac{ab}{3}$, $x_s = \frac{3}{4}a$,
  $y_s = \frac{3}{10}b$). Bei Kreisausschnitt, Kreisabschnitt und Kreisbogen ist $\alpha$ der
  **halbe** Öffnungswinkel im Bogenmaß, $x_s$ wird vom Kreismittelpunkt aus gemessen. Der
  Kreisbogen ($r\frac{\sin\alpha}{\alpha}$, Halbkreisbogen $\frac{2r}{\pi}$) steht nicht in der
  Tabelle, sondern als durchgerechnetes Beispiel. Keine Körpertabelle, kein Satz von Guldin.
  Dreieckslast: Resultierende = Fläche, Angriff bei $\frac{2}{3}$ der Länge vom spitzen Ende.
- Haften: $|H| \le H_0 = \mu_0 F_N$ ($H_0$: Grenzhaftkraft); nur im Grenzfall gilt
  Gleichheit. Statisch bestimmt: $H$ und $F_N$ aus dem Gleichgewicht, dann die Haftbedingung
  prüfen; statisch unbestimmt (mehrere raue Stellen, Seil auf Trommel): nur den Grenzfall
  rechnen. Gleiten: $R = \mu F_N$, entgegen der Relativbewegung (auch bei bewegter Unterlage,
  z. B. Förderband), unabhängig von der Geschwindigkeit, $\mu < \mu_0$. $\mu_0$ hängt vom
  Werkstoffpaar und der Rauigkeit ab, nicht von der Größe der Berührfläche. „Gerade noch in
  Ruhe“ und „gerade in Bewegung setzen“ rechnen mit $\mu_0$; $\mu$ nur, wenn schon etwas
  gleitet (Bremsmoment an drehender Scheibe, geschlepptes Gerät, Klotz auf drehender Walze).
  Haftungswinkel $\varrho_0$ mit $\tan\varrho_0 = \mu_0$: Solange die Resultierende aus $F_N$
  und $H$ im Haftungskeil (eben, Öffnungswinkel $2\varrho_0$) bzw. im Haftungskegel (Raum)
  liegt, haftet der Körper.
- Kippen gegen Rutschen kommt weder im Buch noch auf den Blättern vor. Die Engine baut
  Aufgaben so, dass alle Normalkräfte $\ge 0$ sind und innerhalb der Auflage angreifen;
  „Kippt oder rutscht er?“ höchstens als gekennzeichnete eigene Erweiterung auf Stufe 5.
- Seil um einen feststehenden rauen Zylinder (Euler-Eytelwein), $\alpha$ im Bogenmaß: Das
  Seil haftet, solange $S_1 e^{-\mu_0\alpha} \le S_2 \le S_1 e^{\mu_0\alpha}$; beim Gleiten
  gilt die Gleichung $S_{\text{groß}} = S_{\text{klein}}\,e^{\mu\alpha}$, und welches Ende
  stärker gespannt ist, folgt aus der Relativbewegung. Der Umschlingungswinkel ist die
  Richtungsänderung des Seils und folgt aus der Geometrie (er kann größer als ein Halbkreis
  sein); bei mehreren festen Zylindern mit gleichem $\mu_0$ werden die Winkel addiert;
  $n$ Windungen: $\alpha = 2\pi n$. Das Kraftverhältnis hängt nicht vom Radius ab, nur das
  Moment $(S_{\text{groß}} - S_{\text{klein}})\,r$.

## Kräfte in der Ebene (Kapitel 2 bis 4, Blätter 8 bis 10)

| Art | Schema (kurz) | Fehler | Wohin |
| --- | --- | --- | --- |
| Kraft zerlegen und zusammensetzen: Betrag und Winkel ↔ Komponenten | Winkel ab $x$-Achse; $F_x = F\cos\alpha$, $F_y = F\sin\alpha$; zurück über Pythagoras und $\tan\alpha = \frac{F_y}{F_x}$ mit Blick auf den Quadranten; Betrag und eine Komponente gegeben: die andere über Pythagoras, Vorzeichen aus der Skizze; Winkel oft zur Waagrechten oder Senkrechten gegeben | sin und cos vertauscht (Winkel zu einer anderen Achse gemessen); Vorzeichen im 2. bis 4. Quadranten; arctan im falschen Quadranten; Rechner im Bogenmaß | M11 |
| Resultierende mehrerer Kräfte mit gemeinsamem Punkt, rechnerisch (jede Kraft auf andere Art gegeben) | jede Kraft als Spalte, Komponenten summieren, Betrag und Winkel | Beträge statt Vektoren addiert | M11 |
| Dasselbe zeichnerisch (Lageplan und Kräfteplan: Krafteck, Parallelogramm, Zerlegen nach zwei Wirkungslinien oder mit einer ganz gegebenen Teilkraft) | Pfeile Spitze an Ende, Reihenfolge egal; $F_R$ vom Anfang der ersten zur Spitze der letzten Kraft; Zerlegen mit Parallelen, in der Ebene nach zwei Richtungen eindeutig; grafoanalytisch: Krafteck nur skizzieren, Seiten mit Sinus- und Kosinussatz ($F_R^2 = F_1^2 + F_2^2 + 2F_1F_2\cos\alpha$, $\alpha$ = Winkel zwischen den Kräften) | Gleichgewichts-Krafteck nicht in einem Umlaufsinn geschlossen; $F_R$ mit dem Umlauf statt gegen ihn gezeichnet; im Kosinussatz den Winkel des Lageplans statt $\pi - \alpha$ genommen | M11 mit Bildern zum Anfassen (nach M6b) |
| Gleichgewicht am Knoten (zwei Stäbe an einer Wand, Seile an einer Öse, Walze auf glatter schiefer Ebene am Seil oder an einer Stufe, Seilrolle; Blatt 8) | Freischneiden, Unbekannte positiv bzw. als Zug annehmen, $\sum F_x = 0$, $\sum F_y = 0$ allgemein aufstellen, mit Buchstaben auflösen, Zahlen erst am Schluss (Überblick, Prüfbarkeit, Einheitenprobe); Winkel oft aus Maßen (Seillänge, Radius, Stufenhöhe); glatte Kraft am Kreis durch den Mittelpunkt; Walze an einer Stufe: im Grenzfall wird die Bodenkraft null | Kraft eingezeichnet, die das Teil selbst ausübt (S); Zahlen zu früh (S); mehr als 2 Unbekannte (S); Seil auf Druck; Normalkraft schräg; Kraft an einer Ecke senkrecht zum falschen Teil; Lagerkraft der Rolle senkrecht oder in Seilrichtung angenommen; Winkel aus den Maßen falsch; negatives Ergebnis als Fehler gedeutet | M11 |
| Gleichgewichtslage oder ein Maß gesucht (homogener Balken an glatter Wand mit Faden, Blatt 8; Gewichte an Seilen über Rollen, Stange mit zwei Lasten: Lehrbuch) | drei nicht parallele Kräfte schneiden sich in einem Punkt; homogener Balken trägt sein Gewicht in der Mitte; Winkel oder Maß aus der Geometrie | Wandkraft schräg angesetzt; Gewicht nicht in der Mitte | M11, Stufe 4 bis 5 |
| Resultierende paralleler Kräfte, Hebelgesetz, auch verschachtelt (Mobile mit Aufhängepunkt und Fadenkraft, Waage, Lage der Fäden als Anteil der Spannweite; Blätter 9 und 10) | $F_R = F_1 + F_2$ mit Vorzeichen, Lage aus $F_1 a_1 = F_2 a_2$; zeichnerisch mit Hilfskräften (siehe „Weitere Regeln“); entgegengesetzt gerichtet: $F_R$ außerhalb, auf der Seite der größeren Kraft; bei Verschachtelung wird die Teilresultierende zur Last der nächsten Ebene; Ergebnis auch als Anteil einer Länge (Prozent); Gelenke nennt die App immer ausdrücklich (auf Blatt 9 steckt eins nur in der Aufgabe) | Lage zur falschen Kraft hin (Kehrwert); bei entgegengesetzten Kräften $F_R$ zwischen die Kräfte gelegt; Masse in kg statt $F_G = m\,g$ eingesetzt | M11 |
| Moment einer Kraft und Summe von Kräftepaaren | Kraft mal senkrechter Hebelarm mit Vorzeichen nach Drehsinn, oder Koordinatenformel; Abstand schräg gegeben: mit sin | Drehsinn vergessen (S); Hebelarm schräg gemessen; Moment einer Kraft wie Kräftepaar behandelt (S) | M11 |
| Kräftesystem auf einen Punkt zurückführen | $F_R$ aus den Komponenten, $M_R^{(A)} = \sum M_i^{(A)}$ (Skript: $M_{RA} = \sum M_{iA}$); danach die Lage der Wirkungslinie: Abstand $h = \frac{M_R^{(A)}}{F_R}$, Seite aus dem Drehsinn; $F_R = 0$: reines Moment; $M_R^{(A)} = 0$: Wirkungslinie durch $A$; Kontrolle mit einer ungefähr maßstäblichen Skizze (S) | Bezugspunkt gewechselt; Wirkungslinie auf die falsche Seite gelegt | M11 |
| Superposition: Lastfälle einzeln lösen, skalieren, addieren (Blatt 10: Fahrzeug an einer Steigung, Lastfälle auf 1 N normiert, Tabelle von Lastkombinationen) | lineare Überlagerung; Achsen längs und quer zur Fahrbahn, Gewicht zerlegen; die angetriebene Achse überträgt Längs- und Normalkraft, die andere nur die Normalkraft | Gewicht nicht zerlegt; Längskraft an der nicht angetriebenen Achse | M11 (Lernkarte, Stufe 5) |
| Nachweis, dass ein Ergebnis nicht von einer Größe abhängt (Hebelwerk einer Dezimalwaage: Lage der Last egal; Blatt 10) | Gleichgewicht je Hebel mit Buchstaben, die Größe kürzt sich heraus | mit einer festen Zahl für die Lage gerechnet | M11, Stufe 5 |

## Tragwerke in der Ebene (Abschnitt 4.6 und Kapitel 5, Blätter 11 bis 13; Blatt 11 gehört zu 4.6)

| Art | Schema (kurz) | Fehler | Wohin |
| --- | --- | --- | --- |
| Lagerreaktionen am einteiligen Tragwerk (Balken, Winkelhebel, Rahmen; schräge Lasten, Loslager auf schräger Fläche, Kragarm, Feder, Seil über Rollen; Seilbahnkabine mit Laufrollen bei gleichförmiger Fahrt; Riementrieb mit Spannrolle) | Koordinaten und Drehsinn, freischneiden, Reaktionen einzeichnen, Momentengleichung um den Punkt mit den meisten Unbekannten, dann Kraftgleichungen, Betrag und Winkel der Lagerkraft, Probe mit weiterer Momentengleichung | Loslager mit zwei Komponenten; Moment der Einspannung vergessen; Seilkraft an der Rolle nur einmal gezählt; Hebelarm schräg; Feder oder Laufrolle falsch als Lager angesetzt | M11 (Kernstück) |
| Statische Bestimmtheit prüfen | $a$, $z$, $n$ bzw. $k$, $s$ abzählen, $f$ ausrechnen, kinematische Sonderfälle prüfen | Formel erfüllt, aber alle Lagerkräfte parallel oder durch einen Punkt (S); Lagermoment mit zwei parallelen Lagerkräften übersehen (S); Stütze am falschen Teil oder Lager, Gelenk und Lager auf einer Geraden übersehen; $z$ je Teil statt je Verbindung gezählt; Pendelstab zugleich als Teil und als Verbindung gezählt; „statisch unbestimmt“ bei $f > 0$ gesagt | M11 (Wissensfrage und Rechnung) |
| Mehrteiliges Tragwerk mit Gelenk (Dreigelenkbogen, d. h. zwei beliebig geformte Teile mit drei Gelenken, auch als Rahmen; Gelenkträger; Gelenkrahmen aus drei Teilen mit schrägem Loslager; Stehleiter mit Seil, Ergebnis als Term; Kurbeltrieb mit Pendelstab, gesucht ein Moment) | $f$ prüfen, in Gelenken trennen, Zwischenreaktionen gegengleich, je Teil 3 Gleichungen; geschickt: am Ganzen $\sum M$ um ein Lager, am Teil $\sum M$ um das Gelenk; Probe am Ganzen mit erstarrtem Gelenk | Moment im Gelenk angesetzt; Zwischenreaktion an beiden Teilen gleich gerichtet; innere Kraft im Gesamtsystem eingezeichnet (S); Streckenlast über dem Gelenk als eine Resultierende an ein Teil gesetzt | M11, Stufe 4 bis 5 |
| Gelenkbalken (Gerberträger) entwerfen: wie viele Gelenke, wo dürfen sie hin? (nur Lehrbuch) | ein Durchlaufträger mit $a$ Lagerreaktionen braucht $a - 3$ Gelenke; so verteilen, dass kein Teil beweglich wird | Gelenke so gelegt, dass ein Teil wackelt | M11, Wissensfrage |
| Ausnahmewinkel: Bei welchem Winkel wird das Tragwerk unbrauchbar? (nur Lehrbuch) | Gleichgewicht als $A\vec x = \vec b$; $\det A = 0$ heißt beweglich, nahe dabei werden die Lagerkräfte sehr groß | – | M11, Stufe 5 (Determinanten aus M7) |
| Fachwerk, Knotenpunktverfahren | Bestimmtheit, Lagerreaktionen am Ganzen, Nullstäbe, dann Knoten mit höchstens 2 unbekannten Stäben, je Knoten 2 Gleichungen, Zug/Druck angeben; Ergebnis als Stabkrafttabelle (Vielfache der Last mit Vorzeichen); sind die Lagerkräfte schon bestimmt, bleiben drei Knotengleichungen als Probe; ein auskragendes Fachwerk vom freien Ende her ohne Lagerkräfte | Druck als positiv gelesen; Nullstab-Regel am belasteten Knoten oder am Lagerknoten angewandt; Last zwischen zwei Knoten nicht auf die Knoten aufgeteilt; bewegliches Fachwerk nicht erkannt (S) | M11 |
| Fachwerk, Ritterschnitt | Schnitt durch 3 Stäbe (oder Stab und Gelenk), Momentengleichung um den Schnittpunkt zweier Stäbe (Ritterpunkt, auch außerhalb des Teils) gibt die dritte Stabkraft direkt; bei zwei parallelen Stäben die Kraftgleichung quer zu ihnen | Schnitt durch 3 Stäbe am selben Knoten; falscher Ritterpunkt; Ritterpunkt bei parallelen Stäben gesucht | M11 |
| Umgekehrte Aufgabe: eine Stabkraft bekannt, Last und übrige Stäbe gesucht (Blatt 13, mit zwei Verfahren) | dieselben Gleichungen, andere Unbekannte; die App sagt bei bekannten Stabkräften immer, ob Zug oder Druck | – | M11, Stufe 5 |

## Räumliche Statik (Kapitel 6, Blätter 14 und 15)

| Art | Schema (kurz) | Fehler | Wohin |
| --- | --- | --- | --- |
| Kraft im Raum: Komponenten, Betrag, Richtungskosinus; Vektor zwischen zwei Punkten | Koordinatendifferenz, Betrag, Richtungskosinus; dritter Richtungswinkel aus $\cos^2\alpha + \cos^2\beta + \cos^2\gamma = 1$ (zwei Lösungen) | Koordinaten von $A$ nicht abgezogen | M11 (Vektoren aus M7) |
| Zentraler räumlicher Knoten (Seile und Stäbe an einem Punkt, abgespannter Mast; nur Lehrbuch) | Stab- oder Seilkraft als $S\,\vec e_{AB}$ mit $\vec e_{AB} = \frac{\vec r_{AB}}{\lvert\vec r_{AB}\rvert}$, 3 Kraftgleichungen, Symmetrie nutzen | Einheitsvektor nicht normiert; Seil mit Druckergebnis nicht hinterfragt | M11, Stufe 4 (Vektoren aus M7) |
| Moment und Resultierende eines räumlichen Kräftesystems (Kräfte an einem Quader, Momente um zwei Punkte; Dyname) | Angriffspunkte als Koordinaten, Kräfte in Komponenten, $\vec F_R$ summieren, je Kraft $\vec M^{(A)} = \vec r_A \times \vec F$ mit $\vec r_A$ von $A$ zum Angriffspunkt, summieren | Reihenfolge $\vec F \times \vec r$ (Vorzeichen); mittlerer Term vertauscht ($xF_z - zF_x$); Ortsvektor des Angriffspunkts statt der Differenz zu $A$ genommen; linkshändiges Achsenkreuz gewählt; Kraft parallel zur Achse oder durch die Achse liefert angeblich ein Moment; Moment hängt vom Bezugspunkt ab (S) | M11 (Kreuzprodukt aus M7) |
| Lagerreaktionen räumlich (Einspannung; Bock, zweiwertige Stütze und Pendelstütze kombiniert; Rahmen auf drei Lagern; Platte oder Winkel auf drei senkrechten Stützen; Welle mit Zahnrad; auf den Blättern alle Lasten achsparallel) | Wertigkeit = 6 prüfen, Reaktionen positiv ansetzen, 6 Gleichungen mit klug gewählten Achsen, Gegenprobe; nur parallele Lasten: 3 Gleichungen; nur ein Lager gesucht: Momentenachsen durch die anderen Lager; Welle: 5 Lagerreaktionen plus Moment um die Wellenachse | Kugelgelenk mit Momenten; $z$ nach unten übersehen; Wellenlager mit Tabellenlager verwechselt; bei der Welle das Moment um die Achse vergessen | M11, Stufe 4 bis 5 |
| Raumfachwerk (nur Lehrbuch) | je Knoten 3 Gleichungen, Stabrichtungen als Einheitsvektoren aus den Knotenkoordinaten; räumlicher Schnitt durch 6 Stäbe | – | M11, Stufe 5 |

## Schwerpunkte (Kapitel 7, Blatt 16)

| Art | Schema (kurz) | Fehler | Wohin |
| --- | --- | --- | --- |
| Zusammengesetzte Fläche (L-Profil; Blech aus Rechteck und Dreieck mit ausgespartem Vollkreis) | in Grundformen zerlegen, Ausschnitte mit Minus, Symmetrie nutzen, Tabelle $A_i$, $x_i$, $y_i$, $A_i x_i$, $A_i y_i$, summieren, teilen; Probe: wird der Ausschnitt klein, nähert sich der Schwerpunkt dem der vollen Fläche | durch die Anzahl der Teile statt durch $\sum A_i$ geteilt; Ausschnitt addiert oder nur seine Fläche abgezogen (S); Überlappung doppelt; Teilschwerpunkt lokal statt global; Dreieck: $\frac{1}{3}$ von der falschen Seite; voller statt halber Öffnungswinkel, Grad statt Bogenmaß, Abstand von der Sehne statt vom Mittelpunkt; $a$ und $b$ beim Trapez vertauscht; Kreisausschnitt mit Kreisbogen verwechselt; die beiden Parabelflächen verwechselt | M11 |
| Zusammengesetzte Linie (Draht aus Strecken und Kreisbögen, auch räumlich) | wie oben mit Längen | Halbkreisbogen $\frac{2r}{\pi}$ mit Halbkreisfläche $\frac{4r}{3\pi}$ verwechselt | M11 |
| Einzelmassen im Raum (Baugruppen eines Antriebs, Lage aus zwei Ansichten) | $x_S$, $y_S$, $z_S$ als gewichtete Mittel, Koordinaten mit Vorzeichen | ungewichteter Mittelwert; Abstände ohne Vorzeichen | M11 |
| Körper aus Teilen verschiedener Dichte, mit Loch oder Einsatz | mit $\rho_i V_i$ gewichten, Loch als negatives Volumen | Dichte vergessen | M11 |
| Schwerpunkt durch Integration (Dreieck mit zwei Streifenrichtungen, Parabelfläche, Kreisbogen, Streckenlast) | Streifen $dA$ bzw. $ds$ wählen, $\int x\, dA$ durch $A$; Streifenschwerpunkt einsetzen | für $y_s$ beim senkrechten Streifen $y$ statt $\frac{y}{2}$ | M11, geführt als Herleitung; Integrale aus M9 |
| Resultierende einer Streckenlast (auch Flächenlast $p(x, y)$ als Doppelintegral, nur Idee) | Fläche unter der Last, Angriff im Schwerpunkt (Dreieckslast bei $\frac{2}{3}$ vom spitzen Ende) | Dreieckslast in der Mitte angesetzt | M11 (vor Schnittgrößen) |

## Schnittgrößen (Kapitel 8, Blatt 17)

| Art | Schema (kurz) | Fehler | Wohin |
| --- | --- | --- | --- |
| Verläufe $Q(x)$, $M(x)$, $N(x)$ am geraden Balken als Funktion (Blatt 17: Einfeldträger mit Streckenlast auf einem Teilstück und Einzelkraft) | Lagerreaktionen, Bereiche zwischen den Lasteinleitungen, je Bereich Schnitt bei $x$ mit positiven Schnittgrößen, Gleichgewicht am einfacheren Teil mit der Momentengleichung um die Schnittstelle (dann fallen $N$ und $Q$ heraus), Verläufe zeichnen, Kontrolle (Sprünge gleich den Kräften, $M = 0$ am freien Ende), Probe am anderen Teil; beim Kragträger vom freien Ende her schneiden, dann braucht man keine Lagerkräfte | ganze Streckenlast statt des abgeschnittenen Teils (S); Pfeile am negativen Ufer falsch (S); $\frac{dQ}{dx} = +q$; Sprung von $Q$ am Lager passt nicht zur Lagerkraft; Einzelmoment für den Verlauf verschoben | M11 |
| Punktweise: Werte an Stützstellen, dann je nach Lastart verbinden | Stützstellen links und rechts jeder Einzellast und jedes Einzelmoments, an Anfang und Ende jeder Streckenlast, bei Parabeln ein Zwischenpunkt; ein Teilstück zwischen zwei bekannten Stellen darf man herausschneiden (S); verbinden mit den Tangentenregeln | zu wenige Stützstellen, Eckwerte fehlen (S); Sprung durch Einzelmoment fehlt oder in $Q$ eingetragen; kein Knick bei Einzelkraft; Knick in $M$ beim Einzelmoment | M11 |
| Durch Integration aus $q(x)$ (z. B. Dreieckslast am Kragträger) | zweimal integrieren, Konstanten aus Rand- und Übergangsbedingungen: freies Ende ohne Last $Q = M = 0$ (mit einer Last am Ende ist der Randwert diese Last), gelenkiges Lager $M = 0$, Parallelführung $Q = 0$, Einspannung und Schiebehülse keine Bedingung; $x$ am freien Ende beginnen lassen spart die Lagerkräfte, sie lassen sich hinterher an den Rändern ablesen. Mehrere Felder: $2n$ Konstanten aus 2 Rand- und $2n - 2$ Übergangsbedingungen (ohne Last stetig, Sprung in $Q$ um eine Einzelkraft, in $M$ um ein Einzelmoment; ein Gelenk liefert $M = 0$), lokale Koordinaten je Feld erlaubt; die Föppl-Klammer $\langle x - a \rangle^n$ (links von $a$ null, sonst eine normale Potenz; eine endende Last durch Abziehen) erspart die Übergangsbedingungen (nur Lehrbuch, Stufe 5) | Konstante vergessen; Sprung an der Feldgrenze vergessen; „$\ne 0$“ als Bedingung benutzt; $M = 0$ an der Einspannung angesetzt | M11 (Integrale aus M9) |
| Größtes Moment | Kandidaten: Nullstellen von $Q$ im Feld, Stellen, an denen $Q$ durch einen Sprung das Vorzeichen wechselt (Einzelkraft, Lager), Feldenden; Beträge vergleichen. Kontrollwerte: Einfeldträger mit Gleichstreckenlast $\frac{q_0 l^2}{8}$ in der Mitte; Kragträger an der Einspannung: Gleichstreckenlast $\frac{q_0 l^2}{2}$, Dreieckslast zur Einspannung hin steigend $\frac{q_0 l^2}{6}$, zum freien Ende hin steigend $\frac{q_0 l^2}{3}$ | $M_{max}$ unter der größten Last vermutet; nur $Q = 0$ gesucht; Dreieckslast verkehrt herum angesetzt | M11 |
| Gelenkträger (Gerberträger; Blatt 17: Einspannung, Gelenk, Loslager, Dreieckslast am Überstand) | erst Teile mit Zwischenreaktion, dann Schnittgrößen; die Gelenkkraft fällt beim Schneiden an, vorab gerechnet dient sie der Kontrolle (S); Kontrolle $M = 0$ im Gelenk, $Q$ am Gelenk passt zur Gelenkkraft | Gelenkkraft im Gesamtsystem (S) | M11, Stufe 4 bis 5 |
| Rahmen (auch schiefwinklig mit einem Winkel aus einer ganzzahligen Steigung, verzweigt) und Bogen | Strichlinie, Teilsysteme, alle drei Größen, im Skript nur punktweise; Lager im globalen System mit Strich ($x'$, $z'$), Schnittgrößen lokal; Ecken siehe „Weitere Regeln“; am negativen Ufer Pfeile umdrehen (S); Probe am Verzweigungspunkt (Knotengleichgewicht); Bogen: im Skript nur die Koordinaten (keine Rechnung, keine Aufgabe), im Lehrbuch Schnittgrößen als Funktion des Winkels | Seitenwechsel der Strichlinie ohne Vorzeichenwechsel übertragen; ⊕/⊖ fehlt (S); Regel $\frac{dM}{dx} = Q$ am Bogen angewandt (S); $N$ und $Q$ an einer schiefen Ecke einfach getauscht | M11, Stufe 5 |
| Räumlicher Träger (abgewinkelt, eingespannt) | jedes Teil ein eigenes Rechtssystem, $x$ von der Einspannung weg; vom freien Ende her schneiden (das freie Stück hat das negative Ufer, Schnittgrößen in negativer Richtung eintragen, S), Momente um die Schnittstelle, keine Lagerreaktionen vorab; an einem räumlichen Knick wird aus einem Biegemoment ein Torsionsmoment; Diagramme je Komponente, die Einspannreaktionen sind daran ablesbar; gekrümmter Raumträger (Viertelkreis mit Last quer zur Ebene) nur im Lehrbuch | Vorzeichen am negativen Ufer; Komponente am Knick falsch übertragen | M11, Stufe 5 |

## Reibung (Blätter 18 und 19, Lehrbuch Kapitel 9)

| Art | Schema (kurz) | Fehler | Wohin |
| --- | --- | --- | --- |
| Haften prüfen (gestapelte Körper, der oberste festgehalten: Welche Fuge rutscht? nur Blatt 18; Körper auf schiefer Ebene) | Freischnitt mit Normal- und Haftkraft, Gleichgewicht gibt nötige Haftkraft, Vergleich mit $\mu_0 F_N$; bei mehreren Fugen rutscht die mit der kleinsten Reserve | Haftkraft ohne Prüfung gleich $\mu_0 F_N$ gesetzt; $\mu$ und $\mu_0$ verwechselt; Normalkraft mit sin statt cos | M11 |
| Grenzfall: größte Zugkraft, größter Neigungswinkel (Schlepper mit Allrad- oder Hinterradantrieb zieht ein Gerät; geparktes Auto am Hang, Bremse vorn oder hinten; nur Blatt 18) | Achslasten aus dem Momentengleichgewicht, nur angetriebene oder gebremste Räder übertragen Haftkraft, Gleichheit an der Grenze; eine Zugkraft in Höhe $h$ über dem Boden verschiebt die Achslasten; ein geschlepptes Gerät gleitet ($R = \mu F_N$), die angetriebenen Räder haften | alle Räder angesetzt; Höhe des Zughakens vergessen; $\mu$ und $\mu_0$ verwechselt | M11 |
| Selbstsperrung (Backenbremse: Hebel an Trommel; Bandbremse mit beiden Bandenden am Hebel; nur Blätter) | Bedingung, unter der die Bremse ohne Handkraft bei jedem Antriebsmoment hält, nur in einer Drehrichtung: Backenbremse, wenn das Moment der Reibkraft um den Hebeldrehpunkt mindestens so groß ist wie das der Normalkraft; Bandbremse, wenn ein Maß so gewählt ist, dass die Handkraft null wird | Richtung der Ungleichung; Drehrichtung nicht beachtet | M11 |
| Grenzen einer Kraft für Ruhe (Klotz auf rauer schiefer Ebene mit Zusatzkraft): untere Grenze gegen Abrutschen, obere gegen Hochschieben; ohne Kraft Ruhe, solange $\alpha \le \varrho_0$ | je Richtung eigener Freischnitt mit $H$ in Gegenrichtung der drohenden Bewegung, Haftbedingung einsetzen, Ungleichung lösen. Kraft parallel zur Ebene: $F_G\frac{\sin(\alpha - \varrho_0)}{\cos\varrho_0} \le F \le F_G\frac{\sin(\alpha + \varrho_0)}{\cos\varrho_0}$ (ist die untere Grenze negativ, hält der Klotz auch ohne Kraft); waagrechte Kraft: $F_G\tan(\alpha - \varrho_0) \le F \le F_G\tan(\alpha + \varrho_0)$, dieselbe Rechnung wie bei der Schraube | nur eine Richtung untersucht; $H$ falsch herum; Formel für die parallele Kraft bei waagrechter Kraft benutzt | M11 |
| Leiter an der Wand (nur Boden rau, oder Boden und Wand rau: statisch unbestimmt, dann Grenzfall oder Haftungskeile) | Gleichgewicht, Haftbedingung an jeder rauen Stelle, Ungleichung für die Stellung | statisch unbestimmten Fall wie bestimmten gerechnet | M11, Stufe 5 |
| Schraube mit Flachgewinde: Moment zum Heben und Halten, Selbsthemmung | Steigungswinkel aus Ganghöhe und Umfang ($\tan\alpha = \frac{h}{2\pi r}$), Grenzen $F\tan(\alpha - \varrho_0) \le \frac{M}{r} \le F\tan(\alpha + \varrho_0)$, selbsthemmend für $\alpha \le \varrho_0$ | Vorzeichen von $\varrho_0$ vertauscht | M11, Stufe 5 (nur Lehrbuch) |
| Seil um feste raue Zylinder (Bandbremse mit einem festen Bandende, in beiden Drehrichtungen; Klotz auf schiefer Ebene, Seil über zwei feste Zylinder zu einer hängenden Masse: kleinste Masse zum Halten und zum Hochziehen; Klotz auf drehender Walze) | Umschlingungswinkel im Bogenmaß aus der Geometrie, Winkel mehrerer Zylinder addieren, stärker gespanntes Ende aus der Rutschrichtung, Seilkräfte verknüpfen (Halten mit $\mu_0$, Bremsen an drehender Scheibe mit $\mu$), Momente an Scheibe und Hebel; beide Richtungen getrennt | Winkel in Grad; Winkel pauschal $\pi$ oder $\frac{\pi}{2}$; Seilenden vertauscht; Radius in die e-Formel gesetzt; $\mu$ und $\mu_0$ verwechselt; feste Zylinder wie drehbare Rollen behandelt | M11 |

## Lehrbuch: was es ergänzt (Fotos vom 13.11.2026)

Das Buch folgt derselben Reihenfolge wie die Vorlesung und geht an einigen Stellen weiter.
Richtig für die App ist, was Skript und Buch gemeinsam sagen; die **Schreibweise kommt aus
dem Skript** (danach richtet sich die Klausur), nur wo das Skript nichts festlegt, aus dem
Buch. Tabellen und Bilder des Buchs werden nie übernommen, sondern selbst gestaltet.

| Kapitel im Buch | Vorlesung | In der App |
| --- | --- | --- |
| 1 Grundbegriffe (Kraft, starrer Körper, Schnittprinzip, Wechselwirkung, Einheiten, Lösungsschema in vier Schritten) | Kapitel 1 und 2 | Lernkarten, Nachschlagewerk |
| 2 Kräfte mit gemeinsamem Angriffspunkt (eben und räumlich, auch zeichnerisch mit Sinus- und Kosinussatz) | Kapitel 3 | M11 |
| 3 Allgemeine Kraftsysteme (Kräftepaar, Moment, Reduktion auf einen Punkt mit vier Fällen, Gleichgewicht, Seileck; räumlich: Momentenvektor, Dyname, Kraftschraube und Zentralachse) | Kapitel 4 und 6 (Dyname steht auch im Skript; der Kern des Seilecks für zwei parallele Kräfte in 4.1) | M11; allgemeines Seileck, Kraftschraube und Zentralachse nur im Buch: später, Stufe 5 |
| 4 Schwerpunkt (parallele Kräfte, Körper mit verschiedener Dichte, Fläche, Linie; statische Momente; Tabelle der Grundflächen) | Kapitel 7 | M11 |
| 5 Lagerreaktionen (Wertigkeit, Bestimmtheit, Superposition, räumliche Lager, mehrteilige Tragwerke mit Dreigelenkbogen und Gelenkbalken, Polplan für kinematische Bestimmtheit, Matrixform) | Kapitel 4.6, 5 und 6 | M11; Polplan nur im Buch: Wissensfrage |
| 6 Fachwerke (Bildungsgesetze, Nullstäbe, Knotenpunktverfahren, Cremona-Plan, Ritterschnitt, Raumfachwerk) | Kapitel 5 | M11; Cremona-Plan nur im Buch: später |
| 7 Balken, Rahmen, Bogen (Schnittgrößen, Rand- und Übergangsbedingungen, Föppl-Symbol, punktweise, Rahmenecken, Kreisbogen, räumlich) | Kapitel 8 | M11; Föppl-Symbol nur im Buch: Stufe 5 |
| 8 Arbeit (Arbeit, Potential, virtuelle Verrückungen, Arbeitssatz, Stabilität einer Gleichgewichtslage) | fehlt (die Gliederung der Skripte geht von Kapitel 8 Schnittgrößen direkt zu Kapitel 9 Reibung) | nur im Buch: erst, wenn es in der Vorlesung vorkommt |
| 9 Haftung und Reibung | nur Blätter 18 und 19 | M11 (Maßstab) |
| Anhang: Vektoren, lineare Gleichungssysteme (Gauß-Algorithmus, Cramersche Regel), englische Fachwörter | Mathematik MB1 | M7, M9 |

**Andere Schreibweisen im Buch** (die App bleibt beim Skript, erwähnt das Buch aber auf der
Lernkarte, damit beim Lesen nichts verwirrt): Vektoren fett statt mit Pfeil; Resultierende
$R$ statt $F_R$; Gewicht $G$ statt $F_G$; Lagerkräfte $A$, $B$ mit Komponenten $A_H$,
$A_V$ (horizontal, vertikal) statt $F_{Ax}$, $F_{Ay}$; Kontakt $N$ und $T$; Moment um $A$
als $M^{(A)}$ (übernommen, siehe oben); Schwerpunkt $x_s$; Kurzschrift für die Gleichungen
mit Pfeilen („→:“, „↑:“, „↗:“, Momentenpunkt mit Drehpfeil, der den positiven Drehsinn je
Gleichung festlegt, mal mit, mal gegen den Uhrzeigersinn; die App bleibt bei gegen den
Uhrzeigersinn). Statische Momente $S_y = \int x\,dA$, $S_x = \int y\,dA$ stehen genauso im
Skript (Index „verdreht“, Stolperstein). Außerdem: Diagramme positiv nach oben; „Feld“ statt
Bereich (I, II), „Schnittkraftlinien“; Gelenkkräfte $G_H$, $G_V$ ($G$ auch Gewicht);
Bezugspunkt 0 mit $M^{(0)}$; Abzählen mit $r$ und $v$; Grenzhaftkraft $H_0$; „Haftung“ und
„Reibung“ statt Haftreibung und Gleitreibung; „selbsthemmend“ (Blätter: Selbstsperrung).

**Was das Buch an Aufgabenarten dazubringt** (nur die Art, eigene Zahlen):
- Gleichgewichtswinkel gesucht (Gewichte an Seilen über Rollen, Stange mit zwei Lasten).
- Wo muss das Lager hin, damit der Balken im Gleichgewicht ist? (Ähnlich schon auf Blatt 9:
  Aufhängepunkt eines Mobiles.)
- Grenze bis zum Abheben (Kontaktkraft wird null), sinnvoller Winkelbereich.
- Körper mit Ausschnitt oder Einsatz anderer Dichte (Schwerpunkt mit Dichten gewichtet).
- Rahmenecke: an einer rechtwinkligen, unbelasteten Ecke tauschen $N$ und $Q$ die Rollen
  (Vorzeichen je nach Lage der Strichlinie), $M$ bleibt gleich; Probe am Verzweigungspunkt.
- Kreisbogen: Schnittgrößen als Funktion des Winkels; Sprünge an einer Last gleich ihren
  Anteilen normal und tangential.
- Schnittgrößen mit Rand- und Übergangsbedingungen (siehe Zeile „Durch Integration“:
  Einspannung ohne Bedingung, freies Ende ohne Last beide null); Einfeldträger mit
  Gleichstreckenlast $M_{max} = \frac{q_0 l^2}{8}$ in der Mitte als Kontrollwert.

**Rezepte und Warnungen aus dem Buch:** Lösungsschema in vier Schritten (Problem, Modell,
Lösen mit Freikörperbild und Abzählen „so viele Gleichungen wie Unbekannte“, Ergebnis
deuten); Ergebnisse nicht genauer als die Eingangsdaten; Momentenpunkt auf die
Wirkungslinien von Unbekannten legen, Probe um einen anderen Punkt; Symmetrie nutzen;
Grenzfälle prüfen; Kraft- und Momentenvektoren nie addieren; eine Kraft parallel zu
verschieben ändert ihre Wirkung (Versatzmoment); beim arctan den Quadranten beachten.
Winkel stehen in Buch, Skript und Blättern meist zur Waagrechten oder Senkrechten, nicht ab
der $x$-Achse: Die App übt beides (Fehlerregel „sin und cos vertauscht“). Dimensionsprobe:
Jeder Summand hat dieselbe Dimension. Achsen gedreht legen, damit Gleichungen entkoppeln
(Stufe 5). Druckfehler im Buch (Kapitel 8.5, Halbzylinder): Der Schwerpunktabstand ist dort
falsch gedruckt, richtig ist $\frac{4r}{3\pi}$; nicht übernehmen.

## Bilder, die die App selbst zeichnen muss

Alles neu gestaltet, nie nach Vorlage: Lagersymbole (Festlager, Loslager auch schräg,
Pendelstütze, Einspannung, Schiebehülse, Gelenk, Seil, Rolle), unterscheidbar wie im Skript
(Festlager direkt auf der Schraffur, Loslager mit Strich und Spalt oder mit Rollen); Balken
und Rahmen mit Maßketten, Kraftpfeilen mit Winkel, Momentbögen und Streckenlasten;
Achsenkreuz mit Drehsinn, bei Rahmen das globale System mit Strich und die lokalen Systeme;
Freikörperbilder (auch zweiteilig gegengleich); Lageplan, Krafteck und Parallelogramm;
Fachwerke mit Knoten- und Stabnummern, Schnittlinie und markierten Nullstäben;
zusammengesetzte Flächen mit Ausschnitten und Schwerpunkten; $N$-, $Q$-, $M$-Diagramme
untereinander mit gleicher $x$-Skala (positiv nach unten, ⊕/⊖, Eckwerte); Reibung mit
Klotz, schiefer Ebene, Seil um Scheibe, wobei drehbare Rolle und feststehender rauer
Zylinder deutlich verschieden aussehen. Räumliches nur vereinfacht: Quader und achsparallele
Rahmen in fester Schrägansicht oder in drei Ansichten, schlichte räumliche Lagersymbole
(Stütze, Bock, Kugelgelenk, Hülse, Scharnier, Kreuzgelenk), Einzelmoment als Doppelpfeil.
Grundlage ist die Zeichen-Grundlage aus M6b.

## Benötigte Mathematik (und wo die App sie schon übt)

- Winkelfunktionen, Grad und Bogenmaß, Quadrant beim arctan: Bausteine in M6, Bilder in M6b.
- Sinus- und Kosinussatz, Geometrie für Winkel aus Maßen (Hilfsgrößen, Steigungen): M6/M9.
- Determinante (Bestimmtheit, Ausnahmewinkel): M7.
- Vektoren in 2D und 3D, Betrag, Kreuzprodukt: M7.
- Lineare Gleichungssysteme mit 2 bis 6 Unbekannten, meist durch geschickte Wahl entkoppelt: M7/M9.
- Umstellen und allgemein mit Buchstaben rechnen („Zahlen erst am Schluss“): M3/M6.
- Polynome bis Grad 3 abschnittsweise, Ableiten, Integrieren, Extremum: M1, M9.
- e-Funktion und ln (Seilreibung), Ungleichungen (Haftgrenze, Selbstsperrung): M6.

## Gestaltung in der App (Wünsche des Nutzers, 13.11.2026)

- **Aufbau wie in den anderen Fächern:** Das Fach „Technische Mechanik“ bekommt Themen,
  zuerst das große Thema **Statik**. Darin stehen Unterthemen zum Ankreuzen und Mischen,
  so wie bei Chemie und den Mathe-Tätigkeiten (Regeln in `.claude/rules/auswahl.md`).
  Vorschlag für die Unterthemen: Kräfte zerlegen und zusammensetzen, Momente,
  **Freischneiden**, Lagerreaktionen, statische Bestimmtheit, mehrteilige Tragwerke,
  Fachwerke (darin einzeln wählbar: Nullstäbe, Knotenpunktverfahren, **Ritterschnitt**),
  räumliche Statik, Schwerpunkte, Schnittgrößen, Reibung.
- **Freischneiden als eigene Übung:** Die App zeigt ein Bild (Tragwerk, Hebel, Walze,
  Leiter …) und fragt nach dem Freikörperbild.
  - Geführt: mehrere Bilder zur Auswahl, eins richtig. Die falschen zeigen typische Fehler:
    Loslager mit zwei Kräften, Einspannung ohne Moment, Moment im Gelenk, Seil auf Druck,
    Normalkraft schräg statt senkrecht zur Fläche, Kraft vergessen, Kraft eingezeichnet, die
    das Teil selbst ausübt, Zwischenreaktion an beiden Teilen gleich gerichtet.
  - Frei: Man setzt die Kräfte an einem Punkt selbst, als Pfeile im Bild (Richtung wählen,
    Moment als Drehpfeil) oder als Vektor eingetippt, z. B. $(F_{Ax};\,F_{Ay})$. Die App
    prüft, ob die Kräfte zum Lager oder Kontakt passen; die Pfeilrichtung darf frei
    angenommen werden (ein negatives Ergebnis heißt dann nur „andersherum“).
- **Ketten wie bei den Rechnungen:** Aufgaben laufen Schritt für Schritt und lassen sich
  mischen: erst freischneiden, dann halb geführt die Gleichgewichtsgleichungen aufstellen
  (z. B. den fehlenden Term wählen oder den Momentenpunkt aussuchen), dann Punkt für Punkt
  lösen. Höhere Stufen verketten mehr Schritte (Stufe = Verschachtelung, nie neuer Stoff).
- **Ritterschnitt als eigene Übung** (Wunsch des Nutzers, 13.11.2026), in Schritten, die
  sich einzeln üben und zu einer Kette verbinden lassen:
  1. Schnitt legen: im Fachwerk drei Stäbe antippen (oder einen Stab und ein Gelenk).
     (drei Stäbe nicht alle am selben Knoten, oder ein Stab und ein Gelenk; das Fachwerk
     zerfällt in zwei Teile).
     Falsche Wahl: drei Stäbe an einem Knoten, nur zwei Stäbe, Schnitt trennt nichts.
  2. Teil wählen: welches Teil ist einfacher (weniger Lasten, Lagerkräfte schon bekannt)?
  3. Ritterpunkt wählen: den Schnittpunkt zweier geschnittener Stäbe antippen; dann bleibt in
     der Momentengleichung nur die gesuchte Stabkraft übrig. Er darf außerhalb des Teils
     liegen; sind zwei geschnittene Stäbe parallel, gibt es keinen (falsche Option), dann
     hilft die Kraftgleichung quer zu ihnen.
  4. Gleichung aufstellen (halb geführt) und die Stabkraft ausrechnen, Zug oder Druck angeben.
  Der Ritterschnitt kommt auch in den anderen Übungen vor: schätzen „Zug oder Druck?“,
  Fehler finden (falscher Ritterpunkt, Schnitt durch drei Stäbe an einem Knoten), Spielwiese
  (Last verschieben, Stabkraft ändert sich), Vergleich mit dem Knotenpunktverfahren.
- **Weitere Übungsarten** (vorgeschlagen, vom Nutzer alle gewünscht, 13.11.2026):
  1. *Erst schätzen, dann rechnen:* vor der Rechnung die Richtung einer Lagerkraft oder Zug
     und Druck eines Stabs tippen, danach mit dem Ergebnis vergleichen.
  2. *Momentenpunkt wählen:* „Um welchen Punkt rechnest du am besten?“ Richtig ist der Punkt,
     durch den die meisten Unbekannten gehen; ohne Rechnen.
  3. *Fehler finden:* eine fertig gerechnete Lösung mit genau einem Fehler (aus den
     Fehlerregeln oben), den falschen Schritt antippen.
  4. *Verläufe zuordnen:* zum Balken den passenden $Q$- oder $M$-Verlauf wählen, und
     umgekehrt zum Verlauf die passende Belastung.
  5. *Spielwiese:* Last oder Lager mit dem Finger verschieben, Lagerkräfte, Stabkräfte und
     Verläufe ändern sich sofort mit (aufwendigste Übung, passt zu „Bilder zum Anfassen“).
  6. *Vom echten Ding zum Modell:* zu einem Gegenstand (Leiter, Kran, Brücke, Hebel) das
     passende Modell wählen: welches Lager wo, welche Last wo.
  7. *Kurze Übungen für jeden Tag:* Wertigkeit der Lager, statisch bestimmt oder nicht,
     Nullstäbe antippen; wenige Minuten, über die Wiederholung.
  8. *Probeklausur* mit Zeit und Punkten wie bei Chemie, sobald eine Altklausur da ist.
- Bilder zeichnet die App selbst aus derselben Beschreibung, aus der sie rechnet
  (Zeichen-Grundlage aus M6b); Antippen und Pfeile setzen wie bei „Bilder zum Anfassen“.

## Ideen für die App (für den Plan von M11)

- **Kern ist ein Löser für Tragwerke in der Engine:** Beschreibung (Teile, Lager, Lasten,
  Maße als Vielfache von $a$) → Gleichungssystem → exakte Lösung mit Brüchen und Probe;
  aus derselben Beschreibung zeichnet die App das Bild. Daraus entstehen Lagerreaktionen,
  Bestimmtheit, Gelenkträger, Fachwerke und Schnittgrößen.
- **Baukasten für Abwechslung:** Lagerart (Fest–Los, Einspannung, Los schräg, Kragarm),
  Zahl und Art der Lasten (Einzelkraft, schräge Kraft, Einzelmoment, Rechteck- und
  Dreieckslast auch auf Teilstrecken), Zahl der Teile und Bereiche; Winkel und Längen aus
  „schönen“ Werten, damit nichts knapp an einer Grenze liegt. Fachwerke nach dem ersten
  Bildungsgesetz erzeugen (an zwei Knoten je ein neuer Stab, die sich in einem neuen Knoten
  treffen, nie beide auf einer Geraden), dann sind sie sicher bestimmt; Lasten nur an
  Knoten.
- **Allgemein und mit Zahlen:** Viele Ergebnisse als Term in $F$, $a$, $q$ prüfbar mit der
  vorhandenen Mathe-Engine; Zahlenergebnisse mit Toleranz und Einheit.
- **Geführt:** je Schritt eine Auswahl, falsche Optionen aus den Fehlern oben, z. B. „Welches
  Freikörperbild stimmt?“, „Welche Gleichung ist $\sum M^{(A)} = 0$?“, „Welcher $M$-Verlauf gehört
  zum Balken?“, „Wo liegt $M_{max}$?“, „Zug oder Druck?“, „Haftet oder rutscht er?“.
- **Antippen im Bild:** Nullstäbe markieren, Ritterpunkt wählen, Stützstellen setzen.
- **Wissensfragen und Lernkarten:** Axiome, Lagertabellen (eben und räumlich), Begriffe
  (Stab, Balken, Bogen, Scheibe, Rahmen), Annahmen des idealen Fachwerks, Nullstab-Regeln,
  Bestimmtheit (notwendig, nicht hinreichend), Faustregel für Verläufe, Konventionen der
  Schnittufer, Haften und Gleiten.
- **Selbstkontrolle wie auf den Blättern:** Die „Lösungsstellen“-Idee (Ziffernfolge ohne
  Komma) könnte die App als kleinen Tipp anbieten, bevor sie die Lösung zeigt. Anders als
  auf den Blättern nennt sie dabei Vorzeichen und die Größe, zu der die Ziffern gehören.
- **Nachschlagewerk (M12):** Lagertabellen, Schwerpunkttabelle der Grundflächen,
  Faustregel-Tabelle, Formeln für Bestimmtheit, alle Konventionen dieser Datei.

## Prüfung vom 15.11.2026

Auftrag des Nutzers: prüfen, ob diese Datei alles aus den Mechanik-Unterlagen vollständig und
richtig erfasst, und Lücken ergänzen. Jede Datei wurde geöffnet; Skripte und Blätter Seite für
Seite als Bild gelesen (Skizzen, Vorzeichen und Pfeile vergrößert), die Lehrbuch-Fotos
einzeln. Ergänzt und korrigiert wurde in den Abschnitten oben; hier stehen Bestand, Protokoll,
Lücken und Fragen.

**Bestand** (alles, was vorliegt; Unterlagen selbst nicht im Repo)

| Unterlage | Art | Seiten | geprüft |
| --- | --- | --- | --- |
| Kapitel 1 Einführung | Skript | 10 | alle |
| Kapitel 2 Grundlagen | Skript | 17 | alle |
| Kapitel 3 Zentrales ebenes Kräftesystem (am Ende Blatt 8) | Skript | 14 | alle |
| Kapitel 4 Allgemeines ebenes Kräftesystem (am Ende Blatt 11) | Skript | 22 | alle |
| Kapitel 5 Ebene Tragwerke (am Ende Blätter 12 und 13) | Skript | 26 | alle |
| Kapitel 6 Räumliche Statik (am Ende Blätter 14 und 15) | Skript | 16 | alle |
| Kapitel 7 Schwerpunkte (am Ende Blatt 16) | Skript | 19 | alle |
| Kapitel 8 Schnittgrößen (am Ende Blatt 17) | Skript | 46 | alle |
| Blätter 9, 10, 11, 12, 13, 16, 17, 18, 19 | Übungsblatt | je 1 | alle |
| Blätter 14 und 15 | Übungsblatt | 2 | alle |
| Lehrbuch „Technische Mechanik 1 (Statik)“ | 135 Fotos, meist Doppelseiten | S. IX–XI und 2–267 | alle |

Zusammen 18 Dateien (170 Skriptseiten, 11 Blattseiten) und 135 Fotos. Im Lehrbuch fehlen nur
Titel und Vorwort, S. 1 (Kapitelanfang), das Glossar ab S. 268 und das Stichwortverzeichnis;
S. 261 ist unten teils verdeckt (derselbe Inhalt steht auf den Nachbarseiten).

**Protokoll je Unterlage** (was neu aufgenommen oder korrigiert wurde)
- **Kapitel 1 bis 3, Blatt 8:** Blatt 8 entdeckt (vier Übungen ohne Lösungen: zwei Stäbe an
  einer Wand, Walze auf glatter schiefer Ebene am Seil, Walze über eine Stufe, Balken an
  glatter Wand mit Faden). Pendelstütze korrigiert (Kraft längs der Verbindungslinie der
  Gelenke, Form beliebig); Seilrolle (Lagerkraft halbiert den Winkel), ein- und zweiwertig,
  Schnitt- und Erstarrungsmethode, Kraftarten, Winkel aus Maßen, Fehler am Krafteck getrennt.
- **Kapitel 4, Blätter 9 bis 11:** parallele Kräfte zeichnerisch und entgegengesetzt,
  Momentensatz, Kräftepaar nur am starren Körper verschiebbar, Ersatzformen des Gleichgewichts
  mit den genauen Bedingungen, Lage der Resultierenden, Nachweisaufgabe (Dezimalwaage),
  Superposition am Fahrzeug, Feder und Laufrolle als Lager, Masse statt Gewichtskraft als
  Fehler. Blatt 11 gehört zu Abschnitt 4.6, nicht zu Kapitel 5.
- **Kapitel 5, Blätter 12 und 13:** kinematische Bedingung bei Lagermoment ergänzt,
  Determinante als sichere Prüfung, $f = g\,n - a - z$, Zählweise des Pendelstabs, ideales
  Fachwerk, einfacher Aufbau, beweglich im Großen und im Kleinen, Lagerknoten nie unbelastet,
  Ritterschnitt auch durch Stab und Gelenk, Ritterpunkt außerhalb und parallele Stäbe;
  Stolperstein „statisch unbestimmt“ im Skript.
- **Kapitel 6, Blätter 14 und 15:** was jedes räumliche Lager überträgt, Welle mit Moment
  um die Achse als 6. Unbekannte, nur parallele Lasten, Vorzeichenregel der
  Momentkomponenten, $\vec r_A$ im Skript und im Buch verschieden, $\sum M_A$ überall durch
  $\sum M^{(A)}$ ersetzt (die Datei widersprach sich dort selbst).
- **Kapitel 7, Blatt 16:** Schwerpunkttabelle genau gelesen (nur Flächen, halber Winkel im
  Bogenmaß, Abstand vom Mittelpunkt, welche Parabelfläche); Blatt 16 hat einen ausgesparten
  Vollkreis, keinen Kreisausschnitt; statische Momente stehen auch im Skript; Voraussetzungen
  der Schwerpunktarten; Lösungsstellen ohne Vorzeichen.
- **Kapitel 8, Blatt 17:** Drehsinn und Bezeichnungen in Kapitel 8, Lagerkräfte nach oben
  gezeichnet, Rahmen mit globalem und lokalen Systemen, Strichlinie und $x$-Richtung,
  Diagramme beim Rahmen (Skript uneinheitlich), räumliche Träger, vollständige Sprung- und
  Knickregeln, Randbedingungen korrigiert (Einspannung ohne Bedingung), Kandidaten für
  $M_{max}$ und Kontrollwerte. Die Vorzeichen auf Blatt 17 sind nur scheinbar verschieden
  (nachgerechnet).
- **Blätter 18 und 19, Lehrbuch Kapitel 9:** Reibungsformeln gegen das Buch geprüft und
  richtig; ergänzt: wann $\mu_0$, wann $\mu$, Seilreibung als Gleichung, Umschlingungswinkel
  aus der Geometrie und addiert, Rolle gegen festen Zylinder, Fahrzeug mit Zughakenhöhe,
  Selbstsperrung genauer, waagrechte Kraft an der schiefen Ebene, Vorgehen nach Bestimmtheit,
  Kippen kommt nicht vor. Normalkraft einheitlich $F_N$. Lösungsstellen von Blatt 19
  nachgerechnet (stimmen).
- **Lehrbuch Kapitel 1 bis 8, Anhang:** räumlicher zentraler Knoten, Zwei-Kräfte-Satz,
  grafoanalytischer Weg, glatte Berührung an Ecke und Kreis, Seil- und Kontaktkraft negativ
  heißt Modell ungültig, Parallelführung und Doppelstütze, Raumfachwerk, Gelenkbalken,
  Ausnahmewinkel, $x$ nach links, Föppl-Klammer, Diagramme im Buch positiv nach oben,
  Druckfehler beim Halbzylinder. Kapitel 8 (Arbeit, Stabilität) bleibt „nur im Buch“.
- **Druckfehler und Unstimmigkeiten in den Unterlagen** (nicht übernehmen): Fußzeilen „TM 3“
  auf den Blättern 9, 16 und 18; Blatt 17 trägt die Fußzeile einer älteren Zählung („Übung 6“);
  auf Blatt 12 fehlt in Übung 3 ein Maß (im Skript vorhanden) und steht ein verrutschter
  Hinweis; auf Blatt 13 fehlt in Übung 2 ein Winkel, und Übung 1 sagt nicht, ob die bekannte
  Stabkraft Zug oder Druck ist; Blatt 18, Übung 4 nennt keine Drehrichtung; der Lösungshinweis
  auf Blatt 18 schreibt $\mu$ statt $\mu_0$. Einige Skizzen in Skripten und Blättern stammen
  aus fremden Lehrbüchern und Aufgabensammlungen; nichts davon nachbauen.

**Fehlende Unterlagen**
- Skript zu Kapitel 9 Reibung (in jeder Gliederung angekündigt, Abschnitte 9.1 bis 9.3).
- Übungsblätter 1 bis 7 (nirgends erwähnt; vielleicht gibt es keine).
- Beiblatt zum Übungsblatt 16 mit den Tafeln der Grundflächen.
- Altklausur, Formelsammlung (für die Probeklausur und das Klausurniveau).

**Fragen an den Nutzer** (beantwortet am 15.11.2026)
1. Gibt es ein Skript zu Kapitel 9 (Reibung)? Die Gliederung jedes Skripts kündigt es an.
2. Gibt es Übungsblätter 1 bis 7, oder beginnt die Zählung bei Blatt 8?
3. Gibt es eine Altklausur und eine Formelsammlung, die in der Klausur erlaubt ist?
4. Ist das „Beiblatt zum Übungsblatt 16“ ein eigenes Blatt oder die Tabelle im Skript?

Antwort des Nutzers: Die vorliegenden Unterlagen sind alles, was es zu Technische Mechanik 1
gibt. Weiteres kommt höchstens im Laufe des Semesters. Bis dahin gilt: Reibung nach
Kapitel 9 des Lehrbuchs und den Blättern 18 und 19, Schwerpunkte nach der Tabelle im Skript,
Klausurniveau nach den Übungsblättern (eine Probeklausur erst, wenn eine Altklausur kommt).
