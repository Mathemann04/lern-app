# Plan für Meilenstein 13: Klausurmodus Mathematik 1

Status: **freigegeben** (Nutzer, 14.11.2026: Entwurf „passt“, Punkte „wie in Chemie“, Teil-Probeklausuren „ok“,
bestanden ab 40 Punkten). Schritt 1a bis 2, 3a bis 3c, 4a-1 bis 4a-3, 4b-1, 4b-2, 5a-1 bis 5a-4, 5b-1 bis 5b-3, 5c-1 bis 5c-3c,
6a-1 bis 6a-3, 6b-1 bis 6b-3 fertig (15. bis 20.11.2026), als Nächstes Schritt 7 (Tangenten).

Entwurf zum Ansehen und Anfassen (privat, nur für den Nutzer):
https://claude.ai/artifact/8tnuyMe7BEYgd4oVXjKwFU. Er zeigt die Klausur-Karte,
den Klausur-Überblick, eine Klausuraufgabe auf dem Aufgabenblatt, „Rechenweg vergleichen“ mit Punkten, die Auswertung
einer Probeklausur und vier Bilder der neuen Bausteine. Bildschirm 4 („Rechenweg vergleichen“ mit Haken) gilt nicht mehr:
Der Nutzer hat sich für Punkte wie in Chemie entschieden (siehe „Grundprinzip“). Die Seite ist nicht im Repo, weil sie nur ein Muster ist; die
App baut alles neu aus der Engine.

## Warum

- Wunsch des Nutzers (14.11.2026): „Der wichtigste Punkt ist ein adäquater Klausurmodus für Mathematik.“
- Die echte Klausur ist seit Jahren gleich gebaut (docs/AUFGABENARTEN.md, „Die Klausur: Aufbau und Gewicht“): 90 Minuten,
  100 Punkte, ein Ergebnis ohne Rechenweg gibt keine Punkte, Kontrollwerte stehen oft dabei. Sie besteht aus 13 Bausteinen
  (Zählung an allen 16 Altklausuren seit 15.11.2026: sechs in jeder, die meisten übrigen fast in jeder, die Umkehrfunktion
  seit 2023 nicht mehr). Der Taschenrechner war mal verboten, seit 2020 meist erlaubt; die App übt trotzdem ohne, mit
  exakten Ergebnissen (Entscheidung 15.11.2026).
- Die Hälfte (lineare Algebra) ist mit M7 fertig, die andere Hälfte (Analysis) fehlt fast ganz. Die App übt heute
  einzelne Schritte, aber nie eine ganze Klausuraufgabe so, wie sie auf dem Blatt steht.

## Grundprinzip

Wie bei Chemie (Antwort des Nutzers, 14.11.2026), mit dem Aussehen eines Klausurblatts:

1. **Aufgabe wie in der Klausur.** Die Klausuraufgabe steht wie auf dem Aufgabenblatt da: Ausgangslage, Teilaufgaben
   a, b, c mit Punkten, Kontrollwerte, ohne Taschenrechner. Rechnen auf Papier nebenher ist ausdrücklich gewollt.
2. **Der Rechenweg wird abgefragt.** Jeder Teil besteht aus den Schritten seines Rechenwegs als Fragen (z. B. bei der
   Inversen: Tabelle $(A \mid E)$, erste Spalte, zweite Spalte, dritte Spalte, Inverse ablesen). Du wählst je Frage eine
   Antwort aus (falsche Antworten aus typischen Fehlern, möglichst vier) oder tippst sie ein (Art „Eintippen“, Mathe-Tastatur
   wie im freien Modus, die Engine prüft mathematisch, nicht nur Zeichen für Zeichen).
3. **Erst auf Papier, dann aufdecken.** Schritte, die man in der Klausur selbst hinschreibt (Ansatz, Tabelle, Ableitung,
   Vorzeichenschema), zeigen ihre Antworten erst nach „Auf Papier gelöst, Antworten zeigen“ (wie `paperFirst` bei Chemie).
4. **Bis zur Abgabe keine Rückmeldung.** Danach: Punkte je Teil, deine Antwort neben der richtigen, Lösungsweg aus der
   Engine, „Warum ist das falsch?“ und Lernkarte zu jedem Fehler.
5. **Bewertung wie bei Chemie** (`grade.ts`): Unabhängige Fragen eines Teils zählen einzeln; ein Ergebnis, das wirklich
   aus den Schritten davor folgt (z. B. die Inverse aus den Spalten), gibt richtig die vollen Punkte des Teils.
   **Folgefehler zählen nicht doppelt**, auch über Teile hinweg: Wer in a) eine falsche Determinante hat und damit in b)
   richtig weiterrechnet, bekommt die Punkte für b). In der Auswertung steht „Punkte nach dem Schema der App, Teilpunkte
   geschätzt“. Erkannte Fehler zählen in die Fehlerstatistik, falsch gelöste Teile kommen in die Wiederholung (mit
   neuen Zahlen).

**Nichts wird aus den Themen genommen** (Wunsch des Nutzers): Alle Tätigkeiten, Bausteine und Stufen bleiben, auch Stoff,
der nie in der Klausur kommt. Was Klausurstoff ist, zeigt nur der Klausurmodus.

## Die Klausur-Karte

Auf der Seite von Mathematik MB1 ganz oben (wie bei Chemie 1, Wunsch des Nutzers vom 13.11.2026: die Klausur-Karte
gehört ins Fach, nicht auf die Startseite), im Blaugrün der App:

| Kachel | Inhalt |
| --- | --- |
| Wiederholen | fällige Klausurteile und Aufgaben über alle Mathe-Tätigkeiten; sonst dezent „nichts fällig“ |
| Probeklausur | „90 Minuten, 100 Punkte“, läuft eine: „Nr. 12 läuft: weiterschreiben“, sonst das letzte Ergebnis |
| Klausur-Überblick | „Wie sicher je Baustein“ |

## Klausur-Überblick

Je Baustein eine Zeile, geordnet wie in der Klausur (erst Analysis, dann lineare Algebra):

| Baustein | in der Klausur | Punkte | Üben in der App |
| --- | --- | --- | --- |
| Gebrochen-rationale Funktion untersuchen | 9 von 9 | 9–12 | Tätigkeit „Funktion untersuchen“ (neu) |
| Funktion aus einem Graphen ablesen | 7 von 9 | 4–5 | Tätigkeit „Funktionen“ (neu) |
| Umkehrfunktion mit Definitions- und Wertebereich | 5 von 9 | 3–5 | Tätigkeit „Funktionen“ (neu) |
| Drei verschachtelte Ableitungen | 9 von 9 | 9–10 | „Ableiten“ (nachgeschärft) |
| Tangenten | 9 von 9 | 4–8 | Tätigkeit „Funktion untersuchen“ (neu) |
| Kurvendiskussion mit e oder ln | 9 von 9 | 11–15 | Tätigkeit „Funktion untersuchen“ (neu) |
| Grenzwert mit L'Hospital | 9 von 9 | 4 | Tätigkeit „Grenzwerte“ (neu) |
| Inverse einer 3×3-Matrix | 9 von 9 | 6–7 | „Matrizen und Gleichungssysteme“, Inverse Matrix |
| Vektoren mit Parameter | 9 von 9 | 9–12 | „Vektoren“ |
| Lineares Gleichungssystem mit Parameter | 9 von 9 | 7–11 | „Matrizen und Gleichungssysteme“ |
| Geraden und Ebenen | 9 von 9 | 5–12 | „Geraden und Ebenen“ |
| Matrizen („Welche Ausdrücke sind definiert?“, Matrizengleichung) | 9 von 9 | 8–12 | „Matrizen und Gleichungssysteme“ |
| Determinante mit Parameter | 9 von 9 | 6–7 | „Matrizen und Gleichungssysteme“, Determinanten |

Jede Zeile zeigt außerdem, **wie sicher** du bist (aus den letzten drei Versuchen, wie bei Chemie: noch nicht geübt,
unsicher, fast sicher, sicher) und hat zwei Knöpfe: „Klausuraufgabe üben“ und „Bausteine üben“ (springt zur Tätigkeit
mit den passenden Bausteinen angekreuzt, Stufe 4). Bausteine, die in der App noch fehlen, stehen grau mit „kommt noch“
da. Oben eine Zeile mit der letzten und der besten Probeklausur.

## Eine Klausuraufgabe üben

Ablauf:

1. **Aufgabenblatt:** Titel mit Punkten („Aufgabe 13 · Determinante mit Parameter · 7 Punkte“), Ausgangslage mit Formeln,
   Teilaufgaben a, b, c … mit Punkten, wo die Klausur es tut ein Kontrollwert („Zur Kontrolle: $\det A = -6(a^2 - 4)$“).
   Hinweis „Ohne Taschenrechner.“ Oben die Art „Auswählen“ oder „Eintippen“. Jede Aufgabe hat eine Nummer zum Wiederholen.
2. **Teile bearbeiten:** Je Teil die Fragen des Rechenwegs untereinander, frei springen zwischen den Teilen; Fragen,
   die frühere Antworten brauchen, rechnen mit deinen Antworten weiter (Folgefehler).
3. **Abgeben:** Auswertung wie oben (Grundprinzip 4 und 5), „Das solltest du üben“ (Bausteine mit verlorenen Punkten),
   „Neue Aufgabe dieser Art“.

**Bewertungsschema:** Punkte je Teil wie in den Altklausuren, je Frage geschätzt (wie bei Chemie).

**Kontrollwerte:** wie in der Klausur bei $f'$, $f''$, der Determinante mit Parameter und ähnlichen Zwischenergebnissen.
Steht ein Kontrollwert da, rechnet der nächste Teil mit ihm weiter; „zeigen Sie“-Teile (z. B. „Zeigen Sie, dass
$f'(x) = \ldots$“) gibt es wie in der Klausur.

**Abwechslung:** Klausuraufgaben setzen sich aus den Baukästen der Tätigkeiten zusammen. Welche Teile eine Aufgabe hat,
wechselt wie in den Altklausuren (z. B. bei „Vektoren mit Parameter“ aus Winkel, Vektor gegebener Länge senkrecht zu
zwei Vektoren, Dreiecksfläche, spitz oder stumpf je nach Parameter, komplanar, Volumen mit zwei Lösungen, Projektion).
Die App merkt sich die letzten Formen; ein Test misst die Abwechslung je Baustein (Kennzahlen aus docs/PLAN-M2b.md).

## Probeklausur

- **Deckblatt** wie in der echten Klausur: 90 Minuten, 100 Punkte, Hilfsmittel Formelsammlung und fünf eigene Blätter,
  kein Taschenrechner. Uhr läuft rückwärts, „Ohne Zeitdruck“ wählbar, Stand bleibt beim Neuladen erhalten, das Hauptmenü
  ist ausgeblendet (alles wie bei Chemie).
- **Aufbau:** die elf Bausteine, die jedes Jahr kommen, dazu „Graph ablesen“ (in etwa 7 von 9 Probeklausuren) und
  „Umkehrfunktion“ (in etwa 5 von 9). Die Punkte je Aufgabe liegen in den Spannen der Altklausuren und ergeben zusammen
  genau 100. Kleine Bausteine dürfen wie in der Klausur zusammen in einer Aufgabe stehen (z. B. Inverse als Teil der
  Matrizen-Aufgabe), so sind es 10 bis 12 Aufgaben. Was in den letzten drei Probeklausuren vorkam, wird gemieden.
- **Teil-Probeklausuren** (Nutzer: „ok“): „Nur lineare Algebra“ und „Nur Analysis“, je 45 Minuten und etwa 50 Punkte.
  „Nur lineare Algebra“ geht sofort nach Schritt 2 (die Bausteine sind alle da), die ganze Klausur ab Schritt 9.
- **Während der Klausur:** alle Aufgaben mit ihren Fragen, frei springen, Formelsammlung aus den Lernkarten. Keine
  Rückmeldung, keine Hilfe. Eine eingetippte Zahl „knapp daneben“ gibt es in Mathe nicht: Alles ist exakt.
- **Auswertung:** Punkte je Aufgabe und Baustein, Balken je Baustein, „bestanden ab 40 von 100 Punkten“ (Schätzung des
  Nutzers, wie bei Chemie) und „für eine 1,0 etwa 90 Punkte“ (aus den Altklausuren); bei den Teil-Probeklausuren der
  Anteil an den 50 Punkten. Eine Note zeigt die App erst, wenn der ganze Notenschlüssel bekannt ist. „Das solltest du üben“ mit den drei Bausteinen mit
  den meisten verlorenen Punkten (Knöpfe „Klausuraufgabe üben“ und „Bausteine üben“). Teile mit verlorenen Punkten kommen
  in die Wiederholung. Ergebnisse bleiben gespeichert (Verlauf).

## Neue Tätigkeiten und Bausteine

Wie in M6 und M7: jede Tätigkeit als Kachel mit Farbe und Bild, Bausteine zum Ankreuzen, fünf Stufen (Stufe = nur
Verschachtelung, nie neuer Stoff), geführt und frei, Lernkarten, Fehlerregeln mit Texten, Bilder von Anfang an.
Farben (Vorschlag wie im Entwurf): „Grenzwerte“ himmelblau, „Funktionen“ pink, „Funktion untersuchen“ fuchsia.

### Tätigkeit „Grenzwerte“ (neu, Gebiet Differentialrechnung)

| Baustein | Inhalt |
| --- | --- |
| Einsetzen und Kürzen | erst einsetzen, Art bestimmen ($\frac{0}{0}$, $\frac{c}{0}$, Zahl); kürzen, mit dem Gegenstück erweitern |
| L'Hospital | nur bei $\frac{0}{0}$ oder $\frac{\infty}{\infty}$, Zähler und Nenner getrennt ableiten, mehrfach, Stelle auch ungleich 0 (z. B. $\tan(\pi x)$ bei $x \to 1$) |
| Produkte und Differenzen | $0 \cdot \infty$ als Bruch (geschickt wählen), $\infty - \infty$ auf einen Nenner |
| Einseitig | $\frac{c}{0}$ mit Vorzeichen von links und rechts, Grenzwert existiert nicht |

Stufen: 1 einsetzen oder einmal L'Hospital; 2 mit Kettenregel, $\frac{\infty}{\infty}$, Stelle ungleich 0; 3 zweimal,
einseitig, $0 \cdot \infty$; 4 wie in der Klausur; 5 alles ineinander, Parameter so wählen, dass der Grenzwert existiert,
$1^\infty$ über $e^{\ldots}$. Grenzwerte für $n \to \infty$ bleiben in M9.

**Bild „Hineinzoomen“:** Zähler und Nenner als zwei Graphen. Beim Abspielen zoomt das Bild auf die Stelle $x_0$, beide
Kurven werden fast zu Geraden, ihre Steigungen erscheinen; der Grenzwert ist das Verhältnis der Steigungen. „Typischen
Fehler zeigen“: L'Hospital ohne $\frac{0}{0}$ (die Kurven treffen sich nicht in einem Punkt der Achse, rot).

### „Ableiten“ nachgeschärft (M6 Schritt 7 wird vorgezogen)

M6 Schritt 7 („Ableiten“ mit Bausteinen) kommt in M13, weil „Ableiten“ ohnehin umgebaut wird; so wird es nur einmal
angefasst. Bausteine wie in docs/PLAN-M6.md (Funktionen: Potenzen und Wurzeln, e-Funktion, Logarithmus, Winkelfunktionen,
Umkehrfunktionen, Hyperbelfunktionen; Regeln: Produkt, Quotient, Kette, logarithmisch, implizit, zweite Ableitung).
Neu und nachgeschärft:
- **Fallen wie in der Klausur** in allen Stufen ab 3: Konstanten wie $\ln 3$, $\pi^2$, $e^{\pi}$, $\arctan\sqrt{\pi}$
  (Ableitung 0, Faktor bleibt), $x^{e}$, $\sin(x^2)$ neben $\sin^2 x$, $\tan' = 1 + \tan^2$, vorher umformen (Wurzeln als
  Potenzen, ln zerlegen, $\ln(e^{\ldots})$ vereinfachen).
- **Bessere falsche Antworten:** aus der Durchsicht vom 14.11.2026 waren sie zu leicht (z. B. Summen- und Quotientenregel
  bei $(\ln x)^2$). Jede falsche Antwort kommt aus einem typischen Fehler, der an genau dieser Stelle passieren kann.
- **Klausurformat:** „Bestimmen Sie die Ableitungen. Vereinfachen ist nicht verlangt.“ mit drei Funktionen (a, b, c).
- **Bild „Tangente und Steigung“:** Graph von $f$ mit einer Tangente, die entlang läuft; darunter wächst der Graph von
  $f'$ mit (Steigung der Tangente = Wert von $f'$). Nach der Antwort: Graph deiner Ableitung daneben, bei einem Fehler
  rot, wo sie nicht passt.

### Tätigkeit „Funktionen“ (neu, Gebiet Funktionen)

| Baustein | Inhalt |
| --- | --- |
| Definitionsbereich und Wertemenge | Bedingungen aufschreiben (Nenner, Wurzel, ln), Ungleichungen lösen, schneiden; Wertemenge über Asymptoten, Monotonie oder den ausgeschlossenen Wert der Umkehrfunktion |
| Umkehrfunktion | umkehrbar (streng monoton, auch zeigen), nach $x$ auflösen, $x$ und $y$ tauschen, Definitions- und Wertebereich tauschen; auch mit Parameter; Funktionen wie $\frac{c}{a + b\,e^{\pm x}}$ und $\ln(\ldots)$; Skizze durch Verschieben und Spiegeln |
| Graph ablesen | Schwingung $A\cos(\omega x + \varphi) + b$: Ruhelage, Amplitude, Periode, Kreisfrequenz, Phasenwinkel, Laufzeitdifferenz; auch $r\arctan(x - a) + b$ |

Stufen: 1 ein Wert (Amplitude, Ruhelage, Definitionsbereich einer Wurzel); 2 Periode und $\omega$, Umkehrfunktion mit e
oder ln; 3 Phasenwinkel und Laufzeitdifferenz, Umkehrfunktion mit Bruch; 4 wie in der Klausur (ganze Schwingung, mit
Parameter, Monotonie zeigen, Skizze); 5 verschachtelt (Sinus- und Kosinusform ineinander, Wertemenge über die
Umkehrfunktion, $\arctan$-Graph mit Parameter). Die Umkehrfunktion nutzt die Umstell-Engine (M3, M6 Schritt 4b).

**Bilder:** Bei „Graph ablesen“ ist der Graph die Aufgabe. Nach den Antworten erscheinen Ruhelage, Amplitude und Periode als
farbige Maße; „Abspielen“ baut die Kurve aus $\cos x$ auf (strecken, stauchen, verschieben, heben), Schritt für Schritt.
„Typischen Fehler zeigen“: um $\varphi$ statt um $\frac{\varphi}{\omega}$ verschoben (rot). Bei der Umkehrfunktion
spiegelt sich der Graph beim Abspielen an $y = x$; Definitions- und Wertebereich stehen als farbige Balken an den Achsen
und tauschen die Achse.

### Tätigkeit „Funktion untersuchen“ (neu, Gebiet Differentialrechnung)

Zwei Gruppen wie bei „Ableiten“; eine Aufgabe braucht aus beiden Gruppen nur angekreuzte Bausteine:

| Gruppe | Bausteine |
| --- | --- |
| Funktionen | gebrochen-rational, mit e-Funktion, mit ln, Polynome |
| Fragen | Definitionsbereich und Lücken (hebbar oder Pol mit Ordnung), Nullstellen mit Ordnung, Asymptoten und Randverhalten (auch schräg mit Polynomdivision, mit Begründung), Vorzeichen (Vorzeichenschema mit Nullstellen und Polen), Monotonie und Extrema, Krümmung und Wendepunkte, Wertemenge, Tangenten (waagrecht mit Art des Extremums, durch einen Punkt außerhalb, parallele Tangenten zweier Funktionen, Parameter so wählen), Skizze (passenden Graphen wählen) |

Stufen: 1 ein Merkmal an einer einfachen Funktion; 2 ein Merkmal mit mehreren Schritten (zerlegen, kürzen, Ordnung);
3 zwei Merkmale zusammen (Asymptote und Vorzeichen, Monotonie und Krümmung, waagrechte Tangente mit Art); 4 die ganze
Untersuchung wie in der Klausur (verkleideter Nenner, versteckter gemeinsamer Faktor, Randverhalten mit Begründung,
$f'$ nachweisen, Tangente durch einen Punkt außerhalb); 5 mit Parameter, globale Extrema mit Randwerten, Wendepunkte über
$u = e^x$, Funktion zu gegebenen Polen, Nullstellen und Asymptoten bauen.

**Bilder:** Der Graph entsteht mit der Untersuchung: Nach jeder Antwort kommt das Merkmal ins Bild (Pol als gestrichelte
Senkrechte, hebbare Lücke als Kringel, Nullstellen, Asymptote, Extrema, Wendepunkte); zum Schluss die ganze Kurve.
„Herauszoomen“ zeigt, wie sich die Kurve an die schräge Asymptote schmiegt. Das Vorzeichenschema liegt unter dem
Graphen, seine Felder färben die Kurve (über oder unter der Achse). Bei der Kurvendiskussion stehen $f$, $f'$ und $f''$
untereinander auf einer gemeinsamen Achse, ein Punkt läuft mit. Bei der Tangente durch einen Punkt außerhalb lässt sich
die Berührstelle ziehen; die Tangente dreht sich, bis sie den Punkt trifft (zwei Lösungen). Typische Fehler rot im Bild
(z. B. hebbare Lücke als Pol, Pol im Vorzeichenschema vergessen).

## Bausteine aus M7: was für die Klausur noch fehlt

Nach einer ersten Durchsicht ist fast alles da. Ergänzt wird in Schritt 1b und 1c (je mit Aufgaben in den Stufen 4 und 5):
- **Determinante mit Parameter $5 \times 5$** (heute mit Parameter bis $4 \times 4$; in der Klausur zweimal $5 \times 5$),
  danach am Stück $\det(\lambda A)$, $\det A^{\mathsf T}$, $\det A^{-1}$, $\det(A^k)$, Invertierbarkeit, Spalten linear
  abhängig, alles für dieselbe Matrix.
- **Spitz oder stumpf je nach Parameter** als Ungleichung im Parameter (heute „senkrecht mit Parameter“).
- **Ausdrücke mit einer Inversen einer nicht quadratischen Matrix** als Falle bei „Welche Ausdrücke sind definiert?“
  (war nicht da; seit Schritt 1b in Stufe 4 der Matrizen und in Klausuraufgabe 12, auch die Determinante einer nicht
  quadratischen Matrix, Fehler `mat-inverse-nonsquare` und `mat-det-nonsquare`).
- Durchsicht abgeschlossen (Schritt 1c, 15.11.2026): Alle Punkte der Spalte „Was genau“ der lineare-Algebra-Bausteine sind
  in den Tätigkeiten da. „Spitz oder stumpf je nach Parameter“ gab es schon (Stufe 4 der Vektoren). Neu war nur die Falle
  „Inverse bzw. Determinante einer nicht quadratischen Matrix“ (Schritt 1b). In Klausuraufgabe 9 fehlen als Teile noch
  Winkel, Vektor gegebener Länge senkrecht zu zwei Vektoren und Projektion; sie kommen mit Schritt 2 dazu, damit die
  Probeklausur abwechselt.

## Technik (kurz)

- **Klausuraufgaben** (`src/engine/exam/`): dieselben Typen wie bei Chemie (`ExamTask`, `ExamPart`, `ExamItem` mit
  `build`, `dependsOn`, `final`, `paperFirst`), Bewertung und Folgefehler aus `grade.ts`. Neu ist eine Antwort als Term,
  Vektor oder Matrix zum Eintippen (neben `numeric`): Prüfung mit `src/engine/check/` bzw. den Kästchen aus M7, Fehlerwerte
  aus den Fehlerregeln des Schritts. Die Fragen eines Teils kommen aus den Schritten der geführten Aufgaben (`GuidedStep`). Die Mathe-Klausuraufgaben liegen je Baustein in
  `src/engine/mathExam/` und nutzen die Baukästen der Tätigkeiten mit **gemeinsamen Daten** (dieselben Vektoren oder
  dieselbe Funktion für alle Teile). Dafür bekommen die Baukästen Einstiege, denen man die Daten übergibt.
- **Analysis-Engine** `src/engine/analysis/`: Funktionen als Terme der Term-Engine; Polynome mit exakten Brüchen
  (zerlegen, Nullstellen mit Ordnung, Polynomdivision), Lücken, Pole, Asymptoten, Vorzeichenschema, Ableitungen aus
  `derive/`, Nullstellen von $f'$ und $f''$ exakt (Zahlen so gewählt, dass alles ohne Taschenrechner aufgeht),
  Randverhalten mit Begründung, Grenzwerte mit L'Hospital Schritt für Schritt. Zahlen fürs Zeichnen nur zum Zeichnen;
  alle gefragten Werte exakt. Tests: Ergebnisse gegen numerische Gegenprobe an stabilen Stellen, falsche Antworten nie
  gleichwertig zur Lösung, Definitionsbereich wie im Skript (Engine-Regeln in CLAUDE.md).
- **Graphen** `src/ui/draw/FunctionGraph.tsx` (eigene Zeichnung ohne Zusatzbibliothek, wie die Vektorbilder): Achsen,
  Gitter, Kurven aus Stützstellen der Engine (an Polen getrennt), Asymptoten, Punkte, Lücken, Tangente, Schieberegler,
  Zoom zum Abspielen; „Bewegung reduzieren“ zeigt gleich das fertige Bild. Tests prüfen, dass Bild und Aufgabe
  zusammenpassen (Punkte liegen auf der Kurve, Pole an den Nullstellen des Nenners, Tangente berührt).
- **Katalog:** Mathe bekommt `mock` und eine Liste der Klausur-Bausteine (Titel, Häufigkeit, Punktespanne, wo üben,
  schon da oder „kommt noch“); ein Test vergleicht mit der Engine. Neue Tätigkeiten und Bausteine bekommen die nächsten
  freien Nummern in `BLOCK_CODES`.
- **Speichern** (`src/state/`): Versuche je Klausur-Baustein (wie `examPractice.ts`), Probeklausuren über `mockExam.ts`
  (mit Fach „mathe“ und Art der Probeklausur), Wiederholung der Klausurteile.
- **Fehlerregeln** mit Vorsilben: `lim-` (Grenzwerte), `abl-` neu für Fallen beim Ableiten (bestehende bleiben), `fkt-`
  (Funktionen), `gr-` (gebrochen-rational), `kd-` (Kurvendiskussion), `tg-` (Tangenten). Erste Liste aus
  docs/AUFGABENARTEN.md: L'Hospital ohne unbestimmte Form, Quotientenregel statt getrennt abgeleitet, $1^\infty$ für 1
  gehalten; Konstante wie $x$ abgeleitet, $\sin(x^2)$ mit $\sin^2 x$ verwechselt; $x$ und $y$ nicht getauscht,
  ausgeschlossenen Wert übersehen, beide Vorzeichen der Wurzel behalten, um $\varphi$ statt $\frac{\varphi}{\omega}$
  verschoben, arccos nur in $[0, \pi]$ übersehen; Definitionsbereich aus der gekürzten Form, hebbare Lücke als Pol,
  Nullstelle außerhalb des Definitionsbereichs behalten, Pol im Vorzeichenschema vergessen, Ordnung vor dem Kürzen
  gezählt; $f' = 0$ für hinreichend gehalten, Randwerte bei globalen Extrema vergessen, Faktor $e^{\ldots}$ nicht als
  positiv erkannt; waagrechte Tangente sofort als Extremum gemeldet, $P$ für den Berührpunkt gehalten. Jede mit
  Katalogbeispiel, eigenem Text für „Warum ist das falsch?“ und Platz auf einer Lernkarte (Regeln aus CLAUDE.md). Der
  Katalog wächst je Schritt in diesem Plan.

## Schritte

Reihenfolge: zuerst der Klausurmodus mit den Bausteinen, die schon da sind (lineare Algebra, das läuft gerade in der
Vorlesung), dann die fehlenden Analysis-Bausteine in der Reihenfolge der Vorlesung, zum Schluss die ganze Probeklausur.
Jeder Schritt lässt sich einzeln ausprobieren; danach Tests, Prüfung im Browser (Handy und Laptop, hell und dunkel),
Pull Request.

1. **Klausurmodus mit den ersten Bausteinen**
   - **1a:** Klausur-Karte auf der Mathe-Seite, Klausur-Überblick (alle 13 Bausteine, fehlende als „kommt noch“),
     „Klausuraufgabe üben“ wie bei Chemie im Aussehen eines Klausurblatts (Teile mit Punkten, Kontrollwert, Fragen des
     Rechenwegs zum Auswählen oder Eintippen, „Auf Papier gelöst, Antworten zeigen“, Auswertung). Erste Klausuraufgaben: Inverse einer $3 \times 3$-Matrix und Determinante mit
     Parameter (mit dem neuen $5 \times 5$ und den Regeln am Stück).
   - **1b:** Klausuraufgaben Matrizen („Welche Ausdrücke sind definiert? Berechne sie.“, Matrizengleichung erst allgemein,
     dann ausrechnen) und Gleichungssystem mit Parameter.
   - **1c:** Klausuraufgaben Vektoren mit Parameter (mit „spitz oder stumpf je nach Parameter“) und Geraden und Ebenen;
     Durchsicht der M7-Bausteine gegen die Klausur-Tabelle abgeschlossen.
2. **Probeklausur „Nur lineare Algebra“** (45 Minuten, etwa 50 Punkte) mit Deckblatt, Uhr, Auswertung,
   „Das solltest du üben“, Wiederholung und Verlauf. Danach ist der Klausurmodus für die Hälfte der Punkte fertig.
   **Fertig** (15.11.2026): genau 50 Punkte; Wiederholung als ganze Klausuraufgabe mit neuen Zahlen (die Teile bauen auf
   denselben Daten auf), am nächsten Tag, wenn unter 80 % der Punkte; Einzelheiten in docs/ENTSCHEIDUNGEN.md.
3. **Graphen und „Grenzwerte“** (geteilt am 15.11.2026, weil der Schritt sehr groß ist):
   - **3a:** Tätigkeit „Grenzwerte“ mit allen vier Bausteinen und fünf Stufen, geführt und frei, Lernkarten, typische
     Fehler. **Fertig** (15.11.2026), Einzelheiten unten unter „Grenzwerte: so gebaut“.
   - **3b:** Zeichen-Grundlage für Graphen (`FunctionGraph`) und Bild „Hineinzoomen“ (auch auf den Lernkarten).
     **Fertig** (15.11.2026): beim Ergebnis jeder Aufgabe mit Grenzwert an einer Stelle ein Bild. Bei $\frac{0}{0}$
     „Hineinzoomen“: Zähler blau, Nenner orange, der Ausschnitt wird dreimal um den Faktor 4 kleiner (die Höhe passt sich
     an, damit beide Kurven sichtbar bleiben); am Ende zeigen zwei Striche die Höhen, deren Verhältnis fast der Grenzwert
     ist, bei einmal L’Hospital dazu die Tangenten mit $f'(a)$ und $g'(a)$. Nur einsetzen: Höhen $f(a)$, $g(a)$, „Typischen
     Fehler zeigen“ zeichnet rot die Steigungen, die L’Hospital ohne $\frac{0}{0}$ nähme. Einseitig: Kurve mit gestrichelter
     Polstelle und hohlen Punkten für endliche Seiten. Ohne Bild: Grenzwerte für $x \to \infty$, Produkte und $1^\infty$.
   - **3c:** Klausuraufgabe „Grenzwert mit L'Hospital“. **Fertig** (15.11.2026): wie in den Altklausuren meist
     $\frac{0}{0}$ bei $x \to 0$ mit Winkelfunktionen, ln oder e, zwei- oder dreimal L’Hospital; dazu eine Stelle ungleich 0
     (auch mit $\sin(\pi x)$, $\tan(\pi x)$), $\infty - \infty$ und $0 \cdot \infty$; in etwa jeder vierten Aufgabe zwei
     Grenzwerte in a) und b). Nie Potenzformen und Pole. Die Fragen sind die Schritte der Tätigkeit „Grenzwerte“, je 1 Punkt
     (Art bestimmen, umformen, jedes Ableiten, Grenzwert), 3 bis 7 Punkte; alles zuerst auf Papier, den Grenzwert kann man
     mit der Tastatur der Grenzwerte eintippen. Das erneute Einsetzen nach einem Ableiten ist keine eigene Frage (die
     nächste Frage verriete die Antwort); die Frage zum nächsten Ableiten nennt die Form.
