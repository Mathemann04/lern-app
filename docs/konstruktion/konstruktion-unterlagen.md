# Konstruktion 1 – Übersicht der Unterlagen

> **Hinweis zur Veröffentlichung (17.12.2026):** Diese Notiz entstand im claude.ai-Projekt des Nutzers und ist für das öffentliche Repo umgebaut: ohne Namen, ohne Dateinamen der Unterlagen und ohne Zahlen aus Übungen, Skriptbeispielen oder Aufgabenzeichnungen. An deren Stelle stehen eigene Beispiele, neu gerechnet. Fundstellen (Skript und Folie) bleiben, damit man die Stelle in den eigenen Unterlagen findet. Verweise auf `claude/…` meinen Dokumente im claude.ai-Projekt, die nicht im Repo liegen; die Konstruktion-Notizen selbst liegen im Repo unter `docs/konstruktion/`. Meilenstein-Nummern sind die des claude.ai-Projekts; im Repo ist Konstruktion 1 der Meilenstein M15 ([PLAN-M15.md](../PLAN-M15.md)).

**Zweck:** Diese Übersicht fasst alle vorliegenden Unterlagen zum Modul Konstruktion 1 (LV Fertigungsverfahren und LV Fertigungsgerechte Konstruktion) in eigenen Worten zusammen. Sie zeigt, was wo steht und was fehlt. Daraus entstehen später Lernaufgaben, Rechner und Simulatoren.

**Stand:** 09.12.2026. **Seit 28.12.2026 ergänzt durch [konstruktion-teil2.md](konstruktion-teil2.md):** alte Prüfungen mit Punkten, Umformen, Tiefziehen, Trennen, Fügen, Montage. Was hier als fehlend steht (1.2, 5.5, 7), ist dort größtenteils gefüllt.

**Weiter ausgearbeitet in:** [lernaufgaben-konstruktion.md](lernaufgaben-konstruktion.md) (Lernaufgaben für M15), [werkzeuge-konstruktion.md](werkzeuge-konstruktion.md) (Werkzeuge für M16 des claude.ai-Projekts), [simulator-bauauftraege-konstruktion.md](simulator-bauauftraege-konstruktion.md) (Bauaufträge K1 bis K6).

**Kennzeichnung**
- `[FGK 96]` = steht so in Unterlage FGK auf PDF-Seite 96; `[HE Bl. 3]` = Blatt 3. Zusatz `hs` (z. B. `[UF 19 hs]`) = Mitschrift des Nutzers im Lückentext, vom Skript nicht bestätigt. `[ART]` = Artikel, Seite in den Notizen nicht festgehalten.
- (geprüft: nachgerechnet) = selbst nachgerechnet · (geprüft: Quelle) = mit frei zugänglicher Quelle geprüft · (aus dem Gedächtnis) = Lehrbuchwissen, nicht nachgelesen · eigenes Beispiel = selbst erstellt und nachgerechnet.
- In Tabellen gilt die Spalte „Fundstelle" bzw. die Quelle im Spaltenkopf für alle Zahlen der Zeile bzw. Spalte. Ohne Zeichen bleiben Kapitel-, Seiten-, Norm- und DIN-8580-Ordnungsnummern. Seite = PDF-Seite (bei GL, UF, FGK = Foliennummer, außer UF 43/44).
- Tiefgestellte Zeichen mit „_" (S_G, s_0).

**Kürzel:** GL = Fertigungsverfahren, Grundlagen und Einordnung · UF = Fertigungsverfahren, 1 Urformen Teil I · FGK = Skript Fertigungsgerechte Konstruktion · GV = Gastvortrag 3D-Druck · EN = englische Folien „Design rules for 3D printing" · ART = Zeitschriftenartikel · AZ = Aufgabenzeichnung Halter · HE = eigener Entwurf Halter. Die Kostenart „FGK" (Fertigungsgemeinkosten, GL 11) ist etwas anderes.

## 1 Quellen

### 1.1 Bestandsliste

| Nr. | Unterlage | Art | Seiten | Inhalt | Kürzel |
|---|---|---|---|---|---|
| 1 | Folien „Fertigungsverfahren: Grundlagen und Einordnung“ | Folien LV Fertigungsverfahren, Lückentext mit Mitschrift | 31 | Verfahrensauswahl, Kosten, Wirtschaftlichkeit, DIN 8580 | GL |
| 2 | Folien „Fertigungsverfahren: 1 Urformen, Teil I“ | wie 1 | 101 | Gießen, additive Fertigung, Anfang Pulvermetallurgie | UF |
| 3 | Skript „Fertigungsgerechte Konstruktion“, WS 2026/27, Fassung 0_2 | Skript (Folien), kaum Mitschrift | 224 | Kap. 1–4: Organisatorisches, Einführung, urformgerecht, umformgerecht | FGK |
| 4 | Folien des Gastvortrags „3D-Druck in der Industrie“ | Gastvortrag eines 3D-Druck-Dienstleisters, 02./03.12.2026 | 22 | vier FDM-Praxisbeispiele, Regeln, Grenzen | GV |
| 5 | englische Folien zu Gestaltungsregeln im 3D-Druck | englische Folien, Stand 2023 | 40 | Prüfkörper VDI 3405 Blatt 3.2, Regeln je Verfahren | EN |
| 6 | Fachartikel über neue Perspektiven im 3D-Druck | Fachzeitschriftenartikel, 2023 | 4 | neue AM-Verfahren | ART |
| 7 | Aufgabenzeichnung der Projektaufgabe Halter | Aufgabenzeichnung, 2 Blätter | 2 | Schnittstellen, Bauraum, Sperrzone | AZ |
| 8 | Zeichnungen zum eigenen Entwurf des Halters | eigener Entwurf, 06.12.2026 | 4 | Ansichten, Druckbettlage, Antworten Frage 1–4 | HE |

Mitschrift: GL und UF durchgehend; FGK nur S. 88, 99, 102, 106, 107, 113, 187; GV, EN keine. Der Startauftrag (.txt) ist kein Kursmaterial.

### 1.2 Was fehlt und was auffällt
- **LV Fertigungsverfahren:** Laut Gliederung (GL 3) gibt es Grundlagen, 0 Qualitätsmanagement, 1 Urformen, 2 Umformen, 3 Trennen, 4 Fügen, 5 Beschichten, 6 Stoffeigenschaften ändern. Vorhanden sind nur Grundlagen und Urformen Teil I. Es fehlen Kap. 0 und 2–6 und Urformen Teil II; die Pulvermetallurgie bricht nach dem Sintern ab (UF 101).
- **LV Fertigungsgerechte Konstruktion:** Das Inhaltsverzeichnis (FGK 3) nennt Kap. 1–7 bis S. 349. Die Fassung „0_2" endet mit der Checkliste Biegen (FGK 224). Es fehlen Kap. 5 Gestaltung für trennende Fertigung, Kap. 6 Fügegerechte Gestaltung, Kap. 7 Literatur. Die Seitenzahlen im Semesterplan (FGK 7) gehören zur Vollfassung.
- **Folge:** In den vorliegenden Unterlagen nicht enthalten sind Schnittdaten (v_c, n, f, Schnittkraft), zerspanungs- und schweißgerechte Regeln, ISO-Passungen und Maßketten. Vorhanden sind nur Gusstoleranzen (FGK 139–142, UF 35), Toleranzhinweise der Einführung (FGK 39–40), Spalt- und Passungshinweise beim 3D-Druck (FGK 172, EN, GV) und Biegewinkeltoleranzen (FGK 221).
- **UF:** PDF-S. 43 und 44 sind vertauscht. Die AM-Einführung trägt „(1/3)" auf S. 56, „(3/3)" auf S. 57 und „(2/3)" auf S. 58: Die Folie (2/3) fehlt nicht, sie steht hinter (3/3). Leere Lücken: S. 21, 74 (Genauigkeit FFF), 95–101 (Pulvermetallurgie).
- **GL** vollständig, Entscheidungsfrage S. 17 unbeantwortet. **FGK** S. 11–224 vollständig; S. 23 = S. 17, S. 26 = S. 14.
- **GV:** S. 20 kündigt Anhangseiten zu Regeln und Grenzen an, die fehlen. **EN:** Vergleichstabelle S. 40 nur als Bild, ohne Quelle, Werte weichen von S. 26–39 ab (→ 11).

## 2 Aufbau der Vorlesungen

### 2.1 Modul und Semesterplan
- Zwei Lehrveranstaltungen mit je 2 SWS, zusammen 5 ECTS [FGK 5]. Klausur 90 min, je LV ein Teil mit 45 Punkten [FGK 6] (→ 7).
- Semesterplan [FGK 7], in Klammern „Skript bis S." der Vollfassung: KW 40 Organisatorisches, Einführung (41) · KW 41–42 urformgerecht (73, 111) · KW 43–44 umformgerecht (146, 181) · KW 45 Gastvortrag eines Werkzeugmaschinenherstellers zu Blechteilen · KW 46, 48 trennende Fertigung (216, 251) · KW 49 Labor fügegerecht (Getriebe) · KW 50–51 fügegerecht (286, 308) · KW 3/2027 Prüfungsvorbereitung · KW 4/2027 Reserve.

### 2.2 Fertigungsverfahren: Grundlagen (GL)
- 2–5 Einstieg: Drehteil, Wertschöpfung, Fabrik als System
- 6–10 Verfahrensauswahl: Gründe, Ablauf, Beispiel Zahnrad (7), Bewertungskriterien (9–10)
- 11–14 Kostenrechnung: Zuschlagskalkulation (11), Maschinenstundensatz (12), Abschreibung und kalk. Zins (13), Break-even (14)
- 15–19 Wirtschaftlichkeit: Kostenvergleich mit Beispiel Fräsmaschine A/B (16–17), Gewinnvergleich (18), Rentabilität, Amortisation (19)
- 20–31 DIN 8580: Begriffe (21–22), Hauptgruppen (23), Ordnungsschema (24), Beispiel Welle (25), Gruppen je Hauptgruppe (26–31)

### 2.3 Fertigungsverfahren: 1 Urformen, Teil I (UF)
- 1–10 Einordnung, Geschichte, Gusswerkstoffe (7), Gießeigenschaften (8), Formateguss/Formguss
- 11–18 Strangguss (11–12), Formguss, Verfahrensbaum (17 Lücke, 18 Lösung)
- 19–35 Sandguss: Handformen (20–29 mit Übung 23, Zeichnungskette 25, Formschräge 26, Schwindmaß 27, Kerne 28, Formstoff 29), Maschinenformen (30–31), Maskenformen (32–34), Vergleich (35)
- 36–40 Feingießen, Vollformgießen; 41–54 Kokille (42–47), Niederdruck (48), Druckguss (49–52), Schleuderguss (53–54)
- 55–93 Additive Fertigung: Einordnung, Kosten, Ablauf, Werkstoffe, BJT (68–69), MEX (70–76), MJT (77–81), PBF/SLS (82–86), VPP (87–92), Verfahrensfinder (93)
- 94–101 Pulvermetallurgie: Einsatz, Grenzen, Pulver, Pressen, Sintern

### 2.4 Fertigungsgerechte Konstruktion (FGK)
- **1 Organisatorisches** (1–11)
- **2 Einführung** (12–62): DIN 8580, Hebelbeispiel, Kostenfestlegung, Gerechtigkeiten (14–27); 2.1 Allgemeine Grundsätze (28–42: Kosten, Regelkreis, Target Costing, Lagerbock, Baugröße, Toleranzen, Rauheit); 2.2 Nachhaltigkeit (43–57); 2.3 Checkliste (58–62)
- **3 Urformgerechte Gestaltung** (63–183): 3.1 gussgerecht mit 3.1.1 Herstellbarkeit der Form (69–88, Übung 88), 3.1.2 Füllen (89–100), 3.1.3 Abkühlung und Erstarrung (101–124, Übung 113), 3.1.4 Entformen und Putzen (125–128), 3.1.5 Nachbearbeitung (129–138), 3.1.6 Gusstoleranzen (139–142), 3.1.7 Checkliste (143–150); 3.2 Additive Fertigung (151–155), 3.2.1 Materialextrusion (156–183, Checkliste 182–183)
- **4 Umformgerechte Gestaltung** (184–224): Einteilung (185–187), 4.1 biegegerecht: Theorie (189–192), Fehlerarten und Regeln (193–215), Zuschnitt (216–220), Toleranzen (221), Checkliste (222–224)
- **5, 6, 7:** fehlen

### 2.5 3D-Druck-Zusatzunterlagen
- **GV:** vier Beispiele: Montagehilfe (3–5, 22), dichte Steckerbox (6–8), Ausschleusbehälter (9–11), Kabelhalter (12–14); wann Druck lohnt (15), drei Fragen (16), Regeln (17), Grenzen (18), Werkstoffe (21).
- **EN:** Versuchsdrucker (5), Prüfkörper nach VDI 3405 Blatt 3.2 (6–19), Ergebnisse (20), allgemeine Regeln (21–24), Regeln je Verfahren (25–39), Vergleichstabelle (40).
- **ART:** Ausblick (→ 4.4).

