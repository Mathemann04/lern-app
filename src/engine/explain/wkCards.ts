import { forceFigureId, machineFigureId, specimenFigureId, tensileFigureId } from '../wk/figures.ts'
import { E_MODULI } from '../wk/materials.ts'
import { leverCases, leverIdOf, structureCases, structureFigureId } from '../wk/generators/hebel.ts'
import { coolingLines, intervalLines } from '../wk/generators/zustand.ts'
import { diagramOf, phaseSystemById, stateAt } from '../wk/phaseDiagram.ts'
import type { Card, ChemCardExample } from './cards.ts'
import { WK_EIGENSCHAFTEN_CARDS } from './wkEigenschaftenCards.ts'

// Lernkarten der Werkstoffkunde (M5), ein Ordner je Thema; seit Schritt 1a „Werkstoffgruppen“ (wk-gruppen). Wissenskarten
// wie in Chemie (Beispiele als Text), Karten mit Rechnungen zeigen Rechnungen des Baukastens (wk/engine.ts, wkCardExample).
// Jeder Denkfehler und jeder Rechenfehler des Themas steht auf einer Karte. In eigenen Worten nach docs/WERKSTOFFKUNDE.md.

const T = String.raw
const GRUPPEN = 'wk-gruppen'
const ZUSTAND = 'wk-zustandsdiagramme'
const HEBEL = 'wk-hebelgesetz'
const ZUG = 'wk-zugversuch'

// Kurven der Karten zum Zugversuch (Schritt 4a-1): feste, erfundene Kennwerte (engine/wk/tensile.ts), ein Baustahl mit und
// eine Aluminiumlegierung ohne ausgeprägte Streckgrenze
const STEEL_CARD = 'b_210_355_330_2_510_18_28_420'
const SMOOTH_CARD = 'a_70_250_300_8_12_260'
// Vergütungsstahl für den Vergleich zweier Kurven (Schritt 4b-2, wie bank/zug4.ts)
const HARD_CARD = 'v_210_780_900_7_12_760'

// Bilder der Karten zum Hebelgesetz (Schritt 3a-1): Lagen aus der Engine (generators/hebel.ts), Arme und Anteile rechnet sie
const system = (id: string) => phaseSystemById(id)!
const LEVER_CARD = leverCases(system('ab-linse-1')).find((lc) => lc.field.id === 'S+alpha' && lc.c0 === 50) ?? leverCases(system('ab-linse-1'))[0]
const PHASES_CARD = leverCases(system('ab-rand-1')).find((lc) => lc.below === 'E' && lc.c0 === 40) ?? leverCases(system('ab-rand-1'))[0]
const STRUCTURE_CARD = structureCases(system('ab-rand-1')).find((sc) => sc.c0 === 40) ?? structureCases(system('ab-rand-1'))[0]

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

// Beispiel zur Abkühlkurve (Schritt 2b-1): Knicke und Haltepunkte rechnet die Engine (coolingEvents), nur erfundene Systeme
function coolingExample(systemId: string, c0: number): ChemCardExample {
  const system = phaseSystemById(systemId)!
  return {
    chemTask: T`Was zeigt die Abkühlkurve der Legierung mit $${c0}\,\%$ B im erfundenen System ${system.a}-${system.b} (Bild oben)?`,
    lines: coolingLines(diagramOf(system), c0).map((label) => ({ label })),
  }
}

