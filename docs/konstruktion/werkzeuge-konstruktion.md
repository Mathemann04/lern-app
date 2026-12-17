# Werkzeuge und Nachschlagewerk Konstruktion 1 für M16 (Stand 09.12.2026)

> **Hinweis zur Veröffentlichung (17.12.2026):** Diese Notiz entstand im claude.ai-Projekt des Nutzers und ist für das öffentliche Repo umgebaut: ohne Namen, ohne Dateinamen der Unterlagen und ohne Zahlen aus Übungen, Skriptbeispielen oder Aufgabenzeichnungen. An deren Stelle stehen eigene Beispiele, neu gerechnet. Fundstellen (Skript und Folie) bleiben, damit man die Stelle in den eigenen Unterlagen findet. Verweise auf `claude/…` meinen Dokumente im claude.ai-Projekt, die nicht im Repo liegen; die Konstruktion-Notizen selbst liegen im Repo unter `docs/konstruktion/`. Meilenstein-Nummern sind die des claude.ai-Projekts; im Repo ist Konstruktion 1 der Meilenstein M15 ([PLAN-M15.md](../PLAN-M15.md)).
>
> M16 („Werkzeuge“ und „Nachschlagewerk“) ist eine Nummer des claude.ai-Projekts. Im Repo gibt es dafür noch keinen eigenen Meilenstein; das Nachschlagewerk der App allgemein ist M12 in [ROADMAP.md](../ROADMAP.md).

Geschrieben im Projekt-Chat zu Konstruktion 1, nachdem der Nutzer entschieden hat, alle Ideen auszuarbeiten. Grundlage ist [konstruktion-unterlagen.md](konstruktion-unterlagen.md) (Fundstellen wie dort: GL, UF, FGK, GV, EN, HE). Schwester-Notizen: [simulator-bauauftraege-konstruktion.md](simulator-bauauftraege-konstruktion.md) (Simulatoren K1 bis K6) und [lernaufgaben-konstruktion.md](lernaufgaben-konstruktion.md) (Lernaufgaben L1 bis L9).

So wird die Notiz benutzt: Die PC-Sitzung, die M16 („Werkzeuge“ und „Nachschlagewerk“) baut, liest diese Notiz und baut die Werkzeuge einzeln. Je Werkzeug erst ein kurzer Plan, dann das OK des Nutzers. Wer ein Werkzeug als Seite im Stil der Simulatoren baut (wie Auftrag 15), nimmt zusätzlich den Gemeinsamen Teil der Bauaufträge.

## Entscheidungen

- 09.12.2026: Alle Werkzeuge W1 bis W8 werden ausgearbeitet.
- Für die Klausur sind genaue Zahlenwerte weniger wichtig (Hinweis aus der Vorlesung, laut Nutzer am 09.12.). Die Werkzeuge zeigen deshalb immer den Rechenweg, nicht nur das Ergebnis. Tabellenwerte gibt man ein wie in der Klausur, in der Tabellen und Diagramme gestellt werden [FGK 6].
- Vorschlag zur Reihenfolge: W1, W2, W3 zuerst (Rechenaufgaben der Klausur), dann W4, W5, W7, W6, W8. W8 wird erst fertig, wenn das Kapitel Trennen da ist.

## Gemeinsame Regeln für alle Werkzeuge

1. **Deutsch, ohne Netz, auf Handy und iPad.** Eingabe mit Dezimalkomma, Tausender mit schmalem Leerzeichen (62 608,7).
2. **Formelzeichen und Einheiten wie im Skript.** Jedes Ergebnis mit Einheit. Doppelt belegte Zeichen werden ausgeschrieben (FK = Fixkosten oder Fertigungskosten, siehe Abschnitt 3.1 der Übersicht).
3. **Rechenweg sichtbar.** Unter jedem Ergebnis klappt „So rechnet das Werkzeug“ auf: Formel, eingesetzte Zahlen, Zwischenergebnis, Ergebnis. Dazu „Wie verlässlich ist das?“ mit den Quellen.
4. **Normtabellen werden nicht abgeschrieben.** Wo das Skript einen Tabellenwert nimmt (DCT, RMA, Formschräge, Schwindmaß, c, k_R, v), gibt es ein Feld „Wert aus deiner Tabelle“. Wo eine geprüfte Formel die Tabelle ersetzt (v nach DIN 6935, ISO-Grundtoleranzen), rechnet das Werkzeug und zeigt die Gegenprobe.
5. **Hinweise bei typischen Fehlern.** Das Werkzeug erkennt Eingaben, die nach einem typischen Fehler aussehen (Abschnitt 8 der Übersicht), und sagt es in einem Satz. Beispiel: „Die Grenzstückzahl hat die Einheit Stück je Jahr, nicht Euro.“
6. **Beispiel zum Antippen.** Jedes Werkzeug hat ein bis drei fertige Beispiele mit eigenen Zahlen, keine Aufgaben aus dem Skript.
7. **Kein Quiz.** Üben gehört zu M15 (Lernaufgaben). Jedes Werkzeug verweist auf die passende Lernaufgabe und den Simulator.

