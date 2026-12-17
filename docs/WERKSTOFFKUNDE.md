# Werkstoffkunde: Themen, Aufgabenarten und Rechenschemata

Stand: 29.11.2026 (Erstfassung 12.11.2026, vollständig geprüft am 15.11.2026, Protokoll am
Ende unter „Prüfung vom 15.11.2026“; Nachtrag 20.11.2026: neue Fassung von Kapitel 7 mit
Mitschrift des Nutzers; Nachtrag 29.11.2026: Kapitel 8 und 9 gesichtet und geprüft, Protokoll
unter „Prüfung vom 29.11.2026“). Grundlage: Skripte der Kapitel 1 bis 9 und die
zugehörigen Aufgabenblätter, 19 Dateien mit zusammen 397 Seiten, dazu Fotos aus dem Lehrbuch
„Physik für Ingenieure“ (Kapitel Festkörperphysik). Alle Seiten wurden durchgesehen (mit
Helfern, je Kapitel einer). Die Unterlagen selbst liegen nicht im Repo (Urheberrecht, siehe
CLAUDE.md), sondern nur beim Nutzer unter `%USERPROFILE%\Documents\Studium\Werkstoffkunde`.
Ab Kapitel 8 hat jedes Kapitel zusätzlich einen Teil **Zusammenhänge für
Verständnisfragen** (Ketten Ursache → Wirkung und Gefüge → Eigenschaften → Anwendung, je mit
Frageart und passendem Denkfehler; Wunsch des Nutzers, 29.11.2026). Hier steht in eigenen Worten, **was** drankommt, **welche Aufgabenarten** es gibt,
**nach welchem Schema** man rechnet, welche **Denkfehler** als falsche Antworten taugen,
**welche Bilder** die App selbst zeichnen soll und **wo** es in der App hinkommt (M5, Plan
folgt). Folienangaben sind die aufgedruckten Nummern. Was nicht aus den Unterlagen stammt,
sondern Lehrbuch- oder Allgemeinwissen ist, heißt hier „Ergänzung“.

Grundlage für den Plan von M5. Regeln für Quellen, Daten und Schreibweise übernimmt M5 von
[CHEMIE.md](CHEMIE.md) sinngemäß (eigene Datei folgt mit dem Plan).

## Überblick

- Die Vorlesung hat 15 Kapitel (Kapitel 1, Folie 3): 1 Einführung; 2 Werkstoffeigenschaften
  und Werkstoffprüfung; 3 Aufbau und Eigenschaften metallischer Werkstoffe; 4 Erstarrung
  metallischer Schmelzen; 5 Zustandsdiagramme; 6 Ver- und Entfestigungsmechanismen; 7 bis 11
  Stahlwerkstoffe, je ein Kapitel: 7 Herstellung, 8 Eisen-Kohlenstoff-Diagramm,
  9 Wärmebehandlungsverfahren, 10 Einteilung und Bezeichnung, 11 Anwendung;
  12 Gusseisenwerkstoffe; 13 Nichteisenmetalle; 14 Kunststoffe; 15 Übungen.
  **Vorhanden sind Kapitel 1 bis 9**: 1 bis 7 seit 12.11.2026, 8 und 9 seit 26.11.2026
  (gesichtet am 29.11.2026). **Die Kapitel 10 bis 15 sind noch nicht erschienen** (Stand
  29.11.2026; sie kommen nach und nach bis kurz vor der Klausur).
- **Zeitplan und Klausur** (Kapitel 1, Folie 2): 14 Vorlesungstermine vom 02.10.2026 bis
  22.01.2027, alle 15 Kapitel im 1. Semester. **Klausur 90 Minuten zwischen dem 25.01. und
  12.02.2027, voraussichtlich spätestens am 05.02.2027**, also am Ende des 1. Semesters (nicht
  erst im 2. Semester, wie docs/STUDIENPLAN.md aus dem Modulhandbuch vermutet; das Labor kann
  trotzdem ins 2. Semester fallen, die Folien sagen dazu nichts).
- Empfohlene Literatur (Folie 2): „Werkstoffkunde und Werkstoffprüfung für Dummies“ und
  „Werkstoffkunde“ (Bargel, Springer Vieweg). Beide nicht frei zugänglich; nur Gegenprobe,
  falls der Nutzer sie hat.
- **Lernziele** (Folie 4, für alle Kapitel): die Einteilung der Werkstoffgruppen verstehen
  und ihre Haupteigenschaften kennen; die Kette **Mikrostruktur (Gefüge) → mechanische
  Eigenschaften → Anwendung** herstellen; Methoden der Werkstoffprüfung kennen; Methoden der
  Festigkeitssteigerung und Wärmebehandlung kennen; Schwerpunkt Stahl.
- **Alle Aufgabenblätter sind unausgefüllt** (keine handschriftlichen Lösungen). Nur die
  Vertiefung zum Kerbschlagbiegeversuch (Kapitel 2) enthält eine gedruckte Musterlösung.
  Typische Fehler sind deshalb meist aus dem Stoff abgeleitet, nicht aus echten Lösungen.
  Auf den Folien steht nirgends „klausurrelevant“; Hinweise auf das Gewicht geben Lernziele,
  Zusammenfassungen, Fragen auf Folien und die Aufgabenblätter.
- Viel Wissen, wenige Rechnungen. Rechnungen gibt es vor allem in Kapitel 2 (Kennwerte,
  Zugversuch, Härte, Kerbschlagarbeit), Kapitel 3 (Diffusion, Schubfestigkeit), Kapitel 5
  (Hebelgesetz) und Kapitel 6 (Hall-Petch). Kapitel 7 lässt sich mit der Chemie-Engine
  verbinden (Redox, Stöchiometrie). Kapitel 8 und 9 rechnen auf den Folien nichts; dort
  kommen Ableseaufgaben (Eisen-Kohlenstoff-Diagramm, ZTU-Schaubild, Stirnabschreckkurve,
  Anlassschaubild) und als Ergänzung der Hebel aus Kapitel 5 (Gefüge- und Phasenanteile).
- **Kapitel 8 und 9 hängen eng zusammen** und tragen den Schwerpunkt Stahl: Das
  Eisen-Kohlenstoff-Diagramm (Kapitel 8) ist die Grundlage für die Lage aller Glühverfahren
  und für das Härten (Kapitel 9). Beide wiederholen Teile von Kapitel 5 (Peritektikum,
  Eutektikum, Hebel) und Kapitel 6 (Glühkurve, Spannungsarm-, Rekristallisations- und
  Diffusionsglühen, Umwandlungshärtung).
- Offene Aufgaben der Blätter („Beschreiben Sie“, „Skizzieren Sie“, „Welchen Werkstoff
  würden Sie wählen“) zerlegt die App in Auswahl, Zuordnen, Ordnen und „Welches Schema ist
  richtig?“ mit selbst gezeichneten Varianten.
- Laut Modulhandbuch gehört auch **Korrosion und Korrosionsschutz** zum Modul
  (docs/STUDIENPLAN.md); in der Kapitelliste der Vorlesung steht sie nicht eigens.

## Kapitel 1: Einführung

Rein beschreibend, ohne Formeln; Kern ist die Einteilung der Werkstoffe. Am stärksten betont
ist der **Baum der Werkstoffgruppen** (Folie 22, in der Zusammenfassung Folie 29 noch einmal
hervorgehoben, passt zu Lernziel 1). Die Geschichte ist Hintergrund.

**Inhalte**
- **Zeitalter** (Folie 6): Nur die Urgeschichte ist nach dem wichtigsten Werkstoff benannt,
  für Europa grob Steinzeit (bis etwa 2200 v. Chr.), Bronzezeit (bis etwa 800 v. Chr.),
  Eisenzeit (bis etwa Christi Geburt); die Zeiten sind je nach Region verschieden. Danach
  benennt man Epochen nach Kultur und Technik: Antike (etwa 800 v. Chr. bis 500 n. Chr.),
  Mittelalter (bis etwa 1500), Neuzeit (wieder verschieden unterteilt, z. B. Dampf-,
  Elektrizitäts-, Atom-, Informationszeitalter). **Eisenzeit und Antike überlappen**, weil es
  zwei verschiedene Einteilungen sind.
- Steinzeit: Werkzeuge und Waffenteile aus Stein (Faustkeil, Schaber, Speer- und
  Pfeilspitzen, Beilklingen). **Bronze** = Kupfer mit Zinn (etwa 9 : 1 nach Masse), das erste
  Beispiel einer **Legierung**; gegossen in offene Sandformen oder wiederverwendbare
  Steinformen; bekanntes Fundstück die Himmelsscheibe von Nebra (Bronze mit Gold).
- **Eisen** ist härter und widerstandsfähiger als Bronze, braucht aber höhere Temperaturen
  (Schmelzpunkt Eisen 1538 °C gegen Kupfer 1085 °C, Tabellenwerte) und kam deshalb später.
  Früher **Rennofen**: Raseneisenerz und Holzkohle, Luft durch eine Düse, Schlacke läuft unten
  ab; es entsteht eine feste **Luppe** (wird geschmiedet, nicht gegossen). Hochöfen liefen
  zunächst auch mit Holzkohle, später mit **Koks**; der Brennstoffbedarf je Tonne Roheisen
  sank von mehreren Tonnen Holzkohle (frühes 19. Jahrhundert) auf unter eine halbe Tonne Koks.
- Die Weltstahlerzeugung ist seit 1900 stark gestiegen, besonders nach 2000; China erzeugt
  über die Hälfte, Deutschland ist größter Erzeuger der EU (frei zugänglich beim
  Weltstahlverband; nur als Trend abfragen).
- **Neue oder neu kombinierte Werkstoffe treiben die Technik** (Folie 29): Luftfahrt
  (Düsentriebwerk mit kaltem Teil aus Einlauf und Verdichter und heißem Teil aus Brennkammer,
  Turbine, Abgas; viel Titan im Flugzeug), Medizintechnik (Titan für Zahnimplantate, Knie- und
  Hüftprothesen mit Gleitpaar Metall und Polyethylen, Implantate aus dem 3D-Drucker),
  Fahrzeugbau (Mischbauweise der Karosserie: Stahlblech warm und kalt umgeformt, Aluminium als
  Blech, Strangpressprofil und Guss).
- **Drei Einteilungen** (Folie 21, 22):
  - nach Bindungsart: Metall-, Ionen-, kovalente Bindung, Van-der-Waals (erklärt erst in
    Kapitel 3);
  - nach Verwendung: Konstruktions-, Funktions-, Werkzeugwerkstoffe (auf den Folien nur als
    Namen; Ergänzung: Konstruktionswerkstoffe tragen Lasten, Funktionswerkstoffe erfüllen eine
    physikalische Aufgabe wie Leiten oder Isolieren, Werkzeugwerkstoffe bearbeiten andere
    Werkstoffe);
  - nach Gruppen (Baum): **Metalle** (Eisenwerkstoffe: Stähle wie Bau- und Werkzeugstahl, und
    Eisengusswerkstoffe wie Gusseisen als eigener Zweig; Nichteisenmetalle: Schwermetalle über
    5 kg/dm³ wie Cu, Zn, Pb, Leichtmetalle unter 5 kg/dm³ wie Al, Mg, Ti), **Nichtmetalle**
    (Naturwerkstoffe wie Holz, Granit; künstliche wie Kunststoff, Glas, Keramik),
    **Verbundwerkstoffe** (verstärkte Kunststoffe, Hartmetall; ohne weitere Unterebene).
- Einsatzgebiete je Gruppe (Folien 23 bis 28): Metalle in Bau, Fahrzeug- und Maschinenbau
  (Brücken aus Stahl, Eiffelturm aus Puddeleisen, Stahl als Blechrolle, Kupfer für Kabel);
  Kunststoff für Verpackung, Spielzeug, Funktionsteile wie Zahnräder und Gehäuse; Keramik für
  Verschleißschutz und Isolierung gegen Strom und Wärme (Isolatoren an Hochspannungsleitungen);
  Holz und Stein für Gebäude; Verbund in Fahrzeug- und Luftfahrtbau und Werkstoffbearbeitung
  (Karosserieteile, Sandwichplatten, Rotorblätter, Hartmetall).

**Rechnungen (Ergänzung)**: Leicht- oder Schwermetall aus $\rho = m/V$ mit der Grenze
$5\ \text{kg/dm}^3 = 5\ \text{g/cm}^3 = 5000\ \text{kg/m}^3$ (Falle: kg/m³ nicht umgerechnet);
Massen von Cu und Sn in Bronze: $w_\text{Sn} = \frac{1}{9 + 1}$, $m_\text{Sn} = w_\text{Sn} \cdot m$
(Falle: das Verhältnis als Anteil gelesen, also $m_\text{Sn} = m/9$).

**Aufgabenblatt** (Einschub zwischen Kapitel 1 und 2): Werkstoffwahl für fünf
Alltagsgegenstände mit Begründung; gefragt ist die **persönliche** Wahl, es gibt keine
Musterlösung. In der App nur Fragen mit eindeutiger Antwort und mit eigenen, wechselnden
Gegenständen: „Welche Anforderung ist hier am wichtigsten?“ (Gewicht, Festigkeit,
Steifigkeit, Korrosion, Lebensmittel- oder Hautverträglichkeit, Kälte und Stöße, Kosten,
Aussehen), „Welcher Werkstoff ist ungeeignet und warum?“, gewählten Werkstoff im Baum
einordnen, Bauteil einer Verwendungsart zuordnen, Anwendung einer Gruppe zuordnen (Isolator,
Kabel, Rotorblatt, Brücke, Implantat). Das Blatt leitet zu Kapitel 2 (Eigenschaften) über.

**Denkfehler**: Titan als Schwermetall; Zink oder Zinn als Leichtmetall; Gusseisen als
Nichteisenmetall oder als Stahl; Hartmetall als Metall (ist Verbund); Glas oder Keramik als
Naturwerkstoff, Holz oder Granit als künstlich; Keramik als Leiter; Faserverbund als
Kunststoff; Bronze als Kupfer-Zink (das ist Messing); Eisenzeit vor Bronzezeit; Antike erst
nach der Eisenzeit; Eisen kam später, weil Eisenerz selten sei (richtig: höhere Temperatur
nötig); im Rennofen werde flüssiges Eisen gegossen; Einteilungen vermischt (kovalent als
Werkstoffgruppe, Funktionswerkstoff als Bindungsart).

**Bilder**: Baum der Werkstoffgruppen (zum Befüllen; Verbund als Blatt ohne Unterebene),
Zeitstrahl in zwei Reihen (Werkstoff-Zeitalter und Kultur-Epochen, damit die Überlappung zu
sehen ist), Dichte-Skala mit Grenze 5, Schmelzpunkte als Balken, Triebwerk als Band mit
kaltem und heißem Teil, Trend der Weltstahlerzeugung aus frei zugänglichen Daten.

**Unklar**: Folien 10 und 11 sprechen bei der Eisenzeit von „Eisenguss“, zeigen aber den
Rennofen; in Europa wurde in der Eisenzeit kein Eisen gegossen (Gusseisen erst mit dem
Hochofen im späten Mittelalter). Folie 10 vergleicht mit dem Schmelzpunkt von Kupfer, nicht
von Bronze. Grenze Leicht/Schwermetall: Folie 5 kg/dm³, Literatur oft 4,5; Titan steht auf
Folie 22 ausdrücklich bei den Leichtmetallen (als Wissensfrage gedeckt), nur Dichte-Rechnungen
nahe der Grenze vermeiden. Jahreszahlen der Zeitalter nur als Reihenfolge abfragen.

## Kapitel 2: Werkstoffeigenschaften und Werkstoffprüfung

### Teil 1 (Folien 1 bis 37): Eigenschaften, Zugversuch

Stark betont: fünf Rechenaufgaben in der Vorlesung (Folien 11, 14, 17, 20, 33), gerahmte
Formeln (Folien 10, 13, 16, 19, 25, 31, 34, 35), die Zusammenfassung auf Folie 21 (erst alle
Eigenschaften zusammen entscheiden über die Eignung) und die Schraubenklassen (Folie 34).

**Inhalte**
- **Vier Gruppen von Eigenschaften** mit ihrer Leitfrage:
  - fertigungstechnisch (Eignung für ein Fertigungsverfahren): Gießbarkeit (Schmelze füllt
    eine Form), Zerspanbarkeit (Bohren, Fräsen mit geforderter Oberflächengüte),
    Umformbarkeit (plastisch in neue Form bringen, z. B. Walzen, Tiefziehen), Schweißbarkeit
    (stoffschlüssig fügen durch örtliches Aufschmelzen);
  - chemisch-technologisch (Verhalten unter Einfluss der Umgebung): Korrosions- und
    Oxidationsbeständigkeit, Löslichkeit (Beispiele: rostendes Rohr neben Edelstahl,
    glühender Wolframdraht oxidiert an Luft);
  - mechanisch-technologisch (Verhalten unter äußerer Last): Festigkeit (höchste Spannung vor
    dem Versagen; Versagen heißt Bruch **oder** bleibende Verformung, deshalb sind $R_e$ und
    $R_m$ beide Festigkeitswerte), Härte (Widerstand gegen das Eindringen eines härteren
    Körpers, wichtig für Verschleiß), Elastizität (Formänderung geht bei Entlastung ganz
    zurück), Zähigkeit (Energieaufnahme durch plastische Verformung vor dem Bruch). Härte und
    Zähigkeit lassen sich in einem Bauteil vereinen: Zahnrad mit harter Randschicht und zähem
    Kern (Einhärtungstiefe). Bruchbilder: Sprödbruch glatt, kaum Einschnürung; Verformungsbruch
    mit deutlicher Einschnürung (Folien 7 und 35);
  - physikalisch (messbare Größen): Dichte, Wärmeausdehnung, elektrische und
    Wärmeleitfähigkeit.
- **Physikalische Eigenschaften** mit Ursachen und Reihenfolgen:
  - Dichte: Cu > Fe > Ti > Al > Mg, Kunststoff etwa 1, Keramik 3 bis 4; Vergleich mit Wasser
    (knapp 1 g/cm³): was leichter ist, schwimmt (PE schwimmt, PA sinkt); bei gleichem Volumen
    ist das Massenverhältnis gleich dem Dichteverhältnis (Würfel aus Wolfram und Magnesium);
    Ti zählt zu den Leichtmetallen; Anwendung Leichtbau (Flugzeug mit viel Faserverbund, Al,
    Ti).
  - Wärmeausdehnung: Die Atome schwingen bei Wärme stärker und brauchen mehr Abstand;
    Kunststoff etwa zehnmal Metall, Keramik am kleinsten, Metalle Mg > Al > Cu > Fe > Ti,
    Invar (FeNi) fast null. Alltag: Gleise verwerfen sich im Sommer, Freileitungen hängen bei
    Wärme tiefer durch.
  - Elektrische Leitfähigkeit (Transport von Ladungsträgern): Cu > Al > Mg > Fe > Ti, Keramik
    und Kunststoff liegen viele Zehnerpotenzen darunter (Isolatoren, Schraubendrehergriff).
  - Wärmeleitfähigkeit (Teilchenbewegung): Cu > Al > Mg > Fe > Ti ≈ Keramik ≫ Kunststoff
    (Ti gegen Keramik nicht abfragen, die Werte liegen dicht beieinander); dieselbe
    Reihenfolge wie bei der elektrischen Leitfähigkeit (Wiedemann-Franz: gute elektrische
    heißt gute Wärmeleitung). Eiswürfel schmilzt auf Aluminium schneller als auf Holz.
  - **Ergänzungen der App** (ab Vertiefung, `ref: Ergänzung`, M5 Schritt 5a-1): Kunststoffe im Wasserbad trennen;
    ein Stahlschiff schwimmt, weil der Rumpf mit Luft mehr Wasser verdrängt; Festigkeit je Masse im Leichtbau (Titan im
    Flugzeug); eine Bohrung wächst beim Erwärmen mit (Stahlbolzen in Aluminium); Fugen in Brücken; Freileitung im Sommer
    nicht zu straff montieren; Metall fühlt sich kälter an als Holz gleicher Temperatur (schnellere Wärmeleitung).
- **Zerstörende Prüfung**: Zug-, Härte-, Kerbschlagbiege-, Ermüdungsversuch.
- **Zugversuch**: Maschine (Lastrahmen, Fahrtraverse und untere Traverse, Motor, Steuerung,
  Software, Handbedienung; Zubehör Kraftmesszelle, Spannzeug, Dehnungsmessgerät
  (Extensometer), Schutztür). Proben: Rundprobe mit Gewindeköpfen, Flachprobe mit
  Schulterköpfen; die Messlänge $L_0$ liegt im Prüfbereich; Proportionalstäbe. **Ablauf** zum
  Ordnen: Probe auf Schäden prüfen → einspannen → Extensometer ansetzen → Traverse fährt
  gleichmäßig, Kraftmesszelle misst $F$, Extensometer misst $\Delta L$ → auswerten. Die Probe
  dehnt sich erst elastisch, dann bleibend, schnürt ein und bricht.
- **Warum Spannung und Dehnung statt Kraft und Weg**: doppelter Querschnitt gibt doppelte
  Kraft bei gleicher Verlängerung, doppelte Länge gleiche Kraft bei doppelter Verlängerung;
  nach dem Umrechnen bleibt dieselbe σ-ε-Kurve, die Werkstoffe werden vergleichbar. Die
  technische Kurve ist die Kraft-Verlängerungs-Kurve in anderem Maßstab.
- **Kennwerte entlang der Kurve** (mit ausgeprägter Streckgrenze): Hookesche Gerade (E),
  $R_{eH}$, $R_{eL}$ (Lüdersbereich), Verfestigung, $R_m$ und $A_g$ (danach Einschnürung),
  Bruch mit $A$ (Index des Proportionalstabs: $A_5$, $A_{10}$). Ohne ausgeprägte Streckgrenze:
  $R_{p0,2}$ über die Parallele bei 0,2 % bleibender Dehnung. **Rückfederungsgeraden**: Die
  Entlastung verläuft parallel zur Hookeschen Geraden, ihr Schnitt mit der ε-Achse gibt die
  bleibende Dehnung. $A_{gt}$, $A_t$ sind Gesamtdehnungen (mit elastischem Anteil), $A_g$, $A$
  bleibende. Die Nennspannung fällt nach $R_m$, weil der Querschnitt in der Einschnürung
  kleiner wird (nicht weil der Werkstoff schwächer wird); die wahre Spannung steigt bis zum
  Bruch.
- **E-Modul**: höheres $E$ heißt bei gleicher Dehnung mehr Spannung, bei gleicher Spannung
  weniger Dehnung; $E$ bestimmt die Rückfederung beim Umformen (Ergänzung: Aluminium federt bei
  gleicher Spannung etwa dreimal so stark zurück wie Stahl). Reihenfolge Diamant > Wolfram >
  Eisen ≈ Stahl > Aluminium > Blei (freie Tabellen).
- Werkstoffklassen im Diagramm: Keramik steil und spröde, Metall mittel mit Fließen,
  Thermoplast flach mit sehr großer Dehnung. E: Keramik > Metall > Kunststoff, Bruchdehnung
  umgekehrt (steif heißt nicht zäh). Zugfestigkeit von Keramik und Metall in derselben
  Größenordnung (Bereiche überlappen, nicht als Reihenfolge fragen), Kunststoff etwa eine
  Zehnerpotenz darunter.
- Streckgrenzenverhältnis $R_{eH}/R_m$ bzw. $R_{p0,2}/R_m$ (klein = gut umformbar),
  Festigkeitsklassen von Schrauben „x.y“ (Verhältnis = y/10), Brucheinschnürung $Z$ in %
  (groß = zäh).
- **Härte**: Widerstand gegen Eindringen; ein Eindringkörper wird mit definierter Last
  eingedrückt (Kraft elektromotorisch oder über Hebel, höhenverstellbarer Probentisch);
  Brinell (Hartmetallkugel HBW, $D$ zwischen 1 und 10 mm, gemessen wird der Durchmesser $d$
  nach der Entlastung), Vickers, Rockwell (Teil 2).

**Formeln**: $\rho = m/V$; $\Delta l = l_0\,\alpha\,\Delta T$, $l_1 = l_0\,(1 + \alpha\,\Delta T)$;
$R = \rho_{el}\,l/A$, Leitfähigkeit $= 1/\rho_{el}$; $\lambda = L\,T\,\sigma_{el}$ (nur Metalle,
T in K); $Q = \lambda\,A\,\frac{\Delta T}{\Delta x}\,t$; $\sigma = F/S_0$; $\varepsilon = \Delta l/l_0$;
$\sigma = E\,\varepsilon$, $\Delta l = \frac{F\,l_0}{S_0\,E}$; $L_0 = 5\,d_0$ bzw. $10\,d_0$ oder
$5{,}65\sqrt{S_0}$ bzw. $11{,}3\sqrt{S_0}$ (für Rundproben gleich, für Flachproben nur die
Form mit $\sqrt{S_0}$, $S_0 = a_0\,b_0$); wahre Spannung $F/S$; Schraube x.y: $R_m = 100\,x$,
$R_e = 10\,x\,y$ (N/mm²); $Z = (S_0 - S_u)/S_0 \cdot 100\,\%$. Einheiten:
$[\sigma_{el}] = \text{S/m} = 1/(\Omega\,\text{m})$, $1\ \Omega\,\text{mm}^2/\text{m} = 10^{-6}\ \Omega\,\text{m}$,
$[\lambda] = \text{W}/(\text{m}\,\text{K})$, $[Q] = \text{J} = \text{W}\,\text{s}$,
$1\ \text{GPa} = 10^3\ \text{MPa} = 10^3\ \text{N/mm}^2$. Ergänzend (Standard):
$S_0 = \pi d_0^2/4$, $A = (L_u - L_0)/L_0$, $A = A_t - \sigma/E$ (bleibende aus gesamter
Dehnung).

**Rechenschemata** (je mit Fallen als falsche Optionen)
1. Masse und Gewichtsersparnis beim Werkstoffwechsel ($m = \rho V$, Ersparnis in % bezogen
   auf den Ausgangswerkstoff). Fallen: falsche Bezugsgröße, m³ und cm³.
2. Wärmeausdehnung bei zwei Temperaturen, Gesamtspanne. Fallen: Vorzeichen im Winter,
   Temperatur statt Differenz, 273 addiert, $10^{-6}$ vergessen, Ergebnis in m statt mm, nur
   $\Delta l$ statt neuer Länge angegeben (oder umgekehrt).
3. Leiter mit gleichem Widerstand aus anderem Werkstoff: Querschnitt, dann Masse, dann
   Leichtbaupotenzial. Fallen: Dichte und spezifischen Widerstand verwechselt (beide $\rho$),
   Verhältnis umgedreht, Länge eingerechnet, Faktor statt Änderung angegeben (150 % statt
   +50 %), Ersparnis auf den neuen Werkstoff bezogen.
4. Wärmeverlust durch eine Wand. Fallen: cm, h statt s, Absoluttemperatur statt Differenz.
5. Wiedemann-Franz. Fallen: °C statt K, Einheit $\Omega\,\text{mm}^2/\text{m}$ nicht
   umgerechnet, auf Nichtmetalle angewandt. Nur mit Cu, Al, Mg (oder Ag, Au) und Toleranz
   (siehe Unklar).
6. Spannung, Dehnung, Hooke. Fallen: $\pi d^2$ ohne /4, Radius und Durchmesser, E in GPa,
   ε in %, kN.
7. Kennwerte aus Kraft-Verlängerungs-Werten ($S_0$, $R_e$, $R_m$, $R_{p0,2}$, $A$, $Z$,
   Verhältnis). Fallen: Gesamt- statt bleibender Dehnung, $R_m$ durch $S_u$ geteilt, 0,2 statt
   0,002, $R_{eL}$ statt $R_{eH}$ im Verhältnis, $Z$ nicht in %.
8. Messlänge des Proportionalstabs (Fallen: bei Flachproben 5 · Breite statt
   $5{,}65\sqrt{a_0 b_0}$; $\sqrt{d_0}$ statt $d_0$). 9. Schraubenklasse lesen und rückwärts
   bestimmen.
10. Zwei Kurven vergleichen: fester (höheres Maximum), steifer (steilere Gerade), besser
    umformbar (mehr Bruchdehnung, kleineres Streckgrenzenverhältnis), zäher (mehr Fläche).
11. Gleiches Volumen: Massenverhältnis = Dichteverhältnis; schwimmt oder sinkt (Vergleich mit
    1 g/cm³).
12. Kraft-Verlängerung umrechnen: k-facher Querschnitt → k-fache Kraft, k-fache Länge →
    k-fache Verlängerung (Falle: vertauscht; nur bis $R_m$ fragen).
13. Bleibende Dehnung aus der Gesamtdehnung, $A = A_t - \sigma/E$ (Fallen: E in GPa, Prozent
    gegen Zahl). 14. Gleiche Last, anderer Werkstoff: $\Delta l \propto 1/E$.

**Aufgaben auf den Folien** (ohne Lösung): Masse und Ersparnis (Folie 11), Wärmeausdehnung
(Folie 14), Leiterwechsel in zwei Stufen (Folie 17), Wärmeverlust (Folie 20), zwei Kurven
vergleichen (Folie 33); dazu Bildfragen (was schwimmt, was dehnt sich am stärksten, was
isoliert, worauf schmilzt Eis am schnellsten) und die Frage, wie vergleichbar Ergebnisse
verschieden großer Proben sind (Folie 27). Weitere Aufgabenarten mit eigenen Bildern:
Fertigungsbild → Eigenschaft (Gießen, Zerspanen, Umformen, Schweißen); Bild →
chemisch-technologische Eigenschaft; Bruchbild spröde oder verformt; Zahnrad: was braucht der
Rand, was der Kern; warum verwerfen sich Gleise, warum hängt eine Freileitung bei Wärme tiefer;
Teile der Zugprüfmaschine ihrer Aufgabe zuordnen; Ablauf des Zugversuchs ordnen.

**Denkfehler**: Härte = Festigkeit; Zähigkeit = Härte; steif = zäh (Gegenbeispiel Keramik);
Festigkeit meine nur die Bruchspannung; ein Bauteil sei entweder hart oder zäh; Umformbarkeit
unter „mechanisch“; bleibende Verformung beginne mit der Einschnürung; Einschnürung beginne bei
$R_e$; $R_m$ sei die Spannung beim Bruch; die Kurve falle nach $R_m$, weil der Werkstoff
schwächer wird; $R_{eL}$ über $R_{eH}$; $R_{p0,2}$ als Gesamtdehnung; Kraft-Weg-Kurve sei
werkstoffeigen; doppelte Probenlänge ergebe doppelte Kraft; hoher E heiße mehr Dehnung; E =
Festigkeit; großes Streckgrenzenverhältnis = gut umformbar; 8.8 heiße $R_e$ = 880; großes Z =
spröde; Sprödbruch mit großer Einschnürung; Brinell messe die Tiefe; gute elektrische =
schlechte Wärmeleitung; alle Kunststoffe schwimmen; ein Aluminiumleiter brauche weniger
Querschnitt als Kupfer; Edelstahl leite Wärme wie Eisen.

**Bilder**: σ-ε-Kurve aus Parametern (mit und ohne ausgeprägte Streckgrenze, Kennwerte
antippen, 0,2-%-Parallele, Rückfederungsgeraden, Bereiche elastisch / gleichmäßige Dehnung /
Einschnürung), drei Werkstoffklassen in einem Diagramm, zwei zufällige Kurven A und B zum
Vergleichen, Kraft-Weg für verschiedene Probengrößen gegen eine σ-ε-Kurve, Nenn- gegen wahre
Spannung, Skizzen (Probe rund und flach mit $L_0$, $d_0$, $a_0$, $b_0$; Stab mit
$l_1 = l_0 + \Delta l$; Leiter; Wand; Brinell-Kugel), Zugprüfmaschine schematisch zum
Beschriften, Sprödbruch und Verformungsbruch, Bauteil mit hartem Rand und zähem Kern,
Freileitung mit wachsendem Durchhang (Animation auf Knopfdruck), Wasserbecken mit Würfeln,
Kennwert-Balken (spezifischer Widerstand logarithmisch), Querschnitt vor und nach dem Bruch.

**Unklar**: Folie 35 heißt „Bruchzähigkeit“, gemeint ist Brucheinschnürung (in der App so
nennen). Folie 26 sagt, bleibende Verformung beginne mit der Einschnürung, Folie 28 richtig
bei der Streckgrenze (App folgt Folie 28). Doppelte Zeichen: ρ (Dichte und spezifischer
Widerstand), σ (Spannung und Leitfähigkeit), A (Querschnitt und Bruchdehnung), L (Lorenz-Zahl
und Messlänge); App: $\rho_{el}$, $\kappa$ oder ähnlich, im Zugversuch immer $S_0$ bzw. $S$
für den Querschnitt; Verwechslungen taugen als Fehleroption. Folie 16 setzt S/m und
m/(Ω·mm²) gleich; die Dimension stimmt, aber $1\ \text{m}/(\Omega\,\text{mm}^2) = 10^6\ \text{S/m}$
(App nennt den Faktor; taugt als Falle). Folie 13 beschriftet beim Erwärmen den kürzeren Stab
mit $l_1$ (passt zum Abkühlen); Folie 23 zeichnet richtig, die App zeichnet eindeutig. Einige
Tabellenwerte weichen von freien Tabellen ab (spezifischer Widerstand von PP, Ti, Fe; λ von
Al₂O₃ und PE): App nimmt Werte aus einem freien Tabellenwerk; mit den Folienwerten liefert
Wiedemann-Franz für Fe und Ti nur etwa 60 % bzw. 40 % der Tabellen-λ, deshalb nur Cu, Al, Mg.
Edelstahl leitet Wärme viel schlechter als Eisen (freie Tabellen etwa 15 W/(m·K)); eigener
Tabellenwert. Lorenz-Zahl fehlt auf den Folien (Lehrbuch: etwa
$2{,}44 \cdot 10^{-8}\ \text{V}^2/\text{K}^2$). Folie 27 zeigt die doppelte Verlängerung der
doppelt langen Probe bis zum Bruch; streng gilt das nur bis zur Gleichmaßdehnung (die
Einschnürung ist örtlich, Ergänzung: deshalb $A_5 > A_{10}$). HBS ist nach geltender Norm
veraltet.

### Teil 2 (Folien 38 bis 74), Aufgabenblatt und Vertiefung Kerbschlagbiegeversuch

Höchstes Gewicht hat **Kerbschlag rückwärts** (auf dem Aufgabenblatt ausdrücklich „Beispiel
für eine Prüfungsaufgabe“, mit eigenem Vertiefungsdokument und drei Lösungswegen). Dann die
Folienaufgaben 43, 45 und 55 und die Zusammenfassung auf Folie 73 (was jedes Verfahren misst
und wofür es da ist). Weniger Gewicht: als „Einschub“ markierte Teile (Nanoindenter, Folien 46
bis 48; die ganze zerstörungsfreie Prüfung, Folien 63 bis 72), Herstellerfolien zur CT und
Forschungsbeispiele.

