# Spuren: paralleles Arbeiten bis zu den Klausuren

Wunsch des Nutzers (15.11.2026): Alle vier Klausuren des 1. Semesters liegen zwischen dem 25.01. und dem
12.02.2027 (Mathematik 1, Physik 1 mit Chemie, Technische Mechanik 1, Werkstoffkunde). Nacheinander reicht die
Zeit nicht, deshalb arbeiten bis dahin vier **Spuren** gleichzeitig, je eine Sitzung. Geplante Aufgaben starten
die Sitzungen stündlich von selbst (seit 15.11.2026, 17 Uhr; vorher alle zwei Stunden); der Nutzer greift nur bei wichtigen Entscheidungen ein.

## Die Spuren

| Spur | Fach | Plan | Jetzt | Danach |
|---|---|---|---|---|
| A | Mathematik 1 | [PLAN-M13.md](PLAN-M13.md) (freigegeben) | M13 Schritt 5a-2b fertig (16.11.2026, Klausuraufgabe „Umkehrfunktion“ auch mit Parameter), als Nächstes 5a-3 (Baustein „Definitionsbereich und Wertemenge“), dann 5a-4 (Bild „Spiegeln“) | M13 fertig: anhalten und den Nutzer fragen; dann läuft Spur B |
| B | Physik 1 mit Chemie (einmal am Tag) | [PHYSIK.md](PHYSIK.md) → [PLAN-M10.md](PLAN-M10.md) (freigegeben 15.11.2026); Chemie: [PLAN-M4.md](PLAN-M4.md) | M10 Schritt 1b-1 fertig (16.11.2026, signifikante Stellen), als Nächstes 1b-2 (Messreihen, Messabweichungen), dann 1b-3, dann 2 (Reihenfolge: Einheiten, Bewegungen, Kräfte, Diagramme, Würfe, Klausurmodus, …) | M10 bauen, mit Klausurmodus; Chemie N3 und N4, sobald der Nutzer die Skripte hochlädt; N2b bis N2f und N5, wenn M10 auf etwas wartet |
| C | Technische Mechanik 1 | [MECHANIK.md](MECHANIK.md) → [PLAN-M11.md](PLAN-M11.md) (freigegeben) | M11 Schritt 2c-1 fertig (17.11.2026, Freischneiden Stufe 4: zwei Teile mit Gelenk), als Nächstes 2c-2 (Stufe 5: drei Teile, Walzen, Leiter mit Seil), dann 2c-3 (frei an mehreren Teilen), 2d, 3 | M11 bauen, mit Klausurmodus; danach läuft Spur D |
| D | Werkstoffkunde (einmal am Tag) | [WERKSTOFFKUNDE.md](WERKSTOFFKUNDE.md) → [PLAN-M5.md](PLAN-M5.md) (freigegeben 15.11.2026) | M5 Schritt 2a fertig (16.11.2026, von Hand gestartet: Engine für Zweistoffsysteme, Diagramm zum Anfassen auf drei Lernkarten), als Nächstes 2b (Thema „Zustandsdiagramme lesen“ spielbar), dann 2c | M5 bauen; Kapitel 8 bis 15, sobald sie erscheinen |

**Takt** (vom Nutzer eingestellt, 16.11.2026, wegen des Nutzungslimits): **A und C stündlich**, **B und D einmal am Tag
(3 Uhr nachts)**; der Nutzer startet B oder D zusätzlich von Hand. Bricht eine Sitzung am Nutzungslimit ab, bleibt ihr
Schild „besetzt“ stehen, bis es nach drei Stunden abläuft (oder der Koordinator es auf „frei“ setzt). Nach den Klausuren: M12
(Nachschlagewerk), M6b (Bilder in Mathe), Rest von M6, M9. Was ein Fach davon für die Klausur braucht, baut
seine Spur selbst. Die Prüfung der Chemie-Unterlagen macht der Nutzer selbst (Unterlagen hochladen).

## Ablauf einer Sitzung (auch automatisch gestartet)

