# Lernaufgaben Konstruktion 1 für M15 (Stand 09.12.2026)

> **Hinweis zur Veröffentlichung (17.12.2026):** Diese Notiz entstand im claude.ai-Projekt des Nutzers und ist für das öffentliche Repo umgebaut: ohne Namen, ohne Dateinamen der Unterlagen und ohne Zahlen aus Übungen, Skriptbeispielen oder Aufgabenzeichnungen. An deren Stelle stehen eigene Beispiele, neu gerechnet. Fundstellen (Skript und Folie) bleiben, damit man die Stelle in den eigenen Unterlagen findet. Verweise auf `claude/…` meinen Dokumente im claude.ai-Projekt, die nicht im Repo liegen; die Konstruktion-Notizen selbst liegen im Repo unter `docs/konstruktion/`. Meilenstein-Nummern sind die des claude.ai-Projekts; im Repo ist Konstruktion 1 der Meilenstein M15 ([PLAN-M15.md](../PLAN-M15.md)).

Geschrieben im Projekt-Chat zu Konstruktion 1. Grundlage ist [konstruktion-unterlagen.md](konstruktion-unterlagen.md) (Fundstellen wie dort: GL, UF, FGK, GV, EN, HE; Abschnitt 8 dort = Typische Fehler). Schwester-Notizen: [simulator-bauauftraege-konstruktion.md](simulator-bauauftraege-konstruktion.md) (K1 bis K6) und [werkzeuge-konstruktion.md](werkzeuge-konstruktion.md) (W1 bis W8).

So wird die Notiz benutzt: Die PC-Sitzung, die M15 baut, liest diese Notiz zusammen mit `docs/VISION.md` der App. Sie baut die Themen einzeln, je Thema erst Plan, dann das OK des Nutzers. Alle Lösungen rechnet die Engine selbst; die Beispiele hier sind nur Gegenproben.

## Entscheidungen

- 09.12.2026: Alle Themen L1 bis L9 werden ausgearbeitet.
- **Keine Zahlen auswendig lernen.** In der Vorlesung wurde gesagt, dass genaue Zahlenwerte für die Klausur eher unwichtig sind. In der Klausur werden Formelsammlung, Tabellen und Diagramme gestellt [FGK 6]. Deshalb gilt für alle Aufgaben:
  - Tabellenwerte, Faktoren und Grenzwerte stehen in der Aufgabe („aus der Tabelle: k_R = 0,97“).
  - Abgefragt werden: welche Größe man aus welcher Tabelle holt, welche Formel gilt, wie herum ein Zusammenhang geht, welche Einheit herauskommt und warum eine Regel gilt.
  - Wissensfragen fragen nach Richtung und Grund („dünner oder dicker als die Wand, und warum?“), nicht nach der Zahl („wie viel Prozent?“).
- Reihenfolge nach Gewicht in der Klausur und Rechenanteil: L2, L4, L8, L6, L5, L3, L1, L9, L7.

## Aufgabenarten

Die Mathe-Engine kennt bisher Rechenaufgaben mit Formeleingabe. Für Konstruktion braucht es zusätzlich (Machbarkeitsfrage an die PC-Sitzung):

| Art | Wie man antwortet | Beispiel |
|---|---|---|
| Rechnen | Zahl mit Einheit eintippen; geführt in Schritten | Grenzstückzahl, Zuschnittlänge |
| Auswählen | eine Antwort antippen, die falschen sind typische Fehler | Welches Gießverfahren passt? |
| Regel mit Grund | erst die Regel wählen, dann den Grund | Rippe dünner als die Wand – weil … |
| Zuordnen | Karten in Gruppen ziehen | Verfahren zu DIN-8580-Hauptgruppen |
| Ordnen | Karten in Reihenfolge bringen | Ablauf beim Feingießen |
| Stelle antippen | im Bild die Stelle antippen | Wo entsteht der Lunker? |

Gemeinsam für alle Arten (wie in der Vision der App):

- **Geführter Modus:** Schritt 1 ist immer „Welche Regel oder Formel brauchst du?“. Die falschen Optionen sind typische Fehler. Zu jeder falschen Antwort gibt es eine Erklärung, warum genau sie falsch ist.
- **Freier Modus:** Ergebnis eintippen. Entspricht die Eingabe einem typischen Fehler, nennt die App ihn.
- **Lernkarte je Regel:** Regel, Grund in einem Satz, durchgerechnetes Beispiel, Fundstelle.
- **Zahlen aus der Engine:** Zufallsparameter in sinnvollen Bereichen, mit Bedingungen (unten je Thema). Eine falsche Option darf nie zufällig gleich der richtigen sein.
- **Einheiten:** Die Engine prüft die Einheit mit. Falsche Einheit ist ein eigener Fehler („Stück je Jahr, nicht Euro“).

