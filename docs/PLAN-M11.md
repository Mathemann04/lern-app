# Plan für Meilenstein 11: Technische Mechanik 1 (Statik)

Status: **freigegeben** (Nutzer, 15.11.2026: „Freigabe“, alle Themen gleich wichtig, vorläufige Übungsklausur ja,
Taschenrechner und eigene Formelsammlung erlaubt; Antworten ganz unten). Schritte 1a und 1b-1 fertig (15.11.2026), 1b-2a,
1b-2b, 1b-2c, 1b-3, 2a, 2b-1 und 2b-2 fertig (16.11.2026), 2c-1 fertig (17.11.2026), 2c-2a (26.11.2026), 2c-2b und 2c-3 (27.11.2026)
fertig, 2d-1 fertig (28.11.2026), 2d-2a und 2d-2b fertig (29.11.2026), 2d-3 fertig (30.11.2026), 3a fertig (01.12.2026, statische
Bestimmtheit), 3b fertig (02.12.2026, mehrteilige Tragwerke mit Zahlen), 3c-1 fertig (04.12.2026, zwei Teile mit Gelenk in Stufe 5
mit Buchstaben), 3c-2a fertig (05.12.2026, Stehleiter mit Seil in Stufe 5, schräge Kräfte häufiger), 3c-2b fertig (07.12.2026,
drei Teile mit schrägem Loslager in Stufe 5), 3c-3 fertig (01.01.2027, Ausnahmewinkel), 4a fertig
(01.01.2027, Klausur-Karte, Klausur-Überblick, Klausuraufgaben 3 und 4), 4b fertig (02.01.2027, kurze Fragen für jeden Tag),
5a fertig (02.01.2027, Fachwerke, Teil 1), als Nächstes 5b (Ritterschnitt, Klausuraufgabe „Fachwerk“).

Entwurf zum Ansehen und Anfassen (privat, nur für den Nutzer): https://claude.ai/artifact/NXxo7Mu2dULSj1CQ35egjL. Er zeigt
elf Bildschirme: die Seite des Fachs mit Klausur-Karte und acht Tätigkeiten, die Seite der Tätigkeit „Lagerkräfte“, eine
geführte Aufgabe (schätzen, Gleichung wählen, Ergebnis im Freikörperbild, typischer Fehler rot), Freischneiden (Bild wählen
oder Pfeile setzen), alle Lagersymbole mit „Vom echten Ding zum Modell“ und einem räumlichen Bild, ein Fachwerk mit
Nullstäben und Ritterschnitt zum Antippen, Schnittgrößen mit wanderndem Schnitt und „Verläufe zuordnen“, einen Schwerpunkt
Teil für Teil, Reibung zum Anfassen, den Klausur-Überblick und eine Klausuraufgabe. Alle Zahlen im Entwurf sind
nachgerechnet; die Seite ist nicht im Repo, weil sie nur ein Muster ist. Die App baut alles neu aus der Engine.

## Warum

- Die Klausur „Technische Mechanik 1: Statik“ (90 Minuten laut Modulhandbuch) liegt zwischen dem 25.01. und dem 12.02.2027
  (docs/SPUREN.md, Spur C). In der App gibt es dazu bisher nur den Baustein „Kräfte“ bei den Vektoren (M7 Schritt 3b:
  Komponenten, Resultierende, schiefe Ebene, Moment, Knoten mit Vektoren).
- Grundlage ist docs/MECHANIK.md: alle Aufgabenarten, Rechenschemata, typischen Fehler und Schreibweisen aus den Skripten
  (Kapitel 1 bis 8), den Übungsblättern 8 bis 19 und dem Lehrbuch (Kapitel 1 bis 9), am 15.11.2026 Seite für Seite geprüft.
- Es gibt keine Altklausur und keine Formelsammlung. Antwort des Nutzers (15.11.2026): Klausurniveau nach den
  Übungsblättern, Reibung nach Kapitel 9 des Lehrbuchs und den Blättern 18 und 19, Schwerpunkte nach der Tabelle im Skript,
  eine Probeklausur erst, wenn eine Altklausur kommt.
- Gestaltungswünsche des Nutzers (13.11.2026, MECHANIK.md „Gestaltung in der App“): Aufbau wie die anderen Fächer,
  Unterthemen zum Ankreuzen und Mischen, Freischneiden als eigene Übung, Ketten aus Freischneiden, Gleichungen und
  Rechnen, der Ritterschnitt in Schritten, acht weitere Übungsarten, viele Bilder wie bei Brilliant.

## Grundprinzip

1. **Fach → Tätigkeit → Bausteine → Stufe**, wie Mathe seit M6. Das Fach „Technische Mechanik 1“ (Id `mechanik`, heute ein
   leeres Fach „Technische Mechanik“ mit dem Gebiet „Statik“) zeigt oben die Klausur-Karte, darunter das Gebiet Statik mit
   acht Tätigkeiten als Kacheln (eigene Farbe, eigenes Bild), die Kachel „Mechanik mischen“ und unter „Nachlesen“ die
   Lernkarten.
2. **Tätigkeit** heißt, was du tust (Lagerkräfte berechnen, freischneiden, Stabkräfte bestimmen …). **Bausteine** sind das,
   womit du es tust (Lasten, Lager, Arten von Tragwerken, Verfahren). Die **Stufe** sagt nur, wie verschachtelt die Aufgabe
   ist, nie neuer Stoff. Eine Aufgabe kommt nur dran, wenn alle ihre Bausteine angekreuzt sind (`blockCombos` wie in Mathe);
   „nur“ übt einen Baustein allein. Alle Unterthemen aus dem Wunsch des Nutzers sind da, als Tätigkeit (Freischneiden,
   Fachwerke, Schwerpunkte …) oder als Baustein (Momente, Bestimmtheit, mehrteilige Tragwerke, Nullstäbe,
   Knotenpunktverfahren, Ritterschnitt).
3. **Fünf Stufen** mit den Namen aus Mathe: Einstieg, Grundlagen, Kombiniert, Klausur, Profi. Stufe 4 entspricht den
   Übungsblättern, Stufe 5 heißt „kaum noch schwerer“: mehrteilig, quer durch die ganze Tätigkeit, mit Grenzfällen.
4. **Geführt und frei** wie überall. Geführt: je Schritt eine Auswahl, die falschen Antworten kommen aus den typischen
   Fehlern (auch Bilder als Antworten). Frei: Zahl mit Einheit oder Term in $F$, $a$, $q_0$ eintippen (die Engine prüft
   mathematisch), im Bild antippen, Pfeile setzen.
5. **Ketten**: Eine Aufgabe läuft Schritt für Schritt: schätzen, freischneiden, Momentenpunkt wählen, Gleichung aufstellen
   (halb geführt: Term ergänzen oder richtige Gleichung wählen), ausrechnen, Probe. Höhere Stufen verketten mehr Schritte.
6. **Alles aus der Engine**: Lösungen, Zwischenschritte, Bilder und falsche Antworten rechnet `src/engine/mech/` aus einer
   Beschreibung des Tragwerks. Nichts von Hand, nichts aus Skript oder Buch abgezeichnet (CLAUDE.md, Urheberrecht).
7. **Schreibweisen genau wie in MECHANIK.md** (Abschnitt „Konventionen“): $x$ nach rechts, $y$ nach oben, gegen den
   Uhrzeigersinn positiv; Moment um einen Punkt $M^{(A)}$, Einspannmoment $M_A$; Lagerkräfte $F_{Ax}$, $F_{Ay}$, $F_B$;
   Stabkräfte $S_1, S_2, \ldots$ als Zug angesetzt, Knoten römisch, Stäbe arabisch; Schnittgrößen mit $z$ nach unten und
   positiven Werten nach unten aufgetragen, mit ⊕ und ⊖; $\mu_0$ für Haften, $\mu$ für Gleiten, Haftkraft $H$,
   Reibungskraft $R$, Normalkraft $F_N$. Jede Lagerkraft steht mit ihrer Bezugsrichtung im Bild, nie als nackte Zahl. Die
   Lernkarten nennen jeweils auch die Schreibweise des Lehrbuchs.
8. **Wiederverwenden**: Klausurmodus aus Chemie und M13, Wissensfragen (`engine/quiz/`, Auswahl, Zuordnen, Ordnen) aus
   Chemie, Kräfte und Kreuzprodukt aus M7, das Gauß-Verfahren aus M7 für die Gleichungssysteme, Zahlen mit Toleranz aus
   `engine/quantity/judge.ts`, Bilder zum Abspielen und Anfassen nach dem Vorbild von `VectorFigure`.

## Die acht Tätigkeiten

Reihenfolge auf der Seite wie in der Vorlesung; Farben als Vorschlag wie im Entwurf. Die Tätigkeiten bekommen Ids mit
der Vorsilbe `tm-` (z. B. `tm-lager`, wie `chem-…` bei Chemie). Die Bausteine bekommen Ids nur aus Kleinbuchstaben, weil
Aufgabennummern wie `streckenlast.2-4711` keinen Bindestrich erlauben, und keine, die es in Mathe schon gibt (`kraefte` und
`integral` sind vergeben): Dieselbe Id meint in `BLOCK_CODES` überall denselben Baustein. Bausteine, die in zwei
Tätigkeiten vorkommen (Einzelmomente, Streckenlasten, Gelenke), teilen sich deshalb ihre Id.

| Tätigkeit (Farbe) | Bausteine | Vorlesung |
| --- | --- | --- |
| Kräfte und Momente (blau) | Kräfte zerlegen; Kräfte mit gemeinsamem Punkt (rechnerisch und mit Krafteck); Gleichgewicht am Knoten; Moment und Kräftepaar; Resultierende und Wirkungslinie (auch parallele Kräfte, Hebel, Mobile) | Kapitel 2 bis 4, Blätter 8 bis 10 |
| Freischneiden (orange) | Lager; Seile, Rollen und Federn; glatte Berührung; Gelenke und mehrere Teile; vom echten Ding zum Modell | Kapitel 1 bis 5 |
| Lagerkräfte (türkis) | Lasten: Einzelkräfte (senkrecht und schräg), Einzelmomente, Streckenlasten; Lager: Einspannung, schräges Loslager und Pendelstütze, Seile und Rollen; Tragwerke: Winkel und Rahmen, mehrteilig mit Gelenk, statische Bestimmtheit. Fest- und Loslager sind immer dabei | Abschnitt 4.6 und Kapitel 5, Blätter 11 und 12 |
| Fachwerke (indigo) | Nullstäbe; Knotenpunktverfahren; Ritterschnitt; Aufbau und Bestimmtheit | Kapitel 5, Blatt 13 |
| Schwerpunkte (fuchsia) | Flächen aus Rechteck und Dreieck; Kreise und Kreisteile (Loch, Halbkreis, Kreisausschnitt, Parabelflächen aus der Tabelle des Skripts); Linien; Körper und Massen; Integration; Streckenlasten zusammenfassen | Kapitel 7, Blatt 16 |
| Schnittgrößen (violett) | Einzelkräfte; Einzelmomente; Streckenlasten; Dreieckslasten; Kragträger; Gelenkträger; Rahmen; räumlicher Träger (ab Schritt 10) | Kapitel 8, Blatt 17 |
| Reibung (rosé) | Haften oder Rutschen; Grenzen einer Kraft (Haftungswinkel); Fahrzeuge und Achslasten; Bremsen und Selbsthemmung; Seilreibung | Lehrbuch Kapitel 9, Blätter 18 und 19 |
| Räumliche Statik (smaragdgrün) | Kräfte im Raum; Momente im Raum; Knoten im Raum; Lager im Raum (auch Welle) | Kapitel 6, Blätter 14 und 15 |

Inhalte, die nur im Lehrbuch stehen (Seileck, Kraftschraube, Cremona-Plan, Polplan, Föppl-Klammer, Schraube,
Raumfachwerk), kommen höchstens in Stufe 5 und sind dort als „nur im Lehrbuch“ gekennzeichnet; Kapitel 8 des Buchs
(Arbeit, Stabilität) kommt nicht, solange die Vorlesung es nicht bringt (MECHANIK.md). Der Bogen steht im Skript nur mit
seinen Koordinaten, darum nur als Wissensfrage.

### Stufen je Tätigkeit

