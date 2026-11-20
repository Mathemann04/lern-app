# Physik: Themen, Aufgabenarten und Rechenschemata aus der Vorlesung

Stand: 15.11.2026 (erste Fassung 12.11.2026, geprüft und ergänzt am 15.11.2026,
Protokoll ganz unten). Der Nutzer hat die Unterlagen zu „Physik 1, MB1a“ hochgeladen:
Einführung, Kinematik Teil 1 und 2, Kräfte (Folien mit Lücken, die in der Vorlesung
gefüllt werden), Übungsblätter 1 bis 4 mit Lösungen, eine Mindmap zum Lösen von
Aufgaben und eine einseitige handschriftliche Formelsammlung; dazu Fotos aus dem
Lehrbuch „Physik für Ingenieure“ (Inhaltsverzeichnis und ausgewählte Kapitel, Liste im
Abschnitt „Lehrbuch“). Die Unterlagen selbst
liegen nicht im Repo (Urheberrecht, siehe CLAUDE.md). Hier steht in eigenen Worten,
**welche Arten** es gibt, **nach welchem Schema** man sie löst, welche **Fehler**
naheliegen oder in den Lösungen vorkamen und **wo** sie in der App hinkommen.
Aufgaben entstehen immer aus der Engine mit eigenen Zahlen und eigenen Situationen.

Spalte „Wohin“: M10 = Fach Physik (docs/ROADMAP.md), M7 = Vektoren, M9 = weitere
Mathe-Tätigkeiten, M6b = Bilder. Die Gliederung von M10 in Tätigkeiten steht unten
unter „Vorschlag für M10“; sie wird erst im Plan zu M10 festgelegt.

## Was die Vorlesung abdeckt

