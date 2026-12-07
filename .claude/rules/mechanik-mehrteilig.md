---
paths:
  - "src/engine/mech/gelenkTasks*"
  - "src/engine/mech/gelenkLetters*"
  - "src/engine/mech/leiterLetters*"
  - "src/engine/mech/dreiLetters*"
  - "src/engine/mech/freeBodyParts.ts"
  - "src/engine/mech/free.ts"
---

# Notizen: Mehrteilig mit Gelenk (M11, Spur C)

Baustein der Tätigkeit „Lagerkräfte“ (Schritt 3b, Stufe 4 mit Zahlen; Schritt 3c-1, Stufe 5 mit Buchstaben; Schritt 3c-2a,
Stehleiter, und 3c-2b, drei Teile, unten); allgemeine Notizen zur Mechanik in `.claude/rules/mechanik.md`, Plan docs/PLAN-M11.md,
Entscheidungen vom 02.12., 04.12., 05.12. und 07.12.2026 in docs/ENTSCHEIDUNGEN.md.

- `mech/gelenkTasks.ts`, Baustein `mehrteilig` (`MEHRTEILIG_BLOCK`, Code 66, Gruppe `tm-tragwerk`, nur in `LAGER_PLAYABLE_COMBOS[4]`,
  immer allein: `isMehrteiligRef` geht in `buildMechTask` nach der Bestimmtheit vor, `mechTaskBlocks` = [`mehrteilig`], `blocksAt(4)`;
  frei über `prepareLagerFree` mit `answers`). Gestalten aus `freeBodyParts.ts` (exportiert: `geoDrei`, `geoHaengt`, `geoEinspannung`,
  `geoRahmen`, `geoBogen`, `geoMast`, `placeLoad`, `mirror`; dazu `onLedge` = Rahmen mit Festlager auf einem Absatz), Lasten neu mit
  Beträgen (`withMagnitude`: Kräfte 2 bis 12, Momente 2 bis 8, $q_0$ 1 bis 4, Dreieckslast nur 1,5 m mit 2 oder 4), Namen und Prüfung
  über `partsSceneOf` (`PartsScene`). Form `tm-lager|4|mehrteilig|Gestalt|Maße|gespiegelt|Lasten` ohne Beträge.
- Rechnung: `modelOf` (`GelenkModel`: Lager mit ihren `Unknown` aus `unknownsOf`, Gelenkkräfte `gx`/`gy` als Festlager-Kräfte in $G$,
  genaue Werte `exact` aus `solveParts`, dort positiv am linken Teil, hier am Teil `scene.positive`). Körper `Body` = `ganz` oder Teil;
  `unknownsAt` (Gelenkkräfte nur an Teilen, am anderen mit `s = −1`), `openIn` (offene Unbekannte einer Gleichung `EqSpec`: Momente um
  einen Punkt oder Summe in x/y). `plan` sucht die Reihenfolge (`Stage`: `one`, `two` = Gleichungssystem, `gelenk`).
- Gleichungen mit den Gliedern aus `frameTasks.ts` (exportiert: `Term`, `termTex`, `eqTex`, `unknownTerms`, `loadTerms`,
  `wrongEquations`, `valueStep`, `lineStep`, `options`, `roundedAnswer`, Karten): `momentEq` setzt bekannte Größen als Lasten mit
  ihrem gerundeten Wert ein (`knownLoad`), so liefern `wrongEquations` (über `ctxOf`, ein Tragwerk nur mit den Lasten dieser
  Gleichung) und `valueStep` falsche Gleichungen und Werte wie in Stufe 4. `Wrong.terms` trägt die falsche Gleichung als Glieder (für
  falsche Lösungen des Gleichungssystems, `solveTwo`). Kräftesummen eigen (`SumEq`, `sumWrongs`: Last oder bekannte Lagerkraft
  vergessen, nicht zerlegt, Winkelfunktionen vertauscht, Vorzeichen, Lagerkraft senkrecht).
