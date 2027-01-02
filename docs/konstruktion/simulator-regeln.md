# Regeln für Simulatoren in der App „Rechenweg“ (Stand 13.12.2026)

> **Hinweis zur Veröffentlichung (17.12.2026):** Diese Notiz entstand im claude.ai-Projekt des Nutzers und ist für das öffentliche Repo umgebaut: ohne Namen, ohne Dateinamen der Unterlagen und ohne Zahlen aus Übungen, Skriptbeispielen oder Aufgabenzeichnungen. An deren Stelle stehen eigene Beispiele, neu gerechnet. Fundstellen (Skript und Folie) bleiben, damit man die Stelle in den eigenen Unterlagen findet. Verweise auf `claude/…` meinen Dokumente im claude.ai-Projekt, die nicht im Repo liegen; die Konstruktion-Notizen selbst liegen im Repo unter `docs/konstruktion/`. Meilenstein-Nummern sind die des claude.ai-Projekts; im Repo ist Konstruktion 1 der Meilenstein M15 ([PLAN-M15.md](../PLAN-M15.md)).

Diese Datei fasst alle Absprachen zu den Simulatoren an einer Stelle zusammen. Bisher standen sie in mehreren Dokumenten im claude.ai-Projekt „Studium“ (`claude/simulator-bauauftraege.md` Teil 1, `claude/simulator-bauauftraege-teil3.md` Teil 3, `claude/festkoerper-simulationen.md`). Die Texte unten sind von dort übernommen. Geändert ist nur, was die Entscheidung vom 13.12.2026 betrifft.

Die Datei darf in die App und ins öffentliche Repo: Sie enthält keine Texte aus Vorlesungsskripten und keine Namen von Lehrenden.

## Entscheidung vom 13.12.2026

- **Entscheidung des Nutzers: Simulatoren werden ab jetzt direkt in der App gebaut, von Claude Code am PC.** Bisher hat ein eigener Chat auf claude.ai (der „Bau-Chat“) jeden Simulator als einzelne Seite gebaut. Das fällt weg.
- Wo die Bauaufträge „Bau-Chat“ sagen, ist jetzt Claude Code gemeint.
- Wo die Bauaufträge auf `claude/…` verweisen: Das sind Dokumente im claude.ai-Projekt. Was davon für den Bau gebraucht wird, steht in dieser Datei. Fehlt etwas, fragt Claude Code den Nutzer. Der Nutzer holt es dann aus dem Projekt.
- Wo „Seite veröffentlichen“ steht, heißt es jetzt: in die App einbauen. Wo „`claude/festkoerper-simulationen.md` ergänzen“ steht, heißt es jetzt: den Stand in der App-Doku festhalten (Vorschlag: `docs/simulatoren/STAND.md`).
- **13 Simulatoren sind schon fertig** (seit 02.01.2027 in der App, [../simulatoren/STAND.md](../simulatoren/STAND.md)). Sie liegen als Seiten auf claude.ai, ihr Quellcode im Archiv `festkoerper-simulationen-quellen.zip`. Der Nutzer hat das Archiv im Bau-Chat bekommen, zuletzt am 09.12.2026. Im Archiv liegt je Simulator ein Ordner unter `web/` mit Rechenkern, Prüfprogramm, 3D-Bühne und Bedienung. Dazu kommen die gemeinsamen Bausteine (`hilfen.js`, `head.part.html`, `body.part.html`, `build.py`, `klicktest.py`) und `LIESMICH.md` mit allen Messwerten und Quellen.
- **Vor dem ersten neuen Simulator:** Claude Code prüft, ob die App schon einen Rahmen für Simulator-Seiten hat. Wenn nicht, schlägt es dem Nutzer vor, zuerst die gemeinsamen Bausteine aus dem Archiv zu übernehmen. Es fragt auch, ob die 13 fertigen Simulatoren gleich mitkommen oder später. Der Nutzer entscheidet.

## Ablauf je Auftrag (aus Teil 1, angepasst)

1. Im Skript nachsehen, wie das Thema dort heißt und welche Formelzeichen benutzt werden. Nichts abschreiben, keine Bilder übernehmen. Liegt das Skript nicht vor, gilt die Übersicht `konstruktion-unterlagen.md` (für Konstruktion) mit ihren Fundstellen.
2. Machbarkeitsprüfung ohne Seite: Rechenkern schreiben und die Gegenproben aus dem Auftrag nachrechnen. In jeder Machbarkeitsprüfung werden die Zahlen nachgelesen, die im Auftrag als „aus dem Gedächtnis“ markiert sind, mit Quelle.
3. Kurzer Bericht an den Nutzer: was geht, was nicht, was du anders machen würdest. Dann auf das OK des Nutzers warten.
4. Seite bauen, in Handy- und iPad-Größe prüfen, in die App einbauen.
5. Den Stand festhalten (Messwerte, Grenzen, offene Punkte).

Es wird immer nur ein Auftrag bearbeitet.

## Regeln (aus Teil 1)