---

## W1: Kostenvergleich und Wirtschaftlichkeit

Bezug: GL 11–19. Lernaufgabe L2.

**Zweck:** Alle Rechenschemata der Kostenrechnung aus der Vorlesung an einer Stelle, mit Bild der Kostengeraden.

**Teile (Reiter)**

1. Selbstkosten nach der Zuschlagskalkulation [GL 11]
2. Maschinenstundensatz K_MH [GL 12]
3. Abschreibung und kalkulatorischer Zins [GL 13]
4. Break-even [GL 14]
5. Kostenvergleich zweier Varianten mit Grenzstückzahl S_G [GL 16–17]
6. Gewinnvergleich [GL 18]
7. Rentabilität und Amortisation [GL 19]

Reiter 3 bis 7 können verkettet werden: Die Werte aus Reiter 3 fließen in Reiter 5, dessen Ergebnis in 6 und 7.

**Eingaben und Rechenweg**

- Zuschlagskalkulation: FM, MGK in % auf FM, FL, FGK in % auf FL, SEK, EKK, VwGK, VtGK. MK = FM + MGK; Fertigungskosten = FL + FGK; HK; SK = Summe. Schalter, ob die Herstellkosten das Material enthalten (Folie uneindeutig, Abschnitt 11 Nr. 3 der Übersicht; Lehrbuchform HK = MK + Fertigungskosten + SEK, aus dem Gedächtnis).
- Maschinenstundensatz: K_1 bis K_5 in €/Jahr, Nutzungszeit T_N = T_HZ + T_LE + T_LA in h/Jahr. K_MH = (K_1 + … + K_5) / T_N. Hinweis, wenn jemand T_G einsetzt.
- Abschreibung: AfA = Anschaffungskosten / Nutzungsdauer. Kalkulatorischer Zins auf den mittleren Wert: Z = i · Anschaffungskosten / 2 [GL 13].
- Break-even: x_BE = K_fix / (p − K̃_var). Hinweis, wenn p ≤ K̃_var (dann gibt es keinen).
- Kostenvergleich: FK_j = AfA + Z + sonstige Fixkosten, VK_j = Summe der variablen Kosten je FE. S_G = (FK_1 − FK_2) / (VK_2 − VK_1) in FE/Jahr. Kosten je FE und Jahreskosten bei geplanter Menge, Auslastung = Menge / Kapazität. Warnung, wenn die Menge über der Kapazität liegt.
- Gewinnvergleich: ΔG = (E_1 − K_1) − (E_2 − K_2).
- Rentabilität: R = G / KE · 100 in %. Schalter KE = Anschaffungskosten oder mittleres Kapital (offen, Frage 8 der Übersicht).
- Amortisation: AZ = KE / RF mit RF = Gewinn + AfA + kalkulatorischer Zins auf Eigenkapital. Ampel AZ gegen Nutzungsdauer.

**Zu sehen:** Kostengeraden beider Varianten über der Menge, Schnittpunkt bei S_G, senkrechte Linien für Kapazitätsgrenzen und geplante Menge, Flächen „A billiger“ und „B billiger“. Beim Break-even: Erlösgerade, Kostengerade, Gewinnzone.

**Gegenproben** (geprüft: nachgerechnet, Abschnitt 6.1 der Übersicht)

- Eigenes Beispiel Fräsmaschine A und B, Art wie GL 17 (Abschnitt 6.1.5 der Übersicht): FK 15 000 und 29 400 €/Jahr, VK 0,67 und 0,44 €/FE → S_G = 62 608,7 FE/Jahr. Bei 60 000 FE/Jahr: 0,920 und 0,930 €/FE, Jahreskosten 55 200 und 55 800 €, Auslastung 80,00 und 54,55 % (Kapazität 75 000 und 110 000 FE/Jahr). Bei S_G kosten beide 56 947,8 €/Jahr.
- K_MH: 24 000 €/Jahr bei T_N = 1600 h/Jahr → 15,00 €/h (mit T_G = 2000 h käme fälschlich 12,00 €/h).
- Break-even: K_fix = 15 000 €/Jahr, K̃_var = 0,67 €/FE, p = 0,97 €/FE → 50 000 FE/Jahr.
- Rentabilität: G = 3000 €/Jahr, KE = 90 000 € → 3,33 % (mit mittlerem Kapital 6,67 %).
- Amortisation: RF = 16 600 €/Jahr → AZ = 5,4 Jahre.
- Druck gegen Spritzguss (gewählte Zahlen): FK 0 und 6000 €, VK 30 und 2 €/Stück → S_G = 214,3 Stück.

**Was es schon gibt:** Allgemeine Break-even-Rechner und Kostenrechner für 3D-Druck. Keiner rechnet das Schema der Vorlesung mit zwei Maschinen, Kapazitätsgrenze und Rechenweg.