| Teil | Themen |
| --- | --- |
| Einführung | physikalische Größe (Zahlenwert mal Einheit), SI-Basisgrößen und abgeleitete Einheiten, Vorsätze ($10^{24}$ bis $10^{-24}$, wichtig: G, M, k, h, c, m, µ, n, p), Einheiten umrechnen, Temperaturskalen, Messabweichungen (zufällig/systematisch, Gauß-Verteilung, Mittelwert, Standardabweichung, $1\sigma$/$2\sigma$/$3\sigma$), signifikante Stellen, Skalare und Vektoren, Vektorrechnung (wie Mathe, Projektion als skalare Komponente), Polar-, Zylinder- und Kugelkoordinaten, Massenpunkt, Koordinaten- und Bezugssystem |
| Kinematik 1 | mittlere und momentane Geschwindigkeit (Sekante und Tangente) und Beschleunigung, $x$-$t$-, $v$-$t$-, $a$-$t$-Diagramme (Steigung und Fläche), Ableiten und Integrieren mit Anfangswert, gleichförmige und gleichmäßig beschleunigte Bewegung (auch mit Startzeit $t_0$), freier Fall, senkrechter Wurf; Drehbewegung: Winkel im Bogenmaß, mittlere und momentane $\omega$ und $\alpha$, Periode und Frequenz, Ort auf der Kreisbahn, Bahngeschwindigkeit, Ketten- und Zahnradtrieb, Tangential- und Radialbeschleunigung, Gegenüberstellung Translation und Rotation |
| Kinematik 2 | Drehbewegung in Vektorform ($\vec v = \vec\omega \times \vec r$, $\vec a = \vec\alpha \times \vec r + \vec\omega \times \vec v$), Überlagerung von Bewegungen, waagerechter und schiefer Wurf in Komponenten, Bahngleichung, Wurfweite und größte Weite, Gipfelhöhe, Wurf von erhöhter Stelle (bester Winkel unter 45°), Vorgehen bei Würfen in fünf Schritten |
| Kräfte | Impuls und Impulserhaltung (auch bei veränderlicher Masse), Newtons drei Axiome und die Überlagerung von Kräften als „4. Axiom“, Masse und Gewicht, Freischneiden, Gleichgewicht in Komponenten, Vorgehen beim 2. Axiom mit Plausibilitätsprüfung, Kraftstoß, Gravitationsgesetz, schiefe Ebene, Normalkraft, Haft-, Gleit- und Rollreibung (Ursachen, Tabelle der Reibungszahlen, Stick-Slip, Stribeck-Kurve), Reibung in Flüssigkeiten und Gasen, Seilkräfte (Körper über Rolle, Kette von Körpern), Federn (Hooke, Kennlinien, parallel und in Reihe, Spannung und Dehnung), Inertialsysteme, Trägheitskräfte (d'Alembert, Aufzug), Zentripetal- und Zentrifugalkraft |
| Teil 4: Trägheitsmoment, Energie, Stöße | Coriolis-Kraft und frei fallender Aufzug (Rest der Kräfte), Drehmoment, Trägheitsmoment (Punktmassen, Integral, Grundkörper, Steiner, Trägheitsradius), $M = I\alpha$, Arbeit (auch als Fläche), Energieformen und Energieerhaltung, Leistung, Stöße (elastisch, vollplastisch, an der Wand, schräg, ballistisches Pendel) |
| Noch ohne Unterlagen | laut Inhaltsübersicht später im Semester: Drehimpuls und Rollen (falls die Vorlesung sie bringt), Schwingungen (frei, gedämpft, erzwungen, Resonanz) und Wellen. Kommen in diese Datei, sobald der Nutzer sie hochlädt |

Die Übungsblätter: Blatt 1 Einheiten, Genauigkeit und gleichförmige Bewegung; Blatt 2
gleichmäßig beschleunigte Bewegung, Fall, Wurf, Einholen, erste Drehbewegungen;
Blatt 3 Diagramme, Ableiten von Ortsfunktionen, Bogenmaß, Drehbewegung; Blatt 4
Bewegungen in Vektorform, waagerechter und schiefer Wurf (eine Aufgabe als frühere
Klausuraufgabe gekennzeichnet). Zu Kräften gibt es noch kein Übungsblatt.

**Klausur:** 90 Minuten; erlaubt sind ein Taschenrechner und ein eigenes A4-Blatt,
beidseitig beschrieben. Zugelassen wird nur, wer vorher einen Eingangstest besteht
(Inhalt noch unbekannt, siehe Fragen unten). In der früheren Klausuraufgabe gibt jede
Teilaufgabe eigene Punkte, auch die Skizze mit Koordinatensystem und jedes einzelne
Diagramm; „skizzieren“ heißt zeichnen und nur mit gegebenen oder berechneten Werten
beschriften. Für die Probeklausur in M10.

## Formelzeichen und Einheiten

| Größe | Zeichen | Einheit | Hinweise |
| --- | --- | --- | --- |
| Ort, Weg, Bogenlänge | $x$, $s$ (beim Wurf $z$ oder $y$ für die Höhe) | m | $\Delta x$ ist die Verschiebung; in der Formelsammlung heißt $\Delta x$ auch die Messunsicherheit |
| Zeit | $t$ | s | $t_0$ Startzeit, $t_s$ Steigzeit, $t_{ges}$ Gesamtzeit |
| Geschwindigkeit | $v$ | m/s = m·s⁻¹ | $\bar v$ oder $v_{gem}$ für den Mittelwert |
| Beschleunigung | $a$, $g$ | m/s² = m·s⁻² | $g = 9{,}81\,\mathrm{m/s^2}$ |
| Masse | $m$ | kg | Basisgröße; nicht g |
| Kraft | $F$ | N = kg·m/s² | |
| Impuls | $p$, für ein System $P = \sum p_i$ | kg·m/s = N·s | |
| Arbeit, Energie | $W$, $E$ | J = N·m = kg·m²/s² | Formelzeichen $W$ nicht mit der Einheit W verwechseln |
| Leistung | $P$ | W = J/s = kg·m²/s³ | $P$ heißt auch der Gesamtimpuls |
| Energieformen | $E_{kin}$, $E_{pot}$, $E_{elast}$; Verformungsarbeit beim Stoß $Q$ | J | $Q$ ist hier keine Wärmemenge im Sinne der Wärmelehre |
| Drehmoment | $M$ | N·m | auf zwei Folien heißt $M$ auch eine Masse ($I = M R_T^2$) |
| Trägheitsmoment | $I$ (Folien), $J$ (Buch, eine Versuchsfolie) | kg·m² | Trägheitsradius $R_T$ in m |
| Drehwinkel | $\theta$ (in Bildern auch $\varphi$) | rad, Umdrehung U, Grad | 1 rad ≈ 57,3° ≈ 0,159 U; eine Umdrehung = 360° = $2\pi$ rad |
| Winkelgeschwindigkeit | $\omega$ (auch „Kreisfrequenz“) | rad/s = s⁻¹ (in Lösungen auch 1/s) | |
| Winkelbeschleunigung | $\alpha$ | rad/s² = s⁻² | $\alpha$ heißt in Wurf- und Kräfteaufgaben auch ein Winkel |
| Frequenz, Drehzahl | $f$ (Drehzahl auch $n$) | Hz = s⁻¹; U/min | |
| Periode | $T$ | s | $T$ heißt in Textbüchern auch die Seilkraft |
| Anzahl Umdrehungen | $N$ | U | $\theta = 2\pi N$ |
| Federkonstante | $k$, in der Technik $D$ (Folien zu Energie: $D$) | N/m = kg/s² | Federkraft dort $F_D$ bzw. $F_{Zug}$ |
| Reibungszahl | $\mu_H$, $\mu_G$, $\mu_R$ | ohne Einheit | kann größer als 1 sein |
| Konstante der Fluidreibung | $d$ | N·s/m = kg/s | kommt bei der Dämpfung wieder |
| Spannung, Dehnung | $\sigma = F/A_0$, $\varepsilon = \Delta L/L_0$ | N/m² (N/mm² = MPa); ohne Einheit, oft % | in der Werkstoffkunde heißt der Querschnitt $S_0$ (docs/WERKSTOFFKUNDE.md); $\varepsilon$ ist in der Formelsammlung auch der Neigungswinkel |
| Gravitationskonstante | $G$ | m³/(kg·s²) | $G \approx 6{,}67 \cdot 10^{-11}$; Erdmasse $\approx 5{,}97 \cdot 10^{24}$ kg, Erdradius $\approx 6371$ km |

Einheiten stehen in den Unterlagen als Bruch (m/s²) und mit negativen Hochzahlen
(m·s⁻²); eingetippte Antworten sollen beides annehmen, ebenso rad/s und 1/s.

## Grundlagen: Einheiten, Messen, Runden

| Art | Schema (kurz) | Typische Fehler | Wohin |
| --- | --- | --- | --- |
| SI-Basisgrößen zuordnen (Wissensfrage) | sieben Basisgrößen: Länge m, Zeit s, Masse kg, Stromstärke A, Temperatur K, Stoffmenge mol, Lichtstärke cd; alle anderen sind abgeleitet; eine Größe ist Zahlenwert mal Einheit, Messen heißt mit einem Normal vergleichen | g statt kg; °C statt K; N oder J für eine Basiseinheit gehalten | M10 (Wissensfragen) |
| Einheiten umrechnen, auch in mehreren Schritten und mit Fremdeinheiten (Meile, Zoll, km/h, U/min) | Umrechnungsfaktor als Bruch mit Wert 1 schreiben, so ausrichten, dass sich die Einheiten kürzen, dann ausrechnen | Faktor falsch herum (3,6 malgenommen statt geteilt); Zwischeneinheit vergessen (Minuten nicht in Sekunden) | M10 |
| Einheiten mit quadrierter Zeit (km/h², U/min²) | Zeitfaktor quadrieren, z. B. $1\,\mathrm{U/min^2} = \frac{2\pi}{3600}\,\mathrm{rad/s^2}$ | nur einmal durch 60 geteilt; $2\pi$ vergessen | M10 |
| Flächen und Volumen umrechnen (mm², cm³, Hektoliter) | Faktor der Länge quadrieren bzw. hoch drei nehmen | Faktor nicht potenziert | M10 |
| Wie oft passt ein kleines Stück in eine Fläche oder ein Volumen? | beides in dieselbe Einheit bringen (Faktor potenzieren), teilen, mit Zehnerpotenz angeben | Faktor nicht potenziert; Kehrwert | M10 |
| Vorsätze | Vorsatz durch Zehnerpotenz ersetzen, Potenzen verrechnen, passenden neuen Vorsatz wählen | µ und m verwechselt, Exponent um 3 daneben | M10 |
| Auf Basiseinheiten zurückführen, Einheit einer Formel prüfen | Definitionsgleichung einsetzen ($F = ma$, $W = Fs$, $P = W/t$), kürzen; Tabelle oben | Quadrat am Meter vergessen (J, W); s² statt s³ beim Watt; Formelzeichen $W$ und Einheit W verwechselt | M10 |
| Temperatur zwischen °C, K und °F | $T/\mathrm{K} = \vartheta/{}^\circ\mathrm{C} + 273{,}15$; $\vartheta_F = \frac95 \vartheta_C + 32$ | 273 statt 273,15; Faktor oder 32 an der falschen Stelle | M10 |
| Genauigkeit einer Angabe ablesen | die letzte angegebene Stelle bestimmt den Bereich: ± eine halbe Einheit dieser Stelle | ± eine ganze Einheit | M10 |
| Signifikante Stellen zählen und Ergebnis runden | Ziffern ungleich 0 und Nullen zwischen ihnen zählen, führende Nullen nicht, nachgestellte nach dem Komma schon; das Ergebnis hat so viele signifikante Stellen wie die ungenaueste Angabe (Regel der Vorlesung für Produkte und Quotienten; eine eigene Regel für Summen kommt nicht vor); erst am Ende runden; bei Mehrdeutigkeit Zehnerpotenz-Schreibweise | führende Nullen mitgezählt; Zwischennull oder Endnull nach dem Komma nicht gezählt; $1$ und $1{,}000$ gleichgesetzt; Nachkommastellen statt signifikanter Stellen gezählt; zu früh gerundet; Anzeige des Rechners übernommen | M10 |
| Messergebnis mit Unsicherheit sinnvoll schreiben | $x = \bar x \pm \Delta x$; die letzte Stelle des Werts liegt in der Größenordnung der Unsicherheit | viel mehr Stellen, als die Unsicherheit hergibt | M10 |
| Messreihe auswerten | Mittelwert, Abweichungen, Quadrate, Summe durch $n-1$, Wurzel; Ergebnis $\bar x \pm k\sigma$ sinnvoll gerundet | durch $n$ geteilt; Wurzel vergessen; Abweichungen ohne Quadrat (heben sich auf) | M10 |
| Zufällige oder systematische Abweichung? (Wissensfrage) | systematisch: unter gleichen Bedingungen gleich groß, meist mit festem Vorzeichen; Ursachen Umwelt (Temperatur, Störfelder), Gerät und Verfahren (Kalibrierung, schräges Ablesen), Drift; verringern und mit anderem Verfahren vergleichen. Zufällig: nicht vermeidbar und nicht vorhersagbar, streut, durch Mehrfachmessung erfassbar, Mitteln macht sie kleiner. Nur eindeutige Beispiele verwenden | „Mitteln beseitigt auch systematische Abweichungen (Drift)“; „zufällige Abweichungen lassen sich ganz vermeiden“; „systematisch heißt immer dasselbe Vorzeichen“ | M10 (Wissensfragen) |
| Gauß-Kurve lesen (Wissensfrage, mit Bild) | Maximum beim Mittelwert, Breite entspricht $\sigma$, breitere Kurve ist flacher; Zielscheiben: Streuung (zufällig) gegen Versatz (systematisch) | die höhere Kurve für die mit der größeren Streuung gehalten | M10 mit M6b |
| Skalar oder Vektor? (Wissensfrage) | Skalar: Zahlenwert und Einheit genügen (Masse, Zeit, Temperatur, Energie); Vektor: zusätzlich eine Richtung (Verschiebung, Geschwindigkeit, Beschleunigung, Kraft); der Betrag ist ein Skalar ≥ 0 | Energie oder Temperatur als Vektor; negativer Betrag | M10 (Wissensfragen) |
| Verschiebungen nacheinander (Himmelsrichtungen) | Osten = $+x$, Norden = $+y$; komponentenweise addieren; Betrag mit Pythagoras, Richtung über $\arctan\frac{s_y}{s_x}$ (Quadrant beachten); die Reihenfolge ist egal | Beträge einfach addiert; Winkel gegen die falsche Achse; Rückweg ohne Minus | M10 (nutzt M7) |
| Vektoren: Summe, Vielfaches, Betrag, Einheitsvektor, Skalarprodukt, Winkel, Projektion, Kreuzprodukt, senkrecht/parallel | wie in Mathe (docs/AUFGABENARTEN.md), aber: **Projektion** heißt in der Vorlesung die skalare Komponente $b_{\parallel a} = \frac{\vec a \cdot \vec b}{\vert \vec a\vert } = \vert \vec b\vert  \cos\beta$; sie kann negativ sein. Vielfaches: $\vert \lambda\vert  > 1$ streckt, $\vert \lambda\vert  < 1$ staucht, $\lambda < 0$ kehrt die Richtung um. Kreuzprodukt: Richtung nach der Rechte-Hand-Regel, $\vec b \times \vec a = -\vec a \times \vec b$, Betrag = Fläche des Parallelogramms | Skalarprodukt als Vektor; Projektion als Betrag genommen (Vorzeichen verloren); „negativer Faktor ändert nur die Länge“; Vorzeichen der mittleren Komponente beim Kreuzprodukt; Reihenfolge beim Kreuzprodukt vertauscht; durch den Betrag zum Quadrat geteilt; bei Vektoren mit Termen in $t$ das Minus nicht auf alle Summanden einer Komponente verteilt | M7 (Mathe), in Physik anwenden |
| Koordinaten umrechnen (polar, Zylinder, Kugel) | Polar: $x = r\cos\varphi$, $y = r\sin\varphi$; Zylinder zusätzlich $z$; Kugel: $x = r\sin\theta\cos\varphi$, $y = r\sin\theta\sin\varphi$, $z = r\cos\theta$, dabei misst $\theta$ von der $z$-Achse aus und $\varphi$ in der $xy$-Ebene von der $x$-Achse aus. Zurück: polar und Zylinder $r = \sqrt{x^2 + y^2}$, Kugel $r = \sqrt{x^2 + y^2 + z^2}$ und $\theta = \arccos\frac zr$; Winkel $\varphi$ nach Quadrant | sin und cos bei $\theta$ vertauscht; $\theta$ von der $xy$-Ebene aus gemessen; $r$ bei Zylinder (Abstand zur $z$-Achse) und Kugel (Abstand zum Ursprung) verwechselt; Quadrant übersehen | M7 oder M9 (Mathe) |
| Koordinaten- und Bezugssystem wählen (Wissensfrage) | Drehung → Polar- oder Kugelkoordinaten, Fall und Wurf → kartesisch; in einem unbeschleunigten System sind Ursprung, Achsrichtung und Startzeit frei wählbar; Massenpunkt, wenn die Bahn viel größer als der Körper ist und seine Eigendrehung keine Rolle spielt | „der Ursprung muss am Startpunkt liegen“; Massenpunkt bei der Eigendrehung eines Körpers | M10 (Wissensfragen) |

## Bewegungen geradeaus (Kinematik)

Grundformeln bei konstanter Beschleunigung (die Engine rechnet sie, die App zeigt sie
auf Lernkarten): $v = v_0 + a(t - t_0)$,
$x = x_0 + v_0 (t - t_0) + \frac a2 (t - t_0)^2$, meist mit $t_0 = 0$;
$v^2 = v_0^2 + 2a(x - x_0)$; ohne $a$: $x = x_0 + \bar v\,t$ mit
$\bar v = \frac{v_0 + v}{2}$ (nur bei konstantem $a$). Mittelwerte allgemein:
$\bar v = \frac{x_2 - x_1}{t_2 - t_1}$ (Verschiebung durch Zeit),
$\bar a = \frac{v_2 - v_1}{t_2 - t_1}$. Beim Fall $a = -g$ mit der Achse nach oben,
$g = 9{,}81\,\mathrm{m/s^2}$.

| Art | Schema (kurz) | Typische Fehler | Wohin |
| --- | --- | --- | --- |
| Mittlere Geschwindigkeit aus zwei Orten und einer Zeitspanne | Achse festlegen, $\Delta x = x_2 - x_1$ mit Vorzeichen, durch $\Delta t$; negativ heißt gegen die Achse | Betrag statt Differenz; $x_1 - x_2$; Weg und Verschiebung gleichgesetzt (bei Richtungswechsel) | M10 |
| Mittlere und momentane Geschwindigkeit aus dem $x$-$t$-Diagramm | mittlere = Steigung der Sekante, momentane = Steigung der Tangente; Hochpunkt heißt $v = 0$, fallende Kurve heißt $v < 0$ | Sekante statt Tangente; Ortswert als Geschwindigkeit gelesen | M10 mit M6b |
| Mittlere Beschleunigung | $\bar a = \frac{v_2 - v_1}{t_2 - t_1}$, Einheiten vorher angleichen (km/h pro s in m/s²) | $v_1 - v_2$; Bremsen ohne Minus; km/h pro s als m/s² übernommen | M10 |
| Ist das eine Beschleunigung? (Wissensfrage) | Beschleunigung ist ein Vektor: auch Bremsen und eine Kurve bei gleichem Tempo sind Beschleunigungen | „gleichförmige Kreisbewegung ist unbeschleunigt“ | M10 (Wissensfragen) |
| Fahrt in Abschnitten mit verschiedenen Geschwindigkeiten, auch als Diagramm | je Abschnitt gilt die kleinere von zwei Grenzen (Vorgabe der Strecke, Höchstwert des Fahrzeugs), $t = s/v$, Zeiten addieren; ein später startendes Fahrzeug um die Wartezeit verschieben; mittlere Geschwindigkeit = Verschiebung durch Gesamtzeit (bei gleichbleibender Richtung gleich dem Gesamtweg); $x$-$t$ als Streckenzug, $v$-$t$ als Treppe | Mittelwert der Geschwindigkeiten statt Verschiebung durch Gesamtzeit; Wartezeit vergessen; die falsche Grenze genommen; Einheiten gemischt | M10 mit M6b |
| Messpunkte → Gerade → Bewegungsgleichung → Wert vorhersagen | Steigung als Geschwindigkeit, Achsenabschnitt als Startort, $x(t) = vt + x_0$ | Startort vergessen | M10 |
| Zeit, Weg oder Endgeschwindigkeit beim Beschleunigen oder Bremsen | Einheiten in SI, passende Grundformel wählen (die, in der die gesuchte und nur bekannte Größen stehen; ohne $a$ die Formel mit $\bar v$), allgemein umstellen, einsetzen | Bremsen mit $a > 0$; $\frac12$ vergessen; $v^2 = 2ax$ ohne $v_0$; $t_0 \ne 0$ übersehen; km/h nicht umgerechnet; Faktorfragen: doppelte Geschwindigkeit gibt bei gleicher Verzögerung vierfachen Bremsweg, aber doppelte Bremszeit | M10 |
| Freier Fall aus der Ruhe | $t = \sqrt{2h/g}$, $v = gt = \sqrt{2gh}$ | Wurzel vergessen; Masse eingesetzt (ablenkende Angabe) | M10 |
| Senkrechter Wurf nach oben | Achse nach oben, $a = -g$; Gipfel bei $v = 0$: $t_s = v_0/g$, $h = \frac{v_0^2}{2g}$; Rückkehr nach $2t_s$ mit $-v_0$ | $+g$ bei Achse nach oben; Steigzeit und Flugzeit verwechselt; im Gipfel $a = 0$ | M10 |
| Fallhöhe aus der Aufprallgeschwindigkeit und umgekehrt | Zeit aus $v = -gt$ in $y(t)$ einsetzen, ergibt $h = \frac{v^2}{2g}$ | Vorzeichen der Geschwindigkeit nach unten | M10 |
| $v$-$t$-Geraden fallender und geworfener Körper zuordnen | Achse nach oben: Startwert ist der Achsenabschnitt (Wurf nach unten negativ), Steigung $-g$; gleiche Beschleunigung heißt parallele Geraden | Startwert beim Wurf nach unten positiv; geworfener Körper bekommt eine steilere Gerade; Gerade mit positiver Steigung | M10 mit M6b |
| Einholen oder Treffen zweier Körper | ein gemeinsamer Nullpunkt, beide Ortsfunktionen aufstellen (späterer Start mit $t - t_0$), Orte gleichsetzen, quadratische Gleichung in $t$ lösen, sinnvolle Lösung wählen und die andere deuten | Startort mit falschem Vorzeichen; Zeitverschiebung vergessen; negative oder unpassende Zeit behalten | M10 |
| Bewegung in mehreren Abschnitten (Fall, Bremsen, gleichmäßiges Sinken) | Skizze, je Abschnitt Art der Bewegung und Größen, Endwerte eines Abschnitts sind Startwerte des nächsten; zuletzt $a$-$t$-, $v$-$t$-, $x$-$t$-Diagramm | Startwert nicht übernommen; zu viele, einander widersprechende Angaben nicht bemerkt | M10 |
| Diagramme ineinander umwandeln ($x$ → $v$ → $a$ über die Steigung, zurück über die Fläche) | abschnittsweise: konstante Steigung gibt eine Stufe, Knick gibt einen Sprung; Fläche unter $v(t)$ ist die Verschiebung | Fläche und Steigung verwechselt; Startwert beim Integrieren vergessen | M10 mit M6b (Bilder) |
| Diagramm und Situation zuordnen (Wissensfrage) | auf Vorzeichen, waagerechte Stücke, Geraden und Grenzwerte achten | Steigung von $x$-$t$ als Beschleunigung gelesen | M10 mit M6b |
| Ortsfunktion als Polynom: mittlere und momentane Geschwindigkeit, Beschleunigung | $\bar v = \frac{x(t_2) - x(t_1)}{t_2 - t_1}$, $v = \dot x$, $a = \ddot x$ | mittlere und momentane Geschwindigkeit verwechselt | M10 (nutzt „Ableiten“) |
| Geschwindigkeit als Funktion (auch als Vektor): einsetzen, ableiten, integrieren mit Startort | komponentenweise; Integrationskonstante = Startwert | Konstante vergessen | M10 (nutzt „Ableiten“, Integrieren aus M9) |

## Würfe

Formeln (Winkel $\varphi$ gegen die Waagerechte, Abwurf in der Höhe $z_0$, meist
$z_0 = 0$): $v_{0x} = v_0 \cos\varphi$, $v_{0z} = v_0 \sin\varphi$,
$x = v_0 \cos\varphi \cdot t$, $z = z_0 + v_0 \sin\varphi \cdot t - \frac g2 t^2$,
Bahngleichung (für $z_0 = 0$) $z(x) = -\frac{g}{2 v_0^2 \cos^2\varphi} x^2 + \tan\varphi \cdot x$,
Steigzeit $t_s = \frac{v_0 \sin\varphi}{g}$, Gipfelhöhe
$h_s = \frac{v_0^2 \sin^2\varphi}{2g}$, Wurfweite $x_W = \frac{v_0^2 \sin 2\varphi}{g}$,
größte Weite $\frac{v_0^2}{g}$ bei 45° (Weite und 45° nur bei gleicher Abwurf- und
Landehöhe).

**Achtung:** Die Formelsammlung hat bei der Gipfelhöhe einen Fehler (der Faktor
$\frac12$ fehlt) und unter der Bahngleichung einen falschen Zwischenschritt; alle
Fehler in den Unterlagen stehen unter „Fehler in den Unterlagen“. Richtig ist, was
die Engine nachrechnet.

| Art | Schema (kurz) | Typische Fehler | Wohin |
| --- | --- | --- | --- |
| Vorgehen bei jedem Wurf (Schema der Vorlesung, fünf Schritte) | 1. Situation ansehen, 2. Koordinatensystem wählen, 3. Bewegung in waagerecht (gleichförmig) und senkrecht (gleichmäßig beschleunigt) aufteilen und die Angaben zuordnen, 4. Richtungen getrennt rechnen, verbunden wird immer über die Zeit, 5. Ergebnisse wieder zusammensetzen (Betrag $v = \sqrt{v_x^2 + v_z^2}$, Aufprallwinkel über $\tan\beta = \frac{v_z}{v_x}$, Bahn $z(x)$) | Richtungen vermischt; Schritt 5 vergessen (nur eine Komponente angegeben) | M10 (Schritte im geführten Modus) |
| Waagerechter Wurf von einer Höhe | Fallzeit aus der Höhe $t = \sqrt{2h/g}$, Weite $d = v_0 t$; Aufprallgeschwindigkeit aus beiden Komponenten | Weite mit der Höhe statt mit der Zeit gerechnet | M10 |
| Wurf in vier Diagrammen ($x$-$t$, $v_x$-$t$, $z$-$t$, $v_z$-$t$) | $x$-$t$ Gerade, $v_x$-$t$ waagerecht, $z$-$t$ nach unten geöffnete Parabel bis zum Aufprall, $v_z$-$t$ fallende Gerade; nur mit gegebenen oder berechneten Werten beschriften | $v_x$ fällt; $z$-$t$ als Gerade | M10 mit M6b |
| Waagerechter Wurf mit Ziel oder Hindernis: kleinste und größte Anfangsgeschwindigkeit | Zeit aus der einen Richtung holen, in die andere einsetzen; je Grenze einmal; Toleranz des Ziels ergibt einen Bereich für $v_0$ | nur eine Grenze bestimmt | M10 |
| Abwurfwinkel und Komponenten aus Betrag und einer Komponente | $\varphi = \arcsin\frac{v_{0z}}{v_0}$, $v_{0x} = v_0 \cos\varphi$; umgekehrt $v_0 = \frac{v_{0x}}{\cos\varphi}$ | sin und cos vertauscht; mit $\cos$ malgenommen statt geteilt; Rechner im Bogenmaß | M10 |
| Anfangsgeschwindigkeit aus einem Ort zu einer Zeit | $v_{0x} = \frac{\Delta x}{t}$, $v_{0z} = \frac{\Delta z}{t} + \frac12 g t$ | $v_{0z} = \frac{\Delta z}{t}$ | M10 |
| Wurfweite und Gipfelhöhe beim schiefen Wurf | Komponenten bilden, Formeln anwenden oder herleiten (Gipfel bei $v_z = 0$; Weite aus $z = 0$ mit $x \ne 0$; bei gleicher Abwurf- und Landehöhe auch $h_s = z(x_W/2)$) | $\sin\varphi$ statt $\sin 2\varphi$; Quadrat am Sinus vergessen; $\frac12$ bei $h_s$ vergessen; triviale Lösung $x = 0$ genommen | M10 |
| Schiefer Wurf mit anderer oder unbekannter Landehöhe | aus Weite und Flugzeit $v_{0x} = \Delta x / t$, dann $v_0$ und $v_{0z}$; Ort zu einer Zeit über $z(t)$; quadratische Gleichung in $t$, positive Lösung; keine Symmetrie, keine Weitenformel | Weitenformel oder $h_s = z(x_W/2)$ trotzdem benutzt; mit gerundetem Zwischenwert weitergerechnet | M10 (Stufe „Klausurniveau“) |
| Verständnisfragen zum Wurf | $v_x$ bleibt gleich, $v_z$ ändert sich gleichmäßig, Beschleunigung überall $(0, -g)$, auch im Gipfel; ein waagerecht geworfener und ein gleichzeitig fallen gelassener Körper landen gleichzeitig; eine zusätzliche waagerechte Geschwindigkeit ändert Steigzeit, Gipfelhöhe und Flugzeit nicht; $\varphi$ und $90^\circ - \varphi$ geben dieselbe Weite, der steilere Wurf geht höher; Masse spielt ohne Luftwiderstand keine Rolle; von erhöhter Stelle liegt der beste Winkel unter 45° | „im Gipfel ist $a = 0$“; „$v_x$ wird kleiner“; „der geworfene Körper braucht länger“; „schwere Körper fallen schneller“ | M10 (Wissensfragen) |

## Drehbewegungen

Formeln: $\theta = \frac sr$ in rad, eine Umdrehung $= 360^\circ = 2\pi$ rad,
$\bar\omega = \frac{\Delta\theta}{\Delta t}$, $\omega = \dot\theta$,
$\bar\alpha = \frac{\Delta\omega}{\Delta t}$, $\alpha = \dot\omega$,
$\omega = \frac{2\pi}{T} = 2\pi f$, $v = r\omega$, $a_t = r\alpha$,
$a_r = \frac{v^2}{r} = \omega^2 r$, Gesamtbeschleunigung $a = \sqrt{a_t^2 + a_r^2}$;
bei konstantem $\alpha$ dieselben Formeln wie geradeaus ($\omega = \omega_0 + \alpha t$,
$\theta = \omega_0 t + \frac12 \alpha t^2$, $\omega^2 = \omega_0^2 + 2\alpha\theta$,
$\bar\omega = \frac{\omega_0 + \omega}{2}$; aus der Ruhe $\omega = \sqrt{2\alpha\theta}$
und $a_r = r\alpha^2 t^2$). Vektorform: $\vec\omega$ und $\vec\alpha$ liegen auf der
Drehachse (Rechte-Hand-Regel, gegen den Uhrzeigersinn zeigt $\vec\omega$ aus der Ebene
heraus), $\vec v = \vec\omega \times \vec r$ mit $|\vec v| = \omega r_\perp$,
$\vec a = \vec\alpha \times \vec r + \vec\omega \times \vec v$ (tangentialer plus
radialer Anteil), $\vec a_r = -\omega^2 \vec r$.

| Art | Schema (kurz) | Typische Fehler | Wohin |
| --- | --- | --- | --- |
| Grad, Bogenmaß und Umdrehungen umrechnen; Bogenlänge | $\theta = \varphi \cdot \frac{2\pi}{360^\circ}$, $N = \frac{\theta}{2\pi}$, $s = r\theta$ mit $r = d/2$ | Durchmesser statt Radius; mit Grad gerechnet; Umdrehungen und rad verwechselt | M10 |
| Ort auf der Kreisbahn zur Zeit $t$ | $\theta(t) = \theta_0 + \omega t$, dann $x = r\cos\theta$, $y = r\sin\theta$ | Rechner auf Grad; $\theta_0$ vergessen | M10 |
| Winkelgeschwindigkeit periodischer Drehungen | $\omega = \frac{2\pi}{T}$, $T$ in Sekunden | $\omega = f$ statt $2\pi f$; Periode nicht in Sekunden; falsche Periode (z. B. Stundenzeiger 24 h statt 12 h) | M10 |
| Drehzahl in U/min | in rad/s mit $\frac{2\pi}{60}$ | $2\pi$ oder 60 vergessen | M10 |
| Winkelbeschleunigung aus einer Drehzahländerung | $\alpha = \frac{\Delta n}{\Delta t}$ (auch in U/min², Zeit in min), Umdrehungen = mittlere Drehzahl mal Zeit | Minuten und Sekunden gemischt; Enddrehzahl statt Mittelwert; $2\pi$ vergessen | M10 |
| Gleichmäßig beschleunigte Drehung aus der Ruhe | $\omega = \alpha t$, $\theta = \frac12 \alpha t^2$, $N = \frac{\theta}{2\pi}$, $f = \frac{\omega}{2\pi}$ | wie geradeaus ($\frac12$ vergessen) | M10 |
| Anfangswinkelgeschwindigkeit aus dem Winkel in einem Zeitabschnitt | $\theta = \omega_0 t + \frac12 \alpha t^2$ nach $\omega_0$ umstellen; Vorlaufzeit $t = \frac{\omega_0}{\alpha}$ | – | M10 |
| Drehwinkel als Funktion der Zeit gegeben | Koeffizientenvergleich mit $\frac12 \alpha t^2$ oder ableiten, dann $v = r\omega$, $a_t = r\alpha$ | $\alpha$ gleich dem Koeffizienten statt doppelt so groß | M10 |
| Beschleunigung eines Punkts bei beschleunigter Drehung | $a_t = r\alpha$, $a_r = \omega(t)^2 r$, $a = \sqrt{a_t^2 + a_r^2}$; $a_r \ne 0$, sobald $\omega \ne 0$ | $a_t + a_r$ einfach addiert; $a_r$ vergessen; $\omega_0$ statt $\omega(t)$ | M10 |
| Bahngeschwindigkeit als Kreuzprodukt | $\vec v = \vec\omega \times \vec r$, Richtung von $\vec\omega$ nach der Rechte-Hand-Regel | Reihenfolge $\vec r \times \vec\omega$ (falsches Vorzeichen); $\vert \vec r\vert $ statt $r_\perp$ | M10 mit M7 |
| Ketten- und Zahnradtrieb | gleiche Bahngeschwindigkeit am Umfang: $\omega_1 r_1 = \omega_2 r_2$ | gleiches $\omega$ angenommen | M10 |
| Drehung und Fall oder Wurf gekoppelt | Zeit aus der Bewegung geradeaus; dann Drehwinkel oder Umdrehungen in dieser Zeit; umgekehrt aus gegebenen Umdrehungen $\theta = 2\pi N$, $\alpha = \frac{2\theta}{t^2}$, $\omega = \alpha t$ | ablenkende Angaben (Masse, falsche Höhe) benutzt; $N$ nicht mit $2\pi$ multipliziert; $\omega = \theta / t$ (Mittelwert statt Endwert); „ein waagerechter Absprung verlängert die Fallzeit“ | M10 (Stufe „Klausurniveau“) |
| Verständnisfragen | alle Punkte eines starren Körpers haben dasselbe $\omega$ und dasselbe $\alpha$, außen größeres $v$; $a_r$ zeigt zur Mitte; gegen den Uhrzeigersinn positiv | gleiche Bahngeschwindigkeit für alle Punkte; $a_r = \frac vr$ | M10 (Wissensfragen) |

## Kräfte

Formeln: $\vec p = m\vec v$, Gesamtimpuls $\vec P = \sum \vec p_i$ bleibt in einem
abgeschlossenen System erhalten (zwei Körper auf einer Geraden:
$m_1 v_{10} + m_2 v_{20} = m_1 v_1 + m_2 v_2$, Index 0 für vorher);
$\vec F = \frac{d\vec p}{dt} = m\frac{d\vec v}{dt} + \vec v\frac{dm}{dt}$, bei fester
Masse $\vec F_{res} = m\vec a$ (in der App nur bei fester Masse oder bei Masse, die aus
der Ruhe aufgenommen wird); $\vec F_{1 \to 2} = -\vec F_{2 \to 1}$; Kräfte überlagern
sich ungestört („4. Axiom“); Gleichgewicht $\sum F_x = 0$, $\sum F_y = 0$,
$\sum F_z = 0$; Kraftstoß $\Delta\vec P = \int_{t_1}^{t_2} \vec F\,dt$, bei konstanter
Kraft $F\Delta t$; $F_G = G\frac{m_1 m_2}{r^2}$ mit $r$ als Abstand der Mittelpunkte;
schiefe Ebene $F_{G,\parallel} = F_H = mg\sin\alpha$ und
$F_{G,\perp} = mg\cos\alpha$, Normalkraft gleich groß, aber aus der Ebene heraus;
Reibung: größtmögliche Haftreibung $\mu_H F_N$ (tatsächliche Haftreibung
$F_{RH} \le \mu_H F_N$, sie ist so groß wie nötig), $F_{RG} = \mu_G F_N$,
$F_{RR} = \mu_R F_N$, meist $\mu_H > \mu_G > \mu_R$; Haften auf der Schräge solange
$\tan\alpha \le \mu_H$, Grenzwinkel $\tan\alpha_{grenz} = \mu_H$ (unabhängig von der
Masse); Reibung im Fluid laminar $F_R = -d\,v$, turbulent $F_R \sim v^2$; Feder
$F = -kx$ (in der Technik $D$), parallel $D = \sum D_i$, in Reihe
$\frac1D = \sum \frac{1}{D_i}$ (zwei Federn $D = \frac{D_1 D_2}{D_1 + D_2}$);
Trägheitskraft $\vec F_T = -m\vec a$ (entgegen der Beschleunigung des Bezugssystems);
Zentripetalkraft $m\frac{v^2}{r} = m\omega^2 r = m\omega v$ zur Mitte, die
Zentrifugalkraft $\vec F_Z = -m\vec a_r$ ist die gleich große Trägheitskraft nach
außen im mitbewegten System.

Kräfteparallelogramm (Schreibweise der Formelsammlung, alle Winkel gegen die
$x$-Achse: $F_1$ unter $\alpha$, $F_2$ unter $\beta$, Resultierende $F$ unter
$\gamma$; der Winkel zwischen den Kräften ist $\beta - \alpha$):
$F = \sqrt{F_1^2 + F_2^2 + 2F_1F_2\cos(\beta - \alpha)}$,
$\gamma = \arctan\frac{F_y}{F_x}$ (Quadrant beachten); Zerlegung von $F$ in zwei
Richtungen $F_1 = F\frac{\sin(\beta - \gamma)}{\sin(\beta - \alpha)}$,
$F_2 = F\frac{\sin(\gamma - \alpha)}{\sin(\beta - \alpha)}$; Richtungen aus drei
Beträgen $\alpha = \gamma - \arccos\frac{F^2 + F_1^2 - F_2^2}{2FF_1}$,
$\beta = \gamma + \arccos\frac{F^2 + F_2^2 - F_1^2}{2FF_2}$. Last an zwei Seilen mit
Winkeln $\alpha$ und $\beta$ gegen die Waagerechte:
$F_1 = F_G\frac{\cos\beta}{\sin(\alpha + \beta)}$,
$F_2 = F_G\frac{\cos\alpha}{\sin(\alpha + \beta)}$ (Seil 1 unter $\alpha$).

| Art | Schema (kurz) | Typische Fehler | Wohin |
| --- | --- | --- | --- |
| Vorgehen beim 2. Axiom (Schema der Vorlesung) | Übersichtsskizze; Körper freischneiden; Kräftediagramm mit allen Kräften auf diesen Körper; Achsen wählen (eine in Richtung der Beschleunigung, wenn sie bekannt ist; an Flächen parallel und senkrecht dazu); $\sum \vec F = m\vec a$ in Komponenten; allgemein lösen; Plausibilität prüfen (Einheit, Grenzfälle in der allgemeinen Lösung) | Kräfte vergessen oder doppelt; actio und reactio am selben Körper | M10 (Schritte im geführten Modus) |
| Freikörperbild: welche Kräfte wirken? (Auswahl oder Pfeile antippen) | nur Kräfte auf den freigeschnittenen Körper; Gewicht und Normalkraft sind kein Paar nach dem 3. Axiom (ebenso Seilkraft und Gewicht an einer hängenden Last: das ist Gleichgewicht); die Normalkraft zeigt aus der Fläche heraus, die Gegenkraft $F'_N$ wirkt auf die Unterlage | Gewicht und Normalkraft als actio und reactio; Normalkraft in die Fläche hinein gezeichnet; Kraft in Bewegungsrichtung bei konstanter Geschwindigkeit | M10 mit M6b |
| Kraft, Masse oder Beschleunigung; Brems- oder Antriebskraft aus Weg oder Zeit | Einheiten in SI, $a$ aus der Bewegungsgleichung, $F = ma$; Masse aus Gewicht $m = F_G/g$; Faktorfragen: doppelte Anfangsgeschwindigkeit bei gleicher Kraft gibt vierfachen Weg und doppelte Zeit | km/h nicht umgerechnet; Masse und Gewicht verwechselt; $g$ vergessen oder doppelt; Faktor für Weg und Zeit gleich angenommen | M10 |
| Kraft bei veränderlicher Masse | $F = v\frac{dm}{dt}$, wenn Material aus der Ruhe aufgenommen und mit konstanter Geschwindigkeit weiterbewegt wird | Glied mit $\frac{dm}{dt}$ vergessen | M10 (nutzt „Ableiten“) |
| Gewicht auf anderen Himmelskörpern, $g$ aus dem Gravitationsgesetz | $g = G\frac{M}{R^2}$; Masse bleibt, Gewicht ändert sich; beide Körper ziehen gleich stark aneinander | „Masse ist auf dem Mond kleiner“; $r$ nicht quadriert; $r$ als Höhe über dem Boden statt als Abstand der Mittelpunkte; „der schwerere Körper zieht stärker“ | M10 |
| Aufhängung an zwei Seilen | Freikörperbild am Knoten, Seilkräfte zerlegen, zwei Gleichungen, zwei Unbekannte lösen (oder Formel oben) | sin und cos vertauscht; Winkel gegen die falsche Achse | M10 (nutzt Gleichungssysteme aus M9) |
| Kräfte addieren und zerlegen (Kräfteparallelogramm) | komponentenweise oder mit Kosinus- und Sinussatz (Formeln oben), Richtung über arctan | Beträge einfach addiert; Quadrant übersehen | M10 |
| Schiefe Ebene: Hangabtrieb, Normalkraft; rutscht der Körper? Beschleunigung beim Gleiten | Neigung aus Maßen $\sin\alpha = \frac hl$, $\tan\alpha = \frac hb$ (Höhe, Länge, Grundseite); Zerlegung; $\tan\alpha$ mit $\mu_H$ vergleichen; $a = g(\sin\alpha - \mu_G\cos\alpha)$; umgekehrt $\mu_H$ aus dem Grenzwinkel | sin und cos vertauscht; $F_N = mg$ auch auf der Schräge; $\mu_H$ statt $\mu_G$ beim Gleiten; „ein schwerer Körper rutscht früher“ | M10 |
| Zusätzliche Kraft am Hang oder auf der Ebene | Achsen entlang der Schräge, Newton in Hangrichtung; die Richtung der gesuchten Kraft ergibt sich aus dem Vorzeichen (bergauf oder bergab); Normalkraft $mg \pm F_\perp$ bei Drücken oder Ziehen | Richtung vorher festgelegt; Normalkraft nicht angepasst | M10 |
| Reibung bei wachsender Zugkraft | Grenze $\mu_H F_N$ ausrechnen; darunter ist die Reibung gleich der Zugkraft (Körper bleibt stehen), darüber gilt $\mu_G F_N$ | Haftreibung immer gleich $\mu_H F_N$ | M10 |
| Körper auf dem Tisch, über eine Rolle mit hängendem Körper verbunden (auch mit Reibung) | je Körper ein Freikörperbild, gleiche Beschleunigung und gleiche Seilkraft; $a = \frac{m}{M + m} g$ ohne Reibung | Seilkraft = Gewicht des hängenden Körpers; $a = g$; eine Masse vergessen | M10 |
| Kette von Körpern an einem Seil | $a = \frac{F}{\sum m}$; Seilkraft an einer Stelle = Masse dahinter mal $a$ | falsche Teilmasse | M10 |
| Federn | Auslenkung oder Kraft mit $F = kx$; parallel: gleiche Auslenkung, Kräfte addieren sich; in Reihe: gleiche Kraft, Auslenkungen addieren sich; Ersatzfeder mit den Formeln oben | Formeln für parallel und Reihe vertauscht; Vorzeichen; Spannkraft eines an beiden Enden gezogenen Gummis doppelt gerechnet | M10 (nutzt „Brüche“) |
| Aufzug und Trägheitskräfte | scheinbares Gewicht $m(g + a)$ bei Beschleunigung nach oben, $m(g - a)$ nach unten; Feder im Aufzug $x = \frac{m(g + a)}{D}$; d'Alembert: $\sum \vec F + \vec F_T = 0$ | Vorzeichen nach der Fahrtrichtung statt nach der Richtung der Beschleunigung (wer abwärts fährt und bremst, ist scheinbar schwerer) | M10 |
| Kreisbewegung | Zentripetalkraft $m\frac{v^2}{r} = m\omega^2 r = m\omega v$, Umrechnung $v = \omega r$ | $\frac vr$ statt $\frac{v^2}{r}$; Zentrifugalkraft im ruhenden System als echte Kraft; Zentrifugalkraft als Gegenkraft nach dem 3. Axiom | M10 |
| Impuls und Kraftstoß | $p = mv$; $\Delta p = F\Delta t$, bei veränderlicher Kraft Fläche unter dem $F$-$t$-Diagramm (abschnittsweise oder integrieren); Impulserhaltung (Stöße folgen später) | Vorzeichen der Richtung; Höchstkraft mal Zeit | M10 mit M6b |
| Einheiten der Kräfte prüfen | $[k] = \mathrm{N/m} = \mathrm{kg/s^2}$, $[d] = \mathrm{N\,s/m} = \mathrm{kg/s}$, $[G] = \mathrm{m^3/(kg\,s^2)}$ | – | M10 |
| Wissensfragen zur Reibung | Reibung hängt nicht von der Größe der Auflagefläche ab; Rollreibung entsteht durch Verformung; Reibungszahlen hängen von den Stoffpaaren und vom Zustand ab (trocken, geschmiert, nass), es gibt eine Tabelle in der Vorlesung; Stick-Slip entsteht, weil $\mu_H > \mu_G$, Abhilfe durch Werkstoffwahl oder Schmieren; Stribeck-Kurve: Haften, trockene Reibung, Mischreibung, Reibung im Fluid | „größere Fläche, mehr Reibung“; „Reibungszahlen sind immer kleiner als 1“ | M10 (Wissensfragen) |
| Wissensfragen zu Federn | Kennlinie linear, progressiv oder degressiv; das Hookesche Gesetz gilt nur für die lineare; die elastische Kraft kommt von Kräften zwischen den Atomen | Hooke auf jede Feder angewendet | M10 (Wissensfragen) |
| Wissensfragen zu Axiomen und Bezugssystemen | Bewegung braucht keine Kraft, Änderung der Bewegung schon; Inertialsystem: unbeschleunigt, dort gilt das Trägheitsprinzip, alle Inertialsysteme sind gleichberechtigt; Trägheitskräfte nur in beschleunigten Systemen | „ohne Kraft bleibt der Körper stehen“; Trägheitskraft im ruhenden System angesetzt | M10 (Wissensfragen) |

Spannung und Dehnung samt Diagramm stehen ausführlich in docs/WERKSTOFFKUNDE.md; in
Physik nur $\sigma = F/A_0$ und $\varepsilon = \Delta L / L_0$ anwenden. Seilkraft
(N) nicht mit Spannung $\sigma$ (N/mm²) verwechseln.

## Drehmoment, Trägheitsmoment, Energie, Stöße (Folien Teil 4)

Folien vom 20.11.2026 (33 Seiten, Lückenfolien, alle gesichtet, keine fehlt). Die ersten
drei Seiten schließen die Kräfte ab (Coriolis-Kraft, frei fallender Aufzug). Leer sind
die Lösungsfelder zu einer Feder mit angehängter Last, zur Leistung eines
Wasserkraftwerks und zur schiefen Ebene hin und zurück.

- **Coriolis-Kraft und frei fallender Aufzug** (Rest der Kräfte): Ein Körper, der sich in
  einem drehenden System mit $\vec v_K$ bewegt, erfährt $\vec F_C = 2m\,\vec v_K \times \vec\omega$;
  auf der Nordhalbkugel wird er nach rechts abgelenkt, daher drehen Hoch und Tief in
  entgegengesetztem Sinn. Im frei fallenden Aufzug hebt die Trägheitskraft $-m\vec g$ das
  Gewicht auf (schwerelos).
- **Drehmoment:** $M = r F \sin\alpha$, als Vektor $\vec M = \vec r \times \vec F$, Einheit
  N·m; $r$ Abstand von der Achse zum Angriffspunkt, $\alpha$ Winkel zwischen $\vec r$ und
  $\vec F$. Der Hebelarm $r\sin\alpha$ ist der Abstand der Wirkungslinie von der Achse;
  geht die Wirkungslinie durch die Achse, ist $M = 0$.
- **Trägheitsmoment** (Folien $I$, Buch und eine Versuchsfolie $J$): $I = \sum m_i r_i^2$
  mit $r_i$ als Abstand zur Achse, $I = \int r^2\,dm$, Einheit kg·m²; $M = I\alpha$
  (Gegenstück zu $F = ma$: $F$ zu $M$, $m$ zu $I$, $a$ zu $\alpha$). Um die
  Schwerpunktachse: Stab $\frac{1}{12} m l^2$, Vollzylinder und Scheibe
  $\frac12 m R^2$ (Herleitung über dünne Ringe), Hohlzylinder
  $\frac12 m (R_a^2 + R_i^2)$, dünnwandig $m R^2$, Vollkugel $\frac25 m R^2$. Steiner für
  eine parallele Achse im Abstand $l$: $I = I_S + m l^2$; daraus Achse am Rand:
  Vollzylinder $\frac32 m R^2$, dünner Ring $2 m R^2$, Stab um ein Ende
  $\frac13 m l^2$. Trägheitsradius $R_T = \sqrt{I/m}$. Liegen alle Massen in einer Ebene,
  gilt $I_z = I_x + I_y$.
- **Arbeit:** $W = \int \vec F \cdot d\vec s$, bei fester Kraft $W = F s\cos\alpha$; Fläche
  unter der $F$-$s$-Kurve, die Kraft ist die Steigung der $W$-$s$-Kurve; Federarbeit
  $\frac12 D x^2$; $1\,\mathrm J = 1\,\mathrm{N\,m}$.
- **Energie:** $E_{kin} = \frac12 m v^2$, $E_{pot} = m g h$ (Lageenergie),
  $E_{elast} = \frac12 D x^2$; ohne Reibung bleibt ihre Summe gleich, mit Reibung geht die
  Arbeit $F_R\,s$ als Wärme verloren.
- **Leistung:** $\bar P = \frac{\Delta W}{\Delta t}$, $P = \frac{dW}{dt} = \vec F \cdot \vec v$,
  $W = \int P\,dt$ (Fläche unter $P$-$t$); $1\,\mathrm W = 1\,\mathrm{J/s}$.
- **Stöße** (Index 0 = vorher): Ohne äußere Kräfte bleibt der Gesamtimpuls. Elastisch
  bleiben Impuls und kinetische Energie: $v_1 = \frac{2(m_1 v_{10} + m_2 v_{20})}{m_1 + m_2} - v_{10}$,
  für $v_2$ die Indizes tauschen; die Relativgeschwindigkeit kehrt sich um,
  $v_2 - v_1 = v_{10} - v_{20}$; gleiche Massen tauschen ihre Geschwindigkeiten; an einer
  starren Wand wird $v_1 = -v_{10}$ (die Wand nimmt den Impuls $2 m_1 v_{10}$ auf); trifft
  ein Körper schräg auf eine Wand, kehrt sich nur die Komponente senkrecht zur Wand um.
  „Unelastisch“ heißt auf den Folien vollplastisch: gemeinsame Geschwindigkeit
  $v = \frac{m_1 v_{10} + m_2 v_{20}}{m_1 + m_2}$, die Verformungsarbeit $Q$ ist der Verlust
  an kinetischer Energie; ruht der zweite Körper, ist
  $Q = E_{kin,0}\,\frac{m_2}{m_1 + m_2}$ (gleiche Massen: die Hälfte). Ballistisches
  Pendel: erst der Stoß (Impuls), dann das Aufschwingen (Energie). Kürzel der Folien: IES
  (Impulserhaltungssatz), EES (Energieerhaltungssatz). Teilelastische Stöße, Stoßzahl,
  Drehimpuls, Rotationsenergie und Rollen stehen nicht auf diesen Folien (nur im Buch).

| Art | Schema (kurz) | Typische Fehler | Wohin |
| --- | --- | --- | --- |
| Drehmomente berechnen und ordnen | Abstand Achse–Angriffspunkt, Winkel zwischen $\vec r$ und $\vec F$, $M = rF\sin\alpha$; Kraft durch die Achse oder längs des Stabs gibt 0 | $\sin\alpha$ vergessen; Abstand vom Stabende statt von der Achse; Kraft durch die Achse nicht als 0 erkannt; $\vec F \times \vec r$ statt $\vec r \times \vec F$ | Drehung starrer Körper |
| Trägheitsmoment von Punktmassen um eine Achse | je Masse den Abstand zur gewählten Achse (um die $x$-Achse zählt $y$, um die $z$-Achse $\sqrt{x^2 + y^2}$), $\sum m r^2$, in SI umrechnen; in der Ebene $I_z = I_x + I_y$ | $r$ nicht quadriert; Abstand zum Ursprung statt zur Achse; um die $x$-Achse mit den $x$-Werten gerechnet; g·cm² nicht umgerechnet; $I_z = \sqrt{I_x^2 + I_y^2}$ | Drehung starrer Körper |
| Trägheitsmoment aus der Tabelle und mit Steiner | Grundkörper erkennen, $I_S$, Abstand der Achsen, $I_S + m l^2$; Trägheitsradius $\sqrt{I/m}$ | Formel der Schwerpunktachse für eine andere Achse; ganze Länge statt halber; Durchmesser statt Radius; Steiner vergessen oder abgezogen; Voll- und Hohlzylinder vertauscht; $\frac m2 (R_a^2 - R_i^2)$; Kugel $\frac23$; Wurzel beim Trägheitsradius vergessen | Drehung starrer Körper |
| Zusammengesetzter Körper | Teile je mit Steiner auf dieselbe Achse beziehen, addieren (Anzahl der Teile) | Teile um verschiedene Achsen addiert; Anzahl vergessen | Drehung starrer Körper (Klausurniveau) |
| Trägheitsmoment durch Integrieren | Volumenelement wählen (dünner Ring $2\pi r h\,dr$), $\rho\int r^2\,dV$, $m = \rho V$ einsetzen | falsches Volumenelement | Drehung starrer Körper (nutzt Integrieren) |
| Winkelbeschleunigung aus dem Drehmoment | $I$ der Teile addieren, $M$, $\alpha = \frac{M}{I}$ | $M = I\omega$ | Drehung starrer Körper |
| Arbeit einer Kraft | feste Kraft: $W = F s \cos\alpha$; aus dem $F$-$s$-Diagramm als Fläche, abschnittsweise | $\sin$ statt $\cos$; Fläche als Rechteck statt Dreieck | Arbeit und Energie |
| Federarbeit, Feder mit angehängter Last | Gleichgewicht $D z = m g$ gibt die Dehnung, $W = \frac12 D z^2$ | $D z \cdot z$ statt $\frac12 D z^2$; $m g z$ (doppelt so groß) | Arbeit und Energie |
| Arbeit beim beschleunigten Heben | Antriebskraft $m(g + a)$, Weg aus der Bewegung, $W = F s$; Probe $m g h + \frac12 m v^2$ | nur $m a$ oder nur $m g$; Vorzeichen im Ansatz; $\frac12$ beim Weg vergessen | Arbeit und Energie |
| Energieerhaltung ohne Reibung | Nullniveau wählen, Energien vorher und nachher gleichsetzen, nach $v$ oder $h$ umstellen | Strecke statt Höhe; Masse nicht gekürzt | Arbeit und Energie |
| Schiefe Ebene mit Reibung hinauf und zurück | Energie am Start = Lageenergie oben + Reibungsarbeit, daraus $F_R$; zurück: Lageenergie = kinetische Energie unten + Reibungsarbeit; prüfen, ob der Körper zurückrutscht | Strecke statt Höhe; Gewicht als Masse; Reibung auf dem Rückweg vergessen | Arbeit und Energie (Klausurniveau) |
| Leistung | $\bar P = \frac{W}{t}$, $P = F v$; Wasserkraft: Volumenstrom, Massenstrom, $P = \dot m g h$, Wirkungsgrad aus tatsächlicher und möglicher Leistung | Zeichen $W$ mit der Einheit W verwechselt; Dichte oder Anzahl der Maschinen vergessen | Arbeit und Energie |
| Elastischer gerader Stoß | Richtung festlegen (Vorzeichen), Formeln, Probe über die umgekehrte Relativgeschwindigkeit; Sonderfälle gleiche Massen und Wand | Vorzeichen beim Gegeneinanderstoß; „der stoßende Körper ruht danach immer“; Wand nimmt keinen Impuls auf | Impuls und Stöße |
| Vollplastischer Stoß | gemeinsame Geschwindigkeit aus dem Impuls, $Q$ als Differenz der kinetischen Energien, Anteil am Anfang | Energieerhaltung angesetzt; $\frac{m_1}{m_1 + m_2}$ statt $\frac{m_2}{m_1 + m_2}$ | Impuls und Stöße |
| Ballistisches Pendel | Stoß mit Impulserhaltung, dann Aufschwingen mit Energieerhaltung; auch rückwärts von der Höhe zur Geschwindigkeit | Energieerhaltung über den Stoß hinweg ($\frac12 m_1 v_{10}^2 = (m_1 + m_2) g h$) | Impuls und Stöße (Klausurniveau) |
| Schräger Stoß an einer Wand | Geschwindigkeit zerlegen, senkrechte Komponente umkehren, parallele behalten | beide Komponenten umgekehrt | Impuls und Stöße (nutzt M7) |
| Diagramme beim Stoß | $v$-$t$, $p$-$t$, $E$-$t$ zuordnen: Gesamtimpuls bleibt, Gesamtenergie nur beim elastischen Stoß | kinetische Energie beim vollplastischen Stoß als erhalten gezeichnet | Impuls und Stöße mit M6b |
| Coriolis-Kraft, frei fallender Aufzug | Richtung über das Kreuzprodukt; im fallenden Aufzug Gewicht und Trägheitskraft gleich groß | Ablenkung nach links auf der Nordhalbkugel; Faktor 2 vergessen; Trägheitskraft in Richtung der Beschleunigung | Kräfte (Wissensfragen) |

**Wissensfragen:** Eine Kraft, deren Wirkungslinie durch die Achse geht, dreht nicht.
Das Trägheitsmoment hängt von der Achse ab; um die Schwerpunktachse ist es kleiner als um
jede parallele Achse; addieren darf man nur um dieselbe Achse. Eine Kraft senkrecht zum
Weg verrichtet keine Arbeit. Steigung und Fläche in $W$-$s$-, $W$-$t$- und
$P$-$t$-Diagrammen. Die mechanische Energie bleibt nur ohne Reibung und Verformung
erhalten, die gesamte Energie immer. Beim vollplastischen Stoß geht umso mehr Energie
verloren, je schwerer der ruhende Körper ist. Impulserhaltung nur ohne äußere Kräfte.
Einfallswinkel gleich Ausfallswinkel.

**Bilder** (selbst gezeichnet): Stab mit Achse und verschiebbarer Kraft, Hebelarm
gestrichelt; Punktmassen mit farbigen Abständen zur gewählten Achse; Zylinder aus dünnen
Ringen; Achse parallel verschieben (Steiner); Tafel der Grundkörper; $F$-$s$-Diagramm
mit Fläche neben der $W$-$s$-Kurve; Energiebalken für Rampe und schiefe Ebene;
zwei Wagen auf einer Schiene mit Regler für das Massenverhältnis, dazu $v$-$t$, $p$-$t$
und $E$-$t$; ballistisches Pendel in zwei Phasen; Kugel auf einer Drehscheibe, von außen
und von der Scheibe aus gesehen.

## Vorgehen beim Lösen (Mindmap der Vorlesung, in eigenen Worten)

1. **Verstehen:** Was ist gegeben, was gesucht, welche Bedingungen gibt es (auch
   versteckte)? Skizze, alle Größen mit Zeichen benennen; bei Unklarem nachfragen.
2. **Plan:** ähnliche Aufgabe? Passende Formeln und Definitionen? In Teilaufgaben
   zerlegen; konkrete und extreme Fälle ansehen, verallgemeinern.
3. **Ausführen:** Ablauf skizzieren, jeden Schritt prüfen; erst allgemein ohne Zahlen
   umstellen, Zahlen zuletzt einsetzen.
4. **Rückschau** (in der Vorlesung besonders betont): Ist eine Kontrolle möglich?
   Plausibel? Grenzfälle und konkrete Fälle? Einheit? Überraschendes Ergebnis
   hinterfragen; anderer Weg? Methode bewerten.
5. **Wenn nichts einfällt:** Pause machen, über das Problem reden, ein Bild zeichnen,
   prüfen, ob die Aufgabe sinnvoll ist, nachfragen, nachschlagen. Taugt als Knopf
   „Ich komme nicht weiter“ in der App.

Daraus der geführte Modus in Physik (Vorschlag): gegebene und gesuchte Größen
zuordnen → Achse und Nullpunkt wählen → Art der Bewegung oder Kräfte je Richtung →
passende Formel wählen → allgemein umstellen (Mathe-Engine wie bei „Gleichungen
umstellen“) → Einheiten umrechnen und einsetzen → prüfen (Vorzeichen, Größenordnung,
bei zwei Lösungen die sinnvolle wählen). Jede falsche Option kommt aus der Liste der
typischen Fehler oben.

## Schreibweise der Vorlesung

Vektoren mit Pfeil (in Bildern auch fett), Beträge ohne Pfeil; Einheitsvektoren
$\vec e_x$, $\vec e_y$, $\vec e_z$; Vektoren als Spalte oder als Zeile $(a, b, c)$
(die Eingabe nimmt beides an); Index 0 für Anfangswerte ($x_0$, $v_0$, $\omega_0$),
oft $t_0 = 0$; Querstrich (Folien) oder Index „gem“ (Übungsblätter) für Mittelwerte;
Punkte für Zeitableitungen ($\dot x$, $\ddot x$) neben $\frac{dx}{dt}$; Funktionswert
in Lösungen auch tiefgestellt ($y_{(t)}$); beim Wurf die Höhe als $z$ (Folien,
Formelsammlung) oder $y$ (Übungsblätter), Wurfwinkel $\varphi$ (Folien) oder $\alpha$
(Übungsblätter), Drehwinkel $\theta$; $x_W$ (in Bildern $w$) Wurfweite, $h_s$ und $t_s$
Gipfel, Index A für den Aufprall; Radius $r$ oder $R$; $a_t$ (auch $a_T$, $a_{tan}$)
und $a_r$ (auch $a_{zp}$); Kräfte $F_G$, $F_N$ und $F'_N$, $F_H = F_{G,\parallel}$,
$F_{G,\perp}$, $F_{RH}$/$F_{RG}$/$F_{RR}$ mit $\mu_H$/$\mu_G$/$\mu_R$, $F_F$ Feder,
$F_T$ Trägheit, $F_Z$ Zentrifugalkraft (Trägheitskraft nach außen), Seilkraft $F_S$
(in Textaufgaben $T$); $F_{1 \to 2}$ oder $F_{A \to B}$ beim 3. Axiom; Neigungswinkel
der schiefen Ebene $\alpha$ (Folien) oder $\varepsilon$ (Formelsammlung). Achse $x$
nach rechts, nach oben positiv, gegen den Uhrzeigersinn positiv; Dezimalkomma,
Malpunkt, ≙ für „entspricht“. Die Zeichen $\theta$, $\varphi$, $\alpha$ und
$\varepsilon$ bedeuten je nach Kapitel verschiedene Winkel; jede Aufgabe legt ihre
Bedeutung fest. In der App wird je Aufgabe eine Schreibweise durchgehalten (Vorschlag:
die der Folien und der Formelsammlung); eingetippte Antworten erkennen beide
Varianten. Das Lehrbuch nutzt teils andere Zeichen, zum Beispiel $F_H$ für die
Haftreibung (Liste im Abschnitt „Lehrbuch“). Bei Stößen schreiben die Folien $v_{10}$ für
„vorher“ und $v_1$ für „nachher“, das Buch $v_1$ für „vorher“ und $v_1'$ für „nachher“:
$v_1$ bedeutet also im Buch das Gegenteil. Den Abstand beim Satz von Steiner nennen die
Folien $l$, das Buch $a$; „unelastisch“ heißt auf den Folien vollplastisch.

## Fehler in den Unterlagen

Die App rechnet immer richtig; diese Stellen liefern höchstens falsche Antworten.
Alle hier genannten Fehler wurden am Bild der Unterlage nachgeprüft.

- **Formelsammlung (handschriftlich):** Gipfelhöhe ohne den Faktor $\frac12$ (richtig
  $h_s = \frac{v_0^2 \sin^2\varphi}{2g}$); „1 Umdrehung = $\frac{2\pi}{R}$“ (richtig
  $\frac{2\pi R}{R} = 2\pi$ rad); unter der Bahngleichung steht beim linearen Glied
  $v_0 \tan\varphi$, richtig ist $\tan\varphi$ (die Bahngleichung selbst stimmt);
  mittlere Geschwindigkeit als „Gesamtstrecke durch Zeit“ mit „Verschiebung durch
  Zeit“ gleichgesetzt (gilt nur ohne Richtungswechsel); an der schiefen Ebene ist die
  Normalkraft in die Ebene hinein gezeichnet und als Vektor mit $\vec F_{G,\perp}$
  gleichgesetzt (gleich sind nur die Beträge). Kleinigkeiten: „d/t“ statt
  „d/dt“, „gleichmäßige Bewegung“ statt „gleichmäßig beschleunigt“ beim Wurf,
  „Vektor mal Vektor = Skalar“ (gemeint ist das Skalarprodukt), Überschrift
  „gleichförmige Kreisbewegung“ über einer allgemeinen Formel mit $\alpha$.
- **Folien:** Watt als $\mathrm{kg\,m/s^3}$ (richtig $\mathrm{kg\,m^2/s^3}$); als
  Beispiel für das 3. Axiom Seilkraft und Gewicht an derselben Last (das ist
  Gleichgewicht); Zentrifugalkraft „Gegenkraft“ zur Zentripetalkraft genannt (sie ist
  eine Trägheitskraft im mitbewegten System); „Betrag der Beschleunigung“ gleich der
  Ableitung des Tempos gesetzt (das ist nur der tangentiale Anteil; in der App
  „Bahnbeschleunigung“); Überschrift „gleichförmig“ über der allgemeinen
  Beschleunigung bei Drehung; Reaktionszeit nur als systematische Abweichung (hat auch
  einen zufälligen Anteil); kleine Tippfehler bei Einheiten und Strichen.
- **Musterlösungen:** Text und Rechnung mit verschiedener Achsrichtung; Vorzeichen,
  das beim Einsetzen kippt; zwei Vorzeichenfehler, die sich aufheben; $g$ mit der
  Einheit m/s; Kommafehler um den Faktor 10; fehlendes $t$ in einer Formel;
  „Winkelgeschwindigkeit konstant“, gemeint ist die Winkelbeschleunigung; mit
  gerundeten Zwischenwerten weitergerechnet (Abweichung einige Prozent); einander
  widersprechende Angaben in einer Aufgabe ohne Hinweis. Die Lösungen runden fest auf
  zwei bis vier Stellen, nicht nach den signifikanten Stellen. Zu Blatt 3 Aufgabe 1
  und Blatt 4 Aufgabe 1b gibt es keine Lösung.
- **Folien Teil 4 (Trägheitsmoment, Energie, Stöße):** Beim Beispiel zum
  beschleunigten Heben steht der Ansatz $F = -mg + ma$; richtig ist $F = m(g + a)$ (der
  hingeschriebene Wert passt zum richtigen Ansatz, in der letzten Zeile ist er in der
  letzten Stelle falsch abgeschrieben). Der Hebelarm wird als Abstand der Achse zum
  Angriffspunkt erklärt, zugleich gilt $M = rF\sin\alpha$; genau genommen ist $r$ der
  Abstand zum Angriffspunkt und der Hebelarm $r\sin\alpha$ der Abstand der Wirkungslinie.
  Die Tabelle nennt für den Hohlzylinder $m r^2$, das gilt nur dünnwandig. Kleinigkeiten
  in den handschriftlichen Lösungen: eine Summe beginnt bei $i = 4$ statt $i = 1$, ein
  Index $m_1$ statt $m_i$; eine Rangfolge von Drehmomenten ist mit Kraftbeträgen
  geschrieben.
- **Lehrbuch (Fotos):** Beim Additionstheorem für $\cos\alpha - \cos\beta$ fehlt das
  Minuszeichen (richtig $-2\sin\frac{\alpha + \beta}{2}\sin\frac{\alpha - \beta}{2}$);
  dadurch hat die Gleichung für den zweiten gekoppelten Schwinger das falsche
  Vorzeichen (betrifft nur die Phase). In den Lösungen zur Ausgleichsrechnung wird die
  Standardabweichung der Koeffizienten noch einmal durch $\sqrt N$ geteilt; nach
  üblicher Statistik ist sie schon die Unsicherheit des Koeffizienten, das Ergebnis
  fällt also zu klein aus. Das Watt steht im Buch richtig.

## Was die App dafür neu braucht

- **Größen mit Einheiten:** Zahl und Einheit zusammen, Umrechnen, Vorsätze, Prüfen
  einer eingetippten Antwort mit beliebiger passender Einheit (z. B. km/h oder m/s,
  rad/s oder 1/s, m/s² oder m·s⁻²) und Toleranz wie bei Chemie (docs/CHEMIE.md); die
  Toleranz muss Ergebnisse aus gerundeten Zwischenwerten annehmen, wie sie die
  Musterlösungen haben.
- **Runden und signifikante Stellen** als eigener Prüfschritt in eigenen Aufgaben.
- **Physikalische Situationen als Baukasten** (Bewegungsart, Abschnitte, Achsrichtung,
  gegebene und gesuchte Größen, ablenkende Angaben), damit Aufgaben einer Stufe sich
  nicht nur in den Zahlen unterscheiden (Kennzahlen aus docs/PLAN-M2b.md).
- **Bilder** (selbst gezeichnet, mit M6b): $x$-$t$-, $v$-$t$-, $a$-$t$-Diagramme
  übereinander, Sekante und Tangente, Treppen und Streckenzüge, Wurfparabel mit
  Zerlegung von $v_0$, vier Diagramme eines Wurfs, Kreis mit $\theta$, $v$, $a_t$,
  $a_r$, Drehachse mit $\vec\omega$, Freikörperbild zum Antippen, schiefe Ebene mit
  Zerlegung, Seile an einer Last, Kräfteparallelogramm, Körper und Rolle, Federn
  parallel und in Reihe, Reibungskraft gegen Zugkraft, Stribeck-Kurve,
  $F$-$t$-Diagramm, Zielscheiben und Gauß-Kurven; später für Schwingungen und Wellen:
  Auslenkung mit abklingender Hüllkurve, Resonanzkurven, Zeigerdiagramm,
  Lissajous-Figuren, Schwebung, Momentbild einer Welle, Wellenfronten beim
  Doppler-Effekt. Animationen nur auf Knopfdruck, zum Beispiel ein Feder-Masse-System
  mit Balken für die beiden Energien oder eine laufende und eine stehende Welle.
- **Mathe aus anderen Tätigkeiten:** Umstellen (vorhanden, mit Zeichen der Physik seit
  M6 4b-1), Ableiten (vorhanden), quadratische Gleichungen mit Auswahl der sinnvollen
  Lösung, Integrieren mit Anfangswert und lineare Gleichungssysteme (M9), Vektoren
  und Kreuzprodukt (M7), Winkelfunktionen und ihre Umkehrungen, Sinus- und
  Kosinussatz, Bogenmaß.

## Vorschlag für M10 (wird im Plan zu M10 entschieden)

Plan dazu seit 15.11.2026: [PLAN-M10.md](PLAN-M10.md) (wartet auf Freigabe). Er übernimmt diesen Vorschlag mit diesen
Änderungen: Impuls und Kraftstoß bilden mit den Stößen die Tätigkeit „Impuls und Stöße“; Arbeit und Energie wird eine
eigene Tätigkeit; neu ist „Drehung starrer Körper“ (laut Modulhandbuch Klausurstoff); Wellen nur, wenn die Vorlesung sie
bringt.

Tätigkeiten im Fach Physik, je mit Bausteinen und Stufen wie in M6:

1. **Einheiten und Messwerte:** umrechnen (auch Flächen, Volumen, Winkel, Drehzahl,
   quadrierte Zeit), Vorsätze, Basiseinheiten, Temperatur, signifikante Stellen,
   Messreihen, Messabweichungen.
2. **Bewegungen berechnen:** gleichförmig, beschleunigt, Fall, senkrechter Wurf,
   Einholen, mehrere Abschnitte; Stufe 5 mit mehreren Phasen und zwei Lösungen.
3. **Diagramme lesen:** Steigung und Fläche, Sekante und Tangente, umwandeln,
   Situation zuordnen (mit M6b).
4. **Würfe:** waagerecht, schief, andere oder unbekannte Landehöhe, Ziel und
   Hindernis, vier Diagramme.
5. **Drehbewegungen:** Bogenmaß, $\omega$, $\alpha$, Bahngrößen, Gesamtbeschleunigung,
   Vektorform, Zahnräder, gekoppelt mit Fall.
6. **Kräfte:** Freikörperbild, Newton, Gleichgewicht, Kräfteparallelogramm, schiefe
   Ebene, Reibung, Seile und Rollen, Federn, Aufzug, Kreisbewegung, Impuls und
   Kraftstoß.

Dazu Wissensfragen, Lernkarten, Nachschlagewerk (M12) mit der Formelsammlung des
Fachs (vollständiger als das Blatt des Nutzers, Vorschlag) und später eine
Probeklausur im Format oben. Arbeit, Energie, Stöße und Schwingungen kommen dazu,
sobald die Unterlagen da sind; das Lehrbuch zeigt schon, was dort zu erwarten ist
(Abschnitt „Lehrbuch“): Tätigkeiten **Energie und Stöße**, **Schwingungen** (frei,
gedämpft, erzwungen, überlagert) und **Wellen** (Wellengleichung, Intensität,
Doppler-Effekt, Interferenz). Vertrauensbereich, Fehlerfortpflanzung und
Ausgleichsgerade stehen nur im Buch und kämen höchstens als Zusatz dazu.

## Lehrbuch „Physik für Ingenieure“

Das Buch ist Maßstab fürs Niveau und Quelle für Ideen; was in der App drankommt,
bestimmt die Vorlesung. Der Nutzer hat am 15.11.2026 das Inhaltsverzeichnis und danach
die passenden Seiten fotografiert (die Fotos liegen nicht im Repo). Stand der Sichtung
(Seitenzahlen des Buchs):

| Teil des Buchs | Seiten | Stand |
| --- | --- | --- |
| 1 Einführung: Größen, Einheiten, Messgenauigkeit, Fehlerfortpflanzung, Ausgleichsrechnung, Übungen | 6–20 | gesichtet |
| 2.1–2.2 Mechanik, Kinematik des Punktes mit Übungen | 21–34 | gesichtet bis auf S. 24–25 und 32–34 (Ende der Kreisbewegung, Übungen) |
| 2.3–2.8 Newtonsche Axiome, bewegte Bezugssysteme, Impuls, Arbeit und Energie, Stöße, Drehmoment | 34–69 | fehlt; nur die Lösungen sind gesichtet |
| 5.1 Schwingungen | 397–440 | gesichtet bis auf S. 397–405 (harmonische Schwingung, Feder- und Fadenpendel), 408–409 und 416–417 (Teile von Pendel und gedämpfter Schwingung) |
| 5.2 Wellen bis zur Interferenz | 440–453 | gesichtet |
| 12.1 Lösungen der Übungen: Einführung, Mechanik (mit Gravitation, Elastomechanik, Strömung und dem Anfang der Wärmelehre), Schwingungen und Wellen | 831–855, 876–885 | gesichtet |
| 12.3–12.5 Naturkonstanten, Energieeinheiten, veraltete Einheiten | 924–925 | gesichtet |
| 2.9 starre Körper, 2.10 Gravitation, 2.11 Elastomechanik | 69–107 | nicht angefordert (eher Technische Mechanik und Werkstoffkunde) |

Was nur aus den Lösungen erschlossen ist, steht unten mit „(aus den Lösungen)“.
Stichproben aus allen gesichteten Lösungen wurden nachgerechnet und stimmen; zwei
Auffälligkeiten im Buch stehen unter „Fehler in den Unterlagen“.

### Einführung im Buch

Deckt sich mit der Vorlesung bei Größen, SI-Einheiten, Vorsätzen, Mittelwert,
Standardabweichung (mit $N - 1$) und Gauß-Verteilung (68,3 % der Werte in
$\bar x \pm \sigma$, 95,4 % in $\bar x \pm 2\sigma$). Das Buch schreibt das Watt richtig
als $\mathrm{kg\,m^2/s^3}$. Zusätzlich für die Wissensfragen: Systematische
Abweichungen verschieben die Messwerte einseitig, zufällige streuen symmetrisch um den
häufigsten Wert. Ursachen systematischer Abweichungen sind falscher Nullpunkt oder
falsche Kalibrierung (Abhilfe: an bekannten Punkten prüfen, Messbereich wechseln),
schräges Ablesen, ein nicht justiertes Gerät und Drift (Bedingungen konstant halten,
mit einem anderen Verfahren vergleichen); gegen zufällige hilft nur Wiederholen und
Statistik.

Nur im Buch (Zusatz-Bausteine, erst wenn die Vorlesung sie braucht):

| Art | Schema (kurz) | Typische Fehler | Wohin |
| --- | --- | --- | --- |
| Mittelwert mit Vertrauensbereich | $\bar x$, $s$, Standardabweichung des Mittelwerts $\frac{s}{\sqrt N}$, mal t-Faktor für die gewünschte statistische Sicherheit (Physik meist 68,3 %, Industrie etwa 95 %); Ergebnis mit der Sicherheit angeben; Gesamtunsicherheit = zufälliger plus systematischer Anteil; relative Unsicherheit in %, ‰ oder ppm | $s$ statt $\frac{s}{\sqrt N}$; t-Faktor zur falschen Sicherheit; geglaubt, die Unsicherheit sinke mit $N$ (sie sinkt mit $\sqrt N$) | nur Buch |
| Fehlerfortpflanzung | Ergebnis aus den Mittelwerten berechnen; Größtfehler: Beträge der partiellen Ableitungen mal Unsicherheit addieren; nach Gauß: Wurzel aus der Summe der Quadrate; bei Potenzprodukten $f = a\,x^k y^m$ addieren sich die relativen Fehler mal Betrag der Hochzahl | Ableitungen mit Vorzeichen addiert; Hochzahl vergessen (Fläche aus dem Durchmesser hat den doppelten relativen Fehler); absolute statt relativer Fehler addiert | nur Buch |
| Ausgleichsgerade und Korrelation | kleinste Quadrate (Formeln für Steigung und Achsenabschnitt); grafisch: Gerade durch den Schwerpunkt der Punkte, Unsicherheit aus steilster und flachster passender Geraden; Korrelationskoeffizient $r$ nahe 1: linearer Zusammenhang wahrscheinlich; gekrümmte Zusammenhänge erst linearisieren | $r$ als Steigung gelesen | nur Buch (Linearisieren auch Mathe, M9) |

### Kinematik im Buch

Deckt sich mit Vorlesung und Formelsammlung (Tabellen der Bewegungsarten, Diagramme,
Fall, Kreisbewegung). Zusätzlich:

- **Senkrechter Wurf von einer Höhe $h$:** höchster Punkt $h + \frac{v_0^2}{2g}$;
  Aufprallzeit aus der quadratischen Gleichung, positive Lösung
  $t = \frac{v_0 + \sqrt{v_0^2 + 2gh}}{g}$; Aufprallgeschwindigkeit
  $-\sqrt{v_0^2 + 2gh}$.
- **Beschleunigung auf gekrümmter Bahn** zerlegt in tangential (ändert das Tempo,
  $\frac{dv}{dt}$) und normal (ändert die Richtung, $\frac{v^2}{R}$ mit dem
  Krümmungsradius $R$); beim schiefen Wurf zerfällt $g$ so in $g\sin\beta$ und
  $g\cos\beta$ ($\beta$ Neigung der Bahn), im Gipfel ist $R = \frac{v_x^2}{g}$.
- **$\vec\omega$ und $\vec\alpha$:** $\vec\alpha$ zeigt beim Schnellerwerden in Richtung
  von $\vec\omega$, beim Bremsen entgegen.

| Art | Schema (kurz) | Typische Fehler | Wohin |
| --- | --- | --- | --- |
| Senkrechter Wurf von einer Höhe | wie oben; quadratische Gleichung, positive Lösung | negative Zeit behalten; Abwurfhöhe vergessen | M10 |
| Messwerte $v(t)$ auswerten (aus den Lösungen) | Beschleunigung als Steigung der Tangente, Weg als Fläche unter dem Streckenzug (Trapeze) | Fläche aus Rechtecken; Steigung der Sekante | M10 mit M6b |
| Drehung bis zum Stillstand bremsen (aus den Lösungen) | aus Anfangsdrehzahl und Zahl der Umdrehungen: $\omega_0^2 = 2\alpha\theta$ (Betrag der Verzögerung) mit $\theta = 2\pi N$, Bremszeit $t = \frac{2\theta}{\omega_0}$ | Bremszeit $\frac{\theta}{\omega_0}$ (Mittelwert vergessen); $2\pi$ vergessen | M10 |
| Kreisbahn mit gleichmäßig wachsendem Tempo (aus den Lösungen) | Zeit über das mittlere Tempo $\Delta t = \frac{2\Delta s}{v_1 + v_2}$, $a_t = \frac{\Delta v}{\Delta t}$, $\alpha = \frac{a_t}{r}$, $a_r = \frac{v^2}{r}$ am Anfang und am Ende | $a_t$ und $a_r$ verwechselt | M10 |
| Erdrotation (aus den Lösungen) | $\omega$ aus der Dauer einer Umdrehung; in der geografischen Breite $\varphi$ ist der Bahnradius $R\cos\varphi$: $v = R\omega\cos\varphi$, $a_r = R\omega^2\cos\varphi$ | $R$ statt $R\cos\varphi$ | M10 |

### Kräfte im Buch (aus den Lösungen; der Text S. 34–52 fehlt)

| Art | Schema (kurz) | Typische Fehler | Wohin |
| --- | --- | --- | --- |
| Zwei hängende Körper über einer Rolle | je Körper Newton, gleiche Beschleunigung und Seilkraft: $a = \frac{m_2 - m_1}{m_1 + m_2}\,g$, $F_S = \frac{2 m_1 m_2}{m_1 + m_2}\,g$ | Seilkraft gleich dem Gewicht eines Körpers; $a = g$; nur eine Masse im Nenner | M10 (passt zu „Seile und Rollen“) |
| Körper auf einer Drehscheibe | die Haftreibung liefert die Zentripetalkraft: $\mu_H m g \ge m r \omega^2$; daraus größte Drehzahl oder größter Abstand; die Masse kürzt sich | Masse nicht gekürzt; $n$ statt $\omega$ ($2\pi$ vergessen); Zentrifugalkraft im ruhenden System | M10 (Stufe „Klausurniveau“) |
| Mittlere Kraft aus vielen Stößen | $F_m = \frac{\Delta p}{\Delta t}$; prallt der Körper zurück, wächst $\Delta p$ um den Rückprall | Rückprall nicht mitgezählt; Vorzeichen | M10 |
| Fehlende Kraft aus der resultierenden Kraft | $\vec F_3 = m\vec a - \vec F_1 - \vec F_2$ komponentenweise, Betrag mit Pythagoras, Winkel mit arctan und Quadrant | Quadrant übersehen (180° vergessen) | M10 (nutzt M7) |
| Aufzug mit Gegengewicht, Kraft auf den Boden | Beschleunigung aus allen Massen; Bodenkraft $m(g - a)$ bei Beschleunigung nach unten, $m(g + a)$ nach oben; scheinbare Masse = Bodenkraft durch $g$; Abbremsen auf einer Strecke $s$: $a = \frac{v^2}{2s}$, Kraft als Vielfaches des Gewichts | Richtung der Beschleunigung; $g$ bei der Bremskraft vergessen | M10 |
| Größte Beschleunigung beim Heben | $a_{max} = \left(\frac{F_{max}}{F_G} - 1\right) g$ | Gewicht nicht abgezogen | M10 |
| Impulsänderung bei Richtungswechsel | $\Delta\vec p = m(\vec v_2 - \vec v_1)$ komponentenweise; bei gleichem Tempo hat $\Delta\vec p$ den Betrag $2mv\sin\frac{\Delta\varphi}{2}$ | Beträge abgezogen (ergibt null) | M10 (nutzt M7) |
| Rückstoß | ruhte das System vorher: $m_1 v_1 = -m_2 v_2$ | Vorzeichen | M10 |

Nur im Buch: Raketengleichung, Lotabweichung auf der rotierenden Erde (die Coriolis-Kraft
kommt seit Teil 4 auch in der Vorlesung vor), Kette auf einer rotierenden Scheibe (Krafteck nach d'Alembert), Schwerpunkt
zweier Himmelskörper; erst, wenn die Vorlesung sie bringt.

### Energie, Stöße, Drehung starrer Körper (aus den Lösungen)

Seit dem 20.11.2026 gibt es dazu Folien (Abschnitt „Drehmoment, Trägheitsmoment,
Energie, Stöße“ oben); sie widersprechen dem Buch nicht. Nur im Buch bleiben Drehimpuls,
Rotationsenergie, Rollen, Kreisel, teilelastischer Stoß mit Stoßzahl und der schiefe Stoß
zweier Körper. Achtung: Das Buch schreibt $v_1$ für die Geschwindigkeit vor dem Stoß, die
Folien für die danach.

- **Energieerhaltung:** Fallgeschwindigkeit $\sqrt{2gh}$; Rückprall auf eine kleinere
  Höhe: Geschwindigkeit wächst mit der Wurzel der Höhe, daraus Energieverlust und
  Impulsänderung mit Vorzeichen ($\Delta p = m(-v_1 - v_0)$, nach unten positiv); Feder schießt einen
  Körper hoch: $\frac12 k\,\Delta y^2 = mgh$, Höhe über der entspannten Feder
  $h - \Delta y$.
- **Federarbeit** als Fläche unter $F(x)$: $W = \frac12 k (x_2^2 - x_1^2)$ (Trapez);
  nichtlineare Feder durch Integrieren, Rückweg über eine biquadratische Gleichung.
- **Stöße:** unelastisch $v' = \frac{m_1 v_1 + m_2 v_2}{m_1 + m_2}$, Energieverlust
  $\frac{m_1 m_2 (v_1 - v_2)^2}{2(m_1 + m_2)}$; elastisch
  $v_1' = \frac{(m_1 - m_2) v_1 + 2 m_2 v_2}{m_1 + m_2}$ (für $v_2'$ die Indizes
  tauschen); teilelastisch mit Stoßzahl; schiefer Stoß: Impulserhaltung je Richtung;
  ein Körper zerfällt oder trennt sich: der Impuls bleibt, Energie muss zugeführt
  werden.
- **Drehung starrer Körper:** $\vec M = \vec r \times \vec F$, $\vec L = \vec r \times \vec p$,
  $\frac{d\vec L}{dt} = \vec M$, $M = J\alpha$; Trägheitsmoment $J = \sum m r^2$
  (Abstand zur Achse), Steiner $J_A = J_S + m a^2$, Kugel $\frac25 m r^2$, Stab um die
  Mitte $\frac1{12} m l^2$; Rolle mit Trägheitsmoment zwischen zwei Seilkräften;
  Rollen ohne Rutschen $v = \omega r$, die Energie teilt sich auf Bewegung und Drehung
  auf; fallender Stab um ein Ende; Haftbedingung beim Rollen auf der schiefen Ebene;
  Kreisel (Präzession).
- **Typische Fehler:** Energieerhaltung beim unelastischen Stoß angesetzt; Vorzeichen
  beim Gegeneinanderstoß; Steiner vergessen; falscher Abstand zur Achse (Seite statt
  Diagonale); Impulsänderung beim Rückprall als Differenz der Beträge.
- **Wohin:** M10, sobald die Folien da sind; Drehmoment und Lagerkräfte auch
  Technische Mechanik.

### Gravitation, Elastomechanik, Strömung, Wärme (aus den Lösungen)

In der Inhaltsübersicht der Vorlesung nicht vorgesehen (außer dem
Gravitationsgesetz), daher nur vorgemerkt: $g$ in der Höhe $h$ ist
$g\left(\frac{R}{R + h}\right)^2$; Satellitenbahn ($v = \sqrt{\frac{GM}{r}}$,
Umlaufzeit nach dem 3. Keplerschen Gesetz); Punkt, an dem sich die Anziehung zweier
Himmelskörper aufhebt (quadratische Gleichung, passende Lösung wählen);
Fluchtgeschwindigkeit $\sqrt{\frac{2GM}{r}}$; Spannung in einem rotierenden Stab;
Draht als Feder $k = \frac{EA}{l}$; Auftrieb, Druck in Flüssigkeiten, Bernoulli,
Ausfluss, Zähigkeit, Reynoldszahl; Wärmeausdehnung und Wärmespannung
$\sigma = E\alpha\Delta T$ (passt zu Werkstoffkunde).

### Schwingungen im Buch (Vorschau, die Folien fehlen noch)

- **Harmonische Schwingung** (die Grundlagen auf S. 397–405 fehlen; die Formeln stehen
  auch auf späteren Seiten und in den Lösungen): $y = \hat y\cos(\omega_0 t + \varphi_0)$,
  $v = -\hat y\omega_0\sin(\omega_0 t + \varphi_0)$,
  $a = -\hat y\omega_0^2\cos(\omega_0 t + \varphi_0)$, $\hat v = \hat y\omega_0$,
  $\hat a = \hat y\omega_0^2$; Federpendel $\omega_0 = \sqrt{\frac km}$,
  $T_0 = 2\pi\sqrt{\frac mk}$; die Energie $E = \frac12 k\hat y^2 = \frac12 m\hat v^2$
  bleibt gleich, kinetische und potenzielle Energie wechseln mit doppelter Frequenz.
- **Weitere Schwinger:** Drehschwinger $\omega_0 = \sqrt{\frac{k_t}{J}}$ (Trägheitsmoment
  messen durch Vergleich: $J' = J_0\frac{T'^2}{T_0^2}$); physisches Pendel
  $\omega_0 = \sqrt{\frac{mgr}{J_A}}$ ($r$ Abstand Achse–Schwerpunkt), reduzierte
  Pendellänge $\frac{J_A}{mr}$; Schwingkreis $\omega_0 = \frac{1}{\sqrt{LC}}$
  (Entsprechungen: $m$ zu $L$, $d$ zu $R$, $k$ zu $\frac1C$).
