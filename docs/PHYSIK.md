# Physik: Themen, Aufgabenarten und Rechenschemata aus der Vorlesung

Stand: 15.11.2026 (erste Fassung 12.11.2026, geprüft und ergänzt am 15.11.2026,
Protokoll ganz unten). Der Nutzer hat die Unterlagen zu „Physik 1, MB1a“ hochgeladen:
Einführung, Kinematik Teil 1 und 2, Kräfte (Folien mit Lücken, die in der Vorlesung
gefüllt werden), Übungsblätter 1 bis 4 mit Lösungen, eine Mindmap zum Lösen von
Aufgaben und eine einseitige handschriftliche Formelsammlung; dazu das
Inhaltsverzeichnis des Lehrbuchs „Physik für Ingenieure“. Die Unterlagen selbst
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
| Noch ohne Unterlagen | laut Inhaltsübersicht später im Semester: Arbeit, Energie, Leistung; Stöße; Schwingungen (frei, gedämpft, erzwungen, Resonanz) und Wellen. Kommen in diese Datei, sobald der Nutzer sie hochlädt |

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
| Drehwinkel | $\theta$ (in Bildern auch $\varphi$) | rad, Umdrehung U, Grad | 1 rad ≈ 57,3° ≈ 0,159 U; eine Umdrehung = 360° = $2\pi$ rad |
| Winkelgeschwindigkeit | $\omega$ (auch „Kreisfrequenz“) | rad/s = s⁻¹ (in Lösungen auch 1/s) | |
| Winkelbeschleunigung | $\alpha$ | rad/s² = s⁻² | $\alpha$ heißt in Wurf- und Kräfteaufgaben auch ein Winkel |
| Frequenz, Drehzahl | $f$ (Drehzahl auch $n$) | Hz = s⁻¹; U/min | |
| Periode | $T$ | s | $T$ heißt in Textbüchern auch die Seilkraft |
| Anzahl Umdrehungen | $N$ | U | $\theta = 2\pi N$ |
| Federkonstante | $k$, in der Technik $D$ | N/m = kg/s² | |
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
| Vektoren: Summe, Vielfaches, Betrag, Einheitsvektor, Skalarprodukt, Winkel, Projektion, Kreuzprodukt, senkrecht/parallel | wie in Mathe (docs/AUFGABENARTEN.md), aber: **Projektion** heißt in der Vorlesung die skalare Komponente $b_{\parallel a} = \frac{\vec a \cdot \vec b}{|\vec a|} = |\vec b| \cos\beta$; sie kann negativ sein. Vielfaches: $|\lambda| > 1$ streckt, $|\lambda| < 1$ staucht, $\lambda < 0$ kehrt die Richtung um. Kreuzprodukt: Richtung nach der Rechte-Hand-Regel, $\vec b \times \vec a = -\vec a \times \vec b$, Betrag = Fläche des Parallelogramms | Skalarprodukt als Vektor; Projektion als Betrag genommen (Vorzeichen verloren); „negativer Faktor ändert nur die Länge“; Vorzeichen der mittleren Komponente beim Kreuzprodukt; Reihenfolge beim Kreuzprodukt vertauscht; durch den Betrag zum Quadrat geteilt; bei Vektoren mit Termen in $t$ das Minus nicht auf alle Summanden einer Komponente verteilt | M7 (Mathe), in Physik anwenden |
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
| Bahngeschwindigkeit als Kreuzprodukt | $\vec v = \vec\omega \times \vec r$, Richtung von $\vec\omega$ nach der Rechte-Hand-Regel | Reihenfolge $\vec r \times \vec\omega$ (falsches Vorzeichen); $|\vec r|$ statt $r_\perp$ | M10 mit M7 |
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
Varianten.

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
  $F$-$t$-Diagramm, Zielscheiben und Gauß-Kurven.
- **Mathe aus anderen Tätigkeiten:** Umstellen (vorhanden, mit Zeichen der Physik seit
  M6 4b-1), Ableiten (vorhanden), quadratische Gleichungen mit Auswahl der sinnvollen
  Lösung, Integrieren mit Anfangswert und lineare Gleichungssysteme (M9), Vektoren
  und Kreuzprodukt (M7), Winkelfunktionen und ihre Umkehrungen, Sinus- und
  Kosinussatz, Bogenmaß.

## Vorschlag für M10 (wird im Plan zu M10 entschieden)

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
sobald die Unterlagen da sind.

## Lehrbuch „Physik für Ingenieure“

Das Inhaltsverzeichnis liegt vor (Fotos vom 15.11.2026). Zu Physik 1 passen diese
Abschnitte (Seitenzahlen des Buchs); ihr Inhalt ist noch nicht gesichtet:

| Vorlesung | Abschnitte im Buch |
| --- | --- |
| Einführung (Größen, Messen) | 1.3 Physikalische Größen mit Messgenauigkeit, Fehlerfortpflanzung, Ausgleichsgerade und Übungen (S. 6–20) |
| Kinematik | 2.2 Kinematik des Punktes: eindimensional, dreidimensional, Kreisbewegungen, Übungen (S. 21–34) |
| Kräfte | 2.3 Newtonsche Axiome, Masse, Kraft (S. 34–41); 2.4 bewegte Bezugssysteme (S. 41–47); 2.5 Impuls (S. 47–52) |
| noch ohne Folien | 2.6 Arbeit und Energie, 2.7 Stoßprozesse, 2.8 Drehbewegungen mit Drehmoment (S. 52–69); 5.1 Schwingungen und 5.2 Wellen (S. 397–465) |
| Lösungen der Buchübungen | 12.1.1 Einführung und 12.1.2 Mechanik (S. 831–855), 12.1.5 Schwingungen und Wellen (S. 876–884); Konstanten 12.3 (S. 924) |
| später, andere Fächer | 2.9 starre Körper, 2.10 Gravitation, 2.11 Elastomechanik (S. 69–107, Technische Mechanik und Werkstoffkunde) |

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
| Lehrbuch, Inhaltsverzeichnis | Fotos | 8 (S. XXI bis XXVIII, vollständig) | Zuordnung zur Vorlesung erstellt (Abschnitt „Lehrbuch“); Inhalt der Kapitel noch nicht gesichtet |

**Fehlende Unterlagen:** die passenden Seiten des Lehrbuchs (Liste oben, dem Nutzer
genannt); Folien zu Arbeit, Energie, Stößen und Schwingungen; ein Übungsblatt zu
Kräften; Altklausuren (bisher nur eine frühere Klausuraufgabe auf Blatt 4);
Unterlagen zum Eingangstest; die im PDF fehlenden Folien und die ausgefüllten
Lückenfolien.

**Fragen an den Nutzer:**

1. Ist die Formelsammlung dein eigenes Blatt für die Klausur? Dann solltest du die
   Stellen unter „Fehler in den Unterlagen“ darauf verbessern.
2. Was kommt im Eingangstest dran, und soll die App darauf vorbereiten?
3. Gibt es Altklausuren, ausgefüllte Lückenfolien oder eine Mitschrift?

**Ohne Gegenbescheid so entschieden (Vorschläge, im Plan zu M10 bestätigen):**
mittlere Geschwindigkeit ist Verschiebung durch Zeit, auch bei Hin- und Rückweg;
Rechenaufgaben prüfen mit Toleranz, signifikante Stellen nur in eigenen Aufgaben dazu;
angezeigt wird die Schreibweise der Folien und der Formelsammlung, getippt werden
beide; die Zentrifugalkraft wird als Trägheitskraft im mitbewegten System erklärt;
das Nachschlagewerk wird vollständiger als das Blatt des Nutzers.
