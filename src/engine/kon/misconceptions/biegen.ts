import type { MisconceptionName } from '../../quiz/types.ts'

// Denkfehler „Biegen“ (M15 Schritt 5): Name (für den Fehlerkatalog) und die falsche Aussage, abgeleitet aus dem Stoff
// (docs/konstruktion/konstruktion-unterlagen.md, Abschnitt 3.5). Erklärungen in biegenWhy.ts, Rechenfehler in errorRulesBiegen.ts.
export const BIEGEN_MISCONCEPTIONS: readonly MisconceptionName[] = [
  // Bogen, Fehler, kleinster Radius
  { id: 'kon-mis-bi-seiten', name: 'Gedehnte und gestauchte Seite vertauscht', wrongText: 'Außen am Bogen wird das Blech gestaucht, innen gedehnt.' },
  { id: 'kon-mis-bi-kern', name: 'Elastischen Kern vergessen', wrongText: 'Beim Biegen verformt sich das Blech an jeder Stelle bleibend.' },
  { id: 'kon-mis-bi-neutral', name: 'Neutrale Faser falsch gedeutet', wrongText: 'Die neutrale Faser ist die Stelle, an der das Blech am stärksten gedehnt wird.' },
  { id: 'kon-mis-bi-scharf', name: 'Beliebig scharf gebogen', wrongText: 'Blech lässt sich ohne Schaden mit jedem noch so kleinen Radius biegen.' },
  { id: 'kon-mis-bi-dicke', name: 'Einfluss der Blechdicke vertauscht', wrongText: 'Dickes Blech verträgt einen engeren Bogen als dünnes.' },
  { id: 'kon-mis-bi-walz', name: 'Walzrichtung für unwichtig gehalten', wrongText: 'Wie die Biegekante zur Walzrichtung liegt, spielt keine Rolle.' },
  { id: 'kon-mis-bi-laengs', name: 'Günstige Lage zur Walzrichtung vertauscht', wrongText: 'Liegt die Biegekante längs zur Walzrichtung, darf der Bogen enger sein.' },
  { id: 'kon-mis-bi-fehler', name: 'Biegefehler verwechselt', wrongText: 'Jeder Biegefehler hat dieselbe Ursache.' },
  // Rückfederung
  { id: 'kon-mis-bi-bleibt', name: 'Rückfederung vergessen', wrongText: 'Das Blech behält genau den Winkel, den das Werkzeug ihm gibt.' },
  { id: 'kon-mis-bi-richtung', name: 'Richtung der Rückfederung vertauscht', wrongText: 'Nach dem Loslassen biegt sich das Blech von selbst noch ein Stück weiter.' },
  { id: 'kon-mis-bi-werkzeugradius', name: 'Radius am Werkzeug nicht angepasst', wrongText: 'Der Radius am Werkzeug ist genauso groß wie der am fertigen Teil.' },
  { id: 'kon-mis-bi-weich', name: 'Einfluss der Festigkeit vertauscht', wrongText: 'Weiches Blech federt stärker zurück als hochfestes.' },
  { id: 'kon-mis-bi-emodul', name: 'Einfluss des E-Moduls vertauscht', wrongText: 'Je größer der E-Modul, desto stärker federt das Blech zurück.' },
  { id: 'kon-mis-bi-verhaeltnis', name: 'Einfluss von Radius und Dicke vertauscht', wrongText: 'Ein enger Bogen in dickem Blech federt am stärksten zurück.' },
  { id: 'kon-mis-bi-winkel', name: 'Biegewinkel und Öffnungswinkel verwechselt', wrongText: 'Der Biegewinkel ist der Winkel zwischen den beiden Schenkeln.' },
  // Zuschnitt
  { id: 'kon-mis-bi-summe', name: 'Außenmaße einfach zusammengezählt', wrongText: 'Der Zuschnitt ist so lang wie alle Außenmaße zusammen.' },
  { id: 'kon-mis-bi-zugabe', name: 'Ausgleichswert dazugezählt', wrongText: 'Für jede Biegung braucht der Zuschnitt etwas mehr Länge als die Außenmaße.' },
  { id: 'kon-mis-bi-hoch', name: 'Biegerichtung vertauscht', wrongText: 'Ob nach oben oder nach unten gebogen wird, ändert am Teil nichts.' },
  { id: 'kon-mis-bi-lage', name: 'Biegelinien falsch zugeordnet', wrongText: 'Wo die Biegelinien im Zuschnitt liegen, ist für die Form des Teils egal.' },
]
