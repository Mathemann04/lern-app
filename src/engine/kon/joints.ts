import type { Explanation } from '../quiz/types.ts'

// Fügestellen (M15 Schritt 3a, Vorlesung FGK-V 294–299): je Stelle eine ungünstige und eine montagegerechte Ausführung mit Regel, Grund und
// Abhilfe. Bilder, Aufgaben und Erklärungen lesen dieselben Daten; gezeichnet in ui/kon/JointView.tsx.

export type JointId = 'fase' | 'absatz' | 'langloch' | 'fuegeweg' | 'schluessel' | 'schrauben' | 'dichtring' | 'anschlag' | 'einpressen'
export type JointSide = 'gut' | 'schlecht'
export type JointWrong = readonly [text: string, misconception: string, why?: Explanation]
export type Joint = {
  readonly id: JointId
  // Was gefügt wird, ohne den Mangel zu nennen
  readonly name: string
  // Mangel im Bild (Antwort auf „Was stört hier?“) und Abhilfe, beide ohne Punkt
  readonly flaw: string
  readonly fix: string
  // Warum die gute Ausführung schneller geht (Antwort auf „Warum?“), ohne Punkt
  readonly reason: string
  // Denkfehler, wenn man diese Stelle übersieht oder falsch begründet
  readonly mis: string
  readonly why: Explanation
  // falsche Gründe und falsche Abhilfen mit ihrem Denkfehler; ohne eigenen Text gilt der allgemeine
  readonly wrongReasons: readonly JointWrong[]
  readonly wrongFixes: readonly JointWrong[]
  // Was man sieht (Vorlesehilfen), ohne zu werten
  readonly seen: Readonly<Record<JointSide, string>>
}