| Tätigkeit | 1 Einstieg | 2 Grundlagen | 3 Kombiniert | 4 Klausur | 5 Profi |
| --- | --- | --- | --- | --- | --- |
| Kräfte und Momente | eine Kraft zerlegen, ein Moment mit rechtwinkligem Hebelarm | Winkel zur Senkrechten oder zu einer Wand, Resultierende aus zwei bis drei Kräften, Moment mit schrägem Hebelarm, Kräftepaar | Knoten mit Freischnitt und zwei Unbekannten, Krafteck mit Sinus- und Kosinussatz, Lage der Wirkungslinie | Winkel aus Maßen (Seillänge, Radius, Stufenhöhe), Walze an Seil oder Stufe, Rolle, verschachteltes Mobile, allgemein mit Buchstaben | Gleichgewichtslage gesucht (drei Kräfte durch einen Punkt), Grenzfall (Walze hebt ab), Lastfälle überlagern, Nachweis „hängt nicht von … ab“ |
| Freischneiden | ein Lager oder ein Kontakt: welche Kräfte? Wertigkeit | ein Teil mit zwei Lagern: richtiges Freikörperbild unter vier | Teil mit Seil über Rolle, Kontakt, Gewicht, schrägem Lager; „Welcher Pfeil ist falsch?“ | zwei Teile mit Gelenk, gegengleiche Zwischenkräfte, ganzes System gegen getrennte Teile | drei Teile, Walzen aufeinander, Leiter mit Seil, Modell aus dem echten Ding und dann freischneiden |
| Lagerkräfte | eine Gleichung: welche liefert $F_B$ direkt, eine Unbekannte ausrechnen | alle drei Lagerkräfte am Balken, zwei bis drei Lasten, Betrag und Richtung der Kraft in A | Kette mit Freischneiden, Schätzen und Probe | wie Blätter 11 und 12: Winkel, Rahmen, schräges Loslager, Seil über Rolle, Feder, ein Gelenk, allgemein mit Buchstaben | Dreigelenkbogen, Gelenkrahmen mit schrägem Loslager, Stehleiter mit Seil als Term, wann hebt B ab, Ausnahmewinkel (Determinante null), Lastfälle überlagern |
| Fachwerke | Nullstab-Regel an einem Knoten, ein Knoten mit zwei Stäben, Ritterpunkt zu einem gegebenen Schnitt antippen | kleines Fachwerk (5 bis 7 Stäbe): alle Nullstäbe, Lagerkräfte und zwei Knoten, ein Stab mit Ritterschnitt | Kette: Bestimmtheit, Lagerkräfte, Nullstäbe, Ritterschnitt mit Zug oder Druck | wie Blatt 13 (9 bis 13 Stäbe): Stabkrafttabelle, Ritterpunkt außerhalb, parallele Stäbe, auskragend vom freien Ende | eine Stabkraft gegeben, Last gesucht; Last zwischen zwei Knoten aufteilen; bewegliches Fachwerk erkennen; Schnitt durch Stab und Gelenk |
| Schwerpunkte | eine Grundfläche aus der Tabelle | zwei Teile, auch mit Loch, Tabelle | drei bis vier Teile, Symmetrie, Teilschwerpunkte im gemeinsamen System | wie Blatt 16: Kreisteile mit halbem Öffnungswinkel, Draht aus Strecken und Bögen, Dichten, Einzelmassen im Raum, Integration geführt | Maß gesucht (Loch so groß, dass S auf einer Linie liegt), beide Streifenrichtungen, quer |
| Schnittgrößen | an einer Stelle: $Q$ und $M$ am abgeschnittenen Teil, welcher Verlauf passt (Faustregel) | Einfeldträger mit ein bis zwei Lasten: Eckwerte, Verläufe wählen und zuordnen | Kette: Lagerkräfte, Bereiche, $Q(x)$ und $M(x)$, größtes Moment | wie Blatt 17: Kragträger, Dreieckslast mit Rand- und Übergangsbedingungen, Gelenkträger, schräge Kraft mit $N$ | Rahmen mit Strichlinie und Ecken, Last gesucht, damit $M$ an einer Stelle null wird, Föppl-Klammer (nur im Lehrbuch) |
| Reibung | Haftbedingung prüfen, $\mu_0$ oder $\mu$? | Klotz auf schiefer Ebene: haftet er? eine Kraftgrenze; ein Seil um einen festen Zylinder | beide Grenzen einer Kraft, Haftungswinkel, Seil mit Umschlingungswinkel aus der Geometrie | wie Blätter 18 und 19: Fahrzeug mit Achslasten und Zughaken, Bandbremse in beiden Drehrichtungen, mehrere Zylinder, Klotz mit Seil zu hängender Masse | Leiter mit zwei rauen Stellen (Grenzfall), Selbstsperrung als Bedingung, gestapelte Körper: welche Fuge rutscht |
| Räumliche Statik | Komponenten aus zwei Punkten, Richtungskosinus, Moment um eine Achse | Resultierende und Moment um einen Punkt mit $\vec r_A \times \vec F$, Wertigkeit räumlicher Lager | Knoten mit drei Seilen, Einspannung mit einer Last | wie Blätter 14 und 15: Bock und Stützen, Platte auf drei Stützen, Welle mit Zahnrad, Achsen klug wählen | Welle mit dem Moment um die Achse als sechster Unbekannter, Dyname, quer |

## Arten von Fragen

- **Bekannt aus Mathe und Chemie:** Auswahl (Text, Formel oder Bild), Zuordnen, Ordnen, Eintippen. Neu: Zahl mit Einheit
  (Toleranz 1 % wie bei Chemie, „knapp daneben“ als Hinweis auf die Rundung) und Term in $F$, $a$, $q_0$, $l$.
- **Neu: Antippen im Bild** (ein oder mehrere Stäbe, ein Knoten, ein Punkt, eine Stelle am Balken) und **Pfeile setzen**
  (an einem Lager oder Kontakt Kräfte und Momente aus einer Leiste wählen, wie im Entwurf; die Richtung eines Pfeils darf
  frei angenommen werden, Seile nur als Zug, glatte Berührung nur als Druck). Ziele mindestens 44 px.
- **Die acht gewünschten Übungsarten** (alle vom Nutzer gewünscht, 13.11.2026):
  1. *Erst schätzen, dann rechnen:* erster Schritt der Aufgaben zu Lagerkräften und Fachwerken ab Stufe 2 (Richtung einer
     Lagerkraft, Zug oder Druck). Nicht bewertet; am Ende steht der Vergleich.
  2. *Momentenpunkt wählen:* Schritt in Lagerkräften, Fachwerken (Ritterpunkt), Reibung und Raum (Achse), auch als eigene
     kurze Frage ohne Rechnen.
  3. *Fehler finden:* ab Stufe 3 in jeder Tätigkeit eine fertig gerechnete Lösung aus der Engine mit genau einem
     eingebauten typischen Fehler; den falschen Schritt antippen, dann „Warum ist das falsch?“.
  4. *Verläufe zuordnen:* in den Schnittgrößen, in beide Richtungen (Balken → Verlauf, Verlauf → Belastung).
  5. *Spielwiese:* siehe „Bilder zum Anfassen“.
  6. *Vom echten Ding zum Modell:* eigener Baustein beim Freischneiden (Leiter, Kran, Brücke, Hebel, Tür, Regal; das Bild
     des Gegenstands ist schlicht selbst gezeichnet).
  7. *Kurze Übungen für jeden Tag:* kurze Fragen (Wertigkeit, bestimmt oder nicht, Nullstäbe antippen, welcher Verlauf)
     kommen über die Wiederholung (Kachel „Wiederholen“), wenige Minuten am Tag.
  8. *Probeklausur:* siehe „Klausurmodus“.
- **Ziffern-Tipp** (Idee aus MECHANIK.md): Vor dem Aufdecken kann man sich die Ziffern eines Ergebnisses zeigen lassen, wie
  die „Lösungsstellen“ der Blätter, aber mit Vorzeichen und mit der Größe, zu der sie gehören.

## Bilder und Animationen

Wie bei Brilliant von Anfang an (CLAUDE.md, Regel „Bilder“). Die Engine rechnet jedes Bild aus derselben Beschreibung, aus
der sie die Aufgabe rechnet; Tests prüfen, dass Bild und Aufgabe zusammenpassen.

- **Zeichen-Grundlage** `ui/draw/StaticsFigure.tsx` (SVG wie `VectorFigure`, Namen als KaTeX darüber): Balken, Rahmen und
  Stäbe; Lager wie im Skript (Festlager direkt auf der Schraffur, Loslager mit Strich und Spalt, auch schräg, Einspannung,
  Pendelstütze, Gelenk, Schiebehülse, Seil, drehbare Rolle mit Achse, fester rauer Zylinder schraffiert ohne Achse, Feder,
  glatte Berührung); Lasten (Kraftpfeile mit Winkel oder Steigungsdreieck, Momentbögen, Strecken- und Dreieckslasten);
  Maßketten in m oder Vielfachen von $a$; Achsenkreuz mit Drehsinn (Kapitel 8: $x$ und $z$ nach unten; beim Rahmen das
  globale System mit Strich und die lokalen Systeme mit Strichlinie).
- **Farben:** Tragwerk und gegebene Lasten dunkel, gesuchte Kräfte blau, typische Fehler rot, Auswahl und Schnitte in der
  Farbe der Tätigkeit, Hilfslinien grau gestrichelt; hell und dunkel über die Farbwerte der App.
- **Freikörperbilder** (auch zweiteilig mit gegengleichen Kräften), **Fachwerke** (Knoten römisch, Stäbe arabisch,
  Schnittlinie, Nullstäbe gestrichelt, Zug und Druck farbig), **Diagramme** $N$, $Q$, $M$ untereinander mit derselben
  $x$-Skala (positiv nach unten, ⊕ und ⊖, Eckwerte, Parabeln exakt), **Schwerpunkte** (Teilflächen getönt, Löcher
  ausgespart, Teilschwerpunkte, Schwerpunktzeichen), **Reibung** (Klotz, schiefe Ebene, Haftungskeil, Seil um Scheibe),
  **Raum** vereinfacht in fester Schrägansicht, immer als Rechtssystem, Einzelmomente als Doppelpfeil.
- **Animationen auf Knopfdruck** (keine bei „Bewegung reduzieren“): „Lager lösen“ (das Lager verschwindet, die Kraftpfeile
  wachsen an seiner Stelle), „Hebelarm zeigen“ (das Lot auf die Wirkungslinie wird gefällt), Ritterschnitt (Schnittlinie,
  die Teile rücken auseinander, die Verlängerungen treffen sich im Ritterpunkt), Schwerpunkt Teil für Teil (das
  Schwerpunktzeichen wandert, das Loch zieht es weg), Seilkraft wächst um den Zylinder.
- **Bilder zum Anfassen** (die „Spielwiese“): Last auf dem Balken verschieben (Lagerkräfte und $M$-Verlauf ändern sich
  sofort), Schnitt wandern lassen ($Q$ und $M$ an der Stelle), Last am Fachwerk verschieben (Zug und Druck wechseln die
  Farbe), Loch verschieben (Schwerpunkt), Kraft am Klotz ändern (haftet oder rutscht, die Haftkraft wechselt die Richtung).
- **„Typischen Fehler zeigen“** wie bei M7: das Ergebnis eines typischen Fehlers rot im selben Bild.

## Klausurmodus

Wie bei Chemie und Mathe (M13), mit den Unterschieden, die aus der fehlenden Altklausur folgen.

- **Klausur-Karte** oben auf der Seite des Fachs: „Wiederholen“, „Klausur-Überblick“, „Probeklausur“ (siehe Frage 3).
- **Klausur-Überblick** mit neun Bausteinen nach den Übungsblättern. Statt „in X von Y Klausuren“ steht das Blatt da;
  die Punkte sind geschätzt und so gekennzeichnet. Je Zeile „wie sicher“ (aus den letzten drei Versuchen), „Klausuraufgabe
  üben“ und „Bausteine üben“ (Stufe 4, passende Bausteine angekreuzt). Was es noch nicht gibt, steht gestrichelt als
  „kommt noch“ da.

| Nr. | Baustein der Klausur | Blätter | Punkte (geschätzt) | Teile der Klausuraufgabe (Beispiel) | Üben in der App |
| --- | --- | --- | --- | --- | --- |
| 1 | Zentrales Kräftesystem | 8 | etwa 8 | Freischnitt, Winkel aus Maßen, Seil- oder Stabkräfte, Grenzfall | Kräfte und Momente |
| 2 | Kräftesystem reduzieren | 9, 10 | etwa 8 | Resultierende, Moment um A, Lage der Wirkungslinie, Hebel | Kräfte und Momente |
| 3 | Lagerreaktionen | 11, 12 | etwa 10 | Freikörperbild, Lagerkräfte, Betrag und Richtung in A, Probe | Lagerkräfte |
| 4 | Mehrteiliges Tragwerk | 12 | etwa 12 | Bestimmtheit, Freikörperbilder der Teile, Lagerkräfte, Gelenkkraft | Lagerkräfte |
| 5 | Fachwerk | 13 | etwa 12 | Bestimmtheit und Nullstäbe, Lagerkräfte, drei Stäbe mit Ritterschnitt, einer mit Knoten | Fachwerke |
| 6 | Räumliche Statik | 14, 15 | etwa 12 | Wertigkeit, Freikörperbild, Lagerreaktionen mit klug gewählten Achsen | Räumliche Statik |
| 7 | Schwerpunkt | 16 | etwa 10 | Zerlegen, Tabelle, $x_S$ und $y_S$, Abwandlung (Loch, Dichte) | Schwerpunkte |
| 8 | Schnittgrößen | 17 | etwa 14 | Lagerkräfte, $Q(x)$ und $M(x)$ je Bereich, Verläufe, größtes Moment | Schnittgrößen |
| 9 | Reibung | 18, 19 | etwa 12 | Freischnitt, Haftbedingung oder Grenzen, Seilreibung | Reibung |

