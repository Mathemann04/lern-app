import { type Rational, ONE, rat } from '../rational.ts'
import { type Dim, type Factor, type Unit, DIMENSIONS, atomOf, baseUnitOfDim, dimOf, dimWithoutAngle, factor, factorDiv, factorPow, unit, unitLatex } from './units.ts'

// Formeln mit Einheiten (M10 Schritt 1a-2, Baustein „Einheiten prüfen“): Ein Gesetz ist eine Größe links gleich einem
// Zahlfaktor (Bruch mal π hoch k) mal einem Produkt aus Größen mit ganzen Hochzahlen. Die Engine stellt nach jeder Größe um
// (mit Wurzel, wenn die Größe im Quadrat steht), schreibt die Formel als LaTeX, setzt die Einheiten ein und rechnet die
// Einheit der rechten Seite in SI-Basiseinheiten aus: Hochzahlen je Basiseinheit addieren, Zahlen fallen weg.

const T = String.raw

export type Qty = {
  readonly id: string
  // Zeichen in Formeln (LaTeX, so wie der Parser es liest: „m_1“, „\omega“)
  readonly sym: string
  // Einheit in der Kurzschreibweise von unit(); leer: ohne Einheit (Anzahl)
  readonly unit: string
  // Name mit Artikel im Akkusativ („die Kraft“, „den Impuls“) für „Dabei steht $F$ für die Kraft“
  readonly name: string
}

const QTY_LIST: readonly Qty[] = [
  { id: 's', sym: 's', unit: 'm', name: 'die Strecke' },
  { id: 'x', sym: 'x', unit: 'm', name: 'die Auslenkung' },
  { id: 'h', sym: 'h', unit: 'm', name: 'die Höhe' },
  { id: 'r', sym: 'r', unit: 'm', name: 'den Radius' },
  { id: 't', sym: 't', unit: 's', name: 'die Zeit' },
  { id: 'T', sym: 'T', unit: 's', name: 'die Periodendauer' },
  { id: 'v', sym: 'v', unit: 'm/s', name: 'die Geschwindigkeit' },
  { id: 'a', sym: 'a', unit: 'm/s^2', name: 'die Beschleunigung' },
  { id: 'a_r', sym: 'a_r', unit: 'm/s^2', name: 'die Zentripetalbeschleunigung' },
  { id: 'a_t', sym: 'a_t', unit: 'm/s^2', name: 'die Bahnbeschleunigung' },
  { id: 'g', sym: 'g', unit: 'm/s^2', name: 'die Fallbeschleunigung' },
  { id: 'm', sym: 'm', unit: 'kg', name: 'die Masse' },
  { id: 'm_1', sym: 'm_1', unit: 'kg', name: 'die eine Masse' },
  { id: 'm_2', sym: 'm_2', unit: 'kg', name: 'die andere Masse' },
  { id: 'rho', sym: String.raw`\rho`, unit: 'kg/m^3', name: 'die Dichte' },
  { id: 'V', sym: 'V', unit: 'm^3', name: 'das Volumen' },
  { id: 'A', sym: 'A', unit: 'm^2', name: 'die Fläche' },
  { id: 'F', sym: 'F', unit: 'N', name: 'die Kraft' },
  { id: 'F_G', sym: 'F_G', unit: 'N', name: 'die Gewichtskraft' },
  { id: 'F_R', sym: 'F_R', unit: 'N', name: 'die Reibungskraft' },
  { id: 'p', sym: 'p', unit: 'kg*m/s', name: 'den Impuls' },
  { id: 'pd', sym: 'p', unit: 'Pa', name: 'den Druck' },
  { id: 'W', sym: 'W', unit: 'J', name: 'die Arbeit' },
  { id: 'E', sym: 'E', unit: 'J', name: 'die Energie' },
  { id: 'P', sym: 'P', unit: 'W', name: 'die Leistung' },
  { id: 'f', sym: 'f', unit: 'Hz', name: 'die Frequenz' },
  { id: 'N', sym: 'N', unit: '', name: 'die Zahl der Umdrehungen' },
  { id: 'omega', sym: String.raw`\omega`, unit: 'rad/s', name: 'die Winkelgeschwindigkeit' },
  { id: 'alpha', sym: String.raw`\alpha`, unit: 'rad/s^2', name: 'die Winkelbeschleunigung' },
  { id: 'k', sym: 'k', unit: 'N/m', name: 'die Federkonstante' },
  { id: 'd', sym: 'd', unit: 'N*s/m', name: 'die Reibungskonstante' },
  { id: 'G', sym: 'G', unit: 'N*m^2/kg^2', name: 'die Gravitationskonstante' },
  { id: 'M', sym: 'M', unit: 'N*m', name: 'das Drehmoment' },
]

// Konstanten, deren Einheit man nicht aus dem Alltag kennt: In Aufgaben steht sie dabei, wenn sie rechts in der Formel stehen
export const CONSTANTS: readonly string[] = ['k', 'd', 'G']

