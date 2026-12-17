# Bauaufträge Konstruktion 1: Gießen, Blech, 3D-Druck, Pulvermetallurgie (Stand 09.12.2026)

> **Hinweis zur Veröffentlichung (17.12.2026):** Diese Notiz entstand im claude.ai-Projekt des Nutzers und ist für das öffentliche Repo umgebaut: ohne Namen, ohne Dateinamen der Unterlagen und ohne Zahlen aus Übungen, Skriptbeispielen oder Aufgabenzeichnungen. An deren Stelle stehen eigene Beispiele, neu gerechnet. Fundstellen (Skript und Folie) bleiben, damit man die Stelle in den eigenen Unterlagen findet. Verweise auf `claude/…` meinen Dokumente im claude.ai-Projekt, die nicht im Repo liegen; die Konstruktion-Notizen selbst liegen im Repo unter `docs/konstruktion/`. Meilenstein-Nummern sind die des claude.ai-Projekts; im Repo ist Konstruktion 1 der Meilenstein M15 ([PLAN-M15.md](../PLAN-M15.md)).

Geschrieben im Projekt-Chat, nachdem der Nutzer die Unterlagen zu Konstruktion 1 geschickt hat. Die Notiz setzt `claude/simulator-bauauftraege.md` (Teil 1), `claude/simulator-bauauftraege-teil2.md` (Teil 2) und `claude/simulator-bauauftraege-teil3.md` (Teil 3) fort; diese drei liegen im claude.ai-Projekt. Grundlage ist [konstruktion-unterlagen.md](konstruktion-unterlagen.md). Seitenangaben wie dort: GL = Grundlagen, UF = Urformen, FGK = Fertigungsgerechte Konstruktion, GV = Gastvortrag 3D-Druck, EN = englische 3D-Druck-Folien, HE = eigener Halter-Entwurf des Nutzers.

So wird die Notiz benutzt: Seit 13.12.2026 baut Claude Code die Simulatoren direkt in der App (Entscheidung des Nutzers). Claude Code liest zuerst `simulator-regeln.md` (alle Regeln für Simulatoren an einer Stelle), dann diese Notiz, und beginnt mit dem Auftrag, den der Nutzer nennt. Wo unten „Bau-Chat“ steht, ist Claude Code gemeint. Es wird immer nur ein Auftrag bearbeitet. Erst Machbarkeitsprüfung und Bericht, dann auf das OK des Nutzers warten.

Dazu gehören zwei Schwester-Notizen aus demselben Chat: [werkzeuge-konstruktion.md](werkzeuge-konstruktion.md) (Rechner und Tabellen für M16 des claude.ai-Projekts) und [lernaufgaben-konstruktion.md](lernaufgaben-konstruktion.md) (Lernaufgaben für M15). Simulatoren, Werkzeuge und Lernaufgaben verweisen aufeinander.

## Entscheidungen

- 09.12.2026: Der Nutzer hat entschieden, alle Ideen aus `claude/konstruktion-ideen.md` (im claude.ai-Projekt) auszuarbeiten: Simulatoren K1 bis K6, Werkzeuge W1 bis W8, Lernaufgaben L1 bis L9.
- Hinweis aus der Vorlesung (laut Nutzer, 09.12.): Genaue Zahlenwerte sind für die Klausur eher unwichtig. Die Simulatoren zeigen deshalb vor allem Zusammenhänge, Regeln mit Grund und Rechenwege. Zahlen sind Richtwerte. Tabellenwerte aus Normen werden nicht nachgebaut (Regel 3 unten).
- Die Klausur liegt zwischen 25.01. und 12.02.2027.
- 13.12.2026: Der Nutzer hat entschieden, alles direkt in die App zu bauen (Claude Code am PC), nicht mehr als einzelne Seiten im Bau-Chat. Begonnen wird mit K1. Auftrag 16 (Gusseisen) ist geprüft, aber noch nicht gebaut.

**Vorschlag zur Reihenfolge** (der Nutzer kann sie ändern)

1. Auftrag 16 aus Teil 3 (Gusseisen) wie geplant zu Ende bringen.
2. K1 Gussteil erstarren lassen
3. K2 Blech biegen
4. K3 3D-Druck
5. Weiter mit Teil 3: Auftrag 17 (Aushärten von Aluminium), Auftrag 18 (Kunststoffe)
6. K4 Schwindung und Spannungsgitter
7. K5 Form füllen
8. K6 Pulvermetallurgie
9. Rest aus Teil 1 wie in Teil 3 festgelegt (Aufträge 5, 6, 3, 4, 7)

Begründung: K1 bis K3 decken die größten Rechen- und Gestaltungsteile der Konstruktionsklausur ab (Gießen etwa 41 %, Blech 19 %, 3D-Druck 16 % des FGK-Skripts, siehe Abschnitt 7 der Übersicht). K1 schließt direkt an Auftrag 16 an, weil beide beim Gießen bleiben. K4 bis K6 sind kleiner und im Skript dünner belegt.

**Abgrenzung zu Teil 1 bis 3**

- Auftrag 6 (Erstarrung reiner Metalle, Keime und Körner) bleibt das Gefüge im Kleinen. K1 rechnet am ganzen Bauteil und verweist für das Gefüge auf Auftrag 6.
- Auftrag 16 (Gusseisen) erklärt Graphitform und Maurer-Diagramm. K1 nimmt Gusseisen nur als Gießwerkstoff mit seinen Wärmedaten.
- Auftrag 12 enthält das Spannungsarmglühen. K4 zeigt, woher die Eigenspannungen im Gussteil kommen, und verweist dorthin.
- Auftrag 18 (Kunststoffe) erklärt den Aufbau der Kunststoffe. K3 nimmt PETG und PLA nur als Druckwerkstoffe.

## Gemeinsamer Teil für K1 bis K6

Es gelten der Gemeinsame Teil aus Teil 1, die Absprachen in `claude/festkoerper-simulationen.md` und die neuen Regeln 1 bis 5 aus Teil 3 (Genau genug, Probier mal, Skript- und Literaturwerte, Zahlen „aus dem Gedächtnis“ vor dem Einbau prüfen, Skript nicht kopieren). Alles zusammen steht in `simulator-regeln.md`. Dazu für Konstruktion:

1. **Zusammenhänge vor Zahlen.** Jede Seite zeigt die Regel des Skripts in einem Satz mit ihrem Grund, zum Beispiel „Rippe dünner als die Wand, sonst sammelt sich im Knoten Masse und dort entsteht ein Lunker“. Die Zahl dazu steht klein daneben, mit Fundstelle.
2. **Formelzeichen wie im Skript.** k_H, s, s_R, r, l_1, A_Fallrohr, k_R, α_1, α_2, r_i,1, r_i,2, s_0, v, L, n, D, h, t. Wo das Skript ein Zeichen doppelt benutzt (n für Biegestellen und Verfestigung, siehe Abschnitt 3.5 der Übersicht), steht auf der Seite ein Satz dazu.
3. **Normtabellen werden nicht nachgebaut.** Das betrifft DIN EN 12890 (Formschräge, Schwindmaß), DIN EN ISO 8062-3 (DCT, RMA), die Tabellen des Skripts für c, k_R und v. Wo das Skript einen Tabellenwert braucht, hat die Seite ein Feld „Wert aus deiner Tabelle“. Ohne Eingabe rechnet sie mit einer offenen Formel oder mit einem Beispielwert, der als solcher dasteht.
4. **Bauteile neu gezeichnet.** Keine Skizzen aus dem Skript. Querschnitte, Blechteile und Druckteile entstehen aus eigenen Bausteinen.
5. **Querverweise.** Jede Seite hat unten die Karte „Dazu üben“ (Lernaufgaben L…) und „Dazu rechnen“ (Werkzeuge W…).

## Was es schon gibt (Recherche 08. und 09.12.2026)

