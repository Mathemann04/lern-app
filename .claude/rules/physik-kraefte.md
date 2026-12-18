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

Allgemeines zum Fach, zur Engine und zum freien Modus in `physik.md`, die Bewegungen in `physik-bewegung.md`. Baustein „Reibung“ (3c-2) in `physik-reibung.md`, „Aufzug und Trägheitskräfte“ (3d-1) in `physik-aufzug.md`, „Kreisbewegung“ (3d-2) in `physik-kreis.md`.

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
  `resultText`). Fehler `phys-grav-…` (15; seit dem Nachtrag Gravitation, 18.12.2026, auch `-durchmesser` bei Kugeln und Himmelskörpern mit
  Durchmesser, Form mit `:durchmesser` am Ende, `byD` in `surfaceTask`/`surfaceGTask`; `-gewicht-gleich` = Gewichtskraft der Erde übernommen in
  `convertTask`; `-m-nicht-gekuerzt` = $g = G\,\frac{m\,M}{R^2}$ nur bei `g-planet:gewicht`, weil der Wert $m$ braucht; „Verhältnis falsch
  herum“ ist `phys-bew-faktor-kehrwert`), dazu `phys-kb-mal-geteilt`, `-kehrwert`, `-masse-nicht-kg` und aus `KRAEFTE_BORROWED`. Karten
  `phys-masse-gewicht`, `phys-gewicht-orte`, `phys-gravitationsgesetz`, `phys-ortsfaktor`, `phys-gravitation-faktor`.
- Bilder in `forces.ts` seit 3a-3: `SceneProp` `sphere` (Kreis mit Mittelpunkt, `tex` = Name im Körper), `span` (Maßlinie mit Spitzen, `shift` quer
  mit gestrichelten Hilfslinien, `side`; `spanGeometry`), `text` (Beschriftung, etwa „Erde“ über einem Teilbild); `ForceFigure.tsx` zeichnet sie
  (`data-prop="sphere"`, `data-span`). `weightFigure(panels, body)` (je Himmelskörper Decke, Seil, Körper `m`, Pfeil `w1`, `w2` vom unteren Rand
  nach unten, Länge im Verhältnis der $g$), `gravityFigure({ mode: mittelpunkte|oberflaeche|hoehe|auf, big, small, bigTex })` (links großer Körper
  im Ursprung, Pfeile `fa` auf den rechten, `fb` auf den linken, gleich lang; Maßlinien und Namen als Hindernisse für die Kraftnamen). Der freie
  Modus zeigt `resultForces` seit 3a-3 nach „Richtig!“ und am Ende des Lösungswegs (`FreeTaskScreen.tsx`). Tests `phys/gravitation.test.ts`
  (Angaben aus dem Text mit Zehnerpotenzen gelesen, eigene Formeln, Einheitenfehler um 10³/10⁶, Bilder: Längen, Maßlinien, keine Namen
  überlappen), Browser-Test `e2e/physik-gravitation.spec.ts` (Einheitenknopf mit `exact: true`, sonst passt „Newton“ auch auf „Kilonewton“).