- **Dämpfung:** konstante Reibung $\mu F_N$: die Amplitude sinkt je Periode um
  $\frac{4\mu F_N}{k}$ (linear), der Körper bleibt in einem Streifen um die Ruhelage
  stehen; Fluidreibung $F = -d\,v$: Abklingkoeffizient $\delta = \frac{d}{2m}$,
  Dämpfungsgrad $\vartheta = \frac{\delta}{\omega_0}$, Güte $Q = \frac{1}{2\vartheta}$,
  $\omega_d = \omega_0\sqrt{1 - \vartheta^2}$; Schwingfall ($\vartheta < 1$)
  $y = \hat y_0 e^{-\delta t}\cos(\omega_d t + \varphi_0)$, aperiodischer Grenzfall
  ($\vartheta = 1$), Kriechfall ($\vartheta > 1$); Verhältnis aufeinanderfolgender
  Amplituden $c$, logarithmisches Dekrement $\Lambda = \ln c = \delta T_d$; Luftreibung
  wächst mit $v^2$ (nichtlinear).
- **Erzwungene Schwingung:** $\eta = \frac{\Omega}{\omega_0}$,
  $\hat y = \frac{\hat F / k}{\sqrt{(1 - \eta^2)^2 + (2\vartheta\eta)^2}}$, Phase
  $\tan\gamma = \frac{2\vartheta\eta}{1 - \eta^2}$; langsam: $\hat y = \frac{\hat F}{k}$,
  $\gamma = 0$; Resonanz: $\gamma = 90°$, größte Amplitude bei
  $\eta = \sqrt{1 - 2\vartheta^2}$, Überhöhung
  $\frac{1}{2\vartheta\sqrt{1 - \vartheta^2}} \approx Q$, Breite
  $\Delta\eta \approx \frac1Q$; ab $\vartheta = \frac{1}{\sqrt2}$ keine Überhöhung;
  schnell: $\hat y \to 0$, $\gamma \to 180°$ (Schwingungsisolierung); Anregung am
  Dämpfer (Resonanz immer bei $\eta = 1$) und durch Unwucht
  ($\hat F = m_u r\,\Omega^2$, Resonanz oberhalb von $\eta = 1$).
