# Plan für Meilenstein 10: Physik 1

Status: **freigegeben** (Nutzer, 15.11.2026: Aussehen passt, Annahmen zur Klausur passen, Eingangstest in etwa drei
Wochen, Kräfte gleich nach den Bewegungen; Antworten ganz unten). Schritte 1 und 2 fertig (Einheiten und Messwerte, Bewegungen),
**Schritte 3a-1 bis 3a-3 fertig** (20.11.2026 Freikörperbild und Newtons Axiome, Kraft und Beschleunigung; 26.11.2026 Gewicht und
Gravitation), **3b-1 fertig** (27.11.2026, Kräfte addieren und zerlegen), **3b-2 fertig** (28.11.2026, Seile und Rollen), **3b-3 fertig**
(29.11.2026, Federn), **3c-1 fertig** (29.11.2026, schiefe Ebene mit Neigungsregler), **3c-2 fertig** (30.11.2026, Reibung mit Zugkraft-Regler), **3d-1 fertig** (01.12.2026, Aufzug und Trägheitskräfte), **3d-2 fertig** (02.12.2026,
Kreisbewegung); damit ist Schritt 3 fertig, als Nächstes 4 (Diagramme).

Entwurf zum Ansehen und Anfassen (privat, nur für den Nutzer):
https://claude.ai/artifact/F5oCAiMEaPZ7k92ohsLAwJ. Eine Zeichenfläche mit 13 Handy-Bildschirmen: Physik-Seite, Seite
einer Tätigkeit, geführte und freie Rechnung, Einheiten kürzen, Freikörperbild zum Antippen, vier Bilder zum Abspielen
und Verschieben (Bewegung, Sekante und Tangente, Wurf, schiefe Ebene), Klausuraufgabe, Auswertung und
Klausur-Überblick. Alle Zahlen sind nachgerechnete Beispiele; die App rechnet jede Aufgabe neu aus der Engine. Die Seite
ist nicht im Repo, weil sie nur ein Muster ist.

Grundlage: [PHYSIK.md](PHYSIK.md) (Themen, Aufgabenarten, Rechenschemata, typische Fehler und Schreibweise aus den
Unterlagen, in eigenen Worten). Aufbau wie Mathe (Tätigkeiten mit Bausteinen, Bilder von Anfang an), Aufgaben wie
Chemie (Wissensfragen und Rechnungen, drei Stufen, Wiederholung, Zahlen mit Toleranz), Klausurmodus wie M13
([PLAN-M13.md](PLAN-M13.md)).

## Warum

- Die Klausur „Physik 1 mit Chemie“ liegt zwischen dem 25.01. und dem 12.02.2027 ([SPUREN.md](SPUREN.md)). Physik:
  90 Minuten, Taschenrechner und ein eigenes, beidseitig beschriebenes A4-Blatt erlaubt; zugelassen wird nur, wer
  vorher den Eingangstest besteht.
- Von der Vorlesung liegen Einführung (Einheiten, Messen), Kinematik (Bewegungen, Würfe, Drehbewegungen) und Kräfte als
  Folien vor, dazu die Übungsblätter 1 bis 4 mit einer früheren Klausuraufgabe (ein Wurf). Laut Modulhandbuch folgen
  bis Januar Arbeit, Energie, Leistung, Stöße, Drehung starrer Körper (Drehmoment, Trägheitsmoment, Drehimpuls) und
  Schwingungen ([STUDIENPLAN.md](STUDIENPLAN.md)).
- Physik braucht, was die App noch nicht kann: Größen mit Einheiten, Rechnen mit Taschenrechner (Kommazahlen, Runden),
  Situationen in Worten statt Terme, Diagramme lesen, Freikörperbilder. Der Platzhalter „Physik · Formeln mit
  Einheiten“ auf der Startseite wird zum Fach.

## Grundprinzip

1. **Fach „Physik 1“** auf der Startseite (Pink wie bisher). Die Seite des Fachs ist gebaut wie die von Mathe: oben
   die Klausur-Karte (ab Schritt 5), darunter die Tätigkeiten als Kacheln, geordnet nach den Teilen der Vorlesung
   (Grundlagen, Kinematik, Dynamik, Schwingungen); was noch fehlt, steht blass mit „kommt noch“ da. Darunter
   „Physik mischen“ und die Lernkarten.
2. **Tätigkeit → Bausteine → Stufe** wie in Mathe: Bausteine ankreuzen („Was soll drankommen?“, mit „nur“), Stufe
   wählen, geführt oder frei üben.
3. **Drei Stufen wie in Chemie** (Grundlagen, Vertiefung, Klausurniveau): Physik und Chemie sind ein Modul, und
   Physik-Aufgaben werden eher länger als verschachtelter. Eine höhere Stufe heißt mehr Schritte und schwierigere
   Situationen, nie neuer Stoff.
4. **Zwei Arten von Aufgaben** wie in Chemie: Wissensfragen (selbst geschrieben, in eigenen Worten) und Rechnungen (von
   der Engine erzeugt und nachgerechnet). Physik ist vor allem Rechnen: etwa drei von vier Aufgaben sind Rechnungen.
5. **Der Rechenweg der Vorlesung** ist das Gerüst jeder geführten Rechnung (Mindmap „Vorgehen beim Lösen“ und das
   Schema zum 2. Axiom in [PHYSIK.md](PHYSIK.md)).
6. **Klausurmodus wie in M13:** Klausur-Überblick je Baustein, Klausuraufgaben im Format der Klausur (Teilaufgaben mit
   Punkten, mit Taschenrechner, Rechenweg als Fragen, Folgefehler zählen nicht doppelt), Probeklausur mit Auswertung,
   Wiederholung.
7. **Bilder von Anfang an** (Regel in CLAUDE.md): Jede Tätigkeit bekommt Bilder, Bilder zum Abspielen und Bilder zum
   Anfassen; die Engine rechnet sie aus der Aufgabe.

**Nichts wird gestrichen:** Was die Vorlesung bringt, kommt in die Tätigkeiten, auch wenn es nicht in der Klausur
dran ist. Was Klausurstoff ist, zeigt der Klausurmodus.

## Die Tätigkeiten

Farben als Vorschlag wie im Entwurf.

| Teil | Tätigkeit | Farbe | Bausteine | Bilder |
| --- | --- | --- | --- | --- |
| Grundlagen | **Einheiten und Messwerte** | Cyan | Einheiten umrechnen (auch Flächen, Volumen, km/h, U/min, quadrierte Zeit, alte Einheiten wie Meile und Zoll); Vorsätze und Zehnerpotenzen; Einheiten prüfen (auf Basiseinheiten zurückführen, Einheit einer Formel); Temperatur; signifikante Stellen und Runden; Messreihen (Mittelwert, Standardabweichung, Ergebnis mit Unsicherheit); Messabweichungen (zufällig oder systematisch, Gauß-Kurve); Skalare und Vektoren (Verschiebungen nach Himmelsrichtungen) | Umrechnungskette, in der sich die Einheiten sichtbar kürzen; Zielscheiben (Streuung und Versatz); Gauß-Kurve mit $\pm 1\sigma$, $2\sigma$, $3\sigma$; Messreihe als Punkte mit Mittelwert; Verschiebungen als Pfeilkette |
| Kinematik | **Bewegungen** | Blau | gleichförmig (auch in Abschnitten, mittlere Geschwindigkeit); beschleunigen und bremsen; freier Fall und senkrechter Wurf (auch von einer Höhe); einholen und treffen; Bewegung in Abschnitten; Bewegungsfunktionen (Ort ableiten, Geschwindigkeit integrieren mit Startwert) | „Bewegung abspielen“: Der Körper fährt die Strecke ab, $x$-$t$- und $v$-$t$-Diagramm wachsen mit; beim Einholen zwei Körper und ihr Treffpunkt; Pfeile für $v$ und $a$ |
| Kinematik | **Diagramme** | Himmelblau | Steigung und Fläche ($x$-$t$, $v$-$t$, $a$-$t$); Sekante und Tangente (mittlere und momentane Geschwindigkeit); Diagramme umwandeln; Diagramm und Situation zuordnen; Messwerte auswerten | Punkt auf der Kurve verschieben, Sekante und Tangente wandern mit; Fläche unter $v(t)$ füllt sich; drei Diagramme mit gemeinsamer Zeitachse |
| Kinematik | **Würfe** | Orange | waagerechter Wurf; schiefer Wurf (gleiche Höhe); andere oder unbekannte Landehöhe; Ziel und Hindernis (kleinste und größte Geschwindigkeit); Wurf in vier Diagrammen; Verständnisfragen | „Wurf abspielen“ mit $v_x$ und $v_z$ am Ball; Regler für den Abwurfwinkel ($45^\circ$ am weitesten, $\varphi$ und $90^\circ - \varphi$ gleich weit); Zerlegung von $v_0$ |
| Kinematik | **Drehbewegungen** | Violett | Bogenmaß und Umdrehungen; Winkelgeschwindigkeit und Drehzahl; gleichmäßig beschleunigte Drehung; Bahngeschwindigkeit und Beschleunigung ($a_t$, $a_r$, gesamt); Ketten- und Zahnradtrieb; Vektorform $\vec v = \vec\omega \times \vec r$; Drehung und Fall gekoppelt | Kreis mit $\theta$, $\vec v$, $\vec a_t$, $\vec a_r$ zum Abspielen; Zahnräder drehen sich mit gleicher Bahngeschwindigkeit am Umfang; Rechte-Hand-Regel |
| Dynamik | **Kräfte** | Rosé | Freikörperbild und Newtons Axiome; Kraft und Beschleunigung; Gewicht und Gravitation; Kräfte addieren und zerlegen (auch Last an zwei Seilen); schiefe Ebene; Reibung; Seile und Rollen; Federn (auch parallel und in Reihe); Aufzug und Trägheitskräfte; Kreisbewegung (Zentripetalkraft, Drehscheibe) | Freikörperbild zum Antippen; schiefe Ebene mit Regler für die Neigung (ab dem Grenzwinkel rutscht der Klotz); Krafteck an der Last; Körper über eine Rolle zum Abspielen; Ersatzfeder; Reibungskraft gegen Zugkraft |
| Dynamik | **Impuls und Stöße** | Indigo | Impuls und Impulserhaltung (Rückstoß, zwei Körper); Kraftstoß ($F$-$t$-Diagramm, mittlere Kraft, Rückprall); Impulsänderung bei Richtungswechsel; Stöße (elastisch, vollplastisch, an der Wand, ballistisches Pendel; Folien seit 20.11.2026, Inhalt in [PHYSIK.md](PHYSIK.md)) | zwei Wagen stoßen, Balken für die Impulse vorher und nachher; Fläche unter $F(t)$ |
| Dynamik | **Arbeit und Energie** (kommt noch) | Smaragdgrün | Arbeit, Energieformen, Energieerhaltung, Leistung, Federenergie; Zuschnitt nach den Folien (seit 20.11.2026 da, Inhalt in [PHYSIK.md](PHYSIK.md)) | Energiebalken, die sich beim Abspielen umschichten |
| Dynamik | **Drehung starrer Körper** (kommt noch) | Fuchsia | Drehmoment, Trägheitsmoment (Steiner), $M = J\alpha$ (auf den Folien $I$), Drehimpuls, Rollen; laut Modulhandbuch Klausurstoff; Folien zu Drehmoment und Trägheitsmoment seit 20.11.2026, zu Drehimpuls und Rollen noch nicht | Rolle mit Seilkräften, Rad rollt ab |
| Schwingungen | **Schwingungen** (kommt noch) | Pink | frei, gedämpft, erzwungen mit Resonanz, gekoppelt; Vorschau aus dem Lehrbuch in [PHYSIK.md](PHYSIK.md) | Feder und Masse mit Energiebalken, abklingende Hüllkurve, Resonanzkurve |

Vektoren und Koordinaten rechnet weiter Mathe (M7); Physik wendet sie nur an (Entscheidung vom 12.11.2026). Spannung
und Dehnung bleiben bei der Werkstoffkunde (Spur D). Wellen kommen nur, wenn die Vorlesung sie bringt (sie stehen nicht
im Modulhandbuch).

## Drei Stufen

| Stufe | Was das heißt | Beispiel aus „Bewegungen“ |
| --- | --- | --- |
| **Grundlagen** | Ein Gedanke, eine Formel; Werte in passenden Einheiten. Wissensfragen zu Begriffen. | Ein Zug fährt aus dem Stand an und beschleunigt 25 s lang mit $0{,}60\,\mathrm{m/s^2}$. Wie schnell ist er dann? |
| **Vertiefung** | Zwei bis drei Schritte: Einheiten umrechnen, Formel wählen und erst umstellen, Vorzeichen und Achse, ablenkende Angaben (z. B. eine Masse beim Fall). Wissensfragen zum Begründen. | Ein Auto fährt mit $72\,\mathrm{km/h}$ und bremst gleichmäßig; nach $40\,\mathrm{m}$ steht es. Wie lange bremst es? |
| **Klausurniveau** | Wie die Übungsblätter und die frühere Klausuraufgabe: mehrere Körper oder Abschnitte, quadratische Gleichung mit der sinnvollen Lösung, erst allgemein, dann mit Zahlen, Grenzfälle prüfen; quer durch die ganze Tätigkeit („kaum noch schwerer“). | Ein Radfahrer fährt mit $18\,\mathrm{km/h}$ an einer Ampel vorbei; $4{,}0\,\mathrm{s}$ später fährt dort ein Moped aus dem Stand mit $1{,}5\,\mathrm{m/s^2}$ los. Wann und wo holt es ihn ein? (Die zweite Lösung der quadratischen Gleichung liegt vor dem Start des Mopeds.) |

Nach 8 von 10 richtig schlägt die App wie bisher die nächste Stufe vor.

## Aufgabenarten

### Wissensfragen

Wie in Chemie (N1): Einfachauswahl, „Wähle alle richtigen“, Zuordnen, Ordnen, Bild wählen (z. B. „Welches
$v$-$t$-Diagramm gehört zu diesem $x$-$t$-Diagramm?“). Jede falsche Antwort ist ein typischer Denkfehler aus
[PHYSIK.md](PHYSIK.md) mit eigenem „Warum ist das falsch?“, z. B. „im Gipfel ist $a = 0$“, „schwere Körper fallen
schneller“, „Gewicht und Normalkraft sind actio und reactio“, „eine gleichförmige Kreisbewegung ist unbeschleunigt“,
„größere Auflagefläche, mehr Reibung“. Wiederholung wie in Chemie, „Frage melden“ unter jeder Frage. Die Fragen
entstehen aus [PHYSIK.md](PHYSIK.md), das schon in eigenen Worten steht, nie aus Folientexten.

### Rechnungen, geführt

Der Rechenweg der Vorlesung als Schritte, je Schritt eine Auswahl mit vier Antworten (die falschen aus typischen
Fehlern):

1. **Gegeben und gesucht:** Werte den Zeichen zuordnen (z. B. „$72\,\mathrm{km/h}$ ist $v_0$“, „steht“ heißt $v = 0$).
2. **Achse und Art:** Achse und Nullpunkt wählen, Art der Bewegung oder der Kräfte je Richtung (z. B. „Achse nach oben,
   also $a = -g$“).
3. **Formel wählen:** die Formel, in der nur Gegebenes und das Gesuchte vorkommt (falsch: eine mit einer weiteren
   Unbekannten, eine, die nur ohne Beschleunigung gilt).
4. **Allgemein umstellen:** mit der Engine aus „Gleichungen umstellen“ (die Zeichen der Physik kann sie seit M6
   Schritt 4b-1); falsche Antworten aus deren Fehlerregeln.
5. **Einsetzen:** Einheiten in SI umrechnen, Zahlen mit Einheit einsetzen, ausrechnen (falsch z. B. km/h nicht
   umgerechnet, Faktor falsch herum, $\frac12$ vergessen).
6. **Prüfen:** Vorzeichen, Einheit, Größenordnung, bei zwei Lösungen die sinnvolle (auf Klausurniveau auch ein Grenzfall
   der allgemeinen Lösung).

Grundlagen nimmt nur die Schritte 3 und 5. Ab Vertiefung kommen die übrigen dazu, soweit die Aufgabe sie braucht
(Achse und Art nur, wo ein Vorzeichen zählt); auf Klausurniveau geht eine Aufgabe mit Abschnitten sie je Abschnitt
durch. Unter „Bisher“ steht, was schon feststeht, immer mit Einheit. Der Knopf „Tipp“ hilft mit den Fragen der Mindmap
(„Welche Größe kennst du nicht und brauchst du auch nicht?“).

### Rechnungen, frei

Das Ergebnis selbst eintippen: die Zahl über den Ziffernblock der Chemie, die Einheit über Knöpfe (die richtige,
gleichwertige wie km/h neben m/s und falsche wie m/s² neben m/s). Jede passende Einheit zählt: $750\,\mathrm{m}$ und
$0{,}75\,\mathrm{km}$ sind beide richtig. Geprüft wird wie in Chemie: richtig bis 1 % daneben; 1 bis 4 % daneben „Fast:
prüfe deine Rundung“ (zählt nicht als Fehler); passt die Zahl zu einem typischen Fehler, nennt die App ihn („Du hast mit
km/h gerechnet“); eine Einheit der falschen Art (eine Zeit statt einer Länge) sagt sie ausdrücklich. Danach lässt sich
der Rechenweg aufdecken.

### Besondere Eingaben

- **Freikörperbild antippen:** Kräfte an einem freigeschnittenen Körper an- und abwählen (wie die Orbital-Kästchen in
  Chemie), danach je Kraft „richtig“, „gehört nicht dazu“ mit Begründung oder „vergessen“. Falsche Kräfte sind z. B. die
  Gegenkraft auf die Unterlage, der Hangabtrieb zusätzlich zur Gewichtskraft oder eine Kraft in Bewegungsrichtung bei
  gleichbleibender Geschwindigkeit.
- **Bild wählen:** Diagramm, Skizze oder Freikörperbild unter mehreren selbst gezeichneten.
- Kein freies Zeichnen. Verschieben und Regler gibt es nur in den Bildern zum Anfassen, nie zum Antworten.

### Rechnen mit Taschenrechner

In Physik ist der Taschenrechner erlaubt, darum rechnet die App mit Kommazahlen wie die Musterlösungen:
$g = 9{,}81\,\mathrm{m/s^2}$, Zwischenergebnisse mit drei gültigen Ziffern, und wer mit diesen gerundeten Werten
weiterrechnet, liegt richtig. Wie man richtig rundet (signifikante Stellen nach der Regel der Vorlesung), übt ein eigener
Baustein; sonst gilt die Toleranz. Eingetippt werden Dezimalkomma und Zehnerpotenzen wie in Chemie.

### Abwechslung

Physik-Aufgaben unterscheiden sich in der Situation, nicht nur in den Zahlen. Die Engine setzt jede Rechnung aus einem
Baukasten zusammen: Art der Bewegung oder der Kräfte, Körper und Umgebung (Auto, Zug, Radfahrer, Aufzug, Ball, Stein,
Kiste, Skifahrer …), welche Größen gegeben und welche gesucht sind, Einheiten der Angaben, Achsrichtung, Startzeit,
ablenkende Angaben, Zahl der Abschnitte. Die App merkt sich die Formen der letzten Aufgaben; ein Test misst die
Abwechslung je Baustein und Stufe (Kennzahlen aus [PLAN-M2b.md](PLAN-M2b.md): 100 Formen unter 200 Aufgaben, keine Form
über 3 %).

## Fehler, Erklärungen, Lernkarten

- **Typische Fehler:** Rechenfehler als Fehlerregeln mit der Vorsilbe `phys-` (Katalogbeispiel, eigener Text „Warum ist
  das falsch?“, Platz auf einer Lernkarte, gezielt üben), Denkfehler der Wissensfragen mit `phys-mis-`. Der Text benennt
  den Fehler und zeigt die Regel, verrät aber nicht das Ergebnis des Schritts. Erste Liste unten im Katalog; er wächst
  mit jedem Schritt.
- **Lernkarten:** je Formel und Begriff eine Karte (Regel, Zeichen mit Einheit, Merksatz, Beispiel aus der Engine,
  Bild), ein Ordner je Tätigkeit. Die Karten sind in der Probeklausur die Formelsammlung.
- **Fehler in den Unterlagen** ([PHYSIK.md](PHYSIK.md)): Die App rechnet richtig (z. B. Gipfelhöhe mit $\frac12$, Watt
  als $\mathrm{kg\,m^2/s^3}$); die falschen Stellen liefern höchstens falsche Antworten.

## Klausurmodus

Wie Mathe (M13) und Chemie, nur mit Taschenrechner.

### Klausur-Karte und Klausur-Überblick

- Oben auf der Physik-Seite die Klausur-Karte im Blaugrün der App: „Wiederholen“, „Probeklausur“, „Klausur-Überblick“.
- Im Klausur-Überblick steht je Klausur-Baustein eine Zeile mit „wie sicher“ (aus den letzten drei Versuchen),
  „Klausuraufgabe üben“ und „Bausteine üben“ (Tätigkeit mit den passenden Bausteinen, Klausurniveau). Was noch fehlt,
  steht grau mit „kommt noch“ da.
- Es gibt noch keine Altklausur. Darum stehen die Punkte als Schätzung da („geschätzt aus den Übungsblättern“); kommen
  Altklausuren, zählt die App Häufigkeit und Punkte wie in Mathe.

| Nr. | Klausur-Baustein | Punkte (geschätzt) | Üben in | Unterlagen |
| --- | --- | --- | --- | --- |
| 1 | Einheiten und Messwerte | 6–10 | Einheiten und Messwerte | da |
| 2 | Bewegung geradeaus | 10–16 | Bewegungen, Diagramme | da |
| 3 | Wurf | 12–18 | Würfe | da (frühere Klausuraufgabe) |
| 4 | Drehbewegung | 8–14 | Drehbewegungen | da |
| 5 | Kräfte | 12–20 | Kräfte | Folien da, Übungsblatt fehlt |
| 6 | Impuls und Kraftstoß | 6–10 | Impuls und Stöße | Folien da |
| 7 | Arbeit und Energie | – | kommt noch | Folien da (20.11.2026) |
| 8 | Stöße | – | kommt noch | Folien da (20.11.2026) |
| 9 | Drehung starrer Körper | – | kommt noch | Folien zu Drehmoment und Trägheitsmoment da (20.11.2026) |
| 10 | Schwingungen | – | kommt noch | Folien fehlen |

### Eine Klausuraufgabe üben

1. **Aufgabenblatt** wie in der Klausur: Titel mit Punkten („Aufgabe 3 · Wurf · 14 Punkte“), Ausgangslage in Worten,
   Teilaufgaben a, b, c … mit Punkten, Hinweis „Mit Taschenrechner.“ Teile wie „Skizzieren Sie …“ gibt es wie in der
   früheren Klausuraufgabe; in der App heißen sie „Welche Skizze passt?“ bzw. „Welche Diagramme passen?“ (Bild wählen),
   weil die App keine Zeichnung bewerten kann.
2. **Fragen des Rechenwegs** zum Auswählen oder Eintippen (Zahl mit Einheit). Schritte, die man in der Klausur selbst
   hinschreibt, zeigen ihre Antworten erst nach „Auf Papier gelöst, Antworten zeigen“.
3. **Abgeben:** Punkte je Teil, deine Antwort neben der richtigen, Lösungsweg, „Warum ist das falsch?“ mit Lernkarte.
   **Folgefehler zählen nicht doppelt:** Wer in b) eine falsche Flugzeit hat und damit in c) richtig weiterrechnet,
   bekommt die Punkte für c). Eine Zahl 1 bis 4 % daneben ist „knapp daneben“ und gibt die halben Punkte (wie in
   Chemie). Danach „Das solltest du üben“ und „Neue Aufgabe dieser Art“.

Klausuraufgaben setzen sich aus den Baukästen der Tätigkeiten zusammen, mit einer gemeinsamen Situation für alle Teile;
welche Teile eine Aufgabe hat, wechselt. Ein Test misst die Abwechslung.