- Schritte: `abzaehlen`, `teile` (`partsStep` des Freischneidens, Titel „Im Gelenk trennen“), `ersatz`, `start` (bzw. Paar beim
  System), `momente-n`/`wert-n`, `fy`, `fx` (fehlt, wenn waagrecht nichts wirkt: Zeile unter „Bisher“), `gelenk` (am Teil, an dem die
  Gelenkkräfte gegengleich wirken, mit `{-}F_{Gx}`), `probe` (am Teil, an dem noch keine Momentengleichung gerechnet ist, um eines seiner Lager, möglichst mit Hebelarm für beide
  Gelenkkräfte; am Ganzen folgte jede weitere Gleichung aus den drei schon benutzten). Gezeigte Werte mit `round2` (Hälfte vom Null weg,
  ohne das Rauschen der Kommazahlen: 2,665 → 2,67; `roundTo` gäbe 2,66). Ein
  Minus am Zeilenanfang nach „links:“ steht als `{-}` (`lead`), sonst setzt KaTeX es mit Abstand.
- Frei: alle sechs Größen in der Reihenfolge der Rechnung, Folgefehler `MechFollow` `sum` (in `free.ts`: Wert + Summe der Steigungen
  mal Abweichung der eingetippten Quellen, nur wenn alle Quellen eingetragen und eine falsch ist). Die Quellen (`deps` an `MomentEq`
  und `SumEq`) sind alle bekannten Größen mit Hebelarm bzw. Anteil, auch die mit dem Wert null, die in der Gleichung nicht dastehen. Bei den Gelenkkräften steht
  `tm-frei-gleich` zuerst (gleicher Wert wie das Vorzeichen einer bekannten Kraft: der erste Fehler gewinnt).
- Fehler: `tm-gelenk-am-ganzen`, `tm-gelenk-fremde-last`, `tm-gelenk-system` (Karte `tm-mehrteilig`), dazu `MEHRTEILIG_CUT_RULES`
  (`tm-frei-gleich`, `tm-frei-gelenk-moment`, `tm-frei-ein-teil`) im Katalog `tm-lager` (`errorCatalog.ts`).
- Verworfen: Werte über 60 oder unter 0,3 (null nur bei waagrechten Kräften, wenn waagrecht nichts wirkt), Seil unter 0,5 kN, schräge
  Lagerkraft mit Wirkungslinie genau durch ein anderes Lager oder $G$, Schritte mit weniger als drei Antworten.
- Tests `mech/gelenkTasks.test.ts`: Gleichgewicht je Teil mit eigener Rechnung (Streckenlast numerisch), gezeigte Werte gegen die
  genauen mit Rundungsfortpflanzung, Gleichungen zurückgelesen (mit `{-}`), Wahl der Gleichungen gegen eine eigene Zählung der
  Unbekannten, System, Probe, frei mit Folgefehler und typischen Fehlern, Bilder, Katalog, Karten, Ziehen, Abwechslung. Browser-Tests
  in `e2e/mechanik.spec.ts` („Mehrteilig mit Gelenk“).
- Stufe 5 mit Buchstaben (Schritt 3c-1): `mech/gelenkLetters.ts`, `buildGelenkLetterTask` (in `buildMechTask` bei Stufe 5,
  `blocksAt(5)` und `LAGER_PLAYABLE_COMBOS[5]` mit `mehrteilig`). Eigene Gestalten im Raster (`Geo`, `PLANS` wie 3b, Längen ganze
  Vielfache von $a$, Lager `farSupport`: Loslager auch schräg, Pendelstütze, Seil mit Steigungsdreieck 3 : 4), Lasten `placeOne`
  (F-Vielfache, $q_0$, $M_0$, schräge Kraft mit Steigungsdreieck) und `placeSpan` (Streckenlast über dem Gelenk, `LLoad.span`: je Teil
  ein Stück). `numericScene` übersetzt in eine `PartsScene` ($F = q_0 = M_0 = 1$, $a = 1$) für Bestimmtheit, `plan`, Abzählen, Bild der
  getrennten Teile und erste Gleichung aus `gelenkTasks.ts`; `solveLetters` löst genau (`gaussPoly`, 6 × 6, rechts Terme), der Abgleich
  mit `solveParts` muss stimmen. Gleichungen mit den Gliedern aus `letterTasks.ts` (`LTerm`, `termTex`, `wrongEquations`,
  `valueStep`). **Bekannte Größen beim Namen:** `knownLoad` setzt sie als Last mit `known: true` ein, `termTex` schreibt dann `label`
  statt des Terms (`LTerm.name`), gerechnet wird mit `mag`; der Schritt `wert-n` sagt „Setze $F_{Ay} = …$ ein.“ (`knownText`), die
  Frage der Momentengleichung „… kennst du schon, es bleibt beim Namen stehen“ (`knownNames`). Kräftesummen (`sumEqL`) zeigen bekannte
  Größen mit ihrem Term. Null darf eine Kraft nur sein, wenn sie die einzige waagrechte am Ganzen oder an einem Teil ist und dort keine
  Last waagrecht wirkt (`alone` in `attempt`), sonst nur Namen auf `x}` ohne jede waagrechte Last. Pendelstütze und Seil dürfen keinen
  Stab kreuzen (geprüft ab 0,3 Rasterschritten vom Lagerpunkt). Schritt `ersatz` bei Streckenlast über dem Gelenk `spanStep`
  (Fehler `tm-frei-strecke-gelenk` = `MEHRTEILIG5_CUT_RULES`, auch im Katalog `tm-lager`). Frei über `letterFree.ts` (Folgefehler
  `follow` mit `pow`: Hochzahl der Länge, z. B. $M_A$ aus $F$ mal $a$). Form
  `tm-lager|5|mehrteilig|Gestalt|Maße|gespiegelt|Lager|Lasten`. Tests `mech/gelenkLetters.test.ts` (Gleichgewicht je Teil um mehrere
  Punkte mit eigener Rechnung, Gleichungen mit `parseLatex` zurückgelesen, bekannte Namen mit ihren Werten, Probe, Streckenlast über dem
  Gelenk, frei mit Folgefehlern und typischen Fehlern, Bilder, Abwechslung), Browser-Tests „Mehrteilig mit Gelenk Stufe 5“.