export const QTY: Readonly<Record<string, Qty>> = Object.fromEntries(QTY_LIST.map((q) => [q.id, q]))
export const qty = (id: string): Qty => {
  const q = QTY[id]
  if (!q) throw new Error(`Unbekannte Größe ${id}`)
  return q
}

export const qtyUnit = (id: string): Unit => unit(qty(id).unit)

// Gesetz: lhs = k · Π rhs[i][0]^rhs[i][1]
export type Law = {
  readonly id: string
  readonly lhs: string
  readonly k: Factor
  readonly rhs: readonly (readonly [string, number])[]
  // Satzanfang vor der Formel, z. B. „Für die kinetische Energie gilt“
  readonly say: string
  // Größe, nach der das Gesetz üblicherweise geschrieben wird (Federpendel: T = 2π√(m/k)); sonst lhs
  readonly shown?: string
  // Größen, nach denen nicht gefragt wird (Anzahl ohne Einheit)
  readonly fixed?: readonly string[]
  // Namen der Größen in diesem Gesetz, wo sie genauer heißen („den Hebelarm“, „die Fallzeit“)
  readonly names?: Readonly<Record<string, string>>
  // Situationen mit den Zeichen der Größen (je ein Satz)
  readonly contexts: readonly string[]
}

const half = factor(rat(1, 2))
const twoPi = factor(rat(2), 1)
const fourPi2 = factor(rat(4), 2)

