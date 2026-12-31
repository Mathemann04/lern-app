import { type Rational, rat, ratAdd, ratDiv, ratMul, ratSub, ratToNumber } from '../rational.ts'

// „Additive Fertigungsverfahren“ (M15 Schritt 9): Kategorien und Verfahren, Kunststoffe für den Strangdruck, Schichten, Druckzeit, Toleranz und
// Kosten. Fragen, Aufgaben, Bilder und Karten lesen dieselben Daten. Stoff: docs/konstruktion/ (Vorlesung UF 55–93, FGK 152–159, 177, GL 17; Begriffe nach
// DIN EN ISO/ASTM 52900, die deutschen Namen in eigenen Worten). Aufbauen und Ausbessern mit DED: Fraunhofer ILT und IPK, Laserauftragschweißen
// (ilt.fraunhofer.de, ipk.fraunhofer.de, gelesen 31.12.2026). Stützen beim Metalldruck: VTT-R-03160-16 (ebenso). Alle Zahlen in Aufgaben sind erfunden.

export type AmId = 'mex' | 'vpp' | 'pbf' | 'bjt' | 'mjt' | 'ded'
// Verwandte Verfahren, die man leicht verwechselt: gleiches Ausgangsmaterial oder beide mit einer Düse
export type AmFamily = 'pulver' | 'harz' | 'duese'
export type AmCategory = {
  readonly id: AmId
  readonly name: string
  readonly families: readonly AmFamily[]
  // Was dabei geschieht (ganzer Satz ohne Punkt)
  readonly does: string
  readonly feed: string
  // Was man im Bild sieht, ohne Namen und ohne Wertung
  readonly seen: string
  // Denkanstoß, wenn jemand das Verfahren falsch einordnet
  readonly test: string
}
export const AM_CATEGORIES: readonly AmCategory[] = [
  {
    id: 'mex',
    name: 'Materialextrusion (MEX)',
    families: ['duese'],
    does: 'Ein Kunststoffdraht schmilzt in einer heißen Düse und wird als Strang abgelegt',
    feed: 'Kunststoffdraht von der Rolle',
    seen: 'Von einer Rolle läuft ein Draht in eine Düse, darunter liegen Stränge übereinander.',
    test: 'Hier kommt der Werkstoff weich aus einer Düse und erstarrt von selbst.',
  },
  {
    id: 'vpp',
    name: 'Photopolymerisation im Bad (VPP)',
    families: ['harz'],
    does: 'UV-Licht härtet flüssiges Harz in einem Becken aus',
    feed: 'flüssiges Harz',
    seen: 'Ein Teil steht auf einer Platte in einem Becken mit Flüssigkeit, von oben trifft ein Lichtstrahl darauf.',
    test: 'Hier wird eine Flüssigkeit in einem Becken fest, sobald Licht darauf trifft.',
  },
  {
    id: 'pbf',
    name: 'Pulverbettverfahren (PBF)',
    families: ['pulver'],
    does: 'Ein Laser oder eine andere Wärmequelle verschmilzt Pulver in einem Pulverbett',
    feed: 'Pulver aus Kunststoff oder Metall',
    seen: 'Eine Walze schiebt Pulver über ein Bett, von oben trifft ein Strahl auf die oberste Schicht.',
    test: 'Hier hält das Pulver zusammen, weil Wärme es verschmilzt.',
  },
  {
    id: 'bjt',
    name: 'Binder Jetting (BJT)',
    families: ['pulver'],
    does: 'Ein Druckkopf verklebt lose Körner im Pulverbett mit einem Bindemittel',
    feed: 'Sand oder Pulver und ein Bindemittel',
    seen: 'Eine Walze schiebt Körner über ein Bett, ein Druckkopf lässt Tropfen auf die oberste Schicht fallen.',
    test: 'Hier halten die Körner zusammen, weil sie verklebt sind.',
  },
  {
    id: 'mjt',
    name: 'Material Jetting (MJT)',
    families: ['harz'],
    does: 'Ein Druckkopf setzt winzige Harztropfen, und eine UV-Lampe härtet sie sofort aus',
    feed: 'Harz aus mehreren Behältern',
    seen: 'Ein Druckkopf mit Lampe fährt über ein Teil und setzt Tropfen in zwei Farben.',
    test: 'Hier kommt das Harz nur dorthin, wo das Teil entsteht, Tropfen für Tropfen.',
  },
  {
    id: 'ded',
    name: 'Auftrag mit gerichteter Energie (DED)',
    families: ['duese'],
    does: 'Metalldraht oder Metallpulver schmilzt direkt am Teil in einem Laserstrahl oder Lichtbogen',
    feed: 'Metalldraht oder Metallpulver',
    seen: 'Eine schräge Düse führt Werkstoff in einen Strahl, der auf ein vorhandenes Teil trifft und eine Raupe hinterlässt.',
    test: 'Hier schmilzt Metall erst dort, wo es auf das Teil trifft.',
  },
]
export const amCategory = (id: AmId) => AM_CATEGORIES.find((c) => c.id === id)!
// Denkfehler, wenn jemand die eine Kategorie für die andere hält
export function amMixup(a: AmId, b: AmId): string {
  const shared = amCategory(a).families.find((f) => amCategory(b).families.includes(f))
  return shared ? `kon-mis-ad-${shared}` : 'kon-mis-ad-prinzip'
}