**Inhalte**
- **Härteprüfung**: Wert ohne Einheit, vor dem Kurzzeichen geschrieben. Kurzzeichen mit
  Prüfbedingungen: Brinell „Wert HBW D/F/t“ (D Kugeldurchmesser in mm, F Prüfkraft in kp, t
  Einwirkdauer in s; W für die Hartmetallkugel), Vickers „Wert HV F/t“.
  - Brinell: Hartmetallkugel, gemessen werden zwei senkrechte Eindruckdurchmesser, deren
    Mittelwert $d$; Härte = Kraft durch Kalottenfläche; gut für weiche und ungleichmäßige
    Werkstoffe (großer Eindruck mittelt), nicht für harte (Kugel verformt sich).
  - Vickers: Diamantpyramide 136°, Mittelwert der zwei Diagonalen; universell (bis Hartmetall
    und Keramik), braucht gute Oberfläche (optisches Ausmessen).
  - Rockwell C: Diamantkegel 120° mit gerundeter Spitze; Vorlast (legt die Bezugsebene fest,
    verringert den Einfluss der Oberflächengüte) → Zusatzlast → zurück auf Vorlast (der
    elastische Anteil federt zurück und zählt nicht mit); gemessen die **bleibende** Tiefe $e$;
    Kräfte bei HRC 10 kp Vorkraft plus 140 kp Zusatzkraft, zusammen 150 kp (98 N bzw. 1471 N,
    Norm, frei zugänglich); Unterverfahren A bis T, wichtig auch B mit Kugel für weichere
    Werkstoffe. Für harte Werkstoffe, leicht zu automatisieren (Tiefe wird direkt gemessen,
    kein optisches Ausmessen); zu weich → Kugelverfahren; bei sehr spröden Werkstoffen reißt
    die Probe.
  - Grenzen (Folie 42): Brinell nicht für gehärteten Stahl, Hartmetall, Keramik; HRC nicht für
    weichen Baustahl und nicht für Hartmetall oder Keramik; nur Vickers deckt alles ab.
    Größenordnungen: weicher Baustahl etwa 100 HB ≈ 100 HV, vergüteter Stahl etwa 300 HV ≈ 30
    HRC, gehärteter Stahl etwa 800 HV ≈ 64 HRC, Hartmetall etwa 1800 HV, Keramik etwa 2500 HV
    (HV/HRC-Paare passen zu frei zugänglichen Umwertungstabellen; Hartmetall und Keramik nur
    Größenordnung).
  - HB ≈ HV bis etwa 400; $R_m \approx (3{,}2 \dots 3{,}4) \cdot \text{HB}$ bzw. HV.
  - Die Härteprüfung zählt zu den **zerstörenden** Verfahren (bleibender Eindruck, Folie 73);
    das Bauteil ist aber meist weiter nutzbar. Vorteile gegenüber dem Zugversuch (eigene
    Antwort auf Folie 45a): schnell, günstig, am Bauteil, kleine Probe, örtlich (Härteverläufe,
    Schichten).
  - Forschungsbeispiel Nanoindentation (wenig Gewicht): aufgeschweißte Schichten; Vickers für
    größere Bereiche, Nanoindenter (Kräfte im mN-Bereich, dreiseitige Pyramide) für sehr kleine;
    Ergebnis Härtekarte oder Härteverlauf von der Schicht in den Grundwerkstoff; Härte dort in
    GPa. Regel: Der Eindruck muss klein gegen den geprüften Bereich sein (dünne Schicht →
    kleine Last).
- **Kerbschlagbiegeversuch**: Schadensfälle als Ursache und Wirkung: Turbinenläufer
  (Werkstoff und Wärmebehandlung zusammen, im Fehlerbaum Anlassversprödung → Riss läuft
  spröde, Scheibe birst, Welle bricht; der Fehlerbaum mit ODER-Verknüpfungen dient als
  Denkwerkzeug), geschweißte Frachter im Zweiten Weltkrieg (schlechter Stahl plus Schweißen →
  Sprödbruch bei Kälte, Schiffe brachen ohne Vorwarnung). **Tiefe Temperatur macht spröde;
  Kerbe und schnelle Belastung verschieben den Spröd-zäh-Übergang zu höheren Temperaturen**
  (Folie 51, gezeigt an der Bruchdehnung eines Baustahls im Zugversuch; $R_m$ und $R_{eH}$
  steigen zu tiefen Temperaturen). Kerbe und Schlag zusammen sind der ungünstigste Fall und
  zeigen die Sprödbruchneigung am deutlichsten. Ablauf: Hammer hochstellen, Probe an die
  Widerlager (Kerbe zeigt vom Hammer weg), Schleppzeiger auf null, auslösen (etwa 5 m/s), Probe
  bricht oder wird bei zähem Werkstoff stark verformt durch die Widerlager gezogen, K am
  Schleppzeiger ablesen. Normprobe (frei zugänglich, ISO 148-1): 55 mm lang, 10 mm × 10 mm,
  V-Kerbe 2 mm tief, 45°, Radius 0,25 mm; Restquerschnitt 10 mm × 8 mm = 80 mm² = 0,8 cm².
  Kerbschlagarbeit K bzw. KV in J (ältere Schreibweise $A_v$, $A_{KV}$); $KC = K/S$ in J/cm²
  heißt Kerbschlagzähigkeit oder **spezifische Kerbschlagarbeit** (S = Querschnitt an der
  Kerbe vor dem Versuch). **Tieflage** (wenig Energie, kaum plastische Verformung, schlagartig,
  Riss läuft schnell, Bruchfläche glatt und kristallin), **Übergangsbereich** (ein Bereich,
  kein Punkt; K steigt steil, Mischbruch, stark temperaturabhängig, größte Unsicherheit im
  Betrieb), **Hochlage** (viel Energie, starke Verformung, Riss läuft langsam, rau und
  faserig). krz-Metalle (Baustahl) haben den Steilabfall, kfz (Cu, Al, austenitischer Stahl)
  nicht; die kfz-Kurven liegen waagerecht auf verschiedener Höhe, teils unter der Hochlage
  mancher krz-Stähle; krz-Stähle unterscheiden sich in Lage des Steilabfalls und Höhe der
  Hochlage (Folie 57).
- **Dauerschwingversuch** (= Ermüdungsversuch = Schwingfestigkeitsprüfung): Schadensfall
  Radreifen (Dauerfestigkeit reichte nicht, Riss wuchs, Bruch, Entgleisung). Gewaltbruch ganz
  rau; Dauerbruch mit Anriss (meist an einer Kerbe an der Oberfläche), schrittweise
  gewachsener Dauerbruchfläche mit Rastlinien (markieren Änderungen im Risswachstum, z. B.
  Lastpausen) und rauer Restbruchfläche (Restquerschnitt bricht zuletzt schlagartig).
  Ablauf: mehrere Normproben mit festgelegter Form und Oberfläche → einspannen →
  Beanspruchungsart wählen (Zug/Druck, Biegung, Torsion) → schwingend belasten und
  Lastwechsel zählen → Ende bei Bruch oder nach der vorgegebenen Zahl ohne Bruch. Kenngrößen
  $\sigma_o$, $\sigma_u$, $\sigma_m$, $\sigma_a$, $\Delta\sigma$, $R$ (Lastspiel = Schwingspiel
  = Lastwechsel). Bereiche: Druckschwell ($\sigma_u < \sigma_o \le 0$, $R > 1$; rein bei
  $\sigma_o = 0$, dort $R$ nicht definiert), Wechsel ($\sigma_u < 0 < \sigma_o$, $R < 0$; rein bei
  $\sigma_m = 0$, $R = -1$), Zugschwell ($0 \le \sigma_u < \sigma_o$, $0 \le R < 1$; rein bei
  $\sigma_u = 0$, $R = 0$); ruhende Last $R = 1$ (R-Bereiche selbst hergeleitet).
  **Wöhlerkurve**: senkrecht die Spannungsamplitude $\sigma_a$, waagerecht N logarithmisch;
  bei N = 1 auf Höhe der Zugfestigkeit, Kurzzeit-, Zeit-, Dauerfestigkeit (Grenzen im Bild
  etwa $10^3$ und $10^6$; andere Quellen nennen andere Werte); unter der Dauerfestigkeit kein
  Bruch; je Probe eine feste Amplitude, viele Proben ergeben die Kurve; $\sigma_{10^6}$ =
  ertragbare Amplitude für $10^6$ Lastwechsel.
- **Zerstörungsfreie Prüfung**:

  | Verfahren | findet | Vorteile | Nachteile |
  | --- | --- | --- | --- |
  | Sicht | Risse, Verformungen | einfach, schnell, günstig | prüferabhängig, nur Oberfläche |
  | Farbeindring | zur Oberfläche offene Fehler | empfindlich, viele Werkstoffe | nur offene Fehler |
  | Magnetpulver | Risse, Poren an und dicht unter der Oberfläche | schnell, zuverlässig | nur ferromagnetisch |
  | Wirbelstrom | Risse, Änderung der Leitfähigkeit | berührungslos, schnell | nur leitend, geringe Tiefe |
  | Ultraschall | Einschlüsse, Delaminationen, Lunker | ganzes Volumen, große Tiefe | Auswertung schwierig, aufwendig |
  | Röntgen 2D und 3D (CT) | Poren, Lunker, Einschlüsse | echtes Bild, Volumen | aufwendig, teuer |

  Farbeindring in fünf Schritten (das erste von sechs Bildern ist nur der verschmutzte
  Ausgangszustand): reinigen → Eindringmittel → abspülen → Entwickler → Anzeige begutachten.
  Ultraschall-Anzeige: waagerecht Laufzeit, senkrecht Echohöhe; Impuls-Echo (ein Prüfkopf):
  Sendeimpuls, Rückwandecho(s); ein Fehlerecho liegt dazwischen, das Rückwandecho wird kleiner
  oder verschwindet, aus der Laufzeit folgt die Tiefe; Durchschallung (Sender und Empfänger
  gegenüber, Zugang von beiden Seiten nötig): ein Fehler schwächt oder löscht das Signal, keine
  Tiefe. Ultraschall-Flächenbild bei Faserverbund (Forschungsbeispiel): Draufsicht, Farbe =
  Echohöhe, Schaden als Fleck, wächst mit jeder Laststufe (zerstörend und zerstörungsfrei
  kombiniert). **CT**: Röntgenquelle → kegelförmiger Strahl → Werkstück auf Drehtisch →
  Detektor; viele Bilder aus verschiedenen Winkeln werden zu einem 3D-Volumen aus Voxeln;
  Auswertungen Wandstärke, Soll-Ist-Vergleich, Poren und Lunker, Zusammenbau, Faserverlauf;
  Vorteile keine Verformung durch Einspannen, innere Strukturen messbar, automatisierbar.
  Zusammenfassung (Folie 73): zerstörend (Zug, Härte, Kerbschlag, Ermüdung) → Kennwerte an
  Proben; zerstörungsfrei → Bauteile und Fertigung; Sicht, Farbeindring, Magnetpulver,
  Wirbelstrom oberflächennah, Ultraschall und Röntgen im Volumen; Vor- und Nachteile
  entscheiden den Einsatzort (Forschung und Entwicklung, fertigungsnah, in der Linie).

**Formeln**: $\text{HB} = \frac{F}{\pi D (D - \sqrt{D^2 - d^2})/2}$ (F in kp, heute
$0{,}102 \cdot F$ in N); $\text{HV} = \frac{F}{d^2/(2\cos 22°)} \approx 1{,}8544\,F/d^2$ (F in
kp) bzw. $\approx 0{,}1891\,F/d^2$ (F in N), d in mm; $\text{HRC} = (0{,}2 - e) \cdot 500 =
100 - e/0{,}002\ \text{mm}$ (e in mm); $R_m \approx (3{,}2 \dots 3{,}4) \cdot$ HB bzw. HV in
N/mm²; $K = m\,g\,(h_1 - h_2)$, $KC = K/S$; $\sigma_a = (\sigma_o - \sigma_u)/2$,
$\sigma_m = (\sigma_o + \sigma_u)/2$, $\Delta\sigma = 2\sigma_a$, $R = \sigma_u/\sigma_o$;
1 kp = 9,80665 N (Folien gerundet 9,807 N). Ultraschall-Tiefe (eigene Herleitung):
$z = d \cdot t_F / t_R$.

**Rechenschemata**
1. Brinell (Fallen: N statt kp, d und D vertauscht, „/2“ vergessen, ebene Kreisfläche).
2. Vickers (Fallen: Bogenmaß statt Grad, cos 68°, Quadrat vergessen, nur eine Diagonale, µm).
3. Rockwell C mit Plausibilität (negativer Wert → zu weich; Fallen: Tiefe unter Last, µm).
   Für Rechenaufgaben $e$ etwa zwischen 0,06 und 0,16 mm wählen (ergibt den üblichen Bereich
   von etwa 20 bis 70 HRC); Werte unter 20 nur in Deutungsaufgaben (zu weich → HRB oder
   Brinell).
4. $R_m$ aus der Härte als Bereich (Fallen: Einheit, falscher Werkstoff, geteilt statt mal).
5. Kerbschlag vorwärts: $\Delta h$, K, Querschnitt unter der Kerbe, mm² in cm², KC.
6. **Kerbschlag rückwärts, $h_2$ gesucht** (Musterlösung in **drei Wegen**: einsetzen und
   umstellen; erst allgemein umstellen; erst $\Delta h$, dann $h_2 = h_1 - \Delta h$, laut Quelle
   „vermutlich sicherste Variante“, weil man $h_1$ und $h_2$ so kaum vertauscht; Weg 3 auch
   überlegt: das Pendel steigt weniger hoch, als es startet → abziehen). Schritt 0:
   Schreibweise übersetzen ($K_c = \frac{m\,g\,\Delta h}{A}$ ist dieselbe Formel wie
   $KC = \frac{m\,g\,(h_1 - h_2)}{S}$). S wird **aus der Probenskizze abgelesen**: Resthöhe
   unter der Kerbe mal Probenbreite. Einheiten mitführen: J/cm² · cm² = J, kg · m/s² = N,
   J/N = m. Fallen: voller Querschnitt statt Restquerschnitt, Probenlänge statt Breite,
   Kerbtiefe statt Resthöhe, 80 mm² als 8 cm², nicht umgerechnet, $\Delta h$ falsch herum,
   $\Delta h$ als Endergebnis, $g$ vergessen, Klammer vergessen; zu früh gerundet. Plausibel:
   $0 \le h_2 < h_1$ (mit dem vollen Querschnitt wird $h_2$ in der Musteraufgabe negativ, die
   Prüfung deckt die Falle also auf). Die Musterlösung ist nachgerechnet und stimmt in allen
   drei Wegen. Passt zum Umstellen: linear in $m$, $h_1$, $h_2$; $S$ steht im Nenner
   ($S = m\,g\,(h_1 - h_2)/KC$, ebenfalls ein Schritt).
7. Kenngrößen des Schwingspiels und Bereich aus Vorzeichen und $R$ (Fallen: Vorzeichen,
   $\sigma_a$ und $\Delta\sigma$, $R$ umgedreht, Division durch null).
8. Wöhlerkurve ablesen (Falle: logarithmische Achse linear gelesen).
9. Härte-Kurzzeichen lesen und bilden (Falle: Reihenfolge D/F/t vertauscht, Wert hinter das
   Kurzzeichen).

**Aufgaben**: auf den Folien Begründen (warum Brinell weich, Vickers hart; was lässt sich am
leichtesten automatisieren, Folie 43a und b), HRC rechnen und einen negativen Wert deuten
(Folie 43c und d), Vorteile der Härteprüfung und $R_m$ aus Härte (Folie 45), Kerbschlagarbeit
(Folie 55). Aufgabenblatt:
- **Crashtest** zweier Karosserien (eine mit zerrissenen Blechen und Bruchstücken, eine
  gefaltet und gestaucht ohne Risse): günstiger ist die gefaltete, weil ein zäher Werkstoff die
  Energie durch plastische Verformung aufnimmt und nicht splittert; Eigenschaft **Zähigkeit**
  (Verformungsvermögen), gemessen im Kerbschlagbiegeversuch (Bild ohne Musterlösung, aber
  eindeutig).
- **Prüfplan** für ein Bauteil, dessen Lieferant richtigen Werkstoff, Festigkeit und
  Fehlerfreiheit zusagt: richtiger Stahl → Metallografie (Gefüge, Wärmebehandlungszustand),
  Härte als schneller Hinweis; Festigkeit → Zugversuch (direkt, zerstörend, nur an
  Stichproben) oder Härte ($R_m$ abschätzen, am Bauteil); Fehlerfreiheit → Ultraschall
  (Volumen, zerstörungsfrei, jedes Teil prüfbar); Zähigkeit → Kerbschlag (Stichprobe). Bei
  „nur drei von fünf“: z. B. Ultraschall + Härte + Zugversuch oder Metallografie (jede Zusage
  einmal abgedeckt). Mehrere Lösungen sind richtig; die App akzeptiert alle sinnvollen
  Kombinationen.
- Kerbschlag rückwärts mit Probenskizze (siehe Rechenschema 6).
Weitere Aufgabenarten: Verfahren ordnen (Dauerschwingversuch, Farbeindring); Verfahren zu
Werkstoff mit Ausschlussgrund (ferromagnetisch, leitend, zu weich, zu spröde); Schadensfall
zu Ursache und passender Prüfung.

**Denkfehler**: Härte in N/mm² (gilt für HB, HV, HRC; beim Nanoindenter wird die Härte als
Druck in GPa angegeben); „HV 250“; Reihenfolge D/F/t vertauscht; Brinell für harte Werkstoffe;
Vickers ohne gute Oberfläche; Vorlast misst die elastische Verformung mit; hohe
Kerbschlagarbeit = spröde; die Probe bricht immer vollständig; Tieflage faserig; im
Übergangsbereich rein spröde; kfz mit Steilabfall; kfz hat bei jeder Temperatur die höhere
Kerbschlagarbeit; Kerbe verschiebt zu tieferen Temperaturen; Übergang als scharfer Punkt;
Festigkeit sinkt bei Kälte; Kerbe zum Hammer; $R = 0$ ist reine Wechselbeanspruchung;
Wechselbereich heißt $\sigma_m = 0$; im Druckschwellbereich ist $R$ negativ; senkrechte Achse
der Wöhlerkurve sei $\sigma_o$; N = 0 auf der logarithmischen Achse; Dauerfestigkeit =
Zugfestigkeit; Dauerbruch beginnt im Kern; je Lastwechsel eine Rastlinie; Rastlinien in der
Restbruchfläche; Restbruchfläche glatt; Magnetpulver für Aluminium; Wirbelstrom für
Kunststoff oder mit Kontakt; Farbeindring für innere oder geschlossene Fehler; Sichtprüfung
objektiv; Ultraschall nur Oberfläche; Durchschallung liefert die Tiefe oder braucht nur eine
Seite; Härte als zerstörungsfrei; Ultraschall prüft die Festigkeit; Härte findet Lunker;
Zugversuch an jedem Teil.

**Bilder**: Härteverfahren als Skizze mit Schieberegler; Rockwell-Ablauf (Tiefe über Zeit);
Band $R_m$ über HB; Härteverlauf über den Abstand zur Oberfläche; Normprobe mit markiertem
Restquerschnitt und Pendel mit $h_1$, $h_2$; **zwei getrennte Bilder**: (a) Bruchdehnung eines
Baustahls über der Temperatur, ungekerbt langsam, gekerbt langsam, gekerbt schnell (Abfall
jeweils bei höherer Temperatur), (b) Kerbschlagarbeit über Temperatur aus einer tanh-Funktion
(krz mit Steilabfall gegen kfz waagerecht); Schwingspiel als Sinus mit allen Kenngrößen und
Bereichsleiste; Wöhlerkurve mit drei Bereichen; Bruchflächen als Schema; Ultraschall-Anzeige
(Impuls-Echo, Durchschallung); CT-Aufbau zum Beschriften; Tabellen der Härte- und der
zerstörungsfreien Verfahren; Farbeindringprüfung als Kärtchen zum Ordnen.

**Unklar**: Folie 40 schreibt „D“ für die Diagonale. „S253“ ist wohl S235. Die Vertiefung
verweist auf Folie 58 (gemeint Folie 54), lässt in Weg 2 in der ersten Zeile die Klammer um
$(h_1 - h_2)$ weg und mischt in Weg 1 in einer Zeile J/cm² mit mm² (umgerechnet wird erst
eine Zeile später). Querschnitt heißt mal S, mal A; KC mal Kc. KC in J/cm² ist ältere Praxis
(heutige Norm nur K in J): App folgt der Vorlesung mit Hinweis. Kraft in kp (Folien) oder N
(Norm): beide zulassen. Wie man einen einzelnen Übergangswert festlegt, steht nicht drin. $R$
bei $\sigma_o = 0$ nicht definiert (ausschließen). Faktor für $R_m$ aus Härte schwankt je
Quelle (großzügige Toleranz); der Text der Folie sagt „nur unlegierte Stähle“, das Diagramm
daneben gilt für un- und niedriglegierte Stähle und Stahlguss. Die Folienaufgabe 43c ergibt
mit der Formel einen HRC-Wert über dem praktisch genutzten Bereich. Folie 55 fragt nach der
Kerbschlagarbeit, gibt aber auch den Querschnitt und die KC-Formel an (gemeint wohl K und
KC). Folie 73 fasst Farbeindring, Magnetpulver und Wirbelstrom als „oberflächennah“
zusammen, Folie 63 sagt beim Farbeindring „nur offene Fehler“; die App trennt beides.
Folie 62 („Spannung bleibt konstant, Last wechselt“) meint eine feste Amplitude je Probe.
Metallografie steht im Prüfplan, hat aber in keiner Unterlage einen eigenen Abschnitt
(Kapitel 4 und 5 zeigen nur Gefügebilder). Die Titelseite des Aufgabenblatts zeigt eine
Gleisverwerfung ohne Frage (Aufhänger für die Wärmeausdehnung in Teil 1).

## Kapitel 3: Aufbau und Eigenschaften metallischer Werkstoffe

Kern laut Zusammenfassung (Folie 43): die metallischen Eigenschaften, die vier Bindungsarten
**mit ihren Energiebereichen** (zweimal gezeigt, Folien 7 und 43), die 7 Kristallsysteme mit
krz, kfz, hdp und die Gitterfehler von 0-D bis 3-D. Rechenbeispiele nur auf Folie 33 (Fick 1),
34 (Diffusionstiefe) und 36 (Schubfestigkeit); das Aufgabenblatt hat nur Zuordnungsaufgaben.

**Inhalte**
- Typisch metallisch, in vier Gruppen (Folien 4, 5): optisch (undurchsichtig, Glanz),
  mechanisch (plastisch verformbar, zäh, unempfindlich gegen Schläge; mittlere Festigkeit und
  Steifigkeit), elektrisch und thermisch (gute Leitfähigkeit); teils ferromagnetisch.
  **Reines Metall** = ein Element; **Legierung** = Gemisch mehrerer Elemente, mindestens eines
  ein Metall, mit metallischen Eigenschaften.
- **Kraft zwischen zwei Atomen** (Folie 6): Abstoßung durch die negativen Elektronenhüllen,
  Anziehung durch elektrostatische Kräfte bzw. Elektronenpaare, die resultierende Kraft ist die
  Summe; Gleichgewichtsabstand $x_0$ (Kraft null); die Steigung bei $x_0$ bestimmt die
  elastischen Eigenschaften (Steifigkeit), das Maximum auf der Zugseite ist die theoretische
  **Zugfestigkeit**.
- **Bindungsarten** mit Energie (Folien 7, 43), nach steigender Energie (Reihenfolge der
  Vorlesung): Van-der-Waals unter 50 kJ/mol (schwache Anziehung zwischen Dipolen, kein
  Elektronenübergang); Metallbindung 100 bis 800 kJ/mol (positive Atomrümpfe in einem Gas
  freier Elektronen); kovalente Bindung (Atombindung) 150 bis 1000 kJ/mol (gemeinsame
  Elektronenpaare, Beispiel Ge); Ionenbindung 600 bis 1500 kJ/mol (Elektronen gehen über,
  Ionen ziehen sich an, Beispiel NaCl). Freie Elektronen → Leitfähigkeit; ungerichtete
  Bindung, verschiebbare Atomrümpfe → verformbar.
- **Amorph gegen kristallin** (Nah- und Fernordnung): typisch amorph Gläser und viele
  Kunststoffe, typisch kristallin Metalle, Keramiken, Salze. **Metallische Gläser** nur bei sehr
  schnellem Abkühlen (Größenordnung $10^6$ K/s): sehr fest, hart und stark elastisch
  verformbar, leiten schlechter; Herstellung teuer (Schmelzschleudern auf ein gekühltes Rad,
  Guss in Kupferformen); junge Werkstoffklasse (bekannt seit den 1960ern, Bänder ab den
  1980ern, massive Teile ab den 1990ern); Einsatz in Luft- und Raumfahrt, Medizin, Militär.
- Elastisch (Atome kehren zurück) gegen plastisch (Kristallbereiche verschieben sich dauerhaft
  auf Gleitebenen, an der Oberfläche entstehen Gleitstufen).
- **7 Kristallsysteme** (Folie 12): kubisch ($a = b = c$, alle Winkel 90°), tetragonal
  ($a = b \neq c$, 90°), orthorhombisch ($a \neq b \neq c$, 90°), hexagonal (drei gleich lange
  Achsen in einer Ebene unter 120°, die vierte senkrecht dazu), rhomboedrisch bzw. trigonal
  ($a = b = c$, alle Winkel gleich, aber nicht 90°), monoklin (alle Achsen verschieden, eine
  steht senkrecht auf den beiden anderen), triklin (alle verschieden, kein rechter Winkel).
  Für Metalle wichtig: krz (α-Fe, Cr, V, Mo, W, Ta, β-Ti), kfz (γ-Fe, Ni, Cu, Ag, Al, β-Co),
  hdp (α-Ti, Mg, Zn, α-Co); manche Metalle wechseln das Gitter mit der Temperatur.
- **Gleitsysteme** (Folien 14 bis 18): Gleitebene = Ebene mit besonders dichter Atombelegung
  (dort wandern Versetzungen am leichtesten), Gleitrichtung = dichteste Atomreihe in dieser
  Ebene, beide zusammen = Gleitsystem. kfz 4 · 3 = 12 (sehr gut verformbar, 74 %), krz
  6 · 2 = 12 (gut, 68 %), hdp 1 · 3 = 3 (spröde, 74 %). Atome je Zelle krz 2, kfz 4, hdp 6
  (Aufgabe der Vorlesung, Folie 19); kfz und hdp gleich dicht, weil beide dichteste
  Kugelpackungen sind (Stapelfolge ABC gegen AB; Frage auf Folien 20 und 21 mit Videos zur
  Herleitung der Packungsdichte).
- **Erstarrung und Gefüge** (Folie 23): Keime → Wachstum → Kristalle stoßen aneinander,
  Korngrenzen. Elementarzelle = kleinste sich periodisch wiederholende Baueinheit; Kristall =
  viele Elementarzellen; Korn = Kristall mit einheitlicher Gitterorientierung, begrenzt durch
  Korngrenzen; Gefüge = alle Körner; Korndurchmesser etwa 10 µm bis 1 mm.
- **Gitterfehler**: Idealkristall (fehlerfrei, nur gedacht) gegen Realkristall (immer mit
  Fehlern; sie wirken positiv oder negativ). Nach Dimension: 0-D Leerstelle (Nachbarn rücken
  zusammen), Zwischengitteratom, Fremdatom (substitutionell oder interstitiell; große Atome
  drücken die Nachbarn auseinander); 1-D Stufenversetzung (eingeschobene halbe Atomebene,
  Zeichen ⊥) und Schraubenversetzung (Ebenen schraubenförmig versetzt); 2-D Großwinkel- und
  Kleinwinkelkorngrenze (Grenze 15°; die Kleinwinkelkorngrenze trennt leicht verkippte
  „Subkörner“ und besteht aus übereinandergereihten Stufenversetzungen), Zwillingsgrenze
  (gespiegelte Stapelfolge), Stapelfehler (in der Folge ABC fehlt eine Lage); 3-D Ausscheidungen
  und Dispersionspartikel, im Übersichtsbild außerdem Poren und Einschlüsse.
- **Mischkristalle**: Grundgitter (Matrix) mit gelösten Fremdatomen. Substitution (ähnlicher
  Durchmesser, gleiches Gitter: Cu-Ni, Cu-Zn), Einlagerung (viel kleinere Atome H, C, N, O in
  Fe). Mischkristallverfestigung: Die Fremdatome verzerren das Gitter und behindern
  Versetzungen; Festigkeit und Härte steigen, Dehnung und Leitfähigkeit sinken. Cu-Ni: jedes
  Metall verfestigt das andere, Maximum der Festigkeit und Minimum der Bruchdehnung zwischen
  den reinen Metallen. **Aufkohlen** (Teil des Einsatzhärtens, z. B. Wellen, Zahnräder): im
  Ofen in kohlenstoffhaltigem Gas glühen, C diffundiert in den Rand, dann abschrecken (z. B. in
  Wasser) → harter Rand, zäher Kern; die Härte fällt vom Rand zum Kern S-förmig ab.
- **Diffusion** (braucht Leerstellen bzw. Zwischengitterplätze): direkter Platzwechsel
  (energetisch ungünstig, auch als Ringtausch mehrerer Atome gezeigt), Leerstellenmechanismus
  (kleinere Aktivierungsenergie als der direkte Platzwechsel, mehr Leerstellen bei Wärme,
  insgesamt langsam, für Substitutionsatome wie Ni in Cu, Cr in Fe), Zwischengittermechanismus
  (kleine Atome springen von Lücke zu Lücke, schnell, C und N in Fe). Konzentrationsprofil Cu/Ni:
  Sprung → S-Kurve → ausgeglichen. Fick 1 (stationär: „wie viel fließt?“, das Profil ändert
  sich nicht mehr), Fick 2 (instationär: wie sich die Konzentration in jeder Tiefe mit der Zeit
  ändert; vereinfacht zur Diffusionstiefe).
- **Versetzungen**: theoretische Schubfestigkeit für starres Abgleiten etwa 10 bis 20 % von G,
  gemessen nur 0,1 bis 0,2 % → Metalle verformen sich durch wandernde Versetzungen (Bild: Falte
  im Teppich; am Ende bleibt eine Stufe an der Oberfläche).
- **Korngrenzen** (Folie 39): behindern Versetzungen (fester; laut Folie geringere
  Duktilität, siehe Unklar), beschleunigen Diffusion, begünstigen Korrosion, senken die
  Leitfähigkeit.
- **Ausscheidungen** (aus übersättigtem Mischkristall beim Erstarren oder Auslagern; intra-
  oder intergranular; kohärent, teilkohärent, inkohärent; oft temperaturbegrenzt) gegen
  **Dispersionspartikel** (absichtlich eingebracht, meist Oxide, Karbide, Nitride;
  hochtemperaturbeständig). Beide behindern Versetzungen, die die Teilchen schneiden oder
  umgehen müssen (genauer in Kapitel 6).

**Formeln**: Fick 1 $J = -D\,\frac{\partial c}{\partial x}$, durch eine Platte mit linearem
Profil $\frac{\partial c}{\partial x} = \frac{c_2 - c_1}{d}$; Fick 2 $\frac{\partial c}{\partial t}
= D\,\frac{\partial^2 c}{\partial x^2}$; Diffusionstiefe $x \approx 2\sqrt{D\,t}$ (Formel der
Vorlesung, andere Bücher $\sqrt{Dt}$; in Aufgaben immer nennen); Einheiten $J$ in mol/(m²·s),
$D$ in m²/s, $c$ in mol/m³, $x$ in m, $t$ in s; $\tau_{theo} \approx (0{,}1 \dots 0{,}2)\,G$,
$\tau_{exp} \approx (0{,}001 \dots 0{,}002)\,G$ (Schubmodul von Stahl etwa 80 GPa, freie
Tabellen). **Ergänzung, nicht auf den Folien** (Standard): Zählregel für Atome je Zelle (Ecke,
Kante, Fläche, innen); Kontaktbedingung (krz $4r = a\sqrt3$, kfz $4r = a\sqrt2$);
Packungsdichte $P = \frac{n \cdot \frac43 \pi r^3}{V_Z}$ (krz $\frac{\pi\sqrt3}{8} \approx 0{,}68$,
kfz $\frac{\pi\sqrt2}{6} \approx 0{,}74$, hdp bei idealem $c/a = \sqrt{8/3}$ etwa 0,74);
Koordinationszahl krz 8, kfz 12, hdp 12 (kubisch-primitiv 6 nur zum Vergleich); Dichte aus
dem Gitter $\rho = \frac{n\,M}{N_A\,V_Z}$ mit $V_Z = a^3$ (kubisch) bzw.
$V_Z = \frac{3\sqrt3}{2}a^2 c$ und $n = 6$ (hdp); Miller-Indizes; Volumensprung von Eisen bei
der Umwandlung krz ↔ kfz.

**Rechenschemata**: Fick 1 (Fallen: mm statt m, Vorzeichen, mal statt geteilt);
Diffusionstiefe und umgestellt nach t (Fallen: Faktor 2, Wurzel, Stunden, „doppelte Zeit gibt
doppelte Tiefe“); Schubfestigkeit abschätzen (Falle: Prozent und Anteil, GPa in MPa); Atome je
Zelle zählen (Aufgabe der Vorlesung; Falle: nur ganz innere); Gleitsysteme (Falle: addiert
statt multipliziert). Ergänzung: Packungsdichte herleiten (Falle: Kontakt entlang der Kante),
Dichte aus Gitterkonstante (Falle: n, nm³ in cm³, kubische Formel für hdp), Miller-Indizes
(Falle: Kehrwert vergessen, $1/\infty$).

**Aufgaben**: Aufgabenblatt: zwei σ-ε-Kurven zwei Gefügeskizzen zuordnen (viele Versetzungen,
Zeichen ⊥, und Korngrenzen → fest, wenig Dehnung); zwei Bruchbilder von Zugproben einem
Gittertyp und Metall zuordnen (die Metallauswahl je Gitter ist vorgegeben; die App gibt die
Liste ebenfalls mit); Vorgang im Bild erkennen (Gleiten mit Stufen, Sprung in eine Leerstelle;
im PDF nur Standbilder von Animationen). Auf den Folien: Begründen (warum leiten Metalle,
leiten amorphe schlechter, Folie 10; warum kfz und hdp gleich dicht, Folien 20 und 21), Atome
je Zelle (Folie 19), Rechenbeispiele zu Fick und Schubfestigkeit. Weitere Aufgabenarten:
Bindungsart ↔ Energiebereich und Merkmal; Kristallsystem aus den Achsbedingungen erkennen;
Phasengrenze im Bild einordnen; Ausscheidung oder Dispersion, intra- oder intergranular;
Cu-Ni-Kurven qualitativ lesen; Wirkungen der Korngrenzen ankreuzen.

**Denkfehler**: Metalle leiten durch Ionen; Metallbindung überträgt Elektronen; Van-der-Waals
überträgt Elektronen, Ionenbindung teilt Elektronenpaare; amorphe Metalle leiten besser;
metallische Gläser bei langsamem Abkühlen, weich oder billig; Salze amorph, Gläser kristallin,
Metalle immer kristallin; krz dichter als kfz; hdp duktil wegen 74 %; mehr Gleitsysteme =
spröder; Gleitebene = lockerste Ebene; Al krz, W kfz, Mg kfz, α- und γ-Fe vertauscht; Atome je
Zelle 9 oder 14; Koordinationszahl krz 12; Versetzung 0-D, Korngrenze 1-D; Stapelfehler =
fehlendes Atom (das ist eine Leerstelle); C sitzt substitutionell in Fe; Einlagerungsatome
größer als die Matrixatome; Mischkristall erhöht die Leitfähigkeit; Cu-Ni am festesten als
reines Metall; mehr Korngrenzen = weicher; Korngrenzen bremsen die Diffusion oder schützen vor
Korrosion; Kleinwinkelgrenze über 15°; kfz mit ABAB; Zwischengitterdiffusion langsamer;
Leerstellen nehmen mit Wärme ab; Fick 1 sei zeitabhängig; starres Abgleiten; kohärent = ohne
Gitterbeziehung; Ausscheidungen von außen eingebracht; Teilchen erleichtern das Gleiten;
Ausscheidungen hochtemperaturbeständig (das ist Dispersion); Aufkohlen härtet den Kern.

**Bilder**: Kraft-Abstand-Kurve aus einem Modell (Zug oben, Druck unten, Maximum als
theoretische Zugfestigkeit, Tangente bei $x_0$); Elementarzellen krz, kfz, hdp in schräger
Ansicht (Punkte oder angeschnittene Kugeln); Gleitebenen je Gitter als Flächen mit
Richtungspfeilen (kfz 4 × 3, krz 6 × 2, hdp Basisebene × 3; Miller-Indizes nur, falls die
Vorlesung sie verlangt); Stapelfolge als farbige Buchstaben; 2D-Gitter mit eingebautem Fehler
(jede Fehlerart, Punktfehler mit verschobenen Nachbarn, Kleinwinkelkorngrenze als Reihe von ⊥);
drei Phasengrenzen nebeneinander; Versetzung staut sich an Korngrenze bzw. Teilchen;
Konzentrationsprofil zu drei Zeiten und Sprungbilder der Diffusion; Eigenschaft über
Zusammensetzung (qualitativ); Härteverlauf nach dem Aufkohlen; σ-ε-Kurven fest/duktil; Gefüge
als Voronoi-Körner mit wählbarer Korngröße und Versetzungen (Zeichen ⊥); Tabellen
(Gleitsysteme, Bindungen, Kristallsysteme, Metalle mit Gitter und Gitterkonstante).

