---
paths:
  - "src/engine/phys/**"
  - "src/engine/explain/physCards.ts"
  - "src/ui/phys/**"
  - "e2e/physik.spec.ts"
  - "e2e/physik-*.spec.ts"
  - "docs/PLAN-M10.md"
  - "docs/PHYSIK.md"
---

# Notizen: Physik 1, Tätigkeit „Kräfte“ (M10 Schritt 3, Spur B)

Allgemeines zum Fach, zur Engine und zum freien Modus in `physik.md`, die Bewegungen in `physik-bewegung.md`.

- Tätigkeit „Kräfte“ (3a-1, Id `phys-kraefte`, Ton `rose`, Bild `forces`, Gebiet Dynamik, `KRAEFTE_BLOCKS` in `tasks/blocks.ts`, Gruppe
  `phys-kraefte`; `free: false` bis 3a-2): Bausteine `freikoerper` und `axiome`. Fragen `bank/kraefte.ts` (Freikörperbild ab Nummer 1, Axiome ab
  11; Stufe · 100 + n), Denkfehler `misconceptions/kraefte.ts` und `kraefteWhy.ts`, Fehler `phys-fk-…` mit `course: KRAEFTE` in `errorRules.ts`,
  Karten `phys-freikoerperbild`, `phys-kraftarten`, `phys-newton-resultierende`, `phys-actio-reactio` (`physCards.ts`, Ordner `phys-kraefte` in
  `cards.ts`), Fehlerstatistik in `errorCatalog.ts`.
- Bild-Daten `phys/forces.ts`: Koordinaten in Bildpunkten mit y nach oben, Winkel in Grad (0 rechts, 90 oben). `SceneProp` (floor, ceiling,
  wall, wedge mit Winkelbogen, box mit `main` = freigeschnittener Körper und optional `tex` „1“/„2“, ball, rope, pulley, wheel, cabin, rod,
  path, motion = Pfeil der Bewegung, keine Kraft), `ForceArrow` (id = Id der Antwort, tex, from, angle, length, tone a/b/c/r, label),
  `ForceFigure` (props, arrows, view, body, `shown` = nur diese Pfeile). Helfer: `arrowGap`, `placeLabels(arrows, bodies)` (Namen weichen Namen,
  Pfeilen und Körpern aus; endet ein Pfeil im Körper, darf sein Name dort stehen), `bodiesOf`, `inBody`, `exitDistance`, `placeMotion` /
  `motionClear` (Pfeil v weicht Kraftpfeilen, Namen und Körpern aus), `viewOf`, `mirrorProp`.
- Generator `generators/freikoerper.ts`: Szene `Scene` aus einem `Builder` (`SCENES`, je Stufe `LEVEL_SCENES`: 1 liegt/haengt/fliegt/gleitet,
  2 rampe-haftet/rampe-rutscht/gezogen/wand/zwei-seile, 3 lkw/stapel/rolle/aufzug/hinauf). Kräfte `Cand` mit Betrag `size` in N (aus Masse, Winkel,
  Reibungszahl, Beschleunigung), `rule` (falsch: Fehler beim Wählen; richtig: beim Vergessen), `why`, `caption` „von X auf Y, Richtung“, bei
  richtigen `partner` (Gegenkraft in Worten) und `by`. Bausteine `weight`, `normal`, `counter` (F'_N), `friction`, `frictionWrong`, `noFriction`,
  `rope`, `moveForce`, `inertia`, `noContact`, `otherBody`, `slopeDown`, `normalUp`, `weightTilted`. Texte mit `⟨links⟩`/`⟨rechte⟩` …:
  `buildScene` spiegelt zufällig und tauscht sie (auch in Gründen und Gegenkräften). Gleich groß in Ruhe/gleichförmig: Beschleunigung genau 0
  setzen (der Test vergleicht exakt). Nomen `der/die/das(w)` bzw. `noun(...)` mit Formen nom/acc/dat/ind/rel, `von()`, `an()`.
- Rechenart `freikoerper`: `chooseCands` (alle richtigen, ein bis drei falsche, höchstens sechs, keine mit `clash`: fast parallel unter 20° und
  näher als 7 Bildpunkte; `focus` zuerst), Schritt `freikoerper` mit `multi` und `forces` (Antworten mit `missedRuleId`/`whyMissed` bzw.
  `errorRuleId`/`whyWrong`, `caption`), ab Stufe 2 `resultierende` (erste Option der Szene richtig), Stufe 3 bei Aufzug und Rolle `vergleich`;
  beide mit `forces` = fertiges Bild. Antworten `Option` mit `angle` (behauptete Richtung, `null` = $0$; der Test vergleicht mit `accel`)
  und optional eigener Begründung `why`; `compare.values` = die beiden Beträge. Vergleich: `phys-fk-vergleich-richtung` nur beim Bremsen,
  sonst `phys-fk-vergleich-gegen`. `resultForces` mit `shown` = richtige. Längen `arrowLength` (Verhältnis der Beträge, mindestens 24, aus dem
  Körper mindestens 14 heraus). Form `fk:<Stufe>:<Szene>:<Fall>:<falsche Ids>`, Stoff `<Szene>-<Situation>`.
- Rechenart `gegenkraft` (Baustein `axiome`): `pairSetup` (Kraft mit `partner`; falsch: Kraft im Gleichgewicht, Gegenkraft einer anderen
  Kraft, „es gibt keine“), ab Stufe 2 „Betrag und Richtung“; Bild = Szene mit nur dieser Kraft (`step.forces` ohne `multi` = festes Bild).
  `PAIR_SCENES` (Stufe 1 auch `gezogen`, sonst zu wenig Formen).
- Oberfläche: `ui/phys/ForceFigure.tsx` (`data-testid="force-figure"`, `data-state` pick/checked/done, Pfeile `data-arrow` mit `data-state`
  on/off, `data-verdict`, `data-angle`; Antippflächen `data-tap`; Bewegung `data-motion`; Namen als KaTeX darüber mit Lichthof) und
  `ui/phys/ForcePick.tsx` (Liste `data-testid="force-pick"`, Zeilen `data-force`, `data-verdict` hit/wrong/missed/skipped, Begründung gleich
  sichtbar). `TaskScreen.tsx`: `step.forces && step.multi` → `ForcePick`, `checkMulti` zählt auch `missedRuleId`; Rückmeldung „Oben steht bei
  jeder Kraft …“ ohne Wiederholungssatz; Ergebnis „Lösung“ mit `resultForces`. Lernkarten zeigen `resultForces` bzw. das Bild des ersten Schritts.
  `phys/focus.ts` findet auch `missedRuleId`.
- Tests `phys/kraefte.test.ts` (eigene Zerlegung: Σ der richtigen Kräfte = m·a in allen Szenen; Bild: Pfeile im Ausschnitt, keine verdeckt, Namen
  überlappen nicht, Pfeil v frei; Längen; Texte; Fehler auf Karten; gezielt üben; Abwechslung je Rechenart und Stufe), Browser-Test
  `e2e/physik-kraefte.spec.ts` (Antippen im Bild über `elementFromPoint`, Prüfen, Urteile, Ergebnis, Aufzug mit Vergleich, Gegenkraft, Karten).
