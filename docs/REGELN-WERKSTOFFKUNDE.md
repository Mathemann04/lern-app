# Werkstoffkunde: feste Regeln für alle Inhalte

Diese Datei gilt für alles, was die App zu Werkstoffkunde zeigt, über M5 hinaus ([PLAN-M5.md](PLAN-M5.md)), auch für
die Kapitel, die noch erscheinen. Sie entspricht [CHEMIE.md](CHEMIE.md) für Chemie; was dort allgemein gilt, steht hier
nur als Verweis. Sie enthält keine Zitate aus den Unterlagen und keine Namen von Lehrenden.

## 1. Quellen und ihr Rang

Keine dieser Unterlagen liegt im Repo.

1. **Skripte der Vorlesung** (Kapitel 1 bis 7 seit 12.11.2026, 8 und 9 seit 26.11.2026; 10 bis 15 erscheinen bis kurz vor
   der Klausur): Sie
   bestimmen, was richtig ist und wie es heißt.
2. **Aufgabenblätter** (alle unausgefüllt) und die **Vertiefung zum Kerbschlagbiegeversuch** (mit Musterlösung, laut
   Blatt ein Beispiel für eine Prüfungsaufgabe): zeigen, was geübt wird und wie gefragt wird.
3. **Frei zugängliche Tabellenwerke und Normen** für Zahlenwerte (Abschnitt 3).
4. **Lehrbuch „Physik für Ingenieure“**, Kapitel 9 (Fotos des Nutzers): Gegenprobe und Vorbild für selbst gestaltete
   Tafeln; Texte, Bilder, Tabellen und Aufgaben daraus kommen nie ins Repo. Bei Widerspruch gilt das Skript, bei
   Zahlenwerten das Tabellenwerk.
5. **Ergänzung** (allgemeines Fachwissen): nur, wo die Vorlesung schweigt und [WERKSTOFFKUNDE.md](WERKSTOFFKUNDE.md) es als
   Ergänzung führt; nie gegen das Skript.

**Inhaltslandkarte:** WERKSTOFFKUNDE.md, je Kapitel Inhalte, Formeln, Rechenschemata, Denkfehler, Bilder und Unklares in
eigenen Worten. **Automatische Sitzungen haben die Skripte nicht.** Sie schreiben nur aus WERKSTOFFKUNDE.md, diesen
Regeln und den Tabellen. Was dort fehlt oder unklar ist, kommt nicht in die App, sondern als Frage in den Plan.

Kurznamen für Fundstellen (`ref` an Fragen): „Skript Kapitel 2, Folie 33“, „Aufgabenblatt Kapitel 5“, „Vertiefung
Kerbschlag“, „Tabelle“ (Quelle im Code), „Ergänzung“. Das Lehrbuch nur als Gegenprobe, nie als einzige Fundstelle einer
Frage.

## 2. Schreibweise

- **Formeln** immer über KaTeX, deutsche Konventionen (Dezimalkomma, Malpunkt, Zehnerpotenzen als $\cdot 10^n$). Stoffe
  und Erze mit mhchem (`$\ce{Fe2O3}$`), Namen außerhalb von `\ce{…}` (Regeln in CHEMIE.md §3).