### 2.6 Projektaufgabe: 3D-druckgerechter Halter (AZ + HE)
- **AZ:** Nur die Schnittstellen sind gegeben: vier Gewindehülsen in einem rechteckigen Lochbild, das untere Paar nahe der Unterkante; eine Nabe mit Innengewinde und runder Sperrzone; ein Bauraum mit begrenzter Tiefe [AZ Bl. 1]. Blatt 2: Isometrie [AZ Bl. 2]. Die Maße stehen nur in der Zeichnung und kommen nicht ins Repo.
- **Fragen** (aus den Antworten erschlossen): 1 Einbau, 2 Ansichten, 3 Isometrie, 4 Lage auf dem Druckbett.
- **HE:** Rahmen aus Holmen von 6 mm (15 Bahnen à 0,4 mm), so tief wie die Hülsen, Kehlen R2, Fase 0,5 × 45° an der Bettseite, PETG (alternativ PA6-CF); Gewinde erst nach dem Druck: Kernlöcher der Hülsen bohren, Nabe auf das Kernloch ihres Feingewindes aufbohren, dann Gewinde schneiden [HE Bl. 1]. Kraft F vor der Wand, oben Zug, unten Druck; Rückseite auf dem Bett, F in der Schichtebene; Nabe als Tropfenform mit 45°-Spitze, Brücke knapp unter 10 mm, Bohrung etwas kleiner gedruckt [HE Bl. 3]. Düse 0,4 mm, Schicht 0,2 mm, 4 Wandlinien, 40 % Gyroid, keine Stützen [HE Bl. 4].
- **Abgleich:** Kernloch = Nenn-Ø − Steigung (aus dem Gedächtnis; Regelgewinde siehe W6), so auch im Entwurf; Holm 15 · 0,4 = 6,0 mm (geprüft: nachgerechnet). Brücke unter 10 mm [FGK 163]; Tropfenform wie EN 22; Fase wie GV 17; Kraft in der Schichtebene wie FGK 167. Schicht = 50 % der Düse, im Bereich 20–75 % [FGK 177] (geprüft: nachgerechnet). Infill 40 % [HE Bl. 4] liegt unter 50 % für Verschraubungen [FGK 168] → 12.

## 3 Begriffe und Formelzeichen
Zeichen wie im Skript, Einheit in Klammern.

### 3.1 Kosten und Wirtschaftlichkeit

| Begriff / Zeichen | Bedeutung | Fundstelle |
|---|---|---|
| FM, MGK, MK; FL, FGK, FK | Material: Fertigungsmaterial, Gemeinkosten, Summe; Fertigung: Löhne, Gemeinkosten, Fertigungskosten | GL 11 |
| SEK, HK, EKK, VwGK, VtGK, SK | Sondereinzel-, Herstell-, Entwicklungs-/Konstruktions-, Verwaltungs-, Vertriebskosten; Selbstkosten = Summe (Zuschlagskalkulation) | GL 11 |
| T_N, T_G | Nutzungszeit = Hilfs- + Leerlauf- + Lastlaufzeit (T_HZ, T_LE, T_LA); Gesamtzeit inkl. Instandhaltung T_IH und Ruhe T_RU (h) | GL 12 |
| K_1 … K_5, K_MH | Abschreibung, Zinsen, Raum, Energie, Instandhaltung (€); Maschinenstundensatz = Summe / T_N (€/h) | GL 12 |
| kalk. Zins | auf den mittleren Anlagenwert (50 %) | GL 13 |
| x, x_BE, p, U, K_fix, K̃_var | Stückzahl, Break-even-Menge, Preis (€/Stück), Erlös (€), Fixkosten (€), variable Kosten je Stück (€/Stück) | GL 14 |
| S_G; FK_1, FK_2; VK_1, VK_2; FE | Grenzstückzahl (FE/Jahr); Fixkosten (€/Jahr) und variable Kosten (€/FE) der Alternativen; Fertigungseinheit | GL 16–17 |
| ΔG; R, G, KE; AZ, RF | Gewinndifferenz; Rentabilität (%), Gewinn, Kapitaleinsatz (€); Amortisationszeit (Jahre), Rückfluss (€/Jahr) | GL 18–19 |
| Kostenfestlegung, -verursachung | wo Kosten entschieden werden bzw. anfallen | FGK 18 |
| Einmal-, wiederkehrende, Rüstkosten | einmal (Modell), je Teil, je Los | FGK 19, 37 |
| Target Costing | Zielkosten vom Marktpreis her | FGK 33 |
| Rz, Ra, Rt | Rauheitskennwerte (µm) | FGK 39–42 |

Doppelt belegt: FK = Fertigungskosten (GL 11) und Fixkosten (GL 16–17); K_1 = Abschreibung (GL 12) und Kosten Alternative 1 (GL 18).

### 3.2 DIN 8580 und Gestaltung allgemein

| Begriff | Bedeutung | Fundstelle |
|---|---|---|
| Hauptgruppe, Gruppe, Untergruppe | Ordnung mit 1, 2 oder 3 Stellen | GL 24 |
| Zusammenhalt | Ordnungskriterium: schaffen, beibehalten, vermindern, vermehren | GL 23, FGK 15 |
| formativ, subtraktiv, additiv | mit Form, durch Wegnehmen, durch Aufbauen | UF 56, FGK 153 |
| Gerechtigkeiten | Anforderungen an eine Konstruktion (14 genannt) | FGK 20 |
| fertigungs-, kosten-, werkstoffgerecht | Verfahren fertigt das Teil problemlos; damit zugleich kosten- und werkstoffgerecht | FGK 22 |
| langer, kurzer Regelkreis | Kostenrückmeldung nach bzw. während der Konstruktion | FGK 30 |
| LCA, Abfallhierarchie | Ökobilanz über das Produktleben; vermeiden vor wiederverwenden vor recyceln vor verbrennen vor deponieren | FGK 47–48 |

### 3.3 Gießen

| Begriff / Zeichen | Bedeutung | Fundstelle |
|---|---|---|
| Formateguss, Formguss | Halbzeuge bzw. Formteile gießen | UF 13 |
| verlorene Form / Dauerform; verlorenes Modell / Dauermodell | Form bzw. Modell geht verloren oder wird vielfach genutzt | UF 17–18 |
| Kern, Kernmarke, Kernlager, Kernversatz | Sandkörper für Innenformen; Zapfen zum Lagern; Auflage; Verschiebung durch Auftrieb | UF 22, 28, FGK 78 |
| Losteil | loses Modellteil für Hinterschneidungen | FGK 86 |
| Cold-Box, Hot-Box, Kalt-Harz | Kern härtet durch Katalysatornebel, Wärme bzw. das Bindemittel | UF 28 |
| Gusstechnik | Einguss, Fallrohr, Lauf, Anschnitt, Speiser (Steiger = offen, oben) | UF 22, FGK 91, 100 |
| Modellzugaben | Bearbeitungszugabe, Formschräge, Schwindmaß (%) | UF 24, 27 |
| T, H, W | Formschräge (mm), Flächenhöhe (mm), Innenmaß (mm) | UF 26, FGK 80 |
| A_Fallrohr, A_Lauf, ΣA_Anschnitte | Querschnitte im Eingusssystem | FGK 91 |
| Schwindungsphasen | flüssig, beim Erstarren, fest | FGK 102 |
| Erstarrungspunkt, -bereich | reine Metalle und Eutektika erstarren bei einer Temperatur (aus dem Gedächtnis); FGK 102 sagt bei Eutektika „Bereich" → 11 | FGK 102 |
| Lunker, gelenkte Erstarrung | Schwindungshohlraum; Erstarrung zum Speiser hin | FGK 103, 107 |
| k_H,i | Heuversfaktor = A_(i+1) / A_i, Flächenverhältnis benachbarter Kreise zum Speiser hin (–) | FGK 108 |
| s, s_R, r; l_1, e_1, R_a, R_i | Wand, Rippe, Abrundungsradius; Übergangslänge, Absatz, Radien am Übergang (mm) | FGK 96, 110, 114 |
| s_1 … s_6, b_1, b_2, d_S, l | Gehäuse: Wände, Flansch, Fuß, Rippe, Schraube, größte lichte Länge (mm) | FGK 97–98 |
| Sandkanteneffekt | umschlossene Sandpartie überhitzt → Porosität | FGK 118 |
| Standzeit, Ausbringung | Abgüsse je Kokille; Verhältnis Aufguss- zu Abgussmasse | UF 42 hs |
| DCTG, DCT; GCTG; RMAG, RMA | Längentoleranzgrad (1–16) und Gesamttoleranz (mm); Form/Lage (2–8); Zugabengrad (A–K) und Zugabe (mm) | FGK 140–142 |
| G, EN-GJL, -GJS, -GJM, G-Al | Stahlguss, Gusseisen lamellar, globular, Temperguss, Aluguss | FGK 95 |

### 3.4 Pulvermetallurgie und additive Fertigung

| Begriff / Zeichen | Bedeutung | Fundstelle |
|---|---|---|
| Grünling | gepresster, ungesinterter Körper | UF 100 |
| T_Sinter, T_Schmelz | Sinter- und Schmelztemperatur, Einheit nicht angegeben | UF 101 |
| BJT, DED, MEX, MJT, PBF, VPP | Prozesskategorien nach DIN EN ISO/ASTM 52900 (→ 4.4) | UF 55, FGK 152 |
| STL, Slicing, G-Code | Dreiecksnetz; Zerlegen in Schichten; Maschinenbefehle | UF 59–60 |
| Überhang, Brücke, Auskragung | schräge Fläche; Steg zwischen zwei Auflagen; frei vorstehender Steg | FGK 162–163 |
| Infill, Anisotropie | Füllung (%, Muster); richtungsabhängige Festigkeit | FGK 158, 168 |
| D, h, t | Düsendurchmesser (mm), Schichtdicke (mm), Druckzeit | FGK 177 |
| Downskin | nach unten zeigende Fläche | EN 26 |
| Zugdreieck, Raft, Elefantenfuß | 45°-Übergang statt Radius; Unterbau; verbreiterte unterste Schicht | EN 21–23, GV 17 |

### 3.5 Blech

| Zeichen | Bedeutung | Fundstelle |
|---|---|---|
| s_0, b | Blechdicke, Blechbreite (mm) | FGK 189 |
| r_i, r_m, r_a | Innen-, Mittel-, Außenradius (mm) | FGK 189 |
| r_i,min, c | kleinster Innenradius (mm), Mindestrundungsfaktor (–) | FGK 195–196 |
| k_R, α_1, α_2, r_i,1, r_i,2 | Rückfederungsfaktor (–); Winkel vor/nach Rückfederung (°); Radius am Werkzeug/Werkstück (mm) | FGK 200–202 |
| R_e, E, n | Streckgrenze, E-Modul, Verfestigungsexponent | FGK 203 |
| y_min, b_min, x | kleinste Stufenhöhe, Schenkellänge, Lochabstand zur Biegung (mm) | FGK 205–213 |
| L, a, b, c, n, v | gestreckte Länge, Schenkel außen inkl. Dicke (mm), Zahl der Biegungen, Ausgleichswert (mm) | FGK 217–219 |

Doppelt belegt: n (Verfestigung FGK 203 / Biegestellen FGK 218), b (Breite FGK 189 / Schenkel FGK 206, 217), c (Faktor FGK 196 / Schenkel FGK 217).

## 4 Verfahren

### 4.1 Einteilung nach DIN 8580
Beide LV ordnen nach DIN 8580. Die Ausgabe wird uneinheitlich genannt: 2020-01 (GL 21), 2020 (FGK 14, 64), 2022-12 (UF 4, FGK 185) → 11.

| Nr. | Hauptgruppe | Prinzip | Zusammenhalt |
|---|---|---|---|
| 1 | Urformen | formloser Stoff wird fester Körper | schaffen |
| 2 | Umformen | Form bleibend ändern, Masse bleibt | beibehalten |
| 3 | Trennen | Stoff abtrennen | vermindern |
| 4 | Fügen | Teile verbinden | vermehren |
| 5 | Beschichten | haftende Schicht auftragen | vermehren |
| 6 | Stoffeigenschaften ändern | z. B. Härten | kein Eintrag |

Fundstelle der Tabelle: GL 23, FGK 15.
- **Ordnungsschema** (GL 24): 3 Trennen → 3.3 Spanen mit geometrisch unbestimmter Schneide → Honen (DIN 8589-14). Gruppen aller Hauptgruppen: GL 26–31; Urformen 1.1–1.10 mit 1.10 additive Fertigung (UF 55, FGK 64), 1.7 fehlt im Bild, 1.10.6 leer.
- **Reihenfolge ≠ Nummer:** Welle: Gießen → Schmieden → Drehen, Fräsen → Härten → Schleifen → Einfetten → Montieren (GL 25).
- **Stückzahl:** Zahnrad bei steigender Menge erst spanend, dann geschmiedet, dann präzisionsgeschmiedet (GL 7). Additive Stückkosten fast konstant, formative bei Großserie am niedrigsten (UF 57, FGK 155).

### 4.2 Gießverfahren
Verfahrensbaum: verlorene Form mit Dauermodell (Hand-, Maschinen-, Maskenformen), verlorene Form mit verlorenem Modell (Fein-, Vollformguss), Dauerform (Kokillen-, Niederdruck-, Druck-, Schleuderguss) (UF 17–18, FGK 66). Ablauf: Konstruktion → Modell, Kern → Form → Abguss → Entformen → Nachbearbeitung (FGK 67). Zeichnungskette: Konstruktions- → Rohteil- (mit Zugaben, Schrägen) → Modellplanungszeichnung → Modellaufriss 1:1 mit Schwindmaß [UF 25].