### Probeklausur

- Deckblatt wie in der Klausur: 90 Minuten, 100 Punkte (Annahme, vom Nutzer bestätigt am 15.11.2026), Taschenrechner
  erlaubt, Formelsammlung der App statt des eigenen A4-Blatts; Uhr, „Ohne Zeitdruck“, Stand bleibt beim Neuladen,
  Hauptmenü ausgeblendet.
- Auswertung: Punkte je Aufgabe und Baustein, „bestanden ab 40 von 100“ (Annahme wie in Chemie und Mathe, bestätigt),
  „Das solltest du üben“, Wiederholung (die ganze Klausuraufgabe mit neuen Zahlen am nächsten Tag, wenn sie unter 80 %
  der Punkte hatte), Verlauf.
- **Teil-Probeklausuren**, damit früh geübt werden kann: „Kinematik und Kräfte“ (45 Minuten, 50 Punkte: Einheiten,
  Bewegung, Kräfte, Wurf, Drehbewegung) nach Schritt 7, „Kinematik und Dynamik“ (90 Minuten, mit Impuls) nach Schritt 8,
  die ganze, sobald alle Bausteine da sind.

### Eingangstest

Er ist in etwa drei Wochen (Antwort vom 15.11.2026, also Anfang Dezember 2026); der Inhalt ist noch unbekannt. Bis
dahin sind nach dem Plan die Schritte 1 und 2 fertig (Einheiten und Messwerte, Bewegungen). Sobald bekannt ist, was
drankommt, bekommt er eine eigene Übung aus den passenden Bausteinen.

## Technik (kurz)

- **Katalog** (`src/ui/catalog.ts`): Fach `physik` (Titel „Physik 1“) mit `activities`, `levelNames` wie Chemie, `mix`,
  ab Schritt 5 `examBlocks` mit den Bausteinen oben und `mocks`. Gebiete nach den Teilen der Vorlesung; Tätigkeiten mit
  den Ids `phys-einheiten`, `phys-bewegung`, `phys-diagramme`, `phys-wurf`, `phys-drehung`, `phys-kraefte`,
  `phys-impuls`, `phys-energie`, `phys-starr`, `phys-schwingung`; Bausteine als `parts` mit `blockCombos` (Seite
  `ActivityScreen.tsx`, mit drei Stufen). Neue Bilder in `AreaIcon.tsx`.
- **Physik-Engine** `src/engine/phys/` (reines TypeScript): `units.ts` (Einheiten als Faktor mal Potenzen der sieben
  Basisgrößen, Vorsätze, Umrechnen, Einheit als LaTeX, Einlesen von Eingaben wie `km/h`, `m·s⁻²`, `1/s`, `U/min`),
  `quantity.ts` (Größe = Zahl mal Einheit), Baukästen der Situationen und Generatoren je Tätigkeit (wie
  `chem/generators/`: Rechenart mit Unterthema, Anteil je Stufe, möglichen Fehlern), Wissensfragen `bank/<tätigkeit>.ts`
  über `engine/quiz/`, Rechenfehler `errorRules.ts`, Denkfehler `misconceptions/`, Bilder als Daten `figures.ts`,
  Klausuraufgaben `exam/`, `engine.ts` (`CourseEngine` für alle `phys-…`-Tätigkeiten mit `nextSeed`, `questionNos` und
  `resolve` wie Chemie). Aufgabennummern wie Chemie (`quiz/numbers.ts`).
- **Allgemein wiederverwendet:** `engine/quiz/` (Fragen, Wiederholung), `engine/exam/` (Klausuraufgaben, Bewertung mit
  Folgefehlern, Probeklausur), `engine/quantity/` (Urteil mit Toleranz; neu dazu Einheiten und Kommazahlen), Ziffernblock
  `ui/numeric/` (neu dazu Knöpfe für die Einheit), Umstellen aus `engine/rearrange/` für den Schritt „allgemein
  umstellen“, Graphen `ui/draw/FunctionGraph.tsx` (M13) für die Diagramme, Pfeile aus den Vektorbildern (M7). Allgemeines
  wird nur ergänzt; muss doch etwas umgebaut werden, zuerst ein eigener kleiner Pull Request ([SPUREN.md](SPUREN.md)).
- **Bilder:** `ui/phys/PhysFigure.tsx` zeichnet die Bilder der Engine (Strecke mit Körper, Wurf, Kreis, Zahnräder,
  Freikörperbild, schiefe Ebene, Rolle, Federn, Zielscheiben, Gauß-Kurve); Abspielen nur auf Knopfdruck, bei „Bewegung
  reduzieren“ gleich das fertige Bild. Tests prüfen, dass Bild und Aufgabe zusammenpassen (der Wurf landet bei der
  Wurfweite, die Tangente berührt, Pfeile zeigen in Richtung der Kräfte, Längen im Verhältnis der Beträge).
- **Rechnen und Prüfen:** Die Engine rechnet mit Kommazahlen; für das Urteil werden sie genau in Brüche umgewandelt.
  Jede Rechenart hat im Test eine unabhängige Gegenrechnung (Bewegungen und Würfe Schritt für Schritt nachsimuliert,
  Kräfte über $\sum F = ma$ nachgeprüft, Einheiten über die Basisgrößen). Falsche Antworten liegen mindestens 6 % neben der
  Lösung und 3 % auseinander (wie in Chemie), und keine ist mit einer anderen Einheit gleich der Lösung.
- **Speichern:** wie Chemie und Mathe (Fortschritt, Fehler, Runden, Formen, Wiederholung, Klausurversuche,
  Probeklausuren mit dem Fach `physik`).
- **Tests:** Engine und Gegenrechnung, Fehlerregeln mit Katalogbeispiel, Karten und Texte (kein Rückfalltext),
  Ratefallen (Länge und Form der richtigen Antwort wie Chemie S12), Abwechslung je Baustein und Stufe, Bild passt zur
  Aufgabe, Browser-Tests in Handy- und Laptopgröße, hell und dunkel, offline.

## Schritte

Reihenfolge (Nutzer, 15.11.2026: Kräfte gleich nach den Bewegungen, weil sie gerade in der Vorlesung dran sind): zuerst
die Grundlage (Größen mit Einheiten), dann die Bewegungen, dann die Kräfte, die auf den Bewegungsgleichungen aufbauen.
Danach die übrige Kinematik (Diagramme, Würfe), der Klausurmodus, Drehbewegungen, Impuls, zuletzt die Kapitel, deren
Folien noch fehlen. Jeder Schritt lässt sich einzeln ausprobieren; danach Tests, Prüfung im Browser (Handy und Laptop,
hell und dunkel), Pull Request. Größere Schritte werden bei Bedarf weiter geteilt.

1. **Grundgerüst und „Einheiten und Messwerte“**
   - **1a:** Fach „Physik 1“ mit Seite und Tätigkeiten (kommende blass), Engine für Größen und Einheiten, Zahl mit
     Einheit eintippen; Bausteine Einheiten umrechnen, Vorsätze, Einheiten prüfen, Temperatur; Wissensfragen,
     Lernkarten, Fehler; Bild „Einheiten kürzen“. Geteilt (15.11.2026):
     - **1a-1 (fertig, 15.11.2026):** Fach „Physik 1“ (Seite nach Teilen der Vorlesung, neun Tätigkeiten blass mit
       „kommt noch“), Engine für Einheiten (exakte Faktoren, auch mit $\pi$) und Umrechnungsketten, Tätigkeit „Einheiten
       und Messwerte“ mit den Bausteinen „Einheiten umrechnen“ (30 Umrechnungen mit 141 Situationen: km/h, Zeit, Liter,
       Meile, Zoll, Seemeile, Flächen, Volumen, Drehzahl, Dichte, quadrierte Zeit, Durchfluss) und „Vorsätze und
       Zehnerpotenzen“ (44 Größen in Situationen; Vorsatz als Zehnerpotenz und zurück, Vorsatz wechseln, auf Klausurniveau Größen mit Vorsätzen in
       fünf Formeln einsetzen) in drei Stufen geführt, 14 Wissensfragen, 15 Rechenfehler und 16 Denkfehler mit eigenen
       Texten, fünf Lernkarten, Bild „Einheiten kürzen“ (Lücke im Faktor, nach der Antwort schräg durchstreichen).
     - **1a-2 (fertig, 16.11.2026):** Bausteine „Einheiten prüfen“ und „Temperatur“. „Einheiten prüfen“: 35 Gesetze aus
       Kinematik, Kräften, Energie und Drehbewegung, die Engine stellt jedes nach jeder Größe um (108 Formeln); Stufe nach
       der Formel (Grundlagen ein Schritt ohne Newton, Joule, Watt; Vertiefung „Einheiten einsetzen“ und „Ergebnis“, eine
       abgeleitete Einheit wird im Text erklärt; Klausurniveau mit dem Schritt „In Basiseinheiten“), dazu Newton, Hertz,
       Joule, Pascal und Watt auf Basiseinheiten zurückführen und auf Klausurniveau „Welche Formel kann stimmen?“ (vier
       Formeln, die falschen umgedreht oder ohne Quadrat bzw. Wurzel). „Temperatur“: Celsius und Kelvin, Celsius und
       Fahrenheit (ab Vertiefung mit Ansatz), Temperaturänderungen, auf Klausurniveau Fahrenheit und Kelvin über Celsius;
       50 Situationen und 14 Änderungen, alle Werte gehen genau auf. Bild „drei Skalen“ (Kelvin, Celsius, Fahrenheit
       nebeneinander, Fragezeichen auf der gefragten Skala bis zur Antwort, bei Änderungen eine Klammer). 13 Wissensfragen
       (auch SI-Basiseinheiten), 20 Rechenfehler, 19 Denkfehler, fünf Lernkarten.
     - **1a-3 (fertig, 16.11.2026):** Freier Modus im Bildschirm des freien Modus von Mathe: nur das Ergebnis eintippen,
       die Zahl über den Ziffernblock der Chemie. Nennt die Aufgabe die Einheit („in m/s“, „in Kelvin“), steht sie fest;
       sonst wählt man sie über Knöpfe (Vorsatz ablesen: die Einheiten der Auswahl; Formeln mit Vorsätzen: SI-Einheit,
       passender Vorsatz, ein weiterer Vorsatz und die Einheit einer Angabe). Jede passende Einheit zählt, eine Einheit einer
       anderen Größe nennt die App („Gesucht ist eine Energie, W ist die Einheit einer Leistung.“). Geprüft wie in Chemie (1 %,
       „fast“ bis 4 %, typische Fehler mit Namen, auch die Fehler früherer Schritte weitergerechnet); Temperaturen mit
       eigener Toleranz (0,5 % oder 0,05 Grad: mit 1 % gälte bei 600 °C das vergessene „+ 32“ als Rundungsfrage), mit dem
       gerundeten Zwischenwert in Grad Celsius weitergerechnet ist richtig, eine Abnahme zählt auch mit Vorzeichen. Bild „drei
       Skalen“ auch frei, wenn es keinen Zwischenschritt verrät. Danach Lösungsweg aufdecken, Tipp aus dem ersten Schritt.
       Rechnungen ohne Zahl als Ergebnis (Einheit einer Formel) und Wissensfragen gehen auch frei geführt; hat die Auswahl
       nichts zum Eintippen (nur „Einheiten prüfen“), kommen ihre Aufgaben geführt. Gezielt üben (Lernkarten, Fortschritt)
       immer geführt: Dort steht der Fehler sicher unter den Antworten.
   - **1b:** Bausteine signifikante Stellen, Messreihen, Messabweichungen, Skalare und Vektoren; Bilder Zielscheiben,
     Gauß-Kurve, Pfeilkette. Geteilt (16.11.2026):
     - **1b-1 (fertig, 16.11.2026):** Baustein „Signifikante Stellen“ mit drei Rechenarten. „Stellen zählen“: Welche Ziffern
       eines Messwerts sind signifikant? (Antworten als Zahl mit unterstrichenen Ziffern; Grundlagen eine Art von Nullen,
       Vertiefung zwei Arten und danach die Zehnerpotenz, Klausurniveau erst mit einem Vorsatz umrechnen, dann zählen; 26
       Messgeräte und Situationen, 18 Umrechnungen). „Genauigkeit“: Zwischen welchen Werten liegt der wahre Wert einer
       gerundeten Angabe? (± eine halbe Einheit der letzten Stelle; Vertiefung mit Null am Ende oder Zehnerpotenz,
       Klausurniveau in einer anderen Einheit). „Runden“: Ergebnis eines Produkts oder Quotienten aus Messwerten sinnvoll
       runden (Grundlagen nur das Ergebnis, ab Vertiefung erst die Zahl der Stellen, auch mit genauen Zahlen wie $\frac{1}{2}$
       und $\pi$; Klausurniveau mit Zwischenergebnis, das man nicht vorher rundet, und Zehnerpotenz, wo eine Zahl sonst
       mehrdeutig wäre; 27 Situationen, auf Klausurniveau mit zusammenpassenden Werten). Bild „Zahlenstrahl“ nach der
       Antwort: Bereich des wahren Werts bzw. die Anzeige zwischen den gerundeten Nachbarn mit Mitte und Pfeil. 8
       Wissensfragen, 17 Rechenfehler, 15 Denkfehler, drei Lernkarten. Nur geführt: Beim Eintippen prüft die Toleranz das
       Runden nicht (eine Prüfung der Ziffern kommt bei Bedarf später).
     - **1b-2:** Bausteine „Messreihen“ (Mittelwert, Standardabweichung, Ergebnis mit Unsicherheit) und „Messabweichungen“
       (zufällig oder systematisch, Gauß-Kurve); Bilder Messreihe als Punkte mit Mittelwert, Zielscheiben, Gauß-Kurve.
       Geteilt (19.11.2026):
       - **1b-2a (fertig, 19.11.2026):** Baustein „Messreihen“ mit vier Rechenarten aus 29 Messsituationen (Stoppuhr von
         Hand, Messschieber, Bügelmessschraube, Waage, Laser, Barometer …). „Mittelwert“ (Grundlagen vier oder fünf Werte,
         Vertiefung sechs bis acht); „Standardabweichung“ mit $n - 1$ (Grundlagen aus der Summe der Abweichungsquadrate,
         Vertiefung aus Messwerten und Mittelwert über die Abweichungsquadrate, Klausurniveau ganz aus den Messwerten);
         „Ergebnis mit Unsicherheit“ aus der Anzeige des Taschenrechners (Unsicherheit auf eine signifikante Stelle,
         Mittelwert auf dieselbe Stelle; Vertiefung erst die Unsicherheit, auch mit Nullen am Ende des Mittelwerts, mit
         einer Unsicherheit vor der letzten angezeigten Stelle bei Stoppuhr von Hand oder dahinter bei fast gleichen
         Werten); auf Klausurniveau „Messreihe auswerten“ bis zum Bereich $\bar x \pm k\sigma$ für etwa 68, 95 oder 99,7 %
         der Messwerte. Mittelwert und Standardabweichung auch frei. Bild „Messreihe“: Punkte über der Nummer der Messung,
         Mittelwert als gestrichelte Linie (erst nach der Antwort), Abweichungen als Striche zur Linie, Band
         $\bar x \pm k\sigma$ (erst nach der Antwort). 9 Wissensfragen, 17 Rechenfehler, 25 Denkfehler, drei Lernkarten.
       - **1b-2b (fertig, 19.11.2026):** Baustein „Messabweichungen“ mit vier Rechenarten. „Zufällig oder systematisch?“ aus
         28 eindeutigen Beschreibungen (16 systematisch, auch Drift, 12 zufällig; Ursachen Gerät, Umgebung, Verfahren, Ablesen):
         Grundlagen die Art, Vertiefung dazu die Abhilfe, Klausurniveau dazu die Wirkung auf Mittelwert und $\sigma$ (ohne Drift);
         nach der letzten Antwort die passende Zielscheibe. „Zielscheibe“: Grundlagen „Was zeigt die Scheibe?“ (vier Fälle aus
         Streuung und Versatz), Vertiefung „Welche Scheibe passt?“ zu einem Gerät, das einen bekannten Wert misst (vier Scheiben
         als Antworten). „Anteile unter der Gauß-Kurve“ mit der Faustregel der Vorlesung: Grundlagen $\bar x \pm k\sigma$ und
         umgekehrt der Bereich zu 68, 95 oder 99,7 %; Vertiefung erst $\bar x \pm k\sigma$, dann eine Seite, ein Rand oder die
         große Seite; Klausurniveau zwischen zwei Grenzen auf einer Seite, über den Mittelwert hinweg ungleich weit oder ein Rand,
         dazu $\sigma$ aus einem Ergebnis für 95 bzw. 99,7 % und/oder die Anzahl unter $N$ Messwerten. „Zwei Gauß-Kurven“:
         Grundlagen „Welche Reihe streut stärker?“, Vertiefung dazu „Welche hat eine systematische Abweichung?“ (wahrer Wert
         gestrichelt), Klausurniveau dazu ihre Größe $\bar x - x_\mathrm{w}$ mit Vorzeichen. Bilder „Zielscheibe“ (Treffer
         gezogen und nachgeprüft, Schwerpunkt als Kreuz erst nach der Antwort) und „Gauß-Kurve“ (Striche bei $\bar x + k\sigma$
         mit Wert und Namen, eingefärbter Bereich, Anteile der Streifen nach der Antwort; zwei Kurven mit gleicher Fläche). Nur
         geführt. 9 Wissensfragen, 29 Rechenfehler, 17 Denkfehler, drei Lernkarten.
     - **1b-3 (fertig, 19.11.2026):** Baustein „Skalare und Vektoren“ (Id `verschiebungen`) mit zwei Rechenarten aus 22 Situationen
       (Wanderin, Segelboot, Paketdrohne, Taxi, Ameise, Lagerroboter …) und zehn Kreisbahnen. „Verschiebung“: Teilstrecken nach
       Himmelsrichtungen hintereinander (Osten $+x$, Norden $+y$); Grundlagen zwei oder drei Teilstrecken entlang der Achsen,
       Komponenten und Betrag; Vertiefung drei oder vier Teilstrecken mit Richtung („$36{,}9^\circ$ nördlich von Westen“), der Rückweg
       $\vec r = -\vec s$ oder die fehlende Teilstrecke zu einem Ziel ($\vec s_2 = \vec s - \vec s_1$); Klausurniveau dazu schräge
       Teilstrecken („in Richtung $30^\circ$ östlich von Norden“, erst zerlegen), Nebenrichtungen, eine Angabe in Metern und ein Ziel
       mit Entfernung und Richtung. Der Betrag lässt sich auch frei eintippen (Richtung vor dem Betrag, damit der Betrag das Ergebnis
       ist). „Weg und Verschiebung“: Grundlagen hin und zurück auf einer Linie (Weg, dann Verschiebung mit Richtung), Vertiefung dazu
       Wege um Ecken und einmal um ein Rechteck, Klausurniveau ein Stück einer Kreisbahn (Bogen $\varphi \cdot r$, Sehne
       $2r\sin\frac{\varphi}{2}$; Karussell, Kreisverkehr, Uhrzeiger, Riesenrad, Laufbahn, Windrad …), nur geführt. Bild „Pfeilkette“
       auf den Vektorbildern von M7 mit Himmelsrichtungen an den Achsen: Teilstrecken als Kette, der gesuchte Pfeil mit gestrichelten
       Komponenten erst nach der Antwort, der Winkel erst nach der Richtung, am Ende zum Abspielen und mit derselben Kette in
       umgekehrter Reihenfolge (die Reihenfolge ist egal); dazu „Hin und zurück“ (Rückweg versetzt) und „Kreisbogen“ (Bogen beim
       Abspielen Stück für Stück, Sehne nach der Antwort). 10 Wissensfragen, 26 Rechenfehler, 19 Denkfehler, vier Lernkarten.
