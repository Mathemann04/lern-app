import type { Explanation } from '../quiz/types.ts'

// Nachhaltig gestalten (M15 Schritt 7; Vorlesung FGK 45–52, Abfallhierarchie nach § 6 Kreislaufwirtschaftsgesetz): Rangfolge am Lebensende,
// Prinzipien, Varianten eines Produkts im Vergleich. Alle Beispiele selbst ausgedacht.

const e = (detailed: string, short: string): Explanation => ({ detailed, short })

export type WasteId = 'vermeiden' | 'wieder' | 'recyceln' | 'verbrennen' | 'deponieren'
export type WasteLevel = { readonly id: WasteId; readonly name: string; readonly means: string }
// von der besten zur schlechtesten Stufe
export const WASTE_LEVELS: readonly WasteLevel[] = [
  { id: 'vermeiden', name: 'Vermeiden', means: 'Der Abfall entsteht gar nicht erst' },
  { id: 'wieder', name: 'Wieder benutzen', means: 'Es bleibt, wie es ist, und wird weiter benutzt' },
  { id: 'recyceln', name: 'Recyceln', means: 'Der Werkstoff wird aufbereitet, daraus entsteht Neues' },
  { id: 'verbrennen', name: 'Verbrennen', means: 'Nur die Wärme wird genutzt, der Werkstoff ist weg' },
  { id: 'deponieren', name: 'Deponieren', means: 'Der Abfall wird abgelagert, nichts wird genutzt' },
]
export const wasteLevel = (id: WasteId) => WASTE_LEVELS.find((w) => w.id === id)!
export const wasteRank = (id: WasteId) => WASTE_LEVELS.findIndex((w) => w.id === id)

// Verwechslung zweier Stufen: gewählt chosen statt right. first: chosen steht zu weit vorn
export function wasteMixup(right: WasteId, chosen: WasteId): { readonly mis: string; readonly why: Explanation } {
  const has = (x: WasteId, y: WasteId) => (right === x && chosen === y) || (right === y && chosen === x)
  if (has('wieder', 'recyceln')) return { mis: 'kon-mis-gs-wieder-recyceln', why: e('Achte auf die Gestalt: Bleibt das Teil, wie es ist, oder wird es zu Rohstoff?', 'Bleibt das Teil, wie es ist, oder wird es zu Rohstoff?') }
  if (has('vermeiden', 'wieder')) return { mis: 'kon-mis-gs-vermeiden', why: e('Gibt es hier schon etwas, das man loswerden will, oder entsteht es gar nicht erst?', 'Will hier jemand etwas loswerden oder nicht?') }
  if (has('recyceln', 'verbrennen')) return { mis: 'kon-mis-gs-verbrennen', why: e('Was ist danach noch da: der Werkstoff oder nur Wärme?', 'Was ist danach noch da: Werkstoff oder nur Wärme?') }
  if (has('verbrennen', 'deponieren')) return { mis: 'kon-mis-gs-verbrennen', why: e('Wird hier noch irgendetwas genutzt, wenigstens Wärme?', 'Wird hier noch etwas genutzt?') }
  if (right === 'vermeiden' || chosen === 'vermeiden') return { mis: 'kon-mis-gs-vermeiden', why: e('Frag zuerst: Gibt es hier überhaupt Abfall?', 'Gibt es hier überhaupt Abfall?') }
  return { mis: 'kon-mis-gs-rangfolge', why: e('Frag dich: Was bleibt übrig? Das ganze Teil, der Werkstoff, nur Wärme oder gar nichts?', 'Was bleibt übrig?') }
}
// Beim Ordnen: early steht zu weit vorn (vor before, das besser ist)
export function wasteOrderTrap(early: WasteId, better: WasteId): { readonly mis: string; readonly why: Explanation } {
  if (better === 'recyceln' && early === 'verbrennen') return { mis: 'kon-mis-gs-verbrennen', why: e('Beim Verbrennen gewinnt man einmal Wärme. Wie oft lässt sich ein Werkstoff neu verarbeiten?', 'Wie oft kann man verbrennen, wie oft neu verarbeiten?') }
  if (better === 'wieder' && early === 'recyceln') return { mis: 'kon-mis-gs-wieder-recyceln', why: e('Aus Altem wieder etwas Neues zu machen braucht viel Energie. Spart man die nicht besser?', 'Aus Altem Neues zu machen braucht viel Energie.') }
  if (better === 'vermeiden') return { mis: 'kon-mis-gs-vermeiden', why: e('Was wäre noch besser, als mit dem Abfall etwas Sinnvolles anzustellen?', 'Was wäre noch besser, als Abfall gut zu nutzen?') }
  return { mis: 'kon-mis-gs-rangfolge', why: e('Vergleiche, was jeweils erhalten bleibt: das Teil, der Werkstoff, nur Wärme oder nichts.', 'Vergleiche, was jeweils erhalten bleibt.') }
}