4. **„Ableiten“ mit Bausteinen und nachgeschärft** (M6 Schritt 7 vorgezogen)
   - **4a** (geteilt am 15.11.2026, weil der Schritt sehr groß ist):
     - **4a-1:** Bausteine in zwei Gruppen, Stufen neu verteilt, zweite Ableitung, bessere falsche Antworten bei der
       Regelwahl. **Fertig** (15.11.2026), Einzelheiten unten unter „Ableiten mit Bausteinen: so gebaut“.
     - **4a-2:** Fallen wie in der Klausur (Konstanten, $x^{e}$, $\sin(x^2)$ neben $\sin^2 x$, $\tan' = 1 + \tan^2$) und bessere
       falsche Antworten in den Rechenschritten (jede aus einem typischen Fehler an genau dieser Stelle). **Fertig**
       (16.11.2026), Einzelheiten unten unter „Fallen und bessere falsche Antworten: so gebaut“. Geteilt am 16.11.2026: „vorher
       umformen“ kommt in 4a-3, weil es einen neuen Schritt im geführten Modus braucht.
     - **4a-3:** Vorher umformen wie in der Klausur: Wurzeln und Brüche als Potenzen, ln von Produkt, Quotient, Potenz und
       Wurzel zerlegen, $\ln(e^{\ldots})$ vereinfachen; im geführten Modus ein eigener Schritt „Umformen“ mit typischen Fehlern
       bei den Logarithmengesetzen, danach ableiten. **Fertig** (16.11.2026), Einzelheiten unten unter „Vorher umformen: so
       gebaut“.
   - **4b** (geteilt am 16.11.2026, weil beide Teile groß sind; die Klausuraufgabe zuerst, weil der Klausurmodus Vorrang hat):
     - **4b-1:** Klausuraufgabe „Ableitungen“ (Baustein „Drei verschachtelte Ableitungen“). **Fertig** (16.11.2026),
       Einzelheiten unten unter „Klausuraufgabe Ableitungen: so gebaut“.
     - **4b-2:** Bild „Tangente und Steigung“ (beschrieben oben im Abschnitt zu „Ableiten“). **Fertig** (16.11.2026), Einzelheiten
       unten unter „Bild Tangente und Steigung: so gebaut“.
5. **Tätigkeit „Funktionen“**
   - **5a** (geteilt am 16.11.2026, weil der Schritt sehr groß ist; die Klausuraufgabe vor dem neuen Baustein und dem Bild,
     weil der Klausurmodus Vorrang hat):
     - **5a-1:** Tätigkeit „Funktionen“ mit dem Baustein „Umkehrfunktion“ in fünf Stufen, geführt und frei, Lernkarten,
       typische Fehler. **Fertig** (16.11.2026), Einzelheiten unten unter „Umkehrfunktion: so gebaut“.
     - **5a-2** (geteilt am 16.11.2026, weil Funktionen mit Parameter eine eigene Rechnung mit Buchstaben in den Grenzen
       brauchen): Klausuraufgabe „Umkehrfunktion“ (Definitionsbereich, Randverhalten, Monotonie zeigen, Wertemenge,
       Umkehrfunktion mit Definitions- und Wertebereich).
       - **5a-2a:** ohne Parameter. **Fertig** (16.11.2026), Einzelheiten unten unter „Klausuraufgabe Umkehrfunktion: so
         gebaut“.
       - **5a-2b:** auch mit Parameter wie in älteren Klausuren (z. B. $\frac{a}{1 + e^{-x}}$, $\ln(a - x)$, $e^{-kx}$ mit
         $a, k > 0$): Grenzen, Grenzwerte und Umkehrfunktion mit dem Buchstaben, Gegenprobe für mehrere Werte des Parameters.
         **Fertig** (16.11.2026), Einzelheiten unten unter „Klausuraufgabe mit Parameter: so gebaut“.
     - **5a-3:** Baustein „Definitionsbereich und Wertemenge“ (Bedingungen aufschreiben, Ungleichungen lösen, auch quadratisch
       und mit Vorzeichen von Brüchen, schneiden; Wertemenge über die Ränder und über die Umkehrfunktion). **Fertig**
       (17.11.2026), Einzelheiten unten unter „Definitionsbereich und Wertemenge: so gebaut“.
     - **5a-4:** Bild „Spiegeln“ (der Graph spiegelt sich an $y = x$, Definitions- und Wertebereich als farbige Balken tauschen
       die Achse; „Typischen Fehler zeigen“: an der $x$-Achse gespiegelt). Graph mit der Wertemenge als Balken an der $y$-Achse
       auch beim Ergebnis der Aufgaben zur Wertemenge aus 5a-3. **Fertig** (18.11.2026), Einzelheiten unten unter „Bild
       Spiegeln: so gebaut“.
   - **5b** (geteilt am 18.11.2026 wie 5a, weil der Schritt sehr groß ist; die Klausuraufgabe vor dem Bild, weil der
     Klausurmodus Vorrang hat):
     - **5b-1:** Baustein „Graph ablesen“ (Schwingungen in Sinus- und Kosinusform, $r\arctan(x - a) + b$) in fünf Stufen,
       geführt und frei, Lernkarten, typische Fehler; der Graph mit Gitter in Vielfachen von $\pi$ ist die Aufgabe, beim Ergebnis
       mit den abgelesenen Maßen. **Fertig** (18.11.2026), Einzelheiten unten unter „Graph ablesen: so gebaut“.
     - **5b-2** (geteilt am 18.11.2026, weil $r \cdot 2^{ax} + b$ neue Rechenteile in der Engine braucht): Klausuraufgabe „Graph
       ablesen“ (Ruhelage, Amplitude, primitive Periode, Kreisfrequenz, Phasenwinkel, Laufzeitdifferenz mit Begründung am
       Graphen; Falle „Ruhelage 0“; seltener Sinus ohne vorgegebene Form, $r\arctan(x - a) + b$ und $r \cdot 2^{ax} + b$ als
       $c\,e^{kx} + d$).
       - **5b-2a:** Kosinus mit vorgegebener Form, Sinus ohne vorgegebene Form und Arkustangens, der Graph auf dem Aufgabenblatt.
         **Fertig** (18.11.2026), Einzelheiten unten unter „Klausuraufgabe Graph ablesen: so gebaut“.
       - **5b-2b:** $r \cdot 2^{ax} + b$ ablesen (waagrechte Asymptote, Wert bei $x = 0$, Verdopplung bzw. Halbierung am Gitter)
         und als $c\,e^{kx} + d$ schreiben ($k = a\ln 2$), als neue Art im Baustein „Graph ablesen“ (Stufe 4 und 5, geführt und
         frei, typische Fehler, Lernkarte) und in der Klausuraufgabe. **Fertig** (18.11.2026), Einzelheiten unten unter
         „Exponentialfunktion ablesen: so gebaut“.
     - **5b-3:** Bild „Kurve aufbauen“ („Abspielen“ baut die Kurve aus $\cos x$ auf: strecken, stauchen, verschieben, heben;
       „Typischen Fehler zeigen“: um $\varphi$ statt um $\frac{\varphi}{\omega}$ verschoben). **Fertig** (18.11.2026), Einzelheiten
       unten unter „Bild Kurve aufbauen: so gebaut“.
   - **5c: Algebra** (Wunsch des Nutzers, 18.11.2026; vorgezogen aus M6 Schritt 6, Einzelheiten dort): Namen wie in Skript
     und Lehrbuch und „Terme umformen“ mit Bausteinen zum Ankreuzen. Vorschlag zum Teilen: **5c-1** Namen ändern und Bausteine
     für das, was „Vereinfachen“ heute kann; **5c-2** Potenz- und Wurzelgesetze (mit „Nenner rational machen“); **5c-3**
     Logarithmengesetze, e und ln. Danach 6a. **5c-1 fertig** (18.11.2026), Einzelheiten unten unter „Terme umformen mit
     Bausteinen: so gebaut“. **5c-2 geteilt** (19.11.2026, weil der Schritt sehr groß ist):
     - **5c-2a:** Baustein „Potenzgesetze“ in fünf Stufen, geführt und frei, typische Fehler, Lernkarten, eigene Engine
       (`src/engine/powers/`). **Fertig** (19.11.2026), Einzelheiten unten unter „Potenzgesetze: so gebaut“.
     - **5c-2b** (geteilt am 19.11.2026, weil der Schritt sehr groß ist; Summen mit Wurzeln brauchen eine eigene Rechnung):
       - **5c-2b-1:** Baustein „Wurzelgesetze“ für Produkte und Brüche: Wurzeln als Potenzen mit Bruch-Hochzahl
         ($\sqrt[3]{a^{2}} = a^{\frac{2}{3}}$), Wurzeln malnehmen und teilen, teilweise Wurzel ziehen ($\sqrt{50} = 5\sqrt{2}$), Nenner
         rational machen mit einer Wurzel (auch dritte und vierte Wurzel und Buchstaben), Wurzeln in Wurzeln, $\sqrt{c^{2}} = \lvert c\rvert$
         mit positiven Buchstaben umgangen, in fünf Stufen, geführt und frei, typische Fehler, Lernkarten, eigene Engine
         (`src/engine/roots/`). **Fertig** (19.11.2026), Einzelheiten unten unter „Wurzelgesetze: so gebaut“.
       - **5c-2b-2:** Summen mit Wurzeln: gleichartige Wurzeln zusammenfassen ($\sqrt{12} + \sqrt{27} = 5\sqrt{3}$), binomische Formeln
         mit Wurzeln, Nenner rational machen mit dem Gegenstück (dritte binomische Formel, auch mit Buchstaben; Erweitern mit
         $\sqrt{a} - \sqrt{b}$ nur für $a \ne b$), Summe unter der Wurzel erst ausklammern; als neue Familien in Stufe 3 bis 5. **Fertig**
         (19.11.2026), Einzelheiten unten unter „Summen mit Wurzeln: so gebaut“.
     - **5c-2c:** Bild „Faktoren zählen“: Potenzen als Reihe ihrer Faktoren ($a^{3} \cdot a^{2}$ = fünf Kästchen $a$); beim Teilen kürzen
       sich Kästchen oben und unten paarweise weg, was unten übrig bleibt, ist die negative Hochzahl; „Typischen Fehler zeigen“:
       Hochzahlen malgenommen (zu viele Kästchen). Beim Ergebnis der Aufgaben ohne $n$ und auf den Lernkarten. **Fertig** (19.11.2026),
       Einzelheiten unten unter „Bild Faktoren zählen: so gebaut“.
     - **5c-3** (geteilt am 19.11.2026 wie 5c-2, weil der Schritt sehr groß ist):
       - **5c-3a:** Baustein „Logarithmengesetze“ mit einer Basis je Aufgabe: Logarithmen von Zahlen ohne Taschenrechner (Brüche,
         Kommazahlen, Wurzeln, Basis als Potenz wie $\log_{4} 8$), als Summe schreiben, zu einem Logarithmus zusammenfassen, Zahl als
         Logarithmus, e hoch ln ($e^{2\ln x - \ln y + 1} = \frac{e x^{2}}{y}$), Wurzel um den ganzen Bruch, vereinfachen; in fünf Stufen,
         geführt und frei, typische Fehler, Lernkarten, eigene Engine (`src/engine/logs/`). **Fertig** (19.11.2026), Einzelheiten unten
         unter „Logarithmengesetze: so gebaut“.
       - **5c-3b:** Basiswechsel ($\log_{a} x = \frac{\ln x}{\ln a}$, Basen wie $4$ und $8$ auf $2$: $\log_{4} x = \frac{1}{2}\log_{2} x$),
         Produkt zweier Logarithmen mit vertauschten Basen ($\log_{2} 9 \cdot \log_{3} 8 = 6$), Logarithmen aus zwei gegebenen Werten
         abschätzen ($\lg 2 \approx 0{,}301$ und $\lg 3 \approx 0{,}477$: $\lg 12$, $\lg 1{,}5$, $\lg 5 = 1 - \lg 2$), Vorzeichen deuten; als neue
         Familien in Stufe 3 bis 5 des Bausteins, mit eigenen typischen Fehlern (Basiswechsel falsch herum, $\frac{\ln a}{\ln b}$ als
         $\ln\frac{a}{b}$) und Lernkarte. **Fertig** (19.11.2026), Einzelheiten unten unter „Basiswechsel und Abschätzen: so gebaut“.
       - **5c-3c:** Bild „Hochzahlen-Leiter“: Zahlengerade mit den Potenzen der Basis in gleichen Abständen ($\frac{1}{100}$, $\frac{1}{10}$,
         $1$, $10$, $100$ …), der Logarithmus einer Zahl ist ihre Stelle; „Malnehmen“ setzt zwei Pfeile aneinander (aus mal wird plus),
         eine Hochzahl streckt den Pfeil; „Typischen Fehler zeigen“: $\lg(u + v)$ landet nicht bei $\lg u + \lg v$. Beim Ergebnis der
         Aufgaben der Stufe 1 und auf den Lernkarten. **Fertig** (19.11.2026), Einzelheiten unten unter „Bild Hochzahlen-Leiter: so gebaut“.
6. **Tätigkeit „Funktion untersuchen“, gebrochen-rational**
   - **6a** (geteilt am 19.11.2026, weil der Schritt sehr groß ist: neue Tätigkeit, neue Engine und neues Bild):
     - **6a-1:** Tätigkeit „Funktion untersuchen“ mit den Gruppen „Funktionen“ (bisher „Gebrochen-rational“) und „Fragen“
       („Definitionsbereich und Lücken“: Definitionsbereich, hebbar oder Pol mit Ordnung, Wert an einer hebbaren Lücke;
       „Nullstellen mit Ordnung“), fünf Stufen, geführt, Lernkarten, typische Fehler, eigene Engine (`src/engine/curve/`).
       **Fertig** (19.11.2026), Einzelheiten unten unter „Lücken, Pole und Nullstellen: so gebaut“.
     - **6a-2:** Frage „Vorzeichen“: Vorzeichenschema mit Nullstellen und Polen (Faktoren in Zeilen, ⊕ und ⊖, N1, P2, „VZW“ oder
       „kein VZW“, Start rechts mit dem Vorzeichen des Leitterms), als dritte Frage in derselben Tätigkeit, ab Stufe 3 mit den
       anderen Fragen zusammen; typische Fehler (Pol im Vorzeichenschema vergessen, Wechsel bei gerader Ordnung, Leitterm mit
       falschem Vorzeichen), Lernkarte. **Fertig** (19.11.2026), Einzelheiten unten unter „Vorzeichenschema: so gebaut“.
     - **6a-3:** Bild „Graph entsteht mit“: nach jeder Antwort kommt das Merkmal ins Bild (Pol als gestrichelte Senkrechte,
       hebbare Lücke als Kringel auf ihrem Wert, Nullstellen), das Vorzeichenschema liegt unter dem Graphen und färbt die Bereiche
       über oder unter der Achse, zum Schluss die ganze Kurve; „Typischen Fehler zeigen“: hebbare Lücke als Pol, Pol im
       Vorzeichenschema vergessen. Beim Ergebnis und auf den Lernkarten. **Fertig** (20.11.2026), Einzelheiten unten unter „Bild Graph
       entsteht mit: so gebaut“.
   - **6b** (geteilt am 20.11.2026 wie 6a, weil der Schritt sehr groß ist; die Klausuraufgabe vor Skizze und „Herauszoomen“, weil der
     Klausurmodus Vorrang hat):
     - **6b-1:** Frage „Asymptoten und Randverhalten“: senkrechte Asymptoten an den Polen, Polynomdivision, Asymptote für $x \to \pm\infty$
       (waagrecht, $y = 0$ oder schräg), Annäherung von oben oder unten mit Begründung; typische Fehler, Lernkarten, im Bild die Asymptote
       und die Enden der Kurve. **Fertig** (20.11.2026), Einzelheiten unten unter „Asymptoten: so gebaut“.
     - **6b-2:** Klausuraufgabe „Gebrochen-rationale Funktion untersuchen“ (alle Fragen mit Punkten, Achsenabschnitt, Eintippen von Mengen,
       Stellen und Asymptoten). **Fertig** (20.11.2026), Einzelheiten unten unter „Klausuraufgabe gebrochen-rationale Funktion: so gebaut“.
     - **6b-3:** Skizze wählen (passenden Graphen aus vier) und Bild „Herauszoomen“ (die Kurve schmiegt sich an die schräge Asymptote).
       **Fertig** (20.11.2026), Einzelheiten unten unter „Skizze wählen und Herauszoomen: so gebaut“.
7. **Tangenten** (geteilt am 20.11.2026, weil der Schritt sehr groß ist; die Klausuraufgabe vor dem Bild, weil der Klausurmodus Vorrang hat):
   - **7a:** Frage „Tangenten“ in „Funktion untersuchen“ mit den neuen Funktionen „Polynome“ und „Mit e-Funktion“ (dazu gebrochen-rational):
     Tangente an einer Stelle, waagrechte Tangenten mit Art (Hoch-, Tief-, Sattelpunkt; $e^{x}$ mal Sinus oder Kosinus mit unendlich vielen
     Stellen), fünf Stufen, geführt, typische Fehler, Lernkarten, beim Ergebnis der Graph mit den Tangenten. **Fertig** (20.11.2026), Einzelheiten
     unten unter „Tangenten: so gebaut“.
   - **7b:** Tangente durch einen Punkt außerhalb (Berührstelle gesucht, meist zwei Lösungen), parallele Tangenten zweier Funktionen ($f' = g'$),
     Parameter so wählen, dass die Tangente an einer festen Stelle durch einen Punkt geht, „Liegt ein Punkt auf der Tangente?“; als neue Arten
     ab Stufe 3. **Fertig** (22.11.2026), Einzelheiten unten unter „Weitere Tangenten: so gebaut“.
   - **7c:** Klausuraufgabe „Tangenten“ (2 bis 9 Punkte). **Fertig** (22.11.2026), Einzelheiten unten unter „Klausuraufgabe Tangenten: so
     gebaut“.
   - **7d:** Bild „Berührstelle ziehen“ (die Tangente dreht sich, bis sie den Punkt trifft; zwei Lösungen). **Fertig** (22.11.2026), Einzelheiten
     unten unter „Berührstelle ziehen: so gebaut“.
8. **Kurvendiskussion mit e und ln**
   - **8a** (geteilt am 22.11.2026, weil der Schritt sehr groß ist; zuerst die Teile, die jede Kurvendiskussion braucht):
     - **8a-1:** Funktionen „Mit e-Funktion“ und neu „Mit ln“ (die Formen der Altklausuren) für die Fragen „Definitionsbereich“,
       „Nullstellen“ und neu „Monotonie und Extrema“ ($f'$ ausrechnen bzw. nachweisen, $f'(x) = 0$, Monotonie, Extrema), fünf Stufen, geführt,
       typische Fehler, Lernkarten, beim Ergebnis der Graph mit steigenden und fallenden Teilen in zwei Farben. **Fertig** (22.11.2026),
       Einzelheiten unten unter „Kurvendiskussion: so gebaut“.
     - **8a-2:** Randverhalten mit Begründung für e und ln (Frage „Asymptoten und Randverhalten“), im Bild die Enden. **Fertig**
       (25.11.2026), Einzelheiten unten unter „Randverhalten: so gebaut“.
   - **8b** (geteilt am 25.11.2026, weil der Schritt sehr groß ist; die Klausuraufgabe vor dem neuen Bild, weil der Klausurmodus Vorrang hat):
     - **8b-1:** Frage „Krümmung und Wendepunkte“ ($f''$ ausrechnen bzw. ab Stufe 4 nachweisen, $f''(x) = 0$, links- und rechtsgekrümmt,
       Wendepunkte mit Höhe), fünf Stufen, geführt, typische Fehler, Lernkarte, beim Ergebnis der Graph mit linksgekrümmten Stücken blau,
       rechtsgekrümmten orange und den Wendepunkten. **Fertig** (25.11.2026), Einzelheiten unten unter „Krümmung und Wendepunkte: so gebaut“.
     - **8b-2** (geteilt am 26.11.2026: die Skizzen brauchen neue Bilder für e und ln, die Wertemenge nicht):
       - **8b-2a:** Wertemenge und globale Extrema (Randwerte und Extrema vergleichen). **Fertig** (26.11.2026), Einzelheiten unten unter
         „Wertemenge und globale Extrema: so gebaut“.
       - **8b-2b:** Skizze wählen (passenden Graphen aus vier, jede falsche Skizze mit genau einem typischen Fehler). **Fertig**
         (27.11.2026), Einzelheiten unten unter „Skizze wählen bei e und ln: so gebaut“.
     - **8b-3:** Klausuraufgabe 6 „Kurvendiskussion“ (alle Fragen mit Punkten, $f'$ und $f''$ zur Kontrolle oder „zeigen Sie“). **Fertig**
       (28.11.2026), Einzelheiten unten unter „Klausuraufgabe Kurvendiskussion: so gebaut“.
     - **8b-4:** Bild $f$, $f'$, $f''$ untereinander (Nullstellen von $f'$ unter den Extrema, von $f''$ unter den Wendepunkten). **Fertig**
       (29.11.2026), Einzelheiten unten unter „f, f′ und f″ untereinander: so gebaut“.
     - **8b-5:** Probeklausur „Nur Analysis“. **Fertig** (29.11.2026), Einzelheiten unten unter „Probeklausur Nur Analysis: so gebaut“.
9. **Ganze Probeklausur** (90 Minuten, 100 Punkte) mit allen 13 Bausteinen. **Fertig** (30.11.2026), Einzelheiten unten unter
   „Ganze Probeklausur: so gebaut“.
10. **Abschluss:** Prüfung aus drei Blickwinkeln (Mathematik an vielen erzeugten Aufgaben mit eigener Rechnung, Regeln und
    Texte, Oberfläche), Doku, ROADMAP. **Fertig** (01.12.2026), Einzelheiten unten unter „Abschluss: so gebaut“. Damit ist M13 fertig.

Größere Schritte werden bei Bedarf weiter geteilt, damit jeder Teil schnell zum Ausprobieren kommt.

## Grenzwerte: so gebaut (Schritt 3a)

- **Bausteine** (die Id „einsetzen“ war schon vergeben, darum „kuerzen“): Einsetzen und Kürzen, L’Hospital, Produkte,
  Differenzen, Potenzen (statt nur „Produkte und Differenzen“, weil $1^\infty$ dazugehört), Einseitige Grenzwerte.
- **Stufen** (Verschachtelung): 1 einsetzen oder einmal kürzen, einmal L’Hospital, $x^k \ln x$, $x \sin \frac{k}{x}$,
  $P(x)\,e^{-kx}$, Pol von links und rechts; 2 beide Polynome zerlegen, Werte wie $e^0$ und $\cos \pi$, Stelle 1, 2, −1, 4
  (auch $\sin(\pi x)$, $\tan(\pi x)$), $\frac{\infty}{\infty}$, doppelter Pol; 3 Gegenstück, dritter Grad, zweimal
  L’Hospital, $\infty - \infty$, e-Funktion an einer Polstelle; 4 gemischt zwei- und dreimal, Wurzel im Nenner,
  Arkustangens; 5 Parameter so wählen, dass der Grenzwert existiert (beim Kürzen und bei L’Hospital), $1^\infty$, erst
  kürzen, dann Pol.
- **Richtig rechnen:** Jeder Wert im Rechenweg kommt aus der Taylor-Reihe um die Stelle (exakt, auch mit π), die
  Ableitungen aus „Ableiten“. Tests rechnen jeden Grenzwert mit Kommazahlen nach und jede Reihe gegen die Ableitungen.
- **Freier Modus:** den Grenzwert eintippen (Zahl, Bruch, π, $e^{\ldots}$, $\infty$) oder „Existiert nicht“.
- **Katalog der typischen Fehler** (Vorsilbe `lim-`, 34, mit Text und Karte): $\frac{0}{0} = 1$; bei $\frac{0}{0}$ den
  Grenzwert 0 oder „existiert nicht“ genommen; Zahl für unbestimmt gehalten; L’Hospital ohne unbestimmte Form;
  Quotientenregel statt getrennt abgeleitet; nur den Zähler abgeleitet; Zähler und Nenner vertauscht; Vorzeichen beim
  Einsetzen; besonderer Winkel falsch; $e^0 = 0$; $\ln 1 = 1$; Linearfaktor mit falschem Vorzeichen; aus einer Summe
  gekürzt; beim Gegenstück nicht quadriert; mit demselben Term erweitert; Vorzeichen auf einer Seite falsch;
  $\frac{c}{0} = 0$; Grenzwert trotz verschiedener Seiten; $e^{-\infty}$ falsch; Exponent gegen 0 statt gegen $\pm\infty$; Arkustangens falsch; $0 \cdot \infty = 0$;
  L’Hospital aufs Produkt; ungeschickt als Bruch; $\infty - \infty = 0$; Brüche falsch auf einen Nenner; $1^\infty = 1$;
  $e^{\ldots}$ am Ende vergessen; Basis und Exponent vertauscht; Wachstum falsch verglichen; $\frac{\infty}{\infty} = 1$;
  Nenner statt Zähler gleich 0 gesetzt; Vorzeichen beim Auflösen nach dem Parameter. Dazu die Fehler aus „Ableiten“ beim
  Ableiten von Zähler und Nenner.

## Ableiten mit Bausteinen: so gebaut (Schritt 4a-1)

- **Bausteine** in zwei Gruppen: Funktionen (Potenzen und Wurzeln, e-Funktion, Logarithmus, Winkelfunktionen,
  Umkehrfunktionen, Hyperbelfunktionen mit den Areafunktionen) und Regeln (Produkt, Quotient, Kette, logarithmisch,
  implizit, zweite Ableitung). Lineare Terme, Faktoren und Summen sind Handwerkszeug und kein eigener Baustein. Eine
  Aufgabe kommt nur dran, wenn alle ihre Bausteine angekreuzt sind; „nur“ wirkt in der eigenen Gruppe.
- **Stufen** nach Verschachtelung (wie viele der Regeln Produkt, Quotient, Kette und logarithmisch ineinander stecken):
  1 eine Funktion und höchstens eine Regel, in einer Kette innen nur ein linearer Term ($e^{3x - 1}$, $x \ln x$,
  $x^2 + y^2 = 25$); 2 mehrere Funktionen, Tiefe höchstens 1 ($x^2 e^x$, $\ln(x^2 + 1)$); 3 Tiefe 2
  ($\sin\left(e^{2x}\right)$); 4 Tiefe 3 wie „bis dreifach verkettet“ in der Klausur; 5 Tiefe 4. Jeder Baustein hat in
  jeder Stufe Aufgaben.
- **Baupläne** (reine Daten): je Stufe, welche Funktionen an welcher Stelle stehen und welche Regeln sie verbinden; daraus
  alle Belegungen mit Funktionen. Die Engine baut die Aufgabe, liest Bausteine und Tiefe am eigenen Rechenweg ab und baut
  neu, wenn etwas nicht passt, die Aufgabe zu lang ist oder sich zu fast nichts vereinfacht. Verkettungen, die sich
  aufheben oder in den Unterlagen nicht vorkommen ($e^{\ln \ldots}$, $\sin(\arcsin \ldots)$, $\sin(\cosh x)$), gibt es nicht.
- **Ziehen:** erst ein angekreuzter Baustein (logarithmisch, implizit und die zweite Ableitung halb so oft), dann ein
  Bauplan mit ihm. Nummern mit Baustein wie „kette.3-4711“; alte Nummern bauen ihre alte Aufgabe.
- **Geführt:** bei der Regelwahl falsche Antworten aus typischen Verwechslungen an dieser Stelle (äußere Regel allein,
  Potenzregel bei $e^{\ldots}$, Faktorregel bei Produkt und Bruch, Kettenregel beim Produkt). Zweite Ableitung in zwei
  Schritten: erst $f'$, dann $f''$; frei mit dem Hinweis „Das ist erst die erste Ableitung“.
- **Tests:** jede Belegung jedes Bauplans zweimal gebaut und gegen einen Differenzenquotienten geprüft (implizit an
  Punkten der Kurve), je Stufe und Hauptbaustein mindestens 100 Formen unter 200 Aufgaben, keine öfter als 3 %, geführt und
  frei; im Browser die Seite mit beiden Gruppen, „nur“, der gesperrte Knopf und die zweite Ableitung.

## Fallen und bessere falsche Antworten: so gebaut (Schritt 4a-2)

- **Fallen** (`DerivTrap` in `derivativeRecipes.ts`): ab Stufe 3 bekommen 35 % der Nummern bei „Leite ab“ eine Falle (nicht
  implizit, nicht die zweite Ableitung), gewählt mit eigenem Zufall vor dem Bauen; Nummern ohne Falle bauen dieselbe Aufgabe
  wie vorher. Arten: **Konstante** als Summand ($\ln 3$, $\pi^2$, $e^{\pi}$, $\sqrt{2}$, $\arctan\sqrt{\pi}$ …; ersetzt eine
  reine Zahl), **Faktor** (dieselben Konstanten vor einem Summanden oder der ganzen Aufgabe, mit Malpunkt), **$x^e$** ($x^e$,
  $x^\pi$, ohne Potenzen $\pi^x$), **Quadrat** ($\sin^2 x$ neben $\sin(x^2)$, auch $\cos$, $\sinh$, $\cosh$), **Tangens**
  ($\tan(kx + b)$ als Summand). Eine Falle bringt keinen neuen Baustein: $x^e$ nur mit Potenzen oder e-Funktion, das Quadrat
  nur mit Kettenregel, Potenzen und Winkel- oder Hyperbelfunktionen, der Tangens nur mit Winkelfunktionen. Gewichte:
  Konstante 3, Faktor, $x^e$ und Quadrat 2, Tangens 1.
- **Typische Fehler** (`abl-`): Konstante wie $x$ abgeleitet, konstanter Faktor wie $x$ abgeleitet (Produktregel), $x^e$ wie
  eine Exponentialfunktion, $x^e$ wie die e-Funktion, $\sin(x^2)$ als $\sin^2 x$ gelesen, $\tan' = 1 - \tan^2$ wie bei
  $\tanh$, Klammer um $1 + \tan^2$ vergessen; „Exponent nicht verringert“ und „Exponent nicht als Faktor“ auch für $x^e$.
- **Geführt:** Ein konstanter Summand ist ein eigener Schritt mit $0$, „stehen gelassen“ und „wie $x$ abgeleitet“. Ein
  konstanter Faktor steht nicht in der Frage („Setze in die Produktregel ein“ ohne $\pi^2$), eine falsche Antwort leitet ihn mit
  der Produktregel ab. Die Erklärungen nennen den Wert ($\ln 3$ etwa $1{,}10$) und die gleichwertige Form $1 + \tan^2$.
- **Bessere falsche Antworten:** Fehler im Handwerkszeug ($(x)' = x$, $(x + 4)' = 5$ tief in einem Produkt) nur, wenn der Schritt
  selbst danach fragt. Gewicht je Fehler: 3 sehr typisch (innere Ableitung vergessen, Zähler der Quotientenregel vertauscht,
  Vorzeichen bei sin und cos, Schreibweise $\sin^2 x$, die Fallen), 1 selten oder sofort als falsch zu erkennen (Exponent nicht
  verringert, Konstante bleibt stehen, Potenzregel bei $e^{\ldots}$, äußere Ableitung an der falschen Stelle, innere Ableitung
  eingesetzt, mit der inneren Funktion malgenommen), sonst 2. Gewählt werden erst verschiedene typische Fehler (die mit 3
  zuerst), dann derselbe typische Fehler an anderer Stelle, seltene nur zum Auffüllen. Bei einer Summe bietet die Regelwahl
  Regeln an, die erst für einen Summanden drankommen.
- **Frei:** Bei Aufgaben mit $e$ oder $\pi$ als Zahl hat die Tastatur die Tasten $e$ und $\pi$ statt $y$ und Komma.

## Vorher umformen: so gebaut (Schritt 4a-3)

- **Aufgaben** (`DerivPrepare` in `derivativeRecipes.ts`): ab Stufe 3 bekommen 30 % der Nummern ohne Falle einen Summanden zum
  Umformen, gewählt mit eigenem Zufall nach der Falle (Nummern mit Falle und Nummern ohne beides bauen dieselbe Aufgabe wie
  vorher). Zwei Arten: **Logarithmengesetze** (nur mit Logarithmus), z. B. $\ln(x^3 e^{2x})$, $\ln\frac{\sqrt{x}}{x^2 + 4}$,
  $\ln\sqrt{(2x + 1)^3 e^{x^2 - 1}}$, $\ln(3(x^2 + 9))$: Faktoren $x$, $x^3$, $x^5$, $\sqrt{x}$, $e^{\ldots}$, mit Kettenregel
  auch $(2x + 1)^n$, $\sqrt{2x + 1}$, $x^2 + c$, dazu manchmal eine Zahl ($\ln 3$ bleibt als Konstante stehen); **Potenzen
  schreiben** (nur mit Potenzen), z. B. $\frac{5}{x^3}$, $\frac{4}{\sqrt{x}}$, $\frac{1}{3x^2}$, $2x\sqrt{x}$,
  $\frac{x^2 - 3x + 2}{\sqrt{x}}$ (aufteilen), mit Kettenregel $\frac{5}{(2x + 1)^3} = 5(2x + 1)^{-3}$.
- **Umformen** (`derive/prepare.ts`): umgeformt werden die Summanden der Aufgabe; Bausteine und Stufe zählen an der
  umgeformten Funktion (dazu Logarithmus bzw. Potenzen). Die Umformung muss im ganzen Definitionsbereich der Aufgabe gelten:
  keine geraden Potenzen von $x$ im Logarithmus ($\ln(x^2) = 2\ln x$ nur für $x > 0$), keine dritten Wurzeln als Potenz
  ($\sqrt[3]{x} = x^{\frac{1}{3}}$ gilt in der App nur für $x \ge 0$); beim Bauen geprüft an 161 Stellen.
- **Geführt:** zuerst „Umformen“ mit der Frage nach genau den Summanden, die sich umformen lassen; unter „Bisher“ steht danach
  die ganze umgeformte Funktion, dann die Schritte wie bei jeder Aufgabe. Falsche Antworten: je ein Gesetz an einer Stelle
  falsch angewendet (11 typische Fehler, Vorsilbe `umf-`, Katalog in docs/PLAN-M1.md), verschiedene Fehler zuerst.
- **Frei:** Jede gleichwertige Ableitung zählt (auch ohne Umformen); typische Fehler beim Ableiten nach dem Umformen; die
  Ableitung einer falsch umgeformten Funktion wird als dieser Fehler beim Umformen erkannt.
- **Lernkarten:** neue Karte „Vorher umformen: Logarithmengesetze“, die Karte „Wurzeln und Brüche“ mit den Fehlern beim Schreiben
  als Potenz; Beispiele zeigen erst die Umformung, dann den Rechenweg. Gezieltes Üben sucht Nummern mit der passenden Art.

## Klausuraufgabe Ableitungen: so gebaut (Schritt 4b-1)

- **Aufgabe 4** (`mathExam/derivatives.ts`): „Bestimme die Ableitungen der drei Funktionen. Vereinfachen ist nicht verlangt.“
  mit $f(x)$ in a), b), c), gebaut mit dem Baukasten der Tätigkeit „Ableiten“: a) zwei Regeln ineinander (Stufe 3), b) und c)
  drei (Stufe 4), drei verschiedene Baupläne, nie dreimal dieselbe Hauptregel. Nur die Bausteine der Klausur: Potenzen und
  Wurzeln, $e$ hoch, $\ln$, Winkel- und Arkusfunktionen, Produkt, Quotient, Kette (keine Hyperbelfunktionen, nicht
  logarithmisch oder implizit, keine zweite Ableitung, keine Basis außer $e$). In jeder Aufgabe eine Konstante als Falle
  ($\ln 3$ als Summand, $\pi^2$ als Faktor oder $x^e$), in gut jeder dritten eine zweite Falle in einer anderen Funktion.
  Reine Zahlen als Summand fallen weg. 5 bis 11 Punkte wie in den Altklausuren, meist 8 bis 10.
- **Fragen:** die Schritte des geführten Modus im feinen Rechenweg (bei der Kette äußere und innere Ableitung einzeln), ohne
  „Welche Regel?“ (das schreibt man in der Klausur nicht hin, und die Fragen danach nennen die Regel). Je Schritt 1 Punkt,
  die Konstante einer Falle 0,5. Das Ergebnis $f'(x)$ (eingesetzt in die Regel) ist das Ergebnis des Teils: richtig gibt den
  ganzen Teil. Eine Summe zählt Summand für Summand: mit Regeln ineinander der ganze Rechenweg des Summanden (die Ableitung heißt
  dort $\left(\ldots\right)'$), sonst eine Frage „Leite den Summanden … ab.“; lineare Summanden wie $3x$ fragt die App nicht ab,
  mit der Konstanten einer Falle ($\ln 3 \cdot x$) schon (0,5 Punkte).
  Schritte ohne zwei typische Fehler (z. B. $u = x$) fallen weg; ihr Satz mit $u$ und $v$ kommt vor die nächste Frage.
- **Eintippen:** jede Ableitung nach $x$ in ein breites Kästchen (Form `term`) mit der Tastatur des freien Modus, geprüft wie
  dort (jede gleichwertige Form zählt, auch bei Teilen wie $e^{(5x - 1)^5}$: geprüft an Stellen, an denen die Ableitung
  aussagekräftige Werte hat; passt die Eingabe zu einer falschen Antwort der Frage, zählt deren Fehler mit genau deren Erklärung,
  z. B. $\ln 3$ stehen gelassen). Die äußere Ableitung nach $u$ nur zum Auswählen.
- **Tests** (`derivatives.test.ts`, eigene Datei, weil das Bauen dauert): Punkte, Lesbarkeit, Gegenprobe jedes Schritts an dem
  Term in seiner Frage und der ganzen Ableitung an der angezeigten Funktion (numerisch, ohne Engine), falsche Antworten nie
  gleichwertig, Fallen und Bausteine, keine Frage verrät eine frühere Antwort, Abwechslung, Eintippen, Punkte bei Folgefehlern.

## Bild Tangente und Steigung: so gebaut (Schritt 4b-2)

- **Bild** (`analysis/tangent.ts`, Oberfläche `ui/draw/TangentGraph.tsx`): oben $f$ (blau) mit der Tangente (violett), darunter
  $f'$ (violett wie die Tangente) auf derselben $x$-Achse, eine gestrichelte Senkrechte verbindet die Stelle. „Tangente laufen
  lassen“ fährt die Tangente in sechs Sekunden von links nach rechts, unten wächst $f'$ mit; ein Regler „Stelle“ schiebt sie von
  Hand. Darunter „Bei $x = 1{,}35$ ist die Steigung der Tangente $f'(1{,}35) \approx 2{,}41$“. Bei „Bewegung reduzieren“ springt
  die Tangente gleich ans Ende, der Regler bleibt.
- **Wo:** beim Ergebnis jeder Aufgabe mit $f(x)$ (geführt), im freien Modus nach jedem lesbaren „Prüfen“ in der Rückmeldung und
  auf den Lernkarten zum Ableiten unter dem Rechenweg. Bei der zweiten Ableitung oben $f'$, unten $f''$. Nicht beim impliziten
  Ableiten.
- **Deine Ableitung** (frei): blaugrün gestrichelt, wo sie zur Steigung passt, rot, wo nicht (sichtbar daneben: mehr als gut 1 %
  der Höhe); die Höhe unten reicht für beide Graphen. Hochzahlen mit Nenner 3 zählen wie bei der Prüfung als dritte Wurzel.
- **Typischen Fehler zeigen** (geführt und Lernkarten): der typischste Fehler (Gewichte aus 4a-2), der auf mindestens 30 % des
  Ausschnitts rot zu sehen ist, sonst der mit dem meisten Rot; erst beim Drücken gerechnet.
- **Ausschnitt:** Breite 4 bis 0,2, möglichst um 0, fast überall definiert (92 %), höchstens 6 Hoch- und Tiefpunkte von $f$ und 8
  von $f'$, der mittlere Wert nicht am Rand des Bildes (sonst zu flach, z. B. $e^{5x}$ über $[-2, 2]$); Höhe ohne die äußersten
  3 % der Werte (Pole, steile Enden). Alles nur, wo $f$ definiert ist.
- **Tests** (`analysis/tangent.test.ts`): oben die Funktion der Aufgabe, unten ihre Ableitung und die Steigung der Tangente gegen
  die numerische Ableitung, nichts außerhalb des Definitionsbereichs, rot genau dort, wo der Unterschied zu sehen ist, ein
  falsches Vorzeichen immer rot im Bild, der typische Fehler im Bild, jedes Beispiel der Lernkarten; Browser-Test in
  `e2e/derivatives.spec.ts`.

## Umkehrfunktion: so gebaut (Schritt 5a-1)

- **Tätigkeit „Funktionen“** (pink, neues Gebiet „Funktionen“ zwischen Grundlagen und Differentialrechnung, Bild: Kurve und
  Spiegelbild an der gestrichelten Winkelhalbierenden), bisher ein Baustein „Umkehrfunktion“ (Nummern `umkehr.3-4711`);
  „Definitionsbereich und Wertemenge“ und „Graph ablesen“ kommen dazu. Im Klausur-Überblick führt Aufgabe 3 mit „Bausteine
  üben“ dorthin (die Klausuraufgabe kommt mit 5a-2).
- **Funktionen als Verkettung** (`analysis/chain.ts`): von innen nach außen aus Bausteinen, die sich umkehren lassen
  ($a u + b$, $e^{u}$, $\ln u$, $\sqrt{u}$, $u^3$, $\sqrt[3]{u}$, $\frac{c}{u}$, $\frac{a u + b}{c u + d}$, $u^2$ für $u \ge 0$
  bzw. $u \le 0$). Daraus rechnet die Engine Formel, Definitions- und Wertebereich exakt (Grenzen als Zahl, $e^{r}$, $\ln r$
  oder $\pm\infty$; Stücke, auf denen alles streng monoton ist), die Richtung der Monotonie und die Umkehrfunktion von außen
  nach innen. Jede rechte Seite beim Auflösen ist ein Bruch $\frac{p t + q}{r t + s}$ mit einem Baustein $t$ in $y$, so stehen
  Ergebnisse ohne Bruch im Bruch da ($\frac{(8 - x)^2}{20}$ statt $\frac{\left(\frac{8 - x}{2}\right)^2}{5}$).
- **Stufen** (Familien in `analysis/inverseTasks.ts`): 1 lineare Funktionen (auch $a(x + m) + b$ und $\frac{ax + b}{d}$),
  Wurzeln, dritte Potenzen und dritte Wurzeln; 2 mit $e$ oder $\ln$; 3 Brüche ($\frac{c}{x - a} + b$,
  $\frac{ax + b}{cx + d}$, $\frac{c}{a + b e^{kx}}$, $\frac{c}{\sqrt{\ldots}}$, $\frac{c}{(\ldots)^3}$); 4 wie in der Klausur
  ($\frac{c}{a \pm b e^{\pm x}}$ auch mit Lücke, $\frac{c}{\ln(x + a)}$, $c \ln(a - x) + b$, $d - c e^{-kx}$, Bruch, Parabel
  mit eingeschränktem Definitionsbereich); 5 verschachtelt ($\frac{a e^{x} + b}{c e^{x} + d}$, $\ln\frac{x + a}{c(x - b)}$,
  $e^{\frac{c}{x - a}}$, $\sqrt{a \ln x + b}$, $\ln(a e^{x} + b)$, $c e^{\sqrt{x}} + b$, $\sqrt[3]{e^{x} - a}$,
  $\ln(\sqrt{x} + a)$). Keine Brüche, die sich kürzen lassen, keine Zähler oder Nenner mit lauter Minus.
- **Rechenweg** (geführt): Stufe 4 und 5 Definitionsbereich (wenn nicht $\mathbb{R}$ und nicht vorgegeben); Stufe 4
  „Umkehrbar?“ (Monotonie von innen nach außen, bei einer Polstelle auf jedem Teil, und die Werte der Teile überschneiden sich
  nicht); Stufe 3 und 4 die Wertemenge über die Ränder; dann von außen nach innen auflösen (je Baustein ein Schritt; „plus eine
  Zahl“ und Schritte mit weniger als zwei typischen Fehlern gehen im nächsten auf; ein Bruch $\frac{a u + b}{c u + d}$ in drei
  Schritten: Nenner beseitigen, sortieren und ausklammern, teilen); Stufe 5 die Wertemenge danach über die Bedingungen beim
  Auflösen; $x$ und $y$ vertauschen; Definitions- und Wertebereich der Umkehrfunktion (bis Stufe 2 nur der Teil, der nicht
  $\mathbb{R}$ ist). Die Erklärungen nennen die Bedingungen, die Grenzwerte an den Rändern und die Monotonie in Worten.
- **Frei:** $f^{-1}(x)$ eintippen (Tastatur mit $x$, Hochzahlen, Klammern, $\sqrt{\ }$, $\sqrt[3]{\ }$, $e^{\square}$, $\ln$);
  jede gleichwertige Form zählt, geprüft an Stellen aus $W_f$. Erkannt werden: $x$ und $y$ nicht vertauscht, der Kehrwert, an
  der $x$-Achse gespiegelt und jeder falsche Schritt beim Auflösen, weitergerechnet bis zum Ende.
- **Katalog der typischen Fehler** (Vorsilbe `fkt-`, 42, mit Text und Karte): Vorzeichen beim Herüberbringen, nur einen Teil
  geteilt, mal statt geteilt, Minus vor der gesuchten Größe vergessen, Zähler und Nenner vertauscht, mit dem Zähler
  malgenommen, Kehrwert einer Summe gliedweise, nur einen Summanden mit dem Nenner malgenommen, durch den Nenner geteilt,
  Klammer beim Ausklammern vergessen; Logarithmus einer Summe zerlegt, $e$ hoch einer Summe gliedweise, durch $e$ geteilt,
  mit $e$ malgenommen, $\ln\frac{a}{b}$ als $\frac{\ln a}{\ln b}$; dieselbe Rechnung statt der Umkehrung, Hochzahl als Faktor,
  Potenz oder Wurzel gliedweise, beide Vorzeichen der Wurzel behalten, falsches Vorzeichen gewählt; $x$ und $y$ nicht
  vertauscht, Umkehrfunktion mit dem Kehrwert verwechselt, an der $x$-Achse gespiegelt, Definitions- und Wertebereich nicht
  getauscht, Definitionsbereich aus der Formel; beim Definitionsbereich $\ge$ statt $>$ beim $\ln$, $>$ statt $\ge$ bei der
  Wurzel, Ungleichung falsch herum, Nennerbedingung vergessen, Nullstelle des Nenners mit falschem Vorzeichen, $e^{x} = c$
  ohne $\ln$ gelöst, Bedingung von $\ln$ oder Wurzel vergessen; bei der Wertemenge Grenzwert als Wert, ausgeschlossenen Wert
  übersehen, nur ein Teil, nur eine Grenze, falsche Seite, Definitionsbereich statt Wertemenge; bei der Monotonie falsche
  Richtung, wegen einer Asymptote bzw. des Definitionsbereichs für nicht umkehrbar gehalten, über eine Polstelle hinweg für
  monoton gehalten.
- **Lernkarten** (Ordner „Funktionen“): Umkehrfunktion, von außen nach innen auflösen, e-Funktion und Logarithmus, Wurzeln und
  Potenzen, Monotonie, Definitionsbereich, Wertemenge; Beispiele sind Aufgaben des Baukastens mit Rechenweg.
- **Intervalle** wie auf den neueren Übungsblättern mit nach außen gedrehten Klammern: $\left]0, 2\right[$,
  $\left[1, \infty\right[$, $\mathbb{R} \setminus \left\{2\right\}$, $\left]-2, \infty\right[ \setminus \left\{-1\right\}$.
- **Tests** (`analysis/inverseTasks.test.ts`, `functionEngine.test.ts`): je Stufe 200 Aufgaben; Umkehrfunktion,
  Definitions- und Wertebereich mit Kommazahlen an der angezeigten Funktion (innen und außen); jede richtige Gleichung gilt
  für die Punkte des Graphen, jede falsche verfehlt einen; Formeln lesbar, kein Bruch im Bruch; Abwechslung (100 Formen unter
  200, keine über 3 %); jeder Fehler kommt vor und steht auf einer Karte; frei: richtig auch umgeformt, typische Fehler
  erkannt. Browser-Test `e2e/functions.spec.ts`. Die unabhängige Prüfung rechnete 10 000 Aufgaben nach (Mathematik ohne
  Befund); behoben wurden falsch benannte Fehler (Nenner geteilt statt malgenommen, fehlender Teil statt fehlender Stelle),
  „mal 1“ in Tipps und die Monotonie über eine Polstelle hinweg in der Erklärung.

## Klausuraufgabe Umkehrfunktion: so gebaut (Schritt 5a-2a)

- **Aufgabe 3** (`mathExam/inverseFunction.ts`): „Gegeben ist die Funktion $f(x) = \ldots$“, Familien der Tätigkeit wie in den
  Altklausuren: $\frac{c}{a \mp b\,e^{\pm x}}$ mit und ohne Lücke, $\frac{c}{\ln(x + a)}$, $c\ln(a - x) + b$ je doppelt,
  $d - c\,e^{-kx}$, $\frac{ax + b}{cx + d}$, $e^{\frac{c}{x - a}}$, $\frac{a e^{x} + b}{c e^{x} + d}$ je einmal. Etwa die Hälfte hat
  eine Lücke im Definitionsbereich (die Falle der Klausur: ein Loch in der Wertemenge von $f^{-1}$).
- **Teile** wie in der Klausur, Fragen aus Stufe 4 der Tätigkeit, alle zuerst auf Papier: a) Definitionsbereich (fehlt bei
  $D_f = \mathbb{R}$), b) Verhalten an den Rändern, c) Monotonie und Umkehrbarkeit (neutral gefragt, sonst schieden die
  Antworten „Nein“ aus), d) Wertemenge (fehlt bei $W_f = \mathbb{R}$), e) auflösen (je ½ Punkt) und die Umkehrfunktion (Ergebnis
  des Teils, eintippen mit der Tastatur der Umkehrfunktion, geprüft wie im freien Modus; passt die Eingabe zu einer falschen
  Antwort der Frage, zählt deren Fehler), f) Definitions- und Wertebereich von $f^{-1}$, gerechnet mit den eigenen Antworten zu
  $D_f$ und $W_f$ (Folgefehler). Sonst 1 Punkt je Frage, zusammen 5,5 bis 9 Punkte.
