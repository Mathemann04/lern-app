import { moneyNumber, numberTex, withUnit } from '../kon/format.ts'
import { type SolderSpotId, solderSpotById, solderTilesId } from '../kon/solderSpots.ts'
import { BASE_METALS, GAPS, HIGH_LIMIT, LAPS, MARGIN, SOFT_LIMIT, lapForces, solderById, solderFaultById } from '../kon/soldering.ts'
import { weldCaseById } from '../kon/weldCases.ts'
import { GAP_PLAY_ID, SEAM_PLAY_ID, beamPlayId, filletId, gapId, lapsId, seamsId, soldersId, weldCaseId } from '../kon/weldFigures.ts'
import { type WeldSpotId, weldSpotById, weldTilesId } from '../kon/weldSpots.ts'
import { MEASURES, STAGES, lengthForArea, savedPercent, weldArea, weldVolume } from '../kon/welding.ts'
import { type Rational, ratToNumber } from '../rational.ts'
import type { Card } from './cards.ts'

// Lernkarten „Gestaltung von Schweißverbindungen“ und „Löten und Kleben“, Teil Löten (M15 Schritt 6). Tragfläche, Schweißgut und Ersparnis
// rechnet die Engine (kon/welding.ts); alle Zahlen sind erfunden (dieselben wie in kon/errorRulesSchweissteile.ts).

const WELD = 'kon-schweissteile'
const SOLDER = 'kon-loeten'
const T = String.raw
const num = (x: Rational | number, digits = 2) => numberTex(typeof x === 'number' ? x : ratToNumber(x), digits)
const weldAdvice = (id: WeldSpotId) => ({ chemTask: `${weldSpotById(id)!.name}: ${weldSpotById(id)!.flaw}. Was ändert man?`, lines: [{ label: `${weldSpotById(id)!.fix}. ${weldSpotById(id)!.reason}.` }] })
const solderAdvice = (id: SolderSpotId) => ({ chemTask: `${solderSpotById(id)!.name}: ${solderSpotById(id)!.flaw}. Was ändert man?`, lines: [{ label: `${solderSpotById(id)!.fix}. ${solderSpotById(id)!.reason}.` }] })
const both = (ids: readonly string[]) => ids.flatMap((id) => [{ id, side: 'schlecht' as const }, { id, side: 'gut' as const }])
const measure = (id: string) => MEASURES.find((m) => m.id === id)!
const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1)

// dünne Naht 4 mm, dicke Naht 10 mm dick und 120 mm lang, gleiche Tragfläche
const [THICK, THIN, SHORT] = [10, 4, 120]
const AREA = weldArea(THICK, SHORT)
const LONG = lengthForArea(AREA, THIN)
const [V_THICK, V_THIN] = [weldVolume(THICK, SHORT), weldVolume(THIN, LONG)]
const SAVED = savedPercent(V_THICK, V_THIN)

// gesparte Naht 1,5 m je Stück bei 0,5 m in der Minute, 72 € je Stunde, Werkzeug 1800 € (nicht 60 € je Stunde: da wären Minuten und Euro gleich)
const MINUTES = 1500 / 500
const PER_PIECE = (MINUTES * 72) / 60
const PIECES = 1800 / PER_PIECE

const LAP = lapForces(5, 12)
const base = (id: string) => BASE_METALS.find((b) => b.id === id)!
const range = (id: string) => `${solderById(id).name}: ${withUnit(solderById(id).solidus, '°C', 0)} bis ${withUnit(solderById(id).liquidus, '°C', 0)}`
const fault = (id: string) => ({ chemTask: solderFaultById(id).seen, lines: [{ label: `Ursache: ${solderFaultById(id).cause}` }, { label: `Abhilfe: ${solderFaultById(id).remedy}` }] })
const caseCard = weldCaseById('kasten')!

