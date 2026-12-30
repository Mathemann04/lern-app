import type { Explanation } from '../../quiz/types.ts'

const ex = (detailed: string, short: string): Explanation => ({ detailed, short })

// „Warum ist das falsch?“ zu den Denkfehlern „Einteilung nach DIN 8580“ (din8580.ts); nennt nie die richtige Antwort.
export const DIN_WHY: Readonly<Record<string, Explanation>> = {
  'kon-mis-din-zusammenhalt': ex('Vergleiche das Werkstück vorher und nachher: Ist etwas dazugekommen, ist etwas abgegangen, war es überhaupt schon fest?', 'Kam etwas dazu, ging etwas ab, war es schon fest?'),
  'kon-mis-din-schaffen': ex('Es kommt darauf an, was vorher da ist: loser Stoff ohne Form oder schon feste Teile.', 'Was ist vorher da: loser Stoff oder feste Teile?'),
  'kon-mis-din-nur-fuegen': ex('Schau auf das Werkstück danach: Haftet etwas daran, das vorher nicht dazugehörte?', 'Haftet danach etwas am Werkstück, das vorher nicht dazugehörte?'),
  'kon-mis-din-ur-um': ex('Der Unterschied liegt im Anfang: Ist das Material schon ein fester Körper, oder hat es noch gar keine Form?', 'Ist das Material am Anfang schon ein fester Körper?'),
  'kon-mis-din-trennen-um': ex('Prüf, ob danach etwas fehlt. Nur die Form anzuschauen reicht nicht.', 'Prüf, ob danach etwas fehlt.'),
  'kon-mis-din-schicht-fuegen': ex('Frag dich, was dazukommt: ein fertiges Bauteil oder etwas Formloses wie Lack und Schmelze?', 'Kommt ein fertiges Bauteil dazu oder etwas Formloses?'),
  'kon-mis-din-stoff': ex('Miss das Teil vorher und nachher und prüfe, wie hart oder zäh es ist. Was davon hat sich geändert?', 'Was hat sich geändert: die Form oder das Verhalten?'),
  'kon-mis-din-druck': ex('Überleg, was vor dem Drucken schon da ist. Ein Werkstück, an das etwas kommen könnte, ist es nicht.', 'Was ist vor dem Drucken schon da?'),
  'kon-mis-din-werkzeug': ex('Eingeteilt wird nach dem Zweck: Was hat man am Ende, das man vorher nicht hatte? Der Weg dorthin zählt nicht.', 'Eingeteilt wird nach dem Zweck, nicht nach dem Weg dorthin.'),
  'kon-mis-din-nummer': ex('Denk an ein echtes Teil: Es wird oft mehrmals gespant und dazwischen gehärtet oder geschweißt.', 'Bei echten Teilen kommen manche Gruppen mehrmals vor.'),
  'kon-mis-din-spannung': ex('Überleg, was der Werkstoff an der Stelle spürt, die sich verformt: Wird er gedrückt, gedehnt, gebogen oder beides zugleich?', 'Was spürt der Werkstoff dort, wo er sich verformt?'),
  'kon-mis-din-schneide': ex('Schau dir das Werkzeug an: Kennt man Form und Lage jeder Schneide, oder sind es unzählige zufällige Körner?', 'Kennt man die Form jeder einzelnen Schneide?'),
  'kon-mis-din-abtragen': ex('Frag dich, was den Stoff löst: eine Schneide, die ihn berührt, oder etwas anderes?', 'Berührt hier überhaupt eine Schneide das Teil?'),
  'kon-mis-din-zerlegen': ex('Die Wörter klingen ähnlich. Wurde hier ein einzelnes Stück geteilt, oder kommen verbundene Teile auseinander?', 'Wird ein Stück geteilt, oder kommen verbundene Teile auseinander?'),
  'kon-mis-din-spaene': ex('Denk an eine Schere oder an das Abnehmen eines Deckels. Liegen danach Späne auf dem Tisch?', 'Liegen nach einer Schere Späne auf dem Tisch?'),
  'kon-mis-din-fuegeart': ex('Frag dich, was die Teile am Ende festhält: eine Kraft, eine verformte Stelle, ein erstarrter Stoff oder ein Klebstoff?', 'Was hält die Teile am Ende fest?'),
  'kon-mis-din-kette': ex('Geh Schritt für Schritt durch: Was muss schon fertig sein, damit dieser überhaupt geht?', 'Was muss für diesen Schritt schon fertig sein?'),
  'kon-mis-din-fein-zuerst': ex('Beim Härten wird das Teil heiß und schnell abgekühlt. Bleibt sein genaues Maß dabei erhalten?', 'Bleibt das genaue Maß beim Härten erhalten?'),
  'kon-mis-din-schicht-frueh': ex('Eine dünne Schicht verträgt weder Schweißhitze noch Späne. Was geschieht mit ihr bei den Schritten, die noch kommen?', 'Was geschieht mit der Schicht bei den Schritten danach?'),
  'kon-mis-din-menge': ex('Ein teures Werkzeug muss sich verteilen. Auf wie viele Stück verteilt es sich hier?', 'Auf wie viele Stück verteilt sich das Werkzeug?'),
}
