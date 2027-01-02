# Entscheidungen

Wörtlich aus docs/ROADMAP.md hierher verschoben (Stand vor dem Umbau).
Neue Entscheidungen unten anfügen.

- 28.10.2026: Plan M1 freigegeben. Stufe 4 vorgezogen (Schritt 7).
- 28.10.2026: Handy-Test über GitHub Pages, Repo ist dafür öffentlich.
  Adresse: https://mathemann04.github.io/lern-app/
- 28.10.2026: Claude erstellt am Ende jeder Sitzung den Pull Request selbst.
- 28.10.2026: Definitionsbereich nach deutscher Schulkonvention: Wurzeln aus
  negativen Zahlen sind nicht definiert, auch nicht die dritte Wurzel
  (änderbar, falls das Skript es anders handhabt). Für ungerade Wurzeln ersetzt seit M6 Schritt 4c (12.11.2026).
- 29.10.2026: Geführter Modus für Produkt und Quotient: $u'$, $v'$, dann
  Einsetzen (Antworten als eingesetzte Formel, Ergebnis danach
  zusammengefasst). Kettenregel: äußere Ableitung nach $u$, innere
  Ableitung, Zusammensetzen. Ein Faktor davor wird beim Einsetzen mitgeführt.
- 29.10.2026: Bei der Regelwahl gilt die Produktregel bei Brüchen und bei
  Potenzen wie $\sin^2 x$ nie als falsch (gleichwertiger Weg).
- 29.10.2026: Neue Fehlerregeln: $(\ln x)' = \ln x$, $(\ln x)' = \frac{1}{\ln x}$,
  Exponent nicht als Faktor nach vorne geholt ($(x^3)' = x^2$).
- 29.10.2026: Freier Modus: Eingabe mit MathLive und eigener
  Bildschirm-Tastatur (lädt erst im freien Modus, offline vorgehalten),
  eigener Leser für die Eingabe (`src/engine/parse/`). Richtig ist jede
  gleichwertige Form; geprüft an den Werten im Definitionsbereich, nicht nur
  über die Normalform (die darf den Definitionsbereich vergrößern). Erkannt
  werden alle typischen Fehler, dazu „Funktion selbst eingegeben",
  „Vorzeichen falsch" und „falscher Zahlenfaktor". Moduswahl „Geführt/Frei"
  auf der Startseite, gespeichert.
- 29.10.2026: Stufe 4 geführt und frei. Rechenweg gröber: Bei der
  Kettenregel entfällt der eigene Schritt „Äußere Ableitung"; deren typische
  Fehler erscheinen beim Zusammensetzen. Bleibt bei der Regelwahl keine
  sicher falsche Regel, kommt die Faktorregel als falsche Option dazu (wenn
  sie nirgends gebraucht wird); sonst entfällt die Regelwahl (etwa 4 % der
  Stufe-4-Aufgaben).
- 29.10.2026: Endform löst Doppelbrüche auf (wie im Skript):
  $\frac{(-3x^4 + x^3 - 3x^2 + 2x)e^{-3x}}{(x^2+1)^{3/2}}$ statt eines
  Bruchs im Bruch. Lange Formeln werden am Handy automatisch etwas kleiner
  gesetzt.
- 29.10.2026: Fortschritt: Eine Aufgabe zählt als „ohne Fehler", wenn keine
  falsche Antwort gegeben wurde (Tipp ist erlaubt, aufgedeckter Lösungsweg im
  freien Modus nicht). Vorschlag „Eine Stufe höher?" bei mindestens 8 von den
  letzten 10 Aufgaben einer Stufe ohne Fehler; nach „Später" erst wieder nach
  10 weiteren Aufgaben. Fehlerstatistik zählt im geführten Modus nur den
  ersten Fehlgriff je Schritt, im freien Modus jeden typischen Fehler einmal
  je Aufgabe. Gezieltes Üben sucht Aufgaben, in denen genau dieser Fehler
  passieren kann, zuerst in der gewählten Stufe; im geführten Modus erscheint
  er dann sicher als Antwort. Speicher-Format Version 2 (mit Fortschritt).
- 29.10.2026: Lernkarten: eine Karte je Regel der Stufen 1 bis 4 (15 Karten)
  mit Formel, Merksatz, Beispielen mit Rechenweg aus der Engine und typischen
  Fehlern. Aus einer Aufgabe öffnen sie sich als Fenster über der Aufgabe;
  bei der Regelwahl mit allen angebotenen Regeln, damit die Antwort nicht
  verraten wird. Beispiele, die Teil der Aufgabe sind, werden dort nicht
  gezeigt. Lernkarten zählen wie ein Tipp (Aufgabe bleibt „ohne Fehler").
- 29.10.2026: Lernkarten in Ordnern nach Themen (bisher „Ableitungen"), im
  Ordner die Namen der Formeln mit den Formeln. Hauptmenü als Leiste unten
  (Start, Lernkarten, Fortschritt, Einstellungen), am Laptop oben; in
  Aufgaben ausgeblendet. Unterseiten haben oben einen Zurück-Knopf.
- 29.10.2026: Stufe 5 (ohne implizites Ableiten) geführt und frei.
  Logarithmisches Ableiten in vier Schritten (Regel, Logarithmieren, rechte
  Seite ableiten, mit $f(x)$ malnehmen). Neue typische Fehler für
  $x^x$, $\arcsin$, $\sinh$, $\tanh$ und die Areafunktionen. Die Ableitung
  der Umkehrfunktion steht als Herleitung auf der Lernkarte; eigene
  Aufgaben dazu bei Bedarf später. Mathe-Tastatur mit zweiter Seite „Mehr
  Funktionen". Aufgaben zum impliziten Ableiten wurden bis Schritt 11
  übersprungen.
- 29.10.2026: Implizites Ableiten geführt und frei. Geführt in drei
  Schritten: einen Term mit $y$ ableiten (die neue Idee: Faktor $y'$),
  beide Seiten ableiten, nach $y'$ auflösen. Ergebnis $y'$ in $x$ und $y$;
  im freien Modus zählt jede Form, die auf der Kurve denselben Wert hat
  (mit „$y' =$" davor oder ohne). Wer $y$ durch einen Term mit $x$ ersetzt,
  bekommt den Hinweis, $y$ stehen zu lassen. Taste $y$ auf der
  Mathe-Tastatur (statt $\pi$, das in keiner Aufgabe vorkommt). Namen
  typischer Fehler setzen Zeichen wie $y$ oder $\ln a$ jetzt als Formel.
- 29.10.2026: Aufbau wie bei Brilliant: Startseite mit den Fächern als
  Überschriften und ihren Gebieten als Kacheln (Kommendes blass mit
  „kommt bald"), Gebiet → Themen → Stufen. Karte „Weitermachen" ganz oben.
  Ableiten gehört zur Differentialrechnung. Neue Fächer, Gebiete und Themen
  kommen in `src/ui/catalog.ts` dazu.
- 29.10.2026: Meilenstein 1 abgeschlossen (Schritt 12: Animationen,
  Tippflächen, Ladezeit).
- 29.10.2026: Brüche und Formeln umstellen getrennt (Wunsch des Nutzers):
  zwei Themen im Gebiet „Grundlagen" und zwei Meilensteine (M2 Brüche,
  M3 Formeln umstellen); die späteren Meilensteine rücken eine Nummer
  weiter.
- 29.10.2026: Plan M2 freigegeben mit zwei Ergänzungen des Nutzers:
  „fiesere" Bausteine in den Stufen 4 und 5 ($e^x$, $\ln x$, $\sin x$;
  in Stufe 5 auch $\sqrt{x}$ und Winkelfunktionen mit ihren Regeln) und
  ein neues Aussehen als Schritt 1 (dunkles Design wie das Gerät oder fest
  gewählt, Farben je Gebiet, farbige Symbole wie bei Brilliant).
- 29.10.2026: Neues Aussehen (Schritt 1 von M2): Hell/Dunkel in den
  Einstellungen („Automatisch" wie das Gerät, „Hell", „Dunkel"). Farben je
  Gebiet: Grundlagen orange, Differentialrechnung blau, Integralrechnung
  violett, Formeln mit Einheiten pink, Statik türkis; Startseite, Menü und
  Einstellungen bleiben Blaugrün. Farbige Bilder für Gebiete und Themen;
  „kommt bald" zeigt das Bild blass.
- 29.10.2026: Bruch-Engine (Schritt 2 von M2): rechnet exakt mit Polynomen
  statt mit Zahlenstellen, zerlegt wie im Skript (ausklammern, binomische
  Formeln, $x^2 + px + q$), Ergebnis mit ausmultipliziertem Zähler und
  Nenner in Faktoren; „gilt für $x \neq \dots$" bei Aufgaben mit $x$. 23
  typische Fehler, Bruchaufgaben in der Formel-Galerie.
- 30.10.2026: Mehrere Themen (Schritt 3 von M2): Das Gebiet „Grundlagen"
  ist offen mit „Brüche" (Stufe 1 und 2 geführt), „Formeln umstellen" und
  „Potenzen, Wurzeln, Logarithmen" kommen bald. Jedes Thema merkt sich
  seine Stufe, „Weitermachen" führt zum zuletzt geübten Thema, Fortschritt
  und häufigste Fehler stehen je Thema. Speicher Version 3; der alte Stand
  gehört zum Ableiten. Adressen mit Thema (`#/ueben/brueche/1-88`), alte
  Adressen führen zum Ableiten. Der freie Modus fehlt bei Brüchen noch
  (Schritt 5), deshalb steht „Frei" dort auf „kommt bald".
- 30.10.2026: Geführter Modus für Brüche: Ein Schritt ohne passenden
  typischen Fehler wird nicht einzeln abgefragt (z. B. der Hauptnenner bei
  $2 - \frac{3}{5}$), Malnehmen und Kürzen sind ein Schritt. Zwei neue
  typische Fehler: „Nur den Zähler oder nur den Nenner gekürzt" und „Beim
  Malnehmen den Kehrwert genommen". „Zähler plus Zähler, Nenner plus
  Nenner" gibt es im geführten Modus nach dem Erweitern
  ($\frac{9}{12} + \frac{10}{12} = \frac{19}{24}$). Gezieltes Üben
  funktioniert für Brüche schon (vorgezogen aus Schritt 7).
- 30.10.2026: Schreibweise der Brüche: Der Zähler beginnt möglichst mit
  Plus ($\frac{b - a}{ab}$ statt $-\frac{a - b}{ab}$); nur wenn alles
  negativ ist, steht das Minus vor dem Bruch.
- 30.10.2026: Stufen 3 und 4 bei Brüchen (Schritt 4 von M2): Zerlegen mit
  Tipps je Art (ausklammern, binomische Formel, $x^2 + px + q$),
  Hauptnenner mit Termen, Doppelbrüche Schritt für Schritt; ab Stufe 4 sind
  Erweitern und Zusammenfassen ein Schritt. Sieben neue Lernkarten, darunter
  „Bausteine wie $e^x$". Falsche Ergebnisse mit Klammern bleiben als
  Produkt stehen.
- 30.10.2026: Freier Modus für Brüche (Schritt 5 von M2): Richtig ist jede
  gleichwertige Form, die fertig ist (ein Bruch, zusammengefasst,
  vollständig gekürzt); der Nenner darf ausmultipliziert oder als Produkt
  dastehen. Richtig gerechnet, aber nicht fertig gibt einen Hinweis, was
  fehlt, und zählt nicht als Fehler. Die Mathe-Tastatur zeigt nur die
  Buchstaben der Aufgabe (bei Bausteinen dazu $e^x$, $\ln$, $\sin$,
  $\cos$). Der freie Modus ist für alle Themen gleich gebaut; neue Themen
  liefern nur noch Tastatur und Prüfung.
- 30.10.2026: Fehler behoben (vom Nutzer gemeldet): Im dunklen Design war
  die Eingabe im freien Modus auf manchen Handys schwarz auf schwarz. Das
  Eingabefeld nimmt seine Farben jetzt aus der App statt vom Browser,
  Cursor und Markierung folgen der Einstellung „Aussehen". Die Spalten der
  Mathe-Tastatur stehen jetzt genau untereinander.
- 30.10.2026: Stufe 5 bei Brüchen (Schritt 6 von M2): mehrere Rechenarten,
  verschachtelte Doppelbrüche, zwei Variablen (Differenzenquotient),
  Wurzeln und Winkelfunktionen mit ihren Regeln, e-Funktion. Ergebnisse wie
  im Skript ($\frac{6}{\cos^2 x}$, $\tan x$, $\frac{2\sqrt{x}}{x - 25}$);
  im freien Modus zählt jede gekürzte Form, auch $\frac{6}{1 - \sin^2 x}$.
  Drei neue typische Fehler: „Quadrat vergessen", „Beim Quadrieren das
  Mittelglied vergessen" (auch $(x + h)^2 = x^2 + h^2$) und „Im Inneren
  einer Funktion gekürzt" ($\frac{e^{2x}}{e^x} = e^2$; die Variante mit
  $\sin(2x)$ entfällt, weil $\sin(2x)$ in keiner Aufgabe vorkommt). Neue
  Lernkarte „Bausteine mit eigenen Regeln".
- 30.10.2026: Meilenstein 2 abgeschlossen (Schritt 7: Durchgang durch alle
  Seiten der Brüche, lange Formeln setzen sich kleiner statt umzubrechen,
  Doppelbrüche in voller Größe, Tippflächen mindestens 44 px, Offline-Test
  für Brüche). Als Nächstes: Plan für M3 (Formeln umstellen).
- 30.10.2026: Plan M3 überarbeitet (Wunsch des Nutzers): deutlich
  schwerere Aufgaben, vor allem in Stufe 5 (e-Funktion, $\ln$,
  Substitution, $pq$-Formel). Mathe und Physik getrennt: M3 heißt
  „Gleichungen umstellen" (reine Mathematik mit $x$, $y$, $a$, $b$, $c$,
  $k$); Formeln mit Zeichen der Physik und „Aufgaben lösen" (Formel wählen,
  umstellen, Werte mit Einheiten einsetzen) kommen in M6 (heute M10) und nutzen
  dieselbe Engine.
- 30.10.2026: Plan M3, 3. Fassung (Wunsch des Nutzers: Stufen 4 und 5
  noch schwerer, „fast alle Themengebiete"): Stufe 3 mit Wurzeln, Stufe 4
  verschachtelt (e und $\ln$ ineinander, Wurzeln in Wurzeln, Potenz- und
  Logarithmusgesetze, Winkel- und Hyperbelfunktionen, Scheinlösungen),
  Stufe 5 quer durch die Mathematik (Ableitung, Integral, Summe und Reihe,
  Grenzwert, komplexe Zahl, Determinante, Vektor, Differentialgleichung:
  erst ausrechnen, dann umstellen). 7 statt 6 Schritte.
- 30.10.2026: Plan M3 freigegeben. Schritt 1: Umstell-Engine für die
  Stufen 1 bis 3 (schälen von außen nach innen; bei mehrfacher Variable
  Nenner beseitigen, ausmultiplizieren, sortieren, ausklammern, teilen;
  Wurzeln allein stellen und quadrieren, √x als Unbekannte), Endform über
  die Bruch-Engine mit beliebigen Buchstaben, elf typische Fehler plus die
  Fehler aus „Brüche" beim Zusammenfassen, Galerie „Umstellen". Gegenprobe
  durch Einsetzen; beim Quadrieren merkt sich die Engine, wann es eine
  Lösung gibt (z. B. $y^2 < a$ bei $y = \sqrt{x + a} - \sqrt{x}$).
  „Geteilt, obwohl die Variable noch auf beiden Seiten steht" ist keine
  Fehlerregel: Die Gleichung stimmt ja, sie ist nur nicht fertig (im freien
  Modus „noch nicht aufgelöst").
- 30.10.2026: Formel-Galerie aufgebaut wie die Startseite (Wunsch des
  Nutzers): Übersicht mit Fach, Gebieten und Themen als Kacheln, je Thema
  eine eigene Seite (`#/galerie/brueche`). Schreibweise-Beispiele für
  Stufe 5 von „Gleichungen umstellen" (Integral, Summe, Grenzwert,
  Determinante, komplexe Zahlen, Vektor) schon jetzt zum Prüfen. Das Thema
  heißt jetzt „Gleichungen umstellen". Neues App-Symbol: vier Entwürfe
  liegen dem Nutzer zur Auswahl vor.
- 30.10.2026: Neues App-Symbol „Wurzel-Weg" (Wahl des Nutzers aus vier
  Entwürfen): Wurzelzeichen, dessen Strich zu einem gelben Ziel-Punkt führt,
  auf einem Verlauf in Blaugrün (`scripts/generate-icons.ts`).
- 30.10.2026: Stufe 5 soll in jedem Thema „kaum noch schwerer" sein (Wunsch
  des Nutzers). Ableiten und Brüche werden direkt nach M3 nachgeschärft
  (siehe „Vorgemerkt"); neue Themen werden gleich so geplant.
- 30.10.2026: Thema „Gleichungen umstellen" freigeschaltet (Schritt 2 von
  M3), Stufen 1 und 2 geführt. Je Umformung erst „Was machst du als
  Nächstes?" mit einer Frage zum Ziel (z. B. „Wie wirst du $+c$ auf der
  rechten Seite los?"; falsche Antworten sind Irrwege wie „nur auf der
  linken Seite" mit eigener Erklärung), dann „Was kommt heraus?" mit
  falschen Gleichungen aus den typischen Fehlern. Gibt es für eine
  Umformung keinen typischen Fehler, steht ihr Ergebnis gleich unter
  „Bisher". Die Bedingung des Ergebnisses steht dabei (z. B. „Gilt für
  $a \neq c$."). Neuer Lernkarten-Ordner mit vier Karten. Antworten aus
  Text brechen jetzt in allen Themen um, statt kleiner zu werden; nur
  Formeln setzen sich kleiner. Freier Modus und gezieltes Üben folgen in
  Schritt 3 bzw. 7.
- 30.10.2026: „Gleichungen umstellen" Stufe 3 geführt und frei für die
  Stufen 1 bis 3 (Schritt 3 von M3). Frei: Eingabe der rechten Seite oder
  einer ganzen Gleichung; stimmt sie für die Lösung, aber $x$ steht noch
  nicht allein, heißt es „Richtig umgeformt, aber noch nicht fertig" (kein
  Fehler). Fertig heißt: ein Bruch, zusammengefasst, gekürzt; ein Bruch
  unter einer Wurzel oder im Quadrat zählt wie ein Bruch
  ($\sqrt{\frac{a - y^2}{6}}$, $\left(\frac{a - y^2}{2y}\right)^2$).
  Verglichen wird an Prüfstellen im erlaubten Bereich, falsche Ergebnisse
  der typischen Fehler auch dort, wo sie nur an wenigen Stellen definiert
  sind. Eigene Tastatur mit allen Buchstaben der Aufgabe. Drei neue
  Lernkarten: Mit dem Hauptnenner malnehmen, Kehrwert, Wurzel und Quadrat.
  Ist $\sqrt{x}$ die Unbekannte, sprechen Frage und Antworten beim
  Sortieren von $\sqrt{x}$ (vorher stach die richtige Antwort heraus).
- 31.10.2026: Rückmeldung des Nutzers nach Schritt 3 von M3: Die Art gefällt,
  aber die Aufgaben sind viel zu ähnlich (gilt für alle Themen). Gemessen
  bei den Brüchen: Stufe 1 hat 5 Formen, Stufe 3 nur 9; bei 127 von 200
  Aufgaben der Stufe 1 kam dieselbe Form schon unter den vier davor. M3
  pausiert nach Schritt 3; zuerst M2b „Brüche nachschärfen" (Plan:
  [PLAN-M2b.md](PLAN-M2b.md)), dann die anderen Themen. Neue Arbeitsregel
  „Abwechslung" in CLAUDE.md.
- 31.10.2026: Plan M2b freigegeben mit Änderungen des Nutzers: mindestens
  100 Formen je Stufe; Stufe 5 zusätzlich mit Brüchen aus späteren Kapiteln
  (komplexe Zahlen teilen, Grenzwerte von Brüchen, Teleskopsummen,
  Hyperbelfunktionen) als eigener Schritt 5. Dezimalzahlen in Stufe 1: ja.
  Das Inhaltsverzeichnis seines Buchs „Mathe für Ingenieure" ist der
  Maßstab fürs Niveau (docs/LEHRBUCH.md).
- 04.11.2026: M2b Schritt 1 fertig. Brüche der Stufen 1 und 2 kommen aus
  einem Baukasten: zwei bis vier Brüche, Plus, Minus, Mal, Geteilt,
  Klammern, Doppelbrüche, in Stufe 1 auch Dezimalzahlen, in Stufe 2
  Buchstaben aus dem ganzen Alphabet (außer $e$ und $i$). Gemessen in je
  200 Aufgaben: Stufe 1 rund 160 Formen, Stufe 2 rund 200 (vorher 5 bzw.
  ähnlich wenige); keine Form öfter als 3 %. Die App merkt sich die letzten
  zehn Formen je Thema und Stufe und zieht bei „Nächste Aufgabe" eine
  andere (für alle Themen, auch Umstellen und Ableiten, dort mit den
  bisherigen Vorlagen). Gerechnet wird Teil für Teil („Teilrechnung"),
  vorher fragt die App „Was rechnest du zuerst?", wenn Punkt vor Strich oder
  eine Klammer zählt. Vier neue typische Fehler (von links nach rechts,
  Klammer übersehen, Minus vor der Klammer, Stellen der Dezimalzahl) und
  zwei Lernkarten. Frei: „noch nicht fertig", wenn noch ein Produkt wie
  $3 \cdot 3b^2$ oder eine Dezimalzahl dasteht. Zu einfache Teile
  ($2 \cdot 5$, $5 - 5$) und Zwischenergebnisse $0$ oder $1$ werden
  aussortiert. Alte Links auf einzelne Aufgaben der Stufen 1 und 2 zeigen
  jetzt andere Aufgaben.
- 04.11.2026: M2b Schritt 2 fertig. Stufen 3 und 4 kommen aus dem Baukasten:
  Jede Aufgabe hat eine „Welt" aus Klammern (z. B. $x - 3$, $x + 3$; $a - 2b$,
  $a + b$; $2x - 3$; $(a + b)$ und $(x - y)$; $e^x \pm 2$), aus der Zähler
  und Nenner gebaut werden; so haben die Brüche gemeinsame Faktoren.
  Stufe 3: ausklammern (auch Buchstaben), alle binomischen Formeln, zwei
  Buchstaben, vertauschte Differenzen, bis zu drei Brüche, Mal und Geteilt.
  Stufe 4: zerlegen mit Zahl vorn, mit zwei Buchstaben ($a^2 - ab - 2b^2$),
  in Gruppen ($ax - ay + bx - by$), Doppelbrüche mit Buchstaben, Bausteine.
  Gemessen in je 200 Aufgaben: rund 190 Formen je Stufe (vorher 9 bzw. 31),
  keine Form öfter als 2 %. Die Engine zerlegt jetzt auch mit zwei Buchstaben
  und in Gruppen, ohne dass die Aufgabe die Faktoren vorgibt. Neu: „Gilt
  für …" auch bei anderen Buchstaben als $x$, Tipps je Zerlege-Art, zwei
  neue typische Fehler und zwei Lernkarten; frei zählt „Bruch mal Zahl" als
  noch nicht fertig. Zu lange Ergebnisse und Nenner wie $-6 - b$ werden
  aussortiert. Alte Links auf einzelne Aufgaben der Stufen 3 und 4 zeigen
  jetzt andere Aufgaben.
- 04.11.2026: M2b Schritt 3 fertig. Stufe 5 hat sieben Vorlagen mit
  Anteilen: alles ineinander (drei oder vier Brüche, mindestens zwei
  Rechenarten, Doppelbruch auch im Inneren), Doppelbruch im Doppelbruch,
  Differenzenquotienten (auch $(x + h)^3$, $\frac{1}{(x + h)^2}$,
  $\frac{x}{x + c}$ und $\sqrt{x}$), dritte Potenzen ($a^3 - b^3$,
  $8x^3 - 27$), Wurzeln mit einem oder zwei Buchstaben (kürzen wie
  $\frac{x - a}{\sqrt{x} - \sqrt{a}}$, Wurzel im Nenner beseitigen,
  Summen), Winkelfunktionen und $e^x$, $\ln x$, $\sin x$, $\cos x$
  gemischt. Gemessen: 161 Formen in 200 Aufgaben, keine öfter als 2,5 %.
  Die Engine kennt Wurzeln aus jedem Buchstaben und $\sqrt{x + h}$
  (gerechnet mit $h = (\sqrt{x + h})^2 - x$, geschrieben wieder als $h$);
  „Wurzel beseitigen" ist eine eigene Regel (geführt: mit dem Gegenstück
  erweitern, dann ausmultiplizieren; frei: fertig erst ohne Wurzel im
  Nenner). Vier neue typische Fehler und zwei Lernkarten („Dritte
  Potenzen", „Wurzeln im Nenner beseitigen"). Zerlegungen schreiben die
  Klammer mit kleinerem Grad zuerst, $\cos x - 1$ nicht mehr als
  $-1 + \cos x$. Gezieltes Üben sucht seltene Fehler in ihrer Vorlage (`focus`, z. B. „Wurzeln“) und findet sie so zuverlässig.
  Alte Links auf einzelne Aufgaben der Stufe 5 zeigen jetzt andere
  Aufgaben.
- 04.11.2026: M2b Schritt 4 fertig. Stufe 5 hat die Partialbruchzerlegung
  als eigene Aufgabenart („Zerlege in Partialbrüche"): Nenner aus zwei oder
  drei Linearfaktoren, mit doppeltem Faktor, oft mit Polynomdivision vorweg.
  Neue Engine `fraction/partial.ts` (Polynomdivision, Ansatz, Zahlen durch
  Einsetzen der Nullstellen und Koeffizientenvergleich, exakt; die Probe
  fasst die Zerlegung wieder zusammen). Geführt: Polynomdivision, Nenner
  zerlegen, Ansatz, je Zahl eine Frage, zuletzt die ganze Zerlegung. Frei:
  Summe einfacher Brüche, jede Reihenfolge, Zahlen auch als Bruch wie
  $\frac{4}{9(x - 1)}$. Sechs neue typische Fehler, zwei Lernkarten
  („Polynomdivision", „Partialbruchzerlegung"). Die neue Vorlage wird mit
  eigenem Zufall gewählt (etwa 15 % der Nummern); die übrigen Nummern der
  Stufe 5 behalten ihre Aufgabe, 5-123 ist jetzt eine Partialbruchaufgabe.
  Abwechslung weiter mindestens 100 Formen in 200 Aufgaben.
- 05.11.2026: M2b Schritt 5 in vier Teile aufgeteilt (komplexe Zahlen,
  Grenzwerte, Teleskopsummen, Hyperbelfunktionen), jeder für sich zum
  Ausprobieren. Teil 5a fertig: Stufe 5 hat „Komplexe Zahlen teilen" als
  eigene Aufgabenart. Die Bruch-Engine rechnet mit $\mathrm{i}$ und
  $\mathrm{i}^2 = -1$ (`fraction/complex.ts`); geführt: Potenzen von
  $\mathrm{i}$, mit dem konjugiert Komplexen erweitern, ausmultiplizieren,
  aufteilen; frei: Ergebnis als $a + b\,\mathrm{i}$, Taste $\mathrm{i}$ auf der
  Tastatur. Sieben neue typische Fehler, Lernkarte „Komplexe Zahlen teilen".
  Die Vorlage wird mit eigenem Zufall gewählt (etwa 8 % der Nummern); die
  Partialbruch-Nummern bleiben, von den übrigen Nummern der Stufe 5 zeigen
  einige jetzt eine Aufgabe mit komplexen Zahlen.
- 05.11.2026: M2b Teil 5b fertig: Stufe 5 hat „Grenzwerte" als eigene
  Aufgabenart. $x \to a$ mit $\frac{0}{0}$ (zerlegen, kürzen, einsetzen; auch
  Summen und Wurzeln) und $n \to \infty$ (durch die höchste Potenz teilen,
  auch „$\infty - \infty$"). Neue Engine `fraction/limit.ts`; geführt mit dem
  Limes in „Bisher", frei ist eine Zahl gesucht. Sieben neue typische Fehler,
  Lernkarte „Grenzwerte von Brüchen". Etwa 8 % der übrigen Nummern der
  Stufe 5 zeigen jetzt einen Grenzwert (in den Browser-Tests ersetzt: 5-204
  durch 5-101, 5-1537 durch 5-4778, 5-3326 durch 5-3734).
- 05.11.2026: M2b Teil 5c fertig: Stufe 5 hat „Teleskopsummen" als eigene
  Aufgabenart. Summand in Partialbrüche zerlegen, Summe ausschreiben, was
  übrig bleibt, dann zusammenfassen; bis $n$, bis zu einer Zahl oder als Reihe
  (Grenzwert der Teilsumme). Neue Engine `fraction/telescope.ts`, Gegenprobe
  mit einzeln addierten Teilsummen. Sechs neue typische Fehler, Lernkarte
  „Teleskopsummen". Etwa 8 % der übrigen Nummern der Stufe 5 zeigen jetzt eine
  Teleskopsumme (in den Browser-Tests ersetzt: 5-82 durch 5-25, 5-139 durch
  5-51).
- 05.11.2026: M2b Teil 5d fertig, damit Schritt 5 komplett: Stufe 5 hat
  „Hyperbelfunktionen" als eigene Aufgabenart. $\sinh x$ und $\cosh x$ sind
  Bausteine wie $\sin x$ und $\cos x$, mit $\cosh^2 x - \sinh^2 x = 1$; dazu
  $\frac{1}{\cosh x - \sinh x}$ mit dem Gegenstück erweitern. Frei zählt auch
  $e^x = \cosh x + \sinh x$; Tastatur mit $\sinh$, $\cosh$, $\tanh$. Zwei neue
  typische Fehler, Lernkarte „Hyperbelfunktionen". Etwa 6 % der übrigen
  Nummern der Stufe 5 zeigen jetzt Hyperbelfunktionen (die Nummern in den
  Browser-Tests sind gleich geblieben).
- 05.11.2026: M2b fertig (Schritt 6): Jeder typische Fehler der Brüche lässt
  sich gezielt üben, von der Lernkarte und vom Fortschritt aus (Test für alle
  Fehler). Die Suche nach einer passenden Aufgabe geht reihum durch die
  Stufen und ist im Mittel etwa 0,3 Sekunden schnell; solange steht ein
  Hinweis da. Die Formel-Galerie zählt je Thema die Formen jeder Stufe
  („Abwechslung je Stufe"); Brüche: 158 bis 196 Formen je Stufe unter 200
  Aufgaben, keine öfter als in 2,5 %. Design-Durchgang am Handy und Laptop,
  hell und dunkel. Als Nächstes: Plan für Baukasten und Abwechslung bei
  „Gleichungen umstellen" (Stufen 1 bis 3), danach M3 ab Schritt 4.
- 05.11.2026: Plan M3, 4. Fassung, freigegeben mit deiner Änderung (ab
  Stufe 3 Kerne ineinander und gegeneinander, Test der Umformungen).
- 05.11.2026: M3 Schritt 4 fertig: Die Stufen 1 und 2 von „Gleichungen
  umstellen" kommen aus einem Baukasten aus Kern und Schalen. Unter 200
  Aufgaben gibt es jetzt 195 bzw. 192 verschiedene Formen (vorher 8 und 11),
  keine öfter als in 2 von 100; etwa jede fünfte Aufgabe wird nach einem
  Buchstaben aufgelöst. Drei neue typische Fehler: nicht jeden Summanden
  malgenommen, Minus vor der Klammer nur beim ersten Summanden, beim
  Ausklammern das Minus verloren. Schönere Rechenwege (kein Doppelbruch
  mehr, wenn die Variable im Nenner steht; Minus vor einem Bruch bleibt als
  Klammer). Die alten Aufgaben-Nummern der Stufen 1 und 2 zeigen andere
  Aufgaben (Browser-Test: 1-1 durch 1-31 ersetzt).
- 05.11.2026: M3 Schritt 5 fertig: Stufe 3 von „Gleichungen umstellen"
  kommt aus dem Baukasten, mit Kernen ineinander, gegeneinander oder in einer
  Summe (zwölf Arten, z. B. Wurzel aus einem Bruch mit Schalen, zwei Wurzeln,
  Doppelbrüche, Bruch im Quadrat, Klammern mit $x^2$, das sich weghebt). 189
  Formen unter 200 Aufgaben (vorher 26), im Mittel 6,2 Umformungen (vorher
  4,6). Die Engine löst jetzt zwei verschiedene Wurzeln, erweitert
  Doppelbrüche und fasst vor dem Wurzelziehen zu einem Bruch zusammen. Neuer
  typischer Fehler: halbiert statt die Wurzel gezogen. Browser-Tests der
  Stufe 3 mit neuen Nummern (3-29 zwei Wurzeln, 3-2047 frei).
- 05.11.2026: M3 Schritt 6a fertig: Stufe 4 von „Gleichungen umstellen" ist
  spielbar, geführt und frei, mit e-Funktion und $\ln$ ineinander, Wurzeln in
  Wurzeln, Potenz- und Logarithmusgesetzen (neun Arten von Kernen aus dem
  Baukasten). 198 Formen unter 200 Aufgaben, im Mittel 7,3 Umformungen. Neue
  Umformungen: $e$ hoch beide Seiten, $\ln$ auf beiden Seiten,
  Logarithmusgesetze anwenden, Logarithmen zusammenfassen, Potenzgesetz. Zwölf
  neue typische Fehler, zwei neue Lernkarten, Tastatur mit $e^{\square}$, $\ln$
  und $\log_a$. Frei zählt ab Stufe 4 jede gleichwertige Form ohne Doppelbruch.
  Browser-Tests 4-8 (geführt) und 4-33 (frei).
- 05.11.2026: M3 Schritt 6b fertig: Stufe 4 hat jetzt auch Winkel- und
  Hyperbelfunktionen und Umkehrfunktionen (gut ein Drittel der Aufgaben, sechs
  Arten von Kernen: Bruch aus $\sin x$ oder $\tanh x$, Winkelfunktion mit
  Schalen oder unter einer Wurzel, Umkehrfunktion um einen Kern, Quadrate mit
  $\sin^2 x + \cos^2 x = 1$, Sinus und Kosinus in jedem Summanden, $e$ hoch oder
  $\ln$ um eine Winkelfunktion). Aufgaben mit $\sin$, $\cos$, $\tan$ nennen den
  Bereich wie $x < \frac{\pi}{2}$. Die übrigen Nummern behalten ihre Aufgabe;
  4-8 und 4-33 zeigen jetzt Winkelfunktionen, die Browser-Tests der Stufe 4
  laufen mit 4-13 und 4-27 (6a) sowie 4-16 und 4-73 (6b). 196 Formen unter 200
  Aufgaben, im Mittel 7,2 Umformungen. Neue Umformungen: Umkehrfunktion auf
  beiden Seiten, Funktion gegen eine Umkehrfunktion, Quadrat ersetzen, durch
  $\cos x$ teilen. Sieben neue typische Fehler, zwei neue Lernkarten
  („Umkehrfunktionen", „Winkel- und Hyperbelfunktionen"), zweite
  Tastaturseite „Funktionen". Nebenbei schönere Zwischenschritte: links beim
  Sortieren nicht lauter Minus, gekürzter Bruch nach dem Teilen durch den
  Faktor vor $e^x$ oder $\tan x$, $9(y + m)^2$ statt $(3(y + m))^2$.
- 05.11.2026: M3 Schritt 6c fertig, damit ist Stufe 4 komplett: Etwa jede
  fünfte Aufgabe wird quadratisch. Sechs Arten von Kernen: $e^{2x}$ und $e^x$
  (auch $e^x$ und $e^{-x}$ wie bei $\sinh$ und $\cosh$), $x$ und $\sqrt{x}$,
  $\sin^2 x$ und $\sin x$ (auch $\cos^2 x = a\sin x$), Logarithmen, die danach
  quadratisch werden ($\ln x + \ln(x + a) = b$), $x^4$ und $x^2$, Bruch oder
  Produkt, danach quadratisch. Neue Umformungen: substituieren ($u = e^x$),
  alles auf eine Seite, Normalform, $pq$-Formel (beide Lösungen mit $\pm$),
  passende Lösung wählen (die Scheinlösung fällt mit Begründung weg),
  zurück einsetzen. Die Nummern aus 6b behalten ihre Aufgabe, einige aus 6a
  zeigen jetzt quadratische Aufgaben; der Browser-Test „im ln geteilt" läuft
  jetzt mit 4-54, neu sind 4-9 geführt und frei. 196 Formen unter 200
  Aufgaben der Stufe 4, im Mittel 7,4 Umformungen. Sieben neue typische
  Fehler, zwei neue Lernkarten („Substitution", „$pq$-Formel"). Nebenbei:
  Wurzeln aus Brüchen in Ergebnissen ohne Bruch unter der Wurzel
  ($\frac{\sqrt{a^2 + 4b}}{2}$), das korrigiert auch ein Ergebnis der Stufe 3.
- 06.11.2026: M3 Schritt 7a fertig, Stufe 5 von „Gleichungen umstellen" ist
  spielbar (geführt und frei): In jeder Aufgabe steckt eine Ableitung oder ein
  Integral, das erst ausgerechnet wird („Was steht da eigentlich?"), dann wird
  umgestellt. Das Werkzeug steht allein, mit Schalen, in einem Bruch, unter
  einer Wurzel, im $\ln$, oder zwei Werkzeuge stehen in einer Gleichung. 185
  Formen unter 200 Aufgaben, im Mittel 8,6 Umformungen. Die Engine rechnet
  Ableitungen mit „Ableiten", Integrale über Partialbrüche, eine Tafel von
  Stammfunktionen und das Einsetzen der Grenzen; zur Gegenprobe rechnet sie
  jedes Werkzeug numerisch aus. Sieben neue typische Fehler beim Integrieren,
  dazu alle Fehler aus „Ableiten"; neue Lernkarte „Stammfunktionen und
  Partialbrüche". Browser-Tests mit 5-568 (das Integral aus dem Plan, geführt)
  und 5-83 (Ableitung, frei). Die Aufgaben der Stufen 1 bis 4 bleiben gleich.
- 06.11.2026: M3 Schritt 7b fertig: In Stufe 5 von „Gleichungen umstellen"
  stecken jetzt auch geometrische Summen (gesucht ist dann die Anzahl $n$),
  geometrische Reihen (auch abgeleitet und integriert) und Grenzwerte, die auf
  $e^{\square}$ führen; eine Reihe kann in einer Ableitung oder einem Integral
  stecken, ein Grenzwert einer Ableitung gegenüberstehen. 40 von 100 Nummern der
  Stufe 5, die übrigen behalten ihre Aufgabe. 193 Formen unter 200 Aufgaben, im
  Mittel 8,5 Umformungen. Sieben neue typische Fehler, zwei neue Lernkarten
  („Geometrische Summe und Reihe", „Grenzwert $\left(1 + \frac{x}{n}\right)^n \to
  e^x$"). Zur Gegenprobe rechnet die Engine Summen, Reihen und Grenzwerte
  numerisch. Die Aufgaben der Stufen 1 bis 4 bleiben gleich (bei der Normalform
  steht das Minus jetzt vor dem Bruch). Browser-Tests mit 5-120 (Grenzwert,
  geführt) und 5-484 (Summe nach $n$, frei).
- 09.11.2026: M3 Schritt 7c fertig: In Stufe 5 von „Gleichungen umstellen"
  stecken jetzt auch Differentialgleichungen mit Anfangswerten: Wachstum und
  Abnahme $f' = \pm kf$, Abkühlen $f' = k(b - f)$ und $f'' = k^2 f$, auch zwei
  Funktionen $f$ und $g$. Die Gleichung steht über der Aufgabe; erst wird sie
  gelöst (in Exponentialform), dann umgestellt, bei $f'' = k^2 f$ mit
  Substitution und $pq$-Formel. 30 % der Nummern, die nicht zu 7b gehören; alle
  anderen behalten ihre Aufgabe. 193 Formen unter 200 Aufgaben, im Mittel 8,7
  Umformungen. Acht neue typische Fehler, neue Lernkarte „Differentialgleichungen
  $f' = kf$ und $f'' = k^2 f$". Zur Gegenprobe löst die Engine die Gleichung
  numerisch (Runge-Kutta). Browser-Tests mit 5-427 (das Beispiel aus dem Plan,
  geführt und frei). Damit ist Schritt 7 fertig.
- 10.11.2026: M3 Schritt 8a fertig: In Stufe 5 von „Gleichungen umstellen"
  stecken jetzt auch Determinanten: $2 \times 2$ (Hauptdiagonale minus
  Nebendiagonale) und $3 \times 3$ mit einer Zeile oder Spalte mit zwei Nullen
  (erst danach entwickeln), danach meist quadratisch (Substitution und
  $pq$-Formel); auch „Integral gleich Determinante". Schritt 8 ist in drei Teile
  geteilt (8a Determinanten, 8b Betrag und Winkel, 8c Additionstheoreme), mit
  Anteilen 25 %, 30 % und 35 % der jeweils übrigen Nummern. 25 % der Nummern, die
  weder zu 7b noch zu 7c gehören, alle anderen behalten ihre Aufgabe. 194 Formen
  unter 200 Aufgaben, im Mittel 8,6 Umformungen. Sechs neue typische Fehler, neue
  Lernkarte „Determinanten". Zur Gegenprobe rechnet die Engine die Determinante
  mit dem Gauß-Verfahren. Aufgaben mit Matrix werden nach ihrer Breite in em
  gefiltert (am Browser kalibriert), damit sie am Handy in eine Zeile passen.
  Browser-Tests mit 5-1460 (das Beispiel aus dem Plan, geführt und frei) und
  5-9 ($3 \times 3$, nichts wischt seitlich). Im freien Modus der Stufe 5 nennt
  die App jetzt alle typischen Fehler, zu denen ein Ergebnis passt, wenn einer
  davon im Ausrechnen eines Werkzeugs steckt (vorher bekam oft die Determinante
  die Schuld für einen späteren Vorzeichenfehler); die Endform der Engine gilt im
  freien Modus in allen Stufen immer als fertig (vorher wurde sie z. B. bei 3-107
  mit einer Klammer unter der Wurzel abgelehnt).
- 10.11.2026: M3 Schritt 8b fertig: In Stufe 5 von „Gleichungen umstellen"
  stecken jetzt auch Betrag und Winkel komplexer Zahlen
  ($\left\lvert\frac{x + a\mathrm{i}}{x - b\mathrm{i}}\right\rvert = y$,
  $\arg\left((x + a\mathrm{i})^2\right) = y$, auch in Euler-Form) und Vektoren
  (Länge, Skalarprodukt, Winkel zwischen zwei Vektoren). 30 % der Nummern aus 7a,
  alle anderen behalten ihre Aufgabe. 195 Formen unter 200 Aufgaben, im Mittel 8,5
  Umformungen. Vierzehn neue typische Fehler, zwei neue Lernkarten. Beim Winkel mit
  einer Achse rechnet die Engine mit $1 - \cos^2 y = \sin^2 y$ weiter und schreibt
  das Ergebnis mit $\tan y$ (nur bei Aufgaben mit spitzem Winkel $y$, ältere
  Aufgaben bleiben gleich); geführt wird danach gefragt, mit typischen Fehlern.
  Im freien Modus gibt es eine $\pi$-Taste, wenn $\pi$ im Ergebnis steht oder ein
  Winkel einer komplexen Zahl in der Aufgabe. Unabhängige Prüfung aus vier
  Blickwinkeln (Mathematik, Baukasten, Didaktik, Tests): u. a. keine doppelten
  falschen Antworten mehr, keine ohne Lösung oder ohne $x$, eigene Fehler zur Länge
  von Vektoren, Euler-Formel in Tipp und Erklärung, mehr Abwechslung im Baukasten.
  Browser-Tests mit 5-1899 (Winkel mit der $x$-Achse, geführt, mit beiden
  Lernkarten), 5-465 (Betrag eines Bruchs, frei) und 5-1155 (Winkel mit festem
  Faktor, Lernkarte, $\pi$-Taste).
- 10.11.2026: M3 Schritt 8c fertig: In Stufe 5 von „Gleichungen umstellen"
  stecken jetzt auch Additionstheoreme ($b\sin(x + a) = y\cos x$) und der doppelte
  Winkel ($\cos(2x) = y\sin x$, danach Substitution und $pq$-Formel). 35 % der
  Nummern aus 7a, alle anderen behalten ihre Aufgabe. 195 Formen unter 200
  Aufgaben, im Mittel 8,5 Umformungen. Sieben neue typische Fehler, neue Lernkarte
  „Additionstheoreme". Jede Gleichung des Rechenwegs und jede falsche Antwort passt
  am Handy in eine Zeile (am Browser gemessen); darum gibt es keine zwei
  Additionstheoreme nebeneinander. Unabhängige Prüfung aus vier Blickwinkeln: u. a.
  keine falsche Antwort, die im Bereich der Aufgabe nirgends definiert ist, die Frage
  zum doppelten Winkel verrät keine falschen Antworten mehr, „Warum ist das falsch?"
  mit genau der Regel der Aufgabe, Tipp im freien Modus je nach Weg, mehr
  Abwechslung; nebenbei drei ältere Textfehler behoben („$x$ war nur ein
  Platzhalter", „noch einmal quadrieren" ohne Wurzel, „auf beiden Seiten").
  Browser-Tests mit 5-2333 (Beispiel aus dem Plan, geführt, Lernkarte) und 5-1539
  ($\cos(2x) = y\sin x$, frei). Damit ist Schritt 8 fertig.
- 10.11.2026: M3 Schritt 9 fertig, **M3 abgeschlossen**: „Gezielt üben" gibt es
  jetzt auch fürs Umstellen, für jeden der 90 typischen Fehler des Themas (auf den
  Lernkarten und unter „Deine häufigsten Fehler"). Die App sucht eine Aufgabe, in
  der genau dieser Fehler im geführten Modus als Antwort erscheint, seltene Fehler
  nur in ihrer Aufgabenart (z. B. die Fehler beim Betrag in „Betrag und Winkel");
  meist dauert das unter einer halben Sekunde, höchstens etwa zwei. Ein Test prüft
  alle Fehler. Die Suche wird erst beim gezielten Üben geladen, in allen Themen.
  Anzeige nach dem Substituieren: $\frac{a}{u}$ statt $a \cdot \frac{1}{u}$, nach dem
  Malnehmen $u^2 - a = uy$ statt $u^2 - ua \cdot \frac{1}{u} = uy$, mit einem Bruch als
  Vorzahl $au^2$ statt $2u \cdot \frac{a}{2}u$ (183 Aufgaben der Stufen 4 und 5
  zeigen schönere Zwischenschritte; Aufgaben und Ergebnisse bleiben gleich, verglichen
  über die Nummern 1 bis 300 bzw. 1 bis 1500). Design-Durchgang über alle Seiten des
  Themas (Thema, alle 21 Lernkarten, Fortschritt, Galerie, Aufgaben aller Stufen
  geführt und frei, gezielt üben) in Handy- und Laptopgröße, hell und dunkel: keine
  Funde. Neuer Browser-Test: Umstellen offline, geführt, frei und gezielt üben.
- 10.11.2026: Neue Reihenfolge der Roadmap (Wunsch des Nutzers): M4 Chemie 1,
  M5 Werkstoffkunde (Platz noch offen), M6 Themen einzeln üben, M7 Vektoren,
  danach die bisherigen Mathe-, Physik- und Mechanik-Meilensteine. Für Chemie
  (Antworten des Nutzers): Wissensfragen und Rechnungen, drei Stufen
  (Grundlagen, Vertiefung, Klausurniveau), Probeklausur gleich mit eingeplant.
  Grundlage sind die Skripte, Übungsblätter und zwei Altklausuren des Nutzers;
  sie kommen wegen des Urheberrechts nicht ins Repo. Plan als Entwurf in
  [PLAN-M4.md](PLAN-M4.md), feste Regeln in [CHEMIE.md](CHEMIE.md).
- 10.11.2026: Plan M4 freigegeben, mit Klausur-Sprint: Teil 1 der
  Chemie-Klausur ist in etwa zwei Wochen und prüft alles außer Säure-Base und
  Redox; die Klausur hat zwei Teile mit je 50 Punkten, bestanden mit zusammen
  40 von 100. Säure-Base und Redox erscheinen schon als Themen mit „kommt
  bald“. Skripte lädt der Nutzer je Schritt neu hoch. Farben je Gebiet,
  Startseite „Schritt für Schritt selbst lösen“, Werkstoffkunde direkt nach
  Chemie.
- 10.11.2026: M4 S1 fertig: Fach „Chemie 1“ auf der Startseite mit allen sieben
  Gebieten und 20 Themen (Säure-Base und Redox als „kommt bald“), Stufennamen
  Grundlagen, Vertiefung, Klausurniveau statt Zahlen, chemische Formeln mit mhchem.
  Thema Atombau mit 60 Wissensfragen (je Stufe 20), 68 typischen Denkfehlern mit
  „Warum ist das falsch?“ und 12 Lernkarten, alles in eigenen Worten, fachlich
  zweimal geprüft und mit den Skripten Wort für Wort verglichen (keine Folge von 8
  gleichen Wörtern). Fragen kommen reihum (keine doppelt, bevor alle dran waren),
  jede Frage zeigt bei jedem Wiederkommen andere falsche Antworten. Knopf „Frage
  melden“ mit Liste in den Einstellungen, Galerie „Fragen durchsehen“, neue Farben
  und Bilder. Die Elementtabelle kommt mit S2.
- 10.11.2026: M4 S1b fertig (Wunsch des Nutzers: wie bei der Mathe-Idee für M6 per
  Häkchen wählen, was drankommt; Antwort „Beides“). Jedes Chemie-Thema hat Unterthemen
  (Atombau: Stoffe, Trennverfahren, Reaktionen; Kern, Hülle und ihre Teilchen; Isotope
  und Ionen; Atommodelle; Licht und Spektren), auf der Themenseite ankreuzbar; die
  Kachel „Themen mischen“ unter „Chemie 1“ mischt die angekreuzten Themen (gewichtet
  nach der Zahl ihrer Fragen, Runden je Thema), „Weitermachen“ setzt eine Mischung fort.
  Ab S2 bringt jeder Schritt seine Unterthemen mit.
- 10.11.2026: M4 S2 fertig. Elemente-Tabelle (Z 1 bis 56, Pt, Au, Hg, Pb, Bi) zuerst
  nur mit den Spalten, die Rechnungen jetzt brauchen (Symbol, Name, Molmasse, Isotope,
  Ionenladungen); weitere Spalten kommen mit S5 und S6, jede mit Quelle. Rechnungen
  „Protonen, Neutronen, Elektronen“ (alle drei Stufen) und „Energie des Lichts“
  (Vertiefung), geführt, mit Lernkarten und „Gezielt üben“ für Rechen- und Denkfehler.
  Zwei Rechenfehler mehr als im Plan, weil sie in Tabellen mit Lücken typisch sind:
  Elektronen statt Protonen gezählt, Elektronen zur Massenzahl gezählt. Zahlen werden
  exakt gerechnet und auf drei gültige Ziffern ohne Nullen am Ende gezeigt. Derselbe
  Stoff kommt nie zweimal hintereinander. Der freie Modus der Rechnungen kommt mit S8.
- 10.11.2026: Neue Struktur als M6 festgehalten (Entwurf: [PLAN-M6.md](PLAN-M6.md)):
  Tätigkeit als Kachel, Bausteine ankreuzen, Stufe nur als Verschachtelung. Reihenfolge
  nach Chemie: erst M6, dann M5 (Werkstoffkunde).
- 10.11.2026: S3 in zwei Teile geteilt. S3a fertig: Thema „Stoffmenge und Umsatz“
  spielbar mit Rechnungen (Molmasse mit Rechenweg, Stoffmenge, Masse, Teilchenzahl,
  Atome eines Elements) und fünf Lernkarten, noch ohne Wissensfragen (erlaubt nach
  der Regel „mindestens 15 je Stufe, sonst nur Rechnungen“). In der Mischung zählt
  ein Thema nur mit Rechnungen wie eines mit 15 Fragen. Ganze Werte in Aufgaben wie
  in der Klausur, bei Chlor und Kupfer 35,5 und 63,5. Drei Rechenfehler mehr als im
  Plan: Kristallwasser vergessen, Masse geteilt statt malgenommen, Moleküle statt
  Atome gezählt. Die Skripte des Nutzers liegen nur in der Sitzung, nie im Repo.
- 10.11.2026: S3b fertig, S3 noch einmal geteilt (S3c: Wissensfragen). Thema
  „Reaktionsgleichungen“ spielbar mit Rechnungen: Die Engine gleicht über das
  Gleichungssystem der Atombilanz aus (exakte Brüche, eindeutige Lösung, kleinste
  ganze Zahlen); falsche Antworten sind nie die richtige Gleichung in anderen Zahlen.
  Verbrennungen in den Schritten der Klausur (C und H, O₂, ganzzahlig machen), in den
  Grundlagen Methan, Propan und Ethanol (ohne Bruch). Zwei Fehler mehr als im Plan
  (Koeffizient bzw. Index beim Zählen vergessen). Abwechslung mit eigener Kennzahl, weil
  es nur etwa 15 bis 25 sinnvolle Reaktionen je Stufe gibt.
- 10.11.2026: Mehr Bilder in Aufgaben (wie bei Brilliant): Chemie in S5 und S6
  (Gitter, Gestalt, Orbital-Kästchen, Ausschnitt des Periodensystems) und N2,
  Mathe als M6b direkt nach M6, vor M5. Bilder rechnet die Engine, Tests prüfen
  sie; Bilder zum Anfassen später.
- 10.11.2026: S3c fertig, damit S3 abgeschlossen. Wissensfragen zu
  „Reaktionsgleichungen“ (53) und „Stoffmenge und Umsatz“ (52) mit 36 bzw. 35 Denkfehlern,
  in eigenen Worten (maschineller Wortvergleich mit dem Skript: keine 6 gleichen Wörter
  am Stück), Zahlen und Gleichungen mit der Engine nachgerechnet, unabhängig fachlich
  geprüft. Neues Unterthema „Reaktionsgleichungen lesen“. Inhalte, die nicht im Skript
  stehen (unvollständige Verbrennung, zweiatomige Elemente, Festlegung von N_A seit
  2019), stützen sich auf Lehrbuchwissen und haben keine Fundstelle.
- 10.11.2026: S4 in drei Teile geteilt (S4a Umsatz, S4b Gase und Lösungen, S4c
  Klausuraufgabe 4 üben). S4a fertig: Umsatz in drei Schritten im Thema „Stoffmenge und
  Umsatz“, Fehler „Verhältnis 1 : 1“, „umgedreht“, „nur Koeffizient des gesuchten
  Stoffs“, „Molmasse des gegebenen Stoffs“, „ähnlicher Stoff“; n : M statt n · M nutzt den
  vorhandenen Fehler `chem-m-divided`. Wählt man nur „Umsatz“ an, kommen nur Rechnungen.
  Die Zahlen der Altklausuren schließen jetzt alle Rechnungen aus (vorher konnte die
  Stoffmengen-Rechnung 4,4 g Propan erzeugen).
- 10.11.2026: S4b fertig. Thema „Gase und Lösungen“ spielbar mit Rechnungen (Konzentration,
  Lösung ansetzen, Massenanteil, Massenkonzentration, ppm/ppb, Vol-%, molares Volumen,
  Gasgesetz, Gasvolumen aus einer Reaktion), acht Lernkarten und Wissensfragen. Die
  Massenkonzentration heißt in der App β (im Skript ρ), damit sie nicht mit der Dichte
  verwechselt wird. Im Skript steht bei einem Beispiel M(Cl) = 37 g/mol; die App rechnet
  wie das PSE mit 35,5 g/mol. Angaben mehrerer Größen stehen untereinander (Handy).
- 10.11.2026: S4b nach der fachlichen Prüfung: Aufgaben bleiben unter 80 % der Löslichkeit bei 20 °C
  (Tabellenwerte in `generators/loesungen.ts`) und höchstens 5 mol/L; NO₂ ist kein Gas für Aufgaben
  (siedet bei 21 °C), Butan nicht bei Normbedingungen, Gase, die sich unter Druck verflüssigen, nur
  bis zu einem sicheren Druck. Lösungen aus den Altklausuren (Stoff, Konzentration, Volumen) werden
  nie erzeugt. Vol-% bezieht sich in der App wie beim Alkoholgehalt auf die fertige Mischung (so auch
  im Skript; DIN 1310 nennt das Volumenkonzentration). Spurenstoffe nur in üblicher Größenordnung.
- 11.11.2026: S4c fertig. „Klausuraufgabe 4 üben" hat bis S8 Antworten zur Auswahl statt
  freier Eingabe; Folgefehler funktionieren trotzdem, weil die Antworten jeder Rechnung aus
  den eigenen früheren Antworten entstehen. Die ganz richtige Antwort steht dann nicht
  zusätzlich zur Wahl, sonst verrieten die Antworten, dass eine frühere falsch war. Ein
  Folgefehler im Ergebnis gibt die vollen Punkte eines Teils nur, wenn der Fehler aus einem
  früheren Teil stammt. Teil d) ist abwechselnd Gasvolumen oder Lösung ansetzen (Bauplan Teil 1, 14 Punkte).
  Die Auswertung wird noch nicht gespeichert; Verlauf kommt mit der Probeklausur (S9).
- 11.11.2026: S5 in vier Teile geteilt (S5a Ionenbindung und Salze, S5b Moleküle, S5c
  zwischenmolekulare Kräfte, Metallbindung und Hybridisierung, S5d Klausuraufgabe 3), damit
  jeder Teil einzeln ausprobierbar ist. In Salz-Aufgaben nur Salze, die es als Stoff gibt;
  ohne Blei und Zinn, ohne Zink- und Aluminiumphosphid (eher Atombindung), Aluminiumnitrid
  wie im Skript. Bilder der Ionengitter rechnet die Engine aus den Lagen der Ionen
  (`chem/figures.ts`), die Oberfläche zeichnet sie (`ui/chem/ChemFigure.tsx`); Koordinationszahl
  und Zahl der Formeleinheiten prüft ein Test am Bild. Born-Haber mit Werten aus NIST und CRC,
  dazu Rubidium und Caesium für mehr Abwechslung.
- 11.11.2026: S5a nach der fachlichen Prüfung: Salze in Wasser ohne Sulfide (S2- reagiert zu HS-), ohne
  Ammoniumphosphat und Aluminium nur als Nitrat und Sulfat; Schmelze ohne K2O, Rb2O und Cs2O (zersetzen
  sich vorher); kein Caesiumphosphid. Aluminiumoxid und Magnesiumchlorid kommen in „Formel aus dem Namen“
  nicht vor (fast wie Klausuraufgabe 3a). Neuer Rechenfehler „Weg zu den Ionen abgezogen statt addiert“
  (`chem-bh-ions-subtracted`) für die Bildungsenthalpie. Rubidium-Salze für mehr Abwechslung.
- 11.11.2026: S5b Moleküle. Abgleich mit Skript, Übungsblatt und Klausur: freie Paare als
  Striche am Atom, „VSEPR-Modell“, Typ AXₙEₘ (E = freies Paar am Zentralatom), Gestalten mit
  Bindestrich wie in der Musterlösung, „polares Molekül (Dipol)“ statt „Dipolmolekül“. Die
  Musterlösung zeichnet BF₃ ohne freie Paare am Fluor; die App zeichnet sie (jedes F braucht
  sein Oktett). Moleküle sind Daten mit Lage der Atome für die Lewis-Formel; alles andere
  rechnet die Engine. Lewis-Formeln stehen als Bilder zur Auswahl (`figure` an der Antwort);
  falsche Formeln entstehen aus typischen Fehlern (`chem/lewis.ts`). Gestalt als räumliches
  Bild mit Keulen für freie Paare, im Ergebnis gezeigt, damit die Frage nichts verrät.
  Elektronegativität erst für die Hauptgruppen-Elemente, die vorkommen, mit der gerundeten
  Tabelle zum Abgleich (`chem/electronegativity.ts`); weitere mit S6. Nach der fachlichen
  Prüfung: keine Polarität bei HCN, NOCl, OF₂, SCl₂ (dazu CHEMIE.md §6), Winkel nur bei
  gleichen Partnern, Erklärungen „Warum ist das falsch?“ ohne die Lösung des Schritts.
  Der Katalog-Fehler „mit dem Index malgenommen“ nimmt ΔEN mal den größeren Index.
- 11.11.2026: S5c in drei Teile geteilt: S5c zwischenmolekulare Kräfte, S5d Metallbindung,
  Hybridisierung und Molekülorbitale, S5e Klausuraufgabe 3. Zwischenmolekulare Kräfte mit den
  Begriffen des Skripts (Van-der-Waals-, Dipol-Dipol-Kräfte, Wasserstoffbrücken); Siedepunkte
  aus PubChem und CRC, ganzzahlig, im Repo mit zweiter Liste im Test. Siedepunkte ordnet die App
  nur in festen Vergleichsgruppen, deren Reihenfolge eine einfache Regel erklärt (Edelgase,
  Halogene, Alkane, Alkohole, Halogenwasserstoffe, Stoffe ähnlicher Molmasse, Wasser gegen
  Schwefelwasserstoff); die Stoffe der Übung (CH₄, HCl, H₂O als Reihe) kommen nicht zusammen
  vor. Schwefelwasserstoff wird nicht nach seiner stärksten Kraft gefragt (CHEMIE.md §6).
  In den Grundlagen gibt es nur eine Rechenart; Abwechslung mit eigener Kennzahl.
  Nach der fachlichen Prüfung: Iodwasserstoff wie Schwefelwasserstoff nicht nach seiner stärksten Kraft
  gefragt (ΔEN 0,46 nahe 0,5); „ähnliche Molmasse“ als Begründung nur bis 25 % Unterschied; Edelgase
  ohne Fragen zu Atombindungen; Propan-1-ol und Butan-1-ol statt „Propanol“ und „Butanol“ (Isomere
  sieden anders); Chlor- und Fluorwasserstoff nicht in „Lösen“ (sie reagieren mit Wasser). Zwei Fragen
  gestrichen (301 glich in der Form Klausuraufgabe 3c, 309 einer Übungsaufgabe), ersetzt durch 316 und
  317; Erklärungen „Warum ist das falsch?“ ohne die Lösung.
- 11.11.2026: S5d Metallbindung und Hybridisierung. Begriffe wie im Skript (Elektronengas,
  Atomrümpfe, Valenzband, Leitungsband, verbotene Zone, Löcher); „Donator“ und „Akzeptor“ nur
  als Zusatz auf der Karte. Hybridisierung zählt Partner und freie Paare wie die Musterlösung
  (PCl₃ sp³), nicht nur Partner wie eine handschriftliche Notiz im Skript. Bindungsordnung nur
  mit den Elektronenzahlen aus der Aufgabe, ohne Reihenfolge der Orbitale und ohne
  Paramagnetismus. Härte- und Schmelzpunkt-Trends der Metalle nicht gefragt (für Nebengruppen
  falsch); hexagonal dichteste Packung nur „schlecht formbar, gut gießbar“, nicht „spröde“.
  Katalogbeispiele der Rechenfehler von S5c und S5d stehen in `chem/zmk.test.ts` und
  `generators/metalle.test.ts` (Aufgaben werden dort gezielt gesucht).
  Nach der fachlichen Prüfung: keine Hybridisierung bei H₂S, PH₃ und SCl₂ (Winkel nahe 90°, Lehrbücher
  nehmen dort reine p-Orbitale an); in den Grundlagen auch sp und sp² (Hybridisierung zuerst gewählt, sp³
  in der Hälfte der Aufgaben); Bor mit Hinweis auf sechs Elektronen; die Frage zur Bindungsordnung lautet
  „Sagt das MO-Modell eine Bindung voraus?“ (Be₂, Ne₂ sind als schwach gebundene Teilchen bekannt); neue
  Rechenfehler `chem-hyb-too-few` und `chem-bo-one-pair`; eigene Erklärungen, die die Lösung nicht verraten.
- 11.11.2026: S5e „Klausuraufgabe 3 üben“ mit 12 Punkten nach dem Bauplan Teil 1 (nicht 6 Punkte
  wie in der Altklausur), damit auch Polarität, Metalle, Halbleiter und Hybridisierung geübt werden.
  Die Fragen nutzen die Schritte der Rechnungen (Rechenfehler und Erklärungen geprüft in S5a bis
  S5d); eine eigene fachliche Prüfung war nicht nötig, weil kein neuer Fachinhalt dazukam, nur
  Überschriften der Teile.
- 11.11.2026: S6 geteilt in S6a „Elektronen“, S6b „Klausuraufgabe 1 üben“, S6c Aufbau des
  Periodensystems, S6d Trends, S6e „Klausuraufgabe 2 üben“ (jeder Teil einzeln ausprobierbar).
  S6a: Die Engine rechnet jede Konfiguration selbst (Besetzungsreihenfolge, Ausnahmen nach dem
  NIST-Tabellenwerk, Ionen); Gegenprobe mit einer zweiten, von Hand eingetragenen Liste. Grundlagen
  bis Argon statt nur bis Neon (sonst zu wenig Abwechslung), immer ohne Edelgaskern (CHEMIE.md §3);
  erzeugte Konfigurationen und Valenzkonfigurationen nur bis Kr (CHEMIE.md §6). Kationen mit
  Edelgaskonfiguration kurz als [Ar], Anionen mit dem Kern des Atoms ([Ne] 3s² 3p⁶), damit man das
  Auffüllen sieht; falsche Konfigurationen mit demselben Kern wie die Lösung, damit der Kern nichts
  verrät. Kästchenbilder werden aus den Daten gezeichnet, auch als Antworten. Das Skript lag in
  dieser Sitzung nicht vor: Fundstellen nur mit dem Namen des Skripts, ohne Foliennummer; der
  Wortvergleich mit dem Skript folgt, sobald es hochgeladen ist.
  Nach der fachlichen Prüfung (Chemie ohne Befund): 58 Erklärungen „Warum ist das falsch?“ neu
  geschrieben, weil sie die Lösung verrieten; die allgemeinen Texte der Denkfehler nennen nur noch die
  Regel, ohne Tabellenwerte; eigene Texte für Pd und Ag; Valenzkonfigurationen nur bis Kr.
- 11.11.2026: S6b „Klausuraufgabe 1 üben“ (8 Punkte nach dem Bauplan Teil 1). Erstmals stehen
  Wissensfragen in einer Klausuraufgabe: Sie bringen ihren Denkfehler und ihre eigene Erklärung mit
  (`ExamOption.why`), die Auswertung zeigt beides und zählt den Denkfehler in die Fehlerstatistik. Teil c
  fragt Protonen, Neutronen und Elektronen in einer Antwort (wie in der Klausur ein Punkt für alle drei).
  Eine eigene fachliche Prüfung war nicht nötig: kein neuer Fachinhalt, nur geprüfte Fragen und Rechnungen
  aus S1, S2 und S6a.
- 11.11.2026: S6c Thema „Aufbau des Periodensystems“. Platz (Periode, Gruppe 1 bis 18, Block) aus der
  Elektronenkonfiguration gerechnet; Gegenprobe mit einer zweiten Liste. Aufeinanderfolgende Ionisierungsenergien
  von zehn Elementen (Li bis C, Na bis Si, K, Ca) nach NIST, ganzzahlig; ein Test prüft, dass der größte Sprung
  (als Verhältnis und als Unterschied) bei der Hauptgruppe liegt. Ionenladung nur für Ionen mit Edelgaskonfiguration
  (nicht Ga³⁺ oder In³⁺) bis zur 5. Periode. Halbmetalle B, Si, Ge, As, Sb, Te; Selen wird nicht eingeordnet.
  Metalle und Nichtmetalle nur als Wissensfragen. Ausschnitt des Periodensystems als Bild aus der Elementtabelle
  (Hauptgruppen oder Nebengruppen), im Ergebnis, damit er die Antwort nicht vorwegnimmt. Das Skript „Trends“ lag
  nicht vor: Fundstellen ohne Foliennummer, Wortvergleich folgt.
  Nach der fachlichen Prüfung: Steckbrief ohne Nb, Mo, Ru, Rh, Pd, Ag (CHEMIE.md §6); „nur s-Elektronen gezählt“
  nur bei zwei s-Elektronen außen; Erklärungen, die die Lösung verrieten, neu geschrieben; drei neue Denkfehler
  (Ladung falsch gezählt, Ionisierungsenergien falsch gezählt, alle Edelgase wie Helium), damit gezieltes Üben
  passende Antworten zeigt; Hauptgruppen überall mit der Nummer 1 bis 18 in Klammern (CHEMIE.md §3); vier
  Ionisierungsenergien auf die NIST-Werte korrigiert (Abweichung je 1 kJ/mol).
- 11.11.2026: S6d Thema „Trends im Periodensystem“. Messwerte als eigene Tabellen mit Quelle (`chem/trends.ts`); die
  App rechnet selbst aus, welche Paare und Reihen sie fragen darf (gleiche Periode oder Gruppe, Regel und Messwerte
  stimmen mit mindestens 3 % Unterschied überein, Paare aus CHEMIE.md §6 ausgeschlossen, Ionisierungsenergie und
  Elektronegativität nie innerhalb der Gruppen 13 und 14). Die Elektronenaffinität und der Metallcharakter kommen nur
  in Wissensfragen vor. Pauling-Werte der übrigen Hauptgruppen stehen in `trends.ts`, nicht in `electronegativity.ts`,
  damit Moleküle und zwischenmolekulare Kräfte unverändert bleiben. Bild: Hauptgruppen mit Pfeilen in Richtung der
  Zunahme. Das Skript „Trends“ lag nicht vor: Fundstellen ohne Foliennummer, Wortvergleich folgt.
  Nach der fachlichen Prüfung (Messwerte ohne Befund): Sb/Te bei der Ionisierungsenergie ausgeschlossen (§6);
  Fehler „zwei benachbarte Elemente vertauscht“ allgemein benannt; Erklärungen, die die Lösung verrieten oder
  nicht passten, neu geschrieben; Denkfehler zu den Edelgasen enger gefasst (Krypton hat nach Pauling eine etwas
  größere Elektronegativität als Brom); vier Ionen nur aus der Reihe wie Neon.
- 11.11.2026: S6e „Klausuraufgabe 2 üben“ (6 Punkte nach dem Bauplan Teil 1). Teil a fragt Periode, Gruppe und Block
  desselben Elements (ab Vertiefung, also auch Nebengruppen); Teil b wechselt zwischen einem Trend und einer
  Ionenladung. Eine eigene fachliche Prüfung war nicht nötig: kein neuer Fachinhalt, nur die geprüften Rechnungen
  aus S6c und S6d. Damit ist S6 abgeschlossen.
- 11.11.2026: S7a Thema „Chemisches Gleichgewicht“. S7 geteilt in S7a (Gleichgewicht), S7b (Energie) und S7c
  („Klausuraufgabe 5 üben“). Nur Gasgleichgewichte (CHEMIE.md §6); ΔH je Gleichung aus Standardbildungsenthalpien
  (NIST), auf ganze kJ gerundet, mit einer zweiten Liste im Test; wo die Tabellenwerke zu weit auseinanderliegen
  (PCl₅, COCl₂, NOCl) und bei H₂ + I₂ (§6) steht kein ΔH, und die App fragt dort nie nach der Temperatur. Die
  Gleichgewichtskonstante wird ohne Einheit angegeben (die Aufgabe sagt das). Geschwindigkeit und K nur an Reaktionen
  mit Buchstaben, deren Ablauf in einem Schritt die Aufgabe ausdrücklich annimmt; eine Karte sagt, dass man die
  Exponenten sonst messen muss. Le Chatelier in den Grundlagen nur als Wissensfrage, Rechnungen ab Vertiefung.
  Neues Bild: Energiediagramm (schematisch, ohne Zahlen). Das Skript „Chemische Reaktionen“ lag vor.
  Nach der fachlichen Prüfung (Chemie und ΔH-Werte ohne Befund): Erklärungen „Warum ist das falsch?“, die die Antwort
  verrieten, als Frage zum Weiterdenken neu geschrieben; Bilder unter Fragen mit einer Unterschrift, die nichts verrät
  (`energie:…:frage`); drei Tipps entschärft; eine falsche Antwort mit richtiger Richtung ersetzt; ein Satz mit acht
  Wörtern wie im Skript umformuliert.
- 11.11.2026: S7b Thema „Energie bei Reaktionen“. Eigene Tabelle `chem/thermo.ts` mit ΔfH° und S° (NIST bzw. CODATA, eine
  Nachkommastelle), Gegenprobe mit einer zweiten Liste und mit den ΔH der Gleichgewichte aus S7a. Jede Rechnung nennt die
  Werte, mit denen sie rechnet; steht flüssiges Wasser in der Gleichung, steht auch der Wert für Wasserdampf in der
  Tabelle (wie im Skript), damit der Fehler „falscher Zustand“ vorkommen kann. ΔH in kJ für die Gleichung, wie sie
  dasteht. Freie Enthalpie mit der Annahme, dass ΔH und ΔS kaum von der Temperatur abhängen (die Aufgabe sagt das);
  Reaktionen mit Flüssigkeiten oder leicht schmelzenden Stoffen (Natrium, Iod, Schwefel, Glucose) nur bei 25 °C, die
  übrigen bis 600 °C. Grenztemperatur nur für Reaktionen ohne Flüssigkeiten mit Ergebnis zwischen 250 und 2000 K.
  K aus ΔG⁰ mit $R = 8{,}314$ und 25 °C; ln K und K auf drei Ziffern. Die Summe der Edukte ist nur dann ein eigener
  Schritt, wenn dabei ein typischer Fehler passieren kann.
  Nach der fachlichen Prüfung (Tabellenwerte und Rechnungen ohne Befund): Erklärungen, die die Antwort verrieten, als Frage
  zum Weiterdenken neu geschrieben oder durch eigene Texte je Antwort ersetzt; zwei neue Rechenfehler, deren Erklärung zum
  Fehler passt („Wärme beim Wechsel des Aggregatzustands falsch eingeschätzt“, „273,15 abgezogen, obwohl das Ergebnis schon
  in Kelvin ist“); Calciumhydroxid nur bei 25 °C (es gibt oberhalb von etwa 500 °C Wasser ab); Kalkbrennen überall mit
  drei Ziffern (1120 K).
- 11.11.2026: S7c „Klausuraufgabe 5 üben“ (10 Punkte nach dem Bauplan Teil 1). Teil d hat zwei Fragen (Summe der Produkte,
  dann ΔH), außer wenn bei der Summe kein typischer Fehler passieren kann; dann zählt nur ΔH mit 3 Punkten. Teil e wechselt
  zwischen ΔG mit Urteil und dem Temperaturbereich. Eine eigene fachliche Prüfung war nicht nötig: kein neuer Fachinhalt,
  nur die geprüften Fragen und Rechnungen aus S7a und S7b. Damit ist S7 abgeschlossen.
- 11.11.2026: S8 geteilt, damit jeder Teil einzeln ausprobierbar ist: S8a Wiederholung falsch beantworteter Fragen,
  S8b frei rechnen in den Themen (Ziffernblock, Toleranz, Rundungshinweis, Fehlererkennung), S8c Klausuraufgaben frei.
  S8a: Die Wiederholung steht im eigenen Speichereintrag `rechenweg-wiederholung` (der im Plan genannte Schlüssel
  `rechenweg-fragen` hält seit S1 die Runden; so muss nichts umgezogen werden); „Fortschritt löschen“ leert ihn. „Nach drei
  anderen Aufgaben“ zählt alle gezeigten Aufgaben, auch Mathe und Rechnungen; Neuladen zählt nicht. Eine fällige Frage
  kommt beim Üben ihrer Stufe (und ihres Unterthemas, wenn angekreuzt) und in der Mischung zuerst, in einer anderen
  Fassung; bis sie fällig ist, kommt sie auch in der Runde nicht dran (außer es gibt sonst nichts). Richtig beantwortet,
  bevor sie fällig ist (z. B. nach Neuladen), ändert sich nichts. Über der Frage steht „Wiederholung“, nach einer falschen
  Antwort „Die Frage kommt nach drei anderen Aufgaben noch einmal.“ Nur Wissensfragen kommen wieder, Rechnungen nicht
  (dort hat jede Aufgabe neue Zahlen und Stoffe).
- 11.11.2026: S8b frei rechnen. Frei läuft eine Rechnung in denselben Schritten wie geführt; nur Schritte mit einer Zahl
  werden eingetippt, Gleichungen, Formeln, Namen, Konfigurationen und Urteile bleiben Auswahl (eigene Eingaben dafür mit
  N2). So gibt es auch frei „Bisher“, Tipps und Erklärungen je Schritt. Die Einheit steht fest neben dem Feld, auch auf
  Klausurniveau (wählbare Einheiten erst mit N2; Abweichung von CHEMIE.md §7). Neu gegenüber dem Plan: Nach einem Fehler
  lässt sich die Lösung des Schritts zeigen (sonst bliebe man bei einer Zahl hängen); der Schritt zählt dann als Fehler.
  Liegen zwei Fehlerwerte nah beieinander, nennt die App den nächsten. Bei $K$ aus $\ln K$ gilt auch das Ergebnis mit dem
  gerundeten $\ln K$ als richtig (bei großem $\ln K$ läge es sonst über 1 % daneben). Wer im Thema „Frei“ wählt, übt in
  Stufen ohne Rechnung mit Zahlen geführt; die Themenseite sagt das.
- 11.11.2026: S8c Klausuraufgaben frei. Eingetippte Zahlen knapp daneben (1 bis 4 %) geben in der Klausur die vollen
  Punkte, mit Hinweis auf die Rundung (in der echten Klausur kostet eine kleine Rundungsabweichung nichts). Eine eigene
  falsche Zahl rechnet in den späteren Fragen weiter, so zählen Folgefehler auch beim Eintippen; eine eingetippte Null
  nicht (durch sie ließe sich nicht teilen), dann geht es mit der erwarteten Zahl weiter. Der Schalter auf der Klausurseite
  ändert dieselbe Einstellung wie „Geführt“/„Frei“ auf den Themenseiten. Außerdem: Seit S7c schlug die Veröffentlichung
  fehl, weil GitHub beim Einrichten der Browser-Tests die Ubuntu-Server nicht erreichte; der Browser wird jetzt notfalls
  ohne Zusatzpakete installiert.
- 11.11.2026: S9 geteilt wie S8: **S9a** Probeklausur schreiben und auswerten, **S9b** Periodensystem und
  Formelsammlung in der Klausur, Verlauf, Stoffe der letzten drei Probeklausuren meiden, „Das solltest du üben“ und
  Wiederholung. S9a: Die Probeklausur Teil 1 sind die Klausuraufgaben 1 bis 5 (8, 6, 12, 14, 10 Punkte, wie der
  Bauplan), jede für sich bewertet wie beim Üben. Die Uhr läuft ab dem Start, auch wenn die App zu ist (wie in der echten
  Klausur); ist die Zeit um, gibt die App ab, auch beim nächsten Öffnen. Es gibt höchstens eine offene Probeklausur; eine
  neue beginnen bricht sie nach Rückfrage ab. „Fortschritt löschen“ löscht auch sie. Die Kachel steht unter „Themen
  mischen“ und zeigt eine laufende Klausur zum Weiterschreiben. Bis S9b steht auf dem Deckblatt, dass man eigenes
  Periodensystem und eigene Formelsammlung bereitlegt.
- 11.11.2026: S9b. Die Formelsammlung enthält nur Karten mit Rechenformeln und Konstanten (Kernsymbol, Ionen, Licht,
  Stoffmenge, Lösungen und Gase, Born-Haber, Bindungsordnung, Massenwirkungsgesetz, Energie), keine Wissenskarten: Deren
  Merksätze (z. B. Ionenladung je Hauptgruppe) wären in der Klausur schon die Antwort. Das Periodensystem zeigt die
  Elemente der App (Z 1 bis 56 sowie Pt, Au, Hg, Pb, Bi); die übrigen Plätze von Periode 6 bleiben leer, statt Werte ohne
  Prüfung nachzutragen. „Stoffe meiden“ liest die Stoffe an den Formeln in Aufgabentexten und Fragen ab (Verbindungen,
  dazu die Elemente in „Element: …“, das Salz und die Lichtquelle; O₂, CO₂ und H₂O jeder Verbrennung zählen nicht) und
  nimmt von 40 zufälligen Nummern die mit den wenigsten gleichen Stoffen. Ganz ohne Wiederholung geht es nicht, weil
  manche Teile nur wenige Stoffe haben (z. B. Si oder Ge beim Dotieren); im Test teilt die gewählte Klausur weniger als
  60 % so viele Stoffe mit den letzten drei wie eine zufällige. Beantwortete Wissensfragen gehen jetzt auch bei
  „Klausuraufgabe N üben“ in die Wiederholung. „Fortschritt löschen“ löscht auch den Verlauf der Probeklausuren.
- 11.11.2026: Teil 2 der Chemie-Klausur ist im Januar 2027. Nach Teil 1 geht es deshalb in der Reihenfolge des Plans
  weiter: N1 (Fragearten), N2 (Eingaben), dann N3 (Säure-Base) und N4 (Redox, Probeklausur Teil 2), zuletzt N5.
- 11.11.2026: N1 in drei Teile geteilt (N1a „Wähle alle richtigen“, N1b Zuordnen, N1c Ordnen). Bei „Wähle alle
  richtigen“ wird einmal geprüft, danach ist die Frage vorbei: Wer nach der Auswertung (richtig gewählt, zu Unrecht
  gewählt, vergessen) noch einmal prüfen dürfte, müsste nur die Markierungen abschreiben. Jeder Fehler zählt als ein
  Fehlversuch, die Frage kommt in die Wiederholung. In die Fehlerstatistik kommen die Denkfehler der zu Unrecht
  gewählten Aussagen; vergessene richtige Aussagen haben keinen eigenen Denkfehler. Es steht immer mindestens eine
  falsche Aussage da (sonst wäre „alle ankreuzen“ ein sicherer Weg). Klausuraufgaben und Probeklausur nehmen nur
  Fragen mit Einfachauswahl, wie die echte Klausur.
- 11.11.2026: N1b Zuordnen. Statt einer Auswahlliste des Browsers (die keine Formeln setzen kann) klappt bei vielen
  oder langen Zielen je Zeile eine Liste mit Knöpfen auf; bei höchstens vier kurzen Zielen stehen die Knöpfe direkt in
  der Zeile. Rechts stehen nur Ziele der gezeigten Paare, keine zusätzlichen Ablenker; dafür darf ein Ziel zu mehreren
  Zeilen passen. Der Hinweis „Dasselbe kann zu mehreren Zeilen passen“ steht nur da, wenn es in der Fassung so ist.
  Geprüft wird wie bei „Wähle alle richtigen“ einmal. In die Fehlerstatistik kommen nur gewählte typische
  Verwechslungen; eine andere falsche Zuordnung zählt als Fehlversuch, aber ohne Denkfehler.
- 11.11.2026: N1c Ordnen. Verschoben wird nur mit Pfeilknöpfen (wie im Plan: kein Ziehen, das stört am Handy das
  Scrollen). Gezeigt werden vier oder fünf Einträge; der Plan erlaubte drei bis fünf, aber drei lassen sich zu leicht
  raten. Typische Fehler sind „ganz umgedreht“ (z. B. der Trend falsch herum) oder „A vor B“ (z. B. schwerer heißt
  größer); ist alles umgedreht, nennt die App nur diesen Fehler, nicht dazu jede vertauschte Paarung. Bei der
  Beispielfrage zum Atomradius der 3. Periode fehlt Schwefel, weil er nur 2 bis 3 % neben Phosphor und Chlor liegt.
- 11.11.2026: N2 in sechs Teile geteilt (N2a Kästchen, N2b Koeffizienten, N2c Massenwirkungsgesetz, N2d Konfigurationen,
  N2e Element-Tastatur, N2f Lewis-Baukasten), Reihenfolge nach Nutzen für Teil 1 der Klausur. N2a: Bei den Kästchen gilt
  jede Lage der Elektronen in einer Reihe und beide Spinrichtungen als richtig, solange Pauli und Hund erfüllt sind (die
  Bilder der App zeichnen erst die Paare, dann ↑). Anders als bei den neuen Fragearten aus N1 darf man nach einem Fehler
  weiter tippen, wie bei der Auswahl und beim Eintippen von Zahlen: Die Rückmeldung nennt nur den Fehler, nicht die Lösung.
  N2a entstand parallel zur neuen Reihenfolge (S10, S11, dann M6 und M12); N2b bis N2f warten bis nach M6 und M12.
- 11.11.2026: Durchsicht der App nach dem Klausur-Sprint. Vor Teil 1 noch S10
  (Inhalts-Check aller Inhalte von Teil 1 gegen die Skripte, weil in zwei Tagen sehr
  viel entstanden ist und jeder Schritt nur einzeln geprüft wurde) und S11
  (Klausur-Start: Probeklausur und fällige Wiederholung oben, kurzer
  Klausur-Überblick). Nach Teil 1 zuerst M6, dann das neue Nachschlagewerk M12
  (Wunsch des Nutzers), dann N2 bis N5; so wartet der Umbau nicht bis Januar.
  Fotos aus dem Lehrbuch „Physik für Ingenieure“ (Kernphysik, Festkörperphysik)
  werden wie die Skripte nur in der Sitzung hochgeladen; ihre Tabellen und Bilder
  werden selbst gestaltet nachgebaut (CHEMIE.md §1, Quelle 6).
- 11.11.2026: S10 Inhalts-Check in einer Sitzung mit allen Unterlagen. Entscheidungen des Nutzers: In Klausuraufgaben und
  Probeklausur zeigen die Teile, die man in der Klausur selbst schreibt, ihre Antworten erst nach „Auf Papier gelöst,
  Antworten zeigen“; Klausuraufgabe 2 wird gemischt (Steckbrief und Reihe bleiben, dazu wechselnd Wissensfragen wie in
  den Altklausuren, gleiche Punkte). Weitere Festlegungen: Unabhängige Fragen eines Teils zählen einzeln; „knapp daneben“
  gibt in der Probeklausur halbe Punkte (beim Üben volle), weil ungenaues Runden in der echten Klausur Punkte kostet;
  Paare in Lewis-Formeln werden am Zentralatom gezählt wie in Vorlesung und Klausur; Gleichgewichtsreaktionen stehen
  immer mit ⇌, auch in Umsatzrechnungen; Fragen und Lernkarten nennen bei abweichenden Begriffen beide (App und Skript).
  Stoff über die Vorlesung hinaus wandert aus dem Klausurniveau in die Vertiefung oder wird gelöscht (Nummern in
  `retired`). Einzelheiten in PLAN-M4 (S10, „Probeklausur“) und CHEMIE.md §5, §6, §8, §9.
- 12.11.2026: S11 Klausur-Start. „Wie sicher“ je Klausuraufgabe aus dem Anteil der Punkte in den letzten drei Versuchen
  (Übung und Probeklausur zählen gleich), Grenzen 50 % und 80 %. „Wiederholen“ nimmt alle fälligen Fragen des Fachs,
  unabhängig von angekreuzten Unterthemen und Stufen (vor der Klausur soll nichts liegen bleiben), und ändert „Weitermachen“
  nicht. Die Probeklausur steht nur noch in der Karte oben, nicht zusätzlich unten.
- 12.11.2026: M6 ohne Fable gebaut (Rat: das Aussehen steht schon im Entwurf, der Hauptteil ist Rechenarbeit; Fable
  verbraucht das Kontingent etwa doppelt so schnell). Aufwand je Schritt „Hoch“, Schritt 3 und 5d „Sehr hoch“.
- 12.11.2026: M6 Schritt 1. Werkstoffkunde steht als Fach ohne Gebiete im Katalog, damit es in „Demnächst“ erscheint.
  „Demnächst“ trennt mit Kommas (Titel wie „Säuren und Basen“ enthalten selbst „und“). Die Klausur-Karte steht auf der
  Startseite (mit Namen des Fachs) und auf der Seite des Fachs. Gebiet, Mischung und Klausur-Überblick führen mit dem
  Zurück-Link zur Seite ihres Fachs. Die Gebiete der Mathe-Seite bleiben bis Schritt 3, dann kommen die Tätigkeiten.
  Fortschritt: geübt heißt mindestens eine gelöste Aufgabe oder ein Fehler im Thema; zuletzt geübtes Thema oben.
- 12.11.2026: M6 Schritt 2 „Überspringen“. Der Knopf steht unten neben der Aufgabennummer, nur solange die Aufgabe offen
  ist. Ein Fehler, der vor dem Überspringen passiert ist, bleibt in der Fehlerstatistik (er ist wirklich passiert); eine
  falsch beantwortete und dann übersprungene Frage kommt nicht in die Wiederholung (nur fertig beantwortete zählen). Was
  übersprungen wurde, merkt sich die App nur bis zur nächsten gezeigten Aufgabe und nicht auf dem Gerät. Ist in
  „Wiederholen“ nur die übersprungene Frage fällig, zeigt die Seite das, statt dieselbe Frage sofort wieder zu bringen.
- 12.11.2026: M6 Schritt 3 „Gleichungen umstellen“ mit Bausteinen. Die Bausteine einer Aufgabe liest die Engine an der
  Aufgabe selbst ab (was mit der Variable dasteht, auch in Werkzeugen, dazu pq-Formel bzw. Substitution und Wurzelziehen
  aus dem Rechenweg). Was erst beim Lösen entsteht, zählt nicht extra (ln beim Lösen einer e-Gleichung, die Wurzel einer
  Länge): Mit dieser strengeren Regel ließe sich in Stufe 5 nur noch „Winkelfunktionen“ allein üben (Probe mit 2000
  Aufgaben). Aufgaben ohne jeden Baustein heißen „Lineare Gleichungen“ (neuer Baustein, sonst könnte man sie nicht
  abwählen); „Beträge“ kommt erst mit Schritt 5d in die Liste. Damit auch seltene Auswahlen sofort Aufgaben finden
  (in Stufe 5 ist nur etwa jede 130. Aufgabe eine reine Determinanten-Aufgabe), gibt es ein Verzeichnis der Nummern 1 bis
  N je Stufe mit ihren Bausteinen (3000 bis 12000 je Stufe, erzeugt von einem Skript, geprüft von einem Test); die
  Aufgaben und ihre Nummern bleiben unverändert, mit allen Bausteinen wird weiter frei gewürfelt. Deshalb braucht es
  in diesem Schritt weder die neue Aufgabennummer `<baustein>.<stufe>-<startwert>` noch einen Speicher-Umzug: beides
  erst, wenn in Schritt 4 neue Aufgaben je Baustein dazukommen. Die Seite bleibt unter `#/thema/umstellen`. „Geführt“
  oder „Frei“ gilt weiter für alle Tätigkeiten (je Tätigkeit erst mit „Mathe mischen“ in Schritt 8, damit Mischen
  und einzelne Tätigkeiten nicht gegeneinander arbeiten). „Brüche“ heißt jetzt „Vereinfachen“; das kommende Thema
  „Potenzen, Wurzeln, Logarithmen“ ist aus dem Katalog genommen (wird Baustein bei „Vereinfachen“, Schritt 6).
  Farben nach dem Entwurf: Vereinfachen orange, Gleichungen umstellen blau, Ableiten violett.
  Nach der unabhängigen Prüfung: Bei Bausteinen fällt die App nie auf „alle“ zurück (sonst kämen z. B. über „Eine Stufe
  höher?“ Aufgaben mit nicht angekreuzten Bausteinen); gibt es zur Auswahl in einer Stufe nichts, zeigt die Übungsseite
  einen Hinweis. „Eine Stufe höher?“ schlägt nur Stufen vor, in denen es zur Auswahl Aufgaben gibt (auch in Chemie).

- 12.11.2026: M6 Schritt 4 „leichte Aufgaben je Baustein“. Gemacht für alle neun Bausteine aus „Grundlagen“ und
  „Funktionen“ (nicht nur die fünf aus dem Plan), damit jeder davon in jeder Stufe allein übbar ist. Neue Aufgaben
  eines einzelnen Bausteins tragen ihn in der Nummer (`exp.1-4711`); intern steckt er im Startwert (feste Nummer je
  Baustein mal einer Million plus Startwert, `BLOCK_CODES`), damit Speicher, Adressen und Ziehen weiter mit einer Zahl
  auskommen; deshalb kein Speicher-Umzug. Alte Nummern bauen dieselbe Aufgabe wie vorher. Wo die alten Vorlagen in einer
  Stufe genug Aufgaben mit nur diesem Baustein haben (mindestens 100 Formen unter 200), kommen sie von dort, sonst aus
  den neuen. Stufen je Baustein: 1 der Baustein mit ein bis zwei Schalen, 2 mit mehr Schalen oder auf beiden Seiten,
  ab 3 der Baustein in sich selbst (e hoch e-Funktion, Wurzel in Wurzel, Logarithmus vom Logarithmus, Kettenbruch,
  Potenz in Potenz, Umkehrfunktion um eine Winkelfunktion), nebeneinander (zwei Wurzeln, zwei Logarithmen, Sinus und
  Kosinus) und mit mehr Schalen. Quadrate von Winkelfunktionen ($\sin^2 x + \cos^2 x$) zählen weiter auch als
  „Quadrate und Potenzen“; ein Quadrat, das die pq-Formel löst ($x^2 + ax = y$), gehört jetzt zu „Quadratische
  Gleichungen“ (sonst gäbe es sie nie allein). Ziehen: erst einen angekreuzten Baustein (jeder gleich oft, auch
  ohne Auswahl), dann eine Aufgabe mit ihm, halb eigene Aufgaben des Bausteins, halb Aufgaben mit anderen
  angekreuzten. Damit kommen bei „alle Bausteine“ in Stufe 1 auch e-Funktion, Logarithmus und Winkelfunktionen
  dran (die Stufe sagt nur noch, wie verschachtelt). Die Art einer neuen Aufgabe steht je Nummer vorab fest, damit
  schwer zu bauende Arten (lange Ergebnisse werden verworfen) in ihrem Anteil vorkommen. Quadratische Gleichungen
  haben vor $x$ einen Buchstaben oder eine Zahl, sonst stünde unter der Wurzel der pq-Formel eine lange Summe. Jede
  neue Aufgabe wird an 128 Stellen durch Einsetzen geprüft; Aufgaben, bei denen sich eine Summe mit der Variable an
  einer Stelle fast aufhebt (dort kippt die Probe durch Rundung), werden nicht genommen.
- 12.11.2026: Alle Unterlagen der Vorlesung MB1 durchgesehen (Wunsch des Nutzers: alle Aufgabenarten und Schemata
  aufnehmen). Übersicht in eigenen Worten in docs/AUFGABENARTEN.md (keine Aufgabentexte, keine Zahlen aus den
  Unterlagen). Was zu laufenden Tätigkeiten passt, kommt in M6 (neu 4b: Gleichungen wie auf den Übungsblättern mit
  Zahlen, Logarithmen auf beiden Seiten und Formeln aus Technik und Physik; 5d Beträge nach dem Schema der Lösungen;
  6 und 7 ergänzt); neue Tätigkeiten (Polynome, Grenzwerte, Linearisieren, Funktionen, Mengen und Summen) in M9,
  Vektoren und Matrizen in M7.
  Nach der unabhängigen Prüfung: Bei „Quadrate und Potenzen“ ab Stufe 3 konnte eine Potenz um einen Ausdruck stehen, der
  negativ werden kann (zweite Lösung bei gerader Hochzahl, dritte Wurzel aus einer negativen Zahl bei ungerader); das
  Innere ist jetzt immer sicher positiv, ein Test prüft das für viele $x$. Lange Gleichungen oben in einer Mathe-Aufgabe
  werden am Handy kleiner gesetzt (wie bei Chemie) statt nach dem Gleichheitszeichen umzubrechen; neue Aufgaben je
  Baustein sind höchstens so breit, dass sie verkleinert in eine Zeile passen.
- 12.11.2026: M6 Schritt 4b in drei Teilen (Formeln, Logarithmen auf beiden Seiten, Gleichungen mit Zahlen), damit der
  Nutzer jeden einzeln ausprobieren kann. 4b-1: eigene Formelsammlung aus bekannten Formeln der Technik und Physik (keine
  aus den Unterlagen übernommenen Aufgaben), ohne Einheiten (die kommen mit M10). Jede Aufgabe ist eine Formel und eine
  Größe; Stufe nach der Zahl der Umformungen (bis 3 Einstieg, bis 5 Grundlagen, sonst Kombiniert), Bausteine wie bei allen
  Aufgaben aus der Aufgabe abgelesen; beides steht als Daten fest und ein Test rechnet es nach. Formeln kommen beim Ziehen
  in etwa jeder fünften Aufgabe eines Bausteins dran, für den es in der Stufe welche gibt (nur mit angekreuzten
  Bausteinen). Unter der Aufgabe steht der Name der Formel und was jedes Zeichen bedeutet. Der Leser für eingetippte
  Antworten versteht dafür Größen mit Index ($U_0$, $T_U$, $R_{12}$) und griechische Buchstaben als Größen ($\lambda$,
  $\varepsilon_r$; $\pi$ bleibt die Kreiszahl). Außerdem prüft der freie Modus Aufgaben mit e-Funktion, Logarithmus,
  Winkel- oder Hyperbelfunktion jetzt in jeder Stufe großzügig (jede gleichwertige Form ohne Doppelbruch), nicht erst ab
  Stufe 4, weil es sie seit Schritt 4 ab Stufe 1 gibt.
  Nach der unabhängigen Prüfung: $\frac{1}{2}at^2$ ergab beim Malnehmen mit 2 „$1at^2$“ im Rechenweg, die Formel steht
  jetzt als $\frac{at^2}{2}$ da, und alle Formel-Aufgaben laufen durch dieselben Prüfungen je Schritt wie die übrigen
  Aufgaben. $\epsilon$ und $\varepsilon$ (ebenso $\phi$/$\varphi$, $\theta$/$\vartheta$) gelten beim Eintippen als
  dasselbe Zeichen, weil MathLive aus getipptem „epsilon“ $\epsilon$ macht. Bedeutungen genauer (waagrechter Abstand,
  eingetauchtes Volumen, noch nicht zerfallene Kerne).
- 12.11.2026: M6 Schritt 4b-2, Logarithmen auf beiden Seiten und verschiedene Basen. Rechenweg wie im Skript: verschiedene
  Basen zuerst auf eine bringen (sind sie Potenzen derselben Zahl wie 2 und 4, auf die kleinere,
  $\log_4 u = \frac{\log_2 u}{2}$, sonst auf $e$, $\log_3 u = \frac{\ln u}{\ln 3}$), Brüche wegmultiplizieren, Faktoren als
  Hochzahl hineinziehen, Zahlen als Logarithmus derselben Basis schreiben ($3 = \log_2 8$, $1 = \ln e$, eine Zahl mit
  Minus als $-\log_3 9$, nicht als $\log_3\frac{1}{9}$), je Seite zusammenfassen, entlogarithmieren. Vier neue Schritte
  mit eigener Frage, Tipp, Erklärung und einer neuen Lernkarte „Logarithmen auf beiden Seiten“; fünf neue typische
  Fehler. Die Aufgaben sind eine eigene Sammlung mit Nummern wie „logeq.2-4711“ (wie die Formeln kein Baustein; ihre
  Bausteine sind Logarithmus, bei manchen Arten dazu „Quadratische Gleichungen“), neun Arten in den Stufen 1 bis 4, je
  Nummer vorab eine Art; sie kommen beim Ziehen in etwa jeder vierten Aufgabe eines passenden Bausteins dran.
  Abwechslung wie überall: unter 200 Aufgaben je Stufe mindestens 100 Formen, keine öfter als 3 von 100. Die neuen Wege
  der Engine sind markiert (`logPath`); ältere Vorlagen und die Aufgaben einzelner Bausteine nehmen solche Aufgaben
  nicht, damit alte Nummern dieselbe Aufgabe behalten. Den Definitionsbereich sichern Bedingungen der Aufgabe wie $x > b$
  und bei quadratischen Gleichungen die Probe mit der Gleichung vom Anfang; ein Buchstabe als Basis bekommt die
  Bedingung, größer als 1 zu sein. Stufe 5 bekommt keine eigenen Aufgaben dieser Art (dort bleibt es bei den
  Werkzeugen).
  Nach der unabhängigen Prüfung: Der Fehler „Summe der Logarithmen“ mit einer Zahl als Logarithmus ($\log_2 8 + \log_2 x$)
  galt zuerst bei jedem Zusammenfassen und gab 29 älteren Aufgaben der Stufe 5 eine zusätzliche falsche Antwort; er gilt
  jetzt nur nach „Zahl als Logarithmus“, ein Test sichert das. Mathematik, Bedingungen und Scheinlösungen hat die Prüfung
  an 480 Aufgaben unabhängig nachgerechnet, ohne Befund.

- 12.11.2026: Unterlagen zu Technische Mechanik 1 durchgesehen (Skripte Kapitel 1 bis 8, Übungsblätter 9 bis 19).
  Übersicht in eigenen Worten in docs/MECHANIK.md, dazu die Schreibweisen und Vorzeichenregeln, die die App genauso
  verwenden muss (Drehsinn gegen den Uhrzeigersinn positiv, Unbekannte positiv angenommen, Fachwerkstäbe als Zug,
  bei Schnittgrößen $z$ nach unten und positives Schnittufer, Diagramme positiv nach unten). Stabkräfte heißen in der
  App einheitlich $S_i$, weil das Skript zwei Schreibweisen mischt. Lagerreaktionen stehen in Aufgaben immer mit ihrer
  eingezeichneten Bezugsrichtung da, weil die Unterlagen an einer Stelle Werte mit verschiedenen Vorzeichen zeigen.
  Für Reibung gibt es kein Skript; vor dem Bau wird der Maßstab geklärt (Skript nachreichen oder frei zugängliches
  Lehrbuch). M11 bleibt am Ende der Reihenfolge.
- 12.11.2026: Unterlagen zu Physik MB1a durchgesehen (Einführung, Kinematik 1 und 2, Kräfte, Übungsblätter 1 bis 4
  mit Lösungen, Mindmap zum Lösen, Formelsammlung). Übersicht in eigenen Worten in docs/PHYSIK.md (keine Aufgabentexte,
  keine Zahlen, keine Namen). In der Formelsammlung fehlt bei der Gipfelhöhe des schiefen Wurfs der Faktor ½, und die
  Lösungen haben einzelne Tippfehler: Richtig ist in Physik, was die Engine nachrechnet, nicht die Formelsammlung. Vektoren
  und Koordinaten bleiben Mathe (M7), Physik wendet sie nur an. Der geführte Modus in Physik folgt dem Vorgehen der
  Vorlesung (gegeben/gesucht, Achse, Formel wählen, allgemein umstellen, einsetzen, prüfen). Die Aufteilung von M10 in
  Tätigkeiten ist nur ein Vorschlag und wird im Plan zu M10 entschieden.
- 12.11.2026: Werkstoffkunde-Unterlagen gesichtet (Kapitel 1 bis 7 mit Aufgabenblättern, alle Seiten, je Kapitel ein
  Helfer). Übersicht in eigenen Worten in docs/WERKSTOFFKUNDE.md, aufgebaut wie docs/AUFGABENARTEN.md, je Kapitel mit
  Inhalten, Formeln, Rechenschemata mit Fallen, Aufgabenarten, Denkfehlern, Bildern aus Daten und Unklarem. Festlegungen
  für M5: Wo Folienwerte von freien Tabellenwerken abweichen, gilt die Tabelle; Werte nur aus der Vorlesung werden als
  Richtwert gekennzeichnet; Bilder der Folien werden nie nachgezeichnet; in Formeln eindeutige Zeichen (z. B. $c_0$ für
  die Legierung statt des L der Vorlesung). Vier Fragen an den Nutzer stehen am Ende der Übersicht.
- 12.11.2026: Mathe-Unterlagen vollständig gesichtet (Skript-Kapitel 1 und 3 bis 8, Übungen, ältere Blätter,
  Tests, 16 Altklausuren, 10 Probe- und Übungsklausuren); docs/AUFGABENARTEN.md neu gefasst mit Aufbau und Gewicht
  der Klausur. Zwei Entscheidungen des Nutzers dazu:
  - **M7 (Vektoren und Matrizen) vorgezogen**: direkt nach M6 Schritt 4b und 4c, danach M6 ab Schritt 5. Grund: Die
    Vorlesung ist gerade dort, und lineare Algebra und Geometrie bringen rund die Hälfte der Klausurpunkte.
  - **Ungerade Wurzeln aus negativen Zahlen** sind künftig erlaubt wie im Skript ($\sqrt[3]{-8} = -2$); das ersetzt
    die Schulkonvention vom 28.10.2026 für Wurzeln. Gebrochene Hochzahlen wie $x^{1/3}$ bleiben nur für $x \ge 0$
    definiert (so auch das Skript). Umsetzung in M6 Schritt 4c; bis dahin gilt die alte Regel.
- 12.11.2026: M6 Schritt 4b-3, Gleichungen mit Zahlen. Eigene Sammlung mit Nummern wie „zahlen.2-4711“ (wie die
  Logarithmen kein Baustein; Art je Nummer fest, 14 Arten in Stufe 1 bis 4, beim Üben etwa jede vierte Aufgabe eines
  passenden Bausteins). Erst die Lösung, dann die Zahlen der Aufgabe, damit alles glatt aufgeht. $x$ ist hier eine
  beliebige reelle Zahl (nicht positiv wie die Buchstaben); Zahlen werden in jedem Schritt gleich ausgerechnet. Zum
  Schluss die **Probe in der Gleichung der Aufgabe**, als eigene Frage im geführten Modus („Ist $x = 4$ eine Lösung?“,
  Ja / Nein: Scheinlösung / Nein: nicht im Definitionsbereich); nach der $pq$-Formel für beide Zahlen. Ohne Lösung steht
  am Ende $\mathbb{L} = \{\,\}$; im freien Modus gibt es dafür einen Knopf „Keine Lösung“ neben „Prüfen“ (bei jeder
  Gleichung mit Zahlen, damit er nichts verrät). Eine Wurzel allein gleich einer negativen Zahl heißt sofort „keine
  Lösung“; wer trotzdem quadriert, macht den neuen typischen Fehler „Wurzel gleich negativer Zahl trotzdem quadriert“.
  Eine behaltene Scheinlösung zählt als „Scheinlösung genommen“. Gleichungen mit **zwei** Lösungen (z. B. $x^2 = 9$)
  kommen noch nicht vor, dafür bräuchte die Eingabe eine Lösungsmenge; die $pq$-Formel läuft nur mit glatten Zahlen
  (Normalform ohne Brüche). Die bisherigen Aufgaben mit Buchstaben bleiben unverändert (Verzeichnis neu erzeugt, gleich).
  Nebenbei behoben (Bildschirmfoto des Nutzers): Auf der Seite „Gleichungen umstellen“ ragten ab „Wie verschachtelt?“
  Stufen und Beispiel rechts über den Rahmen, weil ein Formularrahmen (fieldset) nie schmaler wird als sein breitester
  Inhalt; jetzt darf er schrumpfen, das Beispiel setzt sich kleiner, ein Browser-Test prüft das.
  Nach der unabhängigen Prüfung (500 Nummern je Stufe gegen eine eigene Suche aller Lösungen, Mathematik ohne Befund):
  Steht in der Normalform keine Zahl ($x^2 - 7x = 0$), sind „$x$ ausklammern“ und „durch $x$ teilen“ keine Irrwege mehr
  (ohne $x$ allein ebenso „Wurzel ziehen“). „Warum ist das falsch?“ beim Quadrieren einer Wurzel gleich negativer Zahl
  verrät nicht mehr, dass es keine Lösung gibt, sondern fragt, welche Werte eine Wurzel annehmen kann.
- 12.11.2026: M6 Schritt 4c, ungerade Wurzeln aus negativen Zahlen wie im Skript: $\sqrt[3]{-8} = -2$, auch fünfte
  Wurzeln; gerade Wurzeln und gebrochene Hochzahlen ($x^{1/3}$) weiter nur für Zahlen $\ge 0$. In der Normalform bleibt
  eine ungerade Wurzel eine Wurzel (sonst würde $\sqrt[3]{x} \to x^{1/3}$ den Definitionsbereich verkleinern): Zahlfaktoren
  und Faktoren werden einzeln gezogen ($\sqrt[3]{-8x} = -2\sqrt[3]{x}$), $(\sqrt[3]{u})^4 = u\sqrt[3]{u}$. Umgekehrt wird
  $u^{p/q}$ mit ungeradem $q$ zur Wurzel ($x^{2/3} \to (\sqrt[3]{x})^2$); das vergrößert nur den Definitionsbereich und gibt
  $\sqrt[3]{x}$ und $x^{1/3}$ dieselbe Normalform, damit beide Schreibweisen als gleich erkannt werden. Feste Werte ohne
  Buchstaben ($\sqrt[3]{2}$, $\sqrt[3]{\pi}$) bleiben Potenzen. Sichtbar wird das an einer neuen Art der Gleichungen mit Zahlen
  in Stufe 1 („hoch-drei“, z. B. $(x - 10)^3 = -8$; fester Anteil 20 % mit eigenem Zufall, die übrigen Nummern behalten ihre
  Art), am neuen typischen Fehler „Minus verloren“ (`eq-cube-root-sign`), an der Lernkarte „Dritte Wurzel und Hochzahl 3“ und
  an der Frage beim Wurzelziehen: bei der Hochzahl 3 heißt sie jetzt „Wie wirst du die Hochzahl $3$ los?“ (bisher fälschlich
  „das Quadrat“), mit Irrwegen „durch 3 teilen“, „mit $\pm$“ und, bei einer negativen Zahl, „keine Lösung“. Aufgaben mit
  Buchstaben bleiben so (Basen von Potenzen mit $x$ positiv). Wurzelgleichungen wie $\sqrt[3]{2x + 1} = -3$ (hoch 3 nehmen)
  löst die Engine noch nicht; vorgemerkt.
  Nach der unabhängigen Prüfung: Beim freien Ableiten liest die Prüfung Hochzahlen mit ungeradem Nenner als Wurzel
  (`oddPowersAsRoots` in `check/answer.ts`), sonst wäre $\frac{1}{3}x^{-\frac{2}{3}}$ als Ableitung von $\sqrt[3]{x}$ an den
  Stellen $x < 0$ gescheitert; die Normalform fasst $\sqrt[3]{u}$ mit Potenzen von $u$ zusammen ($\frac{x^2}{\sqrt[3]{x}}$ wie
  $x^{5/3}$, $\sqrt{x} \cdot \sqrt[3]{x} = x^{5/6}$, `mergeOddRoots`), und die Anzeige ordnet $\sqrt[3]{x}$ nach seinem Grad.
- 12.11.2026: M7 geplant ([PLAN-M7.md](PLAN-M7.md), wartet auf OK). Drei neue Tätigkeiten statt einer: „Vektoren“,
  „Geraden und Ebenen“, „Matrizen und Gleichungssysteme“, jede mit Bausteinen und den Stufen aus M6 (Stufe 1 in der
  Ebene, Stufe 4 mit Parameter wie in der Klausur). Auf Wunsch des Nutzers (mehrmals) Bilder und Animationen von Anfang
  an; die Zeichen-Grundlage aus M6b wird darum schon in M7 Schritt 1 gebaut, mit räumlicher Ansicht zum Drehen ohne
  Zusatzbibliothek (klein, offline). Neue Arten von Aufgaben: Vektor oder Matrix eingeben, Bild wählen, Pfeil ziehen,
  Schemata als Tabelle, Entscheidungsbaum. Animationen nur auf Knopfdruck. Reihenfolge wie in der Vorlesung. Dazu ein
  Entwurf zum Anfassen als private Seite für den Nutzer (nicht im Repo).
- 12.11.2026: M7 Schritt 1a. Vektoren als eigene Tätigkeit im neuen Gebiet „Vektoren und Matrizen“ (Farbe Cyan, Bild
  zweier aneinandergehängter Pfeile), Baustein „Rechnen und Länge“ mit Nummern wie `rechnen.2-4711` (Code 21). Eigene
  kleine Engine `src/engine/linalg/` mit exakten Brüchen und vereinfachten Wurzeln statt der Term-Engine: Vektoren sind
  Listen von Zahlen, das hält Baukasten und Prüfung einfach. Bilder sind reine Daten der Engine (`linalg/figures.ts`),
  gezeichnet in `src/ui/draw/` ohne Zusatzbibliothek; Namen an Pfeilen und Punkten setzt KaTeX über dem Bild (HTML statt
  SVG-Text, damit Pfeile über Buchstaben wie in den Formeln aussehen und Safari keine Probleme mit `foreignObject`
  macht). Stufe 4 heißt bei Vektoren „mit Parameter oder in vier und fünf Dimensionen“ (wie in Übung 5). Der freie
  Modus kommt als eigener Teil 1b, weil die Eingabe eines Vektors ein neues Eingabefeld braucht.

  Nach der unabhängigen Prüfung: Ein einzelnes Vielfaches mit negativem Faktor wird mit Vorzeichen gefragt (sonst fragte
  kein Schritt nach dem Ergebnis), neuer Fehler „Zahl vor dem Vektor vergessen“ (`vec-equation-no-divide`), Text zum
  Parallelogramm-Fehler berichtigt, Endpunkt „PQ minus P“ zählt als „Punkte addiert“, Tests rechnen Endpunkt, Länge
  einer Summe und Vektor gegebener Länge aus zwei Punkten aus den gegebenen Größen nach.
- 12.11.2026: M7 Schritt 1b, freier Modus bei Vektoren. Je Eintrag ein eigenes Kästchen mit der Mathe-Tastatur statt
  eines Felds für die ganze Spalte: So lässt sich jeder Eintrag einzeln prüfen und markieren. Was gesucht ist (Vektor,
  Punkt, Zahl, zwei Lösungen), liest die Engine aus dem Ergebnis der Aufgabe; so braucht keine Art eigenen Code für den
  freien Modus. Typische Fehler kommen aus den falschen Antworten des geführten Modus. Als fertig zählt auch eine Wurzel
  im Nenner wie $\frac{3}{\sqrt{14}}$ (beide Schreibweisen sind üblich) und eine Kommazahl, die genau stimmt
  ($0{,}5$); eine gerundete Kommazahl ist ein Hinweis, kein Fehler. Am Handy fehlt im Kästchen der Knopf für die
  Tastatur: Sie erscheint beim Antippen ohnehin, und das schmale Kästchen braucht den Platz für die Zahl.
- 12.11.2026: M7 Schritt 2a, Baustein „Skalarprodukt und Winkel“ (Code 22, `skalar.2-4711`). Schritt 2 ist geteilt:
  2a bringt den Baustein mit allen Stufen, geführt und frei; 2b die Aufgaben zum Pfeil-Ziehen, weil das Ziehen ein
  eigenes Stück Oberfläche ist. Acht Arten: Skalarprodukt (Stufe 3 mit einer Summe davor), spitz, recht oder stumpf,
  senkrecht mit Parameter (Stufe 4 mit Brüchen und Parameter in beiden Vektoren, Stufe 5 quadratisch), Winkel (besondere
  Winkel in Grad aus einer Liste ganzzahliger Paare; sonst $\cos\varphi$ exakt und „spitz oder stumpf“, weil der Winkel
  ohne Taschenrechner nicht exakt geht), Innenwinkel im Dreieck (Stufe 5 erst die Pfeile wählen), Länge aus Längen und
  Winkel (Stufe 4 im Bogenmaß, Stufe 5 rückwärts: Winkel aus drei Längen), spitz oder stumpf mit Parameter
  (Ungleichung), rechter Winkel im Dreieck mit Parameter (quadratisch). Verbindungsvektor und Länge zählen dabei als
  Handwerkszeug, nicht als zweiter Baustein; jeder Baustein lässt sich allein üben. Im freien Modus kommen drei neue
  Eingaben dazu: Winkel in Grad (Kästchen mit Gradzeichen dahinter, ein getipptes Gradzeichen stört nicht), die Art des
  Winkels als Knöpfe zum Antippen, eine Ungleichung mit den Knöpfen „<“ und „>“ und einem Kästchen für die Grenze.
  Bilder: Winkelbogen und rechter Winkel als kleines Quadrat (`DrawAngle`). Bei „spitz, recht oder stumpf“ zeigt erst
  das Ergebnis ein Bild, weil das Bild die Antwort verriete. 18 neue typische Fehler.

  Nach der unabhängigen Prüfung: Beim Winkel mit „spitz oder stumpf“ kein Bild vor dem Ergebnis (auch nicht im freien
  Modus), Texte zu „Zweite Lösung vergessen“ (passt jetzt auch zu $t^2 + pt + q = 0$), „Winkel und Nebenwinkel
  verwechselt“ (neutral, passt zu spitzen und stumpfen Winkeln) und „Pfeil nicht am Scheitel“ ohne Hinweis auf die
  Antwort; neuer Test: keine falsche Antwort hat denselben Wert wie die richtige (Gleichungen mit Parameter über
  Einsetzen).

- 12.11.2026: M7 Schritt 2b, Pfeil ziehen. Zieh-Aufgaben sind keine eigene Tätigkeit und kein eigener Baustein, sondern
  eine Art im Baustein „Skalarprodukt und Winkel“ mit festem Anteil (ein Viertel der Nummern, eigener Zufall vorweg wie
  bei den Vorlagen der Brüche; die übrigen Nummern behalten ihre Aufgabe aus 2a, eine Nummer im Browser-Test musste
  wechseln). Gezogen wird nur in der Ebene: im Raum lässt sich eine Spitze mit dem Finger nicht eindeutig setzen.
  Die Stelle rastet auf ganzen Zahlen ein; fast immer gibt es mehrere richtige Stellen, darum prüft die Engine
  Bedingungen (`linalg/drag.ts`, exakt mit ganzen Zahlen) statt eines Ergebnisses. Ohne Ziehen geht es mit „−“, „+“
  und Eintippen (Tastatur und Vorlesehilfen). „Prüfen“ an der Startstelle zählt nicht als Fehler (Hinweis „Zieh
  zuerst …“), sonst würde ein versehentlicher Druck als typischer Fehler gezählt. Der Winkelbogen läuft in Stufe 1, 2
  und 4 mit und zeigt bei 90° das Quadrat: Das hilft beim Entdecken, die Rechnung steht danach in der Rückmeldung
  (und in Stufe 4 als eigene Schritte). Im freien Modus wird bei Aufgaben ohne eindeutiges Ergebnis gezogen; bei
  Aufgaben mit Parameter wird das Ergebnis wie bisher getippt, das Bild bleibt zum Ausprobieren.

  Nach der unabhängigen Prüfung: Die Erklärung des Zieh-Schritts in Stufe 4 verriet die Gleichung des nächsten
  Schritts (jetzt eigene Erklärung, ein Test prüft das für alle folgenden Schritte); „nur ein Vorzeichen geändert“
  zählt jetzt zum typischen Fehler „Nur vertauscht oder nur ein Vorzeichen geändert“ statt zu „Über Kreuz
  multipliziert“; Beispiel beim senkrechten Pfeil ungekürzt wie beschrieben; Formeln ohne Faktor 1 und ohne „· −1“;
  bei genau einer richtigen Stelle kein „Zum Beispiel“. Die Tests der Zieh-Schritte melden jetzt auch unschöne Formeln.
- 12.11.2026: M7 Schritt 3, geteilt in 3a (Projektion und Zerlegung) und 3b (Kräfte), damit der erste Teil schnell zum
  Ausprobieren kommt; Kräfte bauen auf der Zerlegung auf. Neuer Baustein „Projektion und Zerlegung“ (Code 23,
  `projektion.2-4711`) statt Projektion im Baustein „Skalarprodukt“, weil die Übung der Vorlesung ihn als eigene
  Aufgabenart führt. Schreibweise $\vec a_{\parallel}$ und $\vec a_{\perp}$ wie in der Übersicht der Aufgabenarten,
  im Text „Schatten“ als anschauliches Wort. Der Knopf zum Abspielen heißt hier „Licht an“ (Plan); „Typischen Fehler
  zeigen“ blendet den häufigsten Fehler rot ein (durch $\lvert\vec b\rvert$ statt $\lvert\vec b\rvert^2$ geteilt),
  aber nur, wenn er ins Bild passt, sonst würde das Bild zu klein. Der Ausschnitt rechnet den Fehler immer mit ein,
  damit das Bild beim Einblenden nicht springt. Projektion auf eine Ebene nur mit senkrechten Vektoren (Summe der
  Schatten); die Normalgleichungen für schiefe Vektoren kommen mit den Gleichungssystemen (Schritt 5 bzw. 10).
- 13.11.2026: M7 Schritt 3b, Baustein „Kräfte“ (Code 24, `kraefte.2-4711`). Schreibweise wie in der Technischen Mechanik
  (docs/MECHANIK.md): Winkel $\alpha$ gegen den Uhrzeigersinn ab der positiven $x$-Achse zwischen $0^\circ$ und
  $360^\circ$, $F_x = F\cos\alpha$, Moment $M_A = (x - x_A)F_y - (y - y_A)F_x$, positiv gegen den Uhrzeigersinn. Ohne
  Taschenrechner: nur besondere Winkel ($30^\circ$, $45^\circ$, $60^\circ$ und ihre Verwandten in allen Quadranten),
  Ergebnisse exakt mit Wurzeln; schiefe Ebenen mit ganzzahligen Dreiecken (3-4-5, 5-12-13, 8-15-17) für die
  Rechnung mit Vektoren. Einheiten stehen schon jetzt dabei (N, Nm, J, m), im freien Modus hinter dem Kästchen; eine
  getippte Einheit stört nicht. Die eigentliche Rechnung mit Einheiten bleibt bei M10. Ein Winkel mit derselben
  Richtung außerhalb von $0^\circ$ bis $360^\circ$ (z. B. $-30^\circ$ statt $330^\circ$) gilt als „fast richtig“
  mit Hinweis. Ergebnisnamen ohne Index 1 oder 2 ($F_A$, $S_A$, $S_B$), weil der freie Modus „…_1 = …, …_2 = …“ als
  zwei Lösungen liest. Stufe 1 und 2 ein Gedanke (zerlegen, zusammensetzen, Arbeit, Moment um $O$), Stufe 3 mit
  Punkten und Zerlegung als Projektion, Stufe 4 Gleichgewicht, Umstellen und Seilkräfte (ein Seil waagrecht), Stufe 5
  zwei schräge Seile, Momentengleichgewicht, Arbeit mit Parameter, schiefe Ebene mit waagrechter Haltekraft als
  Vektorgleichung. Bilder der schiefen Ebene und der Arbeit mit Winkel als Szene ohne Gitter (die Zahlen dort wären
  nur Zeichnung); Knoten und Moment mit Gitter, weil dort die Koordinaten gegeben sind (Kräfte am Knoten verkleinert).
- 13.11.2026: M7 Schritt 3b, Funde der unabhängigen Prüfung behoben: bei $45^\circ$ war die falsche Gleichung
  „$F\sin\alpha = F_G\cos\alpha$“ gleichwertig zur richtigen (fällt dort weg); der Text zu „Haltekraft wie
  Hangabtriebskraft“ nannte im Gleichgewichtsschritt die richtige Gleichung (dort eigener Text); Kraft und Weg nie
  parallel (sonst kein Winkelbogen); „Fast: Richtung stimmt“ nur beim Winkel ab der $x$-Achse und nur, wenn sonst alles
  stimmt; ein getipptes „m“ hinter einer Länge stört nicht. Neue Tests: Bilder über 1500 Nummern je Stufe, kein Text
  zu einer falschen Antwort enthält die richtige.
- 13.11.2026: M7 Schritt 4 in zwei Teile geteilt (wie im Plan vorgesehen): 4a Baustein „Kreuzprodukt und Fläche“
  (Code 25, `kreuz.2-4711`), 4b „Spatprodukt und Volumen“. Das Kreuzprodukt rechnet in einem Schritt, das Schema mit
  Hilfszeilen steht in der Erklärung (so wie in der Vorlesung: Zeile abdecken, mit den zwei Zeilen darunter über Kreuz).
  Stufe 1 Kreuzprodukt mit kleinen Zahlen und Nullen, Fläche in der $x$-$y$-Ebene (dritter Eintrag $0$, Bild in der
  Ebene); Stufe 2 im Raum, dazu $\vec b \times \vec a$, Dreieck aus Punkten, Normalenvektor einer Ebene durch drei
  Punkte; Stufe 3 vierte Ecke und Fläche, Normale der Länge $1$, Abstand Punkt–Gerade über Fläche durch Grundseite;
  Stufe 4 parallel mit Parameter (über $\vec a \times \vec b = \vec 0$), gegebene Fläche (zwei Lösungen), Normale
  gegebener Länge (zwei Lösungen); Stufe 5 kleinste Fläche (Scheitel über die Ableitung), Normale gegebener Länge zu drei
  Punkten, Fläche und Abstand im Dreieck. Mit Parameter ist „Reihenfolge vertauscht“ keine falsche Antwort, weil
  $-(\vec a \times \vec b)$ dort dieselbe Fläche und dieselbe Parallelität ergibt. Zwei Vektoren als Lösungen
  ($\vec n_1$, $\vec n_2$) dürfen im freien Modus in beliebiger Reihenfolge stehen; fehlt einer, ist das „zweite Lösung
  vergessen“. Die Normale im Bild ist so lang wie die Fläche, höchstens 1,6-mal so lang wie der längere Pfeil (sonst
  verkürzt mit Hinweis). Flächen heißen $A$, deshalb tragen Punkte hier die Namen $P, Q, R, S$ bzw. $K, L, M, N$ bzw.
  $U, V, W, X$.
- 13.11.2026: M7 Schritt 4a, Funde der unabhängigen Prüfung behoben (keine falsche Mathematik): Die Erklärung zu
  $\vec b \times \vec a$ sagte „Mittelfinger zeigt nach unten“, richtig ist „in die Gegenrichtung von
  $\vec a \times \vec b$“; „$-1\,\vec a$“ heißt jetzt „$-\vec a$“; keine Kette mit doppeltem Glied (z. B. beim Abstand,
  wenn $\lvert\vec v\rvert$ ganzzahlig ist); beim Dreieck mit Parameter sagt das Bild, dass das Dreieck die Hälfte ist.
  Der Test prüft jetzt auch „$-1\,\vec a$“ und doppelte Glieder.
- 13.11.2026: M7 Schritt 4b, Baustein „Spatprodukt und Volumen“ (Code 26, `spat.2-4711`). Schreibweise
  $(\vec a \times \vec b) \cdot \vec c$ (auf der Lernkarte auch $[\vec a, \vec b, \vec c]$); Sarrus mit den drei
  Vektoren als **Spalten** und den ersten beiden Spalten rechts daneben. Stufe 1 rechnet über das Kreuzprodukt (wie in
  Schritt 4a), ab Stufe 2 mit Sarrus. Rechtssystem, Linkssystem und komplanar sind eine Auswahl wie „spitz, recht,
  stumpf“ (Vorzeichen einer Zahl); im freien Modus zum Antippen unter „Lage der drei Vektoren:“. Körper: Spat (1),
  dreiseitiges Prisma über dem Dreieck aus $\vec a$ und $\vec b$ ($\frac{1}{2}$), Pyramide über dem Parallelogramm mit
  der Spitze am Ende von $\vec c$ ($\frac{1}{3}$), Tetraeder ($\frac{1}{6}$). Volumen mit Parameter: der Betrag bleibt in
  der Gleichung stehen, zwei Lösungen; der Parameter steht in $\vec c$ bzw. in einer Koordinate der Spitze (dann ist das
  Spatprodukt linear). Komplanar mit Parameter in Stufe 5: Parameter in zwei Vektoren, quadratisch, nur Zahlen mit
  zwei rationalen Lösungen, bei denen keine zwei Vektoren parallel werden (sonst verdeckt im Bild ein Pfeil den
  anderen). Bild: Beim Knopf „Aufziehen“ wandern die Seitenflächen und der Deckel aus der Grundfläche nach oben
  (`DrawPolygon.from`). Der Startblick im Raum achtet jetzt auch darauf, dass die Grundfläche nicht von der Kante zu
  sehen ist (sonst lagen bei „komplanar“ alle Pfeile auf einem Strich); das gilt auch für die Bilder aus Schritt 4a.
- 13.11.2026: M7 Schritt 4b, Funde der unabhängigen Prüfung behoben (keine falsche Mathematik): Vor dem Ergebnis zeigt
  das Bild bei „Rechtssystem, Linkssystem oder komplanar“ nur $\vec a$, $\vec b$ und die Grundfläche (sonst sah man
  $\vec c$ in der Ebene liegen); mit Parameter zeigt das Bild einen Wert, der keine Lösung ist und bei dem der Spat nicht
  flach ist und keine zwei Pfeile parallel sind; mit Parameter keine falschen Antworten „Diagonalen vertauscht“ und
  „Reihenfolge vertauscht“ (−s führt auf dieselben Lösungen); Aufgabentext ohne falsches Komma; „Das Ergebnis ist eine
  Zahl“ nur ohne Parameter; „Durch 1 geteilt“ entfällt; Text zu „Betrag vergessen“ nennt auch die Höhe. Neue Tests dazu.
  Nebenbei: Der Browser-Test „Gleichungen umstellen, Stufe 2“ scheiterte zufällig bei Gleichungen mit Zahlen (anderer
  Hinweis); er kennt den Hinweis jetzt.
- 13.11.2026: M7 Schritt 5, Baustein „Linearkombination und Basis“ (Code 27, `basis.2-4711`). Gleichungssysteme
  löst die App wie in der Vorlesung Schritt für Schritt: aufstellen (je Zeile der Vektoren eine Gleichung, Namen (I),
  (II), …), zwei Gleichungen so malnehmen und abziehen, dass eine Unbekannte wegfällt (Faktoren durch den ggT gekürzt,
  der erste positiv), einsetzen, im Raum die Probe in den übrigen Gleichungen. Mit drei Unbekannten (Koordinaten in
  einer Basis) erst eine Hilfsgleichung wählen (kleinster Faktor vor der ersten Unbekannten) und die erste Unbekannte
  aus den anderen beiden eliminieren ((II'), (III')), dann wie mit zwei. Linear unabhängig entscheidet die Determinante
  ($2 \times 2$ in der Ebene, Sarrus im Raum, geschrieben $\det(\vec a, \vec b, \vec c)$), mit Begründung als Antwort;
  die Faustregeln (Nullvektor, parallel, mehr als drei Vektoren im Raum) stehen als falsche Umkehrungen in den Antworten
  und auf der Lernkarte. Dimension als $\dim U$ mit $U = \operatorname{span}(\ldots)$; sind alle Vektoren Vielfache von
  einem, ohne Determinante (Sarrus gäbe fast nur Nullen). Koeffizienten heißen $\lambda, \mu, \nu$ oder
  $\alpha, \beta, \gamma$ (nie mit Index, sonst liest der freie Modus „zwei Lösungen“), Parameter $t$ oder $k$. Im
  freien Modus zwei neue Auswahlen: „Die Vektoren sind“ linear unabhängig / linear abhängig, „Der Vektor liegt“ im
  Spann / nicht im Spann (Text in `\text{…}` jetzt auch mit Umlauten und Leerzeichen). Stufe 5: Parameter im Zielvektor
  in vier Dimensionen mit Probe, oder Parameter so, dass drei Vektoren abhängig sind, und dann der dritte als
  Linearkombination der beiden anderen. Bild: der Spann als Ebene, beim „Abspielen“ hängen sich die Vielfachen
  aneinander und treffen das Ziel; verfehlen sie es, zeigt eine rote Strecke den Rest. Vor dem Ergebnis kein Bild mit
  dem Ziel, wenn es die Antwort verriete.
- 13.11.2026: M7 Schritt 5, Funde der unabhängigen Prüfung behoben: Bei der Probe war „Werte vertauscht“ richtig, wenn
  vor beiden Unbekannten derselbe Faktor stand (entfällt dann); in Stufe 1 verrieten zwei Pfeile auf einer Geraden vor
  dem Ergebnis „linear abhängig“ (dort jetzt kein Bild vor dem Ergebnis); im freien Modus bekommt „nicht im Spann“,
  obwohl der Vektor im Spann liegt, einen eigenen Fehler „Im Spann übersehen“ (auch geführt bei der Probe); beim
  Einsetzen kein Folgefehler mehr mit einem falschen Wert, der in der Frage gar nicht steht; zwei Texte zu „Warum ist das
  falsch?“ nennen die Dimension nicht mehr; Stufe 5 mit Parameter stellt das Gleichungssystem vor dem Eliminieren auf.
  Neuer Test: Jede falsche Antwort der Probe unterscheidet sich in einem Wert oder im Schluss.
- 13.11.2026: Pull Requests von Claude (Branches `claude/...`) übernimmt GitHub automatisch, sobald die Prüfung grün ist (`.github/workflows/automerge.yml`, Wunsch des Nutzers); danach startet die Veröffentlichung. Übernommen wird nur genau der geprüfte Stand; rote Prüfung oder Konflikt: der Pull Request bleibt liegen.
- 13.11.2026: M7 Schritt 6, Tätigkeit „Geraden und Ebenen“: eigene Kachel neben „Vektoren“ im Gebiet „Vektoren und
  Matrizen“, Farbe Smaragdgrün wie im freigegebenen Plan (neuer Ton `emerald`; er ist deutlich blauer als das Grün für
  „richtig“). Technisch dieselbe Engine wie „Vektoren“ (Bausteine `gerade` und `ebene`, Nummern `gerade.2-4711`), damit
  Kreuzprodukt, Verbindungsvektor und Länge samt ihren Fehlern mitrechnen. Koordinaten heißen $x$, $y$, $z$, Parameter
  $t$, $s$, $\lambda$ bei Geraden und $r, s$ bzw. $\lambda, \mu$ bei Ebenen. Hessesche Normalform als
  $n_{0,1} x + n_{0,2} y + n_{0,3} z = d$ mit $d \ge 0$, vorerst nur mit Normalenvektoren ganzzahliger Länge (Brüche statt
  Wurzeln, auch im freien Modus gut einzutippen); mit Wurzel folgt bei Bedarf in Schritt 7 (Abstände). Im freien Modus
  zählt jede gleichwertige Form als richtig (anderer Stützpunkt, Vielfaches der Richtung, Vielfaches der
  Koordinatenform), bei der Hesseschen Normalform nur genau diese. Lage, Abstände und Winkel kommen in Schritt 7 als
  weitere Bausteine dazu.
- 13.11.2026: M7 Schritt 6, Funde der unabhängigen Prüfung behoben: In der Erklärung der Hesseschen Normalform stand bei
  negativer rechter Seite der Bruch mit falschem Vorzeichen (beschrieb eine andere Ebene); die Punktprobe in der Ebene
  hat jetzt nie die rechte Seite 0 (sonst war eine „falsche“ Antwort richtig); im freien Modus passte die falsche
  Antwort „zweimal dieselbe Richtung“ zu fast jeder falschen Ebene (eine falsche Antwort ohne echte Ebene passt jetzt zu
  keiner Eingabe); „Stützpunkt vergessen“ bei Punkten mit Abstand hat einen eigenen Text; „Vorzeichen beim Spurpunkt“
  erklärt beide Vorzeichen; nach dem Auflösen bietet der Schritt „Punkt“ bzw. „Unbekannte“ keine Fehler aus dem Auflösen
  mehr an; bei der Hesseschen Normalform sind „nicht normiert“ und „durch das Quadrat geteilt“ immer unter den Antworten,
  und der freie Modus erkennt zuerst diese Fehler. Neue Tests für jeden Fund.
- 13.11.2026: M7 Schritt 7 in zwei Teile geteilt (wie 1, 2, 3 und 4): **7a** Baustein „Lage“ (zwei Geraden, Gerade und
  Ebene, zwei Ebenen, mit Schnittpunkt, Durchstoßpunkt und Schnittgerade), **7b** Abstände und Winkel. Neue Gruppe
  „Lage, Abstände, Winkel“ auf der Seite der Tätigkeit; 7b bekommt dort eigene Bausteine (die Id `winkel` ist schon
  vergeben, also z. B. `schnittwinkel`). Antworten zum Antippen: Geraden „identisch, echt parallel, Schnittpunkt,
  windschief“, Gerade und Ebene „liegt in der Ebene, parallel zur Ebene, Durchstoßpunkt“, Ebenen „gleich, parallel,
  Schnittgerade“ (alle Wörter verschieden, weil der freie Modus die Auswahl am Wort erkennt). Fragt eine Aufgabe nach der
  Lage, ist das Ergebnis nur die Auswahl, und vor dem Ergebnis gibt es kein Bild (sonst verrieten im freien Modus die
  Kästchen für einen Schnittpunkt und im geführten das Bild die Antwort); Schnittpunkt, Durchstoßpunkt und Schnittgerade
  sind eigene Aufgaben, die sagen, dass es ihn gibt. In der Ebene entscheidet bei nicht parallelen Richtungen schon die
  Richtung (Stufe 1 ohne Gleichungssystem). Welcher Fehler zu einer falschen Lage gehört, steht als Tabelle wahre Lage ×
  gewählte Lage in `posTasks.ts` und gilt geführt wie frei.

- 13.11.2026: M7 Schritt 7a, Funde der unabhängigen Prüfung behoben: Bei Stufe 3 hießen der Stützpunkt von $h$ und ein
  Punkt von $g$ beide $Q$ (jetzt $R$); der Durchstoßpunkt durch eine Ebene in Parameterform war immer ihr sichtbarer
  Stützpunkt (jetzt ein anderer Punkt der Ebene); bei der Punktprobe nach dem Parameter konnte die rechte Seite $0$ sein,
  dann war eine „falsche“ Antwort richtig (jetzt nie $0$); „Stützvektor beim Einsetzen vergessen“ passt jetzt auch zu
  Ebenen; vertauschte $t$ und $s$ beim Bestimmen von $a$ heißen „Faktoren den falschen Vektoren zugeordnet“. Neue Tests
  für die ersten drei Funde.
- 13.11.2026: M7 Schritt 7b als zwei eigene Bausteine in der Gruppe „Lage, Abstände, Winkel“: **„Abstände“** (`abstand`,
  Code 31) und **„Schnittwinkel“** (`schnittwinkel`, Code 32; die Id `winkel` ist beim Umstellen vergeben). Abstand
  Punkt–Gerade wie in der Vorlesung über den allgemeinen Punkt $F_t$ und $\overrightarrow{PF_t} \cdot \vec v = 0$ (nicht
  über die Projektion aus Schritt 3a und nicht über die Fläche aus Schritt 4a, die es dort schon gibt); das Ergebnis nennt
  Lotfußpunkt und Abstand. Windschiefe Geraden mit $\vec n = \vec v \times \vec w$ ungekürzt (wie man es rechnet).
  Spiegelpunkte heißen $P'$ (der freie Modus liest jetzt auch Punktnamen mit Strich). Schnittwinkel: besondere Winkel in
  Grad, sonst $\cos\varphi$ bzw. $\sin\varphi$ exakt (wie bei „Skalarprodukt und Winkel“); jede Winkelaufgabe beginnt mit
  „Welche Formel?“, weil die typischen Fehler (Betrag vergessen, cos statt sin, Stütz- statt Richtungsvektor, Richtung
  der Ebene statt Normale) dort entstehen. Stufe 4 fragt nach dem Parameter, für den Geraden, Gerade und Ebene oder Ebenen
  senkrecht stehen. Vor dem Ergebnis zeigt das Bild die Aufgabe ohne Lot bzw. ohne Winkelwert; der Knopf zum Abspielen
  heißt bei Abständen „Lot fällen“.
- 13.11.2026: Funde der unabhängigen Prüfung zu M7 Schritt 7b behoben: Beim Lotfußpunkt war die falsche Bedingung „mit dem
  Stützvektor malgenommen“ manchmal ein Vielfaches der richtigen Gleichung (jetzt nur, wenn ihre Lösung anders ist); Ebene
  und Lotfußpunkt hießen beide $F$ (Ebenen jetzt $E$ und $H$); der Stützpunkt der Normalenform hieß wie der gegebene Punkt
  (jetzt $A$); unpassende Fehler bei der Lotgeraden und beim Einsetzen mit Parameter entfernt bzw. ersetzt; „Richtung der
  Ebene statt Normale“ ersetzt jetzt die Normale; bei Gerade und Ebene ist $180^\circ - \varphi$ kein Betragsfehler (dort
  eine zweite Verwechslung der Tabelle); Bild zum Winkel mit einer Koordinatenebene liegt in ihr; Klammern um negative
  Faktoren; Tipp beim Auflösen als ganzer Satz. Neue Tests für die ersten beiden Funde und das Bild.
- 13.11.2026: M7 Schritt 8 in zwei Teile geteilt: **8a** bringt die Tätigkeit „Matrizen und Gleichungssysteme“ (Rosé wie
  im Plan) mit dem Baustein „Matrizen rechnen“ (`matrix`, Code 33) und allen Aufgabenarten, das Bild „Matrix verzerrt das
  Gitter“ (bei Matrix mal Vektor in der Ebene) und die Eingabe einer Matrix im freien Modus; **8b** bringt das animierte
  Falk-Schema (bis dahin steht es als Tabelle mit fetter Zeile und Spalte in der Erklärung). Dieselbe Engine wie bei den
  Vektoren (`buildVectorTask`), eigene Fehler mit Vorsilbe „mat-“. Formate wie $2 \times 3$ sind im freien Modus kein
  Ergebnis (sonst läse die Engine sie als Zahl $6$). „Für welches $a$ gilt $AB = BA$?“ wird rückwärts gebaut:
  $B = \lambda A(a^*) + \mu E$ ist genau für $a = a^*$ mit $A$ vertauschbar, weil $AB - BA$ linear in $a$ ist; ein Test prüft
  den Wert und dass ein anderer nicht passt. Bei der Aufgabe „Welcher Ausdruck ist definiert?“ nennt der Hinweis unter der
  Angabe die vier Ausdrücke (im freien Modus muss man sie kennen). Angaben mit großen Matrizen stehen am Handy
  untereinander (geschätzte Breite, wie bei der Lage in Schritt 7a).
- 13.11.2026: Funde der unabhängigen Prüfung zu M7 Schritt 8a behoben: Die Erklärung zu Summe und Vielfachen verlor das
  Minus, wenn vorn eine negative Zahl stand (jetzt mit Minus; ein Test rechnet jede solche Rechnung nach); der Tipp zum
  Format eines Produkts schrieb die Formate schon hin (jetzt nur die Regel); neue Fehler „Spalte mal Spalte“ und „Plus und
  Minus verwechselt“ statt unpassender Namen; bei $X^{\mathsf T}X - kE$ passende Fehler ($+kE$, $kE - X^{\mathsf T}X$);
  „Kehrwert“ beim Parameter entfernt (kein eigener Fehler); bei $AB = BA$ ist $\lvert\lambda\rvert \ge 2$, sonst stünde die
  Lösung als Eintrag in $B$; Stufe 5 ohne „Welcher Ausdruck ist definiert?“ (gleich schwer wie Stufe 4), nur noch längere
  Ausdrücke und $AB = BA$ mit $3 \times 3$.
- 13.11.2026: M7 Schritt 9 in zwei Teile geteilt: **9a** bringt den Baustein „Determinanten“ (Id `determinante`, Code 34,
  Gruppe „Determinanten“; die Id `det` ist beim Umstellen schon vergeben) mit allen Aufgabenarten und den Bildern zu Fläche
  und Volumen; **9b** bringt Sarrus als Animation, zusammen mit dem animierten Falk-Schema aus 8b (beides „Diagonalen bzw.
  Zeile und Spalte leuchten auf“, gleiche Technik). Schritt 9 wurde vor 8b begonnen, weil der Nutzer ihn ausdrücklich
  gewählt hat. Entwickelt wird nach der Zeile oder Spalte mit **echt** den meisten Nullen (ab $4 \times 4$; bei $3 \times 3$
  mit einer Null hat die Spalte durch diese Null genauso viele, darum nennt die Aufgabe dort die Zeile). Unterdeterminanten
  stehen mit senkrechten Strichen ($\begin{vmatrix} \dots \end{vmatrix}$), Streichmatrizen heißen $A_{ij}$, bei $5 \times 5$
  heißt die erste Unterdeterminante $B$. Eine falsche Entwicklung, die zufällig denselben Wert hat, wird nie angeboten (ein
  Test rechnet jede Entwicklung in den Antworten aus). Zeilenumformungen als Klausuraufgabe „$\det A$ bekannt, $B$ hat die
  Zeilen $\vec z_2,\ 3\vec z_1,\ \vec z_3 - 2\vec z_2$“; Vielfache nur von Zeilen, die selbst nichts dazubekommen (sonst
  ändert sich die Determinante). Mit Parameter ist die Determinante quadratisch (Parameter an zwei Stellen in verschiedenen
  Zeilen und Spalten) mit zwei ganzzahligen Nullstellen verschiedenen Betrags; „Haupt- und Nebendiagonalen vertauscht“ gibt
  es dort nicht als falsche Antwort ($-p(a)$ hat dieselben Nullstellen, wie beim Spatprodukt).
- 13.11.2026: Funde der unabhängigen Prüfung zu M7 Schritt 9a behoben (keine falsche Mathematik gefunden): Mit Parameter
  bietet Sarrus kein Vielfaches des richtigen Polynoms mehr an (z. B. „Nebendiagonalen addiert“ gleich $-p(a)$, gleiche
  Nullstellen); „falsch herum abgezogen“ beim Nullen-Erzeugen nur, wenn es die Determinante wirklich ändert (bei
  $3 \times 3$ zweimal $-1$); bei den Regeln trägt jede falsche Antwort genau ihren Fehler (neu „Inverse wie das Negative
  behandelt“ und „Potenz vergessen“, kein Doppelfehler mehr); $\det(\lambda A B)$ mit einer Matrix ohne Zusatz kommt jetzt
  vor (vorher wegen zu weniger Antworten immer verworfen); „Die Null fällt weg“ in der Einzahl; $3 \times 3$ in Tipps und
  Namen als Formel. Neue Tests: Entwicklung mit Parameter an mehreren Stellen, kein Vielfaches bei Sarrus, jede Art Faktor.
- 13.11.2026: Das Modulhandbuch (öffentlich, Fassung vom 09.11.2025) ist nur **Rahmen und Lückenfinder**, nicht
  Maßstab: Es gelten weiter Skripte, Übungen und Altklausuren der Vorlesung. Ein Thema, das nur im Handbuch steht
  (z. B. Drehmatrizen, Newton-Verfahren, Gläser in Chemie), kommt erst in die App, wenn Unterlagen es bestätigen oder
  der Nutzer es will. Übersicht in docs/STUDIENPLAN.md.
- 13.11.2026: Lehrbuch „Physik für Ingenieure“, Kapitel 9 Festkörperphysik gesichtet (Fotos S. 735 bis 795 und Lösungen
  im Anhang). Übersicht mit Gegenprobe in docs/WERKSTOFFKUNDE.md, Abschnitt „Lehrbuch“. Festlegungen: Atome je Zelle bei
  hdp nennt die App immer mit der Zelle (Standard wie Vorlesung: 6 im Sechseckprisma; das Buch zählt 2 in der kleinsten
  Zelle); Rechnungen aus dem Buch (Abstand nächster Nachbarn, Dichte aus der Gitterkonstante, Mischungsregel) kommen nur
  in Vertiefung und Klausurniveau und nur, wenn die Vorlesung sie nahelegt; Halbleiter, Supraleitung, Phononen und
  Thermoelektrik gehören zu Physik (M10).
- 13.11.2026: Lehrbuch „Technische Mechanik 1 (Statik)“ des Nutzers durchgesehen (135 Fotos, ganzes Buch) und in
  docs/MECHANIK.md eingearbeitet. Maßstab für Reibung ist Kapitel 9 des Buchs (es gibt kein Skript dazu); Reibzahlen
  nimmt die App aus einer frei zugänglichen Tabelle. Die Schreibweise kommt aus dem Skript der Vorlesung, weil die
  Klausur danach geht; nur das Moment um einen Punkt heißt wie im Buch $M^{(A)}$, damit es nicht mit dem
  Einspannmoment $M_A$ verwechselt wird. Inhalte, die nur im Buch stehen (Arbeitssatz und Stabilität, Seileck,
  Kraftschraube, Cremona-Plan, Föppl-Symbol, Polplan), sind markiert und kommen höchstens später oder in Stufe 5.
  Korrigiert: Der Satz über drei Kräfte im Gleichgewicht gilt nur für nicht parallele Kräfte.
- 13.11.2026: Gestaltung von Technische Mechanik (Wunsch des Nutzers): Aufbau wie die anderen Fächer, zuerst das
  Thema Statik mit Unterthemen zum Ankreuzen und Mischen; „Freischneiden“ als eigene Übung (geführt: richtiges
  Freikörperbild unter mehreren wählen, falsche Bilder zeigen typische Fehler; frei: Kräfte als Pfeile im Bild setzen
  oder als Vektor eintippen); Aufgaben als Ketten aus Freischneiden, halb geführtem Aufstellen der Gleichungen und
  Rechnen Punkt für Punkt. Festgehalten in docs/MECHANIK.md, gebaut wird nach dem Plan zu M11.
- 13.11.2026: Weitere Übungsarten für Technische Mechanik (Vorschläge, vom Nutzer alle gewünscht): erst schätzen,
  dann rechnen; Momentenpunkt wählen; Fehler finden; Verläufe zuordnen; Spielwiese zum Verschieben; vom echten
  Ding zum Modell; kurze tägliche Übungen; Probeklausur, sobald eine Altklausur da ist. Dazu der Ritterschnitt als
  eigene Übung in Schritten (Schnitt legen, Teil wählen, Ritterpunkt wählen, rechnen) und als einzeln wählbares
  Unterthema bei den Fachwerken. Festgehalten in docs/MECHANIK.md für den Plan zu M11.
- 13.11.2026: M7 Schritt 10 (Wunsch des Nutzers: „Weiter mit M7, Schritt 10“; 9b entstand gleichzeitig in einer anderen Sitzung). Schritt 10 ist zweigeteilt wie die
  übrigen großen Schritte: 10a das Rechnen (Baustein „Gauß-Verfahren“, Id `gauss`, Code 35), 10b die Bilder (Geraden und
  Ebenen). Festlegungen: Die Engine rechnet wie in der Vorlesung (bei 0 oben mit der ersten Zeile darunter tauschen,
  sonst ganzzahliges Vielfaches, sonst über Kreuz); eine falsche Tabelle wird nur angeboten, wenn sie nicht gleichwertig
  ist (gleiche reduzierte Stufenform; ohne Lösung, wo diese die rechte Seite verwischt, nur genau dieselbe Tabelle).
  „Freie Variablen wählen“ kommt nur, wenn es drei wirklich falsche Antworten gibt (eine andere gültige Wahl wie $x = t$
  statt $z = t$ wird nie als falsch angeboten). Im freien Modus zeigt die Eingabe die Form der Lösung (Vektor, Auswahl oder
  Lösungsmenge); wer den Fall noch nicht kennt, findet ihn im geführten Modus. Die Notizen zu Matrizen, Determinanten und
  Gauß stehen jetzt in `.claude/rules/engine-matrizen.md` (die Vektor-Notizen wären sonst über 30 000 Zeichen gekommen).
- 13.11.2026: Funde der unabhängigen Prüfung zu M7 Schritt 10a behoben (keine falsche Mathematik in Karten und Texten):
  Bekam eine Zeile beim Rückwärts-Einsetzen keinen eigenen Schritt (zu wenige falsche Antworten), nannte die Lösung sie
  trotzdem als bekannt; jetzt rechnet die Lösung sie mit („Rechne von unten nach oben … aus“). Getauscht wird nie an
  einer Zeile $0 \dots 0 \mid c$ (dort wäre „keine Lösung“ schon richtig). Neuer Fehler „Weniger Stufen als Variablen als
  ‚keine Lösung‘ gedeutet“ für unterbestimmte Systeme ohne Nullzeile. Bewusst so gelassen: Bei Systemen ohne Lösung darf
  eine falsche Tabelle zeilengleichwertig zur richtigen sein (alle Tabellen mit Widerspruch und gleichen Zeilen links
  haben dieselbe reduzierte Stufenform); falsch ist sie trotzdem, weil sie nicht das Ergebnis der genannten Umformung
  ist. Neue Tests dafür.
- 13.11.2026: M7 Schritt 10b (Bilder zum Gauß-Verfahren, Wunsch des Nutzers: „Weiter mit M7, Schritt 10b“; 10a lag da
  noch als offener Pull Request, 10b baut darauf auf). Festlegungen: Die Bilder der Schritte erscheinen erst nach der
  Antwort (neues Feld `solvedDrawing`), weil die gedrehte Gerade die neue Tabelle und der Schnittpunkt die Lösung
  verraten würden; im freien Modus darum nur das Bild zum Ergebnis. Bei „Zeile wird zu $0 = c$“ sagt die Beschreibung nur
  „keine Gerade mehr“, nicht „keine Lösung“ (das fragt erst der nächste Schritt). Im Raum keine blassen alten Ebenen
  (zu voll), nur die Drehachse gestrichelt; die Bewegung zeigt „Abspielen“. Mit vier Unbekannten kein Bild. Ohne Lösung
  zeigt das Bild zum Ergebnis den Grund: parallele Geraden bzw. Ebenen oder (ohne parallele) die Schnittpunkte bzw.
  Schnittgeraden je zweier Zeilen blass.
- 13.11.2026: Funde der unabhängigen Prüfung zu M7 Schritt 10b behoben (Geometrie war richtig, Texte nicht immer):
  „Ohne … parallel zur …-Achse“ nennt bei mehreren gedrehten Ebenen nur noch Variablen, die in allen fehlen; der rote
  Fehler sagt „so kann die Umformung die Lösungen verändern“ (bei Systemen ohne Lösung bleibt die Lösungsmenge leer);
  die Beschreibung nennt nur Farben, die im Bild vorkommen (eine Zeile 0 = c ist grau: „grau ihre alte Lage“). Neue
  Tests prüfen diese Aussagen gegen die Zeilen und dass eine Lösungsgerade im Raum eingezeichnet ist.
- 13.11.2026: M7 Schritt 11 dreigeteilt: 11a Baustein „Cramersche Regel“ (Id `cramer`, Code 36), 11b Baustein
  „Gleichungssysteme mit Parameter“ mit Rang, 11c die Bilder (Schieberegler, Cramer als Flächen). Cramer ist ein eigener
  Baustein, damit er sich allein üben lässt; der Parameter kommt dort schon ab Stufe 4 vor (wann anwendbar, Unbekannte mit
  vorgegebenem Wert), weil die Klausur Cramer meist so fragt. Unbekannte heißen bei Cramer immer $x, y, z$ (nicht
  $x_1, x_2$), weil der freie Modus $x_1 = \dots$ als erste von zwei Lösungen liest; Matrizen heißen $A_x, A_y, A_z$.
  Die Frage „genau eine Lösung mit $z = c$“ ist bewusst so gestellt: Bei dem Wert, der wegfällt, hat das System
  unendlich viele Lösungen, unter denen auch eine mit $z = c$ sein kann.
- 14.11.2026: M7 Schritt 11b, Baustein „Gleichungssysteme mit Parameter“ (Id `lgsparam`, Code 37). Beide Wege der
  Vorlesung kommen vor: Gauß mit Parameter (Stufe 1 bis 3, 5) und Determinante zuerst (Stufe 3 und 4). Beim Gauß-Weg
  stehen in den Stufen-Spalten feste Zahlen und $a$ nur in der letzten Spalte und rechts, damit beim Nullen erzeugen nie
  durch einen Ausdruck mit $a$ geteilt werden muss (das wäre selbst schon der typische Fehler); steht $a$ woanders, rechnet
  die Aufgabe zuerst die Determinante. Jede Aufgabe stellt eine Frage mit Zahlen als Antwort (für welche $a$ keine bzw.
  unendlich viele Lösungen, $a$ und $b$, $a$ für einen vorgegebenen Wert, Lösungsmenge), damit der freie Modus sie prüfen
  kann; „für welche $a$ genau eine Lösung“ ist ein Schritt im geführten Weg. Der Rang wird mit seiner Folgerung gefragt
  („$\operatorname{rg}(A) = 2$, $\operatorname{rg}(A \mid \vec b) = 2$: unendlich viele Lösungen“), damit auch „gleiche
  Ränge heißen genau eine Lösung“ als Fehler vorkommt. Falsche Stufenformen ohne Lösung zählen wie beim Gauß-Verfahren
  (13.11.2026) nur, wenn sie nicht genau die richtige Tabelle sind.
- 14.11.2026: Gleichungssysteme mit Parameter nachgeschärft (Hinweis des Nutzers: oben links fast immer eine 1). Statt
  rückwärts aus einer Stufenform mit 1 oben links wird vorwärts gebaut: zufällige Zeilen, dann legen zwei Zahlen der Zeile mit
  $a$ Sonderwerte und Fälle fest. Umformungen auch über Kreuz, auch mit einem Ausdruck in $a$ als Faktor der Stufenzeile (die
  umgeformte Zeile wird nur mit einer festen Zahl malgenommen, das bleibt eine erlaubte Umformung). Steht die Zeile mit $a$
  vorne oben, ist der erste Schritt, sie nach unten zu tauschen. Bei nur einem Sonderwert fragt die Aufgabe „Was gilt dort?“,
  weil „Für welche $a$ keine Lösung?“ die Antwort verriet. Dieselben Zahlen-Regeln im Baustein „Gauß-Verfahren“; Tests messen
  den Anteil der Einsen (höchstens 30 bis 35 %) und der Umformungen über Kreuz (mindestens 30 %).
- 14.11.2026: M7 Schritt 10c, Baustein „Einsetzen, Gleichsetzen, Addieren“ (Id `einsetzen`, Code 38, Gruppe
  „Gleichungssysteme“ vor der Cramerschen Regel). Ergebnis wie in der Schule als $x = \dots,\; y = \dots$ (nicht als
  Vektor); „keine Lösung“ und die Lösungsmenge wie beim Gauß-Verfahren. Der Schritt „Was bleibt?“ ($0 = 5$ bzw. $0 = 0$
  deuten) hat drei Antworten (die drei Fälle mit Begründung); eine vierte wäre nur eine richtige Antwort mit schiefer
  Begründung. Wo die Rechenfehler dieselben sind wie beim Gauß-Verfahren (Vorzeichen beim Rüberbringen, nicht geteilt,
  falsch herum geteilt, Lösungsmenge), nutzt der Baustein deren Fehler und Texte, statt sie doppelt anzulegen; beim Ordnen
  eigene Fehler, weil die Texte des Gauß-Verfahrens vom Strich der Tabelle sprechen (Fund der unabhängigen Prüfung).
- 14.11.2026: M7 Schritt 11c (Wunsch des Nutzers: „Weiter mit M7, Schritt 11c“). Der Schieberegler steht nur beim
  Ergebnis (vorher verriete er die Sonderwerte) und bei allen Aufgaben mit Parameter $a$, auch bei „Einsetzen,
  Gleichsetzen, Addieren“ und Cramer mit Parameter, damit das Bild überall gleich funktioniert. Die Engine rechnet je
  Stelle ein fertiges Bild (bis etwa 50 Stellen), die Oberfläche wählt nur aus: so bleibt alles in der Engine und
  testbar. Die Mitte des Bildes bleibt fest (beim Startwert), sonst spränge das Bild beim Schieben; der Schnittpunkt
  darf dafür aus dem Bild laufen (genau das zeigt, dass es beim Sonderwert keinen gibt). Mit zweitem Parameter $b$ steht
  $b$ beim gefundenen Wert fest (ein zweiter Regler wäre am Handy zu viel). Cramer als Flächen nur bei $2 \times 2$ ohne
  Parameter und nur bis 22 Einheiten Breite und Höhe (sonst wird das Parallelogramm von $A$ winzig); das trifft etwa
  zwei Drittel der Aufgaben. Gleiche Geraden tragen ihre Namen jetzt an verschiedenen Enden (vorher verdeckte „II“ das
  „I“).
- 14.11.2026: Funde der unabhängigen Prüfung zu M7 Schritt 11c behoben (die Mathematik der Bilder war richtig, Texte nicht
  immer): Wird beim Schieben eine Gleichung zu $0 = 0$, zählt die Beschreibung sie nicht mehr mit („Übrig ist nur
  Gerade I“ statt „Beide Gleichungen …“); liegen Schnittgeraden außerhalb des Bildes, sagt sie es; auf der Lernkarte
  „Cramersche Regel“ hieß es, Strecken und Scheren hielten die Fläche gleich (nur das Scheren tut es).
- 14.11.2026: M7 Schritt 12 in drei Teile geteilt (12a Inverse, 12b Matrizengleichungen, 12c Bilder), weil jeder Teil
  für sich ausprobierbar ist. 12a als eigener Baustein „Inverse Matrix“ in einer neuen Gruppe „Inverse und
  Matrizengleichungen“, in die 12b dazukommt. Gauß-Jordan nur mit ganzen Zahlen (über Kreuz malnehmen, erst am Ende durch
  die Diagonale teilen), wie beim Gauß-Verfahren: So bleiben die Tabellen am Handy lesbar, und Brüche erscheinen erst im
  Ergebnis. Die Starttabelle $(A \mid E)$ wird nur bis Stufe 3 gefragt. Bei den Regeln sind nur die Matrizen gegeben, die
  die richtige Umformung braucht ($A^{-1}$ oder $A$); so lohnt sich nur der Weg über die Regeln. Die Matrizen dort haben
  $\det = \pm 1$, damit keine Brüche die Regeln verdecken. Transponieren ist bei den Regeln kein eigener Schritt (bei
  quadratischen Matrizen gibt es dafür zu wenige verschiedene falsche Antworten); „Transponieren vergessen“ steckt im
  Produkt bzw. in der Zahl davor. Im freien Modus ist „nicht invertierbar“ wie „keine Lösung“ beim Gauß-Verfahren eine
  Auswahl. Bild nur bei $2 \times 2$ und nur, wenn es lesbar bleibt (bis 9 Einheiten, Pfeile der Inversen nicht zu kurz).
- 14.11.2026: Durchsicht der ganzen App. Der Nutzer übernimmt die Vorschläge für Chemie ganz: vor Teil 1 noch
  S12 (Ratefallen: die richtige Antwort ist zu oft die längste, ein Test misst das künftig). S13 (Fortschritt als
  Datei sichern) hat er am selben Tag wieder gestrichen: Wichtigste Grundlage sind Funktion und Übersicht der App,
  die Qualität der Aufgaben und der Lerneffekt; Zusätze wie Sichern, Konto oder Teilen kommen ganz am Schluss (Regel
  „Vorrang“ in CLAUDE.md, Zeile „Später“ in der ROADMAP). Für Mathe ist ihm „der wichtigste Punkt ein adäquater
  Klausurmodus“: neuer Meilenstein
  M13 direkt nach M7, mit Klausur-Überblick, Klausuraufgaben im Format der Klausur (auf Papier lösen, Rechenweg
  vergleichen, Punkte vergeben), Probeklausur (90 Minuten, 100 Punkte) und den Klausur-Bausteinen, die noch fehlen
  (gebrochen-rationale Funktionen, Graph ablesen, Umkehrfunktion, Tangenten, Kurvendiskussion, L'Hospital,
  nachgeschärftes Ableiten). Nichts wird aus den Themen genommen, auch nicht Stoff, der nie in der Klausur kommt;
  eine Schnellwahl „Nur Klausurstoff“ bei den Bausteinen gibt es deshalb nicht, Klausurstoff zeigt der Klausurmodus.
- 14.11.2026: Chemie S12 (Ratefallen). Der Test misst neben der Obergrenze aus dem Plan (Zufall plus 10 Prozentpunkte)
  auch eine Untergrenze (Zufall minus 15 Prozentpunkte): Beim ersten Angleichen war die richtige Antwort in mehreren
  Themen fast nie mehr die längste und fast nie die kürzeste (2 bis 6 %); dann streicht man beide und rät aus der Mitte.
  Die Untergrenze gilt nur für Fragen; bei Rechnungen kommen die Texte aus wenigen festen Bausteinen (bei Trends immer
  dieselben drei Sätze), dort gilt nur die Obergrenze. Wo die richtige Antwort beim Kürzen Einzelheiten verlor, stehen
  sie weiter in der Erklärung. Inhaltliche Prüfung aller geänderten Antworten durch eine unabhängige Prüfung; sie fand
  elf missglückte Formulierungen (behoben) und ein älteres Muster: Bei 17 Fragen begannen alle falschen Antworten mit
  „Weil“, nur die richtige nicht. Jetzt beginnt auch die richtige mit „Weil“, und ein Test prüft solche Formmerkmale
  („Weil“, Punkt am Ende, großer oder kleiner Anfang).
- 14.11.2026: M7 Schritt 12b (Matrizengleichungen). Eigener Baustein in der Gruppe „Inverse und Matrizengleichungen“.
  Die Aufgaben werden rückwärts gebaut: erst die Klammer $M$ (kleine Determinante) und ein ganzzahliges $X$, daraus die
  rechte Seite und die gegebenen Matrizen; so geht jede Aufgabe ohne Taschenrechner auf, auch wenn $M^{-1}$ Brüche hat.
  Mit Parameter hat $A$ ganzzahlige Eigenwerte (Dreiecksmatrix oder $UDU^{-1}$ mit $\det U = \pm 1$), damit
  $\det(A - aE)$ ganze Nullstellen hat; das Wort „Eigenwert“ kommt in der App nicht vor. Bei $(X^{-1}A)^{-1}$ wird mit $A$
  malgenommen, es braucht keine Inverse (sonst wären es zwei Inversen in einer Aufgabe); $X$ ist dort invertierbar,
  sonst wäre die Gleichung gar nicht erklärt. Bei $AXA^{-1}$ hat $A$ die Determinante $\pm 1$. Die Form (welche Glieder
  wo) wird vor den Versuchen festgelegt, damit die leichter zu bauenden Formen nicht überwiegen; ein Test prüft, dass keine
  Form verworfen wird. Das Ordnen ist nur dann ein eigener Schritt, wenn es drei verschiedene Vorzeichenfehler gibt
  (Glieder mit $X$ und gegebene Matrizen wechseln die Seite); sonst steckt der Vorzeichenfehler als falsche Antwort im
  Ausklammern bzw. Auflösen. Ein Bild kommt erst mit 12c.
- 14.11.2026: M7 Schritt 12c (Bilder zu Inverse und Matrizengleichungen). Gauß-Jordan erscheint erst nach der letzten
  Antwort des Verfahrens (vorher verriete es die Tabellen) und geht neben „Abspielen“ auch Bild für Bild mit „←“ und „→“,
  weil jedes Bild eine eigene Umformung ist. Das Gitterbild der Matrizengleichungen zeigt die Probe nur, wenn sie in den
  Ausschnitt passt und kein Pfeil auf einem anderen liegt (sonst verwirrt es mehr, als es hilft); bei $\det X = 0$ kein Bild.
- 14.11.2026: M7 Schritt 13 (Abschluss). Das Mischen über alle drei Tätigkeiten kommt nicht als Zwischenlösung, sondern
  mit „Mathe mischen“ (M6 Schritt 8) für ganz Mathe auf einmal; innerhalb jeder Tätigkeit lassen sich die Bausteine schon
  mischen. Am Handy: Formeln, die allein in einer Zeile eines Textes stehen (Tabellen in Fragen), werden kleiner statt
  die Seite zu verbreitern; die Gleichung oben und Antworten dürfen bis 60 % schrumpfen (vorher 70 %); Bilder sind
  höchstens ein Drittel der Bildschirmhöhe und 260 px hoch, damit die Antworten meist ohne Scrollen zu sehen sind (mit
  Bild und Sarrus-Schema in einer Frage geht das nicht immer). Stufe 1 der Vektoren heißt nicht mehr „in der Ebene“,
  weil Kreuz- und Spatprodukt dort im Raum rechnen.
- 14.11.2026: Plan für M13 (Klausurmodus Mathe) geschrieben, [PLAN-M13.md](PLAN-M13.md), mit Entwurf zum Anfassen als
  private Seite (nicht im Repo). Vorschläge, die auf das OK des Nutzers warten: Klausuraufgaben auf Papier rechnen, dann den
  Rechenweg der Engine Schritt für Schritt vergleichen und selbst abhaken (eingetippte Werte prüft die App, passt ein Wert
  zu einem typischen Fehler, sagt sie welcher); „Ich komme nicht weiter“ öffnet den Teil geführt und zählt beim Üben
  höchstens halb. Klausur-Karte nur auf der Mathe-Seite (wie für Chemie am 13.11.2026 gewünscht). Zuerst der Klausurmodus
  mit den fertigen Bausteinen der linearen Algebra und eine Probeklausur „Nur lineare Algebra“, dann die fehlenden
  Analysis-Bausteine als drei neue Tätigkeiten („Grenzwerte“, „Funktionen“, „Funktion untersuchen“) und „Ableiten“
  nachgeschärft; M6 Schritt 7 („Ableiten“ mit Bausteinen) kommt deshalb in M13, damit „Ableiten“ nur einmal umgebaut
  wird. Die Klausur hat 13 Bausteine (elf jedes Jahr), nicht elf, wie AUFGABENARTEN.md bisher schrieb.
- 14.11.2026: Plan M13 freigegeben. Antworten des Nutzers: Entwurf passt; Punkte „wie in Chemie“ statt selbst abhaken:
  Jeder Teil einer Klausuraufgabe fragt seinen Rechenweg als Fragen ab (auswählen oder eintippen, Schritte, die man in der
  Klausur selbst schreibt, erst nach „Auf Papier gelöst, Antworten zeigen“), bis zur Abgabe ohne Rückmeldung, Bewertung und
  Folgefehler mit `grade.ts` wie bei Chemie. „Ich komme nicht weiter“ und das Abhaken entfallen. Teil-Probeklausuren „Nur
  lineare Algebra“ und „Nur Analysis“ kommen. Bestanden vermutlich ab 40 von 100 Punkten (wie bei Chemie); die Auswertung
  nennt das als Schätzung.
- 14.11.2026: M13 Schritt 1a (Klausurmodus Mathe, erste Klausuraufgaben). Die Klausuraufgaben haben die Nummern der
  Bausteine im Klausur-Überblick (Inverse 8, Determinante mit Parameter 13), damit Überblick, Übung und später die
  Probeklausur dieselbe Nummer nennen. Die Determinante mit Parameter steht immer mit Kontrollwert da (wie in der Klausur);
  darum fragt Teil a nur den Rechenweg (Vorgehen, Entwickeln, Sarrus), und b) und c) rechnen mit dem Kontrollwert. In c)
  rechnen die Regeln ($\det(\lambda A)$, $\det A^{\mathsf T}$, $\det A^{-1}$, $\det(A^k)$) mit der eigenen Determinante
  weiter (Folgefehler zählen nicht doppelt). Neu ist $5 \times 5$ mit Parameter (zweimal entwickeln), in der Klausuraufgabe
  und in Stufe 5 der Determinanten (ein Drittel der Aufgaben mit Parameter). Bei der Inversen zeigen die Fragen die Tabelle
  davor nicht, weil sie die vorige Antwort verriete; alle Tabellen sind „Auf Papier gelöst“-Fragen. Wie bei Chemie gibt
  die richtige Inverse die vollen Punkte des Teils. Eintippen gibt es dort, wo die Antwort in Kästchen passt (Zahl,
  Lösungen, Vektor, Matrix), wie im freien Modus der Vektoren; richtig gerechnet, aber nicht fertig ausgerechnet gibt die
  halben Punkte. Die Mathe-Tastatur lädt erst beim ersten Eintippen. Die Klausur-Karte von Mathe zeigt „Probeklausur kommt
  bald“, bis Schritt 2 sie bringt; Wiederholen ist dort „nichts fällig“, die Wiederholung der Klausurteile kommt mit
  Schritt 2. „Bausteine üben“ kreuzt in der Tätigkeit genau die passenden Bausteine an und stellt Stufe 4 ein.
- 15.11.2026: M13 Schritt 2 (Probeklausur „Nur lineare Algebra“). Sechs Aufgaben in der Reihenfolge der Klausur (Inverse,
  Vektoren, Gleichungssystem, Geraden und Ebenen, Matrizen, Determinante), in der Probeklausur Aufgabe 1 bis 6 genannt,
  45 Minuten und genau 50 Punkte: Die App zieht je Baustein Aufgaben, bis eine Wahl genau 50 ergibt (jede Aufgabe bleibt in
  der Punktespanne ihres Bausteins). Was in den letzten drei Probeklausuren vorkam (grobe Form je Aufgabe), wird gemieden.
  Hilfsmittel nur die Formelsammlung (Formeln der Lernkarten zu Vektoren, Geraden und Ebenen, Matrizen), kein
  Periodensystem. Die Auswertung rechnet auf die ganze Klausur hoch („etwa 64 von 100 Punkten“) und nennt bestanden ab 40,
  für eine 1,0 etwa 90; eine Note zeigt sie nicht. „Das solltest du üben“ nennt die drei Bausteine mit den meisten
  verlorenen Punkten mit „Klausuraufgabe üben“ und „Bausteine üben“. Wiederholung: Statt einzelner Teile kommt die ganze
  Klausuraufgabe wieder, mit neuen Zahlen, weil die Teile auf denselben Daten aufbauen; sie kommt, wenn sie (geübt oder in
  der Probeklausur) unter 80 % der Punkte hatte (wie „sicher“ im Überblick), und zwar am nächsten Tag statt nach drei
  anderen Aufgaben, danach wie die Wissensfragen nach 1, 3, 7 und 21 Tagen. Die Ergebnisse der Probeklausur zählen im
  Klausur-Überblick bei „wie sicher“ mit (dafür speichert der Verlauf je Aufgabe Baustein und höchste Punkte). Nebenbei
  behoben: Die Klausuraufgabe „Geraden und Ebenen“ ließ sich für etwa jede tausendste Nummer nicht bauen (zwei Schnittpunkte
  in a und b passen nie zusammen), und lange Antworten (Matrizen) gingen in der Probeklausur beim Neuladen verloren.
- 15.11.2026: M13 Schritt 3 in drei Teile geteilt (3a Tätigkeit „Grenzwerte“, 3b Graphen und Bild „Hineinzoomen“, 3c
  Klausuraufgabe), weil er für eine Sitzung zu groß ist; der Plan erlaubt das. 3a: Die Werte im Rechenweg kommen aus der
  Taylor-Reihe um die Stelle (exakt, auch mit π), nicht aus Einsetzen in die Ableitungen; so bleibt jeder Wert genau, auch
  nach dreimaligem Ableiten. Der Baustein „Einsetzen und Kürzen“ hat die Id `kuerzen`, weil `einsetzen` schon bei den
  Gleichungssystemen vergeben ist. „Produkte und Differenzen“ heißt „Produkte, Differenzen, Potenzen“, weil $1^\infty$ (Stufe
  5) dazugehört. Grenzwerte für $x \to \infty$ gibt es nur mit L’Hospital und bei $0 \cdot \infty$; Folgen $n \to \infty$
  bleiben in M9. Die Abwechslung zählt das Vorzeichen mit ($x^2 - 4$ und $x^2 + 4$ sind verschiedene Aufgaben), wie die
  Zahl der negativen Einträge bei den Vektoren. Ein uneigentlicher Grenzwert (beide Seiten $+\infty$) heißt „Er ist
  $+\infty$ (uneigentlicher Grenzwert)“; „existiert nicht“ nur bei verschiedenen Seiten.
- 15.11.2026: M13 Schritt 3b. Das Bild „Hineinzoomen“ zeigt den Grenzwert als Verhältnis der Höhen von Zähler und Nenner
  nahe der Stelle (zwei Striche), nicht nur als Verhältnis der Steigungen: So passt es auch, wenn zweimal oder dreimal
  L’Hospital nötig ist (dann schmiegen sich beide Kurven an die Achse, und beim Zoomen wächst die Höhe des Ausschnitts
  mit, damit ihre Form sichtbar bleibt). Bei einmal L’Hospital kommen die Tangenten mit $f'(a)$ und $g'(a)$ dazu. Das Bild
  steht beim Ergebnis (vorher verriete es, dass $\frac{0}{0}$ dasteht). Bei Grenzwerten für $x \to \infty$, Produkten und
  $1^\infty$ gibt es noch kein Bild; „Herauszoomen“ kommt mit den gebrochen-rationalen Funktionen (Schritt 6b).
- 15.11.2026: Mathe-Unterlagen erneut ganz geprüft (82 Dateien, 961 Seiten; docs/AUFGABENARTEN.md, Abschnitt „Prüfung vom
  15.11.2026“). Klausur-Überblick der App auf die Zählung aller 16 Altklausuren gebracht (Häufigkeit und Punktespannen je
  Baustein in `src/ui/catalog.ts`). Der Taschenrechner war in den Klausuren mal verboten, seit 2020 meist erlaubt; der
  Nutzer weiß nicht, wie es bei ihm ist. Die App bleibt ohne Taschenrechner mit exakten Ergebnissen (bereitet auf beide
  Fälle vor); der Überblick sagt das. Ausrichtung weiter an den Altklausuren, ergänzt um die Übungen und die Mitschrift des
  laufenden Semesters, weil offen ist, wer die Klausur stellt.
- 15.11.2026: Paralleles Arbeiten in vier Spuren bis zu den Klausuren (alle vier zwischen 25.01. und 12.02.2027),
  automatisch alle zwei Stunden durch geplante Aufgaben, Anhalten nur bei echten Entscheidungen (docs/SPUREN.md).
  Kontingent spielt laut Nutzer keine Rolle, die Zeit schon. M12, M6b, Rest von M6 und M9 nach den Klausuren.
  Die Automatik übernimmt jetzt auch Entwürfe (vorher blieben #156 und #157 liegen).
- 15.11.2026: M13 Schritt 3c (Spur A), Klausuraufgabe „Grenzwert mit L’Hospital“. Arten wie in den Altklausuren: meist
  $\frac{0}{0}$ bei $x \to 0$ mit zwei- oder dreimal L’Hospital (gut die Hälfte), dazu eine Stelle ungleich 0, $\infty - \infty$
  und $0 \cdot \infty$; in etwa jeder vierten Aufgabe zwei Grenzwerte (a) einmal L’Hospital, b) bis 4 Punkte). Nie
  Potenzformen ($1^\infty$ kam in keiner echten Klausur), keine Pole, kein reines $\frac{\infty}{\infty}$ für $x \to \infty$.
  Je Schritt 1 Punkt (Art bestimmen, umformen, jedes Ableiten, Grenzwert): einmal L’Hospital 3, zweimal 4, dreimal sowie
  $\infty - \infty$ 5 Punkte, zwei Grenzwerte 6 oder 7. Das erneute Einsetzen nach einem Ableiten ist keine eigene Frage, weil
  alle Fragen gleichzeitig dastehen und die Frage zum nächsten Ableiten die Antwort verriete; diese Frage nennt die Form
  („Es steht wieder $\frac{0}{0}$ da“), ihr Lösungsweg beginnt mit der Begründung. Der Grenzwert ist das Ergebnis des
  Teils (richtig gibt den ganzen Teil, wie bei den anderen Klausuraufgaben) und lässt sich mit der Tastatur der Grenzwerte
  eintippen, auch mit $\pi$; Ableitungen und Umformungen nur zum Auswählen nach „Auf Papier gelöst“. Keine Folgefehler
  zwischen den Schritten: Nach einer falschen Ableitung steht meist kein $\frac{0}{0}$ mehr da, Weiterrechnen damit ließe
  sich nicht sinnvoll abfragen. Das Bild „Hineinzoomen“ bleibt bei der Tätigkeit; das Klausurblatt sieht aus wie auf Papier.
  Nebenbei behoben: „L’Hospital gleich aufs Produkt“ zeigte $f' \cdot g'$ ohne Klammern ($-2x - 1 \cdot -e^{-x}$), und im
  freien Modus galten $\frac{-4}{6}$, $\frac{8}{2\pi}$ und $\frac{16}{3} \cdot 1$ als fertig (jetzt halbe Punkte bzw. „noch nicht
  fertig“); „$\frac{0}{0} = 1$, der Grenzwert ist 1“ fällt weg, wenn der Grenzwert wirklich 1 ist (unabhängige Prüfung).
- 15.11.2026: Spur B, Plan für M10 (Physik 1) mit Entwurf geschrieben (docs/PLAN-M10.md), wartet auf Freigabe; bis dahin
  macht Spur B mit Chemie weiter (N2b). Vorschläge im Plan: zehn Tätigkeiten nach den Teilen der Vorlesung, drei Stufen
  wie in Chemie (Physik und Chemie sind ein Modul), Rechenweg der Vorlesung als Schritte des geführten Modus, Ergebnis
  als Zahl mit Einheit (jede passende Einheit zählt, Toleranz wie Chemie), Rechnen mit Kommazahlen wie mit Taschenrechner,
  Klausurmodus wie M13 mit geschätzten Punkten, bis eine Altklausur da ist. Der Entwurf ist diesmal eine Zeichenfläche
  mit 13 Handy-Bildschirmen (Artifact-Art „Design“) statt einer einzelnen Seite; Formeln darin sind nachgebaut, die App
  setzt sie weiter mit KaTeX. Das Freikörperbild zum Antippen soll auch der Technischen Mechanik (Spur C) dienen: Wer es
  zuerst baut, legt es allgemein unter `src/ui/draw/` an.
- 15.11.2026: Plan M11 (Spur C, docs/PLAN-M11.md, wartet auf Freigabe). Entschieden, solange der Nutzer nichts anderes
  sagt: acht Tätigkeiten im Gebiet Statik (Kräfte und Momente, Freischneiden, Lagerkräfte, Fachwerke, Schwerpunkte,
  Schnittgrößen, Reibung, Räumliche Statik); die gewünschten Unterthemen sind Tätigkeiten oder Bausteine (Momente,
  Bestimmtheit, mehrteilige Tragwerke, Nullstäbe, Knotenpunktverfahren, Ritterschnitt). Tätigkeiten und Fehlerregeln mit
  der Vorsilbe `tm-`, Bausteine mit eigenen Ids nur aus Kleinbuchstaben (Aufgabennummern wie `streckenlast.2-4711`
  erlauben keinen Bindestrich); Fest- und Loslager sind kein Baustein, sondern immer dabei. Reihenfolge nach dem Gewicht in der
  Klausur: Lagerkräfte zuerst, „Kräfte und Momente“ erst in Schritt 9, weil der Baustein „Kräfte“ bei den Vektoren das
  Nötigste schon übt. Klausur-Überblick mit neun Bausteinen nach den Übungsblättern (Blatt statt Häufigkeit, Punkte
  geschätzt). Taschenrechner angenommen, weil die Blätter mit gerundeten Zahlen rechnen: Stufen 1 bis 3 mit Zahlen, die ohne
  Taschenrechner aufgehen, Stufen 4 und 5 und die Klausuraufgaben auch mit echten Zahlen und 1 % Toleranz (anders als
  Mathe, wo alles exakt bleibt). Der Entwurf ist eine private Seite (Link im Plan), nicht im Repo.
- 15.11.2026: Plan für M5 (Werkstoffkunde, Spur D) geschrieben, [PLAN-M5.md](PLAN-M5.md), mit eigener Regeldatei
  [REGELN-WERKSTOFFKUNDE.md](REGELN-WERKSTOFFKUNDE.md) und einem Entwurf zum Anfassen als private Seite (nicht im Repo;
  diesmal ein Design-Canvas mit acht Bildschirmen, davon sieben bedienbar). Vorschläge, die auf das OK des Nutzers warten:
  Aufbau wie Chemie mit sieben Gebieten (Kapitel 1 und 2 Teil 1 sowie 4 und 5 je zusammen, Stahl und „Weitere
  Werkstoffe“ für die kommenden Kapitel) und 15 Themen in drei Stufen; Zustandsdiagramme früh (Schritte 2 und 3), weil
  Kapitel 8 darauf aufbaut und ihre Engine das größte neue Stück ist; neue allgemeine Fragearten „Im Bild antippen“,
  „Beschriften“ und „Skizzieren, dann vergleichen“; Klausurmodus mit geschätztem Bauplan (es liegen keine Altklausuren
  vor; elf Klausuraufgaben für Kapitel 1 bis 7, zuerst die Probeklausur „Kapitel 1 bis 7“ mit 45 Minuten und 50 Punkten,
  die ganze mit 90 Minuten und 100 Punkten erst mit Kapitel 8 bis 14); neue Kapitel, die ins Muster passen, ohne eigene
  Freigabe. Die Prüfung aus drei Blickwinkeln erst am Ende von M5, nach Kapitel 1 bis 7 nur eine unabhängige Prüfung.
  Bis zur Antwort des Nutzers: Taschenrechner erlaubt, keine Formelsammlung, bestanden ab 40 von 100 Punkten (Schätzung
  wie bei Chemie und Mathe). Die automatischen Sitzungen haben die Skripte nicht; sie schreiben nur aus
  WERKSTOFFKUNDE.md und den Regeln, der Wortvergleich mit den Skripten läuft gesammelt (oder je Schritt, falls der
  Nutzer sie im Projekt ablegt).
- 15.11.2026: Prüfung bei GitHub schneller und robuster, weil mit vier Spuren alle auf sie warten: Die Browser-Tests laufen
  in zwei Hälften gleichzeitig mit den übrigen Prüfungen (etwa 10 statt 27 Minuten), und ein gescheiterter Browser-Test
  bekommt bei GitHub einen zweiten Versuch. Zwei seltene Fehler behoben, die Pull Requests und `main` rot färbten: Der
  Katalog-Test gab bei Gleichungen ohne Lösung eine Zahl statt „Keine Lösung“ ein (etwa jede 300. Nummer in Umstellen
  Stufe 1; die Engine rechnet richtig), und das Tippen in Browser-Tests setzt den Fokus jetzt notfalls erneut.
- 15.11.2026: Plan M10 freigegeben (Nutzer: „Aussehen passt“; Probeklausur 90 Minuten, 100 Punkte, bestanden ab 40, mit
  Taschenrechner „passt“; Eingangstest „in drei Wochen“, Inhalt offen). Die Antwort „Nein“ zur Reihenfolge ist nicht
  eindeutig, weil die Frage zwei Möglichkeiten in einem Satz nannte; Rückfrage im Plan. Sie betrifft erst Schritt 3, darum
  beginnt Spur B jetzt mit Schritt 1a statt mit Chemie N2b. Kommen die Kräfte früher, dann als Schritt 3 direkt nach den
  Bewegungen, weil Kraftaufgaben auf den Bewegungsgleichungen aufbauen.
- 15.11.2026: Rückfrage zur Reihenfolge in M10 beantwortet (Nutzer: Kräfte früher, „Ja“). Neue Reihenfolge: Einheiten
  und Messwerte, Bewegungen, Kräfte, Diagramme, Würfe, Klausurmodus (mit Klausuraufgabe „Kräfte“), Drehbewegungen mit der
  Teil-Probeklausur „Kinematik und Kräfte“, Impuls, dann die Kapitel ohne Folien. Kreisbewegung bei den Kräften zuerst
  nur mit Bahngeschwindigkeit und Radius, mit Winkelgeschwindigkeit erst ab den Drehbewegungen.
- 15.11.2026: Plan M11 freigegeben (Nutzer: „Freigabe“, alle Themen gleich wichtig). In der Mechanik-Klausur sind
  Taschenrechner und eigene Formelsammlung erlaubt: Klausuraufgaben und die Stufen 4 und 5 rechnen mit echten Zahlen (1 %
  Toleranz), die Formelsammlung bildet die App mit den Lernkarten nach. Eine vorläufige Übungsklausur kommt schon vor einer
  Altklausur (Punkte geschätzt und gekennzeichnet), spätestens in Schritt 11.
- 15.11.2026: M11 Schritt 1a (Lagerkräfte). Aufgaben werden erst als Form gezogen (Lager, Lage und Richtung der Lasten),
  dann die Beträge, bis die Zahlen ohne Taschenrechner aufgehen: Vorher kamen Formen mit bequemen Zahlen (Lagerabstand
  4 m) viel öfter dran, und die Abwechslung je Stufe reichte nicht. Stufe 1 fragt auch nach der senkrechten
  Festlagerkraft (Momente um das Loslager), damit schon dort der Momentenpunkt zählt. Das Freikörperbild zeigt nur die
  Namen der Lagerkräfte, die Werte stehen im Ergebnis darüber. Dateien abweichend vom Plan: `mech/lagerTasks.ts` statt
  `mech/tasks/`, Lernkarten in `explain/mechCards.ts`, Fehlerkatalog unter `tm-lager` (je Tätigkeit wie bei den
  anderen Fächern). Notizen in `.claude/rules/mechanik.md`.
- 15.11.2026: M10 Schritt 1a in drei Teile geteilt (Plan: „Größere Schritte werden bei Bedarf weiter geteilt“): 1a-1
  Fach, Einheiten-Engine, „Einheiten umrechnen“ und „Vorsätze“ geführt; 1a-2 „Einheiten prüfen“ und „Temperatur“; 1a-3 Zahl
  und Einheit eintippen. Bis 1a-3 ist „Frei“ auf der Seite der Tätigkeit gesperrt („kommt bald“).
- 15.11.2026: M10 Schritt 1a-1. Die Engine für Wissensfragen und Rechnungen (bisher Chemie) ist jetzt allgemein in
  `engine/quiz/topicEngine.ts` und `engine/quiz/calc.ts`; Physik nimmt drei von vier neuen Aufgaben als Rechnung
  (`PHYS_CALC_SHARE`), Chemie bleibt bei 35 %. Chemie-Nummern ergeben weiter dieselben Aufgaben. Einheiten rechnet die
  Engine exakt (Bruch mal π hoch k), damit Umrechnungen mit Umdrehungen ohne Rundung geprüft werden. Die Seite des Fachs
  ordnet die Tätigkeiten nach den Teilen der Vorlesung (`byArea`), kommende stehen blass mit „kommt noch“ da wie im
  Entwurf. Abwechslung: Die Form einer Umrechnung ist Umrechnung × Situation × Lücke × Reihenfolge der Faktoren; mehr
  Formen als etwa 100 je Stufe gibt das Thema nicht her, darum gilt für die Bausteine der Einheiten mindestens 65 Formen
  unter 200 Aufgaben und keine über 5 % (gemessen 73 bis 104 Formen, höchstens 4,5 %) statt 100 und 3 % aus PLAN-M2b.
  Eine falsche Antwort mit anderem Vorsatz hat immer dieselbe Zahl (also eine andere Größe), nie dieselbe Größe anders
  geschrieben. Erklärungen von Denkfehlern verraten nie die Antwort einer Frage, in der sie vorkommen (Fund der Prüfung).
- 15.11.2026: M13 Schritt 4a geteilt (wie Schritt 3): 4a-1 Bausteine, Gruppen und Stufen nach Verschachtelung, dazu die
  bessere Regelwahl (der Befund der Durchsicht vom 14.11.2026, Summen- und Quotientenregel bei $(\ln x)^2$); 4a-2 Fallen
  und bessere falsche Antworten in den Rechenschritten. Entscheidungen in 4a-1:
  - **Bausteine** wie im Plan M6, die Gruppe „Schreibweise“ (andere Variable wie $t$, Buchstaben als feste Größen) kommt
    später (sie steht nicht in der Liste von M13 und braucht Eingabe und Tastatur für $t$, $\omega$, $\varphi$).
    Areafunktionen gehören zu den Hyperbelfunktionen, „Umkehrfunktionen“ sind arcsin, arccos, arctan (Id `arkus`; `umkehr`
    bleibt frei für die Tätigkeit „Funktionen“). Ids wie beim Umstellen, wo es derselbe Stoff ist.
  - **Zwei Gruppen:** Eine Aufgabe braucht aus beiden Gruppen nur angekreuzte Bausteine. „nur“ wirkt in der eigenen Gruppe
    („nur Kettenregel“ lässt die Funktionen, wie sie sind), sonst bliebe nach jedem „nur“ nichts übrig.
  - **Stufen** zählen die Tiefe: wie viele der Regeln Produkt, Quotient, Kette und logarithmisch ineinander stecken (Stufe 3
    Tiefe 2, Stufe 4 Tiefe 3 wie „bis dreifach verkettet“ in der Klausur, Stufe 5 Tiefe 4). Stufe 1 und 2 haben Tiefe
    höchstens 1; Stufe 1 nur eine Funktion, eine Regel und in einer Kette innen nur ein linearer Term. Die Engine liest Tiefe
    und Bausteine am Rechenweg ab; passt eine gebaute Aufgabe nicht zum Bauplan, wird neu gebaut. So gibt es jetzt schon in
    Stufe 1 Arkus- und Hyperbelfunktionen, $x^x$, $x^2 + y^2 = 25$ und zweite Ableitungen.
  - **Ziehen:** erst ein angekreuzter Baustein, logarithmisch, implizit und die zweite Ableitung halb so oft (sonst wären mit
    allen Bausteinen fast die Hälfte der Aufgaben in Stufe 1 solche), dann ein Bauplan, in dem er vorkommt.
  - **Alte Nummern** („3-4711“) bauen weiter ihre alte Aufgabe; neue Aufgaben haben Nummern mit Baustein („kette.3-4711“).
    Die Lernkarten behalten ihre Stufen (sie ordnen den Ordner), auch wenn die Regeln jetzt früher vorkommen.
  - **Natürliche Aufgaben:** Verkettungen, die in Unterlagen nicht vorkommen oder sich zu fast nichts vereinfachen, sind
    verboten ($e^{\ln \ldots}$, $\sin(\arcsin \ldots)$, $e^{\sinh x}$, $\sin(\cosh x)$, $\arctan(\sinh x)$, $\cosh(\ln x)$),
    ebenso Winkelfunktionen von schnell wachsenden Termen ($\sin(e^{x^2})$, $\sin((3x - 8)^5)$). Jede Aufgabe ist nahe 0
    definiert und rechenbar; beim Bauen prüft ein Differenzenquotient die Ableitung der Engine.
  - **Regelwahl:** Falsche Antworten sind Verwechslungen an genau dieser Stelle: bei einer Kette die Regel der äußeren
    Funktion allein (bei $(\ln x)^2$ die Potenzregel mit $(x^2)' = 2x$), bei $e^{\ldots}$ die Potenzregel, Regeln, die erst
    später drankommen, bei Produkt und Bruch die Faktorregel, beim Produkt die Kettenregel. Regeln, die gar nicht vorkommen,
    nur noch, wenn sonst weniger als drei Antworten blieben.
  - **Zweite Ableitung:** zwei Schritte (erst $f'$, dann $f''$ aus $f'$), frei mit dem Hinweis „Das ist erst die erste
    Ableitung“. In Stufe 1 nur Funktionen, deren erste Ableitung keine neue Regel braucht (Potenzen, e-Funktion, sin, cos,
    sinh, cosh).
  - **Schneller:** Typische Fehler rechnen nur den Weg zur Fehlerstelle neu und vergleichen Wertelisten; die tiefen
    Aufgaben brauchen so etwa halb so lange. Bleibt ein Schritt ohne falsche Antwort, weil die Werte an den üblichen Stellen
    riesig werden, vergleicht die Engine an Stellen nahe 0.
  - **Nach der unabhängigen Prüfung:** Innen in einer Kette steht nie $x + b$ (innere Ableitung 1: Die äußere Regel allein
    wäre schon richtig), dafür auch $3 - 2x$; bei der Regelwahl gilt die äußere Regel allein dann nicht als falsch. Nie
    zweimal dieselbe Funktion im Produkt ($\tanh x \cdot \tanh x$ ginge auch mit der Kettenregel). Bei der zweiten Ableitung
    erkennt der freie Modus $f'$ und $f$ vor den typischen Fehlern. Spätere Regeln nennen nur Teile, die in der Aufgabe
    stehen. Gezieltes Üben nimmt nur Aufgaben, deren Schrittplan den Fehler wirklich zeigt.
- 15.11.2026: M11 Schritt 1b in drei Teile geteilt (zu groß für eine Sitzung, Plan erlaubt das Teilen): 1b-1 schräge
  Lager, Seile, Winkel und Rahmen in Stufe 4; 1b-2 freier Modus, Stufe 5, „Typischen Fehler zeigen“, Ziffern-Tipp; 1b-3
  Spielwiese. Stufe 4 rechnet mit Kommazahlen (eigene Engine `mech/planar.ts` und `mech/frameTasks.ts`, Stufen 1 bis 3
  bleiben exakt in `model.ts`): Winkel von 30°, 45° und 60° gehen nur mit Taschenrechner auf, und der ist in der Klausur
  erlaubt. Ergebnisse auf zwei Stellen gerundet; alle Zahlen in den Gleichungen sind genau (Dreieckslasten nur mit
  Längen in Vielfachen von 1,5 m und geradem $q_0$), sonst wiche das selbst gerechnete Ergebnis in der letzten Stelle
  von der Antwort ab. Die neuen Bausteine kommen wie im Stufenplan erst ab Stufe 4 vor. Pendelstütze und Seil heißen $S$
  (wie Stabkräfte, als Zug angesetzt), das Loslager auch schräg $F_B$. Richtung einer Lagerkraft als Winkel gegen den
  Uhrzeigersinn ab der positiven $x$-Achse (wie bei den Vektoren). Ein Seil als Lager zeigt nach außen nach oben, damit
  es nicht durch die Lastpfeile läuft. Die Feder kommt mit dem Freischneiden (Schritt 2).
- 16.11.2026: M11 Schritt 1b-2 noch einmal geteilt (für eine Sitzung zu groß): 1b-2a freier Modus mit Zahlen und
  Ziffern-Tipp, 1b-2b „Typischen Fehler zeigen“ im Freikörperbild, 1b-2c Stufe 5 mit Buchstaben, Grenzfällen und
  Überlagerung (frei dann auch als Term). Der freie Modus der Lagerkräfte fragt alle gesuchten Größen auf einmal ab (wie
  in der Klausur: alles selbst rechnen), je Größe ein Kästchen mit Einheit; Schätzen, Gleichung wählen und aufstellen gibt
  es nur geführt und im Lösungsweg. Stufen 1 bis 3 genau (auch als gekürzter Bruch), Stufe 4 gerundet wie im Lösungsweg
  (richtig bis 1 % bzw. 0,01 daneben, Winkel 0,3°; bis 4 % „Fast: Prüfe deine Rundung“, zählt nicht). Man darf Kästchen
  leer lassen und schon prüfen („Bisher richtig“). Ein Folgefehler (mit dem eigenen falschen Wert richtig weitergerechnet)
  wird nicht angestrichen, nur der Wert, in dem der Fehler steckt; die Rundung des eigenen Werts ist dabei erlaubt (Befund
  der unabhängigen Prüfung). Der Ziffern-Tipp zählt wie „Tipp anzeigen“ nicht als Hilfe: Er ersetzt die Lösungsstellen der
  Übungsblätter zur Selbstkontrolle. Beim Dreieck steht $q_0$ jetzt links neben dem hohen Ende (rechts davon stand er
  über dem Namen einer Einzelkraft an derselben Stelle).
- 16.11.2026: M13 Schritt 4a-2 (Spur A). Entscheidungen:
  - **Geteilt:** „Vorher umformen“ (ln zerlegen, Wurzeln als Potenzen, $\ln(e^{\ldots})$) kommt in einen eigenen Schritt 4a-3,
    weil es im geführten Modus einen neuen Schritt „Umformen“ mit eigenen Fehlern braucht. 4a-2 enthält die übrigen Fallen
    und die besseren falschen Antworten.
  - **Fallen als fester Anteil:** Ab Stufe 3 bekommen 35 % der Nummern bei „Leite ab“ eine Falle (in jeder Klausur ist etwa eine
    von drei Funktionen eine Falle). Sie steht vor dem Bauen mit eigenem Zufall fest, damit Nummern ohne Falle dieselbe
    Aufgabe bauen wie vorher (Test mit acht Nummern aus der Zeit davor). Implizit und zweite Ableitung bekommen keine Falle.
  - **Keine neuen Bausteine durch eine Falle:** Konstanten wie $\ln 3$ zählen nicht als Logarithmus, $x^e$ gibt es nur, wenn
    Potenzen angekreuzt sind (sonst $\pi^x$ mit der e-Funktion), $\sin^2 x$ neben $\sin(x^2)$ nur mit Kettenregel und Potenzen.
  - **Konstante „wie $x$ abgeleitet“:** Die Zahl, von der die Konstante abhängt, wird wie $x$ behandelt, nur mit der äußeren
    Regel: $(\ln 3)' = \frac{1}{3}$, $(\pi^2)' = 2\pi$, $(e^{\pi})' = \pi e^{\pi - 1}$ (die Basis wie $x$; „$e^{\pi}$ bleibt“ ist
    schon der Fehler „Konstante bleibt stehen“), $(\arctan\sqrt{\pi})' = \frac{1}{\pi + 1}$.
  - **Konstanter Faktor im geführten Modus:** Die Frage beim Einsetzen nennt ihn nicht (sonst stünde die Lösung der Falle in
    der Frage), die Antworten enthalten ihn. Er steht mit Malpunkt da ($\pi^2 \cdot \sin(3x)$), damit $e^{2} \cdot x$ nicht wie
    $e^{2x}$ aussieht.
  - **$\tan' = 1 + \tan^2$:** Die Engine rechnet weiter mit $\frac{1}{\cos^2}$; die Erklärungen und die Lernkarte nennen
    $1 + \tan^2$ als gleichwertig, der freie Modus nimmt beides. Neue Fehler: $1 - \tan^2$ (wie bei $\tanh$) und die vergessene
    Klammer bei $\bigl(1 + \tan^2 u\bigr) \cdot u'$.
  - **Bessere falsche Antworten:** Gewichte je Fehler (3 sehr typisch, 2 üblich, 1 selten oder sofort zu erkennen, Liste in
    docs/PLAN-M13.md), Fehler im Handwerkszeug (lineare Teile wie $x$ oder $x + 4$) nur, wenn der Schritt selbst danach fragt.
    Ein typischer Fehler an zweiter Stelle (innere Ableitung bei zwei Ketten vergessen) geht vor einem seltenen.
  - **Tastatur:** Bei Aufgaben mit $e$ oder $\pi$ als Zahl ersetzen die Tasten $e$ und $\pi$ die Tasten $y$ (nur implizit
    gebraucht) und Komma (beim Ableiten fast nie gebraucht); sonst bleibt die Tastatur, wie sie war.
- 16.11.2026: M13 Schritt 4a-3 (Spur A), vorher umformen. Entscheidungen:
  - **Als Summand wie die Fallen:** Ab Stufe 3 bekommen 30 % der Nummern ohne Falle einen Summanden zum Umformen (zusammen mit
    den Fallen hat so gut jede zweite Aufgabe etwas wie in der Klausur). Gewählt mit eigenem Zufall nach der Falle, damit
    Nummern mit Falle und Nummern ohne beides ihre Aufgabe behalten. Implizit und zweite Ableitung ohne Umformen.
  - **Bausteine und Stufe an der umgeformten Funktion:** Was im Logarithmus steht ($x^3$, $e^{2x}$), wird nicht abgeleitet und
    bringt keinen Baustein; die Logarithmengesetze gehören zum Baustein „Logarithmus“, Wurzeln und Brüche als Potenzen zu
    „Potenzen und Wurzeln“. Darum gibt es die Arten nur, wenn dieser Baustein angekreuzt ist.
  - **Definitionsbereich:** Umgeformt wird nur, was im ganzen Definitionsbereich der Aufgabe gilt (Regel „nie verkleinern“ aus
    CLAUDE.md): keine geraden Potenzen von $x$ im Logarithmus, keine dritten Wurzeln als Potenz; beim Bauen an 161 Stellen
    geprüft, Aufgaben, bei denen es nicht passt, werden neu gebaut.
  - **Geführt fragt nur nach den umgeformten Summanden** (kürzere Antworten, am Handy lesbar); unter „Bisher“ steht danach die
    ganze Funktion. Ergebnis ist die Ableitung der umgeformten Funktion ($\frac{3}{x} + 2$ statt der langen Form über Ketten-
    und Produktregel); frei zählt jede gleichwertige Form, auch ohne Umformen.
  - **Fehler beim Umformen** sind keine Fehlerregeln der Ableitungs-Engine, sondern ein eigener Katalog (`umf-`) mit Namen,
    Formel, Text und Karte; frei erkannt, wenn die eingegebene Ableitung zur falsch umgeformten Funktion passt (vor „bis auf
    einen Faktor“, nach den typischen Fehlern beim Ableiten).

- 16.11.2026: M11 Schritt 1b-2b („Typischen Fehler zeigen“, Spur C). Entscheidungen:
  - **Im Bild nur Farbe, Werte darunter:** Mit eingeblendetem Fehler werden die Lagerkräfte, die anders herauskämen, und die
    Last, bei der der Fehler passiert, rot; die Namen bleiben, die falschen Werte stehen in der Erklärung unter dem Bild
    („Rot: Wer …, bekommt $F_B = 3\,\mathrm{kN}$ statt $5\,\mathrm{kN}$ …“). Im Entwurf standen die Werte im Bild; seit
    Schritt 1a trägt das Freikörperbild nur Namen, weil Werte an die Lasten stießen. So springt beim Umschalten nichts.
  - **Zwei Arten von Fehlern:** ein Fehler in der Momentengleichung (eine der falschen Gleichungen des Schritts „Gleichung
    aufstellen“, die übrigen Gleichungen richtig weitergerechnet; dann geht die Probe um den anderen Punkt nicht auf, die
    Erklärung nennt, was als Moment übrig bleibt) oder eine falsche Ersatzkraft der Streckenlast, überall gleich eingesetzt
    (dann geht die Probe trotzdem auf, und die Erklärung sagt das: Eine Probe findet keine Fehler im Modell). Fehler wie
    „schräge Kraft nicht zerlegt“ oder „Lagerkraft senkrecht angesetzt“ heißen in der Erklärung ausdrücklich „in
    $\sum M^{(A)} = 0$ …“: Wer sie überall macht, bekäme andere Werte, und die Probe ginge auf (Befund der unabhängigen
    Prüfung). Bei der Dreieckslast kommt „Ersatzkraft in der Mitte“ doppelt so oft dran wie die anderen (häufigster Fehler).
  - **Welcher Fehler:** je Nummer ein eigener Zufall (die Aufgaben selbst bleiben dieselben); mit Streckenlast in etwa jeder
    zweiten Aufgabe eine falsche Ersatzkraft. Stufe 1 nennt nur die gesuchte Größe, ohne Satz zur Probe.
  - **Überall, wo das Freikörperbild steht:** geführt beim Ergebnis, frei nach „Richtig!“ und am Ende des Lösungswegs, auf
    den Lernkarten. Die Spielwiese „Last verschieben“ bleibt Schritt 1b-3.
- 16.11.2026: M10 Schritt 1a-2 (Spur B, von Hand gestartet, obwohl Spur B laut SPUREN.md pausiert ist: Die geplante Aufgabe
  wurde ausdrücklich ausgelöst, darum lief die Sitzung nach dem üblichen Ablauf). Entscheidungen:
  - **Einheiten prüfen aus Gesetzen:** 35 Gesetze (Kinematik, Kräfte, Energie, Drehbewegung, Druck) als Größe gleich Zahl
    mal Produkt aus Größen mit Hochzahlen (`phys/formulas.ts`). Die Engine stellt jedes nach jeder Größe um, schreibt die
    Formel wie in den Unterlagen ($t = \sqrt{\frac{2h}{g}}$, $T = 2\pi\sqrt{\frac{m}{k}}$) und rechnet die Einheit als
    Hochzahlen je Basiseinheit. So gibt es 108 Formeln statt einer Handvoll. Drehung starrer Körper (Trägheitsmoment,
    Drehimpuls) bleibt draußen, bis die Folien da sind.
  - **Stufe aus der Formel:** Grundlagen ohne Newton, Joule, Watt, Pascal und Hertz, ohne Wurzel, höchstens ein Quadrat
    einer einfachen Einheit (ein Schritt); Vertiefung mit Wurzel und Quadraten oder genau einer Größe in abgeleiteter
    Einheit, deren Basiseinheiten der Text nennt (Schritte „Einheiten einsetzen“ und „Ergebnis“); Klausurniveau mit dem
    Schritt „In Basiseinheiten“ und „Welche Formel kann stimmen?“ (falsche Formeln: umgedreht, eine Größe auf der falschen
    Seite, Quadrat oder Wurzel vergessen; nur solche mit falscher Einheit).
  - **Welcher Fehler zählt:** Ergeben zwei typische Fehler dieselbe falsche Einheit, zählt der beim Einsetzen (Formelzeichen
    als Einheit, falsche Seite, Hochzahl nur an einem Teil, Wurzel, Einheit verwechselt) vor dem beim Zusammenzählen
    (Quadrat am Meter, Hochzahl der Sekunde, Gramm): Er erklärt genauer, woher die Antwort kommt.
  - **Winkel:** $\mathrm{rad/s}$ wird eingesetzt, wie es dasteht; in Basiseinheiten fällt der Radiant weg ($\mathrm{1/s}$),
    die Erklärung sagt warum.
  - **Temperatur:** Celsius und Kelvin, Celsius und Fahrenheit (Grundlagen ein Schritt, ab Vertiefung erst der Ansatz),
    Temperaturänderungen und auf Klausurniveau Fahrenheit und Kelvin über Celsius. Alle Werte gehen genau auf (höchstens zwei
    Nachkommastellen); Fahrenheit-Angaben sind so gewählt, dass Celsius genau herauskommt. Änderungen werden als Betrag
    gefragt („Um wie viel Kelvin sinkt die Temperatur?“).
  - **Bild „drei Skalen“** (neu, im Plan nicht genannt): Kelvin, Celsius und Fahrenheit nebeneinander, gleiche Höhe für
    dieselbe Temperatur, Festpunkte auf jeder Skala; die gefragte Skala zeigt ein Fragezeichen bis zur Antwort, nach dem
    Ansatz noch nicht den Wert (der ist die Antwort des nächsten Schritts). Kein Abspielen.
  - **Gleiche Anteile der Bausteine:** Die Rechenarten jedes Bausteins haben zusammen den Anteil 3 je Stufe, damit bei
    „Alle“ jeder Baustein gleich oft drankommt.
  - **Abwechslung:** Formen wie bisher unter den ersten 200 Aufgaben eines Bausteins (mindestens 65), den Anteil der
    häufigsten Form aber an 400 Aufgaben gemessen (höchstens 5 %). Seit sich vier Bausteine die Nummern teilen, lag eine
    Umrechnung bei 200 Aufgaben zufällig bei 5,5 % (11 von 200); bei 400 sind es 4 %. Die Kennzahlen selbst bleiben.
  - **Nach der unabhängigen Prüfung:** Zurückführen ohne Kreis (das Joule nicht über das Watt, das Newton nicht über die
    Gravitationskonstante); der Zwischenschritt „In Basiseinheiten“ entfällt, wenn seine Antwort schon das Ergebnis wäre.
    Falsche Ansätze, die denselben Wert ergeben (bei $0\,{}^\circ\mathrm{C}$ oder $32\,{}^\circ\mathrm{F}$), fallen weg.
    „Warum ist das falsch?“ verrät bei sechs Fragen nicht mehr die Antwort (eigene Texte an den Antworten), drei Texte
    passen jetzt zur falschen Antwort (neuer Denkfehler „nur auf die Zahlen geachtet“). Bei „Welche Formel kann stimmen?“
    steht jedes Zeichen mit Name und Einheit dabei, sonst lassen sich Zeichen wie $M$ (Drehmoment oder Masse?) falsch lesen;
    bei den anderen Aufgaben die Einheit der Konstanten $k$, $d$ und $G$. Temperaturen als Zahlenwertgleichung wie in der
    Vorlesung ($T/\mathrm{K} = \vartheta/{}^\circ\mathrm{C} + 273{,}15$), weil $T = \vartheta + 273{,}15$ Größen mit
    verschiedenen Einheiten addierte. $1\,\mathrm{Hz} = \frac{1}{\mathrm{s}}$ statt „$1\,\mathrm{1/s}$“.

- 16.11.2026: M5 Schritt 1a (Werkstoffkunde, Spur D). Entscheidungen:
  - **Von Hand gestartet trotz Pause:** Die geplante Aufgabe der Spur D ist seit dem 15.11.2026 ausgeschaltet (nur A und C
    laufen). Sie lief am 16.11.2026 um 06:07 Uhr außerhalb ihres Takts, zusammen mit Spur B; das geht nur über „jetzt
    ausführen“. Die Sitzung hat das als Wunsch des Nutzers gewertet, genau einen Schritt gemacht und das Schild
    „besetzt … von Hand gestartet“ gesetzt. Die Pause selbst bleibt (docs/SPUREN.md).
  - **Schritt 1 geteilt:** 1a Fach, Engine, Thema „Werkstoffgruppen“ mit Fragen, Rechnungen und Lernkarten; 1b die Bilder
    „Baum“ und „Dichte-Skala“ und der Abgleich der Kennwerte. Der erste Versuch des ganzen Schritts brach am Nutzungslimit ab.
  - **Engine auf `engine/quiz/`:** Werkstoffkunde nutzt die allgemeine Engine für Fragen und Rechnungen wie Physik
    (`topicEngine`, `calcRegistry` mit Vorsilbe „wk“). Aus `chem/` musste nichts verschoben werden; die Grundform der
    Rechnungen (`ChemGenerator`) und die Toleranz der falschen Werte (`tolerantWrongs`) werden wie bei Physik mitbenutzt.
  - **Seite des Fachs wie Chemie:** Gebiete als Kacheln, Gebiete ohne spielbares Thema in „Demnächst“ (nicht wie Physik
    nach Teilen gegliedert), so wie im freigegebenen Plan. Kommende Themen der Kapitel 8 bis 14 stehen schon blass in ihren
    Gebieten („sobald das Skript da ist“); ihre Ids dürfen sich bis zum Bau noch ändern.
  - **Rechnungen erst ab Vertiefung:** Dichte (Leicht- oder Schwermetall) und Bronze aus dem Massenverhältnis führt
    WERKSTOFFKUNDE.md als Ergänzung; Ergänzungen kommen laut Regeln §8 erst ab der Vertiefung. Grundlagen haben deshalb nur
    Wissensfragen. Anteil der Rechnungen 25 % (viel Wissen, wenige Rechnungen).
  - **Kennwerte ohne Abruf eingetragen:** Webzugriff war in der automatischen Sitzung gesperrt. Dichte und
    Schmelztemperatur stammen aus dem CRC Handbook (wie in den Infoboxen der Elemente) und sind in `materials.ts` als „ohne
    Abruf eingetragen“ gekennzeichnet; Rechnungen nutzen nur Metalle, deren Werte in allen gängigen Tabellen auf drei Ziffern
    gleich sind (nicht Zinn, nicht Titan wegen der Grenze 4 bis 6 g/cm³). Abgleich in Schritt 1b.
  - **Fallen in der Einteilung:** Antworten wie „Schwermetall, denn $7130 > 5$“ (richtiges Urteil, falscher Grund) zählen
    als falsch; auf Klausurniveau heißt die Frage deshalb „Welcher Werkstoff ist ungeeignet, und warum?“ und prüft Urteil und
    Grund. Die falsche Einteilung „Grenze bei Wasser“ steht ohne Einheit da („2,7 > 1“), so ist die richtige Antwort nicht
    auffällig oft die kürzeste.
  - **Werkstoffwahl nur eindeutig:** Gefragt wird die wichtigste Anforderung nur bei Gegenständen, bei denen sie
    unstrittig ist (Implantat, Schneidebrett, Skibindung, Helm); beim Geländer an der See heißt es „kommt besonders dazu“,
    weil jedes Geländer auch fest sein muss.
  - **Befunde der inhaltlichen Prüfung übernommen:** Legierung und Verbund unterscheidet die App über die Entstehung
    (Legierung aus einer gemeinsamen Schmelze, auch wenn sie danach aus verschiedenen Kristallen besteht; Verbund aus zwei
    fertigen, zusammengefügten Werkstoffen), nicht über „gelöst oder nebeneinander“ (widerspräche Kapitel 3 und 5). „Auch
    Leichtmetalle gehen unter“ heißt jetzt „übliche Leichtmetalle“ (Lithium schwimmt). Mehrdeutiges ersetzt (Tragseil statt
    Brückentragwerk, Frischhaltefolie, Leiterseil einer Freileitung). Wo ein „Warum ist das falsch?“ die Antwort verraten
    hätte, steht an der Antwort ein eigener Text; vier Fragen, deren falsche Antworten alle denselben Denkfehler hatten
    (Keramik, Rennofen, Hochofen, Zeitalter), sind jetzt „Wähle alle richtigen“. Reihenfolge der Dichten und „Leichtmetalle
    gehen unter“ sind als Ergänzung gekennzeichnet. Chrom in der Tabelle auf den Wert des CRC Handbook korrigiert.
  - **Keine Größen-Verräter:** Bei Volumen und Umrechnen war die richtige Zahl immer die kleinste. Zwei weitere typische
    Fehler mit zu kleinem Wert (durch eine Million statt durch tausend; Kilogramm nicht in Gramm umgerechnet) gleichen das aus.

- 16.11.2026: M11 Schritt 1b-2c (Stufe 5 „Profi“ der Lagerkräfte, mit Buchstaben, Spur C). Entscheidungen:
  - **Buchstaben:** Lasten als Vielfache von $F$ (Kräfte, je Aufgabe verschiedene Vielfache, damit jede Kraft ihren eigenen
    Namen hat), $G$ (Gewicht, auch über eine Rolle), $q_0$ (Streckenlast) und $M_0$ (Einzelmoment); Längen als Vielfache von
    $a$ oder, beim einfachen Balken, als Bruchteile von $l$. Ergebnisse sind Summen aus diesen Buchstaben, genau gerechnet.
  - **Schräge Kräfte und Lager nur mit Steigungsdreieck 3 : 4 : 5** (wie in den Stufen 1 bis 3): Die Brüche bleiben genau,
    die Terme lesbar. Winkel wie $30^\circ$ und $45^\circ$ übt Stufe 4 mit Zahlen. Im Bild steht an jeder schrägen Kraft und an
    jedem schrägen Lager ein kleines Steigungsdreieck statt eines Winkelbogens.
  - **Drei Arten:** allgemein (alle Lagerkräfte als Term, mit Probe), Grenzfall (ein Lager, auf dem das Tragwerk nur aufliegt,
    kann nur drücken, ein Seil nur ziehen: Wie groß darf eine Last höchstens bzw. muss sie mindestens sein?) und Überlagern
    (zwei Lastfälle, je ein eigenes Bild, Ergebnisse addieren). Anteile etwa 40, 30 und 30 Prozent; mit Einspannung kein
    Grenzfall (sie hebt nicht ab). Ohne Schätzen (das Vorzeichen hängt von den Buchstaben ab) und ohne Betrag und Richtung
    (übt Stufe 4).
  - **Einheitenprobe als roter Faden:** Falsche Antworten, bei denen ein Hebelarm oder eine Länge fehlt bzw. zu viel ist,
    verletzen die Einheiten; neuer Fehler `tm-einheit`. Im freien Modus erkennt die App jede Eingabe mit falscher Einheit
    (Längen verdoppelt, Kräfte verdreifacht), auch ohne passenden typischen Fehler.
  - **Lastfälle mit Worten:** „$F_B$ (Lastfall 1)“ statt $F_B^{(1)}$, weil $M^{(A)}$ in der App den Bezugspunkt meint
    (docs/MECHANIK.md; Befund der unabhängigen Prüfung).
  - **Seile ziehen:** Hängt das Tragwerk an einem Seil, ist außerhalb des Grenzfalls die Seilkraft für alle Werte der
    Buchstaben positiv, beim Überlagern auch in jedem Lastfall (wie Stufe 4; Befund der Prüfung).
  - **Freier Modus:** jede gleichwertige Form zählt (Vergleich an vier festen Stellen); gerundete Kommazahlen statt Brüchen
    heißen „Fast“ (bezogen auf die Größe der einzelnen Glieder, auch wenn sie sich fast aufheben); Folgefehler werden nicht
    angestrichen, beim Grenzfall auch die Grenze aus einer falschen Lagerkraft. Kein Ziffern-Tipp (Terme haben keine Ziffern).
  - **Nicht in diesem Schritt:** mehrteilige Tragwerke (Dreigelenkbogen, Gelenkrahmen, Stehleiter) und Ausnahmewinkel
    (Determinante null) kommen mit Schritt 3 (mehrteilige Tragwerke und Bestimmtheit), wo sie hingehören.

- 16.11.2026: M13 Schritt 4b-1 (Klausuraufgabe „Ableitungen“, Spur A). Entscheidungen:
  - **Schritt 4b geteilt:** erst die Klausuraufgabe (4b-1), dann das Bild „Tangente und Steigung“ (4b-2); beide Teile sind groß,
    und der Klausurmodus hat Vorrang (Wunsch des Nutzers: „der wichtigste Punkt“).
  - **Wie in der Klausur:** drei Funktionen, alle $f(x)$ (die Fragen des Rechenwegs sprechen von $f'(x)$), a) zwei Regeln
    ineinander, b) und c) drei. Nur die Bausteine der Altklausuren (arctan, arcsin, tan, ln, Wurzeln, $e$ hoch, Produkt,
    Quotient, Kette); keine Hyperbelfunktionen, nicht logarithmisch oder implizit, keine zweite Ableitung, keine andere Basis
    als $e$ (kein $\log_2 x$, kein $10^x$; $\pi^x$ bleibt als Falle). Diese Stoffe bleiben in der Tätigkeit „Ableiten“. In
    jeder Aufgabe eine Konstante als Falle (wie in jeder Altklausur). „Vorher umformen“ kommt in der Klausuraufgabe nicht vor
    (in der Übersicht der Altklausuren nicht genannt; geübt wird es in der Tätigkeit).
  - **Keine Frage „Welche Regel?“:** In der Klausur schreibt man sie nicht hin, und die Fragen danach nennen die Regel ohnehin
    („Setze in die Produktregel ein“); sie verrieten die Antwort.
  - **Feiner Rechenweg wie in Stufe 3** (bei der Kette äußere und innere Ableitung einzeln), auch für Funktionen der Stufe 4:
    So gibt es Teilpunkte wie bei einer Korrektur von Hand. Eine Summe zählt Summand für Summand (ein Summand mit Regeln
    ineinander mit seinem ganzen Rechenweg), ohne Ergebnis des Teils, sonst gäbe ein richtiges Ergebnis die Punkte für eine
    falsch abgeleitete Konstante. Lineare Summanden ohne Falle (wie $3x$) und Schritte ohne zwei typische Fehler (wie $u = x$)
    fragt die App nicht ab.
  - **Punkte:** je Schritt 1, die Konstante einer Falle 0,5; zusammen 5 bis 11 wie in den Altklausuren, meist 8 bis 10.
  - **Unabhängige Prüfung** (drei Befunde, behoben): Eingetippte Ableitungen von Teilen wie $e^{(5x - 1)^5}$ wurden an Stellen
    mit Werten 0 oder unendlich geprüft, dann zählte nur die Form der Engine (jetzt dicht abgesuchte Stellen mit
    aussagekräftigen Werten); bei zwei Antworten mit demselben Fehler stand die Erklärung der anderen da (jetzt genau die der
    eingetippten, kleine Ergänzung in `exam/grade.ts`); die Falle $\ln 3 \cdot x$ in einem linearen Summanden wurde nie
    abgefragt (jetzt eine eigene Frage mit 0,5 Punkten).
  - **Eintippen** ganzer Ableitungen in ein breites Kästchen mit der Tastatur des freien Modus; jede gleichwertige Form zählt
    (Vereinfachen ist nicht verlangt).

- 16.11.2026: M13 Schritt 4b-2 (Bild „Tangente und Steigung“, Spur A). Entscheidungen:
  - **Zwei Bildteile übereinander** auf derselben $x$-Achse statt eines Graphen mit zwei Kurven: $f$ und $f'$ haben oft ganz
    verschiedene Größen; jeder Teil bekommt seine eigene Höhe. Die Tangente und $f'$ sind beide violett (die Steigung der
    violetten Linie ist die Höhe der violetten Kurve), $f$ blau, die eigene Ableitung blaugrün gestrichelt und rot, wo sie nicht
    passt (Rot und Orange waren am Handy kaum zu unterscheiden).
  - **Laufen lassen und Regler:** „Tangente laufen lassen“ (sechs Sekunden, $f'$ wächst mit) und ein Regler „Stelle“ zum
    Selbstschieben, der auch bei „Bewegung reduzieren“ geht (dann springt das Abspielen gleich ans Ende). Den Wert an der Stelle
    nennt eine Zeile unter dem Bild, damit man die Steigung nicht schätzen muss.
  - **„Deine Ableitung“ nur im freien Modus:** Geführt endet jede Aufgabe mit der richtigen Ableitung; dort gibt es „Typischen
    Fehler zeigen“ (wie beim Bild „Hineinzoomen“), auf den Lernkarten auch. Im freien Modus steht der Graph der richtigen
    Ableitung als Kurve daneben; das verrät keine Formel, zeigt aber, wo die eigene nicht passt (so im Plan gewünscht).
  - **Ausschnitt von der Engine:** möglichst um 0 und so breit wie möglich (bis 4), fast überall definiert, nicht zu unruhig und
    nicht zu flach; Höhe ohne die äußersten Werte. Gezeichnet wird nur, wo die Funktion der Aufgabe definiert ist, auch wenn die
    vereinfachte Ableitung weiter reicht (vereinfachen darf den Definitionsbereich vergrößern).
  - **Unabhängige Prüfung** (drei Befunde, behoben): Die eigene Ableitung bzw. der typische Fehler lag oft ganz außerhalb des
    unteren Bildteils (dessen Höhe kam nur von $f'$; jetzt reicht sie für beide, und der Text spricht nur von Rot, wenn es zu
    sehen ist); $x^{-\frac{2}{3}}$ statt $\frac{1}{\sqrt[3]{x^2}}$ fehlte links von 0, obwohl die Prüfung es als dritte Wurzel
    zählt (jetzt im Bild genauso); $f'$ bzw. $f''$ wurden auch dort gezeichnet, wo $f$ nicht definiert ist. Dazu Tests.
  - **Typischer Fehler im Bild:** der typischste, der auf mindestens 30 % des Ausschnitts rot ist, sonst der mit dem meisten Rot
    (mindestens 15 %); ein Fehler, der nur an einem Rand abweicht, zeigt wenig.

- 16.11.2026: M10 Schritt 1a-3 (Physik frei rechnen und gezielt üben, Spur B; von Hand gestartet wie 1a-2: Die geplante
  Aufgabe ist ausgeschaltet und wurde ausdrücklich ausgelöst). Entscheidungen:
  - **Frei im Bildschirm des freien Modus, nicht wie Chemie:** Wie im freigegebenen Entwurf tippt man nur das Ergebnis ein,
    danach lässt sich der Lösungsweg aufdecken (`FreeTaskScreen`, Eingabe `FreeTask.quantity`). Chemie tippt jede Zahl eines
    Schritts im geführten Bildschirm; in Physik sollen die Schritte wie in der Klausur selbst gefunden werden.
  - **Einheit fest oder zum Antippen:** Nennt die Aufgabe die Einheit („Wie viel ist das in m/s?“), steht sie fest; Knöpfe
    gäbe es sonst auch für die Einheit der Angabe, und 72 km/h wäre „richtig“. Knöpfe gibt es bisher bei „Vorsatz ablesen“
    (die Einheiten der Auswahl) und bei Formeln mit Vorsätzen (SI-Einheit, passender Vorsatz, ein Vorsatz weiter weg, die
    Einheit einer Angabe als andere Größe). Mit den Bewegungen kommen die meisten Knöpfe dazu.
  - **Toleranz bei Temperaturen:** 0,5 % oder 0,05 Grad (der größere Wert), „fast“ bis zum Vierfachen. Mit 1 % gälte bei
    600 °C das vergessene „+ 32“ (1080 °F statt 1112 °F) als Rundungsfrage, und 286 K für 288,15 K als richtig. 0,5 % ist so
    viel, wie ein auf drei gültige Ziffern gerundeter Wert höchstens danebenliegt. Mit „273“ statt „273,15“ gerechnet ist
    eingetippt richtig (293 K sind 293,15 K auf drei gültige Ziffern); geführt bleibt es ein Fehler.
  - **Weitergerechnet:** Fehler eines früheren Schritts zählen eingetippt als typischer Fehler, wenn man danach richtig
    weiterrechnet (Fahrenheit über Celsius nach Kelvin). Mit der auf drei gültige Ziffern gerundeten Temperatur in Grad
    Celsius weitergerechnet ist richtig (Plan: „Rechnen mit Taschenrechner“). Ergeben zwei Fehler dieselbe Zahl, nennt die App
    den ersten der Rechnung (bei Formeln mit Vorsätzen „nicht umgerechnet“ vor „M und m verwechselt“).
  - **Temperaturänderung:** Im freien Modus steht nur „ΔT =“ vor dem Feld; sinkt die Temperatur, zählt die Änderung deshalb
    auch mit Vorzeichen (Endwert minus Anfangswert), sonst nur positiv.
  - **Was nicht frei geht:** Wissensfragen und Rechnungen ohne Zahl als Ergebnis („Einheiten prüfen“) kommen auch im freien
    Modus geführt. Hat die Auswahl nichts zum Eintippen (nur „Einheiten prüfen“), kommen ihre Aufgaben geführt, nie Aufgaben
    eines Bausteins, der nicht angekreuzt ist.
  - **Gezielt üben immer geführt** (Lernkarten und Fortschritt): Dort steht der Fehler sicher unter den Antworten. Eingetippt
    ließe sich nicht jeder erkennen (Befund der unabhängigen Prüfung: „273 statt 273,15“ ist gerundet richtig, „Vorzeichen
    der Hochzahl“ ergibt dieselbe Zahl wie „Faktor falsch herum“).
  - **Bild „drei Skalen“ auch frei**, aber nur, wenn es allein die gegebene Skala zeigt (sonst verriete es ein
    Zwischenergebnis). Tipp im freien Modus: der Tipp des ersten Schritts.
- 16.11.2026: M11 Schritt 1b-3 (Spielwiese „Last verschieben“, Spur C). Entscheidungen:
  - **Wo:** eigene Seite `#/spielwiese/tm-lager`, erreichbar über eine Kachel unter dem Üben auf der Seite der Tätigkeit
    „Lagerkräfte“ (`playground` im Katalog; weitere Spielwiesen anderer Tätigkeiten, etwa am Fachwerk, kommen genauso dazu).
    Nichts wird gespeichert und nichts zählt als Fortschritt (Vorrang des Nutzers: Funktion und Lerneffekt zuerst).
  - **Sechs Spielwiesen statt einer:** Einzelkraft, schräge Kraft, Einzelmoment, Streckenlast, Einspannung und „Lager
    verschieben“ (Wunsch in docs/MECHANIK.md: „Last oder Lager mit dem Finger verschieben“). Jede zeigt eine Einsicht, die in
    der Klausur trägt: Hebelarm und Kragarm, nur das Festlager nimmt waagrechte Kräfte auf, ein Einzelmoment wirkt überall
    gleich, es zählt nur die Ersatzkraft, das Einspannmoment wächst mit dem Abstand, ein Lager unter der Last trägt alles.
  - **Schritte von 0,1 m**, alle Stellungen rechnet die Engine im Voraus (genau, wie die Bilder mit Regler bei den Vektoren).
    Beim Verschieben des Lagers kommen Brüche wie 12/4,3 vor: dort auf zwei Stellen gerundet und mit „≈“.
  - **Zwei Bilder untereinander, gleicher Maßstab:** oben das Tragwerk mit Lagern und Maßkette (das bewegliche Teil in der
    Farbe der Tätigkeit, im Bild ziehen oder antippen), darunter die wirklichen Lagerkräfte maßstäblich in ihrer wirklichen
    Richtung. Diese Pfeile tragen nur ihren Betrag, keinen Namen: Ein Name am Pfeil heißt in der App „so angenommen“, das
    Vorzeichen in der Gleichung folgt aus dem Pfeil (docs/MECHANIK.md „Vorzeichen“); ein Pfeil nach unten mit „$F_{Ay}$“ und
    dem Wert $-1\,\mathrm{kN}$ wäre doppelt verneint (Befund der unabhängigen Prüfung). Namen und Vorzeichen stehen darunter,
    angesetzt wie in den Aufgaben, mit „nach unten: andersherum als angenommen“ bei einem Minus.
  - **Regler, „−“ und „+“** (je 0,1 m) für genaues Treffen; beim Ziehen im Bild rasten Lager und Balkenenden ein (eine
    Stellung daneben zählt noch).
  - **Aufträge „Probier das“** (zwei bis drei je Spielwiese, mit Erklärung danach): „Schieb … so, dass …“ wird erst abgehakt,
    wenn die Stellung einen Moment stehen bleibt, sonst hakte schnelles Ziehen über den ganzen Balken alles nebenbei ab;
    „einmal ganz hinüber“ (Einzelmoment, schräge Kraft) sofort, wenn beide Enden gezeigt waren.
  - **Nicht in diesem Schritt:** der Verlauf des Biegemoments (kommt mit den Schnittgrößen, Schritt 6) und die Spielwiese am
    Fachwerk (Schritt 5b).
- 16.11.2026: M5 Schritt 1b (Werkstoffkunde, Spur D: Bilder „Baum“, „Dichte-Skala“, „Zeitstrahl“ und Abgleich der
  Kennwerte). Entscheidungen:
  - **Wieder von Hand gestartet:** Die geplante Aufgabe der Spur D ist ausgeschaltet, lief aber um 07:51 Uhr außerhalb ihres
    Takts, zur selben Minute wie A, B und C. Das geht nur über „jetzt ausführen“; die Sitzung hat das als Wunsch des
    Nutzers gewertet und genau einen Schritt gemacht. Die Pause selbst bleibt (docs/SPUREN.md).
  - **Bilder über Ids wie in Chemie:** `wk-baum[:…]`, `wk-dichte[:…]`, `wk-zeit[:ueberlappung]` (Daten in
    `engine/wk/figures.ts`, gezeichnet von `ui/wk/WkFigure.tsx`). Fragen, Ergebnisse und Lernkarten nennen Bilder schon als
    Id; `ui/FigureById.tsx` wählt zwischen Werkstoffkunde und Chemie. So bleiben Fragen reine Daten, und Chemie ändert sich
    nicht. Neu an Wissensfragen: `resultFigure` (Bild erst nach der Antwort), allgemein in `quiz/types.ts` und `quiz/plan.ts`.
  - **Bilder im Ergebnis und auf Lernkarten, nicht unter der Frage:** Jedes der drei Bilder zeigt genau das, was die
    zugehörigen Fragen wissen wollen (Platz im Baum, Seite der Grenze, Reihenfolge der Zeitalter). Unter der Frage verrieten
    sie die Antwort; das gilt auch für einen Baum, in dem nur die oberste Stufe verdeckt ist, weil die sichtbaren Zweige die
    Namen darüber verraten (Befund der unabhängigen Prüfung bei Frage 204). Bilder als Teil der Frage kommen mit den
    Fragearten „Im Bild antippen“ und „Beschriften“ in Schritt 2; der Baum kann Felder schon verdecken („?Knoten“). Ein Test
    verlangt für jedes Bild unter einer Frage: unter einem verdeckten Feld ist alles verdeckt, kein sichtbarer Name steht in
    der Antwort.
  - **Baum:** waagrecht eingerückt statt von oben nach unten (am Handy passen die langen Namen so in die Breite), Namen wie in
    den Fragen („Künstliche Nichtmetalle“), Beispiele rechts daneben; im Ergebnis Marken mit dem Werkstoff am Zweig und der
    hervorgehobene Weg dorthin, bei Marken an mehr als zwei Zweigen nur die Marken (sonst wäre fast alles hervorgehoben).
    Faserverbunde heißen auf Marken GFK und CFK, die Unterschrift schreibt sie aus.
  - **Dichte-Skala:** Achse bis 12 g/cm³ (bei Gold, Wolfram bis 20), Beispiele der Vorlesung und Wasser; bei Aufgaben in
    kg/m³ eine zweite Zahlenreihe. Eisen steht nur in Frage 312 (Reihenfolge der Dichten) und bleibt grau, weil es ein
    Eisenwerkstoff ist und kein Schwermetall; die Unterschrift sagt das. Die Marke der Aufgabe zeigt Wert und Einheit wie die
    Zahlen an der Achse, die Formel mit ρ steht in der Unterschrift (KaTeX).
  - **Zeitstrahl ohne Jahreszahlen** (Regeln §5): zwei Reihen, die Antike beginnt mit der Eisenzeit und dauert länger, wie
    in Kapitel 1 für Europa grob angegeben; Breiten nach der Länge der Namen, nicht nach Jahren.
  - **Kennwerte abgeglichen** mit dem Periodensystem von PubChem (frei zugänglich, NIH): Schmelztemperaturen alle gleich,
    Dichten auf drei Ziffern gleich bis auf Kupfer (PubChem 8,933, CRC Handbook 8,96 bei 20 °C). Die App bleibt bei 8,96,
    der Unterschied (0,3 %) liegt weit unter der Toleranz; die PubChem-Werte stehen als Gegenprobe in `materials.test.ts`.
- 16.11.2026: M10 Schritt 1b-1 (Spur B, Baustein „Signifikante Stellen“, von der geplanten Aufgabe gestartet). Entscheidungen:
  - **Schritt 1b geteilt** in 1b-1 (signifikante Stellen), 1b-2 (Messreihen, Messabweichungen) und 1b-3 (Skalare und
    Vektoren): Die Sitzung davor brach am Nutzungslimit ab, ein Schritt mit vier Bausteinen wäre zu groß.
  - **Nur geführt:** Beim Eintippen prüft die App mit Toleranz; damit gälte „13,23“ statt „13“ als richtig, das Runden
    selbst ließe sich nicht prüfen. Darum haben die drei Rechenarten kein `free`; im freien Modus kommen sie wie „Einheiten
    prüfen“ geführt, wenn nur sie angekreuzt sind. Ein Eintippen mit Prüfung der Ziffern („2,50“ ist nicht „2,5“) kommt bei
    Bedarf später (braucht den eingetippten Text statt der Zahl).
  - **Zählen mit unterstrichenen Ziffern:** Die Antworten zeigen die Zahl mit unterstrichenen Ziffern und die Anzahl
    („$0{,}0\underline{450}$: 3 Stellen“). So sieht man, welche Ziffern ein Fehler mitzählt oder weglässt; Antworten mit
    gleicher Anzahl, aber anderen Ziffern bleiben unterscheidbar.
  - **Regel nur für Produkte und Quotienten** (wie in der Vorlesung): keine Summen. Genaue Zahlen ($1$, $2$, $\frac{1}{2}$,
    $\frac{4}{3}$) zählen nicht, $\pi$ mit allen Ziffern des Taschenrechners (gerechnet mit 15 Ziffern). Bei 5 wird
    aufgerundet; Aufgaben, deren Anzeige so nah an der Mitte liegt, dass die achte Ziffer entschiede, kommen nicht vor.
  - **Zehnerpotenz nur, wo nötig:** Ergebnisse stehen ohne Zehnerpotenz, außer eine ganze Zahl bräuchte Nullen am Ende
    (mehrdeutig) oder die Zahl ist sehr klein oder groß. Grundlagen und Vertiefung haben keine solchen Ergebnisse; im
    Klausurniveau ist „mehrdeutig“ ein eigener Fehler.
  - **Klausurniveau mit Zwischenergebnis:** Die Aufgabe nennt die Anzeige des Zwischenergebnisses (acht Ziffern), man
    rechnet selbst weiter; richtig ist das Ergebnis mit allen Ziffern (der Taschenrechner behält sie), „zu früh gerundet“
    ist die Rechnung mit dem schon gerundeten Zwischenergebnis. Werte, die zusammenpassen müssen (Würfel und Kugel aus einem
    echten Werkstoff, Sprint, Bremsweg, Fallversuch), stehen paarweise (`linked`), sonst entstünden Würfel mit 90 g/cm³
    oder Sprinter mit 25 m/s (Befund der unabhängigen Prüfung).
  - **Bild „Zahlenstrahl“ erst nach der Antwort:** Vorher verriete der Abstand der Striche die gefragte Stelle.
  - **Nummern der Fragen ab 1000** (Hunderterstelle = Stufe): Für die vier Bausteine zum Messen reicht der Platz unter 100
    je Stufe nicht mehr; der Test prüft jetzt die Hunderterstelle.
  - **Mehr Abwechslung bei der Temperatur:** Mit dem fünften Baustein bekam „Temperatur“ im Klausurniveau andere Nummern und
    nur noch 61 Formen unter 200 (Grenze 65). Darum acht neue Situationen in Kelvin und Fahrenheit (alle mit glatten Werten
    in Grad Celsius). Der Test zu 600 °C sucht die Aufgabe jetzt über die Situation statt über Nummern, die sich mit jedem
    neuen Baustein verschieben.
  - **Gezielt üben:** Seltene Fehler (Zehnerpotenz, zu früh gerundet, mehrdeutig, genaue Zahl, abgeschnitten) zieht der
    Erzeuger mit dem Fehler im Fokus so lange neu, bis er vorkommt, aber nur in Stufen, in denen das möglich ist.
  - **„Umrechnen ändert die Stellen nicht“ nur für Vorsätze** (Befund der Prüfung): Bei °C in K oder km/h in m/s stimmt
    das so nicht; Frage, Karte und Erklärung sagen jetzt „mit einem Vorsatz“.
- 16.11.2026: M5 Schritt 2a (Werkstoffkunde, Spur D: Engine für Zweistoffsysteme und Zustandsdiagramm zum Anfassen).
  Entscheidungen:
  - **Schritt 2 geteilt** in 2a (Engine, Bild, Lernkarten), 2b (Thema spielbar mit Ablesefragen) und 2c (Antippen und
    Beschriften), weil Sitzungen am Nutzungslimit abbrachen; jeder Teil lässt sich einzeln ausprobieren.
  - **Lernkarten vor dem Thema:** Der Ordner eines Themas, das noch „kommt bald“, steht unter den Lernkarten, sobald es
    Karten hat. So lässt sich das Diagramm zum Anfassen schon jetzt nutzen (Kapitel 5 läuft gerade in der Vorlesung).
  - **Linien als Zusammensetzung über der Temperatur** mit einer Wölbung, nicht als Polygon: So kennt die Engine zu jeder
    Temperatur die Enden der Konode exakt, und die Tests (lückenlos, Massenbilanz, Linienenden) gelten genau.
  - **Eckwerte der echten Systeme:** Ag-Cu nach der frei zugänglichen Bewertung von NIST (779 °C, 28,4 % Cu, Grenzen
    8,3 % Cu in Ag und 7,5 % Ag in Cu). Ältere Tabellen und docs/WERKSTOFFKUNDE.md nennen 28,1 %, 8,8 % und 8 %; die App
    fragt deshalb keine genauen Löslichkeiten echter Systeme ab. Bi-Cd: 146 °C und 40 % Cd (tec-science, DoITPoMS). Die
    Schmelztemperaturen von Bi und Cd (271 und 321 °C, CRC Handbook) stehen in einer kleinen Zusatztabelle in
    `materials.ts` mit Gegenprobe gegen tec-science, nicht in der Liste mit Dichten; Dichte und Abgleich mit PubChem folgen
    (der Abruf war in der automatischen Sitzung gesperrt).
  - **Zahlen aus vereinfachten Bildern:** Konode und Anteile mit Zahlen zeigen die Lernkarten nur an erfundenen Systemen;
    bei echten Systemen sind nur die Eckwerte echt, das Diagramm zum Anfassen sagt dort „Werte aus dem vereinfachten Bild
    abgelesen“. Unbeschriftete Diagramme für „Welcher Typ?“ kommen in 2b nur aus erfundenen Systemen.
  - **Schieberegler statt Ziehen** (wie im Plan), Startpunkt unter dem Namen des ersten Felds mit Schmelze und Kristallen,
    Namen der Felder über der Konode mit Rand in der Grundfarbe, damit sie lesbar bleiben.
- 16.11.2026: M11 Schritt 2a (Freischneiden, Stufen 1 und 2, Spur C). Entscheidungen:
  - **Schritt 2 geteilt** (wie 1b): 2a Tätigkeit mit den Bausteinen Lager; Seile, Rollen und Federn; glatte Berührung,
    Stufen 1 und 2 geführt mit Bildern als Antworten, „Lager lösen“; 2b Stufe 3 („Welcher Pfeil ist falsch?“ antippen) und
    der freie Modus „Pfeile setzen“; 2c Stufen 4 und 5 mit Gelenken und mehreren Teilen; 2d „Vom echten Ding zum Modell“ und
    die Lagerkraft-Aufgaben ab Stufe 3 mit dem Freischneiden vorweg. Grund: Die Sitzung davor brach mitten in Schritt 2 am
    Nutzungslimit ab, ohne etwas hochzuladen.
  - **Festlager immer dabei:** Wie bei den Lagerkräften ist ein Festlager als zweites Lager kein Baustein; jede Aufgabe übt
    genau einen Baustein, gemischt wird ab Stufe 3 (Kombiniert).
  - **Namen:** Federkraft $F_F$ (als Zug angesetzt wie eine Pendelstütze), glatte Berührung nach dem Punkt ($F_B$, „nur
    Druck“ steht in der Erklärung), Seil über die Rolle: $G$ in Seilrichtung, der Punkt am Seil heißt $C$. Lager von links nach
    rechts $A$, $B$ (wie bei den Lagerkräften seit 1b-1, also auch ein Festlager rechts als $B$).
  - **Bilder:** Aufgaben ohne Maßketten (es wird nichts gerechnet). Glatte Flächen tragen „glatt“, eine schräge glatte Fläche
    ist ein Keil mit dem Winkel unten, eine Kante ein schraffierter Klotz, die Feder ein Zickzack. Antworten der Stufe 1 sind
    Ausschnitte am Lager (zwei Spalten), ganze Freikörperbilder stehen am Handy untereinander (nebeneinander waren die Namen
    zu klein), am Laptop in zwei Spalten. Bilder werden nie über 1,35-fach vergrößert und nie über 320 px hoch (ein schräger
    Balken füllte sonst den ganzen Bildschirm); das gilt für alle ebenen Tragwerke.
  - **Nur gültige Modelle:** statisch bestimmt und nicht beinahe beweglich, ein Seil zieht, eine glatte Berührung drückt
    (nachgerechnet); eine schräge glatte Fläche steigt vom Teil weg an, sonst schnitte sie es.
  - **Falsche Bilder** nur aus typischen Fehlern, nie eine bloß umgedrehte Kraft eines Lagers, dessen Richtung man frei
    annehmen darf. Elf neue Fehler `tm-frei-…`; die falsche Wertigkeit hat einen eigenen Fehler, dessen Text erklärt, wie man
    zählt, ohne die Zahl zu verraten (Befund der unabhängigen Prüfung). Alle Antworten sind für Vorlesehilfen gleich neutral
    beschrieben (vorher verriet die Beschreibung die richtige).
  - **Lernkarten:** drei neue im Ordner „Technische Mechanik“ (Freischneiden, Lager und ihre Wertigkeit, glatte Berührung);
    beide Tätigkeiten teilen sich den Ordner, er trägt deshalb die Farbe des Gebiets.
  - **„Lager lösen“** am Freikörperbild des Ergebnisses (auch auf den Lernkarten): Die Lager verblassen, die Lagerkräfte
    wachsen an ihrer Stelle, zuletzt erscheinen die Namen; bei „Bewegung reduzieren“ ohne Animation.
- 16.11.2026: M11 Schritt 2b-1 (Freischneiden, Stufe 3, Spur C). Entscheidungen:
  - **Schritt 2b geteilt:** 2b-1 Stufe 3 mit „Welcher Pfeil ist falsch?“, 2b-2 der freie Modus „Pfeile setzen“ (Eingabe
    allgemein unter `src/ui/draw/`, auch für Physik). Grund: Schritt 2a allein brauchte fast drei Stunden, das Besetzt-Schild
    läuft nach drei Stunden ab.
  - **Stufe 3 „Kombiniert“:** zwei besondere Anschlüsse in einer Aufgabe (z. B. schräges Loslager und Seil über eine Rolle,
    oder drei einwertige Lager ohne Festlager: Loslager, schräges Loslager und Pendelstütze bzw. glatte Auflage, glatte schräge
    Fläche und Seil), dazu das Gewicht $G$ des Balkens (nie zusammen mit einem Seil über eine Rolle, dort heißt das Gewicht
    $G$). Eine Aufgabe hat einen Hauptbaustein und manchmal einen zweiten; sie kommt nur dran, wenn beide angekreuzt sind.
  - **Zwei Schritte:** erst „Welcher Pfeil ist falsch?“ im Freikörperbild (genau ein Pfeil ist falsch, aus einem typischen
    Fehler: falsche Richtung, Seil auf Druck, Kraft des Teils selbst, Moment an einem drehbaren Lager, Kraft am Seil über die
    Rolle senkrecht), dann den Anschluss richtig freischneiden (vier Ausschnitte, der gezeigte Fehler ist dabei). Nicht
    dabei: Fehler, bei denen etwas fehlt (nicht anzutippen), und „zwei Kräfte statt einer“ (dann hießen zwei Pfeile anders).
  - **Antippen im Bild** oder den Namen als Knopf wählen (Knöpfe in einem Raster, mindestens 44 px). Wer einen richtigen Pfeil
    wählt, liest, warum dieser stimmt, ohne dass der falsche verraten wird; diese Wahl hat keinen eigenen typischen Fehler
    (sie ist kein Fehler aus den Unterlagen), zählt aber als Fehlversuch. Der gefundene Pfeil wird rot.
  - **Keine Einspannung in Stufe 3:** Ihre typischen Fehler lassen etwas weg; es gäbe keinen falschen Pfeil an ihr, und die
    Antwort wäre immer dieselbe (Befund der unabhängigen Prüfung).
  - **Fehler am Festlager** (Moment an einem drehbaren Lager) übt die Lager: Die Aufgabe gehört dann auch zum Baustein „Lager“
    (Befund der unabhängigen Prüfung); nie mehr als zwei Bausteine.
  - **Bilder:** Ein Pfeil, der auf einem Teil läge, steht auf der anderen Seite des Punkts (dieselbe Kraft, einmal drückend,
    einmal ziehend gezeichnet; gilt für alle ebenen Tragwerke). Mitten auf einem Teil ist der falsche Pfeil nie einer längs des
    Teils. Schräge Kräfte halten in Stufe 3 1,5 m Abstand zu anderen Lasten, keine Last steht unter einem Seil nach oben oder
    unter der Rolle (in Stufe 2 kann sich eine schräge Kraft noch mit einer Nachbarlast kreuzen; das ändern hieße, alte
    Nummern gäben andere Aufgaben, darum später zusammen mit 2c). Beim Antippen liegen die Pfeile über den Namen: Ein Name, der
    auf einem anderen Pfeil steht, nimmt diesem das Antippen nicht weg.
- 16.11.2026: M13 Schritt 5a-1 (Tätigkeit „Funktionen“ mit dem Baustein „Umkehrfunktion“, Spur A). Entscheidungen:
  - **Schritt 5a geteilt** in 5a-1 (Tätigkeit mit dem Baustein „Umkehrfunktion“), 5a-2 (Klausuraufgabe „Umkehrfunktion“),
    5a-3 (Baustein „Definitionsbereich und Wertemenge“) und 5a-4 (Bild „Spiegeln“), weil der Schritt sehr groß ist. Die
    Klausuraufgabe kommt vor dem zweiten Baustein und dem Bild, weil der Klausurmodus Vorrang hat (wie bei 4b); die
    Umkehrfunktion zuerst, weil sie Definitionsbereich, Monotonie und Wertemenge schon enthält.
  - **Eigenes Gebiet „Funktionen“** (pink, zwischen Grundlagen und Differentialrechnung) mit der Id `funktionen-graphen`, weil
    Ids von Gebieten und Tätigkeiten verschieden sein müssen; die Tätigkeit heißt `funktionen`. Der Klausur-Überblick führt
    bei Aufgabe 3 schon mit „Bausteine üben“ zur Tätigkeit (Bild und Farbe dort jetzt pink).
  - **Intervalle mit nach außen gedrehten Klammern** ($\left]0, 2\right[$, $\left[1, \infty\right[$), wie auf den neueren
    Übungsblättern und in der Handschrift der Vorlesung; das Skript schreibt meist runde Klammern. Lücken als
    $\mathbb{R} \setminus \left\{2\right\}$ bzw. $\left]-2, \infty\right[ \setminus \left\{-1\right\}$, getrennte Teile mit $\cup$.
  - **Funktionen als Verkettung umkehrbarer Bausteine** statt über die Umstell-Engine: Die Umstell-Engine nimmt alle Buchstaben
    als positiv an; bei Umkehrfunktionen kann $y$ jedes Vorzeichen haben, und Definitions- und Wertebereich müssen exakt
    stimmen. Die Verkettung liefert beides aus denselben Bausteinen, der Rechenweg ist derselbe wie beim Umstellen (von
    außen nach innen).
  - **Stufen:** Monotonie als eigene Frage nur in Stufe 4 (wie in der Klausur „zeigen Sie, dass $f$ umkehrbar ist“); in
    Stufe 5 folgt die Wertemenge aus den Bedingungen beim Auflösen („Wertemenge über die Umkehrfunktion“ im Plan). Funktionen
    mit Parameter kommen mit der Klausuraufgabe (5a-2), weil die Grenzen dann vom Parameter abhängen.
  - **Frei nur die Umkehrfunktion eintippen**, jede gleichwertige Form zählt (geprüft an Stellen aus $W_f$); Definitions- und
    Wertebereich stehen danach beim Ergebnis. Eigene Tastatur mit dritter Wurzel.
  - **Nach der unabhängigen Prüfung** (10 000 Aufgaben nachgerechnet, Mathematik ohne Befund): zwei neue Fehler mit eigenem
    Text, „Durch den Nenner geteilt statt mit ihm malgenommen“ (vorher fälschlich „mal statt geteilt“) und „Nur die Werte eines
    Teils des Definitionsbereichs angegeben“ (vorher „ausgeschlossenen Wert übersehen“ auch bei fehlenden Intervallen); fehlt
    beim Definitionsbereich ein ganzes Stück, heißt der Fehler „Bedingung des Logarithmus vergessen“ (Ergebnis ℝ ohne die
    Polstellen); Monotonie-Erklärungen sagen bei einer Polstelle „auf jedem Teil“; kein „mal 1“ mehr in Tipps; der Text zu
    „Grenzwert als Wert genommen“ gilt nur für streng monotone Funktionen und nennt auch Polstellen.
- 16.11.2026: M13 Schritt 5a-2a (Klausuraufgabe „Umkehrfunktion“ ohne Parameter, Spur A). Entscheidungen:
  - **Schritt 5a-2 geteilt** in 5a-2a (ohne Parameter) und 5a-2b (mit Parameter wie in älteren Klausuren), weil Grenzen,
    Grenzwerte und Umkehrfunktion mit einem Buchstaben eine eigene Rechnung brauchen; die Aufgabe ohne Parameter ist so schon
    zum Üben da. Die Umkehrfunktion kam seit 2023 nicht mehr in der Klausur; der Klausur-Überblick zeigt das wie bisher.
  - **Teile wie in den Altklausuren**, ohne Skizze: Definitionsbereich, Verhalten an den Rändern, Monotonie und
    Umkehrbarkeit, Wertemenge, Umkehrfunktion, ihr Definitions- und Wertebereich. Ist $D_f$ bzw. $W_f$ ganz $\mathbb{R}$, fehlt
    der Teil (es gäbe zu wenige typische falsche Antworten). Die Frage zur Monotonie ist neutral („Untersuche $f$ auf
    Monotonie und Umkehrbarkeit“), sonst schieden die Antworten „Nein: …“ von vornherein aus (Befund der unabhängigen Prüfung).
  - **Ränder paarweise:** eine Frage zu den äußeren Rändern, eine je Lücke (links und rechts), je 1 Punkt; die Frage nennt die
    Stellen nicht (sie verriete den Definitionsbereich aus Teil a), die Antworten zeigen sie erst nach „Auf Papier gelöst“.
    Falsche Antworten: derselbe Denkfehler an beiden Rändern oder an einem; ein Fehler an einem Baustein, danach richtig
    weitergerechnet. Wo es den Fehler schon bei „Grenzwerte“ gibt, zählt er dort (gleicher Text, Lernkarte aus „Grenzwerte“);
    neu sind fünf Fehler `fkt-edge-…` und die Lernkarte „Verhalten an den Rändern“. Sie kommen bisher nur in der
    Klausuraufgabe vor; in die Tätigkeit kommen die Ränder mit Schritt 5a-3 („Wertemenge über die Ränder“).
  - **Folgefehler** bei Definitions- und Wertebereich von $f^{-1}$: richtig ist auch, was aus den eigenen Antworten zu $D_f$
    und $W_f$ folgt (die Frage ist erst dran, wenn beide beantwortet sind). Die Wertemenge zählt dagegen für sich (aus falschen
    Grenzwerten folgt oft keine sinnvolle Menge).
  - **Punkte:** je Frage 1, je Schritt beim Auflösen ½; die richtige Umkehrfunktion gibt den ganzen Teil. Zusammen 5,5 bis 9.
  - **Abwechslung:** Die Familien der Klausur haben wenige Formen; darum in der Tätigkeit (auch Stufe 4) Lücken auch bei
    $e^{-x}$ (bei $-\ln c$, die Engine schreibt $-\ln r$ als $\ln\frac{1}{r}$) und mit dem Nenner $b\,e^{x} - a$, Verschiebung
    in der Hälfte der Aufgaben. $\ln\frac{1}{n}$ heißt überall $-\ln n$.
  - **Eingetippte Umkehrfunktion:** Kehrwert und Spiegelbild von $f$ sind oft nur auf $D_f$ definiert; die App vergleicht sie
    jetzt auch dort (vorher blieb z. B. $-\frac{5}{\ln(x - 6)}$ unerkannt, auch im freien Modus der Tätigkeit). Passt eine
    Eingabe zu zwei Fehlern, zählt der der falschen Antwort, die die Frage zeigt.
  - **Nach der unabhängigen Prüfung** (12 000 Aufgaben nachgerechnet, alle Grenzwerte, Bereiche und Umkehrfunktionen ohne
    Befund): Bei „Wachstum falsch verglichen“ hat das falsche Unendlich jetzt das Vorzeichen des Bruchs (vorher bei negativem
    Faktor im Nenner manchmal das andere).
- 16.11.2026: M11 Schritt 2b-2 (Freischneiden frei: „Pfeile setzen“, Spur C). Entscheidungen:
  - **Leiste wie im Entwurf, je Anschluss eine Gruppe Kacheln** unter dem Bild, an jedem Anschluss dieselben Möglichkeiten:
    waagrecht, senkrecht, die schrägen Linien, die der Anschluss vorgibt („⊥ Gleitfläche“, „∥ Gleitfläche“, „∥ Seil“, „⊥ Seil“,
    „∥ Stütze“, „⊥ Feder“, „⊥ Fläche“, bei glatter Berührung auch „⊥ Balken“), und ein Moment. So verrät die Leiste nichts: An
    einem Festlager kann man auch ein Moment setzen, an einem Loslager auch zwei Kräfte, an einer Kante gibt es neben
    „⊥ Balken“ auch „∥ Balken“ (sonst wäre die eine schräge Kachel schon die Antwort; Befund der unabhängigen Prüfung). Kurze
    Wörter mit ⊥ und ∥ (als Formel gesetzt), weil ganze Sätze am Handy drei Zeilen je Anschluss bräuchten; die Vorlesehilfe
    liest sie aus („senkrecht zur Gleitfläche in B“).
  - **Antippen schaltet** wie die Orbital-Kästchen der Chemie (der Plan für Physik will dasselbe): Pfeil, umgedreht, weg.
    Erster Sinn nach oben bzw. nach rechts, beim Moment gegen den Uhrzeigersinn, also die positive Richtung wie im Skript.
    Bei Seil und glatter Berührung, wo die Richtung zählt, zeigt der erste Pfeil je Aufgabe zufällig in die eine oder die
    andere Richtung: Nach oben zuerst wäre dort fast immer schon richtig gewesen, und „zieht oder drückt?“ fiele weg (Befund
    der unabhängigen Prüfung).
  - **Das Bild zeigt jede Wahl sofort:** Pfeile blau auf der Seite des Lagers (dort, wo es war), damit ein Pfeil beim
    Umdrehen nicht springt (für beide Richtungen einer Linie dieselbe Seite, auch genau in der Mitte des Tragwerks); quer
    dazu außen am Ende des Teils, und nie auf dem Teil, wenn es eine andere Seite gibt. Lager, an
    denen schon ein Pfeil steht, nur noch blass und ohne ihre Beschriftung („glatt“, Winkel stießen sonst mit den Pfeilen
    zusammen). Der Ausschnitt rechnet alle möglichen Pfeile mit ein und bleibt beim Antippen gleich; die Namen der Punkte
    stehen wie im Bild der Aufgabe, außer dort könnte ein Pfeil stehen. Keine Winkel an den gesetzten Pfeilen (den zeigt das
    blasse Lager). Ein Pfeil, der auf einem Balken liegt (waagrecht an einem Lager mitten unter dem Balken), bekommt einen
    hellen Rand und seinen Namen neben sich; das gilt auch für die Freikörperbilder des geführten Modus.
  - **Prüfen je Anschluss** mit den Fehlern des geführten Modus (ohne „Lager stehen gelassen“: das Lager verschwindet von
    selbst, und „Wertigkeit“: hier wird nicht gezählt). Ein Anschluss ohne Pfeil ist „noch nicht fertig“ wie ein leeres
    Kästchen bei den Lagerkräften und zählt nicht als Fehler; rot umrandet sind nur die falschen Anschlüsse. Am Seil über
    die Rolle heißt nur ein Pfeil senkrecht nach unten „Seilkraft senkrecht angesetzt“, nach oben ist es eine falsche
    Richtung; bei drei Kräften an einem einwertigen Lager sagt ein Satz, dass es sogar drei sind (Befunde der unabhängigen
    Prüfung). Andersherum angenommene Lagerkräfte und Momente sind richtig; ein Satz sagt, dass ein negatives Ergebnis dann
    nur „andersherum“ heißt.
  - **Gemeinsame Teile nur ergänzt:** `FreeTask` hat `arrows`, `checkArrows`, `instruction` (Stufe 3 heißt geführt „Prüfe
    …“) und `solution` (Lösungsweg je Anschluss statt der geführten Schritte); der Katalog hat `freeHint`, damit die Wahl
    „Frei“ bei dieser Tätigkeit „Pfeile selbst setzen“ statt „Selbst eintippen“ sagt. Die Leiste liegt allgemein in
    `ui/draw/ArrowPalette.tsx`, das Bild liefert die Engine des Fachs (für Physik später ein eigenes).
- 16.11.2026: M13 Schritt 5a-2b (Klausuraufgabe „Umkehrfunktion“ mit Parameter, Spur A). Entscheidungen:
  - **Dieselbe Engine statt einer eigenen Rechnung:** Zahlen mit Parameter sind Brüche aus zwei linearen Ausdrücken im
    Parameter ($a$, $1 - a$, $\frac{a}{2}$, $\frac{3}{a}$); die Engine der Umkehrfunktion rechnet mit ihnen wie mit Brüchen.
    So gelten Rechenweg, typische Fehler, Texte, Folgefehler und Eintippen ohne doppelten Code auch mit Parameter. Ohne
    Parameter ändert sich nichts (Momentaufnahme von 1980 Aufgaben vor und nach dem Umbau gleich).
  - **Parameter immer größer als 0** ($a > 0$, $k > 0$), wie in den Aufgaben üblich und in der Angabe genannt. Funktionen, deren
    Aufbau vom Wert abhängt (eine Lücke nur für $a > 1$, eine Grenze $1 - a$, die mal links, mal rechts von 0 liegt), baut die
    Engine nicht: Jede Aufgabe wird beim Bauen für elf Werte ohne Parameter durchgerechnet und genau verglichen.
  - **Anteil gut ein Drittel:** sieben Familien mit Parameter je einmal neben den zwölf Einträgen ohne. Die Tätigkeit
    „Funktionen“ bekommt Aufgaben mit Parameter erst später (dort bräuchte auch der freie Modus die neue Taste; Stufe 4 „wie in
    der Klausur“ bleibt bis dahin ohne).
  - **Schreibweise:** Grenzen mit Parameter als ein Bruch ($\frac{3a - 4}{a}$, $\frac{a - 3}{3}$), so wie die Engine Brüche sonst
    schreibt; $\ln\frac{1}{a}$ heißt $-\ln a$. Die Erklärungen sagen „wegen $a > 0$“ nur dort, wo das Vorzeichen des Parameters
    über das Ergebnis entscheidet (Richtung, Pol).
  - **Keine neuen Fehlerregeln:** Die typischen Fehler mit Parameter sind dieselben wie mit Zahlen (Vorzeichen der Stelle,
    $e^{x} = a$ ohne $\ln$, malgenommen statt geteilt, Verschiebung vergessen). Neu ist die Lernkarte „Funktionen mit Parameter“.
  - **Eintippen:** Eine Umkehrfunktion zählt nur, wenn sie für vier Werte des Parameters stimmt; wer eine Zahl statt des
    Buchstabens einsetzt, bekommt den Hinweis, mit dem Buchstaben zu rechnen.
  - **Nach der unabhängigen Prüfung** (1103 Aufgaben mit Parameter, 12 bis 20 Werte je Aufgabe, ohne Befund in Mathematik,
    Erklärungen und Eintippen): „$D_{f^{-1}} = \mathbb{R}$, aus der Formel bestimmt“ als falsche Antwort nur noch, wenn die Formel
    der Umkehrfunktion wirklich überall definiert ist (vorher fehlte sie manchmal an einer Stelle, die das grobe Raster
    übersprang; betraf auch ältere Familien).
- 17.11.2026: M11 Schritt 2c-1 (Freischneiden Stufe 4: zwei Teile mit Gelenk, Spur C). Entscheidungen:
  - **Schritt 2c geteilt:** 2c-1 Stufe 4 geführt, 2c-2 Stufe 5 (drei Teile, Walzen aufeinander, Leiter mit Seil), 2c-3 der
    freie Modus „Pfeile setzen“ an mehreren Teilen. Alles zusammen wäre für eine Sitzung zu groß gewesen. Bis 2c-3 steht in
    Stufe 4 im Katalog `free: false`: „Frei“ geht dort geführt weiter.
  - **Drei Schritte wie im Skript:** erst das Freikörperbild des ganzen Tragwerks (das Gelenk bleibt zu; der Fehler
    „Gelenkkräfte eingezeichnet“ ist immer unter den falschen Bildern), dann „Im Gelenk trennen“ (am einen Teil sind die
    Gelenkkräfte gegeben, gesucht die am anderen), dann das Bild der getrennten Teile. Die Erklärung des ersten Schritts zählt
    vier Unbekannte gegen drei Gleichungen: Darum trennt man im Gelenk.
  - **Namen:** Gelenk $G$, Gelenkkräfte $F_{Gx}$, $F_{Gy}$ (docs/MECHANIK.md), an beiden Teilen gleich benannt. Weil $G$ das
    Gelenk ist, gibt es in Stufe 4 kein Gewicht $G$ und kein Seil über eine Rolle (dessen Gewicht heißt $G$).
  - **Richtung der Gelenkkräfte:** An einem Teil zeigen sie in positive Achsrichtung, am anderen entgegengesetzt; welcher Teil,
    wählt der Zufall je Aufgabe, und dieselbe Wahl gilt im zweiten und dritten Schritt und am Ergebnis. Die andere, ebenso
    richtige Wahl kommt nie als falsche Antwort vor (ein Test prüft das).
  - **Gestalten:** Gelenkträger (mit Einspannung; auf drei Lagern; ein Teil im Festlager, der im Gelenk am anderen hängt),
    Dreigelenkrahmen und -bogen auf zwei Festlagern, eingespannter Mast mit angehängtem Balken oder schrägem Stab. Statisch
    bestimmt geprüft mit sechs Gleichungen; „beinahe beweglich“ heißt ein Maß unter 0,005 (die Determinante nach Normieren;
    Gelenkträger auf senkrechten Lagern liegen bauartbedingt bei 0,01 bis 0,06, die anderen über 0,05, ein bewegliches
    Tragwerk bei 0).
  - **Bausteine:** Jede Aufgabe der Stufe 4 hat „Gelenke und mehrere Teile“, dazu die Bausteine ihrer besonderen Lager
    (Einspannung, Pendelstütze und schräges Loslager: Lager; Seil und Feder; glatte Flächen); Fest- und einfaches Loslager
    zählen wie bisher nicht. Mit Einspannung sind es manchmal drei Bausteine (etwa Einspannung und Seil). Neue Gruppe „Mehrere
    Teile“ (für 2d und später auch die Lagerkräfte mit Gelenk).
  - **Bilder:** Das Gelenk ist ein kleiner Kreis über den Stäben. Im Bild der getrennten Teile ist der rechte Teil so weit
    verschoben, dass zwei waagrechte Gelenkkräfte in der Lücke Platz haben (mindestens 90 Bildpunkte, berechnet mit demselben
    Maßstab wie das Bild, `figureScale`); ihre Namen stehen neben dem Pfeil statt dahinter, auf einem schrägen Stab auf der
    anderen Seite. Antworten mit zwei Teilen dürfen größer sein (bis 200 statt 150 Bildpunkte hoch), Lasten halten mehr
    Abstand (Gelenk 1,5 m, Einspannung 1,5 m, Festlager 1,25 m, sonst 1 m), schräge Kräfte nur auf Stäben ab 3,5 m.
  - **Stufen 1 und 2:** Schräge Kräfte halten jetzt auch dort 1,5 m Abstand zu anderen Lasten (vorher kreuzten sich die Pfeile
    manchmal). Betroffen waren etwa 6 % der Nummern in Stufe 1 und 17 % in Stufe 2; nur sie zeigen jetzt eine andere Aufgabe.
  - **Nach der unabhängigen Prüfung** (ohne Befund in der Mechanik, 2400 Aufgaben nachgerechnet): Der Satz „Sie heißen gleich,
    weil es dieselben Kräfte sind“ heißt jetzt „weil sie zu derselben Wechselwirkung gehören: gleicher Betrag, entgegengesetzte
    Richtung“ (er widersprach sonst dem „gegengleich“); zwei Browser-Prüfungen, die nicht scheitern konnten, prüfen jetzt den
    Text der Rückmeldung und die Zahl der Pfeile.
- 17.11.2026: M13 Schritt 5a-3 (Baustein „Definitionsbereich und Wertemenge“, Spur A). Entscheidungen:
  - **Zwei Arten von Aufgaben in einem Baustein:** Definitionsbereich aus einem Baukasten von Teilen mit Bedingungen (gut die
    Hälfte, 60 %) und Wertemenge an den Funktionen der Umkehrfunktion (40 %, dieselben Familien, nur Definitionsbereich und
    Wertemenge; Stufe 4 mit den Grenzwerten an den Rändern wie in der Klausuraufgabe, Stufe 5 über die Umkehrfunktion). So
    entsteht für die Wertemenge kein zweiter Rechenweg, und Rechenweg, Fehler und Texte der Umkehrfunktion gelten weiter.
  - **Rechenweg wie in den Unterlagen:** Bedingungen aufschreiben, jede Ungleichung einzeln lösen (nur, wenn es dafür mindestens
    zwei typische Fehler gibt; sonst steht die Lösung in der Erklärung), schneiden. Bei nur einer Bedingung: welche Bedingung,
    dann gleich $D_f$. Ungleichungen löst die Engine exakt über das Vorzeichenschema; quadratische nur mit rationalen
    Nullstellen, Brüche aus zwei linearen Termen; mit e und ln nur, wo die Grenze $\ln c$ oder $e^{k}$ heißt.
  - **Bild „Bedingungen auf der Zahlengerade“:** je Bedingung eine Zeile mit ihrer Lösung, darunter $D_f$; die Stellen in
    gleichen Abständen wie beim Vorzeichenschema (nicht maßstäblich), gefüllter Punkt gehört dazu, leerer nicht. Es erscheint
    beim Ergebnis und auf den Lernkarten; zur Wertemenge kommt das Bild mit Schritt 5a-4 (Balken an den Achsen).
  - **Im freien Modus geführt:** Mengen eintippen gibt es noch nicht; Aufgaben dieses Bausteins laufen im freien Modus wie
    Wissensfragen in Chemie im geführten Bildschirm (`hasFreeTask`). Ein Eingabefeld für Mengen (Intervalle oder Zahlengerade
    zum Antippen) wäre ein eigener Schritt, vorgemerkt nach M13.
  - **Nummer 70 für den Baustein:** Spur A nimmt neue Bausteinnummern ab 70, damit sie sich beim Zusammenführen nicht mit
    neuen Nummern anderer Spuren überschneiden (62 musste schon einmal ausweichen).
  - **Nach der unabhängigen Prüfung** (10 000 Aufgaben, Mathematik ohne Befund): Beim Logarithmus eines Betrags und bei
    Ungleichungen mit $e^{x}$ hießen Fehler „Nullstelle des Nenners“, obwohl dort kein Nenner steht (jetzt „Grenze mit falschem
    Vorzeichen“, der Text zu $e^{x} = c$ gilt auch für Ungleichungen); bei $\sqrt{1 - \ln x}$ und $\ln(2 - \sqrt{x})$ waren zwei
    „falsche“ Listen von Bedingungen gleichwertig zur richtigen (jetzt gilt die Lösung nur, wo $\ln x$ bzw. $\sqrt{x}$ existiert:
    $0 < x \le e$); beim Schneiden trug ein Fehler, der dasselbe ergibt wie „Bedingung vergessen“, einen anderen Namen; Tests
    prüfen jetzt die Bedeutung der Listen und die Wertemenge an Werten der Funktion.
- 17.11.2026: M5 Schritt 2b-1 (Werkstoffkunde, Spur D: Thema „Zustandsdiagramme lesen“ spielbar mit Ableseaufgaben).
  Entscheidungen:
  - **Schritt 2b geteilt** in 2b-1 (Ableseaufgaben aus der Engine, erste 25 Wissensfragen, Thema spielbar) und 2b-2
    (Wissensfragen auf mindestens 15 je Stufe, Erstarrungsintervall auf Klausurniveau), damit jeder Teil sicher in eine
    automatische Sitzung passt. Bis dahin prüft der Test mindestens acht Fragen je Stufe.
  - **Jede zweite Aufgabe eine Ableseaufgabe** (sonst in Werkstoffkunde jede vierte Rechnung): Ablesen am Diagramm ist der Kern
    der Klausuraufgabe zu Kapitel 5, und die Engine erzeugt dafür beliebig viele verschiedene Aufgaben (`WK_CALC_SHARES`).
  - **Sieben Arten von Ableseaufgaben:** Kurzname (Grundlagen), Typ erkennen (Grundlagen; Vertiefung mit „Woran erkennst du
    das?“), Feld ablesen (Grundlagen im beschrifteten Diagramm über die Achsen, Vertiefung im unbeschrifteten mit Punkt),
    Temperatur von Beginn oder Ende der Erstarrung (Grundlagen), Linie benennen (Vertiefung, Linie dick hervorgehoben), Konode
    (Vertiefung mit Punkt; Klausurniveau ohne Namen, erst das Feld, dann beide Enden), Abkühlkurve in Worten (Vertiefung mit
    Namen, Klausurniveau ohne) und „Deuten“ wie auf dem Aufgabenblatt (Klausurniveau: Typ, Feld, dann Konode oder Abkühlkurve).
  - **Nur erfundene Systeme** in Ableseaufgaben (Regeln §3): Echte Systeme verraten ihren Typ über den Namen, und an ihren
    vereinfachten Linien abgelesene Werte wären nicht echt. Dafür gibt es je Typ ein drittes erfundenes System (15 statt 10).
  - **Sicher ablesbar:** Punkte, die man über die Achsen sucht, liegen mindestens 5 % und 6 % der Temperaturspanne von jeder
    Linie entfernt, eingezeichnete Punkte 2,5 % und 3 %. Antworten zum Auswählen liegen mindestens einen Strich der Achse
    auseinander (10 % bzw. ein Temperaturstrich, Regeln §6); Werte an gebogenen Linien heißen „etwa“ und sind auf ganze Prozent
    bzw. 10 °C gerundet. Abkühlkurven nur für Legierungen, deren Knicke und Haltepunkte im Bild weit genug auseinanderliegen,
    nicht knapp neben besonderen Zusammensetzungen (genau eutektisch schon).
  - **Antworten als Zeichen** ($S + \alpha$) mit dem Namen in einer Zusatzzeile, wie im beschrifteten Bild; Abkühlkurven als
    Folge „Knick → Haltepunkt“. „Soliduslinie“ ist bei einer Waagrechten nie eine falsche Antwort (Regeln §4).
  - **29 Ablesefehler** mit Katalogbeispiel (Katalog in PLAN-M5), je falsch gewähltem Typ und je falsch gewählter Linie ein
    eigener, damit „Warum ist das falsch?“ genau das Merkmal des gewählten Typs bzw. der gewählten Linie erklärt.
  - **Vorlesehilfe:** Im unbeschrifteten Diagramm nennt die Beschreibung des Bilds das Feld des Punkts nicht mehr (sie verriet
    sonst die Antwort).
- 18.11.2026: Wieder manuell statt geplanter Aufgaben (Nutzer). Zählung der übernommenen Bauschritte: manuell
  (12. bis 14.11.) etwa 12 pro Tag mit Tests des Nutzers dazwischen; automatisch (15.11. 16 Uhr bis 17.11. 4:30 Uhr)
  28 Schritte in 36 Stunden in vier Fächern, dann war das Kontingent leer und 33 Stunden lang geschah nichts, im Mittel
  also etwa 10 pro Tag. Mindestens vier Läufe brachen mitten im Schritt am Limit ab (nichts gespeichert), dazu über 100
  Leerläufe „besetzt, Ende“. Die geplanten Aufgaben bleiben ausgeschaltet (nicht gelöscht, sonst wären ihre Sitzungen
  weg). Spuren, Pläne, Besetzt-Schild und die schnelle Prüfung bei GitHub bleiben.
- 18.11.2026: M13 Schritt 5a-4 (Bild „Spiegeln“, Spur A). Entscheidungen:
  - **Spiegeln als Umklappen:** Eine Kopie des Graphen klappt um die Winkelhalbierende wie ein Blatt Papier (jeder Punkt wandert
    senkrecht über die Gerade, in der Mitte liegt alles auf $y = x$); das Original bleibt blau stehen, die Kopie wird violett
    zu $f^{-1}$. So sieht man zugleich, dass $f^{-1}$ das Spiegelbild ist und dass aus $(a \mid b)$ der Punkt $(b \mid a)$ wird
    ($P$ wandert sichtbar zu $P'$).
  - **Die Balken klappen mit:** $D_f$ (blaugrün) und $W_f$ (orange) behalten ihre Farbe und liegen nach dem Spiegeln an der
    anderen Achse; die Namen wechseln zu $D_{f^{-1}}$ und $W_{f^{-1}}$. Kopien der Balken wären übereinander zu liegen
    gekommen.
  - **Quadrat mit gleichem Maßstab** beim Spiegeln (sonst wäre das Spiegelbild schief); bei Aufgaben zur Wertemenge eigener
    Maßstab je Achse, die Höhe folgt $W_f$ und der Kurve, damit kleine Wertemengen wie $\left]0, \frac{6}{5}\right[$ groß zu sehen
    sind.
  - **Enden und Asymptoten exakt aus den monotonen Stücken** der Engine statt aus Kommazahlen: Numerisch sah $\ln$ am Rand wie
    ein Ende aus und $\frac{1}{\ln(x + 2)}$ endete bei $-0{,}04$ statt bei $0$.
  - **Freier Modus:** das Bild erst nach einer richtigen Antwort und am Ende des Lösungswegs, ohne die eigene Eingabe als Kurve
    (das wäre ein eigener Schritt wie beim Ableiten). Funktionen mit Parameter bekommen kein Bild (gibt es nur in der
    Klausuraufgabe; der Graph hinge vom Wert des Parameters ab). Die Klausuraufgabe selbst zeigt das Bild nicht.
  - **Nach der unabhängigen Prüfung** (5000 Aufgaben zur Umkehrfunktion, 3000 zur Wertemenge; Mathematik der Enden, Asymptoten,
    Balken und des Spiegelbilds ohne Befund): Der Ausschnitt muss jetzt jedes Stück von $D_f$ zeigen (vorher fehlte in etwa 2 %
    der Aufgaben auf Stufe 4 und 5 ein Ast, der Balken von $W_f$ stand ohne Kurve da). Die Kurve läuft an offenen Rändern bis zur
    letzten Kommazahl davor und dann senkrecht weiter bis zum Grenzwert bzw. über den Bildrand (vorher endete $\ln$ mitten im Bild,
    $\frac{1}{\ln}$ vor dem leeren Punkt); dieser letzte Strich liegt weniger als eine Kommazahl-Stelle neben der Kurve. Bei der
    Wertemenge zählt für die Höhe auch die Mitte jedes Stücks. Name $f$ nicht mehr auf $P$, einem Ende oder einer Asymptote.
- 18.11.2026: Neue Namen in Mathe nach Skript und Lehrbuch (Nutzer): Gebiete „Algebra“ (statt „Grundlagen“) und „Lineare
  Algebra“ (statt „Vektoren und Matrizen“), Tätigkeiten „Terme umformen“ (statt „Vereinfachen“) und „Gleichungen lösen“
  (statt „Gleichungen umstellen“). „Terme umformen“ bekommt Themen zum Ankreuzen (Potenz-, Wurzel-, Logarithmengesetze,
  Brüche, Ausklammern, Zerlegen …), damit man gezielt Algebra üben kann; gebaut als M13 Schritt 5c nach 5b (M6 Schritt 6
  vorgezogen). Geraden, Parabeln und Polynomfunktionen für Einsteiger (mit „Funktionsterm aus Punkten“, Interpolation)
  kommen nach den Klausuren in M9; sie sind kein Klausurstoff.
- 18.11.2026: Neuer Meilenstein M14 (Nutzer, „sehr wichtig“, nach den Klausuren): die ganze App nach dem Schema von Chemie
  (Gebiete, viele kleinere Themen, Unterthemen zum Ankreuzen, Mischen, Klausur-Karte) und mit genauen Fachbegriffen, damit
  jemand mit Mathe-Studium sofort findet, was er sucht. Vorher nur die Umbenennungen aus M13 Schritt 5c.
- 18.11.2026: Skizze der Mathe-Struktur für M14 formal berichtigt (docs/PLAN-M14.md): eigenes Gebiet „Grenzwerte und
  Stetigkeit“ (L’Hospital bleibt in der Differentialrechnung), „Grundlagen“ nur noch für Mengen, Summenzeichen und
  Trigonometrie, Gebiet „Lineare Algebra und analytische Geometrie“ (auch schon für die Umbenennung in M13 Schritt 5c).
  Ableitungsregeln gehören zur Differentialrechnung, nicht zur Algebra.
- 18.11.2026: M13 Schritt 5b-1 (Baustein „Graph ablesen“, Spur A). Entscheidungen:
  - **Schritt 5b geteilt** wie 5a: 5b-1 Baustein mit fünf Stufen, 5b-2 Klausuraufgabe, 5b-3 Bild „Kurve aufbauen“. Die
    Klausuraufgabe baut auf den Schritten des Bausteins auf; das Bild zum Abspielen ist eigene Zeichenarbeit.
  - **Eindeutige Antworten:** $A > 0$, $\omega > 0$ und $-\pi < \varphi \le \pi$ stehen unter der Formel; die Laufzeitdifferenz
    kommt vom Hochpunkt (Kosinus) bzw. steigenden Durchgang durch die Ruhelage (Sinus) mit $-\frac{T}{2} \le x_0 < \frac{T}{2}$. Im
    freien Modus zählt aber jeder gleichwertige Wert ($\varphi + 2\pi$, $\frac{\varphi}{\omega} + T$).
  - **Gitter aus der Periode:** Ein Kästchen ist $\frac{T}{k}$ breit ($k$ = 4, 6, 8 oder 12) und $\varphi$ ein Vielfaches von
    $\frac{2\pi}{k}$, so liegen alle Punkte zum Ablesen auf Gitterlinien; der Satz unter dem Bild nennt die Breite eines
    Kästchens, weil nicht jede Linie eine Zahl trägt. Zahlen an den Achsen mit $\pi$ als kleine Brüche in KaTeX.
  - **Auch ganzzahlige $x$-Achse** (etwa jede vierte Aufgabe ab Stufe 2, $\omega = \frac{\pi}{4}$, $T = 8$): Die Klausur nimmt immer
    Vielfache von $\pi$, aber so unterscheiden sich die Aufgaben nicht nur in den Zahlen, und es übt die Rechnung
    $\omega = \frac{2\pi}{T}$ mit $\pi$ im Ergebnis.
  - **Arkustangens** mit $b = \frac{m\pi}{4}$ und halben oder ganzen $r$: So liegen Asymptoten und Mitte auf einem Gitter in
    Vielfachen von $\frac{\pi}{4}$. Ab Stufe 3, weil er in der Klausur seltener kommt. $r \cdot 2^{ax} + b$ (einmal in 16
    Klausuren) kommt erst mit der Klausuraufgabe.
  - **Freier Modus mit Kästchen** für die gefragten Werte (wie die Klausur fragt), nicht die ganze Funktion zum Eintippen;
    Folgefehler zählen nicht doppelt.
  - **Neuer typischer Fehler „Amplitude negativ angegeben“:** Ohne ihn hatte die Frage nach der Amplitude bei Ruhelage 0 zu
    wenige falsche Antworten, und die Falle der Klausur „Ruhelage 0“ kam nie vor (beim Testen bemerkt).
  - **Nach der unabhängigen Prüfung** (20 000 Aufgaben; Mathematik, falsche Antworten, Gitter und freier Modus ohne Befund): Beim
    Wechsel vom Kosinus zum Sinus heißt es jetzt richtig „Der Sinus erreicht seinen Hochpunkt eine Viertelperiode nach dem
    Kosinus“; die kurze Erklärung zu $\psi$ nennt das Umrechnen um $2\pi$; das Ergebnis-Bild zeigt die Periode auch bei Sinus-Aufgaben
    (Tiefpunkte wurden dort nicht gefunden) und die Amplitude nicht mehr am Bildrand.
- 18.11.2026: M13 Schritt 5b-2a (Klausuraufgabe „Graph ablesen“, Spur A). Entscheidungen:
  - **Schritt 5b-2 geteilt:** 5b-2a Kosinus, Sinus ohne Form und Arkustangens (alles mit den Schritten des Bausteins), 5b-2b
    $r \cdot 2^{ax} + b$ als $c\,e^{kx} + d$. Die Exponentialfunktion braucht neue Rechenteile (Werte mit $\ln 2$, eigenes Bild,
    eigene typische Fehler), und sie soll auch im Baustein der Tätigkeit vorkommen, damit „Bausteine üben“ sie übt.
  - **Arten öfter als in den Altklausuren:** Kosinus 6 : Sinus ohne Form 1 : Arkustangens 1 (Klausur 10 : 1 : 1). Bei 10 : 1 : 1
    sähe man die seltenen Arten beim Üben kaum; die Probeklausur nimmt später dieselbe Liste.
  - **Punkte:** Kosinus 4 (½ für Ruhelage, Amplitude, Kreisfrequenz und Phasenwinkel, 1 für Periode und Laufzeitdifferenz,
    weil man dort zwei Stellen ablesen und begründen muss), Sinus ohne Form 5 (dazu 1 für die Funktionsgleichung), Arkustangens 3;
    so liegt alles in der Spanne der Altklausuren (3 bis 5).
  - **„Begründe jeden Wert am Graphen“** steht als Hinweis auf dem Blatt; die Antworten nennen nur den Wert (mit Begründung
    würden sie den Weg verraten), die Begründung steht im Lösungsweg.
  - **Sinus ohne Form:** Die Fragen gehen über die Sinusform (die Frage zur Laufzeitdifferenz nennt sie), aber eingetippt zählt
    jede Funktionsgleichung mit derselben Kurve, auch als Kosinus; erkannt werden die typischen Fehler (um $\varphi$ statt
    $\frac{\varphi}{\omega}$ verschoben, falsche Richtung, Bezugspunkt von Sinus und Kosinus verwechselt, Ruhelage vergessen,
    geteilt statt malgenommen).
  - **Graph auf dem Aufgabenblatt** als neues Feld `graph` der Klausuraufgabe (allgemein, auch für spätere Aufgaben wie
    Tangenten oder Kurvendiskussion); nach der Abgabe dasselbe Bild mit den Maßen wie beim Ergebnis in der Tätigkeit.
- 18.11.2026: M13 Schritt 5b-2b ($r \cdot 2^{ax} + b$ ablesen, Spur A). Entscheidungen:
  - **Ablesen über den Abstand zur Asymptote:** $b$ an der Asymptote, $r = f(0) - b$, $a = \frac{1}{x_1}$ an der Stelle $x_1$, an der
    der Abstand doppelt so groß ist wie bei $x = 0$ (bei fallenden Graphen links von 0, mit dem Satz, dass er sich nach rechts
    halbiert). Diese Stelle und $(0 \mid r + b)$ liegen immer auf dem Gitter; $\lvert a\rvert$ nur $1, 2, \frac{1}{2}, \frac{1}{3}$.
  - **$b \ne 0$:** Die Asymptote liegt nie auf der $x$-Achse; so ist „$b = 0$“ (wie bei $2^{x}$) immer eine Falle.
  - **Anteile:** Stufe 3 unverändert; Stufe 4 und 5 Arkustangens 25 % (vorher 30 %), Exponentialfunktion 20 %, Rest Schwingungen.
    Klausuraufgabe: einmal unter neun Arten (in den Altklausuren einmal unter 13), damit sie beim Üben vorkommt.
  - **Werte mit $\ln 2$:** `PV` bekommt eine Potenz von $\ln 2$ (−1, 0, 1) wie die von $\pi$; so rechnen Folgefehler und falsche
    Antworten ($\frac{a}{\ln 2}$, $\frac{\ln 2}{a}$) exakt. $kx$ steht als $x\ln 2$ bzw. $\frac{\ln 2}{3}x$ da, nie als `\ln 2 x` (hieße $\ln(2x)$).
  - **Klausur: 5 Punkte** (a) $b$, $r$, $a$ je 1; b) $k$ 1, Gleichung 1). Die Gleichung noch mit der Basis 2 ist die richtige Kurve,
    aber nicht umgeschrieben: „nicht fertig“, halbe Punkte.
  - **Neuer typischer Fehler „Faktor pro Einheit statt $a$“** ($2^{a}$ statt $a$): Ohne ihn hätte die Frage nach $a$ bei $\lvert a\rvert = 1$
    zu wenige falsche Antworten ($\frac{1}{a} = a$). „$f$ verdoppelt statt des Abstands“ kommt nur, wo die Stelle auf dem Gitter liegt.
  - **Nach der unabhängigen Prüfung** (6000 Aufgaben, 6000 im freien Modus, 460 Klausuraufgaben; Mathematik ohne Befund): Die
    Gleichung mit der Basis 2 gibt jetzt halbe Punkte (vorher 0), „Faktor pro Einheit“ verrät das Ergebnis nicht mehr, die Texte
    zu „$\ln 2$ vergessen“ und „$\ln 2$ durch $a$ geteilt“ gelten auch für fallende Graphen, eigene Werte mit $\ln 2$ bleiben in der
    Gleichung erhalten, und unter dem Bild steht „die Strecke von $x = 0$ bis $x = \frac{1}{a}$“.
- 18.11.2026: M13 Schritt 5b-3 (Bild „Kurve aufbauen“, Spur A). Entscheidungen:
  - **Kein zweites Bild:** „Kurve aufbauen“ ist ein Knopf im Ergebnis-Bild mit den Maßen. Zwei Bilder derselben Kurve stünden am
    Handy untereinander; so gibt es das Aufbauen überall, wo das Ergebnis-Bild steht, auch nach der Abgabe der Klausuraufgabe.
  - **Reihenfolge** $A$, $\omega$, $\frac{\varphi}{\omega}$, $b$ (wie im Plan: strecken, stauchen, verschieben, heben). Stauchen vor dem
    Verschieben ist nötig, sonst wäre die Verschiebung nicht $\frac{\varphi}{\omega}$; genau daran hängt der typische Fehler.
  - **Sinusform aus $\sin x$:** Die Aufgabe nennt die Sinusform, also baut das Bild aus $\sin x$ auf (nicht aus $\cos x$ mit einer
    zusätzlichen Verschiebung um $\frac{\pi}{2}$, die in der Aufgabe nicht vorkommt).
  - **Nur Schwingungen:** Arkustangens und $r \cdot 2^{ax} + b$ bekommen keinen Aufbau (nicht im Plan); die Technik
    ($A \cdot g(\omega(x + s)) + b$) ließe sich später für sie nutzen.
  - **Ausschnitt beim Aufbau:** Das Ergebnis-Bild bleibt wie die Aufgabe; nur während des Aufbaus wächst die Höhe (in einer halben
    Sekunde), damit $\cos x$ und jede Stufe ganz zu sehen sind, und geht am Ende zurück.
  - **Typischer Fehler nur, wo man ihn sieht:** ab einem Achtel Periode Versatz zwischen roter und richtiger Kurve (bei $\varphi = 0$
    oder $\omega = 1$ gibt es ihn nicht); das ist etwa die Hälfte der Schwingungen. Bei $\pi$ in $\omega$ steht die rote Gleichung
    nur in der Form mit Klammer (ausmultipliziert käme $\pi^2$).
  - **Dauer:** je Stufe 1,3 s Übergang und 1 s Halt, zusammen höchstens gut 11 s; die Liste der Stufen bleibt danach stehen, damit
    man den Weg in Ruhe nachlesen kann.
- 18.11.2026: M13 Schritt 5c-1 (neue Namen, „Terme umformen“ mit Bausteinen, Spur A). Entscheidungen:
  - **Gebiet „Lineare Algebra und analytische Geometrie“** (wie in der berichtigten Skizze für M14), nicht nur „Lineare Algebra“.
    Die Lernkarten-Ordner heißen wie die Tätigkeiten („Terme umformen“, „Gleichungen lösen“). Die Gruppe „Grundlagen“ auf der Seite
    „Gleichungen lösen“ bleibt bis M14 (sie gehört zur Seite, nicht zu den Gebieten).
  - **Bausteine für die Aufgaben, die es gibt** (wie M6 Schritt 3 beim Umstellen): abgelesen an der Aufgabe, Nummern und Aufgaben
    unverändert, Verzeichnis der Nummern 1 bis N je Stufe. Neue Aufgaben je Baustein gehören nicht zu 5c-1.
  - **Eine Leiter für die Terme:** Zahlenbrüche, Buchstaben in Produkten, Ausklammern und binomische Formeln, Zerlegen; je Aufgabe nur
    der höchste. Sonst hätte „nur Zerlegen“ kaum Aufgaben (fast jede Aufgabe zum Zerlegen hat auch eine binomische Formel), und wer
    zerlegt, klammert ohnehin aus. Der Zusatz unter „Zerlegen“ sagt das. Brüche, deren Zähler und Nenner nur Produkte sind, zählen
    als „Buchstaben in Produkten“, auch in einer Summe wie $1 + \frac{1}{x}$ (Hauptnenner ist Handwerkszeug).
  - **Vorlagen mit eigenem Stoff** (Partialbrüche, Grenzwerte, Teleskopsummen, komplexe Zahlen, Differenzenquotienten, dritte
    Potenzen, Wurzeln, Winkel- und Hyperbelfunktionen) haben nur ihren Baustein, ohne die Leiter: Was erst beim Lösen entsteht,
    gehört zu ihm (wie beim Umstellen). Was in der Aufgabe sichtbar ist, zählt aber mit: Doppelbrüche und andere Funktionen
    (Differenzenquotient von $\sqrt{x}$ braucht „Wurzeln“). Die Vorlage „e und ln“ gilt als Vorlage von „e-Funktion und Logarithmus“
    (wie die der Winkel- und Hyperbelfunktionen: Ausklammern und Zerlegen in Gruppen gehören dazu); steht dort $\sin x$ oder $\cos x$,
    kommt „Winkelfunktionen“ dazu.
  - **Dritte Potenzen auch in gemischten Aufgaben** (nach der unabhängigen Prüfung): Eine Summe oder Differenz zweier dritter Potenzen
    wie $x^3 - 27$ bringt „Dritte Potenzen“ und zählt in der Leiter wie eine binomische Formel (sonst stünde sie unter „Zerlegen“, das
    laut Zusatz anderes meint).
  - **„e-Funktion und Logarithmus“ als ein Baustein** wie in der Tabelle in docs/PLAN-M6.md (in Bruchaufgaben stehen $e^x$ und
    $\ln x$ wie Buchstaben da; die Gesetze kommen mit 5c-3).
  - **Ziehen ohne Gewicht je Baustein:** jede passende Nummer des Verzeichnisses gleich oft, damit die abgestimmte Mischung der
    Vorlagen bleibt (gleich oft je Baustein brächte z. B. die Hyperbelfunktionen mit ihren 12 Formen viel zu oft). Passt jede
    Kombination der Stufe zur Auswahl, wie bisher eine beliebige Nummer (geprüft, ob sie wirklich nur angekreuzte hat).
  - **Stufen behalten ihren Stoff** und heißen kurz danach (Zahlen, Produkte, Summen, Zerlegen, Profi) statt Einstieg bis Profi: Die
    Namen der anderen Tätigkeiten beschreiben die Verschachtelung, das gilt hier erst mit eigenen Aufgaben je Baustein.
  - **Wenig Abwechslung bei einem einzelnen Baustein aus Stufe 5** (Differenzenquotienten allein 2 Formen unter 200, Hyperbelfunktionen
    12): bekannt und im Plan unter „Grenzen“; der Test hält die heutigen Zahlen als Untergrenze. Eigene Aufgaben je Baustein in allen
    Stufen kommen nach den Klausuren (M14), weil sie für die Klausur nichts bringen.
  - **Gruppen in der Reihenfolge ihrer Bausteine** (`PartPicker.tsx`), nicht in der Reihenfolge der Liste aller Gruppen: So stehen
    „Zahlen“ und „Terme“ oben; bei den anderen Tätigkeiten ändert sich nichts.
- 19.11.2026: M13 Schritt 5c-2a (Potenzgesetze, Spur A). Entscheidungen:
  - **5c-2 geteilt** wie frühere große Schritte: 5c-2a Potenzgesetze, 5c-2b Wurzelgesetze mit „Nenner rational machen“, 5c-2c Bild
    „Faktoren zählen“. Die Engine rechnet schon mit Bruch-Hochzahlen, 5c-2b baut darauf auf.
  - **Eigene Engine** `src/engine/powers/` statt der Bruch-Engine: Diese rechnet mit Polynomen (nur Hochzahlen ab 0, ohne $n$);
    Potenzgesetze brauchen negative Hochzahlen, Hochzahlen mit $n$ und Zahlen als Potenzen ($4^{n} = 2^{2n}$). Eingehängt in „Terme
    umformen“ über Nummern mit Baustein („potenzgesetze.2-4711“, Code 82, `numberBlocks` im Katalog); alle anderen Nummern bleiben
    ohne Baustein und bei der Bruch-Engine.
  - **Stufen wie die Namen der Tätigkeit:** 1 Zahlen (nur Zahlen, „Berechne ohne Taschenrechner“), 2 Produkte (Buchstaben, eine Klammer),
    3 Summen ($n$ in der Hochzahl, Summen wie $(x + 1)$ als Basis, Brüche in Klammern), 4 Zerlegen (gleiche Potenz ausklammern, kürzen),
    5 Profi (alles ineinander). So passt der Baustein in jede Stufe.
  - **Negativ heißt „für jedes natürliche $n$ negativ“:** $3 - 4n$ wandert als $4n - 3$ in den Nenner, $1 - n$ und $2 - n$ bleiben oben.
    Freier Modus und Rechenweg nutzen dieselbe Regel.
  - **Mischung mit den Bruch-Bausteinen:** Potenzgesetze kommen mit dem Anteil $\frac{1}{1 + k}$ dran ($k$ = angekreuzte Bausteine der
    Brüche, die es in der Stufe gibt), also etwa so oft wie ein anderer angekreuzter Baustein.
  - **Neue typische Fehler aus der Durchsicht der Rechenwege:** „einen Faktor zu wenig gezählt“ ($2^{5} = 16$) und „Hochzahlen potenziert
    statt malgenommen“ ($\left(a^{3}\right)^{2} = a^{9}$), sonst fehlte bei Schritten wie „Rechne aus: $10^{3}$“ eine zweite plausible
    falsche Antwort. Passen zwei Fehler zur selben falschen Eingabe, nennt der freie Modus den ersten des Rechenwegs.
  - **Prüfung im freien Modus:** gleichwertig an Stellen mit positiven Buchstaben und $n = 2, 3, 5$; fertig, wenn jede Basis einmal
    vorkommt, keine negative Hochzahl und keine Hochzahl 0 dasteht, Zahlen ausgerechnet und gekürzt sind (auch nicht $\frac{23 \cdot 2^{n -
    1}}{2}$), keine Klammer mit Hochzahl um ein Produkt und, wo das Ergebnis keine Summe hat, keine Summe mehr. $4^{n}$ und $2^{2n}$ zählen
    beide als fertig.
- 19.11.2026: M13 Schritt 5c-2b-1 (Wurzelgesetze, Spur A). Entscheidungen:
  - **5c-2b geteilt:** 5c-2b-1 Wurzeln in Produkten und Brüchen, 5c-2b-2 Summen mit Wurzeln (gleichartige Wurzeln, binomische Formeln,
    Gegenstück). Summen brauchen eine eigene Rechnung mit Summen von Wurzeln; so kommt der größere Teil schneller zum Ausprobieren.
  - **Eigene Engine** `src/engine/roots/` neben `powers/`: Wurzeln als eigene Faktoren (Index, Radikand), exakter Wert als Hochzahlen
    (Brüche) je Primzahl und Buchstabe. Die Potenz-Engine kennt keine Zahlen mit Bruch-Hochzahl und keine Wurzeln; sie umzubauen hätte
    5c-2a gefährdet. Nummern „wurzelgesetze.2-4711“ (Code 83), Fehler mit Vorsilbe „wg-“ (die Bruch-Engine hat schon „wurzel-…“).
  - **Zwei Rechenwege:** Bei gleichem Wurzelexponenten rechnet die App wie im Skript mit Wurzeln (unter eine Wurzel, teilweise ziehen,
    erweitern, kürzen), bei verschiedenen Wurzelexponenten und Wurzeln in Wurzeln über Potenzen mit Bruch-Hochzahl. Welcher Weg, legt
    die Familie der Aufgabe fest; der Arbeitsauftrag sagt die verlangte Form („Schreibe als Potenz“, „Berechne ohne Taschenrechner“,
    „Vereinfache“, „… und schreibe mit einer Wurzel“).
  - **Endform mit einer Wurzel:** ganze Faktoren vor die Wurzel, eine Wurzel mit dem kleinsten gemeinsamen Vielfachen der Nenner als
    Wurzelexponent ($\sqrt{2} \cdot \sqrt[3]{3} = \sqrt[6]{72}$), Nenner ohne Wurzel. Erweitert wird mit der kleinsten Ergänzung zur
    vollen Potenz ($\frac{2}{\sqrt[3]{4}}$ mit $\sqrt[3]{2}$), nicht mit der ganzen Wurzel hoch $n - 1$.
  - **Kein Betrag:** Alle Buchstaben stehen für positive Zahlen (Hinweis unter jeder Aufgabe mit Buchstaben), so gilt
    $\sqrt{a^{2}} = a$ ohne Fallunterscheidung, wie im Plan.
  - **Gleicher Wert, zwei Fehler:** „Im Nenner das Minus behalten“ ($\frac{1}{a^{-q}}$) hat denselben Wert wie „Minus übersehen“; die
    App nennt nur den zweiten, sonst wüsste der freie Modus nicht, welchen Fehler er meldet.
  - **Mischung:** Potenz- und Wurzelgesetze kommen je mit dem Anteil $\frac{1}{k}$ dran ($k$ = alle angekreuzten Bausteine, die es in der
    Stufe gibt), also so oft wie jeder andere angekreuzte Baustein.
- 19.11.2026: M13 Schritt 5c-2b-2 (Summen mit Wurzeln, Spur A). Entscheidungen:
  - **Gleicher Baustein, neue Familien:** Summen kommen als vier Arten im Baustein „Wurzelgesetze“ in Stufe 3 bis 5 dazu (Stufe 3 nur
    Zahlen), keine eigene Nummer; so bleiben Mischen, Lernkarten und gezieltes Üben unverändert.
  - **Eigene Darstellung** `roots/sumTerm.ts` neben den Produkten: Bruch aus Summen. Exakter Wert als Summe von Gliedern; eine Wurzel aus
    einer Summe ist ein eigener Baustein, nachdem der gemeinsame Faktor herausgezogen ist ($\sqrt{4a^{2}(1 + b)} = 2a\sqrt{1 + b}$). Weil
    dabei Sonderfälle wie ein volles Quadrat unter der Wurzel denkbar sind, vergleicht die Engine falsche Antworten zusätzlich mit Zahlen.
  - **Endform:** ausmultipliziert (auch ein Faktor vor einer Klammer), gleichartige Wurzeln und Zahlen zusammengefasst in der Reihenfolge
    ihres ersten Auftretens, gekürzt, ohne Wurzel im Nenner. Gibt ein negativer Nenner sein Minus nach oben, rückt ein positiver Summand
    nach vorn ($\frac{21\sqrt{11} - 42}{7}$). Im freien Modus zählen auch Summanden mit eigenem Nenner ($\frac{\sqrt{5}}{2} + \frac{\sqrt{3}}{2}$).
  - **Volle Quadrate gleich gezogen:** Beim Ausmultiplizieren wird $\sqrt{3} \cdot \sqrt{3} = 3$ und $\sqrt{2} \cdot \sqrt{8} = 4$ sofort gerechnet,
    teilweise gezogen wird erst im eigenen Schritt danach ($2\sqrt{12} \to 4\sqrt{3}$).
  - **Ein Schritt reicht** nur mit mindestens drei falschen Antworten (z. B. $\frac{1}{\sqrt{5} - \sqrt{3}}$, $(\sqrt{a} + \sqrt{b})^{2}$); jede Art
    zeigt immer ihren eigenen Schritt.
  - **Bedingungen:** Mit Buchstaben im Nenner nennt der Hinweis die Bedingung aus dem neuen Nenner ($a \ne b$, $x \ne 4$), wie im Plan
    („Erweitern mit $\sqrt{a} - \sqrt{b}$ nur für $a \ne b$“).
  - **Falsche Antworten wie geschrieben:** „Zahlen unter der Wurzel mitaddiert“ zeigt den Radikanden ungezogen ($19\sqrt{12}$, nicht
    $38\sqrt{3}$); beim teilweisen Ziehen gelten die Fehler aus 5c-2b-1 Summand für Summand. „Minus vor der Klammer nur beim ersten
    Summanden“ zählt zu „Ein Minus beim Ausmultiplizieren verloren“.
- 19.11.2026: M13 Schritt 5c-2c (Bild „Faktoren zählen“, Spur A). Entscheidungen:
  - **Bild vom Zusammenfassen:** Grundlage ist der Term nach dem Auflösen der Klammern und dem Umschreiben der Zahlen
    (`PowerSolution.combineStart`), weil die Kästchen die Hochzahlen je Basis zählen; das Auflösen der Klammern zeigt das Bild nicht.
  - **Negative Hochzahl:** Ihre Kästchen stehen auf der anderen Seite des Bruchstrichs, der Name der Potenz orange. So gilt immer: oben
    minus unten ist die Hochzahl, und was unten übrig bleibt, ist die negative Hochzahl (wie im Plan).
  - **Grenzen:** je Reihe höchstens 12 Kästchen (Summen als Basis 6), höchstens drei Tafeln; nur Basen, bei denen etwas geschieht. Zu große
    Basen fallen mit einem Satz weg; Zahlen ohne Potenz derselben Basis fehlen. Ohne passende Basis kein Bild (etwa jede zehnte Aufgabe
    ohne $n$, vor allem große Hochzahlen in Stufe 1).
  - **Drei typische Fehler statt einem:** „Hochzahlen malgenommen“ (Plan) passt nur in etwa jeder zwanzigsten Aufgabe, weil zwei Potenzen
    mit Hochzahl ab 2 auf derselben Seite stehen müssen. Darum, wenn er nicht passt, „Hochzahlen geteilt“ (zu wenige Kästchen) oder „das
    Minus übersehen“ (Kästchen auf der falschen Seite); beide gibt es schon als falsche Antworten im Schritt „Zusammenfassen“. Damit hat
    etwa jedes vierte Bild einen Fehler. Ein Fehler mit Hochzahl 1 ($t \cdot t = t$, $\frac{c^{4}}{c} = c^{4}$) wird nicht gezeigt.
  - **Lernkarte „Potenzen mit gleicher Basis“:** zuerst ein neues Beispiel ($\frac{2^{2} \cdot 2^{6}}{2^{5}}$), dessen Bild „Hochzahlen
    malgenommen“ zeigt; die bisherigen Beispiele bleiben dahinter.
- 19.11.2026: M13 Schritt 5c-3a (Logarithmengesetze, Spur A). Entscheidungen:
  - **Schritt 5c-3 geteilt** wie 5c-2, weil er sehr groß ist: 5c-3a Logarithmengesetze mit einer Basis je Aufgabe (dieser Schritt),
    5c-3b Basiswechsel, Produkt von Logarithmen mit vertauschten Basen und Abschätzen aus zwei gegebenen Werten, 5c-3c Bild
    „Hochzahlen-Leiter“ (Plan in docs/PLAN-M13.md).
  - **Eigene Engine** `src/engine/logs/` wie bei Potenz- und Wurzelgesetzen. Exakter Wert: Bruch zweier Polynome in den Logarithmen der
    Primzahlen und Buchstaben, so sind auch falsche Antworten wie $\left(\ln x\right)^{3}$ oder $\frac{\ln x}{\ln y}$ exakt vergleichbar;
    Antworten, die sich so nicht schreiben lassen ($\ln(x + y)$, $\sqrt{\ln u}$), vergleicht die Engine mit Zahlen.
  - **Alle Buchstaben positiv** (Hinweis unter jeder Aufgabe mit Buchstaben), damit $\ln x^{2} = 2\ln x$ ohne Betrag gilt (Regel aus
    CLAUDE.md: Vereinfachen darf den Definitionsbereich nie verkleinern).
  - **Schreibweise:** $\ln x^{3}$ heißt $\ln(x^{3})$ wie in der Vorlesung ($\sin x^{2} = \sin(x^{2})$, docs/AUFGABENARTEN.md); Produkte
    im Logarithmus mit Klammern, Brüche und Wurzeln ohne; die falsche Antwort $\left(\ln x\right)^{3}$ immer mit Klammern. $\lg$ für die
    Basis $10$, $\ln$ für $e$, sonst $\log_{b}$.
  - **Rechenweg** in fester Reihenfolge, ein Gesetz je Schritt: beim Zerlegen erst eine Wurzel um den ganzen Bruch vorziehen, dann
    zerlegen, Hochzahlen vorziehen, Zahlen ausrechnen, Klammer auflösen, gleiche Logarithmen zusammenfassen; beim Zusammenfassen erst
    Zahlen als Logarithmus ($2 = \lg 100$, $-2 = -\ln e^{2}$), Faktoren als Hochzahl (Klammern zuerst), dann zusammenfassen; bei e hoch
    ln erst aufteilen ($e^{a + b} = e^{a} \cdot e^{b}$), dann $e^{k \ln u} = u^{k}$. In Stufe 1 rechnet man jeden Logarithmus einzeln aus
    (Antwort nur die Zahl), die Zeile mit allen Werten steht beim Ergebnis.
  - **Fertig** heißt je Auftrag: eine gekürzte Zahl (auch als Kommazahl); eine Summe von Logarithmen einzelner Buchstaben zur Basis der
    Aufgabe, jeder nur einmal, höchstens eine Zahl; ein einziger Logarithmus ohne Faktor davor; ein Term ohne Logarithmus und ohne
    negative Hochzahl. Bruch-Hochzahlen schreibt die Engine als Wurzel ($\sqrt[3]{x^{2}}$, $\sqrt{y^{3}}$).
  - **Drei Fehler mehr als geplant**, damit jeder Schritt mindestens zwei falsche Antworten hat: „Faktor als Hochzahl auf den
    Logarithmus gesetzt“ ($3\ln x = \left(\ln x\right)^{3}$), „Produkt in der Hochzahl wie eine Summe aufgeteilt“
    ($e^{2\ln x} = e^{2} \cdot x$) und beim Zusammenfassen gleicher Logarithmen „Zähler und Nenner addiert“
    ($\frac{1}{2}\ln x + \frac{1}{3}\ln x = \frac{2}{5}\ln x$, wie bei den Wurzelgesetzen); „$\ln e$ mit $\ln 1$ verwechselt“ gilt auch für
    Potenzen von $e$ ($\ln e^{3} = 0$).
  - **Nach der unabhängigen Prüfung:** Im freien Modus zählen ungekürzte Zahlen, doppelte Buchstaben und negative Hochzahlen auch im
    Logarithmus als „noch nicht fertig“; ein negativer Bruch darf das Minus vorn, oben oder unten haben. Die zuletzt gebauten Aufgaben
    bleiben gemerkt (geführter und freier Modus fragen dieselbe Nummer mehrmals an).
  - **Abwechslung in Stufe 1:** Summen von Zahl-Logarithmen werden erst nach ihrer Form gewählt (acht Formen gleich oft), dann die
    Zahlen; zwei Logarithmen ohne Faktor bekommen immer eine Zahl dazu. Potenzen wie $10^{2 - 2\lg 5}$ nur mit Ergebnis bis $300$.
- 19.11.2026: Aufwand heißt in Claude Niedrig, Mittel, Hoch, Extra hoch, Maximal (Hinweis des Nutzers); „Sehr hoch“ gibt
  es nicht. Empfehlungen nennen ab jetzt „Extra hoch“ statt „Sehr hoch“.
- 19.11.2026: M10 Schritt 1b-2a (Messreihen, Spur B). Entscheidungen:
  - **Schritt geteilt:** 1b-2 bringt zwei Bausteine und drei neue Bilder; in einer Sitzung ging das nicht sicher. 1b-2a ist
    „Messreihen“ mit dem Bild „Messreihe“, 1b-2b „Messabweichungen“ mit Zielscheiben und Gauß-Kurve.
  - **Standardabweichung mit $n - 1$** wie in Vorlesung und Lehrbuch, Zeichen $\sigma$ wie in der Vorlesung. Das Ergebnis steht in der
    Form der Vorlesung $\bar x \pm k\sigma$; die Aufgaben fragen nach dem Bereich, in dem etwa 68, 95 oder 99,7 % der Messwerte liegen,
    nicht nach der Unsicherheit des Mittelwerts ($\frac{\sigma}{\sqrt n}$ steht nur im Lehrbuch).
  - **Runden des Ergebnisses:** Unsicherheit auf eine signifikante Stelle, Mittelwert auf dieselbe Stelle. Weil manche Praktika die
    Unsicherheit immer aufrunden und bei einer 1 oder 2 vorn zwei Stellen schreiben, nimmt die App nur Unsicherheiten, bei denen
    Runden und Aufrunden dasselbe ergeben, deren erste Ziffer 3 bis 9 ist und die nicht schon nur eine Ziffer haben; so gibt es genau
    eine richtige Schreibweise. Eine Unsicherheit mit zwei Stellen kommt darum auch nie als falsche Antwort vor. Die Stelle liegt nie
    vor dem Komma (sonst wären Nullen am Ende mehrdeutig). Steht die Unsicherheit eines Klausurergebnisses $k\sigma$ an einer anderen
    Stelle, wenn man mit dem auf drei Ziffern gerundeten $\sigma$ weiterrechnet, kommt die Messreihe nicht dran.
  - **Vier Fälle der Rundung** kommen gezielt vor: Unsicherheit an der letzten Stelle der Messwerte, eine Stelle davor (Stoppuhr von
    Hand zeigt Hundertstel, gemessen wird viel ungenauer; Situationen mit `wide`), eine Stelle dahinter (fast gleiche Werte eines feinen
    Geräts; `fine`) und Mittelwert mit Nullen am Ende (der Taschenrechner lässt sie weg).
  - **Mittelwert genau:** Messreihen mit Messwerten im Text haben einen Mittelwert, der mit höchstens einer Stelle mehr als die Messwerte
    genau aufgeht; so stehen Mittelwert und Abweichungen ohne Rundung da. Vertiefung bei der Standardabweichung: Mittelwert mit den
    Stellen der Messwerte (glatte Abweichungen).
  - **Frei** gibt es Mittelwert und Standardabweichung; das Ergebnis mit Unsicherheit nur geführt, weil die Toleranz beim Eintippen das
    Runden nicht prüft (wie bei den signifikanten Stellen). Beim Mittelwert gilt nicht 1 %, sondern höchstens ein Fünftel der letzten
    Stelle der Messwerte (unabhängige Prüfung: Oft streut die ganze Messreihe um weniger als 1 %, dann zählte schon ein einzelner
    Messwert als richtig). Auf die Stellen der Messwerte gerundet heißt es „Fast: Prüfe deine Rundung“. Die Mitte zwischen kleinstem
    und größtem Wert steht nur unter den Antworten, wenn sie weiter als diese Toleranz vom Mittelwert entfernt ist.
  - **Stoppuhr von Hand bei 100 m:** nur mit großer Streuung (σ einige Zehntel Sekunden); wenige Hundertstel wären unrealistisch.
  - **Gezielt üben** sucht je Stufe jetzt 300 statt 80 Nummern: Mit mehr Rechenarten fand es seltene Fehler anderer Bausteine sonst
    nicht mehr sicher (gebaut wird nur, wo die Rechenart den Fehler kennt, darum kaum langsamer).
  - **Temperatur:** zwei Änderungen in Kelvin dazu (Autoreifen, Gasflasche). Mit dem neuen Baustein verschoben sich die Nummern, und eine
    Änderung in Kelvin kam in der Vertiefung zu oft dran (6 % statt höchstens 5 %).
  - **Bild „Messreihe“** ohne Abspielen: Punkte über der Nummer der Messung, Mittelwert gestrichelt (`--vec-b`) erst nach der Antwort,
    Abweichungen als Striche zur Linie im Schritt „Abweichungsquadrate“, Band $\bar x \pm k\sigma$ erst nach der Antwort, seine Legende
    oben rechts, damit kein Punkt sie verdeckt.
- 19.11.2026: M10 Schritt 1b-2b (Messabweichungen, Spur B). Entscheidungen:
  - **Faustregel statt Tabelle:** Die Anteile unter der Gauß-Kurve rechnen mit den Werten der Vorlesung, 68 %, 95 % und 99,7 % für
    $\bar x \pm \sigma$, $2\sigma$, $3\sigma$, je Seite also 34 %, 13,5 %, 2,35 % und ganz außen 0,15 %. Jeder Bereich, der sich daraus
    zusammensetzen lässt, liegt höchstens 0,5 Prozentpunkte neben der echten Normalverteilung (Test). Die Fragen sagen „etwa“.
    Darum nur geführt: Beim Eintippen ließe sich „2,3 %“ (Tabelle) nicht sauber von falschen Werten wie „0,3 %“ trennen.
  - **Nur ganze Vielfache von $\sigma$:** Grenzen liegen immer bei $\bar x + k\sigma$ mit $k = -3$ bis $3$; Anzahlen nur dort, wo sie
    ganz aufgehen (Zahl der Messwerte passend gewählt). Ein Ergebnis für 95 bzw. 99,7 % hat eine Unsicherheit mit einer
    signifikanten Stelle und erster Ziffer 3 bis 9 (Regel der Messreihen, 1b-2a).
  - **Zielscheibe als Bild einer Messreihe:** Mitte = wahrer Wert, Treffer = Messwerte, Schwerpunkt = Mittelwert. Die Treffer zieht die
    Engine zufällig und prüft danach die Einordnung (Streuung um den Schwerpunkt höchstens 0,13 bzw. mindestens 0,2 Radien, Versatz
    höchstens 0,03 bzw. mindestens 0,36), so gibt es keine Scheibe „dazwischen“. Das Kreuz am Schwerpunkt erscheint erst nach der
    Antwort; bei „Zufällig oder systematisch?“ das ganze Bild erst danach (es verriete die Art).
  - **Beschreibungen nur eindeutig** (PHYSIK.md): systematisch mit fester Ursache, die bei jeder Messung gleich wirkt, oder Drift;
    zufällig mit Abweichungen, die unregelmäßig nach beiden Seiten gehen. Drift kommt im Klausurniveau nicht dran, weil die Frage
    nach der Wirkung („Mittelwert verschoben, Streuung praktisch gleich“) für eine wandernde Anzeige nicht genau passt. Abhilfe bei
    zufälligen Abweichungen immer „öfter messen und mitteln“; bei systematischen die eigene Abhilfe der Beschreibung.
  - **Zwei Gauß-Kurven:** gleiche Fläche (gleich viele Messwerte), $\sigma$ im Verhältnis 2 bis 3; verschoben um ganze Striche, mindestens
    zwei kleine $\sigma$, damit man den Versatz sicher sieht; Maxima und wahrer Wert liegen auf Strichen.
  - **Rechnungen ohne Formel oben:** „Zufällig oder systematisch?“, Zielscheiben und der Kurvenvergleich haben keine Formel über den
    Schritten, nur den Text zur Lage; der Test in `einheiten.test.ts` verlangt dann diesen Text. Das Beispiel auf der Seite der Tätigkeit
    nennt bei solchen Rechnungen Lage und erste Frage.
  - **Vorsätze im Klausurniveau:** Mit dem neuen Baustein verschoben sich die Nummern, und unter 200 Aufgaben kamen nur 62 statt
    mindestens 65 Formen vor (die Formeln haben nur 35 Formen). Seitdem kommen Formeln und Vorsatzwechsel gleich oft (1,5 zu 1,5 statt
    2 zu 1), und jede Verbindung aus Formel und Einheiten gleich oft statt jede Formel gleich oft. Der Test, dass jede Größe der
    Formelaufgaben vorkommt, zählt jetzt 400 Formelaufgaben statt aller Aufgaben unter 1600 Nummern.
  - **Nach der unabhängigen Prüfung:** „Warum ist das falsch?“ bei der Abhilfe nennt die richtige Abhilfe nicht mehr (Mitteln,
    mehr Stellen, Streichen, Vermeidbarkeit), Frage 1143 hat eigene Erklärungen zu „wahrer Wert“ und „Mitte zwischen kleinstem und
    größtem Wert“. Die Antworten zur Art stehen je Aufgabe alle mit Doppelpunkt oder alle mit Komma (vorher war eine Antwort mit Komma
    nie richtig); bei systematischen Abweichungen steht „mitteln“ in den Worten der Beschreibung (vorher war die einzige
    zugeschnittene Antwort immer die richtige). Der schräge Zollstock liegt jetzt „jedes Mal im gleichen Winkel“ (sonst streuten auch
    die Werte). In der Zuordnung „Was hilft wogegen?“ passt jede Abhilfe nur noch zu einer Zeile.
- 19.11.2026: M13 Schritt 5c-3b (Basiswechsel, vertauschte Basen, Abschätzen, Spur A). Entscheidungen:
  - **Gleicher Baustein, neue Arten** in Stufe 3 bis 5 (wie die Summen bei den Wurzelgesetzen), keine eigene Nummer. Die Gewichte sind so
    gewählt, dass keine Form öfter als 2,5 % vorkommt (Stufe 3: die neuen Arten je etwa jede siebte Aufgabe); alte Nummern der Stufen 3 bis 5
    bauen zum Teil andere Aufgaben.
  - **Vorzeichen deuten** als eigener erster Schritt beim Abschätzen mit $\lg$: „Zwischen welchen ganzen Zahlen liegt $\lg x$?“ mit
    Ungleichungen als Antworten; bei $\ln$ entfällt er (Potenzen von $e$ kennt man nicht auswendig). Das Vorzeichen kommt zusätzlich als Fehler
    beim Zerlegen vor (Zähler und Nenner vertauscht).
  - **Näherung:** Nur Zahlen, bei denen das Ergebnis mit den gegebenen dreistelligen Werten auf drei Stellen nach dem Komma aufgeht
    ($\lg\sqrt{12}$ fällt weg); im freien Modus zählt alles bis $\pm 0{,}0015$, auch der genaue Wert.
  - **Basiswechsel zur kleinsten Basis** bei Basen, die Potenzen voneinander sind; zu $\ln$ bei vertauschten Basen. Ein Basiswechsel
    „rückwärts“ ($\frac{\ln x}{\ln 2} = \log_{2} x$) kommt nicht vor: Seine typischen Fehler ließen sich nicht als Term schreiben.
  - **Fehler über eine Regel** (Basiswechsel falsch herum, Hochzahl auf den Logarithmus gezogen, gegebene Werte vertauscht) gelten in einer
    falschen Antwort überall, wo sie passen, nicht nur an der ersten Stelle.
  - **Zwei Lernkarten statt einer** (Plan: „Lernkarte“): „Basiswechsel“ und „Logarithmen von Zahlen zerlegen und abschätzen“, weil der
    Schritt „Zahlen zerlegen“ auch bei vertauschten Basen vorkommt.
  - **Ganze Zahlen vor den Logarithmen** in Brüchen ($\frac{3\ln 3}{8\ln 2}$ statt $\frac{\frac{3}{2}\ln 3}{4\ln 2}$); ein Minus steht im Zähler.
  - **Nach der unabhängigen Prüfung:** Die Näherung liegt höchstens 0,001 neben dem genauen Wert (vorher 0,002; bei $\ln 18^{3}$ galt sonst der
    Wert vom Taschenrechner als falsch), und im freien Modus zählt auch der genaue Wert. Erklärungen typischer Fehler nennen beim Abschätzen
    und Zerlegen keine Zahlen mehr, die in Aufgaben vorkommen (sie verrieten das Ergebnis des Schritts).
- 19.11.2026: M10 Schritt 1b-3 (Skalare und Vektoren, Spur B). Entscheidungen:
  - **Richtung mit Himmelsrichtungen:** Die Richtung einer Verschiebung heißt immer „$\alpha$ nördlich (bzw. südlich) von Osten (bzw.
    Westen)“, also als Winkel gegen die Ost-West-Linie mit $0^\circ < \alpha < 90^\circ$; den Winkel $\varphi$ gegen den Uhrzeigersinn von
    Osten aus nennt die Erklärung. So zeigt die Antwort den Quadranten in Worten, und keine falsche Antwort ist nur eine andere
    Schreibweise derselben Richtung (z. B. nie „$53{,}1^\circ$ westlich von Norden“ neben „$36{,}9^\circ$ nördlich von Westen“). Falsche
    Richtungen liegen mindestens $3^\circ$ neben der richtigen; Aufgaben mit Richtung haben $\alpha$ zwischen $8^\circ$ und $82^\circ$ und
    nicht fast $45^\circ$ (sonst fiele „Winkel gegen die falsche Achse“ mit der Lösung zusammen).
  - **Erst die Richtung, dann der Betrag:** So ist der Betrag das Ergebnis, und der freie Modus fragt ihn ab (Zahl mit Einheit zum
    Antippen). „Weg und Verschiebung“ bleibt geführt: Ist man wieder am Start, wäre das Ergebnis 0, und das lässt sich mit einer
    Toleranz in Prozent nicht prüfen.
  - **Zahlen:** Teilstrecken mit einer Nachkommastelle; Komponenten aus Teilstrecken entlang der Achsen genau mit einer
    Nachkommastelle, sonst drei gültige Ziffern; Winkel auf $0{,}1^\circ$. Falsche Beträge mindestens 6 % neben der Lösung, falsche
    Vektoren in einer Komponente mindestens 6 % des Betrags daneben.
  - **Bild auf den Vektorbildern von Mathe (M7):** Die Pfeilkette ist ein Vektor-Bild (`linalg/figures.ts`) mit der neuen Angabe
    `compass` (Himmelsrichtungen an den Enden der Achsen, nur wo die Achse mindestens 44 Pixel vom Ursprung aus reicht, damit sie
    nicht in „Start“ steht). Kleine, ergänzende Änderung eines gemeinsamen Teils, ohne Wirkung auf Mathe. Auf einer Linie ist der
    Rückweg etwas versetzt gezeichnet und die Verschiebung in einer eigenen Zeile darunter, sonst lägen die Pfeile übereinander.
  - **Kreisbahn:** Start unten, gegen den Uhrzeigersinn; bei Uhrzeigern Start oben, im Uhrzeigersinn. Nach ganzen Runden zählt für die
    Sehne nur der Rest. Bei $60^\circ$ ist die Sehne so lang wie der Radius; „Radius als Verschiebung“ fällt dort weg.
  - **Klausurniveau ohne Straßenraster:** Situationen, in denen es nur nach Himmelsrichtungen geht (Taxi, Kurier, Lagerroboter,
    Spielfigur, Laufkatze), kommen dort nicht dran, weil schräge Teilstrecken vorkommen. Eine Angabe in Metern nur bei Aufgaben in
    Kilometern mit Teilstrecken bis $9\,\mathrm{km}$.
  - **Gezielt üben:** Jede Rechenart kennt ihre Fehler je Stufe und zieht nur für diese neu, bis der Fehler dasteht (sonst käme in
    einer Stufe ohne ihn nie eine Aufgabe); Fehler des Rückwegs oder der fehlenden Teilstrecke wählen gleich diese Variante.
  - **Abwechslung:** Der Test der Kennzahlen in `einheiten.test.ts` misst jetzt auch diesen Baustein (65 Formen unter 200, keine über
    5 %); er besteht in allen drei Stufen.
  - **Pfeilkette vor der ersten Antwort:** Sie zeigt nur die gegebenen Teilstrecken auf dem Gitter, so wie man sie selbst skizzieren
    würde (Vorgehen der Vorlesung: erst ein Bild). In den Grundlagen lassen sich die Komponenten daran ablesen; das ist gewollt, denn
    geübt wird gerade, welche Himmelsrichtung welches Vorzeichen gibt. Die Gesamtverschiebung, ihre Komponenten und der Winkel
    erscheinen erst nach der Antwort.
  - **Nach der unabhängigen Prüfung:** „Warum ist das falsch?“ verrät nichts mehr (Durchmesser bei einer ganzen Runde, $\pi r$ bei der
    halben Runde, „ein Viertel davon“, „ergänzen sich zu $90^\circ$“, „zeigt dorthin“); die Fragen 1161, 1163, 1164, 1263 und 1264 haben
    eigene Erklärungen an den Antworten, wo die allgemeine Erklärung des Denkfehlers die Lösung verraten hätte. Auf einer Linie
    erscheinen gleiche Antworten mit verschiedenen Fehlern nur einmal (vorher zweimal, wenn die letzte Teilstrecke so lang war wie die
    Verschiebung). „Rückweg“ heißt bei Linie und Ecken gleich: gegen die erste Teilstrecke auf derselben Achse. Die Frage zum Rückweg
    heißt „Mit welcher Verschiebung kommt … zurück?“ (vorher „bringt der Hund“). Der Test prüft jetzt auch bei Linie und Ecken jede
    falsche Antwort gegen den Wert ihres Fehlers und in allen Aufgaben, dass keine Antwort doppelt dasteht.
  - **Nebenbei behoben (Messreihen, 1b-2a):** Die Erklärung der Abweichungsquadrate setzte die Liste der Abweichungen als eine einzige
    Formel, die am Handy nicht umbrach (bei acht Messwerten 143 Pixel zu breit). Jetzt steht jede Abweichung als eigene Formel, getrennt
    durch Semikolons. Aufgefallen ist es, weil der neue Baustein die Aufgabennummern verschoben hat und ein Browser-Test nun genau diese
    Aufgabe traf.
- 19.11.2026: M13 Schritt 5c-3c (Bild „Hochzahlen-Leiter“, Spur A). Entscheidungen:
  - **Erst strecken, dann aneinandersetzen:** Am Anfang zeigt jeder Pfeil nur den Logarithmus der Zahl (ihre Stelle), dann streckt die Zahl
    davor den Pfeil bzw. ein Minus dreht ihn um, erst danach rücken die Pfeile aneinander. Jeder Pfeil hat eine eigene Zeile (wie eine Treppe),
    damit sich keine Pfeile überdecken; zum Schluss der violette Pfeil „zusammen“.
  - **„Abzählen“ beim Einzeln-Ausrechnen** (zwei Drittel der Stufe 1): Dort wird nichts zusammengefasst, also gibt es nichts aneinanderzusetzen.
    Stattdessen wächst jeder Pfeil Abschnitt für Abschnitt (jeder Abschnitt heißt mal die Basis); je Basis eine eigene Leiter, höchstens drei.
  - **Typischer Fehler:** Der geplante („$\lg(u + v)$ landet nicht bei $\lg u + \lg v$“, bei Potenzen „Summe in der Hochzahl als Summe von
    Potenzen“) braucht zwei Glieder mit Plus und passt nur bei etwa jeder dritten Aufgabe zum Zusammenfassen und zur Potenz. Sonst zeigt das
    Bild das übersehene Minus, beim Einzeln-Ausrechnen einen falschen Wert aus dem Rechenweg (wie bei „Faktoren zählen“ Ersatzfehler, damit
    fast jedes Bild einen Fehler hat).
  - **Höchstens 10 Abschnitte je Leiter** (am Handy noch lesbar, das Bild wird kleiner gesetzt). Längere fallen weg; das trifft vor allem die
    Basis 2 mit Faktoren 2 und 3 (6 bis 10 % der Aufgaben zum Zusammenfassen und zur Potenz ohne Bild).
  - **Lernkarte „Potenz und Logarithmus heben sich auf“:** Beispiel der Stufe 1 jetzt Nummer 2 statt 3, damit der geplante Fehler zu sehen ist
    (bei Nummer 3 wäre die Leiter mit dem Fehler zu lang).
  - **Bewegung aus einer reinen Ablauf-Rechnung** (wie „Kurve aufbauen“) mit `requestAnimationFrame`, nicht mit CSS-Übergängen: Ein umgedrehter
    Pfeil muss durch die Länge 0 laufen, mit Übergängen wäre er nur zur Seite gerutscht.
  - **Nach der unabhängigen Prüfung** (10 000 Aufgaben, ohne Rechenfehler): Die Sätze zum Umdrehen nennen ihren Pfeil selbst, und der Satz am
    Anfang erklärt Zahlen ohne Logarithmus ($2 = \log_{6} 36$); ein Test rechnet jetzt jede Gleichung in den Sätzen nach.
- 19.11.2026: M10 Schritt 2a-1 (Bewegungen: gleichförmige Bewegung, Spur B). Entscheidungen:
  - **Schritt 2a geteilt** (wie 1a und 1b): 2a-1 gleichförmige Bewegung mit der neuen Tätigkeit „Bewegungen“ und dem Bild „Bewegung
    abspielen“, 2a-2 beschleunigen und bremsen (Pfeil für $a$, Fläche unter der schrägen $v$-$t$-Geraden), 2a-3 freier Fall und
    senkrechter Wurf (Achse nach oben, $a = -g$, von einer Höhe mit quadratischer Gleichung). Jeder Teil lässt sich einzeln ausprobieren.
  - **Rechenweg der Vorlesung je Stufe:** Grundlagen „Formel wählen“ (schon nach dem Gesuchten aufgelöst) und „Einsetzen“ mit Einheiten,
    die zueinander passen. Vertiefung „Formel wählen“ ($s = v \cdot t$ gegen Formeln mit $a$), „Allgemein umstellen“ und „Einsetzen“ mit
    Umrechnen in SI in einem Schritt (die Antworten zeigen den eingesetzten Bruch mit Ergebnis, wie im Entwurf). Klausurniveau
    „Achse und Art“ als Ortsfunktion $x(t) = x_0 + v\,t$ mit Vorzeichen, dazu Zeitspanne aus Uhrzeiten. „Gegeben und gesucht“ und
    „Prüfen“ kommen erst mit dem Beschleunigen (2a-2), wo sie zählen („steht“ heißt $v = 0$, Vorzeichen der Beschleunigung); bei
    gleichbleibender Geschwindigkeit wären sie nur Abschreiben.
  - **Mittlere Geschwindigkeit und mittleres Tempo:** Nach der Festlegung im Plan ist die mittlere Geschwindigkeit Verschiebung durch
    Gesamtzeit (mit Vorzeichen, zurück am Start $0$); Weg durch Gesamtzeit heißt in der App „mittleres Tempo“ (das Wort „Tempo“ für den
    Betrag nutzen auch die Unterlagen). Pausen zählen zur Gesamtzeit.
  - **Kilometer und Uhrzeiten auf dem Klausurniveau:** Die Achse zeigt immer zu größeren Kilometern, ihr Nullpunkt liegt bei Kilometer
    $0$, die Zeit zählt ab der ersten Uhrzeit; das steht im Aufgabentext. Zeitspannen sind Vielfache von $3\,\mathrm{min}$ (genau in
    Hundertsteln einer Stunde), damit „Zeit wie im Zehnersystem“ ($45\,\mathrm{min} = 0{,}45\,\mathrm{h}$) immer eine andere Zahl gibt.
    Orte werden beim Eintippen auf $1\,\%$ der gefahrenen Strecke geprüft, nicht auf $1\,\%$ der Kilometerzahl (bei Kilometer 300 wäre
    das sonst eine Toleranz von $3\,\mathrm{km}$, und Fehler fielen weg).
  - **Bild „Bewegung abspielen“ erst beim Ergebnis** (wie im Entwurf: „Bild nach der Antwort“): Vorher verriete es Zeit, Ort oder
    Geschwindigkeit. Ohne Abspielen zeigt es das Ende, damit es auch ruhig gelesen werden kann; „Abspielen“ (4,5 s), „Auf Anfang“ und
    „Zeit verschieben“; bei „Bewegung reduzieren“ springt es ans Ende. Bei der mittleren Geschwindigkeit steht im $x$-$t$-Diagramm die
    gestrichelte Gerade vom Start zum Ende (ihre Steigung ist $\bar v$), im $v$-$t$-Diagramm füllt sich die Fläche (unter der Achse beim
    Rückweg). Pausen sind Stücke mit $v = 0$; Fahrten unter anderthalb Stunden zeigt das Bild in Minuten. Drei Formen des Körpers
    (Fahrzeug, Mensch, Gegenstand), damit eine Schnecke nicht als Auto fährt. Gezeichnet in `ui/phys/MotionFigure.tsx`, gerechnet in
    `engine/phys/motion.ts` (Stücke mit Beschleunigung, schon für 2a-2 und 2a-3 angelegt).
  - **Gleich viele Situationen:** Erst wird die Situation gewählt, dann werden die Zahlen gezogen, bis sie passen (bis 40 Versuche).
    Vorher überwogen Situationen, deren Zahlen fast immer passen (das Paket auf dem Förderband kam in den Grundlagen 5,5 % statt
    höchstens 5 %).
  - **Keine Zahlen, bei denen zwei Formeln gleich ausgehen:** Zeiten von genau $1\,\mathrm{h}$ in den Grundlagen und eine Laufkatze mit
    genau $1\,\mathrm{m/s}$ fallen weg ($s \cdot t$ und $\frac{s}{t}$ wären dort gleich). Falsche Zeiten sind nie negativ oder null.
  - **Wiederverwendet:** die Fehler „Zeit wie im Zehnersystem“ und „Vorsatz falsch übersetzt“ aus „Einheiten und Messwerte“ (sie stehen
    jetzt auch auf den Karten der Bewegungen und in ihrer Fehlerstatistik); die Tests von „Einheiten und Messwerte“ prüfen Fehler und
    Denkfehler nur noch je Tätigkeit.
  - **Nach der unabhängigen Prüfung:** Alle nachgerechneten Aufgaben und Bilder stimmten; geändert wurden Texte und falsche Antworten.
    Die Erklärung der Vertiefung sagt jetzt „Jeder Abschnitt zählt so viel, wie er dauert“ (vorher „langsame Abschnitte dauern länger“,
    was in der Hälfte der Aufgaben nicht stimmte); beim Rest der Strecke kein „käme zu spät an“ mehr, und Aufgaben mit gleich langen Teilen
    (dort stimmte der Mittelwert der Geschwindigkeiten zufällig) fallen weg; die nötige Geschwindigkeit liegt höchstens 12 % über der
    größten der Situation (vorher bis zum Doppelten: Flugzeug mit Überschall). Den Umkehrpunkt statt des Endes nennt ein eigener Fehler
    `phys-bew-rueckweg-vergessen`. Kilometer durch Kilometer pro Stunde ohne Umrechnen ist richtig in Stunden: Dort heißt der Fehler
    „Einheit des Ergebnisses falsch gelesen“; im Schritt „In Minuten“ stehen nur noch Fehler beim Umrechnen. Die Texte zu Kehrwert, Formel
    mit Beschleunigung und Einheit des Ergebnisses passen jetzt zu jeder Stelle und verraten das Ergebnis nicht. Grundlagen der mittleren
    Geschwindigkeit nennen „in dieselbe Richtung“. Die Zeitspanne $66\,\mathrm{min}$ fällt weg (im Zehnersystem nur 3,6 % daneben).
    Pausen in Sekunden gibt es jetzt auch in der Vertiefung. Wissensfragen: eigene Erklärungen an den Antworten, wo die allgemeine die
    Lösung verriet (101, 103, 202, 204, 301, 302), Frage 206 neu gefragt (Zeit des beladenen Lkw), 205 mit der richtigen Zahl beim
    Abziehen der Pause ($48\,\mathrm{km/h}$), 203 „Fährt der Körper immer in dieselbe Richtung, macht eine Pause sie kleiner“. Der Test
    rechnet jetzt auch die falschen Antworten der früheren Schritte nach, und die Katalogbeispiele rufen die Teile des Erzeugers auf.
- 19.11.2026: M13 Schritt 6a-1 (Tätigkeit „Funktion untersuchen“, Spur A). Entscheidungen:
  - **6a geteilt** in 6a-1 (Tätigkeit mit Lücken, Polen und Nullstellen), 6a-2 (Vorzeichenschema als dritte Frage) und 6a-3 (Bild
    „Graph entsteht mit“): Tätigkeit, Engine und Bild zusammen wären für eine Sitzung zu groß.
  - **Eigene Engine `src/engine/curve/`** statt `analysis/`: Die Notizen zu `analysis/` sind fast an der Grenze von 30 000 Zeichen;
    eigene Notizen in `.claude/rules/engine-untersuchen.md`. Polynome aus `analysis/signChart.ts` (Brüche, jeder Grad).
  - **Nur ganze Nullstellen** und höchstens ein Faktor $x^{2} + q$ ohne Nullstelle, wie in den Altklausuren (dort fast immer ganze
    Nullstellen, die man raten kann); Brüche als Nullstellen erst, wenn sie gebraucht werden.
  - **Zwei Gruppen wie bei „Ableiten“** schon jetzt, auch wenn „Funktionen“ erst einen Baustein hat: So bleibt die Auswahl gleich, wenn
    e-Funktion, ln und Polynome (Schritt 8) dazukommen. Nummern tragen die Frage (Codes 86 und 87; 85 bleibt frei).
  - **Beide Fragen ab Stufe 3** in etwa jeder zweiten Aufgabe (Plan: „3 zwei Merkmale zusammen“); bis Stufe 2 eine Frage je Aufgabe.
  - **Hebbare Lücken auf allen Stufen**, obwohl seit WS 2019/20 keine mehr in der Klausur kamen: Ohne sie versteht man den Unterschied
    zum Pol nicht, und sie kommen in Übungen und älteren Klausuren vor.
  - **Nullstelle raten erst ab Stufe 4** (wie in der Klausur), bis Stufe 3 nur zerlegen mit $x$ ausklammern, binomischen Formeln und Vieta.
  - **Kürzen als eigene Frage nur mit mindestens zwei typischen Fehlern**, sonst steht die gekürzte Form in der Erklärung der nächsten
    Frage. „Nicht vollständig gekürzt“ ist keine falsche Antwort, weil der Wert derselbe bleibt (Regel: falsche Antworten nie
    gleichwertig); dafür „0 statt 1“, „Zahl verloren“ und „$(x + a)$ gegen $(x - a)$ gekürzt“.
  - **Zerlegung in der Reihenfolge, in der man schreibt:** Faktoren, die schon dastanden, bleiben vorn; sonst verriete die Reihenfolge
    die richtige Antwort.
  - **Vorerst nur geführt** (im freien Modus geführt wie „Definitionsbereich und Wertemenge“): Eintippen von Mengen und Ordnungen kommt
    mit der Klausuraufgabe in 6b.
- 19.11.2026: M10 Schritt 2a-2 (Bewegungen: Beschleunigen und Bremsen, Spur B). Entscheidungen:
  - **Rechenweg je Stufe:** Grundlagen nur aus dem Stand mit zwei Angaben in SI (die Formel steht schon aufgelöst zur Wahl, wie in 2a-1).
    Ab Vertiefung drei Angaben aus $v_0$, $v$, $a$, $t$, $s$; gewählt wird die Grundformel ohne die fünfte Größe (Frage der Mindmap
    „Welche Größe kennst du nicht und brauchst du auch nicht?“). „Gegeben und gesucht“ kommt nur, wo „aus dem Stand“ oder „bis zum
    Stillstand“ im Text steht, „Achse und Art“ nur beim Bremsen (beim Anfahren wäre das Vorzeichen nur Abschreiben).
  - **Prüfen im Schritt „Einsetzen und prüfen“:** Der Schritt mit der Zahl muss der letzte sein (freier Modus). Darum stecken Vorzeichen
    und Einheit in den falschen Antworten (Bremsen mit $a > 0$ gibt eine negative Zeit oder einen negativen Bremsweg) und in einem Satz
    „Probe: …“ der Erklärung. Ein Grenzfall der allgemeinen Lösung als eigener Schritt kommt später, wenn er in einer Aufgabe zählt.
  - **Verzögerung als Betrag:** Der Text nennt beim Bremsen die Verzögerung (positiv); eingesetzt wird $a = -|a|$ auf der Achse in
    Bewegungsrichtung. Gefragt wird $a$ immer „auf einer Achse in Bewegungsrichtung“, damit das Vorzeichen eindeutig ist.
  - **Klausurniveau:** zwei gesuchte Größen nacheinander (die zweite mit der ersten, Fehler der ersten weitergerechnet) und der Anhalteweg
    (Reaktionsweg gleichförmig, dann Bremsweg). Die Zeit bis zu einem Ort mit quadratischer Gleichung kommt mit 2a-3, wo der Wurf von einer
    Höhe dieselbe Rechnung braucht (pq-Formel, sinnvolle Lösung); so wird sie einmal gebaut und zweimal genutzt.
  - **Faktorfragen als eigene Rechenart** (Vertiefung eine Änderung, Klausurniveau zwei): Die Antwort zur Abhängigkeit zeigt nur
    $s_B \sim \frac{v_0^2}{|a|}$, die Formel steht in der Frage (sonst wäre die richtige Antwort immer die längste).
  - **Zahlen:** Zeiten und Strecken in der Aufgabe mit zwei gültigen Ziffern, gerechnet wird mit diesen gerundeten Angaben; Bewegungen
    unter anderthalb Sekunden fallen weg. Ein Fehler beim Umrechnen trifft alle Angaben dieser Einheit zugleich (beide Geschwindigkeiten
    mal 3,6), sonst gäbe es zwei verschiedene falsche Zahlen mit demselben Fehler.
  - **Bild:** derselbe „Bewegung abspielen“ wie in 2a-1, dazu ein zweiter Pfeil für $a$ (andere Farbe, kürzer, Name neben der Spitze) und
    $a$ in der Anzeige. Beim Anhalteweg zwei Stücke (waagerechte Stufe, dann fallende Gerade); bei Faktorfragen die neue Situation, aus der
    Antwort gerechnet, damit Bild und Antwort dieselbe Zahl zeigen.
  - **Fund in 2a-1:** Bei $3{,}6\,\mathrm{km/h} = 1\,\mathrm{m/s}$ (Wanderer) ergab „mal statt geteilt“ dieselbe Zeit wie die Lösung; solche
    Zahlen fallen jetzt weg. Aufgefallen, weil die Nummern sich mit dem neuen Baustein anders verteilen.
  - **Nach der unabhängigen Prüfung** (über 1500 Aufgaben nachgerechnet, ohne Rechenfehler): Bei Faktorfragen mit nasser Straße steht
    die Verzögerung nicht mehr als Zahl im Text, sondern ihr Anteil („nur $60\,\%$ so groß“); vorher widersprachen sich der gerundete
    alte Wert und die beiden Verzögerungen um bis zu 4 %. Die Texte „Warum ist das falsch?“ nennen keine richtige Formel mehr und beim
    Bremsen nicht das richtige Vorzeichen (sie verrieten sonst die Antwort des Schritts); eigene Erklärungen an den Antworten der Fragen
    121, 123, 124 und 322, allgemeine Erklärungen der Denkfehler ohne die Lösung. Frage 323 heißt „Bremswege vergleichen“ (geordnet wird
    nach dem Weg, nicht nach der Zeit). Falsche Zahlen beim Einsetzen kommen nur von falschen Formeln, die auch zur Wahl standen; der Test
    rechnet jetzt jede falsche Zahl beim Einsetzen nach, auch die weitergerechneten Fehler im zweiten Teil. $v_0 = a\,t - v$ fällt weg (es
    war kein Vertauschen), dafür $v_0 = v - \frac{a}{t}$ als „mal statt geteilt“.
- 19.11.2026: M13 Schritt 6a-2 (Frage „Vorzeichen“ in „Funktion untersuchen“, Spur A). Entscheidungen:
  - **Zeichen „H“ für eine hebbare Lücke** im Vorzeichenschema neben N1, N2 und P1 bis P3 aus den Unterlagen: $f$ ist dort nicht
    definiert, also gehört die Stelle ins Schema. Es zählt die Hochzahl, die nach dem Kürzen im Zähler bleibt (meist kein VZW).
  - **Das ganze Schema als Antwort** (vier Tabellen zum Auswählen) statt einzelner Fragen „Vorzeichen rechts?“ und „VZW?“: Diese
    hätten nur zwei Antworten. Jede falsche Tabelle kommt aus einem typischen Fehler und ist als Ganzes falsch (Test).
  - **„Stellen im Vorzeichenschema“ als eigene Frage**, außer Lücken und Nullstellen waren in derselben Aufgabe schon gefragt.
  - **Nummern zu Lücken und Nullstellen bleiben gleich:** Kombinationen mit dem Vorzeichen kommen nur über Nummern zum Vorzeichen
    (dort mit Lücken, Nullstellen oder beiden, beide doppelt so oft). Mit allen drei Fragen angekreuzt fragt so etwa jede dritte
    Aufgabe nach dem Vorzeichen.
  - **Faktoren in Zeilen nur in der Erklärung**, die Antworten zeigen nur die Zeile von $f$: Vier große Tabellen untereinander wären
    am Handy zu lang. „VZW“ und „kein VZW“ stehen unter „Bisher“ und beim Ergebnis, klein und zweizeilig, damit die Tabelle passt.
  - **Mindestens ein Pol und zwei bis vier Stellen** je Aufgabe mit Vorzeichen (Plan: „mit Nullstellen und Polen“; mehr Stellen
    machen die Tabelle am Handy zu breit).
- 19.11.2026: M10 Schritt 2a-3 (Bewegungen: Freier Fall und senkrechter Wurf, Spur B). Entscheidungen:
  - **Schreibweise:** Höhe als $z$ (Folien und Formelsammlung), Achse nach oben, $a = -g$ mit $g = 9{,}81\,\mathrm{m/s^2}$; $h$ für die Fallhöhe,
    $t_s$ und $h_s$ für den Gipfel, $t_F$ für die Flugzeit bis zurück zur Abwurfstelle, Index A für den Aufprall. Grundlagen rechnen mit
    Beträgen ohne Achse (Formel schon aufgelöst, wie beim Anfahren aus dem Stand); ab Vertiefung immer mit Achse und Vorzeichen. Nullpunkt beim
    Fall aus der Ruhe und beim Wurf von einer Höhe am Boden ($z_0 = h$), beim Wurf nach oben an der Abwurfstelle.
  - **Vorzeichen nach einer Wurzel:** Beim Umstellen von $v^2 = v_0^2 - 2\,g\,(z - z_0)$ nach $v$ steht die Richtung in der Aufgabe
    („auf dem Rückweg“, „beim Aufprall“); die Formel mit dem anderen Vorzeichen ist der Fehler `phys-fall-vorzeichen`.
  - **Quadratische Gleichung:** Ansatz mit den Zahlen in SI-Einheiten ohne Einheiten in der Gleichung ($0 = 25 + 8\,t - 4{,}905\,t^2$, Hinweis
    „$t$ in Sekunden“), gelöst mit der Lösungsformel für $a\,t^2 + b\,t + c = 0$ (die $pq$-Formel wäre gleichwertig). Typische
    Fehler beim Lösen: nur durch $a$ geteilt (beide Lösungen doppelt), Minus vor $b$ vergessen (beide mit falschem Vorzeichen); ein
    Vorzeichenfehler unter der Wurzel gäbe meist keine reelle Lösung und fehlt darum. Danach ein eigener Schritt „Sinnvolle Lösung“ mit den
    weitergerechneten Fehlern. Die Zeit bis zu einem Ort kam in „Beschleunigen und Bremsen“ (Plan), nicht in den neuen Baustein.
  - **Zahlen:** Angaben mit zwei gültigen Ziffern; gesuchte Höhen unter dem Gipfel nie unter $0{,}2\,\mathrm{m}$ (bei der Münze waren es sonst
    Zentimeter) und mit allen Stellen angezeigt (vorher stand $0{,}06$ da, gerechnet wurde mit $0{,}064$). Pfeil und Leuchtkugel in
    $\mathrm{km/h}$, damit auch hier umgerechnet wird.
  - **Bild senkrecht:** Strecke als senkrechte Achse $z$ mit Pfeil nach oben, Boden schraffiert, Turm bzw. Brücke als graues Rechteck bei einer
    Abwurfhöhe, Marken links mit gestrichelten Hilfslinien; die Pfeile für $v$ und $a$ stehen mittig auf Höhe des Körpers (vorher ragten sie
    am Boden aus dem Bild). Das Bild endet zur gefragten Zeit (Aufprall, Gipfel, gesuchte Höhe), die Anzeige zeigt dann die Antwort.
  - **Fund in 2a-2:** Bei zwei Größen nacheinander standen im zweiten Teil Folgefehler, deren Ursache im ersten Teil gar nicht zur Wahl
    stand (bei schon aufgelösten Formeln); jetzt nur noch Folgen von Fehlern, die dort als Antwort standen. Aufgefallen, weil sich die Nummern
    mit der neuen Aufgabenart anders verteilen.
  - **Texte „Warum ist das falsch?“** der neuen Fehler und Denkfehler nennen die Regel als Frage oder Hinweis, nicht die Antwort des Schritts
    (wie nach der Prüfung von 2a-2); Ratefallen der Fragen auf Klausurniveau ausgeglichen (die richtige war zu oft die längste).
  - **Nach der unabhängigen Prüfung** (rund 6 200 Aufgaben nachgerechnet, ohne Rechenfehler): eigene Erklärungen an falschen Antworten der
    Fragen 141, 241, 244, 324, 341 und 343 (die allgemeinen Texte der Denkfehler verrieten dort die richtige Antwort); die vertauschten Orte bei
    der Fallzeit heißen „Rechenzeichen beim Umstellen nicht umgedreht“ statt „Anfangs- und Endgeschwindigkeit vertauscht“; „Bremsen mit $a > 0$“
    sagt nicht mehr, die Zeit werde immer negativ (bei der Zeit bis zu einem Ort wird sie nur zu klein); die Lösung nach dem Stillstand heißt
    überall $t_1$; „solange … noch fährt“ heißt „solange sich … noch bewegt“ (auch Gepard, Sprinterin, Paket). Neuer Test: Folgefehler bei zwei
    Größen stehen oben als Antwort.
- 20.11.2026: M13 Schritt 6a-3 (Bild „Graph entsteht mit“ in „Funktion untersuchen“, Spur A). Entscheidungen:
  - **Bild erst nach der Antwort**, in der grünen Rückmeldung unter der Erklärung und über „Weiter“ (dort rollt die Seite nach der
    Antwort hin): Vor der Antwort verriete es sie, und über den Antworten schöbe es sie am Handy aus dem Bild. Nur Schritte mit einem
    neuen Merkmal haben ein Bild (Definitionsbereich, Art jeder Lücke, Wert an der hebbaren Lücke, Nullstellen, Stellen, Schema), nicht
    das Zerlegen und Kürzen.
  - **Nichts vor seinem Schritt:** Die Höhe einer hebbaren Lücke kommt erst mit ihrem Wert bzw. beim Ergebnis (vorher nur ein Strich mit
    „H“ an der Achse), weil der Kringel sonst das Vorzeichen in seinem Feld verriete; die Kurve erst beim Ergebnis; keine Stummel an den
    Nullstellen (Durchgang oder Berührung zeigten die Richtung, also das Schema).
  - **Kein Einblenden von selbst** (Animationen nur auf Knopfdruck): Neues hat einen blassen Hof, die Zahl der Stelle ist fett. Beim
    Ergebnis „Nachzeichnen“ (die Kurve wächst in 2,6 s von links nach rechts, bei „Bewegung reduzieren“ steht sie gleich da).
  - **Schema unter dem Bild wie die Tabelle:** oben die Stellen, darunter N1, P2, H und dazwischen $\oplus$ bzw. $\ominus$ als kleine
    Zeichen (Kreise mit Plus oder Minus statt Schriftzeichen, die nicht jede Schrift hat). Die Felder färben das Bild über der Achse
    (blaugrün) bzw. darunter (orange). Das Schema beim Ergebnis nur, wenn danach gefragt war; Pole, Lücken und Nullstellen immer (sonst
    ließe sich die Kurve nicht lesen).
  - **Ausschnitt:** alle Stellen und die $y$-Achse mit Rand, Höhe symmetrisch um die $x$-Achse (Felder darüber und darunter gleich groß),
    aus dem mittleren Betrag abseits der Pole; jeder breite Ast mindestens auf einem Zehntel seiner Breite zu sehen. Ein schmaler Ast
    zwischen zwei nahen Polen darf ganz über bzw. unter dem Bild liegen (die Höhe wüchse sonst so sehr, dass alles andere flach wird):
    Dann zeigt ein Pfeil die Richtung, und der Satz darunter sagt es (etwa 8 % der Aufgaben). Lineare Achse statt gestauchter, damit
    schräge Asymptoten in 6b gerade bleiben.
  - **Typischer Fehler beim Ergebnis:** mit Vorzeichenschema der vergessene Pol ungerader Ordnung (der rechteste, dann ist links davon
    alles falsch; die Felder des falschen Schemas rot, die Kurve liegt sichtbar außerhalb), sonst die hebbare Lücke als Pol (rot
    gestrichelt); ohne passende Stelle kein Knopf. Ein Pol gerader Ordnung zu vergessen ändert das Schema nicht und fehlt darum.
  - **Nach der unabhängigen Prüfung** (10 200 Aufgaben mit eigener exakter Polynomrechnung nachgerechnet: Stellen, Ordnungen, Kringel,
    Felder, Sätze, Reihenfolge, Fehler und Kurve ohne Befund): Ohne Nullstelle heißt es „keine Nullstelle, denn keine Nullstelle des
    Zählers liegt in $D_f$“ statt „die Kurve trifft die Achse nirgends“ (an einer hebbaren Lücke mit Wert 0 kommt sie ihr beliebig nahe);
    der Browser-Test zu „Bewegung reduzieren“ liest den Zustand jetzt einmal, statt zu warten, bis die Animation vorbei wäre. Bewusst so
    gelassen: Der Ausschnitt steht von Anfang an fest (aus allen Stellen), damit das Bild zwischen den Schritten nicht springt; dass er
    über die schon gezeigten Stellen hinausreicht, verrät keine bestimmte Stelle.
- 20.11.2026: M10 Schritt 2b-1 (Bewegungen: Einholen und Treffen, Spur B). Entscheidungen:
  - **Schritt 2b geteilt** wie 2a: 2b-1 Einholen und Treffen (mit dem Bild für zwei Körper), 2b-2 Bewegung in Abschnitten, 2b-3
    Bewegungsfunktionen. Je Sitzung ein Teil; jeder lässt sich für sich ausprobieren.
  - **Rechenweg je Stufe:** Grundlagen mit der schon aufgelösten Formel ($t = \frac{d}{v_1 + v_2}$ bzw. $\frac{d}{v_1 - v_2}$), weil beide
    gleichzeitig starten; ab Vertiefung immer der Weg der Vorlesung (ein Nullpunkt, eine Uhr, beide Ortsfunktionen, gleichsetzen, erst allgemein,
    dann mit Zahlen); auf Klausurniveau Ortsfunktionen gleich mit Zahlen (wie beim Wurf von einer Höhe), dann quadratische Gleichung mit
    Lösungsformel und „Sinnvolle Lösung“. Der größte Abstand vor dem Einholen (bei gleicher Geschwindigkeit) und die Geschwindigkeit beim
    Einholen kamen dazu, weil sie typische Klausurfragen sind und den häufigsten Denkfehler („beim Einholen gleich schnell“) treffen.
  - **Schreibweise:** Index nach dem Körper ($x_\mathrm{R}$, $v_\mathrm{M}$), Abstand bzw. Vorsprung $d$, späterer Start $t_0$, Fahrzeit des
    später gestarteten $t - t_0$, Abstand $\Delta x$. Aufgaben mit $\mathrm{km/h}$ und Kilometern rechnen in Kilometern und Stunden (Ergebnis
    zusätzlich in Minuten), mit Metern in SI.
  - **Fahrplan als eigene Rechenart** nur auf Klausurniveau und nur geführt: Die Antwort ist eine Uhrzeit, keine Zahl mit Einheit. Uhrzeiten auf
    3 Minuten genau, damit $t_0$ in Stunden aufgeht und die Begegnung auf eine ganze Minute fällt.
  - **Glaubhafte Zahlen:** Wer aus dem Stand anfährt, ist beim Treffen höchstens so schnell wie sein Höchstwert (`vmax`, z. B. Moped
    $12{,}5\,\mathrm{m/s}$); falsche Abstände dürfen negativ sein (so rechnet, wer den Fehler macht), falsche Zeiten nur dort, wo die negative Lösung selbst der Fehler ist.
  - **Bild mit zwei Körpern:** zwei Spuren übereinander statt einer gemeinsamen Straße (bei Gegenverkehr würden sich die Körper sonst
    überdecken), Namen mit Index oben, der zweite Körper in Blaugrün (`--vec-c`; Violett wäre im Dunkeln vom Blau kaum zu unterscheiden), keine
    Fläche unter $v(t)$ (zwei Flächen übereinander wären unlesbar). Das Bild läuft ein Viertel über den Treffpunkt hinaus, damit der Schnittpunkt
    der Kurven sichtbar ist; der Treffpunkt erscheint erst, wenn die Zeit dort ist.
  - **Fund in 2a-3:** Ein Test des Wurfs prüfte die angezeigten Lösungen einer quadratischen Gleichung nur mit fester Toleranz; bei steiler
    Parabel verschiebt schon die Rundung auf drei Ziffern den Wert stärker. Jetzt zählt die Steigung mit. Aufgefallen, weil sich die Nummern mit
    dem neuen Baustein anders verteilen.
  - **Nach der unabhängigen Prüfung** (alle Formeln, Lösungen und Zahlen nachgerechnet, ohne Rechenfehler): Wer in der Vertiefung erst bei
    $t_0$ an einer Stelle vorbeikommt, ist vorher schon unterwegs (im Bild hinter dem Nullpunkt, Gerade unter der Zeitachse), statt dort zu
    stehen; Erklärungen und Fahrzeit sagen dazu „ab dem Augenblick, in dem … an der Brücke ist“. Eigene Bildunterschrift beim Gegenverkehr
    aus dem Stand (der Abstand schrumpft von Anfang an), Hinweis auf die Gerade unter der Zeitachse; die Anzeige im Bild zeigt bei zwei Körpern
    das Tempo ohne Vorzeichen, wie $v_\mathrm{I}$ in den Aufgaben. Eigene Erklärungen an falschen Antworten der Fragen 161, 262, 263, 264, 362
    und 363 (die allgemeinen verrieten dort die Antwort), Frage 363 mit passendem Denkfehler, Frage 264 mit einer immer falschen Antwort statt
    „gleich weit gefahren“. Folgefehler nur aus Formeln, die wirklich zur Wahl standen (verglichen am Inhalt, nicht an der Regel). Sätze:
    „vom Start des Güterzugs“, „Der Hund läuft … lang“, „…, bis der ICE ihn einholt“, „auf einer zweigleisigen Strecke“, $v = a\,t$ ohne
    $t_0$, wo es keinen späteren Start gibt. Neue Tests: Bildunterschrift je Fall, Bild beim Vorbeikommen, Satzbau der Bildbeschreibung.
- 20.11.2026: M13 Schritt 6b-1 (Frage „Asymptoten und Randverhalten“ in „Funktion untersuchen“, Spur A). Entscheidungen:
  - **6b geteilt** in 6b-1 (Frage mit Engine, Fehlern, Karten und Bild), 6b-2 (Klausuraufgabe) und 6b-3 (Skizze wählen, „Herauszoomen“): zusammen
    zu groß für eine Sitzung. Die Klausuraufgabe vor Skizze und „Herauszoomen“, weil der Klausurmodus Vorrang hat.
  - **Code 89** für den neuen Baustein (85 bleibt frei wie in 6a-1 entschieden); die Frage steht hinten in `CURVE_QUESTIONS`, damit die
    Schlüssel und damit alle bisherigen Nummern dieselbe Aufgabe bauen (Test: alle alten Tests unverändert grün).
  - **Nur Gradunterschiede bis 1** ($y = 0$, waagrecht, schräg). Das Skript nennt allgemein das Polynom $h$ als Asymptote, in Übungen und
    Altklausuren kommt aber nur die Gerade vor; eine Parabel als Näherungskurve folgt nur, wenn sie gebraucht wird.
  - **Reihenfolge der Schritte:** schräg erst teilen, dann die Asymptote ablesen; waagrecht erst über die Leitkoeffizienten (der schnelle Weg
    der Vorlesung), dann teilen für den Rest, den die Annäherung braucht; bei $y = 0$ ohne Division (der Rest ist $f$ selbst). Asymptoten vor
    dem Vorzeichenschema wie in den Musterlösungen.
  - **Senkrechte Asymptoten als eigene Frage nur ohne „Definitionsbereich und Lücken“**: Mit dieser Frage stehen die Pole schon fest, die Frage
    wäre nur Abschreiben.
  - **Division der gekürzten Form, ausmultipliziert:** gleiche Asymptote, kleinere Zahlen; die Frage nennt die gekürzte Form. Brüche in $h$ erst ab
    Stufe 3 (Leitkoeffizient 2 oder 3 im Nenner), der Rest hat über dem Nenner immer ganze Zahlen.
  - **„Nicht fertig geteilt“ ist keine falsche Antwort** (ein Rest mit zu hohem Grad ist gleichwertig zur Funktion); dafür Vorzeichenfehler beim
    Abziehen, nur mit der höchsten Potenz zurückmultipliziert und das Minus vor dem Rest verloren.
  - **Die Kurve kreuzt ihre Asymptote nur nah bei den Stellen** (bis $\lvert x\rvert = 8$): Weiter außen zeigte das Bild an den Rändern die falsche
    Seite; der Ausschnitt nimmt diese Stellen mit auf.
  - **Bild:** Pole nach den senkrechten Asymptoten ohne Ordnung („P“), weil das Vorzeichenschema sie später fragt; die Enden der Kurve erst nach
    der Frage zur Annäherung, die ganze Kurve erst beim Ergebnis. Mit Asymptote ist der Ausschnitt breiter (Rand mindestens 4), sonst lagen die
    Enden noch weit weg von der Geraden. Typischer Fehler im Bild nur bei schräger Asymptote mit Achsenabschnitt (die Gerade aus den Leittermen
    liegt dann sichtbar daneben); sonst wie bisher.
  - **Nach der unabhängigen Prüfung** (8 000 Aufgaben mit eigener exakter Polynomrechnung nachgerechnet: senkrechte Asymptoten, Division mit
    jedem Teilschritt, Asymptote, Seiten der Annäherung, Ergebnis, Bild und falsche Antworten ohne Befund; 6 950 alte Nummern unverändert):
    Der Text zum Fehler „nur die Leitterme“ sagt jetzt, dass der Abstand für $x \to \pm\infty$ gegen die Verschiebung geht (vorher „kommt ihr
    nie nahe“, aber die Kurve kann die falsche Gerade schneiden); die Erklärung der senkrechten Asymptoten nennt keine Hochzahl mehr (die
    Ordnung fragt danach das Vorzeichenschema); geteilt wird ohne gemeinsamen Zahlenfaktor und mit positivem Leitkoeffizienten im Nenner wie
    im Schritt „Kürzen“; bei waagrechter Asymptote ohne Divisionsschritt steht die Division in der Erklärung der Annäherung.
- 20.11.2026: M13 Schritt 6b-2 (Klausuraufgabe 1 „Gebrochen-rationale Funktion untersuchen“, Spur A). Entscheidungen:
  - **Teile wie in den Altklausuren** a) Definitionsbereich und Lücken, b) Nullstellen und Achsenabschnitt, c) Asymptoten mit Annäherung, d)
    Vorzeichenschema; die Skizze kommt als eigener Teil mit 6b-3. Punkte je Frage geschätzt (zerlegen, $D_f$, Lücken, Nullstellen, Division,
    Asymptote, Annäherung je 1, Kürzen, Wert an der hebbaren Lücke, $f(0)$, senkrechte Asymptoten je ½, Schema 2), zusammen 8 bis 12.
  - **Art aller Lücken in einer Frage** statt je Lücke: Die Fragen „Was liegt bei $x = 1$ vor?“ verrieten sonst den Definitionsbereich im selben Teil.
    Aus demselben Grund fragt die Klausuraufgabe den Wert „an der hebbaren Lücke“ ohne Stelle, die Division ohne die gekürzte Form und die Annäherung
    ohne die Asymptote.
  - **Senkrechte Asymptoten in der Klausuraufgabe als eigene Frage** (½ Punkt), obwohl a) die Pole schon kennt: In der Klausur gehören sie zu „alle
    Asymptoten“, und so lassen sich Stellen eintippen. In der Tätigkeit bleibt es wie in 6b-1 (nur ohne „Definitionsbereich und Lücken“).
  - **Hebbare Lücke in etwa jeder fünften Aufgabe** (nur bis WS 2019/20 in der Klausur, danach nicht mehr), sonst gemeinsame Faktoren nur so, dass nach
    dem Kürzen ein Pol bleibt; meist eine doppelte Nullstelle, meist schräge Asymptote (wie in den Altklausuren).
  - **Eintippen von Stellen:** mehrere mit Semikolon (das Komma ist das Dezimalkomma; Komma und `{,}` zählen trotzdem als Trenner, weil alle Stellen
    ganze Zahlen sind), eigene Tastatur mit Semikolon-Taste, Hinweis über den Kästchen (`ExamEntries.hint`). Nullstellen mit Ordnung tippt man wie in
    den Musterlösungen ($x_{1,2} = 7$) jede so oft, wie ihre Ordnung ist. Art und Ordnung der Lücken, Division, Annäherung und Schema nur zum Auswählen.
  - **Folgefehler nur im Vorzeichenschema** (aus den eigenen Ordnungen in a) und b)); die übrigen Fragen hängen an der Funktion selbst.
  - **Achsenabschnitt auch in der Tätigkeit** als Schritt nach den Nullstellen: Jeder typische Fehler muss in den Aufgaben vorkommen und auf einer Karte
    stehen, und „Bausteine üben“ soll alles üben, was die Klausuraufgabe fragt. Eigener Zufall aus der Funktion, damit alle Nummern dieselbe Funktion
    und dieselben übrigen Schritte behalten; ohne drei verschiedene Antworten fällt der Schritt weg (dann nennt ihn auch der Arbeitsauftrag nicht).
  - **Nach der Abgabe die ganze Kurve** („Graph entsteht mit“ beim Ergebnis) unter der Angabe, wie beim Graph ablesen.
  - **Nach der unabhängigen Prüfung** (1 500 Klausuraufgaben und 4 800 Aufgaben der Tätigkeit mit eigener exakter Rechnung nachgerechnet, ohne
    mathematischen Befund): Eine eingetippte Nullstelle, die keine ganze Zahl ist, gibt keinen Folgefehler mehr im Vorzeichenschema (vorher stand
    dort eine Kommazahl mit Punkt); Test für den Folgefehler aus den Nullstellen ergänzt. Bewusst nicht geändert: Nach einer falschen Division in c)
    gibt es für Asymptote und Annäherung keine Folgefehler-Punkte, wie bei den anderen Klausuraufgaben mit Rechenschritten.
- 20.11.2026: M10 Schritt 2b-2 (Baustein „Bewegung in Abschnitten“, Spur B). Entscheidungen:
  - **Ein Baustein, zwei Rechenarten:** „abschnitte“ (Abschnitte mit Beschleunigung, Endwerte als Startwerte) und „fahrt-grenzen“ (gleichförmige
    Abschnitte mit Tempovorgabe und Höchstwert des Fahrzeugs). Beide gehören in PHYSIK.md zu „Fahrt in Abschnitten“; als eigene Bausteine wären sie
    in der Auswahl zu klein. Die mittlere Geschwindigkeit über Abschnitte mit gegebenen Strecken und Geschwindigkeiten bleibt in „Gleichförmige
    Bewegung“ (2a-1); hier kommt sie nur mit zwei Grenzen und beim Trapez dazu.
  - **Stufen:** Grundlagen zwei Abschnitte in SI, die Formeln im Tipp; Vertiefung drei Abschnitte (anfahren, gleichförmig, bremsen) mit $\mathrm{km/h}$;
    Klausurniveau senkrecht (Fallschirmsprung „Fall, Bremsen, gleichmäßiges Sinken“ wie in PHYSIK.md, Rakete mit Antrieb) und die Höchstgeschwindigkeit
    aus Abstand und Fahrzeit (quadratische Gleichung; die größere Lösung passt nie, weil Anfahren und Bremsen dann länger als die Fahrzeit dauerten).
    Fahrt mit zwei Grenzen: zwei, drei oder vier Abschnitte, auf Klausurniveau zwei Fahrzeuge und ein späterer Start („um die Wartezeit
    verschieben“ aus PHYSIK.md).
  - **Diagramme als Skizzen zum Antippen** (`Choice.motionSketch`, kleines Bild ohne Zahlen `ui/phys/MotionSketch.tsx`, im Lernbildschirm wie die
    anderen Bilder als Antworten in zwei Spalten): ab Vertiefung der erste Schritt, „zuerst skizzieren“ wie im Vorgehen der Vorlesung. Falsche
    Skizzen kommen aus typischen Fehlern: Form des Orts oder von $a$ an der $v$-Achse, beim Bremsen steigend, Bremsen beim Fallen mit $a < 0$, beim
    Sinken $-g$, nach Brennschluss $0$, beim Fallen $+g$. Die Skizze des Fallschirms hat schematische Dauern (die Sinkzeit ist sonst zwanzigmal so
    lang wie der Rest); echte Zeiten zeigt das Bild beim Ergebnis.
  - **Bild:** `MotionFigure.sections` (Grenzen gestrichelt, Nummern, laufender Abschnitt in der Anzeige) und `aPanel` (drittes Diagramm $a$-$t$ als
    Stufen in `--vec-b`, der Farbe des Pfeils für $a$). Bei der Fahrt mit zwei Grenzen kein $a$-$t$-Diagramm: Die Treppe im $v$-$t$-Diagramm springt,
    das Anfahren ist laut Aufgabe vernachlässigt (steht so im Text und in der Bildunterschrift).
  - **Zwei Körper senkrecht (Treffen in der Luft) nicht gebaut** (war in 2b-1 „bei Bedarf“ vorgemerkt): Das wäre Einholen mit Fall und Wurf, nichts
    Neues zu Abschnitten.
  - **Zahlen:** Im freien Fall des Fallschirmsprungs ohne Luftwiderstand (steht im Text); Bremsen am Schirm höchstens etwa $7\,g$, gleichmäßiges
    Sinken beginnt höchstens bei 70 % der Absprunghöhe. Zweimal beschleunigen: Die zweite Dauer ist so gewählt, dass am Ende etwa die
    Reisegeschwindigkeit erreicht ist (sonst wären Auto und Sprinterin oft unglaubhaft schnell geworden).
  - **Tests anderer Bausteine:** Mit einem weiteren Baustein teilen sich mehr Rechenarten die Aufgabennummern; „Beschleunigen und Bremsen“ und
    „Freier Fall“ sehen darum mehr Nummern an (wie schon in 2b-1).
  - **Nach der unabhängigen Prüfung** (36 000 Aufgaben mit eigener Rechnung aus dem Aufgabentext, 8 000 Bilder: Ergebnisse, Schritte,
    Vorzeichen, Einheiten und Bilder ohne Befund): „$v_1 = \frac{1}{2}\,a_1\,t_1$“ hat jetzt eine eigene Regel `phys-abs-mittel-statt-ende`
    (vorher unter „Faktor $\frac{1}{2}$ vergessen“, obwohl einer dazukommt); beim Sinken heißt die halbe Strecke „bis zum Stillstand gerechnet“
    statt „Faktor vergessen“; eine Antwort der Frage 383 bekommt eine eigene Erklärung (die des Denkfehlers verriet die Lösung); Denkfehler
    passend zugeordnet, dafür zwei neue: „zwei Grenzen miteinander verrechnet“ und „Anfahren und Bremsen ohne Strecke“.
- 20.11.2026: M10 Schritt 2b-3 (Baustein „Bewegungsfunktionen“, Spur B). Entscheidungen:
  - **Ein Baustein, drei Rechenarten:** „ortsfunktion“ (ableiten), „integrieren“ (mit Startwert) und „messpunkte“ (Gerade durch Messwerte); in
    PHYSIK.md drei Zeilen, in der Auswahl als ein Baustein, weil alle drei mit einer Bewegungsgleichung als Funktion der Zeit arbeiten. Mit 2b-3 ist
    Schritt 2 („Bewegungen“) fertig.
  - **Schreibweise:** Funktionen mit Zahlen ohne Einheiten an den Beiwerten, dahinter „($t$ in $\mathrm{s}$, $x$ in $\mathrm{m}$)“, wie in
    Übungsaufgaben üblich; mit Einheiten an jedem Beiwert ($\mathrm{m/s^3}$ …) wurden die Formeln am Handy zu lang. Ergebnisse wie bisher mit
    drei gültigen Ziffern und Einheit. Messwerte als kleine Tabelle (eine Zeile Zeiten, eine Zeile Werte) in einer eigenen Zeile der Aufgabe.
  - **Rechnen mit Polynomen** in eigener kleiner Datei `phys/polynomial.ts` (Beiwerte als Liste, ableiten, integrieren, typische Fehler als falsch
    umgeformte Polynome), nicht mit der Ableiten-Engine von Mathe: Deren Fehlerregeln und Texte gehören zu Mathe, hier braucht es Texte der
    Physik (Startort, Einheit, Tangente) und Kommazahlen. Später nutzbar für Diagramme (Schritt 4) und Drehwinkel als Funktion (Schritt 7).
  - **Stufen:** Grundlagen mit $t^2$ (konstante Beschleunigung), Vertiefung mit $t^3$ (Beschleunigung ändert sich), Klausurniveau mit Bedingung
    ($v = 0$ für den Umkehrpunkt, $a = 0$ für die größte Geschwindigkeit) und quadratischer Gleichung bzw. zweimal integrieren. Umkehrpunkte nie bei
    $x = 0$ (sonst sähe der Denkfehler „Umkehr am Nullpunkt“ richtig aus); Ergebnisse nie genau $0$ (die Toleranz im freien Modus ist relativ).
  - **Situationen mit Maßstab:** 15 Körper, je einer mit Faktor für Orte, Geschwindigkeiten und Beschleunigungen (Spielzeuglok und Mähroboter klein,
    Messwagen und Prüfschlitten groß); glaubhaft heißt im Zeitfenster höchstens $15\,\mathrm{m/s}$ und $10\,\mathrm{m/s^2}$ mal Maßstab. Menschen
    (Radfahrerin, Inlineskaterin, Sprinter) fahren und laufen nie rückwärts und kommen darum beim Umkehrpunkt nicht vor.
  - **Bild:** „Bewegung abspielen“ kann jetzt einen Ruck (`MotionPiece.j`: Beschleunigung ändert sich gleichmäßig, Ort mit $t^3$), dazu Tangente
    (`tangent`, erscheint, sobald die Zeit dort ist), Sekante zwischen zwei Zeiten (`secantSpan`, mit Punkten an den Enden, über der Kurve, damit sie bei
    fast gerader Kurve sichtbar bleibt), Messpunkte als Kreise (`points`) und einen Namen am markierten Punkt (`meet.label`, z. B. „Umkehrpunkt“).
    Messpunkte einer gleichförmigen Bewegung ohne $a$-$t$-Diagramm.
  - **Fehler:** „Startort vergessen“ (Messpunkte) und „Konstante vergessen“ (Integrieren) sind eine Regel `phys-fkt-startwert-vergessen`: beides ist
    der fehlende Startwert der Bewegungsgleichung. „In die falsche Funktion eingesetzt“ (`phys-fkt-falsche-funktion`) deckt Ort statt
    Geschwindigkeit, Geschwindigkeit statt Beschleunigung und umgekehrt ab. Eigene Regeln statt der älteren, wo deren Text nicht passte: Steigung
    falsch herum (`phys-fkt-steigung-kehrwert` statt „Formel falsch herum umgestellt“), Mittel der Endwerte (`phys-fkt-mittel-der-endwerte`: stimmt nur
    bei konstanter Beschleunigung, nicht „Abschnitte gleich lang“).
  - **Nicht gebaut:** Drehwinkel als Funktion (kommt mit Schritt 7), Funktionen als Vektor (bei Bedarf mit den Würfen), Messwerte mit Streuung und
    Ausgleichsgerade (die Vorlesung nimmt Punkte, die genau auf der Geraden liegen).
  - **Nach der unabhängigen Prüfung** (4500 Aufgaben mit eigener Rechnung aus dem Aufgabentext, Wissensfragen nachgerechnet: keine Rechenfehler):
    Wo die Geschwindigkeit negativ sein kann (Vertiefung „momentan“, Klausurniveau „zweimal integrieren“), heißt die Frage jetzt „Welche
    Geschwindigkeit $v(t_1)$ …?“ statt „Wie schnell …?“, und der Betrag ist der typische Fehler `phys-bew-vorzeichen` (frei wurde er vorher als
    „falsch“ gewertet). Die Fehlertexte der Bedingungen ($v = 0$, $a = 0$, $x = 0$) nennen die richtige Bedingung nicht mehr, sondern fragen
    nach ihr; jede falsche Antwort der 13 neuen Wissensfragen hat eine eigene Erklärung, die die Antwort nicht verrät. „Am schnellsten“ heißt
    jetzt „Geschwindigkeit am größten“ (ohne Zeitfenster wächst der Betrag irgendwann über alle Grenzen). „Startwert vergessen“ erklärt
    auch $v_0$; kein doppeltes Minus mehr in den Erklärungen; Lernkarte „Umkehrpunkt“: „sonst kehrte er nicht um“ (mit $v = a = 0$ hält
    ein Körper bei $t^3$ nur kurz an). Katalogbeispiele für alle 33 Regeln.
- 20.11.2026: M13 Schritt 6b-3 (Frage „Skizze“ und Bild „Herauszoomen“, Spur A). Entscheidungen:
  - **Ein Schritt, nicht geteilt:** Skizze und Herauszoomen nutzen dasselbe Bild und denselben Ausschnitt; zusammen passte es in eine Sitzung.
  - **„Skizze“ als eigener Baustein** (wie im Plan unter „Fragen“), Code 90, hinten in der Liste der Fragen, damit alle alten Nummern dieselbe Aufgabe
    bauen. Bis Stufe 2 allein (nach dem Zerlegen nur die Skizze: alle Merkmale im Kopf), ab Stufe 3 nach Vorzeichen, Asymptoten, beidem oder der ganzen
    Untersuchung wie in der Klausur.
  - **Falsche Skizzen sind stimmige Graphen** mit genau einem typischen Fehler, keine Kurven mit Widersprüchen (eine Kurve, die einfach überall
    durch eine doppelte Nullstelle geht, müsste außen auf der falschen Seite der Asymptote landen). Darum wechseln immer zwei benachbarte Stellen
    ihre Art (ein Feld auf der falschen Seite), nur in kleinen Umgebungen der Stellen anders gerechnet; Asymptote und Annäherung bleiben genau. Die
    falsche Seite der Asymptote und die falsche Asymptote nur, wenn die Kurve dabei außen auf derselben Seite der $x$-Achse bleibt (sonst hätte sie
    eine Nullstelle mehr), nicht bei $y = 0$.
  - **Immer vier Skizzen** (wie im Plan): Ohne die falschen Asymptoten hätte etwa jede dritte Aufgabe nur drei gehabt. Gibt es keine drei falschen,
    zieht die Nummer eine andere Funktion. Die gespiegelte Kurve kommt erst nach den anderen Fehlern (sie fällt schon am Vorzeichen ganz rechts auf).
  - **Sichtbar verschieden:** Jede falsche Skizze weicht im Ausschnitt um mindestens 15 % der Höhe von $f$ ab; ein Feld zählt nur, wenn darin ein
    Stück Kurve im Bild liegt (nur ein Pfeil für einen Ast außerhalb des Bilds wäre zu unauffällig).
  - **Unter den Skizzen nur die Stellen** (Pole, Nullstellen, hebbare Lücken), keine weiteren Zahlen: Am Handy stehen zwei Skizzen nebeneinander, mehr
    Zahlen wären zu klein. Falsch gewählt ist der falsche Bereich rot hinterlegt.
  - **Herauszoomen bei jeder Asymptote**, nicht nur bei schrägen: Auch eine waagrechte Asymptote zeigt so, dass sich die Kurve anschmiegt. Zweimal viermal
    so breit (wie „Hineinzoomen“ dreimal um den Faktor 4); der Satz danach vergleicht den Abstand mit dem ersten Ausschnitt nur, wenn er außen kleiner ist
    (nahe einer doppelten Nullstelle entfernt sich die Kurve erst noch, das fand ein Test).
  - **Klausuraufgabe 1 mit Teil e) Skizze** (1 Punkt), dafür die Annäherung ½ statt 1: Sonst kämen bis zu 12,5 Punkte heraus, in den Altklausuren sind
    es 8 bis 12 mit Skizze.
  - **Annäherung beim Ergebnis in zwei Zeilen:** In einer Zeile ragte sie am Handy hinaus (seit 6b-1 unbemerkt).
  - **Nach der unabhängigen Prüfung** (21 000 Skizzen mit eigener Rechnung an der angezeigten Funktion, im Bild ohne Befund): Eine falsche Skizze
    muss auch außerhalb des Bilds stimmig sein. Bei schräger Asymptote hätte die falsche waagrechte Asymptote weit draußen eine Nullstelle mehr
    verlangt; jetzt prüft die Engine bis zum Zehntausendfachen der Bildbreite, damit fällt diese Skizze bei schräger Asymptote praktisch immer weg.
    Ein Test prüft jedes Feld jeder Skizze auf ein festes Vorzeichen ohne 0 bis dorthin. Der Vorlesetext der Skizzen ist jetzt ohne LaTeX-Befehle.
    Bewusst nicht geändert: Bei einer doppelten Nullstelle sieht das falsche „Berühren“ in der Skizze eher wie ein abgerundetes V aus (die Umgebung,
    in der anders gerechnet wird, ist klein, damit die Nachbarstellen unberührt bleiben).
- 20.11.2026: M13 Schritt 7a (Frage „Tangenten“, Spur A). Entscheidungen:
  - **Schritt 7 geteilt** in 7a (Frage mit Engine, Fehlern, Karten, Bild beim Ergebnis), 7b (Punkt außerhalb, parallele Tangenten, Parameter, „liegt der
    Punkt auf der Tangente?“), 7c (Klausuraufgabe) und 7d (Bild „Berührstelle ziehen“): wie bei 6a und 6b, sonst passt es nicht in eine Sitzung. Die
    Klausuraufgabe vor dem Bild, weil der Klausurmodus Vorrang hat.
  - **Tangenten als Frage in „Funktion untersuchen“** (wie im Plan), aber mit eigenen Funktionen: In der Klausur kommen Tangenten an Polynomen,
    Brüchen und e-Funktionen (oft $e^{x}$ mal Winkelfunktion) vor. Darum zwei neue Bausteine in der Gruppe „Funktionen“: „Polynome“ und „Mit
    e-Funktion“ (der Plan nennt sie schon; „mit ln“ kommt mit Schritt 8). Sie gehen bisher nur mit Tangenten; die übrigen Fragen bleiben bei
    gebrochen-rationalen Funktionen, alle alten Nummern bauen dieselbe Aufgabe.
  - **Funktion je Nummer vorab** (eigener Zufall): So zieht die App nur Tangenten mit einer angekreuzten Funktion, ohne die Aufgabe zu bauen.
  - **Rückwärts gebaut:** Jede Funktion entsteht aus ihrer Ableitung mit ganzen Nullstellen; so sind Stellen, Höhen und Tangenten exakt und ohne
    Taschenrechner lösbar (die Klausur erlaubt ihn meist, die App rechnet trotzdem exakt, mit $e$ als Zahl).
  - **Art über den Vorzeichenwechsel von $f'$**, nicht über $f''$: Er entscheidet immer, auch bei $f''(x_0) = 0$ (Falle der Klausur: doppelte Nullstelle
    von $f'$ = Sattelpunkt; in Stufe 5 dreifache Nullstelle = Extremum trotz $f'' = 0$). Der $f''$-Test steht auf der Lernkarte.
  - **Eigene Fehler fürs Ableiten** (Vorsilbe `unt-tan-d-`) statt der Fehler aus „Ableiten“: Diese brauchen den Ableitungsbaum der Engine und ihre
    Texte nennen die Stelle im Baum; hier ist die Ableitung jeder Form von Hand aufgeschrieben, damit sie wie in der Klausur ausgeklammert dasteht
    ($f'(x) = (x^{2} + 2x - 3)e^{x}$). Die Tests lesen jede angezeigte Ableitung ein und vergleichen sie mit dem Differenzenquotienten.
  - **Berührpunkt und Steigung in einem Schritt:** Einzeln hätten sie oft keine drei Antworten gehabt; zusammen gibt es immer genug (vertauscht,
    Folgefehler der Ableitung, falsches Vorzeichen der Stelle, $e^{0}$).
  - **Waagrechte Tangenten als $y = f(x_0)$** mit der Stelle in Klammern; die Punkte H, T, S stehen beim Ergebnis.
  - **Bild beim Ergebnis vorerst ruhend** (Graph mit Tangenten aus `FunctionGraph`), das Ziehen der Berührstelle kommt mit 7d. Der typische Fehler
    $(x + x_0)$ nur, wenn die rote Gerade im Bild liegt.
  - **Abwechslung:** Ohne Gegenmittel hatten in Stufe 2 alle kubischen Funktionen mit waagrechten Tangenten eine Stelle bei 0 (die andern bekamen beim
    Lösen von $f'(x) = 0$ keine drei Antworten). Jetzt gibt es dort den Fehler „eine Lösung vergessen“, die Stelle 0 kommt seltener, und die Form
    nennt die Vorzeichen der Stellen.
  - **Nach der unabhängigen Prüfung** (4950 Aufgaben mit eigener Rechnung, Mathematik ohne Befund): Texte zu „Warum ist das falsch?“ dürfen
    kein Beispiel nehmen, das als Aufgabe vorkommt (beim Tangens jetzt $\sin x + 2\cos x$); bei $\ln 1$ und „$e^{kx} = 1$“ nennen sie die Regel,
    rechnen aber die Stelle nicht mehr vor. Doppeltes Vorzeichen im Rechenweg und die lange waagrechte Tangente bei $x = 0$ behoben, Tests dazu.
    Mehr Abwechslung bei $e^{\pm x}$ mal Winkelfunktion (vorher nur 20 verschiedene Funktionen); Parabeln jetzt auch mit waagrechter Tangente
    (Stelle nie 0, neuer Fehler „nicht durch die Zahl vor $x$ geteilt“), vorher fielen sie dort mangels dritter Antwort immer weg.
- 20.11.2026: M10 Schritt 3a-1 (Tätigkeit „Kräfte“ mit Freikörperbild zum Antippen und Newtons Axiomen, Spur B). Entscheidungen:
  - **Schritt 3a geteilt** wie 2a und 2b: 3a-1 Freikörperbild und Newtons Axiome (neue Eingabe, neues Bild, Tätigkeit „Kräfte“), 3a-2 Kraft
    und Beschleunigung ($\sum F = m\,a$ mit den Bewegungsgleichungen, Brems- und Antriebskraft, Faktorfragen; damit auch frei), 3a-3 Gewicht und
    Gravitation (Masse und Gewicht, $g$ auf anderen Himmelskörpern, Gravitationsgesetz). Grund: Die neue Eingabe mit Bild, Prüfung und
    Gegenprobe ist allein schon ein voller Schritt.
  - **Eingabe wie im freigegebenen Entwurf** („Freikörperbild antippen“): Pfeile im Bild und Zeilen der Liste schalten dieselbe Wahl, einmal
    „Prüfen“, danach je Kraft „richtig“, „gehört nicht dazu“ mit Begründung, „vergessen“ mit Begründung oder „richtig weggelassen“; die Begründung
    steht gleich da (wie im Entwurf), nicht hinter „Warum ist das falsch?“. Technisch ein Schritt mit `multi` (wie „Wähle alle richtigen“) und dem
    Bild `forces`; vergessene Kräfte zählen als eigener Fehler (`Choice.missedRuleId`, z. B. „Normalkraft vergessen“), damit auch sie in der
    Fehlerstatistik und beim gezielten Üben stehen. Freikörperbilder sind erzeugte Aufgaben: keine Wiederholung, darum ohne den Satz „Die Frage
    kommt später noch einmal“.
  - **Eigenes Bild statt der Zeichnung der Mechanik:** Spur C zeichnet Tragwerke (Balken, Lager, Gelenke) und lässt Pfeile mit Richtung setzen;
    Physik braucht Körper auf Unterlagen, an Seilen, auf der schiefen Ebene, im Aufzug, auf dem Lkw und nur Pfeile zum An- und Abwählen. Darum
    `ui/phys/ForceFigure.tsx` mit Daten aus `engine/phys/forces.ts` (Szene, Pfeile, Namen, Ausschnitt). Was beide brauchen (Namen mit Lichthof
    über dem Bild, Pfeilspitzen), ist gleich gemacht.
  - **Pfeile wie im Entwurf:** am Angriffspunkt (Gewichtskraft im Schwerpunkt, Normal- und Reibungskraft an der Berührfläche, Seilkraft am
    Seil), nur die Kraft der Stange endet an der Fläche, auf die sie drückt. Länge im Verhältnis der Beträge, mindestens 24 Bildpunkte; ein Pfeil,
    der im Körper beginnt, ragt mindestens 14 Bildpunkte heraus. Falsche Pfeile, die einen anderen fast verdecken würden (fast parallel und
    dichter als 7 Bildpunkte), kommen in dieser Aufgabe nicht vor. Namen weichen einander, den Pfeilen und den Körpern aus; der Pfeil der
    Bewegung ($v$) sucht sich einen freien Platz. Gleich benannte Pfeile (zwei Mal $F_\mathrm{N}$, einmal richtig, einmal senkrecht nach oben)
    sind Absicht: Gefragt ist die Richtung, die Zeile darunter nennt sie in Worten.
  - **Zeilen nennen, wer auf wen wirkt** („von der Erde auf das Buch, senkrecht nach unten“, „vom Buch auf den Tisch“): So lässt sich jede
    falsche Kraft am Text erkennen (Gegenkraft auf die Unterlage, Kraft auf einen anderen Körper, Kraft von etwas, das nicht berührt). Kräfte ohne
    Urheber (Kraft in Bewegungsrichtung, Trägheitskraft) stehen nur mit ihrer Richtung da: dass niemand sie ausübt, ist der Fehler.
  - **Baukasten:** 14 Szenen, je Stufe vier bis fünf, alle auch gespiegelt (links und rechts in den Texten mit). Grundlagen: liegt, hängt,
    fliegt nach dem Wurf, gleitet auf glattem Eis. Vertiefung: schiefe Ebene (haftet; rutscht gleichförmig oder schneller), gezogene Kiste
    (waagrecht oder schräg, gleichförmig oder schneller), Klotz an der Wand, Lampe an zwei Seilen. Klausurniveau: Kiste auf dem anfahrenden oder
    bremsenden Lkw, Stapel (unterer oder oberer Körper), Klotz und Gewichtsstück über eine Rolle (mit oder ohne Reibung, einer der beiden
    Körper), Aufzug (vier Fälle aus Fahrtrichtung und Beschleunigung), Schlitten oder Kiste am Seil den Hang hinauf. Je Aufgabe alle richtigen
    und ein bis drei falsche Kräfte, höchstens sechs Zeilen. Ab Vertiefung folgt „Resultierende Kraft“ (das richtige Bild steht darüber), auf
    Klausurniveau bei Aufzug und Rolle „Kräfte vergleichen“ ($F_\mathrm{N}$ mit $F_\mathrm{G}$ bzw. $F_\mathrm{S}$ mit $F_{\mathrm{G},2}$).
  - **Gegenprobe:** Jede Szene rechnet die Beträge der richtigen Kräfte aus Masse, Winkel, Reibungszahl und Beschleunigung; der Test zerlegt sie
    selbst und prüft $\sum \vec F = m\,\vec a$ in allen Szenen und Fällen. Haft- und Gleitreibung bleiben unter $1{,}0 \cdot F_\mathrm{N}$.
  - **Newtons Axiome:** Wissensfragen (Trägheitsprinzip, Zuordnen der drei Axiome, Kraft und Gegenkraft, Pferd und Wagen, Inertialsysteme,
    Zusammenstoß, Waage im freien Fall) und die Rechenart „Gegenkraft“ auf denselben Szenen: Welche Kraft ist die Gegenkraft? Falsch sind die
    Kraft, die sie im Gleichgewicht aufhebt (Gewicht und Normalkraft), die Gegenkraft einer anderen Kraft und „es gibt keine“; ab Vertiefung
    Betrag und Richtung („kleiner, weil die Erde viel schwerer ist“, „nur in Ruhe gleich groß“). Auf Stufe 1 auch die gezogene Kiste, damit es
    genug verschiedene Aufgaben gibt.
  - **Noch nicht frei:** Die Tätigkeit hat bis 3a-2 kein Ergebnis zum Eintippen („Frei kommt bald“). Antworten der Fragen sind so lang
    gewählt, dass die richtige mal die längste, mal die kürzeste, meist in der Mitte ist (Test „Ratefallen“).
  - **Nach der unabhängigen Prüfung** (alle 14 Szenen mit eigener Rechnung: keine falsche oder fehlende Kraft, Richtungen und Antworten
    richtig): Die falsche Antwort „Kraft im Gleichgewicht“ bei der Gegenkraft bekommt eine eigene Begründung (beide wirken auf denselben
    Körper; Gleichgewicht nur, wo er wirklich ruht). „Größer und kleiner nach der Fahrtrichtung“ gibt es nur noch beim Bremsen; sonst heißt der
    Fehler „Die Kraft gegen die Beschleunigung für die größere gehalten“ (`phys-fk-vergleich-gegen`). Begründungen von Denkfehlern verraten
    keine Antwort mehr; wo der allgemeine Text es täte (Pferd und Wagen, Zusammenstoß, Waage im Aufzug, Kiste auf dem Lkw), haben die
    Antworten eine eigene Begründung mit einer Frage statt der Lösung, und beim Auto mit gleichbleibender Geschwindigkeit passt der neue
    Denkfehler „nur bremsende oder antreibende Kräfte als resultierende gesehen“. Bei der Gegenkraft verrät Schritt 1 ab Vertiefung nicht mehr
    Betrag und Richtung (die fragt Schritt 2). Die falsche Seilkraft bei zwei Seilen gehört jetzt zu einem Seil (vorher war sie als Summe beider
    eigentlich wahr). „Wirkt“ bei nur einer Kraft; Gleiter auf der Luftkissenbahn durch ein Glas auf der Theke ersetzt (er schwebt, es gäbe keine
    Berührung); beim Wagen „Rollreibung“. Neue Tests: Richtung der richtigen Antwort zur resultierenden Kraft gegen die Beschleunigung der
    Szene, Vergleich gegen die Beträge, Lage und Betrag jedes falschen Pfeils nach seinem Fehler, Gegenkraft vertauscht die Körper,
    Katalogbeispiele.
- 20.11.2026: M10 Schritt 3a-2 (Baustein „Kraft und Beschleunigung“ in „Kräfte“, Spur B). Entscheidungen:
  - **Ein Baustein, zwei Rechenarten:** „kraft-beschleunigung“ (Grundlagen eine Formel aus $F = m\,a$ in SI bzw. zwei Kräfte längs der Fahrt;
    Vertiefung Kraft und Bewegung in beide Richtungen mit Umrechnen; Klausurniveau mehrere Kräfte mit Ansatz, allgemeiner Lösung, Grenzfall,
    Einsetzen) und „kraft-faktor“ (wie „bremsweg-faktor“ der Bewegungen, jetzt mit Masse und Kraft). Beide frei; damit hat „Kräfte“ den freien
    Modus, Freikörperbild und Axiome bleiben dort geführt (wie Wissensfragen).
  - **Schritt „Grenzfall prüfen“** auf Klausurniveau vor dem Einsetzen (der letzte Schritt muss die Zahl sein, sonst kein freier Modus): Was folgt
    aus der allgemeinen Lösung, wenn $F_\mathrm{A}$ fast $F_\mathrm{W}$ ist, sehr viel Zeit bleibt, kein Widerstand wirkt? Falsche Antworten mit
    eigenem Fehler `phys-kb-grenzfall`; die Antworten sind ähnlich lang (Test „Ratefallen“).
  - **Fehler wiederverwenden:** Umrechnen und Bewegungsgleichungen haben schon Fehler mit Texten (`phys-bew-…`, `phys-vorsatz-nicht-umgerechnet`,
    Faktorfragen `phys-bew-faktor-…`); sie zählen jetzt auch in „Kräfte“ (`KRAEFTE_BORROWED`, Fehlerstatistik und gezieltes Üben dort). Neu sind nur
    die Fehler, die es erst mit Kräften gibt (`phys-kb-…`, 10). „Resultierende Kraft null“ (`phys-fk-res-null`) steht als falscher Ansatz.
  - **Bild „Kräfte längs der Fahrt“** mit dem Freikörperbild aus 3a-1: nur die waagrechten Kräfte (im Verhältnis der Beträge), senkrecht heben sich
    Gewichtskraft und Normalkraft auf (steht in der Erklärung). Bei großen Fahrzeugen wären die senkrechten Pfeile sonst viel länger als Antrieb
    und Widerstand, und die wichtigen Pfeile schrumpften auf die Mindestlänge. Dazu „Bewegung abspielen“ beim Ergebnis.
  - **Zahlen glaubhaft:** Anschieben von Hand mit kleinen Beschleunigungen (zwei Personen zusammen einige hundert Newton), Flugzeuge rollen nie aus
    (Kilometer weit), Schuss und Schlag (Puck, Fußball) immer aus der Ruhe, in den Grundlagen Massen nur bis 50 t (sonst sehr große Zahlen in kg).
    Kräfte ab $10\,\mathrm{kN}$ in Kilonewton (dann auch der Fehler „Vorsatz nicht umgerechnet“).
  - **Ratefallen in 3a-1:** „Sie zeigt senkrecht nach unten“ heißt jetzt „…, zur Erde hin“; vorher war die richtige Antwort „Sie ist $0$: Die Kräfte
    heben sich auf.“ in der Vertiefung zu oft die längste (der Test schlug an, sobald die neuen Rechnungen die Mischung änderten).
  - **Nach der unabhängigen Prüfung** (alle Rechnungen, Einheiten, allgemeinen Lösungen, Grenzfälle und Faktoren nachgerechnet: richtig): Satz ohne
    Lücke, wenn sich bei der Anfahrzeit Masse und Kraft ändern („wenn die Endgeschwindigkeit gleich bleibt“, Test gegen Lücken); „weniger
    Beschleunigung“ statt „weniger Verzögerung“ beim Anfahren; jede falsche Antwort der neuen Wissensfragen hat eine eigene Begründung mit einer
    Frage (die allgemeinen Texte der Denkfehler hätten Antworten verraten); Anschieben mit kleinen Beschleunigungen; Flugzeuge ohne Ausrollen;
    Akkusativ in den Antworten zum Ausrollen; Hinweis zur Einheitenprobe passend zur gesuchten Größe.
- 20.11.2026: Die App wird ausdrücklich für das Maschinenbau-Studium gebaut (Nutzer). Als Nächstes nach dem laufenden Plan
  kommt **M15 Konstruktion 1** (Fertigungsverfahren, fertigungsgerechtes Gestalten, Toleranzen und Passungen), gleich nach
  dem Schema von M14; früher als Spur E, falls die Klausur im Januar liegt. Danach wachsen die Fächer mit jedem Semester.
- 22.11.2026: GitHub-Konto des Nutzers seit 20.11.2026 gesperrt (Einspruch läuft). Nutzer: bis zur Freischaltung auf
  seinem Windows-PC weiterbauen, damit der Max-Plan nicht ungenutzt verfällt; danach den ganzen Stand in **einem** Pull
  Request zurück zu GitHub. Aufbau: eine Zentrale auf dem PC statt GitHub, volle Prüfung lokal statt auf GitHub, nach
  jedem Schritt eine Sicherung in OneDrive, Fernsteuerung vom Handy mit eigenem Arbeitsordner je Sitzung
  ([LOKAL.md](LOKAL.md)). Kein neues GitHub-Konto (könnte als Umgehung der Sperre gelten).
- 22.11.2026 (M5 Schritt 2b-2, Spur D): Das **Erstarrungsintervall** auf Klausurniveau fragt in zwei Schritten: erst die
  Linie, an der die Erstarrung endet (Namen von Linien, also ohne Ablesetoleranz), dann $\Delta T$ in K. Getrennte
  Temperaturfragen nach Beginn und Ende gingen nicht: Bei Achsen mit Strichen alle 100 oder 200 °C lagen die falschen
  Temperaturen fast nie einen ganzen Strich von der richtigen entfernt (Regeln §6). Leicht erkennbare falsche Werte (negativ,
  „273 dazu“, Endziffer 3) füllen nur auf; jede Aufgabe hat mindestens einen falschen Wert aus einem Ablesefehler (vorher war
  die Lösung in gut der Hälfte der Aufgaben ohne Ablesen zu erraten). Aus der inhaltlichen Prüfung: Al₂Cu, das sich beim
  langsamen Abkühlen ausscheidet, macht kaum fester (wenige große Teilchen, Kapitel 6), deshalb nennt die richtige Antwort
  keine Festigkeit mehr; drei Texte „Warum ist das falsch?“ verrieten die Antwort (eigene Texte, neue Regel
  `wk-zd-ende-liquidus`); „übereutektisch“ in der Frage auf Legierungen eingeschränkt, deren Senkrechte die eutektische
  Waagrechte trifft (sonst kein Eutektikum); Eisen und Blei bei 1600 °C statt „über 1538 °C“ (Blei siedet bei etwa 1749 °C);
  die Erklärung zum Ende der Erstarrung nennt keine Temperaturen (sie wichen von den gerundeten Werten im nächsten Schritt ab).
- 22.11.2026 (M5 Schritt 2c-1, Spur D): **Schritt 2c geteilt** in 2c-1 („Im Bild antippen“ und Abkühlkurve als Bild) und 2c-2
  („Beschriften“), damit jeder Teil sicher in eine Sitzung passt. „Beschriften“ baut auf den Nummern im Bild aus 2c-1 auf.
  - **Antippen allgemein:** Eine Antwort ist eine nummerierte Stelle im Bild (`Choice.spot`); das Bild zeichnet Flächen
    (Felder) oder Streifen entlang einer Kurve (Abschnitte) zum Antippen und die Nummern. Dieselben Antworten stehen als Knöpfe
    „Feld 3“ darunter (Tastatur, Vorlesehilfe, sehr schmale Felder am Rand), wie beim Antippen von Pfeilen in der Mechanik.
    Nummern statt Namen, weil Namen im Bild die Antwort verrieten; jede Stelle des Bilds ist eine Antwort (keine Stelle, die
    beim Antippen nichts tut), darum bis sechs Antworten statt vier.
  - **Abkühlkurve als Bild** neben dem Diagramm auf derselben Temperaturachse (Konstruktionsansicht aus WERKSTOFFKUNDE.md),
    schematisch: Abschnitte mit Schmelze und Kristallen flacher (Kristallisationswärme), zwei feste Phasen etwas flacher (damit
    der schwache Knick an der Solvus sichtbar wird), Haltepunkte waagrecht mit fester Dauer (keine Aussage über die Menge des
    Eutektikums). Namen der Knicke stehen als Liste unter dem Bild statt an der Kurve (dort fehlte am Handy der Platz).
  - **Fehler beim Antippen** folgen dem, was man verwechselt hat: gesucht $S + \alpha$, getippt $\alpha$ heißt „zweite Phase im
    Einphasenfeld gesehen“ (umgekehrt wie beim Ablesen eines Punkts). Unmischbare Systeme gibt es bei „Feld antippen“ nicht
    (jedes Feld hat dort zwei Phasen, die Texte über Ein- und Zweiphasenfelder passen nicht); bei der Abkühlkurve hat dort jede
    Verwechslung den neuen allgemeinen Fehler `wk-zd-ak-abschnitt`. Fragen nach Abschnitten sagen „in dem nur Schmelze und
    α-Mischkristalle vorliegen“: Auf einem Haltepunkt liegen drei Phasen vor, „nur“ schließt ihn aus. Nie gefragt: der erste
    Abschnitt (nur Schmelze, zu leicht); Abkühlkurven mit Nummern nur, wenn jeder Abschnitt im Bild mindestens 22 Einheiten lang
    ist (sonst lägen die Nummern übereinander).
  - **Nach der unabhängigen Prüfung:** Bei manchen Kurven lagen zwei Nummern so dicht, dass ein Tipp auf die falsche Nummer
    die richtige traf; jetzt rechnet die Engine die Lage der Nummern (`pieceMarks`), Kurven mit Nummern unter 26 Einheiten
    Abstand gibt es nicht, und jede Nummer liegt näher an ihrem Abschnitt als an jedem anderen (Test). Nummern in Feldern
    lassen den Tipp an das Feld darunter durch (vorher ragte ihre Tippfläche in schmale Nachbarfelder). Tipp und Fehlertext
    sagten „rechts β“ auch bei der Linse (dort gibt es nur α): jetzt „Gibt es zwei Arten von Kristallen, …“; ein Feld mit zwei
    Phasen liegt auch am Rand des reinen Stoffs. Auf Vertiefung (Diagramm mit Namen) heißt ein falsch angetippter Abschnitt
    „Abschnitt verwechselt“ statt eines Fehlers beim Lesen von Feldern (außer über und unter der eutektischen Waagrechten).
    Bei genau eutektischer Legierung erstarrt in der Erklärung „die ganze Schmelze“. Reine Kristalle A + B kühlen wie eine
    Phase ab (etwas flacher nur bei zwei Arten von Mischkristallen, wo sich etwas ausscheidet).
- 22.11.2026 (M13 Schritt 7b, Sitzung entschieden): Die weiteren Tangenten-Arten kommen je Funktion ab der Stufe, ab der sie sich
  sauber rückwärts bauen lassen: durch einen Punkt mit Polynomen nur als Parabel (bei kubischen Funktionen gibt es fast nie drei ganze
  Berührstellen), mit e-Funktion nur mit P auf der Geraden $y = mx + c$ (sonst nur näherungsweise lösbar, also eine Berührstelle);
  Parameter mit e-Funktion nur an der Stelle 0 (sonst stünde $e$ in $a$). Die Punktprobe ist leicht und kommt nur in Stufe 3 und 4.
  Fehlt einer Nummer die gewählte Art, zieht sie nur unter den Arten, die es mit ihrer Funktion gibt (Stufe 1 und 2 unverändert).
  `FunctionGraph` zeigt jetzt die Namen der Punkte (bisher nannte der Bildtext B, H, T, ohne dass sie im Bild standen).
- 22.11.2026 (M5 Schritt 2c-2, Spur D, Sitzung entschieden): Frageart „Beschriften“.
  - **Aussehen:** Bild oben, darunter ein Kasten mit der gewählten Nummer und den Namen als Knöpfe, darunter alle Nummern mit
    ihrem Namen (zwei Spalten am Handy) und „Prüfen“. Nach einem Namen springt die Wahl zur nächsten Nummer ohne Namen; eine
    Nummer wählt man auch im Bild (Feld, Linie oder Abschnitt antippen) oder in der Liste. Die gewählte Stelle ist im Bild
    in der Farbe des Gebiets hervorgehoben. So bleiben Bild und Namen am Handy nah beieinander; die Liste mit aufklappbaren
    Zeilen von „Zuordnen“ hätte das Bild beim Wählen weit nach oben geschoben. Geprüft wird einmal wie beim Zuordnen.
  - **Linien:** eigene Nummern auf der Linie (`lineMarks`), nur im Diagramm ohne Namen und ohne Farben (die Farben verrieten,
    welche Linien gleich heißen); jede Linie einzeln, also beide Äste der Liquidus. Felder und Linien nie im selben Bild
    nummeriert (zwei Arten von Nummern verwirren); auf Klausurniveau erst die Felder, dann die Linien in zwei Schritten.
  - **Waagrechte als „Soliduslinie“:** zählt als richtig (Regeln §4), mit dem Hinweis auf ihren eigenen Namen; dafür
    `MatchRow.alsoRight`. Bei der peritektischen Waagrechten auch (wie bei „Linie benennen“: dort ist „Soliduslinie“ nie
    eine falsche Antwort), der Hinweis sagt, dass das nur für das Stück zwischen α und β gilt.
  - **Richtung der Fehler:** Wer Feld F den Namen G gibt, hält F für G, wie wer beim Antippen nach G gefragt F antippt; die
    Fehler sind also die des Antippens mit vertauschten Rollen (Feld S + α nur „S“ genannt: „nur eine Phase genannt“). Neu ist
    nur „gebogene Linie für die Waagrechte gehalten“.
  - **Auswahl:** nur erfundene Systeme mit mindestens vier Feldern (eutektisch, Randlöslichkeit, peritektisch); Linse und
    Unmischbarkeit hätten drei Felder und zwei Linien. Abkühlkurve beschriften auf Klausurniveau nur mit mindestens vier
    Abschnitten. Namen gemischt, nie in der Reihenfolge der Nummern; rechts nur Namen, die im Bild vorkommen (wie beim Zuordnen).
  - **Nummern der Aufgaben:** Die neuen Aufgabenarten verschieben, welche Aufgabe hinter einer Nummer der Stufen 2 und 3
    steht (Anteile je Art); die Browser-Tests nehmen neue Nummern mit denselben Eigenschaften. „Die Frage kommt später noch
    einmal“ steht nur noch bei Wissensfragen (erzeugte Aufgaben kommen nicht wieder).
  - **Browser-Tests am PC:** Port über `E2E_PORT` wählbar (Standard 4173), weil mehrere Sitzungen gleichzeitig testen.
  - **Nach der unabhängigen Prüfung:** Linien beschriften nur noch bei Randlöslichkeit und Peritektikum (eutektisch ohne
    Löslichkeit: drei Linien, zwei Namen, die einzige Waagrechte verriet alles); der Test vergleicht beim Haltepunkt jetzt auch
    die genannte Umsetzung mit der Waagrechten, die die Senkrechte trifft; die peritektische Waagrechte steht mit ihrer Regel in
    REGELN-WERKSTOFFKUNDE.md §4, und ein Test hält ihre Nummer auf dem Stück zwischen α und β; Vorlesehilfen hören nach dem
    Prüfen „richtig“ oder „falsch“ je Nummer.
- 22.11.2026 (M13 Schritt 7c, Sitzung entschieden): Die Klausuraufgabe „Tangenten“ nimmt die Aufgaben der Tätigkeit in Stufe 4 oder 5
  und teilt sie wie die Altklausuren in Teile (waagrecht mit Art etwa die Hälfte, die anderen Arten je etwa ein Zwanzigstel bis Zehntel).
  Punkte 3,5 bis 7,5 statt der ganzen Spanne 2 bis 9: Die kleinsten Klausuraufgaben fragten nur eine Tangente ohne Ableitung mit
  Kettenregel, die größten hatten einen Grenzwert dabei (der eigene Baustein ist). Folgefehler dort, wo die spätere Frage sich mit dem
  eigenen Wert sauber neu rechnen lässt; die Tangente nach einem falschen Parameter rechnet mit dem richtigen (wie ein Kontrollwert, nur
  ohne ihn zu zeigen). Kästchen ohne eigenen Wert bekommen `valueOf: () => null`: Sonst nimmt `grade.ts` die geerbte Funktion
  `Object.prototype.valueOf` und damit das Kästchen-Objekt als Wert (trat beim Eintippen der Tangente auf).
- 22.11.2026 (M5 Schritt 3a-1, Sitzung entschieden): Schritt 3 „Hebelgesetz und Gefüge“ ist geteilt in 3a-1 (Thema mit
  Rechnungen, Bild „Hebel“, erste Wissensfragen), 3a-2 (Wissensfragen auf 15 je Stufe, Erstarrungsweg, Gewichts- und
  Atomprozent), 3b (Gefügekreise an der Abkühlkurve, $R_m$ über der Zusammensetzung) und 3c (Klausur-Karte, Überblick,
  Klausuraufgabe 9), damit jeder Teil sicher in eine Sitzung passt. Dazu:
  - **Werte wie abgelesen:** Die Enden der Konode rechnet die Diagramm-Engine; die Aufgabe nennt sie auf ganze Prozent
    gerundet, und alle Antworten rechnen genau mit diesen Zahlen (Regeln §6: Rechnungen nennen die abgelesenen Werte). Nur
    Lagen mit Armen von mindestens 3 Prozentpunkten (nahe einer Linie reagiert der Hebel stark auf Ablesefehler). Knapp unter
    der eutektischen bzw. peritektischen Waagrechten stehen die Eckwerte an den Enden.
  - **Anteil der Rechnungen 2/3:** Das Thema ist vor allem Rechnen; bei „Zustandsdiagramme lesen“ ist es die Hälfte, sonst ein
    Viertel.
  - **Gefügeanteile schon in der Vertiefung,** dort nur ohne Löslichkeit im Festen (der Hebel endet an der Achse). Die
    Hauptfalle „Phase statt Gefüge“ kommt so früh als falsche Antwort; Randlöslichkeit erst auf Klausurniveau.
  - **Bild „Hebel“:** eigene, einfache Ansicht statt des ganzen Diagramms: Konode als waagrechter Hebel mit Drehpunkt $c_0$,
    Klammern für die Arme, im Ergebnis ein Anteilsbalken und gestrichelte Linien vom Arm zum Anteil der Phase gegenüber („über
    Kreuz“). Unter der Frage ohne Anteile und ohne Längen der Arme (sie wären die Antwort); bei der Frage nach den
    Primärkristallen und nach der Grenze von β in % B gar kein Bild (der Hebel zeigte die Antwort an seinem Ende).
  - **Abwechslung:** Lagen werden nach System und Feld gleich oft gewählt, nicht nach Zahl der Lagen (große Felder wie
    A + B kamen sonst zu oft dran).
  - **Unterlagen:** Zahlen der Rechenaufgaben auf den Folien 13, 14 und 23 sind nicht bekannt; alle Rechnungen nutzen nur die
    erfundenen Systeme A–B, ihre Zahlen kommen aus der Engine.
  - **Nach der unabhängigen Prüfung:** Texte zu „Warum ist das falsch?“, die die Antwort verrieten, sind neutraler oder stehen
    als eigener Text an der Antwort; „β liegt nahe am reinen B“ ist weg (beim Peritektikum liegt β in der Mitte); Fragen zu
    untereutektischen Legierungen mit Randlöslichkeit sagen, dass die Senkrechte die eutektische Waagrechte trifft (im
    Randfeld gibt es kein Eutektikum); Fragen zur Solidus nennen die Linse (die eutektische Waagrechte heißt auch
    Soliduslinie); nahe einer Linie reagiert vor allem das Verhältnis der Massen stark auf Ablesefehler (der Anteil ändert sich
    höchstens um den Ablesefehler geteilt durch die Konode); bei den Primärkristallen eigener Fehler „unter- und übereutektisch
    verwechselt“ statt „Seite verwechselt“ (die Lage zu $c_E$ zählt, nicht die zur Mitte der Achse).
- 22.11.2026 (M13 Schritt 7d, Sitzung entschieden): Das Bild „Berührstelle ziehen“ steht nur beim Ergebnis (und in der
  Klausuraufgabe nach der Abgabe, auf der Lernkarte), nicht bei den Fragen: Vorher verriete es die Berührstellen. Bis zum ersten
  Ziehen zeigt es das fertige Bild mit beiden Tangenten; beim Ziehen erscheinen die Tangenten der Lösungen erst, wenn der Regler auf
  ihnen stand. Der Regler startet an der Stelle unter bzw. über P (typischer Fehler „P ist der Berührpunkt“). Stellen im Abstand
  1/20, damit die ganzen Berührstellen genau auf einer Stelle liegen; der Regler rastet nur beim Annähern ein (bis 3 Stellen davor),
  sonst käme man mit den Pfeiltasten nicht mehr von einer Lösung weg; mit Finger oder Maus bleibt er auf der Lösung, bis der Finger
  mehr als 3 Stellen weiter ist, und wer über eine Lösung hinwegzieht, hält dort an (nach der unabhängigen Prüfung). „Berührstelle wandern lassen“ läuft in 7 s über alle Stellen,
  hält an jeder Lösung 1,2 s und bleibt zum Schluss auf der letzten Lösung stehen. Kein zweites Bild mit dem Abstand als Funktion von
  $x_0$: Die gestrichelte Strecke bei $x = x_P$ und der Satz darunter zeigen dasselbe einfacher.
- 22.11.2026 (M13 Schritt 8a, Sitzung entschieden): 8a geteilt in 8a-1 (Definitionsbereich, Nullstellen, Ableitung, Monotonie,
  Extrema mit e und ln) und 8a-2 (Randverhalten mit Begründung), weil der Schritt für eine Sitzung zu groß ist und das Randverhalten
  die meiste neue Rechenarbeit braucht. Die Kurvendiskussion nutzt die vorhandenen Fragen „Definitionsbereich und Lücken“ und
  „Nullstellen mit Ordnung“ mit, dazu die neue Frage „Monotonie und Extrema“ (bisher nur mit e und ln) und die neue Funktion „Mit ln“.
  Eigene Nummern „diskussion.3-4711“ (Funktion und Fragen aus der Nummer), damit die Nummern der gebrochen-rationalen Aufgaben
  gleich bleiben. Der Definitionsbereich kommt bei e und ln nur zusammen mit den Nullstellen (allein wäre er bei e fast immer ℝ).
  „f' nachweisen“ ab Stufe 4: Der Auftrag nennt f', gefragt ist der Ansatz, der dorthin führt (die falschen Ansätze sind typische
  Fehler und führen nicht zu f'); in Stufe 1 steht f' zur Kontrolle unter der Aufgabe, ab Stufe 2 wählt man den Ansatz ohne Vorgabe.
  Monotonie-Intervalle schließen die Stellen mit f' = 0 ein, eine Lücke im Definitionsbereich trennt zwei Intervalle („fallend auf
  (0, 1) und auf (1, e]“), ein Sattelpunkt nicht. Bei (x² + bx + c)·e^{±x} haben f und f' nur bei einer doppelten Nullstelle von f
  beide ganze Nullstellen; die aus f' gebaute Form (zwei Extrema) kommt darum nur ohne die Frage nach Nullstellen.
- 25.11.2026 (M13 Schritt 8a-2, Sitzung entschieden): Randverhalten in zwei Fragen statt einer: erst die Grenzwerte beider Ränder
  zusammen (falsche Paare aus typischen Fehlern an einem oder beiden Rändern, wie bei der Umkehrfunktion), ab Stufe 2 dann
  „Begründung“ für den Rand mit unbestimmter Form ($0 \cdot \infty$, $\frac{\infty}{\infty}$). Falsche Begründungen sind Fehlschlüsse,
  die oft sogar den richtigen Grenzwert liefern („0 mal etwas ist 0“, „der Nenner wächst, also gegen 0“, „ln x ist beschränkt“,
  L'Hospital auf ein Produkt) oder das Wachstum falsch herum vergleichen. Die richtige Begründung ist der Vergleich des Wachstums
  (e-Funktion vor jeder Potenz, jede Potenz vor ln x); die Rechnung mit L'Hospital steht in der Erklärung. Bei x/ln x kommt die Lücke
  bei 1 als dritte Frage dazu. Ohne unbestimmte Form (c·e^{quadratisch}, Polynome in ln x) gibt es keine Begründungsfrage, der Grund
  steht in der Erklärung. Nummern: Ob eine Nummer das Randverhalten fragt, zieht ein eigener Zufall nach den alten (Anteil 25 % in Stufe
  1 und 2, dort allein; 30 % bzw. 45 % ab Stufe 3, dort meist zu den anderen Fragen dazu, zu 20 % allein); alle anderen Nummern bauen
  dieselbe Aufgabe wie vorher (an 475 Nummern geprüft). Im Bild Asymptoten violett gestrichelt, ein Kringel bei (0 | 0), wohin die
  Kurve läuft, ohne dass der Punkt dazugehört, und „Herauszoomen“, wo die Annäherung so langsam ist, dass man sie im ersten Ausschnitt
  nicht sieht (ln x gegen eine Potenz): so weit hinaus, bis der Abstand zur Achse höchstens halb so groß ist. Mit Randverhalten richtet
  sich der Ausschnitt nach allen Nullstellen und Extremstellen der Funktion, auch wenn nicht nach ihnen gefragt ist.
- 22.11.2026 (M5 Schritt 3a-2, Sitzung entschieden): „Gewichts- und Atomprozent“ ist ein eigenes Unterthema (ab Vertiefung) statt
  ein Teil von „Massen der Phasen“: Es rechnet mit Molmassen, nicht mit dem Hebel, und lässt sich so gezielt ankreuzen. Gerechnet wird
  mit den Molmassen des PSE der App (eine Nachkommastelle), genannt in der Aufgabe; nur Paare, deren Gewichts- und Atomprozent mindestens
  8 % auseinander liegen (sonst fiele die Hauptfalle „beides gleich“ weg, etwa bei Cu-Ni und Cu-Zn), intermetallische Phasen nie 1 : 1
  und ohne Fe₃C (ein Carbid, keine intermetallische Phase; Fe-C kommt mit Kapitel 8, Hinweis der unabhängigen Prüfung).
  Beim Erstarrungsweg stehen die Gefügeanteile im Satz auf ganze Prozent gerundet, der genaue Wert in der Erklärung: Mit drei Ziffern war
  die richtige Antwort fast immer die längste, weil die Werte typischer Fehler oft glatt sind (Ratefallen-Test). Liegen Knick und
  Haltepunkt der Abkühlkurve zu eng (Legierung nahe an $c_E$), zeigt das Ergebnis statt der Abkühlkurve den Hebel mit den Anteilen. In
  der Vertiefung hat jede zweite Aufgabe den Schritt „Was geschieht danach?“ (sonst zu wenig Abwechslung mit nur drei Systemen).
- 25.11.2026 (M13 Schritt 8b-1, Sitzung entschieden): Schritt 8b ist geteilt wie 8a (8b-1 Krümmung und Wendepunkte, 8b-2 Wertemenge,
  globale Extrema und Skizze, 8b-3 Klausuraufgabe, 8b-4 Bild f, f', f'' untereinander, 8b-5 Probeklausur „Nur Analysis“); die Klausuraufgabe
  kommt vor dem neuen Bild, weil der Klausurmodus Vorrang hat. Wendestellen stehen exakt da, auch wenn sie keine Zahl r·e^q sind (x₀ ± √2/2 bei
  der Glocke, ln(2 ± √3) über u = e^{kx}, e^{8/3} bei ln x/√x); wo das nicht geht, fragt die Nummer nicht nach der Krümmung: bei
  (x² + bx + c)e^{±x} ohne Sattelpunkt (die Wendestellen sind dort irrational, mit irrationaler Hochzahl in der Höhe) und bei x(ln x − c) ab
  Stufe 2 (f'' = a/x hat nur einen typischen Fehler beim Ableiten). Wendestellen weiter draußen als |x| = 5 bzw. x = 25 kommen nicht vor
  (das Bild würde unbrauchbar). Krümmungsintervalle sind wie die Monotonie-Intervalle an den Wendestellen geschlossen. Im Bild färbt
  mit Krümmung die Krümmung die Kurve (blau links-, orange rechtsgekrümmt), auch wenn die Monotonie mitgefragt ist; ihre Farben erklärt
  der Satz darunter. Der Ergebniskasten verkleinert Formeln jetzt bis 0,6 wie Antworten und die Gleichung oben (bei 0,7 ragten
  Wendepunkte mit ln(2 ± √3) am Handy heraus).
- 25.11.2026 (M5 Schritt 3b-1, Sitzung entschieden): Schritt 3b ist geteilt in 3b-1 (Gefügekreise an der Abkühlkurve und die Aufgabe
  „Welches Gefügebild passt?“) und 3b-2 ($R_m$ über der Zusammensetzung), damit jeder Teil sicher in eine Sitzung passt. Dazu:
  - **Gefüge als Flächen:** Ein Kreis ist in acht Körner geteilt (Voronoi um feste Keime, drei Anordnungen je nach System und
    Legierung). Jede Schicht eines Korns ist eine verkleinerte Kopie um seinen Keim, so wachsen die Kristalle aus ihrem Keim, und die
    Flächen haben genau die Anteile aus dem Hebel (Massenanteile als Flächenanteile, schematisch; ein Test misst die Flächen). Das
    Eutektikum zeigt Streifen beider Phasen im Verhältnis seiner Zusammensetzung, je Korn anders gedreht (Kolonien); Ausscheidungen
    sind gleich große Punkte mit zusammen dem Anteil aus dem Hebel, unter 0,5 % zeichnet das Bild keine.
  - **Ein Kreis je Abschnitt der Abkühlkurve** statt je Knick: Nummern wie beim Antippen an der Kurve, darunter die Kreise und eine
    Liste in Worten. Der Kreis zeigt das Ende des Abschnitts (die meisten Primärkristalle kurz vor dem Haltepunkt), bei einem Haltepunkt
    dessen Mitte (halb umgesetzt), bei Schmelze und Kristallen, die an der Solidus enden, die Mitte (am Ende wäre fast alles fest).
    Unmischbare Stoffe haben kein Gefügebild (dort lägen Schichten übereinander, kein Schliffbild).
  - **Aufgabe:** nur erfundene eutektische Systeme; Vertiefung eine Frage (fest unlöslich, beschriftet), Klausurniveau zwei Fragen
    nacheinander (in der Schmelze, dann im Festen; jede dritte Aufgabe im Randfeld). Im Kreis stehen die Namen (S, E, die Kristalle),
    die Antworten haben die Beschreibung in Worten für Vorlesehilfen. Die falschen Bilder nutzen vorhandene Fehlerregeln, deren Texte
    auch zum Bild passen; neu ist nur „Eutektikum als einzelne Körner“ (Phasenanteile statt Gefüge im Bild). „Anteile vertauscht“
    nur, wenn die beiden Teile mindestens 30 Prozentpunkte auseinander liegen (sonst sähe das Bild fast gleich aus).
  - Das Ergebnis des Erstarrungswegs zeigt seither die Abkühlkurve mit Gefügekreisen, wenn ihre Nummern Platz haben.
  - Weil die neue Aufgabe zum Thema gehört, haben sich Aufgabennummern verschoben (Browser-Test: 2-10020, 3-10050 statt 2-10000,
    3-10018).
  - **Nach der unabhängigen Prüfung:** Im Randfeld heißt das falsche Bild „Eutektikum statt Kristallen“ (und im Erstarrungsweg der Satz
    „erstarrt auf einmal als Eutektikum“) „Eutektikum im Randfeld“: Der Text von „Eutektikum zuerst“ lässt die Restschmelze zu $c_E$
    wandern, das gibt es dort nicht. Für fehlende Ausscheidungen in den Primärkristallen ein eigener Fehler (die Senkrechte selbst schneidet
    unter $T_E$ keine Linie mehr, nur die Grenze der Primärkristalle sinkt). Die Erklärung in der Schmelze nennt den Anteil des Bilds statt
    einer Rechnung mit gerundeten Enden. Beim Peritektikum bleibt der α-Kern so groß wie direkt unter $T_P$; was sich im Festen ändert,
    zeigt das Bild als Ausscheidung (sonst wuchs der Kern beim Abkühlen). Tests prüfen jetzt jedes falsche Bild auf seinen Fehler, die Zahl
    der Erklärung gegen das Bild und die Texte im Randfeld.
- 26.11.2026: M11 Schritt 2c-2a (Freischneiden Stufe 5: drei Teile mit zwei Gelenken, Spur C, lokal ohne GitHub). Entscheidungen:
  - **Schritt 2c-2 geteilt:** 2c-2a drei Teile mit zwei Gelenken und die Streckenlast über dem Gelenk, 2c-2b Walzen aufeinander
    und Stehleiter mit Seil. Walzen und Seil zwischen zwei Teilen brauchen neue Verbindungen (Berührung, Seil) und ein neues
    Bild (Kreis); zusammen wäre das für eine Sitzung zu groß gewesen.
  - **Teil für Teil statt eines Bilds der drei getrennten Teile:** Drei Teile mit zwei Lücken passen am Handy nur klein in eine
    Antwort (die Lücken brauchen je 90 Bildpunkte). Darum fragt Stufe 5 nach dem ganzen Tragwerk und dann nach jedem Teil allein
    (vier Schritte); über der Frage steht das Gelenkstück des Teils davor, damit „gegengleich“ entscheidbar ist. Die drei
    getrennten Teile zeigt das Ergebnis in einem breiteren Bild mit demselben Maßstab wie das Tragwerk (`PlanarFigure.width`).
  - **Namen:** Gelenke $G$ (links) und $H$ (rechts), Gelenkkräfte $F_{Gx}$, $F_{Gy}$ und $F_{Hx}$, $F_{Hy}$: zwei verschiedene
    Wechselwirkungen, darum zwei Namen. Lager A bis D von links nach rechts.
  - **Streckenlast über dem Gelenk:** nur rechteckig (gleiche Höhe $q_0$ auf beiden Stücken), links und rechts verschieden lang,
    damit ihre Ersatzkraft nie genau im Gelenk sitzt. Der neue Fehler `tm-frei-strecke-gelenk` zeigt die Ersatzkraft $F_q$ der
    ganzen Streckenlast an dem Teil, auf dem ihre Mitte liegt; am anderen Teil fehlt dann sein Stück. Er ist bei beiden
    Nachbarn sicher unter den falschen Bildern, ebenso „gleich gerichtet“ bei jedem Teil nach dem ersten.
  - **Bestimmtheit:** immer fünf Lagergrößen und vier Gelenkkräfte für neun Gleichungen. Gemessen an 4000 Szenen liegt das Maß
    „nicht beinahe beweglich“ (Determinante nach Normieren) bei Gelenkträgern auf senkrechten Lagern ab 0,0006, sonst ab 0,003;
    Grenze 0,0003.
- 26.11.2026 (M5 Schritt 3b-2, Sitzung entschieden): Festigkeit $R_m$ über der Zusammensetzung.
  - **Form der Kurve aus den Feldern am unteren Rand** (Legierungen nach langsamem Abkühlen), schematisch und ohne Zahlen: im
    Mischkristall Gerade zwischen den reinen Metallen plus Verfestigung mit $\sqrt{x(1-x)}$ (steigt mit dem gelösten Anteil, gleich zu
    Beginn steil; bei der Linse Maximum zwischen den reinen Metallen, „jedes Metall verfestigt das andere“). Im Feld mit zwei festen
    Phasen die Gerade zwischen den Werten an den Grenzen; mit Eutektikum liegt der Wert bei $c_E$ darüber, und daneben verbinden Geraden
    Grenze und $c_E$ (die Gefügeanteile wechseln linear zwischen Primärkristallen und Eutektikum). Das reine Metall mit der höheren
    Schmelztemperatur ist etwas fester, nur damit die Gerade nicht waagrecht liegt; keine Aufgabe fragt danach. Die Höhe im Bild ist für
    den richtigen und alle falschen Verläufe eines Systems gleich, damit die Antworten vergleichbar sind.
  - **Nur, was WERKSTOFFKUNDE.md sagt, wird abgefragt:** Randfelder steigen mit dem gelösten Anteil, zwei Phasen etwa auf einer Geraden,
    das Eutektikum darüber (feines Gefüge), Cu-Ni mit Maximum dazwischen, Festigkeit und Härte steigen, Bruchdehnung und Leitfähigkeit
    sinken. Keine Frage behauptet, das Eutektikum sei der größte Wert des ganzen Systems oder wo genau das Maximum der Linse liegt.
  - **Aufgabe „Welcher Verlauf passt?“** nur mit erfundenen Linsen und eutektischen Systemen. Falsche Verläufe bei Randlöslichkeit nur
    Tal, Gerade und Bogen: Die Randfelder sind unten so schmal (4 bis 6 %), dass „Mischkristall wird weicher“ oder „ohne Verfestigung“ im
    kleinen Bild kaum anders aussähe. Die Linse hat deshalb nur drei Antworten. Auf Klausurniveau „etwas mehr B“ nur an Legierungen, wo das
    Eutektikum wirklich entsteht (zwischen den Enden der eutektischen Waagrechten), bei der Linse nur nahe den reinen Metallen (bis 15 %
    bzw. ab 85 %; die Vorlesung sagt nur „Maximum dazwischen“, nahe den reinen Metallen ist die Richtung sicher); markiert mit einer Senkrechten (neuer Zusatz `s<c>` am Zustandsdiagramm), nicht mit der Kurve, die die Antwort zeigte.
  - Die Beschreibung der Antwortbilder ist einfacher Text ohne Formeln (nur für Vorlesehilfen). Die Bänder unter der Kurve heißen in
    Texten „grau hinterlegt“ bzw. ohne Farbe: Im dunklen Design ist der Grund schwarz, „weiß“ stimmte dort nicht.
  - Weil die neue Aufgabe zum Thema gehört, haben sich die Nummern der Stufen 2 und 3 wieder verschoben (Browser-Tests: 3-10012,
    2-11476, 3-10004, 3-10005, 2-10105, 3-10025).
  - **Nach der unabhängigen Prüfung:** Drei „Warum ist das falsch?“-Texte verrieten die Antwort ihrer Frage (Größe der Bestandteile beim
    Eutektikum, „im β-Mischkristall ist A gelöst“, „Fremdatome verzerren das Gitter“ wörtlich wie die richtige Antwort); sie fragen jetzt
    nur noch zurück. Kein Text sagt mehr allgemein, die Schmelztemperatur habe nichts mit der Festigkeit zu tun (stimmt so nicht), nur, dass
    die tiefe Schmelztemperatur des Eutektikums seine Festigkeit nicht erklärt. `wk-hebel-rm-geloest` heißt „Grundmetall und gelösten Stoff
    vertauscht“ und passt auf beide Seiten. Linse nur bis 15 % bzw. ab 85 %. Sechs neue verbotene richtige Antworten (Regeln §7), der Test
    für „das Eutektikum entsteht dort“ prüft den Haltepunkt auf der Senkrechten.
- 26.11.2026 (M10 Schritt 3a-3, Sitzung entschieden, Plan freigegeben): Baustein „Gewicht und Gravitation“ in „Kräfte“ statt einer eigenen
  Tätigkeit (passt zu Masse und Gewicht, Freikörperbild und $F = m\,a$). Dazu:
  - **Daten:** Masse und Radius der Himmelskörper aus frei zugänglichen Tabellen, so gewählt, dass $g = G\,\frac{M}{R^2}$ die üblichen Werte
    ergibt (Mond 1,62, Mars 3,71 mit dem Äquatorradius 3397 km, Jupiter 24,8 mit dem Radius bis zur Wolkenobergrenze am Äquator). Die App rechnet
    $g$ anderer Himmelskörper immer aus diesen Daten, damit Aufgaben zueinander passen; nur die Erde hat überall 9,81 (aus den Daten kämen 9,82,
    die Drehung der Erde fehlt darin; die Aufgabe „Mensch auf der Erde“ sagt das als Unterschied in Prozent). $G = 6{,}674 \cdot 10^{-11}$ steht in
    jeder Aufgabe.
  - **Abstand der Mittelpunkte** als eigener Schritt („Welcher Abstand gehört ins Gravitationsgesetz?“), ohne Bild in diesem Schritt (die
    Maßlinien verrieten die Antwort), mit Bild im nächsten. Die Höhe, in der die Gewichtskraft auf einen Bruchteil sinkt, kommt in drei Schritten
    (Zusammenhang $\sim \frac{1}{r^2}$, $r$, dann $h = r - R$). Kein Punkt, an dem sich zwei Anziehungen aufheben, keine Satellitenbahnen (laut
    PHYSIK.md nicht in der Vorlesung; die Kreisbewegung kommt in 3d).
  - **Bilder** als Freikörperbild (keine neue Bildart): derselbe Körper am Kraftmesser auf der Erde und am anderen Ort, der Pfeil beginnt am
    unteren Rand auf der Wirkungslinie durch den Schwerpunkt (sonst verschwänden kurze Pfeile im Körper), Länge genau im Verhältnis der $g$;
    zwei Kugeln mit Maßlinien, beide Gravitationskräfte aus den Mittelpunkten, gleich lang (3. Axiom), „nicht maßstäblich“. Die Bildunterschrift
    steht im Zusatz zum Ergebnis. Der freie Modus zeigt das Freikörperbild jetzt auch (vorher nur „Bewegung abspielen“); das gilt auch für
    „Kraft und Beschleunigung“.
  - **Fehler:** $F_\mathrm{G} = m\,g$ nutzt die Fehler von $F = m\,a$ (mal und geteilt, Kehrwert, Masse nicht in kg); Fallversuch und
    Faktorfragen nutzen die der Bewegungen. Werte über viele Zehnerpotenzen (Kräfte zwischen $10^{-8}$ und $10^{22}\,\mathrm{N}$, Massen bis
    $10^{24}\,\mathrm{kg}$) zeigt eine eigene Zahlenschreibweise, weil die bisherige unter $10^{-9}$ zu 0 rundete und über $10^{21}$ scheiterte.
- 26.11.2026 (M13 Schritt 8b-2a, Sitzung entschieden): Schritt 8b-2 ist geteilt in 8b-2a (Wertemenge und globale Extrema) und 8b-2b
  (Skizze wählen), weil die Skizzen für e und ln neue Bilder brauchen (die aus 6b-3 sind für gebrochen-rationale Funktionen gebaut) und
  beides zusammen nicht sicher in eine Sitzung passt. Dazu: Globale Extrema und Wertemenge beziehen sich auf ganz $D_f$ (wie in den
  Altklausuren); die „Randwerte“ sind dort die Grenzwerte an den Rändern, ein abgeschlossenes Intervall kommt nicht vor. Die Wertemenge
  fragt nur bei Funktionen mit Hoch- oder Tiefpunkt (sonst gäbe es nichts zu vergleichen). Fehlende Angaben stehen im Auftrag (Extrema
  ohne die Monotonie, Grenzwerte nur in Stufe 1); ab Stufe 2 kommen die Grenzwerte als eigener Schritt ohne Begründung, auch wenn der
  Baustein „Asymptoten und Randverhalten“ nicht angekreuzt ist (die Wertemenge kommt ohne sie nicht aus). Im Bild ist $W_f$ blaugrün statt
  orange wie bei der Umkehrfunktion, weil Orange hier schon fallende bzw. rechtsgekrümmte Stücke färbt. Die Tests nehmen für die Mengen
  mit Wertemenge ab Stufe 3 nur ein Drittel der Aufgaben (die Datei dauerte sonst doppelt so lang); die Wertemenge allein die volle Zahl.
  Neue Nummern mit der Frage: im Browser-Test 4-11, 5-16, 3-24 und 5-68 statt 4-3, 5-1, 3-21 und 5-3.
  Die Tests der Kurvendiskussion stehen je Stufe in einer eigenen Datei (am Stück 11 Minuten, aufgeteilt etwa 5). Im vollen Lauf auf dem
  Windows-PC überschritten danach zwei schwere Tests anderer Teile ihre eigene Zeitgrenze (allein deutlich darunter): „Gleichungen lösen“
  Stufe 5 jetzt 120 s wie alle Tests, die Fallen beim Ableiten 300 s.
- 27.11.2026 (M5 Schritt 3c, Sitzung entschieden): Klausurmodus der Werkstoffkunde.
  - **Aufbau wie Mathe** (`examBlocks` am Fach statt `exam` an den Gebieten wie Chemie): ein Überblick mit allen Klausuraufgaben des
    geschätzten Bauplans, auch denen, die noch kommen. `ExamBlock.count` und `ExamBlocks.of` sind dafür freiwillig (ohne: „Bauplan geschätzt:
    Es liegen keine Altklausuren vor“), Punkte $[0, 0]$ heißen „Punkte offen“ (Aufgaben 12 bis 17 zu den Kapiteln 8 bis 14), der Satz zur
    Probeklausur steht im Katalog (`mockNote`). Mathe sieht genau aus wie vorher.
  - **„Wiederholen“ über Fragen** (`reviewQuestions`): Werkstoffkunde besteht vor allem aus Wissensfragen wie Chemie; die Karte zählt die heute
    fälligen Fragen aller Themen und führt zu `#/wiederholen/werkstoffkunde`. Ganze Klausuraufgaben kommen nicht in die Wiederholung (bei Mathe
    schon); sonst gäbe es zwei Wiederholungen, von denen die Karte nur eine zeigt.
  - **„Themen üben“ statt „Bausteine üben“** (`ExamBlock.topics`): Eine Klausuraufgabe der Werkstoffkunde gehört zu mehreren Themen. Der Knopf
    stellt die Mischung des Fachs auf Klausurniveau und kreuzt nur die passenden Themen und Unterthemen an (Aufgabe 9: Diagrammtypen, Felder und
    Linien, Zustand und Konode, Abkühlkurven, Peritektikum; Hebelgesetz, Phasenanteile, Gefügeanteile, Erstarrungsweg).
  - **Klausuraufgabe 9 „Zustandsdiagramm“, 12 Punkte** in fünf Teilen auf einem unbeschrifteten Diagramm mit nummerierten Feldern (wie das
    Aufgabenblatt der Vorlesung): Typ 1 und Merkmal 1, zwei Felder je 1, Abkühlkurve von $c_0$ 2, im markierten Punkt (Legierung $c_1$ bei $T$)
    Feld, linkes und rechtes Ende der Konode und ein Anteil je 1, Teil e) für $c_0$ 2. Alle Fragen erst „auf Papier“; kein `final`, jede Frage
    zählt für sich.
  - **Eigener Punkt für d) (nach der unabhängigen Prüfung):** Zuerst nahmen c) bis e) dieselbe Legierung wie der Hebel. Weil sich über die
    Achsen fast nur Punkte im großen Feld α + β bzw. A + B sicher ablesen lassen, war die Abkühlkurve in allen Aufgaben „Knick → Haltepunkt“,
    das Feld in d) zu 90 % fest, und Teil e) verriet den Typ (Erstarrungsintervall genau bei den peritektischen Systemen). Jetzt markiert ein
    Punkt im Diagramm die Legierung $c_1$ von d) (wie in der Vertiefung, Abstand zu den Linien wie dort und nicht auf der Nummer eines Felds); das
    Feld wird zuerst gewählt, gleich wahrscheinlich unter allen Zweiphasenfeldern. $c_0$ für c) und e) wird nach der Art seiner Abkühlkurve
    gewählt (Knick → Haltepunkt, Knick → Knick, mit schwachem Knick, Knick → Haltepunkt → Knick). Die Texte der Schritte nennen die Legierung
    von d) $c_1$. Unter 1000 Aufgaben: vier Arten von Abkühlkurven (die häufigste 58 %), in d) 62 % Felder mit Schmelze, Teil e) bei
    eutektischen Systemen beides.
  - Der Auftrag von d) („lies die Enden der Konode ab“) zeigt, dass dort zwei Phasen liegen; so steht es auch in echten Aufgaben. Die Antworten
    „nur eine Phase“ bleiben trotzdem, sie prüfen den Denkfehler.
  - **Nur eutektische (mit und ohne Randlöslichkeit) und peritektische Systeme** (40 : 30 : 30): Beim unmischbaren Typ gibt es keine Konode, und
    das Zweiphasenfeld der Linse ist so schmal, dass sich über die Achsen kaum ein Punkt sicher ablesen lässt (eine Legierung in zwei von drei
    Systemen). Als falsche Antwort beim Typ bleiben beide.
  - **Teil e) je nach Legierung:** Trifft $c_0$ das Eutektikum, meist (65 %) Primärkristalle und ihr Anteil „sobald die Legierung ganz erstarrt
    ist“ (direkt unter $T_E$, Werte selbst ablesen), sonst Ende der Erstarrung und Erstarrungsintervall (auch peritektisch und im Randfeld). Die
    Gefügeanteile rechnen ohne Folgefehler: $c_E$ und die Löslichkeitsgrenze sind keine eigenen Fragen. Wiederholung: Aufgabe 9 hat keine
    Wissensfragen, falsche Antworten zählen nur in die Fehlerstatistik.
  - **Fragen verraten nichts:** Keine Frage und kein Auftrag nennt eine Phase, eine Linie außer der Liquidus oder den Typ; die Konode heißt
    „linkes“ und „rechtes Ende“, der Anteil „der Phase am linken Ende“. Ein Test prüft das für 200 Aufgaben.
  - **Folgefehler beim Hebel:** Der Anteil rechnet mit den eigenen Enden, wenn sie beiderseits von $c_1$ liegen; dann stehen das eigene Ergebnis,
    seine typischen Fehler und das ganz richtige zur Wahl (mindestens vier Antworten, aufgefüllt mit Fehlern der richtigen Rechnung). Liegt ein
    eigenes Ende auf der falschen Seite (anderes Ende, $c_1$ selbst), gibt es keinen sinnvollen Hebel, und die Frage rechnet mit den richtigen
    Enden weiter.
  - Nach der Abgabe zeigt das Blatt die Lösung im Bild (`ExamTask.figure` und `resultFigures`, allgemein): beschriftetes Diagramm mit Punkt und
    Konode, Abkühlkurve mit Gefügekreisen. Die Bilder lädt `ExamParts.tsx` erst bei Bedarf. `#/wiederholen/<fach>` verweist jetzt bei allen Fächern
    mit Klausur-Überblick dorthin (vorher nur Chemie).
- 27.11.2026: M11 Schritt 2c-2b (Freischneiden Stufe 5: Walzen aufeinander, Stehleiter mit Seil, Spur C, lokal ohne GitHub).
  Entscheidungen:
  - **In Stufe 5 statt eigener Stufe:** Walzen und Stehleiter sind etwa jede dritte Aufgabe der Stufe 5 (eigener Zufall je Nummer,
    `PAIR_SHARE` 35 %); die übrigen Nummern bleiben dieselben Ketten aus drei Teilen (auch die Nummern der Browser-Tests und der
    Lernkarte „Mehrere Gelenke“). Mit dem Baustein „Lager“ kommt immer die Kette (Walzen und Leiter haben keine Lager davon). Neue
    Menge der Bausteine in Stufe 5: „Seile“ und „Glatte Berührung“ zusammen (Walzen am Seil, Stehleiter).
  - **Walzen:** die untere auf dem Boden und an einer Wand oder einer schrägen Fläche (Rinne), die obere darauf und an einer Wand, an
    einer schrägen Fläche oder an einem Seil an ihrem Mittelpunkt; Radien 0,6 bis 1 m, Mittelpunkte unter 30° bis 60°; an einer
    schrägen Fläche rechts nur 30° bis 40°, sonst schnitte die Fläche die untere Walze. Namen nach der Rolle, nicht von links nach
    rechts: $A$ Boden, $B$ seitlich an der unteren, $C$ zwischen den Walzen, $D$ an der oberen; die Kraft der Berührung heißt nach dem
    Punkt ($F_C$), die Gewichte $G_1$, $G_2$ (wie $G$ in Stufe 3). Nur Gewichte als Lasten: Alle Kräfte gehen durch die Mittelpunkte,
    die Momentenbedingung ist von selbst erfüllt (darauf baut die Lernkarte).
  - **Bild der Walzen:** Kreise mit Mittelpunkt, Boden, Wände und schräge Flächen als lange Flächen mit Schraffur (neu
    `face` an der glatten Berührung), damit eine Kiste oder Rinne wie im Lehrbuch aussieht; „glatt“ nur unter dem Boden, der Winkel
    einer schrägen Fläche an ihrem Fuß. Die Namen der Berührpunkte stehen innen neben dem Punkt: Außen ist zwischen Kreis und Fläche
    kein Platz, und dort stehen die Pfeile. Im Ergebnis rückt die obere Walze von der unteren weg (nach dem Spiegeln nach links), 120
    statt 90 Bildpunkte, weil die schrägen Berührkräfte mehr Platz brauchen.
  - **Stehleiter:** Füße auf glattem Boden, Gelenk $G$ oben, Seil waagrecht in 1 bis 1,5 m Höhe, eine oder zwei senkrechte Lasten $F$
    auf den Schenkeln, mindestens 0,5 m weg von Füßen, Seil und Gelenk; das Gewicht der Leiter wird vernachlässigt. Fünf Unbekannte für
    sechs Gleichungen: Mit nur senkrechten Lasten ist $\sum F_x = 0$ am Ganzen von selbst erfüllt (die Lernkarte sagt das, und dass eine
    waagrechte Last die Leiter wegrutschen ließe). Darum keine waagrechten Lasten. Die Rechnung (`solvePair`) löst sechs Gleichungen für
    vier bzw. fünf Unbekannte und verlangt, dass die übrigen aufgehen.
  - **Rundung:** Die Koordinaten sind auf sechs Stellen gerundet; die übrigen Gleichungen gehen darum nur bis auf etwa ein Millionstel
    auf. Grenze 10⁻⁴ (ein echter Widerspruch wäre so groß wie eine Last); mit der ersten Grenze 10⁻⁷ fielen zwei Drittel der Walzen
    weg. Maß „nicht beinahe beweglich“ an 4000 Szenen: Walzen ab 0,19, Stehleitern ab 0,053; Grenze 0,02.
  - **Schritte:** das Ganze, dann die untere Walze bzw. der linke Schenkel, dann der andere Teil; über der Frage nach dem zweiten Teil
    das ganze Freikörperbild des ersten (beim Seil und bei der Berührung braucht man mehr als das Gelenkstück aus Schritt 2c-2a).
    Am ersten Teil gibt es noch kein „gleich gerichtet“: Ein Seil, das drückt, ist dort `tm-frei-seil-druck`, eine Berührung, die
    zieht, `tm-frei-eigene`; am zweiten Teil heißt dasselbe Bild „gleich gerichtet“, weil der erste Teil dann schon dasteht.
  - **Ein neuer Fehler** `tm-frei-walze` (Berührkraft zweier Walzen senkrecht oder waagrecht statt auf der Linie durch die
    Mittelpunkte), bei Walzen an beiden Teilen sicher unter den falschen Bildern. Statt drei weiterer Fehler für Seil und Berührung
    gelten die Texte von „innere Kräfte“, „gleich gerichtet“ und „nur an einem Teil“ jetzt für jede Verbindung zweier Teile (Gelenk,
    Seil, Berührung); ihre Namen sind entsprechend allgemeiner.
- 27.11.2026 (M10 Schritt 3b-1, Sitzung entschieden): Schritt 3b ist geteilt in 3b-1 (Kräfte addieren und zerlegen), 3b-2 (Seile und
  Rollen) und 3b-3 (Federn); jeder Teil bringt eigene Bilder und passt so in eine Sitzung. Dazu für 3b-1:
  - **Schreibweise** wie die Formelsammlung: resultierende Kraft $F_\mathrm{R}$, Winkel $\varphi$ zwischen zwei Kräften, Richtung $\gamma$
    gegen $F_1$ bzw. gegen die $x$-Achse (gegen den Uhrzeigersinn, $0^\circ$ bis $360^\circ$), Winkel der Kräfte $\alpha_i$, Seile links unter
    $\alpha$, rechts unter $\beta$ gegen die Waagerechte, Seilkraft $F_\mathrm{S}$, Ablenkwinkel $\delta$ an der Umlenkrolle, Kraft auf die Achse
    $F_\mathrm{A}$. Gerechnet wird wie mit dem Taschenrechner mit beliebigen ganzen Winkeln (anders als in Mathe M7 mit besonderen Winkeln und
    Wurzeln); darum der eigene Fehler „Taschenrechner im Bogenmaß“.
  - **Bilder** als Vektor-Bild aus Mathe (Pfeile, Winkelbögen, gestrichelte Hilfslinien, „Abspielen“, „Typischen Fehler zeigen“), nicht als
    Freikörperbild: Das Kräfteparallelogramm und das Krafteck brauchen gleitende Pfeile. Im gemeinsamen Vektor-Bild ist dafür nur die
    Möglichkeit dazugekommen, den Namen eines Pfeils rechts statt links zu setzen (sonst stand $F_1$ über der Resultierenden).
  - **Nichts verraten:** In den Schritten zeigen die Bilder nur das Gegebene; die Seilkräfte erscheinen erst beim Ergebnis (ihre Länge im
    Verhältnis zur Gewichtskraft verriete sonst die Antwort). Beim Durchhang ist das Bild eine Skizze mit stark überhöhtem Durchhang; das
    Verhältnis der Kräfte steht dann in Worten darunter.
  - **Umlenkrolle** in der Grundstufe als zwei gleich große Kräfte im rechten Winkel, auf Klausurniveau mit dem Ablenkwinkel (der Winkel
    zwischen den Seilkräften ist $180^\circ - \delta$; das ist der eigentliche Fehler, den die Aufgabe übt). Hängt eine Last am Seil, hängt
    das Seilstück zur Last senkrecht, und der Ablenkwinkel liegt über $90^\circ$ (darunter käme das andere Seil von oben); kleinere Winkel nur
    bei der Schot am Umlenkblock, wo das Seil im Bild waagerecht ankommt (nach der unabhängigen Prüfung).
  - **Seilbahn:** Das Gehänge ist mit einer Klemme fest am Tragseil (ein frei rollender Wagen stünde bei verschieden steilen Seilen nicht
    still); statt einer Öse im Beton, die ohnehin in Ruhe bleibt, hält die dritte Kraft eine Boje, einen Ponton oder eine Rettungsinsel.
  - **Richtungen** werden auf dem Kreis verglichen: $-45^\circ$ und $315^\circ$ sind dieselbe Richtung und stehen nie als richtige und
    falsche Antwort nebeneinander; frei zählt die eine wie die andere. Im Gleichgewicht zeigen „Vorzeichen vergessen“ und „Quadrant übersehen“
    oft in dieselbe falsche Richtung, dann steht nur einer der beiden da (beim gezielten Üben der geübte).
  - **Abwechslung:** Jede Situation hat zwei bis vier Gegenstände oder Personen (Tanker oder Containerschiff, Ampel oder Laterne), die zur
    Form zählen, wie die Körper in „Gewicht und Gravitation“.
  - **Falsche Zahlen** stehen mindestens 6 % neben der Lösung und 3 % auseinander, bei Beträgen gemessen am größeren der beiden Werte (falsche
    Werte liegen oft Zehnerpotenzen daneben), bei Komponenten an der größten Kraft und bei Richtungen an $100^\circ$.
  - **Zeitgrenze:** Der Test „mit einem Fehler im Fokus“ in `phys/fall.test.ts` (allein etwa 35 s) überschritt im vollen Lauf auf dem PC
    zweimal die 120 s; er hat jetzt 300 s wie die Fallen beim Ableiten. Ebenfalls nur unter Last rot und einzeln grün: die Browser-Tests
    „Linearkombination“, „Probeklausur Nur lineare Algebra“ und der Offline-Test der Startseite.
- 27.11.2026 (M13 Schritt 8b-2b, Sitzung entschieden): Skizze wählen bei e und ln. Die falschen Skizzen behalten die Nullstellen von $f$
  und haben genau einen typischen Fehler: überall gespiegelt, an der äußersten Nullstelle berührt statt durchgeht (oder umgekehrt), oder an
  einem Rand ein falscher Grenzwert aus den typischen Fehlern beim Randverhalten (dieselben Fehler wie im Schritt „Grenzwerte an den
  Rändern“, damit „Warum ist das falsch?“ die Regel nennt). Ein falscher Grenzwert zwingt die Kurve hinter dem äußersten Hoch- oder
  Tiefpunkt zu einer Umkehr; diese Skizzen zeigen das (ein Hoch- oder Tiefpunkt mehr), weil man genau so zeichnet, wenn man die berechneten
  Punkte verbindet und dann zum falschen Grenzwert läuft. Ein falscher Grenzwert auf der anderen Seite der $x$-Achse käme nur mit einer
  Nullstelle mehr aus und fällt weg. Der Schwanz schließt ohne Knick an $f$ an (ein Mischen über ein Stück gab spitze Zacken, wo $f$ schnell
  wächst). Unter den Skizzen stehen die Zahlen der $x$-Achse, nicht die Stellen wie bei 6b-3 (Stellen wie $e^{-2}$ ließen sich im kleinen
  Bild nicht sauber setzen). Ab Stufe 3 steht die Skizze meist am Schluss einer ganzen Untersuchung (wie in der Klausur), sonst wäre sie dort
  zu leicht; bis Stufe 2 allein. Passt eine falsche waagrechte Asymptote $y = c$ nicht ins Bild, wird der Ausschnitt höher (bis zum
  Fünffachen); ohne das gäbe es bei $\frac{c\,e^{kx}}{(e^{kx} + 1)^2}$ keine drei falschen Skizzen. Sieben ältere Nummern im Browser-Test
  fragen jetzt nach der Skizze und sind durch Nummern mit derselben Form ersetzt (2-374, 5-2120, 3-30, 5-391, 2-641, 4-370, 5-514).
- 27.11.2026 (M5 Schritt 4a-1, Spur D, Sitzung entschieden): Zugversuch, erster Teil.
  - **Schritt 4 geteilt** in 4a-1 (Kurve mit Lupe, Antippen, Spannung, Dehnung und Hooke), 4a-2 (Kennwerte aus Messwerten und aus der
    Kurve ablesen, bleibende Dehnung, Zugprüfmaschine beschriften), 4b (Proben und Schraubenklassen, Werkstoffklassen vergleichen, wahre
    Spannung, Bruchbilder) und 4c (Klausuraufgabe 3). Grund wie bei 2 und 3: Jeder Teil soll sicher in eine Sitzung passen; die Kurve mit
    Lupe ist das größte neue Stück und trägt alle späteren Teile.
  - **Kennwerte erfunden, aber typisch** (wie die erfundenen Zweistoffsysteme): vier Gruppen, unlegierter Baustahl mit ausgeprägter
    Streckgrenze, Vergütungsstahl, Aluminium- und Titanlegierung ohne. Die App nennt keine Werkstoffnummern oder Normwerte, nur die
    Gruppe; so muss kein Kennwert aus einer Norm stimmen. Die E-Moduln (Stahl 210, Aluminium 70, Titan 110 GPa) stehen mit Quelle in der
    Kennwerttabelle; jede Aufgabe nennt die Werte, mit denen sie rechnet.
  - **Form der Kurve** aus den Kennwerten nach Regeln §8 (Gesamtdehnung, Maximum bei $A_g + R_m/E$, Bruch bei $A + \sigma_\text{Bruch}/E$):
    Hookesche Gerade, bei ausgeprägter Streckgrenze kurzer Abfall von $R_{eH}$ auf $R_{eL}$ und Lüdersbereich; sonst ein stetiger Übergang,
    der bei $R_{p0,2}$ genau 0,2 % bleibende Dehnung hat (Ramberg-Osgood), damit die Parallele die Kurve wirklich dort schneidet.
    Verfestigung bis $R_m$ mit waagrechter Tangente genau bei $A_g$; ohne ausgeprägte Streckgrenze eine Mischung aus steilem und
    quadratischem Anstieg, weil ein glatter Anschluss allein die Kurve schon lange vor $A_g$ fast waagrecht machte (fand der Test).
  - **Lupe statt verzerrter Achse:** Maßstäblich steht die Hookesche Gerade fast senkrecht. Ein Kasten rechts unten unter der Kurve zeigt
    den Anfang gedehnt (gestrichelter Streifen an der σ-Achse mit Verbindungslinie); dort stehen Streckgrenzen, $R_{p0,2}$ und die
    Parallele. Damit der Kasten frei bleibt, liegen Streckgrenze und Bruch mindestens bei 60 % von $R_m$, und die Engine verwirft die
    seltenen Kennwerte, bei denen die Kurve ihm zu nahe käme. $A_g$ neben $A_{gt}$ lässt sich maßstäblich nicht antippen (sie liegen
    fast übereinander); das sagt die Lernkarte, Fragen dazu kommen als Wissensfragen.
  - **Bereiche antippen nur mit ausgeprägter Streckgrenze** (elastisch, Lüdersbereich, gleichmäßige Dehnung, Einschnürung): Ohne
    ausgeprägte Streckgrenze gibt es keine scharfe Grenze zwischen elastisch und plastisch.
  - **Abwechslung:** Abweichung von den Kennzahlen aus M2b, mindestens 24 Formen unter 200 Aufgaben je Stufe, keine öfter als 20-mal
    (gemessen 33, 24, 33, höchstens 16). Das Thema hat erst zwei Aufgabenarten; 4a-2 und 4b bringen weitere.
  - **Nach der unabhängigen Prüfung:** Dehnung und Verlängerung „an der Grenze“ nur noch bei Baustahl (an $R_{eH}$ endet die Hookesche
    Gerade); bei Aluminium und Titan bleiben an $R_{p0,2}$ schon 0,2 %, dort fragt die Aufgabe nur Kraft bzw. Durchmesser mit der
    Dehngrenze als Grenze, und elastisch belastete Stäbe liegen höchstens bei 70 % der Grenze. „Gilt Hooke?“ hat Antworten mit „Ja“ und
    „Nein“ in beiden Fällen (neuer Fehler `wk-zv-vergleich`); vorher war die richtige oft die einzige mit „Nein“. Falsche Werte nur aus
    Fehlern, die im Schritt selbst entstehen können (kein „$\pi d^2$ ohne /4“ in der Spannung, wenn $S_0$ schon feststeht). Texte der
    Ablesefehler als Prüffragen ohne die gesuchte Stelle; vier Wissensfragen mit eigener Erklärung, weil die allgemeine die Lösung verriet.
- 27.11.2026: M11 Schritt 2c-3 (Freischneiden frei an mehreren Teilen: Stufen 4 und 5, Spur C, lokal ohne GitHub).
  Entscheidungen:
  - **Die Teile stehen schon getrennt im Bild** (wie das Ergebnis des geführten Modus), die Lasten schon an ihrem Teil, die
    Streckenlast über einem Gelenk schon geteilt. Gefragt ist, welche Kräfte an jedem Teil wirken, nicht wo man trennt; den Fehler
    „Streckenlast vor dem Trennen ersetzt“ übt der geführte Modus. Das Freikörperbild des Ganzen gibt es frei nicht (es ist das
    leichtere Bild), es steht im Lösungsweg: Der zeigt die Schritte des geführten Modus, erst das Ganze, dann Teil für Teil.
  - **Leiste je Teil:** eine Überschrift je Teil („Linker Teil“, „Untere Walze“, „Rechter Schenkel“), darunter seine Lager und je
    Verbindung zu einem anderen Teil eine Gruppe für dieses Schnittufer („$G$: Gelenk zum rechten Teil“). Alle Gruppen haben
    waagrecht, senkrecht und Moment, dazu die schrägen Linien ihrer Art (Berührung zweier Walzen ⊥ und ∥ Berührfläche, Seil ∥ und ⊥ Seil),
    damit die Leiste nichts verrät. Am Gelenk zeigt der erste Pfeil in Achsrichtung, an Berührung und Seil je Aufgabe zufällig.
  - **Nur an einem Teil:** Ein leeres Schnittufer heißt wie in den Stufen 1 bis 3 „Bisher richtig, hier fehlt noch etwas“, außer wenn
    sonst alles gesetzt ist und nur das Gegenstück einer Verbindung fehlt: Dann ist es der typische Fehler „nur an einem Teil“ (so
    vergisst man in der Klausur die Gelenkkräfte am eingehängten Träger). Wer Teil für Teil arbeitet und zwischendurch prüft, bekommt
    keinen Fehler angestrichen, solange an einem anderen Teil noch etwas fehlt.
  - **Gleich gerichtet:** Im Gelenk müssen waagrecht und senkrecht je entgegengesetzt sein; sonst sind beide Schnittufer markiert
    („Er steckt in $G$ an beiden Teilen“). Bei Berührung und Seil liegt die Kraft auf einer Linie: Eine falsche Richtung an einem Ufer bei
    richtigem Gegenüber heißt „gleich gerichtet“, sonst „Berührung zieht“ bzw. „Seil drückt“. An einer Walze heißt jede falsche Linie
    der Berührkraft „nicht durch die Mittelpunkte“, an einer Fläche unter einer Walze „falsche Richtung“ (eine Ecke gibt es dort nicht).
  - **Breite Bilder am Handy wischbar:** Drei Teile nebeneinander schrumpften am Handy so, dass die Namen der Gelenkkräfte in den Lücken
    aneinanderstießen (die Namen behalten ihre Größe). Bilder mit eigener Breite (Stufe 5) bleiben darum mindestens 460 px breit und
    lassen sich unter `sm` seitlich wischen, mit dem Satz „Das Bild lässt sich seitlich wischen.“ Das gilt auch für das Ergebnisbild des
    geführten Modus.
  - Keine neuen Fehler und Lernkarten; die Texte der Fehler an Verbindungen passten schon für Seil und Berührung (Schritt 2c-2b).
- 28.11.2026: M11 Schritt 2d (Spur C, lokal ohne GitHub), Sitzung entschieden:
  - **Dreigeteilt:** 2d-1 „Vom echten Ding zum Modell“ in den Stufen 1 bis 3 (geführt), 2d-2 Dinge aus mehreren Teilen in den Stufen 4
    und 5 und der freie Modus, 2d-3 Lagerkraft-Aufgaben ab Stufe 3 mit dem Freischneiden zuerst. So kommen die neuen Bilder zuerst und
    einzeln zum Ausprobieren.
  - **Eigener Baustein** `modell` (Code 64, eigene Gruppe „Modellieren“), immer allein in einer Aufgabe; in den Stufen 4 und 5 bis 2d-2
    „nicht in …“. Frei geht er vorerst geführt weiter (`hasFreeTask`); der Browser-Test „Pfeile selbst setzen“ von der Seite der Tätigkeit
    wählt ihn darum ab.
  - **Elf Dinge statt der sechs im Plan:** Leiter, Brücke, Tür, Balkon, Schranke (als Hebel), Turmkran in den Stufen 1 und 2; Leiter mit
    Seil, Zugbrücke, Klappregal, Konsole und Wandkran in Stufe 3. Balkon statt eines eingemauerten Regalbretts (das ist am echten Regal
    selten); das Regal kommt als Klappregal mit Kette und als Konsole mit Strebe.
  - **Was am Ding steht, sagt auch der Text:** rau oder glatt, lose aufgelegt, einbetoniert, „im oberen Scharnier kann sie nach oben
    gleiten“. Das Bild allein kann Reibung nicht zeigen; der Schritt vom Wort zum Lager ist die Übung.
  - **Tür:** unteres Scharnier Festlager, oberes Loslager mit waagrechter Kraft (wie in den Lehrbüchern); die Tür als Rahmen aus vier
    Stäben, ihr Gewicht in der Mitte. Ein Festlager an einer Wand (Scharnier, Bolzen an der Wand) liegt im Bild seitlich
    (`PlanarSupport.toward`), ein Loslager an einer Wand ohne Winkelangabe.
  - **Falsche Modelle nie gleichwertig:** Verschobene Lasten wechseln immer ihre Wirkungslinie (eine senkrechte Last nur nach oben oder
    unten zu schieben, änderte nichts); Loslager und glatte Berührung mit derselben Linie kommen nie zusammen unter den Antworten vor. Eine
    Kette als Pendelstütze ist keine falsche Antwort: Sie zieht hier, eine als Zug angesetzte Pendelstütze gäbe dieselben Kräfte (Hinweis der
    unabhängigen Prüfung). Falsch ist stattdessen die Kette als Festlager (zu viele Lagergrößen). Ein Test rechnet jedes falsche Modell
    nach: Ist es statisch bestimmt, hält es die Regeln (Seil zieht, glatte Fläche, Rollen und Gabel drücken) und gibt es dieselben
    Lagerkräfte, wäre es gleichwertig und fällt durch.
  - **Modelle als Antworten größer** (`large`, bis 200 px hoch, untereinander): An der hohen, schmalen Tür drängten sich sonst die Namen.
- 28.11.2026 (M5 Schritt 4a-2a, Spur D, Sitzung entschieden): Kennwerte aus Messwerten und bleibende Dehnung.
  - **Schritt 4a-2 geteilt** in 4a-2a (Rechnungen aus Messwerten, bleibende Dehnung), 4a-2b (Kennwerte aus der Kurve ablesen mit
    Raster) und 4a-2c (Zugprüfmaschine beschriften, Ablauf ordnen, Wissensfragen auf 15 je Stufe). Grund wie bei 2, 3 und 4: Jeder Teil
    soll sicher in eine Sitzung passen; jeder bringt etwas Neues (Rechenart, Bild-Zusatz, neues Bild). In der Lupe abzulesen ginge am
    Handy nicht genau genug (50 N/mm² sind dort nur wenige Pixel); darum zeigt 4a-2b den Anfang der Kurve groß mit Raster.
  - **Kein neues Unterthema:** Kennwerte aus Messwerten gehören zum Unterthema „Kennwerte aus der Kurve“, das jetzt „Kennwerte aus
    Kurve und Messwerten“ heißt; ebenso die bleibende Dehnung (Rückfederungsgerade). Der Plan nennt kein eigenes Unterthema dafür.
  - **Messwerte aus den erfundenen Kennwerten der Kurve** (`randomSpec`), Rundprobe mit $L_0 = 5\,d_0$, Kräfte auf drei Ziffern, Längen
    auf Zehntelmillimeter; gerechnet wird mit den gezeigten Werten, und die Angabe zeigt sie ungerundet (beim ersten Versuch stand
    $L_u = 101{,}6\,\mathrm{mm}$ als „102“ da, fand der Test mit der Gegenrechnung).
  - **Kraft beim Bruch in jeder Messreihe**, damit „$R_m$ aus der Kraft beim Bruch“ (Denkfehler der Vorlesung: $R_m$ sei die Spannung beim
    Bruch) als falsche Antwort möglich ist; ebenso $d_u$, damit „$R_m$ durch $S_u$“ vorkommt.
  - **Streckgrenzenverhältnis:** Ohne ausgeprägte Streckgrenze lagen die falschen Werte (umgedreht, mit der Kraft beim Bruch) meist über 1,
    die richtige wäre die einzige unter 1 gewesen. Dazu kommt „mit $S_u$ gerechnet“ als falscher Wert unter 1; ein Test prüft das.
  - **Bleibende Dehnung (Schema 13) nur in Bereichen, wo der elastische Anteil zählt:** bleibende Dehnung 0,2 bis 1,2 %, beim Baustahl im
    Lüdersbereich bei $R_{eL}$. Mit der Bruchdehnung (über 10 %) läge $\sigma/E$ unter der Toleranz von 6 %, „gesamt statt bleibend“ wäre
    keine erkennbar falsche Antwort. Der Fehler „Prozent und Zahl gemischt“ aus Schema 13 fällt deshalb ebenfalls weg (er läge unter 1 %
    neben „gesamt statt bleibend“); dafür „elastischen Anteil statt der gesuchten Dehnung“.
  - **„0,2 statt 0,002“** beim Beginn der Parallelen ist der vorhandene Fehler „Prozent direkt eingesetzt“ (`wk-zv-dehnung-prozent`), kein
    eigener.
  - **Grundlagen ohne Messwerte:** Der Plan nennt Kennwerte aus Messwerten erst ab Vertiefung; in Grundlagen kommen drei Wissensfragen
    dazu (Brucheinschnürung, große und kleine Einschnürung, Streckgrenzenverhältnis).
  - **Abwechslung:** gemessen 33, 47 und 60 Formen unter 200 (vorher 33, 24, 33); der Test verlangt jetzt 30 statt 24.
- 28.11.2026 (M13 Schritt 8b-3, Spur A, Sitzung entschieden): Klausuraufgabe 6 „Kurvendiskussion“.
  - **$f'$ und $f''$ stehen immer da** („Zeige, dass …“ oder „Zur Kontrolle“, je Nummer und Ableitung gezogen), wie in den Altklausuren. Gefragt
    ist der Ansatz (erste Zeile mit Produkt-, Quotienten- oder Kettenregel). Darum gibt es keine Folgefehler aus einer falschen Ableitung; eine
    App-eigene Rechnung „mit deinem falschen $f'$“ wäre bei e und ln oft nicht exakt möglich.
  - **Folgefehler nur, wo die Antwort wirklich aus der eigenen folgt und sich exakt angeben lässt:** Extrema aus der eigenen Monotonie,
    Wendepunkte aus der eigenen Krümmung, globale Extrema und Wertemenge aus den eigenen Grenzwerten und Extrema. Die Monotonie folgt aus dem
    Vorzeichen des angegebenen $f'$, nicht aus den eigenen Stellen: Wer falsche Stellen hat, prüft das Vorzeichen in Testpunkten und kommt nicht
    auf die falsche Antwort mit derselben Stelle; dort also kein Folgefehler (ebenso bei der Krümmung). Liegt ein eigener Wechsel an einer
    Stelle, deren Höhe die App nicht exakt kennt (etwa $x = -\frac{3}{2}$ statt $\frac{3}{2}$), zählt die richtige Antwort.
  - **Formen wie in den Altklausuren**, aber $\frac{c\,e^{kx}}{(e^{kx} + 1)^2}$ vorerst nicht: Zur Monotonie gibt es dort nur einen typischen
    Fehler, eine Frage braucht drei Antworten. Statt dessen $(x^2 + bx + c)\,e^{\pm x}$ aus den Übungen (gleiche Art wie $(x + c)\,e^{kx}$). Ein
    zweiter typischer Fehler zur Monotonie dieser Form (mit Text, Katalog und Karte) wäre ein eigener kleiner Schritt.
  - **Nichts verraten über die Teile hinweg:** Antworten, die eine frühere Antwort zeigen (z. B. „$f = 0$ statt $f' = 0$“ nennt die Nullstellen,
    die Grenzwerte nennen die Ränder von $D_f$), kommen erst, wenn die frühere Frage beantwortet ist. Die Frage zum Randverhalten heißt darum
    „Wohin geht $f(x)$ an den Rändern von $D_f$?“, die Begründung nennt den Grenzwert nicht. Man bearbeitet die Aufgabe dadurch weitgehend in der
    Reihenfolge der Klausur.
  - **Punkte** (geschätzt wie bei den anderen Aufgaben): Definitionsbereich, Nullstellen, Grenzwerte, Begründung, Stellen, Monotonie je 1,
    $f'$ und Extrema je 1,5, Krümmungsteil je Frage 1, globale Extrema, Wertemenge, Skizze je 1; zusammen 11 bis 16 wie in den Altklausuren.
  - **Eintippen** nur bei Listen von Stellen (Nullstellen mit Vielfachheit, $f'(x) = 0$, $f''(x) = 0$) mit neuer Tastatur (Semikolon, e hoch, ln,
    Wurzel); Intervalle, Grenzwerte und Punkte nur zum Auswählen (eine Eingabe von Intervallen gibt es in der App noch nicht).
  - Nicht gebaut: Schnittpunkt mit der $y$-Achse (bei ln nie gefragt, bei e nur $f(0)$; die Skizze zeigt ihn), Symmetrie, größte Intervalle
    der Umkehrbarkeit (selten).
- 28.11.2026: M10 Schritt 3b-2 (Seile und Rollen, Spur B, lokal ohne GitHub).
  Entscheidungen:
  - **Bild „Körper über eine Rolle“ als Freikörperbild mit Abspielen** (`ForceFigure.play`), nicht als eigenes Bild: Es erscheint damit
    überall, wo das Freikörperbild beim Ergebnis schon steht (geführt, frei nach „Richtig!“, Lernkarten), und das Abspielen ist allgemein
    gebaut (jeder Teil der Szene gehört zu einem Körper oder steht still), also auch für die schiefe Ebene in 3c nutzbar. Der Weg im Bild
    ist geschönt (immer gleich weit, 3 Sekunden), Zeit, Geschwindigkeit und Weg der Anzeige sind echt.
  - **In den Schritten nur das Gegebene:** Gewichtskräfte (bzw. die Zugkraft der Kette), keine Seilkraft, keine Reibung; sonst verriete die
    Länge des Seilkraft-Pfeils den Vergleich mit der Gewichtskraft. Beim Ergebnis alle Kräfte, auch Normalkraft und Reibung.
  - **Ein Name je Seil in der Kette,** mittig über der Lücke: Mit zwei Namen je Seil drängten sie sich am Handy (das Bild wird verkleinert,
    die Namen nicht). Am Tisch und bei zwei Körpern stehen die Namen der Seilkraft neben der Mitte ihres Pfeils, sonst stand einer an der
    Rolle.
  - **„Läuft er los?“ fragt in beiden Fällen nach der Reibungskraft:** Beim Rutschen $\mu_\mathrm{G}\,m_1\,g$, beim Haften so groß wie der
    Zug $m_2\,g$. So verrät die Frage im freien Modus die Entscheidung nicht, und der typische Fehler „Haftreibung immer
    $\mu_\mathrm{H}\,F_\mathrm{N}$“ aus PHYSIK.md kommt dran. Haften und Gleiten nur mit deutlichem Abstand (mindestens 12 %), sonst
    entschiede die Rundung.
  - **Kette mit gleicher Reibungszahl für alle:** Dann fällt die Reibungszahl aus dem Anteil der Seilkraft heraus; der Grenzfall auf
    Klausurniveau fragt genau das. Lastkähne statt Grubenloren, damit Kräfte in kN und Massen in t vorkommen (beim Anfahren ist der
    Widerstand des Wassers klein); Experimentierwagen hängen an Fäden, die Texte sagen dort „Faden“.
  - **Masse gesucht** nur auf Unterlagen, deren Gegenstand man frei wählen kann (nicht am Gletscher), und nur, wenn die nötige Masse zu den
    üblichen Massen der Situation passt.
  - **Nach der unabhängigen Prüfung:** Die Bilder in den Schritten verrieten das Gesuchte über ihre Maße (Lücken der Kette aus den
    Seilkräften, Länge der Seile, Größe des Körpers bei gesuchter Masse); jetzt sind diese Maße fest, bei gesuchter Masse fehlt
    $F_{\mathrm{G},2}$. Bei „Rutscht es los?“ ließ sich die Entscheidung an der Mehrheit der Antworten erraten; jetzt stehen immer zwei mit „Ja“
    und zwei mit „Nein“, und beide Fälle kommen gleich oft (der Fall wird vor den Versuchen ausgelost). Zwei neue Fehler statt unpassender
    geliehener: „Verhältnis der Massen umgedreht“ (statt „Kehrwert“, dessen Text von einer Kraft im Nenner spricht) und „Haftreibung ohne
    Höchstwert“; der verlorene Faktor 2 bei zwei Körpern folgt aus dem Ansatz ohne Gewichtskraft und heißt so. Der Text zu „Richtung der
    Beschleunigung vertauscht“ nennt nur noch die Regel, nicht die Gleichung; bei „Welches Seil reißt zuerst?“ stehen eigene Rückfragen.
    Ein Test prüft jetzt auch umgekehrt, dass jeder Fehler, der in einer Stufe vorkommt, in ihrer Liste steht.
- 29.11.2026: M10 Schritt 3b-3 (Federn, Spur B, lokal ohne GitHub).
  Entscheidungen:
  - **Zeichen:** Federkonstante $D$ (wie im Plan und in den Folien zur Energie; die Lernkarte nennt auch $k$), Federkraft $F_\mathrm{F}$,
    Auslenkung $x$ als Längenänderung, Länge ohne Last $l_0$, Ersatzfeder $D_\mathrm{ges}$. Technische Federn in N/cm oder N/mm, damit das
    Umrechnen als typischer Fehler drankommt.
  - **Bild „Ersatzfeder“ als Freikörperbild** (wie „Körper über eine Rolle“), damit es überall erscheint, wo das Freikörperbild schon steht.
    Neu: Feder als Zickzack (`spring`) und „Last anhängen“ (`ForcePlay.load`): Die Last wird langsam angehängt, Federn dehnen sich
    gleichmäßig, die Pfeile wachsen mit der Kraft, die Anzeige zeigt $F$ und $x$. Beim Ergebnis steht zuerst das fertige (gedehnte) Bild,
    „Last anhängen“ spielt es von vorn ab; die Ersatzfeder rechts sinkt genauso weit wie die Anordnung. Der Weg im Bild ist geschönt
    (ein fester Weg für die ganze Auslenkung), die Anteile der Federn in Reihe stimmen.
  - **Kennlinie als Diagramm** über das Bild der Mathe-Graphen (`FunctionGraph`), ergänzt um Namen der Achsen („$x$ in mm“, „$F$ in N“),
    statt eines eigenen Bilds. In der Aufgabe steht der gesuchte Punkt nicht im Diagramm (er liegt außerhalb), bei der Messreihe erst
    beim Ergebnis (sonst läse man $l_0$ ab).
  - **Druckfedern:** Die Last steht obenauf; der Name der Feder steht rechts, damit die Gewichtskraft links an ihr vorbeiläuft. Drückt
    eine Kraft von oben, zeigt sie von oben auf den Griff und die Federkraft von unten (Spitze an der Berührstelle), sonst lägen beide
    Pfeile übereinander.
  - **Grundlagen „Ersatzfeder“ ohne Last im Text:** Das Bild zeigt dann eine runde Beispielkraft und sagt „Zum Beispiel mit $F = …$“,
    statt einer Zahl, die in der Aufgabe nicht vorkommt.
  - **Fragen ab Nummer 1101** (Tausender 1, Hunderter = Stufe) wie bei „Signifikante Stellen“: Im Teil „Kräfte“ waren die Nummern bis 99
    je Stufe fast aufgebraucht (Seile und Rollen ab 81).
  - **Gewichtskraft mit drei Antworten auch bei Kilogramm:** Neben „Masse statt Gewicht“ steht „$m\,g$ mal und geteilt verwechselt“
    ($\frac{m}{g}$); sonst fielen alle Aufgaben mit Massen in kg weg (so fehlten im ersten Probelauf alle Druckfedern).
  - **Abwechslung** über Situationen und Wörter (Gerät, Federart, Fahrzeug), nicht über Zahlen: je Stufe 93, 156 und 95 Formen in 600
    Aufgaben, keine öfter als 4 %.
  - **Nach der unabhängigen Prüfung** (keine falsche Physik; über 2000 Zwischenergebnisse nachgerechnet): Zwei Texte widersprachen der
    Rechnung mit gleicher Auslenkung paralleler Federn („an der Mitte der Stange“ bei verschieden harten Federn, Federgabel „gleichmäßig
    über beide Holme“); jetzt bleibt die Stange bzw. Gabelbrücke ausdrücklich waagerecht. Bei „Mit welcher Kraft ist sie gespannt?“ und
    „Was zeigt der Kraftmesser?“ nannten die allgemeinen Erklärungen der Fehler die Antwort; dort stehen jetzt eigene Rückfragen. Die
    falschen Werte zu „Kehrwert“ und „mal und geteilt verwechselt“ sind mit den Zahlen der Aufgabe in ihren Einheiten gerechnet (so
    verrechnet man sich wirklich), statt in SI (das gab Werte wie $2{,}5 \cdot 10^{-8}\,\mathrm{N/mm}$). Beim Auslegen hieß der Fehler
    $D_2 = D_1 - D_\mathrm{ges}$ „wie parallel“, ohne dass es dazu passte; dafür gibt es jetzt den eigenen Fehler „Vorzeichen beim
    Umstellen vergessen“. „Meter und Zentimeter nicht umgerechnet“ gilt jetzt in beide Richtungen, „Stück einer Feder“ auch für drei
    Stücke; „Feder 1“ heißt in den Fragen wie im Text (das Polster, die Fahrwerksfeder …); die Schraubenfeder wird verdrillt, nicht
    gedehnt (Wissensfrage und Erklärungen); Grammatik beim Zerschneiden, Halterung „Zaunpfahl“ statt „Wand“. Neuer Test: auch die
    Zwischenschritte (Gewichtskraft, Ersatzfeder, abgelesene Federkonstanten, Länge ohne Last, ein Stück) werden aus den Angaben
    nachgerechnet; ein Test sucht in allen Texten nach `mathrm{` ohne Rückstrich (so fiel ein verlorener Rückstrich auf).
- 29.11.2026 (M13 Schritt 8b-4, Spur A, Sitzung entschieden): Bild „f, f′ und f″ untereinander“.
  - **Eigenes Bild unter dem Ergebnisbild**, nur beim Ergebnis (bei den Fragen verriete es die Stellen) und nur, wenn nach der Monotonie oder
    der Krümmung gefragt war; $f''$ nur mit der Krümmung. Gestrichelt nur, was gefragt war (Hoch- und Tiefpunkte bzw. Wendepunkte).
  - **$f$ in der Farbe des Texts, $f'$ und $f''$ blau über und orange unter der Achse:** eine Regel für beide Bilder darunter („blau = positiv“).
    Färbte man $f$ selbst, müsste es zugleich nach der Monotonie (passend zu $f'$) und nach der Krümmung (passend zu $f''$) gefärbt sein; das
    Ergebnisbild darüber färbt $f$ schon so.
  - **Höhe von $f'$ und $f''$ nicht nach allen Werten**, sondern so, dass jedes breite Stück zwischen zwei Nullstellen zu sehen ist und kleine
    Buckel nicht flach auf der Achse liegen (bei e und ln reichen die Werte über viele Zehnerpotenzen). Kein verzerrter Maßstab (etwa
    logarithmisch): $f''$ soll die Steigung von $f'$ bleiben.
  - **Regler wie bei „Berührstelle ziehen“** (Einrasten an Hoch-, Tief-, Sattel- und Wendepunkten, Sätze mit gerundeten Werten, an den
    besonderen Stellen exakt); bei „Bewegung reduzieren“ springt „Stelle wandern lassen“ zur nächsten besonderen Stelle, statt nichts zu tun.
- 29.11.2026 (M5, Spur D, Entscheidung des Nutzers): **Mindestens 25 Wissensfragen je Thema und Stufe** in Werkstoffkunde statt 15
  (Antwort „Ja, 25 je Stufe“ auf die Frage, ob 15 nicht etwas wenig seien; der Nutzer will vor allem das Verständnis üben).
  - **Grund:** Eine Runde hat 10 Aufgaben; in Themen mit vielen Rechnungen sind davon nur 3 bis 5 Wissensfragen. Mit 15 je Stufe kennt
    man nach drei, vier Runden alle und erkennt die Antwort am Wortlaut. Chemie hat etwa 20 je Stufe. Der Preis: Die Schritte werden
    etwas größer.
  - **Verständnis:** In Vertiefung und Klausurniveau ist mindestens die Hälfte echte Verständnisfragen („Warum …?“, „Was passiert,
    wenn …?“, vergleichen, begründen). Jeder wichtige Punkt eines Kapitels aus docs/WERKSTOFFKUNDE.md kommt in mindestens zwei Fragen
    aus verschiedenen Blickwinkeln vor.
  - **Umsetzung:** Neue Themen und die neuen Kapitel starten gleich mit 25 je Stufe, ihre Tests verlangen 25; Schritt 4a-2c bringt den
    Zugversuch auf 25. Der neue Schritt 15 „Wissensfragen auffüllen“ (vor der Probeklausur, die dadurch Schritt 16 wird; der Abschluss
    wird 17) bringt Werkstoffgruppen (16 je Stufe), Zustandsdiagramme lesen (15) und Hebelgesetz und Gefüge (18) auf 25; erst dann
    steigt `MIN_PER_LEVEL` in deren Tests. Die Reihenfolge des Plans bleibt (Entscheidung des Nutzers: „Plan beibehalten“).
- 29.11.2026 (M5, Spur D, Sitzung entschieden): **Kapitel 8 und 9 gesichtet und zugeschnitten** (docs/WERKSTOFFKUNDE.md, docs/PLAN-M5.md
  unter „Zuschnitt der neuen Kapitel“, Festlegungen in docs/REGELN-WERKSTOFFKUNDE.md §4 und §5).
  - **Neuer Teil je Kapitel „Zusammenhänge für Verständnisfragen“** (Wunsch des Nutzers: Verständnis vor Auswendiglernen): Ketten Ursache
    → Wirkung und Gefüge → Eigenschaften → Anwendung, je mit Frageart und Denkfehler. Für Kapitel 1 bis 7 kommt er mit Schritt 15.
  - **Eckwerte des Fe-C-Diagramms wie die Vorlesung** (723 °C, 0,8 %, 2,06 %, 6,67 % usw.), weil die Klausur sie erwartet und sie auch in
    frei zugänglichen Tabellen stehen; im freien Modus gelten die internationalen Werte (727 °C, 0,77 %, 2,11 %) ebenfalls als richtig, und
    beide stehen nie als richtig und falsch gegeneinander. Ausnahme zu „es gilt die Tabelle“ (Regeln §3), weil hier zwei Tabellen
    verschiedene Werte nennen.
  - **Gefüge- und Phasenanteile im Fe-C-Diagramm ab Vertiefung**, obwohl Kapitel 8 nichts rechnet: Sie folgen direkt aus dem Hebel in
    Kapitel 5 und sind eine typische Klausuraufgabe; gekennzeichnet als Ergänzung.
  - **Kapitel 8: zwei Themen** („Eisen-Kohlenstoff-Diagramm“, „Stahlgefüge“) wie Kapitel 5; **Kapitel 9: drei Themen** („Glühverfahren für
    Stahl“, „Härten und Anlassen“, „ZTU-Schaubild und Härtbarkeit“) statt des einen geplanten Themas „Wärmebehandlung“: 47 Folien, und das
    ZTU-Schaubild braucht wie das Zustandsdiagramm eine eigene Engine mit vielen Ableseaufgaben. Das Allgemeine zum Glühen bleibt bei
    „Glühen und Umformen“ (Kapitel 6), keine Frage doppelt.
  - **„Härten (niedrig angelassen)“ und „Vergüten (hoch angelassen)“**: Das Skript nutzt „Härten“ in drei Bedeutungen; keine davon gilt in
    der App als falsch.
  - **Nur erfundene Stähle im ZTU-Schaubild und bei Stirnabschreckkurven**; abgelesene Werte der Folien und des Aufgabenblatts stehen nicht
    in der Doku (Urheberrecht, und die App braucht sie nicht).
  - **Gebaut als Schritte 18 und 19** nach Schritt 17, weil die Reihenfolge des Plans bleibt; die neuen Bildarten legt die Spur vorher mit
    einem Entwurf zur Freigabe vor (PLAN-M5, Frage 7). Klausuraufgaben 12 (12 Punkte) und 13 (10 Punkte) geschätzt; die Punkte werden mit
    der ganzen Probeklausur neu verteilt.
- 29.11.2026: M11 Schritt 2d-2a (Spur C, lokal ohne GitHub), Sitzung entschieden:
  - **2d-2 geteilt** in 2d-2a (Dinge aus mehreren Teilen in den Stufen 4 und 5, geführt, neue Bilder) und 2d-2b (frei: Lager
    selbst wählen, dann Pfeile setzen). Grund wie bei 2c-2 und 2d: Jeder Teil soll sicher in eine Sitzung passen.
  - **Sechs Dinge:** Stufe 4 Brücke über zwei Felder mit Gelenk (Gelenkträger), Klappbrücke, Rahmen einer Halle, Satteldach; Stufe 5
    Stehleiter und zwei Rohre in einer Kiste. Die **Klappbrücke** ist ein festes, in die Ufermauer einbetoniertes Stück mit der Klappe im
    Gelenk, die am anderen Ufer auf Rollen liegt: Zwei Klappen, die sich nur in der Mitte im Gelenk treffen und je auf einem Bolzen
    sitzen, wären ein gerader Dreigelenkträger und damit beweglich, kein gutes Beispiel. Die **Zange** kommt hier nicht: Sie hat keine
    Lager, nur die Hand und das Werkstück halten sie; das passt zum Rechnen mit mehrteiligen Tragwerken (Schritt 3) bzw. zu Kräften und
    Momenten (Schritt 9). Halle und Satteldach kamen dafür dazu (Dreigelenkrahmen und -bogen, wie in den Stufen 4 der Tätigkeit).
  - **Modell aus den vorhandenen Szenen:** Die Dinge bauen ihr Modell als Szene von `freeBodyParts.ts` (Stufe 4) bzw. `freeBodyPair.ts`
    (Stufe 5, Plan Stehleiter bzw. Walzen); danach laufen dieselben Schritte wie beim Freischneiden in diesen Stufen. Die Rohre heißen
    im Modell Walzen („Im Modell ist jedes Rohr eine glatte Walze“).
  - **Falsche Modelle:** dazu das Gelenk als feste Ecke (`tm-frei-modell-starr`) und bei der Stehleiter das vergessene Seil
    (`tm-frei-modell-verbindung`); mit Gelenk ist immer eins davon unter den Antworten. Bei der Stehleiter heißt „Boden rau“ beide Füße
    festgehalten: nur ein Fuß als Festlager gäbe unter senkrechten Lasten dieselben Kräfte. Bei den Rohren gibt es kein Festlager am
    Boden oder an einer Wand als falsche Antwort (an einer Walze legt die Momentengleichung die zusätzliche Kraft auf null, das Modell wäre
    gleichwertig) und keine Berührung als Gelenk (die Kraft ginge trotzdem durch beide Mittelpunkte); falsch sind dort die Kraft einer
    Fläche in falscher Richtung und ein Gewicht neben dem Mittelpunkt. Ein bewegliches Modell ist falsch, auch wenn die Zahlen unter
    senkrechten Lasten zufällig passen (wie in Schritt 2d-1); der Test vergleicht dazu, wie viele Gleichungen frei bleiben.
  - **Bild:** Autos auf der Brücke halten 3,5 m Abstand zu Pfeiler und Gelenk, deren Namen sonst an das Auto stießen; die Namen der
    Lasten am Haken der Halle stehen zur Mitte hin. „Bisher“ zeigt Lager und Verbindungen in zwei kurzen Zeilen (am Handy sonst
    abgeschnitten).
  - **Hinweise der unabhängigen Prüfung (übernommen):** Die Lernkarte sagt nicht mehr „Gehen beide Zahlen auf, ist das Modell statisch
    bestimmt“: Gleiche Zahlen reichen nicht (ein Loslager mit waagrechter Kraft am Gelenkträger zählt richtig und ist doch beweglich), und
    Stehleiter und Rohre sind Ausnahmen unter senkrechten Lasten. Der Text „Gelenk als feste Ecke“ nennt jetzt das Moment, das es am Ding
    nicht gibt, und die unbestimmte Seilkraft der Stehleiter. Verschobene Lasten liegen nie auf einem Lager (vorher an der Klappbrücke
    manchmal genau auf der Einspannung); bei den Rohren sagt der Text, welches Rohr welches Gewicht hat.
- 29.11.2026: M11 Schritt 2d-2b (Spur C, lokal ohne GitHub), Sitzung entschieden:
  - **Frei in zwei Teilen:** erst „Lager wählen“ unter dem Bild des Dings, dann „Pfeile setzen“ am richtigen Modell wie in den Schritten
    2b-2 und 2c-3. Stimmt das Modell, kommt „Modell richtig.“ mit der Erklärung je Stelle und der Knopf „Weiter: Pfeile setzen“; gelöst
    ist die Aufgabe erst mit den Pfeilen, Fehler beim Wählen zählen wie Fehler beim Pfeile setzen. Die Lasten sind gegeben: Last an
    falscher Stelle und Last vergessen bleiben Fehler des geführten Modus (frei bräuchte das ein Ziehen von Lasten, das es noch nicht gibt).
  - **Überall dieselben Kacheln,** damit die Leiste nichts verrät: sechs Lager mit kleinem Bild (Festlager, Loslager, glatte Fläche,
    Einspannung, Seil oder Kette, Pendelstütze), ab Stufe 4 je Verbindung vier (Gelenk, feste Ecke, Seil, glatte Berührung). Die Titel
    nennen die Stelle in Worten wie im geführten Modus („der Fuß auf dem rauen Boden“), nie das Lager. Stufe 1 fragt nur die eine Stelle.
  - **Richtig ist, was dasselbe überträgt** wie das Lager des Modells: Loslager und glatte Fläche beide (eine Kraft senkrecht zur Fläche,
    wie schon `jointModelKey`); die Richtung der Kraft kommt erst beim Pfeile setzen. Verglichen wird das Bauteil, nicht das Ergebnis der
    Rechnung: Ein Festlager an einer glatten Fläche ist falsch, auch wo die zusätzliche Kraft unter diesen Lasten null herauskäme (an den
    Rohren, an einem Fuß der Stehleiter); ebenso eine Pendelstütze statt einer Kette oder statt Rollen. Am echten Ding gibt es dort weder
    Reibung noch einen Stab, und genau das soll die Aufgabe üben. Der geführte Modus nimmt solche Modelle weiter nicht unter die vier
    Antworten (dort entscheidet das ganze Modell).
  - **Welcher Fehler:** zuerst die Verwechslung, die der geführte Modus an dieser Stelle kennt (gleiche Kachel; sonst eine mit gleich
    vielen Kräften, damit am rauen Boden jede Kachel mit einer Kraft „Reibung“ heißt), sonst nach einer Tabelle (zu wenig Kräfte am
    Bolzen: Bolzen; zu viele an einer glatten Fläche: Gleiten; Einspannung an einer drehbaren Stelle; einbetoniert ohne Moment; Kette mit
    mehr als einer Kraft; Strebe als Seil; Strebe mit zu vielen Größen: zu viele Lagergrößen). Neu ist nur `tm-frei-modell-einwertig` für
    verwechselte Anschlüsse mit einer Kraft (Rollen oder glatte Fläche, Seil oder Kette, Pendelstütze). „Verbindung vergessen“ gibt es frei
    nicht, weil jede Verbindung eine eigene Reihe Kacheln hat.
  - **Gemeinsame Teile, klein und ergänzend:** `FreeTask.picks`/`checkPicks` und `ui/draw/PickPalette.tsx` sind allgemein gebaut (Kacheln
    mit Bild, je Gruppe eine Wahl); `FreeTaskScreen.tsx` zeigt sie vor den Pfeilen. `arrowFree.ts` und `arrowParts.ts` nehmen statt einer
    ganzen Aufgabe nur Nummer und Szene; ihre Texte beugen den Namen des Teils („die Leiter“), bei Balken, Winkel und Mast bleibt alles
    gleich. `hasFreiFreeTask` fällt weg, weil jetzt jede Aufgabe des Freischneidens frei geht.
  - **Hinweise der unabhängigen Prüfung (übernommen):** Am oberen Scharnier der Tür galt die glatte Fläche als richtig, obwohl das
    Scharnier die Tür zum Pfosten ziehen muss und eine glatte Fläche nur drückt. Jetzt rechnet die Engine je Loslager nach, ob das Modell
    mit einer drückenden Berührung an seiner Stelle gültig bleibt (`losPushes`); nur dann gilt auch die glatte Fläche (in den Stufen 4 und
    5 tragen alle Rollen, `rollersPush`). Der Test rechnet dasselbe unabhängig nach. Der Text von `tm-frei-modell-einwertig` sagt jetzt,
    dass ein Loslager im Modell in beide Richtungen hält und eine glatte Fläche nur drückt. Zwei Namen passen jetzt auch zu den Kacheln:
    „Rauer Boden mit nur einer Kraft modelliert“ (vorher „wie glatt“, falsch, wenn jemand ein Seil wählt) und „Kette oder Seil, als hielte
    es in jeder Richtung“ (vorher „wie ein Festlager“, falsch bei Einspannung oder fester Ecke). „Dein Modell“ heißt „Das Modell“, weil es
    das Modell der Lösung zeigt; wer die gleichwertige Kachel wählt, liest dazu „In $B$ gilt Loslager wie glatte Fläche …“. Der Vorlesetext
    „senkrecht zur Leiter“ ist gebeugt. Tests dazu: Meldungen mit falschen, leeren und richtigen Stellen zugleich, Vorlesetexte, die Tür.
- 29.11.2026 (M5 Schritt 4a-2b, Spur D, Sitzung entschieden): Kennwerte aus der Kurve ablesen.
  - **Raster:** Jede beschriftete Teilung wird halbiert (große Kurve z. B. 1 % und 25 N/mm², großer Anfang z. B. 0,05 % und 25 N/mm²),
    höchstens 22 Linien je Achse; feiner stünden die Linien am Handy enger als etwa 10 Pixel. Im großen Anfang Striche alle 50 N/mm² bis
    500, alle 100 bis 1000, sonst alle 200.
  - **Großer Anfang als eigener Bild-Zusatz** („anfang“) statt der Lupe, mit denselben Dehnungen wie die Lupe (die Stellen liegen bei
    denselben Werten); die Lupe bleibt fürs Antippen. Kennwerte mit Namen und die Parallele zeichnet er selbst.
  - **Richtig ist der Wert der Kurve** (die erfundenen Kennwerte, nicht auf eine Rasterlinie gerundet). Jede falsche Antwort liegt
    mindestens einen ganzen Rasterschritt von der richtigen und von den anderen entfernt; so ist die richtige mit einem halben
    Rasterschritt Toleranz eindeutig die nächste (Regeln §6). Bei $A$ und $A_g$ liegt zusätzlich keine falsche Antwort näher als einen
    Rasterschritt an der Gesamtdehnung unter der Stelle: Wer senkrecht unter dem Bruch abliest, landet sonst bei einer falschen.
  - **Falsch gezählte Linien** eine oder zwei Linien daneben, nach oben oder unten gemischt, damit die richtige Antwort nicht immer in der
    Mitte steht. $R_{eL}$ als falsche Antwort für $R_{eH}$ fällt oft weg (die beiden liegen 20 bis 40 N/mm² auseinander, das Raster ist 25
    oder 50); dann stehen nur falsch gezählte Linien da.
  - **Hilfen je Stufe:** Grundlagen mit Namen der Kennwerte und gestrichelten Ablesehilfen zur σ-Achse, Dehnungen mit den
    Rückfederungsgeraden; die Liste der Werte erst im Ergebnis (Zusatz „werte“). Vertiefung ohne Namen, die Dehngrenze mit Parallele;
    Klausurniveau ohne Parallele und ohne Rückfederungsgeraden.
  - **E-Modul** an einem beschrifteten Strich der ε-Achse (sonst an einer Rasterlinie) mit σ zwischen 35 und 70 % der Streckgrenze. Bei 75 %
    wich die Kurve einer Aluminiumlegierung schon um 1,03 % von der Geraden ab (Test). Auf Klausurniveau folgt die Gesamtdehnung an der
    Streckgrenze ($0{,}2\,\% + R_{p0,2}/E$ bzw. $R_{eH}/E$): Sie verbindet das Ablesen mit Rechenschema 13 und der Lage der Stelle im Bild.
  - **Texte von `wk-zv-reh-rel` und `wk-zv-rm-streckgrenze`** sprechen nicht mehr von der Lupe, weil sie jetzt auch beim Ablesen im großen
    Anfang stehen; der Kern („zwei Kennwerte dicht beieinander“) bleibt.
  - **Nummern der Browser-Tests verschoben** durch die neue Rechenart (gleiche Art Aufgabe): 2-10039 → 2-10038, 3-10002 → 3-10053,
    2-10015 → 2-10000.
  - **Hinweise der unabhängigen Prüfung (übernommen):** Falsch gezählte Linien landeten in 232 von 1231 Schritten genau an der Stelle
    eines anderen Kennwerts, der als typischer Fehler weggefallen war (z. B. „Linien falsch gezählt“ für den Wert von $R_{eH}$, wenn $R_{eL}$
    gefragt war); jetzt halten sie von allen Stellen typischer Fehler einen Rasterschritt Abstand (gemessen: 0 von 1092). $R_{eH}$ und $R_{eL}$
    werden nur noch gefragt, wenn sie mindestens einen Rasterschritt auseinanderliegen; sonst läge die Verwechslung noch in der Toleranz
    (bei $R_{eH}$ über etwa 385 N/mm² ist das Raster 50, der Abfall nur 20 bis 40). An der Dehngrenze war die richtige Gesamtdehnung immer
    die größte Antwort; dazu kommt „E in GPa eingesetzt“ als zu großer Wert. Eigene Erklärungen bei zwei falschen Antworten, deren
    allgemeiner Text die Lösung verriet; Frage 312 fragt „Wie liegt sein Wert, und warum?“ (die falsche Antwort „zu tief, weil 0,2 % von
    $R_m$“ hatte die Richtung richtig); Formeln in drei Texten als KaTeX.
  - **Nicht übernommen:** Beim E-Modul liegt die richtige Antwort weiter zwischen den beiden typischen Fehlern (hundertmal zu klein,
    tausendmal zu groß). Ein dritter echter Fehler mit einer einzigen Ursache fehlt; wer den E-Modul der Werkstoffgruppe kennt, erkennt
    die Antwort ohnehin, die Aufgabe übt das Umrechnen.
- 29.11.2026 (M13 Schritt 8b-5, Spur A, Sitzung entschieden): **Probeklausur „Nur Analysis“.**
  - **Alle sieben Bausteine der Analysis** (auch „Graph ablesen“ und „Umkehrfunktion“, die in 7 bzw. 5 von 9 Altklausuren kommen):
    Die Teil-Probeklausur soll die ganze Analysis üben; die Häufigkeiten der Altklausuren bekommt die ganze Probeklausur in Schritt 9.
    45 Minuten und genau 50 Punkte wie „Nur lineare Algebra“.
  - **Zufällige unter den passenden Wahlen:** Die sieben Aufgaben haben im Schnitt etwa 54 Punkte; mit der ersten passenden Wahl wären
    fast immer die letzten Bausteine gekürzt worden. „Nur lineare Algebra“ bleibt bei der ersten Wahl, damit geschriebene Nummern gleich
    bleiben.
  - **Tempo:** „Ableitungen“ zieht in den ersten vier Runden nur eine Aufgabe (Bauen etwa 0,1 s), und der Verlauf speichert die groben
    Formen der Aufgaben, damit eine neue Nummer die letzten drei Probeklausuren nicht neu bauen muss (sonst am Handy mehrere Sekunden).
  - **Formelsammlung** nur mit Formeln (Ableitungen, Regeln, Logarithmengesetze, L’Hospital, Wachstum, e und ln umkehren, Tangente),
    ohne Rechenwege, wie bei der linearen Algebra.
  - **Klausur-Karte:** je Probeklausur eine eigene Kachel statt einer Kachel mit zwei Links (jede Kachel bleibt ein großer Knopf). Weil
    nur eine laufende Probeklausur gespeichert wird, warnt das Deckblatt vor dem Abbrechen einer anderen (vorher verschwand eine laufende
    Probeklausur „Nur lineare Algebra“ oder in Chemie still, wenn man eine andere begann).
- 29.11.2026: M10 Schritt 3c-1 (Schiefe Ebene, Spur B, lokal ohne GitHub, Sitzung entschieden).
  Entscheidungen:
  - **Schritt 3c geteilt** wie 3a und 3b: 3c-1 „Schiefe Ebene“ (Zerlegung, Neigung aus Maßen, Haften und Gleiten auf der Schräge,
    zusätzliche Kraft am Hang, Bild mit Neigungsregler), 3c-2 „Reibung“ (Reibung bei wachsender Zugkraft mit Bild „Reibungskraft gegen
    Zugkraft“, Haft-, Gleit- und Rollreibung auf waagerechter Unterlage, schräg gezogen, Wissensfragen zu Fläche, Verformung,
    Stick-Slip und Stribeck-Kurve). Jeder Teil bringt ein eigenes Bild und passt in eine Sitzung. Reibung auf der Schräge gehört zu
    3c-1, weil PHYSIK.md sie bei der schiefen Ebene führt (Grenzwinkel, $a = g\,(\sin\alpha - \mu_\mathrm{G}\cos\alpha)$).
  - **Zeichen wie in der Vorlesung:** $F_\mathrm{H}$ ist der Hangabtrieb, $F_{\mathrm{G},\perp}$ der Teil senkrecht zur Ebene, Reibung
    $F_\mathrm{RH}$ und $F_\mathrm{RG}$ mit $\mu_\mathrm{H}$ und $\mu_\mathrm{G}$, Grenzwinkel $\alpha_\mathrm{grenz}$ (im Lehrbuch heißt
    $F_\mathrm{H}$ die Haftreibung; „Seile und Rollen“ nutzt $F_\mathrm{H}$ für die Haftreibung am Tisch, dort gibt es keinen Hangabtrieb).
  - **Bild „Schiefe Ebene“ als Freikörperbild** (Keil mit Winkel am Fuß, Körper auf 60 % der Ebene): Komponenten der Gewichtskraft dünn
    und gestrichelt in ihrer Farbe mit gestrichelten Hilfslinien zur Spitze von $F_\mathrm{G}$ (sie sind keine zusätzlichen Kräfte; neu
    `ForceArrow.component`). In den Schritten nur Körper und $F_\mathrm{G}$, bei der Neigung aus Maßen die Maßlinien $h$ und $l$ bzw. $b$
    und der Winkel als $\alpha$. Beim Ergebnis (geführt, frei, Lernkarte) der **Regler „Neigung verändern“** (`ForceFigure.tilt`): ohne
    Raster, Bereich von etwa $5^\circ$ bis $50^\circ$ (waagerechte Kraft bis $45^\circ$), Start beim Winkel der Aufgabe, „Zurück auf …“;
    zu jedem Winkel rechnet die Engine Bild und Anzeige neu, der Ausschnitt ist fest (alle Winkel und das Ende des Rutschens), damit
    nichts springt. Mit Reibung haftet der Körper bis zum Grenzwinkel (Haftreibung so lang wie der Hangabtrieb), darüber rutscht er
    (Gleitreibung, Pfeil $a$); „Loslassen“ lässt ihn dann ein Stück hinabgleiten (gleichmäßig beschleunigt, 1,4 s, bei „Bewegung
    reduzieren“ sofort), haftet er, ist der Knopf grau mit „Haftet“. Die Anzeige nennt $\alpha$, $F_\mathrm{H}$, $F_\mathrm{N}$ und je nach
    Fall $\tan\alpha$ gegen $\mu_\mathrm{H}$, $a$, die Seilkraft, die waagerechte Kraft oder den Weg hinauf. Die Messung der
    Gleitreibungszahl zeigt das fertige Bild ohne Regler (die Haftreibungszahl ist dort nicht bekannt). Echte Kräfte sind im Bild
    mindestens 16 Bildpunkte lang (eine kleine Reibung wie Kufen auf Schnee verschwände sonst), die Komponenten bleiben genau.
  - **Zwei Rechenarten statt einer pro Thema:** „hangabtrieb“ (ohne Reibung) und „rutschen“ (mit Reibung), je acht Arten über drei
    Stufen; auf Klausurniveau Ansatz längs der Ebene, allgemein lösen, Grenzfall, einsetzen. Die Neigung kommt als Winkel, als Höhe und
    Länge, als Höhe und waagerechte Strecke oder als Steigung in Prozent (Straße, Standseilbahn, Slipanlage, Rollstuhlrampe).
  - **Glaubhafte Situationen:** „liegt ruhig“ nur, wenn $\tan\alpha$ höchstens 85 % von $\mu_\mathrm{H}$ ist; „rutscht hinab“ nur bei
    mindestens 10 % darüber (sonst entschiede die Rundung); Reibungszahlen im üblichen Bereich (Holz auf Holz, Kufen auf Schnee …), immer
    beide genannt, damit „Haftreibungszahl beim Gleiten“ und umgekehrt als Fehler dastehen. Die Messung nimmt nur Werte mit
    $\mu_\mathrm{G}$ mindestens 35 % von $\tan\alpha$, sonst hinge das Ergebnis zu stark an der Rundung von $a$.
  - **Fehler aus „Seile und Rollen“ übernommen**, wo ihr Text allgemein passt (Haftreibung immer am Höchstwert, Haft- und
    Gleitreibungszahl verwechselt, Haftreibung ohne Höchstwert, Gleitreibung gleich der ziehenden Kraft, Reibung vergessen), dazu
    Bogenmaß und „ganze Kraft statt Komponente“ aus 3b-1; 16 eigene Fehler `phys-se-…`. Masse in Gramm oder Tonnen wird nicht in einen
    späteren Schritt weitergerechnet (das gäbe einen halb falschen Wert, den niemand so ausrechnet).
  - **Fragen ab Nummer 1111** (wie Federn ab 1101): zehn Fragen, 16 neue Denkfehler, dazu „Hangabtrieb als eigene Kraft“ und „Normalkraft
    immer gleich der Gewichtskraft“ aus 3a-1.
  - **Nach der unabhängigen Prüfung** (keine falsche Physik; alle Formeln, Grenzfälle und Bedingungen für Haften und Rutschen stimmen):
    Beim gleichförmigen Hinablassen am Seil zeigte der Pfeil v im Bild die Ebene hinauf und die Anzeige sagte „zieht hinauf“; jetzt
    `SlopeSpec.down` mit Pfeil hinab. Vier Fehlertexte verrieten die Antwort oder führten zum nächsten Fehler: „Normalkraft $m\,g$“ nannte
    $m\,g\cos\alpha$ und bei der Haftreibung $\mu\,F_\mathrm{N}$ (jetzt allgemein ohne Formel, bei der Haftreibung eine eigene Rückfrage),
    „Höhe und Strecke verwechselt“ nannte die Formel der Steighöhe, „sin und cos“, „tan“, „Prozent als Grad“ und „Normalkraft nicht
    angepasst“ sind als Probe oder Regel ohne die gesuchte Formel geschrieben. Vertauschte Seiten bei der Neigung aus Maßen
    ($\tan\alpha = \frac{b}{h}$, $\cos\alpha = \frac{h}{l}$, $\tan\alpha = \frac{100\,\%}{p}$) haben den eigenen Fehler „Höhe und
    Seite am Winkel vertauscht“ statt „sin und cos“. Glaubhafte Zahlen: Die steilste Neigung liegt im Bereich der Situation (keine
    Bergstraße mit $37^\circ$), beim Hinaufziehen aus $v$ und $s$ passen die Strecken zur Situation (kein $3\,\mathrm{m}$ langes
    Laborbrett). Beschleunigt hinaufziehen ohne „aus der Ruhe“ (eine gleichbleibende Seilkraft löste den Körper oft nicht aus dem
    Haften). Grammatik: „…dass die Haftreibung ihn hält“, „Rutscht sie los?“, „der Faden“ statt „das Seil“ in Fragen. Neue Tests: Alle
    Formeln der Formel- und Ansatzschritte werden mit dem Formel-Leser an den wahren Werten ausgewertet (die richtige stimmt, keine
    falsche; falsche Formeln geben den Wert, mit dem der nächste Zahlenschritt weiterrechnet), die Pfeile v und a zeigen in die
    Bewegungsrichtung, „rutscht nicht“ steht nur bei $\tan\alpha \le \mu_\mathrm{H}$.
- 30.11.2026 (M5 Schritt 4a-2c, Spur D, lokal ohne GitHub, Sitzung entschieden): Maschine und Ablauf.
  - **Eigene Zeichnung der Maschine**, schematisch von vorn, kein Folienbild: oben fährt die Fahrtraverse, die Kraftmesszelle sitzt
    zwischen ihr und dem oberen Spannzeug, unten steht die untere Traverse fest; Motor im Sockel, daneben Steuerung (Kasten mit Lampen),
    Bildschirm der Software, Handbedienung mit zwei Pfeiltasten, offene Schutztür links. Es gibt Maschinen, bei denen die untere Traverse
    fährt; deshalb fragt keine Aufgabe, ob oben oder unten gezogen wird, nur welcher Querbalken fährt.
  - **Nummern ohne Hinweis:** von oben nach unten, auf gleicher Höhe von links nach rechts; die Nummer eines Teils liegt neben ihm mit Strich
    oder (Steuerung, Bildschirm, Schutztür) auf ihm. Antippen geht über die Fläche des Teils oder seine Nummer.
  - **Fehler je Verwechslung** statt je Teil: sieben typische Fehler (Traversen, Kraftmesszelle und Extensometer, Spannzeug mit Messgerät,
    Rahmen mit Traverse, Motor und Steuerung, die drei Teile zum Bedienen, sonst allgemein). Jede Aufgabe enthält mindestens ein Paar, das
    man leicht verwechselt; die Probe nur in den Grundlagen (sonst zu leicht).
  - **Ablauf ordnen als Wissensfragen** (Art „order“, je Stufe eine: Ablauf an der Maschine, mit dem Verhalten der Probe, vom Messwert zum
    Kennwert) statt als eigene Rechenart: Die Fragen ziehen ohnehin je Fassung vier oder fünf Schritte, und die Fehler der Reihenfolge
    sind Denkfehler.
  - **Ergänzungen** ab Vertiefung (`ref: Ergänzung`): Extensometer statt Weg der Traverse (Köpfe, Spannzeug und Rahmen geben nach),
    Schäden vorher prüfen (Kerbe bricht zu früh), Schutztür (gespeicherte elastische Energie beim Bruch), Einschnürung erst nach $R_m$
    (Verfestigung gleicht bis dahin aus), $A_{10} < A_5$ (Einschnürung örtlich), festerer Stahl nicht steifer (gleicher E-Modul),
    Vermessen vorher und Bruchstücke nachher beim Auswerten.
  - **Ablauf auf Knopfdruck** auf der Lernkarte: 5 s, Einschnürung beginnt genau, wenn der Bildschirm das Maximum der Kurve erreicht, Bruch
    in der Messlänge zwischen den Schneiden; bei „Bewegung reduzieren“ sofort der Endzustand.
  - **Unabhängige Prüfung** (10 Befunde, alle behoben): „Warum ist das falsch?“ verriet bei vielen neuen Antworten die Lösung (jetzt
    eigene Prüffragen bzw. neutrale allgemeine Texte); Fehlertexte der Maschine nennen weder Lage noch Aussehen eines Teils; Ordnen-Frage
    313 hatte zwei richtige Reihenfolgen (Umrechnen gehört jetzt zum Ziehen); „elastisch unter einem halben Prozent“ galt nicht für alle
    Metalle (jetzt „meist unter einem Prozent“); Frage 217 ist eine Ergänzung; die Antwort zu „Was bewegt sich?“ nennt die Kraftmesszelle
    nicht mehr (hängt von der Bauart ab); der Lastrahmen trägt Traversen und Antrieb, nicht alle Teile; „Maximum bei $A_g$“ war ungenau
    (Regeln §8: bleibend $A_g$, im Bild $A_g + R_m/E$); unpassende Denkfehler an einzelnen Antworten ersetzt.
- 30.11.2026: M11 Schritt 2d-3 (Spur C, lokal ohne GitHub), Sitzung entschieden:
  - **Freischneiden als erster Schritt** der Lagerkraft-Aufgaben in den Stufen 3, 4 und 5 (vor dem Schätzen bzw. dem Ersetzen der
    Streckenlast, beim Überlagern vor dem ersten Lastfall): „Erst freischneiden, dann rechnen: Welches Freikörperbild des Balkens ist
    richtig?“ unter vier Bildern wie in Stufe 2 des Freischneidens. Die Stufen 1 und 2 bleiben ohne: Dort geht es zuerst ums Rechnen.
  - **Dieselben falschen Bilder wie beim Freischneiden** (`wrongVariants` aus `freeBody.ts`): ein Lager falsch ersetzt, eine Last
    vergessen, die Lager stehen gelassen, beim Seil über die Rolle $G$ senkrecht oder auf Druck. Ein Fehler kommt sicher vom besonderen
    Lager (Einspannung, schräges Loslager, Pendelstütze, Seil, Seil über die Rolle), gibt es keins, von einem zufälligen. Keine neuen
    Fehler und Karten; die acht Fehler des Schritts (`LAGER_CUT_RULES`) stehen zusätzlich im Katalog der Lagerkräfte, damit der
    Fortschritt sie dort zeigt (wie bei anderen Themen, die Fehler eines Nachbarthemas mitbenutzen).
  - **Eigener Zufall** (`tm-lager-frei:Stufe:Nummer`); der Schritt kommt erst zur fertigen Aufgabe dazu. So bleiben alle übrigen
    Schritte, Ergebnisse und typischen Fehler einer Nummer genau wie vorher.
  - **Frei nicht:** Im freien Modus tippt man weiter nur die Ergebnisse ein, der Lösungsweg zeigt das Freischneiden als ersten Schritt.
    Pfeile setzen vor dem Eintippen wäre ein eigener Ausbau; die Tätigkeit „Freischneiden“ übt das schon frei.
  - Stufe 3 rechnet am Balken der Stufen 1 bis 3; für die Bilder wird er als ebenes Tragwerk gezeichnet wie beim Freischneiden, die
    Kraft im Loslager drückt dort von unten.
- 30.11.2026 (M13 Schritt 9, Spur A, lokal ohne GitHub, Sitzung entschieden): **Ganze Probeklausur.**
  - Name „Ganze Klausur“, Schlüssel `mathe-ganz`, auf der Klausur-Karte und im Überblick vor den beiden Hälften (sie ist die Probe für
    die echte Klausur).
  - Häufigkeit von „Graph ablesen“ und „Umkehrfunktion“ aus der Zählung aller 16 Altklausuren im Katalog (13 bzw. 8 von 16) statt der
    älteren Schätzung im Plan (7 bzw. 5 von 9); ein Test vergleicht Engine und Katalog.
  - Kleine Bausteine werden nicht zu einer Aufgabe zusammengelegt (der Plan erlaubte es, z. B. die Inverse in der Matrizen-Aufgabe): Jede
    Aufgabe bleibt ein Baustein, damit Auswertung, „wie sicher“ und Wiederholung je Baustein genau bleiben. Darum 11 bis 13 statt 10 bis
    12 Aufgaben.
  - „Klausur beginnen“ probiert bei der ganzen Probeklausur drei statt sechs neue Nummern, um Formen der letzten drei zu meiden (jede
    Nummer wird ganz gebaut, etwa 0,3 s am PC), und zeigt dabei „Wird vorbereitet …“.
  - Keine zweite, unabhängige Prüfung: Der Schritt setzt fertige, geprüfte Klausuraufgaben neu zusammen und rechnet nichts Neues; die
    Tests prüfen genau 100 Punkte, Reihenfolge, Häufigkeit, alles richtig = alle Punkte.
  - Nebenbei: Die Determinanten-Aufgabe bekommt bis zu 2000 statt 200 Versuche (bei etwa 2 von 1000 Nummern fand sie keine Aufgabe, dann
    brach auch die Probeklausur ab); alle übrigen Klausuraufgaben bauten bei je 500 bis 3000 Nummern ohne Fehler.
- 30.11.2026: M10 Schritt 3c-2 (Reibung, Spur B, lokal ohne GitHub, Sitzung entschieden).
  Entscheidungen:
  - **Bild „Reibungskraft gegen Zugkraft“ als Freikörperbild mit Diagramm darunter** (`ForceFigure.pull`, `phys/friction.ts`): Das
    Diagramm ist ein `FunctionGraph` (Gitter, Zahlen, Namen der Achsen wie bei der Kennlinie der Federn), die Engine rechnet zu jeder Kraft
    Bild, Diagramm mit Punkt und Anzeige neu, der Ausschnitt des Freikörperbilds ist fest. Es gilt für eine Kraft, **die aus der Ruhe
    langsam wächst** (das steht unter dem Bild): bis $\mu_\mathrm{H}\,F_\mathrm{N}$ haftet der Körper, darüber gleitet er. Darum steht der
    Regler nur bei Aufgaben, in denen der Körper aus der Ruhe gezogen wird (Losreißen, Messung, „Rutscht er los?“, Beschleunigen, Losreißen mit gleichbleibender Kraft,
    Diagramm); beim gleichförmigen Gleiten stünde der Regler sonst auf „haftet“, obwohl der Körper gleitet. Gleichförmiges Gleiten,
    Ausgleiten und Bremsen zeigen das fertige Bild mit Pfeilen für $v$ und $a$. Schräge Kräfte im selben Bild: Winkelbogen (neu
    `SceneProp` `arc`), Seil nach oben bzw. Stange von oben, Normalkraft $m\,g \mp F\sin\beta$; das Diagramm zeigt dann
    $F_\mathrm{RH} = F\cos\beta$ und die schräge Gleitreibung. „Kraft langsam steigern“ lässt die Kraft in 3,5 s von $0$ bis zum Ende wachsen,
    bei „Bewegung reduzieren“ steht sie sofort am Ende. Rollende Wagen haben nur die Rollreibung (kein Sprung).
  - **Zwei Rechenarten:** „reibungskraft“ (waagerecht, mit Rollreibung und Bremsen) und „schraeg“, je drei Stufen; Bremsen mit und ohne
    ABS gehört zur Reibung, nicht zu den Bewegungen (Haft- gegen Gleitreibung am Rad). Die Messung im Diagramm hat ihre Werte auf dem
    Gitter, damit man sie ablesen kann; an der waagerechten Achse höchstens fünf vierstellige Zahlen (sonst zu eng am Handy).
  - **Glaubhafte Zahlen:** „haftet“ nur mit dem Zug zwischen 108 % der Gleitreibung und 90 % der größten Haftreibung (so steht „größer als
    $\mu_\mathrm{G}\,m\,g$“ als falscher Schluss da), „gleitet“ ab 112 %; gedrückt nur, solange $\cos\beta - \mu_\mathrm{H}\sin\beta$
    deutlich über $0$ liegt (sonst hemmt der Körper sich selbst). Reibungszahlen im üblichen Bereich, Gummi auf Beton auch über 1.
  - **Fehler übernommen**, wo ihr Text allgemein passt (aus „Seile und Rollen“ die Fehler der Haft- und Gleitreibung, aus „Kräfte
    addieren und zerlegen“ sin und cos, ganze Kraft und Bogenmaß, aus den Bewegungen Faktor 2, Quadrat und Umrechnen); eigener Fehler
    „Normalkraft beim schrägen Ziehen nicht angepasst“ statt des Fehlers der schiefen Ebene (dessen Text spricht von der Ebene).
  - **Fragen in eigener Datei** `phys/bank/reibung.ts` (die Datei der Kräfte wurde zu groß), Nummern ab 1121; Notizen in der neuen
    Regeldatei `.claude/rules/physik-reibung.md` (`physik-kraefte.md` ist nahe an der Grenze von 30 000 Zeichen).
  - **Nach der unabhängigen Prüfung** (alle Ergebnisse und falschen Werte stimmten): Die Antwort „Nein: $F$ ist kleiner als die
    Gewichtskraft“ stand auch da, wenn $F$ größer war (Gummimatte mit $\mu > 1$); jetzt nur, wo der Vergleich stimmt, sonst ein anderer
    falscher Schluss. Schräg gezogen „gleitet“ der Körper nur noch mit einer Kraft, die mindestens für gleichförmiges Gleiten reicht
    (vorher oft weit darunter); dieselbe Kraft auch bei der Normalkraft, deren Ergebnisbild jetzt die Reibung zeigt. Beim Ausgleiten und
    Bremsen zeigt das Bild kein Seil mehr. Bildunterschrift und Vorlesesatz sagen bei schräger Kraft „so groß wie der Teil der Kraft längs
    des Bodens“ statt „so groß wie der Zug“, bei geschobenen Körpern überall „Kraft“ statt „Zug“; Regler „Kraft verändern“, Knopf „Kraft
    langsam steigern“. Sechs Fehlertexte verrieten die Antwort ihres Schritts (günstigster Winkel, ABS, Messung vertauscht, Kehrwert der
    Reibungszahl, Wagen und Ladung, Vorzeichen quer zum Boden): jetzt als Probe oder Rückfrage. Neuer Fehler „günstigster Winkel mit
    $\sin\beta = \mu$“ statt „sin und cos vertauscht“ (dessen Text spricht von Komponenten). „Ruck“ heißt in den Bewegungen die Änderung der
    Beschleunigung; die Aufgabe heißt darum „Beschleunigung beim Losreißen“. Neue Tests: Einheitenfehler in der richtigen Richtung, falsche
    Werte auch in Zwischenschritten, jeder Vergleich in einer Antwort stimmt mit den Zahlen, „gleitet“ nur bei genug Kraft, keine Erklärung
    einer falschen Antwort enthält die richtige.
- 01.12.2026: M10 Schritt 3d-1 (Aufzug und Trägheitskräfte, Spur B, lokal ohne GitHub, Sitzung entschieden).
  Entscheidungen:
  - **Schritt 3d geteilt** wie 3a bis 3c: 3d-1 „Aufzug und Trägheitskräfte“ (senkrecht im Aufzug und waagerecht im Fahrzeug, d'Alembert),
    3d-2 „Kreisbewegung“ (Zentripetal- und Zentrifugalkraft, Kurvenfahrt, Drehscheibe). Jeder Teil bringt ein eigenes Bild und passt in
    eine Sitzung; die Zentrifugalkraft als Trägheitskraft im mitbewegten System baut auf der Trägheitskraft aus 3d-1 auf.
  - **Erst die Richtung der Beschleunigung:** Jede Aufzugsaufgabe der Grundlagen beginnt mit „Wohin zeigt die Beschleunigung?“; im Text
    steht immer der Betrag $a$, das Vorzeichen kommt aus der Formel $m\,(g \pm a)$. So wird der häufigste Fehler (nach der Fahrtrichtung
    geurteilt, PHYSIK.md) zuerst geübt. Er gilt nur beim Bremsen; beim Anfahren heißt die falsche Richtung „mit der Richtung verwechselt, in
    die man gedrückt wird“, ein falsches Vorzeichen in der Formel „Vorzeichen falsch“.
  - **Bild „Aufzug und Trägheitskraft“ mit zwei Sichten** (`ForceFigure.accel`, `phys/inertia.ts`): „Von außen“ nur echte Kräfte (ihre
    Summe ist $m\,a$), „Im Aufzug“ bzw. „Im Wagen“, „Im Fahrzeug“, „Mitbewegt“ dazu die Trägheitskraft gestrichelt (neu
    `ForceArrow.inertial`), dann heben sich alle auf. Der Aufzug ist ein Schacht mit Seil über zwei Rollen und Gegengewicht wie ein echter
    Aufzug; die Person ist eine Strichfigur (neu `SceneProp` `person`), die Anzeige der Waage steht erst beim Ergebnis im Bild. „Fahrt
    abspielen“ zeigt eine ganze Fahrt in 5,6 s (anfahren, gleichförmig, bremsen) mit dem Betrag der Aufgabe; die Anzeige ändert sich nur
    beim Anfahren und Bremsen. Regler „Beschleunigung verändern“ im Aufzug bis $a = g$ nach unten (freier Fall, Waage zeigt $0$).
  - **Fahrgäste im Bild als Person im Wagen**, Gegenstände als Kiste; die waagerechte Kraft heißt $F$ (Lehne, Gurt, Bügel oder Haltestange), nicht
    Reibung. Die Kiste auf dem Lkw hat Haft- und Gleitreibung wie im Baustein „Reibung“ und rutscht ab $\mu_\mathrm{H}\,g$.
  - **Glaubhafte Zahlen:** Personenaufzüge 0,5 bis 1,6 m/s², Förderkörbe bis 2 m/s², Achterbahn bis 12 m/s²; Fangvorrichtung 2 m/s² bis $g$; am Seil
    höchstens 3,3 m/s² (sonst reicht der Platz über der Kabine im Bild nicht); schnelle Aufzüge (Fernsehturm, Wolkenkratzer) mit km/h und
    längeren Wegen. Ladung „haftet“ und „rutscht“ mit denselben Abständen zur Grenze wie in der Reibung.
  - **Fehler übernommen**, wo ihr Text allgemein passt (Einheiten, Bewegungen, Kraft und Beschleunigung, Seile und Rollen, Reibung,
    Zerlegen); wo der allgemeine Text die Antwort nennt („mal und geteilt verwechselt“ zitiert $F = m\,a$), eine eigene Rückfrage. Fragen und
    Notizen in eigenen Dateien (`phys/bank/aufzug.ts`, `.claude/rules/physik-aufzug.md`), weil die Dateien der Kräfte nahe an ihren
    Grenzen sind.
  - Antworten der Grenzfälle kürzer gefasst: Auf Klausurniveau war die richtige Antwort sonst zu oft die längste (Ratefallen-Test, 41 %).
  - **Nach der unabhängigen Prüfung** (alle Rechnungen, Vorzeichen, Richtungen und Entscheidungen stimmten, keine falsche Antwort war
    gleichwertig): Kran, Hubschrauber, Winde und Kettenzug haben ein eigenes Bild „Last am Seil“ ohne Aufzugsschacht (Knopf
    „Mitbewegt“); bei der Ladung heißt der Knopf „Im Fahrzeug“, auch Kombi und Gabelstapler zeigen dasselbe vereinfachte Fahrzeug mit
    Ladefläche. Beim Bremsen hält je Fahrzeug, was es dort gibt (Haltestange in Bus, Bahn und Zug, Gurt in Auto, Flugzeug und Rennwagen,
    Bügel in der Achterbahn, bei Gegenständen auf dem Sitz die Lehne des Vordersitzes). Personenaufzüge höchstens 1,6 m/s², die
    Fangvorrichtung höchstens $g$; beim Lot aus dem Winkel passt die Beschleunigung zum Fahrzeug. Das Lot hat eine Masse im Text (die
    Anzeige zeigt sonst erfundene Kräfte) und heißt je nach Gegenstand Faden, Kabel, Riemen oder Schnur. „Fahrt abspielen“ steht nur
    in Bildunterschriften mit diesem Knopf (neuer Test). Fehlertexte für beide Richtungen formuliert („um $m\,a$ größer oder kleiner“),
    „mit der Richtung verwechselt, in die man gedrückt wird“ gilt auch für das Anfahren nach unten (man fühlt sich leichter).
    Beim Anfahren aus dem Stand statt „Faktor 2 vergessen“ (passt nicht zu $v = a\,t$) der Fehler „Kehrwert“. Satzbau der Bausteine
    geglättet (Fürwort der Kabine, „vor dem Halt“ statt Erdgeschoss, „Der Bremsweg bliebe gleich“), die Frage zum Gegengewicht sagt
    jetzt: Der Motor hebt den Unterschied der Gewichtskräfte und beschleunigt beide Massen.
- 01.12.2026 (M13 Schritt 10, Spur A, lokal ohne GitHub, Sitzung entschieden): **Abschluss von M13.** Befunde und Umfang der
  Prüfung in docs/PLAN-M13.md unter „Abschluss: so gebaut“.
  - **Intervalle auch in der Kurvendiskussion nach außen gedreht** (wie seit 5a-1 bei „Funktionen“), weil in der ganzen Probeklausur
    sonst beide Schreibweisen nebeneinander standen und „(0, 1)“ leicht mit einem Punkt zu verwechseln ist. Die Texte sagen jetzt
    „Klammer nach innen“ (Wert gehört dazu) und „Klammer nach außen“, weil „eckig“ und „rund“ nicht mehr passen.
  - **Stufenform ohne Lösung:** Wie am 13.11.2026 entschieden, zählt dort der Rechenfehler selbst; neu fällt aber jede falsche
    Tabelle weg, deren Zeilen nur Vielfache der richtigen sind (das ist keine falsche Rechnung). Gilt für das Gauß-Verfahren und die
    Gleichungssysteme mit Parameter, also auch in der Tätigkeit.
  - **Gleichungen nach dem Einsetzen:** Eine falsche Gleichung mit derselben Lösung fällt weg; fällt der Parameter weg (Widerspruch),
    zählt der Rechenfehler selbst, wie beim Gauß-Verfahren.
  - **Spitz oder stumpf mit Parameter (Aufgabe 9):** Aufgaben, bei denen im Lösungsbereich ein Wert mit $0°$ oder $180°$ liegt,
    werden verworfen, statt festzulegen, ob $0°$ „spitz“ heißt.
  - **Nicht geändert:** Name und Zeichen im Vorzeichen-Streifen stehen in sehr schmalen Feldern dicht beieinander (sie überdecken
    sich nicht); „ungeschickt als Bruch“ bleibt eine gleichwertige Antwort als Irrweg; Folgefehler wie geplant (Aufgabe 6 ohne
    Folgefehler bei der Monotonie, Aufgabe 13 nach $\det A = 0$ mit dem richtigen Wert).
  - **Andere Aufgaben unter alten Nummern:** Wo eine Aufgabe ohne den behobenen Fehler so nicht mehr gebaut wird, baut die
    Nummer jetzt eine andere (Aufgaben 9 bis 11 und Tätigkeiten der linearen Algebra; Probeklausur „Nur lineare Algebra“ Nr. 1 an
    zweiter Stelle). Richtige Mathematik geht vor; eine gerade laufende Probeklausur mit so einer Aufgabe ist sehr selten.
  - **Angehalten nach M13** (docs/SPUREN.md): Wie es mit Spur A weitergeht, entscheidet der Nutzer (Frage in PLAN-M13.md).
- 01.12.2026: M11 Schritt 3a (Spur C, lokal ohne GitHub), Sitzung entschieden:
  - **Schritt 3 dreigeteilt:** 3a „Statische Bestimmtheit“, 3b mehrteilige Tragwerke mit Zahlen (Stufe 4), 3c Stufe 5 mit Buchstaben
    und Ausnahmewinkel. Die Bestimmtheit zuerst, weil jede mehrteilige Aufgabe mit dem Abzählen beginnt und 3b dieselbe Rechnung
    (`kinematics.ts`) nutzt. Die kurzen Fragen für jeden Tag kommen mit der Wiederholung in Schritt 4 (Klausurmodus), wo die
    Wiederholung für die Mechanik ohnehin gebaut wird.
  - **Baustein bei den Lagerkräften** (Gruppe „Tragwerke“, wie im Plan), in allen fünf Stufen, immer allein. Das Bild zeigt keine
    Lasten: Die Bestimmtheit hängt nur von Lagern und Verbindungen ab (der Hinweis unter der Aufgabe sagt das).
  - **Das Urteil rechnet der Rang** der Gleichgewichtsmatrix mit exakten Brüchen, nie die Vorlage: Die Vorlagen zielen nur auf einen
    Fall, gezählt wird, was herauskommt. Tragwerke mit mehr als einer möglichen Bewegung kommen nicht vor (die Beschreibung der
    Bewegung wäre sonst nicht eindeutig). Wörter wie in docs/MECHANIK.md: „statisch unbestimmt“ nur bei f < 0, sonst „verschieblich“
    bzw. „kinematisch unbestimmt“ mit dem Grund (parallel, durch einen Punkt, auf einer Geraden, ein Teil nicht gehalten).
  - **„So wackelt es“ beim Ergebnis:** Die Bewegung kommt aus dem Gleichungssystem (eine Lösung von A-transponiert mal q gleich 0), je
    Teil als genaue Drehung um seinen Drehpunkt bzw. Verschiebung, übertrieben groß (höchstens 12 % der Größe, 0,6 m, gut 11°),
    zweieinviertel Schwingungen, am Ende gestrichelt stehen bleibend, bei „Bewegung reduzieren“ gleich gestrichelt. Vorher kein
    Hinweis im Bild (es verriete das Urteil); bei den Ausnahmefällen dazu gestrichelte Wirkungslinien bzw. die Gerade.
  - **Gelenkträger entwerfen** in Stufe 5 als „nur im Lehrbuch“ (Hinweis unter der Aufgabe), etwa 40 % der Stufe; Gelenke auf vollen
    Metern, mindestens 1 m vom Lager und 2 m voneinander, damit die Namen in den Bildern nicht zusammenstoßen; die falschen Entwürfe
    haben dieselbe Zahl Gelenke und wackeln.
  - **Frei geht es geführt** (`hasFreeTask`): Abzählen und Urteilen sind Auswahl, Eintippen von drei kleinen Zahlen brächte nichts.
  - **Nach der unabhängigen Prüfung** (die Rechnung stimmte überall): „Lager und Gelenk auf einer Geraden“ war zu ungenau, denn bei jedem
    Gelenkträger liegt alles auf einer Geraden; jetzt „Zwei Teile hängen nur an Festlagern und Gelenken auf einer Geraden“, und ein Test
    prüft, dass jeder genannte Ausnahmefall im Tragwerk wörtlich erfüllt ist bzw. als falsche Antwort nicht. Die Karte zum Gelenkträger
    sagt nicht mehr pauschal „zwei Gelenke im selben Endfeld wackeln“ (am eingespannten Ende gehen sie; ein Test prüft beides an den
    Entwürfen). Bei drei Teilen nennt die Bewegung das Gelenk, das wirklich ausweicht. Kein Seil mehr an den Füßen eines Rahmens (die
    Decke lag auf oder in ihm); ein Test prüft, dass Seile über dem Tragwerk hängen und Stützen keinen Stab kreuzen. Die Texte zu den
    Fehlern beim Abzählen nennen keine Zahlen mehr (sie verrieten sonst bei einem einzigen Lager die Antwort), die beim Deuten fragen
    nach dem Vorzeichen von $f$, statt das Urteil zu nennen. „Es fehlt eine Reaktion“ statt „Es fehlen eine Reaktion“.
- 01.12.2026 (M5 Schritt 4b-1, Spur D, lokal ohne GitHub, Sitzung entschieden): Proben und Schraubenklassen.
  - **Schritt 4b geteilt** in 4b-1 (Proben, Schraubenklassen, Kraft-Verlängerung umrechnen; Schemata 8, 9, 12) und 4b-2 (Werkstoffklassen
    vergleichen, gleiche Last bei anderem Werkstoff, Nenn- und wahre Spannung, Spröd- und Verformungsbruch; Schemata 10, 14). Grund wie bei
    2, 3 und 4a: Beide Teile bringen eigene Bilder, zusammen passten sie nicht sicher in eine Sitzung.
  - **Drei Rechenarten mit Gewicht 0,5** statt einer mit Gewicht 1: Das Unterthema bekommt etwa ein Viertel der Rechnungen des Themas, ohne
    die älteren Unterthemen zu verdrängen; Lernkarten zeigen jede Art einzeln. Ältere Browser-Tests bekamen neue Nummern derselben Form.
  - **Festigkeitsklassen** 4.6, 4.8, 5.6, 5.8, 6.8, 8.8, 9.8, 10.9, 12.9 (übliche Klassen der frei zugänglichen Norm für Schrauben aus Stahl);
    gerechnet nur mit den Formeln der Vorlesung (R_m = 100 · x, R_e = 10 · x · y). Die Klasse steht mit Punkt da (Kennzeichen, keine
    Kommazahl). Der Querschnitt einer Schraube heißt „tragender Querschnitt S_0“ mit glatten, erfundenen Werten, ohne Gewindegrößen.
  - **„Klasse wählen“**: Unter den Antworten ist genau eine ausreichende Klasse, die schwächste; alle anderen haben eine kleinere
    Streckgrenze. Fehler je falscher Klasse in fester Reihenfolge: erst „nach der Zugfestigkeit gewählt“ (R_m reicht), dann „Klasse als
    Kommazahl“ (x.y mal 100 reicht), sonst „Streckgrenze knapp darunter“. Die Spannung liegt mindestens 3 % von jeder Grenze entfernt.
  - **Flachproben**: A_5 heißt die Bruchdehnung beim kurzen (5,65 · √S_0), A_10 beim langen Proportionalstab (11,3 · √S_0), wie bei
    Rundproben. Gerechnet wird mit der gezeigten Messlänge (drei Ziffern); L_u steht ungerundet in der Angabe.
  - **Umrechnen nur bis zur Höchstkraft** (Folie 27 zeigt es bis zum Bruch; die Einschnürung ist örtlich, Unklar in WERKSTOFFKUNDE.md): Die
    Aufgaben fragen die Höchstkraft oder den Beginn des Fließens, das Bild zeichnet jede Probe bis zu ihrer Höchstkraft. Was danach
    geschieht (A_10 < A_5), fragen zwei Wissensfragen als Ergänzung (230, 331).
  - **Neuer Fehler „Faktor quadriert“** (`wk-zv-kv-quadrat`): Ohne ihn wäre in den Grundlagen die richtige Kraft immer die größte bzw. kleinste
    Zahl gewesen; er ist auch ein echter Fehler, wenn man das Quadrat des Durchmessers auf gegebene Querschnitte überträgt.
  - **Bilder**: Probe schematisch und nicht maßstäblich (Köpfe, Übergänge, Prüfbereich, Marken der Messlänge, Querschnitt daneben); Kraft-
    Verlängerungs-Kurven aus der σ-ε-Kurve der Engine mit Umschalter „Spannung und Dehnung“ (1,2 s Gleiten, bei „Bewegung reduzieren“ sofort);
    B gestrichelt, C gepunktet, damit man sieht, dass sie sich decken. Unter der Frage zeigt das Bild nur Probe A, sonst verriete es die Antwort.
  - **Ergänzungen** ab Vertiefung: wozu Proportionalstäbe (226), Bruchdehnung bei doppelter Messlänge (230), welche Schraube sich vor dem
    Bruch stärker verformt (327), Verlängerung nach der Höchstkraft (331).
  - **Unabhängige Prüfung** (10 Befunde, alle behoben; Rechnungen, Schraubenwerte nach der Norm, „Klasse wählen“ und das Umrechnen
    stimmten): Auf Klausurniveau fragte die Messlänge nicht ausdrücklich nach Probe B, und die Messlänge von A stand als „falsche“ Antwort da
    (jetzt „von Probe B“, die von A nie als Antwort). Frage 230 sagte ohne Einschränkung, beide σ-ε-Kurven lägen aufeinander (jetzt „bis zur
    Höchstkraft“). Drei Fehlertexte passten nur in eine Richtung (Wurzel vergessen, umgestellt, Radius; jetzt für vorwärts und rückwärts).
    Frage 331: eine falsche Antwort mit falscher Zahl, fehlendes $d_0$, Zahlen von Hand (jetzt aus wenigen Angaben gerechnet, mit Test).
    Frage 327: eine falsche Antwort widersprach sich selbst. Mehrere „Warum ist das falsch?“ verrieten die Lösung (127, 129, 228, 229, 230;
    jetzt eigene, neutrale Texte, auch die allgemeinen Texte zweier Denkfehler). Bei festen Schrauben ist R_e eine Dehngrenze R_p0,2: Fragen
    sagen jetzt „bis zur Streckgrenze“ bzw. „Spannung unter der Streckgrenze“ statt „ohne bleibende Verformung“, die Karte nennt die
    Feinheit als Ergänzung. Ratefallen: Bei „Klasse rückwärts“ war die zweite Zahl die einzige ganze Zahl (neuer Fehler „Abstand statt
    Verhältnis“, `wk-zv-sk-y-rest`, ebenfalls ganzzahlig), beim Umrechnen in den Grundlagen lag die richtige Antwort immer in der Mitte
    (vierte Antwort „Faktor quadriert“). Vier Denkfehler passten nicht zu ihrer Antwort (neu `wk-mis-zv-pr-ohne-wurzel`, andere Antworten in
    226 und 229). Frage 330 sagt jetzt, dass die Querschnitte verschieden sind.
- 01.12.2026 (Nutzer, nach dem Abschluss von M13): **M14 für Mathe vorgezogen.** Auf die Frage, woran Spur A bis zur Klausur
  arbeitet: weiter an Mathe, mit dem Umbau der Struktur (M14), nicht erst nach den Klausuren. Sitzung entschieden: Spur A baut M14
  nur für Mathe; Physik, Technische Mechanik und Werkstoffkunde bleiben in ihren Spuren (nie zwei Spuren am selben Fach) und
  bekommen das Schema nach den Klausuren. Zuerst der ausführliche Plan mit Entwurf zur Freigabe; die Ids im Code bleiben, damit der
  Fortschritt erhalten bleibt (wie in der Skizze).
- 02.12.2026: M11 Schritt 3b (Spur C, lokal ohne GitHub), Sitzung entschieden:
  - **Baustein „Mehrteilig mit Gelenk“ immer allein** (wie die Bestimmtheit), mit Zahlen nur in Stufe 4; in Stufe 5 kommt er mit
    Buchstaben in Schritt 3c. Lasten aller Art (Einzelkräfte auch schräg, Einzelmomente, Streckenlasten) und besondere Lager
    (schräges Loslager, Pendelstütze, Seil, Einspannung) gehören zum Baustein, statt als eigene Bausteine mitzuzählen: Sonst kämen
    mit einem einzigen angekreuzten Baustein nur die schlichtesten Tragwerke dran.
  - **Gestalten aus dem Freischneiden** (Stufe 4, `freeBodyParts.ts`), dazu der Dreigelenkrahmen mit einem Festlager auf einem Absatz
    extra (sonst nur gut 3 % der Aufgaben, er ist aber der Klausurfall mit Gleichungssystem). Ohne Feder und glatte Flächen (gibt es bei
    den Lagerkräften sonst nicht). Die Bestimmtheit rechnet hier `solveParts` (Kehrwert der Bedingung), nicht `kinematics.ts`: Diese
    rechnet mit exakten Brüchen und ganzzahligen Richtungen, schräge Lager mit 30° gingen dort nicht.
  - **Reihenfolge rechnet die Engine:** immer die nächste Gleichung mit nur einer Unbekannten, in dieser Rangfolge: am Teil die
    Momente um das Gelenk, am Ganzen die Momente um ein Lager (Festlager und Einspannung zuerst), die Kräftesummen am Ganzen, zuletzt
    die Gelenkkräfte. Je eine Momentengleichung am Teil und am Ganzen, danach Summen; so sieht der Weg aus wie im Skript. Gibt es am
    Anfang keine solche Gleichung, nimmt sie zwei Momentengleichungen mit denselben zwei Unbekannten (Gleichungssystem).
  - **Bekannte Werte gerundet eingesetzt** (wie man selbst weiterrechnet und wie in Stufe 4 sonst); darum können späte Werte bis etwa
    2 % neben dem genauen liegen. Im freien Modus zählen der gerundet weitergerechnete und der genaue Wert, Folgefehler werden aus allen
    schon gerechneten Größen erkannt (neue Art `sum` bei `MechFollow`).
  - **Gelenkkräfte am Teil, an dem sie gegengleich wirken:** So steht das Minus in den Summen, und der typische Fehler „gleich
    gerichtet“ hat einen festen Platz (geführt und frei). Welcher Teil die Gelenkkräfte in Achsrichtung bekommt, sagt weiter der Zufall.
  - **Genaue Zahlen in den Gleichungen:** Dreieckslasten nur 1,5 m lang mit 2 oder 4 kN/m, sonst rechteckig. Verworfen werden
    Aufgaben mit einer Kraft fast null (außer waagrechten Kräften, wenn waagrecht gar nichts wirkt; dann stehen sie ohne Schritt da) und
    mit einer schrägen Lagerkraft, deren Wirkungslinie genau durch ein anderes Lager oder das Gelenk geht (ihre Anteile höben sich dort
    auf, die Gleichung sähe nach einer Unbekannten mehr aus).
  - **Streckenlast über dem Gelenk** erst in Stufe 5 (Schritt 3c), wie beim Freischneiden.
  - **Nach der unabhängigen Prüfung** (Gleichgewicht, Gleichungen, Werte und falsche Antworten stimmten überall): Die Probe steht
    nicht wie geplant am ganzen Tragwerk, sondern am Teil, an dem noch keine Momentengleichung gerechnet ist. Am Ganzen sind schon
    drei Gleichungen gerechnet; jede weitere folgt aus ihnen und hätte einen Fehler in der Gleichung am Teil nie gefunden. Ein Test
    prüft jetzt, dass die Probe einen falschen ersten Wert (mit dem richtig weitergerechnet wurde) in jeder Aufgabe findet. Werte wie
    2,665 runden auf 2,67 (vorher 2,66 wegen des Rauschens der Kommazahlen). Folgefehler auch über Größen mit dem Wert null (etwa
    $F_{Ax} = 0$ in $-F_{Gx} + F_{Ax} = 0$). „Gleichung mit zwei Unbekannten“ heißt jetzt „mit mehreren“ (am Ganzen sind es auch
    drei), und der Text zu den Momenten um das Gelenk am Ganzen sagt nicht mehr, dort hätten alle Lagerkräfte einen Hebelarm (beim
    Gelenkträger geht $F_{Ax}$ durch $G$).
- 02.12.2026 (Nutzer): **Gliederung von M14 für Mathe freigegeben**, die Tabelle mit Gebieten und Themen in docs/PLAN-M14.md
  („Der Entwurf passt so für mich“; gemeint ist die Skizze vom 18.11.2026, einen anderen Entwurf gab es noch nicht). Der Plan mit
  kleinen Schritten und ein Entwurf der Seiten folgen in der nächsten Sitzung von Spur A und brauchen eine kurze zweite Freigabe.
- 02.12.2026: Plan für M14 Mathe mit Entwurf (Spur A, docs/PLAN-M14.md, wartet auf Freigabe). Von der Sitzung entschieden:
  - **Thema = Auswahl aus den vorhandenen Bausteinen**, kein neuer Stoff in M14. Die neun Tätigkeiten werden auf die Themen der
    Gliederung verteilt; Aufgaben, Rechenwege und Nummern bleiben. Vorher nachgerechnet: keine Aufgabe ohne Thema, alle 20 Themen mit
    Aufgaben haben alle fünf Stufen.
  - **Handwerkszeug:** Eine Aufgabe gehört zum Thema ihres spätesten Stoffs, früherer Stoff in ihr muss dort nicht angekreuzt sein; eine
    Aufgabe darf in zwei Themen stehen (Gleichungen mit Winkelfunktionen unter Gleichungen und unter den trigonometrischen Funktionen,
    Definitions- und Wertebereich unter Grundbegriffe und Umkehrfunktionen). Sonst hätte „Gleichungen“ in Stufe 5 kaum noch Aufgaben
    oder die Algebra-Themen Lücken in den Stufen.
  - **Vorlagen nur in Stufe 5** (Partialbrüche, Teleskopsummen, komplexe Zahlen) bleiben in Bruchrechnung bzw. Gleichungen, bis das Thema
    ihres Kapitels eigene Aufgaben in allen Stufen hat; Themen, die nur in Stufe 5 spielbar wären, gibt es nicht. Ins Thema ihres
    Kapitels wandern sie nur, wo es dort schon Aufgaben in allen Stufen gibt (Grenzwerte mit Bruchtermen, Differenzenquotient, Brüche
    mit Wurzeln, Brüche mit e und ln, Terme mit Winkel- und Hyperbelfunktionen).
  - **Bruchterme mit Summen, Zerlegen und dritte Potenzen bleiben in Bruchrechnung** (es sind Bruchterme zum Kürzen); „Termumformungen“
    kommt mit eigenen Aufgaben nach M14 und übernimmt dann die Partialbrüche.
  - **Ids:** Ein Thema behält die Id seiner bisherigen Tätigkeit, wenn es deren Hauptteil übernimmt (Fortschritt, Stufe und Auswahl
    bleiben); das neue Gebiet „Grundlagen“ bekommt eine neue Id, weil `grundlagen` seit M13 Schritt 5c-1 die Algebra ist.
  - **Kommende Themen und Gebiete blass an ihrem Platz** (wie Physik), nicht in einer Zeile „Demnächst“: So steht alles in der Reihenfolge
    von Skript und Lehrbuch, und man sieht, was noch fehlt. Beim Mischen stehen nur Themen mit Aufgaben.
  - **Klausuraufgaben über zwei Themen** (2 und 7) üben beide Themen gemischt, wie „Themen üben“ in Werkstoffkunde.
  - **Entwurf als Canvas** (fünf Handy-Seiten zum Anklicken) statt einzelner Seite; die Zahlen darin sind Beispiele.
- 02.12.2026 (Nutzer): **Plan und Entwurf von M14 für Mathe freigegeben** („Freigabe“). Spur A baut als Nächstes M14-1 „Seiten nach
  Gebieten“, in einer neuen Sitzung.
- 02.12.2026: M10 Schritt 3d-2 (Kreisbewegung, Spur B, lokal ohne GitHub, Sitzung entschieden).
  Entscheidungen:
  - **Ohne Winkelgeschwindigkeit:** Wie im Plan zuerst Bahngeschwindigkeit und Radius; Umlaufzeit und Drehzahl gehen über den Umfang
    ($v = \frac{2\pi\,r}{T} = 2\pi\,r\,n$), so braucht auch die Drehscheibe auf Klausurniveau kein $\omega$. $\omega$ kommt mit Schritt 7.
  - **Zeichen:** Zentripetalkraft $F_\mathrm{zp}$ (wie $a_\mathrm{zp}$ im Buch), Zentrifugalkraft $F_\mathrm{Z}$ (wie in der Vorlesung),
    Zentripetalbeschleunigung $a_r$ (wie in `formulas.ts`). Im Bild heißt der Pfeil zur Mitte nach dem, was wirklich zieht oder drückt
    ($F_\mathrm{S}$, $F_\mathrm{RH}$, $F$): Die Zentripetalkraft ist keine zusätzliche Kraft (eigene Wissensfrage und eigener Denkfehler).
  - **Bild von oben** (`ForceFigure.circle`, `phys/circular.ts`): Nur so lässt sich die Kreisbahn abspielen. Gewichts- und Normalkraft stehen
    senkrecht zum Bild; die Bildunterschrift sagt das. Sicht „Von außen“ (nur die Kraft zur Mitte und $a_r$) und „Mitbewegt“ (dazu die
    Zentrifugalkraft gestrichelt, kein $v$, Summe $0$), wie die Sichten im Aufzug. Die Längen messen sich an einer festen Bezugskraft je Bild, damit
    der Regler zeigt, wie die Kraft mit $v^2$ wächst.
  - **Über der Grenze tangential:** Reißt die Schnur oder reicht die Haftreibung nicht, läuft der Körper im Bild geradeaus in Richtung von
    $v$ weiter (wie im Schulbuch: „tangential aus der Kurve“); die Gleitreibung danach zeichnet das Bild nicht, die Wissensfrage zum Glatteis
    sagt „ungefähr tangential, auf einer viel flacheren Bahn“. So wird der häufige Denkfehler „fliegt nach außen“ sichtbar widerlegt. Im
    stehenden Bild zeigt die Kurve über der Grenze $F_\mathrm{RH,max}$ (zu kurz), die Schnur fehlt.
  - **Glaubhafte Zahlen aus glaubhaften Geschwindigkeiten:** Umlaufzeiten und Drehzahlen entstehen aus einer typischen Geschwindigkeit der
    Situation, auf zwei gültige Ziffern gerundet; Reißkräfte liegen 20 bis 45 % über der Kraft bei einer typischen Geschwindigkeit. Querbeschleunigung
    eines Fahrgasts höchstens etwa $0{,}7\,g$; größte Geschwindigkeiten 10 bis 160 km/h, kleinste Radien 8 bis 500 m, nötige Haftreibungszahlen
    0,12 bis 1; der größte Abstand auf einer Drehscheibe liegt auf der Scheibe.
  - **Eigene Fehler statt geliehener**, wo der Text der Kräfte $F = m\,a$ nennt (Kehrwert, Masse nicht gekürzt); geliehen wurden Fehler mit allgemeinem
    Text (Masse nicht in kg, Grenzfall, km/h, Wurzel vergessen, Faktorfragen, Gleit- statt Haftreibung, Reibungszahl vergessen). Jede falsche Antwort
    der Wissensfragen hat einen Denkfehler; zwei neue dafür („auf einer Drehscheibe ist alles gleich schnell“, „die Kurve allein bestimmt die Kraft“).
  - Damit ist Schritt 3 („Kräfte“) fertig; als Nächstes Schritt 4 (Diagramme).
  - **Nach der unabhängigen Prüfung** (1 800 Aufgaben nachgerechnet, alle Ergebnisse, Zwischenschritte, Fehlerwerte, Grenzfälle und Fragen
    richtig, keine falsche Antwort näher als 2 % an der Lösung): In den Richtungs- und Ansatzschritten nannte der allgemeine Fehlertext die
    Antwort („zur Mitte“, „nach außen“): dort jetzt eigene Rückfragen. Beim Rutschen beginnt die Bewegung tangential, die Gleitreibung krümmt
    die Bahn aber noch schwach: Das Abspielen zeigt dann einen flacheren Bogen (Radius im Verhältnis $m\,\frac{v^2}{r}$ zu
    $\mu_\mathrm{G}\,m\,g$), geradeaus nur nach dem Reißen der Schnur; Texte entsprechend. Die Wäschetrommel (waagerechte Achse, die
    Gewichtskraft läge in der Kreisebene) ist durch die Salatschleuder ersetzt; der Zug im Gleisbogen fährt keine ganze Runde und kommt darum
    nicht mit Umlaufzeit vor. Plattenspieler und Mikrowelle werden nicht „immer schneller“: jetzt eine Drehscheibe mit einstellbarer Drehzahl im
    Praktikum und eine Töpferscheibe. Satz „Sitz und Tür halten der Zentrifugalkraft das Gleichgewicht“ berichtigt, eine Rückfrage der
    Wissensfragen genauer.
- 02.12.2026 (M5 Schritt 4b-2, Spur D, lokal ohne GitHub, Sitzung entschieden): Werkstoffe vergleichen.
  - **Ein Unterthema „Werkstoffe vergleichen“** für alles aus 4b-2 (zwei Kurven, Werkstoffklassen, Bruchbilder, wahre Spannung, gleiche
    Last), wie der Plan die Unterthemen nennt. Gleiche Last und wahre Spannung nur auf Klausurniveau, wie im Plan unter „Themen im
    Einzelnen“; Gewicht 0,6, damit gezieltes Üben ihre Fehler sicher findet.
  - **Zwei Kurven: gefragt wird nur, was eindeutig ist** (R_m mindestens 10 % höher und dazu die höhere Streckgrenze, weil beide
    Festigkeitswerte sind; Bruchdehnung und Fläche mindestens 20 % größer; „besser umformbar“ nur, wenn Bruchdehnung und
    Streckgrenzenverhältnis dasselbe sagen). Antworten sind „Werkstoff A …“, „Werkstoff B …“, „Beide sind gleich …“; jede falsche trägt den
    Fehler des Merkmals, mit dem man auf sie käme (z. B. „Festigkeit an der Länge der Kurve abgelesen“). Zwei Stähle verschiedener
    Festigkeit sind gleich steif: dort ist „Beide sind gleich steif“ richtig. Die Steifigkeit fragt das Bild im „Anfang“ (die Gerade steht
    maßstäblich fast senkrecht); ein Umschalter wechselt zu den ganzen Kurven und zurück, „Fläche zeigen“ tönt die Fläche unter den Kurven.
  - **Zähigkeit als Fläche** (Folie: „zäher, mehr Fläche“): Die Erklärung nennt die Fläche als Arbeit je Volumen in J/cm³ (1 N/mm² mal
    Dehnung als Zahl), gerechnet aus der Kurve der Engine.
  - **Drei Werkstoffklassen schematisch** (ohne Zahlen, nicht maßstäblich, vier eigene Fassungen der Formen): Keramik steil und gerade bis
    zum Bruch, Metall mit Fließen, Verfestigung und Einschnürung, Thermoplast flach, niedrig (höchste Spannung unter einem Fünftel der des
    Metalls) und sehr weit. Keramik gegen Metall wird nie nach der Zugfestigkeit gefragt (Regeln §5); die Formen lassen beide Fälle zu.
  - **Wahre Spannung als Modell der App**: bis zum Maximum gleiches Volumen (σ_w = σ · (1 + ε)), in der Einschnürung steigt sie glatt bis
    σ_B/(1 − Z). Z wird je Werkstoffgruppe so gewählt, dass σ_w beim Bruch mindestens 8 % über dem Wert am Maximum liegt; die x-Achse bleibt
    die Dehnung der Messlänge. Die Rechnungen nutzen nur σ_w = F/S mit gemessenem Durchmesser bzw. S_u = S₀ · (1 − Z); das Bild im Ergebnis
    zeigt dieselbe Stelle (Test: bis auf das Runden gleich). „Um wie viel Prozent höher“ bezieht sich auf die Nennspannung.
  - **Gleiche Last**: E-Moduln nur aus der Kennwerttabelle (Stahl, Aluminium, Titan); im zweiten Teil ändert sich der Durchmesser mit der
    Wurzel des Faktors. Die Spannung bleibt in jedem Stab höchstens 150 N/mm², damit „elastisch“ für alle drei Gruppen stimmt.
  - **Bruchbilder** nur als eigenes Bild (Probe von der Seite und Bruchfläche von oben, Querschnitt vorher gestrichelt) in Wissensfragen und
    auf der Lernkarte; keine eigene Rechenart, weil es nur zwei Bruchformen gibt.
  - **Ältere Browser-Tests mit neuen Nummern** (vier Rechenarten kamen dazu): gleiche Aufgabe oder gleiche Form mit denselben geprüften
    Eigenschaften gesucht; bei Beschriften-Aufgaben genügt der gleiche Text nicht (die Antworten sind leer), dort zählt die Form.
  - **Unabhängige Prüfung** (16 Befunde, alle eingearbeitet; das Modell der wahren Spannung über 1200 Kennwerte, alle Rechnungen und die
    Zuordnung der falschen Antworten stimmten): Bei elf falschen Antworten verriet der allgemeine Text des Denkfehlers die Lösung der
    Frage (jetzt eigene, neutrale Texte als Prüffrage). „Damit er sich nur um Δl_A verlängert“ führte in die falsche Richtung, wenn B
    ohnehin weniger nachgibt (jetzt „genauso weit wie der erste Stab“). Frage 235 hatte eine falsche Antwort, die für sich wahr war (jetzt
    „die Kraft steigt nach dem Maximum weiter“), Frage 332 sagt jetzt, dass beide Stäbe elastisch bleiben, Frage 337 „fast gleich steif“.
    In Frage 334 begannen alle falschen Antworten mit „Immer“ (Form gemischt). Die Liste der Kennwerte zeigt jetzt auch R_eL (sonst war
    „R_eL im Verhältnis“ nicht nachvollziehbar). Bei anderer Länge kehren „Verhältnis umgedreht“ und „Werkstoff vergessen“ nur den Werkstoff
    um, nicht die Länge. Der Vorlesetext der zwei Kurven nennt die Gruppen nur noch im Ergebnis (unter „steifer?“ verrieten sie die
    Antwort). Neue Tests: Abwechslung je Rechenart, Fehler der Klassen je Paar, Vorlesetext ohne Gruppen.
- 04.12.2026: M14 Schritt 1 „Seiten nach Gebieten“ (Spur A, lokal ohne GitHub, Sitzung entschieden):
  - **Alle Themen der Gliederung stehen schon da.** Themen, die erst ein späterer Schritt aus den Tätigkeiten herauslöst (Potenzen und
    Wurzeln, Logarithmen, Grundbegriffe, Regel von L’Hospital, Determinanten usw.), stehen blass mit „kommt noch“ an ihrem Platz und sagen,
    wo es ihre Aufgaben bis dahin gibt („Bis dahin in Terme umformen“). So zeigt jede Seite schon die ganze Gliederung des Lehrbuchs, und
    die nächsten Schritte machen nur Themen spielbar. Die neun Tätigkeiten behalten bis zu ihrer Teilung Namen, Seite und Id.
  - **Klausuraufgaben gehören zum Gebiet** (`examTasks`), nicht zur Tätigkeit: Aufgabe 1 steht schon unter „Funktionen“ (Polynome und
    gebrochen-rationale Funktionen), obwohl ihre Bausteine bis M14-3 in „Funktion untersuchen“ unter der Differentialrechnung liegen.
    Aufgabe 7 (erst kürzen, dann L’Hospital) steht unter „Grenzwerte und Stetigkeit“ und unter „Differentialrechnung“, wie in der
    Tabelle des Plans; der Entwurf zeigte sie nur bei der Differentialrechnung.
  - **Themen in der Kachel eines Gebiets mit „·“ getrennt** statt mit Komma, weil „Summen- und Produktzeichen, Fakultät“ und
    „Trigonometrische, Arkus- und Hyperbelfunktionen“ selbst Kommas enthalten.
  - **Kacheln der Themen mit Bild** wie in Chemie (im Entwurf ohne), dazu die Zahl der Bausteine („5 Stufen · 18 Bausteine“); „Unterthemen“
    heißen sie erst, wenn die Themen geteilt sind (M14-2 ff.).
  - **Ids:** neue Gebiete `mathe-grundlagen` und `grenzwerte-stetigkeit`; die kommenden Themen haben kurze deutsche Ids (Liste in
    `.claude/rules/gliederung.md`), noch ohne Fortschritt, sie dürfen sich beim Bauen ändern. Kommende Gebiete (Grundlagen,
    Integralrechnung) haben keine eigene Seite.
  - **Neues Bild „Mengen“** (zwei Kreise, Schnitt dunkler) für das Gebiet Grundlagen; die Algebra behält die Bausteine.
  - **Kachel auf der Startseite** nennt jetzt die Gebiete statt der Tätigkeiten. „Themen mischen“ steht bis M14-6 unter „Demnächst“.
- 04.12.2026 (M5 Schritt 4c, Spur D, lokal ohne GitHub, Sitzung entschieden): Klausuraufgabe 3 „Zugversuch“.
  - **Vier Teile, 4 + 2 + 2 + 2 Punkte**, wie der Plan sie nennt: a) Festigkeit aus Messwerten (Querschnitt, Streckgrenze bzw. Dehngrenze,
    Zugfestigkeit, Streckgrenzenverhältnis), b) Bruchdehnung und Brucheinschnürung, c) Kurve deuten, d) Schraubenklasse. Alle Fragen
    kommen aus den Schritten des Themas „Zugversuch“ (gleiche Antworten, Fehler und Lösungswege wie beim Üben).
  - **Die Kurve in c) gehört zu einer zweiten Probe** (oft eine andere Werkstoffgruppe), sonst ließen sich die Ergebnisse aus a) an der
    Kurve ablesen. Etwa die Hälfte mit ausgeprägter Streckgrenze; ohne sie wird die Dehngrenze ohne eingezeichnete Parallele gesucht
    (die Stelle bei 0,2 % Gesamtdehnung ist die Falle). Die zweite Frage fragt nach einer Bedeutung, nie nach derselben Stelle.
  - **Folgefehler:** Wer den Querschnitt falsch hat, bekommt Streckgrenze und Zugfestigkeit mit dem eigenen Querschnitt als richtig;
    das Verhältnis zählt mit den eigenen Spannungen, die größte Kraft der Schraube mit der eigenen Streckgrenze. Liegt das eigene Ergebnis
    weniger als 3 % neben dem richtigen (Rundung), gilt das richtige. Jede solche Frage hat mindestens vier Antworten.
  - **Schraube ohne „schwächste ausreichende Klasse wählen“:** Mit einem Folgefehler wären dort oft mehrere Klassen richtig. Stattdessen
    zur Hälfte Streckgrenze und größte Kraft, zur Hälfte die Klasse rückwärts aus $R_m$ und $R_e$.
  - **Antworten erst nach „Auf Papier gelöst“** wie bei Aufgabe 9, Ergebnisbild nach der Abgabe: die Kurve mit Namen (ohne ausgeprägte
    Streckgrenze mit Parallele).
  - **Brucheinschnürung ohne Folgefehler aus dem Querschnitt:** Z rechnet mit $S_0$ und $S_u$ nach derselben Formel; wer die Kreisfläche
    zweimal falsch rechnet, macht in b) einen eigenen Fehler (beim häufigen „/4 vergessen“ kommt ohnehin das richtige Z heraus).
  - **Unabhängige Prüfung** (Folgefehler an 29 129 Aufbauten der Nummern 1 bis 300, 3000 Nummern gebaut, Formeln, Stellen der Kurve,
    nichts verraten): kein Fehler in der Aufgabe. Gefunden ein älterer im Lösungsweg der Schraubenkraft: „= 1 · 10⁵ N“ statt des genauen
    Produkts hinter „=“ (jetzt genau, z. B. 100480 N, mit Test).
- 04.12.2026: M14 Schritt 2 „Themen als Auswahl von Bausteinen; lineare Algebra geteilt“ (Spur A, lokal ohne GitHub, Sitzung entschieden):
  - **Eine Quelle je Thema** (`Course.source`: Tätigkeit und Bausteine). Mehrere Quellen braucht erst M14-5b (Trigonometrische Funktionen
    mit Graphen, Termen und Gleichungen); bis dahin bleibt der Typ so einfach. `fromSource` in `catalog.ts` rechnet Kästchen und Mengen je
    Stufe aus der Tätigkeit; die Engine des Themas ist die der Tätigkeit und zieht nur eigene Bausteine (`sourceEngine` in
    `courseEngines.ts`), auch ohne Auswahl und wenn fremde angekreuzt sind.
  - **Ids:** Matrizen behält `matrizen` (Fortschritt, Stufe und Auswahl bleiben dort), neu `determinanten` und `gleichungssysteme` (die Ids
    aus M14-1). Gelöste Aufgaben von früher zählen weiter bei Matrizen: Ein gespeicherter Versuch kennt seinen Baustein nicht.
  - **Stufe übernehmen** beim Lesen statt beim Speichern (`savedLevel`): Ein neues Thema zeigt die Stufe der Tätigkeit, bis man selbst eine
    wählt; nichts auf dem Gerät muss umgezogen werden.
  - **Alte Adressen:** Eine Nummer mit Baustein, der jetzt in einem anderen Thema derselben Tätigkeit steht, öffnet dieselbe Aufgabe in
    diesem Thema (`courseForBlock` in `routes.ts`); X und „Nächste Aufgabe“ führen dorthin.
  - **Lernkarten und typische Fehler** bleiben bis M14-7 gemeinsam: ein Ordner „Matrizen und Gleichungssysteme“ (Farbe Rosé, weil alle drei
    Themen Rosé sind) und eine Liste der Fehler, weil die Rechenwege die Fehler der anderen Bausteine mitbenutzen (Determinanten bei
    Cramer und der Inversen, Gauß im Gauß-Jordan-Verfahren).
  - **Stufen** beschreibt jedes Thema selbst (aus den Arten je Stufe der Engine); neue Aufgaben braucht es nicht, jeder Baustein erfüllt die
    Kennzahlen der Abwechslung schon allein (Tests je Baustein in `engine/linalg/`).
  - **Klausur-Überblick:** „Bausteine üben“ führt bei Aufgabe 8 und 12 zu Matrizen, bei 10 zu Linearen Gleichungssystemen (ohne Einsetzen,
    wie bisher), bei 13 zu Determinanten; die Bausteine stehen weiter ausdrücklich da, damit der Knopf die Auswahl wie bisher setzt.
- 04.12.2026: M10 Schritt 4a-1 (Diagramme: Steigung und Fläche, Spur B, lokal ohne GitHub, Sitzung entschieden).
  - **Schritt 4a geteilt** in 4a-1 „Steigung und Fläche“ (Streckenzüge aus Geraden) und 4a-2 „Sekante und Tangente“ (gekrümmte Kurven).
    Jeder Teil bringt ein eigenes Bild und passt in eine Sitzung, wie bei 3d. Die Tätigkeit „Diagramme“ hat dafür einen Baustein
    „Steigung und Fläche“; 4a-2 und 4b kommen als weitere Bausteine dazu.
  - **Streckenzüge auf dem Gitter:** Alle Ecken liegen auf Gitterlinien, alle Angaben liest man genau ab (der Text nennt nur, was man nicht
    ablesen kann, etwa den Ort am Anfang). So sind Steigungen und Flächen genau, und der Rechenweg kann ablesen, einsetzen, ausrechnen. Gerechnete
    Werte mit drei gültigen Ziffern; falsche Werte mindestens 6 % neben der Lösung, höchstens das Hundertfache bzw. ein Hundertstel (sonst
    wären sie offensichtlich falsch).
  - **Einheiten der Achsen:** In der Vertiefung tragen die Achsen km und min bzw. km/h und s; gefragt ist km/h bzw. m/s². Der Fehler „mit
    den Einheiten der Achsen gerechnet“ (`phys-dia-einheit-achse`) bekommt dort eigene Werte.
  - **Fläche mit Vorzeichen:** Fläche unter der Zeitachse zählt negativ (Verschiebung), der Weg ist die Summe der Beträge, die mittlere
    Geschwindigkeit ist Verschiebung durch Zeit (nicht das Mittel der abgelesenen Werte, eigener Fehler). Über der Achse blau (`--vec-a`),
    darunter violett (`--vec-r`), nicht rot: Rot heißt in der App „falsch“.
  - **Nichts verraten:** In den Schritten steht nur das Diagramm (ohne Steigungsdreieck und Fläche). Auf Klausurniveau („er fährt so
    weiter“, „wann ist die Strecke geschafft“) liegt die Lösung außerhalb des gezeigten Ausschnitts; erst das Bild beim Ergebnis verlängert
    das Diagramm bis dahin.
  - **Bild „Diagramm zum Verschieben“** (`phys/diagram.ts`, `ui/phys/DiagramFigure.tsx`) beim Ergebnis, frei nach „Richtig!“ und im Lösungsweg,
    auf Lernkarten: Regler „Zeit verschieben“ für Steigung und Fläche. „Fläche füllen“ (2,5 s) läuft nur auf Knopfdruck und springt bei
    „Bewegung reduzieren“ gleich ans Ende. Der Regler startet beim Ergebnis der Aufgabe.
  - **Nach der unabhängigen Prüfung** (etwa 9 000 Aufgaben nachgerechnet; Steigungen, Flächen, Umrechnungen, mittlere Geschwindigkeit,
    Umkehr, „weiter“ und alle Wissensfragen richtig): Geht die verlängerte Gerade durch den Ursprung, war der Ansatz $x = v\,t$ dieselbe
    Gleichung wie der richtige und das Dreieck „Werte am Ende“ gab dieselbe Steigung. Jetzt fallen falsche Auswahlen weg, die mit den Werten
    der Aufgabe dasselbe ergeben (Steigungsdreieck, Teilflächen, Ansatz). Der Text zu „Steigung statt Fläche“ passt jetzt auch zum
    $a$-$t$-Diagramm und lenkt nicht mehr zum vergessenen ½; ein Name eines Fehlers ist jetzt mit KaTeX gesetzt. Neue Tests: Die Zahlen der
    Zwischenschritte werden nachgerechnet, und keine falsche Auswahl darf mit den wahren Werten dasselbe ergeben wie die richtige.
- 04.12.2026: M11 Schritt 3c-1 (Spur C, lokal ohne GitHub), Sitzung entschieden:
  - **Schritt 3c dreigeteilt:** 3c-1 zwei Teile mit Gelenk in Stufe 5 mit Buchstaben (alle Gestalten aus 3b, auch der
    Dreigelenkbogen, dazu die Streckenlast über dem Gelenk), 3c-2 drei Teile mit schrägem Loslager und Stehleiter mit Seil, 3c-3
    Ausnahmewinkel. Jeder Teil lässt sich so für sich ausprobieren.
  - **Eigene Gestalten im Raster** (`gelenkLetters.ts`) statt der Zahlen-Gestalten aus 3b: Mit Buchstaben müssen alle Längen ganze
    Vielfache von $a$ und alle schrägen Richtungen Steigungsdreiecke 3 : 4 sein, sonst stünden Wurzeln in den Gleichungen. Für die
    Schritte, die nicht von den Buchstaben abhängen (Abzählen, Bild der getrennten Teile, Reihenfolge der Gleichungen, erste Gleichung),
    wird dasselbe Tragwerk mit $F = q_0 = M_0 = 1$ und $a = 1$ in die Zahlen-Szene aus 3b übersetzt; die genaue Lösung mit Termen muss
    zur Zahlen-Lösung passen, sonst wird die Aufgabe verworfen.
  - **Schon berechnete Größen stehen in späteren Momentengleichungen beim Namen** (z. B. $3a\,F_{Ay}$), eingesetzt wird erst beim
    Auflösen („Setze $F_{Ay} = \tfrac{3}{2}F$ ein.“). Mit dem Term in Klammern wurden die Gleichungen am Handy zu lang und schwer zu
    lesen. In den Kräftesummen steht der Term (dort ist er kurz).
  - **Eine Kraft darf null sein, wenn man es sieht:** Sie ist die einzige waagrechte Kraft am Ganzen oder an einem Teil, und dort wirkt
    keine Last waagrecht (etwa die waagrechte Gelenkkraft eines eingehängten Teils). Vorher wurden solche Aufgaben verworfen, und
    eingespannte Stiele und eingehängte Teile kamen kaum dran.
  - **Streckenlast über dem Gelenk** als eigener Schritt statt „Streckenlast ersetzen“: je Teil ein Stück mit eigener Ersatzkraft. Ihr
    Fehler `tm-frei-strecke-gelenk` (aus dem Freischneiden) steht jetzt auch im Katalog der Lagerkräfte.
  - **Nach der unabhängigen Prüfung** (Gleichgewicht, Gleichungen, Werte, Gelenkkräfte, Probe und alle Folgefehler mit Länge
    stimmten, auch in eigener Nachrechnung von 300 Aufgaben): Im Schritt „Streckenlast über dem Gelenk“ hieß die falsche Antwort
    „jeder Teil bekommt die Hälfte“ wie „ganze Ersatzkraft an einem Teil“; der Text passte nicht. Sie ist jetzt „Stücke richtig,
    Ersatzkräfte am Rand der Last“ mit dem Text zum Angriffspunkt. „Ganz am linken Teil“ nennt jetzt den Teil, über dem die Mitte
    der Last liegt (vorher Zufall). Neuer Test: die Folgefehler unabhängig aus dem Gleichgewicht des Körpers der Gleichung. Schräge
    Einzelkräfte kommen noch selten (etwa 1 von 200 Aufgaben), das wird in 3c-2 nachgeholt.
- 05.12.2026: M14 Schritt 3 „Grenzwerte und Kurven“ (Spur A, lokal ohne GitHub, Sitzung entschieden):
  - **Ids:** „Grenzwerte von Funktionen“ behält `grenzwerte`, „Kurvendiskussion“ behält `untersuchen` (Fortschritt, Stufe und Auswahl
    bleiben dort, auch gelöste L’Hospital-, Tangenten- und Bruch-Aufgaben von früher); neu `einseitig`, `hospital`,
    `rationale-funktionen` und `tangenten` (die Ids aus M14-1). Neue Themen zeigen die Stufe der Tätigkeit, bis man selbst eine wählt.
  - **Gemeinsame Bausteine:** „Funktion untersuchen“ hat eine Gruppe Funktionen und eine Gruppe Fragen, die Fragen (Lücken, Nullstellen,
    Asymptoten, Skizze) gehören zu Polynome und gebrochen-rationale Funktionen und zur Kurvendiskussion, „Mit e-Funktion“ zu Tangenten und
    Kurvendiskussion. Welches Thema eine Aufgabe übt, sagt die Vorsilbe ihrer Nummer (`source.numbers`: `diskussion` bei der
    Kurvendiskussion, `tangenten` bei den Tangenten, sonst die Fragen); alte Adressen leitet die Vorsilbe zum richtigen Thema.
  - **Beschreibungen der Bausteine je Thema** (`notes`): Dieselbe Frage heißt bei gebrochen-rationalen Funktionen anders als bei e und ln
    (z. B. Definitionsbereich aus dem ungekürzten Bruch bzw. ln nur für positive Zahlen).
  - **Kommt noch:** Was die Gliederung nennt, aber noch nicht gebaut ist (Horner-Schema, Linearisierung), steht als eine Zeile unter der
    Auswahl („Kommt noch: …“), nicht als blasses Kästchen, damit „Alle“ und die Zahl der Bausteine stimmen.
  - **Typische Fehler:** Die drei Grenzwert-Themen teilen sich die Liste „lim-“, nur L’Hospital hat dazu die Fehler beim Ableiten; die drei
    Kurven-Themen teilen sich die Liste „unt-“ (genauer mit M14-7).
  - **Klausuraufgabe 7 übt zwei Themen gemischt** wie in Werkstoffkunde: „Bausteine üben“ öffnet „Themen mischen“ mit Grenzwerte von
    Funktionen (Einsetzen und Kürzen) und L’Hospital (mit den besonderen Formen) auf Stufe 4 „Klausur“, alles andere abgewählt. Mathe hat
    dafür schon die Mischung, aber noch keine Kachel (`mixHidden`, Kachel mit M14-6). Der Knopf heißt in Mathe „Bausteine üben“, in
    Werkstoffkunde weiter „Themen üben“; die Mischseite sagt in Mathe „Aufgaben“ und „Bausteine“.
  - **Engine eines Themas mit Bausteinen aus zwei Gruppen:** Ist mit der Auswahl keine Aufgabe des Themas möglich (z. B. bei Tangenten nur
    Fragen angekreuzt, die es dort nicht gibt), zieht die Engine aus allen Bausteinen des Themas, nie aus fremden.
  - **Unabhängige Prüfung** (je Thema und Stufe 60 bis 400 Aufgaben, 15 520 Ziehungen mit allen Auswahlen, auch mit fremden Bausteinen):
    keine fremden Aufgaben in einem Thema, die Beschreibungen der Bausteine passen. Fünf Stufentexte korrigiert: L’Hospital Stufe 2 ohne π
    als Stelle; Tangenten Stufe 1 mit einfachem Bruch und Polynom mal e hoch kx, Beispiel x durch (x² + 1) erst in Stufe 3, „parallel zu
    einer Geraden“ erst in Stufe 4 (in Stufe 3 parallele Tangenten an zwei Kurven); Kurvendiskussion Stufe 1 „Definitionsbereich nur mit
    den Nullstellen“, Stufe 5 „meist mehrere Fragen“ statt „ganze Untersuchungen mit allen Fragen“.
- 05.12.2026: M11 Schritt 3c-2a (Spur C, lokal ohne GitHub), Sitzung entschieden:
  - **3c-1 nachgeholt:** Der Branch der vorigen Sitzung war fertig, aber nicht im zentralen Repo. Er wurde mit dem neuen Stand
    zusammengeführt, voll geprüft und zuerst veröffentlicht.
  - **3c-2 aufgeteilt** in 3c-2a (Stehleiter mit Seil, schräge Kräfte häufiger) und 3c-2b (drei Teile mit schrägem Loslager). Drei
    Teile brauchen eine Verallgemeinerung von „linker und rechter Teil“ in allen Schritten (Wahl der Gleichungen, Gelenkkräfte je
    Gelenk); die Stehleiter passt in das Modell mit zwei Teilen, das Seil ist eine Unbekannte mehr im Inneren.
  - **Stehleiter als Anteil des Bausteins:** etwa jede vierte Nummer der Stufe 5 (`LEITER_SHARE` 0,25, eigener Zufall
    `tm-lager5-leiter:<Nummer>`), kein eigener Baustein: Sie gehört zu „Mehrteilig mit Gelenk“. Die übrigen Nummern bleiben dieselben
    Aufgaben; der Browser-Test frei mit zwei Teilen nutzt jetzt Nummer 260 (212 ist eine Stehleiter).
  - **Gestalt:** Füße auf glattem Boden (nur senkrechte Kräfte $F_A$, $F_B$), Gelenk $G$ oben, Seil waagrecht, Lasten senkrecht an
    ganzen Vielfachen von $a$, mindestens $a$ vom Seil entfernt; vier Größen der Leiter, die schmalste seltener (sie hat nur zwei
    Stellen für Lasten, ihre Formen wiederholten sich sonst zu oft). Waagrechte Lasten gibt es nicht: Auf glattem Boden würde die
    Leiter wegrutschen, und $\sum F_x = 0$ an der ganzen Leiter ist nur so von selbst erfüllt (steht als Zeile unter „Bisher“).
  - **Rechenweg:** an der ganzen Leiter Momente um einen Fuß (gibt den anderen), dann $\sum F_y = 0$; am Schenkel, an dem die
    Gelenkkräfte gegengleich wirken, Momente um $G$ (gibt $S$), dann seine Kräftesummen für die Gelenkkräfte; Probe am anderen
    Schenkel. Die Schritte kommen aus 3c-1 (`momentSteps`, `sumStep`, `hingeStep`, `probeStep`), ihre Texte sagen „Schenkel“ und
    „Leiter“ statt „Teil“ und „Tragwerk“, und das Seil ist wie das Gelenk innen. Die Freischneide-Bilder kommen aus Schritt 2c-2b.
  - **Fehler im Katalog der Lagerkräfte** dazu: `tm-frei-innen`, `tm-frei-ecke`, `tm-frei-eigene` (`LEITER5_CUT_RULES`), weil die
    Bilder der ganzen Leiter und der Schenkel sie zeigen.
  - **Schräge Einzelkräfte bei zwei Teilen** jetzt auf jedem waagrechten Stab ab $2a$ Länge (vorher nur im Rahmen): etwa jede
    sechste Aufgabe statt 2 von 300. Ein Test sichert mindestens 10 %. Bei der Durchsicht am Handy liefen zwei schräge Kräfte
    aufeinander zu, ihre Steigungsdreiecke überdeckten sich: Seitdem zeigt die zweite dann in dieselbe Richtung wie die erste, und
    jede spätere Last hält 2a Abstand von einer schrägen Kraft (Streckenlasten auf demselben Stab 1,5a).
  - **Nach der unabhängigen Prüfung** (Gleichgewicht von 400 Stehleitern um sieben Punkte, zwei Aufgaben ganz von Hand, freier
    Modus mit 2880 Eingaben, Aufgaben mit zwei Teilen nach dem Umbau unverändert: alles stimmte): Drei allgemeine Fehlertexte passten
    an der Leiter nicht. „Momente um $G$ an der ganzen Leiter“ sagte, am Schenkel blieben nur die Lagerkräfte (dort steht aber auch
    $S$); jetzt ein eigener Text. „Kraft vergessen“ nennt am Schenkel Seil und Gelenk, an der ganzen Leiter die Kräfte an den Füßen;
    „Kraft des anderen Teils“ sagt „über das Gelenk und das Seil“. Ein Test sichert die drei Texte.
- 05.12.2026: M5 Schritt 5a-1 „Eigenschaften und Kennwerte“ (Spur D, lokal ohne GitHub, Sitzung entschieden):
  - **Schritt 5 geteilt** wie Schritt 4: 5a-1 Kennwerttabelle, Thema mit Wissensfragen, Bild „Kennwert-Balken“, Lernkarten; 5a-2 Rechnungen
    mit ihren Bildern (Stab, Leiter, Wand); 5b Bilder mit Bewegung (Freileitung, Becken); 5c Klausuraufgaben 1 und 2. Grund: Das Thema ist
    so groß wie der Zugversuch, und jeder Teil soll sicher in eine Sitzung passen.
  - **Weitere Werkstoffe in der Tabelle** (Kunststoffe, Keramik, Glas, Holz, Edelstahl, Invar) nur mit typischem Wert und Spanne, im Bild
    mit „etwa“. Fragen zum Ordnen nehmen nur Werkstoffe, deren Spannen sich nicht überschneiden (Test).
  - **Leitfähigkeit im Bild linear als $\kappa$** statt $\rho_\text{el}$ logarithmisch wie im Plan: Für die Reihenfolgen der Metalle reicht
    das und liest sich leichter; Isolatoren stehen ohne Balken mit „Isolator“ da (viele Zehnerpotenzen darunter).
  - **Keine Aussage „Keramik am kleinsten“** bei Ausdehnung und Wärmeleitung ohne „meist“, und Titan nie gegen Keramik (die Werte liegen zu
    nah beieinander und hängen von der Sorte ab).
  - **Ohne Skript gebaut:** Das PDF ließ sich in der Sitzung nicht öffnen; alle Inhalte kommen aus WERKSTOFFKUNDE.md (Kapitel 2, Teil 1) und
    der Kennwerttabelle. Unklares steht nicht in den Fragen.
- 07.12.2026: M11 Schritt 3c-2b (Spur C, lokal ohne GitHub), Sitzung entschieden:
  - **Drei Teile als Anteil des Bausteins:** 30 % der Nummern der Stufe 5 ohne Stehleiter (`DREI_SHARE`, eigener Zufall
    `tm-lager5-drei:<Nummer>`), zusammen gut jede fünfte Nummer von „Mehrteilig mit Gelenk“. Die übrigen Nummern bleiben dieselben
    Aufgaben; der Test mit zwei Teilen nimmt die seltenen Gleichungssysteme jetzt aus 400 statt 200 Nummern (etwa 6 %, in den
    ersten 200 zufällig nur 3,5 %).
  - **Eingehängter Teil zuerst, H immer an ihm:** Ein äußerer Teil hängt im Gelenk $H$ am mittleren Teil und liegt sonst nur auf
    dem schrägen Loslager: drei Unbekannte für drei Gleichungen. Wie im Lehrbuch rechnet man ihn zuerst (Momente um $H$, dann seine
    Kräftesummen für $F_{Hx}$, $F_{Hy}$) und danach den Rest wie zwei Teile mit dem Gelenk $G$. Damit das Gelenk am eingehängten Teil
    immer gleich heißt, heißt es $H$, auch wenn er links liegt (dann steht $H$ links von $G$). Die Kräfte in $H$ zeigen am mittleren
    Teil in Achsrichtung, am eingehängten gegengleich; in $G$ wie bei zwei Teilen nach Zufall.
  - **Rest mit den Schritten von zwei Teilen:** Reihenfolge und „Wie geht es weiter?“ kommen aus Stufe 4 (`plan`, `startStep`,
    `systemStartStep`), angewandt auf den Rest mit Zahlen und den Kräften aus $H$ als Lasten am mittleren Teil; die Gleichungen mit
    Buchstaben aus 3c-1 (`runStages` in `gelenkLetters.ts`, dafür aus `attempt` herausgelöst, ohne die Aufgaben mit zwei Teilen zu
    ändern: 400 Nummern vorher und nachher gleich). Die Wörter „linker/rechter Teil“ der Schritte werden je Abschnitt auf den
    mittleren Teil umgeschrieben; ein Test verbietet im ersten Abschnitt das Gelenk $G$ und im zweiten den eingehängten Teil.
  - **Verworfen:** Kräfte null, unlesbare Terme, schräge Lagerkraft mit Wirkungslinie durch ein anderes Lager oder Gelenk, Hebelarm
    der Kraft im schrägen Loslager um $H$ unter $a$ (sonst kamen Werte wie $-15F$ vor), Schritte mit weniger als drei Antworten. Die
    Größe der Ergebnisse liegt danach wie bei zwei Teilen.
  - **Kennung der Form** `tm-lager|5|mehrteilig|dreiteilig|…`, weil es bei zwei Teilen schon die Gestalt `drei` (drei Lager) gibt.
  - **Lernkarte „Mehrere Gelenke“** bekommt einen Satz zur Reihenfolge und als drittes Beispiel `mehrteilig.5-76` (Gelenkträger mit
    Dreieckslast und schräger Kraft am eingehängten Teil).
  - **Lange Gleichungen am Ganzen** (bis zu acht Glieder) bleiben unter „Bisher“ in einer Zeile: Sie werden wie bisher kleiner
    gesetzt und lassen sich am Handy seitlich wischen.
  - **Nach der unabhängigen Prüfung:** keine falsche Rechnung (vier Aufgaben von Hand, 1379 Nummern und gut 3000 Antworten beim
    Anfangen nachgezählt). Nachgeschärft: Im zweiten Abschnitt heißen die Gelenkkräfte „die Kräfte in $G$“, und am mittleren Teil
    nennen Hinweise, Erklärungen und der Fehlertext „Gelenk am Ganzen“ die schon bekannten Kräfte aus $H$ mit; die Lernkarte sagt
    „nur auf einem Loslager“. Neue Tests zählen die Unbekannten bei „Womit anfangen?“ und „Wie geht es weiter?“ selbst und prüfen
    Frage und richtige Antwort beim Freischneiden des eingehängten Teils.
- 07.12.2026: M14 Schritt 4 „Funktionen“ (Spur A, lokal ohne GitHub, Sitzung entschieden):
  - **Ids:** „Umkehrfunktionen“ behält `funktionen` (Fortschritt, Stufe, Auswahl und alte Adressen der Tätigkeit bleiben dort); neu
    `grundbegriffe`, `exp-log`, `trig-funktionen` (die Ids aus M14-1). Die neuen Themen zeigen die Stufe der Tätigkeit, bis man selbst eine
    wählt.
  - **Graph ablesen in drei Bausteinen:** `ablesen` heißt „Schwingungen ablesen“ und baut nur noch Schwingungen (alte Nummern bleiben
    dieselben Aufgaben; dafür verbraucht der Zufall ab Stufe 3 einen Wert wie früher die Wahl der Art). Neu `arkustangens` (Code 93, ab
    Stufe 3) und `exponential` (Code 94) mit eigenem Zufall je Baustein. Alte Nummern `ablesen.3-…` bis `ablesen.5-…`, die früher einen
    Arkustangens oder eine Exponentialfunktion zeigten, zeigen jetzt eine Schwingung; gespeichert sind nur Formen und Fortschritt, nicht
    die Aufgaben, also geht nichts verloren. Ohne Auswahl zieht das Thema Trigonometrische Funktionen ab Stufe 3 etwa 30 % Arkustangens
    (`WEIGHT` 3/7), wie früher der Anteil im Baustein.
  - **Exponentialfunktion in allen fünf Stufen,** weil das Thema sonst erst ab Stufe 4 spielbar wäre: Stufe 1 Asymptote und Wert bei
    x = 0 (eins von beiden oder beide), Graph über der Asymptote; Stufe 2 dazu Verdopplung bzw. Halbierung des Abstands; Stufe 3 auch unter
    der Asymptote (r negativ); Stufe 4 wie bisher und wie die Klausur (gleiche Zufallszüge, damit Klausuraufgabe 2 unverändert bleibt), in
    35 % mit e-Form statt k; Stufe 5 mit e-Form, in 40 % ohne eigene Frage zur Asymptote oder zum Startwert (für die Abwechslung).
  - **Grundbegriffe** hat vorerst nur „Definitionsbereich und Wertemenge“ (nur geführt). Der Baustein steht weiter auch in
    Umkehrfunktionen, weil Klausuraufgabe 3 beides zusammen übt; Monotonie, Symmetrie, Verkettung, Verschieben und Strecken stehen unter
    „Kommt noch“. Exponential- und Trigonometrische Funktionen nennen dort die übrigen Aufgaben (e- und ln-Funktion bzw. Terme und
    Gleichungen mit Winkel- und Hyperbelfunktionen, bis dahin in Terme umformen und Gleichungen lösen).
  - **Klausuraufgabe 2 übt zwei Themen gemischt** wie Aufgabe 7: Schwingungen und Arkustangens aus den Trigonometrischen Funktionen,
    die Exponentialfunktion aus Exponential- und Logarithmusfunktionen, auf Stufe 4. „Themen mischen“ wählt das Thema nach der Zahl der
    Bausteine, darum kommt die Exponentialfunktion in etwa der Hälfte der Aufgaben (in den Klausuren seltener); genauer mit M14-6.
  - **Typische Fehler je Thema nach Vorsilben getrennt** (anders als bei Grenzwerten und Kurven, weil die Fehler hier sauber zu den
    Bausteinen gehören): `fkt-gr-ex-` bei Exponential- und Logarithmusfunktionen, die übrigen `fkt-gr-` bei den Trigonometrischen
    Funktionen, alle anderen `fkt-` bei Umkehrfunktionen und Grundbegriffe. Der Lernkarten-Ordner „Funktionen“ bleibt bis M14-7 gemeinsam.
  - **Nach der unabhängigen Prüfung** (alle 5694 alten Schwingungs-Nummern bis 1500 je Stufe unverändert, Klausuraufgabe 2 bei 3000
    Startwerten gleich, je Stufe 1500 Exponential-Aufgaben ohne gleichwertige falsche Antwort): drei Fehler behoben. Fehlt die Frage nach
    der Asymptote, las der Schritt „Faktor“ $b$ nirgends ab, und ohne Frage nach $r$ nannte die e-Form $c = r$ ohne Herleitung; jetzt
    liest der nächste Schritt den Wert selbst ab (Test). Die Lernkarte „Exponentialfunktion ablesen und umrechnen“ bekam zufällige Schritte
    (ihr Beispiel begann ohne Asymptote); Lernkarten bauen die Exponentialfunktion jetzt immer mit allen Schritten der Stufe, die Karte gilt
    ab Stufe 1. Die Fehler aus „Grenzwerte“ beim Verhalten am Rand (`EDGE_LIMIT_IDS`, acht `lim-…`) fehlten schon vorher in der Liste von
    „Funktionen“; sie stehen jetzt bei Umkehrfunktionen und Grundbegriffe. Bewusst so gelassen: Klausuraufgabe 2 übt die
    Exponentialfunktion in etwa 50 % statt wie früher im Baustein 20 % (Arkustangens 15 statt 25 %, Schwingungen 35 statt 55 %), bis
    M14-6 die Mischung gewichtet; drei Fehlertexte der Exponentialfunktion erwähnen die e-Form auch in Stufe 1 bis 3 (richtig, nur
    vorausschauend).
- 07.12.2026: M5 Schritt 5a-2 Rechnungen zu „Eigenschaften und Kennwerte“ (Spur D, lokal ohne GitHub, Sitzung entschieden):
  - **Zwei von fünf Aufgaben sind Rechnungen** (`WK_CALC_SHARES` 0,4 statt 0,25 wie bei den Werkstoffgruppen): Das Thema hat sechs
    Rechenschemata mit eigenen Bildern; mit einem Viertel kämen sie neben 75 Wissensfragen zu selten dran.
  - **„Werkstoff aus der Tabelle wählen“ über die Dichte** (leichtester bzw. passender Werkstoff für eine verlangte Ersparnis), nicht über
    $\alpha$: Bei den weiteren Werkstoffen stehen typische Werte mit Spanne, eine Grenze bei der Ausdehnung wäre zu unsicher.
  - **Stahl rechnet mit $\alpha$ von Eisen** und sagt das in der Aufgabe („Stahl ($\alpha$ wie bei Eisen)“); Bauteile wie Schienen und
    Brückenträger sind aus Stahl, die Tabelle hat nur reines Eisen und Edelstahl.
  - **Leiter und Metall passen zusammen:** Stromschienen, Zuleitungen, Kabeladern, Seile von Freileitungen und kilometerlange Drähte aus
    Kupfer oder Aluminium (Stahl trägt in Seilen nur, er führt keinen Strom; nach der inhaltlichen Prüfung gestrichen), Silber und Gold nur
    am Kontaktstreifen. Grund: Aufgaben sollen nach echter Technik aussehen (Vorrang „Qualität der Aufgaben“).
  - **Bauteil und Werkstoff passen zusammen** (inhaltliche Prüfung): Je Werkstoff eine Liste der Bauteile, die es daraus gibt
    (`PARTS_OF` in `ekDichte.ts`, `ids` an den Dingen in `ekAusdehnung.ts`); beim Werkstoffwechsel nur Bauteile, die es aus beiden gibt,
    bei der Werkstoffwahl nur Werkstoffe, aus denen es das Bauteil gibt (Chrom fällt dort weg). Silber nur als Barren, Blei als
    Ausgleichsgewicht, Abschirmplatte oder Barren, Keramik als Isolator, Scheibe oder Hülse; ein Schwimmer nur aus PE oder PP.
  - **Titan in Rechnungen mit der Dichte:** Die Regel „keine Rechnung mit Dichten zwischen 4 und 6 g/cm³“ gilt für die Einteilung in
    Leicht- und Schwermetall (REGELN-WERKSTOFFKUNDE.md). Rechnungen ohne Einteilung (Masse, Ersparnis, Werkstoffwahl) dürfen Titan
    nehmen; dort fragt keine Aufgabe nach Leicht oder Schwer.
  - **Temperaturen wie in Wirklichkeit:** Dünne Wände aus Glas, Kunststoff und Keramik haben zwischen ihren Oberflächen nur wenige Kelvin
    (Fenster 1 K, Wassertank 1 bis 2 K, Beckenabdeckung 3 bis 6 K, Wärmetauscherrohr 2 bis 5 K); den großen Unterschied zwischen Raum
    und Außenluft tragen die Luftschichten davor. Heiße Öfen fallen weg, weil die Tabelle $\lambda$ bei Raumtemperatur nennt.
    Wärmeausdehnung: Kunststoffe nur bis zu ihrer Dauertemperatur (PE 70 °C, PP und PA 80 °C, PVC 60 °C), Invar nur bis 100 °C (darüber
    dehnt es sich deutlich stärker als in der Tabelle).
  - **„Schwimmt oder sinkt?“:** Falsche Antworten nur mit dem anderen Urteil. Ein Rechenfehler, der zufällig dasselbe Urteil ergibt,
    kommt als Antwort nicht vor; sonst stünde dort eine richtige Antwort auf die Frage mit falschem Grund.
  - **Wiedemann-Franz** nur mit Cu, Al, Mg, Ag und Au (dort liegt die Schätzung höchstens 15 % neben der Tabelle), vorwärts bei 20 °C,
    rückwärts bei 27 °C ohne Aluminium (dort größer als 15 %); das Ergebnis nennt die Abweichung und „nur ungefähr“.
  - **„Es sinkt ab“ statt „Es sinkt“:** Beide Sätze sind so gleich lang; sonst wäre die richtige Antwort beim Schwimmen oft die kürzeste
    (Ratefallen-Test).
  - **Folienaufgaben:** Die Erzeuger verwerfen eine Aufgabe, in der alle Zahlen einer Rechenaufgabe von den Folien desselben Gebiets stehen
    (`avoidingSlideTasks`), ein Test prüft zusätzlich 1200 Aufgaben.
  - **Angaben oben in Zeilen zu zweit** (wie in der Chemie mit `gathered`), sobald es mehr als zwei sind: In einer Zeile wurden vier und
    mehr Werte am Handy abgeschnitten, auch nach dem Verkleinern.
  - **Freileitung und Becken** kommen erst mit Bewegung in 5b; die Rechnungen zu Dichte zeigen bis dahin die Kennwert-Balken.
- 07.12.2026: M10 Schritt 4a-2 (Diagramme: Sekante und Tangente, Spur B, lokal ohne GitHub, Sitzung entschieden).
  - **Eigener Baustein** „Sekante und Tangente“ (Id `sekante-tangente`) in der Tätigkeit „Diagramme“ mit zwei Rechenarten „sekante“ und
    „tangente“, beide frei. Wissensfragen in `bank/sekante.ts` (Nummern Stufe · 100 + 11 bis 14), Denkfehler mit der Vorsilbe `phys-mis-sek-`
    in denselben Dateien wie die von 4a-1, Rechenfehler `phys-sek-…`.
  - **Kurven in Kästchen:** Parabeln und Sättigungskurven $v = \frac{H\,t}{t + c}$ werden in Kästchen gebaut, sodass alle Punkte zum Ablesen
    (Start und Ende der Sekante, $P$, die Punkte $A$, $B$ auf einer Tangente) genau auf Gitterpunkten liegen. Die Tangente ist im Bild der
    Aufgabe eingezeichnet: Am Papier legt man sie mit dem Lineal an, in der App wäre das Raten.
  - **Drei Geraden zur Wahl:** Neben der Tangente stehen eine Sekante durch $P$, eine Tangente an einer anderen Stelle und die Gerade zum
    Ursprung (der Fehler $\frac{x}{t}$); nur Geraden, deren Steigung sich deutlich von der Tangente unterscheidet. Die Namen der Geraden
    weichen einander und dem Punkt $P$ aus (in der Sichtprüfung lagen zwei übereinander).
  - **Bild „Sekante wird zur Tangente“** (`phys/secant.ts`, `ui/phys/SecantFigure.tsx`): bei Sekanten rückt $Q$ auf Knopfdruck an $P$ heran
    (die Anzeige zeigt die Steigung der Sekante neben der der Tangente), bei „Mitte“-Aufgaben wandert die Tangente, und das Bild zeigt, wann sie
    parallel zur Sekante ist. Nur auf Knopfdruck, bei „Bewegung reduzieren“ gleich am Ende. In den Schritten nur die Kurve mit den Punkten.
  - **Ratefalle:** Bei der Anfahrbeschleunigung war die richtige Antwort „Steigung der Tangente bei $t = 0$“ immer die kürzeste; die Sekante
    heißt jetzt kurz „Steigung der Sekante von 0 bis …“, alle drei Antworten sind etwa gleich lang.
  - **Nach der unabhängigen Prüfung** (etwa 80 Aufgaben ausgegeben, alle Lösungen und falschen Werte richtig): Die Lernkarte „Tangente“
    sagt jetzt richtig, dass die Kurve nach einem tiefsten Punkt steigt; die Formel „das Doppelte des Mittels“ heißt $v_\mathrm{max}$ (sie gilt
    auch bis zum Stillstand, wo $v$ am Ende $0$ ist); „diesen Moment gibt es immer“ gilt nur ohne Knick. „Mittelwert am Ende der Zeitspanne“
    ist ein eigener Fehler (`phys-sek-mittel-am-ende`), damit auch der Zahlenschritt und der freie Modus die passende Erklärung zeigen; die
    Erklärung zu „halbiert statt verdoppelt“ verrät die Antwort nicht mehr. Die Sprinterin „läuft los“ statt „fährt an“ (Wort je Körper,
    `start`). Zahlen, Punkte und Formeln in Fragen und Titeln stehen jetzt in KaTeX; ein Folgefehler kommt nur, wenn seine Antwort im
    ersten Schritt dastand.
  - **Anzeige unter dem Bild:** Formeln mit Indizes ragen etwas nach unten; die Anzeige (auch die von 4a-1) hat unten etwas Platz, sonst
    erschien am Laptop ein senkrechter Rollbalken (Browser-Test prüft das).
- 17.12.2026: **Rückweg zu GitHub** (Konto wieder frei). Der ganze Stand vom PC kommt in **einem** Pull Request zurück
  (Branch `claude/lokal-zurueck`). Auf GitHub waren nach dem Tag `github-stand` noch Schritte übernommen worden, die am PC
  ebenfalls gebaut sind: M13 7b, 7c, 7d (#239, #246, #247), M10 3a-3 (#245), Werkstoffkunde Kapitel 8 gesichtet (#243); dazu
  der offene Pull Request #248 mit M10 3b-1. Zusammengeführt mit `git merge -s ours github/main`: **Die Fassung vom PC
  gewinnt** überall, sie ist die ausführlichere und alles Spätere baut auf ihr auf (M14, Kapitel 8 und 9, 3b, 3c, 3d, 4a).
  Von GitHub übernommen, weil es am PC fehlte: Beim Eintippen in den Klausuraufgaben 1, 5 und 6 darf ein Name vor der
  Antwort stehen („x = 2; x = −1“, „a = 3“, „t(x) = …“, „f'(x) = …“; `mathExam/curveEntries.ts`, neuer Test
  `curveEntries.test.ts`); die Antwort zeigt einen selbst eingetippten Namen, der genau dem vor dem Kästchen entspricht, nur einmal
  (vorher stand dort „f'(x) = f'(x) = …“, auch auf GitHub). Als **Nachtrag vorgemerkt** (Entscheidung des Nutzers): fehlende Aufgabenformen und Fehlerregeln
  aus der GitHub-Fassung von 7b ([PLAN-M14.md](PLAN-M14.md), „Vorgemerkt aus M13“) und vier Rechenfehler aus 3a-3
  ([PLAN-M10.md](PLAN-M10.md) bei Schritt 3); der Code der GitHub-Fassung bleibt über die Geschichte erreichbar. #248 wird
  geschlossen (3b-1 gibt es am PC seit 27.11.2026). Die Notizen zu Konstruktion 1 aus dem claude.ai-Projekt (am PC seit
  13.12.2026) enthielten den Vornamen des Nutzers, Dateinamen der Unterlagen, Zahlen aus Übungen und Skriptbeispielen und
  Maße der Aufgabenzeichnung. Nutzer: so umbauen, dass man sie veröffentlichen kann, den Inhalt so genau wie möglich
  übernehmen und am Ende auf Fehler prüfen. Jetzt in [konstruktion/](konstruktion/) mit eigenen, neu gerechneten
  Beispielen; beim Nachrechnen berichtigt: Tragfähigkeit bei 45° in K3 (0,71 statt 0,70), Geschwindigkeiten in K5 mit
  Ausflussbeiwert ergänzt, in K1 die Wärmekapazität der Aluminiumschmelze und der genaue Wärmeleitwert des Sands
  nachgetragen (mit ihnen sind die Gegenproben gerechnet). Die ursprüngliche Fassung bleibt nur auf dem PC. Ab jetzt wieder
  Cloud-Sitzungen mit Pull Requests, **höchstens zwei bis drei Pull Requests pro Stunde** über alle Spuren: Die Sperre vom
  20.11.2026 kam vermutlich von sehr vielen Pull Requests in kurzer Zeit. [LOKAL.md](LOKAL.md) bleibt als Rückfallweg.
- 18.12.2026: **Nachtrag Tangenten** (Spur A, aus der GitHub-Fassung von M13 Schritt 7b, Liste in [PLAN-M14.md](PLAN-M14.md)).
  Entschieden beim Bauen:
  - **Grad 3 und $(ax^2 + bx + c)\,e^{kx}$ nur mit genau einer Lösung** (eine ganze Stelle, der Rest ohne Nullstelle): So bleibt es
    mit Raten und Polynomdivision lösbar wie in der Klausur; Aufgaben mit drei ganzen Lösungen kamen beim Ausprobieren praktisch nie vor.
    Anteil ab Stufe 4 40 %, in Stufe 5 60 %; die Form wird einmal je Aufgabe gewählt und dann bis zu 200-mal versucht (sonst
    überwögen die leicht zu bauenden Parabeln). Bilder, in denen $P$ und der Berührpunkt in einem schmalen Streifen stünden (Bild
    mehr als achtmal so hoch wie ihr Abstand), werden verworfen.
  - $A\,e^{kx} + c$ mit $P$ auf der Asymptote gab es am PC schon (Steigung $m = 0$ in `expLineFn`); nur der Text sagt jetzt „Asymptote“.
  - **Eigene Lernkarte „Tangente mit Parameter“** wie auf GitHub: „nach $a$ statt nach $x$ abgeleitet“ und „beim Auflösen nach $a$
    das Vorzeichen nicht gewechselt“ stehen dort; „nur der Berührpunkt liege auf der Tangente“ steht bei „Tangente durch einen
    gegebenen Punkt“, weil die Punktprobe dazugehört.
  - **„Eine Lösung von $f'(x) = g'(x)$ vergessen“** heißt bei parallelen Tangenten `unt-tan-par-missing` (eigener Text mit
    $(x - r)^2 = s^2$); `unt-tan-root-missing` bleibt bei waagrechten Tangenten.
  - **„Nicht durch die Zahl vor $x$ geteilt“** braucht eine einzige Stelle: In Stufe 3 hat etwa jede dritte Aufgabe zu parallelen
    Tangenten mit Polynomen nur eine Stelle (Frage „an dieser Stelle“).
  - **Klammern im Ansatz** nur, wo nötig (`factorParen`): sonst stünde bei $(ax^2 + bx + c)\,e^{kx}$ eine doppelte Klammer; die
    Klausuraufgabe 5 zeigt den Ansatz ebenso.
  - Die Bausteine der Klausuraufgabe 5 kommen aus der Tätigkeit, darum bekommt sie die neuen Formen und Fehler ohne eigenen Code.
- 18.12.2026: **Nachtrag Gravitation** (Spur B, aus der GitHub-Fassung von M10 Schritt 3a-3, Liste in [PLAN-M10.md](PLAN-M10.md) bei Schritt 3).
  Entschieden beim Bauen:
  - **„Verhältnis falsch herum“ nicht doppelt:** Die PC-Fassung hat dieselbe falsche Antwort schon als `phys-bew-faktor-kehrwert` („Faktor falsch
    herum angewendet“) beim Umrechnen, Heben und in den Faktorfragen, mit Text und auf der Karte „Gewicht auf anderen Himmelskörpern“.
  - **„Gewichtskraft unverändert übernommen“ statt „mit $g$ der Erde gerechnet“** beim Umrechnen von der Erde auf einen anderen Ort: Dort ist die
    Gewichtskraft der Erde gegeben, wer sie abschreibt, hat nicht mit $g$ gerechnet. Der Wert ist derselbe, nur Name und Text passen jetzt.
    `phys-grav-g-erde` bleibt überall, wo die Masse gegeben ist.
  - **„Masse in $g$ stehen gelassen“ nur mit gegebener Masse:** $g = G\,\frac{m\,M}{R^2}$ braucht einen Wert für $m$, also nur in der Aufgabe
    „Gewichtskraft dort“. Bei $m = 1\,\mathrm{kg}$ gäbe die falsche Formel denselben Wert; dann fällt sie weg (wie jede gleichwertige Formel).
  - **Durchmesser** in etwa jeder dritten Aufgabe zu zwei Kugeln (Grundlagen) und zu $g$ eines Himmelskörpers (Vertiefung), nicht in der Höhe und
    nicht beim „Erde wiegen“: Dort sind Radius und Höhe die üblichen Angaben. Das Bild zeigt weiter $R$ (vom Mittelpunkt zur Oberfläche), das
    ist genau die Größe, die man aus dem Durchmesser holt. Der Zusatz „an der … gemessen“ steht nur bei Jupiter, Saturn und Sonne.
  - Unabhängige Prüfung durch eine zweite Sitzung entfällt (kleiner Schritt): Die Tests rechnen jeden neuen Fehlerwert nach (Durchmesser: Faktor
    $\frac{1}{4}$ bzw. $\left(\frac{r}{D_1 + d + D_2}\right)^2$, Masse: Faktor $m$, Gewichtskraft: gleich der gegebenen), Texte von Hand gelesen.
- 18.12.2026: **M14 Schritt 5a „Algebra“** (Spur A, [PLAN-M14.md](PLAN-M14.md), Schritt 5). Entschieden beim Bauen:
  - **Handwerkszeug je Thema, nicht je Aufgabe:** Ein Thema nennt, welche Bausteine anderer Themen in seinen Aufgaben vorkommen dürfen
    (`tools`). Eine Aufgabe passt, wenn mindestens einer ihrer Bausteine zum Thema gehört, alle diese angekreuzt sind und der Rest
    Handwerkszeug ist. Weil die Bruchrechnung selbst keines hat, landet jede Aufgabe aus „Terme umformen“ in genau einem Thema: Brüche mit
    e und ln (auch mit Ausklammern und Doppelbrüchen) bei den Logarithmen, Brüche mit Wurzeln bei Potenzen und Wurzeln.
  - **Gäste bis M14-5b:** Terme mit Winkel- und Hyperbelfunktionen, Grenzwerte und Differenzenquotienten gehören laut Tabelle in andere
    Gebiete, die erst 5b mit Termen füllt. Bis dahin bleiben sie in der Bruchrechnung und dürfen Brüche mit Wurzeln und mit e und ln
    dabeihaben (`guests`); sonst gingen Aufgaben mit Sinus und $e^x$ oder mit Wurzeln im Differenzenquotienten oder Grenzwert verloren.
  - **Ziehen:** Jeder angekreuzte Baustein des Themas kommt etwa gleich oft dran, Handwerkszeug zählt nicht mit (wie bisher in
    „Terme umformen“). Logarithmen Stufe 5 und Potenzen und Wurzeln Stufe 5 liegen damit unter den Kennzahlen der Abwechslung; wie im
    Plan vorgesehen stehen sie mit ihren Zahlen im Test und bekommen eigene Aufgaben (vorgemerkt), statt die Anteile zu verbiegen. Der
    Test misst ohne Zufall wie in M2b; mit echtem Zufall schwankt die häufigste Form auch in der Bruchrechnung zwischen 2,5 und 4 %.
  - **Namen:** Die Gruppe „Grundlagen“ beim Umstellen heißt „Algebra“, die späteren Formeln „Formeln aus späteren Kapiteln“ (eigene Gruppe,
    weil die Bruchrechnung „Aus späteren Kapiteln“ behält); die Bausteine heißen nach der Art der Gleichung. In der Bruchrechnung heißen die
    Bausteine wie in der Tabelle der Gliederung, die Ids bleiben (gespeicherte Auswahl geht nicht verloren). Neue Gruppe „Brüche“ für Brüche
    mit Wurzeln bzw. mit e und ln neben „Gesetze“.
  - **Lernkarten und Fehler:** Der Ordner „Terme umformen“ bleibt bis M14-7 gemeinsam (heißt weiter so, Stufen der Bruchrechnung); die typischen
    Fehler sind nach Vorsilben getrennt, darum sucht „Gezielt üben“ auf einer Karte das Thema, zu dessen Fehlern sie gehören. Fehler der
    Brüche in Aufgaben mit e und ln zählen weiter bei der Bruchrechnung (Vorsilbe `frac-`). Der Ordner „Gleichungen lösen“ heißt „Gleichungen“.
  - Keine eigene Klausuraufgabe, kein neues Bild: Die Aufgaben selbst sind unverändert, nur ihr Platz und ihre Namen.
- 28.12.2026: **M15 Konstruktion 1: Plan und Entwurf** (neue Spur E, [PLAN-M15.md](PLAN-M15.md)). Der Nutzer möchte jetzt beginnen; das ersetzt
  „erst die vier Spuren fertig“ vom 20.11.2026. Freigegeben am selben Tag („Das passt so alles“). Entschieden beim Planen:
  - **Drei Stufen statt fünf:** Die Lernaufgaben im claude.ai-Projekt hatten fünf. Wie bei den anderen Fächern mit viel Wissen (Chemie, Werkstoffkunde)
    sind es drei; das passt zu wenigen Formeln und vielen Regeln.
  - **Reihenfolge nach Punkten je Sitzung,** der erste Klausurmodus kommt schon nach den ersten vier Schritten.
  - **Weniger Wissensfragen zum Start:** 15 statt 25 je Thema und Stufe, damit bis zur Klausur alle Themen vorkommen; auf 25 nach den Klausuren.
  - **Tabellen des Skripts nicht übernehmen:** Werte stehen in der Aufgabe. Den Ausgleichswert rechnet die Formel nach DIN 6935, den
    Rückfederungsfaktor eine Näherung (vor dem Bau an einer freien Quelle prüfen).
  - **Simulatoren, Rechner und CAx 1** erst nach den Klausuren; der Rechenkern für Gussquerschnitt und Biegen wird aber gleich so gebaut, dass
    die Simulatoren ihn nutzen können.
  - **Umbau nach zwei alten Prüfungen (28.12.2026):** Der Nutzer hat eine Zusammenfassung hochgeladen, die Punkte je Thema aus zwei alten Prüfungen und
    die fehlenden Skriptkapitel enthält ([konstruktion-teil2.md](konstruktion/konstruktion-teil2.md)). Folge: Montage, Drehen und Schleifen, Zuschnitt,
    Stanzen, Schweißen und Löten kommen zuerst (71 von 90 Punkten der Prüfungen), Gießgerecht später (4 von 90). Neunzehn statt elf Themen. Der Teil
    Fertigungsgerechte Konstruktion des Bauplans folgt den Prüfungen, der Teil Fertigungsverfahren bleibt geschätzt.
  - **Musterprüfung Fertigungsverfahren (28.12.2026):** Sie stammt vom eigenen Dozenten, ist aktuell und folgt den Folien fast wörtlich. Der Bauplan für
    diesen Teil richtet sich jetzt danach (Produktion 11, Kosten 7, Gießen 17, additiv 5, Umformen 5), Gießen rückt wieder nach vorn.
  - **Einteilung wie im Buch „Fertigungstechnik“** (Wunsch des Nutzers, 28.12.2026): fünf Gebiete nach den Kapiteln (Einteilung, Urformen, Umformen, Trennen,
    Fügen), Themen nach den Abschnitten, je Verfahren am Ende „Gestaltung von …“ mit den Regeln der zweiten Vorlesung. 25 Themen. Keine Kapitelnummern
    vor den Gebieten, weil sie um eins neben den Hauptgruppen der DIN 8580 liegen. Was nur im Buch steht, kommt nicht in die App. Das ersetzt die
    Einteilung in sechs Gebiete mit neunzehn Themen und die Reihenfolge „Montage zuerst“: Schritt 1a ist jetzt „Form- und Gießverfahren“.
  - **Quelle aus zweiter Hand:** Die Zusammenfassung ist mit KI erstellt. Alle Rechnungen wurden nachgerechnet, strittige Aussagen an freien Quellen
    geprüft; drei Stellen werden nicht abgefragt (DIN 509 „ersetzt“, Spannung an der kalten Naht, MIG bei hochlegiertem Stahl). Was nur aus dem Buch
    kommt, ist markiert und wird mit den Folien abgeglichen.
  - **Taschenrechner erlaubt, Passungen unsicher** (Nutzer): Passungen werden ein kleines Thema nach Schritt 11, mit Abmaßen in der Aufgabe, nur wenn feststeht, dass sie drankommen.
- 28.12.2026: **M15 Schritt 1a** (Fach Konstruktion 1, „Form- und Gießverfahren“). Entschieden beim Bauen:
  - **Bilder ordnen durch Antippen** statt Ziehen: Am Handy sind elf Bilder zu groß zum Schieben. Man tippt sie der Reihe nach an, noch einmal Antippen
    nimmt eines zurück. Grundlagen mit Text unter dem Bild, ab Vertiefung ohne.
  - **Kern gleich nach dem Bereitlegen:** Wann der Kern gebaut wird, ist Ansichtssache, solange er vor dem Einlegen fertig ist. Damit die Aufgabe eindeutig ist, steht
    der Zeitpunkt in jeder Aufgabe zum Ordnen dabei.
  - **Jede zweite neue Aufgabe ist erzeugt** (Werkstoffkunde: jede vierte), weil hier Bilder und Entscheidungen den Stoff tragen.
  - **Erzeugte Aufgaben haben dieselben Denkfehler wie die Wissensfragen,** keine zweite Liste. So zählt der Fortschritt einen Fehler nur einmal, und „Gezielt
    üben“ findet beides.
  - **Verfahren wählen:** Die Engine kennt zu jedem Teil, was gegen jedes Verfahren spricht. Grenzfälle bei Stückzahl und Masse kommen nicht vor.
  - **Stranggießen außerhalb des Baums:** Es liefert Halbzeug statt einzelner Teile. Es kommt bei den Bildern, der Verfahrenswahl und in Fragen vor, nie beim Einteilen in die drei Äste.
  - **„Gezielt üben“ ohne Treffer** (alle Fächer mit Wissensfragen): Zeigt eine Aufgabe den gesuchten Fehler nicht, kommt sie ohne ihn, statt dass die Seite abbricht.
- 28.12.2026: **M15 Schritt 1b** („Gusswerkstoffe und Gießbarkeit“, „Produktion und Verfahrenswahl“). Entschieden beim Bauen:
  - **Die Treppe lässt sich auf zwei Arten kürzen:** Liegen und Transport verkürzen oder schneller bearbeiten. So sieht man, dass kurze Pausen viel mehr
    bringen als eine schnellere Maschine. Der Wert am Ende bleibt in beiden Fällen gleich.
  - **Ablauf der Verfahrensauswahl** ist eine eigene Festlegung (erst Technik, dann Kosten), weil die Notizen keinen nennen. Als Frage im Plan.
  - **Zahlen im Kostenvergleich** sind erfunden und stehen so da („Die Zahlen gelten nur für diese Aufgabe“). Das günstigste Verfahren ist immer mindestens ein
    Zehntel billiger als das zweite, knappe Fälle kommen nicht vor. Die Grenzstückzahl selbst folgt in Schritt 2.
  - **Lunker am einfachen Querschnitt:** Ein Teil besteht aus dicken und dünnen Abschnitten. Eine dicke Stelle ohne offenen Weg zu einem Speiser bekommt einen Lunker, ein zu
    dünner Speiser hilft nicht. Gefragt ist nur nach dem Gussteil; bleibt es dicht, tippt man auf den Speiser. Denn auch im Speiser entsteht ein Hohlraum. Heuvers-Kreise und Knoten kommen erst in Schritt 13.
  - **Keine Zahlen zur Schwindung oder Festigkeit abfragen:** Verglichen wird nur, was sich klar unterscheidet. Kurzzeichen liest man, die Zahlen stehen darin.
  - **Maßnahmen, die gegen zwei Gussfehler helfen,** stehen nie neben dem zweiten zur Wahl (z. B. gleiche Wanddicken gegen Warmriss und Lunker).
- 29.12.2026: **M15 Schritt 2** („Kosten und Wirtschaftlichkeit“, Teil 1). Entschieden beim Bauen:
  - **Freier Modus schon jetzt:** Der Kostenvergleich ist in der Klausur eine Rechnung zum Selberschreiben. Deshalb tippt man die Zahlen im freien Modus ein, wie in
    Chemie. Kleine Rundungsfehler zählen als richtig, ein auf Cent gerundeter Betrag immer.
  - **Sieben von zehn neuen Aufgaben sind gerechnet** (sonst jede zweite), dafür nur 12 statt 15 Wissensfragen je Stufe.
  - **Rechenfehler getrennt von Denkfehlern:** Sie haben eine Formel statt einer falschen Aussage und kommen nur in erzeugten Aufgaben vor.
  - **Lohn je Stück ist variabel.** Lohn kann auch fix sein (fester Monatslohn); die Aufgaben sagen deshalb immer dazu, wie bezahlt wird.
  - **Knappe Fälle** fragen nach Zahl und Begründung. In allen anderen Aufgaben liegt die Menge mindestens ein Zehntel neben der Grenzstückzahl, damit die Empfehlung eindeutig ist.
  - **Zahlen sind erfunden** und als Beispiel gekennzeichnet. Dieselbe Maschine hat in Tabelle, Geraden und Balken immer dieselbe Farbe.
- 29.12.2026: **M15 Schritt 3a** („Montagegerecht gestalten“). Entschieden beim Bauen:
  - **Alle Lagen ausprobieren statt Regeln auswendig:** Die App sucht jede Lage, in der alle Schrauben greifen, auch gewendet. Falsch ist eine Lage erst durch ein Merkmal (Pfeil, beschichtete Seite,
    Aussparung oben). Ist jede Lage richtig, ist volle Symmetrie die beste Lösung; so übt man auch den Denkfehler „symmetrisch ist immer schlecht“.
  - **Schräg versetzen ist eine Falle:** Rückt eine Bohrung genau auf der Diagonale zur Mitte, passt die gewendete Platte noch. Beim Bauen gefunden, jetzt eigene Aufgabe und Knopf an der Platte.
  - **Zu jeder Abhilfe fragt die App nach dem Preis**, wie in der Klausur (weniger Gleichteile, Gehäuse mit ändern).
  - **Nur die drei Anteile der Fügezeit aus der Vorlesung** (100, 70, 60 %), sie stehen in jeder Aufgabe. Zwei Fasen zugleich fragt die App nicht, dazu sagt die Vorlesung nichts.
  - **Zeiten, Löhne und Stückzahlen sind erfunden.** Sechs von zehn neuen Aufgaben sind erzeugt; frei tippt man Lagen, Zeiten und Beträge selbst ein.
  - **Gleich aussehende Lagen zählen einzeln**, die Aufgabe sagt das dazu; ein Bild zeigt nie zweimal dieselbe Ansicht.
- 29.12.2026: **M15 Schritt 3b** („Gestaltung spanend gefertigter Teile“). Entschieden beim Bauen:
  - **Tabellenwerte stehen in der Aufgabe** (Kernloch, Auslauf, vorrätige Zentrierbohrer), auswendig lernt man nur den Weg. Der Auslauf ist auf ganze Millimeter gerundet.
  - **Freistich Form F wäre auch bei nur geschliffenem Mantel möglich**, schneidet aber unnötig in die Schulter. Die Aufgaben fragen deshalb „ohne mehr Rille als nötig“.
  - **Zentrierform B gegen C fragt die App nicht**, dazu gab es keine eindeutige freie Quelle; gefragt wird nur nach „mit Schutzsenkung“.
  - **Die Formel für den Zentrierdurchmesser steht in jeder Aufgabe dabei**, wie in der Prüfung; geübt wird das richtige Einsetzen: halbes Gewicht, Schnittkraft, nächste Größe darüber.
  - **Preise und Stückzahlen sind erfunden.** Beim großen Bund zählt der Vergleich: Späne bezahlen (Werkstoff und Zerspanen) oder einen Ring einsetzen.
  - **Kernloch und Wellenabsatz rechnen aus demselben Umriss, den man sieht.** Ob die Scheibe frei läuft und der Ring anliegt, steht in keiner Tabelle, sondern folgt aus dem Bild.
- 29.12.2026: **M15 Schritt 4** (Klausurmodus für Konstruktion 1). Entschieden beim Bauen:
  - **Offene Antworten bewertet man selbst:** erst schreiben, dann abgeben, dann Stichpunkte abhaken. Die App kann einen freien Satz nicht prüfen und tut auch nicht so; die Seite bittet
    um Ehrlichkeit. Mehr Stichpunkte als nötig geben nie mehr Punkte als die Frage hat.
  - **Teilpunkte beim Ordnen** zählen jede Karte am richtigen Platz. Zwei vertauschte Bilder kosten also nur diese beiden.
  - **Klausur-Überblick zeigt alle zwölf Aufgaben**, auch die sechs, die noch kommen; so sieht man, was in der Klausur dran ist. Die Zeile „Demnächst“ auf der Seite des Fachs entfällt.
  - **Der Bauplan heißt „geschätzt“**, weil er auf drei älteren Prüfungen beruht, zum Teil von anderen Dozenten.
  - **Teile, die sich gegenseitig verraten, kommen nie zusammen** (z. B. Kostenfaktoren der Montage neben dem Arbeitsplan). Fragen zum Aushärten der Kerne stehen immer in derselben
    Reihenfolge, sonst verriete sie die Namen der Bilder. Lässt es sich nicht trennen, erscheint die zweite Frage erst nach der ersten und zeigt bis dahin nur ihren Titel.
  - **DIN 8580 fehlt noch in Aufgabe 1** und kommt mit dem Thema in Schritt 7.
  - Nebenbei: Der Browser-Test zur Leiste am Handy maß manchmal, bevor die Schrift geladen war (auf dem PC immer rot); er wartet jetzt darauf. Die App war in Ordnung.
- 30.12.2026: **M15 Schritt 5** („Biegen“, „Gestaltung von Umformteilen“, Teil Biegeteile, Klausuraufgabe 9). Entschieden beim Bauen:
  - **Antworten zeigen den Rechenweg:** Bei Rückfederung und Zuschnitt liegen richtige und falsche Ergebnisse oft nur 1 bis 5 % auseinander. An der Zahl allein sähe man den Fehler nicht. Frei zählt das
    Ergebnis mit enger Toleranz, in der Klausur stehen nur Zahlen zur Wahl, die deutlich auseinanderliegen.
  - **Formeln wie in der Prüfung:** Rückfederung und Zuschnitt stehen in der Aufgabe, kleinster Biegeradius und Lochabstand muss man ab Klausurniveau auswendig können.
  - **Werte für Rückfederung und Ausgleich rechnet die App** mit frei zugänglichen Näherungen (Rückfederung: Unterlage des MIT zum Biegen; Ausgleichswert: angelehnt an DIN 6935). Sie stehen als Tabellenwert
    in der Aufgabe und sind keine echten Tabellenzeilen.
  - **Zuschlag längs zur Walzrichtung** ($c + 0{,}5$) und die Formel für den Radius am Werkzeug kommen nur aus der Vorlesung, dazu gab es keine freie zweite Quelle.
  - **Nur Biegungen um 90° beim Zuschnitt**, weil der Ausgleichswert der Vorlesung dafür gilt. Bei der Rückfederung kommen auch andere Winkel vor, immer als Biegewinkel (flach = 0°).
  - **„Gestaltung von Umformteilen“ ist schon offen**, obwohl Tiefziehteile erst mit Schritt 10 kommen; die Kachel sagt das dazu.
  - **Klausuraufgabe 9 heißt weiter „Blechteil: Biegen, Zuschnitt und Stanzen“**; Abwicklung skizzieren und Anordnen im Streifen kommen mit Schritt 10 dazu.
- 30.12.2026: **M15 Schritt 6** („Gestaltung von Schweißverbindungen“, „Löten und Kleben“, Teil Löten, Klausuraufgabe 11). Entschieden beim Bauen:
  - **Der Verzug läuft auf Knopfdruck ab** und lässt sich mit einem Regler zurückdrehen; zwei Balken zeigen, welche Seite gerade länger ist. Nach der Spannung an der kalten Naht fragt die App nicht, weil Skript
    und Fachliteratur sich dort widersprechen (offen, siehe Teil 2 der Notizen, Abschnitt 9).
  - **Formeln zur Naht stehen nur in den Grundlagen dabei.** In der Prüfung lagen sie nicht bei.
  - **Vorwärmen und Einspannen sind nie falsche Antworten** gegen Verzug, beides hilft.
  - **Schmelzbereiche der Lote sind gerundete Beispielwerte** aus frei zugänglichen Nachschlagewerken (chemie.de, Wikipedia). Spaltmaße nennt die App nicht, dazu gibt die Vorlesung keine Zahl vor.
  - **Löten gibt es nur geführt:** Zu rechnen ist dort fast nichts, eintippen brächte nichts.
  - **„Löten und Kleben“ ist schon offen**, obwohl Kleben erst mit Schritt 14 kommt; die Kachel sagt das dazu.
- 30.12.2026: **M15 Schritt 7** („Einteilung nach DIN 8580“, „Grundsätze des Gestaltens“, Klausuraufgabe 7, DIN 8580 in Klausuraufgabe 1). Entschieden beim Bauen:
  - **Eingeteilt wird nach dem Zweck,** nicht nach dem Werkzeug: Nieten ist Fügen, obwohl der Niet verformt wird. Darauf zielen eigene Aufgaben, weil die Namen oft in die Irre führen.
  - **„Stoffeigenschaften ändern“ hat keinen Eintrag zum Zusammenhalt,** die App fragt dort nie danach. Lücken in den Gruppennummern und Sandstrahlen kommen nicht vor (Regel 5 im Plan).
  - **Jede Maßnahme nennt ihren Zweck** („damit …“, „weil …“). Ohne ihn passten meist zwei Anforderungen.
  - **Kostentreppe und Preise sind erfunden** und so gekennzeichnet. Keine Prozentzahl zur Kostenfestlegung, nur: festgelegt wird früh, bezahlt wird spät.
  - **Rangfolge am Lebensende** wie im Kreislaufwirtschaftsgesetz (§ 6): vermeiden, wieder benutzen, recyceln, verbrennen, deponieren.
  - **Beide Themen nur geführt,** weil es fast nichts zu rechnen gibt.
  - **Klausuraufgabe 1 behält 11 Punkte:** Die Frage zu DIN 8580 ersetzt mal die Anlässe, mal Zeit, Kosten und Qualität.
  - Nebenbei behoben: Themen mit einer Ziffer im Namen ließen sich nicht üben (die Adresse führte zur Startseite). Ein Test öffnet jetzt jedes spielbare Thema.
- 31.12.2026: **M15 Schritt 8** („Grundlagen der Umformtechnik“, Klausuraufgabe 6). Entschieden beim Bauen:
  - **Formeln stehen nur in den Grundlagen dabei,** ab Vertiefung und in der Klausur muss man sie können.
  - **Der Umformgrad hat ein Vorzeichen,** in die Umformarbeit geht sein Betrag ein. Zwischenergebnisse werden gerundet und so weitergerechnet, wie sie dastehen.
  - **Fließspannungen, Wirkungsgrade und der höchste Umformgrad je Stufe sind Beispielwerte** und so gekennzeichnet. Eine Zahl zum Ausknicken fragt die App nicht ab.
  - **Textur ist eine Form der Anisotropie.** Zur Wahl steht deshalb „Anisotropie eines Einkristalls“, und gefragt wird, was am besten passt.
  - **Glühen macht die Textur „meist schwächer“,** nie „sicher weg“. Blei und Zinn kommen nicht vor, sie rekristallisieren schon bei Raumtemperatur.
  - **Gestreckte Körner als Beispiel für die Gefügeanisotropie sind ergänzt,** die Vorlesung nennt nur die Namen der beiden Arten.
  - **Drehsinn nur bei zwei Walzen:** Bei mehr Walzen hängt er von der Bauart ab.
  - **Walzen, Schmieden und Tiefziehen im Einzelnen** kommen erst mit Schritt 13.
  - **Klausuraufgabe 6 mischt nur Teile, die sich nicht gegenseitig verraten,** z. B. nie Zwischenglühen neben Blech mit Textur.
- 31.12.2026: **M15 Schritt 9** („Additive Fertigungsverfahren“, „Gestaltung von 3D-Druck-Teilen“, Klausuraufgabe 5, Probeklausur Teil Fertigungsverfahren). Entschieden beim Bauen:
  - **Winkel am Überhang immer gegen die Waagerechte** (90° = gerade Wand); wer von der Senkrechten aus misst, muss umrechnen, das ist ein eigener Fehler.
  - **Strittige Zahlen stehen in der Aufgabe,** nie als Frage: Grenzwinkel, Länge von Brücken, Toleranz, Spalt, Anteil der Düse. Kleinste Wände als Zahl und PETG kommen nicht vor.
  - **Norm:** Die sechs Kategorien heißen auf Deutsch in eigenen Worten mit den englischen Kürzeln; nur der Titel von DIN EN ISO/ASTM 52900 ließ sich frei nachlesen. Das Laminieren von Schichten (SHL) fragt die App nicht.
  - **Stützen beim Laserschmelzen von Metall:** nötig für Halt, Gewicht und Wärme, obwohl Pulver darunter liegt. Quellen: VTT-R-03160-16, Fraunhofer ILT (Auftragschweißen), Leitfaden der Universität Zürich zu SLS.
  - **Große flache Teile verziehen sich auch:** Die App sagt nur „eine große Auflage haftet besser, ein warmes Bett hilft“, nicht „verzieht sich weniger“.
  - **Skizze der Schichten im Bauteil** gehört zu Klausuraufgabe 8 (Schritt 11), **Sintern** zu Schritt 13.
  - **Probeklausur zuerst nur Teil Fertigungsverfahren,** halb so lang wie die Klausur. Offene Antworten hakt man nach der Abgabe selbst ab, die Uhr steht dann. Bestanden ab 40 % bleibt eine Schätzung.
  - **Beträge und Zahlen runden kaufmännisch** (eine 5 wird aufgerundet), auch wenn der Rechner sie knapp verfehlt.
- 01.01.2027: **M11 Schritt 3c-3** (Ausnahmewinkel, Stufe 5). Entschieden beim Bauen:
  - **Eigener Baustein** statt eines Anteils von „Mehrteilig mit Gelenk“: Das Thema steht nur im Lehrbuch, so lässt es sich abwählen.
  - **Die Matrix heißt $K$,** nicht $A$ wie im Buch, weil $A$ schon ein Lager ist.
  - **Nur Winkel von $0^\circ$ bis $90^\circ$,** gemessen zur Waagrechten; in diesem Bereich gibt es genau einen Ausnahmewinkel. Das Bild der Aufgabe steht mindestens $15^\circ$ daneben, damit es nichts verrät.
  - **Bei zwei Teilen nur die zwei Momentengleichungen** ohne weitere Unbekannte (oder der eingehängte Teil allein), nie das volle System mit sechs Zeilen.
  - **Immer auch die Stützkraft dicht neben dem Ausnahmewinkel:** Erst die riesige Zahl zeigt, warum man auch in der Nähe nicht bauen darf.
  - **Bild zum Drehen mit Kurve** statt nur „So wackelt es“: Man sieht, dass die Kraft auf beiden Seiten mit verschiedenem Vorzeichen wächst.
- 01.01.2027: **M11 Schritt 4a** (Klausurmodus Mechanik, Teil 1). Entschieden beim Bauen:
  - **Schritt 4 geteilt:** erst die Klausuraufgaben (4a), die kurzen Fragen für jeden Tag danach (4b). Beides zusammen wäre zu groß für eine Sitzung.
  - **98 Punkte statt glatter 100:** Die neun geschätzten Punktzahlen aus dem Plan bleiben, wie sie sind; der Überblick nennt deshalb nur die 90 Minuten.
  - **„wie Übungsblatt 11 und 12“,** nicht „aus“: Die Aufgaben sind eigene, nur die Art stammt von den Blättern.
  - **Freikörperbild zuerst:** Was die Unbekannten verrät, erscheint erst nach der Wahl des Bildes.
  - **Zu grob gerundet zählt beim Üben voll,** mit dem Hinweis auf die Rundung; erst in der Probeklausur gibt es dafür die halben Punkte, wie in den anderen Fächern. Danach rechnet die App mit der eingetippten Zahl weiter, sonst kostete eine grobe Rundung Folgepunkte.
  - **Gelenkkräfte an einem genannten Teil:** Mit einer falschen Lagerkraft liefern die beiden Teile verschiedene Werte, darum sagt die Frage, wo gerechnet wird.
  - **Abzählen vor dem Rechnen** kostet in Aufgabe 4 zwei Punkte; wer sich verzählt und dazu passend urteilt, bekommt den zweiten.
- 02.01.2027: **M11 Schritt 4b** (kurze Fragen für jeden Tag). Entschieden beim Bauen:
  - **Fünf am Tag,** in fester Mischung: eine zur Wertigkeit, je zwei zu „bestimmt oder nicht“ und „welche Gleichung zuerst“, weil darin mehr verschiedene Fälle stecken.
  - **Fällige Wiederholungen zählen mit:** Wer zwei falsche vom Vortag wiederholt, bekommt noch drei neue. Nur wenn mehr fällig sind, werden es mehr als fünf.
  - **Keine eigene Kachel:** Die Fragen stehen nur hinter „Wiederholen“ auf der Klausur-Karte und im Klausur-Überblick, damit die Liste der Tätigkeiten übersichtlich bleibt.
  - **Eine falsche Frage kommt mit einem anderen Tragwerk wieder,** nie mit demselben Bild, sonst merkt man sich nur die Antwort.
  - **Alle Urteile gleich oft:** Bei „bestimmt oder nicht“ kommen bestimmt, unbestimmt, verschieblich und die Ausnahmefälle etwa gleich oft vor, Raten lohnt sich nicht.
  - **Der Tag wechselt um Mitternacht** nach der Uhr des Geräts. Übersprungene Fragen zählen nicht.
  - **Klausuraufgaben zur Wiederholung bleiben davon getrennt:** Sie dauern viel länger und haben einen eigenen Knopf.
- 02.01.2027: **M11 Schritt 5a** (Fachwerke, Teil 1). Entschieden beim Bauen:
  - **Drei Bausteine, jeder in allen fünf Stufen:** So lässt sich auch nur „Nullstäbe“ üben. Ab Stufe 3 kommen sie auch zusammen in einer Aufgabe vor.
  - **Nullstäbe werden einmal geprüft,** nicht einzeln beim Antippen, sonst findet man sie durch Probieren. Danach steht zu jedem falschen und jedem vergessenen Stab der Grund.
  - **Das Bild steht bei den Nullstäben nur einmal da,** direkt zum Antippen unter der Frage.
  - **Nur Nullstäbe, die man mit den drei Regeln findet:** Fachwerke, in denen ein Stab nur zufällig null ist, kommen nicht vor.
  - **Große Fachwerke rechnet die geführte Aufgabe nicht ganz durch:** Gefragt sind zwei bis drei Knoten, der Rest steht in der Tabelle und läuft mit „Knoten für Knoten“ ab.
  - **Zug und Druck immer mit Farbe und Wort,** damit es auch ohne Farbensehen klar ist.
- 02.01.2027: **M16 Schritt 1** (Seite „Werkzeuge“ mit den 13 Simulatoren). Idee des Nutzers, Entwurf freigegeben am selben Tag. Entschieden beim Bauen:
  - **Eigener Knopf unten,** gleich nach „Start“. Die Schrift der Leiste ist dafür am Handy etwas kleiner, sonst wäre „Einstellungen“ abgeschnitten.
  - **Die fertigen Seiten übernehmen, nicht nachbauen:** Sie wurden dafür gebaut und sind geprüft. Sie liegen als eigene Dateien in der App und laufen offline.
  - **Eigene Zahlen statt Beispielen aus den Unterlagen,** weil App und Repo öffentlich sind. Kennwerte der Vorlesung bleiben, mit dem Schalter „Literaturwerte“.
  - **Fächer ohne Werkzeug blass mit „kommt noch“,** wie bei den Gebieten. So sieht man, wo Graphen zeichnen und die Rechner hinkommen.
  - **Zurück führt dorthin, wo man herkam:** vom Thema aus geöffnet zum Thema, sonst zu den Werkzeugen des Fachs.
  - **Graphen zeichnen (2D und 3D) und die Rechner für Konstruktion erst nach den Klausuren,** je mit eigenem Plan.