- **Verhalten an den Rändern** (`analysis/edges.ts`): Grenzwerte exakt von innen nach außen über die Bausteine der Verkettung,
  gefragt paarweise: die äußeren Ränder ($x \to \pm\infty$ bzw. „am linken und am rechten Rand von $D_f$“, ohne die Stellen zu
  nennen) und beide Seiten einer Lücke. Antworten wie $\lim_{x \to (\ln 4)^-} f(x) = \infty,\ \lim_{x \to (\ln 4)^+} f(x) =
  -\infty$; falsche Antworten: ein typischer Fehler an einem Baustein, dann richtig weitergerechnet, an beiden Rändern zugleich
  oder an einem. Fehler aus „Grenzwerte“ (Vorzeichen am Pol, $\frac{c}{0}$ als 0, $e^{-\infty}$ als $-\infty$ oder 1, Exponent
  gegen 0, $e^0 = 0$, $\ln 1 = 1$, $\frac{\infty}{\infty} = 1$, Wachstum) und fünf neue mit Vorsilbe `fkt-edge-`: Verschiebung
  vergessen, $\ln 0^+$ als 0 oder $+\infty$, ein Minus übersehen, Richtung der e-Funktion verwechselt, $\frac{c}{\pm\infty}$ als
  unendlich. Lernkarte „Verhalten an den Rändern“. Der Lösungsweg nennt jeden Teil mit seinem Grenzwert
  („$e^{x} \to 4$, $e^{x} - 4 \to 0^{-}$, also $f(x) \to \infty$“).
- **Nebenbei in der Tätigkeit:** Lücken auch bei $e^{-x}$ (bei $-\ln c$) und mit Nenner $b\,e^{x} - a$; $\ln\frac{1}{n}$ heißt
  $-\ln n$; beim Definitionsbereich neu der Fehler „Vorzeichen“ auch bei $\ln c$, $e^{-x} = c$ ohne $\ln$ gelöst gibt $x = -c$;
  frei erkennt die App Kehrwert und Spiegelbild von $f$ jetzt auch, wenn sie nur auf $D_f$ definiert sind.
- **Tests** (`mathExam/inverseFunction.test.ts`, `analysis/edges.test.ts`): Punkte, Teile, Lesbarkeit; Gegenprobe mit Kommazahlen
  an der angezeigten Funktion (Definitionsbereich, Wertemenge innen und außen, $f^{-1}(f(x)) = x$, jeder Grenzwert an Stellen
  immer näher am Rand bzw. immer größerem $|x|$ für 12 Familien); falsche Antworten nie gleichwertig; Abwechslung; Eintippen;
  Folgefehler; Ergebnis des Teils. Die unabhängige Prüfung rechnete 12 000 Aufgaben nach (Mathematik ohne Befund); behoben
  wurden ein falsches Vorzeichen bei „Wachstum falsch verglichen“, die Frage „Zeige, dass $f$ umkehrbar ist“ (verriet „Ja“) und
  die Reihenfolge beim Erkennen eingetippter Fehler.

## Klausuraufgabe mit Parameter: so gebaut (Schritt 5a-2b)

- **Zahlen mit Parameter** (`analysis/param.ts`): Jede Zahl, die vom Parameter $p > 0$ abhängt, ist ein Bruch aus zwei
  linearen Ausdrücken, $\frac{n_0 + n_1 p}{d_0 + d_1 p}$: $a$, $-k$, $1 - a$, $\frac{a}{2}$, $\frac{3}{a}$, $\frac{a + 2}{a}$.
  Gerechnet wird über Polynome mit Kürzen; führt eine Rechnung aus dieser Form heraus ($a^2$), baut die Aufgabe eine andere
  Funktion (`ParamError`). Ein Vorzeichen zählt nur, wenn es für alle $p > 0$ gilt (`scSign`; $1 - a$ hat keins), die
  Schreibweise wählt ihr Vorzeichen frei (`scLead`). Ohne Parameter rechnet alles wie bisher mit Brüchen: Eine Momentaufnahme
  von 1980 Aufgaben (Tätigkeit, alle Stufen und Familien, Klausuraufgabe) war vor und nach dem Umbau gleich.
- **Engine** (`chain.ts`, `edges.ts`, `inverseTasks.ts`): Die Zahlen in $a u + b$, $\frac{c}{u}$ und in den rechten Seiten
  $\frac{p t + q}{r t + s}$ dürfen den Parameter enthalten (höchstens ein Baustein trägt ihn); Grenzen mit Parameter sind die
  Stellen `par` und `lnpar` (ihr Logarithmus, nur wenn das Argument für alle $p > 0$ positiv ist) in `interval.ts`, geordnet
  beim Wert `PARAM_REF` = 2,37. So gelten Rechenweg, typische Fehler, Texte und Folgefehler unverändert auch mit Parameter.
- **Gegenprobe beim Bauen** (`analysis/paramCheck.ts`): Jede Aufgabe mit Parameter rechnet die Engine für elf feste Werte
  ($\frac{1}{7}$ bis $40$, auch $1$) noch einmal ohne Parameter durch und vergleicht genau: $D_f$, $W_f$, Stücke mit Richtung,
  alle Grenzwerte an den Rändern, $f(f^{-1}(y)) = y$. So hängt der Aufbau (Lücke, Reihenfolge der Grenzen, Richtung) nie vom
  Wert ab; eine Funktion wie $\frac{2}{e^{x} + 1 - a}$ (Lücke nur für $a > 1$) kommt nicht vor.
- **Familien** (je einmal in der Liste der Klausuraufgabe, zusammen gut ein Drittel; nicht in den Stufen der Tätigkeit):
  $\frac{a}{b + c\,e^{\pm x}}\,(+\,d)$, $\frac{c}{a - b\,e^{\pm x}}$ bzw. $\frac{c}{b\,e^{\pm x} - a}\,(+\,d)$ mit Lücke bei
  $\ln\frac{a}{b}$ bzw. $-\ln\frac{a}{b}$, $c\ln(a - x) + b$ (auch $\ln(a - 2x)$, $\ln(x + a)$), $\frac{c}{\ln(x + a)}$ bzw.
  $\frac{c}{\ln(a - x)}\,(+\,d)$ mit Lücke bei $1 - a$ bzw. $a - 1$, $e^{\frac{c}{x - a}}$ (mal $m$, plus $d$) mit Lücke bei $a$,
  $d - c\,e^{-kx}$ ($d > 0$) bzw. $c\,e^{kx} + d$, $\frac{c}{b + m\,e^{\mp kx}}\,(+\,d)$.
- **Aufgabe:** „Gegeben ist für einen Parameter $a > 0$ die Funktion“, Teile wie ohne Parameter. Die Erklärungen nennen den
  Parameter dort, wo sein Vorzeichen entscheidet: „$-kx \to \infty$ (wegen $k > 0$)“, „$\frac{a}{u}$ fällt (links und rechts
  von $u = 0$, wegen $a > 0$)“, „$\frac{a}{\ldots} \to \infty$ (wegen $a > 0$)“ an einem Pol. Typische Fehler wie ohne
  Parameter, mit dem Buchstaben gerechnet (z. B. Lücke bei $-\ln a$ statt $\ln a$, bei $a - 1$ statt $1 - a$, $e^{x} = a$ ohne
  $\ln$ gelöst, mit $k$ malgenommen statt geteilt, Verschiebung um $a$ vergessen).
- **Eintippen** (`checkInverseAnswer`): Tastatur mit der Taste des Parameters neben $x$ (`KeyboardSpec.param`); eine Eingabe
  zählt nur, wenn sie für vier Werte des Parameters stimmt (je an Stellen aus $W_f$ bei diesem Wert); fehlt der Buchstabe,
  sagt die App „Die Umkehrfunktion hängt auch von $a$ ab …“; andere Buchstaben sind unlesbar.
- **Lernkarte** „Funktionen mit Parameter“ (`fkt-parameter`) bei jeder Frage einer Aufgabe mit Parameter.
- **Tests:** `param.test.ts` (Rechnen gegen Kommazahlen für viele Werte, Vorzeichen für alle $p > 0$, Schreibweise wieder
  eingelesen, ohne Parameter genau wie die Brüche), `inverseParam.test.ts` (je Familie 100 Aufgaben: Gegenprobe an der
  angezeigten Funktion für sechs Werte, die die Engine beim Bauen nicht benutzt; jede richtige rechte Seite gilt auf dem
  Graphen, jede falsche verfehlt ihn; Eintippen, auch mit einer Zahl statt des Buchstabens), `edges.test.ts` (Grenzwerte mit
  Kommazahlen für drei Werte), `inverseFunction.test.ts` (Gegenprobe für vier Werte, Anteil, Angabe, Karte, Tastatur),
  Browser-Test „Umkehrfunktion mit Parameter“ (Taste $a$, eingetippt mit dem Buchstaben). Die unabhängige Prüfung rechnete
  1103 Klausuraufgaben mit Parameter für 12 bis 20 Werte nach (Mathematik, Erklärungen und Eintippen ohne Befund); behoben wurde
  ein älterer Fehler: Die falsche Antwort „$D_{f^{-1}} = \mathbb{R}$“ hieß auch dann „Definitionsbereich aus der Formel
  bestimmt“, wenn die Formel an einer Stelle fehlt ($e^{\frac{1}{x}} - a$ bei $x = 0$); jetzt prüft ein feines Raster und
  jede Grenze von $W_f$ genau.

## Definitionsbereich und Wertemenge: so gebaut (Schritt 5a-3)

- **Baustein** `bereiche` (Code 70, Nummern `bereiche.3-4711`, `analysis/domainTasks.ts`) in der Tätigkeit „Funktionen“. 60 %
  der Aufgaben fragen nach dem Definitionsbereich (Baukasten aus Teilen mit Bedingungen), 40 % nach Definitionsbereich und
  Wertemenge (Familien der Umkehrfunktion, `buildRangeTask` in `inverseTasks.ts`).
- **Bedingungen:** Wurzel $\ge 0$, Logarithmus $> 0$, Nenner $\ne 0$, Wurzel im Nenner $> 0$, Logarithmus im Nenner $> 0$ und
  $\ne 1$, $\ln\lvert u\rvert$: $u \ne 0$. Inneres linear (sieben Formen), quadratisch mit ganzen Nullstellen ($x^2 - c^2$,
  $c^2 - x^2$, $(x - p)(x - q)$ ausmultipliziert, $x(x - p)$, mit Faktor) oder ein Bruch aus zwei linearen Termen.
- **Stufen:** 1 eine lineare Bedingung (Wurzel, Logarithmus, Nenner, auch mit $x$ oder $x^2$ davor oder daneben); 2 zwei
  Bedingungen (Summe, Produkt, Bruch, $\frac{c}{(x - p)(x - q)}$); 3 quadratisch oder Vorzeichen eines Bruchs, oft mit einer
  zweiten Bedingung; 4 wie in der Klausur: Logarithmus oder Wurzel im Nenner, Logarithmus eines Betrags, bis drei Bedingungen;
  5 verschachtelt mit e und ln ($\ln(\ln u)$, $\sqrt{\ln u}$, $\sqrt{k - \ln x}$, $\sqrt{c - e^{\pm x}}$, $\frac{c}{e^{\pm x} - d}$,
  $\ln(e^{\pm x} - c)$, $\ln(c - \sqrt{x})$), oft mit einem zweiten Teil. Wertemenge: 1 Wurzeln, 2 e-Funktion und Brüche,
  3 Brüche und $\frac{c}{a + b\,e^{kx}}$, 4 wie in der Klausuraufgabe mit den Grenzwerten an den Rändern (`edgeSteps`), 5 über die
  Umkehrfunktion (auflösen, dann: Für welche $y$ geht das?).
- **Rechenweg:** Bedingungen (eine: „Welche Bedingung?“, dann gleich $D_f$), jede Ungleichung einzeln (nur mit mindestens zwei
  typischen Fehlern, sonst steht die Lösung in der Erklärung), schneiden. Die Engine löst exakt (`analysis/signChart.ts`:
  Vorzeichenschema für Polynome bis Grad 2 und Brüche, Schnitt, Vereinigung, Lösung als Ungleichung wie „$x < -2$ oder
  $x \ge 1$“). Erklärungen nennen die Nullstellen, die Öffnung der Parabel bzw. das Vorzeichen in jedem Stück.
- **Bild „Bedingungen auf der Zahlengerade“** (`resultSets`, `ui/draw/SetLines.tsx`) beim Ergebnis und auf den Lernkarten: je
  Bedingung eine Zeile mit ihrer Lösung (blau), darunter $D_f$ in der Farbe des Gebiets; Stellen in gleichen Abständen, gefüllte
  und leere Punkte.
- **Typische Fehler** (16 neue, `DOMAIN_ERROR_IDS`): Wurzel im Nenner $\ge 0$, $\ln$ im Nenner $\ne 0$ statt $\ne 1$, Betrag
  übersehen, vereinigt statt geschnitten, falsche Art von Bedingung; Grenze mit falschem Vorzeichen, nicht durch die Zahl vor $x$
  geteilt, nur eine Nullstelle, innen und außen vertauscht, Nullstelle des Nenners mitgenommen, nur den Zähler betrachtet,
  Vorzeichen im Schema vertauscht, $\ln u > 0$ wie $u > 0$, $\ln x \le k$ ohne $e$, $\sqrt{x} > c$ ohne Quadrieren, Verschiebung
  der Werte vergessen; dazu die Fehler zum Definitionsbereich und zur Wertemenge aus 5a-1. Lernkarten „Definitionsbereich:
  Bedingungen aufschreiben und schneiden“ und „Ungleichungen lösen: linear, quadratisch, Brüche“.
- **Frei:** Aufgaben dieses Bausteins laufen im freien Modus geführt (`hasFunctionFreeTask`); Mengen eintippen ist vorgemerkt.
- **Tests** (`analysis/signChart.test.ts`, `analysis/domainTasks.test.ts`): Lösungsmengen gegen das Vorzeichen an vielen
  Stellen; je Stufe 200 Aufgaben: $D_f$ an der angezeigten Funktion (Raster, dicht an jeder Grenze, ganze Grenzen genau), jede
  Bedingung, Schnitt und Bild; jede Liste von Bedingungen nachgerechnet an ihren Formeln (die richtige beschreibt genau $D_f$,
  jede falsche eine andere Menge, an Bruch-Grenzen genau); Wertemenge an Werten der Funktion bis $10^{300}$ (Grenzen werden
  erreicht oder angenähert); Abwechslung; jeder neue Fehler kommt vor und steht auf einer Karte. Browser-Test in
  `e2e/functions.spec.ts`. Die unabhängige Prüfung rechnete 10 000 Aufgaben nach (Mathematik ohne Befund); behoben wurden
  Fehlernamen mit „Nenner“ ohne Nenner, gleichwertige „falsche“ Listen bei $\sqrt{1 - \ln x}$ und $\ln(2 - \sqrt{x})$, falsch
  benannte Fehler beim Schneiden und eine Prüfung der Wertemenge, die nichts prüfte.

## Bild Spiegeln: so gebaut (Schritt 5a-4)

- **Bild** (`analysis/mirror.ts`, Oberfläche `ui/draw/MirrorGraph.tsx`): Koordinatensystem als Quadrat mit demselben Maßstab und
  denselben Grenzen auf beiden Achsen, der Graph von $f$ blau, $D_f$ als blaugrüner Balken an der $x$-Achse, $W_f$ als oranger
  Balken an der $y$-Achse (voller Punkt: gehört dazu, leerer: nicht), Asymptoten gestrichelt, die Winkelhalbierende $y = x$
  gestrichelt und ein Punkt $P$ auf $f$. „Spiegeln“ klappt in gut zwei Sekunden eine Kopie des Graphen um die Winkelhalbierende
  wie ein Blatt Papier: Jeder Punkt wandert senkrecht über die Gerade, $P$ zu $P'$ (gestrichelter Weg, rechter Winkel). Die
  Kopie ist violett der Graph von $f^{-1}$; die Balken klappen mit und liegen danach an der anderen Achse ($D_{f^{-1}} = W_f$,
  $W_{f^{-1}} = D_f$), die Asymptoten auch. Darunter ein Satz mit beiden Bereichen. „Typischen Fehler zeigen“: rot $-f$ (an der
  $x$-Achse gespiegelt) mit Erklärung. Bei „Bewegung reduzieren“ springt das Bild gleich ans Ende.
- **Wo:** beim Ergebnis jeder Aufgabe „Umkehrfunktion“ (geführt), im freien Modus nach einer richtigen Antwort und am Ende des
  Lösungswegs, auf den Lernkarten unter dem Rechenweg. Aufgaben zur Wertemenge (5a-3) zeigen denselben Graphen mit den Balken,
  aber ohne Spiegeln, mit eigenem Maßstab auf jeder Achse und dem Satz „Der gestrichelten Linie $y = \ldots$ kommt er beliebig
  nahe, erreicht sie aber nie.“ Kein Bild bei Funktionen mit Parameter (nur in der Klausuraufgabe; der Graph hinge vom Wert ab).
- **Genau aus der Engine:** Enden der Kurve, senkrechte und waagrechte Asymptoten kommen aus den monotonen Stücken der Funktion
  (`analyze` in `chain.ts`): endlicher Rand mit endlichem Wert = Ende (voll, wenn der Rand dazugehört), Wert $\pm\infty$ =
  senkrechte Asymptote, Rand $\pm\infty$ mit endlichem Wert = waagrechte Asymptote. So erkennt das Bild auch langsames Verhalten
  wie $\ln$ am Rand (kein Ende, sondern Asymptote) oder $\frac{1}{\ln(x + 2)} \to 0$.
- **Ausschnitt:** enthält beide Achsen (für die Balken), jede Grenze von $D_f$ und $W_f$, besondere Punkte ($e^{0}$, $\ln 1$,
  Wendepunkt von $u^3$ und $\sqrt[3]{u}$, Schnitt mit der $y$-Achse, wenn nah) und wächst, bis genug Kurve zu sehen ist, die Kurve
  jeder Asymptote nahekommt (5 % des Ausschnitts) und es beim Spiegeln einen Punkt $P$ deutlich neben der Winkelhalbierenden und
  den Achsen gibt. Bei der Wertemenge wächst nur die $x$-Richtung; die Höhe folgt den Grenzen von $W_f$ und den Werten der Kurve
  (nicht dicht an einem Pol).
- **Tests** (`analysis/mirror.test.ts`): je Stufe 80 Aufgaben zur Umkehrfunktion und 40 zur Wertemenge (vor dem Pull Request
  einmal mit 300): Kurve auf $f$ und nur über $D_f$, Werte in $W_f$, dicht genug und lang genug; jeder Punkt $(a \mid b)$ wird
  zu $(b \mid a)$ auf der Umkehrfunktion der Aufgabe; Balken decken genau $D_f$ bzw. $W_f$ mit den richtigen Enden; Asymptoten
  numerisch (Pol: $f$ ändert sich beim Annähern immer weiter; waagrecht: Grenze von $W_f$, die nicht angenommen wird); Enden
  der Kurve (voll genau dann, wenn der Rand dazugehört, Grenzwert wird angenähert und nicht angenommen); $P$ auf $f$, $P'$ auf
  $f^{-1}$; der Fehler ist $-f$; Sätze lesbar; jedes Beispiel der Lernkarten. Browser-Tests in `e2e/functions.spec.ts`. Die
  unabhängige Prüfung rechnete 5000 Aufgaben zur Umkehrfunktion und 3000 zur Wertemenge nach (Enden, Asymptoten, Balken,
  Spiegelbild und Sätze ohne Befund); behoben wurden ein ganzer Ast außerhalb des Bildes (etwa 2 % der Aufgaben auf Stufe 4 und
  5, z. B. $-\frac{2}{\ln(3x - 4)}$) und Kurven, die bei $\ln$ mitten im Bild bzw. bei $\frac{1}{\ln}$ vor dem leeren Punkt
  endeten (Kommazahlen kommen nicht nah genug an den Rand: jetzt bis zur letzten Stelle davor, dann senkrecht bis zum Grenzwert
  bzw. über den Bildrand). Tests prüfen jetzt jedes Stück von $D_f$ und das Ende an jeder Asymptote und jedem leeren Punkt.

## Graph ablesen: so gebaut (Schritt 5b-1)

- **Baustein** `ablesen` (Code 71, Nummern `ablesen.3-4711`, `analysis/waveTasks.ts`) in der Tätigkeit „Funktionen“. Der Graph
  ist die Aufgabe (`GuidedTaskBase.graph`, unter dem Arbeitsauftrag); oben steht die gesuchte Form, z. B.
  $f(x) = A\cos(\omega x + \varphi) + b$, darunter $A > 0$, $\omega > 0$, $-\pi < \varphi \le \pi$.
- **Werte exakt** als Bruch mal $\pi^{-1}$, $\pi^0$ oder $\pi^1$ (`PV`). Schwingung: $\omega$ aus einer Liste (Stufe 1: $1, 2,
  \frac{1}{2}$; sonst bis $4$ und Brüche wie $\frac{2}{3}$, $\frac{4}{3}$), $\varphi = \frac{2\pi j}{k}$ mit $k$ Kästchen je Periode
  (Stufe 1 und 2: 4 oder 8, sonst auch 6 und 12). Ein Kästchen ist $\frac{T}{k}$ breit: So liegen Hochpunkt bzw. steigender
  Durchgang $x_0 = -\frac{\varphi}{\omega}$ und $x_0 + T$ immer auf dem Gitter. In etwa jeder vierten Aufgabe ab Stufe 2 ist die
  $x$-Achse ganzzahlig und $\omega$ enthält $\pi$ (z. B. $\omega = \frac{\pi}{4}$, $T = 8$). Ruhelage und Amplitude ganz oder halb
  ($b = 0$ öfter: Falle der Klausur), $y$-Gitter 1 oder $\frac{1}{2}$. Arkustangens: $r \in \{\frac{1}{2}, 1, \frac{3}{2}, 2\}$
  (Stufe 4 und 5 auch negativ), $a$ ganz und nicht 0, $b = \frac{m\pi}{4}$; $y$-Gitter $\frac{\pi}{4}$, Asymptoten gestrichelt.
- **Stufen:** 1 Ruhelage und/oder Amplitude; 2 Periode und Kreisfrequenz (manchmal mit Ruhelage oder Amplitude davor); 3
  Kreisfrequenz, Laufzeitdifferenz, Phasenwinkel bzw. Arkustangens: $b$ und $a$; 4 wie in der Klausur alle sechs Werte bzw.
  $b$, $r$, $a$; 5 dazu Sinus- und Kosinusform ineinander ($\psi$, die Hälfte in Sinusform gegeben), die Periode aus einer halben
  Periode, bzw. Arkustangens mit der ganzen Funktion zum Auswählen. Arkustangens ab Stufe 3 in etwa 30 % der Aufgaben, Sinusform
  in etwa einem Viertel (Stufe 5 die Hälfte). Art und Schritte stehen je Nummer vorab fest.
- **Rechenweg:** je Wert ein Schritt mit Erklärung aus den Zahlen am Graphen ($y_{\max}$, $y_{\min}$, Lage zweier Hochpunkte bzw.
  steigender Durchgänge, $\omega = \frac{2\pi}{T}$, $\frac{\varphi}{\omega} = -x_0$ mit $-\frac{T}{2} \le x_0 < \frac{T}{2}$,
  $\varphi = \omega \cdot \frac{\varphi}{\omega}$, $\sin u = \cos\left(u - \frac{\pi}{2}\right)$ mit Umrechnen in $]-\pi, \pi]$;
  Asymptoten, Mitte, $\lvert r\rvert \cdot \pi$ = Abstand, Wendepunkt $(a \mid b)$). Höhen mit Dezimalkomma wie an der Achse.
- **Bild:** `FunctionGraph` mit festen Gitterlinien `GraphFigure.ticks` (Zahlen als KaTeX, Vielfache von $\pi$ als kleine Brüche,
  an jeder m-ten Linie, mindestens 40 Bildpunkte auseinander) und Satz „Ein Kästchen ist … breit, … hoch.“ Beim Ergebnis
  (`resultGraph`, auch im freien Modus und auf den Lernkarten): Ruhelage gestrichelt, Amplitude orange am rechten Hochpunkt,
  Periode violett von Tiefpunkt zu Tiefpunkt (sonst Hochpunkt zu Hochpunkt), Ablesepunkt mit gestrichelter Senkrechten und die
  Verschiebung $\frac{\varphi}{\omega}$ auf der Ruhelage; beim Arkustangens Wendepunkt und $\lvert r\rvert\pi$. Linien können ihren
  Namen an einer festen Stelle tragen (`GraphLine.labelAt`).
- **Frei:** je gefragtem Wert ein Kästchen (`waveFree.ts`, Tastatur der Grenzwerte mit $\pi$ und Brüchen); gleichwertig bis auf
  Vielfache von $T$ bzw. $2\pi$; Folgefehler zählen nicht doppelt ($\omega$ zur eigenen Periode, $\varphi$ zu eigener
  Laufzeitdifferenz, $\psi$ zum eigenen $\varphi$); typischer Fehler am ersten falschen Wert; gerundete Werte: „Gib den Wert genau
  an“.
- **Typische Fehler** (27, `fkt-gr-…`, `GRAPH_ERROR_IDS`): Ruhelage bei 0, halber Abstand statt Mitte, Hoch- oder Tiefpunkt als
  Ruhelage; Amplitude bis zur $x$-Achse, ganzer Abstand, Ruhelage als Amplitude, negative Amplitude; halbe, doppelte und
  Viertelperiode; $\omega = \frac{T}{2\pi}$, $\frac{1}{T}$, $\frac{\pi}{T}$; falsche Richtung, Tiefpunkt statt Hochpunkt, Bezugspunkt
  von Sinus und Kosinus verwechselt, um $\varphi$ statt $\frac{\varphi}{\omega}$ verschoben, geteilt statt malgenommen, Wechsel
  Sinus/Kosinus in die falsche Richtung oder ohne Änderung; Arkustangens: Asymptote statt Mitte, nicht durch $\pi$ bzw. durch
  $\frac{\pi}{2}$ geteilt, Vorzeichen von $r$, Vorzeichen von $a$, $a$ und $b$ vertauscht, Verschiebung übersehen. Lernkarten
  „Schwingung ablesen: Ruhelage, Amplitude, Periode“, „Laufzeitdifferenz und Phasenwinkel“, „Arkustangens-Graph ablesen“.
- **Tests** (`analysis/waveTasks.test.ts`): je Stufe 200 Aufgaben; Formel des Ergebnisses gleich den Daten, Kurve im Bild auf ihr;
  jede richtige Antwort aus ihrem LaTeX gelesen und an der Kurve geprüft (höchster und tiefster Wert verfeinert, kleinste Periode,
  Hochpunkt bzw. steigender Durchgang, $\varphi$ und $\psi$ durch Vergleich der ganzen Kurve, Asymptoten als Grenzwerte,
  Symmetrie um den Wendepunkt), jede falsche passt nicht; Gitter, Zahlen an den Achsen und Ablesepunkte; Texte; Abwechslung;
  Fehler und Karten; freier Modus mit Fehlern, Folgefehlern und Runden. Browser-Tests in `e2e/functions.spec.ts`. Die
  unabhängige Prüfung rechnete 20 000 Aufgaben nach (Werte, falsche Antworten, Gitter, Zahlen in den Erklärungen und der freie
  Modus ohne Befund); behoben wurden ein falscher Satz beim Wechsel vom Kosinus zum Sinus, die kurze Erklärung zu $\psi$ ohne das
  Umrechnen um $2\pi$, die fehlende Periode im Ergebnis-Bild vieler Sinus-Aufgaben und die Amplitude am Bildrand.

## Klausuraufgabe Graph ablesen: so gebaut (Schritt 5b-2a)

- **Aufgabe 2** (`mathExam/graphReading.ts`, Titel „Graph ablesen“): Der Graph steht auf dem Aufgabenblatt (`ExamTask.graph`, nach
  der Abgabe `resultGraph` mit den Maßen; Oberfläche `TaskGiven` in `ui/exam/ExamParts.tsx`, auch in der Probeklausur). Art einmal
  je Nummer aus `GRAPH_EXAM_KINDS`: sechsmal Kosinus mit vorgegebener Form, je einmal Sinus ohne Form und Arkustangens (in den
  Altklausuren 10 : 1 : 1, hier etwas öfter, damit die seltenen Arten beim Üben vorkommen). Zahlen wie in Stufe 4 der Tätigkeit
  (`buildWaveWith` mit fester Art und festen Schritten), auch mit ganzzahliger $x$-Achse; Ruhelage 0 in etwa 18 % (Falle der Klausur).
- **Teile:** Kosinus a) $b$, $A$ (je ½), b) $T$ (1), $\omega$ (½), c) $\frac{\varphi}{\omega}$ (1), $\varphi$ (½), 4 Punkte; Sinus ohne
  Form dieselben Fragen, c) heißt „Gib eine Funktionsgleichung von $f$ an.“ (die Frage zur Laufzeitdifferenz nennt die Sinusform)
  und endet mit $f(x)$ (1 Punkt, `final`), 5 Punkte; Arkustangens ein Teil mit $b$, $r$, $a$ (je 1), 3 Punkte. Alles zuerst auf
  Papier, der Hinweis „Begründe jeden Wert am Graphen.“ steht auf dem Blatt; der Lösungsweg begründet am Graphen.
- **Eintippen:** jeder Wert in einem Kästchen (Tastatur der Grenzwerte), geprüft wie im freien Modus der Tätigkeit
  (`checkWaveEntries`: bis auf Vielfache von $T$ bzw. $2\pi$, typische Fehler, gerundet „Gib den Wert genau an“); die
  Funktionsgleichung mit der Tastatur des Ableitens mit $\pi$ (`checkWaveFunction`: dieselbe Kurve an 25 Stellen über zwei
  Perioden, auch als Kosinus; falsche Gleichungen aus typischen Fehlern werden erkannt).
- **Folgefehler:** $\omega$ zur eigenen Periode, $\varphi$ zu eigener Laufzeitdifferenz und Kreisfrequenz (in $]-\pi, \pi]$
  gebracht), $f(x)$ zu den eigenen Werten; mit Lösungsweg „Mit deiner Periode …“ bzw. „Mit deinen Werten …“. Eingetippte Werte
  zählen als Bruch mal $\pi^{-1}$, $\pi^0$ oder $\pi^1$ (`pvOf`); führt eine Rechnung aus diesen Werten hinaus (z. B. $\pi^2$),
  rechnet die Frage ohne Folgefehler.
- **Tests** (`mathExam/graphReading.test.ts`): Punkte, Teile, Lesbarkeit, Karten; Gegenprobe am gezeichneten Graphen (die richtigen
  Werte ergeben eine Formel durch alle Punkte, jede falsche Antwort nicht, auch die falschen Funktionsgleichungen); Anteile der
  Arten, Falle Ruhelage 0; Eintippen (mit $\pi$, Funktionsgleichung als Kosinus, Fehler erkannt, gerundet falsch); Folgefehler
  gewählt und eingetippt; nach einem Fehler ist keine andere Antwort gleichwertig zur erwarteten; keine Frage zeigt eine frühere
  Antwort; Abwechslung. Browser-Test „Graph ablesen“ in `e2e/math-exam.spec.ts`. Die unabhängige Prüfung las 2500 Aufgaben selbst
  am gezeichneten Graphen ab (Werte, Gitter, Bild nach der Abgabe ohne Befund) und probierte über 70 000 Schreibweisen und Wege mit
  Folgefehlern; behoben wurden: Nach einem Fehler konnte eine falsche Antwort gleichwertig zur erwarteten sein (gewählt keine
  Punkte, eingetippt volle; jetzt fällt sie weg und die erwartete steht an ihrer Stelle), und ein weitergerechneter Phasenwinkel
  ohne $\pi$ stand nicht in $]-\pi, \pi]$ (jetzt z. B. $\varphi = \frac{16}{\pi} - 2\pi$).

## Exponentialfunktion ablesen: so gebaut (Schritt 5b-2b)

- **Neue Art** `exp` im Baustein „Graph ablesen“ (`analysis/waveTasks.ts`, `buildExp`): $f(x) = r \cdot 2^{ax} + b$ mit
  $\lvert a\rvert \in \{1, 2, \frac{1}{2}, \frac{1}{3}\}$ (wachsend oder fallend je zur Hälfte), $\lvert r\rvert \in \{1, 2, 3, \frac{1}{2},
  \frac{3}{2}\}$ (negativ: Stufe 4 in einem Viertel, Stufe 5 in der Hälfte), $b \ne 0$ ganz oder halb (die Asymptote liegt nie auf
  der $x$-Achse, damit die Falle „$b = 0$“ immer eine ist). Stufe 3 bleibt unverändert; Stufe 4 und 5: Arkustangens 25 %,
  Exponentialfunktion 20 %, sonst Schwingungen.