| Auftrag | Vorhanden | Was dort fehlt |
|---|---|---|
| K1 | Gießsimulation für Gießereien (z. B. MAGMASOFT, Inspire Cast), teuer und nicht zum Lernen gebaut; einfache Chvorinov-Rechner; die Heuvers-Methode als Rechenprogramm nur in Forschungsarbeiten | ein freies Lernwerkzeug, das Lunker, Heuvers-Kreise und die Gestaltungsregeln zusammen zeigt |
| K2 | viele Biegezugabe- und Rückfederungsrechner, meist englisch mit K-Faktor | Ausgleichswert nach DIN 6935, k_R wie im Skript, Abkantpresse in 3D, Biegefehler |
| K3 | Slicer (PrusaSlicer, Cura, Bambu Studio), Überhangprüfer im Browser | Lastrichtung zu den Schichten, Grenzwerte und Begründung aus dem Skript |
| K4 | Lehrbuchbilder des Spannungsgitters | kein bewegtes Modell gefunden |
| K5 | Gießsimulation (teuer), Lernvideos, Rechenblätter für Eingusssysteme | Füllen mit Ampel für die Geschwindigkeit am Anschnitt |
| K6 | Lehrbuchbilder | kein bewegtes Modell gefunden |

---

## Auftrag K1: Gussteil erstarren lassen – Lunker, Heuvers-Kreise, Speiser

Bezug: FGK 101–124 (Abkühlung und Erstarrung, Heuvers, Rippen, Radien, Risse), FGK 96–100 (Übergänge, Speiser), FGK 94–95 (Mindestwand), UF 19–29 und 41–47 (Sand und Kokille). Werkzeug W3, Lernaufgaben L4 und L5.

**Ziel:** Man sieht, wo ein Gussteil zuletzt flüssig ist und warum dort ein Lunker entsteht. Man verschiebt den Lunker in den Speiser, indem man Querschnitt, Rippe, Radius und Speiser ändert. Das ist die „gelenkte Erstarrung“ aus dem Skript.

**Einstellbar**

- Querschnitt aus Bausteinen auf einem Raster (der Schnitt eines langen Teils):
  - Wand mit Dicke s
  - L-Ecke: scharf, mit Innenradius r, oder mit Innen- und Außenradius (gleich dicke Wand)
  - T-Stoß mit Rippe s_R
  - Kreuz, Kreuz aufgelöst (versetzt)
  - Auge (Nabe), voll oder mit Kern
  - Aufdickung
  - Übergang dünn auf dick mit Länge l_1
- Fertige Fälle: L-Ecke ungünstig und verbessert, T-Stoß mit s_R = s und s_R = 0,7 · s, Flansch mit Nabe, Wand mit Rippe und Speiser. Alle Fälle sind eigene Formen, nicht aus dem Skript.
- Speiser: Lage (antippen), Durchmesser, Höhe. Knopf „Speiser vorschlagen“.
- Werkstoff: Stahlguss, Gusseisen mit Lamellengraphit (GJL), Aluminium-Gusslegierung AlSi7Mg.
- Form: Sand oder Kokille. Gießtemperatur als Überhitzung über der Liquidustemperatur.
- Schalter: Heuvers-Kreise, Modul, Erstarrungszeit je Punkt, Ampel der Regeln.

**Zu sehen**

- Der Querschnitt als Platte in 3D, die Form durchscheinend drumherum. Nach „Gießen“ wandert die Erstarrung als Farbe: flüssig, breiig, fest.
- Jede flüssige Insel, die keine Verbindung mehr zum Speiser hat, wird zum Lunker. Er erscheint als Hohlraum an der Stelle, die zuletzt fest wird. Bei gutem Speiser landet der Lunker im Speiser.
- Nach dem Guss: Karte der Erstarrungszeit je Punkt (heiße Stellen hell). So sieht auch eine Gießsimulation aus.
- Heuvers-Kreise: größter Kreis in jedem Querschnitt auf dem Weg vom tiefsten Punkt zum Speiser, mit Durchmesser d_i und k_H,i = (d_i+1 / d_i)². Ampel gegen den Mindestwert, den man einträgt (Skript: 1,0 bis 1,5 je Werkstoff [FGK 108]). Satz dazu: „Die Kreise müssen zum Speiser hin wachsen, sonst erstarrt die Mitte vor dem Speiser und schneidet ihn ab.“
- Ampeln der Regeln: s_R ≤ 0,7 · s [FGK 110]; r ≤ s/3 [FGK 114]; l_1 = (1,5 bis 2) · (s_1 + s_2) [FGK 96]; Wanddicke über dem eingetragenen Mindestwert [FGK 94].
- Daneben: Modul M = A/U je Abschnitt (Fläche durch gekühlten Umfang), Erstarrungszeit nach Chvorinov und die Zeit aus der Rechnung.
- Vergleich Sand gegen Kokille: Erstarrungszeit und daraus der Abstand der Dendritenarme bei AlSi7Mg (feineres Gefüge in der Kokille, Verweis auf Auftrag 6).

**So wird gerechnet**

1. Wärmeleitung im Querschnitt auf einem Gitter, Gussteil und Form als Zellen. Erstarrungswärme über die Enthalpie: Zwischen Liquidus und Solidus wird die Erstarrungswärme gleichmäßig frei. Bei Sand liegt der Sand direkt am Metall an. Bei der Kokille gibt es einen Wärmeübergang h zwischen Metall und Kokille. h ist der eine angepasste Faktor dieser Seite.
2. Lunker: Eine Zelle gilt als „noch speisbar“, solange sie über flüssige oder breiige Zellen (Festanteil unter einem Grenzwert, Vorschlag 0,7) mit dem Speiser verbunden ist. Wird eine flüssige Insel abgeschnitten, fehlt ihr beim Erstarren das Volumen β · V_Insel. Dieses Volumen erscheint als Lunker an der Stelle, die in der Insel zuletzt fest wird. β ist die Volumenschwindung beim Erstarren.
3. Heuvers-Kreise: Abstand jeder Metallzelle zum nächsten Rand (Abstandsfeld). Der größte Kreis an einer Stelle hat den Durchmesser 2 · Abstand. Die Kreise liegen auf der Mittellinie des Querschnitts.
4. Chvorinov als Gegenprobe: t = B · M², mit dem Exponenten 2 für Sandformen. B aus den Daten von Metall und Sand: B = (π/4) · (ρ_M · H / (T_E − T_0))² / (λ · ρ · c)_Sand. Dabei ist H = Erstarrungswärme + c_flüssig · Überhitzung, T_E die Erstarrungstemperatur, T_0 die Formtemperatur.
5. Kokille, einfache Gegenprobe: t = ρ_M · H · M / (h · (T_E − T_Kokille)).
6. Speiser-Vorschlag nach der Modulregel M_Speiser ≥ 1,2 · M_Gussteil (aus dem Gedächtnis, vor dem Einbau prüfen).
7. Dendritenarmabstand für AlSi7Mg: λ_2 = 10,4 · t^(1/3), λ_2 in µm, t in s (geprüft, siehe Zahlen).

**Zahlen**

