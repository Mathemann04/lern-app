---
paths:
  - "src/engine/mech/ausnahme*"
  - "src/ui/mech/AngleFigure.tsx"
---

# Notizen: Ausnahmewinkel (M11, Spur C)

Baustein der Tätigkeit „Lagerkräfte“ (Schritt 3c-3, nur Stufe 5, nur im Lehrbuch); allgemeine Notizen zur Mechanik in
`.claude/rules/mechanik.md`, „So wackelt es“ und Rang in `mechanik-bestimmt.md`, Plan docs/PLAN-M11.md, Entscheidungen vom 01.01.2027.

- `mech/ausnahmeScene.ts`: Tragwerk `Scene` im Raster (Längen in $a$) mit einem drehbaren Lager `rot` (`pendel`: Zugkraft
  (side·cos φ, −sin φ); `los`: Druckkraft (side·sin φ, cos φ)). Arten `AusnahmeKind`: `fest` (Festlager und `rot`), `drei` (drei
  einwertige Lager, Gestalt `parallel` mit φ₀ = 90° nur mit waagrechter Last, sonst wäre die Stützkraft null), `haengt` (Teil im Gelenk
  $G$, nur dieser Teil wird gerechnet), `gekoppelt` (Festlager, Gelenk und zwei einwertige Lager, zwei Momentengleichungen). Alles genau:
  Einträge `Lin` = k + s·sin φ + c·cos φ mit Brüchen; `systemOf` → `System` (Zeilen, Spalten, `det`, `detRhs`, `pow` = Hochzahl von $a$),
  `entriesOf` mit `Slip` für falsche Matrizen, `detOf`, `angle0` (φ₀ aus dem Tangens), `forceTerm` (Zähler positiv, teilerfremd).
  `mechanismAt` prüft die Bewegung mit dem Rang aus `kinematics.ts`. `solveScene` → `Solved` mit `shown` (Winkel im Bild der Aufgabe,
  mindestens 15° neben φ₀) und `near` (ganze Grad dicht neben φ₀). Entwürfe, deren Stütze oder Last ein Lagerzeichen kreuzt, fallen weg
  (`drawScene`).
- `mech/ausnahmeTasks.ts`: `AUSNAHME_BLOCK` (Code 67), Art aus eigenem Zufall `tm-ausnahme-art:<Nummer>`. Schritte `start` (nur zwei
  Teile), `matrix`, `det`, `winkel`, `bedeutung`, `kraft`, `nahe`, immer vier Antworten; Fehler `AUSNAHME_RULES` (18,
  `tm-ausnahme-…`; der Startschritt nutzt dazu `tm-gelenk-system`), Karte `tm-ausnahmewinkel`. Die Matrix heißt $K$ (nicht $A$ wie das
  Lager). Frei: `answers` mit `\varphi_0` (Winkel, eine Stelle) und `F_B(36^\circ)` (zwei Stellen, Einheit `F` bzw. `q_0\,a`),
  geprüft von `checkMechEntries`, eigener Arbeitsauftrag `freeInstruction`. Form
  `tm-lager|5|ausnahmewinkel|Art|Gestalt und Maße|gespiegelt|Lagerart|Last`.
- Bilder: `PlanarFigure.room` = Lager in anderen Stellungen (nur Platz und Maßstab, nicht gezeichnet), damit das Bild beim Drehen ruhig
  bleibt; `FigAngle.name` bzw. `los.angleName` = Formelzeichen am Winkel, steht hinter dem Ende der Hilfslinie (im spitzen Bogen läge
  es auf der Stütze). Bild zum Anfassen `AngleSweep` (`task.resultAngle`, geführt, frei und auf der Lernkarte): `sweepAt` (rastet bei φ₀
  ein), `sweepCurve` (bei φ₀ unterbrochen, am Rand abgeschnitten), `sweepLimit`; gezeichnet von `ui/mech/AngleFigure.tsx`
  (`data-testid="angle-figure"` mit `data-deg`, `data-hit`, `data-running`; `angle-slider`, `angle-readout`, `angle-curve`; der Punkt
  `data-point` fehlt bei φ₀).
- Tests `mech/ausnahmeTasks.test.ts`: das volle Gleichgewichtssystem je Aufgabe mit Kommazahlen aus dem Bild neu aufgestellt (Determinante
  null genau bei φ₀, Stützkraft), Matrizen, Determinanten und Terme mit einem kleinen Leser zurückgelesen, jede Aussage zur Bedeutung
  (richtig und falsch) gegen die Geometrie, Startschritt gegen eine eigene Zählung, frei, „So wackelt es“, Bild zum Drehen, Fehler, Karte,
  Abwechslung. Browser-Tests „Ausnahmewinkel“ in `e2e/mechanik.spec.ts` (Nummern dort hängen von den Gestalten ab).
