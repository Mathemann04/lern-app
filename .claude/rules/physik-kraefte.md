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
  3,6 bzw. 1000, Bild, Fehler je Stufe), `kraefte.test.ts` prüft nur noch die Fehler ohne `phys-kb-`; Browser-Test `e2e/physik-grundgesetz.spec.ts`.
- Baustein „Gewicht und Gravitation“ (3a-3, Id `gravitation`, Fragen ab Nummer 31, Teil `GR` in `bank/kraefte.ts`) `generators/gravitation.ts`, zwei
  Rechenarten, beide frei. Daten: `CELESTIALS` (Erde und neun weitere mit `g`, Masse `M` als `Sci` = [Mantisse, Hochzahl], mittlerer Radius `R` in km;
  Index `name` wie `g_\mathrm{Mond}`), `THINGS` (18, `space` = auch auf anderen Himmelskörpern, `igen` unbestimmt im Genitiv), `LIFTERS`, `PAIRS` (15,
  Text mit {m1} {m2} {r}, `rFactor` 100/1000 für cm/km), `MATERIALS` (Kugeln: Masse aus Dichte und Durchmesser auf zwei Ziffern), `SATELLITES` (15),
  `ORBITS`, `FRACTIONS`. $G = 6{,}67 \cdot 10^{-11}$ steht in jeder Aufgabe (`G_GIVEN`), gerechnet wird mit `G_CONST`. Rechenart `gewicht`: Stufe 1
  `gewichtBasic` (F, m auf der Erde; K, mK auf einem anderen Himmelskörper, dann Zeichen mit Ort `F_\mathrm{G,Mond}`), Stufe 2 `gewichtTransfer`
  (hin/zurueck/quer: Masse, „Masse dort“, Gewichtskraft dort) und `hebenTask`, Stufe 3 `fallbeschleunigungTask` (radius/durchmesser: Ansatz, Radius in
  m, g, Gewichtskraft). Rechenart `gravitationsgesetz`: Stufe 1 `lawBasic` (kraft; beide = dazu die Gegenkraft, nur Paare mit Massenverhältnis ≥ 3),
  Stufe 2 `oberflaecheTask` und `satelliteTask` (Schritt „Abstand“ mit Bild in der Frage), Stufe 3 `hoeheGewichtTask` (Ansatz, Faktor k, Gewicht) und
  `bruchteilTask` (r/R = √k, h). Form `grav:<Stufe>:<Art>[:k]`. Falsche Formeln bleiben stehen, auch wenn sie mit den Zahlen fast dasselbe ergeben
  (`formulaChoices`); Zahlen-Schritte `numberStep` wie in `grundgesetz.ts` (Einheit '' = ohne). Fehler `phys-grav-…` (18) mit `course: KRAEFTE`, dazu
  `phys-kb-masse-nicht-kg` und `phys-vorsatz-nicht-umgerechnet` (km, cm). Gezielt üben: `GEWICHT_LEVEL_RULES`, `GESETZ_LEVEL_RULES`, je Art
  `…_VARIANT_RULES` (mit Fokus nur Arten, die den Fehler kennen). Bilder (alle `resultForces`, Hinweis „nicht maßstäblich“ in `resultNote`):
  `weightFigure` (Kraftmesser je Himmelskörper, Pfeile `fg-<id>` nach unten im Verhältnis der Kräfte, Namen als `label`), `planetFigure` (Körper auf
  der Oberfläche, Pfeil `fg`, Maßlinie R), `pairFigure` (Kugeln links groß, rechts klein, Pfeile `f-klein`/`f-gross` gleich lang aufeinander zu,
  Zeilen von Maßlinien als Bruchteile des Abstands), `orbitFigure` (maßstäblich, wenn der Körper mindestens 26 Bildpunkte über der Oberfläche liegt).
  Dafür in `forces.ts` die Teile `span` (Maßlinie mit Endstrichen, Name über `spanLabel`, `side`) und `label`, `ball.tex`; `ForceFigure.tsx` zeichnet sie
  (`data-span`). Karten `phys-masse-gewicht`, `phys-gravitationsgesetz`, `phys-fallbeschleunigung`, `phys-abstand-mittelpunkte`. Tests
  `phys/gravitation.test.ts` (Angaben mit Zehnerpotenz und Tausendergruppen aus dem Text gelesen, eigene Formeln und eigenes $G$, Zwischenschritte,
  Folgefehler, Bilder: Pfeile, Maßlinien von Mittelpunkt zu Mittelpunkt, maßstäbliche Bahnen), `kraefte.test.ts` prüft die Fehler ohne `phys-kb-` und
  `phys-grav-`; Browser-Test `e2e/physik-gravitation.spec.ts`. Seit 3a-3 zeigt der freie Modus `resultForces` (`FreeTaskScreen.tsx`), und `valueLatex`/
  `toRat` rechnen über `preciseRat` (Werte bis $10^{23}$ und um $10^{-8}$).