| Verfahren | Prinzip | Werkstoffe, Teile | Kennwerte | + / – |
|---|---|---|---|---|
| Sandguss Handformen (UF 19–29) | Dauermodell in Ober-/Unterkasten einformen, Kerne einlegen, Form nach dem Guss zerstören | alle Metalle außer Ti (UF 19); Einzelteile, Pumpengehäuse | Wand 4–6 mm [UF 19 hs], 3–5 mm [FGK 94]; Toleranzfeld 7–18 mm bei 500 mm [UF 35]; Ra 12,5 … ≥ 50 µm [FGK 41]; Formstoff 85–98 % Sand, 2–10 % Binder, 80–90 % wiederverwendbar [UF 29] | + jede Größe; – grob, Handarbeit |
| Maschinenformen (UF 30–31) | Füllen, Verdichten, Ausheben automatisch, auch kastenlos | Serien; Kolbenringe | bis mehrere t; 2,6–10 mm Toleranzfeld [UF 35] | + produktiv |
| Maskenformen (UF 32–34) | Harzsand auf beheizter Metallplatte, Maske härten, Hälften kleben | mittlere bis große Serien; Armaturen | ca. 250 °C [UF 33 hs], 450 °C [UF 33]; bis ca. 150 kg, 2,6–10 mm [UF 35] | + genau; – erst ab höherer Stückzahl |
| Feingießen (UF 37–38) | Wachsmodelle zur Traube, Keramikschale aufbauen, ausschmelzen, brennen, gießen | alle Metalle, v. a. Stahl, Al, Ti, Ni-Legierungen; Laufräder | Wand 1–2,5 mm [UF 37 hs]; bis 200 kg [UF 37]; Ra 1,6 … 4 µm [FGK 41] | + sehr genau, Hinterschneidungen; – viele Schritte |
| Vollformgießen (UF 39–40) | Schaummodell schlichten, in Sand einrütteln, Schmelze vergast es | fast nur Al, Fe; Großteile, Ansaugkrümmer | Wand 3–6 mm [UF 39 hs]; Trocknung 60 °C [UF 40 hs] | + komplexe Großteile; – nur wenn nichts anderes passt |
| Kokillengießen (UF 42–47) | Schmelze fließt durch Schwerkraft in Stahlform; Voll-, Gemischt-, Halbkokille | v. a. NE; Zylinderkopf | Wand 3–5 mm [UF 42 hs]; bis 100 kg [UF 42]; Standzeit Fe 5000 bis Zn > 250 000 Abgüsse [UF 42] | + maßgenau, produktiv; – Hinterschneidung nur mit Sandkern |
| Niederdruckgießen (UF 48) | Gas drückt Schmelze von unten in die Kokille | Al; Felgen | 0,2–0,4 bar [UF 48]; bis 50 kg [UF 42] | + lunkerarm, feinkörnig |
| Druckgießen (UF 49–52) | Kolben presst Schmelze schnell in Stahlform, Nachdruck; Warm- (nur Zn, Mg) oder Kaltkammer | Al, Zn, Mg; Motorblock | Wand ≥ 1 mm [UF 49 hs], 0,8–3 mm [FGK 94]; bis 50 kg [UF 49]; ab > 3000 Stück [UF 49 hs]; ca. 100 m/s [UF 49 hs]; 400–800 bar [UF 50 hs]; Ra 0,8 … 25 µm [FGK 41] | + schnell, genau, fest; – teure Form |
| Schleudergießen (UF 53–54) | drehende Form, Fliehkraft formt innen, Erstarrung außen → innen | Gusseisen, Schwermetall, Stahl eingeschränkt; Rohre, Buchsen | – | + dicht, lunkerfrei; – nur rotationssymmetrisch |
| Stranggießen (UF 11–12) | Strang erstarrt in offener, gekühlter Kokille, wird abgezogen und getrennt | Stahl, Al, Cu, Gusseisen; Brammen, Knüppel | Bramme bis 2000 × 400 mm [UF 12]; ca. 40 m [UF 11 hs] | + hohe Ausbringung, wenig Energie |

Ra aus dem Diagramm FGK 41 abgelesen. Mindestwanddicken UF (Mitschrift) und FGK 94 weichen ab → 11.

### 4.3 Pulvermetallurgie (UF 94–101)
- Gruppe 1.4, Untergruppe 1.4.1 Pressen (UF 94).
- Kette: Pulver herstellen (Oxide reduzieren, elektrolytisch, Schmelze mit Wasser, Inertgas oder Plasma zerstäuben; UF 99) → mischen (mit Gleitmittel) → axial in der Matrize zum Grünling pressen (UF 100) → sintern im Schutzgas: Stufe 1 ca. 500 °C, Gleitmittel brennt aus; Stufe 2 `T_Sinter ≈ 0,75 · T_Schmelz` [UF 101], Diffusion, Schwindung → nachbehandeln (in den Unterlagen nicht enthalten; Kästen UF 97 leer).
- Einsatz: hochschmelzende Metalle, gewollte Porosität (Filter), Gleitlager, endkonturnah; ca. 1–2500 g, Großserie ab ca. 5000 Stück [UF 95 hs].
- Grenzen: kleine Serien (teure Werkzeuge), einfache Teile (Pulver teuer), Hinterschneidungen und Höhe/Durchmesser begrenzt, dichte Teile (UF 96).
- Gestaltungsregeln: In den vorliegenden Unterlagen nicht enthalten.

### 4.4 Additive Fertigung
Ablauf: CAD → STL → Slicer (Schicht, Lage, Stützen, G-Code) → Druck → Entnahme → Nacharbeit (UF 59–60). Allgemein: + kein Werkzeug, freie Form; – schwächer, rauer, ungenauer; für Prototypen und Kleinserien (UF 57–58). Kosten folgen der Druckzeit, also dem Material (FGK 154).

| Kategorie | Prinzip | Werkstoffe | + / – | Kennwerte |
|---|---|---|---|---|
| BJT 1.10.1 (UF 68–69) | Binder auf Pulverbett | Sand, Kunststoff; Metall, Keramik mehrstufig | + ohne Stützen, kein Verzug; – schwächer als PBF; Sandformen | ±0,2 mm, Sand ±0,3 mm [UF 69 hs] |
| DED 1.10.2 (UF 61) | Draht/Pulver aus Düse, Laser oder Lichtbogen schmilzt | Metalle | keine Detailfolie | nicht enthalten |
| MEX 1.10.3: FFF/FDM (UF 70–76) | Filament in Düse schmelzen, Strang ablegen | PLA, ABS, PETG, PA 12, PC bis PEEK, PEI (FGK 159) | + günstig; – anisotrop, Verzug, Stützen | Schicht 50–400 µm [FGK 177]; UF 74 leer; ±0,15 % (mind. ±0,2 mm) [EN 32] bzw. ±0,5 % (mind. ±0,5 mm) [EN 40] |
| MJT 1.10.4, Polyjet (UF 77–81) | Tropfen setzen, sofort UV-härten | Photopolymer, 30–60 °C [UF 77 hs] | + bunt, glatt, Multimaterial; – altert durch UV, Wasser, Wärme | Schicht ≥ 16 µm [UF 78 hs], ±0,1 mm [UF 79 hs] |
| PBF 1.10.5: SLS, MJF (UF 82–86, EN 33–37) | Pulverbett, Laser bzw. Flüssigkeit + Lampen | PA | + ohne Stützen, isotrop; – körnig, nimmt Wasser auf | Schicht 0,1 mm [UF 82 hs]; ±0,3 % (mind. ±0,3 mm) [UF 84 hs]; ca. 50 % Pulver wiederverwendbar [UF 82] |
| PBF Metall: SLM, EBM (EN 25–28) | Laser bzw. Elektronenstrahl im Vakuum | Metalle | + belastbar; – Stützen ab Downskin ≤ 45° [EN 26] | SLM ±0,2 % [EN 26], EBM ±0,3 … ±0,5 mm [EN 28] |
| 1.10.6 | leer (UF 55, FGK 64) | | | |
| VPP 1.10.7: SLA, DLP (UF 87–92) | UV härtet Harz, SLA punktweise, DLP flächig; Bottom-Up oder Top-Down | Photopolymer | + genau, glatt; – Harz teuer (EN 29), Stützen zwingend | Schicht 25–100 µm [UF 88 hs]; ±0,5 % (mind. ±0,15 mm) [UF 90 hs] |

„± p % (mind. ± T_min)" lese ich als `T(L) = max(p · L; T_min)` (eigene Deutung; T Toleranz, T_min Mindestwert, L Nennmaß, alle in mm; p Prozentsatz): Die Prozentangabe greift bei SLS ab 100 mm, bei SLA ab 30 mm (geprüft: nachgerechnet).

**Ausblick** (ART, Herstellerangaben): Anlagen mit Wechselköpfen, die drucken, bestücken und Draht einbetten (WEAM); 4D-Druck (Form entsteht nach dem Druck); eingedruckte Leiter statt Kabelbäumen; Kupferdruck mit induktiv beheizter Düse (Wände um 1 mm [ART]); SEAM, Schneckenextrusion aus Granulat (laut Artikel 8-mal schneller, bis 7 kg/h [ART]); modulares Lasersintern.

### 4.5 Umformen und Blech (FGK 184–224)
- Nach Beanspruchung (DIN 8582 ff.): 2.1 Druck-, 2.2 Zugdruck- (Tiefziehen), 2.3 Zug-, 2.4 Biege- (DIN 8586), 2.5 Schubumformen (FGK 185, GL 27). Nach Rohteil: Massivumformung (Schmieden, Fließpressen) und Blechumformung (Biegen, Tiefziehen) (FGK 186).
- Prozesskette Blech: Tafel → Trennen (Scheren, Lasern) → Zuschnitt → Biegen → Fügen → Baugruppe (FGK 187).
- Biegetheorie: innen Stauchung, außen Dehnung; gilt mit konstanter Dicke nur für r_i/s ≥ 50, darunter bis 20 % Dickenabnahme [FGK 191]. Walzbleche sind anisotrop (FGK 192). Rückfederung steigt mit Streckgrenze und Verfestigung, sinkt mit dem E-Modul (FGK 203). Gesenkbiegen erlaubt kürzere Schenkel als Freibiegen (FGK 207).
- Gastvortrag Werkzeugmaschinenhersteller: Blechteile um rund ein Drittel bis knapp die Hälfte billiger, weil Lasern, Biegen, Gewindeformen und Laserschweißen Einzelteile ersetzen [FGK 8].
- In den vorliegenden Unterlagen nicht enthalten: LV-Kapitel Umformen, tiefzieh- und schmiedegerechte Gestaltung.

## 5 Fertigungsgerechtes Gestalten
Zeichen und Einheiten der Formeln: Abschnitt 3.

### 5.1 Allgemeine Grundsätze (FGK Kap. 2)

| Regel | Grund | Fundstelle |
|---|---|---|
| Kosten früh mitdenken, kurzer Regelkreis mit AV und Kalkulation | Konstruktion legt ca. 70 % der Kosten fest, verursacht ca. 6 % | FGK 18, 30 |
| Bei hoher Stückzahl mehr Konstruktionsaufwand | Fertigungskosten fallen je Teil wieder an | FGK 19 |
| Zielkosten vom Marktpreis her festlegen, nicht vom Aufwand (Target Costing) | Kostenziel gehört in die Anforderungsliste | FGK 33 |
| Auf Werkstoff abstimmen, einfach, keine unnötige Präzision, vereinheitlichen | einfach = weitgehend fertigungsgerecht | FGK 25 |
| Kleine Teile: größere Lose, Gleichteile; große Teile: Material sparen | Rüstkosten bzw. Material dominieren | FGK 37–38 |
| Weniger Teile, kürzere Nähte, günstigere Maschine | Lagerbock: Herstellkosten um gut 40 % gesenkt | FGK 34–36 |
| Toleranzen so grob wie möglich, knapp vor dem Kostensprung | feiner = Zusatzarbeitsgang | FGK 40 |
| Langloch statt zweiter Bohrung | gleicht Abstandsfehler bei der Montage aus | FGK 40 |
| Feine Maße nicht vor dem Vergüten | Verzug → Nachdrehen | FGK 39 |
| Rauheit nicht feiner als nötig, Diagramm nutzen | Rauheit hängt am Verfahren | FGK 41–42 |
| Langlebig, reparierbar, sortenrein, lösbar, modular | Nachhaltigkeit, Recycling | FGK 50–52 |
| Checkliste in 4 Phasen | nichts vergessen | FGK 59–62 |

### 5.2 Gießgerecht

