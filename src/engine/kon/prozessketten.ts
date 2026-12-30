import type { Explanation } from '../quiz/types.ts'
import type { MainId } from './din8580.ts'

// Prozessketten zur Einteilung nach DIN 8580 (M15 Schritt 7, Vorlesung GL 30–31): eigene Beispiele. Jeder Schritt braucht die davor, also gilt
// die Reihenfolge auch, wenn einzelne Schritte fehlen (jede Auswahl aus einer Kette ist wieder eindeutig).

const e = (detailed: string, short: string): Explanation => ({ detailed, short })

export type ChainMis = 'kon-mis-din-kette' | 'kon-mis-din-fein-zuerst' | 'kon-mis-din-schicht-frueh'
export type ChainStep = {
  readonly id: string
  readonly text: string
  readonly main: MainId
  readonly sub?: string
  // Warum der Schritt erst jetzt kommt, nicht früher (Satz mit Punkt): beantwortet auch „Warum steht er nicht weiter vorn?“
  readonly why: string
  // Rückfrage, wenn er zu früh steht; passt zu jedem Schritt davor und nennt keinen
  readonly early: Explanation
  readonly mis: ChainMis
}
// the: „Das Teil ist …“ im Satz („für ein Zahnrad“)
export type ProcessChain = { readonly id: string; readonly name: string; readonly forText: string; readonly steps: readonly ChainStep[] }

const s = (id: string, text: string, main: MainId, sub: string | null, why: string, early: Explanation, mis: ChainMis = 'kon-mis-din-kette'): ChainStep => ({ id, text, main, ...(sub ? { sub } : {}), why, early, mis })
// der erste Schritt steht nie zu früh
const START = e('Damit fängt alles an.', 'Damit fängt alles an.')