- Stehleiter mit Seil (Schritt 3c-2a): `mech/leiterLetters.ts`, `isLeiterRef` (Stufe 5, Baustein `mehrteilig`, eigener Zufall
  `tm-lager5-leiter:<Nummer>` mit `LEITER_SHARE` 0,25) und `buildLeiterLetterTask`; `mechEngine.ts` verzweigt in `buildMehrteilig5`
  (geführt und `prepareLagerFree`). Gestalt `makeLadder` (`SIZES`, Gelenk `G` bei $(g, h)$, Seil waagrecht in Höhe `r`, Lasten an
  ganzen $x$, mindestens $a$ vom Seil), dazu dieselbe Leiter mit Zahlen als `PairGeo` für `nameLeiter`/`pairSceneOf` aus
  `freeBodyPair.ts` (Füße als glatte Berührung `kontakt`, Bilder `wholeStep`, `partStep`, `pairSceneFigure`, `pairSeparatedFigure`).
  Unbekannte: `sups` ($F_A$, $F_B$ längs nach oben), Seil `ropeUnknowns` (`LModel.inner`: $S$ an jedem Schenkel zum anderen hin; in
  `unknownsAtL` nur am Teil), Gelenkkräfte; `solveLadder` löst 5 von 6 Gleichungen mit `gaussPoly` und prüft die sechste (ΣF_x am
  Ganzen), Abgleich mit `solvePair` (Zahlen) muss stimmen. Schritte aus `gelenkLetters.ts` (dafür exportiert: `momentSteps`,
  `sumEqL`, `sumStep`, `hingeStep`, `probeStep`, `unknownsAtL` u. a.), eigener `startStep`; Wörter über `LADDER_WORDS`/`ladderStep`
  (Schenkel statt Teil, Leiter statt Tragwerk, Seil wie Gelenk innen; ein Test verbietet „Teil“ und „Tragwerk“). Form
  `tm-lager|5|mehrteilig|leiter|w…g…h…r…|Lasten`. Fehler zusätzlich `LEITER5_CUT_RULES` im Katalog `tm-lager`, Karte `tm-stehleiter`
  mit Beispiel `mehrteilig.5-18`. Tests `mech/leiterLetters.test.ts` (Gleichgewicht aus der Szene mit Zahlen an mehreren Punkten,
  Gleichungen mit `parseLatex` zurückgelesen, Texte, frei, Bild, Katalog, Anteil, Abwechslung), Browser-Tests „Stehleiter“ in
  `e2e/mechanik.spec.ts`. `gelenkLetters.test.ts` nimmt nur Nummern ohne Stehleiter.