// ---------------------------------------------------------------- Verfahren

export type AmProcessId = 'fdm' | 'sla' | 'dlp' | 'sls' | 'mjf' | 'slm' | 'ebm' | 'sand' | 'polyjet' | 'lmd' | 'waam'
export type AmProcess = { readonly id: AmProcessId; readonly name: string; readonly category: AmId; readonly does: string }
export const AM_PROCESSES: readonly AmProcess[] = [
  { id: 'fdm', name: 'FDM (auch FFF)', category: 'mex', does: 'Ein Kunststoffdraht wird geschmolzen und Strang für Strang abgelegt' },
  { id: 'sla', name: 'SLA (Stereolithographie)', category: 'vpp', does: 'Ein Laser härtet das Harz im Becken Punkt für Punkt' },
  { id: 'dlp', name: 'DLP', category: 'vpp', does: 'Ein Projektor härtet eine ganze Schicht Harz auf einmal' },
  { id: 'sls', name: 'SLS (Lasersintern)', category: 'pbf', does: 'Ein Laser verschmilzt Kunststoffpulver im Pulverbett' },
  { id: 'mjf', name: 'MJF', category: 'pbf', does: 'Eine Flüssigkeit nimmt die Wärme von Lampen auf und verschmilzt so das Kunststoffpulver' },
  { id: 'slm', name: 'SLM (Laserschmelzen von Metall)', category: 'pbf', does: 'Ein Laser schmilzt Metallpulver im Pulverbett' },
  { id: 'ebm', name: 'EBM (Elektronenstrahlschmelzen)', category: 'pbf', does: 'Ein Elektronenstrahl schmilzt Metallpulver im Vakuum' },
  { id: 'sand', name: 'Sandformen drucken', category: 'bjt', does: 'Ein Bindemittel verklebt Sandkörner zu Formen und Kernen' },
  { id: 'polyjet', name: 'Polyjet', category: 'mjt', does: 'Harztropfen werden gesetzt und sofort mit UV-Licht gehärtet' },
  { id: 'lmd', name: 'Laserauftragschweißen mit Pulver', category: 'ded', does: 'Metallpulver wird in den Laserstrahl geblasen und schmilzt auf dem Teil' },
  { id: 'waam', name: 'Auftragschweißen mit Draht', category: 'ded', does: 'Ein Metalldraht schmilzt im Lichtbogen und legt Raupe auf Raupe' },
]
export const amProcess = (id: AmProcessId) => AM_PROCESSES.find((p) => p.id === id)!

// ---------------------------------------------------------------- Merkmale

