import type { WkErrorRule } from './errorRules.ts'

// Typische Rechenfehler im Thema „Hebelgesetz und Gefüge“ (M5 Schritt 3a-1, docs/WERKSTOFFKUNDE.md Kapitel 5, Schemata 4 bis
// 6; Katalog in docs/PLAN-M5.md). Sie stehen an den falschen Antworten der Rechnungen (generators/hebel.ts). Der Text nennt
// den Fehler und die Regel, verrät aber nicht das Ergebnis der Aufgabe. Dazu kommen Ablesefehler aus „Zustandsdiagramme
// lesen“ (Konode, Seite), wo eine Rechnung im Diagramm abliest.

const T = String.raw
const HEBEL = 'wk-hebelgesetz'

export const HEBEL_ERROR_RULES: readonly WkErrorRule[] = [
  {
    id: 'wk-hebel-arme-vertauscht',
    course: HEBEL,
    name: 'Arm auf der eigenen Seite statt über Kreuz',
    wrongFormula: T`w_S = \frac{a}{a + b}\ \text{mit } a \text{ auf der Seite von } S`,
    why: {
      detailed: T`Beim Hebelgesetz gehört zu jeder Phase der Arm, der von ihr **weg** zeigt („über Kreuz“). Denk an eine Wippe: Liegt die Legierung nahe an einem Ende der Konode, ist von der Phase an diesem Ende viel da, obwohl der Arm zu ihr kurz ist. Der Arm auf der eigenen Seite gibt also den Anteil der anderen Phase.`,
      short: 'Über Kreuz: Der Arm, der von der Phase weg zeigt, gibt ihren Anteil.',
    },
  },
  {
    id: 'wk-hebel-arme-seite',
    course: HEBEL,
    name: 'Arme a und b verwechselt',
    wrongFormula: T`a = c_\text{rechts} - c_0`,
    why: {
      detailed: T`Die Arme heißen nach ihrer Lage: $a$ liegt links vom Drehpunkt $c_0$, also zwischen dem linken Ende der Konode und der Legierung; $b$ liegt rechts. Links ist der Anteil von B kleiner, rechts größer.`,
      short: T`$a$ liegt links von $c_0$, $b$ rechts.`,
    },
  },
  {
    id: 'wk-hebel-verhaeltnis',
    course: HEBEL,
    name: 'Verhältnis der Arme als Anteil genommen',
    wrongFormula: T`w_S = \frac{b}{a}`,
    why: {
      detailed: T`$\frac{b}{a}$ ist das Verhältnis der beiden Massen zueinander, kein Anteil an der ganzen Legierung. Für den Anteil teilt man den passenden Arm durch die **ganze** Konode $a + b$. Probe: Zwei Anteile ergeben zusammen immer $100\,\%$.`,
      short: T`Anteil: Arm durch die ganze Konode $a + b$, nicht durch den anderen Arm.`,
    },
  },
  {
    id: 'wk-hebel-durch-100',
    course: HEBEL,
    name: 'Arm durch 100 % statt durch die Länge der Konode',
    wrongFormula: T`w_S = \frac{b}{100\,\%}`,
    why: {
      detailed: T`Der Hebel reicht nur von einem Ende der Konode zum anderen, nicht über die ganze Achse von $0$ bis $100\,\%$. Geteilt wird deshalb durch die Länge der Konode $a + b$; nur wenn sie von Achse zu Achse reicht, ist das $100\,\%$.`,
      short: T`Geteilt wird durch die Länge der Konode $a + b$.`,
    },
  },
  {
    id: 'wk-hebel-arm-ganz',
    course: HEBEL,
    name: 'Ganze Konode als Hebelarm genommen',
    wrongFormula: T`a = c_\text{rechts} - c_\text{links}`,
    why: {
      detailed: T`Ein Hebelarm reicht von der Legierung $c_0$ (dem Drehpunkt) bis zu **einem** Ende der Konode: $a = c_0 - c_\text{links}$ und $b = c_\text{rechts} - c_0$. Von Ende zu Ende misst man die ganze Konode $a + b$.`,
      short: T`Ein Arm reicht von $c_0$ bis zu einem Ende, nicht von Ende zu Ende.`,
    },
  },
  {
    id: 'wk-hebel-bis-achse',
    course: HEBEL,
    name: 'Hebel bis zur Achse des reinen Stoffs statt bis zur Grenze des Felds',
    wrongFormula: T`a = c_0 - 0\,\%\ \text{statt}\ a = c_0 - c_\alpha`,
    why: {
      detailed: T`Der Hebel endet dort, wo das Feld endet: an der Linie, bis zu der die Konode reicht (Liquidus, Solidus, Solvus oder die eutektische Waagrechte bei $c_E$). Bis zur Achse des reinen Stoffs reicht er nur, wenn der Stoff im Festen nichts löst. Bei Mischkristallen liegt die Grenze bei der Löslichkeit, nicht bei $0$ oder $100\,\%$.`,
      short: 'Der Hebel endet an der Grenze des Felds, bei Mischkristallen an der Löslichkeitsgrenze.',
    },
  },
  {
    id: 'wk-hebel-anteil-statt-verhaeltnis',
    course: HEBEL,
    name: 'Anteil statt Verhältnis der Massen',
    wrongFormula: T`\frac{m_S}{m_\alpha} = \frac{b}{a + b}`,
    why: {
      detailed: T`Gefragt ist, wie viel mal so viel von der einen Phase da ist wie von der anderen: Masse durch Masse. Dafür stehen beide Arme im Bruch, einer oben und einer unten. Geteilt durch die ganze Konode $a + b$ ergibt sich dagegen ein Anteil an der ganzen Legierung.`,
      short: 'Verhältnis: ein Arm durch den anderen, nicht durch die ganze Konode.',
    },
  },
  {
    id: 'wk-hebel-zusammensetzung',
    course: HEBEL,
    name: 'Zusammensetzungen ins Verhältnis gesetzt statt der Arme',
    wrongFormula: T`\frac{m_S}{m_\alpha} = \frac{c_S}{c_\alpha}`,
    why: {
      detailed: T`Die Zusammensetzungen $c_S$ und $c_\alpha$ sagen, wie viel B **in** jeder Phase steckt, nicht wie viel von der Phase da ist. Die Mengen folgen aus den Abständen zur Legierung, also aus den Hebelarmen.`,
      short: 'Die Mengen folgen aus den Hebelarmen, nicht aus den Zusammensetzungen.',
    },
  },
  {
    id: 'wk-hebel-prozent-a',
    course: HEBEL,
    name: 'Angabe in % A nicht in % B umgerechnet',
    wrongFormula: T`\beta \text{ löst } 15\,\%\ \mathrm{A} \;\to\; c_\beta = 15\,\%\ \mathrm{B}`,
    why: {
      detailed: T`Die Achse zählt den Anteil von B. Steht eine Löslichkeit als Anteil von A da, etwa „β löst höchstens $x$ Prozent A“, rechnet man erst um: Der Rest bis $100\,\%$ ist B, also $c_\beta = 100\,\% - x$. Die β-Mischkristalle liegen rechts von α; ihre Grenze ist nicht die Achse.`,
      short: T`Erst umrechnen: $c_\beta = 100\,\% - x$.`,
    },
  },
  {
    id: 'wk-hebel-phase-statt-gefuege',
    course: HEBEL,
    name: 'Phasenanteil statt Gefügeanteil',
    wrongFormula: T`w_{\alpha,\text{prim}} = \frac{c_\beta - c_0}{c_\beta - c_\alpha}`,
    why: {
      detailed: T`Phasen und Gefügebestandteile sind verschiedene Dinge: Das Eutektikum ist ein Gefüge aus zwei Phasen, es enthält selbst α und β. Ein Hebel über das ganze Feld $\alpha + \beta$ gibt den Anteil der **Phase** α, also auch das α im Eutektikum. Für die Gefügeanteile endet der Hebel bei $c_E$, der Zusammensetzung des Eutektikums.`,
      short: T`Für Gefügeanteile endet der Hebel bei $c_E$, nicht am anderen Rand des Felds.`,
    },
  },
  {
    id: 'wk-hebel-eutektikum-zuerst',
    course: HEBEL,
    name: 'Eutektikum als Erstes erstarrt',
    wrongFormula: T`c_0 \neq c_E:\ \text{primär entsteht Eutektikum}`,
    why: {
      detailed: T`Eine Legierung, die nicht genau eutektisch ist, trifft beim Abkühlen zuerst die Liquidus. Dort wachsen Kristalle einer Phase allein, die Primärkristalle, und die Restschmelze wandert dabei zu $c_E$. Erst auf der eutektischen Waagrechten erstarrt der Rest als Eutektikum.`,
      short: 'Zuerst wachsen Primärkristalle, das Eutektikum entsteht zuletzt auf der Waagrechten.',
    },
  },
  {
    id: 'wk-hebel-unter-ueber',
    course: HEBEL,
    name: 'Unter- und übereutektisch verwechselt',
    wrongFormula: T`c_0 < c_E,\ \text{aber primär } \beta`,
    why: {
      detailed: T`Welche Kristalle zuerst wachsen, entscheidet die Lage der Legierung zum eutektischen Punkt $c_E$, nicht zur Mitte der Achse: Mit weniger B als $c_E$ ist sie untereutektisch, mit mehr übereutektisch. Vergleiche $c_0$ mit $c_E$ und prüfe, auf welchen Ast der Liquidus die Senkrechte trifft.`,
      short: T`Vergleiche $c_0$ mit $c_E$, nicht mit der Mitte der Achse.`,
    },
  },
  {
    id: 'wk-hebel-prozent-mal',
    course: HEBEL,
    name: 'Prozentzahl statt Anteil mit der Masse malgenommen',
    wrongFormula: T`m_S = 40 \cdot 2\,\mathrm{kg}\ \text{statt}\ 0{,}40 \cdot 2\,\mathrm{kg}`,
    why: {
      detailed: T`Ein Anteil von $40\,\%$ heißt $\frac{40}{100} = 0{,}40$. Nimmt man die Zahl $40$ mal die Masse, wird die Phase viel schwerer als die ganze Legierung; das kann nicht sein. Probe: Die Masse einer Phase ist kleiner als die Masse der Legierung.`,
      short: T`Prozent heißt durch hundert: $40\,\% = 0{,}40$.`,
    },
  },
]