- **Klausuraufgabe üben** wie in M13: Aufgabenblatt mit Teilen a, b, c und Punkten, Bild, wo die Blätter es tun ein
  Kontrollwert; Schritte, die man in der Klausur selbst hinschreibt (Freikörperbild, Gleichungen), zeigen ihre Antworten
  erst nach „Auf Papier gelöst, Antworten zeigen“. Bis zur Abgabe keine Rückmeldung; Bewertung mit `grade.ts`
  (Folgefehler zählen nicht doppelt), „Das solltest du üben“, Wiederholung der ganzen Aufgabe mit neuen Zahlen, wenn
  unter 80 % der Punkte.
- **Taschenrechner und Formelsammlung:** In der Klausur sind beide erlaubt (Antwort des Nutzers, 15.11.2026). Darum
  rechnen die Klausuraufgaben und die Stufen 4 und 5 auch mit echten Zahlen (Eintippen
  mit 1 % Toleranz), die Stufen 1 bis 3 mit „schönen“ Zahlen (besondere Winkel, 3-4-5-Dreiecke), die ohne Taschenrechner
  aufgehen.
  Die eigene Formelsammlung bildet die App mit den Lernkarten nach (in der Probeklausur aufrufbar wie bei Mathe).
- **Probeklausur:** schon vor einer Altklausur als vorläufige „Übungsklausur“ (Antwort des Nutzers, 15.11.2026): 90
  Minuten, Aufgaben aus den Bausteinen, die es schon gibt, nach den Übungsblättern, Punkte geschätzt und so
  gekennzeichnet; Deckblatt, Uhr, Auswertung, Verlauf wie bei Mathe. Kommt eine Altklausur, wird der Klausur-Überblick an
  ihr nachgezählt (wie in M13) und die Probeklausur angepasst.

## Technik (kurz)

- **Engine** `src/engine/mech/` (reines TypeScript, ohne React):
  - `model.ts`: Beschreibung eines Tragwerks (Punkte in Metern oder Vielfachen von $a$, Teile, Lager mit Richtung,
    Gelenke, Lasten); exakte Zahlen mit Brüchen und Wurzeln (`Surd` aus `linalg/forceTasks.ts`, wenn nötig nach `mech/`
    verallgemeinert), allgemeine Ergebnisse als Terme der Term-Engine.
  - `equilibrium.ts`: drei Gleichungen je Teil, Momentenpunkt wählbar, exakte Lösung mit Gauß (`linalg`), statische
    Bestimmtheit durch Abzählen und Determinante (die kinematischen Sonderfälle sind genau die mit Determinante null).
  - `truss.ts` (Fachwerke nach dem ersten Bildungsgesetz erzeugen, Knotengleichungen, Nullstab-Regeln, gültige Schnitte und
    Ritterpunkte), `sections.ts` (Schnittgrößen als stückweise Polynome mit exakten Brüchen, Sprünge, Knicke, Kandidaten
    für das größte Moment), `centroid.ts` (Tabelle der Grundflächen, zusammengesetzte Flächen, Linien, Körper),
    `friction.ts` (Haftbedingung, Grenzen, Seilreibung), `space.ts` (Kräfte und Lager im Raum, Kreuzprodukt aus `linalg`).
  - Baukästen je Tätigkeit (`mech/tasks/`): Lagerart, Zahl und Art der Lasten, Lage und Winkel aus schönen Werten,
    Spiegelung, Namen der Punkte; Formen merken und abwechseln (`pickFresh`), Kennzahlen aus M2b je Stufe.
  - Schritte als `GuidedStep` (Auswahl, Bilder als Antworten über ein neues Feld an `Choice`, Antippen, Pfeile setzen),
    freier Modus über `FreeTask`; Fehlerregeln `mech/errorRules.ts` mit Vorsilbe `tm-` im Fehlerkatalog unter „mechanik“,
    Texte für „Warum ist das falsch?“, Lernkarten `explain/mech/`.
- **Bilder** `ui/draw/StaticsFigure.tsx` und `ui/draw/SectionDiagram.tsx`; die Beschreibung des Bildes kommt aus
  `mech/figure.ts`.
- **Zusammenarbeit mit Spur B:** Freikörperbild, schiefe Ebene und Rolle braucht auch Physik (docs/PLAN-M10.md,
  „Freikörperbild antippen“: Kräfte an- und abwählen, dieselbe Eingabe wie hier „Pfeile setzen“). Wer zuerst baut, legt
  die Zeichnung und die Eingabe allgemein unter `src/ui/draw/` an; die andere Spur nutzt sie (Entscheidung 15.11.2026).
  Seit Schritt 2b-2: Eingabe `ui/draw/ArrowPalette.tsx` (Gruppen, Möglichkeiten, Antippen schaltet), Typen `ArrowSetting`,
  `ArrowGroup`, `ArrowOption`, `ArrowChoice` in `check/freeTask.ts`; das Bild liefert die Engine des Fachs.
- **Klausur** `src/engine/mechExam/` wie `mathExam/`; `examBlocks` am Fach Mechanik mit der Quelle statt der Häufigkeit;
  `exam/bySubject.ts` bekommt das dritte Fach.
- **Gemeinsame Dateien** (Liste der Fächer, Wege, Engines der Themen, Fehlerkatalog, Lernkarten, Klausur) nur ergänzen;
  vor jedem Pull Request `main` hineinmergen (Regel aus docs/SPUREN.md). „Mechanik mischen“ braucht das Mischen von
  Tätigkeiten mit Bausteinen (bisher nur Chemie): erst ein eigener kleiner Pull Request nur für den gemeinsamen Teil, so
  kann ihn Mathe später auch nutzen.
- **Tests** (CLAUDE.md): jede Lösung gegen eine unabhängige Gegenprobe (Gleichgewicht jedes Teils um mehrere Punkte mit
  Kommazahlen; jeder Knoten im Fachwerk; $\frac{dM}{dx} = Q$, Sprünge gleich den Kräften, $M = 0$ an Gelenken und freien
  Enden; Schwerpunkt durch Zerlegen in Dreiecke bzw. numerisches Integrieren; Reibung an den Grenzen); falsche Antworten
  nie gleichwertig zur Lösung; Abwechslung je Stufe; jede Fehlerregel mit Katalogbeispiel, Text und Lernkarte; Bild passt
  zur Aufgabe (Pfeile an den Angriffspunkten, Freikörperbild hat genau die Unbekannten der Gleichungen, Eckwerte im
  Diagramm gleich den Werten der Engine).

## Typische Fehler (erste Liste)

Aus MECHANIK.md, Spalte „Fehler“; jeder mit Katalogbeispiel, eigenem Text und Platz auf einer Lernkarte. Der Katalog wächst
je Schritt.

**Katalog (gebaut, `mech/errorRules.ts`, Stand Schritt 3c-3, 106 Fehler; der freie Modus der Lagerkräfte erkennt dieselben):**

- Gleichung wählen: `tm-zwei-unbekannte` (Gleichung mit zwei Unbekannten), `tm-faellt-heraus` (Momentenpunkt auf der
  gesuchten Kraft), `tm-kommt-nicht-vor` (gesuchte Größe steht nicht in der Gleichung).
- Momentengleichung: `tm-drehsinn` (Vorzeichen nicht aus dem Drehsinn), `tm-hebelarm` (Hebelarm zum falschen Punkt oder
  ganze Balkenlänge), `tm-ohne-hebelarm` (Kraft ohne Hebelarm ins Moment), `tm-nicht-zerlegt` (schräge Kraft mit dem
  Betrag), `tm-moment-mal-abstand` (Einzelmoment mit einem Abstand malgenommen), `tm-einspannung-ohne-moment`.
- Auflösen: `tm-aufloesen` (Vorzeichen beim Rüberbringen), `tm-nicht-geteilt` (nicht durch den Hebelarm geteilt).
- Kräftegleichungen: `tm-fy-vorzeichen` (bekannte Lagerkraft mit falschem Vorzeichen eingesetzt), `tm-last-vergessen`, `tm-fx-vergessen`
  (waagrechter Anteil vergessen), `tm-komponenten-vertauscht`.
- Streckenlast: `tm-strecke-q0` ($q_0$ statt Fläche), `tm-strecke-ort` (Angriff am Anfang statt in der Mitte),
  `tm-dreieck-voll` (Dreieck wie Rechteck), `tm-dreieck-mitte`, `tm-dreieck-seite` (Drittel vom falschen Ende).
- Probe: `tm-probe-gleiche` (Probe mit einer schon benutzten Gleichung).
- Stufe 4 (Schritt 1b-1): `tm-lager-senkrecht` (Kraft eines schrägen Lagers, einer Pendelstütze oder eines Seils senkrecht
  angesetzt), `tm-waagrecht-ohne-moment` (waagrechter Anteil ohne Moment, obwohl er über dem Momentenpunkt angreift),
  `tm-hebelarm-schraeg` (schräge Verbindung statt senkrechtem Abstand), `tm-seil-umlenkung` (Gewicht über die Rolle
  senkrecht statt in Seilrichtung), `tm-betrag-summe` (Anteile addiert statt Pythagoras), `tm-winkel-vertauscht` (Winkel
  zur Senkrechten), `tm-winkel-quadrant` (Quadrant nicht beachtet).
- Stufe 5 (Schritt 1b-2c): `tm-einheit` (Einheiten passen nicht: eine Länge fehlt oder ist zu viel), `tm-abheben-vorzeichen`
  (Bedingung falsch herum: ein Auflager drückt, ein Seil zieht), `tm-grenze-anderes-lager` (Bedingung am Festlager),
  `tm-grenze-umgedreht` (Ungleichung beim Teilen durch eine negative Zahl nicht umgedreht), `tm-lastfall-vergessen`,
  `tm-lastfall-vorzeichen` (Lastfälle abgezogen statt addiert).
- Freischneiden (Schritt 2a, eigener Katalog `tm-frei`): `tm-frei-zwei` (einwertiges Lager mit zwei Kräften),
  `tm-frei-richtung` (nicht senkrecht zur Fläche bzw. nicht längs der Stütze), `tm-frei-ecke` (an Ecke oder Kante senkrecht zum
  falschen Teil), `tm-frei-seil-druck`, `tm-frei-eigene` (Kraft, die das Teil selbst ausübt), `tm-frei-vergessen`,
  `tm-frei-einspannung` (ohne Moment), `tm-frei-moment` (Moment an einem drehbaren Lager), `tm-frei-lager-bleibt` (Lager nicht
  entfernt), `tm-frei-rolle` (Seilkraft über die Rolle senkrecht), `tm-frei-wertigkeit` (Wertigkeit falsch gezählt).
- Freischneiden Stufe 4 (Schritt 2c-1, zwei Teile mit Gelenk): `tm-frei-innen` (Gelenkkräfte am ganzen Tragwerk eingezeichnet),
  `tm-frei-gleich` (Gelenkkräfte an beiden Teilen gleich gerichtet), `tm-frei-gelenk-moment` (Moment im Gelenk),
  `tm-frei-ein-teil` (Gelenkkräfte nur an einem Teil).
- Freischneiden Stufe 5 (Schritt 2c-2a, drei Teile mit zwei Gelenken): `tm-frei-strecke-gelenk` (Streckenlast über dem Gelenk
  vor dem Trennen durch eine Ersatzkraft ersetzt, die nur an einem Teil sitzt).
- Freischneiden Stufe 5 (Schritt 2c-2b, Walzen und Stehleiter): `tm-frei-walze` (Kraft zwischen zwei Walzen senkrecht oder
  waagrecht statt auf der Linie durch beide Mittelpunkte). Seit diesem Schritt heißen `tm-frei-innen`, `tm-frei-gleich` und
  `tm-frei-ein-teil` allgemein „Innere Kräfte am Ganzen“, „Kräfte zwischen zwei Teilen gleich gerichtet“ bzw. „… nur an einem
  Teil“ (Gelenk, Seil von Teil zu Teil, Berührung zweier Teile).
- Vom echten Ding zum Modell (Schritt 2d-1, falsche Modelle): `tm-frei-modell-reibung` (rauer Boden als glatt, nur eine Kraft),
  `tm-frei-modell-gleiten` (glatt, lose aufgelegt oder auf Rollen als Festlager), `tm-frei-modell-bolzen` (Bolzen, Achse oder
  tragendes Scharnier mit nur einer Kraft), `tm-frei-modell-eingespannt` (drehbare Stelle als Einspannung),
  `tm-frei-modell-moment` (einbetoniert ohne Moment), `tm-frei-modell-richtung` (die eine Kraft in falscher Richtung),
  `tm-frei-modell-kette` (Kette oder Seil, als hielte es in jeder Richtung), `tm-frei-modell-strebe` (gedrückte Strebe als Seil),
  `tm-frei-modell-unbestimmt` (oberes Scharnier der Tür als Festlager: zu viele Lagergrößen), `tm-frei-modell-last` (Last an
  falscher Stelle, immer mit anderer Wirkungslinie), `tm-frei-modell-fehlt` (Last vergessen).
- Dinge aus mehreren Teilen (Schritt 2d-2a, falsche Modelle): `tm-frei-modell-starr` (Gelenk zwischen zwei Teilen als feste
  Ecke), `tm-frei-modell-verbindung` (Verbindung zwischen zwei Teilen vergessen, etwa das Seil der Stehleiter).