- Quarzsand: λ = 0,628 W/(m · K), c = 1046 J/(kg · K) (geprüft: Mittelwerte 0,0015 cal/(cm · s · K) und 0,25 cal/(g · K) aus J-STAGE, umgerechnet; die Gegenproben rechnen mit dem genauen Wert 0,6276); Dichte des Formsands 1500 kg/m³ (aus dem Gedächtnis).
- AlSi7Mg (A356): Liquidus 610 °C, Solidus 570 °C, c = 900 J/(kg · K), λ = 150 W/(m · K), Dichte 2,6 g/cm³, Schwindmaß für den Modellbau 1,3 % (geprüft: makeitfrom). Erstarrungswärme 500 J/g (makeitfrom) gegen 390 kJ/kg (anderer Datensatz, Recherche 09.12.); gerechnet wird mit 430 kJ/kg. Dichte flüssig 2450 kg/m³, c flüssig 1100 J/(kg · K) (beides aus dem Gedächtnis; mit diesem c flüssig sind die Gegenproben zur Überhitzung gerechnet, Nachtrag beim Prüfen am 17.12.2026).
- Stahlguss: Dichte flüssig 7000 kg/m³, Erstarrungswärme 272 kJ/kg, Erstarrung um 1500 °C, c flüssig 800 J/(kg · K) (alles aus dem Gedächtnis).
- GJL: Dichte flüssig 6900 kg/m³, Erstarrungswärme 230 kJ/kg, eutektisch um 1150 °C, c flüssig 850 J/(kg · K) (alles aus dem Gedächtnis).
- Volumenschwindung beim Erstarren β: Aluminiumlegierungen etwa 4 bis 7 %, Stahl etwa 3 bis 4 %, GJL nahe 0 oder darunter, weil der Graphit beim Erstarren Volumen braucht (aus dem Gedächtnis, unbedingt prüfen).
- Wärmeübergang Metall–Form, Anfangswerte aus einer Empfindlichkeitsstudie: 3000 W/(m² · K) für Sand und 7000 W/(m² · K) für Kokillen aus Stahl oder Kupfer (geprüft: Nastac 2010). Mit Schlichte auf der Kokille liegt h deutlich tiefer, Messungen an A356 ohne Druck ergaben etwa 2900 W/(m² · K) (geprüft: Fardi Ilkhchy).
- Chvorinov: Exponent meist 2, nach anderer Quelle 1,5 bis 2; B in s/m² (geprüft: Wikipedia mit Askeland und Degarmo).
- Dendritenarmabstand A356: λ_2 = 10,4 · t^(1/3) (geprüft: Arbeit in journals.pan.pl).
- Aus dem Skript: Heuvers-Mindestwert 1,0 bis 1,5 [FGK 108], s_R ≤ 0,7 · s [FGK 110], r ≤ s/3 [FGK 114], Übergang [FGK 96], Mindestwand je Verfahren [FGK 94].

**Gegenproben** (geprüft: nachgerechnet)

- Chvorinov-Konstante B für Sand, ohne / mit Überhitzung:

  | Werkstoff | ohne Überhitzung | mit Überhitzung |
  |---|---|---|
  | Stahlguss | 1,32 s/mm² | 100 K: 2,21 s/mm² = 3,68 min/cm² |
  | AlSi7Mg | 2,54 s/mm² | 90 K: 3,85 s/mm² |
  | GJL | 1,57 s/mm² | 250 K: 5,82 s/mm² |

  Eine Lehrbuchaufgabe rechnet für Stahl in Sand mit 4,0 min/cm² (Recherche 08.12., Aufgabensammlung nach Groover, Quelle nicht festgehalten). Unser Wert liegt 8 % darunter. Das passt.
- Gleiches Modul, gleiche Zeit: Platte 20 mm dick, Quadratstab 40 × 40 mm und Rundstab Ø 40 mm haben alle M = 10 mm. Nach Chvorinov erstarren sie gleich schnell. Das Gitter muss das auf etwa 10 % treffen (Ecken des Quadrats erstarren etwas früher).
- AlSi7Mg-Platte 20 mm in Sand: t = 385 s, λ_2 = 76 µm. In der Kokille (Kokille 250 °C): h = 1000 → 36 s; h = 2000 → 18 s; h = 3000 → 12 s; h = 7000 → 5,1 s. λ_2 dann 34 / 27 / 24 / 18 µm. Die Kokille erstarrt also 10- bis 75-mal schneller. Vorschlag: h = 2000 als Voreinstellung, auf der Seite nennen.
- Heuvers am scharfkantigen T-Stoß, Wand s = 20 mm. Größter Kreis im Knoten: D = s + s_R² / (4 · s). s_R = 20: D = 25,00 mm, k = 1,56. s_R = 14 (0,7 · s): D = 22,45 mm, k = 1,26. s_R = 10: 21,25 mm. s_R = 6: 20,45 mm. Das Abstandsfeld muss diese Werte auf eine Zelle genau treffen. Das Skript zeigt mit Radien im Knoten größere Kreise (1,4 · s bei s_R = s [FGK 110]); auch diese Richtung muss stimmen.
- Heuvers an der L-Ecke, s = 20 mm, außen scharf: innen scharf D = 23,43 mm (k = 1,37); r = 5 mm: 25,15 mm; r = 6,67 mm (= s/3): 25,72 mm; r = 10 mm: 26,86 mm; r = 20 mm: 30,29 mm (k = 2,29). Mit Innenradius r und Außenradius r + s bleibt D = s (k = 1). Das zeigt den Satz des Skripts: Ein großer Innenradius allein macht die Ecke dicker; erst der passende Außenradius macht sie gleichmäßig.
- Speiser für die 20-mm-Platte (M = 10 mm): M_Speiser ≥ 12 mm. Zylinder mit H = D, der unten auf dem Gussteil sitzt (dort nicht gekühlt): M = D/5, also D ≥ 60 mm. Mit H = 1,5 · D: D ≥ 56 mm.
- Richtung: Ohne Speiser liegt der Lunker im T-Knoten. Mit Speiser über dem Knoten liegt er im Speiser. Mit Speiser über der dünnen Wand bleibt er im Knoten.

**Probier mal**

- Rippe so dick wie die Wand oder 0,7-mal so dick: Wo bleibt der Lunker?
- „Radien sind immer gut.“ Mach den Innenradius der L-Ecke größer als s/3 und schau auf den Kreis in der Ecke.
- Setz den Speiser auf die dünne Wand statt auf den dicken Knoten. Was passiert?
- Platte 20 mm oder Quadratstab 40 mm: Welcher ist zuerst fest? Erst schätzen, dann gießen.

**Machbarkeitsfragen**

- Rechenzeit: Mit 1-mm-Zellen und explizitem Zeitschritt braucht Aluminium in Sand etwa 100 000 Schritte für 20 000 Zellen. Das ist auf dem Handy zu langsam. Vorschlag: implizites Verfahren (zum Beispiel ADI), 2-mm-Zellen, Rechnung im Hintergrund mit Fortschrittsbalken. Dein Vorschlag?
- Bausteine statt freiem Zeichnen: Wie baut man auf dem Handy einen Querschnitt mit dem Finger? Vorschlag: Raster mit Bausteinen, Maße über Regler.
- Volumenschwindung β prüfen, besonders das Verhalten von GJL. Findest du keine Quelle, GJL vorerst nur „ohne Lunker-Rechnung, Hinweis auf Graphitausdehnung“.

**Grenzen für die Seite**

- Zweidimensionaler Schnitt eines langen Teils. Die Enden fehlen.
- Die Form ist am Anfang voll und gleich warm. Das Füllen fehlt (dafür K5).
- Lunker nur aus abgeschnittenen Restschmelzen. Gasporen, feine Mikrolunker und Einfallstellen an der Oberfläche fehlen.
- Werkstoffwerte sind Richtwerte. h an der Kokille ist angepasst.
- Heuvers-Kreise sind wie im Skript reine Geometrie. Sie ersetzen keine Wärmerechnung, deshalb stehen beide nebeneinander.

## Auftrag K2: Blech biegen – Rückfederung, Abwicklung, Biegefehler

Bezug: FGK 184–224 (Biegetheorie 189–192, Fehlerarten 194, Regeln 193–215, Zuschnitt 216–220, Winkeltoleranz 221, Checkliste 222–224). Werkzeug W2, Lernaufgabe L8.

**Ziel:** Man wickelt ein Blechteil richtig ab, hält die Rückfederung vor und erkennt die typischen Biegefehler, bevor das Teil in die Abkantpresse geht.

**Einstellbar**

- Werkstoff: DC01, DC04, AlMg3 (EN AW-5754, weich), X5CrNi18-10 (1.4301), eigene Werte für R_e und E.
- Blechdicke s_0 von 0,5 bis 6 mm, Innenradius r_i, Biegewinkel (zuerst nur 90°).
- Form: L-, U- oder Z-Profil mit Schenkellängen a, b, c als Außenmaße.
- Lage der Biegekante zur Walzrichtung: quer oder längs.
- Loch mit Abstand x zur Biegung, Stufe mit Höhe y.
- Modus „Werkzeug“: Man gibt das gewünschte Teil vor (r_i,2, α_2) und bekommt Werkzeugradius r_i,1 und Biegewinkel α_1 am Werkzeug.
- Feld „k_R aus deiner Tabelle“, Feld „v aus deiner Tabelle“, Feld „c aus deiner Tabelle“.

**Zu sehen**