- **Eindeutige Zeichen**, auch wo die Folien doppelt belegen (Verwechslungen taugen als falsche Antwort):
  - Eigenschaften: Dichte $\rho$; spezifischer Widerstand $\rho_\text{el}$; elektrische Leitfähigkeit
    $\kappa = 1/\rho_\text{el}$; Wärmeleitfähigkeit $\lambda$; Längenausdehnungskoeffizient $\alpha$; Lorenz-Zahl $L$ nur
    in $\lambda = L\,\kappa\,T$; Fläche eines Leiters oder einer Wand $A$.
  - Zugversuch: Querschnitt $S_0$ vorher und $S_u$ nach dem Bruch (nie $A$); Messlänge $L_0$, $L_u$; $R_{eH}$, $R_{eL}$,
    $R_{p0,2}$, $R_m$; Bruchdehnung $A$ (mit Index $A_5$, $A_{10}$), Gleichmaßdehnung $A_g$, Gesamtdehnungen $A_{gt}$,
    $A_t$; Brucheinschnürung $Z$ (nicht „Bruchzähigkeit“); E-Modul $E$, Schubmodul $G$.
  - Härte: Wert vor dem Kurzzeichen, ohne Einheit: 250 HBW 10/3000, 640 HV 10, 58 HRC. HBS ist veraltet (nur als falsche
    Antwort mit Erklärung).
  - Kerbschlag: Kerbschlagarbeit $K$ in J; $KC = K/S$ in J/cm² mit dem Querschnitt $S$ unter der Kerbe vor dem Versuch,
    mit dem Hinweis, dass die heutige Norm nur $K$ angibt; Höhen $h_1$, $h_2$, $\Delta h = h_1 - h_2$.
  - Schwingfestigkeit: $\sigma_o$, $\sigma_u$, $\sigma_m$, $\sigma_a$, $\Delta\sigma$, $R = \sigma_u/\sigma_o$,
    Lastwechsel $N$.
  - Zustandsdiagramme: Legierung $c_0$ (nicht $c_L$, weil L sonst für Legierung und für flüssig stünde); Schmelze S;
    Mischkristalle α, β; Zusammensetzungen $c_S$ (Schmelze, auf der Liquidus), $c_\alpha$, $c_\beta$; eutektischer Punkt
    $T_E$, $c_E$; Liquidus- und Solidustemperatur $T_\text{Liq}$, $T_\text{Sol}$; Anteile $w_S$, $w_\alpha$ in %;
    Hebelarme $a$ (links) und $b$ (rechts) wie in der Vorlesung. Die x-Achse zeigt den Anteil des rechten Stoffs B in
    Gew.-%. Kurznamen: Basismetall und Gew.-% des zweiten Elements (CuNi25 heißt 25 % Ni).
  - Erstarrung: Schmelztemperatur $T_S$, Unterkühlung $\Delta T$; in $G = H - T\,S$ ist S die Entropie (Hinweis in der
    Aufgabe).
  - Diffusion: $J$, $D$, $c$, $x$, $t$; Ergebnisse in SI-Einheiten, wenn die Aufgabe nichts anderes sagt.
  - Hall-Petch: $\sigma_y = \sigma_0 + k_y\,d^{-1/2}$ mit $\sigma_0$ als Gitterreibspannung.
- **Einheiten:** Spannungen in N/mm² (= MPa), E-Modul in GPa; kp nur, wo die Härteformel es verlangt; Temperaturen in °C,
  in Formeln mit $T$ in Kelvin ($T = \vartheta + 273{,}15$); Gew.-% und At.-%.

## 3. Daten

- **Kennwerte** der Werkstoffe (Dichte, Schmelztemperatur, Gitter und Gitterkonstante, E-Modul, $\alpha$, $\rho_\text{el}$,
  $\lambda$) stehen in einer Tabelle in `src/engine/wk/materials.ts`, mit Quelle und Abrufdatum je Spalte, aus frei
  zugänglichen Tabellenwerken; nie von Folien abgeschrieben. Ein Test vergleicht Stichproben mit einer zweiten,
  unabhängig eingetragenen Liste.
- **Folienwerte, die abweichen** (Liste je Kapitel in WERKSTOFFKUNDE.md unter „Unklar“, z. B. Schmelzpunkte von Zink und
  Magnesium, spezifischer Widerstand von PP, Fe und Ti, Wärmeleitfähigkeit von Edelstahl): Es gilt die Tabelle.
- **Molmassen, Formeln und Reaktionen** für Kapitel 7 aus der Chemie-Engine (Werte wie in CHEMIE.md §4).
- **Konstanten:** $g = 9{,}81\ \text{m/s}^2$ (die Aufgabe nennt ihn); $1\ \text{kp} = 9{,}80665\ \text{N}$ (Folien gerundet
  9,807 N, beides angenommen); Lorenz-Zahl $L = 2{,}44 \cdot 10^{-8}\ \text{V}^2/\text{K}^2$; Normkubikmeter bei 0 °C und
  1,01325 bar mit $V_{m,n} = 22{,}414\ \text{L/mol}$.
- **Normmaße** (frei zugänglich): Charpy-V-Probe 55 mm lang, 10 mm × 10 mm, Kerbe 2 mm tief mit 45° und Radius 0,25 mm;
  Rockwell C mit 98 N Vorkraft und 1471 N Gesamtkraft.
- **Richtwerte**, die nur in der Vorlesung stehen (Hochofen je Tonne Roheisen, Erzvorräte und Abbau je Jahr), heißen
  „Richtwert der Vorlesung“; $k_y$ und Korngrößen in Aufgaben heißen „angenommen“; Versetzungsdichten nur als
  Größenordnung. Die Weltstahlerzeugung nur als Trend aus frei zugänglichen Daten (mit Quelle).