export const LAWS: readonly Law[] = [
  {
    id: 'gleichfoermig',
    lhs: 'v',
    k: factor(ONE),
    rhs: [
      ['s', 1],
      ['t', -1],
    ],
    say: 'Für die Geschwindigkeit gilt',
    contexts: ['Ein Zug legt in der Zeit $t$ die Strecke $s$ zurück.', 'Eine Radfahrerin fährt gleichmäßig und schafft in der Zeit $t$ die Strecke $s$.', 'Ein Förderband trägt ein Paket in der Zeit $t$ um die Strecke $s$ weiter.'],
  },
  {
    id: 'anfahren',
    lhs: 'a',
    k: factor(ONE),
    rhs: [
      ['v', 1],
      ['t', -1],
    ],
    say: 'Für die Beschleunigung gilt',
    contexts: ['Ein Auto fährt aus dem Stand an und hat nach der Zeit $t$ die Geschwindigkeit $v$.', 'Ein Sprinter erreicht nach dem Start in der Zeit $t$ die Geschwindigkeit $v$.', 'Ein Aufzug fährt an und ist nach der Zeit $t$ mit der Geschwindigkeit $v$ unterwegs.'],
  },
  {
    id: 'dichte',
    lhs: 'rho',
    k: factor(ONE),
    rhs: [
      ['m', 1],
      ['V', -1],
    ],
    say: 'Für die Dichte gilt',
    contexts: ['Ein Metallwürfel hat die Masse $m$ und das Volumen $V$.', 'Eine Flüssigkeit der Masse $m$ füllt das Volumen $V$.', 'Ein Stein hat die Masse $m$ und verdrängt im Wasser das Volumen $V$.'],
  },
  {
    id: 'impuls',
    lhs: 'p',
    k: factor(ONE),
    rhs: [
      ['m', 1],
      ['v', 1],
    ],
    say: 'Für den Impuls gilt',
    contexts: ['Ein Wagen der Masse $m$ rollt mit der Geschwindigkeit $v$.', 'Ein Fußball der Masse $m$ fliegt mit der Geschwindigkeit $v$.', 'Ein Güterzug der Masse $m$ fährt mit der Geschwindigkeit $v$.'],
  },
  {
    id: 'newton',
    lhs: 'F',
    k: factor(ONE),
    rhs: [
      ['m', 1],
      ['a', 1],
    ],
    say: 'Nach dem zweiten newtonschen Axiom gilt',
    contexts: ['Ein Schlitten der Masse $m$ wird mit der Beschleunigung $a$ angeschoben.', 'Ein Auto der Masse $m$ bremst; der Betrag seiner Beschleunigung ist $a$.', 'Eine Rakete der Masse $m$ startet mit der Beschleunigung $a$.'],
  },
  {
    id: 'gewicht',
    lhs: 'F_G',
    k: factor(ONE),
    rhs: [
      ['m', 1],
      ['g', 1],
    ],
    say: 'Für die Gewichtskraft gilt',
    contexts: ['Ein Koffer der Masse $m$ hängt an einer Federwaage.', 'Ein Kran hält eine Last der Masse $m$.', 'Eine Kiste der Masse $m$ steht auf dem Boden.'],
  },
  {
    id: 'bahn-omega',
    lhs: 'v',
    k: factor(ONE),
    rhs: [
      ['omega', 1],
      ['r', 1],
    ],
    say: 'Für die Bahngeschwindigkeit gilt',
    contexts: [
      'Ein Karussell dreht sich mit der Winkelgeschwindigkeit $\\omega$; ein Kind sitzt im Abstand $r$ von der Achse.',
      'Eine Schleifscheibe mit dem Radius $r$ dreht sich mit der Winkelgeschwindigkeit $\\omega$.',
      'Ein Rad mit dem Radius $r$ dreht sich mit der Winkelgeschwindigkeit $\\omega$.',
    ],
  },
  {
    id: 'omega-periode',
    lhs: 'omega',
    k: twoPi,
    rhs: [['T', -1]],
    say: 'Für die Winkelgeschwindigkeit gilt',
    names: { T: 'die Umlaufzeit' },
    contexts: ['Ein Riesenrad braucht für eine Umdrehung die Zeit $T$.', 'Ein Ventilator dreht sich gleichmäßig und braucht für eine Umdrehung die Zeit $T$.', 'Ein Satellit umkreist die Erde in der Umlaufzeit $T$.'],
  },
  {
    id: 'frequenz',
    lhs: 'f',
    k: factor(ONE),
    rhs: [['T', -1]],
    say: 'Für die Frequenz gilt',
    contexts: ['Ein Pendel schwingt mit der Periodendauer $T$.', 'Ein Gewicht an einer Feder schwingt einmal in der Zeit $T$ auf und ab.', 'Eine Stimmgabel schwingt mit der Periodendauer $T$.'],
  },
  {
    id: 'zentripetal-omega',
    lhs: 'a_r',
    k: factor(ONE),
    rhs: [
      ['omega', 2],
      ['r', 1],
    ],
    say: 'Für die Zentripetalbeschleunigung gilt',
    contexts: ['Eine Wäschetrommel mit dem Radius $r$ schleudert mit der Winkelgeschwindigkeit $\\omega$.', 'Eine Zentrifuge dreht eine Probe im Abstand $r$ von der Achse mit der Winkelgeschwindigkeit $\\omega$.'],
  },
  {
    id: 'zentripetal-v',
    lhs: 'a_r',
    k: factor(ONE),
    rhs: [
      ['v', 2],
      ['r', -1],
    ],
    say: 'Für die Zentripetalbeschleunigung gilt',
    contexts: ['Ein Auto fährt mit der Geschwindigkeit $v$ durch eine Kurve mit dem Radius $r$.', 'Ein Zug fährt mit der Geschwindigkeit $v$ durch einen Bogen mit dem Radius $r$.'],
  },
  {
    id: 'ekin',
    lhs: 'E',
    k: half,
    rhs: [
      ['m', 1],
      ['v', 2],
    ],
    say: 'Für die kinetische Energie gilt',
    names: { E: 'die kinetische Energie' },
    contexts: ['Ein Auto der Masse $m$ fährt mit der Geschwindigkeit $v$.', 'Ein Ball der Masse $m$ fliegt mit der Geschwindigkeit $v$.', 'Ein Radfahrer hat mit Rad die Masse $m$ und fährt mit der Geschwindigkeit $v$.'],
  },
  {
    id: 'epot',
    lhs: 'E',
    k: factor(ONE),
    rhs: [
      ['m', 1],
      ['g', 1],
      ['h', 1],
    ],
    say: 'Für die Lageenergie gilt',
    names: { E: 'die Lageenergie' },
    contexts: ['Ein Kran hebt eine Last der Masse $m$ um die Höhe $h$.', 'Eine Wanderin der Masse $m$ steigt um die Höhe $h$ bergauf.', 'In einem Stausee liegt Wasser der Masse $m$ um die Höhe $h$ über der Turbine.'],
  },
  {
    id: 'weg-beschl',
    lhs: 's',
    k: half,
    rhs: [
      ['a', 1],
      ['t', 2],
    ],
    say: 'Aus dem Stand gilt für den Weg',
    names: { s: 'den Weg' },
    contexts: ['Ein Motorrad beschleunigt aus dem Stand die Zeit $t$ lang mit der Beschleunigung $a$.', 'Ein Flugzeug rollt aus dem Stand an und beschleunigt die Zeit $t$ lang mit $a$.'],
  },
  {
    id: 'fall',
    lhs: 'h',
    k: half,
    rhs: [
      ['g', 1],
      ['t', 2],
    ],
    say: 'Für die Fallhöhe gilt',
    names: { h: 'die Fallhöhe', t: 'die Fallzeit' },
    contexts: ['Ein Stein fällt aus der Ruhe die Zeit $t$ lang bis zum Boden.', 'Ein Apfel fällt aus der Höhe $h$ vom Baum und braucht dafür die Zeit $t$.'],
  },
  {
    id: 'steighoehe',
    lhs: 'h',
    k: half,
    rhs: [
      ['v', 2],
      ['g', -1],
    ],
    say: 'Für die Steighöhe gilt',
    names: { h: 'die Steighöhe', v: 'die Abwurfgeschwindigkeit' },
    contexts: ['Ein Ball wird mit der Geschwindigkeit $v$ senkrecht nach oben geworfen und steigt bis zur Höhe $h$.', 'Ein Wasserstrahl spritzt mit der Geschwindigkeit $v$ senkrecht nach oben und erreicht die Höhe $h$.'],
  },
  {
    id: 'bremsweg',
    lhs: 's',
    k: half,
    rhs: [
      ['v', 2],
      ['a', -1],
    ],
    say: 'Für den Bremsweg gilt',
    names: { s: 'den Bremsweg', v: 'die Anfangsgeschwindigkeit', a: 'den Betrag der Beschleunigung' },
    contexts: ['Ein Auto fährt mit der Geschwindigkeit $v$ und bremst gleichmäßig bis zum Stillstand; der Betrag der Beschleunigung ist $a$.', 'Ein Zug bremst aus der Geschwindigkeit $v$ gleichmäßig bis zum Halt; der Betrag der Beschleunigung ist $a$.'],
  },
  {
    id: 'zentripetalkraft',
    lhs: 'F',
    k: factor(ONE),
    rhs: [
      ['m', 1],
      ['v', 2],
      ['r', -1],
    ],
    say: 'Für die Zentripetalkraft gilt',
    names: { F: 'die Zentripetalkraft', r: 'den Kurvenradius' },
    contexts: ['Ein Auto der Masse $m$ fährt mit der Geschwindigkeit $v$ durch eine Kurve mit dem Radius $r$.', 'Ein Stein der Masse $m$ kreist an einer Schnur auf einem Kreis mit dem Radius $r$; er ist mit der Geschwindigkeit $v$ unterwegs.'],
  },
  {
    id: 'leistung-kraft',
    lhs: 'P',
    k: factor(ONE),
    rhs: [
      ['F', 1],
      ['v', 1],
    ],
    say: 'Für die Leistung gilt',
    contexts: ['Ein Traktor zieht einen Anhänger mit der Kraft $F$ bei der Geschwindigkeit $v$.', 'Ein Förderband zieht seine Last mit der Kraft $F$ und läuft mit der Geschwindigkeit $v$.'],
  },
  {
    id: 'leistung-arbeit',
    lhs: 'P',
    k: factor(ONE),
    rhs: [
      ['W', 1],
      ['t', -1],
    ],
    say: 'Für die Leistung gilt',
    contexts: ['Ein Motor verrichtet in der Zeit $t$ die Arbeit $W$.', 'Eine Seilwinde verrichtet in der Zeit $t$ die Arbeit $W$.'],
  },
  {
    id: 'drehmoment',
    lhs: 'M',
    k: factor(ONE),
    rhs: [
      ['F', 1],
      ['r', 1],
    ],
    say: 'Für das Drehmoment gilt',
    names: { r: 'den Hebelarm' },
    contexts: ['An einem Schraubenschlüssel greift die Kraft $F$ senkrecht zum Schlüssel im Abstand $r$ von der Schraube an.', 'Ein Fuß drückt mit der Kraft $F$ senkrecht auf ein Pedal im Abstand $r$ von der Achse.'],
  },
  {
    id: 'feder',
    lhs: 'F',
    k: factor(ONE),
    rhs: [
      ['k', 1],
      ['x', 1],
    ],
    say: 'Nach dem hookeschen Gesetz gilt',
    names: { F: 'die Federkraft' },
    contexts: ['Eine Feder mit der Federkonstante $k$ wird mit der Kraft $F$ um $x$ gedehnt.', 'Eine Feder in einem Stoßdämpfer (Federkonstante $k$) wird von der Kraft $F$ um $x$ zusammengedrückt.'],
  },
  {
    id: 'fluidreibung',
    lhs: 'F_R',
    k: factor(ONE),
    rhs: [
      ['d', 1],
      ['v', 1],
    ],
    say: 'Für den Betrag der Reibungskraft im Fluid gilt',
    names: { d: 'die Reibungskonstante des Fluids' },
    contexts: ['Eine kleine Kugel sinkt langsam mit der Geschwindigkeit $v$ durch Öl.', 'Ein Staubkorn sinkt langsam mit der Geschwindigkeit $v$ durch die Luft.'],
  },
  {
    id: 'gravitation',
    lhs: 'F',
    k: factor(ONE),
    rhs: [
      ['G', 1],
      ['m_1', 1],
      ['m_2', 1],
      ['r', -2],
    ],
    say: 'Nach dem Gravitationsgesetz gilt',
    names: { r: 'den Abstand der Mittelpunkte', F: 'die Anziehungskraft' },
    contexts: ['Die Mittelpunkte zweier Kugeln mit den Massen $m_1$ und $m_2$ liegen im Abstand $r$ voneinander.', 'Die Erde (Masse $m_1$) zieht einen Satelliten (Masse $m_2$) an; der Satellit ist um $r$ vom Erdmittelpunkt entfernt.'],
  },
  {
    id: 'federpendel',
    lhs: 'k',
    k: fourPi2,
    rhs: [
      ['m', 1],
      ['T', -2],
    ],
    shown: 'T',
    say: 'Für die Periodendauer eines Federpendels gilt',
    names: { T: 'die Periodendauer der Schwingung' },
    contexts: ['Ein Körper der Masse $m$ schwingt an einer Feder mit der Federkonstante $k$.', 'Ein Wagen der Masse $m$ schwingt zwischen zwei Federn, die zusammen die Federkonstante $k$ haben.'],
  },
  {
    id: 'federenergie',
    lhs: 'E',
    k: half,
    rhs: [
      ['k', 1],
      ['x', 2],
    ],
    say: 'Für die Spannenergie der Feder gilt',
    names: { E: 'die Spannenergie', x: 'den Federweg' },
    contexts: ['Eine Feder mit der Federkonstante $k$ wird um $x$ gespannt.', 'Die Feder einer Spielzeugkanone (Federkonstante $k$) wird um $x$ zusammengedrückt.'],
  },
  {
    id: 'kraftstoss',
    lhs: 'p',
    k: factor(ONE),
    rhs: [
      ['F', 1],
      ['t', 1],
    ],
    say: 'Für den Impuls danach gilt',
    names: { p: 'den Impuls danach' },
    contexts: ['Eine konstante Kraft $F$ schiebt einen ruhenden Wagen die Zeit $t$ lang.', 'Ein Schläger trifft einen ruhenden Ball die Zeit $t$ lang mit der mittleren Kraft $F$.'],
  },
  {
    id: 'arbeit',
    lhs: 'W',
    k: factor(ONE),
    rhs: [
      ['F', 1],
      ['s', 1],
    ],
    say: 'Für die Arbeit gilt',
    names: { s: 'den Weg in Richtung der Kraft' },
    contexts: ['Eine Kraft $F$ schiebt einen Schrank um die Strecke $s$ in ihrer Richtung.', 'Ein Seil zieht einen Schlitten mit der Kraft $F$ um die Strecke $s$ in seiner Richtung.'],
  },
  {
    id: 'energie-leistung',
    lhs: 'E',
    k: factor(ONE),
    rhs: [
      ['P', 1],
      ['t', 1],
    ],
    say: 'Für die umgesetzte Energie gilt',
    names: { E: 'die umgesetzte Energie' },
    contexts: ['Ein Wasserkocher mit der Leistung $P$ läuft die Zeit $t$ lang.', 'Eine Lampe mit der Leistung $P$ leuchtet die Zeit $t$ lang.'],
  },
  {
    id: 'hubleistung',
    lhs: 'P',
    k: factor(ONE),
    rhs: [
      ['m', 1],
      ['g', 1],
      ['h', 1],
      ['t', -1],
    ],
    say: 'Für die Hubleistung gilt',
    names: { P: 'die Hubleistung', h: 'die Hubhöhe' },
    contexts: ['Ein Kran hebt eine Last der Masse $m$ in der Zeit $t$ um die Höhe $h$.', 'Eine Läuferin der Masse $m$ rennt in der Zeit $t$ eine Treppe der Höhe $h$ hinauf.'],
  },
  {
    id: 'umlauf',
    lhs: 'v',
    k: twoPi,
    rhs: [
      ['r', 1],
      ['T', -1],
    ],
    say: 'Für die Bahngeschwindigkeit gilt',
    names: { T: 'die Umlaufzeit', r: 'den Bahnradius' },
    contexts: ['Ein Satellit umkreist die Erde auf einer Bahn mit dem Radius $r$ in der Umlaufzeit $T$.', 'Die Spitze eines Rotorblatts (Radius $r$) dreht sich in der Zeit $T$ einmal herum.'],
  },
  {
    id: 'drehzahl',
    lhs: 'f',
    k: factor(ONE),
    rhs: [
      ['N', 1],
      ['t', -1],
    ],
    fixed: ['N'],
    say: 'Für die Drehfrequenz gilt',
    names: { f: 'die Drehfrequenz' },
    contexts: ['Ein Rad dreht sich in der Zeit $t$ genau $N$-mal.', 'Eine Bohrmaschine macht in der Zeit $t$ genau $N$ Umdrehungen.'],
  },
  {
    id: 'druck',
    lhs: 'pd',
    k: factor(ONE),
    rhs: [
      ['F', 1],
      ['A', -1],
    ],
    say: 'Für den Druck gilt',
    contexts: ['Ein Kolben drückt mit der Kraft $F$ auf die Fläche $A$.', 'Eine Kiste drückt mit ihrer Gewichtskraft $F$ auf die Fläche $A$.'],
  },
  {
    id: 'fallgeschw',
    lhs: 'v',
    k: factor(ONE),
    rhs: [
      ['g', 1],
      ['t', 1],
    ],
    say: 'Im freien Fall gilt für die Geschwindigkeit',
    contexts: ['Ein Stein fällt aus der Ruhe die Zeit $t$ lang.', 'Eine Kugel fällt aus der Ruhe und hat nach der Zeit $t$ die Geschwindigkeit $v$.'],
  },
  {
    id: 'tangential',
    lhs: 'a_t',
    k: factor(ONE),
    rhs: [
      ['alpha', 1],
      ['r', 1],
    ],
    say: 'Für die Bahnbeschleunigung gilt',
    contexts: ['Ein Rad mit dem Radius $r$ wird mit der Winkelbeschleunigung $\\alpha$ schneller.', 'Eine Seiltrommel mit dem Radius $r$ läuft mit der Winkelbeschleunigung $\\alpha$ an.'],
  },
]

