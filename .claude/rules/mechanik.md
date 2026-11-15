---
paths:
  - "src/engine/mech/**"
  - "src/engine/explain/mechCards.ts"
  - "src/ui/draw/StaticsFigure.tsx"
  - "e2e/mechanik.spec.ts"
---

# Notizen: Technische Mechanik 1 (M11, Spur C)

Plan: docs/PLAN-M11.md, feste Schreibweisen und Wünsche des Nutzers: docs/MECHANIK.md. Fach `mechanik` („Technische
Mechanik 1“, `activities: true`, „Demnächst“ aus `soon`) in `ui/catalog.ts`; Tätigkeiten mit Vorsilbe `tm-`, Bausteine nur
aus Kleinbuchstaben (sonst liest `parseTaskNumber` die Nummer nicht), Fehler mit Vorsilbe `tm-`.

- Schreibweise (MECHANIK.md): $x$ nach rechts, $y$ nach oben, gegen den Uhrzeigersinn positiv; Moment **um** einen Punkt
  $M^{(A)}$, Einspannmoment **im** Lager $M_A$; Lagerkräfte $F_{Ax}$, $F_{Ay}$, Loslager $F_B$; Unbekannte in positiver
  Achsrichtung angenommen, ein negatives Ergebnis bleibt mit Vorzeichen stehen. Längen in m, Kräfte in kN, Zahlen mit
  Dezimalkomma (`numTex`: endliche Dezimalbrüche mit `{,}`, sonst `\tfrac`), Einheiten `\mathrm{kN}`, `\mathrm{kN{\cdot}m}`.
- `mech/model.ts`: waagrechter Balken (`Beam`: Länge, Lager `festlos` oder `einspannung` mit freiem Ende, Lasten `force`
  mit Komponenten und wahlweise Steigungsdreieck `slope` (h, v, Betrag), `moment`, `line` als Rechteck oder Dreieck `rise`
  bzw. `fall`), alles exakt mit `rational.ts`. `lineResultant` (Fläche, Schwerpunkt ein Drittel vom hohen Ende),
  `momentAbout`, `solve` (Momente um das Festlager bzw. die Einspannung, dann Kräfte), `unknownNames`.
- `mech/figure.ts`: Bild als reine Daten (`StaticsFigure`: Balken, Lager, Lasten, Punkte, Maßkette `dims`; mit
  `reactions` das Freikörperbild ohne Lager, nur mit den Namen der Lagerkräfte, die Werte stehen im Ergebnis darüber).
  `ui/draw/StaticsFigure.tsx` zeichnet es (SVG 340 × 178, Namen als KaTeX darüber mit Lichthof in der Grundfarbe;
  Festlager direkt auf der Schraffur, Loslager mit Strich und Spalt, Einspannung als Wand; Kraft nach oben beginnt am
  Balken; Streckenlast heller und dünner als Einzelkräfte; Lagerkräfte blau `--vec-a`, Name der waagrechten unter ihrem
  Pfeil, Punktnamen dann auf der anderen Seite). **Last- und Lagerkraft-Formen als Funktionen aufrufen**, nicht als
  Bauteile: sonst sind die Beschriftungen noch nicht gesammelt, wenn sie gezeichnet werden (Fehler vom 15.11.2026).
- `mech/lagerTasks.ts`: Tätigkeit `tm-lager` „Lagerkräfte“ (Schritt 1a), Bausteine `einzelkraft`, `einzelmoment`,
  `streckenlast`, `einspannung` (Codes 45 bis 48, Gruppen `tm-lasten` und `tm-lager` in `tasks/blocks.ts`). Erst die Form
  (Zufall `geo`: Länge, Lager, Kragarm, Lage, Art und Richtung der Lasten, in Stufe 1 die gesuchte Größe), dann die
  Beträge (Zufall `mag`, je Form bis zu 40 Versuche, bis alles aufgeht: Stufe 1 Vielfache von 1/2, sonst von 1/4, höchstens
  40); so sind alle Formen gleich oft dran. Stufe 1 fragt nach $F_B$, nach $F_{Ay}$ (Momente um das Loslager) oder nach
  $M_A$; Stufe 2 alle Lagerkräfte mit Schätzen vorweg, Stufe 3 dazu „Gleichung wählen“ und Probe, ab Stufe 2 manchmal
  weitere Bausteine (`lagerTaskBlocks`). Schritte: `schaetzen` (`GuidedStep.estimate`, alle Antworten zählen, Vergleich am
  Schluss), `ersatz`, `welche`, `momente` (Gleichung als Liste von Gliedern `Term`, falsche aus typischen Fehlern mit
  `sources`), `wert`, `fy`, `fx` (nur mit waagrechter Last), `probe` (ausgerechnet, die Engine prüft, dass sie aufgeht).
  Kräfte nicht auf Lagern und nicht am Einzelmoment; die Stelle am Ende einer schrägen Kraft bleibt frei (Namen im Bild).
  Form `tm-lager|Stufe|Bausteine|Länge|Lager|Lasten` ohne Beträge.
- `mech/errorRules.ts`: 21 Fehler `tm-…` mit Katalogbeispiel und Text (Katalog in docs/PLAN-M11.md, „Typische Fehler“),
  `errorCatalog.ts` unter `tm-lager`; Lernkarten `explain/mechCards.ts` (Ordner `mechanik`, Beispiele
  `{ mech: { block, level, seed } }`, in `CardBody.tsx` mit Bild und Rechenweg). Texte mit LaTeX immer als `T\`…\``
  (`String.raw`), sonst wird `\cos` zu „cos“ (oxlint meldet `no-useless-escape`).
- `mech/mechEngine.ts`: Anschluss an `ui/courseEngines.ts` (`exampleFigure` statt `exampleLatex`: Beispielbild auf der
  Seite der Tätigkeit), `nextLagerSeed` zieht, bis alle Bausteine der Aufgabe angekreuzt sind. Freier Modus ab Schritt 1b.
- Lernbildschirm: `task.statics` unter der Aufgabe, `task.resultStatics` beim Ergebnis (Name „Freikörperbild mit den
  Lagerkräften“), Schätzungen mit `data-testid="estimate-feedback"` und `estimate-result`.
- Tests: `mech/lagerTasks.test.ts` (Gleichgewicht mit Kommazahlen um vier Punkte, Streckenlast numerisch integriert,
  Gleichungen und Werte der Antworten nachgerechnet, falsche nie gleich, Schritte je Stufe, jeder Fehler kommt vor und
  steht auf einer Karte, Bilder, Ziehen, Abwechslung je Stufe und Baustein), Browser-Test `e2e/mechanik.spec.ts`.