- **Bild:** Kästchen auf der $x$-Achse so breit, dass $x = \frac{1}{a}$ auf dem Gitter liegt ($\frac{1}{2}$ bei $\lvert a\rvert = 2$, sonst 1), auf
  der flachen Seite gut vier Abstände $\frac{1}{a}$, auf der steilen gut zwei; Höhe bis zum dreifachen Abstand $r$, $y$-Gitter 1 oder
  $\frac{1}{2}$, Asymptote gestrichelt. Beim Ergebnis: Asymptote mit $b$, orange $r$ bei $x = 0$ und $2r$ bei $x = \frac{1}{a}$, violett die
  Strecke $\frac{1}{a}$, beide Ablesepunkte rot.
- **Schritte:** `asymptote` ($b$; falsch: 0, $f(0)$, $r$), `startwert` ($r = f(0) - b$; falsch: $f(0)$, $-r$, $b$), `verdopplung`
  ($a = \frac{1}{x_1}$, wo der Abstand zur Asymptote doppelt so groß ist wie bei 0; falsch: $-a$, $\frac{1}{a}$, $2^{a}$ bei ganzem $a$,
  „$f$ verdoppelt“ statt des Abstands, wenn das auf dem Gitter liegt), Stufe 5 `exponent` ($k = a \ln 2$; falsch: $a$, $\frac{a}{\ln 2}$,
  $\frac{\ln 2}{a}$) und `eform` (Gleichung $c\,e^{kx} + d$ wählen). Werte mit $\ln 2$: `PV` hat seit diesem Schritt eine Potenz von
  $\ln 2$ (−1, 0, 1); $kx$ wird als $x\ln 2$ bzw. $\frac{\ln 2}{3}x$ geschrieben (nie `\ln 2 x`, das hieße $\ln(2x)$).
- **Frei:** Kästchen $b$, $r$, $a$ (Stufe 5 auch $k$), Folgefehler $r$ zur eigenen Asymptote und $k$ zum eigenen $a$.
- **Typische Fehler** (12, `fkt-gr-ex-…`, zusammen 39 in `GRAPH_ERROR_IDS`), Lernkarte `fkt-exp-graph` „Exponentialfunktion ablesen
  und umrechnen“ mit zwei Beispielen.
- **Klausuraufgabe 2** (`mathExam/graphReading.ts`): Art `exp` einmal unter neun (in den Altklausuren einmal unter 13); a) $b$, $r$, $a$
  (je 1 Punkt, $r$ mit Folgefehler zur eigenen Asymptote), b) $k$ (1, Folgefehler zum eigenen $a$) und die Gleichung in e-Form (1,
  `final`, aus den eigenen Werten). Eintippen: jede Schreibweise derselben Kurve, aber noch mit der Basis 2 nur „nicht fertig“
  (`checkExpFunction`, halbe Punkte).
- **Tests:** `analysis/waveTasks.test.ts` (Gegenprobe an der Kurve: $b$ als Grenzwert auf der flachen Seite, $r = f(0) - b$, der Abstand
  verdoppelt sich bei $\frac{1}{a}$ und vervierfacht sich bei $\frac{2}{a}$, $e^{kx}$ gleich $2^{ax}$, falsche Antworten passen nicht; Gitter,
  Ergebnis-Bild, Folgefehler, Schreibweisen mit $\ln 2$), `mathExam/graphReading.test.ts` (Gegenprobe an den gezeichneten Punkten in
  beiden Formen, Folgefehler gewählt und eingetippt, Basis 2 nicht fertig), Browser-Tests in `e2e/functions.spec.ts` und
  `e2e/math-exam.spec.ts`. Die unabhängige Prüfung rechnete 6000 Aufgaben der Tätigkeit, 6000 im freien Modus und 460
  Klausuraufgaben mit allen Wahlen nach (Werte, falsche Antworten, Gitter, Bilder, Erklärungen und Folgefehler ohne Befund);
  behoben wurden: Die Gleichung mit der Basis 2 gab in der Klausur 0 statt halbe Punkte, der Text zu „Faktor pro Einheit“
  nannte bei $\lvert a\rvert = 1$ das Ergebnis, zwei Fehlertexte galten nur für wachsende Graphen, eigene Werte mit $\ln 2$ als
  Faktor oder Summand gingen in der Gleichung verloren, und der Satz unter dem Bild nannte bei $a < 0$ eine negative Strecke.

## Bild Kurve aufbauen: so gebaut (Schritt 5b-3)

- **Ein Bild:** kein zweites Bild, sondern der Knopf „Kurve aufbauen“ im Ergebnis-Bild mit den Maßen (`GraphFigure.build`,
  Oberfläche `FunctionGraph`), also überall, wo es das Ergebnis-Bild einer Schwingung gibt: geführt, frei nach „Richtig!“ und am
  Ende des Lösungswegs, auf den Lernkarten und nach der Abgabe der Klausuraufgabe „Graph ablesen“. Nur bei Schwingungen; der
  Sinus baut aus $\sin x$ auf (die Aufgabe nennt die Sinusform), Arkustangens und $r \cdot 2^{ax} + b$ ohne Aufbau.
- **Stufen** (`oscBuild` in `analysis/waveTasks.ts`): Start $\cos x$ (Amplitude 1, Periode $2\pi$), dann in $y$-Richtung mit dem
  Faktor $A$ strecken bzw. stauchen, in $x$-Richtung mit dem Faktor $\frac{1}{\omega}$ stauchen bzw. strecken (mit der neuen Periode),
  um $\frac{\varphi}{\omega}$ nach links bzw. rechts verschieben ($A\cos\left(\omega\left(x + \frac{\varphi}{\omega}\right)\right) =
  A\cos(\omega x + \varphi)$), um $b$ nach oben bzw. unten verschieben. Erst stauchen, dann verschieben: Nur so ist die Verschiebung
  $\frac{\varphi}{\omega}$. Stufen, die nichts ändern ($A = 1$, $\omega = 1$, $\varphi = 0$, $b = 0$), fallen weg; ist $f$ schon $\cos x$
  bzw. $\sin x$, gibt es keinen Knopf. Je Stufe Überschrift, Satz mit Zahlen und die Formel $y = \ldots$ (alles aus den exakten
  Werten), Hilfslinien: Amplitude orange an einem Hochpunkt, Periode violett von Hochpunkt zu Hochpunkt (sonst Tiefpunkt), die
  Verschiebung vom Hochpunkt bzw. steigenden Durchgang bei $x = 0$ zu $x = -\frac{\varphi}{\omega}$, die Ruhelage gestrichelt.
- **Ablauf** (`ui/draw/buildTimeline.ts`): Maße weg, der Ausschnitt wächst in 0,5 s auf die Höhe aller Stufen ($\cos x$ reicht von
  $-1$ bis $1$; eigenes Gitter `build.ticks`), dann je Stufe 1,3 s Übergang (nur ein Wert wandert, $\omega$ auf der
  Logarithmus-Skala; die Kurven rechnet `buildSegments` in `analysis/graph.ts`) und 1 s Halt mit den Hilfslinien; blass gestrichelt
  das Ziel. Unter dem Bild wächst die Liste der Stufen (die gerade entstehende hervorgehoben) und bleibt nach dem Ende stehen;
  Ausschnitt und Maße sind dann wieder wie vorher. Bei „Bewegung reduzieren“ gleich die ganze Liste ohne Animation.
- **Typischer Fehler** (`oscMistake`): rot $A\cos(\omega(x + \varphi)) + b$, die rote Strecke $\varphi$ von $x = 0$ zum verschobenen
  Hochpunkt (beim Sinus auf der Ruhelage, wenn dort nicht schon $\frac{\varphi}{\omega}$ liegt), der Satz mit beiden Verschiebungen,
  der roten Gleichung (bei $\pi$ in $\omega$ nur in der Form mit Klammer, sonst stünde $\pi^2$ da) und der richtigen. Nur, wenn man
  den Unterschied sieht: $\varphi \ne 0$, $\omega \ne 1$ und die rote Kurve um mindestens ein Achtel Periode versetzt (etwa die
  Hälfte der Aufgaben). Drückt man ihn während des Aufbaus, springt der Aufbau ans Ende.
- **Tests:** `analysis/waveBuild.test.ts` (je Stufe 200 Aufgaben: jede Stufe aus ihrem LaTeX gelesen gleich $A\,g(\omega(x + s)) + b$,
  selbst gerechnet; letzte Stufe = Funktion der Aufgabe; je Stufe genau ein Wert anders, Reihenfolge; Richtungswörter, Faktoren,
  Periode, Verschiebung und Ruhelage in den Sätzen; Hilfslinien auf der Kurve und im Bild; jede Stufe ganz im Ausschnitt; Werte
  zwischen den Stufen; der Fehler ist die rote Kurve, deutlich anders, mit richtigen Sätzen, und fehlt nur, wo er kaum zu sehen
  wäre), `ui/draw/buildTimeline.test.ts` (Ablauf stetig, jede Stufe gehalten), `mathExam/graphReading.test.ts` (Klausuraufgabe),
  Browser-Tests in `e2e/functions.spec.ts` (Aufbau, Fehler während des Aufbaus, ganz abspielen, „Bewegung reduzieren“). Die unabhängige Prüfung rechnete 10 000 Aufgaben nach (7598 mit Aufbau, 3637 mit Fehler: Stufen, Formeln, Richtungswörter, Zahlen, Hilfslinien, Ausschnitt, Gitter, Werte zwischen den Stufen, rote Kurve und Sätze ohne Befund); in 0,5 % der Aufgaben fehlt die Hilfslinie der Amplitude, weil der Hochpunkt von $A\cos x$ bzw. $A\sin x$ außerhalb des schmalen Bildes liegt (Satz und Formel stehen trotzdem da).

## Terme umformen mit Bausteinen: so gebaut (Schritt 5c-1)

- **Neue Namen** (nur Titel, Texte, Doku und Browser-Tests; die Ids bleiben, damit Fortschritt und Auswahl auf dem Gerät
  bleiben): Gebiet „Grundlagen“ → „Algebra“ (`grundlagen`), „Vektoren und Matrizen“ → „Lineare Algebra und analytische
  Geometrie“ (`lineare-algebra`), Tätigkeit „Vereinfachen“ → „Terme umformen“ (`brueche`), „Gleichungen umstellen“ →
  „Gleichungen lösen“ (`umstellen`), ebenso die Ordner der Lernkarten. Die Gruppe „Grundlagen“ auf der Seite „Gleichungen lösen“
  bleibt bis M14.
- **15 Bausteine** in vier Gruppen (Tabelle „Vereinfachen“ in docs/PLAN-M6.md): Zahlen (Zahlenbrüche), Terme (Buchstaben in
  Produkten, Ausklammern und binomische Formeln, Zerlegen, Doppelbrüche, Dritte Potenzen), Funktionen (Wurzeln, e-Funktion und
  Logarithmus, Winkel- und Hyperbelfunktionen), Aus späteren Kapiteln (Partialbruchzerlegung, Differenzenquotienten, Grenzwerte,
  Teleskopsummen, komplexe Zahlen). „Gesetze“ (Potenz-, Wurzel-, Logarithmengesetze) kommt mit 5c-2 und 5c-3.
- **Zuordnung an der Aufgabe** (`tasks/fractionBlocks.ts`, wie beim Umstellen): Vorlagen der Stufe 5 mit eigenem Stoff haben
  ihren Baustein, was erst beim Lösen entsteht, gehört dazu (beim Grenzwert zerlegen und kürzen). Alle anderen Aufgaben haben
  genau einen von Zahlenbrüche, Buchstaben in Produkten, Ausklammern und binomische Formeln, Zerlegen: den höchsten, den ein
  Zähler oder Nenner verlangt (Zerlegen, wenn die Zerlegung mehr als ein Ausklammern oder eine binomische Formel braucht). Dazu
  „Doppelbrüche“, wenn ein Bruch in einem Bruch steht, „Dritte Potenzen“ bei einer Summe oder Differenz zweier dritter Potenzen
  (in der Leiter wie eine binomische Formel) und die Funktionen, die in der Aufgabe stehen.
- **Verzeichnis** wie beim Umstellen: `scripts/fraction-index.ts` (gut eine Minute) schreibt für die Nummern 1 bis 2000 (Stufen
  1 bis 3), 3000 (Stufe 4) und 10 000 (Stufe 5) die Bausteine (`fractionIndex.ts`) und die Kombinationen (`fractionCombos.ts`, 2,
  2, 1, 11 und 38 je Stufe) für die Seiten ohne Engine. Ziehen (`fractionPick.ts`): Passt jede Kombination der Stufe zur Auswahl,
  eine beliebige Nummer wie bisher (mit Probe); sonst eine Nummer aus dem Verzeichnis, jede gleich oft, damit die Mischung der
  Vorlagen bleibt.
- **Stufen** bringen vorerst weiter ihren Stoff (1 Zahlenbrüche, 2 Buchstaben in Produkten, 3 Summen, 4 Zerlegen, 5 alles) und
  heißen kurz danach („Zahlen“, „Produkte“, „Summen“, „Zerlegen“, „Profi“). Ein Baustein, den es in der Stufe nicht gibt, steht
  blass mit „erst ab Stufe 4“; „Stufe 4 wählen“ springt hin.
- **Grenzen:** Kreuzt man nur einen Baustein aus Stufe 5 an, sind die Aufgaben wenig abwechslungsreich, weil diese Vorlagen für
  die Mischung der Stufe gebaut sind (unter 200 Aufgaben: Differenzenquotienten allein 2 Formen, Hyperbelfunktionen 12,
  Winkelfunktionen 28, Teleskopsummen 30, e-Funktion und Logarithmus 62; die Bausteine der Terme 155 bis 200). Der Test hält die
  heutigen Zahlen als Untergrenze fest. Abhilfe: eigene Aufgaben je Baustein in allen Stufen (wie M6 Schritt 4 beim Umstellen),
  dann auch Stufen nach Verschachtelung; vorgemerkt nach den Klausuren (M14).
- **Tests:** `tasks/fractionBlocks.test.ts` (Beispiele je Regel, an 750 erzeugten Aufgaben Bausteine gegen den Inhalt, Verzeichnis
  vollständig und aktuell, Ziehen nur mit angekreuzten Bausteinen, Abwechslung je Baustein allein), Browser-Test
  `e2e/fraction-blocks.spec.ts` (neue Namen, Gruppen, „nur Zerlegen“ mit „Stufe 4 wählen“, Stufe 5 mit zwei Funktionen).
- **Nach der unabhängigen Prüfung** (alle Nummern des Verzeichnisses und je Stufe 3000 weitere nachgerechnet, 10 151 Ziehungen zu
  zufälligen Auswahlen: nie ein nicht angekreuzter Baustein, Oberfläche und Engine einig): In gemischten Aufgaben der Stufe 5 fehlte
  „Dritte Potenzen“ bei Nennern wie $x^3 - 27$ (180 von 10 000 Nummern standen nur unter „Zerlegen“); jetzt erkannt und im Test.
  Adressen mit Baustein wie „hyperbel.4-3“ öffnen bei Terme umformen keine Aufgabe mehr (`plainNumbers`).

## Potenzgesetze: so gebaut (Schritt 5c-2a)

- **Baustein** „Potenzgesetze“ (Id `potenzgesetze`, Code 82) in der neuen Gruppe „Gesetze“ von „Terme umformen“, in jeder Stufe allein
  spielbar. Eigene Engine `src/engine/powers/`; Nummern mit Baustein („potenzgesetze.2-4711“), alle anderen Nummern rechnet weiter
  die Bruch-Engine. Mit anderen Bausteinen angekreuzt kommt er etwa so oft wie einer von ihnen dran.
- **Stufen** wie die Kurznamen: 1 Zahlen (Potenzen einer Zahl, Zahlen als Potenzen derselben Primzahl wie $\frac{16^{-4} \cdot
  32^{2}}{8^{-3}}$, gleiche Hochzahl $2^{3} \cdot 5^{3}$, negative Basen und $-3^{2}$, Hochzahl 0; „Berechne ohne Taschenrechner“), 2
  Produkte (Buchstaben mit Zahlen, negative Hochzahlen, eine Klammer wie $\left(2x^{2}y^{-1}\right)^{3}$), 3 Summen ($n$ in der
  Hochzahl, $(x + 1)$ als Basis, Brüche in Klammern, zwei Klammern), 4 Zerlegen (in Summen die kleinste Potenz ausklammern, dann
  kürzen: $\frac{3^{n + 1} - 3^{n - 1}}{6 \cdot 3^{n - 1}}$, $\frac{x^{n + 3} + x^{n + 2}}{x^{2} + x^{3}}$), 5 Profi (Klammer in Klammer,
  Zahlen und $n$ zusammen, Ausklammern mit Klammer im Nenner).
- **Rechenweg** (`powers/solve.ts`), immer in dieser Reihenfolge: ausklammern, Klammern von innen nach außen auflösen, Zahlen als Potenzen
  derselben Primzahl, je Basis zusammenfassen (gleiche Klammern oben und unten kürzen), Ergebnis (Zahlen ausrechnen und kürzen,
  negative Hochzahlen in den Nenner, Hochzahl 0 weg). Gleiche Hochzahl hat einen eigenen ersten Schritt. Jede falsche Antwort ist ein
  typischer Fehler an genau dieser Stelle, der ganze Term danach liegt bei (`whole`), damit der freie Modus den Fehler auch weitergerechnet
  erkennt.
- **Freier Modus** (`powers/free.ts`): Ergebnis eintippen, Tastatur mit den Buchstaben der Aufgabe und $n$; fertig wie in
  docs/ENTSCHEIDUNGEN.md (19.11.2026).
- **Lernkarten** (`explain/powerCards.ts`): „Potenzen mit gleicher Basis“, „Klammern mit Hochzahl“, „Negative Hochzahl und Hochzahl 0“,
  „Zahlen als Potenzen, gleiche Hochzahl“, „Summen von Potenzen: ausklammern“; Beispiele sind Aufgaben des Baukastens.
- **Typische Fehler** (Katalog, `powers/errorRules.ts`, je mit eigener Erklärung):

  | Id | Fehler | Beispiel |
  | --- | --- | --- |
  | `pot-klammer-zahl` | Zahl in der Klammer nicht potenziert | $\left(2a^{3}\right)^{2} = 2a^{6}$ |
  | `pot-klammer-zahl-mal` | Zahl in der Klammer mit der Hochzahl malgenommen | $\left(3a\right)^{4} = 12a^{4}$ |
  | `pot-klammer-addiert` | Hochzahlen addiert statt malgenommen | $\left(a^{3}\right)^{2} = a^{5}$ |
  | `pot-klammer-hoch-hoch` | Hochzahlen potenziert statt malgenommen | $\left(a^{3}\right)^{2} = a^{9}$ |
  | `pot-klammer-teil` | nur den ersten Faktor potenziert | $\left(a^{2}b\right)^{3} = a^{6}b$ |
  | `pot-klammer-nenner` | Nenner in der Klammer nicht potenziert | $\left(\frac{a^{2}}{b}\right)^{3} = \frac{a^{6}}{b}$ |
  | `pot-klammer-minus` | Vorzeichen beim Malnehmen der Hochzahlen falsch | $\left(a^{-2}\right)^{-3} = a^{-6}$ |
  | `pot-zahl-basis` | Zahl durch die Primzahl ersetzt, Hochzahl vergessen | $4^{3} = 2^{3}$ |
  | `pot-mal-statt-plus` | gleiche Basen: Hochzahlen malgenommen | $a^{3} \cdot a^{4} = a^{12}$ |
  | `pot-basen-mal` | Basen malgenommen, Hochzahlen addiert | $2^{3} \cdot 2^{4} = 4^{7}$ |
  | `pot-geteilt-statt-minus` | Hochzahlen geteilt statt abgezogen | $\frac{a^{6}}{a^{2}} = a^{3}$ |
  | `pot-nenner-plus` | Hochzahl aus dem Nenner addiert | $\frac{a^{5}}{a^{2}} = a^{7}$ |
  | `pot-minus-uebersehen` | Minus einer negativen Hochzahl übersehen | $a^{5} \cdot a^{-2} = a^{7}$ |
  | `pot-falsch-herum` | unten minus oben | $\frac{a^{2}}{a^{5}} = a^{3}$ |
  | `pot-minus-klammer` | Hochzahl wie $n - 1$ nicht ganz abgezogen | $\frac{a^{2n}}{a^{n - 1}} = a^{n - 1}$ |
  | `pot-negativ-minus` | negative Hochzahl als Minus gelesen | $2^{-3} = -8$ |
  | `pot-negativ-zahl` | Zahl davor mit in den Nenner | $3a^{-2} = \frac{1}{3a^{2}}$ |
  | `pot-negativ-bleibt` | im Nenner das Minus behalten | $a^{-4} = \frac{1}{a^{-4}}$ |
  | `pot-null-null` | Hochzahl 0 ergibt 0 | $a^{0} = 0$ |
  | `pot-null-basis` | Hochzahl 0 ergibt die Basis | $a^{0} = a$ |
  | `pot-mal-hoch` | Basis mal Hochzahl | $2^{5} = 10$ |
  | `pot-verzaehlt` | einen Faktor zu wenig gezählt | $2^{5} = 16$ |
  | `pot-vorzeichen-basis` | $-a^{n}$ mit $(-a)^{n}$ verwechselt | $-3^{2} = 9$ |
  | `pot-gleiche-hoch-plus` | gleiche Hochzahl: Hochzahlen addiert | $2^{3} \cdot 5^{3} = 10^{6}$ |
  | `pot-basen-plus` | gleiche Hochzahl: Basen addiert bzw. abgezogen | $2^{3} \cdot 5^{3} = 7^{3}$ |
  | `pot-summe-hoch` | Summe wie ein Produkt zusammengefasst | $2^{n + 3} + 2^{n} = 2^{2n + 3}$ |
  | `pot-ausklammern-eins` | beim Ausklammern den Summanden mit der kleinsten Potenz vergessen (die 1 bzw. seine Zahl) | $2^{n + 3} - 2^{n} = 2^{n} \cdot 2^{3}$ |
  | `pot-ausklammern-hoch` | Hochzahlen in der Klammer nicht verkleinert | $2^{n + 3} - 2^{n} = 2^{n}\left(2^{n + 3} - 1\right)$ |

- **Tests** `powers/powers.test.ts`: je Stufe 200 Aufgaben gegen eine Gegenprobe mit Zahlen (positive Buchstaben, $n = 2, 3, 5$), auch jeder
  Zwischenstand; keine falsche Antwort gleichwertig, je Schritt mindestens drei Antworten; Formeln lesbar; Abwechslung (Stufe 1: 139, 2: 188,
  3: 189, 4: 154, 5: 191 Formen unter 200, keine über 3 %); freier Modus erkennt jede falsche Antwort als benannten Fehler und jeden
  Zwischenstand als „noch nicht fertig“; jedes Katalogbeispiel ist wirklich falsch; jeder Fehler auf genau einer Karte, kommt in Aufgaben vor
  und lässt sich gezielt üben. Browser-Test `e2e/powers.spec.ts`.
- **Nach der unabhängigen Prüfung** (eigene exakte Nachrechnung am LaTeX der Aufgaben, je Stufe 7000 Nummern und 20 000 verstreute, dazu
  100 000 Aufgaben ohne Absturz): Ergebnisse und Zwischenstände stimmten überall. Behoben: Der Vergleich falscher Antworten hing von der
  Reihenfolge der Basen ab (3 von 100 000 Aufgaben mit einer falschen Antwort vom selben Wert; jetzt exakt mit `monoEquals`); der freie
  Modus verglich bei sehr kleinen Ergebnissen wie $\frac{1}{3^{4n + 12} u^{3}}$ nicht relativ (nahm auch $0$ an); $\frac{2^{3n + 3}}{4^{n}}$ und
  $(x + 1)$ neben $(1 + x)$ galten als fertig; drei Fehlertexte passten nicht in jedem Fall („die 1 vergessen“ bei einer Zahl davor,
  „bleibt positiv“ bei negativer Basis, „Basen addiert“ beim Teilen); eine Zahl wird mit der Potenz derselben Primzahl verrechnet
  ($\frac{4 \cdot 3^{n - 1}}{3} = 4 \cdot 3^{n - 2}$); unnatürliche Klammern wie $\left(\frac{z^{-2}}{c\,z^{-2}}\right)^{2}$ auch in Zwischenständen
  ausgefiltert. Tests dazu im Block „Funde der unabhängigen Prüfung“.

## Wurzelgesetze: so gebaut (Schritt 5c-2b-1)

- **Baustein** „Wurzelgesetze“ (Id `wurzelgesetze`, Code 83) in der Gruppe „Gesetze“ von „Terme umformen“, in jeder Stufe allein
  spielbar. Eigene Engine `src/engine/roots/`; Nummern mit Baustein („wurzelgesetze.2-4711“). Mit anderen Bausteinen angekreuzt kommt
  jeder angekreuzte Baustein etwa gleich oft dran (Potenz- und Wurzelgesetze je mit dem Anteil $\frac{1}{k}$, $k$ = angekreuzte Bausteine
  der Stufe).
- **Stufen** (Kurznamen der Tätigkeit): 1 Zahlen (Wurzeln malnehmen und teilen wie $\frac{\sqrt{8} \cdot \sqrt{6}}{\sqrt{3}}$, Nenner
  rational machen, Potenzen mit Bruch-Hochzahl ausrechnen wie $\frac{8^{\frac{2}{3}} \cdot 9^{-\frac{1}{2}}}{16^{\frac{3}{4}}}$, Wurzeln und
  Potenzen derselben Primzahl zu einer Wurzel), 2 Produkte (ein Buchstabe „als Potenz schreiben“ wie $\frac{\sqrt{a} \cdot
  \sqrt[3]{a^{2}}}{\sqrt[6]{a}}$, Wurzeln mit Zahlen und Buchstaben malnehmen, Nenner rational mit Buchstaben), 3 Summen der Hochzahlen
  (zwei Buchstaben, Klammern mit Hochzahl wie $\left(\sqrt[3]{a^{2}b}\right)^{6}$, Brüche unter der Wurzel), 4 Zerlegen (verschiedene
  Wurzelexponenten zu einer Wurzel, dritte und vierte Wurzel im Nenner, erst teilweise ziehen), 5 Profi (Wurzeln in Wurzeln wie
  $\sqrt{a\sqrt{a}}$, Klammern um Brüche aus Potenzen, alles zusammen). Unter 200 Aufgaben je Stufe 140, 165, 189, 188, 181 Formen,
  keine über 2,5 %.
- **Zwei Rechenwege** (`roots/solve.ts`, die Familie der Aufgabe wählt): **Wurzelweg** bei gleichem Wurzelexponenten: unter eine Wurzel
  schreiben (Radikand ausgerechnet und gekürzt), teilweise Wurzel ziehen (Bruch unter der Wurzel in Zähler- und Nennerwurzel), Nenner
  rational machen (erweitern mit der kleinsten Ergänzung zur vollen Potenz, $\sqrt[3]{4}$ mit $\sqrt[3]{2}$), kürzen. **Potenzweg**:
  Wurzeln von innen nach außen als Potenzen, Klammern auflösen, Zahlen als Potenzen ihrer Primzahl, je Basis zusammenfassen (Brüche
  addieren), Ergebnis in der verlangten Form: „Schreibe als Potenz“ (ohne Wurzel, negative Hochzahlen im Nenner), „Berechne ohne
  Taschenrechner“ (eine Zahl) oder mit einer Wurzel (`rootForm`: ganze Faktoren vor die Wurzel, Wurzelexponent = kleinstes gemeinsames
  Vielfaches der Nenner, Nenner ohne Wurzel, $x^{-\frac{1}{3}} = \frac{\sqrt[3]{x^{2}}}{x}$). Jede Antwort ist der ganze Term nach dem
  Schritt, jede falsche Antwort ein typischer Fehler an dieser Stelle mit anderem Wert.
- **Exakter Wert** (`roots/term.ts`, `Val`): Vorzeichen und Hochzahlen (Brüche) je Primzahl und Buchstabe. Zwei Terme sind gleich, wenn
  diese Hochzahlen gleich sind (eindeutige Zerlegung, Buchstaben positiv); so vergleicht die Engine falsche Antworten exakt.
- **Freier Modus** (`roots/free.ts`): Ergebnis eintippen, Tastatur mit den Buchstaben der Aufgabe, $\sqrt{\;}$ und $\sqrt[n]{\;}$
  (`KeyboardSpec.nthRoot`). Fertig je nach Auftrag: als Potenz ohne Wurzel und ohne negative Hochzahl; sonst höchstens eine Wurzel, nicht
  im Nenner, nichts mehr zu ziehen, kein Bruch unter der Wurzel, Wurzelexponent und Hochzahlen nicht mehr kürzbar ($\sqrt[4]{4}$),
  keine Bruch-Hochzahl, Zahlen gekürzt.
- **Lernkarten** (`explain/rootCards.ts`): „Wurzeln als Potenzen“, „Rechnen mit Bruch-Hochzahlen“, „Wurzeln malnehmen und teilen“,
  „Teilweise Wurzel ziehen“, „Nenner rational machen“; Beispiele sind Aufgaben des Baukastens.
- **Typische Fehler** (Katalog, `roots/errorRules.ts`, je mit eigener Erklärung):

  | Id | Fehler | Beispiel |
  | --- | --- | --- |
  | `wg-pot-kehrwert` | Wurzelexponent und Hochzahl vertauscht | $\sqrt[3]{a^{2}} = a^{\frac{3}{2}}$ |
  | `wg-pot-minus` | Die Wurzel als negative Hochzahl geschrieben | $\sqrt{a} = a^{-\frac{1}{2}}$ |
  | `wg-pot-hoch` | Die Hochzahl unter der Wurzel vergessen | $\sqrt[3]{a^{2}} = a^{\frac{1}{3}}$ |
  | `wg-pot-zahl` | Die Zahl unter der Wurzel nicht mitgezogen | $\sqrt{4a} = 4a^{\frac{1}{2}}$ |
  | `wg-pot-teil` | Nur den ersten Faktor unter der Wurzel umgeschrieben | $\sqrt{a^{2}b} = a b$ |
  | `wg-zus-bruch` | Bei den Bruch-Hochzahlen Zähler und Nenner addiert | $a^{\frac{1}{2}} \cdot a^{\frac{1}{3}} = a^{\frac{2}{5}}$ |
  | `wg-zus-gleichnamig` | Beim Gleichnamigmachen die Zähler nicht erweitert | $a^{\frac{3}{4}} \cdot a^{\frac{1}{6}} = a^{\frac{4}{12}}$ |
  | `wg-zus-mal` | Hochzahlen malgenommen statt addiert | $a^{\frac{1}{2}} \cdot a^{\frac{2}{3}} = a^{\frac{1}{3}}$ |
  | `wg-zus-nennerplus` | Hochzahl aus dem Nenner addiert statt abgezogen | $\frac{a^{\frac{3}{4}}}{a^{\frac{1}{2}}} = a^{\frac{5}{4}}$ |
  | `wg-klammer-addiert` | Hochzahlen addiert statt malgenommen | $\left(a^{\frac{2}{3}}\right)^{6} = a^{\frac{20}{3}}$ |
  | `wg-klammer-teil` | Nur den ersten Faktor in der Klammer potenziert | $\left(a^{\frac{1}{2}} b^{\frac{1}{3}}\right)^{6} = a^{3} b^{\frac{1}{3}}$ |
  | `wg-klammer-zahl` | Die Zahl in der Klammer nicht potenziert | $\left(4a^{\frac{1}{2}}\right)^{\frac{3}{2}} = 4a^{\frac{3}{4}}$ |
  | `wg-basis-hoch` | Zahl durch die Primzahl ersetzt, Hochzahl vergessen | $8^{\frac{2}{3}} = 2^{\frac{2}{3}}$ |
  | `wg-basis-addiert` | Beim Umschreiben die Hochzahlen addiert | $8^{\frac{2}{3}} = 2^{\frac{11}{3}}$ |
  | `wg-basis-mal` | Basis mal Hochzahl gerechnet | $8^{\frac{2}{3}} = \frac{16}{3}$ |
  | `wg-erg-negativ-minus` | Negative Hochzahl als Minus gelesen | $a^{-\frac{1}{2}} = -a^{\frac{1}{2}}$ |
  | `wg-erg-negativ-weg` | Das Minus der Hochzahl übersehen | $2^{-1} \cdot 3^{-1} = 6$ |
  | `wg-erg-mal-hoch` | Basis mal Hochzahl statt Potenz | $2^{3} = 6$ |
  | `wg-erg-kehrwert` | Beim Schreiben als Wurzel Wurzelexponent und Hochzahl vertauscht | $a^{\frac{2}{3}} = \sqrt{a^{3}}$ |
  | `wg-erg-hoch-vergessen` | Den Zähler der Hochzahl vergessen | $a^{\frac{2}{3}} = \sqrt[3]{a}$ |
  | `wg-eine-plus` | Unter der Wurzel addiert statt malgenommen | $\sqrt{8} \cdot \sqrt{2} = \sqrt{10}$ |
  | `wg-eine-mal` | Beim Teilen die Zahlen unter der Wurzel malgenommen | $\frac{\sqrt{8}}{\sqrt{2}} = \sqrt{16}$ |
  | `wg-eine-ohne` | Die Wurzel weggelassen | $\sqrt{8} \cdot \sqrt{2} = 16$ |
  | `wg-eine-index` | Wurzelexponenten addiert | $\sqrt{8} \cdot \sqrt{2} = \sqrt[4]{16}$ |
  | `wg-eine-koeff` | Zahl vor der Wurzel ohne Hochzahl unter die Wurzel geholt | $2\sqrt{3} \cdot \sqrt{6} = \sqrt{36}$ |
  | `wg-teil-quadrat` | Den Faktor herausgeholt, ohne die Wurzel aus ihm zu ziehen | $\sqrt{72} = 36\sqrt{2}$ |
  | `wg-teil-halbiert` | Wurzel ziehen mit Teilen verwechselt | $\sqrt{72} = 18\sqrt{2}$ |
  | `wg-teil-rest` | Den Rest ohne Wurzel herausgeholt | $\sqrt{72} = 12$ |
  | `wg-teil-restweg` | Den Rest unter der Wurzel vergessen | $\sqrt{72} = 6$ |
  | `wg-teil-index` | Den Wurzelexponenten vergessen | $\sqrt[3]{54} = 3\sqrt{2}$ |
  | `wg-teil-bruch` | Nur im Zähler die Wurzel gezogen | $\sqrt{\frac{4}{3}} = \frac{2}{3}$ |
  | `wg-erw-nurnenner` | Nur den Nenner erweitert | $\frac{2}{\sqrt{3}} = \frac{2}{3}$ |
  | `wg-erw-hoch` | Die Wurzel aus dem Nenner nach oben geschrieben | $\frac{2}{\sqrt{3}} = 2\sqrt{3}$ |
  | `wg-erw-quadrat` | Wurzel mal Wurzel als Quadrat gerechnet | $\frac{2}{\sqrt{3}} = \frac{2\sqrt{3}}{9}$ |
  | `wg-erw-wieq` | Bei der dritten Wurzel wie bei der Quadratwurzel erweitert | $\frac{2}{\sqrt[3]{4}} = \frac{2\sqrt[3]{4}}{4}$ |
  | `wg-kuerzen-radikand` | Gegen die Zahl unter der Wurzel gekürzt | $\frac{6\sqrt{3}}{3} = 6$ |
  | `wg-kuerzen-beide` | Doppelt gekürzt: vor und unter der Wurzel | $\frac{6\sqrt{3}}{3} = 2$ |
  | `wg-kuerzen-abgezogen` | Abgezogen statt geteilt | $\frac{6\sqrt{3}}{3} = 3\sqrt{3}$ |

- **Tests** `roots/roots.test.ts`: je Stufe 200 Aufgaben gegen eine Gegenprobe mit Zahlen, auch jeder Zwischenstand; keine falsche Antwort
  gleichwertig, je Schritt mindestens drei Antworten; Ergebnis in der verlangten Form; Formeln lesbar; Abwechslung; freier Modus erkennt
  jede falsche Antwort als benannten Fehler und jeden Zwischenstand als „noch nicht fertig“; jedes Katalogbeispiel ist wirklich falsch;
  jeder Fehler auf genau einer Karte, kommt in Aufgaben vor und lässt sich gezielt üben. Browser-Test `e2e/roots.spec.ts`.
- **Nach der unabhängigen Prüfung** (52 000 Nummern je Stufe zweimal unabhängig nachgerechnet, auch am gesetzten LaTeX: Mathematik ohne
  Fund). Behoben: „Negative Hochzahl als Minus gelesen“ und „Minus übersehen“ kamen auch, wo gar keine negative Hochzahl dastand
  (jetzt nur für Potenzen, die oben mit Minus in der Hochzahl stehen); derselbe falsche Wert in zwei Schritten ließ den freien Modus
  einen anderen Fehler nennen als den geführten (jetzt gehört jeder falsche Wert einer Aufgabe zu genau einem Fehler, Test vergleicht
  die Namen); ein Schritt änderte nur den Malpunkt ($2 \cdot t$ statt $2t$); falsche Antworten mit Wurzelexponenten bis 1273 und
  Ergebnisse mit 60. Wurzeln (jetzt höchstens 12, Wurzelexponenten 2, 3, 4, 6 bzw. 2, 3, 5); der freie Modus nahm $a^{\frac{14}{12}}$,
  $a^{1 + \frac{1}{6}}$ und $\sqrt{2 \cdot 3}$ als fertig an; kürzbare Brüche unter der Wurzel in Aufgaben der Stufe 5 wie
  $\sqrt{\frac{8w}{2}}$.

## Summen mit Wurzeln: so gebaut (Schritt 5c-2b-2)

