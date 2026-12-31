import type { DesignSpot, SpotSide } from './designSpots.ts'

// Stellen an 3D-Druck-Teilen (M15 Schritt 9, Vorlesung FGK 154–183): je Stelle eine ungünstige und eine günstige Ausführung mit Regel, Grund und
// Abhilfe. Bilder, Aufgaben und Erklärungen lesen dieselben Daten; gezeichnet in ui/kon/PrintSpotView.tsx.

export type PrintSpotId = 'tropfen' | 'fase' | 'mutter' | 'spalt' | 'wand' | 'bruecke' | 'rand' | 'innen' | 'hohl' | 'schrift' | 'auflage'
export type PrintSpot = DesignSpot & { readonly id: PrintSpotId }
// Stellen, in deren Bild das Druckbett zu sehen ist (Bildunterschrift)
export const ON_BED: readonly PrintSpotId[] = ['tropfen', 'fase', 'bruecke', 'rand', 'auflage']
const w = (detailed: string, short: string) => ({ detailed, short })

export const PRINT_SPOTS: readonly PrintSpot[] = [
  {
    id: 'tropfen',
    name: 'Liegende Bohrung',
    apart: ['bruecke'],
    flaw: 'Die Decke der runden Bohrung hängt oben durch',
    fix: 'Die Bohrung als Tropfen mit der Spitze nach oben zeichnen',
    reason: 'Beide Seiten steigen steil genug an und tragen sich selbst',
    mis: 'kon-mis-dt-tropfen',
    why: w('Bei einer runden Bohrung ist die Decke ganz oben waagerecht, dort sacken die Stränge ab. Beim Tropfen laufen die Seiten schräg zusammen, jede Schicht liegt fast ganz auf der darunter.', 'Beim Tropfen liegt jede Schicht fast ganz auf der darunter.'),
    wrongReasons: [
      ['Der Tropfen lässt sich mit einem kleineren Bohrer nacharbeiten', 'kon-mis-dt-loch', w('Die Größe des Bohrers hat mit der Spitze nichts zu tun. Schau auf die Decke der Bohrung.', 'Schau auf die Decke der Bohrung.')],
      ['Durch die Spitze wird das Teil innen weniger gefüllt', 'kon-mis-dt-fuellung', w('Die Füllung stellt man am Drucker ein. Schau auf die Decke der Bohrung.', 'Die Füllung stellt man am Drucker ein.')],
      ['Eine Schraube sitzt in der Spitze fester als im runden Loch', 'kon-mis-dt-gewinde', w('Die Spitze berührt die Schraube gar nicht. Schau auf die Decke der Bohrung während des Drucks.', 'Die Spitze berührt die Schraube gar nicht.')],
    ],
    wrongFixes: [
      ['Den Durchmesser der Bohrung in der Zeichnung enger tolerieren', 'kon-mis-dt-genau'],
      ['Die Bohrung rund lassen und den Drucker langsamer stellen', 'kon-mis-dt-abhilfe'],
      ['Den Tropfen mit der Spitze nach unten zum Druckbett zeichnen', 'kon-mis-dt-tropfen', w('Unten liegt die Bohrung sowieso auf. Welche Stelle sackt ab?', 'Unten liegt die Bohrung sowieso auf.')],
    ],
    seen: { schlecht: 'Ein Klotz auf dem Druckbett mit runder, liegender Bohrung. Oben hängen Stränge in die Öffnung.', gut: 'Ein Klotz auf dem Druckbett mit liegender Bohrung, die oben spitz zuläuft.' },
  },
  {
    id: 'fase',
    name: 'Unterkante am Druckbett',
    apart: ['rand'],
    flaw: 'Der Radius beginnt ganz unten fast waagerecht',
    fix: 'Die Unterkante mit einer Fase von 45° zeichnen',
    reason: 'Schon die ersten Schichten steigen dadurch steil genug an',
    mis: 'kon-mis-dt-kante',
    why: w('Ein Radius läuft am Druckbett flach aus. Die ersten Schichten stehen dort weit über und sacken ab. Eine Fase steigt von Anfang an gleichmäßig an.', 'Ein Radius läuft am Druckbett flach aus, eine Fase nicht.'),
    wrongReasons: [
      ['Die schräge Kante haftet besser am Druckbett als die runde', 'kon-mis-dt-auflage', w('Die Auflage wird durch beide Formen etwas kleiner. Vergleiche, wie steil die ersten Schichten ansteigen.', 'Vergleiche, wie steil die ersten Schichten ansteigen.')],
      ['Die Fase nimmt mehr Kraft quer zu den Schichten auf', 'kon-mis-dt-last', w('Um eine Kraft geht es an dieser Kante nicht. Vergleiche, wie steil die ersten Schichten ansteigen.', 'Um eine Kraft geht es an dieser Kante nicht.')],
      ['Eine Fase hat weniger Schichten und druckt sich schneller', 'kon-mis-dt-hoehe', w('Das Teil bleibt gleich hoch, also auch die Anzahl der Schichten. Vergleiche ihren Anstieg.', 'Die Anzahl der Schichten bleibt gleich.')],
    ],
    wrongFixes: [
      ['Den Radius an der Unterkante deutlich größer wählen', 'kon-mis-dt-kante', w('Auch ein größerer Radius beginnt am Bett flach, nur noch weiter außen.', 'Auch ein größerer Radius beginnt flach.')],
      ['Die erste Schicht mit mehr Füllung drucken', 'kon-mis-dt-fuellung', w('Die Füllung liegt innen. Hier geht es um die Form der Außenkante.', 'Die Füllung liegt innen.')],
      ['Den Radius lassen und die Kante langsamer drucken', 'kon-mis-dt-abhilfe'],
    ],
    seen: { schlecht: 'Ein Teil auf dem Druckbett, seine beiden Unterkanten sind abgerundet.', gut: 'Ein Teil auf dem Druckbett, seine beiden Unterkanten sind schräg abgeschnitten.' },
  },
  {
    id: 'mutter',
    name: 'Verschraubung',
    given: 'Die Schraube wird oft gelöst und wieder angezogen',
    flaw: 'Das gedruckte Gewinde nutzt sich beim Schrauben schnell ab',
    fix: 'Eine Tasche vorsehen und eine Mutter aus Metall einlegen',
    reason: 'Das Gewinde aus Metall nimmt die Kraft auf und bleibt heil',
    mis: 'kon-mis-dt-gewinde',
    why: w('Gedruckte Gewindegänge sind rau, weich und liegen quer zur Kraft in Schichten. Eine eingelegte Mutter hat ein Gewinde aus Metall und drückt mit ihrer ganzen Fläche auf den Kunststoff.', 'Eine Mutter hat ein Gewinde aus Metall, der Kunststoff wird nur gedrückt.'),
    wrongReasons: [
      ['Mit der Mutter muss das Teil innen nicht mehr gefüllt werden', 'kon-mis-dt-fuellung', w('Rund um eine Verschraubung braucht es eher mehr Füllung. Was geschieht mit dem Gewinde?', 'Was geschieht mit dem Gewinde?')],
      ['Ein Loch mit Mutter wird beim Drucken genauer rund', 'kon-mis-dt-loch', w('Das Loch wird dadurch nicht genauer. Was geschieht mit dem Gewinde beim Lösen und Anziehen?', 'Das Loch wird dadurch nicht genauer.')],
      ['Die Schraube zieht die Schichten so stärker auseinander', 'kon-mis-dt-last', w('Das wäre ein Nachteil. Was geschieht mit dem Gewinde beim Lösen und Anziehen?', 'Das wäre ein Nachteil.')],
    ],
    wrongFixes: [
      ['Das Gewinde mit feinerer Steigung drucken', 'kon-mis-dt-gewinde', w('Feinere Gänge gelingen noch schlechter und tragen noch weniger.', 'Feinere Gänge gelingen noch schlechter.')],
      ['Das gedruckte Gewinde enger tolerieren', 'kon-mis-dt-genau'],
      ['Die Schraube beim Anziehen vorsichtiger drehen', 'kon-mis-dt-abhilfe', w('Das Gewinde bleibt dabei weich und rau. Überlege, was sich an der Zeichnung ändern lässt.', 'Das Gewinde bleibt dabei weich und rau.')],
    ],
    seen: { schlecht: 'Ein Teil im Schnitt, eine Schraube steckt in einem Gewinde, das im Kunststoff selbst sitzt.', gut: 'Ein Teil im Schnitt, eine Schraube steckt in einer Mutter, die in einer Tasche des Kunststoffs liegt.' },
  },
  {
    id: 'spalt',
    name: 'Drehbarer Zapfen im Loch',
    given: 'Zapfen und Halter werden zusammen in einem Stück gedruckt',
    flaw: 'Zapfen und Loch berühren sich ringsum',
    fix: 'Ringsum einen Spalt zwischen Zapfen und Loch lassen',
    reason: 'So verschweißen beide nicht miteinander',
    mis: 'kon-mis-dt-spalt',
    why: w('Weicher Kunststoff verbindet sich mit allem, was er berührt. Nur mit einem Spalt ringsum bleiben Zapfen und Loch zwei Teile.', 'Nur mit einem Spalt bleiben es zwei Teile.'),
    wrongReasons: [
      ['Der Zapfen haftet dadurch besser am Druckbett', 'kon-mis-dt-auflage', w('Am Bett ändert der Spalt nichts. Überlege, was weicher Kunststoff an einer Berührstelle tut.', 'Was tut weicher Kunststoff an einer Berührstelle?')],
      ['Der Zapfen wird dadurch viel fester', 'kon-mis-dt-last', w('Fester wird er davon nicht. Überlege, was weicher Kunststoff an einer Berührstelle tut.', 'Fester wird er davon nicht.')],
      ['Das Loch bekommt so genau sein gezeichnetes Maß', 'kon-mis-dt-loch', w('Genauer wird das Loch dadurch nicht. Überlege, was weicher Kunststoff an einer Berührstelle tut.', 'Genauer wird das Loch dadurch nicht.')],
    ],
    wrongFixes: [
      ['Zapfen und Loch auf genau dasselbe Maß tolerieren', 'kon-mis-dt-genau', w('Gleich große Teile berühren sich erst recht ringsum.', 'Dann berühren sie sich erst recht.')],
      ['Den Zapfen ein wenig größer als das Loch zeichnen', 'kon-mis-dt-spalt', w('Dann überschneiden sich beide Teile sogar.', 'Dann überschneiden sich beide Teile.')],
      ['Den Zapfen nach dem Drucken kräftig losdrehen', 'kon-mis-dt-abhilfe', w('Was verschweißt ist, bricht dabei ab. Ändere die Zeichnung, nicht das fertige Teil.', 'Was verschweißt ist, bricht dabei ab.')],
    ],
    seen: { schlecht: 'Ein runder Zapfen steckt in einem Loch und füllt es ganz aus.', gut: 'Ein runder Zapfen steckt in einem Loch, ringsum bleibt ein schmaler Ring frei.' },
  },
  {
    id: 'wand',
    name: 'Dünne Wand von oben',
    apart: ['schrift'],
    given: 'Gezeichnet sind die Bahnen, die die Düse in einer Schicht legt',
    flaw: 'In der Wand bleibt zwischen den Bahnen eine Lücke',
    fix: 'Die Wand auf ein ganzes Vielfaches der Bahnbreite bringen',
    reason: 'Die Bahnen liegen dicht an dicht und verbinden sich',
    mis: 'kon-mis-dt-wand',
    why: w('Die Düse legt immer gleich breite Bahnen. Passt keine ganze Zahl in die Wand, bleibt innen ein Spalt, und die Wand hält weniger.', 'Passt keine ganze Zahl von Bahnen hinein, bleibt ein Spalt.'),
    wrongReasons: [
      ['Die Bahnen werden dadurch schmaler als die Düse', 'kon-mis-dt-wand', w('Die Breite der Bahnen gibt die Düse vor. Schau, was zwischen ihnen passiert.', 'Schau, was zwischen den Bahnen passiert.')],
      ['Das Teil wird dadurch niedriger und schneller fertig', 'kon-mis-dt-hoehe', w('An der Höhe ändert sich nichts, man sieht die Wand von oben. Schau zwischen die Bahnen.', 'An der Höhe ändert sich nichts.')],
      ['Die Wand lässt sich so auf ein Hundertstel genau drucken', 'kon-mis-dt-genau', w('So genau druckt der Drucker auch dann nicht. Schau zwischen die Bahnen.', 'So genau druckt der Drucker auch dann nicht.')],
    ],
    wrongFixes: [
      ['Die Wand langsamer drucken, dann läuft die Lücke zu', 'kon-mis-dt-abhilfe', w('Die Bahnen bleiben gleich breit, also bleibt auch der Platz zwischen ihnen.', 'Die Bahnen bleiben gleich breit.')],
      ['Dünnere Schichten einstellen, dann passen die Bahnen', 'kon-mis-dt-wand', w('Die Schichtdicke zählt nach oben. Hier liegt das Problem in der Breite.', 'Die Schichtdicke zählt nach oben, nicht in der Breite.')],
      ['Die Wanddicke in der Zeichnung enger tolerieren', 'kon-mis-dt-genau'],
    ],
    seen: { schlecht: 'Eine Wand von oben: links und rechts je zwei Bahnen, dazwischen ein schmaler heller Streifen.', gut: 'Eine Wand von oben: fünf gleich breite Bahnen liegen lückenlos nebeneinander.' },
  },
  {
    id: 'bruecke',
    name: 'Breite Öffnung im Gehäuse',
    apart: ['tropfen'],
    flaw: 'Die waagerechte Decke ist zu breit und hängt durch',
    fix: 'Die Decke der Öffnung wie ein Dach schräg zulaufen lassen',
    reason: 'So liegt jede Schicht zum größten Teil auf der darunter',
    mis: 'kon-mis-dt-bruecke',
    why: w('Über eine kurze Öffnung spannt sich ein Strang von allein, über eine breite sackt er durch. Ein schräges Dach schließt die Öffnung Schicht für Schicht.', 'Ein schräges Dach schließt die Öffnung Schicht für Schicht.'),
    wrongReasons: [
      ['Durch die Schräge wird die Öffnung genauer', 'kon-mis-dt-genau', w('Um Genauigkeit geht es hier nicht. Überlege, worauf die Stränge der Decke liegen.', 'Worauf liegen die Stränge der Decke?')],
      ['Das Gehäuse braucht dadurch weniger Schichten', 'kon-mis-dt-hoehe', w('Die Höhe des Gehäuses ändert sich nicht. Überlege, worauf die Stränge der Decke liegen.', 'Die Höhe des Gehäuses ändert sich nicht.')],
      ['Das Gehäuse muss dadurch innen überhaupt nicht mehr gefüllt werden', 'kon-mis-dt-fuellung', w('Die Füllung hat damit nichts zu tun. Überlege, worauf die Stränge der Decke liegen.', 'Die Füllung hat damit nichts zu tun.')],
    ],
    wrongFixes: [
      ['Die Decke dicker machen, dann hängt sie nicht durch', 'kon-mis-dt-luft', w('Die unterste Lage der Decke liegt trotzdem über leerem Raum.', 'Die unterste Lage liegt trotzdem über leerem Raum.')],
      ['Die Öffnung noch etwas breiter zeichnen', 'kon-mis-dt-bruecke', w('Je breiter die Öffnung ist, desto weiter muss ein Strang frei tragen.', 'Dann muss der Strang noch weiter frei tragen.')],
      ['Die Decke langsamer drucken als den Rest', 'kon-mis-dt-abhilfe'],
    ],
    seen: { schlecht: 'Ein Gehäuse auf dem Druckbett mit breiter Öffnung. Die waagerechte Decke hängt in der Mitte durch.', gut: 'Ein Gehäuse auf dem Druckbett mit breiter Öffnung. Die Decke läuft von beiden Seiten schräg zu einer Spitze.' },
  },
  {
    id: 'rand',
    name: 'Vorstehender Rand',
    apart: ['fase'],
    flaw: 'Der Rand ragt waagerecht in die Luft',
    fix: 'Unter dem Rand eine Schräge ab 45° vorsehen',
    reason: 'Der Rand wächst Schicht für Schicht nach außen',
    mis: 'kon-mis-dt-luft',
    why: w('Ein Rand, der waagerecht beginnt, liegt nur an einer Seite auf. Die Stränge außen haben nichts unter sich. Über einer Schräge steht jede Schicht nur ein kleines Stück vor.', 'Über einer Schräge steht jede Schicht nur ein kleines Stück vor.'),
    wrongReasons: [
      ['Der Rand kann dadurch mehr Kunststoff einsparen', 'kon-mis-dt-stuetze', w('Die Schräge braucht sogar etwas mehr Kunststoff. Überlege, worauf die äußersten Stränge liegen.', 'Die Schräge braucht sogar etwas mehr Kunststoff.')],
      ['Der Rand wird dadurch genauer als ein Frästeil', 'kon-mis-dt-genau', w('So genau wird ein Druckteil nicht. Überlege, worauf die äußersten Stränge liegen.', 'So genau wird ein Druckteil nicht.')],
      ['Das Teil braucht dadurch weniger Auflage auf dem Bett', 'kon-mis-dt-auflage', w('Die Auflage bleibt gleich. Überlege, worauf die äußersten Stränge des Rands liegen.', 'Die Auflage bleibt gleich.')],
    ],
    wrongFixes: [
      ['Den Rand doppelt so dick zeichnen', 'kon-mis-dt-luft', w('Seine unterste Schicht hängt dann immer noch frei.', 'Die unterste Schicht hängt immer noch frei.')],
      ['Unter dem Rand eine Schräge von höchstens 20° vorsehen', 'kon-mis-dt-winkel', w('So flach steht jede Schicht weit über die darunter hinaus. Der Winkel zählt vom Druckbett aus.', 'So flach steht jede Schicht weit über.')],
      ['Den Rand mit einer höheren Füllung drucken', 'kon-mis-dt-fuellung', w('Die Füllung liegt innen. Dem Rand fehlt etwas darunter.', 'Die Füllung liegt innen.')],
    ],
    seen: { schlecht: 'Ein Teil auf dem Druckbett, oben ragt nach beiden Seiten ein waagerechter Rand heraus, die Stränge hängen.', gut: 'Ein Teil auf dem Druckbett, das oben nach beiden Seiten schräg breiter wird und in einem Rand endet.' },
  },
  {
    id: 'innen',
    name: 'Belastete Innenecke',
    given: 'Die Innenecke gehört zu einem Winkel, an dem eine Kraft zieht',
    flaw: 'Die scharfe Innenecke wirkt wie eine Kerbe',
    fix: 'Die Innenecke mit einem Radius ausrunden',
    reason: 'Die Spannung verteilt sich auf ein größeres Stück',
    mis: 'kon-mis-dt-innen',
    why: w('In einer scharfen Innenecke häuft sich die Spannung, dort beginnt ein Riss. Ein Radius lenkt die Kraft sanft um. Beim Drucken kostet er nichts extra.', 'In einer scharfen Innenecke häuft sich die Spannung.'),
    wrongReasons: [
      ['Mit Radius braucht der Winkel gar keine Stützen mehr', 'kon-mis-dt-immer', w('Auch mit scharfer Ecke bräuchte dieser Winkel keine. Denk an die Kraft, die daran zieht.', 'Denk an die Kraft, die daran zieht.')],
      ['Der Drucker kann scharfe Ecken überhaupt nicht drucken', 'kon-mis-dt-innen', w('Drucken lassen sie sich schon. Denk an die Kraft, die an dem Winkel zieht.', 'Drucken lassen sie sich schon.')],
      ['Der Winkel haftet mit Radius fester am Druckbett', 'kon-mis-dt-auflage', w('Mit dem Bett hat die Innenecke nichts zu tun. Denk an die Kraft, die an dem Winkel zieht.', 'Mit dem Bett hat die Innenecke nichts zu tun.')],
    ],
    wrongFixes: [
      ['Die Ecke so scharf lassen, denn hier fräst niemand', 'kon-mis-dt-innen'],
      ['Eine kleine Nut genau in die Ecke zeichnen', 'kon-mis-dt-innen', w('Eine Nut macht das Teil dort noch dünner, wo die Spannung am größten ist.', 'Eine Nut schwächt die Ecke noch mehr.')],
      ['Den Winkel in der Zeichnung enger tolerieren', 'kon-mis-dt-genau', w('Eine engere Toleranz ändert an der Ecke nichts.', 'Eine engere Toleranz ändert an der Ecke nichts.')],
    ],
    seen: { schlecht: 'Ein Winkel, dessen Schenkel innen scharfkantig zusammentreffen.', gut: 'Ein Winkel, dessen Schenkel innen mit einem Bogen ineinander übergehen.' },
  },
  {
    id: 'hohl',
    name: 'Hohles Teil',
    given: 'Das hohle Teil wird im Pulverbett gedruckt',
    flaw: 'Im geschlossenen Hohlraum bleibt loses Pulver gefangen',
    fix: 'Öffnungen für das Pulver vorsehen',
    reason: 'Das lose Pulver lässt sich nach dem Druck ausblasen',
    mis: 'kon-mis-dt-hohl',
    why: w('Im Pulverbett ist auch der Hohlraum mit Pulver gefüllt. Ohne Öffnung kommt es nie wieder heraus und macht das Teil schwer.', 'Ohne Öffnung kommt das Pulver nie wieder heraus.'),
    wrongReasons: [
      ['Durch die Öffnungen kann der Laser innen drucken', 'kon-mis-dt-hohl', w('Der Laser schmilzt jede Schicht von oben, dazu braucht er keine Öffnung. Womit ist der Hohlraum gefüllt?', 'Womit ist der Hohlraum gefüllt?')],
      ['Das Teil haftet dadurch fester auf der Bauplatte', 'kon-mis-dt-auflage', w('Mit der Haftung haben die Öffnungen nichts zu tun. Womit ist der Hohlraum gefüllt?', 'Mit der Haftung haben sie nichts zu tun.')],
      ['Das Teil wird durch die Öffnungen deutlich stabiler', 'kon-mis-dt-fuellung', w('Löcher machen ein Teil eher schwächer. Womit ist der Hohlraum gefüllt?', 'Löcher machen ein Teil eher schwächer.')],
    ],
    wrongFixes: [
      ['Die Wände rundum dicker machen', 'kon-mis-dt-hohl', w('Dann ist der Hohlraum immer noch verschlossen und immer noch voll.', 'Der Hohlraum bleibt verschlossen und voll.')],
      ['Den Hohlraum innen mit Stützen abfangen', 'kon-mis-dt-stuetze', w('Im Pulverbett trägt schon das Pulver. Das Problem ist, dass es danach noch da ist.', 'Hier trägt schon das Pulver.')],
      ['Das Teil länger im Drucker abkühlen lassen', 'kon-mis-dt-abhilfe', w('Beim Abkühlen verschwindet nichts aus dem Hohlraum. Überlege, was sich an der Zeichnung ändern lässt.', 'Beim Abkühlen verschwindet nichts aus dem Hohlraum.')],
    ],
    seen: { schlecht: 'Ein hohles Teil im Schnitt, ringsum geschlossen, innen voller Körner.', gut: 'Ein hohles Teil im Schnitt mit einer Öffnung unten und einer oben, innen leer.' },
  },
  {
    id: 'schrift',
    name: 'Erhabene Schrift',
    apart: ['wand'],
    given: 'Der dunkle Balken unter der Schrift zeigt, wie breit eine Bahn der Düse ist',
    flaw: 'Die Schrift ist feiner, als diese Düse zeichnen kann',
    fix: 'Die Linien breiter als eine Bahn zeichnen',
    reason: 'Die Düse kann jede Linie wirklich legen',
    mis: 'kon-mis-dt-fein',
    why: w('Was schmaler ist als eine Bahn, lässt der Drucker weg oder schmiert es zu. Breite Linien kommen sauber heraus.', 'Was schmaler ist als eine Bahn, lässt der Drucker weg.'),
    wrongReasons: [
      ['Breite Linien brauchen weniger Schichten als schmale', 'kon-mis-dt-hoehe', w('Die Anzahl der Schichten kommt von der Höhe. Vergleiche die Linie mit der Düse.', 'Vergleiche die Linie mit der Düse.')],
      ['Breite Linien muss man nicht mehr füllen', 'kon-mis-dt-fuellung', w('Mit der Füllung hat das nichts zu tun. Vergleiche die Linie mit der Düse.', 'Mit der Füllung hat das nichts zu tun.')],
      ['Die Schrift hält dadurch mehr Zugkraft aus', 'kon-mis-dt-last', w('An einer Schrift zieht niemand. Vergleiche die Linie mit der Düse.', 'An einer Schrift zieht niemand.')],
    ],
    wrongFixes: [
      ['Die Schrift noch feiner zeichnen, damit sie scharf wird', 'kon-mis-dt-fein', w('Noch feinere Linien kann die Düse erst recht nicht legen.', 'Noch feinere Linien gehen erst recht nicht.')],
      ['Die Schrift mit einer engeren Toleranz versehen', 'kon-mis-dt-genau'],
      ['Die Schrift sehr langsam drucken lassen', 'kon-mis-dt-abhilfe', w('Die Düse wird dadurch nicht schmaler. Überlege, was sich an der Zeichnung ändern lässt.', 'Die Düse wird dadurch nicht schmaler.')],
    ],
    seen: { schlecht: 'Zwei Buchstaben auf einer Platte mit sehr dünnen, lückenhaften Linien.', gut: 'Zwei Buchstaben auf einer Platte mit breiten, geschlossenen Linien.' },
  },
  {
    id: 'auflage',
    name: 'Fuß auf dem Druckbett',
    flaw: 'Das Teil steht auf einer sehr kleinen Fläche und löst sich',
    fix: 'Das Teil so legen, dass eine große Fläche unten liegt',
    reason: 'Eine große Auflage hält das Teil am Druckbett fest',
    mis: 'kon-mis-dt-auflage',
    why: w('Beim Abkühlen zieht sich der Kunststoff zusammen, und zerrt dabei am Bett. Auf einer kleinen Fläche reißt sich das Teil leicht los, auf einer großen hält es besser. Ein warmes Bett hilft zusätzlich.', 'Eine große Auflage haftet besser.'),
    wrongReasons: [
      ['Mit großer Auflage braucht das Teil mehr Schichten', 'kon-mis-dt-hoehe', w('Flach hingelegt sind es sogar weniger. Schau auf die Fläche, mit der das Teil am Bett haftet.', 'Flach hingelegt sind es sogar weniger.')],
      ['Mit großer Auflage lassen sich alle Maße enger tolerieren', 'kon-mis-dt-genau', w('Genauer druckt der Drucker dadurch nicht. Schau auf die Fläche, mit der das Teil am Bett haftet.', 'Genauer druckt der Drucker dadurch nicht.')],
      ['Mit großer Auflage braucht das Teil keine Füllung', 'kon-mis-dt-fuellung', w('Die Füllung hängt von der Belastung ab. Schau auf die Fläche, mit der das Teil am Bett haftet.', 'Die Füllung hängt von der Belastung ab.')],
    ],
    wrongFixes: [
      ['Das Teil auf seine schmale Kante stellen', 'kon-mis-dt-auflage', w('Dann berührt noch weniger das Bett.', 'Dann berührt noch weniger das Bett.')],
      ['Das Druckbett kalt lassen, damit nichts schmilzt', 'kon-mis-dt-auflage', w('Auf einem kalten Bett haftet der Kunststoff schlechter und zieht sich schneller zusammen.', 'Auf einem kalten Bett haftet der Kunststoff schlechter.')],
      ['Das Teil einfach langsamer drucken', 'kon-mis-dt-abhilfe', w('Die Fläche am Bett bleibt dabei gleich klein.', 'Die Fläche am Bett bleibt dabei gleich klein.')],
    ],
    seen: { schlecht: 'Eine schmale Platte steht hochkant auf dem Druckbett, unten hat sich eine Ecke gelöst.', gut: 'Eine Platte liegt flach auf dem Druckbett und berührt es auf ganzer Länge.' },
  },
]

export const printSpotById = (id: string) => PRINT_SPOTS.find((s) => s.id === id)
export const printSpotId = (id: string, side: SpotSide) => `kon-druckstelle:${id}-${side}`
export type PrintTile = { readonly spot: PrintSpot; readonly side: SpotSide }
export const printTilesId = (tiles: readonly { readonly id: string; readonly side: SpotSide }[]) => `kon-druckstellen:${tiles.map((t) => `${t.id}-${t.side}`).join(',')}`
export function decodePrintTile(text: string): PrintTile | null {
  const m = /^([a-z]+)-(gut|schlecht)$/.exec(text)
  const spot = m && printSpotById(m[1])
  return spot ? { spot, side: m[2] as SpotSide } : null
}