- **Zweistoffsysteme:** fiktive Systeme A–B mit berechenbaren Linien; echte Systeme (Cu-Ni, Ag-Cu, Bi-Cd, Al-Cu, Fe-Pb)
  nur mit Eckwerten aus einem Tabellenwerk und eigener, vereinfachter Linienform, als vereinfacht gekennzeichnet. Zur
  Linienform gehört auch der Verlauf der Solvus unter $T_E$ (schematisch). Bei echten Systemen fragt die App nur Eckwerte
  und den Typ ab; Werte, die man an den vereinfachten Linien abliest (Konode, Anteile), nur bei erfundenen Systemen (seit
  M5 Schritt 2a, docs/ENTSCHEIDUNGEN.md).

## 4. Festlegungen, wo die Quellen sich widersprechen

Verbindlich sind die Entscheidungen unter „Unklar“ je Kapitel in WERKSTOFFKUNDE.md („App folgt …“, „App nimmt …“) und im
Abschnitt „Lehrbuch“. Über einzelne Kapitel hinaus gilt:

| Thema | Festlegung |
| --- | --- |
| Korngrenzen und Duktilität | wie Kapitel 6: Feinkorn verbessert die Duktilität; in Kapitel 3 nur nach der Festigkeit fragen (bis der Nutzer anders antwortet, PLAN-M5 Frage 5) |
| Beginn der bleibenden Verformung | an der Streckgrenze, nicht bei der Einschnürung |
| Leicht- und Schwermetall | Grenze 5 g/cm³ wie die Vorlesung; Titan ist Leichtmetall (als Wissensfrage erlaubt); keine Rechnung, die nach Leicht- oder Schwermetall einteilt, mit Dichten zwischen 4 und 6 g/cm³ (Rechnungen ohne Einteilung wie Masse oder Ersparnis dürfen Titan nehmen, seit 5a-2) |
| Gleitsysteme | Zählung der Vorlesung (kfz 12, krz 12, hdp 3), Fragen „nach der Vorlesung“; Duktilität nie allein über die Zahl der Gleitebenen begründen |
| Atome je Zelle bei hdp | 6 im Sechseckprisma; die App nennt immer die Zelle, die sie meint |
| Kristallsysteme | 7 wie die Vorlesung |
| Mischkristallverfestigung | durch Substitutions- und Einlagerungsatome |
| Diffusionstiefe | $x \approx 2\sqrt{D\,t}$ wie die Vorlesung; die Aufgabe nennt die Formel |
| Rekristallisationstemperatur | $T_R \approx 0{,}4\,T_S$ in Kelvin, nur grober Richtwert; „kalt oder warm?“ nur mit mindestens 20 % Abstand zu $T_R$ (in Kelvin) |
| $R_m$ aus der Härte | Bereich $(3{,}2 \dots 3{,}4) \cdot$ HB bzw. HV in N/mm², nur für un- und niedriglegierte Stähle und (seit Kapitel 9) nur bis etwa 400 HV, also nicht für Martensit; jede Zahl im Bereich ist richtig |
| Wiedemann-Franz | gerechnet mit der Formel und den Werten der Aufgabe; Vergleich mit Tabellenwerten nur als „ungefähr“ (bis etwa 15 % Abweichung) und nur für Cu, Al, Mg, Ag, Au |
| Hall-Petch | volle Formel mit $d^{-1/2}$; die Einheit von $k_y$ nennt die Aufgabe |
| Peritektikum | alte Phase als Kern, neue als Hülle (allgemein); das Stahlbeispiel erst mit Kapitel 8 |
| Eutektische Horizontale | darf „Soliduslinie“ heißen (zwischen ihren Endpunkten richtig) |
| Peritektische Horizontale | „Soliduslinie“ nie als falsche Antwort; beim Beschriften als richtig gewertet mit dem Hinweis, dass das nur zwischen $\alpha$ und $\beta$ stimmt und sie eigentlich peritektische Waagrechte heißt (22.11.2026, docs/ENTSCHEIDUNGEN.md) |
| Diffusionsglühen | heißt wie in der Vorlesung auch Lösungsglühen oder Homogenisieren; nie als Gegensatz zum Lösungsglühen der Ausscheidungshärtung fragen |
| Blockguss steigend und fallend | Vor- und Nachteile als gekennzeichnete Ergänzung (Vorschlag in WERKSTOFFKUNDE.md, Kapitel 7), bis die Vorlesung eine Antwort gibt |
| Eckwerte des Fe-C-Diagramms | Werte der Vorlesung (sie stehen auch in frei zugänglichen Tabellen): 1147 °C und 4,3 % C, 723 °C und 0,8 % C, 2,06 % und 0,02 % C, 911, 1392 und 1493 °C, Diagrammende 6,67 % C; im freien Modus auch die internationalen Werte richtig (727 °C, 0,77 %, 2,11 % usw.); beide nie gegeneinander als richtig und falsch; Fe₃C aus Molmassen ergibt 6,69 % (die Karte erklärt den Unterschied); Schmelzpunkt von Eisen in der Kennwerttabelle 1538 °C, Punkt A im Diagramm nicht abfragen (29.11.2026, WERKSTOFFKUNDE.md Kapitel 8) |
| Peritektikum beim Stahl | Reaktion Schmelze + δ-Ferrit → Austenit bei 1493 °C; Lage nur als „etwa 0,1 bis 0,5 % C“; Kern und Hülle beim Stahl erst nach der Antwort auf Frage 6 in WERKSTOFFKUNDE.md |
| Gefüge- und Phasenanteile im Fe-C-Diagramm | Ergänzung nach Kapitel 5, ab Vertiefung; die Aufgabe sagt, ob mit 0,02 % C im Ferrit oder vereinfacht ohne gerechnet wird; Erstarrungswege in der Stahlecke heißen „vereinfacht ohne δ-Gebiet“ |
| Härten und Vergüten | „Härten (niedrig angelassen)“ und „Vergüten (hoch angelassen)“ für die ganze Folge; keine der drei Bedeutungen von „Härten“ im Skript als falsche Antwort (29.11.2026, Kapitel 9) |
| ZTU- und Stirnabschreckkurven | nur erfundene Stähle aus einem Modell der App, keine Werte echter Stähle, der Folien oder des Aufgabenblatts |
| Packungsdichte, Koordinationszahl, Miller-Indizes | bis zur Antwort auf PLAN-M5 Frage 4 nicht rechnen (Packungsdichte nur als Wert der Vorlesung); falls doch, ab Vertiefung als Ergänzung; bei Miller-Indizes die Regel „kürzen“ nennen, ungekürzte Vielfache nie als falsche Antwort |