- **Vier neue Familien** im Baustein „Wurzelgesetze“ (`roots/sumTasks.ts`), dieselben Nummern wie bisher: Stufe 3 (nur Zahlen)
  gleichartig, binomisch, gegenstueck; Stufe 4 und 5 dazu ausklammern, mit Buchstaben und dritten Wurzeln. In Stufe 3 bis 5 ist jetzt
  gut ein Drittel bis die Hälfte der Aufgaben eine Summe. Unter 200 Aufgaben je Stufe 150, 173, 170 Formen, keine über 2,5 %.
  - **gleichartig:** zwei bis vier Summanden $c\sqrt{s^{2} r}$ mit verschiedenen Radikanden, nach dem teilweisen Ziehen gleichartig
    ($\sqrt{12} + \sqrt{27}$), manchmal eine zweite Wurzel, die stehen bleibt; ab Stufe 4 mit Buchstaben ($\sqrt{20v^{3}} - 2\sqrt{20v}$)
    und dritten Wurzeln ($\sqrt[3]{16} + \sqrt[3]{54}$).
  - **binomisch:** $(u \pm v)^{2}$, $(u + v)(u - v)$ mit Zusatzsummand, Faktor vor der Klammer ($\sqrt{3}\left(\sqrt{8} - \sqrt{18}\right)$),
    zwei Klammern mit derselben Wurzel ($(2 + \sqrt{3})(1 - \sqrt{3})$); ab Stufe 4 mit Buchstaben ($(\sqrt{a} + \sqrt{b})^{2}$), in Stufe 5
    mit einem Summanden, der zum gemischten Glied passt ($(\sqrt{3} + \sqrt{2})^{2} - \sqrt{24}$), und $(\sqrt{a} + \sqrt{b})^{2} - (\sqrt{a} - \sqrt{b})^{2}$.
  - **gegenstueck:** Nenner $\sqrt{p} \pm \sqrt{q}$, $c\sqrt{p} \pm \sqrt{q}$, $a \pm \sqrt{p}$; im Zähler eine Zahl (oft ein Vielfaches des neuen
    Nenners, dann wird gekürzt), eine Wurzel oder das Gegenstück bzw. der Nenner selbst; ab Stufe 4 mit Buchstaben ($\frac{t}{\sqrt{c} - \sqrt{t}}$,
    $\frac{\sqrt{a} + \sqrt{b}}{\sqrt{a} - \sqrt{b}}$). Der Hinweis unter der Aufgabe nennt die Bedingung des Erweiterns, z. B. $a \ne b$ oder
    $x \ne 4$ (aus dem neuen Nenner).
  - **ausklammern:** gleichartige Summanden unter der Wurzel ($\sqrt{18x^{2} + 32x^{2}}$) oder ein gemeinsamer Faktor aus Quadratzahl und
    Quadrat eines Buchstaben ($\sqrt{4a^{2} + 4a^{2}b}$, $\sqrt{x^{3} + x^{2}}$); in Stufe 5 oft mit einem gleichartigen Summanden
    ($\sqrt{4q^{2} + 20q^{2}z} + 3q\sqrt{1 + 5z}$).
- **Darstellung** (`roots/sumTerm.ts`): Bruch aus Summen, jeder Summand mit Vorzeichen, Zahl und Faktoren (Buchstaben, Wurzeln aus einer
  Summe, Klammern, auch im Quadrat); eine Klammer allein steht ohne Klammer unter der Wurzel ($\sqrt{1 + b}$).
- **Exakter Wert:** Summe von Gliedern, jedes eine rationale Zahl mal Potenzen von Primzahlen (Hochzahl zwischen 0 und 1), Buchstaben und
  Wurzeln aus Summen (eigener Baustein, nach dem gemeinsamen Faktor: $\sqrt{4a^{2}(1 + b)} = 2a\sqrt{1 + b}$). Zwei Brüche sind gleich, wenn
  über Kreuz malgenommen dieselben Glieder herauskommen; zusätzlich vergleicht die Engine jede falsche Antwort mit Zahlen.
- **Rechenweg** (`roots/sumSolve.ts`), immer in dieser Reihenfolge, nur die nötigen Schritte: mit dem Gegenstück erweitern (eine Zahl im
  Zähler gleich hineinmultipliziert, sonst als Klammer; im Nenner $a^{2} - b^{2}$ ausgerechnet, ein Nenner 1 fällt weg, ein negativer gibt
  sein Minus nach oben), unter der Wurzel zusammenfassen oder ausklammern, ausmultiplizieren (binomische Formeln, jeder mit jedem; Wurzeln
  unter eine Wurzel, volle Quadrate gleich gezogen, $\sqrt{3} \cdot \sqrt{3} = 3$), in jedem Summanden teilweise ziehen, gleichartige
  Wurzeln und Zahlen zusammenfassen (Reihenfolge des ersten Auftretens), jeden Summanden kürzen. Ein einziger Schritt reicht nur mit
  mindestens drei falschen Antworten (z. B. $\frac{1}{\sqrt{5} - \sqrt{3}}$); jede Familie zeigt ihren eigenen Schritt.
- **Freier Modus** (`checkRootAnswer`): fertig heißt ausmultipliziert, in jedem Summanden nichts mehr zu ziehen, nichts Gleichartiges
  mehr, keine Wurzel im Nenner, gekürzt, unter einer Wurzel aus einer Summe nichts mehr zusammenzufassen oder auszuklammern; Summanden
  mit eigenem Nenner wie $\frac{\sqrt{5}}{2} + \frac{\sqrt{3}}{2}$ zählen. Vier neue Hinweise (ausmultiplizieren, gleichartige zusammenfassen,
  Summe unter der Wurzel, Gegenstück).
- **Lernkarten:** „Wurzeln addieren“ (gleichartig und Summe unter der Wurzel), „Binomische Formeln mit Wurzeln“, „Nenner rational mit
  dem Gegenstück“; „Nur einen Summanden gekürzt“ steht auf „Nenner rational machen“.
- **Typische Fehler** (Katalog, `roots/errorRules.ts`; beim Ziehen gelten die Fehler aus 5c-2b-1 Summand für Summand):

  | Id | Fehler | Beispiel |
  | --- | --- | --- |
  | `wg-sum-radikand` | Die Zahlen unter der Wurzel mitaddiert | $2\sqrt{13} + 3\sqrt{13} = 5\sqrt{26}$ |
  | `wg-sum-mal` | Malgenommen statt addiert (Zahlen und Zahlen vor Wurzeln) | $2\sqrt{13} + 3\sqrt{13} = 6\sqrt{13}$ |
  | `wg-sum-vorzeichen` | Ein Minus übersehen | $5\sqrt{13} - 2\sqrt{13} = 7\sqrt{13}$ |
  | `wg-sum-eins` | Die 1 vor einer Wurzel vergessen | $3\sqrt{13} + \sqrt{13} = 3\sqrt{13}$ |
  | `wg-sum-ungleich` | Verschiedene Wurzeln zusammengefasst | $2\sqrt{13} + 3\sqrt{11} = 5\sqrt{13}$ |
  | `wg-sum-zahl` | Zahl und Wurzel zusammengefasst | $9 + 2\sqrt{13} = 11\sqrt{13}$ |
  | `wg-bin-gemischt` | Das gemischte Glied vergessen | $\left(\sqrt{13} + \sqrt{2}\right)^{2} = 13 + 2$ |
  | `wg-bin-zwei` | Beim gemischten Glied die 2 vergessen | $\left(\sqrt{13} + \sqrt{2}\right)^{2} = 13 + \sqrt{26} + 2$ |
  | `wg-bin-formel` | Die falsche binomische Formel genommen | $\left(\sqrt{13} + 2\right)\left(\sqrt{13} - 2\right) = 13 - 4\sqrt{13} + 4$ |
  | `wg-bin-zahl` | Die Zahl beim Quadrieren nicht quadriert | $\left(2\sqrt{13}\right)^{2} = 26$ |
  | `wg-bin-vorzeichen` | Ein Minus beim Ausmultiplizieren verloren (auch: Minus vor der Klammer nur beim ersten Summanden) | $\left(\sqrt{13} - \sqrt{2}\right)^{2} = 13 + 2\sqrt{26} + 2$ |
  | `wg-bin-teil` | Nicht jeden Summanden mit jedem malgenommen | $\sqrt{7}\left(\sqrt{28} - \sqrt{7}\right) = 14 - \sqrt{7}$ |
  | `wg-bin-plus` | Beim Malnehmen die Zahlen unter der Wurzel addiert | $\left(\sqrt{13} + \sqrt{2}\right)^{2} = 13 + 2\sqrt{15} + 2$ |
  | `wg-gegen-gleich` | Mit dem Nenner selbst statt mit dem Gegenstück erweitert | $\frac{1}{\sqrt{13} - \sqrt{11}} = \frac{\sqrt{13} - \sqrt{11}}{2}$ |
  | `wg-gegen-plus` | Im Nenner addiert statt abgezogen | $\frac{1}{\sqrt{13} - \sqrt{11}} = \frac{\sqrt{13} + \sqrt{11}}{24}$ |
  | `wg-gegen-nurnenner` | Nur den Nenner mit dem Gegenstück malgenommen | $\frac{1}{\sqrt{13} - \sqrt{11}} = \frac{1}{2}$ |
  | `wg-gegen-zahl` | Im Nenner eine Zahl nicht quadriert | $\frac{1}{6 + \sqrt{3}} = \frac{6 - \sqrt{3}}{3}$ |
  | `wg-aus-gliedweise` | Die Wurzel aus jedem Summanden einzeln gezogen | $\sqrt{36x^{2} + 64x^{2}} = 6x + 8x$ |
  | `wg-aus-hoch` | Beim Zusammenfassen die Hochzahlen addiert | $\sqrt{36x^{2} + 64x^{2}} = \sqrt{100x^{4}}$ |
  | `wg-aus-eins` | Beim Ausklammern die 1 vergessen | $\sqrt{49a^{2} + 49a^{2}b} = \sqrt{49a^{2}b}$ |
  | `wg-aus-teil` | Nur aus einem Summanden ausgeklammert | $\sqrt{49a^{2} + 49a^{2}b} = \sqrt{49a^{2}\left(1 + 49a^{2}b\right)}$ |
  | `wg-kuerzen-summand` | Nur einen Summanden gekürzt | $\frac{8 + 2\sqrt{17}}{2} = 4 + 2\sqrt{17}$ |

- **Tests** `roots/sums.test.ts`: Beispiele aus dem Skript; je Stufe alle Summen unter 400 Nummern exakt und mit Zahlen gegengeprüft, auch
  jeder Zwischenstand; keine falsche Antwort gleichwertig; jede Familie zeigt ihren Schritt, Ergebnis ohne Klammern und ohne Wurzel im
  Nenner, nie 1, auch für den freien Modus fertig; Formeln lesbar; freier Modus nennt denselben Fehler wie geführt, Zwischenstände sind
  „noch nicht fertig“; Bedingungen bei Buchstaben im Nenner; jeder neue Fehler kommt vor; keine Aufgabe steht so auf einer Karte oder im
  Katalog, kein Fehlertext nennt das Ergebnis seines Schritts. Browser-Tests in `e2e/roots.spec.ts` (binomische Formel geführt,
  Gegenstück frei, Lernkarte).
- **Nach der unabhängigen Prüfung** (4344 Summen unter den Nummern 1 bis 3000 je Stufe mit eigenem Auswerter nachgerechnet: alle Werte
  richtig, alle Bedingungen richtig). Behoben: Aufgaben mit Zähler gleich Nenner (Ergebnis 1 oder $\frac{p - x}{p - x}$); der freie Modus
  nahm ungekürzte Brüche mit Buchstaben im Nenner als fertig an ($\frac{8\sqrt{t} - 8}{2t - 2}$), lehnte Summanden mit demselben
  Buchstaben-Nenner ab und nannte bei einer Wurzel allein im Nenner das Gegenstück; „Verschiedene Wurzeln zusammengefasst“ fasste auch
  $a\sqrt{a}$ und $\sqrt{a}$ zusammen (jetzt nur verschiedene Wurzeln mit demselben Teil davor; „gleichartig“ heißt in allen Texten auch
  „dieselben Buchstaben davor“); „Malgenommen statt addiert“ und „Ein Minus übersehen“ gelten in den Texten jetzt auch für Zahlen,
  „Ein Minus beim Ausmultiplizieren verloren“ erklärt das Minus vor der Klammer; Beispiele auf Karten, im Katalog und in Fehlertexten
  mit Zahlen, die in keiner Aufgabe vorkommen ($\sqrt{13}$, $\sqrt{98}$, $\sqrt{36 + 64}$), damit sie nie die Lösung einer Aufgabe verraten.

## Bild Faktoren zählen: so gebaut (Schritt 5c-2c)

- **Grundlage** (`powers/factorFigure.ts`, Oberfläche `ui/draw/FactorCount.tsx`): der Term vor dem Zusammenfassen
  (`PowerSolution.combineStart`: Klammern aufgelöst, Zahlen als Potenzen derselben Primzahl). Das Bild zeigt also das Zusammenfassen je
  Basis, nicht das Auflösen der Klammern. Je Basis eine Tafel „Faktoren $a$“: oben die Kästchen des Zählers, unten die des Nenners, über
  bzw. unter jeder Reihe mit Klammer die Potenzen, aus denen sie stammen. Eine Potenz mit negativer Hochzahl legt ihre Kästchen auf die
  andere Seite des Bruchstrichs, ihr Name steht orange da ($a^{-2} = \frac{1}{a^{2}}$). Steht oben nichts, steht dort $1$. Die Kästchen
  stehen in Spalten, damit oben und unten Paare bilden; Summen als Basis stehen ohne Klammer im Kästchen (das Kästchen ist die Klammer).
- **Kürzen:** Der Knopf „Kürzen“ streicht Paar für Paar von links durch (0,38 s je Paar, Tafel für Tafel), was übrig bleibt, wird violett.
  Unter jeder Tafel vorher „Oben 8, unten 5.“, danach „Oben 8, unten 5: Oben bleiben drei, $2^{8 - 5} = 2^{3}$.“ (unten übrig:
  $a^{2 - 5} = a^{-3} = \frac{1}{a^{3}}$; alles weg: $a^{0} = 1$; nur oben bzw. nur unten: „Oben 5 Faktoren $b$: $b^{5}$.“). Ohne Paare
  gibt es keinen Knopf, bei „Bewegung reduzieren“ springt das Bild ans Ende.
- **Welche Basen:** nur die, bei denen etwas geschieht (mehrere Potenzen oder eine negative Hochzahl), höchstens drei Tafeln, je Reihe
  höchstens 12 Kästchen (Summen 6). Zu große Basen fallen weg mit dem Satz „Die Potenzen von $t$ haben zu viele Faktoren für das Bild.“;
  Zahlen ohne Potenz derselben Basis (wie $9$ in $9s^{-4}$) fehlen, $a^{0}$ steht als Satz unter der Tafel. Bleibt keine Basis, gibt es
  kein Bild. Anteil der Aufgaben ohne $n$ mit Bild (je 1000 Nummern): Stufe 1 83 %, Stufe 2 fast alle, Stufe 3 91 %, Stufe 5 93 %
  (Stufe 4 hat immer $n$).
- **Typischer Fehler** (Knopf „Typischen Fehler zeigen“, unter der passenden Tafel: falsche Gleichung rot, eine Reihe Kästchen, zu viele
  rot, fehlende rot gestrichelt, Text): zuerst wie geplant „Hochzahlen malgenommen“ (zwei Potenzen ab Hochzahl 2 auf derselben Seite,
  $2^{2} \cdot 2^{6} = 2^{12}$ statt acht Kästchen). Weil das nur in etwa jeder zwanzigsten Aufgabe passt, sonst „Hochzahlen geteilt“
  ($\frac{y^{8}}{y^{2}} = y^{4}$, nach dem Kürzen bleiben aber sechs) oder „das Minus übersehen“ ($s^{-4} \cdot s^{5} = s^{9}$: die Kästchen von
  $s^{-4}$ auf der falschen Seite). So hat etwa jedes vierte Bild einen Fehler. Die Lernkarte „Potenzen mit gleicher Basis“ zeigt zuerst
  $\frac{2^{2} \cdot 2^{6}}{2^{5}}$ mit „Hochzahlen malgenommen“.
- **Wo:** beim Ergebnis (`task.resultFactors`), im freien Modus nach „Richtig!“ und am Ende des Lösungswegs, auf den Lernkarten unter dem
  Rechenweg; nie bei Aufgaben mit $n$.
- **Tests** `powers/factorFigure.test.ts` (je Stufe 300 Aufgaben): Anteil mit Bild, nie mit $n$; exakter Wert gleich, wenn jede Basis durch
  ihre Tafel ersetzt wird; Hochzahl der Tafel wie im Ergebnis; Zählungen, orange genau bei negativer Hochzahl, Grenzen; Sätze mit den
  Zahlen und der Hochzahl, alle Formeln setzbar; falsche Gleichung des Fehlers an zwei Stellen falsch, ihre linke Seite gleich Basis hoch
  der richtigen Zahl, alle drei Fehler kommen vor; Beispiele der Lernkarten. Browser-Tests in `e2e/powers.spec.ts` (geführt kürzen und
  Fehler zeigen, frei nach „Richtig!“, Lernkarte mit „Bewegung reduzieren“).
- **Nach der unabhängigen Prüfung** (eigene Nachrechnung am Term, je 20 000 Aufgaben der Stufen 1, 2, 3 und 5, dazu Stufe 4 auf Abstürze):
  Tafeln, Kästchen, Paare, Hochzahlen, Sätze, Wert und Ergebnis stimmten überall. Behoben: Bei mehreren negativen Hochzahlen nannte der
  Text zu „das Minus übersehen“ nur die erste, die falsche Zahl übersieht aber jedes Minus (etwa ein Drittel dieser Fehler, z. B.
  $\frac{10^{6} \cdot 10^{-4}}{10^{-1}}$); jetzt „die Kästchen aller Potenzen mit negativer Hochzahl ($10^{-1}$ und $10^{-4}$)“, Test dazu. Gibt es
  mehr als drei passende Basen (kam nie vor), sagt der Satz „Das Bild zeigt höchstens drei Basen.“ statt „zu viele Faktoren“.

## Logarithmengesetze: so gebaut (Schritt 5c-3a)

- **Baustein** „Logarithmengesetze“ (Id `logarithmengesetze`, Code 84) in der Gruppe „Gesetze“ von „Terme umformen“, in jeder Stufe
  allein spielbar. Eigene Engine `src/engine/logs/`; Nummern mit Baustein („logarithmengesetze.2-4711“). Mit anderen Bausteinen
  angekreuzt kommt jeder angekreuzte Baustein etwa gleich oft dran. Eine Basis je Aufgabe (ln am häufigsten, dann lg, dann $\log_{2}$,
  $\log_{3}$, $\log_{5}$); alle Buchstaben stehen für positive Zahlen.
- **Stufen** (Kurznamen der Tätigkeit): 1 Zahlen („Berechne ohne Taschenrechner“: zwei oder drei Logarithmen von Zahlen einzeln
  ausrechnen, auch Brüche, Kommazahlen, Wurzeln, Potenzen von $e$ und eine Basis als Potenz wie $\log_{4} 8$; Logarithmen von Zahlen zu
  einem zusammenfassen wie $\lg 30 - \lg 15 + \lg 50$ oder $2\log_{3} 6 - \log_{3} 4$; Potenzen wie $10^{2 - 2\lg 5}$, $e^{3\ln 5 - 2\ln 6}$),
  2 Produkte („Schreibe als Summe von Logarithmen“: Produkte und Brüche aus Buchstaben mit Hochzahl oder Wurzel, Zahlen und Potenzen
  von $e$, z. B. $\log_{2}\frac{16\sqrt{w^{3}}\sqrt{u}}{r^{4}}$), 3 Summen („Schreibe als einen Logarithmus“: Faktoren, Zahlen und
  Logarithmen von Zahlen wie $\lg 4 + 2\lg x - \lg y - 2$; „Vereinfache“: $e^{2\ln x - \ln y + 1}$), 4 Zerlegen (Wurzel um den ganzen
  Bruch wie $\ln\sqrt{\frac{y^{4} z}{e^{3}}}$, Brüche als Faktoren, Klammern wie $\frac{1}{3}\left(\log_{2} x - 2\log_{2} t\right) - 2\log_{2} y$,
  Brüche in der Hochzahl von $e$), 5 Profi (vereinfachen wie $\ln\frac{u^{2}}{v^{2}} - 2\ln\frac{u}{\sqrt{v}}$, Wurzel um einen Bruch mit
  demselben Buchstaben oben und unten, Klammern mit Zahl, alles ineinander). Unter 200 Aufgaben je Stufe 150, 174, 142, 165 und 157 Formen, keine über 3 %.
- **Rechenweg** (`logs/solve.ts`), ein Gesetz je Schritt, jede Antwort der ganze Term danach: **zerlegen** (eine Wurzel um den ganzen
  Bruch als Faktor vorziehen, zerlegen, Hochzahlen und Wurzeln vorziehen, Logarithmen von Zahlen ausrechnen, Klammer auflösen, gleiche
  Logarithmen zusammenfassen), **zu einem Logarithmus** (Zahl als Logarithmus, $2 = \lg 100$; Faktoren als Hochzahl, Klammern zuerst;
  innerste Summe zusammenfassen; am Ende bei Zahlen ausrechnen), **e hoch ln** (aufteilen mit $b^{m + k} = b^{m} \cdot b^{k}$, dann
  $b^{k\log_{b} u} = u^{k}$ mit Zahlen ausgerechnet). In Stufe 1 rechnet man jeden Logarithmus einzeln aus (Antwort nur die Zahl), beim
  Ergebnis steht die Zeile mit allen Werten. Jede falsche Antwort ist ein typischer Fehler an genau dieser Stelle mit anderem Wert, kein
  Wert kommt in einer Aufgabe zweimal vor (der freie Modus nennt sonst einen anderen Fehler).
- **Exakter Wert** (`logs/value.ts`): Bruch aus zwei Polynomen in den Logarithmen der Primzahlen und Buchstaben, $\ln e = 1$; so sind
  auch $\left(\ln x\right)^{3}$, $\ln x \cdot \ln y$ und $\frac{\ln x}{\ln y}$ exakt vergleichbar, und $\lg 2 + \lg 5 = 1$ stimmt. Was sich so
  nicht schreiben lässt ($\ln(x + y)$, $\sqrt{\ln u}$), vergleicht die Engine mit Zahlen.
- **Freier Modus** (`logs/free.ts`): Ergebnis eintippen, Tastatur mit den Buchstaben der Aufgabe, $e$, ln, lg und $\log_{a}$ (bei e hoch
  ln nur $e$). Fertig je nach Auftrag: eine gekürzte Zahl (auch als Kommazahl); eine Summe von Logarithmen einzelner Buchstaben zur Basis
  der Aufgabe, jeder nur einmal, höchstens eine Zahl; ein einziger Logarithmus ohne Faktor davor; ein Term ohne Logarithmus und ohne
  negative Hochzahl. Sonst „noch nicht fertig“ mit Grund (z. B. „Ziehe Hochzahlen und Wurzeln noch als Faktor vor den Logarithmus“).
- **Lernkarten** (`explain/logCards.ts`): „Logarithmus einer Zahl“, „Produkt und Bruch im Logarithmus“, „Hochzahlen und Wurzeln im
  Logarithmus“, „Klammern und gleiche Logarithmen“, „Potenz und Logarithmus heben sich auf“; Beispiele sind Aufgaben des Baukastens.
- **Typische Fehler** (Katalog, `logs/errorRules.ts`, je mit eigener Erklärung):

  | Id | Fehler | Beispiel |
  | --- | --- | --- |
  | `log-wert-teilen` | Logarithmus mit Teilen verwechselt | $\log_{2} 32 = 16$ |
  | `log-wert-verzaehlt` | Einen Faktor zu wenig gezählt | $\log_{2} 32 = 4$ |
  | `log-wert-minus` | Minus vergessen: Die Zahl ist kleiner als 1 | $\lg 0{,}01 = 2$ |
  | `log-wert-dezimal` | Nur die Nullen hinter dem Komma gezählt | $\lg 0{,}001 = -2$ |
  | `log-wert-wurzel` | Wurzelexponent und Hochzahl vertauscht | $\log_{2}\sqrt{8} = \frac{2}{3}$ |
  | `log-wert-hochzahl` | Die Hochzahl unter der Wurzel vergessen | $\log_{5}\sqrt[3]{25} = \frac{1}{3}$ |
  | `log-wert-kehrwert` | Kehrwert: Basis und Zahl vertauscht | $\log_{4} 8 = \frac{2}{3}$ |
  | `log-wert-hoch1` | Die Hochzahl vergessen | $\ln e^{3} = 1$ |
  | `log-wert-e` | $\ln e$ mit $\ln 1$ verwechselt | $\ln e = 0$ |
  | `log-zer-mal` | Logarithmus eines Produkts als Produkt der Logarithmen | $\ln(x y) = \ln x \cdot \ln y$ |
  | `log-zer-bruch` | Logarithmus eines Bruchs als Bruch der Logarithmen | $\ln\frac{x}{y} = \frac{\ln x}{\ln y}$ |
  | `log-zer-plus` | Den Nenner mit Plus statt Minus | $\ln\frac{x}{y} = \ln x + \ln y$ |
  | `log-zer-nenner` | Minus nur beim ersten Faktor im Nenner | $\ln\frac{x}{y z} = \ln x - \ln y + \ln z$ |
  | `log-pot-hoch` | Hochzahl oder Wurzel auf den Logarithmus gezogen | $\ln x^{3} = \left(\ln x\right)^{3}$ |
  | `log-pot-faktor` | Die Hochzahl in den Logarithmus malgenommen | $\ln x^{3} = \ln(3x)$ |
  | `log-pot-wurzel` | Wurzelexponent als Faktor statt im Nenner | $\ln\sqrt{x} = 2\ln x$ |
  | `log-pot-hochzahl` | Die Hochzahl unter der Wurzel vergessen | $\ln\sqrt[3]{x^{2}} = \frac{1}{3}\ln x$ |
  | `log-aus-teil` | Nur den ersten Summanden in der Klammer malgenommen | $\frac{1}{2}\left(\ln x - \ln y\right) = \frac{1}{2}\ln x - \ln y$ |
  | `log-aus-zahl` | Die Zahl in der Klammer nicht malgenommen | $\frac{1}{2}\left(3\ln x - 1\right) = \frac{3}{2}\ln x - 1$ |
  | `log-aus-minus` | Minus vor der Klammer nur beim ersten Summanden | $-2\left(\ln x + \ln y\right) = -2\ln x + 2\ln y$ |
  | `log-sam-vorzeichen` | Beim Zusammenfassen das Minus übersehen | $3\ln x - 2\ln x = 5\ln x$ |
  | `log-sam-mal` | Die Faktoren malgenommen statt addiert | $3\ln x + 2\ln x = 6\ln x$ |
  | `log-sam-bruch` | Bei den Brüchen vor den Logarithmen Zähler und Nenner addiert | $\frac{1}{2}\ln x + \frac{1}{3}\ln x = \frac{2}{5}\ln x$ |
  | `log-als-zahl` | Die Zahl selbst in den Logarithmus geschrieben | $2 = \lg 2$ |
  | `log-als-mal` | Basis mal Zahl statt Basis hoch Zahl | $2 = \lg 20$ |
  | `log-hin-faktor` | Den Faktor in den Logarithmus malgenommen | $2\ln x = \ln(2x)$ |
  | `log-hin-hoch` | Den Faktor als Hochzahl auf den Logarithmus gesetzt | $3\ln x = \left(\ln x\right)^{3}$ |
  | `log-hin-wurzel` | Bruch als Hochzahl: Zähler und Nenner vertauscht | $\frac{1}{2}\ln x = \ln x^{2}$ |
  | `log-hin-hochzahl` | Den Zähler des Bruchs vergessen | $\frac{2}{3}\ln x = \ln\sqrt[3]{x}$ |
  | `log-zus-summe` | Summe der Logarithmen als Logarithmus der Summe | $\ln x + \ln y = \ln(x + y)$ |
  | `log-zus-minus` | Den abgezogenen Logarithmus in den Zähler geschrieben | $\ln x - \ln y = \ln(x y)$ |
  | `log-zus-nenner` | Nach dem Minus alles in den Nenner | $\ln x - \ln y + \ln z = \ln\frac{x}{y z}$ |
  | `log-zus-bruch` | Differenz der Logarithmen als Bruch der Logarithmen | $\ln x - \ln y = \frac{\ln x}{\ln y}$ |
  | `log-auf-summe` | Summe in der Hochzahl als Summe von Potenzen | $e^{\ln x + 2} = e^{\ln x} + e^{2}$ |
  | `log-auf-minus` | Minus in der Hochzahl übersehen | $e^{\ln x - \ln y} = e^{\ln x} \cdot e^{\ln y}$ |
  | `log-umk-faktor` | Den Faktor vor dem Logarithmus mit malgenommen | $e^{2\ln x} = 2x$ |
  | `log-umk-wurzel` | Bruch vor dem Logarithmus: Zähler und Nenner vertauscht | $e^{\frac{1}{2}\ln x} = x^{2}$ |
  | `log-umk-produkt` | Das Produkt in der Hochzahl wie eine Summe aufgeteilt | $e^{2\ln x} = e^{2} \cdot x$ |
  | `log-umk-potenz` | Potenz als Produkt gerechnet | $10^{2} = 20$ |

- **Tests** `logs/logs.test.ts`: je Stufe 200 Aufgaben gegen eine Gegenprobe mit Zahlen und exakt, auch jeder Zwischenstand; keine falsche
  Antwort gleichwertig, je Schritt mindestens drei Antworten, jeder falsche Wert nur einmal; Formeln lesbar; Ergebnis im freien Modus
  richtig; Abwechslung; freier Modus erkennt jede falsche Antwort als genau ihren Fehler und jeden Zwischenstand als „noch nicht
  fertig“; jedes Katalogbeispiel ist wirklich falsch; jeder Fehler auf genau einer Karte, kommt in Aufgaben vor und lässt sich gezielt
  üben. Browser-Test `e2e/logs.spec.ts`.
- **Nach der unabhängigen Prüfung** (22 500 Aufgaben aller Stufen, jeder Schritt, jede falsche Antwort und das Ergebnis dreifach
  nachgerechnet: eigene Rechnung, Termbaum und das gesetzte LaTeX wieder eingelesen; Mathematik und Schreibweise ohne Fund, keine
  falsche Antwort gleichwertig, kein Absturz). Behoben: $\lg 0{,}001 = -2$ hieß „einen Faktor zu wenig gezählt“ statt „nur die Nullen
  hinter dem Komma gezählt“; der freie Modus nahm ungekürzte Zahlen ($\frac{4}{2}$, $\frac{72}{2eu}$), doppelte Buchstaben im
  Logarithmus ($\ln\frac{z^{3}}{z \ldots}$) und negative Hochzahlen im Logarithmus als fertig an und $\frac{-37}{12}$ nicht; die Regel
  beim Aufteilen hieß $e^{a + b}$, obwohl $a$ und $b$ in Aufgaben vorkommen (jetzt $m$ und $k$, die Aufgabe in eigener Zeile); Zahlen
  unter Wurzeln werden ausgerechnet ($\sqrt[3]{9}$ statt $\sqrt[3]{3^{2}}$), Brüche als Faktor nur vor Logarithmen von Buchstaben.
  Stufe 5 baute langsam (nur jede zwanzigste rohe Profi-Aufgabe passte): Die Wurzel steht jetzt vorn im Nenner, beim Zusammenfassen
  gibt es den Fehler „Zähler und Nenner addiert“, die zuletzt gebauten Aufgaben bleiben gemerkt (im Mittel 18 ms je Aufgabe auf
  Stufe 5). Tests dazu im Block „Funde der unabhängigen Prüfung“.

## Basiswechsel und Abschätzen: so gebaut (Schritt 5c-3b)

- **Drei neue Arten** im Baustein „Logarithmengesetze“, keine eigene Nummer (wie die Summen bei den Wurzelgesetzen): Stufe 3 bekommt
  `basiswechsel` und `vertauscht` (je etwa jede siebte Aufgabe), Stufe 4 `abschaetzen`, `vertauschttief`, `basiswechseltief`, Stufe 5
  `abschaetzenprofi`, `vertauschtprofi`, `basiswechselprofi`. Die übrigen Arten bleiben, kommen aber seltener dran; alte Nummern der Stufen 3
  bis 5 bauen deshalb zum Teil andere Aufgaben (wie bei 5c-2b-2).
- **Basiswechsel** (Weg `wechsel`): zuerst alle Logarithmen zur kleinsten Basis ($\log_{b^{k}} u = \frac{1}{k}\log_{b} u$; Basen 2 mit 4, 8, 16,
  3 mit 9, 27, 5 mit 25, $\lg$ mit $\log_{100}$), dann wie „zu einem Logarithmus“ (Zahl als Logarithmus, Faktoren als Hochzahl,
  zusammenfassen). Auftrag „Schreibe als einen Logarithmus zur Basis $2$“. Ab Stufe 4 Brüche als Faktor und Zahlen, in Stufe 5 Klammern und
  derselbe Buchstabe zu zwei Basen ($\log_{25} s - 3\log_{5} s$); manchmal ein Bruch oder Produkt im Logarithmus ($\log_{4}\frac{x}{y}$).
- **Vertauschte Basen** (Weg `vertauscht`): Produkte $\log_{p^{i}} q^{j} \cdot \log_{q^{k}} p^{l}$ aus zwei Bausteinen von 2, 3, 5 und 10 (10 nur als
  $\lg$), drei Faktoren als Kette über 2, 3 und 5, Brüche $\frac{\log_{b} q^{j}}{\log_{b} q^{k}}$ (auch $\lg$, $\ln$). Ab Stufe 3 Kehrwerte
  ($\log_{3}\frac{1}{8}$), ab Stufe 4 Wurzeln ($\log_{16}\sqrt{27}$). Schritte: mit $\ln$ schreiben (Produkte; bei Brüchen derselben Basis
  entfällt das), Zahlen als Potenzen der Bausteine mit Hochzahl als Faktor (ganze Zahlen vor den Logarithmen: $\frac{3\ln 3}{8\ln 2}$ statt
  eines Doppelbruchs), kürzen. Ergebnis eine gekürzte Zahl, nicht 1, höchstens 60.
- **Abschätzen** (Weg `abschaetzen`): $\lg$ (etwa zwei Drittel) mit $\lg 2 \approx 0{,}301$, $\lg 3 \approx 0{,}477$ oder $\ln$ mit
  $\ln 2 \approx 0{,}693$, $\ln 3 \approx 1{,}099$ (Hinweis unter der Aufgabe). Zahlen aus 2, 3 und 5 (bei $\ln$ ohne 5, dafür mit $e$) als ganze
  Zahl, Potenz ($6^{3}$), Kommazahl, Bruch, Wurzel, mit Zehnerpotenz wie in der Technik ($4{,}5 \cdot 10^{3}$); Stufe 5 mit vielen Nullen,
  Wurzeln aus Brüchen und Kommazahlen, $\ln\sqrt{\frac{e}{6}}$. Schritte: bei $\lg$ zuerst „Zwischen welchen ganzen Zahlen liegt $\lg x$?“
  (Antworten sind Ungleichungen, „Vorzeichen deuten“: bei Zahlen unter 1 immer die falsche Antwort mit positivem Vorzeichen), dann in
  Potenzen von 2, 3 und 10 bzw. $e$ zerlegen ($\lg 5 = 1 - \lg 2$), dann einsetzen. Das Ergebnis hat höchstens drei Stellen nach dem Komma
  (nur Aufgaben, bei denen es mit den gegebenen Werten aufgeht) und liegt höchstens 0,001 neben dem genauen Wert. Ergebnis-Zeile
  $\lg 12 = 2\lg 2 + \lg 3 \approx 1{,}079$. Jede Art wird einmal gezogen und mit neuen Zahlen versucht, bis die Aufgabe passt, damit
  seltene Arten nicht untergehen.
- **Freier Modus:** vertauschte Basen wie „Zahl“ (mit Logarithmen: „Schreibe alle Logarithmen mit derselben Basis, die Zahlen als Potenzen,
  und kürze.“). Abschätzen: Kommazahl bis $\pm 0{,}0015$ neben dem Ergebnis oder dem genauen Wert (also auch der Wert vom Taschenrechner); mit
  Logarithmen „Setze die gegebenen Werte ein“; falsche Antworten werden mit derselben Toleranz erkannt, genau oder mit den gegebenen Werten
  gerechnet (`approxOf`; sie liegen mindestens 0,005 auseinander, sonst baut der Zufall eine neue Aufgabe). Die Tastatur hat beim Abschätzen ein Komma (`KeyboardSpec` `fraction` mit `comma`).
- **Einsetzen und frühere Fehler:** „Die Zahl vor dem Logarithmus vergessen“ ergibt oft denselben Wert wie „Die Hochzahl beim Zerlegen
  vergessen“. Er bleibt als Antwort im Schritt „Werte einsetzen“; der freie Modus nennt dann den früheren Fehler.
- **Lernkarten** „Basiswechsel“ (Schritte Basiswechsel und Kürzen) und „Logarithmen von Zahlen zerlegen und abschätzen“ (Zerlegen,
  Abschätzen, Einsetzen).
- **Typische Fehler** (Katalog, `logs/errorRules.ts`):

  | Id | Fehler | Beispiel |
  | --- | --- | --- |
  | `log-bas-kehrwert` | Basiswechsel falsch herum | $\log_{2} 9 = \frac{\ln 2}{\ln 9}$ |
  | `log-bas-bruch` | Bruch der Logarithmen als Logarithmus eines Bruchs | $\log_{2} 9 = \ln\frac{9}{2}$ |
  | `log-bas-ln` | Das ln weggekürzt | $\frac{\ln 9}{\ln 2} = \frac{9}{2}$ |
  | `log-bas-mal` | Mit der Hochzahl der Basis malgenommen statt geteilt | $\log_{4} x = 2\log_{2} x$ |
  | `log-bas-gleich` | Nur die Basis ausgetauscht | $\log_{4} x = \log_{2} x$ |
  | `log-zz-quotient` | Bruch der Logarithmen als Logarithmus des Bruchs | $\frac{\ln 27}{\ln 9} = \ln 3$ |
  | `log-zz-mal` | Logarithmus eines Produkts als Produkt der Logarithmen | $\lg 6 = \lg 2 \cdot \lg 3$ |
  | `log-zz-hoch` | Hochzahl auf den Logarithmus gezogen | $\ln 9 = \left(\ln 3\right)^{2}$ |
  | `log-zz-hochzahl` | Die Hochzahl beim Zerlegen vergessen | $\lg 12 = \lg 2 + \lg 3$ |
  | `log-zz-faktor` | Die Hochzahl in den Logarithmus malgenommen | $\ln 9 = \ln 6$ |
  | `log-zz-wurzel` | Wurzelexponent als Faktor statt im Nenner | $\ln\sqrt{6} = 2\ln 2 + 2\ln 3$ |
  | `log-zz-bruch` | Logarithmus eines Bruchs als Bruch der Logarithmen | $\lg 1{,}5 = \frac{\lg 3}{\lg 2}$ |
  | `log-zz-vorzeichen` | Zähler und Nenner vertauscht: Das Vorzeichen stimmt nicht | $\lg 0{,}6 = 1 - \lg 2 - \lg 3$ |
  | `log-zz-basis` | Den Logarithmus der Basis nicht ausgerechnet | $\lg 5 = 10 - \lg 2$ |
  | `log-kurz-plus` | Die Zahlen addiert statt malgenommen | $\frac{2\ln 3}{\ln 2} \cdot \frac{3\ln 2}{\ln 3} = 5$ |
  | `log-kurz-geteilt` | Die Zahlen geteilt statt malgenommen | $\frac{2\ln 3}{\ln 2} \cdot \frac{3\ln 2}{\ln 3} = \frac{2}{3}$ |
  | `log-kurz-nenner` | Die Zahlen im Nenner vergessen | $\frac{3\ln 3}{2\ln 2} \cdot \frac{3\ln 2}{2\ln 3} = 9$ |
  | `log-kurz-kehrwert` | Zähler und Nenner vertauscht | $\frac{3\ln 3}{2\ln 3} = \frac{2}{3}$ |
  | `log-sch-zahl` | Die Zehnerpotenzen statt ihrer Hochzahlen genannt | $10 < \lg 12 < 100$ |
  | `log-sch-stelle` | Um eine Zehnerpotenz verschätzt | $2 < \lg 12 < 3$ |
  | `log-sch-vorzeichen` | Vorzeichen falsch: Zahlen unter 1 haben einen negativen Logarithmus | $0 < \lg 0{,}6 < 1$ |
  | `log-ein-faktor` | Die Zahl vor dem Logarithmus vergessen | $2\lg 2 + \lg 3 \approx 0{,}301 + 0{,}477$ |
  | `log-ein-tausch` | Die gegebenen Werte vertauscht | $2\lg 2 + \lg 3 \approx 2 \cdot 0{,}477 + 0{,}301$ |
  | `log-ein-zahl` | Die Zahl ohne Logarithmus vergessen | $1 - \lg 2 \approx -0{,}301$ |
  | `log-ein-minus` | Das Minus übersehen | $1 - \lg 2 \approx 1{,}301$ |

  Fehler beim Basiswechsel, Zerlegen, Kürzen und Einsetzen gelten überall, wo sie passen (ein Irrtum über die Regel betrifft jeden
  Logarithmus der Aufgabe), die übrigen wie bisher an der ersten passenden Stelle.