- Baustein „Kräfte addieren und zerlegen“ (3b-1, Id `zerlegen`, Fragen ab Nummer 41, Teil `ZL` in `bank/kraefte.ts`) `generators/zerlegen.ts`, zwei
  Rechenarten, beide frei (Ergebnis immer ein Betrag; Richtung als Schritt davor, Einheit `'°'` nur geführt). „resultierende“: `R_VARIANTS` je Stufe
  (1 `senkrecht-res`/`senkrecht-teil` mit `SQUARES`, `komponente-h`/`-v` mit `SLANTS`; 2 `schraeg` mit `PAIRS` spitz/stumpf, `komponenten` mit
  `PLANES` und `PATTERNS`; 3 `drei` nur Quadrant II bis IV, `gleichgewicht` mit `BALANCES`). „seilkraefte“: `S_VARIANTS` (1 `seil-h`/`seil-v`/`last-h`/
  `last-v` mit `HANGS`, h doppelt gewichtet; 2 `durchhang` tan/sin mit `gap` und `line`, `hoechstlast` mit `limits`; 3 `unsym` mit `UNEVENS`, `schlepper`
  mit `TOWS`). Je Art eine Liste der Fehler (`…_RULES`), Stufenlisten `RESULTIERENDE_LEVEL_RULES`, `SEILKRAEFTE_LEVEL_RULES`. Situation vor den Zahlen
  (`balance`, `hang` außerhalb von `retry`, nur ohne Fokus). Helfer: `numberStep` (signed für Komponenten und Winkel, `scale`; Winkel mit gleicher
  Richtung fallen weg), `formulaStep` (falsche Formel mit Wert unter 6 % neben der richtigen: neu ziehen), `componentSteps` (Summe oder Gleichgewicht mit
  `sign`), `magnitudeStep` (weitergerechnete Fehler der Komponenten), `richtungStep` mit `directionWrongs`, `fn` für `\sin`/`\cos` in String.raw (nie
  `\${…}` schreiben, das wird nicht eingesetzt). Form `zl:<Stufe>:<Art>:…`. Fehler `phys-zl-…` (20) mit `course: KRAEFTE`, dazu `phys-grav-masse-gewicht`,
  `phys-grav-mal-geteilt`, `phys-kb-masse-nicht-kg`, `phys-vorsatz-nicht-umgerechnet`. Karten `phys-kraft-komponenten`, `phys-kraefteparallelogramm`,
  `phys-krafteck`, `phys-last-zwei-seile`. Bilder `phys/forceSum.ts` als `VectorDrawing` mit `scene` (gezeichnet von `ui/draw/VectorFigure.tsx`, also
  `data-testid="vector-figure"`): `pairDrawing` (Parallelogramm, Fehler `sum`/`diagonal`), `componentDrawing`, `polygonDrawing` (Krafteck rechts daneben,
  nur der Bogen der Ergebniskraft), `knotDrawing` (Krafteck darunter bei flachen Seilen unter 40°, sonst daneben; Fehler als Krafteck, das sich nicht
  schließt; mit `sling` eigenes Bild `slingDrawing` für Ketten von den Ecken der Last zu einem Haken, `Hang.sling`), `sagDrawing` (Maße, flache Seile steiler gezeichnet), `towDrawing`. Erster Schritt: `drawing` nur mit Gegebenem (unbekannte Seilkräfte gleich
  lang, „nicht maßstäblich“), Ergebnis `resultDrawing` mit Phasen. Tests `phys/zerlegen.test.ts` (Angaben samt Gradzahlen aus dem Text, eigene Vektorsummen,
  Knoten und Schlepper mit der Cramerschen Regel, Formeln und Ansätze mit `parseLatexEquation` eingesetzt, jeder falsche Wert jedes Schritts seinem Fehler
  zugeordnet, Krafteck schließt sich), `kraefte.test.ts` prüft die Fehler ohne `phys-zl-`; Browser-Test `e2e/physik-zerlegen.spec.ts`. Im Fließtext nie
  „null“ (Tests suchen es als Platzhalter): $0$ bzw. $\vec 0$.
