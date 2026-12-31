import { FORMING, HEATS, HEAT_FEATURES, ROLLINGS, STRESSES, processLine } from '../kon/formingKinds.ts'
import { diameterFor, flowAfter, formMetal, idealWork, meanFlow, neededWork, sizeAfter, stagesFor, strain, stretch, sumStrain, volume } from '../kon/forming.ts'
import { numberTex, phiNumber } from '../kon/format.ts'
import { TERMS, TEXTURE_KINDS } from '../kon/texture.ts'
import { crownId, cupId, dislocationId, fibreId, flowId, grainId, rollingPlayId, texturePlayId, upsetPlayId } from '../kon/umFigures.ts'
import { DIN_TREE_ID } from '../kon/dinFigures.ts'
import { type Rational, ratToNumber } from '../rational.ts'
import type { Card } from './cards.ts'

// Lernkarten „Grundlagen der Umformtechnik“ (M15 Schritt 8). Umformgrade, Maße, Fließspannungen und Arbeiten rechnet die Engine (kon/forming.ts);
// alle Zahlen sind erfunden (dieselben wie in kon/errorRulesUmform.ts).

const TOPIC = 'kon-umformgrundlagen'
const T = String.raw
const num = (x: Rational | number, digits = 2) => numberTex(typeof x === 'number' ? x : ratToNumber(x), digits)

// Zylinder ⌀ 30, von 40 auf 25 mm
const [D, H0, H1, ETA] = [30, 40, 25, 0.65]
const phi = strain(H0, H1)
const vol = volume(D, H0)
const d1 = diameterFor(vol, H1)
const [K0, K1] = [400, 600]
const kfm = meanFlow(K0, K1)
const ideal = idealWork(vol, kfm, phi)
const work = neededWork(ideal, ETA)

// zwei Stufen: 60 → 45 → 30 mm
const [S0, S1, S2] = [60, 45, 30]
const [f1, f2] = [strain(S0, S1), strain(S1, S2)]
const total = sumStrain(f1, f2)
const MAX = 0.3
const need = stagesFor(total, MAX)

// Walzen: 4 → 3 mm, Breite bleibt; Draht 4 → 3 mm
const roll = strain(4, 3)
// das Verhältnis der Querschnitte ist das der Quadrate (gerundete Flächen ergäben einen anderen letzten Platz)
const wire = strain(3 ** 2, 4 ** 2)

const steel = formMetal('stahl')!
const steelEnd = flowAfter(steel, 0.5)
const feature = (id: string) => HEAT_FEATURES.find((x) => x.id === id)!
const process = (id: string) => FORMING.find((p) => p.id === id)!
const stress = (id: string) => STRESSES.find((s) => s.id === process(id).stress)!.name

