import { diagramOf, phaseSystemById, stateAt } from '../wk/phaseDiagram.ts'
import type { Card, ChemCardExample } from './cards.ts'

// Lernkarten der Werkstoffkunde (M5), ein Ordner je Thema; seit Schritt 1a „Werkstoffgruppen“ (wk-gruppen). Wissenskarten
// wie in Chemie (Beispiele als Text), Karten mit Rechnungen zeigen Rechnungen des Baukastens (wk/engine.ts, wkCardExample).
// Jeder Denkfehler und jeder Rechenfehler des Themas steht auf einer Karte. In eigenen Worten nach docs/WERKSTOFFKUNDE.md.

const T = String.raw
const GRUPPEN = 'wk-gruppen'
const ZUSTAND = 'wk-zustandsdiagramme'

// Beispiel zum Ablesen (Schritt 2a): Feld, Konode und Anteile rechnet die Engine (engine/wk/phaseDiagram.ts); Kurzname wie
// in der Vorlesung (Grundmetall und Gew.-% des zweiten Elements), bei erfundenen Systemen der Anteil von B. Zahlen zu
// Konode und Anteilen nur bei erfundenen Systemen: Bei echten sind nur die Eckwerte echt, die Linien vereinfacht.
function readingExample(systemId: string, c0: number, t: number): ChemCardExample {
  const system = phaseSystemById(systemId)!
  const state = stateAt(diagramOf(system), c0, t)!
  const de = (x: number) => (Math.round(x * 10) / 10).toFixed(1).replace('.', '{,}')
  const alloy = system.source ? (c0 <= 50 ? `${system.a}${system.b}${c0}` : `${system.b}${system.a}${100 - c0}`) : T`einer Legierung mit $${c0}\,\%$ B`
  const lines = [{ label: `Feld: $${state.field.latex}$ (${state.field.name})` }]
  if (state.phases.length === 2) {
    const [l, r] = state.phases
    lines.push({ label: T`Konode: $c_{${l.phase.latex}} = ${de(l.c)}\,\%$ und $c_{${r.phase.latex}} = ${de(r.c)}\,\%$ ${system.b}` })
    lines.push({ label: T`Anteile: $w_{${l.phase.latex}} = ${de(100 * l.w)}\,\%$ und $w_{${r.phase.latex}} = ${de(100 * r.w)}\,\%$` })
  }
  return { chemTask: T`Was liegt bei ${alloy} bei $${t}\,^\circ\mathrm{C}$ vor?`, lines }
}

