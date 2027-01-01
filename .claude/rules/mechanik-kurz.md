---
paths:
  - "src/engine/mech/quickQuestions*"
  - "src/ui/daily*"
  - "src/state/daily*"
  - "src/ui/ReviewPage.tsx"
  - "e2e/mechanik-kurz.spec.ts"
---

# Notizen: kurze Fragen für jeden Tag (M11 Schritt 4b)

- **Was:** fünf kurze Fragen am Tag in Technischer Mechanik 1, ohne Rechnen: Wertigkeit, bestimmt oder nicht, welche Gleichung
  zuerst. Erreichbar über „Wiederholen“ auf der Klausur-Karte und im Klausur-Überblick (`#/wiederholen/mechanik`), sonst nirgends.
- **Fragen** (`engine/mech/quickQuestions.ts`): 29 Fragen (`SPECS`), jede ein einzelner Schritt aus einer Aufgabe der Tätigkeiten
  (`buildFreiTask`, `buildLagerTask`, `buildFrameTask`, `buildBestimmtTask`, `buildMehrteiligTask`); Bild, Antworten und Erklärungen
  kommen von dort. Wer dort Schritte umbenennt (`wertigkeit`, `lager`, `zwischen`, `urteil`, `welche`, `start`), bricht die Fragen
  (`quickQuestions.test.ts` baut alle). Eigen sind 303 (waagrechte Kraft des Festlagers, $\sum F_x = 0$), bei 310
  und 311 jede zweite Fassung (das andere Festlager, sonst wäre die Antwort immer dieselbe) und bei 200ern die Herleitung von $a$,
  $n$, $z$ in der Erklärung (`countWhy`), weil hier die Schritte davor fehlen.
- **Nummern** wie bei Wissensfragen (`quiz/numbers.ts`): Hunderter = Art (100 Wertigkeit, 200 bestimmt, 300 Gleichung), 50 Fassungen
  je Frage = 50 Tragwerke. Nie neu vergeben, sie stehen in der gespeicherten Wiederholung. Bei 201 bis 206 legt die Fassung das
  Urteil fest, damit alle gleich oft vorkommen. Neue Fragen (z. B. Fachwerke) hinten an die Art anhängen, höchstens 16 je Art; Platz
  ist noch für eine vierte Art (400).
- **Thema ohne Kachel** (`Subject.daily` im Katalog, Id `mech-kurz`): `courseById` findet es, Listen, Mischung und „Weitermachen“
  nicht; `isDailyCourse`, `reviewCourseIds`. `daily.kinds` nennt die Art der 1. bis 5. Frage und damit ihre Zahl. Ein anderes Fach
  bekommt kurze Fragen mit demselben Feld und einer Engine in `courseEngines.ts`.
- **Ablauf** (`ui/daily.ts`, `ReviewPage.tsx`): zuerst fällige (früher falsch, `state/reviews.ts`, in anderer Fassung), sie zählen
  mit; dann neue bis fünf; mehr fällige kommen alle („Zusatzfrage“). Reihum je Art (`questionRounds.ts`); keine Frage von heute und
  keine eben übersprungene kommt, solange es eine andere gibt (`pickDailyTask`). Übersprungene zählen nicht. Über Mitternacht offen
  geblieben: `useDailyState` zeigt beim Zurückkommen den neuen Tag. Danach „Für heute ist alles wiederholt“, mit Knopf zu einer
  fälligen Klausuraufgabe.
- **Zählung** (`state/daily.ts`, Schlüssel `rechenweg-taeglich`): je Thema Kalendertag auf dem Gerät (Ortszeit) und die heute
  beantworteten Aufgabennummern; „Fortschritt löschen“ leert sie.
- **Adressen:** Das Thema gehört immer zur Wiederholung des Fachs, geführt, auch ohne `?wiederholen=`; `#/thema/mech-kurz` führt zum Fach.
