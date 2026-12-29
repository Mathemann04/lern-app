import type { DesignSpot, SpotSide } from './designSpots.ts'

// Stellen an Dreh- und Schleifteilen (M15 Schritt 3b, Vorlesung FGK-V 191–201 und 223–224): je Stelle eine ungünstige und eine günstige
// Ausführung mit Regel, Grund und Abhilfe. Bilder, Aufgaben und Erklärungen lesen dieselben Daten; gezeichnet in ui/kon/TurnSpotView.tsx.

export type TurnSpotId = 'gefaelle' | 'spannen' | 'absatz' | 'fase' | 'innenradius' | 'konus' | 'gewindeende' | 'gleich' | 'vorstehen' | 'zugang' | 'freistich'
export type TurnSpot = DesignSpot & { readonly id: TurnSpotId }

export const TURN_SPOTS: readonly TurnSpot[] = [
  {
    id: 'gefaelle',
    name: 'Welle mit drei Durchmessern',
    flaw: 'Der dünnste Abschnitt liegt zwischen zwei dickeren',
    fix: 'Die Durchmesser nur nach einer Seite abfallen lassen',
    reason: 'Der Meißel erreicht alles in einer Aufspannung',
    mis: 'kon-mis-sp-taille',
    why: { detailed: 'Fallen die Durchmesser nach einer Seite, fährt der Meißel von dort Stufe für Stufe ins Teil. Nichts steht im Weg, und das Teil bleibt die ganze Zeit eingespannt.', short: 'Von der dünnen Seite her steht dem Meißel nichts im Weg.' },
    wrongReasons: [
      ['Die Welle wird dadurch in der Mitte biegsamer', 'kon-mis-sp-taille', { detailed: 'Biegsam soll eine Welle meist gar nicht sein. Denk an den Weg des Meißels.', short: 'Denk an den Weg des Meißels.' }],
      ['Man darf die Welle danach öfter umspannen', 'kon-mis-sp-umspannen'],
      ['Jeder Abschnitt braucht jetzt einen eigenen Meißel', 'kon-mis-sp-verschieden', { detailed: 'Ein Meißel dreht viele Durchmesser. Worauf trifft er auf seinem Weg ins Teil?', short: 'Ein Meißel dreht viele Durchmesser.' }],
    ],
    wrongFixes: [
      ['Den dünnen Abschnitt noch schmaler machen', 'kon-mis-sp-taille', { detailed: 'Dann passt der Meißel noch schlechter zwischen die dicken Abschnitte. Was steht ihm im Weg?', short: 'Was steht dem Meißel im Weg?' }],
      ['Beim Drehen langsamer und genauer arbeiten', 'kon-mis-sp-sorgfalt'],
      ['Die Welle für jeden Abschnitt neu einspannen', 'kon-mis-sp-umspannen'],
    ],
    seen: { schlecht: 'Eine Welle mit drei Abschnitten: dick, dünn, mittel.', gut: 'Eine Welle mit drei Abschnitten: dick, mittel, dünn.' },
  },
  {
    id: 'spannen',
    name: 'Teil im Drehfutter',
    flaw: 'Die Backen halten nur einen schmalen Rand',
    fix: 'Einen breiteren zylindrischen Rand zum Spannen vorsehen',
    reason: 'Das Teil sitzt fest und verträgt dickere Späne',
    mis: 'kon-mis-sp-spannflaeche',
    why: { detailed: 'Beim Drehen drückt der Meißel kräftig gegen das Teil. Eine breite Fläche in den Backen hält dagegen, ein schmaler Rand lässt das Teil kippen oder rattern.', short: 'Eine breite Fläche hält gegen den Druck des Meißels.' },
    wrongReasons: [
      ['Das Teil dreht sich dadurch von selbst schneller', 'kon-mis-sp-spannflaeche', { detailed: 'Die Drehzahl stellt man an der Maschine ein. Was hält das Teil gegen den Druck des Meißels?', short: 'Was hält das Teil gegen den Druck des Meißels?' }],
      ['Der breite Rand spart eine Zentrierbohrung', 'kon-mis-sp-zentr-immer', { detailed: 'Ob eine Spitze nötig ist, hängt an Länge und Genauigkeit. Hier geht es um die Backen.', short: 'Hier geht es um den Halt in den Backen.' }],
      ['Der Rand muss danach nicht mehr rund sein', 'kon-mis-sp-spannflaeche', { detailed: 'Die drei Backen brauchen gerade eine runde Fläche. Der Vorteil liegt woanders.', short: 'Die Backen brauchen gerade eine runde Fläche.' }],
    ],
    wrongFixes: [
      ['Den schmalen Rand mit weniger Kraft spannen', 'kon-mis-sp-spannflaeche'],
      ['Den Rand außen kegelig drehen', 'kon-mis-sp-spannflaeche', { detailed: 'Auf einer Schräge finden die Backen noch weniger Halt. Was brauchen sie stattdessen?', short: 'Auf einer Schräge finden die Backen noch weniger Halt.' }],
      ['Beim Einspannen einfach besser aufpassen', 'kon-mis-sp-sorgfalt'],
    ],
    seen: { schlecht: 'Ein Teil in einem Drehfutter, die Backen greifen an einem schmalen Rand.', gut: 'Ein Teil in einem Drehfutter, die Backen greifen an einem breiten Zylinder.' },
  },
  {
    id: 'absatz',
    name: 'Dünne Welle mit großem Bund',
    flaw: 'Die dünne Welle wird aus dickem Rundstahl herausgedreht',
    fix: 'Den Bund als eigenen Ring auf eine dünne Welle setzen',
    reason: 'Nur wenig Werkstoff wird zu Spänen',
    mis: 'kon-mis-sp-vollem',
    why: { detailed: 'Dreht man die Welle aus dem Vollen, muss der Rundstahl so dick sein wie der Bund. Das meiste daneben fällt als Späne ab. Mit einem eigenen Ring genügt dünner Rundstahl.', short: 'Mit eigenem Ring genügt dünner Rundstahl.' },
    wrongReasons: [
      ['Die Welle hält danach größere Kräfte aus', 'kon-mis-sp-vollem', { detailed: 'Ein Stück aus dem Vollen hält eher mehr aus. Der Vorteil liegt beim Werkstoff und bei der Zeit.', short: 'Denk an Werkstoff und Zeit, nicht an die Kraft.' }],
      ['Der Bund braucht so keine Fase mehr', 'kon-mis-sp-aussen-rund', { detailed: 'Auch der Ring hat scharfe Kanten, bis man sie bricht. Was fällt beim Drehen weg?', short: 'Was fällt beim Drehen weg?' }],
      ['Man spart sich das Einspannen der Welle', 'kon-mis-sp-spannflaeche', { detailed: 'Eingespannt wird die Welle auch ohne Bund. Vergleiche, wie dick der Rundstahl sein muss.', short: 'Vergleiche, wie dick der Rundstahl sein muss.' }],
    ],
    wrongFixes: [
      ['Noch dickeren Rundstahl als Rohteil nehmen', 'kon-mis-sp-vollem'],
      ['Schneller drehen, damit die Späne rascher abfallen', 'kon-mis-sp-vollem', { detailed: 'Die Menge der Späne bleibt gleich, und bezahlt sind sie schon. Wie entstehen sie gar nicht erst?', short: 'Die Menge der Späne bleibt dabei gleich.' }],
      ['Die Welle neben dem Bund umspannen', 'kon-mis-sp-umspannen', { detailed: 'Auch nach dem Umspannen muss derselbe Werkstoff weg. Wie dick muss das Rohteil sein?', short: 'Auch dann muss derselbe Werkstoff weg.' }],
    ],
    seen: { schlecht: 'Eine dünne Welle mit großem Bund aus einem Stück, der dicke Rundstahl ist gestrichelt.', gut: 'Eine dünne Welle mit aufgesetztem großem Ring, der dünne Rundstahl ist gestrichelt.' },
  },
  {
    id: 'fase',
    name: 'Kante am Ende der Welle',
    flaw: 'Die Außenkante ist rund gezeichnet',
    fix: 'Außen eine Fase von 45° vorsehen',
    reason: 'Ein gerader Schnitt genügt, das geht schnell',
    mis: 'kon-mis-sp-aussen-rund',
    why: { detailed: 'Eine Fase entsteht mit einer einzigen geraden Bewegung. Für eine Rundung muss der Meißel einen Bogen fahren oder genau die passende Form haben.', short: 'Eine Fase ist eine einzige gerade Bewegung.' },
    wrongReasons: [
      ['Eine Schräge ist immer genauer als ein Bogen', 'kon-mis-sp-aussen-rund', { detailed: 'Auf die Genauigkeit kommt es an dieser Kante kaum an. Vergleiche die Bewegung des Meißels.', short: 'Vergleiche die Bewegung des Meißels.' }],
      ['Die Schleifscheibe läuft an der Schräge frei aus', 'kon-mis-sp-ort', { detailed: 'An einer Außenkante steht der Scheibe ohnehin nichts im Weg. Es geht um das Drehen der Kante.', short: 'An einer Außenkante steht nichts im Weg.' }],
      ['Die Welle verliert dadurch spürbar an Gewicht', 'kon-mis-sp-zweck', { detailed: 'Die Kante ist winzig. Vergleiche, wie der Meißel sie herstellt.', short: 'Vergleiche, wie der Meißel die Kante herstellt.' }],
    ],
    wrongFixes: [
      ['Die Rundung größer machen', 'kon-mis-sp-aussen-rund'],
      ['Die Kante ganz scharf lassen', 'kon-mis-sp-aussen-rund', { detailed: 'An einer scharfen Kante verletzt man sich, und sie wird leicht beschädigt. Gesucht ist eine schnelle Lösung.', short: 'An einer scharfen Kante verletzt man sich leicht.' }],
      ['An jeder Kante einen anderen Bogen vorsehen', 'kon-mis-sp-verschieden'],
    ],
    seen: { schlecht: 'Das Ende einer Welle mit rundem Übergang zur Stirnfläche.', gut: 'Das Ende einer Welle mit schrägem Übergang zur Stirnfläche.' },
  },
  {
    id: 'innenradius',
    name: 'Ecke zwischen zwei Durchmessern',
    flaw: 'Die Innenecke ist ganz scharf gezeichnet',
    fix: 'In der Innenecke einen kleinen Radius vorsehen',
    reason: 'Die Spitze des Meißels ist selbst leicht gerundet',
    mis: 'kon-mis-sp-innen-scharf',
    why: { detailed: 'Die Schneide eines Drehmeißels hat vorn immer eine kleine Rundung. In der Innenecke bleibt genau diese Rundung stehen. Verlangt die Zeichnung sie, kostet sie keinen Handgriff extra.', short: 'In der Innenecke bleibt die Rundung der Schneide stehen.' },
    wrongReasons: [
      ['Der Radius ersetzt die Fase an der Außenkante', 'kon-mis-sp-aussen-rund', { detailed: 'Innenecke und Außenkante sind zwei verschiedene Stellen. Schau auf die Form der Schneide.', short: 'Schau auf die Form der Schneide.' }],
      ['Der Radius macht die Welle an dieser Stelle dünner', 'kon-mis-sp-innen-scharf', { detailed: 'In der Ecke steht eher etwas mehr Werkstoff. Schau auf die Form der Schneide.', short: 'In der Ecke steht eher mehr Werkstoff.' }],
      ['Man braucht dafür einen eigenen Meißel', 'kon-mis-sp-verschieden', { detailed: 'Ein zusätzlicher Meißel wäre ein Nachteil. Welche Form hat jede Schneide ohnehin?', short: 'Welche Form hat jede Schneide ohnehin?' }],
    ],
    wrongFixes: [
      ['Einen besonders spitzen Meißel verlangen', 'kon-mis-sp-innen-scharf'],
      ['In der Innenecke eine Fase vorsehen', 'kon-mis-sp-innen-scharf', { detailed: 'Eine Fase entsteht an einer Außenkante leicht. In der Ecke müsste der Meißel sie eigens nachfahren. Was bleibt dort von selbst stehen?', short: 'Was bleibt in der Ecke von selbst stehen?' }],
      ['Die Ecke von Hand sorgfältig nacharbeiten', 'kon-mis-sp-sorgfalt'],
    ],
    seen: { schlecht: 'Ein Absatz einer Welle, Mantel und Schulter treffen sich in einem Punkt.', gut: 'Ein Absatz einer Welle, Mantel und Schulter gehen in einem kleinen Bogen ineinander über.' },
  },
  {
    id: 'konus',
    name: 'Konus vor einem Bund',
    flaw: 'Der Konus endet ohne Zwischenraum am Bund',
    fix: 'Zwischen Konus und Bund ein freies Stück lassen',
    reason: 'Das Werkzeug kann über das Ende hinausfahren',
    mis: 'kon-mis-sp-auslauf',
    why: { detailed: 'Um den Konus bis zum Ende sauber zu drehen oder zu schleifen, muss das Werkzeug ein Stück weiterfahren. Steht dort der Bund, stößt es an.', short: 'Das Werkzeug muss ein Stück weiterfahren können.' },
    wrongReasons: [
      ['Der Konus lässt sich dadurch fester einspannen', 'kon-mis-sp-spannflaeche', { detailed: 'An einer Schräge spannt man nicht. Wohin fährt das Werkzeug am Ende des Konus?', short: 'Wohin fährt das Werkzeug am Ende?' }],
      ['Der Bund darf danach größer ausfallen', 'kon-mis-sp-auslauf', { detailed: 'Die Größe des Bunds hat damit nichts zu tun. Wohin fährt das Werkzeug am Ende des Konus?', short: 'Wohin fährt das Werkzeug am Ende?' }],
      ['Das freie Stück macht die Welle leichter', 'kon-mis-sp-zweck', { detailed: 'Die wenigen Gramm sind nicht der Grund. Stell dir den Weg des Werkzeugs vor.', short: 'Stell dir den Weg des Werkzeugs vor.' }],
    ],
    wrongFixes: [
      ['Den Konus genau bis an den Bund heranführen', 'kon-mis-sp-auslauf'],
      ['Das Werkzeug am Bund von Hand abbremsen', 'kon-mis-sp-sorgfalt'],
      ['Den Bund am Rand abrunden', 'kon-mis-sp-aussen-rund', { detailed: 'Außen am Bund stört nichts. Schau auf die Stelle, an der der Konus aufhört.', short: 'Schau auf die Stelle, an der der Konus aufhört.' }],
    ],
    seen: { schlecht: 'Ein Konus reicht bis direkt an einen Bund.', gut: 'Ein Konus endet, danach kommt ein schmales dünneres Stück und dann der Bund.' },
  },
  {
    id: 'gewindeende',
    name: 'Außengewinde vor einem Bund',
    flaw: 'Das Gewinde ist bis direkt an den Bund gezeichnet',
    fix: 'Vor dem Bund eine Rille für das Ende des Gewindes drehen',
    reason: 'Der Gewindemeißel braucht am Ende freien Platz',
    mis: 'kon-mis-sp-auslauf',
    why: { detailed: 'Der Meißel fährt beim Gewindedrehen schnell am Teil entlang und muss am Ende aus dem Gewinde heraus. Ohne Rille stößt er an den Bund, oder das Gewinde hört vorher auf.', short: 'Am Ende muss der Meißel aus dem Gewinde heraus.' },
    wrongReasons: [
      ['Die Rille hält die Mutter in ihrer Lage fest', 'kon-mis-sp-zweck', { detailed: 'Eine Mutter hält durch das Gewinde. Wohin fährt der Meißel am Ende?', short: 'Wohin fährt der Meißel am Ende?' }],
      ['Das Gewinde wird durch die Rille länger', 'kon-mis-sp-auslauf', { detailed: 'In der Rille ist gar kein Gewinde. Wohin fährt der Meißel am Ende?', short: 'In der Rille ist gar kein Gewinde.' }],
      ['Man kann den Bund danach besser spannen', 'kon-mis-sp-spannflaeche', { detailed: 'Am Bund ändert die Rille nichts. Wohin fährt der Meißel am Ende?', short: 'Am Bund ändert die Rille nichts.' }],
    ],
    wrongFixes: [
      ['Das letzte Stück Gewinde von Hand nachfeilen', 'kon-mis-sp-sorgfalt'],
      ['Ein feineres Gewinde bis an den Bund drehen', 'kon-mis-sp-auslauf'],
      ['Einen Freistich für geschliffene Lagersitze einsetzen', 'kon-mis-sp-din76', { detailed: 'Dieser Freistich gehört dorthin, wo eine Schleifscheibe ausläuft. Wird hier geschliffen?', short: 'Wird hier geschliffen?' }],
    ],
    seen: { schlecht: 'Ein Außengewinde reicht bis direkt an einen Bund.', gut: 'Ein Außengewinde endet in einer Rille, danach kommt der Bund.' },
  },
  {
    id: 'gleich',
    name: 'Welle mit drei Einstichen',
    flaw: 'Jeder Einstich hat eine andere Breite',
    fix: 'Alle Einstiche gleich breit ausführen',
    reason: 'Ein einziges Werkzeug genügt für alle',
    mis: 'kon-mis-sp-verschieden',
    why: { detailed: 'Zu jeder Breite gehört ein eigener Stechmeißel, und jeder Wechsel kostet Zeit. Dasselbe gilt für Radien, Gewinde und Bohrungen.', short: 'Jede weitere Breite braucht einen weiteren Meißel.' },
    wrongReasons: [
      ['Gleiche Einstiche halten die Welle im Gleichgewicht', 'kon-mis-sp-verschieden', { detailed: 'Rund laufen beide Wellen. Denk an die Werkzeuge, die man dafür holt.', short: 'Denk an die Werkzeuge.' }],
      ['Jede Stelle bekommt so genau ihr eigenes Maß', 'kon-mis-sp-verschieden'],
      ['Die Welle muss dafür einmal weniger umgespannt werden', 'kon-mis-sp-umspannen', { detailed: 'Eingespannt bleibt die Welle in beiden Fällen gleich. Was wechselt man beim Drehen sonst noch?', short: 'Was wechselt man beim Drehen sonst noch?' }],
    ],
    wrongFixes: [
      ['Die drei Meißel vorher sorgfältig bereitlegen', 'kon-mis-sp-sorgfalt', { detailed: 'Gewechselt wird trotzdem. Wie fällt der Wechsel ganz weg?', short: 'Gewechselt wird trotzdem.' }],
      ['Die drei Breiten in der Zeichnung farbig markieren', 'kon-mis-sp-verschieden', { detailed: 'Dann sieht man die Unterschiede besser, aber sie bleiben. Wie fällt der Wechsel ganz weg?', short: 'Die Unterschiede bleiben bestehen.' }],
      ['Die Einstiche der Größe nach anordnen', 'kon-mis-sp-verschieden'],
    ],
    seen: { schlecht: 'Eine Welle mit drei Einstichen, schmal, breit und mittel.', gut: 'Eine Welle mit drei Einstichen, alle gleich breit.' },
  },
  {
    id: 'vorstehen',
    name: 'Geschliffener Sitz auf einer Welle',
    flaw: 'Die Schleiffläche liegt auf gleicher Höhe wie die Fläche daneben',
    fix: 'Den Sitz etwas dicker ausführen als die Welle daneben',
    reason: 'Die Scheibe berührt nur die Fläche, die sie schleifen soll',
    mis: 'kon-mis-sp-buendig',
    why: { detailed: 'Steht der Sitz etwas vor, kann eine breite Scheibe über seine Enden hinausragen, ohne die Welle daneben zu treffen. Liegt alles auf gleicher Höhe, schleift man mehr als nötig oder lässt eine Kante stehen.', short: 'Eine breite Scheibe darf über die Enden hinausragen.' },
    wrongReasons: [
      ['Der dickere Sitz muss nicht mehr genau sein', 'kon-mis-sp-buendig', { detailed: 'Geschliffen wird er gerade, weil er genau sein soll. Stell dir eine breite Scheibe vor: Was geschieht links und rechts davon?', short: 'Was geschieht links und rechts vom Sitz?' }],
      ['Der Sitz lässt sich danach auch ganz ohne Schleifen verwenden', 'kon-mis-sp-buendig', { detailed: 'Geschliffen wird er weiterhin. Stell dir eine breite Scheibe vor: Was geschieht links und rechts davon?', short: 'Geschliffen wird er weiterhin.' }],
      ['Die Scheibe kommt so auch zwischen zwei Bunde', 'kon-mis-sp-zugang'],
    ],
    wrongFixes: [
      ['Die ganze Welle über ihre volle Länge schleifen', 'kon-mis-sp-buendig', { detailed: 'Das geht, kostet aber viel Schleifzeit für Flächen, die niemand braucht.', short: 'Das schleift Flächen, die niemand braucht.' }],
      ['Eine besonders schmale Scheibe verwenden', 'kon-mis-sp-zugang', { detailed: 'Das ginge, aber schmale Scheiben sind Sonderwerkzeug und nutzen sich schnell ab. Ändere lieber das Teil.', short: 'Schmale Scheiben sind Sonderwerkzeug.' }],
      ['Die Scheibe genau an der Grenze anhalten', 'kon-mis-sp-sorgfalt'],
    ],
    seen: { schlecht: 'Eine Welle, die farbige Schleiffläche ist so dick wie die Abschnitte daneben.', gut: 'Eine Welle, die farbige Schleiffläche ist etwas dicker als die Abschnitte daneben.' },
  },
  {
    id: 'zugang',
    name: 'Geschliffener Sitz neben Bunden',
    flaw: 'Der Sitz liegt eng zwischen zwei hohen Bunden',
    fix: 'Den Sitz auf einer Seite offen lassen',
    reason: 'Eine große, billige Scheibe kommt an die Fläche heran',
    mis: 'kon-mis-sp-zugang',
    why: { detailed: 'Zwischen zwei hohen Bunden passt nur eine schmale Sonderscheibe, die sich schnell abnutzt. Ist eine Seite offen, schleift eine große Standardscheibe.', short: 'Zwischen die Bunde passt nur eine schmale Sonderscheibe.' },
    wrongReasons: [
      ['Der Sitz braucht dann keinen Freistich mehr', 'kon-mis-sp-rundung', { detailed: 'Auf der anderen Seite steht noch ein Bund, dort ist die Ecke dieselbe. Was ändert sich für die Scheibe?', short: 'Am anderen Bund ist die Ecke noch dieselbe.' }],
      ['Der Sitz darf dadurch rauer bleiben', 'kon-mis-sp-zugang', { detailed: 'An der geforderten Oberfläche ändert sich nichts. Welche Scheibe passt jetzt hin?', short: 'An der geforderten Oberfläche ändert sich nichts.' }],
      ['Die Welle ist danach leichter zu messen als zu schleifen', 'kon-mis-sp-zugang', { detailed: 'Um das Messen geht es hier nicht. Welche Scheibe passt jetzt hin?', short: 'Welche Scheibe passt jetzt hin?' }],
    ],
    wrongFixes: [
      ['Die beiden Bunde noch höher ausführen', 'kon-mis-sp-zugang'],
      ['Den Sitz in der Mitte dünner schleifen', 'kon-mis-sp-taille', { detailed: 'Ein Sitz muss über seine ganze Länge gleich dick sein. Was steht der Scheibe im Weg?', short: 'Was steht der Scheibe im Weg?' }],
      ['Zwischen den Bunden vorsichtiger schleifen', 'kon-mis-sp-sorgfalt'],
    ],
    seen: { schlecht: 'Eine farbige Schleiffläche zwischen zwei hohen Bunden.', gut: 'Eine farbige Schleiffläche mit einem hohen Bund auf nur einer Seite.' },
  },
  {
    id: 'freistich',
    name: 'Lagersitz an einer Schulter',
    flaw: 'Der geschliffene Sitz stößt in einer scharfen Ecke an die Schulter',
    fix: 'Am Ende des Sitzes eine kleine Rille einstechen',
    reason: 'Die Scheibe läuft frei aus, und das Lager liegt an',
    mis: 'kon-mis-sp-schwaecht',
    why: { detailed: 'Die Kante einer Schleifscheibe ist nie ganz scharf. Ohne Rille bliebe in der Ecke ein Rest stehen, und der Innenring des Lagers käme nicht bis an die Schulter.', short: 'Ohne Rille bleibt in der Ecke ein Rest stehen.' },
    wrongReasons: [
      ['In der Rille sammelt sich Öl für das Lager', 'kon-mis-sp-zweck'],
      ['Die Rille hält den Ring in seiner Lage fest', 'kon-mis-sp-zweck', { detailed: 'Festgehalten wird der Ring durch den Sitz und die Schulter. Wozu dient die Rille beim Schleifen?', short: 'Wozu dient die Rille beim Schleifen?' }],
      ['Man muss den Sitz nach dem Einstechen nicht mehr schleifen', 'kon-mis-sp-zweck', { detailed: 'Geschliffen wird der Sitz weiterhin. Die Rille hilft genau dabei.', short: 'Geschliffen wird der Sitz weiterhin.' }],
    ],
    wrongFixes: [
      ['Die Ecke mit einer großen Rundung ausfüllen', 'kon-mis-sp-rundung'],
      ['An der Außenkante der Schulter eine Rille vorsehen', 'kon-mis-sp-ort'],
      ['Mit einer schärferen Scheibe bis in die Ecke fahren', 'kon-mis-sp-sorgfalt', { detailed: 'Auch die Kante einer frischen Scheibe rundet sich sofort ab. Was muss sich am Teil ändern?', short: 'Auch die Kante einer frischen Scheibe rundet sich ab.' }],
    ],
    seen: { schlecht: 'Ein farbiger Lagersitz trifft in einer scharfen Ecke auf eine Schulter.', gut: 'Ein farbiger Lagersitz endet vor der Schulter in einer kleinen Rille.' },
  },
]
export const turnSpotById = (id: string) => TURN_SPOTS.find((s) => s.id === id)
// Drehen und Schleifen sind zwei Unterthemen
const GRINDING: readonly TurnSpotId[] = ['vorstehen', 'zugang', 'freistich']
export const TURNING_SPOTS = TURN_SPOTS.filter((s) => !GRINDING.includes(s.id))
export const GRINDING_SPOTS = TURN_SPOTS.filter((s) => GRINDING.includes(s.id))

export const turnSpotId = (id: string, side: SpotSide) => `kon-dreh:${id}-${side}`
export type TurnTile = { readonly spot: TurnSpot; readonly side: SpotSide }
export const turnTilesId = (tiles: readonly { readonly id: string; readonly side: SpotSide }[]) => `kon-dreh-stellen:${tiles.map((t) => `${t.id}-${t.side}`).join(',')}`
export function decodeTurnTile(text: string): TurnTile | null {
  const m = /^([a-z]+)-(gut|schlecht)$/.exec(text)
  const spot = m && turnSpotById(m[1])
  return spot ? { spot, side: m[2] as SpotSide } : null
}