2. **Bewegungen**
   - **2a:** gleichförmig, beschleunigen und bremsen, Fall und senkrechter Wurf mit dem geführten Rechenweg der
     Vorlesung; Bild „Bewegung abspielen“. Geteilt (19.11.2026):
     - **2a-1 (fertig, 19.11.2026):** Tätigkeit „Bewegungen“ (blau, Id `phys-bewegung`) mit dem Baustein „Gleichförmige Bewegung“
       (Id `gleichfoermig`) und zwei Rechenarten aus 18 Situationen (Lkw, ICE, Radfahrerin, Wanderer, Frachtschiff, Flugzeug, Paket auf
       dem Förderband, Drohne, Laufkatze, Schnecke, Ameise …) und neun Fahrten mit Kilometerangaben. „Gleichförmig“: Grundlagen Strecke,
       Zeit oder Geschwindigkeit mit passenden Einheiten (Formel wählen, einsetzen); Vertiefung Formel $s = v \cdot t$ wählen, allgemein
       umstellen, in SI umrechnen und einsetzen ($\mathrm{km/h}$, $\mathrm{min}$, $\mathrm{km}$, $\mathrm{cm}$); Klausurniveau Kilometer
       und Uhrzeiten auf einer Achse zu größeren Kilometern: Ortsfunktion $x(t) = x_0 + v\,t$ mit Vorzeichen, Zeitspanne aus Uhrzeiten,
       Ort zu einer Uhrzeit, Minuten bis zu einem Kilometer oder Geschwindigkeit aus zwei Beobachtungen. „Mittlere Geschwindigkeit“:
       Grundlagen aus Strecken und Zeiten der Abschnitte; Vertiefung aus Strecken und Geschwindigkeiten, auch mit Pause; Klausurniveau
       Hin- und Rückweg (Gesamtzeit, Verschiebung, mittlere Geschwindigkeit, mittleres Tempo) oder die nötige Geschwindigkeit auf dem Rest
       der Strecke für einen vorgegebenen Mittelwert. Alles auch frei. Bild „Bewegung abspielen“ beim Ergebnis: Körper auf der Strecke mit
       Pfeil für $v$, Anzeige von Zeit (oder Uhrzeit), Ort und Geschwindigkeit, $x$-$t$- und $v$-$t$-Diagramm wachsen beim Abspielen mit,
       Fläche unter $v(t)$, bei der mittleren Geschwindigkeit die Gerade vom Start zum Ende; „Auf Anfang“, „Zeit verschieben“. 13
       Wissensfragen, 18 Rechenfehler (dazu zwei aus „Einheiten und Messwerte“), 15 Denkfehler, drei Lernkarten.
     - **2a-2 (fertig, 19.11.2026):** Baustein „Beschleunigen und Bremsen“ (Id `beschleunigt`) mit zwei Rechenarten aus 19 Situationen
       (Auto, Motorrad, Lkw, Bus, Straßenbahn, ICE, Güterzug, U-Bahn, Radfahrerin, E-Scooter, Sprinterin, Skifahrer im Auslauf, Flugzeug
       beim Start und bei der Landung, Paket auf dem Förderband, Laufkatze, Rennwagen, Gepard, Inlineskaterin). „Beschleunigt“: Grundlagen aus
       dem Stand ($v_0 = 0$), zwei Angaben in SI, gesucht eine der beiden anderen (zwölf Arten; Formel schon aufgelöst wählen, einsetzen);
       Vertiefung drei Angaben aus $v_0$, $v$, $a$, $t$, $s$ mit $\mathrm{km/h}$ und bei Zügen $\mathrm{km}$, manchmal eine Masse als ablenkende
       Angabe; Schritte „Gegeben und gesucht“ (nur bei „aus dem Stand“ oder „bis zum Stillstand“), „Achse und Art“ (nur beim Bremsen: Achse in
       Bewegungsrichtung, $a < 0$, die Verzögerung ist der Betrag), „Formel wählen“ (die Grundformel ohne die Größe, die man weder kennt noch
       braucht), „Allgemein umstellen“ (wo nötig), „Einsetzen und prüfen“ (Vorzeichen, Einheit; Geschwindigkeiten auch in $\mathrm{km/h}$);
       Klausurniveau zwei gesuchte Größen nacheinander (die zweite mit der ersten, zwölf Wege) oder der Anhalteweg aus Reaktionsweg und
       Bremsweg. „Bremsweg-Faktor“ (Vertiefung und Klausurniveau): Faktorfragen ohne neu einzusetzen (Bremsweg und Bremszeit bei anderer
       Geschwindigkeit oder Verzögerung, aus dem Stand Strecke in anderer Zeit und Geschwindigkeit nach anderer Strecke; Klausurniveau zwei
       Änderungen mit Schritt „Faktor“). Alles auch frei. Bild „Bewegung abspielen“ mit Pfeil für $a$ (beim Bremsen gegen die Bewegung), $a$
       in der Anzeige, schräger $v$-$t$-Geraden und Parabel im $x$-$t$-Diagramm; beim Anhalteweg zwei Abschnitte. 10 Wissensfragen, 18
       Rechenfehler (dazu sechs aus 2a-1 und „Einheiten und Messwerte“), 13 Denkfehler, drei Lernkarten. Die Zeit bis zu einem Ort mit
       quadratischer Gleichung (zweite Lösung nach dem Stillstand) kommt mit 2a-3, zusammen mit dem Wurf von einer Höhe.
     - **2a-3 (fertig, 19.11.2026):** Baustein „Freier Fall und senkrechter Wurf“ (Id `fall`) mit einer Rechenart aus 17 Situationen
       (Stein in den Brunnen, Apfel, Schraube vom Gerüst, Tropfen von der Dachrinne, Stahlkugel vom Turm, Ball, Pfeil, Jonglierball,
       Münze, Leuchtkugel, Tropfen einer Fontäne, Schlüsselbund vom Balkon, Stein von der Klippe, Sandsack aus dem Ballon, Hammer vom
       Flachdach, Tennisball beim Aufschlag, Murmel aus dem Fenster). Grundlagen: freier Fall aus der Ruhe (Fallhöhe, Fallzeit,
       Aufprallgeschwindigkeit als Betrag) und Wurf nach oben (Steigzeit, Gipfelhöhe, Flugzeit, Abwurfgeschwindigkeit), Formel schon
       aufgelöst wählen, einsetzen; elf Arten. Vertiefung: Achse $z$ nach oben mit $a = -g$; Schritte „Achse und Werte“ bzw. „Höchster
       Punkt“ ($v = 0$, $a$ bleibt $-g$), Grundformel wählen, allgemein umstellen (mit der Wurzel, deren Vorzeichen zur Richtung passt),
       einsetzen und prüfen; neun Arten: Aufprallgeschwindigkeit mit Vorzeichen, Fallzeit, Fallhöhe aus der Aufprallgeschwindigkeit
       (auch $\mathrm{km/h}$), Steigzeit, Steighöhe, nötige Abwurfgeschwindigkeit, Flugzeit, Geschwindigkeit in einer Höhe hinauf oder
       zurück; Pfeil und Leuchtkugel in $\mathrm{km/h}$, manchmal eine Masse als ablenkende Angabe. Klausurniveau: Wurf von einer Höhe nach
       oben oder unten (Nullpunkt am Boden, $z_0 = h$): Ansatz mit Zahlen, quadratische Gleichung mit der Lösungsformel lösen, sinnvolle
       Lösung (die negative liegt vor dem Abwurf); gefragt Aufprallzeit, Aufprallgeschwindigkeit (mit Probe $-\sqrt{v_0^2 + 2\,g\,z_0}$),
       Zeit bis zu einer Höhe oder höchster Punkt über dem Boden; dazu Wurf nach oben mit zwei positiven Lösungen (hinauf oder zurück). In
       „Beschleunigen und Bremsen“ auf Klausurniveau die Zeit bis zu einem Ort ($s = v_0\,t + \frac{1}{2}\,a\,t^2$ nach $t$; beim Bremsen
       liegt die zweite Lösung nach dem Stillstand, beim Beschleunigen vor dem Start). Alles auch frei. Bild „Bewegung abspielen“
       senkrecht: Achse $z$ mit Pfeil nach oben, Boden, Turm bzw. Brücke bei einer Abwurfhöhe, Marken (Abwurf, Gipfel, gesuchte Höhe),
       Pfeil für $v$ nach oben oder unten, Pfeil für $a$ immer nach unten, $z$-$t$-Parabel und fallende $v$-$t$-Gerade. 12 Wissensfragen
       (11 zum Fall, eine zum Bremsen), 10 Rechenfehler (dazu 15 aus 2a-1 und 2a-2), 12 Denkfehler, drei Lernkarten.
   - **2b:** einholen und treffen, Abschnitte, Bewegungsfunktionen; zwei Körper im Bild. Geteilt (20.11.2026):
     - **2b-1 (fertig, 20.11.2026):** Baustein „Einholen und Treffen“ (Id `einholen`) mit zwei Rechenarten. „Einholen“ (alle Stufen, auch
       frei) aus 16 Paaren gleichförmiger Körper (Güterzug und ICE, Radfahrerin und Wanderer, Frachtschiff und Motorboot, Joggerin und Läufer,
       Lagerroboter und Gabelstapler, Auto und Lkw, Hund und Joggerin, Drohne und Läufer …) und 11 Szenen mit Anfahren aus dem Stand (Moped an
       der Ampel, Streifenwagen, ICE im Bahnhof, Gepard und Hase, Bus und Radfahrerin, Motorboot am Steg …). Grundlagen: beide starten
       gleichzeitig, aufeinander zu oder hintereinander; Formel schon aufgelöst wählen ($t = \frac{d}{v_1 + v_2}$ bzw. $\frac{d}{v_1 - v_2}$),
       einsetzen; gefragt Zeit, Strecke eines Körpers, die Geschwindigkeit des anderen aus der Zeit der Begegnung oder der Abstand nach einer
       Zeit. Vertiefung: Ortsfunktionen mit einem Nullpunkt und einer Uhr (Abstand $d$, späterer Start mit $t - t_0$), gleichsetzen und
       allgemein nach $t$ auflösen, umrechnen (Minuten in Stunden, $\mathrm{km/h}$ in $\mathrm{m/s}$) und einsetzen; gefragt Zeit, Treffpunkt,
       Strecke des zweiten Körpers oder seine Fahrzeit. Klausurniveau: einer fährt aus dem Stand an (an der Ampel auch $t_0$ später), der andere
       gleichförmig hinterher, voraus oder entgegen: Ortsfunktionen mit Zahlen, gleichsetzen (Klammer $(t - t_0)^2$ ausmultiplizieren),
       quadratische Gleichung lösen, sinnvolle Lösung (die andere liegt vor dem Start, bei $0$ oder ist negativ); gefragt Zeit, Treffpunkt,
       Geschwindigkeit beim Einholen oder der größte Abstand davor (wenn beide gleich schnell sind). „Fahrplan“ (nur Klausurniveau, nur
       geführt): Abfahrtszeiten zweier Züge, Schiffe oder Autos, Zeitversatz in Stunden, Ortsfunktionen mit Zahlen und Einheiten, Treffzeit,
       Uhrzeit oder Ort. Bild „Bewegung abspielen“ mit zwei Körpern: zwei Spuren übereinander (der zweite in Blaugrün), Namen mit Index
       darüber, Anzeige beider Orte und Geschwindigkeiten, in beiden Diagrammen zwei Kurven, im $x$-$t$-Diagramm der Treffpunkt als
       Schnittpunkt mit Hilfslinien (erst, wenn die Zeit dort ist), späterer Start als waagerechtes Stück (wer erst bei $t_0$ vorbeikommt, ist vorher schon unterwegs); das Bild läuft etwas über das
       Treffen hinaus. 12 Wissensfragen, 12 Rechenfehler (dazu 13 aus 2a-1 bis 2a-3 und „Einheiten und Messwerte“), 10 Denkfehler, drei
       Lernkarten. Zwei Körper senkrecht (Treffen in der Luft) kommen bei Bedarf mit 2b-2.
     - **2b-2 (fertig, 20.11.2026):** Baustein „Bewegung in Abschnitten“ (Id `abschnitte`) mit zwei Rechenarten, alles auch frei. „abschnitte“: Grundlagen zwei Abschnitte in SI (anfahren und gleichförmig weiter, gleichförmig und bremsen, anfahren und sofort bremsen, zweimal verschieden stark beschleunigen; Endwert, Strecke je Abschnitt, Gesamtstrecke, Bremszeit, Bremsweg oder Endgeschwindigkeit) aus 12 Situationen (S-Bahn, Straßenbahn, U-Bahn, Auto, Radfahrerin, Sprinterin, Lagerroboter, Regionalzug, Motorrad, Inlineskaterin, Linienbus, Aufzug senkrecht); Vertiefung drei Abschnitte mit $\mathrm{km/h}$, zuerst die Skizze „Welches $v$-$t$-Diagramm passt?“ (vier kleine Diagramme als Antworten: richtig, Form des Orts, Form von $a$, beim Bremsen steigend), dann Anfahren und Bremsen über $a$ oder die Dauer, Gesamtstrecke, Gesamtzeit aus dem Abstand oder mittlere Geschwindigkeit; Klausurniveau senkrecht mit Achse $z$ nach oben: Fallschirmsprung (fünf Situationen; freier Fall, Bremsen über eine Dauer oder Strecke, gleichmäßiges Sinken; gefragt Gesamtzeit, Beschleunigung beim Bremsen mit Vorzeichen oder Absprunghöhe aus der Gesamtzeit) und Rakete (vier Situationen; Antrieb, dann nur Schwerkraft; Gipfel, Steigzeit, Aufprallgeschwindigkeit, Flugzeit), jeweils zuerst „Welches $a$-$t$-Diagramm passt?“, dazu die Höchstgeschwindigkeit aus Abstand und Fahrzeit (Ansatz, quadratische Gleichung, die zweite Lösung passt nicht in die Fahrzeit). „fahrt-grenzen“: Fahrt in gleichförmigen Abschnitten mit Tempovorgabe und Höchstwert des Fahrzeugs (13 Abschnittsarten auf Straße, Schiene und Wasser, 11 Fahrzeuge), je Abschnitt die kleinere Grenze; Grundlagen zwei, Vertiefung drei oder vier Abschnitte (einer in Metern), gefragt Gesamtzeit oder mittlere Geschwindigkeit; Klausurniveau zwei Fahrzeuge auf derselben Strecke, das schnellere startet später: Vorsprung bei der Ankunft oder höchstens spätere Abfahrt. Bild „Bewegung abspielen“ mit den Grenzen der Abschnitte (gestrichelt, Nummern, laufender Abschnitt in der Anzeige) und dem neuen $a$-$t$-Diagramm (Stufen); Fahrt mit zwei Grenzen als Streckenzug und Treppe, auf Klausurniveau mit zwei Fahrzeugen. 12 Wissensfragen, 26 Rechenfehler (dazu 12 aus 2a-1 bis 2a-3 und „Einheiten und Messwerte“), 14 Denkfehler, vier Lernkarten. Zwei Körper senkrecht (Treffen in der Luft) bleiben weg: Sie kämen nur mit Fall und Wurf
       zusammen, und das deckt 2a-3 schon ab.
     - **2b-3 (fertig, 20.11.2026):** Baustein „Bewegungsfunktionen“ (Id `funktionen`) mit drei Rechenarten aus 15 Situationen (Lagerroboter,
       Laufkatze, Modellauto, Messwagen, Radfahrerin, Spielzeuglok, Gabelstapler, Stahlkugel in der Rinne, Inlineskaterin, Kameradrohne, Elektrokarren,
       Prüfschlitten, Standseilbahn, Mähroboter, Sprinter; Menschen fahren und laufen nie rückwärts), alles auch frei. Funktionen mit Zahlen und dem
       Zusatz „($t$ in $\mathrm{s}$, $x$ in $\mathrm{m}$)“. „ortsfunktion“: Grundlagen $x(t)$ quadratisch: Ort und Strecke seit dem Start, Geschwindigkeit
       (Funktion $v(t)$ wählen, einsetzen) oder Beschleunigung (noch einmal ableiten); Vertiefung $x(t)$ mit $t^3$: mittlere Geschwindigkeit zwischen zwei
       Zeiten (Verschiebung, dann durch die Zeitspanne; Sekante im Bild), momentane Geschwindigkeit (Tangente) oder Beschleunigung zu einer Zeit
       ($v(t)$, $a(t)$, einsetzen; gefragt $v(t_1)$ bzw. $a(t_1)$ mit Vorzeichen); Klausurniveau Umkehrpunkt (Bedingung $v = 0$ wählen, quadratische Gleichung, sinnvolle Lösung: die negative liegt vor
       dem Start bzw. die erste von zwei Umkehrungen; Zeit, Ort oder Weg mit Umkehr) oder größte Geschwindigkeit (Bedingung $a = 0$). „integrieren“:
       Grundlagen $v(t)$ linear mit Startort (Ort oder Strecke), Vertiefung $v(t)$ quadratisch, auch mit bekanntem Ort zu späterer Zeit (Konstante $C$
       bestimmen), Klausurniveau $a(t)$ linear mit $v_0$ und $x_0$ (zweimal integrieren). „messpunkte“: Tabelle mit Messwerten; Grundlagen drei Punkte
       einer gleichförmigen Bewegung (Steigung, Achsenabschnitt, Vorhersage), Vertiefung vier Punkte, auch gegen die Achse, mit Bewegungsgleichung (Ort
       oder Zeit vorhersagen), Klausurniveau Messpunkte der Geschwindigkeit bei gleichbleibender Beschleunigung, dann Ortsfunktion und Ort. Bild
       „Bewegung abspielen“ mit $x$-$t$-, $v$-$t$- und $a$-$t$-Diagramm, jetzt auch mit sich gleichmäßig ändernder Beschleunigung (Ruck: gekrümmte
       $v$-$t$-Kurve, schräges $a$-$t$-Diagramm), Tangente, Sekante zwischen zwei Zeiten, Umkehrpunkt und Messpunkten als Kreise. 13 Wissensfragen,
       33 Rechenfehler (dazu sechs aus 2a-1 bis 2b-2), 12 Denkfehler, fünf Lernkarten. Drehwinkel als Funktion der Zeit kommt mit den Drehbewegungen
       (Schritt 7), Funktionen als Vektor bei Bedarf mit den Würfen.
