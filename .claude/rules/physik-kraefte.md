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
- Baustein „Kraft und Beschleunigung“ (3a-2, Id `grundgesetz`, Fragen ab Nummer 21, Teil `GG` in `bank/kraefte.ts`) `generators/grundgesetz.ts`, zwei
  Rechenarten, beide frei (seit 3a-2 hat „Kräfte“ `free: true`). `MOVERS` (19, `massUnit` kg/t/g, `drive` A/Z/S/K = Antriebs-, Zug-, Schubkraft,
  mittlere Kraft beim Schuss, `resist` mit Anteil von $m\,g$, `pair` = Satz mit {F1}/{F2}, `look` vehicle/box/ball für das Bild). Rechenart
  `kraft-beschleunigung`: Stufe 1 `basicTask` (Varianten F/a/m je an/brems: Formel aus `BASIC_FORMULAS`, einsetzen; res-gegen, res-mit: Schritt
  „Resultierende Kraft“ mit Bild, dann $a$; Massen nur bis 50 t, in kg), Stufe 2 `deepTask` (kraft/masse: `accelFormula`, $a$ einsetzen, Kraft
  bzw. Masse; bewegung: $a$ aus der Kraft, `motionFormula`, einsetzen; Schuss und Schlag immer aus der Ruhe), Stufe 3 `examTask` (widerstand,
  noetig, ausrollen, bremsen: Ansatz mit Bild, allgemein, Grenzfall `phys-kb-grenzfall`, einsetzen). Form `kb:<Stufe>:<Variante>:<an|brems|t|s>[:t|s]`.
  Rechenart `kraft-faktor` (`KRAFT_FACTOR_KINDS`, Form `kb-faktor:<Stufe>:<Art>`; Text nennt nur, was sich ändert, und den alten Wert).
  Zahlen-Schritte `numberStep` (Werte in SI, angezeigt in `unit`, nur positive falsche Werte, `kept` = falsche, die dastehen, für Folgefehler),
  Einheitenfehler `slipWrongs` (km/h, Masse nicht in kg, kN). Angaben im Text immer als „$Zeichen = Zahl\,Einheit$“ (der Test liest sie so).
  Fehler `phys-kb-…` (10) mit `course: KRAEFTE`, dazu `KRAEFTE_BORROWED` in `errorRules.ts` (Umrechnen, Bewegungsgleichungen, Faktorfragen; in
  `errorCatalog.ts` unter „Kräfte“) und `phys-fk-res-null`. Gezielt üben: `KB_LEVEL_RULES`, `KRAFT_FAKTOR_RULES` (nur Fehler, die in der Stufe
  wirklich vorkommen; ein Test prüft das). Bild `forceFigure` (waagrechte Pfeile `fa` Antrieb, `fb` Bremse, `fw` Widerstand, `f` einzige Kraft, `f1`/`f2`, gleiche
  Richtung übereinander, Boden als Hindernis für die Namen) und `motionFigure`. Karten `phys-grundgesetz`, `phys-kraft-bewegung`,
  `phys-fahrwiderstand`, `phys-kraft-faktor`. Tests `phys/grundgesetz.test.ts` (Angaben aus dem Text, eigene Formeln, Einheitenfehler als Faktor
  3,6 bzw. 1000, Bild, Fehler je Stufe), `kraefte.test.ts` prüft nur noch die Fehler ohne `phys-kb-` und `phys-grav-`; Browser-Test `e2e/physik-grundgesetz.spec.ts`.
