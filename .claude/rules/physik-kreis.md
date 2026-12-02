---
paths:
  - "src/engine/phys/**"
  - "src/engine/explain/physCards.ts"
  - "src/ui/phys/**"
  - "e2e/physik-kreis.spec.ts"
  - "docs/PLAN-M10.md"
  - "docs/PHYSIK.md"
---

# Notizen: Physik 1, Tätigkeit „Kräfte“, Baustein „Kreisbewegung“ (M10 Schritt 3d-2, Spur B)

Die anderen Bausteine der Kräfte in `physik-kraefte.md`, `physik-reibung.md`, `physik-aufzug.md`, das Fach und der freie Modus in `physik.md`.

- Baustein „Kreisbewegung“ (3d-2, Id `kreis`, Fragen ab Nummer 1141 mit Hunderter = Stufe in `bank/kreis.ts`, eingebunden in `KRAEFTE_BANK`)
  `generators/kreis.ts`, zwei Rechenarten, beide frei, je Stufe Gewicht 0,5. Ohne Winkelgeschwindigkeit $\omega$ (kommt mit Schritt 7): Umlaufzeit
  $T$ und Drehzahl $n$ über $v = \frac{2\pi\,r}{T} = 2\pi\,r\,n$. Zeichen: Zentripetalkraft `FZP_TEX` $F_\mathrm{zp}$, Zentrifugalkraft `FZ_TEX`
  $F_\mathrm{Z}$ (wie in der Vorlesung), Zentripetalbeschleunigung `AR_TEX` $a_r$ (wie `formulas.ts`), Reißkraft `FS_MAX_TEX` (alle in
  `phys/circular.ts`). Helfer wie in `aufzug.ts` (`valueStep` mit Arten N/kN/…/km/h/`U/min` (Drehzahl in SI als Umdrehungen je Sekunde, Knöpfe
  „eine Drehzahl“)/`factor` (Faktor und Reibungszahl, `factorTex`: ohne Nullen am Ende, unter 0,1 drei gültige Ziffern), `formulaStep`,
  `textStep`, `grenzStep`, `usable`, `attempt`, `levelRules`, `massSlip`, `rootMassSlip` für Massen unter einer Wurzel); `directionStep`
  (Richtung der Beschleunigung), `holderStep` („Welche Kraft hält … auf der Kreisbahn?“), `forceFormula` ($m\,\frac{v^2}{r}$ mit drei Fehlern).
- Situationen: `ORBITS` (10: Hammer am Draht, Kugel an der Schnur, Fesselflugmodell an der Leine, Stein in der Schleuder = Szene `seil` mit
  `cord`; Auto im Kreisverkehr, Radfahrerin, Zug im Gleisbogen = `kurve`; Kind im Karussell, Salatblatt in der Salatschleuder, Röhrchen in der
  Zentrifuge = `scheibe` mit `rotor` für die Drehzahl; alle mit senkrechter Achse (keine Wäschetrommel: dort läge die Gewichtskraft in der
  Kreisebene); `arc` = nur ein Bogen (Gleisbogen), ohne Umlaufzeit und ohne Faktorfrage `rT`; `diameter` = der Umlauf darf den Durchmesser nennen; `holder` = was zur Mitte zieht, Zeichen und
  Worte, immer weiblich „die Kraft …“/„die Haftreibung“), `RIDES` (Karussell, Rotor, Trainingszentrifuge für „mitbewegt“), `VEHICLES` (6 mit
  `roads` von griffig zu glatt, `kmh` und `ms`, `riders`), `DISKS` (4: Drehscheibe im Praktikum, Töpferscheibe, Kinderkarussell, Rundtisch; Drehzahl einstellbar, also „dreht sich immer
  schneller“ glaubhaft; `edge` = größter Abstand auf der Scheibe). Umlaufzeit und Drehzahl
  entstehen aus einer glaubhaften Geschwindigkeit, auf zwei gültige Ziffern gerundet; die Reißkraft liegt 20 bis 45 % über der Kraft bei einer
  glaubhaften Geschwindigkeit.
- Rechenart `zentripetal` (`ZP_VARIANTS`, `ZP_RULES`, `ZP_LEVEL_RULES`): 1 `beschleunigungTask` (Richtung, Formel, einsetzen), `kraftTask`
  (Kraft zur Mitte, Formel, einsetzen); 2 `umlaufTask` (Bahngeschwindigkeit, dann $a_r$ oder $F_\mathrm{zp}$ mit weitergerechneten Fehlern;
  Form `kr:2:umlauf:<T|n>:<a|f>[:d]`), `seilmaxTask`, `faktorTask` (`v`, `r` bei gleichem $v$, `rT` bei gleicher Umlaufzeit); 3 `reissenTask`
  (kürzeste Umlaufzeit: Ansatz, allgemein, Grenzfall, einsetzen), `mitbewegtTask` (Ansatz mitbewegt, $v$ aus der Drehzahl, Kraft). Rechenart
  `kurve` (`KV_…`): 1 `fahrgastTask` (Zentrifugalkraft auf einen Insassen, Stoff mit Masse), `haftkraftTask`; 2 `vmaxTask` (Ergebnis in km/h),
  `radiusTask`, `muTask`; 3 `scheibeTask` (`n` größte Drehzahl in U/min bzw. `r` größter Abstand), `nassTask` (dieselbe Kurve auf glatterer
  Fahrbahn, $v_2 = v_1\,\sqrt{\frac{\mu_2}{\mu_1}}$; der Radius des Bilds passt genau zur gerundeten $v_1$). Form `kr:<Stufe>:<Variante>[:…]`
  bzw. `kr-k:…`, dritter Teil = Untertyp der Lernkarten. Gezielt üben wählt Unterfälle nach dem Fehler (Durchmesser, `ask` beim Umlauf und
  auf der Scheibe, Fall der Faktorfrage).
