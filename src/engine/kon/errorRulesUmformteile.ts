import type { KonErrorRule } from './errorRules.ts'

// Rechenfehler „Gestaltung von Umformteilen“, Teil Biegeteile (M15 Schritt 5). Katalogbeispiel: Blech 3 mm, Innenradius 6 mm, Loch 8 mm:
// Lochabstand 10,5 mm, Schenkel 24 mm, Stufe 3,6 mm. Der Test umformteileRechnung.test.ts rechnet jedes Beispiel nach.

const T = String.raw
const course = 'kon-umformteile'
const rule = (id: string, name: string, wrongFormula: string, detailed: string, short: string): KonErrorRule => ({ id, course, name, wrongFormula, why: { detailed, short } })

export const UMFORMTEILE_ERROR_RULES: readonly KonErrorRule[] = [
  // ---------------------------------------------------------------- Lochabstand
  rule('kon-blechloch-radius', 'Biegeradius vergessen', T`1{,}5 \cdot 3 = 4{,}5`, 'Gemessen wird ab der Innenfläche des anderen Schenkels. Bis zum Ende des Bogens ist es von dort schon einmal der Innenradius.', 'Bis zum Ende des Bogens fehlt noch der Radius.'),
  rule('kon-blechloch-dicke', 'Blechdicke nur einfach gezählt', T`6 + 3 = 9`, 'Auch hinter dem Bogen wird das Blech noch ein Stück mitgedehnt. Dieses Stück ist länger als eine Blechdicke.', 'Hinter dem Bogen braucht es mehr als eine Blechdicke.'),
  rule('kon-blechloch-vertauscht', 'Radius und Blechdicke vertauscht', T`1{,}5 \cdot 6 + 3 = 12`, 'Der Faktor gehört zur anderen Größe. Der Radius zählt einmal, denn so weit reicht der Bogen.', 'Der Faktor gehört nicht zum Radius.'),
  rule('kon-blechloch-halb', 'Halben Lochdurchmesser falsch verrechnet', T`6 + 1{,}5 \cdot 3 + \frac{8}{2} = 14{,}5`, 'Achte darauf, was gefragt ist: der Abstand bis zum Lochrand oder bis zur Lochmitte. Dazwischen liegt der halbe Durchmesser.', 'Rand oder Mitte des Lochs? Dazwischen liegt der halbe Durchmesser.'),
  rule('kon-blechloch-ganz', 'Ganzen Lochdurchmesser genommen', T`6 + 1{,}5 \cdot 3 + 8 = 18{,}5`, 'Von der Lochmitte bis zum Rand ist es nur der halbe Durchmesser.', 'Bis zum Rand ist es nur der halbe Durchmesser.'),
  rule('kon-blechloch-aussen', 'Blechdicke des Schenkels vergessen', T`6 + 1{,}5 \cdot 3 + \frac{8}{2} = 14{,}5`, 'Die Regel zählt ab der Innenfläche des Schenkels, das Maß in der Zeichnung ab der Außenfläche. Dazwischen liegt das Blech.', 'Zwischen Innen- und Außenfläche liegt das Blech.'),
  // ---------------------------------------------------------------- Schenkel und Stufe
  rule('kon-schenkel-dicke', 'Schenkel nach der Blechdicke bemessen', T`4 \cdot 3 = 12`, 'Wie lang der Schenkel sein muss, hängt am Bogen: Je weiter er ist, desto später liegt das Blech wieder auf.', 'Beim Schenkel zählt der Radius.'),
  rule('kon-schenkel-aussen', 'Außenradius statt Innenradius', T`4 \cdot (6 + 3) = 36`, 'Die Regel ist für den Innenradius gemacht. Mit dem Radius außen wird der Schenkel unnötig lang.', 'Die Regel gilt für den Innenradius.'),
  rule('kon-schenkel-faktor', 'Radius nur einfach gezählt', T`6 + 3 = 9`, 'So weit reicht nur der Bogen selbst. Danach muss noch ein gerades Stück kommen, das auf dem Werkzeug aufliegt.', 'Nach dem Bogen muss noch ein gerades Stück kommen.'),
  rule('kon-stufe-radius', 'Stufe nach dem Radius bemessen', T`1{,}2 \cdot 6 = 7{,}2`, 'Die Stufe muss höher sein, als das Blech dick ist. Der Radius kommt in dieser Regel nicht vor.', 'Bei der Stufe zählt die Blechdicke.'),
  rule('kon-stufe-dicke', 'Stufe genau so hoch wie das Blech', T`1 \cdot 3 = 3`, 'Genau eine Blechdicke genügt noch nicht, es braucht etwas Reserve.', 'Eine Blechdicke allein genügt noch nicht.'),
  rule('kon-stufe-geteilt', 'Durch den Faktor geteilt', T`\frac{3}{1{,}2} = 2{,}5`, 'Geteilt wird die Stufe niedriger als die Blechdicke. Sie soll aber höher sein.', 'Die Stufe soll höher sein als die Blechdicke.'),
  rule('kon-masse-verwechselt', 'Regel eines anderen Maßes benutzt', T`4 \cdot 6 = 24`, 'Für Stufe, Loch und Schenkel gibt es drei verschiedene Regeln. Diese gehört zu einem anderen Maß.', 'Diese Regel gehört zu einem anderen Maß.'),
  rule('kon-masse-vergleich', 'Vorhandenes und nötiges Maß vertauscht', T`8 \ge 10{,}5`, 'Der Mindestwert ist die Grenze nach unten. Vergleiche noch einmal, ob das Maß am Teil darüber oder darunter liegt.', 'Liegt das Maß am Teil über oder unter dem Mindestwert?'),
]