// Aussage, die auf genau eine Kategorie passt; also: Kategorien, auf die sie auch zutrifft (stehen dann nicht zur Wahl)
export type AmFeature = { readonly id: string; readonly text: string; readonly category: AmId; readonly also?: readonly AmId[]; readonly why: string; readonly level: 1 | 2 }
export const AM_FEATURES: readonly AmFeature[] = [
  { id: 'strang', text: 'Auf der Oberfläche sieht man einzelne Stränge', category: 'mex', also: ['ded'], why: 'Der Kunststoff kommt als Strang aus der Düse, und jeder Strang bleibt als Rille sichtbar', level: 1 },
  { id: 'rolle', text: 'Der Werkstoff kommt als Kunststoffdraht von der Rolle', category: 'mex', why: 'Der Draht wird in die heiße Düse geschoben und schmilzt dort', level: 1 },
  { id: 'quer', text: 'Kunststoffteile, die quer zu den Schichten weniger halten', category: 'mex', also: ['ded', 'bjt', 'vpp', 'mjt'], why: 'Der neue Strang trifft auf eine Schicht, die schon abgekühlt ist, und haftet dort schwächer', level: 2 },
  { id: 'becken', text: 'Das Teil steht beim Drucken in einem Becken mit Harz', category: 'vpp', why: 'Das Licht härtet nur die dünne Schicht aus, die gerade dran ist', level: 1 },
  { id: 'glatt', text: 'Sehr genau und glatt, aber teures Harz und immer Stützen', category: 'vpp', also: ['mjt'], why: 'Licht härtet feinste Einzelheiten, doch in der Flüssigkeit hält ein Überhang nicht von allein', level: 2 },
  { id: 'laser', text: 'Ein Laser verschmilzt Kunststoffpulver', category: 'pbf', why: 'Der Laser trifft nur dorthin, wo das Teil entstehen soll', level: 1 },
  { id: 'fest', text: 'Kunststoffteile, die in allen Richtungen fast gleich fest sind', category: 'pbf', also: ['vpp', 'mjt'], why: 'Das Pulver verschmilzt auch von Schicht zu Schicht gut', level: 2 },
  { id: 'kleben', text: 'Lose Körner werden verklebt statt geschmolzen', category: 'bjt', why: 'Der Druckkopf bringt nur das Bindemittel, Wärme braucht es dafür nicht', level: 1 },
  { id: 'giessform', text: 'Druckt Formen und Kerne für den Sandguss', category: 'bjt', why: 'So entsteht eine Sandform ganz ohne Modell', level: 1 },
  { id: 'tropfen', text: 'Winzige Tropfen werden gesetzt und sofort ausgehärtet', category: 'mjt', why: 'Druckkopf und UV-Lampe fahren gemeinsam über das Teil', level: 1 },
  { id: 'bunt', text: 'Mischt mehrere Farben und harte und weiche Stellen in einem Teil', category: 'mjt', why: 'Der Druckkopf setzt Tropfen aus verschiedenen Behältern nebeneinander', level: 2 },
  { id: 'aufbau', text: 'Trägt neues Metall auf ein vorhandenes Teil auf', category: 'ded', why: 'Der Werkstoff schmilzt direkt am Teil, darum eignet es sich auch zum Ausbessern', level: 1 },
  { id: 'raupe', text: 'Metalldraht schmilzt im Lichtbogen, Raupe auf Raupe', category: 'ded', why: 'Das ist Auftragschweißen, nur gezielt Schicht für Schicht', level: 2 },
]

// ---------------------------------------------------------------- Verfahren wählen

