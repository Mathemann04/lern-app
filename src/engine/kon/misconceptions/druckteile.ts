import type { MisconceptionName } from '../../quiz/types.ts'

// Denkfehler „Gestaltung von 3D-Druck-Teilen“ (M15 Schritt 9): Name und falsche Aussage, abgeleitet aus dem Stoff (docs/konstruktion/). Erklärungen in
// druckteileWhy.ts, Rechenfehler in errorRulesDruck.ts.
export const DRUCKTEILE_MISCONCEPTIONS: readonly MisconceptionName[] = [
  // Überhang, Brücke, Auskragung
  { id: 'kon-mis-dt-winkel', name: 'Winkel des Überhangs von der falschen Seite gemessen', wrongText: 'Der Winkel eines Überhangs zählt von der Senkrechten aus.' },
  { id: 'kon-mis-dt-bruecke', name: 'Brücke und Auskragung verwechselt', wrongText: 'Eine Auskragung darf genauso lang sein wie eine Brücke.' },
  { id: 'kon-mis-dt-grenze', name: 'Grenze eines anderen Druckers übernommen', wrongText: 'Die Grenzen für Überhänge sind bei jedem Drucker gleich.' },
  { id: 'kon-mis-dt-immer', name: 'Stütze unter jede Unterseite gesetzt', wrongText: 'Jede Unterseite, die nicht auf dem Druckbett liegt, braucht eine Stütze.' },
  { id: 'kon-mis-dt-luft', name: 'In die Luft gedruckt', wrongText: 'Der Strang bleibt auch dann an seinem Platz, wenn unter ihm nichts ist.' },
  { id: 'kon-mis-dt-stuetze', name: 'Stützen als erste Lösung gewählt', wrongText: 'Wo etwas übersteht, sind Stützen immer die beste Lösung.' },
  { id: 'kon-mis-dt-abhilfe', name: 'Fehler der Zeichnung am Drucker beheben wollen', wrongText: 'Eine ungünstige Form gleicht man aus, indem man langsamer druckt.' },
  // Lage, Last, Füllung
  { id: 'kon-mis-dt-last', name: 'Kraft quer zu den Schichten zugelassen', wrongText: 'Am meisten hält ein Druckteil, wenn die Kraft die Schichten auseinanderzieht.' },
  { id: 'kon-mis-dt-hoehe', name: 'Hohe Lage für schneller gehalten', wrongText: 'Stehend ist ein Teil schneller gedruckt, weil es weniger Platz auf dem Bett braucht.' },
  { id: 'kon-mis-dt-auflage', name: 'Haftung auf dem Druckbett unterschätzt', wrongText: 'Je kleiner die Auflage auf dem Druckbett ist, desto weniger verzieht sich das Teil.' },
  { id: 'kon-mis-dt-fuellung', name: 'Füllung falsch gewählt', wrongText: 'Jedes Druckteil muss innen ganz voll sein, sonst hält es nicht.' },
  { id: 'kon-mis-dt-genau', name: 'Enge Toleranz statt Nacharbeit verlangt', wrongText: 'Wer die Toleranz in der Zeichnung eng genug wählt, bekommt ein genaues Druckteil.' },
  // Löcher, Spalte, Gewinde, Kanten
  { id: 'kon-mis-dt-loch', name: 'Gedrucktes Loch für maßhaltig gehalten', wrongText: 'Ein gedrucktes Loch hat genau den gezeichneten Durchmesser.' },
  { id: 'kon-mis-dt-tropfen', name: 'Liegende Bohrung rund gedruckt', wrongText: 'Eine liegende Bohrung wird rund gezeichnet am genauesten.' },
  { id: 'kon-mis-dt-gewinde', name: 'Tragendes Gewinde mitgedruckt', wrongText: 'Ein Gewinde, das oft gelöst wird und viel trägt, druckt man am besten gleich mit.' },
  { id: 'kon-mis-dt-spalt', name: 'Spalt zwischen beweglichen Teilen vergessen', wrongText: 'Zwei ineinander gedruckte Teile bewegen sich auch ohne Spalt.' },
  { id: 'kon-mis-dt-wand', name: 'Wanddicke nicht auf die Bahnen abgestimmt', wrongText: 'Jede Wanddicke lässt sich drucken, die Düse passt ihre Breite an.' },
  { id: 'kon-mis-dt-kante', name: 'Radius unten am Druckbett gewählt', wrongText: 'An der Unterkante ist ein Radius günstiger als eine Fase.' },
  { id: 'kon-mis-dt-innen', name: 'Innenecke scharf gelassen', wrongText: 'Beim Drucken dürfen innere Ecken scharf bleiben, weil kein Fräser hineinmuss.' },
  { id: 'kon-mis-dt-hohl', name: 'Öffnung im Hohlraum vergessen', wrongText: 'Ein Hohlraum braucht keine Öffnung, das Pulver darin stört nicht.' },
  { id: 'kon-mis-dt-fein', name: 'Schrift und Einzelheiten zu fein gezeichnet', wrongText: 'Schrift darf beliebig fein sein, der Drucker bildet jede Linie ab.' },
]