- Lager selbst wählen (Schritt 2d-2b, frei): `tm-frei-modell-einwertig` (Anschluss mit einer Kraft verwechselt: Rollen oder glatte
  Fläche, Seil oder Kette, Pendelstütze). Die übrigen Verwechslungen nennen die Fehler der Schritte 2d-1 und 2d-2a.
- Statische Bestimmtheit (Schritt 3a, 20 Fehler, Katalog `tm-lager`): abzählen `tm-bestimmt-lager-gezaehlt` (Lager statt
  Lagerreaktionen), `tm-bestimmt-wertigkeit`, `tm-bestimmt-einspannung` (ohne Moment), deuten `tm-bestimmt-unbestimmt` ($f > 0$
  „statisch unbestimmt“ genannt), `tm-bestimmt-verschieblich` ($f < 0$ „verschieblich“ genannt), `tm-bestimmt-abzaehlen` (Ergebnis
  falsch gedeutet), `tm-bestimmt-grad` (Grad nicht $\lvert f\rvert$); Ausnahmefälle `tm-bestimmt-sonderfall` (übersehen),
  `tm-bestimmt-falscher-fall`, `tm-bestimmt-kein-sonderfall` (gesehen, wo keiner ist); mehrere Teile `tm-bestimmt-teile` (Stäbe statt
  Teile), `tm-bestimmt-gelenk-uebersehen`, `tm-bestimmt-z-doppelt` (je Teil statt je Verbindung), `tm-bestimmt-gelenk-moment`,
  `tm-bestimmt-einteilig` (3 statt $3n$), `tm-bestimmt-z-vergessen`, `tm-bestimmt-pendelstab` (als Teil und als Verbindung),
  `tm-bestimmt-gelenk-wackelt` (Gelenk für eine Bewegung gehalten); Gelenkträger entwerfen `tm-bestimmt-gelenke-zahl`,
  `tm-bestimmt-gelenke-lage`.
- Mehrteilig mit Gelenk (Schritt 3b, 3 Fehler, Katalog `tm-lager`): `tm-gelenk-am-ganzen` (Momente um das Gelenk am ganzen Tragwerk
  statt am getrennten Teil), `tm-gelenk-fremde-last` (am Teil eine Kraft des anderen Teils mitgerechnet; bei den Gelenkkräften: alle
  Kräfte des Ganzen genommen, dann wären sie null), `tm-gelenk-system` (für zwei Unbekannte Gleichungen mit weiteren Unbekannten
  gewählt). Dazu kommen dort die Fehler der Lagerkräfte (Drehsinn, Hebelarm, Last vergessen …), der Bestimmtheit (abzählen) und beim
  Trennen im Gelenk `tm-frei-gleich` (auch: Gelenkkraft mit dem Vorzeichen des anderen Teils), `tm-frei-gelenk-moment`,
  `tm-frei-ein-teil` (`MEHRTEILIG_CUT_RULES`, ebenfalls im Katalog `tm-lager`).
- Ausnahmewinkel (Schritt 3c-3, 18 Fehler mit Vorsilbe `tm-ausnahme-`, Katalog `tm-lager`): Anfang `koerper` (am falschen Teil
  freigeschnitten); Matrix `hebel` (Hebelarme der beiden Anteile vertauscht), `vorzeichen` (Drehsinn eines Anteils), `anteile` (sin und
  cos vertauscht), `vergessen` (Moment eines Anteils vergessen); Determinante `det` (Plus statt Minus), `produkt` (nur die Diagonale),
  `laenge` (Hochzahl der Länge); Winkel `kehrwert`, `tan` (Sinus oder Kosinus statt Tangens), `einzeln` (Summanden einzeln null),
  `bogenmass`, `nullstelle` (Nullstelle von Sinus und Kosinus verwechselt); Bedeutung `linie` (falsche Wirkungslinie), `last` (an der
  Last festgemacht), `null` (Kraft wird null statt beliebig groß); Stützkraft `nenner` (mal statt durch die Determinante), `rechts`
  (rechte Seite ohne Vorzeichenwechsel).
- Fachwerke (Schritt 5a, 28 Fehler mit Vorsilbe `tm-fachwerk-`, eigener Katalog `tm-fachwerk`): Aufbau `verzaehlt`, `kreuzung` (Kreuzung
  als Knoten gezählt), `lager`, `formel`, `deutung` (Vorzeichen von $f$), `beweglich` (trotz $f = 0$ beweglich), `grund`, `stab` (an der
  falschen Stelle), `umbau`, `anschluss` (Knoten mit nur einem Stab); Nullstäbe `belastet`, `lagerknoten`, `geraten`, `uebersehen`,
  `runde` (nach der ersten Runde aufgehört), `regel`, `weglassen`; Knoten `lagerkraft`, `knotenwahl` (mehr als zwei Unbekannte), `pfeil`
  (nicht als Zug), `vergessen`, `anteil` (waagrecht und senkrecht vertauscht), `nicht-zerlegt`, `vorzeichen`, `umstellen`, `zug-druck`,
  `aufteilen` (Last zwischen zwei Knoten), `umkehren` (größte Last falsch herum).

- **Kräfte und Momente:** sin und cos vertauscht (Winkel zu einer anderen Achse gemessen), Vorzeichen im 2. bis 4.
  Quadranten, arctan im falschen Quadranten, Beträge statt Vektoren addiert, im Kosinussatz den Winkel des Lageplans statt
  $\pi - \alpha$, Drehsinn vergessen, Hebelarm schräg gemessen, Lage der Resultierenden zur falschen Kraft hin, Masse statt
  Gewichtskraft, Wirkungslinie auf der falschen Seite.
- **Freischneiden:** Kraft eingezeichnet, die das Teil selbst ausübt; Kraft vergessen; Loslager mit zwei Kräften;
  Einspannung ohne Moment; Moment im Gelenk; Seil auf Druck; Normalkraft schräg statt senkrecht zur Fläche; Kraft an einer
  Ecke senkrecht zum falschen Teil; Lagerkraft der Rolle senkrecht oder in Seilrichtung; Zwischenkraft an beiden Teilen
  gleich gerichtet.
- **Lagerkräfte und Bestimmtheit:** Einzelmoment mit einem Abstand malgenommen, Seilkraft an der Rolle nur einmal gezählt,
  Streckenlast als $q_0$ statt als Fläche, Dreieckslast in der Mitte angesetzt, negatives Ergebnis als Rechenfehler
  gedeutet, innere Kraft am ganzen System, $f$ richtig, aber alle Lagerkräfte parallel oder durch einen Punkt,
  Zwischenreaktionen je Teil statt je Verbindung gezählt, „statisch unbestimmt“ bei $f > 0$.
- **Fachwerke:** Druck als positiv gelesen, Nullstab-Regel am belasteten Knoten oder am Lagerknoten angewandt, Last
  zwischen zwei Knoten nicht aufgeteilt, Schnitt durch drei Stäbe am selben Knoten, falscher Ritterpunkt, Ritterpunkt bei
  parallelen Stäben gesucht.
- **Schnittgrößen:** ganze Streckenlast statt des abgeschnittenen Teils, Pfeile am negativen Ufer falsch,
  $\frac{dQ}{dx} = +q$, Sprung in $M$ bei einer Einzelkraft, Knick in $M$ beim Einzelmoment, größtes Moment unter der
  größten Last vermutet, Integrationskonstante vergessen, $M = 0$ an der Einspannung angesetzt.
- **Schwerpunkte:** durch die Zahl der Teile statt durch $\sum A_i$ geteilt, Loch addiert, Teilschwerpunkt im eigenen statt
  im gemeinsamen System, $\frac13$ von der falschen Seite, voller statt halber Öffnungswinkel, Grad statt Bogenmaß,
  $\frac{2r}{\pi}$ und $\frac{4r}{3\pi}$ verwechselt, Dichte vergessen, beim Streifen $y$ statt $\frac{y}{2}$.
- **Reibung:** Haftkraft ohne Prüfung gleich $\mu_0 F_N$ gesetzt, $\mu$ und $\mu_0$ verwechselt, Normalkraft mit sin statt
  cos, nur eine Richtung untersucht, Winkel in Grad in $e^{\mu\alpha}$, Umschlingungswinkel pauschal $\pi$, Seilenden
  vertauscht, fester Zylinder wie drehbare Rolle, alle Räder angesetzt, Höhe des Zughakens vergessen.
- **Raum:** $\vec F \times \vec r$ statt $\vec r \times \vec F$, mittlerer Term vertauscht, Ortsvektor statt Differenz zu
  $A$, linkshändiges Achsenkreuz, Kugelgelenk mit Momenten, Moment um die Wellenachse vergessen.

## Schritte

Reihenfolge nach dem Gewicht in der Klausur: zuerst die Lagerkräfte, auf denen fast alles aufbaut (Freischneiden,
Fachwerke, Schnittgrößen), dann der Klausurmodus mit den ersten Bausteinen, danach die übrigen Tätigkeiten mit je ihrer
Klausuraufgabe. Bis Schritt 9 übt „Bausteine üben“ für die Bausteine 1 und 2 der Klausur den Baustein „Kräfte“ bei den
Vektoren. Jeder Schritt lässt sich einzeln ausprobieren; danach Tests, Prüfung im Browser (Handy und Laptop, hell und
dunkel), Pull Request.