// Was ein Teil verlangt; lacks: warum ein Verfahren ausscheidet, das es nicht bietet
export type AmNeedId = 'zaeh' | 'metall' | 'sand' | 'guenstig' | 'glatt' | 'frei' | 'bunt' | 'anbau' | 'fein'
export const AM_NEEDS: Readonly<Record<AmNeedId, { readonly lacks: string }>> = {
  zaeh: { lacks: 'Es liefert kein zähes Kunststoffteil' },
  metall: { lacks: 'Es druckt kein Metall' },
  sand: { lacks: 'Es druckt keine Form aus Sand' },
  guenstig: { lacks: 'Maschine und Werkstoff sind für so ein einfaches Teil zu teuer' },
  glatt: { lacks: 'Die Oberfläche wird zu rau' },
  frei: { lacks: 'Es braucht Stützen, und innen bekommt man sie nicht mehr heraus' },
  bunt: { lacks: 'Es kann nicht mehrere Farben in einem Teil mischen' },
  anbau: { lacks: 'Es kann nicht auf ein großes, vorhandenes Teil auftragen' },
  fein: { lacks: 'Seine Raupen sind für so feine Einzelheiten zu grob' },
}
export type AmOfferId = Extract<AmProcessId, 'fdm' | 'sla' | 'sls' | 'slm' | 'sand' | 'polyjet' | 'lmd'>
export const AM_OFFERS: Readonly<Record<AmOfferId, { readonly name: string; readonly can: readonly AmNeedId[]; readonly plus: string; readonly lacks?: Partial<Readonly<Record<AmNeedId, string>>> }>> = {
  fdm: { name: 'FDM', can: ['zaeh', 'guenstig'], plus: 'Draht und Maschine sind billig' },
  sla: { name: 'SLA', can: ['glatt', 'fein'], plus: 'Licht härtet das Harz sehr fein und glatt' },
  sls: { name: 'SLS', can: ['zaeh', 'frei', 'fein'], plus: 'Das Pulver trägt das Teil, es braucht keine Stützen' },
  slm: { name: 'SLM', can: ['metall', 'fein'], plus: 'Es schmilzt Metallpulver zu einem festen, fein gestalteten Teil' },
  sand: { name: 'Binder Jetting', can: ['sand', 'frei', 'fein'], plus: 'Das Bindemittel verklebt den Sand direkt zur Form', lacks: { bunt: 'Aus verklebten Körnern wird ein Teil rau und matt, nie glatt, durchsichtig oder weich' } },
  polyjet: { name: 'Polyjet', can: ['glatt', 'fein', 'bunt'], plus: 'Der Druckkopf mischt Farben und Werkstoffe Tropfen für Tropfen' },
  lmd: { name: 'Laserauftragschweißen', can: ['metall', 'anbau'], plus: 'Es trägt Metall auf ein vorhandenes Teil auf' },
}
export const AM_OFFER_IDS = Object.keys(AM_OFFERS) as AmOfferId[]
export type AmCase = {
  readonly id: string
  readonly name: string
  readonly text: string
  readonly needs: readonly AmNeedId[]
  readonly best: AmOfferId
  // Verfahren, die auch gingen: stehen nicht zur Wahl
  readonly skip?: readonly AmOfferId[]
}
export const AM_CASES: readonly AmCase[] = [
  { id: 'kabel', name: 'Kabelhalter', text: 'Für die Werkstatt braucht man einen einfachen Kabelhalter aus Kunststoff. Er soll möglichst wenig kosten, Rillen auf der Oberfläche stören nicht.', needs: ['guenstig', 'zaeh'], best: 'fdm' },
  { id: 'lehre', name: 'Anschlag zum Bohren', text: 'Ein einfacher Anschlag zum Bohren soll morgen fertig sein und möglichst wenig kosten. Er wird leicht gedrückt, das Aussehen ist egal.', needs: ['guenstig', 'zaeh'], best: 'fdm' },
  { id: 'schmuck', name: 'Muster für einen Ring', text: 'Ein kleines Muster für einen Ring soll feinste Einzelheiten zeigen und ganz glatt sein. Belastet wird es nicht.', needs: ['glatt', 'fein'], best: 'sla', skip: ['polyjet'] },
  { id: 'zahn', name: 'Modell eines Gebisses', text: 'Eine Zahnarztpraxis braucht das genaue, glatte Modell eines Gebisses. Es wird nur angeschaut und vermessen.', needs: ['glatt', 'fein'], best: 'sla', skip: ['polyjet'] },
  { id: 'kanal', name: 'Luftkanal mit Windungen', text: 'Ein Luftkanal aus Polyamid hat enge Windungen, in die man nach dem Druck nicht mehr hineinkommt. Er soll zäh sein und in allen Richtungen halten.', needs: ['zaeh', 'frei'], best: 'sls' },
  { id: 'kette', name: 'Bewegliche Kette', text: 'Eine zähe Kette aus Polyamid soll fertig zusammenhängend aus dem Drucker kommen. Zwischen den Gliedern ist kein Platz, um etwas wegzuschneiden.', needs: ['zaeh', 'frei'], best: 'sls' },
  { id: 'einsatz', name: 'Werkzeugeinsatz mit Kühlkanälen', text: 'Ein kleiner Einsatz aus Stahl für ein Spritzgusswerkzeug soll feine, gebogene Kühlkanäle bekommen. Er wird heiß und hoch belastet.', needs: ['metall', 'fein'], best: 'slm' },
  { id: 'titan', name: 'Halter aus Titan', text: 'Für ein Flugzeug soll ein kleiner, feingliedriger Halter aus Titan entstehen. Er ist hoch belastet und soll leicht sein.', needs: ['metall', 'fein'], best: 'slm' },
  { id: 'pumpe', name: 'Sandform für ein Pumpengehäuse', text: 'Ein einzelnes Pumpengehäuse soll aus Gusseisen gegossen werden. Ein Modell zu bauen lohnt sich nicht, gebraucht wird gleich die Form aus Sand mit ihrem Kern.', needs: ['sand'], best: 'sand' },
  { id: 'kern', name: 'Gewundene Sandkerne', text: 'Für einige Zylinderköpfe braucht die Gießerei Sandkerne mit vielen Windungen. Aus einem Kernkasten ließen sie sich nicht herausziehen.', needs: ['sand'], best: 'sand' },
  { id: 'herz', name: 'Anschauungsmodell eines Herzens', text: 'Ein Anschauungsmodell eines Herzens soll in einem Druck eine durchsichtige Hülle und farbige Adern bekommen.', needs: ['bunt', 'glatt'], best: 'polyjet' },
  { id: 'griff', name: 'Muster für einen Griff', text: 'Ein Muster für einen Schraubendreher soll in einem Druck einen harten Kern und einen weichen, farbigen Griff bekommen. Es wird nur gezeigt.', needs: ['bunt', 'glatt'], best: 'polyjet' },
  { id: 'welle', name: 'Abgenutzte Welle', text: 'An einer großen Welle aus Stahl ist ein Lagersitz abgenutzt. Dort soll neuer Werkstoff aufgetragen und danach abgedreht werden.', needs: ['metall', 'anbau'], best: 'lmd' },
  { id: 'gesenk', name: 'Ausgebrochene Kante am Gesenk', text: 'Am Rand eines schweren Schmiedegesenks ist eine Kante ausgebrochen. Sie soll wieder aufgebaut und danach überfräst werden.', needs: ['metall', 'anbau'], best: 'lmd' },
]
export const amCase = (id: string) => AM_CASES.find((c) => c.id === id)!
// erstes Merkmal, das diesem Verfahren für das Teil fehlt; null: Es ginge auch
export const amMissing = (c: AmCase, offer: AmOfferId): AmNeedId | null => c.needs.find((n) => !AM_OFFERS[offer].can.includes(n)) ?? null
// Warum es ausscheidet; lacks am Verfahren: eigener Grund, wo der allgemeine nicht stimmt (Binder Jetting kann auch bunt drucken)
export const amLacks = (offer: AmOfferId, need: AmNeedId): string => AM_OFFERS[offer].lacks?.[need] ?? AM_NEEDS[need].lacks
export const amFits = (c: AmCase) => AM_OFFER_IDS.filter((o) => amMissing(c, o) === null)