**Grenzen:** Statische Verfahren wie in der Vorlesung. Keine Abzinsung, keine Steuern.

## W2: Blechabwicklung, Mindestbiegeradius, Rückfederung

Bezug: FGK 184–224. Simulator K2, Lernaufgabe L8.

**Zweck:** Zuschnittlänge eines gebogenen Blechteils, kleinster Biegeradius und Werkzeugradius für die gewünschte Form.

**Teile**

1. Gestreckte Länge: L = a + b + c + … − n · v. Eingabe der Schenkel als Außenmaße, s_0, r_i, Zahl der Biegungen n. v wahlweise aus dem Feld „Wert aus deiner Tabelle“ oder aus der Formel nach DIN 6935 für 90°.
2. Mindestbiegeradius: r_i,min = c · s_0, c aus dem Feld. Schalter Walzrichtung: längs etwa 0,5 · s_0 mehr [FGK 195].
3. Rückfederung: Eingabe r_i,2, α_2, s_0 und k_R (Feld). Ausgabe r_i,1 = k_R · (r_i,2 + s_0/2) − s_0/2 und α_1 = α_2 / k_R [FGK 201]. Ohne k_R: Modellwert aus R_e, E und s_0 wie in K2, deutlich als Modellwert gekennzeichnet.
4. Prüfungen: Lochabstand x ≥ r_i + 1,5 · s_0 [FGK 213], Stufe y_min = 1,2 · s_0 [FGK 205], Schenkel b_min ≈ 4 · r_i [FGK 206].

**Rechenweg v für 90°:** v = 2 · (r_i + s_0) − π/2 · (r_i + k · s_0/2), k = 0,65 + 0,5 · lg(r_i/s_0) für r_i/s_0 ≤ 5, sonst k = 1 (Formel aus dem Gedächtnis, gegen alle 80 Tabellenwerte im Skript nachgerechnet, größte Abweichung 0,06 mm; geprüft: nachgerechnet). Vor dem Einbau an der Norm prüfen.

**Zu sehen:** Abwicklung maßstäblich mit Biegelinien, daneben das gebogene Teil, Rechenweg.

**Gegenproben** (geprüft: nachgerechnet)

- v: (r_i; s_0) = (4; 2) → 4,46 mm; (2; 2) → 3,84; (10; 2) → 6,72; (1; 1) → 1,92; (6; 3) → 6,69.
- Z-Profil 30 / 40 / 20 mm, s_0 = 2 mm, r_i = 4 mm, n = 2 → L = 81,08 mm (mit dem Tabellenwert 4,5 mm: 81,0 mm).
- U-Profil 40 / 60 / 40 mm, s_0 = 3 mm, r_i = 6 mm, v = 6,7 mm → L = 126,6 mm.
- Rückfederung mit k_R = 0,96, r_i,2 = 20 mm, s_0 = 2 mm, α_2 = 90° → r_i,1 = 19,16 mm, α_1 = 93,75°.
- s_0 = 2 mm, r_i = 4 mm: x ≥ 7 mm, y_min = 2,4 mm, b_min ≈ 16 mm.

**Hinweise bei typischen Fehlern:** v addiert statt abgezogen; v nur einmal statt n-mal; Innenmaße statt Außenmaße; Tabelle für andere Winkel als 90°; α_1 = α_2 · k_R statt α_2 / k_R; r_i,1 und r_i,2 vertauscht.

**Was es schon gibt:** Viele Biegezugabe-Rechner, meist englisch mit K-Faktor. Keiner mit Ausgleichswert nach DIN 6935, k_R wie im Skript und den Gestaltungsregeln.

**Grenzen:** Nur 90°-Biegungen gerechnet. Andere Winkel erst nach Prüfung der Formel.

## W3: Gussteil-Zugaben – vom Fertigteil zum Modell

Bezug: UF 24–27 (Modellzugaben, Zeichnungskette, Formschräge, Schwindmaß), FGK 80–82 (Formschräge), FGK 126 (Dauerform), FGK 131 (Bearbeitungszugabe), FGK 139–142 (Gusstoleranzen). Simulator K4, Lernaufgabe L5.

**Zweck:** Aus einem Fertigmaß Schritt für Schritt Rohmaß, Grenzmaße und Modellmaß bauen, wie in der Zeichnungskette des Skripts (Fertigteil → Rohteil → Modell) [UF 25].

**Eingaben**

- Fertigmaß F und Art: Außenmaß beidseitig bearbeitet, Innenmaß beidseitig bearbeitet, einseitig bearbeitet, unbearbeitet.
- RMA aus deiner Tabelle (Zeile nach dem größten Maß des fertigen Teils [FGK 142]).
- DCT aus deiner Tabelle (Zeile nach dem Nennmaß, Spalte DCTG; Wanddicken einen Grad höher [FGK 141]).
- Schwindmaß S in % aus deiner Tabelle.
- Formschräge: Höhe H und Winkel α oder Schrägenmaß T.

