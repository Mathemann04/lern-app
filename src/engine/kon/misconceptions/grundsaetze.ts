import type { MisconceptionName } from '../../quiz/types.ts'

// Denkfehler „Grundsätze des Gestaltens“ (M15 Schritt 7): Name und falsche Aussage, abgeleitet aus dem Stoff (docs/konstruktion/, Grundsätze und
// Nachhaltigkeit). Erklärungen in grundsaetzeWhy.ts.
export const GRUND_MISCONCEPTIONS: readonly MisconceptionName[] = [
  // Anforderungen und Zielkonflikte
  { id: 'kon-mis-gs-anforderung', name: 'Anforderungen verwechselt', wrongText: 'Montagegerecht heißt, dass ein Teil große Kräfte aushält.' },
  { id: 'kon-mis-gs-funktion', name: 'Nur an eine Anforderung gedacht', wrongText: 'Wenn die Funktion stimmt, ist ein Teil immer gut gestaltet.' },
  { id: 'kon-mis-gs-konflikt', name: 'Zielkonflikt übersehen', wrongText: 'Eine gute Konstruktion erfüllt alle Anforderungen gleich gut.' },
  // Kosten
  { id: 'kon-mis-gs-kosten', name: 'Kosten festlegen und verursachen verwechselt', wrongText: 'Die Konstruktion hat kaum Einfluss auf die Kosten.' },
  { id: 'kon-mis-gs-spaet', name: 'Zu spät an die Kosten gedacht', wrongText: 'Um die Kosten kümmert man sich, wenn die Zeichnung fertig ist.' },
  { id: 'kon-mis-gs-preis', name: 'Preis vom Aufwand her gedacht', wrongText: 'Die Zielkosten ergeben sich aus dem Aufwand plus Gewinn.' },
  { id: 'kon-mis-gs-stueckzahl', name: 'Stückzahl beim Aufwand vergessen', wrongText: 'Der Aufwand in der Konstruktion lohnt sich vor allem bei Einzelstücken.' },
  { id: 'kon-mis-gs-vielfalt', name: 'Unnötige Vielfalt', wrongText: 'Jede Schraube sollte eine eigene Größe haben.' },
  // Toleranz und Oberfläche
  { id: 'kon-mis-gs-feiner', name: 'Feiner ist immer besser', wrongText: 'Eine Toleranz soll so eng wie möglich sein.' },
  { id: 'kon-mis-gs-grob', name: 'Gröber als erlaubt', wrongText: 'Eine Toleranz darf gröber sein, als es die Funktion verträgt.' },
  { id: 'kon-mis-gs-ueberall', name: 'Überall fein bearbeitet', wrongText: 'Eine Welle muss auf ganzer Länge geschliffen werden.' },
  { id: 'kon-mis-gs-flaeche', name: 'Große Fläche statt schmaler Auflagen', wrongText: 'Eine Auflage soll auf ganzer Fläche bearbeitet sein.' },
  { id: 'kon-mis-gs-rauheit', name: 'Rauheit vom Verfahren getrennt gedacht', wrongText: 'Die Rauheit hängt nicht vom Verfahren ab.' },
  { id: 'kon-mis-gs-langloch', name: 'Langloch nicht verstanden', wrongText: 'Ein Langloch hält fester als ein rundes Loch.' },
  { id: 'kon-mis-gs-verguetung', name: 'Feine Maße zu früh gefertigt', wrongText: 'Enge Maße fertigt man am besten vor dem Vergüten.' },
  // Nachhaltigkeit
  { id: 'kon-mis-gs-leicht', name: 'Nachhaltig heißt nur leicht', wrongText: 'Nachhaltig gestalten heißt leicht bauen.' },
  { id: 'kon-mis-gs-vermeiden', name: 'Vermeiden vergessen', wrongText: 'Vermeiden und wieder benutzen sind dasselbe.' },
  { id: 'kon-mis-gs-wieder-recyceln', name: 'Wieder benutzen und Recyceln verwechselt', wrongText: 'Eine Flasche neu zu befüllen ist Recyceln.' },
  { id: 'kon-mis-gs-verbrennen', name: 'Verbrennen zu hoch bewertet', wrongText: 'Verbrennen ist besser als Recyceln.' },
  { id: 'kon-mis-gs-rangfolge', name: 'Rangfolge am Lebensende vertauscht', wrongText: 'Deponieren ist besser als Verbrennen.' },
  { id: 'kon-mis-gs-recyceln', name: 'Recyceln für die beste Lösung gehalten', wrongText: 'Recyceln ist die beste Lösung für alten Abfall.' },
  { id: 'kon-mis-gs-prinzip', name: 'Prinzipien der Nachhaltigkeit verwechselt', wrongText: 'Eine Dichtung aus Kork spart Energie.' },
  { id: 'kon-mis-gs-mischen', name: 'Werkstoffe unlösbar gemischt', wrongText: 'Fest verklebte Werkstoffe stören beim Recyceln nicht.' },
  { id: 'kon-mis-gs-kennzeichen', name: 'Werkstoff nicht gekennzeichnet', wrongText: 'Kunststoffe erkennt man beim Sortieren an der Farbe.' },
  { id: 'kon-mis-gs-neu', name: 'Neu kaufen statt reparieren', wrongText: 'Ein neues Gerät ist immer besser als eine Reparatur.' },
  { id: 'kon-mis-gs-verschleiss', name: 'Teures Teil dem Verschleiß überlassen', wrongText: 'Eine Welle darf ruhig direkt im teuren Gehäuse reiben.' },
  { id: 'kon-mis-gs-spaene', name: 'Aus dem Vollen ohne Not', wrongText: 'Aus dem Vollen zu fräsen spart Material.' },
  { id: 'kon-mis-gs-nur-herstellung', name: 'Nur die Herstellung betrachtet', wrongText: 'Für die Umwelt zählt nur die Herstellung.' },
  { id: 'kon-mis-gs-gift', name: 'Problemstoff verharmlost', wrongText: 'Kleine Mengen Blei darf man ruhig verwenden.' },
]
