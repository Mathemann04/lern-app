// Bausteine der Tätigkeiten (M6, docs/PLAN-M6.md „Bausteine je Tätigkeit"): ein Stück Stoff wie „Wurzeln" oder
// „Determinanten", das man ankreuzen kann. Reine Daten ohne Engine, damit die Seiten ohne Mathe-Engine laden.
// Ids sind fest und werden nie umbenannt (sie stehen in den Einstellungen auf dem Gerät).

export type BlockGroup = { readonly id: string; readonly title: string }

export type Block = {
  readonly id: string
  // reiner Text ohne Formeln
  readonly title: string
  // kurzer Zusatz unter dem Titel (reiner Text)
  readonly note?: string
  // Id der Gruppe
  readonly group: string
}

export const BLOCK_GROUPS: readonly BlockGroup[] = [
  // seit M14 Schritt 5a „Algebra“ (Gleichungen nach ihrer Art), vorher „Grundlagen“
  { id: 'grundlagen', title: 'Algebra' },
  { id: 'funktionen', title: 'Funktionen' },
  { id: 'spaeter', title: 'Aus späteren Kapiteln' },
  // Gleichungen (M14 Schritt 5a): Stoff späterer Kapitel in Gleichungen
  { id: 'gl-spaeter', title: 'Formeln aus späteren Kapiteln' },
  // Tätigkeit „Vektoren“ (M7)
  { id: 'vektor-grundlagen', title: 'Grundlagen' },
  // Tätigkeit „Geraden und Ebenen“ (M7 Schritt 6)
  { id: 'geo-formen', title: 'Formen' },
  // seit Schritt 7a
  { id: 'geo-lage', title: 'Lage, Abstände, Winkel' },
  // Tätigkeit „Matrizen und Gleichungssysteme“ (M7 Schritt 8a)
  { id: 'mat-rechnen', title: 'Matrizen' },
  // seit Schritt 9a
  { id: 'mat-det', title: 'Determinanten' },
  // seit Schritt 10a
  { id: 'mat-lgs', title: 'Gleichungssysteme' },
  // seit Schritt 12a
  { id: 'mat-inv', title: 'Inverse und Matrizengleichungen' },
  // Tätigkeit „Grenzwerte“ (M13 Schritt 3a)
  { id: 'lim-umformen', title: 'Umformen und L’Hospital' },
  { id: 'lim-sonder', title: 'Besondere Formen' },
  // Tätigkeit „Lagerkräfte“ (M11 Schritt 1a)
  { id: 'tm-lasten', title: 'Lasten' },
  { id: 'tm-lager', title: 'Lager' },
  // Lagerkräfte, Stufe 4 (M11 Schritt 1b-1)
  { id: 'tm-tragwerk', title: 'Tragwerke' },
  // Tätigkeit „Freischneiden“ (M11 Schritt 2a)
  { id: 'tm-schnitt', title: 'Lager und Kontakte' },
  // Freischneiden, Stufe 4 (M11 Schritt 2c-1)
  { id: 'tm-teile', title: 'Mehrere Teile' },
  // Freischneiden, „Vom echten Ding zum Modell“ (M11 Schritt 2d-1)
  { id: 'tm-ding', title: 'Modellieren' },
  // Tätigkeit „Fachwerke“ (M11 Schritt 5a)
  { id: 'tm-stabwerk', title: 'Fachwerke' },
  // Tätigkeit „Ableiten“ (M13 Schritt 4a-1): eine Aufgabe braucht aus beiden Gruppen nur angekreuzte Bausteine
  { id: 'abl-funktionen', title: 'Funktionen' },
  { id: 'abl-regeln', title: 'Regeln' },
  // Physik, Tätigkeit „Einheiten und Messwerte“ (M10 Schritt 1a)
  { id: 'phys-einheiten', title: 'Einheiten' },
  // Physik, Tätigkeit „Bewegungen“ (M10 Schritt 2a)
  { id: 'phys-bewegung', title: 'Bewegungen' },
  // Physik, Tätigkeit „Kräfte“ (M10 Schritt 3a)
  { id: 'phys-kraefte', title: 'Kräfte' },
  // Physik, Tätigkeit „Diagramme“ (M10 Schritt 4a)
  { id: 'phys-diagramme', title: 'Diagramme' },
  // Tätigkeit „Funktionen“ (M13 Schritt 5a-1)
  { id: 'fkt-bausteine', title: 'Funktionen' },
  // Tätigkeit „Terme umformen“ (M13 Schritt 5c-1, früher „Vereinfachen“); dazu die Gruppen „Funktionen“ und „Aus späteren
  // Kapiteln“ von oben
  { id: 'tu-zahlen', title: 'Zahlen' },
  { id: 'tu-terme', title: 'Terme' },
  // seit M13 Schritt 5c-2a: Potenzgesetze (5c-2b Wurzelgesetze, 5c-3 Logarithmengesetze)
  { id: 'tu-gesetze', title: 'Gesetze' },
  // seit M14 Schritt 5a: Brüche mit Wurzeln (Thema Potenzen und Wurzeln) und mit e und ln (Thema Logarithmen)
  { id: 'tu-brueche', title: 'Brüche' },
  // Tätigkeit „Funktion untersuchen“ (M13 Schritt 6a-1): eine Aufgabe braucht aus beiden Gruppen nur angekreuzte Bausteine
  { id: 'unt-funktionen', title: 'Funktionen' },
  { id: 'unt-fragen', title: 'Fragen' },
]

// Gleichungen (bis M13 Schritt 5c-1 „Gleichungen umstellen“, bis M14 Schritt 5a „Gleichungen lösen“; seither heißen die Bausteine
// nach der Art der Gleichung). „Lineare Gleichungen" sind die Aufgaben ganz ohne andere Bausteine (die Variable steht nur
// in Klammern, Summen und Produkten); Klammern, Punkt vor Strich, mal und durch und auf beide Seiten bringen sind kein
// Baustein, sondern Handwerkszeug jeder Aufgabe.
export const REARRANGE_BLOCKS: readonly Block[] = [
  { id: 'linear', title: 'Lineare Gleichungen', note: 'Klammern, Variable mehrfach, nach einem Buchstaben', group: 'grundlagen' },
  { id: 'brueche', title: 'Bruchgleichungen', note: 'Variable im Nenner, Doppelbrüche', group: 'grundlagen' },
  { id: 'wurzeln', title: 'Wurzelgleichungen', note: 'Variable unter der Wurzel, auch mit zwei Wurzeln', group: 'grundlagen' },
  { id: 'potenzen', title: 'Potenzgleichungen', note: 'Quadrate und höhere Potenzen, auch Wurzel ziehen', group: 'grundlagen' },
  { id: 'exp', title: 'Exponentialgleichungen', note: 'e hoch x, auch andere Basen wie 2 hoch x', group: 'grundlagen' },
  { id: 'log', title: 'Logarithmusgleichungen', note: 'ln und Logarithmen zu anderen Basen', group: 'grundlagen' },
  { id: 'quadratisch', title: 'Quadratische Gleichungen', note: 'pq-Formel, Substitution', group: 'grundlagen' },
  { id: 'winkel', title: 'Gleichungen mit Winkelfunktionen', note: 'mit Umkehrfunktionen und Additionstheoremen', group: 'funktionen' },
  { id: 'hyperbel', title: 'Gleichungen mit Hyperbelfunktionen', note: 'sinh, cosh, tanh und ihre Umkehrfunktionen', group: 'funktionen' },
  { id: 'ableitung', title: 'Ableitungen', group: 'gl-spaeter' },
  { id: 'integral', title: 'Integrale', group: 'gl-spaeter' },
  { id: 'reihen', title: 'Summen und Reihen', group: 'gl-spaeter' },
  { id: 'grenzwert', title: 'Grenzwerte', group: 'gl-spaeter' },
  { id: 'dgl', title: 'Differentialgleichungen', group: 'gl-spaeter' },
  { id: 'det', title: 'Determinanten', group: 'gl-spaeter' },
  { id: 'komplex', title: 'Komplexe Zahlen', note: 'Betrag und Winkel', group: 'gl-spaeter' },
  { id: 'vektoren', title: 'Vektoren', note: 'Länge, Skalarprodukt, Winkel', group: 'gl-spaeter' },
]