1. **Lagerkräfte, Teil 1**
   - **1a:** Fach „Technische Mechanik 1“ mit den acht Tätigkeiten (sieben als „kommt noch“), Zeichen-Grundlage
     `StaticsFigure` (Balken, Fest- und Loslager, Einspannung, Kräfte auch schräg, Momente, Streckenlasten, Maßkette,
     Achsenkreuz), Gleichgewicht und Löser für ein Teil, Tätigkeit „Lagerkräfte“ mit den Bausteinen Einzelkräfte,
     Einzelmomente, Streckenlasten und Einspannung in den Stufen 1 bis 3, geführt: schätzen, Gleichung für eine Unbekannte
     wählen, Gleichung aufstellen, ausrechnen, Probe; erste Lernkarten (Lager, Gleichgewicht, Momentenpunkt) und Fehler.
     **Gebaut (15.11.2026):** wie geplant, mit diesen Abweichungen: In Stufe 1 fragt die Aufgabe nach der
     Loslagerkraft, nach der senkrechten Festlagerkraft (Momente um das Loslager) oder nach dem Einspannmoment, manchmal
     mit Kragarm und mit einer Kraft nach oben. Schätzen ab Stufe 2 (Richtung der Loslagerkraft bzw. Drehsinn des
     Einspannmoments, nicht bewertet, Vergleich am Schluss), „Gleichung wählen“ und Probe in Stufe 3. Betrag und Richtung
     der Kraft im Festlager (Wurzel, Winkel) erst in 1b mit dem freien Modus; das Freischneiden als Schritt kommt nach
     Schritt 2. Das Freikörperbild am Schluss trägt nur die Namen der Lagerkräfte, die Werte stehen darüber (mit Werten
     stießen die Namen im Bild an die Lasten). Neuer Fehler `tm-ohne-hebelarm`: Ohne ihn hatte die Kragträger-Aufgabe mit
     einer Last am freien Ende zu wenige falsche Antworten und kam nie dran.
   - **1b** war zu groß für einen Schritt und ist dreigeteilt (Entscheidung 15.11.2026):
   - **1b-1:** schräges Loslager und Pendelstütze, Seile und Rollen, Winkel und Rahmen; Stufe 4 mit Betrag und Richtung der
     Lagerkraft und Probe. **Gebaut (15.11.2026):** drei neue Bausteine „Schräges Loslager und Pendelstütze“, „Seile und
     Rollen“ (Seil als Lager oder Gewicht über eine feste Rolle) und „Winkel und Rahmen“ (Gruppe „Tragwerke“); sie kommen
     wie im Stufenplan erst ab Stufe 4 vor, in den Stufen 1 bis 3 stehen sie blass mit „erst ab Stufe 4“. Stufe 4 gilt für
     alle sieben Bausteine: Balken, Winkel (Stiel mit Lager unten und Arm oben, oder Arm auf zwei Lagern mit Stiel) und
     Rahmen, Lasten mit Winkeln von 30°, 45° und 60° zur Waagrechten oder Senkrechten, Ergebnisse auf zwei Stellen
     gerundet. Kette: schätzen (beim schrägen Loslager „drückt oder hält fest“, bei der Pendelstütze Zug oder Druck),
     Streckenlast ersetzen, Gleichung wählen, Momentengleichung mit beiden Anteilen jeder Kraft, ausrechnen, $\sum F_y$,
     $\sum F_x$, Betrag und Richtung der Kraft im Festlager bzw. in der Einspannung (Winkel gegen den Uhrzeigersinn ab der
     positiven $x$-Achse), Probe mit den gerundeten Ergebnissen. Pendelstütze und Seil heißen $S$ und sind als Zug
     angesetzt; ein Seil zieht immer ($S > 0$). Neues Bild für ebene Tragwerke (`PlanarFigure.tsx`) mit waagrechter und
     senkrechter Maßkette; die Feder kommt mit Schritt 2 (Freischneiden).
   - **1b-2** war wieder zu groß und ist dreigeteilt (Entscheidung 16.11.2026):
   - **1b-2a:** freier Modus mit Zahl und Einheit in den Stufen 1 bis 4, Ziffern-Tipp. **Gebaut (16.11.2026):** Alle
     gesuchten Größen auf einmal eintippen (je Größe ein Kästchen mit Einheit; Stufe 4 dazu Betrag und Winkel der Kraft im
     Festlager bzw. in der Einspannung), unter dem Bild der Aufgabe. Stufen 1 bis 3 genau (auch als gekürzter Bruch),
     Stufe 4 gerundet (richtig bis 1 % bzw. 0,01 daneben, Winkel 0,3°; bis 4 % „Fast: Prüfe deine Rundung“; Winkel um 360°
     gedreht „Fast: Die Richtung stimmt“). Typische Fehler aus den falschen Antworten der Schritte, im freien Modus jede
     vergessene Last; Folgefehler (mit dem eigenen falschen Wert richtig weitergerechnet) werden nicht angestrichen;
     Kästchen dürfen leer bleiben („Bisher richtig“). „Ziffern zeigen“ wie die Lösungsstellen der Blätter (Ziffern ohne
     Komma, Einheit und Nullen am Anfang, dazu positiv, negativ oder null). „Lösungsweg aufdecken“ zeigt die Schritte des
     geführten Modus ohne das Schätzen, am Ende das Freikörperbild. Nebenbei: $q_0$ beim Dreieck links neben dem hohen
     Ende (stand über dem Namen einer Einzelkraft).
   - **1b-2b:** „Typischen Fehler zeigen“: das Ergebnis eines typischen Fehlers rot im Freikörperbild. **Gebaut
     (16.11.2026):** Knopf unter dem Freikörperbild (geführt beim Ergebnis, frei nach „Richtig!“ und im Lösungsweg, auf den
     Lernkarten). Rot werden die Lagerkräfte, die mit dem Fehler anders herauskämen, und die Last, bei der er passiert; die
     Werte stehen in der Erklärung darunter (im Bild nur Namen wie seit 1a). Je Aufgabe ein Fehler mit eigenem Zufall: aus der
     Momentengleichung (alle Fehler des Schritts „Gleichung aufstellen“, mit $\sum F_y = 0$ bzw. $\sum F_x = 0$ richtig
     weitergerechnet, die Probe um den anderen Punkt geht nicht auf: „Übrig bleibt ein Moment von …“) oder eine falsche
     Ersatzkraft der Streckenlast ($q_0$ ohne Länge, am Rand statt in der Mitte, Dreieck in der Mitte, vom niedrigen Ende,
     $q_0\,l$), überall gleich eingesetzt: Die Probe merkt das nicht, und die Erklärung sagt es. Fehler am Modell einer Kraft
     (nicht zerlegt, Anteile vertauscht, Lagerkraft senkrecht, Gewicht senkrecht) heißen „in $\sum M^{(A)} = 0$ …“.
   - **1b-2c:** Stufe 5 (mit Buchstaben, Grenzfälle wie „wann hebt B ab“, Lastfälle überlagern), frei als Term in $F$, $a$,
     $q_0$, $l$. **Gebaut (16.11.2026):** Stufe 5 „Profi“ für alle sieben Bausteine, alles mit Buchstaben: Lasten als
     Vielfache von $F$, $G$, $q_0$ und $M_0$, Längen als Vielfache von $a$ oder Bruchteile von $l$, schräge Kräfte und Lager
     mit Steigungsdreieck 3 : 4 : 5 (im Bild als kleines Dreieck, Maßketten mit Buchstaben). Drei Arten: **allgemein** (alle
     Lagerkräfte als Term: Ersatzkraft, Gleichung wählen, Momentengleichung, auflösen, Kräfte, Probe, bei der sich jeder
     Buchstabe einzeln weghebt), **Grenzfall** (ein Lager, auf dem das Tragwerk nur aufliegt, kann nur drücken, ein Seil nur
     ziehen: Bedingung wählen, dann die Grenze „$F \le \ldots$“ bzw. „$G \ge \ldots$“) und **Überlagern** (zwei Lastfälle
     mit je eigenem Bild, dann addieren, dann die Kräfte). Einheitenprobe als roter Faden: Falsche Antworten ohne Hebelarm
     oder Länge haben die falsche Einheit, neuer Fehler `tm-einheit`. Frei: alle Ergebnisse als Term eintippen (jede
     gleichwertige Form, gerundete Kommazahlen „Fast“, typische Fehler, Folgefehler auch beim Grenzfall, Einheitenprobe,
     Tasten $F$, $q_0$, $M_0$, $a$ bzw. $l$). „Typischen Fehler zeigen“ wie in den anderen Stufen; die Erklärung sagt, ob
     schon die Einheitenprobe den Fehler zeigt. Lastfälle heißen mit Worten („$F_B$ (Lastfall 1)“), weil $M^{(A)}$ den
     Bezugspunkt meint. Ohne Schätzen und ohne Betrag und Richtung (Stufe 4). Drei neue Lernkarten („Allgemein rechnen: mit
     Buchstaben“, „Grenzfall: Wann hebt ein Lager ab?“, „Lastfälle überlagern“), sechs neue Fehler. Mehrteilige Tragwerke und
     der Ausnahmewinkel kommen mit Schritt 3.
   - **1b-3:** Spielwiese „Last verschieben“. **Gebaut (16.11.2026):** eigene Seite (`#/spielwiese/tm-lager`, Kachel auf der
     Seite der Tätigkeit) mit sechs Spielwiesen: Einzelkraft, schräge Kraft, Einzelmoment, Streckenlast, Einspannung und
     „Lager verschieben“. Last bzw. Loslager in Schritten von 0,1 m im Bild ziehen oder antippen (Lager und Balkenenden rasten
     ein), mit Regler oder „−“ und „+“. Oben das Tragwerk (das bewegliche Teil in der Farbe der Tätigkeit, Maßkette wandert
     mit), darunter im selben Maßstab die wirklichen Lagerkräfte als maßstäbliche Pfeile in ihrer wirklichen Richtung,
     beschriftet mit dem Betrag (kein Name: Ein Name am Pfeil hieße „so angenommen“); darunter die Werte mit Namen und
     Vorzeichen, angesetzt wie in den Aufgaben („nach unten: andersherum als angenommen“), und die Gleichungen in der
     Schreibweise der Aufgaben, bei der Streckenlast mit Ersatzkraft (im Bild gestrichelt). Je Spielwiese zwei bis drei
     Aufträge „Probier das“ mit Erklärung („Schieb $F$ so, dass $F_{Ay}$ nach unten zeigt“, „Schieb $M_0$ einmal ganz
     hinüber“: Die Lagerkräfte ändern sich nicht). Der Verlauf des Biegemoments kommt mit Schritt 6 dazu.
