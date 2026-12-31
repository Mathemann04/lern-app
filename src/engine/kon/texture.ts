import type { Explanation } from '../quiz/types.ts'

// Anisotropie, Quasi-Isotropie, Textur (M15 Schritt 8, Vorlesung FV-Um 8–11, Stoff docs/konstruktion/konstruktion-teil2.md 3.1). Vier Gefüge, wie
// man sie schematisch zeichnet: Ein Muster aus Strichen zeigt die Lage des Kristallgitters. Gestreckte Körner als Beispiel für die
// Gefügeanisotropie sind eine Ergänzung (allgemein bekannt, geprüft am 31.12.2026: Walzen streckt Körner und richtet sie aus).

const e = (detailed: string, short: string): Explanation => ({ detailed, short })

export type StructId = 'einkristall' | 'regellos' | 'gitter' | 'gestreckt'
export type Term = 'anisotropie' | 'quasi' | 'textur'
// label steht zur Wahl: Auch ein Blech mit Textur ist anisotrop, deshalb nennt die Antwort dort den Einkristall mit
export const TERMS: Readonly<Record<Term, { readonly name: string; readonly label: string; readonly means: string; readonly where: string; readonly crystal: string; readonly test: Explanation }>> = {
  anisotropie: {
    name: 'Anisotropie', label: 'Anisotropie eines Einkristalls', means: 'Festigkeit und Steifigkeit hängen von der Richtung ab', where: 'im Einkristall, zum Beispiel in einer Scheibe aus Silizium', crystal: 'Einkristall',
    test: e('Dafür müsste es um ein einziges Kristallgitter ohne Nachbarkörner gehen. Passt das hier?', 'Geht es hier um ein einziges Kristallgitter?'),
  },
  quasi: {
    name: 'Quasi-Isotropie', label: 'Quasi-Isotropie', means: 'Nach außen ist der Werkstoff in jeder Richtung gleich, weil sich viele regellos liegende Körner ausgleichen', where: 'im Vielkristall, zum Beispiel nach dem Gießen', crystal: 'Vielkristall',
    test: e('Dafür müssten die Körner regellos liegen, sodass sich ihre Unterschiede ausgleichen. Passt das hier?', 'Liegen die Körner hier wirklich regellos?'),
  },
  textur: {
    name: 'Textur', label: 'Textur', means: 'Die Körner eines Vielkristalls sind ausgerichtet, deshalb zählt die Richtung wieder', where: 'im Vielkristall nach dem Umformen, zum Beispiel in gewalztem Blech', crystal: 'Vielkristall',
    test: e('Dafür müssten viele Körner in dieselbe Richtung ausgerichtet sein. Passt das hier?', 'Sind hier viele Körner in eine Richtung ausgerichtet?'),
  },
}
export const TERM_IDS = Object.keys(TERMS) as Term[]

export type Struct = {
  readonly id: StructId
  readonly term: Term
  // Name des Zustands und was man im Bild sieht (ohne Fachbegriff)
  readonly name: string
  readonly seen: string
  // hängt das Verhalten nach außen von der Richtung ab?
  readonly directional: boolean
  // Woran es liegt
  readonly cause: string
  readonly origin: string
}
export const STRUCTS: readonly Struct[] = [
  { id: 'einkristall', term: 'anisotropie', name: 'Einkristall', seen: 'Eine Fläche ohne Korngrenzen. Das Strichmuster läuft überall gleich.', directional: true, cause: 'Das ganze Stück ist ein einziges Kristallgitter. In manchen Richtungen sitzen die Atome dichter als in anderen', origin: 'langsam aus der Schmelze gezogen' },
  { id: 'regellos', term: 'quasi', name: 'Vielkristall mit regellosen Körnern', seen: 'Viele etwa gleich breite wie hohe Körner. Das Strichmuster hat in jedem Korn eine andere Richtung.', directional: false, cause: 'Jedes Korn bevorzugt eine andere Richtung, über viele Körner gleicht sich das aus', origin: 'gegossen' },
  { id: 'gitter', term: 'textur', name: 'Vielkristall mit ausgerichteten Kristallgittern', seen: 'Viele etwa gleich breite wie hohe Körner. Das Strichmuster läuft in fast allen Körnern gleich.', directional: true, cause: 'Die Kristallgitter der meisten Körner liegen gleich', origin: 'umgeformt' },
  { id: 'gestreckt', term: 'textur', name: 'Vielkristall mit gestreckten Körnern', seen: 'Viele lang gestreckte, flache Körner in einer Richtung. Das Strichmuster hat in jedem Korn eine andere Richtung.', directional: true, cause: 'Die Körner sind in einer Richtung lang gestreckt', origin: 'gewalzt' },
]
export const structById = (id: string) => STRUCTS.find((s) => s.id === id)

