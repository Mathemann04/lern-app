import type { Explanation } from '../quiz/types.ts'

// Einteilung der Fertigungsverfahren nach DIN 8580 (M15 Schritt 7, Vorlesung GL 20–31, FGK 14–15, 185): sechs Hauptgruppen mit ihrem
// Ordnungsmerkmal, die Gruppen von Umformen, Trennen und Fügen und eigene Beispiele. Namen der Gruppen geprüft am 30.12.2026: Trennen 3.1 bis
// 3.6 und Fügen nach DIN 8593 bei de.wikipedia.org („Trennen“, „Fügen“), Umformen 2.1 bis 2.5 nach der Vorlesung. Nicht abgefragt werden
// Lücken und Widersprüche der Unterlagen (Sintern, Strahlen, fehlende Nummern) und der Zusammenhalt der sechsten Hauptgruppe.

const e = (detailed: string, short: string): Explanation => ({ detailed, short })

// ---------------------------------------------------------------- Hauptgruppen

export type Cohesion = 'schaffen' | 'beibehalten' | 'vermindern' | 'vermehren'
export const COHESIONS: readonly Cohesion[] = ['schaffen', 'beibehalten', 'vermindern', 'vermehren']
// test: Rückfrage, wenn jemand diesen Zusammenhalt zu Unrecht wählt
export const COHESION: Readonly<Record<Cohesion, { readonly name: string; readonly means: string; readonly test: Explanation }>> = {
  schaffen: { name: 'wird geschaffen', means: 'Vorher hing noch nichts zusammen.', test: e('Schaffen heißt: Vorher gibt es noch keinen festen Körper. Was liegt hier vorher auf dem Tisch?', 'Was liegt hier vorher auf dem Tisch?') },
  beibehalten: { name: 'bleibt erhalten', means: 'Nichts geht ab, nichts kommt dazu.', test: e('Beibehalten heißt: Der Körper war schon fest, nichts geht ab und nichts kommt dazu. Prüf alle drei Punkte.', 'Geht etwas ab, kommt etwas dazu, war der Körper schon fest?') },
  vermindern: { name: 'wird vermindert', means: 'Vom Teil geht etwas ab.', test: e('Vermindern heißt: Etwas löst sich vom Teil. Was wäre das hier?', 'Was löst sich hier vom Teil?') },
  vermehren: { name: 'wird vermehrt', means: 'Zu einem festen Teil kommt etwas dazu.', test: e('Vermehren heißt: Zu einem Teil, das schon fest ist, kommt etwas dazu und hält daran. Was wäre das hier?', 'Was kommt hier zu einem festen Teil dazu?') },
}

export type MainId = 'urformen' | 'umformen' | 'trennen' | 'fuegen' | 'beschichten' | 'stoff'
export type MainGroup = {
  readonly id: MainId
  readonly no: number
  readonly name: string
  // null: hat in der Vorlesung keinen Eintrag, wird nie abgefragt
  readonly cohesion: Cohesion | null
  // Was geschieht (Satz ohne Punkt), zugleich der Grund für die Einordnung
  readonly does: string
  // Rückfrage, wenn jemand diese Hauptgruppe zu Unrecht wählt; nennt nie die richtige
  readonly test: Explanation
}
export const MAIN_GROUPS: readonly MainGroup[] = [
  { id: 'urformen', no: 1, name: 'Urformen', cohesion: 'schaffen', does: 'Aus formlosem Stoff entsteht zum ersten Mal ein fester Körper', test: e('Beim Urformen gibt es vorher noch keinen festen Körper, nur Schmelze, Pulver oder Ähnliches. Womit beginnt man hier?', 'Womit beginnt man hier: mit formlosem Stoff oder mit einem festen Teil?') },
  { id: 'umformen', no: 2, name: 'Umformen', cohesion: 'beibehalten', does: 'Ein fester Körper bekommt bleibend eine andere Form, kein Stoff geht verloren', test: e('Beim Umformen wird ein fester Körper bleibend verformt, sein Material bleibt vollständig. Darum geht es hier nicht.', 'Umformen verformt einen festen Körper, das Material bleibt vollständig.') },
  { id: 'trennen', no: 3, name: 'Trennen', cohesion: 'vermindern', does: 'Stoff oder ein Teil wird vom Körper gelöst', test: e('Beim Trennen löst sich etwas vom Werkstück, zum Beispiel ein Span. Was löst sich hier?', 'Was löst sich hier vom Werkstück?') },
  { id: 'fuegen', no: 4, name: 'Fügen', cohesion: 'vermehren', does: 'Teile werden auf Dauer miteinander verbunden', test: e('Beim Fügen kommen mindestens zwei Teile zusammen und halten danach. Welche zwei Teile wären das hier?', 'Welche zwei Teile kämen hier zusammen?') },
  { id: 'beschichten', no: 5, name: 'Beschichten', cohesion: 'vermehren', does: 'Eine fest haftende Schicht aus formlosem Stoff kommt auf das Werkstück', test: e('Beim Beschichten haftet am Ende eine Schicht auf dem Werkstück, die vorher formlos war. Wo wäre sie hier?', 'Wo wäre hier die Schicht?') },
  { id: 'stoff', no: 6, name: 'Stoffeigenschaften ändern', cohesion: null, does: 'Die Form bleibt, nur der Werkstoff selbst verhält sich danach anders', test: e('Bei dieser Gruppe geht es nur um den Werkstoff selbst, zum Beispiel wie hart er ist. Was ist hier vor allem anders als vorher?', 'Was ist hier vor allem anders als vorher?') },
]
export const mainGroup = (id: MainId) => MAIN_GROUPS.find((g) => g.id === id)!
export const isMainId = (text: string): text is MainId => MAIN_GROUPS.some((g) => g.id === text)

