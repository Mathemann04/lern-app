---
paths:
  - "src/engine/kon/din*.ts"
  - "src/engine/kon/cohesion.ts"
  - "src/engine/kon/prozessketten.ts"
  - "src/engine/kon/princip*.ts"
  - "src/engine/kon/sustain.ts"
  - "src/engine/kon/tolerances.ts"
  - "src/engine/kon/grund*.ts"
  - "src/engine/kon/bank/din8580*.ts"
  - "src/engine/kon/bank/grundsaetze*.ts"
  - "src/engine/kon/generators/din*.ts"
  - "src/engine/kon/generators/grund*.ts"
  - "src/engine/kon/exam/task7.ts"
  - "src/engine/kon/exam/task1.ts"
  - "src/engine/explain/konDinCards.ts"
  - "src/engine/explain/konGrundCards.ts"
  - "src/ui/kon/CohesionView.tsx"
  - "src/ui/kon/DinView.tsx"
  - "src/ui/kon/Princip*.tsx"
  - "src/ui/kon/SurfaceView.tsx"
  - "src/ui/kon/ToleranceView.tsx"
  - "e2e/konstruktion-grundsaetze.spec.ts"
---

# Notizen: „Einteilung nach DIN 8580“ und „Grundsätze des Gestaltens“ (`kon-din8580`, `kon-grundsaetze`, M15 Schritt 7, 30.12.2026)

Allgemeines zum Fach in `konstruktion.md`, zum Klausurmodus in `konstruktion-klausur.md`. Beide Themen im Gebiet „Einteilung und Grundlagen“ (violett), nur geführt, je 48 Fragen und zehn
Karten. Unterthemen DIN: `hauptgruppen`, `gruppen`, `ketten`; Grundsätze: `gerecht`, `kosten`, `toleranzen`, `nachhaltig`, `stellen`.

## Engine `src/engine/kon/`

- `din8580.ts`: sechs Hauptgruppen `MAIN_GROUPS` (`cohesion: null` bei Stoffeigenschaften), Gruppen `SUB_GROUPS`, Verfahren `DIN_PROCESSES` (`hard` = Name führt in die Irre), `TRICKY` = Begründungen dazu,
  `mainMixup`, `cohesionMixup`, `subMixup` = Denkfehler zu einer Verwechslung. `cohesion.ts` = Teilchen vorher und nachher (vier Fassungen), `prozessketten.ts` = Ketten mit Grund je Schritt (jeder
  braucht die davor, darum bleibt jede Auswahl eindeutig; `why` sagt immer, warum er **nicht früher** kommt, denn genau das fragen die Aufgaben) und zwei Wege zum selben Teil (`TWO_WAYS`).
- `principles.ts`: acht Anforderungen `JUSTICES` („-gerecht“) mit 40 Fällen, der Zweck steht immer im Satz; `CONFLICTS` (Maßnahme mit besser, schlechter, wo sie sich lohnt); Zielkosten. `tolerances.ts`:
  Kostentreppen und Teile mit Flächen. `sustain.ts`: Rangfolge am Lebensende, sieben Prinzipien, Varianten A und B (`also` = zweites passendes Prinzip, steht nie als falsche Antwort daneben). `principleSpots.ts`: neun Stellen gut und ungünstig (Muster `designSpots.ts`).
- Generatoren `dinHaupt.ts`, `dinGruppen.ts`, `dinKetten.ts`, `grundGerecht.ts`, `grundKosten.ts`, `grundNachhaltig.ts`, `grundStellen.ts`.
- **Ziffer im Namen:** `kon-din8580` ist das erste Thema mit Ziffern in der Id. Die Adressmuster fürs Üben und die Spielwiese in `ui/routes.ts` erlauben sie seitdem; `routes.test.ts` öffnet jedes spielbare Thema.

## Festlegungen zum Inhalt

- **DIN 8580:** Es zählt der Zweck, nicht das Werkzeug (Nieten ist Fügen, obwohl der Niet verformt wird; Auftragschweißen ist Beschichten). Stoffeigenschaften ändern hat keinen Eintrag zum Zusammenhalt und wird
  dort nie abgefragt. Lücken in den Gruppennummern und Sandstrahlen fragt die App nicht (Regel 5 im Plan).