**Rechenweg**

- Rohmaß (aus dem Gedächtnis, an DIN EN ISO 8062-3 prüfen): außen R = F + 2 · RMA + DCT/2; innen R = F − 2 · RMA − DCT/2; einseitig R = F + RMA + DCT/2.
- Grenzmaße des Rohteils: R ± DCT/2. DCT ist die ganze Toleranz [FGK 141].
- Modellmaß: L_M = L · (1 + S/100) (aus dem Gedächtnis); daneben die andere Form L / (1 − S/100).
- Formschräge: T = H · tan α; α = arctan(T/H). Kokille: mindestens 1 : 100, also 0,57° [FGK 126].

**Zu sehen:** Schnitt durch ein einfaches Teil mit drei Konturen übereinander: Fertigteil, Rohteil mit Zugaben und Toleranzfeld, Modell mit Schwindmaß und Schräge. Die Zugaben sind farbig und bemaßt.

**Zahlen und Norm-Ausgabe**

- Das Skript nennt DIN EN 12890 für Formschräge und Schwindmaß und DIN EN ISO 8062-3 für die Toleranzen [UF 26–27, FGK 80, FGK 140–142].
- Die heutige Ausgabe ist DIN EN ISO 8062-3:2023-05. Sie ersetzt die Ausgabe 2008-09, enthält neu Formschrägen-Tabellen für Handformen, Maschinenformen, Kokillen-, Druck- und Feinguss, und ersetzt den Grad DCTG 16 durch DCTG 15wt (geprüft: Änderungsvermerk bei DIN Media). Das Werkzeug fragt deshalb nicht nach Tabellenwerten aus einer bestimmten Ausgabe, sondern nach dem Wert aus der Tabelle, die man vor sich hat. In „Wie verlässlich ist das?“ steht der Hinweis auf die neue Ausgabe.

**Gegenproben** (geprüft: nachgerechnet)

- 35 mm, DCTG 8, DCT = 1,3 mm (Tabelle [FGK 141]) → Grenzmaße 34,35 bis 35,65 mm.
- Welle außen F = 80 mm, RMA = 1,4 mm, DCT = 2,2 mm (frei gewählt) → R = 83,9 mm. Bohrung innen F = 40 mm mit denselben Werten → R = 36,1 mm.
- Deckel, eigene Zahlen (Art wie FGK 131): Außen roh 106 → fertig 100 mm bedeutet 3 mm Zugabe je Seite.
- Modellmaß 200 mm: GJL (1,0 %) → 202,00 mm; Stahlguss (2,0 %) → 204,00 mm.
- Formschräge: H = 30 mm, T = 1,0 mm → α = 1,91°. H = 60 mm, α = 1° → T = 1,05 mm. Kokille 1 : 100 bei H = 50 mm → T = 0,5 mm.

**Hinweise bei typischen Fehlern:** Schwindmaß abgezogen statt zugeschlagen; DCT als ±-Wert gelesen; Wanddicke ohne nächsthöheren Grad; RMA nur einmal statt je Seite; Schräge so angetragen, dass die Bearbeitungszugabe verschwindet [FGK 81].

**Was es schon gibt:** Kaum etwas frei; die Tabellen stehen nur in den Normen.

**Grenzen:** Rohmaß-Formeln aus dem Gedächtnis, bis zur Prüfung an der Norm so auf der Seite kennzeichnen. Form- und Lagetoleranzen (GCTG) nur als Begriff.

## W4: 3D-Druck – Regeln je Verfahren, Schichten, Druckzeit, Toleranz

Bezug: FGK 151–183, UF 55–93, GV 3–18, EN 5–40, HE. Simulator K3, Lernaufgabe L6.

**Zweck:** Nachschlagen, welche Regeln für welches Verfahren gelten, und schnell rechnen: Schichtzahl, Druckzeit, sinnvolle Schichthöhe, Toleranz.

**Teil 1: Regeltabelle zum Nachschlagen**

- Je Verfahren (FDM, SLA, SLS, MJF, Polyjet, SLM, EBM): kleinste Wand, kleinstes Loch, ab wann Stützen nötig, Spalt für bewegliche Teile, Genauigkeit. Jede Zahl mit Fundstelle (FGK, EN, GV, UF).
- Die Unterlagen widersprechen sich an mehreren Stellen (Abschnitt 11 Nr. 37 und 38 der Übersicht, zum Beispiel FDM-Wand 0,8 / 1 / 1 bis 2 mm, Grenzwinkel 45° gegen 15° im Versuchsdrucker). Die Tabelle zeigt beide Werte mit Fundstelle und sagt, welcher als Vorlesungsstand gilt (FGK).
- Allgemeine Regeln mit Grund (aus Abschnitt 5.3 der Übersicht): Last in der Schichtebene; Unterkante mit 45°-Fase statt Radius; waagrechte Bohrung als Tropfen; Einlegemuttern statt gedruckter Gewinde; Spiel vorsehen, weil es keine Toleranznorm für den 3D-Druck gibt.