export const lawById = (id: string): Law => {
  const law = LAWS.find((l) => l.id === id)
  if (!law) throw new Error(`Unbekanntes Gesetz ${id}`)
  return law
}

// --- Umstellen ---

// Formel nach einer Größe aufgelöst: q^n = k · Π terms (n = 2: Wurzel)
export type Solved = {
  readonly q: string
  readonly n: 1 | 2
  readonly k: Factor
  readonly terms: readonly (readonly [string, number])[]
}

// Gesetz nach q umstellen: 1 = k · lhs⁻¹ · Π rhs, also q^e = k⁻¹ · Π (übrige)^(−e); bei negativer Hochzahl umgedreht
export function solveFor(law: Law, q: string): Solved {
  const all: (readonly [string, number])[] = [[law.lhs, -1], ...law.rhs]
  const own = all.find(([id]) => id === q)
  if (!own) throw new Error(`${q} kommt im Gesetz ${law.id} nicht vor`)
  const e = own[1]
  const n = Math.abs(e)
  if (n !== 1 && n !== 2) throw new Error('Nur Hochzahlen 1 und 2')
  const others = all.filter(([id]) => id !== q)
  const k = e > 0 ? factorDiv(factor(ONE), law.k) : law.k
  const terms = others.map(([id, x]) => [id, e > 0 ? -x : x] as const)
  return { q, n: n as 1 | 2, k, terms }
}