// ---------------------------------------------------------------- Kunststoffe für den Strangdruck

export type TierId = 'einfach' | 'technisch' | 'hoch'
export type StructureId = 'kristallin' | 'amorph'
export const TIERS: readonly { readonly id: TierId; readonly name: string; readonly plain: string }[] = [
  { id: 'hoch', name: 'Hochleistungskunststoffe', plain: 'oben' },
  { id: 'technisch', name: 'technische Kunststoffe', plain: 'in der Mitte' },
  { id: 'einfach', name: 'Standardkunststoffe', plain: 'unten' },
]
export const STRUCTURES: readonly { readonly id: StructureId; readonly name: string; readonly why: string }[] = [
  { id: 'kristallin', name: 'teilkristallin', why: 'Die Ketten liegen zum Teil geordnet' },
  { id: 'amorph', name: 'amorph', why: 'Die Ketten liegen ganz ungeordnet durcheinander' },
]
export type PlasticId = 'pla' | 'abs' | 'pa' | 'pc' | 'peek' | 'pei'
export type Plastic = { readonly id: PlasticId; readonly name: string; readonly tier: TierId; readonly structure: StructureId }
export const PLASTICS: readonly Plastic[] = [
  { id: 'peek', name: 'PEEK', tier: 'hoch', structure: 'kristallin' },
  { id: 'pei', name: 'PEI', tier: 'hoch', structure: 'amorph' },
  { id: 'pa', name: 'PA', tier: 'technisch', structure: 'kristallin' },
  { id: 'pc', name: 'PC', tier: 'technisch', structure: 'amorph' },
  { id: 'pla', name: 'PLA', tier: 'einfach', structure: 'kristallin' },
  { id: 'abs', name: 'ABS', tier: 'einfach', structure: 'amorph' },
]
export const plastic = (id: PlasticId) => PLASTICS.find((p) => p.id === id)!
export const tier = (id: TierId) => TIERS.find((t) => t.id === id)!
export const structure = (id: StructureId) => STRUCTURES.find((s) => s.id === id)!

