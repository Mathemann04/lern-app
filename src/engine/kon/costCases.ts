import type { Explanation } from '../quiz/types.ts'

// Betriebe und Maschinen für „Kosten und Wirtschaftlichkeit“ (M15 Schritt 2), frei erfunden: A wird von Hand bedient, B arbeitet
// weitgehend allein. Dazu Kostenarten, die eindeutig fix oder variabel sind.

export type CostCase = { readonly id: string; readonly parts: string; readonly a: string; readonly b: string }
export const COST_CASES: readonly CostCase[] = [
  { id: 'halter', parts: 'Halter aus Blech', a: 'Presse, an der von Hand gebogen wird', b: 'Biegezelle mit Roboter' },
  { id: 'wellen', parts: 'Wellen', a: 'Drehmaschine, von Hand bestückt', b: 'Drehautomat mit Stangenlader' },
  { id: 'gehaeuse', parts: 'Gehäuse', a: 'Bohrmaschine mit Handhebel', b: 'Bearbeitungszentrum' },
  { id: 'rahmen', parts: 'Rahmen aus Stahlrohr', a: 'Platz zum Schweißen von Hand', b: 'Schweißroboter' },
  { id: 'deckel', parts: 'Deckel', a: 'Kabine mit Spritzpistole', b: 'Lackieranlage mit Förderband' },
  { id: 'zahnraeder', parts: 'Zahnräder', a: 'Arbeitsplatz zum Entgraten von Hand', b: 'Entgratroboter' },
  { id: 'pumpen', parts: 'Pumpen', a: 'Montagetisch', b: 'Montageautomat' },
  { id: 'rohre', parts: 'Rohrstücke', a: 'Säge mit Zuführung von Hand', b: 'Sägeautomat mit Magazin' },
  { id: 'gussteile', parts: 'Gussteile', a: 'einfache Formmaschine', b: 'automatische Formanlage' },
  { id: 'griffe', parts: 'Griffe aus Kunststoff', a: 'Spritzgießmaschine mit Entnahme von Hand', b: 'Spritzgießmaschine mit Entnahmeroboter' },
  { id: 'schalen', parts: 'Schalen aus Blech', a: 'Presse mit Einlegen von Hand', b: 'Presse mit automatischem Vorschub' },
  { id: 'filter', parts: 'Filter', a: 'Packtisch', b: 'Verpackungsautomat' },
]

export type CostKind = 'fix' | 'variabel'
export type CostItem = { readonly id: string; readonly name: string; readonly kind: CostKind; readonly why: string }
export const COST_ITEMS: readonly CostItem[] = [
  { id: 'abschreibung', name: 'Abschreibung der Maschine', kind: 'fix', why: 'Die Maschine verliert auch dann an Wert, wenn sie steht.' },
  { id: 'zins', name: 'kalkulatorischer Zins für die Maschine', kind: 'fix', why: 'Das Geld steckt in der Maschine, egal ob sie läuft.' },
  { id: 'miete', name: 'Miete der Halle', kind: 'fix', why: 'Der Vermieter fragt nicht, wie viele Teile entstehen.' },
  { id: 'versicherung', name: 'Versicherung der Maschine', kind: 'fix', why: 'Der Beitrag ist für ein Jahr vereinbart.' },
  { id: 'wartung', name: 'Wartungsvertrag mit festem Jahrespreis', kind: 'fix', why: 'Der Preis gilt für das ganze Jahr, nicht für ein Teil.' },
  { id: 'grundpreis', name: 'Grundpreis für den Stromanschluss', kind: 'fix', why: 'Den Grundpreis zahlt man auch ohne Verbrauch.' },
  { id: 'pruefung', name: 'jährliche Sicherheitsprüfung', kind: 'fix', why: 'Sie ist einmal im Jahr fällig, egal wie viel gefertigt wird.' },
  { id: 'wachdienst', name: 'Wachdienst für das Gelände', kind: 'fix', why: 'Bewacht wird auch, wenn nichts gefertigt wird.' },
  { id: 'blech', name: 'Blech, aus dem die Teile entstehen', kind: 'variabel', why: 'Jedes weitere Teil braucht weiteres Blech.' },
  { id: 'lohn', name: 'Lohn, der je Stück bezahlt wird', kind: 'variabel', why: 'Mit jedem Teil kommt derselbe Betrag dazu.' },
  { id: 'strom', name: 'Strom beim Bearbeiten der Teile', kind: 'variabel', why: 'Mehr Teile heißt mehr Laufzeit und mehr Verbrauch.' },
  { id: 'schrauben', name: 'Schrauben, die in jedes Teil kommen', kind: 'variabel', why: 'Jedes Teil braucht seine eigenen Schrauben.' },
  { id: 'karton', name: 'Karton für jedes verpackte Teil', kind: 'variabel', why: 'Ohne Teil wird kein Karton verbraucht.' },
  { id: 'lack', name: 'Lack für die Oberfläche der Teile', kind: 'variabel', why: 'Mit jedem Teil wird Lack verbraucht.' },
  { id: 'draht', name: 'Schweißdraht für die Nähte der Teile', kind: 'variabel', why: 'Jede Naht verbraucht Draht.' },
  { id: 'bohrer', name: 'neuer Bohrer nach je 500 Löchern', kind: 'variabel', why: 'Je mehr Löcher, desto mehr Bohrer.' },
]