---

## L2: Kosten und Wirtschaftlichkeit

Bezug: GL 11–19. Werkzeug W1.

**Lernziele:** Kostenarten unterscheiden; Abschreibung und kalkulatorischen Zins rechnen; Maschinenstundensatz bilden; Break-even und Grenzstückzahl rechnen und deuten; Maschinen mit Kapazität vergleichen; Gewinn, Rentabilität und Amortisation rechnen.

**Lernkarten**

- Fixkosten fallen je Jahr an, egal wie viel man fertigt; variable Kosten je Stück.
- Kalkulatorischer Zins auf den mittleren Anlagenwert, also auf die Hälfte der Anschaffungskosten, weil das gebundene Kapital durch die Abschreibung im Mittel halb so groß ist [GL 13].
- K_MH = Summe der Maschinenkosten je Jahr / Nutzungszeit T_N. Nicht durch die Gesamtzeit teilen, weil die Maschine in Instandhaltung und Ruhe nichts fertigt [GL 12].
- Grenzstückzahl: Unter S_G ist die Variante mit den kleineren Fixkosten billiger, darüber die mit den kleineren variablen Kosten. Einheit Stück (FE) je Jahr.
- Rentabilität in %, deshalb · 100. Amortisation: Kapitaleinsatz durch Rückfluss, muss unter der Nutzungsdauer liegen [GL 19].

**Stufen**

1. **Kostenart zuordnen** (Zuordnen): Miete der Halle, Lohn je Stück, Material, Abschreibung, Energie der Maschine → fix oder variabel.
2. **Abschreibung und Zins** (Rechnen): Anschaffung 150 000 €, 8 Jahre, Zinssatz 8 % → AfA = 18 750 €/Jahr, Z = 0,08 · 75 000 € = 6000 €/Jahr. Dazu Maschinenstundensatz: 10 000 + 4000 + 1500 + 2500 + 2000 €/Jahr bei T_N = 1600 h/Jahr → 12,50 €/h.
   - Fehlerregeln: Zins auf den vollen Wert (12 000 €/Jahr); durch die Gesamtzeit 2000 h geteilt (10,00 €/h).
3. **Grenzstückzahl** (Rechnen, geführt): A: FK 8000 €/Jahr, VK 4,50 €/FE; B: FK 20 000 €/Jahr, VK 2,10 €/FE → S_G = 5000 FE/Jahr; bei S_G kosten beide 30 500 €/Jahr. Dazu die Frage, welche Variante bei 3000 und bei 8000 FE/Jahr billiger ist.
   - Fehlerregeln: Einheit € statt FE/Jahr; Indizes nur oben getauscht (−5000); Ergebnis als „B ist immer billiger“ gedeutet.
4. **Maschinenwahl mit Kapazität** (Rechnen und Auswählen): wie Stufe 3, dazu Kapazitäten. Die geplante Menge liegt über S_G, aber über der Kapazität der billigeren Maschine → Entscheidung mit Grund.
5. **Alles in einer Aufgabe** (Rechnen, geführt in Schritten). Eigenes Beispiel:
   - A: Anschaffung 60 000 €, B: 150 000 €, beide 8 Jahre, Zins 8 %, sonstige Fixkosten 1000 bzw. 2000 €/Jahr, VK 2,30 bzw. 1,40 €/FE, Menge 20 000 FE/Jahr, Preis 3,00 €/FE.
   - Lösung: FK_A = 7500 + 2400 + 1000 = 10 900 €/Jahr; FK_B = 18 750 + 6000 + 2000 = 26 750 €/Jahr; S_G = 17 611,1 FE/Jahr. Bei 20 000 FE/Jahr: K_A = 56 900 €, K_B = 54 750 €, B um 2150 € billiger. Gewinn G_A = 3100 €, G_B = 5250 €. R_B = 3,50 % (KE = Anschaffung). RF_B = 5250 + 18 750 + 6000 = 30 000 €/Jahr, AZ_B = 5,0 Jahre < 8 Jahre.
   - Fehlerregeln: Zins auf vollen Wert bei beiden (S_G = 21 611,1); R ohne · 100 (0,035); Rückfluss ohne Abschreibung.

**Zufallsbereiche:** Anschaffung 20 000 bis 500 000 €, Nutzungsdauer 5 bis 12 Jahre, Zins 4 bis 10 %, VK 0,20 bis 50 €/FE. Bedingungen: FK und VK der Varianten gegenläufig (sonst gibt es keinen Schnittpunkt), S_G zwischen 10 % und 90 % der größeren Kapazität, Ergebnisse auf glatte Werte prüfen (Hinweis „auf eine Stelle runden“).

