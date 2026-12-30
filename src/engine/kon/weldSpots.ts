import type { DesignSpot, SpotSide } from './designSpots.ts'

// Stellen an Schweißteilen (M15 Schritt 6, Vorlesung FGK-V 242–272): je Stelle eine ungünstige und eine günstige Ausführung mit Regel, Grund
// und Abhilfe. Bilder, Aufgaben und Erklärungen lesen dieselben Daten; gezeichnet in ui/kon/WeldSpotView.tsx. „symmetrie“ und der Grund bei
// „gegenueber“ sind eigene Festlegungen.

export type WeldSpotId = 'rippe' | 'kreuzung' | 'gegenueber' | 'kante' | 'zugang' | 'flaeche' | 'dicke' | 'hohlraum' | 'absatz' | 'halbzeug' | 'naht' | 'symmetrie'
export type WeldSpot = DesignSpot & { readonly id: WeldSpotId }

export const WELD_SPOTS: readonly WeldSpot[] = [
  {
    id: 'rippe',
    name: 'Rippe in einer Ecke',
    flaw: 'In der Ecke der Rippe treffen drei Nähte aufeinander',
    fix: 'Die Ecke der Rippe aussparen',
    reason: 'Die Nähte bleiben voneinander getrennt',
    mis: 'kon-mis-sn-haeufen',
    why: { detailed: 'Läuft die Rippe spitz bis in die Ecke, liegen dort drei Nähte auf einem Fleck. Das gibt hohe Spannungen und Risse, und die Spitze der Rippe schmilzt weg. Mit der Aussparung endet jede Naht für sich.', short: 'Drei Nähte auf einem Fleck geben Spannungen und Risse.' },
    wrongReasons: [
      ['Die Rippe wird dadurch deutlich leichter', 'kon-mis-sn-haeufen', { detailed: 'Das bisschen Gewicht ist nicht der Punkt. Zähl, wie viele Nähte an der Spitze der Rippe ankommen.', short: 'Zähl die Nähte an der Spitze der Rippe.' }],
      ['Durch das Loch lassen sich Kabel führen', 'kon-mis-sn-sorgfalt', { detailed: 'Das ginge vielleicht, ist aber nicht der Grund. Zähl, wie viele Nähte an der Spitze der Rippe ankommen.', short: 'Das ist nicht der Grund.' }],
      ['Die Rippe braucht dann keine Naht mehr', 'kon-mis-sn-sicher', { detailed: 'Angeschweißt wird die Rippe weiterhin. Schau auf die Stelle, an der sich die Nähte treffen.', short: 'Angeschweißt wird die Rippe weiterhin.' }],
    ],
    wrongFixes: [
      ['Die Ecke mit noch mehr Schweißgut auffüllen', 'kon-mis-sn-haeufen'],
      ['Die drei Nähte besonders dick ausführen', 'kon-mis-sn-sicher'],
      ['Den Schweißer an der Ecke besser aufpassen lassen', 'kon-mis-sn-sorgfalt'],
    ],
    seen: { schlecht: 'Eine dreieckige Rippe zwischen zwei Blechen, ihre Spitze reicht bis ganz in die Ecke.', gut: 'Eine dreieckige Rippe zwischen zwei Blechen, ihre Spitze ist weggeschnitten, in der Ecke bleibt eine Lücke.' },
  },
  {
    id: 'kreuzung',
    name: 'Wand aus vier Blechen',
    flaw: 'Zwei Nähte kreuzen sich in einem Punkt',
    fix: 'Die Stöße gegeneinander versetzen',
    reason: 'Es treffen nie vier Nahtenden zusammen',
    mis: 'kon-mis-sn-haeufen',
    why: { detailed: 'Am Kreuzungspunkt wird dieselbe Stelle mehrmals erhitzt, und die Nähte ziehen in verschiedene Richtungen. Dort beginnen Risse. Versetzt man die Bleche wie Ziegel in einer Mauer, entfällt der Punkt.', short: 'Am Kreuzungspunkt häufen sich Wärme und Spannung.' },
    wrongReasons: [
      ['Die Bleche dürfen dadurch dünner werden', 'kon-mis-sn-dicke', { detailed: 'An der Blechdicke ändert sich nichts. Was geschieht an dem Punkt, an dem sich zwei Nähte schneiden?', short: 'An der Blechdicke ändert sich nichts.' }],
      ['Die Nähte werden insgesamt viel kürzer', 'kon-mis-sn-gleich', { detailed: 'Die Länge aller Nähte bleibt gleich. Was geschieht an dem Punkt, an dem sich zwei Nähte schneiden?', short: 'Die Länge aller Nähte bleibt gleich.' }],
      ['Die Wand sieht dadurch gleichmäßiger aus', 'kon-mis-sn-sorgfalt', { detailed: 'Ums Aussehen geht es nicht. Was geschieht an dem Punkt, an dem sich zwei Nähte schneiden?', short: 'Ums Aussehen geht es nicht.' }],
    ],
    wrongFixes: [
      ['Den Punkt in der Mitte zweimal überschweißen', 'kon-mis-sn-haeufen'],
      ['Alle vier Bleche etwas größer zuschneiden', 'kon-mis-sn-haeufen', { detailed: 'Dann liegt der Punkt woanders, aber es gibt ihn noch immer.', short: 'Den Punkt gibt es dann noch immer.' }],
      ['Die Lage der Nähte enger tolerieren', 'kon-mis-sn-sorgfalt', { detailed: 'Auch genau gelegte Nähte schneiden sich. Was müsste sich an der Anordnung der Bleche ändern?', short: 'Auch genau gelegte Nähte schneiden sich.' }],
    ],
    seen: { schlecht: 'Vier Bleche von vorn, die senkrechte und die waagerechte Naht bilden ein Kreuz.', gut: 'Vier Bleche von vorn, die senkrechte Naht unten liegt neben der oberen.' },
  },
  {
    id: 'gegenueber',
    name: 'Dünnes Blech mit Rippen oben und unten',
    flaw: 'Die Rippen stehen sich am dünnen Blech genau gegenüber',
    fix: 'Die Rippen versetzt anordnen',
    reason: 'Das dünne Blech wird nirgends doppelt erhitzt',
    mis: 'kon-mis-sn-gegenueber',
    why: { detailed: 'Von beiden Seiten kommt die Wärme an dieselbe Stelle. Ein dünnes Blech überhitzt dort und kann durchbrennen. Versetzt bekommt jede Stelle nur die Wärme einer Rippe. Bei dickem Blech dürfen sich die Rippen gegenüberstehen.', short: 'Gegenüber kommt die Wärme zweimal an dieselbe Stelle.' },
    wrongReasons: [
      ['Versetzt braucht jede Rippe nur eine halbe Naht', 'kon-mis-sn-gleich', { detailed: 'Jede Rippe wird genauso angeschweißt wie vorher. Wohin geht beim Schweißen die Wärme?', short: 'Jede Rippe wird angeschweißt wie vorher.' }],
      ['Die Rippen dürfen dadurch höher werden', 'kon-mis-sn-gegenueber', { detailed: 'Mit der Höhe hat das nichts zu tun. Wohin geht beim Schweißen die Wärme?', short: 'Wohin geht beim Schweißen die Wärme?' }],
      ['Der Zusammenbau geht dadurch ohne Messen', 'kon-mis-sn-sorgfalt', { detailed: 'Ausrichten muss man versetzte Rippen genauso. Wohin geht beim Schweißen die Wärme?', short: 'Ausrichten muss man sie genauso.' }],
    ],
    wrongFixes: [
      ['Das Blech zwischen den Rippen noch dünner machen', 'kon-mis-sn-gegenueber', { detailed: 'Dünner überhitzt es noch schneller. Was lässt sich an der Lage der Rippen ändern?', short: 'Dünner überhitzt es noch schneller.' }],
      ['Alle vier Nähte gleichzeitig schweißen', 'kon-mis-sn-gegenueber', { detailed: 'Dann kommt die ganze Wärme auf einmal in dieselbe Stelle.', short: 'Dann kommt die ganze Wärme auf einmal.' }],
      ['Die Nähte an den Rippen verstärken', 'kon-mis-sn-sicher'],
    ],
    seen: { schlecht: 'Ein dünnes Blech im Schnitt, oben und unten sitzt je eine Rippe an derselben Stelle.', gut: 'Ein dünnes Blech im Schnitt, die Rippe unten sitzt ein Stück neben der Rippe oben.' },
  },
  {
    id: 'kante',
    name: 'Blechwinkel',
    flaw: 'Die Kante ist aus zwei Blechen zusammengeschweißt',
    fix: 'Die Kante biegen',
    reason: 'Eine Naht weniger spart Zeit und Verzug',
    mis: 'kon-mis-sn-kante',
    why: { detailed: 'Jede Naht kostet Schweißzeit und verzieht das Teil. Ein Blech, das sich biegen lässt, braucht an dieser Kante gar keine.', short: 'Jede gesparte Naht spart Zeit und Verzug.' },
    wrongReasons: [
      ['Eine gebogene Kante ist innen ganz scharf', 'kon-mis-sn-kante', { detailed: 'Gebogenes Blech hat innen immer einen Radius. Was fällt durch das Biegen weg?', short: 'Gebogenes Blech hat innen immer einen Radius.' }],
      ['Gebogenes Blech muss nicht zugeschnitten werden', 'kon-mis-sn-kante', { detailed: 'Zuschneiden muss man es genauso. Welcher Arbeitsgang fällt wirklich weg?', short: 'Zuschneiden muss man es genauso.' }],
      ['Der Winkel darf dann aus Gusseisen sein', 'kon-mis-sn-guss', { detailed: 'Gusseisen lässt sich nicht biegen. Welcher Arbeitsgang fällt hier weg?', short: 'Gusseisen lässt sich nicht biegen.' }],
    ],
    wrongFixes: [
      ['Die Kante zusätzlich von innen schweißen', 'kon-mis-sn-kante', { detailed: 'Dann sind es zwei Nähte statt einer. Geht es auch ganz ohne?', short: 'Dann sind es zwei Nähte statt einer.' }],
      ['Beide Bleche vorher schräg anfräsen', 'kon-mis-sn-absatz', { detailed: 'Das ist noch ein Arbeitsgang mehr an jedem Teil. Was ließe sich einsparen?', short: 'Das ist noch ein Arbeitsgang mehr.' }],
      ['Den Winkel aus einem dicken Block fräsen', 'kon-mis-sn-guss', { detailed: 'Dann wird fast der ganze Block zu Spänen. Wie macht man aus einem Blech einen Winkel?', short: 'Dann wird fast der ganze Block zu Spänen.' }],
    ],
    seen: { schlecht: 'Ein Winkel im Schnitt aus zwei Blechen mit einer Naht in der Ecke.', gut: 'Ein Winkel im Schnitt aus einem einzigen Blech mit einem Bogen in der Ecke.' },
  },
  {
    id: 'zugang',
    name: 'Bleche dicht nebeneinander',
    flaw: 'Die Naht liegt tief in einem engen Spalt',
    fix: 'Die Naht dorthin legen, wo Platz für den Brenner ist',
    reason: 'So lässt sich die Naht sauber ziehen und prüfen',
    mis: 'kon-mis-sn-zugang',
    why: { detailed: 'Der Brenner ist ein großes Werkzeug und muss schräg zur Naht stehen. Zwischen zwei engen Wänden geht das nicht. Außen kommt man heran und sieht auch, ob die Naht gut ist.', short: 'Der Brenner muss an die Naht heran.' },
    wrongReasons: [
      ['Außen braucht die Naht weniger Festigkeit', 'kon-mis-sn-sicher', { detailed: 'Halten muss sie dort genauso. Stell dir vor, du hast den Brenner in der Hand.', short: 'Halten muss sie dort genauso.' }],
      ['Außen kühlt die Naht überhaupt nicht ab', 'kon-mis-sn-zurueck', { detailed: 'Abkühlen tut jede Naht. Stell dir vor, du hast den Brenner in der Hand.', short: 'Abkühlen tut jede Naht.' }],
      ['Außen verzieht sich das Teil nie', 'kon-mis-sn-zurueck', { detailed: 'Verzug gibt es auch bei Nähten außen. Stell dir vor, du hast den Brenner in der Hand.', short: 'Verzug gibt es auch bei Nähten außen.' }],
    ],
    wrongFixes: [
      ['Einen möglichst langen Schweißdraht verwenden', 'kon-mis-sn-zugang'],
      ['Den Schweißer im Spalt langsamer arbeiten lassen', 'kon-mis-sn-sorgfalt'],
      ['Die Naht im Spalt besonders dick vorsehen', 'kon-mis-sn-sicher', { detailed: 'Wo der Brenner nicht hinkommt, lässt sich auch keine dicke Naht ziehen.', short: 'Dorthin kommt der Brenner auch dann nicht.' }],
    ],
    seen: { schlecht: 'Zwei hohe Bleche stehen dicht nebeneinander auf einer Platte, die Naht liegt unten zwischen ihnen.', gut: 'Zwei hohe Bleche stehen dicht nebeneinander auf einer Platte, die Nähte liegen unten an ihren Außenseiten.' },
  },
  {
    id: 'flaeche',
    name: 'Auflagefläche, die später gefräst wird',
    flaw: 'Die Naht liegt in der Fläche, die gefräst wird',
    fix: 'Die Naht von der gefrästen Fläche wegsetzen',
    reason: 'Der Fräser schneidet nur weichen Werkstoff',
    mis: 'kon-mis-sn-flaeche',
    why: { detailed: 'Eine Schweißnaht ist oft härter als das Blech daneben. Muss der Fräser hindurch, wird er schnell stumpf, und die Fläche wird ungleichmäßig. Neben der Fläche stört die Naht nicht.', short: 'Die harte Naht macht das Werkzeug stumpf.' },
    wrongReasons: [
      ['Gefräste Flächen darf man nicht mehr messen', 'kon-mis-sn-flaeche', { detailed: 'Messen kann man sie in jedem Fall. Was trifft der Fräser auf seinem Weg?', short: 'Was trifft der Fräser auf seinem Weg?' }],
      ['Die Naht wird beim Fräsen wieder flüssig', 'kon-mis-sn-flaeche', { detailed: 'So heiß wird es beim Fräsen nicht. Vergleiche die Naht mit dem Blech daneben.', short: 'So heiß wird es beim Fräsen nicht.' }],
      ['Das Teil braucht dann keine Auflage mehr', 'kon-mis-sn-sorgfalt', { detailed: 'Die Auflage bleibt, nur die Naht liegt anders. Was trifft der Fräser auf seinem Weg?', short: 'Die Auflage bleibt.' }],
    ],
    wrongFixes: [
      ['Die Naht vor dem Fräsen sorgfältig glätten', 'kon-mis-sn-sorgfalt', { detailed: 'Glatt ist die Naht immer noch genauso hart. Wo stört sie nicht?', short: 'Glatt ist sie immer noch genauso hart.' }],
      ['Die Fläche nach dem Fräsen noch einmal schweißen', 'kon-mis-sn-flaeche', { detailed: 'Dann ist die gefräste Fläche verdorben. Wo stört die Naht nicht?', short: 'Dann ist die gefräste Fläche verdorben.' }],
      ['Mit viel höherer Geschwindigkeit fräsen', 'kon-mis-sn-flaeche', { detailed: 'Dann wird der Fräser an der harten Stelle noch schneller stumpf.', short: 'Dann wird der Fräser noch schneller stumpf.' }],
    ],
    seen: { schlecht: 'Ein Teil im Schnitt, die gestrichelte Bearbeitungsfläche läuft quer durch die Naht.', gut: 'Ein Teil im Schnitt, die gestrichelte Bearbeitungsfläche liegt höher als die Naht.' },
  },
  {
    id: 'dicke',
    name: 'Dickes Teil an dünnem Blech',
    flaw: 'Dick und dünn stoßen ohne Übergang aneinander',
    fix: 'Das dicke Teil zur Naht hin abschrägen',
    reason: 'An der Naht sind beide Seiten gleich dick',
    mis: 'kon-mis-sn-dicke',
    why: { detailed: 'Das dicke Teil zieht viel Wärme von der Naht ab. Dort wird es kaum heiß genug, während das dünne Blech schon schmilzt. Läuft das dicke Teil dünn aus, werden beide Seiten gleich warm und die Naht bindet gut.', short: 'Das dicke Teil zieht die Wärme von der Naht ab.' },
    wrongReasons: [
      ['Das dicke Teil leitet Wärme schlechter als dünnes', 'kon-mis-sn-dicke', { detailed: 'Es ist umgekehrt: In das dicke Teil fließt besonders viel Wärme. Was heißt das für die Naht?', short: 'In das dicke Teil fließt besonders viel Wärme.' }],
      ['Das dünne Blech wird dadurch steifer', 'kon-mis-sn-dicke', { detailed: 'Am dünnen Blech ändert sich nichts. Überlege, wohin die Wärme des Brenners fließt.', short: 'Am dünnen Blech ändert sich nichts.' }],
      ['Schräge Flächen verziehen sich nicht', 'kon-mis-sn-zurueck', { detailed: 'Verzug gibt es bei jeder Naht. Überlege, wohin die Wärme des Brenners fließt.', short: 'Verzug gibt es bei jeder Naht.' }],
    ],
    wrongFixes: [
      ['Das dünne Blech an der Naht noch dünner machen', 'kon-mis-sn-dicke', { detailed: 'Dann wird der Unterschied noch größer. Welches der beiden Teile muss man anpassen?', short: 'Dann wird der Unterschied noch größer.' }],
      ['Einfach länger an derselben Stelle schweißen', 'kon-mis-sn-sorgfalt', { detailed: 'Dann brennt das dünne Blech durch, bevor das dicke heiß genug ist.', short: 'Dann brennt das dünne Blech durch.' }],
      ['Das dicke Teil noch dicker machen', 'kon-mis-sn-dicke'],
    ],
    seen: { schlecht: 'Ein dickes und ein dünnes Blech im Schnitt, der Übergang an der Naht ist eine Stufe.', gut: 'Ein dickes und ein dünnes Blech im Schnitt, das dicke wird zur Naht hin schräg immer dünner.' },
  },
  {
    id: 'hohlraum',
    name: 'Rundum verschweißter Kasten, der noch geglüht wird',
    given: 'Der Kasten wird nach dem Schweißen noch geglüht',
    flaw: 'Die Luft im Hohlraum kann nicht heraus',
    fix: 'Ein kleines Luftloch vorsehen',
    reason: 'Beim Glühen entsteht innen kein Überdruck',
    mis: 'kon-mis-sn-hohl',
    why: { detailed: 'Wird das Teil beim Glühen heiß, will sich die eingeschlossene Luft ausdehnen. Der Druck steigt, und dünne Wände beulen aus. Durch ein kleines Loch gleicht er sich aus.', short: 'Heiße eingeschlossene Luft drückt die Wände nach außen.' },
    wrongReasons: [
      ['So lässt sich das Teil leichter anheben', 'kon-mis-sn-hohl', { detailed: 'Dafür ist die Öffnung viel zu klein. Was macht eingeschlossene Luft, wenn sie heiß wird?', short: 'Was macht eingeschlossene Luft, wenn sie heiß wird?' }],
      ['Die Naht wird dadurch von innen gekühlt', 'kon-mis-sn-hohl', { detailed: 'Kühlen soll beim Glühen nichts. Was macht eingeschlossene Luft, wenn sie heiß wird?', short: 'Kühlen soll beim Glühen nichts.' }],
      ['Der Kasten braucht dann eine Naht weniger', 'kon-mis-sn-kante', { detailed: 'Die Nähte bleiben alle. Was macht eingeschlossene Luft, wenn sie heiß wird?', short: 'Die Nähte bleiben alle.' }],
    ],
    wrongFixes: [
      ['Alle Nähte ringsum noch dichter schweißen', 'kon-mis-sn-hohl'],
      ['Die Wände des Kastens möglichst dünn machen', 'kon-mis-sn-hohl', { detailed: 'Dünne Wände beulen noch leichter aus. Wohin soll der Druck?', short: 'Dünne Wände beulen noch leichter aus.' }],
      ['Verbeulte Wände hinterher ausrichten', 'kon-mis-sn-sorgfalt', { detailed: 'Das macht Arbeit an jedem Teil. Wohin könnte der Druck stattdessen?', short: 'Das macht Arbeit an jedem Teil.' }],
    ],
    seen: { schlecht: 'Ein geschlossener Kasten im Schnitt, ringsum verschweißt.', gut: 'Ein Kasten im Schnitt, ringsum verschweißt, mit einer kleinen Öffnung in der Wand.' },
  },
  {
    id: 'absatz',
    name: 'Bolzen auf einer Platte, große Stückzahl',
    given: 'Die Platte mit dem Bolzen braucht man in großer Stückzahl',
    flaw: 'Jeder Bolzen wird nur zum Ausrichten abgedreht',
    fix: 'Glatte Bolzen nehmen und sie mit einer Vorrichtung halten',
    reason: 'Die Vorrichtung bezahlt man einmal',
    mis: 'kon-mis-sn-absatz',
    why: { detailed: 'Der Absatz am Bolzen und die Bohrung in der Platte kosten bei jedem Stück Zeit. Eine Vorrichtung hält glatte Teile genauso richtig, und ihr Preis verteilt sich auf alle Stücke.', short: 'Ein Arbeitsgang am Teil kostet bei jedem Stück.' },
    wrongReasons: [
      ['Glatte Bolzen halten auch ohne Naht', 'kon-mis-sn-absatz', { detailed: 'Geschweißt wird in beiden Fällen. Vergleiche, welche Arbeit bei jedem einzelnen Stück anfällt.', short: 'Geschweißt wird in beiden Fällen.' }],
      ['Eine Vorrichtung verhindert jeden Verzug', 'kon-mis-sn-zurueck', { detailed: 'Ganz verhindern lässt sich Verzug nicht. Vergleiche, welche Arbeit bei jedem einzelnen Stück anfällt.', short: 'Ganz verhindern lässt sich Verzug nicht.' }],
      ['Ein abgedrehter Bolzen lässt sich nicht schweißen', 'kon-mis-sn-absatz', { detailed: 'Schweißen lässt er sich gut. Vergleiche, welche Arbeit bei jedem einzelnen Stück anfällt.', short: 'Schweißen lässt er sich gut.' }],
    ],
    wrongFixes: [
      ['Den Absatz am Bolzen genauer drehen', 'kon-mis-sn-absatz', { detailed: 'Genauer heißt noch teurer, und das bei jedem Stück.', short: 'Genauer heißt noch teurer.' }],
      ['Jeden Bolzen einzeln nach Augenmaß ausrichten', 'kon-mis-sn-sorgfalt', { detailed: 'Bei vielen Stücken dauert das lange und wird ungenau. Was richtet immer gleich aus?', short: 'Das dauert lange und wird ungenau.' }],
      ['Platte und Bolzen zusammen aus einem Klotz drehen', 'kon-mis-sn-guss'],
    ],
    seen: { schlecht: 'Ein Bolzen im Schnitt, sein dünneres Ende steckt in einer Bohrung der Platte.', gut: 'Ein glatter Bolzen im Schnitt steht auf der Platte und wird von einer Vorrichtung gehalten.' },
  },
  {
    id: 'halbzeug',
    name: 'Flansch an einem Rohr',
    flaw: 'Der Flansch ist aus dem Vollen gedreht',
    fix: 'Den Flansch aus Blech und Rohr zusammensetzen',
    reason: 'Blech und Rohr sind billig zu kaufen',
    mis: 'kon-mis-sn-guss',
    why: { detailed: 'Beim Drehen aus dem Vollen wird das meiste zu teuren Spänen. Bleche und Profile kauft man billig, sie müssen nur zugeschnitten werden.', short: 'Bleche und Profile sind das billigste Halbzeug.' },
    wrongReasons: [
      ['Blech lässt sich ganz ohne Naht verbinden', 'kon-mis-sn-guss', { detailed: 'Eine Naht kommt hier sogar dazu. Vergleiche, wie viel Werkstoff und Arbeit im Rohteil steckt.', short: 'Eine Naht kommt hier sogar dazu.' }],
      ['Gedrehte Teile rosten beim Schweißen sofort', 'kon-mis-sn-guss', { detailed: 'Das hängt nicht am Drehen. Vergleiche, wie viel Werkstoff und Arbeit im Rohteil steckt.', short: 'Das hängt nicht am Drehen.' }],
      ['Das Teil wird dadurch viel schwerer', 'kon-mis-sn-guss', { detailed: 'Das fertige Teil wiegt etwa gleich viel. Was passiert mit dem Rest des vollen Rohteils?', short: 'Das fertige Teil wiegt etwa gleich viel.' }],
    ],
    wrongFixes: [
      ['Das volle Rohteil etwas größer bestellen', 'kon-mis-sn-guss', { detailed: 'Dann fallen noch mehr Späne an. Womit kommt man fast ohne Späne aus?', short: 'Dann fallen noch mehr Späne an.' }],
      ['Den Flansch enger tolerieren', 'kon-mis-sn-sorgfalt', { detailed: 'Das macht ihn teurer, nicht billiger. Aus welchem Rohteil entsteht er?', short: 'Das macht ihn nur teurer.' }],
      ['Den Flansch auf einer schnelleren Maschine drehen', 'kon-mis-sn-guss', { detailed: 'Der volle Klotz wird trotzdem zum größten Teil zerspant. Welches Halbzeug passt besser?', short: 'Zerspant wird trotzdem fast alles.' }],
    ],
    seen: { schlecht: 'Ein Flansch im Schnitt aus einem Stück, um ihn herum gestrichelt der volle Klotz, aus dem er gedreht wurde.', gut: 'Ein Flansch im Schnitt aus einer Blechscheibe und einem Rohrstück, dazwischen Nähte.' },
  },
  {
    id: 'naht',
    name: 'Angeschweißte Lasche',
    apart: ['symmetrie'],
    flaw: 'Die Naht ist kurz und sehr dick',
    fix: 'Die Naht dünner und dafür länger machen',
    reason: 'Dieselbe Tragfläche braucht weniger Schweißgut',
    mis: 'kon-mis-sn-dick',
    why: { detailed: 'Die Tragfläche wächst mit der Nahtdicke einfach, das Schweißgut im Quadrat. Eine lange dünne Naht trägt deshalb gleich viel, ist aber schneller geschweißt und verzieht das Teil weniger.', short: 'Das Schweißgut wächst mit dem Quadrat der Nahtdicke.' },
    wrongReasons: [
      ['Dünne Nähte halten je Millimeter mehr aus', 'kon-mis-sn-dick', { detailed: 'Je Millimeter Länge trägt eine dünne Naht weniger. Womit gleicht sie das aus?', short: 'Je Millimeter trägt sie sogar weniger.' }],
      ['Die Lasche braucht dadurch keine Auflage', 'kon-mis-sn-sorgfalt', { detailed: 'Mit der Auflage hat das nichts zu tun. Zeichne den Querschnitt beider Nähte auf.', short: 'Mit der Auflage hat das nichts zu tun.' }],
      ['Eine lange Naht verzieht sich überhaupt nicht', 'kon-mis-sn-zurueck', { detailed: 'Etwas Verzug bleibt immer. Zeichne den Querschnitt beider Nähte auf.', short: 'Etwas Verzug bleibt immer.' }],
    ],
    wrongFixes: [
      ['Die Naht noch etwas dicker machen', 'kon-mis-sn-sicher'],
      ['Eine zweite Naht über die erste legen', 'kon-mis-sn-haeufen', { detailed: 'Dann sammelt sich noch mehr Schweißgut an derselben Stelle.', short: 'Dann sammelt sich noch mehr Schweißgut.' }],
      ['Die Naht bei gleicher Dicke noch kürzer machen', 'kon-mis-sn-dick', { detailed: 'Dann trägt sie zu wenig. Was lässt sich an der Dicke ändern?', short: 'Dann trägt sie zu wenig.' }],
    ],
    seen: { schlecht: 'Eine Lasche von oben auf einem Blech, mit je einem kurzen, breiten Stück Naht an beiden Seiten.', gut: 'Eine Lasche von oben auf einem Blech, mit je einer schmalen Naht über die ganze Länge an beiden Seiten.' },
  },
  {
    id: 'symmetrie',
    name: 'Blech senkrecht auf einer Platte',
    flaw: 'Geschweißt ist nur eine dicke Naht auf einer Seite',
    fix: 'Links und rechts je eine dünnere Naht legen',
    reason: 'Beide Seiten ziehen gleich stark',
    mis: 'kon-mis-sn-einseitig',
    why: { detailed: 'Jede Naht zieht sich beim Abkühlen zusammen. Liegt sie nur auf einer Seite, kippt das Blech dorthin. Zwei gleiche Nähte heben sich in ihrer Wirkung weitgehend auf.', short: 'Gleiche Nähte links und rechts heben sich in ihrer Wirkung auf.' },
    wrongReasons: [
      ['Die Nähte kühlen dadurch gar nicht erst ab', 'kon-mis-sn-zurueck', { detailed: 'Abkühlen tun sie in jedem Fall. In welche Richtung zieht eine Naht das Blech?', short: 'In welche Richtung zieht eine Naht das Blech?' }],
      ['Der Schweißer muss das Teil nicht drehen', 'kon-mis-sn-einseitig', { detailed: 'An die zweite Seite muss er jetzt sogar zusätzlich heran. Warum lohnt sich das trotzdem?', short: 'An die zweite Seite muss er zusätzlich heran.' }],
      ['Das Blech wird an der Naht dadurch dicker', 'kon-mis-sn-dicke', { detailed: 'Am Blech ändert sich nichts. In welche Richtung zieht eine Naht es?', short: 'Am Blech ändert sich nichts.' }],
    ],
    wrongFixes: [
      ['Die eine Naht noch einmal so dick machen', 'kon-mis-sn-sicher', { detailed: 'Eine dickere Naht zieht noch stärker, und immer noch nur auf einer Seite.', short: 'Eine dickere Naht zieht noch stärker.' }],
      ['Eine zweite Naht über die erste legen', 'kon-mis-sn-einseitig'],
      ['Jedes schiefe Blech hinterher gerade klopfen', 'kon-mis-sn-sorgfalt', { detailed: 'Das ist Arbeit an jedem Stück. Was lässt sich an der Lage der Naht ändern?', short: 'Das ist Arbeit an jedem Stück.' }],
    ],
    seen: { schlecht: 'Ein Blech steht senkrecht auf einer Platte, links unten ist eine dicke Naht, rechts keine.', gut: 'Ein Blech steht senkrecht auf einer Platte, links und rechts unten ist je eine dünne Naht.' },
  },
]

export const weldSpotById = (id: string) => WELD_SPOTS.find((s) => s.id === id)
export const weldSpotId = (id: string, side: SpotSide) => `kon-schweiss:${id}-${side}`
export type WeldTile = { readonly spot: WeldSpot; readonly side: SpotSide }
export const weldTilesId = (tiles: readonly { readonly id: string; readonly side: SpotSide }[]) => `kon-schweiss-stellen:${tiles.map((t) => `${t.id}-${t.side}`).join(',')}`
export function decodeWeldTile(text: string): WeldTile | null {
  const m = /^([a-z]+)-(gut|schlecht)$/.exec(text)
  const spot = m && weldSpotById(m[1])
  return spot ? { spot, side: m[2] as SpotSide } : null
}
