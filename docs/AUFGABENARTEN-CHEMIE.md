# Aufgabenarten und Rechenschemata aus den Unterlagen Chemie 1

Stand: 15.11.2026 (Prüfung Seite für Seite, Protokoll am Ende); erste Fassung
12.11.2026. Grundlage sind alle Chemie-Unterlagen, die der Nutzer hat: die
Übungsblätter „Atommodelle und Grundlagen“ (Datei „… und Trends“, mit
Musterlösung) und „Chemische Bindungen“ (mit Musterlösung), die Musterlösung zum
Übungsblatt „Zwischenmolekulare Kräfte und Stöchiometrie, Teil 1“ (ein eigenes
Aufgabenblatt dazu gibt es nicht), die beiden Altklausuren (Sommer 2025, Winter
2025/26) und Fotos aus dem Lehrbuch „Physik für Ingenieure“, Kapitel 8. Weitere
Unterlagen kommen laut Nutzer erst im Laufe des Semesters. Die neun Skripte sind
laut CHEMIE.md §1 bei S10 (11.11.2026) durchgesehen worden; bei der Prüfung am
15.11.2026 lagen sie nicht vor. Was nur aus den Skripten stammt, ist deshalb
nicht neu geprüft (Inhaltslandkarte in [CHEMIE.md](CHEMIE.md) §2).

Hier steht in eigenen Worten, **welche Arten** von Aufgaben es gibt, **nach
welchem Schema** man sie löst, welche **Fehler** typisch sind und **wo** sie in
der App stehen. Keine Aufgabentexte, keine Zahlen und keine Stoffe aus den
Unterlagen; die Unterlagen selbst liegen nie im Repo (CLAUDE.md, CHEMIE.md §9).
Ausgeschlossene Stoffe und Zahlen der Unterlagen stehen in CHEMIE.md §9.

Spalte „In der App“: Thema → Unterthema oder Rechenart. „neu“ heißt: noch nicht
vorhanden, mit Ziel (Schritt in docs/PLAN-M4.md).

## Ergebnis in Kürze

- **Teil 1 der Klausur (Aufgaben 1 bis 5)**: Jede Aufgabenart der Übungsblätter
  und der Altklausuren hat in der App schon Fragen oder Rechnungen, meist auf
  allen drei Stufen. Zwei kleine Lücken: die Ladungsbilanz einer Formel mit
  mehr als zwei Ionensorten und (Prüfung vom 15.11.2026) der Begriff Keramik als
  Beispiel für ionisch geprägte Werkstoffe (beide Abschnitt „Ionenbindung“).
- **Unterschied zur Klausur**: In der Klausur schreibt man selbst (Formel,
  Lewis-Formel, Gleichung, Ausdruck für K). Die App lässt dort meist wählen. Die
  Eingaben zum Selbst-Aufstellen sind als N2b bis N2f geplant (PLAN-M4.md, „Nach
  Teil 1 der Klausur“).
- **Teil 2 der Klausur (Aufgaben 6 und 7)**: Säure-Base und Redox fehlen noch,
  wie geplant (N3, N4). Ohne Skript lassen sie sich nicht genau zuschneiden; die
  Arten aus den Altklausuren stehen unten schon als Vorlage.
- **Punkte**: Die beiden Altklausuren verteilen die 50 Punkte etwas anders (im
  Winter mehr Gewicht auf Säure-Base und Redox, weniger auf Aufbau der Materie;
  Tabelle im nächsten Abschnitt). Die Probeklausur folgt dem Winter (PLAN-M4.md,
  „Probeklausur“).

## 0 Die Altklausuren im Aufbau (geprüft am 15.11.2026)

Beide Klausuren: 45 Minuten, 50 Punkte, sieben Aufgaben in derselben Reihenfolge
der Themen. Erlaubt sind Taschenrechner, eine Formelsammlung (im Sommer ein
DIN-A4-Blatt) und das Periodensystem auf der letzten Seite. Bei Auswahlfragen ist
genau eine Antwort richtig; der Lösungsweg zählt mit, es gibt Teilpunkte. Unter
jeder offenen Aufgabe ist ein Kästchenfeld zum Schreiben. Die Winterklausur hat
nach dem Deckblatt eine Leerseite.

| Aufgabe | Thema | Sommer 2025 | Winter 2025/26 | Form |
| --- | --- | --- | --- | --- |
| 1 | Aufbau der Materie | 8 | 5 | nur Auswahl (Ladungen der Teilchen, Massenzahl nur im Sommer, Isotope, Teilchenzahlen aus einem Kernsymbol, Valenzelektron, Valenzkonfiguration) |
| 2 | Periodensystem | 4 | 4 | nur Auswahl (Ordnungszahl oder Gemeinsamkeit einer Periode, Ähnlichkeit einer Gruppe, Block der Hauptgruppen, Trend in der Periode: im Sommer Atomradius, im Winter Elektronegativität) |
| 3 | Bindungen und Moleküle | 7 | 6 (2 + 3 · 1 + 1) | a offen: Ionen und Formel eines Salzes; b offen: Lewis-Formel, Paare am Zentralatom, Gestalt; c Auswahl zu zwischenmolekularen Kräften |
| 4 | Reaktionsgleichungen und Stoffmengen | 11 | 10 (2 + 4 + 4) | offen: Verbrennung eines Alkans aufstellen, molare Massen aller Stoffe, Masse eines Produkts aus der Masse des Brennstoffs |
| 5 | Gleichgewicht | 5 | 5 (c: 2) | a, b, d Auswahl (Gleichgewicht, Katalysator, exotherme Reaktion); c offen: Ausdruck für K_GG |
| 6 | Säure-Base | 9 | 10 (b 3, c 3, d 2) | a, e Auswahl; b offen: Protolyse mit Wasser und Paare; c offen: Lauge ansetzen; d offen: pH eines Puffers |
| 7 | Redox und Elektrochemie | 6 | 10 (b 4, c 2, d 2) | a Auswahl (Energieumwandlung); Sommer: Oxidationszahlen in einer Gleichung, ΔG aus der Zellspannung; Winter: Oxidationszahlen in vier Teilchen, freiwillige Reaktion aus zwei Standardpotentialen mit Teil- und Gesamtgleichung, Anode, Kathode und Elektronenfluss |
| Teil 1 (1 bis 5) | | 35 | 30 | |
| Teil 2 (6 und 7) | | 15 | 20 | |