- **Tests** in `logs/logs.test.ts` (Block „Basiswechsel, vertauschte Basen und Abschätzen“, dazu die Tests je Stufe: Näherung bis 0,002,
  Ungleichungen, freier Modus mit Toleranz, Katalogbeispiele mit „<“ und „≈“), Browser-Tests in `e2e/logs.spec.ts`. Abwechslung unter
  200 Aufgaben: Stufe 3 140, Stufe 4 161, Stufe 5 158 Formen, keine über 2,5 %.
- **Nach der unabhängigen Prüfung** (980 Aufgaben der neuen Arten, jeder Wert, jede falsche Antwort, jede Ungleichung und jede Näherung
  unabhängig nachgerechnet, das gesetzte LaTeX wieder eingelesen; sonst ohne Fund). Behoben: Bei wenigen Aufgaben wie $\ln 18^{3}$ lag die
  Näherung 0,0019 neben dem genauen Wert, dann galten der genaue Wert vom Taschenrechner und der Zwischenstand im freien Modus als falsch
  (jetzt höchstens 0,001, und der genaue Wert zählt auch); vier Erklärungen nannten Beispiele aus echten Aufgaben ($1 < \lg 12 < 2$,
  $12 = 2^{2} \cdot 3$, „zweistellige Zahl“, $3^{2} = 9$) und verrieten so das Ergebnis des Schritts (jetzt allgemein, ein Test prüft, dass
  keine Erklärung die richtige Antwort ihres Schritts enthält); „wird der Logarithmus kleiner“ heißt jetzt „dem Betrag nach kleiner“ (für
  Zahlen unter 1 ist er negativ); falsche Antworten, die mit den gegebenen Werten gerechnet sind, erkennt der freie Modus jetzt auch.
  Tests im Block „Basiswechsel und Abschätzen: Funde der unabhängigen Prüfung“.

## Bild Hochzahlen-Leiter: so gebaut (Schritt 5c-3c)

- **Grundlage** (`logs/ladder.ts`, Oberfläche `ui/draw/ExponentLadder.tsx`, Ablauf `ui/draw/ladderTimeline.ts`): je Basis eine Zahlengerade,
  an jeder ganzen Stelle $k$ die Potenz $b^{k}$ ($\frac{1}{100}$, $\frac{1}{10}$, $1$, $10$, $100$; bei $e$: $\frac{1}{e}$, $1$, $e$, $e^{2}$; ab
  $10\,000$ als Potenz), darunter die Stelle selbst, senkrecht die Sprossen der Leiter. Über der Zahlengerade je Logarithmus der Aufgabe eine
  Zeile mit einem Pfeil von der Stelle $0$ (der Zahl $1$) bis zu seiner Zahl, an der Spitze die Zahl. Höchstens 10 Abschnitte je Leiter, mindestens
  zwei; kurze Leitern werden breiter gezogen, am Handy wird alles zusammen kleiner gesetzt.
- **Logarithmen einzeln ausrechnen** (`werte`): je Basis eine Leiter, Knopf „Abzählen“: Jeder Pfeil wächst Schritt für Schritt (0,33 s je
  Abschnitt) bis zu seiner Zahl, ein Pfeil nach dem anderen. Unter der Leiter je Logarithmus „$\sqrt[4]{32} = 2^{\frac{5}{4}}$ steht an der Stelle
  $\frac{5}{4}$: $\log_{2}\sqrt[4]{32} = \frac{5}{4}$.“ Die Zahl vor dem Logarithmus bleibt Rechnung (der Pfeil zeigt den Logarithmus ohne sie).
- **Zusammenfassen und Potenz mit Logarithmen in der Hochzahl** (`zahlsumme`, `umkehrzahl`): eine Leiter, am Anfang jeder Pfeil von $1$ zur Zahl
  im Logarithmus. Knopf „Aneinandersetzen“: Zuerst streckt die Zahl davor den Pfeil, ein Minus dreht ihn um (0,8 s, der Name wird zum Glied der
  Aufgabe, an der Spitze steht die Potenz, z. B. $2\log_{3} 15$ bis $225$, $-\log_{6} 14$ bis $\frac{1}{14}$), dann rückt jeder Pfeil an das Ende
  des vorigen (an der Spitze das Produkt bis hier), zum Schluss wächst violett der Pfeil „zusammen“. Eine Zahl ohne Logarithmus ist gleich ihr
  Pfeil ($2$ bis $36 = 6^{2}$). Danach „Ein Minus dreht ihn um: …“, „Aneinandergesetzt enden die Pfeile bei $3 \cdot \frac{1}{14} \cdot 28 \cdot 36 = 216$,
  an der Stelle $3$:“ und die ganze Rechnung in einer eigenen Zeile; bei der Potenz „Die Potenz ist die Zahl an dieser Stelle“.
- **Typischer Fehler** (Knopf „Typischen Fehler zeigen“, unter der Leiter: falsche Gleichung rot, „richtig“ grau und „falsch“ rot auf derselben
  Leiter, Satz mit den Zahlen): wie geplant zuerst „Summe der Logarithmen als Logarithmus der Summe“ (`log-zus-summe`, $\lg 20 + \lg 65$ endet bei
  $1300$, $20 + 65 = 85$ steht woanders) bzw. bei der Potenz „Summe in der Hochzahl als Summe von Potenzen“ (`log-auf-summe`). Das braucht zwei Glieder
  mit Plus (beim Zusammenfassen ohne Zahl davor), also etwa jede dritte dieser Aufgaben; sonst das übersehene Minus (`log-zus-minus`,
  `log-auf-minus`: der abgezogene Pfeil zeigt nach rechts). Beim Einzeln-Ausrechnen ein falscher Wert aus dem Rechenweg als roter Pfeil („An der Stelle
  $2$ steht $10^{2} = 100$, nicht $0{,}01$.“; Reihenfolge Minus vergessen, Kehrwert, Wurzel vertauscht, Hochzahl unter der Wurzel, Faktor zu wenig, …).
  Richtiges und falsches Ende liegen mindestens einen Viertel-Abschnitt auseinander.
- **Wie oft** (je 3000 Nummern der Stufe 1): Bild bei fast allen Aufgaben „einzeln ausrechnen“, 94 % beim Zusammenfassen, 90 % bei der Potenz (sonst
  wäre die Leiter länger als 10 Abschnitte); typischer Fehler bei allen bzw. 92 % und 83 % davon.
- **Wo:** beim Ergebnis (`task.resultLadder`), im freien Modus nach „Richtig!“ und am Ende des Lösungswegs, auf den Lernkarten unter dem Rechenweg
  (Beispiele der Stufe 1; „Potenz und Logarithmus heben sich auf“ zeigt jetzt die Nummer 2, damit der geplante Fehler zu sehen ist). Bei „Bewegung
  reduzieren“ springt das Bild ans Ende.
- **Tests** `logs/ladder.test.ts` (1200 Aufgaben der Stufe 1): Anteil mit Bild, nie in Stufe 2 bis 5; Potenzen an den ganzen Stellen eingelesen
  und nachgerechnet; jede Zahl an einer Pfeilspitze eingelesen und mit Math.log an ihrer Stelle verglichen; Längen unabhängig aus den Gliedern der
  Aufgabe, Ende der Kette gleich dem Ergebnis; Werte gleich denen im Rechenweg; alle Formeln setzbar; falsche Gleichung wirklich falsch, ihre
  Seiten sind das richtige und das falsche Ende; jede Art Fehler kommt vor; Lernkarten. `ui/draw/ladderTimeline.test.ts`: Anfang, Ende, jeder
  Zwischenstand auf der Leiter, Zahl an einer Spitze nur dort, wo sie steht. Browser-Tests in `e2e/logs.spec.ts` (geführt aneinandersetzen und
  Fehler zeigen, frei nach „Richtig!“, Lernkarte mit „Bewegung reduzieren“).
- **Nach der unabhängigen Prüfung** (10 000 Nummern der Stufe 1 mit eigener Rechnung und eigenem Einlesen des LaTeX: jede Pfeilspitze, jede
  Zahl an den ganzen Stellen, jede Gleichung in den Sätzen, jeder typische Fehler und jeder Zwischenstand des Ablaufs; ohne Rechenfehler). Behoben:
  „Ein Minus dreht ihn um“ stand nach dem Satz zum Strecken und meinte dann den falschen Pfeil oder stand allein ohne Bezug; jetzt „Ein Minus
  davor dreht den Pfeil um“ bzw. bei $-2\log_{3} 5$ „Die Zahl davor streckt den Pfeil, das Minus dreht ihn um“. Der Satz am Anfang galt nicht für
  Zahlen ohne Logarithmus; jetzt mit „Eine Zahl ohne Logarithmus ist der Pfeil bis zu dieser Potenz der Basis: $-2 = \lg\frac{1}{100}$.“ Neuer
  Test: Jede Gleichung in den Sätzen ist auf allen Seiten gleich, jede genannte Stelle passt zu ihrer Zahl.

## Lücken, Pole und Nullstellen: so gebaut (Schritt 6a-1)

- **Tätigkeit „Funktion untersuchen“** (fuchsia, Gebiet Differentialrechnung nach „Ableiten“, Bild: zwei Äste an einer gestrichelten
  Polstelle, ein Ast mit Kringel). Zwei Gruppen wie bei „Ableiten“: Funktionen („Gebrochen-rational“; e-Funktion, ln und Polynome
  kommen mit Schritt 8) und Fragen („Definitionsbereich und Lücken“, „Nullstellen mit Ordnung“; „Vorzeichen“ kommt mit 6a-2).
  Nummern `luecken.3-4711` und `nullstellen.3-4711` (die Frage, mit der die Aufgabe beginnt); bis Stufe 2 fragt eine Aufgabe eine
  Frage, ab Stufe 3 etwa jede zweite beide, wenn beide angekreuzt sind. Im Klausur-Überblick führt Aufgabe 1 mit „Bausteine
  üben“ hierher; die Klausuraufgabe kommt mit 6b.
- **Funktionen** (`src/engine/curve/`): Zähler und Nenner als Zahl mal Linearfaktoren $(x - a)^m$ mit ganzen Nullstellen und
  höchstens einem Faktor $x^{2} + q$ ohne Nullstelle. Daraus rechnet die Engine exakt Lücken (hebbar, wenn der Faktor oben mindestens
  so oft steht wie unten, sonst Pol mit der Ordnung, die nach dem Kürzen unten bleibt), Nullstellen (nur aus $D_f$) mit Ordnung,
  die gekürzte Form und den Wert an einer hebbaren Lücke. Wie die Funktion dasteht, ist eine eigene Schreibweise: zerlegt, mit der
  Zahl ausmultipliziert ($2x - 6$), als $(a - x)$, ganz ausmultipliziert (auch aufsteigend geordnet), Zahl oder $x$ vor der Klammer,
  ein Faktor vorn und der Rest ausmultipliziert.
- **Stufen** (nur Verschachtelung): 1 zerlegt, ein bis zwei Stellen im Nenner, manchmal eine gemeinsame; 2 quadratisch
  ausmultipliziert ($x$ ausklammern, binomische Formeln, Vieta, Zahl vor $x^2$), Pol nach dem Kürzen, Wert an der hebbaren Lücke;
  3 dritten Grades mit $x$ ausklammern, $x^{2} + q$, hebbare Lücke mit Wert 0, beide Fragen zusammen; 4 Nullstelle raten und
  Polynomdivision, ausmultiplizierte dritte Potenz, teilweise zerlegt, $(a - x)$ gegen $(x - a)$, Pole bis zur dritten Ordnung; 5 bis
  vierten Grades, zwei gemeinsame Faktoren (hebbare Lücke und Pol nach dem Kürzen in einer Funktion).
- **Rechenweg** wie im Skript: Nenner zerlegen, Definitionsbereich aus dem ungekürzten Bruch, Zähler zerlegen, kürzen (ab Stufe 2,
  wenn es mindestens zwei typische Fehler gibt; sonst steht die gekürzte Form in der Erklärung), Art jeder Lücke, Wert an einer
  hebbaren Lücke (ab Stufe 2), Nullstellen mit Ordnung. Beim Zerlegen bleiben Faktoren, die schon dastanden, vorn stehen; die
  Erklärung rechnet jeden Teil vor (ausklammern, Nullstelle raten mit Polynomdivision, binomische Formel, Vieta mit Produkt und Summe).
- **Typische Fehler** (Vorsilbe `unt-`, 28, je mit Text, Katalogbeispiel und Karte in `curve/curveErrorRules.ts`, in dieser Reihenfolge): Vorzeichen der Nullstelle eines Faktors, Vieta mit falscher Summe,
  binomische Formeln verwechselt, $x^{2} + 4$ zerlegt, $x$ beim Ausklammern verloren, Zahl vor $x^n$ verloren, geratene Nullstelle mit
  falschem Faktor abgespalten; Definitionsbereich nach dem Kürzen, Nullstellen des Zählers ausgeschlossen, bei $x^2 = a^2$ nur eine
  Lösung; Faktor ganz weggekürzt trotz verschiedener Hochzahlen, Rest auf der falschen Seite, Minus bei $(a - x)$ vergessen, $0$ statt
  $1$ nach dem Kürzen, Zahl verloren, $(x + a)$ gegen $(x - a)$ gekürzt, aus einer Summe gekürzt; hebbare Lücke als Pol und umgekehrt;
  Hochzahl übersehen, Ordnung mit dem Grad des Nenners verwechselt, Ordnung vor dem Kürzen; $\frac{0}{0} = 1$, Wert $0$, „kein
  Grenzwert“, nur in den Zähler eingesetzt; Lücke als Nullstelle, Nullstellen des Nenners als Nullstellen. „Nicht vollständig gekürzt“
  ist keine falsche Antwort, weil der Wert derselbe bleibt.
- **Lernkarten** (Ordner „Funktion untersuchen“): Zähler und Nenner zerlegen, Definitionsbereich, Kürzen, hebbare Lücke oder Pol,
  Ordnung, Wert an einer hebbaren Lücke, Nullstellen; Beispiele sind Aufgaben des Baukastens mit Rechenweg.
- **Frei:** vorerst geführt (wie „Definitionsbereich und Wertemenge“); Eintippen kommt mit der Klausuraufgabe in 6b.
- **Tests** (`curve/curveTasks.test.ts`): je Stufe und Frage 200 Aufgaben, gegen die angezeigte Funktion mit Kommazahlen geprüft
  (Lücken, Ordnung aus dem Wachstum an der Stelle, Nullstellen, Wert an der Lücke, jede Zerlegung und gekürzte Form; jede falsche
  Antwort hat einen anderen Wert), Formeln lesbar, Abwechslung (100 Formen unter 200, keine über 3 %), jeder Fehler kommt vor und
  steht auf genau einer Karte, Ziehen nur mit angekreuzten Fragen; Browser-Test `e2e/curve.spec.ts`. Die unabhängige Prüfung rechnete
  5 200 Aufgaben mit eigener Polynomrechnung nach (Mathematik ohne Befund); behoben: Beim Wert an der hebbaren Lücke rechneten die
  Erklärung und „nur in den Zähler eingesetzt“ mit ungekürzten Zahlen statt mit der angezeigten Form, auf der Karte „Hebbare Lücke
  oder Pol“ fehlten die Bedingungen $v(a) \ne 0$.

## Vorzeichenschema: so gebaut (Schritt 6a-2)

- **Frage „Vorzeichen“** (Baustein `vorzeichen`, Nummern `vorzeichen.3-4711`, Code 88) in der Gruppe „Fragen“: in jeder Stufe allein,
  ab Stufe 3 in etwa jeder zweiten Nummer mit „Definitionsbereich und Lücken“, „Nullstellen mit Ordnung“ oder beiden (beide doppelt
  so oft). Nummern zu Lücken und Nullstellen fragen wie seit 6a-1, ihre Aufgaben bleiben gleich. Die Stufe sagt wie bisher nur, wie
  verschachtelt die Funktion dasteht. Eine Aufgabe mit Vorzeichen hat mindestens einen Pol und zwei bis vier Stellen.
- **Schritte:** Nenner und Zähler zerlegen wie bisher, dann „Stellen im Vorzeichenschema“ (fällt weg, wenn Lücken und Nullstellen
  schon gefragt waren): alle Stellen der Größe nach mit N1, N2 (Nullstelle mit Ordnung), P1 bis P3 (Pol mit Ordnung) oder H
  (hebbare Lücke; Zeichen der App, die Unterlagen kennen nur N und P). Dann „Vorzeichenschema“: vier Tabellen zum Auswählen (oben
  die Stellen, darunter $f(x)$ mit $\oplus$ und $\ominus$ zwischen den Stellen und N1, P2, H an den Stellen). Die Erklärung beginnt
  rechts mit dem Leitterm ($f(x) \approx \frac{-x^{3}}{2x^{2}} = -\frac{1}{2}x$), geht nach links (VZW nur bei ungerader Ordnung),
  kontrolliert links mit $x \to -\infty$ und zeigt die Faktoren der gekürzten Form in Zeilen (eine negative Zahl als eigene Zeile,
  $x^{2} + q$ immer $\oplus$). Unter „Bisher“ und beim Ergebnis steht das Schema mit einer Zeile „VZW“ bzw. „kein VZW“ (klein und
  zweizeilig, damit es am Handy passt).
- **Hebbare Lücke:** Es zählt die Hochzahl, die nach dem Kürzen im Zähler bleibt: meist keine (kein VZW), bei Wert 0 mit ungerader
  Hochzahl wechselt $f$ dort das Vorzeichen.
- **Typische Fehler** (drei neue, Karte „Vorzeichenschema“): ganz rechts mit dem falschen Vorzeichen begonnen (`unt-sign-lead`), auch
  an einer Stelle gerader Ordnung gewechselt (`unt-sign-even-change`), Pol vergessen (`unt-sign-pole-forgotten`, auch bei den
  Stellen). Dazu an dieser Stelle die schon bekannten: hebbare Lücke als Pol, Ordnung vor dem Kürzen, $x^{2} + q$ zerlegt, bei den
  Stellen auch Vorzeichen der Nullstelle, Hochzahl übersehen, Nennernullstelle als Nullstelle, Lücke als Nullstelle, $x$ verloren.
- **Tests** (`curve/curveTasks.test.ts`): je Stufe und Fragen 200 Aufgaben; die Stellen mit Art und Ordnung und das Vorzeichen in
  jedem Stück werden an der angezeigten Funktion mit Kommazahlen nachgerechnet, jede falsche Liste und jedes falsche Schema weicht
  davon ab; die Faktoren in Zeilen ergeben malgenommen die Zeile von $f$; Leitterm und Kontrolle links haben das Vorzeichen von
  $f(\pm 1000)$; jede Zeile der Faktoren passt zu ihrem Faktor, Zähler durch Nenner ist $f$ mal eine positive Zahl; der Gang nach
  links und die Zeile VZW/kein VZW unter „Bisher“ stimmen an jeder Stelle. Katalogbeispiele, „Bisher“ und Ergebnis lassen sich
  setzen. Browser-Test in `e2e/curve.spec.ts`. Die unabhängige Prüfung rechnete 7 102 Aufgaben mit eigener Polynomrechnung nach
  (Mathematik und Regeln ohne Befund); ergänzt wurden die Tests für Faktoren-Tabelle, Gang nach links und VZW-Zeile.

## Bild Graph entsteht mit: so gebaut (Schritt 6a-3)

- **Bild** (`curve/sketch.ts`, Oberfläche `ui/draw/CurveSketch.tsx`): oben das Koordinatensystem (320 × 200), darunter das Schema als
  Streifen wie die Tabelle (oben die Stellen, darunter N1, P2, H und dazwischen $\oplus$ bzw. $\ominus$). Lücke mit noch offener Art grau
  gestrichelt, Pol violett gestrichelt, Nullstelle als Punkt auf der Achse, hebbare Lücke als Strich mit „H“ an der Achse, sobald ihr
  Wert feststeht als Kringel auf dieser Höhe. Mit dem Schema sind die Felder über (⊕, blaugrün) bzw. unter der Achse (⊖, orange) getönt.
  Neues hat einen blassen Hof, darunter ein Satz („Im Bild: Pol 2. Ordnung bei $x = 1$ …“).
- **Wann:** nach der Antwort in der grünen Rückmeldung der Schritte Definitionsbereich, Art jeder Lücke, Wert an der hebbaren Lücke,
  Nullstellen, Stellen (nur mit einer neuen Stelle) und Vorzeichenschema; nie vorher, und nichts vor seinem Schritt (Höhe des Kringels
  erst mit dem Wert, Felder erst mit dem Schema, Kurve erst beim Ergebnis). Beim Ergebnis und auf den Lernkarten alles mit der Kurve,
  das Schema nur, wenn danach gefragt war; „Nachzeichnen“ (2,6 s, bei „Bewegung reduzieren“ gleich fertig).
- **Typischer Fehler** beim Ergebnis: mit Vorzeichenschema der rechteste Pol ungerader Ordnung vergessen (Felder links davon rot auf der
  falschen Seite, das Zeichen im Streifen rot, P durchgestrichen), sonst die hebbare Lücke als Pol (rot gestrichelt); ohne passende Stelle
  kein Knopf.
- **Ausschnitt** (`sketchFigure`, erst beim Zeigen): alle Stellen und die $y$-Achse, Rand mindestens 1,5; Höhe symmetrisch, das Doppelte
  des mittleren Betrags abseits der Pole, mindestens so hoch, dass jeder breite Ast auf einem Zehntel seiner Breite zu sehen ist und jeder
  Kringel deutlich im Bild liegt. Schmale Äste (unter 15 % der Breite) heben die Höhe höchstens aufs Dreifache; liegt einer dann ganz
  außerhalb, zeigt ein Pfeil, ob darüber oder darunter (etwa 8 % der Aufgaben). Kurve aus der gekürzten Form, zu den Polen hin dichter,
  bis über den Bildrand.
- **Tests** (`curve/sketch.test.ts`, je Stufe und Fragen 120 Aufgaben): Bild genau an den Schritten mit neuem Merkmal, nichts vor seinem
  Schritt, nichts geht verloren; beim Ergebnis Stellen, Ordnungen und Kringel gegen die angezeigte Funktion (Parser, Kommazahlen), Felder
  mit dem Vorzeichen von $f$; Kurve auf $f$, kein Stück über einen Pol, jeder Ast zu sehen oder als verdeckt gemeldet (dann wirklich
  außerhalb und schmal), am Pol über den Rand; Fehler: welcher Pol, genau die Felder links davon rot, die Kurve dort auf der anderen
  Seite; Sätze setzbar; Lernkarten. Browser-Tests in `e2e/curve.spec.ts`.

## Asymptoten: so gebaut (Schritt 6b-1)

- **Frage „Asymptoten und Randverhalten“** (Baustein `asymptoten`, Nummern `asymptoten.3-4711`, Code 89; 85 bleibt frei) als vierte Frage in
  „Funktion untersuchen“: in jeder Stufe allein, ab Stufe 3 in etwa jeder zweiten Nummer mit Lücken, Nullstellen, Vorzeichen, Lücken und
  Vorzeichen oder allem (wie in der Klausur). Alle anderen Nummern bauen dieselbe Aufgabe wie vorher. Welcher Gradunterschied kommt, steht je
  Nummer vorab fest (Stufe 1 und 2 etwa gleich oft $y = 0$, waagrecht und schräg, ab Stufe 3 meist schräg wie in der Klausur). Nur
  Unterschiede bis 1 (ein größerer kommt in den Unterlagen nicht vor).
- **Schritte** (wie in der Klausur vor dem Vorzeichenschema): „Senkrechte Asymptoten“ (nur ohne „Definitionsbereich und Lücken“; an den
  Polen, nicht an hebbaren Lücken), dann bei schräger Asymptote „Polynomdivision“ und „Asymptote für x gegen unendlich“, bei waagrechter
  erst die Asymptote aus den Leitkoeffizienten und dann die Division (für den Rest), bei $y = 0$ ohne Division; zum Schluss „Annäherung“
  (für $x \to +\infty$ und $x \to -\infty$ getrennt von oben oder unten, aus dem Leitglied des Rests, bei $y = 0$ aus dem Leitterm von $f$).
  Die Division teilt die gekürzte Form ausmultipliziert; die Erklärung rechnet sie Glied für Glied vor (teilen, mal Nenner, abziehen), je
  Teilschritt ein Absatz. Hat sie weniger als zwei typische Fehler (Nenner wie $x^{2}$), steht sie in der Erklärung der Asymptote (schräg)
  bzw. der Annäherung (waagrecht). Geteilt wird ohne gemeinsame Zahl und mit positivem Leitkoeffizienten im Nenner, wie im Schritt „Kürzen“.
- **Zahlen:** Das Polynom $h$ hat bis Stufe 2 ganze Zahlen, darüber auch Brüche mit Nenner 2 oder 3 (Leitkoeffizient des Nenners); der Rest
  hat über dem gekürzten Nenner immer ganze Zahlen. Die Kurve kreuzt ihre Asymptote höchstens bis $\lvert x\rvert = 8$ (sonst zeigte das
  Bild am Rand die falsche Seite).
- **Typische Fehler** (14 neue, je mit Text und Katalogbeispiel): Grade falsch verglichen, großen und kleinen Grad vertauscht, Leitkoeffizienten
  falsch herum, Minus vor der höchsten Potenz übersehen, vordere Zahlen statt Leitkoeffizienten (bei aufsteigender Schreibweise), schräge
  Asymptote nur aus den Leittermen, Rest zur Asymptote gezählt, senkrechte Asymptoten an den Nullstellen des Zählers (Karte „Asymptoten“);
  beim Abziehen ein Vorzeichen falsch, nur mit der höchsten Potenz des Nenners zurückmultipliziert, Minus vor dem Rest verloren (Karte
  „Polynomdivision“); falsche Seite, für $x \to -\infty$ das Vorzeichen von $x$ nicht beachtet, Vorzeichen von $f$ statt des Rests (Karte
  „Annäherung an die Asymptote“). Dazu an ihrer Stelle die schon bekannten (hebbare Lücke als Pol, Vorzeichen der Nullstelle, $x$ verloren,
  $x^{2} + q$ zerlegt).
- **Bild:** nach den senkrechten Asymptoten die Pole (Ordnung noch offen: nur „P“), nach der Asymptote die Gerade violett gestrichelt mit Hof,
  nach der Annäherung die Enden der Kurve am linken und rechten Rand (je 14 % der Breite, auf der Seite der Annäherung). Mit Asymptote ist der
  Ausschnitt breiter (Rand mindestens 4) und so hoch, dass Asymptote und Kurve an beiden Rändern zu sehen sind. Beim Ergebnis die Asymptote
  mit der ganzen Kurve; „Typischen Fehler zeigen“ bei schräger Asymptote mit Achsenabschnitt: rot die Gerade nur aus den Leittermen.
- **Tests** (`curve/curveTasks.test.ts`, `curve/sketch.test.ts`): je Stufe und Fragen 200 Aufgaben gegen die angezeigte Funktion mit Kommazahlen:
  senkrechte Asymptoten = Pole, Division hat den Wert von $f$ (falsche nicht), $f$ minus Asymptote geht für $x = \pm 10^{3}$ bis $\pm 10^{5}$
  gegen 0 und die Asymptote ist eine Gerade, jede falsche Gerade bleibt weg von $f$, die Seite der Annäherung ist das Vorzeichen von $f$ minus
  Asymptote; im Bild Asymptote und Enden an beiden Rändern zu sehen und auf der richtigen Seite, der Fehler mit derselben Steigung, aber
  verschoben. Abwechslung, Fehler und Karten wie bisher; Browser-Test in `e2e/curve.spec.ts`. Die unabhängige Prüfung rechnete 8 000 Aufgaben
  mit eigener exakter Polynomrechnung nach (Mathematik ohne Befund, alte Nummern unverändert); behoben: Der Fehlertext „nur die Leitterme“
  sagte „kommt ihr nie nahe“ (die Kurve kann die falsche Gerade schneiden, nur der Abstand für $x \to \pm\infty$ bleibt), die Erklärung der
  senkrechten Asymptoten nannte die Ordnung der Pole, die das Vorzeichenschema danach fragt, die Division teilte manchmal mit einem
  gemeinsamen Zahlenfaktor (Rest ungekürzt), bei waagrechter Asymptote ohne Divisionsschritt fehlte der Rechenweg zum Rest. Tests dafür
  ergänzt.

## Klausuraufgabe gebrochen-rationale Funktion: so gebaut (Schritt 6b-2)

- **Aufgabe 1** (`mathExam/rationalFunction.ts`): Funktion aus dem Baukasten der Tätigkeit in Stufe 4 (gut zwei Drittel) oder 5 mit eigener Einstellung
  für die Klausur (`examConfig`: mindestens eine eigene Nullstelle im Zähler, gemeinsamer Faktor nur für eine hebbare Lücke, sonst höchstens „unten
  öfter“). Plan je Nummer: Asymptote schräg 60 %, waagrecht 25 %, $y = 0$ 15 %; hebbare Lücke in etwa jeder fünften (nur ältere Klausuren);
  meist eine doppelte Nullstelle. Geht der Plan nicht auf (hebbare Lücke, doppelte Nullstelle und $y = 0$ passen in Stufe 4 nicht zusammen), erst
  ohne Wunsch zur doppelten Nullstelle, dann ohne hebbare Lücke. 8 bis 12 Punkte (meist 10 bis 11), alles zuerst auf Papier.
- **Teile wie in der Klausur:** a) Nenner zerlegen (1), Definitionsbereich (1), kürzen (½, wenn es den Schritt gibt), Art aller Lücken in einer Frage (1;
  falsch ist jeweils eine Lücke mit dem typischen Fehler ihres Schritts, die Frage nennt keine Stelle), Wert an der hebbaren Lücke (½); b) Zähler zerlegen
  (1), Nullstellen mit Ordnung (1), Schnittpunkt mit der $y$-Achse (½); c) senkrechte Asymptoten (½), Polynomdivision (1), Asymptote (1), Annäherung (1);
  d) Vorzeichenschema (2). Fragen ohne frühere Ergebnisse desselben Teils: Wert „an der hebbaren Lücke“ ohne Stelle, Division ohne die gekürzte Form,
  Annäherung ohne die Asymptote.
- **Eintippen** (`mathExam/curveEntries.ts`, Tastatur `curve` mit Semikolon, $x$, Hochzahlen, Klammern; Hinweis über den Kästchen): $D_f$ als
  „$\mathbb{R} \setminus \{\ldots\}$“, Nullstellen jede so oft wie ihre Ordnung ($7; 7; -8$, wie $x_{1,2} = 7$ in den Musterlösungen), senkrechte
  Asymptoten, mehrere Stellen mit Semikolon (Komma und `{,}` zählen auch), Reihenfolge egal; $f(0)$ und der Wert an der hebbaren Lücke als Zahl
  (ungekürzt halbe Punkte); die Asymptote als Term in $x$. Erkannt werden die Fehler der falschen Antworten (gleiche Werte).
- **Folgefehler:** Das Vorzeichenschema in d) rechnet mit den eigenen Ordnungen aus a) (Art der Lücken) und b) (Nullstellen, auch eingetippt) weiter.
- **Schnittpunkt mit der $y$-Achse** auch in der Tätigkeit: Schritt „achse“ nach den Nullstellen (eigener Zufall aus der Funktion, die übrigen Schritte
  bleiben gleich), $S_y\left(0 \mid f(0)\right)$ oder „kein Schnittpunkt, denn $0 \notin D_f$“ (Pol oder hebbare Lücke bei 0); vier neue typische Fehler
  (Quotient der Leitkoeffizienten, Minus beim Einsetzen verloren, nur den Zähler ausgerechnet, Schnittpunkt an einer Lücke) und an dieser Stelle die
  bekannten „Nullstellen des Zählers ausgeschlossen“ und „Nenner-Nullstelle als Nullstelle“; Lernkarte „Schnittpunkt mit der $y$-Achse“; im Bild der
  Punkt auf der $y$-Achse.
- **Bild:** nach der Abgabe die ganze Kurve („Graph entsteht mit“ beim Ergebnis, mit Schema, Asymptote und Schnittpunkt).
- **Tests** (`mathExam/rationalFunction.test.ts`): Gegenprobe an der angezeigten Funktion mit Kommazahlen (Lücken mit Art und Ordnung, Nullstellen mit
  Ordnung, $f(0)$, Pole, Asymptote, Vorzeichen in jedem Stück), Eintippen (richtig gibt alle Punkte, jede falsche Antwort eingetippt wird als ihr Fehler
  erkannt, andere Reihenfolge, Komma), halbe Punkte bei ungekürzt, Folgefehler in d), keine Frage zeigt ein früheres Ergebnis desselben Teils, Anteile
  wie in den Altklausuren, Abwechslung; in der Tätigkeit $f(0)$ gegen die angezeigte Funktion und der Punkt im Bild; Browser-Test in
  `e2e/math-exam.spec.ts`. Die unabhängige Prüfung rechnete 1 500 Klausuraufgaben und 4 800 Aufgaben der Tätigkeit mit eigener exakter Rechnung nach
  (Mathematik, falsche Antworten, etwa 18 000 eingetippte Fehler und 9 000 Folgefehler ohne Befund); behoben: Eine eingetippte Nullstelle, die keine
  ganze Zahl ist, erschien im Schema von d) als Kommazahl mit Punkt (jetzt bleibt d) beim richtigen Schema); ergänzt: Test für den Folgefehler aus
  den Nullstellen, gewählt und eingetippt.

## Skizze wählen und Herauszoomen: so gebaut (Schritt 6b-3)

- **Frage „Skizze“** (Baustein `skizze`, Nummern `skizze.3-4711`, Code 90) als fünfte Frage in „Funktion untersuchen“: bis Stufe 2 allein (nach dem
  Zerlegen nur die Skizze), ab Stufe 3 in etwa jeder zweiten Nummer nach Vorzeichen, Asymptoten, beidem oder der ganzen Untersuchung (doppelt so
  oft). Alle anderen Nummern bauen dieselbe Aufgabe wie vorher. Schritt „Skizze“ zum Schluss: „Welche Skizze passt zu $f$?“ mit immer vier Skizzen
  im selben Ausschnitt (der des Bilds „Graph entsteht mit“ mit Asymptote); unter jeder Skizze nur die Stellen, sonst keine Zahlen. Die Erklärung
  geht Merkmal für Merkmal durch (jede Stelle mit Ordnung und was die Kurve dort tut, Asymptote mit Annäherung, Vorzeichen ganz rechts). Beim
  Ergebnis stehen Pole, Nullstellen und Asymptote, wenn nicht schon danach gefragt war.
- **Falsche Skizzen** (`curve/sketchChoice.ts`), jede selbst ein stimmiger Graph mit genau einem typischen Fehler:
  - überall auf der falschen Seite der $x$-Achse ($-f$, neuer Fehler „Vorzeichen“; erst nach den anderen gewählt, weil er schon am Vorzeichen ganz
    rechts auffällt);
  - zwei benachbarte Stellen mit der falschen Art (berührt statt durchgeht, Äste gleich statt entgegengesetzt), also ein Feld auf der falschen
    Seite: nur in kleinen Umgebungen der beiden Stellen anders gerechnet, außen genau $f$, darum Asymptote und Annäherung wie bei $f$; drei neue
    Fehler je nachdem, ob es zwei Nullstellen, zwei Pole oder eine Nullstelle und ein Pol sind; nur, wenn im Feld ein Stück Kurve gut zu sehen ist;
  - hebbare Lücke als Pol 2. Ordnung (bekannter Fehler);
  - an einem Ende auf der falschen Seite der Asymptote (bekannter Fehler; nicht bei $y = 0$, dort hieße das eine Nullstelle mehr);
  - außen an eine falsche Asymptote (bekannte Fehler: Grade falsch verglichen, Leitkoeffizienten falsch herum, schräg nur aus den Leittermen).
  Nur Skizzen, die außen auf derselben Seite der $x$-Achse bleiben und sich deutlich (mindestens 15 % der Höhe) von $f$ und voneinander unterscheiden
  (zwei falsche Asymptoten können nah beieinander liegen); verschiedene Fehler zuerst. Gibt es keine drei, zieht die Nummer eine andere Funktion. Falsch gewählt: Der falsche Bereich ist rot hinterlegt. Die Beschreibung
  in Worten (für Vorlesehilfen und als Text in der Klausur) kommt aus denselben Merkmalen.
- **Bild „Herauszoomen“** (`sketch.ts`: `zoomViews`, `zoomCaption`; Knopf im Bild beim Ergebnis mit Asymptote, auch in der Klausur und auf den
  Lernkarten): Der Ausschnitt wird in 3 s zweimal viermal so breit (bei schräger Asymptote wächst die Höhe mit), das Schema darunter blendet aus;
  danach ein Satz mit dem Abstand der Kurve zur Asymptote am rechten Rand (verglichen mit dem ersten Ausschnitt nur, wenn er dort größer war: nahe
  einer Nullstelle entfernt sich die Kurve erst noch). „Zurück zum Ausschnitt“; bei „Bewegung reduzieren“ gleich ganz herausgezoomt.