// Vektoren (M7, docs/PLAN-M7.md): Schritt 1 bringt „Rechnen und Länge“, Schritt 2 „Skalarprodukt und Winkel“, Schritt 3a
// „Projektion und Zerlegung“, Schritt 3b „Kräfte“, Schritt 4a „Kreuzprodukt und Fläche“, Schritt 4b „Spatprodukt und Volumen“, Schritt 5 „Linearkombination und Basis“.
export const VECTOR_BLOCKS: readonly Block[] = [
  { id: 'rechnen', title: 'Rechnen und Länge', note: 'Summe, Vielfache, Verbindungsvektor, Mittelpunkt, Länge, Einheitsvektor', group: 'vektor-grundlagen' },
  { id: 'skalar', title: 'Skalarprodukt und Winkel', note: 'senkrecht, spitz, stumpf, Winkel, Länge aus Winkel', group: 'vektor-grundlagen' },
  { id: 'projektion', title: 'Projektion und Zerlegung', note: 'Schatten, parallel und senkrecht zerlegen, Lotfußpunkt, Abstand', group: 'vektor-grundlagen' },
  { id: 'kraefte', title: 'Kräfte', note: 'Betrag und Winkel, Resultierende, schiefe Ebene, Arbeit, Drehmoment, Seilkräfte', group: 'vektor-grundlagen' },
  { id: 'kreuz', title: 'Kreuzprodukt und Fläche', note: 'Kreuzprodukt, Fläche von Parallelogramm und Dreieck, Normalenvektor, Abstand Punkt–Gerade', group: 'vektor-grundlagen' },
  { id: 'spat', title: 'Spatprodukt und Volumen', note: 'Spatprodukt mit Sarrus, komplanar, Rechtssystem, Volumen von Spat, Prisma, Pyramide und Tetraeder, Höhe', group: 'vektor-grundlagen' },
  { id: 'basis', title: 'Linearkombination und Basis', note: 'Linearkombination, Spann, linear unabhängig, Dimension und Basis, Koordinaten, Gleichungssysteme Schritt für Schritt', group: 'vektor-grundlagen' },
]

// Spielbare Mengen von Bausteinen je Stufe (wie REARRANGE_PLAYABLE_COMBOS)
export const VECTOR_PLAYABLE_COMBOS: Readonly<Record<1 | 2 | 3 | 4 | 5, readonly string[]>> = {
  1: ['rechnen', 'skalar', 'projektion', 'kraefte', 'kreuz', 'spat', 'basis'],
  2: ['rechnen', 'skalar', 'projektion', 'kraefte', 'kreuz', 'spat', 'basis'],
  3: ['rechnen', 'skalar', 'projektion', 'kraefte', 'kreuz', 'spat', 'basis'],
  4: ['rechnen', 'skalar', 'projektion', 'kraefte', 'kreuz', 'spat', 'basis'],
  5: ['rechnen', 'skalar', 'projektion', 'kraefte', 'kreuz', 'spat', 'basis'],
}

// Geraden und Ebenen (M7 Schritt 6): „Geraden“ und „Ebenen“ (Formen); seit Schritt 7a „Lage“, seit Schritt 7b „Abstände“ und „Schnittwinkel“
export const LINE_BLOCKS: readonly Block[] = [
  { id: 'gerade', title: 'Geraden', note: 'Parameterform, Punkt auf der Geraden, Punktprobe, Spurpunkte, Punkte mit Abstand', group: 'geo-formen' },
  { id: 'ebene', title: 'Ebenen', note: 'Parameter-, Normalen- und Koordinatenform, umrechnen, Hessesche Normalform, Spurpunkte', group: 'geo-formen' },
  { id: 'lage', title: 'Lage', note: 'zwei Geraden, Gerade und Ebene, zwei Ebenen, Schnittpunkt, Durchstoßpunkt, Schnittgerade', group: 'geo-lage' },
  { id: 'abstand', title: 'Abstände', note: 'Punkt und Ebene, Punkt und Gerade mit Lotfußpunkt, parallele und windschiefe Geraden, parallele Ebenen, Spiegelpunkt', group: 'geo-lage' },
  { id: 'schnittwinkel', title: 'Schnittwinkel', note: 'zwei Geraden, Gerade und Ebene, zwei Ebenen, senkrecht mit Parameter', group: 'geo-lage' },
]

export const LINE_PLAYABLE_COMBOS: Readonly<Record<1 | 2 | 3 | 4 | 5, readonly string[]>> = {
  1: ['gerade', 'ebene', 'lage', 'abstand', 'schnittwinkel'],
  2: ['gerade', 'ebene', 'lage', 'abstand', 'schnittwinkel'],
  3: ['gerade', 'ebene', 'lage', 'abstand', 'schnittwinkel'],
  4: ['gerade', 'ebene', 'lage', 'abstand', 'schnittwinkel'],
  5: ['gerade', 'ebene', 'lage', 'abstand', 'schnittwinkel'],
}

// Matrizen und Gleichungssysteme (M7 Schritt 8a): „Matrizen rechnen“, seit Schritt 9a „Determinanten“ (Id „determinante“, weil
// „det“ beim Umstellen schon vergeben ist); seit Schritt 10a „Gauß-Verfahren“, seit 10c „Einsetzen, Gleichsetzen, Addieren“ (Id „einsetzen“), seit 11a „Cramersche Regel“, seit 11b „Gleichungssysteme mit Parameter“ (Id „lgsparam“), seit 12a „Inverse Matrix“ (Id „inverse“), seit 12b „Matrizengleichungen“ (Id „matgleichung“)
export const MATRIX_BLOCKS: readonly Block[] = [
  { id: 'matrix', title: 'Matrizen rechnen', note: 'Format, Summe und Vielfache, Transponierte, Produkt mit Falk-Schema, Matrix mal Vektor, welcher Ausdruck ist definiert', group: 'mat-rechnen' },
  { id: 'determinante', title: 'Determinanten', note: '2 × 2 und Sarrus mit Fläche und Volumen, Entwickeln mit dem Schachbrett, Umformungen, Regeln, mit Parameter', group: 'mat-det' },
  { id: 'gauss', title: 'Gauß-Verfahren', note: 'Tabelle mit Zeilenumformungen, Zeilen tauschen, Kommazahlen wegschaffen, eine, keine oder unendlich viele Lösungen, Lösung mit Parametern', group: 'mat-lgs' },
  { id: 'einsetzen', title: 'Einsetzen, Gleichsetzen, Addieren', note: 'die Schulverfahren für zwei und drei Gleichungen, Gleichungen ordnen, keine oder unendlich viele Lösungen, Unbekannte im Nenner, mit Parameter', group: 'mat-lgs' },
  { id: 'cramer', title: 'Cramersche Regel', note: 'Lösung mit Determinanten, eine Unbekannte allein, mit Parameter: wann anwendbar, Lösung mit vorgegebenem Wert', group: 'mat-lgs' },
  { id: 'lgsparam', title: 'Gleichungssysteme mit Parameter', note: 'Gauß mit Parameter, Determinante zuerst, Sonderwerte mit keiner oder unendlich vielen Lösungen, Rang, Parameter rechts, vorgegebener Wert', group: 'mat-lgs' },
  { id: 'inverse', title: 'Inverse Matrix', note: '2 × 2 mit der Formel, Gauß-Jordan, nicht invertierbar, Regeln für Inverse, Gleichungssystem über die Inverse, mit Parameter', group: 'mat-inv' },
  { id: 'matgleichung', title: 'Matrizengleichungen', note: 'nach X auflösen: ordnen, Zahl als Vielfaches von E, X ausklammern, mit der Inversen von der richtigen Seite malnehmen; Transponierte und Inverse auflösen, mit Parameter', group: 'mat-inv' },
]

export const MATRIX_PLAYABLE_COMBOS: Readonly<Record<1 | 2 | 3 | 4 | 5, readonly string[]>> = {
  1: ['matrix', 'determinante', 'gauss', 'einsetzen', 'cramer', 'lgsparam', 'inverse', 'matgleichung'],
  2: ['matrix', 'determinante', 'gauss', 'einsetzen', 'cramer', 'lgsparam', 'inverse', 'matgleichung'],
  3: ['matrix', 'determinante', 'gauss', 'einsetzen', 'cramer', 'lgsparam', 'inverse', 'matgleichung'],
  4: ['matrix', 'determinante', 'gauss', 'einsetzen', 'cramer', 'lgsparam', 'inverse', 'matgleichung'],
  5: ['matrix', 'determinante', 'gauss', 'einsetzen', 'cramer', 'lgsparam', 'inverse', 'matgleichung'],
}

// Grenzwerte (M13 Schritt 3a): Id „kuerzen“, weil „einsetzen“ bei den Gleichungssystemen schon vergeben ist
export const LIMIT_BLOCKS: readonly Block[] = [
  { id: 'kuerzen', title: 'Einsetzen und Kürzen', note: 'erst einsetzen und die Art bestimmen, Polynome zerlegen und kürzen, mit dem Gegenstück erweitern, Parameter so wählen, dass der Grenzwert existiert', group: 'lim-umformen' },
  { id: 'hospital', title: 'L’Hospital', note: 'Zähler und Nenner getrennt ableiten, mehrmals, an Stellen wie 1 oder 2, unendlich durch unendlich, mit Parameter', group: 'lim-umformen' },
  { id: 'umformen', title: 'Produkte, Differenzen, Potenzen', note: 'null mal unendlich als Bruch, unendlich minus unendlich auf einen Nenner, eins hoch unendlich über die e-Funktion', group: 'lim-sonder' },
  { id: 'einseitig', title: 'Einseitige Grenzwerte', note: 'Pole mit Vorzeichen von links und rechts, e-Funktion und Arkustangens an einer Polstelle, existiert oder nicht', group: 'lim-sonder' },
]