## 5. Was die App nicht abfragt

- Wärmeleitfähigkeit von Titan gegen Keramik; Zugfestigkeit von Keramik gegen Metall als Reihenfolge.
- Jahreszahlen der Zeitalter (nur die Reihenfolge); Eisenguss in der Eisenzeit.
- $R$ bei $\sigma_o = 0$; feste Grenzen der Wöhlerkurve (andere Quellen nennen andere Werte); einen einzelnen Wert für
  den Spröd-zäh-Übergang (nur den Bereich).
- „Quer zur Walzrichtung am schwächsten“; Bruchbilder von krz-Metallen bei Raumtemperatur (nur kfz gegen hdp).
- HRC-Rechnungen außerhalb von etwa 20 bis 70 HRC (Werte darunter nur in Deutungsfragen: zu weich).
- „Argon entgast nicht“ (nur: Welche Maßnahme der Vorlesung entgast?); beim Desoxidieren als falsche Antworten nur Ni, Cu
  oder Mo.
- Höchstwerte des Eisengehalts von Magnetit und Siderit laut Folie (nur aus der Formel rechnen).
- Wiedemann-Franz mit Fe oder Ti; Folienwerte, die von Tabellen abweichen.
- Aus dem Lehrbuch: die Spannung zum Verschieben einer Versetzung, Zr als krz-Beispiel, Ionenkristalle als verformbar,
  die Verbundart von Hartmetall.
- Kapitel 8: ob bei 769 °C ein Haltepunkt liegt (nur: Magnetismus weg, Gitter bleibt krz); die Zahl der Modifikationen des
  Eisens (β-Fe); Nachkommastellen der Punkte H, J und B; die „etwa“-Temperaturen der Fallbeispiele als feste Werte; die
  Punkte D, O und Q und die gestrichelte Linie bei etwa 200 °C; ob das metastabile System ein Gleichgewicht ist.
- Kapitel 9: die Zahlen der Tabelle zur Abkühlgeschwindigkeit (nur die Reihenfolge der Gefüge); die Begründung von
  Folie 34, Martensit fehlten Gleitebenen, weder als richtige noch als falsche Antwort; $0{,}4\,T_S$ gegen die Glühbänder von Stahl.

## 6. Runden, Toleranz und Urteile im freien Modus