**Teil 2: Rechner**

- Schichtzahl n = H / h.
- Sinnvolle Schichthöhe aus der Düse: 20 bis 75 % von D [FGK 177]. D = 0,4 mm → 0,08 bis 0,30 mm.
- Druckzeit aus einem bekannten Druck: t ≈ t_0 · h_0 / h (eigene Form der Aussage im Skript, dass die Zeit etwa umgekehrt zur Schichthöhe fällt [FGK 177]).
- Toleranz bei Angaben der Form „± p %, mindestens ± T_min“: T(L) = max(p · L ; T_min), Grenzlänge L* = T_min / p (eigene Deutung, Abschnitt 6.4 der Übersicht).
- Kosten je Teil: Druckstunden mal Stundensatz plus Material. Stundensatz frei einzugeben; der Gastvortrag nennt gut 20 €/h [GV 5].
- Wandstärke als Vielfaches der Strangbreite: Zahl der Bahnen = Wand / Strangbreite, Hinweis wenn nicht ganzzahlig.

**Gegenproben** (geprüft: nachgerechnet)

- Eigene Zahlen: 40 min bei 0,2 mm → vorhergesagt 53,3 min bei 0,15 mm und 28,6 min bei 0,28 mm. Die Testreihe im Skript liegt höchstens etwa 3 % neben einer solchen Vorhersage [FGK 177].
- 36 mm Bauhöhe, 0,2 mm → 180 Schichten; Holm des Halters 6 mm = 15 Bahnen à 0,4 mm [HE Bl. 1, 4].
- SLS ± 0,3 %, mindestens ± 0,3 mm [UF 84 hs, Mitschrift]: L* = 100 mm; bei 200 mm ± 0,6 mm; bei 60 mm ± 0,3 mm.
- Kosten: 3 h zu 20 €/h und 40 g zu 0,03 €/g → 61,20 € (gewählte Zahlen).

**Was es schon gibt:** Regeln verstreut bei Herstellern und Dienstleistern; Kostenrechner für 3D-Druck. Eine Tabelle mit den Werten der Vorlesung und ihren Widersprüchen gibt es nicht.

**Grenzen:** Alle Grenzwerte hängen vom Drucker ab. Das Werkzeug sagt das bei jeder Zahl.

## W5: Nachschlagewerk Fertigungsverfahren

Bezug: GL 20–31, UF 1–101, FGK 14–15, 41–42, 64–66, 152, 185. Lernaufgaben L1, L3, L6, L7, L9.

**Zweck:** Ein Ort zum Nachschlagen, mit Suche und Querverweisen. Alle Texte in eigenen Worten (Abschnitte 3 und 4 der Übersicht sind die Vorlage).

**Einträge**

1. **DIN 8580 als Baum.** Sechs Hauptgruppen mit Zusammenhalt (schaffen, beibehalten, vermindern, vermehren) [GL 23, FGK 15]. Darunter die Gruppen. Sicher aus den Unterlagen: Umformen 2.1 bis 2.5 nach der Beanspruchung [FGK 185]; Trennen 3.1 Zerteilen bis 3.6 Reinigen mit dem Beispielpfad Honen [GL 24]; Urformen mit 1.10 additive Fertigung [UF 55, FGK 64]. Die übrigen Gruppennamen aus GL 26–31 übernehmen (Normbegriffe) und an DIN 8580:2022-12 prüfen. Lücken und Widersprüche (Abschnitt 11 Nr. 7 bis 10 der Übersicht) als Hinweis am Eintrag.
2. **Steckbriefe der Gießverfahren:** Sand (Hand- und Maschinenformen), Maskenformen, Feinguss, Vollformguss, Kokille, Niederdruck, Druckguss (Warm- und Kaltkammer), Schleuderguss, Strangguss. Felder: Prinzip, Form und Modell (verloren oder dauerhaft), Werkstoffe, Teilegröße, Stückzahl, kleinste Wand, Genauigkeit, Rauheit, Vor- und Nachteile, Beispielteil, Fundstelle.
3. **Steckbriefe der additiven Verfahren** nach DIN EN ISO/ASTM 52900: BJT, DED, MEX, MJT, PBF, VPP mit den bekannten Verfahren darunter (FDM, SLS, MJF, SLM, EBM, SLA, DLP, Polyjet).
4. **Pulvermetallurgie:** Kette, Einsatz, Grenzen [UF 94–101].
5. **Rauheit je Verfahren:** Bereiche aus dem Diagramm im Skript ablesen [FGK 41–42] und als Balken zeigen; jede Zahl mit Fundstelle. Bereits abgelesen: Sandguss Ra 12,5 bis über 50 µm, Feinguss 1,6 bis 4 µm, Druckguss 0,8 bis 25 µm [FGK 41].
6. **Toleranzgrade je Verfahren** (Ergänzung, nicht im Skript): Läppen und Honen IT4 bis IT5, Rundschleifen IT5 bis IT7, Reiben IT6 bis IT10, Drehen IT7 bis IT13, Fräsen und Bohren IT10 bis IT13 (geprüft: Übersicht bei Wevolver). Als Richtwerte kennzeichnen.
7. **Begriffe und Formelzeichen** aus Abschnitt 3 der Übersicht, mit Verweis auf die Seite, wo sie gebraucht werden.