2. **Freischneiden:** Tätigkeit mit den Bausteinen Lager, Seile, Rollen und Federn, glatte Berührung, Gelenke; geführt mit
   Bildern als Antworten, frei mit Pfeilen; „Vom echten Ding zum Modell“; Animation „Lager lösen“. Danach beginnen die
   Lagerkraft-Aufgaben ab Stufe 3 mit dem Freischneiden. Der Schritt ist geteilt (Entscheidung 16.11.2026):
   - **2a:** Tätigkeit „Freischneiden“ (orange) mit den Bausteinen Lager; Seile, Rollen und Federn; glatte Berührung, Stufen 1
     und 2 geführt mit Bildern als Antworten, „Lager lösen“, Lernkarten und Fehler. **Gebaut (16.11.2026):** Stufe 1: ein
     Lager oder eine Berührung (Festlager, Loslager auch schräg, Einspannung am Balken oder Mast, Pendelstütze, Seil, Feder,
     Seil über eine feste Rolle mit Gewicht, glatte Auflage, schräge glatte Fläche, glatte Wand, Kante): „Welche Kräfte
     überträgt … auf den Balken?“ mit vier Ausschnitten am Lager, dann die Wertigkeit (nicht beim Seil über die Rolle).
     Stufe 2: Balken, Winkel oder schräger Balken mit zwei Lagern und ein bis drei Lasten: erst das besondere Lager, dann
     „Welches Freikörperbild des ganzen Balkens ist richtig?“ (am Handy untereinander). Falsche Bilder aus elf Fehlern
     `tm-frei-…`, nie gleichwertig; das Modell ist immer gültig (statisch bestimmt, Seil zieht, Berührung drückt). Am Ergebnis
     das Freikörperbild mit „Lager lösen“. Drei Lernkarten; freier Modus noch nicht (Knopf „Frei“: kommt bald).
   - **2b** ist geteilt (Entscheidung 16.11.2026):
   - **2b-1:** Stufe 3 (Seil über Rolle, Berührung, Gewicht und schräges Lager zusammen; „Welcher Pfeil ist falsch?“ antippen).
     **Gebaut (16.11.2026):** Gestalten mit zwei besonderen Anschlüssen: Festlager und schräges Loslager, Pendelstütze, Seil,
     Feder oder glatte schräge Fläche, oft dazu ein Seil über eine Rolle; drei einwertige Lager ohne Festlager (Loslager,
     schräges Loslager, Pendelstütze bzw. Seil; glatte Auflage, glatte schräge Fläche, Seil bzw. Pendelstütze); schräger Balken
     mit Gewicht $G$ an glatter Wand oder auf einer Kante; Winkel mit Rolle. Eine Aufgabe hat einen Hauptbaustein und manchmal
     einen zweiten. Schritt 1: „Welcher Pfeil ist falsch?“ im Freikörperbild, genau ein Pfeil falsch (typischer Fehler mit
     einem Pfeil: falsche Richtung, Seil auf Druck, Kraft des Teils selbst, Ecke, Moment an einem drehbaren Lager, Seil über die
     Rolle senkrecht), im Bild antippen oder den Namen wählen; ein richtiger Pfeil erklärt, warum er stimmt; der gefundene wird
     rot. Schritt 2: den Anschluss richtig freischneiden (vier Ausschnitte, der gezeigte Fehler ist dabei). Am Ergebnis das
     Freikörperbild mit „Lager lösen“. Neue Lernkarte „Freikörperbild prüfen: Pfeil für Pfeil“ (zeigt das geprüfte Bild mit
     dem falschen Pfeil in Rot). Keine neuen Fehler. Keine Einspannung in Stufe 3 (ihre Fehler lassen etwas weg).
   - **2b-2:** der freie Modus „Pfeile setzen“ in den Stufen 1 bis 3 (Eingabe allgemein unter `src/ui/draw/`, auch für Physik):
     je Anschluss Kräfte und Momente aus einer Leiste unter dem Bild wählen wie im Entwurf, das Bild zeigt sie sofort; die
     Richtung darf frei angenommen werden, Seile nur als Zug, glatte Berührung nur als Druck; Prüfen erkennt die typischen
     Fehler je Anschluss. **Gebaut (16.11.2026):** Stufe 1 der gefragte Anschluss, Stufen 2 und 3 alle (Lager und Seil über
     die Rolle). Je Anschluss eine Gruppe Kacheln mit denselben Möglichkeiten, damit die Leiste nichts verrät: waagrecht,
     senkrecht, die schrägen Linien des Anschlusses (z. B. „⊥ Gleitfläche“ und „∥ Gleitfläche“, „∥ Seil“ und „⊥ Seil“, bei
     glatter Berührung auch „⊥ Balken“) und Moment. Antippen schaltet wie die Orbital-Kästchen der Chemie: Pfeil (erst nach
     oben bzw. rechts, beim Moment gegen den Uhrzeigersinn; bei Seil und glatter Berührung je Aufgabe zufällig, damit
     „zieht oder drückt?“ gefragt bleibt), umgedreht, wieder weg. Das Bild zeigt jede Wahl sofort: Pfeile
     blau auf der Seite des Lagers (beim Umdrehen springen sie nicht), das Lager dort nur noch blass, der Ausschnitt bleibt
     fest; ein Pfeil, der auf dem Balken läge, bekommt einen hellen Rand. Prüfen je Anschluss mit neun der elf Fehler
     des geführten Modus (ohne „Lager stehen gelassen“ und „Wertigkeit“): Moment an einem drehbaren Lager, Einspannung ohne Moment,
     Kraft vergessen, einwertig mit zwei Kräften, falsche Richtung, Ecke, Seil auf Druck, Kraft des Teils selbst, Seil über die
     Rolle senkrecht; leere Anschlüsse heißen „Bisher richtig, in $B$ fehlt noch etwas“ (zählt nicht als Fehler), Gruppen mit
     Fehler rot umrandet. Andersherum angenommene Lagerkräfte gelten und bekommen einen Satz dazu. Lösungsweg je Anschluss
     mit dem Ausschnitt, am Ende das Freikörperbild mit „Lager lösen“. Keine neuen Fehler und Karten.
   - **2c** ist geteilt (Entscheidung 17.11.2026): Stufen 4 und 5 mit dem Baustein „Gelenke und mehrere Teile“.
   - **2c-1:** Stufe 4 geführt: zwei Teile mit Gelenk, ganzes System gegen getrennte Teile, gegengleiche Zwischenkräfte.
     **Gebaut (17.11.2026):** Baustein „Gelenke und mehrere Teile“ (`gelenke`, Code 63, eigene Gruppe „Mehrere Teile“, nur ab
     Stufe 4). Sechs Gestalten: Gelenkträger mit Einspannung, Gelenkträger auf drei Lagern, Teil im Festlager, das im Gelenk
     am anderen hängt, Dreigelenkrahmen (Winkel, schräger Stab oder Festlager auf einem Absatz), Dreigelenkbogen aus zwei
     schrägen Stäben, eingespannter Mast mit angehängtem Balken oder schrägem Stab; besondere Lager aus den anderen Bausteinen
     (Einspannung, Pendelstütze, schräges Loslager, Seil, Feder, glatte Auflage oder Fläche), gespiegelt, je Teil mindestens
     eine Last, keine Last am Gelenk. Immer statisch bestimmt (sechs Gleichungen, eigene Rechnung, nicht beinahe beweglich),
     Seil zieht, glatte Fläche drückt. Drei Schritte: „Ganzes Tragwerk“ (Freikörperbild des Ganzen mit geschlossenem Gelenk
     unter vier, immer mit dem Fehler „Gelenkkräfte eingezeichnet“), „Im Gelenk trennen“ (Bild mit den Gelenkkräften am einen
     Teil, gesucht die am anderen: gegengleich, kein Moment; Antworten als Ausschnitte), „Getrennte Teile“ (beide Teile
     nebeneinander mit Lücke, je Teil seine Lager und Lasten, im Gelenk $F_{Gx}$, $F_{Gy}$ gegengleich). An welchem Teil die
     Gelenkkräfte in positive Achsrichtung zeigen, wählt der Zufall; die andere Wahl ist nie eine falsche Antwort. Am Ergebnis
     das Bild der getrennten Teile mit „Lager lösen“. Vier neue Fehler, Lernkarte „Gelenke: im Gelenk trennen“. Bilder: Gelenk
     als Kreis, Antworten mit zwei Teilen größer (bis 200 px hoch), Namen waagrechter Gelenkkräfte neben dem Pfeil. Frei noch
     nicht (Knopf „Frei“ geht geführt weiter). Nebenbei: Schräge Kräfte halten jetzt auch in den Stufen 1 und 2 1,5 m Abstand
     zu anderen Lasten (vorher kreuzten sich die Pfeile manchmal).
   - **2c-2** ist geteilt (Entscheidung 26.11.2026): Stufe 5 geführt.
   - **2c-2a:** drei Teile mit zwei Gelenken, Streckenlast über dem Gelenk geteilt. **Gebaut (26.11.2026):** Gelenke $G$ (links)
     und $H$ (rechts), Gelenkkräfte $F_{Gx}$, $F_{Gy}$, $F_{Hx}$, $F_{Hy}$. Drei Gestalten (`freeBodyThree.ts`): Gelenkträger mit
     zwei Gelenken in fünf Mustern (Fest- und Loslager | eingehängt | Loslager und besonderes Lager; Einspannung | Loslager |
     besonderes; Festlager | zwei Loslager | besonderes; Fest- und Loslager | Loslager | besonderes; Einspannung | eingehängt |
     Loslager und besonderes), eingespannter Mast mit zwei angehängten Balken, Dreigelenkrahmen mit angehängtem Balken; immer
     fünf Lagergrößen und vier Gelenkkräfte für neun Gleichungen, gespiegelt, je Teil eine Last. In knapp der Hälfte der Aufgaben
     reicht eine Streckenlast über ein Gelenk (links und rechts verschieden lang, damit ihre Ersatzkraft nicht im Gelenk sitzt).
     Vier Schritte: „Ganzes Tragwerk“ (beide Gelenke zu, immer mit dem Fehler „Gelenkkräfte eingezeichnet“), dann „Linker Teil“,
     „Mittlerer Teil“, „Rechter Teil“: je ein Freikörperbild des Teils allein unter vier, über der Frage das Gelenkstück des Teils
     davor mit seinen Kräften; sicher dabei sind die gleich gerichteten Gelenkkräfte und, beim Nachbarn einer Streckenlast über
     dem Gelenk, deren Ersatzkraft $F_q$ an einem Teil (fehlt dann am anderen). Am Ergebnis die drei getrennten Teile mit „Lager
     lösen“: Das Bild wird um die Lücken breiter, der Maßstab bleibt der des Tragwerks (`PlanarFigure.width`). Ein neuer Fehler
     `tm-frei-strecke-gelenk`, Lernkarte „Mehrere Gelenke: Teil für Teil“. Frei noch nicht (Knopf „Frei“ geht geführt weiter).
   - **2c-2b:** Walzen aufeinander, Leiter mit Seil (Stehleiter): Berührung und Seil zwischen zwei Teilen, Walzen im Bild.
     **Gebaut (27.11.2026):** `freeBodyPair.ts`, in Stufe 5 etwa jede dritte Aufgabe (eigener Zufall je Nummer, die übrigen
     bleiben Ketten aus drei Teilen). Walzen: die untere auf dem Boden ($A$) und an einer Wand oder einer schrägen Fläche
     ($B$), die obere darauf ($C$) und an einer Wand, einer schrägen Fläche oder einem Seil am Mittelpunkt ($D$); Gewichte $G_1$,
     $G_2$; im Bild Kreise, Boden, Wände und schräge Flächen als lange glatte Flächen mit Schraffur, Namen der Berührpunkte
     innen. Stehleiter: Füße $A$, $B$ auf glattem Boden, Gelenk $G$ oben, Seil von $C$ nach $D$, eine oder zwei senkrechte
     Lasten. Drei Schritte: das Ganze (Berührung, Seil und Gelenk innen, immer mit dem Fehler „innere Kräfte eingezeichnet“),
     dann die untere Walze bzw. der linke Schenkel, dann der andere Teil mit dem Freikörperbild des ersten über der Frage
     (sicher dabei „gleich gerichtet“, bei Walzen auch der neue Fehler). Am Ergebnis die getrennten Teile mit „Lager lösen“.
     Ein neuer Fehler `tm-frei-walze`, die Texte von `tm-frei-innen`, `tm-frei-gleich`, `tm-frei-ein-teil`,
     `tm-frei-seil-druck` und `tm-frei-eigene` gelten jetzt auch für Seil und Berührung zwischen zwei Teilen. Lernkarten
     „Walzen: Kräfte durch den Mittelpunkt“ und „Stehleiter: Seil zwischen zwei Teilen“. Frei noch nicht.
   - **2c-3:** freier Modus „Pfeile setzen“ an zwei und drei Teilen (Stufen 4 und 5, auch Walzen und Stehleiter): je Teil die
     Gelenkkräfte, die Berührkraft und die Seilkraft setzen, Prüfen erkennt gleich gerichtete Kräfte, ein Moment im Gelenk,
     Kräfte nur an einem Teil und die Berührkraft zweier Walzen nicht durch die Mittelpunkte. **Gebaut (27.11.2026):** `arrowParts.ts`.
     Die Teile stehen schon getrennt im Bild (wie im Ergebnis des geführten Modus), die Lasten an ihrem Teil, die Streckenlast über
     einem Gelenk schon geteilt. Unter dem Bild je Teil eine Überschrift, darunter seine Lager (Kacheln wie in den Stufen 1 bis 3) und
     je Verbindung eine Gruppe für dieses Schnittufer (neue Kacheln): Gelenk waagrecht, senkrecht, Moment; Berührung zweier Walzen
     dazu ⊥ und ∥ Berührfläche; Seil zwischen den Schenkeln ∥ und ⊥ Seil. Prüfen erkennt im Gelenk ein Moment, eine fehlende Kraft und
     gleich gerichtete Kräfte (beide Ufer markiert), an der Berührung eine Kraft nicht durch die Mittelpunkte und eine, die zieht, am
     Seil eine, die drückt, beides „gleich gerichtet“, wenn das Gegenüber stimmt; fehlt sonst nichts als das Gegenstück einer
     Verbindung, „nur an einem Teil“, sonst „Bisher richtig“. Lösungsweg: die Schritte des geführten Modus. Breite Bilder (drei Teile)
     sind am Handy seitlich wischbar, die Namen in den Lücken stießen sonst aneinander. Keine neuen Fehler und Karten.
   - **2d** ist dreigeteilt (Entscheidung 28.11.2026): „Vom echten Ding zum Modell“; danach beginnen die Lagerkraft-Aufgaben
     ab Stufe 3 mit dem Freischneiden.
   - **2d-1:** Baustein „Vom echten Ding zum Modell“ (`modell`, eigene Gruppe „Modellieren“) in den Stufen 1 bis 3, geführt. Neues
     Bild „echtes Ding“, schlicht selbst gezeichnet aus derselben Beschreibung wie das Modell: Leiter, Brücke und Zugbrücke,
     Turmkran und Wandkran, Schranke als Hebel, Tür, Regal und Wandbrett. Stufe 1: eine Stelle des Dings („Welches Modell passt
     in $A$?“, vier Lager als Ausschnitte), dann die Kräfte dieses Lagers. Stufe 2: zwei Stellen und die Lasten, „Welches Modell
     passt?“ unter vier Modellen, dann das richtige Freikörperbild. Stufe 3: Dinge mit Kette, Seil oder Strebe bzw. drei
     Anschlüssen, sonst wie Stufe 2. Falsche Modelle aus neuen Fehlern `tm-frei-modell-…` (rau als glatt, glatt oder lose als
     festgehalten, Bolzen als einwertig, drehbar als eingespannt, einbetoniert ohne Moment, falsche Richtung, Kette als Festlager,
     Strebe als Seil, zu viele Lager, Last an falscher Stelle, Last vergessen), nie gleichwertig. Lernkarte „Vom echten Ding
     zum Modell“. Frei noch nicht (Knopf „Frei“ geht geführt weiter). **Gebaut (28.11.2026):** `thingTasks.ts`, elf Dinge: Stufen
     1 und 2 Leiter (rauer Boden, glatte Wand, Person), Brücke (Lagerbock und Rollen, ein oder zwei Autos, Eigengewicht als
     Streckenlast), Tür (unteres Scharnier trägt, im oberen gleitet sie: Loslager mit waagrechter Kraft; Kind an der Klinke),
     Balkon (einbetoniert, Person, Blumenkasten), Schranke (Drehbolzen auf dem Pfosten, Gabel, Gegengewicht), Turmkran (Fundament,
     Last am Haken, Gegengewicht); Stufe 3 Leiter auf glattem Boden mit Seil (drei einwertige Anschlüsse), Zugbrücke mit Kette,
     Klappregal mit Kette, Konsole mit Strebe, Wandkran mit Strebe oder Zugseil. Stufe 1 fragt eine der zehn Stellen, dann
     „Welche Kräfte überträgt …?“; Stufen 2 und 3 „Welches Modell passt?“ (Modelle als größere Bilder untereinander), dann das
     Freikörperbild. Das Bild des Dings steht über der Aufgabe (`ui/draw/ThingFigure.tsx`), am Ergebnis das Freikörperbild mit
     „Lager lösen“. Festlager an einer Wand (Scharnier, Bolzen an der Wand) liegen im Bild seitlich. Elf neue Fehler, Lernkarte
     „Vom echten Ding zum Modell“.
   - **2d-2:** Dinge aus mehreren Teilen in den Stufen 4 und 5 (Klappbrücke mit Gelenk, Zange, Stehleiter, Rohre in einer
     Kiste) und frei: Lager selbst wählen, dann Pfeile setzen. Geteilt (Entscheidung 29.11.2026) in 2d-2a (Dinge aus mehreren
     Teilen, geführt, neue Bilder) und 2d-2b (frei in allen Stufen).
   - **2d-2a:** **Gebaut (29.11.2026):** `thingParts.ts`, Stufe 4 (Modell eine Szene aus `freeBodyParts.ts`): Brücke über zwei
     Felder (Lagerbock mit Bolzen am Ufer, Rollen auf dem Pfeiler und am anderen Ufer, Gelenk im Feld, zwei Autos, wahlweise eine
     Person), Klappbrücke (festes Stück in der Ufermauer einbetoniert, Klappe im Gelenk, am anderen Ufer lose auf Rollen; Auto oder
     Personen), Rahmen einer Halle mit Satteldach (zwei Stützen auf Lagerböcken, Gelenk im First; Wind gegen eine Stütze, Lasten am
     Haken), Satteldach aus zwei Sparren (mit Kerbe und Bolzen auf der Mauer, Gelenk im First; Dachdecker, Last am Haken im
     Dachboden); Stufe 5 (Szene aus `freeBodyPair.ts`): Stehleiter (glatter Boden, Gelenk oben, Seil, Person und Eimer) und zwei
     Rohre in einer Kiste (glatte Walzen). Schritte: „Welches Modell passt?“ (falsch: ein Lager verwechselt, bei der Stehleiter auch
     beide Füße festgehalten, das Gelenk als feste Ecke, das Seil vergessen, eine Last verschoben oder vergessen; nie gleichwertig,
     ein Test rechnet jedes Modell mit eigenem Gleichgewicht aller Teile nach), dann freischneiden wie in den Stufen 4 und 5 (Ganzes,
     getrennte Teile bzw. Teil für Teil), am Ergebnis „Lager lösen“. Neue Bildteile Rohr und Wind (`ThingFigure.tsx`), zwei neue
     Fehler, Lernkarte „Echte Dinge aus mehreren Teilen“. Die Zange kommt hier nicht (siehe docs/ENTSCHEIDUNGEN.md, 29.11.2026).
   - **2d-2b:** frei in allen Stufen des Bausteins: erst die Lager selbst wählen (an jeder Stelle des Dings), dann Pfeile setzen.
     **Gebaut (29.11.2026):** `thingFree.ts`. Unter dem Bild des Dings je Stelle eine Reihe Kacheln, überall dieselben sechs mit kleinem
     Bild (Festlager, Loslager, glatte Fläche, Einspannung, Seil oder Kette, Pendelstütze), ab Stufe 4 dazu je Verbindung zwischen den
     Teilen vier (Gelenk, feste Ecke, Seil, glatte Berührung); Stufe 1 nur die gefragte Stelle. Richtig ist eine Kachel, wenn sie dasselbe
     überträgt wie das Lager des Modells (Loslager und glatte Fläche beide, die glatte Fläche aber nur, wo die Kraft drückt: am oberen
     Scharnier der Tür nur das Loslager); die Richtung kommt erst beim Pfeile setzen. Prüfen nennt je
     falscher Stelle einen Fehler: zuerst die Verwechslung, die der geführte Modus an dieser Stelle kennt (gleiche Kachel, sonst gleich
     viele Kräfte, etwa „Reibung“ am rauen Boden), sonst nach dem Vergleich der beiden Anschlüsse. Ist alles richtig: „Modell richtig.“ mit
     Erklärung je Stelle, dann „Weiter: Pfeile setzen“ am Modell wie in Schritt 2b-2 bzw. 2c-3 (erst das löst die Aufgabe). Lösungsweg: das
     Modell, dann die Kräfte. Die Lasten sind frei gegeben (ihre Fehler bleiben im geführten Modus). Ein neuer Fehler
     `tm-frei-modell-einwertig` (Loslager, glatte Fläche, Seil und Pendelstütze verwechselt), auf der Karte „Vom echten Ding zum Modell“.
   - **2d-3:** Die Lagerkraft-Aufgaben beginnen ab Stufe 3 mit dem Freischneiden (erst das Freikörperbild wählen, dann
     rechnen). **Gebaut (30.11.2026):** `lagerFrei.ts`. In den Stufen 3, 4 und 5 ist der erste Schritt „Freischneiden“: „Erst
     freischneiden, dann rechnen: Welches Freikörperbild des Balkens (Winkels, Rahmens) ist richtig?“ unter vier Bildern (am Handy
     untereinander), danach geht es wie bisher weiter (Schätzen, Streckenlast ersetzen bzw. Lastfälle, Gleichungen). Falsche Bilder aus
     denselben Fehlern wie beim Freischneiden (ein Lager falsch ersetzt, eine Last vergessen, Lager stehen gelassen, Seil über die Rolle
     senkrecht oder auf Druck), zuerst einer am besonderen Lager; in Stufe 5 mit Steigungsdreiecken. Eigener Zufall: Die übrigen
     Schritte jeder Nummer bleiben gleich. Frei weiter nur die Ergebnisse eintippen, der Lösungsweg zeigt das Freischneiden zuerst.
     Keine neuen Fehler und Karten.
