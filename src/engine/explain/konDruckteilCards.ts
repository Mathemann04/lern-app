import { bedPlayId, inclineId, infillId, overhangPlayId, pinId, testBodyId, tracksId } from '../kon/partFigures.ts'
import { printSpotId } from '../kon/printSpots.ts'
import type { Card } from './cards.ts'

// Lernkarten „Gestaltung von 3D-Druck-Teilen“ (M15 Schritt 9). Zahlen erfunden, dieselben wie in kon/errorRulesDruck.ts; der Test
// druckRechnung.test.ts rechnet sie nach. Die Grenzen (45°, 10 mm, 3 mm) sind Faustwerte der Vorlesung und stehen in jeder Aufgabe dabei.

const TOPIC = 'kon-druckteile'
const T = String.raw

export const KON_DRUCKTEILE_CARDS: readonly Card[] = [
  {
    id: 'kon-teil-ueberhang',
    topic: TOPIC,
    title: 'Überhang, Brücke, Auskragung',
    level: 1,
    figures: [testBodyId({ angle: 35, bridge: 18, lip: 6 }, false, { angle: 45, bridge: 10, lip: 3 })],
    rules: [],
    formulas: [T`\text{Überhang: } \alpha \ge 45^{\circ} \text{ gegen das Druckbett}`, T`\text{Brücke: bis } 10\,\text{mm}`, T`\text{Auskragung: bis } 3\,\text{mm}`],
    memo: 'Jede Schicht braucht etwas unter sich. Schräg heißt Überhang, waagerecht an zwei Enden gehalten Brücke, an einem Ende gehalten Auskragung.',
    note: 'Die Zahlen sind Faustwerte. Die echten Grenzen misst man mit einem Prüfkörper auf dem eigenen Drucker, sie hängen auch von Kunststoff und Kühlung ab.',
    examples: [
      { chemTask: 'Eine Öffnung ist 18 mm breit und hat eine waagerechte Decke. Geht das ohne Stütze?', lines: [{ label: 'An beiden Enden gehalten: eine Brücke' }, { label: 'Grenze für Brücken', latex: T`10\,\text{mm}` }, { label: 'Zu lang, also Stütze oder andere Form', latex: T`18\,\text{mm} > 10\,\text{mm}` }] },
      { chemTask: 'Ein Rand steht 2 mm waagerecht vor.', lines: [{ label: 'Nur an einem Ende gehalten: eine Auskragung' }, { label: 'Kurz genug, geht ohne Stütze', latex: T`2\,\text{mm} \le 3\,\text{mm}` }] },
    ],
    errors: ['kon-mis-dt-bruecke', 'kon-mis-dt-immer', 'kon-mis-dt-luft', 'kon-mis-dt-grenze'],
  },
  {
    id: 'kon-teil-winkel',
    topic: TOPIC,
    title: 'Winkel einer Schräge',
    level: 1,
    figures: [overhangPlayId(), inclineId(20, 30, true)],
    rules: [],
    formulas: [T`\alpha_{\text{Bett}} = 90^{\circ} - \beta_{\text{Senkrechte}}`, T`\tan\alpha = \frac{h}{w}`, T`h = w \cdot \tan\alpha`],
    memo: 'Der Winkel zählt vom Druckbett aus. Eine gerade Wand hat 90°, je flacher die Schräge, desto weiter steht jede Schicht über.',
    note: 'In manchen Datenblättern steht der Winkel zur Senkrechten. Erst umrechnen, dann vergleichen.',
    examples: [
      { chemTask: 'In der Zeichnung steht: 35° zur Senkrechten.', lines: [{ label: 'Gegen das Druckbett', latex: T`90^{\circ} - 35^{\circ} = 55^{\circ}` }, { label: 'Steiler als die Grenze, geht ohne Stütze', latex: T`55^{\circ} > 45^{\circ}` }] },
      { chemTask: 'Eine Schräge steht 30 mm vor und ist 20 mm hoch.', lines: [{ label: 'Winkel gegen das Druckbett', latex: T`\alpha = \arctan\frac{20}{30} \approx 33{,}7^{\circ}` }, { label: 'Zu flach für 45°. Bei gleicher Weite nötige Höhe', latex: T`h = 30 \cdot \tan 45^{\circ} = 30\,\text{mm}` }] },
    ],
    errors: ['kon-mis-dt-winkel', 'kon-winkel-bezug', 'kon-winkel-gestreckt', 'kon-winkel-plus', 'kon-winkel-tausch', 'kon-winkel-prozent', 'kon-winkel-sinus', 'kon-winkel-fest'],
  },
  {
    id: 'kon-teil-vermeiden',
    topic: TOPIC,
    title: 'Erst vermeiden, dann drehen, dann stützen',
    level: 1,
    figures: [printSpotId('rand', 'schlecht'), printSpotId('rand', 'gut')],
    rules: [],
    formulas: [],
    memo: 'Stützen kosten Zeit und Kunststoff und hinterlassen eine raue Fläche. Deshalb kommen sie zuletzt.',
    note: 'So vermeidet man sie: Schräge steiler zeichnen, unter einen Rand eine Schräge setzen, eine breite Öffnung wie ein Dach zulaufen lassen, eine lange Brücke in der Mitte unterstützen.',
    examples: [
      { chemTask: 'Oben an einem Topf steht ein breiter Rand waagerecht vor.', lines: [{ label: 'Vermeiden: unter dem Rand eine Schräge von mindestens 45°' }, { label: 'Oder drehen: Topf auf den Rand stellen, wenn oben nichts stört' }, { label: 'Erst wenn beides nicht geht: Stützen' }] },
      { chemTask: 'Hilft es, die Stelle langsamer zu drucken?', lines: [{ label: 'Kaum: Der Strang liegt trotzdem über leerem Raum' }, { label: 'Geändert werden muss die Form oder die Lage' }] },
    ],
    errors: ['kon-mis-dt-stuetze', 'kon-mis-dt-abhilfe'],
  },
  {
    id: 'kon-teil-lage',
    topic: TOPIC,
    title: 'Lage auf dem Druckbett',
    level: 1,
    figures: [bedPlayId('haken'), printSpotId('auflage', 'gut')],
    rules: [],
    formulas: [T`\text{Schichten} = \frac{\text{Maß nach oben}}{\text{Schichtdicke}}`],
    memo: 'Die Kraft soll entlang der Schichten wirken, nie so, dass sie auseinandergezogen werden. Dazu wenig Bauhöhe, große Auflage, wenig Stützen.',
    note: 'Passt nicht alles zugleich, geht bei belasteten Teilen die Richtung der Kraft vor: Stützen kann man abbrechen, eine schwache Richtung bleibt. Eine große Auflage haftet gut, und ein warmes Bett hilft, dass sich die Ecken nicht heben.',
    examples: [
      { chemTask: 'Eine Platte misst 60 × 40 × 15 mm, eine Schicht 0,2 mm. Flach oder hochkant?', lines: [{ label: 'Hochkant', latex: T`\frac{60}{0{,}2} = 300 \text{ Schichten}` }, { label: 'Flach', latex: T`\frac{15}{0{,}2} = 75 \text{ Schichten}` }, { label: 'Flach spart', latex: T`300 - 75 = 225 \text{ Schichten}` }] },
      { chemTask: 'Ein Haken trägt eine Last am langen Schaft.', lines: [{ label: 'Aufrecht: Die Last zieht die Schichten auseinander' }, { label: 'Flach auf der Seite: Die Stränge laufen durch den Schaft' }] },
    ],
    errors: ['kon-mis-dt-last', 'kon-mis-dt-hoehe', 'kon-mis-dt-auflage', 'kon-lage-mass', 'kon-lage-mal', 'kon-lage-duese', 'kon-lage-summe'],
  },
  {
    id: 'kon-teil-fuellung',
    topic: TOPIC,
    title: 'Füllung und Genauigkeit',
    level: 1,
    figures: [infillId()],
    rules: [],
    formulas: [T`\text{üblich: } 20\,\%`, T`\text{an Verschraubungen: } 50\,\%`, T`\text{hoch belastet: } 75\,\%`],
    memo: 'Außen sind geschlossene Wände, innen liegt ein Gitter. Wie dicht es sein muss, bestimmt die Belastung.',
    note: 'Genaue Flächen entstehen nicht durch eine enge Toleranz in der Zeichnung, sondern durch Nacharbeit. Große Serien, enge Toleranzen und dauernd wechselnde Kräfte sprechen gegen das Drucken.',
    examples: [
      { chemTask: 'Ein Namensschild für die Tür', lines: [{ label: 'Trägt nichts: wenig Füllung', latex: T`20\,\%` }] },
      { chemTask: 'Ein Hebel, an dem ständig stark gezogen wird', lines: [{ label: 'Große Kraft: viel Füllung', latex: T`75\,\%` }, { label: 'Dazu so legen, dass die Kraft entlang der Schichten wirkt' }] },
    ],
    errors: ['kon-mis-dt-fuellung', 'kon-mis-dt-genau'],
  },
  {
    id: 'kon-teil-loecher',
    topic: TOPIC,
    title: 'Löcher und Gewinde',
    level: 1,
    figures: [printSpotId('tropfen', 'schlecht'), printSpotId('tropfen', 'gut'), printSpotId('mutter', 'gut')],
    rules: [],
    formulas: [],
    memo: 'Senkrechte Löcher werden etwas zu klein, liegende hängen oben durch. Gewinde, die viel tragen, sollen aus Metall sein.',
    note: 'Muss ein Loch genau sein, druckt man es kleiner und bohrt es auf. Eine liegende Bohrung bekommt oben eine Spitze wie ein Tropfen. Für Schrauben legt man eine Mutter in eine Tasche ein.',
    examples: [
      { chemTask: 'Ein Stift soll genau in ein senkrechtes Loch passen.', lines: [{ label: 'Kleiner drucken, der Strang rutscht in der Kurve ohnehin nach innen' }, { label: 'Dann mit dem Bohrer auf Maß bringen' }] },
      { chemTask: 'Ein Kabel soll waagerecht durch ein Gehäuse laufen.', lines: [{ label: 'Liegende Bohrung: Die Decke hinge durch' }, { label: 'Als Tropfen mit der Spitze nach oben zeichnen' }] },
    ],
    errors: ['kon-mis-dt-loch', 'kon-mis-dt-tropfen', 'kon-mis-dt-gewinde'],
  },
  {
    id: 'kon-teil-waende',
    topic: TOPIC,
    title: 'Wände, Schrift und Spalte',
    level: 1,
    figures: [tracksId(7, 0.4), pinId(5, 0.5, true)],
    rules: [],
    formulas: [T`\text{Wand} = \text{Anzahl der Bahnen} \cdot \text{Düse}`, T`d_{\text{Loch}} = d_{\text{Zapfen}} + 2 \cdot \text{Spalt}`],
    memo: 'Eine Bahn ist etwa so breit wie die Düse. Wände und Schrift müssen aus ganzen Bahnen bestehen, bewegliche Teile brauchen ringsum einen Spalt.',
    note: 'Bei der Anzahl der Bahnen wird aufgerundet, sonst ist die Wand dünner als verlangt. Der Spalt zählt im Durchmesser zweimal, links und rechts.',
    examples: [
      { chemTask: 'Die Wand muss mindestens 2,5 mm dick sein, die Düse hat 0,4 mm.', lines: [{ label: 'Bahnen', latex: T`\frac{2{,}5}{0{,}4} = 6{,}25 \rightarrow 7` }, { label: 'Wanddicke', latex: T`7 \cdot 0{,}4 = 2{,}8\,\text{mm}` }] },
      { chemTask: 'Ein Zapfen von 5 mm soll sich mit 0,5 mm Spalt drehen.', lines: [{ label: 'Loch', latex: T`5 + 2 \cdot 0{,}5 = 6\,\text{mm}` }] },
    ],
    errors: ['kon-mis-dt-wand', 'kon-mis-dt-fein', 'kon-mis-dt-spalt', 'kon-wand-krumm', 'kon-wand-ab', 'kon-wand-mehr', 'kon-wand-schicht', 'kon-bahn-mal', 'kon-bahn-schicht', 'kon-bahn-doppelt', 'kon-bahn-eine', 'kon-spalt-einseitig', 'kon-spalt-weg', 'kon-spalt-minus', 'kon-spalt-mal'],
  },
  {
    id: 'kon-teil-kanten',
    topic: TOPIC,
    title: 'Kanten, Innenecken und Hohlräume',
    level: 1,
    figures: [printSpotId('fase', 'gut'), printSpotId('innen', 'gut'), printSpotId('hohl', 'gut')],
    rules: [],
    formulas: [],
    memo: 'Unten am Druckbett eine Fase statt eines Radius, innen ein Radius statt einer scharfen Ecke, und jeder Hohlraum braucht eine Öffnung.',
    note: 'Der Radius am Bett beginnt fast waagerecht und hängt über, eine Fase von 45° nicht. In einer scharfen Innenecke häuft sich die Spannung. Im Pulverbett und im Harzbad ist auch der Hohlraum voll.',
    examples: [
      { chemTask: 'Ein Kästchen soll unten keine scharfe Kante haben.', lines: [{ label: 'Radius: Die ersten Schichten stehen weit über' }, { label: 'Fase von 45°: steigt gleich steil genug an' }] },
      { chemTask: 'Eine hohle Kugel wird im Pulverbett gedruckt.', lines: [{ label: 'Innen bleibt loses Pulver' }, { label: 'Öffnung vorsehen und das Pulver ausblasen' }] },
    ],
    errors: ['kon-mis-dt-kante', 'kon-mis-dt-innen', 'kon-mis-dt-hohl'],
  },
]