1. **Stand holen:** aktueller `origin/main`, `npm install`. Fehlt diese Datei auf `main`: anhalten.
2. **Besetzt-Schild** (Branches lassen sich in den Sitzungen nicht löschen, deshalb über die letzte Nachricht
   des Branches `claude/spur-<a|b|c|d>-besetzt`): Beginnt der letzte Commit dort mit „besetzt“ und ist er jünger
   als drei Stunden, läuft schon eine Sitzung dieser Spur: sofort beenden, ohne Nachricht. Sonst einen leeren
   Commit „besetzt <Zeit>“ oben auf diesen Branch setzen und mit einem normalen Push hochladen (nie Force-Push;
   gibt es den Branch noch nicht, neu anlegen). Lehnt GitHub den Push ab, war eine andere Sitzung schneller:
   beenden. Am Ende jeder Sitzung, auch beim Anhalten, einen leeren Commit „frei <Zeit>“ hochladen.
3. **Offene Fragen:** Steht im Plan der Spur unter „Offene Fragen an den Nutzer“ noch eine unbeantwortete
   Frage, die den nächsten Schritt blockiert: Schild auf „frei“, beenden, ohne neue Nachricht.
4. **Liegengebliebenes zuerst:** Offener Pull Request der Spur (Branch `claude/spur-<x>-…`): rot → Ursache
   finden und beheben; Konflikt → `main` hineinmergen, beide Seiten behalten; Entwurf → als bereit markieren;
   Prüfung läuft → warten.
5. **Nächster Schritt:** der erste offene Schritt im Plan der Spur. **Ein Schritt je Sitzung.** Bauen nach
   CLAUDE.md (Tests, Prüfung im Browser, unabhängige Prüfung wie üblich), Pull Request nach `main` (nie als
   Entwurf, Branch `claude/spur-<x>-<schritt>`), warten, bis GitHub ihn übernommen hat (Konflikt oder Rot
   selbst beheben), ROADMAP abhaken.
6. **Entwurf zum Ansehen:** als Artefakt, wenn die Sitzung ein Werkzeug dafür hat; sonst als genaue
   Beschreibung mit einfacher Skizze im Plan, und in der Nachricht an den Nutzer sagen, dass der Entwurf als
   Bild fehlt (er kann ihn im Chat erstellen lassen).
7. **Anhalten nur bei echten Entscheidungen:** neuer Plan oder Entwurf zum Freigeben, Fragen zu Inhalt oder
   Aussehen, Unterlagen, die sich widersprechen oder fehlen, etwas, das sich nicht rückgängig machen lässt.
   Dann: Frage unter „Offene Fragen an den Nutzer“ in den Plan der Spur schreiben (Pull Request), Schild
   auf „frei“, dem Nutzer kurz und ohne Fachwörter schreiben, was er entscheiden soll. Alles andere entscheidet
   die Sitzung selbst und schreibt es nach docs/ENTSCHEIDUNGEN.md.
8. **Antwort des Nutzers:** Antwortet er in der Sitzung, trägt sie die Antwort im Plan ein (Frage als
   beantwortet markieren, bei Freigabe „freigegeben <Datum>“) und macht weiter.
9. **Schluss:** Schild auf „frei“; kurze Nachricht: Stand der Spur, was sich ausprobieren lässt, was als
   Nächstes kommt.

## Regeln, damit sich die Spuren nicht stören

- Jede Spur ändert vor allem ihre eigenen Dateien: ihren Plan, ihre Übersicht in `docs/`, eigene Ordner für
  ihr Fach in `src/engine/` und `src/ui/`, eigene Browser-Tests.
- **Gemeinsame Dateien** (Liste der Fächer, Startseite, Wege durch die App, ROADMAP, ENTSCHEIDUNGEN,
  CLAUDE.md, gemeinsame Teile der Engine wie Fragen, geführter Modus, Lernkarten, Speichern): nur kleine,
  ergänzende Änderungen; vor dem Pull Request `main` hineinmergen. Muss ein gemeinsamer Teil umgebaut werden,
  zuerst ein eigener kleiner Pull Request nur dafür.
- **Wiederverwenden statt neu erfinden:** Neue Fächer bauen auf Chemie (Wissensfragen, Rechnungen, Stufen,
  Wiederholung, Klausurmodus) und auf M13 (Klausuraufgaben mit Rechenweg, Probeklausur) auf und auf dem
  Aufbau Fach → Tätigkeit → Bausteine → Stufe.
- Nie zwei Sitzungen in derselben Spur (Besetzt-Schild), nie zwei Spuren am selben Fach.