**Zu sehen:** Suchfeld, Baum zum Aufklappen, Karten. Bei jedem Verfahren: „Dazu üben“ (L…) und „Dazu simulieren“ (K…).

**Grenzen:** Nur die Verfahren, die in den Unterlagen vorkommen. Umformen außer Blech, Trennen, Fügen und Beschichten kommen dazu, sobald die Kapitel da sind.

## W6: Gewinde und Kernloch

Bezug: Projektaufgabe Halter (ein Regel- und ein Feingewinde) [HE Bl. 1, 4], Einlegemuttern beim 3D-Druck [FGK 173]. Nicht im Skript, aber im Alltag ständig gebraucht.

**Zweck:** Zu einem metrischen Gewinde Steigung, Kernlochbohrer, Kerndurchmesser und Spannungsquerschnitt nachschlagen.

**Inhalt**

- Tabelle der metrischen Regelgewinde M3 bis M24 mit Steigung P und Kernlochbohrer nach DIN 336 (geprüft, mehrere Tabellen: RS Online, Landesbildungsserver Baden-Württemberg, Baustoffshop, Paradur-Katalog):

  | Gewinde | M3 | M4 | M5 | M6 | M8 | M10 | M12 | M14 | M16 | M20 | M24 |
  |---|---|---|---|---|---|---|---|---|---|---|---|
  | Steigung P in mm | 0,5 | 0,7 | 0,8 | 1 | 1,25 | 1,5 | 1,75 | 2 | 2 | 2,5 | 3 |
  | Kernloch in mm | 2,5 | 3,3 | 4,2 | 5,0 | 6,8 | 8,5 | 10,2 | 12,0 | 14,0 | 17,5 | 21,0 |

- Faustregel Kernloch ≈ d − P mit Hinweis, wo die Norm abweicht (M12: 10,25 gegen 10,2 mm).
- Feingewinde: Eingabe d und P, Kernloch nach der Faustregel (M20 × 1,5 → 18,5 mm; so auch im Entwurf des Halters [HE Bl. 1]).
- Rechner nach DIN 13 (Formeln aus dem Gedächtnis, an der Norm prüfen): Flankendurchmesser d_2 = d − 0,6495 · P; Kerndurchmesser Mutter D_1 = d − 1,0825 · P; Kerndurchmesser Bolzen d_3 = d − 1,2269 · P; Spannungsquerschnitt A_s = π/4 · ((d_2 + d_3)/2)².
- Später: Durchgangslöcher nach ISO 273 (fein, mittel, grob) und Schlüsselweiten, nur mit geprüfter Quelle.

**Gegenproben** (geprüft: nachgerechnet und mit Tabellen verglichen)

- M10: d_2 = 9,026 mm, D_1 = 8,376 mm, d_3 = 8,160 mm, A_s = 57,99 mm². Stimmt mit einem Gewinderechner (9,026 mm; 57,99 mm²) und einer Gewindetabelle (D_1 8,376; d_3 8,16) überein.
- M12: D_1 = 10,106, d_3 = 9,853 mm. M16: D_1 = 13,835, d_3 = 13,546 mm. Beide wie in der Gewindetabelle.

**Grenzen:** Nur metrisches ISO-Gewinde. Gewindetoleranzen (6H, 6g) nur als Begriff.

## W7: Passungsrechner nach ISO 286

Bezug: Nicht in den vorliegenden Unterlagen. Laut Startauftrag gehört „Technisches Zeichnen mit Toleranzen und Passungen“ zum Modul. Toleranzregeln aus der Einführung [FGK 39–40]. Lernaufgabe: folgt, wenn die Unterlagen zum Technischen Zeichnen da sind.

**Zweck:** Zu Nennmaß und Toleranzklassen von Bohrung und Welle die Abmaße, Grenzmaße und die Art der Passung zeigen.

**Eingaben:** Nennmaß bis 500 mm; Bohrung (zuerst H, später weitere), Welle (d, e, f, g, h, js, k, m, n, p), Grundtoleranzgrad IT5 bis IT11.

**Ausgaben:** oberes und unteres Abmaß von Bohrung und Welle, Grenzmaße, Höchst- und Mindestspiel bzw. -übermaß, Art der Passung (Spiel, Übergang, Übermaß), Balkenbild der Toleranzfelder um die Nulllinie.

**Rechenweg**