export const CHAINS_8580: readonly ProcessChain[] = [
  {
    id: 'zahnrad', name: 'Zahnrad aus Stahl', forText: 'ein Zahnrad aus Stahl',
    steps: [
      s('saegen', 'Ein Stück von der Stange absägen', 'trennen', '3.2', 'Zuerst braucht man genau so viel Stahl, wie in das Rad passt.', START),
      s('schmieden', 'Den Rohling schmieden', 'umformen', '2.1', 'Ins Werkzeug passt nur ein Stück mit genau so viel Stahl, wie das Rad braucht.', e('Was legt man in das Schmiedewerkzeug? So ein Stück muss es erst geben.', 'Was legt man in das Schmiedewerkzeug?')),
      s('drehen', 'Das Rad außen und in der Bohrung drehen', 'trennen', '3.2', 'Hammer und Hitze hätten eine genaue Form vorher wieder verdorben.', e('Drehen macht die Form genau. Was würde diese Genauigkeit danach wieder verderben?', 'Was würde die genaue Form danach wieder verderben?')),
      s('zaehne', 'Die Zähne fräsen', 'trennen', '3.2', 'Die Zähne müssen gleichmäßig um die gedrehte Mitte liegen.', e('Die Zähne sollen genau rund um die Mitte sitzen. Wonach richtet sich der Fräser?', 'Wonach richtet sich der Fräser?')),
      s('haerten', 'Die Zähne härten', 'stoff', null, 'Harte Zähne ließen sich kaum noch fräsen, darum kommt das Härten danach.', e('Danach ist der Stahl sehr hart. Welche Arbeiten werden dadurch mühsam?', 'Welche Arbeiten macht harter Stahl mühsam?')),
      s('schleifen', 'Die Zahnflanken schleifen', 'trennen', '3.3', 'Durch das Härten hat sich das Rad leicht verzogen, Schleifen macht es wieder genau.', e('Schleifen ist die feinste Arbeit am Rad. Was könnte die Flanken danach noch verziehen?', 'Was könnte die Flanken danach noch verziehen?'), 'kon-mis-din-fein-zuerst'),
    ],
  },
  {
    id: 'gehaeuse', name: 'Gehäuse aus Blech', forText: 'ein Gehäuse aus Blech',
    steps: [
      s('zuschnitt', 'Den flachen Zuschnitt aus dem Blech scheren', 'trennen', '3.1', 'Eben liegend lässt sich das Blech am leichtesten schneiden.', START),
      s('kanten', 'Die Seiten hochbiegen', 'umformen', '2.4', 'Das Blech muss vorher genau die richtige Größe haben, sonst passen die Seiten nicht.', e('Was wird hier gebogen? Es muss schon die richtige Größe haben.', 'Hat das Blech schon die richtige Größe?')),
      s('ecken', 'Die Ecken verschweißen', 'fuegen', '4.6', 'Erst am gebogenen Kasten stoßen die Kanten aneinander.', e('Wo treffen sich zwei Kanten? Am flachen Blech gibt es noch keine Ecke.', 'Gibt es die Ecke schon?')),
      s('waschen', 'Fett und Schweißspuren abwaschen', 'trennen', '3.6', 'Beim Schweißen wird das Teil noch einmal schmutzig, und auf Schmutz haftet kein Lack.', e('Danach soll das Gehäuse sauber bleiben. Welche Arbeit macht es noch einmal schmutzig?', 'Welche Arbeit macht das Gehäuse noch einmal schmutzig?')),
      s('lack', 'Das Gehäuse lackieren', 'beschichten', null, 'Vorher wäre der Lack beim Schweißen verbrannt.', e('Was geschieht mit frischem Lack bei den anderen Schritten, zum Beispiel durch Hitze oder Fett?', 'Was geschieht dabei mit dem frischen Lack?'), 'kon-mis-din-schicht-frueh'),
      s('platine', 'Die Platine einschrauben', 'fuegen', '4.3', 'Die Elektronik verträgt weder Schweißhitze noch Waschbad noch Lack.', e('Stell dir die Elektronik bei den anderen Schritten vor: Hitze, Wasser, Lack. Hält sie das aus?', 'Verträgt die Elektronik die anderen Schritte?')),
    ],
  },
  {
    id: 'pumpe', name: 'Pumpengehäuse aus Gusseisen', forText: 'ein Pumpengehäuse aus Gusseisen',
    steps: [
      s('giessen', 'Das Gehäuse gießen', 'urformen', '1.1', 'Aus der Schmelze entsteht der erste feste Körper.', START),
      s('anguss', 'Einguss und Speiser absägen', 'trennen', '3.2', 'Diese Reste hängen erst nach dem Gießen am Teil.', e('Woran hängen Einguss und Speiser? Das Teil muss es dafür schon geben.', 'Woran hängen Einguss und Speiser?')),
      s('fraesen', 'Dichtfläche und Lagersitz fräsen', 'trennen', '3.2', 'Mit Einguss und Speiser ließe sich das Teil kaum in die Maschine spannen.', e('Beim Fräsen muss das Teil fest und frei zugänglich in der Maschine liegen. Was steht noch im Weg?', 'Was steht in der Maschine noch im Weg?')),
      s('spuelen', 'Späne und Öl abwaschen', 'trennen', '3.6', 'Die Späne entstehen erst beim Fräsen.', e('Woher kommen die Späne, die man hier abwäscht?', 'Woher kommen die Späne?')),
      s('lager', 'Das Lager einpressen', 'fuegen', '4.3', 'Erst jetzt ist der Sitz genau und sauber.', e('Das Lager braucht einen genauen und sauberen Sitz. Ist er das hier schon?', 'Ist der Sitz schon genau und sauber?')),
      s('deckel', 'Den Deckel aufschrauben', 'fuegen', '4.3', 'Er verschließt das Gehäuse, danach kommt man innen nicht mehr heran.', e('Danach ist das Gehäuse zu. Was muss vorher noch hinein?', 'Was muss vorher noch hinein?')),
    ],
  },
  {
    id: 'dose', name: 'Getränkedose', forText: 'eine Getränkedose',
    steps: [
      s('scheibe', 'Eine runde Scheibe aus dem Blech stanzen', 'trennen', '3.1', 'Aus der Scheibe wird später der ganze Becher.', START),
      s('becher', 'Einen Becher tiefziehen', 'umformen', '2.2', 'Der Stempel braucht eine runde Scheibe, die er in die Form ziehen kann.', e('Was liegt unter dem Stempel? So ein Stück muss es erst geben.', 'Was liegt unter dem Stempel?')),
      s('rand', 'Den welligen Rand gerade abschneiden', 'trennen', '3.1', 'Wellig wird der Rand erst beim Tiefziehen.', e('Ein flaches Blech hat keinen welligen Rand. Wodurch entsteht er?', 'Wodurch wird der Rand wellig?')),
      s('waschen', 'Das Ziehfett abwaschen', 'trennen', '3.6', 'Solange der Stempel arbeitet, wird das Fett noch gebraucht.', e('Das Fett braucht man bei der Arbeit am Blech. Ist sie hier schon fertig?', 'Wird das Fett noch gebraucht?')),
      s('lack', 'Den Becher lackieren', 'beschichten', null, 'Der Lack haftet nur auf sauberem Blech, das nicht mehr stark verformt wird.', e('Lack haftet nur auf sauberem Metall und reißt, wenn man es stark verformt. Was kommt also noch vorher?', 'Was würde den Lack beschädigen?'), 'kon-mis-din-schicht-frueh'),
      s('fuellen', 'Das Getränk einfüllen', 'fuegen', '4.2', 'Erst jetzt ist der Becher fertig und innen sauber.', e('Stell dir die anderen Schritte mit einem vollen Becher vor.', 'Ginge der Rest auch mit vollem Becher?')),
      s('falzen', 'Den Deckel auffalzen', 'fuegen', '4.5', 'Danach ist die Dose zu, und man könnte nichts mehr einfüllen.', e('Danach ist die Dose zu. Was fehlt ihr noch?', 'Danach ist die Dose zu. Was fehlt ihr noch?')),
    ],
  },
  {
    id: 'dreher', name: 'Schraubendreher', forText: 'einen Schraubendreher',
    steps: [
      s('draht', 'Ein Stück Draht abschneiden', 'trennen', '3.1', 'Daraus wird die Klinge.', START),
      s('spitze', 'Die Spitze flach schmieden', 'umformen', '2.1', 'Erst das abgeschnittene Stück hat ein Ende an der richtigen Stelle.', e('Schmieden geht nur mit weichem Stahl in der richtigen Länge. Hast du beides?', 'Ist der Stahl hier weich und schon kurz genug?')),
      s('haerten', 'Die Klinge härten', 'stoff', null, 'Harter Stahl würde unter dem Hammer brechen, statt sich zu formen.', e('Harter Stahl bricht eher, als dass er sich formen lässt. Was soll noch geformt werden?', 'Was soll noch geformt werden?')),
      s('chrom', 'Die Klinge verchromen', 'beschichten', null, 'Der Überzug schützt vor Rost, beim Härten hätte die Hitze ihn zerstört.', e('Ein dünner Überzug verträgt weder starke Hitze noch Hammerschläge. Was steht noch an?', 'Verträgt der Überzug alles, was noch kommt?'), 'kon-mis-din-schicht-frueh'),
      s('griff', 'Den Griff aus Kunststoff um die Klinge spritzen', 'fuegen', '4.4', 'Kunststoff verträgt weder Härteofen noch Chrombad.', e('Überleg, was der Kunststoff bei den anderen Schritten aushalten müsste.', 'Was müsste der Kunststoff noch aushalten?')),
    ],
  },
  {
    id: 'schraube', name: 'Schraube', forText: 'eine Schraube',
    steps: [
      s('ziehen', 'Den Draht auf den richtigen Durchmesser ziehen', 'umformen', '2.2', 'Am langen Draht geht das in einem Zug für tausende Schrauben.', START),
      s('schneiden', 'Ein Stück vom Draht abschneiden', 'trennen', '3.1', 'Erst nach dem Ziehen stimmt die Dicke, die jedes Stück haben soll.', e('Den Durchmesser stellt man am langen Draht ein. Stimmt er hier schon?', 'Stimmt der Durchmesser schon?')),
      s('kopf', 'Den Kopf anstauchen', 'umformen', '2.1', 'Dafür muss der Draht schon abgeschnitten sein, denn gedrückt wird auf das Ende des kurzen Stücks.', e('Der Kopf sitzt am Ende eines kurzen Stücks. Gibt es das hier schon?', 'Gibt es das kurze Stück schon?')),
      s('gewinde', 'Das Gewinde walzen', 'umformen', '2.1', 'Beim Anstauchen des Kopfs würde ein fertiges Gewinde zerdrückt.', e('Beim Walzen muss der Stahl weich und das Teil sonst schon in Form sein.', 'Ist das Teil sonst schon in Form?')),
      s('haerten', 'Die Schraube härten', 'stoff', null, 'Nach dem Härten ließe sich kaum noch etwas formen.', e('Danach ist der Stahl hart. Was muss man noch formen?', 'Was muss man danach noch formen?')),
      s('zink', 'Die Schraube verzinken', 'beschichten', null, 'Die Zinkschicht schützt vor Rost, im Härteofen würde sie schmelzen.', e('Zink schmilzt schon bei gut $400$ °C. Welche Arbeit ist viel heißer?', 'Zink schmilzt leicht. Was steht noch an?'), 'kon-mis-din-schicht-frueh'),
    ],
  },
  {
    id: 'rahmen', name: 'Fahrradrahmen aus Aluminium', forText: 'ein Fahrrad mit Aluminiumrahmen',
    steps: [
      s('rohre', 'Die Rohre auf Länge sägen', 'trennen', '3.2', 'Jedes Rohr braucht seine eigene Länge.', START),
      s('enden', 'Die Rohrenden rund ausfräsen', 'trennen', '3.2', 'Wo das Ende liegt, steht erst fest, wenn das Rohr seine Länge hat.', e('Wo liegen die Enden? Das weiß man erst, wenn das Rohr seine Länge hat.', 'Hat das Rohr schon seine Länge?')),
      s('schweissen', 'Die Rohre zum Rahmen schweißen', 'fuegen', '4.6', 'Nur bei dicht anliegenden Enden wird die Naht gut.', e('Für eine gute Naht müssen die Enden dicht aneinanderliegen. Tun sie das schon?', 'Liegen die Enden schon dicht aneinander?')),
      s('ofen', 'Den Rahmen im Ofen fester machen', 'stoff', null, 'Das Schweißen hat das Aluminium an den Nähten weich gemacht.', e('Schweißhitze macht dieses Aluminium wieder weich. Ist sie schon vorbei?', 'Kommt danach noch Schweißhitze?')),
      s('lack', 'Den Rahmen lackieren', 'beschichten', null, 'Schweißhitze und Ofen hätten den Lack zerstört.', e('Welche der anderen Arbeiten würde den Lack verbrennen?', 'Was würde den Lack verbrennen?'), 'kon-mis-din-schicht-frueh'),
      s('raeder', 'Räder und Lenker anschrauben', 'fuegen', '4.3', 'Reifen und Griffe vertragen weder Ofen noch Lack.', e('Stell dir Reifen und Griffe bei den anderen Schritten vor.', 'Vertragen Reifen und Griffe den Rest?')),
    ],
  },
  {
    id: 'druckteil', name: 'Halter aus dem 3D-Drucker, aus Metall', forText: 'einen Halter aus dem 3D-Drucker, aus Metall',
    steps: [
      s('drucken', 'Den Halter mit dem Laser aus Metallpulver aufbauen', 'urformen', '1.10', 'Der Laser schmilzt das Pulver Schicht für Schicht zu einem Körper.', START),
      s('gluehen', 'Den Halter glühen, damit innere Spannungen verschwinden', 'stoff', null, 'Die Spannungen entstehen beim Drucken, vorher gibt es nichts zu beseitigen.', e('Wo sitzt der Halter beim Glühen? Und gibt es ihn schon?', 'Gibt es den Halter schon?')),
      s('platte', 'Den Halter von der Druckplatte sägen', 'trennen', '3.2', 'Ohne das Glühen würden ihn die Spannungen jetzt verbiegen.', e('Die Platte hält den Halter gerade. Solange er unter Spannung steht, braucht er sie.', 'Steht der Halter noch unter Spannung?')),
      s('fraesen', 'Die Sägefläche glatt fräsen', 'trennen', '3.2', 'Die raue Fläche entsteht erst beim Sägen.', e('Eine Sägefläche entsteht erst durch das Sägen.', 'Gibt es die Sägefläche schon?')),
      s('waschen', 'Den Halter entfetten', 'trennen', '3.6', 'Beim Sägen und Fräsen kommt noch einmal Öl an den Halter, und darauf haftet kein Lack.', e('Welche Arbeit macht den Halter danach noch einmal ölig?', 'Was macht den Halter noch einmal ölig?')),
      s('lack', 'Den Halter lackieren', 'beschichten', null, 'Erst jetzt ist er fertig bearbeitet und sauber.', e('Der Lack soll am Ende heil und fest sein. Welche Arbeit würde ihn wieder abkratzen oder lösen?', 'Was würde den Lack wieder zerstören?'), 'kon-mis-din-schicht-frueh'),
    ],
  },
  {
    id: 'topf', name: 'Emaillierter Kochtopf', forText: 'einen emaillierten Kochtopf',
    steps: [
      s('scheibe', 'Eine runde Scheibe aus dem Blech stanzen', 'trennen', '3.1', 'Die Größe der Scheibe legt die Größe des Topfs fest.', START),
      s('ziehen', 'Den Topf tiefziehen', 'umformen', '2.2', 'Der Stempel braucht eine runde Scheibe, die er in die Form ziehen kann.', e('Was liegt unter dem Stempel? So ein Stück muss es erst geben.', 'Was liegt unter dem Stempel?')),
      s('rand', 'Den welligen Rand abschneiden', 'trennen', '3.1', 'Wellig wird der Rand erst beim Tiefziehen.', e('Eine flache Scheibe hat keinen welligen Rand. Wodurch entsteht er?', 'Wodurch wird der Rand wellig?')),
      s('griffe', 'Die Griffe anschweißen', 'fuegen', '4.6', 'Vorher wären sie beim Beschneiden im Weg gewesen.', e('Mit Griffen passt der Topf nicht mehr in jedes Werkzeug. Was steht noch an?', 'Wären die Griffe noch irgendwo im Weg?')),
      s('waschen', 'Fett und Schweißspuren abwaschen', 'trennen', '3.6', 'Beim Schweißen wird der Topf noch einmal schmutzig, und auf Schmutz hält keine Emaille.', e('Danach soll der Topf sauber bleiben. Welche Arbeit macht ihn noch einmal schmutzig?', 'Was macht den Topf noch einmal schmutzig?')),
      s('emaille', 'Den Topf emaillieren', 'beschichten', null, 'Emaille ist wie Glas: Beim Biegen, Schneiden oder Schweißen würde sie abplatzen.', e('Emaille ist hart und spröde wie Glas. Welche Arbeit würde sie abplatzen lassen?', 'Was ließe die Emaille abplatzen?'), 'kon-mis-din-schicht-frueh'),
    ],
  },
  {
    id: 'welle', name: 'Welle mit Kugellager', forText: 'eine Welle mit Kugellager',
    steps: [
      s('saegen', 'Ein Stück von der Stange absägen', 'trennen', '3.2', 'So passt das Rohteil in die Drehmaschine.', START),
      s('drehen', 'Die Absätze drehen', 'trennen', '3.2', 'Die ganze Stange wäre zu lang für die Drehmaschine.', e('Die ganze Stange ist zu lang für die Drehmaschine.', 'Passt das Rohteil schon in die Drehmaschine?')),
      s('nut', 'Die Nut für die Passfeder fräsen', 'trennen', '3.2', 'Die Nut sitzt in einem gedrehten Absatz.', e('Wie tief wird die Nut? Das misst man von der fertigen runden Fläche aus.', 'Von welcher Fläche aus misst man die Tiefe der Nut?')),
      s('haerten', 'Die Lagersitze härten', 'stoff', null, 'Gehärteter Stahl ließe sich nur noch schwer drehen und fräsen.', e('Danach ist der Stahl hart. Welche Werkzeuge hätten es dann schwer?', 'Welche Werkzeuge hätten es danach schwer?')),
      s('schleifen', 'Die Lagersitze schleifen', 'trennen', '3.3', 'Das Härten hat die Welle leicht verzogen, erst jetzt lohnt sich die Feinarbeit.', e('Das ist die genaueste Arbeit an der Welle. Was könnte das Maß danach wieder verändern?', 'Was könnte das genaue Maß wieder verändern?'), 'kon-mis-din-fein-zuerst'),
      s('lager', 'Das Kugellager aufpressen', 'fuegen', '4.3', 'Es braucht einen genauen Sitz, und Schleifstaub würde es zerstören.', e('Ein Lager verträgt weder Hitze noch Schleifstaub und braucht einen genauen Sitz.', 'Ist der Sitz schon genau und fertig?')),
    ],
  },
  {
    id: 'altgeraet', name: 'Neues Teil aus einem alten Gerät', forText: 'ein neues Kunststoffteil aus einem alten Gerät',
    steps: [
      s('zerlegen', 'Das alte Gerät auseinanderschrauben', 'trennen', '3.5', 'Akku, Platine und Schrauben müssen heraus, übrig bleibt reiner Kunststoff.', START),
      s('stuecke', 'Das leere Gehäuse in kleine Stücke schneiden', 'trennen', '3.1', 'Akku und Schrauben müssen vorher heraus, sie dürfen nicht ins Schneidwerk geraten.', e('Der Akku darf nie in ein Schneidwerk geraten. Ist er schon draußen?', 'Ist der Akku schon draußen?')),
      s('waschen', 'Die Stücke waschen', 'trennen', '3.6', 'Erst an kleinen Stücken kommt das Wasser überall hin.', e('Gewaschen werden die Stücke. Gibt es sie schon?', 'Gibt es die Stücke schon?')),
      s('spritzen', 'Die Stücke schmelzen und ein neues Teil spritzen', 'urformen', null, 'Aus der Schmelze ließe sich der Schmutz nicht mehr herauswaschen.', e('In der Schmelze lässt sich nichts mehr abwaschen und aussortieren.', 'Ist der Kunststoff schon rein?')),
      s('lack', 'Das neue Teil lackieren', 'beschichten', null, 'Das neue Teil, auf das die Schicht soll, gibt es vorher noch nicht.', e('Welches Teil soll die Schicht bekommen? Gibt es das schon?', 'Gibt es das Teil schon, das die Schicht bekommt?'), 'kon-mis-din-schicht-frueh'),
    ],
  },
]
export const chain8580 = (id: string) => CHAINS_8580.find((c) => c.id === id)

