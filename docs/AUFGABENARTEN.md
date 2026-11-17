# Aufgabenarten und Rechenschemata aus der Vorlesung MB1

Stand: 15.11.2026, dritte Fassung. Alle vorliegenden Unterlagen wurden Seite für Seite geprüft, Einzelheiten
stehen am Ende unter „Prüfung vom 15.11.2026“.

**Quellen:** 82 Dateien mit 961 Seiten, hochgeladen vom Nutzer am 12.11.2026:
- Skript-Kapitel 1 (in zwei Fassungen, eine mit handschriftlichen Notizen) und 3 bis 8; **Kapitel 2 fehlt**
- Vorlesungsmitschrift des laufenden Semesters (bis 11.11.2026)
- Übungen 1 bis 6 des laufenden Semesters, Lösungen zu 1 bis 5
- eine ältere Übungsreihe 1 bis 14 (vorhanden: 1 bis 4 und 7 bis 14; Lösungen zu 1 bis 4, 7, 8 und 9)
- eine zweite ältere Reihe (Blätter 3, 4, 5, 6 und 8, ohne Lösungen)
- sieben Tests zu den Kapiteln 1 bis 8 (ohne Lösungen)
- 16 echte Klausuren (SS 2015 bis WS 2025/26) und 10 Probe- und Übungsklausuren (SS 2012 bis WS 2018/19),
  alle ohne Lösungen
- Sammlungen: Ableitungen (Bildschirmfotos einer Lernseite, dazu ein älteres Übungsblatt mit handschriftlicher
  Lösung), Umkehrfunktionen, 4×4-Determinanten, Winkelgleichungen und Potenzen (beide auf Schulniveau, nur
  Ergebnisse)

**Regeln dieser Datei:** Die Unterlagen selbst liegen nicht im Repo (Urheberrecht, siehe CLAUDE.md).
Hier steht in eigenen Worten:
- **welche Arten** von Aufgaben es gibt
- **nach welchem Schema** man sie löst
- welche **Fehler** typisch sind (aus Lösungen, Randnotizen und dem Aufbau der Aufgaben)
- **wie die Unterlagen schreiben** (Abschnitt „Schreibweisen“)
- **wo** sie in der App hinkommen

Aufgaben entstehen immer aus der Engine mit eigenen Zahlen. Formen wie
„$\lvert ax + b\rvert = c$“ sind nur Muster.

Spalte „Wohin“: M6 = Meilenstein „Neue Struktur“ (docs/PLAN-M6.md, Schritt), M7 = Vektoren und Matrizen,
M9 = weitere Mathe-Themen, M12 = Nachschlagewerk, M13 = Klausurmodus, M6b = Bilder (docs/ROADMAP.md).

## Die Klausur: Aufbau und Gewicht

Gezählt an allen 16 echten Klausuren von SS 2015 bis WS 2025/26. Zwei davon sind unvollständig eingescannt:
- **WS 2015/16:** Aufgabe 7 fehlt im Scan. Die Probeklausur WS 2016/17 ist dieselbe Klausur (gleiches
  Deckblatt, gleiche Aufgaben). Dort ist Aufgabe 7 ein Gleichungssystem mit Parameter.
- **WS 2017/18:** Die Aufgaben 8 bis 10 (28 Punkte) fehlen. Nach der festen Reihenfolge sind es wohl Vektoren,
  ein Gleichungssystem und Geraden oder Ebenen.

**Rahmen:**
- 100 Punkte in 10 bis 12 Aufgaben, für 1,0 etwa 90 Punkte. Eine Bearbeitungszeit steht nirgends.
- Hilfsmittel: eine Formelsammlung und 5 handgeschriebene Blätter.
- **Taschenrechner: wechselnd.**
  - Verboten von SS 2015 bis WS 2019/20 und wieder WS 2023/24.
  - Ausdrücklich erlaubt von SS 2020 bis SS 2023 sowie in WS 2024/25 und WS 2025/26.
  - SS 2024 nennt ihn nicht.

  Die Aufgaben sind trotzdem so gebaut, dass fast alles exakt aufgeht. Nur einzelne Winkel und Stellen aus
  tan-Gleichungen brauchen einen Näherungswert.
- Seit SS 2020 hat das Deckblatt meist ein Feld „Bonuspunkte“ (bis 10, zuletzt bis 5); woher sie kommen,
  steht dort nicht.