- Seit 3c-2a setzt `placeOne` schräge Einzelkräfte (`Fs`, zweimal in der Liste der Arten) auf jeden waagrechten Stab ab 2
  Rasterschritten (Abstand 2 zu anderen Lasten, 1,5 zu einer Streckenlast auf demselben Stab, zu Lagern und Gelenk 1 wie alle Lasten;
  vorher überall 2, dann kamen sie fast nie vor). Umgekehrt halten spätere Lasten 2 von einer schrägen Kraft Abstand, Streckenlasten
  auf demselben Stab 1,5 (`Placing.slanted`); liefe eine zweite schräge Kraft auf den Anfang der ersten zu (`tails`, Abstand unter
  1,5), zeigt sie andersherum. Test: mehr als 10 % der Aufgaben mit zwei Teilen.
- Drei Teile mit schrägem Loslager (Schritt 3c-2b): `mech/dreiLetters.ts`, `isDreiRef` (Stufe 5, Baustein `mehrteilig`, keine
  Stehleiter, eigener Zufall `tm-lager5-drei:<Nummer>` mit `DREI_SHARE` 0,3) und `buildDreiLetterTask`; `mechEngine.ts` verzweigt in
  `buildMehrteilig5` (erst Stehleiter, dann drei Teile, sonst zwei). Gestalt `Geo3`: Kette Teil 0 – 1 – 2 von links, der eingehängte
  Teil `hung` (0 oder 2) hängt im Gelenk `H` am mittleren Teil 1 und liegt nur auf dem schrägen Loslager (`slopedEnd`); `G` verbindet
  den mittleren mit dem anderen äußeren Teil (`outerOf`). Gestalten `geoGerber` (fl, e, f), `geoMast`, `geoRahmen` (auch `absatz`),
  gebaut mit dem eingehängten Teil rechts und dann zur Hälfte gespiegelt (`mirrorGeo`); Lager A bis D von links (`named`). Lasten mit
  `placeOne` aus `gelenkLetters.ts` (`PlaceGeo` mit beiden Gelenken), mindestens eine am eingehängten Teil und eine am Rest. Form
  `tm-lager|5|mehrteilig|dreiteilig|…` (bei zwei Teilen gibt es die Gestalt `drei`).
- Rechnung: `solveDrei` (9 × 9 mit `gaussPoly`; $H$ positiv am mittleren Teil, $G$ am Teil `positiveG`), Gegenproben mit dem Rest aus
  Stufe 4 (`partsSceneOf` mit den Kräften aus $H$ als Lasten, `modelOf`) und mit `solveChain` über die `ThreeScene` (dort heißen die
  Gelenke der Reihe nach G und H: Namen über `hingeNames` umsetzen). Zwei Modelle mit Buchstaben: `lm2` (Rest und eingehängter Teil,
  Gelenk H; `hingeName` liest den Namen aus `lm.gx.support.name`) und `lm1` (zwei Teile mit G, Kräfte aus H als `inner` am mittleren
  Teil, eingehängter Teil nur am Ganzen). Schritte: `abzaehlen` (eigen), `teil` (`partStep` aus `freeBodyThree.ts` mit `from`),
  `ersatz`, `start` (eigen, Fehler `tm-gelenk-am-ganzen` mit eigenem Text), `momentSteps`, `gelenk-h` (`hingeStep` an `lm2`), `weiter`
  (erster Schritt aus `plan`, Hinweis auf die bekannten Kräfte), `runStages` an `lm1` (dafür aus `attempt` herausgelöst: `Run`,
  `newRun`, `answerIn`, `noteIn`), `probe`. `relabel` schreibt die Wörter um (`middleRules`, `KNOWN_H_RULES`: im zweiten Abschnitt „Kräfte in $G$“, am mittleren Teil dazu die bekannten aus $H$; `H_EXAMPLE`). Verworfen
  zusätzlich: Hebelarm der Kraft im schrägen Loslager um $H$ unter $a$. Tests `mech/dreiLetters.test.ts` (Gleichgewicht je Teil aus
  der Lagertabelle, Gleichungen mit `parseLatex`, Texte je Abschnitt, eigene Zählung der Unbekannten bei `start` und `weiter`, frei, Bilder, Karten, Anteil, Abwechslung), Browser-Tests
  „drei Teile“ in `e2e/mechanik.spec.ts`; `gelenkLetters.test.ts` nimmt nur Nummern mit zwei Teilen.