- Parameterleiste zum Auf- und Zuklappen, Start direkt unter dem Bild, wichtigste Zahlen im Bild, „So rechnet der Simulator“ und „Wie verlässlich ist das?“ zugeklappt.
- Rechenkern ohne Oberfläche, getrennt von Bild und Bedienung.
- Deutsch, Dezimalkomma, Malpunkt. Läuft ohne Netz. Knöpfe mindestens 44 px hoch.
- Jeder Kennwert auf der Seite steht neben einem Mess- oder Normwert, wenn es einen gibt.

**Umgang mit den Zahlen in den Bauaufträgen**

- „geprüft“ heißt: in einer Quelle nachgelesen (Liste am Ende des Auftrags) oder selbst nachgerechnet.
- „aus dem Gedächtnis“ heißt: Lehrbuchwert, nicht nachgelesen. Vor dem Einbau an einer Quelle prüfen, sonst auf der Seite als Richtwert kennzeichnen.
- Passt eine Zahl nicht zu deiner Rechnung oder deinem Wissen, dann melde das. Ersetze sie nicht still.

**Fertig heißt**

- Alle Gegenproben des Auftrags stimmen.
- Die Seite läuft bei 390 × 844, 820 × 1180 und 1180 × 820 Bildpunkten, hell und dunkel.
- Der Abschnitt „Wie verlässlich ist das?“ nennt die Grenzen aus dem Auftrag und alles, was dir zusätzlich auffällt.

## Neue Regeln aus Teil 3 (gelten für alle Simulatoren)

**1. Genau genug**

Ein Simulator ist fertig, wenn

- die Zusammenhänge stimmen (Richtung, Form der Kurven, Reihenfolge der Ereignisse),
- die Zahlen höchstens etwa 10 % neben dem Mess- oder Normwert liegen oder innerhalb des Normstreubands,
- die Grenzen auf der Seite stehen.

Danach gibt es keine weiteren Feinabstimmungsrunden. Passt ein Modell nur mit einem angepassten Faktor, dann wird genau ein Faktor angepasst und auf der Seite genannt.

**2. Probier mal**

Jeder Simulator bekommt 3 bis 4 kurze Aufforderungen in der Form „Vermutung, dann ausprobieren“. Es gibt keine Bewertung, keine Punkte und keine ausgeschriebene Lösung. Der Simulator zeigt die Antwort. Platz: zuklappbare Karte unter dem Bild.

**3. Werte aus dem Skript und aus der Literatur**

Wo Skript und heutige Literatur verschiedene Werte haben, rechnet der Simulator zuerst mit den Skript-Werten, weil die Klausur nach ihnen fragt. Ein Schalter „Literaturwerte“ zeigt die heutigen Werte. In „Wie verlässlich ist das?“ stehen beide.

**4. Zahlen „aus dem Gedächtnis“**

Jede so markierte Zahl wird vor dem Einbau an einer Quelle geprüft. Findet sich keine, steht sie auf der Seite als Richtwert. Bei Formeln gilt zusätzlich: Die Gegenproben im Auftrag müssen stimmen, sonst ist die Formel falsch übernommen.

**5. Skript nicht kopieren**

Das Skript zeigt, welche Themen und Formelzeichen vorkommen. Diagramme aus dem Skript werden neu gezeichnet, aus eigenen Stützpunkten, nicht abgepaust. Die Skripte der Vorlesungen dürfen nicht veröffentlicht werden. Bilder und Texte entstehen neu.

## Vereinbarungen mit dem Nutzer (aus `claude/festkoerper-simulationen.md`)

- Tausender mit schmalem Leerzeichen schreiben (16 711). Ältere Seiten werden beim nächsten Anfassen angepasst.
- Es sind Simulatoren zum Spielen mit Reglern. Vorerst keine Fragen und keine Abfrage.
- Die Bedienoberfläche folgt dem Schema der App: Schrift Inter, heller oder dunkler Grund nach Gerät, Karten mit runden Ecken, Wahlknöpfe, Regler mit Minus und Plus. Akzentfarbe Cyan für Werkstoffkunde (für Konstruktion die Farbe, die das Fach in der App hat).
- **Aufbau jeder Simulator-Seite (Rückmeldung des Nutzers am 05.12.2026):** Man darf nicht zwischen Parametern und Bild hin- und herblättern müssen. Alle Parameter stehen in einer Seitenleiste, die sich auf- und zuklappen lässt. Start bleibt direkt unter dem Bild. Texte dazu, wie gerechnet wird und wie verlässlich es ist, sind nur auf Wunsch zu sehen (zum Aufklappen unter den Parametern).
- **Simulatoren starten nur auf Knopfdruck.** Nichts bewegt sich von selbst.
- Alles Antippbare ist mindestens 44 px hoch.
- Die Ansicht ist dreidimensional und lässt sich drehen. Eine flache Ansicht reicht dem Nutzer nicht.
- Möglichst viele Stellgrößen.
- Alles aus der Sicht eines Ingenieurs auslegen: Kennwerte wie im Prüflabor, Kurven vergleichen, offen sagen, wie weit man den Zahlen trauen kann.
- Ein Schritt nach dem anderen, jeder geprüft. Vor jedem größeren Bau erst eine Machbarkeitsprüfung ohne Seite. Alles muss auch auf Handy und iPad laufen (der Nutzer arbeitet viel am iPad).
- Schutz gegen Ruckeln (aus Simulator 9): Die Seite misst, wie lange eine Neuberechnung dauert. Liegt der Mittelwert über 50 ms, rechnet sie erst, wenn man den Regler loslässt. Die Knöpfe Minus und Plus rechnen immer sofort.