Teilpunkte stehen nur in der Winterklausur bei einzelnen Teilen (in Klammern).
Teil 1 ist in beiden Klausuren fast gleich (dieselben Fragen mit anderen Stoffen);
in Teil 2 ändern sich auch die Arten (Puffer statt halber Neutralisation,
schwache Base statt schwacher Säure, Zelle aus zwei Metallhalbzellen statt
Brennstoffzelle).

**Angaben in den Klausuren:** Atommassen für Rechnungen als ganze Zahlen in der
Aufgabe; Säurekonstante, Zellspannung bzw. Standardpotentiale und
Faraday-Konstante in der Aufgabe; die Sommerklausur nennt auf dem Deckblatt
zusätzlich die Avogadro-Konstante, die keine ihrer Aufgaben braucht. Das
Periodensystem (in beiden Klausuren gleich) zeigt Symbol, Ordnungszahl und
Atommasse, meist mit einer Nachkommastelle, bei einigen radioaktiven Elementen
ganz; „Hauptgruppen“ und „Nebengruppen“ als Überschrift, keine Gruppennummern,
keine Elektronegativitäten, ohne Lanthanoide und Actinoide. Bei einem Element
der 7. Periode steht eine offensichtlich falsche Masse (Druckfehler). Die App
zeigt in der Probeklausur ebenfalls Atommassen mit einer Nachkommastelle
(PLAN-M4.md, S9b).

**Denkfehler, die die falschen Antworten der Altklausuren zeigen** (in eigenen
Worten; die meisten stehen schon als Denkfehler in der App, ob jeder vorkommt,
prüft N5):
- Aufbau: Massenzahl als Zahl einer einzelnen Teilchenart; Isotope mit gleicher
  Massenzahl oder anderer Protonen- bzw. Elektronenzahl; Massenzahl als
  Neutronenzahl; Valenzelektron im Kern, in der innersten Schale oder mit
  falscher Ladung; als Valenzkonfiguration die volle Edelgasschale, die falsche
  Schale oder die ganze Konfiguration.
- Periodensystem: Ordnungszahl als Neutronenzahl, Masse oder Schalenzahl;
  ähnliche Eigenschaften einer Gruppe wegen gleicher Schalenzahl, gleichen
  Radius, Kernladung, Ordnungszahl oder Atommasse; in einer Periode gleiche
  Valenzelektronen oder gleicher Radius; Hauptgruppen füllen d- oder
  f-Orbitale; Trend gleich, umgekehrt oder unregelmäßig.
- Zwischenmolekulare Kräfte: stärker als Atom- oder Ionenbindungen;
  Wasserstoffbrücken als kovalente Bindungen oder mit dem falschen Partneratom;
  Van-der-Waals-Kräfte nur bei Ionen oder nur bei polaren Molekülen.
- Gleichgewicht: Reaktionen stehen still oder sind beendet; gleich viel Produkt
  wie Edukt; alles umgesetzt; Hinreaktion schneller; nur Produkte da.
  Katalysator: bremst die Rückreaktion, wird verbraucht, verschiebt die Lage,
  ändert die Reaktionsenthalpie. Exotherme Reaktion: Katalysator, Erwärmen,
  Druck senken oder „gar nicht“.
- Säure-Base: Base gibt Elektronen oder ein Proton ab; Säure als
  Protonen- oder Elektronenakzeptor oder als Bildner von Hydroxid-Ionen;
  Äquivalenzpunkt immer bei 7, unter 7 „wegen Säureresten“ oder nur von
  Konzentration bzw. Temperatur abhängig.
- Redox: Richtung der Energieumwandlung vertauscht oder Wärme statt
  chemischer bzw. elektrischer Energie.

## 1 Aufbau der Materie (Klausuraufgabe 1)

| Art | Schema | Typische Fehler | In der App |
| --- | --- | --- | --- |
| Atommodelle beschreiben und je eine Grenze nennen | Modell → was es erklärt → was es nicht erklärt (kein Inneres; kein Kern; keine stabilen Atome und keine Linien; nur für Wasserstoff genau) | Grenzen zweier Modelle vertauscht | Atombau → Atommodelle (Fragen, Ordnen nach der Zeit) |
| Streuversuch deuten | fast leere Hülle → die meisten Teilchen fliegen durch; kleiner positiver Kern → Abstoßung, selten starke Ablenkung oder Umkehr; Größenordnungen Atom und Kern | Ablenkung durch Elektronen erklärt; Kern als groß angenommen | Atombau → Atommodelle |
| Ladung der Elementarteilchen | Proton +, Elektron −, Neutron 0 | Neutron und Proton vertauscht | Atombau (Fragen, Zuordnen), Klausuraufgabe 1 |
| Massenzahl, Ordnungszahl, Isotop erklären | Ordnungszahl = Protonen; Massenzahl = Protonen + Neutronen; Isotope: gleiche Protonen-, andere Neutronenzahl | Massenzahl als Neutronenzahl; Isotope mit anderer Protonenzahl | Atombau, Klausuraufgabe 1 |
| Protonen, Neutronen, Elektronen aus einem Kernsymbol, auch bei Ionen | p = unten; n = oben − unten; e = p − Ladung | Massenzahl als Neutronenzahl; Ladung mit falschem Vorzeichen verrechnet | Atombau → Rechnung `particles` (alle Stufen), Klausuraufgabe 1 |
| Schale und Orbital unterscheiden | Schale = alle Zustände mit gleichem n; Orbital = Aufenthaltsraum, keine Bahn, höchstens zwei Elektronen | Orbital als Kreisbahn | Elektronen (Fragen) |
| Valenzelektron erklären, Valenzkonfiguration wählen | äußerste besetzte Schale (Hauptgruppen) | innere Schale oder volle Konfiguration gewählt | Elektronen → `valenz`, Klausuraufgabe 1 |

