# Arbeiten ohne GitHub (Übergang vom 22.11. bis 17.12.2026)

> **Beendet am 17.12.2026.** Das GitHub-Konto ist wieder frei. Seitdem gelten wieder CLAUDE.md, Abschnitt „Git und Cloud-Sitzungen“, und docs/SPUREN.md mit Pull Requests und Prüfung auf GitHub. Diese Datei bleibt als **Rückfallweg** beschrieben, falls GitHub noch einmal ausfällt; Zentrale, Arbeitsordner und Sicherung auf dem PC bleiben eingerichtet.

Das GitHub-Konto des Nutzers ist seit dem 20.11.2026 gesperrt (Einspruch läuft, Ticket 5036193). Bis zur
Freischaltung läuft alles auf seinem **Windows-PC** (Entscheidung des Nutzers, 22.11.2026). Die installierte App auf
Handy und iPad bleibt so lange auf dem alten Stand; neue Schritte probiert der Nutzer am PC aus. Solange diese Datei
gilt, ersetzt sie in CLAUDE.md den Abschnitt „Git und Cloud-Sitzungen“ und in docs/SPUREN.md alles zu Pull Requests
und zur Prüfung auf GitHub. Alles andere (Schritte, Tests, Regeln, Besetzt-Schild, Kommunikation) gilt unverändert.

## Aufbau auf dem PC