**Unklar**: Folie zur Schubfestigkeit rechnet GPa falsch in MPa um (App rechnet selbst).
Einzelfolien nennen das Produkt 4 · 3 „Gleitrichtungen“, gemeint sind Gleitsysteme (App folgt
der Übersichtstabelle). Die Vorlesung zählt bei krz und hdp nur die Hauptgleitebenen
(Fragen „nach Vorlesung“ stellen). Folie 14 sagt „je mehr Gleitebenen, desto duktiler“, die
Tabelle auf Folie 18 widerspricht (krz hat mehr Ebenen als kfz, ist aber weniger verformbar):
Duktilität nie allein über die Zahl der Gleitebenen begründen. **Widerspruch zu Kapitel 6**:
Folie 39 sagt, Korngrenzen ergeben geringere Duktilität; Kapitel 6 (Folie 22) sagt, Feinkorn
verbessert als einziger Mechanismus die Duktilität (so auch die Fachliteratur). App folgt
Kapitel 6 und fragt in Kapitel 3 nur nach der Festigkeit; Rückfrage an den Nutzer (siehe
Prüfung). Leerstellendiffusion hat nur im Vergleich zum direkten Platzwechsel eine „geringe“
Aktivierungsenergie; Zwischengitterdiffusion hat eine noch kleinere. Folie 27 ordnet die
Mischkristallverfestigung nur der Substitution zu, Folie 28 begründet sie allgemein über die
Gitterverzerrung (auch Einlagerungsatome wie C in Fe verfestigen stark): App lässt beide Arten
gelten. Manche Quellen zählen 6 Kristallsysteme (hexagonal und rhomboedrisch zusammen); App
folgt der Vorlesung mit 7. Bindungsenergien überlappen; Reihenfolge nur wie in der Vorlesung.
„Zwischengitterdefekte temperaturunabhängig“ gilt nur für gelöste Fremdatome. Bruchbild-Aufgabe
ist nicht eindeutig (krz ist bei Raumtemperatur teils auch spröde): in der App nur kfz gegen
hdp. Die Deutung der Animationen auf dem Blatt (Gleitstufen, Leerstellensprung) ist plausibel,
aber nicht sicher; die App nutzt eigene, eindeutige Animationen. **Packungsdichte,
Koordinationszahl, Miller-Indizes**: Die Packungsdichte steht nur als Prozentwerte (Folie 18)
und als Herleitung in einem verlinkten Video (Folien 20 und 21; Folie 19 zeigt die Zellen mit
Kantenlänge $a$), ohne Formel, Atomradius oder Zahlenaufgabe; Koordinationszahl und
Miller-Indizes kommen in Folien und Blatt **nicht** vor. Ob sie gerechnet werden, ist offen
(das Lehrbuch behandelt sie, siehe Abschnitt „Lehrbuch“).

## Kapitel 4: Erstarrung metallischer Schmelzen

Zusammenfassung des Kapitels (Folie 20): homogene gegen heterogene Keimbildung,
Kristallwachstum abhängig von der Abkühlgeschwindigkeit, Wanddicke, Korngröße und Kornform.
Phasenregel und p-T-Diagramm kommen in Kapitel 4 (Folie 4) und Kapitel 5 (Folien 5 und 6) vor.

**Inhalte**
- **Phasenregel** $F = K - P + 2$, bei konstantem Druck $F = K - P + 1$. Einstoff im
  p-T-Diagramm: Feld (2), Linie (1), Tripelpunkt (0); Felder fest, Schmelze, Dampf;
  Schmelz- und Siedepunkt bei Normaldruck (1 bar = 0,1 MPa); Druckachse logarithmisch in MPa.
- **Haltepunkte**: Reine Metalle zeigen beim Erstarren, Schmelzen und bei Umwandlungen im
  festen Zustand Haltepunkte (Temperatur bleibt eine Zeit lang gleich). Beim Erstarren wird
  Kristallisationswärme frei (exotherm), beim Schmelzen zugeführt (endotherm).
  Erwärmungskurve als Treppe mit Plateaus; das Siedeplateau ist länger als das Schmelzplateau
  (Verdampfen braucht mehr Wärme). Einstiegsfrage (Folie 5): Wie steigt die Temperatur von
  Wasser bei Wärmezufuhr (Gerade, Bogen, S-Kurve oder Treppe)?
- **Keimbildung**: wenige stabile Keime → grobes Korn, viele → feines. Homogen (in der reinen
  Schmelze, braucht Unterkühlung) gegen heterogen (vorhandene Oberflächen: Formwand,
  hochschmelzende Verbindungen in der Legierung wie Carbide, Nitride, Oxide, absichtlich
  zugegebene **Impfkeime**, arteigen oder artfremd). Unterkühlung $T = T_S - \Delta T$ (die
  Schmelze kühlt unter die Schmelztemperatur, ohne zu erstarren); nach Beginn der
  Kristallisation steigt die Temperatur wieder („Nase“). Energie des Keims
  $\Delta G = \Delta G_O + \Delta G_V$: Oberfläche kostet ($\Delta G_O > 0$, $\sim r^2$),
  Volumen gibt ($\Delta G_V < 0$, $\sim r^3$); kleine Keime lösen sich wieder auf, erst ab dem
  kritischen Radius (im Bild $r_0$) wächst der Keim; mehr Unterkühlung vergrößert
  $|\Delta G_V|$ → mehr stabile Keime. $G = H - T\,S$: sinkt G, wird Energie abgegeben, steigt
  G, muss Energie zugeführt werden; Stoffe streben kleinstes G an (unter $T_S$ ist fest
  günstiger als flüssig). Anschauung: unterkühltes Wasser (Video).
- **Ablauf**: Schmelze → Keime → Kristalle wachsen und „schwimmen“ in der Restschmelze →
  Kristalle stoßen aneinander, Korngrenzen, alles fest. **Gussblock**: feinkörniger Rand
  (starke Unterkühlung an der kalten Wand), Stängelkristalle längs der Wärmeabfuhr (senkrecht
  zur Formwand nach innen; die Folie sagt „in Richtung Wärmeabfuhr“), grobkörniger
  gleichachsiger Kern (geringe, ungerichtete Wärmeabfuhr). **Auftragschweißschicht** von unten
  nach oben: Grundwerkstoff; Zone feiner als der Grundwerkstoff; Übergang mit gerichtetem
  Wachstum, aber kleinen Körnern; stark gerichtete, sehr lange Körner; feinkörnige Oberfläche
  (Ordnen-Aufgabe, geringes Gewicht).
- **Druckguss** = Gießen in eine Dauerform (Metallform); Kaltkammermaschine mit Säulen, fester
  und beweglicher Formhälfte, Füllkammer, Gießkolben, Dosierlöffel. Dicke Wände und
  Materialanhäufungen kühlen langsam → grobes Korn, dünne schnell → feines Korn; dadurch
  örtlich verschiedene Festigkeit, Duktilität und Korrosion. Regel: gleichmäßige Wanddicke.
- **Kornformen**: globular (gleichachsig, kugelig), polyedrisch (vieleckig), dendritisch
  (Stängel, „Tannenbäume“); Kornform und Korngröße sind unabhängig (jede Form gibt es fein und
  grob). Feuerverzinkter Stahl zeigt große Zinkkörner („Zinkblumen“): die dünne Schicht erstarrt
  langsam, verschieden ausgerichtete Körner spiegeln Licht verschieden.

**Formeln**: $T = T_S - \Delta T$ ($T$ tatsächliche Erstarrungstemperatur, $T_S$
Schmelztemperatur, $\Delta T$ Unterkühlung in K); $G = H - T\,S$ (G Gibbs-Energie bzw. freie
Enthalpie, H Enthalpie, T absolute Temperatur, S Entropie); $\Delta G = \Delta G_O + \Delta G_V$
mit Kugeloberfläche $O = 4\pi r^2$ und Kugelvolumen $V = \frac43 \pi r^3$; Phasenregel.

**Aufgaben**: Aufgabenblatt: dasselbe Bauteil mit dicken und dünnen Abschnitten in Metallform
(Kokille) und Sandform gegossen, Gefüge begründen (Wärmeleitung der Form → Abkühlung →
Unterkühlung und Keimzahl → Korngröße → Eigenschaften; zusätzlich der Wanddicken-Effekt in jeder
Form); Erstarrungsstadien ordnen; Abkühlkurven eines reinen Metalls und einer Legierung in leere
Achsen zeichnen; Gefügebilder nach Korngröße und Kornform getrennt zuordnen (Falle: Maßstab
übersehen). Fragen auf Folien: Temperaturverlauf beim Erwärmen (Folie 5), Wirkung stark
unterschiedlicher Wanddicken (Folie 14), warum man an verzinkten Masten die Körner sieht
(Folie 17). Auf dem Blatt gibt es zweimal „Aufgabe 3“.

**Denkfehler**: Erstarren endotherm; die Temperatur steigt beim Erwärmen gleichmäßig (ohne
Plateaus); Haltepunkte nur beim Erstarren; Schmelz- und Siedeplateau gleich lang; reines Metall
erstarrt über einen Bereich; jede Legierung erstarrt über ein Intervall; viele Keime → grob,
langsam → fein; homogen und heterogen vertauscht; Impfkeime homogen; jeder Keim wächst;
Vorzeichen und Potenzen der Keimenergie vertauscht; Temperatur fällt nach Beginn der
Kristallisation sofort weiter; Gusszonen vertauscht; Stängel parallel zur Wand; dicke Wand →
feines Korn; ungleichmäßige Wanddicke günstig; dendritisch heißt immer grob; Sand gibt wegen der
rauen Wand feines Korn; Zinkflecken seien verschiedene Stoffe oder Rost.

**Bilder**: Abkühlkurve T(t) aus Abschnitten (mit Nase, Marken für Beginn und Ende der
Kristallisation), Erwärmungskurve T(Q), p-T-Diagramm (eigener Stoff oder Wasser, nicht das der
Folie), Energie über Keimradius, Gussblock-Querschnitt, Bauteil mit dicken und dünnen
Abschnitten mit Korngröße je Bereich für Metall- und Sandform, Gefügeschemata (Keime, Wachstum,
Raster aus drei Kornformen und zwei Korngrößen mit wechselndem Maßstab).

**Unklar**: Zink-Schmelzpunkt im Text der Folie 410 °C, die Kurve derselben Folie zeigt etwa
420 °C (Tabelle 419,5 °C, App nimmt die Tabelle; Siedepunkt 907 °C stimmt). Das p-T-Diagramm
der Folie (Magnesium) ist nicht stimmig: Schmelzlinie und Tripelpunkt bei etwa 715 °C statt
650 °C (Tabelle), die Kurve unter dem Tripelpunkt ist als Siedekurve beschriftet, ist aber die
Sublimationskurve (Siedepunkt bei 0,1 MPa passt); eigenes Diagramm verwenden. Kritischer
Radius ohne Formel. Zeichen: In Kapitel 4 heißt $T_S$ Schmelztemperatur und S Entropie, in
Kapitel 5 steht S für Schmelze; die App wählt eindeutige Zeichen.

## Kapitel 5: Zustandsdiagramme

Kern der Rechnungen in der Klausur (Ablesen, Hebelgesetz, Abkühlkurven). Die Zusammenfassung
(Folien 31 und 32) besteht nur aus der Einteilung der Systeme mit je einem Musterdiagramm:
**Diagrammtyp erkennen und einordnen** ist Kernstoff. Ausgerechnet wird auf den Folien nur der
Hebel an der Linse (Folien 13 und 14) und Zusammensetzung und Phasenanteile beim Eutektikum
(Folie 23); Gefügeanteile stehen nur als Bild (Folie 19).

**Inhalte**
- Zustandsdiagramme zeigen Aggregatzustand, Phasen und Gefüge über Zusammensetzung und
  Temperatur; nötig für Gießen, Schweißen, Wärmebehandlung (Auslagern, Glühen),
  Einsatzgrenzen. **Gelten nur** im Gleichgewicht, bei Normaldruck, langsamer
  Temperaturänderung, ohne Verunreinigungen und äußere Einflüsse (Spannungen, Magnetfelder).
- Begriffe: Legierung (Gemisch mehrerer Elemente mit metallischem Charakter), Phase (homogener
  Bestandteil), Schmelze **S**, Mischkristalle α, β; Liquidus (darüber flüssig), Solidus
  (darunter fest), dazwischen „breiig“ (Schmelze und Kristalle); Solvus (Grenze der
  Löslichkeit im Festen; heißt auch Löslichkeits- oder Segregatlinie). Die x-Achse zeigt den
  Anteil des rechten Stoffs B in Gewichtsprozent. Kurznamen: Basismetall plus Massenanteil des
  zweiten Elements (z. B. CuNi25, AgCu28, BiCd40).
- **Einteilung** (Folien 8, 31, 32): (1) vollständig unmischbar flüssig und fest (Fe-Pb wie
  Öl und Wasser: nur zwei Horizontale bei den Schmelztemperaturen; Felder $S_{Fe} + S_{Pb}$,
  darunter festes Fe + $S_{Pb}$, darunter festes Fe + festes Pb; Fe hat die kleinere Dichte
  und liegt oben); (2) vollständig mischbar flüssig und fest (Cu-Ni wie Wasser und Alkohol;
  **Linse**; Voraussetzung gleiches Gitter und ähnliche Atomgröße); (3) begrenzt mischbar mit
  drei Untertypen: flüssig mischbar, fest unmischbar (eutektisch, Bi-Cd), fest teilweise
  mischbar eutektisch (Ag-Cu), fest teilweise mischbar peritektisch (schematisch); (4)
  Sonderfall intermetallische Verbindungen. Folienfrage: Alltagsbeispiele je Gruppe.
- Diagramm aus **Abkühlkurven** konstruieren: Abkühlkurven für reines A, reines B und
  Zwischenlegierungen; obere Knicke ergeben die Liquidus, untere die Solidus, die Haltepunkte
  der reinen Stoffe sind die Endpunkte.
- Erstarrung einer Mischkristall-Legierung in vier Stadien (Schmelze, erste Mischkristalle,
  Wachstum, alles Mischkristall); die ersten Kristalle haben die Zusammensetzung auf der
  Solidus bei dieser Temperatur (nicht die der Legierung); Schmelze und Kristalle wandern
  entlang Liquidus und Solidus; Mengen nach dem **Hebelgesetz**.
- Mischkristall (ein Gitter mit Fremdatomen, vollständig löslich) gegen Kristallgemisch (aus
  Mischkristallen bei begrenzter Löslichkeit oder aus reinen Kristallen bei Unlöslichkeit).
- **Eutektikum** („das gut Gebaute“): Die Schmelze erstarrt bei **einer** Temperatur
  gleichzeitig zu zwei festen Phasen (bei Randlöslichkeit S → α + β, bei Unlöslichkeit zu
  reinen A- und B-Kristallen); niedrigste Schmelztemperatur, Haltepunkt, Lamellengefüge (kurze
  Diffusionswege). **Untereutektisch** = weniger B als $c_E$ (nicht „unter der eutektischen
  Temperatur“): Primärkristalle der A-Seite, die Restschmelze reichert sich entlang der
  Liquidus bis $c_E$ an und erstarrt bei $T_E$ als Eutektikum; übereutektisch spiegelbildlich.
  Bei Bi-Cd sind die Primärkristalle rein, keine Mischkristalle. Mit Randlöslichkeit: links der
  α-Grenze nur α, rechts der β-Grenze nur β, dazwischen α + β; Löslichkeit bei $T_E$ am größten,
  sinkt beim Abkühlen → Ausscheidung. Ein Eutektikum kann auch aus Mischkristall und
  intermetallischer Phase bestehen (Al und Al₂Cu). Festigkeit über der Zusammensetzung: in den
  Randfeldern steigt $R_m$ mit dem gelösten Anteil, im Zweiphasenfeld etwa auf einer Geraden,
  das Eutektikum liegt darüber (feines Gefüge).
- **Peritektikum** („das darum herum Gebaute“): S + α → β; die Horizontale liegt **zwischen**
  den beiden Schmelztemperaturen, die Liquidus hat kein Minimum; Felder S, α + S, β + S, α, β,
  α + β; Gefüge: alte Phase α als Kern, neue Phase β als Hülle (α löst sich dabei auf).
- **Intermetallische Phasen**: eigenes Gitter, feste Zusammensetzung, fast immer spröde (z. B.
  CuAl₂, auch θ-Phase; beim Abkühlen scheidet sich Cu aus dem Al-Mischkristall als CuAl₂ aus,
  das behindert Versetzungen und erhöht die Festigkeit, Brücke zu Kapitel 6). Al- und Cu-Block
  warm aneinandergepresst → mehrere intermetallische Schichten wachsen durch Diffusion, dicker
  mit Zeit und Temperatur (Frage auf Folie 28).
- Kennwerte Ag-Cu (Standarddaten, vor Verwendung gegen ein frei zugängliches Tabellenwerk
  prüfen): $T_E \approx 779$ °C, $c_E \approx 28$ % Cu, höchste Löslichkeit etwa 8,8 % Cu in Ag
  und etwa 8 % Ag in Cu (Gewichtsprozent). Geprüft am 16.11.2026 (M5 Schritt 2a): NIST nennt
  779,1 °C, 28,41 % Cu, 8,27 % Cu in Ag und 7,47 % Ag in Cu; die App nimmt diese Werte
  (docs/ENTSCHEIDUNGEN.md).

**Formeln**: Phasenregel; Hebelgesetz wie in der Vorlesung: Arme nach ihrer Lage, a links
($a = c_0 - c_S$), b rechts ($b = c_\alpha - c_0$), „über Kreuz“
$\frac{m_S}{m_\alpha} = \frac{b}{a} = \frac{c_\alpha - c_0}{c_0 - c_S}$; Anteile
$w_S = \frac{c_\alpha - c_0}{c_\alpha - c_S}$, $w_\alpha = 1 - w_S$; Probe
$w_S c_S + w_\alpha c_\alpha = c_0$. Gefügeanteile (c in % B) bei Unlöslichkeit im Festen:
untereutektisch $w_\text{prim} = \frac{c_E - c_0}{c_E}$, $w_E = \frac{c_0}{c_E}$; übereutektisch
$w_\text{prim} = \frac{c_0 - c_E}{100\,\% - c_E}$; mit Randlöslichkeit
$w_{\alpha,\text{prim}} = \frac{c_E - c_0}{c_E - c_{\alpha,\max}}$. Erstarrungsintervall
$\Delta T = T_\text{Liq}(c_0) - T_\text{Sol}(c_0)$ (nicht $T_L$, denn L steht für Legierung).
Massenanteil in einer Verbindung aus Molmassen (Chemie-Engine).

**Rechen- und Ableseschemata**
1. Phasenregel anwenden (Fallen: +2 statt +1; eine Schmelze aus zwei mischbaren Metallen als
   zwei Phasen gezählt; bei Fe-Pb sind die zwei getrennten Schmelzen aber wirklich zwei
   Phasen).
2. p-T-Diagramm ablesen (drei Ablesefragen auf Folie 6; Fallen: logarithmische Achse, bar und
   MPa, unter dem Tripelpunkt keine Flüssigkeit). Über dem Tripeldruck schneidet die Waagrechte
   zwei Linien (Schmelzen und Sieden), darunter nur die Sublimationslinie: Die Frage muss sagen,
   welche Temperatur gesucht ist.
3. Zustand bei (c₀, T): Feld ablesen; im Zweiphasenfeld **Konode** waagrecht ziehen, Enden
   loten (Schmelze auf der Liquidus, Kristall auf der Solidus bzw. Solvus). Bei Unlöslichkeit im
   Festen endet die Konode auf der Achse des reinen Stoffs; bei Fe-Pb braucht man keine Konode
   (Phasenanteile = Massenanteile von Fe und Pb). Temperaturbereiche einer Legierung: über der
   Liquidus flüssig, dazwischen breiig, unter der Solidus fest.
4. **Hebelgesetz** (Fallen: Hebelarme vertauscht, Verhältnis statt Anteil, %A statt %B,
   Hebel im Einphasenfeld, Liquidus und Solidus vertauscht). Grenzfälle: auf der Linie ist ein
   Arm null (100 % der einen Phase); nahe einer Linie reagiert das Verhältnis stark auf
   Ablesefehler (die Folienaufgabe liegt nahe der Linsenspitze), deshalb abgelesene Werte
   vorgeben.
5. Phasenanteile α und β unter $T_E$ (Konode zwischen den Löslichkeitsgrenzen; steht die
   β-Löslichkeit als „% A in B“ da, erst in % B umrechnen: $c_\beta = 100\,\% - x$).
6. **Gefügeanteile** Primärkristalle und Eutektikum direkt unter $T_E$ (Hebel endet bei
   $c_E$). Hauptfalle: **Phasenanteil mit Gefügeanteil verwechselt** (das Eutektikum ist ein
   Gefüge aus zwei Phasen, keine Phase).
7. **Abkühlkurve aus dem Diagramm**: Senkrechte bei $c_0$, Schnittpunkte von oben nach unten;
   Einphasenfeld steil, Zweiphasenfeld flacher mit Knicken, Dreiphasen-Horizontale Haltepunkt,
   Solvus schwacher Knick. Typen: reines Metall, Linse (kein Haltepunkt), eutektisch (ein
   Haltepunkt), unter-/übereutektisch (Knick, dann Haltepunkt), unmischbar (zwei Haltepunkte),
   innerhalb der Randlöslichkeit (kein Eutektikum, aber Ausscheidung). Jedem Abschnitt ein
   Gefügebild zuordnen (Knick: erste Primärkristalle; danach Wachstum, Schmelze wandert nach
   $c_E$; Haltepunkt: der Rest wird Eutektikum).
8. **Diagramm aus Abkühlkurven** konstruieren (auf dem Blatt sind nur die Kurven von A und B
   gegeben, die der Legierungen muss man selbst skizzieren; Fallen: Haltepunkt bei einer Linse,
   Liquidus unter Solidus, Linien enden nicht in den Schmelzpunkten).
9. Erstarrungsvorgang in Worten beschreiben (Schema von der Schmelze bis zum Gefüge bei
   Raumtemperatur).
10. Gewichts- und Atomprozent umrechnen (Falle: Achsen verwechselt).
11. **Diagrammtyp erkennen**: zwei durchgehende Horizontale bei $T_A$ und $T_B$ → unmischbar;
    Linse ohne Horizontale → mischbar; V-förmige Liquidus mit Horizontale unter beiden
    Schmelzpunkten über die ganze Breite → eutektisch, fest unlöslich; Horizontale endet vor den
    Achsen, mit Solvuslinien → eutektisch mit Randlöslichkeit; Horizontale zwischen den
    Schmelzpunkten → peritektisch.
12. **Unbeschriftetes Diagramm beschriften**: Felder (S, S + α, S + β, α, β, α + β) und Linien
    (Liquidus, Solidus, Solvus, eutektische Horizontale) zuordnen.

**Aufgaben**: Aufgabenblatt: Stimmt das reale Gefüge immer mit dem Diagramm überein (nein,
nur im Gleichgewicht); Mischkristall gegen Kristallgemisch; Diagramm aus Abkühlkurven
konstruieren und beschreiben; ein **unbeschriftetes** eutektisches Diagramm mit
Randlöslichkeit ablesen und deuten (Mischbarkeit, eutektische Zusammensetzung, Erstarrung einer
Legierung mit kleinem B-Anteil; Fallen: Eutektikum beschrieben, obwohl die Senkrechte die
Horizontale nicht trifft; Ausscheidung an der Solvus vergessen). Auf den Folien: p-T ablesen,
Hebelgesetz an der Linse, α und β beim Eutektikum ablesen und Anteile rechnen,
Alltagsbeispiele für Mischbarkeit, Zustand von Fe-Pb je Temperaturbereich, Al- und Cu-Block
(Folie 28).

**Denkfehler**: Diagramm gilt auch bei schneller Abkühlung; unmischbare Stoffe bilden eine
gemeinsame Schmelze; Mischkristall und Kristallgemisch vertauscht; vollständige Löslichkeit bei
verschiedenen Gittern; die ersten Kristalle haben die Zusammensetzung der Legierung; Eutektikum
= höchster Schmelzpunkt oder ein Bereich; Eutektikum und Peritektikum vertauscht; unter- und
übereutektisch vertauscht; „untereutektisch“ heiße unter der eutektischen Temperatur;
Primärkristalle bei Bi-Cd seien Mischkristalle; eutektisches Gefüge globular; Eutektikum sei
eine Phase; ein Eutektikum bestehe nur aus Metallen oder Mischkristallen; die peritektische
Horizontale liege unter beiden Schmelzpunkten; $c_S$ als Solidus gelesen; „AgCu28“ heiße 28 %
Ag; Löslichkeit steigt beim Abkühlen; intermetallische Phase duktil oder beliebig
zusammengesetzt; Ausscheidungen machen weicher; Pb schwimmt oben; unmischbare Schmelzen mit
Linse.

**Bilder** (alle aus Daten, eigene fiktive Systeme A–B oder Tabellendaten mit eigener
Linienform): Zweistoffdiagramm in allen Typen; Konstruktionsansicht (Abkühlkurven links,
Diagramm rechts); Abkühlkurve neben dem Diagramm mit Gefügekreisen an Knick- und Haltepunkten;
Hebelansicht mit Konode und Anteilsbalken; Fe-Pb als Schichtbild für die drei
Temperaturbereiche; Gefügeschemata (Primärkristalle in Lamellen, Kern und Hülle,
Ausscheidungen); Kugelraster für Mischkristall und Kristallgemisch; $R_m$ über der
Zusammensetzung. **Daten je Diagrammtyp**: Schmelztemperaturen $T_A$, $T_B$; bei Eutektikum
$T_E$, $c_E$, Liquidusäste; mit Randlöslichkeit zusätzlich $c_{\alpha,max}$, $c_{\beta,max}$ und
Löslichkeit bei Raumtemperatur (Solvus neigt sich nach außen); bei Peritektikum $T_P$ und die
drei Punkte auf der Horizontalen. Die Linien müssen berechenbar sein, damit die Engine zu jedem
T die Konodenenden kennt; Ablesewerte auf dem Raster oder mit Toleranz; Rechenaufgaben nennen
die abgelesenen Werte.

**Unklar**: Tippfehler „drei Phasen P = 2“ auf den Folien 5 und 6 von Kapitel 5 (in Kapitel 4,
Folie 4, richtig P = 3). Index L steht in der Vorlesung für **Legierung**, $c_S$ für Schmelze
auf der Liquidus: doppelte Verwechslungsgefahr, App wählt eindeutige Zeichen ($c_0$ für die
Legierung) und erklärt sie auf einer Lernkarte; das Al-Cu-Diagramm (Folie 27, englische Quelle)
nutzt dagegen L für „liquid“ und (Al), (Cu) für die Randmischkristalle, θ ist dort ein schmales
Band. Die eutektische Horizontale heißt auf den Folien 17 und 19 bis 21 „Soliduslinie“; das ist
richtig (zwischen ihren Endpunkten verläuft die Solidus auf der Horizontalen). Verschieden
benannt ist nur die Solvus („Löslichkeitslinie“, „Segregatlinie“, „α- bzw. β-Solvuslinie“).
Al₂Cu: Folie 55 Gew.-% Cu, aus Molmassen etwa 54 %; Diagramm in Atom-%, Text in Gewichts-%.
**Peritektikum**: Folie 25 sagt alte Phase als Kern, neue als Hülle; Folie 26 nennt beim Stahl
Austenit als Kern und Ferrit als Hülle, nach S + δ-Ferrit → Austenit wäre es umgekehrt;
Stahlbeispiel bis Kapitel 8 nicht abfragen. Gefügeanteile: Folie 19 zeichnet den Hebel auf der
eutektischen Horizontalen (Arme bis zur reinen Bi-Seite und bis $c_E$) und die Folien 19 und
20 zeigen die Schmelze auf dem Weg nach $c_E$; nur die ausgerechnete Zahl fehlt. Seigerungen
werden nicht benannt (Folie 15 zeigt nur ein Gussgefüge von CuNi25); mit Lehrbuchwissen
ergänzen und kennzeichnen. Schmelzpunkte auf den Folien leicht gerundet (Fe 1536 statt
1538 °C, Ni 1453 statt 1455 °C); es gilt die Tabelle. Folie 7 hat als Quelle nur einen
Platzhalter.

## Kapitel 6: Ver- und Entfestigungsmechanismen

Kern des Kapitels ist die Liste der **sechs Verfestigungs- und drei Entfestigungsmechanismen**
(Folie 3, Zusammenfassung Folien 37 und 38). Am ausführlichsten und damit am wichtigsten ist die
Ausscheidungshärtung (zwei Folien mit Beispiel, hervorgehobene Voraussetzung, zwei der vier
Aufgaben); die Glühkurve kommt dreimal vor (Folie 30, Folie 38, Aufgabenblatt). Die
Definitionen von Ver- und Entfestigung sind eingerahmt (Folien 4 und 29).

**Inhalte**
- Verfestigung: Festigkeit und Härte steigen, Duktilität sinkt; Entfestigung umgekehrt.
  **Gemeinsames Prinzip**: Etwas behindert die Bewegung der Versetzungen. Beispiel im Bild:
  derselbe Vergütungsstahl gehärtet (sehr fest, kaum dehnbar), vergütet, normalgeglüht (am
  weichsten). Alle Kurven haben dieselbe Anfangsgerade (Ergänzung: der E-Modul hängt kaum vom
  Gefüge ab).
- **Kaltverfestigung**: Kaltverformen → neue Versetzungen → höhere Versetzungsdichte →
  gegenseitige Behinderung → mehr Widerstand. „Kalt“ heißt unter der
  Rekristallisationstemperatur, nicht Raumtemperatur. Versetzungsdichte = Länge der
  Versetzungslinien je Volumen (m⁻² oder cm/cm³); im Mikroskop wird das Netz der
  Versetzungslinien mit wachsender Dehnung immer dichter (Folie 6). Härte steigt mit dem
  Verformungsgrad immer flacher, Bruchdehnung fällt erst steil, dann flach. Alltag: Büroklammer
  oder Kugelschreiber-Clip hin- und herbiegen. Kaltgewalztes Blech: gestreckte Körner,
  richtungsabhängig (anisotrop), unverformt gleich in alle Richtungen (isotrop).
- **Mischkristallhärtung**: Fremdatome (substitutionell bei ähnlichem Durchmesser und gleichem
  Gitter, z. B. Cu-Ni, Cu-Zn; interstitiell bei kleinen Atomen H, C, N, O in Fe) verzerren das
  Gitter. Cu-Ni (Folie 12): jede Zugabe verfestigt (Ni verstärkt Cu, Cu verstärkt Ni); die
  reinen Metalle sind am weichsten, Festigkeit und Streckgrenze haben bei mittleren Gehalten
  ein Maximum (im Bild eher auf der Ni-reichen Seite, nicht genau bei 50 %), die Bruchdehnung
  dort ein Minimum.
- **Ausscheidungshärtung**: Ausscheidungen entstehen aus übersättigtem Mischkristall, beim
  Erstarren oder durch Auslagern. Einteilung nach Lage: **intragranular** (im Korn) oder
  **intergranular** (auf Korngrenzen); nach Phasengrenze: **kohärent** (Gitterebenen laufen
  durch), **teilkohärent**, **inkohärent** (keine Gitterbeziehung). Versetzungen müssen Teilchen
  schneiden oder umgehen; **Orowan** in drei Stufen (Stau → Durchwölben bei höherer
  Schubspannung $\tau + \Delta\tau$ → Ring bleibt um das Teilchen; $\Delta\tau$ ist der
  Festigkeitsgewinn). Ablauf am Beispiel Al mit etwa 4 % Cu (Folie 15) in **vier** Schritten:
  1. **Lösungsglühen** im einphasigen α-Gebiet (Cu löst sich ganz),
  2. **Abschrecken** (keine Zeit für Diffusion, Cu bleibt zwangsweise gelöst: übersättigt),
  3. **Auslagern** (warm: Stunden bis wenige Tage; kalt: Monate bei Raumtemperatur; Diffusion
     bildet viele kleine Al₂Cu-Teilchen),
  4. **Abkühlen** auf Raumtemperatur.
  Vorher nur weicher α-Mischkristall, nachher α mit feinen Teilchen, hart. Ohne Abschrecken
  wenige große Teilchen, kaum Wirkung; viele kleine Teilchen wirken stärker (Folie 16;
  Begründung „engere Hindernisse“ ist Ergänzung). **Voraussetzung** im Zustandsdiagramm:
  Löslichkeit nimmt mit sinkender Temperatur ab (schräge Löslichkeitslinie). Zu heiß → Teilchen
  lösen sich, Wirkung weg. Kennwerte Al-Cu (frei zugänglich): größte Löslichkeit etwa 5,7 Gew.-%
  Cu bei etwa 548 °C, bei Raumtemperatur sehr gering. Anwendung: Nickel-Superlegierungen für
  Turbinenschaufeln mit kohärenten γ′-Teilchen $\mathrm{Ni_3(Al,Ti,Ta)}$ in γ-Matrix (Ausblick).
- **Dispersionshärtung**: von außen eingebrachte Oxide, Karbide, Nitride (z. B. Chromoxid in
  oxid-dispersionsgehärtetem Stahl); wirken wie inkohärente Teilchen; am beständigsten bei
  hoher Temperatur (Antwort der Vorlesung auf Folie 36).
- **Feinkornhärtung**: Die Lage der Gleitebenen ändert sich von Korn zu Korn, Versetzungen
  stauen sich an der Korngrenze („mehr Korngrenzen, mehr Widerstand“, Hall-Petch); feines Korn
  durch gesteuerte Erstarrung, Wärmebehandlung, Kornfeinungsmittel. **Einziger Mechanismus,
  der die Duktilität verbessert** (mehr Gleitebenen liegen günstig zur Last). Ergänzung zur
  offenen Frage auf Folie 28: Bei hoher Temperatur schadet feines Korn (Kriechen, schnelle
  Diffusion an Korngrenzen), deshalb sind Turbinenschaufeln grobkörnig oder einkristallin.
- **Umwandlungshärtung**: neue, härtere Phase, ausgelöst durch Temperatur, Alterung oder Druck
  (Stahl: Martensit, Kapitel 8 und 9; Beispiel austenitischer gegen martensitischen
  nichtrostenden Stahl).
- Aluminium nach Festigkeit: grobkörnig < feinkörnig < Mischkristall (z. B. Al-Mg) <
  ausscheidungsgehärtet (z. B. Al-Cu).
- Ausgeprägte Streckgrenze: Versetzungen sind festgeheftet, die Kurve „zittert“ um die untere
  Streckgrenze (Lüdersbänder; nur angerissen, siehe Kapitel 2).
- **Entfestigung durch Glühen**: Ablauf **Anwärmen** (bis der **Rand** die Glühtemperatur
  hat, $t_{an}$) und **Durchwärmen** (bis auch der **Kern** sie hat, $t_D$), zusammen
  **Erwärmen**; dann **Halten** ($t_H$) und **Abkühlen** ($t_{ab}$).
  **Erholungs- bzw. Spannungsarmglühen** unter etwa $0{,}4\,T_S$: baut Eigenspannungen ab (aus
  Härten, Vergüten, Abkühlen nach dem Gießen, spanender Fertigung); Versetzungen ordnen sich
  energieärmer an; keine sichtbare Gefügeänderung (Körner bleiben gestreckt), Härte sinkt nur
  wenig; langsam abkühlen. **Rekristallisationsglühen** bei etwa $0{,}4\,T_S$: neue,
  gleichachsige Körner durch Keimbildung und Wachstum wie beim Erstarren (Kapitel 4); danach
  Festigkeit und Zähigkeit wie unverformt, Kaltverfestigung aufgehoben; je stärker
  kaltverformt, desto feiner das neue Korn. Reihe der Härte: Ausgangszustand → stark verformt
  (deutlich härter) → erholt (kaum weicher) → rekristallisiert (etwa Ausgangshärte).
  **Kaltwalzen** (unter $0{,}4\,T_S$; Vorteile: maßgenau, gute Oberfläche, fester; Nachteile:
  hohe Kräfte, begrenzter Umformgrad, Eigenspannungen) gegen **Warmwalzen** (über
  $0{,}4\,T_S$; Vorteile: große Umformgrade, kleine Kräfte; Nachteile: ungenauere Maße, oft
  grobes Korn). **Diffusionsglühen** (= Lösungsglühen = Homogenisieren; die Namen meinen
  Vorgang, Zustand und Ergebnis): gleicht Kristallseigerungen aus der Erstarrung aus, sehr heiß
  (nahe Solidus), teuer, grobes Korn. Glühverfahren bei Stahl im Temperatur-Zeit-Bild
  (Vorgriff auf Kapitel 9): Diffusionsglühen weit über dem Umwandlungsbereich, Härten darüber
  mit Abschrecken und Anlassen bei niedriger Temperatur, Weichglühen am unteren Rand des
  Umwandlungsbereichs, Spannungsarmglühen darunter.