**Gerechnetes Bild:** Kostengeraden beider Varianten mit Schnittpunkt S_G, Kapazitätslinien, geplante Menge; beim Break-even Erlös- und Kostengerade mit Gewinnzone.

**Verweise:** Werkzeug W1; Skript GL 11–19.

## L4: Gießgerecht gestalten

Bezug: FGK 63–150 (vor allem 89–124). Simulator K1 (und K5), Werkzeug W3.

**Lernziele:** Gestaltungsregeln fürs Gießen mit Grund kennen; ungünstige Gestaltung erkennen und verbessern; Heuversfaktor rechnen und deuten; Rippen, Radien und Übergänge bemessen.

**Lernkarten** (Regel und Grund; Zahlen stehen in der Aufgabe)

- Gleichmäßige Wände, Übergänge lang und sanft: Ungleich dicke Stellen erstarren zu verschiedenen Zeiten, es entstehen Lunker und Spannungen [FGK 96, 106].
- Querschnitte zum Speiser hin wachsen lassen (Heuvers-Kreise werden größer): Das Gussteil erstarrt dann vom Speiser weg und der Speiser kann nachspeisen [FGK 107–109].
- Rippe dünner als die Wand: Am Knoten sammelt sich sonst Masse, dort bleibt es zuletzt flüssig [FGK 110].
- Radius nicht zu groß: Ein großer Innenradius macht die Ecke dicker [FGK 114].
- Augen nicht voll gießen, Kreuzungen auflösen: Masseanhäufung vermeiden [FGK 111–117].
- Kerne einfach, gut gelagert: Der Auftrieb der Schmelze verschiebt sonst den Kern [FGK 76–78].
- Wenige, ebene Teilungen; Hinterschneidungen vermeiden: Grat, Versatz, zusätzliche Kerne [FGK 83–86].
- Formschräge vorsehen: Das Modell muss aus dem Sand [FGK 80].
- Von unten füllen, keine scharfen Querschnittssprünge im Eingusssystem: Wirbel bringen Oxide und Luft in die Form [FGK 92–93].

**Stufen**

1. **Regel erkennen** (Regel mit Grund): Bildpaar „ungünstig / günstig“, von der Engine gezeichnet (eigene Formen). Welche Regel ist verletzt, und warum ist das schlecht?
2. **Ungünstig oder günstig** (Auswählen, Stelle antippen): Ein Querschnitt mit einer Schwachstelle (Rippenkreuz, vollgegossenes Auge, Kern ohne Lager, Rundung in der Teilung). Stelle antippen, dann Verbesserung wählen.
3. **Heuversfaktor rechnen** (Rechnen, geführt): Kreise vom tiefsten Punkt zum Speiser: 10 – 11 – 11,5 – 14 mm, Mindestwert aus der Tabelle 1,2 → k = 1,21 / 1,09 / 1,48. Zwischen 11 und 11,5 mm ist k zu klein → dort droht ein Lunker, die Wand dort zum Speiser hin stärker wachsen lassen.
   - Fehlerregeln: Durchmesser- statt Flächenverhältnis (1,10 / 1,05 / 1,22 → meldet auch die erste Stufe fälschlich als zu klein); Kreise in Richtung vom Speiser weg gezählt; „Kreise müssen zum Speiser kleiner werden“.
4. **Bemessen** (Rechnen): Wand s = 18 mm → Rippe s_R ≤ 0,7 · s = 12,6 mm, Radius r ≤ s/3 = 6 mm (Faktoren in der Aufgabe). Übergang s_1 = 8 mm, s_2 = 20 mm → l_1 = 42 bis 56 mm, e_1 = 12 bis 16 mm (Formel in der Aufgabe). Gehäuse mit l = 600 mm → s_1 = 9 bis 12 mm.
   - Fehlerregeln: Rippe so dick wie die Wand; Radius „so groß wie möglich“; s_1 und s_2 vertauscht.
5. **Querschnitt mit Speiser bewerten** (Stelle antippen, Auswählen, Rechnen): Die Engine baut einen Querschnitt aus Bausteinen (wie K1) und zeichnet die Heuvers-Kreise. Wo entsteht der Lunker? Welche zwei Änderungen helfen? Beispiel T-Stoß s = 20 mm: mit s_R = 20 mm Knotenkreis 25,0 mm (k = 1,56 gegen die Wand), mit s_R = 14 mm 22,45 mm (k = 1,26).