// je Produkt eine Maßnahme pro Stufe, ohne Punkt
export type WasteProduct = { readonly id: string; readonly name: string; readonly acts: Readonly<Record<WasteId, string>> }
const w = (id: string, name: string, vermeiden: string, wieder: string, recyceln: string, verbrennen: string, deponieren: string): WasteProduct => ({ id, name, acts: { vermeiden, wieder, recyceln, verbrennen, deponieren } })
export const WASTE_PRODUCTS: readonly WasteProduct[] = [
  w('flasche', 'Wasserflasche aus Kunststoff', 'Leitungswasser aus dem eigenen Glas trinken', 'Die leere Flasche spülen und neu befüllen', 'Alte Flaschen zu Flocken mahlen und neu formen', 'Alte Flaschen im Heizkraftwerk verfeuern', 'Alte Flaschen auf einer Halde ablagern'),
  w('palette', 'Transportpalette aus Holz', 'Die Kiste gleich mit Füßen bauen, dann braucht sie keine Palette', 'Die Palette nach dem Transport zurückschicken und neu beladen', 'Kaputte Paletten zu Spanplatten verarbeiten', 'Kaputte Paletten im Ofen verheizen', 'Kaputte Paletten im Boden vergraben'),
  w('reifen', 'Autoreifen', 'Mit dem richtigen Reifendruck fahren, damit das Profil viel länger hält', 'Den noch guten Reifen gebraucht weiterfahren', 'Alte Reifen zu Gummigranulat für Sportböden mahlen', 'Alte Reifen im Zementwerk als Brennstoff nutzen', 'Alte Reifen auf einer Halde stapeln'),
  w('verpackung', 'Füllmaterial im Paket', 'Ein passend kleines Paket wählen, das nichts zum Ausfüllen braucht', 'Das Füllmaterial im nächsten Paket noch einmal verwenden', 'Schaumstoff einschmelzen und Neues daraus spritzen', 'Schaumstoff in der Müllverbrennung in Wärme umwandeln', 'Schaumstoff auf die Deponie fahren'),
  w('buerostuhl', 'Bürostuhl', 'Eine lose Rolle festziehen, statt den Stuhl zu ersetzen', 'Den Stuhl an ein anderes Büro weitergeben', 'Das Gestell aus Aluminium einschmelzen', 'Polster und Bezug im Heizkraftwerk verfeuern', 'Den ganzen Stuhl auf die Deponie bringen'),
  w('gehaeuse', 'Kunststoffgehäuse eines Druckers', 'Den alten Drucker reparieren, sodass kein neues Gehäuse nötig wird', 'Das unbeschädigte Gehäuse in ein anderes Gerät einbauen', 'Das Gehäuse schreddern und Granulat daraus machen', 'Das Gehäuse in der Müllverbrennung verfeuern', 'Das Gehäuse auf einer Halde ablagern'),
  w('oel', 'Öl einer Maschine', 'Das Öl filtern, damit es doppelt so lange im Getriebe bleiben kann', 'Das noch saubere Öl in eine einfachere Maschine füllen', 'Altöl in der Raffinerie zu neuem Grundöl aufbereiten', 'Altöl in einem Kraftwerk verfeuern', 'Mit Altöl getränkten Boden auf eine Sonderdeponie bringen'),
  w('karton', 'Versandkarton', 'Bestellungen sammeln und in einer Lieferung schicken', 'Den Karton umdrehen und noch einmal verschicken', 'Alte Kartons zu neuer Pappe verarbeiten', 'Alte Kartons im Ofen verheizen', 'Alte Kartons unsortiert auf die Deponie kippen'),
  w('fenster', 'Fensterrahmen aus Kunststoff', 'Den Rahmen pflegen und nur die Dichtung wechseln', 'Den ausgebauten Rahmen im Gartenhaus einsetzen', 'Alte Rahmen mahlen und daraus neue Profile pressen', 'Alte Rahmen in der Müllverbrennung verfeuern', 'Alte Rahmen mit dem Bauschutt ablagern'),
  w('becher', 'Getränkebecher auf einem Fest', 'Die Gäste bringen eigene Gläser mit', 'Pfandbecher ausgeben, spülen und wieder ausgeben', 'Benutzte Becher einschmelzen und Eimer daraus formen', 'Benutzte Becher im Heizkraftwerk verfeuern', 'Benutzte Becher auf der Deponie ablagern'),
]
export const wasteProduct = (id: string) => WASTE_PRODUCTS.find((p) => p.id === id)

