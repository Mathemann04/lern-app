import type { Explanation } from '../../quiz/types.ts'

// „Warum ist das falsch?“ je Denkfehler im Thema „Werkstoffgruppen“ (Ids wie in gruppen.ts). Der Text nennt den Fehler und
// die Regel, verrät aber nie die Antwort einer Frage, in der der Denkfehler vorkommt; wo das nicht geht, steht an der
// Antwort ein eigener Text (why in bank/gruppen.ts).

const T = String.raw

export const GRUPPEN_WHY: Readonly<Record<string, Explanation>> = {
  'wk-mis-gusseisen-ne': {
    detailed: 'Nichteisenmetalle sind alle Metalle außer Eisen und seinen Legierungen. Gusseisen besteht fast ganz aus Eisen. Es gehört deshalb auf den Ast der Eisenwerkstoffe, nicht zu Kupfer, Aluminium und Co.',
    short: 'Was fast ganz aus Eisen besteht, ist kein Nichteisenmetall.',
  },
  'wk-mis-gusseisen-stahl': {
    detailed: 'Im Baum der Werkstoffgruppen teilen sich die Eisenwerkstoffe in zwei Zweige: die Stähle und die Eisengusswerkstoffe. Gusseisen ist zwar ein Eisenwerkstoff, aber kein Stahl, sondern steht auf dem eigenen Zweig der Gusswerkstoffe.',
    short: 'Eisenwerkstoffe haben zwei Zweige: Stähle und Eisengusswerkstoffe.',
  },
  'wk-mis-hartmetall-metall': {
    detailed: 'Der Name täuscht: Hartmetall ist nicht einfach ein Metall. Es besteht aus sehr harten Körnern, die ein Metall wie ein Kleber zusammenhält.',
    short: 'Hartmetall ist nicht einfach ein Metall: harte Körner in einem metallischen Binder.',
  },
  'wk-mis-verbund-bestandteil': {
    detailed: 'Ein Werkstoff aus zwei fest verbundenen Bestandteilen lässt sich nicht nach nur einem davon einordnen.',
    short: 'Nicht nach nur einem Bestandteil einordnen.',
  },
  'wk-mis-verbund-kunststoff': {
    detailed: 'In faserverstärktem Kunststoff stecken Fasern, etwa aus Glas oder Kohlenstoff, in einem Kunststoff. Erst beide zusammen geben ihm seine Festigkeit. Ein Werkstoff aus zwei fest verbundenen Werkstoffen zählt nicht zur Gruppe eines seiner Bestandteile.',
    short: 'Fasern in Kunststoff: zwei Werkstoffe zusammen, also ein Verbund.',
  },
  'wk-mis-legierung-verbund': {
    detailed: 'Eine Legierung entsteht aus einer gemeinsamen Schmelze: ein Metall mit weiteren Elementen; danach kann sie auch aus verschiedenen Kristallen bestehen. Ein Verbundwerkstoff dagegen fügt zwei fertige Werkstoffe fest zusammen, zum Beispiel Fasern und Kunststoff.',
    short: 'Legierung: aus einer gemeinsamen Schmelze. Verbund: zwei fertige Werkstoffe zusammengefügt.',
  },
  'wk-mis-kuenstlich-natur': {
    detailed: 'Naturwerkstoffe nimmt man, wie die Natur sie liefert, und bearbeitet nur ihre Form, etwa Holz oder Naturstein. Glas und Keramik entstehen erst durch Schmelzen oder Brennen aus Rohstoffen: Sie werden künstlich hergestellt, auch wenn ihre Rohstoffe natürlich sind.',
    short: 'Natürlich ist, was man so nimmt, wie die Natur es liefert.',
  },
  'wk-mis-natur-kuenstlich': {
    detailed: 'Holz wächst, Granit wird aus dem Fels gebrochen. Beide werden nur zugeschnitten, ihr Stoff bleibt, wie die Natur ihn liefert. Künstlich sind Werkstoffe, die erst durch einen Herstellungsvorgang entstehen.',
    short: 'Nur zugeschnitten heißt: Naturwerkstoff.',
  },
  'wk-mis-kuenstlich-kunststoff': {
    detailed: 'Bei den Nichtmetallen gibt es mehrere künstlich hergestellte Werkstoffe: Kunststoff ist nur einer davon. Glas und Keramik werden ebenfalls künstlich hergestellt und sind trotzdem keine Kunststoffe.',
    short: 'Künstlich hergestellt sind Kunststoff, Glas und Keramik.',
  },
  'wk-mis-einteilung-vermischt': {
    detailed: 'Es gibt drei verschiedene Einteilungen der Werkstoffe: nach der Bindungsart (Metall-, Ionen-, kovalente Bindung, Van der Waals), nach der Verwendung (Konstruktions-, Funktions-, Werkzeugwerkstoffe) und nach Gruppen im Baum (Metalle, Nichtmetalle, Verbund). Ein Begriff gehört immer zu genau einer Einteilung.',
    short: 'Bindungsart, Verwendung und Gruppen sind drei getrennte Einteilungen.',
  },
  'wk-mis-baum-ebene': {
    detailed: 'Ganz oben teilt der Baum nur in drei große Gruppen. Alles andere, etwa Eisenwerkstoffe, Nichteisenmetalle, Kunststoff, Glas oder Keramik, steht weiter unten: als Teil einer dieser Gruppen, nicht neben ihnen.',
    short: 'Ganz oben stehen nur drei große Gruppen; alles andere ist ein Teil davon.',
  },
  'wk-mis-verwendung-vertauscht': {
    detailed: 'Die Einteilung nach der Verwendung fragt, wozu der Werkstoff im Bauteil dient: Lasten tragen, eine physikalische Aufgabe erfüllen wie Leiten oder Isolieren, oder andere Werkstoffe bearbeiten. Ordne nach dieser Aufgabe, nicht nach dem Werkstoff selbst.',
    short: 'Nach der Aufgabe im Bauteil ordnen: tragen, eine physikalische Aufgabe erfüllen, bearbeiten.',
  },
  'wk-mis-dichte-einheit': {
    detailed: 'Ein Kubikmeter ist viel größer als ein Kubikzentimeter: Eine Million davon passen hinein. Rechne Masse und Volumen getrennt um und setze sie wieder in den Bruch, dann siehst du, wie sich die Zahl ändert.',
    short: 'Masse und Volumen getrennt umrechnen; die Zahl ändert sich mit der Einheit.',
  },
  'wk-mis-grenze-eisen': {
    detailed: 'Leicht- und Schwermetalle teilen die Nichteisenmetalle unter sich auf. Die Grenze ist ein fester Wert der Dichte, der nichts mit Eisen zu tun hat; Eisen selbst gehört gar nicht zu den Nichteisenmetallen.',
    short: 'Die Grenze ist ein fester Wert, kein Vergleich mit Eisen.',
  },
  'wk-mis-masse-statt-dichte': {
    detailed: 'Ein großes Stück Aluminium ist schwerer als ein kleines Stück Blei, und trotzdem ändert das nichts an der Einteilung der beiden Metalle. Die Einteilung beschreibt den Stoff, nicht das einzelne Stück.',
    short: 'Die Einteilung beschreibt den Stoff, nicht das Stück.',
  },
  'wk-mis-titan-schwer': {
    detailed: T`Leicht- und Schwermetalle trennt die Vorlesung bei der Dichte $5\,\mathrm{g/cm^3}$. Wer Titan einordnen will, muss also seine Dichte mit dieser Grenze vergleichen, nicht mit dem Ruf als fester, harter Werkstoff. Festigkeit und Dichte sind zwei verschiedene Eigenschaften.`,
    short: T`Es zählt nur die Dichte, verglichen mit $5\,\mathrm{g/cm^3}$.`,
  },
  'wk-mis-zink-leicht': {
    detailed: T`Ob ein Nichteisenmetall leicht oder schwer ist, entscheidet nur die Dichte an der Grenze $5\,\mathrm{g/cm^3}$. Dass ein Metall weich ist oder leicht schmilzt, sagt darüber nichts.`,
    short: T`Weich oder niedrig schmelzend heißt nicht leicht: Es zählt die Dichte.`,
  },
  'wk-mis-leicht-schwimmt': {
    detailed: T`Die üblichen Leichtmetalle wie Aluminium und Magnesium haben eine größere Dichte als Wasser (knapp $1\,\mathrm{g/cm^3}$) und gehen darin unter. Leicht heißt hier nur: leichter als die Schwermetalle.`,
    short: 'Auch übliche Leichtmetalle gehen im Wasser unter.',
  },
  'wk-mis-keramik-leiter': {
    detailed: 'Keramik leitet den Strom so gut wie gar nicht und die Wärme schlecht. Gute Leiter für Strom und Wärme sind die Metalle.',
    short: 'Keramik isoliert gegen Strom und Wärme.',
  },
  'wk-mis-metall-isoliert': {
    detailed: 'Metalle leiten Strom und Wärme gut, das ist eine ihrer wichtigsten Eigenschaften. Zum Isolieren braucht man einen Werkstoff, der kaum leitet.',
    short: 'Metalle leiten, sie isolieren nicht.',
  },
  'wk-mis-nebensache': {
    detailed: 'Fast jedes Bauteil soll vieles zugleich sein: leicht, fest, billig, schön. Für die Wahl entscheidet aber die Anforderung, ohne die das Bauteil seinen Zweck nicht erfüllt oder gefährlich wird. Frage dich: Was darf auf keinen Fall schiefgehen?',
    short: 'Die wichtigste Anforderung ist die, ohne die das Bauteil versagt.',
  },
  'wk-mis-bronze-messing': {
    detailed: 'Bronze und Messing sind beide Kupferlegierungen, aber mit verschiedenen Partnern: Messing enthält Zink, die klassische Bronze ein anderes Metall. Merke dir die beiden als Paar, damit du sie nicht vertauschst.',
    short: 'Messing ist Kupfer mit Zink; Bronze hat einen anderen Partner.',
  },
  'wk-mis-bronze-zinn-haupt': {
    detailed: 'In Bronze überwiegt das Kupfer bei Weitem; Zinn ist nur ein kleiner Teil. Lies im Verhältnis nach, welche Zahl zu welchem Metall gehört.',
    short: 'Kupfer überwiegt, Zinn ist der kleine Teil.',
  },
  'wk-mis-legierung-rein': {
    detailed: 'Bronze entsteht, wenn man zwei Metalle zusammen schmilzt. Ein Metall, dem man ein anderes Element zugibt, heißt Legierung. Bronze ist das älteste Beispiel dafür, kein reines Metall und kein eigenes Element.',
    short: 'Bronze ist eine Legierung aus zwei Metallen.',
  },
  'wk-mis-eisen-vor-bronze': {
    detailed: 'Die Zeitalter der Urgeschichte sind nach dem wichtigsten Werkstoff benannt und folgen der Technik: Was sich leichter gewinnen ließ, kam zuerst. Eisen braucht viel höhere Temperaturen als die Kupferlegierungen. Überlege, welche Reihenfolge daraus folgt.',
    short: 'Was höhere Temperaturen braucht, kam später.',
  },
  'wk-mis-antike-nach': {
    detailed: 'Die Zeitalter nach Werkstoffen (Stein-, Bronze-, Eisenzeit) und die Epochen nach Kultur (Antike, Mittelalter, Neuzeit) sind zwei verschiedene Einteilungen. Sie schließen nicht lückenlos aneinander an, sondern dürfen sich überlappen.',
    short: 'Zwei verschiedene Einteilungen dürfen sich überlappen.',
  },
  'wk-mis-epochen-werkstoff': {
    detailed: 'Nur die Urgeschichte ist nach dem wichtigsten Werkstoff benannt. Spätere Epochen benennt man nach Kultur und Technik, die Neuzeit zum Beispiel nach Dampf, Elektrizität oder Information.',
    short: 'Nach Werkstoffen heißt nur die Urgeschichte.',
  },
  'wk-mis-zeitalter-ueberall': {
    detailed: 'Die Zeitalter beschreiben, welchen Werkstoff die Menschen einer Gegend am meisten nutzten. Das hing davon ab, wann man dort die Technik dafür kannte. Deshalb begannen und endeten sie je nach Region zu ganz verschiedenen Zeiten.',
    short: 'Die Zeitalter sind je nach Region verschieden.',
  },
  'wk-mis-erz-selten': {
    detailed: 'Eisenerz gibt es reichlich, sogar als Raseneisenerz dicht unter der Grasnarbe. Am Erz kann es also nicht gelegen haben, dass Eisen erst nach der Bronze kam.',
    short: 'Eisenerz gab es reichlich.',
  },
  'wk-mis-eisen-weich': {
    detailed: 'Die Vorlesung nennt Eisen härter und widerstandsfähiger als Bronze; deshalb hat es die Bronze verdrängt, sobald man es herstellen konnte. Dass es später kam, lag an etwas anderem.',
    short: 'Eisen ist härter und widerstandsfähiger als Bronze.',
  },
  'wk-mis-rennofen-fluessig': {
    detailed: 'Im Rennofen reichte die Hitze nicht, um das Eisen zu schmelzen; flüssig lief dort nur die Schlacke ab. Gießen ließ sich Eisen erst mit dem Hochofen.',
    short: 'Im Rennofen schmolz das Eisen nicht.',
  },
  'wk-mis-hochofen-koks': {
    detailed: 'Koks setzte sich erst später durch. Die ersten Hochöfen mussten mit dem Brennstoff auskommen, den man schon vom Rennofen kannte.',
    short: 'Koks kam erst später.',
  },
}