**Formeln**: Hall-Petch $\sigma_y = \sigma_0 + k_y\,d^{-1/2}$ ($\sigma_0$
Gitterreibspannung, $k_y$ Hall-Petch-Konstante des Werkstoffs, $d$ mittlerer Korndurchmesser),
Änderung $\Delta\sigma = k_y\,(d_{neu}^{-1/2} - d_{alt}^{-1/2})$; $T_R \approx 0{,}4\,T_S$
**in Kelvin** (Folien sagen es nicht; Literatur 0,3 bis 0,5); Kalt- oder Warmumformung danach;
Versetzungsdichte = Linienlänge/Volumen; Kaltverformungsgrad (Ergänzung); Hebelgesetz für den
Anteil der Ausscheidungen (Kapitel 5).

**Rechenschemata**
1. Neue Streckgrenze nach Kornfeinung (einzige Rechnung des Kapitels, Folie 23; Fallen: µm
   statt mm bei $k_y$ in MPa·√mm, Faktor $\sqrt{1000}$; $d$ statt $d^{-1/2}$; Differenz vor
   der Wurzel; zu $\sigma_0$ statt zur alten Streckgrenze addiert; größeres Korn = fester).
2. Rückwärts: Korngröße für eine Ziel-Streckgrenze; $\sigma_0$ und $k_y$ aus zwei Messpunkten
   (Gerade über $d^{-1/2}$).
3. Rekristallisationstemperatur in K, Kalt- oder Warmumformung entscheiden (Falle: in °C
   gerechnet). Pfiffig: Blei und Zinn verformen sich bei Raumtemperatur schon „warm“. Nur mit
   deutlichem Abstand zur Grenze fragen (siehe Unklar).
4. Eignet sich eine Legierung zum Ausscheidungshärten? Zusammensetzung zwischen Löslichkeit bei
   Raumtemperatur und größter Löslichkeit; gibt es auf beiden Seiten eine schräge
   Löslichkeitslinie, eignen sich beide Randbereiche. Lösungsglühen über der Löslichkeitslinie
   und unter der eutektischen Linie; abschrecken, auslagern. Fallen: Lösungsglühen im
   Zweiphasengebiet (es löst sich nicht alles) oder über der eutektischen Linie (schmilzt an).
5. Anteil der Ausscheidungsphase mit dem Hebelgesetz.

**Aufgaben**: Aufgabenblatt: **zwei** Teppichbilder (Versetzung als Falte) einem Mechanismus
zuordnen, eines mit durchgehendem Balken quer zur Falte (gedeutet als Korngrenze, also
Feinkornhärtung), eines mit einzelnen Klötzen (Teilchen, wie Folie 13 bei der
Ausscheidungshärtung); drei Zustandsdiagramme: welches lässt sich ausscheidungshärten (nur das
mit begrenzter, temperaturabhängiger Löslichkeit); Zusammensetzung wählen und Ablauf
beschreiben; Glühkurve beschriften (Rand, Kern, Erwärmen, Anwärmen, Durchwärmen, Halten,
Abkühlen). Fragen auf Folien: Alltagsbeispiele (Folie 8), Versetzungsdichte schätzen
(Folie 11), drei Begründungsfragen (Folie 28: gemeinsames Prinzip, warum viele kleine
Teilchen, warum feines Korn auch schwächen kann), Mechanismus für hohe Temperatur (Folie 36).
Weitere Aufgabenarten für die App: Glühverfahren dem Zweck zuordnen (Eigenspannungen abbauen,
Kaltverfestigung aufheben, Seigerungen ausgleichen); Ursachen von Eigenspannungen erkennen;
Kalt- oder Warmwalzen nach Anforderung wählen; Ausscheidungsart am Gitterbild erkennen; die
vier Schritte des Al-Cu-Beispiels ordnen und begründen; ein Gefüge mit allen Hindernisarten
antippen (Folie 1); Aluminium-Zustände ordnen.

**Denkfehler**: Verfestigung erhöht die Duktilität; Feinkorn senkt die Duktilität; kalt =
Raumtemperatur; substitutionell und interstitiell vertauscht; intragranular und intergranular
vertauscht; kohärent = keine Gitterbeziehung; langsam abkühlen gibt höchste Festigkeit;
Ausscheidungen bilden sich beim Abschrecken; wenige große Teilchen stärker; jede Legierung mit
Mischkristall härtbar; je mehr Legierungselement, desto fester (bis zum reinen Zweitmetall);
Mischkristallhärtung erhöht die Bruchdehnung; Verfestigung erhöht den E-Modul; Reihenfolge der
Ausscheidungshärtung vertauscht; Kalt- und Warmauslagern vertauscht; Dispersionsteilchen durch
Auslagern; Ring beim Schneiden; Kaltverfestigung hochtemperaturbeständig; Erholung bildet neue
Körner oder bringt die Ausgangshärte zurück; Rekristallisation erhält die Verfestigung; starke
Verformung gibt grobes Korn; Spannungsarmglühen schnell abkühlen; Diffusionsglühen kühl und
kornfeinend; Kalt- und Warmwalzen vertauscht; kaltgewalztes Blech isotrop; Versetzungsdichte
sinkt beim Verformen.

**Bilder**: Hall-Petch-Gerade; σ-ε-Kurven mehrerer Zustände (gleiche Anfangsgerade);
Härte und Dehnung über dem Verformungsgrad; Versetzungsnetz, das mit der Dehnung dichter wird;
Festigkeit, Streckgrenze und Bruchdehnung über dem Legierungsgehalt; Versetzungsstau an der
Korngrenze; Gefüge vor und nach der Ausscheidungshärtung; Ausschnitt eines Zustandsdiagramms mit
Löslichkeitslinie und daneben das Temperatur-Zeit-Bild der Ausscheidungshärtung; drei
Diagrammtypen nebeneinander; Glühkurve mit Rand und Kern; Glühverfahren als Temperaturtreppe;
Körner im Walzspalt (kalt gestreckt, warm neu gebildet); Härtereihe bei Erholung und
Rekristallisation; Voronoi-Gefüge (gleichachsig gegen gestreckt, verformt → erholt →
rekristallisiert, fein gegen grob); ein Gefüge mit allen Hindernissen; Gitterbilder
(substitutionell, interstitiell, kohärent bis inkohärent); Orowan in drei Bildern; eigene
Teppich-Eselsbrücke.

**Unklar**: Folie 23 schreibt die Hall-Petch-Differenz ohne Exponent und mischt µm mit √mm
(App rechnet mit voller Formel). „Diffusionsglühen = Lösungsglühen = Homogenisieren“ auf den
Folien, obwohl das Lösungsglühen beim Ausscheidungshärten ein eigener Schritt ist (nicht als
Gegensatz abfragen). Hochtemperatur-Frage: Dispersion „am beständigsten“ formulieren, weil auch
ausscheidungsgehärtete Superlegierungen heiß laufen. Lüdersbänder und gezackte Kurve werden
vermischt (nur Grundlagenfrage). Zur Richtungsabhängigkeit (Folie 10): Festigkeit und
Bruchdehnung verlaufen gegenläufig, das Minimum der Festigkeit liegt schräg zur Walzrichtung,
nicht quer; „quer zur Walzrichtung am schwächsten“ nicht abfragen. Folie 33 (Eisen): nach einer
Stunde knapp über $0{,}4\,T_S$ zeigt sich nur Erholung, Rekristallisation erst deutlich
darüber; $0{,}4\,T_S$ ist nur ein grober Richtwert (hängt auch von Verformungsgrad und
Glühdauer ab). Folie 7: die Kurvennamen im Bild sind nicht erklärt. Folie 19: Folgen der
γ′-Spaltung nicht erklärt. Die Begründungsfragen und die Versetzungsdichte haben in der
Vorlesung keine Antwort; die Versetzungsdichte beantwortet das Lehrbuch (Abschnitt „Lehrbuch“
unten), die übrigen Antworten aus Lehrbuchwissen vor dem Einbau inhaltlich prüfen. $k_y$ ist
nicht einheitlich tabelliert (als „angenommen“ kennzeichnen). Auf dem Aufgabenblatt gibt es
zweimal „Aufgabe 3“.

## Kapitel 7: Stahlwerkstoffe – Herstellung

Reines Ablaufwissen ohne Rechnungen; Rechnungen entstehen über die Chemie-Engine. **Kernstoff
ist die Zuordnung Schritt → Anlage → Eingang → Ausgang**: Jede Folie zu einem Schritt endet
damit, und die Zusammenfassung (Folien 22 bis 24) wiederholt genau diese Paare. Erze,
Anlagengrößen, Elektroofen und Strangguss fragt das Blatt nicht ab; sie wiegen weniger.

**Inhalte**
- Eisen kommt nur gebunden vor, meist als Oxid; es macht etwa 5 Gew.-% der Erdkruste aus
  (Tabellenwert). Erz = Eisenverbindung + Gangart (taubes Gestein). Vier Erze: Hämatit Fe₂O₃
  (Roteisenstein), Magnetit Fe₃O₄ (Magneteisenstein), Limonit FeO(OH)·nH₂O (Brauneisenstein),
  Siderit FeCO₃ (Spateisenstein); Eisengehalt Magnetit > Hämatit > Limonit > Siderit (Engine
  rechnet aus der Formel). Vorräte und Abbau je Jahr nur als Richtwert der Folie.
- **Prozesskette** mit Eingang → Ausgang: Reduktion (Eisenerz → Roheisen im Hochofen bzw.
  Eisenschwamm bei der Direktreduktion) → Frischen (Roheisen bzw. Eisenschwamm → Rohstahl) →
  Sekundärmetallurgie (Rohstahl → Stahl) → Gießen (Stahl → Halbzeug: Block bzw. Bramme). Zwei
  Wege: Hochofen und Sauerstoffkonverter oder Schrott (und Eisenschwamm) im Elektroofen; beide
  treffen sich in der Pfanne. Ausblick (Folie 5): Halbzeug wird wieder erwärmt und warmgewalzt
  zu Band, Blech, Trägern, Schienen, Profilen, Draht; Rohre nach dem Pilgerschrittverfahren.
  **Gleichwertige Namen**, die die App annimmt: Frischen = Raffination = Oxidation der
  Roheisenbegleiter; Sekundärmetallurgie = Reinigung und Veredelung; Sauerstoff-Blasverfahren
  = LD-Verfahren.
- **Hochofen**: Erz aufbereiten: große Brocken brechen und mahlen, **anreichern** (Gangart
  entfernen, Fe-Gehalt steigt), zu feines Erz **agglomerieren** (sintern zu porösen Brocken oder
  zu Pellets brennen, damit das Gas durchkommt); Stückerz geht direkt in den Ofen. **Koks** aus
  Steinkohle (auf etwa 1000 °C erhitzt, Ergänzung: unter Luftabschluss; flüchtige Bestandteile
  entweichen, poröser Kohlenstoff bleibt). **Möller** = Erz + **Zuschläge** (z. B. Kalkstein;
  senken den Schmelzpunkt der Gangart, wirken als Flussmittel, bilden Schlacke); Koks kommt in
  eigenen Lagen. Oben Einsatz durch die Gichtglocke, unten Heißwind über Ringleitung und
  Windformen, Gegenstrom; Koks ist Brennstoff und liefert CO als Reduktionsmittel. Wand aus
  Stahlmantel, feuerfestem Mauerwerk und Wasserkühlung. Abschnitte von oben: Gicht, Schacht,
  Kohlensack, Rast, Gestell. **Zonen** von oben: Trocknen und Vorwärmen; Reduktion (CO und C
  reduzieren, das Eisen bleibt fest); Kohlung (Eisen nimmt C auf, der Schmelzpunkt sinkt von
  1538 °C auf etwa 1150 °C; Ergänzung: Eutektikum 1147 °C, Kapitel 8); Schmelzen (Koks verbrennt
  mit dem Heißwind); Temperatur grob von etwa 200 °C oben bis etwa 2000 °C unten. Im Gestell
  Roheisen unten, Schlacke oben, beide getrennt abgestochen. **Gichtgas** (viel N₂, giftiges
  CO, wenig H₂ und CH₄) heizt den Wind auf, ist also kein Abfall. Roheisen mit etwa 3 bis 5 % C
  ist spröde und nicht schmiedbar. Anlagengrößen und Bedarf je Tonne Roheisen (Erz, Koks, Luft,
  Schlacke, CO₂) nur als „Richtwert der Vorlesung“ (für das Bild „Stoffbilanz“).
- **Direktreduktion** im Schachtofen: oben Pellets und Stückerz, in der Mitte Reduktionszone mit
  eingeblasenem Prozessgas, unten Kühlzone. Reduktionsmittel Erdgas, Erdöl, Braunkohle oder CO,
  künftig Wasserstoff (dann fast kein CO₂); unter 1000 °C, nichts schmilzt; Produkt fester,
  poröser **Eisenschwamm** (etwa 95 % Fe), der im Elektroofen weiterverarbeitet wird; deutlich
  weniger CO₂ als der Hochofen.
- **Frischen**: Roheisenbegleiter werden oxidiert; der Kohlenstoff geht als Gas (CO) mit dem
  Abgas, die Oxide von Si, Mn und P gehen mit den Zuschlägen in die **Schlacke**; danach unter
  2 % C (Grenze Stahl/Gusseisen). **Sauerstoff-Blasverfahren**: Konverter mit Schrott und
  flüssigem Roheisen füllen → reinen O₂ über eine Lanze von oben aufblasen, Zuschläge (Kalk und
  Dolomit) zugeben, Abgas zur Entstaubung → kippen, erst Stahl in die Gießpfanne → dann Schlacke
  in die Schlackenpfanne. Schrott ist **Kühlmittel** (die Oxidation ist exotherm).
  **Elektrostahl**: Lichtbogen zwischen Elektroden von oben und Einsatz, über 3000 °C; Einsatz
  Schrott, Eisenschwamm, Roheisen, Kalk, Reduktionsmittel; erst Schlacke, dann Stahl abstechen.
- **Sekundärmetallurgie** in der Pfanne (vier Ziele): Legieren (Mn, Cr, Ni, Mo, V, Ti als
  Pulver oder Fülldraht), Entgasen (Vakuum, H₂ und N₂), Desoxidieren = „Beruhigen“ (freien
  Sauerstoff an Al, Si oder Ca binden; entscheidet über beruhigtes oder unberuhigtes Vergießen),
  Reinigen (Spülgas Argon von unten durchmischt, Einschlüsse steigen auf).
- **Blockguss**: an der Gießpfanne Stopfen mit Stopfstange und Ausgussstein, die Form heißt
  Kokille; **steigend** (über Gießtrichter und Kanäle in der Gespannplatte füllen sich mehrere
  Kokillen von unten) oder **fallend** (Strahl fällt von oben in eine Kokille auf der
  Bodenplatte). **Unberuhigt** vergossen: Vorteile weniger Lunker und bessere Oberfläche,
  Nachteil Gasblasen; **beruhigt**: Vorteile gleichmäßiges Gefüge und gut schweißbar,
  Nachteile Lunker oben und feine Al₂O₃-Einschlüsse (Folie 20 markiert Vor- und Nachteile
  farbig). **Strangguss**: Pfanne → Verteiler → wassergekühlte Kokille (nur die Randschicht
  erstarrt) → innen noch flüssiger Strang wird laufend im Bogen durch Rollen und Wasserdüsen
  gezogen und erstarrt ganz → mitfahrender Schneidbrenner → Brammen.

**Reaktionen (Standard, für die Chemie-Engine)**: Fe₂O₃ + 3 CO → 2 Fe + 3 CO₂ (und die Stufen
über Fe₃O₄ und FeO), FeO + C → Fe + CO, C + O₂ → CO₂, Boudouard CO₂ + C ⇌ 2 CO,
Fe₂O₃ + 3 H₂ → 2 Fe + 3 H₂O, CaCO₃ → CaO + CO₂, CaMg(CO₃)₂ → CaO + MgO + 2 CO₂ (Dolomit),
CaO + SiO₂ → CaSiO₃; Frischen: 2 C + O₂ → 2 CO (Gas), Si + O₂ → SiO₂, 2 Mn + O₂ → 2 MnO,
4 P + 5 O₂ → 2 P₂O₅, P₂O₅ + 3 CaO → Ca₃(PO₄)₂; Desoxidation mit Al zu Al₂O₃ bzw. mit Si zu SiO₂.
Oxidationszahlen: Fe₃O₄ gemischt (+II und +III).

**Rechenschemata (über Chemie)**: Eisenanteil aus der Formel (Falle: Zahl der Fe-Atome
vergessen, Kristallwasser); Erzbedarf mit Gangart (Falle: mal statt geteilt); CO-Bedarf und
CO₂ je t Fe (Falle: Koeffizienten umgedreht, L und m³); Normkubikmeter: 1 Nm³ = 1 m³ Gas bei
0 °C und 1,01325 bar, $V_{m,n} = 22{,}414$ L/mol, $n = V_n / V_{m,n}$ (Falle: 24,5 L/mol von
25 °C, m³ wie L); Redox-Analyse (Falle: „Koks wird reduziert“); C-Bilanz beim Frischen;
Hochrechnen je Tag (Dreisatz). **Stöchiometrie gegen Folienwerte** (selbst gerechnet): je t Fe
mindestens etwa 1,43 t Fe₂O₃, 0,32 t C, 602 Nm³ CO bzw. H₂ und 1,18 t CO₂ aus der Reduktion;
die Richtwerte der Vorlesung liegen höher (Gangart, Koks auch als Brennstoff, Gas im
Überschuss, Roheisen kein reines Fe). Aufgabe: „Warum ist der Wert der Anlage größer?“; Falle:
die Mindestmenge als gesamtes CO₂ ausgeben.

**Aufgabenblatt**: Prozesskette ergänzen (Ausgangsrohstoff und drei Schritte bis Stahl, ohne
Gießen); Hochofen-Schnitt an sechs Stellen beschriften (zwei Schichten im Schacht,
Gichtgasabzug, Windformen, Schlacke, Roheisen); die vier Maßnahmen der Sekundärmetallurgie
beschreiben; Kurzfragen (Koks und Möller, Alternative zum Hochofen und ihr Produkt, warum
Schrott im Konverter); steigenden und fallenden Blockguss skizzieren mit Vor- und Nachteilen.

**Denkfehler**: Möller = Erz + Koks; Koks = Holzkohle; Gangart = Eisenoxid; Zuschläge senken den
Schmelzpunkt des Eisens (das tut der Kohlenstoff; Zuschläge machen die Gangart flüssig);
Sintern oder Pelletieren erhöht den Fe-Gehalt (verwechselt mit Anreichern); Frischen gibt
Kohlenstoff zu; Kohlenstoff geht beim Frischen in die Schlacke; Erz wird oxidiert;
Reduktionsmittel CO₂ oder O₂; Heißwind = reiner Sauerstoff; Gichtgas ist Abfall;
Direktreduktion liefert flüssiges Eisen; Eisenschwamm ist reines Eisen; „Direktreduktion“ mit
„direkter Reduktion“ (FeO + C) verwechselt; Schlacke sinkt; Schrott als Brennstoff; Abstich-
Reihenfolge von Konverter und Elektroofen vertauscht; Normkubikmeter bei 20 oder 25 °C; der
Strang verlässt die Kokille ganz erstarrt; beruhigt und unberuhigt vertauscht; beruhigter Stahl
hat keine Lunker; Roheisen zäh; Abschnitte und Zonen vertauscht. **Vorsicht bei falschen
Optionen**: „Argon entgast“ nur als Frage nach der Maßnahme der Vorlesung (Vakuum, Folie 18)
stellen, nie als Aussage „Argon entgast nicht“ (Spülgas senkt in der Praxis auch H und N);
beim Desoxidieren als falsche Optionen nur Ni, Cu oder Mo, nie Mn, Ti, V oder Cr (Mn und Ti
desoxidieren tatsächlich, Cr bindet Sauerstoff stärker als Fe).

**Bilder**: Prozesskette als Flussbild mit zwei Wegen und Eingang/Ausgang je Schritt; Hochofen
aus Trapezen mit Zonen und Temperaturprofil, Gegenstrom-Pfeile, Felder zum Beschriften per
Ziehen; Schachtofen der Direktreduktion neben dem Hochofen; Stoffbilanz Hochofen gegen
Direktreduktion; Erztabelle mit Eisenanteil; Ablauf im Konverter als vier Bilder;
Lichtbogenofen; Pfanne mit vier Maßnahmen; Block beruhigt/unberuhigt; steigender und fallender
Guss; Strangguss mit flüssigem Kern, der im Bogen schmaler wird.

**Unklar**: Vor- und Nachteile von steigendem und fallendem Guss verlangt das Blatt, die
Folien nennen sie nicht (auch nicht in der neuen Fassung vom 20.11.2026). Vorschlag aus der
Fachliteratur (vor dem Einbau inhaltlich prüfen): steigend ruhiges Füllen ohne Spritzer
(saubere Oberfläche, weniger Oxidation), mehrere Blöcke zugleich, aber Aufwand (aufwendigere
Gießanlage), Stahlverlust in Trichter und Kanälen und Einschlüsse aus dem Kanalmaterial; fallend
einfach und billig (einfachere Anlage) ohne Kanalverlust, heißester Stahl oben (gegen Lunker),
aber turbulentes Füllen mit Spritzern (schlechtere Oberfläche), stärkere Oxidation, Verschleiß
der Bodenplatte, nur ein Block je Guss. **Mitschrift des Nutzers** (handschriftlich auf
Folie 19 der Fassung vom 20.11.2026, laut Nutzer eigene Notizen): steigend ruhiges, spritzfreies
Füllen mit weniger Oxidation, dafür aufwendigere Gießanlage; fallend einfachere Anlage, dafür
turbulente Strömung und stärkere Oxidation. Sie deckt sich mit dem Vorschlag und stützt ihn; als
Mitschrift liefert sie aber nur Ideen (Regeln wie bei Chemie), die App bleibt bei der
gekennzeichneten Ergänzung. Kernpunkte für Fragen sind die vier, die Mitschrift und Literatur
gemeinsam nennen (ruhig und spritzfrei gegen turbulent, weniger gegen mehr Oxidation,
aufwendige gegen einfache Anlage); die übrigen Punkte nur als Zusatz. Die Mitschrift nennt beim
fallenden Guss in Klammern auch Seigerungen als Folge der turbulenten Strömung; das ist in der
Fachliteratur nicht die übliche Begründung (Seigerungen entstehen beim Erstarren): nicht
abfragen.
Roheisen C-Gehalt 3 bis 5 % (Text) gegen 3 bis 4 % (Bild). Magnetit „max. 70 %“ (Folie) gegen
72,4 % (rein, gerechnet): nicht mischen; Siderit „max. 50 %“ ist für reines FeCO₃ (48,2 %)
nicht erreichbar: nur rechnen, den Folienwert nicht abfragen. Spülgas Argon (Text) oder
Stickstoff/Argon (Bild). Zonen-Temperaturen nur grob. Auf Folie 10 passt nur die Hochrechnung
für Koks nicht zu den eigenen Werten (0,4 t mal Tagesleistung ergibt mehr als angegeben); alle
anderen Werte und Folie 13 passen. Folie 5 nennt den Hochofenweg „Gusseisenzweig“ mit flüssigem
Gusseisen; gemeint ist Roheisen. Folien 10 und 13 schreiben „Co₂“; in der App immer CO₂.
Aufgabenblatt S. 4 trägt eine falsche Überschrift (fragt nach der Sekundärmetallurgie).

## Kapitel 8: Stahlwerkstoffe – Fe-C-Diagramm

Wissens- und Ablesekapitel, das unmittelbar auf Kapitel 5 aufbaut; weder Folien noch Blatt rechnen etwas. **Kernstoff** sind
sechs Punkte, die in der Gliederung (Folie 3), in der Zusammenfassung (Folie 17) und auf dem Aufgabenblatt gleichermaßen
vorkommen: die Modifikationen des Eisens mit Gitter und Temperaturbereich (Allotropie), die Grenze Stahl/Gusseisen bei 2,06 % C
und ihr Grund, metastabiles gegen stabiles System, Perlit als Phasengemisch aus dem eutektoiden Zerfall, die drei Stahlgruppen
(unter-, eu-, übereutektoid) mit Umwandlungsweg und Gefüge bei Raumtemperatur, die Lage des Peritektikums. Das **Schema der
Stahlgefüge** (Lückenbild auf Folie 14, gelöst auf Folie 17, noch einmal als Aufgabe auf dem Blatt) ist das wichtigste
Einzelbild; dazu verlangt das Blatt **Erstarrungsweg und Abkühlkurve** eines übereutektoiden Stahls (1,8 % C). Weniger Gewicht:
die Gusseisenseite des Diagramms (Ledeburit, Primärzementit nur als Feldnamen in Bildern, Kapitel 12), Punktbuchstaben und
Linienkürzel A1 bis A3 (nur im Bild auf Folie 15), der Lamellenabstand (eine Folie, nicht in der Zusammenfassung), die
„etwa“-Temperaturen der Fallbeispiele und die Folgen peritektischer Stähle (ein Satz). **Gefüge- und Phasenanteile mit dem
Hebel** rechnet die Vorlesung in Kapitel 8 nicht; sie folgen aber direkt aus Kapitel 5, und das Diagramm der Titelfolie stammt
aus einer Quelle zur Bestimmung genau dieser Anteile: als Rechnung naheliegend, in der App als Ergänzung ab Vertiefung.

**Inhalte**
- Gliederung der ganzen Vorlesung (Folie 2, wie Kapitel 1) und Inhalt des Kapitels (Folie 3): Grundlagen Eisen, Stahl und
  Gusseisen, metastabiles und stabiles Diagramm, Perlit, drei Fallbeispiele, Peritektikum.
- **Eisen** (Folie 4): Zeichen Fe, Dichte 7,87 g/cm³ (passt zur Tabelle). **Allotropie**: Das Kristallgitter wechselt mit
  der Temperatur. Modifikationen von unten nach oben: α-Fe krz bis 769 °C (ferromagnetisch); β-Fe krz von 769 bis 911 °C
  (gleiches Gitter wie α, nur über der **Curie-Temperatur** 769 °C nicht mehr ferromagnetisch); γ-Fe = **Austenit** kfz von
  911 bis 1392 °C; δ-Fe krz von 1392 bis 1536 °C; darüber Schmelze. Bild: Abkühlkurve des reinen Eisens mit Haltestufen bei
  1536, 1392, 911 und (so gezeichnet) 769 °C, je Bereich ein Würfel des Gitters, Beschriftung magnetisch/unmagnetisch.
- **Löslichkeit von Kohlenstoff** hängt vom Gitter ab (Folie 4): δ-Fe höchstens 0,1 %, Austenit höchstens 2,06 % (die Folie
  druckt 2,96 %, Tippfehler, siehe Unklar), α-Fe höchstens 0,02 % (Gew.-%). Ergänzung: C sitzt als Einlagerungsatom in den
  Lücken des Gitters (Kapitel 3); kfz hat zwar die dichtere Packung, aber die größeren einzelnen Lücken. Die Höchstwerte gelten
  bei 1493 °C (δ), 1147 °C (γ) und 723 °C (α); darunter sinkt die Löslichkeit (Linien ES und PQ).
- **Stahl und Gusseisen** (Folie 5): beide sind Fe-C-Legierungen; unter 2,06 % C Stahl, darüber Gusseisen. Grund der Grenze:
  2,06 % ist die größte Löslichkeit von C im Austenit (Punkt E). Das Diagramm endet bei **6,67 % C**, weil das reinem
  **Zementit Fe₃C** entspricht; deshalb ist es genau genommen ein **Fe-Fe₃C-Diagramm** (der rechte Rand ist die Verbindung,
  nicht reiner Kohlenstoff; Folie 5 sagt, darüber gebe es keine weitere Mischphase). Ergänzung: Höhere C-Gehalte sind
  technisch bedeutungslos; nicht gebundener Kohlenstoff läge als Graphit vor (stabiles System). Bild: Diagramm mit roter Senkrechten Stahl | Gusseisen.
- **Metastabil und stabil** (Folie 6): metastabiles System Fe-Fe₃C: der Kohlenstoff liegt als Zementit vor, obwohl Graphit
  energetisch günstiger wäre; stabiles System Fe-C: nicht gelöster Kohlenstoff liegt als Graphit vor (niedrigste Energie).
  Die Technik nutzt meist das metastabile. **Beide** beschreiben das Gleichgewicht (sehr langsame Abkühlung, Diffusion
  vollständig). Bild: beide Linienzüge übereinander; stabil liegen die Waagrechten höher (eutektisch 1153 statt 1147 °C,
  eutektoid 738 statt 723 °C) und die Punkte E und S etwas weiter links (weniger C); die Liquidus des Graphits steigt rechts
  vom Eutektikum steil an. Ergänzung: Welches System sich einstellt, hängt von Abkühlgeschwindigkeit und Legierungselementen ab
  (Si fördert Graphit, Mn und Cr fördern Karbide); Grauguss in Kapitel 12. Sonst nennt das Kapitel keine Legierungselemente.
- **Perlit** (Folie 7): keine Phase, sondern ein **Phasengemisch** (Gefüge, „Morphologie“) aus Ferrit und Zementit in
  **Lamellen**, eutektoid verwachsen. Entsteht beim **eutektoiden Zerfall** des Austenits bei 0,8 % C und 723 °C:
  γ-Fe → α-Fe + Fe₃C. Die **Abkühlgeschwindigkeit** bestimmt den Lamellenabstand: schnell → feiner Perlit, fester und
  härter; langsam → grober Perlit, weniger fest, dafür zäher. Perlit ist wichtig für die Festigkeit der
  Baustähle. Bilder: Schliff mit Zementit- und Ferritlamellen, Ausschnitt der Stahlecke mit Rahmen um 0,8 %.
- **Fallbeispiel untereutektoider Stahl** (Folien 8, 9; 0,4 % C): Schmelze → (etwa 1510 °C) Austenit + Schmelze → (etwa
  1445 °C) Austenit → (etwa 790 °C) Austenit + Ferrit → (723 °C) Ferrit + Perlit. Dazu Schliffbilder von C45 und C60 (Ferrit
  hell, Perlit dunkel und lamellar; C60 mit mehr Perlit), Abkühlkurve neben der **vereinfachten Stahlecke ohne δ-Gebiet**;
  die Linien heißen dort Liquidus, Solidus, Beginn der γ-α-Umwandlung (GS), Ende der γ-α-Umwandlung (723 °C) und
  Löslichkeitsgrenze von C im α-Eisen (PQ). Kürzel im Bild: Sm für Schmelze, Au für Austenit. Folie 9 ist das Standbild einer
  Animation (in der PDF nur das erste Bild, Schmelze).
- **Fallbeispiel eutektoider Stahl** (Folien 10, 11; 0,8 % C, Bild C80): Schmelze → (etwa 1480 °C) Austenit + Schmelze →
  (etwa 1375 °C) Austenit → (723 °C) vollständig Perlit. Schliff nur Lamellen; Abkühlkurve mit Gefügekreisen (Schmelze,
  Austenit, entstehende Zementitlamellen, Perlit). Folie 11 wieder Standbild der Animation.
- **Fallbeispiel übereutektoider Stahl** (Folien 12, 13; 1,4 % C, Bild C140): Schmelze → (etwa 1440 °C) Austenit + Schmelze →
  (etwa 1260 °C) Austenit → (etwa 940 °C) Austenit + Zementit, der sich an den Korngrenzen des Austenits ausscheidet
  (**Korngrenzenzementit**) → (723 °C) Korngrenzenzementit + Perlit. Schliff: helles Netz an den Korngrenzen um Perlitkörner;
  Abkühlkurve mit sieben Gefügekreisen; die Linie ES heißt im Bild Löslichkeitsgrenze. Folie 13 Standbild der Animation.
- **Schema der Stahlgefüge** (Folie 14 mit Fragezeichen, Folie 17 gelöst): Schmelze → Austenit. Unter 0,8 % C scheidet sich
  **Ferrit** aus, der Austenit **reichert sich mit C an**; über 0,8 % scheidet sich **Korngrenzenzementit** aus, der Austenit
  **verarmt an C**; bei 0,8 % und 723 °C wandelt der Austenit in **Perlit** um. Ergebnis: untereutektoid Ferrit + Perlit,
  eutektoid Perlit, übereutektoid Perlit + Korngrenzenzementit; je Stufe ein Gefügekreis.
- **Peritektikum** (Folien 15, 16): allgemeines Bild zweier Stoffe A und B (Felder S, α + S, β + S, α, β, α + β, Punkt P) neben
  dem ganzen Fe-C-Diagramm mit rot umrahmtem δ-Gebiet; Folie 16 vergrößert den Rahmen. Dreiphasenreaktion: Schmelze und ein
  schon vorhandener Mischkristall bilden beim Abkühlen gemeinsam einen **anderen** Mischkristall; im Stahl Schmelze → Schmelze + δ → bei
  **1493 °C** → Austenit, also **S + δ → γ**. Punkte im Bild: A 1536 °C, B 1493 °C, N 1392 °C, H 0,09 %, J 0,17 %, B 0,53 %;
  Felder δ-Ferrit (einphasig zwischen A, H und N), S + δ-Ferrit und γ + δ-Ferrit (siehe Unklar zur Beschriftung).
  **Peritektische Stähle** neigen zu Rissen und Oberflächenfehlern und lassen sich
  schwer gießen (Grund nicht genannt; Ergänzung: δ → γ verkleinert das Volumen noch während der Erstarrung, die Schale im
  Strangguss wird ungleichmäßig, Kapitel 7).
- **Ganzes Diagramm** (nur als Bild: Titelfolie, Folie 5 und Blatt mit Gefügenamen, Folie 15 mit Punkten): Punkte und Werte in
  der Tabelle unten; Linien A1 = PSK (723 °C), A2 = MO (769 °C, magnetische Umwandlung, Ferrit links ferromagnetisch, darüber
  paramagnetisch), A3 = GOS; ES ohne Kürzel (Ergänzung: Acm). Felder über 723 °C: Austenit; Austenit + Ferrit;
  Austenit + Fe₃C sekundär (= Korngrenzenzementit); Austenit + Ledeburit I + Fe₃C sekundär; Ledeburit I + Fe₃C
  primär; Schmelze + Austenit; Schmelze + Fe₃C primär. Unter 723 °C: α-Ferrit; α + Fe₃C tertiär; Ferrit + Perlit (+ Fe₃C
  tertiär); Perlit + Fe₃C sekundär; Perlit + Ledeburit II + Fe₃C sekundär; Ledeburit II + Fe₃C primär. **Keine Felder,
  sondern Senkrechte** sind Perlit (0,8 %), Ledeburit I bzw. II (4,3 %) und Zementit (6,67 %); dazu Senkrechte bei 0,02 und
  2,06 % C; unten Stahl bis 2,06 %, Gusseisen darüber. Das
  **Eutektikum** (Punkt C, 4,3 % C, 1147 °C, Gefüge Ledeburit) steht nur im Bild; Kapitel 7 nannte 1147 °C schon als
  Ergänzung. Eine gestrichelte Waagrechte bei etwa 200 °C bleibt unerklärt.
- Ledeburit sowie Primär-, Sekundär- und Tertiärzementit erklärt der Text nicht. Ergänzung für die App (erst mit Kapitel 12
  vertiefen): primär aus der Schmelze (Linie CD), sekundär aus dem Austenit (Linie ES, an den Korngrenzen), tertiär aus dem
  Ferrit (Linie PQ, sehr wenig); Ledeburit I = Austenit + Zementit aus dem Eutektikum, Ledeburit II = dasselbe unter 723 °C,
  wenn der Austenit darin zu Perlit geworden ist.
- Martensit kommt in Kapitel 8 nicht vor (Kapitel 6 hatte ihn für Kapitel 8 und 9 angekündigt) → Kapitel 9.

**Punkte des Diagramms** (Gew.-% C; „Folie“ = Werte der Vorlesung; „klassisch“ = Tabelle der deutschen Wikipedia, abgerufen
29.11.2026, meist gleich den Folien, Abweichungen bei H und J; „international“ = Ergänzung, vor Verwendung prüfen)

