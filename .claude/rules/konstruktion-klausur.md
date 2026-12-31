---
paths:
  - "src/engine/kon/exam/**"
  - "src/ui/exam/OpenAnswers.tsx"
  - "src/ui/exam/MockExamPage.tsx"
  - "e2e/konstruktion-klausur.spec.ts"
---

# Notizen: Klausurmodus Konstruktion 1 (M15 Schritt 4)

Allgemeines zum Klausurmodus in `klausur.md`, Bauplan mit Punkten in docs/PLAN-M15.md („Klausurmodus“).

## Neu und für alle Fächer nutzbar

- **Offene Antwort** (`ExamItemBuild.open`: `keys` mit Text und Punkten, `figure` = Lösung als Bild, `note`): Man schreibt auf Papier, tippt „Auf Papier beantwortet“ an
  (Antwort `stichpunkte:`), und nach „Abgeben“ kommt eine Zwischenseite (`comparing` in `ExamTaskPage.tsx`), auf der man abhakt, was dasteht (`stichpunkte:a,b`). Punkte = Summe der
  Haken, höchstens die der Frage (`openPoints`); „Nenne drei“ hat deshalb mehr Stichpunkte als nötig. Vor der Abgabe steht nichts davon in der App.
- **Reihenfolge** (`ExamItemBuild.sequence`: `items` mit Buchstaben, `order`): Antwort `folge:id,id,…`, erst vollständig ist sie eine Antwort; Teilpunkte nach Zahl der richtigen Plätze.
- `options` bleibt auch dabei Pflicht (eine Antwort mit der Lösung als Text), sonst fehlt `correct` in der Auswertung.
- `withAnswer`: Abhaken löscht keine Antworten, die davon abhängen; alles andere schon.
- Oberfläche in `ui/exam/OpenAnswers.tsx` (`data-testid` `open-answer`, `exam-sequence` mit `data-item`, `key-points`, `open-result`, `sequence-result`). `ExamItem.figure` = Bild an einer
  einzelnen Frage. Beträge mit `NumericAnswer.plain` („€ im Jahr“) tippt man auch in der Klausur ein.
- `ExamItem.hideQuestion`: Solange die Fragen aus `dependsOn` offen sind, steht nur der Titel da (sonst zeigt die App den Fragetext schon vorher blass an). `openItem` mit `dependsOn` setzt es
  von selbst.
- `ExamBlocks.basis` (Katalog): eigene Begründung des geschätzten Bauplans im Klausur-Überblick.
- `kon/figureId.ts`: Ids von Bildern ohne die Bilddaten, damit die Klausurseite klein bleibt.

## Aufgaben `src/engine/kon/exam/`

- `index.ts` (`KON_EXAM_TASKS`, `konErrorInfo`), `task<N>.ts` mit `buildTask<N>` und `TASK<N>_POINTS`: 1 (11 P.), 2 (7), 3 (7), 4 (10), 5 (5, `konstruktion-druck.md`), 6 (5, `konstruktion-umformen.md`), 7 (8, `konstruktion-grundsaetze.md`), 9 (8), 10 (8), 11 (8, `konstruktion-schweissen.md`), 12 (8).
- `shared.ts`: Die Fragen kommen aus den Generatoren der Themen. `pull(rng, course, kind, level, accept?)` zieht eine Aufgabe, `stepOf(task, id)` nimmt einen Schritt, `stepItem` macht
  daraus eine Frage, `rowItems` aus einer Zuordnung eine Frage je Zeile (`pick` legt Zeilen und Reihenfolge fest). `openItem`, `sequenceItem` für die neuen Arten.
- **Folgefehler:** `followItem(key, step, head, own)` baut denselben Rechenschritt mit den eigenen Werten neu (`own` liefert den Schritt oder null, dann gilt der richtige). Dafür
  sind die Rechenschritte in `generators/` eigene Funktionen (`depthStepOf`, `loadStepOf`, `deviceStepOf`, `buildLimitOf` …). `ownValue(chosen, id)` = eigener Wert als Bruch, `ownSigned` auch mit Minus.
- `examBuilder(no, attempt)` würfelt neu, bis `attempt` nicht null ist und keine Antwortliste eine andere verrät (`listsTell`: Steht die richtige Antwort als einzige gemeinsame in zwei Listen,
  genügt das Vergleichen), und merkt sich 100 Nummern.
- Aufbau: 1 a) Wert über der Zeit (gezeichnet 3 P. oder gewählt), b) Anlässe, c) Zeit, Kosten, Qualität. 2 ein Vergleich zweier Maschinen, mit oder ohne kalkulatorischen Zins, oft mit zweiter
  Menge. 3 a) Eigenschaften oder Werkstoff, b) Erstarren und Lunker. 4 in 30 % lang (elf Bilder 5,5 P. und Kernverfahren), sonst vier kurze Teile. 10 und 12 klein (drei Teile) oder mit
  einer großen Aufgabe. 9 a) Zuschnitt aus dem Bild, dann Grund, weiterer Schenkel oder Streifen, b) Rückfederung (Probe, Einfluss, Winkel und Radius) oder kleinster Radius oder Biegefehler, c) Loch in der
  Biegezone, vier Stellen oder Regeln (offen); Schritt 10 ergänzt Stanzen, Anordnen, Abwicklung. Seit Schritt 7 steht in Aufgabe 1 oft eine Frage zu DIN 8580 statt b) oder c).