// ---------------------------------------------------------------- Gruppen

// Gruppen, die in der App vorkommen; bei Urformen, Beschichten und Stoffeigenschaften nur ein Überblick im Baum
export type SubGroup = { readonly no: string; readonly main: MainId; readonly name: string; readonly does: string; readonly test: Explanation }
const sub = (no: string, main: MainId, name: string, does: string, detailed = '', short = detailed): SubGroup => ({ no, main, name, does, test: e(detailed, short) })
export const SUB_GROUPS: readonly SubGroup[] = [
  sub('1.1', 'urformen', 'Aus dem flüssigen Zustand', 'Schmelze wird in einer Form fest'),
  sub('1.4', 'urformen', 'Aus Körnern oder Pulver', 'Pulver wird gepresst und im Ofen fest'),
  sub('1.10', 'urformen', 'Additive Fertigung', 'Der Körper wächst Schicht für Schicht'),
  sub('2.1', 'umformen', 'Druckumformen', 'Der Werkstoff wird vor allem gedrückt', 'Beim Druckumformen wird der Werkstoff vor allem zusammengedrückt. Was macht das Werkzeug hier mit ihm?', 'Wird der Werkstoff hier vor allem zusammengedrückt?'),
  sub('2.2', 'umformen', 'Zugdruckumformen', 'Zug und Druck wirken zugleich', 'Hier müssten Zug und Druck an derselben Stelle zugleich wirken, etwa Zug in einer Richtung und Druck quer dazu. Überleg, was der Werkstoff dort spürt.', 'Wirken Zug und Druck hier an derselben Stelle?'),
  sub('2.3', 'umformen', 'Zugumformen', 'Der Werkstoff wird vor allem gedehnt', 'Beim Zugumformen wird der Werkstoff vor allem gedehnt. Prüf, ob er hier auch gestaucht oder gebogen wird.', 'Wird der Werkstoff hier nur gedehnt?'),
  sub('2.4', 'umformen', 'Biegeumformen', 'Der Werkstoff wird gebogen', 'Beim Biegeumformen entsteht eine Biegung: außen gedehnt, innen gestaucht. Ist das hier das Wesentliche?', 'Ist eine Biegung hier das Wesentliche?'),
  sub('2.5', 'umformen', 'Schubumformen', 'Benachbarte Schichten verschieben oder verdrehen sich', 'Beim Schubumformen gleiten Schichten gegeneinander, etwa beim Verdrehen. Geschieht das hier?', 'Gleiten hier Schichten gegeneinander?'),
  sub('3.1', 'trennen', 'Zerteilen', 'Zwei Schneiden trennen ohne Späne', 'Beim Zerteilen trennt man mechanisch und ohne Späne, zum Beispiel mit einer Schere. Was fällt hier ab?', 'Zerteilen trennt mechanisch und ohne Späne.'),
  sub('3.2', 'trennen', 'Spanen mit geometrisch bestimmter Schneide', 'Eine Schneide mit bekannter Form nimmt Späne ab', 'Hier müsste ein Werkzeug mit wenigen, genau geformten Schneiden Späne abnehmen. Schau dir das Werkzeug an.', 'Hat das Werkzeug wenige, genau geformte Schneiden?'),
  sub('3.3', 'trennen', 'Spanen mit geometrisch unbestimmter Schneide', 'Viele harte Körner nehmen feine Späne ab', 'Hier müssten viele harte Körner arbeiten, jedes anders geformt. Schau dir das Werkzeug an.', 'Arbeiten hier viele harte Körner?'),
  sub('3.4', 'trennen', 'Abtragen', 'Wärme, Strom oder Säure lösen Stoff ohne Schneide', 'Abtragen kommt ohne Schneide aus: Wärme, Strom oder Säure lösen den Stoff. Womit wird hier gearbeitet?', 'Abtragen kommt ohne Schneide aus.'),
  sub('3.5', 'trennen', 'Zerlegen', 'Gefügte Teile kommen wieder auseinander', 'Zerlegen heißt: Was einmal gefügt war, kommt wieder auseinander. War hier etwas gefügt?', 'War hier etwas gefügt?'),
  sub('3.6', 'trennen', 'Reinigen', 'Schmutz oder Fett wird von der Fläche entfernt', 'Beim Reinigen verschwindet nur, was nicht zum Teil gehört, etwa Fett. Was verschwindet hier?', 'Reinigen entfernt nur, was nicht zum Teil gehört.'),
  sub('4.1', 'fuegen', 'Zusammensetzen', 'Teile werden ein- oder aufgelegt, ohne sie zu verspannen', 'Beim Zusammensetzen legt man Teile nur ein, auf oder ineinander. Hält hier noch etwas anderes?', 'Zusammensetzen heißt nur einlegen, auflegen oder einhängen.'),
  sub('4.2', 'fuegen', 'Füllen', 'Ein Hohlkörper wird mit einem Stoff gefüllt', 'Beim Füllen kommt etwas Loses in einen hohlen Körper, etwa eine Flüssigkeit. Ist das hier so?', 'Kommt hier etwas Loses in einen hohlen Körper?'),
  sub('4.3', 'fuegen', 'An- und Einpressen', 'Kräfte pressen die Teile aneinander', 'Hier müssten sich die Teile aneinanderpressen und nur deshalb halten. Was hält sie hier?', 'Hält hier allein die Kraft, mit der sich die Teile pressen?'),
  sub('4.4', 'fuegen', 'Fügen durch Urformen', 'Formloser Stoff wird fest und verbindet dabei', 'Hier müsste ein formloser Stoff um oder zwischen die Teile fließen und fest werden. Fließt hier etwas?', 'Fließt hier ein formloser Stoff um die Teile?'),
  sub('4.5', 'fuegen', 'Fügen durch Umformen', 'Ein Teil wird bleibend verformt und hält das andere', 'Hier müsste ein Teil bleibend verformt werden und das andere festhalten. Wird hier etwas verformt?', 'Wird hier ein Teil bleibend verformt?'),
  sub('4.6', 'fuegen', 'Schweißen', 'Die Teile verschmelzen selbst an der Naht', 'Beim Schweißen werden die Teile selbst an der Naht weich oder flüssig. Ist das hier so?', 'Werden die Teile hier selbst flüssig?'),
  sub('4.7', 'fuegen', 'Löten', 'Flüssiges Lot verbindet, die Teile bleiben fest', 'Beim Löten wird nur ein Zusatzmetall flüssig und verbindet. Gibt es hier eines?', 'Gibt es hier ein Zusatzmetall, das allein flüssig wird?'),
  sub('4.8', 'fuegen', 'Kleben', 'Klebstoff haftet an beiden Teilen und wird fest', 'Beim Kleben haftet ein Klebstoff an beiden Flächen. Gibt es hier einen?', 'Gibt es hier einen Klebstoff?'),
]
export const subGroup = (no: string) => SUB_GROUPS.find((s) => s.no === no)
export const subGroupsOf = (main: MainId) => SUB_GROUPS.filter((s) => s.main === main)