| Punkt | Bedeutung | Folie | klassisch | international |
| --- | --- | --- | --- | --- |
| A | Schmelzpunkt Fe | 1536 °C (4, 15, 16) | 1536 °C | 1538 °C (Tabelle der App) |
| B | Schmelze auf der peritektischen Waagrechten | 1493 °C, 0,53 % (15, 16) | 1493 °C, 0,53 % (ältere deutsche Bücher 0,51 %) | 1495 °C, 0,53 % |
| H | δ mit größter C-Löslichkeit | 0,09 % (15, 16), 0,1 % (4) | 0,10 % | 0,09 % |
| J | peritektischer Punkt (entsteht γ) | 0,17 % (15, 16) | 0,16 % | 0,17 % |
| N | δ ↔ γ im reinen Eisen | 1392 °C | 1392 °C | 1394 °C |
| G | γ ↔ α im reinen Eisen | 911 °C | 911 °C | 912 °C |
| M, O | magnetische Umwandlung (A2) | 769 °C; O bei 0,45 % (15) | 769 °C | 770 °C (auch 768) |
| C | eutektischer Punkt | 1147 °C, 4,3 % (15, nur Bild) | 1147 °C, 4,3 % | 1147 bis 1148 °C, 4,30 % |
| E | größte Löslichkeit im Austenit | 2,06 % (5, 15, 17; Folie 4: 2,96) | 2,06 % | 2,11 % (manche Bücher 2,14 %) |
| D | Liquidus trifft Fe₃C | 1320 °C (15) | 1320 °C | unsicher (Zementit zersetzt sich, Angaben weit gestreut) |
| F, K | Fe₃C bei 1147 bzw. 723 °C | 6,67 % (5, 15) | 6,67 % | 6,69 bis 6,70 % |
| S | eutektoider Punkt | 723 °C, 0,8 % (7 bis 14, 15) | 723 °C, 0,8 % | 727 °C, 0,76 bis 0,77 % |
| P | größte Löslichkeit im Ferrit | 0,02 % (4, 15) | 0,02 % (im Text auch 0,022 %) | 0,022 % |
| Q | Löslichkeit im Ferrit bei Raumtemperatur | nur Buchstabe (15) | etwa 0,002 % bei 20 °C | – |
| E′, C′ | stabiles Eutektikum | 1153 °C (6, 15) | 1153 °C; 2,03 % und 4,25 % | 1153 bis 1154 °C |
| S′ | stabiles Eutektoid | 738 °C (6, 15) | 738 °C; 0,69 % | 738 bis 740 °C; 0,68 bis 0,69 % |

**Formeln** (alles Ergänzung nach Kapitel 5; weder Folie noch Blatt rechnen):
- Hebelgesetz wie in Kapitel 5 (Arme $a$ links, $b$ rechts). Zeichen: Legierung $c_0$; Ferrit bei 723 °C $c_\alpha = 0{,}02\,\%$
  (Punkt P); eutektoider Punkt $c_\text{Perlit} = 0{,}8\,\%$ (Punkt S); Zementit $c_{\text{Fe}_3\text{C}} = 6{,}67\,\%$
  (Punkt K). **Nie $c_S$ für den Punkt S**, weil S nach den Regeln die Schmelze ist.
- Gefügeanteile **untereutektoid** knapp unter 723 °C:
  $w_\text{Perlit} = \frac{c_0 - c_\alpha}{c_\text{Perlit} - c_\alpha}$, $w_\text{Ferrit} = 1 - w_\text{Perlit}$; vereinfacht
  (Ferrit ohne C) $w_\text{Perlit} \approx \frac{c_0}{0{,}8\,\%}$. Beispiel 0,4 % C: 48,7 % Perlit (vereinfacht 50 %).
- Gefügeanteile **übereutektoid**:
  $w_\text{Perlit} = \frac{c_{\text{Fe}_3\text{C}} - c_0}{c_{\text{Fe}_3\text{C}} - c_\text{Perlit}}$,
  $w_{\text{Fe}_3\text{C,sek}} = \frac{c_0 - c_\text{Perlit}}{c_{\text{Fe}_3\text{C}} - c_\text{Perlit}}$. Beispiele (selbst
  gerechnet): 1,4 % C → 89,8 % Perlit, 10,2 % Korngrenzenzementit; 1,8 % C → 83,0 % und 17,0 %; höchstens 21,5 %
  Sekundärzementit bei 2,06 % C.
- **Phasenanteile** unter 723 °C: $w_{\text{Fe}_3\text{C}} = \frac{c_0 - c_\alpha}{c_{\text{Fe}_3\text{C}} - c_\alpha}$,
  $w_\alpha = 1 - w_{\text{Fe}_3\text{C}}$. Perlit selbst: 11,7 % Zementit, 88,3 % Ferrit (Wikipedia rundet auf 12 und 88 %).
  Bei Raumtemperatur vereinfacht $w_{\text{Fe}_3\text{C}} \approx c_0 / 6{,}67\,\%$.
- Ledeburit (Ergänzung, Kapitel 12): $w_\gamma = \frac{6{,}67 - 4{,}3}{6{,}67 - 2{,}06} = 51{,}4\,\%$, Zementit 48,6 %.
- **Rückwärts**: untereutektoid $c_0 = c_\alpha + w_\text{Perlit}\,(c_\text{Perlit} - c_\alpha)$; übereutektoid
  $c_0 = c_{\text{Fe}_3\text{C}} - w_\text{Perlit}\,(c_{\text{Fe}_3\text{C}} - c_\text{Perlit})$. Ohne Angabe der Seite gibt es
  zu einem Perlitanteil zwei Stähle (z. B. 90 % Perlit: etwa 0,72 % oder 1,39 % C).
- **C-Gehalt von Zementit** aus Molmassen: $w_\text{C} = \frac{M_\text{C}}{3\,M_\text{Fe} + M_\text{C}}$. Nachgerechnet: mit dem
  PSE der App (Fe 55,8; C 12,0) $\frac{12{,}0}{179{,}4} = 6{,}69\,\%$, mit IUPAC-Werten ebenfalls 6,69 %; mit gerundeten 56 und
  12 genau $\frac{12}{180} = 6{,}67\,\%$ (so entsteht der Folienwert). In Atomprozent 25 % (1 von 4 Atomen).
- Phasenregel (Kapitel 4 und 5) $F = K - P + 1$: auf jeder der drei Waagrechten drei Phasen → $F = 0$ → Haltepunkt; im
  Zweiphasenfeld $F = 1$ → Knick.

**Rechen- und Ableseschemata**
1. **Modifikation bei einer Temperatur** (reines Eisen): Bereich suchen, Name, Gitter, magnetisch? (Fallen: Gitterwechsel bei
   769 °C; γ als krz oder δ als kfz; 1147 statt 1392 °C; Reihenfolge beim Erwärmen umgedreht gelesen; β-Fe als eigenes Gitter.)
2. **Einordnen nach dem C-Gehalt**: Stahl oder Gusseisen (Grenze 2,06 %), unter-, eu- oder übereutektoid (0,8 %); Ergänzung:
   unter- oder übereutektisch beim Gusseisen (4,3 %). (Fallen: Grenze Stahl/Gusseisen bei 0,8 oder 4,3 %; eutektoid und
   eutektisch vertauscht; „untereutektoid“ als Temperatur gelesen; genau 2,06 % nie fragen.)
3. **Feld ablesen** in der Stahlecke oder im ganzen Diagramm, mit Phasen- oder Gefügenamen (Fallen: Gefügename gefragt,
   Phasenname gewählt oder umgekehrt; im Feld „Ferrit + Perlit“ drei Phasen gezählt; Zementit im Feld γ + Fe₃C vergessen;
   Punkt auf einer Waagrechten.)
4. **Erstarrungs- und Umwandlungsweg eines Stahls**: Senkrechte bei $c_0$, Schnittpunkte von oben: Liquidus (S → S + γ),
   Solidus (→ γ), dann GS (→ γ + Ferrit, Austenit reichert sich an) bzw. ES (→ γ + Korngrenzenzementit, Austenit verarmt),
   723 °C (Rest-Austenit mit 0,8 % C → Perlit); eutektoid ohne Ausscheidung vor 723 °C. Temperaturen nur abgelesen und mit
   „etwa“. (Fallen: Ferrit statt Zementit beim übereutektoiden Stahl; Perlit schon über 723 °C; Korngrenzenzementit aus der
   Schmelze; Rest-Austenit nicht 0,8 %; Ausscheidung beim eutektoiden Stahl; Stahl berührt 1147 °C.)
5. **Abkühlkurve eines Stahls**: Knick an Liquidus und Solidus, Knick an GS bzw. ES, **Haltepunkt bei 723 °C** (bei jedem Stahl
   über 0,02 % C); eutektoid: Knick, Knick, Haltepunkt; reines Eisen: Haltepunkte beim Erstarren (Zahl nicht abfragen, Regeln §4), bei 1392
   und 911 °C. Ein Stahl mit etwa 0,1 bis 0,5 % C hat beim Erstarren zusätzlich den Haltepunkt der peritektischen
   Waagrechten (1493 °C, drei Phasen); in der vereinfachten Stahlecke fehlt er. (Fallen:
   Haltepunkt beim Erstarren eines Stahls mit 0,8 % C oder mehr; Knick statt Haltepunkt bei 723 °C; Haltepunkt an GS oder ES; Gitterwechsel des
   reinen Eisens als Knick; bei 769 °C nichts fragen, siehe Unklar.)
6. **Gefügeanteile untereutektoid** (Hebel zwischen 0,02 und 0,8 % knapp unter 723 °C). (Fallen: Hebel bis 6,67 % = Phasen-
   statt Gefügeanteil; Arme vertauscht, also Ferrit- statt Perlitanteil; die Aufgabe sagt immer, ob mit 0,02 % oder
   vereinfacht gerechnet wird; beide Ergebnisse liegen je nach C-Gehalt nur wenige bis etwa 20 % auseinander und taugen
   nicht als falsche Antwort.)
7. **Gefügeanteile übereutektoid** (Hebel zwischen 0,8 und 6,67 %). (Fallen: Nenner 6,67 statt 6,67 − 0,8; Perlit und
   Sekundärzementit vertauscht; Hebel bis 2,06 statt 6,67 %.)
8. **Phasenanteile** Ferrit und Zementit (Hebel zwischen 0,02 und 6,67 %). (Hauptfalle wie Kapitel 5: Phase und Gefüge
   verwechselt, Perlit als Phase gezählt.)
9. **C-Gehalt rückwärts** aus dem Perlitanteil oder dem Schliffbild. (Fallen: falsche Seite von 0,8 %; mit 6,67 malgenommen;
   Ferrit- und Perlitanteil vertauscht.)
10. **C-Gehalt von Fe₃C** aus Molmassen. (Fallen: Faktor 3 vergessen, $\frac{12{,}0}{67{,}8} = 17{,}7\,\%$; Atom- statt
    Gewichtsprozent 25 %; Fe- statt C-Anteil 93,3 %.)
11. **Hebel über 723 °C** im Feld γ + α (Enden auf GS und GP) oder γ + Fe₃C (Enden auf ES und bei 6,67 %), Werte abgelesen
    wie Kapitel 5, Schema 4. (Falle: rechtes Ende bei γ + Fe₃C auf 2,06 statt 6,67 %.)
12. **Diagramm beschriften und Waagrechten erkennen**: Felder, Linien (Liquidus, Solidus, GS, ES, PSK, PQ), drei Waagrechten nach
    Art: peritektisch S + δ → γ (1493 °C, oben links, Liquidus läuft darüber hinweg), eutektisch S → γ + Fe₃C (1147 °C,
    V-förmige Liquidus darüber), eutektoid γ → α + Fe₃C (723 °C, V-förmige Linien im Festen darüber). (Fallen: eutektoid mit
    eutektisch vertauscht; PSK als Solidus; peritektisch und eutektisch vertauscht; Peritektikum bei 4,3 %.)
13. **Phasenregel** an den Waagrechten und in Feldern (Falle: Perlit als Phase mitgezählt, dann P = 4).
14. **Schliffbild deuten**: Ferrit helle Körner, Perlit lamellar dunkel, Korngrenzenzementit helles dünnes Netz; mehr Perlit →
    mehr C. (Fallen: helles Netz im übereutektoiden Stahl als Ferrit gelesen; helle Körner im untereutektoiden als Zementit;
    mehr helle Fläche = mehr C.)

**Aufgabenblatt** (8 Seiten, **unausgefüllt, keine Handschrift, keine Musterlösung**, keine Rechenaufgabe): S. 1 Titelfolie
(gleich der des Skripts). S. 2 und 3 (zweimal dieselbe Aufgabe, „1/2“ und „2/2“): in Worten beschreiben, wie ein Stahl mit
1,8 % C aus der Schmelze erstarrt und sich bis Raumtemperatur umwandelt, und dazu die Abkühlkurve grob skizzieren (S. 3 mit
leerem Achsenkreuz Temperatur über Zeit neben dem Diagramm). Eigene Lösung (Ergänzung, an eigenen Linien nachgerechnet): Liquidus etwa 1400 °C → S + γ → Solidus
etwa 1200 °C → Austenit → ES etwa 1050 °C → Austenit + Korngrenzenzementit → 723 °C Haltepunkt, Rest-Austenit wird Perlit →
Perlit + Korngrenzenzementit (etwa 83 % und 17 %); Kurve: Knick, Knick, schwacher Knick, Haltepunkt, weiter abkühlen. S. 4:
die Gefügeform des eutektoiden Stahls benennen und sagen, ob sie eine Phase ist (Perlit, nein), dann in ein vorgegebenes Kornbild
schematisch einzeichnen (Lamellen je Korn in wechselnder Richtung); der Auftrag bricht mitten im Satz ab. S. 5: Lückenschema
der Stahlgefüge mit sieben Nummern ergänzen (Lösung auf Folie 17: 1 Austenit, 2 Ferrit, 3 Korngrenzenzementit, 4 Perlit,
5 bis 7 unter-, eu-, übereutektoider Stahl). S. 6: im ganzen Diagramm das Peritektikum finden (oben links bei 1493 °C,
zwischen etwa 0,1 und 0,5 % C; das Gebiet ist im Bild winzig, das Blatt zeigt eine Lupe). S. 7: drei Kurzfragen (Allotropie;
Stahl gegen Gusseisen; metastabil gegen stabil). S. 8 Schlussfolie.

**Zusammenhänge für Verständnisfragen** (Kette; mögliche Frage mit Art; Denkfehler als falsche Antwort; Quelle)
1. **Gitter → Löslichkeit**: kfz-Austenit hat größere Lücken als krz-Ferrit → löst bis 2,06 % C statt 0,02 %. Frage „Warum
   löst Austenit viel mehr Kohlenstoff als Ferrit?“ (Auswahl, ab Vertiefung). Denkfehler: „weil kfz weniger dicht gepackt ist“
   (kfz ist dichter, 74 gegen 68 %, hat aber größere einzelne Lücken); „weil Kohlenstoff im Austenit Eisenatome ersetzt“.
   Quelle: Folie 4 (Abhängigkeit vom Gitter); Begründung Ergänzung mit Kapitel 3.
2. **Löslichkeit sinkt + Gitterwechsel → Zementit muss entstehen**: Beim Abkühlen unter 723 °C kann der krz-Ferrit fast keinen
   Kohlenstoff halten → der Kohlenstoff geht in Fe₃C → Perlit (und Tertiärzementit an der Linie PQ; der Sekundärzementit entsteht schon
   darüber aus dem Austenit). Frage „Was folgt daraus, dass
   Ferrit fast keinen Kohlenstoff löst?“ (Was folgt daraus?). Denkfehler: „der Kohlenstoff bleibt gelöst und macht den Ferrit
   hart“; „der Kohlenstoff entweicht als Gas“. Quelle: Folien 4, 7; Kapitel 5 (Solvus, Ausscheidung).
3. **Zerfall im Festen bei einer Temperatur → Lamellen**: Austenit mit 0,8 % zerfällt gleichzeitig in ein C-armes (Ferrit) und
   ein C-reiches Produkt (Zementit); der Kohlenstoff muss nur seitlich von Lamelle zu Lamelle wandern → kurze Wege → lamellar,
   wie das Eutektikum in Kapitel 5. Frage „Warum ist Perlit lamellar?“ (Auswahl, Vertiefung). Denkfehler: „weil Ferrit und
   Zementit sich lösen und mischen“; „weil der Kohlenstoff weit durch das ganze Korn wandern muss“. Quelle: Folie 7, Kapitel 5.
4. **Abkühlgeschwindigkeit → Lamellenabstand → Eigenschaften**: schnell → wenig Zeit für Diffusion → feine Lamellen → mehr
   Grenzen, die Versetzungen hindern → fester und härter; langsam → grob → weicher, zäher. Frage: Ordnen „grober Perlit,
   feiner Perlit“ nach Härte, oder „Was passiert, wenn derselbe Stahl schneller abkühlt?“. Denkfehler: „schnelle Abkühlung gibt
   groben Perlit“; „feiner Perlit ist weicher“. Quelle: Folie 7; Vergleich mit Hall-Petch (Kapitel 6) Ergänzung.
5. **Mehr C → mehr Perlit → mehr Zementit → härter, fester, weniger dehnbar**: bis 0,8 % wächst der Perlitanteil (Ferrit weich,
   Perlit fest). Frage: Ordnen C15, C45, C60, C80 nach Perlitanteil bzw. Härte; Schliffbild dem C-Gehalt zuordnen. Denkfehler:
   „mehr Kohlenstoff macht den Stahl zäher“; „mehr helle Fläche heißt mehr Kohlenstoff“. Quelle: Folien 7, 8 (C45 gegen C60);
   Eigenschaften im Einzelnen Ergänzung (Kapitel 10 und 11 abwarten).
6. **Übereutektoid → Zementitnetz an den Korngrenzen → spröde**: Das harte, spröde Netz umhüllt die Körner; Risse laufen
   entlang des Netzes → Zähigkeit sinkt stark, die Festigkeit steigt nicht weiter (Härte schon). Frage „Warum wird ein Stahl mit
   1,4 % C trotz größerer Härte spröder?“ (Auswahl, Klausurniveau, Ergänzung). Denkfehler: „Korngrenzenzementit verfeinert das
   Korn und macht zäher“; „Festigkeit steigt mit dem C-Gehalt immer weiter“. Quelle: Folie 12 (Netz); Wirkung Ergänzung, passt
   zu Kapitel 5 (intermetallische Phasen spröde).
7. **Über 2,06 % C → Eutektikum beim Erstarren → Ledeburit mit viel Zementit → spröde, nicht schmiedbar; aber niedrige
   Schmelztemperatur → gut gießbar**: Stahl lässt sich vollständig austenitisch machen (einphasig kfz, gut verformbar) und
   schmieden; Gusseisen nicht, wird gegossen. Frage „Warum lässt sich Stahl schmieden, Gusseisen nicht?“ (Auswahl) oder
   Zuordnen Stahl/Gusseisen ↔ Merkmal. Denkfehler: „Gusseisen hat den höheren Schmelzpunkt“; „Gusseisen enthält weniger
   Kohlenstoff“; „Gusseisen kann man schmieden, wenn man es heißer macht“. Quelle: Folie 5 (Grenze = Löslichkeit im
   Austenit), Kapitel 7 (Roheisen spröde, nicht schmiedbar); Schmieden im Austenitgebiet Ergänzung.
8. **Kohlung senkt die Schmelztemperatur bis zum Eutektikum**: Im Hochofen nimmt das Eisen C auf → Liquidus sinkt von 1536 bis
   1147 °C bei 4,3 % C → Roheisen schmilzt schon bei etwa 1150 °C. Frage „Warum schmilzt Roheisen viel tiefer als reines
   Eisen?“ (Was folgt daraus?, Brücke zu Kapitel 7). Denkfehler: „die Zuschläge senken den Schmelzpunkt des Eisens“ (schon
   Denkfehler in Kapitel 7); „Eisen schmilzt bei 1147 °C“. Quelle: Kapitel 7 Zonen, Kapitel 8 Diagramm.
9. **Metastabil statt stabil**: Graphit wäre stabiler, aber Zementit bildet sich leichter (der Kohlenstoff muss nicht zu
   reinen Graphitkeimen zusammenwandern) → bei üblicher Abkühlung und in Stahl Zementit → Technik rechnet mit dem
   metastabilen Diagramm; sehr langsame Abkühlung, viel C und Si → Graphit (Grauguss). Frage „Welches Diagramm beschreibt
   einen normal abgekühlten Stahl, und warum?“ (Auswahl). Denkfehler: „im metastabilen System liegt der Kohlenstoff als
   Graphit vor“; „im stabilen System liegt der Kohlenstoff als Zementit vor“; „Zementit ist stabiler als Graphit“. Quelle: Folie
   6; Begründung über die Bildung Ergänzung.
10. **Allotropie → Wärmebehandlung**: Nur weil das Eisen über 911 °C kfz wird, kann es dort viel Kohlenstoff lösen und beim
    Abkühlen wieder ausscheiden → Grundlage aller Glüh- und Härteverfahren (Kapitel 9). Ergänzung: beim Erwärmen über 911 °C
    zieht sich Eisen zusammen (kfz dichter). Frage „Was passiert mit dem Volumen von reinem Eisen bei 911 °C beim Erwärmen?“
    (Klausurniveau, Ergänzung). Denkfehler: „es dehnt sich sprunghaft aus“; „bei 911 °C wird Eisen unmagnetisch“. Quelle:
    Folie 4; Volumen Ergänzung mit Kapitel 3 (Packungsdichte).
11. **Curie-Temperatur ≠ Gitterwechsel**: Bei 769 °C verschwindet nur der Ferromagnetismus, das Gitter bleibt krz → β-Fe ist
    keine neue Kristallform. Frage „Was ändert sich bei 769 °C?“ (Auswahl, Grundlagen). Denkfehler: „das Gitter wird kfz“;
    „Eisen wird bei 769 °C zu Austenit“. Quelle: Folie 4. Ergänzung: Austenit ist unmagnetisch (Brücke zu austenitischen
    nichtrostenden Stählen, Kapitel 6 und 10).
12. **Peritektikum → Volumensprung beim Erstarren → Gießfehler**: δ (krz) wird während der Erstarrung zu γ (kfz, dichter) → die
    erstarrte Schale schrumpft ungleichmäßig → Risse, Oberflächenfehler, schwieriges Gießen. Frage „Warum sind peritektische Stähle
    schwer zu gießen?“ (Was folgt daraus?, Klausurniveau, Ergänzung; Folie 16 nennt keinen Bereich, nach der Fachliteratur
    vor allem um etwa 0,1 bis 0,2 % C, wo δ noch in der festen Schale umwandelt). Denkfehler: „weil sie besonders tief
    schmelzen“; „weil sich beim Peritektikum Graphit bildet“. Quelle: Folie 16 (Folge), Grund Ergänzung, Kapitel 7 (Strangguss).
13. **Ausscheidung verschiebt den Rest-Austenit nach 0,8 %**: Untereutektoid nimmt der Austenit beim Ausscheiden von Ferrit
    Kohlenstoff auf (entlang GS), übereutektoid gibt er ihn an den Zementit ab (entlang ES); beide enden bei 0,8 % und 723 °C →
    deshalb entsteht in jedem Stahl Perlit. Frage: Zuordnen „Ferrit scheidet sich aus → Austenit reichert sich an“ usw., oder
    Ordnen der Stufen. Denkfehler: „Austenit verarmt, wenn Ferrit ausgeschieden wird“; „im untereutektoiden Stahl entsteht kein
    Perlit“. Quelle: Folien 8, 12, 14, 17.
14. **Drei Phasen auf der Waagrechten → Haltepunkt im Festen**: Bei 723 °C liegen γ, α und Fe₃C nebeneinander, $F = 0$ → die
    Temperatur bleibt stehen, obwohl nichts schmilzt. Frage „Warum zeigt die Abkühlkurve eines festen Stahls bei 723 °C einen
    Haltepunkt?“ (Auswahl, Vertiefung). Denkfehler: „Haltepunkte gibt es nur beim Erstarren“; „bei 723 °C erstarrt der Rest der
    Schmelze“. Quelle: Folien 8, 10, 12 (Kurven); Phasenregel Kapitel 4 und 5.

**Denkfehler**: Perlit ist eine Phase; Perlit ist ein Mischkristall; Perlit besteht aus Austenit und Zementit oder aus Ferrit und
Graphit; Perlit entsteht aus der Schmelze; Perlit gleich Ledeburit; eutektoid und eutektisch vertauscht (eutektoid aus festem
Austenit, eutektisch aus der Schmelze); „untereutektoid“ heißt unter 723 °C; unter- und übereutektoid vertauscht; Austenit krz,
Ferrit oder δ-Fe kfz; bei 769 °C wechselt das Gitter; bei 911 °C ändert sich nur der Magnetismus; α-Fe löst mehr Kohlenstoff
als γ-Fe; kfz löst mehr, weil es lockerer gepackt ist; Grenze Stahl/Gusseisen bei 0,8 %, 4,3 % oder 6,67 %; Stahl ist
kohlenstofffreies Eisen; das Diagramm endet bei 6,67 %, weil dort reiner Kohlenstoff beginnt; Zementit ist reiner Kohlenstoff
oder Graphit; Zementit hat 25 Gew.-% C (25 % gilt in Atomprozent); im metastabilen System liegt der Kohlenstoff als Graphit vor;
im stabilen System liegt der Kohlenstoff als Zementit vor; die Technik nutzt für Stahl das stabile System; schnelle Abkühlung
gibt groben Perlit; feiner Perlit ist weicher; im untereutektoiden Stahl scheidet sich vor 723 °C Zementit aus; im
übereutektoiden Stahl scheidet sich vor 723 °C Ferrit aus; Austenit verarmt beim Ausscheiden von Ferrit bzw. reichert sich beim Ausscheiden
von Zementit an; Korngrenzenzementit entsteht aus der Schmelze oder liegt im Korninneren; der eutektoide Stahl hat Ferrit +
Perlit; im Feld „Ferrit + Perlit“ liegen drei Phasen vor; die Abkühlkurve eines Stahls mit 0,8 % C oder mehr hat beim Erstarren
einen Haltepunkt; bei 723 °C nur ein Knick; Peritektikum: aus der Schmelze entstehen zwei feste Phasen (das ist das Eutektikum); peritektische
Reaktion γ → δ + S beim Abkühlen; peritektische Temperatur 1147 oder 723 °C; Peritektikum bei 4,3 % C; reines Eisen schmilzt
bei 1147 °C; mehr Kohlenstoff macht den Stahl zäher; Gusseisen lässt sich schmieden. **Vorsicht bei falschen Optionen**: 1536
gegen 1538 °C, 1493 gegen 1495 °C, 1392 gegen 1394 °C, 1147 gegen 1148 °C, 911 gegen 912 °C, 769 gegen 770 °C, 723 gegen
727 °C, 0,02 gegen 0,022 %, 0,8 gegen 0,76 oder 0,77 %, 2,06 gegen 2,11 oder 2,14 %, 6,67 gegen 6,69 % und H/J/B mit
0,09/0,1, 0,16/0,17, 0,51/0,53 % nie gegeneinander als richtig und falsch stellen (beides steht in Quellen).

**Bilder** (alle aus Daten, eigene Linienform aus den Eckpunkten der Tabelle, nie Folienbilder nachzeichnen):
Fe-Fe₃C-Diagramm in drei Ausschnitten (Stahlecke 0 bis etwa 2,2 % und 500 bis 1600 °C ohne δ-Gebiet wie die Fallbeispiele;
ganzes Diagramm bis 6,67 %; Lupe auf das δ-Gebiet mit H, J, B, N), Felder umschaltbar zwischen Phasennamen und Gefügenamen;
Abkühlkurve des reinen Eisens mit Gitterwürfel je Bereich und Leiste der Modifikationen; Abkühlkurven von Stählen neben der
Stahlecke mit Gefügekreisen je Abschnitt (Ferrit hell, Perlit lamellar, Korngrenzenzementit als Netz); Perlit fein und grob mit
Schieberegler „Abkühlgeschwindigkeit“ (qualitativ, Pfeile für Festigkeit und Zähigkeit); Gefügeanteile über dem C-Gehalt
(Ferrit, Perlit, Sekundärzementit gestapelt, Spitze 100 % Perlit bei 0,8 %) und Phasenanteile darunter (Gerade); metastabil
und stabil übereinander (zweite Farbe gestrichelt); eigenes Flussbild der Stahlgefüge in anderer Anordnung als Folie 14
(z. B. drei Spalten über einer C-Achse) zum Beschriften; Hebel mit rechtem Ende 6,67 %; Gitter krz und kfz mit markierter
Lücke für das C-Atom (Ergänzung). Eigenschaften über dem C-Gehalt (Härte, $R_m$, Dehnung) nur qualitativ und erst, wenn
Kapitel 10 oder 11 sie bringt.

**Unklar**:
- **Tippfehler** Folie 4: Austenit löst höchstens „2,96 %“; Folien 5, 15, 17 und alle Diagramme sagen 2,06 %. App nimmt 2,06 %.
- **Peritektikum, Werte**: Folie 4 nennt für δ-Fe 0,1 %, das Bild auf Folien 15/16 H 0,09 %, J 0,17 %, B 0,53 % bei 1493 °C.
  Ältere deutsche Bücher 0,10/0,16/0,51 % bei 1493 °C, international 0,09/0,17/0,53 % bei 1495 °C; die deutsche Wikipedia mischt (Tabelle
  H 0,1, J 0,16, B 0,53; Text 0,09 und 0,17). Festlegung (29.11.2026): App nennt 1493 °C und „etwa 0,1 bis 0,5 % C“, fragt keine
  Nachkommastellen von H, J, B ab.
- **Peritektikum, Kern und Hülle** (offene Frage 6 aus Kapitel 5): Kapitel 8 sagt nicht ausdrücklich, was Kern und was Hülle
  ist, legt aber die **Richtung** fest: S + δ → γ (Folie 16), also ist Austenit die neue Phase. Nach der allgemeinen Regel von
  Kapitel 5 (Folie 25: alte Phase Kern, neue Hülle) und nach der Fachliteratur (Ergänzung: γ bildet sich an der Grenze δ/Schmelze
  und umwächst den δ-Kristall) ist δ-Ferrit der Kern und Austenit die Hülle. Kapitel 5, Folie 26 (Austenit Kern, Ferrit Hülle)
  ist damit sehr wahrscheinlich vertauscht. **Teilweise geklärt.** Festlegung bis zur Antwort (offene Frage 6): App fragt beim Stahl die Reaktion und die
  Temperatur ab; Kern und Hülle beim Stahl erst nach der Antwort des Nutzers (dann δ Kern, γ Hülle, ab Vertiefung, ref Ergänzung).
- **Kennwerte, zwei Konventionen**: Die Folien nutzen durchgehend die klassischen deutschen Werte (1536, 1493, 1392, 1147, 911,
  769, 723 °C; 0,02, 0,8, 2,06, 4,3, 6,67 %), die mit der deutschen Wikipedia übereinstimmen; international üblich sind 1538,
  1495, 1394, 1148, 912, 770, 727 °C und 0,022, 0,77 (0,76), 2,11 (2,14), 4,30, 6,69 %. Regeln §3 sagt „Folienwerte, die
  abweichen: es gilt die Tabelle“; hier sind die Folienwerte aber selbst Tabellenwerte (andere Quelle) und die Klausur erwartet
  sie. Festlegung (29.11.2026, Regeln §4): Fe-C-Diagramm mit den Werten der Vorlesung; eine Lernkarte nennt die
  internationalen Werte als „in anderen Büchern“; im freien Modus beide annehmen; nie gegeneinander als falsche Antwort.
  Schmelzpunkt von reinem Eisen bleibt in der Kennwerttabelle 1538 °C (wie Kapitel 5); im Diagramm heißt Punkt A „etwa
  1536 °C“ oder wird nicht abgefragt.
- **6,67 gegen 6,69 %**: Aus Molmassen ergibt sich 6,69 % (auch mit dem PSE der App); 6,67 % entsteht mit gerundeten 56 und
  12 g/mol. Diagrammende 6,67 % wie die Folie; die Rechenaufgabe liefert 6,69 %, die Karte erklärt den Unterschied.
- **Fallbeispiel 0,4 % C ohne δ-Gebiet**: Folien 8 und 9 zeigen eine vereinfachte Stahlecke ohne δ-Gebiet; tatsächlich trifft
  jeder Stahl zwischen etwa 0,1 und 0,5 % C (H bis B) die peritektische Waagrechte (zwischen J und B: Liquidus → S + δ →
  bei 1493 °C S + δ → γ → S + γ → γ; zwischen H und J endet der Weg über δ + γ). Die
  Fallbeispiele mit 0,8, 1,4 und 1,8 % C sind davon nicht betroffen. Festlegung: Erstarrungswege in der vereinfachten Stahlecke
  ausdrücklich als „vereinfacht ohne δ-Gebiet“ kennzeichnen; Wege durch das Peritektikum nur im Bild mit Lupe (Klausurniveau).
- **Beschriftung im δ-Gebiet** (Folien 15, 16): Das Etikett „S + δ-Ferrit“ zeigt mit seinem Pfeil in das einphasige
  δ-Feld zwischen A, H und N; ein eigenes Etikett für δ-Ferrit fehlt. Wohl ein Fehler im Bild. Die App beschriftet die
  Felder δ, S + δ und γ + δ nach dem Diagramm selbst.
- **Temperaturen der Fallbeispiele** stehen mit „etwa“; an einer linearen Verbindung der Eckpunkte nachgerechnet passen sie auf
  etwa 10 bis 15 °C (0,4 %: Liquidus ≈ 1500, Solidus ≈ 1449 °C; 0,8 %: Solidus ≈ 1376 °C; 1,4 %: Solidus ≈ 1267 °C, ES ≈ 925 °C,
  gekrümmt etwas höher). Nicht als feste Werte abfragen; die App liest an ihren eigenen Linien ab und nennt die Werte.
- **769 °C in der Abkühlkurve**: Folie 4 zeichnet dort eine Haltestufe wie bei einem Gitterwechsel. Ergänzung: Die magnetische
  Umwandlung ist kein Gitterwechsel und gibt kaum Wärme ab; ältere Bücher führen A2 trotzdem als Haltepunkt. Festlegung: nicht
  abfragen, ob bei 769 °C ein Haltepunkt liegt; nur „Magnetismus weg, Gitter bleibt krz“. Dieselbe Abkühlkurve trägt an der
  Achse auch 1147 °C, das für reines Eisen keine Bedeutung hat.
- **β-Fe**: Folie 4 führt es als Modifikation unter der Überschrift zum Gitterwechsel, obwohl sie selbst sagt, das Gitter
  bleibe krz; heute gilt β-Fe nicht als eigene Phase (Ergänzung). App: Gitterwechsel nur bei 911 und 1392 °C; keine Zählfrage
  „Wie viele Modifikationen hat Eisen?“.
- **Metastabil als Gleichgewicht**: Folie 6 nennt beide Systeme Gleichgewichtszustände, das metastabile ist streng genommen ein
  „scheinbares“ Gleichgewicht. Nicht fragen, ob das metastabile System ein Gleichgewicht ist; nur, wie der Kohlenstoff vorliegt.
- **Lamellenabstand** (Folie 7) hängt von der Abkühlgeschwindigkeit ab, also außerhalb des Gleichgewichts, für das das
  Diagramm gilt (Folie 6); kein Widerspruch, aber Brücke zu Kapitel 9 (bei noch schnellerer Abkühlung Bainit und Martensit,
  Ergänzung).
- **Buchstabe S doppelt**: Schmelze S und Punkt S (723 °C, 0,8 %). App schreibt die Zusammensetzungen wie unter „Formeln“ und
  nennt den Punkt nur als „Punkt S (eutektoider Punkt)“. Die Bilder der Fallbeispiele kürzen Schmelze mit Sm und Austenit mit
  Au ab; App nutzt S und γ.
- **Unerklärte Bildinhalte**: Ledeburit I/II, Primär-, Sekundär-, Tertiärzementit (nur Feldnamen), die Kürzel A1, A2, A3 und
  die Punkte D (1320 °C), O (0,45 %), Q (nur Buchstabe) auf Folie 15, eine gestrichelte Waagrechte bei etwa 200 °C (Ergänzung:
  wohl die Curie-Temperatur des Zementits, etwa 210 °C). Folie 15 sagt „Fe₃C sekundär“, wo die Fallbeispiele
  „Korngrenzenzementit“ sagen: App setzt beides gleich. D, O, Q und die 200-°C-Linie nicht abfragen; Ledeburit erst mit
  Kapitel 12.
- **Stahlnamen** C45, C60, C80, C140 stehen in Bildern ohne Erklärung (Bezeichnung erst Kapitel 10; Ergänzung: Zahl = C-Gehalt
  in Hundertstel Prozent). Bis Kapitel 10 nur zusammen mit dem C-Gehalt nennen.