3. **Kräfte**
   - **3a:** Freikörperbild zum Antippen, Newtons Axiome, Kraft und Beschleunigung, Gewicht und Gravitation. Geteilt (20.11.2026):
     - **3a-1 (fertig, 20.11.2026):** Tätigkeit „Kräfte“ (Rosé, Id `phys-kraefte`) mit den Bausteinen „Freikörperbild“ (Id `freikoerper`) und
       „Newtons Axiome“ (Id `axiome`), nur geführt. „Freikörperbild antippen“ wie im Entwurf: Kräfte im Bild oder in der Liste an- und abwählen,
       einmal prüfen, dann je Kraft „richtig“, „gehört nicht dazu“ oder „vergessen“ mit Begründung bzw. „richtig weggelassen“; jede Zeile nennt,
       wer auf wen wirkt und wohin. 14 Szenen, auch gespiegelt: Grundlagen Buch auf dem Tisch (12 Situationen), Lampe am Kabel (7), Ball nach
       dem Wurf (5, vier Lagen auf der Bahn), Puck auf glattem Eis (6); Vertiefung schiefe Ebene (haftet, rutscht gleichförmig oder schneller),
       gezogene Kiste (waagrecht oder schräg), Klotz mit einer Stange an die Wand gedrückt, Lampe an zwei Seilen, danach „Resultierende Kraft“;
       Klausurniveau Kiste auf dem anfahrenden oder bremsenden Lkw, Stapel (unterer oder oberer Körper), Klotz und Gewichtsstück über eine Rolle
       (mit oder ohne Reibung), Aufzug (vier Fälle), Schlitten am Seil den Hang hinauf, bei Aufzug und Rolle zusätzlich „Kräfte vergleichen“.
       Falsche Kräfte: Gegenkraft auf die Unterlage, Kraft auf einen anderen Körper, Kraft ohne Berührung, Kraft in Bewegungsrichtung,
       Hangabtrieb zusätzlich, Normalkraft senkrecht nach oben, Gewichtskraft senkrecht zur Ebene, Reibung falsch herum oder ohne Grund,
       Trägheitskraft, Seilkraft nicht längs des Seils. Rechenart „Gegenkraft“ (3. Axiom) auf denselben Szenen, ab Vertiefung mit Betrag und
       Richtung. Bild „Freikörperbild“ (`ui/phys/ForceFigure.tsx`): Pfeile am Angriffspunkt, Länge im Verhältnis der Beträge, Namen weichen
       aus; beim Ergebnis das fertige Bild. 15 Wissensfragen, 27 Rechenfehler, 16 Denkfehler, vier Lernkarten.
     - **3a-2 (fertig, 20.11.2026):** Baustein „Kraft und Beschleunigung“ (Id `grundgesetz`) mit zwei Rechenarten aus 19 Situationen (Auto, Lkw,
       Linienbus, Straßenbahn, ICE, Güterzug, Radfahrerin, Motorrad, Flugzeug beim Start und bei der Landung, Gabelstapler, Lagerroboter,
       Einkaufswagen, Schlitten, Eishockeypuck, Fußball beim Elfmeter, Motorboot, Rennwagen, Laufkatze), alles auch frei. „kraft-beschleunigung“:
       Grundlagen in SI: Formel aus $F = m\,a$ wählen (nach Kraft, Masse oder Beschleunigung, Anfahren oder Bremsen), einsetzen; zwei Kräfte längs
       der Fahrt (Antrieb gegen Widerstand, zwei Personen oder Loks in dieselbe Richtung, Bremse und Widerstand) erst zur resultierenden Kraft, dann
       $a$. Vertiefung mit $\mathrm{km/h}$, Tonnen, Gramm und $\mathrm{kN}$: Beschleunigung aus Weg oder Zeit (Formel wählen, einsetzen), dann
       Antriebs- oder Bremskraft bzw. Masse; oder umgekehrt aus der Kraft $a$, dann Bremsweg, Bremszeit, Anfahrzeit oder Anfahrweg. Klausurniveau:
       Antrieb gegen Fahrwiderstand (Zeit oder Weg bis $v$), nötige Antriebskraft, Ausrollen, Bremsen mit Fahrwiderstand; je Ansatz in
       Fahrtrichtung, allgemein lösen, Grenzfall der allgemeinen Lösung prüfen, einsetzen. „kraft-faktor“ (Vertiefung eine Änderung, Klausurniveau
       zwei mit Schritt „Faktor“): Bremsweg mit $v_0^2$, Masse und $\frac{1}{F_\mathrm{B}}$, Bremszeit, Anfahrzeit, Beschleunigung. Bild „Kräfte längs
       der Fahrt“ (Freikörperbild mit den waagrechten Kräften im Verhältnis der Beträge, Pfeile für $v$ und $a$; im Ansatz und beim Ergebnis) und
       „Bewegung abspielen“. 8 Wissensfragen, 10 neue Rechenfehler (dazu 12 aus den Bewegungen und Einheiten und „resultierende Kraft null“ aus
       3a-1), 6 Denkfehler, vier Lernkarten. Die Tätigkeit „Kräfte“ hat jetzt den freien Modus (Freikörperbild und Axiome bleiben geführt).
     - **3a-3 (fertig, 26.11.2026, lokal ohne GitHub):** Baustein „Gewicht und Gravitation“ (Id `gravitation`) mit zwei Rechenarten, beide frei.
       „gewicht“: Grundlagen $F_\mathrm{G} = m\,g$ auf der Erde (Gewichtskraft oder Masse, Formel wählen, einsetzen) und Masse und Gewicht auf einem
       anderen Himmelskörper (erst „Masse dort“, dann die Gewichtskraft); Vertiefung Gewichtskraft von der Erde umrechnen (über die Masse, auch in kN),
       größte Masse beim Heben mit derselben Kraft (auch in t), $g$ mit Wägestück und Kraftmesser messen (auch in g); Klausurniveau $g$ aus einem
       Fallversuch ($g = \frac{2\,h}{t^2}$), dann Gewichtskraft oder Masse, Faktorfragen Steighöhe ($h \sim \frac{1}{g}$) und Fallzeit
       ($t \sim \frac{1}{\sqrt g}$). „gravitationsgesetz“: Grundlagen $F_\mathrm{G} = G\,\frac{m_1\,m_2}{r^2}$ mit 11 Paaren (Drehwaage, Personen,
       Schiffe, Lkw, Asteroiden, Erde und Mond, Sonne und Erde, Mensch auf der Erde = Gewichtskraft …) und zwei Kugeln mit freiem Abstand $d$ (erst
       $r = R_1 + d + R_2$ wählen); Vertiefung $g = G\,\frac{M}{R^2}$ für zwölf Himmelskörper (auch mit Gewichtskraft dort) und Kraft bzw. $g$ in der
       Höhe (ISS, Hubble, GPS, geostationär, Flugzeug, Mount Everest, Mond- und Marssonde; erst $r = R + h$ wählen, Anteil am Wert am Boden im
       Ergebnis); Klausurniveau Höhe für einen Bruchteil der Gewichtskraft ($r = R\,\sqrt k$, dann $h = r - R$), $g$ eines Planeten aus Vielfachen von
       Masse und Radius der Erde, Masse eines Himmelskörpers aus $g$ und $R$ („die Erde wiegen“). Bilder als Freikörperbild: „Masse bleibt, Gewicht
       ändert sich“ (derselbe Körper am Kraftmesser auf der Erde und am anderen Ort, Pfeile im Verhältnis der $g$-Werte) und „Abstand der
       Mittelpunkte“ (zwei Kugeln mit Maßlinien $r$, $R$, $h$ bzw. $d$, beide Gravitationskräfte gleich lang zueinander); das Bild erscheint jetzt
       auch im freien Modus nach „Richtig!“. 8 Wissensfragen, 12 neue Rechenfehler (dazu 10 aus „Kraft und Beschleunigung“, Einheiten und
       Bewegungen), 6 Denkfehler, fünf Lernkarten.
   - **3b:** Kräfte addieren und zerlegen, Seile und Rollen, Federn. Geteilt (27.11.2026):
     - **3b-1 (fertig, 27.11.2026, lokal ohne GitHub):** Baustein „Kräfte addieren und zerlegen“ (Id `zerlegen`) mit zwei Rechenarten, beide frei. „kraefte-addieren“: Grundlagen
       zwei Kräfte im rechten Winkel (Betrag mit Pythagoras oder Winkel $\gamma$ gegen $F_1$ mit $\arctan$; Eckpfosten, Schlepper, Umlenkrolle um
       $90^\circ$ …); Vertiefung zwei Kräfte unter dem Winkel $\varphi$ (Betrag mit $F_\mathrm{R} = \sqrt{F_1^2 + F_2^2 + 2\,F_1 F_2 \cos\varphi}$ oder
       Richtung über die Komponenten längs und quer zu $F_1$, auch über $90^\circ$ mit Quadrant); Klausurniveau drei Kräfte mit Winkeln gegen
       die $x$-Achse (Komponenten summieren, Betrag, Richtung mit Quadrant), dritte Kraft für das Gleichgewicht (Betrag und Richtung) und Kraft
       auf die Achse einer Umlenkrolle aus dem Ablenkwinkel. „kraefte-zerlegen“: Grundlagen Komponente einer schrägen Kraft (Winkel gegen die
       Waagerechte; Schlitten, Koffer, Rasenmäher, Treidelkahn …); Vertiefung Winkel gegen die Senkrechte und Last an zwei gleich geneigten
       Seilen ($2\,F_\mathrm{S} \sin\alpha = F_\mathrm{G}$, auch mit der Masse); Klausurniveau Last an zwei verschieden geneigten Seilen (beide
       Gleichgewichtsbedingungen, allgemein lösen, einsetzen) und Seil mit Durchhang (Winkel aus Durchhang und Spannweite, dann die
       Seilkraft). Neues Bild „Kräfteparallelogramm“ (Vektor-Bild wie in Mathe: Kräfte am gemeinsamen Punkt, gestrichelte Parallelen,
       Resultierende, Winkelbögen; „Abspielen“ hängt die Pfeile zum Krafteck hintereinander, „Typischen Fehler zeigen“ die Summe der
       Beträge), „Zerlegen“ (Kraft mit Komponenten und Winkel gegen die Waagerechte oder Senkrechte) und „Last an zwei Seilen“ (Lageplan mit
       Knoten, beim Ergebnis das geschlossene Krafteck zum Abspielen; beim Durchhang als Skizze, Durchhang überhöht). Gebaut mit Situationen
       wie geplant (Eckpfosten, Schlepper, Strommast, Federkraftmesser, Umlenkrolle, Boot vor Anker …; Schlitten, Koffer, Rasenmäher,
       Treidelkahn, Drachen …; Kran, Abspannseil, Schaukel …; Ampel, Lampe, Bild am Nagel, Hängematte, Zweistranggehänge, Seilbahn, zwei Krane;
       Hochseil, Slackline, Wäscheleine, Querseil), je mit Varianten der Gegenstände. Während der Aufgabe zeigen die Bilder nur das Gegebene
       (keine Resultierende, keine Seilkräfte, keine Komponenten), das Krafteck mit drei Kräften steht beim Ergebnis rechts neben den Kräften.
       Winkel als Ergebnis frei in Grad (Toleranz 0,3 % oder 0,1°, eine Richtung darf auch negativ eingetippt werden). 8 Wissensfragen,
       21 Rechenfehler (dazu Masse statt Gewicht, mal und geteilt verwechselt, Tonnen nicht umgerechnet aus 3a), 9 Denkfehler, fünf
       Lernkarten.
     - **3b-2 (fertig, 28.11.2026, lokal ohne GitHub):** Baustein „Seile und Rollen“ (Id `rollen`) mit zwei Rechenarten, beide frei.
       „koerper-rolle“: Grundlagen Körper auf dem glatten Tisch über eine Rolle mit hängendem Körper (Formel für $a$ wählen und einsetzen;
       Seilkraft $F_\mathrm{S} = m_1\,a$) und zwei Körper über einer Rolle ($a = \frac{m_2 - m_1}{m_1 + m_2}\,g$); Vertiefung Tisch mit Gleit-
       oder Rollreibung (erst $F_\mathrm{R}$, dann $a$), Seilkraft bei zwei Körpern über den Ansatz für den steigenden oder den sinkenden
       Körper, Fallzeit oder Geschwindigkeit nach der Höhe $h$ (mit $a$, nicht mit $g$); Klausurniveau je Körper ein Ansatz, allgemein
       lösen, Grenzfall prüfen, einsetzen (Seilkraft auf dem Tisch mit Reibung, Seilkraft bei zwei Körpern mit Grenzfall „gleich schwer“
       oder „einer viel schwerer“, nötige Masse für eine Beschleunigung) und „Läuft er los?“ (größte Haftreibung, Entscheidung, dann
       Gleitreibung oder Haftreibung so groß wie der Zug). „seilkette“: Grundlagen Beschleunigung einer Kette aus zwei oder drei Körpern und
       Kraft im Seil (Masse dahinter); Vertiefung mit gleicher Reibungszahl für alle und Seilkraft als Anteil der Zugkraft (Reibungszahl
       fällt heraus); Klausurniveau größte Zugkraft und größte Beschleunigung, wenn ein Seil nur $F_\mathrm{S,max}$ hält (welches Seil
       reißt zuerst, Ansatz hinter dem Schnitt, Grenzfall). Situationen: Labortisch, Fahrbahn, Luftkissenbahn, Werkbank, Gletscherspalte,
       Lore am Schacht, Maschinentisch, Gerüst; Fallmaschine, Lastenaufzug, Brunnen, Bühne, Lagerhalle, Gerüst; Schlitten, Baumstämme,
       Experimentierwagen, Rollbretter, Rodel am Schneemobil, Lastkähne, je mit Varianten der Gegenstände. Neues Bild „Körper über eine
       Rolle“ als Freikörperbild mit „Abspielen“ (Tisch, zwei Körper, Kette): in den Schritten nur die Gewichtskräfte bzw. die Zugkraft,
       beim Ergebnis alle Kräfte im Verhältnis der Beträge, Pfeile für $a$; „Abspielen“ lässt die Körper gleichmäßig beschleunigt
       loslaufen (Seile werden länger oder kürzer), darunter $t$, $v$, $s$ und ein Regler; ohne Abspielen beim Haften. 8 Wissensfragen,
       25 Rechenfehler (dazu sieben aus Einheiten, Bewegungen und Kräften), 13 Denkfehler, vier Lernkarten.
     - **3b-3 (fertig, 29.11.2026, lokal ohne GitHub):** Baustein „Federn“ (Id `federn`) mit zwei Rechenarten, beide frei. „feder“:
       Grundlagen $F_\mathrm{F} = D\,x$ nach Kraft, Auslenkung oder Federkonstante (Formel wählen, einsetzen; $D$ auch in $\mathrm{N/cm}$ und
       $\mathrm{N/mm}$, Auslenkung in cm oder mm); Vertiefung Last mit Masse (erst $F_\mathrm{G}$), Länge der Feder gedehnt oder
       zusammengedrückt und Federkonstante aus zwei Längen, Kennlinie ablesen (Steigung am Punkt $P$, dann Kraft oder Auslenkung außerhalb
       des Bilds), Gummiband oder Feder an beiden Enden gezogen bzw. an der Wand („Mit welcher Kraft ist sie gespannt?“); Klausurniveau
       Messreihe als Tabelle ($D$ aus zwei Zeilen, Länge ohne Last, Vorhersage von Länge oder Kraft; Kennlinie mit $l_0$ beim Ergebnis),
       Kraftmesser zwischen zwei Lasten über Rollen (zeigt $m\,g$), Kennlinien zweier Federn ablesen und parallel bzw. in Reihe
       kombinieren. „ersatzfeder“: Grundlagen $D_\mathrm{ges}$ parallel bzw. in Reihe, zwei gleiche Federn; Vertiefung parallele Federn mit
       Last (Auslenkung oder Kraft der Feder 1: die härtere trägt mehr), Federn in Reihe mit Last (ganze Auslenkung oder die einer Feder),
       $n$ gleiche Federn (Maschine, Matratze, Federkette); Klausurniveau gemischte Anordnung (zwei parallele an einer dritten, Auto mit
       Feder und Reifen in Reihe an vier Rädern), Feder in zwei oder drei Stücke schneiden (alle nebeneinander oder eines allein),
       zweite Feder in Reihe auslegen (Ansatz, allgemein lösen, Grenzfall, einsetzen). Situationen: Labor, Kraftmesser, Marktwaage,
       Küchen- und Personenwaage, Kranwaage, Sattel, Fahrwerk, Ventil, Kugelschreiber, Spielzeugkanone, Trampolin, Garagentor; Babyhopser,
       Lampe am Gummiband, Anhänger, Federgabel, Maschinenfuß, Bürostuhl, Rad; Gummiband, Expander, Tauziehen, Hundeleine; Turnhalle,
       Gerüst, Werkstatt, je mit Varianten der Wörter. Neues Bild „Ersatzfeder“ als Freikörperbild: in den Schritten die entspannten
       Federn mit Namen und die Last bzw. die ziehende Kraft, beim Ergebnis gedehnt mit Federkräften im Verhältnis (parallel trägt die
       härtere mehr), Maßlinien $x$ und $x_1$, $x_2$, rechts die Ersatzfeder mit derselben Last, die genauso weit sinkt; „Last anhängen“
       (Kraft und Auslenkung wachsen gleichmäßig, Anzeige $F$ und $x$, Regler „Last verschieben“). Dazu Feder waagerecht an beiden Enden
       bzw. an der Wand und Kraftmesser zwischen zwei Rollen; Kennlinie als Diagramm mit Namen der Achsen. 10 Wissensfragen, 21 Rechenfehler
       (dazu Masse statt Gewicht, Gramm als Kilogramm, $m\,g$ mal und geteilt verwechselt, Grenzfall), 17 Denkfehler, vier Lernkarten.
   - **3c:** schiefe Ebene und Reibung mit dem Neigungsregler. Geteilt (29.11.2026):
     - **3c-1 (fertig, 29.11.2026, lokal ohne GitHub):** Baustein „Schiefe Ebene“ (Id `ebene`) mit zwei Rechenarten, beide frei.
       „hangabtrieb“ (ohne Reibung): Grundlagen Hangabtrieb $F_\mathrm{H} = m\,g\sin\alpha$ oder Normalkraft $F_\mathrm{N} = m\,g\cos\alpha$
       (Formel wählen, einsetzen), Kraft längs der Ebene zum Festhalten, gleichförmigen Hinaufziehen oder Hinablassen; Vertiefung Neigung aus
       Höhe und Länge ($\sin\alpha = \frac{h}{l}$), Höhe und waagerechter Strecke ($\tan\alpha = \frac{h}{b}$) oder Steigung in Prozent, dann
       die Kraft; steilste Neigung, die ein Seil noch hält; glatte Ebene hinab ($a = g\sin\alpha$, dann Zeit oder Geschwindigkeit);
       Klausurniveau Ansatz längs der Ebene, allgemein lösen, Grenzfall, einsetzen: Hinaufziehen mit $a$ (auch aus $v$ und $s$), waagerechte
       Kraft hält den Körper ($F = m\,g\tan\alpha$, Normalkraft $\frac{m\,g}{\cos\alpha}$), Hinaufrollen (Strecke oder Höhe, die Höhe hängt
       nicht vom Winkel ab). „rutschen“ (mit Reibung): Grundlagen Grenzwinkel $\tan\alpha_\mathrm{grenz} = \mu_\mathrm{H}$ bzw.
       Haftreibungszahl aus dem Grenzwinkel, Haftreibung auf einen ruhenden Körper; Vertiefung Beschleunigung beim Gleiten
       ($a = g\,(\sin\alpha - \mu_\mathrm{G}\cos\alpha)$), „Rutscht er los?“ mit der Reibungskraft (haftet oder gleitet), Zeit oder
       Geschwindigkeit nach einer Strecke; Klausurniveau Hinaufziehen mit Gleitreibung (gleichförmig oder beschleunigt), angestoßen hinauf
       (Weg bis zum Stillstand, beim Ergebnis, ob er zurückrutscht), Gleitreibungszahl aus einer Messung. Situationen: Laderampe, Brett im
       Labor, Dach, Paketrutsche, Schlittenhang, Kipper, Auffahrrampe, Bergstraße, Standseilbahn, Slipanlage, Rollstuhlrampe, je mit
       Varianten der Gegenstände. Neues Bild „Schiefe Ebene“ als Freikörperbild: Keil mit Winkel, in den Schritten nur Körper und
       $F_\mathrm{G}$ (bei Maßen die Maßlinien), beim Ergebnis alle Kräfte im Verhältnis, die Komponenten von $F_\mathrm{G}$ gestrichelt;
       Regler „Neigung verändern“ (Bild und Anzeige zu jedem Winkel neu, bis zum Grenzwinkel haftet der Körper, darüber rutscht er,
       „Loslassen“). 10 Wissensfragen, 16 Rechenfehler (dazu Masse statt Gewicht, Masse nicht in kg, Grenzfall, Bogenmaß, ganze Kraft statt
       Komponente, drei aus den Bewegungen und sechs zur Reibung aus „Seile und Rollen“), 16 Denkfehler (dazu zwei aus 3a-1), vier Lernkarten.
     - **3c-2 (fertig, 30.11.2026, lokal ohne GitHub):** Baustein „Reibung“ (Id `reibung`) mit zwei Rechenarten, beide frei.
       „reibungskraft“ (waagerechte Unterlage): Grundlagen Kraft zum gleichförmigen Ziehen ($F = \mu_\mathrm{G}\,m\,g$, beim Wagen
       $\mu_\mathrm{R}\,m\,g$), Kraft beim Losreißen ($\mu_\mathrm{H}\,m\,g$), Reibungszahl aus zwei Anzeigen eines Kraftmessers (kurz vor dem
       Losrutschen $F_1$, beim Gleiten $F_2$); Vertiefung Reibung bei wachsender Zugkraft (größte Haftreibung, „Rutscht er los?“ mit zwei „Ja“
       und zwei „Nein“, Reibungskraft: haftet so groß wie der Zug, gleitet $\mu_\mathrm{G}\,F_\mathrm{N}$), Beschleunigung beim Ziehen,
       Ausgleiten bis zum Stillstand (Verzögerung $\mu_\mathrm{G}\,g$, dann Weg oder Zeit; Puck, Curlingstein, Buch, Paket, Rodel, Skifahrer in
       km/h), beladener Wagen (Normalkraft aus Wagen und Ladung, dann $\mu_\mathrm{R}\,F_\mathrm{N}$); Klausurniveau Beschleunigung beim Losreißen
       (Ansatz, allgemein $a = (\mu_\mathrm{H} - \mu_\mathrm{G})\,g$, Grenzfall, einsetzen), Messung als Diagramm in der Aufgabe (Werte auf dem
       Gitter ablesen, dann $\mu_\mathrm{H}$, $\mu_\mathrm{G}$ oder die Beschleunigung gleich nach dem Losreißen), Bremsweg mit und ohne ABS
       (rollende Räder haften: $\mu_\mathrm{H}\,g$, blockierte gleiten: $\mu_\mathrm{G}\,g$; Unterschied allgemein, Grenzfall, einsetzen).
       „schraeg“ (Kraft unter $\beta$ gegen die Waagerechte, am Seil nach oben gezogen oder mit Stange, Stiel oder Schiebestange von oben
       gedrückt): Grundlagen Normalkraft $m\,g \mp F\sin\beta$ bzw. Gleitreibung $\mu_\mathrm{G}\,(m\,g \mp F\sin\beta)$; Vertiefung
       Beschleunigung (Normalkraft, Gleitreibung, $a$ mit $F\cos\beta$), „Rutscht er los?“ ($F\cos\beta$ gegen $\mu_\mathrm{H}\,F_\mathrm{N}$);
       Klausurniveau Kraft für gleichförmiges Gleiten (Ansatz, $F = \frac{\mu_\mathrm{G}\,m\,g}{\cos\beta \pm \mu_\mathrm{G}\sin\beta}$, Grenzfall
       $\beta = 0$, einsetzen) und günstigster Zugwinkel ($\tan\beta = \mu_\mathrm{G}$, dann Winkel oder kleinste Kraft). Situationen: Lager,
       Praktikum mit Kraftmesser, Werkbank, Möbel auf Parkett, Maschine mit Seilwinde (Tonnen, kN), Lastschlitten, Eis, Palette, Gummimatte
       ($\mu > 1$), Buch auf dem Tisch; Rollwagen, Bollerwagen, Einkaufswagen, Güterwagen, liegengebliebenes Auto, Gepäckwagen; Schlitten,
       Kiste am Gurt, Sack, Reifen, Baumstamm, Kiste mit Besenstiel, Schneeschieber, Schiebeschlitten, je mit Varianten der Gegenstände. Neues
       Bild „Reibungskraft gegen Zugkraft“ (`phys/friction.ts`): oben das Freikörperbild (Kiste oder Wagen, Seil bzw. Stange mit Winkelbogen,
       $F_\mathrm{G}$, $F_\mathrm{N}$, Reibung und $F$ im Verhältnis), darunter das Diagramm der Reibungskraft über der Kraft $F$ (schräg bis
       $F_\mathrm{RH,max}$, gestrichelter Sprung auf die Gleitreibung, Punkt zur Kraft des Reglers), Anzeige, Regler „Kraft verändern“ (von
       $0$ bis gut über die Kraft beim Losreißen), „Kraft langsam steigern“ (3,5 s, bei „Bewegung reduzieren“ sofort am Ende), „Zurück auf …“.
       Der Regler steht bei Aufgaben, in denen der Körper aus der Ruhe gezogen wird; gleichförmiges Gleiten, Ausgleiten und Bremsen zeigen das
       fertige Bild mit Pfeilen für $v$ und $a$. In den Schritten nur das Gegebene ($F_\mathrm{G}$, die Kraft nur, wenn sie im Text steht).
       13 Wissensfragen, 15 Rechenfehler (dazu 16 aus Seilen und Rollen, Zerlegen, Bewegungen und Kraft und Beschleunigung), 21 Denkfehler
       (dazu „Normalkraft immer gleich der Gewichtskraft“), vier Lernkarten.
   - **3d:** Aufzug und Trägheitskräfte, Kreisbewegung. Geteilt (01.12.2026):
     - **3d-1 (fertig, 01.12.2026, lokal ohne GitHub):** Baustein „Aufzug und Trägheitskräfte“ (Id `aufzug`) mit zwei Rechenarten, beide
       frei. „aufzug“: Grundlagen Normalkraft auf der Personenwaage, Anzeige der Waage in kg ($m_\mathrm{A} = \frac{F_\mathrm{N}}{g}$) und
       Seilkraft der Kabine (auch in t und kN), je zuerst „Wohin zeigt die Beschleunigung?“ (anfahren oder bremsen, nach oben oder
       unten), dann $m\,(g \pm a)$ wählen, einsetzen; Vertiefung Beschleunigung aus der Anzeige der Waage, Normalkraft nach dem Anfahren
       aus $v$ und $t$ bzw. beim Bremsen aus $v$ und $s$ (schnelle Aufzüge in km/h); Klausurniveau Aufzug mit Gegengewicht ohne Motor
       (allgemein $a = \frac{m_\mathrm{G} - m_\mathrm{K}}{m_\mathrm{G} + m_\mathrm{K}}\,g$, Grenzfall, dann die Normalkraft auf die Person),
       größte Beschleunigung am Seil beim Heben oder beim Abbremsen der Abwärtsfahrt ($a = \frac{F_\mathrm{max}}{m} - g$, Grenzfall) und
       Fangvorrichtung (Vielfaches der Gewichtskraft $n = 1 + \frac{v^2}{2\,g\,s}$, Grenzfall). „traegheit“ (waagerecht beschleunigte
       Fahrzeuge): Grundlagen Trägheitskraft auf einen Fahrgast oder Gegenstand (Richtung gegen die Beschleunigung, Betrag $m\,a$) und
       Beschleunigung aus der Kraft von Lehne, Gurt oder Netz; Vertiefung Lot im Fahrzeug ($\tan\varphi = \frac{a}{g}$ bzw. $a$ aus dem
       Winkel) und Ladung auf der Ladefläche (größte Beschleunigung $\mu_\mathrm{H}\,g$, „Rutscht sie?“ mit zwei „Ja“ und zwei „Nein“,
       Reibungskraft); Klausurniveau kürzester Bremsweg mit loser Ladung (Ansatz, allgemein, Grenzfall „doppelte Masse“, einsetzen in
       km/h) und Fadenkraft eines Lots ($a$ aus $v$ und $t$, Ansatz in beiden Richtungen, $F_\mathrm{S} = m\,\sqrt{g^2 + a^2}$, Grenzfall).
       Situationen: acht Gebäude, sieben Personen, Prüferinnen und Prüfer; Lastenaufzug, Förderkorb, Bauaufzug, Bettenaufzug,
       Autoaufzug, Hubpodium; Kran, Hubschrauber, Seilwinde, Fördermaschine, Kranwagen, Kettenzug; Bus, Straßenbahn, Auto, Zug,
       Achterbahn, Flugzeug, Rennwagen; Lampe, Duftbaum, Kugel, Haltegriff, Werkzeugbeutel, Lot; Lkw, Pick-up, Transporter, Anhänger,
       Gabelstapler, Kombi, je mit Varianten. Neues Bild „Aufzug und Trägheitskraft“ (`phys/inertia.ts`): Person auf der Waage in der
       Kabine im Schacht mit Seil über zwei Rollen und Gegengewicht (Anzeige der Waage im Bild), Kabine samt Ladung am Seil, Lot im
       Wagen, Kiste auf der Ladefläche, Fahrgast im Wagen, Last am Seil; Kräfte im Verhältnis der Beträge, Pfeile für $v$ und $a$; Knöpfe „Von außen“ (nur
       echte Kräfte, ihre Summe ist $m\,a$) und „Im Aufzug“ bzw. „Im Wagen“, „Im Fahrzeug“, „Mitbewegt“ (dazu die Trägheitskraft
       gestrichelt, alles hebt sich auf), Regler „Beschleunigung verändern“ (im Aufzug bis zum freien Fall: Waage zeigt $0$), im Aufzug
       „Fahrt abspielen“ (anfahren 2 s, gleichförmig 1,6 s, bremsen 2 s; die Kabine fährt im Schacht, Kräfte und Anzeige folgen; bei
       „Bewegung reduzieren“ gleich am Ende). In den Schritten nur das Gegebene (Körper und $F_\mathrm{G}$, das Lot hängt senkrecht).
       12 Wissensfragen, 16 Rechenfehler (dazu 24 aus Einheiten, Bewegungen, Kraft und Beschleunigung, Zerlegen, Seile und Rollen und
       Reibung), 12 Denkfehler (dazu fünf aus 3a-1), vier Lernkarten.
     - **3d-2 (fertig, 02.12.2026, lokal ohne GitHub):** Baustein „Kreisbewegung“ (Id `kreis`) mit zwei Rechenarten, beide frei, ohne
       Winkelgeschwindigkeit (kommt mit Schritt 7), mit Umlaufzeit und Drehzahl über den Umfang. „zentripetal“: Grundlagen Richtung und
       Betrag der Zentripetalbeschleunigung, „Welche Kraft hält … auf der Kreisbahn?“ (Schnur, Draht, Haftreibung, Schienen, Sitz, Wand) und
       die Zentripetalkraft; Vertiefung Bahngeschwindigkeit aus Umlaufzeit oder Drehzahl (auch mit Durchmesser), dann Beschleunigung oder
       Kraft, größte Geschwindigkeit an einer Schnur, Faktorfragen (Geschwindigkeit, Radius bei gleichem Tempo, Radius bei gleicher
       Umlaufzeit); Klausurniveau kürzeste Umlaufzeit, bevor die Schnur reißt (Ansatz, allgemein, Grenzfall, einsetzen), und die Kraft auf
       eine Person im Karussell, im Rotor oder in der Trainingszentrifuge mitbewegt betrachtet (Zentrifugalkraft als Trägheitskraft, keine
       Gegenkraft). „kurve“ (Haftreibung liefert die Kraft zur Mitte): Grundlagen Zentrifugalkraft auf einen Fahrgast und Haftreibung in
       der Kurve; Vertiefung größte Geschwindigkeit in km/h, kleinster Radius, nötige Haftreibungszahl; Klausurniveau Körper auf der
       Drehscheibe (größte Drehzahl in U/min oder größter Abstand) und dieselbe Kurve bei Nässe, Schnee oder Glatteis, je mit Ansatz,
       allgemeiner Lösung und Grenzfall. Situationen: Hammerwurf, Kugel an der Schnur, Fesselflug, Schleuder, Kreisverkehr, Radfahrerin,
       Gleisbogen, Karussell, Salatschleuder, Laborzentrifuge (alle mit senkrechter Achse); sechs Fahrzeuge auf bis zu vier Fahrbahnen;
       Drehscheibe im Praktikum, Töpferscheibe, Kinderkarussell, Rundtisch. Neues Bild „Kreisbewegung“ (`phys/circular.ts`, von oben): Kreisbahn mit Radius, Körper an
       der Schnur, Auto auf der Fahrbahn oder Körper auf der Drehscheibe; in den Schritten nur das Gegebene, beim Ergebnis die Kraft zur
       Mitte und $a_r$, Knöpfe „Von außen“ und „Mitbewegt“ (dazu die Zentrifugalkraft gestrichelt, Summe $0$), Regler „Geschwindigkeit
       verändern“ (über der Grenze reißt die Schnur bzw. reicht die Haftreibung nicht), „Abspielen“ (ein Umlauf; reicht die Kraft nicht,
       beginnt die Bewegung tangential, nicht nach außen: an der gerissenen Schnur geradeaus, beim Rutschen auf einem schwach
       gekrümmten Bogen, den die Gleitreibung noch biegt; bei „Bewegung reduzieren“ gleich am Ende). 12 Wissensfragen, 15
       Rechenfehler (dazu neun aus Einheiten, Bewegungen, Kraft und Beschleunigung, Seile und Rollen und Reibung), 13 Denkfehler (dazu
       einer aus 3a-1), vier Lernkarten. Damit ist Schritt 3 („Kräfte“) fertig.
     - **Nachtrag Gravitation (fertig, 18.12.2026; vorgemerkt am 17.12.2026):** Während der Sperre
       wurde 3a-3 auf GitHub ein zweites Mal gebaut (Merge von #245, `a13d590`, in der Geschichte von `main` erreichbar); es gilt
       die Fassung vom PC (Entscheidung des Nutzers beim Rückweg zu GitHub). Aus der GitHub-Fassung fehlen am PC vier Rechenfehler,
       die dazukommen sollen, je mit Katalogbeispiel, eigenem Text und Platz auf einer Lernkarte: Durchmesser statt Radius in
       das Gravitationsgesetz eingesetzt (GitHub: `phys-grav-durchmesser`), Gewichtskraft unverändert übernommen, obwohl sich
       Ort oder Körper ändert (`phys-grav-gewicht-gleich`), Verhältnis falsch herum gebildet (`phys-grav-verhaeltnis-kehrwert`),
       Masse des Körpers in g stehen gelassen (`phys-grav-m-nicht-gekuerzt`). Was die PC-Fassung schon unter anderem Namen hat, nicht doppelt anlegen.
       **Gebaut:** „Durchmesser statt Radius“ bei zwei Kugeln (Grundlagen, Durchmesser $D_1$, $D_2$ statt Radien, etwa jede dritte Aufgabe;
       Abstand $r = \frac{D_1}{2} + d + \frac{D_2}{2}$) und bei $g$ eines Himmelskörpers (Vertiefung, Durchmesser $D$, etwa jede dritte
       Aufgabe); „Gewichtskraft unverändert übernommen“ beim Umrechnen von der Erde auf einen anderen Ort (vorher hieß dieselbe falsche Antwort
       „mit $g$ der Erde gerechnet“); „Masse in $g$ stehen gelassen“ ($g = G\,\frac{m\,M}{R^2}$) bei $g$ eines Himmelskörpers mit
       Gewichtskraft (nur dort ist $m$ gegeben). „Verhältnis falsch herum“ gab es schon als `phys-bew-faktor-kehrwert` (gleiche Werte beim
       Umrechnen, Heben und in den Faktorfragen, Text „Faktor falsch herum angewendet“), darum nicht doppelt. Je Fehler eigener Text, Platz
       auf einer Lernkarte und Prüfung des Werts im Test.
4. **Diagramme**
   - **4a:** Steigung und Fläche, Sekante und Tangente (Bild zum Verschieben). Geteilt in zwei Schritte (Entscheidung vom 04.12.2026):
     - **4a-1 (fertig, 04.12.2026, lokal ohne GitHub):** neue Tätigkeit „Diagramme“ (Id `phys-diagramme`, Ton `sky`, Gebiet Kinematik)
       mit dem Baustein „Steigung und Fläche“ (Id `steigung-flaeche`) und zwei Rechenarten, beide frei. Die Diagramme sind Streckenzüge
       mit Ecken auf dem Gitter, alle Angaben liest man ab. „steigung“: Grundlagen Geschwindigkeit aus einer Geraden im $x$-$t$-Diagramm
       und Beschleunigung aus einer Geraden im $v$-$t$-Diagramm (Formel, ablesen, einsetzen); Vertiefung ein Abschnitt eines Streckenzugs
       aus drei Stücken mit Steigungsdreieck ($v$ in km/h aus km und min, $a$ in m/s² aus km/h und s, auch fallende Abschnitte und
       Stillstand); Klausurniveau „er fährt nach dem Diagramm so weiter“ (wann erreicht er einen Ort, wann steht er), mit Ansatz.
       „flaeche“: Grundlagen Dreieck und Rechteck unter $v(t)$, Rechteck unter $a(t)$ ($\Delta v$); Vertiefung ganze Fahrt in Teilflächen,
       mittlere Geschwindigkeit (Verschiebung durch Zeit, nicht Mittel der Werte), Endgeschwindigkeit aus einem $a$-$t$-Diagramm mit
       Anfangsgeschwindigkeit (auch Flächen unter der Achse); Klausurniveau Bewegung mit Umkehr (Fläche unter der Achse zählt negativ:
       Verschiebung, Weg, Ort am Ende) und „nach welcher Zeit ist eine Strecke geschafft“ (Ansatz über das Diagramm hinaus). Situationen:
       18 Körper von Radfahrerin bis Rangierlok, je mit passenden Einheiten (m und s, km und min, km/h und s). Neues Bild „Diagramm zum
       Verschieben“ (`phys/diagram.ts`, `ui/phys/DiagramFigure.tsx`) beim Ergebnis, frei nach „Richtig!“ und im Lösungsweg, auf Lernkarten:
       Regler „Zeit verschieben“; bei der Steigung wandert ein Steigungsdreieck mit dem Abschnitt unter dem Regler, die Anzeige rechnet
       $\frac{\Delta x}{\Delta t}$ bzw. $\frac{\Delta v}{\Delta t}$; bei der Fläche füllt sie sich bis zum Regler (über der Achse blau,
       darunter violett), Anzeige der Fläche bis dahin (dazu Weg und Ort, wo die Aufgabe danach fragt), Knopf „Fläche füllen“ (2,5 s; bei
       „Bewegung reduzieren“ gleich am Ende). In den Schritten nur das Diagramm ohne Dreieck und Fläche, Lösungen „über das Diagramm
       hinaus“ liegen außerhalb des gezeigten Ausschnitts. 12 Wissensfragen, 15 Rechenfehler, 17 Denkfehler, vier Lernkarten.
     - **4a-2 (fertig, 07.12.2026, lokal ohne GitHub):** zweiter Baustein „Sekante und Tangente“ (Id `sekante-tangente`) mit zwei
       Rechenarten, beide frei. Die Kurven sind Parabeln (gleichmäßig beschleunigt bzw. gleichmäßig wachsende oder sinkende
       Beschleunigung) oder Sättigungskurven (Anfahren, die Beschleunigung wird kleiner); Punkte zum Ablesen liegen auf Gitterpunkten,
       ebenso zwei Punkte auf jeder eingezeichneten Tangente. „sekante“: Grundlagen mittlere Geschwindigkeit bzw. Beschleunigung zwischen
       zwei Zeitpunkten (Formel, ablesen); Vertiefung mit Umkehr (Vorzeichen, Weg statt Verschiebung) bzw. Achsen in km und min bzw. km/h
       und s; Klausurniveau „wann ist die Tangente parallel zur Sekante“ (gleichmäßig: in der Mitte der Zeitspanne) und „Geschwindigkeit
       am Ende aus der mittleren“ (aus dem Stand bzw. bis zum Stillstand das Doppelte). „tangente“: Grundlagen Steigung einer
       eingezeichneten Tangente ($v$ an $x(t)$, $a$ an $v(t)$); Vertiefung „welche von drei Geraden ist die Tangente“ (Sekante, Tangente
       an einer anderen Stelle, Gerade zum Ursprung) und Tangente nach der Umkehr; Klausurniveau Beschleunigung aus zwei Tangenten und
       Anfahrbeschleunigung aus der Tangente bei $t = 0$ (umrechnen). Neues Bild „Sekante wird zur Tangente“ (`phys/secant.ts`,
       `ui/phys/SecantFigure.tsx`) beim Ergebnis, frei nach „Richtig!“ und im Lösungsweg, auf Lernkarten: Regler „Punkt Q verschieben“
       bzw. „Berührpunkt verschieben“, Knopf „Q an P heranführen“ (die Sekante dreht sich zur Tangente) bzw. „Tangente wandern lassen“
       (parallel zur Sekante nur im Moment mit dem mittleren Wert), bei „Bewegung reduzieren“ gleich am Ende. 12 Wissensfragen,
       7 Rechenfehler, 10 Denkfehler, vier Lernkarten.
   - **4b:** Diagramme umwandeln, Situation zuordnen, Messwerte auswerten.
5. **Würfe**
   - **5a:** waagerecht und schief bei gleicher Höhe, Verständnisfragen; Bild „Wurf abspielen“ mit Winkelregler.
   - **5b:** andere Landehöhe, Ziel und Hindernis, vier Diagramme.
6. **Klausurmodus Physik**
   - **6a:** Klausur-Karte, Klausur-Überblick (alle zehn Bausteine, fehlende als „kommt noch“), Klausuraufgaben
     „Einheiten und Messwerte“, „Bewegung geradeaus“, „Kräfte“ und „Wurf“ (mit Skizze und Diagrammen), Auswertung mit
     Folgefehlern und „knapp daneben“.
   - **6b:** Wiederholung der Klausuraufgaben und „Physik mischen“.
7. **Drehbewegungen**
   - **7a:** Bogenmaß, $\omega$, Drehzahl, beschleunigte Drehung, Bahngrößen; Bild Kreis zum Abspielen.
   - **7b:** Zahnräder, Vektorform, Drehung und Fall gekoppelt; Klausuraufgabe „Drehbewegung“.
   - **7c:** Probeklausur „Kinematik und Kräfte“ (45 Minuten, 50 Punkte) mit Deckblatt, Uhr, Auswertung und Verlauf.
8. **Impuls und Stöße:** Impuls, Impulserhaltung, Kraftstoß, Richtungswechsel; Klausuraufgabe „Impuls und Kraftstoß“;
   Probeklausur „Kinematik und Dynamik“ (90 Minuten). Stöße (Folien seit 20.11.2026 da).
9. **Arbeit und Energie** (Folien seit 20.11.2026 da), mit Klausuraufgabe.
10. **Drehung starrer Körper** (Folien zu Drehmoment und Trägheitsmoment seit 20.11.2026 da), mit Klausuraufgabe.
11. **Schwingungen** (Folien nötig), mit Klausuraufgabe.
12. **Ganze Probeklausur** (90 Minuten, 100 Punkte) mit allen Bausteinen.
13. **Abschluss:** Prüfung aus drei Blickwinkeln (Physik an vielen erzeugten Aufgaben mit eigener Rechnung, Regeln und
    Texte, Oberfläche), Doku, ROADMAP.

In Spur B kommen Chemie N3 und N4 dazwischen, sobald die Skripte zu Säure-Base und Redox da sind (Chemie Teil 2 im
Januar).

## Katalog der typischen Fehler (erste Liste)

Aus [PHYSIK.md](PHYSIK.md), je Tätigkeit. Jede Fehlerregel bekommt Katalogbeispiel, Text und Karte, sobald ihre Tätigkeit
gebaut wird; der Katalog wächst hier mit jedem Schritt (wie bei Chemie in [PLAN-M4.md](PLAN-M4.md)).

- **Einheiten und Messwerte:** Faktor falsch herum (mal 3,6 statt geteilt); Zwischeneinheit vergessen; Faktor bei
  Flächen und Volumen nicht potenziert; Zeitfaktor bei quadrierter Zeit nur einmal; $2\pi$ vergessen; Vorsatz um $10^3$
  daneben (µ und m); Quadrat am Meter vergessen (J, W); 273 statt 273,15; Faktor $\frac95$ oder 32 an der falschen
  Stelle; führende Nullen als signifikant gezählt; Nachkommastellen statt signifikanter Stellen; zu früh gerundet; durch
  $n$ statt $n - 1$ geteilt; Wurzel vergessen; Beträge der Verschiebungen addiert; Winkel gegen die falsche Achse.
  Seit Schritt 1a-1 als Fehlerregeln mit Katalogbeispiel (`phys/einheiten.test.ts`), Text und Karte:
  | Regel | Name | Katalogbeispiel |
  | --- | --- | --- |
  | `phys-faktor-falsch-herum` | Umrechnungsfaktor falsch herum | $72\,\mathrm{km/h}$ mal $\frac{1\,\mathrm{km}}{1000\,\mathrm{m}}$ |
  | `phys-faktor-nicht-potenziert` | Faktor nicht potenziert | $2{,}5\,\mathrm{cm^2} \cdot \frac{1\,\mathrm{m}}{100\,\mathrm{cm}} = 0{,}025\,\mathrm{m^2}$ |
  | `phys-zwischeneinheit` | Stunde nur in Minuten umgerechnet | $2{,}5\,\mathrm{h}$ mit $1\,\mathrm{h} = 60\,\mathrm{s}$: $150\,\mathrm{s}$ |
  | `phys-zeit-dezimal` | Zeit wie im Zehnersystem | $45\,\mathrm{min}$ mit $1\,\mathrm{h} = 100\,\mathrm{min}$: $0{,}45\,\mathrm{h}$ |
  | `phys-2pi-vergessen` | eine Umdrehung als $1\,\mathrm{rad}$ | $3000\,\mathrm{U/min}$: $50\,\mathrm{rad/s}$ |
  | `phys-grad-statt-rad` | Grad und Radiant verwechselt | $3000\,\mathrm{U/min}$: $1{,}8 \cdot 10^{4}\,\mathrm{rad/s}$ |
  | `phys-vorsatz-falsch` | Vorsatz falsch übersetzt | $72\,\mathrm{km/h}$ mit $1\,\mathrm{km} = 100\,\mathrm{m}$: $2\,\mathrm{m/s}$ |
  | `phys-faktor-vergessen` | einen Faktor der Kette vergessen | $72\,\mathrm{km/h}$ nur mit den Kilometern: $7{,}2 \cdot 10^{4}$ |
  | `phys-liter` | Liter verwechselt | $3000\,\mathrm{L}$ mit $1\,\mathrm{m^3} = 10^{6}\,\mathrm{L}$: $3 \cdot 10^{-3}\,\mathrm{m^3}$ |
  | `phys-vorsatz-vorzeichen` | Hochzahl mit falschem Vorzeichen | $550\,\mathrm{nm} = 5{,}5 \cdot 10^{11}\,\mathrm{m}$ |
  | `phys-vorsatz-nachbar` | benachbarter Vorsatz | $3{,}3\,\mathrm{ns}$ mit $10^{-6}$: $3{,}3 \cdot 10^{-6}\,\mathrm{s}$ |
  | `phys-gross-klein` | M und m verwechselt | $75\,\mathrm{mW} = 7{,}5 \cdot 10^{7}\,\mathrm{W}$ |
  | `phys-vorsatz-richtung` | Vorsatz falsch herum gewechselt | $3{,}3\,\mathrm{ns} = 3{,}3 \cdot 10^{-3}\,\mathrm{ps}$ |
  | `phys-potenz-addiert` | Hochzahlen beim Teilen addiert | $f = \frac{1}{2{,}5\,\mathrm{ms}} = 4 \cdot 10^{-4}\,\mathrm{Hz}$ |
  | `phys-vorsatz-nicht-umgerechnet` | Vorsatz vor dem Einsetzen nicht umgerechnet | $f = \frac{1}{2{,}5\,\mathrm{s}} = 0{,}4\,\mathrm{Hz}$ |

  Seit Schritt 1a-2 (Katalogbeispiele in `phys/pruefen.test.ts` und `phys/temperatur.test.ts`):
  | Regel | Name | Katalogbeispiel |
  | --- | --- | --- |
  | `phys-zeichen-einheit` | Formelzeichen als Einheit gelesen ($m$ als Meter, $W$ als Watt) | $P = \frac{W}{t}$: $[P] = \frac{\mathrm{W}}{\mathrm{s}}$ |
  | `phys-kehrwert-einheit` | Einheit auf der falschen Seite des Bruchstrichs | $\rho = \frac{m}{V}$: $\mathrm{kg{\cdot}m^3}$ |
  | `phys-quadrat-vergessen` | Quadrat am Meter vergessen | $1\,\mathrm{J} = 1\,\mathrm{kg{\cdot}m/s^2}$ |
  | `phys-hochzahl-zeit` | Hochzahl der Sekunde um eins daneben | $1\,\mathrm{W} = 1\,\mathrm{kg{\cdot}m^2/s^2}$ |
  | `phys-gramm-statt-kg` | Gramm statt Kilogramm als Basiseinheit | $1\,\mathrm{N} = 1\,\mathrm{g{\cdot}m/s^2}$ |
  | `phys-potenz-teil` | Hochzahl nur an einem Teil der Einheit | $E = \frac{1}{2} m v^{2}$: $\mathrm{kg{\cdot}m^2/s}$ |
  | `phys-einheit-wurzel` | Wurzel bei den Einheiten vergessen | $t = \sqrt{\frac{2h}{g}}$: $\mathrm{s^2}$ |
  | `phys-einheit-verwechselt` | Einheit einer Größe verwechselt | $F = m a$ mit $a$ in $\mathrm{m/s}$: $\mathrm{kg{\cdot}m/s}$ |
  | `phys-formel-bruch` | Formel mit einer Größe auf der falschen Seite | $t = \sqrt{\frac{2g}{h}}$ |
  | `phys-formel-potenz` | Formel ohne Quadrat oder Wurzel | $t = \frac{2h}{g}$ |
  | `phys-temp-273` | mit $273$ statt $273{,}15$ | $20\,{}^\circ\mathrm{C} = 293\,\mathrm{K}$ |
  | `phys-temp-vorzeichen` | $273{,}15$ abgezogen statt addiert | $20\,{}^\circ\mathrm{C} = -253{,}15\,\mathrm{K}$ |
  | `phys-temp-gleich` | Zahl unverändert übernommen | $20\,{}^\circ\mathrm{C} = 20\,\mathrm{K}$ |
  | `phys-temp-32-stelle` | $32$ an der falschen Stelle | $\frac{9}{5} \cdot (20 + 32)$ |
  | `phys-temp-kehrwert` | $\frac{9}{5}$ und $\frac{5}{9}$ vertauscht | $\frac{5}{9} \cdot 20 + 32$ |
  | `phys-temp-32-vorzeichen` | $32$ mit falschem Vorzeichen | $\frac{9}{5} \cdot 20 - 32$ |
  | `phys-temp-32-vergessen` | $32$ vergessen | $\frac{9}{5} \cdot 20$ |
  | `phys-temp-differenz-273` | $273{,}15$ bei einer Änderung verrechnet | $20 \to 80\,{}^\circ\mathrm{C}$: $333{,}15\,\mathrm{K}$ |
  | `phys-temp-differenz-32` | $32$ bei einer Änderung verrechnet | $27\,{}^\circ\mathrm{F}$ Änderung: $\frac{5}{9}(27 - 32) \approx -2{,}8\,{}^\circ\mathrm{C}$ |
  | `phys-temp-absolut` | eine Temperatur statt der Änderung umgerechnet | $20 \to 80\,{}^\circ\mathrm{C}$: $353{,}15\,\mathrm{K}$ |

  Seit Schritt 1b-1 (Katalogbeispiele in `phys/stellen.test.ts`):
  | Regel | Name | Katalogbeispiel |
  | --- | --- | --- |
  | `phys-stellen-fuehrend` | führende Nullen mitgezählt | $0{,}0450\,\mathrm{kg}$: 5 Stellen |
  | `phys-stellen-endnull` | Null am Ende nach dem Komma nicht gezählt oder weggelassen | $12{,}50\,\mathrm{mm}$: 3 Stellen |
  | `phys-stellen-zwischennull` | Null zwischen Ziffern nicht gezählt | $8{,}05\,\mathrm{mm}$: 2 Stellen |
  | `phys-stellen-nachkomma` | Nachkommastellen statt signifikanter Stellen gezählt | $0{,}0450\,\mathrm{kg}$: 4 Stellen |
  | `phys-stellen-angehaengt` | Null angehängt, die nicht gemessen wurde | $0{,}0450 = 4{,}500 \cdot 10^{-2}$ |
  | `phys-potenz-vorzeichen` | Hochzahl der Zehnerpotenz mit falschem Vorzeichen | $0{,}0450 = 4{,}50 \cdot 10^{2}$ |
  | `phys-potenz-verzaehlt` | Komma um eine Stelle verzählt | $0{,}0450 = 4{,}50 \cdot 10^{-3}$ |
  | `phys-genauigkeit-ganz` | eine ganze statt einer halben Einheit der letzten Stelle | $4{,}30\,\mathrm{m}$: $4{,}29$ bis $4{,}31\,\mathrm{m}$ |
  | `phys-genauigkeit-abgeschnitten` | Angabe wie abgeschnitten gelesen | $4{,}30\,\mathrm{m}$: $4{,}30$ bis $4{,}31\,\mathrm{m}$ |
  | `phys-genauigkeit-stelle` | Bereich an der falschen Stelle abgelesen | $4{,}30\,\mathrm{m}$: $4{,}25$ bis $4{,}35\,\mathrm{m}$ |
  | `phys-runden-anzeige` | Anzeige des Taschenrechners übernommen | $4{,}2\,\mathrm{m} \cdot 3{,}15\,\mathrm{m} = 13{,}23\,\mathrm{m^2}$ |
  | `phys-runden-genaueste` | nach der genauesten statt der ungenauesten Angabe gerundet | $13{,}2\,\mathrm{m^2}$ |
  | `phys-runden-nachkomma` | Nachkommastellen statt signifikanter Stellen übernommen | $0{,}145\,\mathrm{kg} \cdot 6{,}2\,\mathrm{m/s} = 0{,}9$ |
  | `phys-runden-abgeschnitten` | abgeschnitten statt gerundet | $3{,}15\,\mathrm{m} \cdot 4{,}4\,\mathrm{m} = 13\,\mathrm{m^2}$ |
  | `phys-runden-zu-frueh` | Zwischenergebnis zu früh gerundet | Würfel $2{,}50\,\mathrm{cm}$, $122\,\mathrm{g}$: $7{,}82 \cdot 10^{3}\,\mathrm{kg/m^3}$ |
  | `phys-runden-mehrdeutig` | ganze Zahl mit Nullen am Ende: mehrdeutig | $7810\,\mathrm{kg/m^3}$ |
  | `phys-runden-genaue-zahl` | genaue Zahl der Formel als Angabe gezählt | $f = \frac{1}{2{,}4\,\mathrm{s}} = 0{,}4\,\mathrm{Hz}$ |

  Denkfehler der Wissensfragen seit 1b-1 (`phys-mis-…`): führende Nullen für signifikant gehalten, Nullen nie gezählt,
  Nullen am Ende für bedeutungslos gehalten, Komma als Tausendertrennzeichen gelesen, Messwert für exakt gehalten,
  Nachkommastellen mit Genauigkeit gleichgesetzt, Umrechnen ändert die Genauigkeit, Rundung dem Taschenrechner
  zugeschrieben, immer auf feste Stellen gerundet, nach der genauesten Angabe gerundet, Zwischenergebnisse gleich gerundet,
  Anzeige für das Ergebnis gehalten, Nullen am Ende einer ganzen Zahl für eindeutig gehalten, Ziffern gestrichen statt
  gerundet, genaue Zahlen wie Messwerte gezählt.

  Seit Schritt 1b-2a (Katalogbeispiele in `phys/messreihen.test.ts`, Messreihe $0{,}52$; $0{,}49$; $0{,}50$; $0{,}58$;
  $0{,}51\,\mathrm{s}$, wo nichts anderes steht):
  | Regel | Name | Katalogbeispiel |
  | --- | --- | --- |
  | `phys-mittel-n-minus-1` | Mittelwert durch $n - 1$ geteilt | $\frac{2{,}60\,\mathrm{s}}{4} = 0{,}65\,\mathrm{s}$ |
  | `phys-mittel-min-max` | Mitte zwischen kleinstem und größtem Wert | $0{,}535\,\mathrm{s}$ |
  | `phys-mittel-wert-vergessen` | einen Messwert beim Addieren vergessen | $\frac{2{,}09\,\mathrm{s}}{5} = 0{,}418\,\mathrm{s}$ |
  | `phys-sigma-ohne-quadrat` | Abweichungen ohne Quadrat addiert | $\sum (t_i - \bar t) = 0$ |
  | `phys-sigma-betraege` | Beträge statt Quadrate | $0{,}12\,\mathrm{s}$ |
  | `phys-sigma-werte-quadriert` | Messwerte statt Abweichungen quadriert | $1{,}357\,\mathrm{s^2}$ |
  | `phys-sigma-durch-n` | durch $n$ statt $n - 1$ | $0{,}0316\,\mathrm{s}$ |
  | `phys-sigma-ohne-wurzel` | Wurzel vergessen | $0{,}00125\,\mathrm{s^2}$ |
  | `phys-sigma-klammer` | Wurzel nur über der Summe | $0{,}0177\,\mathrm{s}$ |
  | `phys-sigma-mittlere-abweichung` | mittlere Abweichung statt $\sigma$ | $0{,}024\,\mathrm{s}$ |
  | `phys-unsicherheit-alle-ziffern` | alle Ziffern der Anzeige | $(0{,}52 \pm 0{,}035355339)\,\mathrm{s}$ |
  | `phys-unsicherheit-wert-zu-genau` | Mittelwert genauer als die Unsicherheit | $(0{,}520 \pm 0{,}04)\,\mathrm{s}$ |
  | `phys-unsicherheit-null-fehlt` | Null am Ende des Mittelwerts weggelassen | $0{,}45$ bis $0{,}54\,\mathrm{s}$: $(0{,}5 \pm 0{,}04)\,\mathrm{s}$ |
  | `phys-unsicherheit-wert-zu-grob` | Mittelwert zu grob gerundet | $(124{,}4 \pm 0{,}06)\,\mathrm{mm}$ |
  | `phys-unsicherheit-abgeschnitten` | abgeschnitten statt gerundet | $(0{,}52 \pm 0{,}03)\,\mathrm{s}$ |
  | `phys-unsicherheit-messstelle` | Unsicherheit auf die letzte Stelle der Messwerte | $(124{,}36 \pm 0{,}01)$ statt $(124{,}358 \pm 0{,}008)\,\mathrm{mm}$ |
  | `phys-unsicherheit-faktor` | Faktor vor $\sigma$ verwechselt | 95 %: $(0{,}52 \pm 0{,}04)$ statt $(0{,}52 \pm 0{,}08)\,\mathrm{s}$ |

  Denkfehler der Wissensfragen seit 1b-2a: Mittelwert für einen Messwert gehalten, als Mitte zwischen kleinstem und größtem
  Wert, größer als alle Werte; Standardabweichung als Abstand von größtem und kleinstem Wert, als sicherer Abstand zum wahren
  Wert, als Maß für eine gleiche Abweichung aller Werte, als Abweichung jedes Werts, negativ, mit der Einheit zum Quadrat,
  sinkt mit mehr Messungen, ändert sich bei Verschiebung aller Werte; Abweichungen mit Vorzeichen gemittelt; Gründe fürs
  Quadrieren (Einheit, Wurzel, betont kleine Abweichungen) und für $n - 1$ (erster Wert, Ausreißer, $\sigma$ sonst größer,
  egal); Abweichungen nach unten als Messfehler; Wurzel vor dem Teilen; alle Werte, sicher der wahre Wert oder die Hälfte in
  $\bar x \pm \sigma$; Mitteln beseitigt auch systematische Abweichungen.

  Seit Schritt 1b-2b (Katalogbeispiele in `phys/abweichungen.test.ts`):
  | Regel | Name | Katalogbeispiel |
  | --- | --- | --- |
  | `phys-abw-art-verwechselt` | zufällig und systematisch verwechselt | Waage zeigt ohne Last $4\,\mathrm{g}$: „zufällig“ |
  | `phys-abw-unbekannt-zufaellig` | unbekannte Größe für zufällig gehalten | „zufällig, weil man vorher nicht weiß, wie groß“ |
  | `phys-abw-mitteln-hilft` | Mitteln gegen eine systematische Abweichung | Waage $4\,\mathrm{g}$ zu viel: „jedes Päckchen mehrmals wiegen und mitteln“ |
  | `phys-abw-zufall-vermeidbar` | zufällige Abweichung für vermeidbar gehalten | „mit Sorgfalt ganz vermeiden“ |
  | `phys-abw-ursache-bekannt` | bekannte Ursache für systematisch gehalten | Stoppen von Hand: „systematisch, weil die Ursache bekannt ist“ |
  | `phys-abw-mehr-stellen` | mehr Stellen gegen eine Verschiebung | Messschieber $0{,}05\,\mathrm{mm}$ zu viel: „mehr Stellen ablesen“ |
  | `phys-abw-werte-streichen` | größten und kleinsten Wert gestrichen | „größten und kleinsten Wert streichen“ |
  | `phys-abw-korrigieren-zufall` | zufällige Abweichung durch Korrigieren beseitigt | Stoppen von Hand: „alle Werte um die Differenz korrigieren“ |
  | `phys-abw-wirkung-vertauscht` | Wirkung vertauscht | systematisch: „$\sigma$ größer“ |
  | `phys-abw-sigma-verschoben` | Standardabweichung mitverschoben | „Mittelwert und $\sigma$ um denselben Betrag verschoben“ |
  | `phys-abw-heben-sich-auf` | Streuung hebt sich in $\sigma$ auf | zufällig: „keine Wirkung, die Abweichungen heben sich auf“ |
  | `phys-ziel-streuung` | Streuung der Treffer falsch gelesen | eng beieinander: „große zufällige Abweichung“ |
  | `phys-ziel-versatz` | Versatz falsch gelesen | gemeinsam neben der Mitte: „keine systematische Abweichung“ |
  | `phys-ziel-vertauscht` | Streuung und Versatz verwechselt | weit gestreut um die Mitte: „klein und systematisch“ |
  | `phys-anteil-sigma-verwechselt` | Anteile von $\sigma$, $2\sigma$, $3\sigma$ verwechselt | $\bar x \pm \sigma$: $95\,\%$ |
  | `phys-anteil-gegenteil` | Anteil des übrigen Bereichs | $\bar x \pm \sigma$: $32\,\%$ |
  | `phys-anteil-nicht-halbiert` | beide Seiten statt einer | $\bar x$ bis $\bar x + \sigma$: $68\,\%$ |
  | `phys-anteil-innen` | nur $\bar x \pm k\sigma$ gezählt | über $\bar x + \sigma$: $68\,\%$ |
  | `phys-anteil-ab-mitte` | nur ab dem Mittelwert gezählt | unter $\bar x + \sigma$: $34\,\%$ |
  | `phys-anteil-einseitig` | Bereich nur auf einer Seite | 95 %: $\bar x$ bis $\bar x + 2\sigma$ |
  | `phys-anteil-symmetrisch` | ungleich weite Grenzen wie gleich weite | $\bar x - \sigma$ bis $\bar x + 2\sigma$: $95\,\%$ |
  | `phys-anzahl-prozent` | Prozentzahl als Anzahl | 16 % von 400: $16$ |
  | `phys-gauss-hoehe` | höhere Kurve für mehr Streuung gehalten | die schmale, hohe Kurve gewählt |
  | `phys-gauss-gleich` | gleich viele Werte für gleiche Streuung gehalten | „beide gleich stark“ |
  | `phys-gauss-nicht-ablesbar` | Streuung für nicht ablesbar gehalten | „das zeigt das Bild nicht“ |
  | `phys-gauss-lage` | systematische Abweichung nicht an der Lage abgelesen | die Kurve mit dem Maximum beim wahren Wert gewählt |
  | `phys-gauss-breite-systematisch` | Breite für systematisch gehalten | „beide Messreihen“ |
  | `phys-sys-vorzeichen` | Vorzeichen der systematischen Abweichung | $t_\mathrm{w} - \bar t$ statt $\bar t - t_\mathrm{w}$ |
  | `phys-sys-streuung` | Streuung als systematische Abweichung | $\sigma$ der verschobenen Kurve |

  Seit Schritt 1b-3 (Katalogbeispiele in `phys/verschiebungen.test.ts`; dort ergibt außerdem jede falsche Antwort genau den Wert
  ihres Fehlers, nachgerechnet aus dem Aufgabentext):
  | Regel | Name | Katalogbeispiel |
  | --- | --- | --- |
  | `phys-vek-vorzeichen` | Westen oder Süden ohne Minus gezählt | $3{,}0\,\mathrm{km}$ nach Osten, $1{,}0\,\mathrm{km}$ nach Westen: $s_x = 4{,}0\,\mathrm{km}$ |
  | `phys-vek-achsen-vertauscht` | Norden als x-Komponente | $3{,}0\,\mathrm{km}$ Osten, $4{,}0\,\mathrm{km}$ Norden: $(4{,}0;\ 3{,}0)\,\mathrm{km}$ |
  | `phys-vek-gegenrichtung` | Verschiebung vom Ziel zum Start | $(-3{,}0;\ -4{,}0)\,\mathrm{km}$ statt $(3{,}0;\ 4{,}0)\,\mathrm{km}$ |
  | `phys-vek-sin-cos` | sin und cos vertauscht | $5{,}0\,\mathrm{km}$, $30^\circ$ östlich von Norden: $s_x = 5{,}0\,\mathrm{km} \cdot \cos 30^\circ = 4{,}33\,\mathrm{km}$ |
  | `phys-vek-gleiche-funktion` | dieselbe Winkelfunktion für beide Komponenten | $s_x = s\cos\alpha$, $s_y = s\cos\alpha$ |
  | `phys-vek-betraege-addiert` | Beträge der Teilstrecken addiert | $3{,}0\,\mathrm{km}$ Osten, $4{,}0\,\mathrm{km}$ Norden: $7{,}0\,\mathrm{km}$ |
  | `phys-vek-komponenten-addiert` | Komponenten addiert statt Pythagoras | $\lvert s_x \rvert + \lvert s_y \rvert$ |
  | `phys-vek-wurzel-vergessen` | Wurzel vergessen | $s_x^2 + s_y^2 = 25$ |
  | `phys-vek-pythagoras-minus` | Minus unter der Wurzel | $\sqrt{4{,}0^2 - 3{,}0^2} = 2{,}65$ |
  | `phys-vek-quadrant` | Quadrant übersehen | $(-3{,}0;\ 4{,}0)$: $53{,}1^\circ$ südlich von Osten |
  | `phys-vek-winkel-achse` | Winkel gegen die falsche Achse | $(3{,}0;\ 4{,}0)$: $36{,}9^\circ$ statt $53{,}1^\circ$ nördlich von Osten |
  | `phys-vek-rueckweg-ohne-minus` | Rückweg ohne Minus | $\vec r = \vec s$ |
  | `phys-vek-rueckweg-halb` | Minus nur an einer Komponente | $\vec r = (-s_x;\ s_y)$ |
  | `phys-vek-differenz-addiert` | fehlende Verschiebung addiert | $\vec s_2 = \vec s + \vec s_1$ |
  | `phys-vek-differenz-vertauscht` | Differenz falsch herum | $\vec s_2 = \vec s_1 - \vec s$ |
  | `phys-vek-betraege-abgezogen` | Beträge abgezogen | $\lvert \vec s_2 \rvert = \lvert \vec s \rvert - \lvert \vec s_1 \rvert$ |
  | `phys-weg-als-verschiebung` | Weg gleich dem Betrag der Verschiebung | $12{,}0\,\mathrm{km}$ hin, $5{,}0\,\mathrm{km}$ zurück: Weg $7{,}0\,\mathrm{km}$ |
  | `phys-weg-rueckweg-vergessen` | Rückweg nicht mitgezählt | dasselbe: Weg $12{,}0\,\mathrm{km}$ |
  | `phys-weg-rueckweg-abgezogen` | Rückwege vom Weg abgezogen | Weg $= \lvert s_x \rvert + \lvert s_y \rvert$ |
  | `phys-vek-richtung-letzte` | Richtung der letzten Teilstrecke | dasselbe: $7{,}0\,\mathrm{km}$ nach Westen |
  | `phys-vek-nur-letzte` | nur die letzte Teilstrecke | dasselbe: $5{,}0\,\mathrm{km}$ nach Westen |
  | `phys-weg-umfang-pi-r` | Umfang als $\pi r$ | $r = 4{,}0\,\mathrm{m}$, Viertelrunde: $3{,}14\,\mathrm{m}$ statt $6{,}28\,\mathrm{m}$ |
  | `phys-weg-ganze-runde` | ganzer Umfang statt des Bogens | Viertelrunde: $25{,}1\,\mathrm{m}$ |
  | `phys-weg-grad` | Bogen mit Grad gerechnet | $90 \cdot 4{,}0\,\mathrm{m} = 360\,\mathrm{m}$ |
  | `phys-weg-radius` | Radius als Verschiebung | Viertelrunde: $4{,}0\,\mathrm{m}$ statt $5{,}66\,\mathrm{m}$ |
  | `phys-weg-durchmesser` | Durchmesser als Verschiebung | Viertelrunde: $8{,}0\,\mathrm{m}$ |

  Dazu im Klausurniveau `phys-vorsatz-falsch` (eine Angabe in Metern mit $1\,\mathrm{km} = 100\,\mathrm{m}$ umgerechnet). Denkfehler der
  Wissensfragen seit 1b-3: Energie, Temperatur, Masse oder Zeit für einen Vektor gehalten; Geschwindigkeit für einen Skalar, Kraft
  nur durch ihren Betrag beschrieben; negativer Betrag, Betrag als Richtung oder als Summe der Komponenten; Reihenfolge der
  Teilstrecken für wichtig gehalten; Betrag der Summe als Summe oder Differenz der Beträge, Pythagoras bei jedem Winkel, verschieden
  lange Verschiebungen heben sich auf; Weg und Verschiebung gleich oder vertauscht, Nullvektor als „nicht bewegt“, Verschiebung
  größer als der Weg, Verschiebung als letzte Teilstrecke.

  Denkfehler der Wissensfragen seit 1b-2b: zufällige Abweichungen vermeidbar, mit fester Richtung; Mitteln nutzlos, Wirkung des
  Mittelns vertauscht; Streuung für systematisch, Mittelwert für den wahren Wert gehalten; systematische Abweichung unveränderlich;
  Ablesefehler immer zufällig, Abweichungen durch den Menschen immer systematisch; zufällige Abweichung herausgerechnet; Maximum der
  Gauß-Kurve beim größten Wert oder bei $\bar x + \sigma$; höhere Kurve streut stärker, Höhe als Zahl der Werte, Breite und Lage
  vermischt; kein Wert außerhalb von $\bar x \pm 3\sigma$; Anteil beider Ränder einem Rand zugeschrieben.
- **Bewegungen:** km/h nicht umgerechnet; Bremsen mit $a > 0$; $\frac12$ vergessen; $v^2 = 2ax$ ohne $v_0$; Startzeit
  $t_0$ übersehen; Mittelwert der Geschwindigkeiten statt Verschiebung durch Gesamtzeit; Wartezeit vergessen; Wurzel
  vergessen; $+g$ bei Achse nach oben; Steigzeit und Flugzeit verwechselt; Masse eingesetzt; unpassende Lösung der
  quadratischen Gleichung behalten; Startwert eines Abschnitts nicht übernommen.
  Seit Schritt 2a-1 (Katalogbeispiele in `phys/bewegung.test.ts`; dort ergibt außerdem jede falsche Zahl im letzten Schritt genau den
  Wert ihres Fehlers, nachgerechnet aus dem Aufgabentext):
  | Regel | Name | Katalogbeispiel |
  | --- | --- | --- |
  | `phys-bew-kehrwert` | Formel falsch herum umgestellt (Kehrwert) | $s = v \cdot t$: $t = \frac{v}{s}$ |
  | `phys-bew-mal-statt-geteilt` | Mal und geteilt verwechselt | $s = v \cdot t$: $t = s \cdot v$ |
  | `phys-bew-formel-beschleunigt` | Formel mit Beschleunigung bei gleichbleibender Geschwindigkeit | $s = \frac{1}{2}\,a\,t^2$ |
  | `phys-bew-nicht-umgerechnet` | Einheiten vor dem Einsetzen nicht angeglichen | $t = \frac{850\,\mathrm{m}}{72\,\mathrm{km/h}} \approx 11{,}8\,\mathrm{s}$ |
  | `phys-bew-kmh-mal` | $\mathrm{km/h}$ mal 3,6 statt durch 3,6 | $72\,\mathrm{km/h} = 259\,\mathrm{m/s}$ |
  | `phys-bew-einheit-ergebnis` | Einheit des Ergebnisses falsch gelesen | $\frac{21\,\mathrm{km}}{84\,\mathrm{km/h}} = 0{,}25\,\mathrm{min}$ |
  | `phys-bew-vorzeichen` | Vorzeichen der Geschwindigkeit nicht nach der Achse gesetzt | gegen die Achse: $x(t) = 142\,\mathrm{km} + 84\,\mathrm{\tfrac{km}{h}} \cdot t$ |
  | `phys-bew-startort` | Startort $x_0$ vergessen | $x(t) = -84\,\mathrm{\tfrac{km}{h}} \cdot t$ |
  | `phys-bew-startzeit` | Startzeit übersehen: Uhrzeit statt Zeitspanne | 10:57 Uhr: $t = 10{,}95\,\mathrm{h}$ |
  | `phys-bew-ort-statt-verschiebung` | Ort statt Verschiebung | $\Delta x = x_2$ |
  | `phys-bew-differenz-vertauscht` | Verschiebung als Anfang minus Ende | $\Delta x = x_1 - x_2$ |
  | `phys-bew-mittel-der-geschwindigkeiten` | Mittelwert der Geschwindigkeiten statt Verschiebung durch Zeit | $60\,\mathrm{km}$ mit $60$, $60\,\mathrm{km}$ mit $120\,\mathrm{km/h}$: $90$ statt $80\,\mathrm{km/h}$ |
  | `phys-bew-wartezeit` | Pause nicht mitgezählt | $40\,\mathrm{km}$ in $60\,\mathrm{min}$ Fahrt und $10\,\mathrm{min}$ Pause: $40$ statt $34{,}3\,\mathrm{km/h}$ |
  | `phys-bew-weg-statt-verschiebung` | Weg statt Verschiebung durch die Zeit | hin und zurück: $\bar v = \frac{s_1 + s_2}{\Delta t}$ |
  | `phys-bew-rueckweg-vergessen` | Umkehrpunkt statt Ende: Rückweg bei der Verschiebung vergessen | $11\,\mathrm{m}$ hin, $11\,\mathrm{m}$ zurück: $\Delta x = 11\,\mathrm{m}$ |
  | `phys-bew-verschiebung-statt-weg` | Verschiebung statt Weg fürs mittlere Tempo | $12\,\mathrm{km}$ hin und zurück: Tempo $0$ statt $16\,\mathrm{km/h}$ |
  | `phys-bew-restzeit` | Gesamtzeit statt Restzeit | $120\,\mathrm{km}$ im Mittel mit $100\,\mathrm{km/h}$, $50\,\mathrm{km}$ mit $80$: $v_2 = 58{,}3$ statt $121{,}7\,\mathrm{km/h}$ |
  | `phys-bew-ganze-strecke` | Ganze Strecke statt Reststrecke | dasselbe: $v_2 = 208{,}7\,\mathrm{km/h}$ |

  Seit Schritt 2a-2 (Katalogbeispiele in `phys/beschleunigt.test.ts`; dort ergibt außerdem jede falsche Zahl beim Umrechnen, beim
  Vorzeichen, beim Anhalteweg und bei den Faktorfragen genau den Wert ihres Fehlers, und jede Formel zum Auswählen wird mit dem
  Formel-Leser der App eingelesen und nachgerechnet):
  | Regel | Name | Katalogbeispiel |
  | --- | --- | --- |
  | `phys-bew-halb-vergessen` | Faktor $\frac{1}{2}$ bzw. $2$ vergessen | aus dem Stand $2{,}5\,\mathrm{m/s^2}$, $8\,\mathrm{s}$: $s = a\,t^2 = 160$ statt $80\,\mathrm{m}$ |
  | `phys-bew-quadrat-vergessen` | Quadrat vergessen | dasselbe: $s = \frac{1}{2}\,a\,t = 10\,\mathrm{m}$ |
  | `phys-bew-wurzel-vergessen` | Wurzel vergessen | $v = 2\,a\,s = 400$ statt $\sqrt{400}\,\mathrm{m/s} = 20\,\mathrm{m/s}$ |
  | `phys-bew-formel-verwechselt` | Formeln für Geschwindigkeit und Weg verwechselt | $v = \frac{1}{2}\,a\,t^2 = 80$ statt $20\,\mathrm{m/s}$ |
  | `phys-bew-formel-gleichfoermig` | Formel der gleichförmigen Bewegung beim Beschleunigen | aus dem Stand auf $20\,\mathrm{m/s}$ in $8\,\mathrm{s}$: $s = v \cdot t = 160$ statt $80\,\mathrm{m}$ |
  | `phys-bew-formel-unbekannte` | Formel mit einer weiteren Unbekannten gewählt | $v_0$, $v$, $s$ gegeben, $t$ gesucht: $v = v_0 + a\,t$ |
  | `phys-bew-ohne-v0` | Anfangsgeschwindigkeit vergessen | von $20$ auf $30\,\mathrm{m/s}$ auf $125\,\mathrm{m}$: $a = \frac{v^2}{2\,s} = 3{,}6$ statt $2{,}0\,\mathrm{m/s^2}$ |
  | `phys-bew-wurzel-einzeln` | Wurzel aus einer Summe gliedweise gezogen | $v = v_0 + \sqrt{2\,a\,s} = 42{,}4$ statt $30\,\mathrm{m/s}$ |
  | `phys-bew-differenz-quadrat` | Quadrat der Differenz statt Differenz der Quadrate | $a = \frac{(v - v_0)^2}{2\,s} = 0{,}4$ statt $2{,}0\,\mathrm{m/s^2}$ |
  | `phys-bew-umstellen-vorzeichen` | Beim Umstellen das Rechenzeichen nicht umgedreht | $v_0 = v + a\,t = 40$ statt $20\,\mathrm{m/s}$ |
  | `phys-bew-start-ende-vertauscht` | Anfangs- und Endgeschwindigkeit vertauscht | $a = \frac{v_0^2 - v^2}{2\,s} = -2{,}0$ statt $2{,}0\,\mathrm{m/s^2}$ |
  | `phys-bew-bremsen-positiv` | Beim Bremsen mit $a > 0$ gerechnet | von $72\,\mathrm{km/h}$ mit $6{,}5\,\mathrm{m/s^2}$: $s = -30{,}8$ statt $30{,}8\,\mathrm{m}$ |
  | `phys-bew-gleichmaessig-a-null` | „Gleichmäßig“ als $a = 0$ gelesen | gleichmäßig bremsen: $a = 0$ |
  | `phys-bew-stand-a-null` | „Aus dem Stand“ oder „bis zum Stillstand“ als $a = 0$ gelesen | aus dem Stand: $a = 0$ |
  | `phys-bew-reaktion-vergessen` | Reaktionsweg vergessen | $90\,\mathrm{km/h}$, $1{,}0\,\mathrm{s}$, $6{,}5\,\mathrm{m/s^2}$: $48{,}1$ statt $73{,}1\,\mathrm{m}$ |
  | `phys-bew-faktor-linear` | Mit dem Faktor statt mit seinem Quadrat bzw. seiner Wurzel gerechnet | $14\,\mathrm{m}$ bei $50\,\mathrm{km/h}$, bei $100\,\mathrm{km/h}$: $28$ statt $56\,\mathrm{m}$ |
  | `phys-bew-faktor-quadrat` | Quadriert, wo die Größe nur einfach vorkommt | Bremszeit $2{,}0\,\mathrm{s}$, doppelte Geschwindigkeit: $8{,}0$ statt $4{,}0\,\mathrm{s}$ |
  | `phys-bew-faktor-kehrwert` | Faktor falsch herum angewendet | $14\,\mathrm{m}$, doppelte Verzögerung: $28$ statt $7\,\mathrm{m}$ |

  Dazu aus 2a-1 `phys-bew-kehrwert`, `phys-bew-mal-statt-geteilt`, `phys-bew-nicht-umgerechnet`, `phys-bew-kmh-mal`, `phys-bew-vorzeichen`
  ($v_0 < 0$ beim Bremsen) und aus „Einheiten und Messwerte“ `phys-vorsatz-falsch` ($1\,\mathrm{km} = 100\,\mathrm{m}$ beim Bremsweg eines
  Zugs). Denkfehler der Wissensfragen seit 2a-2: große Beschleunigung als große Geschwindigkeit; wo $v = 0$, auch $a = 0$; negative
  Beschleunigung heißt immer langsamer; Beschleunigung zeigt immer in Bewegungsrichtung; doppelte Geschwindigkeit, doppelter Bremsweg;
  Bremszeit wächst mit dem Quadrat; Bremsweg nur nach der Geschwindigkeit; aus dem Stand doppelte Zeit, doppelter Weg;
  $\bar v = \frac{v_0 + v}{2}$ bei jeder Bewegung; „aus dem Stand“ als $a = 0$; ganzer Anhalteweg mit dem Quadrat; Reaktionsweg unabhängig
  von der Geschwindigkeit; $\mathrm{km/h}$ pro Sekunde als $\mathrm{m/s^2}$.

  Seit Schritt 2a-3 (Katalogbeispiele in `phys/fall.test.ts`; dort werden die Angaben aus dem Aufgabentext gelesen, Ergebnis und jeder
  Fehlerwert des letzten Schritts mit eigenen Formeln nachgerechnet und jede Formel zum Auswählen mit dem Formel-Leser ausgewertet):
  | Regel | Name | Katalogbeispiel |
  | --- | --- | --- |
  | `phys-fall-plus-g` | Achse nach oben, aber mit $a = +g$ gerechnet | Ball mit $12\,\mathrm{m/s}$ nach oben, nach $0{,}5\,\mathrm{s}$: $v = 16{,}9$ statt $7{,}10\,\mathrm{m/s}$ |
  | `phys-fall-gipfel-a-null` | Im höchsten Punkt $a = 0$ statt $v = 0$ | Gipfel: $a = 0$ |
  | `phys-fall-steig-flug` | Steigzeit und Flugzeit verwechselt | $v_0 = 14\,\mathrm{m/s}$: $t_F = 1{,}43$ statt $2{,}85\,\mathrm{s}$ |
  | `phys-fall-vorzeichen` | Vorzeichen der Geschwindigkeit nicht nach der Richtung gesetzt (Achse nach oben) | aus $20\,\mathrm{m}$ Höhe: $v = +19{,}8$ statt $-19{,}8\,\mathrm{m/s}$ |
  | `phys-fall-abwurfhoehe-vergessen` | Abwurfhöhe vergessen | von $20\,\mathrm{m}$ mit $6\,\mathrm{m/s}$ nach oben: höchster Punkt $1{,}83$ statt $21{,}8\,\mathrm{m}$ |
  | `phys-quad-negative-zeit` | Negative Lösung der quadratischen Gleichung genommen | von $25\,\mathrm{m}$ mit $8\,\mathrm{m/s}$ nach oben: $t = -1{,}58$ statt $3{,}22\,\mathrm{s}$ |
  | `phys-quad-nenner` | In der Lösungsformel nur durch $a$ statt durch $2\,a$ geteilt | dasselbe: $6{,}43$ statt $3{,}22\,\mathrm{s}$ |
  | `phys-quad-minus-b` | Minus vor $b$ in der Lösungsformel vergessen | dasselbe: $1{,}58$ statt $3{,}22\,\mathrm{s}$ |
  | `phys-quad-andere-loesung` | Die andere Lösung genommen (hinauf statt zurück oder umgekehrt) | $12\,\mathrm{m/s}$ nach oben, zurück in $5\,\mathrm{m}$ Höhe: $0{,}533$ statt $1{,}91\,\mathrm{s}$ |
  | `phys-bew-zweite-loesung` | Lösung nach dem Stillstand genommen | $20\,\mathrm{m/s}$, $|a| = 5\,\mathrm{m/s^2}$, $30\,\mathrm{m}$: $6$ statt $2\,\mathrm{s}$ |

  Dazu aus 2a-1 und 2a-2 `phys-bew-wurzel-vergessen`, `-halb-vergessen`, `-quadrat-vergessen`, `-kehrwert`, `-mal-statt-geteilt`,
  `-formel-verwechselt`, `-formel-unbekannte`, `-formel-gleichfoermig` (auch $t = \frac{z}{v_0}$ beim Wurf), `-stand-a-null` („aus der
  Ruhe“ als $a = 0$), `-start-ende-vertauscht`, `-umstellen-vorzeichen`, `-wurzel-einzeln`, `-ohne-v0`, `-nicht-umgerechnet`, `-kmh-mal`.
  Denkfehler der Wissensfragen seit 2a-3: schwere Körper fallen schneller; im Gipfel $a = 0$; nach dem Abwurf eine Kraft in
  Wurfrichtung; $g$ als Geschwindigkeit oder Strecke; nach unten positiv auf einer Achse nach oben; geworfener Körper stärker
  beschleunigt; Steigen und Fallen verschieden lang; Aufprallgeschwindigkeit wächst wie die Höhe; negative Zeit als Betrag; von zwei
  positiven Lösungen eine falsch; nach unten geworfen schneller unten; Formeln des Bremsens auch nach dem Stillstand.

  Seit Schritt 2b-1 (Katalogbeispiele in `phys/einholen.test.ts`; dort werden die Angaben aus dem Aufgabentext gelesen, Ergebnis und die
  Fehlerwerte des letzten Schritts mit eigenen Formeln nachgerechnet, Formeln und Ortsfunktionen zum Auswählen mit dem Formel-Leser
  ausgewertet: die richtigen Ortsfunktionen treffen sich zur nachgerechneten Zeit, die falschen nicht):
  | Regel | Name | Katalogbeispiel |
  | --- | --- | --- |
  | `phys-ein-relativ-summe` | Geschwindigkeiten addiert, obwohl beide in dieselbe Richtung fahren | Auto $120\,\mathrm{km/h}$ hinter Lkw $80\,\mathrm{km/h}$, $2\,\mathrm{km}$: $0{,}6$ statt $3\,\mathrm{min}$ |
  | `phys-ein-relativ-differenz` | Geschwindigkeiten abgezogen, obwohl beide aufeinander zu fahren | Güterzug $80$, ICE $200\,\mathrm{km/h}$, $14\,\mathrm{km}$: $7$ statt $3\,\mathrm{min}$ |
  | `phys-ein-nur-einer` | Nur die Bewegung eines Körpers berücksichtigt | dasselbe: $\frac{14\,\mathrm{km}}{80\,\mathrm{km/h}} = 10{,}5\,\mathrm{min}$ |
  | `phys-ein-zeitversatz-vergessen` | Späteren Start nicht berücksichtigt: $t$ statt $t - t_0$ | $x_\mathrm{A}(t) = v_\mathrm{A}\,t$ |
  | `phys-ein-zeitversatz-vorzeichen` | Späterer Start mit $t + t_0$ statt $t - t_0$ | $x_\mathrm{A}(t) = v_\mathrm{A}\,(t + t_0)$ |
  | `phys-ein-falsche-uhr` | Zeit ab dem Start des anderen Körpers gezählt | Auto $3\,\mathrm{min}$ später: Fahrzeit $9$ statt $6\,\mathrm{min}$ |
  | `phys-ein-anderer-koerper` | Strecke des anderen Körpers genommen | Güterzug und ICE wie oben: $s_\mathrm{G} = 10$ statt $4\,\mathrm{km}$ |
  | `phys-ein-binom` | Klammer $(t - t_0)^2$ falsch ausmultipliziert | $(t - 4)^2 = t^2 - 16$ |
  | `phys-ein-start-loesung` | Lösung beim oder vor dem Start genommen | Radfahrer $5\,\mathrm{m/s}$, Motorrad $1{,}5\,\mathrm{m/s^2}$ vier Sekunden später: $1{,}19$ statt $13{,}5\,\mathrm{s}$ |
  | `phys-ein-gleich-schnell` | Beim Einholen gleich schnell angenommen | Auto aus dem Stand holt Lkw mit $15\,\mathrm{m/s}$ ein: $15$ statt $30\,\mathrm{m/s}$ |
  | `phys-ein-abstand-treffpunkt` | Größten Abstand beim Treffpunkt gesucht | $x_\mathrm{A} = x_\mathrm{L}$, also $\Delta x = 0$ |
  | `phys-ein-abstand-start` | Größten Abstand beim Anfahren gesucht | $\Delta x_\text{max}$ bei $t = t_0$ |

  Dazu aus 2a-1 bis 2a-3 `phys-bew-vorzeichen` (Gegenverkehr mit $+v$), `-startort` (Abstand bzw. Vorsprung vergessen), `-kehrwert`,
  `-mal-statt-geteilt`, `-halb-vergessen`, `-umstellen-vorzeichen`, `-nicht-umgerechnet` (auch Minuten als Stunden), `-kmh-mal`, `-startzeit`
  (Uhrzeit als $t_0$), `phys-quad-nenner`, `-minus-b`, `-negative-zeit` und aus „Einheiten und Messwerte“ `phys-zeit-dezimal`. Denkfehler der
  Wissensfragen seit 2b-1: hintereinander mit der Summe, entgegen mit dem Unterschied der Geschwindigkeiten; nur die Geschwindigkeit eines
  Körpers zählt; Treffpunkt immer in der Mitte; Schnittpunkt im $x$-$t$-Diagramm als gleiche Geschwindigkeit; späterer Start ohne Zeitversatz;
  für jeden Körper eine eigene Uhr; beim Einholen gleich schnell; Abstand schrumpft sofort nach dem Anfahren; Ortsfunktion des Anfahrenden auch
  vor seinem Start.

  Seit Schritt 2b-2 (Katalogbeispiele in `phys/abschnitte.test.ts`; dort werden die Angaben aus dem Aufgabentext gelesen und das
  Ergebnis mit eigenen Formeln nachgerechnet, bei der Fahrt mit zwei Grenzen Längen und Höchstwerte in ihrer Reihenfolge):
  | Regel | Name | Katalogbeispiel |
  | --- | --- | --- |
  | `phys-abs-ort-statt-v` | Strecke statt Geschwindigkeit ausgerechnet | $1{,}5\,\mathrm{m/s^2}$ zwölf Sekunden: $108$ statt $18\,\mathrm{m/s}$ |
  | `phys-abs-mittel-statt-ende` | Mittlere statt End-Geschwindigkeit des Abschnitts | dasselbe: $9$ statt $18\,\mathrm{m/s}$ |
  | `phys-abs-a-weiter` | Beschleunigung des vorigen Abschnitts weitergerechnet | dann $20\,\mathrm{s}$ gleichförmig: $660$ statt $360\,\mathrm{m}$ |
  | `phys-abs-zeit-ab-start` | Zeit ab Start statt Dauer des Abschnitts | $18\,\mathrm{m/s} \cdot 32\,\mathrm{s} = 576$ statt $360\,\mathrm{m}$ |
  | `phys-abs-abschnitt-vergessen` | Einen Abschnitt nicht mitgezählt | $s = s_2$ statt $s_1 + s_2$ |
  | `phys-abs-ganz-gleichfoermig` | Mit der Höchstgeschwindigkeit über die ganze Zeit | $20\,\mathrm{m/s}$, $100\,\mathrm{s}$: $2000$ statt $1600\,\mathrm{m}$ |
  | `phys-abs-ganz-beschleunigt` | Mit der ersten Beschleunigung über die ganze Zeit | $s = \frac{1}{2}\,a_1\,(t_1 + t_2)^2$ |
  | `phys-abs-startwert` | Startwert des Abschnitts nicht übernommen | $v_2 = a_2\,t_2 = 8$ statt $26\,\mathrm{m/s}$ |
  | `phys-abs-reststrecke` | Ganze Strecke statt Strecke des Abschnitts | $\frac{1600\,\mathrm{m}}{20\,\mathrm{m/s}} = 80$ statt $60\,\mathrm{s}$ |
  | `phys-abs-strecke-statt-ort` | Zurückgelegte Strecke statt Höhe | $z_2 = s_1 + s_2$ statt $H - s_1 - s_2$ |
  | `phys-abs-diagramm-ort` | Form des $x$-$t$-Diagramms an der $v$-Achse | Skizze „steigt immer weiter“ |
  | `phys-abs-diagramm-a` | Form des $a$-$t$-Diagramms an der $v$-Achse | Skizze mit Stufen |
  | `phys-abs-diagramm-v` | Form des $v$-$t$-Diagramms an der $a$-Achse | Rakete: schräge Geraden statt Stufen |
  | `phys-abs-diagramm-bremsen` | Beim Bremsen steigende $v$-$t$-Gerade | Skizze „steigt weiter“ |
  | `phys-abs-bremsen-negativ` | Bremsen immer mit $a < 0$, auch beim Fallen | Schirm: $-12{,}6$ statt $+12{,}6\,\mathrm{m/s^2}$ |
  | `phys-abs-sinken-g` | Beim gleichmäßigen Sinken mit $a = -g$ | Skizze mit $-g$ im dritten Abschnitt |
  | `phys-abs-brennschluss-a-null` | Nach Brennschluss $a = 0$ | Skizze mit $0$ nach Brennschluss |
  | `phys-abs-gipfel-brennschluss` | Höchsten Punkt schon beim Brennschluss | $40\,\mathrm{m/s^2}$, $1{,}5\,\mathrm{s}$: $45$ statt $228\,\mathrm{m}$ |
  | `phys-abs-symmetrie` | Rückweg wie der Aufstieg nach Brennschluss | dasselbe: Aufprall $-60$ statt $-67{,}0\,\mathrm{m/s}$, Fall $6{,}1$ statt $6{,}8\,\mathrm{s}$ |
  | `phys-abs-endwert-null` | Bis zum Stillstand gerechnet | Schirm: $12{,}8$ statt $12{,}6\,\mathrm{m/s^2}$ |
  | `phys-abs-zu-schnell` | Lösung genommen, die nicht in die Fahrzeit passt | $d = 1200\,\mathrm{m}$, $T = 80\,\mathrm{s}$: $60$ statt $20\,\mathrm{m/s}$ |
  | `phys-abs-groessere-grenze` | Die größere der beiden Grenzen | Traktor $40\,\mathrm{km/h}$: $3{,}6$ statt $4{,}65\,\mathrm{min}$ |
  | `phys-abs-nur-limit` | Nur die Vorgabe der Strecke | dasselbe: $4{,}2\,\mathrm{min}$ |
  | `phys-abs-nur-hoechstwert` | Nur den Höchstwert des Fahrzeugs | dasselbe: $4{,}05\,\mathrm{min}$ |
  | `phys-abs-startversatz` | Späteren Start nicht mitgezählt | $30$ und $36\,\mathrm{min}$, $4\,\mathrm{min}$ später: $6$ statt $2\,\mathrm{min}$ |
  | `phys-abs-startversatz-vorzeichen` | Späteren Start zum Vorsprung dazugezählt | dasselbe: $10\,\mathrm{min}$ |

  Dazu aus 2a-1 bis 2a-3 `phys-bew-mal-statt-geteilt`, `-kehrwert`, `-halb-vergessen`, `-quadrat-vergessen`, `-formel-gleichfoermig` (mit
  End- statt mittlerer Geschwindigkeit), `-nicht-umgerechnet`, `-kmh-mal`, `-einheit-ergebnis`, `-mittel-der-geschwindigkeiten`, `-vorzeichen`,
  `-differenz-quadrat`, `-wurzel-vergessen`, `-umstellen-vorzeichen`, `phys-fall-plus-g`, `phys-quad-nenner`, `-minus-b` und aus „Einheiten
  und Messwerte“ `phys-zeit-dezimal`. Denkfehler der Wissensfragen seit 2b-2: jeder Abschnitt beginnt wieder im Stand; Geschwindigkeit
  springt an der Grenze; Beschleunigung kann nicht springen; $a$-$t$- wie $v$-$t$-Diagramm; Bremsen heißt immer $a < 0$; beim
  gleichmäßigen Sinken noch $-g$; nach Brennschluss steigt die Rakete nicht weiter; ohne Antrieb gleichförmig weiter; Aufprall so schnell
  wie beim Brennschluss; von zwei Höchstgeschwindigkeiten gilt die größere; zwei Grenzen miteinander verrechnet; Anfahren und Bremsen ohne
  Strecke; Angaben passen immer zusammen; Strecke an der Höhe des $v$-$t$-Diagramms abgelesen.

  Dazu aus „Einheiten und Messwerte“ `phys-zeit-dezimal` ($45\,\mathrm{min} = 0{,}45\,\mathrm{h}$, Pausen, Uhrzeiten) und
  `phys-vorsatz-falsch` ($1\,\mathrm{km} = 100\,\mathrm{m}$). Denkfehler der Wissensfragen seit 2a-1: gleichförmig mit gleichmäßig
  beschleunigt verwechselt; mittlere Geschwindigkeit als Mittelwert der Geschwindigkeiten, ohne Pausen, immer zwischen kleinster und
  größter, als Weg durch Zeit, $0$ als Stillstand gelesen; negative Geschwindigkeit als Bremsen oder als Ort links vom Nullpunkt;
  Nullpunkt muss am Start liegen; doppelte Geschwindigkeit, doppelte Zeit bzw. ein Viertel der Zeit; Geschwindigkeiten nur an der Zahl
  verglichen; Uhrzeit für $t$ eingesetzt; Ort für den zurückgelegten Weg gehalten; Masse für Strecke, Zeit und Geschwindigkeit
  gebraucht.

  Seit Schritt 2b-3 (Katalogbeispiele in `phys/funktionen.test.ts`; dort werden Funktion, Zeiten, Startwerte und Messwerte aus dem
  Aufgabentext gelesen und unabhängig nachgerechnet: Ableitung als Differenzenquotient, Integrale mit der Simpsonregel, Umkehrpunkte durch
  Absuchen, Weg als Integral über $|v|$):
  | Regel | Name | Katalogbeispiel |
  | --- | --- | --- |
  | `phys-fkt-hochzahl-nicht-vor` | Beim Ableiten die Hochzahl nicht als Faktor davorgeschrieben | $(2\,t^3)' = 2\,t^2$ |
  | `phys-fkt-hochzahl-bleibt` | Beim Ableiten die Hochzahl nicht verringert | $(2\,t^3)' = 6\,t^3$ |
  | `phys-fkt-konstante-bleibt` | Beim Ableiten das Glied ohne $t$ stehen gelassen | $(t^2 + 5)' = 2\,t + 5$ |
  | `phys-fkt-integriert-statt-abgeleitet` | Integriert statt abgeleitet | $v(t) = \int x(t)\,\mathrm{d}t$ |
  | `phys-fkt-abgeleitet-statt-integriert` | Abgeleitet statt integriert | $x(t) = \dot v(t) + x_0$ |
  | `phys-fkt-nicht-geteilt` | Beim Integrieren nicht durch die neue Hochzahl geteilt | $\int 6\,t^2\,\mathrm{d}t = 6\,t^3$ statt $2\,t^3$ |
  | `phys-fkt-startwert-vergessen` | Startwert vergessen (Startort bzw. Startgeschwindigkeit) | $x(t) = v\,t$ statt $v\,t + x_0$ |
  | `phys-fkt-startwerte-vertauscht` | Startort und Startgeschwindigkeit vertauscht | $v(t) = \int a\,\mathrm{d}t + x_0$ |
  | `phys-fkt-konstante-am-start` | Bekannten Ort als Konstante genommen | $v(t) = 2\,t + 3$, $x(2\,\mathrm{s}) = 10\,\mathrm{m}$: $C = 10$ statt $0\,\mathrm{m}$ |
  | `phys-fkt-konstante-vorzeichen` | Konstante mit falschem Vorzeichen | dasselbe: $C = 20\,\mathrm{m}$ |
  | `phys-fkt-quadrat-vergessen` | Beim Einsetzen die Hochzahl vergessen | $x(t) = 2\,t^2 + 4$ bei $3\,\mathrm{s}$: $10$ statt $22\,\mathrm{m}$ |
  | `phys-fkt-quadrat-als-doppelt` | $t^2$ als $2\,t$ gerechnet | dasselbe: $16$ statt $22\,\mathrm{m}$ |
  | `phys-fkt-startort-mitgezaehlt` | Ort statt zurückgelegter Strecke | dasselbe: $22$ statt $18\,\mathrm{m}$ |
  | `phys-fkt-falsche-funktion` | In die Funktion einer anderen Größe eingesetzt | $v(t_1) = x(t_1)$ |
  | `phys-fkt-mittel-statt-momentan` | Mittlere statt momentaner Geschwindigkeit | $v(t_1) = \frac{x(t_1) - x(0)}{t_1}$ |
  | `phys-fkt-momentan-statt-mittel` | Momentane statt mittlerer Geschwindigkeit | $x = t^3$ von $1$ bis $3\,\mathrm{s}$: $27$ statt $13\,\mathrm{m/s}$ |
  | `phys-fkt-mittel-der-endwerte` | Mittelwert der Geschwindigkeiten an den Enden | dasselbe: $15$ statt $13\,\mathrm{m/s}$ |
  | `phys-fkt-nur-endort` | Nur den Endort statt der Verschiebung | dasselbe: $\Delta x = 27$ statt $26\,\mathrm{m}$ |
  | `phys-fkt-differenz-falsch-herum` | Unterschied falsch herum gebildet | dasselbe: $-26$ statt $26\,\mathrm{m}$ |
  | `phys-fkt-durch-endzeit` | Durch die Endzeit statt durch die Zeitspanne geteilt | dasselbe: $8{,}67$ statt $13\,\mathrm{m/s}$ |
  | `phys-fkt-koeffizient-als-a` | Zahl vor $t^2$ als Beschleunigung | $x = 1{,}5\,t^2$: $1{,}5$ statt $3\,\mathrm{m/s^2}$ |
  | `phys-fkt-v-durch-t` | Beschleunigung als $\frac{v}{t}$ | $v = 3\,t^2 + 2$ bei $2\,\mathrm{s}$: $7$ statt $12\,\mathrm{m/s^2}$ |
  | `phys-fkt-bedingung-a` | Umkehrpunkt mit $a = 0$ gesucht | Umkehr: $a(t) = 0$ |
  | `phys-fkt-bedingung-v` | Größte Geschwindigkeit mit $v = 0$ gesucht | $v_\text{max}$: $v(t) = 0$ |
  | `phys-fkt-bedingung-x` | Bedingung beim Ort gesucht | Umkehr: $x(t) = 0$ |
  | `phys-fkt-spaetere-umkehr` | Die spätere Umkehr statt der ersten | $v = 3\,(t - 1)(t - 4)$: $4$ statt $1\,\mathrm{s}$ |
  | `phys-fkt-weg-gleich-verschiebung` | Weg mit Umkehr wie die Verschiebung | $0 \to 4\,\mathrm{m} \to 1\,\mathrm{m}$: $1$ statt $7\,\mathrm{m}$ |
  | `phys-fkt-weg-ohne-rueckweg` | Nur den Weg bis zur Umkehr gezählt | dasselbe: $4$ statt $7\,\mathrm{m}$ |
  | `phys-fkt-ursprungsgerade` | Gerade durch den Nullpunkt angenommen | $(2\,\mathrm{s} \mid 9\,\mathrm{m})$, $(6\,\mathrm{s} \mid 21\,\mathrm{m})$: $3{,}5$ statt $3\,\mathrm{m/s}$ |
  | `phys-fkt-steigung-kehrwert` | Steigung falsch herum | dasselbe: $0{,}333$ statt $3\,\mathrm{m/s}$ |
  | `phys-fkt-erster-messwert` | Ersten Messwert als Startwert | dasselbe: $x_0 = 9$ statt $3\,\mathrm{m}$ |
  | `phys-fkt-achsenabschnitt-vorzeichen` | Achsenabschnitt in die falsche Richtung | dasselbe: $x_0 = 15$ statt $3\,\mathrm{m}$ |
  | `phys-fkt-steigung-achsenabschnitt-vertauscht` | Steigung und Achsenabschnitt vertauscht | $x(t) = 5\,t + 2$ statt $2\,t + 5$ |

  Dazu aus 2a-1 bis 2b-2 `phys-bew-vorzeichen` (fallende Messgerade mit $+v$, Betrag statt $v(t_1)$ mit Vorzeichen), `-mal-statt-geteilt`, `-halb-vergessen` (Ortsfunktion aus
  Messpunkten der Geschwindigkeit), `phys-quad-nenner`, `-minus-b`, `-negative-zeit` (Umkehrpunkt). Denkfehler der Wissensfragen seit 2b-3:
  mittlere und momentane Geschwindigkeit verwechselt; erste Ableitung als Beschleunigung; Ableiten und Integrieren verwechselt; Zahl vor
  $t^2$ als Beschleunigung; Konstante beim Integrieren weggelassen; Startort und Startgeschwindigkeit verwechselt; Gerade durch Messpunkte
  immer durch den Nullpunkt; Achsenabschnitt als Geschwindigkeit; großer Ort heißt große Geschwindigkeit; Beschleunigung immer $\frac{v}{t}$;
  Umkehr am Nullpunkt; Weg bei Umkehr wie die Verschiebung.
- **Diagramme:** Sekante statt Tangente; Ortswert als Geschwindigkeit gelesen; Fläche und Steigung verwechselt; Startwert
  beim Integrieren vergessen; Fläche aus Rechtecken statt Trapezen.
- **Würfe:** Weite mit der Höhe statt mit der Zeit gerechnet; sin und cos vertauscht; mit $\cos\varphi$ malgenommen statt
  geteilt; Rechner im Bogenmaß; $\sin\varphi$ statt $\sin 2\varphi$; Quadrat am Sinus vergessen; $\frac12$ bei $h_s$
  vergessen; Weitenformel bei anderer Landehöhe; $v_{0z} = \frac{\Delta z}{t}$; nur eine Grenze bestimmt; Winkel gegen
  die Senkrechte statt gegen den Boden.
- **Drehbewegungen:** Durchmesser statt Radius; mit Grad gerechnet; Umdrehungen und rad verwechselt; $\omega = f$;
  Periode nicht in Sekunden; $2\pi$ oder 60 vergessen; $\alpha$ gleich dem Koeffizienten statt doppelt so groß;
  $a_t + a_r$ einfach addiert; $a_r$ vergessen; $\omega_0$ statt $\omega(t)$; $\vec r \times \vec\omega$; gleiches
  $\omega$ bei Zahnrädern; Bremszeit $\frac{\theta}{\omega_0}$.
- **Kräfte:** Masse und Gewicht verwechselt; $g$ vergessen oder doppelt; $r$ nicht quadriert oder als Höhe über dem Boden;
  sin und cos bei der Zerlegung vertauscht; $F_N = mg$ auf der Schräge; $\mu_H$ statt $\mu_G$ beim Gleiten; Haftreibung
  immer gleich $\mu_H F_N$; Seilkraft gleich dem Gewicht; $a = g$ an der Rolle; falsche Teilmasse in der Kette; Federn
  parallel und in Reihe vertauscht; Aufzug nach der Fahrtrichtung statt nach der Beschleunigung; $\frac vr$ statt
  $\frac{v^2}{r}$; Masse auf der Drehscheibe nicht gekürzt.
  Seit 3a-2 (`phys-kb-…`, Katalogbeispiele in `phys/grundgesetz.test.ts` über die Gegenprobe): bei $F = m\,a$ mal und geteilt verwechselt,
  falsch herum umgestellt, $g$ eingemischt ($m\,g$ statt $m\,a$); entgegengesetzte Kräfte addiert, gleichgerichtete abgezogen, eine Kraft
  vergessen; Masse nicht in Kilogramm; Fahrwiderstand mit falschem Vorzeichen; Masse in der allgemeinen Lösung vergessen; Grenzfall falsch
  gelesen. Denkfehler: Masse und Kraft verwechselt, mehr Masse beschleunigt oder bremst besser, Masse spielt keine Rolle, bei gleichbleibender
  Geschwindigkeit keine Antriebskraft, größte Kraft als resultierende, Kräfte ohne Richtung addiert.
  Seit 3b-1 (`phys-zer-…`, Katalogbeispiele in `phys/zerlegen.test.ts` über die Gegenprobe): Beträge addiert, Beträge abgezogen, Wurzel
  vergessen, gerechnet wie bei rechtem Winkel, Minus statt Plus im Kräfteparallelogramm (Winkel des Kraftecks), Winkel gegen die falsche
  Bezugsrichtung, Sinus mit zwei Katheten, Anteil von $F_2$ längs $F_1$ vergessen, Quadrant übersehen, sin und cos vertauscht, Winkel gegen die
  Senkrechte wie gegen die Waagerechte, ganze Kraft statt Komponente, Taschenrechner im Bogenmaß, Vorzeichen der Komponenten nicht beachtet,
  haltende Kraft nicht umgedreht, Faktor 2 bei zwei Seilen vergessen, Last gleichmäßig verteilt, Winkel der Seile vertauscht, ganze statt halbe
  Spannweite, Ablenkwinkel statt Winkel zwischen den Seilkräften, nur eine Seilkraft auf die Achse. Denkfehler: Resultierende immer größer,
  immer Pythagoras, Komponenten als zusätzliche Kräfte, Komponente quer zur Bewegung wirkungslos, Reihenfolge im Krafteck, jedes Seil trägt
  die Hälfte, flaches Seil trägt leichter, Kraft auf eine Umlenkrolle unterschätzt, Seilkräfte an der Rolle in Laufrichtung.
  Seit 3b-2 (`phys-rol-…`, Katalogbeispiele in `phys/rollen.test.ts` über die Gegenprobe): hängender Körper fällt frei ($a = g$), nur eine
  Masse beschleunigt, falsche Masse treibt an, Gewichtskraft des anderen Körpers vergessen, Seilkraft gleich der Gewichtskraft, Seilkraft
  mit beiden Massen, Richtung der Beschleunigung im Ansatz vertauscht, Gewichtskraft am hängenden Körper vergessen, Reibung mit der falschen
  Masse, Reibung auch am hängenden Körper, Reibung mit falschem Vorzeichen, Reibung vergessen, Gleitreibungszahl beim Haften,
  Haftreibungszahl beim Gleiten, Haftreibung immer $\mu_\mathrm{H} F_\mathrm{N}$, Haftreibung ohne Höchstwert, Gleitreibung gleich der
  Last, „setzt sich immer in Bewegung“, Massen statt Kräfte verglichen, Verhältnis der Massen umgedreht, Masse vor dem Seil, nur der nächste Körper, Körper vor dem Seil mitgezählt, ganze Zugkraft in
  jedem Seil, hinterstes Seil trägt am meisten; dazu Wurzel vergessen (neu in „Kräfte“), Faktor 2, Kehrwert, Grenzfall, Masse nicht in kg,
  Vorsatz, Masse statt Gewicht. Denkfehler: feste Rolle spart Kraft, Seilkraft auf beiden Seiten verschieden, Seilkraft gleich dem Gewicht,
  Seilkraft größer, gleiches $a$ gleiche resultierende Kraft, hängender Körper fällt mit $g$, Masse kürzt sich, Masse auf dem glatten Tisch
  egal, hinterstes Seil, gleiche Kraft in jedem Seil, gleich schwere Körper kehren zurück, tiefer hängender zieht stärker, Reibung ändert
  den Anteil der Seilkraft.
  Seit 3c-1 (`phys-se-…`, Katalogbeispiele in `phys/ebene.test.ts` über eigene Formeln je Fehler): sin und cos vertauscht, ganze Gewichtskraft
  statt Hangabtrieb, Hangabtrieb mit tan, Normalkraft $m\,g$ auf der Schräge, sin und tan bei den Maßen verwechselt, Höhe und Seite am Winkel
  vertauscht, Prozent als Grad, $a = g$
  auf der Ebene, Hangabtrieb im Ansatz vergessen, waagerechte Kraft wie eine Kraft längs der Ebene, Normalkraft trotz zusätzlicher Kraft nicht
  angepasst, Höhe und Strecke verwechselt, Reibung in die falsche Richtung, „rutscht immer“, „die Masse entscheidet“, $\mu_\mathrm{G} = \tan\alpha$
  trotz Beschleunigung. Denkfehler: steilere Ebene, größere Normalkraft; Festhalten braucht die ganze Gewichtskraft; Hinaufziehen braucht mehr
  als Festhalten; Prozent sind Grad; 100 % sind senkrecht; schwerer bzw. leichter Körper rutscht früher; Haftreibung immer am Höchstwert;
  schwerer Körper wird auf glatter Ebene schneller; $a = g$; Reibung immer hinauf; beim Hinaufgleiten keine Reibung; auf flacher bzw.
  steiler Rampe höher; Normalkraft nur von der Gewichtskraft; waagerechte Haltekraft entlastet die Ebene.
  Seit 3c-2 (`phys-rb-…`, Katalogbeispiele in `phys/reibung.test.ts` über eigene Formeln je Fehler): Reibungszahl vergessen, Reibungszahl als
  Kehrwert, „jede Kraft setzt ihn in Bewegung“, Kraft nicht durch die Masse geteilt, $g$ vergessen, Haft- und Gleitreibung bei der Messung
  vertauscht, Zugkraft statt Reibungskraft abgelesen, nur eine der Massen (Wagen oder Ladung), mit ABS Gleitreibung und blockiert
  Haftreibung, Differenz der Kehrwerte als Kehrwert der Differenz, Normalkraft beim schrägen Ziehen nicht angepasst, Teil quer zum Boden mit
  falschem Vorzeichen, günstigster Winkel mit $\tan\beta = \frac{1}{\mu}$, mit $\sin\beta = \mu$ bzw. immer $45^\circ$. Denkfehler: größere Fläche, mehr Reibung;
  kleine Fläche, mehr Reibung; Reibungszahlen immer kleiner als 1; Gleitreibung größer als Haftreibung; Reibung bei jeder Berührung; ruhender
  Körper immer mit größter Haftreibung; Reibungszahl hängt von der Masse ab; Rollreibung durch Rutschen bzw. wie Gleitreibung; Rollreibung
  die größte; Stick-Slip durch Unebenheiten; trockene Gleitreibung wächst mit dem Tempo; großer Unterschied hilft gegen Stick-Slip; im
  geschmierten Lager sinkt die Reibung immer weiter bzw. hängt nicht vom Tempo ab; Mischreibung schon ganz getrennt; schwerer Wagen bremst
  länger bzw. kürzer; blockierte Räder bremsen am stärksten; schräg ziehen und schieben gleich schwer; von oben schieben spart Kraft.
  Seit 3d-1 (`phys-af-…`, Katalogbeispiele in `phys/aufzug.test.ts` über eigene Formeln je Fehler): nach der Fahrtrichtung statt nach der
  Beschleunigung geurteilt, Vorzeichen der Beschleunigung falsch, Beschleunigung mit der Richtung verwechselt, in die man gedrückt wird,
  keine Beschleunigung beim Anfahren oder Bremsen, Beschleunigung vergessen (wie in Ruhe), Gewichtskraft vergessen, Anzeige der Waage in kg
  mit der Kraft in N verwechselt, Gewichtskraft nicht abgezogen, durch die angezeigte statt die wahre Masse geteilt, Masse der Kabine statt
  der Person, beim Vielfachen der Gewichtskraft die $1$ vergessen, Trägheitskraft in Richtung der Beschleunigung, Trägheitskraft mit der
  Gewichtskraft verwechselt, $g$ in die waagerechte Trägheitskraft gemischt, Ausschlag des Lots mit dem Sinus bzw. mit $\tan\varphi = \frac{g}{a}$.
  Denkfehler: im gleichmäßig fahrenden Aufzug ändert sich die Anzeige; im Aufzug ändern sich Masse bzw. Gewichtskraft; im freien Fall wirkt
  keine Gewichtskraft bzw. man drückt doppelt so stark; Trägheitskraft in Richtung der Beschleunigung bzw. als Gegenkraft nach dem 3. Axiom;
  Lot schlägt nach vorn aus, hängt immer senkrecht, hängt von der Masse ab; ob Ladung rutscht, hängt von der Masse ab; mit Gegengewicht
  braucht das Anfahren keine Kraft.
  Seit 3d-2 (`phys-kr-…`, Katalogbeispiele in `phys/kreis.test.ts` über eigene Formeln je Fehler): Geschwindigkeit nicht quadriert,
  Radius auf der falschen Seite des Bruchs, Formel falsch herum (Kehrwert), Kraft nach außen von außen betrachtet, Beschleunigung oder
  Kraft längs der Bahn, gleichförmige Kreisbewegung für unbeschleunigt gehalten, Gewichts- oder Normalkraft als Kraft zur Mitte, Umfang
  ohne $2\pi$, Durchmesser als Radius, Umdrehungen pro Minute nicht in pro Sekunde umgerechnet, Zentrifugalkraft zur Mitte, Zentrifugalkraft
  als Gegenkraft nach dem 3. Axiom, von außen und mitbewegt vermischt, Faktor 2 wie beim Bremsweg, Masse nicht gekürzt. Denkfehler:
  gleichförmige Kreisbewegung ist unbeschleunigt; ohne Halt fliegt ein Körper nach außen; der Schwung hält ihn auf dem Kreis;
  Zentrifugalkraft auch von außen; Zentripetalkraft als zusätzliche Kraft; doppeltes Tempo, doppelte Kraft; Zentrifugalkraft als
  Gegenkraft; die Masse entscheidet, ob ein Fahrzeug rutscht; auf der Drehscheibe rutscht es innen zuerst; am Rand des Karussells braucht
  es weniger Kraft; größte Geschwindigkeit wächst mindestens wie der Radius; auf einer Drehscheibe ist alles gleich schnell; die Kurve
  allein bestimmt die nötige Kraft.
  Seit 3b-3 (`phys-fed-…`, Katalogbeispiele in `phys/federn.test.ts` über eigene Formeln je Fehler): bei $F = D\,x$ mal und geteilt
  verwechselt, Kehrwert, Meter und cm bzw. mm nicht umgerechnet, $D$ in N/cm oder N/mm wie N/m eingesetzt, Länge und Auslenkung
  verwechselt, zusammengedrückte Feder länger gerechnet, Kräfte an beiden Enden addiert, auf beide Enden verteilt, „heben sich auf“,
  erste Messung als Länge ohne Last, parallel wie in Reihe, in Reihe wie parallel, Mittelwert der Federkonstanten, Kehrwert vergessen,
  Last auf parallele Federn gleich verteilt, Last auf Federn in Reihe verteilt, nur eine von mehreren gleichen Federn gezählt, Stück
  einer Feder weicher bzw. gleich hart, falsche Federn zusammengefasst, Vorzeichen beim Umstellen vergessen; dazu Masse statt Gewicht, Gramm als Kilogramm, $m\,g$ mal und
  geteilt verwechselt, Grenzfall. Denkfehler: doppelte Kraft viermal so weit, Länge statt Längenänderung proportional, steile Kennlinie
  weich, Federkraft vom Gewicht bzw. nur von der Form, parallele Federn je die halbe Last bzw. weicher, in Reihe je die halbe Last bzw.
  härter, Zug an beiden Enden doppelt, aufgehoben bzw. halbiert, Hooke für jede Feder, Hooke nur beim Ziehen, progressiv heißt
  nachgeben, ein Stück der Feder weicher bzw. gleich hart.
  Seit 3a-3 (`phys-grav-…`, Katalogbeispiele in `phys/gravitation.test.ts` über die Gegenprobe): Masse und Gewichtskraft verwechselt, mit $g$ der
  Erde statt des Himmelskörpers, Masse umgerechnet, als hinge sie vom Ort ab, Gewichtskraft statt Masse eingesetzt; Abstand nicht quadriert,
  Abstand der Oberflächen bzw. Höhe statt Abstand der Mittelpunkte, Höhe bzw. freien Abstand vergessen, Massen addiert, $g$ statt $G$, Abstand
  in den Zähler, Wurzel vergessen, Gravitationsgesetz falsch umgestellt. Denkfehler: Masse hängt vom Ort ab, Gewichtskraft überall gleich, im
  Weltraum oder ohne Luft keine Gravitation, Gravitation fällt einfach mit dem Abstand, Abstand von der Oberfläche, schwere Körper haben ein
  größeres $g$.
  Seit 3a-1 (`phys-fk-…`, `errorRules.ts`): im Freikörperbild Gegenkraft auf die Unterlage, Kraft auf einen anderen Körper, Kraft ohne
  Berührung, Kraft in Bewegungsrichtung, Hangabtrieb zusätzlich zur Gewichtskraft, Normalkraft senkrecht nach oben, Gewichtskraft senkrecht
  zur Ebene, Reibung falsch herum, Reibung ohne Grund, Trägheitskraft im ruhenden System, Seilkraft nicht längs des Seils; vergessen:
  Gewichtskraft, Kraft einer Fläche, Reibung, Seil oder Stange; resultierende Kraft in Bewegungsrichtung, $0$ trotz Beschleunigung, eine
  einzelne Kraft als resultierende, gegen die Bewegung bei gleichbleibender Geschwindigkeit; Kräfte gleich groß trotz Beschleunigung, größer
  und kleiner nach der Fahrtrichtung; beim 3. Axiom Gleichgewicht für actio und reactio gehalten, Gegenkraft einer anderen Wechselwirkung,
  keine Gegenkraft, Gegenkraft in dieselbe Richtung, anders groß.
- **Impuls:** Vorzeichen der Richtung; Höchstkraft mal Zeit; Rückprall nicht mitgezählt; Beträge statt Vektoren
  abgezogen.
- **Denkfehler der Wissensfragen** (seit 1a-1 in `phys/misconceptions/`: Umrechnungsfaktor hat den Wert der Zahl darin,
  Richtung des Faktors egal, km/h nach m/s mal 3,6, nur einen Teil der Einheit umgerechnet, Zeit wie im Zehnersystem,
  Fläche mit dem Faktor der Länge, Liter verwechselt, Umdrehung und Radiant, quadrierte Zeit nur einmal, Zahlen ohne
  Einheit verglichen, Mikro und Milli, kleine Vorsätze mit positiver Hochzahl, groß und klein egal, Hochzahlen beim
  Teilen addiert, Vorsätze weggelassen, Gramm als SI-Einheit; seit 1a-2: Grad Celsius als SI-Basiseinheit, Newton und Joule als
  Basiseinheiten, Stoffmenge und Masse, Formelzeichen und Einheit verwechselt, passende Einheiten als Beweis, Zahlen mit
  Einheit, Länge plus Zeit, falsche Einheit nachträglich passend gemacht, null Kelvin als Gefrierpunkt, negative Kelvin,
  Kelvin mit Gradzeichen, 273,15 bei Änderungen, Änderung hängt vom Start ab, Kelvin wie Fahrenheit, doppelte
  Celsius-Zahl doppelt so warm, Skalen gemischt, null Grad Fahrenheit als Gefrierpunkt, Fahrenheit-Grade so groß wie
  Celsius-Grade, nur auf die Zahlen geachtet): im Gipfel ist $a = 0$; $v_x$ wird beim Wurf kleiner; schwere Körper fallen
  schneller; ohne Kraft bleibt ein Körper stehen; Gewicht und Normalkraft sind actio und reactio; eine gleichförmige
  Kreisbewegung ist unbeschleunigt; die Zentrifugalkraft wirkt im ruhenden System; größere Fläche, mehr Reibung;
  Reibungszahlen sind immer kleiner als 1; Hooke gilt für jede Feder; Mitteln beseitigt auch systematische Abweichungen;
  Energie ist ein Vektor; der Ursprung muss am Startpunkt liegen.

## Festlegungen aus PHYSIK.md (mit diesem Plan bestätigt)

- Die mittlere Geschwindigkeit ist Verschiebung durch Zeit, auch bei Hin- und Rückweg.
- Rechenaufgaben werden mit Toleranz geprüft; signifikante Stellen nur in eigenen Aufgaben dazu.
- Angezeigt wird die Schreibweise der Folien und der Formelsammlung (z. B. $z$ für die Höhe beim Wurf, $\varphi$ für den
  Wurfwinkel, $\theta$ für den Drehwinkel); eingetippt werden beide Varianten erkannt.
- Die Zentrifugalkraft ist eine Trägheitskraft im mitbewegten System, keine Gegenkraft nach dem 3. Axiom.
- $g = 9{,}81\,\mathrm{m/s^2}$; $G$, Erdmasse und Erdradius wie in [PHYSIK.md](PHYSIK.md).
- Das Nachschlagewerk (M12, nach den Klausuren) wird vollständiger als das Blatt des Nutzers.

## Bekannte Risiken

- **Auswählen ist leichter als selbst rechnen.** Darum gibt es den freien Modus mit Zahl und Einheit, „Auf Papier
  gelöst“ in den Klausuraufgaben und die Probeklausur mit Uhr.
- **Situationen in Worten** klingen schnell hölzern, wenn sie aus Bausteinen zusammengesetzt werden. Darum bekommt jede
  Situation selbst geschriebene Sätze, in die nur Zahlen und Namen kommen; Tests prüfen auf Platzhalter, Einheiten mit
  KaTeX und eine Länge, die am Handy lesbar bleibt.
- **Unterlagen fehlen** für Schwingungen (und für Drehimpuls und Rollen; Folien zu Trägheitsmoment, Energie und Stößen kamen
  am 20.11.2026), und es gibt keine Altklausur. Darum
  kommen diese Teile zuletzt, und die Punkte sind Schätzungen, bis eine Altklausur da ist.
- **Zusammenarbeit mit Spur C:** Freikörperbild und schiefe Ebene braucht auch die Technische Mechanik (M11,
  Freischneiden). Wer zuerst baut, legt die Zeichnung allgemein unter `src/ui/draw/` an; die andere Spur nutzt sie
  ([SPUREN.md](SPUREN.md), „Wiederverwenden statt neu erfinden“).

## Antworten des Nutzers (15.11.2026)

Gefragt waren: 1. Passt der Entwurf? 2. Erst Bewegungen und Würfe, dann die Kräfte, oder die Kräfte früher? 3. Passen
für die Probeklausur 90 Minuten, 100 Punkte, bestanden ab 40, mit Taschenrechner? 4. Wann ist der Eingangstest, was kommt
dran?

1. **Aussehen und Aufbau:** „Aussehen passt“. Damit ist der Plan freigegeben.
2. **Reihenfolge:** „Nein“, nicht eindeutig, weil die Frage zwei Möglichkeiten in einem Satz nannte. Rückfrage „Sollen
   die Kräfte früher kommen, also direkt nach den Bewegungen und vor Diagrammen und Würfen?“: „Ja“. Die Schritte sind
   entsprechend umgestellt (Kräfte jetzt Schritt 3).
3. **Klausur:** „Passt“ (90 Minuten, 100 Punkte, bestanden ab 40, mit Taschenrechner, Formelsammlung der App).
4. **Eingangstest:** „In drei Wochen“ (Anfang Dezember 2026); was drankommt, ist noch offen.

## Offene Fragen an den Nutzer

Keine. Nicht dringend, aber hilfreich, sobald du sie hast: was im Eingangstest drankommt, Folien zu Schwingungen, das Übungsblatt zu den Kräften und Altklausuren.