- **Überlagerung:** gleiche Frequenz und Richtung: Zeiger addieren,
  $\hat y = \sqrt{\hat y_1^2 + \hat y_2^2 + 2\hat y_1\hat y_2\cos\Delta\varphi}$;
  Schwebung mit $f_S = \lvert f_1 - f_2 \rvert$ und Mittenfrequenz
  $\frac{f_1 + f_2}{2}$; Fourier: Grund- und Oberschwingungen, Koeffizienten als
  Integrale, Rechteck nur ungerade Harmonische mit $\frac1k$, Sägezahn alle mit
  $\frac1k$, Amplitudenspektrum; senkrecht: Gerade, Ellipse oder Kreis je nach Phase;
  Lissajous-Figuren mit $f_x : f_y$ = Berührpunkte am senkrechten Rand : Berührpunkte
  am waagerechten Rand.
- **Gekoppelte Schwinger:** zwei Grundschwingungen (gleichphasig
  $\omega = \sqrt{\frac km}$, gegenphasig $\omega = \sqrt{\frac{k + 2k_{12}}{m}}$),
  dazwischen pendelt die Energie hin und her (Schwebung); Kopplungsgrad
  $\kappa = \frac{k_{12}}{k + k_{12}}$. Nichtlineare und parametrische Schwingungen nur
  als Begriffe.

