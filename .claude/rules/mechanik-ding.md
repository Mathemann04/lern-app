---
paths:
  - "src/engine/mech/thing*"
  - "src/ui/draw/ThingFigure.tsx"
  - "src/ui/draw/PickPalette.tsx"
---

# Notizen: Vom echten Ding zum Modell (M11, Spur C)

Teil der Tätigkeit „Freischneiden“; allgemeine Notizen zur Mechanik in `.claude/rules/mechanik.md`, Plan docs/PLAN-M11.md
(Schritte 2d-1 bis 2d-3).

- Vom echten Ding zum Modell (Schritt 2d-1): `mech/thingTasks.ts`, Baustein `modell` (Code 64, Gruppe `tm-ding`, Stufen 1 bis 3,
  immer allein; `isModellRef` geht in `buildFrei` vor; frei seit Schritt 2d-2b, unten). Je Ding (`BUILDERS`, `THINGS_AT`, Stufe 1
  `SPOTS1`) ein `Raw`: Teile, Stellen `Spot` (Lager, Worte `real`, `why`, `wrongs` mit Fehler), Lasten `TLoad` (`elsewhere` immer mit
  anderer Wirkungslinie, `label` im Bild, `code`), Bildteile `ThingItem` (`thingFigure.ts`, Koordinaten des Modells), Text `say`;
  `mirrorRaw`, Namen nach x. Schritte `lagerwahl` (Ausschnitte `detailFigure(j, [], true)`) und `detailStep`, bzw. `modell` (Bilder
  `large`, `modelKey`: Loslager und glatte Berührung gleich) und `wholeStep`. `FreiScene.noun` (`derN`, `denN`, `vomN`, `zumN`, `amN`,
  `desN`) beugt den Namen des Teils. `StaticsFigure` hat dazu `ThingFigure` (`ui/draw/ThingFigure.tsx`: `data-testid="statics"` mit
  `data-thing`, Ringe `data-spot`, `data-item`; Bolzen, Rollen, Scharniere in festen Bildpunkten). Festlager an einer Wand: `Joint.wall`
  → `PlanarSupport.toward`; Loslager an einer Wand ohne Winkel. Elf Fehler `tm-frei-modell-…` (`MODELL_RULES`, in älteren Tests
  ausgenommen), Karte `tm-modell`. Tests `mech/thingTasks.test.ts` (Gleichgewicht mit Cramer, Bild gegen Modell, nie gleichwertig).
- Stufen 4 und 5 (Schritt 2d-2a): `mech/thingParts.ts`, `buildPartsThingTask` (in `buildFrei` für `modell` ab Stufe 4; `modell` allein in
  `FREI_PLAYABLE_COMBOS[4]` und `[5]`). Dinge `PARTS_THINGS_AT`: Stufe 4 `gelenkbruecke`, `klappbruecke`, `halle`, `dach` (`kind: 'parts'`,
  Modell über `partsSceneOf` aus `freeBodyParts.ts`), Stufe 5 `stehleiter`, `rohre` (`kind: 'pair'`, Gestalt aus `geoLeiter` bzw.
  `geoWalzen(rng, { low: 'wand', high: 'wand' })`, Szene über `pairSceneOf` aus `freeBodyPair.ts`). Je Ding ein `RawM`: Teile `segs`/`discs`,
  Stellen `MSpot` mit Teil (Verwechslung `MWrong`, mit `also` mehrere Stellen zugleich, etwa beide Füße der Stehleiter), Verbindungen
  `MLink` (`PairLink` mit ganzem Satz `text`), Lasten mit Teil, `connWrongs` (`starr`: Gelenk als feste Ecke, `ohne-seil`), `swap` (beim
  Spiegeln tauschen die Teile, Teil 0 bleibt links; Rohre: Teil 0 bleibt das untere), `to` für die Frage („zu den Rohren“). Texte nie mit
  links/rechts (Spiegeln). `rollersPush` (Rollen tragen nur, mit `solveParts`). Schritte: `modelStep` (Modelle `MVariant` mit Lagern, Verbindungen,
  `rigid`, Lasten; Bild aus der Szene mit anderen Lagern/Lasten/Verbindungen, `rigid`: ohne Ring, mit Punktname; `first` = Verbindungsfehler,
  sonst Lager), dann Stufe 4 `wholeStep` und `partsStep` aus `freeBodyParts.ts`, Stufe 5 `wholeStep` und `partStep` (0 und 1) aus
  `freeBodyPair.ts` (dafür exportiert). Ergebnis `partsFigure`/`pairSeparatedFigure` mit „Lager lösen“. Bild: Ringe an Lagern und Verbindungen
  (Seil: beide Enden), neue Bildteile `pipe`, `wind`. Fehler `MODELL_PARTS_RULES` (`tm-frei-modell-starr`,
  `-verbindung`, in älteren Tests ausgenommen), Karte `tm-modell-teile`. Tests `mech/thingParts.test.ts`: eigenes Gleichgewicht aller Teile
  (Lagertabelle, Gelenk gegengleich, Seil zieht, Berührung drückt, Gauß mit Rang), gleichwertig nur bei gleicher Zahl freier Gleichungen
  (beweglich ist falsch) und gleichen Lagerkräften; Bild gegen Modell, Abwechslung.
- Frei (Schritt 2d-2b): `mech/thingFree.ts`, `prepareThingFree` (Stufen 1 bis 3) und `preparePartsThingFree` (4 und 5) in `prepareFreiFree`.
  Erst `FreeTask.picks` (allgemein: `PickGroup` je Stelle, `PickOption` mit `icon`, `PickChoice` Gruppe → Kachel, `checkPicks`), dann
  `arrows` am richtigen Modell (`prepareArrowTask` mit `ArrowSource` = Nummer und Szene, `prepareArrowPartsTask` mit `PartsSource` und
  `partsResultText`/`pairResultText`). Kacheln `SUPPORT_PICKS` (fest, los, glatt, einspannung, seil, pendel) je Stelle, `LINK_PICKS` (gelenk,
  starr, seil, beruehrung) je Verbindung (Id `G`, `C-D`); Stufe 1 nur `asked`. Richtig `acceptedPicks` (los und glatt gleich, glatt am Loslager nur mit `losPushes`: Modell mit drückender Berührung dort gültig), Fehler
  `supportRule` (erst `wrongs` der Stelle mit gleicher Kachel, dann mit gleicher Zahl von Kräften, dann Tabelle) bzw. `linkRule`; neuer Fehler
  `tm-frei-modell-einwertig` (`MODELL_FREE_RULES`, in älteren Tests ausgenommen, Karte `tm-modell`). Lösungsweg Stufen 1 bis 3: `steps[0]`, dann
  je Anschluss; 4 und 5 die geführten Schritte. Oberfläche `ui/draw/PickPalette.tsx` (Kacheln `role="radio"`, `data-pick-group`, `data-pick`,
  `data-marked`, Überschriften `pick-section`, Bilder `data-icon`), `FreeTaskScreen.tsx`: `picking`, Kasten „Modell richtig.“ mit „Weiter: Pfeile
  setzen“, danach „Dein Modell: …“ über den Pfeilen. Tests `mech/thingFree.test.ts` (Signatur je Kachel unabhängig, Fehler passt zur Verwechslung,
  Urteile, Pfeile am Modell, Beugung), Browser-Tests in `e2e/mechanik.spec.ts`.