- Abkantpresse in 3D: Stempel fährt in die Matrize, das Blech biegt bis α_1, der Stempel fährt hoch, das Blech federt auf α_2 auf. Der Unterschied ist als Winkel eingezeichnet.
- Schnitt durch die Biegezone: innen gestaucht, außen gedehnt, die neutrale Faser zur Innenseite verschoben, elastischer Kern in der Mitte. Je größer r_i/s_0, desto größer der elastische Kern und desto mehr Rückfederung.
- Abwicklung mit Biegelinien, Zuschnittlänge L und dem Rechenweg L = a + b + c − n · v.
- Ampeln mit Satz und Grund:
  - Riss außen: r_i < r_i,min = c · s_0; längs zur Walzrichtung etwa 0,5 · s_0 mehr [FGK 195–196].
  - Loch verzieht sich: x < r_i + 1,5 · s_0 [FGK 213].
  - Stufe zu niedrig: y < 1,2 · s_0 [FGK 205].
  - Schenkel zu kurz zum Auflegen: b < etwa 4 · r_i [FGK 206].
  - Absatz direkt an der Biegekante: Riss an den Ecken [FGK 198].
  - Hinweis Biegewulst bei dicken Blechen und kleinen Radien [FGK 215].

**So wird gerechnet**

- Rückfederung nach dem Modell „elastisch, dann ideal plastisch“ (Formel bei MIT OCW 2.008, geprüft):
  r_i,1 / r_i,2 = 4 · x³ − 3 · x + 1 mit x = r_i,1 · R_e / (E · s_0).
  Darin ist r_i,1 der Radius am Werkzeug (vor der Rückfederung) und r_i,2 der Radius am Werkstück. Für einen gewünschten r_i,2 wird r_i,1 durch Intervallhalbierung gesucht.
- Daraus wie im Skript: k_R = α_2 / α_1 = (r_i,1 + s_0/2) / (r_i,2 + s_0/2) [FGK 201]. Trägt man k_R aus der Tabelle ein, rechnet die Seite damit und zeigt den Modellwert daneben.
- Ausgleichswert für 90° nach DIN 6935: v = 2 · (r_i + s_0) − π/2 · (r_i + k · s_0/2) mit k = 0,65 + 0,5 · lg(r_i / s_0) für r_i/s_0 ≤ 5, sonst k = 1. Die Formel ist aus dem Gedächtnis, aber gegen alle 80 Werte der Tabelle im Skript nachgerechnet [FGK 219]: größte Abweichung 0,06 mm, also nur Rundung (geprüft: nachgerechnet).
- Andere Winkel als 90°: nur als Erweiterung über die Länge der neutralen Faser im Bogen, π · (180° − β)/180° · (r_i + k · s_0/2) mit dem Öffnungswinkel β (aus dem Gedächtnis). Erst einbauen, wenn die Formel an der Norm geprüft ist.
- r_i,min = c · s_0 mit c aus dem Feld. Voreinstellung: Beispielwert 0,6 für Stahlblech quer zur Walzrichtung [FGK 196], als Beispiel gekennzeichnet.

**Zahlen**

- DC01: R_e höchstens 280 MPa, R_m 270 bis 410 MPa (geprüft: Datenblatt thyssenkrupp). Der Höchstwert 280 MPa gilt nur 8 Tage nach Bereitstellung; für die Konstruktion darf man mindestens 140 MPa annehmen (geprüft: thyssenkrupp, SSAB).
- DC04: R_e höchstens 210 MPa, R_m 270 bis 350 MPa (geprüft: thyssenkrupp).
- EN AW-5754 O/H111: R_p0,2 mindestens 80 MPa, R_m 190 bis 240 MPa, E = 70 GPa (geprüft: Datenblätter Gleich und Wieland).
- X5CrNi18-10: R_p0,2 etwa 230 bis 300 MPa, E = 200 GPa (aus dem Gedächtnis). Stahl allgemein E = 210 GPa (aus dem Gedächtnis).
- Aus dem Skript: k_R = 0,96 für DC01 bei r_i,2/s_0 = 10 [FGK 202]; v = 4,5 mm für r_i = 4 mm, s_0 = 2 mm [FGK 219]; c = 0,6 Stahlblech [FGK 196].

**Gegenproben** (geprüft: nachgerechnet)

- Rückfederung mit dem Modell, r_i,2 = 20 mm, s_0 = 2 mm:

  | Werkstoff | R_e in MPa | E in GPa | r_i,1 in mm | k_R | α_1 für 90° |
  |---|---|---|---|---|---|
  | DC01 | 200 | 210 | 19,44 | 0,974 | 92,4° |
  | DC01 | 280 | 210 | – | 0,963 | – |
  | DC04 | 170 | 210 | – | 0,977 | – |
  | AlMg3 | 100 | 70 | – | 0,961 | – |
  | 1.4301 | 300 | 200 | – | 0,959 | – |

  Die Tabelle im Skript gibt für DC01 bei r_i,2/s_0 = 10 den Wert 0,96. Mit R_e = 280 MPa trifft das Modell ihn (0,963), mit 200 MPa federt es zu wenig zurück (0,974). Grund: Das Modell kennt keine Verfestigung. Auf der Seite so sagen. k_R liegt damit innerhalb 1,5 %, der Rückfederungswinkel selbst kann aber um ein Drittel abweichen.
- Richtung: Aluminium federt bei gleicher Streckgrenze stärker zurück als Stahl, weil sein E-Modul kleiner ist. Dickeres Blech bei gleichem Radius federt weniger zurück.
- Eigenes Beispiel Werkzeug mit dem Tabellenwert k_R = 0,96 [FGK 202]: r_i,2 = 20 mm, s_0 = 2 mm, α_2 = 90° → r_i,1 = 19,16 mm, α_1 = 93,75°.
- v nach der Formel (r_i; s_0 in mm): (4; 2) 4,46; (2; 2) 3,84; (10; 2) 6,72; (1; 1) 1,92; (6; 3) 6,69.
- Z-Profil a = 30, b = 40, c = 20 mm, s_0 = 2 mm, r_i = 4 mm, n = 2: L = 90 − 2 · 4,46 = 81,08 mm (mit dem Tabellenwert 4,5 mm: 81,0 mm). Gegenprobe über die neutrale Faser: k = 0,80, gerade Stücke 24 + 28 + 14 = 66 mm, zwei Bögen je 7,54 mm, zusammen 81,08 mm.
- Regeln bei s_0 = 2 mm, r_i = 4 mm: x ≥ 7 mm, y_min = 2,4 mm, b_min ≈ 16 mm. Stahlblech mit c = 0,6: r_i,min quer 1,2 mm, längs 2,2 mm.

**Probier mal**

- Aluminium oder Stahl mit gleicher Streckgrenze: Welches federt mehr zurück? Erst schätzen.
- Gleicher Radius, doppelt so dickes Blech: mehr oder weniger Rückfederung?
- Setz ein Loch 5 mm neben die Biegung eines 2-mm-Blechs mit r_i = 4 mm. Was passiert beim Biegen, und wie weit muss es weg?
- Leg die Biegekante längs zur Walzrichtung. Was sagt die Ampel bei gleichem Radius?

**Machbarkeitsfragen**

- Das Biegen in 3D als Bewegung der Form (geometrisch), nicht als Spannungsrechnung im ganzen Blech. Reicht das?
- Abwicklung als maßstäbliche Zeichnung mit Maßen: lesbar auf dem Handy?
- Soll die Seite auch die Winkeltoleranz nach DIN 6935 zeigen? Nur als Hinweis ohne Tabellenwerte.

**Grenzen für die Seite**

- Rückfederung nach einem einfachen Modell ohne Verfestigung und ohne Richtungsabhängigkeit des Blechs. In der Klausur zählt der k_R-Wert aus der Tabelle.
- v-Formel nur für 90° geprüft.
- Biegewulst und Querwölbung nur als Hinweis.
- Freies Biegen in der Matrize ist vereinfacht. Prägen und Gesenkbiegen verändern die Rückfederung.

## Auftrag K3: 3D-Druck (FDM) – Ausrichtung, Überhänge, Schichten, Last

Bezug: FGK 151–183 (Materialextrusion, Checkliste 182–183), UF 55–93 (Überblick), GV 3–18, EN 5–40, Projektaufgabe Halter [HE Bl. 1–4]. Werkzeug W4, Lernaufgabe L6.