// Die Formel, wie man sie schreibt: Steht q im Quadrat und sind alle Hochzahlen gerade und der Faktor ein Quadrat, fällt
// die Wurzel weg; sonst kommt ein Faktor, der ein Quadrat ist (4π²), vor die Wurzel.
export type Written = {
  readonly q: string
  readonly root: boolean
  // Faktor vor der Wurzel (1 ohne Wurzel) und in ihr bzw. im Bruch
  readonly outer: Factor
  readonly k: Factor
  readonly terms: readonly (readonly [string, number])[]
}

function sqrtRational(r: Rational): Rational | null {
  const s = (x: bigint) => {
    if (x < 0n) return null
    let y = BigInt(Math.round(Math.sqrt(Number(x))))
    while (y * y > x) y--
    while ((y + 1n) * (y + 1n) <= x) y++
    return y * y === x ? y : null
  }
  const n = s(r.n)
  const d = s(r.d)
  return n === null || d === null ? null : rat(n, d)
}

function sqrtFactor(f: Factor): Factor | null {
  if (f.pi % 2 !== 0) return null
  const r = sqrtRational(f.r)
  return r ? factor(r, f.pi / 2) : null
}

export function written(s: Solved): Written {
  if (s.n === 1) return { q: s.q, root: false, outer: factor(ONE), k: s.k, terms: s.terms }
  const rootK = sqrtFactor(s.k)
  if (rootK && s.terms.every(([, e]) => e % 2 === 0)) return { q: s.q, root: false, outer: factor(ONE), k: rootK, terms: s.terms.map(([id, e]) => [id, e / 2] as const) }
  return rootK ? { q: s.q, root: true, outer: rootK, k: factor(ONE), terms: s.terms } : { q: s.q, root: true, outer: factor(ONE), k: s.k, terms: s.terms }
}