// Beispiel zum Erstarrungsintervall (Schritt 2b-2): Beginn, Ende und ΔT rechnet die Engine, nur erfundene Systeme
function intervalExample(systemId: string, c0: number): ChemCardExample {
  const system = phaseSystemById(systemId)!
  return {
    chemTask: T`Wie groß ist das Erstarrungsintervall der Legierung mit $${c0}\,\%$ B im erfundenen System ${system.a}-${system.b}?`,
    lines: intervalLines(diagramOf(system), c0),
  }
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
    errors: [
      'wk-mis-zd-achse',
      'wk-mis-zd-liquidus-solidus',
      'wk-mis-zd-solvus-solidus',
      'wk-mis-zd-mk-gemisch',
      'wk-mis-zd-loeslichkeit-steigt',
      'wk-mis-zd-eutektikum-ohne-waagrechte',
      'wk-mis-zd-ausscheidung-weich',
      'wk-zd-achse-a',
      'wk-zd-hoehe',
      'wk-zd-liquidus-solidus',
      'wk-zd-schmelzpunkt-rein',
      'wk-zd-nur-eine-phase',
      'wk-zd-zwei-statt-eine',
      'wk-zd-seite',
      'wk-zd-waagrechte',
      'wk-zd-feld-verwechselt',
      'wk-zd-linie-liquidus',
      'wk-zd-linie-solidus',
      'wk-zd-linie-solvus',
      'wk-zd-linie-waagrechte',
    ],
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
    errors: [
      'wk-mis-zd-erste-kristalle',
      'wk-mis-zd-konode-enden',
      'wk-mis-zd-rein-zuerst',
      'wk-mis-zd-konode-senkrecht',
      'wk-mis-zd-konode-einphasig',
      'wk-zd-konode-vertauscht',
      'wk-zd-konode-legierung',
    ],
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
    errors: [
      'wk-mis-zd-form-typ',
      'wk-mis-zd-unmischbar-linse',
      'wk-mis-zd-gemeinsame-schmelze',
      'wk-mis-zd-gitter-verschieden',
      'wk-mis-zd-loeslich-schmelzpunkt',
      'wk-mis-zd-metalle-immer',
      'wk-mis-zd-einlagerung',
      'wk-mis-zd-randloeslichkeit',
      'wk-mis-zd-pb-oben',
      'wk-zd-typ-unmischbar',
      'wk-zd-typ-linse',
      'wk-zd-typ-eutektisch',
      'wk-zd-typ-rand',
      'wk-zd-typ-peritektisch',
      'wk-zd-gemeinsame-schmelze',
      'wk-zd-eu-peri',
    ],
  },
  // ---------------------------------------------------------------- Zustandsdiagramme lesen (Schritt 2b-1)
  {
    id: 'wk-zd-begriffe',
    topic: ZUSTAND,
    title: 'Begriffe, Gültigkeit und Kurznamen',
    level: 1,
    rules: [],
    formulas: [T`F = K - P + 1`],
    memo: 'Ein Zustandsdiagramm zeigt, welche Phasen eine Legierung bei jeder Zusammensetzung und Temperatur im Gleichgewicht hat. Eine Phase ist ein in sich gleichartiger Bestandteil, etwa eine Schmelze oder ein Mischkristall.',
    note: T`Das Diagramm gilt nur im Gleichgewicht: bei Normaldruck, sehr langsamer Temperaturänderung, ohne Verunreinigungen und ohne äußere Einflüsse wie Spannungen oder Magnetfelder. Ein schnell abgekühltes Gussteil kann deshalb ein anderes Gefüge haben.
Eine Legierung ist ein Gemisch mehrerer Elemente mit metallischem Charakter. Viele gleich aufgebaute Körner bilden zusammen eine Phase, und ein Mischkristall aus zwei Elementen ist ebenfalls nur eine. Das Eutektikum ist ein Gefüge aus zwei Phasen.
Phasenregel: allgemein $F = K - P + 2$ mit der Zahl der Stoffe $K$ und der Phasen $P$; bei konstantem Druck wie in den Zustandsdiagrammen $F = K - P + 1$. Im Zweistoffsystem hat ein Feld mit einer Phase $F = 2$, eins mit zwei Phasen $F = 1$, eine Waagrechte mit drei Phasen $F = 0$.
Kurznamen: vorn das Grundmetall, dahinter das zweite Element mit seinem Anteil in Gewichtsprozent. CuNi25 ist Kupfer mit $25\,\%$ Nickel, der Rest von $75\,\%$ ist Kupfer.`,
    when: 'Wenn du Begriffe klären, die Phasenregel anwenden oder einen Kurznamen lesen sollst.',
    examples: [
      {
        chemTask: 'Wie viele Freiheitsgrade hat ein Zweistoffsystem bei konstantem Druck auf der eutektischen Waagrechten?',
        lines: [{ label: 'Drei Phasen liegen zugleich vor: Schmelze, α und β' }, { label: 'Phasenregel', latex: T`F = 2 - 3 + 1 = 0` }],
      },
      {
        chemTask: 'Woraus besteht die Legierung AgCu28?',
        lines: [{ label: 'Grundmetall vorn: Silber' }, { label: 'Die Zahl gehört zum Kupfer: 28 % Cu, also 72 % Ag (Gewichtsprozent)' }],
      },
    ],
    errors: [
      'wk-mis-zd-schnell',
      'wk-mis-zd-gueltigkeit',
      'wk-mis-zd-phase-korn',
      'wk-mis-zd-eutektikum-phase',
      'wk-mis-zd-phase-element',
      'wk-mis-zd-phase-abschnitt',
      'wk-mis-zd-phasenregel-2',
      'wk-mis-zd-phasenregel-linie',
      'wk-mis-zd-kurzname',
      'wk-mis-zd-kennwerte',
      'wk-zd-kurzname-anteil',
      'wk-zd-kurzname-atom',
    ],
  },
  {
    id: 'wk-zd-abkuehlkurve',
    topic: ZUSTAND,
    title: 'Abkühlkurve aus dem Diagramm',
    level: 2,
    figures: ['wk-ak:ab-rand-1,c30', 'wk-ak:ab-eutektisch-1,c20'],
    rules: [],
    formulas: [],
    memo: 'Zieh bei der Legierung eine Senkrechte von oben nach unten. Wo sie eine gebogene Linie schneidet, knickt die Abkühlkurve; auf einer Waagrechten bleibt die Temperatur eine Zeit lang stehen (Haltepunkt); an einer Solvus knickt sie nur schwach.',
    note: T`Beim Erstarren wird Kristallisationswärme frei. Erstarrt etwas bei einer festen Temperatur, hält diese Wärme die Temperatur auf: ein Haltepunkt. Erstarrt eine Legierung über einen Bereich, wird die Kurve nur flacher: Knicke an Beginn und Ende.
Reiner Stoff: ein Haltepunkt. Linse: zwei Knicke. Genau eutektische Zusammensetzung: nur ein Haltepunkt. Neben dem eutektischen Punkt: ein Knick (Primärkristalle), dann ein Haltepunkt (der Rest wird Eutektikum). Flüssig und fest unmischbar: zwei Haltepunkte. Im Randfeld: zwei Knicke und, wenn die Senkrechte die Solvus schneidet, ein schwacher Knick; ein Eutektikum gibt es dort nicht.
Umgekehrt baut man ein Diagramm aus Abkühlkurven: Die oberen Knicke ergeben die Liquidus, die unteren die Solidus, die Haltepunkte der reinen Stoffe sind die Endpunkte der Linien.`,
    when: 'Wenn du die Abkühlkurve einer Legierung aus dem Diagramm ablesen oder ein Diagramm aus Abkühlkurven bauen sollst.',
    examples: [coolingExample('ab-rand-1', 30), coolingExample('ab-rand-1', 10)],
    errors: [
      'wk-mis-zd-keine-waerme',
      'wk-mis-zd-legierung-intervall',
      'wk-mis-zd-eutektisch-primaer',
      'wk-mis-zd-eutektikum-hoch',
      'wk-zd-ak-halt-im-intervall',
      'wk-zd-ak-primaer-vergessen',
      'wk-zd-ak-eutektisch-mit-knick',
      'wk-zd-ak-solvus-vergessen',
      'wk-zd-ak-solvus-erfunden',
      'wk-zd-ak-eutektikum-ohne-waagrechte',
      'wk-zd-ak-waagrechte-uebersehen',
      'wk-zd-ak-abschnitt',
    ],
  },
  {
    id: 'wk-zd-peritektikum',
    topic: ZUSTAND,
    title: 'Peritektikum und intermetallische Phasen',
    level: 1,
    figures: ['wk-zd:ab-peritektisch-1'],
    rules: [],
    formulas: [T`S + \alpha \to \beta`],
    memo: 'Auf der peritektischen Waagrechten reagiert die Schmelze mit einer schon vorhandenen festen Phase zu einer neuen. Die Waagrechte liegt zwischen den beiden Schmelztemperaturen, und die Liquidus hat keinen tiefsten Punkt.',
    note: T`Die neue Phase β wächst als Hülle um die alte Phase α, die sich dabei auflöst: alte Phase als Kern, neue als Hülle. Felder: $S$, $\alpha + S$, $\beta + S$, $\alpha$, $\beta$ und $\alpha + \beta$.
Zum Vergleich das Eutektikum: Dort zerfällt eine Schmelze bei einer Temperatur in zwei feste Phasen ($S \to \alpha + \beta$), und die Waagrechte liegt unter beiden Schmelztemperaturen.
Intermetallische Phasen wie $\ce{CuAl2}$ (auch θ-Phase) haben ein eigenes Gitter und eine feste Zusammensetzung und sind fast immer spröde. Scheiden sie sich fein aus einem Mischkristall aus, behindern sie die Versetzungen und machen die Legierung fester.
Presst man einen Aluminium- und einen Kupferblock warm aneinander, wachsen an der Grenze durch Diffusion Schichten intermetallischer Phasen, umso dicker, je länger und heißer.
Auch ein Eutektikum kann eine intermetallische Phase enthalten: Auf der Aluminiumseite des Systems Aluminium-Kupfer erstarrt die Restschmelze zu Aluminium-Mischkristallen und $\ce{Al2Cu}$.
In $\ce{Al2Cu}$ ist jedes dritte Atom ein Kupferatom. Weil Kupferatome schwerer sind als Aluminiumatome, ist ihr Anteil an der Masse (Gewichtsprozent) größer als ihr Anteil an den Atomen (Atomprozent).`,
    when: 'Wenn eine Waagrechte zwischen den Schmelztemperaturen liegt oder nach intermetallischen Phasen gefragt ist.',
    examples: [
      {
        chemTask: 'Eine Legierung trifft beim Abkühlen die peritektische Waagrechte. Was geschieht dort?',
        lines: [{ label: 'Schmelze und α-Mischkristalle reagieren', latex: T`S + \alpha \to \beta` }, { label: 'β wächst als Hülle um die α-Kristalle, die Temperatur bleibt so lange stehen (Haltepunkt)' }],
      },
      {
        chemTask: T`Ist $\ce{CuAl2}$ ein Mischkristall oder eine intermetallische Phase?`,
        lines: [{ label: 'Feste Zusammensetzung mit eigenem Gitter: eine intermetallische Phase' }, { label: 'Deshalb ist sie spröde; fein ausgeschieden macht sie Aluminium fester' }],
      },
    ],
    errors: [
      'wk-mis-zd-peri-unter',
      'wk-mis-zd-eu-peri',
      'wk-mis-zd-peri-fest',
      'wk-mis-zd-intermetallisch-duktil',
      'wk-mis-zd-intermetallisch-beliebig',
      'wk-mis-zd-eutektikum-nur-mk',
      'wk-mis-zd-keine-diffusion',
      'wk-mis-zd-atomprozent',
    ],
  },
  // ---------------------------------------------------------------- Zustandsdiagramme lesen (Schritt 2b-2)
  {
    id: 'wk-zd-erstarrung',
    topic: ZUSTAND,
    title: 'Erstarrungsweg und Erstarrungsintervall',
    level: 2,
    figures: ['wk-zd:ab-eutektisch-1'],
    rules: [],
    formulas: [T`\Delta T = T_\text{Liq} - T_\text{Sol}`],
    memo: 'Den Erstarrungsweg einer Legierung liest man an ihrer Senkrechten von oben nach unten ab: Wo beginnt die Erstarrung, welche Kristalle wachsen zuerst, wo erstarrt die letzte Schmelze? Der Abstand zwischen Beginn und Ende ist das Erstarrungsintervall.',
    note: T`Untereutektisch heißt: weniger B als die eutektische Zusammensetzung $c_E$, die Legierung liegt links vom eutektischen Punkt. Übereutektisch heißt: mehr B, rechts davon. Gemeint ist die Zusammensetzung, nicht die Temperatur.
Untereutektisch, und die Senkrechte trifft die eutektische Waagrechte: An der Liquidus wachsen Primärkristalle der A-Seite, bei Unlöslichkeit im Festen aus reinem A (bei Bi-Cd reines Bismut), bei Randlöslichkeit α-Mischkristalle. Sie entziehen der Schmelze vor allem A, die Restschmelze wird reicher an B und wandert entlang der Liquidus bis $c_E$. Bei $T_E$ erstarrt sie als Eutektikum, darunter liegen Primärkristalle im Eutektikum. Übereutektisch läuft es spiegelbildlich.
Genau eutektisch: Die ganze Schmelze erstarrt bei $T_E$ gleichzeitig zu zwei festen Phasen, einem feinen Gefüge aus Lamellen.
Im Randfeld trifft die Senkrechte die eutektische Waagrechte nicht: Die Legierung erstarrt ganz zu Mischkristallen, ohne Eutektikum. Schneidet sie darunter die Solvus, scheidet sich dort die zweite Kristallart aus.
Erstarrungsintervall: $T_\text{Liq}$ liest man an der Liquidus ab, $T_\text{Sol}$ dort, wo die letzte Schmelze erstarrt, an der Solidus oder auf einer Waagrechten, die die Senkrechte trifft und unter der keine Schmelze mehr übrig ist. Bei genau eutektischer Zusammensetzung ist $\Delta T = 0\,\mathrm{K}$. Eine Temperaturdifferenz ist in Kelvin genauso groß wie in Grad Celsius.`,
    when: 'Wenn du beschreiben sollst, wie eine Legierung erstarrt, oder nach dem Erstarrungsintervall gefragt ist.',
    examples: [intervalExample('ab-eutektisch-1', 30), intervalExample('ab-linse-1', 50)],
    errors: [
      'wk-mis-zd-eutektikum-bereich',
      'wk-mis-zd-untereutektisch-temperatur',
      'wk-mis-zd-unter-ueber',
      'wk-mis-zd-restschmelze',
      'wk-mis-zd-primaer-mk',
      'wk-zd-ende-liquidus',
      'wk-zd-ende-solvus',
      'wk-zd-ende-waagrechte',
      'wk-zd-intervall-kelvin',
      'wk-zd-intervall-null',
      'wk-zd-intervall-temperatur',
    ],
  },
  // ---------------------------------------------------------------- Hebelgesetz und Gefüge (Schritt 3a-1)
  {
    id: 'wk-hebel-gesetz',
    topic: HEBEL,
    title: 'Hebelgesetz',
    level: 1,
    figures: [leverIdOf(LEVER_CARD, { arms: true, shares: true })],
    rules: [],
    formulas: [
      T`a = c_0 - c_\text{links}, \quad b = c_\text{rechts} - c_0`,
      T`w_\text{links} = \frac{b}{a + b}, \quad w_\text{rechts} = \frac{a}{a + b}`,
      T`\frac{m_\text{links}}{m_\text{rechts}} = \frac{b}{a}`,
      T`m_\text{Phase} = w \cdot m`,
    ],
    memo: 'In einem Feld mit zwei Phasen ist die Konode ein Hebel, die Legierung sein Drehpunkt. Die Arme reichen von der Legierung bis zu den Enden. Über Kreuz: Den Anteil einer Phase gibt der Arm, der von ihr weg zeigt, geteilt durch die ganze Konode.',
    note: T`Die Arme heißen nach ihrer Lage: $a$ links vom Drehpunkt ($a = c_0 - c_\text{links}$), $b$ rechts ($b = c_\text{rechts} - c_0$), beide waagrecht in Prozent B gemessen.
Über Kreuz, wie bei einer Wippe: Liegt die Legierung nahe an einem Ende, ist von der Phase dort viel da. Für $S + \alpha$ mit der Schmelze links gilt $w_S = \frac{b}{a + b}$ und $w_\alpha = \frac{a}{a + b}$.
Das Verhältnis der Massen ist Arm durch Arm, $\frac{m_S}{m_\alpha} = \frac{b}{a}$; der Anteil ist Arm durch die ganze Konode. Zwei Anteile ergeben zusammen $100\,\%$.
Probe über die Massenbilanz: $w_S \cdot c_S + w_\alpha \cdot c_\alpha = c_0$, denn das B der Legierung steckt in ihren beiden Phasen.
Grenzfälle: Auf der Grenze zu einem Feld mit einer Phase verschwindet ein Arm, die Legierung besteht ganz aus der Phase dort. In einem Feld mit nur einer Phase braucht man keinen Hebel. Auf einer Waagrechten mit drei Phasen gibt es keine eindeutigen Anteile; man rechnet knapp darüber oder darunter.
Die Masse einer Phase ist ihr Anteil als Dezimalzahl mal die Masse der Legierung.
Nahe einer Linie ist ein Arm kurz, dort verändern schon kleine Ablesefehler das Verhältnis der Massen stark. Rechenaufgaben nennen deshalb die abgelesenen Werte.`,
    when: 'Wenn gefragt ist, wie viel von jeder Phase in einem Zweiphasenfeld vorliegt.',
    examples: [
      { wk: { course: HEBEL, kind: 'arme', level: 1, seed: 1 } },
      { wk: { course: HEBEL, kind: 'verhaeltnis', level: 2, seed: 2 } },
      { wk: { course: HEBEL, kind: 'masse', level: 3, seed: 3 } },
    ],
    errors: [
      'wk-mis-hb-zusammensetzung',
      'wk-mis-hb-einphasig',
      'wk-mis-hb-eigener-arm',
      'wk-mis-hb-achse',
      'wk-mis-hb-temperatur',
      'wk-mis-hb-gleich',
      'wk-mis-hb-anteile-fest',
      'wk-mis-hb-probe',
      'wk-mis-hb-verhaeltnis-anteil',
      'wk-mis-hb-ablesen',
      'wk-mis-hb-linie-ungueltig',
      'wk-mis-hb-masse-summe',
      'wk-mis-hb-summe',
      'wk-mis-hb-arme-seite',
      'wk-mis-hb-masse-ganz',
      'wk-hebel-arme-seite',
      'wk-hebel-arm-ganz',
      'wk-hebel-arme-vertauscht',
      'wk-hebel-verhaeltnis',
      'wk-hebel-durch-100',
      'wk-hebel-anteil-statt-verhaeltnis',
      'wk-hebel-zusammensetzung',
      'wk-hebel-prozent-mal',
    ],
  },
  {
    id: 'wk-hebel-phasen',
    topic: HEBEL,
    title: 'Anteile von α und β',
    level: 2,
    figures: [leverIdOf(PHASES_CARD, { arms: true, shares: true })],
    rules: [],
    formulas: [T`w_\alpha = \frac{c_\beta - c_0}{c_\beta - c_\alpha}, \quad w_\beta = \frac{c_0 - c_\alpha}{c_\beta - c_\alpha}`, T`c_\beta = 100\,\% - x\ \ (\beta \text{ löst } x \text{ Prozent A})`],
    memo: 'Unter der eutektischen Temperatur liegt im Feld α + β eine Konode zwischen den Grenzen der beiden Mischkristalle. Der Hebel daran gibt die Anteile der Phasen α und β, wie in jedem Zweiphasenfeld über Kreuz.',
    note: T`Knapp unter $T_E$ sind die Enden der Konode die Enden der eutektischen Waagrechten: die größten Löslichkeiten $c_{\alpha,\max}$ und $c_{\beta,\max}$. Tiefer liegen sie auf den Solvuslinien.
Die Achse zählt B. Steht die Grenze von β als Anteil von A da, etwa „β löst höchstens $x$ Prozent A“, rechnet man erst um: $c_\beta = 100\,\% - x$. β liegt rechts von α, sein Ende der Konode aber nicht auf der Achse; nur ohne Löslichkeit im Festen endet der Hebel an der Achse.
Genau auf der eutektischen Waagrechten liegen drei Phasen im Gleichgewicht: Dort gibt es keine eindeutigen Anteile, man rechnet knapp darüber oder knapp darunter.
Die Anteile von α und β zählen die ganzen Phasen, auch das α und β im Eutektikum. Wie viel davon Primärkristalle sind, sagt erst der Gefügehebel (Karte „Gefügeanteile“).`,
    when: 'Wenn nach den Anteilen von α und β in einem Feld mit zwei Mischkristallen gefragt ist.',
    examples: [
      { wk: { course: HEBEL, kind: 'alpha-beta', level: 2, seed: 4 } },
      { wk: { course: HEBEL, kind: 'alpha-beta', level: 3, seed: 5 } },
    ],
    errors: ['wk-mis-hb-waagrechte', 'wk-mis-hb-prozent-a', 'wk-mis-hb-enden-fest', 'wk-hebel-prozent-a', 'wk-hebel-bis-achse'],
  },
  {
    id: 'wk-hebel-gefuege',
    topic: HEBEL,
    title: 'Gefügeanteile: Primärkristalle und Eutektikum',
    level: 1,
    figures: [structureFigureId(STRUCTURE_CARD, { arms: true, shares: true })],
    rules: [],
    formulas: [
      T`w_{\alpha,\text{prim}} = \frac{c_E - c_0}{c_E - c_{\alpha,\max}}, \quad w_E = 1 - w_{\alpha,\text{prim}}`,
      T`w_{\beta,\text{prim}} = \frac{c_0 - c_E}{c_{\beta,\max} - c_E}`,
    ],
    memo: 'Direkt unter der eutektischen Temperatur besteht das Gefüge aus Primärkristallen und Eutektikum. Für diese Gefügeanteile endet der Hebel bei der Zusammensetzung des Eutektikums $c_E$, nicht am anderen Rand des Felds.',
    note: T`Untereutektisch (weniger B als $c_E$) wachsen an der Liquidus zuerst Kristalle der linken Seite, übereutektisch der rechten. Das gilt für Legierungen, deren Senkrechte die eutektische Waagrechte trifft; im Randfeld erstarrt eine Legierung ganz zu Mischkristallen, ohne Eutektikum. Die Restschmelze wandert dabei zu $c_E$ und erstarrt auf der Waagrechten als Eutektikum. Danach ist keine Schmelze mehr da.
Der Gefügehebel liegt auf der eutektischen Waagrechten: von den Primärkristallen an der Grenze ihres Felds ($c_{\alpha,\max}$, ohne Löslichkeit im Festen die Achse bei $0\,\%$) bis zum Eutektikum bei $c_E$. Über Kreuz gibt er die Anteile der Primärkristalle und des Eutektikums.
Hauptfalle: Phase und Gefüge verwechseln. Das Eutektikum ist ein Gefüge aus zwei Phasen, keine Phase. Die Phase α steckt in den Primärkristallen und im Eutektikum; ihr Anteil (Hebel über das ganze Feld $\alpha + \beta$) ist deshalb größer als der Anteil der primären α-Mischkristalle.
Bei genau $c_E$ gibt es keine Primärkristalle: Das Gefüge ist ganz Eutektikum.`,
    when: 'Wenn nach den Anteilen von Primärkristallen und Eutektikum gefragt ist.',
    examples: [
      { wk: { course: HEBEL, kind: 'gefuege', level: 2, seed: 6 } },
      { wk: { course: HEBEL, kind: 'gefuege', level: 3, seed: 7 } },
    ],
    errors: [
      'wk-mis-hb-eutektikum-phase',
      'wk-mis-hb-phase-gefuege',
      'wk-mis-hb-ce-ende',
      'wk-mis-hb-unter-ueber',
      'wk-mis-hb-rest-schmelze',
      'wk-mis-hb-alles-eutektikum',
      'wk-hebel-phase-statt-gefuege',
      'wk-hebel-eutektikum-zuerst',
      'wk-hebel-unter-ueber',
    ],
  },
  // ---------------------------------------------------------------- Schritt 3a-2
  {
    id: 'wk-hebel-weg',
    topic: HEBEL,
    title: 'Erstarrungsweg mit Anteilen beschreiben',
    level: 2,
    figures: [`wk-ak:ab-rand-1,c${STRUCTURE_CARD.c0}`],
    rules: [],
    formulas: [T`w_{\alpha,\text{prim}} = \frac{c_E - c_0}{c_E - c_{\alpha,\max}}, \quad w_E = 100\,\% - w_{\alpha,\text{prim}}`],
    memo: 'Den Erstarrungsweg liest man auf der Senkrechten der Legierung von oben nach unten. An jeder Linie ändert sich etwas: Beginn der Erstarrung, Ende, Eutektikum oder Ausscheidung. Zu einem vollständigen Weg gehören die Anteile, die der Hebel liefert.',
    note: T`Untereutektisch, mit Randlöslichkeit: An der Liquidus wachsen die ersten α-Mischkristalle (Primärkristalle). Sie nehmen vor allem A aus der Schmelze; die Restschmelze wird reicher an B und wandert entlang der Liquidus bis $c_E$. Auf der eutektischen Waagrechten erstarrt sie als Eutektikum. Direkt darunter gibt der Gefügehebel die Anteile von Primärkristallen und Eutektikum. Weil die Löslichkeit im Festen beim Abkühlen sinkt, scheidet sich danach aus α etwas β aus und aus β etwas α.
Übereutektisch läuft alles spiegelbildlich: β wächst zuerst, die Restschmelze wird ärmer an B. Ohne Löslichkeit im Festen wachsen reine Kristalle, und unter der Waagrechten ändert sich nichts mehr.
Falle Randfeld: Trifft die Senkrechte die eutektische Waagrechte nicht, ist die Legierung an der Solidus ganz zu einem Mischkristall erstarrt; es entsteht kein Eutektikum. Erst unter der Solvus scheidet sich die andere Phase aus; ihren Anteil gibt der Hebel zwischen den Solvuslinien.
Die Erstarrung einer Legierung läuft über einen Temperaturbereich. In einem eutektischen System erstarren nur die reinen Stoffe und die eutektische Zusammensetzung bei einer Temperatur.`,
    when: 'Wenn beschrieben werden soll, was beim langsamen Abkühlen einer Legierung nacheinander geschieht und wie viel davon entsteht.',
    examples: [
      { wk: { course: HEBEL, kind: 'weg', level: 2, seed: 8 } },
      { wk: { course: HEBEL, kind: 'weg', level: 3, seed: 9 } },
    ],
    errors: [
      'wk-mis-hb-eutektikum-zuerst',
      'wk-mis-hb-weg-waagrecht',
      'wk-mis-hb-sofort',
      'wk-mis-hb-schmelztemperatur',
      'wk-mis-hb-immer-eutektikum',
      'wk-mis-hb-loeslich-steigt',
      'wk-mis-hb-restschmelze-richtung',
      'wk-mis-hb-weg-c0',
      'wk-hebel-weg-legierung',
      'wk-hebel-weg-mischkristall',
      'wk-hebel-weg-restschmelze',
      'wk-hebel-weg-schmelze-fest',
      'wk-hebel-weg-solidus',
      'wk-hebel-weg-ausscheidung',
      'wk-hebel-weg-ausscheidung-ohne',
      'wk-hebel-weg-loeslich-steigt',
      'wk-hebel-weg-rest-erstarrt',
      'wk-hebel-weg-randfeld',
      'wk-hebel-weg-sofort',
    ],
  },
  // ---------------------------------------------------------------- Schritt 3b-1
  {
    id: 'wk-hebel-gefuegebild',
    topic: HEBEL,
    title: 'Gefüge im Bild lesen',
    level: 2,
    figures: [`wk-ak:ab-rand-1,c${STRUCTURE_CARD.c0},gefuege`, 'wk-ak:ab-peritektisch-1,c30,gefuege'],
    rules: [],
    formulas: [T`w_{\alpha,\text{prim}} = \frac{c_E - c_0}{c_E - c_{\alpha,\max}}, \quad w_E = 100\,\% - w_{\alpha,\text{prim}}`],
    memo: 'Ein Gefügebild zeigt, was man im Schliff sähe: welche Kristalle zuerst gewachsen sind, was aus der Restschmelze geworden ist und was sich später ausgeschieden hat. Die Flächen entsprechen den Anteilen, die der Hebel liefert.',
    note: T`So lesen sich die Kreise (schematisch): Kristalle in der Restschmelze (S) wachsen beim Abkühlen; wie viel schon fest ist, gibt der Hebel auf der Konode. Primärkristalle sind die zuerst gewachsenen Körner. Das Eutektikum (E) entsteht zuletzt auf der Waagrechten aus der Restschmelze, als feines Gemenge aus beiden Phasen in Streifen (Lamellen); es bildet keine eigenen großen Körner der einen Phase neben denen der anderen. Punkte in einem Korn sind Ausscheidungen: Mit Randlöslichkeit sinkt die Löslichkeit unter der Solvus, und die andere Phase scheidet sich aus.
Im Randfeld trifft die Senkrechte die eutektische Waagrechte nicht: Die Legierung erstarrt ganz zu Mischkristallen, ohne Eutektikum; darunter kommen nur Ausscheidungen dazu.
Beim Peritektikum bilden Schmelze und α auf der Waagrechten β; β wächst als Hülle um die α-Kristalle, α bleibt als Kern.`,
    when: 'Wenn ein Gefüge zu einer Legierung und Temperatur gewählt oder skizziert werden soll.',
    examples: [
      { wk: { course: HEBEL, kind: 'gefuegebild', level: 2, seed: 12, sub: 'fest' } },
      { wk: { course: HEBEL, kind: 'gefuegebild', level: 3, seed: 13, sub: 'rand' } },
    ],
    errors: ['wk-hebel-gf-koerner', 'wk-hebel-gf-sekundaer', 'wk-hebel-weg-rest-erstarrt', 'wk-hebel-weg-ausscheidung', 'wk-hebel-weg-randfeld', 'wk-hebel-unter-ueber', 'wk-hebel-arme-vertauscht'],
  },
  // ---------------------------------------------------------------- Schritt 3b-2
  {
    id: 'wk-hebel-festigkeit',
    topic: HEBEL,
    title: 'Festigkeit über der Zusammensetzung',
    level: 2,
    figures: ['wk-rm:ab-linse-1', 'wk-rm:ab-rand-2'],
    rules: [],
    formulas: [],
    memo: 'Die Festigkeit langsam abgekühlter Legierungen folgt den Feldern am unteren Rand des Diagramms: Im Mischkristall steigt sie mit dem gelösten Anteil, im Feld mit zwei festen Phasen liegt sie etwa auf einer Geraden, und das feine Eutektikum liegt darüber.',
    note: T`Mischkristall (eine Phase): Gelöste Fremdatome verzerren das Gitter und behindern die Versetzungen (Mischkristallverfestigung). Festigkeit und Härte steigen, Bruchdehnung und elektrische Leitfähigkeit sinken. Gelöst ist der Stoff in der Minderheit: Nahe dem reinen B ist A gelöst, mehr B heißt dort weniger Gelöstes.
Vollständig löslich (Linse): Jedes Metall verfestigt das andere, deshalb liegt das Maximum der Festigkeit zwischen den reinen Metallen.
Zwei feste Phasen (Kristallgemisch): Die Zusammensetzungen der beiden Phasen bleiben gleich, nur ihre Anteile ändern sich mit $c_0$. $R_m$ liegt etwa auf einer Geraden zwischen den Werten an den Grenzen des Felds.
Eutektikum: ein sehr feines Gemenge der beiden Phasen mit vielen Phasengrenzen; es liegt über der Geraden. Seine tiefe Schmelztemperatur erklärt das nicht, entscheidend ist das feine Gefüge.`,
    when: 'Wenn zu einem Zustandsdiagramm der Verlauf der Festigkeit gesucht ist oder begründet werden soll, wie sich die Festigkeit mit der Zusammensetzung ändert.',
    examples: [
      { wk: { course: HEBEL, kind: 'festigkeit', level: 2, seed: 14, sub: 'eutecticSolubility' } },
      { wk: { course: HEBEL, kind: 'festigkeit', level: 3, seed: 15, sub: 'lens' } },
    ],
    errors: [
      'wk-hebel-rm-tal',
      'wk-hebel-rm-gerade',
      'wk-hebel-rm-mk-sinkt',
      'wk-hebel-rm-mk-gerade',
      'wk-hebel-rm-wie-mk',
      'wk-hebel-rm-feld',
      'wk-hebel-rm-seite',
      'wk-hebel-rm-geloest',
      'wk-mis-hb-rm-weicher',
      'wk-mis-hb-rm-ohne',
      'wk-mis-hb-rm-zwischen',
      'wk-mis-hb-rm-schmelz',
      'wk-mis-hb-rm-wie-mk',
      'wk-mis-hb-rm-fein',
      'wk-mis-hb-rm-dehnung',
      'wk-mis-hb-rm-leitung',
      'wk-mis-hb-rm-anteile',
      'wk-mis-hb-rm-geloest',
      'wk-mis-hb-rm-phase',
      'wk-mis-hb-rm-spitze',
    ],
  },
  {
    id: 'wk-hebel-prozent',
    topic: HEBEL,
    title: 'Gewichts- und Atomprozent',
    level: 2,
    rules: [],
    formulas: [
      T`x_\mathrm{B} = \frac{w_\mathrm{B} / M_\mathrm{B}}{w_\mathrm{A} / M_\mathrm{A} + w_\mathrm{B} / M_\mathrm{B}}`,
      T`w_\mathrm{B} = \frac{x_\mathrm{B} \cdot M_\mathrm{B}}{x_\mathrm{A} \cdot M_\mathrm{A} + x_\mathrm{B} \cdot M_\mathrm{B}}`,
    ],
    memo: 'Gewichtsprozent zählen den Anteil an der Masse, Atomprozent den Anteil an der Zahl der Atome. Umgerechnet wird über die Molmassen: von der Masse zur Stoffmenge durch die Molmasse teilen, zurück malnehmen.',
    note: T`Zustandsdiagramme und Kurznamen nennen Gewichtsprozent: CuSn8 enthält $8\,\%$ Zinn nach der Masse.
Gewichts- in Atomprozent: Man nimmt $100\,\mathrm{g}$ Legierung an, teilt die Masse jedes Stoffs durch seine eigene Molmasse und erhält die Stoffmengen. Der gefragte Stoff durch die Summe beider ist der Atomanteil.
Atom- in Gewichtsprozent: Man nimmt $100\,\mathrm{mol}$ Atome an, nimmt jede Stoffmenge mit ihrer Molmasse mal und teilt die Masse des gefragten Stoffs durch die Summe. Bei einer intermetallischen Phase wie $\ce{Al2Cu}$ liefert die Formel die Atomprozent: Ein Atom von drei ist Kupfer.
Probe: Der Stoff mit der größeren Molmasse hat mehr Gewichts- als Atomprozent, denn jedes seiner Atome bringt viel Masse mit.`,
    when: 'Wenn eine Zusammensetzung in der anderen Zählweise gebraucht wird, etwa für eine intermetallische Phase oder ein Diagramm in Atomprozent.',
    examples: [
      { wk: { course: HEBEL, kind: 'prozent', level: 2, seed: 10 } },
      { wk: { course: HEBEL, kind: 'prozent', level: 3, seed: 11, sub: 'formel' } },
    ],
    errors: [
      'wk-mis-hb-at-gleich',
      'wk-mis-hb-at-vertauscht',
      'wk-mis-hb-at-richtung',
      'wk-mis-hb-at-verhaeltnis',
      'wk-hebel-at-gleich',
      'wk-hebel-at-richtung',
      'wk-hebel-at-molmasse',
      'wk-hebel-at-masse',
      'wk-hebel-at-verhaeltnis',
      'wk-hebel-at-anderer',
    ],
  },
  // ---------------------------------------------------------------- Zugversuch: Maschine und Ablauf (Schritt 4a-2c)
  {
    id: 'wk-zv-maschine',
    topic: ZUG,
    title: 'Zugprüfmaschine und Ablauf',
    level: 1,
    figures: [machineFigureId(), machineFigureId('ablauf')],
    rules: [],
    formulas: [T`\sigma = \frac{F}{S_0}`, T`\varepsilon = \frac{\Delta L}{L_0}`],
    memo: 'Die Fahrtraverse fährt gleichmäßig und zieht an der Probe, die untere Traverse steht fest. Die Kraftmesszelle misst die Kraft, das Extensometer die Verlängerung an der Messlänge; Spannung und Dehnung rechnet die Software daraus. Ablauf: Probe prüfen, einspannen, Extensometer ansetzen, ziehen und messen, auswerten.',
    note: T`Der Lastrahmen aus Sockel, Säulen und Kopfstück trägt Traversen und Antrieb und nimmt die Prüfkraft auf. Der Motor treibt die Fahrtraverse an (Ergänzung: meist über Spindeln in den Säulen), die Steuerung regelt ihn, mit der Handbedienung fährt man die Traverse beim Einrichten von Hand.
Die Probe hängt zwischen zwei Spannzeugen; die halten nur fest und messen nichts. Die Kraftmesszelle sitzt in der Kette zwischen Fahrtraverse und oberem Spannzeug: Durch sie geht die ganze Zugkraft $F$. Das Extensometer greift mit zwei Schneiden an der Messlänge $L_0$ an und misst nur deren Verlängerung $\Delta L$; der Weg der Traverse enthielte auch, was Köpfe, Spannzeug und Rahmen nachgeben (Ergänzung).
Die Software zeichnet $F$ und $\Delta L$ auf und macht daraus mit $S_0$ und $L_0$ die σ-ε-Kurve. Die Traverse fährt gleichmäßig, die Kraft aber nicht: Sie steigt elastisch steil, beim Fließen langsam und fällt nach dem Maximum, wenn die Probe einschnürt.
Die Schutztür schützt die Menschen vor Bruchstücken (Ergänzung: Beim Bruch federn Probe und Maschine schlagartig zurück).`,
    when: 'Wenn nach den Teilen der Zugprüfmaschine, ihren Aufgaben oder dem Ablauf des Zugversuchs gefragt ist.',
    examples: [
      { wk: { course: ZUG, kind: 'zv-maschine', level: 1, seed: 1, sub: 'beschriften' } },
      { wk: { course: ZUG, kind: 'zv-maschine', level: 2, seed: 2, sub: 'tippen' } },
      { wk: { course: ZUG, kind: 'zv-maschine', level: 3, seed: 3, sub: 'teil' } },
    ],
    errors: [
      'wk-mis-zv-ma-misst-spannung',
      'wk-mis-zv-ma-kraft-weg',
      'wk-mis-zv-ma-traversenweg',
      'wk-mis-zv-ma-beide-fahren',
      'wk-mis-zv-ma-spannzeug-misst',
      'wk-mis-zv-ma-extenso-vorher',
      'wk-mis-zv-ma-pruefen-spaet',
      'wk-mis-zv-ma-kraft-konstant',
      'wk-mis-zv-ma-schutz',
      'wk-zv-ma-traverse',
      'wk-zv-ma-kraft-weg',
      'wk-zv-ma-spannzeug',
      'wk-zv-ma-rahmen',
      'wk-zv-ma-antrieb',
      'wk-zv-ma-bedienung',
      'wk-zv-ma-verwechselt',
    ],
  },
  // ---------------------------------------------------------------- Zugversuch: Proben und Schraubenklassen (Schritt 4b-1)
  {
    id: 'wk-zv-proben',
    topic: ZUG,
    title: 'Proben und Proportionalstäbe',
    level: 1,
    figures: [specimenFigureId('beide', {}, true), specimenFigureId('flach', { a0: 4, b0: 20, l0: 50.5 })],
    rules: [],
    formulas: [T`\text{kurz: } L_0 = 5\,d_0 = 5{,}65\sqrt{S_0}`, T`\text{lang: } L_0 = 10\,d_0 = 11{,}3\sqrt{S_0}`, T`\text{Flachprobe: } S_0 = a_0 \cdot b_0`],
    memo: 'Rundproben haben Gewindeköpfe, Flachproben Schulterköpfe. Die Köpfe sind dicker, damit die Probe im Prüfbereich bricht und nicht im Spannzeug. Die Messlänge liegt zwischen zwei Marken im Prüfbereich. Beim Proportionalstab hängt sie an der Dicke der Probe: kurz fünfmal, lang zehnmal der Durchmesser.',
    note: T`Bei Rundproben gibt es beide Formen: $5\,d_0$ und $5{,}65\sqrt{S_0}$ liefern fast dieselbe Länge, denn $\sqrt{S_0} = d_0\sqrt{\pi/4} \approx 0{,}886\,d_0$. Flachproben haben keinen Durchmesser; für sie gilt nur die Form mit dem Querschnitt $S_0 = a_0 \cdot b_0$ aus Dicke und Breite. Fünfmal die Breite wäre falsch, denn die Dicke gehört mit zum Querschnitt.
Warum überhaupt Proportionalstäbe (Ergänzung)? Bis zur Höchstkraft dehnt sich die Probe überall gleich, danach nur an der Einschnürung. Bindet man die Messlänge an die Dicke, fällt die Einschnürung bei dicken und dünnen Proben gleich ins Gewicht, und die Bruchdehnungen werden vergleichbar. Der Index nennt den Stab: $A_5$ beim kurzen, $A_{10}$ beim langen; $A_{10}$ ist meist kleiner.
Zugfestigkeit und Streckgrenze hängen nicht von Form und Größe der Probe ab: Sie sind Spannungen, also auf den Querschnitt bezogen.`,
    when: 'Wenn die Messlänge einer Probe, ihr Querschnitt oder die Bruchdehnung eines Proportionalstabs gefragt ist.',
    examples: [
      { wk: { course: ZUG, kind: 'zv-messlaenge', level: 1, seed: 1, sub: 'rund' } },
      { wk: { course: ZUG, kind: 'zv-messlaenge', level: 2, seed: 2, sub: 'flach' } },
      { wk: { course: ZUG, kind: 'zv-messlaenge', level: 3, seed: 3, sub: 'bruch' } },
    ],
    errors: [
      'wk-mis-zv-pr-ganze-probe',
      'wk-mis-zv-pr-kopf-fest',
      'wk-mis-zv-pr-flach-5b',
      'wk-mis-zv-pr-faktor',
      'wk-mis-zv-pr-ohne-wurzel',
      'wk-mis-zv-pr-form-rm',
      'wk-zv-pr-lang-kurz',
      'wk-zv-pr-wurzel-d',
      'wk-zv-pr-radius',
      'wk-zv-pr-umgestellt',
      'wk-zv-pr-umfang',
      'wk-zv-pr-kreis',
      'wk-zv-pr-breite-quadrat',
      'wk-zv-pr-breite',
      'wk-zv-pr-ohne-wurzel',
      'wk-zv-pr-faktor-rund',
    ],
  },
  {
    id: 'wk-zv-schrauben',
    topic: ZUG,
    title: 'Festigkeitsklassen von Schrauben',
    level: 1,
    rules: [],
    formulas: [T`x.y: \quad R_m = 100 \cdot x\ \mathrm{N/mm^2}`, T`R_e = 10 \cdot x \cdot y\ \mathrm{N/mm^2}`, T`\frac{R_e}{R_m} = \frac{y}{10}`],
    memo: 'Die Klasse x.y auf dem Kopf einer Schraube ist keine Kommazahl, sondern zwei Angaben: Die erste Zahl nennt die Zugfestigkeit in Hundertern N/mm², die zweite das Verhältnis von Streckgrenze zu Zugfestigkeit in Zehnteln. Belasten darf man eine Schraube höchstens bis zur Streckgrenze; darüber fließt sie und längt sich bleibend.',
    note: T`Beispiel 8.8: $R_m = 100 \cdot 8 = 800\,\mathrm{N/mm^2}$, $\frac{R_e}{R_m} = 0{,}8$, also $R_e = 640\,\mathrm{N/mm^2}$, nicht 880. Rückwärts: $x = \frac{R_m}{100}$ und $y = 10 \cdot \frac{R_e}{R_m}$.
Die Klasse beschreibt den Werkstoff, nicht die Größe der Schraube; sie nennt auch keine Dehnung.
Auslegen: Die größte Kraft bis zur Streckgrenze ist $F = R_e \cdot S_0$. Wer mit $R_m$ rechnet, bekommt eine Schraube, die sich längst bleibend gelängt hat; reißen würde sie erst bei $R_m$. Bei den festen Klassen ab 8.8 ist $R_e$ eine Dehngrenze $R_{p0,2}$, dort bleiben schon $0{,}2\,\%$ (Ergänzung). Um eine Klasse zu wählen, vergleicht man die Spannung $\sigma = \frac{F}{S_0}$ mit $R_e$ jeder Klasse. Die erste Zahl allein ordnet nicht nach der Streckgrenze: 4.8 hat mit $320\,\mathrm{N/mm^2}$ eine höhere als 5.6 mit $300\,\mathrm{N/mm^2}$.
Ein kleines Streckgrenzenverhältnis heißt viel Abstand zwischen Fließbeginn und Höchstkraft: Der Werkstoff lässt sich gut umformen.`,
    when: 'Wenn eine Festigkeitsklasse x.y gelesen, aus Kennwerten bestimmt oder für eine Last gewählt werden soll.',
    examples: [
      { wk: { course: ZUG, kind: 'zv-schraube', level: 1, seed: 1, sub: 'lesen' } },
      { wk: { course: ZUG, kind: 'zv-schraube', level: 2, seed: 2, sub: 'zurueck' } },
      { wk: { course: ZUG, kind: 'zv-schraube', level: 3, seed: 3, sub: 'auswahl' } },
    ],
    errors: [
      'wk-mis-zv-sk-880',
      'wk-mis-zv-sk-erste-streck',
      'wk-mis-zv-sk-zweite-dehnung',
      'wk-mis-zv-sk-groesse',
      'wk-mis-zv-sk-bis-rm',
      'wk-mis-zv-sk-re-reisst',
      'wk-zv-sk-zahl',
      'wk-zv-sk-vertauscht',
      'wk-zv-sk-faktor',
      'wk-zv-sk-kehrwert',
      'wk-zv-sk-y-streck',
      'wk-zv-sk-y-zehntel',
      'wk-zv-sk-y-rest',
      'wk-zv-sk-nach-rm',
      'wk-zv-sk-zu-schwach',
    ],
  },
  {
    id: 'wk-zv-umrechnen',
    topic: ZUG,
    title: 'Kraft und Verlängerung verschiedener Proben',
    level: 1,
    figures: [forceFigureId(STEEL_CARD, [{ s0: 50, l0: 50 }, { s0: 100, l0: 50 }, { s0: 50, l0: 100 }], 'max')],
    rules: [],
    formulas: [T`F = \sigma \cdot S_0`, T`\Delta L = \varepsilon \cdot L_0`, T`\frac{F_B}{F_A} = \frac{S_{0,B}}{S_{0,A}}, \quad \frac{\Delta L_B}{\Delta L_A} = \frac{L_{0,B}}{L_{0,A}}`],
    memo: 'Proben aus demselben Werkstoff haben dieselbe σ-ε-Kurve. An derselben Stelle der Kurve haben sie dieselbe Spannung und Dehnung: k-facher Querschnitt heißt k-fache Kraft, k-fache Messlänge k-fache Verlängerung. Das gilt bis zur Höchstkraft.',
    note: T`Der Querschnitt gehört zur Kraft, die Messlänge zur Verlängerung, nie über Kreuz. Hat B einen anderen Durchmesser, wächst die Fläche mit dem Quadrat: doppelter Durchmesser, vierfache Fläche und vierfache Kraft. Ist nur ein Maß anders, bleibt die andere Größe gleich.
Im Bild steigt die Kraft-Verlängerungs-Kurve einer dicken Probe steiler als die einer dünnen; „Spannung und Dehnung“ zeigt, dass beide als σ-ε-Kurve aufeinanderliegen. Der E-Modul gehört zum Werkstoff, nicht zur Probe.
Nach der Höchstkraft schnürt die Probe nur an einer Stelle ein. Dieses Stück wird bei längerer Messlänge nicht länger, darum wächst die Verlängerung bis zum Bruch nicht mehr mit $L_0$ (Ergänzung).`,
    when: 'Wenn aus Kraft und Verlängerung einer Probe die Werte einer anderen Probe aus demselben Werkstoff gefragt sind.',
    examples: [
      { wk: { course: ZUG, kind: 'zv-umrechnen', level: 1, seed: 1 } },
      { wk: { course: ZUG, kind: 'zv-umrechnen', level: 2, seed: 2 } },
      { wk: { course: ZUG, kind: 'zv-umrechnen', level: 3, seed: 3 } },
    ],
    errors: [
      'wk-mis-zv-kv-steifer',
      'wk-mis-zv-kv-bis-bruch',
      'wk-mis-zv-kv-dicker-laenger',
      'wk-zv-kv-gleich',
      'wk-zv-kv-umgekehrt',
      'wk-zv-kv-vertauscht',
      'wk-zv-kv-beide',
      'wk-zv-kv-quadrat',
      'wk-zv-kv-durchmesser',
    ],
  },
  // ---------------------------------------------------------------- Zugversuch: Werkstoffe vergleichen (Schritt 4b-2)
  {
    id: 'wk-zv-vergleich',
    topic: ZUG,
    title: 'Zwei Werkstoffe vergleichen',
    level: 1,
    figures: [`wk-vg:${STEEL_CARD},${HARD_CARD},flaeche`, `wk-vg:${STEEL_CARD},${SMOOTH_CARD},anfang`],
    rules: [],
    formulas: [T`\text{Streckgrenzenverhältnis} = \frac{R_{eH}}{R_m} \ \text{bzw.} \ \frac{R_{p0,2}}{R_m}`, T`\text{Fläche unter der Kurve} = \text{Arbeit je Volumen bis zum Bruch}`],
    memo: 'Jedes Merkmal steht an einer eigenen Stelle der σ-ε-Kurve. Fester: höheres Maximum. Steifer: steilere Hookesche Gerade, also größerer E-Modul. Besser umformbar: größere Bruchdehnung und kleineres Streckgrenzenverhältnis. Zäher: mehr Fläche unter der Kurve.',
    note: T`Die Gerade am Anfang ist maßstäblich fast senkrecht. Um die Steifigkeit zu vergleichen, schaltet man im Bild auf „Anfang“. Zwei Stähle verschiedener Festigkeit haben dieselbe Gerade: Sie sind gleich steif.
Die Fläche unter der Kurve ist Spannung mal Dehnung, also Arbeit je Volumen bis zum Bruch. Höhe und Länge zählen zusammen: Ein sehr fester Werkstoff, der früh bricht, kann weniger zäh sein als ein weicherer, der sich weit dehnt.
Umformen braucht Spielraum zwischen Fließbeginn und Einschnürung: Eine Streckgrenze dicht unter $R_m$ (Verhältnis nahe 1) ist ungünstig.`,
    when: 'Wenn zwei σ-ε-Kurven verglichen werden: Welcher Werkstoff ist fester, steifer, besser umformbar, zäher?',
    examples: [
      { wk: { course: ZUG, kind: 'zv-vergleich', level: 1, seed: 1 } },
      { wk: { course: ZUG, kind: 'zv-vergleich', level: 2, seed: 2 } },
      { wk: { course: ZUG, kind: 'zv-vergleich', level: 3, seed: 3 } },
    ],
    errors: [
      'wk-mis-zv-vg-steif-zaeh',
      'wk-mis-zv-vg-fest-dehnung',
      'wk-mis-zv-vg-zaeh-fest',
      'wk-mis-zv-vg-zaeh-hart',
      'wk-mis-zv-vg-zaeh-dehnung',
      'wk-mis-zv-vg-umform-fest',
      'wk-zv-vg-fest-dehnung',
      'wk-zv-vg-fest-steigung',
      'wk-zv-vg-steif-fest',
      'wk-zv-vg-steif-dehnung',
      'wk-zv-vg-umform-fest',
      'wk-zv-vg-umform-verhaeltnis',
      'wk-zv-vg-zaeh-fest',
      'wk-zv-vg-zaeh-dehnung',
      'wk-zv-vg-zaeh-steif',
      'wk-zv-vg-gleich',
      'wk-zv-vg-merkmal',
      'wk-zv-vg-verh-abstand',
    ],
  },
  {
    id: 'wk-zv-klassen',
    topic: ZUG,
    title: 'Keramik, Metall und Thermoplast',
    level: 1,
    figures: ['wk-wkl:kmt,v0,namen'],
    rules: [],
    formulas: [T`E: \ \text{Keramik} > \text{Metall} > \text{Kunststoff}`, T`\text{Bruchdehnung}: \ \text{Kunststoff} > \text{Metall} > \text{Keramik}`],
    memo: 'Keramik: steile Gerade bis zum Bruch, ohne Fließen, also steif und spröde. Metall: steil, dann Fließen, Verfestigung und Einschnürung. Thermoplast: flach, niedrig und sehr weit dehnbar.',
    note: T`Beim E-Modul und bei der Bruchdehnung sind die Reihenfolgen genau umgekehrt: Steif heißt nicht zäh.
Die Zugfestigkeit eines Kunststoffs liegt etwa eine Zehnerpotenz unter der eines Metalls. Keramik und Metall liegen in derselben Größenordnung; ihre Bereiche überlappen, darum gibt es zwischen ihnen keine feste Reihenfolge.
Das Bild ist schematisch: ohne Zahlen und nicht maßstäblich. Maßstäblich reichte der Thermoplast viel weiter nach rechts.`,
    when: 'Wenn eine σ-ε-Kurve einer Werkstoffklasse zugeordnet oder die Klassen verglichen werden sollen.',
    examples: [
      { wk: { course: ZUG, kind: 'zv-klassen', level: 1, seed: 1 } },
      { wk: { course: ZUG, kind: 'zv-klassen', level: 2, seed: 2 } },
    ],
    errors: [
      'wk-mis-zv-kl-kunststoff-fest',
      'wk-mis-zv-kl-dehnung-steif',
      'wk-mis-zv-kl-keramik-verformt',
      'wk-mis-zv-kl-sproede-weich',
      'wk-zv-kl-keramik-metall',
      'wk-zv-kl-metall-kunststoff',
      'wk-zv-kl-keramik-kunststoff',
      'wk-zv-kl-steif',
      'wk-zv-kl-dehnbar',
      'wk-zv-kl-sproede',
      'wk-zv-kl-fest',
    ],
  },
  {
    id: 'wk-zv-bruch',
    topic: ZUG,
    title: 'Spröd- und Verformungsbruch',
    level: 1,
    figures: ['wk-bruch:beide'],
    rules: [],
    formulas: [T`Z = \frac{S_0 - S_u}{S_0} \cdot 100\,\%`],
    memo: 'Sprödbruch: glatte Bruchfläche quer zur Zugrichtung, kaum Einschnürung, die Brucheinschnürung Z liegt nahe bei 0 %. Verformungsbruch: deutliche Einschnürung, zerklüftete Bruchfläche, großes Z.',
    note: T`Ein spröder Werkstoff bricht, ohne sich vorher bleibend zu verformen. Darum ist der Sprödbruch gefährlich: Er kündigt sich nicht an. Ein zäher Werkstoff verformt sich vorher sichtbar, er längt sich und schnürt ein.
Eine große Brucheinschnürung zeigt also einen zähen Werkstoff, keinen spröden.`,
    when: 'Wenn eine Bruchstelle gedeutet oder ein Werkstoff nach seinem Bruchverhalten gewählt werden soll.',
    examples: [
      {
        chemTask: 'Eine Probe ist glatt und quer gebrochen, an der Bruchstelle so dick wie vorher. Was für ein Bruch?',
        lines: [{ label: T`Sprödbruch: keine Einschnürung, $Z \approx 0\,\%$` }, { label: 'Der Werkstoff hat sich vor dem Bruch kaum bleibend verformt.' }],
      },
      {
        chemTask: 'Eine Probe ist zur Bruchstelle hin deutlich dünner geworden. Was für ein Bruch?',
        lines: [{ label: T`Verformungsbruch: deutliche Einschnürung, großes $Z$` }, { label: 'Der Werkstoff ist zäh, der Bruch hat sich angekündigt.' }],
      },
    ],
    errors: ['wk-mis-zv-br-sproede-einschnuerung', 'wk-mis-zv-br-verformt-glatt', 'wk-mis-zv-br-warnung'],
  },
  {
    id: 'wk-zv-wahre',
    topic: ZUG,
    title: 'Nenn- und wahre Spannung',
    level: 3,
    figures: [`wk-ws:${STEEL_CARD},z60`],
    rules: [],
    formulas: [T`\sigma = \frac{F}{S_0}, \quad \sigma_w = \frac{F}{S}`, T`\frac{\sigma_w}{\sigma} = \frac{S_0}{S} = \left(\frac{d_0}{d}\right)^2`, T`\text{beim Bruch: } S_u = S_0 \cdot (1 - Z), \quad \frac{\sigma_w}{\sigma} = \frac{1}{1 - Z}`],
    memo: 'Die Nennspannung teilt die Kraft immer durch den Querschnitt vor dem Versuch, die wahre Spannung durch den Querschnitt, den die Probe gerade hat. Weil die Probe beim Dehnen dünner wird, liegt die wahre Spannung darüber.',
    note: T`Nach $R_m$ fällt die Nennspannung, weil der Querschnitt in der Einschnürung schnell kleiner wird. Die wahre Spannung im kleinsten Querschnitt steigt dagegen bis zum Bruch weiter: Der Werkstoff wird nicht schwächer.
Um wie viel Prozent die wahre Spannung höher liegt, bezieht sich auf die Nennspannung: $\frac{\sigma_w}{\sigma} - 1$. Beim Bruch mit $Z = 20\,\%$ ist die wahre Spannung $1{,}25$-mal so groß, also um $25\,\%$ höher, nicht um $20\,\%$.
Die wahre Kurve im Bild folgt einem einfachen Modell der App; gemessen wird sie mit dem Querschnitt im Augenblick.`,
    when: 'Wenn die Spannung in der Einschnürung oder beim Bruch mit dem wirklichen Querschnitt gefragt ist.',
    examples: [{ wk: { course: ZUG, kind: 'zv-wahre', level: 3, seed: 1 } }, { wk: { course: ZUG, kind: 'zv-wahre', level: 3, seed: 4 } }],
    errors: [
      'wk-mis-zv-ws-gleich',
      'wk-mis-zv-ws-kleiner',
      'wk-mis-zv-ws-s0',
      'wk-mis-zv-ws-z-prozent',
      'wk-zv-ws-s0',
      'wk-zv-ws-vertauscht',
      'wk-zv-ws-durchmesser',
      'wk-zv-ws-prozent-bezug',
      'wk-zv-ws-faktor',
      'wk-zv-ws-z-rest',
      'wk-zv-ws-z-durchmesser',
      'wk-zv-ws-mal',
    ],
  },
  {
    id: 'wk-zv-gleiche-last',
    topic: ZUG,
    title: 'Gleiche Last, anderer Werkstoff',
    level: 3,
    figures: [`wk-vg:${STEEL_CARD},${SMOOTH_CARD},anfang`],
    rules: [],
    formulas: [T`\Delta l = \frac{F \cdot l}{S \cdot E}`, T`\Delta l_B = \Delta l_A \cdot \frac{E_A}{E_B} \quad \text{(gleiche Maße)}`, T`d_B = d_A \cdot \sqrt{\frac{E_A}{E_B}} \quad \text{(gleiche Verlängerung)}`],
    memo: 'Gleiche Last auf gleichen Querschnitt gibt gleiche Spannung, aber nicht gleiche Dehnung: ε = σ/E. Ein Werkstoff mit kleinerem E-Modul dehnt sich weiter, genau im umgekehrten Verhältnis der E-Moduln.',
    note: T`Soll sich der Stab aus dem weicheren Werkstoff nicht weiter verlängern, braucht er einen größeren Querschnitt: $S \cdot E$ muss gleich bleiben. Der Durchmesser wächst dabei nur mit der Wurzel. Ist der zweite Stab auch länger, verlängert er sich zusätzlich im Verhältnis der Längen.
Im elastischen Bereich zählt nur der E-Modul, nicht die Festigkeit: Eine Aluminiumlegierung ($${E_MODULI.aluminium}\,\mathrm{GPa}$) dehnt sich bei gleicher Spannung dreimal so weit wie Stahl ($${E_MODULI.stahl}\,\mathrm{GPa}$).`,
    when: 'Wenn ein Bauteil unter derselben Last aus einem anderen Werkstoff gefertigt werden soll.',
    examples: [{ wk: { course: ZUG, kind: 'zv-gleiche-last', level: 3, seed: 1 } }, { wk: { course: ZUG, kind: 'zv-gleiche-last', level: 3, seed: 2 } }],
    errors: ['wk-mis-zv-gl-gleich', 'wk-zv-gl-umgekehrt', 'wk-zv-gl-gleich', 'wk-zv-gl-ohne-wurzel', 'wk-zv-gl-laenge'],
  },
  // ---------------------------------------------------------------- Zugversuch (Schritt 4a-1)
  {
    id: 'wk-zv-hooke',
    topic: ZUG,
    title: 'Spannung, Dehnung und Hookesches Gesetz',
    level: 1,
    rules: [],
    formulas: [
      T`\sigma = \frac{F}{S_0}, \quad S_0 = \frac{\pi d_0^2}{4}`,
      T`\varepsilon = \frac{\Delta L}{L_0}`,
      T`\sigma = E \cdot \varepsilon \quad \text{(nur bis zur Streckgrenze)}`,
      T`\Delta l = \frac{F \cdot l_0}{S_0 \cdot E}`,
    ],
    memo: 'Die Spannung ist die Kraft bezogen auf den Querschnitt vor dem Versuch, die Dehnung die Verlängerung bezogen auf die Anfangslänge. So ergeben dicke und dünne, lange und kurze Proben dieselbe Kurve. Auf der Geraden am Anfang gilt das Hookesche Gesetz: Spannung gleich E-Modul mal Dehnung.',
    note: T`Einheiten: Spannung in $\mathrm{N/mm^2}$ (gleich $\mathrm{MPa}$), Kraft dafür in Newton ($1\,\mathrm{kN} = 1000\,\mathrm{N}$), E-Modul meist in $\mathrm{GPa}$ ($1\,\mathrm{GPa} = 1000\,\mathrm{N/mm^2}$). Die Dehnung hat keine Einheit; in Prozent wird sie mit $100\,\%$ malgenommen, in Formeln setzt man sie als Zahl ein ($0{,}15\,\% = 0{,}0015$).
Kreisquerschnitt: $\frac{\pi d^2}{4}$ mit dem Durchmesser oder $\pi r^2$ mit dem Radius. Doppelter Durchmesser gibt den vierfachen Querschnitt.
Warum Spannung und Dehnung: Doppelter Querschnitt braucht die doppelte Kraft für dieselbe Verlängerung, doppelte Länge verlängert sich bei derselben Kraft doppelt so viel. Bezogen auf Querschnitt und Länge bleibt eine einzige σ-ε-Kurve, die den Werkstoff beschreibt.
Der E-Modul ist die Steigung der Hookeschen Geraden: Er sagt, wie steif ein Werkstoff ist, nicht wie fest. Bei gleicher Spannung dehnt sich ein Werkstoff mit kleinerem E-Modul stärker ($\varepsilon = \frac{\sigma}{E}$).
Das Hookesche Gesetz gilt nur bis zur Streckgrenze. Wer mit ihm rechnet, prüft zuerst, ob die Spannung darunter liegt; die Zugfestigkeit ist dafür die falsche Grenze.
Soll sich ein Bauteil nicht bleibend verformen, rechnet man mit der Streckgrenze: größte Kraft $F_\text{max} = R_e \cdot S_0$, kleinster Querschnitt $S_\text{min} = \frac{F}{R_e}$, kleinster Durchmesser $d_\text{min} = \sqrt{\frac{4\,S_\text{min}}{\pi}}$.
Härte ist etwas anderes: der Widerstand gegen das Eindringen eines härteren Körpers.`,
    when: 'Wenn aus Kraft und Querschnitt eine Spannung, aus Längen eine Dehnung oder im elastischen Bereich eine Verlängerung gefragt ist.',
    examples: [
      { wk: { course: ZUG, kind: 'zv-hooke', level: 1, seed: 1, sub: 'spannung' } },
      { wk: { course: ZUG, kind: 'zv-hooke', level: 2, seed: 2, sub: 'rund' } },
      { wk: { course: ZUG, kind: 'zv-hooke', level: 3, seed: 3, sub: 'kraft' } },
    ],
    errors: [
      'wk-mis-zv-steif-fest',
      'wk-mis-zv-spannung-kraft',
      'wk-mis-zv-spannung-dehnung',
      'wk-mis-zv-dehnung-einheit',
      'wk-mis-zv-dehnung-kehrwert',
      'wk-mis-zv-neue-laenge',
      'wk-mis-zv-querschnitt-bruch',
      'wk-mis-zv-querschnitt-linear',
      'wk-mis-zv-spannung-mal',
      'wk-mis-zv-kraftkurve',
      'wk-mis-zv-doppelte-laenge',
      'wk-mis-zv-e-dehnung',
      'wk-mis-zv-e-festigkeit',
      'wk-mis-zv-hooke-ueberall',
      'wk-mis-zv-elastisch-bleibt',
      'wk-mis-zv-haerte',
      'wk-zv-kn',
      'wk-zv-kehrwert',
      'wk-zv-produkt',
      'wk-zv-kreis-ohne-4',
      'wk-zv-kreis-umfang',
      'wk-zv-kreis-radius',
      'wk-zv-dehnung-zahl',
      'wk-zv-dehnung-kehrwert',
      'wk-zv-neue-laenge',
      'wk-zv-e-gpa',
      'wk-zv-dehnung-prozent',
      'wk-zv-hooke-kehrwert',
      'wk-zv-m-mm',
      'wk-zv-rm-statt-re',
      'wk-zv-wurzel-vergessen',
      'wk-zv-elastisch-rm',
      'wk-zv-vergleich',
      'wk-zv-e-festigkeit',
    ],
  },
  {
    id: 'wk-zv-kurve',
    topic: ZUG,
    title: 'Die σ-ε-Kurve lesen',
    level: 1,
    figures: [tensileFigureId(STEEL_CARD, 'lupe', 'namen'), tensileFigureId(STEEL_CARD, 'bereiche', 'namen'), tensileFigureId(STEEL_CARD, 'rueck', 'namen')],
    rules: [],
    formulas: [T`A_{gt} = A_g + \frac{R_m}{E}, \quad A_t = A + \frac{\sigma_\text{Bruch}}{E}`],
    memo: 'Von links nach rechts: Hookesche Gerade bis zur Streckgrenze, Fließen, gleichmäßige Dehnung mit Verfestigung bis zum Maximum, Einschnürung bis zum Bruch. Bleibend verformt sich die Probe ab der Streckgrenze, einschnüren tut sie sich erst nach dem Maximum.',
    note: T`Die Kurve zeigt die Nennspannung $\frac{F}{S_0}$ über der Gesamtdehnung. Maßstäblich steht die Hookesche Gerade fast senkrecht, weil die elastische Dehnung nur Zehntelprozent beträgt; deshalb zeigt eine Lupe den Anfang.
Mit ausgeprägter Streckgrenze: An der Spitze $R_{eH}$ endet die Gerade, die Spannung fällt kurz, und die Probe fließt bei fast gleicher Spannung $R_{eL}$ (Lüdersbereich). „Obere“ Streckgrenze heißt: höhere Spannung.
Danach verfestigt sich der Werkstoff, die Spannung steigt, und die Probe dehnt sich gleichmäßig bis zum Maximum, der Zugfestigkeit $R_m$. Die bleibende Dehnung dort ist die Gleichmaßdehnung $A_g$.
Nach $R_m$ schnürt sich die Probe an einer Stelle ein. Die Nennspannung fällt, weil man weiter durch $S_0$ teilt, während der wirkliche Querschnitt kleiner wird; die wahre Spannung steigt bis zum Bruch. $R_m$ ist also nicht die Spannung beim Bruch.
Bleibende Dehnungen liest man über Rückfederungsgeraden ab: parallel zur Hookeschen Geraden zurück bis zur ε-Achse. So erhält man aus dem Maximum $A_g$ und aus dem Bruchpunkt die Bruchdehnung $A$. Senkrecht darunter stünden die Gesamtdehnungen $A_{gt}$ und $A_t$ mit dem elastischen Anteil.
Festigkeit heißt: höchste Spannung ohne Versagen, und Versagen ist Bruch oder bleibende Verformung. Deshalb sind Streckgrenze und Zugfestigkeit beide Festigkeitswerte.`,
    when: 'Wenn Kennwerte, Bereiche oder Dehnungen an einer σ-ε-Kurve gefragt sind.',
    examples: [
      { wk: { course: ZUG, kind: 'zv-tippen', level: 1, seed: 4, sub: 'aus' } },
      { wk: { course: ZUG, kind: 'zv-tippen', level: 2, seed: 5, sub: 'aus' } },
    ],
    errors: [
      'wk-mis-zv-wahre-faellt',
      'wk-mis-zv-lueders-elastisch',
      'wk-mis-zv-bleibend-einschnuerung',
      'wk-mis-zv-einschnuerung-re',
      'wk-mis-zv-rm-bruch',
      'wk-mis-zv-rm-re',
      'wk-mis-zv-schwaecher',
      'wk-mis-zv-rel-ueber',
      'wk-mis-zv-festigkeit-bruch',
      'wk-mis-zv-gesamt-bleibend',
      'wk-mis-zv-ag-a',
      'wk-zv-reh-rel',
      'wk-zv-rm-bruch',
      'wk-zv-rm-streckgrenze',
      'wk-zv-einschnuerung-re',
      'wk-zv-bleibend-einschnuerung',
      'wk-zv-punkt-verwechselt',
      'wk-zv-bereich-einschnuerung',
      'wk-zv-bereich-lueders',
      'wk-zv-bereich-verwechselt',
    ],
  },
  {
    id: 'wk-zv-dehngrenze',
    topic: ZUG,
    title: 'Dehngrenze ohne ausgeprägte Streckgrenze',
    level: 2,
    figures: [tensileFigureId(SMOOTH_CARD, 'lupe', 'namen', 'parallele')],
    rules: [],
    formulas: [T`R_{p0,2}:\ \text{Parallele zur Hookeschen Geraden bei } 0{,}2\,\%`],
    memo: 'Hat die Kurve keine Spitze am Ende der Geraden, gibt man die 0,2-%-Dehngrenze an: Parallele zur Hookeschen Geraden durch 0,2 % auf der ε-Achse ziehen, wo sie die Kurve schneidet, liegt die Dehngrenze.',
    note: T`Viele Werkstoffe zeigen keine ausgeprägte Streckgrenze: Die Gerade geht allmählich in die Krümmung über, ein klarer Beginn der bleibenden Verformung fehlt. Man legt ihn deshalb fest: $R_{p0,2}$ ist die Spannung, nach der beim Entlasten $0{,}2\,\%$ Dehnung bleiben.
Die 0,2 % sind eine bleibende Dehnung. Weil die Entlastung parallel zur Hookeschen Geraden verläuft, zieht man die Parallele durch $0{,}2\,\%$; der waagrechte Abstand zur Geraden ist genau die bleibende Dehnung.
Senkrecht über $0{,}2\,\%$ Gesamtdehnung liegt man meist noch auf der Geraden, weit unter $R_{p0,2}$: Dort ist ein großer Teil der Dehnung elastisch.
Die 0,2 im Namen sind eine Dehnung, kein Anteil der Zugfestigkeit.`,
    when: 'Wenn eine Kurve ohne ausgeprägte Streckgrenze eine Streckgrenze braucht.',
    examples: [
      { wk: { course: ZUG, kind: 'zv-tippen', level: 3, seed: 6, sub: 'stetig' } },
      { wk: { course: ZUG, kind: 'zv-tippen', level: 3, seed: 7, sub: 'stetig' } },
    ],
    errors: ['wk-mis-zv-rp-gesamt', 'wk-mis-zv-rp-prozent-rm', 'wk-mis-zv-ausgepraegt-alle', 'wk-zv-rp-gesamt'],
  },
  // ---------------------------------------------------------------- Zugversuch: Messwerte und bleibende Dehnung (Schritt 4a-2a)
  {
    id: 'wk-zv-messwerte',
    topic: ZUG,
    title: 'Kennwerte aus Messwerten',
    level: 2,
    rules: [],
    formulas: [
      T`R_{eH} = \frac{F_{eH}}{S_0}, \quad R_{p0,2} = \frac{F_{p0,2}}{S_0}, \quad R_m = \frac{F_m}{S_0}`,
      T`A = \frac{L_u - L_0}{L_0} \cdot 100\,\%, \quad Z = \frac{S_0 - S_u}{S_0} \cdot 100\,\%`,
      T`\text{Streckgrenzenverhältnis: } \frac{R_{eH}}{R_m} \text{ bzw. } \frac{R_{p0,2}}{R_m}`,
      T`R_{p0,2}:\ \text{Parallele ab } \Delta L = 0{,}002 \cdot L_0`,
    ],
    memo: 'Alle Spannungen sind Nennspannungen: Kraft geteilt durch den Querschnitt vor dem Versuch. Jede Streckgrenze hat ihre eigene gemessene Kraft, die Zugfestigkeit gehört zur Höchstkraft. Bruchdehnung und Brucheinschnürung misst man an der gebrochenen, entlasteten Probe und bezieht sie auf die Werte vor dem Versuch.',
    note: T`Zuerst der Querschnitt: $S_0 = \frac{\pi d_0^2}{4}$ bei Rundproben. Kräfte in Newton einsetzen ($1\,\mathrm{kN} = 1000\,\mathrm{N}$), dann kommen die Kennwerte in $\mathrm{N/mm^2}$ heraus.
Bei ausgeprägter Streckgrenze gibt es zwei Kräfte: $F_{eH}$ an der Spitze am Ende der Hookeschen Geraden und $F_{eL}$ beim Fließen danach. Die obere Streckgrenze gehört zur höheren. Ohne ausgeprägte Streckgrenze liest man $F_{p0,2}$ im Kraft-Verlängerungs-Diagramm ab: Die Parallele zur Hookeschen Geraden beginnt bei der Verlängerung $\Delta L = 0{,}2\,\% \cdot L_0 = 0{,}002 \cdot L_0$.
Die Zugfestigkeit gehört zur Höchstkraft $F_m$, nicht zur Kraft beim Bruch; beim Bruch ist die Kraft in der Einschnürung schon gefallen. Geteilt wird durch $S_0$, nicht durch den Querschnitt $S_u$ an der Bruchstelle.
Die Bruchdehnung $A$ ist bleibend: Die Bruchstücke werden aneinandergelegt, die Probe ist entlastet. Die Verlängerung $L_u - L_0$ wird auf die Anfangslänge $L_0$ bezogen.
Die Brucheinschnürung $Z$ vergleicht Flächen, nicht Durchmesser: $S_u = \frac{\pi d_u^2}{4}$. Ein großes $Z$ heißt zäh: Die Probe hat sich vor dem Bruch stark verformt. Spröde Werkstoffe brechen fast ohne Einschnürung.
Das Streckgrenzenverhältnis ist kleiner als 1; bei ausgeprägter Streckgrenze steht $R_{eH}$ darin. Je kleiner es ist, desto mehr Spielraum bleibt zwischen dem Beginn der bleibenden Verformung und der Zugfestigkeit, und desto besser lässt sich der Werkstoff umformen.`,
    when: 'Wenn aus gemessenen Kräften und Längen eines Zugversuchs Kennwerte gefragt sind.',
    examples: [
      { wk: { course: ZUG, kind: 'zv-messwerte', level: 2, seed: 1, sub: 'festigkeit' } },
      { wk: { course: ZUG, kind: 'zv-messwerte', level: 2, seed: 2, sub: 'bruch' } },
      { wk: { course: ZUG, kind: 'zv-messwerte', level: 3, seed: 3, sub: 'messreihe' } },
    ],
    errors: [
      'wk-mis-zv-a-laenge',
      'wk-mis-zv-z-sproede',
      'wk-mis-zv-z-dehnung',
      'wk-mis-zv-z-rest',
      'wk-mis-zv-z-durchmesser',
      'wk-mis-zv-z-su',
      'wk-mis-zv-verhaeltnis-gross',
      'wk-mis-zv-verhaeltnis-festigkeit',
      'wk-mis-zv-verhaeltnis-rel',
      'wk-zv-mw-untere',
      'wk-zv-mw-hoechstkraft',
      'wk-zv-mw-bruchkraft',
      'wk-zv-mw-su',
      'wk-zv-mw-streckkraft',
      'wk-zv-mw-verh-untere',
      'wk-zv-mw-verh-kehrwert',
      'wk-zv-mw-a-lu',
      'wk-zv-mw-z-durchmesser',
      'wk-zv-mw-z-zahl',
      'wk-zv-mw-z-su',
      'wk-zv-mw-z-rest',
    ],
  },
  {
    id: 'wk-zv-bleibend',
    topic: ZUG,
    title: 'Bleibende Dehnung und Rückfederung',
    level: 2,
    figures: [tensileFigureId(STEEL_CARD, 'rueck', 'namen')],
    rules: [],
    formulas: [
      T`\varepsilon_\text{ges} = \varepsilon_\text{bl} + \varepsilon_\text{el}, \quad \varepsilon_\text{el} = \frac{\sigma}{E}`,
      T`\varepsilon_\text{bl} = \varepsilon_\text{ges} - \frac{\sigma}{E}, \quad A = A_t - \frac{\sigma_\text{Bruch}}{E}`,
    ],
    memo: 'Unter Last besteht die Dehnung aus einem bleibenden und einem elastischen Teil. Beim Entlasten läuft die Probe parallel zur Hookeschen Geraden zurück: Der elastische Teil σ/E federt zurück, der bleibende bleibt.',
    note: T`Die Entlastung läuft nicht auf der Kurve zurück, sondern auf einer Geraden mit der Steigung $E$. Wo sie die ε-Achse trifft, liegt die bleibende Dehnung. So entstehen $A_g$ und $A$ aus den Gesamtdehnungen $A_{gt}$ und $A_t$.
Rechnen: erst den elastischen Teil $\varepsilon_\text{el} = \frac{\sigma}{E}$ in Prozent, mit $E$ in $\mathrm{N/mm^2}$ ($1\,\mathrm{GPa} = 1000\,\mathrm{N/mm^2}$). Dann vorwärts $\varepsilon_\text{bl} = \varepsilon_\text{ges} - \varepsilon_\text{el}$.
Rückwärts beim Umformen: Soll nach dem Loslassen $\varepsilon_\text{bl}$ bleiben, muss man um den elastischen Teil weiter ziehen, $\varepsilon_\text{ges} = \varepsilon_\text{bl} + \varepsilon_\text{el}$.
Gesamt ist immer mehr als bleibend. Verlängerungen folgen aus $\Delta l = \varepsilon \cdot l_0$ mit der Dehnung als Zahl ohne Prozent.
Ein kleiner E-Modul heißt bei gleicher Spannung mehr Rückfederung: Aluminium federt stärker zurück als Stahl, im Verhältnis der E-Moduln.`,
    when: 'Wenn eine Probe oder ein Bauteil über die Streckgrenze gezogen und wieder entlastet wird.',
    examples: [
      { wk: { course: ZUG, kind: 'zv-messwerte', level: 2, seed: 4, sub: 'bleibend' } },
      { wk: { course: ZUG, kind: 'zv-messwerte', level: 3, seed: 5, sub: 'rueckfederung' } },
      { wk: { course: ZUG, kind: 'zv-messwerte', level: 3, seed: 6, sub: 'umformen' } },
    ],
    errors: [
      'wk-mis-zv-umformen-a',
      'wk-mis-zv-entlastung-kurve',
      'wk-zv-bl-gesamt',
      'wk-zv-bl-vorzeichen',
      'wk-zv-bl-elastisch',
    ],
  },
  // ---------------------------------------------------------------- Zugversuch: Kennwerte aus der Kurve ablesen (Schritt 4a-2b)
  {
    id: 'wk-zv-ablesen',
    topic: ZUG,
    title: 'Kennwerte aus der Kurve ablesen',
    level: 1,
    figures: [tensileFigureId(STEEL_CARD, 'raster', 'rueck', 'namen', 'werte'), tensileFigureId(SMOOTH_CARD, 'anfang', 'raster', 'namen', 'parallele', 'e-0.2', 'werte')],
    rules: [],
    formulas: [T`E = \frac{\sigma}{\varepsilon}`, T`\varepsilon_\text{ges}(R_{p0,2}) = 0{,}2\,\% + \frac{R_{p0,2}}{E}`, T`\varepsilon(R_{eH}) = \frac{R_{eH}}{E}`],
    memo: 'Spannungen liest man waagrecht an der σ-Achse ab, Dehnungen senkrecht an der ε-Achse. Zuerst den Wert einer Rasterlinie bestimmen, dann von der nächsten beschrifteten Zahl aus zählen. Streckgrenzen und E-Modul gehören in den gedehnten Anfang, Zugfestigkeit, Gleichmaß- und Bruchdehnung in die ganze Kurve.',
    note: T`Wert einer Rasterlinie: Abstand zweier beschrifteter Zahlen geteilt durch die Zahl der Zwischenräume, nicht der Linien. Liegt ein Punkt zwischen zwei Linien, schätzt man den Wert dazwischen.
In der ganzen Kurve: $R_m$ ist die Höhe des Maximums. $A_g$ und $A$ sind bleibend: Man geht vom Maximum bzw. vom Bruch parallel zur Hookeschen Geraden zur ε-Achse. Weil diese Gerade maßstäblich fast senkrecht steht, liegen $A_g$ und $A$ nur wenig links unter dem Maximum bzw. dem Ende der Kurve, um $\frac{R_m}{E}$ bzw. $\frac{\sigma_\text{Bruch}}{E}$.
Im gedehnten Anfang: $R_{eH}$ ist die Spitze am Ende der Geraden, $R_{eL}$ die Höhe beim Fließen danach. Ohne ausgeprägte Streckgrenze zieht man die Parallele durch $0{,}2\,\%$; ihr Schnitt mit der Kurve ist $R_{p0,2}$. Senkrecht über $0{,}2\,\%$ läge man zu tief.
Der E-Modul ist die Steigung der Geraden: einen Punkt auf ihr ablesen und $E = \frac{\sigma}{\varepsilon}$ rechnen, mit der Dehnung als Zahl ($0{,}1\,\% = 0{,}001$) und am Ende $1\,\mathrm{GPa} = 1000\,\mathrm{N/mm^2}$. Punkte an der Streckgrenze oder weiter rechts taugen dafür nicht.
Bis $R_{eH}$ ist alle Dehnung elastisch; an $R_{p0,2}$ kommen zu den bleibenden $0{,}2\,\%$ noch $\frac{R_{p0,2}}{E}$ dazu.`,
    when: 'Wenn Kennwerte aus einer gezeichneten σ-ε-Kurve gefragt sind.',
    examples: [
      { wk: { course: ZUG, kind: 'zv-ablesen', level: 1, seed: 1, sub: 'rm' } },
      { wk: { course: ZUG, kind: 'zv-ablesen', level: 2, seed: 2, sub: 'emodul' } },
      { wk: { course: ZUG, kind: 'zv-ablesen', level: 3, seed: 3, sub: 'kennwerte' } },
    ],
    errors: [
      'wk-mis-zv-e-zaeh',
      'wk-mis-zv-ag-lueders',
      'wk-mis-zv-e-aus-rp',
      'wk-mis-zv-e-prozent',
      'wk-zv-ab-verzaehlt',
      'wk-zv-ab-ag-a',
      'wk-zv-ab-e-prozent',
      'wk-zv-ab-plus02',
    ],
  },  // Schritt 5a-1: Eigenschaften und Kennwerte (eigene Datei)
  ...WK_EIGENSCHAFTEN_CARDS,
]