## 2 Elektronen in der Hülle (Übung Atommodelle, Klausuraufgabe 1)

| Art | Schema | Typische Fehler | In der App |
| --- | --- | --- | --- |
| Konfiguration eines Atoms aufstellen, Valenzelektronen zählen | Besetzungsreihenfolge (Energieleiter), ab Kalium mit Edelgaskern | 3d vor 4s gefüllt; Elektronen falsch gezählt | Elektronen → `konfiguration` |
| Konfiguration eines Ions, gleiches Edelgas benennen | Kation: Elektronen von der äußersten Schale weg; Anion: auffüllen; Vergleich mit dem Edelgas gleicher Elektronenzahl | Elektronen addiert statt abgezogen | Elektronen → `ion-konfiguration` |
| Übergangsmetall-Ion und Ausnahmen (Cr, Cu) | bei Kationen zuerst die 4s-Elektronen abgeben; Cu und Cr mit halb- oder vollbesetzter d-Unterschale | zuletzt eingefüllte (3d) zuerst abgegeben; Ausnahme übersehen | Elektronen → `ion-konfiguration`, `konfiguration` (Vertiefung, Klausurniveau) |
| Element aus einer Valenzkonfiguration erkennen, mit Ordnungszahl, Periode, Gruppe | höchstes n → Periode; Valenzelektronen → Gruppe; Elektronen zählen → Ordnungszahl | Periode aus der Zahl der Valenzelektronen | Elektronen → `element-aus-valenz`, PSE → `steckbrief-rueckwaerts` |
| Kapazitäten von Unterschalen und Schalen | s 1, p 3, d 5, f 7 Orbitale, je zwei Elektronen; Schale 2n² | n² statt 2n²; Unterschalen der Schale vergessen | Elektronen → `schale`, `unterschale` |
| Kästchen nach Hund besetzen, ungepaarte Elektronen zählen | erst einzeln mit gleichem Spin, dann paaren | zu früh gepaart | Elektronen → `kaestchen` (zum Antippen, N2a) |
| Besetzungen nach Pauli und Hund beurteilen | gleiche Spins in einem Kästchen → Pauli verletzt; Paar vor Einzelbesetzung → nicht der Grundzustand | „nicht Grundzustand“ mit „verboten“ verwechselt | Elektronen (Bildfragen), Denkfehler zu Pauli und Hund |

## 3 Periodensystem und Trends (Klausuraufgabe 2)

| Art | Schema | Typische Fehler | In der App |
| --- | --- | --- | --- |
| Was haben Elemente einer Periode bzw. Gruppe gemeinsam? | Periode: gleiche Zahl besetzter Schalen; Gruppe: gleiche Zahl Valenzelektronen → ähnliche Eigenschaften | Periode und Gruppe vertauscht | PSE (Fragen), Klausuraufgabe 2 |
| Welche Orbitale füllt ein Block? | Gruppen 1–2: s; 13–18: p; Nebengruppen: d | p und d vertauscht | PSE (Fragen), Klausuraufgabe 2 |
| Ordnungszahl deuten | Zahl der Protonen | Neutronen oder Schalen | PSE, Atombau |
| Trend in Worten (Radius, Ionisierungsenergie, Elektronegativität) | in der Periode nach rechts: Kernladung wirkt stärker → Radius kleiner, IE und EN größer; in der Gruppe nach unten umgekehrt | Richtung verdreht; Radius „wächst mit der Ordnungszahl“ | Trends (Fragen, Bild mit Pfeilen), Klausuraufgabe 2 |
| Ionisierungsenergie und Elektronegativität erklären | Ionisierungsenergie: Energie, um einem Atom im Gaszustand ein Elektron zu entreißen; Elektronegativität: wie stark ein Atom die Elektronen einer Bindung anzieht; beide mit Ausnahmen | beide Begriffe verwechselt; Elektronegativität als Energie | Trends (Fragen, Karten) |
| Elemente nach einer Größe ordnen und begründen | Lage im PSE → Regel → Reihenfolge | Periode und Gruppe gemischt ohne Vergleichbarkeit | Trends → `ordnen-…`, `vergleich-…` |
| Isoelektronische Ionen nach Radius ordnen | gleiche Elektronenzahl → mehr Protonen = kleiner | nach Ladungsbetrag oder Masse geordnet | Trends → `ionenradien` |

## 4 Ionenbindung und Salze (Übung Bindungen I, Klausuraufgabe 3a)