export const KON_FUEGEN_CARDS: readonly Card[] = [
  // ---------------------------------------------------------------- Gestaltung von Schweißverbindungen
  {
    id: 'kon-schweiss-naehte',
    topic: WELD,
    title: 'Wohin mit der Naht?',
    level: 1,
    figures: [weldTilesId(both(['rippe', 'zugang']))],
    rules: [],
    formulas: [],
    memo: 'Nähte weder häufen noch kreuzen, Ecken von Rippen aussparen. Jede Naht muss für den Brenner erreichbar sein und außerhalb der bearbeiteten Flächen liegen.',
    note: 'Wo sich Nähte treffen, wird es mehrmals sehr heiß: Es entstehen Spannungen und Risse, spitze Enden schmelzen weg. Die Naht selbst ist oft härter als das Blech und macht einen Fräser stumpf.',
    examples: (['rippe', 'kreuzung', 'flaeche'] as const).map(weldAdvice),
    errors: ['kon-mis-sn-haeufen', 'kon-mis-sn-zugang', 'kon-mis-sn-flaeche', 'kon-mis-sn-sorgfalt'],
  },
  {
    id: 'kon-schweiss-waerme',
    topic: WELD,
    title: 'Wohin mit der Wärme?',
    level: 1,
    figures: [weldTilesId(both(['dicke', 'gegenueber']))],
    rules: [],
    formulas: [],
    memo: 'Ähnlich dicke Teile verbinden oder das dicke abschrägen. Rippen gegenüber nur an dickem Blech, an dünnem versetzt. Hohlräume bekommen ein Luftloch.',
    note: 'Dickes Metall zieht die Wärme von der Naht weg, dort bindet sie schlecht; dünnes überhitzt. Und wird ein geschlossener Kasten geglüht, steigt innen der Druck, und die weichen Wände beulen aus.',
    examples: (['dicke', 'gegenueber', 'hohlraum'] as const).map(weldAdvice),
    errors: ['kon-mis-sn-dicke', 'kon-mis-sn-gegenueber', 'kon-mis-sn-hohl'],
  },
  {
    id: 'kon-schweiss-halbzeug',
    topic: WELD,
    title: 'Billig herstellen',
    level: 1,
    figures: [weldTilesId(both(['kante', 'absatz']))],
    rules: [],
    formulas: [],
    memo: 'Bleche und Profile statt Guss- oder Drehteile. Kanten biegen, wo es geht. Ausrichten mit einer Vorrichtung statt mit angedrehten Absätzen.',
    note: 'Halbzeug sind Bleche, Rohre und Profile, die man fertig kauft und nur noch zuschneidet. Jeder Arbeitsgang am Teil kostet bei jedem Stück, eine Vorrichtung nur einmal. Bei ganz wenigen Stücken kann sich das umdrehen.',
    examples: (['halbzeug', 'kante', 'absatz'] as const).map(weldAdvice),
    errors: ['kon-mis-sn-guss', 'kon-mis-sn-kante', 'kon-mis-sn-absatz'],
  },
  {
    id: 'kon-naht-rechnen',
    topic: WELD,
    title: 'Tragfläche und Schweißgut',
    level: 1,
    figures: [filletId({ a: THIN, l: ratToNumber(LONG) })],
    rules: [],
    formulas: [T`A = a \cdot L`, T`V = a^2 \cdot L`],
    memo: 'Tragfläche: Dicke mal Länge. Schweißgut: Dicke mal Dicke mal Länge.',
    note: 'Die Nahtdicke $a$ ist die Höhe des Dreiecks im Querschnitt, dort ist die Naht am dünnsten. Seine Grundseite ist $2 \\cdot a$, die Fläche also $\\frac{2a \\cdot a}{2} = a^2$. Bei $L$ zählen nur die Kanten, an denen wirklich geschweißt ist, ohne Lücken.',
    examples: [
      { chemTask: `Kehlnaht, ${withUnit(THIN, 'mm')} dick und ${withUnit(ratToNumber(LONG), 'mm')} lang.`, lines: [{ label: 'Tragfläche:', latex: T`A = ${THIN} \cdot ${num(LONG)} = ${num(AREA)}\,\text{mm}^2` }, { label: 'Schweißgut:', latex: T`V = ${THIN}^2 \cdot ${num(LONG)} = ${num(V_THIN)}\,\text{mm}^3` }] },
      { chemTask: 'Ein Blech steht senkrecht auf einer Platte und ist links und rechts auf 150 mm geschweißt. Wie lang ist die Naht?', lines: [{ label: 'Zwei Seiten zählen:', latex: T`L = 2 \cdot 150 = 300\,\text{mm}` }] },
    ],
    errors: ['kon-naht-flaeche-quadrat', 'kon-naht-flaeche-schenkel', 'kon-naht-flaeche-halb', 'kon-naht-seite', 'kon-naht-volumen-einfach', 'kon-naht-volumen-halb', 'kon-naht-volumen-doppelt', 'kon-naht-umfang', 'kon-naht-platte', 'kon-naht-luecken', 'kon-naht-stuecke', 'kon-naht-eine', 'kon-naht-laenge-quadrat', 'kon-naht-laenge-mal'],
  },
  {
    id: 'kon-naht-duenn',
    topic: WELD,
    title: 'Lieber lang und dünn',
    level: 1,
    figures: [SEAM_PLAY_ID, seamsId([{ a: THICK, l: SHORT }, { a: THIN, l: ratToNumber(LONG) }])],
    rules: [],
    formulas: [T`\frac{V_{\text{dünn}}}{V_{\text{dick}}} = \frac{a_{\text{dünn}}}{a_{\text{dick}}} \quad (A \text{ gleich})`],
    memo: 'Bei gleicher Tragfläche braucht die halb so dicke Naht nur halb so viel Schweißgut, dafür die doppelte Länge.',
    note: 'Die Dicke zählt beim Schweißgut zweimal, bei der Tragfläche nur einmal. Weniger Schweißgut heißt weniger Zeit, weniger Wärme und weniger Verzug. Die Grenze setzt der Platz für die Länge.',
    examples: [
      { chemTask: `Eine Naht, ${withUnit(THICK, 'mm')} dick und ${withUnit(SHORT, 'mm')} lang, soll nur noch ${withUnit(THIN, 'mm')} dick werden und gleich viel tragen.`, lines: [{ label: 'Neue Länge:', latex: T`L = \frac{${THICK} \cdot ${SHORT}}{${THIN}} = ${num(LONG)}\,\text{mm}` }] },
      { chemTask: 'Wie viel Schweißgut spart das?', lines: [{ label: 'Vorher und nachher:', latex: T`${num(V_THICK)}\,\text{mm}^3 \to ${num(V_THIN)}\,\text{mm}^3` }, { label: 'Bezogen auf die dicke Naht:', latex: T`\frac{${num(V_THICK)} - ${num(V_THIN)}}{${num(V_THICK)}} \cdot 100\,\% = ${num(SAVED)}\,\%` }] },
    ],
    errors: ['kon-mis-sn-dick', 'kon-mis-sn-gleich', 'kon-mis-sn-sicher', 'kon-naht-laenge-gleich', 'kon-naht-laenge-umgekehrt', 'kon-naht-laenge-quadratisch', 'kon-naht-platz', 'kon-naht-anteil', 'kon-naht-bezug', 'kon-naht-quadrat-ersparnis', 'kon-naht-traegt', 'kon-naht-mehr-gut'],
  },
  {
    id: 'kon-verzug-ablauf',
    topic: WELD,
    title: 'Verzug in vier Zuständen',
    level: 1,
    figures: [beamPlayId()],
    rules: [],
    formulas: [],
    memo: 'Heiß wölbt sich die Nahtseite nach außen, kalt ist sie hohl. Dazwischen ist das Teil einen Augenblick lang gerade.',
    note: 'Die heiße Zone will länger werden, der kalte Rest lässt sie nicht. Weil heißer Stahl weich ist, wird sie gestaucht. Kalt fehlt ihr diese Länge, und sie zieht das Teil krumm. Was genau sein muss, bearbeitet man deshalb erst nach dem Schweißen.',
    examples: [
      { chemTask: 'Ein Flachstahl wird oben geschweißt. Was geschieht der Reihe nach?', lines: STAGES.map((s, i) => ({ label: `${i + 1}. ${s.text}` })) },
      { chemTask: 'Die Naht liegt unten. Wohin zeigen am Ende die Enden?', lines: [{ label: 'Kalt ist die Nahtseite zu kurz, sie liegt innen am Bogen' }, { label: 'Die Enden zeigen nach unten, zur Naht hin' }] },
    ],
    errors: ['kon-mis-sn-richtung', 'kon-mis-sn-ablauf', 'kon-mis-sn-zurueck', 'kon-mis-sn-welle'],
  },
  {
    id: 'kon-verzug-verringern',
    topic: WELD,
    title: 'Weniger Verzug',
    level: 1,
    figures: [weldTilesId(both(['naht', 'symmetrie']))],
    rules: [],
    formulas: [],
    memo: 'Dünne, kurze Nähte, auf beiden Seiten gleich, und lange Nähte in kurzen Stücken.',
    note: 'Beim Pilgerschritt läuft jedes Stück auf den schon kalten Anfang des vorigen zu. So ist nie eine lange Strecke zugleich heiß. Engere Toleranzen oder mehr Sorgfalt ändern am Verzug nichts.',
    examples: (['duenn', 'symmetrisch', 'schritte'] as const).map((id) => ({ chemTask: `Warum hilft es, ${{ duenn: 'die Naht dünner auszuführen', symmetrisch: 'die Nähte auf beide Seiten zu verteilen', schritte: 'in kurzen Stücken zu schweißen' }[id]}?`, lines: [{ label: measure(id).why }] })),
    errors: ['kon-mis-sn-einseitig', 'kon-mis-sn-kurz'],
  },
  {
    id: 'kon-schweiss-vergleich',
    topic: WELD,
    title: 'Zwei Ausführungen vergleichen',
    level: 1,
    figures: [weldCaseId(caseCard.id, false)],
    rules: [],
    formulas: [],
    memo: 'Einzelteile, Nahtlänge, Vorbereitung der Kanten, Zugang für den Brenner und Stückzahl vergleichen. Dann mit der wichtigsten Angabe der Aufgabe begründen.',
    note: 'Ein Merkmal zählt nur, wenn es die beiden Ausführungen unterscheidet. Und eine Wahl ohne Lage gibt es nicht: Bei wenigen Stücken gewinnt oft, was ohne neues Werkzeug auskommt, bei vielen, was je Stück Arbeit spart.',
    examples: caseCard.choices.map((c) => ({ chemTask: c.when, lines: [{ label: `Ausführung ${c.pick === 'eins' ? 'A' : 'B'}: ${lower(c.reason)}` }] })),
    errors: ['kon-mis-sn-teile', 'kon-mis-sn-vorteil', 'kon-mis-sn-stueck'],
  },
  {
    id: 'kon-schweiss-kosten',
    topic: WELD,
    title: 'Ab wann lohnt sich das Werkzeug?',
    level: 2,
    figures: [weldCaseId(caseCard.id, false)],
    rules: [],
    formulas: [T`\text{Stückzahl} = \frac{\text{Kosten des Werkzeugs}}{\text{Ersparnis je Stück}}`],
    memo: 'Erst die gesparte Zeit je Stück, dann das gesparte Geld, dann das Werkzeug durch diese Ersparnis teilen.',
    note: 'Der Preis gilt für eine Stunde, die Geschwindigkeit für eine Minute: Rechne zuerst aus, was eine Minute kostet.',
    examples: [
      { chemTask: 'Gebogen fallen je Stück 1500 mm Naht weg, geschweißt werden 500 mm in der Minute, die Stunde kostet 72 €.', lines: [{ label: 'Zeit je Stück:', latex: T`\frac{1500}{500} = ${num(MINUTES)}\,\text{min}` }, { label: 'Geld je Stück, in Euro:', latex: T`${num(MINUTES)} \cdot \frac{72}{60} = ${moneyNumber(PER_PIECE)}` }] },
      { chemTask: 'Das Biegewerkzeug kostet 1800 €. Ab wann ist es bezahlt?', lines: [{ label: 'Durch die Ersparnis je Stück geteilt:', latex: T`\frac{1800}{${moneyNumber(PER_PIECE)}} = ${num(PIECES)}\,\text{Stück}` }] },
    ],
    errors: ['kon-schweiss-zeit-umgekehrt', 'kon-schweiss-zeit-kanten', 'kon-schweiss-zeit-stunde', 'kon-schweiss-lohn-stunde', 'kon-schweiss-lohn-ganz', 'kon-schweiss-lohn-geteilt', 'kon-schweiss-lohn-hundert', 'kon-schweiss-stueck-lohn', 'kon-schweiss-stueck-mal', 'kon-schweiss-stueck-zeit', 'kon-schweiss-seite'],
  },
  // ---------------------------------------------------------------- Löten und Kleben, Teil Löten
  {
    id: 'kon-loet-arten',
    topic: SOLDER,
    title: 'Drei Lötarten',
    level: 1,
    figures: [soldersId(['zinn', 'silber', 'messing', 'nickel'])],
    rules: [],
    formulas: [],
    memo: `Bis ${withUnit(SOFT_LIMIT, '°C', 0)} Weichlöten, darüber Hartlöten, über ${withUnit(HIGH_LIMIT, '°C', 0)} Hochtemperaturlöten. Es zählt die Temperatur, bei der das Lot ganz flüssig ist.`,
    note: 'Beim Weich- und Hartlöten löst ein Flussmittel die Oxidhaut, auf der Lot nicht haftet. Hochtemperaturlöten geschieht im Vakuum oder unter Schutzgas: Ohne Sauerstoff entsteht keine Oxidhaut, also braucht es kein Flussmittel.',
    examples: [
      { chemTask: `${range('silber')}. Wie heißt das Löten?`, lines: [{ label: `Ganz flüssig erst ab ${withUnit(solderById('silber').liquidus, '°C', 0)}, also über ${withUnit(SOFT_LIMIT, '°C', 0)}: Hartlöten` }] },
      { chemTask: `Ein Lot wird ab ${withUnit(430, '°C', 0)} weich und ist ab ${withUnit(480, '°C', 0)} ganz flüssig.`, lines: [{ label: `Es zählen die ${withUnit(480, '°C', 0)}: Hartlöten` }] },
    ],
    errors: ['kon-mis-lo-grenze', 'kon-mis-lo-beginn', 'kon-mis-lo-flussmittel'],
  },
  {
    id: 'kon-lot-wahl',
    topic: SOLDER,
    title: 'Das passende Lot',
    level: 1,
    figures: [soldersId(['zinn', 'zink', 'silber', 'messing'], { service: 160, melts: base('messing').melts })],
    rules: [],
    formulas: [],
    memo: 'Das Lot muss im Betrieb fest bleiben und flüssig werden, bevor das Bauteil schmilzt. Zu beiden Temperaturen braucht es Abstand.',
    note: 'Erst streichen, dann wählen: Was im Betrieb weich würde, fällt weg. Was erst flüssig wird, wenn das Bauteil schon schmilzt, auch. Wird zweimal gelötet, nimmt man für die zweite Lötstelle ein Lot, das früher schmilzt.',
    examples: [
      { chemTask: `Bauteil aus ${base('messing').name}, Schmelzbeginn ${withUnit(base('messing').melts, '°C', 0)}, im Betrieb ${withUnit(300, '°C', 0)}. Passt ${solderById('silber').name}?`, lines: [{ label: range('silber') }, { label: `Beide Abstände sind größer als ${withUnit(MARGIN, '°C', 0)}: passt` }] },
      { chemTask: `Dasselbe Bauteil. Passt ${solderById('zinn').name}?`, lines: [{ label: range('zinn') }, { label: 'Im Betrieb wäre es längst flüssig: passt nicht' }] },
    ],
    errors: ['kon-mis-lo-hitze', 'kon-mis-lo-schmilzt'],
  },
  {
    id: 'kon-loet-schweiss',
    topic: SOLDER,
    title: 'Löten oder schweißen?',
    level: 1,
    rules: [],
    formulas: [],
    memo: 'Löten: nur das Lot schmilzt, wenig Verzug, verschiedene Werkstoffe möglich, aber keine große Hitze und weniger Festigkeit. Schweißen: das Bauteil schmilzt mit, hält viel Kraft und Hitze, verzieht sich aber.',
    note: 'In der Prüfung zählt die Begründung mit der Lage: Welche Angabe schließt ein Verfahren aus?',
    examples: [
      { chemTask: 'Kupferrohr an eine Armatur aus Messing, kaltes Wasser.', lines: [{ label: 'Verschiedene Werkstoffe, keine Hitze, wenig Kraft: löten' }] },
      { chemTask: 'Dicke Träger aus Baustahl, große Last.', lines: [{ label: 'Gleicher Werkstoff, viel Kraft: schweißen' }] },
      { chemTask: 'Halter aus Stahl direkt am Brenner einer Heizung.', lines: [{ label: 'Lot würde im Betrieb weich: schweißen' }] },
    ],
    errors: ['kon-mis-lo-verzug', 'kon-mis-lo-werkstoff'],
  },
  {
    id: 'kon-loet-spalt',
    topic: SOLDER,
    title: 'Der Lötspalt',
    level: 1,
    figures: [GAP_PLAY_ID, gapId('bolzen', 'passend', true)],
    rules: [],
    formulas: [],
    memo: 'Eng und überall gleich breit: Dann saugt der Spalt das Lot von selbst hinein (Kapillarwirkung).',
    note: 'Kapillarwirkung heißt: In engen Spalten steigt eine Flüssigkeit von selbst, auch nach oben, wie Wasser in einem Papiertuch. Ganz ohne Spiel geht es nicht, denn Flussmittel und Lot brauchen Platz.',
    examples: GAPS.filter((g) => g.id !== 'passend').map((g) => ({ chemTask: `${g.name}. Was macht das Lot?`, lines: [{ label: g.happens }] })),
    errors: ['kon-mis-lo-kapillar', 'kon-mis-lo-breit', 'kon-mis-lo-eng', 'kon-mis-lo-ungleich', 'kon-mis-lo-mehr'],
  },
  {
    id: 'kon-loet-ueberlappung',
    topic: SOLDER,
    title: 'Überlappen, aber nicht zu weit',
    level: 1,
    figures: [solderTilesId(both(['stoss', 'rohr'])), lapsId(LAP)],
    rules: [],
    formulas: [],
    memo: 'Lot trägt je Fläche meist weniger als das Bauteil: Teile überlappen oder ineinanderstecken. Zu lang bringt kaum mehr Kraft.',
    note: 'Unter Last tragen vor allem die beiden Enden der Lötfläche. Deshalb wächst die Tragkraft immer langsamer, Blech, Lot und Zeit wachsen weiter. Weichlot trägt weniger als Hartlot und braucht deshalb mehr Überlappung.',
    examples: [
      solderAdvice('stoss'),
      { chemTask: `Im Bild trägt eine Überlappung von ${LAPS[2]} mm ${withUnit(LAP[2], 'kN')}, eine von ${LAPS[3]} mm ${withUnit(LAP[3], 'kN')}. Lohnt sich die längere?`, lines: [{ label: 'Doppelt so viel Lot und Blech, aber kaum mehr Kraft: nein' }] },
    ],
    errors: ['kon-mis-lo-stumpf', 'kon-mis-lo-lang', 'kon-mis-lo-weichhart'],
  },
  {
    id: 'kon-loet-wege',
    topic: SOLDER,
    title: 'Freie Wege und feste Lage',
    level: 1,
    figures: [solderTilesId(both(['luft', 'lage']))],
    rules: [],
    formulas: [],
    memo: 'Luft und Flussmittel brauchen einen Ausweg, der Spalt keine Rillen, das Lot kurze Wege. Ein Absatz hält das Teil an seinem Platz.',
    note: 'An einer Rille reißt die Saugwirkung ab, dahinter bleibt der Spalt leer. Und auf flüssigem Lot rutschen Teile leicht weg.',
    examples: [fault('luft'), fault('nut'), fault('rutsch')],
    errors: ['kon-mis-lo-luft', 'kon-mis-lo-nut', 'kon-mis-lo-lage'],
  },
]