| Regel | Grund | Fundstelle |
|---|---|---|
| **Form:** einfache Formen, ebene Flächen, gleiche Radien | Modell billiger | FGK 71–73 |
| Hohlräume und Hinterschneidungen vermeiden | jeder Kern kostet | FGK 74–75 |
| Kerne einfach, rund, flach auflegbar, beidseitig gelagert, ohne Kernstützen | Trocknung; Auftrieb verschiebt den Kern | FGK 76–78 |
| Kern muss durch die Öffnung passen | Einbau | FGK 79 |
| Formschräge in die Zeichnung: Sandguss > 2°, besser DIN EN 12890 (mm); niedrige Wand → größerer Winkel | Modell muss aus dem Sand | FGK 80, 82 |
| Schräge so legen, dass Bearbeitungszugabe bleibt | Material für die Bearbeitung | FGK 81 |
| Wenige, ebene Teilungen; keine Rundung in der Teilung; Formelement in einer Formhälfte | Grat, Versatz | FGK 83–85 |
| Losteile vermeiden oder ausziehbar | Hinterschneidung | FGK 86 |
| Zugaben einplanen: Bearbeitung, Schräge, Schwindmaß (z. B. Stahlguss 2,0 %) | Teil schwindet und wird bearbeitet | UF 24–27 |
| **Füllen:** Eingusssystem druckbeaufschlagt `A_Fallrohr > A_Lauf > ΣA_Anschnitte`, sonst `A_Fallrohr < A_Lauf ≤ ΣA_Anschnitte` | Lage der engsten Stelle | FGK 91 |
| Von unten füllen, keine scharfen Querschnittssprünge | Wirbel → Oxide, Luft | FGK 92–93 |
| Mindestwand: Sand 3–5, Kokille 3–5, Druckguss 0,8–3 mm | Formfüllung | FGK 94 |
| Übergang lang: `l_1 = (1,5 … 2) · (s_1 + s_2)` (l_1 Übergangslänge, s_1, s_2 Wanddicken in mm) | ruhige Strömung, Spannungen | FGK 96 |
| Große waagrechte Flächen schräg | Gas, Schlacke → Einbrüche | FGK 99 |
| Speiser groß genug, oben | speist nach, nimmt Schlacke auf | FGK 100 |
| **Erstarren:** gleichmäßige Wände, Radien statt Ecken | Kristallfronten → Schwachstelle | FGK 106 |
| Wände nicht dicker als nötig | dick = grobkörnig, weniger fest | FGK 105 |
| Querschnitte zum Speiser wachsen lassen (Heuvers-Kreise, k_H 1,0 … 1,5) | Lunker in den Speiser | FGK 107–109 |
| Rippe `s_R ≤ 0,7 · s` (s_R Rippe, s Wand in mm) oder Wand einziehen | Knoten → Lunker; zu dünn → Risse | FGK 110 |
| Spitze Winkel und Rippenkreuze auflösen | Materialanhäufung | FGK 111–112 |
| Abrundungsradius `r ≤ s/3` | großer Radius = Anhäufung | FGK 114 |
| Augen nicht vollgießen, Rippen statt Aufdickung | Lunker | FGK 115–117 |
| Enge Sandpartien vermeiden | Sandkanteneffekt | FGK 118 |
| **Risse:** Querschnitte angleichen, sonst spannungsarm glühen | ungleiche Abkühlung → Spannung | FGK 119–122 |
| Ungerade, gekröpfte Speichen | Grund nicht auf Folie; vermutlich Nachgeben (eigene Deutung) | FGK 123 |
| Rippen an Augen, Sandballen abschrägen | Kern und Sand behindern Schwindung | FGK 124 |
| **Entformen:** Dauerform Schräge > 1:100 (≈ 0,57°, geprüft: nachgerechnet) | Teil muss aus der Form | FGK 126 |
| Kernsand muss auslaufen, Sollbruchstellen, Grat zugänglich | Putzaufwand | FGK 127–128 |
| **Nacharbeit:** Pass- und Gleitflächen spanen, immer Bearbeitungszugabe | Guss zu rau, ungenau | FGK 130–131 |
| Spannansätze angießen | Teil ohne Planflächen spannbar | FGK 132 |
| Bearbeitungsflächen absetzen, klein halten, zusammenfassen | weniger Arbeit, Verschleiß | FGK 133–135 |
| Eine Ebene, ein Niveau | kein Umspannen | FGK 136 |
| Rohfläche senkrecht zur Bohrung | Bohrer verläuft | FGK 137 |
| Auslaufecken | Werkzeug kommt in die Ecke | FGK 138 |

**Toleranzen:** Allgemeintoleranz nach DIN EN ISO 8062-3 in die Zeichnung, z. B. „DCTG 8 – GCTG5" [FGK 140]; gilt nur fertiggegossen. DCT ist die Gesamttoleranz, Abmaß ±DCT/2: eigenes Beispiel 35 mm in DCTG 8 → 1,3 mm → ±0,65 mm (Tabelle [FGK 141]; geprüft: nachgerechnet). RMA nach dem größten Maß nach Endbearbeitung (FGK 142). Checkliste: FGK 143–150.

### 5.3 3D-druckgerecht

**Materialextrusion (FGK)**

| Regel | Grund | Fundstelle |
|---|---|---|
| Wenig Material | Druckzeit = Kosten | FGK 154 |
| Überhang ≥ 45° gegen die Waagerechte, Brücke ≤ 10 mm, Auskragung ≤ 3 mm; erst vermeiden, dann drehen, zuletzt stützen | Strang hängt durch | FGK 162–165 |
| Kraft in der Schichtebene | Schichten haften schwächer, Nuten kerben | FGK 158, 167 |
| Infill 20 % üblich, 50 % Verschraubung, 75 % hoch belastet | Zeit, Material | FGK 168 |
| Loch Ø ≥ 2 mm, aufbohren; Sackloch senkrecht | senkrechte Löcher zu klein, waagrechte hängen durch | FGK 170–171 |
| Spalt ≥ 0,5 mm, Pin Ø ≥ 3 mm | Maßfehler, Bruch | FGK 172 |
| Einlegemuttern (DIN 557) statt gedruckter Gewinde | gedruckte Gewinde schwach | FGK 173 |
| Wand ≥ 0,8 mm als Vielfaches der Düse (meist 0,4 mm); Details ≥ 2 mm; Prägung > 0,6 mm breit, > 2 mm hoch | ganze Bahnen | FGK 174–176 |
| Schicht 50–400 µm bzw. 20–75 % von D; dünner = glatter, aber t steigt etwa mit 1/h (geprüft: nachgerechnet an der Testreihe) | Genauigkeit gegen Zeit | FGK 177 |
| Platte gut anbinden und heizen | Verzug | UF 73 |
| Spiel oder Nacharbeit vorsehen | keine Toleranznorm für 3D-Druck | FGK 181 |
| Checkliste mit 9 Punkten | Kontrolle | FGK 182–183 |

**Ergänzungen aus GV und EN**

| Regel | Grund | Fundstelle |
|---|---|---|
| Unterkante zum Bett mit 45°-Fase, innen Radien | kein Überhang, kein Elefantenfuß; Kerbwirkung | GV 17 |
| Bewegte Teile mit Spiel (Schwalbenschwanz 0,2 mm, angeschrägt) | FDM liefert keine Passungen | GV 10, 17 |
| Messen durch Anschlag ersetzen | Ausrichten ca. 10 statt 60 min | GV 3–5 |
| O-Ring-Nut nach Verpressung auslegen (3-mm-Ring, Nut 2,5 mm) | Dichtheit | GV 7 |
| Große Teile teilen; PA trocknen; Einsatzort prüfen | Bauraum, Feuchte, Wärme | GV 9, 17 |
| Grenzen: große Serien, enge Toleranzen, Dauerlast | dort andere Verfahren | GV 18 |
| Zugdreiecke statt Radius | Spannungsspitze | EN 21 |
| Waagrechte Bohrung als Tropfen, Spitze oben | ohne Stütze | EN 22 |
| Bauhöhe klein, Auslassöffnungen bei Hohlräumen | Bauzeit, Pulver/Harz entfernen | EN 26–39 |
| Grenzwerte je Drucker mit Prüfkörpern ermitteln (Versuch: Brücke 11 mm, Spalt 0,2 mm) | jeder Drucker anders | EN 5–20 |

Zahlen je Verfahren (Mindestwerte in mm; – = nicht genannt):

| Merkmal | FDM [EN 32] | SLA [EN 30] | SLS [EN 34] | MJF [EN 37] | SLM [EN 26] |
|---|---|---|---|---|---|
| Wand frei / gestützt | 1 / 0,4 | 1 / 0,4 | 1 / 0,3 | 1 / 0,5 | 1 |
| kleinstes Loch | 2 | 0,5 | 1 | 1 | 3 |
| Stützen ab Downskin | ≤ 45° | ≤ 30° | keine | keine | ≤ 45° |
| Spalt bewegliche Teile | 0,4 | meist nicht | 0,5–0,6 | 0,5 | meist nicht |
| Genauigkeit | ±0,15 % (mind. 0,2) | – | ±0,15 % (mind. 0,2) | – | ±0,2 % |

EN 40 nennt teils andere Werte (z. B. FDM-Wand 0,8 mm [EN 40]) → 11.

### 5.4 Umform- und biegegerecht (FGK 193–224)
Fehlerarten (FGK 194): Riss, Biegewinkelfehler, Radiusfehler, Oberflächenschaden, Maßfehler am Schenkel, Maßfehler in der Breite, Aufwölbung.

| Regel | Grund | Fundstelle |
|---|---|---|
| Wenige, einfache Biegungen | billiger, weniger Fehler | FGK 193 |
| `r_i ≥ r_i,min = c · s_0`, längs zur Walzrichtung ca. 0,5 · s_0 mehr (z. B. Stahlblech c = 0,6) | sonst Risse außen | FGK 195–196 |
| Scharfe Kante nur warm oder eingekerbt (Kerbtiefe 0,3–0,5 · s) | Rissneigung | FGK 197 |
| Kein Absatz an der Biegekante | Riss an den Ecken | FGK 198 |
| Gerollt: `r_i,min > 1,5 · s_0` (Text sagt Durchmesser → 11) | Riss | FGK 199 |
| Rückfederung vorhalten: `k_R = α_2 / α_1 < 1` aus Tabelle über r_i,2/s_0, Werkzeug mit kleinerem Radius | Blech federt zurück | FGK 200–202 |
| Platz zum Überbiegen | Lasche stößt an | FGK 204 |
| Stufe `y_min = 1,2 · s_0` | Rückfederung | FGK 205 |
| Schenkel `b_min ≈ 4 · r_i`, kürzer nur gesenkgebogen | muss aufliegen | FGK 206–207 |
| Vorhandene Werkzeuge, Kollision prüfen | Winkelfehler, Kratzer | FGK 208 |
| Biegekante senkrecht zur Kontur, Ecken freischneiden, keine spitzen Enden | Maßfehler, Quetschen | FGK 209–211 |
| Ein Schenkel grob toleriert (±1,0 statt ±0,2) | Fehler summieren sich | FGK 212 |
| Loch `x ≥ r_i + 1,5 · s_0` von der Biegung; sonst nach dem Biegen bohren | Loch verzieht sich | FGK 213–214 |
| Biegewulst: Radius größer, absetzen, in Zeichnung vermerken | seitliche Auswölbung | FGK 215, 223 |
| Kompakte Abwicklung, Walzrichtung, Tafelgröße beachten | Verschnitt, Anisotropie | FGK 216, 220 |
| Zuschnitt `L = a + b + c + … − n · v` (v für 90° aus Tabelle) | Biegezone wird gereckt | FGK 217–219 |
| Winkeltoleranz DIN 6935: ±2° bis ±1° je kürzerem Schenkel | Allgemeintoleranz | FGK 221 |

Checkliste: FGK 222–224.

### 5.5 Nicht enthalten
- **Zerspanungsgerecht (FGK Kap. 5):** In den vorliegenden Unterlagen nicht enthalten. Randbezüge: Gussbearbeitung (FGK 130–138), Rauheit (FGK 42), Toleranzen (FGK 39–40).
- **Füge- und schweißgerecht (FGK Kap. 6):** In den vorliegenden Unterlagen nicht enthalten. Randbezüge: Lagerbock (FGK 34–36), Hebelvarianten (FGK 17), lösbare Verbindungen (FGK 52), Einlegemuttern (FGK 173).
- Beschichtungs-, tiefzieh-, schmiede-, PM- und spritzgussgerecht: In den vorliegenden Unterlagen nicht enthalten.

## 6 Rechenaufgaben

Formel ohne Zusatz = steht so in der Unterlage; „abgeleitet“ = folgt direkt aus Bild oder Tabelle; „Ergänzung“ = nicht in den Unterlagen. Eigene Beispielzahlen sind frei gewählt; alle Beispiele mit Python nachgerechnet.

### 6.1 Kosten und Wirtschaftlichkeit

**6.1.1 Differenzierte Zuschlagskalkulation** [GL 11]
- Schema aus den Verbindungslinien: MK = FM + MGK; FK = FL + FGK (FK hier = Fertigungskosten); HK aus FK und SEK; VVGK = VwGK + VtGK; SK = Summe aus MK, HK, EKK und VVGK. Ob MK in HK steckt, zeigt die Folie nicht eindeutig (siehe 11).
- FM Fertigungsmaterial, MGK Materialgemeinkosten, MK Materialkosten, FL Fertigungslöhne, FGK Fertigungsgemeinkosten, SEK Sondereinzelkosten, HK Herstellkosten, EKK Entwicklungs- und Konstruktionskosten, VwGK/VtGK Verwaltungs-/Vertriebsgemeinkosten, SK Selbstkosten; alles in € je Stück oder Auftrag. Variabel bis HK, fix ab EKK [GL 11].
- Zuschlagssätze stehen nicht auf der Folie; MGK und FGK als Prozent auf FM bzw. FL ist Lehrbuchwissen (aus dem Gedächtnis).
- Eigenes Beispiel: FM 40,00 €, MGK 10 % → 4,00 €, MK 44,00 €; FL 25,00 €, FGK 120 % → 30,00 €, FK 55,00 €; SEK 5,00 €; HK 104,00 €; EKK 6,00 €, VwGK 8,00 €, VtGK 5,00 €; SK = 123,00 € (geprüft: nachgerechnet).
- Gegenprobe: Summe der acht Einzelposten = 123 €; mit HK = FK + SEK nach Linienführung der Folie ebenfalls 123 € (geprüft: nachgerechnet).

**6.1.2 Maschinenstundensatz** [GL 12]
- K_MH = (K_1 + K_2 + K_3 + K_4 + K_5) / T_N in €/h [GL 12].
- K_1 kalk. Abschreibung, K_2 kalk. Zinsen, K_3 Raum-, K_4 Energie-, K_5 Instandhaltungskosten, je €/Jahr (Zeitbezug fehlt auf der Folie); T_N Nutzungszeit in h/Jahr = T_HZ + T_LE + T_LA (abgeleitet). Nicht durch T_G = T_IH + T_N + T_RU teilen.
- Eigenes Beispiel: K_1 = 10 000 und K_2 = 3 600 €/Jahr (Maschine A aus 6.1.5), K_3 = 2 400, K_4 = 3 600, K_5 = 4 400 €/Jahr, T_N = 1 600 h/Jahr → K_MH = 24 000 / 1 600 = 15,00 €/h; Gegenprobe 15 · 1 600 = 24 000 €; falsch durch T_G = 2 000 h geteilt: 12,00 €/h (geprüft: nachgerechnet).