export const JOINTS: readonly Joint[] = [
  {
    id: 'fase',
    name: 'Stift in einer Bohrung',
    flaw: 'Stift und Bohrung haben scharfe Kanten',
    fix: 'Stift oder Bohrung anfasen',
    reason: 'Man muss die Bohrung nicht mehr genau treffen',
    mis: 'kon-mis-mo-fase',
    why: { detailed: 'Treffen zwei scharfe Kanten aufeinander, muss der Stift ganz genau über der Bohrung stehen. Eine Fase lenkt ihn von selbst in die Mitte.', short: 'Eine Fase lenkt den Stift in die Mitte.' },
    wrongReasons: [
      ['Ohne scharfe Kanten sehen beide Teile sauberer aus', 'kon-mis-mo-fase'],
      ['Der Stift sitzt danach fester in der Bohrung', 'kon-mis-mo-fase', { detailed: 'Die Fase ist nur am Rand. Was ändert sich am Sitz weiter unten?', short: 'Was ändert sich weiter unten am Sitz?' }],
      ['Der Weg des Stifts wird länger, das hält ihn gerade', 'kon-mis-mo-fuegeweg'],
    ],
    wrongFixes: [
      ['Den Stift länger machen, damit er besser hält', 'kon-mis-mo-fuegeweg'],
      ['Zwei Stifte auf einmal ansetzen', 'kon-mis-mo-gleichzeitig'],
      ['Die Mitte der Bohrung vorher anreißen', 'kon-mis-mo-messen'],
    ],
    seen: { schlecht: 'Ein Stift mit eckigem Ende steht über einer Bohrung mit eckigem Rand.', gut: 'Ein Stift mit schrägem Ende steht über einer Bohrung mit schrägem Rand.' },
  },
  {
    id: 'absatz',
    name: 'Bolzen mit zwei Sitzen',
    flaw: 'Beide Sitze müssen im selben Augenblick treffen',
    fix: 'Einen Sitz länger machen, damit er zuerst greift',
    reason: 'Erst greift der eine Sitz, dann der andere',
    mis: 'kon-mis-mo-gleichzeitig',
    why: { detailed: 'Stehen beide Absätze zugleich vor ihren Bohrungen, muss man auf zwei Stellen achten. Greift einer früher, führt er den Bolzen zum zweiten.', short: 'Greift ein Sitz früher, führt er den Bolzen zum anderen.' },
    wrongReasons: [
      ['Beide Sitze greifen zugleich, das spart einen Griff', 'kon-mis-mo-gleichzeitig'],
      ['Der Bolzen ist länger und klemmt dadurch nicht', 'kon-mis-mo-fuegeweg'],
      ['Der längere Sitz muss gar nicht mehr genau passen', 'kon-mis-mo-gleichzeitig', { detailed: 'Beide Sitze sollen den Bolzen am Ende halten. Es geht nur um den Augenblick des Fügens.', short: 'Es geht nur um den Augenblick des Fügens.' }],
    ],
    wrongFixes: [
      ['Beide Absätze genau gleich lang ausführen', 'kon-mis-mo-gleichzeitig'],
      ['Beide Sitze über die ganze Länge eng ausführen', 'kon-mis-mo-fuegeweg'],
      ['Die Lage des Bolzens vor dem Fügen ausmessen', 'kon-mis-mo-messen'],
    ],
    seen: { schlecht: 'Ein Bolzen mit zwei Durchmessern, beide Absätze stehen gleichzeitig am Rand ihrer Bohrung.', gut: 'Ein Bolzen mit zwei Durchmessern, der dünne Absatz steckt schon in der Bohrung, der dicke noch nicht.' },
  },
  {
    id: 'langloch',
    name: 'Platte auf zwei Stiften',
    flaw: 'Zwei runde Bohrungen müssen genau auf zwei Stifte passen',
    fix: 'Eine der beiden Bohrungen als Langloch ausführen',
    reason: 'Kleine Abweichungen im Abstand gleicht das Langloch aus',
    mis: 'kon-mis-mo-gleichzeitig',
    why: { detailed: 'Der Abstand der Stifte und der Abstand der Bohrungen stimmen nie ganz genau überein. Ein Langloch lässt dafür Platz, ohne dass sich die Platte verdreht.', short: 'Das Langloch lässt Platz für kleine Abweichungen.' },
    wrongReasons: [
      ['Die Platte lässt sich danach in jede Richtung schieben', 'kon-mis-mo-gleichzeitig', { detailed: 'Die runde Bohrung hält die Platte weiter fest. Wozu ist die längliche dann da?', short: 'Die runde Bohrung hält die Platte weiter fest.' }],
      ['Beide Stifte greifen dadurch im selben Augenblick', 'kon-mis-mo-gleichzeitig', { detailed: 'Wann die Stifte greifen, ändert das Langloch nicht. Was ist, wenn ihr Abstand nicht ganz stimmt?', short: 'Was ist, wenn der Abstand der Stifte nicht ganz stimmt?' }],
      ['Einer der beiden Stifte ist damit überflüssig', 'kon-mis-mo-teile-egal', { detailed: 'Ohne den zweiten Stift könnte sich die Platte um den ersten drehen. Er bleibt also nötig.', short: 'Ohne den zweiten Stift könnte sich die Platte drehen.' }],
    ],
    wrongFixes: [
      ['Beide Bohrungen als Langloch ausführen', 'kon-mis-mo-gleichzeitig', { detailed: 'Was hält die Platte dann noch genau an ihrem Platz?', short: 'Was hält die Platte dann noch an ihrem Platz?' }],
      ['Beide Stifte genau gleich lang ausführen', 'kon-mis-mo-gleichzeitig'],
      ['Den Abstand bei jeder Platte einzeln nachmessen', 'kon-mis-mo-messen'],
    ],
    seen: { schlecht: 'Eine Platte von oben mit zwei runden Bohrungen über zwei Stiften.', gut: 'Eine Platte von oben, links eine runde Bohrung, rechts ein Langloch über den Stiften.' },
  },
  {
    id: 'fuegeweg',
    name: 'Bolzen in einer tiefen Bohrung',
    flaw: 'Der Bolzen sitzt auf der ganzen Länge eng',
    fix: 'Nur ein kurzes Stück der Bohrung eng ausführen',
    reason: 'Der enge Weg ist kurz, der Bolzen verklemmt nicht so leicht',
    mis: 'kon-mis-mo-fuegeweg',
    why: { detailed: 'Auf dem engen Stück muss man drücken und gerade führen. Je länger dieser Weg ist, desto länger dauert es und desto leichter verkantet der Bolzen.', short: 'Je länger der enge Weg, desto eher verkantet der Bolzen.' },
    wrongReasons: [
      ['Der Bolzen hält danach stärker als vorher', 'kon-mis-mo-fuegeweg', { detailed: 'Weniger enge Fläche hält eher weniger. Der Vorteil liegt woanders.', short: 'Weniger enge Fläche hält eher weniger.' }],
      ['Der Bolzen ist jetzt auf ganzer Länge geführt', 'kon-mis-mo-fuegeweg', { detailed: 'Schau unten in die Bohrung: Berührt sie den Bolzen dort noch?', short: 'Berührt die Bohrung den Bolzen unten noch?' }],
      ['Der Bolzen kommt danach ohne Fase aus', 'kon-mis-mo-fase'],
    ],
    wrongFixes: [
      ['Die ganze Bohrung noch tiefer und enger ausführen', 'kon-mis-mo-fuegeweg'],
      ['Den Bolzen sorgfältiger und langsamer eindrücken', 'kon-mis-mo-sorgfalt'],
      ['Den Bolzen durch vier Schrauben ersetzen', 'kon-mis-mo-einpressen', { detailed: 'Vier Schrauben muss man greifen, ansetzen und anziehen. Geht das schneller?', short: 'Gehen vier Schrauben schneller?' }],
    ],
    seen: { schlecht: 'Ein Bolzen in einer tiefen Bohrung, die überall gleich eng ist.', gut: 'Ein Bolzen in einer tiefen Bohrung, die oben kurz eng und darunter weiter ist.' },
  },
  {
    id: 'schluessel',
    name: 'Schraube neben einer Wand',
    flaw: 'Der Schlüssel hat neben der Schraube keinen Platz',
    fix: 'Die Schraube weiter von der Wand weg setzen',
    reason: 'Der Schlüssel lässt sich ansetzen und drehen',
    mis: 'kon-mis-mo-werkzeugplatz',
    why: { detailed: 'Eine Schraube muss man nicht nur einstecken, sondern auch anziehen. Dafür braucht das Werkzeug Platz rund um den Kopf.', short: 'Auch das Werkzeug braucht Platz.' },
    wrongReasons: [
      ['Die Schraube hält mit Abstand zur Wand mehr aus', 'kon-mis-mo-werkzeugplatz', { detailed: 'An der Kraft ändert der Abstand wenig. Wer oder was braucht den Platz?', short: 'Wer oder was braucht den Platz?' }],
      ['Die Schraube darf danach kürzer sein', 'kon-mis-mo-werkzeugplatz', { detailed: 'Die Länge richtet sich nach den Teilen, die sie hält. Wer oder was braucht den Platz?', short: 'Wer oder was braucht den Platz?' }],
      ['Die Schraube findet ihr Gewinde von selbst', 'kon-mis-mo-fase', { detailed: 'Das Einführen erleichtert eine Schräge, kein Abstand zur Wand.', short: 'Das leistet eine Schräge, kein Abstand.' }],
    ],
    wrongFixes: [
      ['Eine dickere Schraube an derselben Stelle einsetzen', 'kon-mis-mo-werkzeugplatz'],
      ['Die Schraube nur mit den Fingern festdrehen', 'kon-mis-mo-werkzeugplatz', { detailed: 'Mit den Fingern erreicht man die nötige Kraft nicht. Was fehlt hier wirklich?', short: 'Mit den Fingern erreicht man die nötige Kraft nicht.' }],
      ['Beim Anziehen besonders vorsichtig arbeiten', 'kon-mis-mo-sorgfalt'],
    ],
    seen: { schlecht: 'Eine Schraube steht dicht an einer hohen Wand.', gut: 'Eine Schraube steht mit Abstand neben einer hohen Wand.' },
  },
  {
    id: 'schrauben',
    name: 'Deckel mit drei Schrauben',
    flaw: 'Jede Schraube hat eine andere Größe',
    fix: 'Überall dieselbe Schraube verwenden',
    reason: 'Ein Werkzeug genügt, Verwechseln ist unmöglich',
    mis: 'kon-mis-mo-schrauben',
    why: { detailed: 'Bei drei Größen muss man dreimal das richtige Teil suchen und das Werkzeug wechseln. Außerdem landet leicht eine Schraube am falschen Platz.', short: 'Viele Größen heißt: suchen, wechseln, verwechseln.' },
    wrongReasons: [
      ['Drei gleiche Schrauben halten mehr als drei verschiedene', 'kon-mis-mo-schrauben', { detailed: 'Wie viel eine Schraube hält, hängt von ihrer Größe ab. Denk an die Arbeit am Montageplatz.', short: 'Denk an die Arbeit am Montageplatz.' }],
      ['Jede Stelle bekommt so die Schraube, die sie braucht', 'kon-mis-mo-schrauben'],
      ['Gleiche Schrauben brauchen keinen Platz für das Werkzeug', 'kon-mis-mo-werkzeugplatz'],
    ],
    wrongFixes: [
      ['Jede Größe mit einer eigenen Farbe kennzeichnen', 'kon-mis-mo-beschriften'],
      ['Für jede Größe ein eigenes Werkzeug bereitlegen', 'kon-mis-mo-schrauben', { detailed: 'Dann wechselt man weiter ständig. Wie fällt das Wechseln ganz weg?', short: 'Wie fällt das Wechseln ganz weg?' }],
      ['Die richtige Reihenfolge auswendig lernen lassen', 'kon-mis-mo-sorgfalt'],
    ],
    seen: { schlecht: 'Ein Deckel mit drei Schrauben in drei verschiedenen Größen.', gut: 'Ein Deckel mit drei gleichen Schrauben.' },
  },
  {
    id: 'dichtring',
    name: 'Dichtring zwischen Welle und Gehäuse',
    flaw: 'Der Dichtring liegt in einer Nut innen in der Bohrung',
    fix: 'Die Nut außen in die Welle drehen',
    reason: 'Außen ist die Nut leichter zu drehen und zu messen',
    mis: 'kon-mis-mo-innennut',
    why: { detailed: 'In die Bohrung kommt man mit Drehmeißel, Messgerät und Fingern schlecht hinein. An die Welle kommt man von allen Seiten heran.', short: 'An die Welle kommt man von allen Seiten heran.' },
    wrongReasons: [
      ['Ein Ring in der Welle dichtet immer stärker ab', 'kon-mis-mo-innennut', { detailed: 'Dicht ist die Stelle in beiden Fällen. Der Unterschied liegt beim Fertigen und Zusammenbauen.', short: 'Dicht ist die Stelle in beiden Fällen.' }],
      ['Die Welle wird durch die Nut etwas fester', 'kon-mis-mo-innennut', { detailed: 'Eine Nut nimmt der Welle Werkstoff weg. Der Vorteil liegt woanders.', short: 'Eine Nut nimmt der Welle Werkstoff weg.' }],
      ['Der Ring findet seinen Platz erst beim Zusammenschieben', 'kon-mis-mo-innennut', { detailed: 'Der Ring liegt schon vorher in seiner Nut. Wie kommt er dort hinein?', short: 'Wie kommt der Ring in seine Nut?' }],
    ],
    wrongFixes: [
      ['Die Nut in der Bohrung tiefer ausdrehen', 'kon-mis-mo-innennut'],
      ['Den Ring in der Bohrung festkleben', 'kon-mis-mo-innennut'],
      ['Beim Einlegen des Rings besser aufpassen', 'kon-mis-mo-sorgfalt'],
    ],
    seen: { schlecht: 'Eine Welle in einer Bohrung, die Nut mit dem Dichtring ist im Gehäuse.', gut: 'Eine Welle in einer Bohrung, die Nut mit dem Dichtring ist in der Welle.' },
  },
  {
    id: 'anschlag',
    name: 'Schweres Gehäuse am Kran',
    flaw: 'Am Gehäuse ist keine Stelle zum Anhängen vorgesehen',
    fix: 'Oben am Gehäuse Ringschrauben oder Ösen vorsehen',
    reason: 'Der Kran kann das Gehäuse sicher anheben',
    mis: 'kon-mis-mo-anschlagpunkt',
    why: { detailed: 'Mehrere hundert Kilogramm hebt niemand von Hand. Ohne feste Punkte zum Anhängen muss man sich mit umgelegten Gurten behelfen, und die rutschen.', short: 'Ein Kran braucht feste Punkte zum Anhängen.' },
    wrongReasons: [
      ['Das Gehäuse wird durch die Ösen deutlich steifer', 'kon-mis-mo-anschlagpunkt', { detailed: 'Die Ösen sitzen nur oben auf. Wofür sind sie da?', short: 'Wofür sind die Ösen da?' }],
      ['Die Ösen ersetzen vier der Schrauben am Deckel', 'kon-mis-mo-anschlagpunkt', { detailed: 'Die Ösen halten keine Teile zusammen. Wofür sind sie da?', short: 'Wofür sind die Ösen da?' }],
      ['Das Gehäuse lässt sich danach von Hand tragen', 'kon-mis-mo-anschlagpunkt', { detailed: 'Leichter wird das Gehäuse durch Ösen nicht. Wofür sind sie da?', short: 'Leichter wird das Gehäuse durch Ösen nicht.' }],
    ],
    wrongFixes: [
      ['Einen längeren Gurt um das Gehäuse legen', 'kon-mis-mo-anschlagpunkt', { detailed: 'Auch ein langer Gurt kann abrutschen. Was fehlt am Gehäuse selbst?', short: 'Was fehlt am Gehäuse selbst?' }],
      ['Das Gehäuse mit mehreren Leuten tragen', 'kon-mis-mo-anschlagpunkt'],
      ['Den Kran besonders vorsichtig fahren', 'kon-mis-mo-sorgfalt'],
    ],
    seen: { schlecht: 'Ein großes glattes Gehäuse hängt in zwei umgelegten Gurten.', gut: 'Ein großes Gehäuse hängt an zwei Ösen an einem Kranhaken.' },
  },
  {
    id: 'einpressen',
    name: 'Kaum belastete Lagerbuchse',
    flaw: 'Die Buchse ist trotz kleiner Kräfte mit vier Schrauben befestigt',
    fix: 'Die Buchse einpressen und die Schrauben weglassen',
    reason: 'Ein Hub der Presse ersetzt viermal Ansetzen und Anziehen',
    mis: 'kon-mis-mo-einpressen',
    why: { detailed: 'Jede Schraube muss man greifen, ansetzen und anziehen. Wo die Kräfte klein sind, hält ein Presssitz genauso, und er ist mit einem Hub fertig.', short: 'Jede Schraube kostet Zeit, ein Presssitz nur einen Hub.' },
    wrongReasons: [
      ['Eingepresst lässt sich die Buchse leichter wieder ausbauen', 'kon-mis-mo-loesbar'],
      ['Ein Presssitz hält in jedem Fall mehr als vier Schrauben', 'kon-mis-mo-einpressen', { detailed: 'Bei großen Kräften gilt das nicht. Hier ist die Buchse aber kaum belastet.', short: 'Hier zählt nicht die Kraft, die Buchse ist kaum belastet.' }],
      ['Die Buchse braucht danach keine genaue Bohrung mehr', 'kon-mis-mo-einpressen', { detailed: 'Gerade ein Presssitz braucht eine genaue Bohrung. Der Vorteil liegt bei der Montage.', short: 'Gerade ein Presssitz braucht eine genaue Bohrung.' }],
    ],
    wrongFixes: [
      ['Statt vier dicker Schrauben acht dünne nehmen', 'kon-mis-mo-teile-egal'],
      ['An jeder Stelle eine andere Schraube nehmen', 'kon-mis-mo-schrauben'],
      ['Die vier Schrauben zusätzlich mit Kleber sichern', 'kon-mis-mo-einpressen'],
    ],
    seen: { schlecht: 'Eine Buchse mit Flansch, der mit Schrauben am Gehäuse befestigt ist.', gut: 'Eine glatte Buchse ohne Flansch sitzt fest in der Bohrung des Gehäuses.' },
  },
]
export const jointById = (id: string) => JOINTS.find((j) => j.id === id)

export const jointId = (id: JointId, side: JointSide) => `kon-fuegen:${id}-${side}`
// mehrere Stellen als nummerierte Kacheln, schlechte zum Antippen
export type JointTile = { readonly joint: Joint; readonly side: JointSide }
export const tilesId = (tiles: readonly { readonly id: JointId; readonly side: JointSide }[]) => `kon-stellen:${tiles.map((t) => `${t.id}-${t.side}`).join(',')}`
export function decodeTile(text: string): JointTile | null {
  const m = /^([a-z]+)-(gut|schlecht)$/.exec(text)
  const joint = m && jointById(m[1])
  return joint ? { joint, side: m[2] as JointSide } : null
}