export const KON_UMFORM_CARDS: readonly Card[] = [
  {
    id: 'kon-umform-einteilung',
    topic: TOPIC,
    title: 'Umformverfahren einteilen',
    level: 1,
    figures: [DIN_TREE_ID],
    rules: [],
    formulas: [],
    memo: 'Eingeteilt wird nach der Spannung, die überwiegt: Druck, Zug und Druck zugleich, Zug, Biegung, Schub. In der Werkstatt unterscheidet man dazu Massiv- und Blechumformung.',
    note: 'Gegenüber dem Spanen entsteht kaum Abfall, es geht schnell, die Fasern bleiben ganz, und das Teil wird fester. Dafür sind die Werkzeuge teuer. Umformen lohnt sich deshalb vor allem in Serie.',
    examples: [
      { chemTask: 'Warum ist Tiefziehen kein reiner Zug?', lines: [{ label: process('tiefziehen').does }, { label: `Es überwiegt: ${stress('tiefziehen')}` }] },
      { chemTask: 'Fließpressen: Welche Spannung, massiv oder Blech?', lines: [{ label: process('fliesspressen').does }, { label: `Es überwiegt: ${stress('fliesspressen')}. Der Rohling ist ein kompaktes Stück, also Massivumformung` }] },
      { chemTask: 'Und Verdrehen?', lines: [{ label: processLine(process('verdrehen')) }, { label: `Es überwiegt: ${stress('verdrehen')}` }] },
    ],
    errors: ['kon-mis-um-spannung', 'kon-mis-um-ziehen', 'kon-mis-um-massiv', 'kon-mis-um-serie'],
  },
  {
    id: 'kon-kalt-warm',
    topic: TOPIC,
    title: 'Kalt oder warm umformen',
    level: 1,
    figures: [],
    rules: [],
    formulas: [],
    memo: 'Kalt (Raumtemperatur): viel Kraft, das Teil wird fester, Maße und Oberfläche werden gut. Warm (vorgewärmt): wenig Kraft, große Formänderung, aber Zunder und Schwindung.',
    note: 'Genau genommen liegt die Grenze bei der Temperatur, ab der sich im Werkstoff von selbst neue Körner bilden (Rekristallisation). Bei Stahl passt die einfache Regel: aus dem Ofen heißt warm.',
    examples: [
      { chemTask: 'Kleine Schrauben in Millionen Stück: kalt oder warm?', lines: [{ label: `${HEATS.kalt.name}: ${feature('fester').text}, und ${feature('genau').text.charAt(0).toLowerCase()}${feature('genau').text.slice(1)}` }, { label: `Preis dafür: ${feature('kraft').text}` }] },
      { chemTask: 'Ein dicker Stahlblock soll eine dünne Platte werden', lines: [{ label: `${HEATS.warm.name}: ${feature('gross').text}` }, { label: `Preis dafür: ${feature('zunder').text}` }] },
    ],
    errors: ['kon-mis-um-gekuehlt', 'kon-mis-um-genau', 'kon-mis-um-kraft', 'kon-mis-um-wahl'],
  },
  {
    id: 'kon-walzarten',
    topic: TOPIC,
    title: 'Drei Walzarten',
    level: 1,
    figures: [...ROLLINGS.map((r) => rollingPlayId(r.id)), crownId('zylinder'), crownId('ballig')],
    rules: [],
    formulas: [],
    memo: 'Es zählt, wie sich das Werkstück bewegt. Längs: Es läuft gerade durch. Quer: Es dreht sich an seinem Platz. Schräg: Es dreht sich und wandert weiter.',
    note: 'Soll das Werkstück durchlaufen, drehen sich die beiden Walzen gegeneinander. Soll es sich zwischen zwei Walzen drehen, laufen beide im selben Drehsinn. Lange Walzen biegen sich unter der Kraft des Bands durch, deshalb schleift man sie in der Mitte etwas dicker (ballig).',
    examples: [
      ...ROLLINGS.map((r) => ({ chemTask: `${r.products[0].name.charAt(0).toUpperCase()}${r.products[0].name.slice(1)}: Welche Walzart?`, lines: [{ label: r.products[0].why }, { label: r.name }] })),
      { chemTask: 'Warum wird ein Band ohne ballige Walzen in der Mitte dicker?', lines: [{ label: 'Das Band drückt die Walzen auseinander' }, { label: 'Gelagert sind sie nur an den Enden, also weichen sie in der Mitte aus' }] },
    ],
    errors: ['kon-mis-um-quer', 'kon-mis-um-schraeg', 'kon-mis-um-drehsinn', 'kon-mis-um-ballig'],
  },
  {
    id: 'kon-faserverlauf',
    topic: TOPIC,
    title: 'Gewalzt gegen geschnitten',
    level: 2,
    figures: [fibreId('gewalzt'), fibreId('geschnitten')],
    rules: [],
    formulas: [],
    memo: 'Umformen lenkt die Fasern des Werkstoffs um, Schneiden trennt sie durch. Ein gewalztes Gewinde hat durchlaufende Fasern und einen glatten, verfestigten Grund.',
    note: 'Risse beginnen bei wechselnder Belastung am Grund des Gewindes. Deshalb hält dort eine gewalzte Schraube länger.',
    examples: [
      { chemTask: 'Woran erkennt man im Schnitt ein geschnittenes Gewinde?', lines: [{ label: 'Die Linien der Fasern sind gerade' }, { label: 'Sie enden an den Flanken, weil dort Werkstoff weggenommen wurde' }] },
      { chemTask: 'Radschrauben walzt man, statt sie zu schneiden. Warum?', lines: [{ label: 'Sie werden ständig wechselnd belastet' }, { label: 'Glatter, verfestigter Grund und durchlaufende Fasern: Risse entstehen dort schwerer' }] },
    ],
    errors: ['kon-mis-um-faser'],
  },
  {
    id: 'kon-anisotropie',
    topic: TOPIC,
    title: 'Anisotropie, Quasi-Isotropie, Textur',
    level: 1,
    figures: (['einkristall', 'regellos', 'gitter'] as const).map((id) => grainId(id)),
    rules: [],
    formulas: [],
    memo: `Anisotropie: ${TERMS.anisotropie.means}. Quasi-Isotropie: Viele regellose Körner gleichen sich nach außen aus. Textur: Die Körner sind ausgerichtet, die Richtung zählt wieder.`,
    note: 'Jedes einzelne Korn ist für sich ein kleiner Einkristall und damit richtungsabhängig. Quasi heißt „gleichsam“: Nur das Teil als Ganzes verhält sich in jeder Richtung gleich.',
    examples: (['anisotropie', 'quasi', 'textur'] as const).map((id) => ({ chemTask: `Wo findet man ${TERMS[id].name}?`, lines: [{ label: `${TERMS[id].where.charAt(0).toUpperCase()}${TERMS[id].where.slice(1)}` }, { label: TERMS[id].means }] })),
    errors: ['kon-mis-um-korn', 'kon-mis-um-einkristall', 'kon-mis-um-regellos'],
  },
  {
    id: 'kon-textur',
    topic: TOPIC,
    title: 'Zwei Arten der Textur und ihre Folge',
    level: 2,
    figures: [texturePlayId(), grainId('gestreckt'), cupId('zipfel')],
    rules: [],
    formulas: [],
    memo: `${TEXTURE_KINDS.kristall.name}: durch ${TEXTURE_KINDS.kristall.cause}. ${TEXTURE_KINDS.gefuege.name}: durch ${TEXTURE_KINDS.gefuege.cause}, zum Beispiel gestreckte Körner.`,
    note: 'Textur entsteht beim Umformen, zum Beispiel beim Walzen. Beim Tiefziehen gibt solches Blech nicht in jeder Richtung gleich nach, und der Rand des Napfs wird wellig. Diese Wellen heißen Zipfel.',
    examples: [
      { chemTask: 'Die Körner sind rund, trotzdem zählt die Richtung. Welche Art?', lines: [{ label: 'An der Form der Körner kann es nicht liegen' }, { label: `Also ${TEXTURE_KINDS.kristall.name}: Die Gitter liegen fast alle gleich` }] },
      { chemTask: 'Ein Napf hat vier Wellen am Rand. Was hilft?', lines: [{ label: 'Ursache: Textur vom Walzen' }, { label: 'Eine Sorte mit schwächerer Textur nehmen oder vorher rekristallisierend glühen' }] },
    ],
    errors: ['kon-mis-um-texturart', 'kon-mis-um-textur-fest', 'kon-mis-um-herkunft', 'kon-mis-um-oberflaeche', 'kon-mis-um-zipfel'],
  },
  {
    id: 'kon-verfestigung',
    topic: TOPIC,
    title: 'Versetzungen und Verfestigung',
    level: 2,
    figures: [dislocationId('wenig'), dislocationId('viel')],
    rules: [],
    formulas: [],
    memo: 'Metall verformt sich bleibend, indem Versetzungen durch das Kristallgitter wandern. Beim Kaltumformen kommen immer neue dazu. Sie behindern sich, und der Werkstoff wird fester.',
    note: 'Eine Versetzung ist ein Baufehler im Gitter: eine Atomreihe, die mitten im Kristall endet. Fester heißt auch: Der Werkstoff lässt sich danach schlechter weiter verformen. Glühen macht ihn wieder weich, weil sich neue Körner mit wenigen Versetzungen bilden.',
    examples: [
      { chemTask: 'Eine Büroklammer lässt sich an der Biegestelle immer schwerer biegen. Warum?', lines: [{ label: 'Bei jedem Biegen entstehen neue Versetzungen' }, { label: 'Sie stehen sich im Weg, das Gleiten braucht mehr Kraft' }] },
      { chemTask: 'Warum glüht man zwischen zwei kalten Stufen?', lines: [{ label: 'Nach der ersten Stufe ist der Werkstoff fest und würde bald reißen' }, { label: 'Beim Glühen bilden sich neue, weiche Körner' }] },
    ],
    errors: ['kon-mis-um-versetzung', 'kon-mis-um-verfestigung', 'kon-mis-um-gluehen'],
  },
  {
    id: 'kon-umformgrad',
    topic: TOPIC,
    title: 'Umformgrad',
    level: 1,
    figures: [upsetPlayId()],
    rules: [],
    formulas: [T`\varphi = \ln\frac{h_1}{h_0}`, T`h_1 = h_0 \cdot e^{\varphi}`],
    memo: 'Neues Maß durch altes Maß, davon der natürliche Logarithmus. Wird das Maß kleiner, ist der Umformgrad negativ, wird es größer, positiv.',
    note: T`Der Umformgrad ist nicht die Änderung in Prozent. Beim Draht misst man den Durchmesser: Die Länge wächst so stark, wie der Querschnitt schrumpft, also $\varphi = \ln\frac{A_0}{A_1}$.`,
    examples: [
      { chemTask: T`Ein Zylinder wird von $${H0}\,\text{mm}$ auf $${H1}\,\text{mm}$ gestaucht.`, lines: [{ label: T`$\varphi = \ln\frac{${H1}}{${H0}} \approx ${phiNumber(phi)}$` }, { label: T`Zum Vergleich: Die Änderung in Prozent wäre $\frac{${H1} - ${H0}}{${H0}} = ${phiNumber(stretch(H0, H1))}$, also $${num(100 * ratToNumber(stretch(H0, H1)), 1)}\,\%$` }] },
      { chemTask: T`Ein Draht wird von $4\,\text{mm}$ auf $3\,\text{mm}$ Durchmesser gezogen.`, lines: [{ label: T`$\varphi = \ln\frac{4^2}{3^2} \approx ${phiNumber(wire)}$` }] },
      { chemTask: T`Höhe $${H0}\,\text{mm}$, Umformgrad $\varphi = -0{,}400$. Wie hoch ist das Teil danach?`, lines: [{ label: T`$h_1 = ${H0} \cdot e^{-0{,}400} \approx ${num(sizeAfter(H0, -0.4), 1)}\,\text{mm}$` }] },
    ],
    errors: ['kon-grad-umgedreht', 'kon-grad-dehnung', 'kon-grad-neu', 'kon-grad-verhaeltnis', 'kon-grad-zehner', 'kon-grad-durchmesser', 'kon-grad-zurueck-linear', 'kon-grad-zurueck-vorzeichen', 'kon-grad-zurueck-zehner', 'kon-grad-zurueck-mal', 'kon-mis-um-vorzeichen', 'kon-mis-um-prozent'],
  },
  {
    id: 'kon-umform-volumen',
    topic: TOPIC,
    title: 'Das Volumen bleibt gleich',
    level: 1,
    figures: [upsetPlayId()],
    rules: [],
    formulas: [T`V = A_0 \cdot h_0 = A_1 \cdot h_1`, T`\varphi_h + \varphi_b + \varphi_l = 0`],
    memo: 'Umformen verschiebt Werkstoff, es nimmt keinen weg. Was in der Höhe fehlt, geht in die Breite oder Länge. Die drei Umformgrade ergeben zusammen $0$.',
    note: 'Beim Stauchen hält die Reibung die Stirnflächen fest, die Mitte fließt weiter nach außen: Das Teil wird bauchig wie eine Tonne. Gerechnet wird mit einem geraden Zylinder. Zu schlanke Rohlinge knicken seitlich weg.',
    examples: [
      { chemTask: T`Der Zylinder mit $d_0 = ${D}\,\text{mm}$ wird von $${H0}\,\text{mm}$ auf $${H1}\,\text{mm}$ gestaucht. Wie dick ist er danach?`, lines: [{ label: T`$V = \frac{\pi}{4} \cdot ${D}^2 \cdot ${H0} \approx ${num(vol, 0)}\,\text{mm}^3$` }, { label: T`$d_1 = \sqrt{\frac{4 \cdot ${num(vol, 0)}}{\pi \cdot ${H1}}} \approx ${num(d1, 1)}\,\text{mm}$` }] },
      { chemTask: T`Ein Blech wird von $4\,\text{mm}$ auf $3\,\text{mm}$ gewalzt, die Breite bleibt. Umformgrad der Länge?`, lines: [{ label: T`Dicke: $\varphi_s = \ln\frac{3}{4} \approx ${phiNumber(roll)}$, Breite: $\varphi_b = 0$` }, { label: T`Länge: $\varphi_l = ${phiNumber(sumStrain(-ratToNumber(roll)))}$` }] },
    ],
    errors: ['kon-umvol-radius', 'kon-umvol-neu', 'kon-umvol-quader', 'kon-umvol-mantel', 'kon-umvol-linear', 'kon-umvol-gleich', 'kon-umvol-umgekehrt', 'kon-richtung-gleich', 'kon-richtung-halb', 'kon-richtung-eine', 'kon-richtung-betrag', 'kon-mis-um-volumen', 'kon-mis-um-richtungen'],
  },
  {
    id: 'kon-umform-stufen',
    topic: TOPIC,
    title: 'Mehrere Stufen',
    level: 2,
    figures: [],
    rules: [],
    formulas: [T`\varphi = \varphi_1 + \varphi_2`],
    memo: 'Umformgrade mehrerer Stufen darf man addieren, Änderungen in Prozent nicht. Verträgt eine Stufe höchstens einen bestimmten Umformgrad, teilt man und rundet auf.',
    note: 'Zwischen kalten Stufen glüht man, wenn der Werkstoff zu hart geworden ist.',
    examples: [
      { chemTask: T`Ein Block wird von $${S0}\,\text{mm}$ auf $${S1}\,\text{mm}$ und dann auf $${S2}\,\text{mm}$ gestaucht.`, lines: [{ label: T`$\varphi_1 = \ln\frac{${S1}}{${S0}} \approx ${phiNumber(f1)}$ und $\varphi_2 = \ln\frac{${S2}}{${S1}} \approx ${phiNumber(f2)}$` }, { label: T`Zusammen $${phiNumber(total)}$, genauso groß wie $\ln\frac{${S2}}{${S0}}$` }] },
      { chemTask: T`Je Stufe ist höchstens ein Betrag von $${num(MAX)}$ erlaubt. Wie viele Stufen sind das?`, lines: [{ label: T`$\frac{${phiNumber(Math.abs(ratToNumber(total)))}}{${num(MAX)}} \approx ${num(Math.abs(ratToNumber(total)) / MAX)}$` }, { label: `Aufgerundet: ${need} Stufen` }] },
    ],
    errors: ['kon-stufen-letzte', 'kon-stufen-prozent', 'kon-stufen-mal', 'kon-stufen-ab', 'kon-stufen-mehr', 'kon-stufen-dehnung', 'kon-stufen-geteilt'],
  },
  {
    id: 'kon-fliessspannung',
    topic: TOPIC,
    title: 'Fließspannung und Fließkurve',
    level: 2,
    figures: [flowId(steel, 0.5, true)],
    rules: [],
    formulas: [T`k_{fm} = \frac{k_{f0} + k_{f1}}{2}`],
    memo: 'Die Fließspannung ist die Spannung, bei der sich der Werkstoff bleibend verformt. Beim Kaltumformen steigt sie. Gerechnet wird mit dem Mittelwert aus Anfang und Ende.',
    note: 'Sie bezieht sich auf den Querschnitt, den das Teil gerade hat. Die technische Spannung aus dem Zugversuch teilt dagegen immer durch den Querschnitt am Anfang.',
    examples: [
      { chemTask: T`Fließspannung am Anfang $${K0}\,\text{N/mm}^2$, am Ende $${K1}\,\text{N/mm}^2$ (Beispielwerte).`, lines: [{ label: T`$k_{fm} = \frac{${K0} + ${K1}}{2} = ${num(kfm)}\,\text{N/mm}^2$` }] },
      { chemTask: T`Weicher Stahl: Die Kurve beginnt bei $${steel.k0}\,\text{N/mm}^2$ und liegt beim Umformgrad $0{,}5$ bei $${steelEnd}\,\text{N/mm}^2$ (Beispielwerte).`, lines: [{ label: T`$k_{fm} = \frac{${steel.k0} + ${steelEnd}}{2} = ${num(meanFlow(steel.k0, steelEnd))}\,\text{N/mm}^2$` }] },
    ],
    errors: ['kon-fliess-ende', 'kon-fliess-anfang', 'kon-fliess-summe', 'kon-fliess-unterschied', 'kon-mis-um-anfang', 'kon-mis-um-fliess-gleich'],
  },
  {
    id: 'kon-umformarbeit',
    topic: TOPIC,
    title: 'Umformarbeit',
    level: 2,
    figures: [],
    rules: [],
    formulas: [T`W_{id} = V \cdot k_{fm} \cdot \lvert\varphi\rvert`, T`W = \frac{W_{id}}{\eta_F}`],
    memo: 'Ideelle Arbeit: Volumen mal mittlere Fließspannung mal Betrag des Umformgrads. Durch Reibung und inneres Verschieben ist mehr nötig: Teile durch den Wirkungsgrad.',
    note: T`Einheiten: $\text{mm}^3$ mal $\text{N/mm}^2$ ergibt $\text{N} \cdot \text{mm}$. Eine Million davon ist $1\,\text{kJ}$.`,
    examples: [
      { chemTask: T`$V = ${num(vol, 0)}\,\text{mm}^3$, $k_{fm} = ${num(kfm)}\,\text{N/mm}^2$, $\varphi = ${phiNumber(phi)}$.`, lines: [{ label: T`$W_{id} = \frac{${num(vol, 0)} \cdot ${num(kfm)} \cdot ${phiNumber(Math.abs(ratToNumber(phi)))}}{10^6} \approx ${num(ideal)}\,\text{kJ}$` }] },
      { chemTask: T`Dasselbe Teil mit dem Wirkungsgrad $\eta_F = ${num(ETA)}$.`, lines: [{ label: T`$W = \frac{${num(ideal)}}{${num(ETA)}} \approx ${num(work)}\,\text{kJ}$` }, { label: 'Mehr als ohne Reibung, das muss so sein' }] },
    ],
    errors: ['kon-umarbeit-dehnung', 'kon-umarbeit-grad', 'kon-umarbeit-ende', 'kon-umarbeit-anfang', 'kon-umarbeit-einheit', 'kon-umarbeit-teilen', 'kon-umarbeit-eta-mal', 'kon-umarbeit-eta-weg', 'kon-umarbeit-eta-rest', 'kon-umarbeit-eta-durch', 'kon-mis-um-reibung', 'kon-mis-um-menge'],
  },
]
