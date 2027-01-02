---
paths:
  - "src/state/**"
---

# Notizen: Speichern auf dem Gerät

Wörtlich aus CLAUDE.md (Abschnitt „Aufbau“) hierher verschoben. Claude Code lädt
diese Datei automatisch, sobald eine passende Datei gelesen oder geändert wird.
Neues Wissen über diesen Bereich gehört hierher, nicht in CLAUDE.md.

- `src/state/`: Speichern auf dem Gerät (`storage.ts`, Version 3, robust
  gegen kaputten Inhalt, alte Versionen werden umgezogen: bis Version 2
  gehört alles zum Ableiten), gemeinsamer Zustand (`store.ts`),
  Einstellungen (`settings.ts`: Stufe je Thema, zuletzt geübtes Thema,
  „Geführt"/„Frei" für alle, hell/dunkel, nicht angekreuzte Unterthemen
  `skipParts`, Mischung je Fach `mix`, zuletzt geübte Mischung `lastMix`) und Fortschritt je Thema mit
  Fehlerstatistik und 8-von-10-Vorschlag (`progress.ts`; höchstens 1000
  gelöste Aufgaben je Thema)
- Runden der Wissensfragen `questionRounds.ts`: `forgetShown` nimmt eine übersprungene
  Frage aus der Runde (M6 Schritt 2); was übersprungen wurde, steht sonst nirgends auf
  dem Gerät (nur im Arbeitsspeicher, `ui/skip.ts`).
- Wiederholung falsch beantworteter Wissensfragen (S8a): `reviews.ts`, eigener
  Schlüssel `rechenweg-wiederholung` (Regeln in `engine/quiz/schedule.ts`),
  „Fortschritt löschen" leert ihn wie `rechenweg-fragen` (`questionRounds.ts`).
- Probeklausur (S9a): `mockExam.ts`, Schlüssel `rechenweg-probeklausur`, höchstens eine (laufend oder zuletzt abgegeben;
  Startzeit, ohne Zeitdruck, Antworten je Aufgabe, gezeigte Aufgabe, Abgabe, `timeUp`); im Speicher zwischengehalten, daher
  liest erst ein Neuladen von außen geänderte Werte. „Fortschritt löschen" leert ihn.
- Verlauf der Probeklausuren (S9b): ebenfalls in `mockExam.ts`, Schlüssel `rechenweg-probeklausuren` (Liste `MockRecord`, die neueste
  zuerst, höchstens 100; `addMockRecord` bei der Abgabe, `recentMockIds` für „Stoffe meiden"), „Fortschritt löschen" leert ihn.
- Ergebnisse von „Klausuraufgabe N üben" (S11): `examPractice.ts`, Schlüssel `rechenweg-klausuraufgaben` (Liste `{subject, task,
  points, max, at}`, die neueste zuerst, höchstens 200; `addExamPractice` bei der Abgabe in `ExamTaskPage.tsx`), „Fortschritt
  löschen" leert ihn. Fällige Fragen über mehrere Themen: `dueReviewsOf` und `waitingReviewCount` in `reviews.ts`.
- Seit M13 Schritt 2: Schlüssel der Probeklausur statt Fach (`mathe-la`), Verlauf mit `blocks` und `maxes` bei Mathe,
  Antworten bis 4000 Zeichen; Wiederholung ganzer Klausuraufgaben im selben Eintrag `rechenweg-wiederholung` unter
  `klausur-<fach>:<N>` (`recordExamTaskReview`, `examTaskReviews`).
- Seit M13 Schritt 8b-5: `MockRecord.forms` (grobe Formen je Aufgabe, nur mit `blocks`, je höchstens `MAX_FORM_LENGTH` 500 Zeichen,
  sonst fehlen nur sie), `recentMockForms(key)` für die Wahl einer neuen Nummer. Gespeichert ist weiter nur eine laufende
  Probeklausur für alle Schlüssel.
- Kurze Fragen für jeden Tag (M11 Schritt 4b): `daily.ts`, Schlüssel `rechenweg-taeglich` (je Thema Tag in Ortszeit und heute
  beantwortete Nummern), „Fortschritt löschen“ leert ihn; mehr in `mechanik-kurz.md`.