3. **Mehrteilige Tragwerke und Bestimmtheit:** Bausteine „Mehrteilig mit Gelenk“ (Gelenkträger, Dreigelenkbogen,
   Gelenkrahmen) und „Statische Bestimmtheit“ (abzählen, kinematische Sonderfälle mit einem Bild, das zeigt, wie das
   Tragwerk wackelt); zweiteilige Freikörperbilder; kurze Fragen für jeden Tag in der Wiederholung. Dazu in Stufe 5 (seit
   Schritt 1b-2c mit Buchstaben) die mehrteiligen Aufgaben (Dreigelenkbogen, Gelenkrahmen mit schrägem Loslager, Stehleiter
   mit Seil als Term) und der Ausnahmewinkel (Determinante null). Dreigeteilt (Entscheidung 01.12.2026); die kurzen Fragen
   für jeden Tag kommen mit der Wiederholung in Schritt 4.
   - **3a:** Baustein „Statische Bestimmtheit“ (`bestimmt`, Gruppe „Tragwerke“) in allen fünf Stufen, geführt, mit dem Bild
     „So wackelt es“. **Gebaut (01.12.2026):** `mech/kinematics.ts` (Abzählen $f = 3n - a - z$, Gleichgewichtsmatrix mit exakten
     Brüchen, Rang, Bewegung als Lösung von $A^{\mathsf T} q = 0$, Art der Bewegung) und `mech/bestimmtTasks.ts`. Das Bild zeigt
     nur Lager und Verbindungen, keine Lasten. Stufe 1: ein Balken, Winkel oder Rahmen, $a$ abzählen, dann $f = 3 - a$ deuten
     (bestimmt, 1- oder 2-fach statisch unbestimmt, verschieblich). Stufe 2: ein Teil mit $f = 0$, etwa die Hälfte Ausnahmefälle
     (alle Lagerkräfte parallel; alle Wirkungslinien durch einen Punkt: Loslager an der Wand auf Höhe des Festlagers, Seil oder
     Stütze zeigt genau auf das Festlager, zwei schräge Stützen und ein Loslager genau unter ihrem Schnittpunkt, zum Vergleich auch
     knapp daneben). Stufe 3: Gelenkträger, Dreigelenkrahmen und -bogen, $n$, $z$ und $a$ einzeln, dann $f = 3n - a - z$. Stufe 4:
     $n$, $a$, $z$ zusammen, dann das Urteil, auch „Lager und Gelenk auf einer Geraden“ (zwei Festlager und ein Gelenk dazwischen),
     „ein Teil nicht gehalten“ (alle Lager an einem Teil), Zugband als Pendelstab, drei Teile. Stufe 5: halb „Gelenkträger
     entwerfen“ (nur im Lehrbuch: Lagerreaktionen, wie viele Gelenke, wohin unter vier Bildern; die falschen wackeln bei $f = 0$),
     halb quer (drei Teile, beweglich trotz $f < 0$). Das Urteil rechnet immer der Rang, nie die Vorlage. Beim Ergebnis: „So wackelt
     es“ (das Tragwerk bewegt sich übertrieben groß hin und her, Stützen und Seile kippen mit, am Ende gestrichelt; bei „Bewegung
     reduzieren“ gleich gestrichelt), bei den Ausnahmefällen gestrichelte Wirkungslinien bzw. die Gerade. Frei geht es geführt
     (abzählen ist Auswahl). 20 neue Fehler, Lernkarten „Statische Bestimmtheit: abzählen“, „Beweglich trotz genug Lagern“,
     „Gelenkträger entwerfen (nur im Lehrbuch)“.
   - **3b:** Baustein „Mehrteilig mit Gelenk“ in Stufe 4 mit Zahlen: Gelenkträger, Dreigelenkrahmen und -bogen, Gelenkrahmen;
     erst Bestimmtheit prüfen, im Gelenk trennen (zweiteiliges Freikörperbild), am Ganzen $\sum M$ um ein Lager, am Teil $\sum M$ um
     das Gelenk, Gelenkkräfte, Probe am Ganzen mit erstarrtem Gelenk; frei mit Zahl und Einheit; „Extra hoch“.
     **Gebaut (02.12.2026):** `mech/gelenkTasks.ts`, Baustein `mehrteilig` (Code 66, Gruppe „Tragwerke“, nur Stufe 4, immer allein).
     Gestalten und Lage der Lasten wie beim Freischneiden in Stufe 4 (Gelenkträger auf drei Lagern, mit Einspannung, eingehängter Teil,
     Dreigelenkrahmen, auch mit einem Festlager auf einem Absatz, Dreigelenkbogen, eingespannter Stiel mit Riegel oder schrägem Stab; als
     besondere Lager Loslager auch schräg, Pendelstütze, Seil), Beträge wie in Stufe 4. Schritte: „Erst prüfen“ ($n$, $a$, $z$ und $f$
     zusammen), „Im Gelenk trennen“ (vier Bilder der getrennten Teile), Streckenlast ersetzen, „Womit anfangen?“ (die Gleichung, die die
     gesuchte Kraft in einem Schritt liefert), dann je Gleichung „Gleichung aufstellen“ und „Ausrechnen“, die Kräftesummen am Ganzen,
     „Gelenkkräfte“ am Teil, an dem sie gegengleich wirken, „Probe“ am Teil, an dem noch keine Momentengleichung gerechnet ist (anders
     als geplant nicht am Ganzen: Dort sind schon drei Gleichungen gerechnet, die Probe fände keinen Fehler am Teil). Die Reihenfolge sucht die Engine (immer die nächste
     Gleichung mit einer Unbekannten: am Teil um das Gelenk, am Ganzen um ein Lager, Kräftesummen, Gelenkkräfte); liegen zwei Festlager auf
     verschiedener Höhe, wählt man zwei Gleichungen und löst das Gleichungssystem. Bekannte Werte stehen gerundet in den nächsten
     Gleichungen. Frei alle sechs Größen, Folgefehler aus allen schon gerechneten (`MechFollow` „sum“). Drei neue Fehler, Lernkarte
     „Mehrteilige Tragwerke berechnen“. Streckenlast über dem Gelenk erst in Stufe 5 (Schritt 3c).
   - **3c:** Stufe 5 mit Buchstaben: Dreigelenkbogen, Gelenkrahmen aus drei Teilen mit schrägem Loslager, Stehleiter mit Seil als
     Term, Ausnahmewinkel (bei welchem Winkel ist die Determinante null?); „Extra hoch“. Aufgeteilt (04.12.2026) in:
     - **3c-1:** zwei Teile mit Gelenk in Stufe 5 mit Buchstaben, alle Gestalten aus 3b (auch Dreigelenkbogen), dazu Streckenlast
       über dem Gelenk. **Gebaut (04.12.2026):** `mech/gelenkLetters.ts`, Baustein `mehrteilig` jetzt in Stufen 4 und 5. Szene im
       Raster wie in Stufe 5 sonst (Längen in $a$, Lasten $F$, $q_0$, $M_0$ mit Vielfachen, schräg nur mit Steigungsdreieck 3 : 4),
       für Schritte und Bilder in die Zahlen-Szene aus 3b übersetzt ($F = q_0 = M_0 = 1$, $a = 1$) und mit Brüchen genau gelöst;
       Schritte wie in 3b. Neu: Schritt „Streckenlast über dem Gelenk“ statt „Streckenlast ersetzen“ (je Teil das Stück links und
       rechts vom Gelenk mit eigener Ersatzkraft in seiner Mitte; falsch sind die ganze Ersatzkraft an einem Teil oder zwei Hälften
       davon, Fehler `tm-frei-strecke-gelenk`, die Stücke im Gelenk angreifend und $q_0$ ohne Länge).
       Schon berechnete Größen stehen in späteren Momentengleichungen **beim Namen** (z. B. $3a\,F_{Ay}$), eingesetzt wird erst beim
       Auflösen („Setze $F_{Ay} = \tfrac{3}{2}F$ ein.“): Mit dem Term in Klammern wurden die Gleichungen am Handy zu lang. Eine Kraft
       darf $0$ sein, wenn man das sieht (die einzige waagrechte Kraft an einem Teil oder am Ganzen, ohne waagrechte Last dort), sonst
       nur waagrechte Größen ohne jede waagrechte Last. Frei alle sechs Größen als Terme, Folgefehler auch mit Längen-Hochzahl.
     - **3c-2:** drei Teile mit schrägem Loslager (Gelenkrahmen) und Stehleiter mit Seil als Term. Dabei in Stufe 5 der zwei Teile
       schräge Einzelkräfte häufiger machen (in 3c-1 nur etwa 1 von 200 Aufgaben, die Prüfung vom 04.12.2026 hat es bemerkt).
       Aufgeteilt (05.12.2026) in:
       - **3c-2a:** Stehleiter mit Seil und häufigere schräge Kräfte. **Gebaut (05.12.2026):** `mech/leiterLetters.ts`, etwa jede
         vierte Nummer der Stufe 5 im Baustein `mehrteilig` ist eine Stehleiter (eigener Zufall je Nummer, die übrigen Nummern
         bleiben dieselben Aufgaben). Leiter im Raster: Füße $A$ und $B$ auf glattem Boden (nur senkrechte Kräfte), Gelenk $G$ oben,
         waagrechtes Seil von $C$ nach $D$, eine oder zwei senkrechte Lasten $F$, $2F$, $3F$ an ganzen Vielfachen von $a$. Fünf
         Unbekannte ($F_A$, $F_B$, $S$, $F_{Gx}$, $F_{Gy}$) für sechs Gleichungen: $\sum F_x = 0$ an der ganzen Leiter ist von selbst
         erfüllt (steht unter „Bisher“). Schritte: ganze Leiter freischneiden (Bilder wie im Freischneiden 2c-2b), Womit anfangen
         (Momente um einen Fuß an der ganzen Leiter), Momente und Wert, $\sum F_y = 0$ für den anderen Fuß, Schenkel freischneiden,
         Momente um $G$ am Schenkel für $S$, Gelenkkräfte, Probe am anderen Schenkel. Texte sagen „Schenkel“ und „Leiter“ statt
         „Teil“ und „Tragwerk“. Frei alle fünf Größen als Terme mit Folgefehlern. Schräge Einzelkräfte bei zwei Teilen jetzt auf
         allen waagrechten Stäben ab $2a$ (etwa jede sechste Aufgabe statt 2 von 300).
       - **3c-2b:** drei Teile mit schrägem Loslager (Gelenkrahmen) mit Buchstaben. **Gebaut (07.12.2026):** `mech/dreiLetters.ts`,
         etwa 30 % der Nummern ohne Stehleiter (zusammen gut jede fünfte Nummer des Bausteins in Stufe 5) haben drei Teile (eigener
         Zufall je Nummer, die übrigen bleiben dieselben Aufgaben). Kette aus drei Teilen mit den Gelenken $G$ und $H$: Der
         eingehängte äußere Teil hängt im Gelenk $H$ am mittleren Teil und liegt sonst nur auf einem schrägen Loslager
         (Steigungsdreieck 3 : 4 oder 4 : 3, Hebelarm um $H$ mindestens $a$); die beiden anderen Teile sind im Gelenk $G$ verbunden.
         Gestalten: Gelenkträger mit zwei Gelenken (links Fest- und Loslager, Einspannung oder nur ein Festlager und der mittlere
         Teil auf zwei Loslagern), eingespannter Mast mit Riegel, Dreigelenkrahmen (auch auf einem Absatz); der eingehängte Teil
         waagrecht oder schräg bis zum Boden, links oder rechts. Zwei oder drei Lasten wie bei zwei Teilen, mindestens eine am
         eingehängten Teil. Schritte: abzählen ($n = 3$, $a = 5$, $z = 4$), eingehängten Teil freischneiden, Streckenlast
         ersetzen, Womit anfangen ($\sum M^{(H)} = 0$ am eingehängten Teil), Momente und Wert, Gelenkkräfte in $H$, „Wie geht es
         weiter?“ und der Rest wie bei zwei Teilen (am mittleren Teil die Kräfte aus $H$ beim Namen, am Ganzen die Kraft im
         schrägen Loslager), Gelenkkräfte in $G$, Probe. Frei alle neun Größen als Terme mit Folgefehlern. Lernkarte „Mehrere
         Gelenke“ mit Satz zur Reihenfolge und Beispiel `mehrteilig.5-76`.
     - **3c-3:** Ausnahmewinkel (bei welchem Winkel ist die Determinante null?). **Gebaut (01.01.2027):** `mech/ausnahmeScene.ts` und
       `mech/ausnahmeTasks.ts`, eigener Baustein `ausnahmewinkel` „Ausnahmewinkel“ (Code 67, Gruppe „Tragwerke“, nur Stufe 5, immer
       allein, nur im Lehrbuch). Eine Pendelstütze oder ein Loslager lässt sich unter jedem Winkel $\varphi$ zwischen $0^\circ$ und
       $90^\circ$ einbauen. Vier Arten: ein Teil mit Festlager (Wirkungslinie durch das Festlager), ein Teil mit drei Lagerkräften
       (alle durch einen Punkt oder alle parallel, dann $90^\circ$), eingehängter Teil (Wirkungslinie durch das Gelenk), zwei Teile mit
       Gelenk (Festlager, Gelenk und Schnittpunkt auf einer Geraden). Schritte: Womit anfangen (nur bei zwei Teilen), Gleichungen als
       Matrix $K$, $\det K$, $\varphi_0$, was der Winkel bedeutet, Stützkraft $F_B(\varphi)$ mit $\det K$ im Nenner, Kraft dicht
       daneben. Beim Ergebnis „So wackelt es“ und ein Bild zum Anfassen: Stütze mit dem Regler drehen, die Kurve der Stützkraft läuft
       beim Ausnahmewinkel aus dem Bild. Frei zwei Kästchen ($\varphi_0$ und die Kraft dicht daneben) mit typischen Fehlern. 18 neue
       Fehler, Lernkarte „Ausnahmewinkel (nur im Lehrbuch)“.