- Nennmaßbereich bestimmen, geometrisches Mittel D = √(D_1 · D_2).
- Toleranzfaktor i = 0,45 · D^(1/3) + 0,001 · D in µm (geprüft: Engineers Edge, Rechner-Portal). IT5 = 7 · i, IT6 = 10 · i, IT7 = 16 · i, IT8 = 25 · i, IT9 = 40 · i, IT10 = 64 · i, IT11 = 100 · i (aus dem Gedächtnis; die Näherung T = 10^(0,2 · (n − 1)) · i ist geprüft: Rechner-Portal). Danach nach den Rundungsregeln der Norm runden.
- Grundabmaße der Welle (Formeln aus dem Gedächtnis): d: −16 · D^0,44; e: −11 · D^0,41; f: −5,5 · D^0,41; g: −2,5 · D^0,34; h: 0; k (IT4 bis IT7): +0,6 · D^(1/3); n: +5 · D^0,34.
- Empfehlung für den Bau: Die Grundtoleranzen als Tabelle aus einer freien Quelle speichern (zum Beispiel Wikibooks „Technisches Zeichnen/Grundtoleranzen“) und die Formeln nur als Erklärung und Gegenprobe nutzen. Für die Grundabmaße eine geprüfte freie Tabelle suchen; jede Zelle, die nicht aus einer Quelle stammt, gegen die Formeln oben prüfen.

**Gegenproben**

- Formel gegen Tabelle (geprüft: nachgerechnet und mit Wikibooks verglichen): 18 bis 30 mm: i = 1,307 µm, IT6 = 13,1 → 13, IT7 = 20,9 → 21, IT8 = 32,7 → 33, IT9 = 52, IT10 = 84, IT11 = 130 µm. 30 bis 50 mm: i = 1,561 µm, IT6 = 15,6 → 16, IT7 = 25, IT8 = 39, IT9 = 62, IT10 = 100, IT11 = 156 → 160 µm.
- Grundabmaße aus den Formeln, 30 bis 50 mm: d −80, e −49 → −50, f −25, g −9, k +2, n +17 µm. 18 bis 30 mm: d −64 → −65, e −40, f −20, g −7, k +2, n +15 µm. Tabellenwerte g6 für 30 bis 40 mm (−9 / −25 µm) und p6 für 18 bis 30 mm (unteres Abmaß +22 µm) sind geprüft (Recherche 08. und 09.12., Händler- und Lehrseiten); die übrigen Tabellenwerte sind aus dem Gedächtnis.
- Passungen (geprüft: nachgerechnet): 35 H7/g6 → Spiel 9 bis 50 µm. 30 H7/g6 → Spiel 7 bis 41 µm. 30 H7/p6 → Übermaß 1 bis 35 µm. 40 H7/k6 → von 18 µm Übermaß bis 23 µm Spiel (Übergangspassung).
- 20 H7 = 20,000 bis 20,021 mm (geprüft: Wevolver).

**Ergänzung Allgemeintoleranzen:** ISO 2768-1 (f, m, c, v) als kleine Tabelle, nur mit geprüfter freier Quelle. Werte aus dem Gedächtnis (Klasse m: über 6 bis 30 mm ± 0,2 mm; über 30 bis 120 mm ± 0,3 mm) vor dem Einbau prüfen.

**Was es schon gibt:** Viele gute Passungsrechner (zum Beispiel MESYS, igus, Rechner-Portal). Unser Vorteil ist nur, dass er ohne Netz in der App liegt, den Rechenweg zeigt und mit den Lernaufgaben verknüpft ist.

**Grenzen:** Nennmaß bis 500 mm, Auswahl der Toleranzklassen. Form- und Lagetoleranzen fehlen.

## W8: Schnittdatenrechner Drehen, Fräsen, Bohren

Bezug: Nicht in den vorliegenden Unterlagen (FGK Kap. 5 und das LV-Kapitel Trennen fehlen). Der Nutzer kennt die Verfahren aus der Werkstatt. Formelzeichen erst festlegen, wenn das Kapitel Trennen da ist.

**Zweck:** Drehzahl, Vorschubgeschwindigkeit, Hauptzeit, Schnittkraft und Leistung aus den Schnittdaten.

**Rechenweg**

- Drehzahl n = 1000 · v_c / (π · d) in 1/min (v_c in m/min, d in mm). Umgekehrt v_c = π · d · n / 1000.
- Vorschubgeschwindigkeit: Drehen und Bohren v_f = f · n; Fräsen v_f = f_z · z · n (in mm/min).
- Hauptzeit t_h = L / v_f.
- Schnittkraft beim Drehen nach Kienzle: Spanungsdicke h = f · sin κ, Spanungsbreite b = a_p / sin κ, k_c = k_c1.1 · h^(−m_c), F_c = k_c · b · h. Schnittleistung P_c = F_c · v_c / 60 000 in kW (F_c in N, v_c in m/min).
- k_c1.1 und m_c aus dem Feld „Wert aus deiner Tabelle“. Beispielwerte siehe unten, deutlich als Beispiele gekennzeichnet.
- Fräsen mit mittlerer Spanungsdicke und Bohren mit Schnittkraft je Schneide: erst einbauen, wenn das Skript die Formeln zeigt.