**6.1.3 Abschreibung und kalkulatorischer Zins** [GL 13, GL 17]
- Abgeleitet: AfA = Anschaffungskosten / Nutzungsdauer; Z = i · Anschaffungskosten / 2 (mittlerer Wert 50 % [GL 13]); beide in €/Jahr, i Zinssatz.
- Eigenes Beispiel (Zahlen aus 6.1.5): A 90 000 € / 9 Jahre = 10 000 €/Jahr, Z = 0,08 · 45 000 € = 3 600 €/Jahr; B 180 000 € / 9 Jahre = 20 000 €/Jahr, Z = 0,08 · 90 000 € = 7 200 €/Jahr. Gegenprobe: 9 · 10 000 € = 90 000 € (geprüft: nachgerechnet).

**6.1.4 Break-even** [GL 14]
- Folie: U = x · p; K_var = x · K̃_var; K_fix waagerecht. Abgeleitet: K = K_fix + x · K̃_var; aus U = K folgt x_BE = K_fix / (p − K̃_var).
- x Stückzahl in FE/Jahr, p Preis und K̃_var variable Stückkosten in €/FE, K_fix und U in €/Jahr.
- Eigenes Beispiel (Preis frei gewählt): K_fix = 15 000 €/Jahr, K̃_var = 0,67 €/FE (Maschine A aus 6.1.5), p = 0,97 €/FE → x_BE = 15 000 / 0,30 = 50 000 FE/Jahr; Gegenprobe U = 48 500 € = K = 15 000 + 33 500 € (geprüft: nachgerechnet).

**6.1.5 Kostenvergleich und Grenzstückzahl** [GL 16, GL 17]
- S_G = (FK_1 − FK_2) / (VK_2 − VK_1) [GL 17]. FK Summe Fixkosten in €/Jahr, VK Summe variable Kosten in €/FE, Index 1 = A, 2 = B; S_G in FE/Jahr. Herleitung (eigene): K_j(x) = FK_j + VK_j · x gleichsetzen. Unter S_G ist die Variante mit kleineren Fixkosten billiger, darüber die mit kleineren variablen Kosten.
- Das Skript vergleicht eine einfache Fräsmaschine A mit einer Fräsmaschine B mit Palettenautomation [GL 17]. Eigenes Beispiel derselben Art (Zahlen frei gewählt, nicht die des Skripts): Anschaffung 90 000 / 180 000 €, je 9 Jahre, Kapazität 75 000 / 110 000 FE/Jahr, geplant 60 000 FE/Jahr, Zins 8 %, sonstige Fixkosten 1 400 / 2 200 €/Jahr, Lohn 0,45 / 0,18, Material 0,20 / 0,20, Energie 0,02 / 0,06 €/FE.

| Schritt (geprüft: nachgerechnet) | A | B |
|---|---|---|
| AfA + kalk. Zins + Sonstige = FK | 10 000 + 3 600 + 1 400 = 15 000 €/Jahr | 20 000 + 7 200 + 2 200 = 29 400 €/Jahr |
| VK | 0,67 €/FE | 0,44 €/FE |
| Kosten je FE bei 60 000 FE/Jahr | 0,920 €/FE | 0,930 €/FE |
| Jahreskosten / Auslastung bei 60 000 FE/Jahr | 55 200 € / 80,00 % | 55 800 € / 54,55 % |

- S_G = (15 000 − 29 400) / (0,44 − 0,67) = −14 400 / −0,23 = 62 608,7 FE/Jahr (geprüft: nachgerechnet).
- Gegenprobe: Bei S_G kosten beide 56 947,8 €/Jahr; bei 62 608 FE/Jahr ist A um 0,16 € billiger, bei 62 609 FE/Jahr B um 0,07 € (geprüft: nachgerechnet).
- Entscheidung (das Skript gibt keine Lösung vor; eigene Einordnung): Bei 60 000 FE/Jahr ist A um 600 €/Jahr, rund 1 %, billiger; bei 75 000 FE/Jahr kostet A 65 250 €, B 62 400 €, und A ist voll ausgelastet (geprüft: nachgerechnet). Also A bei fester Menge, B bei erwartetem Wachstum.

**6.1.6 Gewinnvergleich** [GL 18]
- ΔG = (E_1 − K_1) − (E_2 − K_2) [GL 18]; E Erlöse, K Kosten der Alternative 1 bzw. 2 in €/Jahr (auf der Folie nicht erklärt; nicht K_1 von [GL 12]). ΔG > 0 → Alternative 1.
- Eigenes Beispiel (Preis 0,97 €/FE gewählt, 60 000 FE/Jahr): E = 58 200 €; G_A = 3 000 €; G_B = 2 400 €; ΔG = 600 €/Jahr → A. Gegenprobe: bei gleichen Erlösen gleich dem Kostenunterschied 55 800 − 55 200 € (geprüft: nachgerechnet).

**6.1.7 Rentabilität** [GL 19]
- R = G / KE · 100 in % (Lösung der Lücke [GL 19]); G Gewinn in €/Jahr, KE Kapitaleinsatz in €, Bezug ein Geschäftsjahr; möglichst hoch.
- Eigenes Beispiel mit KE = Anschaffungskosten: R_A = 3 000 / 90 000 · 100 = 3,33 %; R_B = 2 400 / 180 000 · 100 = 1,33 %; mit mittlerem Kapital 45 000 € wäre R_A = 6,67 % (geprüft: nachgerechnet). Welches KE gilt, sagen die Folien nicht.
- Gegenprobe: 3,33 % von 90 000 € ≈ 3 000 €; ohne „· 100“ stünde 0,0333 da (geprüft: nachgerechnet).

**6.1.8 Amortisation** [GL 19]
- AZ = KE / RF in Jahren; RF = Gewinn + AfA + kalk. Zins auf Eigenkapital in €/Jahr [GL 19]. Bedingung AZ < Nutzungsdauer.
- Eigenes Beispiel (KE ganz Eigenkapital): RF_A = 3 000 + 10 000 + 3 600 = 16 600 €/Jahr → AZ = 5,4 Jahre; RF_B = 2 400 + 20 000 + 7 200 = 29 600 €/Jahr → AZ = 6,1 Jahre; beide unter 9 Jahren. Gegenprobe: 5,422 · 16 600 ≈ 90 000 € (geprüft: nachgerechnet).

**6.1.9 Zahlen der FGK-Einführung** (keine Formeln)
- Kostenfestlegung 70 % gegen Verursachung 6 % in der Konstruktion [FGK 18]; beide Reihen ergeben 100 % (geprüft: nachgerechnet).
- Getriebe: Kostenaufstellung aus Teilen, Montage, Probelauf und Ausschuss, ohne Währung [FGK 29]. Aus den Beträgen nachgerechnet: Die Prozente von Radwelle und Ritzelwelle sind auf der Folie vertauscht, und auch einzelne andere Anteile passen nicht genau zu den Beträgen (Abschnitt 11 Nr. 24) (geprüft: nachgerechnet).
- Lagerbock: Drei Varianten senken die Herstellkosten schrittweise um knapp ein Fünftel bis gut 40 %, das Ziel waren 10 %; die Teilezahl sinkt etwa auf die Hälfte [FGK 34–36] (geprüft: nachgerechnet).
- Losgröße, eigenes Modell: Stückkosten = Material + Einzelzeit + Rüstkosten / n; mit 10 % + 90 % / n → n = 10: 19 %, n = 20: 14,5 % (geprüft: nachgerechnet); das Bild zeigt bei n = 10 etwa 25 % [FGK 37], ist also schematisch.

### 6.2 Gießen

**6.2.1 Schwindmaß und Modellmaß** [UF 25, UF 27]
- Schwindmaß in % je Gusswerkstoff nach DIN EN 12890, z. B. GJL 1,0 %, Stahlguss 2,0 % [UF 27]; es steckt erst im Modellaufriss 1:1 [UF 25].
- Formel nicht in den Unterlagen. Ergänzung (aus dem Gedächtnis): L_M = L_G · (1 + S/100); L_M Modellmaß, L_G Gussmaß in mm, S in %. Andere Bücher: L_M = L_G / (1 − S/100) (aus dem Gedächtnis).
- Eigenes Beispiel: L_G = 200 mm, GJL → L_M = 202,00 mm (andere Form 202,02 mm); Stahlguss 204,00 mm (204,08 mm). Gegenprobe: (202 − 200) / 200 = 1 % (geprüft: nachgerechnet).

**6.2.2 Formschräge** [UF 26, FGK 80–82, FGK 126]
- Sandguss: Faustregel über 2°, besser Tabelle DIN EN 12890 in mm [FGK 80]. Eingaben Höhe H, Verhältnis H/W (W Innenmaß; H/W ≤ 1 kleine, H/W > 1 hohe Aushebefläche), Hand-/Maschinenformerei, Sandart; Ausgabe T; Beispielwert H bis 30 mm → T = 1,0 mm [UF 26]. Niedrige Wände brauchen größere Winkel [FGK 82]. Kokille: über 1:100 [FGK 126].
- Umrechnung (abgeleitet): T = H · tan α, α = arctan(T / H); T, H in mm, α in °.
- Eigenes Beispiel: H = 30 mm, T = 1,0 mm → α = 1,91°; die 2°-Regel ergäbe 1,05 mm, bei H = 250 mm schon 8,73 mm; Kokille 1:100 = 0,57°, bei H = 50 mm mindestens 0,5 mm. Gegenprobe: 30 · tan 1,91° = 1,0 mm (geprüft: nachgerechnet).

**6.2.3 Wanddickenübergänge und Radien** [FGK 96]
- l_1 = (1,5 bis 2) · (s_1 + s_2); e_1 = (0,6 bis 0,8) · s_2; R_i ≤ R_a ≤ R_i + s, bei gleicher Wanddicke R_a = R_i + s; Innenradius bei s_1 = s_2: R_i = (0,5 bis 1,0) · s_1; bei s_1 ≠ s_2: s_1/2 < R_i < s_2/2 (EN-GJL, EN-GJS), R_i ≤ (s_1 + s_2)/2 (G, EN-GJM), R_i ≤ s_1 (G-Al) [FGK 96].
- s_1 dünne, s_2 dicke Wand, l_1 Übergangslänge, e_1 Absatz, R_a/R_i Außen-/Innenradius; alles in mm.
- Eigenes Beispiel: s_1 = 10 mm, s_2 = 20 mm → l_1 = 45 bis 60 mm, e_1 = 12 bis 16 mm, R_i für GJL zwischen 5 und 10 mm, für Stahlguss bis 15 mm. Gegenprobe: 1,5 · 30 = 45 (geprüft: nachgerechnet).

**6.2.4 Gehäuseabmessungen** [FGK 97–98] (GJL, GJS, GS; l größte lichte Gehäuselänge in mm)
- s_1 = (0,005 … 0,01) · l + 6 mm; s_2 ≈ 0,8 · s_1; s_1;2,min = 3 mm (GJL, GJS) bzw. 6 mm (GS); s_3 ≈ s_4 = (1,3 … 1,6) · s_1; b_1,max ≈ 3 · s_1 + 10 mm; d_S ≈ 1,2 · s_1; l_F ≈ (6 … 10) · d_S; s_5 ≈ 3 · s_1 (mit Ausnehmung) bzw. 1,8 · s_1 (ohne); b_2 ≈ 3,5 · s_1 + 15 mm; s_6 ≈ 0,7 · s_1; d_1 ≈ (1,2 … 1,6) · Lageraußendurchmesser; d_Fu ≈ 1,6 · s_1 [FGK 98].
- s_1/s_2 Wand Unter-/Oberteil, s_3/s_4 Flanschdicke, b_1 Flanschbreite, d_S Flanschschraube, l_F Schraubenabstand, s_5/b_2 Fußleiste, s_6 Rippe, d_1 Lagergehäuse, d_Fu Fundamentschraube; Löcher d_2, d_3 nach ISO 273; alles in mm.
- Eigenes Beispiel l = 500 mm: s_1 = 8,5 bis 11 mm; mit 8,5 mm: s_2 = 6,8 mm, s_3 = 11,1 bis 13,6 mm, b_1,max = 35,5 mm, d_S = 10,2 mm, l_F = 61 bis 102 mm, s_5 = 25,5 bzw. 15,3 mm, b_2 = 44,8 mm, s_6 = 6,0 mm, d_Fu = 13,6 mm (geprüft: nachgerechnet). Gegenprobe: s_2 liegt über 3 mm Mindestwand für GJL [FGK 98].