// Was die Grenzstückzahl verschiebt. direction: kleiner, größer oder gleich; picture: was sich an den Geraden ändert
export type ChangeId = 'lohn' | 'material' | 'energie' | 'zins' | 'dauer' | 'rabatt' | 'versicherung' | 'menge' | 'zufuehrung'
export type Shift = 'kleiner' | 'groesser' | 'gleich'
export type CostChange = { readonly id: ChangeId; readonly text: string; readonly shift: Shift; readonly picture: string; readonly touches: 'anfang' | 'steigung' | 'nichts'; readonly shows: string; readonly why: Explanation }
export const COST_CHANGES: readonly CostChange[] = [
  {
    id: 'lohn', text: 'Alle Löhne steigen um $10\\,\\%$.', shift: 'kleiner', touches: 'steigung', picture: 'Beide Geraden werden steiler, die von A stärker',
    shows: 'Lohn fällt bei jedem Stück an, und an A hängt mehr davon.',
    why: { detailed: 'An A hängt mehr Lohn als an B, also wird A je Stück stärker teurer. B spart je Stück mehr als vorher und holt ihre höheren Fixkosten schneller wieder herein.', short: 'B spart je Stück mehr, die Mehrkosten sind schneller herein.' },
  },
  {
    id: 'material', text: 'Das Material kostet für jedes Stück $0{,}10$\u00a0€ mehr, bei beiden Maschinen.', shift: 'gleich', touches: 'steigung', picture: 'Beide Geraden werden gleich viel steiler',
    shows: 'Material fällt bei jedem Stück an, und beide Maschinen brauchen gleich viel davon.',
    why: { detailed: 'Beide Maschinen brauchen gleich viel Material. Jedes Stück wird teurer, aber der Unterschied zwischen A und B bleibt derselbe, und nur der zählt.', short: 'Der Unterschied zwischen A und B bleibt derselbe.' },
  },
  {
    id: 'energie', text: 'Die Energie wird doppelt so teuer.', shift: 'groesser', touches: 'steigung', picture: 'Beide Geraden werden steiler, die von B stärker',
    shows: 'Energie fällt bei jedem Stück an, und B verbraucht mehr davon.',
    why: { detailed: 'B verbraucht je Stück mehr Energie als A. B spart dann je Stück weniger und braucht mehr Stücke, um ihre höheren Fixkosten hereinzuholen.', short: 'B spart je Stück weniger und braucht mehr Stücke.' },
  },
  {
    id: 'zins', text: 'Der kalkulatorische Zinssatz steigt um zwei Prozentpunkte.', shift: 'groesser', touches: 'anfang', picture: 'Beide Geraden beginnen höher, die von B stärker',
    shows: 'Der Zins gehört zu den Fixkosten und hängt am Kaufpreis, und B ist teurer.',
    why: { detailed: 'Der Zins hängt am Kaufpreis, und B ist teurer. Der Unterschied der Fixkosten wächst, die Ersparnis je Stück bleibt.', short: 'Der Unterschied der Fixkosten wächst.' },
  },
  {
    id: 'dauer', text: 'Beide Maschinen haben dieselbe Nutzungsdauer, und die wird zwei Jahre länger.', shift: 'kleiner', touches: 'anfang', picture: 'Beide Geraden beginnen tiefer, die von B stärker',
    shows: 'Die Abschreibung gehört zu den Fixkosten. Sie wird kleiner, bei der teuren Maschine B um mehr Euro.',
    why: { detailed: 'Der Kaufpreis verteilt sich auf mehr Jahre. Das hilft der teuren Maschine B am meisten, der Unterschied der Fixkosten schrumpft.', short: 'Der Unterschied der Fixkosten schrumpft.' },
  },
  {
    id: 'rabatt', text: 'Der Hersteller von B gibt $10\\,\\%$ Rabatt auf den Kaufpreis.', shift: 'kleiner', touches: 'anfang', picture: 'Nur die Gerade von B beginnt tiefer',
    shows: 'Mit dem Kaufpreis sinken Abschreibung und Zins von B, also der Anfang ihrer Geraden.',
    why: { detailed: 'Mit dem Kaufpreis sinken Abschreibung und Zins von B. Sie muss weniger Mehrkosten hereinholen.', short: 'B muss weniger Mehrkosten hereinholen.' },
  },
  {
    id: 'versicherung', text: 'Die Versicherung wird für beide Maschinen um $500$\u00a0€ im Jahr teurer.', shift: 'gleich', touches: 'anfang', picture: 'Beide Geraden beginnen gleich viel höher',
    shows: 'Die Versicherung gehört zu den Fixkosten, und beide zahlen denselben Betrag mehr.',
    why: { detailed: 'Beide Maschinen kosten im Jahr denselben Betrag mehr. Der Unterschied der Fixkosten bleibt, und nur der zählt.', short: 'Der Unterschied der Fixkosten bleibt derselbe.' },
  },
  {
    id: 'menge', text: 'Der Vertrieb rechnet jetzt mit $2000$ Stück mehr im Jahr.', shift: 'gleich', touches: 'nichts', picture: 'Keine der beiden Geraden ändert sich',
    shows: 'Fixkosten und variable Kosten je Stück sind dieselben wie vorher.',
    why: { detailed: 'Fixkosten und variable Kosten bleiben, wie sie sind. Die geplante Menge entscheidet nur, auf welcher Seite der Grenzstückzahl man liegt.', short: 'Die Menge ändert nur, auf welcher Seite man liegt.' },
  },
  {
    id: 'zufuehrung', text: 'An A kostet jedes Stück weniger Lohn, weil jemand zwei Maschinen zugleich bedient.', shift: 'groesser', touches: 'steigung', picture: 'Nur die Gerade von A wird flacher',
    shows: 'Nur bei A kostet jedes Stück weniger Lohn.',
    why: { detailed: 'A wird je Stück billiger. B spart gegenüber A weniger und braucht mehr Stücke, um ihre höheren Fixkosten hereinzuholen.', short: 'B spart gegenüber A weniger und braucht mehr Stücke.' },
  },
]