| Art | Schema | Typische Fehler | In der App |
| --- | --- | --- | --- |
| Typische Ionenladung aus der Gruppe | Metalle geben ab (Gruppe 1, 2, 13), Nichtmetalle nehmen auf (16: −2, 17: −1); Edelgasregel als Begründung | Vorzeichen falsch; Gruppe 13 als +1 | PSE → `ionenladung` |
| Formel aus zwei Elementen oder aus Ionen, dazu die Ionen nennen (Klausur 3a) | Ladungen kreuzen, auf kleinste ganze Zahlen kürzen (Verhältnisformel); Molekül-Ionen in Klammern | nicht gekürzt; Klammer vergessen; Ladung als Index der eigenen Ionensorte | Salze → `salzformel` (Formel aus Namen), Klausuraufgabe 3 |
| Name aus Formel, mit römischer Ziffer bei mehreren möglichen Ladungen | Kation, dann Anion mit „-id“ (Molekül-Ionen eigene Namen); Ziffer = Ladung eines Ions | Ziffer als Anzahl der Ionen; Ziffer weggelassen | Salze → Name aus Formel, Ladung des Kations |
| Zerfall beim Lösen, Leitfähigkeit fest – Schmelze – Lösung | Gitter löst sich, Ionen hydratisiert und beweglich; fest leitet nicht | Lösung aus Atomen; fester Kristall leitet | Salze → `zerfall`, Fragen |
| Eigenschaften der Ionenkristalle (hoher Schmelzpunkt, spröde), auch an ionisch geprägten Keramiken | starke Anziehung im Gitter; verschobene Ebenen → gleiche Ladungen nebeneinander → Bruch | spröde „weil schwach gebunden“ | Ionenbindung (Fragen); **neu (klein)**: das Wort Keramik als Beispiel kommt in der App nicht vor (eine Frage oder ein Satz auf der Karte; Ziel N5, sonst Werkstoffkunde) |
| **Ladungsbilanz einer Formel mit mehreren Ionensorten prüfen** | je Ionensorte Anzahl · Ladung, alles addieren, Summe muss null sein | Ladung des Molekül-Ions aus der Zahl der O-Atome geraten; eine Ionensorte vergessen | **neu**: Rechenart „Ladungsbilanz“ bei Salze (Vertiefung, Klausurniveau), mit Mineralen und Doppelsalzen; Ziel N5 |

## 5 Metallbindung (Übung Bindungen II)

| Art | Schema | Typische Fehler | In der App |
| --- | --- | --- | --- |
| Elektronengasmodell erklären | positive Atomrümpfe, bewegliche Valenzelektronen, ungerichtete Anziehung | Rümpfe abwechselnd geladen wie im Salz | Metallbindung (Fragen) |
| Eigenschaften begründen: elektrische und Wärmeleitung, Verformbarkeit | bewegliche Elektronen (Wärme auch über Gitterschwingungen); ungerichtete Bindung, Ebenen gleiten ohne Bruch (Versetzungen) | Verformbarkeit „wegen schwacher Bindung“ | Metallbindung (Fragen) |
| Widerstand beim Erwärmen | stärkere Gitterschwingungen → mehr Stöße → Widerstand steigt | Widerstand sinkt oder bleibt | Metallbindung (Fragen) |
| Legierung erklären | Werkstoff aus mehreren Elementen, mindestens eines ein Metall; Fremdatome behindern das Gleiten | nur aus Metallen | Metallbindung (Fragen, Karte) |
| Metall und Ionenkristall vergleichen (Teilchen, Leitung, Verformbarkeit) | Tabelle aus drei Merkmalen | Merkmale vertauscht | Metallbindung (Fragen, Zuordnen) |
| Werkstoff für eine Anwendung wählen (Leiter oder Isolator) | Bindungsart → Eigenschaft → Eignung; eine Oxidkeramik mit ionischen und kovalenten Anteilen isoliert | Keramik als Leiter | Metallbindung (Fragen) |

Das Übungsblatt stellt viele Fragen in Anwendungen der Medizintechnik (Leiter in
Messgeräten, Drähte, Implantate, Knochenersatz, Kochsalzlösung). Anwendungsfragen,
die über die Bindung hinausgehen (z. B. Biokompatibilität, Korrosion,
Oxidschicht), gehören zur Werkstoffkunde (M5).

## 6 Moleküle, Gestalt, Hybridisierung (Übung Bindungen III bis V, Klausuraufgabe 3b)

| Art | Schema | Typische Fehler | In der App |
| --- | --- | --- | --- |
| Kovalente Bindung an einem zweiatomigen Molekül erklären | gemeinsames Elektronenpaar, von beiden Kernen angezogen; jedes Atom erreicht formal die Edelgaskonfiguration | Bindung als Übergabe von Elektronen (wie bei Ionen) | Moleküle (Fragen, Karten) |
| Lewis-Formel zeichnen, bindende und freie Paare am Zentralatom zählen | Valenzelektronen zählen → Bindungen → restliche als freie Paare → Oktett prüfen | freie Paare des ganzen Moleküls gezählt; Oktett verletzt | Moleküle → `lewis` (Bild wählen), Klausuraufgabe 3; selbst zeichnen: N2f |
| Einfach-, Doppel-, Dreifachbindung unterscheiden | Zahl gemeinsamer Paare; Mehrfachbindung kürzer und stärker | länger und schwächer | Moleküle, Metalle → `sigma-pi` |
| Bindung polar oder unpolar über ΔEN | Differenz der Pauling-Werte; gleiche Atome → 0 | Summe statt Differenz | Moleküle → `polaritaet` |
| Molekül polar? (aus Gestalt) | Bindungsdipole + Gestalt → heben sie sich auf? | polare Bindungen = polares Molekül | Moleküle → `polaritaet`, Fragen |
| VSEPR-Typ, Gestalt, Winkel | AXₙEₘ am Zentralatom → Anordnung der Paare → Gestalt ohne freie Paare | Gestalt aus der Paar-Anordnung statt aus den Atomen; freie Paare vergessen | Moleküle → `gestalt` (mit räumlichem Bild) |
| Hybridisierung, σ- und π-Bindungen | Zahl der Bindungspartner + freie Paare → sp, sp², sp³; σ durch Überlappung in der Achse, π seitlich aus nicht hybridisierten p-Orbitalen; Doppelbindung = 1 σ + 1 π, Dreifach = 1 σ + 2 π; Hybridisierung ist ein Modell, keine Messgröße | π-Bindungen bei der Hybridisierung mitgezählt | Metalle → `hybrid`, `sigma-pi` |
| VSEPR-Typ, Gestalt und Hybridisierung in einer Tabelle zuordnen | je Molekül: Paare am Zentralatom → AXₙEₘ → Gestalt → sp-Typ | Gestalt und Hybridisierung getrennt geraten | Moleküle → `gestalt`, Metalle → `hybrid` (einzeln; als Tabelle nicht) |