**Ziel:** Man versteht, wie die Lage auf dem Druckbett Stützen, Festigkeit, Oberfläche und Druckzeit bestimmt, und findet für ein Teil die beste Lage.

**Einstellbar**

- Bauteil aus einer Bibliothek eigener Formen: Winkelhalter, Haken, Bogen mit Brücke, Platte mit waagrechter Bohrung (rund oder als Tropfen), Probekörper mit Überhangtreppe, vereinfachter Halter nach dem eigenen Entwurf des Nutzers (ohne die Maße der Aufgabenzeichnung).
- Drehen um zwei Achsen in 15°-Schritten, Knopf „auf Fläche legen“.
- Lastpfeil: Richtung und Betrag.
- Düse D: 0,25 / 0,4 / 0,6 mm. Schichthöhe h im Bereich 20 bis 75 % von D [FGK 177].
- Füllung (Infill) in % und Muster (nur Anzeige und Materialmenge), Zahl der Wandlinien.
- Grenzwerte des eigenen Druckers: Grenzwinkel (Voreinstellung 45° gegen die Waagerechte), Brücke (10 mm), Auskragung (3 mm) [FGK 162–165].
- Werkstoff: PLA, PETG, eigener Wert für die Festigkeit quer zu den Schichten.
- Erweiterung: Verfahren SLA, SLS, MJF, SLM mit ihren Stützregeln [EN 26–37].

**Zu sehen**

- Druckbett in 3D. Nach „Drucken“ wächst das Teil Schicht für Schicht (Schnittebene wandert nach oben).
- Flächen gefärbt: grün in Ordnung, gelb knapp, rot zu flacher Überhang. Zu lange Brücken und Auskragungen rot, Stützen als dünne Säulen.
- Treppenstufen an schrägen Flächen, überhöht dargestellt, mit der Stufenhöhe als Zahl.
- Lastpfeil mit Ampel: Last in der Schichtebene grün, quer zu den Schichten rot. Satz: „Die Schichten haften schwächer aneinander, als der Strang in sich hält.“ [FGK 158, 167]
- Kennzahlen: Bauhöhe, Zahl der Schichten n = H/h, Druckzeit, Material in g, Stützvolumen.

**So wird gerechnet**

- Überhang je Dreieck des Netzes: Normalenvektor n. Eine nach unten zeigende Fläche mit dem Winkel θ gegen die Waagerechte hat n_z = −cos θ. Rot, wenn θ kleiner als der Grenzwinkel ist, also n_z < −cos(Grenzwinkel). Typischer Fehler, den die Seite erklärt: den Winkel gegen die Senkrechte messen.
- Brücken und Auskragungen: nur an den Bibliotheksteilen, deren Brücken als Merkmal mit Länge hinterlegt sind. Ein freies Dreiecksnetz wird hier nicht untersucht.
- Stufenhöhe an einer Fläche mit dem Winkel α gegen die Waagerechte: c = h · cos α (eigene Ableitung; Grundidee in der Literatur zum adaptiven Schneiden, z. B. arXiv 1705.03811).
- Druckzeit: gedrucktes Volumen (Wände, Füllung, Stützen) durch Strangquerschnitt (Breite etwa 1,1 · D, aus dem Gedächtnis, mal h) ergibt die Weglänge; Weglänge durch mittlere Geschwindigkeit ergibt die Zeit. So gilt t ~ 1/h von selbst. Die mittlere Geschwindigkeit ist der eine angepasste Faktor. Auf der Seite nennen.
- Material: m = ρ · gedrucktes Volumen.
- Tragfähigkeit relativ zur Lage: f(φ) = cos²φ + k_Z · sin²φ, φ Winkel zwischen Last und Schichtebene, k_Z = Festigkeit quer zu den Schichten durch Festigkeit in der Ebene. Das ist eine eigene, einfache Annahme und so auf der Seite zu nennen.

**Zahlen**

- Aus dem Skript: Überhang ≥ 45° gegen die Waagerechte, Brücke ≤ 10 mm, Auskragung ≤ 3 mm [FGK 162–165]; Schicht 50 bis 400 µm bzw. 20 bis 75 % von D [FGK 177]; Füllung 20 / 50 / 75 % je nach Belastung [FGK 168]; Loch ≥ 2 mm [FGK 170]; Spalt ≥ 0,5 mm, Pin ≥ 3 mm [FGK 172]; Wand ≥ 0,8 mm [FGK 174]. Andere Grenzwerte im Versuchsdrucker der englischen Folien [EN 20], deshalb einstellbar.
- Testreihe im Skript mit D = 0,4 mm und drei Schichthöhen [FGK 177]; sie folgt t ~ 1/h auf wenige Prozent (die Zeiten stehen nur in der Unterlage).
- PETG, Zugfestigkeit stehend (Z) gegen liegend (XY), Datenblätter Polymaker (geprüft): PolyLite PETG 42,8 / 50,8 MPa (Verhältnis 0,84), ältere Fassung 13,4 / 31,9 MPa (0,42), PolyMax PETG 29,4 / 37,9 MPa (0,78). Das Verhältnis hängt also stark von Sorte und Einstellung ab.
- Prusament PETG V0 (flammgeschützt): Dichte 1,27 g/cm³, Haftung zwischen den Schichten 16,4 MPa (geprüft: Datenblatt Prusa Polymers). PLA Dichte 1,24 g/cm³ (aus dem Gedächtnis).

**Gegenproben** (geprüft: nachgerechnet)

- Druckzeit mit t ~ 1/h aus 40 min bei 0,2 mm (eigene Zahl): 0,15 mm → 53,3 min; 0,28 mm → 28,6 min. Die Testreihe im Skript liegt höchstens etwa 3 % neben solchen Vorhersagen [FGK 177].
- Stufenhöhe bei h = 0,2 mm: α = 10° → 0,197 mm; 30° → 0,173; 45° → 0,141; 60° → 0,100; 80° → 0,035 mm. Senkrechte Wände haben keine Stufen.
- Überhang: Fläche 30° gegen die Waagerechte → n_z = −0,866, rot; 45° → −0,707, genau an der Grenze; 60° → −0,500, grün.
- Tragfähigkeit relativ: Last quer zu den Schichten (φ = 90°) mit k_Z = 0,42 → 0,42; mit 0,84 → 0,84. Bei φ = 45°: 0,71 bzw. 0,92 (beim Prüfen am 17.12.2026 berichtigt, vorher 0,70).
- Halter nach dem eigenen Entwurf: Brücke knapp unter 10 mm → grün; Kraft in der Schichtebene → grün [HE Bl. 3]. Kennzahlen mit eigenen Zahlen: Bauhöhe 36 mm, h = 0,2 mm → 180 Schichten; 50 cm³ voll gedrucktes PETG wiegen 63,5 g (1,27 g/cm³); mit 4 Wandlinien und 40 % Füllung deutlich weniger.

**Probier mal**

- Leg den Haken so aufs Bett, dass er keine Stütze braucht. Hält er dann die Last noch?
- Halbiere die Schichthöhe. Wie viel länger dauert der Druck, wie viel glatter wird die Schräge?
- Waagrechte Bohrung rund oder als Tropfen mit Spitze oben: Was ändert sich?
- Dein Halter: Liegt die Kraft in der Schichtebene? Dreh ihn um 90° und vergleiche.

**Machbarkeitsfragen**

- Eigene STL-Dateien laden: jetzt oder später? Vorschlag: später, weil Brücken an freien Netzen schwer zu finden sind.
- Schicht-für-Schicht-Wachsen mit einer Schnittebene ist billig. Reicht das statt echter Druckbahnen?
- Die mittlere Druckgeschwindigkeit an einem echten Slicer-Ergebnis anpassen? Der Nutzer könnte den eigenen Halter in einem Slicer schneiden und die Zeit nennen.

**Grenzen für die Seite**

- Grenzwerte hängen vom Drucker, vom Werkstoff und von den Einstellungen ab. Das Skript sagt selbst, dass man sie mit Probekörpern ermittelt [EN 5–20].
- Festigkeit nur als Richtwert und als einfache Annahme über den Winkel.
- Verzug, Elefantenfuß und Schrumpfung nur als Hinweis.
- Druckzeit ist eine Schätzung mit einem angepassten Faktor.