- **Prozessketten:** Nur Reihenfolgen, die einen Grund haben (grob vor fein, Härten vor Schleifen, Beschichten zuletzt). Vertauschbare Schritte stehen nicht zusammen in einer Kette.
- **Anforderungen:** Jeder Fall nennt seinen Zweck („damit …“, „weil …“), sonst passten zwei. Paare, die nur der Zweck trennt (Fertigung und Kosten …), kommen in Stufe 1 nie zusammen vor (`CLOSE`).
- **Zahlen sind erfunden** und so gekennzeichnet: Kostentreppe („eine erfundene Werkstatt“), Zielkosten. Keine Prozentzahl zur Kostenfestlegung abfragen, nur: festgelegt wird früh, bezahlt wird spät.
- **Rangfolge** nach § 6 KrWG: vermeiden, wieder benutzen, recyceln, verbrennen (Wärme nutzen), deponieren. „Verbrennen“ ist nie „falsch“, nur weiter unten.
- **Dichtflächen:** Mit weicher Dichtung reicht einfaches Bearbeiten, ohne sie muss die Fläche fein sein. Texte zur Rangfolge sprechen von „aufbereiten“, nicht von „einschmelzen“ (Holz, Öl und Pappe schmilzt niemand ein).
- **Nachhaltigkeit ist ein Vergleich:** Jede Aufgabe nennt beide Varianten; Aussagen wie „leichter ist immer besser“ sind Denkfehler.

## Bilder `src/ui/kon/`

- Ids in `dinFigures.ts` und `grundFigures.ts`. Teilchenbild als Ablauf `cohesion-play` (`data-state` idle/run/done, `data-main`, Regler `cohesion-time`, Satz `cohesion-text`), Baum `din-tree` zum Aufklappen
  (`data-group`), Prozesskette `process-chain`. Kostentreppe `tolerance-stairs`, zum Schieben `tolerance-play` (`tolerance-slider`, `tolerance-text`, Stufen `data-step` mit `data-active`), Flächen `part-surfaces`,
  Rangfolge `waste-stairs`, Kostenbalken `cost-share`, Waage `goal-balance`, Stellen `principle-spot(s)`.
- Die Stufen der Kostentreppe brauchen Platz für ihren Namen: gröbste Grenze höchstens 0,12 mm, lange Namen (Aufbohren, Feinfräsen) Faktor 2,5 bis zur nächsten (Test).
- Teilchenbilder als Antwort stehen am Handy untereinander (`pictureColumns: 1`), nebeneinander sind sie zu klein.

## Klausur

- **Aufgabe 7** (`exam/task7.ts`, 8 Punkte): a) Anforderungen (3): sechs nennen oder vier zuordnen und zwei erklären. b) Nachhaltigkeit (3): Prinzipien nennen und erkennen, Rangfolge ordnen und begründen, zwei
  Varianten vergleichen. c) Abwägen (2): Zielkonflikt (gewählt oder offen mit „Wo lohnt es sich?“), Toleranz eintragen oder ablesen, vier Flächen, Zielkosten mit Folgefehler.
- **Ausgeschlossen, weil ein Teil den anderen verrät** (`fits`): Anforderungen nennen neben Zielkonflikt und Zielkosten; Prinzipien und Varianten neben Zielkonflikt; in a) Recycling nur neben der Rangfolge, Kosten und
  Montage nicht neben Zielkonflikt, auch nicht unter den Begriffen zum Erklären. Bei der Kostentreppe steht die zweite Frage erst nach der ersten da, beim Eintragen zuerst die offene Begründung. Das Beispiel in a) heißt „prüfgerecht“, neben der Rangfolge „recyclinggerecht“.
- **Aufgabe 1** (`dinPart` in `exam/task1.ts`, 3 Punkte): in der Hälfte der Aufgaben statt b) oder c). Hauptgruppen nennen, sechs Verfahren einordnen, vier einordnen und eines begründen, drei Gruppen nennen und drei
  Verfahren einordnen. Nennt ein anderer Teil eine Gruppe beim Namen (Schweißen), kommt diese Hauptgruppe nicht dran (`NAMES_GROUP`, `shownText`).

## Tests

- `din8580.test.ts`, `grundsaetze.test.ts` (`konTopicSuite`), `dinRechnung.test.ts`, `grundRechnung.test.ts` (lesen Aufgabentext und Bild und prüfen mit eigenen Regeln nach), Klausur in `konExamRechnung.test.ts`.
- Browser: `e2e/konstruktion-grundsaetze.spec.ts`, Klausuraufgabe 7 mit Folgefehler in `e2e/konstruktion-klausur.spec.ts`.
