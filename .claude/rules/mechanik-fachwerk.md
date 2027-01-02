---
paths:
  - "src/engine/mech/truss*"
  - "src/ui/draw/TrussFigure.tsx"
  - "src/ui/guided/RodPick.tsx"
  - "e2e/mechanik-fachwerk.spec.ts"
---

# Notizen: Fachwerke (M11, Spur C)

Tätigkeit `tm-fachwerk` „Fachwerke“ (Schritt 5a, indigo, Bild `truss`, nach „Lagerkräfte“, Lernkarten-Ordner `mechanik`); allgemeine Notizen
zur Mechanik in `.claude/rules/mechanik.md`, Plan docs/PLAN-M11.md, Schreibweisen docs/MECHANIK.md. Ritterschnitt, Spielwiese und die
Klausuraufgabe „Fachwerk“ kommen in 5b.

- Rechenkern `mech/truss.ts`: `Truss` (Knoten in Viertelmetern, Stäbe als Knotenpaare, Lager `fest`/`los` mit `out` = Seite des Lagers), alles
  exakt: Stabkräfte als `Force` = `Surd` (Bruch mal Wurzel, `forceTex` rundet krumme Werte auf zwei Stellen). `solveTruss` (null, wenn nicht
  eindeutig), `countTruss` (k, s, a, f, `mobility`, `mode` = Bewegung), `findZeroRods` (drei Regeln in Runden, äußere Kraft = Lasten und
  Lagerkräfte), `rulesFindAll`, `planNode` (Reihenfolge der Kräftesummen an einem Knoten mit höchstens zwei Unbekannten), `shareOf`/`slopeOf`
  (Anteil und Steigungsdreieck).
- Formen `mech/trussShapes.ts`: `draftOf(rng, shape, n, free)` baut Träger, Dach, Kragträger, Mast, Trapez, Strebenfachwerk … mit n Feldern;
  `free` erlaubt krumme Feldmaße (nur wo nichts gerechnet wird). Knoten römisch (`ROMAN`), Stäbe arabisch, Lager A links bzw. unten.
- Bausteine (`FACHWERK_BLOCKS` in `tasks/blocks.ts`, Gruppe `tm-stabwerk`; Codes `aufbau` 68, `nullstab` 69, `knoten` 110; Mengen
  `FACHWERK_PLAYABLE_COMBOS`), Anschluss in `mechEngine.ts` (`isFachwerkRef`, `planFachwerkTask`, `nextFachwerkSeed`, `prepareFachwerkFree`;
  frei nur `knoten`, die anderen auch im freien Modus geführt):
  - `trussBuild.ts` (Aufbau): `zaehlen`, `lager` (Stufe 1), `grad` (ab 4), `urteil`, dann ein Umbau-Schritt (`weg`, `fehlt`, `umbau`,
    `anschluss`, `halten`, `versetzen`, `bilder`). Das Urteil kommt aus dem Rang, nicht aus f (`verdictOf`); Grund der Bewegung `motionKind`.
  - `trussZero.ts` (Nullstäbe): `tapStep` = `multi` mit `Choice.rod`, genau einmal geprüft. Jeder Schritt zeigt das Fachwerk selbst, darum
    `staticsInSteps` (`guided/types.ts`): oben in der Aufgabe steht es nicht noch einmal. Nur Lasten, bei denen die Regeln alle Nullstäbe finden.
  - `trussJoint.ts` (Knoten): `solveOrder`; Schritte `bild-{n}` (Knotenbilder als Antwort), `gl-{n}-{stab}`, `wert-{n}-{stab}`, `werte-{n}`,
    `wahl-{n}` (Knoten antippen, `Choice.arrow` = `n3`), `aufteilen`, `grenze`. Freie Werte `answers` wie bei den Lagerkräften, mit `surd`
    (Wurzel erlaubt) und Einheit F (Vielfache von $F$).
- Fehler `trussErrorRules.ts` (`TRUSS_R`, 28, `tm-fachwerk-…`), eigener Eintrag `tm-fachwerk` in `errorCatalog.ts`; `tm-lager` nimmt sie aus.
  Karten `tm-fachwerk`, `tm-fachwerk-beweglich`, `tm-nullstab`, `tm-knotenpunkt`, `tm-fachwerk-last`.
- Bild `trussFigure.ts` (`kind: 'truss'` und `'joint'`), gezeichnet in `ui/draw/TrussFigure.tsx`: Maßketten, Stabnummern im Kreis (bei Kreuzung
  versetzt), Lastpfeile auf der Seite, auf der sie keinen Stab kreuzen (`meets`). Beim Ergebnis `state` je Stab (Zug `--vec-c`, Druck orange,
  Nullstab gestrichelt), `table` (`data-testid="rod-table"`), `solve` → „Knoten für Knoten“ (`data-solve`, `data-stage`), `wobble` → „So wackelt
  es“ (`data-wobble`). Name für Vorlesehilfen ist immer der Titel des Bilds. Antippen: `ui/guided/RodPick.tsx` (`data-testid="rod-pick"`,
  Knöpfe `data-rod`, `data-verdict`, Gründe `data-why`).
- Tests `mech/trussTasks.test.ts`: eigenes Gauß-Verfahren mit Kommazahlen, eigene Fassung der Nullstab-Regeln, Gleichungen und Werte aus den
  Antworten zurückgelesen, Umbauten nachgebaut, freier Modus, Karten, Abwechslung. Browser-Test `e2e/mechanik-fachwerk.spec.ts`.