- Baustein „Kräfte addieren und zerlegen“ (3b-1, Id `zerlegen`, Fragen ab Nummer 61, Teil `ZR` in `bank/kraefte.ts`) `generators/zerlegen.ts`, zwei
  Rechenarten, beide frei, je Stufe Gewicht 0,5. Vektoren und Bilder `phys/forceAdd.ts` (Grad, `cosd`/`sind`, `directionOf` 0 bis 360, `rawArctan` wie
  der Taschenrechner, `angleTex` unter 10° zwei, sonst eine Nachkommastelle; Bilder als `VectorDrawing` mit `scene`: `parallelogramDrawing` (F_1 mit
  `labelRight`, Krafteck: F_2 gleitet an die Spitze, `mistake` = Summe der Beträge), `chainDrawing` (summe/gleichgewicht, Krafteck rechts neben den
  Kräften, x-Achse gestrichelt), `componentDrawing` (Bezug x oder y), `ropesDrawing` (Knoten im Ursprung, Seile 3,6 lang, `weightOnly` in den
  Schritten, Krafteck rechts beim Ergebnis, `sag` für die Durchhang-Skizze ohne Maßstab), `pulleyDrawing` (`hanging`: Seil zur Last senkrecht mit Kiste,
  sonst kommt es waagerecht an)). Neu im gemeinsamen Vektor-Bild: `DrawArrow.labelRight` (Name rechts der Laufrichtung). Rechenart `kraefte-addieren` (`ADD_VARIANTS`,
  `ADD_RULES`): 1 `perpTask` (`PERP`, betrag/winkel, Umlenkrolle nur betrag), 2 `obliqueTask` (`OBLIQUE` mit `phis`, betrag/richtung, Quadrant nur bei
  stumpfem Winkel), 3 `threeTask`, `balanceTask` (`PLANE`, Sektoren `SECTORS`, Gegenstände als [im Satz, Nominativ]), `pulleyTask` (`PULLEYS`,
  `DELTAS` ohne 90°, mit Masse `DELTAS_HANGING` über 90°). Rechenart `kraefte-zerlegen` (`ZER_VARIANTS`, `ZER_RULES`): 1 `slantTask(…, 'x')` (`SLANTS`, Winkel nicht nahe 45°), 2
  `slantTask(…, 'y')` (`UPRIGHTS`) und `symmetricTask` (`SYMMETRIC`, `ref` x/y, Masse oder Gewicht über `loadOf`, Schritt `weightStep`), 3
  `asymmetricTask` (`ASYMMETRIC`, gefragt F_1 oder F_2) und `sagTask` (`SAGS`). Form `zr-add:<Stufe>:<Variante>:<Frage>` bzw. `zr-zer:…`, Stoff
  `<Situation>-<Nummer des Gegenstands>`. Eigene `valueStep` (falsche Werte 6 %/3 %, gemessen am größeren Wert bzw. an `scale`, Winkel auf dem Kreis; Winkel frei mit
  `{}^\circ`, Toleranz 0,3 % oder 0,1°, `also` = Winkel − 360°), `formulaStep`, `textStep`; `attempt` (120 Versuche). Fehler `phys-zer-…` (21), dazu
  `phys-grav-masse-gewicht`, `phys-kb-mal-geteilt`, `phys-kb-masse-nicht-kg`. Karten `phys-kraefte-addieren`, `phys-kraefte-winkel`,
  `phys-kraefte-komponenten`, `phys-kraft-zerlegen`, `phys-seilkraefte`; Denkfehler-Id `phys-mis-kraefte-pythagoras` (die ohne „kraefte“ gehört zu
  den Verschiebungen). Tests `phys/zerlegen.test.ts` (Angaben aus dem Text, eigene Vektoren, Seile über die Cramersche Regel, Fehlerwerte, Bilder:
  Richtung, Verhältnis, Krafteck geschlossen, in den Schritten nichts verraten), Browser-Test `e2e/physik-zerlegen.spec.ts`. Im Fließtext nie
  „null“ klein (Tests suchen das Wort), lieber „heben sich auf“ oder $0$.
