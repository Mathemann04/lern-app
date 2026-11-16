import type { Card } from './cards.ts'

// Lernkarten der Werkstoffkunde (M5), ein Ordner je Thema; seit Schritt 1a „Werkstoffgruppen“ (wk-gruppen). Wissenskarten
// wie in Chemie (Beispiele als Text), Karten mit Rechnungen zeigen Rechnungen des Baukastens (wk/engine.ts, wkCardExample).
// Jeder Denkfehler und jeder Rechenfehler des Themas steht auf einer Karte. In eigenen Worten nach docs/WERKSTOFFKUNDE.md.

const T = String.raw
const GRUPPEN = 'wk-gruppen'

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
]