// --- Schreibweise ---

const piTex = (k: number) => (k === 1 ? T`\pi` : T`\pi^{${k}}`)

// Zähler und Nenner eines Zahlfaktors als LaTeX („4 \pi^{2}“, „2“)
function factorParts(f: Factor): { num: string; den: string } {
  const num = [f.r.n === 1n ? '' : String(f.r.n), f.pi > 0 ? piTex(f.pi) : ''].filter((x) => x !== '').join(' ')
  const den = [f.r.d === 1n ? '' : String(f.r.d), f.pi < 0 ? piTex(-f.pi) : ''].filter((x) => x !== '').join(' ')
  return { num, den }
}

const power = (base: string, e: number) => (e === 1 ? base : T`${base}^{${e}}`)

// Reihenfolge der Größen in Produkten wie in den Unterlagen: m g h, G m₁ m₂, ω² r, k T², 2 g h
const ORDER = ['G', 'k', 'd', 'm', 'm_1', 'm_2', 'rho', 'pd', 'F', 'F_G', 'F_R', 'p', 'W', 'E', 'P', 'M', 'g', 'a', 'a_r', 'a_t', 'alpha', 'omega', 'v', 'r', 'x', 'h', 's', 'A', 'V', 'N', 't', 'T']
export const ordered = <X extends readonly [string, number]>(terms: readonly X[]): X[] => [...terms].sort((a, b) => ORDER.indexOf(a[0]) - ORDER.indexOf(b[0]))