**Zufallsbereiche:** Wanddicken 5 bis 40 mm, Kreisdurchmesser so, dass genau eine oder keine Stufe den Mindestwert verfehlt; Mindestwert 1,0 bis 1,5 je Werkstoff (in der Aufgabe genannt).

**Gerechnetes Bild:** Querschnitt mit Heuvers-Kreisen, die Kreise farbig nach k; Bildpaare ungünstig und günstig aus denselben Bausteinen.

**Verweise:** Simulator K1, Werkzeug W3; Skript FGK 89–124, Übungen FGK 88 und 113.

## L8: Blech biegen

Bezug: FGK 184–224. Simulator K2, Werkzeug W2.

**Lernziele:** Biegefehler und ihre Ursachen kennen; kleinsten Biegeradius bestimmen; Werkzeugradius und Biegewinkel aus der Rückfederung rechnen; Zuschnittlänge mit Ausgleichswert rechnen; Mindestmaße am Biegeteil prüfen.

**Lernkarten**

- Außen wird gedehnt, innen gestaucht. Zu kleiner Radius → Riss außen. Längs zur Walzrichtung reißt es eher, deshalb dort größerer Radius [FGK 191–196].
- Das Blech federt zurück, weil in der Mitte ein elastischer Kern bleibt. Deshalb am Werkzeug stärker biegen und kleineren Radius nehmen: α_1 > α_2, r_i,1 < r_i,2, k_R = α_2/α_1 < 1 [FGK 200–202].
- Rückfederung wächst mit der Streckgrenze und dem Verhältnis r/s, sie sinkt mit dem E-Modul [FGK 203].
- Zuschnitt: Außenmaße der Schenkel addieren und je Biegung den Ausgleichswert v abziehen, weil die Biegezone gereckt wird [FGK 217–219].
- Loch nicht zu nah an der Biegung, sonst verzieht es sich. Stufe nicht zu niedrig, Schenkel nicht zu kurz [FGK 205–214].

**Stufen**

1. **Fehlerart erkennen** (Zuordnen): Bild eines fehlerhaften Biegeteils (Riss, Winkelfehler, verzogenes Loch, Aufwölbung) → Fehlerart und Ursache.
2. **Kleinster Biegeradius** (Rechnen): c = 0,8 aus der Tabelle, s_0 = 3 mm → r_i,min = 2,4 mm quer zur Walzrichtung, längs 2,4 + 0,5 · 3 = 3,9 mm.
   - Fehlerregeln: Walzrichtung vergessen; c mal r statt mal s_0.
3. **Rückfederung** (Rechnen, geführt): k_R = 0,97 aus der Tabelle, gewünscht r_i,2 = 12 mm, α_2 = 90°, s_0 = 2 mm → r_i,1 = 0,97 · 13 − 1 = 11,61 mm, α_1 = 90° / 0,97 = 92,78°.
   - Fehlerregeln: α_1 = α_2 · k_R (87,30°); Radien vertauscht (12,40 mm); s_0/2 vergessen.
4. **Zuschnittlänge** (Rechnen, geführt): U-Profil, Außenmaße 40 / 60 / 40 mm, s_0 = 3 mm, r_i = 6 mm, v = 6,7 mm aus der Tabelle → L = 140 − 2 · 6,7 = 126,6 mm.
   - Fehlerregeln: v addiert (153,4 mm); v nur einmal (133,3 mm); Innenmaße eingesetzt (114,6 mm).
5. **Mehrfach gebogenes Teil prüfen** (Rechnen und Auswählen): Z-Profil mit Loch und Stufe, s_0 = 3 mm, r_i = 6 mm. Prüfen: Lochabstand x ≥ r_i + 1,5 · s_0 = 10,5 mm, Stufe y_min = 1,2 · s_0 = 3,6 mm, Schenkel b_min ≈ 4 · r_i = 24 mm (Formeln in der Aufgabe). Welche Maße verletzen die Regeln, was ändert man?

**Zufallsbereiche:** s_0 0,5 bis 6 mm, r_i/s_0 0,5 bis 10, Schenkel 10 bis 200 mm, k_R 0,90 bis 0,99, v aus der DIN-6935-Formel auf eine Stelle gerundet (als „Tabellenwert“ in der Aufgabe).

**Gerechnetes Bild:** Abwicklung mit Biegelinien und Maßen, daneben das gebogene Teil; Rückfederung als zwei Winkel übereinander.

**Verweise:** Simulator K2, Werkzeug W2; Skript FGK 184–224, Checkliste FGK 222–224.

## L6: Additive Fertigung