## Auftrag K4: Schwindung, Spannungsgitter und Modellmaß

Bezug: FGK 102 (Schwindung flüssig, beim Erstarren, fest), FGK 119–124 (Spannungen, Risse, Gegenmaßnahmen), UF 24–27 (Modellzugaben, Schwindmaß, Modellaufriss). Werkzeug W3, Lernaufgaben L4 und L5.

**Ziel:** Man sieht, warum dicke und dünne Querschnitte nebeneinander Eigenspannungen, Verzug und Warmrisse erzeugen, und warum das Modell größer sein muss als das Gussteil.

**Einstellbar**

- Teil A, Spannungsgitter: drei parallele Stäbe zwischen zwei steifen Querbalken. Dicke der beiden Außenstäbe und des Mittelstabs getrennt. Werkstoff: Stahlguss, GJL, AlSi7Mg. Form starr oder nachgiebig (Sand oder Kern gibt etwas nach).
- Teil B, Modellmaß: Gussmaß L_G, Schwindmaß S in % (Feld „Wert aus deiner Tabelle“, Beispiele aus dem Skript: GJL 1,0 %, Stahlguss 2,0 % [UF 27]).

**Zu sehen**

- Teil A: Das Gitter glüht und kühlt ab. Die Stäbe färben sich nach ihrer Spannung (Zug und Druck verschieden). Verzug überhöht. Überschreitet die Zugspannung im heißen, schwachen Stab dessen Festigkeit, reißt er (Warmriss).
- Zwei Kurven über der Zeit: Temperatur und Spannung je Stab.
- Endzustand mit Satz: „Der dicke Stab kühlt zuletzt ab. Er will sich dann noch zusammenziehen, die dünnen Stäbe sind aber schon kalt und steif. Er bleibt deshalb unter Zug, die dünnen Stäbe unter Druck.“
- Teil B: Gussteil und Modell nebeneinander, das Modell um S größer, mit Schwindmaßstab.

**So wird gerechnet**

- Temperatur je Stab: Abkühlung als ein Körper je Stab (Wärmeinhalt mit Erstarrungswärme, Abgabe über den Umfang mit einem wirksamen Wärmeübergang). Der Wärmeübergang ist der eine angepasste Faktor, so gewählt, dass die Erstarrungszeit eines Stabs zu Chvorinov (K1) passt.
- Mechanik: Alle Stäbe haben dieselbe Länge (Querbalken steif). Je Stab gilt σ_i = E(T_i) · (ε − α · (T_i − T_ref) − ε_pl,i). Das Gleichgewicht verlangt Σ σ_i · A_i = 0. Elastisch-ideal-plastisch mit einer Streckgrenze, die mit der Temperatur sinkt. Über der Solidustemperatur trägt ein Stab nichts.
- Warmriss: Zugspannung über einer Grenze im Bereich knapp unter Solidus (Wert angepasst, so auf der Seite sagen).
- Modellmaß: L_M = L_G · (1 + S/100) (aus dem Gedächtnis). Manche Bücher rechnen L_M = L_G / (1 − S/100); der Unterschied wird gezeigt.

**Zahlen**

- Schwindmaß aus dem Skript: GJL 1,0 %, Stahlguss 2,0 % [UF 27]. AlSi7Mg 1,3 % (geprüft: makeitfrom).
- Mittlere Wärmedehnung: Stahl etwa 15 · 10⁻⁶ 1/K, GJL etwa 11 · 10⁻⁶ 1/K (beides aus dem Gedächtnis); AlSi7Mg 21 · 10⁻⁶ 1/K (geprüft: makeitfrom).
- Abfall der Streckgrenze von Stahl mit der Temperatur: Werte aus Auftrag 12 (400 °C 1,00; 500 °C 0,78; 600 °C 0,47; 700 °C 0,23, aus dem Gedächtnis), darüber 800 °C 0,11; 900 °C 0,06; 1000 °C 0,04; 1100 °C 0,02 (aus dem Gedächtnis, nach Eurocode 3 Teil 1-2 prüfen). E-Modul sinkt ebenfalls; Werte aus derselben Quelle.

**Gegenproben** (geprüft: nachgerechnet)

- Gleich dicke Stäbe: keine Spannung, kein Verzug.
- Zwei gleiche Stäbe, einer 100 K wärmer, rein elastisch, Stahl: σ = ± E · α · ΔT / 2 = ± 157,5 MPa.
- Drei Stäbe, Mittelstab mit vierfacher Fläche und 100 K wärmer, elastisch: Mittelstab −105 MPa (Druck), Außenstäbe +210 MPa (Zug), Σ σ · A = 0. Während der Abkühlung ist also zuerst der dünne Stab auf Zug. Erst durch das Fließen des heißen, weichen Mittelstabs dreht sich das Vorzeichen bis zum Ende um. Am Ende muss der dicke Stab unter Zug stehen.
- Wärmedehnung von Erstarrung bis Raumtemperatur gegen das Schwindmaß: Stahl 15 · 10⁻⁶ · 1460 K = 2,19 % (Skript 2,0 %); AlSi7Mg 21 · 10⁻⁶ · 550 K = 1,16 % (1,3 %); GJL 11 · 10⁻⁶ · 1130 K = 1,24 % (Skript 1,0 %). Bei GJL ist das Schwindmaß kleiner, weil sich Graphit ausscheidet und Platz braucht.
- Modellmaß für 200 mm: GJL 202,00 mm (andere Formel 202,02 mm), Stahlguss 204,00 mm (204,08 mm).

**Probier mal**

- Welcher Stab steht am Ende unter Zug, der dicke oder die dünnen? Erst schätzen.
- Mach den Mittelstab so dünn wie die Außenstäbe. Was bleibt von den Spannungen?
- Starre oder nachgiebige Form: Wann reißt der Stab?
- Warum glüht man solche Gussteile spannungsarm? (Verweis auf Auftrag 12)

**Machbarkeitsfragen**

- Teil A und Teil B auf einer Seite oder Teil B nur im Werkzeug W3? Vorschlag: Teil B als kleine Karte hier und ausführlich in W3.
- Verzug sichtbar machen: Gitter mit ungleichen Außenstäben, dann biegt sich der Querbalken. Dafür braucht es ein Biegemoment. Lohnt das?

**Grenzen für die Seite**

- Stäbe als eindimensionale Körper, Querbalken steif.
- Werkstoffwerte über der Temperatur sind Richtwerte, die Rissgrenze ist angepasst.
- Kriechen bei hoher Temperatur fehlt.
- Das Schwindmaß im Modellbau ist ein Erfahrungswert und hängt auch von der Form des Teils ab.

## Auftrag K5: Form füllen – Eingusssystem und Gießverfahren

Bezug: FGK 89–100 (Füllen: Eingusssystem druckbeaufschlagt oder nicht, von unten füllen, Mindestwand, Übergänge, Speiser), UF 19–54 (Sandguss, Kokille, Niederdruck, Druckguss). Lernaufgaben L3 und L4.

**Ziel:** Man sieht, wie das Verhältnis der Querschnitte A_Fallrohr : A_Lauf : ΣA_Anschnitte bestimmt, wo das System gedrosselt wird und wie schnell die Schmelze in die Form schießt. Dazu der Vergleich Schwerkraftguss, Niederdruckguss und Druckguss.

**Einstellbar**

- Gießhöhe h (Metallstand über der engsten Stelle).
- Querschnittsverhältnis mit Schnellwahl: 1 : 4 : 4 und 1 : 2 : 2 (nicht druckbeaufschlagt), 2 : 1 : 1 (druckbeaufschlagt), eigene Werte.
- Anschnitt oben (fallend) oder unten (steigend).
- Werkstoff: Aluminium, Gusseisen, Stahl.
- Verfahren: Sand, Kokille, Niederdruck (Druck in bar), Druckguss (Kolbendurchmesser und -geschwindigkeit).

**Zu sehen**