export const LIMIT_PLAYABLE_COMBOS: Readonly<Record<1 | 2 | 3 | 4 | 5, readonly string[]>> = {
  1: ['kuerzen', 'hospital', 'umformen', 'einseitig'],
  2: ['kuerzen', 'hospital', 'umformen', 'einseitig'],
  3: ['kuerzen', 'hospital', 'umformen', 'einseitig'],
  4: ['kuerzen', 'hospital', 'umformen', 'einseitig'],
  5: ['kuerzen', 'hospital', 'umformen', 'einseitig'],
}

// Funktionen (M13 Schritt 5a-1): „Umkehrfunktion“, seit Schritt 5a-3 „Definitionsbereich und Wertemenge“, seit Schritt 5b-1
// „Graph ablesen“; seit M14 Schritt 4 ist „Graph ablesen“ geteilt: „ablesen“ sind nur noch die Schwingungen (Id und Nummern
// bleiben), dazu „Arkustangens ablesen“ (ab Stufe 3) und „Exponentialfunktion ablesen“ (seit M14-4 in allen Stufen)
export const FUNCTION_BLOCKS: readonly Block[] = [
  { id: 'umkehr', title: 'Umkehrfunktion', note: 'umkehrbar zeigen, nach x auflösen, x und y vertauschen, Definitions- und Wertebereich tauschen, mit e, ln, Wurzeln und Brüchen', group: 'fkt-bausteine' },
  { id: 'bereiche', title: 'Definitionsbereich und Wertemenge', note: 'Bedingungen aufschreiben, Ungleichungen lösen (auch quadratisch und mit Brüchen), schneiden; Wertemenge über die Ränder und über die Umkehrfunktion', group: 'fkt-bausteine' },
  { id: 'ablesen', title: 'Schwingungen ablesen', note: 'Ruhelage, Amplitude, Periode, Kreisfrequenz, Laufzeitdifferenz und Phasenwinkel, Sinus- und Kosinusform ineinander umrechnen', group: 'fkt-bausteine' },
  { id: 'arkustangens', title: 'Arkustangens ablesen', note: 'Asymptoten und Mitte, Faktor vor dem Arkustangens, Verschiebung nach rechts oder links, die passende Formel', group: 'fkt-bausteine' },
  { id: 'exponential', title: 'Exponentialfunktion ablesen', note: 'r mal 2 hoch ax plus b: Asymptote, Wert bei x = 0, Verdopplung oder Halbierung des Abstands; in die e-Funktion umrechnen', group: 'fkt-bausteine' },
]

export const FUNCTION_PLAYABLE_COMBOS: Readonly<Record<1 | 2 | 3 | 4 | 5, readonly string[]>> = {
  1: ['umkehr', 'bereiche', 'ablesen', 'exponential'],
  2: ['umkehr', 'bereiche', 'ablesen', 'exponential'],
  3: ['umkehr', 'bereiche', 'ablesen', 'arkustangens', 'exponential'],
  4: ['umkehr', 'bereiche', 'ablesen', 'arkustangens', 'exponential'],
  5: ['umkehr', 'bereiche', 'ablesen', 'arkustangens', 'exponential'],
}

// Funktion untersuchen (M13 Schritt 6a-1): Funktionen „gebrochen-rational“ (seit 7a Polynome und e-Funktion für Tangenten, seit 8a-1
// e-Funktion und ln für die Kurvendiskussion),
// Fragen „Definitionsbereich und Lücken“, „Nullstellen mit Ordnung“, seit Schritt 6a-2 „Vorzeichen“ und seit 6b-1 „Asymptoten und
// Randverhalten“, seit 6b-3 „Skizze“, seit 8a-1 „Monotonie und Extrema“, seit 8b-1 „Krümmung und Wendepunkte“, seit 8b-2a „Wertemenge und globale Extrema“. Bis Stufe 2 fragt eine Aufgabe eine Frage, ab Stufe 3 auch mehrere zusammen
// (curve/curveTasks.ts, curvePlan)
export const CURVE_BLOCKS: readonly Block[] = [
  { id: 'gebrochen', title: 'Gebrochen-rational', note: 'Zähler und Nenner sind Polynome: zerlegen mit x ausklammern, binomischen Formeln, Vieta und Nullstelle raten, kürzen', group: 'unt-funktionen' },
  // M13 Schritt 7a: bisher nur mit der Frage „Tangenten“
  { id: 'polynome', title: 'Polynome', note: 'ganzrationale Funktionen bis zum fünften Grad: Potenzregel, Nullstellen der Ableitung durch Ausklammern und Zerlegen (bisher nur mit Tangenten)', group: 'unt-funktionen' },
  { id: 'efunktion', title: 'Mit e-Funktion', note: 'Polynom mal e hoch kx, e hoch quadratisch, e hoch kx durch (e hoch kx + 1)², mal Sinus oder Kosinus: Produkt-, Quotienten- und Kettenregel, e hoch etwas ist nie 0', group: 'unt-funktionen' },
  // M13 Schritt 8a-1: Kurvendiskussion mit ln (bisher Definitionsbereich, Nullstellen, Monotonie und Extrema)
  { id: 'lnfunktion', title: 'Mit ln', note: 'ln x durch x oder durch Wurzel x, x mal (ln x − c), Wurzel x mal ln x, Polynome in ln x, x durch ln x: nur für x > 0, ln x = c heißt x = e hoch c', group: 'unt-funktionen' },
  { id: 'luecken', title: 'Definitionsbereich und Lücken', note: 'Definitionsbereich aus dem ungekürzten Bruch, hebbare Lücke oder Pol mit Ordnung, Wert an einer hebbaren Lücke; bei e und ln mit den Nullstellen zusammen', group: 'unt-fragen' },
  { id: 'nullstellen', title: 'Nullstellen mit Ordnung', note: 'aus dem gekürzten Zähler, nur Stellen aus dem Definitionsbereich, Ordnung als Hochzahl des Faktors; e hoch etwas ist nie 0', group: 'unt-fragen' },
  { id: 'vorzeichen', title: 'Vorzeichen', note: 'Vorzeichenschema mit Nullstellen und Polen: Start rechts mit dem Leitterm, Wechsel nur bei ungerader Ordnung', group: 'unt-fragen' },
  { id: 'asymptoten', title: 'Asymptoten und Randverhalten', note: 'senkrecht an den Polen, waagrecht oder schräg mit Polynomdivision, Annäherung von oben oder unten; bei e und ln die Grenzwerte an den Rändern mit Begründung (e-Funktion vor Potenz vor ln)', group: 'unt-fragen' },
  // M13 Schritt 8a-1: bisher mit e-Funktion und ln
  { id: 'monotonie', title: 'Monotonie und Extrema', note: 'Ableitung ausrechnen oder nachweisen, f′(x) = 0 lösen, Vorzeichen von f′: steigend, fallend, Hoch- und Tiefpunkte mit Höhe (bisher mit e-Funktion und ln)', group: 'unt-fragen' },
  // M13 Schritt 8b-1: bisher mit e-Funktion und ln
  { id: 'kruemmung', title: 'Krümmung und Wendepunkte', note: 'zweite Ableitung ausrechnen oder nachweisen, f″(x) = 0 lösen, Vorzeichen von f″: links- oder rechtsgekrümmt, Wendepunkte mit Höhe (bisher mit e-Funktion und ln)', group: 'unt-fragen' },
  // M13 Schritt 8b-2a: bisher mit e-Funktion und ln
  { id: 'wertemenge', title: 'Wertemenge und globale Extrema', note: 'Hoch- und Tiefpunkte mit den Grenzwerten an den Rändern vergleichen: globales Maximum und Minimum, Wertemenge mit eckiger Klammer an angenommenen Werten und runder an Grenzwerten (bisher mit e-Funktion und ln)', group: 'unt-fragen' },
  // M13 Schritt 8b-2b: auch mit e-Funktion und ln
  { id: 'skizze', title: 'Skizze', note: 'passenden Graphen aus vier Skizzen wählen: Pole, Nullstellen mit Ordnung, Asymptote und Vorzeichen zusammen; bei e und ln Nullstellen, Hoch- und Tiefpunkte und die Ränder', group: 'unt-fragen' },
  { id: 'tangenten', title: 'Tangenten', note: 'Tangente an einer Stelle, waagrechte Tangenten mit Hoch-, Tief- oder Sattelpunkt über den Vorzeichenwechsel der Ableitung', group: 'unt-fragen' },
]