| Art | Schema (kurz) | Typische Fehler | Wohin |
| --- | --- | --- | --- |
| Harmonische Schwingung aus ihrer Gleichung auswerten | Amplitude, $\omega_0$, $T_0$, $\varphi_0$ ablesen; $y$, $v$, $a$ zu einer Zeit; $\hat v$, $\hat a$; $k = m\omega_0^2$, $E_{pot} = \frac12 k y^2$, $E_{kin} = \frac12 k(\hat y^2 - y^2)$ | Rechner in Grad; beim Ableiten den Faktor $\omega_0$ oder das Minus vergessen; $E_{kin}$ mit $\hat y^2$ statt $\hat y^2 - y^2$ | M10, sobald die Folien da sind |
| Schwimmender Körper schwingt auf und ab | Rückstellkraft aus dem zusätzlichen Auftrieb: $k = A\rho g$, dann $\omega_0 = \sqrt{\frac km}$ ($\omega_0$ wächst linear mit dem Durchmesser) | Durchmesser statt Radius in der Fläche | M10 |
| Schwingkreis | $\omega_0 = \frac{1}{\sqrt{LC}}$; $C$ für eine gewünschte Frequenz; $C$ linear vom Drehwinkel abhängig | $f$ und $\omega$ verwechselt | M10 |
| Dämpfung aus der Abnahme der Amplitude | Amplitude fällt nach $n$ Perioden auf einen Bruchteil: $c^n$ = Verhältnis, $\Lambda = \ln c$, $\delta = \frac{\Lambda}{T_d}$, $\omega_d = \frac{2\pi}{T_d}$, Gleichung aufstellen | $n - 1$ statt $n$; $\lg$ statt $\ln$; $T_0$ statt $T_d$ | M10 |
| Dämpfung für eine erlaubte Frequenzänderung | $\frac{\omega_d}{\omega_0} = \sqrt{1 - \vartheta^2}$ nach $\vartheta$, dann Widerstand oder Dämpfungskonstante | Wurzel vergessen | M10 |
| Schwingungsisolierung einer Maschine | parallele Federn addieren, $f_0$; das Amplitudenverhältnis bei zwei Erregerfrequenzen ergibt eine biquadratische Gleichung für $\eta$, daraus die Drehzahl | Drehzahl in min⁻¹ nicht umgerechnet; falsche Lösung genommen | M10 (Stufe „Klausurniveau“) |
| Resonanzüberhöhung und Bandbreite | $Q \approx \frac{1}{2\vartheta}$, $\Delta f \approx \frac{f_0}{Q}$ | Überhöhung $\vartheta$ statt $\frac{1}{2\vartheta}$ | M10 |
| Zwei Schwingungen gleicher Frequenz überlagern | Formel oder Zeigerdiagramm, Phase mit arctan und Quadrant | Amplituden einfach addiert | M10 (nutzt komplexe Zahlen aus Mathe) |
| Senkrechte Überlagerung | Phasenunterschied aus gleichzeitigen Extremwerten; Figur erkennen | Gerade mit falscher Steigung | M10 mit M6b |
| Fourier-Koeffizienten einfacher Signale | Symmetrie nutzen (punktsymmetrisch: nur Sinusanteile), Integrale | Faktor $\frac{2}{T}$ vergessen | M10 (nutzt Integrieren) |
| Trägheitsmoment mit einem Drehschwinger | Vergleich mit einem bekannten Körper: $J' = J_0\frac{T'^2}{T_0^2}$ | Verhältnis nicht quadriert | M10 |