**6.2.5 Heuverssche Kreismethode** [FGK 108–109, FGK 114]
- k_H,i = A_i+1 / A_i [FGK 108]; A_i Fläche des eingeschriebenen Kreises im Wandquerschnitt, gezählt zum Speiser hin; für Kreise k = (d_i+1 / d_i)² (abgeleitet). k muss mindestens den Tabellenwert erreichen, 1,0 (GJL) bis 1,5 (Stahlguss) [FGK 108].
- Das Skript zeigt eine ungünstige Ecke (zum Speiser hin wird der Kreis erst kleiner, dann größer → Lunker) und zwei Verbesserungen, Verschnitt und angeformte Innenwand, bei denen alle k > 1 sind [FGK 109]; einen Werkstoff nennt es nicht. Eigenes Beispiel derselben Art, Kreis-Ø in mm vom tiefsten Punkt zum Speiser: ungünstige Ecke 14 – 7 – 10 → k = 0,25 und 2,04 → Lunker; mit Verschnitt 10 – 11 – 12 – 14 → k = 1,21 / 1,19 / 1,36; mit angeformter Innenwand 9 – 10 – 11,5 – 14 → k = 1,23 / 1,32 / 1,48 (geprüft: nachgerechnet). Gegenprobe: in beiden Verbesserungen alle k > 1, mit dem Mindestwert für GJL (1,0) also gut; mit dem für Stahlguss (1,5) reichte keine Stufe (geprüft: nachgerechnet).
- Weiteres Bild [FGK 114]: a) ungünstig, Hotspot in der Mitte (k erst über 1, dann unter 1), b) verbessert, alle k > 1. Eigene Zahlen derselben Art: a) 120 – 150 – 120 – 100 → k = 1,56 / 0,64 / 0,69; b) 110 – 130 – 140 → k = 1,40 / 1,16 (geprüft: nachgerechnet).

**6.2.6 Rippen und Radien** [FGK 110, FGK 114]
- s_R ≤ 0,7 · s [FGK 110]; Abrundungsradius r ≤ s/3 [FGK 114]; passt zu s_6 ≈ 0,7 · s_1 [FGK 98]; alles in mm.
- Eigenes Beispiel: s = 15 mm → s_R ≤ 10,5 mm, r ≤ 5 mm. Gegenprobe am Bild [FGK 114]: Der dort bemaßte Radius erfüllt r ≤ s/3 erst mit einer Wand, die dreimal so dick ist wie der Radius; s ist dort also wohl die nicht bemaßte Hauptwand (geprüft: nachgerechnet).
- Bild: Knotenkreis 1,4 · s bei Rippe = s, 1,1 · s bei Rippe 0,3 · s [FGK 110]; eigene Kontrolle am scharfkantigen T-Stoß, D = s + s_R² / (4 · s), zeigt dieselbe Tendenz (geprüft: nachgerechnet).

**6.2.7 Gusstoleranzen DCTG nach DIN EN ISO 8062-3** [FGK 140–141]
- Zeile nach Nennmaß („über … bis einschließlich“), Spalte DCTG 1–16, Tabellenwert = ganze Toleranz DCT, Abmaße ± DCT/2; für Wanddicken der nächsthöhere Grad [FGK 141]. Zeichnungsangabe etwa „ISO 8062-3 – DCTG 8 – GCTG5“, nur für den fertiggegossenen Zustand [FGK 140].
- Eigenes Beispiel: 35 mm, DCTG 8 → Zeile über 25 bis 40 mm, DCT = 1,3 mm → ±0,65 mm (Tabelle [FGK 141]); Grenzmaße 34,35 bis 35,65 mm. Gegenprobe: 35,65 − 34,35 = 1,3 mm (geprüft: nachgerechnet).

**6.2.8 Bearbeitungszugabe RMA** [FGK 131, FGK 142]
- Zeile = größtes Maß des Gussstücks nach Endbearbeitung, Spalte = Grad A–K (A, B nur nach Vereinbarung), Ergebnis RMA in mm [FGK 142].
- Das Skript zeigt einen Gussdeckel mit Roh- und Fertigmaßen; ein Grad der Zugabe fehlt dort [FGK 131]. Eigenes Beispiel derselben Art: Außen-Ø roh 106 → fertig 100 mm = 3 mm je Seite; Bohrung roh 30 → fertig 34 mm = 2 mm je Seite; Breite roh 20 → fertig 16 mm = 4 mm insgesamt (geprüft: nachgerechnet).
- Rohmaß-Formel nicht in den Unterlagen. Ergänzung (aus dem Gedächtnis, vor Gebrauch in der Norm prüfen): Außenmaß beidseitig bearbeitet R = F + 2 · RMA + DCT/2, Innenmaß R = F − 2 · RMA − DCT/2; F Fertigmaß, R Rohmaß in mm.

**6.2.9 Kokillenzahl** (eigene Ableitung: Stückzahl / Standzeit)
- Eigenes Beispiel: 120 000 Al-Teile bei 50 000–100 000 Abgüssen je Kokille [UF 42] → 1,2 bis 2,4, also 2 bis 3 Kokillen (geprüft: nachgerechnet).

### 6.3 Pulvermetallurgie
- T_Sinter ≈ 0,75 · T_Schmelz; Vorstufe ca. 500 °C; Einheit nicht angegeben [UF 101].
- Eigenes Beispiel, T_Schmelz = 1 500 °C angenommen: in °C gerechnet 1 125 °C; in Kelvin 0,75 · 1 773,15 K = 1 329,9 K = 1 056,7 °C, also 68 K weniger. Gegenprobe: 1 329,9 / 1 773,15 = 0,75 (geprüft: nachgerechnet).
- Solche Faustregeln gelten üblich in K (aus dem Gedächtnis); bis zur Klärung (Abschnitt 12, Frage 7) im Rechner beide Werte zeigen.

### 6.4 Additive Fertigung
- **Schichtzahl** n = H / h (eigene Ableitung; H Bauhöhe, h Schichtdicke in mm). Eigenes Beispiel: 36 mm / 0,2 mm = 180 Schichten (geprüft: nachgerechnet); der Halter des Entwurfs wird ebenfalls mit 0,2 mm gedruckt [HE Bl. 4].
- **Druckzeit** fällt etwa umgekehrt zur Schichtdicke [FGK 177]; eigene Form t ≈ t_0 · h_0 / h. Das Foto einer Testreihe mit Düse D = 0,4 mm und drei Schichtdicken folgt dieser Regel auf wenige Prozent [FGK 177] (geprüft: nachgerechnet). Eigenes Beispiel: 40 min bei h = 0,2 mm → vorhergesagt 53,3 min bei 0,15 mm und 28,6 min bei 0,28 mm; h · t = 8 mm·min bleibt gleich (geprüft: nachgerechnet). Mit der feineren Düse 0,25 mm dauert derselbe Druck bei gleicher Schicht im Foto knapp doppelt so lange [FGK 177].
- **Schichtdicke** 50–400 µm bzw. 20–75 % von D [FGK 177]: D = 0,4 mm → 0,08 bis 0,30 mm; Halter 0,2 mm = 50 %; beide Angaben passen nur bei D = 0,25 bis 0,53 mm zusammen (geprüft: nachgerechnet).
- **Wandstärke** ≥ 0,8 mm und Vielfaches der Düse, meist 0,4 mm [FGK 174, GV 17] → mindestens 2 Bahnen; Halter: Holm 6 mm = 15 · 0,4 mm, 4 Wandlinien = 1,6 mm [HE Bl. 1, 4]. Gegenprobe: 6,0 / 0,4 = 15, ganzzahlig (geprüft: nachgerechnet).
- **Toleranz** T(L) = max(p · L ; T_min), Grenzlänge L* = T_min / p (eigene Deutung von „mind.“; L in mm, p in %, T_min in mm). Werte: SLS ±0,3 %, mind. ±0,3 mm [UF 84]; SLA/DLP ±0,5 %, mind. ±0,15 mm [UF 90]; FDM ±0,15 %, mind. ±0,2 mm [EN 32] bzw. ±0,5 %, mind. ±0,5 mm [EN 40]; fest: BJT ±0,2 mm, Formsand ±0,3 mm [UF 69], MJT ±0,1 mm [UF 79]; FFF-Lücke leer [UF 74], FGK ohne Zahl [FGK 181].
- Beispiele: SLS L* = 100 mm, bei 200 mm ±0,6 mm; SLA L* = 30 mm, bei 50 mm ±0,25 mm; eigenes Maß 80 mm in FDM ±0,2 mm nach [EN 32], ±0,5 mm nach [EN 40] → Widerspruch. Gegenprobe: 0,003 · 200 = 0,6 > 0,3 (geprüft: nachgerechnet).
- **Stückkosten** qualitativ: additiv fast konstant, formativ bei kleinen Stückzahlen am teuersten, bei großen am billigsten, subtraktiv dazwischen [UF 57, FGK 155]. Gastvortrag, zusammengefasst und gerundet: eine Druckstunde kostet gut 20 € [GV 5]; ein Serienbeispiel kommt auf einige tausend Euro im Jahr [GV 8]; eine gedruckte Lösung war 40–50 % billiger als die bisherige [GV 11] (geprüft: nachgerechnet).
- Eigenes Beispiel Druck gegen Spritzguss (Zahlen gewählt, Formel [GL 17]): FK_1 = 0 €, VK_1 = 30 €/Stück; FK_2 = 6 000 € Werkzeug, VK_2 = 2 €/Stück → S_G = −6 000 / −28 = 214,3 Stück; ab 215 Stück Spritzguss billiger, 6 430 € gegen 6 450 € (geprüft: nachgerechnet). Das passt zur Aussage, dass Spritzguss ab einigen hundert Stück pro Jahr meist günstiger ist [GV 18].
- Halter-Prüfungen: Brücke im Entwurf knapp unter 10 mm [HE Bl. 3] ≤ 10 mm [FGK 163]; Kernlöcher im Entwurf = Nenndurchmesser − Steigung [HE Bl. 1] (geprüft: nachgerechnet; Regel aus dem Gedächtnis, Werte siehe W6). O-Ring 3 mm in 2,5 mm Nut [GV 7] → Verpressung 16,7 % (geprüft: nachgerechnet).

### 6.5 Blech
**Mindestbiegeradius** [FGK 195–196, FGK 199]
- r_i,min = c · s0; c Mindestrundungsfaktor aus Tabelle, z. B. Stahlblech 0,6 [FGK 196]; s0 Blechdicke in mm; gilt quer zur Walzrichtung, längs ca. 0,5 · s0 mehr [FGK 195].
- Eigenes Beispiel: Stahlblech, s0 = 2 mm → quer 1,2 mm, längs 2,2 mm; Gegenprobe 1,2 / 2 = 0,6 (geprüft: nachgerechnet).
- Gerollte Bleche: r_i,min > 1,5 · s0 [FGK 199] → bei 2 mm über 3 mm (geprüft: nachgerechnet; Text sagt „Innendurchmesser“, siehe 11).

**Rückfederung und Werkzeugradius** [FGK 200–202]
- k_R = α2 / α1 = (r_i,1 + s0/2) / (r_i,2 + s0/2); umgestellt r_i,1 = k_R · (r_i,2 + s0/2) − s0/2 [FGK 201].
- α1 Biegewinkel am Werkzeug (vor der Rückfederung), α2 am Werkstück, in °; r_i,1 Werkzeug-, r_i,2 Werkstückradius, s0 in mm; k_R < 1 aus Tabelle über r_i,2/s0 je Werkstoff, etwa 0,54 bis 0,99 [FGK 202].
- Eigenes Beispiel: DC01, s0 = 2 mm, gewünscht r_i,2 = 20 mm und α2 = 90° → r_i,2/s0 = 10 → k_R = 0,96 [FGK 202] → r_i,1 = 0,96 · 21 − 1 = 19,16 mm, α1 = 90° / 0,96 = 93,75°. Gegenprobe: 20,16 / 21 = 0,96 und 93,75° · 0,96 = 90° (geprüft: nachgerechnet).

**Stufenhöhe, Schenkellänge, Randabstand**
- y_min = 1,2 · s0 [FGK 205]; b_min ≈ 4 · r_i [FGK 206]; Gesenkbiegen Steghöhe h = 2 · s0 [FGK 207]; x ≥ r_i + 1,5 · s0, von der Innenfläche des anderen Schenkels bis zum Lochrand [FGK 213]; alles in mm.
- Eigenes Beispiel s0 = 2 mm, r_i = 4 mm: y_min = 2,4 mm, b_min ≈ 16 mm, x ≥ 7 mm; Gegenprobe 4 + 1,5 · 2 = 7 (geprüft: nachgerechnet).

**Gestreckte Länge mit Ausgleichswert v** [FGK 217–219]
- L = a + b + c + … − n · v [FGK 218]; L Zuschnittlänge, a, b, c Schenkel als Außenmaße inklusive Dicke, n Zahl der Biegestellen, v Ausgleichswert je Biegung aus Tabelle (nur 90°, Zeile r_i, Spalte s0) [FGK 219]; alles in mm.
- Eigenes Beispiel Z-Profil: a = 30, b = 40, c = 20 mm, s0 = 2 mm, r_i = 4 mm, n = 2, v = 4,5 mm [FGK 219] → L = 90 − 9 = 81 mm (geprüft: nachgerechnet).
- Ergänzung, nicht in den Unterlagen (Formel nach DIN 6935 für 90°, aus dem Gedächtnis): v = 2 · (r_i + s0) − π/2 · (r_i + k · s0/2) mit k = 0,65 + 0,5 · lg(r_i/s0) für r_i/s0 ≤ 5, sonst k = 1. Gegen alle 80 Werte der Tabelle [FGK 219] nachgerechnet: größte Abweichung 0,06 mm, also nur Rundung; am Beispiel v = 4,46 mm statt 4,5 mm (geprüft: nachgerechnet). Vor dem Einbau in einen Rechner an der Norm prüfen.
- Gegenprobe über die Faser: k = 0,80; gerade Stücke 24 + 28 + 14 = 66 mm, zwei Bögen je 7,54 mm → L = 81,08 mm (geprüft: nachgerechnet). Konstante Dicke gilt erst ab r_i/s ≥ 50 [FGK 191], hier ist r_i/s0 = 2 → deshalb v.
- Winkeltoleranz nur ablesen: nach kürzerem Schenkel, ±2° bis ±1°, für r/s = 4 [FGK 221].