- Fehler `phys-kr-…` (15) mit `course: KRAEFTE`, dazu masse-nicht-kg, grenzfall, nicht-umgerechnet, wurzel-vergessen, faktor-linear/-kehrwert/
  -quadrat, gleit-statt-haft, mu-vergessen. Eigene statt geliehener Texte, wo die geliehenen $F = m\,a$ nennen (`phys-kr-kehrwert`,
  `phys-kr-masse-nicht-gekuerzt`). Karten `phys-zentripetalkraft`, `phys-kreis-umlauf`, `phys-zentrifugalkraft`, `phys-kurvenfahrt`;
  Denkfehler `phys-mis-kreis-…` (13), dazu `phys-mis-bewegung-braucht-kraft` aus 3a-1. Jede falsche Antwort der Fragen hat einen Denkfehler. In Richtungs- und Ansatzschritten eigene Rückfragen
  (`TextWrong.why`, `WHY_…`), weil die allgemeinen Fehlertexte „zur Mitte“ bzw. „nach außen“ nennen.
- Bild „Kreisbewegung“ `phys/circular.ts` (Draufsicht, Mitte im Ursprung, Kreis `CIRCLE_R` = 78 Bildpunkte, Bewegung gegen den Uhrzeigersinn,
  Körper bei `theta` = 0 rechts): Typen `CircleScene`, `CircleSpec` (m, r, `forceTex`/`forceWords`, `muH`/`muG` oder `Fmax`, `cord`, `kN`,
  `body`) und `ForceCircle` (v, max, caption, `kmh`, `rpm`) in `forces.ts`, `ForceFigure.circle`; neues `SceneProp` `disk` (Drehscheibe bzw. mit
  `inner` Ring als Fahrbahn). `circleForces` (nötige Kraft $m\,\frac{v^2}{r}$, Grenze `limitOf`, Zustand ruht/kreist/rutscht/reisst),
  `vLimitOf`, `circleRef` (Bezugskraft fest je Bild: größere aus Kraft der Aufgabe und Grenze, Länge 40), `circleMax` (Regler bis 1,3-mal
  über die Grenze bzw. 1,4-mal die Aufgabe, auf Hundertstel aufgerundet: Playwright und der Regler nehmen keine 15 Nachkommastellen),
  `circleFigure({ spec, v, stage, frame, ref, pos })` (in den Schritten nur Bahn, Radius, Körper, Pfeil $v$; beim Ergebnis von außen die Kraft
  zur Mitte und $a_r$, mitbewegt dazu $F_\mathrm{Z}$ gestrichelt und kein $v$; über der Grenze zeigt die Kurve $F_\mathrm{RH,max}$ zu kurz, die
  Schnur fehlt), `circleAt`, `circleView` (fester Ausschnitt über Geschwindigkeiten, beide Sichten, acht Lagen rundherum und das Verlassen),
  `circleResult`, `spinState` (ein Umlauf in `SPIN_MS`; reicht die Kraft nicht, sofort `LEAVE` Bildpunkte in `LEAVE_MS`: gerissene Schnur geradeaus längs der
  Tangente, Rutschen auf einem Bogen `bend` = Radius im Verhältnis $m\,\frac{v^2}{r}$ zu $\mu_\mathrm{G}\,m\,g$, der den Kreis von innen berührt;
  `leaveBend`), `bodyAt`, `headingAt` (Richtung der Bewegung, auch für Auto und Pfeil $v$),
  `circleReadout` (Zeilen $v$, $T$ bzw. $n$, $a_r$, $F_\mathrm{zp}$, Grenze, mitbewegt $F_\mathrm{Z}$; Satz für Vorlesehilfen, auch sichtbar unter
  dem Regler). `ui/phys/ForceFigure.tsx`: `CirclingForceFigure` (`data-testid="force-circle"`, `data-state`, `data-frame`, `data-speed`,
  `data-spinning` none/kreist/weg, `data-left`; Knöpfe „Von außen“/„Mitbewegt“ mit `aria-pressed`, Anzeige `circle-readout`, Satz
  `circle-words`, Regler `circle-slider` „Geschwindigkeit verändern“, „Abspielen“ (stellt auf „Von außen“), „Zurück auf $v = …$“).
- Tests `phys/kreis.test.ts` (Angaben aus dem Text, Faktor aus den Worten, eigene Formeln für Lösung, Zwischenschritte und jeden Fehlerwert des
  letzten Schritts; Bild: in den Schritten keine Kräfte, Kraft zur Mitte bei der Aufgabe genau an der Grenze, mitbewegt Summe $0$, Längen mit
  $v^2$, Zustand genau an der Grenze, Abspielen beginnt tangential und bleibt außerhalb des Kreises, fester Ausschnitt, Namen frei), Browser-Test `e2e/physik-kreis.spec.ts`.