Bezug: UF 55–93, FGK 151–183, GV, EN, Projektaufgabe Halter (AZ, HE). Simulator K3, Werkzeug W4.

**Lernziele:** Verfahren nach DIN EN ISO/ASTM 52900 einordnen; Grenzen für Überhang, Brücke, Auskragung anwenden; Schichthöhe und Druckzeit abschätzen; Lage auf dem Druckbett mit der Lastrichtung begründen; ein Teil druckgerecht gestalten.

**Lernkarten**

- Überhang: Der Winkel wird gegen die Waagerechte gemessen. Zu flache Flächen hängen durch und brauchen Stützen [FGK 162–165].
- Erst vermeiden, dann drehen, zuletzt stützen [FGK 165].
- Last in die Schichtebene legen: Die Schichten haften schwächer aneinander, als der Strang in sich hält [FGK 158, 167].
- Dünnere Schichten: glattere Schrägen, aber längere Druckzeit, etwa umgekehrt zur Schichthöhe [FGK 177].
- Senkrechte Löcher werden etwas zu klein, waagrechte hängen oben durch: aufbohren oder als Tropfen drucken [FGK 170–171, EN 22].
- Gewinde nicht drucken, Einlegemuttern nehmen [FGK 173].

**Stufen**

1. **Verfahren einordnen** (Zuordnen): FDM, SLS, MJF, SLM, SLA, DLP, Polyjet, Binder Jetting, Auftragschweißen mit Draht → MEX, PBF, VPP, MJT, BJT, DED.
2. **Grenzwerte anwenden** (Auswählen): Grenzwinkel, Brücke und Auskragung stehen in der Aufgabe. Fläche mit 35° gegen die Waagerechte bei Grenzwinkel 45°: Stütze nötig. Brücke 12 mm bei Grenze 10 mm: zu lang.
   - Fehlerregeln: Winkel gegen die Senkrechte gemessen (35° wird zu 55° und „geht ohne Stütze“); Brücke und Auskragung verwechselt.
3. **Druckzeit und Schichten** (Rechnen): Ein Teil braucht 45 min bei 0,2 mm. Bei 0,1 mm etwa 90 min, bei 0,3 mm etwa 30 min. Bauhöhe 36 mm bei 0,15 mm → 240 Schichten. Sinnvolle Schichthöhe bei D = 0,4 mm: 0,08 bis 0,30 mm (Bereich in der Aufgabe). Toleranz SLS ± 0,3 %, mindestens ± 0,3 mm: bei 60 mm ± 0,3 mm, bei 250 mm ± 0,75 mm.
   - Fehlerregeln: halbe Schichthöhe, halbe Zeit; Mindestwert der Toleranz übersehen.
4. **Lage mit Lastrichtung wählen** (Auswählen mit Bild): Drei Lagen eines Winkelhalters mit Lastpfeil. Welche Lage ist am besten, welche zweitbeste, und warum?
5. **Wie die Projektaufgabe** (gemischt): Ein Halter mit vorgegebenen Schnittstellen (eigene Maße, nicht die der Projektaufgabe): Lage auf dem Druckbett wählen, Überhänge prüfen, Bohrungen planen (Kernloch nachbohren oder Einlegemutter), Nacharbeit festlegen.

**Zufallsbereiche:** Winkel 10° bis 80°, Grenzwinkel 30° bis 60°, Schichthöhen 0,05 bis 0,4 mm, Druckzeiten 10 bis 600 min.

**Gerechnetes Bild:** Teil auf dem Druckbett, Überhänge rot, Lastpfeil, Schichtlinien.

**Verweise:** Simulator K3, Werkzeug W4; Skript FGK 151–183 mit Checkliste FGK 182–183.

## L5: Modell, Schwindung und Toleranzen beim Guss

Bezug: UF 24–27, FGK 80–82, 126, 131, 139–142. Werkzeug W3, Simulator K4.

**Lernziele:** Modell, Form und Kern unterscheiden; Modellmaß aus dem Schwindmaß rechnen; Formschräge umrechnen; Gusstoleranz und Bearbeitungszugabe aus gegebenen Tabellenwerten anwenden; die Zeichnungskette vom Fertigteil zum Modell kennen.

**Lernkarten**

- Das Teil schwindet beim Abkühlen. Das Modell ist deshalb um das Schwindmaß größer. Das Schwindmaß steht erst im Modellaufriss, nicht in der Gussteilzeichnung [UF 25, 27].
- Die Formschräge schreibt der Konstrukteur in die Zeichnung. Sie wird so gelegt, dass die Bearbeitungszugabe erhalten bleibt [FGK 80–81].
- DCT ist die ganze Toleranz, die Abmaße sind ± DCT/2. Die Allgemeintoleranz gilt nur für den unbearbeiteten Guss [FGK 140–141].
- Die Bearbeitungszugabe richtet sich nach dem größten Maß des fertigen Teils, nicht nach dem einzelnen Maß [FGK 142].