// Tangenten (M13 Schritt 7a): in jeder Stufe allein, mit jeder der drei Funktionen
const TANGENT_COMBOS = ['polynome+tangenten', 'gebrochen+tangenten', 'efunktion+tangenten']
const CURVE_SINGLE = ['gebrochen+luecken', 'gebrochen+nullstellen', 'gebrochen+vorzeichen', 'gebrochen+asymptoten', 'gebrochen+skizze', ...TANGENT_COMBOS]
// Mengen, die eine Nummer fragen kann (curvePlan): mit Asymptoten dazu Lücken, Nullstellen, Vorzeichen, Lücken und Vorzeichen oder alles
const CURVE_MIXED = [
  ...CURVE_SINGLE,
  'gebrochen+luecken+nullstellen',
  'gebrochen+luecken+vorzeichen',
  'gebrochen+nullstellen+vorzeichen',
  'gebrochen+luecken+nullstellen+vorzeichen',
  'gebrochen+luecken+asymptoten',
  'gebrochen+nullstellen+asymptoten',
  'gebrochen+vorzeichen+asymptoten',
  'gebrochen+luecken+vorzeichen+asymptoten',
  'gebrochen+luecken+nullstellen+vorzeichen+asymptoten',
  // Skizze (Schritt 6b-3): dazu Vorzeichen, Asymptoten, beides oder alles
  'gebrochen+vorzeichen+skizze',
  'gebrochen+asymptoten+skizze',
  'gebrochen+vorzeichen+asymptoten+skizze',
  'gebrochen+luecken+nullstellen+vorzeichen+asymptoten+skizze',
]
// Kurvendiskussion mit e und ln (M13 Schritt 8a-1, curve/discTasks.ts, discSetsAt): bis Stufe 2 Nullstellen (auch mit dem
// Definitionsbereich), Monotonie oder (seit 8a-2) Randverhalten, ab Stufe 3 auch zusammen
const DISC_BASE = ['nullstellen', 'luecken+nullstellen', 'monotonie', 'nullstellen+monotonie', 'luecken+nullstellen+monotonie']
const DISC_WITH_EDGES = ['nullstellen+asymptoten', 'luecken+nullstellen+asymptoten', 'asymptoten+monotonie', 'nullstellen+asymptoten+monotonie', 'luecken+nullstellen+asymptoten+monotonie']
// Krümmung (8b-1): bis Stufe 2 allein, ab Stufe 3 auch nach der Monotonie
const DISC_WITH_CURV = [...[...DISC_BASE, ...DISC_WITH_EDGES].filter((q) => q.endsWith('monotonie')), 'kruemmung'].map((q) => (q === 'kruemmung' ? q : `${q}+kruemmung`))
// Wertemenge und globale Extrema (8b-2a): bis Stufe 2 allein, ab Stufe 3 auch nach jeder Menge mit der Monotonie (auch mit Krümmung)
const DISC_WITH_RANGE = [...[...DISC_BASE, ...DISC_WITH_EDGES, ...DISC_WITH_CURV].filter((q) => q.includes('monotonie')), 'wertemenge'].map((q) => (q === 'wertemenge' ? q : `${q}+wertemenge`))
// Skizze (8b-2b): bis Stufe 2 allein, ab Stufe 3 auch zum Schluss jeder Menge mit Nullstellen, Randverhalten und Monotonie
const fullStudy = (q: string) => ['nullstellen', 'asymptoten', 'monotonie'].every((p) => q.split('+').includes(p))
const DISC_WITH_SKETCH = [...[...DISC_BASE, ...DISC_WITH_EDGES, ...DISC_WITH_CURV, ...DISC_WITH_RANGE].filter(fullStudy), 'skizze'].map((q) => (q === 'skizze' ? q : `${q}+skizze`))
const DISC_SINGLE = ['efunktion', 'lnfunktion'].flatMap((f) => [...DISC_BASE.slice(0, 3), 'asymptoten', 'kruemmung', 'wertemenge', 'skizze'].map((q) => `${f}+${q}`))
const DISC_MIXED = ['efunktion', 'lnfunktion'].flatMap((f) => [...DISC_BASE, 'asymptoten', ...DISC_WITH_EDGES, ...DISC_WITH_CURV, ...DISC_WITH_RANGE, ...DISC_WITH_SKETCH].map((q) => `${f}+${q}`))
export const CURVE_PLAYABLE_COMBOS: Readonly<Record<1 | 2 | 3 | 4 | 5, readonly string[]>> = {
  1: [...CURVE_SINGLE, ...DISC_SINGLE],
  2: [...CURVE_SINGLE, ...DISC_SINGLE],
  3: [...CURVE_MIXED, ...DISC_MIXED],
  4: [...CURVE_MIXED, ...DISC_MIXED],
  5: [...CURVE_MIXED, ...DISC_MIXED],
}

// Ableiten (M13 Schritt 4a-1, vorher M6 Schritt 7, docs/PLAN-M6.md „Bausteine je Tätigkeit“): Funktionen und Regeln. Ids
// wie beim Umstellen, wo es derselbe Stoff ist (potenzen, exp, log, winkel, hyperbel); Faktor- und Summenregel sind kein
// Baustein, sondern Handwerkszeug, lineare Terme wie 3x − 1 auch. Welche Mengen zusammen vorkommen, steht in
// derivativeRecipes.ts (DERIVATIVE_PLAYABLE_COMBOS).
export const DERIVATIVE_BLOCKS: readonly Block[] = [
  { id: 'potenzen', title: 'Potenzen und Wurzeln', note: 'auch 1 durch x hoch n und Polynome', group: 'abl-funktionen' },
  { id: 'exp', title: 'e-Funktion', note: 'auch andere Basen wie 2 hoch x', group: 'abl-funktionen' },
  { id: 'log', title: 'Logarithmus', note: 'ln und Logarithmen zu anderen Basen', group: 'abl-funktionen' },
  { id: 'winkel', title: 'Winkelfunktionen', note: 'sin, cos, tan', group: 'abl-funktionen' },
  { id: 'arkus', title: 'Umkehrfunktionen', note: 'arcsin, arccos, arctan', group: 'abl-funktionen' },
  { id: 'hyperbel', title: 'Hyperbelfunktionen', note: 'sinh, cosh, tanh und ihre Umkehrfunktionen', group: 'abl-funktionen' },
  { id: 'produkt', title: 'Produktregel', group: 'abl-regeln' },
  { id: 'quotient', title: 'Quotientenregel', group: 'abl-regeln' },
  { id: 'kette', title: 'Kettenregel', note: 'auch mit linearer innerer Funktion wie bei sin(3x)', group: 'abl-regeln' },
  { id: 'logarithmisch', title: 'Logarithmisch ableiten', note: 'x in Basis und Hochzahl, wie x hoch x', group: 'abl-regeln' },
  { id: 'implizit', title: 'Implizit ableiten', note: 'Kurven als Gleichung in x und y', group: 'abl-regeln' },
  { id: 'zweite', title: 'Zweite Ableitung', group: 'abl-regeln' },
]