// Teile, für die eine Stufe reicht bzw. nötig ist
export type FilamentCase = { readonly id: string; readonly text: string; readonly tier: TierId; readonly reason: string }
export const FILAMENT_CASES: readonly FilamentCase[] = [
  { id: 'schild', text: 'Ein Namensschild für einen Schreibtisch', tier: 'einfach', reason: 'Es wird weder warm noch belastet, das Einfachste genügt' },
  { id: 'muster', text: 'Ein Muster, an dem man nur die Größe eines Griffs prüft', tier: 'einfach', reason: 'Es muss nur die Form zeigen, das Einfachste genügt' },
  { id: 'deko', text: 'Eine Figur für ein Regal im Zimmer', tier: 'einfach', reason: 'Sie steht nur da, das Einfachste genügt' },
  { id: 'gehaeuse', text: 'Ein Gehäuse für ein Handgerät, das einen Sturz überstehen muss, bei Raumtemperatur', tier: 'technisch', reason: 'Verlangt ist Zähigkeit, aber keine große Hitze' },
  { id: 'scharnier', text: 'Ein Klemmhalter für Rohre, der Schläge aushalten muss, bei Raumtemperatur', tier: 'technisch', reason: 'Verlangt ist Zähigkeit, aber keine große Hitze' },
  { id: 'schutz', text: 'Eine schlagfeste Abdeckung für eine Bohrmaschine in der Werkstatt', tier: 'technisch', reason: 'Verlangt ist Schlagfestigkeit, aber keine große Hitze' },
  { id: 'turbine', text: 'Ein tragendes Teil neben einem Triebwerk, dauerhaft bei hoher Temperatur', tier: 'hoch', reason: 'Nur diese Stufe trägt auch bei großer Hitze noch Last' },
  { id: 'steril', text: 'Ein Halter in einem Heißdampfgerät, der jeden Tag viele Stunden Last trägt', tier: 'hoch', reason: 'Nur diese Stufe trägt auch bei großer Hitze noch Last' },
  { id: 'motor', text: 'Eine Klammer im Motorraum, dauerhaft sehr heiß und ständig belastet', tier: 'hoch', reason: 'Nur diese Stufe trägt auch bei großer Hitze noch Last' },
]

// ---------------------------------------------------------------- Schichten, Zeit, Toleranz (Längen in mm, Zeiten in min)