export const WK_CARD_LIST: readonly Card[] = [
  {
    id: 'wk-baum',
    topic: GRUPPEN,
    title: 'Baum der Werkstoffgruppen',
    level: 1,
    figures: ['wk-baum'],
    rules: [],
    formulas: [],
    memo: 'Ganz oben stehen drei Gruppen: Metalle, Nichtmetalle und Verbundwerkstoffe. Metalle teilen sich in Eisenwerkstoffe und Nichteisenmetalle, Nichtmetalle in Naturwerkstoffe und künstlich hergestellte. Verbundwerkstoffe haben keine weitere Stufe.',
    note: T`Eisenwerkstoffe: Stähle (etwa Baustahl, Werkzeugstahl) und als eigener Zweig die Eisengusswerkstoffe wie Gusseisen.
Nichteisenmetalle: Leichtmetalle unter $5\,\mathrm{g/cm^3}$ (Aluminium, Magnesium, Titan) und Schwermetalle darüber (Kupfer, Zink, Blei).
Naturwerkstoffe wie Holz und Granit nimmt man, wie die Natur sie liefert; Kunststoff, Glas und Keramik werden künstlich hergestellt.
Verbundwerkstoffe bestehen aus zwei fest verbundenen Werkstoffen: faserverstärkte Kunststoffe und Hartmetall (harte Körner in einem metallischen Binder).
Fallen: Hartmetall ist kein Metall, Gusseisen kein Stahl und kein Nichteisenmetall, Glas und Keramik sind keine Kunststoffe.`,
    when: 'Wenn du einen Werkstoff einordnen sollst: erst die große Gruppe, dann den Zweig darunter.',
    examples: [
      {
        chemTask: 'Ordne ein: Gusseisen, Hartmetall, Glas.',
        lines: [
          { label: 'Gusseisen: Metall, Eisenwerkstoff, Zweig der Eisengusswerkstoffe' },
          { label: 'Hartmetall: Verbundwerkstoff (harte Körner in einem Metall)' },
          { label: 'Glas: Nichtmetall, künstlich hergestellt' },
        ],
      },
      {
        chemTask: 'Ordne ein: Granit, glasfaserverstärkter Kunststoff, Aluminium.',
        lines: [
          { label: 'Granit: Nichtmetall, Naturwerkstoff' },
          { label: 'Glasfaserverstärkter Kunststoff: Verbundwerkstoff' },
          { label: T`Aluminium: Metall, Nichteisenmetall, Leichtmetall ($2{,}70\,\mathrm{g/cm^3}$)` },
        ],
      },
    ],
    errors: [
      'wk-mis-gusseisen-ne',
      'wk-mis-gusseisen-stahl',
      'wk-mis-hartmetall-metall',
      'wk-mis-verbund-kunststoff',
      'wk-mis-verbund-bestandteil',
      'wk-mis-legierung-verbund',
      'wk-mis-kuenstlich-natur',
      'wk-mis-natur-kuenstlich',
      'wk-mis-kuenstlich-kunststoff',
      'wk-mis-baum-ebene',
    ],
  },
  {
    id: 'wk-einteilungen',
    topic: GRUPPEN,
    title: 'Drei Einteilungen der Werkstoffe',
    level: 2,
    rules: [],
    formulas: [],
    memo: 'Werkstoffe lassen sich auf drei unabhängige Arten einteilen: nach der Bindungsart, nach der Verwendung und nach Gruppen im Baum. Jeder Begriff gehört zu genau einer dieser Einteilungen.',
    note: `Nach der Bindungsart: Metallbindung, Ionenbindung, kovalente Bindung, Van-der-Waals-Bindung (genauer in Kapitel 3).
Nach der Verwendung: Konstruktionswerkstoffe tragen Lasten, Funktionswerkstoffe erfüllen eine physikalische Aufgabe wie Leiten oder Isolieren, Werkzeugwerkstoffe bearbeiten andere Werkstoffe (die Erklärungen sind eine Ergänzung, die Vorlesung nennt nur die Namen).
Nach Gruppen: Metalle, Nichtmetalle, Verbundwerkstoffe (Karte „Baum der Werkstoffgruppen“).
Legierung oder Verbund: Eine Legierung entsteht aus einer gemeinsamen Schmelze von einem Metall mit weiteren Elementen (danach kann sie auch aus verschiedenen Kristallen bestehen); ein Verbundwerkstoff fügt zwei fertige Werkstoffe fest zusammen, etwa Fasern und Kunststoff (Ergänzung).`,
    when: 'Wenn ein Begriff eingeordnet werden soll: Frag zuerst, welche Einteilung er meint.',
    examples: [
      {
        chemTask: 'Zu welcher Einteilung gehören: kovalente Bindung, Funktionswerkstoff, Nichteisenmetall?',
        lines: [
          { label: 'kovalente Bindung: nach der Bindungsart' },
          { label: 'Funktionswerkstoff: nach der Verwendung' },
          { label: 'Nichteisenmetall: nach Gruppen im Baum' },
        ],
      },
      {
        chemTask: 'Als was dient der Werkstoff: Stahlträger, Kupferdraht einer Spule, Bohrerspitze?',
        lines: [
          { label: 'Stahlträger: Konstruktionswerkstoff (trägt)' },
          { label: 'Kupferdraht: Funktionswerkstoff (leitet)' },
          { label: 'Bohrerspitze: Werkzeugwerkstoff (bearbeitet)' },
        ],
      },
    ],
    errors: ['wk-mis-einteilung-vermischt', 'wk-mis-verwendung-vertauscht'],
  },
  {
    id: 'wk-leicht-schwer',
    topic: GRUPPEN,
    title: 'Leicht- und Schwermetalle',
    level: 1,
    figures: ['wk-dichte:kg'],
    rules: [],
    formulas: [T`\rho = \frac{m}{V}`, T`5\,\mathrm{\tfrac{g}{cm^3}} = 5\,\mathrm{\tfrac{kg}{dm^3}} = 5000\,\mathrm{\tfrac{kg}{m^3}}`],
    memo: T`Die Nichteisenmetalle teilt man nach der Dichte ein, also nach der Masse je Volumen. Unter $5\,\mathrm{g/cm^3}$ liegen die Leichtmetalle, darüber die Schwermetalle. Die Dichte hängt nur vom Stoff ab, nicht von der Größe des Stücks.`,
    note: T`Leichtmetalle: Magnesium ($1{,}74$), Aluminium ($2{,}70$), Titan ($4{,}51$). Schwermetalle: Zink ($7{,}13$), Kupfer ($8{,}96$), Blei ($11{,}3$), je in $\mathrm{g/cm^3}$ (Tabellenwerte).
Titan ist trotz seiner Festigkeit ein Leichtmetall; Zink und Zinn sind trotz niedriger Schmelztemperatur Schwermetalle.
Vor dem Vergleich in dieselbe Einheit umrechnen: $1\,\mathrm{g/cm^3} = 1\,\mathrm{kg/dm^3} = 1000\,\mathrm{kg/m^3}$ und $1\,\mathrm{cm^3} = 1000\,\mathrm{mm^3}$.
Wasser hat knapp $1\,\mathrm{g/cm^3}$: Auch übliche Leichtmetalle wie Aluminium gehen darin unter.`,
    when: 'Wenn ein Metall nach Masse und Volumen eingeordnet werden soll.',
    examples: [
      { wk: { course: GRUPPEN, kind: 'dichte', level: 2, seed: 1, sub: 'g-cm3' } },
      { wk: { course: GRUPPEN, kind: 'dichte', level: 2, seed: 2, sub: 'kg-m3' } },
      { wk: { course: GRUPPEN, kind: 'dichte-mass', level: 3, seed: 3, sub: 'stab' } },
    ],
    errors: [
      'wk-mis-titan-schwer',
      'wk-mis-zink-leicht',
      'wk-mis-leicht-schwimmt',
      'wk-mis-dichte-einheit',
      'wk-mis-grenze-eisen',
      'wk-mis-masse-statt-dichte',
      'wk-dichte-kehrwert',
      'wk-dichte-produkt',
      'wk-dichte-einheit',
      'wk-grenze-wasser',
      'wk-kgm3-richtung',
      'wk-masse-nicht-umgerechnet',
      'wk-volumen-faktor',
      'wk-volumen-million',
      'wk-kreis-durchmesser',
    ],
  },
  {
    id: 'wk-bronze',
    topic: GRUPPEN,
    title: 'Bronze und Messing',
    level: 1,
    rules: [],
    formulas: [T`\text{Cu} : \text{Sn} = a : b \;\Rightarrow\; w_\text{Sn} = \frac{b}{a + b}`, T`m_\text{Sn} = w_\text{Sn} \cdot m`],
    memo: 'Bronze ist Kupfer mit Zinn, etwa 9 Teile Kupfer auf 1 Teil Zinn (nach Masse), und das erste Beispiel einer Legierung: ein Metall, dem ein weiteres Element zugegeben ist. Kupfer mit Zink heißt Messing.',
    note: T`Aus einem Massenverhältnis $a : b$ wird ein Anteil, indem man durch alle Teile zusammen teilt: Bei $9 : 1$ sind es 10 Teile, Zinn hat davon $\frac{1}{10}$.
Rückwärts: Ist die Zinnmasse bekannt, ist das ganze Stück $m = \frac{m_\text{Sn}}{w_\text{Sn}}$, also Kupfer und Zinn zusammen.
Bronze wurde in offene Sandformen oder in wiederverwendbare Steinformen gegossen.`,
    when: 'Wenn aus einem Massenverhältnis die Massen der Bestandteile gesucht sind.',
    examples: [
      { wk: { course: GRUPPEN, kind: 'bronze', level: 2, seed: 4, sub: 'statue' } },
      { wk: { course: GRUPPEN, kind: 'bronze', level: 3, seed: 5, sub: 'glocke' } },
    ],
    errors: ['wk-mis-bronze-messing', 'wk-mis-legierung-rein', 'wk-mis-bronze-zinn-haupt', 'wk-verhaeltnis-als-anteil', 'wk-anteile-vertauscht', 'wk-anteil-mal-statt-geteilt', 'wk-nur-kupfer'],
  },
  {
    id: 'wk-zeitalter',
    topic: GRUPPEN,
    title: 'Zeitalter und Eisen',
    level: 1,
    figures: ['wk-zeit:ueberlappung'],
    rules: [],
    formulas: [],
    memo: 'Nur die Urgeschichte ist nach ihrem wichtigsten Werkstoff benannt: Steinzeit, Bronzezeit, Eisenzeit. Spätere Epochen wie Antike, Mittelalter und Neuzeit heißen nach Kultur und Technik. Wann ein Zeitalter begann, war je nach Region verschieden.',
    note: T`Eisenzeit und Antike überlappen sich, weil es zwei verschiedene Einteilungen sind.
Eisen ist härter und widerstandsfähiger als Bronze, kam aber später: Es schmilzt erst bei $1538\,^\circ\mathrm{C}$, Kupfer schon bei $1085\,^\circ\mathrm{C}$ (Tabellenwerte). Eisenerz gab es reichlich.
Im Rennofen kamen Raseneisenerz und Holzkohle zusammen, Luft kam durch eine Düse, die Schlacke lief unten ab. Das Eisen wurde nicht flüssig: Es blieb eine feste Luppe, die man schmiedete.
Hochöfen liefen zuerst mit Holzkohle, später mit Koks; der Brennstoff je Tonne Roheisen sank von mehreren Tonnen auf unter eine halbe Tonne.`,
    when: 'Wenn nach der Reihenfolge der Zeitalter oder nach den Anfängen der Eisenherstellung gefragt ist.',
    examples: [
      {
        chemTask: 'Ordne nach der Zeit: Eisenzeit, Steinzeit, Bronzezeit.',
        lines: [{ label: 'Steinzeit, dann Bronzezeit, dann Eisenzeit' }, { label: 'Eisen kam zuletzt, weil es die höchsten Temperaturen braucht.' }],
      },
      {
        chemTask: 'Was kam aus dem Rennofen heraus?',
        lines: [{ label: 'Eine feste, schwammige Luppe, die man durch Schmieden verdichtete' }, { label: 'Flüssig lief nur die Schlacke ab.' }],
      },
    ],
    errors: [
      'wk-mis-eisen-vor-bronze',
      'wk-mis-antike-nach',
      'wk-mis-epochen-werkstoff',
      'wk-mis-zeitalter-ueberall',
      'wk-mis-erz-selten',
      'wk-mis-eisen-weich',
      'wk-mis-rennofen-fluessig',
      'wk-mis-hochofen-koks',
    ],
  },
  {
    id: 'wk-werkstoffwahl',
    topic: GRUPPEN,
    title: 'Einsatz und Werkstoffwahl',
    level: 1,
    rules: [],
    formulas: [],
    memo: 'Jede Gruppe hat ihre typischen Einsatzgebiete. Für die Wahl eines Werkstoffs entscheidet die Anforderung, ohne die das Bauteil seinen Zweck nicht erfüllt oder gefährlich wird; alles andere ist Nebensache.',
    note: `Metalle: tragen Lasten und leiten Strom und Wärme (Brücken, Maschinen, Kupfer im Kabel).
Keramik: isoliert gegen Strom und Wärme und schützt vor Verschleiß (Isolatoren an Hochspannungsleitungen).
Kunststoff: Verpackung, Spielzeug, Zahnräder und Gehäuse.
Verbundwerkstoffe: leicht und fest zugleich (Rotorblätter, Sandwichplatten, Karosserieteile), Hartmetall für Werkzeuge.
Medizintechnik: Titan für Implantate; in Hüftprothesen gleitet Metall auf Polyethylen. Fahrzeugbau: Stahl und Aluminium in Mischbauweise.
Mögliche wichtigste Anforderungen: Gewicht, Festigkeit, Steifigkeit, Korrosion, Verträglichkeit für Lebensmittel oder Haut, Kälte und Stöße, Kosten, Aussehen.
„Ungeeignet, weil …“: Prüfe immer das Urteil und den Grund.`,
    when: 'Wenn ein Werkstoff für einen Gegenstand gewählt oder ausgeschlossen werden soll.',
    examples: [
      {
        chemTask: 'Isolator einer Hochspannungsleitung: Keramik, Glas oder Aluminium?',
        lines: [{ label: 'Wichtigste Anforderung: darf den Strom nicht leiten' }, { label: 'Ungeeignet: Aluminium, weil es als Metall den Strom leitet' }],
      },
      {
        chemTask: 'Zahnimplantat: Was ist am wichtigsten?',
        lines: [{ label: 'Verträglich für den Körper, sonst schadet es' }, { label: 'Deshalb meist Titan' }],
      },
    ],
    errors: ['wk-mis-keramik-leiter', 'wk-mis-metall-isoliert', 'wk-mis-nebensache'],
  },
  // ---------------------------------------------------------------- Zustandsdiagramme lesen (Schritt 2a)
  {
    id: 'wk-zd-felder',
    topic: ZUSTAND,
    title: 'Felder und Linien',
    level: 1,
    figures: ['wk-zd:ag-cu'],
    rules: [],
    formulas: [],
    memo: 'Ein Zustandsdiagramm zeigt für jede Zusammensetzung und Temperatur, welche Phasen vorliegen. Über der Liquidus ist alles flüssig, unter der Solidus alles fest, dazwischen liegen Schmelze und Kristalle nebeneinander. Die Solvus zeigt, wie viel ein Mischkristall im festen Zustand höchstens lösen kann.',
    note: T`Waagrecht steht der Anteil des rechten Stoffs in Gewichtsprozent, senkrecht die Temperatur. Kurznamen nennen das Grundmetall und den Anteil des zweiten Elements: AgCu28 ist Silber mit 28 % Kupfer, CuNi25 Kupfer mit 25 % Nickel.
Eine Phase ist ein in sich gleichartiger Bestandteil, etwa die Schmelze $S$ oder ein Mischkristall $\alpha$ oder $\beta$. Ein Feld mit einem Zeichen hat eine Phase, ein Feld wie $S + \alpha$ zwei Phasen nebeneinander.
Die Solvus heißt auch Löslichkeitslinie oder Segregatlinie. Die eutektische Waagrechte darf man auch Soliduslinie nennen: Zwischen ihren Enden verläuft die Solidus genau auf ihr.
Das Diagramm gilt nur im Gleichgewicht: bei Normaldruck, sehr langsamer Temperaturänderung und ohne Verunreinigungen. Kühlt man schnell ab, weicht das Gefüge davon ab.`,
    when: 'Wenn du ablesen sollst, was bei einer Legierung und Temperatur vorliegt.',
    examples: [readingExample('ag-cu', 20, 900), readingExample('ab-rand-1', 30, 600)],
    errors: [],
  },
  {
    id: 'wk-zd-konode',
    topic: ZUSTAND,
    title: 'Zustand ablesen und Konode',
    level: 2,
    figures: ['wk-zd:ab-linse-1,anfassen'],
    rules: [],
    formulas: [T`w_S = \frac{c_\alpha - c_0}{c_\alpha - c_S}`, T`w_\alpha = \frac{c_0 - c_S}{c_\alpha - c_S}`],
    memo: 'Liegt der Punkt in einem Feld mit zwei Phasen, zieht man durch ihn eine Waagrechte bis zu den Grenzen des Felds: die Konode. Ihre Enden, nach unten auf die Achse gelotet, sind die Zusammensetzungen der beiden Phasen; die Legierung selbst liegt dazwischen.',
    note: T`Die Schmelze liegt am Ende auf der Liquidus ($c_S$), die Kristalle am Ende auf der Solidus oder Solvus ($c_\alpha$). Die ersten Kristalle beim Abkühlen haben deshalb nicht die Zusammensetzung der Legierung, sondern die der Solidus bei dieser Temperatur.
Beim weiteren Abkühlen wandern Schmelze und Kristalle entlang Liquidus und Solidus. Wie viel von jeder Phase da ist, sagt das Hebelgesetz: Die Formeln oben gelten für $S + \alpha$ mit der Schmelze links (mehr dazu im Thema „Hebelgesetz und Gefüge“).
Ist ein Stoff im festen Zustand unlöslich, endet die Konode auf der Achse des reinen Stoffs. Bei Fe-Pb braucht man keine Konode: Die Anteile der Phasen sind die Massenanteile von Fe und Pb.
In einem Feld mit nur einer Phase gibt es keine Konode: Die Phase hat die Zusammensetzung der Legierung.`,
    when: 'Wenn nach den Zusammensetzungen oder Anteilen der Phasen bei einer Temperatur gefragt ist.',
    examples: [readingExample('ab-linse-1', 60, 1000), readingExample('ab-peritektisch-1', 60, 850)],
    errors: [],
  },
  {
    id: 'wk-zd-typen',
    topic: ZUSTAND,
    title: 'Typen von Zweistoffsystemen',
    level: 1,
    figures: ['wk-zd:typen'],
    rules: [],
    formulas: [],
    memo: 'Wie gut sich zwei Stoffe flüssig und fest ineinander lösen, bestimmt die Form des Diagramms. Den Typ erkennt man an den Waagrechten und an der Form der Liquidus.',
    note: T`Zwei durchgehende Waagrechten bei den Schmelztemperaturen beider Stoffe: flüssig und fest unmischbar wie Öl und Wasser (Fe-Pb; die Fe-Schmelze ist leichter und liegt oben).
Eine Linse ohne Waagrechte: flüssig und fest vollständig mischbar (Cu-Ni). Dafür brauchen beide Stoffe dasselbe Gitter und ähnlich große Atome.
Eine Liquidus wie ein V und darunter eine Waagrechte unter beiden Schmelztemperaturen über die ganze Breite: eutektisch, fest unmischbar (Bi-Cd).
Die eutektische Waagrechte endet vor den Achsen, darunter grenzen Solvuslinien die Mischkristalle ab: eutektisch mit begrenzter Löslichkeit im festen Zustand (Ag-Cu).
Eine Waagrechte zwischen den beiden Schmelztemperaturen, die Liquidus hat kein Minimum: peritektisch.
Ein Sonderfall sind intermetallische Phasen wie $\ce{CuAl2}$: eigenes Gitter, feste Zusammensetzung, fast immer spröde.`,
    when: 'Wenn du bestimmen sollst, zu welchem Typ ein Diagramm gehört.',
    examples: [
      {
        chemTask: 'Ein Diagramm hat unter beiden Schmelztemperaturen eine Waagrechte, die vor den Achsen endet, und darunter zwei Solvuslinien. Welcher Typ ist das?',
        lines: [
          { label: 'Waagrechte unter beiden Schmelztemperaturen: eutektisch' },
          { label: 'Ende vor den Achsen und Solvuslinien: begrenzt löslich im festen Zustand (Randlöslichkeit)' },
        ],
      },
      {
        chemTask: 'Ein Diagramm zeigt nur eine Linse zwischen den beiden Schmelztemperaturen. Was folgt daraus?',
        lines: [{ label: 'Vollständig mischbar, flüssig und fest' }, { label: 'Beide Stoffe haben dasselbe Gitter und ähnlich große Atome' }],
      },
    ],
    errors: [],
  },
]