**Aufbau der Seiten seit 05.12.2026**

- Breit (Rechner, iPad quer): links Bild, darunter Start, Neu und der Knopf „Parameter“, darunter Werte und Diagramme. Rechts die Leiste mit allen Parametern. Beide Spalten blättern getrennt. Die Leiste lässt sich zuklappen.
- Schmal (Handy, iPad hochkant): Das Bild bleibt beim Blättern oben stehen, die Parameter liegen direkt darunter, danach die Ergebnisse.
- Die wichtigsten Zahlen stehen im Bild.
- „So rechnet der Simulator“ und „Wie verlässlich ist das?“ sind zugeklappte Abschnitte unter den Parametern. Hinweise an Diagrammen stecken hinter „Erklärung“.

## Bausteine der fertigen Simulatoren (für die Übernahme in die App)

Alles liegt im Archiv `festkoerper-simulationen-quellen.zip`.

- `hilfen.js` (aus Simulator 5, für alle weiteren Seiten gedacht): Regler mit Minus und Plus, Wahlknöpfe, Leiste, Drehen, Diagrammfläche.
- `head.part.html` und `body.part.html`: Seitenaufbau (Bild mit Knöpfen, Ergebnisse, Leiste mit Parametern), in allen Simulatoren gleich. `build.py` setzt die Seite zusammen, `klicktest.py` prüft sie in Handy- und iPad-Größe.
- 3D-Bühnen, alle WebGL 2 und ohne Rechnung:
  - `stab3d.js`: Drehkörper aus Ringen (Zugversuch).
  - `pruef3d.js`: Körper aus Dreiecken mit scharfen Kanten, Schnittebene, eingefärbter Bereich (Härteprüfung).
  - `block3d.js`: Quader mit Schliffbild auf den Flächen (Eisen-Kohlenstoff-Diagramm, Gusseisen). Passt vermutlich auch für K1 (Gussteil-Querschnitt als Platte).
  - `rund3d.js`: Rundstab mit herausgeschnittenem Viertel, Farbe aus einem Farbstreifen (Härten, Anlassen).
  - `pendel3d.js`: Körper aus Dreiecken, jeder mit eigener Lage als Matrix, mit Einschub (Kerbschlag, Wöhler). Passt vermutlich für K2 (Abkantpresse).
  - `becher3d.js`: Kugeln und durchsichtige Drehkörper (Säuren, Gleichgewicht).
  - `view3d.js` und `mesh.js`: Atome mit Orbitalen (Simulator 1 bis 3).
- Rechenkerne mit Prüfprogrammen, alle ohne Oberfläche und in Node lauffähig: `zug.js`, `haerte.js`, `saeure.js`, `gleichgewicht.js`, `reaktion.js`, `fec.js`, `gefuege.js`, `haerten.js`, `anlassen.js`, `kerbschlag.js`, `woehler.js`, `bezeichnung.js`, `bind.js`, `sim.js`, `kmc.js`, dazu `gusseisen.js` (Auftrag 16, geprüft, noch ohne Seite).

## Stand der Simulatoren am 13.12.2026

- **Seit 02.01.2027 in der App** (Seite „Werkzeuge“, aktueller Stand: [../simulatoren/STAND.md](../simulatoren/STAND.md)): 1 Kristall unter Schub, 2 Diffusion, 3 Bindungskurve, 4 Zugversuch, 5 Härteprüfung, 6 Säuren, Basen, Titration und Puffer, 7 Chemisches Gleichgewicht, 8 Eisen-Kohlenstoff-Diagramm, 9 Härten, 10 Anlassen, Vergüten, Randschichthärten, 11 Kerbschlagbiegeversuch, 12 Wöhlerkurve. Simulator 13 Werkstoffbezeichnungen ist gebaut und nachgebessert, die Abnahme steht aus.
- Auftrag 16 (Gusseisen): Machbarkeitsprüfung fertig (48 Gegenproben bestanden), der Bau wartet auf das OK des Nutzers.
- Noch offen aus Werkstoffkunde: Aufträge 17 (Aushärten von Aluminium) und 18 (Kunststoffe), dazu 3 bis 7 aus Teil 1. Die Aufträge stehen in Teil 1 bis 3 im claude.ai-Projekt. Der Nutzer holt sie, wenn sie drankommen.
- Konstruktion: Aufträge K1 bis K6 in `simulator-bauauftraege-konstruktion.md`.