const of = (x: number | Rational): Rational => (typeof x === 'number' ? rat(Math.round(x * 1000), 1000) : x)
export const layerCount = (height: number, layer: number): Rational => ratDiv(of(height), of(layer))
// Druckzeit ändert sich umgekehrt zur Schichtdicke
export const printTime = (t0: number | Rational, h0: number, h: number): Rational => ratDiv(ratMul(of(t0), of(h0)), of(h))
export const layerFor = (t0: number, h0: number, t: number): Rational => ratDiv(ratMul(of(t0), of(h0)), of(t))
// Schichtdicke als Anteil der Düse
export const LAYER_SHARE = { min: 0.2, max: 0.75 } as const
export const layerRange = (nozzle: number) => ({ min: ratMul(of(LAYER_SHARE.min), of(nozzle)), max: ratMul(of(LAYER_SHARE.max), of(nozzle)) })
// Toleranz in Prozent der Länge, mindestens least
export const shareOf = (percent: number, length: number | Rational): Rational => ratDiv(ratMul(of(percent), of(length)), rat(100))
export const tolerance = (percent: number, least: number, length: number): Rational => {
  const [share, min] = [shareOf(percent, length), of(least)]
  return ratToNumber(share) > ratToNumber(min) ? share : min
}
export const limitLength = (percent: number, least: number): Rational => ratDiv(ratMul(of(least), rat(100)), of(percent))

// ---------------------------------------------------------------- Kosten (Euro)

export type PrintJob = { readonly hours: number; readonly rate: number; readonly grams: number; readonly perKilo: number }
export const machineCost = (j: PrintJob): Rational => ratMul(of(j.hours), of(j.rate))
export const materialCost = (j: PrintJob): Rational => ratDiv(ratMul(of(j.grams), of(j.perKilo)), rat(1000))
export const printCost = (j: PrintJob): Rational => ratAdd(machineCost(j), materialCost(j))
// Spritzguss: Werkzeug und Kosten je Stück; Drucken ohne Werkzeug
export const toolLimit = (tool: number, print: Rational, moulded: number): Rational => ratDiv(of(tool), ratSub(print, of(moulded)))
export const mouldedCost = (tool: number, moulded: number, count: number): Rational => ratAdd(of(tool), ratMul(of(moulded), of(count)))
export const printedCost = (print: Rational, count: number): Rational => ratMul(print, of(count))

// ---------------------------------------------------------------- Wirkung einer dünneren Schicht

export type EffectId = 'mehr' | 'weniger' | 'gleich'
export const EFFECT_NAMES: Readonly<Record<EffectId, string>> = { mehr: 'nimmt zu', weniger: 'nimmt ab', gleich: 'bleibt etwa gleich' }
export type LayerEffect = { readonly id: string; readonly text: string; readonly effect: EffectId; readonly mis: string; readonly why: string }
// bezogen auf dünnere Schichten; für dickere kehren sich „mehr“ und „weniger“ um
export const LAYER_EFFECTS: readonly LayerEffect[] = [
  { id: 'zeit', text: 'Druckzeit', effect: 'mehr', mis: 'kon-mis-ad-schnell', why: 'Die Düse muss für dieselbe Höhe öfter über das Teil fahren' },
  { id: 'anzahl', text: 'Anzahl der Schichten', effect: 'mehr', mis: 'kon-mis-ad-schnell', why: 'Dieselbe Höhe wird in dünnere Scheiben geteilt' },
  { id: 'kosten', text: 'Preis für die Maschinenzeit', effect: 'mehr', mis: 'kon-mis-ad-schicht', why: 'Die Maschine wird nach Stunden bezahlt, und der Druck dauert länger' },
  { id: 'stufen', text: 'Höhe der Stufen an einer schrägen Fläche', effect: 'weniger', mis: 'kon-mis-ad-stufen', why: 'Eine Stufe ist nur so hoch wie eine Schicht' },
  { id: 'rauheit', text: 'Rauheit einer schrägen Fläche', effect: 'weniger', mis: 'kon-mis-ad-stufen', why: 'Kleinere Stufen machen die Schräge glatter' },
  { id: 'volumen', text: 'Volumen des fertigen Teils', effect: 'gleich', mis: 'kon-mis-ad-schicht', why: 'Das Teil hat dieselbe Form, nur in anderen Scheiben' },
  { id: 'hoehe', text: 'Höhe des fertigen Teils', effect: 'gleich', mis: 'kon-mis-ad-schicht', why: 'Die Form kommt aus der Zeichnung, nicht aus der Schichtdicke' },
]
export const flipped = (e: EffectId, thinner: boolean): EffectId => (thinner || e === 'gleich' ? e : e === 'mehr' ? 'weniger' : 'mehr')