## 7 Zwischenmolekulare Kräfte (Übung, Klausuraufgabe 3c)

| Art | Schema | Typische Fehler | In der App |
| --- | --- | --- | --- |
| Begriffe erklären | Van-der-Waals bei allen Teilchen; Dipol-Dipol bei polaren; Wasserstoffbrücken bei H an N, O, F mit freiem Paar | Wasserstoffbrücke als kovalente Bindung; Van-der-Waals nur bei Ionen | ZMK (Fragen), Klausuraufgabe 3 |
| Stärkste Kraft eines Stoffs | H an N/O/F? → Brücken; sonst polar? → Dipol-Dipol; sonst Van-der-Waals | H-Brücke bei jedem H-haltigen Stoff | ZMK → `zmk-kraft` |
| Siedereihe ordnen und begründen | erst Art der Kraft, bei gleicher Art die Größe | nur nach Molmasse | ZMK → `zmk-sieden` |
| Mischbarkeit mit Wasser | Gleiches löst sich in Gleichem; OH-Gruppe → Brücken zu Wasser | unpolar mischbar | ZMK → `zmk-loesen`, Fragen |

## 8 Stöchiometrie (Übung Teil 1, Klausuraufgabe 4)

| Art | Schema | Typische Fehler | In der App |
| --- | --- | --- | --- |
| Gleichung ausgleichen | Atombilanz je Element, kleinste ganze Zahlen; nur Koeffizienten ändern | Indizes geändert | Gleichungen → `ausgleichen`; selbst eintippen: N2b |
| Vollständige Verbrennung eines Kohlenwasserstoffs | C → CO₂, H → H₂O, dann O₂; bei halben Zahlen alles verdoppeln | O₂ zuerst; halbe Koeffizienten stehen gelassen | Gleichungen → `verbrennung`, Klausuraufgabe 4 |
| Molare Masse aus Formel (mit gegebenen Atommassen) | Atome zählen (Indizes, Klammern) · Atommasse, summieren | Index nur aufs letzte Atom; Ordnungszahl statt Masse | Stoffmenge → `molmasse`, Klausuraufgabe 4 |
| n aus m, m aus n, M aus m und n | n = m / M (umstellen) | Bruch umgedreht | Stoffmenge → `stoffmenge` (alle Untertypen) |
| Umsatz: Masse eines Produkts aus Masse eines Edukts | m → n → Verhältnis der Koeffizienten → n → m | Verhältnis umgedreht; Massen direkt ins Verhältnis | Stoffmenge → `umsatz`, Klausuraufgabe 4 |

Atommassen: Die Klausuren geben ganze Zahlen vor, das Übungsblatt zwei
Nachkommastellen (nicht ganz einheitlich: für Wasserstoff steht ein gerundeter
Wert, in einer Lösung rechnet es mit dem genaueren, und eine Stoffmenge ist mit
zu wenig Ziffern angegeben). Die App rechnet mit den Werten, die in der Aufgabe stehen (ganz
oder mit einer Nachkommastelle, CHEMIE.md §4); die Toleranz von 1 % deckt die
anderen Schreibweisen ab. Nichts zu tun.

## 9 Gleichgewicht (Klausuraufgabe 5)

| Art | Schema | Typische Fehler | In der App |
| --- | --- | --- | --- |
| Was gilt im Gleichgewicht? | Hin- und Rückreaktion gleich schnell, Konzentrationen bleiben gleich (nicht gleich groß) | Reaktion steht still; gleich viel Produkt wie Edukt | Gleichgewicht (Fragen), Klausuraufgabe 5 |
| Was tut ein Katalysator? | senkt die Aktivierungsenergie, Gleichgewicht stellt sich schneller ein, Lage bleibt | verschiebt die Lage; wird verbraucht | Gleichgewicht, Energie (Fragen), Klausuraufgabe 5 |
| Ausdruck für K aufstellen | Produkte oben, Edukte unten, Koeffizienten als Exponenten | Koeffizient als Faktor; Bruch umgedreht | Gleichgewicht → `mwg`; selbst aufbauen: N2c. Die Sommerklausur schreibt die Gleichung dazu mit einfachem Pfeil, die Winterklausur mit ⇌; die App immer mit ⇌ (CHEMIE.md §5) |
| Le Chatelier bei exothermer Reaktion | Wärme ist „Produkt“ → kühlen begünstigt Produkte; Druck → Seite mit weniger Gasteilchen | Erwärmen; Katalysator | Gleichgewicht → `le-chatelier` |

## 10 Säuren und Basen (Klausuraufgabe 6, Teil 2) – noch nicht in der App

Zuschnitt nach dem Skript, sobald es da ist (N3). Aus den Altklausuren (geprüft
am 15.11.2026: beide Klausuren fragen a Definition nach Brønsted, b Protolyse
eines Stoffs mit Wasser – einmal eine Base, einmal eine Säure –, c Lauge
ansetzen, d pH, e Lage des Äquivalenzpunkts; d im Sommer bei halber
Neutralisation, im Winter mit beiden Konzentrationen eines Puffers):