// ---------------------------------------------------------------- Verfahren

// does: Was geschieht (Satz ohne Punkt, sagt nie den Namen einer Hauptgruppe); sub: Gruppe, wenn sie abgefragt wird.
// hard: erst ab Vertiefung, weil Name oder Ablauf auf eine andere Hauptgruppe hindeuten
export type Process8580 = { readonly id: string; readonly name: string; readonly main: MainId; readonly sub?: string; readonly does: string; readonly hard?: true }
const p = (id: string, name: string, main: MainId, sub: string | null, does: string, hard = false): Process8580 => ({ id, name, main, ...(sub ? { sub } : {}), does, ...(hard ? { hard: true as const } : {}) })
export const DIN_PROCESSES: readonly Process8580[] = [
  p('sandguss', 'Ein Gehäuse in Sand gießen', 'urformen', '1.1', 'Schmelze fließt in eine Form und wird fest'),
  p('druckguss', 'Druckgießen von Aluminium', 'urformen', '1.1', 'Ein Kolben presst Schmelze in eine Stahlform, dort wird sie fest'),
  p('feinguss', 'Feingießen eines Laufrads', 'urformen', '1.1', 'Schmelze füllt eine Keramikschale und wird fest'),
  p('kokille', 'Kokillengießen', 'urformen', '1.1', 'Schmelze läuft in eine Form aus Metall und wird fest'),
  p('spritzguss', 'Kunststoff in eine Form spritzen', 'urformen', null, 'Heißer, zähflüssiger Kunststoff füllt eine Form und wird fest'),
  p('fdm', '3D-Drucken mit Filament', 'urformen', '1.10', 'Weicher Kunststoff kommt aus der Düse, wird fest und baut das Teil Schicht für Schicht auf', true),
  p('harz', '3D-Drucken aus flüssigem Harz', 'urformen', '1.10', 'UV-Licht macht flüssiges Harz Schicht für Schicht fest', true),
  p('schmieden', 'Schmieden im Gesenk', 'umformen', '2.1', 'Ein Hammer drückt den glühenden Rohling in ein Werkzeug'),
  p('walzen', 'Walzen von Blech', 'umformen', '2.1', 'Zwei Walzen drücken das Metall dünner'),
  p('fliesspressen', 'Fließpressen', 'umformen', '2.1', 'Ein Stempel drückt den Rohling, bis er durch einen Spalt fließt'),
  p('stauchen', 'Einen Schraubenkopf anstauchen', 'umformen', '2.1', 'Ein Stempel drückt das Ende des Drahts breit'),
  p('gewindewalzen', 'Ein Gewinde walzen', 'umformen', '2.1', 'Profilierte Rollen drücken das Gewinde in den Bolzen, Späne gibt es keine', true),
  p('tiefziehen', 'Tiefziehen eines Topfs', 'umformen', '2.2', 'Ein Stempel zieht das Blech in einen Ring, am Rand wird es dabei zusammengeschoben'),
  p('drahtziehen', 'Drahtziehen', 'umformen', '2.2', 'Draht wird durch eine enge Öffnung gezogen und dabei ringsum gedrückt'),
  p('kragen', 'Kragenziehen an einem Loch', 'umformen', '2.2', 'Ein Stempel weitet ein Loch und stellt den Rand hoch'),
  p('streckziehen', 'Streckziehen', 'umformen', '2.3', 'Das Blech ist am Rand festgeklemmt und wird über einen Klotz gedehnt'),
  p('abkanten', 'Abkanten von Blech', 'umformen', '2.4', 'Ein Stempel drückt das Blech in eine Kerbe, es bekommt einen Winkel'),
  p('rohrbogen', 'Ein Rohr zum Bogen formen', 'umformen', '2.4', 'Das gerade Rohr wird um eine Rolle gelegt und krumm gezogen'),
  p('verdrehen', 'Einen Stab verdrehen', 'umformen', '2.5', 'Ein Ende bleibt fest, das andere wird gedreht, bis der Stab verwunden bleibt'),
  p('scheren', 'Scherschneiden von Blech', 'trennen', '3.1', 'Stempel und Schneidplatte schneiden das Blech durch, ganz ohne Späne'),
  p('messer', 'Eine Dichtung mit dem Messer ausschneiden', 'trennen', '3.1', 'Die Klinge teilt das Material, Späne entstehen nicht'),
  p('kneifen', 'Draht mit der Zange abkneifen', 'trennen', '3.1', 'Zwei Schneiden drücken sich von beiden Seiten in den Draht'),
  p('drehen', 'Drehen einer Welle', 'trennen', '3.2', 'Ein Drehmeißel hebt Späne vom Werkstück ab'),
  p('fraesen', 'Fräsen einer Nut', 'trennen', '3.2', 'Ein Fräser mit einigen Schneiden hebt Späne ab'),
  p('bohren', 'Bohren', 'trennen', '3.2', 'Zwei Schneiden an der Spitze heben Späne ab'),
  p('saegen', 'Absägen einer Stange', 'trennen', '3.2', 'Zähne mit fester Form heben Späne ab'),
  p('schleifen', 'Schleifen eines Lagersitzes', 'trennen', '3.3', 'Unzählige harte Körner in der Scheibe heben winzige Späne ab'),
  p('honen', 'Honen eines Zylinders', 'trennen', '3.3', 'Honsteine mit vielen harten Körnern glätten die Bohrung'),
  p('laeppen', 'Läppen einer Dichtfläche', 'trennen', '3.3', 'Lose harte Körner rollen zwischen Platte und Fläche'),
  p('erodieren', 'Funkenerodieren', 'trennen', '3.4', 'Funken schmelzen und verdampfen kleine Mengen Metall', true),
  p('laser', 'Laserschneiden', 'trennen', '3.4', 'Ein Laserstrahl schmilzt eine schmale Fuge, Gas bläst die Schmelze hinaus', true),
  p('brennen', 'Brennschneiden von dickem Stahl', 'trennen', '3.4', 'Heißer Stahl verbrennt im Sauerstoffstrahl, es bleibt eine Fuge', true),
  p('aetzen', 'Ätzen einer Leiterplatte', 'trennen', '3.4', 'Säure löst das Kupfer an den freien Stellen auf', true),
  p('deckelab', 'Schrauben lösen und einen Deckel abnehmen', 'trennen', '3.5', 'Was verschraubt war, kommt wieder auseinander', true),
  p('lagerab', 'Ein altes Lager aus dem Gehäuse ziehen', 'trennen', '3.5', 'Zwei gefügte Teile kommen wieder auseinander', true),
  p('entfetten', 'Teile im Waschbad entfetten', 'trennen', '3.6', 'Waschlauge löst Öl und Fett von der Fläche', true),
  p('ultraschall', 'Späne und Staub im Ultraschallbad entfernen', 'trennen', '3.6', 'Kleine Blasen lösen den Schmutz von der Fläche', true),
  p('passfeder', 'Eine Passfeder in die Nut legen', 'fuegen', '4.1', 'Das Teil wird nur eingelegt und liegt an seinem Platz', true),
  p('einhaengen', 'Eine Tür in ihre Angeln hängen', 'fuegen', '4.1', 'Die Tür wird nur eingehängt', true),
  p('oel', 'Ein Getriebe mit Öl füllen', 'fuegen', '4.2', 'Öl kommt in das hohle Gehäuse und bleibt darin', true),
  p('schrauben', 'Schrauben', 'fuegen', '4.3', 'Die Schraube presst zwei Teile aufeinander'),
  p('einpressen', 'Ein Lager einpressen', 'fuegen', '4.3', 'Das Lager ist etwas größer als seine Bohrung und klemmt darin'),
  p('schrumpfen', 'Ein heißes Zahnrad auf die Welle schrumpfen', 'fuegen', '4.3', 'Das Rad kühlt ab, zieht sich zusammen und klemmt auf der Welle'),
  p('umspritzen', 'Eine Metallbuchse mit Kunststoff umspritzen', 'fuegen', '4.4', 'Zähflüssiger Kunststoff umschließt die Buchse, wird fest und hält sie', true),
  p('vergiessen', 'Ein Kabel im Stecker mit Harz vergießen', 'fuegen', '4.4', 'Flüssiges Harz umschließt das Kabel, wird fest und hält es', true),
  p('nieten', 'Nieten', 'fuegen', '4.5', 'Der Niet wird breit gedrückt und hält zwei Bleche zusammen', true),
  p('falzen', 'Zwei Blechränder ineinanderfalzen', 'fuegen', '4.5', 'Die Ränder werden umeinandergebogen und halten sich fest', true),
  p('crimpen', 'Einen Kabelschuh aufquetschen', 'fuegen', '4.5', 'Die Hülse wird um das Kabel gequetscht und hält es', true),
  p('punkt', 'Zwei Bleche mit Schweißpunkten verbinden', 'fuegen', '4.6', 'Strom schmilzt beide Bleche an einem Punkt zusammen'),
  p('naht', 'Einen Rahmen schweißen', 'fuegen', '4.6', 'Die Kanten der Teile schmelzen und werden zusammen fest'),
  p('platine', 'Bauteile auf eine Platine löten', 'fuegen', '4.7', 'Flüssiges Lot verbindet Draht und Leiterbahn, beide bleiben fest'),
  p('scheibe', 'Eine Autoscheibe einkleben', 'fuegen', '4.8', 'Klebstoff haftet an Glas und Blech und wird fest'),
  p('lackieren', 'Lackieren', 'beschichten', null, 'Flüssiger Lack kommt auf die Fläche und trocknet dort'),
  p('pulver', 'Pulverlack auf ein Gehäuse aufbringen', 'beschichten', null, 'Pulver haftet auf der Fläche und verschmilzt im Ofen zu einem Film'),
  p('verzinken', 'Feuerverzinken eines Geländers', 'beschichten', null, 'Das Teil taucht in flüssiges Zink, ein dünner Überzug bleibt haften'),
  p('verchromen', 'Verchromen eines Wasserhahns', 'beschichten', null, 'Im Bad setzt sich mit Strom ein dünner Überzug aus Chrom ab'),
  p('emaille', 'Einen Topf emaillieren', 'beschichten', null, 'Glasartiges Pulver verschmilzt im Ofen zu einem festen Überzug'),
  p('auftrag', 'Eine Baggerschaufel mit hartem Schweißgut überziehen', 'beschichten', null, 'Geschmolzenes hartes Metall bleibt als Überzug auf der Schaufel haften', true),
  p('haerten', 'Härten eines Zahnrads', 'stoff', null, 'Der Stahl wird erhitzt und schnell abgekühlt, danach ist er viel härter'),
  p('vergueten', 'Vergüten einer Schraube', 'stoff', null, 'Härten und danach mäßig erwärmen macht den Stahl fest und zugleich zäh'),
  p('gluehen', 'Glühen eines Blechs', 'stoff', null, 'Wärme macht das harte Blech wieder weich und zäh'),
  p('nitrieren', 'Nitrieren einer Kurbelwelle', 'stoff', null, 'Stickstoff wandert in den Rand des Stahls und macht ihn hart', true),
  p('magnet', 'Einen Dauermagneten magnetisieren', 'stoff', null, 'Ein starkes Feld macht den Werkstoff dauerhaft magnetisch', true),
]
export const process8580 = (id: string) => DIN_PROCESSES.find((x) => x.id === id)

