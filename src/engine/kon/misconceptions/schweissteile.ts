import type { MisconceptionName } from '../../quiz/types.ts'

// Denkfehler „Gestaltung von Schweißverbindungen“ (M15 Schritt 6): Name und falsche Aussage, abgeleitet aus dem Stoff (docs/konstruktion/,
// Schweißgerecht). Erklärungen in schweissteileWhy.ts, Rechenfehler in errorRulesSchweissteile.ts.
export const SCHWEISSTEILE_MISCONCEPTIONS: readonly MisconceptionName[] = [
  // Nähte und Bleche
  { id: 'kon-mis-sn-haeufen', name: 'Nähte an einer Stelle gehäuft', wrongText: 'Wo sich viele Nähte treffen, hält das Teil am besten.' },
  { id: 'kon-mis-sn-gegenueber', name: 'Wärme von beiden Seiten vergessen', wrongText: 'An einem dünnen Blech stellt man Rippen am besten genau gegenüber.' },
  { id: 'kon-mis-sn-zugang', name: 'Platz für den Brenner vergessen', wrongText: 'An jede Stelle kommt man mit dem Brenner irgendwie heran.' },
  { id: 'kon-mis-sn-flaeche', name: 'Naht in eine bearbeitete Fläche gelegt', wrongText: 'Eine Naht darf ruhig in der Fläche liegen, die später gefräst wird.' },
  { id: 'kon-mis-sn-dicke', name: 'Dick und dünn ohne Übergang verbunden', wrongText: 'Ein dickes und ein dünnes Blech lassen sich ohne Weiteres verschweißen.' },
  { id: 'kon-mis-sn-hohl', name: 'Eingeschlossene Luft vergessen', wrongText: 'Einen Hohlraum schweißt man vor dem Glühen am besten ganz dicht zu.' },
  { id: 'kon-mis-sn-kante', name: 'Biegen statt Schweißen übersehen', wrongText: 'Ob man eine Blechkante biegt oder schweißt, macht keinen Unterschied.' },
  { id: 'kon-mis-sn-guss', name: 'Billiges Halbzeug übersehen', wrongText: 'Einzelteile für Schweißteile gießt oder dreht man am besten aus dem Vollen.' },
  { id: 'kon-mis-sn-absatz', name: 'Arbeitsgang an jedem Stück für günstig gehalten', wrongText: 'Ein angedrehter Absatz ist immer billiger als eine Vorrichtung.' },
  // Nahtdicke
  { id: 'kon-mis-sn-dick', name: 'Schweißgut der dicken Naht unterschätzt', wrongText: 'Eine doppelt so dicke Naht braucht genau doppelt so viel Schweißgut.' },
  { id: 'kon-mis-sn-gleich', name: 'Dicke und Länge für gleichwertig gehalten', wrongText: 'Gleiche Tragfläche heißt auch gleich viel Schweißgut.' },
  { id: 'kon-mis-sn-sicher', name: 'Dick mit sicher verwechselt', wrongText: 'Je dicker die Naht, desto besser das Schweißteil.' },
  // Verzug
  { id: 'kon-mis-sn-richtung', name: 'In die falsche Richtung verzogen', wrongText: 'Kalt wölbt sich die Nahtseite nach außen.' },
  { id: 'kon-mis-sn-ablauf', name: 'Zustände beim Verzug vertauscht', wrongText: 'Solange die Naht heiß ist, bleibt das Teil gerade.' },
  { id: 'kon-mis-sn-zurueck', name: 'Bleibenden Verzug übersehen', wrongText: 'Nach dem Abkühlen ist das Teil wieder so gerade wie vorher.' },
  { id: 'kon-mis-sn-welle', name: 'Wellen statt eines Bogens erwartet', wrongText: 'Eine lange Naht macht das Teil wellig.' },
  { id: 'kon-mis-sn-einseitig', name: 'Nähte nur auf einer Seite', wrongText: 'Für den Verzug ist es egal, auf welcher Seite die Nähte liegen.' },
  { id: 'kon-mis-sn-kurz', name: 'Lange Naht in einem Zug geschweißt', wrongText: 'Eine lange Naht schweißt man gegen Verzug in einem Zug durch.' },
  // Vergleichen und entscheiden
  { id: 'kon-mis-sn-teile', name: 'Arbeit je Einzelteil unterschätzt', wrongText: 'Ob ein Schweißteil aus zwei oder sechs Teilen besteht, ist für die Kosten egal.' },
  { id: 'kon-mis-sn-vorteil', name: 'Merkmal der falschen Ausführung zugeschrieben', wrongText: 'Was für beide Ausführungen gilt, spricht für eine von ihnen.' },
  { id: 'kon-mis-sn-stueck', name: 'Lage und Stückzahl nicht beachtet', wrongText: 'Die beste Ausführung hängt nicht von der Stückzahl ab.' },
  { id: 'kon-mis-sn-sorgfalt', name: 'Mit Vorsicht oder Nacharbeit gelöst', wrongText: 'Wer sorgfältig arbeitet, kann sich eine schweißgerechte Gestalt sparen.' },
]
