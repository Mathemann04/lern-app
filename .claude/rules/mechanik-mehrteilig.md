---
paths:
  - "src/engine/mech/gelenkTasks*"
  - "src/engine/mech/freeBodyParts.ts"
  - "src/engine/mech/free.ts"
---

# Notizen: Mehrteilig mit Gelenk (M11, Spur C)

Baustein der Tätigkeit „Lagerkräfte“ (Schritt 3b, Stufe 4 mit Zahlen; Stufe 5 mit Buchstaben folgt in 3c); allgemeine Notizen zur
Mechanik in `.claude/rules/mechanik.md`, Plan docs/PLAN-M11.md, Entscheidungen vom 02.12.2026 in docs/ENTSCHEIDUNGEN.md.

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