- **Animationen**: Folien 9, 11 und 13 sind Standbilder einer Animation (vermutlich in der Vorlesung abgespielt), die PDF
  enthält keine Links und keine eingebetteten Videos.
- Bildquellen der Folien sind eine frei zugängliche Lernseite zum Fe-C-Diagramm und Wikipedia (als Gegenprobe nutzbar, Bilder
  nie übernehmen). Schlussfolie trägt das Datum 18.01.2026 statt 11/2026 (bedeutungslos). Kurzfrage 3 des Blatts hat einen
  Grammatikfehler.
- Kapitel 7 schrieb „unter 2 % C“ für Stahl; Kapitel 8 präzisiert 2,06 %. Kein Widerspruch.
- Zum Diagrammtyp-Erkennen aus Kapitel 5 (Schema 11): Im Fe-C-Diagramm gibt es drei Waagrechten in einem System, der rechte
  Rand ist eine Verbindung, und die peritektische Waagrechte liegt nicht „zwischen zwei Schmelzpunkten“ im einfachen Sinn
  (Kohlenstoff schmilzt nicht im Bild). Das Merkmal für die App: Die Liquidus läuft über die Waagrechte hinweg weiter nach
  unten, die Waagrechte endet links an einer festen Phase (δ) und rechts in der Schmelze.

## Kapitel 9: Stahlwerkstoffe – Wärmebehandlungsverfahren

Wissenskapitel mit vielen Diagrammen zum Ablesen, auf den Folien selbst wird nichts gerechnet. Es hat zwei klare
Teile (Gliederung Folie 3, Titelbilder Folien 4 und 21): Glühen im Gleichgewicht und Härten im Ungleichgewicht.
**Kernstoff** (erkennbar an Zusammenfassungen, leeren Zusammenfassungen zum Ausfüllen, Fragen auf Folien und dem
Blatt): (1) die **sechs Glühverfahren** mit Zweck und Lage im Fe-C-Diagramm (Zusammenfassung Folie 20, leere
Zusammenfassung Folie 44, Blatt S. 2 und S. 3); (2) **Martensitbildung als Umwandlungshärtung** (Folie 24, leere
Zusammenfassung Folie 45, Blatt S. 4); (3) **Härtbarkeit** mit Aufhärtung, Einhärtung und Stirnabschreckversuch
(Folien 26 und 27, Folie 45, Blatt S. 5); (4) **kontinuierliches ZTU-Schaubild lesen** (Folien 29 bis 32 mit zwei
Fragen, Zusammenfassung Folie 46, Blatt S. 6); (5) **Anlassen** (Härten oder Vergüten) und **Randschichthärten**
(Zusammenfassung Folie 46, Kurzfrage e). Weniger Gewicht: Grobkorn beim Schweißen (Folien 15 und 16), Abschreckmittel
(Folie 33), Anlassschaubild als Beispiel (Folie 36), Anlassfarben (Folie 37), Videos (Folien 13, 18, 25, 42, 43).

### Teil 1 (Folien 1 bis 20): Glühen im Gleichgewichtszustand

**Wiederholung aus Kapitel 6 und neu.** Die Folien kennzeichnen selbst als Wiederholung: Glühkurve mit Rand und Kern
(Folien 5 und 6), Spannungsarmglühen (Folie 7, fast gleich wie in Kapitel 6), Rekristallisationsglühen (Folie 8),
Diffusionsglühen mit den drei Namen und seinen Nachteilen (Folie 17); dazu die Umwandlungshärtung als
Verfestigungsmechanismus (Folie 23), Kalt- und Warmwalzen (nur als Bild auf Folie 8, Kurzfrage c) und die σ-ε-Kurven
gehärtet, vergütet, normalgeglüht (Folie 35). **Neu** sind die Einteilung Gleichgewicht/Ungleichgewicht, die Lage
**aller** Glühverfahren als Temperaturbänder im Fe-C-Diagramm, Weich- bzw. GKZ-Glühen, Normalglühen, Grobkornglühen
(auch ungewollt beim Schweißen), die Frage nach dem Zementit beim Rekristallisieren und der ganze Teil 2.

**Inhalte**
- Folien 1 bis 3: Titel, Gliederung der Reihe (15 Kapitel wie in Kapitel 1), Übersicht des Kapitels: Glühen mit sechs
  Verfahren, Härten.
- Folie 4 (Text gleich auf Folie 21): **Wärmebehandlung** = Erwärmen und Abkühlen, das Gefüge und Eigenschaften
  dauerhaft ändert. Ändern lassen sich Festigkeit, Härte, Zähigkeit, Verschleißfestigkeit, Zerspanbarkeit und
  Eigenspannungen, **nicht der E-Modul** (Ergänzung zur Begründung: Er hängt an den Bindungskräften zwischen den Atomen,
  nicht am Gefüge; passt zu Kapitel 6, gleiche Anfangsgerade). Wozu: weich bearbeiten (wenig Kraft, Energie und
  Kosten), danach im festen Zustand einsetzen. **Glühen = Wärmebehandlung im Gleichgewicht** (langsam, die Diffusion
  läuft zu Ende, es entsteht das Gefüge des Fe-C-Diagramms); **Härten = im Ungleichgewicht** (schnell, es entsteht
  ein Gefüge, das das Fe-C-Diagramm nicht zeigt).
- Folie 5: Glühkurve als Übung mit sieben leeren Kästchen; Lösung auf Folie 6 (wie Kapitel 6): Rand (1), Kern (2),
  Erwärmen (3) = Anwärmen (4, bis der Rand die Temperatur hat, $t_{an}$) + Durchwärmen (5, bis auch der Kern sie hat,
  $t_D$), Halten (6, $t_H$), Abkühlen (7, $t_{ab}$).
- Folie 6: **Ausschnitt des Fe-C-Diagramms** (0 bis 2 % C, etwa 450 bis 1147 °C, Punkte G 911 °C, P, S bei 0,8 % C
  und 723 °C, K, E) mit farbigen **Temperaturbändern der sechs Glühverfahren**. Dasselbe Bild steht auf den Folien 7
  bis 12, 14, 17, 20, 28 und auf dem Blatt S. 3 (dort Namen durch Buchstaben a bis f ersetzt). Abgelesen (gerundet):

| Verfahren | Zweck (Skript) | Temperatur: Text / Bild Folie 6 | Halten, Abkühlen | Gefüge danach | Eigenschaften | Beispiele (Skript) |
| --- | --- | --- | --- | --- | --- | --- |
| Spannungsarmglühen (= Erholungsglühen) | Eigenspannungen abbauen (sie stammen etwa aus Guss und dessen Abkühlung, aus dem Zerspanen oder aus Härten bzw. Vergüten) | unter der Rekristallisationstemperatur ($< 0{,}4\,T_S$) / etwa 550 bis 650 °C, für alle C-Gehalte | Halten: Ergänzung (Stunden, je nach Wanddicke); **langsam abkühlen** (sonst neue Spannungen) | sichtbar unverändert; Versetzungen ordnen sich energieärmer an | Festigkeit und Härte kaum geringer (Kapitel 6) | gehärtete, gegossene, zerspante Teile; Ergänzung: Schweißteile |
| Rekristallisationsglühen | Kaltverfestigung aufheben (Gitterfehler aus Kaltwalzen beseitigen) | etwa $0{,}4\,T_S$ / etwa 550 bis 700 °C (unter A1) | Ergänzung: etwa eine bis wenige Stunden, Abkühlen unkritisch | neue gleichachsige Körner (Keimbildung und Wachstum); je stärker kaltverformt, desto feiner | Festigkeit und Zähigkeit wie vor dem Verformen | kaltgewalztes Blech; Schliff eines ferritischen nichtrostenden Stahls (Folie 9) |
| Weichglühen = GKZ-Glühen (Glühen auf kugeligen Zementit) | Zementit von Lamellen zu Kugeln einformen; Umformen und Zerspanen erleichtern | keine Zahl / Band um A1: unter 0,8 % C knapp unter PSK (etwa 680 bis 720 °C), darüber um PSK herum (etwa 700 bis 745 °C, die Linie läuft mitten hindurch) | Ergänzung: lange halten (Stunden), auch Pendeln um A1; langsam abkühlen | Ferrit mit kugeligem Zementit | weich, gut umformbar und zerspanbar | Blech, das gebogen werden soll (Folie 10) |
| Normalglühen | ungleichmäßiges und grobes Gefüge (nach Walzen, Schmieden, Gießen) beseitigen | **kurz knapp über GSK** / Band dicht über GS (unter 0,8 % C) bzw. über SK (darüber) | Halten **kurz** (Skript); Ergänzung: an ruhender Luft abkühlen | gleichmäßiges, feines Ferrit-Perlit-Gefüge (Neubildung, Kornfeinung) | bessere mechanische Eigenschaften (Ergänzung: fester und zäher als grobes Gefüge) | gegossenes Pleuel (Folie 12); nach Diffusions- und Grobkornglühen |
| Grobkornglühen | Korn vergröbern → kurzbrechende Späne, besser zerspanbar | keine Zahl / etwa 950 bis 1100 °C am linken Rand, leicht fallend bis etwa 0,8 % C (dort gut 50 K tiefer) | Ergänzung: länger halten als beim Normalglühen, langsam abkühlen | grobes Korn | besser zerspanbar, Ergänzung: weniger zäh; **danach z. B. Normalglühen** | C-arme Stähle, Automatenstahl (Folie 14) |
| Diffusionsglühen (= Homogenisieren = Lösungsglühen) | Kristallseigerungen aus der Erstarrung ausgleichen | sehr hoch, nahe der Solidus / ab etwa 1050 °C bis zum Bildrand bei 1147 °C | Ergänzung: sehr lange (viele Stunden), langsam abkühlen | chemisch gleichmäßig, aber **grobes Korn** | Nachteile: viel Energie, grobes Korn (Folie 19: danach Normalglühen) | Baustahl mit Seigerungen (Folie 17), gewalzter Baustahl zeilig (Folie 19) |

- Folie 7, Spannungsarmglühen (Wiederholung): Eigenspannungen sinken, weil sich Versetzungen durch Wärme in eine
  energieärmere Anordnung umlagern; unter der Rekristallisationstemperatur, deshalb keine sichtbare Gefügeänderung;
  langsam abkühlen.
- Folie 8, Rekristallisationsglühen (Wiederholung): bei etwa $0{,}4\,T_S$ bilden sich neue Körner wie beim Erstarren
  (Keim, Wachstum); stark kaltverformt → viele Keime → feines Korn, schwach verformt → grobes Korn (Bild); danach
  Eigenschaften wie unverformt. Bild Warm- gegen Kaltwalzen (Körner im Walzspalt neu gebildet bzw. gestreckt).
- Folie 9: **Frage ohne Antwort**: Was geschieht beim Rekristallisieren von Stahl mit dem Zementit bzw. Perlit? Dazu:
  Zementit macht unlegierten Stahl hart; Schliffbild Perlit (Lamellen aus Ferrit und Zementit); Schliffe eines
  ferritischen nichtrostenden Stahls kaltgewalzt (gestreckt) und rekristallisiert (gleichachsig). Antwortvorschlag
  (Ergänzung, vor dem Einbau prüfen): Das Rekristallisationsglühen liegt unter A1, es gibt also keine Umwandlung; neu
  gebildet werden nur die Ferritkörner, der Zementit bleibt erhalten (bei langem Glühen beginnt er sich einzuformen).
- Folien 10 und 11, Weichglühen: Lamellen schnüren sich ein, zerfallen und ballen sich zu Kugeln (Einschnürung,
  Koagulation), angetrieben durch Kohlenstoffdiffusion und die Grenzflächenenergie (Kugel: kleinste Oberfläche je
  Volumen). Bilder: festes Lamellengefüge → verformbares Gefüge mit Zementitkugeln.
- Folie 12, Normalglühen: Bild ungleichmäßiges Gussgefüge → gleichmäßiges Gefüge. Ergänzung zum Grund: Beim Erwärmen
  über GSK wandelt das Gefüge in Austenit um, beim Abkühlen wieder zurück; zweimal neu gebildete Körner sind fein und
  gleichmäßig. Kurz halten, damit das Austenitkorn nicht wächst.
- Folie 13: Video (Weich- und Normalglühen).
- Folien 14 bis 16, Grobkornglühen: für C-arme Stähle (Automatenstahl), feines → grobes Korn; das Grobkorn muss danach
  wieder weg (z. B. Normalglühen). **Ungewollt beim Schweißen** (Folie 15): Temperaturverlauf quer zur Naht neben dem
  Stahl-Eck des Fe-C-Diagramms; Zonen von der Naht nach außen: unvollständig geschmolzen (um 1500 °C), Überhitzung und
  Grobkorn (sehr heiß), Normalisieren mit Feinkorn (über Ac3 bis etwa 1100 °C, Zahl nicht beschriftet), teilweise
  Umkristallisation (zwischen Ac1 = 723 °C und Ac3 des gezeigten C-armen Stahls, knapp unter 900 °C), Rekristallisation
  und Erholung (etwa 500 bis 723 °C), Alterung (etwa 200 bis 500 °C); darunter Übergangs-, Rekristallisations- und Reckalterungszone. Folie 16: Schliff
  einer Naht mit feinkörniger und grobkörniger Wärmeeinflusszone (englische Beschriftung).
- Folien 17 bis 19, Diffusionsglühen (Wiederholung): Seigerungen aus der Primärkristallisation, durch Diffusion
  ausgeglichen; drei Namen meinen Vorgang, Zustand, Ergebnis (Kapitel 6); Nachteile hohe Temperatur nahe Solidus
  (viel Energie) und grobes Korn. Schliffe eines Baustahls mit Seigerungen (Folie 17); Folie 18 Video; Folie 19:
  ferritisch-perlitischer Baustahl im Walzzustand zeilig, nach Diffusions- **und** Normalglühen gleichmäßig.
- Folie 20: Zusammenfassung (je Verfahren ein Satz zum Zweck, wie die Tabelle oben).

### Teil 2 (Folien 21 bis 47): Härten im Ungleichgewichtszustand

**Inhalte**
- Folie 21: wie Folie 4, jetzt mit Blick auf Härten.
- Folie 22: Das Fe-C-Diagramm gilt nur bei unendlich langsamer Abkühlung (Diffusion vollständig); in der Praxis kühlt
  man schneller. Bilder: metastabiles und stabiles System übereinander (Kapitel 8; 1147/723 °C gegen 1153/738 °C),
  Perlit-Schliff.
- Folie 23: **Abkühlgeschwindigkeit bestimmt das Gefüge** (Tabelle für einen nicht genannten Stahl, Geschwindigkeiten in
  K/s, Härte in HV): mit wachsender Abkühlgeschwindigkeit nacheinander Ferrit und Perlit (Gleichgewicht, am weichsten),
  Sorbit und Troostit (beide der Perlitbildung zugeordnet; Ergänzung: alte Namen für feinstreifigen und feinststreifigen
  Perlit), Bainit (Zwischenstufengefüge) und Martensit (ohne Diffusion umgewandelt, am härtesten, mehr als dreimal so hart
  wie Ferrit und Perlit). Die Zahlen der Tabelle gelten nur für diesen Stahl (siehe Unklar). Bezug zu Kapitel 6:
  Umwandlungshärtung ist bei Stahl gezielte Martensitbildung. Schliffe Perlit und Martensit (Nadeln).
- **Gefüge und wie sie entstehen** (Folien 23, 24, 29 bis 31; Ergänzungen gekennzeichnet): Ferrit + Perlit bei
  langsamer Abkühlung (C diffundiert, Zementit scheidet sich lamellar aus, Kapitel 8). Feiner Perlit bei schnellerer
  Abkühlung (Ergänzung: kürzere Diffusionswege, dünnere Lamellen, härter). Bainit (Zwischenstufe zwischen Perlit- und
  Martensitbereich; Ergänzung: Kohlenstoff diffundiert nur noch auf kurzen Wegen, nadeliger Ferrit mit feinen
  Karbiden). Martensit: Kühlt der Austenit so rasch ab, dass der Kohlenstoff sich nicht mehr ausscheiden kann
  (keine Diffusion); das Gitter klappt trotzdem in krz um, der zwangsgelöste Kohlenstoff verzerrt es **tetragonal**,
  die großen Gitterspannungen behindern Versetzungen → sehr hart und fest, aber spröde.
- Folie 24: **Martensitbildung** wie oben; Festigkeitsgewinn hängt am **Kohlenstoffanteil**, die Härtbarkeit an den
  **übrigen Legierungselementen** (Prüfung mit dem Jominy-Versuch). Gitterbilder: Ferrit krz, C-Löslichkeit unter
  0,02 Gew.-%; Austenit kfz, C-Löslichkeit bis 2,06 Gew.-%; langsame Abkühlung → Ferrit + Zementit (Kohlenstoff
  ausgeschieden); schnelle Abkühlung → Martensit (krz tetragonal verzerrt, C zwangsgelöst).
- Folien 25 bis 27, **Stirnabschreckversuch (Jominy-Versuch)**: Folie 25 Video (Versuch mit Vickers-Messung). Folie 26:
  **Härtbarkeit** = Fähigkeit eines Stahls, durch Umwandlung zu Martensit in einem bestimmten Querschnitt eine höhere
  Härte anzunehmen; sie umfasst die **Aufhärtung** (höchste erreichbare Härte) und die **Einhärtung** (wie die Härte
  von der Oberfläche nach innen verteilt ist). Probe Ø 25 mm, 100 mm lang, austenitisiert, Wasserstrahl nur von unten
  gegen die Stirnfläche; danach an einer angeschliffenen Längsfläche Härteeindrücke in wachsendem Abstand (Bild).
  Ergänzung zum Ablauf: Je weiter von der Stirnfläche, desto langsamer kühlte die Stelle ab; Härte über dem Abstand
  = Stirnabschreckkurve. Folie 27: Aufhärtung vor allem vom C-Gehalt (genug ab etwa 0,3 % C); Einhärtung aus Art und
  Menge der Legierungselemente, die die Umwandlung verzögern, vor allem Mo, Cr und Mn. Bild: Stirnabschreckkurven von vier
  Vergütungsstählen mit etwa gleichem C-Gehalt, vom unlegierten bis zum mehrfach legierten (Cr, Mo, Ni): alle starten
  etwa gleich hoch (gleiche Aufhärtung), der unlegierte fällt nach wenigen Millimetern steil ab, je mehr
  Legierungselemente, desto flacher fällt die Kurve (größere Einhärtung).
- Folie 28, **Ablauf des Härtens**: 1. Austenitisieren (über GSK erwärmen; der Zementit im Perlit geht in Lösung, sein
  Kohlenstoff verteilt sich im Austenit); 2. Abschrecken (schnell, und zwar **im ganzen Bauteil**) → Martensit; 3. weitere Behandlung:
  Anlassen (Härten oder Vergüten). T-t-Bild: Austenitisieren über der GSK-Linie, senkrechtes Abschrecken, dann ein
  niedriger (Härten) oder höherer (Vergüten) Anlassbuckel unter GSK.
- Folien 29 bis 32, **kontinuierliches ZTU-Schaubild** (Zeit-Temperatur-Umwandlung bei stetiger Abkühlung): Temperatur
  über der Zeit seit Beginn der Abkühlung, je Kurve eine Abkühlung. Folie 29 mit linearer Zeitachse (samt Erwärmen und
  Halten ab −1500 s; Marken für Beginn der Ferrit-, Perlit-, Bainit- und Martensitbildung), Folie 30 mit
  **logarithmischer Zeitachse** und vielen Kurven: Felder A (unterkühlter Austenit), F, P, B, M; Linie $M_s$ (Beginn der
  Martensitbildung); gestrichelt A3 und A1. Folie 31, ein echter legierter Vergütungsstahl: Achse 0,1 bis $10^5$ s,
  gestrichelt Ac3, Ac1e, Ac1b (nicht erklärt); **Zahlen an den Kurven = Anteil in % des Gefüges**, das in dem Feld
  entsteht; was beim Unterschreiten von $M_s$ noch Austenit ist, wird Martensit (Rest); **Kreis am Kurvenende = Härte
  HV 10**. Die Folie erklärt an zwei Kurven: viel Martensit ergibt hohe Härte, eine langsamere Kurve mit viel Bainit,
  Ferrit und Perlit und kaum Martensit eine deutlich niedrigere. Folie 32: zwei Fragen (zu einer genannten Härte die
  Kurve und ihr Gefüge finden; Gefüge und Härte einer markierten Kurve). **Lesen**: entlang der Abkühlkurve von oben nach unten, an jedem Austritt aus
  einem Feld den Anteil notieren, Rest bis 100 % = Martensit, falls $M_s$ erreicht, Härte am Ende ablesen. Zusammenfassung
  (Folie 46): Das Schaubild zeigt, welches Gefüge sich bei welcher Abkühlung einstellt. **Isotherme ZTU-Schaubilder
  kommen nicht vor.**
- **Kritische Abkühlgeschwindigkeit** (Begriff nicht auf den Folien, Ergänzung): kleinste Abkühlgeschwindigkeit, bei der
  nur noch Martensit entsteht; im ZTU die Kurve, die gerade links an allen Feldern F, P und B vorbeiläuft.
  Legierungselemente schieben diese Felder nach rechts (Folie 27 sinngemäß: Umwandlung verzögert) → kleinere kritische
  Abkühlgeschwindigkeit → milderes Abschreckmittel reicht, größere Einhärtung.
- Folie 33, **Abschreckmittel**: schnell genug abschrecken heißt passendes Mittel wählen; von langsam nach schnell:
  ruhende Luft, bewegte Luft, Öl, Polymerlösungen, Wasser, Salzlösung. Bild: Abkühldauer von 800 auf 500 °C
  ($t_{8/5}$, logarithmisch, 1 bis $10^4$ s) über dem Durchmesser (10 bis 1000 mm) für Wasser, Öl und Luft, je am Rand
  (1 % des Durchmessers unter der Oberfläche) und im Kern: je dicker, desto langsamer; der Kern langsamer als der Rand;
  Wasser am schnellsten, Luft am langsamsten.
- Folien 34 bis 36, **Anlassen**: Martensit nach dem Abschrecken sehr fest und hart, aber sehr spröde → anlassen. Beim
  Anlassen kann ein Teil des zwangsgelösten Kohlenstoffs herausdiffundieren, die Verzerrung geht zurück; Festigkeit und
  Härte sinken (bleiben aber über dem Ausgangszustand), die Duktilität steigt stark. Je nach Temperatur heißt die Folge
  **Härten** (niedrig angelassen) oder **Vergüten** (höher angelassen). Bilder: T-t-Verlauf wie Folie 28;
  **Anlassschaubild** (Folie 34: Zugfestigkeit, Streckgrenze und Bruchdehnung über der Anlasstemperatur 0 bis etwa 900 °C;
  Festigkeiten fallen, Dehnung steigt); σ-ε-Kurven von C45 gehärtet (sehr fest, kaum Dehnung), vergütet, normalgeglüht
  (Folie 35); Beispiel ohne Stahlnamen (Folie 36: $R_m$, $R_{p0,2}$, $A_5$, $Z$ über 300 bis etwa 680 °C).
- Folie 37, **Anlassfarben**: Auf blanken Flächen bildet sich beim Anlassen eine nanometerdünne Oxidschicht; je nach
  Dicke entsteht durch Interferenz eine andere Farbe (wie ein Ölfilm); die Farbe zeigt grob die Anlasstemperatur.
  Tafel mit Glühfarben (glühender Stahl, etwa 550 bis über 1300 °C) und Anlassfarben (etwa 200 bis 360 °C, von
  weißgelb über strohgelb, braun, purpur, violett, blau bis grau).
- Folien 38 bis 43, **Randschichthärten**: Manche, vor allem dynamisch belastete Teile brauchen eine harte,
  verschleißfeste Oberfläche und einen zähen, duktilen Kern (Zahnräder, Bolzen, Wellen).
  - **Einsatzhärten** (Folien 38, 39): Grundwerkstoff mit etwa 0,2 % C; Randschicht in kohlenstoffhaltigem Gas aufkohlen
    auf über 0,3 %, oft etwa 0,8 % C (damit sie härtbar wird), dann erwärmen und abschrecken (Bild: Ofen mit Gas, dann
    Wasserbad). Schliffe eines einsatzgehärteten Automatenstahl-Zahnrads (11SMnPb30). Ergänzung: danach niedrig
    anlassen; Aufkohlen ist Diffusion (Kapitel 3, $x \approx 2\sqrt{D\,t}$).
  - **Induktionshärten** (Folie 40): Induktor erzeugt Wirbelströme, die nur die Randschicht erwärmen (austenitisieren);
    die Frequenz bestimmt die Einhärtetiefe (Richtung nicht genannt; Ergänzung: höhere Frequenz → dünnere Schicht);
    abschrecken oft mit einer mitfahrenden Wasserbrause; Werkstück wird durchgeschoben (Vorschub).
  - **Laserrandschichthärten** (Folien 41, 42): Laserstrahl unter Schutzgas fährt über das Bauteil und erhitzt eine eng
    begrenzte Zone sehr stark; das kalte Grundmaterial zieht die Wärme so schnell ab, dass es ohne Abschreckmittel
    härtet (**Selbstabschreckung**). Video eines Herstellers mit Temperaturregelung (gleiche Härte auch an Kanten).
  - Folie 43: Video als Übersicht (im Titel auch Flammhärten, sonst nirgends).
  - Ergänzung: Induktions- und Laserhärten bringen keinen Kohlenstoff ein; der Stahl braucht selbst genug C (etwa ab
    0,3 %, Folie 27), z. B. ein Vergütungsstahl.
- Folien 44 bis 46: Zusammenfassungen. Folie 44 (Glühen) und Folie 45 (Härten 1/2) sind **leere Gerüste zum Ausfüllen**
  (Gleichgewicht, Ziel, die sechs Verfahren; Ungleichgewicht, Ziel, Umwandlungshärtung, Test der Härtbarkeit). Folie 46
  ausgefüllt: Martensit sehr spröde → anlassen; Anlassen je nach Temperatur Härten oder Vergüten; ZTU zeigt das Gefüge
  je Abkühlung; Randschichthärten (verschleißfeste Oberfläche, zäher Kern; Einsatz-, Induktions-, Laserhärten).
  Folie 47 Schluss.
- **Nicht im Skript** (nicht abfragen, höchstens später als Ergänzung): isothermes ZTU, Nitrieren, Flammhärten (nur
  Videotitel), Restaustenit, $M_f$, Anlassversprödung, Begriffe Ac/Ar (nur als Beschriftung).

### Ganzes Kapitel: Formeln, Schemata, Aufgaben, Zusammenhänge, Denkfehler, Bilder, Unklar

**Formeln** (das Skript rechnet nicht; nur, was es nahelegt)
- Temperatur in Kelvin $T = \vartheta + 273{,}15$; **Temperaturunterschiede** sind in K und °C gleich groß (30 K über
  Ac3 = 30 °C darüber).
- Rekristallisationstemperatur $T_R \approx 0{,}4\,T_S$ in Kelvin (Folien 7 und 8 wie Kapitel 6; nur grober Richtwert,
  siehe Unklar).
- Mittlere Abkühlgeschwindigkeit $\bar v = \frac{\vartheta_1 - \vartheta_2}{\Delta t}$ in K/s (Folie 23 gibt
  Geschwindigkeiten in K/s); mit der Abkühldauer von Folie 33: $\bar v_{8/5} = \frac{300\ \text{K}}{t_{8/5}}$
  (Ergänzung).
- Normalglüh- bzw. Austenitisiertemperatur (Ergänzung; das Skript sagt nur „knapp über GSK“): untereutektoid
  $\vartheta \approx \vartheta_{Ac3} + (30 \dots 50)\ \text{K}$ (Ac3 auf der Linie GS), übereutektoid
  $\vartheta \approx \vartheta_{Ac1} + (30 \dots 50)\ \text{K}$ (Ac1 auf SK, 723 °C). Beim Austenitisieren zum Härten
  nicht über SE; beim Normalglühen übereutektoider Stähle folgt die App dem Band der Vorlesung (über SK), ein Teil der
  Literatur nennt dort aber Acm (SE) + etwa 50 K.
- Gefügeanteile im ZTU: $x_M = 100\,\% - x_F - x_P - x_B$, wenn die Kurve $M_s$ unterschreitet (Folie 31: Rest wird
  Martensit); sonst ist die Summe aus F, P und B schon 100 %.
- Aus anderen Kapiteln, hier als Ergänzung nutzbar: Aufkohlungstiefe $x \approx 2\sqrt{D\,t}$ (Kapitel 3, Festlegung
  „Diffusionstiefe“); $R_m \approx (3{,}2 \dots 3{,}4) \cdot \text{HV}$ (Kapitel 2, nur un- und niedriglegiert; Festlegung
  in Regeln §4: hier nur bis etwa 400 HV, also für Ferrit-Perlit und vergütete Zustände).
- **Keine Formel** für Härte aus dem C-Gehalt (nur qualitativ: mehr C → höhere Aufhärtung; Ergänzung: ab etwa 0,6 bis
  0,8 % C steigt sie kaum noch).

**Rechen- und Ableseschemata** (je mit typischen Fallen als falsche Antworten)
1. **Glühkurve beschriften** (Folie 5, Wiederholung aus Kapitel 6). Fallen: Anwärmen und Durchwärmen vertauscht; Rand
   und Kern vertauscht (der Rand ist zuerst warm); Erwärmen nur als Anwärmen.
2. **Glühverfahren im Fe-C-Ausschnitt benennen** (Blatt S. 3; sechs Bänder) und Zweck zuordnen. Fallen: Spannungsarm-
   und Rekristallisationsglühen vertauscht (Bänder überlappen, Spannungsarm liegt tiefer); Weich- und Normalglühen
   (Weich um A1, Normal über GSK); Grobkorn- und Diffusionsglühen (Diffusion am höchsten). „Normalglühen über SE“ nur
   als falsche Antwort, wenn die Frage ausdrücklich nach dem Band der Vorlesung fragt (ein Teil der Literatur nennt SE).
3. **Austenitisier- bzw. Normalglühtemperatur aus dem C-Gehalt** (braucht das Fe-C-Diagramm aus Kapitel 8): $c_0$ auf
   der x-Achse, unter 0,8 % C senkrecht bis GS (Ac3), darüber bis SK (Ac1), dann 30 bis 50 K dazu. Fallen: beim
   Austenitisieren zum Härten übereutektoid über SE (Acm) statt SK (beim Normalglühen nicht als Falle, siehe oben); untereutektoid nur über SK (Ferrit bleibt, Ergänzung: weiche Stellen); 273 dazugezählt, weil „K“
   dasteht; Weichglühtemperatur (unter A1) statt Normalglühtemperatur; Ablesen an der falschen Linie.
4. **Verfahren aus einem Temperatur-Zeit-Verlauf erkennen**: Höhe der Haltetemperatur gegen A1/A3, Haltedauer,
   Abkühlart (langsam im Ofen, an Luft, abgeschreckt), zweiter Buckel (Anlassen) niedrig oder hoch. Fallen: Härten und
   Vergüten vertauscht (Höhe des Anlassbuckels); Normal- und Grobkornglühen (Höhe, Dauer); Weich- und
   Spannungsarmglühen (knapp an A1 gegen deutlich darunter); nur abgeschreckt ohne Anlassen für „fertig gehärtet und
   zäh“ gehalten.
5. **Gefüge aus der Abkühlgeschwindigkeit** (Reihe von Folie 23): langsam → Ferrit + Perlit → feinerer Perlit → Bainit
   → Martensit, Härte steigt. Mit Rechnung (Ergänzung): $\bar v$ aus zwei Temperaturen und der Zeit; einordnen nur, wenn die
   Aufgabe die Grenzen ihres erfundenen Stahls nennt (z. B. seine kritische Abkühlgeschwindigkeit aus dem ZTU-Schaubild),
   denn die Zahlen von Folie 23 gelten nur für einen Stahl.
   Fallen: Reihenfolge Bainit/Martensit vertauscht; Kehrwert (s/K); 273 an die Differenz gehängt; 800 K statt 300 K bei
   $t_{8/5}$; Minuten nicht in Sekunden.
6. **ZTU entlang einer Abkühlkurve lesen** (Folien 31 und 32, Blatt S. 6): Kurve von oben verfolgen, Felder in der
   Reihenfolge F, P, B, M; Anteile an den Austrittsstellen; Rest = Martensit, falls $M_s$ erreicht; Härte im Kreis am
   Ende. Fallen: Zahl an der Kurve als Temperatur, Zeit oder Härte gelesen; Rest vergessen (Summe unter 100 %); Martensit
   gezählt, obwohl die Kurve $M_s$ nicht erreicht; Nachbarkurve genommen (log-Achse, Kurven liegen eng); F und P
   vertauscht; Härte einer Nachbarkurve; Zeit linear abgelesen (ein Kästchen = gleich viele Sekunden).
7. **ZTU rückwärts**: Kurve zu einer gegebenen Härte oder zu einem Gefüge finden (Folie 32, erste Frage); schnellste
   Kurve ohne Martensit, langsamste Kurve mit nur Martensit (Ergänzung: kritische Abkühlgeschwindigkeit). Fallen:
   schnellste statt langsamste Kurve; eine Kurve, die die Bainitnase nur berührt, als „nur Martensit“.
8. **Härte begründen** (Blatt S. 6): niedrige Härte = kein oder wenig Martensit, weil langsam abgekühlt (Zeit für
   Diffusion → Ferrit und Perlit); hohe Härte = viel Martensit. Fallen: „viel Bainit = härter als Martensit“; Härte am
   Anfang der Kurve abgelesen; mit „zu wenig C“ begründet, obwohl derselbe Stahl.
9. **Stirnabschreckkurve ablesen**: Härte bei einem Abstand; Abstand, bei dem die Härte unter einen Grenzwert fällt;
   zwei Stähle vergleichen: Aufhärtung = Höhe bei 0 mm (C-Gehalt), Einhärtung = wie flach die Kurve abfällt
   (Legierungselemente). Fallen: Aufhärtung und Einhärtung vertauscht; die Kurve mit der höchsten Starthärte als die mit
   der besten Einhärtung; Härte steige mit dem Abstand; HRC unter 20 als Messwert (Regeln §5); Abstand von der falschen
   Seite gemessen.
10. **Anlassschaubild ablesen**: zu einer verlangten Festigkeit oder Bruchdehnung die Anlasstemperatur wählen (beide
    Bedingungen zugleich). Fallen: $R_m$ und $R_{p0,2}$ vertauscht; linke (N/mm²) und rechte Achse (%) vertauscht; Trend
    falsch herum („höher anlassen macht fester“); Temperatur über A1 gewählt.
11. **Querschnitt und Abschreckmittel** (Folie 33, qualitativ; auf Klausurniveau mit dem eigenen ZTU): dicker → längeres
    $t_{8/5}$ → Kern womöglich ohne Martensit; schärferes Mittel → kürzer. Fallen: Kern schneller als Rand; Öl schärfer
    als Wasser; Durchmesser ohne Einfluss.
12. **Randschichtverfahren wählen**: Wenig C im Stahl → erst aufkohlen (Einsatzhärten); genug C (etwa ab 0,3 %) →
    Induktions- oder Laserhärten; kleine, örtlich begrenzte Fläche, kein Abschreckmittel gewünscht → Laser. Fallen:
    Induktion bringe Kohlenstoff ein; Einsatzhärten für einen Stahl mit 0,45 % C „nötig“; Laserhärten mit Wasserbad.
13. **Fertigungsfolge ordnen**: Weichglühen → Zerspanen/Umformen → Austenitisieren → Abschrecken → Anlassen;
    Diffusionsglühen → Normalglühen; Grobkornglühen → Zerspanen → Normalglühen. Fallen: Anlassen vor dem Abschrecken;
    erst härten, dann weich bearbeiten; Normalglühen vor dem Diffusionsglühen.
14. **Aufkohlungsdauer** (Ergänzung mit Kapitel 3, Klausurniveau): $t = x^2/(4D)$ für eine verlangte Tiefe, $D$ gegeben.
    Fallen: Faktor 2 bzw. 4 vergessen; mm nicht in m; Wurzel statt Quadrat; Ergebnis in s nicht in h umgerechnet.