- Baustein „Gewicht und Gravitation“ (3a-3, Id `gravitation`, Fragen ab Nummer 41, Teil `GR` in `bank/kraefte.ts`) `generators/gravitation.ts`, zwei
  Rechenarten, beide frei, je Stufe Gewicht 0,5. Daten und Bilder `phys/gravity.ts`: `GAMMA` = 6,674·10⁻¹¹ (in LaTeX $G$; `G` aus `forces.ts` ist
  9,81!), `CELESTIALS` (Masse als Ziffern und Hochzahl, Radius in km, `solid`; Gasplaneten und Sonne nur im Gravitationsgesetz), `surfaceG` (aus
  Masse und Radius auf drei Ziffern, Erde fest 9,81; Daten so gewählt, dass die üblichen Werte herauskommen, Test gegen eigene Tabelle), `gTex`
  (`g_\mathrm{Mond}`). Zahlen: `numLatex` (drei gültige Ziffern, Zehnerpotenz ab 10⁶ und unter 10⁻³; anders als `motion.ts/valueLatex` genau auch
  über 10²¹ und unter 10⁻⁹), `sciLatex`, `plainLatex`, `ratOf` (Bruch für die freie Eingabe, jede Größe). Im Generator eigene `numberChoices`
  (Abstand 6 %/3 % gemessen am größeren Wert, weil falsche Werte oft viele Zehnerpotenzen daneben liegen) und `freeNumber`; eigene Fehler stehen
  in der Liste vor weitergerechneten (gleiche Werte: der eigene gewinnt, sonst verschwand etwa `phys-grav-gewicht-eingesetzt` hinter
  `phys-grav-masse-gewicht`). Rechenart `gewicht` (`GW_VARIANTS` je Stufe, `GW_RULES` je Variante, gezieltes Üben wählt nur Varianten mit dem
  Fehler; `THINGS` mit `space`, `drop`, `meter`, `LIFTERS`, `JUMPERS`, `DROPPERS`, `OTHER_SOLID`): Stufe 1 `earthTask` (gewicht/masse),
  `placeTask` (ort: Masse dort, dann Gewicht); 2 `convertTask` (umrechnen, Form mit N/kN; Fokus Vorsatz wählt eine schwere Last), `liftTask`
  (heben), `measureTask` (g-messen, kg/g); 3 `fallTask` (fall:gewicht/masse), `riseTask` (sprung, fallzeit). Rechenart `gravitationsgesetz`
  (`GG_VARIANTS`, `GG_RULES`): 1 `lawTask` (`PAIRS`, Form `gg:1:kraft`), `surfaceTask` (`SPHERES` mit Dichte, Form mit gleich/ungleich); 2
  `surfaceGTask` (g-planet:g/gewicht), `heightTask` (`ORBITERS`, hoehe:kraft/g); 3 `heightFactorTask` (`FRACTIONS`, bruch/prozent),
  `planetFactorTask` (`PLANETS`, g/gewicht), `bodyMassTask` (masse-planet). Die Wahl „Welcher Abstand?“ hat kein Bild (es verriete die
  Antwort), das Bild kommt im Schritt danach. Bildunterschriften stehen im `resultNote` (bei `resultLatex` zeigt der Lernbildschirm kein
  `resultText`). Fehler `phys-grav-…` (12), dazu `phys-kb-mal-geteilt`, `-kehrwert`, `-masse-nicht-kg` und aus `KRAEFTE_BORROWED`. Karten
  `phys-masse-gewicht`, `phys-gewicht-orte`, `phys-gravitationsgesetz`, `phys-ortsfaktor`, `phys-gravitation-faktor`.
- Bilder in `forces.ts` seit 3a-3: `SceneProp` `sphere` (Kreis mit Mittelpunkt, `tex` = Name im Körper), `span` (Maßlinie mit Spitzen, `shift` quer
  mit gestrichelten Hilfslinien, `side`; `spanGeometry`), `text` (Beschriftung, etwa „Erde“ über einem Teilbild); `ForceFigure.tsx` zeichnet sie
  (`data-prop="sphere"`, `data-span`). `weightFigure(panels, body)` (je Himmelskörper Decke, Seil, Körper `m`, Pfeil `w1`, `w2` vom unteren Rand
  nach unten, Länge im Verhältnis der $g$), `gravityFigure({ mode: mittelpunkte|oberflaeche|hoehe|auf, big, small, bigTex })` (links großer Körper
  im Ursprung, Pfeile `fa` auf den rechten, `fb` auf den linken, gleich lang; Maßlinien und Namen als Hindernisse für die Kraftnamen). Der freie
  Modus zeigt `resultForces` seit 3a-3 nach „Richtig!“ und am Ende des Lösungswegs (`FreeTaskScreen.tsx`). Tests `phys/gravitation.test.ts`
  (Angaben aus dem Text mit Zehnerpotenzen gelesen, eigene Formeln, Einheitenfehler um 10³/10⁶, Bilder: Längen, Maßlinien, keine Namen
  überlappen), Browser-Test `e2e/physik-gravitation.spec.ts` (Einheitenknopf mit `exact: true`, sonst passt „Newton“ auch auf „Kilonewton“).
