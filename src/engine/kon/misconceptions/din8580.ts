import type { MisconceptionName } from '../../quiz/types.ts'

// Denkfehler „Einteilung nach DIN 8580“ (M15 Schritt 7): Name und falsche Aussage, abgeleitet aus dem Stoff (docs/konstruktion/, Einteilung der
// Fertigungsverfahren). Erklärungen in din8580Why.ts.
export const DIN_MISCONCEPTIONS: readonly MisconceptionName[] = [
  // Hauptgruppen und Zusammenhalt
  { id: 'kon-mis-din-zusammenhalt', name: 'Zusammenhalt falsch beurteilt', wrongText: 'Beim Umformen wird der Zusammenhalt vermindert.' },
  { id: 'kon-mis-din-schaffen', name: 'Schaffen und Vermehren verwechselt', wrongText: 'Beim Fügen wird der Zusammenhalt geschaffen.' },
  { id: 'kon-mis-din-nur-fuegen', name: 'Schicht zählt nicht als Vermehren', wrongText: 'Nur beim Fügen wird der Zusammenhalt vermehrt.' },
  { id: 'kon-mis-din-ur-um', name: 'Urformen und Umformen verwechselt', wrongText: 'Schmieden gehört zum Urformen.' },
  { id: 'kon-mis-din-trennen-um', name: 'Umformen und Trennen verwechselt', wrongText: 'Scherschneiden gehört zum Umformen.' },
  { id: 'kon-mis-din-schicht-fuegen', name: 'Beschichten und Fügen verwechselt', wrongText: 'Lackieren gehört zum Fügen.' },
  { id: 'kon-mis-din-stoff', name: 'Stoffeigenschaften übersehen', wrongText: 'Härten gehört zum Umformen.' },
  { id: 'kon-mis-din-druck', name: '3D-Druck falsch eingeordnet', wrongText: '3D-Drucken gehört zum Beschichten.' },
  { id: 'kon-mis-din-werkzeug', name: 'Nach dem Hilfsmittel statt nach dem Zweck eingeteilt', wrongText: 'Nieten gehört zum Umformen.' },
  { id: 'kon-mis-din-nummer', name: 'Nummer als Reihenfolge gelesen', wrongText: 'Die Nummern der Hauptgruppen geben die Reihenfolge in der Fertigung an.' },
  // Gruppen
  { id: 'kon-mis-din-spannung', name: 'Gruppe beim Umformen verwechselt', wrongText: 'Tiefziehen gehört zum Zugumformen.' },
  { id: 'kon-mis-din-schneide', name: 'Bestimmte und unbestimmte Schneide verwechselt', wrongText: 'Drehen ist Spanen mit geometrisch unbestimmter Schneide.' },
  { id: 'kon-mis-din-abtragen', name: 'Abtragen und Spanen verwechselt', wrongText: 'Laserschneiden gehört zum Spanen.' },
  { id: 'kon-mis-din-zerlegen', name: 'Zerteilen und Zerlegen verwechselt', wrongText: 'Zerteilen und Zerlegen bedeuten dasselbe.' },
  { id: 'kon-mis-din-spaene', name: 'Trennen nur mit Spänen', wrongText: 'Beim Trennen fallen immer Späne an.' },
  { id: 'kon-mis-din-fuegeart', name: 'Gruppe beim Fügen verwechselt', wrongText: 'Schrauben gehört zum Fügen durch Umformen.' },
  // Prozessketten
  { id: 'kon-mis-din-kette', name: 'Schritt ohne seine Vorarbeit', wrongText: 'In einer Prozesskette ist die Reihenfolge egal.' },
  { id: 'kon-mis-din-fein-zuerst', name: 'Feinarbeit vor dem Härten', wrongText: 'Geschliffen wird vor dem Härten.' },
  { id: 'kon-mis-din-schicht-frueh', name: 'Zu früh beschichtet', wrongText: 'Lackieren kann man auch vor dem Schweißen.' },
  { id: 'kon-mis-din-menge', name: 'Nur ein richtiger Weg', wrongText: 'Für jedes Teil gibt es genau einen richtigen Weg, egal bei welcher Stückzahl.' },
]