**Aufgabenblatt** (7 Seiten, **unausgefüllt**, keine Handschrift, keine Musterlösung): S. 1 Titel. S. 2 Kurzfragen:
(a) zuordnen, welche Behandlung im Gleichgewicht und welche im Ungleichgewicht abläuft; (b) was beim Spannungsarmglühen
mit den Versetzungen geschieht; (c) das andere Walzverfahren neben dem Warmwalzen nennen (Kaltwalzen, Kapitel 6 und
Bild Folie 8); (d) Glühverfahren aus einem Bild der Zementit-Einformung erkennen (Weich- bzw. GKZ-Glühen, Bild wie
Folie 11) und sein Ziel nennen; (e) Vorteile des Laserrandschichthärtens (aus den Folien: eng begrenzte Erwärmung,
Selbstabschreckung ohne Abschreckmittel; weitere Vorteile wie geringer Verzug sind Ergänzung). S. 3: dasselbe
Fe-C-Bild wie Folie 6 mit Buchstaben a bis f statt Namen, Glühverfahren benennen (a Diffusion, b Grobkorn, c Normal,
d Weich, e Rekristallisation, f Spannungsarm). S. 4: Umwandlungshärtung von Stahl in Stichpunkten erklären (Kette
Austenitisieren → Abschrecken → Martensit → Anlassen). S. 5: (a) Stirnabschreckversuch beschreiben; (b) Härtbarkeit,
Aufhärtung, Einhärtung erklären und wovon Auf- und Einhärtung abhängen. S. 6: das ZTU-Schaubild von Folie 31 mit
einer anderen markierten Kurve: begründen, warum diese Probe so weich ist, und ihr Gefüge nennen (Lösung durch Ablesen:
nur Ferrit und Perlit, kein Bainit und kein Martensit, weil langsam abgekühlt). S. 7 Schluss. Die Fragen von Folie 32
lassen sich genauso ablesen. Die App übt das nur an erfundenen Stählen; Werte aus Folie 31, Folie 32 und Blatt S. 6
übernimmt sie nicht.
Aufgabenarten für die App daraus: Zuordnen (Gleichgewicht/Ungleichgewicht, Verfahren ↔ Zweck), Beschriften im Bild
(Bänder, Glühkurve), Bild wählen (Gefüge vor/nach), Ordnen (Kette der Umwandlungshärtung, Jominy-Ablauf), Ableseaufgaben
im ZTU mit „Warum?“-Schritt, „Wähle alle richtigen“ (Vorteile des Laserhärtens).

**Zusammenhänge für Verständnisfragen** (Z1 bis Z22 in der Reihenfolge der Liste; je Kette, Frageart, Denkfehler als
falsche Antwort)
1. **Schnell abgeschreckt** → Kohlenstoff kann nicht mehr ausdiffundieren → bleibt im krz-Gitter zwangsgelöst → Gitter
   tetragonal verzerrt (Martensit) → Versetzungen stark behindert → sehr hart und fest, aber spröde → **anlassen**.
   Frage: Kette ordnen; „Was folgt daraus?“ an einem Glied. Denkfehler: Beim Abschrecken scheidet sich Zementit aus;
   Martensit entsteht durch Diffusion.
2. **Langsam abgekühlt** (Gleichgewicht) → genug Zeit für Diffusion → Zementit scheidet sich aus → Ferrit + Perlit →
   weich, gut bearbeitbar. Frage: „Welches Gefüge nach Ofenabkühlung?“ (Auswahl). Denkfehler: Langsames Abkühlen gibt
   die höchste Härte.
3. **Abkühlgeschwindigkeit steigt** → Diffusionswege werden kürzer → Ferrit + Perlit → feiner Perlit → Bainit →
   Martensit, Härte steigt. Frage: Ordnen nach Abkühlgeschwindigkeit oder nach Härte. Denkfehler: Bainit entsteht
   schneller als Martensit bzw. ist härter.
4. **Erst austenitisieren**: nur Austenit (kfz) löst viel Kohlenstoff (bis 2,06 %), Ferrit (krz) fast keinen (0,02 %) →
   ohne Austenitisieren gibt es keinen gelösten Kohlenstoff, der zwangsgelöst bleiben könnte → keine Härtung. Frage:
   „Warum über GSK erwärmen?“ (Auswahl mit Begründungen). Denkfehler: Ferrit löst mehr Kohlenstoff als Austenit; man
   könne aus dem Ferrit-Perlit-Zustand direkt härten.
5. **Höhere Anlasstemperatur** → mehr Kohlenstoff diffundiert aus dem Martensit → Verzerrung geht zurück → Festigkeit
   und Härte sinken, Bruchdehnung und Zähigkeit steigen (Anlassschaubild). Frage: „Was passiert, wenn man 100 K höher
   anlässt?“; Kurven im Anlassschaubild zuordnen. Denkfehler: Anlassen macht härter; höher anlassen macht fester.
6. **Anlassen hebt die Härtung nicht auf**: Festigkeit bleibt über dem Ausgangszustand (Folie 35), anders als
   Weichglühen. Frage: σ-ε-Kurven gehärtet/vergütet/normalgeglüht zuordnen. Denkfehler: Vergüteter Stahl ist weicher als
   normalgeglühter.
7. **Anforderung → Verfahren**: höchste Härte und Verschleißfestigkeit (Werkzeug, Ergänzung) → härten und niedrig
   anlassen; hohe Festigkeit **und** Zähigkeit bei Wechsel- und Stoßlast (Welle, Schraube, Ergänzung) → vergüten.
   Frage: „Welches Verfahren für diese Anforderung?“ Denkfehler: Vergüten gibt die höchste Härte; ungehärtet wäre ein
   Getriebeteil genauso gut.
8. **Mehr Kohlenstoff** (bis etwa 0,6 bis 0,8 %, Ergänzung) → mehr zwangsgelöster Kohlenstoff → stärkere Verzerrung →
   höhere **Aufhärtung**; zu wenig Kohlenstoff (unter etwa 0,3 %) → kaum Aufhärtung → Stahl gilt als nicht härtbar →
   Ausweg Einsatzhärten. Frage: „Warum lässt sich ein Stahl mit 0,1 % C kaum härten?“; Stähle nach Aufhärtung ordnen.
   Denkfehler: Jeder Stahl lässt sich gleich hoch härten; die Aufhärtung hängt vor allem an Cr und Mo.
9. **Legierungselemente (Cr, Mo, Mn)** → verzögern die Umwandlung in Ferrit, Perlit und Bainit (Felder im ZTU weiter
   rechts) → auch langsamer abgekühlte Stellen werden Martensit → größere **Einhärtung**, flachere Stirnabschreckkurve,
   Ergänzung: milderes Abschreckmittel (Öl) genügt. Frage: Stirnabschreckkurven den Stählen zuordnen; „Was folgt, wenn
   die Felder nach rechts rücken?“ Denkfehler: Legierungselemente erhöhen vor allem die Höchsthärte; legierte Stähle
   brauchen schärferes Abschrecken.
10. **Abstand von der Stirnfläche** wächst → Stelle kühlt langsamer ab → weniger Martensit → Härte fällt. Frage: Kurve
    deuten, „Warum fällt die Härte?“. Denkfehler: Die Probe wird ganz eingetaucht; die Härte steigt mit dem Abstand.
11. **Dicker Querschnitt** → Kern kühlt langsamer (längeres $t_{8/5}$) → bei unlegiertem Stahl im Kern kein Martensit →
    Härte fällt nach innen; Abhilfe: legierter Stahl oder schärferes Mittel. Frage: „Wo erreicht ein dicker Bolzen in Öl
    kein Martensit?“ (Antippen am Querschnitt oder Auswahl). Denkfehler: Kern kühlt so schnell wie der Rand;
    Bauteilgröße ohne Einfluss.
12. **Harte Randschicht + zäher Kern**: Verschleiß greift nur die Oberfläche an, Stöße und Biegung das ganze Teil → harte,
    verschleißfeste Schale über zähem Kern (Zahnrad, Welle, Bolzen). Frage: „Warum nicht durchhärten?“; Verfahren für
    Bauteil wählen. Denkfehler: Durchgehärtet ist für Zahnräder am besten; Randschicht zäh, Kern hart.
13. **Einsatzhärten**: Stahl mit wenig C (zäher Kern) → Rand aufkohlen (Diffusion) → nur der Rand hat genug C → beim
    Abschrecken wird nur der Rand Martensit. Frage: Schritte ordnen; „Warum bleibt der Kern zäh, obwohl er mit
    abgeschreckt wird?“ Denkfehler: Aufkohlen allein härtet (ohne Abschrecken); der Kern wird mit aufgekohlt.
14. **Laserhärten**: nur eine kleine Zone wird heiß, der Rest bleibt kalt → Wärme fließt schnell ins kalte Grundmaterial
    → Selbstabschreckung ohne Mittel. Frage: „Warum braucht der Laser kein Wasserbad?“ Denkfehler: Laserhärten braucht
    immer ein Abschreckbad; Laserhärten bringt Kohlenstoff ein.
15. **Weichglühen**: Lamellen haben viel Grenzfläche → Zementit formt sich durch Diffusion zu Kugeln (kleinste
    Oberfläche, weniger Energie) → zusammenhängender weicher Ferrit, Zementit stört weniger → besser umformbar und
    zerspanbar. Frage: Bild „vorher/nachher“ wählen; „Warum Kugeln?“ Denkfehler: Weichglühen macht die Körner feiner;
    der Zementit löst sich dabei ganz auf.
16. **Normalglühen**: knapp über GSK → Umwandlung in Austenit, beim Abkühlen zurück → zweimal neue Körner → feines,
    gleichmäßiges Gefüge; kurz halten, sonst wächst das Korn. Frage: „Warum nur knapp darüber und kurz?“ Denkfehler:
    Normalglühen unter A1; lange und sehr heiß normalglühen gibt feineres Korn.
17. **Grob ist nur ein Zwischenzustand**: Grobkorn- und Diffusionsglühen hinterlassen grobes Korn (schlecht für die
    Zähigkeit) → danach normalglühen. Frage: Fertigungsfolge ordnen. Denkfehler: Grobkorn verbessert die Zähigkeit;
    Diffusionsglühen macht feinkörnig.
18. **Spannungsarmglühen** unter $T_R$ → nur Erholung (Versetzungen ordnen sich um) → Spannungen sinken, Gefüge bleibt;
    schnell abkühlen → neue Spannungen. Frage: „Was passiert mit den Versetzungen?“ (Blatt S. 2b). Denkfehler: Es bilden
    sich neue Körner; danach abschrecken.
19. **Gleichgewicht gegen Ungleichgewicht**: Das Fe-C-Diagramm gilt nur bei langsamer Abkühlung → Martensit steht nicht
    darin → für schnelle Abkühlung braucht man das ZTU-Schaubild. Frage: Zuordnen (Glühen ↔ Gleichgewicht, Härten ↔
    Ungleichgewicht; Diagramm ↔ Frage). Denkfehler: Martensit ist ein Feld im Fe-C-Diagramm; Glühen läuft im
    Ungleichgewicht.
20. **Schweißnaht**: nahe der Naht sehr heiß → Grobkorn; etwas weiter über Ac3, aber nicht zu heiß → wie normalgeglüht,
    fein; zwischen Ac1 und Ac3 → teilweise umgewandelt; unter Ac1 → Rekristallisation, Erholung. Frage: Zonen ordnen
    oder antippen. Denkfehler: Die Wärmeeinflusszone ist überall feinkörnig.
21. **Härtebehandlung ändert nicht die Steifigkeit**: Gefüge ändert sich, Bindungskräfte nicht → E-Modul bleibt.
    Frage: „Was ändert sich nicht?“ (Wähle alle richtigen). Denkfehler: Gehärteter Stahl hat einen höheren E-Modul.
22. **Anlassfarben**: höhere Anlasstemperatur → dickere Oxidschicht → andere Interferenzfarbe → grobe Temperaturanzeige.
    Frage: Farben ordnen. Denkfehler: Anlassfarben sind die Glühfarben des heißen Stahls; die Farbe zeigt die Härte
    genau.

**Denkfehler**: Wärmebehandlung ändert den E-Modul; Glühen läuft im Ungleichgewicht, Härten im Gleichgewicht;
Martensit steht im Fe-C-Diagramm; Martensit entsteht durch Diffusion; Martensit ist kfz, Austenit krz; Ferrit löst mehr
Kohlenstoff als Austenit; beim Abschrecken scheidet sich Zementit aus; langsames Abkühlen gibt die höchste Härte;
Bainit entsteht schneller als Martensit oder ist härter; Härten ohne Austenitisieren (unter A1 erwärmt); bei
übereutektoidem Stahl über SE austenitisieren müssen (Ergänzung: über SK genügt, Restzementit bleibt erwünscht);
Anlassen macht härter; höher anlassen macht fester; Anlassen bringt den weichen Ausgangszustand zurück; Härten und
Vergüten vertauscht (Vergüten = niedrig angelassen); Aufhärtung hängt an den Legierungselementen, Einhärtung am
Kohlenstoff; jeder Stahl ist gleich gut härtbar; Legierungselemente verlangen schärferes Abschrecken; Stirnabschreck-
probe wird ganz eingetaucht; Härte steigt mit dem Abstand von der Stirnfläche; Kern kühlt schneller als der Rand; Öl
schreckt schärfer ab als Wasser; Weichglühen macht Zementit lamellar oder die Körner feiner; Normalglühen unter A1
oder lange bei sehr hoher Temperatur; Grobkornglühen verbessert die Zähigkeit; Grobkorn bleibt im fertigen Bauteil;
Rekristallisationsglühen über A1; Einsatzhärten kohlt den Kern auf; Aufkohlen allein härtet; Induktions- oder
Laserhärten bringt Kohlenstoff ein; Laserhärten braucht ein Abschreckbad; Randschicht zäh und Kern hart; ZTU-Zahlen
sind Temperaturen oder Zeiten; der Rest zu 100 % ist Ferrit; Härte am Anfang der Kurve ablesen; Anlassfarben =
Glühfarben. (Bereits in Kapitel 6 und wiederverwendbar: Spannungsarmglühen bildet neue Körner oder wird abgeschreckt;
Diffusionsglühen kühl und kornfeinend; langsam abkühlen gibt höchste Festigkeit (gleich „langsames Abkühlen gibt die
höchste Härte“ oben, nur einmal anlegen); Verfestigung erhöht den E-Modul; Aufkohlen härtet den Kern aus Kapitel 3.)

**Bilder** (alle aus Daten der Engine; Folienbilder, die Tafel der Anlassfarben und die ZTU- und Jominy-Kurven aus
Büchern nie nachzeichnen)
- **Fe-C-Ausschnitt mit Glühbändern** (Stahlecke 0 bis 2 % C, 450 bis 1150 °C, aus dem Fe-C-Bild von Kapitel 8): Bänder
  als eigene Flächen mit Grenzen aus den Linien (Normal = GS bzw. SK + 30 bis 50 K, Weich = um PSK, Spannungsarm,
  Rekristallisation, Grobkorn, Diffusion mit Standardbereichen); zum Antippen und Beschriften mit Nummern.
- **Temperatur-Zeit-Verläufe** aller Verfahren mit A1 und A3 gestrichelt: Erwärmen, Halten (Dauer), Abkühlen (Ofen,
  Luft, Abschrecken), Anlassbuckel niedrig oder hoch; Glühkurve mit Rand und Kern (wie Kapitel 6).
- **Kontinuierliches ZTU-Schaubild** eines erfundenen Stahls: log-Zeitachse (0,1 bis $10^5$ s), Felder F, P, B als
  Bänder mit Beginn- und Endlinie, $M_s$-Linie, A3/A1, Abkühlkurven mit fester Abkühlgeschwindigkeit (Gerade über der
  linearen Zeit, auf der log-Achse gebogen), Anteile an den Austrittsstellen und Härte im Kreis, alles aus einem
  Modell gerechnet (Anteile summieren sich zu 100 %, Härte als gewichtete Mischung je Gefüge). Kurven zum Antippen,
  Felder zum Beschriften. Variante „legiert“: Felder nach rechts verschoben; Variante „Rand und Kern“: zwei Kurven
  desselben Bauteils.
- **Abkühlgeschwindigkeit → Gefüge** als Leiste (langsam bis schnell) mit Gefügekreisen und Härtebalken.
- **Gitterbilder**: Ferrit krz, Austenit kfz mit C in der Oktaederlücke, Martensit krz tetragonal gestreckt mit C;
  Pfeile langsam/schnell.
- **Gefügekreise** (Voronoi wie in Kapitel 5 und 6): lamellarer gegen kugeligen Zementit; fein gegen grob; zeilig
  (Seigerungen) gegen gleichmäßig; Martensitnadeln; gestreckt gegen rekristallisiert.
- **Stirnabschreckprobe** als Skizze (Wasserstrahl, Messpunkte) und **Stirnabschreckkurven** erfundener Stähle (HRC
  über dem Abstand, nur 20 bis 70 HRC; gleicher C-Gehalt mit verschieden flachem Abfall, anderer C-Gehalt mit anderer
  Starthöhe).
- **Anlassschaubild** (Festigkeiten links in N/mm², Bruchdehnung rechts in %, über der Anlasstemperatur bis etwa
  650 °C, eigene glatte Kurven) und **σ-ε-Kurven** gehärtet, vergütet, normalgeglüht (wie in Kapitel 6).
- **Härteverlauf von Rand zu Kern**: einsatzgehärtet (S-förmig), induktionsgehärtet (Stufe), durchgehärtet legiert,
  unlegiert dick (fällt ab).
- **Abschreckmittel** als Leiste und $t_{8/5}$ über dem Durchmesser (eigenes einfaches Modell, nur qualitativ).
- **Randschichtverfahren** als Skizzen (Aufkohlen mit C-Profil, Induktor mit Brause und Vorschub, Laserspur).
- **Wärmeeinflusszone** einer Schweißnaht: Temperaturspitze über dem Abstand neben dem Stahl-Eck mit Zonen.
- **Anlassfarben** als Farbleiste nur in der richtigen Reihenfolge (Werte, falls überhaupt, aus einer frei
  zugänglichen Tabelle).

**Unklar**
- **Begriff Härten dreifach belegt**: ganze Wärmebehandlung im Ungleichgewicht (Folien 3, 21), Austenitisieren und
  Abschrecken (Folie 28, Vorgehen) und Anlassen bei niedriger Temperatur (Folien 28, 34, 35, 46: der niedrige
  Anlassbuckel trägt dort den Namen Härten, der hohe den Namen Vergüten).
  Üblich (Ergänzung, Norm): Härten = Austenitisieren + Abschrecken (+ niedrig Anlassen), Vergüten = Härten + Anlassen
  bei höherer Temperatur. Festlegung (29.11.2026, Regeln §4): App sagt „Härten (niedrig angelassen)“ und „Vergüten (hoch angelassen)“ für die
  ganze Folge und fragt nie so, dass eine der drei Bedeutungen als falsch gilt.
- **Martensit ohne Gleitebenen** (Aussage auf Folie 34) ist fachlich ungenau (das tetragonale Gitter hat Gleitebenen;
  spröde machen Verzerrung, gelöster Kohlenstoff und viele Versetzungen). App begründet wie Folie 24 (Spannungen
  behindern Versetzungen) und nutzt die Aussage weder als richtige noch als falsche Antwort.
- **$0{,}4\,T_S$ gegen die Bänder**: Für Eisen ergibt $0{,}4 \cdot 1811\ \text{K} \approx 724\ \text{K} \approx
  451\ \text{°C}$; das Spannungsarmglühen liegt im Bild aber bei etwa 550 bis 650 °C und überlappt das
  Rekristallisationsband (550 bis 700 °C), obwohl Folie 7 es unterhalb der Rekristallisationstemperatur einordnet.
  Ergänzung zur Auflösung: Ohne vorherige Kaltverformung rekristallisiert nichts; $0{,}4\,T_S$ ist nur grob (Kapitel 6,
  Folie 33 dort). App: für Stahl keine Rechnung mit $0{,}4\,T_S$ gegen die Bänder; Reihenfolgen nur nach der Mitte der
  Bänder.
- **Diffusionsglühen nahe der Solidus** (Folie 17) gegen das Band ab etwa 1050 °C, das am Bildrand 1147 °C endet:
  Für C-arme Stähle liegt die Solidus weit höher (um 1450 bis 1500 °C). Die obere Grenze fehlt im Bild.
- **Folie 29/30, Hinweis zur Abkühlung**: Der Satz meint wohl, die Kurven wirken auf der log-Achse gebogen, obwohl die
  Abkühlung stetig ist; im linearen Bild (Folie 29) ist aber nur die langsamste Kurve eine Gerade, die schnelleren sind
  gekrümmt. App spricht von stetiger (kontinuierlicher) Abkühlung; eigene Kurven mit fester Abkühlgeschwindigkeit.
- **Tabelle Folie 23**: Stahl nicht genannt; die Bereiche von Bainit und Martensit überlappen, für sehr schnelle
  Abkühlung fehlt eine Zeile, ein Härtewert ist auffällig genau; Sorbit und Troostit sind alte Namen (Ergänzung:
  feinstreifiger Perlit). App: nur die Reihenfolge, keine Folienzahlen; die kritische Abkühlgeschwindigkeit hängt stark
  vom Stahl ab.
- **Anlassschaubild Folie 34** reicht bis etwa 900 °C, also über A1 (723 °C); dort wäre es kein Anlassen mehr; der Anstieg der
  Zugfestigkeit um 100 °C ist nicht erklärt. Folie 36 nennt den Stahl nicht. Folie 35: Werte für C45 vergütet (etwa
  1100 N/mm²) liegen über den üblichen Normwerten (Ergänzung: etwa 700 bis 850 N/mm²); nur als Form nutzen.
- **Härtbarkeit**: Folie 24 ordnet die „Härtbarkeit“ den Legierungselementen zu, Folien 26 und 27 teilen sie in
  Aufhärtung (Kohlenstoff) und Einhärtung (Legierungselemente). App folgt Folien 26 und 27. Die Angabe zu 0,3 % C auf
  Folie 27 ist sehr knapp (gemeint wohl: genug Aufhärtung erst ab etwa 0,3 % C; Literatur nennt 0,2 bis 0,3 %).
- **Jominy-Bild Folie 27**: Die Kurve des unlegierten Stahls fällt deutlich unter 20 HRC; solche Werte sind keine gültigen
  Rockwell-Werte (Regeln §5). Sein Name ist eine alte Bezeichnung (heute mit E am Ende, Kapitel 10).
- **A1, A3, Ac1, Ac3, Ac1b, Ac1e** stehen auf den Folien 15, 29 bis 32 ohne Erklärung (Ergänzung: A1 = PSK, A3 = GS,
  c = beim Erwärmen, b/e = Beginn/Ende der Umwandlung; Ac liegt etwas über der Gleichgewichtslinie).
- **Eckwerte** wie Kapitel 8: 723 °C, 0,8 % C, 911 °C, 1147 °C, 2,06 % und 0,02 % C; frei zugängliche Tabellen nennen
  heute meist 727 °C, etwa 0,77 % C, 912 °C, 1148 °C, 2,11 % bzw. 2,06 %, 0,022 %. Festlegung gemeinsam mit Kapitel 8.
- **Frage auf Folie 9** (Zementit beim Rekristallisieren) ohne Antwort; Antwortvorschlag oben unter Teil 1 (Ergänzung).
  Festlegung bis zur Antwort auf offene Frage 9: nur ab Vertiefung, als Ergänzung gekennzeichnet und nach der
  inhaltlichen Prüfung des Schritts.
- **Vergleich der Temperaturen** (Bild Folie 6 abgelesen, Standardwerte als Ergänzung):

| Verfahren | Skript | Standardwert (Ergänzung) | Urteil |
| --- | --- | --- | --- |
| Spannungsarmglühen | Text: unter $T_R$; Bild etwa 550 bis 650 °C | etwa 550 bis 650 °C, langsam abkühlen | passt; Widerspruch nur zu $0{,}4\,T_S$ |
| Rekristallisationsglühen | Text: etwa $0{,}4\,T_S$; Bild etwa 550 bis 700 °C | etwa 550 bis 700 °C | passt |
| Weichglühen | keine Zahl; Bild knapp unter A1 (unter 0,8 % C), um A1 herum (darüber) | knapp unter Ac1, übereutektoid um Ac1 pendelnd | passt |
| Normalglühen | Text: kurz, knapp über GSK; Bild schmales Band über GS bzw. SK | 30 bis 50 K über Ac3 bzw. Ac1, Luft | passt; Zahl fehlt im Skript |
| Grobkornglühen | keine Zahl; Bild etwa 950 bis 1100 °C | etwa 950 bis 1100 °C | passt |
| Diffusionsglühen | Text: nahe Solidus; Bild ab etwa 1050 °C bis Bildrand 1147 °C | etwa 1050 bis 1300 °C, sehr lange | passt; obere Grenze fehlt, „nahe Solidus“ nur bei viel C |
| Härten (Austenitisieren) | Text: über GSK | 30 bis 50 K über Ac3 bzw. Ac1 | passt |
| Anlassen | keine Zahlen; Bilder 0 bis etwa 900 °C bzw. 300 bis 680 °C | niedrig etwa 150 bis 250 °C, Vergüten etwa 500 bis 700 °C | Begriffe abweichend; Bild über A1 |
| Einsatzhärten | Rand über 0,3 %, oft etwa 0,8 % C; Kern etwa 0,2 % C | Rand etwa 0,7 bis 0,9 %, Kern 0,1 bis 0,25 % | passt |
| Jominy-Probe | Ø 25 mm, 100 mm | Norm: Ø 25 mm, 100 mm | passt |
| Abschreckmittel | Luft < bewegte Luft < Öl < Polymer < Wasser < Salzlösung | gleiche Reihenfolge (Polymer je nach Konzentration) | passt |
| Anlassfarben | etwa 200 °C weißgelb bis 360 °C grau | übliche Tafeln ähnlich | passt; nur Reihenfolge abfragen |

- **Schreibweise**: Folien setzen das Kurzzeichen vor die Zahl (HV10 vor dem Wert); App nach Regeln §2: 300 HV 10.
- **Tippfehler und Kleinigkeiten**: Folie 8 „wir“ statt „wie“; Folie 34 „Fertigkeit“ statt „Festigkeit“; Folie 46
  „Randschichthären“; Folie 33 Satzbau der Aufzählungsüberschrift holprig; Folien 10 und 11 sächlich „kugeliges
  Zementit“ (der Zementit); Blatt S. 6 „Bennen“; Quellenangaben mit abgeschnittenem Verlagsnamen und Buchtitel.
- **Quellen**: Folie 8 hat als Quelle nur einen Platzhalter aus Buchstabensalat; Bilder auf den Folien 4, 21, 44 bis 46
  laut Angabe mit einem KI-Programm erzeugt; Herstellernamen auf Folie 1 (Ofen) und Folie 42 (Laser), Wasserzeichen von
  Firmen auf Folien 17, 19, 39 (nie in die App).
- **Videos**: Folien 13 (Weich- und Normalglühen), 18 (Diffusionsglühen, schwarzes Feld), 25 (Stirnabschreckversuch
  mit Vickers), 42 (Laserhärten, Hersteller), 43 (Randschichthärten, Übersicht); im PDF nur leeres Feld oder Standbild.

## Lehrbuch „Physik für Ingenieure“, Kapitel 9 Festkörperphysik (gesichtet am 13.11.2026, geprüft am 15.11.2026)

Der Nutzer hat Fotos der Seiten 735 bis 763 und 766 bis 795 hochgeladen, dazu Lösungen aus dem
Anhang (S. 914 bis 919 und einen gedrehten Ausschnitt aus den Lösungen zu Kapitel 8). Es fehlen
die Seiten 764 und 765 und **alles nach S. 795**: Die Lösungen zu Ü 9-16 bis 9-21 verweisen auf
Gleichungen und Bilder, die auf den Fotos nicht vorkommen, es folgt also mindestens ein weiterer
Abschnitt (wohl Optoelektronik: Laserdiode, Fotodiode, Solarzelle) samt den Aufgabentexten
Ü 9-11 bis 9-21. Die Aufgabentexte Ü 9-1 bis 9-10 sind da (Abschnitt 9.2.5). Regeln wie in
[CHEMIE.md](CHEMIE.md) §1: Das Buch ist Gegenprobe und Vorbild für selbst gestaltete Tafeln im
Nachschlagewerk; nichts daraus kommt ins Repo (Texte, Bilder, Tabellen, Zahlenbeispiele,
Übungen). Bei Widerspruch gilt die Vorlesung, bei Zahlenwerten ein frei zugängliches
Tabellenwerk. Für die Werkstoffkunde zählt vor allem Abschnitt 9.1 (S. 735 bis 757), aus 9.2
und 9.3 die Leitfähigkeit, Wiedemann-Franz und der Zusammenhang von E-Modul und
Schallgeschwindigkeit; der Rest gehört zu Physik (M10).

**Gegenprobe der Übersicht (Vorlesung) mit dem Buch**

| Punkt | Vorlesung | Buch | Urteil |
| --- | --- | --- | --- |
| Packungsdichte kfz, hdp, krz | 74 %, 74 %, 68 % | gleich | passt |
| Koordinationszahl | fehlt | kfz 12, hdp 12, krz 8 | Buch bestätigt die Ergänzung in Kapitel 3 |
| Atome je Zelle hdp | 6 (Sechseckprisma) | 2; das Bild zeigt dabei das ganze Sechseckprisma, nur eine Bildunterschrift sagt, dass das Prisma drei Rautenzellen enthält | beides richtig, je nach Zelle, aber im Buch widersprechen sich Bild und Zahl; App nennt immer die Zelle und zeichnet die, zu der die Zahl gehört; Standard wie Vorlesung |
| dichtest gepackte Richtung | nur „dichteste Reihe“ | kfz Flächendiagonale, hdp Sechseckseite, krz Raumdiagonale | passt, gibt die Kontaktbedingung für die Packungsdichte |
| Bindungsenergien | kJ/mol: VdW < 50, Metall 100–800, kovalent 150–1000, Ion 600–1500 | eV je Atom: VdW 0,01–0,1, Metall 1–5, kovalent 1–7, Ion 6–20 | umgerechnet (1 eV je Atom ≈ 96,5 kJ/mol) gleiche Reihenfolge und Größenordnung; Bereiche überlappen in beiden |
| Kristallsysteme | 7 | 7, mit den vier Belegungen (primitiv, raum-, basis-, flächenzentriert) 14 Bravais-Gitter | Buch geht weiter |
| Miller-Indizes | fehlen | Achsenabschnitte in Vielfachen der Gitterkonstanten, Kehrwerte; (hkl) für Ebenen, [uvw] für Richtungen; „kleinste ganze Zahlen“ nur bei Richtungen, Ebenen werden **nicht gekürzt** (parallele Ebenen wie (213) und (426) gelten als gleichwertig, Bilder nennen (020) und (222)) | bestätigt das Schema in Kapitel 3 nur teilweise; App nennt ihre Regel (kürzen) ausdrücklich und bietet ein ungekürztes Vielfaches nie als falsche Antwort an |
| Gitterkonstanten und Abstand nächster Nachbarn | in der Übersicht aus Tabellenwerken | gleiche Werte; Abstand = $a/\sqrt2$ (kfz) bzw. $a\sqrt3/2$ (krz) | passt; Dichte aus der Gitterkonstante für Cu nachgerechnet: etwa 8,97 g/cm³; Zr steht im Buch bei krz (gilt nur für die Hochtemperaturform, bei Raumtemperatur hdp): Zr nicht als krz-Beispiel |
| Versetzungsdichte | Schätzfrage ohne Antwort | weichgeglüht etwa $10^6$ bis $10^8$ cm⁻², durch Schmieden (starkes Umformen) etwa $10^{11}$ bis $10^{12}$ cm⁻² | **beantwortet die Schätzfrage aus Kapitel 6**; Einheit Länge je Volumen; in m⁻²: $1\ \text{cm}^{-2} = 10^4\ \text{m}^{-2}$, also etwa $10^{10}$ bis $10^{12}$ bzw. $10^{15}$ bis $10^{16}$ m⁻² (Falle: Faktor $10^4$ vergessen oder umgedreht) |
| Kristallitgröße | 10 µm bis 1 mm (Kapitel 3) | 10 bis 100 µm, an anderer Stelle „einige Mikrometer“ | Buch widerspricht sich; für Hall-Petch nur als „angenommen“ |
| Spannung zum Verschieben einer Versetzung | $\tau_{exp} \approx (0{,}001 \dots 0{,}002)\,G$ (Kapitel 3) | 0,1 bis 1 N/m² | auch als N/mm² gelesen nur die kritische Schubspannung reiner Einkristalle, etwa hundertmal kleiner als die Faustregel der Vorlesung; nicht mischen, nicht übernehmen |
| metallische Gläser | über $10^6$ K/s, schlechter leitend | gleich; Widerstand zwei- bis dreimal so groß wie kristallin und kaum temperaturabhängig; kristallisationshemmende Zusätze (B, Si, P, C) mit 15 bis 25 Atom-%; sehr fest und korrosionsbeständig; keine Versetzungsbewegung, Bruch unter 45° (Ebene größter Schubspannung, Brücke zur Mechanik) | passt |
| Wiedemann-Franz | Lorenz-Zahl fehlt | $L = \frac{\pi^2}{3}\left(\frac{k}{e}\right)^2 \approx 2{,}44 \cdot 10^{-8}\ \text{V}^2/\text{K}^2$; gemessene Werte weichen einige Prozent bis etwa 10 % ab | **liefert die fehlende Konstante**; App rechnet mit Toleranz |
| Leiter, Halbleiter, Isolator | Kunststoff spez. Widerstand $10^{11}\ \Omega\,\text{mm}^2/\text{m}$ (= $10^5\ \Omega$m) | Leiter unter $10^{-5}\ \Omega$m, Halbleiter $10^{-5}$ bis $10^{7}\ \Omega$m, Isolatoren darüber, Kunststoffe weit darüber | **bestätigt: der Folienwert für PP ist zu klein** (er läge sogar im Bereich der Halbleiter; siehe Kapitel 2, Unklar); das Buch rechnet in einer Lösung für reines Eisen mit etwa $0{,}1\ \Omega\,\text{mm}^2/\text{m}$ wie freie Tabellen (stützt die Kritik am Folienwert für Fe) |
| Leitfähigkeit und Gitterfehler | Mischkristalle und Korngrenzen senken die Leitfähigkeit (Kapitel 3) | Leitungselektronen werden an Gitterschwingungen und an Störungen gestreut (Fremdatome, Fehlstellen, Korngrenzen); Widerstand von Metallen steigt mit der Temperatur | passt, liefert die Begründung |
| isotrop und anisotrop | unverformt isotrop, kaltgewalzt anisotrop (Kapitel 6) | Einkristall richtungsabhängig, Vielkristall mit regellos liegenden Körnern nach außen gleich | passt |
| Legierungsbildung | Substitution bei ähnlichem Durchmesser und gleichem Gitter (Kapitel 3) | ungerichtete Metallbindung nimmt fremde Atome leicht auf, besonders aus benachbarten Gruppen; kein festes Atomverhältnis nötig | passt |
| Dispersionshärtung, Pinning | Kapitel 6 | Teilchenverbund mit harten Teilchen = Dispersionshärtung; dispersionsgehärtete Legierungen wegen ihrer Hochtemperatureigenschaften für Turbinenschaufeln; in Supraleitern dienen Versetzungen, Ausscheidungen und Korngrenzen als Haftstellen für Flussschläuche | passt, stützt „am beständigsten bei hoher Temperatur“ |

**Was das Kapitel bietet und wohin es passt** (Inhalte in eigenen Worten; alle Unterabschnitte
9.1.1 bis 9.3.3 sind einzeln geprüft)

