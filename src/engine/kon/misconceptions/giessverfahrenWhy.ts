import type { Explanation } from '../../quiz/types.ts'

// „Warum ist das falsch?“ zu den Denkfehlern aus giessverfahren.ts. Die Texte nennen Fehler und Regel, aber nicht die richtige
// Antwort einer Frage; passt der allgemeine Text nicht oder verriete er sie, hat die Antwort in der Sammlung ein eigenes why.

const e = (detailed: string, short: string): Explanation => ({ detailed, short })

export const GIESS_WHY: Readonly<Record<string, Explanation>> = {
  'kon-mis-form-modell': e(
    'Modell und Form sind Gegenstücke: Das eine sieht aus wie das Teil, das andere ist der Hohlraum dazu. Nur in einen Hohlraum kann Schmelze fließen.',
    'Modell und Form sind Gegenstücke, nicht dasselbe.',
  ),
  'kon-mis-kern-aussen': e(
    'Der Kern steht innen, die äußere Kontur gibt normalerweise die Form vor. Überlege, was im fertigen Gussteil dort ist, wo der Kern stand.',
    'Der Kern steht innen. Die äußere Kontur gibt normalerweise die Form vor.',
  ),
  'kon-mis-modell-verloren': e(
    'Verloren heißt nur, dass etwas nach einem Abguss nicht mehr zu gebrauchen ist. Ob das für Form und Modell gilt, muss man getrennt prüfen: Lässt sich das Modell vor dem Gießen herausnehmen, übersteht es den Abguss.',
    'Form und Modell getrennt prüfen: Was vor dem Gießen herauskommt, bleibt erhalten.',
  ),
  'kon-mis-dauer-modell': e(
    'Ein Modell braucht man, um immer wieder neue Formen aus Sand oder Keramik abzuformen. Eine Form aus Metall bleibt stehen, ihr Hohlraum ist schon eingearbeitet.',
    'Modelle braucht man nur, wo immer wieder neue Formen entstehen.',
  ),
  'kon-mis-speiser-einguss': e(
    'Einguss und Speiser sind beide oben offen, haben aber verschiedene Aufgaben. Achte darauf, ob ein Teil die Form füllt oder erst beim Erstarren gebraucht wird.',
    'Beide sind oben offen, aber nur einer dient zum Eingießen.',
  ),
  'kon-mis-speiser-zuerst': e(
    'Beim Erstarren schrumpft das Metall. Nachliefern kann nur, wer selbst noch flüssig ist. Ein Vorrat, der schon fest ist, nützt nichts mehr.',
    'Ein fester Vorrat kann nichts mehr nachliefern.',
  ),
  'kon-mis-kernmarke': e(
    'Der Name führt in die Irre: Mit Marken zum Ablesen hat das nichts zu tun. Überlege, was den Kern in der Form an seinem Platz hält, wenn die Schmelze auf ihn drückt.',
    'Es geht um den Halt des Kerns, nicht um ein Zeichen.',
  ),
  'kon-mis-teilung': e(
    'Zum Füllen genügt eine Öffnung, dafür müsste man die Form nicht teilen. Die Teilung braucht man vor dem Gießen, wenn in der Form noch etwas steckt oder etwas hineinsoll.',
    'Zum Füllen reicht eine Öffnung. Die Teilung hat einen anderen Zweck.',
  ),
  'kon-mis-teil-verwechselt': e(
    'Jedes Teil der Sandform hat eine eigene Aufgabe. Frag dich: Hält es Sand, lässt es Schmelze durch, hält es Platz frei oder trennt es die Form?',
    'Jedes Teil der Form hat eine eigene Aufgabe.',
  ),
  'kon-mis-hotbox-kalt': e(
    'Der Name sagt es: „hot“ heißt heiß. Bei diesem Verfahren ist der Kernkasten nicht kalt.',
    '„Hot“ heißt heiß.',
  ),
  'kon-mis-coldbox-kaelte': e(
    '„Cold“ heißt hier nur, dass der Kernkasten nicht beheizt wird. Kälte allein macht keinen Binder hart, dafür braucht es eine chemische Reaktion.',
    '„Cold“ heißt nur: nicht beheizt. Kälte härtet nichts.',
  ),
  'kon-mis-kaltharz-gas': e(
    'Beim Kalt-Harz-Verfahren mischt man alles, was zum Härten nötig ist, schon vorher in den Sand. Danach muss nichts mehr von außen dazukommen.',
    'Beim Kalt-Harz steckt alles Nötige schon im Sand.',
  ),
  'kon-mis-kern-vor-ziehen': e(
    'Kern und Modell beanspruchen denselben Platz in der Form. Solange das eine darin steckt, passt das andere nicht hinein.',
    'Kern und Modell brauchen denselben Platz.',
  ),
  'kon-mis-einguss-spaet': e(
    'Öffnungen im Sand entstehen, weil beim Füllen des Kastens dort schon etwas steht, das man später herauszieht. In einen fertig verdichteten, geschlossenen Kasten lassen sie sich nicht mehr sauber einformen; loser Sand fiele in den Hohlraum.',
    'Öffnungen werden mit eingeformt, nicht nachträglich gegraben.',
  ),
  'kon-mis-verdichten-spaet': e(
    'Loser Sand fällt auseinander, sobald man den Kasten wendet oder abhebt. Jede Hälfte muss halten, bevor man an der nächsten weiterarbeitet.',
    'Loser Sand hält beim Wenden nicht. Verdichtet wird je Kasten.',
  ),
  'kon-mis-modell-bleibt': e(
    'Ein Modell aus Holz oder Metall füllt den Hohlraum aus. Solange es darin steckt, ist kein Platz für die Schmelze.',
    'Wo das Modell steckt, passt keine Schmelze hin.',
  ),
  'kon-mis-ablauf': e(
    'Jeder Schritt schafft die Voraussetzung für den nächsten. Frag bei jedem: Was muss vorher schon da oder schon draußen sein?',
    'Jeder Schritt braucht den vorigen: Was muss vorher da oder draußen sein?',
  ),
  'kon-mis-modell-ziehen': e(
    'Bleibt beim Ziehen ein Teil des Modells hinter dem Sand hängen (Hinterschneidung), reißt es die Form auf. Ein festes Modell kommt nur heraus, wenn seine Flächen in Ziehrichtung frei sind.',
    'Hinterschneidungen halten ein festes Modell im Sand fest.',
  ),
  'kon-mis-maske-kalt': e(
    'Kalt und ohne Binderreaktion gäbe das keine dünne, feste Schale. Achte darauf, wozu die Modellplatte aus Metall ist: Sie soll etwas übertragen.',
    'Kalter Sand gäbe keine dünne, feste Schale.',
  ),
  'kon-mis-wachs-dauer': e(
    'Das Modell steckt rundum in der Keramikschale, und die ist nicht geteilt. Als festes Stück passt es nicht durch die Öffnung, und für die nächste Schale braucht man ein neues.',
    'Als festes Stück passt es nicht aus der geschlossenen Schale.',
  ),
  'kon-mis-fein-geteilt': e(
    'Teilen muss man eine Form nur, wenn das Modell als festes Stück heraus soll. Die Schale beim Feingießen hat keine Teilung, nur eine Öffnung.',
    'Die Schale beim Feingießen hat keine Teilung.',
  ),
  'kon-mis-schaum-ziehen': e(
    'Der Schaumstoff ist leicht, zerbrechlich und oft so verwinkelt, dass er im Sand festsitzt. Gerade darauf ist das Verfahren ausgelegt.',
    'Ein verwinkeltes Schaummodell säße im Sand fest.',
  ),
  'kon-mis-kokille-druck': e(
    'Ein Kolben, der die Schmelze in die Form schießt, ist das Kennzeichen eines anderen Verfahrens. Beide nutzen Dauerformen, füllen sie aber verschieden.',
    'Der Kolben gehört zu einem anderen Verfahren mit Dauerform.',
  ),
  'kon-mis-niederdruck-schnell': e(
    'Schnell und mit hohem Druck füllt das Druckgießen. Der Name „Niederdruck“ sagt schon, dass der Druck hier klein ist, und kleiner Druck heißt langsames Füllen.',
    'Kleiner Druck, also langsames Füllen.',
  ),
  'kon-mis-warmkammer-alu': e(
    'Bei der Warmkammer stehen Stahlteile ständig in der Schmelze. Das geht nur mit Metallen, die Stahl in Ruhe lassen. Flüssiges Aluminium löst Eisen aus dem Stahl.',
    'Flüssiges Aluminium greift die eintauchenden Stahlteile an.',
  ),
  'kon-mis-druck-schmelze': e(
    'Die Form besteht selbst aus Stahl. Eine Schmelze, die fast so heiß ist wie dessen Schmelztemperatur, würde sie unter hohem Druck schnell zerstören. Druckgießen ist für niedrig schmelzende Metalle da.',
    'Die Stahlform hält so heiße Schmelzen unter Druck nicht aus.',
  ),
  'kon-mis-druck-kern': e(
    'Ein Sandkern ist porös und bricht leicht. Beim Druckgießen trifft ihn die Schmelze mit großer Wucht und hohem Druck.',
    'Dem hohen Druck hält ein Sandkern nicht stand.',
  ),
  'kon-mis-druck-dicht': e(
    'Hoher Druck füllt die Form schnell, und gerade dabei wirbelt die Schmelze. So gerät Luft hinein und bleibt als Poren zurück.',
    'Schnelles Füllen wirbelt Luft in die Schmelze.',
  ),
  'kon-mis-schleuder-kern': e(
    'Die Schmelze liegt beim Drehen als Ring an der Wand der Form. In der Mitte bleibt von selbst Platz, je nach Menge der Schmelze mehr oder weniger.',
    'Beim Drehen bleibt die Mitte von selbst frei.',
  ),
  'kon-mis-schleuder-unrund': e(
    'Die Fliehkraft drückt die Schmelze ringsum gleich nach außen. Innen entsteht deshalb immer eine runde Bohrung.',
    'Durch das Drehen entsteht innen immer eine runde Bohrung.',
  ),
  'kon-mis-strang-formteil': e(
    'Beim Stranggießen ist die Form unten offen, und der Strang wird ständig abgezogen. Er hat deshalb überall denselben Querschnitt.',
    'Ein Strang hat überall denselben Querschnitt.',
  ),
  'kon-mis-fuellung': e(
    'Die Verfahren unterscheiden sich gerade darin, woraus die Form besteht, ob es ein Modell gibt und was die Schmelze in die Form bringt. Prüfe diese drei Punkte am Bild.',
    'Prüfe: Woraus ist die Form, gibt es ein Modell, was treibt die Schmelze?',
  ),
  'kon-mis-form-kleinserie': e(
    'Die Kosten der Form verteilen sich auf alle Teile. Bei wenigen Teilen trägt jedes einzelne einen großen Anteil, und eine teure Form macht es sehr teuer.',
    'Eine teure Form braucht viele Teile, die sie bezahlen.',
  ),
  'kon-mis-hand-grossserie': e(
    'Billig ist beim Handformen nur die Ausrüstung. In jedem Teil steckt viel Arbeitszeit, und die fällt bei jedem Stück wieder an.',
    'Die Form ist billig, aber jedes Teil kostet viel Arbeitszeit.',
  ),
  'kon-mis-fein-gross': e(
    'Die Modelle sind aus weichem Wachs, die Schale aus Keramik ist dünn. Beides trägt kein großes Gewicht.',
    'Wachs und dünne Keramik tragen keine großen Teile.',
  ),
  'kon-mis-sand-fein': e(
    'Die Oberfläche eines Sandgussteils zeigt die Sandkörner, und beim Ziehen des Modells und Schließen der Kästen verschiebt sich immer etwas.',
    'Sandkörner und das Schließen der Kästen machen Sandguss grob.',
  ),
  'kon-mis-schwerkraft-duenn': e(
    'Je dünner die Wand, desto schneller kühlt die Schmelze ab. Fließt sie nur langsam nach, wird sie fest, bevor die Form voll ist.',
    'In dünnen Wänden erstarrt langsam fließende Schmelze zu früh.',
  ),
  'kon-mis-grund-fremd': e(
    'Der Grund mag zu einem anderen Verfahren passen. Prüfe, wie dieses Verfahren arbeitet: Woraus ist die Form, was treibt die Schmelze, wie viel kostet die Einrichtung?',
    'Prüfe, ob der Grund wirklich zu diesem Verfahren passt.',
  ),
}