// ---------------------------------------------------------------- Zwei Wege zum selben Teil

// Ein Weg fast ohne eigenes Werkzeug (wenige Stück) und einer mit teurem Werkzeug (viele Stück); main: Hauptgruppe, die dem Teil die Form gibt
export type Way = { readonly text: string; readonly main: MainId; readonly process: string }
export type TwoWays = { readonly id: string; readonly part: string; readonly few: number; readonly many: number; readonly small: Way; readonly large: Way }
export const TWO_WAYS: readonly TwoWays[] = [
  { id: 'hebel', part: 'Hebel aus Stahl', few: 5, many: 100000, small: { text: 'aus einem vollen Block fräsen', main: 'trennen', process: 'fraesen' }, large: { text: 'im Gesenk schmieden und kurz nacharbeiten', main: 'umformen', process: 'schmieden' } },
  { id: 'zahnrad', part: 'Zahnrad aus Kunststoff', few: 4, many: 300000, small: { text: 'aus einer Platte fräsen', main: 'trennen', process: 'fraesen' }, large: { text: 'fertig in eine Form spritzen', main: 'urformen', process: 'spritzguss' } },
  { id: 'gehaeuse', part: 'Gehäuse aus Aluminium', few: 3, many: 80000, small: { text: 'aus einem vollen Block fräsen', main: 'trennen', process: 'fraesen' }, large: { text: 'mit Druck in eine Stahlform gießen', main: 'urformen', process: 'druckguss' } },
  { id: 'konsole', part: 'Konsole für eine Maschine', few: 6, many: 40000, small: { text: 'aus Blechen zusammenschweißen', main: 'fuegen', process: 'naht' }, large: { text: 'aus Gusseisen mit einem Modell gießen', main: 'urformen', process: 'sandguss' } },
  { id: 'bolzen', part: 'Bolzen mit breitem Kopf', few: 10, many: 500000, small: { text: 'aus einer dicken Stange drehen', main: 'trennen', process: 'drehen' }, large: { text: 'aus Draht den Kopf anstauchen', main: 'umformen', process: 'stauchen' } },
  { id: 'wanne', part: 'Wanne aus Blech', few: 8, many: 60000, small: { text: 'aus einzelnen Blechen zusammenschweißen', main: 'fuegen', process: 'naht' }, large: { text: 'in einem Werkzeug tiefziehen', main: 'umformen', process: 'tiefziehen' } },
  { id: 'griff', part: 'Griff aus Kunststoff', few: 2, many: 250000, small: { text: 'mit Filament drucken', main: 'urformen', process: 'fdm' }, large: { text: 'mit zwei Hälften einer Stahlform spritzen', main: 'urformen', process: 'spritzguss' } },
]