| Art | Schema | Typische Fehler (vermutet) | Ziel |
| --- | --- | --- | --- |
| Säure und Base nach Brønsted | Säure gibt ein Proton ab, Base nimmt eins auf | Elektronen statt Protonen; Base „gibt OH⁻ ab“ | N3, Fragen |
| Protolyse mit Wasser aufstellen, korrespondierende Paare kennzeichnen | wer gibt das Proton ab, wer nimmt es auf; Paar = Teilchen vor und nach der Protonenabgabe | Paare über Kreuz (Säure mit fremder Base); Wasser nur in einer Rolle | N3, Rechnung „Protolyse“ (Bausteine wählen) |
| Lauge oder Lösung ansetzen | n = c · V (V in Liter), dann m = n · M | mL nicht umgerechnet; M falsch | **schon vorhanden**: Lösungen → `konzentration` |
| pH eines Puffers bzw. bei halber Neutralisation | pKs = −lg Ks; pH = pKs + lg(Base/Säure); bei halber Neutralisation pH = pKs | Verhältnis umgedreht; ln statt lg; Ks statt pKs | N3, Rechnung mit Engine |
| pH am Äquivalenzpunkt | schwache Säure + starke Base → über 7; schwache Base + starke Säure → unter 7; stark + stark → 7 | immer 7 | N3, Fragen |

## 11 Redox und Elektrochemie (Klausuraufgabe 7, Teil 2) – noch nicht in der App

Zuschnitt nach dem Skript (N4). Aus den Altklausuren (geprüft am 15.11.2026:
Sommer mit Elektrolyse, Brennstoffzelle, Oxidationszahlen in deren Gleichung und
ΔG aus der Zellspannung, im Text „EMK“ genannt; Winter mit galvanischer Zelle,
Oxidationszahlen in einem Element, zwei Verbindungen und einem Molekül-Ion sowie
einer Zelle aus zwei Metallhalbzellen):

| Art | Schema | Typische Fehler (vermutet) | Ziel |
| --- | --- | --- | --- |
| Energieumwandlung | galvanische Zelle: chemisch → elektrisch; Elektrolyse: elektrisch → chemisch | Richtung vertauscht | N4, Fragen |
| Oxidationszahlen in Verbindungen und Molekül-Ionen | Element 0; H meist +1, O meist −2; Summe = Ladung des Teilchens | Summe null statt Ionenladung; Element nicht 0 | N4, Rechnung mit Engine |
| Oxidationszahlen in einer Gleichung, Oxidation und Reduktion kennzeichnen | Zahl steigt = Oxidation (Elektronenabgabe), sinkt = Reduktion | Begriffe vertauscht | N4 |
| ΔG aus der Zellspannung | ΔG = −z · F · E, z = übertragene Elektronen je Formelumsatz der gefragten Menge | z zu klein (Elektronen je Atom statt je Molekül); Vorzeichen; J und kJ | N4, Rechnung |
| Galvanische Zelle aus zwei Standardpotentialen | höheres E⁰ wird reduziert (Kathode), niedrigeres oxidiert (Anode); Teilgleichungen, Gesamtgleichung; Elektronen fließen von der Anode zur Kathode; ΔE = E(Kathode) − E(Anode) | Anode und Kathode vertauscht; Halbgleichung nicht umgedreht; Elektronen nicht ausgeglichen | N4, Rechnung und Klausuraufgabe 7 |

## Lehrbuch „Physik für Ingenieure“, Kapitel 8 (gesichtet am 12.11.2026, geprüft am 15.11.2026)

Der Nutzer hat Fotos der Seiten 613 bis 703 des Kapitels „Atom- und Kernphysik“
hochgeladen (nur im Chat, nicht als Dateien). Das Kapitel ist damit **nicht ganz**
da: Seite 703 endet mitten im Abschnitt über Elementarteilchen (Standardmodell);
die Seiten danach bis zum Ende des Kapitels fehlen. Für Chemie 1 wird dieser Rest
nicht gebraucht. Nach
CHEMIE.md §1 dient das Buch als Gegenprobe und als Vorbild für Tabellen im
Nachschlagewerk; was über die Vorlesung hinausgeht, kommt nie in die Stufen.
Nichts aus dem Buch kommt ins Repo (Texte, Bilder, Tabellen, Zahlenbeispiele).

**Gegenprobe der Werte der App** (gerechnet mit den Werten der App):

| Größe | App | Buch | Urteil |
| --- | --- | --- | --- |
| Rydberg-Konstante | 1,097 · 10⁷ m⁻¹ | gleich auf vier Ziffern | passt |
| erste Linie der Balmer-Serie | etwa 656,3 nm | gemessen etwa 656,5 nm | passt (0,02 %) |
| Grenze der Balmer-Serie | etwa 364,6 nm | etwa 364,7 nm | passt |
| Ionisierungsenergie Wasserstoff aus h · c · R | etwa 13,6 eV | etwa 13,6 eV | passt |
| h, N_A, Massenverhältnis Proton : Elektron (1836) | wie im Buch gerundet | – | passt |
| Plätze je Unterschale, 2n² je Schale, Pauli, Quantenzahlen | wie im Buch | – | passt |
| atomare Masseneinheit u (ein Zwölftel eines Kohlenstoff-12-Atoms) | 1,66 · 10⁻²⁷ kg | gleich auf drei Ziffern | passt |
| Ladung und Masse von Proton, Neutron, Elektron (Proton und Neutron je etwa 1 u) | wie im Buch | – | passt |
| molare Masse = relative Atom- bzw. Molekülmasse in g/mol | wie im Buch | – | passt |
| Größe des Kerns | 10⁻¹⁵ m (Skript) | eher 10⁻¹⁴ m für schwere Kerne | Festlegung in CHEMIE.md §5 |

**Was das Kapitel bietet und wohin es passt:**