### 6.6 Nicht in den Unterlagen
Schnittdaten (v_c, n, f), Schnittkraft, ISO-Passungen und Maßketten: In den vorliegenden Unterlagen nicht enthalten (nur Beispieltoleranzen f8/H8 im Bild [FGK 39] und Toleranzregeln [FGK 40]).

## 7 Klausur

**Form**
- Modul Konstruktion 1 = LV Fertigungsverfahren + LV Fertigungsgerechte Konstruktion, je 2 SWS, zusammen 5 ECTS, keine Studienleistung [FGK 5].
- Klausur 90 min, zwei Teile (je LV einer) mit je 45 Punkten in einer Prüfung, Wissensfragen und Berechnungen; Formelsammlung, Tabellen und Diagramme werden gestellt [FGK 6].
- Hilfsmittel: laut Folie keine; das kleine Bild eines alten Deckblatts nennt Schreibzeug und Taschenrechner und zeigt 6 Aufgaben [FGK 6]. Widerspruch → Abschnitt 12, Frage 1.
- Hinweis aus der Vorlesung (laut Nutzer, 09.12.2026): Genaue Zahlenwerte sind für die Klausur eher unwichtig. Wichtig sind Zusammenhänge, Regeln mit Grund und Rechenwege; Tabellen und Diagramme werden gestellt (siehe oben). Die Lernaufgaben geben deshalb alle Tabellenwerte in der Aufgabe vor.

**Gewicht der Themen** (nur aus dem vorhandenen Material)
- Fertigungsverfahren, Folienanteile (GL 1–31, UF 1–101): Grundlagen 23,5 %, Gießen (UF 1–54) 40,9 %, additive Fertigung (UF 55–93) 29,5 %, Pulvermetallurgie (UF 94–101) 6,1 % (geprüft: nachgerechnet). Kapitel 0 und 2–6 fehlen.
- Fertigungsgerechte Konstruktion ohne Organisatorisches: Einführung (FGK 12–62) 23,9 %, Gießen (FGK 63–150) 41,3 %, 3D-Druck (FGK 151–183) 15,5 %, Blech (FGK 184–224) 19,2 % (geprüft: nachgerechnet).
- Laut Semesterplan bekommen Urform-, Umform-, Trenn- und Füge-Gestaltung je etwa zwei Termine [FGK 7]; Trennen und Fügen fehlen, das Material deckt also grob die Hälfte des FGK-Teils (eigene Schätzung).
- Prüfungsnahe Zeichen: Lückentexte im ganzen FV-Teil; Übungen [GL 17, UF 23, FGK 24, FGK 88, FGK 113]; Checklisten [FGK 59–62, FGK 144–150, FGK 182–183, FGK 222–224]; hervorgehobene Merksätze zur Bearbeitungszugabe [FGK 131] und zu Wanddicke/Festigkeit [FGK 105]; Vermerk „Neu!“ [GL 15].

**Aufgaben Teil Fertigungsverfahren** (typische Fragen, eigene Worte)
- Verfahren nach DIN 8580 einordnen, Zusammenhalt nennen, Kürzel 1.10.1–1.10.7 zuordnen [GL 23–24, UF 55]; Verfahrensbaum Formguss ergänzen [UF 17].
- Abläufe ordnen: Handformen [UF 23], Maskenformen [UF 33], Feinguss [UF 38], Lost-Foam [UF 40], Druckguss [UF 51], AM-Kette [UF 59–60], PM-Kette [UF 97].
- Vergleichen: Warm-/Kaltkammer, Kokillenarten, Cold-/Hot-Box, SLA/DLP, BJT/MJT; Vor- und Nachteile, Werkstoffe, Mindestwand, Höchstgewicht.
- Rechnen: Grenzstückzahl mit Entscheidung, Maschinenstundensatz, Break-even, Gewinn, Rentabilität, Amortisation [GL 12–19]; eventuell Sintertemperatur [UF 101].

**Aufgaben Teil Fertigungsgerechte Konstruktion**
- Skizze: Schwachstellen eines Gussteils finden (Lunker, Kern, Losteil, Teilung) und umzeichnen [FGK 88, FGK 113]; Verfahren an Bauteilvarianten erkennen [FGK 24].
- Regel mit Grund: Guss, 3D-Druck, Biegen.
- Tabelle lesen: Formschräge, DCTG, RMA, c, k_R, v [FGK 80, FGK 141, FGK 142, FGK 196, FGK 202, FGK 219].
- Rechnen: Gehäuse- und Übergangsformeln, Heuvers, Biegeradius, Werkzeugradius, gestreckte Länge, Randabstand, Druckzeit.
- Wissen: Kostenfestlegung [FGK 18], Regelkreis [FGK 30], Target Costing [FGK 33], Toleranzregeln [FGK 40], Zielgrößen umweltgerecht [FGK 50].

## 8 Typische Fehler
„Mitschrift“ = so falsch in den Einträgen des Nutzers im Lückentext.

**Kosten**
- Mitschrift [GL 17]: Grenzstückzahl in € → richtig FE/Jahr, weil €/Jahr durch €/FE.
- Mitschrift [GL 19]: Rentabilität ohne „· 100“ → kein Prozentwert. Rückfluss mit „Zinsen“ → nur kalk. Zins auf Eigenkapital.
- Indizes nur oben oder nur unten tauschen → negatives S_G; S_G nicht als Stückzahl deuten.
- Kalk. Zins auf vollen Wert statt 50 % → doppelt [GL 13]; K_MH durch T_G statt T_N.
- FK (Fertigungs-/Fixkosten) und K_1 (Abschreibung/Kosten Alternative 1) verwechseln.
- Kostenvergleich als Gewinnaussage lesen [GL 16]; Kapazität vergessen (im Skriptbeispiel hat A die kleinere Kapazität [GL 17]).

**DIN 8580**
- Mitschrift [GL 24]: 3.5 „Zerteilen“ → Zerlegen (Zerteilen ist 3.1); Sandstrahlen unter 3.4 Abtragen → eher 3.6 Reinigen bzw. 3.3 [GL 25, GL 28].

**Gießen**
- Mitschrift [UF 28]: Hot-Box „bei Raumtemperatur“ → Hot-Box härtet warm [UF 33]. Mitschrift [UF 11]: „metallogische“ → metallurgische Länge.
- Sandguss: verlorene Form, aber Dauermodell; Feinguss und Lost-Foam: beides verloren [UF 17/18].
- Schwindmaß in der Gussteilzeichnung erwarten → erst im Modellaufriss [UF 25].
- Vorzeichen der Formschräge verwechseln [UF 26, FGK 81]; Formschräge nicht in die Zeichnung schreiben, obwohl das der Konstrukteur muss [FGK 80]; 1:100 für 1° halten (es sind 0,57°, geprüft: nachgerechnet).
- Kreise zum Speiser hin kleiner [FGK 109]; Rippe so dick wie Wand, zu große Radien, Aufdickung statt Rippe [FGK 110–117] → Lunker.
- DCT als ±-Wert lesen, falsche Zeile, Wanddicke ohne nächsthöheren Grad [FGK 141]; RMA nach Einzelmaß [FGK 142]; Allgemeintoleranz auf bearbeitete Flächen [FGK 140]; Bearbeitungszugabe vergessen [FGK 131].
- Warmkammer für Aluminium [UF 50].

**Additive Fertigung, PM**
- Last quer zu den Schichten [FGK 167, GV 17]; Überhang unter 45°, Brücke über 10 mm, Auskragung über 3 mm [FGK 163].
- Vertikales Loch auf Sollmaß → zu klein [FGK 170]; tragendes Gewinde drucken statt Einlegemutter [FGK 173]; Radius statt 45°-Fase an der Druckbettkante [GV 17].
- Grenzwerte eines Druckers ungeprüft übertragen [EN 20, EN 32, EN 40]; Schichtdicke über 75 % der Düse [FGK 177].
- T_Sinter in °C statt K → rund 68 K Unterschied bei 1 500 °C (geprüft: nachgerechnet).

**Blech**
- Längs zur Walzrichtung ohne +0,5 · s0 [FGK 195]; Werkstoffzustand in der c-Tabelle übersehen [FGK 196].
- r_i,1 und r_i,2 tauschen, k_R mit Werkzeugradius ablesen, α1 = α2 · k_R statt α2 / k_R [FGK 201–202].
- Gestreckte Länge mit Innenmaßen, v nicht mal n, Tabelle für andere Winkel als 90°, Zeile und Spalte vertauscht [FGK 217–219].
- Innendurchmesser und -radius verwechseln [FGK 199]; Biegewinkel α [FGK 200] mit Öffnungswinkel β [FGK 207] verwechseln.
- Alle Maße eng tolerieren [FGK 212]; Loch zu nah an der Biegung [FGK 213]; Absatz an der Biegekante [FGK 198].

**Toleranzen allgemein**: feine Maße vor dem Vergüten [FGK 39]; zwei eng tolerierte Bohrungen statt Bohrung + Langloch [FGK 40].

## 9 Tabellen und Normwerte
Nur Name, Zweck, Fundstelle, höchstens ein Beispielwert.

| Tabelle / Diagramm | Zweck | Fundstelle | gebraucht für |
|---|---|---|---|
| Kalkulationsschema, Maschinenzeiten, Break-even-Bild | Kostenarten, T_N, Gewinnzone | GL 11–14 | Rechner Selbstkosten, K_MH, Simulator |
| Daten Maschine A/B | Kostenvergleich | GL 17 | Rechner Grenzstückzahl |
| DIN-8580-Übersichten | Gruppen je Hauptgruppe | GL 23–31, UF 55, FGK 64, FGK 185 | Zuordnung |
| Kostenstruktur Getriebe, Losgrößen-Diagramme | Kostenschwerpunkte | FGK 29, FGK 37–38 | Prozentaufgabe, Simulator |
| Rz/Ra je Verfahren | Rauheit | FGK 41–42 | Verfahrenswahl |
| Verfahrensbaum Formguss | Form-/Modellart | UF 17/18, FGK 66 | Zuordnung |
| Formschräge DIN EN 12890 | T aus H, H/W, Formart | UF 26, FGK 80 (H bis 30 mm → 1,0 mm [UF 26]) | Rechner Formschräge |
| Schwindmaß DIN EN 12890 | % je Werkstoff | UF 27 (GJL 1,0 % [UF 27]) | Rechner Modellmaß |
| Vergleich Sandguss-Varianten; Standzeit Kokille | Serie, Toleranzfeld; Abgüsse | UF 35, UF 42 | Wissensfrage, Rechner Kokillenzahl |
| Mindestwand Werkstoff × Verfahren, Wanddickenrichtwerte | Mindest- und Richtwand | FGK 94–95 | Prüfaufgabe |
| Übergänge, Gehäuseformeln | Faustformeln | FGK 96–98 | Rechner Gehäuse |
| Heuversfaktor | Mindestverhältnis | FGK 108 (1,0 bis 1,5 [FGK 108]) | Rechner Heuvers |
| DCT-Tabelle ISO 8062-3 | Längentoleranz Guss | FGK 141 (über 25 bis 40 mm, DCTG 8 → 1,3 mm [FGK 141]) | Rechner Gusstoleranz |
| RMA-Tabelle | Bearbeitungszugabe | FGK 142 | Rechner Rohmaß |
| AM-Übersicht, Werkstoffbäume, Kennwerte je Verfahren | Zuordnung, Genauigkeit | UF 61–90, FGK 152 | Zuordnung, Rechner Toleranz |
| Kunststoff-Pyramide, Infill-Muster | Werkstoff-, Musterwahl | UF 71, FGK 159, FGK 169 | Auswahlaufgabe |
| FDM-Grenzwerte, Testreihe D/h/t | Gestaltung, Druckzeit | FGK 163–177 | Prüfer Halter, Simulator |
| Prüfkörper VDI 3405 Blatt 3.2, Regel- und Vergleichstabellen | druckerspezifische Grenzen | EN 6–40 | Erklärseite |
| Werkstoffübersicht FDM | Stärke/Grenze | GV 21 | Werkstoffwahl |
| Mindestrundungsfaktor c | r_i,min | FGK 196 (Stahlblech 0,6 [FGK 196]) | Rechner Biegeradius |
| Rückfederungsfaktor k_R | Werkzeugradius | FGK 202 (DC01, r_i,2/s0 = 10 → 0,96 [FGK 202]) | Rechner Rückfederung |
| Ausgleichswerte v für 90° [FGK 219] | gestreckte Länge | FGK 219 (r_i 4 mm, s0 2 mm → 4,5 mm [FGK 219]) | Rechner Zuschnitt |
| Winkelabweichungen DIN 6935 | Biegeteile | FGK 221 | Ablesen |
| Checklisten Guss, 3D-Druck, Blech | Prüfpunkte | FGK 144–150, 182–183, 222–224 | Prüflisten |