**Stufen**

1. **Begriffe** (Zuordnen): Modell, Form, Kern, Kernmarke, Speiser, Anschnitt → Beschreibung.
2. **Modellmaß** (Rechnen): Gussmaß 250 mm, Schwindmaß 1,2 % aus der Tabelle → 253,0 mm.
   - Fehlerregel: Schwindmaß abgezogen (247,0 mm).
3. **Formschräge** (Rechnen): H = 80 mm, α = 1,5° → T = 2,09 mm. Umgekehrt: H = 30 mm, T = 1,0 mm → α = 1,91°. Kokille 1 : 100 → 0,57°.
   - Fehlerregeln: 1 : 100 als 1° gelesen; Taschenrechner im Bogenmaß.
4. **Gusstoleranz und Bearbeitungszugabe** (Rechnen): DCT = 1,8 mm bei 120 mm → 119,1 bis 120,9 mm. Rohmaß außen bei F = 60 mm, RMA = 1,0 mm, DCT = 1,6 mm → 62,8 mm (Formel in der Aufgabe, siehe W3).
   - Fehlerregeln: DCT als ± (118,2 bis 121,8 mm); RMA nur einseitig (61,8 mm); RMA nach dem Einzelmaß gesucht.
5. **Zeichnungskette vollständig** (Ordnen und Rechnen): Fertigteil → Rohteil mit Zugaben und Schrägen → Modell mit Schwindmaß. Alle Werte in der Aufgabe, die Reihenfolge und das Ergebnis vom Lernenden.

**Zufallsbereiche:** Maße 20 bis 500 mm, Schwindmaß 0,5 bis 2,5 %, Winkel 0,5° bis 3°, DCT 0,5 bis 5 mm, RMA 0,5 bis 4 mm.

**Gerechnetes Bild:** Fertigteil, Rohteil und Modell übereinander, Zugaben farbig und bemaßt.

**Verweise:** Werkzeug W3, Simulator K4; Skript UF 24–27, FGK 139–142.

## L3: Gießverfahren

Bezug: UF 9–54, FGK 64–67. Werkzeug W5 (Steckbriefe), Simulator K5.

**Lernziele:** Verfahren nach Form und Modell ordnen; Ablauf der Verfahren kennen; Verfahren nach Werkstoff, Stückzahl, Größe und Genauigkeit wählen; Fehlerbilder deuten.

**Lernkarten**

- Verlorene Form mit Dauermodell (Sand-, Maskenformen); verlorene Form mit verlorenem Modell (Feinguss, Vollformguss); Dauerform (Kokille, Niederdruck, Druckguss, Schleuderguss) [UF 17–18].
- Je teurer die Form, desto höher muss die Stückzahl sein, damit es sich lohnt.
- Druckguss nur für Metalle mit niedrigem Schmelzpunkt (Aluminium, Zink, Magnesium). Warmkammer nur für Zink und Magnesium [UF 50]; Grund: Aluminiumschmelze greift die Teile an, die in ihr stehen (aus dem Gedächtnis).
- Niederdruck füllt von unten ruhig und dicht [UF 48]. Schleuderguss nur für runde Teile [UF 53–54].

**Stufen**

1. **Form und Modell** (Zuordnen): Verfahren → verlorene Form mit Dauermodell / verlorene Form mit verlorenem Modell / Dauerform.
2. **Verfahren zum Teil** (Auswählen): Rohr aus Gusseisen → Schleuderguss; Alu-Felge → Niederdruck; Turbinenschaufel mit feiner Kontur → Feinguss.
3. **Vor- und Nachteile** (Regel mit Grund): Warum ist Druckguss schnell, aber erst ab großen Stückzahlen sinnvoll? Warum braucht die Kokille Sandkerne für Hinterschneidungen?
4. **Wahl nach Randbedingungen** (Auswählen mit Begründung): Zylinderkopf aus Aluminium, 40 000 Stück/Jahr → Kokille mit Sandkern; Pumpengehäuse aus GJL, 3 Stück, 300 kg → Sandguss von Hand; Gehäuse aus Zink, 200 000 Stück, 0,2 kg → Druckguss Warmkammer.
   - Fehlerregeln: Druckguss für Stahl; Warmkammer für Aluminium; Feinguss für sehr große Teile; Sandguss für Großserien kleiner Teile ohne Grund.