// Terme umformen (M13 Schritt 5c-1, docs/PLAN-M6.md „Bausteine je Tätigkeit“, Tabelle „Vereinfachen“; seit M14 Schritt 5a Quelle der
// Themen Bruchrechnung, Potenzen und Wurzeln, Logarithmen, Aufteilung in ui/catalog.ts): die Aufgaben, die
// es schon gibt, mit ihren Bausteinen (fractionBlocks.ts liest sie an der Aufgabe ab). Hauptnenner, Kürzen, Punkt vor
// Strich und Klammern sind Handwerkszeug. Von den vier ersten zählt je Aufgabe nur der höchste (wer zerlegt, klammert auch
// aus). Ids wie beim Umstellen, wo es derselbe Stoff ist (wurzeln, winkel, hyperbel, grenzwert, komplex). Welche Mengen
// zusammen vorkommen, steht in fractionCombos.ts (erzeugt von scripts/fraction-index.ts).
export const FRACTION_BLOCKS: readonly Block[] = [
  { id: 'zahlenbrueche', title: 'Zahlenbrüche', note: 'Punkt vor Strich, Klammern, Dezimalzahlen', group: 'tu-zahlen' },
  // Namen seit M14 Schritt 5a wie in der Gliederung (docs/PLAN-M14.md „Was wohin kommt“), die Ids bleiben
  { id: 'produkte', title: 'Bruchterme mit Produkten', note: 'Buchstaben in Produkten: Hauptnenner, über Kreuz kürzen, viele Buchstaben', group: 'tu-terme' },
  { id: 'ausklammern', title: 'Bruchterme mit Summen', note: 'Summen in Zähler und Nenner: ausklammern, binomische Formeln, ausmultiplizieren, vertauschte Differenzen', group: 'tu-terme' },
  { id: 'zerlegen', title: 'Bruchterme zerlegen', note: 'Zahl vor dem Quadrat, zwei Buchstaben, in Gruppen; auch mit Ausklammern und binomischen Formeln', group: 'tu-terme' },
  { id: 'doppelbrueche', title: 'Doppelbrüche', note: 'Brüche in Zähler und Nenner, auch Doppelbruch im Doppelbruch', group: 'tu-terme' },
  { id: 'dritte', title: 'Summe und Differenz dritter Potenzen', note: 'zerlegen in eine Klammer mal ein quadratisches Polynom', group: 'tu-terme' },
  // M13 Schritt 5c-2a: eigene Engine (engine/powers/), Nummern mit Baustein („potenzgesetze.2-4711“), in allen Stufen
  { id: 'potenzgesetze', title: 'Potenzgesetze', note: 'gleiche Basis, Klammern mit Hochzahl, negative Hochzahlen, n in der Hochzahl, ausklammern', group: 'tu-gesetze' },
  // M13 Schritt 5c-2b: eigene Engine (engine/roots/), Nummern mit Baustein („wurzelgesetze.2-4711“), in allen Stufen
  { id: 'wurzelgesetze', title: 'Wurzelgesetze', note: 'Wurzeln als Potenzen, teilweise Wurzel ziehen, Nenner rational machen, Summen mit Wurzeln, Wurzeln in Wurzeln', group: 'tu-gesetze' },
  // M13 Schritt 5c-3a: eigene Engine (engine/logs/), Nummern mit Baustein („logarithmengesetze.2-4711“), in allen Stufen
  { id: 'logarithmengesetze', title: 'Logarithmengesetze', note: 'Logarithmen von Zahlen, als Summe schreiben, zu einem Logarithmus zusammenfassen, e hoch ln', group: 'tu-gesetze' },
  // seit M14 Schritt 5a in den Themen Potenzen und Wurzeln bzw. Logarithmen, Gruppe „Brüche“
  { id: 'wurzeln', title: 'Brüche mit Wurzeln', note: 'kürzen, Wurzel im Nenner beseitigen, auch mit zwei Wurzeln', group: 'tu-brueche' },
  { id: 'expln', title: 'Brüche mit e und ln', note: 'e hoch 2x als Quadrat von e hoch x, ln x wie ein Buchstabe: ausklammern, binomische Formeln, kürzen', group: 'tu-brueche' },
  { id: 'winkel', title: 'Winkelfunktionen', note: 'Sinus und Kosinus, ihre Quadrate ergeben zusammen 1', group: 'funktionen' },
  { id: 'hyperbel', title: 'Hyperbelfunktionen', note: 'Sinus und Kosinus hyperbolicus, mit dem Gegenstück erweitern', group: 'funktionen' },
  { id: 'partialbruch', title: 'Partialbruchzerlegung', note: 'auch mit doppeltem Faktor und mit Polynomdivision vorweg', group: 'spaeter' },
  { id: 'diffquot', title: 'Differenzenquotienten', note: 'von Potenzen; mit Doppelbrüchen bzw. Wurzeln auch von Brüchen und Wurzeln', group: 'spaeter' },
  { id: 'grenzwert', title: 'Grenzwerte', note: 'null durch null: zerlegen, kürzen, einsetzen; gegen unendlich: durch die höchste Potenz teilen', group: 'spaeter' },
  { id: 'teleskop', title: 'Teleskopsummen', note: 'in Partialbrüche zerlegen, ausschreiben, wegheben, auch als Reihe', group: 'spaeter' },
  { id: 'komplex', title: 'Brüche mit komplexen Zahlen', note: 'teilen mit dem konjugiert Komplexen, Ergebnis mit Real- und Imaginärteil', group: 'spaeter' },
]

// Feste Nummer je Baustein für Aufgabennummern mit Baustein wie „exp.1-4711" (M6 Schritt 4, taskNumber.ts). Gilt für alle
// Tätigkeiten (dieselbe Id heißt überall derselbe Baustein); nie ändern, neue Bausteine bekommen die nächste freie Nummer.
// Lagerkräfte (M11 Schritt 1a, docs/PLAN-M11.md): Fest- und Loslager und senkrechte Einzelkräfte sind kein Baustein, sondern
// immer dabei. In Stufe 2 und 3 kommen manchmal Bausteine zusammen (z. B. Einzelmoment am Kragarm).
export const LAGER_BLOCKS: readonly Block[] = [
  { id: 'einzelkraft', title: 'Einzelkräfte', note: 'senkrecht und schräg mit Steigungsdreieck, waagrechte Lagerkraft', group: 'tm-lasten' },
  { id: 'einzelmoment', title: 'Einzelmomente', note: 'Drehsinn, kein Hebelarm', group: 'tm-lasten' },
  { id: 'streckenlast', title: 'Streckenlasten', note: 'Rechteck und Dreieck, auch auf Teilstücken, Ersatzkraft', group: 'tm-lasten' },
  { id: 'einspannung', title: 'Einspannung', note: 'Kragarm mit Einspannmoment', group: 'tm-lager' },
  // ab Stufe 4 (Schritt 1b-1): wie auf den Übungsblättern, mit echten Zahlen und Winkeln
  { id: 'schraeglager', title: 'Schräges Loslager und Pendelstütze', note: 'Lagerkraft senkrecht zur Gleitfläche bzw. längs der Stütze', group: 'tm-lager' },
  { id: 'seil', title: 'Seile und Rollen', note: 'Seil als Lager, Gewicht über eine feste Rolle', group: 'tm-lager' },
  { id: 'rahmen', title: 'Winkel und Rahmen', note: 'geknickte Tragwerke, waagrechte Kräfte mit Hebelarm', group: 'tm-tragwerk' },
  // Schritt 3a: in allen Stufen, immer allein (mech/bestimmtTasks.ts)
  { id: 'bestimmt', title: 'Statische Bestimmtheit', note: 'Teile, Lager- und Zwischenreaktionen abzählen, Ausnahmefälle: parallel, durch einen Punkt, auf einer Geraden, ein Teil ohne Halt; Gelenkträger entwerfen', group: 'tm-tragwerk' },
  // Schritt 3b: ab Stufe 4, immer allein (mech/gelenkTasks.ts); Stufe 5 mit Buchstaben seit Schritt 3c-1 (mech/gelenkLetters.ts)
  { id: 'mehrteilig', title: 'Mehrteilig mit Gelenk', note: 'Gelenkträger, Dreigelenkrahmen und -bogen, Gelenkrahmen: im Gelenk trennen, am Teil um das Gelenk, am Ganzen um ein Lager, Gelenkkräfte; in Stufe 5 mit Buchstaben, auch Streckenlast über dem Gelenk', group: 'tm-tragwerk' },
  // Schritt 3c-3: nur Stufe 5, immer allein (mech/ausnahmeTasks.ts), nur im Lehrbuch
  { id: 'ausnahmewinkel', title: 'Ausnahmewinkel', note: 'nur Stufe 5 und nur im Lehrbuch: Bei welchem Winkel der Stütze ist die Determinante null und das Tragwerk beweglich? Dicht daneben werden die Kräfte riesig', group: 'tm-tragwerk' },
]

// „Statische Bestimmtheit“ (Schritt 3a): in jeder Stufe, nie mit anderen Bausteinen zusammen
const LAGER_BESTIMMT = 'bestimmt'

const LAGER_SINGLE = ['einzelkraft', 'einzelmoment', 'streckenlast', 'einspannung']
const LAGER_PAIRS = LAGER_SINGLE.flatMap((a, i) => LAGER_SINGLE.slice(i + 1).map((b) => `${a}+${b}`))
const LAGER_TRIPLES = LAGER_SINGLE.flatMap((a, i) => LAGER_SINGLE.slice(i + 1).flatMap((b, j) => LAGER_SINGLE.slice(i + j + 2).map((c) => `${a}+${b}+${c}`)))

// Stufe 4 (Schritt 1b-1): alle sieben Bausteine, bis zu drei zusammen; eine Einspannung ist das einzige Lager, darum nie
// zusammen mit dem schrägen Loslager bzw. der Pendelstütze. Stufe 5 (Schritt 1b-2c, mit Buchstaben) wie Stufe 4.
const LAGER4_SINGLE = [...LAGER_SINGLE, 'schraeglager', 'seil', 'rahmen']
const fits = (combo: readonly string[]) => !(combo.includes('einspannung') && combo.includes('schraeglager'))
const LAGER4_PAIRS = LAGER4_SINGLE.flatMap((a, i) => LAGER4_SINGLE.slice(i + 1).map((b) => [a, b])).filter(fits)
const LAGER4_TRIPLES = LAGER4_SINGLE.flatMap((a, i) => LAGER4_SINGLE.slice(i + 1).flatMap((b, j) => LAGER4_SINGLE.slice(i + j + 2).map((c) => [a, b, c]))).filter(fits)

export const LAGER_PLAYABLE_COMBOS: Readonly<Record<1 | 2 | 3 | 4 | 5, readonly string[]>> = {
  1: [...LAGER_SINGLE, LAGER_BESTIMMT],
  2: [...LAGER_SINGLE, ...LAGER_PAIRS, LAGER_BESTIMMT],
  3: [...LAGER_SINGLE, ...LAGER_PAIRS, ...LAGER_TRIPLES, LAGER_BESTIMMT],
  // „Mehrteilig mit Gelenk“: immer allein, in Stufe 4 mit Zahlen (Schritt 3b), in Stufe 5 mit Buchstaben (Schritt 3c-1)
  4: [...LAGER4_SINGLE, ...[...LAGER4_PAIRS, ...LAGER4_TRIPLES].map((c) => c.join('+')), LAGER_BESTIMMT, 'mehrteilig'],
  5: [...LAGER4_SINGLE, ...[...LAGER4_PAIRS, ...LAGER4_TRIPLES].map((c) => c.join('+')), LAGER_BESTIMMT, 'mehrteilig', 'ausnahmewinkel'],
}