4. **Klausurmodus, Teil 1:** Klausur-Karte, Klausur-Überblick (neun Bausteine, fehlende „kommt noch“), Klausuraufgaben
   „Lagerreaktionen“ und „Mehrteiliges Tragwerk“, Wiederholung. Beim Bauen in zwei Teile geteilt:
   - **4a:** Klausur-Karte, Klausur-Überblick, Klausuraufgaben 3 und 4, Wiederholung ganzer Aufgaben. **Gebaut (01.01.2027):**
     `src/engine/mechExam/`. Aufgabe 3 (10 Punkte): Freikörperbild wählen, Gleichung für die erste Unbekannte, Momentengleichung,
     alle Lagerkräfte, Betrag und Winkel der Lagerkraft, Probe. Aufgabe 4 (12 Punkte): abzählen und
     urteilen, Freikörperbilder der Teile, Anfang und Momentengleichung (auch als Gleichungssystem), vier Lagerreaktionen,
     Gelenkkraft. Auswählen oder eintippen, Folgefehler werden nachgerechnet, nach der Abgabe „Lösung im Bild“. Aufgaben unter
     80 % kommen am nächsten Tag mit neuen Zahlen wieder. Später: Aufgabe 3 auch mit Buchstaben.
   - **4b:** kurze Fragen für jeden Tag in der Wiederholung des Fachs (Wertigkeit, bestimmt oder nicht, welche Gleichung zuerst),
     wie bei Mathe und Chemie. **Gebaut (02.01.2027):** `src/engine/mech/quickQuestions.ts`, 29 Fragen mit je 50 Tragwerken. Fünf
     am Tag (eine zur Wertigkeit, zwei „bestimmt oder nicht“, zwei „welche Gleichung“) über „Wiederholen“ auf der Klausur-Karte und
     im Klausur-Überblick. Falsche kommen mit anderem Tragwerk nach drei Aufgaben, dann nach 1, 3, 7 und 21 Tagen wieder und zählen
     zu den fünf. Danach „Für heute ist alles wiederholt“, mit dem Weg zu einer fälligen Klausuraufgabe.
5. **Fachwerke**
   - **5a:** Fachwerke erzeugen und zeichnen, Aufbau und Bestimmtheit, Nullstäbe antippen, Knotenpunktverfahren mit
     Stabkrafttabelle. **Gebaut (02.01.2027):** Tätigkeit „Fachwerke“ (`tm-fachwerk`) mit drei Bausteinen in allen fünf Stufen, jeder
     allein übbar. „Aufbau und Bestimmtheit“: abzählen, urteilen, ab Stufe 2 umbauen (Stab weg, dazu, versetzen, Knoten anschließen), ab
     Stufe 4 Ausnahmefälle mit $f = 0$ (Feld ohne Diagonale, Knoten an zwei Stäben auf einer Geraden, lauter parallele Lagerkräfte), beim
     Ergebnis „So wackelt es“. „Nullstäbe“: Stäbe im Bild antippen und einmal prüfen, zu jedem falschen und vergessenen Stab der Grund; ab
     Stufe 3 in zwei Runden, Stufe 5 zwei Lastfälle. „Knotenpunktverfahren“: Knotenbild wählen, Kräftesumme, Stabkraft mit Zug oder Druck,
     nächsten Knoten im Bild antippen; ab Stufe 3 auch mit Abzählen und Nullstäben davor, Stufe 5 mit einer Last zwischen zwei Knoten oder
     der größten erlaubten Last. Beim Ergebnis Zug und Druck farbig, Stabkrafttabelle und „Knoten für Knoten“. Frei: Lager- und Stabkräfte
     eintippen (auch als Vielfache von $F$ oder mit Wurzel). 28 Fehler, fünf Lernkarten. Für 5b vorgemerkt: tägliche Kurzfragen „Nullstäbe
     antippen“.
   - **5b:** Ritterschnitt in Schritten (Stäbe antippen, Teil wählen, Ritterpunkt antippen, Gleichung, Zug oder Druck) mit
     Animation, Spielwiese „Last verschieben“, Klausuraufgabe „Fachwerk“.
6. **Schnittgrößen**
   - **6a:** Einfeldträger und Kragträger mit Einzelkräften, Einzelmomenten und Streckenlasten: Werte an Stützstellen,
     Verläufe wählen und zuordnen, größtes Moment; Diagramme $N$, $Q$, $M$ untereinander, Schnitt wandern lassen.
   - **6b:** Verläufe als Funktion, Dreieckslast mit Rand- und Übergangsbedingungen, Gelenkträger, Rahmen mit Strichlinie,
     Klausuraufgabe „Schnittgrößen“.
7. **Schwerpunkte:** Tabelle der Grundflächen, Flächen mit Ausschnitten, Kreisteile, Linien, Körper mit Dichten,
   Integration geführt, Bild „Teil für Teil“ und „Loch verschieben“, Klausuraufgabe „Schwerpunkt“.
8. **Reibung:** Haften oder Rutschen, Kraftgrenzen und Haftungswinkel, Fahrzeuge, Bremsen und Selbsthemmung, Seilreibung;
   Bilder (Klotz rutscht, Haftungskeil, Rolle gegen festen Zylinder), Klausuraufgabe „Reibung“.
9. **Kräfte und Momente:** zerlegen, Kräfte mit gemeinsamem Punkt (auch Krafteck), Knoten, Moment und Kräftepaar,
   Resultierende und Wirkungslinie, Mobile; Klausuraufgaben „Zentrales Kräftesystem“ und „Kräftesystem reduzieren“.
10. **Räumliche Statik:** Kräfte, Momente, Knoten und Lager im Raum, Welle; Schrägansicht; räumlicher Träger bei den
    Schnittgrößen; Klausuraufgabe „Räumliche Statik“.
11. **Quer durch alles:** „Fehler finden“ in allen Tätigkeiten, „Mechanik mischen“ (erst der gemeinsame Teil als eigener
    Pull Request), Spielwiese ausgebaut; vorläufige Übungsklausur (90 Minuten, alle neun Bausteine). Eine kleinere
    Übungsklausur mit den Bausteinen 3 bis 5 kann schon nach Schritt 5 kommen.
12. **Abschluss:** Prüfung aus drei Blickwinkeln (Mechanik an vielen erzeugten Aufgaben mit eigener Rechnung, Regeln und
    Texte, Oberfläche), Doku, ROADMAP.

Große Schritte werden bei Bedarf weiter geteilt, damit jeder Teil schnell zum Ausprobieren kommt.

## Bekannte Risiken

- **Bilder sind die meiste Arbeit** (viele Symbole, Freikörperbilder, Diagramme). Darum eine Zeichen-Grundlage in
  Schritt 1a, die alle Tätigkeiten nutzen, und Tests, die Bild und Aufgabe vergleichen.
- **Pfeile setzen am Handy** ist fummelig. Darum wie im Entwurf: Pfeile aus einer Leiste unter dem Bild wählen, das Bild
  zeigt sie sofort (seit Schritt 2b-2, Kacheln mindestens 56 px hoch); Ziehen mit dem Finger nur als Zusatz, bisher nicht
  nötig.
- **Pfeile antippen** (seit Schritt 2b-1): Namen stehen manchmal auf einem anderen Pfeil; darum liegen die Flächen der Pfeile
  über denen der Namen, und dieselben Antworten gibt es als Knöpfe. Schräge Kräfte halten seit Schritt 2c-1 in allen Stufen
  1,5 m Abstand zu anderen Lasten (vorher kreuzten sie sich in den Stufen 1 und 2 manchmal).
- **Drei Teile nebeneinander** (seit Schritt 2c-3 auch frei) sind am Handy nur seitlich wischbar ganz zu sehen; sonst wären die
  Namen in den Lücken zu gedrängt. Kommt ein Hinweis, dass Wischen stört, Teile untereinander stellen.
- **Zwei Teile in einem Bild** (seit Schritt 2c-1) sind klein, weil eine Lücke dazwischen liegt. Darum Lasten weiter weg von
  Gelenk und Lagern als in den Stufen 1 bis 3 und Antworten mit zwei Teilen größer; an einer Einspannung unten am Mast drängen
  sich die Namen trotzdem etwas.
- **Räumliche Bilder** sind schwer zu lesen. Darum feste Schrägansicht, achsparallele Teile, Achsenkreuz immer dabei;
  drehbar wie die Vektorbilder aus M7 erst, wenn Zeit bleibt.
- **Ohne Altklausur ist das Klausurniveau geschätzt** (nach den Blättern). Kommt eine Altklausur, wird der
  Klausur-Überblick daran nachgezählt.
- **Gemeinsame Teile** (Mischen, neue Arten von Schritten, Klausur für ein drittes Fach) können mit anderen Spuren
  zusammenstoßen. Darum kleine, ergänzende Änderungen und `main` vor jedem Pull Request hineinmergen.

## Offene Fragen an den Nutzer

Keine (alle beantwortet am 15.11.2026).

## Antworten des Nutzers (15.11.2026)

1. **Freigabe:** „Freigabe“, Plan und Entwurf passen.
2. **Reihenfolge:** „Alle wichtig“, die vorgeschlagene Reihenfolge bleibt.
3. **Übungsklausur vor einer Altklausur:** ja.
4. **Taschenrechner und eigene Formelsammlung:** beides erlaubt.