5. **Fehlerbild deuten** (Stelle antippen, Auswählen): Bild eines Gussteils mit Lunker im Knoten, Kernversatz, Grat an der Teilung oder Kaltlauf. Ursache und eine Änderung an Gestalt oder Verfahren wählen.

**Gerechnetes Bild:** Steckbrief-Karte des gewählten Verfahrens; Fehlerbild aus Bausteinen gezeichnet.

**Verweise:** Werkzeug W5, Simulatoren K1 und K5; Skript UF 17–54 mit Übung UF 23.

## L1: DIN 8580 einordnen

Bezug: GL 20–31, UF 3–4, 55, FGK 14–15, 64, 185. Werkzeug W5.

**Lernziele:** Hauptgruppen und ihr Ordnungsmerkmal kennen; Verfahren einer Gruppe zuordnen; Reihenfolge und Nummer unterscheiden; Fertigungsfolgen begründen.

**Lernkarten**

- Ordnungsmerkmal ist der Zusammenhalt: schaffen (Urformen), beibehalten (Umformen), vermindern (Trennen), vermehren (Fügen, Beschichten); Stoffeigenschaften ändern ist eine eigene Gruppe [GL 23, FGK 15].
- Die Nummer sagt nichts über die Reihenfolge in der Fertigung [GL 25].
- Zerteilen (3.1) trennt ohne Späne, Zerlegen (3.5) nimmt Gefügtes wieder auseinander [GL 24, 28].

**Stufen**

1. **Hauptgruppe** (Zuordnen): Gießen, Biegen, Bohren, Schweißen, Lackieren, Härten, 3D-Druck → Hauptgruppe.
   - Fehlerregeln: Beschichten als Fügen (beides „vermehren“); Härten als Umformen.
2. **Gruppe** (Zuordnen): Drehen, Schleifen, Scheren, Tiefziehen, Biegen, Demontieren → Gruppe. Gruppennummern aus dem Skript GL 26–31 nehmen; die Lücken und Widersprüche dort (Abschnitt 11 Nr. 7 bis 10 der Übersicht) nicht abfragen, bis sie geklärt sind. Sintern vorerst nicht abfragen.
   - Fehlerregel: Zerteilen und Zerlegen verwechselt.
3. **Zusammenhalt begründen** (Regel mit Grund): Warum ist Beschichten „vermehren“? Warum gehört 3D-Druck zum Urformen?
4. **Prozesskette ordnen** (Ordnen und Zuordnen): eigene Kette, zum Beispiel ein Bolzen: Stange absägen → drehen → Schlüsselfläche fräsen → härten → schleifen → montieren. Erst ordnen, dann jeden Schritt einer Hauptgruppe zuordnen.
5. **Fertigungsfolge für zwei Stückzahlen** (Auswählen mit Begründung): Gleitlagerbuchse aus Bronze, 20 Stück gegen 50 000 Stück. 20 Stück: aus Rohr drehen. 50 000 Stück: aus Pulver pressen und sintern (endkonturnah, Poren für Öl [UF 95]). Begründung über Werkzeugkosten und Stückzahl.

**Gerechnetes Bild:** DIN-8580-Baum mit markiertem Pfad.

**Verweise:** Werkzeug W5; Skript GL 21–31.

## L9: Fertigungsgerecht allgemein

Bezug: FGK 12–62. Werkzeug W5.

**Lernziele:** Wissen, wo Kosten festgelegt werden; Regelkreis und Zielkosten verstehen; Toleranzen und Rauheit sinnvoll wählen; Nachhaltigkeit abwägen; eine Checkliste anwenden.

**Lernkarten**

- Die Konstruktion verursacht selbst wenig Kosten, legt aber den größten Teil fest [FGK 18]. Deshalb lohnt frühes Nachdenken.
- Kurzer Regelkreis: Kosten schon während der Konstruktion zurückmelden, nicht erst danach [FGK 30].
- Zielkosten vom Marktpreis her ableiten (Target Costing) [FGK 33].
- Toleranzen so grob wie möglich; feine Toleranzen brauchen einen weiteren Arbeitsgang [FGK 40]. Rauheit hängt am Verfahren [FGK 41–42].
- Abfall: vermeiden vor wiederverwenden vor recyceln vor verbrennen vor deponieren [FGK 48].

**Stufen**