- Baustein „Seile und Rollen“ (3b-2, Id `rollen`, Fragen ab Nummer 81, Teil `RO` in `bank/kraefte.ts`) `generators/rollen.ts`, zwei Rechenarten,
  beide frei, je Stufe Gewicht 0,5. Bild „Körper über eine Rolle“ `phys/pulley.ts`: `tableFigure` (Körper 1 auf dem Tisch, Rolle an der
  Kante, Körper 2 hängt), `twoFigure` (zwei Körper über einer Rolle an der Decke, Körper 2 ist der schwerere und sinkt), `chainFigure`
  (Körper von vorn = rechts nach hinten, vorn zieht $F$, zwischen zwei Körpern Platz für beide Pfeile des Seils, ein Name je Seil mittig
  über der Lücke, der zweite Pfeil `hidden`); `stage` 'given' (nur `g1`, `g2` bzw. `f`) oder 'done' (alle Kräfte, Pfeile für $a$, `play`).
  In den Schritten hängt nichts im Bild vom Gesuchten ab: Abstand zur Rolle und Länge der Seile fest (`LONG`), Lücken der Kette fest,
  bei gesuchter Masse `unknownM2` (Körper 2 neutral groß, ohne $F_{\mathrm{G},2}$).
  Längen im gemeinsamen Maßstab (`lengthOf`, Kette kürzer), Seilkräfte mit festem Namen neben der Mitte (`side`/`at`; `placeLabels` hat
  dafür `fixed`). Abspielen allgemein in `forces.ts`: `ForceFigure.play` (`ForcePlay`: Richtung je Gruppe, Gruppe je Teil der Szene, bei
  Seilen je Punkt, Gruppe je Pfeil, `travel` Bildpunkte, echte `a` und `duration`), `playFrame(fig, share)` rückt um travel · share²,
  `playValues` gibt $t$, $v$, $s$, `moveProp`; der Ausschnitt umfasst Anfang und Ende. `ui/phys/ForceFigure.tsx`: mit `play` (und ohne
  Antippen) `data-testid="force-play"` mit `data-state` start/run/pause/done, Anzeige `play-readout` (`data-time`), Knöpfe „Abspielen“/
  „Pause“, „Auf Anfang“, Regler `play-slider` „Zeit verschieben“, 3 s, mit „Bewegung reduzieren“ sofort am Ende; Namen der Teile mit
  Schlüssel nach ihrer Nummer (wandern, ohne neu gesetzt zu werden). Rechenart `koerper-rolle` (`ROLLE_VARIANTS`, `ROLLE_RULES`): 1
  `tableATask`, `tableRopeTask`, `twoATask`; 2 `frictionATask` (`TABLES` mit `mu`, Form mit gleit/roll), `twoRopeTask` (über Körper 1 oder 2),
  `motionTask` (tisch/zwei, t/v); 3 `tableExamTask`, `twoExamTask` (Grenzfall gleich/gross), `massTask` (ohne Gletscher, Masse aus dem Text
  genommen), `startTask` (los/haftet vor den Versuchen ausgelost, deutlich darüber bzw. darunter, beim Haften $m_2 g$ über der
  Gleitreibung; Entscheidung immer mit zwei „Ja“ und zwei „Nein“; Ergebnis „Reibungskraft“ in beiden Fällen, beim Haften ohne
  Abspielen und mit `resultNote`). Fehler, deren allgemeiner Text die Antwort eines Schritts nennen würde, bekommen dort eine eigene
  Rückfrage als `whyWrong` („Welches Seil reißt zuerst?“). Situationen `TABLES` (Namen-Varianten, `rolls` = Rollreibung, `muH` für Haften, `drops` = Fallhöhe fürs
  Abspielen), `TWOS`, `CHAINS` (`names` im Satz, `thread` = Fäden statt Seile, `smooth` = eigener Satz ohne Reibung). Rechenart `seilkette`
  (`KETTE_VARIANTS`, `KETTE_RULES`): 1 `chainATask`, `chainRopeTask`; 2 `chainFrictionTask`, `chainShareTask` (drei Körper); 3 `pullTask`
  (größte Zugkraft, bei drei Körpern zuerst „welches Seil reißt“), `maxAccelTask`. Form `rol:<Stufe>:<Variante>[:…]` bzw.
  `rol-kette:<Stufe>:<Variante>[:…]` (der dritte Teil ist der Untertyp der Lernkarten), Stoff `<Situation>-<Variante des Namens>`.
  Fehler `phys-rol-…` (25), dazu `phys-kb-masse-nicht-kg`, `phys-vorsatz-nicht-umgerechnet`, `phys-kb-kehrwert`, `phys-kb-grenzfall`,
  `phys-bew-halb-vergessen`, `phys-bew-wurzel-vergessen` (seit 3b-2 in `KRAEFTE_BORROWED`), `phys-grav-masse-gewicht`. Nur Fehler, die in der
  Stufe wirklich als Antwort stehen können (Einheitenfehler, die einen negativen Wert gäben, fallen weg). Karten `phys-koerper-rolle`,
  `phys-zwei-koerper-rolle`, `phys-rolle-haften`, `phys-seilkette`. Tests `phys/rollen.test.ts` (Angaben aus dem Text, Beschleunigung und
  Seilkraft mit der Cramerschen Regel aus den Gleichungen je Körper, Masse gesucht durch Halbierung, Bild: gleiche Seilkraft an beiden
  Enden, Verhältnis der Längen, Seile beim Abspielen zusammen gleich lang, nichts stößt an die Rolle, in den Schritten nur Gegebenes),
  Browser-Test `e2e/physik-rollen.spec.ts`.