// Technische Mechanik (M11 Schritt 5a): Tätigkeit „Fachwerke“. „Aufbau“ und „Nullstäbe“ sind immer allein; „Knotenpunktverfahren“
// nimmt ab Stufe 3 manchmal die Nullstäbe und in Stufe 3 das Abzählen dazu (mech/trussJoint.ts, knotenBlocks)
export const FACHWERK_BLOCKS: readonly Block[] = [
  { id: 'aufbau', title: 'Aufbau und Bestimmtheit', note: 'Knoten, Stäbe und Lagerreaktionen zählen, f = 2k − s − a deuten, Stäbe versetzen, Fachwerke, die trotz f = 0 wackeln', group: 'tm-stabwerk' },
  { id: 'nullstab', title: 'Nullstäbe', note: 'die drei Regeln, alle Nullstäbe im Bild antippen, in Runden, Fallen am belasteten Knoten und am Lager, zwei Lastfälle', group: 'tm-stabwerk' },
  { id: 'knoten', title: 'Knotenpunktverfahren', note: 'Knoten freischneiden, Stabkräfte als Zug ansetzen, Zug oder Druck, Reihenfolge der Knoten, Stabkrafttabelle, größte Last, Last zwischen zwei Knoten', group: 'tm-stabwerk' },
]

const FACHWERK_SINGLE = ['aufbau', 'nullstab', 'knoten']

export const FACHWERK_PLAYABLE_COMBOS: Readonly<Record<1 | 2 | 3 | 4 | 5, readonly string[]>> = {
  1: FACHWERK_SINGLE,
  2: FACHWERK_SINGLE,
  3: [...FACHWERK_SINGLE, 'aufbau+knoten', 'nullstab+knoten', 'aufbau+nullstab+knoten'],
  4: [...FACHWERK_SINGLE, 'nullstab+knoten'],
  5: [...FACHWERK_SINGLE, 'nullstab+knoten'],
}

// Technische Mechanik (M11 Schritt 2a): Tätigkeit „Freischneiden“. Jede Aufgabe übt einen Baustein; ein Festlager als
// zweites Lager ist kein Baustein, sondern immer dabei (wie Fest- und Loslager bei den Lagerkräften). Stufe 3 (Schritt 2b-1)
// kombiniert: Eine Aufgabe hat einen Hauptbaustein und manchmal einen zweiten. Stufe 4 (Schritt 2c-1): zwei Teile mit Gelenk,
// immer mit dem Baustein „Gelenke und mehrere Teile“, dazu die Bausteine ihrer besonderen Lager (Einspannung, Pendelstütze,
// schräges Loslager, Seil, Feder, glatte Fläche; ein Fest- oder Loslager zählt nicht). Stufe 5 seit Schritt 2c-2; „Vom echten
// Ding zum Modell“ (Schritt 2d-1) in den Stufen 1 bis 3, immer allein; in den Stufen 4 und 5 Dinge aus mehreren Teilen (Schritt 2d-2a).
export const FREI_BLOCKS: readonly Block[] = [
  { id: 'lagerarten', title: 'Lager', note: 'Festlager, Loslager auch schräg, Einspannung, Pendelstütze; Wertigkeit', group: 'tm-schnitt' },
  { id: 'seilefedern', title: 'Seile, Rollen und Federn', note: 'Seil nur auf Zug, Seil über eine feste Rolle, Feder', group: 'tm-schnitt' },
  { id: 'kontakt', title: 'Glatte Berührung', note: 'senkrecht zur Berührfläche, nur Druck; Ecke an der Wand, Balken auf einer Kante', group: 'tm-schnitt' },
  { id: 'gelenke', title: 'Gelenke und mehrere Teile', note: 'ganzes Tragwerk oder im Gelenk getrennt, gegengleiche Gelenkkräfte', group: 'tm-teile' },
  { id: 'modell', title: 'Vom echten Ding zum Modell', note: 'Leiter, Brücke, Tür, Kran, Regal; ab Stufe 4 Halle, Dach, Stehleiter, Rohre: welches Lager wo, welche Last wo', group: 'tm-ding' },
]

const FREI_SINGLE = ['lagerarten', 'seilefedern', 'kontakt']
const FREI_MODELL = 'modell'
const FREI_PAIRS = ['lagerarten+seilefedern', 'lagerarten+kontakt', 'seilefedern+kontakt']
// Stufe 4: Gelenke allein oder mit den Bausteinen der besonderen Lager (mit Einspannung auch zwei, etwa Einspannung und Seil)
const FREI4 = ['gelenke', 'lagerarten+gelenke', 'seilefedern+gelenke', 'kontakt+gelenke', 'lagerarten+seilefedern+gelenke', 'lagerarten+kontakt+gelenke']

export const FREI_PLAYABLE_COMBOS: Readonly<Record<1 | 2 | 3 | 4 | 5, readonly string[]>> = {
  1: [...FREI_SINGLE, FREI_MODELL],
  2: [...FREI_SINGLE, FREI_MODELL],
  3: [...FREI_SINGLE, ...FREI_PAIRS, FREI_MODELL],
  // „Vom echten Ding zum Modell“ ab Stufe 4 mit Dingen aus mehreren Teilen (Schritt 2d-2a), immer allein
  4: [...FREI4, FREI_MODELL],
  // Stufe 5 (M11 Schritt 2c-2a): drei Teile mit zwei Gelenken, besondere Lager wie in Stufe 4; seit Schritt 2c-2b dazu Walzen und
  // Stehleiter (Seil und glatte Berührung zusammen)
  5: [...FREI4, 'seilefedern+kontakt+gelenke', FREI_MODELL],
}

// Physik (M10): Tätigkeit „Einheiten und Messwerte“. Seit Schritt 1a-1 „Einheiten umrechnen“ und „Vorsätze“, seit 1a-2
// „Einheiten prüfen“ und „Temperatur“, seit 1b-1 „Signifikante Stellen“, seit 1b-2a „Messreihen“, seit 1b-2b
// „Messabweichungen“, seit 1b-3 „Skalare und Vektoren“ (Id „verschiebungen“). Jede
// Aufgabe gehört zu genau einem Baustein, Nummern wie in Chemie (ohne Baustein in der Nummer, engine/quiz/numbers.ts).
export const EINHEITEN_BLOCKS: readonly Block[] = [
  { id: 'umrechnen', title: 'Einheiten umrechnen', note: 'km/h, Zeit, Flächen, Volumen, Drehzahl, Dichte, alte Einheiten', group: 'phys-einheiten' },
  { id: 'vorsaetze', title: 'Vorsätze und Zehnerpotenzen', note: 'Kilo bis Piko, Vorsatz wechseln, in Formeln einsetzen', group: 'phys-einheiten' },
  { id: 'pruefen', title: 'Einheiten prüfen', note: 'SI-Basiseinheiten, Einheit einer Formel, welche Formel kann stimmen?', group: 'phys-einheiten' },
  { id: 'temperatur', title: 'Temperatur', note: 'Kelvin, Celsius, Fahrenheit, Temperaturänderungen', group: 'phys-einheiten' },
  { id: 'stellen', title: 'Signifikante Stellen', note: 'Stellen zählen, Genauigkeit einer Angabe, Ergebnis sinnvoll runden', group: 'phys-einheiten' },
  { id: 'messreihen', title: 'Messreihen', note: 'Mittelwert, Standardabweichung, Ergebnis mit Unsicherheit', group: 'phys-einheiten' },
  { id: 'abweichungen', title: 'Messabweichungen', note: 'zufällig oder systematisch, Zielscheibe, Gauß-Kurve, Anteile', group: 'phys-einheiten' },
  { id: 'verschiebungen', title: 'Skalare und Vektoren', note: 'Verschiebungen nach Himmelsrichtungen, Betrag und Richtung, Weg und Verschiebung', group: 'phys-einheiten' },
]

export const EINHEITEN_PLAYABLE_COMBOS: Readonly<Record<1 | 2 | 3 | 4 | 5, readonly string[]>> = {
  1: ['umrechnen', 'vorsaetze', 'pruefen', 'temperatur', 'stellen', 'messreihen', 'abweichungen', 'verschiebungen'],
  2: ['umrechnen', 'vorsaetze', 'pruefen', 'temperatur', 'stellen', 'messreihen', 'abweichungen', 'verschiebungen'],
  3: ['umrechnen', 'vorsaetze', 'pruefen', 'temperatur', 'stellen', 'messreihen', 'abweichungen', 'verschiebungen'],
  4: [],
  5: [],
}