| Inhalt (in eigenen Worten) | Wohin |
| --- | --- |
| Geschichte der Atommodelle, Streuversuch, Größenordnungen von Atom, Kern und Teilchen | Nachschlagewerk Chemie (M12), Atombau |
| Linienspektrum des Wasserstoffs mit den Serien (Lyman, Balmer, Paschen, Brackett, Pfund), Bohrsche Postulate, Energien und Radien der Bohr-Bahnen | Nachschlagewerk Chemie (Vertiefung zu Licht und Rydberg-Formel); Rechnungen dazu nur, wenn die Vorlesung sie verlangt |
| Versuche zum Welle-Teilchen-Bild, Quantenzahlen und Entartung, Gestalt der Orbitale, Energieleiter der Unterschalen, Aufbau des PSE | Nachschlagewerk Chemie: Vorbild für selbst gezeichnete Tafeln (Orbitalformen, Energieleiter, Tabelle der Quantenzahlen) |
| Schrödinger-Gleichung, Operatoren, Unschärferelation, Quanten-Hall- und Tunneleffekt, Magnetismus von Elektron und Kern | über die Vorlesung hinaus; höchstens Physik (M10) |
| Röntgenstrahlung, Computertomografie, Molekülspektren | Physik (M10); Molekülorbitale höchstens als Vertiefung zu Zusatz 3.4 im Nachschlagewerk |
| Atomkern: Massenzahl, Isotope, Atommasseneinheit, Massendefekt und Bindungsenergie | Isotope und u schon in der App; Massendefekt und Bindungsenergie: Physik (M10) |
| Zerfallsarten (α, β⁻, β⁺, Elektroneneinfang, γ) mit Kerngleichungen | Physik (M10); im Nachschlagewerk Chemie als Ausblick bei Isotopen |
| Zerfallsgesetz, Halbwertszeit, Aktivität | Physik (M10); als Formel auch gut für „Gleichungen umstellen“ (e- und ln-Gleichungen) |
| Kernspaltung, Reaktoren, Kernfusion, Elementarteilchen | Physik (M10), nur Wissen |

**Was die Prüfung vom 15.11.2026 für Chemie zusätzlich fand** (nur
Nachschlagewerk oder Ausblick, nichts für die Stufen):
- Periodensystem: das Buch erwähnt, dass sich Elemente einer Periode im
  Säure-Base-Verhalten ihrer Oxide unterscheiden (basisch links, sauer rechts).
  Passt zu Teil 2 (Säure-Base), sobald das Skript da ist.
- Spektroskopie als Werkzeug der analytischen Chemie (Emission, Absorption;
  Elemente in sehr kleinen Mengen nachweisen): Nachschlagewerk bei Licht.
- Potenzialkurve zweier Atome, bindendes und nicht bindendes Molekülorbital:
  Vertiefung zu Zusatz 3.4. Schwingungen von Molekülen: schwingt ein Molekül,
  ohne dass sich sein Dipolmoment ändert (etwa eines aus zwei gleichen Atomen),
  nimmt es kein Infrarot auf (Bezug zu Dipol und Polarität).
- Elektronen im Metall als „Gas“ in einem Potenzialtopf (Fermi-Energie,
  Austrittsarbeit): Vertiefung zur Metallbindung; Dotierung von Halbleitern
  und Kristallen in Strahlungsdetektoren.
- Plasma als vollständig ionisiertes Gas (bei der Kernfusion): Ausblick bei den
  Aggregatzuständen.
- Kühlmittel in Reaktoren: Salzschmelzen aus Fluoriden, flüssiges Natrium (heftige
  Reaktion mit Wasser), eine Blei-Bismut-Legierung mit niedrigem Schmelzpunkt:
  Anwendungsbeispiele fürs Nachschlagewerk (Salzschmelze, Legierung).
- Aktivität aus der Masse über molare Masse und Avogadro-Konstante, Energie aus
  einer Masse Kernbrennstoff über die Stoffmenge: Rechnungen mit Stoffmenge, aber
  Physik (M10).

Keine Rechenaufgabe des Kapitels gehört zum Stoff von Chemie 1; eine Gegenprobe
mit Aufgaben aus dem Buch entfällt deshalb. Das Kapitel Festkörperphysik
(Bändermodell, Halbleiter; passend zu Zusatz 3.4 und Werkstoffkunde) ist am 13.11.2026
gesichtet: [WERKSTOFFKUNDE.md](WERKSTOFFKUNDE.md), Abschnitt „Lehrbuch“ (Bindungsarten,
Bändermodell und Dotierung fürs Nachschlagewerk Chemie).

## Stand der Umsetzung

- Aufgaben 1 bis 5 der Klausur: vorhanden (M4, S1 bis S11, N1, N2a).
- Neu aus dieser Durchsicht: Ladungsbilanz mit mehreren Ionensorten (Ziel N5).
- Geplant: Eingaben zum Selbst-Aufstellen N2b bis N2f; Säure-Base N3; Redox N4
  (beide brauchen die Skripte).
- Klein, aus der Prüfung vom 15.11.2026: Begriff Keramik bei Ionenbindung (Ziel N5).

## Prüfung vom 15.11.2026

Auftrag des Nutzers: prüfen, ob diese Übersicht und die Inhaltslandkarte in
CHEMIE.md §2 alles aus den Chemie-Unterlagen vollständig und richtig erfassen.
Jede Datei wurde geöffnet, Seite für Seite gelesen (Text und Bilder: Kästchenfelder,
Lewis-Formeln, Periodensystem) und gegen beide Stellen abgeglichen.