- Baustein „Federn“ (3b-3, Id `federn`, Fragen ab Nummer 1101 mit Hunderter = Stufe, Teil `FE` in `bank/kraefte.ts`) `generators/federn.ts`, zwei
  Rechenarten, beide frei, je Stufe Gewicht 0,5. Zeichen $D$, $F_\mathrm{F}$ (`FF_TEX`), $D_\mathrm{ges}$ (`D_GES`), $x$, $l_0$. Rechenart `feder`
  (`FEDER_VARIANTS`, `FEDER_RULES`): 1 `kraftTask`, `auslenkungTask`, `konstanteTask` (`HOOKE` je gesuchter Größe, Einheitenfehler `forceSlips`,
  `stretchSlips`, `constantSlips`: cm nicht in m bzw. N/cm wie N/m); 2 `masseTask`, `laengeTask` (`l`: zug/druck, `D`: aus zwei Längen, Länge mit
  Last auf 0,1 gerundet), `kennlinieTask` (Graph mit Punkt $P$ auf glatten Zahlen, gefragt Kraft bzw. Auslenkung außerhalb des Bilds, Punkt $Q$
  erst beim Ergebnis), `endenTask` (`ENDS`, hands/wall); 3 `messreiheTask` (`MESS`, Kräfte in gleichen Schritten, Längen genau mit einer
  Nachkommastelle, Tabelle `tableLatex`, Kennlinie mit $l_0$ nur beim Ergebnis), `rollenTask` (`METERS`), `kennlinienTask` (zwei Geraden A, B,
  Punkte bei derselben Auslenkung). Situationen `ONE` (13, Feder immer weiblich: „sie“; `where`, `load`, `push`, `xRange` für glaubhafte
  Auslenkungen). Rechenart `ersatzfeder` (`ERSATZ_VARIANTS`, `ERSATZ_RULES`): 1 `ersatzDTask` (Beispielkraft fürs Bild, `example`), `gleicheTask`
  (`SAMES`); 2 `parallelLastTask` (weg/kraft), `reiheLastTask` (ges/einzeln), `anzahlTask` (`MANY`); 3 `gemischtTask` (`PLACES`), `autoTask`
  (`CARS`, Kraft je Rad mit `weightStep(share: 0.25)`), `zerschneidenTask` (`CUTS`, parallel/einzeln, k = 2 oder 3), `auslegenTask` (`DESIGNS`,
  Ansatz, allgemein, Grenzfall `phys-kb-grenzfall`, einsetzen). `PAIRS` mit `words` (Stoff `<Situation>-<Wort>`). `weightStep` hat immer drei
  Antworten (Masse statt Gewicht, $\frac{m}{g}$ als `phys-kb-mal-geteilt`, bei Gramm „Gramm als kg“). Gezielt üben wählt Unterfälle nach dem
  Fehler (Druckfeder für `phys-fed-druck-plus`, Anordnung für parallel/Reihe, Auto für Anzahl). Form `fed:<Stufe>:<Variante>[:…]` bzw.
  `ers:<Stufe>:<Variante>[:…]` (dritter Teil = Untertyp der Lernkarten). Formelfehler (Kehrwert, mal und geteilt) mit den Zahlen der Aufgabe in
  ihren Einheiten (`shownAs`), nicht in SI; wo allgemeine Fehlertexte die Antwort nennten, eigene Rückfragen (`withAsked`), „$m\,g$ geteilt“ mit
  eigenem Text (`WEIGHT_DIVIDED`). `PAIRS.first` = Name der Feder mit $D_1$ in Fragen. Fehler `phys-fed-…` (21), dazu `phys-grav-masse-gewicht`,
  `phys-kb-masse-nicht-kg`, `phys-kb-mal-geteilt`, `phys-kb-grenzfall`. Karten `phys-hooke`, `phys-kennlinie`, `phys-feder-enden`,
  `phys-ersatzfeder`; Lernkarten zeigen auch `resultGraph` (`CardBody.tsx`).
