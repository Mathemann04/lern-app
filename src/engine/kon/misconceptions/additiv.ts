import type { MisconceptionName } from '../../quiz/types.ts'

// Denkfehler „Additive Fertigungsverfahren“ (M15 Schritt 9): Name und falsche Aussage, abgeleitet aus dem Stoff (docs/konstruktion/). Erklärungen in
// additivWhy.ts, Rechenfehler in errorRulesDruck.ts.
export const ADDITIV_MISCONCEPTIONS: readonly MisconceptionName[] = [
  // Verfahren einordnen
  { id: 'kon-mis-ad-pulver', name: 'Pulver verkleben und verschmelzen verwechselt', wrongText: 'In jedem Pulverbett wird das Pulver geschmolzen.' },
  { id: 'kon-mis-ad-harz', name: 'Harz im Becken und Harz in Tropfen verwechselt', wrongText: 'Wo mit Harz gedruckt wird, steht das Teil immer in einem Becken.' },
  { id: 'kon-mis-ad-duese', name: 'Verfahren mit Düse verwechselt', wrongText: 'Wo eine Düse im Spiel ist, handelt es sich immer um Materialextrusion.' },
  { id: 'kon-mis-ad-prinzip', name: 'Prinzip des Verfahrens verwechselt', wrongText: 'Alle 3D-Drucker schmelzen einen Kunststoffdraht.' },
  { id: 'kon-mis-ad-stuetzen', name: 'Stützen am falschen Verfahren erwartet', wrongText: 'Jedes Druckverfahren braucht Stützen unter einem Überhang.' },
  { id: 'kon-mis-ad-metall', name: 'Stützen beim Metalldruck vergessen', wrongText: 'Beim Laserschmelzen von Metall trägt das Pulver das Teil, Stützen gibt es dort nie.' },
  { id: 'kon-mis-ad-gruppe', name: 'Additive Fertigung falsch eingeordnet', wrongText: 'Weil Schichten verbunden werden, gehört der 3D-Druck zum Fügen.' },
  { id: 'kon-mis-ad-ablauf', name: 'Weg vom Modell zum Druck vertauscht', wrongText: 'Der Drucker liest die Konstruktion direkt, einen Zwischenschritt braucht es nicht.' },
  { id: 'kon-mis-ad-fertig', name: 'Nacharbeit vergessen', wrongText: 'Ein gedrucktes Teil ist direkt aus dem Drucker einbaufertig.' },
  { id: 'kon-mis-ad-serie', name: 'Für große Serien gehalten', wrongText: 'Je größer die Serie, desto mehr lohnt sich der 3D-Druck.' },
  { id: 'kon-mis-ad-wahl', name: 'Wichtigste Forderung übersehen', wrongText: 'Welches Verfahren man nimmt, entscheidet allein die Größe des Teils.' },
  { id: 'kon-mis-ad-richtung', name: 'In allen Richtungen gleich fest', wrongText: 'Ein FDM-Teil hält in jeder Richtung gleich viel aus.' },
  // Werkstoffe und Kosten
  { id: 'kon-mis-ad-stufe', name: 'Stufe des Kunststoffs verwechselt', wrongText: 'PLA und ABS sind Hochleistungskunststoffe.' },
  { id: 'kon-mis-ad-amorph', name: 'Amorph und teilkristallin vertauscht', wrongText: 'Amorph heißt, dass die Ketten geordnet nebeneinanderliegen.' },
  { id: 'kon-mis-ad-temperatur', name: 'Druckte Hochleistungskunststoffe kälter', wrongText: 'Je hochwertiger der Kunststoff ist, desto kälter darf die Düse sein.' },
  { id: 'kon-mis-ad-teuer', name: 'Falschen Grund für den Preis genannt', wrongText: 'Hochleistungskunststoffe sind nur teuer, weil von ihnen mehr Draht ins Teil geht.' },
  { id: 'kon-mis-ad-besser', name: 'Teuersten Kunststoff für den besten gehalten', wrongText: 'Der teuerste Kunststoff ist für jedes Teil die beste Wahl.' },
  { id: 'kon-mis-ad-stueck', name: 'Stückkosten wie beim Spritzgießen erwartet', wrongText: 'Beim 3D-Druck sinken die Kosten je Stück mit der Menge stark.' },
  { id: 'kon-mis-ad-umwandeln', name: 'Stückkosten der Verfahren vertauscht', wrongText: 'Spritzgießen ist schon bei wenigen Stücken das billigste Verfahren.' },
  // Schichten, Druckzeit, Toleranz
  { id: 'kon-mis-ad-schicht', name: 'Nur Vorteile dünner Schichten gesehen', wrongText: 'Dünne Schichten machen das Teil besser und kosten nichts.' },
  { id: 'kon-mis-ad-schnell', name: 'Dünne Schichten für schneller gehalten', wrongText: 'Mit dünneren Schichten ist der Druck schneller fertig.' },
  { id: 'kon-mis-ad-stufen', name: 'Stufen an Schrägen falsch erklärt', wrongText: 'Mit dünneren Schichten werden die Stufen an einer Schräge größer.' },
  { id: 'kon-mis-ad-genau', name: 'Passgenaue Teile erwartet', wrongText: 'Zwei gedruckte Teile passen ohne Spiel und ohne Nacharbeit genau ineinander.' },
]
