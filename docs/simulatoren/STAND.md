# Werkzeuge und Simulatoren: Stand (M16)

Idee des Nutzers, 02.01.2027: ein eigener Knopf „Werkzeuge“ unten in der Leiste. Die Seite ist aufgebaut wie die Startseite (Fächer als
Kacheln), in den Fächern stehen aber Werkzeuge statt Lernthemen: Simulatoren, später Graphen zeichnen (auch in 3D) und Rechner.
Entwurf als Bild gezeigt und freigegeben am 02.01.2027. Regeln für neue Simulatoren:
[simulator-regeln.md](../konstruktion/simulator-regeln.md); Notizen zum Aufbau im Code: `.claude/rules/werkzeuge.md`.

## Schritt 1: Seite „Werkzeuge“ mit 13 Simulatoren (fertig 02.01.2027)

| Fach | Gruppe | Simulator | Seite in `public/simulatoren/` | Link auf den Themen |
| --- | --- | --- | --- | --- |
| Werkstoffkunde | Werkstoffprüfung | Zugversuch | `zugversuch.html` | Zugversuch |
| | | Härteprüfung | `haerte.html` | Härteprüfung (kommt noch) |
| | | Kerbschlagbiegeversuch | `kerbschlag.html` | Kerbschlagbiegeversuch (kommt noch) |
| | | Dauerschwingversuch | `woehler.html` | Schwingfestigkeit (kommt noch) |
| | Stahl und Wärmebehandlung | Eisen-Kohlenstoff-Diagramm | `eisen-kohlenstoff.html` | Eisen-Kohlenstoff-Diagramm (kommt noch) |
| | | Härten | `haerten.html` | Wärmebehandlung (kommt noch) |
| | | Anlassen und Vergüten | `anlassen.html` | Wärmebehandlung (kommt noch) |
| | | Werkstoffbezeichnungen | `bezeichnungen.html` | Stähle bezeichnen und anwenden (kommt noch) |
| | Atome und Kristalle | Bindungskurve | `bindung.html` | Bindung und Kristallgitter (kommt noch) |
| | | Kristall unter Schub | `kristall.html` | Gitterfehler und Diffusion (kommt noch) |
| | | Diffusion | `diffusion.html` | Gitterfehler und Diffusion (kommt noch) |
| Chemie 1 | Simulatoren | Säuren, Basen, Titration | `saeuren.html` | pH-Wert, Puffer und Titration (kommen noch) |
| | | Chemisches Gleichgewicht | `gleichgewicht.html` | Chemisches Gleichgewicht |
| Technische Mechanik 1 | Lagerkräfte | Last verschieben (Spielwiese, seit M11 Schritt 1b-3) | – | Lagerkräfte |

„Kommt noch“ heißt: Der Link „Im Simulator ausprobieren“ erscheint von selbst, sobald das Thema eine eigene Seite hat.

**Woher:** Die Seiten hat der Nutzer bis zum 09.12.2026 auf claude.ai bauen lassen, gleich so, dass sie in die App passen. Rechnung, Bild
und Bedienung sind übernommen wie gebaut. Geändert beim Einbau:
- **Eigene Zahlen statt Beispielen aus den Unterlagen** (das Repo ist öffentlich), neu gerechnet und unabhängig nachgerechnet: Kerbschlag
  „Selbst nachrechnen“ (22 kg, 1,35 m, 0,60 m: 161,9 J, 202,3 J/cm², 5,15 m/s); Säuren „Fertige Fälle“ Brezellauge (1 mol/L: pH 14,0),
  Salmiakgeist (2 mol/L: 11,8), Ameisensäure (0,5 mol/L: 2,1), Phosphatpuffer (0,05 und 0,10 mol: 7,5), Entkalken (30 g Kalk, 2 mol/L:
  0,3 L); Eisen-Kohlenstoff-Diagramm beginnt mit 0,3 % C (35,9 % Perlit). Die Kopie der pK_S-Tabelle ist weg. Der Schalter zwischen
  Werten der Vorlesung und Literaturwerten bleibt.
- **Nichts von außen:** Die Schrift Inter liegt in `public/simulatoren/schrift/` statt bei Google.
- **Hell und dunkel** nach der Einstellung der App.
- **Kristall unter Schub, Diffusion:** alle Knöpfe mindestens 44 px; Diffusion startet erst auf Knopfdruck.

**Abnahme:** Werkstoffbezeichnungen (Simulator 13) hat der Nutzer noch nicht abgenommen; er kann jetzt in der App schauen.

## Danach (nach den Klausuren, je mit eigenem Plan und Entwurf)

- **Graphen zeichnen** unter „Mathematik MB1“: Funktion eintippen, Kurve sehen; Flächen in 3D zum Drehen. Zusammen mit M6b (gemeinsame
  Zeichen-Grundlage für Graphen).
- **Konstruktion 1:** Simulatoren K1 bis K6 und Rechner W1 bis W8
  ([simulator-bauauftraege-konstruktion.md](../konstruktion/simulator-bauauftraege-konstruktion.md)).
- **Werkstoffkunde:** Gusseisen (Auftrag 16, Rechenkern geprüft), Aushärten von Aluminium (17), Kunststoffe (18).