// ---------------------------------------------------------------- Prinzipien

export type PrincipleId = 'lange' | 'reparatur' | 'material' | 'energie' | 'gift' | 'nachwachsend' | 'kreislauf'
export type Principle = { readonly id: PrincipleId; readonly name: string; readonly test: Explanation }
export const PRINCIPLES: readonly Principle[] = [
  { id: 'lange', name: 'Lange Lebensdauer', test: e('Dann müsste das Produkt durch die Maßnahme später kaputtgehen. Ist das hier der Zweck?', 'Geht das Produkt dadurch später kaputt?') },
  { id: 'reparatur', name: 'Leicht zu reparieren', test: e('Dann müsste sich ein defektes Teil leichter ersetzen lassen. Ist hier etwas defekt?', 'Ist hier etwas defekt?') },
  { id: 'material', name: 'Wenig Material', test: e('Dann müsste das Teil mit weniger Werkstoff auskommen oder weniger Abfall machen. Ist das hier so?', 'Wird hier Werkstoff gespart?') },
  { id: 'energie', name: 'Wenig Energie', test: e('Dann müsste beim Herstellen oder im Betrieb weniger Strom oder Brennstoff verbraucht werden. Ist das hier der Zweck?', 'Wird hier Strom oder Brennstoff gespart?') },
  { id: 'gift', name: 'Keine Problemstoffe', test: e('Dann ginge es um einen Stoff, der Menschen oder Umwelt schadet. Welcher wäre das hier?', 'Welcher schädliche Stoff wäre das hier?') },
  { id: 'nachwachsend', name: 'Nachwachsende Rohstoffe', test: e('Dann käme der Werkstoff von Pflanzen oder Tieren. Ist das hier so?', 'Kommt der Werkstoff hier von Pflanzen oder Tieren?') },
  { id: 'kreislauf', name: 'Im Kreislauf halten', test: e('Dann ginge es darum, am Ende sauberen Werkstoff zurückzubekommen. Ist das hier der Zweck?', 'Geht es hier um sauberen Werkstoff am Ende?') },
]
export const principle = (id: PrincipleId) => PRINCIPLES.find((p) => p.id === id)!
export type PrincipleCase = { readonly id: string; readonly for: PrincipleId; readonly text: string }
const q = (id: string, forId: PrincipleId, text: string): PrincipleCase => ({ id, for: forId, text })
export const PRINCIPLE_CASES: readonly PrincipleCase[] = [
  q('verzinkt', 'lange', 'Ein Zaun wird verzinkt, damit er Jahrzehnte nicht rostet'),
  q('lager', 'lange', 'Ein Motor bekommt größere Lager, die doppelt so lange laufen'),
  q('dichtung', 'lange', 'Eine Staubdichtung schützt das Getriebe vor schnellem Verschleiß'),
  q('zeitlos', 'lange', 'Ein Werkzeugkoffer ist so robust, dass er ein Berufsleben hält'),
  q('buerste', 'reparatur', 'Die Kohlebürsten eines Motors lassen sich mit zwei Schrauben tauschen'),
  q('ersatz', 'reparatur', 'Zu jeder Waschmaschine gibt es zehn Jahre lang Ersatzteile'),
  q('display', 'reparatur', 'Ein gesprungenes Display lässt sich mit einem Schraubendreher wechseln'),
  q('kette', 'reparatur', 'Bei einer Kette ersetzt man ein gerissenes Glied einzeln'),
  q('stanzen', 'material', 'Die Stanzteile liegen eng im Blechstreifen, damit kaum Verschnitt bleibt'),
  q('hohl', 'material', 'Eine Achse wird aus Rohr statt aus vollem Rundstahl gebaut'),
  q('sicke', 'material', 'Eine Blechhaube bekommt Sicken und kommt so mit halber Dicke aus'),
  q('biegen', 'material', 'Ein Winkel wird aus Blech gebogen, statt ihn aus einem Klotz zu fräsen'),
  q('motor', 'energie', 'Eine Pumpe bekommt einen Motor, der weniger Strom braucht'),
  q('isolieren', 'energie', 'Ein Ofen wird dicker gedämmt, damit weniger Wärme verloren geht'),
  q('strom', 'energie', 'Ein Zug speist beim Bremsen Strom ins Netz zurück'),
  q('kalt', 'energie', 'Schrauben werden kalt geformt, damit kein Ofen laufen muss'),
  q('blei', 'gift', 'Elektronik wird ohne Blei gelötet'),
  q('loese', 'gift', 'Ein Lack kommt mit Wasser statt mit giftigem Lösemittel aus'),
  q('asbest', 'gift', 'Bremsbeläge enthalten seit Langem kein Asbest mehr'),
  q('chrom', 'gift', 'Eine Beschichtung verzichtet auf krebserregendes Chrom'),
  q('holz', 'nachwachsend', 'Ein Lampenschirm besteht aus Holzfurnier statt aus Kunststoff'),
  q('hanf', 'nachwachsend', 'Eine Türverkleidung wird mit Hanffasern verstärkt'),
  q('kork', 'nachwachsend', 'Eine Dichtung ist aus Kork gemacht'),
  q('wolle', 'nachwachsend', 'Eine Dämmung besteht aus Schafwolle'),
  q('sorte', 'kreislauf', 'Alle Kunststoffteile eines Mixers sind aus derselben Sorte'),
  q('kennung', 'kreislauf', 'Jedes Teil trägt ein Zeichen für seinen Werkstoff'),
  q('klips', 'kreislauf', 'Kupfer und Stahl lassen sich am Ende mit einem Griff trennen'),
  q('ruecknahme', 'kreislauf', 'Ein Hersteller nimmt alte Geräte zurück und schmilzt das Aluminium ein'),
]