| Unterlage | Art, Umfang | Befund |
| --- | --- | --- |
| Übungsblatt „Atommodelle und Grundlagen“ | PDF, 3 Seiten, 14 Aufgaben (zwei tragen die Nummer 13) | Titel korrigiert (Datei heißt „… und Trends“); ergänzt: Begriffe Ionisierungsenergie und Elektronegativität erklären |
| Musterlösung dazu | PDF, 4 Seiten | passt zur Übersicht; Größenordnung des Kerns wie im Skript (CHEMIE.md §5), Konfigurationen mit 3d vor 4s geschrieben (CHEMIE.md §5) |
| Übungsblatt „Chemische Bindungen“ | PDF, 4 Seiten, 32 Aufgaben in fünf Teilen | ergänzt: Keramik als Beispiel, Anwendungen der Medizintechnik, kovalente Bindung am zweiatomigen Molekül, Tabelle aus VSEPR-Typ, Gestalt und Hybridisierung; „Gitter“ in CHEMIE.md §2 gestrichen (kein Gittertyp gefragt) |
| Musterlösung dazu | PDF, 8 Seiten, mit vier kleinen Bildern (Lewis-Formeln mit Strichen, eine räumlich mit Keilen, eine ohne freie Paare an den Außenatomen) | ergänzt: Wärme auch über Gitterschwingungen, Versetzungen, σ und π, Hybridisierung als Modell; Fehler der Unterlage siehe unten |
| Musterlösung „Zwischenmolekulare Kräfte und Stöchiometrie, Teil 1“ | PDF, 2 Seiten (ohne eigenes Aufgabenblatt) | passt zur Übersicht; ergänzt: Atommassen mit zwei Nachkommastellen, nicht ganz einheitlich |
| Altklausur Sommer 2025 | PDF, 10 Seiten (Deckblatt, 8 Seiten Aufgaben, Periodensystem) | neu: Abschnitt 0 mit Punkten, Formen, Angaben und Denkfehlern; einfacher Pfeil bei einem Gleichgewicht |
| Altklausur Winter 2025/26 | PDF, 11 Seiten (Deckblatt, Leerseite, 8 Seiten Aufgaben, Periodensystem) | wie oben; Teilpunkte nur hier |
| Lehrbuch Kapitel 8 | 46 Fotos im Chat (Seite 613 und 45 Doppelseiten bis 703) | korrigiert: nicht das ganze Kapitel; ergänzt: drei Zeilen der Gegenprobe, sieben Bezüge zu Chemie (alle nur Nachschlagewerk oder Ausblick) |

**Fehler und Auffälligkeiten in den Unterlagen** (die App folgt ihnen nicht):
- Musterlösung Bindungen: Bei der Begründung der Ionenladungen steht für das
  dreiwertige Metall „Gruppe 3“; gemeint ist die III. Hauptgruppe, also Gruppe 13
  (die App sagt 13, CHEMIE.md §3). Ladungen von Molekül-Ionen stehen an einer
  Stelle ohne Hochstellung.
- Musterlösung Stöchiometrie: Atommasse von Wasserstoff gerundet angegeben, in
  einer Lösung aber genauer gerechnet; eine Stoffmenge mit zu wenig Ziffern.
- Übung Atommodelle: zwei Aufgaben mit derselben Nummer.
- Altklausuren: im Periodensystem eine falsche Masse in der 7. Periode; in der
  Sommerklausur ein Gleichgewicht mit einfachem Pfeil.
- Größe des Atomkerns: Übung 10⁻¹⁵ m, Lehrbuch eher 10⁻¹⁴ m (Festlegung in
  CHEMIE.md §5).

**Teil 2 (Säure-Base, Redox):** Skripte dazu liegen nicht vor; Abschnitte 10
und 11 beruhen nur auf den Altklausuren. **Gläser** kommen in keiner Unterlage
vor (im Lehrbuch nur als Material, dessen Dicke man mit Strahlung misst).
**Keramik** kommt im Übungsblatt Bindungen vor: ionisch geprägte Keramik
(Schmelzpunkt, Sprödigkeit) und eine Oxidkeramik mit ionischen und kovalenten
Anteilen als Isolator; in den Klausuren nur ein solches Oxid als „ionisches
Salz“. **Eigenschaften von Lösungen**: Lösen eines Salzes mit Hydratation und
(aq), Leitfähigkeit der Lösung im Vergleich zu Kristall und Schmelze (abhängig
von Temperatur und Konzentration), Mischbarkeit mit Wasser; in den Klausuren
Lösung ansetzen, pH eines Puffers, Lage des Äquivalenzpunkts und die Elektrolyse
von Wasser.

**Nicht vorliegend** (deshalb nicht geprüft, nichts aus dem Gedächtnis):
- die neun Skripte (Einführung, Aufbau der Materie, Trends, Ionenbindung,
  Metallbindung, Kovalente Bindung, Zwischenmolekulare Kräfte, Stöchiometrie,
  Gleichgewicht); die Zeilen dazu in CHEMIE.md §2 sind Stand S10;
- Skripte zu Säure-Base und zu Redox und Elektrochemie, Übungsblätter zu
  Gleichgewicht und Energie, zu Säure-Base, zu Redox und Stöchiometrie Teil 2;
- die zwei Mappen mit Mitschriften (CHEMIE.md §1, nur Ideen);
- Lehrbuch Kapitel 8 ab Seite 704.
Laut Nutzer kommen weitere Unterlagen erst im Laufe des Semesters.

**Fragen an den Nutzer:**
1. CHEMIE.md §1 und §2 beschreiben neun Skripte (die Vorlesungsfolien zu den
   Kapiteln, je ein PDF), die bei S10 vorlagen. Laut Nutzer gibt es nur die oben
   genannten Unterlagen; auf Nachfrage war unklar, welche Skripte gemeint sind.
   Offen: Hat der Nutzer diese Folien (etwa aus dem Kursraum der Hochschule)?
   Bis sie wieder hochgeladen werden, bleiben ihre Zeilen ungeprüft.
2. Erledigt (Antwort des Nutzers vom 15.11.2026): CHEMIE.md §1 nannte Kapitel 8
   „vollständig“ und das Kapitel Festkörperphysik „fehlt noch“; beides ist dort
   korrigiert.