// Die zwei Arten der Textur
export type TextureKind = 'kristall' | 'gefuege'
export const TEXTURE_KINDS: Readonly<Record<TextureKind, { readonly name: string; readonly cause: string; readonly struct: StructId }>> = {
  kristall: { name: 'Kristallanisotropie', cause: 'die Lage der Kristallgitter', struct: 'gitter' },
  gefuege: { name: 'Gefügeanisotropie', cause: 'die Form und Anordnung der Körner', struct: 'gestreckt' },
}

// Aussagen zum Zuordnen; hint: warum sie dorthin gehört
export type TermFact = { readonly id: string; readonly term: Term; readonly text: string; readonly why: string; readonly hard?: true }
export const TERM_FACTS: readonly TermFact[] = [
  { id: 'silizium', term: 'anisotropie', text: 'Eine Siliziumscheibe für Computerchips ist in einer Richtung steifer als in einer anderen', why: 'Sie ist ein einziger Kristall, also zählt die Richtung' },
  { id: 'korn', term: 'anisotropie', text: 'Ein einzelnes Korn für sich betrachtet ist nicht in jeder Richtung gleich fest', why: 'Ein Korn ist ein kleiner Einkristall', hard: true },
  { id: 'gitter', term: 'anisotropie', text: 'In einem ungestörten Kristallgitter liegen die Atome je nach Richtung verschieden dicht', why: 'Deshalb ist jedes einzelne Gitter richtungsabhängig' },
  { id: 'schaufel', term: 'anisotropie', text: 'Eine Turbinenschaufel ohne eine einzige Korngrenze hält längs mehr aus als quer', why: 'Ohne Korngrenzen ist sie ein Einkristall', hard: true },
  { id: 'guss', term: 'quasi', text: 'Ein gegossenes Gehäuse trägt längs und quer etwa gleich viel', why: 'Beim Erstarren entstehen viele Körner in zufälliger Lage' },
  { id: 'ausgleich', term: 'quasi', text: 'Viele Körner liegen durcheinander, ihre Unterschiede heben sich nach außen auf', why: 'Das Durcheinander gleicht aus' },
  { id: 'proben', term: 'quasi', text: 'Proben aus drei Richtungen eines Vielkristalls reißen bei derselben Kraft', why: 'Nach außen ist keine Richtung bevorzugt', hard: true },
  { id: 'blech', term: 'textur', text: 'Ein gewalztes Blech ist längs und quer zur Walzrichtung verschieden fest', why: 'Das Walzen hat die Körner ausgerichtet' },
  { id: 'zipfel', term: 'textur', text: 'Ein Napf aus Walzblech bekommt beim Tiefziehen einen welligen Rand', why: 'Das Blech gibt nicht in jeder Richtung gleich nach' },
  { id: 'draht', term: 'textur', text: 'Im gezogenen Draht zeigen die Körner fast alle in Ziehrichtung', why: 'Das Ziehen hat sie ausgerichtet' },
  { id: 'umformen', term: 'textur', text: 'Vor dem Umformen lagen die Körner regellos, danach sind sie ausgerichtet', why: 'Das Umformen richtet die Körner aus', hard: true },
]

// Proben aus einem Blech in 0°, 45° und 90° zur Walzrichtung: Zugfestigkeit in N/mm², erfundene Beispielwerte
export type SampleSet = readonly [number, number, number]
// größter Unterschied zwischen zwei Richtungen als Anteil des kleinsten Werts
export const spread = (s: SampleSet) => (Math.max(...s) - Math.min(...s)) / Math.min(...s)
