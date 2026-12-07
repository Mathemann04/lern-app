import {
  AUSDEHNUNG_KLASSEN,
  CU_AL_LEITER,
  CU_AL_SHARE,
  DICHTE_KLASSEN,
  HEAT_FROM,
  HEAT_TO,
  LEITUNG_ISOLATOR,
  LEITUNG_METALLE,
  W_MG_RATIO,
  WAERME_KLASSEN,
  kw,
  rhoElTex,
} from '../wk/bank/eigenschaftenShared.ts'
import type { Card } from './cards.ts'

// Lernkarten im Thema „Eigenschaften und Kennwerte“ (M5 Schritt 5a-1): die vier Gruppen, die mechanischen Begriffe und die vier
// physikalischen Größen mit dem Bild „Kennwert-Balken“; seit Schritt 5a-2 vier Karten zum Rechnen mit Beispielen der Engine. Wissenskarten wie in Chemie; alle Zahlen aus der Kennwerttabelle
// (wk/materials.ts über eigenschaftenShared.ts). Jeder Denkfehler des Themas steht auf einer Karte (Test in wk/eigenschaften.test.ts).

const T = String.raw
const TOPIC = 'wk-eigenschaften'
const tex = (s: string) => s.replace(',', '{,}')

export const WK_EIGENSCHAFTEN_CARDS: readonly Card[] = [
  {
    id: 'wk-ek-gruppen',
    topic: TOPIC,
    title: 'Vier Gruppen von Eigenschaften',
    level: 1,
    rules: [],
    formulas: [],
    memo: 'Jede Gruppe hat ihre Leitfrage. Fertigungstechnisch: Eignet sich der Werkstoff für ein Fertigungsverfahren? Chemisch-technologisch: Wie verhält er sich unter dem Einfluss der Umgebung? Mechanisch-technologisch: Wie verhält er sich unter äußerer Last? Physikalisch: Welche messbaren Stoffgrößen hat er?',
    note: T`Fertigungstechnisch: Gießbarkeit (die Schmelze füllt die Form), Zerspanbarkeit (Bohren, Fräsen mit guter Oberfläche), Umformbarkeit (fest bleibend in eine neue Form bringen, etwa Walzen oder Tiefziehen), Schweißbarkeit (fügen durch örtliches Aufschmelzen).
Chemisch-technologisch: Korrosions- und Oxidationsbeständigkeit, Löslichkeit. Beispiele: ein rostendes Stahlrohr neben einem aus Edelstahl, ein glühender Wolframdraht an Luft.
Mechanisch-technologisch: Festigkeit, Härte, Elastizität, Zähigkeit (eigene Karte).
Physikalisch: Dichte, Wärmeausdehnung, elektrische Leitfähigkeit, Wärmeleitfähigkeit (je eine Karte).
Falle: Die Umformbarkeit ist fertigungstechnisch, auch wenn dabei Kräfte wirken. Erst alle Eigenschaften zusammen entscheiden, ob ein Werkstoff für ein Bauteil passt.`,
    when: 'Wenn du eine Eigenschaft einordnen oder einen Werkstoff für ein Bauteil wählen sollst.',
    examples: [
      {
        chemTask: 'Zu welcher Gruppe gehören Umformbarkeit, Korrosionsbeständigkeit und Dichte?',
        lines: [
          { label: 'Umformbarkeit: fertigungstechnisch (Eignung für ein Fertigungsverfahren)' },
          { label: 'Korrosionsbeständigkeit: chemisch-technologisch (Einfluss der Umgebung)' },
          { label: 'Dichte: physikalisch (messbare Stoffgröße ohne Last)' },
        ],
      },
      {
        chemTask: 'Ein fester Werkstoff soll ein Geländer an der Küste werden. Reicht die Festigkeit?',
        lines: [
          { label: 'Last tragen: Festigkeit, mechanisch-technologisch' },
          { label: 'Salzige Luft: Korrosionsbeständigkeit, chemisch-technologisch' },
          { label: 'Erst beides zusammen entscheidet über die Eignung' },
        ],
      },
    ],
    errors: [
      'wk-mis-ek-gruppe-verwechselt',
      'wk-mis-ek-umformen-mechanisch',
      'wk-mis-ek-chemisch-physikalisch',
      'wk-mis-ek-physikalisch-mechanisch',
      'wk-mis-ek-umformen-schmelzen',
      'wk-mis-ek-verfahren-verwechselt',
      'wk-mis-ek-eine-eigenschaft',
    ],
  },
  {
    id: 'wk-ek-mechanisch',
    topic: TOPIC,
    title: 'Festigkeit, Härte, Elastizität, Zähigkeit',
    level: 1,
    rules: [],
    formulas: [],
    memo: 'Vier verschiedene Eigenschaften unter äußerer Last. Festigkeit: höchste Spannung vor dem Versagen. Härte: Widerstand gegen das Eindringen eines härteren Körpers. Elastizität: Die Verformung geht beim Entlasten ganz zurück. Zähigkeit: Energie, die bis zum Bruch durch bleibende Verformung aufgenommen wird.',
    note: T`Versagen heißt Bruch oder bleibende Verformung. Deshalb sind Streckgrenze $R_e$ und Zugfestigkeit $R_m$ beide Festigkeitswerte.
Härte zählt vor allem gegen Verschleiß. Zähigkeit schützt bei Stößen: Ein zäher Werkstoff verformt sich sichtbar, bevor er bricht; ein spröder bricht ohne Vorwarnung.
Steif (großer E-Modul) heißt nicht zäh: Keramik ist sehr steif und hart, aber spröde.
Härte und Zähigkeit lassen sich in einem Bauteil vereinen: Ein Zahnrad bekommt eine harte Randschicht gegen Verschleiß und behält einen zähen Kern gegen Stöße (Einhärtungstiefe).`,
    when: 'Wenn gefragt ist, worauf es bei einem Bauteil unter Last ankommt.',
    examples: [
      {
        chemTask: 'Was braucht ein Zahnrad, dessen Zähne verschleißen und das beim Anfahren Stöße bekommt?',
        lines: [
          { label: 'Gegen Verschleiß an der Oberfläche: Härte, also eine harte Randschicht' },
          { label: 'Gegen Stöße: Zähigkeit, also ein zäher Kern' },
        ],
      },
      {
        chemTask: 'Eine Büroklammer federt nach leichtem Biegen zurück, nach starkem bleibt sie krumm. Was zeigt das?',
        lines: [
          { label: 'Leicht gebogen: nur elastische Verformung, sie geht ganz zurück' },
          { label: 'Stark gebogen: dazu bleibende Verformung, nur der elastische Teil federt zurück' },
        ],
      },
    ],
    errors: [
      'wk-mis-ek-begriffe-mechanisch',
      'wk-mis-ek-haerte-festigkeit',
      'wk-mis-ek-zaehigkeit-haerte',
      'wk-mis-ek-steif-zaeh',
      'wk-mis-ek-festigkeit-bruch',
      'wk-mis-ek-hart-oder-zaeh',
      'wk-mis-ek-elastisch-bleibend',
      'wk-mis-ek-zaeh-elastisch',
      'wk-mis-ek-verschleiss-zaehigkeit',
    ],
  },
  {
    id: 'wk-ek-dichte',
    topic: TOPIC,
    title: 'Dichte',
    level: 1,
    figures: [DICHTE_KLASSEN],
    rules: [],
    formulas: [T`\rho = \frac{m}{V}`, T`\text{gleiches Volumen:}\ \frac{m_1}{m_2} = \frac{\rho_1}{\rho_2}`],
    memo: 'Die Dichte ist Masse durch Volumen, eine Eigenschaft des Stoffs, unabhängig von der Größe des Stücks. Reihenfolge der Metalle: Kupfer, Eisen, Titan, Aluminium, Magnesium. Was weniger dicht ist als Wasser, schwimmt.',
    note: T`Leichtmetalle liegen unter $5\,\mathrm{g/cm^3}$, auch Titan ($${kw('dichte', 'Ti')}\,\mathrm{g/cm^3}$). Technische Keramik liegt meist bei $3$ bis $4\,\mathrm{g/cm^3}$, Kunststoffe ungefähr bei Wasser: PE ($${kw('dichte', 'pe')}$) und PP ($${kw('dichte', 'pp')}$) schwimmen, PA ($${kw('dichte', 'pa')}$) und PVC ($${kw('dichte', 'pvc')}$) sinken. Auch Magnesium ($${kw('dichte', 'Mg')}$) ist dichter als Wasser.
Bei gleichem Volumen verhalten sich die Massen wie die Dichten: Ein Würfel aus Wolfram ist etwa ${W_MG_RATIO}-mal so schwer wie ein gleich großer aus Magnesium. „Wievielmal“ heißt teilen, nicht abziehen.
Eine Ersparnis bezieht sich auf den alten Werkstoff: $\frac{m_\text{alt} - m_\text{neu}}{m_\text{alt}}$. Wie fest ein Werkstoff ist, sagt die Dichte nicht.`,
    when: 'Wenn Massen verglichen werden, im Leichtbau und bei der Frage, was schwimmt.',
    examples: [
      {
        chemTask: 'Ein Bauteil aus Kupfer wird in gleicher Form aus Aluminium gefertigt. Um wie viel Prozent sinkt die Masse?',
        lines: [
          { label: 'Gleiches Volumen: Massen wie Dichten', latex: T`\frac{m_\text{Al}}{m_\text{Cu}} = \frac{${kw('dichte', 'Al')}}{${kw('dichte', 'Cu')}} \approx ${CU_AL_SHARE}\,\%` },
          { label: 'Ersparnis bezogen auf Kupfer', latex: T`100\,\% - ${CU_AL_SHARE}\,\% = ${100 - CU_AL_SHARE}\,\%` },
        ],
      },
      {
        chemTask: 'Kleine massive Teile aus PE, PVC und Aluminium kommen in Wasser. Was schwimmt?',
        lines: [
          { label: T`PE: $${kw('dichte', 'pe')}\,\mathrm{g/cm^3}$, leichter als Wasser, schwimmt` },
          { label: T`PVC: $${kw('dichte', 'pvc')}\,\mathrm{g/cm^3}$, sinkt` },
          { label: T`Aluminium: $${kw('dichte', 'Al')}\,\mathrm{g/cm^3}$, sinkt, obwohl Leichtmetall` },
        ],
      },
    ],
    errors: [
      'wk-mis-ek-kunststoff-schwimmt',
      'wk-mis-ek-leichtmetall-schwimmt',
      'wk-mis-ek-titan-schwer',
      'wk-mis-ek-masse-kehrwert',
      'wk-mis-ek-differenz-verhaeltnis',
      'wk-mis-ek-dichte-groesse',
      'wk-mis-ek-keramik-schwer',
      'wk-mis-ek-reihe-dichte',
      'wk-mis-ek-dichte-festigkeit',
      'wk-mis-ek-bezug-neu',
      'wk-mis-ek-anteil-statt-ersparnis',
      'wk-mis-ek-faktor-aenderung',
    ],
  },
  {
    id: 'wk-ek-ausdehnung',
    topic: TOPIC,
    title: 'Wärmeausdehnung',
    level: 1,
    figures: [AUSDEHNUNG_KLASSEN],
    rules: [],
    formulas: [T`\Delta l = l_0\,\alpha\,\Delta T`, T`\Delta T = T_\text{nachher} - T_\text{vorher}`],
    memo: 'Beim Erwärmen schwingen die Atome stärker und brauchen mehr Abstand; das Teil wird länger, beim Abkühlen kürzer. Reihenfolge der Metalle: Magnesium, Aluminium, Kupfer, Eisen, Titan. Kunststoff dehnt sich etwa zehnmal so stark wie Metall, Keramik meist am wenigsten, Invar fast gar nicht.',
    note: T`Die Verlängerung wächst mit der Anfangslänge $l_0$ und mit dem Ausdehnungskoeffizienten $\alpha$. Die Atome selbst werden nicht größer.
$\Delta T$ ist ein Unterschied: in Kelvin und Grad Celsius gleich groß, beim Erwärmen positiv. Von $${HEAT_FROM}\,^\circ\mathrm{C}$ auf $${HEAT_TO}\,^\circ\mathrm{C}$ ist $\Delta T = ${HEAT_TO - HEAT_FROM}\,\mathrm{K}$.
Mit der Dichte hat die Reihenfolge nichts zu tun: Magnesium ist das leichteste dieser Metalle und dehnt sich am stärksten.
Alltag: Freileitungen hängen im Sommer tiefer durch, Gleise können sich an heißen Tagen verbiegen (Ergänzung: Lange Brücken brauchen Fugen, und eine Bohrung wächst beim Erwärmen mit, als wäre sie mit dem Werkstoff der Platte gefüllt).`,
    when: 'Wenn sich die Temperatur eines Bauteils ändert, besonders bei langen Teilen oder verschiedenen Werkstoffen zusammen.',
    examples: [
      {
        chemTask: T`Zwei gleich lange Stäbe aus Aluminium und Eisen werden gleich stark erwärmt. Welcher wird länger?`,
        lines: [
          { label: T`Aluminium: $\alpha = ${kw('ausdehnung', 'Al')} \cdot 10^{-6}/\mathrm{K}$` },
          { label: T`Eisen: $\alpha = ${kw('ausdehnung', 'Fe')} \cdot 10^{-6}/\mathrm{K}$` },
          { label: T`Bei gleichem $l_0$ und $\Delta T$ verlängert sich der Aluminiumstab etwa doppelt so viel` },
        ],
      },
      {
        chemTask: 'Wann hängt eine Freileitung am tiefsten durch?',
        lines: [
          { label: 'Bei Hitze wird der Draht länger, die Masten bleiben, wo sie sind' },
          { label: 'Also hängt er an heißen Tagen am tiefsten durch' },
        ],
      },
    ],
    errors: [
      'wk-mis-ek-atome-wachsen',
      'wk-mis-ek-kunststoff-wenig',
      'wk-mis-ek-keramik-viel',
      'wk-mis-ek-reihe-ausdehnung',
      'wk-mis-ek-dicht-dehnt',
      'wk-mis-ek-kalt-dehnt',
      'wk-mis-ek-durchhang-winter',
      'wk-mis-ek-laenge-egal',
      'wk-mis-ek-kelvin-plus',
      'wk-mis-ek-vorzeichen',
      'wk-mis-ek-bohrung-kleiner',
    ],
  },
  {
    id: 'wk-ek-elektrisch',
    topic: TOPIC,
    title: 'Elektrische Leitfähigkeit',
    level: 1,
    figures: [LEITUNG_METALLE, LEITUNG_ISOLATOR],
    rules: [],
    formulas: [T`\kappa = \frac{1}{\rho_\text{el}}`, T`R = \rho_\text{el}\,\frac{l}{A}`, T`1\,\Omega\,\mathrm{mm^2/m} = 10^{-6}\,\Omega\,\mathrm{m}`],
    memo: 'In Metallen tragen freie Elektronen den Strom; die Atomrümpfe bleiben an ihren Plätzen. Reihenfolge: Kupfer, Aluminium, Magnesium, Eisen, Titan. Keramik und Kunststoff leiten um viele Zehnerpotenzen schlechter: Sie sind Isolatoren.',
    note: T`Die Leitfähigkeit $\kappa$ ist der Kehrwert des spezifischen Widerstands $\rho_\text{el}$: kleiner Widerstand, gute Leitung. Gleicher Buchstabe wie die Dichte, aber eine ganz andere Größe; achte auf die Einheit.
Der Widerstand eines Drahts wächst mit der Länge $l$ und sinkt mit dem Querschnitt $A$. Die Dichte sagt nichts über das Leiten.
Leiterwechsel: Aluminium leitet schlechter als Kupfer und braucht für denselben Widerstand etwa den ${CU_AL_LEITER.area}-fachen Querschnitt. Weil es viel weniger dicht ist, wird die Leitung trotzdem nur etwa halb so schwer; darum sind Freileitungen aus Aluminium.`,
    when: 'Wenn ein Leiter gewählt, ein Widerstand verglichen oder eine Leitung umgestellt wird.',
    examples: [
      {
        chemTask: 'Wie groß muss der Querschnitt einer Aluminiumleitung sein, die eine Kupferleitung gleicher Länge mit gleichem Widerstand ersetzt?',
        lines: [
          { label: 'Gleicher Widerstand, gleiche Länge', latex: T`\frac{\rho_\text{Al}}{A_\text{Al}} = \frac{\rho_\text{Cu}}{A_\text{Cu}}` },
          { label: 'Verhältnis der Querschnitte', latex: T`\frac{A_\text{Al}}{A_\text{Cu}} = \frac{${rhoElTex('Al')}}{${rhoElTex('Cu')}} \approx ${tex(CU_AL_LEITER.area)}` },
        ],
      },
      {
        chemTask: 'Warum hat ein Schraubendreher für Elektriker einen Griff aus Kunststoff?',
        lines: [
          { label: 'Kunststoff hat kaum freie Elektronen' },
          { label: 'Er leitet um viele Zehnerpotenzen schlechter als Metall und schützt vor einem Stromschlag' },
        ],
      },
    ],
    errors: [
      'wk-mis-ek-atomruempfe-wandern',
      'wk-mis-ek-reihe-leitfaehigkeit',
      'wk-mis-ek-widerstand-leitet',
      'wk-mis-ek-schwer-leitet',
      'wk-mis-ek-isolator-etwas',
      'wk-mis-ek-rho-verwechselt',
      'wk-mis-ek-dick-widerstand',
      'wk-mis-ek-lang-widerstand',
      'wk-mis-ek-al-weniger-querschnitt',
      'wk-mis-ek-querschnitt-vergessen',
      'wk-mis-ek-mm2-umrechnen',
    ],
  },
  {
    id: 'wk-ek-waerme',
    topic: TOPIC,
    title: 'Wärmeleitfähigkeit',
    level: 1,
    figures: [WAERME_KLASSEN],
    rules: [],
    formulas: [T`Q = \lambda\,A\,\frac{\Delta T}{\Delta x}\,t`, T`\lambda = L\,\kappa\,T`],
    memo: 'Bei Metallen tragen die freien Elektronen auch einen großen Teil der Wärme: Wer Strom gut leitet, leitet auch Wärme gut, mit derselben Reihenfolge Kupfer, Aluminium, Magnesium, Eisen, Titan. Glas, Holz und Kunststoff leiten Wärme sehr schlecht.',
    note: T`Legierungen leiten Wärme viel schlechter als reine Metalle: Edelstahl (etwa $${kw('waerme', 'edelstahl')}\,\mathrm{W/(m\,K)}$) leitet nicht einmal ein Fünftel so gut wie Eisen ($${kw('waerme', 'Fe')}$).
Durch eine Wand fließt umso mehr Wärme, je besser der Stoff leitet, je größer Fläche und Temperaturunterschied und je dünner die Wand ist.
Wiedemann-Franz $\lambda = L\,\kappa\,T$ gilt nur für Metalle, gut für reine wie Kupfer und Aluminium. $T$ ist hier die Temperatur selbst, in Kelvin.
Ein Eiswürfel schmilzt auf Aluminium schneller als auf Holz, weil Aluminium die Wärme schneller nachliefert (Ergänzung: Aus demselben Grund fühlt sich Metall kälter an als Holz gleicher Temperatur).`,
    when: 'Wenn Wärme schnell weitergegeben oder zurückgehalten werden soll: Topfboden, Griff, Wand, Kühlkörper.',
    examples: [
      {
        chemTask: 'Warum hat ein Topf einen Boden mit Kupfer oder Aluminium, aber Griffe aus Kunststoff?',
        lines: [
          { label: T`Kupfer ($${kw('waerme', 'Cu')}$) und Aluminium ($${kw('waerme', 'Al')}\,\mathrm{W/(m\,K)}$) geben die Wärme schnell weiter` },
          { label: T`Kunststoff (etwa $${kw('waerme', 'pe')}\,\mathrm{W/(m\,K)}$) hält die Griffe kühl` },
        ],
      },
      {
        chemTask: 'Eine Wand wird doppelt so dick gebaut. Was passiert mit dem Wärmestrom?',
        lines: [
          { label: 'Die Dicke steht im Nenner', latex: T`Q = \lambda\,A\,\frac{\Delta T}{\Delta x}\,t` },
          { label: 'Doppelte Dicke, halber Wärmestrom' },
        ],
      },
    ],
    errors: [
      'wk-mis-ek-elektrisch-gegen-waerme',
      'wk-mis-ek-reihe-waerme',
      'wk-mis-ek-edelstahl-eisen',
      'wk-mis-ek-isolator-waerme',
      'wk-mis-ek-metall-kaelter',
      'wk-mis-ek-dicke-wand',
      'wk-mis-ek-temperatur-statt-differenz',
      'wk-mis-ek-wf-alle',
      'wk-mis-ek-wf-celsius',
      'wk-mis-ek-wf-differenz',
      'wk-mis-ek-kelvin-minus',
    ],
  },
  // ---------------------------------------------------------------- Rechnen (Schritt 5a-2): Beispiele rechnet die Engine
  {
    id: 'wk-ek-rechnen-dichte',
    topic: TOPIC,
    title: 'Rechnen: Masse, Leichtbau, Schwimmen',
    level: 1,
    figures: ['wk-kw:dichte,Fe,Zn,Ti,Al,Mg,pa,pe,wasser'],
    rules: [],
    formulas: [
      T`m = \rho \cdot V`,
      T`\text{gleiches Volumen:}\ m_\text{neu} = m_\text{alt} \cdot \frac{\rho_\text{neu}}{\rho_\text{alt}}`,
      T`\text{Ersparnis} = \frac{m_\text{alt} - m_\text{neu}}{m_\text{alt}} \cdot 100\,\%`,
      T`\rho_\text{max} = \rho_\text{alt} \cdot (1 - \text{Ersparnis})`,
    ],
    memo: T`Masse ist Dichte mal Volumen. Bleibt die Form gleich, ändert sich die Masse im Verhältnis der Dichten, und die Ersparnis ist dieselbe wie bei den Dichten. Was weniger dicht ist als Wasser (knapp $1\,\mathrm{g/cm^3}$), schwimmt.`,
    note: T`Einheiten passend wählen: Mit $\rho$ in $\mathrm{g/cm^3}$ und $V$ in $\mathrm{cm^3}$ kommt Gramm heraus, mit $V$ in $\mathrm{dm^3}$ Kilogramm, denn $1\,\mathrm{g/cm^3} = 1\,\mathrm{kg/dm^3} = 1000\,\mathrm{kg/m^3}$.
Eine Ersparnis bezieht sich immer auf das alte Teil; was übrig bleibt ($\frac{m_\text{neu}}{m_\text{alt}}$), ist nicht die Ersparnis.
Rückwärts: Soll ein Teil mindestens $x\,\%$ leichter werden, darf der neue Werkstoff höchstens $(100\,\% - x)$ der alten Dichte haben. Leichter allein reicht nicht.
Unbekannter Werkstoff: Dichte $\rho = \frac{m}{V}$ ausrechnen und mit der Tabelle und mit Wasser vergleichen.`,
    when: 'Wenn ein Teil aus einem anderen Werkstoff gefertigt werden soll, Massen gleich großer Teile verglichen werden oder gefragt ist, ob etwas schwimmt.',
    examples: [
      { wk: { course: TOPIC, kind: 'ek-masse', level: 2, seed: 1, sub: 'dm3' } },
      { wk: { course: TOPIC, kind: 'ek-schwimmt', level: 2, seed: 2 } },
      { wk: { course: TOPIC, kind: 'ek-ziel', level: 3, seed: 3 } },
    ],
    errors: [
      'wk-ek-masse-kehrwert',
      'wk-ek-masse-dichte-durch-volumen',
      'wk-ek-volumen-einheit',
      'wk-ek-ersparnis-bezug-neu',
      'wk-ek-ersparnis-anteil',
      'wk-ek-ersparnis-faktor',
      'wk-ek-dichteverhaeltnis-kehrwert',
      'wk-ek-nur-volumen',
      'wk-ek-dichte-differenz',
      'wk-ek-ziel-grenze',
      'wk-ek-dichte-kehrwert',
      'wk-ek-dichte-produkt',
      'wk-ek-schwimmt-richtung',
    ],
  },
  {
    id: 'wk-ek-rechnen-ausdehnung',
    topic: TOPIC,
    title: 'Rechnen: Wärmeausdehnung',
    level: 1,
    figures: ['wk-stab:Al,l15000,t8,t45,t-12,werte', 'wk-stab:Cu,l9000,t15,t?,s6,werte'],
    rules: [],
    formulas: [T`\Delta l = l_0 \cdot \alpha \cdot \Delta T`, T`\Delta T = \vartheta_1 - \vartheta_0`, T`l_1 = l_0 + \Delta l`, T`\Delta T = \frac{s}{l_0 \cdot \alpha}`],
    memo: T`Die Längenänderung ist Anfangslänge mal Ausdehnungskoeffizient mal Temperaturänderung. $\alpha$ steht in der Tabelle in $10^{-6}/\mathrm{K}$: Die Zehnerpotenz gehört dazu. Erwärmen gibt ein Plus, Abkühlen ein Minus.`,
    note: T`$\Delta T$ ist neu minus alt und in Kelvin und Grad Celsius gleich groß; die $273{,}15$ kommen hier nie vor.
$\Delta l$ hat die Einheit von $l_0$: Am sichersten $l_0$ in Millimeter einsetzen, dann kommt $\Delta l$ in Millimeter heraus. Für die neue Länge in Meter $\Delta l$ zurückrechnen und zu $l_0$ zählen.
Sommer und Winter: Der Unterschied der beiden Längen ist $\Delta l_\text{S} - \Delta l_\text{W}$; weil $\Delta l_\text{W}$ negativ ist, werden die Beträge addiert. So viel Platz braucht eine Fuge mindestens.
Rückwärts: Das Teil berührt eine Wand im Abstand $s$, wenn $\Delta l = s$. Daraus $\Delta T$, dann die Temperatur $\vartheta_0 + \Delta T$.
Unlegierten Stahl rechnet man mit dem Wert von Eisen; Edelstahl und Invar haben eigene Werte.`,
    when: 'Wenn ein Bauteil wärmer oder kälter wird und seine neue Länge, eine Fuge oder ein Spiel gesucht ist.',
    examples: [
      { wk: { course: TOPIC, kind: 'ek-ausdehnung', level: 2, seed: 1 } },
      { wk: { course: TOPIC, kind: 'ek-ausdehnung', level: 3, seed: 2, sub: 'spanne' } },
      { wk: { course: TOPIC, kind: 'ek-ausdehnung', level: 3, seed: 3, sub: 'rueck' } },
    ],
    errors: [
      'wk-ek-dl-ohne-potenz',
      'wk-ek-dl-temperatur',
      'wk-ek-dl-kelvin',
      'wk-ek-dl-meter',
      'wk-ek-dl-nur-aenderung',
      'wk-ek-dl-vorzeichen',
      'wk-ek-dl-spanne-vorzeichen',
      'wk-ek-dl-spanne-halb',
      'wk-ek-dl-rueck-temperatur',
      'wk-ek-dl-umgestellt',
    ],
  },
  {
    id: 'wk-ek-rechnen-leiter',
    topic: TOPIC,
    title: 'Rechnen: Widerstand und Leiterwechsel',
    level: 1,
    figures: ['wk-leiter:Cu,l50,d1.5,r?,werte', 'wk-leiter:Cu.Al,a10,werte'],
    rules: [],
    formulas: [
      T`R = \rho_\text{el} \cdot \frac{l}{A}`,
      T`A = \frac{\pi}{4} \cdot d^2`,
      T`\text{gleiches } l \text{ und } R:\ A_\text{neu} = A_\text{alt} \cdot \frac{\rho_{\text{el},\text{neu}}}{\rho_{\text{el},\text{alt}}}`,
      T`m = \rho \cdot A \cdot l`,
    ],
    memo: T`Ein Leiter hat mehr Widerstand, je länger er ist und je schlechter sein Werkstoff leitet, und weniger, je dicker er ist. Mit $\rho_\text{el}$ in $\Omega\,\mathrm{mm^2/m}$ gehört $l$ in Meter und $A$ in $\mathrm{mm^2}$.`,
    note: T`Den Querschnitt eines runden Drahts gibt der Durchmesser: $A = \frac{\pi}{4} \cdot d^2$, nicht $\pi d^2$ und nicht der Umfang $\pi d$.
Rückwärts nach $A$ umstellen: $A = \frac{\rho_\text{el} \cdot l}{R}$.
Leiterwechsel in zwei Stufen: Erst der neue Querschnitt (schlechter leitend heißt dicker), dann die Masse mit der Dichte. Aluminium leitet schlechter als Kupfer, der Leiter wird dicker und trotzdem viel leichter: darum Freileitungen aus Aluminium.
Die Dichte $\rho$ und der spezifische Widerstand $\rho_\text{el}$ heißen beide $\rho$; für $R$ zählt nur $\rho_\text{el}$.`,
    when: 'Wenn der Widerstand eines Leiters, sein Querschnitt oder ein Wechsel des Leiterwerkstoffs gefragt ist.',
    examples: [
      { wk: { course: TOPIC, kind: 'ek-widerstand', level: 2, seed: 1, sub: 'durchmesser' } },
      { wk: { course: TOPIC, kind: 'ek-widerstand', level: 2, seed: 2, sub: 'querschnitt' } },
      { wk: { course: TOPIC, kind: 'ek-leiter', level: 3, seed: 3 } },
    ],
    errors: [
      'wk-ek-r-kehrwert',
      'wk-ek-r-produkt',
      'wk-ek-r-vertauscht',
      'wk-ek-r-dichte',
      'wk-ek-r-einheit',
      'wk-ek-r-umgestellt',
      'wk-ek-kreis-durchmesser',
      'wk-ek-kreis-umfang',
      'wk-ek-leiter-umgedreht',
      'wk-ek-leiter-dichte',
      'wk-ek-leiter-gleich',
      'wk-ek-leiter-faktor',
      'wk-ek-leiter-nur-dichte',
      'wk-ek-ersparnis-bezug-neu',
    ],
  },
  {
    id: 'wk-ek-rechnen-waerme',
    topic: TOPIC,
    title: 'Rechnen: Wärmestrom und Wiedemann-Franz',
    level: 1,
    figures: ['wk-wand:holz,x40,i18,o-4,a2,q?,werte', 'wk-wand:holz.glas,x30,i20,o-5,werte'],
    rules: [],
    formulas: [
      T`\frac{Q}{t} = \lambda \cdot A \cdot \frac{\Delta T}{\Delta x}`,
      T`Q = \frac{Q}{t} \cdot t`,
      T`\text{gleich viel Wärme:}\ \Delta x_2 = \Delta x_1 \cdot \frac{\lambda_2}{\lambda_1}`,
      T`\lambda = L \cdot \kappa \cdot T, \quad \kappa = \frac{1}{\rho_\text{el}}`,
    ],
    memo: T`Durch eine Wand fließt umso mehr Wärme, je besser der Werkstoff leitet, je größer die Fläche und der Temperaturunterschied und je dünner die Wand. Alles in Grundeinheiten: Dicke in Meter, Zeit in Sekunden, dann kommt Watt bzw. Joule heraus.`,
    note: T`$\Delta T$ ist der Unterschied zwischen beiden Seiten, ohne Vorzeichen: Wärme fließt von warm nach kalt. Ein Watt ist ein Joule je Sekunde.
Rückwärts nach der Dicke: $\Delta x = \frac{\lambda \cdot A \cdot \Delta T}{Q/t}$, Ergebnis in Meter.
Zwei Wände, die gleich viel Wärme durchlassen: $\frac{\lambda}{\Delta x}$ ist gleich. Leitet ein Werkstoff besser, muss seine Wand dicker sein.
Wiedemann-Franz: Bei reinen Metallen tragen die freien Elektronen Strom und Wärme. $\rho_\text{el}$ erst in $\Omega\,\mathrm{m}$ umrechnen ($1\,\Omega\,\mathrm{mm^2/m} = 10^{-6}\,\Omega\,\mathrm{m}$), $T$ in Kelvin, $L = 2{,}44 \cdot 10^{-8}\,\mathrm{V^2/K^2}$. Das Ergebnis stimmt nur ungefähr mit der Tabelle überein.`,
    when: 'Wenn Wärme durch eine Wand geht, eine Dämmung bemessen wird oder Wärme- und elektrische Leitfähigkeit eines Metalls verknüpft werden.',
    examples: [
      { wk: { course: TOPIC, kind: 'ek-wand', level: 2, seed: 1 } },
      { wk: { course: TOPIC, kind: 'ek-wand', level: 3, seed: 2, sub: 'vergleich' } },
      { wk: { course: TOPIC, kind: 'ek-wiedemann', level: 3, seed: 3, sub: 'vor' } },
    ],
    errors: [
      'wk-ek-wand-dicke-zaehler',
      'wk-ek-wand-temperatur',
      'wk-ek-wand-zeit-vergessen',
      'wk-ek-wand-dicke-einheit',
      'wk-ek-wand-vorzeichen',
      'wk-ek-wand-zeit-einheit',
      'wk-ek-wand-kilo',
      'wk-ek-wand-kehrwert',
      'wk-ek-wand-verhaeltnis',
      'wk-ek-wand-gleich',
      'wk-ek-wand-differenz',
      'wk-ek-wf-einheit',
      'wk-ek-wf-kehrwert',
      'wk-ek-wf-celsius',
      'wk-ek-wf-geteilt',
      'wk-ek-wf-umgestellt',
    ],
  },
]