// Physik (M10): Tätigkeit „Bewegungen“. Seit Schritt 2a-1 „Gleichförmige Bewegung“ (Strecke, Zeit, Geschwindigkeit, Ortsfunktion
// mit Kilometern und Uhrzeiten, mittlere Geschwindigkeit), seit 2a-2 „Beschleunigen und Bremsen“ (vier Grundformeln, Bremsen mit
// Vorzeichen, Anhalteweg, Faktorfragen), seit 2a-3 „Freier Fall und senkrechter Wurf“ (Achse nach oben, Gipfel, Wurf von einer Höhe
// mit quadratischer Gleichung), seit 2b-1 „Einholen und Treffen“ (zwei Körper, Ortsfunktionen gleichsetzen, Anfahren aus dem Stand,
// Fahrplan). Nummern wie in Chemie (ohne Baustein in der Nummer).
export const BEWEGUNG_BLOCKS: readonly Block[] = [
  { id: 'gleichfoermig', title: 'Gleichförmige Bewegung', note: 'Strecke, Zeit, Geschwindigkeit, Kilometer und Uhrzeiten, mittlere Geschwindigkeit', group: 'phys-bewegung' },
  { id: 'beschleunigt', title: 'Beschleunigen und Bremsen', note: 'die vier Grundformeln, Bremsweg und Anhalteweg, doppelte Geschwindigkeit', group: 'phys-bewegung' },
  { id: 'fall', title: 'Freier Fall und senkrechter Wurf', note: 'Fallzeit und Aufprall, Gipfel, Steig- und Flugzeit, Wurf von einer Höhe', group: 'phys-bewegung' },
  { id: 'einholen', title: 'Einholen und Treffen', note: 'zwei Körper, Ortsfunktionen gleichsetzen, späterer Start, Anfahren aus dem Stand, Fahrplan', group: 'phys-bewegung' },
  { id: 'abschnitte', title: 'Bewegung in Abschnitten', note: 'anfahren, gleichförmig, bremsen; Fallschirm und Rakete; Fahrt mit zwei Grenzen; Diagramme der Abschnitte', group: 'phys-bewegung' },
  { id: 'funktionen', title: 'Bewegungsfunktionen', note: 'Ortsfunktion ableiten, Geschwindigkeit integrieren mit Startwert, Umkehrpunkt, Messpunkte zur Bewegungsgleichung', group: 'phys-bewegung' },
]

export const BEWEGUNG_PLAYABLE_COMBOS: Readonly<Record<1 | 2 | 3 | 4 | 5, readonly string[]>> = {
  1: ['gleichfoermig', 'beschleunigt', 'fall', 'einholen', 'abschnitte', 'funktionen'],
  2: ['gleichfoermig', 'beschleunigt', 'fall', 'einholen', 'abschnitte', 'funktionen'],
  3: ['gleichfoermig', 'beschleunigt', 'fall', 'einholen', 'abschnitte', 'funktionen'],
  4: [],
  5: [],
}

// Physik (M10): Tätigkeit „Kräfte“. Seit Schritt 3a-1 „Freikörperbild“ (Kräfte antippen, resultierende Kraft, auf Klausurniveau
// Aufzug, Rolle, Lkw und Stapel) und „Newtons Axiome“ (Trägheitsprinzip, F = m a, Kraft und Gegenkraft). Nummern wie in Chemie.
export const KRAEFTE_BLOCKS: readonly Block[] = [
  { id: 'freikoerper', title: 'Freikörperbild', note: 'Kräfte antippen, Gegenkraft und Hangabtrieb erkennen, resultierende Kraft, Aufzug und Rolle', group: 'phys-kraefte' },
  { id: 'axiome', title: 'Newtons Axiome', note: 'Trägheitsprinzip, Kraft und Beschleunigung, Kraft und Gegenkraft, Inertialsystem', group: 'phys-kraefte' },
  { id: 'grundgesetz', title: 'Kraft und Beschleunigung', note: 'Kraft, Masse und Beschleunigung, Brems- und Antriebskraft aus Weg oder Zeit, Fahrwiderstand, Faktorfragen', group: 'phys-kraefte' },
  { id: 'gravitation', title: 'Gewicht und Gravitation', note: 'Masse und Gewichtskraft, g auf Mond und Planeten, Gravitationsgesetz mit dem Abstand der Mittelpunkte, Satelliten, Faktorfragen', group: 'phys-kraefte' },
  { id: 'zerlegen', title: 'Kräfte addieren und zerlegen', note: 'Kräfteparallelogramm, Kräfte im rechten und im schiefen Winkel, Komponenten, Gleichgewicht, Last an zwei Seilen, Umlenkrolle', group: 'phys-kraefte' },
  { id: 'rollen', title: 'Seile und Rollen', note: 'Körper auf dem Tisch über eine Rolle, auch mit Reibung, zwei Körper über einer Rolle, Seilkraft, Kette von Körpern am Seil, Haften oder Gleiten', group: 'phys-kraefte' },
  { id: 'federn', title: 'Federn', note: 'Hookesches Gesetz, Kennlinie, Länge der Feder, an beiden Enden gezogen, parallel und in Reihe, Ersatzfeder, Messreihe', group: 'phys-kraefte' },
  { id: 'ebene', title: 'Schiefe Ebene', note: 'Hangabtrieb und Normalkraft, Neigung aus Höhe und Länge oder Steigung in Prozent, Grenzwinkel, Haften oder Rutschen, Beschleunigung beim Gleiten, Kraft zum Hinaufziehen', group: 'phys-kraefte' },
  { id: 'reibung', title: 'Reibung', note: 'Haft-, Gleit- und Rollreibung, Reibung bei wachsender Zugkraft, Reibungszahl messen, Ausgleiten und Bremsen mit ABS, schräg gezogen oder gedrückt, Stick-Slip, Stribeck-Kurve', group: 'phys-kraefte' },
  { id: 'aufzug', title: 'Aufzug und Trägheitskräfte', note: 'Waage im Aufzug, Seilkraft, Gegengewicht, größte Beschleunigung am Seil, Fangvorrichtung, Trägheitskraft im Fahrzeug, Lot im Wagen, Ladung auf dem Lkw, d’Alembert', group: 'phys-kraefte' },
  { id: 'kreis', title: 'Kreisbewegung', note: 'Zentripetalbeschleunigung und Zentripetalkraft, Umlaufzeit und Drehzahl, Schnur reißt, Zentrifugalkraft mitbewegt, Kurvenfahrt mit Haftreibung, Drehscheibe, Kurve bei Nässe', group: 'phys-kraefte' },
]

export const KRAEFTE_PLAYABLE_COMBOS: Readonly<Record<1 | 2 | 3 | 4 | 5, readonly string[]>> = {
  1: ['freikoerper', 'axiome', 'grundgesetz', 'gravitation', 'zerlegen', 'rollen', 'federn', 'ebene', 'reibung', 'aufzug', 'kreis'],
  2: ['freikoerper', 'axiome', 'grundgesetz', 'gravitation', 'zerlegen', 'rollen', 'federn', 'ebene', 'reibung', 'aufzug', 'kreis'],
  3: ['freikoerper', 'axiome', 'grundgesetz', 'gravitation', 'zerlegen', 'rollen', 'federn', 'ebene', 'reibung', 'aufzug', 'kreis'],
  4: [],
  5: [],
}

// Physik (M10): Tätigkeit „Diagramme“. Seit Schritt 4a-1 „Steigung und Fläche“ (x-t-, v-t- und a-t-Diagramme lesen, Steigung,
// Fläche mit Vorzeichen, Weg und Verschiebung, über das Diagramm hinaus rechnen); seit 4a-2 „Sekante und Tangente“ (gekrümmte Kurven:
// mittlere Größe als Steigung der Sekante, momentane als Steigung der Tangente).
export const DIAGRAMME_BLOCKS: readonly Block[] = [
  { id: 'steigung-flaeche', title: 'Steigung und Fläche', note: 'Geschwindigkeit und Beschleunigung als Steigung, Verschiebung und Änderung der Geschwindigkeit als Fläche, unter der Zeitachse, Weg und Verschiebung, mittlere Geschwindigkeit, über das Diagramm hinaus', group: 'phys-diagramme' },
  { id: 'sekante-tangente', title: 'Sekante und Tangente', note: 'Gekrümmte Kurven: mittlere Geschwindigkeit und Beschleunigung als Steigung der Sekante, momentane als Steigung der Tangente, Umkehr, Einheiten umrechnen, Tangente parallel zur Sekante, Anfahren', group: 'phys-diagramme' },
]

export const DIAGRAMME_PLAYABLE_COMBOS: Readonly<Record<1 | 2 | 3 | 4 | 5, readonly string[]>> = {
  1: ['steigung-flaeche', 'sekante-tangente'],
  2: ['steigung-flaeche', 'sekante-tangente'],
  3: ['steigung-flaeche', 'sekante-tangente'],
  4: [],
  5: [],
}