- Bild „Ersatzfeder“ `phys/springs.ts`: `stackFigure` (Stufen `SpringStage` von der Halterung zur Last, parallel = mehrere `items` zwischen
  Stangen, in Reihe = mehrere Stufen, `xTex` für eigene Maßlinien; `press` = Druckfedern auf dem Boden; `equivalent` = Ersatzfeder rechts mit
  derselben Last; `pushTex` = statt einer Last zieht bzw. drückt eine Kraft an einem kleinen Griff, bei Druckfedern von oben, die Federkraft
  dann von unten), `pullFigure` (waagerecht, hands/wall), `meterFigure` (Kraftmesser zwischen zwei Rollen), `kennGraph` (GraphFigure mit
  `axisNames`, Geraden ab `start` = $l_0$). Längen im Bild: entspannt je nach Zahl der Stufen (`RELAXED`), ganze Auslenkung = fester Weg
  (`TRAVEL`), Anteile der Stufen echt. `forces.ts` seit 3b-3: `SceneProp` `spring` (Zickzack `springPoints`, Name `springLabel` neben der
  Feder, `side`, `at`), Maßlinie und Feder mit einer Gruppe je Ende (`moveProp` Punkt 1 = `to`), `ForcePlay.load` (gleichmäßig, Pfeile wachsen
  mit, `loadValues`). `ForceFigure.tsx`: Feder als Linienzug (`data-prop="spring"`, `data-spring` = Name), Maßlinien unter 12 Bildpunkten
  unsichtbar, bei `load` Knopf „Last anhängen“, Regler „Last verschieben“, Anzeige $F$ und $x$ (`data-force`), Start im fertigen Bild
  (`data-state` done). `FunctionGraph` zeigt `axisNames` (`data-axis` x/y). Tests `phys/federn.test.ts` (Angaben aus Text, Tabelle bzw. Punkten
  des Diagramms, eigene Formeln für Lösung und jeden Fehlerwert, Bild: Ersatzfeder gleich weit, Maßlinien in Reihe im Verhältnis $1/D$, Kräfte
  im Verhältnis, Namen frei, in den Schritten nichts verraten), Browser-Test `e2e/physik-federn.spec.ts` (Federn-Selektor mit `*=`, weil
  Rückstriche im CSS-Selektor maskiert werden müssten).
- Baustein „Schiefe Ebene“ (3c-1, Id `ebene`, Fragen ab Nummer 1111 mit Hunderter = Stufe, Teil `EB` in `bank/kraefte.ts`) `generators/ebene.ts`,
  zwei Rechenarten, beide frei, je Stufe Gewicht 0,5. Zeichen aus `phys/slope.ts`: `FH_TEX` = Hangabtrieb (nicht die Haftreibung wie in
  `pulley.ts`), `FQ_TEX` $F_{\mathrm{G},\perp}$, `FRH_TEX`/`FRG_TEX`, `FS_TEX`, `FW_TEX` = waagerechte Kraft $F$. Situationen `SITS` (11: `mus` =
  Paare [Haften, Gleiten], `smooth` = Satz ohne Reibung mit `roll`, `ramps` mit `l` oder `b`, `percents`, `rope`, `push`, `tilts`, `shoves`/`v0s`;
  `Noun` mit `pron` und `pronAcc`). `setup` zieht Name, Masse (g/kg/t) und Winkel; `restOf` (ruht: glatt oder $\tan\alpha \le 0{,}85\,\mu_\mathrm{H}$),
  `pairFor` (rutscht: $\tan\alpha \ge 1{,}1\,\mu_\mathrm{H}$). Rechenart `hangabtrieb` (`HANG_VARIANTS`, `HANG_RULES`): 1 `zerlegenTask` (hang/normal),
  `haltenTask` (fest/hinauf/hinab, Zeichen $F$ bzw. $F_\mathrm{S}$); 2 `neigungTask` (laenge/grund/prozent × hang/normal, Winkel weitergerechnet),
  `steilsteTask`, `glattTask` (v/t); 3 `hinaufziehenTask` (a/vs), `waagerechtTask` (f/n), `hinaufrollenTask` (s/h). Rechenart `rutschen`
  (`REIB_VARIANTS`, `REIB_RULES`): 1 `grenzTask` (winkel/mu), `haftTask`; 2 `gleitenTask`, `loslassenTask` (los/haftet, Entscheidung mit zwei „Ja“
  und zwei „Nein“, gefragt neutral „die Reibungskraft“), `wegTask` (t/v); 3 `hinaufReibTask` (gleich/beschl), `bergaufTask` (Form …:zurueck/bleibt,
  `resultNote`), `messenTask` (ohne Regler). Form `se:<Stufe>:<Variante>[:…]` bzw. `se-r:…`, Stoff `<Situation>-<Name>`. Eigene `valueStep` mit Art
  `angle` (Grad, Toleranz 0,3 % oder 0,1°, `{}^\circ` ohne Einheitenknöpfe) und `mu` (ohne Einheit); der geübte Fehler wird zuerst behalten.
  Masse in g/t (`massSlip`) nicht in spätere Schritte weiterrechnen. Wo der allgemeine Fehlertext die Antwort nahelegt, eigene Rückfrage
  (`withAsked`, etwa „Normalkraft m g“ bei der Haftreibung); Fragen nennen „der Faden“ oder „das Seil“ wie die Situation (`ropeNoun`).
  Hinablassen am Seil: `SlopeSpec.down` (Pfeil v hinab). Fehler `phys-se-…` (16), dazu aus `rollen` haft-maximal, gleit-statt-haft,
  haft-gleit, haft-unbegrenzt, haft-gleich-last, reibung-vergessen, aus `zerlegen` bogenmass und ganze-kraft. Karten `phys-schiefe-ebene`,
  `phys-neigung`, `phys-ebene-reibung`, `phys-ebene-zusatzkraft`; Denkfehler `phys-mis-ebene-…` (16).
