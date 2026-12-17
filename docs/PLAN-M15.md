# M15: Konstruktion 1 (und was aus CAx 1 in die App passt)

Wunsch des Nutzers (20.11.2026): die App ausdrücklich für das Maschinenbau-Studium an der THU; als Nächstes das noch
fehlende Modul des 1. Semesters, **Konstruktion 1** (Fertigungsverfahren und fertigungsgerechtes Gestalten). Erst wird der
laufende Plan der vier Spuren fertig, dann kommt M15. Ausnahme: Liegt die Klausur Konstruktion 1 im selben Zeitraum wie die
anderen (25.01. bis 12.02.2027): **ja**, aber der Nutzer will trotzdem erst die vier Spuren fertig haben (20.11.2026).

Dieser Plan ist ein **Rahmen**. Den genauen Plan mit Schritten und Entwurf zum Ansehen schreibt die erste Sitzung von M15,
nachdem der Nutzer die Unterlagen hochgeladen hat (Schritt 0). Bis dahin gilt, was im Modulhandbuch steht
([STUDIENPLAN.md](STUDIENPLAN.md), „Konstruktion 1“). Seit 17.12.2026 liegen die Notizen aus dem claude.ai-Projekt in
[konstruktion/](konstruktion/): Übersicht der Unterlagen, Lernaufgaben L1 bis L9, Werkzeuge W1 bis W8, Simulator-Aufträge
K1 bis K6 und die Regeln für Simulatoren. Die erste Sitzung von M15 liest sie zuerst.

## Inhalt laut Modulhandbuch

Überblick über die Fertigungsverfahren in Hauptgruppen (Urformen, Umformen, Trennen, Fügen, Beschichten) mit Vor- und
Nachteilen, Qualität und Wirtschaftlichkeit; fertigungsgerechtes Gestalten je Verfahren (Gießen, Biegen, Fräsen, Drehen,
Bohren, Schweißen, Nieten, Schrauben, Lackieren); Grundzüge des technischen Zeichnens mit Toleranzen, Passungen und
Oberflächenrauheit. Klausur 90 Minuten.

## Aufbau (gleich nach dem Schema von M14, wie Chemie)

Vorschlag, bis die Unterlagen da sind; Gebiete und Namen richten sich danach nach dem Skript.

| Gebiet | Themen (Unterthemen zum Ankreuzen) | Art der Aufgaben |
| --- | --- | --- |
| Fertigungsverfahren | Einteilung in Hauptgruppen · Urformen (Gießen, Sintern) · Umformen (Biegen, Tiefziehen, Schmieden) · Trennen (Drehen, Fräsen, Bohren, Schleifen) · Fügen (Schweißen, Nieten, Schrauben, Kleben) · Beschichten (Lackieren) · Verfahren wählen (Stückzahl, Qualität, Kosten) | Wissensfragen wie Chemie (zuordnen, ordnen, Vor- und Nachteile, „Welches Verfahren passt zu diesem Bauteil?“), Bilder der Verfahren selbst gezeichnet |
| Fertigungsgerechtes Gestalten | gießgerecht · biegegerecht · zerspanungsgerecht · schweißgerecht · montagegerecht | „Gut oder schlecht?“ an selbst gezeichneten Bauteilen, „Was ist hier falsch?“ antippen, bessere Gestalt wählen |
| Technisches Zeichnen | Toleranzen · Passungen (Spiel, Übergang, Übermaß; Einheitsbohrung und Einheitswelle) · Oberflächenangaben | Rechnungen aus der Engine (Höchst- und Mindestmaß, Höchst- und Mindestspiel bzw. Übermaß, Art der Passung), Bild der Toleranzfelder von Bohrung und Welle als Balken; Zeichnungsangaben lesen |
| Klausurmodus | Klausur-Karte, Klausuraufgaben, Probeklausur | wie in Chemie und M13, gebaut aus den Altklausuren |

Feste Regeln wie bei den anderen Fächern: Unterlagen nie ins Repo, alles in eigenen Worten, Bilder selbst gezeichnet;
Zahlen für Toleranzen nur aus dem Skript oder frei zugänglichen Tabellen, mit Quelle im Code; Rechnungen rechnet die Engine.

**CAx 1** (Prüfung 30 Minuten): Die Bedienung des CAD-Programms lässt sich in der App nicht üben. Passend wäre
„Räumliches Vorstellen“: Welche Vorder-, Seiten- und Draufsicht gehört zu diesem Körper? (mit der räumlichen Ansicht aus
M7). Ob das kommt, entscheidet der Nutzer, wenn er die Unterlagen gesehen hat.

## Schritte (Rahmen)

0. **Unterlagen:** Der Nutzer lädt Skript, Übungen und Altklausuren in einer eigenen Sitzung hoch. Die Sitzung schreibt
   `docs/KONSTRUKTION.md` in eigenen Worten (Aufbau des Skripts, Aufgabenarten, Rechenschemata, Klausur: Aufbau und Gewicht),
   so wie PHYSIK.md und MECHANIK.md.
1. **Plan mit Entwurf** zum Ansehen (Gebiete, Themen, Stufen, Bilder, Klausurmodus); Freigabe durch den Nutzer.
2. Ab dann je Gebiet ein bis drei Schritte wie bei Werkstoffkunde; zuerst das, was in der Klausur am meisten Punkte bringt.

## Danach (Ausblick, noch kein Plan)

Die App wächst mit dem Studium: Zu jedem Semester kommen dessen Module nach demselben Schema dazu (2. Semester:
Mathematik 2, Physik 2, Technische Mechanik 2: Festigkeitslehre, Konstruktion 2; Liste in STUDIENPLAN.md), jedes mit den
Unterlagen des Nutzers. Die Startseite ordnet die Fächer dann nach Semestern (gehört zu M14).

## Fragen an den Nutzer

1. **Wann ist die Klausur Konstruktion 1?** **Antwort (20.11.2026):** im selben Zeitraum wie die anderen (25.01. bis
   12.02.2027). Trotzdem erst die vier laufenden Spuren ganz fertig, dann M15 (Entscheidung des Nutzers); der Aufbau wie in
   Chemie passt.
2. **CAx 1:** „Räumliches Vorstellen“ dazunehmen, wenn die Unterlagen es hergeben?
