import type { MisconceptionName } from '../../quiz/types.ts'

// Denkfehler „Löten und Kleben“, Teil Löten (M15 Schritt 6; Kleben ergänzt Schritt 14): Name und falsche Aussage, abgeleitet aus dem Stoff
// (docs/konstruktion/, Fügeverfahren und Lötgerecht). Erklärungen in loetenWhy.ts.
export const LOETEN_MISCONCEPTIONS: readonly MisconceptionName[] = [
  // Verfahren und Lote
  { id: 'kon-mis-lo-schmilzt', name: 'Bauteil schmilzt beim Löten mit', wrongText: 'Beim Löten schmelzen auch die Bauteile auf.' },
  { id: 'kon-mis-lo-grenze', name: 'Grenze zwischen den Lötarten verwechselt', wrongText: 'Hartlöten beginnt schon bei $200$ °C.' },
  { id: 'kon-mis-lo-beginn', name: 'Beginn des Schmelzens statt ganz flüssig', wrongText: 'Für die Lötart zählt die Temperatur, bei der das Lot zu schmelzen beginnt.' },
  { id: 'kon-mis-lo-flussmittel', name: 'Aufgabe des Flussmittels verwechselt', wrongText: 'Das Flussmittel macht die Lötstelle fester.' },
  { id: 'kon-mis-lo-hitze', name: 'Betriebstemperatur vergessen', wrongText: 'Eine Lötstelle verträgt im Betrieb jede Hitze.' },
  { id: 'kon-mis-lo-verzug', name: 'Verzug beim Schweißen vergessen', wrongText: 'Beim Schweißen verzieht sich ein Teil weniger als beim Löten.' },
  { id: 'kon-mis-lo-werkstoff', name: 'Nur gleiche Werkstoffe verbunden', wrongText: 'Löten geht nur zwischen zwei gleichen Werkstoffen.' },
  { id: 'kon-mis-lo-weichhart', name: 'Weichlot und Hartlot verwechselt', wrongText: 'Weichlot trägt mehr als Hartlot.' },
  // Spalt und Gestalt
  { id: 'kon-mis-lo-kapillar', name: 'Saugwirkung des Spalts übersehen', wrongText: 'Das Lot läuft nur nach unten in den Spalt.' },
  { id: 'kon-mis-lo-breit', name: 'Breiten Spalt für günstig gehalten', wrongText: 'Je breiter der Spalt, desto leichter läuft das Lot hinein.' },
  { id: 'kon-mis-lo-eng', name: 'Teile ohne Spalt gefügt', wrongText: 'Am besten hält es, wenn die Teile vor dem Löten fest ineinandergepresst sind.' },
  { id: 'kon-mis-lo-ungleich', name: 'Ungleichen Spalt übersehen', wrongText: 'Ob der Spalt überall gleich breit ist, spielt keine Rolle.' },
  { id: 'kon-mis-lo-mehr', name: 'Mit mehr Lot gelöst', wrongText: 'Eine ungünstige Lötstelle rettet man mit viel Lot.' },
  { id: 'kon-mis-lo-stumpf', name: 'Zu wenig Lötfläche', wrongText: 'Bleche lötet man am besten Kante an Kante.' },
  { id: 'kon-mis-lo-lang', name: 'Überlappung länger als nötig', wrongText: 'Doppelte Überlappung heißt doppelte Tragkraft.' },
  { id: 'kon-mis-lo-luft', name: 'Weg für Luft und Flussmittel vergessen', wrongText: 'Luft und Flussmittel dürfen im Sackloch eingesperrt sein.' },
  { id: 'kon-mis-lo-nut', name: 'Hohlraum im Spalt übersehen', wrongText: 'Eine Rille im Spalt füllt sich beim Löten von selbst.' },
  { id: 'kon-mis-lo-lage', name: 'Lage des Teils nicht festgelegt', wrongText: 'Teile bleiben beim Löten von allein an ihrem Platz.' },
]
