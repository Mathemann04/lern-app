import { COHESION, DIN_PROCESSES, MAIN_GROUPS, type MainId, mainGroup, subGroup, trickyOf } from '../kon/din8580.ts'
import { DIN_TREE_ID, cohesionPlayId, dinTreeId, processChainId } from '../kon/dinFigures.ts'
import { TWO_WAYS, chain8580 } from '../kon/prozessketten.ts'
import { numberTex } from '../kon/format.ts'
import type { Card } from './cards.ts'

// Lernkarten „Einteilung nach DIN 8580“ (M15 Schritt 7); Beispiele aus kon/din8580.ts und kon/prozessketten.ts

const DIN = 'kon-din8580'
const process = (id: string) => DIN_PROCESSES.find((p) => p.id === id)!
const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1)
// Verfahren mit Hauptgruppe und Zusammenhalt
const placed = (id: string) => {
  const p = process(id)
  const g = mainGroup(p.main)
  return { chemTask: `${p.name}: Welche Hauptgruppe?`, lines: [{ label: `${p.does}.` }, { label: `${g.no} ${g.name}${g.cohesion ? `, der Zusammenhalt ${COHESION[g.cohesion].name}` : ''}.` }] }
}
// Verfahren mit seiner Gruppe
const grouped = (id: string) => {
  const p = process(id)
  const s = subGroup(p.sub!)!
  return { chemTask: `${p.name}: Welche Gruppe?`, lines: [{ label: `${p.does}.` }, { label: `${s.no} ${s.name}.` }] }
}
// kniffliges Verfahren mit Begründung
const reasoned = (id: string) => {
  const p = process(id)
  return { chemTask: `${p.name}: Welche Hauptgruppe, und warum?`, lines: [{ label: `${mainGroup(p.main).name}. ${trickyOf(id)!.reason}.` }] }
}
const chainExample = (id: string) => {
  const c = chain8580(id)!
  return { chemTask: `${c.name}: Welche Schritte, in welcher Reihenfolge?`, lines: c.steps.map((s, i) => ({ label: `${i + 1}. ${s.text}. ${s.why}` })) }
}
const does = (id: MainId) => lower(mainGroup(id).does)

const base = { topic: DIN, rules: [], formulas: [] } as const

