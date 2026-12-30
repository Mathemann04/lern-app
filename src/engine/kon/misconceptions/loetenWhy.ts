import type { Explanation } from '../../quiz/types.ts'

// „Warum ist das falsch?“ je Denkfehler in „Löten und Kleben“ (M15 Schritt 6), in zwei Längen: benennt den Fehler und zeigt die Regel, nennt
// aber nicht die richtige Antwort der Frage.
const e = (detailed: string, short: string): Explanation => ({ detailed, short })
export const LOETEN_WHY: Readonly<Record<string, Explanation>> = {
  'kon-mis-lo-schmilzt': e('Das wäre Schweißen. Vergleiche, bei welcher Temperatur ein Lot flüssig wird und bei welcher Kupfer oder Stahl.', 'Das wäre Schweißen.'),
  'kon-mis-lo-grenze': e('Die drei Lötarten trennen zwei feste Temperaturen. Prüf, auf welcher Seite dieses Lot liegt.', 'Die drei Lötarten trennen zwei feste Temperaturen.'),
  'kon-mis-lo-beginn': e('Ein Lot schmilzt über einen Bereich. Solange noch feste Teilchen darin sind, zieht es sich nicht richtig in den Spalt. Welches Ende des Bereichs zählt also?', 'Welches Ende des Schmelzbereichs zählt?'),
  'kon-mis-lo-flussmittel': e('Das Flussmittel bleibt nicht in der Verbindung, das Lot verdrängt es. Überlege, was es vorher an der Oberfläche tut.', 'Das Lot verdrängt das Flussmittel wieder.'),
  'kon-mis-lo-hitze': e('Was beim Löten flüssig wurde, wird bei dieser Temperatur wieder flüssig. Vergleiche mit der Wärme im Betrieb.', 'Was flüssig wurde, wird bei dieser Temperatur wieder flüssig.'),
  'kon-mis-lo-verzug': e('Verzug entsteht, wenn eine schmale Stelle sehr heiß wird und der Rest kalt bleibt. Bei welchem Verfahren ist das so?', 'Verzug entsteht, wenn nur eine schmale Stelle sehr heiß wird.'),
  'kon-mis-lo-werkstoff': e('Überlege, ob sich die Werkstoffe der beiden Teile beim Löten überhaupt vermischen müssen.', 'Müssen sich die Werkstoffe der Teile vermischen?'),
  'kon-mis-lo-weichhart': e('Lötzinn lässt sich viel leichter biegen als Messinglot. Überlege, was das für die Lötfläche heißt.', 'Lötzinn lässt sich viel leichter biegen als Messinglot.'),
  'kon-mis-lo-kapillar': e('In einem engen Spalt steigt Flüssigkeit sogar gegen die Schwerkraft. Denk an Wasser in einem Papiertuch.', 'Denk an Wasser in einem Papiertuch.'),
  'kon-mis-lo-breit': e('Das Lot wird nicht hineingegossen, der Spalt muss es selbst ansaugen. In welchem dünnen Röhrchen steigt Wasser am höchsten?', 'Der Spalt muss das Lot selbst ansaugen.'),
  'kon-mis-lo-eng': e('Auch das Lot und das Flussmittel brauchen Platz zwischen den Teilen. Wie viel bleibt ihnen hier?', 'Auch Lot und Flussmittel brauchen Platz.'),
  'kon-mis-lo-ungleich': e('Das Lot zieht sich dorthin, wo es am stärksten gesaugt wird. Was bleibt dann an den anderen Stellen?', 'Wohin wird das Lot am stärksten gesaugt?'),
  'kon-mis-lo-mehr': e('Lot, das außen sitzt, trägt fast nichts. Entscheidend ist, was zwischen den beiden Flächen geschieht.', 'Lot, das außen sitzt, trägt fast nichts.'),
  'kon-mis-lo-stumpf': e('Lot trägt je Fläche meist weniger als das Bauteil. Vergleiche, auf wie viel Fläche es hier halten muss.', 'Auf wie viel Fläche muss das Lot hier halten?'),
  'kon-mis-lo-lang': e('Vergleiche, was jeder zusätzliche Millimeter bringt und was er kostet.', 'Was bringt jeder zusätzliche Millimeter, und was kostet er?'),
  'kon-mis-lo-luft': e('Vor dem Löten ist der Spalt nicht leer. Überlege, was darin ist und wohin es soll, wenn das Lot kommt.', 'Vor dem Löten ist der Spalt nicht leer.'),
  'kon-mis-lo-nut': e('Gesaugt wird das Lot nur, solange der Spalt schmal bleibt. Was geschieht an einer weiten Stelle?', 'Gesaugt wird das Lot nur, solange der Spalt schmal bleibt.'),
  'kon-mis-lo-lage': e('Solange das Lot flüssig ist, hält es nichts fest. Was sorgt hier dafür, dass das Teil richtig sitzt?', 'Flüssiges Lot hält nichts fest.'),
}