| Inhalt | Wohin |
| --- | --- |
| Vier Bindungsarten mit Kraftgesetz und typischen Eigenschaften; Van-der-Waals-Energie fällt mit $1/r^6$ (kurze Reichweite), Ionenbindung mit $1/r$ (lange Reichweite, Madelung-Konstante; für eine Ionenkette $2\ln 2$ aus der alternierenden harmonischen Reihe); Tetraeder des Diamanten (109,5°) | M5 Aufbau der Metalle (Bindung); Nachschlagewerk Chemie (Ionenbindung, Gitterenergie); die Reihe $1 - \frac12 + \frac13 - \dots = \ln 2$ als Beispiel für Reihen in Mathe (M9) |
| Kristallin und amorph, isotrop und anisotrop, polykristallin, Einkristalle; 7 Kristallsysteme, 14 Bravais-Gitter; kfz, krz, hdp mit Stapelfolgen ABC und AB | M5 Aufbau der Metalle; Vorbild für eine selbst gezeichnete Tafel der Gittertypen (Elementarzelle, Kugelbild, Packungsdichte, Atome je Zelle, Koordinationszahl, dichteste Richtung) |
| Miller-Indizes für Ebenen und Richtungen im kubischen Gitter | M5 Vertiefung (falls die Klausur es verlangt); Tafel wichtiger Ebenen im Würfel selbst zeichnen |
| Gitterfehler: Punktfehler (Leerstelle als Schottky-Fehlordnung, Zwischengitteratom als Anti-Schottky-Fehlordnung, Frenkel-Paar, Fremdatome auf Gitter- oder Zwischengitterplatz; wirken auf Wärmekapazität und elektrische Eigenschaften, wichtig für die Dotierung), Linienfehler (Stufen- und Schraubenversetzung; der Burgers-Vektor steht bei der Stufenversetzung senkrecht, bei der Schraubenversetzung parallel zur Versetzungslinie; gemischte Versetzungen; Teppichfalte), Flächenfehler (Stapelfehler, Korngrenzen, Kleinwinkelkorngrenzen als Wand aus Stufenversetzungen) | M5 Aufbau der Metalle; Baum der Gitterfehler als eigene Tafel; die Namen Schottky und Frenkel nur im Nachschlagewerk, nicht in Fragen (Vorlesung nennt sie nicht); Denkfehler: Burgers-Vektor bei Stufen- und Schraubenversetzung vertauscht. 3-D-Fehler und Zwillingsgrenze fehlen im Buch, die Vorlesung hat sie (kein Widerspruch) |
| Amorphe Metalle: Herstellung durch Schmelzspinnen, Eigenschaften zwischen Metall und Glas, weichmagnetisch (Trafobleche, Abschirmung) | M5 Aufbau der Metalle (metallische Gläser) |
| Kunststoffe: Polymerisation, Faden-, Schicht-, Raumnetzstrukturen; Thermoplaste, Elastomere, Duromere (Schmelzen, Quellen, Lösen, Vernetzung, Wiederverwertung, Beispiele); einheitliche Kettenlänge gibt einen Schmelzpunkt, breit verteilte einen Erweichungsbereich; Festigkeit stark abhängig von Temperatur, Dehngeschwindigkeit (schnell und kalt spröde, langsam und warm zäh), Zeit (Kriechen) und UV-Licht; Modelle aus Feder und Dämpfer (Hooke, Newton, Maxwell, Voigt-Kelvin, Burger mit Kriechformel) | M5 späteres Kapitel Kunststoffe (Vorlesung noch nicht da); Denkfehler für Kapitel 2: Kennwert eines Kunststoffs ohne Prüfbedingungen; die Kriechformel mit e-Funktion auch als Formel zum Umstellen |
| Verbundwerkstoffe: Schicht-, Teilchen-, Durchdringungs-, Faserverbund mit Beispielen (Thermobimetall aus einer Seite mit sehr kleiner Ausdehnung wie Invar und einer mit großer, Kontaktwerkstoffe, Hartmetall, getränktes Wolfram, Sinterlager, Supraleiter aus NbTi-Fäden in Kupfer); Mischungsregel $\sigma = \sigma_m V_m + \sigma_f V_f$, $E = E_m V_m + E_f V_f$ (nur bei Last parallel zu den Fasern, guter Haftung und gleicher Dehnung); Faserverbunde werden fester, vor allem weil die Fasern Last übernehmen, nur zum Teil durch Behinderung von Versetzungen; Schichtverbund leitet richtungsabhängig (längs wie Parallelschaltung $\lambda_\parallel = \sum \lambda_i \phi_i$, quer wie Reihenschaltung $1/\lambda_\perp = \sum \phi_i/\lambda_i$, $\phi_i$ Dickenanteil) | M5 Werkstoffgruppen (Kapitel 1) und Kunststoffe; Mischungsregel als neue Rechnung (Elastizitätsmodul eines Faserverbunds, Faseranteil rückwärts); Wand aus mehreren Schichten zu Kapitel 2, Rechenschema 4; Thermobimetall zu Kapitel 2 (Wärmeausdehnung); Denkfehler: „Faserverstärkung ist Dispersionshärtung“ |
| Formgedächtnis-Legierungen: Umwandlung Austenit (warm) und Martensit (kalt), Einwegeffekt durch Verschieben von Zwillingsgrenzen im Martensit, Zweiwegeffekt durch zusätzlich eingebrachte Versetzungen, Rundum-Effekt; superelastisch und stark dämpfend; NiTi, CuZnAl, CuAlNi | M5 später (Wärmebehandlung, Nichteisenmetalle); nur Wissen; Brücke zur Zwillingsgrenze in Kapitel 3 |
| Flüssigkristalle (nematisch, cholesterisch, smektisch), Anzeigen, Thermografie (auch zerstörungsfreie Prüfung: Einschlüsse, Klebe- und Schweißfehler, Ermüdung) | Physik (M10), nur Wissen; Thermografie im Nachschlagewerk zu Kapitel 2 Teil 2 |
| Bändermodell: Energiebänder, Valenz- und Leitungsband, verbotene Zone; Leiter erster und zweiter Art, Halbleiter (Bandlücke bis etwa 3 eV), Isolatoren; Einteilung nach dem spezifischen Widerstand über 25 Zehnerpotenzen | Nachschlagewerk Chemie (Zusatz 3.4, Metallbindung und Halbleiter); M5 Eigenschaften (Leitfähigkeit); Tafel „Widerstand und Bänder“ selbst zeichnen (logarithmische Skala) |
| Freies Elektronengas, Fermi-Energie, Fermi-Dirac-Verteilung, Wärmekapazität der Elektronen, Drift im elektrischen Feld, Brillouin-Zonen | Physik (M10), über die Vorlesung hinaus |
| Halbleiter: Eigenleitung (Elektronen und Löcher, $n\,p = n_i^2$), Dotierung n (Gruppe V) und p (Gruppe III), halbleitende Verbindungen (III-V, II-VI), Widerstand fällt mit steigender Temperatur (NTC); pn-Übergang mit Diffusionsspannung $U_d = \frac{kT}{e}\ln\frac{n_A n_D}{n_i^2}$, Sperr- und Flussrichtung, Diodenkennlinie $I = I_S\,(e^{U/U_T} - 1)$; Diodenarten, Transistoren; Planartechnik (Dotieren durch Diffusion durch Fenster einer Oxidschicht) | Chemie (Zusatz 3.4, Dotierung als Wissen); Physik (M10); Planartechnik als Technikbeispiel für Diffusion in Kapitel 3 neben dem Aufkohlen; die e- und ln-Formeln als Formeln zum Umstellen in Mathe (M6) |
| Supraleitung: Sprungtemperatur, Meißner-Ochsenfeld-Effekt, Typ I und II, kritische Feldstärke $B_c = B_0\,(1 - (T/T_c)^2)$, Hochtemperatur-Supraleiter (flüssiger Stickstoff), Cooper-Paare; technische Leiter aus NbTi, deren Haftstellen durch Kaltverformen und Ausscheidungen entstehen | Physik (M10); im Nachschlagewerk von M5 als Ausblick bei Ver- und Entfestigung |
| Gitterschwingungen und Phononen (akustisch und optisch), Federkonstante einer Bindung aus dem E-Modul $k_F = a\,E$ (Hooke im Atommaßstab mit $\sigma = F/a^2$, $\varepsilon = \Delta a/a$), Schallgeschwindigkeit $c = \sqrt{E/\rho}$, Wärmekapazität (Dulong-Petit $3R$, Einstein, Debye mit $T^3$), Wärmeleitung durch Phononen und Elektronen, Wiedemann-Franz | Physik (M10); Wiedemann-Franz und $c = \sqrt{E/\rho}$ auch in M5 (Eigenschaften, Kapitel 2); $k_F = a\,E$ als Vertiefung zur Kraft-Abstand-Kurve in Kapitel 3 (Steigung bei $x_0$; zwischen zwei Eisenatomen etwa 60 N/m; Fallen: $a$ in Å oder nm, $E$ in GPa) |
| Thermoelektrik: Seebeck- und Peltier-Effekt, Thermoelemente (Paare und ihre Einsatzgrenzen nach Norm), galvano- und thermomagnetische Effekte (Hall usw.) | Physik (M10); Thermoelemente auch als Wissen bei Werkstoffprüfung und zum Messen von Abkühlkurven (Kapitel 4 und 5) |
| Piezoelektrizität: direkter und umgekehrter Effekt, Längs-, Quer- und Schereffekt, Perowskit-Gitter, Bariumtitanat und PZT, Curie-Temperatur, Anwendungen | Physik (M10); im Nachschlagewerk von M5 als Funktionswerkstoff (Kapitel 1) |
| Übungen 9.2.5 (Texte Ü 9-1 bis 9-10 da) und Lösungen Ü 9-1 bis 9-21: Leitungselektronen, Fermi-Verteilung, Halbleiter, pn-Übergang, Phononen, Wärmekapazität, Wärmeleitung, Wiedemann-Franz, Optoelektronik | M10; vier davon sind werkstoffkundenah und taugen als Vorbild für eigene Aufgaben in M5 mit eigenen Zahlen: Atomdichte aus Dichte und Molmasse, mittlere freie Weglänge aus dem Widerstand, E-Modul aus der Schallgeschwindigkeit, Wiedemann-Franz |

**Was M5 daraus übernimmt** (Vorschlag für den Plan)
- Rechnungen, die über die Vorlesung hinausgehen, aber zu ihrem Stoff passen: Abstand nächster
  Nachbarn aus der Gitterkonstante; Dichte aus der Gitterkonstante (und rückwärts); Atomdichte
  $n = \rho\,N_A/M$; Federkonstante $k_F = a\,E$; Mischungsregel für Faserverbunde; Wand oder
  Schichtverbund als Reihen- und Parallelschaltung; Bindungsenergie in eV je Atom und kJ/mol
  umrechnen; Versetzungsdichte zwischen cm⁻² und m⁻² umrechnen. Nur in „Vertiefung“ und
  „Klausurniveau“, und nur, wenn die Vorlesung oder die Altklausuren es nahelegen.
- Selbst gezeichnete Tafeln für das Nachschlagewerk: Gittertypen, Bravais-Gitter, Ebenen im
  Würfel, Baum der Gitterfehler, Bindungsarten, Bändermodell mit Widerstandsskala, Einteilung
  der Verbundwerkstoffe, Thermoplast/Elastomer/Duromer.
- Kennwerte nur aus frei zugänglichen Tabellenwerken; das Buch dient als Gegenprobe.

**Unklar oder auffällig im Buch**
- Das Buch schreibt, die Kristallrichtung stehe immer senkrecht zur Ebene gleicher Indizes, und
  meint es allgemein (es führt rechtwinklige Achsen auch für tetragonale, orthorhombische und
  hexagonale Gitter ein). Das gilt nur im kubischen Gitter; die App sagt es nur dort.
- Die Spannung zum Verschieben einer Versetzung steht wörtlich mit 0,1 bis 1 N/m² da (siehe
  Gegenprobe). Nicht übernehmen.
- Atome je Zelle bei hdp: Bild und Zahl widersprechen sich (siehe Gegenprobe).
- Miller-Ebenen werden nicht gekürzt (siehe Gegenprobe).
- Zr steht in der krz-Liste (nur Hochtemperaturform; der angegebene Abstand passt auch nicht zu
  $a\sqrt3/2$).
- Ionenkristalle heißen im Buch plastisch verformbar; übliche Lehrmeinung (und
  [AUFGABENARTEN-CHEMIE.md](AUFGABENARTEN-CHEMIE.md)) sagt hart und spröde. Nicht übernehmen.
- Hartmetall steht im Buch beim Durchdringungsverbund, üblich ist Teilchenverbund; die
  Vorlesung nennt keine Verbundart. Keine Frage „welche Verbundart ist Hartmetall“ stellen.
- Ein Beispiel zu Gitterschwingungen nennt als größte Eigenfrequenz einen Wert in GHz, richtig
  sind THz (Faktor 1000, nachgerechnet; betrifft nur M10). Eine Lösung zur Wärmekapazität
  wendet das $T^3$-Gesetz weit oberhalb seines Gültigkeitsbereichs an (erklärt die dort
  genannte Abweichung; nur M10).
- Nachgerechnet und richtig: die Beispiele 9.1-1, 9.2-1, 9.2-4, 9.2-5, 9.3-3, 9.3-4 und die
  Lösungen Ü 9-1 bis 9-13 (soweit prüfbar), 9-15 und 9-21. Ü 9-14 und Ü 9-16 bis 9-20 lassen
  sich ohne Aufgabentext nicht prüfen.

## Ziel in der App (Entwurf für den Plan von M5)

Werkstoffkunde wird ein Fach nach dem Muster von Chemie, in der neuen Struktur (M6) und mit
Nachschlagewerk (M12). Der genaue Zuschnitt kommt in den Plan von M5; hier nur, was sich aus
den Unterlagen ergibt.

**Gebiete** (Vorschlag, je Kapitel eins; spätere Kapitel kommen dazu):
Werkstoffgruppen (1), Eigenschaften und Kennwerte (2), Zugversuch (2), Härte, Kerbschlag und
Schwingfestigkeit (2), Zerstörungsfreie Prüfung (2), Aufbau der Metalle: Bindung, Gitter,
Gitterfehler, Diffusion (3), Erstarrung (4), Zustandsdiagramme (5), Ver- und Entfestigung (6),
Stahlherstellung (7); seit 29.11.2026 im Gebiet Stahl dazu Eisen-Kohlenstoff-Diagramm und
Stahlgefüge (8) und Glühen, Härten und ZTU-Schaubild (9) (Zuschnitt in PLAN-M5.md).

**Wissensfragen** (Auswahl, Zuordnen, Ordnen, Lückentext, wie in Chemie): Einteilungen und
Begriffe, Ursache und Wirkung, Reihenfolgen (Prozesskette, Kennwerte entlang der Kurve,
Gusszonen, Glühablauf, Farbeindringprüfung), „Welches Verfahren passt?“ mit Ausschlussgründen,
offene Fragen der Blätter als Auswahl unter Begründungen mit den Denkfehlern oben.

**Rechnungen** (Engine rechnet, geführt mit den Fallen als falschen Optionen, frei mit
Toleranz; jede Rechnung nennt ihre Werte; Stufe 3 „Klausurniveau“ verkettet mehrere Schritte):
- Kennwerte: Dichte und Gewichtsersparnis, Wärmeausdehnung, Leiterwechsel, Wärmeleitung,
  Wiedemann-Franz.
- Zugversuch: Spannung, Dehnung, Hooke, Kennwerte aus Messwerten, Proportionalstab,
  Schraubenklasse, Brucheinschnürung.
- Härte (Brinell, Vickers, Rockwell, Kurzzeichen, $R_m$ abschätzen), Kerbschlag vorwärts und
  rückwärts (Musteraufgabe der Prüfung, drei Wege, Querschnitt aus der Skizze), Schwingspiel
  und Bereich.
- Diffusion (Fick 1, Diffusionstiefe), Schubfestigkeit, Atome je Zelle, Gleitsysteme; je nach
  Antwort des Nutzers auch Packungsdichte, Dichte aus dem Gitter, Miller-Indizes.
- Phasenregel, **Hebelgesetz** (Phasen- und Gefügeanteile), Hall-Petch,
  Rekristallisationstemperatur.
- Stahlherstellung über die Chemie-Engine: Eisenanteil aus der Formel, Redox, Stöchiometrie.
- Viele Formeln sind in jeder Größe linear oder einfach umstellbar und passen deshalb auch
  als Formeln zum Umstellen in Mathe (M6, „Formeln aus Technik und Physik“).

**Bilder aus Daten** (wichtigster neuer Baustein): σ-ε-Kurve aus Kennwerten, Zweistoff-
Zustandsdiagramm aus Eckdaten (alle Typen, mit Konode und Hebel), Abkühlkurven,
Kerbschlag-Temperatur-Kurve, Wöhlerkurve, Schwingspiel, Elementarzellen, 2D-Gitter mit
Fehlern, Gefüge aus Voronoi-Körnern, Flussbilder (Prozesskette, Hochofen). Die Bilder der
Folien werden nie nachgezeichnet.

**Abwechslung**: Diagrammtyp, Lage der Legierung (links/rechts, innerhalb/außerhalb der
Löslichkeit, genau eutektisch), gefragte Größe (Verhältnis, Anteil, Masse, Zusammensetzung),
Einheiten (mm/m, kp/N, °C/K, µm/mm), Werkstoff aus einer Kennwerttabelle, Richtung der
Rechnung (vorwärts oder rückwärts).

**Daten**: Nur Werte aus frei zugänglichen Tabellenwerken; wo die Folien abweichen (siehe
„Unklar“ je Kapitel), gilt die Tabelle. Werte, die nur in der Vorlesung stehen (Richtwerte des
Hochofens, $k_y$), als Richtwert oder „angenommen“ kennzeichnen; Versetzungsdichten nur als
Größenordnung (Lehrbuch).

**Zeitplan**: Die Klausur liegt laut Kapitel 1, Folie 2 am Ende des 1. Semesters (zwischen
25.01. und 12.02.2027). Ob M5 deshalb vorgezogen wird, entscheidet der Nutzer (docs/ROADMAP.md
und docs/STUDIENPLAN.md gehen bisher vom 2. Semester aus). Eine
eigene Regeldatei wie [CHEMIE.md](CHEMIE.md) entsteht mit dem Plan von M5.

**Offene Fragen an den Nutzer** (Stand 15.11.2026; der Plan [PLAN-M5.md](PLAN-M5.md) übernimmt 1, 2 und 5 mit
Vorgaben bis zur Antwort, 3 ist mit den Spuren beantwortet: Werkstoffkunde läuft seit 15.11.2026 als Spur D; die übrigen
blockieren nichts und folgen den Festlegungen in [REGELN-WERKSTOFFKUNDE.md](REGELN-WERKSTOFFKUNDE.md))
1. Kapitel 8 bis 15 sind laut Nutzer **noch nicht erschienen** (Stand 15.11.2026); sie kommen
   bis kurz vor der Klausur. Gibt es **Altklausuren** (z. B. von älteren Semestern)?
   *Stand 29.11.2026*: Kapitel 8 und 9 liegen vor und sind gesichtet; Altklausuren gibt es laut
   Nutzer keine (PLAN-M5, Frage 2).
2. Werden Packungsdichte, Koordinationszahl und Miller-Indizes in der Klausur gerechnet? Im
   Skript steht die Packungsdichte nur als Prozentwert und in einem verlinkten Video,
   Koordinationszahl und Miller-Indizes gar nicht; das Lehrbuch behandelt alle drei.
3. *Beantwortet*: Die Klausur ist am Ende des 1. Semesters (25.01. bis 12.02.2027,
   voraussichtlich spätestens 05.02.2027; Kapitel 1, Folie 2). Neu offen: Soll M5 deshalb
   vorgezogen werden?
4. *Beantwortet*: Alle Aufgabenblätter sind unausgefüllt, nur die Vertiefung zum
   Kerbschlagbiegeversuch hat eine Musterlösung. Neu offen: Werden Lösungen in der Übung
   (Kapitel 15) oder auf Moodle nachgereicht? Gilt auch für die Blätter zu Kapitel 8 und 9
   (ebenfalls unausgefüllt, ohne Musterlösung), vor allem für den Erstarrungsweg eines Stahls mit
   1,8 % C.
5. Widerspruch im Skript: Kapitel 3 (Folie 39) sagt, Korngrenzen senken die Duktilität;
   Kapitel 6 (Folie 22) sagt, Feinkorn verbessert sie. Welche Antwort erwartet die Klausur?
   (Die App folgt bis dahin Kapitel 6.)
6. Peritektikum: Folie 25 (alte Phase als Kern, neue als Hülle) und das Stahlbeispiel auf
   Folie 26 widersprechen sich. Klärt sich vermutlich mit Kapitel 8.
   *Teilweise geklärt (29.11.2026)*: Kapitel 8 legt die Reaktion fest (Schmelze und δ-Ferrit
   werden zu Austenit); nach der Regel von Folie 25 wäre also δ-Ferrit der Kern und Austenit die
   Hülle, Folie 26 sagt es umgekehrt. Neu offen: Soll die App Kern und Hülle beim Stahl
   überhaupt abfragen (dann δ-Ferrit innen, Austenit außen)? Bis zur Antwort fragt sie nur
   Reaktion und Temperatur.
7. Blockguss: Das Aufgabenblatt zu Kapitel 7 fragt nach Vor- und Nachteilen von steigendem und
   fallendem Guss, die Folien nennen keine. *Teilweise beantwortet* (20.11.2026): Die Mitschrift
   des Nutzers auf Folie 19 nennt dieselben Kernpunkte wie die Fachliteratur (siehe Kapitel 7,
   Unklar). Offen bleibt nur, ob die Übung eine offizielle Lösung zeigt.
8. Lehrbuch: Fotos der Seiten 764 und 765 und der Seiten nach 795 (Rest von Kapitel 9 mit den
   Aufgabentexten Ü 9-11 bis 9-21) fehlen; für die Werkstoffkunde nicht nötig, erst für Physik
   (M10).
9. Kapitel 9, Folie 9 fragt, was beim Rekristallisationsglühen eines Stahls mit dem Zementit
   geschieht, und gibt keine Antwort (neu, 29.11.2026). Wurde sie in der Vorlesung gesagt? Bis zur
   Antwort nutzt die App die Antwort der Fachliteratur (Kapitel 9, Teil 1) nur ab Vertiefung und
   als Ergänzung gekennzeichnet.

## Prüfung vom 15.11.2026

Auftrag des Nutzers: prüfen, ob diese Übersicht alles aus den Werkstoffkunde-Unterlagen
vollständig und richtig erfasst, und Lücken ergänzen. Vorgehen: Bestandsliste aller
vorliegenden Dateien (jede geöffnet), dann jede Datei Seite für Seite als Text und als Bild
gegen den passenden Abschnitt gelesen, mit acht Helfern (je Kapitel einer, Kapitel 2 zweigeteilt,
einer für das Lehrbuch). Ergebnisse in eigenen Worten eingearbeitet; Aussagen, die nicht aus
den Unterlagen stammen, sind als Ergänzung gekennzeichnet.

**Bestand** (15 PDF-Dateien mit 317 Seiten und 36 Fotos; alle ließen sich öffnen)

| Unterlage | Art | Seiten | Ergebnis der Prüfung |
| --- | --- | --- | --- |
| Kapitel 1 Einführung | Skript | 30 | alle Seiten gelesen; Video auf Folie 9; korrigiert: fehlende Kapitel 8 bis 15 vollständig, Klausurtermin, Lernziele genauer, Hochofen anfangs mit Holzkohle, Falle der Bronze-Rechnung, Eisenguss in der Eisenzeit; ergänzt: Zeitalter mit Überlappung, Rennofen, Einsatzgebiete, Verwendungsarten als Ergänzung erklärt, Gewichtung |
| Einschub zu Kapitel 1 | Aufgabenblatt | 6 | unausgefüllt; persönliche Werkstoffwahl, keine Musterlösung; Aufgabenarten ergänzt |
| Kapitel 2 Werkstoffeigenschaften und Werkstoffprüfung | Skript | 74 | alle Seiten gelesen; Videos auf Folien 26, 37, 39, 53, 60, 64, 65; korrigiert: Wärmeleitfähigkeit Ti ≈ Keramik, Temperatur verschiebt den Übergang nicht (nur Kerbe und Geschwindigkeit), zwei getrennte Bilder statt eines, Härteprüfung gilt als zerstörend, $R_m$-Faustformel auch mit HV, Kerbschlag in S nicht linear; ergänzt: Leitfragen der Eigenschaftsgruppen, Ursachen, Rückfederungsgeraden, E-Modul, Proben und Ablauf, Kurzzeichen der Härte, Rockwell-Kräfte, Grenzen der Härteverfahren, Kerbschlag-Bereiche, R-Bereiche, Wöhlerkurve, Tabelle der zerstörungsfreien Verfahren, CT, neue Rechenschemata und Denkfehler |
| Aufgaben zu Kapitel 2 | Aufgabenblatt | 7 | unausgefüllt; Crashtest und Prüfplan mit eigener Musterantwort ergänzt |
| Vertiefung Kerbschlagbiegeversuch | Rechnung mit Musterlösung | 7 | keine Handschrift, nur digitale Markierungen; Musterlösung in allen drei Wegen nachgerechnet und richtig; Schritt „Querschnitt aus der Skizze“ und weitere Fallen ergänzt |
| Kapitel 3 Aufbau und Eigenschaften metallischer Werkstoffe | Skript | 44 | alle Seiten gelesen; Videos und Animationen auf Folien 11, 20 bis 22; korrigiert: Dispersionsteilchen nicht gleich Poren, theoretische Zugfestigkeit, direkter Platzwechsel, Koordinationszahl zugeordnet, Dichteformel für hdp, „Atome je Zelle“ ist Aufgabe der Vorlesung; ergänzt: Bindungsenergien mit Bereichen, 7 Kristallsysteme mit Achsen, Gefügebegriffe, Gitterfehler genauer, Aufkohlen, Widersprüche (Gleitebenen, Korngrenzen und Duktilität) |
| Aufgaben zu Kapitel 3 | Aufgabenblatt | 5 | unausgefüllt; Animationen nur als Standbild |
| Kapitel 4 Erstarrung metallischer Schmelzen | Skript | 21 | alle Seiten gelesen; Video auf Folie 10; korrigiert: Stängelkristalle „längs der Wärmeabfuhr“, Magnesium- und Zinkwerte genauer; ergänzt: Haltepunkte auch bei Umwandlungen, Impfkeime, Auftragschweißschicht, Druckguss, Formeln, Folienfragen |
| Aufgaben zu Kapitel 4 | Aufgabenblatt | 6 | unausgefüllt; zweimal „Aufgabe 3“ |
| Kapitel 5 Zustandsdiagramme | Skript | 33 | alle Seiten gelesen; korrigiert: Phasenregel-Falle bei Fe-Pb, Eutektikum bei Unlöslichkeit, eutektische Horizontale heißt zu Recht Soliduslinie, Gefügeanteile auf Folie 19 gezeichnet, Widerspruch beim Peritektikum; ergänzt: Einteilung wie in der Vorlesung, Fe-Pb, Bi-Cd, Hebelarme a und b, Formeln der Gefügeanteile, Diagrammtyp erkennen, unbeschriftetes Diagramm beschriften, Grenzfälle des Hebels |
| Aufgaben zu Kapitel 5 | Aufgabenblatt | 5 | unausgefüllt; das Diagramm der Aufgabe ist unbeschriftet |
| Kapitel 6 Ver- und Entfestigungsmechanismen | Skript | 39 | alle Seiten gelesen; Videos auf Folien 8, 27, 31; korrigiert: Cu-Ni-Maximum, Ergänzungen gekennzeichnet, zwei Teppichbilder, vier Schritte der Ausscheidungshärtung; ergänzt: Ausscheidungsarten, Orowan mit $\Delta\tau$, Glühkurve mit Zeiten, Erholung und Rekristallisation genauer, Kalt- und Warmwalzen, neue Aufgabenarten und Denkfehler |
| Aufgaben zu Kapitel 6 | Aufgabenblatt | 6 | unausgefüllt; zweimal „Aufgabe 3“ |
| Aufgaben zu Kapitel 6, erneut geschickt am 20.11.2026 (Nachtrag) | Aufgabenblatt | 6 | Byte für Byte gleich der schon gesichteten Datei (gleiche Prüfsumme); nichts Neues |
| Kapitel 7 Stahlwerkstoffe – Herstellung | Skript | 27 | alle Seiten gelesen; Videos auf Folien 11, 17, 25, 26; korrigiert: Kohlenstoff geht beim Frischen als Gas, Reduktionsmittel der Direktreduktion, Kalk und Dolomit, Einsatz im Elektroofen, „weniger“ Lunker und bessere Oberfläche, vorsichtige falsche Optionen beim Entgasen und Desoxidieren, Hochrechnung nur bei Koks falsch; ergänzt: Eingang und Ausgang je Schritt als Kernstoff, Zweitnamen, Hochofenzonen, Konverterablauf, Blockguss-Begriffe, Strangguss, Normkubikmeter, Stöchiometrie gegen Folienwerte |
| Aufgaben zu Kapitel 7 | Aufgabenblatt | 7 | unausgefüllt; S. 4 mit falscher Überschrift |
| Kapitel 7, neue Fassung vom 20.11.2026 (Nachtrag) | Skript mit Mitschrift | 27 | gegen die alte Fassung verglichen: Text Seite für Seite (Wortvergleich) und jede Seite als Bild (Pixelvergleich); einzige inhaltliche Änderung sind handschriftliche Notizen des Nutzers auf Folie 19 (Vor- und Nachteile beim Blockguss), eingetragen in Kapitel 7 unter Unklar; Textunterschiede auf den Folien 14 und 18 kommen nur vom anderen Export (Seiten sehen gleich aus) |
| Lehrbuch „Physik für Ingenieure“, Kapitel 9 | 36 Fotos | S. 735 bis 763, 766 bis 795, Anhang 914 bis 919 und ein Ausschnitt zu Kapitel 8 | alle Fotos geöffnet (zwei doppelt, zwei gedreht, eines oben abgeschnitten); korrigiert: Miller-Urteil, hdp-Zelle, fehlende Seiten; ergänzt: sechs Zeilen der Gegenprobe, Übungen, Federkonstante aus E-Modul, Verbund- und Formgedächtnis-Details, Auffälligkeiten im Buch; Beispiele und Lösungen stichprobenartig nachgerechnet |

**Nicht vorhanden**: Skripte und Aufgabenblätter der Kapitel 8 bis 15 (laut Nutzer noch nicht
erschienen), Altklausuren, Lösungen zu den Aufgabenblättern, Lehrbuchseiten 764 und 765 und
nach 795. Das Modulhandbuch nennt außerdem Korrosion und Korrosionsschutz, die in der
Kapitelliste der Vorlesung nicht eigens vorkommt.

**Fragen an den Nutzer**: siehe „Offene Fragen an den Nutzer“ oben (1 bis 8). Wichtigste
Erkenntnis für die Planung: Die Klausur liegt Ende Januar oder Anfang Februar 2027, nicht erst
im 2. Semester.

## Prüfung vom 29.11.2026

Auftrag: die neuen Skripte (Kapitel 8 und 9 mit Aufgabenblättern, im Ordner seit 26.11.2026) sichten, je Kapitel einen
Abschnitt im Aufbau der bisherigen schreiben und unabhängig gegen die Unterlagen prüfen. Vorgehen wie am 15.11.2026:
Bestand im Ordner geprüft (Datum und Seitenzahl jeder Datei), dann je Kapitel ein Helfer, der jede Seite als Bild und
als Text las und einen Entwurf in eigenen Worten schrieb; danach je Kapitel ein zweiter Helfer, der die Entwürfe nicht
kannte und den fertigen Abschnitt, den Zuschnitt in PLAN-M5.md und die neuen Festlegungen in REGELN-WERKSTOFFKUNDE.md
Seite für Seite gegen Skript und Blatt prüfte (Folienwerte, Bilder, Ergänzungen, nachgerechnete Beispiele,
Denkfehler, Urheberrecht). Alle Befunde wurden fachlich nachvollzogen (zwei Ablesungen, Weichglühband auf Folie 6 und
Achse des Anlassschaubilds auf Folie 34, zusätzlich selbst am Bild nachgesehen) und eingearbeitet.

**Bestand** (19 PDF-Dateien mit 397 Seiten; alle ließen sich öffnen)

| Unterlage | Art | Seiten | Ergebnis der Prüfung |
| --- | --- | --- | --- |
| Kapitel 1 bis 7 mit Aufgabenblättern (15 Dateien) | Skripte und Blätter | 317 | unverändert: alle vom 12.11.2026, Seitenzahlen wie am 15.11.2026; nicht neu gesichtet (die Fassung von Kapitel 7 mit Mitschrift vom 20.11.2026 liegt nicht im Ordner, ihr Inhalt steht schon oben) |
| Kapitel 8 Stahlwerkstoffe – Fe-C-Diagramm | Skript | 18 | alle Seiten als Bild und Text gelesen, Diagramme vergrößert; keine Handschrift; keine Links oder Videos, Folien 9, 11, 13 Standbilder einer Animation; keine Rechnungen. Prüfung: Punkttabelle Zahl für Zahl richtig, Beispielrechnungen richtig; korrigiert: Haltepunkt beim Erstarren gilt für Stähle mit etwa 0,1 bis 0,5 % C sehr wohl (peritektische Waagrechte), Peritektikum trifft alle Stähle von H bis B, „metastabil heißt Nichtgleichgewicht“ als Denkfehler ersetzt, „mehr C bildet keine weitere Phase“ berichtigt (Graphit), Gießfehler peritektischer Stähle vor allem um 0,1 bis 0,2 % C, δ-Ferrit als eigenes Feld (Etikett im Bild verrutscht), Sekundärzementit entsteht aus dem Austenit, Perlit und Ledeburit sind im Diagramm Senkrechte, keine Felder, Unterschied der Rechenwege beim Hebel bis etwa 20 %, Liste der gleichwertigen Werte ergänzt, eine Begriffsliste von Folie 7 umformuliert |
| Aufgaben zu Kapitel 8 | Aufgabenblatt | 8 | unausgefüllt, keine Handschrift, keine Musterlösung, keine Rechenaufgabe; eigene Lösung des Erstarrungswegs mit 1,8 % C an den Linien des Blatts bestätigt |
| Kapitel 9 Stahlwerkstoffe – Wärmebehandlungsverfahren | Skript | 47 | alle Seiten als Bild und Text gelesen, Folien 6, 15, 32, 36 vergrößert; keine Handschrift; Videos auf Folien 13, 18, 25, 42, 43 (im PDF leer bzw. Standbild); keine Rechnungen. Prüfung: Zuordnung der Glühbänder, Abschreckmittel, Härten und Vergüten, ZTU-Lesen, Stirnabschreckkurven, Ergänzungen und Rechnungen richtig; korrigiert: Weichglühband über 0,8 % C liegt um A1 herum, Alterungszone der Schweißnaht ab etwa 200 °C, Ac3 des gezeigten Stahls unter 900 °C, Anlassschaubild bis etwa 900 °C, Grobkornband fällt nach rechts leicht ab, „Normalglühen über SE“ ist in einem Teil der Literatur richtig (nur noch mit Bezug auf das Band der Vorlesung als falsche Antwort), Gefüge aus der Abkühlgeschwindigkeit nur mit den Grenzen des erfundenen Stahls einordnen, „Austenitisiertemperatur“ statt „Härtetemperatur“, Grenze 400 HV in die Regeln, Überschneidungen mit Kapitel 6 aufgeteilt; abgelesene Werte aus Folien 23, 27, 31, 32 und Blatt S. 6 aus der Doku genommen |
| Aufgaben zu Kapitel 9 | Aufgabenblatt | 7 | unausgefüllt, keine Handschrift, keine Musterlösung; S. 3 Fe-C-Bild wie Folie 6 mit Buchstaben, S. 6 ZTU-Schaubild wie Folie 31 mit anderer Kurve; Kurzfrage c gehört zu Kapitel 6 |

**Urheberrecht**: Abgleich der Abschnitte mit den Texten von Skript und Blatt: keine Folge von sechs gleichen Wörtern;
eine Begriffsliste umformuliert, eine zitierte Folienüberschrift durch eigene Worte ersetzt, Kurvenwerte echter Stähle
und abgelesene Lösungen entfernt. Keine Namen von Lehrenden; Herstellernamen und Wasserzeichen der Folien nicht übernommen.

**Nicht vorhanden**: Skripte und Blätter der Kapitel 10 bis 15, Lösungen der Blätter, Altklausuren (gibt es laut
Nutzer keine).

**Fragen an den Nutzer**: offene Fragen 4 (Lösungen), 6 (Kern und Hülle beim Peritektikum des Stahls) und 9 (Zementit
beim Rekristallisieren) oben unter „Ziel in der App“, dazu PLAN-M5 Frage 7 (Freigabe der neuen Bildarten). Keine blockiert
den nächsten Schritt der Spur. Wichtigste Erkenntnis für die Planung: Kapitel 8 und 9 rechnen auf den Folien nichts,
sind aber stark auf Bilder gestützt (Eisen-Kohlenstoff-Diagramm, ZTU-Schaubild); das Fe-C-Diagramm braucht eine
Erweiterung der Diagramm-Engine (mehrere Dreiphasen-Waagrechten, Umwandlung im Festen).