- Form im Schnitt in 3D: Eingusstrichter, Fallrohr, Lauf, Anschnitte, Formhohlraum. Die Schmelze fließt als Füllstand mit Teilchen an der Oberfläche.
- Die engste Stelle ist markiert („hier wird gedrosselt“). An jedem Querschnitt die Geschwindigkeit.
- Am Anschnitt eine Ampel gegen die kritische Geschwindigkeit. Darüber spritzt die Schmelze, die Oxidhaut wird eingefaltet (Bild: Schmelze springt in die Form).
- Füllzeit, fallend und steigend im Vergleich.
- Niederdruck: Steighöhe aus dem Druck. Druckguss: Kolben, Anschnittgeschwindigkeit, Füllzeit in Millisekunden.

**So wird gerechnet**

- Die engste Stelle bekommt die Geschwindigkeit v = √(2 · g · h). Durchfluss Q = μ · A_eng · v mit dem Ausflussbeiwert μ (Vorschlag 0,8, aus dem Gedächtnis). Alle anderen Querschnitte: v_i = Q / A_i.
- Füllzeit fallend (Anschnitt oben, Höhe bleibt): t = V / (μ · A_eng · √(2 · g · h)).
- Füllzeit steigend (Anschnitt unten, die Schmelze in der Form drückt gegen): t = A_Form / (μ · A_eng · √(2 · g)) · 2 · (√h_0 − √(h_0 − H)), mit Formfläche A_Form, Anfangshöhe h_0 und Füllhöhe H.
- Niederdruck: Steighöhe h = p / (ρ · g).
- Druckguss: Anschnittgeschwindigkeit = Kolbenfläche · Kolbengeschwindigkeit / Anschnittfläche.
- Keine Strömungsrechnung. Das Bild ist eine Füllstands-Animation.

**Zahlen**