// ---------------------------------------------------------------- Zwei Varianten eines Produkts

export type VariantCase = {
  readonly id: string
  readonly product: string
  // Variante A ist die bessere; in der Aufgabe wird gewürfelt, wie sie heißen
  readonly good: string
  readonly bad: string
  readonly reason: string
  readonly principle: PrincipleId
  // passt ebenso und steht deshalb nicht als falsche Antwort daneben
  readonly also?: PrincipleId
  // falsche Begründung für die schlechtere Variante, falsche für die bessere
  readonly badReason: readonly [text: string, mis: string, why: Explanation]
  readonly goodWrong: readonly [text: string, mis: string, why: Explanation]
  readonly badReason2: readonly [text: string, mis: string, why: Explanation]
}
export const VARIANTS: readonly VariantCase[] = [
  {
    id: 'schrauber', product: 'Akkuschrauber', good: 'Der Akku steckt in einem Schacht', bad: 'Der Akku ist im Griff eingegossen',
    reason: 'ein schwacher Akku lässt sich einzeln ersetzen', principle: 'reparatur',
    badReason: ['ein eingegossener Akku kann nie gestohlen werden', 'kon-mis-gs-neu', e('Mit der Umwelt hat das nichts zu tun. Was geschieht, wenn der Akku nach vier Jahren schwach wird?', 'Was geschieht, wenn der Akku schwach wird?')],
    goodWrong: ['ein Schacht wiegt weniger als eine Vergussmasse', 'kon-mis-gs-leicht', e('Ein paar Gramm machen hier kaum etwas aus. Denk an das Ende der Akku-Lebensdauer.', 'Ein paar Gramm machen hier kaum etwas aus.')],
    badReason2: ['man kauft nach vier Jahren ohnehin ein neues Gerät', 'kon-mis-gs-neu', e('Motor und Getriebe wären dann noch gut. Was passiert mit ihnen?', 'Motor und Getriebe wären dann noch gut.')],
  },
  {
    id: 'halter', product: 'Halter aus Stahl', good: 'Der Halter wird aus einem Blech gebogen', bad: 'Der Halter wird aus einem Klotz gefräst',
    reason: 'fast das ganze Blech steckt danach im Teil', principle: 'material',
    badReason: ['aus einem Klotz wird jedes Teil von selbst stabiler', 'kon-mis-gs-spaene', e('Stabil genug sind beide. Schau, was unter der Fräsmaschine liegt.', 'Schau, was unter der Fräsmaschine liegt.')],
    goodWrong: ['Biegen ist genauer als Fräsen', 'kon-mis-gs-feiner', e('Genauer ist sogar das Fräsen. Es geht um den Werkstoff.', 'Genauer ist sogar das Fräsen.')],
    badReason2: ['die Späne kann man ja einschmelzen, das kostet nichts', 'kon-mis-gs-recyceln', e('Einschmelzen braucht viel Energie. Was wäre besser, als Späne gut zu verwerten?', 'Einschmelzen braucht viel Energie.')],
  },
  {
    id: 'wanne', product: 'Gehäuse mit weichem Griff', good: 'Gehäuse und Griff sind aus einer Sorte Kunststoff', bad: 'Auf das Gehäuse ist Gummi fest aufgespritzt',
    reason: 'am Ende bekommt man sauberen Kunststoff zurück', principle: 'kreislauf',
    badReason: ['mehrere Werkstoffe ergeben beim Einschmelzen einen besseren', 'kon-mis-gs-mischen', e('Gemischt wird aus zwei guten Kunststoffen meist ein schlechter. Was bräuchte man zum Recyceln?', 'Gemischt wird daraus meist ein schlechter Kunststoff.')],
    goodWrong: ['eine Sorte ist immer leichter als zwei', 'kon-mis-gs-leicht', e('Das Gewicht hängt von Dichte und Dicke ab, nicht von der Zahl der Sorten. Denk an das Ende des Geräts.', 'Das Gewicht hängt nicht von der Zahl der Sorten ab.')],
    badReason2: ['man kann das Gerät am Ende ganz verbrennen', 'kon-mis-gs-verbrennen', e('Dann ist der Werkstoff verloren. Gibt es eine bessere Stufe?', 'Dann ist der Werkstoff verloren.')],
  },
  {
    id: 'pumpe', product: 'Wasserpumpe', good: 'Der Dichtring lässt sich einzeln wechseln', bad: 'Der Dichtring ist mit dem Gehäuse vergossen',
    reason: 'ein Teil für wenige Cent hält die Pumpe am Leben', principle: 'reparatur',
    badReason: ['ein vergossener Ring verschleißt nicht', 'kon-mis-gs-neu', e('An der Welle reibt jeder Dichtring. Was tut man, wenn er undicht wird?', 'Was tut man, wenn der Ring undicht wird?')],
    goodWrong: ['ein loser Ring macht die Pumpe leichter', 'kon-mis-gs-leicht', e('Der Ring wiegt so oder so fast nichts. Was wird an einer Pumpe zuerst undicht?', 'Der Ring wiegt so oder so fast nichts.')],
    badReason2: ['eine neue Pumpe ist immer sparsamer als eine alte', 'kon-mis-gs-neu', e('Manchmal ja. Aber auch eine neue Pumpe muss erst hergestellt werden. Was ist hier überhaupt kaputt?', 'Was ist hier überhaupt kaputt?')],
  },
  {
    id: 'waschmaschine', product: 'Waschmaschine', good: 'Sie kostet etwas mehr Material und hält zwanzig Jahre', bad: 'Sie ist etwas leichter gebaut und hält sieben Jahre',
    reason: 'sonst müsste man in dieser Zeit drei Maschinen bauen', principle: 'lange',
    badReason: ['leichter gebaut heißt immer besser für die Umwelt', 'kon-mis-gs-leicht', e('Eine Waschmaschine fährt nicht herum. Zähl die Maschinen in zwanzig Jahren.', 'Zähl die Maschinen in zwanzig Jahren.')],
    goodWrong: ['mehr Material lässt sich am Ende besser verbrennen', 'kon-mis-gs-verbrennen', e('Stahl brennt nicht, und Verbrennen ist kein Ziel. Zähl die Maschinen in zwanzig Jahren.', 'Verbrennen ist kein Ziel.')],
    badReason2: ['die alte wird recycelt, also schadet der häufige Wechsel nicht', 'kon-mis-gs-recyceln', e('Auch Recyceln braucht Energie. Was steht in der Rangfolge weiter oben?', 'Was steht in der Rangfolge weiter oben?')],
  },
  {
    id: 'heizung', product: 'Umwälzpumpe, die dreißig Jahre läuft', good: 'Der Motor ist teurer und braucht halb so viel Strom', bad: 'Der Motor ist billig und braucht doppelt so viel Strom',
    reason: 'über die lange Laufzeit zählt vor allem der Stromverbrauch', principle: 'energie',
    badReason: ['für die Umwelt zählt nur, wie viel Energie die Herstellung braucht', 'kon-mis-gs-nur-herstellung', e('Rechne in Gedanken dreißig Jahre Betrieb dazu.', 'Rechne dreißig Jahre Betrieb dazu.')],
    goodWrong: ['ein teurer Motor besteht immer aus weniger Material', 'kon-mis-gs-nur-herstellung', e('Oft steckt sogar mehr Kupfer darin. Schau auf den Betrieb.', 'Oft steckt sogar mehr Kupfer darin.')],
    badReason2: ['billig heißt, dass weniger Rohstoffe darin stecken', 'kon-mis-gs-nur-herstellung', e('Der Preis sagt das nicht. Und was verbraucht die Pumpe danach jeden Tag?', 'Was verbraucht die Pumpe danach jeden Tag?')],
  },
  {
    id: 'platine', product: 'Ladegerät', good: 'Die Platine ist ohne Blei gelötet', bad: 'Die Platine ist mit bleihaltigem Lot gelötet',
    reason: 'so gelangt später kein giftiges Blei ins Grundwasser', principle: 'gift',
    badReason: ['Blei schmilzt früher, das bisschen Gift spielt keine Rolle', 'kon-mis-gs-gift', e('Früher schmilzt es wirklich. Aber Geräte gibt es zu Millionen, und sie landen irgendwann im Schrott.', 'Geräte gibt es zu Millionen, und sie landen im Schrott.')],
    goodWrong: ['bleifreies Lot macht das Gerät spürbar leichter', 'kon-mis-gs-leicht', e('An einer Platine sind es wenige Gramm. Was ist an Blei das Problem?', 'Was ist an Blei das Problem?')],
    badReason2: ['Blei lässt sich gut recyceln, also schadet es nicht', 'kon-mis-gs-recyceln', e('Nur, wenn jedes Gerät in der richtigen Tonne landet. Was wäre sicherer?', 'Was wäre sicherer als Einsammeln?')],
  },
  {
    id: 'stuhl', product: 'Stuhl', good: 'Sitz aus Buchenholz', bad: 'Sitz aus Kunststoff aus Erdöl',
    reason: 'der Rohstoff wächst wieder nach', principle: 'nachwachsend',
    badReason: ['Kunststoff kann man am Ende verbrennen, Holz nicht', 'kon-mis-gs-verbrennen', e('Holz brennt auch. Und Verbrennen steht in der Rangfolge weit unten. Woher kommt der Rohstoff?', 'Holz brennt auch. Woher kommt der Rohstoff?')],
    goodWrong: ['Holz ist immer leichter als jeder Kunststoff', 'kon-mis-gs-leicht', e('Eine dünne Kunststoffschale ist oft leichter. Es geht um den Ursprung des Werkstoffs.', 'Eine Kunststoffschale ist oft leichter.')],
    badReason2: ['Kunststoff ist billiger, also auch besser für die Umwelt', 'kon-mis-gs-nur-herstellung', e('Der Preis sagt darüber nichts. Woher kommt der Rohstoff?', 'Der Preis sagt darüber nichts.')],
  },
  {
    id: 'regal', product: 'Regal', good: 'Die Bretter sind mit dem Gestell verschraubt', bad: 'Die Bretter sind mit dem Gestell verklebt',
    reason: 'Holz und Metall lassen sich am Ende sauber trennen', principle: 'kreislauf', also: 'reparatur',
    badReason: ['Kleber verschwindet beim Einschmelzen von selbst', 'kon-mis-gs-mischen', e('Kleber und Holz verschmutzen die Schmelze. Was müsste man vorher tun?', 'Kleber und Holz verschmutzen die Schmelze.')],
    goodWrong: ['Schrauben machen das Regal leichter', 'kon-mis-gs-leicht', e('Schrauben wiegen sogar etwas mehr als Kleber. Denk an das Ende des Regals.', 'Schrauben wiegen sogar etwas mehr als Kleber.')],
    badReason2: ['man kann das ganze Regal am Ende verbrennen', 'kon-mis-gs-verbrennen', e('Das Gestell ist aus Metall. Und gibt es eine bessere Stufe als Verbrennen?', 'Das Gestell ist aus Metall.')],
  },
  {
    id: 'deckel', product: 'Haube einer Maschine', good: 'Dünnes Blech mit eingeprägten Sicken', bad: 'Glattes Blech, dafür doppelt so dick',
    reason: 'sie ist genauso steif und braucht viel weniger Stahl', principle: 'material',
    badReason: ['dickes Blech gibt am Ende mehr Schrott zum Recyceln', 'kon-mis-gs-recyceln', e('Mehr Schrott ist kein Ziel. Was steht in der Rangfolge ganz oben?', 'Mehr Schrott ist kein Ziel.')],
    goodWrong: ['Sicken sorgen dafür, dass das Blech nicht rostet', 'kon-mis-gs-spaene', e('Gegen Rost helfen sie nicht. Welche Wirkung haben Falten in einem Blatt Papier?', 'Welche Wirkung haben Falten in einem Blatt Papier?')],
    badReason2: ['glattes Blech braucht man nicht zu bearbeiten, also spart es alles', 'kon-mis-gs-nur-herstellung', e('Das Prägen geschieht in einem Hub. Vergleiche lieber die Mengen an Stahl.', 'Vergleiche lieber die Mengen an Stahl.')],
  },
]
export const variantCase = (id: string) => VARIANTS.find((v) => v.id === id)
