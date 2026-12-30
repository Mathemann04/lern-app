import type { DesignSpot, SpotSide } from './designSpots.ts'

// Stellen an Lötteilen (M15 Schritt 6, Vorlesung FGK-V 273–285): je Stelle eine ungünstige und eine günstige Ausführung mit Regel, Grund und
// Abhilfe. Gezeichnet in ui/kon/SolderSpotView.tsx.

export type SolderSpotId = 'stoss' | 'rohr' | 'boden' | 'weit' | 'schief' | 'luft' | 'nut' | 'lage' | 'lang'
export type SolderSpot = DesignSpot & { readonly id: SolderSpotId }

const PULL: DesignSpot['wrongReasons'][number] = ['Das Lot schmilzt dann erst bei höherer Temperatur', 'kon-mis-lo-beginn', { detailed: 'Wann das Lot schmilzt, hängt nur vom Lot ab. Schau im Bild, wo es überall sitzt.', short: 'Wann das Lot schmilzt, hängt nur vom Lot ab.' }]

export const SOLDER_SPOTS: readonly SolderSpot[] = [
  {
    id: 'stoss',
    name: 'Zwei Bleche hintereinander',
    flaw: 'Die Bleche berühren sich nur mit ihren schmalen Kanten',
    fix: 'Die Bleche ein Stück überlappen lassen',
    reason: 'Das Lot hält auf einer viel größeren Fläche',
    mis: 'kon-mis-lo-stumpf',
    why: { detailed: 'Lot trägt je Fläche meist viel weniger als die Bleche. An der schmalen Kante hält es kaum. Liegen die Bleche übereinander, verteilt sich die Kraft auf eine große Lötfläche.', short: 'Lot braucht eine große Fläche.' },
    wrongReasons: [
      PULL,
      ['Übereinander brauchen die Bleche keinen Spalt', 'kon-mis-lo-eng', { detailed: 'Einen engen Spalt braucht das Lot überall. Schau im Bild, wo es überall sitzt.', short: 'Einen engen Spalt braucht das Lot überall.' }],
      ['Die Bleche schmelzen dort mit und verbinden sich', 'kon-mis-lo-schmilzt'],
    ],
    wrongFixes: [
      ['Mehr Lot auf die Kante geben', 'kon-mis-lo-mehr'],
      ['Den Spalt zwischen den Kanten weiter öffnen', 'kon-mis-lo-breit'],
      ['Die beiden Kanten glatt polieren', 'kon-mis-lo-stumpf', { detailed: 'Die Fläche bleibt genauso schmal. Wie bekommt das Lot mehr Fläche?', short: 'Die Fläche bleibt genauso schmal.' }],
    ],
    seen: { schlecht: 'Zwei Bleche im Schnitt stoßen mit ihren Kanten aneinander, dazwischen eine dünne Schicht Lot.', gut: 'Zwei Bleche im Schnitt liegen ein Stück übereinander, dazwischen eine dünne Schicht Lot.' },
  },
  {
    id: 'rohr',
    name: 'Zwei Rohre hintereinander',
    flaw: 'Die Rohre stoßen nur stumpf aneinander',
    fix: 'Ein Rohrende aufweiten und das andere hineinstecken',
    reason: 'Das Lot füllt eine lange Ringfläche',
    mis: 'kon-mis-lo-stumpf',
    why: { detailed: 'An den Stirnseiten ist nur ein schmaler Ring zum Löten da. Steckt ein Rohr im anderen, wird daraus eine große Mantelfläche, und dicht wird es auch.', short: 'Gesteckt gibt es viel mehr Lötfläche als an den Stirnseiten.' },
    wrongReasons: [
      PULL,
      ['Durch das weite Ende fließt weniger Wasser', 'kon-mis-lo-mehr', { detailed: 'Weniger durchfließen soll gar nichts. Schau im Bild, wo das Lot überall sitzt.', short: 'Weniger durchfließen soll gar nichts.' }],
      ['Die Rohre müssen dann nicht mehr sauber sein', 'kon-mis-lo-luft', { detailed: 'Sauber müssen Lötflächen immer sein. Schau im Bild, wo das Lot überall sitzt.', short: 'Sauber müssen Lötflächen immer sein.' }],
    ],
    wrongFixes: [
      ['Außen einen dicken Ring aus Lot auftragen', 'kon-mis-lo-mehr'],
      ['Beide Rohrenden schräg absägen', 'kon-mis-lo-stumpf', { detailed: 'Dann ist der Ring kaum größer. Wie bekommt das Lot wirklich viel Fläche?', short: 'Dann ist der Ring kaum größer.' }],
      ['Zwischen den Rohren einen breiten Spalt lassen', 'kon-mis-lo-breit'],
    ],
    seen: { schlecht: 'Zwei gleich dicke Rohre im Schnitt stoßen mit ihren Enden aneinander.', gut: 'Zwei Rohre im Schnitt, das eine ist am Ende aufgeweitet und das andere steckt darin.' },
  },
  {
    id: 'boden',
    name: 'Boden in einem Becher',
    flaw: 'Der flache Boden berührt die Wand nur mit seinem Rand',
    fix: 'Den Rand des Bodens hochbiegen',
    reason: 'Rand und Wand liegen breit aneinander',
    mis: 'kon-mis-lo-stumpf',
    why: { detailed: 'Der Boden ist dünn, an seiner Kante hält das Lot kaum. Ein hochgebogener Rand liegt flach an der Wand und bildet einen langen, engen Spalt.', short: 'Ein hochgebogener Rand gibt dem Lot Fläche.' },
    wrongReasons: [
      PULL,
      ['Der Boden wird dadurch steifer und braucht kein Lot', 'kon-mis-lo-lage', { detailed: 'Ohne Lot wäre der Becher nicht dicht. Schau im Bild, wo es überall sitzt.', short: 'Ohne Lot wäre der Becher nicht dicht.' }],
      ['Boden und Wand dürfen dann einen breiten Spalt haben', 'kon-mis-lo-breit', { detailed: 'Eng muss der Spalt immer sein. Schau im Bild, wo das Lot überall sitzt.', short: 'Eng muss der Spalt immer sein.' }],
    ],
    wrongFixes: [
      ['Den Becher zu einem Teil mit Lot ausgießen', 'kon-mis-lo-mehr'],
      ['Den Boden etwas kleiner zuschneiden', 'kon-mis-lo-breit', { detailed: 'Dann wird der Spalt am Rand breiter und saugt schlechter.', short: 'Dann wird der Spalt am Rand breiter.' }],
      ['Den Boden dünner machen', 'kon-mis-lo-stumpf', { detailed: 'Dann hat das Lot an seiner Kante noch weniger Fläche.', short: 'Dann ist die Kante noch schmaler.' }],
    ],
    seen: { schlecht: 'Ein Becher im Schnitt, der flache Boden sitzt mit seinem Rand an der Wand.', gut: 'Ein Becher im Schnitt, der Rand des Bodens ist hochgebogen und liegt an der Wand an.' },
  },
  {
    id: 'weit',
    name: 'Bolzen in einer Bohrung',
    flaw: 'Der Spalt um den Bolzen ist viel zu breit',
    fix: 'Die Bohrung enger machen',
    reason: 'Nur ein enger Spalt saugt das Lot hinein',
    mis: 'kon-mis-lo-breit',
    why: { detailed: 'Flüssiges Lot zieht sich in enge Spalte von selbst hinein, sogar nach oben. In einem breiten Spalt fehlt diese Wirkung, er bleibt zum Teil leer.', short: 'Ein breiter Spalt saugt das Lot nicht an.' },
    wrongReasons: [
      ['Der Bolzen hält dann schon ohne Lot', 'kon-mis-lo-lage', { detailed: 'Zusammengehalten wird die Verbindung vom Lot. Wie kommt es in den Spalt?', short: 'Zusammengehalten wird sie vom Lot.' }],
      ['So wird das Lot im Spalt schneller kalt', 'kon-mis-lo-breit', { detailed: 'Schnell kalt werden soll es gar nicht. Wie kommt es überhaupt in den Spalt?', short: 'Wie kommt das Lot überhaupt in den Spalt?' }],
      ['Bohrung und Bolzen schmelzen so besser zusammen', 'kon-mis-lo-schmilzt'],
    ],
    wrongFixes: [
      ['Den breiten Spalt mit viel Lot auffüllen', 'kon-mis-lo-mehr'],
      ['Den Bolzen fest in die Bohrung einpressen', 'kon-mis-lo-eng'],
      ['Den Bolzen ein Stück kürzer machen', 'kon-mis-lo-lang', { detailed: 'An der Breite des Spalts ändert das nichts.', short: 'An der Breite des Spalts ändert das nichts.' }],
    ],
    seen: { schlecht: 'Ein Bolzen im Schnitt steckt in einer Bohrung, ringsum ist viel Platz.', gut: 'Ein Bolzen im Schnitt steckt in einer Bohrung, ringsum ist nur ein schmaler Spalt.' },
  },
  {
    id: 'schief',
    name: 'Zwei überlappte Bleche',
    flaw: 'Der Spalt wird zu einer Seite hin immer breiter',
    fix: 'Die Flächen so auslegen, dass sie parallel liegen',
    reason: 'Das Lot steigt überall gleich gut in den Spalt',
    mis: 'kon-mis-lo-ungleich',
    why: { detailed: 'Das Lot zieht sich dorthin, wo der Spalt eng ist. An der breiten Seite bleibt eine Lücke, und die Verbindung trägt dort nicht.', short: 'An der breiten Seite bleibt eine Lücke.' },
    wrongReasons: [
      ['Die Bleche verziehen sich dann beim Schweißen nicht', 'kon-mis-lo-verzug', { detailed: 'Geschweißt wird hier nicht. Wohin zieht sich das Lot, wenn der Spalt verschieden breit ist?', short: 'Geschweißt wird hier nicht.' }],
      ['Es wird mehr Lot verbraucht, also hält es besser', 'kon-mis-lo-mehr', { detailed: 'Mehr Lot heißt nicht mehr Halt. Wohin zieht sich das Lot, wenn der Spalt verschieden breit ist?', short: 'Mehr Lot heißt nicht mehr Halt.' }],
      ['Parallele Flächen brauchen kein Flussmittel', 'kon-mis-lo-flussmittel', { detailed: 'Mit dem Flussmittel hat das nichts zu tun. Wohin zieht sich das Lot, wenn der Spalt verschieden breit ist?', short: 'Mit dem Flussmittel hat das nichts zu tun.' }],
    ],
    wrongFixes: [
      ['An der breiten Seite mehr Lot zugeben', 'kon-mis-lo-mehr'],
      ['Den Spalt auch auf der engen Seite öffnen', 'kon-mis-lo-breit'],
      ['Die Bleche beim Löten einfach fester zusammendrücken', 'kon-mis-lo-ungleich', { detailed: 'Schiefe Flächen liegen auch dann nur an einer Seite an.', short: 'Schiefe Flächen liegen auch dann nur an einer Seite an.' }],
    ],
    seen: { schlecht: 'Zwei überlappte Bleche im Schnitt, der Spalt dazwischen ist links schmal und rechts breit.', gut: 'Zwei überlappte Bleche im Schnitt, der Spalt dazwischen ist überall gleich schmal.' },
  },
  {
    id: 'luft',
    name: 'Zapfen in einem Sackloch',
    flaw: 'Luft und Flussmittel sind unter dem Zapfen eingesperrt',
    fix: 'Eine kleine Bohrung nach außen vorsehen',
    reason: 'Das Lot kann ganz in den Spalt nachrücken',
    mis: 'kon-mis-lo-luft',
    why: { detailed: 'Wo das Lot hinsoll, sind vorher Luft und Flussmittel. Können sie nicht hinaus, bleibt der Spalt zum Teil leer, und beim Erwärmen drückt die Luft das Lot sogar wieder heraus.', short: 'Eingesperrte Luft hält das Lot aus dem Spalt fern.' },
    wrongReasons: [
      ['So fließt überschüssiges Wasser besser ab', 'kon-mis-lo-luft', { detailed: 'Um Wasser geht es beim Löten nicht. Was ist im Spalt, bevor das Lot kommt?', short: 'Was ist im Spalt, bevor das Lot kommt?' }],
      ['Der Zapfen sitzt durch die Bohrung fester', 'kon-mis-lo-lage', { detailed: 'Am Sitz ändert die Bohrung nichts. Was ist im Spalt, bevor das Lot kommt?', short: 'Am Sitz ändert die Bohrung nichts.' }],
      ['Die Bohrung macht das Teil spürbar leichter', 'kon-mis-lo-mehr', { detailed: 'Dafür ist sie viel zu klein. Was ist im Spalt, bevor das Lot kommt?', short: 'Dafür ist sie viel zu klein.' }],
    ],
    wrongFixes: [
      ['Das Sackloch noch tiefer bohren', 'kon-mis-lo-luft', { detailed: 'Dann ist unten noch mehr eingesperrt. Wohin soll es entweichen?', short: 'Dann ist unten noch mehr eingesperrt.' }],
      ['Besonders viel Flussmittel in das Loch geben', 'kon-mis-lo-mehr', { detailed: 'Auch das Flussmittel muss dem Lot Platz machen. Wohin soll es?', short: 'Auch das Flussmittel muss dem Lot Platz machen.' }],
      ['Den Zapfen ohne Spalt einpressen', 'kon-mis-lo-eng'],
    ],
    seen: { schlecht: 'Ein Zapfen im Schnitt steckt in einem Loch, das unten geschlossen ist.', gut: 'Ein Zapfen im Schnitt steckt in einem Loch, von dessen Boden eine kleine Bohrung nach außen führt.' },
  },
  {
    id: 'nut',
    name: 'Hülse auf einer Welle',
    flaw: 'Der Spalt wird in der Mitte plötzlich weit',
    fix: 'Die Nut im Spalt weglassen',
    reason: 'Das Lot läuft in einem Zug durch',
    mis: 'kon-mis-lo-nut',
    why: { detailed: 'An der weiten Stelle reißt die Saugwirkung ab. Das Lot bleibt davor stehen, dahinter bleibt der Spalt leer. Gleichmäßig eng läuft es bis zum Ende.', short: 'An einer weiten Stelle bleibt das Lot stehen.' },
    wrongReasons: [
      ['Die Hülse lässt sich dann leichter drehen', 'kon-mis-lo-lage', { detailed: 'Drehen soll sich nach dem Löten nichts mehr. Wie weit kommt das Lot im Spalt?', short: 'Drehen soll sich danach nichts mehr.' }],
      ['Die Welle wird dadurch weniger heiß', 'kon-mis-lo-hitze', { detailed: 'Warm werden müssen beide Teile. Wie weit kommt das Lot im Spalt?', short: 'Warm werden müssen beide Teile.' }],
      ['Glatte Wellen brauchen beim Löten kein Lot', 'kon-mis-lo-mehr', { detailed: 'Ohne Lot hält hier nichts. Wie weit kommt es im Spalt?', short: 'Ohne Lot hält hier nichts.' }],
    ],
    wrongFixes: [
      ['Die Nut noch breiter machen', 'kon-mis-lo-nut'],
      ['Mehr Lot zugeben, bis alles voll ist', 'kon-mis-lo-mehr'],
      ['Die Hülse auf der ganzen Länge weiter bohren', 'kon-mis-lo-breit'],
    ],
    seen: { schlecht: 'Eine Welle im Schnitt steckt in einer Hülse, in der Mitte des Spalts ist eine breite Nut.', gut: 'Eine Welle im Schnitt steckt in einer Hülse, der Spalt ist überall gleich schmal.' },
  },
  {
    id: 'lage',
    name: 'Rohrstück auf einer Achse',
    flaw: 'Nichts legt fest, wie weit das Rohrstück aufgeschoben wird',
    fix: 'An der Achse einen Absatz als Anschlag vorsehen',
    reason: 'Das Teil sitzt ohne Messen an der richtigen Stelle',
    mis: 'kon-mis-lo-lage',
    why: { detailed: 'Solange das Lot flüssig ist, kann das Rohrstück rutschen. Ohne Anschlag müsste man es ausmessen und festhalten. Am Absatz liegt es von selbst richtig.', short: 'Bei flüssigem Lot rutschen lose Teile.' },
    wrongReasons: [
      ['Der Absatz erwärmt das Lot viel schneller', 'kon-mis-lo-hitze', { detailed: 'Mit der Wärme hat der Absatz nichts zu tun. Was kann passieren, solange das Lot flüssig ist?', short: 'Was kann passieren, solange das Lot flüssig ist?' }],
      ['Mit Absatz braucht man kein Flussmittel', 'kon-mis-lo-flussmittel', { detailed: 'Das Flussmittel hat eine andere Aufgabe. Was kann passieren, solange das Lot flüssig ist?', short: 'Das Flussmittel hat eine andere Aufgabe.' }],
      ['Am Absatz darf der Spalt beliebig weit sein', 'kon-mis-lo-breit', { detailed: 'Eng muss der Spalt überall sein. Was kann passieren, solange das Lot flüssig ist?', short: 'Eng muss der Spalt überall sein.' }],
    ],
    wrongFixes: [
      ['Das Rohrstück beim Löten von Hand festhalten', 'kon-mis-lo-lage', { detailed: 'Von Hand sitzt es jedes Mal etwas anders, und heiß ist es auch.', short: 'Von Hand sitzt es jedes Mal etwas anders.' }],
      ['Das Rohrstück möglichst lang machen', 'kon-mis-lo-lang', { detailed: 'Auch ein langes Rohrstück kann rutschen.', short: 'Auch ein langes Rohrstück kann rutschen.' }],
      ['Den Spalt weiter machen, dann rutscht es leichter hin', 'kon-mis-lo-breit'],
    ],
    seen: { schlecht: 'Eine glatte Achse im Schnitt, darauf sitzt ein Rohrstück, mit Pfeilen nach links und rechts.', gut: 'Eine Achse im Schnitt mit einem dickeren Absatz, an dem das Rohrstück anliegt.' },
  },
  {
    id: 'lang',
    name: 'Zwei Blechstreifen',
    flaw: 'Die Bleche überlappen sich viel weiter als nötig',
    fix: 'Die Überlappung kürzen',
    reason: 'Das spart Lot und Zeit und hält fast genauso gut',
    mis: 'kon-mis-lo-lang',
    why: { detailed: 'Die Kraft trägt vor allem der Anfang und das Ende der Lötfläche. Wird die Überlappung sehr lang, hält sie kaum mehr, kostet aber mehr Blech, Lot und Zeit. Außerdem muss das Lot weit laufen.', short: 'Die Tragkraft wächst langsamer als die Kosten.' },
    wrongReasons: [
      ['Kurze Überlappungen brauchen keinen Spalt', 'kon-mis-lo-eng', { detailed: 'Einen engen Spalt braucht das Lot immer. Vergleiche, was die zusätzliche Länge bringt und was sie kostet.', short: 'Einen engen Spalt braucht das Lot immer.' }],
      ['Je kürzer die Überlappung, desto mehr trägt sie', 'kon-mis-lo-lang', { detailed: 'Zu kurz ist auch nicht gut. Vergleiche, was die zusätzliche Länge bringt und was sie kostet.', short: 'Zu kurz ist auch nicht gut.' }],
      ['Lange Überlappungen lösen sich von selbst', 'kon-mis-lo-lang', { detailed: 'Halten würde es auch so. Vergleiche, was die zusätzliche Länge bringt und was sie kostet.', short: 'Halten würde es auch so.' }],
    ],
    wrongFixes: [
      ['Die Bleche noch weiter übereinanderschieben', 'kon-mis-lo-lang'],
      ['Die Bleche stumpf aneinanderstoßen lassen', 'kon-mis-lo-stumpf'],
      ['Den Spalt vergrößern, damit das Lot weiter läuft', 'kon-mis-lo-breit'],
    ],
    seen: { schlecht: 'Zwei Bleche im Schnitt liegen fast auf ihrer ganzen Länge übereinander.', gut: 'Zwei Bleche im Schnitt liegen ein kurzes Stück übereinander.' },
  },
]

export const solderSpotById = (id: string) => SOLDER_SPOTS.find((s) => s.id === id)
export const solderSpotId = (id: string, side: SpotSide) => `kon-loet:${id}-${side}`
export type SolderTile = { readonly spot: SolderSpot; readonly side: SpotSide }
export const solderTilesId = (tiles: readonly { readonly id: string; readonly side: SpotSide }[]) => `kon-loet-stellen:${tiles.map((t) => `${t.id}-${t.side}`).join(',')}`
export function decodeSolderTile(text: string): SolderTile | null {
  const m = /^([a-z]+)-(gut|schlecht)$/.exec(text)
  const spot = m && solderSpotById(m[1])
  return spot ? { spot, side: m[2] as SpotSide } : null
}
