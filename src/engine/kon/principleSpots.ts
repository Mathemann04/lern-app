import type { DesignSpot, SpotSide, SpotWrong } from './designSpots.ts'

// Stellen zu den Grundsätzen des Gestaltens (M15 Schritt 7, Vorlesung FGK 25, 34–42, 50–52): je Stelle eine ungünstige und eine günstige
// Ausführung mit Regel, Grund und Abhilfe. Gezeichnet in ui/kon/PrincipleSpotView.tsx.

export type PrincipleSpotId = 'langloch' | 'sitz' | 'schrauben' | 'kleben' | 'sorten' | 'ring' | 'klotz' | 'zeichen' | 'auflage'
export type PrincipleSpot = DesignSpot & { readonly id: PrincipleSpotId }

const light = (text: string, detailed: string): SpotWrong => [text, 'kon-mis-gs-leicht', { detailed, short: detailed }]
const w = (text: string, mis: string, detailed: string, short = detailed): SpotWrong => [text, `kon-mis-gs-${mis}`, { detailed, short }]

export const PRINCIPLE_SPOTS: readonly PrincipleSpot[] = [
  {
    id: 'langloch',
    name: 'Platte mit zwei Schrauben',
    flaw: 'Beide Löcher sind rund und eng, der Abstand muss ganz genau stimmen',
    fix: 'Eines der beiden Löcher als Langloch ausführen',
    reason: 'Kleine Fehler im Lochabstand stören dann nicht',
    mis: 'kon-mis-gs-langloch',
    why: { detailed: 'Zwei Lochabstände sind nie ganz gleich. Ein Loch legt die Lage fest, im Langloch kann die zweite Schraube ein Stück zur Seite. So passt jede Platte, ohne dass man genauer bohren muss.', short: 'Im Langloch kann die zweite Schraube ein Stück zur Seite.' },
    wrongReasons: [
      w('Die Platte sitzt im Langloch fester als in einem runden Loch', 'langloch', 'Fester sitzt sie dort nicht. Überleg, was geschieht, wenn die beiden Gewinde etwas weiter auseinander liegen als geplant.', 'Was geschieht, wenn die Gewinde etwas weiter auseinander liegen?'),
      light('Die Platte soll möglichst leicht werden', 'Das kleine Stück Stahl wiegt fast nichts. Denk an das Einsetzen der zweiten Schraube.'),
      w('Ein Langloch lässt sich in der Werkstatt genauer fertigen', 'feiner', 'Genauer ist es nicht. Es geht darum, was beim Zusammenbauen passiert.'),
    ],
    wrongFixes: [
      w('Beide Löcher auf ein Hundertstel genau bohren', 'feiner', 'Das ginge, wäre aber teuer. Wie passt es auch ohne diese Genauigkeit?'),
      w('Beide Löcher noch enger machen', 'langloch', 'Dann passt es noch seltener.'),
      w('Eine der beiden Schrauben weglassen', 'funktion', 'Dann dreht sich die Platte um die andere Schraube.'),
    ],
    seen: { schlecht: 'Eine Platte von oben mit zwei runden Löchern.', gut: 'Eine Platte von oben mit einem runden und einem länglichen Loch.' },
  },
  {
    id: 'sitz',
    name: 'Welle in zwei Lagern',
    flaw: 'Die Welle ist auf ganzer Länge geschliffen',
    fix: 'Nur die beiden Lagersitze schleifen',
    reason: 'Dazwischen berührt nichts die Welle',
    mis: 'kon-mis-gs-ueberall',
    why: { detailed: 'Genau und glatt muss eine Welle nur dort sein, wo etwas auf ihr sitzt oder reibt. Dazwischen reicht Drehen. Das spart Zeit auf der teuren Schleifmaschine.', short: 'Genau muss die Welle nur dort sein, wo etwas sitzt oder reibt.' },
    wrongReasons: [
      w('Geschliffener Stahl rostet viel schneller als gedrehter', 'rauheit', 'Glatte Flächen rosten eher langsamer. Überleg, wozu man überhaupt schleift.'),
      w('Lager sitzen auf rauen Flächen am besten', 'rauheit', 'Unter den Lagern ist die Welle auch hier geschliffen. Schau auf das Stück dazwischen.'),
      light('Die Welle wird dadurch deutlich leichter', 'Beim Schleifen geht es um Hundertstel. Am Gewicht ändert sich nichts.'),
    ],
    wrongFixes: [
      w('Die ganze Welle noch feiner schleifen', 'feiner', 'Das wird noch teurer. Wo braucht man die Genauigkeit überhaupt?'),
      w('Auf das Schleifen ganz verzichten', 'grob', 'Dann sitzen die Lager nicht mehr genau. Wo braucht man es, wo nicht?'),
      light('Die Welle zwischen den Lagern hohl bohren', 'Das spart Gewicht, aber keinen Handgriff an der Oberfläche.'),
    ],
    seen: { schlecht: 'Eine Welle in zwei Lagern, die blaue Linie für „geschliffen“ läuft über die ganze Länge.', gut: 'Eine Welle in zwei Lagern, die blaue Linie für „geschliffen“ liegt nur unter den Lagern.' },
  },
  {
    id: 'schrauben',
    name: 'Schrauben in einem Deckel',
    flaw: 'Jede Schraube hat eine andere Größe',
    fix: 'Lauter gleiche Schrauben verwenden',
    reason: 'Eine Sorte und ein Werkzeug genügen',
    mis: 'kon-mis-gs-vielfalt',
    why: { detailed: 'Jede weitere Sorte muss eingekauft, gelagert und mit eigenem Werkzeug angezogen werden, und man kann sie verwechseln. Lauter gleiche Schrauben kauft man in großer Menge billig ein.', short: 'Jede weitere Sorte kostet Einkauf, Lager, Werkzeug und Verwechslungen.' },
    wrongReasons: [
      w('Gleiche Schrauben halten zusammen mehr aus als verschiedene', 'vielfalt', 'Das hängt nur von ihrer Größe ab. Denk an den Einkauf und an den Werkzeugwagen.', 'Denk an Einkauf und Werkzeug.'),
      w('Gleiche Schrauben sitzen auf ein Hundertstel genau', 'feiner', 'Die Genauigkeit ändert sich nicht. Denk an den Menschen, der sie eindreht.'),
      light('Der Deckel wiegt dadurch weniger', 'Das Gewicht spielt hier keine Rolle. Denk an den Menschen, der sie eindreht.'),
    ],
    wrongFixes: [
      w('Zu jeder Schraube einen eigenen Schlüssel beilegen', 'vielfalt', 'Dann liegen vier Schlüssel herum. Wie käme man mit einem aus?'),
      w('Den Deckel aufkleben und keine Schraube mehr benutzen', 'neu', 'Dann bekommt man ihn nicht mehr heil ab.'),
      w('Jede Schraube genau für ihre Stelle berechnen', 'vielfalt', 'Dann bleiben es vier verschiedene. Was kostet das im Einkauf?'),
    ],
    seen: { schlecht: 'Ein Deckel von oben mit vier Schrauben in vier Größen.', gut: 'Ein Deckel von oben mit vier Schrauben in derselben Größe.' },
  },
  {
    id: 'kleben',
    name: 'Deckel auf einem Gerät mit Akku',
    flaw: 'Der Deckel ist rundum fest verklebt',
    fix: 'Den Deckel anschrauben',
    reason: 'So lässt sich der Akku später wechseln',
    mis: 'kon-mis-gs-neu',
    why: { detailed: 'Ein Akku wird nach einigen Jahren schwach. Lässt sich der Deckel lösen, wechselt man nur den Akku. Beim verklebten Gerät ist oft alles Abfall, obwohl das meiste noch gut wäre.', short: 'Mit Schrauben wechselt man nur den Akku statt das ganze Gerät.' },
    wrongReasons: [
      light('Schrauben wiegen weniger als Klebstoff', 'Schrauben sind sogar schwerer. Was wird an diesem Gerät zuerst schwach?'),
      w('Schrauben dichten besser ab als Klebstoff', 'funktion', 'Dicht hält Klebstoff eher besser. Was wird an diesem Gerät zuerst schwach?'),
      w('So lässt sich das ganze Gerät besser verbrennen', 'verbrennen', 'Verbrennen ist kein Ziel. Was wird an diesem Gerät zuerst schwach?'),
    ],
    wrongFixes: [
      w('Den Deckel am Rand verschweißen', 'neu', 'Dann bekommt man ihn noch schlechter ab.'),
      w('Einen Klebstoff nehmen, der noch fester hält', 'neu', 'Fest genug hält der Deckel schon. Was soll in drei Jahren möglich sein?'),
      light('Den Deckel nur halb so dick machen', 'Dann ist er leichter, aber immer noch nicht zu öffnen.'),
    ],
    seen: { schlecht: 'Ein Gerät im Schnitt mit einem Akku darin, zwischen Deckel und Gehäuse liegt eine gelbe Schicht Klebstoff.', gut: 'Ein Gerät im Schnitt mit einem Akku darin, der Deckel ist mit zwei Schrauben befestigt.' },
  },
  {
    id: 'sorten',
    name: 'Kappe aus zwei Schichten',
    flaw: 'Zwei verschiedene Kunststoffe sind untrennbar verbunden',
    fix: 'Beide Schichten aus derselben Sorte herstellen',
    reason: 'Beim Einschmelzen bleibt alles sauber',
    mis: 'kon-mis-gs-mischen',
    why: { detailed: 'Verschiedene Kunststoffe vertragen sich in der Schmelze meist nicht, aus dem Gemisch wird nur etwas Minderwertiges. Ist alles aus einer Sorte, kann man das ganze Teil einschmelzen.', short: 'Gemischte Kunststoffe ergeben beim Einschmelzen meist nur Minderwertiges.' },
    wrongReasons: [
      light('Eine Sorte wiegt immer weniger als zwei', 'Das Gewicht hängt an Dicke und Dichte. Denk an das Ende der Kappe.'),
      w('Die Kappe lässt sich dann besser verbrennen', 'verbrennen', 'Brennen würden beide Fassungen. Gibt es etwas Besseres, das man am Ende tun kann?'),
      w('Eine Sorte hält Hitze immer besser aus als zwei', 'funktion', 'Das kommt auf die Sorte an. Denk an das Ende der Kappe.'),
    ],
    wrongFixes: [
      w('Eine dritte Sorte als Haftschicht dazwischenlegen', 'mischen', 'Dann sind es drei Sorten statt zwei.'),
      w('Die Kappe am Ende der Lebensdauer verbrennen', 'verbrennen', 'Dann ist der Werkstoff weg. Geht es auch anders?'),
      light('Beide Schichten halb so dick machen', 'Dann sind es immer noch zwei Sorten.'),
    ],
    seen: { schlecht: 'Eine Kappe im Schnitt aus zwei Schichten, beschriftet mit PP und PC.', gut: 'Eine Kappe im Schnitt aus zwei Schichten, beide beschriftet mit PP.' },
  },
  {
    id: 'ring',
    name: 'Welle, die in einem Gehäuse gleitet',
    flaw: 'Die Welle reibt direkt am großen Gehäuse',
    fix: 'Eine wechselbare Buchse einsetzen',
    reason: 'Es verschleißt nur ein kleines, billiges Teil',
    mis: 'kon-mis-gs-verschleiss',
    why: { detailed: 'Wo etwas gleitet, nutzt sich etwas ab. Eine Buchse fängt das auf und wird gewechselt, das teure Gehäuse bleibt.', short: 'Die Buchse nutzt sich ab, das teure Gehäuse bleibt.' },
    wrongReasons: [
      w('Mit einer Buchse gibt es überhaupt keine Reibung mehr', 'verschleiss', 'Reibung gibt es weiterhin. Welches Teil nutzt sich dabei ab?'),
      w('Die Welle läuft dadurch von selbst genauer', 'feiner', 'Genauer wird es dadurch nicht. Was nutzt sich mit der Zeit ab?'),
      light('Das Gehäuse wird durch die Buchse leichter', 'Um das Gewicht geht es hier nicht. Was nutzt sich mit der Zeit ab?'),
    ],
    wrongFixes: [
      w('Die Wand des Gehäuses viel dicker machen', 'verschleiss', 'Die Bohrung wird trotzdem weiter. Was müsste man dann ersetzen?'),
      w('Die Bohrung im Gehäuse feiner schleifen', 'feiner', 'Das verzögert den Verschleiß höchstens. Was müsste man am Ende ersetzen?'),
      w('Bei Verschleiß ein neues Gehäuse bestellen', 'neu', 'Das ist teuer und verbraucht viel Werkstoff. Wie bliebe das Gehäuse erhalten?'),
    ],
    seen: { schlecht: 'Ein Gehäuse im Schnitt, die Welle liegt direkt in seiner Bohrung.', gut: 'Ein Gehäuse im Schnitt, zwischen Bohrung und Welle steckt ein dünner Ring.' },
  },
  {
    id: 'klotz',
    name: 'Winkel für ein Regal',
    flaw: 'Der Winkel wird aus einem dicken Klotz gefräst',
    fix: 'Den Winkel aus Blech biegen',
    reason: 'Fast der ganze Stahl steckt danach im Teil',
    mis: 'kon-mis-gs-spaene',
    why: { detailed: 'Beim Fräsen wird der größte Teil des Klotzes zu Spänen. Sie wurden teuer erschmolzen, gewalzt und bezahlt. Beim Biegen bleibt der Werkstoff im Teil.', short: 'Beim Fräsen wird fast der ganze Klotz zu Spänen.' },
    wrongReasons: [
      w('Gebogene Teile sind genauer als gefräste', 'feiner', 'Genauer ist sogar das Fräsen. Schau auf den Rest des Klotzes.'),
      w('Blech rostet nicht, ein Klotz aus Stahl dagegen schon', 'spaene', 'Beides ist derselbe Stahl. Schau auf den Rest des Klotzes.'),
      w('Blech lässt sich am Ende besser verbrennen', 'verbrennen', 'Stahl verbrennt man nicht. Schau auf den Rest des Klotzes.'),
    ],
    wrongFixes: [
      w('Die Späne sammeln und einschmelzen', 'recyceln', 'Das ist besser als Wegwerfen, kostet aber viel Energie. Wie entstehen erst gar keine Späne?'),
      w('Den Winkel danach auf allen Seiten schleifen', 'ueberall', 'Das macht noch mehr Arbeit und noch mehr Späne.'),
      w('Einen größeren Klotz nehmen', 'spaene', 'Dann fallen noch mehr Späne an.'),
    ],
    seen: { schlecht: 'Ein Winkel im Umriss eines großen gestrichelten Klotzes, daneben Späne.', gut: 'Ein gebogener Winkel, daneben gestrichelt ein flacher Blechstreifen.' },
  },
  {
    id: 'zeichen',
    name: 'Großes Teil aus Kunststoff',
    flaw: 'Am Teil steht nicht, aus welcher Sorte es besteht',
    fix: 'Ein Zeichen für die Sorte einprägen',
    reason: 'Beim Sortieren erkennt man den Werkstoff',
    mis: 'kon-mis-gs-kennzeichen',
    why: { detailed: 'Viele Kunststoffe sehen gleich aus. Steht die Sorte auf dem Teil, landet es im richtigen Behälter und wird wieder ein guter Werkstoff. Das Zeichen kostet nichts, es steckt in der Form.', short: 'Mit Zeichen landet das Teil im richtigen Behälter.' },
    wrongReasons: [
      w('Das eingeprägte Zeichen macht die Wand fester', 'kennzeichen', 'Fester wird sie davon nicht. Wer liest das Zeichen, und wann?'),
      w('Der Kunde soll den Hersteller leichter finden', 'kennzeichen', 'Dafür gäbe es das Typenschild. Wer liest dieses Zeichen, und wann?'),
      w('So weiß man, wie heiß es im Ofen brennt', 'verbrennen', 'Verbrennen ist nicht das Ziel. Wer liest das Zeichen, und wann?'),
    ],
    wrongFixes: [
      w('Das Teil in einer auffälligen Farbe spritzen', 'kennzeichen', 'Jede Sorte gibt es in jeder Farbe. Woran erkennt man sie sicher?'),
      w('Einen Aufkleber aus Metallfolie anbringen', 'mischen', 'Die Folie ist selbst ein fremder Stoff, der beim Einschmelzen stört.'),
      light('Das Teil mit dünnerer Wand spritzen', 'Dann ist es leichter, aber die Sorte kennt noch immer niemand.'),
    ],
    seen: { schlecht: 'Eine glatte Kunststoffschale von unten.', gut: 'Eine Kunststoffschale von unten, darauf ein Dreieck aus Pfeilen mit den Buchstaben PP.' },
  },
  {
    id: 'auflage',
    name: 'Platte auf einem Gestell',
    flaw: 'Die ganze Unterseite ist gefräst',
    fix: 'Nur zwei schmale Auflagen vorsehen und fräsen',
    reason: 'Bearbeitet wird nur, was wirklich aufliegt',
    mis: 'kon-mis-gs-flaeche',
    why: { detailed: 'Zwei schmale Leisten tragen die Platte genauso gut. Der Fräser muss nur noch einen Bruchteil der Fläche abfahren, und die Platte wackelt weniger, weil die Mitte frei ist.', short: 'Zwei Leisten tragen genauso gut, gefräst wird viel weniger.' },
    wrongReasons: [
      w('Eine kleine Fläche dichtet besser ab als eine große', 'flaeche', 'Abdichten soll hier nichts. Vergleiche den Weg des Fräsers.'),
      w('Raue Flächen liegen genauer auf als glatte', 'rauheit', 'Aufliegen sollen gerade die glatten Flächen. Vergleiche den Weg des Fräsers.'),
      light('Die Platte soll möglichst wenig wiegen', 'Etwas leichter wird sie, aber darum geht es nicht. Vergleiche den Weg des Fräsers.'),
    ],
    wrongFixes: [
      w('Die Unterseite nach dem Fräsen noch schleifen', 'feiner', 'Das macht noch mehr Arbeit. Welche Teile der Fläche braucht man überhaupt?'),
      w('Die Unterseite ganz roh lassen', 'grob', 'Dann wackelt die Platte. Welche Teile der Fläche braucht man?'),
      w('Eine dicke Schicht Lack auftragen', 'flaeche', 'Lack macht die Fläche nicht eben. Welche Teile der Fläche braucht man?'),
    ],
    seen: { schlecht: 'Eine Platte im Schnitt auf einem Gestell, die blaue Linie für „bearbeitet“ läuft über die ganze Unterseite.', gut: 'Eine Platte im Schnitt mit zwei schmalen Leisten auf einem Gestell, nur unter den Leisten ist eine blaue Linie.' },
  },
]
export const principleSpot = (id: string) => PRINCIPLE_SPOTS.find((s) => s.id === id)

export type PrincipleTile = { readonly spot: PrincipleSpot; readonly side: SpotSide }
export const principleSpotId = (id: string, side: SpotSide) => `kon-grund:${id}-${side}`
export const principleTilesId = (tiles: readonly { readonly id: string; readonly side: SpotSide }[]) => `kon-grund-stellen:${tiles.map((t) => `${t.id}-${t.side}`).join(',')}`
