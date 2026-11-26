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
  // ---------------------------------------------------------------- Erstarrungsweg (Schritt 3a-2, generators/hebelWeg.ts)
  {
    id: 'wk-hebel-weg-legierung',
    course: HEBEL,
    name: 'Erste Kristalle mit der Zusammensetzung der Legierung',
    wrongFormula: T`c_\text{Kristall} = c_0`,
    why: {
      detailed: T`Die ersten Kristalle sitzen am anderen Ende der Konode, nicht bei der Legierung: auf der Solidus bzw. bei Unlöslichkeit auf der Achse des reinen Stoffs. Ihre Zusammensetzung unterscheidet sich deshalb von $c_0$; erst die ganze Legierung hat im Mittel $c_0$.`,
      short: 'Die ersten Kristalle liegen am anderen Ende der Konode.',
    },
  },
  {
    id: 'wk-hebel-weg-mischkristall',
    course: HEBEL,
    name: 'Mischkristalle, obwohl sich die Stoffe im Festen nicht lösen',
    wrongFormula: T`\text{unlöslich, aber primär } \alpha`,
    why: {
      detailed: 'Ein Mischkristall braucht Löslichkeit im Festen: Fremdatome sitzen im Gitter des Grundmetalls. Lösen sich die Stoffe im Festen nicht, endet die Konode auf der Achse, und es wachsen reine Kristalle.',
      short: 'Ohne Löslichkeit im Festen gibt es keine Mischkristalle.',
    },
  },
  {
    id: 'wk-hebel-weg-restschmelze',
    course: HEBEL,
    name: 'Restschmelze in die falsche Richtung',
    wrongFormula: T`c_S \to \text{reiner Stoff}\ \text{statt}\ c_S \to c_E`,
    why: {
      detailed: 'Die Richtung stimmt nicht. Die Primärkristalle holen sich vor allem ihren eigenen Stoff aus der Schmelze. Überlege, wovon in der Schmelze danach anteilig mehr zurückbleibt.',
      short: 'Was die Kristalle mitnehmen, fehlt danach in der Schmelze.',
    },
  },
  {
    id: 'wk-hebel-weg-schmelze-fest',
    course: HEBEL,
    name: 'Restschmelze behält die Zusammensetzung der Legierung',
    wrongFormula: T`c_S = c_0\ \text{beim Abkühlen}`,
    why: {
      detailed: T`Die wachsenden Kristalle sind anders zusammengesetzt als die Legierung. Nur Schmelze und Kristalle zusammen haben $c_0$; überlege, was das für die Schmelze heißt, während die Kristalle wachsen.`,
      short: T`Nur Schmelze und Kristalle zusammen haben $c_0$.`,
    },
  },
  {
    id: 'wk-hebel-weg-solidus',
    course: HEBEL,
    name: 'Restschmelze auf der Solidus gesucht',
    wrongFormula: T`c_S\ \text{auf der Solidus}`,
    why: {
      detailed: 'Hier sind die beiden Linien vertauscht. Prüfe, welche Linie das Feld der Schmelze begrenzt und welche das Feld der Kristalle: An dieser Grenze liegt das Ende der Konode, das zur Schmelze gehört.',
      short: 'Welche Linie begrenzt das Feld der Schmelze?',
    },
  },
  {
    id: 'wk-hebel-weg-ausscheidung',
    course: HEBEL,
    name: 'Ausscheidung an der Solvus vergessen',
    wrongFormula: T`\alpha\ \text{bleibt unter der Solvus unverändert}`,
    why: {
      detailed: 'Mit Löslichkeit im Festen begrenzen Solvuslinien die Felder der Mischkristalle. Prüfe, ob die Senkrechte weiter unten noch eine Linie schneidet, und verfolge die Solvus nach unten: Wird das Feld des Mischkristalls breiter oder schmaler?',
      short: 'Schneidet die Senkrechte unten noch eine Linie?',
    },
  },
  {
    id: 'wk-hebel-weg-ausscheidung-ohne',
    course: HEBEL,
    name: 'Ausscheidung ohne Löslichkeit im Festen',
    wrongFormula: T`\text{unlöslich, aber Ausscheidung}`,
    why: {
      detailed: 'Ausscheiden kann nur, was vorher gelöst war. Lösen sich die Stoffe im Festen nicht, sind die Kristalle rein, und es gibt keine Solvuslinien.',
      short: 'Ohne Löslichkeit im Festen ist nichts gelöst, das sich ausscheiden könnte.',
    },
  },
  {
    id: 'wk-hebel-weg-loeslich-steigt',
    course: HEBEL,
    name: 'Löslichkeit steigt beim Abkühlen',
    wrongFormula: T`\text{kälter} \Rightarrow \text{mehr gelöst}`,
    why: {
      detailed: 'Wie viel ein Mischkristall lösen kann, zeigt die Solvus. Verfolge sie von der eutektischen Temperatur nach unten: Wird das Feld des Mischkristalls breiter oder schmaler? Ohne Löslichkeit im Festen gibt es keine Solvus.',
      short: 'Verfolge die Solvus nach unten.',
    },
  },
  {
    id: 'wk-hebel-weg-rest-erstarrt',
    course: HEBEL,
    name: 'Schmelze unter der Solidus',
    wrongFormula: T`T < T_\text{Sol}:\ \text{noch Schmelze}`,
    why: {
      detailed: 'Unter der Solidus und unter der eutektischen Waagrechten ist keine Schmelze mehr da: Dort ist die Legierung ganz erstarrt. Was danach geschieht, spielt sich im Festen ab.',
      short: 'Unter der Solidus gibt es keine Schmelze mehr.',
    },
  },
  {
    id: 'wk-hebel-weg-randfeld',
    course: HEBEL,
    name: 'Eutektikum, obwohl die Senkrechte die Waagrechte nicht trifft',
    wrongFormula: T`c_0 < c_{\alpha,\max},\ \text{aber Eutektikum}`,
    why: {
      detailed: 'Ein Eutektikum entsteht nur, wenn noch Schmelze bis zur eutektischen Temperatur übrig ist, also wenn die Senkrechte der Legierung die Waagrechte trifft. Prüfe, wo die Waagrechte endet und wo die Legierung liegt.',
      short: 'Eutektikum nur, wenn die Senkrechte die Waagrechte trifft.',
    },
  },
  {
    id: 'wk-hebel-weg-sofort',
    course: HEBEL,
    name: 'Legierung erstarrt auf einmal',
    wrongFormula: T`T_\text{Liq} = T_\text{Sol}`,
    why: {
      detailed: 'In einem eutektischen System erstarren bei einer einzigen Temperatur nur die reinen Stoffe und die eutektische Zusammensetzung. Folge der Senkrechten der Legierung unter die Liquidus: Prüfe, ob dort sofort ein Feld kommt, in dem alles fest ist.',
      short: 'Folge der Senkrechten unter die Liquidus.',
    },
  },
  // ---------------------------------------------------------------- Gefügebild wählen (Schritt 3b-1, generators/gefuegeBild.ts)
  {
    id: 'wk-hebel-gf-koerner',
    course: HEBEL,
    name: 'Eutektikum als einzelne Körner der beiden Phasen gezeichnet',
    wrongFormula: T`\text{Gefüge} = \text{Körner } \alpha + \text{Körner } \beta`,
    why: {
      detailed: 'Phasen und Gefüge sind verschiedene Dinge. Das Eutektikum entsteht auf der Waagrechten auf einmal aus der Restschmelze, als feines Gemenge aus beiden Phasen (meist Streifen, Lamellen). Große Körner der einen Phase neben großen Körnern der anderen zeigen nur die Phasenanteile, nicht das Gefüge: Welche Kristalle sind zuerst gewachsen, und was ist aus der Restschmelze geworden?',
      short: 'Das Eutektikum ist ein feines Gemenge aus beiden Phasen, keine eigenen großen Körner.',
    },
  },
  {
    id: 'wk-hebel-gf-sekundaer',
    course: HEBEL,
    name: 'Ausscheidung in den Primärkristallen vergessen',
    wrongFormula: T`\alpha_\text{prim}\ \text{bleibt unter}\ T_E\ \text{unverändert}`,
    why: {
      detailed: 'Die Senkrechte der Legierung schneidet unter der Waagrechten keine Linie mehr, aber die Primärkristalle haben dort die Zusammensetzung an der Grenze ihres Felds. Verfolge diese Grenze, die Solvus, nach unten: Wie viel kann der Mischkristall bei tieferer Temperatur noch lösen?',
      short: 'Verfolge die Grenze der Primärkristalle (Solvus) nach unten.',
    },
  },
  // ---------------------------------------------------------------- Gewichts- und Atomprozent (Schritt 3a-2, generators/prozent.ts)
  {
    id: 'wk-hebel-at-gleich',
    course: HEBEL,
    name: 'Gewichtsprozent als Atomprozent übernommen',
    wrongFormula: T`x_\mathrm{B} = w_\mathrm{B}`,
    why: {
      detailed: 'Gewichtsprozent zählen die Masse, Atomprozent die Zahl der Atome. Weil die Atome verschieden schwer sind, ergeben beide verschiedene Zahlen; umgerechnet wird über die Molmassen.',
      short: 'Masse und Zahl der Atome sind verschiedene Größen.',
    },
  },
  {
    id: 'wk-hebel-at-richtung',
    course: HEBEL,
    name: 'Mit der Molmasse malgenommen statt geteilt (oder umgekehrt)',
    wrongFormula: T`n = m \cdot M\ \text{statt}\ n = \frac{m}{M}`,
    why: {
      detailed: T`Stoffmenge ist Masse durch Molmasse, $n = \frac{m}{M}$; Masse ist Stoffmenge mal Molmasse, $m = n \cdot M$. Von Gewichts- zu Atomprozent teilt man also durch die Molmassen, von Atom- zu Gewichtsprozent nimmt man mit ihnen mal. Probe: Der schwerere Stoff hat weniger Atom- als Gewichtsprozent.`,
      short: 'Von der Masse zur Stoffmenge teilt man durch die Molmasse.',
    },
  },
  {
    id: 'wk-hebel-at-molmasse',
    course: HEBEL,
    name: 'Molmasse des anderen Stoffs genommen',
    wrongFormula: T`n_\mathrm{B} = \frac{m_\mathrm{B}}{M_\mathrm{A}}`,
    why: {
      detailed: 'Jeder Stoff wird mit seiner eigenen Molmasse umgerechnet: die Masse von B mit der Molmasse von B. Prüfe, zu welchem Element die Molmasse gehört, die du einsetzt.',
      short: 'Jeder Stoff mit seiner eigenen Molmasse.',
    },
  },
  {
    id: 'wk-hebel-at-masse',
    course: HEBEL,
    name: 'Anteil des anderen Stoffs eingesetzt',
    wrongFormula: T`n_\mathrm{B} = \frac{m_\mathrm{A}}{M_\mathrm{B}}`,
    why: {
      detailed: 'Für den gefragten Stoff gehören Masse (bzw. Stoffmenge) und Molmasse desselben Stoffs zusammen. In der Rechnung steckt aber der Anteil des anderen Stoffs, also der Rest bis 100.',
      short: 'Masse und Molmasse müssen zum selben Stoff gehören.',
    },
  },
  {
    id: 'wk-hebel-at-verhaeltnis',
    course: HEBEL,
    name: 'Verhältnis statt Anteil',
    wrongFormula: T`x_\mathrm{B} = \frac{n_\mathrm{B}}{n_\mathrm{A}}`,
    why: {
      detailed: 'Ein Anteil teilt durch das Ganze: die Stoffmenge (oder Masse) des einen Stoffs durch die Summe beider. Durch den anderen Stoff allein geteilt ergibt sich ein Verhältnis, kein Anteil.',
      short: 'Anteil: durch die Summe beider teilen.',
    },
  },
  {
    id: 'wk-hebel-at-anderer',
    course: HEBEL,
    name: 'Anteil des anderen Stoffs als Ergebnis',
    wrongFormula: T`x_\mathrm{B} = 1 - \frac{n_\mathrm{B}}{n_\mathrm{A} + n_\mathrm{B}}`,
    why: {
      detailed: 'Die Rechnung ist richtig, aber für den anderen Stoff: Oben im Bruch muss der gefragte Stoff stehen. Beide Anteile ergeben zusammen 100 %.',
      short: 'Oben im Bruch steht der gefragte Stoff.',
    },
  },
  // ---------------------------------------------------------------- Festigkeit über der Zusammensetzung (Schritt 3b-2)
  {
    id: 'wk-hebel-rm-tal',
    course: HEBEL,
    name: 'Eutektikum als Tiefpunkt der Festigkeit',
    wrongFormula: T`R_m(c_E) < R_m \text{ auf der Geraden}`,
    why: {
      detailed: 'Hier ist die Schmelztemperatur mit der Festigkeit verwechselt: Das Eutektikum schmilzt am tiefsten, aber das erklärt seine Festigkeit nicht. Entscheidend ist hier das Gefüge: Wie fein ist das Eutektikum im Vergleich zu großen Primärkristallen, und was bewirken viele Grenzen zwischen zwei Phasen?',
      short: 'Die tiefe Schmelztemperatur erklärt die Festigkeit nicht; denk an das feine Gefüge.',
    },
  },
  {
    id: 'wk-hebel-rm-gerade',
    course: HEBEL,
    name: 'Feines Eutektikum ohne Wirkung',
    wrongFormula: T`R_m(c_E) = R_m \text{ auf der Geraden}`,
    why: {
      detailed: 'Im Feld mit zwei festen Phasen mischt sich die Festigkeit etwa wie die Anteile der beiden Phasen, also auf einer Geraden. Das Eutektikum ist aber besonders fein: Viele Grenzen zwischen den beiden Phasen behindern die Versetzungen. Wo liegt es deshalb im Vergleich zur Geraden?',
      short: 'Ein feines Gefüge behindert Versetzungen stärker als ein grobes.',
    },
  },
  {
    id: 'wk-hebel-rm-mk-sinkt',
    course: HEBEL,
    name: 'Gelöste Fremdatome machen weicher',
    wrongFormula: T`\text{mehr gelöst} \;\Rightarrow\; R_m \text{ sinkt}`,
    why: {
      detailed: 'Gelöste Fremdatome verzerren das Gitter des Mischkristalls. Versetzungen bleiben an diesen Verzerrungen hängen und wandern schwerer (Mischkristallverfestigung). Was heißt das für die Festigkeit?',
      short: 'Ein verzerrtes Gitter behindert die Versetzungen.',
    },
  },
  {
    id: 'wk-hebel-rm-mk-gerade',
    course: HEBEL,
    name: 'Mischkristall ohne Verfestigung',
    wrongFormula: T`R_m = (1 - x) \cdot R_{m,\mathrm{A}} + x \cdot R_{m,\mathrm{B}}`,
    why: {
      detailed: 'Ein Mischkristall ist kein Gemenge aus zwei Sorten Kristallen, deren Festigkeiten sich nur mitteln. Die gelösten Atome sitzen im Gitter und verzerren es; das ändert die Festigkeit gegenüber dem reinen Metall. Überlege, in welche Richtung, und ob das von beiden reinen Metallen aus gilt.',
      short: 'Gelöste Atome verzerren das Gitter: mehr als nur ein Mittelwert.',
    },
  },
  {
    id: 'wk-hebel-rm-wie-mk',
    course: HEBEL,
    name: 'Kristallgemisch wie ein Mischkristall behandelt',
    wrongFormula: T`\alpha + \beta \text{ verfestigt wie ein Mischkristall}`,
    why: {
      detailed: 'Ein glatter Bogen über die ganze Breite gehört zu einem Mischkristall, der sich überall weiter verfestigt. Im Feld mit zwei festen Phasen ändern sich mit der Zusammensetzung aber nur die Anteile zweier Phasen, deren Zusammensetzung gleich bleibt; die Festigkeit mischt sich etwa wie diese Anteile. Wie sieht so ein Verlauf aus, und wo weicht er davon ab?',
      short: 'Im Zweiphasenfeld ändern sich nur die Anteile, nicht die Phasen selbst.',
    },
  },
  {
    id: 'wk-hebel-rm-feld',
    course: HEBEL,
    name: 'Mischkristall und Kristallgemisch verwechselt',
    wrongFormula: T`\text{Feld } \alpha + \beta \text{ für einen Mischkristall gehalten oder umgekehrt}`,
    why: {
      detailed: 'Prüfe zuerst, in welchem Feld die Legierung unten im Diagramm liegt. In einem Feld mit einer Phase ist der zweite Stoff gelöst (Mischkristall); in einem Feld mit zwei Phasen liegen zwei Sorten Kristalle nebeneinander, und es kommt auf ihre Anteile an.',
      short: 'Erst das Feld unten ablesen: eine Phase oder zwei?',
    },
  },
  {
    id: 'wk-hebel-rm-seite',
    course: HEBEL,
    name: T`Seite von $c_E$ nicht beachtet`,
    wrongFormula: T`c_0 > c_E\!: \text{ mehr B} \;\Rightarrow\; \text{mehr Eutektikum}`,
    why: {
      detailed: T`Ob mehr B auch mehr Eutektikum bringt, hängt von der Seite ab: Das Eutektikum hat genau die Zusammensetzung $c_E$. Prüfe, ob die Legierung mit mehr B näher an $c_E$ rückt oder sich davon entfernt.`,
      short: T`Rückt die Legierung näher an $c_E$ oder weg davon?`,
    },
  },
  {
    id: 'wk-hebel-rm-geloest',
    course: HEBEL,
    name: 'Grundmetall und gelösten Stoff vertauscht',
    wrongFormula: T`c_0 = 90\,\%\text{ B: B gelöst, also mehr B} \;\Rightarrow\; \text{mehr gelöst}`,
    why: {
      detailed: 'Gelöst ist im Mischkristall der Stoff in der Minderheit; das Grundmetall gibt ihm den Namen. Prüfe, welcher Stoff das bei dieser Legierung ist und ob mehr B davon mehr oder weniger bedeutet.',
      short: 'Gelöst ist der Stoff in der Minderheit.',
    },
  },
]