- Ein Ergebnis ohne Rechenweg gibt keine Punkte.
- Zwischenergebnisse stehen oft zur Kontrolle dabei ($f'$, $f''$, Determinante, Spatprodukt). Manchmal soll ein
  vorgegebenes $f'$ nachgewiesen werden, $f''$ ist teils nur vorgegeben.
- Immer genau 50 Punkte Analysis (erste Hälfte) und 50 Punkte lineare Algebra und Geometrie.
- Feste Reihenfolge:
  - Analysis: gebrochen-rationale Funktion, Funktion aus dem Graphen bzw. Umkehrfunktion, Ableitungen mit
    Tangenten, Kurvendiskussion, Grenzwert
  - dann lineare Algebra: Inverse, Vektoren, Gleichungssystem, Geraden und Ebenen, Matrizen, Determinante
  - In WS 2025/26 rückte die Inverse ans Ende.
- Seit 2019 gibt es vorgedruckte Koordinatensysteme für die Skizzen.

**Die Bausteine und wie oft sie vorkamen** („von 16“; in WS 2017/18 fehlen drei Aufgaben im Scan):

| Baustein | Häufigkeit | Punkte | Was genau |
| --- | --- | --- | --- |
| Gebrochen-rationale Funktion untersuchen | 16/16 | 8–12 | Definitionslücken mit Art und Ordnung, Nullstellen mit Ordnung (fast immer eine doppelte), Achsenabschnitt, Asymptoten (meist schräg, sonst waagrecht oder die x-Achse), Vorzeichenschema, Skizze. Hebbare Lücken nur bis WS 2019/20 (dreimal), seither nur Pole, bis zur 3. Ordnung. Fast immer muss ein Polynom 3. Grades durch Raten einer Nullstelle zerlegt werden. Polynome stehen auch ungeordnet da, mit negativem Leitkoeffizienten, schon teilweise zerlegt oder als ausmultiplizierte dritte Potenz. Zweimal war eine Polynomdivision ausdrücklich verlangt. |
| Funktion aus einem Graphen ablesen | 13/16 | 3–5 | Zehnmal $A\cos(\omega x + \varphi) + b$: Ruhelage, Amplitude, primitive Periode, Kreisfrequenz, Phasenwinkel, Laufzeitdifferenz, jeweils mit Begründung am Graphen, die x-Achse in Vielfachen von $\pi$. Je einmal ein Sinus mit Ruhelage ohne vorgegebene Form, $r \cdot 2^{ax} + b$ (danach als $c\,e^{kx} + d$ schreiben) und $r\arctan(x - a) + b$. Dieselbe Abbildung kam in drei Klausuren vor. Falle: nach „$+\,b$“ gefragt, die Ruhelage ist aber 0. |
| Umkehrfunktion als eigener Block | 8/16 | 4–12 | **Nur bis WS 2022/23, seither nicht mehr.** Funktionen wie $\frac{c}{a + b\,e^{\pm x}}$, $\frac{c}{\ln(x + a)}$, $-\ln(a - x)$, auch mit Parameter. Gefragt sind Definitionsbereich, Randverhalten (bis zu vier Grenzwerte), Skizze durch Verschieben und Spiegeln, strenge Monotonie zeigen, Wertemenge, Umkehrfunktion mit Definitions- und Wertebereich, $f$ und $f^{-1}$ in einem Bild. Oder die Umkehrfunktion der eben abgelesenen Funktion. Falle: Eine Lücke im Definitionsbereich gibt ein Loch in der Wertemenge der Umkehrfunktion. |
| Ableitungen | 16/16 | 5–11 | Meist drei Funktionen, bis WS 2015/16 nur zwei; „Vereinfachen nicht verlangt“. Bausteine sind arctan, arcsin, tan, ln, Wurzeln und $e^{\ldots}$, bis dreifach verkettet. In jeder Klausur gibt es konstante Summanden als Falle ($\ln 3$, $\pi^2$, $x^{e}$, $\arctan$ einer Zahl, ln einer Potenz von $\pi$). |
| Tangenten | 15/16 | 2–9 | **Waagrechte Tangente:** oft mit „Extremum ja oder nein?“; Falle: Eine doppelte Nullstelle von $f'$ ist kein Extremum. Bei $e^x$ mal Winkelfunktion entsteht eine tan-Gleichung mit unendlich vielen Stellen. **Weitere Arten:** Tangente durch einen Punkt außerhalb (Berührstelle gesucht); Parameter der Funktion so wählen, dass die Tangente an einer festen Stelle durch einen Punkt geht; parallele Tangenten zweier Funktionen; „liegt ein Punkt auf der Tangente?“. 2025/26 stand die Tangente mit einem Grenzwert in einer Aufgabe. |
| Kurvendiskussion einer e- oder ln-Funktion | 16/16 | 11–16 | **e-Typen (siebenmal):** fünfmal $(x + c)\,e^{kx}$, dazu $\frac{e^x}{(e^x + c)^2}$ und $c\,e^{\text{quadratisch}}$. **ln-Typen (neunmal):** $\frac{\ln x}{x}$, $\frac{\ln x}{\sqrt{x}}$, $x(\ln x - c)$, $x^2(\ln x - c)$, $\sqrt{x}\ln x$, Polynom in $\ln x$. **Gefragt:** Definitionsbereich, Nullstellen, Achsenabschnitt, Randverhalten mit Begründung (oft $0 \cdot \infty$), $f'$ und $f''$ (zur Kontrolle, „zeigen Sie“ oder vorgegeben), Monotonie, Extrema, Krümmung, Wendepunkte, Wertemenge, globale Extrema, Skizze. |
| Grenzwert mit L'Hospital | 15/16 | 3–7 | **Meist $\frac{0}{0}$ bei $x \to 0$** mit Winkelfunktionen, ln oder e, bis zu dreimal L'Hospital. **Auch:** an einer Stelle ungleich 0 (etwa bei $\tan(\pi x)$), $\infty - \infty$ (Hauptnenner, einmal einseitig), $0 \cdot \infty$; zweimal zwei Grenzwerte. **Nie:** die Potenzformen $1^\infty$, $0^0$ und $\infty^0$. |
| Taylorpolynom | 1/16 | 5 | dritter Grad mit Näherungswert (WS 2018/19) |
| Inverse einer 3×3-Matrix | 16/16 | 5–7 | Gauß-Jordan, seit WS 2023/24 immer ausdrücklich verlangt (vorher manchmal) |
| Vektoren mit Parameter | 15/16 | 9–12 | **Gefragt:** Winkel (auch nur der Kosinus, auch ohne Rechner schätzen); Vektoren gegebener Länge senkrecht zu zwei Vektoren (±, auch ohne Längenvorgabe); Dreiecks- oder Parallelogrammfläche; orthogonal, spitz, stumpf, kollinear oder linear abhängig je nach Parameter; komplanar; Spat- oder Tetraedervolumen vorgegeben (Betrag, zwei Lösungen); Orthogonalprojektion. Seit WS 2021/22 fast immer 11 Punkte. |
| Gleichungssystem mit Parameter | 15/16 | 7–13 | Wann eindeutig lösbar (Determinante); Lösungsmenge für die Sonderwerte oder allgemein; Rang von Koeffizienten- und erweiterter Matrix. Oft zwei Parameter, einer links und einer rechts („eindeutig lösbar unabhängig von der rechten Seite“); Parameter auch als Quadrat. Dazu Lösung mit vorgegebener Komponente, homogenes System, Cramer für eine Unbekannte (zweimal, zuletzt WS 2020/21). WS 2015/16 hatte zusätzlich ein System ohne Parameter (Vektor als Linearkombination, 6 Punkte). |
| Geraden und Ebenen | 14/16 | 5–12 | **Lage und Abstände:** Lage zweier Geraden (oft mit Parameter im Stütz- oder Richtungsvektor) und Schnittmenge; Abstand Punkt–Ebene (Ebene meist in Parameterform), Punkt–Gerade, paralleler und windschiefer Geraden. **Ebenen:** Ebene durch Punkt und Gerade oder durch zwei Geraden (Parameter-, Normalen-, Koordinatenform); Schnitt Gerade–Ebene; Lage einer Geraden zu drei Ebenen. Falle in allen neueren Klausuren: Beide Objekte stehen mit demselben Parameterbuchstaben da. |
| Matrizen | 16/16 | 5–12 | **„Welche Ausdrücke sind definiert? Berechne sie.“** Meist neun Ausdrücke für 5–6 Punkte. Fallen: Inverse oder Determinante einer nicht quadratischen Matrix, Summe ungleicher Formate, Differenz zweier Nullmatrizen ungleichen Formats, Matrix mal ihre Inverse, $\det(C\,C^{-1})$, Inverse mal nicht quadratische Matrix. **Matrizengleichung (15/16):** erst allgemein nach $X$ (oder $X^{\mathsf T}$) auflösen, oft danach einsetzen. |
| Determinante mit Parameter | 16/16 | 5–8 | Zwölfmal 4×4, viermal 5×5, mit Kontrollwert. **Danach:** invertierbar? Rang; $\det(\lambda A) = \lambda^n \det A$, auch den Parameter aus einem vorgegebenen Wert bestimmen; $\det A^{\mathsf T}$, $\det A^{-1}$, $\det(A^k)$, $\det(A A^{\mathsf T})$; Spalten linear abhängig oder Basis; $A\vec x = \vec 0$ eindeutig lösbar; Determinante nach Zeilenumformungen. |

**Was sich in den neuesten Klausuren geändert hat (WS 2021/22 bis WS 2025/26):**
- Seit SS 2023 gibt es keinen Umkehrfunktions-Block mehr; die Tangenten sind wieder eine eigene Aufgabe.
- Der Graph ist immer ein Kosinus.
- Vektoren bringen fast immer 11 Punkte.
- Die Inverse wird seit WS 2023/24 ausdrücklich mit Gauß-Jordan verlangt.
- Bei den gebrochen-rationalen Funktionen gibt es keine hebbare Lücke mehr.
- Der Taschenrechner ist meist erlaubt.

**Wiederholungen:** Manche Funktionen, Matrizen und Abbildungen kommen fast gleich wieder: dieselbe
Tangentenfunktion, eine fast gleiche 5×5-Matrix, dieselbe Kosinus-Abbildung.

**Probeklausuren:**
- Ab WS 2014/15 haben sie denselben Aufbau, 1 bis 3 Wochen vor der Klausur.
- Zweimal war die Probe eine Klausur des Vorjahres:
  - WS 2016/17: unverändert WS 2015/16
  - WS 2018/19: fast unverändert WS 2017/18
- Die Probe deckt die echte Klausur nicht ganz ab: Die Probe WS 2018/19 hatte weder das Taylorpolynom noch die
  Frage „waagrechte Tangente oder Extremum“, beides kam in der Klausur.
- Von den zehn Dateien sind fünf Übungs- und fünf Probeklausuren. Bei zwei führt der Dateiname in die Irre.

**Übungs- und Probeklausuren 2012/13 (älteres Format):**
- Rahmen: sechs Aufgaben zu je 20 Punkten (120 Punkte), Taschenrechner erlaubt, nur 4 handgeschriebene Blätter.
- **Vereinfachen war Pflicht.** Die Regeln dafür taugen als Maßstab für „vereinfacht“ in der App: keine
  negativen Hochzahlen, keine Doppelbrüche, gekürzt, zusammengefasst, gemeinsame Faktoren ausgeklammert.
- Dazu kamen Themen, die später nicht mehr vorkommen:
  - implizites Ableiten mit Tangente
  - Stetigkeit und Differenzierbarkeit stückweiser Funktionen, Parameter so wählen, dass die Funktion
    (zweimal) stetig differenzierbar ist
  - Partialbruchzerlegung
  - Gleichungen und Ungleichungen mit ln, e und Beträgen (bis SS 2015 eine eigene Aufgabe mit 4–5 Punkten)
  - Winkelgleichungen; Betragsfunktion stückweise schreiben; „gerade Funktion zeigen“
  - Potenzterme mit irrationalen Hochzahlen
  - Kraftaufgaben (Zerlegung, Arbeit, zwei Seilkräfte)
  - Cramer bei 2×2
  - Inverse von $A \pm cE$ als Vorstufe einer Matrizengleichung
  - Wendetangente und „größte Intervalle, auf denen $f$ umkehrbar ist“ in der Kurvendiskussion

**Nie in einer echten Klausur:** komplexe Zahlen, Mengen, Summenzeichen, Horner-Schema, Interpolation,
Linearisieren (nur einmal ein Taylorpolynom), Integrale, Parameterkurven, Polarkoordinaten, Drehmatrizen,
Krümmungsmaß und Newton-Verfahren. Diese Themen (soweit sie überhaupt in den Unterlagen stehen) kommen in den
Übungen vor und sind Grundlage für den Rest.

**Ziel in der App:** eine Probeklausur Mathe wie bei Chemie, aus genau diesen Bausteinen, mit Kontrollwerten.
Eingeplant als M13 direkt nach M7 (Wunsch des Nutzers, 14.11.2026: „der wichtigste Punkt“), zusammen mit den
Bausteinen, die noch fehlen (docs/ROADMAP.md). Der Plan zu M13 rechnet ohne Taschenrechner. Da die neueren
Klausuren ihn meist erlauben, steht das als Frage an den Nutzer am Ende dieser Datei.

## Das laufende Semester (WS 26/27)

**Übungen** (Lösungen zu 1 bis 5, zu 6 noch nicht):

| Übung | Themen |
| --- | --- |
| 1 | Logarithmische Gleichungen (Faktor vor dem Logarithmus, zwei Basen mit gleichem Argument), Logarithmen aus zwei bekannten Werten abschätzen, Betragsgleichungen mit einem und zwei Beträgen (Ergebnis eine Zahl, keine Lösung oder ein Halbstrahl). Die Konstanten sind gerundet, die Lösungen stimmen nur ungefähr. |
| 2 | Polynome malnehmen, zerlegen, Horner-Schema (Divisoren 2. und 3. Grades, auch mit Leitkoeffizient ungleich 1), unbekannte Koeffizienten, mehrfache Nullstellen; Graphen verschieben, strecken, spiegeln (Grundgraph eine Treppenfunktion als Bild); Schwingungen skizzieren und aus dem Graphen in Sinus- **und** Kosinusform angeben |
| 3 | Interpolation (Newton, in der Lösung auch Lagrange), Ableitung einer Geschwindigkeit mit Einheit deuten, Ableitungsregeln (Kürzen vor dem Ausmultiplizieren) |
| 4 | Logarithmisch ableiten, Quotientenregel, Linearisieren (Werte links und rechts der Stelle, Vergleich mit dem genauen Wert), Folgengrenzwerte (vierte und verschachtelte Wurzeln, mit Parameter, Produkt zweier Folgen), Grenzwerte $x \to x_0$ mit L'Hospital |
| 5 | Vektoren: Summe, Länge, Verbindungsvektor, Umfang, Mittelpunkt, Vektor gegebener Länge gegensinnig parallel (2D), Zerlegung parallel und senkrecht (auch in 5 Dimensionen), Dreiecksfläche, $(\vec a \cdot \vec b)\,\vec c$ gegen $\vec a\,(\vec b \cdot \vec c)$, Spatprodukt in zwei Reihenfolgen, Winkel, Winkel zu einer Achse |
| 6 | Linearkombination prüfen (mehr Gleichungen als Unbekannte), Dimension und Basis eines Spanns, Projektion auf den Spann zweier Vektoren, Matrizenprodukte „wenn möglich“ mit Transponierten |

**Ablauf der Vorlesung laut Mitschrift** (die Vorlesung nimmt die Skript-Kapitel in anderer Reihenfolge,
1 → 2 → 8.1 → 3 → 6.2 → 6.1):

| Datum | Thema (Kapitel laut Mitschrift) |
| --- | --- |
| 06.–08.10. | Potenzen, Wurzeln, Logarithmen, Basiswechsel, Formel nach jeder Größe umstellen, Log- und Betragsgleichungen, Vieta, e- und ln-Funktion, Umkehrfunktion, cosh, sinh, tanh (1.5, 1.6) |
| 13.–15.10. | Graphen transformieren, Winkelfunktionen, allgemeine Schwingung, Formeln der Trigonometrie, Polynome, Horner-Schema, Nullstellenform, Fundamentalsatz der Algebra (1.9, 1.10) |
| 20.–22.10. | Interpolation nach Newton; „Differenzieren und Integrieren“: Ableitung deuten, h-Methode, Ableitungstabelle, alle Regeln, höhere Ableitungen (1.10.1, 2) |
| 27.10. | logarithmisch Ableiten, Linearisieren, Differential (Zusatz zu 2.1) |
| 28.–29.10. | Grenzwerte, L'Hospital (8.1) |
| 29.10.–04.11. | Vektoren: Grundlagen, Skalarprodukt, Zerlegung, Kreuzprodukt über das Moment, Dreiecksfläche, Normale, Spatprodukt, Tetraeder (3) |
| 05.–10.11. | Vektorraum, Linearkombination, lineare Unabhängigkeit, Basis, Polynome als Vektoren, Dimension und Basis eines Spanns, Projektion in eine Ebene (6.2) |
| 11.11. | Matrizen: Rechnen, Spur, Transponierte, Falk-Schema, Einheitsmatrix, Gleichungssystem als $A\vec x = \vec b$, Inverse (Definition und Regeln) (6, 6.1) |

Noch nicht dran (Stand 11.11.): Gauß und Gauß-Jordan, Determinanten, Cramer, Geraden und Ebenen (Kapitel 7),
gebrochen-rationale Funktionen und Kurvendiskussion (Kapitel 4 und 5), Taylorpolynom höheren Grades (die
Mitschrift nennt „Taylorpolynom“ nur als anderen Namen für die Tangente), Integrale.

## Aufbau des Skripts

| Kapitel | Seiten | Inhalt |
| --- | --- | --- |
| 1 Grundlagen | 37 | 1.1 Mengen, 1.2 Zahlenmengen, Intervalle, Betrag, 1.3 Summen, Produkte, Fakultät, 1.4 Potenzen, Wurzeln, Wurzelgleichungen, 1.5 Logarithmen, 1.6 Beträge, 1.7 Trigonometrie (ohne Aufgaben), 1.8 Lineare Gleichungssysteme |
| 2 | – | **fehlt.** Laut Mitschrift „Differenzieren und Integrieren“: Ableitungsregeln, logarithmisch Ableiten, Linearisieren; der Test zu Kapitel 2 fragt Ableitungen und Tangenten. |
| 3 Vektorrechnung | 63–89 | Pfeile und Koordinaten, Skalarprodukt (mit Polarkoordinaten und Projektion), Kreuzprodukt, Spatprodukt |
| 4 Funktionen | 90–129 | Funktionsbegriff, lineare und quadratische Funktionen, Transformationen, implizite Darstellung, stückweise Funktionen und Stetigkeit, Monotonie, Extrema, Krümmung, Symmetrie, Potenzfunktionen, Periodizität, Schranken, Umkehrfunktion |
| 5 Elementare Funktionen | 130–181 | Polynome, gebrochen-rationale Funktionen, Wurzel- und Potenzfunktionen, Exponential- und Logarithmusfunktionen, Winkel-, Arcus- und Hyperbelfunktionen |
| 6 Matrizen, Determinanten, lineare Gleichungssysteme | 182–220 | Rechnen, Inverse, Matrizengleichungen, Vektorräume, Determinanten, Lösungsraum, Gleichungssysteme mit Parameter |
| 7 Analytische Geometrie | 221–237 | Geraden- und Ebenengleichungen, Lagebeziehungen, Abstände, Winkel |
| 8 Anwendungen der Analysis | 238–245 | nur 8.1: Tangente als Näherung, Differential, Grenzwerte, L'Hospital mit allen unbestimmten Formen |

Die ältere Übungsreihe und die Tests folgen der Reihenfolge des Skripts (Vektoren vor den Funktionen,
Matrizen vor der Geometrie). Die Kurvendiskussion hat kein eigenes Kapitel: Prüfregeln in Kapitel 4, vier
ausgerechnete Beispiele in Kapitel 5, das Randverhalten in Kapitel 8.

## Schreibweisen der Unterlagen

Die App soll die Schreibweisen der Vorlesung kennen und bei Eingaben die gängigen Formen annehmen.

- **Mengen und Zahlen:**
  - $\subset$ schließt Gleichheit ein (daneben $\subseteq$), echte Teilmenge $\subsetneq$.
  - $\{x \mid \ldots\}$, $\emptyset = \{\,\}$.
  - $\mathbb N$ ohne 0, $\mathbb N_0$, $\mathbb R^+$ ohne 0, $\mathbb R^+_0$.
  - Paare $(x, y)$ oder wegen des Dezimalkommas $(x \mid y)$.
  - $A \times B$ heißt im Skript auch „Kreuzprodukt“ (Verwechslung mit Vektoren möglich).
  - Das exklusive Oder wird als Vereinigung mit Punkt geschrieben.
  - $\Rightarrow$, $\Leftrightarrow$, hinreichend und notwendig, $:=$ für Definitionen.
- **Intervalle:** Handschrift und neuere Blätter mit nach außen gedrehten Klammern ($]a, b[$, $[a, \infty[$),
  das Skript meist mit runden Klammern. Ergebnisse auch als $\mathbb R \setminus\, ]{-c}, c[$. Die Übungen des
  laufenden Semesters schreiben Bereiche als Ungleichungen oder in Worten („alle $x$ mit …“).
- **Gleichungen:**
  - Lösungsmenge $\mathbb L = \{\ldots\}$, leer als $\mathbb L = \{\,\} = \emptyset$.
  - Unendlich viele Lösungen als $\lvert\mathbb L\rvert = \infty$ oder mit Parametern „$\mid r, s, t \in \mathbb R$“.
  - Die Umformung steht rechts hinter einem senkrechten Strich (z. B. „mal 2“, „hoch 2“, „ln“).
  - $\Leftrightarrow$ zwischen den Zeilen, $\Rightarrow$ nach dem Quadrieren.
  - Probe als linke Seite gleich rechte Seite mit Haken oder Blitz; $x_{1/2}$.
  - Die $abc$-Formel heißt „Mitternachtsformel“.
  - Vieta in der Form $(x + a)(x + b)$ mit $a + b = p$, $a \cdot b = q$ und den Nullstellen $-a$, $-b$.
  - „NR“ heißt Nebenrechnung.
- **Logarithmen:** $\lg$ für die Basis 10, $\ln$, $\operatorname{ld}$ für die Basis 2 (die Mitschrift weist darauf
  hin, dass diese Namen nicht einheitlich sind). Der Basiswechsel heißt in der Mitschrift „Trick für den
  Taschenrechner“. Ergebnisse stehen als $\log_a b$, als Bruch aus ln-Termen oder als Wurzel.
- **Funktionen:**
  - $f\colon D \to Z$, $x \mapsto y$; $D_f$, $D_{\max}$, $W_f$; $f \equiv c$.
  - Die Umkehrfunktion als $f^{-1}$ oder mit Querstrich, der Graph als $K_f$ („Schaubild“).
  - $\sin^2 x$ heißt $(\sin x)^2$; $\sin x^2$ heißt $\sin(x^2)$; $f^n(x)$ heißt $(f(x))^n$.
  - $\tan^{-1}$ ist arctan, aber $(\cot x)^{-1}$ der Kehrwert.
- **Vorzeichenschema:**
  - Tabelle mit den Faktoren in den Zeilen, $\oplus$ und $\ominus$ im Kreis.
  - Unter jeder Stelle steht N1, N2 (Nullstelle mit Ordnung) bzw. P1 bis P4 (Pol mit Ordnung) und
    „VZW“ oder „kein VZW“.
  - Start rechts mit dem Vorzeichen des Leitterms, Kontrolle links.
  - Skizze: Der mögliche Bereich wird schraffiert, Asymptoten gestrichelt, eine hebbare Lücke als leerer Kreis.
- **Schwingungen:** $A$ Amplitude, $\omega$ Kreisfrequenz (Mitschrift: Winkelfrequenz), $\varphi$ Phasenwinkel
  (Mitschrift: Anfangsphase), $T$ primitive Periode bzw. Schwingungsdauer, $\frac{\varphi}{\omega}$
  Laufzeitdifferenz (auch $L$), $b$ Ruhelage.
- **Ableitungen und Grenzwerte:** $f'(x)$, $\dot v$ für die Zeitableitung, $\frac{df}{dx}$; einseitige
  Grenzwerte $x \to a^+$ und $a^-$, Ergebnisse $0^+$, $0^-$. Die Mitschrift markiert L'Hospital mit „0/0“ am
  Gleichheitszeichen.
- **Vektoren:**
  - Pfeil über dem Buchstaben, Verbindungsvektor als Pfeil über zwei Punktnamen.
  - Spalten (in den Übungen 5 und 6 auch Zeilen mit Kommas).
  - Punkte als $P(x, y, z)$, $P(x \mid y \mid z)$ oder $Q = (\ldots)$.
  - Betrag $\lvert\vec a\rvert$ oder $\lVert\vec a\rVert$, normierter Vektor als $\vec a$ mit hochgestellter 0;
    $\vec a^{\,2}$ für $\vec a \cdot \vec a$.
  - Skalarprodukt im Skript mit Punkt, handschriftlich und in Tests mit Kringel $\circ$, in Übung 5 ganz ohne
    Zeichen.
  - Winkel $\angle(\vec a, \vec b)$; Spatprodukt $[\vec a, \vec b, \vec c]$, im Skript als
    $\vec a \cdot (\vec b \times \vec c)$, in der Mitschrift als $(\vec a \times \vec b) \cdot \vec c$.
  - Projektion als $\operatorname{pr}_{\vec v}\,\vec a$ oder $\vec a_{\vec v}$; $\parallel$, $\perp$, gleich- und
    gegensinnig parallel als Doppelpfeile.
- **Geraden und Ebenen:**
  - $g\colon \vec x = \vec x(t) = \vec x_0 + t\,\vec v$ mit $t \in \mathbb R$; Ebene $\vec x(t, s)$.
  - Normalenform $(\vec x - \vec x_0) \circ \vec n = 0$; Hesse $\vec n \circ \vec x = d$.
  - Abstände $d(Q, g)$, $d(Q, E)$, $d(g_1, g_2)$. Der Buchstabe $d$ steht zugleich für die Konstante der
    Ebene und den Abstand.
- **Matrizen und Gleichungssysteme:**
  - Transponierte im Skript und in älteren Klausuren $A^t$, in neueren Klausuren und Übungen $A^T$, einmal $A'$.
  - Einheitsmatrix $E$ bzw. $E_n$ (englisch $I$); $\mathbb R^{m \times n}$, „Typ $m \times n$“.
  - Determinante $\det A$ oder mit senkrechten Strichen (kein Betrag); Spur $\operatorname{sp}(A)$.
  - „Rang A“, erweiterte Matrix $(A \mid \vec b)$; $A_{ij}$ ist die Streichmatrix, $A_i$ die Matrix der
    Cramerschen Regel.
  - **Gauß-Tabelle:**
    - Variablen über den Spalten, Strich vor der rechten Seite.
    - Die Umformung steht rechts neben der Zeile, ein Pfeil zeigt zur Zielzeile, ein Bogenpfeil bedeutet
      Zeilentausch.
    - Gleichungen (I), (II), …; „ZSF“ für Zeilenstufenform.
    - Nullzeile „redundant“, Widerspruch mit Blitz, freie Variable „frei wählbar“.

## Grundlagen

| Art | Schema (kurz) | Typische Fehler | Wohin |
| --- | --- | --- | --- |
| Mengen: Beziehungen (Teilmenge, gleich, mehrere zugleich), Schnitt, Vereinigung, Differenz, Produktmenge $A \times B$ aufzählen, Venn-Diagramme (auch Distributivgesetz und De Morgan zeigen), Zahlenmengen schneiden, Mengen aufzählen, Sätze in Mengensprache („alle …“ als Teilmenge, „es gibt …“ als Schnitt ungleich leer); Logik: hinreichend, notwendig, Kontraposition | Definitionen, Rechengesetze | $A \setminus B = B \setminus A$ angenommen; Reihenfolge im Paar; $\{\,\} \ne \{0\}$ übersehen; $\emptyset$ ist Teilmenge jeder Menge, aber kein Element von $\emptyset$; ausschließendes statt einschließendes Oder | M9 (Mengen und Summen), Venn mit M6b |
| Zahlenmengen, Intervalle, Betrag: Bedingungen mit „und“ bzw. „oder“ am Zahlenstrahl und als Intervall; $\lvert x\rvert < c$, $\le$, $>$, $\ge$; Betrag als Abstand, Eigenschaften, Dreiecksungleichung; „in welcher Zahlenmenge ist die Gleichung lösbar?“ | „und“ ergibt den Schnitt, „oder“ die Vereinigung; $\lvert x\rvert < c$ ist ein Band um 0, $\lvert x\rvert > c$ zwei Halbstrahlen; beim Malnehmen mit einer negativen Zahl dreht sich das Zeichen; $x^2 \le c$ heißt $\lvert x\rvert \le \sqrt c$ | Klammer bei $\infty$ geschlossen ($\infty$ ist keine Zahl); Rand falsch ein- oder ausgeschlossen; Zeichen nicht gedreht; Grenzfälle (Betrag ≤ negative Zahl: keine Lösung; Betrag ≥ negative Zahl: alle $x$); „oder“ kann ganz $\mathbb R$, „und“ die leere Menge ergeben | M6 5d oder M9 |
| Summen und Produkte mit $\sum$ und $\prod$, Fakultät | über die Summanden eine Zeile mit den Werten des Laufindex schreiben; ausschreiben, Indexverschiebung (Grenzen mitverschieben), Teleskopsumme, konstanter Summand (Zahl der Summanden), Startindex ≤ 0, Differenz zweier verschobener Summen; Bildungsgesetz finden (geometrisch, alternierend mit $(-1)^k$, Brüche, Potenzreihe); leere Summe 0, leeres Produkt 1, $0! = 1$, $(n + 1)! = (n + 1)\,n!$ | Faktor 0 übersehen; Summanden falsch gezählt; Vorzeichenfaktor nicht passend zum Start ($(-1)^{k-1}$ und $(-1)^{k+1}$ sind beide richtig) | M9 (Mengen und Summen) |
| Potenzen und Wurzeln: Term in die Form $a^x$ bringen (auch Binome als Basis, irrationale Hochzahlen, Variable im Wurzelexponenten), negative Hochzahlen beseitigen, teilweise Wurzel ziehen, wissenschaftliche Schreibweise (Mantisse von 1 bis unter 10), $x^n = a$ lösen, Hochzahl $k$ mit „Term = $x^k$“ bestimmen | Wurzeln als Potenzen, Potenzgesetze; Wurzelgesetze für $a, b \ge 0$; bei geradem $n$ zwei Lösungen, bei ungeradem eine; $\sqrt{c^2} = \lvert c\rvert$, bei einer Summe unter der Wurzel erst ausklammern | Regel für $a^n + b^n$ oder $a^n b^m$ erfunden; $(a + b)^2 = a^2 + b^2$; $\sqrt{c^2} = c$; Minus vor einer Klammer im Exponenten nicht verteilt; $-a^n$ mit $(-a)^n$ verwechselt; negative Zahl ohne Klammer potenziert | M6 Schritt 6 |
| Nenner rational machen | mit der Wurzel erweitern (auch dritte Wurzel, auch mit Buchstaben); bei Summen mit dem Gegenstück (dritte binomische Formel) | Erweitern mit $\sqrt a - \sqrt b$ nur für $a \ne b$ (sonst $\frac{0}{0}$); Zähler als Binom falsch ausmultipliziert | M6 Schritt 6 |
| Logarithmen ohne Rechner: Wert im Kopf (Argument als Potenz der Basis, auch Bruch, Wurzel, negative Werte), aus zwei gegebenen Werten abschätzen, als Summe schreiben, zu einem Logarithmus zusammenfassen, Produkt zweier Logarithmen mit vertauschten Basen, Vorzeichen deuten, Umkehrformeln | Logarithmengesetze für positive Argumente, Basiswechsel; $\log_a x < 0$ für $x < 1$ (bei $a > 1$) | Basiswechsel falsch herum; $\log(x + y)$ zerlegt; $\frac{\ln a}{\ln b}$ als $\ln\frac{a}{b}$; Vorzeichen bei ln eines Bruchs kleiner 1 | M6 Schritt 6 |
| Wurzelgleichungen mit Zahlen: Wurzel gleich Zahl, Wurzel gleich negative Zahl (sofort keine Lösung), zwei Wurzeln, $\sqrt{ax + b} = cx + d$ (rechte Seite als Binom quadrieren), $a\sqrt{x} + b = x$, Quadrat einer Summe mit $\sqrt{x}$, Wurzel aus einem Betrag, Wurzel unter einer dritten Wurzel | Definitionsbereich (unter der Wurzel ≥ 0), Wurzel allein stellen, quadrieren (bei zwei Wurzeln zweimal), lösen, **Probe in der Ausgangsgleichung** (Quadrieren ist nur „⇒“); bei $a\sqrt{x} + b = x$ auch $u = \sqrt{x} \ge 0$ mit Rücksubstitution | Probe vergessen, Scheinlösung behalten; durch einen Term mit $x$ geteilt statt ausgeklammert (Lösung verloren, Satz vom Nullprodukt); Malnehmen mit 0 ist keine Äquivalenzumformung | M6 4b |
| Logarithmische Gleichungen: Logarithmen auf beiden Seiten, Zahl dazu, Faktor vor dem Logarithmus, verschiedene Basen (auch gleiches Argument in zwei Basen), $\frac12\ln$ zusammen mit dem ln einer Wurzel | Definitionsbereich (Argumente > 0), Faktor als Hochzahl hineinziehen, Zahl als Logarithmus derselben Basis schreiben, zusammenfassen (nur „⇒“, der Definitionsbereich wird größer), entlogarithmieren, lösen, **gegen den Definitionsbereich prüfen**; verschiedene Basen über $\log_a b = \frac{\ln b}{\ln a}$ oder alles in ln umrechnen und den Logarithmus ausklammern; „erst rechnen, dann Probe“ ist ein zweiter erlaubter Weg | Zahl nicht als glatten Logarithmus erkannt, früh gerundet, Definitionsbereich nicht geprüft (die Mitschrift prüft ihn nie); $\ln(x^2) = 2\ln x$ ohne Betrag (eine Lösung geht verloren: beim Logarithmus eines Quadrats sind beide Vorzeichen Lösungen); $\log(x + y)$ zerlegt | M6 4b |
| **Exponentialgleichungen** | gleiche Basis: Hochzahlen gleichsetzen; verschiedene Basen: beide Seiten logarithmieren, $x$ ausklammern, oder nach Basen sortieren und $\left(\frac{a}{b}\right)^x$ bilden; gemeinsame Potenz ausklammern ($a^{x+k} + a^x$); $e^x$ und $e^{-x}$: mit $e^x$ malnehmen, $u = e^x$, quadratische Gleichung, $u \le 0$ verwerfen; Form „Zahl mal $(1 - e^{kx})$ = c“: e-Term allein stellen, dann ln (Vorzeichen des Ergebnisses klären); Satz vom Nullprodukt | $a^x = b$ mit $b \le 0$ für lösbar gehalten; $u \le 0$ behalten; Faktor wie $e^{-x} + 1$ gleich 0 gesetzt; ln einer Summe zerlegt | M6 4b |
| Anwendungen mit e und ln: Halbwertszeit, Zerfallskonstante, Verdopplungszeit (Rate aus der Verdopplungszeit, unabhängig vom Startzeitpunkt), Zeit bis zu einem Prozentsatz, Rückgang in Prozent, Abkühlung, Sättigung (aus Grenzwert und einem Wert), logistisches Wachstum, Zuverlässigkeit, Dezibel und Richterskala (mit „zeigen Sie“), Zinseszins (jährlich, unterjährig, stetig), barometrische Formel, lineares gegen exponentielles Wachstum | Modell aufschreiben, Bedingung einsetzen, nach der Größe im Exponenten umstellen (ln); Wachstum zur Basis 2 in die Basis e umrechnen | Prozentsatz statt Anteil eingesetzt, Vorzeichen im Exponenten | M6 4b (Formelsammlung), mit Einheiten M10 |
| Betragsgleichungen und -ungleichungen mit einem oder zwei Beträgen; Lösung eine Zahl, zwei Zahlen, leere Menge oder ein ganzer Halbstrahl | **Fallunterscheidung:** Inhalt jedes Betrags gleich 0 setzen (Fallgrenzen; der Grenzpunkt gehört zum Fall „≥ 0“), Zahlengerade in Bereiche teilen, je Bereich den Betrag durch $+(\ldots)$ oder $-(\ldots)$ ersetzen (ganze Klammer), lösen, gegen die Bedingung des Bereichs prüfen; immer wahr heißt ganzer Bereich, nie wahr heißt keine Lösung; vereinigen. **Kandidaten** (Hauptweg der laufenden Vorlesung): je Betrag beide Vorzeichen, bei $n$ Beträgen $2^n$ Fälle, alle Kandidaten in die Ausgangsgleichung einsetzen | Fallgrenze bei 0 statt bei der Nullstelle des Inhalts; nur den ersten Summanden negiert; Minus vor dem Betrag nicht verteilt; Lösung nicht mit dem Bereich verglichen; „immer wahr“ nicht als Bereich gedeutet; < und ≤ an der Fallgrenze vertauscht; $\sqrt{c^2} = c$ statt $\lvert c\rvert$; gemischte Zahl als Produkt gelesen | M6 5d |
| Formeln aus Technik und Physik nach einer Größe umstellen (auch eine Potenzformel nach Vorfaktor, Basis und Exponent) und Doppelbrüche darin auflösen | von außen nach innen umkehren; Doppelbruch: Teilbrüche gleichnamig, mit dem Kehrwert malnehmen, kürzen; beim Wurzelziehen ± beachten | – | M6 4b-1 (fertig), mit Einheiten M10 |
| Quadratische Terme zerlegen (Vieta), Scheitelform durch quadratisches Ergänzen oder über $f' = 0$, Zahl der Nullstellen über die Diskriminante | Vieta wie in der Vorlesung: Zahlen $a$, $b$ mit $a + b = p$ und $a \cdot b = q$ suchen, dann $(x + a)(x + b)$ mit Nullstellen $-a$, $-b$ (nur bei Leitkoeffizient 1), sonst Mitternachtsformel; Ergänzen auch bei negativem oder gebrochenem Leitkoeffizienten | Vorzeichen der Nullstellen aus Vieta; $-b$ in der Formel; Buchstaben der Normal- und der Scheitelform verwechselt (sie bedeuten Verschiedenes) | M6 Schritt 6 |
| Trigonometrie: Grad und Bogenmaß (Rechner auf rad oder deg), besondere Werte mit Vorzeichen je Quadrant (Merkhilfe $\frac{\sqrt k}{2}$), sin, cos, tan, cot, sec, csc am Dreieck und Einheitskreis, Formeln für $-x$, $x + \frac{\pi}{2}$, $x + \pi$, Additionstheoreme, Doppel- und Halbwinkel, $\sin^2$ und $\cos^2$ über $\cos 2x$, $\sin^2 + \cos^2 = 1$, $1 + \tan^2 = \frac{1}{\cos^2}$, $1 + \cot^2 = \frac{1}{\sin^2}$, Sinus- und Kosinussatz (nur auf einem handschriftlichen Formelblatt) | Einheitskreis, Symmetrien; aus einem Funktionswert und dem Quadranten die anderen Werte (auch: Quadrant unmöglich) | $\sin^2 x$ mit $\sin(x^2)$ verwechselt; Rechner auf Grad statt Bogenmaß; Vorzeichen im Additionstheorem von $\cos(x \pm y)$ | Aufgaben M9 (mit M6b), Formeln M12 |

## Funktionen

| Art | Schema (kurz) | Typische Fehler | Wohin |
| --- | --- | --- | --- |
| Maximaler Definitionsbereich (Nenner, Wurzel, ln, Wurzel im Nenner, ln eines Betrags, ln im Nenner) | jede Bedingung aufschreiben (Nenner ≠ 0, Radikand ≥ 0, Argument > 0; bei ln im Nenner zusätzlich Argument ≠ 1), Ungleichungen lösen (oft quadratisch), alles schneiden; in Anwendungen zusätzlich der physikalisch sinnvolle Bereich | ≥ statt > beim ln; Nennerbedingung vergessen; Zeichen nicht gedreht | M13 Schritt 5a-3 (Baustein „Definitionsbereich und Wertemenge“), Teile schon in M6 |
| Wertemenge | über Scheitel, Asymptoten, Monotonie, den Graphen oder den ausgeschlossenen Wert der Umkehrfunktion; stetige Funktion auf einem geschlossenen Intervall hat Maximum und Minimum | – | über die Ränder und die Umkehrfunktion: M13 Schritt 5a-3; über Scheitel und Extrema: M9 bzw. Kurvendiskussion (M13 Schritt 8) |
| Symmetrie prüfen (auch die der Ableitung); Beweis „gerader plus ungerader Teil“ | $f(-x)$ bilden und mit $f(x)$ und $-f(x)$ vergleichen; „weder noch“ mit einem Zahlenbeispiel belegen | nur auf gerade geprüft; Absolutglied übersehen | M9 |
| Monotonie: Intervalle am Graphen ablesen, strenge Monotonie ohne Ableitung zeigen (über $x_0 < x_1$ oder die Verkettung), mit $f'$ | $f' > 0$ reicht für strenge Monotonie, ist aber nicht nötig; Intervalle schließen die Extremstelle ein und einen Pol aus | aus $f' = 0$ an einer Stelle auf „nicht streng monoton“ geschlossen | M9 |
| Umkehrfunktion berechnen (auch mit Parameter) mit Definitions- und Wertebereich; Ableitung der Umkehrfunktion | Umkehrbarkeit: injektiv (Test mit waagrechten Geraden), dazu Zielmenge gleich Wertemenge; sonst den Definitionsbereich einschränken (Parabel ergibt $\sqrt{\ }$ oder $-\sqrt{\ }$, Winkelfunktionen, cosh). Nach $x$ auflösen, $x$ und $y$ tauschen (in Anwendungen bleiben die Namen, z. B. Zeit als Funktion der Höhe); Definitions- und Wertebereich tauschen die Rollen; Graph an $y = x$ spiegeln. Bei Hyperbelfunktionen $u = e^x$ und die negative Lösung verwerfen, bei tanh über $e^{2x}$. $(f^{-1})'(x) = \frac{1}{f'(f^{-1}(x))}$, so die Ableitungen von $\sqrt x$, $\ln x$ und den Arcusfunktionen | $x$ und $y$ nicht getauscht; ausgeschlossenen Wert übersehen; beide Vorzeichen der Wurzel behalten; durch $y - c$ geteilt, ohne $y \ne c$ zu fordern; Umkehrfunktion mit Kehrwert verwechselt. Falle „falls sie existiert“: Auch eine nicht monotone Funktion kann umkehrbar sein, wenn ihre Äste getrennte Wertebereiche haben | M6 4b (mit der Umstell-Engine), Graph M6b, Ableitung M6 Schritt 7 |
| Implizite Darstellung, Kreisgleichung, „Ist das eine Funktion?“ (Test mit senkrechten Geraden) | Kreis als zwei Wurzeläste; Kreisgleichung über den Betrag eines Vektors | – | M9, Bild M6b |
| Graphen verschieben, strecken, spiegeln: $a \cdot f(kx + d) + c$, $f(-x)$, $-f(x)$, $\lvert f(x)\rvert$, auch an einer stückweisen Funktion; Graph aus einem Grundgraphen entwickeln (z. B. $\frac{c}{1 - e^{x}}$ aus $e^x$; Kehrwert-Graphen: eine Nullstelle wird zum Pol, große Beträge werden klein) | markante Punkte umrechnen (Argument gleich jeder Knickstelle setzen) oder erst ausklammern $f(k(x + \frac{d}{k}))$; Betrag: Teil unter der x-Achse spiegeln; erst vereinfachen (z. B. $e^{\ln(\ldots)}$ nur dort, wo ln definiert ist) | um $d$ statt um $\frac{d}{k}$ verschoben; $x + a$ als Verschiebung nach rechts; $f(kx)$ mit $k > 1$ als Streckung statt Stauchung gedeutet | M6b, M9 |
| Schwingungen $A\sin(\omega t + \varphi)$ bzw. $A\cos(\omega t + \varphi) + b$ ablesen und skizzieren; Sinus- und Kosinusform ineinander umrechnen; $a\cos\omega t + b\sin\omega t$ in eine Kosinusform bringen; gedämpfte Schwingung $x_0\,e^{-\delta t}\cos\omega t$ (Hüllkurve, Abfall auf $\frac1e$ nach $\frac1\delta$); Modelle aus Text (Wellenhöhe gleich doppelte Amplitude, Tageslänge im Jahreslauf) | erst die Hilfsfunktion $A\cos\omega t$, dann um $\frac{\varphi}{\omega}$ nach links (Laufzeitdifferenz); Periode $\frac{2\pi}{\omega}$; Maximum aus $\omega t + \varphi = 0$; eine Periode ab $-\frac{\varphi}{\omega}$ zeichnen. Umrechnung mit $a = x_0\cos\varphi$, $b = -x_0\sin\varphi$, $x_0 = \sqrt{a^2 + b^2}$, dann $\varphi = \arccos\frac{a}{x_0}$ für $b \le 0$, sonst $2\pi - \arccos\frac{a}{x_0}$ | Verschiebung $\varphi$ statt $\frac{\varphi}{\omega}$; Phase beim Wechsel zwischen Sinus und Kosinus in die falsche Richtung verschoben (so in einer offiziellen Lösung); arccos liefert nur Werte in $[0, \pi]$, Vorzeichen von $b$ übersehen (Achtung: $b$ heißt hier etwas anderes als die Ruhelage) | **Klausur:** Aufgabe „Graph ablesen“ mit M6b; Umrechnung M9 |
| Winkelgleichungen: alle Lösungen oder die Lösungen in einem Intervall ($[0, 2\pi]$, halboffen, teils in Grad): $\sin x = a$, verschobene Argumente, quadratisch in sin oder cos, $\sin^2$ durch $1 - \cos^2$ ersetzen, Doppelwinkel, mit tan und cot, halbe Winkel, Quadrieren | Grundlösung mit arcsin, arccos, arctan; **zweite Lösungsschar** (bei sin: $\arcsin a + 2k\pi$ und $\pi - \arcsin a + 2k\pi$; bei cos: $\pm\arccos a + 2k\pi$; $k \in \mathbb Z$; für $\lvert a\rvert > 1$ keine Lösung); passende Werte auswählen; Zahl der Lösungen vorher am Graphen schätzen; Substitution, $\lvert u\rvert > 1$ verwerfen; **ausklammern statt durch sin teilen**; bei tan Definitionsbereich (mit cos malnehmen) | zweite Schar vergessen (der Rechner liefert nur eine); durch $\sin x$ geteilt; Werte außerhalb des Intervalls; Scheinlösungen nach dem Quadrieren; Identität nicht erkannt (Lösung ist die ganze Grundmenge ohne Lücken) | M9 (Funktionen und Schwingungen) |
| Arcus-Werte genau: arcsin, arctan besonderer Werte, $\arcsin(\sin u)$ außerhalb des Hauptbereichs, $\tan(\arcsin a)$, $\cos(\arcsin x) = \sqrt{1 - x^2}$; arctan-Additionstheorem zeigen | Hauptbereiche, Pythagoras mit Vorzeichen (Begründung über den Hauptbereich) | $\arcsin(\sin u) = u$ angenommen; $\cos^{-1}$ als $\frac{1}{\cos}$ | M9 |
| Funktionstypen kennen: Potenz- (nach Vorzeichen und Parität des Exponenten), Wurzel-, e-, ln-, Winkel- (mit sec, csc, cot), Arcus-, Hyperbel- und Areafunktionen (Definitionsbereich, Wertebereich, Nullstellen, Asymptoten, Symmetrie, Periode, Schranken), Kettenlinie $a\cosh\frac{x}{a}$ (Parameter aus Maßen bestimmen), cosh ist keine Parabel, Signum, Heaviside | Tabellen | Exponential- mit Potenzfunktion verwechselt | Lernkarten und M12, Auswahlaufgaben M9 |
| Modelle und Darstellungen: Proportionalitäten, Funktionsterm aus einer Wertetabelle (Gerade, Parabel), Ausgleichsgerade aus Messwerten, einfach- und doppelt-logarithmische Darstellung (Exponential- bzw. Potenzfunktion wird zur Geraden), Plot- und Modellaufgaben deuten (sinnvoller Bereich, Bedeutung einer Polstelle) | Steigung im Log-Bild ist $\log a$ bzw. die Hochzahl; Werte von Log-Achsen ablesen | – | M9, mit Einheiten M10 |
| Stückweise Funktionen, Stetigkeit und Differenzierbarkeit (Handytarif, Reibungsmodelle mit Signum, Einschalten mit Heaviside) | an der Nahtstelle linker Grenzwert, rechter Grenzwert und Funktionswert vergleichen; Parameter so wählen, dass die Funktion stetig ist (eine Gleichung je Nahtstelle, bei zwei Parametern ein Gleichungssystem); differenzierbar: einseitige Ableitungen vergleichen, „zweimal stetig differenzierbar“: Wert, $f'$ und $f''$ gleichsetzen; Betrag und Signum als stückweise Funktion; Nullstellen je Abschnitt | Seiten vertauscht; Nullstelle eines Abschnitts behalten, die nicht im Abschnitt liegt; Problemstelle am Rand einer Wurzel übersehen, während die Nahtstelle glatt ist | M9 |
| Geradengleichungen und Funktionsterm aus Punkten (Gerade, Parabel durch drei Punkte, auch als CAD-Anwendung) | Punkt-Steigung, zwei Punkte (nur bei verschiedenen x-Werten), parallel, senkrecht ($-\frac{1}{m}$); Parabel: Gleichungssystem | senkrechte Steigung $-m$ statt $-\frac{1}{m}$ | M9, Parabel mit Gauß in M7 |

## Polynome und gebrochen-rationale Funktionen

| Art | Schema (kurz) | Typische Fehler | Wohin |
| --- | --- | --- | --- |
| Polynome malnehmen; Grad, Leitkoeffizient, Koeffizientenvergleich | Koeffizientenschema: jede Zeile ein Faktor, Spalten nach Potenzen addieren, fehlende Potenzen mit 0; Probe: Leitterm des Produkts gleich Produkt der Leitterme, Grade addieren sich | – | M9 Polynome |
| Polynomdivision lang und mit dem Horner-Schema (Divisoren 2. und 3. Grades) | erst nach Potenzen sortieren, fehlende mit 0; **Dividend und Divisor** durch den Leitkoeffizienten des Divisors teilen; links die Koeffizienten des Divisors ohne die führende 1 mit umgedrehtem Vorzeichen (Absolutglied oben); hinter dem Doppelstrich nur noch addieren (Rest); Rest bei Division durch $(x - a)$ ist $p(a)$ | nur den Divisor normiert; Spaltensumme falsch, hinter dem Trennstrich weitergerechnet, Spalte des Absolutglieds vergessen | M9 Polynome |
| Unbekannte Koeffizienten einer Division bestimmen | Koeffizientenvergleich oder rückwärts im Horner-Schema ergänzen | – | M9 Polynome |
| Funktionswert mit dem Horner-Schema | einzeiliges Horner-Schema | – | M9 Polynome |
| Nullstellen und Zerlegung in Linearfaktoren, mehrfache Nullstellen, Fundamentalsatz (Zerlegung im Reellen in Linearfaktoren und quadratische Faktoren ohne Nullstelle) | ausklammern; Teiler des Absolutglieds probieren (nur bei ganzzahligen Koeffizienten und Leitkoeffizient 1; betragskleinste zuerst); mit Horner abspalten (bei mehrfacher Nullstelle wiederholen), Rest mit $pq$- oder $abc$-Formel; biquadratisch substituieren; doppelte Nullstelle ist auch Nullstelle von $p'$ | durch $(x - a)$ geteilt, obwohl $-a$ die Nullstelle ist; $-b$ in der $abc$-Formel; quadratischen Faktor mit negativer Diskriminante weiter zerlegt; „ab Grad 3 gibt es keine Formel“ (falsch: Formeln gibt es bis Grad 4, erst ab Grad 5 nicht) | M9 Polynome |
| Polynom mit vorgegebenen Nullstellen bauen; Polynom skizzieren | $c \cdot \prod (x - x_i)$, ist der Grad größer als die Zahl der Nullstellen, ist eine mehrfach; Verhalten für $\lvert x\rvert \to \infty$ aus dem Leitterm (vier Fälle); Vorzeichenwechsel nur bei ungerader Vielfachheit; Skizzen-Schema: Leitterm, Nullstellen, Vorzeichenschema, qualitative Schlüsse vor dem Ableiten (zwischen zwei Nullstellen liegt ein Extremum, eine doppelte Nullstelle ist eines), dann $f'$ und $f''$ | – | M9 Polynome, Bild M6b |
| Interpolation nach Newton (dividierte Differenzen), auch Lagrange oder als Gleichungssystem | Grad gleich Zahl der Punkte minus 1; Punkte nacheinander einbauen; Tabelle, im Nenner die äußersten x-Werte; Polynom aufbauen und ausmultiplizieren | Nenner aus benachbarten statt äußersten x-Werten | M9 Polynome |
| **Gebrochen-rationale Funktion untersuchen** (Klausur, jedes Jahr) | 1. Zähler und Nenner zerlegen (oft verkleidet: ausmultiplizierte dritte Potenz, versteckter gemeinsamer Faktor, Faktor mit Minus oder Vorfaktor, ungeordnet); 2. **Definitionsbereich aus der ungekürzten Form**; 3. vollständig kürzen; 4. Nullstellen aus dem gekürzten Zähler mit Ordnung, nur wenn im Definitionsbereich; 5. **hebbare Lücke** (Skript: hebbare Singularität; verschwindet nach dem Kürzen, Wert der gekürzten Form, stetige Ergänzung), **Pol** mit Ordnung (Vorzeichenwechsel nur bei ungerader Ordnung); 6. Achsenabschnitt; 7. Asymptote aus der Polynomdivision $f = h + \frac{r}{q}$: Zählergrad < Nennergrad → $y = 0$, gleich → Quotient der Leitkoeffizienten, um 1 größer → schräge Gerade, allgemein ist das Polynom $h$ die Asymptote; **Annäherung von oben oder unten** aus dem Vorzeichen des Rests, getrennt für $x \to +\infty$ und $x \to -\infty$; 8. Vorzeichenschema mit Nullstellen **und** Polen; 9. Skizze (möglichen Bereich schraffieren) | Definitionsbereich aus der gekürzten Form; hebbare Lücke als Pol; Nullstelle außerhalb des Definitionsbereichs behalten (auch: eine hebbare Lücke mit Wert 0 ist keine Nullstelle); Pol im Vorzeichenschema vergessen; Ordnung vor dem Kürzen gezählt; Graph auf der falschen Seite der Asymptote; die Funktion selbst „schräge Asymptote“ genannt | **eigene Tätigkeit „Funktion untersuchen“** (M9, geführt in Teilschritten), Skizze mit M6b |
| Gebrochen-lineare Funktion $\frac{ax + b}{cx + d}$ als verwandelte Hyperbel; Kehrwert einer Parabel ohne Nullstelle | per Division auf „Konstante + $\frac{k}{x - p}$“ bringen, dann verschieben, strecken, spiegeln; Pol bei $-\frac{d}{c}$, Asymptote $\frac{a}{c}$ | – | M9, Bild M6b |
| Umkehraufgabe: Funktion mit gegebenen Polen, Nullstellen und Asymptoten angeben | Faktoren bauen, Grad passend wählen | – | M9 (Stufe 5) |
| Anwendungen: Parallelschaltung zweier Widerstände (einer veränderlich), Gewicht in der Höhe (Pol 2. Ordnung), Doppler- und Raketenformel (Bedeutung der senkrechten Asymptote), Bogen als Parabel, Biegelinie eines Balkens | mathematischer gegen physikalisch sinnvollen Definitionsbereich | – | M9, mit Einheiten M10 |
| Partialbruchzerlegung (Übungsklausuren bis 2015; in der App schon bei Brüchen Stufe 5) | erst Polynomdivision, Nenner zerlegen, Ansatz (auch doppelte Nullstelle, quadratischer Faktor ohne Nullstelle), Koeffizientenvergleich oder Einsetzen | – | vorhanden (M2b), ggf. M9 |

## Differentialrechnung

| Art | Schema (kurz) | Typische Fehler | Wohin |
| --- | --- | --- | --- |
| Ableitungsregeln an verschachtelten Termen (Klausur: drei Funktionen, Vereinfachen nicht verlangt), auch zweite und dritte Ableitung, andere Variable $t$ | **Vorher umformen:** Wurzeln und Brüche als Potenzen schreiben; einen Bruch mit Einzelnenner aufteilen; steht eine Zahl im Zähler, besser negativer Exponent und Kettenregel; ln von Produkt, Quotient, Potenz und Wurzel erst zerlegen; $\ln(e^{\ldots})$ vereinfachen. **Dann die Regeln:** Produkt-, Ketten- und Quotientenregel. Bei der Produktregel mit 3 oder 4 Faktoren wird in jedem Summanden genau ein Faktor abgeleitet. Bei der Quotientenregel den Nenner nicht ausmultiplizieren; bei einer Potenz im Nenner einen Faktor kürzen, dann steigt der Exponent nur um 1. **Bausteine:** arcsin, arccos, arctan, tan ($\tan' = 1 + \tan^2$), cot, sinh, cosh, tanh. **Älteres Format:** Vereinfachen war Pflicht (Regeln oben). | **Konstanten** wie $\ln 3$, $\pi^2$, $e^{\pi}$, $\arctan\sqrt{\pi}$ oder ein Winkelwert in Grad wie $x$ abgeleitet (Ableitung ist 0, ein Faktor bleibt stehen); $x^{e}$ falsch. **Verwechslungen:** $\sin(x^2)$ mit $\sin^2 x$; $e^{-x^2}$ mit $(e^{-x})^2$; $\ln^2 x$ mit $\ln(\ln x)$; Ableitung von $\sin$ als $-\cos$. **Rechenfehler:** innere Ableitung vergessen; Quotientenregel mit $v'$ statt $v$; Vorzeichen im Zähler der Quotientenregel; Faktor im Zähler verloren; falscher Faktor beim Gleichnamigmachen; Nennerpotenz zu klein (alle so in handschriftlichen Musterlösungen) | M6 Schritt 7 (Arcus- und tan-Bausteine prüfen) |
| Logarithmisch ableiten: $f(x)^{g(x)}$, $a^x$, $x^x$ | $f^g = e^{g \ln f}$ und Kettenregel, oder $f' = f \cdot (\ln f)'$ | Potenz- oder e-Regel allein | M6 Schritt 7 |
| Ableitung an einer Stelle mit Einheit deuten (Kosten, Gewinn, Ladung, Geschwindigkeit); Weg, Geschwindigkeit, Beschleunigung, Zeitpunkt des Maximums; Weg-Zeit-Gesetz mit $\ln\cosh$ | ableiten, einsetzen, Einheit = Einheit der Funktion pro Einheit der Variable, Vorzeichen deuten („steigt bzw. sinkt ungefähr um“, nur bei kleiner Änderung im Verhältnis zur Zeitskala) | Wert nicht ausgerechnet; negative Beschleunigung als Bremsen gedeutet, obwohl die Geschwindigkeit dort 0 ist (Umkehrpunkt); Betrag der Summe mit Summe der Beträge verwechselt (Verschiebung gegen Weg) | M6 Schritt 7 |
| Differenzenquotient (h-Methode) | Sekante zur Tangente; aufstellen, $h$ ausklammern, kürzen, $h \to 0$ | – | M6 Schritt 7 |
| **Tangenten** (Klausur, jedes Jahr) | Tangente: $y = f(x_0) + f'(x_0)(x - x_0)$; Normale mit $-\frac{1}{f'(x_0)}$. **Waagrecht:** $f'(x) = 0$ lösen (oft $e^x$ mal cos, dann tan, oder Quotient aus Quadraten), dann Extremum ja oder nein. **Durch einen Punkt $P$ außerhalb:** Berührstelle $x_0$ unbekannt, $P$ in die Tangentengleichung einsetzen, nach $x_0$ lösen (meist zwei Lösungen). **Parallele Tangenten zweier Funktionen:** $f'(x) = g'(x)$. **Parameter so wählen**, dass eine Tangente durch einen Punkt geht. **Wendetangente**, Tangente an gegebener Stelle, „liegt ein Punkt auf der Tangente?“ | waagrechte Tangente sofort als Extremum gemeldet (doppelte Nullstelle von $f'$ ist ein Sattelpunkt); $P$ für den Berührpunkt gehalten; Tangentenformel ohne Ableitungsstrich | M6 Schritt 7 oder M9 (Stufe 4–5), M13 |
| **Kurvendiskussion** (Klausur, jedes Jahr; Funktionen wie $(x + c)e^{kx}$, $x^a(\ln x - c)$, $\frac{\ln x}{x}$, $\frac{\ln x}{\sqrt{x}}$, $\sqrt{x}\ln x$, $(\ln x)^2 - \ln x$, $c\,e^{\text{quadratisch}}$, $\frac{e^x}{(e^x + 1)^2}$; in Übungen auch mit Parameter $k > 0$, mit Wurzel ($x\sqrt{x + c}$, $x\,e^{-k\sqrt x}$), mit arctan ($e^{k\arctan x}$, zwei verschiedene waagrechte Asymptoten), $e^{-1/(x + c)}$, Betragsfunktionen und Polynome) | Definitionsbereich (auch von $f'$), Nullstellen, Achsenabschnitt; Verhalten am Rand mit Begründung (L'Hospital oder „e wächst schneller als jede Potenz, ln langsamer“); $f'$ (oft „zeigen Sie“), kritische Punkte ($f' = 0$ oder $f'$ nicht definiert, z. B. Knick eines Betrags); Vorzeichenschema von $f'$ → Monotonie-Intervalle, Extrema (Vorzeichenwechsel oder $f''$-Test; ist $f'' = 0$, entscheidet er nichts); $f''$ → Krümmung, Wendepunkte (Wechsel der Krümmung im Innern; $f''' \ne 0$ reicht; Sattelpunkt; Wendepunkt mit senkrechter Tangente; bei e-Funktionen oft über $u = e^x$); Wertemenge, globale Extrema (kritische Punkte und Randwerte vergleichen; Randpunkte sind keine lokalen Extrema), Grenzwert von $f'$; Symmetrie; Skizze; größte Intervalle, auf denen $f$ umkehrbar ist | $f' = 0$ für hinreichend gehalten; aus $f'' = 0$ auf „kein Extremum“ geschlossen; Randwerte bei globalen Extrema vergessen; Faktor $e^{\ldots}$ im Vorzeichenschema nicht als immer positiv erkannt; Krümmung vertauscht ($f'' > 0$ heißt links gekrümmt); Höhe des Graphen aus $f'$ allein geschlossen | **eigene Tätigkeit „Funktion untersuchen“** (M9), Skizze M6b, M13 |
| Extremwertaufgaben aus Anwendungen (Sehwinkel als Differenz zweier arctan, Fläche in Abhängigkeit von einem Parameter minimieren) | Zielfunktion aufstellen, ableiten, kritische Stellen, Art nachweisen | Maximum nicht nachgewiesen | M9 |
| Linearisieren und Tangente, Näherungswerte; Differential $dy = f'(x_0)\,dx$, Fehlerrechnung (nur als Stichwort) | gleichwertige Wörter: Tangente, Linearisierung, 1. Näherung, Taylorpolynom 1. Ordnung; Stelle $x_0$ („Arbeitspunkt“) nah und leicht zu rechnen wählen, nicht an einer Polstelle; $y = f(x_0) + f'(x_0)(x - x_0)$, einsetzen, mit dem genauen Wert vergleichen, auch links von $x_0$; die Näherung ist gut, wenn sich die Steigung langsam ändert | Stelle an einer Polstelle, zu weit weg | M9 (Linearisieren) |
| Taylorpolynom höheren Grades (einmal in der Klausur, in Skript und Mitschrift nicht) | Ableitungen an der Stelle, Formel, Näherungswert | Fakultät im Nenner vergessen | M9 (Linearisieren, Stufe 5) |
| Implizites Ableiten mit Tangente (nur in den Übungsklausuren 2012/13, einmal mit arctan) | beide Seiten nach $x$ ableiten, $y'$ freistellen; Punkt prüfen | – | später, niedrige Priorität |

## Grenzwerte

| Art | Schema (kurz) | Typische Fehler | Wohin |
| --- | --- | --- | --- |
| Grenzwerte für $n \to \infty$ und $x \to \pm\infty$ (auch Folgen mit vierten und verschachtelten Wurzeln, mit Parameter, als Produkt zweier Folgen) | **Ausmultiplizieren**, wenn sich führende Glieder aufheben; bei einer Wurzeldifferenz mit dem Gegenstück erweitern. **Rangordnung** für $x \to +\infty$: e-Funktion vor Potenz vor Logarithmus vor beschränkten Termen; unter mehreren e-Termen gewinnt die größte Basis; für $x \to -\infty$ verschwinden die e-Terme. **Ausklammern:** die schnellsten Glieder bzw. die höchste Potenz, bei Wurzeln die höchste Potenz herausziehen. Ergebnis ist eine Zahl, $\pm\infty$ oder „existiert nicht“ (z. B. bei einem schwingenden Ausdruck). Ein Grenzwert mit Parameter wird als Term angegeben. | führende Glieder heben sich auf und wurden nicht ausmultipliziert; eine Wurzel durch ihren Leitterm ersetzt (unzulässig, so in der Mitschrift); $\infty - \infty = 0$ gesetzt | M9 Grenzwerte |
| Grenzwerte für $x \to x_0$ (Klausur, jedes Jahr), einseitige Grenzwerte, stetige Fortsetzung an einer hebbaren Lücke | einsetzen; bei $\frac{0}{0}$ erst kürzen oder mit dem Gegenstück erweitern; **L'Hospital** nur bei $\frac{0}{0}$ oder $\frac{\infty}{\infty}$, Zähler und Nenner **getrennt** ableiten, mehrfach wenn nötig, auch für $x \to \pm\infty$; statt L'Hospital auch in Teilbrüche aufteilen und bekannte Grenzwerte nutzen; Stelle auch ungleich 0 (z. B. bei $\tan(\pi x)$); Grenzwert über Folgen erklärt | L'Hospital ohne unbestimmte Form (Ergebnis falsch, so vorgeführt im Skript und in der Mitschrift); Quotientenregel statt getrennt abgeleitet; Kettenregel im Zähler vergessen; Wert besonderer Winkel falsch; einseitiger Grenzwert ohne unbestimmte Form verkannt | M9 Grenzwerte, M13 |
| Weitere unbestimmte Formen: $0 \cdot \infty$, $\infty - \infty$, $1^\infty$, $0^0$, $\infty^0$ (die Potenzformen nur in Skript, Übungen und Übungsklausuren, nie in einer echten Klausur) | $0 \cdot \infty$: als Bruch schreiben, geschickt wählen; $\infty - \infty$: auf einen Nenner bringen; Potenzformen: $f^g = e^{g \ln f}$, erst den Grenzwert des Exponenten (oft $0 \cdot \infty$), am Ende wegen der Stetigkeit von $e$ einsetzen | $1^\infty$ für 1 gehalten; $0^0$ als Zahl (1) mit der Grenzform verwechselt; L'Hospital direkt auf ein Produkt oder eine Potenz; am Ende das $e^{\ldots}$ vergessen | M9 Grenzwerte (Stufe 4–5) |

## Vektoren

Grundlage: Skript-Kapitel 3 und 6.2, Übungen 5 und 6 des laufenden Semesters, ältere Blätter, Tests, jede
Klausur.

| Art | Schema (kurz) | Typische Fehler | Wohin |
| --- | --- | --- | --- |
| Rechnen: Summe, Vielfache, Vektorterm vereinfachen, Vektorgleichung nach einem Vektor auflösen, Gegenvektor mit Summe null; geometrische Beweise mit Vektoren (Seitenmitten eines Vierecks, Thales, Kosinus-Additionstheorem); Zeichenaufgaben (Pfeile addieren, Parallelogrammregel) | koordinatenweise; wie Terme mit Buchstaben | durch einen Vektor geteilt oder Vektoren gekürzt; Vektoren verschiedener Dimension addiert | M7 (Term- und Umstell-Engine mit Vektorzeichen), Bilder M6b |
| Verbindungsvektor, Länge, Mittelpunkt, Umfang, vierter Punkt eines Parallelogramms, Mittendreieck | „Spitze minus Fuß“, Betrag mit Pythagoras (auch in mehr als drei Dimensionen) | falsch herum subtrahiert | M7 |
| Einheitsvektor, Vektor gegebener Länge gleichsinnig, gegensinnig, senkrecht | normieren, mit der Länge malnehmen; senkrecht in der Ebene: Komponenten tauschen, ein Vorzeichen ändern ($(v_1, v_2)$ wird $(-v_2, v_1)$, Drehung um 90°); senkrecht im Raum: Kreuzprodukt normieren | Gegenvorzeichen (zweite Lösung) vergessen | M7 |
| Polarkoordinaten in der Ebene (Skript-Kapitel 3, nur eine Bemerkung ohne Aufgabe; in der Sache auch Kräfte aus Betrag und Winkel) | $r = \sqrt{u_1^2 + u_2^2}$, Winkel von der positiven x-Achse, zurück $(r\cos\varphi, r\sin\varphi)$; $\varphi = \arctan\frac{u_2}{u_1}$ nur rechts der y-Achse, links plus 180° | Quadrant des Winkels | M7 (Ergänzung), M12 |
| Skalarprodukt, Winkel, Richtungswinkel zu den Achsen ($\cos^2\alpha + \cos^2\beta + \cos^2\gamma = 1$); Vorzeichen deuten, auch mit Parameter; Betrag einer Linearkombination aus Beträgen und Winkel; Parameter für einen vorgegebenen Winkel; Winkel in Körpern aus Punkten | $\cos\varphi = \frac{\vec a \cdot \vec b}{\lvert\vec a\rvert\,\lvert\vec b\rvert}$; Skalarprodukt > 0 heißt Winkel unter 90° (0° eingeschlossen), < 0 heißt stumpf oder gestreckt, = 0 senkrecht (auch beim Nullvektor); $\vec a \cdot \vec b = \pm\lvert\vec a\rvert\,\lvert\vec b\rvert$ genau bei gleich- bzw. gegensinnig parallel; Cauchy-Schwarz; $\lvert\vec a + \vec b\rvert^2$ ausmultiplizieren; Winkel ohne Rechner aus Vorzeichen und Größe des Kosinus abschätzen; vorgegebener Winkel: quadrieren, Vorzeichen prüfen | $(\vec a \cdot \vec b)\vec c = \vec a(\vec b \cdot \vec c)$ angenommen; $(\vec a \cdot \vec b)^2 = a^2 b^2$; Zahl mal Vektor mit Skalarprodukt verwechselt; Bruch aus Skalarprodukten gekürzt; $\cos^{-1}$ als Kehrwert | M7 |
| Zerlegung parallel und senkrecht, Projektion auf eine Richtung, Projektion auf den Spann zweier Vektoren (in eine Ebene) | $\operatorname{pr}_{\vec b}\,\vec a = \frac{\vec a \cdot \vec b}{\vec b \cdot \vec b}\,\vec b$, $\vec a_\perp = \vec a - \vec a_\parallel$; Probe: Summe ergibt $\vec a$, $\vec a_\perp \cdot \vec b = 0$; auf einen Spann: Ansatz mit jedem Basisvektor skalar malnehmen, das entstehende Gleichungssystem (Normalgleichungen) ist symmetrisch, Probe: der Fehlervektor steht senkrecht auf der Basis | Projektion von $\vec a$ auf $\vec b$ mit der von $\vec b$ auf $\vec a$ verwechselt; $\lvert\vec b\rvert$ statt $\lvert\vec b\rvert^2$ im Nenner; stumpfer Fall (Vorzeichen); Projektion auf den Spann komponentenweise gelöst | M7 |
| Kreuzprodukt, Parallelogramm- und Dreiecksfläche (auch aus drei Punkten), Normalenvektor, Parallelität (Kreuzprodukt = $\vec 0$), Kreuzprodukt mit Unbekannten gleich null oder senkrecht bzw. kollinear zu einem dritten Vektor | nur für drei Komponenten; Rechte-Hand-Regel, Betrag $\lvert\vec a\rvert\,\lvert\vec b\rvert\sin\varphi$; Schema mit Hilfszeilen (die ersten zwei Zeilen unten wiederholen); Probe: Ergebnis senkrecht zu beiden; Regeln: Vertauschen dreht das Vorzeichen, nicht assoziativ, kein neutrales Element; Fläche $\frac{1}{2}\lvert\vec a \times \vec b\rvert$; Fläche mit Parameter minimieren | Vorzeichen der mittleren Komponente; Reihenfolge; $\frac{1}{2}$ vergessen; Kreuzprodukt in 2D oder 4D gebildet | M7 |
| Spatprodukt, Volumen von Spat, Prisma ($\frac{1}{2}$), Pyramide mit Parallelogramm als Grundfläche ($\frac{1}{3}$) und Tetraeder ($\frac{1}{6}$; in Blättern und Tests heißt die von drei Vektoren aufgespannte Dreieckspyramide „Pyramide“), Oberfläche aus vier Dreiecken; komplanar; Rechtssystem | Sarrus oder $\vec a \cdot (\vec b \times \vec c)$ bzw. $(\vec a \times \vec b) \cdot \vec c$; zyklisches Vertauschen behält das Vorzeichen; Volumen ist der **Betrag**; komplanar heißt Spatprodukt 0 (dann linear abhängig); vorgegebenes Volumen gibt zwei Lösungen; Rechtssystem heißt Spatprodukt > 0 | Betrag vergessen; $\frac{1}{3}$ und $\frac{1}{6}$ verwechselt; Linkssystem (Achsen falsch beschriftet) | M7 |
| Linearkombination, lineare Unabhängigkeit (auch mit Parameter), Basis, Dimension des Spanns, Basis ergänzen; Polynome als Vektoren | Gleichungssystem (zwei Gleichungen lösen, die übrigen prüfen) oder Determinante; Faustregeln (Nullvektor, parallel, vier Vektoren im Raum sind immer abhängig); Dimension und Basis: Vektoren als Zeilen schreiben und umformen; Polynome über ihre Koeffizienten vergleichen | „paarweise nicht parallel heißt unabhängig“ (bei drei und mehr Vektoren falsch); dritte Gleichung nicht geprüft; Fangfrage „zwei Vektoren als Basis des Raums“ | M7 |
| Wissensfragen: Vektorarten (frei, linienflüchtig, gebunden), Nullvektor (zu allem parallel und senkrecht), „parallel“ manchmal nur gleichsinnig, Rechenregeln aller drei Produkte (Zahl oder Vektor?), „Welche Gleichung stimmt?“ ($\sqrt{\vec a^{\,2}} = \lvert\vec a\rvert$ usw.) | – | Skalar, Vektor und Betrag verwechselt | M7 (Auswahl), Lernkarten |
| Technik: Kräfte aus Betrag und Winkel (auch Kompassrichtungen), resultierende Kraft mit Winkel, zwei Seilkräfte (Betrag einer Kraft so wählen, dass die Resultierende eine vorgegebene Richtung hat), schiefe Ebene (Hangabtrieb $\sin$, Normalkraft $\cos$, Reibung proportional zur Normalkraft), Arbeit $W = \vec F \cdot \vec s$ (nach dem Winkel umstellen), Drehmoment $\vec M = \vec r \times \vec F$ (Hebelarm vom Drehpunkt zum Angriffspunkt), Lorentzkraft gleich null, Last an Seil oder Ausleger, rechtwinkliges Dreieck nachweisen | Komponenten $\lvert\vec F\rvert(\cos\alpha, \sin\alpha)$, addieren, Betrag und Winkel zurück | sin und cos am Hang vertauscht; Quadrant des Winkels; Winkel von Norden statt von der x-Achse gemessen; Reihenfolge im Kreuzprodukt (Vorzeichen) | M7, Einheiten M10 |

## Geraden und Ebenen

Grundlage: Skript-Kapitel 7, Blatt 13 der älteren Reihe, Blatt 4 der zweiten Reihe, Test zu Kapitel 7/8, fast
jede Klausur.

| Art | Schema (kurz) | Typische Fehler | Wohin |
| --- | --- | --- | --- |
| Gerade aus Punkt und Richtung oder zwei Punkten (auch in der Ebene); liegen Punkte auf einer Geraden, vier Punkte in einer Ebene | Parameterform; einsetzen bzw. Spatprodukt | – | M7 |
| Ebene: Parameter-, Normalen-, Koordinatenform (im Skript auch „parameterfreie Darstellung“), Hessesche Normalenform; umrechnen; Ebene durch drei Punkte, durch Gerade und Punkt, durch zwei Geraden; Spurpunkte, Schnittgeraden mit den Koordinatenebenen | drei Punkte → zwei Richtungen → Normalenvektor per Kreuzprodukt (gemeinsamen Faktor kürzen) → Koordinatenform; Hesse: $\lvert\vec n\rvert = 1$ und $d \ge 0$, dann ist $d$ der Abstand zum Ursprung (eindeutig erst bei $d > 0$); zurück: drei Achsenschnittpunkte oder zwei Variablen frei wählen; Ebene durch den Ursprung genau bei $d = 0$ | $d < 0$ nicht korrigiert; nicht normiert | M7 |
| Lage zweier Geraden (gleich, parallel, schneidend, windschief), auch mit Parameter im Stütz- oder Richtungsvektor; Parallele zu einer Geraden, die eine andere schneidet | Richtungen parallel? ja: Stützpunkt der einen auf der anderen? nein: Gleichungssystem mit **zwei verschiedenen** Parametern, dritte Gleichung prüfen | gleicher Parameterbuchstabe für beide Geraden (steht so schon in den Aufgaben); dritte Gleichung nicht geprüft | M7 (geführt als Entscheidungsbaum) |
| Lage Gerade–Ebene (liegt drin, parallel, Schnittpunkt), Ebene–Ebene (gleich, parallel, Schnittgerade), Gerade zu drei Ebenen, Gerade parallel zu drei Ebenen | Gerade in die Koordinatenform einsetzen oder gleichsetzen (Gleichungssystem, ein freier Parameter heißt: liegt drin); Normalen vergleichen; Schnittgerade mit Gauß, Richtung zur Kontrolle $\vec n_1 \times \vec n_2$ | Parameternamen doppelt | M7 |
| Abstände: Punkt–Ebene, Punkt–Gerade (mit Lotfußpunkt), parallele Geraden, windschiefe Geraden (auch das gemeinsame Lot mit beiden Fußpunkten), parallele Ebenen; Punkt mit Parameter in vorgegebenem Abstand; Lotgerade, Lotfußpunkt auf einer Ebene | Punkt–Ebene: in die Hesse-Form einsetzen, Betrag, oder über die Lotgerade $\vec q + t\,\vec n$; Punkt–Gerade: $\frac{\lvert\vec v \times (\vec q - \vec p)\rvert}{\lvert\vec v\rvert}$ oder Lotfußpunkt über die Projektion; windschief: Spatprodukt durch $\lvert\vec v_1 \times \vec v_2\rvert$; parallele Objekte: auf Punkt–Gerade bzw. Punkt–Ebene zurückführen | Betrag oder Normieren vergessen; nicht alles auf eine Seite gebracht | M7 |
| Winkel: Gerade–Gerade, Gerade–Ebene, Ebene–Ebene; Innenwinkel und Fläche eines Dreiecks; Mittelpunkt und Schwerpunkt, Lotgerade durch den Schwerpunkt | Kosinus mit Betrag im Zähler (spitzer Winkel); Gerade–Ebene mit **Sinus** (Richtung gegen Normale); Ebene–Ebene über die Normalen | stumpfen Winkel angegeben; cos statt sin bei Gerade–Ebene; Rechner im Grad- statt Bogenmaß | M7 |

## Matrizen, Determinanten, Gleichungssysteme

Grundlage: Skript-Kapitel 6 (und 1.8 für Gauß), Blätter 4 und 12 der älteren Reihe, Blatt 5 der zweiten
Reihe, Test zu Kapitel 6, Übung 6, jede Klausur.

| Art | Schema (kurz) | Typische Fehler | Wohin |
| --- | --- | --- | --- |
| Lineare Gleichungssysteme mit dem Gauß-Algorithmus: eindeutig, keine Lösung, unendlich viele (ein oder zwei Parameter), über- und unterbestimmt, mit Dezimalzahlen, 4×4; Parabel durch drei Punkte | Tabelle, Zeilenstufenform (Pivot wählen, bei 0 Zeilen tauschen, ungünstiger Pivot: Spalten tauschen und die Reihenfolge der Variablen merken; Brüche und Dezimalzahlen wegskalieren oder mit Bruchfaktoren rechnen), Rückwärtseinsetzen; Nullzeile „0 = 0“ streichen, Widerspruch „0 = c“ heißt keine Lösung; freie Variablen sind die Spalten ohne Pivot; Lösung als Stützvektor plus Vielfache von Richtungen (Gerade oder Ebene) | Nullzeile mit Widerspruch verwechselt; Zeile „0 … 0 1 ∣ 0“ als „keine Lösung“ gedeutet (die Variable ist 0); Zeile mit 0 malgenommen; falsche Variable frei gewählt; Spalten getauscht und die Reihenfolge vergessen; Vorzeichen beim Einsetzen; Abschreibfehler zwischen den Tabellen | M7 (Tabellen-Baustein) |
| Mehrere Gleichungssysteme mit derselben Matrix gleichzeitig lösen | mehrere rechte Seiten nebeneinander in die Tabelle | – | M7 |
| Rang und Lösungsraum: Rang einer beliebigen Matrix, homogenes System ($n$ minus Rang freie Parameter, Basis und Dimension des Lösungsraums), inhomogenes System | Rang = Zahl der Nicht-Null-Zeilen der Zeilenstufenform; lösbar genau bei Rang $A$ = Rang $(A \mid \vec b)$; $\mathbb L = \vec x_0 + \mathbb L_{\text{hom}}$; ein homogenes System ist immer lösbar | Fangfrage „wann hat $A\vec x = \vec 0$ keine Lösung?“ (nie) | M7 |
| **Gleichungssystem mit Parameter** (Klausur, fast jedes Jahr) | Determinante der Koeffizientenmatrix als Polynom im Parameter (beim Gauß ist die letzte Stufe die Determinante), Nullstellen sind die Sonderfälle; sonst eindeutig (Lösung mit Brüchen im Parameter); jeden Sonderfall einzeln in die Stufenform einsetzen (keine Lösung oder Gerade); Rang der Koeffizienten- und der erweiterten Matrix. Folgefragen: Lösung mit vorgegebener Komponente, liegt ein Vektor in der Lösungsmenge?, Parameter auch als Quadrat, überbestimmtes System, „hängt nicht von $b$ ab“, weil nur die Koeffizientenmatrix zählt | durch einen Ausdruck mit dem Parameter geteilt, der 0 sein kann (dann ist die Stufenform für die Sonderwerte unbrauchbar); Sonderfall vergessen; allgemeine Formel auf den Sonderfall angewandt; bei vorgegebener Komponente den Fall mit unendlich vielen Lösungen vergessen | M7 (Stufe 5), M13 |
| Cramersche Regel (2×2 bis 4×4, oft nur für eine Unbekannte) | nur bei quadratischer Matrix und $\det A \ne 0$; Spalte $i$ durch $\vec b$ ersetzen, $x_i = \frac{\det A_i}{\det A}$ | Zeile statt Spalte ersetzt | M7 |
| Matrizen rechnen: Summe, Vielfache, Produkt (Falk-Schema), Transponierte, Spur, symmetrische Matrix, Gleichheit zweier Matrizen mit Unbekannten (erst den Typ prüfen), Bedarfsrechnung (Rohstoff, Zwischen- und Endprodukt) als Rechenaufgabe, Vertauschungsmatrix (von links Zeilen, von rechts Spalten tauschen); „Welche Ausdrücke sind definiert?“; Format einer gesuchten Matrix $X$ | Produkt nur bei passenden Formaten; Spalte mal Zeile gibt eine Matrix, Zeile mal Spalte eine Zahl; $(AB)^{\mathsf T} = B^{\mathsf T} A^{\mathsf T}$; $AB \ne BA$; $AB$ kann die Nullmatrix sein, obwohl $A$ und $B$ es nicht sind | Inverse oder Determinante einer nicht quadratischen Matrix gebildet; $(AB)^{\mathsf T} = A^{\mathsf T} B^{\mathsf T}$; aus $AB = 0$ auf $A = 0$ oder $B = 0$ geschlossen; Vorzeichen bei negativem Skalar vergessen; „Matrix minus Zahl“ gebildet; $\det(ABC)$ ist definiert, obwohl $A$ und $B$ nicht quadratisch sind (der Produktsatz gilt dann nicht); $BC$ aus 3×2 mal 2×3 ist quadratisch, aber nie invertierbar; Fangfrage „$0 \cdot A - 0 \cdot C$“ mit verschiedenen Formaten | M7 (ab Stufe 1) |
| Inverse: 2×2 mit Formel, 3×3 mit **Gauß-Jordan** (Klausur, jedes Jahr), auch mit Parameter, auch $(A \pm cE)^{-1}$; Gleichungssystem über die Inverse | $[A \mid E]$, Stufenform, Diagonale auf 1, oberhalb Nullen; Nullzeile links bzw. 0 auf der Diagonale heißt nicht invertierbar; Probe durch Malnehmen; Regeln $(A^{-1})^{-1} = A$, $(AB)^{-1} = B^{-1}A^{-1}$, $(\lambda A)^{-1} = \frac{1}{\lambda}A^{-1}$, $(A^{\mathsf T})^{-1} = (A^{-1})^{\mathsf T}$; eine Rechtsinverse ist auch Linksinverse | Reihenfolge bei $(AB)^{-1}$; $\lvert A\rvert$ als Betrag statt Determinante gelesen; „$\frac{1}{A}$“ geschrieben | M7 (geführt Zeile für Zeile), M13 |
| **Matrizengleichung nach $X$ auflösen** (Klausur, fast jedes Jahr): mit Transponierten, Inversen, Einheitsmatrix | erst allgemein: Transponierte und Inverse mit den Regeln auflösen (auch die ganze Gleichung transponieren, nach $X^{\mathsf T}$ auflösen und am Ende transponieren), $X$ auf eine Seite, **Zahl als Vielfaches von $E$ schreiben** ($X = EX = XE$), $X$ links oder rechts ausklammern, von derselben Seite mit der Inversen malnehmen; dann einsetzen und ausrechnen | „$A - 2$“ ohne $E$; auf der falschen Seite ausgeklammert oder multipliziert; $AX + XB$ ausgeklammert (geht nicht); durch eine Matrix geteilt; $AXA^{-1}$ zu $X$ gekürzt; $A^{-1}A^{\mathsf T} = E$ gesetzt | M7 (Stufe 4–5, passt zur Umstell-Engine), M13 |
| **Determinanten:** 2×2, 3×3 (Sarrus), 4×4, 5×5 und 6×6 (Entwicklung nach Zeile oder Spalte mit vielen Nullen, Streichmatrix, Schachbrett-Vorzeichen), mit Umformungen; mit Parameter (Klausur, jedes Jahr); Gleichung „Determinante = 0“ in $x$ | Umformungen (auch mit Spalten): Vielfaches einer Zeile addieren ändert nichts, Tausch dreht das Vorzeichen, Faktor einer Zeile vorziehen; Dreiecksmatrix: Produkt der Diagonale; ohne Rechnung 0 bei Nullzeile, gleichen oder proportionalen Zeilen bzw. Spalten; Betrag der 2×2-Determinante ist eine Parallelogrammfläche, der 3×3-Determinante ein Spatvolumen; Regeln $\det(\lambda A) = \lambda^n \det A$, $\det(AB) = \det A \cdot \det B$, $\det A^{\mathsf T} = \det A$, $\det A^{-1} = \frac{1}{\det A}$; Folgerungen: invertierbar, Spalten linear abhängig, $A\vec x = \vec 0$ eindeutig lösbar, Basis | Sarrus bei 4×4; Vorzeichen des Schachbretts; $\lambda$ statt $\lambda^n$; Vorzeichenwechsel beim Tausch vergessen; Zeile wie beim Gauß mit einer Zahl malgenommen, ohne den Faktor auszugleichen. Die Sammlung mit 4×4-Determinanten entwickelt immer nach der ersten Spalte und rechnet auch Faktoren 0 voll durch: kein Vorbild | M7, M13 |
| Theorie: Vektorraum (auch Polynome, Matrizen, Funktionen), Untervektorraum (drei Bedingungen; Gerade oder Ebene nur durch den Ursprung), gleichwertige Aussagen für reguläre Matrizen, drei Sichten auf ein Gleichungssystem; Anwendung: Stabkräfte eines Dreibocks | – | – | Lernkarten, M12; Stabkräfte M11 |

## Was die Durchsicht sonst ergeben hat

- **Dritte Wurzel aus negativen Zahlen:** Das Skript erlaubt ungerade Wurzeln aus negativen Zahlen. Kapitel 1
  nennt das eine Ausnahme und lässt Bruchexponenten nur für eine Basis > 0 zu; Kapitel 5 setzt die $n$-te
  Wurzel dagegen mit der Potenz mit Stammbruch gleich, für ungerades $n$ auf ganz $\mathbb R$. Die App folgt seit
  M6 Schritt 4c (12.11.2026) Kapitel 1: $\sqrt[3]{-8} = -2$, $x^{1/3}$ nur für $x \ge 0$ (docs/ENTSCHEIDUNGEN.md).
  In der Klausur kommt der Fall kaum vor.
- **Fehler in den Unterlagen** (nicht übernehmen; sie taugen als falsche Optionen):
  - Druckfehler im Skript:
    - Kapitel 5: Additionstheoreme der Hyperbelfunktionen, Variable unter dem Limes bei $e$, Intervall und
      Bereiche bei den Areafunktionen
    - Kapitel 4: Symmetrie
    - Kapitel 8: eine falsche Grenzstelle
  - Getippte Lösungen des laufenden Semesters:
    - Übung 2: die Kosinusform einer Schwingung
    - Übung 3: ein Druckfehler im Newton-Schema
    - Übung 4: der Wert eines besonderen Winkels im Zwischenschritt
    - Übung 5: eine Aufgabe ist anders gelöst als gestellt, dazu zwei Vorzeichenfehler
  - Handschriftliche Lösungen:
    - Ableitungsblatt: 7 von 37 Ergebnissen falsch
    - Lösungen 1, 7, 8 und 9 der älteren Reihe, unter anderem zu früh gerundet
  - Die Mitschrift selbst:
    - Vorzeichen im Additionstheorem
    - Quotientenregel mit $v'$
    - „keine Formel ab Grad 3“
    - Wurzel durch ihren Leitterm ersetzt
    - „0/0“ bei der Form $\frac{\infty}{\infty}$
  - Sammlungen: je ein bis zwei falsche Ergebnisse bei Umkehrfunktionen, Winkelgleichungen und Potenzen
  - Klausuren:
    - einzelne Punkte- und Nummernfehler
    - falsche Parameterbuchstaben
    - falsch gedruckte Kontrollterme (SS 2019)
    - ein ln einer negativen Zahl als konstanter Summand (WS 2025/26)

  Das bestätigt die Regel, dass alle Lösungen aus der Engine kommen.
- **Exakte Werte:** Manche Übungsaufgaben gehen nur mit gerundeten Zwischenwerten glatt auf (Übung 1, Winkel in
  Übung 5, Kapitel 3 und 5). In der App werden Zahlen so gewählt, dass sie exakt aufgehen, wie meist in der
  Klausur.
- **Kurvendiskussion** hat im Skript kein eigenes Kapitel (siehe „Aufbau des Skripts“), ist aber die größte
  Klausuraufgabe. In der App bekommt sie darum eine eigene Tätigkeit.
- **Fremde Bilder:** Das Skript enthält einzelne Bilder und Tabellen aus anderen Quellen (Webseiten, Lehrbuch).
  Sie werden nicht nachgebaut, nur selbst gestaltet.

## Stand der Umsetzung

- M6 Schritt 4 (12.11.2026): Gleichungen umstellen mit Buchstaben, je Baustein ab Stufe 1.
  Darunter sind schon die Arten aus den Unterlagen, die mit Buchstaben gehen:
  - Wurzel in Wurzel, zwei Wurzeln
  - zwei Logarithmen derselben Basis
  - $x$ und $\sqrt{x}$ (mit „Quadratische Gleichungen")
  - Formeln wie die Schwingungsdauer (Engine kann sie schon, Aufgaben dazu kommen in 4b)
- M6 Schritt 4b-1 (12.11.2026): Formeln aus Technik und Physik nach verschiedenen Größen
  umstellen. Die eigene Sammlung steht in `src/engine/tasks/formulas.ts`, darunter die
  Schwingungsdauer eines Pendels und der Plattenkondensator. Zeichen wie $U_0$ und
  $\varepsilon_r$ gehen auch beim Eintippen.
- M6 Schritt 4b-2 (12.11.2026): Logarithmen auf beiden Seiten mit Zahl und Faktor, verschiedene Basen über den
  Basiswechsel (Basen wie 2 und 4 auf die kleinere, sonst auf $\ln$), danach linear oder quadratisch; mit Buchstaben
  (Gleichungen mit Zahlen kommen in 4b-3).
- M6 Schritt 4b-3 (12.11.2026): Gleichungen mit Zahlen mit Probe in der Ausgangsgleichung: Wurzel gleich Zahl (auch gleich
  einer negativen Zahl: keine Lösung), Wurzel gleich Term mit $x$ und zwei Wurzeln (Scheinlösung), $x$ und $\sqrt{x}$,
  Brüche mit verbotenem Wert und Hauptnenner, Logarithmen mit Lösung außerhalb des Definitionsbereichs, $e^{2x}$ und
  $e^{x}$ ($u \le 0$ verwerfen). Lösung eine ganze Zahl, ein einfacher Bruch oder $\ln$ einer Zahl. Noch offen: zwei
  Lösungen als Lösungsmenge und Wurzel aus einem Betrag (mit 5d).
- Alles Übrige ist in docs/PLAN-M6.md (4b-3, 5d, 6, 7) und docs/ROADMAP.md (M7, M9)
  eingeplant. Neu nach der Sichtung (12.11.2026):
  - Exponentialgleichungen und Umkehrfunktionen für 4b
  - „Funktion untersuchen“ (gebrochen-rational und Kurvendiskussion) als eigene Tätigkeit in M9
  - Geraden und Ebenen, Gleichungssysteme, Matrizengleichungen und Determinanten mit Parameter
    in M7
  - später eine Probeklausur Mathe aus den 13 Klausur-Bausteinen (Plan: docs/PLAN-M13.md)

## Prüfung vom 15.11.2026

**Vorgehen:**
- Alle 82 Dateien (961 Seiten) einzeln geöffnet und Seite für Seite gelesen, verteilt auf elf Helfer:
  - Text maschinell ausgelesen
  - Handschrift, Scans, Graphen und zerstückelte Formeln als Bild angesehen
  - viele Ergebnisse nachgerechnet
- Die Klausur-Tabelle aus den Einzelpunkten aller 16 Klausuren neu zusammengezählt.
- Deckblätter (Punkte, Hilfsmittel, Taschenrechner) zusätzlich selbst gegengelesen.
- Die vorige Fassung zählte nur neun Klausuren. Dabei waren falsch:
  - „kein Taschenrechner“
  - „elf Bausteine jedes Jahr“
  - mehrere Punktespannen
  - die Quellenangaben und die vermutete Reihenfolge der Vorlesung

**Gesuchte Sonderthemen:**
- **Parameterkurven** (Kurven $x(t)$, $y(t)$): kommen nirgends vor. Es gibt nur Geraden und Ebenen in
  Parameterform und Zeitfunktionen einer einzelnen Größe.
- **Polarkoordinaten:** nur eine Bemerkung in Skript-Kapitel 3 (ebener Vektor aus Betrag und Winkel, mit
  handschriftlicher Umrechnung, ohne Aufgabe). In der Sache gibt es Kräfte aus Betrag und Winkel in Blättern und
  Übungsklausuren.
- **Drehmatrizen:** kommen nicht vor. Es gibt nur die Drehung eines ebenen Vektors um 90° (als Weg zum
  senkrechten Vektor), die Vertauschungsmatrix in der Mitschrift und das Drehmoment.
- **Krümmungsmaß, Krümmungsradius, Krümmungskreis:** kommen nicht vor. „Krümmung“ heißt überall nur Links- oder
  Rechtskrümmung über das Vorzeichen von $f''$.
- **Newton-Verfahren:** nur ein Stichwort in einer handschriftlichen Notiz zu Kapitel 5 (Wendestellen von
  $(\arctan x)^2$ nur näherungsweise lösbar), ohne Erklärung. Sonst „Newton“ nur als Interpolation nach Newton,
  Abkühlungsgesetz und Bewegungsgesetz.
- **Kapitel 2** fehlt (siehe unten). Was die Vorlesung dazu bisher gebracht hat, steht nur in der Mitschrift:
  Ableitungen, logarithmisch Ableiten, Linearisieren.

**Je Unterlage** („erfasst“: war schon richtig drin; „ergänzt“: in dieser Prüfung ergänzt oder berichtigt):

| Unterlage | Seiten | Ergebnis |
| --- | --- | --- |
| Skript Kapitel 1 (gedruckt) | 37 | ergänzt: Logik, Zahlenmengen, Betrag, Schreibweisen, Trigonometrie, Fehler „Zeile mit 0 malgenommen“ |
| Skript Kapitel 1 mit Notizen | 43 | ergänzt: Notizblätter (Oder, Widerspruchsbeweis, Vieta, Sinus- und Kosinussatz), Fallen aus Randnotizen |
| Skript Kapitel 2 | – | **fehlt** |
| Skript Kapitel 3 | 29 | ergänzt: Polarkoordinaten, Drehung um 90°, Vorzeichen des Skalarprodukts, Projektion, Pyramide und Tetraeder, Wissensfragen, Schreibweisen |
| Skript Kapitel 4 | 45 | ergänzt: Monotonie, Prüfregeln der Kurvendiskussion, Umkehrbarkeit, implizite Darstellung, Stetigkeit, Anwendungen (eine Seite doppelt im PDF) |
| Skript Kapitel 5 | 64 | ergänzt: Annäherung an Asymptoten, Vorzeichenschema, gebrochen-lineare Funktionen, Modelle, Umrechnung bei Schwingungen, alle Lösungen von Winkelgleichungen, Extremwertaufgabe, Druckfehler |
| Skript Kapitel 6 | 45 | ergänzt: Rang und Lösungsraum, mehrere rechte Seiten, Gleichheit von Matrizen, Bedarfsrechnung, Fallen bei Matrizengleichungen und Determinanten (letzte Seite leer) |
| Skript Kapitel 7 | 19 | ergänzt: Hesse genauer, gemeinsames Lot, Lotfußpunkt auf einer Ebene, Schreibweisen |
| Skript Kapitel 8 | 8 | ergänzt: nur 8.1, Grenzwerte über Folgen, stetige Fortsetzung, Fallen bei unbestimmten Formen |
| Vorlesungsmitschrift WS 26/27 | 53 | ergänzt: Ablauf mit Daten, Kapitel 2 aus der Mitschrift, Kandidatenweg bei Beträgen, Produktregel mit mehreren Faktoren, Projektion auf einen Spann, Spur, Vertauschungsmatrix, Fehler der Mitschrift (letzte Seite leer) |
| Übung 1 mit Lösung | 1 + 3 | erfasst; ergänzt: gerundete Konstanten, gleiches Argument in zwei Basen |
| Übung 2 mit Lösung | 1 + 2 | erfasst; ergänzt: Treppenfunktion, Sinus- und Kosinusform, Fehler der Lösung |
| Übung 3 mit Lösung | 1 + 2 | erfasst; ergänzt: Deutung der Beschleunigung, Lagrange |
| Übung 4 mit Lösung | 1 + 1 | erfasst; ergänzt: Folgengrenzwerte im Einzelnen |
| Übung 5 mit Lösung | 1 + 2 | berichtigt: gegensinnig parallel statt senkrecht, Fehler der Lösung |
| Übung 6 | 1 | erfasst; Lösung **fehlt** |
| Ältere Reihe, Blatt 1 mit Lösung | 2 + 3 | erfasst; ergänzt: De Morgan, Mengensprache |
| Blatt 2 mit Lösung | 1 + 3 | erfasst; ergänzt: irrationale Hochzahlen |
| Blatt 3 mit Lösung | 2 + 4 | erfasst; ergänzt: Logarithmus eines Quadrats, Dezibel, Zuverlässigkeit |
| Blatt 4 mit handschriftlicher Lösung | 1 + 7 | erfasst; ergänzt: Schreibweise der Gauß-Tabelle |
| Blätter 5 und 6 | – | **fehlen** |
| Blatt 7 mit handschriftlicher Lösung | 2 + 10 | erfasst; ergänzt: Fehler der Lösung |
| Blatt 8 mit Lösung (eine Datei) | 9 | ergänzt: Ausgleichsgerade, Parameter für Stetigkeit, Summe zweier Beträge |
| Blatt 9 mit Lösung (eine Datei) | 14 | ergänzt: Proportionalitäten, Plot-Aufgaben, Doppler- und Raketenformel, Fehler der Lösung |
| Blatt 10 | 2 | erfasst; ergänzt: Kurvendiskussion mit Parameter, Basis 2 und e, log-Darstellung; Lösung **fehlt** |
| Blatt 11 | 1 | ergänzt: Tageslänge, Wellenhöhe, cot, arctan-Additionstheorem, Kettenlinie; Lösung **fehlt** |
| Blatt 12 | 4 | ergänzt: 6×6-Determinante, Cramer bis 4×4, Format von $X$; Lösung **fehlt** |
| Blatt 13 | 2 | erfasst; ergänzt: parallele Ebenen, Gerade parallel zu drei Ebenen; Lösung **fehlt** |
| Blatt 14 | 1 | erfasst; ergänzt: Kurvendiskussion mit arctan, $e^{-1/(x + c)}$, Wurzel; Lösung **fehlt** |
| Zweite Reihe, Blatt 3 (Vektoren) | 4 | ergänzt: Lorentzkraft, Kompassrichtungen, Beweise; Lösung **fehlt** |
| Zweite Reihe, Blatt 4 (Geraden und Ebenen) | 2 | ergänzt: Geraden in der Ebene, Ebene aus Gerade und Punkt; Lösung **fehlt** |
| Zweite Reihe, Blatt 5 (Matrizen) | 3 | ergänzt: Inverse mit Parameter, Matrizengleichungen, Cramer; Lösung **fehlt** |
| Zweite Reihe, Blatt 6 (Ableitungen) | 2 | ergänzt: Weg, Geschwindigkeit, Beschleunigung, $\ln\cosh$; Lösung **fehlt** |
| Zweite Reihe, Blatt 8 (e und ln) | 2 | ergänzt: Richterskala, barometrische Formel; Lösung **fehlt** |
| Zweite Reihe, Blätter 1, 2 und 7 | – | **fehlen** |
| Test zum 1. Übungsblatt (Kapitel 1) | 3 | erfasst |
| Test zu Kapitel 2 (Ableitungen) | 3 | erfasst |
| Test zu Kapitel 3 (Vektoren) | 3 | erfasst; ergänzt: Kringel als Zeichen des Skalarprodukts |
| Test zu Kapitel 4 | 5 | ergänzt: Sattelpunkt, Extrema einer Betragsfunktion an Knickstellen |
| Test zu Kapitel 5 | 7 | ergänzt: verkleidete dritte Potenz im Zähler, Schnitt mit $y = x$ |
| Test zu Kapitel 6 | 7 | ergänzt: $BC$ quadratisch, aber nie invertierbar |
| Test zu Kapitel 7/8 | 4 | erfasst |
| Klausur SS 2015 | 20 | gezählt; ergänzt: Taschenrechner verboten, Umkehrfunktion mit Parameter |
| Klausur WS 2015/16 (Scan) | 18 | gezählt; Aufgabe 7 im Scan **fehlt** (aus der gleichen Probe WS 2016/17 ergänzt) |
| Klausur WS 2016/17 | 20 | gezählt |
| Klausur WS 2017/18 (Scan) | 14 | gezählt; Aufgaben 8 bis 10 **fehlen** im Scan (Seiten 12 bis 17) |
| Klausur WS 2018/19 | 20 | gezählt; Deckblatt nennt nur 10 der 12 Aufgaben |
| Klausur SS 2019 | 20 | gezählt; ergänzt: $r \cdot 2^{ax} + b$ |
| Klausur WS 2019/20 | 20 | gezählt; Teilpunkte ergeben 99 |
| Klausur SS 2020 | 20 | gezählt; ergänzt: Taschenrechner erlaubt, Bonuspunkte |
| Klausur WS 2020/21 | 20 | gezählt |
| Klausur WS 2021/22 | 20 | gezählt |
| Klausur WS 2022/23 | 20 | gezählt |
| Klausur SS 2023 | 20 | gezählt |
| Klausur WS 2023/24 (Scan) | 20 | gezählt; Taschenrechner verboten |
| Klausur SS 2024 | 20 | gezählt; Taschenrechner nicht genannt |
| Klausur WS 2024/25 | 20 | gezählt |
| Klausur WS 2025/26 | 20 | gezählt |
| Übungsklausur SS 2012 | 7 | ergänzt: älteres Format, Vereinfachen Pflicht |
| Übungsklausur SS 2012 (Datei als Probe benannt) | 7 | ergänzt: zweimal stetig differenzierbar, Sattelpunkt |
| Probeklausur WS 2012/13 | 7 | ergänzt: Lotgerade durch den Schwerpunkt, $\det(ABC)$ |
| Übungsklausur WS 2012/13 | 7 | ergänzt (übernimmt viel aus SS 2012) |
| Übungsklausur 2 WS 2012/13 | 7 | ergänzt (übernimmt viel aus SS 2012) |
| Übungsklausur WS 2014/15 | 16 | ergänzt: Format von $X$, Fläche mit Parameter minimieren |
| Probeklausur WS 2014/15 | 20 | ergänzt: $e^{k\arctan x}$, Fangfrage zum homogenen System |
| Probeklausur SS 2015 (Kopf nur „Klausur“) | 20 | ergänzt: $x(\arctan x - \ldots)$ als $0 \cdot \infty$, Schnittgerade zweier Ebenen |
| Probeklausur WS 2016/17 | 20 | gleich der Klausur WS 2015/16 |
| Probeklausur WS 2018/19 | 20 | fast gleich der Klausur WS 2017/18; Aussage zu Taylor bestätigt |
| Ableitungen (Bildschirmfotos einer Lernseite) | 4 | ergänzt: Fehler $\ln^2 x = \ln(\ln x)$ auf der Seite |
| Älteres Übungsblatt zu Ableitungen mit handschriftlicher Lösung | 4 + 4 | ergänzt: Fehler der Lösung (7 von 37) |
| Umkehrfunktionen | 6 | erfasst; ein Ergebnis falsch |
| 4×4-Determinanten | 21 | erfasst; Lösungsweg kein Vorbild |
| Winkelgleichungen (Schulniveau) | 5 | ergänzt: Grundmenge, Grad, Identitäten, Quadrieren; zwei Fehler |
| Potenzen (Schulniveau) | 2 | ergänzt: $-a^n$ gegen $(-a)^n$; zwei Fehler |

**Fehlende Unterlagen:**
- Skript Kapitel 2 (laut Mitschrift „Differenzieren und Integrieren“)
- ältere Reihe: Blätter 5 und 6 ganz, Lösungen zu 10 bis 14
- zweite Reihe: Blätter 1, 2 und 7, alle Lösungen
- Lösung zu Übung 6 des laufenden Semesters
- Lösungen zu den Tests und zu allen Klausuren
- im Scan der Klausur WS 2017/18 die Seiten 12 bis 17

  Im Scan WS 2015/16 fehlen zwar die Seiten 12 und 13, die Aufgabe steht aber in der gleichen Probeklausur.

**Fragen an den Nutzer und Antworten (15.11.2026):**
1. **Taschenrechner:** Die neueren Klausuren erlauben ihn meist, die App rechnet ohne. Der Nutzer weiß nicht, ob er
   in seiner Klausur erlaubt ist. Entschieden: Die App bleibt ohne Taschenrechner, mit exakten Ergebnissen; wer das
   kann, ist für beide Fälle vorbereitet. Der Klausur-Überblick sagt das so.
2. **Wer stellt die Klausur?** Die Übungen und die Reihenfolge der Vorlesung sehen in diesem Semester anders aus als
   die älteren Unterlagen. Der Nutzer weiß es nicht. Entschieden: Die App richtet sich weiter nach den Altklausuren
   und nimmt die Arten aus den Übungen und der Mitschrift des laufenden Semesters dazu.
3. **Bonuspunkte:** Der Nutzer weiß nicht, ob es dieses Semester welche gibt. Laut Modulhandbuch hat Mathematik 1
   einen Leistungsnachweis als Vorleistung (docs/STUDIENPLAN.md).
4. **Klausur-Überblick in der App:** zeigt seit 15.11.2026 die neue Zählung (16 Klausuren, neue Punktespannen,
   Häufigkeit je Baustein, `src/ui/catalog.ts`).
5. **Kapitel 2 und die fehlenden Blätter:** noch offen; der Nutzer lädt sie hoch, falls er sie hat.