| Was | Wo | Rolle |
|---|---|---|
| Zentrale | `%USERPROFILE%\Projekte\lern-app-zentral.git` | ersetzt GitHub: `origin` jedes Arbeitsordners, `main` ist der gültige Stand |
| Arbeitsordner | `%USERPROFILE%\Projekte\lern-app` | Klon der Zentrale; Sitzungen am PC und die Fernsteuerung starten hier |
| Eigene Arbeitsordner der Sitzungen | `.claude\worktrees\…` im Arbeitsordner (Git-Worktrees) | jede Sitzung, die die Fernsteuerung startet, bekommt einen eigenen; so stören sich zwei Spuren nicht |
| Sicherungen | `%USERPROFILE%\Lern-App-Sicherung\` (nur auf dem PC, kein OneDrive: Entscheidung des Nutzers, 22.11.2026) | nach jedem Schritt ein Bundle der Zentrale, die zehn neuesten bleiben; `Ausgangsstand-2026-11-22.bundle` ist der Stand vor der Einrichtung und bleibt immer |
| GitHub | Remote `github` im Arbeitsordner | bis zur Freischaltung **nicht** benutzen |

Der Tag `github-stand` markiert den letzten bekannten Stand von GitHub (`b5714b6`, 20.11.2026, 18:56 UTC). Dazu kam
lokal der Plan für M15 (PR #242, ob GitHub ihn noch übernommen hat, ist unbekannt). Was GitHub danach am Abend des
20.11. noch übernommen hat, fehlt hier; das klärt der Rückweg.

## Ablauf einer Sitzung (ersetzt die GitHub-Teile von docs/SPUREN.md)

1. **Stand holen:** `git fetch origin`, dann `git merge --ff-only origin/main` (eine neue Sitzung hat noch nichts
   committet). Danach `npm install` (jeder neue Worktree hat noch keine Pakete).
2. **Besetzt-Schild:** wie in docs/SPUREN.md, nur gegen die Zentrale: `git push origin <commit>:refs/heads/claude/spur-<x>-besetzt`.
3. **Bauen** wie gewohnt auf einem eigenen Branch `claude/spur-<x>-<schritt>`.
4. **Statt Pull Request:** die volle Prüfung lokal, sie ersetzt die Prüfung auf GitHub: `npm run check` und
   `npm run e2e`. Beide grün, dann `git fetch origin` und `git merge origin/main` (bei Konflikt beide Seiten
   behalten). Kam dabei etwas Neues dazu, die volle Prüfung noch einmal. Dann `git push origin HEAD:main`, nie mit
   Force. Lehnt die Zentrale ab, war eine andere Sitzung schneller: wieder holen, mergen, prüfen, pushen.
5. **Sicherung** gleich nach dem Push:
   `git -C "%USERPROFILE%\Projekte\lern-app-zentral.git" bundle create "%USERPROFILE%\Lern-App-Sicherung\lern-app-<JJJJ-MM-TT-HHMM>.bundle" --all`,
   danach nur die zehn neuesten Bundles `lern-app-*.bundle` behalten. Schlägt die Sicherung fehl, dem Nutzer sagen.
6. **Ausprobieren:** Der Nutzer probiert am PC aus. Am Ende der Sitzung genau sagen, wie: Datei
   `App ausprobieren.cmd` auf dem Desktop doppelklicken (holt im Ordner `%USERPROFILE%\Projekte\lern-app-ansehen` den Stand der Zentrale und startet `npm run dev`), dann
   im Browser die angezeigte Adresse öffnen. Die App auf Handy und iPad bekommt den Schritt erst nach dem Rückweg.

**Nie:** `git push github`, Pull Requests, `gh`-Befehle oder sonst etwas auf GitHub versuchen; kein neues GitHub-Konto
vorschlagen. Unterlagen des Nutzers (Skripte, Fotos, Klausuren) nie in den Projektordner legen, auch nicht kurz.

**Windows:** npm führt die Skripte über Git Bash aus (`npm config set script-shell` bei der Einrichtung), sonst läuft
`npm run e2e` nicht. Zeilenenden bleiben LF (`core.autocrlf=false` im Arbeitsordner). Muss für Windows etwas im
Projekt geändert werden, dann so, dass es unter Linux auf GitHub genauso läuft. Meldet `npm run e2e` „Executable doesn't
exist“, fehlt der Test-Browser: `npx playwright install chromium` (am 22.11.2026 in Spur D nötig). Läuft schon eine andere
Sitzung mit `npm run e2e` auf Port 4173, nimmt Playwright deren Server; deshalb mit `CI=1` starten (dann scheitert der Start
lieber, statt den falschen Stand zu prüfen). Besser einen eigenen Port wählen: `E2E_PORT=<frei> npx playwright test`
(seit 22.11.2026, Standard 4173; auch beim Entwicklungsserver nie 5173, 5199 oder 5287 annehmen, dort laufen oft andere
Sitzungen). In Git Bash vor `BASE_PATH=/lern-app/` immer `export MSYS_NO_PATHCONV=1`, auch vor `npx playwright test`.
Auch ein selbst gewählter Port kann belegt sein (29.11.2026, Spur D, Port 4391: 212 Tests scheiterten, weil Playwright einen fremden
Server mit älterem Stand nahm; erkennbar daran, dass hinter einer Aufgabennummer eine andere Aufgabe steht). Dann die gescheiterten
Tests mit einem anderen Port wiederholen: `E2E_PORT=<frei> npx playwright test --last-failed`.

## Einrichtung (einmal, von Claude auf dem PC)

Die Schritte stehen in `EINRICHTUNG.md` neben dem Bundle (Ordner `%USERPROFILE%\Projekte\Einrichtung`): Programme prüfen,
Zentrale und Arbeitsordner aus dem Bundle anlegen, Pakete und Browser für die Tests installieren, volle Prüfung,
erste Sicherung, Energiesparmodus, die Dateien `App ausprobieren.cmd` und `Fernsteuerung starten.cmd` auf dem Desktop.

## Rückweg zu GitHub (sobald das Konto wieder geht)

Am 17.12.2026 so gemacht (Branch `claude/lokal-zurueck`, ein Pull Request; Einzelheiten in docs/ENTSCHEIDUNGEN.md).

1. Prüfen: `git ls-remote github` antwortet ohne 403.
2. `git fetch github`. Hat `github/main` Commits nach `github-stand`, `github/main` in `main` mergen (beide Seiten
   behalten), volle Prüfung lokal.
3. Alles in **einem** Branch hochladen: `git push github main:claude/lokal-zurueck`, dann **ein** Pull Request nach
   `main` (nie als Entwurf). Die Prüfung auf GitHub läuft, die automatische Übernahme veröffentlicht die App. Die
   Schild-Branches der Zentrale nicht hochladen. Danach höchstens wenige Pull Requests pro Stunde (die Sperre kam
   vermutlich von sehr vielen Pull Requests in kurzer Zeit).
4. Eventuell muss der Nutzer Claude in den Einstellungen neu mit GitHub verbinden.
5. Danach wieder in Cloud-Sitzungen arbeiten: die Zeile zu dieser Datei aus CLAUDE.md nehmen, hier oben „beendet am …“
   eintragen. Die Einrichtung auf dem PC bleibt als Rückfallweg.