- Kritische Geschwindigkeit am Anschnitt für Aluminium etwa 0,5 m/s; darüber wird die Oxidhaut eingefaltet (geprüft: Arbeiten der Universität Birmingham, z. B. Dai u. a., Lai u. a.).
- Verhältnis 1 : 4 : 4 als gute Wahl für Aluminium (geprüft: Machinery's Handbook, 31. Auflage). 2 : 1 : 1 und 1 : 2 : 1 als druckbeaufschlagt (geprüft: Wassermodell-Versuch, siehe Quellen); 1 : 2 : 2 als nicht druckbeaufschlagt (Lehrfolien, geringe Güte). Für Eisenwerkstoffe am Anschnitt unter etwa 1 m/s (Recherche 08.12., Quelle von geringer Güte, als Richtwert kennzeichnen).
- Aus den Unterlagen: Niederdruck 0,2 bis 0,4 bar [UF 48]; Druckguss etwa 100 m/s und 400 bis 800 bar (beides aus der Mitschrift [UF 49 hs, UF 50 hs]). Druckbeaufschlagt heißt im Skript A_Fallrohr > A_Lauf > ΣA_Anschnitte [FGK 91].

**Gegenproben** (geprüft: nachgerechnet)

- h = 0,2 m: an der engsten Stelle 1,98 m/s. Ohne Ausflussbeiwert (μ = 1, also Höchstwerte): bei 1 : 4 : 4 am Anschnitt 0,50 m/s (genau an der Grenze für Aluminium), bei 1 : 2 : 2 0,99 m/s, bei 2 : 1 : 1 sind die Anschnitte die engste Stelle und bekommen 1,98 m/s, das Fallrohr nur 0,99 m/s. Mit μ = 0,8 nach der Rechenregel oben (v_i = Q / A_i) sind die Werte hinter der engsten Stelle um 20 % kleiner: bei 1 : 4 : 4 am Anschnitt 0,40 m/s, bei 1 : 2 : 2 0,79 m/s (beim Prüfen am 17.12.2026 ergänzt).
- Gießhöhe: h = 0,1 m → 1,40 m/s; 0,3 m → 2,43 m/s; 0,4 m → 2,80 m/s; 0,8 m → 3,96 m/s. Doppelte Höhe gibt nur √2-fache Geschwindigkeit.
- Füllzeit mit A_Form = 0,01 m², A_eng = 1 cm², μ = 0,8, h_0 = 0,3 m, H = 0,1 m: fallend 5,15 s, steigend 5,67 s (Formel und Schritt-für-Schritt-Rechnung stimmen überein). Steigend dauert es etwa 10 % länger, dafür fließt die Schmelze ruhig.
- Niederdruck, Aluminium (2450 kg/m³): 0,2 bar → 0,83 m; 0,3 bar → 1,25 m; 0,4 bar → 1,66 m Steighöhe.
- Druckguss: Kolben Ø 60 mm mit 3 m/s, Anschnitt 60 mm² → 141 m/s am Anschnitt.

**Probier mal**

- Druckbeaufschlagtes System für Aluminium: Was zeigt die Ampel? Warum nimmt man es trotzdem für Gusseisen?
- Gieß von oben statt von unten. Was gewinnst du an Zeit, was verlierst du?
- Doppelte Gießhöhe, doppelte Geschwindigkeit?
- Warum braucht Druckguss eine Stahlform, die sehr teuer ist?

**Machbarkeitsfragen**

- Füllstands-Animation statt Strömung: Reicht das für den Zweck? Spritzen nur als Bild, wenn die Ampel rot ist.
- Kaltlauf (die Schmelze erstarrt vor dem Ende) als Warnung über eine einfache Fließlänge? Nur mit Quelle.

**Grenzen für die Seite**

- Keine Strömungsrechnung. Reibung steckt nur im Ausflussbeiwert μ.
- Abkühlung beim Füllen fehlt.
- Die kritische Geschwindigkeit ist ein Erfahrungswert aus Versuchen, vor allem für Aluminium.

## Auftrag K6: Pulvermetallurgie – Pressen und Sintern

Bezug: UF 94–101 (Einsatz, Grenzen, Pulverherstellung, Pressen, Sintern). Die Unterlagen brechen nach dem Sintern ab, viele Lücken sind leer. Lernaufgabe L7.

**Ziel:** Man sieht, warum ein gepresstes Teil nicht überall gleich dicht ist, warum man von zwei Seiten presst, und wie Sintern das Teil fest macht und schrumpfen lässt.

**Einstellbar**

- Pressdruck, einseitig oder zweiseitig pressen.
- Höhe zu Durchmesser H/D des Teils (Zylinder oder Buchse).
- Reibung an der Matrizenwand: mit oder ohne Gleitmittel.
- Sintertemperatur und -zeit. Anzeige in °C und K nebeneinander.

**Zu sehen**

- Matrize mit Ober- und Unterstempel in 3D. Pulverkörner werden zusammengeschoben. Die Dichte erscheint als Farbe über der Höhe: einseitig oben dicht, unten weniger; zweiseitig die dünnste Stelle in der Mitte.
- Grünling wird ausgestoßen.
- Ofen mit Temperaturverlauf: Stufe 1 etwa 500 °C, das Gleitmittel brennt aus; Stufe 2 Sintern [UF 101].
- Zwei Körner im Bild: Zwischen ihnen wächst ein Sinterhals, die Poren werden runder und kleiner. Das Teil schrumpft sichtbar.
- Faustregel des Skripts mit beiden Rechenwegen: T_Sinter ≈ 0,75 · T_Schmelz, einmal in °C, einmal in K gerechnet, dazu der Praxiswert.

**So wird gerechnet**

- Druck über der Höhe nach Janssen (Wandreibung): p(z) = p_0 · exp(−4 · μ · K · z / D), mit Reibwert μ, Verhältnis K von Quer- zu Axialdruck und Abstand z vom Stempel. Zweiseitig: von beiden Seiten, die Mitte bekommt am wenigsten.
- Dichte aus dem Druck nach Heckel: ln(1 / (1 − ρ_rel)) = K_H · p + A. Die beiden Werte K_H und A sind an zwei Stützpunkte angepasst. So auf der Seite sagen.
- Schwindung beim Sintern aus der Dichte (gleich in alle Richtungen): lineare Schwindung = 1 − (ρ_grün / ρ_gesintert)^(1/3).
- Sinterhals nur als Bild, das mit Zeit und Temperatur wächst (Arrhenius, Werte angepasst).

**Zahlen**

- Sintern von Eisen-Teilen in Durchlauföfen üblich bei 1120 °C (geprüft: Arbeit der TU Wien in BHM 2024). Schmelztemperatur Eisen 1538 °C (aus dem Gedächtnis).
- Wandreibung mit Gleitmittel μ ≈ 0,1 bis 0,15, ohne deutlich mehr; K ≈ 0,4 (aus dem Gedächtnis). Dass Wandreibung die Dichte vom Stempel weg senkt, ist geprüft (Michrafy u. a.); dass zweiseitiges Pressen besser verdichtet ebenfalls (arXiv 1404.7423).
- Gründichte von Eisenpulver mit Gleitmittel: etwa 6,7 g/cm³ bei 400 MPa und 7,05 g/cm³ bei 600 MPa; Dichte von reinem Eisen 7,87 g/cm³ (aus dem Gedächtnis, an einem Pulverdatenblatt prüfen).
- Aus dem Skript: Stufe 1 etwa 500 °C, T_Sinter ≈ 0,75 · T_Schmelz ohne Einheit [UF 101]; Einsatz etwa 1 bis 2500 g, Großserie ab etwa 5000 Stück [UF 95 hs].

**Gegenproben** (geprüft: nachgerechnet)

- Faustregel für Eisen: in °C gerechnet 1153,5 °C, in K gerechnet 1085 °C. Der Praxiswert 1120 °C liegt dazwischen. Die Seite zeigt beide Wege und sagt, dass Faustregeln dieser Art üblich in Kelvin gelten (aus dem Gedächtnis) und die Vorlesung das klären muss (Frage 7 in der Übersicht).
- Janssen mit μ = 0,15, K = 0,4, D = 20 mm: einseitig unten bei H = 10 mm 0,887 · p_0, bei H = 20 mm 0,787 · p_0, bei H = 40 mm 0,619 · p_0. Zweiseitig in der Mitte 0,942 / 0,887 / 0,787 · p_0. Zweiseitig pressen wirkt also wie ein halb so hohes Teil.
- Heckel an 6,7 g/cm³ (400 MPa) und 7,05 g/cm³ (600 MPa) angepasst: 200 MPa → 6,20; 800 MPa → 7,30 g/cm³. Einseitig, H = D = 20 mm, p_0 = 600 MPa: unten nur 472 MPa und 6,84 g/cm³.
- Schwindung: 6,8 → 7,0 g/cm³ ergibt 0,96 % linear; 6,6 → 6,9 g/cm³ ergibt 1,47 %.

**Probier mal**

- Press ein hohes Teil (H/D = 2) von einer Seite. Wo ist es am wenigsten dicht?
- Lass das Gleitmittel weg. Was ändert sich unten im Teil?
- Rechne die Sintertemperatur für Eisen einmal in °C und einmal in K. Welcher Wert liegt näher an 1120 °C?
- Warum macht man Gleitlager aus Sintermetall, obwohl dichte Teile schwer herzustellen sind?

**Machbarkeitsfragen**

- Die Unterlagen sind hier dünn (leere Lücken UF 95–101). Lohnt sich der Auftrag vor den fehlenden Kapiteln? Vorschlag: erst bauen, wenn der Nutzer den Rest der Pulvermetallurgie hat, oder als kleine Seite ohne 3D-Körner.
- Gründichte-Werte für Eisenpulver mit Quelle finden.

**Grenzen für die Seite**

- Janssen gibt nur Mittelwerte je Höhe; der Rand am Stempel ist dichter als die Mitte.
- Pressen und Sintern stark vereinfacht, Werte angepasst.
- Nur einfache Formen ohne Absätze.
- Kalibrieren, Tränken und Nachbehandeln fehlen, weil sie in den Unterlagen fehlen.

---

## Später, wenn die Unterlagen da sind

Diese Ideen haben heute keinen Bezug zum Skript (FGK Kap. 5 und 6 und die LV-Kapitel Umformen, Trennen, Fügen fehlen). Sie werden erst ausgearbeitet, wenn der Nutzer die Kapitel schickt.

- Spanbildung und Schnittkraft beim Drehen und Fräsen (Kienzle). Die Formeln stehen schon im Werkzeug W8.
- Schweißen mit Wärmeeinflusszone und Verzug.
- Maßketten und Passungen mit zufällig gefertigten Teilen (Werkzeug W7 als Grundlage).
- Tiefziehen und Spritzgießen.

## Quellen (am 08. und 09.12.2026 gelesen)

- Wärmeleitfähigkeit und spezifische Wärme von Sandformen (Japan Foundrymen's Society): https://www.jstage.jst.go.jp/article/imono/49/12/49_747/_article
- A356 (AlSi7Mg): Liquidus, Solidus, Schwindmaß, Wärmedaten: https://makeitfrom.com/material-properties/A356.0-T51-Cast-Aluminum und https://www.makeitfrom.com/material-properties/A356.0-F-Cast-Aluminum
- Wärmeübergang Metall–Form, Nastac 2010: https://ui.adsabs.harvard.edu/abs/2010MMTB...41..151N
- Wärmeübergang A356 an der Kokille: https://ee.iust.ac.ir/ijmse/article-1-413-en.pdf
- Dendritenarmabstand A356: https://journals.pan.pl//Content/85767/PDF/10172%20Volume%2056%20Issue3-13%20paper.pdf
- Chvorinov-Regel: https://en.wikipedia.org/wiki/Chvorinov%27s_rule
- Rückfederung, Formel und Aufgabe: https://ocw.mit.edu/courses/2-008-design-and-manufacturing-ii-spring-2004/4c25fa18116b92aa429b85a4a188e92f_hmewrk_05_sol.pdf
- DC01 bis DC07: https://d2zo35mdb530wx.cloudfront.net/_binary/UCPthyssenkruppBAMaterialsSchulte/0d00af0a-9cf3-47ff-b05e-a48e1bd1f810/Werkstoffdatenblatt-DC01-DC07.pdf und https://www.ssab.com/en/brands-and-products/ssab-zero/dc01-zero
- EN AW-5754: https://www.wieland.com/de/content/download/21443/file/EN-AW-5754_EX_De.pdf und https://gleich.de/wp-content/uploads/2020/12/produktdatenblatt-en-aw-5754-aluminium-walzplatte-05-2020.pdf
- PETG-Datenblätter Polymaker: https://wiki.polymaker.com/polymaker-products/more-about-our-products/documents/technical-data-sheets/petg-pet/polylite-tm-petg, https://wiki.polymaker.com/polymaker-products/more-about-our-products/documents/technical-data-sheets/petg-pet/polymax-tm-petg, https://cdn.shopify.com/s/files/1/0789/2979/files/PolyLite_PETG_TDS_V5.2.pdf
- Prusament PETG V0: https://cdn.shopify.com/s/files/1/1745/6181/files/prusament-petg-v0-technical-data-sheet.pdf
- Stufenhöhe beim Schichtaufbau: https://arxiv.org/abs/1705.03811
- Kritische Anschnittgeschwindigkeit: https://core.ac.uk/download/9637661.pdf und https://research.birmingham.ac.uk/portal/en/publications/modelling-of-the-potential-for-oxide-film-entrainment-in-light-metal-alloy-castings(86e2e246-398d-467d-b336-8850eb7730fe).html
- Verhältnis 1 : 4 : 4 für Aluminium: https://online.flippingbook.com/view/954046886/33
- Druckbeaufschlagtes System 2 : 1 : 1 im Versuch: https://core.ac.uk/download/235706305.pdf
- Lehrfolien zu Eingusssystemen (1 : 2 : 2, geringe Güte): https://www.slideshare.net/deepa786/design-of-gating-system
- Sintern bei 1120 °C: https://repositum.tuwien.at/handle/20.500.12708/206068
- Wandreibung beim Pressen: https://hal.archives-ouvertes.fr/hal-01680773/file/wall-friction-in-the-compaction.pdf
- Einseitig und zweiseitig pressen: https://arxiv.org/pdf/1404.7423
- Unterlagen der Vorlesung (nur für Themen, Formelzeichen und Fundstellen): siehe Bestandsliste in [konstruktion-unterlagen.md](konstruktion-unterlagen.md).
