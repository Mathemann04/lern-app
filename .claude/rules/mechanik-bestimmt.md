---
paths:
  - "src/engine/mech/kinematics*"
  - "src/engine/mech/bestimmt*"
  - "src/engine/mech/planarFigure.ts"
  - "src/ui/draw/PlanarFigure.tsx"
---

# Notizen: Statische Bestimmtheit (M11, Spur C)

Baustein der Tätigkeit „Lagerkräfte“; allgemeine Notizen zur Mechanik in `.claude/rules/mechanik.md`, Plan docs/PLAN-M11.md
(Schritt 3a), Fachstoff docs/MECHANIK.md („Statische Bestimmtheit“).

- Rechnung (Schritt 3a): `mech/kinematics.ts`. Tragwerk `KStructure`: Teile (Listen von Stäben), Lager `KSupport` an einem Teil
  (`fest`, `los` mit `normal` = Richtung der Lagerkraft, `einspannung` mit `wall`, `pendel`/`seil` mit `anchor`), Verbindungen `KLink`
  (`gelenk` mit zwei Teilen, `stab` = Pendelstab zwischen zwei Teilen, etwa ein Zugband). Koordinaten Vielfache von 1/4 m, Richtungen
  ganzzahlig (sonst Fehler). `equilibriumColumns` (je Reaktion eine Spalte der Länge 3n, Gelenk gegengleich), `rref`/`nullSpace` mit
  Brüchen, `analyze` → `Analysis` (n, a, z, f, Rang, `mobility` = 3n − Rang, `redundancy` = a + z − Rang, `mode` = erste Lösung von
  Aᵀq = 0 je Teil (u, v, w), Punkt p bewegt sich um (u − w·p_y, v + w·p_x)). `poleOf`, `moveOf`, `mechanismKind`: ein Teil `parallel`
  (verschiebt sich) bzw. `punkt` (dreht sich), mehrere `teil` (nur ein Teil bewegt sich, um ein Gelenk) bzw. `gerade` (Drehpunkte und
  Gelenke zwischen bewegten Teilen auf einer Geraden), sonst `andere` (kommt nicht vor).
- Aufgaben: `mech/bestimmtTasks.ts`, Baustein `bestimmt` (Code 65, Gruppe `tm-tragwerk`, in `LAGER_PLAYABLE_COMBOS` jeder Stufe allein;
  `isBestimmtRef` geht in `buildMechTask` vor, `mechTaskBlocks` = [`bestimmt`], `nextLagerSeed` zieht ihn wie die anderen,
  `hasLagerFreeTask` nein: frei geführt). Vorlagen je Stufe `draft1` … `draft5` (`singleDraft` Balken/Winkel/Rahmen mit Lagerarten
  f, l, e, p, s; `gerberDraft` mit Rezepten `GERBER` nach f; `frameDraft` Dreigelenkrahmen und -bogen; `tieDraft` mit Zugband;
  `chainDraft` Balken mit Gelenken an Stellen; `designDraft` Gelenkträger entwerfen), Stellen mit `spot` (gibt es keine, wirft sie
  `NO_SPOT`, der Versuch wird verworfen). `build` spiegelt und benennt (Lager A, B, … nach x, Gelenke G, H). Das Urteil `verdictOf`
  kommt aus dem Rang (Tragwerke mit mehr als einer Bewegung werden verworfen), `fits` prüft, ob es zur Stufe passt (Stufen 1 und 3
  ohne Ausnahmefälle, Stufe 2 nur f = 0 mit parallel/punkt, ab 4 gerade/teil). Schritte `lager`, `urteil` (Stufe 1 `urteil1`, 2
  `urteil2`), Stufe 3 `teile`, `zwischen`, `lager`, `urteil3` (Formel mit Urteil), ab 4 `abzaehlen` (n, a, z zusammen) und `urteil4`;
  Entwurf `lager`, `anzahl`, `lage` (vier Bilder `compact` + `large`). Falsche Antworten aus 20 Fehlern `tm-bestimmt-…` (`BESTIMMT_R`,
  `BESTIMMT_RULES`, nicht in den älteren Tests der Lagerkräfte), Karten `tm-bestimmt`, `tm-kinematisch`, `tm-gerber`. Form: Gestalt
  mit allen Stäben, Lagern (Art, Stelle, Richtung) und Verbindungen (`signature`).
- Bild: `structFigure` (ohne Lasten, `title` = Name des Bilds für Vorlesehilfen, Pendelstab als Stab mit zwei Gelenkringen; Schräge
  Stützen und Seile mit Steigungsdreieck `strutAngle`). Zum Ergebnis `wobble` (`PlanarFigure.wobble`: je Teil Stäbe, Gelenke, Drehpunkt
  und Winkel bzw. Verschiebung beim größten Ausschlag, `bars` für Stützen, Seile, Pendelstäbe; `wobbleAt` in `planarFigure.ts` genau
  gedreht) und `guides` (gestrichelt, nur bei Ausnahmefällen). `ui/draw/PlanarFigure.tsx`: Knopf „So wackelt es“
  (`data-testid="wobble-play"`), `data-wobble` idle/running/done am Bild, bewegtes Tragwerk `data-wobble-shape` in `--vec-c`, das ruhende
  währenddessen blass, am Ende gestrichelt mit Satz darunter; Platz für beide Ausschläge immer im Ausschnitt; Hilfslinien `data-guide`.
- Tests `mech/bestimmtTasks.test.ts`: eigene Gleichgewichtsmatrix mit Kommazahlen und Rang, Bewegung erfüllt jede Reaktion, Gründe gegen
  die Geometrie, Antworten und falsche Zahlen je Fehler, Fehler auf den Karten (Katalogbeispiel als Formel setzbar), Bild gegen Tragwerk,
  „So wackelt es“ hält die Lager, Entwürfe, Abwechslung. Browser-Tests in `e2e/mechanik.spec.ts` (Nummern dort hängen von den Vorlagen ab).