## Probeklausur „Teil Fertigungsverfahren“ (Schritt 9)

- `kon/exam/mock.ts`: `KON_FV_MOCK` (Schlüssel `konstruktion-fv`, 45 Minuten, 45 Punkte, Aufgaben 1 bis 6), `KON_MOCKS`, `konMockExam(key, id)`, `konMockForms`, `pickKonMockId`; Katalog `examBlocks.mocks`. Bestanden ab 40 % ist
  `ESTIMATED_PASS_SHARE` (Schätzung, steht so auf dem Deckblatt). Ganze Klausur (90 Minuten, Aufgaben 1 bis 12) nach Schritt 11 als zweiter Eintrag.
- **Keine Aufgabe beantwortet eine andere** (`sheetTells`): `RULES` nennt je Paar, welche Frage mit welchem Text auf einem anderen Blatt nicht zusammen darf, dazu allgemein gleiche richtige Antworten in zwei Listen. Passt eine
  Aufgabe nicht zu den früheren, wird sie neu gezogen. Neue Klausuraufgabe oder neuer Teil: mit `konMock.test.ts` prüfen und die sichtbaren Texte neben die Stichpunkte der anderen legen.
- **Offene Antworten** hakt man nach der Abgabe ab: `finishMockSession` setzt `finishedAt` (die Uhr steht, Antworten sind fest, nur die Haken ändern sich noch), `MockCompare` in `MockExamPage.tsx` zeigt die Vergleichsseite, erst
  danach `submittedAt`, Auswertung und Verlauf. Neuladen und Unterbrechen führen dorthin zurück. Ohne beantwortete offene Fragen entfällt die Seite.
- `KeyPointCheck` bekommt `parts`: je Teil Buchstabe, Angabe und die Bilder, auf die sich die offenen Fragen beziehen (auch in „Klausuraufgabe üben“).

## Festlegungen

- Alle Teile stehen auf **einer** Seite: Kein Teil darf die Antwort eines anderen zeigen. Kombinationen, die das tun, sind ausgeschlossen (`PAIRS`, Prüfungen in `attempt`); wer von einem
  Ergebnis abhängt, steht mit `dependsOn` erst da, wenn das Ergebnis eingetragen ist.
- **Häufigster Fund der inhaltlichen Prüfung (29.12.2026):** Ein Teil beantwortet einen anderen. Bei jeder neuen Kombination die Fragen, Angaben und falschen Antworten des einen neben die
  Stichpunkte des anderen legen. Schon ausgeschlossen: Angaben zum Schrumpfen neben Fragen zur Speisung (`AVOID` in `task3.ts`), Skizze der Form neben „Warum sind Einguss und Speiser
  offen?“, Kostenfaktoren neben Rechnungen mit Montagezeiten, „Nichts“ als Antwort, wenn daneben nach der Abhilfe gefragt wird (`without`).
- Fragen nach dem Aushärten der Kerne stehen immer in derselben Reihenfolge; die der Bilder verriete die Namen.
- Offene Antworten: Stichpunkte sagen, worauf es ankommt, nicht den Wortlaut. Gleich gute andere Lösungen stehen dabei („Auch richtig: …“), sonst gäbe es für sie keine Punkte. Gefragt wird nach
  jedem Stichpunkt, der Punkte gibt.
- Aufgabe 9: `bare` zeigt nur Ergebnisse, falsche mehr als 3,5 % neben der Lösung; `rightNumber` verwirft Aufgaben, bei denen das Ergebnis zufällig als Angabe auf dem Blatt steht; drei Teile, drei
  verschiedene Bauteile. `followItem(…, same)`: Ab diesem Abstand gilt das eigene Ergebnis als ein anderes (Zuschnitt enger als sonst).
- Lösungswege nennen nur Größen, nach denen gefragt war.
- Die Seite zeigt nur die Frage, der Titel (`title`) erscheint erst in der Auswertung und bei zurückgehaltenen Fragen: Nummern („Fläche 2“) gehören deshalb in die Frage.
- Formeln stehen nur dabei, wenn sie auch einer Prüfung beilagen (Zentrierbohrung), sonst nicht (Kosten).

## Tests

- `konExam.test.ts` (alle Aufgaben: Punkte, alles richtig = alle Punkte, Texte, Karten, Bilder, nichts verraten auch zwischen Teilen und Antwortlisten, Folgefehler, Abwechslung), `konExamRechnung.test.ts` (rechnet 1, 2, 5, 6, 7, 9, 10, 11, 12 aus dem
  gezeigten Text nach, auch mit falschen Zwischenergebnissen; eine neue Frage mit Zahl braucht dort eine Regel), `exam/grade.test.ts` (neue Antwortarten), Browser-Test
  `e2e/konstruktion-klausur.spec.ts` (sucht sich seine Nummern selbst; Probeklausur Nr. 2 mit Neuladen, Vergleich, Auswertung und Verlauf).