### Wellen im Buch (Vorschau, die Folien fehlen noch)

- **Grundlagen:** gekoppelte Schwinger geben eine Welle weiter; transversal oder
  longitudinal (in Gasen und Flüssigkeiten nur longitudinal, in Festkörpern beides);
  eine Welle transportiert Energie, aber keine Materie; elektromagnetische Wellen
  brauchen kein Medium.
- **Formeln:** $c = \lambda f = \frac{\omega}{k}$, $k = \frac{2\pi}{\lambda}$;
  $y(x, t) = \hat y\cos(\omega t - kx + \varphi_0)$ läuft nach $+x$ (mit $+kx$ nach
  $-x$); Schnelle $\hat v = \hat y\omega$; Intensität
  $I = \frac12\rho c\,\hat y^2\omega^2$; Schall: $Z = \rho c$,
  $I = \frac{\hat p^2}{2Z}$, Druck um $\frac{\pi}{2}$ gegen die Auslenkung verschoben;
  Kugelwelle: Amplitude fällt mit $\frac1r$, $I = \frac{P}{4\pi r^2}$;
  elektromagnetisch: $Z_0 = \sqrt{\frac{\mu_0}{\varepsilon_0}} \approx 377\,\Omega$,
  $I = \frac{\hat E^2}{2 Z_0}$, $\hat H = \frac{\hat E}{Z_0}$, Laufrichtung aus
  $\vec S = \vec E \times \vec H$; reflektierter Anteil
  $\left(\frac{Z_1 - Z_2}{Z_1 + Z_2}\right)^2$.
