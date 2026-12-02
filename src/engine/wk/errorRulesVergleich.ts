import type { WkErrorRule } from './errorRules.ts'

// Typische Fehler im Unterthema „Werkstoffe vergleichen“ des Zugversuchs (M5 Schritt 4b-2, docs/WERKSTOFFKUNDE.md Kapitel 2 Teil 1,
// Rechenschemata 10 und 14, wahre Spannung; Katalog in docs/PLAN-M5.md). Sie stehen an den falschen Antworten von
// generators/zugVergleich.ts (zwei Kurven, drei Werkstoffklassen) und generators/zugWahre.ts (gleiche Last, wahre Spannung). Der Text
// nennt den Fehler und die Regel, verrät aber nicht das Ergebnis des Schritts (bei den Vergleichen nie, welcher Werkstoff es ist).

const T = String.raw
const ZUG = 'wk-zugversuch'

export const VERGLEICH_ERROR_RULES: readonly WkErrorRule[] = [
  // ---------------------------------------------------------------- Zwei Kurven vergleichen (Schema 10)
  {
    id: 'wk-zv-vg-fest-dehnung',
    course: ZUG,
    name: 'Festigkeit an der Länge der Kurve abgelesen',
    wrongFormula: T`\text{fester} = \text{reicht weiter nach rechts}`,
    why: {
      detailed: T`Wie weit eine Kurve nach rechts reicht, ist die Bruchdehnung: Sie sagt, wie verformbar ein Werkstoff ist, nicht wie fest. Fester ist, wer die höhere Spannung erträgt. Vergleiche die Höhe der beiden Maxima $R_m$.`,
      short: T`Festigkeit steht in der Höhe des Maximums, nicht in der Länge.`,
    },
  },
  {
    id: 'wk-zv-vg-fest-steigung',
    course: ZUG,
    name: 'Festigkeit an der Steigung abgelesen',
    wrongFormula: T`\text{fester} = \text{steilere Gerade}`,
    why: {
      detailed: T`Die Steigung der Hookeschen Geraden ist der E-Modul, ein Maß für die Steifigkeit. Zwei Werkstoffe mit gleich steiler Geraden können ganz verschieden fest sein. Die Festigkeit liest man an der Höhe der Kurve ab, am Maximum $R_m$.`,
      short: T`Steigung ist Steifigkeit; Festigkeit ist die Höhe.`,
    },
  },
  {
    id: 'wk-zv-vg-steif-fest',
    course: ZUG,
    name: 'Steifigkeit an der Höhe der Kurve abgelesen',
    wrongFormula: T`\text{steifer} = \text{höheres Maximum}`,
    why: {
      detailed: T`Steif heißt: wenig elastische Dehnung bei gegebener Spannung, also ein großer E-Modul. Er steht nur in der Steigung der Hookeschen Geraden am Anfang der Kurve. Wie hoch die Kurve später steigt, ist die Festigkeit. Schalte auf „Anfang“ um und vergleiche die Geraden.`,
      short: T`Steifigkeit steht in der Steigung am Anfang, nicht in der Höhe.`,
    },
  },
  {
    id: 'wk-zv-vg-steif-dehnung',
    course: ZUG,
    name: 'Steifigkeit an der Bruchdehnung abgelesen',
    wrongFormula: T`\text{steifer} = \text{bricht früher bzw. später}`,
    why: {
      detailed: T`Die Bruchdehnung am Ende der Kurve ist fast ganz bleibende Dehnung. Steifigkeit betrifft nur den elastischen Teil: die Steigung der Hookeschen Geraden. Vergleiche die Geraden im Anfang der Kurven.`,
      short: T`Steifigkeit ist die Steigung der Geraden, nicht das Ende der Kurve.`,
    },
  },
  {
    id: 'wk-zv-vg-umform-fest',
    course: ZUG,
    name: 'Umformbarkeit nach der Festigkeit beurteilt',
    wrongFormula: T`\text{besser umformbar} = \text{fester}`,
    why: {
      detailed: T`Umformen heißt, ein Teil bleibend in eine neue Form zu bringen, ohne dass es reißt. Dafür braucht es viel bleibende Dehnung bis zum Bruch und eine Streckgrenze weit unter $R_m$. Eine hohe Festigkeit hilft dabei nicht; sie heißt nur, dass man mehr Kraft braucht.`,
      short: T`Umformbar: große Bruchdehnung, kleines Streckgrenzenverhältnis.`,
    },
  },
  {
    id: 'wk-zv-vg-umform-verhaeltnis',
    course: ZUG,
    name: 'Großes Streckgrenzenverhältnis für gut umformbar gehalten',
    wrongFormula: T`\frac{R_e}{R_m}\ \text{groß} \Rightarrow \text{gut umformbar}`,
    why: {
      detailed: T`Liegt die Streckgrenze dicht unter $R_m$, bleibt zwischen Fließbeginn und Einschnürung kaum Spielraum: Der Werkstoff verfestigt sich wenig und schnürt bald ein. Gut umformbar ist ein Werkstoff mit kleinem Streckgrenzenverhältnis und großer Bruchdehnung.`,
      short: T`Kleines Streckgrenzenverhältnis heißt gut umformbar.`,
    },
  },
  {
    id: 'wk-zv-vg-zaeh-fest',
    course: ZUG,
    name: 'Zähigkeit nur nach der Festigkeit beurteilt',
    wrongFormula: T`\text{zäher} = \text{höheres Maximum}`,
    why: {
      detailed: T`Zäh ist, wer bis zum Bruch viel Arbeit aufnimmt. Diese Arbeit je Volumen ist die Fläche unter der σ-ε-Kurve: Höhe mal Breite, grob gesagt. Ein sehr fester Werkstoff, der früh bricht, hat trotzdem wenig Fläche. Vergleiche die Flächen, nicht nur die Höhen.`,
      short: T`Zähigkeit ist die Fläche unter der Kurve, nicht ihre Höhe.`,
    },
  },
  {
    id: 'wk-zv-vg-zaeh-dehnung',
    course: ZUG,
    name: 'Zähigkeit nur nach der Bruchdehnung beurteilt',
    wrongFormula: T`\text{zäher} = \text{reicht weiter nach rechts}`,
    why: {
      detailed: T`Zähigkeit ist die Arbeit bis zum Bruch, also die Fläche unter der Kurve. Dazu gehört auch die Höhe: Ein Werkstoff, der sich weit dehnt, aber nur wenig Spannung erträgt, nimmt nicht unbedingt mehr Arbeit auf. Vergleiche die ganzen Flächen.`,
      short: T`Fläche heißt Höhe und Länge zusammen.`,
    },
  },
  {
    id: 'wk-zv-vg-zaeh-steif',
    course: ZUG,
    name: 'Zäh und steif gleichgesetzt',
    wrongFormula: T`\text{zäher} = \text{steifer}`,
    why: {
      detailed: T`Steif heißt großer E-Modul, eine steile Gerade am Anfang. Zäh heißt viel Arbeit bis zum Bruch, viel Fläche unter der Kurve. Beides hängt nicht zusammen: Keramik ist sehr steif und trotzdem spröde.`,
      short: T`Steif ist nicht zäh: Keramik ist steif und spröde.`,
    },
  },
  {
    id: 'wk-zv-vg-gleich',
    course: ZUG,
    name: 'Deutlichen Unterschied übersehen',
    wrongFormula: T`\text{beide gleich}`,
    why: {
      detailed: T`Die beiden Kurven unterscheiden sich an der Stelle, an der das gefragte Merkmal steht, deutlich. Festigkeit steht in der Höhe des Maximums, Steifigkeit in der Steigung der Geraden, Umformbarkeit in Bruchdehnung und Streckgrenzenverhältnis, Zähigkeit in der Fläche unter der Kurve.`,
      short: T`Lies das Merkmal an seiner Stelle der Kurve ab.`,
    },
  },
  {
    id: 'wk-zv-vg-merkmal',
    course: ZUG,
    name: 'Falsches Merkmal der Kurve abgelesen',
    wrongFormula: T`\text{Merkmal an der falschen Stelle abgelesen}`,
    why: {
      detailed: T`Jedes Merkmal steht an einer eigenen Stelle der Kurve: Festigkeit in der Höhe des Maximums, Steifigkeit in der Steigung der Hookeschen Geraden, Umformbarkeit in Bruchdehnung und Streckgrenzenverhältnis, Zähigkeit in der Fläche unter der Kurve. Prüfe, welche Stelle zur Frage gehört.`,
      short: T`Jedes Merkmal hat seine Stelle in der Kurve.`,
    },
  },
  {
    id: 'wk-zv-vg-verh-abstand',
    course: ZUG,
    name: 'Abstand statt Verhältnis gerechnet',
    wrongFormula: T`\frac{R_m - R_e}{R_m}`,
    why: {
      detailed: T`Das Streckgrenzenverhältnis ist die Streckgrenze geteilt durch die Zugfestigkeit, nicht der Abstand der beiden bezogen auf $R_m$. Beide Zahlen ergänzen sich zu 1; ein großer Abstand heißt also ein kleines Verhältnis.`,
      short: T`Verhältnis: Streckgrenze durch $R_m$.`,
    },
  },
  // ---------------------------------------------------------------- Drei Werkstoffklassen
  {
    id: 'wk-zv-kl-keramik-metall',
    course: ZUG,
    name: 'Keramik und Metall verwechselt',
    wrongFormula: T`\text{Keramik} \leftrightarrow \text{Metall}`,
    why: {
      detailed: T`Beide beginnen steil, aber nur eine der beiden Kurven fließt: Ein Metall verformt sich nach der Geraden bleibend, verfestigt sich und schnürt ein. Keramik bleibt bis zum Bruch eine Gerade. Achte darauf, ob die Kurve vor dem Bruch abknickt.`,
      short: T`Metall fließt vor dem Bruch, Keramik nicht.`,
    },
  },
  {
    id: 'wk-zv-kl-metall-kunststoff',
    course: ZUG,
    name: 'Metall und Thermoplast verwechselt',
    wrongFormula: T`\text{Metall} \leftrightarrow \text{Thermoplast}`,
    why: {
      detailed: T`Beide verformen sich bleibend. Ein Thermoplast beginnt aber sehr flach (kleiner E-Modul), erreicht nur eine kleine Spannung und dehnt sich sehr weit. Ein Metall beginnt steil und trägt eine viel höhere Spannung.`,
      short: T`Thermoplast: flach, niedrig, sehr weit; Metall: steil und hoch.`,
    },
  },
  {
    id: 'wk-zv-kl-keramik-kunststoff',
    course: ZUG,
    name: 'Keramik und Thermoplast verwechselt',
    wrongFormula: T`\text{Keramik} \leftrightarrow \text{Thermoplast}`,
    why: {
      detailed: T`Die beiden sind die Gegensätze im Diagramm: Keramik steigt am steilsten und bricht fast sofort, ein Thermoplast steigt am flachsten und dehnt sich am weitesten. Vergleiche Steigung und Ende der Kurven.`,
      short: T`Keramik steil und kurz, Thermoplast flach und lang.`,
    },
  },
  {
    id: 'wk-zv-kl-steif',
    course: ZUG,
    name: 'Steifigkeit nicht an der Steigung abgelesen',
    wrongFormula: T`\text{steif} \neq \text{steilste Gerade}`,
    why: {
      detailed: T`Steif heißt großer E-Modul, also die steilste Gerade am Anfang der Kurve. Wie hoch eine Kurve später kommt oder wie weit sie reicht, sagt über die Steifigkeit nichts.`,
      short: T`Am steifsten: steilste Gerade am Anfang.`,
    },
  },
  {
    id: 'wk-zv-kl-dehnbar',
    course: ZUG,
    name: 'Bruchdehnung nicht am Ende der Kurve abgelesen',
    wrongFormula: T`\text{dehnbar} \neq \text{Ende der Kurve}`,
    why: {
      detailed: T`Wie weit sich ein Werkstoff bis zum Bruch dehnen lässt, steht am Ende seiner Kurve auf der ε-Achse. Eine steile oder hohe Kurve kann trotzdem früh enden.`,
      short: T`Bruchdehnung: Wo endet die Kurve?`,
    },
  },
  {
    id: 'wk-zv-kl-sproede',
    course: ZUG,
    name: 'Spröden Werkstoff nicht am fehlenden Fließen erkannt',
    wrongFormula: T`\text{spröde} = \text{niedrig bzw. hoch}`,
    why: {
      detailed: T`Spröde heißt: Der Werkstoff bricht, ohne sich vorher bleibend zu verformen. Seine Kurve bleibt bis zum Bruch eine Gerade, ohne Fließen und ohne Einschnürung. Mit der Höhe der Kurve hat das nichts zu tun.`,
      short: T`Spröde: Gerade bis zum Bruch, kein Fließen.`,
    },
  },
  {
    id: 'wk-zv-kl-fest',
    course: ZUG,
    name: 'Festigkeit nicht an der Höhe abgelesen',
    wrongFormula: T`\text{wenig fest} = \text{kurze Kurve}`,
    why: {
      detailed: T`Die Festigkeit steht in der Höhe der Kurve, in der größten Spannung. Eine Kurve, die früh endet, kann sehr hoch liegen; eine sehr lange kann ganz unten bleiben.`,
      short: T`Festigkeit ist die Höhe der Kurve.`,
    },
  },
  // ---------------------------------------------------------------- Gleiche Last, anderer Werkstoff (Schema 14)
  {
    id: 'wk-zv-gl-umgekehrt',
    course: ZUG,
    name: 'Verhältnis der E-Moduln umgedreht',
    wrongFormula: T`\Delta l_B = \Delta l_A \cdot \frac{E_B}{E_A}`,
    why: {
      detailed: T`Bei gleicher Spannung gilt $\varepsilon = \frac{\sigma}{E}$: Der Werkstoff mit dem kleineren E-Modul dehnt sich mehr. Die Verlängerung ist also umgekehrt proportional zu $E$. Prüfe: Wird der Stab weicher, muss er sich weiter dehnen (bzw. dicker werden).`,
      short: T`$\Delta l \sim \frac{1}{E}$: kleineres $E$, mehr Dehnung.`,
    },
  },
  {
    id: 'wk-zv-gl-gleich',
    course: ZUG,
    name: 'Anderen Werkstoff nicht berücksichtigt',
    wrongFormula: T`\Delta l_B = \Delta l_A`,
    why: {
      detailed: T`Gleiche Last auf gleichen Querschnitt heißt gleiche Spannung, aber nicht gleiche Dehnung: Nach $\varepsilon = \frac{\sigma}{E}$ hängt die Dehnung vom E-Modul des Werkstoffs ab. Der andere Werkstoff muss in die Rechnung.`,
      short: T`Gleiche Spannung, aber andere Dehnung bei anderem $E$.`,
    },
  },
  {
    id: 'wk-zv-gl-ohne-wurzel',
    course: ZUG,
    name: 'Durchmesser wie den Querschnitt geändert',
    wrongFormula: T`d_B = d_A \cdot \frac{E_A}{E_B}`,
    why: {
      detailed: T`Den Faktor aus den E-Moduln braucht der Querschnitt. Der Querschnitt wächst aber mit dem Quadrat des Durchmessers: Der Durchmesser ändert sich nur um die Wurzel dieses Faktors.`,
      short: T`$S \sim d^2$: Der Durchmesser braucht die Wurzel.`,
    },
  },
  {
    id: 'wk-zv-gl-laenge',
    course: ZUG,
    name: 'Andere Länge vergessen',
    wrongFormula: T`\Delta l_B = \Delta l_A \cdot \frac{E_A}{E_B}\ \text{trotz}\ l_B \neq l_A`,
    why: {
      detailed: T`Die Verlängerung ist Dehnung mal Länge, $\Delta l = \varepsilon \cdot l$. Ist der zweite Stab länger oder kürzer, ändert sich die Verlängerung zusätzlich mit dem Verhältnis der Längen.`,
      short: T`$\Delta l = \varepsilon \cdot l$: Die Länge zählt mit.`,
    },
  },
  // ---------------------------------------------------------------- Nenn- und wahre Spannung
  {
    id: 'wk-zv-ws-s0',
    course: ZUG,
    name: 'Wahre Spannung mit dem Anfangsquerschnitt gerechnet',
    wrongFormula: T`\sigma_w = \frac{F}{S_0}`,
    why: {
      detailed: T`Mit $S_0$ erhält man die Nennspannung. Die wahre Spannung bezieht die Kraft auf den Querschnitt, den die Probe in diesem Augenblick hat; in der Einschnürung ist er deutlich kleiner als $S_0$.`,
      short: T`Wahre Spannung: Kraft durch den Querschnitt jetzt.`,
    },
  },
  {
    id: 'wk-zv-ws-vertauscht',
    course: ZUG,
    name: 'Nennspannung mit dem Querschnitt im Augenblick gerechnet',
    wrongFormula: T`\sigma = \frac{F}{S}`,
    why: {
      detailed: T`Die Nennspannung bezieht jede Kraft auf denselben Querschnitt $S_0$ vor dem Versuch. Den kleineren Querschnitt im Augenblick braucht nur die wahre Spannung.`,
      short: T`Nennspannung immer mit $S_0$.`,
    },
  },
  {
    id: 'wk-zv-ws-durchmesser',
    course: ZUG,
    name: 'Mit dem Verhältnis der Durchmesser statt der Querschnitte gerechnet',
    wrongFormula: T`\frac{\sigma_w}{\sigma} = \frac{d_0}{d}`,
    why: {
      detailed: T`Die Spannungen verhalten sich umgekehrt wie die Querschnitte, und ein Kreisquerschnitt wächst mit dem Quadrat des Durchmessers: $\frac{S_0}{S} = \left(\frac{d_0}{d}\right)^2$.`,
      short: T`Querschnitte verhalten sich wie die Quadrate der Durchmesser.`,
    },
  },
  {
    id: 'wk-zv-ws-prozent-bezug',
    course: ZUG,
    name: 'Abnahme des Querschnitts statt Zunahme der Spannung',
    wrongFormula: T`\frac{\sigma_w - \sigma}{\sigma_w}`,
    why: {
      detailed: T`Gefragt ist, um wie viel die wahre Spannung über der Nennspannung liegt, also bezogen auf die Nennspannung. Wer auf die wahre Spannung oder auf $S_0$ bezieht, erhält die Abnahme des Querschnitts; sie ist kleiner.`,
      short: T`Um wie viel höher: bezogen auf die Nennspannung.`,
    },
  },
  {
    id: 'wk-zv-ws-faktor',
    course: ZUG,
    name: 'Faktor statt Unterschied angegeben',
    wrongFormula: T`\frac{\sigma_w}{\sigma} \cdot 100\,\%`,
    why: {
      detailed: T`Das Verhältnis der beiden Spannungen ist ein Faktor. „Um wie viel Prozent höher“ fragt nach dem Unterschied: Faktor minus 1, dann mal $100\,\%$.`,
      short: T`Unterschied: Faktor minus 1.`,
    },
  },
  {
    id: 'wk-zv-ws-z-rest',
    course: ZUG,
    name: 'Brucheinschnürung als Restquerschnitt genommen',
    wrongFormula: T`S_u = S_0 \cdot Z`,
    why: {
      detailed: T`Die Brucheinschnürung $Z$ ist die Abnahme des Querschnitts in Prozent von $S_0$. Übrig bleibt der Rest: $S_u = S_0 \cdot (1 - Z)$.`,
      short: T`$Z$ ist die Abnahme; übrig bleibt $1 - Z$.`,
    },
  },
  {
    id: 'wk-zv-ws-z-durchmesser',
    course: ZUG,
    name: 'Brucheinschnürung auf den Durchmesser angewandt',
    wrongFormula: T`d_u = d_0 \cdot (1 - Z)`,
    why: {
      detailed: T`Die Brucheinschnürung bezieht sich auf den Querschnitt, nicht auf den Durchmesser. Nimmt man sie am Durchmesser ab, schrumpft die Fläche mit dem Quadrat und viel zu stark.`,
      short: T`$Z$ gilt für die Fläche, nicht für den Durchmesser.`,
    },
  },
  {
    id: 'wk-zv-ws-mal',
    course: ZUG,
    name: 'Mit dem Restanteil malgenommen statt geteilt',
    wrongFormula: T`\sigma_w = \sigma \cdot (1 - Z)`,
    why: {
      detailed: T`Ein kleinerer Querschnitt bei gleicher Kraft heißt eine größere Spannung. Mit $1 - Z$ malzunehmen macht sie kleiner; geteilt wird durch den Rest des Querschnitts.`,
      short: T`Kleinerer Querschnitt, größere Spannung: teilen.`,
    },
  },
]