- Bild „Schiefe Ebene“ `phys/slope.ts`: `slopeForces(spec, α)` (Modi `SlopeMode` glatt/reibung/zug/waagerecht/hinauf in `forces.ts`, `SlopeSpec`
  mit `still`, `pullTex`, `kN`), `slopeFigure({ spec, alpha, stage, angleTex, dims })` (Keil 240 Bildpunkte, Körper bei 60 %, $F_\mathrm{G}$ 72
  Bildpunkte, Komponenten unter 10 Bildpunkten fallen weg, echte Kräfte mindestens `MIN_FORCE` = 16 lang, Namen der Maßlinien und des Winkels als feste Hindernisse für `placeLabels`), Regler
  `ForceFigure.tilt` (`ForceTilt`: spec, alpha, min, max, caption) über `tiltResult` (fester Ausschnitt `tiltView` über alle Winkel und das Ende
  des Rutschens), `tiltFigure(tilt, β)` (mit `play`, wenn er rutscht: Weg 0,28 · L hinab), `tiltReadout` (Zeilen, Zustand, Satz). `ForceArrow.component`
  = Komponente (dünn, gestrichelt). `ui/phys/ForceFigure.tsx`: `TiltingForceFigure` (`data-testid="force-tilt"` mit `data-state`
  glatt/haftet/rutscht/zug/waagerecht/hinauf, `data-angle`, `data-slid`; Regler `tilt-slider` „Neigung verändern“ ohne Raster, Anzeige
  `tilt-readout`, Knöpfe „Loslassen“ bzw. grau „Haftet“ und „Zurück auf …“; größer gezeichnet: `maxHeight` 340, `maxScale` 1,8). Tests
  `phys/ebene.test.ts` (Angaben aus dem Text, eigene Formeln für Lösung, Zwischenschritte und jeden Fehlerwert des letzten Schritts, Haften
  passend zu $\tan\alpha$, Formeln aller Formel- und Ansatzschritte mit `parseLatexEquation` an den wahren Werten ausgewertet (Ansätze als
  Formel an einer zweiten Stelle verschieden, falsche Formeln geben den Wert im nächsten Zahlenschritt), Richtung der Pfeile v und a, Bild: Komponenten ergeben $F_\mathrm{G}$, Längen im Verhältnis, Zustand am Grenzwinkel, fester Ausschnitt, Namen frei),
  Browser-Test `e2e/physik-ebene.spec.ts`.