Wie CHEMIE.md §7: richtig bis 1 % neben dem genauen Wert, typischer Fehler bis 1 % um seinen Wert (die App nennt ihn),
„Fast: prüfe deine Rundung“ bei 1 bis 4 %, sonst falsch; Werte typischer Fehler mindestens 6 % neben der Lösung und 3 %
auseinander, sonst fällt der Fehler für diese Aufgabe weg; Temperaturen in Kelvin verglichen. Dazu:

- **Ablesen:** Rechnungen nennen die abgelesenen Werte. Ablesefragen selbst gelten mit einem halben Rasterschritt
  Toleranz; Antworten zum Auswählen liegen mindestens einen ganzen Rasterschritt auseinander.
- **Bereiche** ($R_m$ aus der Härte): jede Zahl im Bereich ist richtig.
- **Anteile** (Hebelgesetz): 1 % des Werts, mindestens 0,2 Prozentpunkte.
- **Einheiten:** in Grundlagen und Vertiefung vorgegeben, auf Klausurniveau wählbar (N/mm², MPa, GPa; mm, m; J, kJ;
  °C, K) und umgerechnet; eine falsche Einheit ist ein eigener typischer Fehler. kp und N werden beide angenommen, wo die
  Aufgabe es nicht festlegt.

## 7. Denkfehler nur als falsche Antwort

Die Denkfehler je Kapitel in WERKSTOFFKUNDE.md stehen in der App nur als falsche Antwort mit Erklärung, nie als richtige
Antwort oder als Tatsache auf einer Lernkarte. Ein Test sucht die wichtigsten als verbotene richtige Antworten (Liste im
Code, wächst je Schritt), z. B. Bronze aus Kupfer und Zink, Titan als Schwermetall, Härte gleich Festigkeit, $R_m$ als
Spannung beim Bruch, Klasse 8.8 mit $R_e = 880$, Eutektikum als Phase, Erstarren nimmt Wärme auf, Fick 1 hängt von der
Zeit ab, mehr Korngrenzen machen weicher, Sauerstoff als Reduktionsmittel im Hochofen.

## 8. Regeln für Fragen, Texte und Bilder

- Wie CHEMIE.md §9: alles in eigenen Worten; kein Satz teilt acht oder mehr Wörter am Stück mit einem Skript, einem
  Aufgabenblatt oder der Vertiefung; keine Aufgabentexte daraus; jede Frage und Rechnung gehört zu genau einem
  Unterthema; „Warum ist das falsch?“ benennt Fehler und Regel, ohne die richtige Antwort zu verraten; falsche Antworten
  so genau wie die richtige (Ratefallen-Test); keine Namen von Lehrenden, auch keine Hersteller aus den Folien.
- **Zahlen aus den Unterlagen:** Die Zahlen der Musteraufgabe zum Kerbschlag und der Rechenaufgaben auf Folien und
  Blättern schließen die Erzeuger aus (Liste im Code, eingetragen von einer Sitzung mit den Unterlagen). Standardwerte
  wie die Maße der Normprobe bleiben erlaubt.
- **Wortvergleich:** Er läuft außerhalb des Repos mit den Skripten. Weil die automatischen Sitzungen sie nicht haben,
  läuft er gesammelt, sobald die Skripte in einer Sitzung oder im Projekt vorliegen, spätestens im Abschluss von
  Kapitel 1 bis 7 (PLAN-M5, Schritt 17).
- **Hebelgesetz:** Fragen nach Anteilen nur in Zweiphasenfeldern; auf einer Dreiphasen-Waagrechten (eutektisch,
  peritektisch) nur „knapp darüber“ oder „knapp darunter“.
- **σ-ε-Kurve:** Sie zeigt die Gesamtdehnung. $A_g$ und $A$ sind bleibende Dehnungen; im Bild liegen das Maximum bei
  $A_g + R_m/E$ und der Bruch bei $A + \sigma_\text{Bruch}/E$, die Rückfederungsgeraden treffen die ε-Achse bei $A_g$
  bzw. $A$.
- **Ergänzungen** (über die Vorlesung hinaus) stehen erst ab der Vertiefung, nur wenn die Vorlesung sie nahelegt, tragen
  `ref: Ergänzung` und kommen nie in die Probeklausur.
- **Bilder** zeichnet die App selbst aus den Daten der Engine; Folienbilder werden nie nachgezeichnet, Tabellen und
  Bilder aus dem Lehrbuch nie abgezeichnet. Tests prüfen, dass Bild und Aufgabe zusammenpassen. Animationen nur auf
  Knopfdruck und ohne bei „Bewegung reduzieren“.