- **Klausuraufgabe 1** mit Teil e) „Skizziere den Graphen von $f$ mit allen Asymptoten.“ (1 Punkt, erst auf Papier, dann die vier Skizzen); die
  Annäherung zählt jetzt ½, zusammen 9,5 bis 12 Punkte. In der Auswertung „Deine Antwort“ (falscher Bereich rot) und „Richtig“ als Skizzen.
- **Ergebnis der Tätigkeit:** die Annäherung in zwei Zeilen (in einer ragte sie am Handy hinaus, auch schon bei den Asymptoten aus 6b-1).
- **Tests** (`curve/curveTasks.test.ts`, `curve/sketch.test.ts`, `mathExam/rationalFunction.test.ts`): je Stufe und Fragen 200 Aufgaben gegen die
  angezeigte Funktion: Die richtige Skizze ist der Graph von $f$, jede falsche weicht im Ausschnitt um mindestens 15 % der Höhe ab, keine zwei sind
  gleich, und die Beschreibung jeder Skizze passt zu ihrer Kurve (Berühren und Durchgehen, Richtung der Äste, Kringel, Asymptote an beiden Rändern,
  Seiten der Annäherung); Herauszoomen: Ausschnitte, Asymptote im Bild, Abstand am Rand auf derselben Seite, der Satz vergleicht nur, wenn es stimmt;
  Klausur mit Teil e). Browser-Tests in `e2e/curve.spec.ts` und `e2e/math-exam.spec.ts`. Die unabhängige Prüfung rechnete 21 000 Skizzen aus 5 100
  Aufgaben und 150 Klausuraufgaben mit eigener Rechnung an der angezeigten Funktion nach (im Bild ohne Befund); behoben: Bei schräger Asymptote
  hätte die Skizze mit falscher waagrechter Asymptote weit außerhalb des Bilds eine Nullstelle mehr gebraucht (jetzt wird bis zum Zehntausendfachen
  der Breite geprüft, ein Test prüft jedes Feld auf ein festes Vorzeichen bis dorthin); der Vorlesetext der Skizzen enthielt LaTeX-Befehle
  (`sketchLabel`).

## Tangenten: so gebaut (Schritt 7a)

- **Frage „Tangenten“** (Baustein `tangenten`, Nummern `tangenten.3-4711`, Code 91) als sechste Frage in „Funktion untersuchen“, immer allein. Dazu
  in der Gruppe „Funktionen“ die Bausteine „Polynome“ und „Mit e-Funktion“ (vorerst nur mit Tangenten spielbar); eine Nummer hat vorab eine der
  drei Funktionen, darum kommen nur angekreuzte. Eigene Rechnung in `curve/tangentFns.ts` und `curve/tangentTasks.ts`.
- **Arten:** „Tangente an einer Stelle“ (Ableitung, Berührpunkt und Steigung, Tangentengleichung) und „waagrechte Tangenten“ (Ableitung,
  $f'(x) = 0$ lösen, Art jeder Stelle über den Vorzeichenwechsel von $f'$, Gleichungen $y = f(x_0)$); in Stufe 5 auch beides in einer Aufgabe.
  Gebrochen-rational in Stufe 1 nur an einer Stelle.
- **Funktionen**, jede rückwärts aus ihrer Ableitung gebaut, damit die waagrechten Tangenten an ganzen Stellen liegen:
  - Polynome: $f' = c \cdot \prod (x - r)$ mit ganzen $r$; Stufe 1 Parabel und kubisch, 2 dazu $ax^4 + bx^2 + c$, 3 Sattelpunkt (doppelte
    Nullstelle von $f'$) und drei Extrema, 4 auch Brüche vor den Potenzen und kubisch nur mit Sattelpunkt, 5 dreifache Nullstelle von $f'$
    (Extremum, obwohl $f'' = 0$) und fünften Grades mit Sattelpunkt.
  - Gebrochen-rational: $\frac{ax + b}{x - r}$ (keine waagrechte Tangente), $\frac{a(x^2 + px + q)}{x - r}$ mit Extrema bei $r \pm s$,
    $\frac{a(x + p)}{x^2 + q}$ mit Extrema bei $-p \pm s$.
  - Mit e-Funktion: $a\,e^{kx} - akx + c$ (eine Stelle bei 0), $P(x)\,e^{kx}$ mit $P' + kP$ aus ganzen Nullstellen ($k = \pm 1$, ab Stufe 4 auch
    $\pm 2$; doppelte Nullstelle gibt einen Sattelpunkt), ab Stufe 4 $A\,e^{\pm x}\sin x$ bzw. $\cos x$: $f'(x) = 0$ wird zu $\tan x = \pm 1$, also
    $x_n = \pm\frac{\pi}{4} + n\pi$; Hoch- und Tiefpunkte wechseln sich ab (Periode $2\pi$).
- **Werte exakt** als Summen $c \cdot e^{n}$ mit Brüchen $c$ (`EVal`): Berührpunkt, Steigung, Tangente $t(x) = m\,x + b$ (mit $e$ als
  „$3e \cdot x - 2e$“), Höhen der waagrechten Tangenten.
- **Typische Fehler** (34, Vorsilbe `unt-tan-`, dazu `unt-root-sign`, `unt-x-lost`, `unt-vieta-pair` vom Zerlegen):
  - Ableitung (Karte „Ableiten für Tangenten“): Potenzregel ohne Verringern bzw. ohne Faktor, Zahl stehen gelassen, Produktregel nur mit einem
    Summanden oder als Produkt der Ableitungen, innere Ableitung von $e^{kx}$ vergessen, $e^{kx}$ wie eine Potenz, Quotientenregel vertauscht,
    Nenner nicht quadriert, Zähler und Nenner einzeln, $(\cos x)' = \sin x$.
  - Tangente an einer Stelle (Karte „Tangente an einer Stelle“): Höhe und Steigung vertauscht, Stelle mit falschem Vorzeichen, $e^{0} = 0$ bzw. $e$,
    $2^{3} = 2 \cdot 3$, $(x + x_0)$, $f(x_0)$ als Achsenabschnitt, Normale; beim Berührpunkt auch die Folgefehler der falschen Ableitungen.
  - Waagrechte Tangenten (Karte „Waagrechte Tangente: Hochpunkt, Tiefpunkt oder Sattelpunkt“): eine Lösung vergessen, nicht durch die Zahl vor $x$ geteilt, Nennernullstelle,
    $e^{kx} = 0$, $\ln 1 = 1$, „$e^{kx} = 1$ hat keine Lösung“, nur eine Lösung der Tangens-Gleichung, Periode $2\pi$, Vorzeichen beim Umformen zum
    Tangens; Hoch- und Tiefpunkt vertauscht, Sattelpunkt als Extremum, Extremum übersehen, aus $f''(x_0) = 0$ auf „kein Extremum“, alle Stellen
    derselben Art; $x = x_0$ statt $y = f(x_0)$, $y = 0$.
- **Bild beim Ergebnis** (`curve/tangentGraph.ts`, gezeichnet von `FunctionGraph`): Graph von $f$ mit der Tangente über die ganze Breite und dem
  Berührpunkt $B$, waagrechte Tangenten als kurze Striche an H, T und S, Pole gestrichelt; „Typischen Fehler zeigen“: rot die Gerade mit
  $(x + x_0)$ (bei $x_0 = 0$ die Normale), wenn sie im Bild liegt. Auch auf den drei Lernkarten unter dem Rechenweg. Das Ziehen der Berührstelle
  kommt in 7d.
- **Klausur-Überblick:** Aufgabe 5 „Tangenten“ führt mit „Bausteine üben“ hierher (Polynome, gebrochen-rational, mit e-Funktion, Tangenten); die
  Klausuraufgabe kommt in 7c.
- **Tests** (`curve/tangentTasks.test.ts`): je Stufe, Funktion und Art 120 Aufgaben gegen die angezeigte Funktion (Parser, Kommazahlen,
  Ableitung als Differenzenquotient): richtige Ableitung, jede falsche weicht ab; Berührpunkt und Steigung; Tangente geht durch $B$ mit der
  Steigung $f'(x_0)$, falsche sind andere Geraden; jede Stelle hat $f' = 0$, jeder Vorzeichenwechsel von $f'$ zwischen $-10$ und $10$ liegt an einer
  genannten Stelle oder an einem Pol; Art numerisch; Höhen; periodisch $f' = 0$ an fünf Stellen und kein Wechsel dazwischen; Formeln setzbar; Bild
  (Kurve auf $f$, Tangente mit der richtigen Steigung, Fehler geht nicht durch $B$); Abwechslung (100 Formen unter 200, keine über 3 %); Ziehen nur
  mit angekreuzter Funktion; jeder Fehler kommt vor und steht auf seiner Karte; kein „+ −“ und kein „1 ·“ in den Texten, waagrechte Striche im
  Bild kurz. Browser-Test `e2e/tangents.spec.ts`. Die unabhängige Prüfung rechnete 4950 Aufgaben mit eigener Rechnung nach (Mathematik ohne
  Befund); behoben: doppeltes Vorzeichen im Rechenweg der Produktregel, waagrechte Tangente an der Stelle 0 über die ganze Bildbreite, drei
  Texte zu „Warum ist das falsch?“, die in manchen Aufgaben die Lösung vorrechneten; dazu mehr Abwechslung bei $e^{\pm x}$ mal Sinus oder
  Kosinus (mehr Zahlen davor, manchmal eine Zahl dazu) und Parabeln auch mit waagrechter Tangente (neuer Fehler „nicht durch die Zahl vor $x$
  geteilt“).

## Weitere Tangenten: so gebaut (Schritt 7b)

- **Arten** ab Stufe 3 neben „an einer Stelle“ und „waagrecht“ (Gewichte in `KIND_WEIGHTS`; gezogen wird nur, was es mit der Funktion der
  Nummer gibt, `tangentKindsAt`): „Liegt ein Punkt auf der Tangente?“ (`probe`, Stufe 3 und 4), Tangente durch einen Punkt außerhalb
  (`durch`), Parameter so wählen (`parameter`), parallele Tangenten (`parallel`). Rechnung der drei letzten in `curve/tangentKinds.ts`, die
  Punktprobe in `curve/tangentTasks.ts`, gemeinsame Schritte in `curve/tangentSteps.ts`. Jede Aufgabe wird rückwärts gebaut (erst die
  Lösung, dann P, Q oder g); alle Werte exakt.
- **Durch einen Punkt außerhalb** (Schritte Ableitung, „Punkt in die Tangente einsetzen“ mit $y_P = f'(x_0)\,(x_P - x_0) + f(x_0)$,
  Berührstellen, Tangenten): Polynome als Parabel mit $x_0 = x_P \pm s$ (ab Stufe 3), gebrochen-rational $\frac{ax + b}{x - r}$ mit P so
  gesucht, dass beide Berührstellen ganz sind (ab Stufe 4), mit e-Funktion $a\,e^{kx} + mx + c$ und P auf der Geraden $y = mx + c$: genau
  eine Berührstelle $x_P + k$ (ab Stufe 3). Im Bild beide Tangenten durch P, rot als Fehler die Tangente an der Stelle $x_P$.
- **Parameter** (Ableitung mit $a$, Höhe und Steigung mit $a$, $a$ bestimmen, Tangente): $g + a\,h$ mit Polynomen (a vor einer Potenz,
  die in g fehlt), $\frac{x + a}{x - r}$ bzw. $\frac{ax + q}{x - r}$, $(x + a)\,e^{kx}$ bzw. $a\,e^{kx} + q(x)$ an der Stelle 0. Q liegt nie
  auf dem Graphen (sonst führte „Q in f eingesetzt“ zum richtigen a).
- **Parallel** (Ableitungen, Stellen mit $f' = g'$, Tangenten): Polynome (Stufe 3: f kubisch, g quadratisch; ab 4 beide kubisch; Stufe 5
  auch drei Stellen), $P\,e^{kx}$ und $R\,e^{kx}$ ab Stufe 4 ($e^{kx}$ kürzt sich), gebrochen-rational mit einer Geraden g ab Stufe 4 (Stellen
  $r \pm s$, zwei Tangenten an f). Bei zwei Funktionen die Tangenten $t_f$, $t_g$ an der größten Stelle (nie 0).
- **Typische Fehler** (7 neu): P für den Berührpunkt gehalten, Punkt in f statt in die Tangente eingesetzt, Tangentenformel ohne
  Ableitungsstrich, beim Auflösen nach a das Vorzeichen nicht gewechselt (Karte „Tangente durch einen gegebenen Punkt“), Parameter beim
  Ableiten verloren (Karte „Ableiten für Tangenten“), $f = g$ statt $f' = g'$, beide Tangenten mit derselben Höhe (Karte „Parallele
  Tangenten: gleiche Steigung“); dazu die bekannten (Vorzeichen, Achsenabschnitt, vertauscht, Lösung vergessen, Vieta, $e^{kx} = 0$).
- **Bild:** `tangentGraph` mit zweiter Kurve g (orange) und Punkten in der zweiten Farbe (P, Q); `FunctionGraph` schreibt seit 7b die
  Namen der Punkte (B, $B_1$, P, Q, H, T, S) rechts oberhalb dazu.
- **Tests** `curve/tangentKinds.test.ts`: je Stufe, Funktion und Art 80 Aufgaben gegen die angezeigten Formeln (Parser, Kommazahlen):
  Ansatz stimmt an den Berührstellen, falsche Ansätze nicht; alle Lösungen durch Absuchen nach Vorzeichenwechseln zwischen −10 und 10;
  Tangenten berühren und gehen durch P bzw. Q; a mit eigener Rechnung, falsche a verfehlen Q; $f' = g'$ an allen Stellen; Texte setzbar;
  Bild; Arten je Stufe; Formen je Art. Punktprobe in `curve/tangentTasks.test.ts`. Browser-Test in `e2e/tangents.spec.ts`. Die unabhängige
  Prüfung rechnete 9 900 Aufgaben mit eigener Rechnung nach (Lösungen ohne Befund); behoben: die Gerade g war manchmal selbst eine der
  Tangenten, bei der Punktprobe war „in f eingesetzt“ manchmal eine wahre Aussage mit richtigem Urteil, an einer kleineren Stelle konnten
  $t_f$ und $t_g$ dieselbe Gerade sein, „$f = g$ gelöst“ nannte bei Polynomen nicht alle Schnittstellen, der Text „Eine Lösung vergessen“
  sprach nur von $f'(x) = 0$. Alle fünf sichern jetzt Tests ab.

## Klausuraufgabe Tangenten: so gebaut (Schritt 7c)

- **Aufgabe 5** (`mathExam/tangents.ts`): Art und Funktion einmal je Nummer (`examPick`, eigener Zufall) aus `EXAM_PICKS`: waagrecht
  Stufe 4 (dreimal) und 5 (zweimal), beides Stufe 5 (dreimal), Tangente an einer Stelle und Punktprobe Stufe 4, durch einen Punkt,
  Parameter und parallel je Stufe 4 und 5; die Funktion gleich oft unter denen, die die Art in der Stufe haben. Die Aufgabe ist die der
  Tätigkeit (`buildTangentTask`), die Schritte werden Fragen; alles zuerst auf Papier, kein `final`. Etwa die Hälfte waagrecht (mit
  „beides“), wie in den Altklausuren.
- **Teile:** Stelle a) Ableitung, Berührpunkt, Tangente; Punktprobe dazu b) „Liegt Q auf dieser Tangente?“; waagrecht a) Ableitung und
  Stellen, b) Art (Frage ohne die Stellen) und waagrechte Tangenten (bei $e^{\pm x}$ mal Winkelfunktion nur die Art); beides dazu c)
  Tangente an einer Stelle; durch a) Ableitung, Ansatz, Berührstellen, b) Tangenten (Frage ohne „beiden“); Parameter a) Ableitung, Höhe und
  Steigung mit $a$, $a$; b) Tangente; parallel a) Ableitung(en) und Stellen, b) Tangenten (Frage ohne die Stelle). Punkte: Ableitung,
  Stellen, Art, Ansatz, Berührstellen, $a$, Tangenten durch P bzw. an mehreren Stellen je 1,5, sonst 1; zusammen 3,5 bis 7,5.
- **Eintippen:** Ableitung und Tangente als Term (Tastatur `derivative` mit $e$ und $\pi$, Vergleich an mehreren Stellen, erkannt werden
  die angezeigten falschen Antworten), Stellen als Liste mit Semikolon (`listEntries`), $a$ als Zahl. Nicht bei Ableitungen mit $a$ oder
  zwei Ableitungen.
- **Folgefehler:** Berührpunkt und Steigung mit der eigenen Ableitung (gewählt oder eingetippt; Höhe weiter aus $f$), Stellen mit
  waagrechter Tangente mit der eigenen Ableitung (die angezeigte falsche Antwort desselben Fehlers, wenn sie genau deren Nullstellen nennt),
  Ansatz mit der eigenen Ableitung, Tangente mit dem eigenen Berührpunkt, Punktprobe mit der eigenen Tangente, waagrechte Tangenten,
  Tangenten durch P und parallele Tangenten an den eigenen Stellen (auch Brüche, außer mit e-Funktion; Werte mit den eigenen Antworten
  dürfen krummer sein als die der Aufgabe). Ohne Folgefehler: Berührstellen nach einem falschen Ansatz, Stellen gleicher Steigung,
  Höhe und Steigung mit $a$, $a$ und die Tangente nach einem falschen $a$ (die Rechnung mit $a$ steckt in der Tätigkeit).
- **Nichts verraten:** Die Antworten zu „Art der Stellen“ nennen die Stellen, die zum Ansatz die Ableitung; beide Fragen kommen deshalb erst,
  wenn die Frage davor beantwortet ist (`dependsOn`). Dafür liefern `tangentTasks.ts`, `tangentSteps.ts`,
  `tangentKinds.ts` die Texte der Antworten und die falschen Antworten mit ihren Werten (`pointCandidates`, `equationCandidates`,
  `horizontalText`, `probeClaim`, `tangentAt`, `linesText`, `pairText`); die Tätigkeit ist unverändert.
