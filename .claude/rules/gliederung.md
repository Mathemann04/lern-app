---
paths:
  - "src/ui/catalog.ts"
  - "src/ui/SubjectScreen.tsx"
  - "src/ui/AreaScreen.tsx"
  - "src/ui/ActivityScreen.tsx"
  - "e2e/gliederung.spec.ts"
  - "docs/PLAN-M14.md"
---

# Notizen: Gliederung nach Gebieten und Themen (M14)

Plan: docs/PLAN-M14.md (freigegeben 02.12.2026). Erst Mathe (Spur A), die übrigen Fächer nach den Klausuren.

- **Seit M14 Schritt 1 (04.12.2026)** hat Mathe `outline: true` statt `activities` (`catalog.ts`, Typ `Subject`). Die Seite des Fachs
  (`SubjectScreen.tsx`, `OutlineAreaTile`) zeigt alle sieben Gebiete in der Reihenfolge von Skript und Lehrbuch: Grundlagen
  (`mathe-grundlagen`, neu), Algebra (`grundlagen`), Funktionen (`funktionen-graphen`), Grenzwerte und Stetigkeit
  (`grenzwerte-stetigkeit`, neu), Differentialrechnung, Integralrechnung, Lineare Algebra und analytische Geometrie. Jede Kachel nennt
  alle Themen der Gliederung, mit „·“ getrennt (Namen enthalten selbst Kommas), „2 von 7 Themen“ und die Klausuraufgaben
  (`examTasksText`: „Klausuraufgaben 1 bis 3“). Gebiete ohne spielbares Thema blass mit „kommt noch“ (`data-testid="area-soon"`), ohne
  Seite (die Adresse führt zur Startseite, `isAreaAvailable` in `routes.ts`). Darunter „Demnächst: Themen mischen“ (`soon`, bis M14-6).
- **Seite eines Gebiets** (`AreaScreen.tsx`, `OutlineArea`): Abschnitt „Themen“ mit allen Themen der Gliederung (`CourseTile` mit
  `showParts`: „5 Stufen · 18 Bausteine“), kommende blass mit „kommt noch“ und `Course.meanwhile` („Bis dahin in Terme umformen“; ein Test
  prüft, dass der genannte Ort ein spielbares Thema ist). Darunter „Klausuraufgaben aus diesem Gebiet“: je Nummer aus `Area.examTasks`
  eine Kachel mit Titel, Punkten und „in 16 von 16 Klausuren“ (`areaExamBlocks`), sonst ein Satz (`Area.examNote`, Algebra). Jede
  Klausuraufgabe steht in mindestens einem Gebiet; Aufgabe 7 in beiden (Grenzwerte und Stetigkeit, Differentialrechnung); Aufgabe 1 schon
  unter Funktionen, obwohl ihre Bausteine bis M14-3 in „Funktion untersuchen“ (Differentialrechnung) liegen.
- **Kommende Themen** baut `mathSoon(id, title, description, icon, meanwhile?)` (leere `levels`, `cards: null`). Ihre Ids (`mengen`,
  `summen`, `trigonometrie`, `potenzen-wurzeln`, `logarithmen`, `termumformungen`, `ungleichungen`, `komplexe-zahlen`, `grundbegriffe`,
  `rationale-funktionen`, `exp-log`, `trig-funktionen`, `einseitig`, `stetigkeit`, `hospital`, `tangenten`, `stammfunktionen`,
  `integrale`, `determinanten`, `gleichungssysteme`) haben noch keinen Fortschritt und dürfen sich beim Bauen ändern. Die neun
  Tätigkeiten behalten Id, Namen und Seite, bis ihr Schritt sie teilt (M14-2 bis 5b); sie stehen am Platz des Themas, das ihre Id erbt
  (Terme umformen bei Bruchrechnung, Gleichungen lösen bei Gleichungen, Funktionen bei Umkehrfunktionen, Ableiten bei
  Ableitungsregeln, Funktion untersuchen bei Kurvendiskussion, Matrizen und Gleichungssysteme bei Matrizen).
- **Zurück:** Themen eines Fachs ohne `activities` führen zu ihrem Gebiet (`ActivityScreen.tsx` wie `CourseScreen.tsx`), Gebiete zum
  Fach. Physik und Mechanik (`activities`) bleiben beim Fach.
- Bild `sets` (zwei Mengen, Schnitt dunkler) in `AreaIcon.tsx` für Grundlagen.
- **Browser-Tests:** `e2e/gliederung.spec.ts`. Tests, die eine Mathe-Tätigkeit öffnen, gehen seit Schritt 1 über die Seite des Gebiets
  (`#/gebiet/…`) oder klicken erst das Gebiet an. Vorsicht mit Namen ohne `^`: Die Kachel eines Gebiets enthält die Namen aller Themen
  (`/Gleichungen lösen/` trifft auf der Seite von Mathe die Kachel „Algebra“).