1. **Begriffe** (Zuordnen): Kostenfestlegung, Kostenverursachung, Regelkreis, Target Costing, Gerechtigkeiten → Erklärung.
2. **Wer legt Kosten fest** (Regel mit Grund): Welche Abteilung legt die meisten Kosten fest, welche verursacht die meisten? Richtung, keine Prozentzahl.
3. **Toleranz und Rauheit** (Auswählen): Für eine Gleitfläche, eine Sichtfläche und eine Anlagefläche jeweils Toleranz und Verfahren wählen. Langloch statt zweiter genauer Bohrung, mit Grund [FGK 40].
   - Fehlerregel: „Feiner ist immer besser.“
4. **Nachhaltigkeit abwägen** (Ordnen und Auswählen): Abfallhierarchie ordnen; zwei Varianten eines Teils (verklebt oder verschraubt, gemischt oder sortenrein) bewerten.
5. **Checkliste anwenden** (gemischt): Ein Bauteil (eigene Zeichnung der Engine) mit fünf Schwachstellen; die Checkliste Schritt für Schritt abarbeiten und jede Schwachstelle antippen [FGK 59–62].

**Gerechnetes Bild:** keins nötig; bei Stufe 5 das Bauteil mit markierten Stellen.

**Verweise:** Werkzeug W5; Skript FGK 12–62.

## L7: Pulvermetallurgie

Bezug: UF 94–101 (viele Lücken leer). Simulator K6, Werkzeug W5.

**Lernziele:** Kette Pulver – Pressen – Sintern kennen; Einsatz und Grenzen begründen; die Faustregel zur Sintertemperatur anwenden; mit Gießen und Zerspanen vergleichen.

**Lernkarten**

- Ablauf: Pulver herstellen, mischen mit Gleitmittel, in der Matrize zum Grünling pressen, sintern unter Schutzgas [UF 99–101].
- Sintern unter der Schmelztemperatur: Die Körner wachsen über Diffusion zusammen, das Teil schrumpft etwas [UF 101].
- Gut für hochschmelzende Metalle, gewollte Poren (Filter, Gleitlager) und endkonturnahe Großserien; schlecht für kleine Serien, Hinterschneidungen und ganz dichte Teile [UF 95–96].
- Faustregel T_Sinter ≈ 0,75 · T_Schmelz [UF 101]. Solche Faustregeln rechnet man üblich in Kelvin (aus dem Gedächtnis). Die Aufgaben sagen ausdrücklich, ob in °C oder K gerechnet wird, bis die Vorlesung das klärt (Frage 7 der Übersicht).

**Stufen**

1. **Kette ordnen** (Ordnen).
2. **Einsatz und Grenzen** (Regel mit Grund): Warum Gleitlager aus Sintermetall? Warum keine Hinterschneidungen?
3. **Sintertemperatur** (Rechnen): Kupfer, Schmelztemperatur 1085 °C (in der Aufgabe), in Kelvin rechnen → 0,75 · 1358,15 K = 1018,6 K = 745,5 °C.
   - Fehlerregel: in °C gerechnet (813,75 °C).
4. **Werkstoffwahl** (Auswählen): Wolfram-Kontakt, Bronze-Gleitlager, Stahl-Zahnrad in Großserie, Einzelteil aus Stahl → PM sinnvoll oder nicht, mit Grund.
5. **Vergleich mit Gießen und Zerspanen** (Auswählen mit Begründung): ein Teil, drei Wege, Entscheidung nach Stückzahl, Werkstoff und Genauigkeit.

**Gerechnetes Bild:** keins nötig; Kette als Bildfolge.

**Verweise:** Simulator K6; Skript UF 94–101.

---

## Fragen an die PC-Sitzung (Machbarkeit)

- Die Aufgabenarten Zuordnen, Ordnen und Stelle antippen gibt es in der Engine noch nicht. Wie aufwendig sind sie? Vorschlag: zuerst Rechnen und Auswählen (reicht für L2, L4 Stufe 3 und 4, L5, L8), dann die anderen.
- Die Bilder in L4 und L8 sollten aus demselben Rechenkern kommen wie die Simulatoren K1 und K2. Gemeinsam anlegen?
- Wissensfragen ohne Zufallsparameter (L1, L3, L9) brauchen einen festen Fragenpool. Wie groß je Stufe? Vorschlag: 15 bis 20 Fragen je Stufe, falsche Antworten aus Abschnitt 8 der Übersicht.

## Was offen ist

- Klausurform: Ist ein Taschenrechner erlaubt (Frage 1 der Übersicht)? Davon hängt ab, ob die Rechenaufgaben runde Zahlen brauchen.
- Fehlende Kapitel (Umformen außer Blech, Trennen, Fügen, FGK Kap. 5 und 6, Technisches Zeichnen mit Passungen): Lernaufgaben dazu folgen, wenn die Unterlagen da sind. Für Passungen gibt es schon das Werkzeug W7.