// Denkfehler, wenn jemand die Hauptgruppe chosen statt der richtigen nennt
export function mainMixup(x: Pick<Process8580, 'main' | 'sub'>, chosen: MainId): { readonly mis: string; readonly why: Explanation } {
  const pair = new Set<MainId>([x.main, chosen])
  const has = (a: MainId, b: MainId) => pair.has(a) && pair.has(b)
  const why = mainGroup(chosen).test
  if (x.sub === '1.10') return { mis: 'kon-mis-din-druck', why }
  if (pair.has('stoff')) return { mis: 'kon-mis-din-stoff', why }
  if (has('beschichten', 'fuegen')) return { mis: 'kon-mis-din-schicht-fuegen', why }
  if (has('urformen', 'umformen')) return { mis: 'kon-mis-din-ur-um', why }
  if (x.main === 'fuegen' && (chosen === 'umformen' || chosen === 'urformen')) return { mis: 'kon-mis-din-werkzeug', why }
  if (has('trennen', 'umformen')) return { mis: 'kon-mis-din-trennen-um', why }
  return { mis: 'kon-mis-din-zusammenhalt', why }
}
// … beim Zusammenhalt
export function cohesionMixup(x: Pick<Process8580, 'main'>, chosen: Cohesion): { readonly mis: string; readonly why: Explanation } {
  const right = mainGroup(x.main).cohesion
  const why = COHESION[chosen].test
  if (x.main === 'beschichten') return { mis: 'kon-mis-din-nur-fuegen', why }
  if ((right === 'schaffen' && chosen === 'vermehren') || (right === 'vermehren' && chosen === 'schaffen')) return { mis: 'kon-mis-din-schaffen', why }
  return { mis: 'kon-mis-din-zusammenhalt', why }
}
// … bei der Gruppe innerhalb einer Hauptgruppe
export function subMixup(right: string, chosen: string): { readonly mis: string; readonly why: Explanation } {
  const why = subGroup(chosen)!.test
  const pair = [right, chosen].sort().join('|')
  if (right.startsWith('2.')) return { mis: 'kon-mis-din-spannung', why }
  if (right.startsWith('4.')) return { mis: 'kon-mis-din-fuegeart', why }
  if (pair === '3.2|3.3') return { mis: 'kon-mis-din-schneide', why }
  if (right === '3.4' || chosen === '3.4') return { mis: 'kon-mis-din-abtragen', why }
  return { mis: 'kon-mis-din-zerlegen', why }
}