- **Ausbreitungsgeschwindigkeit:** Seil $\sqrt{\frac{F}{A\rho}}$, dünner Stab
  $\sqrt{\frac{E}{\rho}}$, Gas $\sqrt{\frac{\kappa p}{\rho}}$, Flüssigkeit
  $\sqrt{\frac{K}{\rho}}$, Verdrehung $\sqrt{\frac{G}{\rho}}$; Wellengleichung
  $\frac{\partial^2 y}{\partial t^2} = c^2\frac{\partial^2 y}{\partial x^2}$.
- **Doppler-Effekt:** Beobachter bewegt $f_B = f_Q\left(1 \pm \frac{v_B}{c}\right)$,
  Quelle bewegt $f_B = \frac{f_Q}{1 \mp v_Q / c}$ (oberes Zeichen: aufeinander zu),
  beide $f_B = f_Q\frac{c \pm v_B}{c \mp v_Q}$; nur der Anteil der Geschwindigkeit auf
  der Verbindungslinie zählt; Machkegel $\sin\alpha = \frac{c}{v_Q} = \frac{1}{Ma}$;
  Radar (Reflexion an einem bewegten Fahrzeug): relative Änderung etwa $\frac{2v}{c}$.
- **Interferenz und stehende Wellen:** Gangunterschied $\Delta$, Phasendifferenz
  $\varphi = 2\pi\frac{\Delta}{\lambda}$, Amplitude $2\hat y\cos\frac{\varphi}{2}$;
  Verstärkung bei Vielfachen von $\lambda$, Auslöschung bei ungeraden Vielfachen von
  $\frac{\lambda}{2}$; festes Ende: Knoten, loses Ende: Bauch.