- **Bild:** nach der Abgabe der Graph der Tätigkeit mit den Tangenten (`resultGraph`).
- **Tests** (`mathExam/tangents.test.ts`, nicht in den gemeinsamen von `mathExam.test.ts`): Punkte, lesbar, alles richtig gibt alle Punkte;
  Gegenprobe an der angezeigten Funktion mit Kommazahlen (Ableitung als Differenzenquotient, jede Tangente berührt an ihrer Stelle, geht
  durch P bzw. Q, $f' = 0$ an den Stellen und kein weiterer Vorzeichenwechsel, $f' = g'$); Folgefehler für jede falsche frühere Antwort
  (weitergerechnet volle Punkte, Tangente durch den eigenen Berührpunkt), Kette Ableitung → Berührpunkt → Tangente → Punktprobe,
  eingetippte falsche Ableitung wie gewählt, Folgefehler fehlen nicht (nach jedem falschen Berührpunkt, jeder falschen Tangente, allen
  falschen Stellen außer den erlaubten Fällen); Eintippen; weder Frage noch Antwort zur Auswahl verrät eine frühere Antwort; Anteile der
  Arten; Abwechslung. Browser-Tests in `e2e/math-exam.spec.ts`. Die unabhängige Prüfung rechnete 600 Aufgaben mit 2 442 Fragen, 2 270
  Folgefehlern und etwa 6 000 Eingaben mit eigener Rechnung nach (Mathematik ohne Befund); behoben: 152 fehlende Folgefehler (Bruchzahlen
  als Stellen, zu enge Zahlengrenzen), Stellen und Ansatz rechnen jetzt mit der eigenen Ableitung weiter, die Antworten zu Art und Ansatz
  verrieten Stellen bzw. Ableitung. Nebenbei: Auf der Lernkarte „Tangente durch einen gegebenen Punkt“ (7b) standen in einem Satz
  „left(“ und ein Steuerzeichen statt der Formel; ein Test der Lernkarten verbietet jetzt Steuerzeichen.

## Berührstelle ziehen: so gebaut (Schritt 7d)

- **Wo:** im Bild beim Ergebnis der Tangente durch einen Punkt außerhalb (Art `durch`, alle drei Funktionen), damit auch in der
  Klausuraufgabe 5 nach der Abgabe und auf der Lernkarte „Tangente durch einen gegebenen Punkt“. Nicht bei den Fragen (es verriete die
  Berührstellen) und nicht bei den anderen Arten.
- **Bild:** Bis zum ersten Ziehen das fertige Bild (beide Tangenten, $B_1$, $B_2$, $P$). Der Regler „Berührstelle“ schiebt $x_0$ über
  den Graphen (Start an der Stelle unter bzw. über $P$): Die Tangente an der Stelle $x_0$ (blaugrün, über die ganze Breite) dreht sich
  mit, eine orange gestrichelte Strecke bei $x = x_P$ zeigt den Abstand zu $P$, darunter „Berührstelle $x_0 = 0{,}3$: Die Tangente geht
  an $P$ vorbei, bei $x = 0$ liegt sie $6{,}65$ unter $P$.“ Auf einer Lösung wird die Tangente violett, die Strecke verschwindet, der
  Satz nennt die Tangentengleichung exakt; Tangente und Berührpunkt dieser Lösung bleiben danach mit Namen im Bild. Sind alle gefunden:
  „Gefunden: Nur an den Stellen … geht die Tangente durch $P$, überall sonst an $P$ vorbei.“ Nahe einem Pol springt der Regler auf den
  anderen Ast (Stellen nur, wo der Berührpunkt im Bild liegt).
- **Bedienung:** Stellen im Abstand 1/20; der Regler rastet beim Annähern bis 3 Stellen vor einer Lösung ein, beim Wegschieben mit den
  Pfeiltasten nicht; wer über eine Lösung hinwegschiebt (auch schnell), hält dort an; mit Finger oder Maus bleibt er auf der Lösung, bis
  der Finger mehr als 3 Stellen weiter ist. „Berührstelle wandern lassen“: 7 s über alle Stellen, 1,2 s Halt an jeder Lösung, zum Schluss auf der letzten Lösung;
  bei „Bewegung reduzieren“ gleich alle gefunden. „Typischen Fehler zeigen“ (rot die Tangente an der Stelle $x_P$) wie bisher.
- **Technik:** Daten `GraphFigure.sweep` (`TouchSweep` in `analysis/graph.ts`: `frames` [x₀, f(x₀), f'(x₀)], `hits`, `start`, Sätze),
  gebaut von `touchSweep` in `curve/tangentGraph.ts` (achtes Argument von `tangentGraph`, Linien und Punkte der Lösungen mit `hit`),
  ohne Zufall (die Aufgaben bleiben gleich). Was das Bild an einer Stelle zeigt: `sweepAt` in `analysis/touchSweep.ts` (dazu
  `snapSweep`, `foundAfter`, `decimalLatex`). Oberfläche in `ui/draw/FunctionGraph.tsx` (Zustand, Zeichnen) und `ui/draw/SweepControls.tsx`
  (Regler, Sätze), Ablauf `ui/draw/sweepTimeline.ts`.
- **Tests:** `curve/touchSweep.test.ts` liest die angezeigte Funktion mit dem Parser und prüft je Stufe und Funktion 80 Aufgaben: jeder
  Berührpunkt auf $f$, Steigung als Differenzenquotient, die Tangente geht an den Lösungen durch $P$ und an keiner anderen Stelle,
  zwischen zwei benachbarten Stellen wechselt sie die Seite nur über eine Lösung, Abstand und Seite im Satz, Start, Tangenten und
  Berührpunkte der Lösungen im Bild, Sätze setzbar, kein Regler bei anderen Arten; Einrasten mit Pfeiltasten. `ui/draw/sweepTimeline.test.ts`
  (Halt an jeder Lösung, keine Sprünge). Browser-Test in `e2e/tangents.spec.ts` (ziehen, wandern lassen, wegschieben und wieder einrasten,
  „Bewegung reduzieren“, Lernkarte, mit der Maus über den ganzen Regler). Die unabhängige Prüfung rechnete 3 200 Aufgaben mit 505 950
  Stellen des Reglers mit eigener Rechnung nach (Mathematik und Bild ohne Befund); behoben: Mit dem Finger flackerte das Einrasten (jedes
  Wackeln meldete wieder die Stelle unter dem Finger), schnelle Züge über eine Lösung rasteten nicht ein. Der Browser-Test fand dazu,
  dass KaTeX im Satz unter dem Regler mit unsichtbaren Teilen nach oben ragte und dort die Finger abfing; der Regler liegt jetzt darüber
  (ebenso beim Bild „Tangente und Steigung“ aus 4b-2).

## Kurvendiskussion: so gebaut (Schritt 8a-1)

- **Bausteine:** In „Funktion untersuchen“ neu die Funktion „Mit ln“ und die Frage „Monotonie und Extrema“; „Mit e-Funktion“ gilt jetzt
  auch für die Kurvendiskussion. Mit e oder ln gibt es die Fragen „Nullstellen“, „Definitionsbereich“ (immer mit den Nullstellen, allein
  wäre er bei e fast immer $\mathbb{R}$) und „Monotonie und Extrema“. Nummern „diskussion.3-4711“: Funktion und Fragen stehen je Nummer
  fest. Stufe 1 und 2: Nullstellen (auch mit Definitionsbereich) oder Monotonie; ab Stufe 3 auch zusammen, ab Stufe 4 meist alles.
- **Funktionen** (die Formen der Altklausuren, je Stufe gewichtet): $(ax + b)\,e^{kx}$ (auch als $(3 - x)\,e^{x}$),
  $(x^2 + bx + c)\,e^{\pm x}$ (mit doppelter Nullstelle oder aus $f'$ gebaut, ab Stufe 5 auch mit Sattelpunkt), $c\,e^{\text{quadratisch}}$,
  $\frac{c\,e^{kx}}{(e^{kx} + 1)^2}$ (ab Stufe 4), $\frac{a\ln x + b}{x}$, $\frac{a\ln x + b}{\sqrt{x}}$, $x(\ln x - c)$ (auch ausmultipliziert),
  $x^2(\ln x - c)$ (ab Stufe 4, auch $c = \frac{1}{2}$), $\sqrt{x}(\ln x - c)$, Polynome in $\ln x$ (auch zerlegt) und $\frac{x}{\ln x}$ (ab Stufe 4,
  $D_f = (0, 1) \cup (1, \infty)$). Stellen sind $r \cdot e^{q}$, Höhen Summen $c \cdot e^{q}$, auch mit halben Hochzahlen ($\sqrt{e}$).
  Bei $(x^2 + bx + c)\,e^{\pm x}$ haben $f$ und $f'$ nur dann beide ganze Nullstellen, wenn die von $f$ doppelt ist (Diskriminante von
  $f'$ = die von $f$ plus 4); die aus $f'$ gebaute Form kommt darum nur ohne die Frage nach Nullstellen.
- **Schritte:** Definitionsbereich; Nullstellen mit Ordnung; Ableitung: ab Stufe 2 „Welcher Ansatz stimmt?“ (erste Zeile mit Produkt-,
  Quotienten- oder Kettenregel), ab Stufe 4 „$f'$ nachweisen“ (der Auftrag nennt $f'$, gefragt ist der Ansatz, der dorthin führt), in Stufe 1
  steht $f'$ zur Kontrolle unter der Aufgabe; Stellen mit $f'(x) = 0$; Monotonie („streng monoton steigend auf … und auf …“, die Stellen
  gehören zu beiden Intervallen, eine Lücke trennt, ein Sattelpunkt nicht); Extrema mit Art und Höhe.
- **Typische Fehler** (21 neu, Vorsilbe `unt-disk-`, dazu bekannte wie Produkt- und Quotientenregel, $e^{kx} = 0$, $\ln 1 = 1$):
  Definitionsbereich ($\ln$ nur für $x \ne 0$, $[0, \infty)$, $\ln x > 0$ gefordert, Nenner $\ln x$ ohne $x = 1$, $e^x$ nur für $x > 0$, $x = 0$
  wegen $e^{-x} = \frac{1}{e^x}$, Nullstelle ausgeschlossen), Nullstellen (wegen $e^{kx} \ne 0$ keine, $x = 0$ außerhalb von $D_f$, $\ln x = c$
  als $x = c$, Vorzeichen beim Auflösen nach $\ln x$ verloren, Nullstellen der Hochzahl), Ableiten (innere Ableitung vergessen, $(\sqrt{x})' = \frac{1}{\sqrt{x}}$, $(\ln x)^2$ wie $\ln(x^2)$),
  Monotonie und Extrema ($f = 0$ statt $f' = 0$, steigend und fallend vertauscht, über den Rand von $D_f$ hinaus, Richtung am Sattelpunkt
  gewechselt, Höhe aus $f'$, Vorzeichen der Hochzahl verdreht). Karten „Definitionsbereich und Nullstellen mit e und ln“, „Ableiten mit e
  und ln“, „Monotonie und Extrema über das Vorzeichen von f′“.
- **Bild:** Beim Ergebnis der Graph mit den Nullstellen $N$, mit der Monotonie die steigenden Stücke blau, die fallenden orange, Hoch- und
  Tiefpunkte $H$, $T$ (bei $\frac{x}{\ln x}$ die Polstelle gestrichelt). Das Bild $f$, $f'$, $f''$ untereinander kommt mit 8b.
- **Klausur-Überblick:** Aufgabe 6 „Kurvendiskussion mit e oder ln“ führt mit „Bausteine üben“ hierher; die Klausuraufgabe kommt mit 8b.

## Randverhalten: so gebaut (Schritt 8a-2)

- **Frage:** „Asymptoten und Randverhalten“ gilt jetzt auch für e und ln (Nummern „diskussion.3-4711“). Ein eigener Zufall nach den alten
  entscheidet, ob eine Nummer danach fragt (Stufe 1 und 2: 25 %, dann nur danach; Stufe 3: 30 %, 4 und 5: 45 %, dort zu 80 % zu den anderen
  Fragen dazu, sonst allein). Alle anderen Nummern bauen dieselbe Aufgabe wie vorher. Reihenfolge wie in der Klausur: Definitionsbereich,
  Nullstellen, Randverhalten, dann Ableitung und Monotonie.
- **Schritte:** „Grenzwerte an den Rändern“ (beide Ränder zusammen: $x \to \pm\infty$ bzw. $x \to 0^{+}$ und $x \to \infty$), ab Stufe 2
  „Begründung“ für den Rand mit unbestimmter Form („Warum ist $\lim f(x) = 0$?“), bei $\frac{x}{\ln x}$ dazu „Verhalten an der Lücke“
  ($x \to 1^{-}$ und $1^{+}$). Die Erklärung rechnet jeden Rand in Worten vor (erst jeder Teil, dann die Form), die der Begründung mit
  L'Hospital (Produkt erst als Bruch; bei $(x^2 + \ldots)e^{kx}$ zweimal; bei $\frac{e^{kx}}{(e^{kx} + 1)^2}$ durch $e^{2kx}$ kürzen).
- **Formen** (`curve/discEdges.ts`, je Form aus discFns.ts): Polynom mal $e^{kx}$ (eine Seite direkt $\pm\infty$, die andere $0 \cdot \infty$
  gegen 0), $c\,e^{\text{quadratisch}}$ (beide Seiten direkt, ohne Begründung), $\frac{c\,e^{kx}}{(e^{kx} + 1)^2}$ (links direkt, rechts
  $\frac{\infty}{\infty}$), $\frac{a\ln x + b}{x}$ und $\frac{a\ln x + b}{\sqrt{x}}$ (bei $0^{+}$ senkrechte Asymptote, rechts
  $\frac{\infty}{\infty}$ gegen 0), $x^{\alpha}(\ln x - c)$ mit $x$, $x^2$, $\sqrt{x}$ ($0 \cdot (-\infty)$ gegen 0, rechts direkt), Polynome
  in $\ln x$ (beide Seiten über das höchste Glied, ohne Begründung), $\frac{x}{\ln x}$ (bei $0^{+}$ gegen 0, Lücke bei 1, rechts
  $\frac{\infty}{\infty}$ gegen $\pm\infty$).
- **Typische Fehler** (14 neu, Vorsilbe `unt-disk-lim-`, Karte „Randverhalten mit e und ln“): Grenzwerte: Vorzeichen am Rand, Richtung der
  e-Funktion, $e^{-\infty}$ als $-\infty$, Wachstum falsch verglichen, $\ln x \to 0$ für $x \to 0^{+}$, Nenner gegen 0 als Bruch gegen 0,
  Rand von $D_f$ für einen Pol gehalten, großer Nenner als unendlich, Vorzeichen von $\ln x$ neben 1, $\frac{\infty}{\infty} = 1$;
  Begründungen: $0 \cdot \infty = 0$, nur Zähler oder Nenner angesehen, $\ln x$ für beschränkt gehalten, L'Hospital auf ein Produkt.
- **Bild:** beim Ergebnis die Asymptoten violett gestrichelt ($y = 0$ nur auf der Seite, auf der $f$ gegen 0 geht; $x = 0$ bzw. $x = 1$),
  ein Kringel bei $(0 \mid 0)$, wo die Kurve hinläuft, und „Herauszoomen“ bei $\ln x$ gegen eine Potenz (der zweite Ausschnitt 16-, 64-,
  256- oder 1024-mal so breit, bis der Abstand zur Achse höchstens halb so groß ist bzw. $\frac{x}{\ln x}$ doppelt so groß). Satz darunter
  mit den Grenzwerten. Der Ausschnitt richtet sich mit Randverhalten nach allen Nullstellen und Extremstellen.
- **Tests** (`curve/discTasks.test.ts`): jeder angezeigte Grenzwert mit Kommazahlen an der angezeigten Funktion (weit draußen bzw. nah am
  Rand: Vorzeichen, Größe, Richtung), jede falsche Antwort an mindestens einem Rand anders; Begründung nur bei unbestimmter Form; Bild aus der
  Funktion nachgerechnet (Asymptoten auf der richtigen Seite, Kringel, Herauszoomen zeigt die Annäherung). Browser-Test in
  `e2e/discussion.spec.ts`.

## Krümmung und Wendepunkte: so gebaut (Schritt 8b-1)

- **Frage:** neuer Baustein „Krümmung und Wendepunkte“ (Gruppe „Fragen“, mit e oder ln, Nummern „diskussion.3-4711“). Ein eigener Zufall
  nach dem des Randverhaltens entscheidet, ob eine Nummer danach fragt (Stufe 1 und 2: 25 %, allein; Stufe 3: 30 %, 4: 40 %, 5: 45 %, dort
  zu 75 % nach der Monotonie, wenn die Nummer nach ihr fragt, sonst allein). Alle anderen Nummern bauen dieselbe Aufgabe wie vorher.
- **Schritte:** ab Stufe 2 „Zweite Ableitung“ (Ansatz beim Ableiten von $f'$; ab Stufe 4 „$f''$ nachweisen“; in Stufe 1 stehen $f'$ und
  $f''$ zur Kontrolle unter der Aufgabe), „Stellen mit $f''(x) = 0$“, „Krümmung“ („linksgekrümmt auf …, rechtsgekrümmt auf …“, geschlossen
  an den Wendestellen, offen an der Lücke bei $\frac{x}{\ln x}$), „Wendepunkte“ mit Höhe (nur, wenn es welche gibt). Ohne Monotonie nennt der
  Auftrag $f'$.
- **Formen** (`curve/discCurv.ts`, je Form aus discFns.ts): $(ax + b)e^{kx}$ (Wendestelle $x_E - \frac{1}{k}$), $(x^2 + bx + c)e^{\pm x}$ nur
  mit Sattelpunkt (sonst sind die Wendestellen irrational), $c\,e^{\text{quadratisch}}$ (Glocke: $x_0 \pm \frac{\sqrt{2}}{2}$ auf der Höhe
  $c\,e^{\text{top} - \frac{1}{2}}$; nach oben offen: keine Wendepunkte), $\frac{c\,e^{kx}}{(e^{kx} + 1)^2}$ (mit $u = e^{kx}$: $u = 2 \pm \sqrt{3}$,
  $x = \frac{1}{k}\ln(2 \pm \sqrt{3})$, Höhe $\frac{c}{6}$), $\frac{a\ln x + b}{x}$ ($e^{\frac{3}{2} - j}$), $\frac{a\ln x + b}{\sqrt{x}}$ ($e^{\frac{8}{3} - j}$,
  Drittel in der Hochzahl), $x(\ln x - c)$ ($f'' = \frac{a}{x}$, keine Wendepunkte; ab Stufe 2 ohne Krümmung, weil es nur einen typischen Fehler
  beim Ableiten gibt), $x^2(\ln x - c)$, $\sqrt{x}(\ln x - c)$ (Wendepunkt auf der Nullstelle), Polynome in $\ln x$, $\frac{x}{\ln x}$ ($e^{2}$;
  bei $x = 1$ wechselt die Krümmung ohne Wendepunkt). Wendestellen bis $|x| \le 5$ bzw. $x \le 25$, sonst fragt die Nummer mit einer anderen Form.
- **Typische Fehler** (9 neu, Karte „Krümmung und Wendepunkte über das Vorzeichen von f″“): links und rechts vertauscht, Nullstelle des Nenners als Stelle mit $f''(x) = 0$, $f'$ statt $f''$
  (Stellen, Krümmung und Wendepunkte aus $f'$), Krümmung über den Rand von $D_f$, Vorzeichen von $(\ln x)^{3}$ übersehen, Höhe aus $f''$,
  $\pm$ vergessen, Quadrat für negativ gehalten, Rücksubstitution vergessen; dazu bekannte (Produkt- und Quotientenregel, $\ln x = c$ als
  $x = c$, Vorzeichen der Hochzahl, $e^{kx} = 0$, Nenner gleich $0$).
- **Bild:** beim Ergebnis die Kurve linksgekrümmt blau, rechtsgekrümmt orange (auch mit Monotonie, dann mit $H$ und $T$), Wendepunkte $W$; ein
  Wendepunkt auf einer Nullstelle bzw. einem Sattelpunkt nur einmal.
- **Tests** (`curve/discTasks.test.ts`): $f''$ der Engine und jeder Ansatz gegen die zweite Ableitung der angezeigten Funktion (Differenzenquotient),
  Stellen, Krümmung und Wendepunkte gegen das Vorzeichen von $f''$ auf einem Raster, jede falsche Antwort an mindestens einer Stelle anders,
  Farben im Bild. Browser-Test in `e2e/discussion.spec.ts`.

## Wertemenge und globale Extrema: so gebaut (Schritt 8b-2a)

- **Frage:** neuer Baustein „Wertemenge und globale Extrema“ (Gruppe „Fragen“, mit e oder ln, Nummern „diskussion.3-4711“). Ein eigener
  Zufall nach dem der Krümmung entscheidet, ob eine Nummer danach fragt (Stufe 1 und 2: 25 %, allein; Stufe 3: 30 %, 4: 35 %, 5: 40 %, dort
  zu 75 % nach jeder Menge mit der Monotonie, auch mit Krümmung, sonst allein). Alle anderen Nummern bauen dieselbe Aufgabe wie vorher.
- **Schritte:** zum Schluss „Globale Extrema“ („Welche globalen Extrema hat $f$?“, Antworten wie „globales Maximum $f(0) = 1$, kein
  globales Minimum“) und „Wertemenge“. Was die Aufgabe nicht selbst fragt, nennt der Auftrag: ohne die Monotonie die Hoch- und Tiefpunkte
  („Es ist bekannt: $f$ hat den Hochpunkt …“), in Stufe 1 ohne das Randverhalten auch die Grenzwerte; ab Stufe 2 bestimmt man sie selbst
  (Schritt „Grenzwerte an den Rändern“ ohne Begründung, bei $\frac{x}{\ln x}$ dazu die Lücke). Nur Funktionen mit Hoch- oder Tiefpunkt.
- **Rechnung** (`curve/discRange.ts`): Auf jedem Stück von $D_f$ ist $f$ stetig; Kandidaten sind die Höhen der Hoch- und Tiefpunkte (werden
  angenommen) und die Grenzwerte an den Rändern (werden nur angenähert). Das Stück reicht vom kleinsten bis zum größten Kandidaten, eckig,
  wo ein Hoch- oder Tiefpunkt den Wert annimmt (auch wenn ein Grenzwert gleich groß ist, z. B. $(x + 1)^2 e^{x}$ mit $T(-1 \mid 0)$), sonst
  rund. Bei $\frac{x}{\ln x}$ zwei Stücke, die Wertemenge ist dann eine Vereinigung wie $\left(-\infty, 0\right) \cup \left[e, \infty\right)$.
  Ein globales Maximum gibt es genau dann, wenn ein Hochpunkt den größten Wert aller Stücke annimmt.
- **Typische Fehler** (7 neu, Karte „Wertemenge und globale Extrema mit e und ln“): Extrema nicht mit den Grenzwerten verglichen (nur
  zwischen den Extremwerten, jeder Hoch- und Tiefpunkt global), nur einen Rand bzw. bei der Lücke nur ein Stück angesehen, Grenzwert als
  angenommenen Wert (eckige Klammer, „globales Minimum $0$“), Wert im Hoch- oder Tiefpunkt nicht dazugenommen, Definitionsbereich statt
  Wertemenge, Hoch- und Tiefpunkte nie für global gehalten, Maximum und Minimum verwechselt (nur bei genau einem Hoch- oder Tiefpunkt).
- **Bild:** beim Ergebnis $W_f$ als blaugrüner Balken an der $y$-Achse (voller Punkt an angenommenen Grenzen, leerer an Grenzwerten; bei ln
  knapp links neben der Achse, sonst läge der Kringel bei $(0 \mid 0)$ mitten im Balken), die Höhe jedes globalen Extremums gestrichelt bis zur Achse, dazu Asymptoten und Kringel wie beim
  Randverhalten und die Hoch- und Tiefpunkte; Satz darunter mit $W_f$.
- **Tests** (`curve/discTasks.test.ts`): Wertemenge und globale Extrema unabhängig von der Engine an der angezeigten Funktion: örtliche
  Extrema auf dem Raster (mit Dreiteilung verfeinert), je Stück kleinster und größter Wert mit Stellen nah an den Rändern; jede eckige
  Klammer an einem Extremwert, jede runde an einem Grenzwert, zwischen allen Grenzen gehören Zahlen genau dann dazu, wenn $f$ sie annimmt;
  jede falsche Antwort verletzt das. Bild: Balken, Punkte und gestrichelte Höhen. Die Mengen mit Wertemenge ab Stufe 3 mit einem Drittel der
  Aufgaben (dieselben Funktionen wie ohne). Die Datei brauchte damit über elf Minuten (vorher gut acht): Die Prüfungen stehen jetzt in
  `curve/discTestKit.ts`, je Stufe eine Testdatei (`discTasks.l12|l3|l4|l5.test.ts`), die gleichzeitig laufen. Browser-Test in `e2e/discussion.spec.ts`.
- **Unabhängige Prüfung:** 3 800 Aufgaben mit eigener Rechnung an der angezeigten Funktion nachgerechnet (Wertemenge, Klammern, globale
  Extrema, Angaben im Auftrag, Bild): ohne Befund in der Mathematik. Behoben: Bei $x(\ln x - c)$, $x^2(\ln x - c)$ und $\sqrt{x}(\ln x - c)$
  lag der leere Kringel bei $(0 \mid 0)$ mitten auf dem Balken, obwohl $0$ zu $W_f$ gehört (Balken jetzt links neben der Achse, ein Test
  verbietet leere Punkte im Inneren des Balkens); „globales Minimum $0$“ hieß „Grenzwert als Wert“, auch wenn $f$ am anderen Rand gegen
  $-\infty$ geht (dann heißt der Fehler „nur einen Rand angesehen“, ein Test prüft die Zuordnung); Tipps sagten, Grenzwerte gehörten nie
  zu $W_f$ (bei $(x + 1)^2 e^{x}$ nimmt der Tiefpunkt den Grenzwert $0$ an).

## Skizze wählen bei e und ln: so gebaut (Schritt 8b-2b)

- **Frage:** der Baustein „Skizze“ gilt jetzt auch für e und ln (Nummern „diskussion.3-4711“). Ein eigener Zufall nach dem der
  Wertemenge entscheidet, ob eine Nummer danach fragt (Stufe 1 und 2: 20 %, allein; Stufe 3: 25 %, 4 und 5: 30 %, dort zu 70 % zum
  Schluss einer ganzen Untersuchung mit Definitionsbereich, Nullstellen, Randverhalten und Monotonie, auch mit Krümmung und Wertemenge,
  sonst allein). Alle anderen Nummern bauen dieselbe Aufgabe wie vorher.
- **Schritte:** zum Schluss „Welche Skizze passt zu $f$?“ mit vier Skizzen im selben Ausschnitt (darunter die Zahlen der $x$-Achse).
  Was die Aufgabe nicht selbst fragt, nennt der Auftrag: Nullstellen mit Ordnung, Hoch-, Tief- und Sattelpunkte mit Höhe, in Stufe 1
  die Grenzwerte; ab Stufe 2 bestimmt man die Grenzwerte selbst (Schritt „Grenzwerte an den Rändern“ ohne Begründung, bei
  $\frac{x}{\ln x}$ dazu die Lücke). Nur Funktionen mit genau bekannten Nullstellen. Die Erklärung geht Merkmal für Merkmal durch
  (Nullstellen durch oder berühren, Hoch- und Tiefpunkte, Ränder mit Seite der Annäherung, Lücke). Beim Ergebnis der ganze Graph mit
  Nullstellen, Hoch- und Tiefpunkten, Monotonie in zwei Farben und Asymptoten.
- **Falsche Skizzen** (`curve/discSketch.ts`), jede ein stimmiger Graph mit denselben Nullstellen und genau einem typischen Fehler:
  - überall auf der falschen Seite der $x$-Achse ($-f$, neuer Fehler „Vorzeichen“, erst nach den anderen gewählt);
  - an der äußersten Nullstelle links oder rechts berührt statt durchgeht oder umgekehrt, dahinter auf der anderen Seite der Achse
    (neuer Fehler „Ordnung der Nullstelle“);
  - an einem Rand gegen einen falschen Grenzwert aus den typischen Fehlern beim Randverhalten (Wachstum falsch verglichen, Richtung der
    e-Funktion, Nenner gegen 0 als 0, $\frac{\infty}{\infty} = 1$, $\ln x \to 0$, großer Nenner als unendlich): bis kurz hinter die
    äußerste Stelle genau $f$, dann ohne Knick ein Schwanz mit dem falschen Grenzwert (bei $0^{+}$ Kringel statt senkrechter
    Asymptote oder umgekehrt, sonst nach oben oder unten weg, gegen die $x$-Achse oder gegen $y = c$). Weil $f$ hinter der äußersten
    Stelle direkt auf seinen Grenzwert zuläuft, kehrt die Kurve dafür meist einmal um: ein Hoch- oder Tiefpunkt mehr. So zeichnet man,
    wenn man die berechneten Punkte verbindet und dann zum falschen Grenzwert läuft. Nie mit einer Nullstelle mehr (Grenzwert auf der
    anderen Seite der Achse fällt weg); die Umkehr liegt im Bild.
  Jede Skizze unterscheidet sich deutlich (mindestens 15 % der halben Höhe) von $f$ und von den anderen; verschiedene Fehler zuerst.
  Gibt es keine drei, zieht die Nummer eine andere Funktion. Passt ein falscher endlicher Grenzwert (etwa $y = c$ bei
  $\frac{c\,e^{kx}}{(e^{kx} + 1)^2}$) nicht ins Bild, wird der Ausschnitt höher (höchstens bis zum Fünffachen). Falsch gewählt: Der
  falsche Bereich ist rot hinterlegt. Die Beschreibung in Worten (Vorlesehilfen) kommt aus denselben Merkmalen.
- **Bild:** `ui/draw/DiscChoice.tsx` (wie die Skizzen aus 6b-3: Kurve blau, Asymptoten violett gestrichelt, Kringel, darunter die Zahlen
  der $x$-Achse); `CurveChoice` zeigt es für Skizzen bei e und ln.
- **Typische Fehler** (2 neu, Karte „Skizze einer Kurvendiskussion mit e und ln“), dazu die Fehler des Randverhaltens.
- **Klausur-Überblick:** „Bausteine üben“ bei Aufgabe 6 kreuzt die Skizze mit an.
- **Tests** (`curve/discTestKit.ts`): je Skizze mit Kommazahlen an der Kurve, die gezeichnet wird: die richtige ist der Graph der
  angezeigten Funktion; Nullstellen (durch oder berühren, keine weiteren Vorzeichenwechsel), Hoch- und Tiefpunkte in ihrer Reihenfolge
  (Richtungswechsel auf einem feinen Raster), Grenzwerte weit draußen bzw. nah an 0 mit der Seite der Annäherung und die Äste an der
  Lücke stimmen mit der Beschreibung; Asymptoten und Kringel im Bild; alle vier deutlich verschieden; Vorlesetext ohne LaTeX. Mengen
  mit Skizze ab Stufe 3 mit einem Viertel der Aufgaben. Browser-Test in `e2e/discussion.spec.ts`; dort fragen sieben ältere Nummern
  jetzt nach der Skizze und sind durch Nummern mit derselben Form ersetzt.
- **Unabhängige Prüfung:** 4 700 Aufgaben mit 18 800 Skizzen mit eigener Rechnung an der angezeigten Funktion nachgerechnet
  (Beschreibung, Fehler jeder Skizze, Angaben im Auftrag): ohne Befund in der Mathematik. Behoben: Die neue Umkehr einer Skizze mit
  falschem Grenzwert war oft weniger als ein Pixel tief (jetzt mindestens 8 % der halben Höhe von der äußersten Stelle entfernt und
  4 % der Breite zur Seite, danach deutlich in die andere Richtung; bei $\frac{x}{\ln x}$ reicht der Ausschnitt dafür weiter nach
  rechts); flache Hoch- und Tiefpunkte von $f$ lagen kaum über der Achse (der Ausschnitt richtet sich jetzt nach ihnen, der höchste
  liegt etwa auf halber Höhe, und Funktionen, deren Hoch- und Tiefpunkt fast gleich hoch liegen, fragen nicht nach der Skizze); der
  Text zu „Vorzeichen“ schlug $x = 0$ auch bei ln vor (jetzt: an einem Hoch- oder Tiefpunkt prüfen). Ein Test erkennt flache
  Umkehrpunkte in jeder Skizze.

## Klausuraufgabe Kurvendiskussion: so gebaut (Schritt 8b-3)

- **Aufgabe 6** (`mathExam/curveDiscussion.ts`): Plan je Nummer (`examPlan`, eigener Zufall): Stufe 4 (zwei Drittel) oder 5, e oder ln wie in
  den Altklausuren (7 : 9), Form bei e: $(ax + b)\,e^{kx}$ fünfmal, $c\,e^{\text{quadratisch}}$ und $(x^2 + bx + c)\,e^{\pm x}$ je einmal; bei ln:
  $\frac{a\ln x + b}{x}$, $x(\ln x - c)$, $x^2(\ln x - c)$ je zweimal, $\frac{a\ln x + b}{\sqrt{x}}$, $\sqrt{x}(\ln x - c)$, Polynom in $\ln x$ je
  einmal. $\frac{c\,e^{kx}}{(e^{kx} + 1)^2}$ (einmal in 16 Altklausuren) fehlt vorerst: Zur Monotonie hat die Tätigkeit dort nur einen typischen
  Fehler (die Stelle liegt bei 0), die Frage braucht drei Antworten; dafür $(x^2 + bx + c)\,e^{\pm x}$ aus den Übungen. Die Aufgabe ist die der
  Tätigkeit (`buildDiscFor`: feste Form, feste Fragen), die Schritte werden Fragen, alles zuerst auf Papier. 11 bis 16 Punkte (meist 13 bis 15).
- **Teile:** immer a) Definitionsbereich (1), Nullstellen mit Ordnung (1); b) Grenzwerte an den Rändern (1), Begründung (1, wo es eine
  unbestimmte Form gibt); c) $f'$ (1,5), Stellen mit $f'(x) = 0$ (1), Monotonie (1), Extrema (1,5). Dazu je Nummer mindestens eins (`EXTRAS`):
  Krümmung und Wendepunkte ($f''$, Stellen mit $f''(x) = 0$, Krümmung, Wendepunkte, je 1), globale Extrema und Wertemenge (je 1), Skizze (1);
  Buchstaben der Reihe nach. Ohne Krümmung bei $x(\ln x - c)$ (nur ein typischer Fehler beim Ableiten von $f'$) und $(x^2 + bx + c)\,e^{\pm x}$
  (schöne Wendestellen nur mit Sattelpunkt, dann ohne schöne Nullstellen). Geht der Plan nicht auf (Skizze bei fast gleich hohen Extrema,
  Wendestellen weit draußen), nimmt die Nummer der Reihe nach andere Zusätze (`extrasChain`).
- **$f'$ und $f''$** stehen immer da, je Nummer und Ableitung „Zeige, dass $f'(x) = \ldots$ ist“ (gefragt: der Ansatz, der dorthin führt) oder
  „Bestimme $f'$ … Zur Kontrolle: $f'(x) = \ldots$“ (gefragt: „Leite $f$ ab. Welcher Ansatz stimmt?“). Darum rechnen Stellen, Monotonie und
  Krümmung nie mit einer falschen Ableitung weiter (wie mit dem Kontrollwert in der Klausur).
- **Eintippen** (Tastatur `curve` mit `exp`: Semikolon, e hoch, ln, Wurzel): Nullstellen (jede so oft wie ihre Ordnung), Stellen mit
  $f'(x) = 0$ und mit $f''(x) = 0$; erkannt werden die angezeigten falschen Antworten. Nicht, wenn die Antwort „keine“ ist.
- **Folgefehler** (`curve/discFollow.ts`): Hoch- und Tiefpunkte aus der eigenen Monotonie (Wechsel steigend → fallend: Hochpunkt, Höhe aus $f$),
  Wendepunkte aus der eigenen Krümmung, globale Extrema und Wertemenge aus den eigenen Grenzwerten und den eigenen Extrema (`rangeWith`:
  `rangeOf` mit den eigenen Werten). Nur, wo die Höhe ohne neue Rechnung feststeht (Stellen mit $f' = 0$ bzw. $f'' = 0$, Nullstellen); sonst
  und nach „keine Extrema“ zählt die richtige Antwort. Ohne Folgefehler: die Monotonie nach falschen Stellen (sie folgt aus dem Vorzeichen des
  angegebenen $f'$, nicht aus den Stellen), die Krümmung ebenso, die Skizze. Dafür liefert `curve/discTasks.ts` die Werte der Antworten
  (`pairVariants`, `extremaVariants`, `curvVariants`, dazu `monoOf`, `monoWrongs`, `piecesOf`, `extremaText`, `valsText`); die Aufgaben der
  Tätigkeit sind unverändert.
- **Nichts verraten:** Die Frage zum Randverhalten nennt die Ränder nicht („an den Rändern von $D_f$“), die Begründung nicht den Grenzwert.
  Fragen, deren Antworten eine frühere Antwort zeigen, kommen erst nach ihr (`dependsOn`): Ränder nach $D_f$, Stellen mit $f' = 0$ nach den
  Nullstellen (Fehler „$f = 0$ statt $f' = 0$“), Monotonie nach den Stellen und $D_f$, Extrema nach der Monotonie, Stellen mit $f'' = 0$ nach denen mit
  $f' = 0$ („$f'$ statt $f''$“), Krümmung nach den Wendestellen und $D_f$ („linksgekrümmt auf $\mathbb{R}$“), Wendepunkte nach Krümmung und
  Extrema, globale Extrema und Wertemenge nach Grenzwerten und Extrema, Skizze nach Nullstellen, Grenzwerten und Extrema.
- **Bild:** nach der Abgabe der Graph der Tätigkeit mit allen gefragten Merkmalen (`resultGraph`).
- **Klausur-Überblick:** Aufgabe 6 ist fertig (`ready: true`); damit hat jeder der 13 Bausteine eine Klausuraufgabe.
- **Nicht gebaut:** der Schnittpunkt mit der $y$-Achse (bei ln nie, bei e nur $f(0)$ einsetzen; er steht in der Skizze), Symmetrie und
  „größte Intervalle, auf denen $f$ umkehrbar ist“ (selten).
- **Tests** (`mathExam/curveDiscussion.test.ts`): Punkte, lesbar, alles richtig gibt alle Punkte; die Gegenprobe der Tätigkeit (`checkTask` aus
  `curve/discTestKit.ts`) an der Aufgabe hinter der Nummer (`discExamSource`), richtige Antworten wie dort; Teile, $f'$ und $f''$ im Auftrag;
  Anteile der Formen; Folgefehler mit eigener Rechnung an der angezeigten Funktion (Wechsel aus dem Text der eigenen Antwort, Höhe aus $f$;
  Wertemenge und globale Extrema aus den eigenen Werten; fehlen nicht, wo die Höhe feststeht); Eintippen; nichts verraten; Abwechslung.
  Browser-Tests in `e2e/math-exam.spec.ts` (sechs Formen; Stellen eintippen, Extrema aus der eigenen Monotonie als Folgefehler).
- **Unabhängige Prüfung:** 600 Aufgaben mit 7 465 Fragen und 21 418 falschen Antworten mit eigener Rechnung an der angezeigten Funktion
  nachgerechnet, dazu 631 Folgefehler aus der Monotonie, 349 aus der Krümmung, 5 961 bei globalen Extrema und Wertemenge und etwa 5 700
  Eingaben: ohne Befund in der Mathematik. Behoben: Die Antworten zur Monotonie kamen schon vor der Frage nach $D_f$ und zeigten ihn (bei e
  von $-\infty$ bis $\infty$, bei ln ab 0); jetzt kommt die Monotonie erst danach, ein Test prüft das für alle Fragen mit Intervallen.

## f, f′ und f″ untereinander: so gebaut (Schritt 8b-4)

- **Wo:** beim Ergebnis der Kurvendiskussion mit e und ln, wenn nach der Monotonie oder der Krümmung gefragt war, als eigenes Bild unter dem
  Ergebnisbild; damit auch in der Klausuraufgabe 6 nach der Abgabe und auf den Lernkarten der Kurvendiskussion. Nie bei den Fragen (es verriete
  die Stellen). Mit Krümmung drei Bilder ($f$, $f'$, $f''$), sonst zwei ($f$, $f'$).
- **Bild:** alle Bilder mit derselben $x$-Richtung wie das Ergebnisbild, $f$ oben (130 hoch), $f'$ und $f''$ darunter (je 90). $f$ in der Farbe
  des Texts, $f'$ und $f''$ blau über der Achse und orange darunter, die Fläche bis zur Achse zart getönt. Gestrichelt violett von jedem
  gefragten Hoch- und Tiefpunkt bis zur Nullstelle von $f'$, blaugrün von jedem Wendepunkt bis zur Nullstelle von $f''$ (dazwischen der
  Hoch- bzw. Tiefpunkt von $f'$ als Punkt), ein Sattelpunkt violett bis $f''$; die Lücke bei $x = 1$ grau durch alle Bilder. Darunter ein Satz,
  was Farben und Linien zeigen (auch: Sattelpunkt ohne Vorzeichenwechsel, keine Wendepunkte, Vorzeichenwechsel von $f''$ an der Lücke ohne
  Wendepunkt).
- **Höhe von $f'$ und $f''$:** Die Werte reichen oft über viele Zehnerpotenzen. Je Stück zwischen zwei Nullstellen bzw. Polen (mindestens 15 %
  der Breite): ein Buckel ganz, ein Anstieg zum Rand bzw. Pol zu 40 %; keine Seite mehr als fünfmal so hoch wie die andere, außer für die
  Punkte im Bild und so weit, dass jedes breite Stück zu sehen ist. Schmale Stücke dürfen ganz außerhalb liegen (bei $\frac{x}{\ln x}$ ist
  $|f''|$ links der Lücke nie kleiner als 3, rechts fast 0); ihr Vorzeichen zeigt die getönte Fläche bis zum Rand.
- **Regler „Stelle“:** Stellen im Abstand 0,05 bis 10 (höchstens 200, Zahlen mit höchstens zwei Stellen nach dem Komma) und genau die
  besonderen Stellen. Die senkrechte Linie geht durch alle Bilder, oben die kurze Tangente (blau steigend, orange fallend), in $f'$ und $f''$
  der Wert. Satz: „Bei $x = 0{,}35$: $f'(x) \approx 1{,}24 > 0$, also steigt $f$. $f''(x) \approx -0{,}8 < 0$, also ist $f$ rechtsgekrümmt.“ An
  den besonderen Stellen rastet er ein wie bei „Berührstelle ziehen“, der Satz ist exakt: Hochpunkt („$f'(x) = 0$, und $f'$ wechselt das
  Vorzeichen von $+$ nach $-$ … Passend dazu ist $f''(x) < 0$“), Sattelpunkt, Wendepunkt („Im Bild von $f'$ liegt hier ein Hochpunkt: Die
  Steigung von $f$ ist hier größer als in der Nähe.“). „Stelle wandern lassen“ (7 s, an jeder besonderen Stelle 1,2 s Halt); bei „Bewegung
  reduzieren“ springt der Knopf zur nächsten besonderen Stelle.
- **Technik:** Daten `GraphFigure.stack` (`DerivStack` in `analysis/graph.ts`), gebaut von `discStack` in `curve/discStack.ts` (aus `discGraph`,
  neues letztes Argument `stackOf`), Satz an einer Stelle `stackAt` und Einrasten `snapStack` in `analysis/derivStack.ts` (`snapSweep` nimmt
  dafür jede Liste von Stellen). Oberfläche `ui/draw/DerivStack.tsx`, eingehängt in `FunctionGraph.tsx` (unter dem Bild), Ablauf mit
  `sweepTimeline.ts`.
- **Tests** (`curve/discStack.test.ts`, alle Stufen, Funktionen und Mengen von Fragen, je 6 Aufgaben): liest die angezeigte Funktion mit dem
  Parser und leitet sie als Differenzenquotient ab; Kurven auf $f$, $f'$, $f''$, Farbe gleich Vorzeichen, jedes breite Stück zu sehen, Linien
  genau an den Vorzeichenwechseln von $f'$ bzw. $f''$ (Sattelpunkt ohne), Punkte, Stellen des Reglers, Sätze (Stelle und Punkt aus ihrem LaTeX,
  Richtung des Wechsels, Hoch- oder Tiefpunkt von $f'$, „steigt“/„fällt“ und Krümmung an jeder dritten Stelle, Steigung der Tangente),
  setzbar; Einrasten. Browser-Tests in `e2e/discussion.spec.ts` ($\frac{x}{\ln x}$ mit allem, nur Monotonie, Lernkarte, „Bewegung
  reduzieren“) und `e2e/math-exam.spec.ts` (nach der Abgabe).
- **Unabhängige Prüfung:** 2 352 Aufgaben aller Stufen mit etwa 303 000 Stellen des Reglers und 487 000 Aussagen mit eigener Rechnung
  nachgerechnet (Linien, Farben, Punkte, Sätze, Satz unter dem Bild, Lücke bei 1, auch über einen breiteren Bereich): ohne Befund in der
  Mathematik. Behoben: Der Einstieg sagte immer „An Hoch-, Tief- und Wendepunkten rastet der Regler ein“, auch wenn nur eine Art gefragt war;
  jetzt nennt er genau die Punkte ($T$, $W_1$, …). Dazu Tests für die Sätze unter dem Bild, die Namen $H$, $T$, $S$ und eigens für Sattelpunkte.

## Probeklausur Nur Analysis: so gebaut (Schritt 8b-5)

- **Aufgaben:** alle sieben Bausteine der Analysis in der Reihenfolge der Klausur (gebrochen-rationale Funktion, Graph ablesen,
  Umkehrfunktion, Ableitungen, Tangenten, Kurvendiskussion, Grenzwert), 45 Minuten, genau 50 Punkte, Schlüssel `mathe-an`. „Graph
  ablesen“ und „Umkehrfunktion“ kommen nicht jedes Jahr, gehören aber hierher, weil die Teil-Probeklausur die ganze Analysis üben soll;
  die Häufigkeit wie in den Altklausuren bekommt die ganze Probeklausur (Schritt 9).
- **Genau 50 Punkte:** Die sieben Aufgaben haben im Schnitt etwa 54 Punkte. Wie bei „Nur lineare Algebra“ zieht die App je Baustein
  Runde für Runde eine Aufgabe mehr, nimmt aber unter allen Wahlen, die genau 50 ergeben, eine zufällige statt der ersten
  (`spread`). Mit der ersten Wahl wären fast immer die letzten Bausteine gekürzt worden (Kurvendiskussion mit 11, Grenzwert mit 3
  Punkten); jetzt liegen alle Bausteine etwas unter ihrem Schnitt (Kurvendiskussion etwa 12,4 statt 13,3, auch 15 und 16 kommen vor).
  „Nur lineare Algebra“ bleibt bei der ersten Wahl, damit geschriebene Nummern ihre Aufgaben behalten (Test mit festen Startwerten).
- **Schnell genug:** „Ableitungen“ braucht zum Bauen etwa 0,1 s, die übrigen zusammen etwa 0,04 s je Runde. Darum zieht
  „Ableitungen“ in den ersten vier Runden nur eine Aufgabe (`once`), eine Probeklausur dauert am PC etwa 0,25 s. Der Verlauf speichert
  je Probeklausur die groben Formen der Aufgaben (`MockRecord.forms`, höchstens 500 Zeichen je Form), damit „Klausur beginnen“ die
  letzten drei nicht neu bauen muss; ältere Einträge ohne Formen baut die App wie bisher.
- **Formelsammlung:** Ableitungen der Grundfunktionen und die Regeln, Logarithmengesetze zum Umformen, L’Hospital und „wer wächst
  schneller“, e und ln umkehren, Tangentengleichung (`MATH_AN_FORMULA_CARDS`). Keine Rechenwege wie Asymptoten, Kurvendiskussion
  oder Graph ablesen, deren Merksätze wären schon die Antwort. Überschrift „Ableiten“ auch für den Lernkarten-Ordner „ableitungen“.
- **Klausur-Karte und Überblick:** je Probeklausur eine Kachel „Probeklausur“ mit ihrem Namen (mit zwei Probeklausuren vier Kacheln, ab
  Tablet zwei je Zeile), im Klausur-Überblick je ein Abschnitt. Gespeichert ist immer nur eine laufende Probeklausur: Läuft noch eine
  andere (auch in Chemie), zeigt das Deckblatt sie mit „Dort weiterschreiben“, und „Klausur beginnen“ fragt erst nach.
- **Nebenbei behoben:** Halbe Punkte in der Überschrift einer Aufgabe und in der Navigation der Auswertung mit Komma („10,5 Punkte“).

## Ganze Probeklausur: so gebaut (Schritt 9)

- **Aufgaben:** alle 13 Bausteine in der Reihenfolge der Klausur, 90 Minuten, genau 100 Punkte, Schlüssel `mathe-ganz`, Name „Ganze
  Klausur“. „Graph ablesen“ und „Umkehrfunktion“ kommen so oft wie in den 16 Altklausuren (13 bzw. 8 von 16, nicht 7 bzw. 5 von 9 wie
  früher geschätzt); ob sie dabei sind, entscheidet die Nummer (`MathMockSpec.sometimes`). So sind es 11 bis 13 Aufgaben. Ohne beide
  haben die übrigen elf im Schnitt etwa 95 Punkte, mit beiden etwa 106; die Wahl unter allen genauen Wahlen ist zufällig (`spread`) wie
  bei „Nur Analysis“.
- **Keine zusammengelegten Aufgaben:** Der Plan erlaubte, kleine Bausteine wie in der Klausur in einer Aufgabe zu bündeln (z. B. die
  Inverse in der Matrizen-Aufgabe, dann 10 bis 12 Aufgaben). Jeder Baustein bleibt eine eigene Aufgabe, weil Auswertung, „wie sicher“
  im Überblick und Wiederholung je Baustein zählen (Entscheidung 30.11.2026).
- **Deckblatt:** Zeit, Punkte, „11–13“ Aufgaben, die Bausteine mit „(nicht in jeder Klausur)“; mit Nummer (z. B. aus dem Verlauf) genau die
  Aufgaben dieser Klausur, nummeriert. Formelsammlung: erst Analysis, dann lineare Algebra. Auswertung: die Punkte selbst („Bestanden ist
  die Klausur ab 40 von 100 Punkten …“), keine Hochrechnung, keine Note.
- **Schnell genug:** Eine ganze Probeklausur zu bauen dauert am PC etwa 0,3 s. „Klausur beginnen“ probiert darum nur drei Nummern
  (`candidates`, sonst sechs) und zeigt währenddessen „Wird vorbereitet …“; mit drei Probeklausuren im Verlauf am PC 0,3 bis 1,2 s. Ganz
  ohne Wiederholung geht es ohnehin selten: Die groben Formen der linearen Algebra haben nur wenige Arten (gegen die letzten drei meist
  1 bis 3 gleiche).
- **Klausur-Karte:** fünf Kacheln (Wiederholen, ganze Klausur, die beiden Hälften, Überblick); ab Tablet zwei je Zeile, der Überblick
  über die ganze letzte Zeile. Während der Klausur am Handy die Knöpfe der Aufgaben in zwei gleich langen Zeilen, ab Laptop in einer.
- **Nebenbei behoben:** Die Klausuraufgabe „Determinante mit Parameter“ gab nach 200 Versuchen auf; bei etwa 2 von 1000 Nummern
  (z. B. 229651) reichte das nicht, dann brach auch die Probeklausur ab. Jetzt bis zu 2000 Versuche, frühere Nummern behalten ihre Aufgabe.

## Abschluss: so gebaut (Schritt 10)

Drei unabhängige Prüfer, jeder mit eigenem Blickwinkel; gemeldet wurden nur echte Fehler.

- **Mathematik** (eigene Rechnung, ohne die Engine sich selbst prüfen zu lassen: Ableitungen über Differenzen, Grenzwerte mit
  Zahlen nahe der Stelle, Umkehrfunktion über $f(f^{-1}(y)) = y$, eigene Determinanten und Inversen, Vorzeichenwechsel von $f'$ und
  $f''$ an Rasterpunkten): 4000 Klausuraufgaben (je Aufgabe 300 Nummern), 900 Probeklausuren, 8900 Übungsaufgaben aller neuen
  Tätigkeiten und Stufen, rund 620 000 Prüfungen. Alle Ergebnisse und Zwischenschritte stimmen, jede richtige Antwort wird auch
  eingetippt angenommen, keine Nummer bricht ab; die Probeklausuren haben immer genau 50 bzw. 100 Punkte. Gefunden und behoben:
  - Aufgabe 10 und Tätigkeit „Gleichungssysteme mit Parameter“: Beim Sonderwert ohne Lösung war eine „falsche“ Stufenform nur ein
    anderes Vielfaches der Widerspruchszeile ($0\;0\;0 \mid -9$ statt $0\;0\;0 \mid -18$), also auch richtig (etwa jede dritte Nummer).
    Solche Tabellen gelten jetzt als gleichwertig und fallen weg.
  - Aufgabe 11 und Tätigkeit „Geraden und Ebenen“: Nach dem Einsetzen der Geraden in die Ebene hatte manche falsche Gleichung dieselbe
    Lösung wie die richtige ($6k - 7 = -1$ und $8k - 9 = -1$, beide $k = 1$); die fallen jetzt weg. In der Klausuraufgabe stand „Bring
    alles auf eine Seite“ ohne die Seite, dann wäre auch die Gegenzahl richtig gewesen; jetzt „alles auf die linke Seite, sodass rechts
    $0$ steht“.
  - Aufgabe 9: Bei etwa jeder 20. Nummer lag im Lösungsbereich von „spitz“ bzw. „stumpf“ ein Wert, bei dem die Vektoren parallel sind
    (Winkel $0°$ bzw. $180°$). Solche Aufgaben werden nicht mehr gebaut.
  - Bleibt bewusst so: „Ungeschickt als Bruch geschrieben“ ist gleichwertig, aber ein Irrweg (seit der Prüfung vom 15.11.2026); in
    Aufgabe 6 gibt es zur Monotonie keinen Folgefehler aus eigenen falschen Stellen, in Aufgabe 13 rechnet nach $\det A = 0$ der
    richtige Wert weiter (beides wie geplant).
- **Regeln und Texte** (alle Fehlertexte und Katalogbeispiele der neuen Tätigkeiten, Lernkarten, Formelsammlungen, Deckblatt und
  Auswertung, etwa 750 Übungsaufgaben und je 25 bis 40 Nummern jeder Klausuraufgabe; alle 434 Fehler der Klausuraufgaben stehen im
  Katalog, auf einer Karte und haben einen eigenen Text). Behoben:
  - Klausur-Überblick: Bei der ganzen Probeklausur stand „die 13 Bausteine der  am Stück, wie die Hälfte der echten Klausur“; jetzt
    „alle 13 Bausteine am Stück wie in der echten Klausur; 2 davon kommen nicht in jeder Klausur dran“.
  - Zwei Katalogbeispiele bei den Grenzwerten zeigten als Fehler einen in Wahrheit richtigen Grenzwert ($x \ln x \to 0$,
    $\frac{1}{x} - \frac{1}{\sin x} \to 0$), dazu eines bei der Kurvendiskussion; jetzt Beispiele mit wirklich falschem Ergebnis, und ein
    Test rechnet jedes Katalogbeispiel mit Endwert nach.
  - Fehlende Bedingungen, auch in der Formelsammlung: $\frac{\ln x}{x^k} \to 0$ nur für $k > 0$, $x^{\alpha} \ln x \to 0$ nur für
    $\alpha > 0$, $\sqrt[n]{x^m} = x^{\frac{m}{n}}$ nur für $x \ge 0$.
  - Die Kurvendiskussion schrieb Intervalle mit runden Klammern, alle übrigen Mathe-Aufgaben nach außen gedreht ($\left]0, 2\right[$,
    Entscheidung von 5a-1); in der ganzen Probeklausur standen beide nebeneinander. Jetzt überall nach außen gedreht; die Texte sagen
    „Klammer nach innen“ (Wert gehört dazu) und „Klammer nach außen“ statt „eckig“ und „rund“.
- **Oberfläche** (echter Browser, Handy und Laptop, hell und dunkel: alle 13 Klausuraufgaben mit je 6 Nummern, die drei
  Probeklausuren bis zur Auswertung, die neuen Tätigkeiten in allen Stufen, 115 Lernkarten; rund 330 Bildschirmfotos; nichts ragt
  heraus, keine Formel als Rohtext, keine Knöpfe unter 44 px, keine Animation von selbst). Behoben: In der Auswertung der Probeklausur
  stand „10.5“ statt „10,5“ bei den höchsten Punkten (auch im Klausur-Überblick und auf der Seite des Fachs möglich); zwei doppelte
  Schlüssel (Fehlermeldung im Browser): auf der Lernkarte „Krümmung und Wendepunkte“ zwei gleiche Zeilen, in der Liste der Lernkarten
  der Ordner Mechanik doppelt. Nicht geändert: In sehr schmalen Feldern des Vorzeichen-Streifens (Bild „Graph entsteht mit“) stehen
  Name und Zeichen dicht beieinander, ohne sich zu überdecken. Nicht ganz durchgelaufen (der PC war mit mehreren Sitzungen sehr
  langsam): Laptop dunkel, Eintippen mit der Mathe-Tastatur; das prüfen die Browser-Tests der einzelnen Schritte. Bei der eigenen
  Durchsicht danach: Auf drei Karten der Kurvendiskussion waren reine Textzeilen im Formelkasten am Handy nur durch Wischen ganz zu
  lesen; jetzt in kürzere Zeilen geteilt. Dasselbe auf weiteren Karten ist in docs/ROADMAP.md vorgemerkt.

## Offene Fragen an den Nutzer

1. **Was macht Spur A nach M13?** (01.12.2026) Laut docs/SPUREN.md läuft danach Spur B. Vorschlag: Spur A ruht bis zur Klausur, die
   Sitzungen gehen an Physik, Mechanik und Werkstoffkunde; Fehler, die dir beim Üben in Mathe auffallen, behebt eine
   kurze Sitzung von Spur A.
   **Beantwortet** (01.12.2026): weiter an Mathe, und zwar mit dem Umbau der Struktur (M14, docs/PLAN-M14.md), vorgezogen vor
   die Klausuren.

## Bekannte Risiken

- **Auswählen ist leichter als selbst schreiben.** Darum fragt die App den Rechenweg Schritt für Schritt ab, deckt
  Schritte, die man in der Klausur selbst schreibt, erst nach „Auf Papier gelöst“ auf, und bietet „Eintippen“ an.
- **Kurvendiskussion und Randverhalten** sind die größte neue Rechenarbeit für die Engine (Begründungen wie „e wächst
  schneller als jede Potenz“). Darum spät im Plan und in zwei Teilen.
- **Gemeinsame Daten über Teile hinweg** brauchen einen Umbau der Baukästen (Daten übergeben statt selbst ziehen). Er
  beginnt bei den M7-Bausteinen in Schritt 1, wo die Baukästen am saubersten getrennt sind.


## Antworten des Nutzers (14.11.2026)

1. **Aussehen:** passt.
2. **Punkte vergeben:** wie in Chemie (Rechenweg als Fragen zum Auswählen oder Eintippen, die App bewertet allein).
3. **Teil-Probeklausuren** „Nur lineare Algebra“ und „Nur Analysis“: ok.
4. **Bestehen:** vermutlich ab 40 von 100 Punkten wie bei Chemie.
