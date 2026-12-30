import type { DesignSpot, SpotSide } from './designSpots.ts'

// Stellen an Biegeteilen (M15 Schritt 5, Vorlesung FGK 193–215 und 222–224): je Stelle eine ungünstige und eine günstige Ausführung mit
// Regel, Grund und Abhilfe. Bilder, Aufgaben und Erklärungen lesen dieselben Daten; gezeichnet in ui/kon/BendSpotView.tsx.

export type BendSpotId = 'loch' | 'schenkel' | 'absatz' | 'kontur' | 'ecke' | 'spitz' | 'stufe' | 'ueberbiegen' | 'biegungen' | 'radius' | 'wulst' | 'scharf'
export type BendSpot = DesignSpot & { readonly id: BendSpotId }

export const BEND_SPOTS: readonly BendSpot[] = [
  {
    id: 'loch',
    name: 'Winkel mit Loch',
    flaw: 'Das Loch sitzt zu dicht an der Biegung',
    fix: 'Das Loch weiter von der Biegung wegsetzen',
    reason: 'Außerhalb der Biegezone bleibt das Loch rund',
    mis: 'kon-mis-ut-loch',
    why: { detailed: 'Neben der Kante wird das Blech beim Biegen mitgedehnt. Mit genug Abstand liegt das Loch dort, wo sich das Blech nicht mehr verformt.', short: 'Mit Abstand verformt sich das Blech am Loch nicht mehr.' },
    wrongReasons: [
      ['Das Blech federt durch das Loch weniger zurück', 'kon-mis-ut-loch', { detailed: 'Mit dem Zurückfedern hat das Loch kaum etwas zu tun. Überlege, was neben der Kante mit dem Blech passiert.', short: 'Was passiert neben der Kante mit dem Blech?' }],
      ['So lässt sich das Loch mit einem größeren Bohrer bohren', 'kon-mis-ut-abhilfe', { detailed: 'Die Größe des Lochs bleibt gleich. Überlege, was neben der Kante mit dem Blech passiert.', short: 'Die Größe des Lochs bleibt gleich.' }],
      ['Der Schenkel darf dafür beliebig kurz werden', 'kon-mis-ut-schenkel', { detailed: 'Mit der Länge des Schenkels hat das nichts zu tun. Schau auf die Form des Lochs nach dem Biegen.', short: 'Schau auf die Form des Lochs nach dem Biegen.' }],
    ],
    wrongFixes: [
      ['Das Loch noch dichter an die Kante legen', 'kon-mis-ut-loch', { detailed: 'Dort wird das Blech noch stärker verformt. In welche Richtung wird es ruhiger?', short: 'Dort wird das Blech noch stärker verformt.' }],
      ['Beim Biegen besonders vorsichtig sein', 'kon-mis-ut-abhilfe'],
      ['Den Lochabstand enger tolerieren', 'kon-mis-ut-eng', { detailed: 'Eine engere Toleranz ändert nichts daran, wo sich das Blech verformt.', short: 'Eine engere Toleranz hält das Loch nicht rund.' }],
    ],
    seen: { schlecht: 'Ein Winkel im Schnitt, ein Loch liegt direkt neben dem Bogen.', gut: 'Ein Winkel im Schnitt, ein Loch liegt weit vom Bogen entfernt.' },
  },
  {
    id: 'schenkel',
    name: 'Winkel mit zwei Schenkeln',
    flaw: 'Ein Schenkel ist zu kurz, um auf dem Werkzeug aufzuliegen',
    fix: 'Den kurzen Schenkel länger machen',
    reason: 'Beide Schenkel liegen beim Biegen sicher auf',
    mis: 'kon-mis-ut-schenkel',
    why: { detailed: 'Das Werkzeug drückt das Blech an drei Stellen: in der Mitte und links und rechts davon. Ein langer Schenkel liegt dabei auf, ein zu kurzer rutscht in die Öffnung.', short: 'Ein zu kurzer Schenkel rutscht beim Biegen vom Werkzeug.' },
    wrongReasons: [
      ['Lange Schenkel federn überhaupt nicht zurück', 'kon-mis-ut-schenkel', { detailed: 'Zurück federt jedes Blech, egal wie lang der Schenkel ist. Denk an das Werkzeug, auf dem er liegt.', short: 'Zurück federt jedes Blech.' }],
      ['Das Blech braucht dann keinen Biegeradius mehr', 'kon-mis-ut-scharf', { detailed: 'Einen Radius braucht jede Biegung. Denk an das Werkzeug, auf dem der Schenkel liegt.', short: 'Einen Radius braucht jede Biegung.' }],
      ['Der längere Schenkel lässt sich enger tolerieren', 'kon-mis-ut-eng', { detailed: 'Enger toleriert wird hier nichts. Denk an das Werkzeug, auf dem der Schenkel liegt.', short: 'Um Toleranzen geht es hier nicht.' }],
    ],
    wrongFixes: [
      ['Den kurzen Schenkel ganz weglassen und schärfer biegen', 'kon-mis-ut-scharf', { detailed: 'Dann fehlt dem Teil ein Schenkel. Was muss man an seinem Maß ändern?', short: 'Dann fehlt dem Teil ein Schenkel.' }],
      ['Mit viel mehr Kraft auf den Schenkel drücken', 'kon-mis-ut-schenkel', { detailed: 'Mehr Kraft hilft nicht, wenn das Blech nirgends aufliegt.', short: 'Das Blech liegt auch dann nirgends auf.' }],
      ['Den Bogen mit einem größeren Radius biegen', 'kon-mis-ut-schenkel', { detailed: 'Bei größerem Radius muss der Schenkel sogar länger sein, damit er aufliegt.', short: 'Ein größerer Radius verlangt noch mehr Schenkel.' }],
    ],
    seen: { schlecht: 'Ein Winkel im Schnitt, der senkrechte Schenkel endet kurz nach dem Bogen.', gut: 'Ein Winkel im Schnitt, beide Schenkel sind deutlich länger als der Bogen.' },
  },
  {
    id: 'absatz',
    name: 'Breites Blech mit schmaler Lasche',
    flaw: 'Der Absatz der Kontur liegt genau auf der Biegekante',
    fix: 'Die Biegekante ein Stück neben den Absatz legen',
    reason: 'An den Ecken des Absatzes reißt dann nichts ein',
    mis: 'kon-mis-ut-absatz',
    why: { detailed: 'In den Innenecken des Absatzes häuft sich die Spannung. Liegt dort auch noch die Biegekante, beginnt genau hier ein Riss. Ein Stück daneben passiert das nicht.', short: 'In den Ecken des Absatzes häuft sich die Spannung.' },
    wrongReasons: [
      ['Die Lasche wird dadurch deutlich breiter', 'kon-mis-ut-absatz', { detailed: 'Die Breite der Lasche bleibt gleich. Schau auf die Ecken, in denen Absatz und Kante zusammentreffen.', short: 'Die Breite der Lasche bleibt gleich.' }],
      ['Das Blech muss dann nicht mehr überbogen werden', 'kon-mis-ut-ueberbiegen', { detailed: 'Überbiegen muss man weiterhin. Schau auf die Ecken, in denen Absatz und Kante zusammentreffen.', short: 'Überbiegen muss man weiterhin.' }],
      ['Der Zuschnitt wird dadurch kürzer', 'kon-mis-ut-absatz', { detailed: 'Die Länge des Zuschnitts bleibt fast gleich. Was passiert an einer Innenecke, an der gezogen wird?', short: 'Was passiert an einer Innenecke, an der gezogen wird?' }],
    ],
    wrongFixes: [
      ['Die Ecken des Absatzes ganz scharf ausschneiden', 'kon-mis-ut-absatz', { detailed: 'In scharfen Ecken häuft sich die Spannung noch mehr. Was müsste sich an der Lage ändern?', short: 'In scharfen Ecken häuft sich die Spannung noch mehr.' }],
      ['Die Lasche nach dem Biegen gerade klopfen', 'kon-mis-ut-abhilfe', { detailed: 'Ein Riss verschwindet dadurch nicht. Ändere die Zeichnung, nicht das fertige Teil.', short: 'Ein Riss verschwindet dadurch nicht.' }],
      ['Einen kleineren Biegeradius wählen', 'kon-mis-ut-scharf', { detailed: 'Dann wird das Blech noch stärker gedehnt. Was müsste sich an der Lage ändern?', short: 'Dann wird das Blech noch stärker gedehnt.' }],
    ],
    seen: { schlecht: 'Ein flaches Blech mit schmaler Lasche, die gestrichelte Biegelinie läuft genau durch den Absatz.', gut: 'Ein flaches Blech mit schmaler Lasche, die gestrichelte Biegelinie läuft ein Stück über dem Absatz durch die Lasche.' },
  },
  {
    id: 'kontur',
    name: 'Rand neben der Biegekante',
    flaw: 'Der Rand läuft schräg auf die Biegekante zu',
    fix: 'Den Rand nahe der Biegekante senkrecht zu ihr führen',
    reason: 'Kein Zipfel wird gequetscht oder reißt ein',
    mis: 'kon-mis-ut-schraeg',
    why: { detailed: 'Trifft der Rand schräg auf die Kante, bleibt auf einer Seite nur ein spitzer Zipfel stehen. Er wird beim Biegen gequetscht oder reißt ein. Ein kurzes senkrechtes Stück verhindert das.', short: 'Ein spitzer Zipfel an der Kante wird gequetscht oder reißt ein.' },
    wrongReasons: [
      ['Die Biegekante wird dadurch viel kürzer', 'kon-mis-ut-schraeg', { detailed: 'Die Länge der Kante ändert sich kaum. Schau auf ihre beiden Enden.', short: 'Schau auf die beiden Enden der Kante.' }],
      ['Das Blech braucht dann keine Walzrichtung mehr', 'kon-mis-ut-walz', { detailed: 'Gewalzt ist das Blech in jedem Fall. Schau auf die beiden Enden der Kante.', short: 'Gewalzt ist das Blech in jedem Fall.' }],
      ['Der Rand lässt sich dadurch leichter messen', 'kon-mis-ut-eng', { detailed: 'Ums Messen geht es hier nicht. Was geschieht an den Enden der Kante beim Biegen?', short: 'Was geschieht an den Enden der Kante?' }],
    ],
    wrongFixes: [
      ['Den Rand noch schräger auf die Kante zulaufen lassen', 'kon-mis-ut-schraeg', { detailed: 'Dann wird der Zipfel an der Kante noch spitzer.', short: 'Dann wird der Zipfel noch spitzer.' }],
      ['Die Biegekante schräg zum Rand drehen', 'kon-mis-ut-schraeg', { detailed: 'Dann steht der hochgebogene Schenkel schief. Ändere lieber den Verlauf des Rands.', short: 'Dann steht der Schenkel schief.' }],
      ['Den Zipfel nach dem Biegen abschleifen', 'kon-mis-ut-abhilfe', { detailed: 'Eingerissen ist das Blech dann schon. Ändere die Zeichnung, nicht das fertige Teil.', short: 'Eingerissen ist das Blech dann schon.' }],
    ],
    seen: { schlecht: 'Ein flaches Blech, seine Seitenränder treffen schräg auf die gestrichelte Biegelinie.', gut: 'Ein flaches Blech, seine Seitenränder kreuzen die gestrichelte Biegelinie im rechten Winkel und werden erst danach schräg.' },
  },
  {
    id: 'ecke',
    name: 'Ecke mit zwei Biegekanten',
    flaw: 'Wo sich zwei Biegekanten treffen, hat das Blech keinen Platz',
    fix: 'Die Ecke vor dem Biegen freischneiden',
    reason: 'Das Blech staut sich in der Ecke nicht mehr',
    mis: 'kon-mis-ut-ecke',
    why: { detailed: 'Wo zwei Kanten zusammenlaufen, müsste das Blech in zwei Richtungen zugleich nachgeben. Ein kleines Loch oder ein Ausschnitt nimmt das Blech dort weg.', short: 'Das Blech kann nicht in zwei Richtungen zugleich nachgeben.' },
    wrongReasons: [
      ['Der Kasten wird an der Ecke dadurch dicht', 'kon-mis-ut-ecke', { detailed: 'Dicht wird die Ecke gerade nicht, dort bleibt ein kleines Loch. Was geschähe mit dem Blech, das dort steht?', short: 'Dicht wird die Ecke gerade nicht.' }],
      ['Man spart sich eine der beiden Biegungen', 'kon-mis-ut-viele', { detailed: 'Gebogen wird weiterhin zweimal. Was geschieht mit dem Blech genau in der Ecke?', short: 'Gebogen wird weiterhin zweimal.' }],
      ['Die Ecke darf danach schärfer gebogen werden', 'kon-mis-ut-scharf', { detailed: 'Der Radius bleibt, wie er war. Was geschieht mit dem Blech genau in der Ecke?', short: 'Der Radius bleibt, wie er war.' }],
    ],
    wrongFixes: [
      ['Beide Kanten gleichzeitig biegen', 'kon-mis-ut-ecke', { detailed: 'Auch dann ist in der Ecke zu viel Blech. Wohin soll es ausweichen?', short: 'Auch dann ist in der Ecke zu viel Blech.' }],
      ['Die Ecke vorher mit Blech verstärken', 'kon-mis-ut-ecke', { detailed: 'Dann steht dort noch mehr Blech im Weg.', short: 'Dann steht dort noch mehr Blech im Weg.' }],
      ['In der Ecke langsamer und genauer biegen', 'kon-mis-ut-abhilfe'],
    ],
    seen: { schlecht: 'Ein flacher Zuschnitt, zwei gestrichelte Biegelinien treffen sich in einer spitzen Innenecke.', gut: 'Ein flacher Zuschnitt, wo sich zwei gestrichelte Biegelinien treffen, ist ein rundes Loch ausgeschnitten.' },
  },
  {
    id: 'spitz',
    name: 'Hochgebogener Rand',
    flaw: 'Der Schenkel läuft an einem Ende spitz aus',
    fix: 'Auch am niedrigen Ende ein gerades Stück stehen lassen',
    reason: 'Das Werkzeug fasst den Schenkel überall gut',
    mis: 'kon-mis-ut-spitz',
    why: { detailed: 'Am spitzen Ende ist kaum noch Schenkel da, den das Werkzeug fassen könnte. Er biegt sich dort nicht mit oder verzieht sich. Mit einer Mindesthöhe liegt er überall auf.', short: 'Am spitzen Ende hat das Werkzeug nichts zu fassen.' },
    wrongReasons: [
      ['Der Rand wird dadurch insgesamt leichter', 'kon-mis-ut-spitz', { detailed: 'Es kommt sogar etwas Blech dazu. Was kann das Werkzeug am niedrigen Ende fassen?', short: 'Es kommt sogar etwas Blech dazu.' }],
      ['An der Kante entsteht dadurch kein Radius', 'kon-mis-ut-scharf', { detailed: 'Einen Radius hat jede Biegung. Was kann das Werkzeug am niedrigen Ende fassen?', short: 'Einen Radius hat jede Biegung.' }],
      ['Der Rand federt am niedrigen Ende stärker zurück', 'kon-mis-ut-spitz', { detailed: 'Mehr Zurückfedern wäre kein Vorteil. Was kann das Werkzeug am niedrigen Ende fassen?', short: 'Mehr Zurückfedern wäre kein Vorteil.' }],
    ],
    wrongFixes: [
      ['Das spitze Ende noch flacher auslaufen lassen', 'kon-mis-ut-spitz', { detailed: 'Dann hat das Werkzeug dort noch weniger zu fassen.', short: 'Dann hat das Werkzeug noch weniger zu fassen.' }],
      ['Das spitze Ende von Hand nachbiegen', 'kon-mis-ut-abhilfe', { detailed: 'Das kostet bei jedem Teil Zeit und wird ungenau. Ändere die Form des Schenkels.', short: 'Das kostet bei jedem Teil Zeit.' }],
      ['Am spitzen Ende enger biegen', 'kon-mis-ut-scharf', { detailed: 'Ein anderer Radius gibt dem Werkzeug dort nicht mehr Schenkel.', short: 'Das Werkzeug hat dort trotzdem nichts zu fassen.' }],
    ],
    seen: { schlecht: 'Ein hochgebogener Rand von vorn, seine Höhe nimmt nach rechts bis auf null ab.', gut: 'Ein hochgebogener Rand von vorn, seine Höhe nimmt nach rechts ab, am Ende bleibt ein deutliches Stück stehen.' },
  },
  {
    id: 'stufe',
    name: 'Blech mit einer Stufe',
    flaw: 'Die Stufe ist niedriger, als das Blech dick ist',
    fix: 'Die Stufe höher machen',
    reason: 'Die Stufe bleibt nach dem Zurückfedern erhalten',
    mis: 'kon-mis-ut-stufe',
    why: { detailed: 'Bei einer sehr niedrigen Stufe wird das Blech kaum verformt, das meiste federt wieder zurück. Ist sie etwas höher, als das Blech dick ist, bleibt sie stehen.', short: 'Eine sehr niedrige Stufe federt zum großen Teil zurück.' },
    wrongReasons: [
      ['Das Blech wird an der Stufe dadurch spürbar dicker', 'kon-mis-ut-stufe', { detailed: 'Dicker wird das Blech dort nicht. Was macht eine ganz niedrige Stufe, sobald das Werkzeug loslässt?', short: 'Dicker wird das Blech dort nicht.' }],
      ['Eine hohe Stufe kommt mit einer Biegung aus', 'kon-mis-ut-viele', { detailed: 'Jede Stufe hat zwei Biegungen, egal wie hoch sie ist. Was passiert nach dem Loslassen?', short: 'Jede Stufe hat zwei Biegungen.' }],
      ['Hohe Stufen brauchen kein Werkzeug', 'kon-mis-ut-werkzeug', { detailed: 'Ein Werkzeug braucht jede Stufe. Was macht eine ganz niedrige, sobald es loslässt?', short: 'Ein Werkzeug braucht jede Stufe.' }],
    ],
    wrongFixes: [
      ['Die Stufe noch niedriger machen', 'kon-mis-ut-stufe', { detailed: 'Dann bleibt nach dem Loslassen noch weniger von ihr übrig.', short: 'Dann bleibt noch weniger von ihr übrig.' }],
      ['Die Höhe der Stufe enger tolerieren', 'kon-mis-ut-eng', { detailed: 'Eine engere Toleranz hält das Blech nicht in seiner Form.', short: 'Eine Toleranz hält das Blech nicht in Form.' }],
      ['Dickeres Blech bei gleicher Stufe nehmen', 'kon-mis-ut-stufe', { detailed: 'Dann ist die Stufe im Verhältnis zur Dicke noch niedriger.', short: 'Im Verhältnis zur Dicke wird sie noch niedriger.' }],
    ],
    seen: { schlecht: 'Ein Blech im Schnitt, das nur um einen kleinen Teil seiner Dicke versetzt ist.', gut: 'Ein Blech im Schnitt, das um mehr als seine Dicke versetzt ist.' },
  },
  {
    id: 'ueberbiegen',
    name: 'Zwei Schenkel nebeneinander',
    flaw: 'Beim Überbiegen stößt der Schenkel an seinen Nachbarn',
    fix: 'Zwischen den Schenkeln mehr Platz lassen',
    reason: 'Man kann weiter biegen und das Zurückfedern ausgleichen',
    mis: 'kon-mis-ut-ueberbiegen',
    why: { detailed: 'Damit nach dem Loslassen 90° bleiben, muss der Schenkel im Werkzeug ein Stück weiter gebogen werden. Dafür braucht er auf der anderen Seite Luft.', short: 'Für das Überbiegen braucht der Schenkel Luft.' },
    wrongReasons: [
      ['Mit mehr Platz federt das Blech nicht mehr zurück', 'kon-mis-ut-ueberbiegen', { detailed: 'Zurück federt es weiterhin. Was muss man deshalb beim Biegen tun?', short: 'Zurück federt es weiterhin.' }],
      ['Die beiden Schenkel lassen sich dann ohne Radius biegen', 'kon-mis-ut-scharf', { detailed: 'Einen Radius braucht jede Biegung. Wie weit muss man den Schenkel im Werkzeug bewegen?', short: 'Einen Radius braucht jede Biegung.' }],
      ['Der Zuschnitt wird durch den Abstand kürzer', 'kon-mis-ut-ueberbiegen', { detailed: 'Mehr Abstand macht den Zuschnitt eher länger. Wie weit muss man den Schenkel im Werkzeug bewegen?', short: 'Mehr Abstand macht den Zuschnitt eher länger.' }],
    ],
    wrongFixes: [
      ['Den Schenkel genau bei 90° anhalten', 'kon-mis-ut-ueberbiegen', { detailed: 'Dann steht er nach dem Loslassen zu flach, weil das Blech zurückfedert.', short: 'Dann steht er nach dem Loslassen zu flach.' }],
      ['Den Nachbarschenkel danach zurückbiegen', 'kon-mis-ut-abhilfe', { detailed: 'Hin- und Herbiegen kostet Zeit und macht das Blech spröde. Schaffe den Platz schon in der Zeichnung.', short: 'Hin- und Herbiegen macht das Blech spröde.' }],
      ['Beide Schenkel dichter zusammenrücken', 'kon-mis-ut-ueberbiegen', { detailed: 'Dann stoßen sie noch früher aneinander.', short: 'Dann stoßen sie noch früher aneinander.' }],
    ],
    seen: { schlecht: 'Ein fast geschlossenes Profil, die gestrichelte Lage des Schenkels beim Biegen ragt in den Nachbarschenkel hinein.', gut: 'Ein offenes Profil, die gestrichelte Lage des Schenkels beim Biegen berührt den Nachbarschenkel nicht.' },
  },
  {
    id: 'biegungen',
    name: 'Halter für ein Rohr',
    flaw: 'Für diesen einfachen Halter muss die Maschine achtmal zudrücken',
    fix: 'Dieselbe Aufgabe mit weniger Biegungen lösen',
    reason: 'Jede gesparte Biegung spart Zeit und Fehler',
    mis: 'kon-mis-ut-viele',
    why: { detailed: 'Für jede Biegung legt man das Blech neu an, und jede bringt ihren eigenen kleinen Fehler mit. Mit weniger Biegungen wird das Teil billiger und genauer.', short: 'Jede Biegung kostet Zeit und bringt einen kleinen Fehler mit.' },
    wrongReasons: [
      ['Mit weniger Biegungen federt der Werkstoff nicht mehr', 'kon-mis-ut-viele', { detailed: 'Jede übrige Biegung federt weiterhin zurück. Zähl, wie oft man das Blech anlegen muss.', short: 'Jede übrige Biegung federt weiterhin.' }],
      ['Der Halter braucht dann keine Löcher mehr', 'kon-mis-ut-loch', { detailed: 'Befestigt wird er weiterhin. Zähl, wie oft man das Blech anlegen muss.', short: 'Befestigt wird er weiterhin.' }],
      ['Die Schenkel dürfen dann beliebig kurz sein', 'kon-mis-ut-schenkel', { detailed: 'Für die Schenkel gilt dieselbe Regel wie vorher. Zähl, wie oft man das Blech anlegen muss.', short: 'Für die Schenkel gilt dieselbe Regel wie vorher.' }],
    ],
    wrongFixes: [
      ['Noch zwei Biegungen dazunehmen, damit er steifer wird', 'kon-mis-ut-viele', { detailed: 'Steif genug ist er schon. Jede weitere Biegung kostet Zeit.', short: 'Jede weitere Biegung kostet Zeit.' }],
      ['Für jede Biegung ein eigenes Werkzeug kaufen', 'kon-mis-ut-werkzeug', { detailed: 'Dann kostet das Teil noch mehr. Was könnte man an der Form einfacher machen?', short: 'Dann kostet das Teil noch mehr.' }],
      ['Alle Maße des Halters enger tolerieren', 'kon-mis-ut-eng', { detailed: 'Bei so vielen Biegungen ist das kaum zu halten. Was könnte man an der Form einfacher machen?', short: 'Bei so vielen Biegungen ist das kaum zu halten.' }],
    ],
    seen: { schlecht: 'Ein Halter aus Blech im Schnitt, er geht mit sechs Biegungen in Stufen auf und ab um ein Rohr.', gut: 'Ein Halter aus Blech im Schnitt, er umfasst ein Rohr mit zwei Biegungen.' },
  },
  {
    id: 'radius',
    name: 'Teil mit drei Bögen',
    flaw: 'Jeder Bogen hat einen anderen Radius',
    fix: 'Alle Bögen mit demselben Radius vorsehen',
    reason: 'Ein vorhandenes Werkzeug genügt für das ganze Teil',
    mis: 'kon-mis-ut-werkzeug',
    why: { detailed: 'Zu jedem Radius gehört ein eigenes Werkzeug. Ist der Radius überall gleich, bleibt eines in der Maschine, und niemand muss umrüsten.', short: 'Zu jedem Radius gehört ein eigenes Werkzeug.' },
    wrongReasons: [
      ['Bei gleichen Radien reißt das Blech nie', 'kon-mis-ut-scharf', { detailed: 'Ob es reißt, hängt an der Größe des Radius, nicht daran, ob alle gleich sind. Denk an die Maschine.', short: 'Ob es reißt, hängt an der Größe des Radius.' }],
      ['Gleiche Bögen lassen sich in einem Hub biegen', 'kon-mis-ut-werkzeug', { detailed: 'Gebogen wird trotzdem nacheinander. Was muss man zwischen zwei Biegungen nicht mehr tun?', short: 'Gebogen wird trotzdem nacheinander.' }],
      ['Der Zuschnitt lässt sich dann ohne Ausgleichswert rechnen', 'kon-mis-ut-werkzeug', { detailed: 'Den Ausgleichswert braucht man je Biegung weiterhin. Denk an das Umrüsten der Maschine.', short: 'Den Ausgleichswert braucht man weiterhin.' }],
    ],
    wrongFixes: [
      ['Die Radien noch genauer aufeinander abstimmen', 'kon-mis-ut-werkzeug', { detailed: 'Solange sie verschieden sind, braucht jeder sein Werkzeug.', short: 'Verschieden sind sie dann immer noch.' }],
      ['Alle drei Bögen scharfkantig biegen', 'kon-mis-ut-scharf'],
      ['Das Teil nach jedem Bogen neu ausrichten', 'kon-mis-ut-werkzeug', { detailed: 'Das macht zusätzliche Arbeit, und umrüsten muss man trotzdem.', short: 'Umrüsten muss man trotzdem.' }],
    ],
    seen: { schlecht: 'Ein Blechprofil im Schnitt mit einem engen, einem mittleren und einem weiten Bogen.', gut: 'Ein Blechprofil im Schnitt mit drei gleich weiten Bögen.' },
  },
  {
    id: 'wulst',
    name: 'Gebogenes Blech zwischen zwei Wänden',
    flaw: 'An der Biegekante ist kein Platz für den Wulst',
    fix: 'Das Blech an den Enden der Biegekante absetzen',
    reason: 'Was seitlich herausquillt, stößt nicht an',
    mis: 'kon-mis-ut-wulst',
    why: { detailed: 'Innen wird das Blech gestaucht und quillt an den Enden der Kante seitlich heraus. Ist es dort vorher etwas schmaler, passt das Teil trotzdem zwischen die Wände.', short: 'An den Enden der Kante quillt das Blech seitlich heraus.' },
    wrongReasons: [
      ['Das Blech wird an der Kante dadurch dicker', 'kon-mis-ut-wulst', { detailed: 'Dicker wird es nicht. In welche Richtung weicht das gestauchte Blech aus?', short: 'Dicker wird das Blech dadurch nicht.' }],
      ['Die Biegekante lässt sich dann enger biegen', 'kon-mis-ut-scharf', { detailed: 'Der kleinste Radius bleibt derselbe. Was macht das Blech an den Enden der Kante?', short: 'Der kleinste Radius bleibt derselbe.' }],
      ['Die Wände halten das Blech so besser fest', 'kon-mis-ut-wulst', { detailed: 'Festhalten sollen die Wände nichts, das Teil soll dazwischen passen.', short: 'Das Teil soll dazwischen passen.' }],
    ],
    wrongFixes: [
      ['Das Blech genau so breit wie den Spalt zuschneiden', 'kon-mis-ut-wulst'],
      ['Die Breite des Blechs enger tolerieren', 'kon-mis-ut-eng', { detailed: 'Breiter wird das Blech erst beim Biegen. Eine enge Toleranz am Zuschnitt ändert daran nichts.', short: 'Breiter wird das Blech erst beim Biegen.' }],
      ['Das Teil mit Kraft zwischen die Wände drücken', 'kon-mis-ut-abhilfe', { detailed: 'Dann verklemmt oder verkratzt es. Schaffe den Platz schon beim Zuschneiden.', short: 'Dann verklemmt oder verkratzt es.' }],
    ],
    seen: { schlecht: 'Ein gebogenes Blech von vorn, an der Biegekante berührt es links und rechts die Wände.', gut: 'Ein gebogenes Blech von vorn, an der Biegekante ist es links und rechts ausgespart und berührt die Wände nicht.' },
  },
  {
    id: 'scharf',
    name: 'Bogen eines Winkels',
    flaw: 'Das Blech ist innen ohne Radius gebogen',
    fix: 'Innen einen Radius vorsehen',
    reason: 'Die Außenseite wird weniger gedehnt',
    mis: 'kon-mis-ut-scharf',
    why: { detailed: 'Je enger der Bogen, desto stärker wird die Außenseite gedehnt. Ganz ohne Radius reißt das Blech dort auf. Mit einem Radius verteilt sich die Dehnung.', short: 'Mit einem Radius verteilt sich die Dehnung.' },
    wrongReasons: [
      ['Mit einem Radius federt das Blech nicht zurück', 'kon-mis-ut-ueberbiegen', { detailed: 'Zurück federt es sogar etwas mehr. Was passiert auf der Außenseite des Bogens?', short: 'Was passiert auf der Außenseite des Bogens?' }],
      ['Der Zuschnitt kann dadurch ungenau bleiben', 'kon-mis-ut-eng', { detailed: 'Am Zuschnitt ändert das nichts. Was passiert auf der Außenseite des Bogens?', short: 'Am Zuschnitt ändert das nichts.' }],
      ['Der Schenkel darf dann kürzer werden', 'kon-mis-ut-schenkel', { detailed: 'Mit Radius muss der Schenkel eher länger sein. Was passiert auf der Außenseite des Bogens?', short: 'Mit Radius muss der Schenkel eher länger sein.' }],
    ],
    wrongFixes: [
      ['Das Blech schneller biegen', 'kon-mis-ut-scharf', { detailed: 'Die Dehnung außen bleibt gleich groß. Was müsste sich am Bogen ändern?', short: 'Die Dehnung außen bleibt gleich groß.' }],
      ['Die Schenkel des Winkels verlängern', 'kon-mis-ut-schenkel', { detailed: 'Lang genug sind sie schon. Was müsste sich am Bogen ändern?', short: 'Lang genug sind sie schon.' }],
      ['Dickeres Blech nehmen, damit die Kante hält', 'kon-mis-ut-scharf', { detailed: 'Je dicker das Blech, desto stärker wird es außen gedehnt.', short: 'Dickeres Blech wird außen noch stärker gedehnt.' }],
    ],
    seen: { schlecht: 'Ein Winkel im Schnitt, seine Innenseite ist eine scharfe Ecke.', gut: 'Ein Winkel im Schnitt, seine Innenseite ist ein Bogen.' },
  },
]

export const bendSpotById = (id: string) => BEND_SPOTS.find((s) => s.id === id)
export const bendSpotId = (id: string, side: SpotSide) => `kon-blech:${id}-${side}`
export type BendTile = { readonly spot: BendSpot; readonly side: SpotSide }
export const bendTilesId = (tiles: readonly { readonly id: string; readonly side: SpotSide }[]) => `kon-blech-stellen:${tiles.map((t) => `${t.id}-${t.side}`).join(',')}`
export function decodeBendTile(text: string): BendTile | null {
  const m = /^([a-z]+)-(gut|schlecht)$/.exec(text)
  const spot = m && bendSpotById(m[1])
  return spot ? { spot, side: m[2] as SpotSide } : null
}