const isHalf = (f: Factor) => f.pi === 0 && f.r.n === 1n && f.r.d === 2n

// rechte Seite als LaTeX, z. B. „\sqrt{\frac{2 h}{g}}“, „\frac{1}{2} m v^{2}“, „2 \pi \sqrt{\frac{m}{k}}“
export function rhsLatex(w: Written): string {
  const { num: kNum, den: kDen } = factorParts(w.k)
  const terms = ordered(w.terms)
  const top = terms.filter(([, e]) => e > 0).map(([id, e]) => power(qty(id).sym, e))
  const bottom = terms.filter(([, e]) => e < 0).map(([id, e]) => power(qty(id).sym, -e))
  let body: string
  if (!w.root && isHalf(w.k) && bottom.length === 0) body = T`\frac{1}{2} ${top.join(' ')}`
  else {
    const numerator = [kNum, ...top].filter((x) => x !== '').join(' ') || '1'
    const denominator = [kDen, ...bottom].filter((x) => x !== '').join(' ')
    body = denominator === '' ? numerator : T`\frac{${numerator}}{${denominator}}`
  }
  if (!w.root) return body
  const { num: oNum, den: oDen } = factorParts(w.outer)
  const before = oDen !== '' ? T`\frac{${oNum || '1'}}{${oDen}} ` : oNum !== '' ? `${oNum} ` : ''
  return T`${before}\sqrt{${body}}`
}

export const formulaLatex = (w: Written) => `${qty(w.q).sym} = ${rhsLatex(w)}`

// Name einer Größe in einem Gesetz (mit Artikel im Akkusativ)
export const nameIn = (law: Law, id: string) => law.names?.[id] ?? qty(id).name

// „Dabei steht $F$ für die Kraft in $\mathrm{N}$ und $r$ für den Hebelarm in $\mathrm{m}$.“; units: welche Größen mit
// Einheit genannt werden
export function legend(law: Law, ids: readonly string[], units: (id: string) => boolean): string {
  if (ids.length === 0) return ''
  const items = ids.map((id) => {
    const u = qty(id).unit
    return `$${qty(id).sym}$ für ${nameIn(law, id)}${units(id) && u !== '' ? ` in $${unitLatex(unit(u))}$` : ''}`
  })
  return `Dabei steht ${items.length === 1 ? items[0] : `${items.slice(0, -1).join(', ')} und ${items.at(-1)}`}.`
}

// Das Gesetz, wie es in der Aufgabe steht (Federpendel nach T)
export const lawLatex = (law: Law) => formulaLatex(written(solveFor(law, law.shown ?? law.lhs)))

// Größen, nach denen gefragt werden kann (mit Einheit)
export const askable = (law: Law) => [law.lhs, ...law.rhs.map(([id]) => id)].filter((id) => !law.fixed?.includes(id) && qty(id).unit !== '')

// --- Einheiten einsetzen ---

// Ersetzt eine Größe beim Einsetzen durch eine andere Einheit (typischer Fehler) oder dreht ihre Hochzahl um
export type Substitution = { readonly units?: Readonly<Record<string, string>>; readonly flip?: string }

// Terme mit eingesetzten Einheiten (Einheit als Text für unit(), Hochzahl); Größen ohne Einheit fallen weg
function substTerms(w: Written, sub: Substitution = {}): (readonly [string, number])[] {
  return ordered(w.terms)
    .map(([id, e]) => [sub.units?.[id] ?? qty(id).unit, id === sub.flip ? -e : e] as const)
    .filter(([u]) => u !== '')
}

// Einheit als Faktor beim Einsetzen: „\mathrm{kg}“, „\mathrm{m}^{2}“, „\left(\mathrm{m/s}\right)^{2}“
function unitPower(u: string, e: number): string {
  const tex = unitLatex(unit(u))
  if (e === 1) return tex
  const single = unit(u).length === 1 && unit(u)[0].exp === 1
  return single ? T`${tex}^{${e}}` : T`\left(${tex}\right)^{${e}}`
}