## 10 Bilder und Videos
- **GL:** Drehteil-Zeichnung [GL 2], Wertschöpfung und Fabrik [GL 4–5], Verfahrensauswahl [GL 6–9], Kostenschaubilder [GL 11–14], Bildfolge Welle [GL 25], Prinzipskizzen je DIN-Gruppe [GL 26–31].
- **UF:** Stranggießanlagen [UF 11–12]; Bildfolge Handformen und Übungsfotos [UF 22–23]; Zeichnungskette [UF 25]; Formschrägen [UF 26]; Kerne [UF 28]; Skizzenfolgen Maskenformen, Feinguss, Lost-Foam [UF 33, UF 38, UF 40]; Kokillen und Druckguss im Schnitt [UF 43–52]; Schleuderguss [UF 54]; AM-Anlagenschemata, Kostenkurven, Infill [UF 57–92]; Pulverherstellung, Presswerkzeug, Sinterhals [UF 99–101]. Teils „AI modified“ [UF 37, UF 39].
- **FGK Einführung:** Hebel [FGK 17], Lenkhebel [FGK 24], Getriebe [FGK 29], Regelkreis-Cartoons [FGK 30–31], Lagerbock [FGK 34–36], Buchse, Lasche [FGK 39–40], Nachhaltigkeit mit CAD-Ökobilanz-Screenshot [FGK 44–54], Brückenkran [FGK 55–57].
- **FGK Gießen:** fast nur Bildpaare ungünstig/günstig als Schnittskizzen [FGK 71–138], Gussdeckel-Zeichnung [FGK 131], Normtabellen nur als Bild [FGK 141–142]; viele „AI MODIFIED“ [FGK 71–74, FGK 102–105].
- **FGK 3D-Druck und Blech:** Lenkrad-Beispiel [FGK 160–161], Testdrucke [FGK 162], Zugproben [FGK 167], Testplatte D/h/t [FGK 177]; Biegetheorie und Schliffbilder [FGK 189–192], Fehler-Mindmap [FGK 194], Bildpaare [FGK 193–216], Rückfederung [FGK 200], Z-Profil [FGK 217].
- **EN:** Prüfkörper-Zeichnungen [EN 6–19], Kerbe mit FEM-Farben und Tropfenbohrung [EN 21–22], Verfahrensschemata [EN 25–38], Vergleichstabelle nur als Bild [EN 40]. **GV:** je Beispiel Foto, CAD-Bild, Ergebnis [GV 3–14]. **HE:** Ansichten, Isometrien, Druckbettlage [HE Bl. 1–4]. **ART:** Bilder nicht ausgewertet.
- **Links und Videos:** Lost-Foam-Erklärseite https://www.guss.de/prozess/was-ist-giessen/giessverfahren/lost-foam-verfahren [UF 40]; „Video zum Ablauf“ ohne Link [UF 21]; Linktexte ohne Adresse [UF 69, UF 74, FGK 167, FGK 207]; Werkstoffdatenblätter eines Stahlhändlers [FGK 202]. QR-Codes zu Moodle (nicht ausgewertet): Kurs [FGK 11], Feedback [FGK 67, FGK 68], Verfahrensfinder [UF 93]; soziale Netzwerke im Gastvortrag [GV 19], nicht übernommen. Keine eingebetteten Videos.

## 11 Auffälligkeiten in den Unterlagen

| Nr. | Fundstelle | Befund | richtig bzw. unklar |
|---|---|---|---|
| 1 | GL 17 | Mitschrift: S_G mit der Einheit € | Einheit FE/Jahr |
| 2 | GL 19 | Mitschrift R = G/KE ohne · 100; RF mit „Zinsen“ | R = G/KE · 100 in %; kalk. Zins auf Eigenkapital (Lösung der Lücke) |
| 3 | GL 11 | Linien führen MK an HK vorbei | unklar; Lehrbuch HK = MK + FK + SEK (aus dem Gedächtnis) |
| 4 | GL 11–18 | FK = Fertigungs- und Fixkosten; K_1 doppelt | ausschreiben |
| 5 | GL 17 | „Sückzahl“; letzte Ziffer der Fixkosten von B sieht aus wie 6 | Stückzahl; 0 ist richtig, nur so passt das Ergebnis der Folie (geprüft: nachgerechnet) |
| 6 | GL 16/17 | gleiche Auslastung gefordert, Beispiel gleiche Stückzahl | unklar |
| 7 | GL 24 | Mitschrift 3.5 „Zerteilen“; Sandstrahlen bei 3.4; 3.7 nur in der Mitschrift | 3.5 Zerlegen [GL 28]; Sandstrahlen 3.6/3.3; unklar |
| 8 | GL 26, GL 31 | „Sintern“ in Spalte 1.5; Spalte 6.4 mit Begriffen aus 4.4 | unklar; Buchtabelle fehlerhaft |
| 9 | GL 26/30, UF 55, FGK 64 | 1.6/1.7, 5.2/5.5 fehlen; 1.10.6 nur „a“ | unklar |
| 10 | GL 21, UF 55 | DIN 8580 als 2020-01 und 2022-12 | Gruppe 1.10 steht in 2022-12 [UF 55] |
| 11 | GL 4 | „Durchlaufdefizit“ | unklar |
| 12 | UF 43/44; UF 56–58 | PDF-Seiten vertauscht; Folien 1/3, 3/3, 2/3 | Reihenfolge 43, 44 bzw. 56, 58, 57 |
| 13 | UF 28 | Mitschrift Hot-Box „bei Raumtemperatur“ | Hot-Box härtet warm [UF 33]; wohl Cold-Box gemeint |
| 14 | UF 11 | „metallogische Länge“ | metallurgische Länge |
| 15 | UF 19 / UF 35 | Sandguss ohne Titan gegen „alle Metalle“ | unklar |
| 16 | UF 19, UF 49 / FGK 94 | Mindestwand Sandguss 4–6 gegen 3–5 mm; Druckguss ≥ 1 gegen 0,8–3 mm | unklar, verschiedene Quellen |
| 17 | UF 26 | Einheit Formschräge fehlt | mm [FGK 80] |
| 18 | UF 37–51 | Rz-Werte ohne Einheit [UF 37]; „Wenige Zn-/Mg-Legierungen“ [UF 50]; „Zapfen“ [UF 48]; Ausbringung ohne Richtung [UF 42]; H2 und H3 gleich [UF 51] | unklar |
| 19 | UF 66 | Keramik „1.10.1 PBF“ | PBF = 1.10.5 [UF 63] |
| 20 | UF 73 | Überhang < 45° ohne Bezug | ≥ 45° gegen die Waagerechte [FGK 163] |
| 21 | UF 95/96 | Großserie ab 5 000 gegen Kurvenschnitt bei ca. 10 000 Stück | unklar |
| 22 | UF 100, UF 101 | „Isostatisches axiales Pressen“ zu Bild mit axialem Pressen; Einheit T_Sinter | unklar |
| 23 | UF 21, 74, 95–101 | leere Lücken | unklar, siehe 12 |
| 24 | FGK 29 | Prozente Rad-/Ritzelwelle vertauscht; Anteile von Dichtungen und Rüsten passen nicht zu den Beträgen; ohne Währung | aus den Beträgen der Folie neu rechnen (geprüft: nachgerechnet) |
| 25 | FGK 53 | CO₂-Fußabdruck „in Tonnen Kohlenstoff“ | unklar; üblich t CO₂-Äquivalent (aus dem Gedächtnis) |
| 26 | FGK 102 | eutektisch mit Erstarrungsbereich | eutektisch = ein Erstarrungspunkt; die Mitschrift des Nutzers stimmt |
| 27 | FGK 96 / FGK 114 | R_i = 0,5…1,0 · s_1 gegen r ≤ s/3; s nicht definiert | unklar |
| 28 | FGK 140–142 | „Großbuchstabe“ bei Zahlengraden; RMAG/RMA; DIN EN ISO 8062-3 / DIN ISO 8062 | gemeint DCTG/GCTG; unklar |
| 29 | FGK 142 | Zeile 160–250 mm, Grad D: 0,1 | Vermutung 1,1 (Nachbarn 0,8 und 1,3 [FGK 142]); Norm prüfen |
| 30 | FGK 159 | PETG als teilkristallin | unklar; meist amorph (aus dem Gedächtnis) |
| 31 | FGK 177 | 50–400 µm gegen 20–75 % von D | passt nur bei D 0,25–0,53 mm (geprüft: nachgerechnet) |
| 32 | FGK 199 | Text Innendurchmesser, Formel Radius | unklar |
| 33 | FGK 202–219 | E-Cu-Wert einstellig; Onlinetool ohne URL [FGK 207]; falsche Wegweiser [FGK 208]; v-Tabelle laut Kopf zurückgezogen [FGK 219] | unklar |
| 34 | FGK 7 | Plan-Seitenzahlen passen nicht zur Fassung bis FGK 224; Kap. 5/6 fehlen; in der Labor-Woche lag laut Bestandsliste der 3D-Gastvortrag | unklar |
| 35 | FGK 6 | Hilfsmittel „keine“ gegen Deckblatt mit Taschenrechner | Taschenrechner erlaubt (Nutzer, 28.12.2026) |
| 36 | FGK 90, viele Bilder | mit KI-Hilfe formuliert, „AI MODIFIED“ | Bilddetails prüfen |
| 37 | EN, FGK, GV | FDM: Wand 1–2 / 1 / 0,8 mm [EN 20, EN 32, FGK 174]; Grenzwinkel 15° [EN 20] gegen 45° [FGK 163]; Spalt beweglich 0,3–0,6 / 0,4 / 0,5 mm [EN 20, EN 32, FGK 172]; Toleranz ±0,15 % [EN 32] gegen ±0,5 % [EN 40] | unklar; FGK als Vorlesungsstand nehmen |
| 38 | EN 26–40 | weitere Zahlenwidersprüche (SLA, SLS, Polyjet, SLM) zwischen Regel- und Vergleichstabelle | unklar |
| 39 | EN 27–36 | „fissile“; Einheit fehlt [EN 28]; „SLA (STL)“; „Delay“ = Verzug; SLS mit „UV-Laser“, MJF mit „UV-Lampe“ | unklar, andere Quelle prüfen |
| 40 | GV 20 | Anhang kündigt fehlende Seiten an | unklar |
| 41 | mehrere | Tippfehler, z. B. „Spannsätze“ [FGK 132], „Mindestwanstärke“ [FGK 94], „Soidus“ (Mitschrift [FGK 102]) | Spannansätze usw.; nicht übernehmen |
| 42 | UF 26–27, FGK 80, FGK 140–142 | Formschräge und Schwindmaß nach DIN EN 12890; Gusstoleranzen mit DCTG 1–16, also nach der älteren Ausgabe von DIN EN ISO 8062-3 | Heute gilt DIN EN ISO 8062-3:2023-05 (ersetzt 2008-09): neu mit Formschrägen-Tabellen für Hand- und Maschinenformen, Kokillen-, Druck- und Feinguss; DCTG 16 ist durch DCTG 15wt ersetzt (geprüft: Änderungsvermerk bei DIN Media). Für die Klausur zählt die gestellte Tabelle |

## 12 Offene Fragen an den Nutzer
1. *Teils beantwortet (28.12.2026):* Taschenrechner ist erlaubt (Folie: keine Hilfsmittel; altes Deckblatt: Taschenrechner [FGK 6]). Offen: Gibt es ein Muster der gestellten Formelsammlung?
2. *Beantwortet (28.12.2026): Folien noch nicht ausgegeben; Inhalt aus einer Zusammenfassung des Nutzers in [konstruktion-teil2.md](konstruktion-teil2.md).* Hast du die fehlenden Unterlagen oder kommen sie noch: FGK Kap. 5 und 6, Fertigungsverfahren Kap. 0 und 2–6, Urformen Teil II (Rest Pulvermetallurgie), Folien des Blech-Gastvortrags?
3. *Teils beantwortet (28.12.2026): zwei alte Prüfungen, Aufbau und Punkte in [konstruktion-teil2.md](konstruktion-teil2.md), Abschnitt 1; die Originale lagen nicht vor.* Hast du die alte Klausur, deren Deckblatt [FGK 6] zeigt, oder Übungen mit Lösungen, etwa zu [FGK 24], [FGK 88], [FGK 113]?
4. *Beantwortet (28.12.2026): unsicher, ob es drankommt; wenn ja, werden Tabellen gestellt.* Laut Startauftrag gehört „Technisches Zeichnen mit Toleranzen und Passungen“ zum Modul, in den Unterlagen fehlt es aber. Gibt es dazu Folien? Davon hängt ab, wie weit ISO-Passungen und Maßketten in die App kommen (das Werkzeug W7 ist schon beschrieben).
5. Was wurde zu den leeren Lücken gesagt: [UF 21] letzter Kasten, [UF 74] FFF-Genauigkeit, [UF 95–101] Legende, Prozesskette, Pulvereigenschaften, Sinterstufen; und zur Entscheidung A/B [GL 17]?
6. *Beantwortet (28.12.2026): härtet durch Wärme.* Hot-Box [UF 28]: Wurde in der Vorlesung „bei Raumtemperatur“ gesagt, oder gehört das zum Cold-Box-Verfahren?
7. *Beantwortet (28.12.2026): in Kelvin.* Sintertemperatur [UF 101]: Wurde in °C oder in Kelvin gerechnet?
8. Rentabilität [GL 19]: voller oder mittlerer Kapitaleinsatz? Enthalten die Herstellkosten [GL 11] das Material?
9. Welche Werte gelten bei Widersprüchen (Mindestwand [UF 19] gegen [FGK 94], FDM-Werte EN/FGK)? Sind englische Folien und Gastvortrag prüfungsrelevant?
10. Steht in deiner Unterlage bei der RMA-Tabelle, Zeile 160–250 mm, Grad D, wirklich 0,1 [FGK 142]?
11. Projektaufgabe Halter: genauer Aufgabentext, Abgabetermin, zählt sie für die Note? Dein Entwurf nutzt 40 % Infill [HE Bl. 4], das Skript nennt 50 % für Verschraubungsbereiche [FGK 168]. Absicht?
12. Hast du „Durchlaufdefizit“ [GL 4] und „Zapfen“ [UF 48] so aus der Vorlesung übernommen?