| Art | Schema (kurz) | Typische Fehler | Wohin |
| --- | --- | --- | --- |
| Wellenlänge aus der Frequenz und umgekehrt | $\lambda = \frac{c}{f}$ | Einheiten (kHz, mm) | M10, sobald die Folien da sind |
| Wellengleichung lesen | $\omega$ und $k$ ablesen, daraus $f$, $\lambda$, $c = \frac{\omega}{k}$, Schnelle $\hat y\omega$ | Wellenzahl mit Federkonstante verwechselt; $\lambda = \frac{k}{2\pi}$ | M10 |
| Seilwelle aufstellen | $c = \sqrt{\frac{F}{A\rho}}$, $\lambda = \frac{c}{f}$; Phase aus der Anfangsbedingung und dem Vorzeichen der Geschwindigkeit | Durchmesser statt Radius; nur eine der beiden Bedingungen benutzt | M10 |
| Intensität und Amplitude | $I = \frac12\rho c\,\hat y^2\omega^2$ nach $\hat y$; punktförmige Quelle $I = \frac{P}{4\pi r^2}$; Strahl $I = \frac{P}{A}$, $\hat E = \sqrt{2 I Z_0}$ | $\omega = f$; Kreisfläche statt Kugeloberfläche | M10 |
| Doppler-Effekt | wer bewegt sich, aufeinander zu oder voneinander weg; Reflexion an einer Wand in zwei Schritten (die Wand erst als Beobachter, dann als Quelle) | Formeln für bewegten Beobachter und bewegte Quelle vertauscht; Vorzeichen; km/h | M10 |
| Machkegel | $\sin\alpha = \frac{1}{Ma}$, Zeit bis zum Knall über die Geometrie | $\tan$ statt $\sin$ | M10 |
| Interferenz und Eigenschwingungen | Gangunterschied in Vielfachen von $\frac{\lambda}{2}$; Eigenfrequenzen aus den Randbedingungen (Beispiel: Stab in der Mitte eingespannt, Länge $\frac{\lambda}{2}$, Obertöne ungerade Vielfache) | $\lambda$ und $\frac{\lambda}{2}$ verwechselt | M10 |

### Anhang des Buchs

- Naturkonstanten nach CODATA 2018 mit der Normfallbeschleunigung
  $g_n = 9{,}806\,65\,\mathrm{m/s^2}$; die Vorlesung und die App rechnen mit
  $g = 9{,}81\,\mathrm{m/s^2}$.
- Umrechnung von Energieeinheiten (J, eV, kcal) und eine Liste veralteter Einheiten mit
  ihrem SI-Wert (unter anderem Torr, Gon, Bogenminute und -sekunde, Hektar, Liter,
  Tonne, Ångström): Stoff für „Einheiten umrechnen“.

### Andere Zeichen im Buch

Im Buch heißt $F_H$ die **Haftreibungskraft** (in der Vorlesung der Hangabtrieb) und
$F_F$ die **Fadenkraft** (in der Vorlesung die Federkraft). Weiter: $F_{zf}$
Zentrifugalkraft, $\beta_0$ Abwurfwinkel, $\varphi$ Drehwinkel, $n$ Drehzahl in s⁻¹,
$v_m$ mittlere Geschwindigkeit, $s$ Bahnkoordinate, $a_{tan}$, $a_{norm}$, $a_{zp}$;
bei Schwingungen $\vartheta$ Dämpfungsgrad (in der Vorlesung die Temperatur in °C),
$\delta$ Abklingkoeffizient, $k$ Federkonstante und auch Wellenzahl, $\rho$ Dichte und
auch reflektierter Anteil, $\mathrm j$ imaginäre Einheit; Vektoren fett. Die App bleibt
bei den Zeichen der Vorlesung und erklärt jedes Zeichen in der Aufgabe.

Aus dem Lehrbuch ist das Kapitel Festkörperphysik gesichtet (13.11.2026, Übersicht in
[WERKSTOFFKUNDE.md](WERKSTOFFKUNDE.md), Abschnitt „Lehrbuch“). Halbleiter,
Supraleitung, Phononen, Wärmekapazität, Thermoelektrik und Piezoelektrizität gehören
zu M10, sobald die Vorlesung sie behandelt; die Übungen des Kapitels taugen dann zur
Gegenprobe.

## Prüfung vom 15.11.2026

Auftrag des Nutzers: prüfen, ob diese Datei alles aus den Physik-Unterlagen
vollständig und richtig erfasst, und Lücken ergänzen. Vorgehen: Bestandsliste aller
vorliegenden Dateien (jede geöffnet), dann jede Datei Seite für Seite als Bild gegen
diese Datei abgeglichen (vier Helfer parallel); jeder gemeldete Fehler in den
Unterlagen wurde danach selbst am Bild nachgeprüft.

| Unterlage | Art | Seiten | Ergebnis |
| --- | --- | --- | --- |
| Einführung | Folien | 51 (im PDF fehlen drei Folien, darunter die Lösung der ersten Übung) | ergänzt: SI-Basisgrößen, Tabelle der Formelzeichen und Einheiten, Regeln der signifikanten Stellen, Messergebnis mit Unsicherheit, Messabweichungen und Gauß-Kurve, Skalar und Vektor, Verschiebungen, Vektorschreibweise, Kugelkoordinaten, Bezugssystem, Klausurformat; korrigiert: Rückrechnung bei Kugelkoordinaten, Projektion mit Vorzeichen, „systematisch“ zu streng; Fehler auf der Folie: Einheit Watt |
| Kinematik 1 | Folien | 43 (im PDF fehlen drei Folien; einige Lückenfolien leer) | ergänzt: Sekante und Tangente, mittlere Beschleunigung, Formeln mit $t_0$ und ohne $a$, quadrierte Zeit in Einheiten, mittlere $\omega$ und $\alpha$, Drehzahländerung, Ort auf der Kreisbahn, Gesamtbeschleunigung, Schreibweise; korrigiert: mittlere Geschwindigkeit als Verschiebung durch Zeit |
| Kinematik 2 | Folien | 23 (im PDF fehlen fünf Folien) | ergänzt: Vektorform der Beschleunigung, Schritt 5 beim Wurf, größte Weite, Wissensfragen (gleichzeitiges Landen, $\varphi$ und $90^\circ - \varphi$), Wurf mit Abwurfhöhe |
| Kräfte | Folien | 44 (einige Lückenfolien leer) | ergänzt: Impulserhaltung mit zwei Körpern, veränderliche Masse, Bremszeit, „4. Axiom“, Kraftstoß als Fläche, Gravitation mit Konstanten und Fehlern, Neigung aus Maßen, Grenzwinkel, Reibung (Fläche, Verformung, Tabelle, Stick-Slip, Fluid, Stribeck), Federkennlinien und Schema, Inertialsystem, Feder im Aufzug; korrigiert: $F_Z$ ist die Zentrifugalkraft, Aufzug nach der Richtung der Beschleunigung, Schema zum 2. Axiom wie auf der Folie |
| Übungsblatt 1 mit Lösung | Übungsblatt | 2 | ergänzt: Fahrten in Abschnitten als Diagramm mit zwei Grenzen, „wie oft passt“ |
| Übungsblatt 2 mit Lösung | Übungsblatt | 6 | ergänzt: Fehler bei $v$-$t$-Geraden, Periode, Drehung und Fall umgekehrt; Fehler der Lösung unter „Fehler in den Unterlagen“ |
| Übungsblatt 3 mit Lösung | Übungsblatt | 3 | vollständig bis auf: zusätzliche waagerechte Geschwindigkeit (ergänzt); Fehler der Lösung vermerkt; Aufgabe 1 ohne Lösung |
| Übungsblatt 4 mit Lösung | Übungsblatt | 5 | ergänzt: vier Diagramme eines Wurfs, $v_0$ aus $v_{0x}$ und Winkel, Klausurformat; Aufgabe 1b ohne Lösung |
| Mindmap | Schema | 1 | ergänzt: fünfter Zweig „Wenn nichts einfällt“ und fehlende Punkte |
| Formelsammlung | handschriftlich | 1 | ergänzt: Kräfteparallelogramm mit Zerlegung und Richtungen, zwei Seile, Vektorform der Drehung, $\omega = \sqrt{2\alpha\theta}$, Konstanten; vier neue Fehler gefunden (siehe oben); Bezeichnung $\gamma$ an die Formelsammlung angepasst |
| Lehrbuch, Inhaltsverzeichnis | Fotos | 8 (S. XXI bis XXVIII, vollständig) | Zuordnung zur Vorlesung erstellt (Abschnitt „Lehrbuch“) |
| Lehrbuch, Einführung und Kinematik | Fotos | 12 Doppelseiten (S. 6–23, 26–31; es fehlen S. 24–25 und 32–34) | ergänzt: Erkennen und Abhilfe bei Messabweichungen; nur im Buch Vertrauensbereich, Fehlerfortpflanzung, Ausgleichsgerade; senkrechter Wurf von einer Höhe, tangentiale und normale Beschleunigung, Krümmungsradius; nichts widerspricht der Vorlesung |
| Lehrbuch, Schwingungen und Wellen | Fotos | 22 Doppelseiten (S. 406–453; es fehlen S. 397–405, 408–409, 416–417) | Vorschau für die noch fehlenden Folien: Formeln, Aufgabenarten, typische Fehler, Bilder; ein Vorzeichenfehler im Buch |
| Lehrbuch, Lösungen | Fotos | 18 (S. 831–855 und 876–885, vollständig) | Aufgabenarten zu Kinematik, Kräften, Energie, Stößen, Drehung, Schwingungen und Wellen; Stichproben nachgerechnet; Auffälligkeit bei der Ausgleichsrechnung |
| Lehrbuch, Anhang | Foto | 1 (S. 924–925) | Konstanten, Normfallbeschleunigung, veraltete Einheiten für „Einheiten umrechnen“ |
| Folien Teil 4: Trägheitsmoment, Energie, Stöße (Sichtung vom 20.11.2026) | Folien | 33 (keine fehlt; drei Lösungsfelder leer) | neuer Abschnitt mit Formeln, Aufgabenarten, typischen Fehlern, Wissensfragen und Bildern; Tabellen „Was die Vorlesung abdeckt“ und Formelzeichen ergänzt; zwei Fehler und Kleinigkeiten auf den Folien (selbst am Bild nachgeprüft); Unterschiede der Zeichen zum Buch |

**Fehlende Unterlagen:** aus dem Lehrbuch S. 24–25, 32–69 (Ende der Kinematik mit den
Übungen, Kräfte, Impuls, Arbeit und Energie, Stöße, Drehmoment) und S. 397–405,
408–409, 416–417 (Grundlagen der Schwingung, Teile von Pendel und Dämpfung); Folien
zu Schwingungen (und zu Drehimpuls und Rollen, falls die Vorlesung sie bringt); ein Übungsblatt zu Kräften; Altklausuren
(bisher nur eine frühere Klausuraufgabe auf Blatt 4); Unterlagen zum Eingangstest; die
im PDF fehlenden Folien und die ausgefüllten Lückenfolien.

**Fragen an den Nutzer:**

1. Ist die Formelsammlung dein eigenes Blatt für die Klausur? Dann solltest du die
   Stellen unter „Fehler in den Unterlagen“ darauf verbessern.
2. Was kommt im Eingangstest dran, und soll die App darauf vorbereiten?
3. Gibt es Altklausuren, ausgefüllte Lückenfolien oder eine Mitschrift?
4. Kommen die fehlenden Buchseiten noch (vor allem S. 32–69 zu Kräften, Energie und
   Stößen und S. 397–405 zu den Grundlagen der Schwingung)?

**Ohne Gegenbescheid so entschieden (Vorschläge, im Plan zu M10 bestätigen):**
mittlere Geschwindigkeit ist Verschiebung durch Zeit, auch bei Hin- und Rückweg;
Rechenaufgaben prüfen mit Toleranz, signifikante Stellen nur in eigenen Aufgaben dazu;
angezeigt wird die Schreibweise der Folien und der Formelsammlung, getippt werden
beide; die Zentrifugalkraft wird als Trägheitskraft im mitbewegten System erklärt;
das Nachschlagewerk wird vollständiger als das Blatt des Nutzers.