// rechte Seite mit eingesetzten Einheiten (Zahlen fallen weg), z. B. „\sqrt{\frac{\mathrm{m}}{\mathrm{m/s^2}}}“
export function substLatex(w: Written, sub: Substitution = {}): string {
  const terms = substTerms(w, sub)
  const top = terms.filter(([, e]) => e > 0).map(([u, e]) => unitPower(u, e))
  const bottom = terms.filter(([, e]) => e < 0).map(([u, e]) => unitPower(u, -e))
  const numerator = top.join(' \\cdot ') || '1'
  const body = bottom.length === 0 ? numerator : T`\frac{${numerator}}{${bottom.join(' \\cdot ')}}`
  return w.root ? T`\sqrt{${body}}` : body
}

// Dimension der rechten Seite (ohne Winkel); null, wenn die Wurzel keine ganzen Hochzahlen ergibt
export function substDim(w: Written, sub: Substitution = {}, opts: { readonly firstAtomOnly?: boolean; readonly noRoot?: boolean } = {}): Dim | null {
  const sum = DIMENSIONS.map(() => 0)
  for (const [u, e] of substTerms(w, sub)) {
    const parts = unit(u)
    for (const [i, t] of parts.entries()) {
      // Fehler „Hochzahl nur an einem Teil“: die Hochzahl der Größe nur am ersten Baustein ihrer Einheit
      const times = opts.firstAtomOnly && Math.abs(e) > 1 && parts.length > 1 && i > 0 ? Math.sign(e) : e
      const d = atomOf(t.atom).dim
      for (const j of sum.keys()) sum[j] += d[j] * t.exp * times
    }
  }
  const plain = dimWithoutAngle(sum)
  if (!w.root || opts.noRoot) return plain
  if (plain.some((x) => x % 2 !== 0)) return null
  return plain.map((x) => x / 2)
}

export const sameDims = (a: Dim, b: Dim) => a.every((x, i) => x === b[i])

// Einheit der Größe q (ohne Winkel) als Dimension
export const qtyDim = (id: string): Dim => dimWithoutAngle(dimOf(qtyUnit(id)))

// Einheit in SI-Basiseinheiten als LaTeX, z. B. „\mathrm{kg{\cdot}m^2/s^2}“
export const baseLatex = (d: Dim) => unitLatex(baseUnitOfDim(d))

// Gramm statt Kilogramm (typischer Fehler): dieselbe Schreibweise mit g
export const gramLatex = (d: Dim) => unitLatex(baseUnitOfDim(d).map((t) => (t.atom === 'kg' ? { atom: 'g', exp: t.exp } : t)))

// Abgeleitete Einheiten mit eigenem Namen, die beim Zurückführen ersetzt werden
export const DERIVED_ATOMS: readonly string[] = ['N', 'J', 'W', 'Pa', 'Hz']
export const derivedIn = (w: Written) => [...new Set(substTerms(w).flatMap(([u]) => unit(u).map((t) => t.atom)))].filter((a) => DERIVED_ATOMS.includes(a))

// Stufe einer Formel (docs/PLAN-M10.md, „Drei Stufen“): Grundlagen ohne abgeleitete Einheiten (N, J, W, Pa, Hz), ohne Wurzel
// und höchstens ein Quadrat einer einfachen Einheit (t², nicht (m/s)²); Vertiefung ohne abgeleitete Einheiten oder mit genau
// einer Größe in abgeleiteter Einheit und lauter Hochzahlen 1; sonst Klausurniveau
export function formulaLevel(w: Written): 1 | 2 | 3 {
  const units = substTerms(w)
  const derived = units.filter(([u]) => unit(u).some((t) => DERIVED_ATOMS.includes(t.atom))).length
  const squares = units.filter(([, e]) => Math.abs(e) >= 2)
  const simple = (u: string) => unit(u).length === 1 && unit(u)[0].exp === 1
  if (derived === 0 && !w.root && squares.length <= 1 && squares.every(([u]) => simple(u))) return 1
  if (derived === 0) return 2
  if (derived === 1 && !w.root && squares.length === 0) return 2
  return 3
}

// Größe mit Index ohne Index („m_1“ → „m“); Zeichen, die auch eine Einheit sind (m, s, W, A, V, J, N)
export const UNIT_LETTERS: readonly string[] = ['m', 's', 'W', 'A', 'V', 'J', 'N']

// Verwechselte Einheiten (Geschwindigkeit und Beschleunigung, Kraft und Energie, Leistung und Energie)
export const CONFUSED: Readonly<Record<string, string>> = { 'm/s': 'm/s^2', 'm/s^2': 'm/s', N: 'J', J: 'N', W: 'J' }

// Hilfsfunktion für Tests: Wert eines Faktors als Zahl
export const factorNumber = (f: Factor) => (Number(f.r.n) / Number(f.r.d)) * Math.PI ** f.pi

export { factorPow }