**Zahlen**

- Beispielwerte für k_c1 (Spanungsdicke 1 mm) nach Sandvik, wiedergegeben bei Wikipedia (geprüft): unlegierter Stahl unter 0,55 % C 1500 N/mm², m_c = 0,25; über 0,55 % C 1700 N/mm²; niedriglegiert 1700 N/mm²; Grauguss 1100 N/mm², m_c = 0,28; Aluminium 350 N/mm². Andere Seiten von Sandvik nennen 1600 N/mm² für Stahl mit 0,25 bis 0,55 % C (Recherche 08.12.). Die Werte unterscheiden sich je Quelle; deshalb zählt der Wert aus der gestellten Tabelle.
- Tabellenbuchwerte wie C45: k_c1.1 = 2220 N/mm², m_c = 0,14 (aus dem Gedächtnis) erst nach Prüfung.
- Schnittgeschwindigkeiten nur als Feld, keine eigenen Richtwerte (Herstellerangabe des Werkzeugs).

**Gegenproben** (geprüft: nachgerechnet)

- Drehen, d = 50 mm, v_c = 200 m/min → n = 1273 1/min; f = 0,3 mm → v_f = 382 mm/min; L = 100 mm → t_h = 15,7 s.
- Kienzle mit κ = 90°, a_p = 2 mm, f = 0,3 mm: k_c1.1 = 1600, m_c = 0,25 → k_c = 2162 N/mm², F_c = 1297 N, P_c = 4,32 kW. Mit 1500 → 1216 N, 4,05 kW. Mit 1700 → 1378 N, 4,59 kW.
- Gleiche Werte, κ = 45°: h = 0,212 mm, b = 2,828 mm, gleicher Spanungsquerschnitt 0,6 mm², aber k_c = 2358 N/mm² und F_c = 1415 N, weil die Späne dünner sind.
- Fräsen, D = 20 mm, z = 4, f_z = 0,1 mm, v_c = 150 m/min → n = 2387 1/min, v_f = 955 mm/min.
- Bohren des Kernlochs M10 (8,5 mm), v_c = 25 m/min → n = 936 1/min; f = 0,15 mm → v_f = 140 mm/min.

**Was es schon gibt:** Viele Hersteller-Rechner (zum Beispiel Hoffmann, Kennametal, Iscar, Sandvik). Unser Vorteil: ohne Netz, Formelzeichen der Vorlesung, Rechenweg, Kienzle sichtbar.

**Grenzen:** Kienzle gilt für den Spanwinkel der Tabellenwerte; Verschleiß, Kühlung und Werkzeugwinkel sind nicht berücksichtigt.

---

## Quellen (am 08. und 09.12.2026 gelesen)

- DIN EN ISO 8062-3:2023-05, Änderungsvermerk: https://www.dinmedia.de/de/norm/din-en-iso-8062-3/365969856 und https://www.dinmedia.de/en/standard/din-en-iso-8062-3/365969856
- DC01 bis DC07: https://d2zo35mdb530wx.cloudfront.net/_binary/UCPthyssenkruppBAMaterialsSchulte/0d00af0a-9cf3-47ff-b05e-a48e1bd1f810/Werkstoffdatenblatt-DC01-DC07.pdf
- Toleranzfaktor und IT-Formeln: https://engineersedge.com/mechanical,045tolerances/formulas_international_tolerance_it_grades__15523.htm und https://rechner-portal.de/bau-handwerk/holz-statik/toleranzrechner
- Grundtoleranzen als Tabelle: https://de.wikibooks.org/wiki/Technisches_Zeichnen/_Grundtoleranzen
- H7, Toleranzgrade je Verfahren, Beispielpassungen: https://www.wevolver.com/article/h7-tolerance-explained-iso-286-hole-tolerance-charts und https://www.wevolver.com/article/limits-fits-a-complete-guide-for-engineers
- Kernlochbohrer und Steigungen: https://de.rs-online.com/web/content/discovery-portal/produktratgeber/gewindebohrer-leitfaden, https://schule-bw.de/resolveuid/b32b701cd5404c9f9298ea1bf4c1ccbb, https://www.baustoffshop.de/infothek/?p=3787, https://www.mikrocontroller.net/attachment/598500/paradur_59.pdf
- Gewinderechner (M10, d_2 und A_s): https://rechner-portal.de/bau-handwerk/holz-statik/gewinderechner
- Spezifische Schnittkraft: https://en.wikipedia.org/wiki/Cutting_force_(machining) und https://www.sandvik.coromant.com/de-de/knowledge/materials/specific-cutting-force
- Unterlagen der Vorlesung (nur für Themen, Formelzeichen und Fundstellen): siehe Bestandsliste in [konstruktion-unterlagen.md](konstruktion-unterlagen.md).