// ---------------------------------------------------------------- Fallen auf Klausurniveau

// Verfahren, bei denen der Name oder das Werkzeug in die Irre führt: Einordnung mit Begründung. reason ohne Punkt; wrong: falsche Gründe
export type TrickyCase = { readonly process: string; readonly reason: string; readonly wrong: readonly (readonly [text: string, mis: string, why: Explanation])[] }
export const TRICKY: readonly TrickyCase[] = [
  {
    process: 'fdm',
    reason: 'Das Teil entsteht erst jetzt, und zwar aus weichem Kunststoff',
    wrong: [
      ['Jede Schicht ist ein eigenes Teil und wird verbunden', 'kon-mis-din-druck', e('Eine Schicht liegt nie als fertiges Teil bereit. In welchem Zustand kommt der Kunststoff aus der Düse?', 'In welchem Zustand kommt der Kunststoff aus der Düse?')],
      ['Die Schichten sind ein Überzug, der auf einem fertigen Werkstück haftet', 'kon-mis-din-druck', e('Dazu müsste es das Werkstück schon geben. Was liegt am Anfang auf dem Druckbett?', 'Was liegt am Anfang auf dem Druckbett?')],
      ['Das Filament ist schon ein fester Draht und wird nur in eine andere Gestalt gebracht', 'kon-mis-din-ur-um', e('Überleg, was in der heißen Düse mit dem Draht geschieht.', 'Was geschieht in der heißen Düse mit dem Draht?')],
    ],
  },
  {
    process: 'nieten',
    reason: 'Am Ende halten zwei Bleche zusammen, darum macht man es',
    wrong: [
      ['Der Niet bekommt bleibend eine neue Gestalt, und nur darauf kommt es an', 'kon-mis-din-werkzeug', e('Der Niet wird wirklich verformt. Eingeteilt wird aber nach dem Zweck: Wozu macht man das?', 'Eingeteilt wird nach dem Zweck: Wozu macht man das?')],
      ['Der Niet liegt danach wie eine Schicht auf dem Blech', 'kon-mis-din-schicht-fuegen', e('Eine Schicht entsteht aus formlosem Stoff. Der Niet war schon vorher fest.', 'Eine Schicht entsteht aus formlosem Stoff.')],
      ['Für den Niet wird ein Loch gebohrt, dabei fallen Späne an', 'kon-mis-din-zusammenhalt', e('Das Bohren ist ein eigener Schritt davor. Gefragt ist nur das Nieten.', 'Das Bohren ist ein eigener Schritt davor.')],
    ],
  },
  {
    process: 'umspritzen',
    reason: 'Danach bilden Buchse und Kunststoff eine feste Verbindung',
    wrong: [
      ['Der Kunststoff ist zuerst formlos, deshalb zählt nur, dass er fest wird', 'kon-mis-din-werkzeug', e('Der Kunststoff wird hier wirklich erst fest. Die Buchse war es aber schon vorher. Wozu dient das Spritzen hier?', 'Wozu dient das Spritzen hier?')],
      ['Der Kunststoff ist nur ein dünner Überzug gegen Rost', 'kon-mis-din-schicht-fuegen', e('Der Kunststoff ist hier selbst ein Bauteil. Was macht er mit der Buchse?', 'Was macht der Kunststoff mit der Buchse?')],
      ['Die Buchse wird durch den Druck in eine andere Gestalt gepresst', 'kon-mis-din-werkzeug', e('Die Buchse sieht danach genauso aus wie vorher.', 'Die Buchse sieht danach genauso aus wie vorher.')],
    ],
  },
  {
    process: 'gewindewalzen',
    reason: 'Die Rollen verdrängen den Werkstoff nur, es fallen keine Späne',
    wrong: [
      ['Jedes Gewinde wird geschnitten, also fallen dabei Späne', 'kon-mis-din-trennen-um', e('Es gibt mehrere Wege zu einem Gewinde. Was tun Rollen mit dem Bolzen?', 'Was tun Rollen mit dem Bolzen?')],
      ['Der Bolzen ist danach fester, und nur um seine Festigkeit geht es', 'kon-mis-din-stoff', e('Fester wird er wirklich. Das ist aber nicht der Zweck: Was hat der Bolzen danach, das er vorher nicht hatte?', 'Was hat der Bolzen danach, das er vorher nicht hatte?')],
      ['Das Gewinde kommt als eigenes Teil auf den Bolzen', 'kon-mis-din-zusammenhalt', e('Es gibt nur den Bolzen, kein zweites Teil. Woraus bestehen die Gänge?', 'Woraus bestehen die Gänge des Gewindes?')],
    ],
  },
  {
    process: 'laser',
    reason: 'In der Fuge fehlt danach Stoff, auch wenn keine Schneide im Spiel ist',
    wrong: [
      ['Der Strahl schmilzt das Blech, und jedes Schmelzen lässt einen Körper neu entstehen', 'kon-mis-din-zusammenhalt', e('Es kommt darauf an, was nach dem Schmelzen geschieht. Wohin bläst das Gas die Schmelze?', 'Wohin bläst das Gas die Schmelze?')],
      ['Der Strahl erhitzt das Blech, damit es härter wird', 'kon-mis-din-stoff', e('Der Rand wird vielleicht etwas härter. Wozu schickt man das Blech aber in die Maschine?', 'Wozu schickt man das Blech in die Maschine?')],
      ['Ohne Schneide und ohne Späne kann nichts abgetrennt werden, das Blech wird nur verformt', 'kon-mis-din-abtragen', e('Eine Schneide ist nicht der einzige Weg. Lege die beiden Stücke wieder aneinander: Passen sie noch lückenlos?', 'Passen die beiden Stücke danach noch lückenlos aneinander?')],
    ],
  },
  {
    process: 'auftrag',
    reason: 'Das harte Metall bleibt als Überzug auf der Schaufel',
    wrong: [
      ['Überall, wo geschweißt wird, verbindet man zwei Teile', 'kon-mis-din-schicht-fuegen', e('Meist ist das so. Hier gibt es aber nur ein Teil. Was ist mit seiner Oberfläche?', 'Hier gibt es nur ein Teil.')],
      ['Geschmolzenes Metall wird fest, und so entsteht die Schaufel', 'kon-mis-din-zusammenhalt', e('Die Schaufel gab es schon vorher. Was ist neu?', 'Die Schaufel gab es schon vorher.')],
      ['Der Stahl der Schaufel wird durch die Hitze härter', 'kon-mis-din-stoff', e('Hart ist hier das Metall, das dazukommt. Wo bleibt es?', 'Hart ist das Metall, das dazukommt.')],
    ],
  },
  {
    process: 'deckelab',
    reason: 'Zwei Teile, die zusammengehalten haben, sind danach wieder einzeln',
    wrong: [
      ['Schrauben verbinden Teile, darum zählt auch das Lösen zum Verbinden', 'kon-mis-din-zerlegen', e('Eingeteilt wird nach dem, was am Ende herauskommt. Hält der Deckel danach noch?', 'Hält der Deckel danach noch?')],
      ['Es fallen keine Späne, deshalb zählt es gar nicht zu den Fertigungsverfahren', 'kon-mis-din-zerlegen', e('Späne sind keine Bedingung. Auch eine Schere kommt ohne Späne aus.', 'Späne sind keine Bedingung.')],
      ['Die Teile bleiben ganz, also ändert sich am Zusammenhalt nichts', 'kon-mis-din-zusammenhalt', e('Die Einzelteile bleiben ganz. Es geht aber um das Gerät: Hängt es noch zusammen?', 'Hängt das Gerät danach noch zusammen?')],
    ],
  },
  {
    process: 'nitrieren',
    reason: 'Nur das Verhalten des Randes ist danach anders',
    wrong: [
      ['Der Stickstoff liegt danach als Überzug auf der Welle', 'kon-mis-din-stoff', e('Ein Überzug läge außen auf und ließe sich abkratzen. Wohin geht der Stickstoff?', 'Wohin geht der Stickstoff?')],
      ['Stickstoff und Stahl sind zwei Teile, die verbunden werden', 'kon-mis-din-stoff', e('Stickstoff ist ein Gas, kein Bauteil.', 'Stickstoff ist kein Bauteil.')],
      ['Die Hitze gibt der Welle eine neue Gestalt', 'kon-mis-din-stoff', e('Eine neue Gestalt wäre sogar ein Fehler. Miss die Welle vorher und nachher.', 'Miss die Welle vorher und nachher.')],
    ],
  },
  {
    process: 'verzinken',
    reason: 'Das flüssige Zink wird erst auf dem Geländer fest und haftet dort als dünner Überzug',
    wrong: [
      ['Zink und Geländer sind zwei Bauteile, die verbunden werden', 'kon-mis-din-schicht-fuegen', e('Ein Bauteil hätte schon vorher eine feste Gestalt. Welche hat das Zink im Bad?', 'Welche Gestalt hat das Zink im Bad?')],
      ['Aus flüssigem Zink entsteht ein neues Geländer', 'kon-mis-din-zusammenhalt', e('Das Geländer hängt schon am Kran, bevor es eintaucht.', 'Das Geländer gab es schon vor dem Bad.')],
      ['Der Stahl rostet danach nicht mehr, weil er selbst ein anderer Werkstoff geworden ist', 'kon-mis-din-stoff', e('Kratz tief genug, dann kommt derselbe Stahl wie vorher zum Vorschein.', 'Unter der Oberfläche ist es derselbe Stahl.')],
    ],
  },
  {
    process: 'crimpen',
    reason: 'Hülse und Kabel halten danach fest aneinander',
    wrong: [
      ['Die Hülse wird gequetscht, und nur ihre neue Gestalt zählt', 'kon-mis-din-werkzeug', e('Die Hülse wird wirklich verformt. Wozu macht man das?', 'Wozu quetscht man die Hülse?')],
      ['Die Zange schneidet das Kabel dabei auf die richtige Länge', 'kon-mis-din-trennen-um', e('Dann wäre das Kabel kaputt. Es soll am Ende festsitzen.', 'Das Kabel soll am Ende festsitzen.')],
      ['Die Hülse ist eine Schicht auf dem Kabel', 'kon-mis-din-schicht-fuegen', e('Eine Schicht entsteht aus formlosem Stoff. Die Hülse war schon vorher fest.', 'Die Hülse war schon vorher fest.')],
    ],
  },
  {
    process: 'entfetten',
    reason: 'Etwas, das an der Fläche haftete, ist danach weg',
    wrong: [
      ['Die Waschlauge legt sich als Schicht auf die Teile', 'kon-mis-din-zusammenhalt', e('Die Lauge wird wieder abgespült. Was fehlt den Teilen danach?', 'Was fehlt den Teilen danach?')],
      ['Die Oberfläche rostet leichter, darum hat sich der Werkstoff geändert', 'kon-mis-din-stoff', e('Ohne Öl rostet Stahl wirklich leichter. Der Stahl selbst ist aber derselbe.', 'Der Stahl selbst ist derselbe geblieben.')],
      ['Gewaschen wird vor dem Kleben, also gehört es zum Verbinden', 'kon-mis-din-zerlegen', e('Es ist nur die Vorbereitung. Gefragt ist, was beim Waschen selbst geschieht.', 'Gefragt ist, was beim Waschen selbst geschieht.')],
    ],
  },
  {
    process: 'spritzguss',
    reason: 'Der zähe Kunststoff wird erst in der Form zu einem festen Körper',
    wrong: [
      ['Kunststoff wird unter Druck in eine neue Gestalt gebracht, wie beim Schmieden', 'kon-mis-din-ur-um', e('Vergleiche, was in die Maschine kommt: beim Schmieden ein fester Rohling, und hier?', 'Was kommt beim Schmieden ins Werkzeug, was hier?')],
      ['Viele Körner Granulat werden zu einem Teil verbunden', 'kon-mis-din-zusammenhalt', e('Von den Körnern ist in der Form nichts mehr übrig. In welchem Zustand kommt der Kunststoff dort an?', 'In welchem Zustand kommt der Kunststoff in der Form an?')],
      ['Der Kunststoff überzieht die Form von innen mit einer festen Schicht', 'kon-mis-din-schicht-fuegen', e('Dann bliebe er in der Form hängen. Was nimmt man am Ende heraus?', 'Was nimmt man am Ende heraus?')],
    ],
  },
]
export const trickyOf = (id: string) => TRICKY.find((t) => t.process === id)