export const KON_DIN_CARDS: readonly Card[] = [
  {
    ...base,
    id: 'kon-din-zusammenhalt',
    title: 'Zusammenhalt: das Merkmal der Einteilung',
    level: 1,
    figures: [cohesionPlayId()],
    memo: 'Vergleiche das Werkstück vorher und nachher. Urformen schafft den Zusammenhalt, Umformen behält ihn bei, Trennen vermindert ihn, Fügen und Beschichten vermehren ihn.',
    note: 'Beim Ändern von Stoffeigenschaften geht es nicht um den Zusammenhalt: Die Form bleibt, der Werkstoff verhält sich anders.',
    examples: ['sandguss', 'walzen', 'drehen', 'naht', 'lackieren'].map(placed),
    errors: ['kon-mis-din-zusammenhalt', 'kon-mis-din-schaffen', 'kon-mis-din-nur-fuegen'],
  },
  {
    ...base,
    id: 'kon-din-hauptgruppen',
    title: 'Die sechs Hauptgruppen',
    level: 1,
    figures: [DIN_TREE_ID],
    memo: `${MAIN_GROUPS.map((g) => `${g.no} ${g.name}`).join(', ')}. Die Nummern sind keine Reihenfolge in der Fertigung.`,
    note: `Urformen: ${does('urformen')}. Umformen: ${does('umformen')}. So hältst du die beiden auseinander.`,
    examples: ['druckguss', 'schmieden', 'scheren', 'haerten'].map(placed),
    errors: ['kon-mis-din-ur-um', 'kon-mis-din-trennen-um', 'kon-mis-din-stoff', 'kon-mis-din-nummer'],
  },
  {
    ...base,
    id: 'kon-din-schicht',
    title: 'Beschichten, Fügen oder 3D-Druck?',
    level: 1,
    figures: [cohesionPlayId('beschichten')],
    memo: 'Beschichten: Formloser Stoff wird auf einem fertigen Werkstück zur Schicht. Kommt ein festes Teil dazu, ist es Fügen. Gibt es noch gar kein Werkstück, ist es Urformen.',
    note: 'Beim Nitrieren wandert Stickstoff in den Stahl hinein, es liegt keine Schicht darauf: Stoffeigenschaften ändern.',
    examples: [...['verzinken', 'scheibe'].map(placed), reasoned('fdm'), reasoned('nitrieren')],
    errors: ['kon-mis-din-schicht-fuegen', 'kon-mis-din-druck'],
  },
  {
    ...base,
    id: 'kon-din-zweck',
    title: 'Der Zweck zählt, nicht das Hilfsmittel',
    level: 2,
    figures: [dinTreeId('fuegen', '4.5')],
    memo: 'Eingeteilt wird nach dem Ergebnis: Was hat man danach, das man vorher nicht hatte? Name, Maschine und Hitze führen oft in die Irre.',
    note: 'Beim Nieten wird verformt, beim Umspritzen etwas flüssig, beim Auftragschweißen nichts verbunden. Frag immer nach dem Zweck.',
    examples: ['nieten', 'umspritzen', 'auftrag', 'gewindewalzen'].map(reasoned),
    errors: ['kon-mis-din-werkzeug'],
  },
  {
    ...base,
    id: 'kon-din-umformen',
    title: 'Fünf Gruppen beim Umformen',
    level: 2,
    figures: [dinTreeId('umformen')],
    memo: 'Benannt nach dem, was der Werkstoff vor allem spürt: Druck (Schmieden, Walzen), Zug und Druck (Tiefziehen, Drahtziehen), Zug (Streckziehen), Biegen (Abkanten), Schub (Verdrehen).',
    note: 'Beim Tiefziehen zieht der Stempel an der Wand, zugleich wird der Rand auf einen kleineren Umfang zusammengeschoben. Beim Streckziehen ist der Rand festgeklemmt, das Blech wird nur gedehnt.',
    examples: ['schmieden', 'tiefziehen', 'streckziehen', 'verdrehen'].map(grouped),
    errors: ['kon-mis-din-spannung'],
  },
  {
    ...base,
    id: 'kon-din-trennen',
    title: 'Sechs Gruppen beim Trennen',
    level: 2,
    figures: [dinTreeId('trennen')],
    memo: 'Zerteilen ohne Späne, Spanen mit bestimmter Schneide (Drehen, Bohren, Fräsen) oder unbestimmter Schneide (Schleifen, Honen, Läppen), Abtragen mit Wärme, Strom oder Säure, Zerlegen, Reinigen.',
    note: 'Zerteilen macht aus einem Stück zwei. Zerlegen löst, was einmal gefügt war.',
    examples: ['scheren', 'schleifen', 'laser', 'lagerab'].map(grouped),
    errors: ['kon-mis-din-schneide', 'kon-mis-din-abtragen', 'kon-mis-din-zerlegen', 'kon-mis-din-spaene'],
  },
  {
    ...base,
    id: 'kon-din-fuegen',
    title: 'Gruppen beim Fügen',
    level: 2,
    figures: [dinTreeId('fuegen')],
    memo: 'Zusammensetzen, Füllen, An- und Einpressen (auch Schrauben), Fügen durch Urformen, Fügen durch Umformen (Nieten, Falzen), Schweißen, Löten, Kleben.',
    note: 'Frag immer, was die Teile am Ende festhält. In der Norm gibt es dazu noch das Fügen von Textilien, zum Beispiel Nähen.',
    examples: ['schrauben', 'umspritzen', 'nieten', 'oel'].map(grouped),
    errors: ['kon-mis-din-fuegeart'],
  },
  {
    ...base,
    id: 'kon-din-kette',
    title: 'Prozesskette',
    level: 1,
    figures: [processChainId(chain8580('gehaeuse')!)],
    memo: 'Jeder Schritt braucht seine Vorarbeit, und kein späterer Schritt darf ihn wieder verderben. Beschichtet wird fast immer zuletzt und auf sauberer Fläche.',
    note: 'Dieselbe Hauptgruppe kommt oft mehrmals vor, zum Beispiel Trennen am Anfang und am Ende.',
    examples: ['gehaeuse', 'schraube'].map(chainExample),
    errors: ['kon-mis-din-kette', 'kon-mis-din-schicht-frueh'],
  },
  {
    ...base,
    id: 'kon-din-haerten-schleifen',
    title: 'Erst härten, dann schleifen',
    level: 2,
    figures: [processChainId(chain8580('welle')!)],
    memo: 'Weich formen und spanen, dann härten, zuletzt schleifen. Härten verzieht das Teil ein wenig, und harten Stahl schafft das Schleifen trotzdem.',
    note: 'Deshalb bleibt vor dem Härten etwas Material zum Schleifen stehen.',
    examples: ['welle', 'zahnrad'].map(chainExample),
    errors: ['kon-mis-din-fein-zuerst'],
  },
  {
    ...base,
    id: 'kon-din-wege',
    title: 'Viele Wege zum selben Teil',
    level: 2,
    figures: [dinTreeId('urformen', '1.1')],
    memo: 'Wenige Stück: ein Weg ohne eigenes Werkzeug, zum Beispiel Fräsen aus dem Vollen. Viele Stück: ein teures Werkzeug lohnt sich, zum Beispiel zum Schmieden oder Druckgießen.',
    note: 'Oft wechselt dabei die Hauptgruppe: aus Trennen wird Umformen oder Urformen.',
    examples: TWO_WAYS.filter((w) => ['hebel', 'gehaeuse', 'konsole'].includes(w.id)).map((w) => ({
      chemTask: `${w.part}: $${numberTex(w.few)}$ oder $${numberTex(w.many)}$ Stück?`,
      lines: [{ label: `$${numberTex(w.few)}$ Stück: ${w.small.text} (${mainGroup(w.small.main).name}).` }, { label: `$${numberTex(w.many)}$ Stück: ${w.large.text} (${mainGroup(w.large.main).name}).` }],
    })),
    errors: ['kon-mis-din-menge'],
  },
]