export const BLOCK_CODES: Readonly<Record<string, number>> = {
  linear: 1,
  brueche: 2,
  wurzeln: 3,
  potenzen: 4,
  exp: 5,
  log: 6,
  quadratisch: 7,
  winkel: 8,
  hyperbel: 9,
  ableitung: 10,
  integral: 11,
  reihen: 12,
  grenzwert: 13,
  dgl: 14,
  det: 15,
  komplex: 16,
  vektoren: 17,
  // kein Baustein, sondern eine Sammlung: Aufgaben aus der Formelsammlung (formulas.ts, „formel.2-1")
  formel: 18,
  // kein Baustein, sondern eine Sammlung: Logarithmen auf beiden Seiten, verschiedene Basen (logEquationKinds.ts,
  // „logeq.2-4711", M6 Schritt 4b-2)
  logeq: 19,
  // kein Baustein, sondern eine Sammlung: Gleichungen mit Zahlen (numberEquationKinds.ts, „zahlen.2-4711", M6 Schritt 4b-3)
  zahlen: 20,
  // Tätigkeit „Vektoren“ (M7 Schritt 1): Rechnen und Länge („rechnen.1-4711“)
  rechnen: 21,
  // Tätigkeit „Vektoren“ (M7 Schritt 2): Skalarprodukt und Winkel („skalar.1-4711“)
  skalar: 22,
  // Tätigkeit „Vektoren“ (M7 Schritt 3a): Projektion und Zerlegung („projektion.1-4711“)
  projektion: 23,
  // Tätigkeit „Vektoren“ (M7 Schritt 3b): Kräfte („kraefte.1-4711“)
  kraefte: 24,
  // Tätigkeit „Vektoren“ (M7 Schritt 4a): Kreuzprodukt und Fläche („kreuz.1-4711“)
  kreuz: 25,
  // Tätigkeit „Vektoren“ (M7 Schritt 4b): Spatprodukt und Volumen („spat.1-4711“)
  spat: 26,
  // Tätigkeit „Vektoren“ (M7 Schritt 5): Linearkombination und Basis („basis.1-4711“)
  basis: 27,
  // Tätigkeit „Geraden und Ebenen“ (M7 Schritt 6): Geraden („gerade.1-4711“) und Ebenen („ebene.1-4711“)
  gerade: 28,
  ebene: 29,
  // M7 Schritt 7a: Lage („lage.1-4711“)
  lage: 30,
  // M7 Schritt 7b: Abstände („abstand.1-4711“) und Schnittwinkel („schnittwinkel.1-4711“)
  abstand: 31,
  schnittwinkel: 32,
  // Tätigkeit „Matrizen und Gleichungssysteme“ (M7 Schritt 8a): Matrizen rechnen („matrix.1-4711“)
  matrix: 33,
  // M7 Schritt 9a: Determinanten („determinante.1-4711“)
  determinante: 34,
  // M7 Schritt 10a: Gauß-Verfahren („gauss.1-4711“)
  gauss: 35,
  // M7 Schritt 11a: Cramersche Regel („cramer.1-4711“)
  cramer: 36,
  // M7 Schritt 11b: Gleichungssysteme mit Parameter („lgsparam.1-4711“)
  lgsparam: 37,
  // M7 Schritt 10c: Einsetzen, Gleichsetzen, Addieren („einsetzen.1-4711“)
  einsetzen: 38,
  // M7 Schritt 12a: Inverse Matrix („inverse.1-4711“)
  inverse: 39,
  // M7 Schritt 12b: Matrizengleichungen („matgleichung.1-4711“)
  matgleichung: 40,
  // Tätigkeit „Grenzwerte“ (M13 Schritt 3a): Einsetzen und Kürzen („kuerzen.1-4711“), L'Hospital („hospital.1-4711“),
  // Produkte und Differenzen („umformen.1-4711“), Einseitig („einseitig.1-4711“)
  kuerzen: 41,
  hospital: 42,
  umformen: 43,
  einseitig: 44,
  // Tätigkeit „Lagerkräfte“ (M11 Schritt 1a): „einzelkraft.1-4711“ usw.
  einzelkraft: 45,
  einzelmoment: 46,
  streckenlast: 47,
  einspannung: 48,
  // Tätigkeit „Ableiten“ (M13 Schritt 4a-1): neue Bausteine; Potenzen, e-Funktion, Logarithmus, Winkel- und
  // Hyperbelfunktionen haben ihre Nummer vom Umstellen („kette.3-4711“, „exp.1-4711“)
  arkus: 49,
  produkt: 50,
  quotient: 51,
  kette: 52,
  logarithmisch: 53,
  implizit: 54,
  zweite: 55,
  // M11 Schritt 1b-1 (ab Stufe 4): „schraeglager.4-4711“ usw. (49 bis 55 hatte schon M13 Schritt 4a-1)
  schraeglager: 56,
  seil: 57,
  rahmen: 58,
  // Tätigkeit „Freischneiden“ (M11 Schritt 2a): „lagerarten.1-4711“ usw.
  lagerarten: 59,
  seilefedern: 60,
  kontakt: 61,
  // Tätigkeit „Funktionen“ (M13 Schritt 5a-1): Umkehrfunktion („umkehr.3-4711“)
  umkehr: 62,
  // Freischneiden, Stufe 4 (M11 Schritt 2c-1): „gelenke.4-4711“
  gelenke: 63,
  // Freischneiden, „Vom echten Ding zum Modell“ (M11 Schritt 2d-1): „modell.2-4711“
  modell: 64,
  // Lagerkräfte, „Statische Bestimmtheit“ (M11 Schritt 3a): „bestimmt.2-4711“
  bestimmt: 65,
  // Lagerkräfte, „Mehrteilig mit Gelenk“ (M11 Schritt 3b): „mehrteilig.4-4711“
  mehrteilig: 66,
  ausnahmewinkel: 67,
  // Tätigkeit „Fachwerke“ (M11 Schritt 5a): „aufbau.1-4711“, „nullstab.1-4711“, „knoten.1-4711“
  aufbau: 68,
  nullstab: 69,
  knoten: 110,
  // M13 Schritt 5a-3: Definitionsbereich und Wertemenge („bereiche.3-4711“); Spur A nimmt ab hier Nummern ab 70, damit
  // sich die Spuren beim Zusammenführen nicht in die Quere kommen (62 musste schon einmal ausweichen)
  bereiche: 70,
  // M13 Schritt 5b-1: Graph ablesen („ablesen.3-4711“)
  ablesen: 71,
  // Tätigkeit „Terme umformen“ (M13 Schritt 5c-1): vorerst nur für die Auswahl; die Aufgaben behalten ihre alten Nummern
  // („3-4711“). Wurzeln, Winkel- und Hyperbelfunktionen, Grenzwerte und komplexe Zahlen haben ihre Nummer vom Umstellen.
  zahlenbrueche: 72,
  produkte: 73,
  ausklammern: 74,
  zerlegen: 75,
  doppelbrueche: 76,
  dritte: 77,
  expln: 78,
  partialbruch: 79,
  diffquot: 80,
  teleskop: 81,
  // M13 Schritt 5c-2a: Potenzgesetze („potenzgesetze.2-4711“)
  potenzgesetze: 82,
  // M13 Schritt 5c-2b: Wurzelgesetze („wurzelgesetze.2-4711“)
  wurzelgesetze: 83,
  // M13 Schritt 5c-3a: Logarithmengesetze („logarithmengesetze.2-4711“)
  logarithmengesetze: 84,
  // Tätigkeit „Funktion untersuchen“ (M13 Schritt 6a-1): die Frage, nach der die Nummer zuerst fragt („luecken.3-4711“,
  // „nullstellen.3-4711“); „gebrochen“ hat keine eigenen Nummern
  luecken: 86,
  nullstellen: 87,
  // M13 Schritt 6a-2: Frage „Vorzeichen“ („vorzeichen.3-4711“)
  vorzeichen: 88,
  // M13 Schritt 6b-1: Frage „Asymptoten und Randverhalten“ („asymptoten.3-4711“; 85 bleibt frei)
  asymptoten: 89,
  // M13 Schritt 6b-3: Frage „Skizze“ („skizze.3-4711“)
  skizze: 90,
  // M13 Schritt 7a: Frage „Tangenten“ („tangenten.3-4711“); „polynome“ und „efunktion“ haben keine eigenen Nummern
  tangenten: 91,
  // M13 Schritt 8a-1: Kurvendiskussion mit e und ln („diskussion.3-4711“; Funktion und Fragen aus der Nummer, curve/discTasks.ts)
  diskussion: 92,
  // M14 Schritt 4: „Graph ablesen“ geteilt, Arkustangens und Exponentialfunktion mit eigenen Nummern („arkustangens.3-4711“,
  // „exponential.3-4711“); die Schwingungen behalten „ablesen“
  arkustangens: 93,
  exponential: 94,
}
