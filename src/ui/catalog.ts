import { DERIVATIVE_PLAYABLE_COMBOS } from '../engine/tasks/derivativeRecipes.ts'
import { type Block, BEWEGUNG_BLOCKS, BEWEGUNG_PLAYABLE_COMBOS, KRAEFTE_BLOCKS, KRAEFTE_PLAYABLE_COMBOS, DIAGRAMME_BLOCKS, DIAGRAMME_PLAYABLE_COMBOS, CURVE_BLOCKS, CURVE_PLAYABLE_COMBOS, DERIVATIVE_BLOCKS, EINHEITEN_BLOCKS, FRACTION_BLOCKS, EINHEITEN_PLAYABLE_COMBOS, FACHWERK_BLOCKS, FACHWERK_PLAYABLE_COMBOS, FREI_BLOCKS, FREI_PLAYABLE_COMBOS, FUNCTION_BLOCKS, FUNCTION_PLAYABLE_COMBOS, LAGER_BLOCKS, LAGER_PLAYABLE_COMBOS, LIMIT_BLOCKS, LIMIT_PLAYABLE_COMBOS, LINE_BLOCKS, LINE_PLAYABLE_COMBOS, MATRIX_BLOCKS, MATRIX_PLAYABLE_COMBOS, REARRANGE_BLOCKS, VECTOR_BLOCKS, VECTOR_PLAYABLE_COMBOS } from '../engine/tasks/blocks.ts'
import { LOG_BLOCK_ID, POWER_BLOCK_ID, ROOT_BLOCK_ID, TERM_COMBOS } from '../engine/tasks/termCombos.ts'
import { REARRANGE_PLAYABLE_COMBOS } from '../engine/tasks/rearrangeFamilies.ts'
import { LEVELS, type Level } from '../engine/tasks/taskNumber.ts'

// Aufbau der App wie bei Brilliant: Fächer (große Kacheln auf der Startseite, eigene Seite) → Gebiete
// (Kacheln mit eigener Seite) → Themen (eigene Seite mit Stufen und „Üben"). In Mathe heißen die Themen seit M6
// Tätigkeiten und stehen direkt auf der Seite des Fachs (activities). Absichtlich ohne Mathe-Engine, damit die
// Startseite schnell lädt (blocks.ts und rearrangeCombos.ts sind reine Daten).

// Bild eines Gebiets oder Themas (AreaIcon.tsx); jedes Thema mit eigenem Bild, Chemie-Themen ohne
// eigenes (noch „kommt bald") nehmen das Bild ihres Gebiets
export type AreaIcon =
  | 'basics'
  // Grundlagen der Mathe (M14 Schritt 1): zwei Mengen, die sich überschneiden
  | 'sets'
  | 'derivative'
  | 'integral'
  | 'units'
  | 'statics'
  | 'slope'
  | 'fraction'
  | 'rearrange'
  // Vektoren (M7): zwei Pfeile aneinandergehängt
  | 'vectors'
  // Geraden und Ebenen (M7 Schritt 6): Ebene, von einer Geraden durchstoßen
  | 'lines'
  // Matrizen und Gleichungssysteme (M7 Schritt 8a): Matrix in Klammern, eine Zeile und eine Spalte hervorgehoben
  | 'matrices'
  // Grenzwerte (M13 Schritt 3a): Kurve läuft auf ein Loch zu, gestrichelt zur Achse
  | 'limit'
  // Funktion untersuchen (M13 Schritt 6a-1): zwei Äste an einer gestrichelten Polstelle, ein Ast mit hebbarer Lücke
  | 'curve'
  // Funktionen (M13 Schritt 5a-1): Kurve und ihr Spiegelbild an der Winkelhalbierenden
  | 'inverse'
  | 'powers'
  | 'atom'
  | 'nucleus'
  | 'orbitals'
  | 'periodic'
  | 'bond'
  | 'flask'
  | 'equilibrium'
  | 'ph'
  | 'redox'
  // Kachel „Themen mischen" (kein Gebiet, aber im selben Stil)
  | 'mix'
  // Kachel „Probeklausur": Blatt mit Zeilen und Uhr
  | 'exam'
  // Fach Werkstoffkunde und Gebiet „Aufbau der Metalle“: Kristallgitter
  | 'material'
  // Werkstoffkunde (M5): Baum der Werkstoffgruppen, Prüfung (Eindruck im Werkstück), Zustandsdiagramm (Linse), Körner im
  // Gefüge, Hochofen, Kette eines Kunststoffs
  | 'materialTree'
  | 'testing'
  | 'phaseDiagram'
  | 'grains'
  | 'furnace'
  | 'polymer'
  // Konstruktion (M15): Fach (Bauteil mit Maßlinie), Pfanne gießt, Sandform mit Hohlraum, Umformen (Blech im Gesenk), Trennen (Fräser),
  // Fügen (Schweißnaht), Einteilung (Baum mit sechs Gruppen)
  | 'construct'
  | 'casting'
  | 'mould'
  | 'forming'
  | 'printing'
  | 'overhang'
  | 'cutting'
  | 'joining'
  | 'families'
  | 'stairs'
  // Physik (M10): Bewegungen, Diagramme, Würfe, Drehbewegungen, Kräfte, Impuls, Energie, starre Körper, Schwingungen
  | 'motion'
  | 'diagram'
  | 'throw'
  | 'rotation'
  | 'forces'
  | 'momentum'
  | 'energy'
  | 'rigid'
  | 'oscillation'
  // Spielwiese (M11 Schritt 1b-3): Balken auf zwei Lagern, darüber eine Kraft mit Doppelpfeil zum Verschieben
  | 'playground'
  | 'simulator'
  | 'freebody'
  | 'truss'

// Farbe eines Gebiets (Farbfamilie aus index.css, gesetzt über data-tone). Die App selbst ist Blaugrün.
// Nicht green, red, amber (richtig, falsch, Tipp) und nicht teal (App-Farbe).
export type Tone = 'orange' | 'blue' | 'violet' | 'pink' | 'cyan' | 'indigo' | 'sky' | 'fuchsia' | 'emerald' | 'rose'

// Eine Stufe eines Themas mit Vorschau-Formeln (nur Aufgabenterme, keine Lösungen)
export type LevelPreview = {
  readonly level: Level
  // Kurzname der Stufe für die Wahl „Wie verschachtelt?" (Tätigkeiten mit Bausteinen, M6), z. B. „Einstieg"; steht
  // auch vorn im Titel
  readonly name?: string
  readonly title: string
  readonly examples: readonly string[]
  // schon im geführten Modus spielbar
  readonly available: boolean
  // freier Modus in dieser Stufe (ohne Angabe: wie Course.free); false z. B. in Chemie-Stufen ohne Rechnung
  // mit Zahlen (ein Test vergleicht mit der Engine). „Frei" geht dort geführt weiter, mit Hinweis.
  readonly free?: boolean
}

// Ein Unterthema eines Themas, z. B. „Isotope und Ionen" im Atombau. Auf der Themenseite und in der
// Mischung lässt sich ankreuzen, welche Unterthemen drankommen (gespeichert als die nicht angekreuzten,
// skipParts in state/storage.ts). Jede Frage (engine/quiz/types.ts, part) gehört zu genau einem.
export type CoursePart = {
  // fest, nie umbenennen: [a-z0-9-], eindeutig im Thema
  readonly id: string
  // reiner Text ohne Formeln (die Seiten mit Auswahl kommen ohne KaTeX aus)
  readonly title: string
  // Stufen, in denen es dazu Aufgaben gibt (ein Test vergleicht mit der Fragensammlung)
  readonly levels: readonly Level[]
  // Bausteine (M6): Gruppe (Id aus BLOCK_GROUPS in engine/tasks/blocks.ts) und kurzer Zusatz unter dem Titel
  readonly group?: string
  readonly note?: string
}

// Ein Thema, z. B. „Ableiten"
export type Course = {
  readonly id: string
  readonly title: string
  readonly description: string
  readonly icon: AreaIcon
  // Ordner der Lernkarten (Id in explain/cards.ts); null: noch keiner
  readonly cards: string | null
  // leer: Thema kommt bald
  readonly levels: readonly LevelPreview[]
  // freier Modus (Ergebnis eintippen) schon da
  readonly free: boolean
  // was man im freien Modus tut, wenn es nicht „Selbst eintippen“ ist (Freischneiden, M11 Schritt 2b-2: „Pfeile selbst setzen“)
  readonly freeHint?: string
  // gezieltes Üben der häufigsten Fehler schon da
  readonly focus: boolean
  // Unterthemen zum Ankreuzen, in der Reihenfolge der Anzeige; nur bei Themen, die welche haben
  // (Chemie, und seit M6 die Bausteine der Mathe-Tätigkeiten), sonst ohne Angabe
  readonly parts?: readonly CoursePart[]
  // Bausteine statt Unterthemen (M6): je Stufe die Mengen von Bausteinen, die zusammen in einer Aufgabe vorkommen (aus der
  // Engine erzeugt, z. B. rearrangeCombos.ts). Eine Auswahl lässt sich üben, wenn eine dieser Mengen ganz angekreuzt ist;
  // die Seite heißt dann „Seite einer Tätigkeit" (ActivityScreen.tsx)
  readonly blockCombos?: Readonly<Partial<Record<Level, readonly (readonly string[])[]>>>
  // Bausteine nur zum Ankreuzen, Aufgabennummern weiter ohne Baustein („3-4711“; Terme umformen, M13 Schritt 5c-1): Adressen wie
  // „hyperbel.4-3“ gibt es dort nicht
  readonly plainNumbers?: boolean
  // … außer für diese Bausteine (eigene Engine, M13 Schritt 5c-2a: Potenzgesetze, „potenzgesetze.2-4711“; 5c-2b: Wurzelgesetze)
  readonly numberBlocks?: readonly string[]
  // Knopf „nur“ wirkt nur in der eigenen Gruppe (Tätigkeiten, bei denen eine Aufgabe aus jeder Gruppe Bausteine braucht, wie
  // Ableiten mit Funktionen und Regeln, M13 Schritt 4a-1): „nur Kettenregel“ lässt die Funktionen, wie sie sind
  readonly onlyInGroup?: boolean
  // eigene Farbe (sonst die des Gebiets), z. B. bei den Mathe-Tätigkeiten
  readonly tone?: Tone
  // Spielwiese zum Anfassen (M11 Schritt 1b-3, #/spielwiese/<id>): Kachel auf der Seite der Tätigkeit, reiner Text
  readonly playground?: { readonly title: string; readonly description: string }
  // Thema, das noch kommt, dessen Aufgaben es aber schon anderswo gibt (M14): wo, als kurzer Text auf der blassen Kachel
  readonly meanwhile?: string
  // Zwischenüberschrift auf der Seite des Gebiets (Konstruktion, M15 Schritt 1a: „Gießen“, „Pulvermetallurgie“); aufeinanderfolgende
  // Themen mit derselben stehen darunter (sectionsOf)
  readonly section?: string
  // Fundstelle in den Unterlagen, klein auf der Kachel (Konstruktion: „Buch 2.1 und 2.5“, „Vorlesung“)
  readonly place?: string
  // Unterthemen der Gliederung, die dem Thema noch fehlen (M14 Schritt 3), als kurzer Text: Zeile „Kommt noch: …“ auf seiner Seite
  readonly later?: string
  // Thema als Auswahl von Bausteinen einer bisherigen Tätigkeit (M14 Schritt 2, docs/PLAN-M14.md „Technik“): deren Rechenteil
  // baut die Aufgaben, das Thema bietet nur diese Bausteine an. Ohne Angabe ist das Thema seine eigene Quelle mit allen Bausteinen.
  readonly source?: CourseSource
}

// Quelle eines Themas (M14): Id der bisherigen Tätigkeit (Schlüssel in ui/courseEngines.ts) und die Bausteine, die das Thema
// daraus anbietet. Bisher hat jedes Thema höchstens eine Quelle; mehrere kommen mit M14-5b.
export type CourseSource = {
  readonly activity: string
  readonly blocks: readonly string[]
  // Vorsilben der Aufgabennummern, die zu diesem Thema gehören, wenn sie nicht seine Bausteine sind (M14 Schritt 3: In „Funktion
  // untersuchen“ trägt eine Nummer ihre erste Frage oder „diskussion“, und Fragen wie „luecken“ stehen in zwei Themen)
  readonly numbers?: readonly string[]
  // Handwerkszeug (M14 Schritt 5a, docs/PLAN-M14.md „Grundprinzip“ 5): Bausteine früherer Themen derselben Tätigkeit, die in einer
  // Aufgabe dabei sein dürfen, ohne dass man sie hier ankreuzen kann (Potenzen und Wurzeln: die Bruchrechnung). Regel in fitsSource
  readonly tools?: readonly string[]
  // Gäste: Bausteine, die nur vorläufig in diesem Thema stehen und zu einem späteren Thema gehören (Bruchrechnung bis M14-5b:
  // Winkel- und Hyperbelfunktionen, Grenzwerte, Differenzenquotienten), mit ihrem zusätzlichen Handwerkszeug (Brüche mit Wurzeln,
  // mit e und ln, aus Themen nach der Bruchrechnung)
  readonly guests?: Readonly<Record<string, readonly string[]>>
}

// Gehört eine Aufgabe mit diesen Bausteinen (combo) bei dieser Auswahl (chosen: angekreuzte Bausteine des Themas) zum Thema? Ja,
// wenn sie mindestens einen Baustein des Themas hat, alle ihre Bausteine des Themas angekreuzt sind und die übrigen Handwerkszeug
// sind (M14 Schritt 5a: „mindestens ein Unterthema, sonst nur Handwerkszeug“). Ohne Handwerkszeug wie vorher: alle angekreuzt.
export function fitsSource(source: CourseSource, combo: readonly string[], chosen: ReadonlySet<string>): boolean {
  const own = combo.filter((id) => source.blocks.includes(id))
  if (own.length === 0 || !own.every((id) => chosen.has(id))) return false
  const tools = new Set([...(source.tools ?? []), ...own.flatMap((id) => source.guests?.[id] ?? [])])
  return combo.every((id) => source.blocks.includes(id) || tools.has(id))
}

// Themen, deren Bausteine als Handwerkszeug in den Aufgaben eines Themas vorkommen können (M14 Schritt 5a), für den Hinweis über den
// Kästchen: bei Potenzen und Wurzeln die Bruchrechnung, bei Logarithmen dazu Potenzen und Wurzeln; bei der Bruchrechnung die Themen
// der Gäste (Brüche mit Wurzeln, e und ln bis M14-5b)
export function toolTopics(course: Course): readonly Course[] {
  const source = course.source
  if (!source) return []
  const tools = new Set([...(source.tools ?? []), ...Object.values(source.guests ?? {}).flat()])
  if (tools.size === 0) return []
  return COURSES.map((entry) => entry.course).filter(
    (other) => other.id !== course.id && other.source?.activity === source.activity && other.source.blocks.some((id) => tools.has(id)),
  )
}

// Ein Gebiet, z. B. „Differentialrechnung"
export type Area = {
  readonly id: string
  readonly title: string
  readonly description: string
  readonly icon: AreaIcon
  readonly tone: Tone
  // leer: Gebiet kommt bald
  readonly courses: readonly Course[]
  // Kachel „Klausuraufgabe N üben" (#/klausur/<fach>/aufgabe/<N>, engine/<fach>/exam/): Nummer der
  // Aufgabe in der Klausur und ihre Punkte (ein Test vergleicht mit der Engine)
  readonly exam?: { readonly task: number; readonly points: number }
  // Klausur aus Bausteinen (Mathe, M14 Schritt 1): Nummern der Klausuraufgaben aus diesem Gebiet (examBlocks des Fachs), je eine
  // Kachel „Klausuraufgabe N üben“ auf der Seite des Gebiets; eine Aufgabe über zwei Gebiete steht in beiden (Aufgabe 7)
  readonly examTasks?: readonly number[]
  // … ohne eigene Klausuraufgabe: ein Satz dazu (Algebra)
  readonly examNote?: string
}

// Ein Baustein der Klausur (M13): wie oft er in den echten Klausuren vorkam und wie viele Punkte er brachte
// (docs/AUFGABENARTEN.md, „Die Klausur: Aufbau und Gewicht"), wo man ihn übt und ob es die Klausuraufgabe schon gibt. Seit M5
// Schritt 3c auch Klausuraufgaben eines geschätzten Bauplans (Werkstoffkunde: ohne count, Punkte geschätzt)
export type ExamBlock = {
  // Nummer der Klausuraufgabe (Reihenfolge im Überblick: erst Analysis, dann lineare Algebra)
  readonly task: number
  // reiner Text ohne Formeln
  readonly title: string
  // in so vielen der ausgewerteten Klausuren (ExamBlocks.of); ohne: Bauplan geschätzt
  readonly count?: number
  // ohne Altklausuren: woher die Aufgabe kommt, steht statt der Häufigkeit da (Mechanik, M11 Schritt 4a)
  readonly sheets?: string
  // Punkte von–bis; [0, 0]: noch offen (das Kapitel fehlt noch)
  readonly points: readonly [number, number]
  readonly tone: Tone
  readonly icon: AreaIcon
  // Tätigkeit zum Üben und ihre passenden Bausteine (leer: alle); null: Tätigkeit kommt noch
  readonly practice: { readonly course: string; readonly parts: readonly string[] } | null
  // „Themen üben“ (Werkstoffkunde, M5 Schritt 3c): diese Themen mit diesen Unterthemen (leer: alle) gemischt auf der höchsten Stufe
  readonly topics?: readonly { readonly course: string; readonly parts: readonly string[] }[]
  // wo es in der App geübt wird, als kurzer Text (auch, wenn es noch kommt)
  readonly where: string
  // Klausuraufgabe schon da
  readonly ready: boolean
}

export type ExamBlocks = {
  readonly minutes: number
  readonly points: number
  // Zahl der ausgewerteten Klausuren; ohne: Bauplan geschätzt, es liegen keine Altklausuren vor (Werkstoffkunde)
  readonly of?: number
  // geschätzter Bauplan mit eigener Begründung im Klausur-Überblick (Konstruktion 1, M15 Schritt 4: drei Prüfungen lagen vor)
  // lead: erster Satz statt „<Fach>: … Minuten, … Punkte.“, wenn die Punkte der ganzen Klausur nicht feststehen (Mechanik, M11 Schritt 4a)
  readonly basis?: { readonly title: string; readonly text: string; readonly lead?: string }
  readonly blocks: readonly ExamBlock[]
  // Probeklausuren (M13 Schritt 2: „Nur lineare Algebra“, Schritt 8b-5: „Nur Analysis“, Schritt 9: „Ganze Klausur“, steht
  // zuerst); ein Test vergleicht mit der Engine
  readonly mocks?: readonly MockSpec[]
  // Satz unter dem Klausur-Überblick: welche Probeklausur wann kommt
  readonly mockNote: string
  // „Wiederholen“ über die falsch beantworteten Fragen aller Themen (wie Chemie) statt über Klausuraufgaben (Mathe)
  readonly reviewQuestions?: boolean
}

// Eine Probeklausur aus Bausteinen: Schlüssel (#/probeklausur/<key>), kurzer Name, Zeit, Punkte, Bausteine in der
// Reihenfolge der Klausur
export type MockSpec = {
  readonly key: string
  readonly label: string
  readonly minutes: number
  readonly points: number
  readonly blocks: readonly number[]
  // Teil-Probeklausur in Mathe: das Gebiet im Satz nach „zur“ bzw. „der“ („linearen Algebra“, „Analysis“)
  readonly scope?: string
  // Bausteine, die nicht in jeder Probeklausur kommen (ganze Probeklausur Mathe, M13 Schritt 9: so oft wie in den
  // Altklausuren); ein Test vergleicht mit der Engine
  readonly optional?: readonly number[]
}

// Ein Fach, z. B. „Mathematik MB1". Auf der Startseite stehen nur die Fächer als große Kacheln
// (#/fach/<id>, M6 Schritt 1); Fächer ohne spielbares Gebiet stehen dort in der Zeile „Demnächst".
export type Subject = {
  readonly id: string
  readonly title: string
  // Untertitel der Kachel auf der Startseite (reiner Text)
  readonly description: string
  // Bild und Farbe der Kachel und der Seite des Fachs
  readonly icon: AreaIcon
  readonly tone: Tone
  // Namen der Stufen, z. B. „Grundlagen", „Vertiefung", „Klausurniveau"; ihre Zahl ist die Zahl der
  // Stufen. Ohne Angabe: fünf Stufen, genannt „Stufe 1" bis „Stufe 5".
  readonly levelNames?: readonly string[]
  // Kachel „Themen mischen" auf der Startseite: Themen des Fachs ankreuzen, Fragen kommen gemischt
  // (#/mischen/<fach>, ui/mix.ts)
  readonly mix?: boolean
  // … ohne Kachel auf der Seite des Fachs: Die Mischung gibt es nur über „Bausteine üben“ einer Klausuraufgabe über zwei Themen
  // (Mathe seit M14 Schritt 3, Aufgabe 7; die Kachel kommt mit M14-6)
  readonly mixHidden?: boolean
  // Kachel „Probeklausur" auf der Startseite (#/probeklausur/<fach>, S9): Zeit, Punkte und Zahl der Aufgaben,
  // Teil der Klausur (ein Test vergleicht mit der Engine)
  readonly mock?: { readonly minutes: number; readonly points: number; readonly tasks: number; readonly part: number }
  // Klausur aus Bausteinen (M13, Mathe): Klausur-Karte auf der Seite des Fachs und Klausur-Überblick je Baustein; für die
  // Bausteine mit Klausuraufgabe „Klausuraufgabe üben" (#/klausur/<fach>/aufgabe/<N>). Ein Test vergleicht mit der Engine
  readonly examBlocks?: ExamBlocks
  // Seite des Fachs zeigt die Themen als Tätigkeiten (M6, Mathe: Terme umformen, Gleichungen lösen, Ableiten …) statt
  // der Gebiete; die Gebiete bleiben für alte Adressen
  readonly activities?: boolean
  // „Demnächst" auf der Seite des Fachs (sonst die Gebiete ohne spielbares Thema)
  readonly soon?: readonly string[]
  // Seite des Fachs mit Tätigkeiten nach Gebieten gegliedert (Physik, M10: Teile der Vorlesung als Überschriften), kommende
  // Tätigkeiten blass mit „kommt noch“ statt in „Demnächst“
  readonly byArea?: boolean
  // Gliederung wie im Lehrbuch (M14, Mathe seit Schritt 1): alle Gebiete als Kacheln mit ihren Themen, „4 von 7 Themen“ und
  // Klausuraufgaben, kommende blass mit „kommt noch“ an ihrem Platz; Seiten der Gebiete mit allen Themen der Gliederung
  // (kommende blass, mit „bis dahin in …“) und Klausuraufgaben; „Zurück“ von einem Thema führt zu seinem Gebiet
  readonly outline?: boolean
  // Kurze Fragen für jeden Tag (M11 Schritt 4b, Mechanik): eigenes Thema, das nur über „Wiederholen“ erreichbar ist (keine Kachel,
  // keine Mischung); kinds: Art der 1., 2., … neuen Frage des Tages (Unterthemen der Engine), so viele gibt es am Tag
  readonly daily?: { readonly course: Course; readonly kinds: readonly string[] }
  readonly areas: readonly Area[]
}

export const DERIVATIVES = 'ableiten'
export const FRACTIONS = 'brueche'
// „Terme umformen“ geteilt (M14 Schritt 5a): Bruchrechnung behält die Id, dazu Potenzen und Wurzeln und Logarithmen
export const POWERS_ROOTS = 'potenzen-wurzeln'
export const LOGARITHMS = 'logarithmen'
export const REARRANGE = 'umstellen'
export const VECTORS = 'vektoren'
export const LINES = 'geraden'
export const MATRICES = 'matrizen'
// Themen aus der Tätigkeit „Matrizen und Gleichungssysteme“ (M14 Schritt 2), ihre Aufgaben baut deren Rechenteil
export const DETERMINANTS = 'determinanten'
export const SYSTEMS = 'gleichungssysteme'
// Tätigkeit „Grenzwerte“ (M13 Schritt 3a), seit M14 Schritt 3 das Thema „Grenzwerte von Funktionen“ und Quelle der Themen
// „Einseitige Grenzwerte und Pole“ und „Regel von L’Hospital“
export const LIMITS = 'grenzwerte'
export const ONE_SIDED = 'einseitig'
export const HOSPITAL = 'hospital'
// Tätigkeit „Funktionen“ (M13 Schritt 5a-1): Umkehrfunktion, später Definitionsbereich und Graph ablesen; seit M14 Schritt 4 das
// Thema „Umkehrfunktionen“ und Quelle der Themen „Grundbegriffe“, „Exponential- und Logarithmusfunktionen“ und „Trigonometrische,
// Arkus- und Hyperbelfunktionen“
export const FUNCTIONS = 'funktionen'
export const BASICS = 'grundbegriffe'
export const EXP_LOG = 'exp-log'
export const TRIG = 'trig-funktionen'
// Tätigkeit „Funktion untersuchen“ (M13 Schritt 6a-1), seit M14 Schritt 3 das Thema „Kurvendiskussion“ und Quelle der Themen
// „Polynome und gebrochen-rationale Funktionen“ und „Tangenten und Linearisierung“
export const CURVE = 'untersuchen'
export const RATIONAL = 'rationale-funktionen'
export const TANGENTS = 'tangenten'
// Technische Mechanik (M11): Tätigkeiten mit der Vorsilbe „tm-“
export const MECH_LAGER = 'tm-lager'
// Kurze Fragen für jeden Tag (M11 Schritt 4b); ohne „tm-“, weil kein Thema der Auswahl
export const MECH_KURZ = 'mech-kurz'
// seit Schritt 2a
export const MECH_FREI = 'tm-frei'
// seit Schritt 5a
export const MECH_FACHWERK = 'tm-fachwerk'
// Physik (M10): Tätigkeiten mit der Vorsilbe „phys-“, Engine aus Wissensfragen und Rechnungen (engine/phys/)
export const PHYS_EINHEITEN = 'phys-einheiten'
// seit Schritt 2a-1
export const PHYS_BEWEGUNG = 'phys-bewegung'
// seit Schritt 3a-1
export const PHYS_KRAEFTE = 'phys-kraefte'
export const PHYS_DIAGRAMME = 'phys-diagramme'
// Werkstoffkunde (M5): Themen mit der Vorsilbe „wk-“, Engine aus Wissensfragen und Rechnungen (engine/wk/)
export const WK_GRUPPEN = 'wk-gruppen'
// seit Schritt 2b-1
export const WK_ZUSTAND = 'wk-zustandsdiagramme'
export const WK_HEBEL = 'wk-hebelgesetz'
export const WK_ZUG = 'wk-zugversuch'
// seit Schritt 5a-1
export const WK_EIGENSCHAFTEN = 'wk-eigenschaften'
// Konstruktion 1 (M15): Themen mit der Vorsilbe „kon-“, Engine aus Wissensfragen und erzeugten Aufgaben (engine/kon/)
export const KON_GIESSVERFAHREN = 'kon-giessverfahren'
export const KON_GUSSWERKSTOFFE = 'kon-gusswerkstoffe'
export const KON_PRODUKTION = 'kon-produktion'
// seit Schritt 2, frei wie in Chemie (Zahlen tippen, engine/kon/generators/kosten*.ts)
export const KON_KOSTEN = 'kon-kosten'
export const KON_MONTAGE = 'kon-montage'
export const KON_SPANTEILE = 'kon-spanteile'
// seit Schritt 5
export const KON_BIEGEN = 'kon-biegen'
export const KON_UMFORMTEILE = 'kon-umformteile'
// M15 Schritt 6
export const KON_SCHWEISSTEILE = 'kon-schweissteile'
export const KON_LOETEN = 'kon-loeten'
// M15 Schritt 7
export const KON_DIN = 'kon-din8580'
export const KON_GRUNDSAETZE = 'kon-grundsaetze'
// M15 Schritt 8
export const KON_UMFORMGRUNDLAGEN = 'kon-umformgrundlagen'
// M15 Schritt 9
export const KON_ADDITIV = 'kon-additiv'
export const KON_DRUCKTEILE = 'kon-druckteile'
export const ATOMBAU = 'chem-atombau'
export const STOFFMENGE = 'chem-stoffmenge'
export const GLEICHUNGEN = 'chem-gleichungen'
export const LOESUNGEN = 'chem-loesungen'
export const IONEN = 'chem-ionen'
export const MOLEKUELE = 'chem-molekuele'
export const ZMK = 'chem-zmk'
export const METALLE = 'chem-metalle'
export const ELEKTRONEN = 'chem-elektronen'
export const PSE = 'chem-pse'
export const TRENDS = 'chem-trends'
export const MWG = 'chem-mwg'
export const ENERGIE = 'chem-energie'

// Chemie-Themen: Ids mit „chem-", Engine aus Wissensfragen (engine/chem/)
export const isChemCourse = (id: string) => id.startsWith('chem-')
// Physik-Tätigkeiten: Ids mit „phys-“ (M10), Engine wie Chemie aus Wissensfragen und Rechnungen (engine/phys/)
export const isPhysCourse = (id: string) => id.startsWith('phys-')
// Werkstoffkunde-Themen: Ids mit „wk-“ (M5), Engine wie Chemie aus Wissensfragen und Rechnungen (engine/wk/)
export const isWkCourse = (id: string) => id.startsWith('wk-')
// Konstruktion: Ids mit „kon-“ (M15), Engine wie Chemie (engine/kon/)
export const isKonCourse = (id: string) => id.startsWith('kon-')
// Themen mit Wissensfragen und Rechnungen (engine/quiz/topicEngine.ts): Chemie, Physik, Werkstoffkunde und Konstruktion. Frei rechnen geht
// dort im geführten Bildschirm (Zahlen eintippen), nicht mit der Mathe-Tastatur
export const isQuizCourse = (id: string) => isChemCourse(id) || isPhysCourse(id) || isWkCourse(id) || isKonCourse(id)

// Themen mit Testseite in der Formel-Galerie (auch solche, die noch nicht spielbar sind); bei Chemie
// die Seite „Fragen durchsehen"
export const GALLERY_COURSES: readonly string[] = [DERIVATIVES, FRACTIONS, REARRANGE, ATOMBAU, GLEICHUNGEN, STOFFMENGE, LOESUNGEN, IONEN, MOLEKUELE, ZMK, METALLE, ELEKTRONEN, PSE, TRENDS, MWG, ENERGIE]

// Ableiten (seit M13 Schritt 4a-1 mit Bausteinen): Die Stufe sagt nur, wie viele Regeln ineinander stecken; was drankommt,
// sagen die angekreuzten Funktionen und Regeln (engine/tasks/derivativeRecipes.ts). Alte Nummern („3-4711“) bauen weiter
// ihre Aufgabe von früher.
const derivativeLevels: LevelPreview[] = [
  {
    level: 1,
    available: true,
    name: 'Einstieg',
    title: 'Einstieg – eine Funktion, eine Regel',
    examples: [String.raw`4x^3 - \frac{2}{x} + \sqrt{x}`, String.raw`e^{3x - 1}`, String.raw`x\ln x`, String.raw`x^2 + y^2 = 25`],
  },
  {
    level: 2,
    available: true,
    name: 'Grundlagen',
    title: 'Grundlagen – eine Regel, mehrere Funktionen',
    examples: [String.raw`x^2 e^x`, String.raw`\ln(x^2 + 1)`, String.raw`\frac{\sin x}{x^2}`, String.raw`(\ln x)^2`],
  },
  {
    level: 3,
    available: true,
    name: 'Kombiniert',
    title: 'Kombiniert – zwei Regeln ineinander',
    examples: [String.raw`x^2 e^{-3x}`, String.raw`\sin\left(e^{2x}\right)`, String.raw`\frac{x}{\sqrt{x^2 + 1}}`],
  },
  {
    level: 4,
    available: true,
    name: 'Klausur',
    title: 'Klausur – drei Regeln ineinander',
    examples: [String.raw`\arctan\left(\sqrt{e^{2x} + 1}\right)`, String.raw`\frac{x^2 e^{-3x}}{\sqrt{x^2 + 1}}`],
  },
  {
    level: 5,
    available: true,
    name: 'Profi',
    title: 'Profi – vier Regeln ineinander',
    examples: [String.raw`x\ln\left(\sin\left(e^{2x}\right) + 2\right)`, String.raw`x^{\sin\left(\sqrt{x^2 + 1}\right)}`],
  },
]

// Terme umformen (früher „Vereinfachen“): Die Stufen bringen vorerst noch Stoff (Stufe 1 Zahlenbrüche … Stufe 5 alles), darum
// heißen sie kurz nach ihm statt wie bei den anderen Tätigkeiten (M13 Schritt 5c-1, docs/ENTSCHEIDUNGEN.md).
const fractionLevels: LevelPreview[] = [
  {
    level: 1,
    available: true,
    name: 'Zahlen',
    title: 'Zahlenbrüche: bis zu vier Brüche, Punkt vor Strich, Klammern, Dezimalzahlen',
    examples: [String.raw`\frac{3}{4} - \frac{2}{3} \cdot \frac{9}{8}`, String.raw`\left(\frac{5}{6} - 0{,}75\right) : \frac{7}{12}`, String.raw`\frac{\frac{3}{4} - \frac{1}{6}}{\frac{7}{8}}`],
  },
  {
    level: 2,
    available: true,
    name: 'Produkte',
    title: 'Bruchterme mit Produkten: Hauptnenner, über Kreuz kürzen, viele Buchstaben',
    examples: [String.raw`\frac{5}{6a^2b} - \frac{3}{4ab^3} + \frac{1}{3b}`, String.raw`\frac{12m^3n}{18mn^4} \cdot \frac{9n^2}{4m}`, String.raw`\frac{3x}{4y} : \frac{9x^2}{8y^3} - \frac{2}{3x}`],
  },
  {
    level: 3,
    available: true,
    name: 'Summen',
    title: 'Summen in Zähler und Nenner: ausklammern, binomische Formeln, vertauschte Differenzen',
    examples: [String.raw`\frac{a^2 - b^2}{ab - b^2}`, String.raw`\frac{3}{2x - 6} - \frac{x}{x^2 - 9}`, String.raw`\frac{x^2 - 4}{3x} \cdot \frac{6x^2}{x^2 + 4x + 4}`],
  },
  {
    level: 4,
    available: true,
    name: 'Zerlegen',
    title: 'Zerlegen: Zahl vorn, zwei Buchstaben, in Gruppen; Doppelbrüche, Sinus und Kosinus',
    examples: [String.raw`\frac{2x^2 - x - 3}{x^2 - 1}`, String.raw`\frac{ax - ay + bx - by}{x^2 - y^2}`, String.raw`\frac{\frac{1}{a} - \frac{1}{b}}{\frac{1}{a^2} - \frac{1}{b^2}}`],
  },
  {
    level: 5,
    available: true,
    name: 'Profi',
    title: 'Profi: alles ineinander, dritte Potenzen, Partialbruchzerlegung, Teleskopsummen, komplexe Zahlen, Differenzenquotienten, Grenzwerte, Winkel- und Hyperbelfunktionen',
    examples: [String.raw`\frac{\sqrt{x+h} - \sqrt{x}}{h}`, String.raw`\frac{3 + 4\mathrm{i}}{1 - 2\mathrm{i}}`, String.raw`{\frac{2}{x^2 - 1} = \frac{1}{x - 1} - \frac{1}{x + 1}}`],
  },
]

// Potenzen und Wurzeln (M14 Schritt 5a): Potenz- und Wurzelgesetze in jeder Stufe, Brüche mit Wurzeln in Stufe 5. Beispiele aus der
// Engine (Aufgaben der Bausteine).
const powerRootLevels: LevelPreview[] = [
  {
    level: 1,
    available: true,
    name: 'Zahlen',
    title: 'Zahlen: gleiche Basis, negative Hochzahlen, Wurzeln aus Zahlen, Brüche als Hochzahl',
    examples: [String.raw`\frac{2^{6}}{\left(2^{-1}\right)^{2} \cdot 2^{4} \cdot 5^{0}}`, String.raw`\frac{\sqrt{15} \cdot \sqrt{18} \cdot \sqrt{24}}{\sqrt{6}}`, String.raw`\sqrt{3^{5}} \cdot 3^{-\frac{7}{2}} \cdot 2^{-\frac{5}{3}}`],
  },
  {
    level: 2,
    available: true,
    name: 'Buchstaben',
    title: 'Buchstaben: Klammern mit Hochzahl, Wurzeln als Potenzen, teilweise Wurzel ziehen, Nenner rational machen',
    examples: [String.raw`\frac{\left(z^{-2} v^{-2}\right)^{2}}{10 v^{-5}}`, String.raw`\frac{y^{\frac{5}{6}} \cdot \sqrt[3]{y}}{y^{-\frac{1}{4}}}`, String.raw`\frac{3}{2\sqrt[3]{9q^{2}}}`],
  },
  {
    level: 3,
    available: true,
    name: 'Kombiniert',
    title: 'Kombiniert: n in der Hochzahl, Summen als Basis, Brüche in Klammern; Summen mit Wurzeln, binomische Formeln, mit dem Gegenstück erweitern',
    examples: [String.raw`\frac{p^{-n - 2}}{p^{4} p^{n - 3}}`, String.raw`3\sqrt{150} + 2\sqrt{24}`, String.raw`\frac{2\sqrt{5} - \sqrt{10}}{2\sqrt{5} + \sqrt{10}}`],
  },
  {
    level: 4,
    available: true,
    name: 'Ausklammern',
    title: 'Ausklammern: Summen von Potenzen mit n; Wurzeln mit verschiedenen Wurzelexponenten, Summen mit Buchstaben unter der Wurzel',
    examples: [String.raw`\frac{3^{2n + 1} + 3^{2n - 1}}{2 \cdot 3^{2n + 2} - 2 \cdot 3^{2n} - 3^{2n - 1}}`, String.raw`2\sqrt{20v^{3}} - 2\sqrt{20v} + \sqrt{125v^{3}}`, String.raw`\frac{\sqrt[5]{b^{4}r^{5}} \cdot r^{-\frac{1}{6}}}{\sqrt[6]{r}}`],
  },
  {
    level: 5,
    available: true,
    name: 'Profi',
    title: 'Profi: alles ineinander, Wurzeln in Wurzeln, Brüche mit Wurzeln',
    examples: [String.raw`\frac{\left(\frac{s^{3n - 2} x^{-2}}{s^{2n + 1} x^{n - 2}}\right)^{2}}{s^{n + 1}}`, String.raw`\sqrt[3]{w^{2}\sqrt[3]{w^{5}}}`, String.raw`\frac{\sqrt{x}}{\sqrt{x} - \sqrt{a}}`],
  },
]

// Logarithmen (M14 Schritt 5a): Logarithmengesetze in jeder Stufe, Brüche mit e und ln ab Stufe 4. Beispiele aus der Engine.
const logLevels: LevelPreview[] = [
  {
    level: 1,
    available: true,
    name: 'Zahlen',
    title: 'Logarithmen von Zahlen: Werte, Summen von Logarithmen, Basis hoch Logarithmus',
    examples: [String.raw`3 \ln\sqrt[4]{e^{3}} + \log_{4} 8`, String.raw`\log_{2}\sqrt[4]{32} - \log_{8} \frac{1}{16} - 3 \ln e^{2}`, String.raw`2^{\log_{2} 5 - 2 \log_{2} 3 + 1}`],
  },
  {
    level: 2,
    available: true,
    name: 'Zerlegen',
    title: 'Zerlegen: Logarithmus eines Produkts, Bruchs, einer Potenz oder Wurzel als Summe schreiben',
    examples: [String.raw`\ln\frac{z^{2} \sqrt{v}}{\sqrt[3]{r^{2}}}`, String.raw`\lg\frac{\sqrt[3]{p^{2}} \sqrt{v^{3}}}{1000}`, String.raw`\ln\frac{r^{5} \sqrt{u}}{\sqrt{e}}`],
  },
  {
    level: 3,
    available: true,
    name: 'Zusammenfassen',
    title: 'Zusammenfassen zu einem Logarithmus, Basis hoch Summe, Basiswechsel, vertauschte Basen',
    examples: [String.raw`2 \ln z - 4 \ln v - 5 \ln q`, String.raw`10^{\lg r + 2 \lg q - \lg 5 - 2 \lg p}`, String.raw`\log_{100} w + 3 \log_{100} y - 2 \lg x`],
  },
  {
    level: 4,
    available: true,
    name: 'Verschachtelt',
    title: 'Verschachtelt: Logarithmen tiefer zerlegen und zusammenfassen, abschätzen; Brüche mit e und ln',
    examples: [String.raw`\ln\sqrt{\frac{y^{4} z}{e^{3}}}`, String.raw`3 \log_{2} r - \log_{2} w + \frac{1}{3} \log_{2} b + 2 \log_{2} 7`, String.raw`\frac{3e^{x} + 6}{e^{2x} + 2e^{x}}`],
  },
  {
    level: 5,
    available: true,
    name: 'Profi',
    title: 'Profi: alles ineinander, Produkte von Logarithmen, e hoch eine Summe, Brüche mit e und ln',
    examples: [String.raw`e^{-2 + \frac{1}{3} \ln z}`, String.raw`\log_{8}\sqrt{125} \cdot \log_{5} 32`, String.raw`\frac{e^{x}\ln x + \ln x}{e^{2x} + e^{x}}`],
  },
]

// Gleichungen (Plan M3, bis M13 Schritt 5c-1 „Gleichungen umstellen“, bis M14 Schritt 5a „Gleichungen lösen“): Stufen 1 bis 5 geführt und frei spielbar. Seit M6 (Schritt 3) heißt die Stufe nur
// noch „wie verschachtelt"; was drankommt, sagen die angekreuzten Bausteine. Die Beispiele zeigt die Galerie, die Seite
// der Tätigkeit zieht ein Beispiel aus der Auswahl.
const rearrangeLevels: LevelPreview[] = [
  {
    level: 1,
    available: true,
    name: 'Einstieg',
    title: 'Einstieg – ein Baustein, wenige Schritte',
    examples: [String.raw`y = \frac{3(x - a)}{b} + c`, String.raw`y = m(x - a) + b \;\text{ nach } m`, String.raw`\frac{x}{a} - \frac{b}{c} = d`],
  },
  {
    level: 2,
    available: true,
    name: 'Grundlagen',
    title: 'Grundlagen – ein Baustein, mehrere Schritte',
    examples: [String.raw`a(x + b) = c(x - d)`, String.raw`\frac{a}{x} + b = c`, String.raw`y = \frac{a}{b - x}`],
  },
  {
    level: 3,
    available: true,
    name: 'Kombiniert',
    title: 'Kombiniert – zwei Bausteine ineinander oder nebeneinander',
    examples: [String.raw`b\sqrt{\frac{x + a}{x - a}} - c = y`, String.raw`\sqrt{x + a} + \sqrt{x - b} = y`, String.raw`\frac{a}{1 + \frac{b}{x}} = c`],
  },
  {
    level: 4,
    available: true,
    name: 'Klausur',
    title: 'Klausur – mehrere Bausteine verschachtelt',
    examples: [String.raw`y = \ln\left(1 + \sqrt{1 + e^{2x}}\right)`, String.raw`\frac{\sin x + \cos x}{\sin x - \cos x} = y`, String.raw`e^{2x} - a e^{x} = b`],
  },
  {
    level: 5,
    available: true,
    name: 'Profi',
    title: 'Profi – alles ineinander, quer durch die Mathematik',
    examples: [
      String.raw`\int_a^x \frac{\mathrm{d}t}{t(t + b)} = y`,
      String.raw`\sum_{k=1}^{\infty} k x^k = y`,
      String.raw`\lim_{n \to \infty}\left(\frac{n + x}{n - x}\right)^n = y`,
      String.raw`\begin{gathered}f'' = k^2 f \\ f(0) = a,\; f'(0) = 0 \\ f(x) = y\end{gathered}`,
      String.raw`\det\begin{pmatrix} e^{x} & e^{-x} \\ a & b \end{pmatrix} = y`,
      String.raw`\left\lvert \frac{x + a\mathrm{i}}{x - b\mathrm{i}} \right\rvert = y`,
      String.raw`b\sin(x + a) = y\cos x`,
    ],
  },
]

// Vektoren (M7, docs/PLAN-M7.md): Stufen wie bei den anderen Tätigkeiten; Stufe 1 meist in der Ebene (Kreuz- und Spatprodukt im Raum), Stufe 2 im Raum, Stufe 4
// mit Parameter wie in der Klausur
const vectorLevels: LevelPreview[] = [
  {
    level: 1,
    available: true,
    name: 'Einstieg',
    title: 'Einstieg – ein bis zwei Schritte, meist mit Vektoren der Ebene',
    examples: [
      String.raw`\overrightarrow{AB} \text{ für } A(1 \mid -2),\; B(4 \mid 3)`,
      String.raw`\left\lvert \begin{pmatrix} 3 \\ -4 \end{pmatrix} \right\rvert`,
      String.raw`\begin{pmatrix} 3 \\ 5 \end{pmatrix} \cdot \begin{pmatrix} -3 \\ 2 \end{pmatrix}`,
    ],
  },
  {
    level: 2,
    available: true,
    name: 'Grundlagen',
    title: 'Grundlagen – im Raum, mehrere Schritte',
    examples: [String.raw`2\vec a - 3\vec b`, String.raw`\vec a^{\,0} \text{ für } \vec a = \begin{pmatrix} 2 \\ -1 \\ 2 \end{pmatrix}`],
  },
  {
    level: 3,
    available: true,
    name: 'Kombiniert',
    title: 'Kombiniert – zwei Rechnungen zusammen',
    examples: [String.raw`3\vec x - \vec a = \vec b`, String.raw`\text{Parallelogramm } ABCD`, String.raw`\lvert \vec a + 2\vec b \rvert \text{ bei } \varphi = 60^\circ`, String.raw`\text{Lotfußpunkt } F \text{ und Abstand}`],
  },
  {
    level: 4,
    available: true,
    name: 'Klausur',
    title: 'Klausur – mit Parameter oder in mehr Dimensionen',
    examples: [String.raw`\left\lvert \begin{pmatrix} 2t \\ 1 \\ -2 \end{pmatrix} \right\rvert = 3`, String.raw`\begin{pmatrix} 3 \\ -5 \end{pmatrix} \cdot \begin{pmatrix} 3t \\ 3 \end{pmatrix} < 0`, String.raw`F = F_G\tan 30^\circ`],
  },
  {
    level: 5,
    available: true,
    name: 'Profi',
    title: 'Profi – alles ineinander',
    examples: [String.raw`\lvert \overrightarrow{AB} \rvert = 9 \text{ für } B(t \mid 2 \mid 5)`, String.raw`\overrightarrow{CA} \perp \overrightarrow{CB} \text{ für } C(t \mid 0 \mid -2)`],
  },
]

// Geraden und Ebenen (M7 Schritt 6): Stufe 1 in der Ebene (Geraden) bzw. mit einem Schritt (Ebenen), Stufe 4 mit
// Unbekannten wie in der Klausur
const lineLevels: LevelPreview[] = [
  {
    level: 1,
    available: true,
    name: 'Einstieg',
    title: 'Einstieg – Geraden in der Ebene, ein bis zwei Schritte',
    examples: [String.raw`g \text{ durch } A(1 \mid 2),\; B(4 \mid -1)`, String.raw`E\colon 2x - y + 3z = 6,\; P(1 \mid 2 \mid 2)`],
  },
  {
    level: 2,
    available: true,
    name: 'Grundlagen',
    title: 'Grundlagen – im Raum, mehrere Schritte',
    examples: [String.raw`E \text{ durch } A,\, B,\, C`, String.raw`\text{Hessesche Normalform}`],
  },
  {
    level: 3,
    available: true,
    name: 'Kombiniert',
    title: 'Kombiniert – Formen umrechnen, Spurpunkte',
    examples: [String.raw`A,\, B,\, C \text{ auf einer Geraden?}`, String.raw`S_x(2 \mid 0 \mid 0),\; S_y(0 \mid 3 \mid 0),\; S_z(0 \mid 0 \mid 6)`],
  },
  {
    level: 4,
    available: true,
    name: 'Klausur',
    title: 'Klausur – mit Unbekannten und Brüchen',
    examples: [String.raw`P(a \mid 3 \mid b) \in g`, String.raw`D(1 \mid a \mid 2) \in E`],
  },
  {
    level: 5,
    available: true,
    name: 'Profi',
    title: 'Profi – alles ineinander',
    examples: [String.raw`\text{Spurpunkte von } E \text{ durch } A,\, B,\, C`, String.raw`\lvert \overrightarrow{AQ} 
vert = 6,\; Q \in g`],
  },
]

// Matrizen (M7 Schritt 8a, seit M14 Schritt 2 ein Thema mit den Bausteinen „Matrizen rechnen“, „Inverse Matrix“ und
// „Matrizengleichungen“ aus der Tätigkeit „Matrizen und Gleichungssysteme“)
const matrixLevels: LevelPreview[] = [
  {
    level: 1,
    available: true,
    name: 'Einstieg',
    title: 'Einstieg – Format und Einträge, Summe und Vielfache, Transponierte, Inverse 2 × 2 mit der Formel, einfache Matrizengleichung nach X auflösen',
    examples: [String.raw`a_{ij} = 2i - j`, String.raw`2A - B`, String.raw`AX = B`],
  },
  {
    level: 2,
    available: true,
    name: 'Grundlagen',
    title: 'Grundlagen – Produkt mit Falk-Schema, Matrix mal Vektor, Inverse mit Gauß-Jordan, nicht invertierbar, Matrizengleichung mit X ausklammern',
    examples: [String.raw`AB`, String.raw`A\vec x`, String.raw`(A \mid E)`],
  },
  {
    level: 3,
    available: true,
    name: 'Kombiniert',
    title: 'Kombiniert – welcher Ausdruck ist definiert, Transponierte eines Produkts, Regeln für Inverse, Gleichungssystem über die Inverse, Transponierte und Inverse in der Gleichung auflösen',
    examples: [String.raw`A^{\mathsf T} B \text{ oder } A B^{\mathsf T}?`, String.raw`(AB)^{\mathsf T}`, String.raw`(AB)^{-1}`],
  },
  {
    level: 4,
    available: true,
    name: 'Klausur',
    title: 'Klausur – mit Parameter, Zeile mal Spalte und Spalte mal Zeile, Fallen bei nicht quadratischen Matrizen, Inverse mit Parameter, Matrizengleichungen mit der Inversen auf beiden Seiten und mit Parameter',
    examples: [String.raw`AB = BA \text{ für welches } a?`, String.raw`\vec u\,\vec v^{\mathsf T}`],
  },
  {
    level: 5,
    available: true,
    name: 'Profi',
    title: 'Profi – längere Ausdrücke, Inverse 3 × 3 mit Parameter, Matrizengleichungen mit Transponierten und Inversen ineinander',
    examples: [String.raw`A B^{\mathsf T} - 2C`, String.raw`A^{\mathsf T} A - 3E`],
  },
]

// Determinanten (M7 Schritt 9a, seit M14 Schritt 2 ein eigenes Thema mit dem Baustein „Determinanten“)
const determinantLevels: LevelPreview[] = [
  {
    level: 1,
    available: true,
    name: 'Einstieg',
    title: 'Einstieg – 2 × 2 und Regel von Sarrus, mit Fläche und Volumen',
    examples: [String.raw`\det A`, String.raw`\begin{vmatrix} 3 & 1 \\ 2 & 4 \end{vmatrix}`],
  },
  {
    level: 2,
    available: true,
    name: 'Grundlagen',
    title: 'Grundlagen – Sarrus, Dreiecksmatrix, Entwickeln 3 × 3 nach einer Zeile oder Spalte',
    examples: [String.raw`\det A`],
  },
  {
    level: 3,
    available: true,
    name: 'Kombiniert',
    title: 'Kombiniert – Entwickeln 4 × 4, Zeilenumformungen, Regeln für Produkt, Transponierte, Inverse, Potenzen und Vielfache',
    examples: [String.raw`\det(AB)`, String.raw`\det(2A^{\mathsf T})`],
  },
  {
    level: 4,
    available: true,
    name: 'Klausur',
    title: 'Klausur – erst Nullen erzeugen, dann entwickeln, Determinante mit Parameter, Regeln',
    examples: [String.raw`\det A = 0 \text{ für welches } a?`],
  },
  {
    level: 5,
    available: true,
    name: 'Profi',
    title: 'Profi – 5 × 5 entwickeln, mit Parameter, Regeln und Umformungen ineinander',
    examples: [String.raw`\det(2A^{\mathsf T} B^{-1})`],
  },
]

// Lineare Gleichungssysteme (M7 Schritte 10 und 11, seit M14 Schritt 2 ein eigenes Thema mit den Bausteinen „Gauß-Verfahren“,
// „Einsetzen, Gleichsetzen, Addieren“, „Cramersche Regel“ und „Gleichungssysteme mit Parameter“)
const systemLevels: LevelPreview[] = [
  {
    level: 1,
    available: true,
    name: 'Einstieg',
    title: 'Einstieg – Gauß mit zwei Gleichungen, Einsetzen, Gleichsetzen und Addieren, Cramer 2 × 2, Gauß mit Parameter',
    examples: [String.raw`\begin{aligned} 2x + 3y &= 7 \\ x - y &= 1 \end{aligned}`],
  },
  {
    level: 2,
    available: true,
    name: 'Grundlagen',
    title: 'Grundlagen – Gauß mit drei Gleichungen, welches Schulverfahren passt, Cramer für eine Unbekannte, Parameter in drei Gleichungen',
    examples: [String.raw`x = \frac{\det A_x}{\det A}`],
  },
  {
    level: 3,
    available: true,
    name: 'Kombiniert',
    title: 'Kombiniert – Gauß mit Zeilentausch und überbestimmt, Gleichungen erst ordnen, Cramer und Einsetzen, Sonderwerte mit Determinante und Rang',
    examples: [String.raw`\operatorname{rg} A`],
  },
  {
    level: 4,
    available: true,
    name: 'Klausur',
    title: 'Klausur – Gauß unterbestimmt, mit Kommazahlen, Lösung mit Parametern, drei Gleichungen einsetzen, Unbekannte im Nenner, Cramer mit Parameter, zweiter Parameter rechts, vorgegebener Wert',
    examples: [String.raw`\vec x = \vec p + t\,\vec u`],
  },
  {
    level: 5,
    available: true,
    name: 'Profi',
    title: 'Profi – Gauß mit vier Unbekannten, Schulverfahren mit Parameter, Cramer mit Parameter und Wert, der wegfällt, alle Fälle mit Lösungsmenge',
    examples: [String.raw`a = ?`],
  },
]

// Grenzwerte von Funktionen (M13 Schritt 3a als Tätigkeit „Grenzwerte“, seit M14 Schritt 3 ein Thema mit dem Baustein „Einsetzen
// und Kürzen“; Arten je Stufe: LIMIT_KINDS in engine/analysis/limitTasks.ts): Stufe = Verschachtelung
const limitLevels: LevelPreview[] = [
  {
    level: 1,
    available: true,
    name: 'Einstieg',
    title: 'Einstieg – erst einsetzen und die Art bestimmen: Wert direkt (auch mit e, ln und cos) oder null durch null, einen linearen Faktor kürzen',
    examples: [String.raw`\lim_{x \to 2} \frac{x^2 - 4}{x - 2}`],
  },
  {
    level: 2,
    available: true,
    name: 'Grundlagen',
    title: 'Grundlagen – quadratische Polynome in Zähler und Nenner zerlegen und kürzen, Werte direkt einsetzen',
    examples: [String.raw`\lim_{x \to 1} \frac{x^2 + 2x - 3}{x^2 - 1}`],
  },
  {
    level: 3,
    available: true,
    name: 'Kombiniert',
    title: 'Kombiniert – Wurzel im Zähler: mit dem Gegenstück erweitern; Polynome dritten Grades zerlegen',
    examples: [String.raw`\lim_{x \to 0} \frac{\sqrt{4 + x} - 2}{x}`],
  },
  {
    level: 4,
    available: true,
    name: 'Klausur',
    title: 'Klausur – Wurzel im Nenner: mit dem Gegenstück erweitern; Polynome zweiten und dritten Grades zerlegen und kürzen',
    examples: [String.raw`\lim_{x \to 0} \frac{x}{3 - \sqrt{9 - x}}`],
  },
  {
    level: 5,
    available: true,
    name: 'Profi',
    title: 'Profi – Parameter so wählen, dass der Grenzwert existiert, dann zerlegen und kürzen',
    examples: [String.raw`\lim_{x \to 2} \frac{x^2 + ax - 6}{x - 2}`],
  },
]

// Einseitige Grenzwerte und Pole (seit M14 Schritt 3 ein Thema mit dem Baustein „Einseitige Grenzwerte“ aus „Grenzwerte“)
const oneSidedLevels: LevelPreview[] = [
  {
    level: 1,
    available: true,
    name: 'Einstieg',
    title: 'Einstieg – Pol von links und von rechts: Vorzeichen von Zähler und Nenner, existiert oder nicht',
    examples: [String.raw`\lim_{x \to 2^{\pm}} \frac{3}{x - 2}`],
  },
  {
    level: 2,
    available: true,
    name: 'Grundlagen',
    title: 'Grundlagen – quadratischer Nenner: Vorzeichen auf beiden Seiten, gleich oder verschieden',
    examples: [String.raw`\lim_{x \to 1^{\pm}} \frac{x + 1}{x^2 - 1}`],
  },
  {
    level: 3,
    available: true,
    name: 'Kombiniert',
    title: 'Kombiniert – e-Funktion an einer Polstelle, auch in einem Bruch',
    examples: [String.raw`\lim_{x \to 0^{\pm}} e^{\frac{1}{x}}`],
  },
  {
    level: 4,
    available: true,
    name: 'Klausur',
    title: 'Klausur – Arkustangens an einer Polstelle, Brüche mit e-Funktion, quadratischer Nenner',
    examples: [String.raw`\lim_{x \to 1^-} \arctan\frac{1}{x - 1}`],
  },
  {
    level: 5,
    available: true,
    name: 'Profi',
    title: 'Profi – erst kürzen, dann Pol; Brüche mit e-Funktion an einer Polstelle',
    examples: [String.raw`\lim_{x \to 1^{\pm}} \frac{x - 1}{(x - 1)^2 (x + 2)}`],
  },
]

// Regel von L’Hospital (seit M14 Schritt 3 ein Thema mit den Bausteinen „L’Hospital“ und „Produkte, Differenzen, Potenzen“ aus
// „Grenzwerte“)
const hospitalLevels: LevelPreview[] = [
  {
    level: 1,
    available: true,
    name: 'Einstieg',
    title: 'Einstieg – einmal L’Hospital bei null durch null; null mal unendlich als Bruch schreiben: Produkt mit ln oder mit e-Funktion',
    examples: [String.raw`\lim_{x \to 0} \frac{\sin(3x)}{2x}`],
  },
  {
    level: 2,
    available: true,
    name: 'Grundlagen',
    title: 'Grundlagen – an Stellen wie 1, 2 oder −1 (ln x, sin(πx)), unendlich durch unendlich mit ln, null mal unendlich',
    examples: [String.raw`\lim_{x \to 1} \frac{\ln x}{x - 1}`, String.raw`\lim_{x \to \infty} \frac{\ln x}{x}`],
  },
  {
    level: 3,
    available: true,
    name: 'Kombiniert',
    title: 'Kombiniert – zweimal L’Hospital, unendlich durch unendlich mit e-Funktion, unendlich minus unendlich auf einen Nenner',
    examples: [String.raw`\lim_{x \to 0} \frac{1 - \cos(2x)}{x^2}`, String.raw`\lim_{x \to 0} \left(\frac{1}{x} - \frac{1}{\sin x}\right)`],
  },
  {
    level: 4,
    available: true,
    name: 'Klausur',
    title: 'Klausur – zwei- und dreimal L’Hospital mit gemischten Funktionen, unendlich minus unendlich, null mal unendlich',
    examples: [String.raw`\lim_{x \to 0} \frac{x - \sin x}{x - \arctan x}`],
  },
  {
    level: 5,
    available: true,
    name: 'Profi',
    title: 'Profi – dreimal L’Hospital, Parameter so wählen, dass der Grenzwert existiert, eins hoch unendlich über die e-Funktion',
    examples: [String.raw`\lim_{x \to 0} (1 + 2x)^{\frac{1}{x}}`, String.raw`\lim_{x \to 0} \frac{e^{2x} - 1 + ax}{x^2}`],
  },
]

// Polynome und gebrochen-rationale Funktionen (M13 Schritt 6a-1 in „Funktion untersuchen“, seit M14 Schritt 3 ein Thema im Gebiet
// Funktionen): Stufe = wie verschachtelt Zähler und Nenner dastehen
const rationalLevels: LevelPreview[] = [
  {
    level: 1,
    available: true,
    name: 'Einstieg',
    title: 'Einstieg – Zähler und Nenner schon zerlegt: Definitionsbereich, hebbare Lücke oder Pol mit Ordnung, Nullstellen mit Ordnung, Vorzeichenschema, Asymptoten, passende Skizze',
    examples: [String.raw`f(x) = \frac{x + 3}{(x + 1)(x - 2)^{2}}`, String.raw`f(x) = \frac{4(x - 4)}{(x + 4)(x - 4)}`],
  },
  {
    level: 2,
    available: true,
    name: 'Grundlagen',
    title: 'Grundlagen – quadratische Zähler und Nenner zerlegen (x ausklammern, binomische Formeln, Vieta), kürzen, Ordnung nach dem Kürzen, Wert an einer hebbaren Lücke',
    examples: [String.raw`f(x) = \frac{2x^{2} + 12x + 16}{(x + 2)(x + 1)}`, String.raw`f(x) = \frac{(x - 3)^{2}}{x^{2} + 2x - 8}`],
  },
  {
    level: 3,
    available: true,
    name: 'Kombiniert',
    title: 'Kombiniert – dritten Grades mit x ausklammern, Zahl vor der höchsten Potenz, Faktor ohne Nullstelle, hebbare Lücke mit Wert 0; mehrere Fragen zusammen',
    examples: [String.raw`f(x) = \frac{3x}{x^{3} - x^{2} - 2x}`, String.raw`f(x) = \frac{-3(x + 2)(x + 1)^{2}}{3x^{2} + 12x + 12}`],
  },
  {
    level: 4,
    available: true,
    name: 'Klausur',
    title: 'Klausur – Nullstelle raten und Polynomdivision, ausmultiplizierte dritte Potenzen, teilweise zerlegt, (a − x) gegen (x − a) kürzen, Pole bis zur dritten Ordnung',
    examples: [String.raw`f(x) = -\frac{x - 3}{x^{3} - 4x^{2} + x + 6}`, String.raw`f(x) = \frac{2(x + 2)(1 - x)(x - 3)}{(x + 3)(x^{2} + 3x - 4)}`],
  },
  {
    level: 5,
    available: true,
    name: 'Profi',
    title: 'Profi – Zähler und Nenner bis vierten Grades, auch ungeordnet, zwei gemeinsame Faktoren: hebbare Lücke und Pol nach dem Kürzen in einer Funktion',
    examples: [String.raw`f(x) = \frac{(x - 1)^{3}(x - 2)}{x^{3} - 2x^{2} + x}`, String.raw`f(x) = \frac{2x^{3} + 12x^{2} + 24x + 16}{-x^{4} + 3x^{3}}`],
  },
]

// Tangenten und Linearisierung (M13 Schritt 7 in „Funktion untersuchen“, seit M14 Schritt 3 ein Thema; Arten je Stufe:
// KIND_WEIGHTS in engine/curve/tangentTasks.ts, Funktionen: TANGENT_SHAPES in tangentFns.ts)
const tangentLevels: LevelPreview[] = [
  {
    level: 1,
    available: true,
    name: 'Einstieg',
    title: 'Einstieg – Tangente an einer Stelle und waagrechte Tangenten an Parabeln, kubischen Funktionen und e-Funktionen (auch Polynom mal e hoch kx); Tangente an einem einfachen Bruch',
    examples: [String.raw`f(x) = x^3 - 3x`, String.raw`f(x) = \frac{2x + 5}{x + 3}`],
  },
  {
    level: 2,
    available: true,
    name: 'Grundlagen',
    title: 'Grundlagen – öfter Polynom mal e hoch kx, Polynome vierten Grades, Brüche mit quadratischem Zähler auch mit waagrechten Tangenten',
    examples: [String.raw`f(x) = \frac{x^2 - 3}{x - 2}`],
  },
  {
    level: 3,
    available: true,
    name: 'Kombiniert',
    title: 'Kombiniert – Sattelpunkte bei waagrechten Tangenten, Punktprobe, Tangente durch einen Punkt außerhalb, mit Parameter, Stellen mit parallelen Tangenten an zwei Kurven, Brüche mit quadratischem Nenner',
    examples: [String.raw`f(x) = x^4 - 4x^3`, String.raw`f(x) = \frac{x}{x^2 + 1}`],
  },
  {
    level: 4,
    available: true,
    name: 'Klausur',
    title: 'Klausur – e hoch x mal Sinus oder Kosinus mit unendlich vielen waagrechten Tangenten, alle Arten auch an Brüchen, Tangente parallel zu einer Geraden',
    examples: [String.raw`f(x) = e^{x} \sin x`],
  },
  {
    level: 5,
    available: true,
    name: 'Profi',
    title: 'Profi – Polynome fünften Grades, Extremum trotz f″ = 0, Tangente an einer Stelle und waagrechte Tangenten in einer Aufgabe',
    examples: [String.raw`f(x) = x^5 - 5x^4`],
  },
]

// Kurvendiskussion (M13 Schritt 8 in „Funktion untersuchen“, seit M14 Schritt 3 das Thema mit der Id der Tätigkeit; Funktionen je
// Stufe: DISC_SHAPES in engine/curve/discFns.ts, Fragen: discSetsAt in discTasks.ts)
const curveLevels: LevelPreview[] = [
  {
    level: 1,
    available: true,
    name: 'Einstieg',
    title: 'Einstieg – eine Frage je Aufgabe (Definitionsbereich nur mit den Nullstellen) mit e-Funktion oder ln: Nullstellen, Randverhalten, Monotonie und Extrema, Krümmung, Wertemenge oder Skizze; Ableitungen und Grenzwerte stehen dabei',
    examples: [String.raw`f(x) = (x - 1)\, e^{-x}`, String.raw`f(x) = \frac{\ln x}{x}`],
  },
  {
    level: 2,
    available: true,
    name: 'Grundlagen',
    title: 'Grundlagen – Ableitungen selbst bilden (Produkt-, Quotienten- und Kettenregel), Grenzwerte an den Rändern mit Begründung',
    examples: [String.raw`f(x) = x \left(\ln x - 1\right)`],
  },
  {
    level: 3,
    available: true,
    name: 'Kombiniert',
    title: 'Kombiniert – mehrere Fragen nacheinander bis zur ganzen Untersuchung mit Skizze, öfter quadratisches Polynom mal e hoch x',
    examples: [String.raw`f(x) = (x^2 - 3)\, e^{-x}`],
  },
  {
    level: 4,
    available: true,
    name: 'Klausur',
    title: 'Klausur – Ableitungen nachweisen wie in der Klausur, dazu e hoch kx durch (e hoch kx + 1)², x² mal (ln x − c) und x durch ln x',
    examples: [String.raw`f(x) = \frac{x}{\ln x}`],
  },
  {
    level: 5,
    available: true,
    name: 'Profi',
    title: 'Profi – vor allem quadratisches Polynom mal e hoch x (auch mit Sattelpunkt), x² mal (ln x − c) und x durch ln x; meist mehrere Fragen bis zur ganzen Untersuchung wie in der Klausur',
    examples: [String.raw`f(x) = x^2 \left(\ln x - 1\right)`],
  },
]

// Umkehrfunktionen (bis M14 Schritt 4 die Tätigkeit „Funktionen“, M13 Schritt 5a-1; Bausteine „Umkehrfunktion“ und
// „Definitionsbereich und Wertemenge“): Stufe = Verschachtelung
const inverseLevels: LevelPreview[] = [
  {
    level: 1,
    available: true,
    name: 'Einstieg',
    title: 'Einstieg – lineare Funktionen, Wurzeln und dritte Potenzen umkehren; Definitionsbereich mit einer Bedingung, Wertemenge einer Wurzel',
    examples: [String.raw`f(x) = 3x - 2`, String.raw`f(x) = \sqrt{2x + 1} - 3`],
  },
  {
    level: 2,
    available: true,
    name: 'Grundlagen',
    title: 'Grundlagen – mit e-Funktion oder Logarithmus, Definitionsbereich der Umkehrfunktion; zwei Bedingungen lösen und schneiden',
    examples: [String.raw`f(x) = 2e^{x - 1} + 3`, String.raw`f(x) = \ln(3 - x) + 1`],
  },
  {
    level: 3,
    available: true,
    name: 'Kombiniert',
    title: 'Kombiniert – Brüche, Wertemenge mit ausgeschlossenem Wert, Definitions- und Wertebereich tauschen; quadratische Ungleichungen, Vorzeichen von Brüchen',
    examples: [String.raw`f(x) = \frac{3}{x - 1} + 2`, String.raw`f(x) = \frac{2x + 1}{x - 3}`],
  },
  {
    level: 4,
    available: true,
    name: 'Klausur',
    title: 'Klausur – Definitionsbereich, Monotonie, Wertemenge und Umkehrfunktion wie in der Klausur, Parabel mit eingeschränktem Definitionsbereich; Wurzel und Logarithmus im Nenner, Logarithmus eines Betrags, Wertemenge über die Grenzwerte an den Rändern',
    examples: [String.raw`f(x) = \frac{4}{2 + e^{-x}}`, String.raw`f(x) = \frac{2}{\ln(x + 1)}`],
  },
  {
    level: 5,
    available: true,
    name: 'Profi',
    title: 'Profi – verschachtelt: e-Funktion im Bruch, Bruch im Logarithmus, Wertemenge über die Umkehrfunktion; Bedingungen mit e und ln ineinander',
    examples: [String.raw`f(x) = \frac{e^{x} - 2}{e^{x} + 1}`, String.raw`f(x) = \ln\left(\frac{x + 1}{x - 2}\right)`],
  },
]

// Grundbegriffe (M14 Schritt 4, bisher nur Baustein „Definitionsbereich und Wertemenge“)
const basicsLevels: LevelPreview[] = [
  {
    level: 1,
    available: true,
    name: 'Einstieg',
    title: 'Einstieg – Definitionsbereich mit einer Bedingung (Wurzel, Logarithmus, Nenner); Wertemenge einer Wurzel oder e-Funktion',
    examples: [String.raw`f(x) = \sqrt{2x - 4}`, String.raw`f(x) = \ln(3 - x)`],
  },
  {
    level: 2,
    available: true,
    name: 'Grundlagen',
    title: 'Grundlagen – zwei Bedingungen lösen und schneiden; Wertemenge mit e-Funktion, Kehrwert oder Wurzel',
    examples: [String.raw`f(x) = \sqrt{x + 2} + \ln(5 - x)`, String.raw`f(x) = 2e^{x - 1} + 3`],
  },
  {
    level: 3,
    available: true,
    name: 'Kombiniert',
    title: 'Kombiniert – quadratische Ungleichungen, Vorzeichen von Brüchen; Wertemenge eines Bruchs mit ausgeschlossenem Wert',
    examples: [String.raw`f(x) = \sqrt{x^2 - 4}`, String.raw`f(x) = \frac{3}{x - 1} + 2`],
  },
  {
    level: 4,
    available: true,
    name: 'Klausur',
    title: 'Klausur – Wurzel und Logarithmus im Nenner, Logarithmus eines Betrags; Wertemenge über die Grenzwerte an den Rändern',
    examples: [String.raw`f(x) = \frac{2}{\ln(x + 1)}`, String.raw`f(x) = \frac{4}{2 + e^{-x}}`],
  },
  {
    level: 5,
    available: true,
    name: 'Profi',
    title: 'Profi – verschachtelt mit e und ln, etwa die Wurzel aus 1 minus ln x; Wertemenge über die Umkehrfunktion',
    examples: [String.raw`f(x) = \sqrt{1 - \ln x}`, String.raw`f(x) = \frac{e^{x} - 2}{e^{x} + 1}`],
  },
]

// Exponential- und Logarithmusfunktionen (M14 Schritt 4, bisher nur Baustein „Exponentialfunktion ablesen“)
const expLogLevels: LevelPreview[] = [
  {
    level: 1,
    available: true,
    name: 'Einstieg',
    title: 'Einstieg – Asymptote und Wert bei x = 0 am Graphen ablesen; Graph über der Asymptote, steigend oder fallend',
    examples: [String.raw`f(x) = 3 \cdot 2^{x} + 1`, String.raw`f(x) = 2 \cdot 2^{-x} - 1`],
  },
  {
    level: 2,
    available: true,
    name: 'Grundlagen',
    title: 'Grundlagen – dazu ablesen, wo sich der Abstand zur Asymptote verdoppelt oder halbiert',
    examples: [String.raw`f(x) = 2 \cdot 2^{\frac{1}{2}x} - 3`],
  },
  {
    level: 3,
    available: true,
    name: 'Kombiniert',
    title: 'Kombiniert – Graph auch unter der Asymptote, Faktor vor der Potenz negativ',
    examples: [String.raw`f(x) = -2 \cdot 2^{x} + 3`],
  },
  {
    level: 4,
    available: true,
    name: 'Klausur',
    title: 'Klausur – wie in der Klausur: ablesen, dann den Exponenten in die e-Funktion umrechnen (k = a · ln 2) oder gleich die e-Form wählen',
    examples: [String.raw`f(x) = 3 \cdot 2^{2x} - 1`, String.raw`f(x) = 3e^{2x\ln 2} - 1`],
  },
  {
    level: 5,
    available: true,
    name: 'Profi',
    title: 'Profi – beides, manchmal ohne eigene Frage zur Asymptote oder zum Startwert, öfter unter der Asymptote',
    examples: [String.raw`f(x) = -\frac{1}{2} \cdot 2^{-2x} + 2`],
  },
]

// Trigonometrische, Arkus- und Hyperbelfunktionen (M14 Schritt 4, bisher Bausteine „Schwingungen ablesen“ und
// „Arkustangens ablesen“)
const trigLevels: LevelPreview[] = [
  {
    level: 1,
    available: true,
    name: 'Einstieg',
    title: 'Einstieg – Ruhelage und Amplitude einer Schwingung am Graphen ablesen',
    examples: [String.raw`f(x) = 2\sin(x) + 1`],
  },
  {
    level: 2,
    available: true,
    name: 'Grundlagen',
    title: 'Grundlagen – dazu Periode und Kreisfrequenz; x-Achse in Vielfachen von π oder ganzen Zahlen',
    examples: [String.raw`f(x) = 3\cos(2x) - 1`],
  },
  {
    level: 3,
    available: true,
    name: 'Kombiniert',
    title: 'Kombiniert – Kreisfrequenz, Laufzeitdifferenz und Phasenwinkel; Arkustangens: Mitte und Verschiebung',
    examples: [String.raw`f(x) = 2\sin\left(2x + \frac{\pi}{2}\right)`, String.raw`f(x) = \arctan(x - 1) + \frac{\pi}{2}`],
  },
  {
    level: 4,
    available: true,
    name: 'Klausur',
    title: 'Klausur – ganze Schwingung ablesen wie in der Klausur; Arkustangens mit Faktor',
    examples: [String.raw`f(x) = 4\cos\left(\frac{3}{2}x + \frac{\pi}{4}\right) - \frac{1}{2}`],
  },
  {
    level: 5,
    available: true,
    name: 'Profi',
    title: 'Profi – Sinus- und Kosinusform ineinander umrechnen, Kreisfrequenz aus der halben Periode; Arkustangens mit Vorzeichen und der passenden Formel',
    examples: [String.raw`f(x) = \frac{5}{2}\sin\left(3x + \frac{\pi}{2}\right) - 2`],
  },
]

// Lagerkräfte (M11 Schritt 1a, Stufe 4 seit Schritt 1b-1, frei seit 1b-2a, Stufe 5 mit Buchstaben seit 1b-2c)
const lagerLevels: LevelPreview[] = [
  {
    level: 1,
    available: true,
    name: 'Einstieg',
    title: 'Einstieg – eine Lagerkraft mit einer Gleichung: Momentenpunkt wählen, Gleichung aufstellen, ausrechnen',
    examples: [String.raw`\sum M^{(A)} = 0`, String.raw`5\,F_B - 2\cdot 4 = 0`],
  },
  {
    level: 2,
    available: true,
    name: 'Grundlagen',
    title: 'Grundlagen – alle drei Lagerkräfte, zwei bis drei Lasten, vorher schätzen',
    examples: [String.raw`F_{Ay} + F_B - 8 = 0`, String.raw`F_{Ax} - 3 = 0`],
  },
  {
    level: 3,
    available: true,
    name: 'Kombiniert',
    title: 'Kombiniert – Lasten gemischt, Kragarm, Momentenpunkt wählen und Probe',
    examples: [String.raw`\sum M^{(B)} = 0`, String.raw`F_q = q_0\,l`],
  },
  {
    level: 4,
    available: true,
    name: 'Klausur',
    title: 'Klausur – wie auf den Übungsblättern: Winkel und Rahmen, schräges Loslager, Pendelstütze, Seil und Rolle, mit echten Zahlen, Betrag und Richtung; Gelenkträger und Dreigelenkrahmen',
    examples: [String.raw`4\,F_B\cos 30^\circ - 2\cdot 6 = 0`, String.raw`F_A = \sqrt{F_{Ax}^2 + F_{Ay}^2}`],
  },
  {
    level: 5,
    available: true,
    name: 'Profi',
    title: 'Profi – alles mit Buchstaben: Lagerkräfte als Term mit Einheitenprobe, Grenzfall „Wann hebt das Lager ab?“, Lastfälle überlagern',
    examples: [String.raw`F_B = \frac{3}{4}F + \frac{1}{2}q_0\,a`, String.raw`F \le 2\,q_0\,a`, String.raw`F_B = \underbrace{\tfrac{5}{4}F}_{\text{Lastfall 1}} + \underbrace{\tfrac{M_0}{l}}_{\text{Lastfall 2}}`],
  },
]

// Fachwerke (M11 Schritt 5a): drei Bausteine, alle in jeder Stufe
const fachwerkLevels: LevelPreview[] = [
  {
    level: 1,
    available: true,
    name: 'Einstieg',
    title: 'Einstieg – Knoten und Stäbe zählen, die erste Nullstab-Regel, ein Knoten mit zwei Stäben',
    examples: [String.raw`f = 2k - s - a`, String.raw`\tfrac{3}{5}\,S_1 - F = 0`],
  },
  {
    level: 2,
    available: true,
    name: 'Grundlagen',
    title: 'Grundlagen – bestimmt oder nicht, mehrere Nullstäbe, kleines Fachwerk mit Lagerkräften und zwei Knoten',
    examples: [String.raw`f = 2\cdot 6 - 9 - 3`, String.raw`\sum F_x = 0,\ \sum F_y = 0`],
  },
  {
    level: 3,
    available: true,
    name: 'Kombiniert',
    title: 'Kombiniert – sich kreuzende Diagonalen, Nullstäbe in Runden, abzählen, Nullstäbe und Knoten in einer Aufgabe',
    examples: [String.raw`f = 2\cdot 6 - 10 - 3`, String.raw`S_4 = 0`],
  },
  {
    level: 4,
    available: true,
    name: 'Klausur',
    title: 'Klausur – wie auf den Übungsblättern: 9 bis 15 Stäbe, Knoten selbst wählen, Stabkräfte als Vielfache von F, Fachwerke, die trotz f = 0 wackeln',
    examples: [String.raw`S_5 = -\tfrac{5}{4}\,F`, String.raw`f = 0,\ \text{trotzdem beweglich}`],
  },
  {
    level: 5,
    available: true,
    name: 'Profi',
    title: 'Profi – rückwärts: Wie groß darf die Last sein? Last zwischen zwei Knoten, zwei Lastfälle, Umbauten beurteilen',
    examples: [String.raw`|S_4| \le 20\,\mathrm{kN}`, String.raw`F = F_{I} + F_{II}`],
  },
]

// Freischneiden (M11 Schritt 2a): Stufen 1 und 2 geführt mit Bildern als Antworten; Stufe 3 mit „Welcher Pfeil ist falsch?“
// und dem freien Modus „Pfeile setzen“ seit Schritt 2b; Stufe 4 (zwei Teile mit Gelenk) seit Schritt 2c-1, Stufe 5 (drei Teile,
// Walzen, Stehleiter) seit Schritt 2c-2, beide frei seit Schritt 2c-3
const freiLevels: LevelPreview[] = [
  {
    level: 1,
    available: true,
    name: 'Einstieg',
    title: 'Einstieg – ein Lager oder eine Berührung: Welche Kräfte überträgt es, welche Wertigkeit hat es?',
    examples: [String.raw`F_{Ax},\ F_{Ay}`, String.raw`F_B \perp \text{Gleitfläche}`],
  },
  {
    level: 2,
    available: true,
    name: 'Grundlagen',
    title: 'Grundlagen – ein Teil mit zwei Lagern und Lasten: erst das besondere Lager, dann das richtige Freikörperbild unter vier',
    examples: [String.raw`F_{Ax},\ F_{Ay},\ S`, String.raw`F_{Ax},\ F_{Ay},\ M_A`],
  },
  {
    level: 3,
    available: true,
    name: 'Kombiniert',
    title: 'Kombiniert – Seil über Rolle, glatte Berührung, Gewicht und schräges Lager zusammen: Welcher Pfeil im Freikörperbild ist falsch? Dann richtig freischneiden',
    examples: [String.raw`F_{Ax},\ F_{Ay},\ F_B,\ G`, String.raw`F_A,\ S,\ F_C`],
  },
  {
    level: 4,
    available: true,
    name: 'Klausur',
    title: 'Klausur – zwei Teile mit Gelenk: Freikörperbild des ganzen Tragwerks, gegengleiche Kräfte im Gelenk, die getrennten Teile',
    examples: [String.raw`F_{Gx},\ F_{Gy}\ \text{gegengleich}`, String.raw`\text{ganz: } F_{Ax},\ F_{Ay},\ F_{Bx},\ F_{By}`],
  },
  {
    level: 5,
    available: true,
    name: 'Profi',
    title: 'Profi – drei Teile mit zwei Gelenken, Streckenlast über dem Gelenk: erst das Ganze, dann Teil für Teil, je Gelenk gegengleich; Walzen aufeinander und Stehleiter mit Seil',
    examples: [String.raw`F_{Gx},\ F_{Gy},\ F_{Hx},\ F_{Hy}`, String.raw`q_0\ \text{je Teil sein Stück}`],
  },
]

// Chemie 1 (Plan M4): Atombau mit Wissensfragen in drei Stufen (S1)
const atombauLevels: LevelPreview[] = [
  {
    level: 1,
    available: true,
    title: 'Stoffe, Elementarteilchen, Kernsymbol und Isotope',
    examples: [String.raw`\ce{^{12}_{6}C}`, String.raw`\ce{^{14}_{6}C}`],
  },
  {
    level: 2,
    available: true,
    title: 'Ionen, Größe von Kern und Atom, Atommodelle, Licht und Spektren',
    examples: [String.raw`\ce{^{37}_{17}Cl^-}`, String.raw`E = h \cdot f`],
  },
  {
    level: 3,
    available: true,
    title: 'Klausuraufgaben zum Atombau mit typischen Fallen',
    examples: [String.raw`\ce{^{40}_{20}Ca^{2+}}`],
  },
]

// Unterthemen des Atombaus (Zuordnung der Fragen in engine/chem/bank/atombau.ts, part)
const atombauParts: CoursePart[] = [
  { id: 'stoffe', title: 'Stoffe, Trennverfahren, Reaktionen', levels: [1, 3] },
  { id: 'teilchen', title: 'Kern, Hülle und ihre Teilchen', levels: [1, 2, 3] },
  { id: 'isotope-ionen', title: 'Isotope und Ionen', levels: [1, 2, 3] },
  { id: 'modelle', title: 'Atommodelle', levels: [2, 3] },
  { id: 'licht', title: 'Licht und Spektren', levels: [2, 3] },
]

const gleichungenLevels: LevelPreview[] = [
  {
    level: 1,
    available: true,
    title: 'Einfache Gleichungen ausgleichen, Koeffizient und Index, Methan, Propan und Ethanol verbrennen',
    examples: [String.raw`\ce{2 H2 + O2 -> 2 H2O}`],
  },
  {
    level: 2,
    available: true,
    title: 'Größere Gleichungen (Ammoniak, Rosten, Metalle mit Säure), Alkane und Alkohole verbrennen',
    examples: [String.raw`\ce{4 Fe + 3 O2 -> 2 Fe2O3}`],
  },
  {
    level: 3,
    available: true,
    title: 'Vollständige Verbrennung von Alkanen bis Decan und von Alkoholen, wie in der Klausur',
    examples: [String.raw`\ce{C8H18}`, String.raw`\ce{C3H7OH}`],
  },
]

// Unterthemen von „Reaktionsgleichungen" (Rechnungen in engine/chem/generators/gleichungen.ts, part)
const gleichungenParts: CoursePart[] = [
  { id: 'lesen', title: 'Reaktionsgleichungen lesen', levels: [1, 2, 3] },
  { id: 'ausgleichen', title: 'Gleichungen ausgleichen', levels: [1, 2, 3] },
  { id: 'verbrennung', title: 'Vollständige Verbrennung', levels: [1, 2, 3] },
]

const loesungenLevels: LevelPreview[] = [
  {
    level: 1,
    available: true,
    title: 'Konzentration, Massenanteil, molares Volumen bei Normbedingungen',
    examples: [String.raw`c = \frac{n}{V}`, String.raw`V_m = 22{,}4\,\mathrm{L/mol}`],
  },
  {
    level: 2,
    available: true,
    title: 'Lösung ansetzen, Massenkonzentration, ppm und ppb, Vol-%, Gasgesetz mit Einheiten',
    examples: [String.raw`m = c \cdot V \cdot M`, String.raw`p \cdot V = n \cdot R \cdot T`],
  },
  {
    level: 3,
    available: true,
    title: 'Lösung ansetzen wie in der Klausur, Gasvolumen aus einer Reaktion, Bedingungen erkennen',
    examples: [String.raw`\ce{CaCO3 -> CaO + CO2}`],
  },
]

const ionenLevels: LevelPreview[] = [
  {
    level: 1,
    available: true,
    free: false,
    title: 'Ionen aus Metall und Nichtmetall, Formeln und Namen einfacher Salze, Eigenschaften',
    examples: [String.raw`\ce{Mg3N2}`, String.raw`\ce{K2S}`],
  },
  {
    level: 2,
    available: true,
    free: false,
    title: 'Molekül-Ionen, römische Ziffern, Zerfall in Ionen, Ionengitter und Koordinationszahl',
    examples: [String.raw`\ce{Mg3(PO4)2}`, String.raw`\ce{Fe2(SO4)3}`],
  },
  {
    level: 3,
    available: true,
    title: 'Name und Formel in beide Richtungen, Schmelzpunkte begründen, Born-Haber-Kreisprozess',
    examples: [String.raw`\ce{Na(s) + 1/2 Cl2(g) -> NaCl(s)}`],
  },
]

// Unterthemen von „Ionenbindung und Salze" (Rechnungen in engine/chem/generators/salze.ts, part)
const ionenParts: CoursePart[] = [
  { id: 'formel', title: 'Ionen, Formeln und Namen', levels: [1, 2, 3] },
  { id: 'gitter', title: 'Ionengitter und Eigenschaften der Salze', levels: [1, 2, 3] },
  { id: 'zerfall', title: 'Lösen und Schmelzen, Zerfall in Ionen', levels: [1, 2, 3] },
  { id: 'energie', title: 'Gitterenergie und Born-Haber', levels: [2, 3] },
]

const molekueleLevels: LevelPreview[] = [
  {
    level: 1,
    available: true,
    title: 'Elektronenpaarbindung, Lewis-Formeln mit Einfachbindungen, Gestalt einfacher Moleküle',
    examples: [String.raw`\ce{NH3}`, String.raw`\ce{CH4}`],
  },
  {
    level: 2,
    available: true,
    title: 'Mehrfachbindungen, Molekültyp und Bindungswinkel, Elektronegativität und Teilladungen, Namen mit Vorsilben',
    examples: [String.raw`\ce{HCN}`, String.raw`\ce{COCl2}`],
  },
  {
    level: 3,
    available: true,
    title: 'Lewis-Formel, Paare und Gestalt wie in der Klausur, polare Moleküle erkennen',
    examples: [String.raw`\ce{PCl3}`, String.raw`\ce{SO2}`],
  },
]

const elektronenLevels: LevelPreview[] = [
  {
    level: 1,
    available: true,
    title: 'Quantenzahlen, Orbitale, Pauli und Hund, Konfiguration bis Argon, Valenzelektronen',
    examples: [String.raw`\ce{O}\text{: } 1\mathrm{s}^{2}\,2\mathrm{s}^{2}\,2\mathrm{p}^{4}`],
  },
  {
    level: 2,
    available: true,
    title: 'Konfiguration bis Krypton mit Edelgaskern, 4s vor 3d, Chrom und Kupfer, Ionen',
    examples: [String.raw`\ce{Fe^2+}\text{: } [\mathrm{Ar}]\,3\mathrm{d}^{6}`],
  },
  {
    level: 3,
    available: true,
    title: 'Erlaubte Quantenzahlen, Besetzungen beurteilen, Element aus der Valenzkonfiguration',
    examples: [String.raw`4\mathrm{s}^{2}\,4\mathrm{p}^{3}\text{: } \ce{As}`],
  },
]

// Unterthemen von „Elektronen" (Rechnungen in engine/chem/generators/elektronen.ts, part)
const elektronenParts: CoursePart[] = [
  { id: 'quantenzahlen', title: 'Quantenzahlen und Orbitale', levels: [1, 2, 3] },
  { id: 'besetzung', title: 'Pauli, Hund und Elektronenkonfiguration', levels: [1, 2, 3] },
  { id: 'ionen', title: 'Konfiguration von Ionen', levels: [2, 3] },
  { id: 'valenz', title: 'Valenzelektronen', levels: [1, 2, 3] },
]

const trendsLevels: LevelPreview[] = [
  {
    level: 1,
    available: true,
    title: 'Richtung der Trends in Periode und Gruppe, zwei Elemente vergleichen',
    examples: [String.raw`r(\ce{Na}) > r(\ce{Cl})`],
  },
  {
    level: 2,
    available: true,
    title: 'Drei Elemente ordnen, Begründungen, Ionenradien, Elektronenaffinität',
    examples: [String.raw`\ce{Mg^2+} < \ce{Na+} < \ce{F-}`],
  },
  {
    level: 3,
    available: true,
    title: 'Vier Elemente ordnen, Ausnahmen erklären, alles gemischt',
    examples: [String.raw`\ce{I} < \ce{Br} < \ce{Cl} < \ce{F}`],
  },
]

// Unterthemen von „Trends im Periodensystem" (Rechnungen in engine/chem/generators/trends.ts, part)
const trendsParts: CoursePart[] = [
  { id: 'atomradius', title: 'Atomradius', levels: [1, 2, 3] },
  { id: 'ionisierung', title: 'Ionisierungsenergie', levels: [1, 2, 3] },
  { id: 'elektronegativitaet', title: 'Elektronegativität', levels: [1, 2, 3] },
  { id: 'affinitaet-metall', title: 'Elektronenaffinität und Metallcharakter', levels: [1, 2, 3] },
  { id: 'ionenradien', title: 'Ionenradien', levels: [2, 3] },
]

const mwgLevels: LevelPreview[] = [
  {
    level: 1,
    available: true,
    free: false,
    title: 'Dynamisches Gleichgewicht, Massenwirkungsgesetz aufstellen, exotherm und endotherm, Katalysator',
    examples: [String.raw`K_{\mathrm{GG}} = \frac{c^{2}(\ce{HI})}{c(\ce{H2}) \cdot c(\ce{I2})}`],
  },
  {
    level: 2,
    available: true,
    title: 'K berechnen und deuten, Geschwindigkeit und K, Le Chatelier bei Druck, Temperatur und Konzentration',
    examples: [String.raw`K_{\mathrm{GG}} = \frac{k_{\text{hin}}}{k_{\text{rück}}}`],
  },
  {
    level: 3,
    available: true,
    title: 'Bedingungen für eine große Ausbeute, Energiediagramme lesen, alles gemischt',
    examples: [String.raw`\ce{N2 + 3 H2 <=> 2 NH3}`],
  },
]

// Unterthemen von „Chemisches Gleichgewicht" (Rechnungen in engine/chem/generators/mwg.ts, part)
const mwgParts: CoursePart[] = [
  { id: 'gleichgewicht', title: 'Dynamisches Gleichgewicht', levels: [1, 2, 3] },
  { id: 'mwg', title: 'Massenwirkungsgesetz', levels: [1, 2, 3] },
  { id: 'geschwindigkeit', title: 'Reaktionsgeschwindigkeit und K', levels: [1, 2, 3] },
  { id: 'le-chatelier', title: 'Prinzip von Le Chatelier', levels: [1, 2, 3] },
  { id: 'katalysator', title: 'Exotherm, Aktivierungsenergie und Katalysator', levels: [1, 2, 3] },
]

const energieLevels: LevelPreview[] = [
  {
    level: 1,
    available: true,
    title: 'Exotherm und endotherm, Bildungsenthalpie, Reaktionsenthalpie einfacher Bildungen, Hauptsätze, Entropie beim Schmelzen und Verdampfen',
    examples: [String.raw`\Delta H^{0} = 2 \cdot (-285{,}8) = -571{,}6\,\mathrm{kJ}`],
  },
  {
    level: 2,
    available: true,
    title: 'Reaktionsenthalpie beliebiger Reaktionen, Entropie von Gasreaktionen, freie Enthalpie und freiwillige Reaktionen',
    examples: [String.raw`\Delta G = \Delta H - T \cdot \Delta S`],
  },
  {
    level: 3,
    available: true,
    title: 'Temperatur, ab der eine Reaktion freiwillig abläuft, Gleichgewichtskonstante aus der freien Enthalpie, alles gemischt',
    examples: [String.raw`\Delta G^{0} = -R \cdot T \cdot \ln K_{\mathrm{GG}}`],
  },
]

// Unterthemen von „Energie bei Reaktionen" (Rechnungen in engine/chem/generators/energie.ts, part)
const energieParts: CoursePart[] = [
  { id: 'enthalpie', title: 'Exotherm, endotherm und Bildungsenthalpie', levels: [1, 2, 3] },
  { id: 'reaktionsenthalpie', title: 'Reaktionsenthalpie berechnen', levels: [1, 2, 3] },
  { id: 'entropie', title: 'Hauptsätze und Entropie', levels: [1, 2, 3] },
  { id: 'freie-enthalpie', title: 'Freie Enthalpie und freiwillige Reaktionen', levels: [2, 3] },
]

const pseLevels: LevelPreview[] = [
  {
    level: 1,
    available: true,
    title: 'Perioden und Hauptgruppen, Metalle und Nichtmetalle, Edelgasregel, Ionenladung',
    examples: [String.raw`\ce{S}\text{: 3. Periode, VI. Hauptgruppe}`],
  },
  {
    level: 2,
    available: true,
    title: 'Blöcke und Nebengruppen, Element aus dem Steckbrief, Ionisierungsenergie und ihr Sprung',
    examples: [String.raw`\ce{Mg}\text{: } I_{2} \to I_{3} \text{ Sprung}`],
  },
  {
    level: 3,
    available: true,
    title: 'Element aus den Ionisierungsenergien, Teilchen mit gleicher Konfiguration, alles gemischt',
    examples: [String.raw`\ce{S^2-},\ \ce{Cl-},\ \ce{K+},\ \ce{Ca^2+}`],
  },
]

// Unterthemen von „Aufbau des Periodensystems" (Rechnungen in engine/chem/generators/pse.ts, part)
const pseParts: CoursePart[] = [
  { id: 'aufbau', title: 'Perioden, Gruppen und Blöcke', levels: [1, 2, 3] },
  { id: 'metalle', title: 'Metalle, Halbmetalle, Nichtmetalle', levels: [1, 2, 3] },
  { id: 'ionen', title: 'Edelgasregel und Ionenladung', levels: [1, 2, 3] },
  { id: 'ionisierung', title: 'Ionisierungsenergie', levels: [2, 3] },
]

const metalleLevels: LevelPreview[] = [
  {
    level: 1,
    available: true,
    title: 'Elektronengas und Eigenschaften der Metalle, Leiter und Isolator, Hybridisierung',
    examples: [String.raw`\ce{CH4}\text{: }\mathrm{sp^{3}}`],
  },
  {
    level: 2,
    available: true,
    title: 'Metallgitter, verformbar oder spröde, Bändermodell, Dotierung, σ- und π-Bindungen',
    examples: [String.raw`\ce{C2H4}\text{: } 5\,\sigma,\ 1\,\pi`],
  },
  {
    level: 3,
    available: true,
    title: 'Leitfähigkeit beim Erwärmen, Schmelzflusselektrolyse von Aluminium, Bindungsordnung',
    examples: [String.raw`\text{BO} = \tfrac{1}{2}(8 - 4) = 2`],
  },
]

// Unterthemen von „Metallbindung und Hybridisierung" (Rechnungen in engine/chem/generators/metalle.ts, part)
const metalleParts: CoursePart[] = [
  { id: 'metallbindung', title: 'Metallbindung und Metallgitter', levels: [1, 2, 3] },
  { id: 'halbleiter', title: 'Bändermodell, Leiter und Halbleiter', levels: [1, 2, 3] },
  { id: 'hybrid', title: 'Hybridisierung, σ- und π-Bindungen', levels: [1, 2, 3] },
  { id: 'mo', title: 'Molekülorbitale und Bindungsordnung', levels: [3] },
]

const zmkLevels: LevelPreview[] = [
  {
    level: 1,
    available: true,
    title: 'Die drei Kräfte, Wasserstoffbrücken erkennen, Besonderheiten des Wassers',
    examples: [String.raw`\ce{H2O}`, String.raw`\ce{CH4}`],
  },
  {
    level: 2,
    available: true,
    title: 'Siedepunkte ordnen, Größe der Moleküle, Gleiches löst sich in Gleichem',
    examples: [String.raw`\ce{F2} < \ce{Cl2} < \ce{Br2}`],
  },
  {
    level: 3,
    available: true,
    title: 'Siedepunkte begründen, Mischbarkeit, was beim Sieden überwunden wird',
    examples: [String.raw`\ce{C3H8} < \ce{CH3CHO} < \ce{C2H5OH}`],
  },
]

// Unterthemen von „Zwischenmolekulare Kräfte" (Rechnungen in engine/chem/generators/zmk.ts, part)
const zmkParts: CoursePart[] = [
  { id: 'kraefte', title: 'Die drei Kräfte und Wasserstoffbrückenbindungen', levels: [1, 2, 3] },
  { id: 'wasser', title: 'Wasser ist besonders', levels: [1, 2, 3] },
  { id: 'siedepunkte', title: 'Siedepunkte vergleichen', levels: [2, 3] },
  { id: 'loesen', title: 'Gleiches löst sich in Gleichem', levels: [2, 3] },
]

// Unterthemen von „Moleküle" (Rechnungen in engine/chem/generators/molekuele.ts, part)
const molekueleParts: CoursePart[] = [
  { id: 'lewis', title: 'Elektronenpaarbindung und Lewis-Formeln', levels: [1, 2, 3] },
  { id: 'gestalt', title: 'Räumlicher Bau (VSEPR-Modell)', levels: [1, 2, 3] },
  { id: 'polaritaet', title: 'Elektronegativität und polare Moleküle', levels: [2, 3] },
  { id: 'namen', title: 'Namen von Molekülverbindungen', levels: [2, 3] },
]

// Unterthemen von „Gase und Lösungen" (Rechnungen in engine/chem/generators/loesungen.ts, part)
const loesungenParts: CoursePart[] = [
  { id: 'konzentration', title: 'Konzentration und Lösung ansetzen', levels: [1, 2, 3] },
  { id: 'anteile', title: 'Massenanteil, Massenkonzentration, ppm und Vol-%', levels: [1, 2, 3] },
  { id: 'gase', title: 'Molares Volumen und Gasgesetz', levels: [1, 2, 3] },
]

const stoffmengeLevels: LevelPreview[] = [
  {
    level: 1,
    available: true,
    title: 'Molare Masse einfacher Formeln, Masse, Stoffmenge und Teilchenzahl',
    examples: [String.raw`M(\ce{CO2})`, String.raw`n = \frac{m}{M}`],
  },
  {
    level: 2,
    available: true,
    title: 'Formeln mit Klammern und Kristallwasser, Rechnungen in zwei Schritten',
    examples: [String.raw`\ce{Ca(OH)2}`, String.raw`\ce{CuSO4 * 5 H2O}`],
  },
  {
    level: 3,
    available: true,
    title: 'Masse, Stoffmenge, Teilchen und Atome am Stück, wie in der Klausur',
    examples: [String.raw`\ce{Al2(SO4)3}`, String.raw`N = n \cdot N_A`],
  },
]

// Unterthemen von „Stoffmenge und Umsatz" (Rechnungen in engine/chem/generators/stoffmenge.ts, part);
const stoffmengeParts: CoursePart[] = [
  { id: 'molmasse', title: 'Molare Masse', levels: [1, 2, 3] },
  { id: 'stoffmenge', title: 'Masse, Stoffmenge und Teilchenzahl', levels: [1, 2, 3] },
  { id: 'umsatz', title: 'Umsatz', levels: [1, 2, 3] },
]

// Thema, das noch kommt (blass mit „kommt bald")
const comingSoon = (id: string, title: string, description: string, icon: AreaIcon, tone?: Tone): Course => ({
  id,
  title,
  description,
  icon,
  cards: null,
  levels: [],
  free: false,
  focus: false,
  ...(tone ? { tone } : {}),
})

// Mathe (M14 Schritt 1): Thema der Gliederung, das noch kommt; meanwhile: wo es die Aufgaben dazu bis dahin gibt
const mathSoon = (id: string, title: string, description: string, icon: AreaIcon, meanwhile?: string): Course => ({
  ...comingSoon(id, title, description, icon),
  ...(meanwhile ? { meanwhile } : {}),
})

// Konstruktion (M15 Schritt 1a): Thema der Gliederung, das noch kommt; place: Fundstelle, extra: Zwischenüberschrift oder Hinweis
const konSoon = (id: string, title: string, place: string, description: string, icon: AreaIcon, extra: { section?: string; meanwhile?: string } = {}): Course => ({
  ...comingSoon(id, title, description, icon),
  place,
  ...extra,
})
const SLIDES_MISSING = 'Kommt, sobald die Folien da sind'

// „Form- und Gießverfahren“ (M15 Schritt 1a): Wissensfragen (engine/kon/bank/) und erzeugte Aufgaben zu Bildern, Ablauf und Wahl
// (engine/kon/generators/); ohne Formeln, deshalb keine Vorschau
const giessLevels: LevelPreview[] = [
  { level: 1, available: true, title: 'Form, Modell und Kern, Sandguss Schritt für Schritt, Gießverfahren am Bild erkennen', examples: [] },
  { level: 2, available: true, title: 'Bilder ohne Unterschrift ordnen, Kerne herstellen, Verfahren vergleichen und auswählen', examples: [] },
  { level: 3, available: true, title: 'Alle elf Schritte ordnen und begründen, Verfahren wählen und die anderen ausschließen', examples: [] },
]
const giessParts: CoursePart[] = [
  { id: 'begriffe', title: 'Grundbegriffe, Form und Kern', levels: [1, 2, 3] },
  { id: 'verloreneform', title: 'Verlorene Formen', levels: [1, 2, 3] },
  { id: 'verlorenesmodell', title: 'Verlorene Modelle', levels: [1, 2, 3] },
  { id: 'dauerform', title: 'Dauerformen', levels: [1, 2, 3] },
  { id: 'wahl', title: 'Verfahren wählen', levels: [1, 2, 3] },
]

// „Gusswerkstoffe und Gießbarkeit“ (M15 Schritt 1b): Unterthemen wie die Zuordnung (part) in engine/kon/bank/gusswerkstoffe*.ts
const gussLevels: LevelPreview[] = [
  { level: 1, available: true, title: 'Graphit am Bild erkennen, Gießspirale, Lunker im Bild antippen, Gussfehler benennen', examples: [] },
  { level: 2, available: true, title: 'Kurzzeichen lesen, Werkstoff wählen, Speiser versetzen, Fehler und Abhilfe', examples: [] },
  { level: 3, available: true, title: 'Vom Befund zur Ursache und zur Abhilfe in Gießerei und Konstruktion', examples: [] },
]
const gussParts: CoursePart[] = [
  { id: 'werkstoffe', title: 'Eisen- und Nichteisenguss', levels: [1, 2, 3] },
  { id: 'fuellen', title: 'Fließen und Form füllen', levels: [1, 2, 3] },
  { id: 'speisung', title: 'Schwindung und Speisung', levels: [1, 2, 3] },
  { id: 'fehler', title: 'Warmrisse, Gase und Gussfehler', levels: [1, 2, 3] },
]

// „Produktion und Verfahrenswahl“ (M15 Schritt 1b): Treppe der Werte zum Zusammenschieben, Unterthemen wie in bank/produktion*.ts
const produktionLevels: LevelPreview[] = [
  { level: 1, available: true, title: 'Wert und Zeit im Bild lesen, Anlässe erkennen, Ablauf der Auswahl ordnen', examples: [] },
  { level: 2, available: true, title: 'Durchlaufzeit berechnen und verkürzen, Verfahren in einer Tabelle vergleichen', examples: [] },
  { level: 3, available: true, title: 'Vorschläge bewerten, Verfahren mit Zahlen wählen, Ziele abwägen', examples: [] },
]
const produktionParts: CoursePart[] = [
  { id: 'wert', title: 'Wert und Durchlaufzeit', levels: [1, 2, 3] },
  { id: 'wahl', title: 'Anlässe und Ablauf der Auswahl', levels: [1, 2, 3] },
  { id: 'dreieck', title: 'Zeit, Kosten und Qualität', levels: [1, 2, 3] },
]

// „Kosten und Wirtschaftlichkeit“ (M15 Schritt 2): Rechnungen mit Geld und Stückzahl, Kostengeraden zum Anfassen
const kostenLevels: LevelPreview[] = [
  { level: 1, available: true, title: 'Fix und variabel, Abschreibung und Zins, Kostengeraden lesen, Grenzstückzahl mit glatten Zahlen', examples: [] },
  { level: 2, available: true, title: 'Kosten je Stück bei wachsender Menge, Maschine mit Kapazität wählen, was die Grenzstückzahl verschiebt', examples: [] },
  { level: 3, available: true, title: 'Ganzer Kostenvergleich wie in der Klausur, knappe Fälle, Höchstpreis, drei Maschinen', examples: [] },
]
const kostenParts: CoursePart[] = [
  { id: 'arten', title: 'Fixe und variable Kosten', levels: [1, 2, 3] },
  { id: 'abschreibung', title: 'Abschreibung und Zins', levels: [1, 2, 3] },
  { id: 'vergleich', title: 'Kostenvergleich und Grenzstückzahl', levels: [1, 2, 3] },
]

// Konstruktion, „Montagegerecht gestalten“ (M15 Schritt 3a)
const montageLevels: LevelPreview[] = [
  { level: 1, available: true, title: 'Falsche Lagen einer Platte zählen, Fase und Fügezeit, drei Bauweisen, Arbeitsplan ausrechnen', examples: [] },
  { level: 2, available: true, title: 'Baugruppe auf Fehler prüfen, Bohrung versetzen, ungünstige Stelle finden und ändern, ab wann sich ein Teil lohnt', examples: [] },
  { level: 3, available: true, title: 'Fehler, Abhilfe und ihr Preis wie in der Klausur, Ersparnis im Jahr, Bauweise nach geänderter Bedingung', examples: [] },
]
const montageParts: CoursePart[] = [
  { id: 'bauweisen', title: 'Kosten und Bauweisen', levels: [1, 2, 3] },
  { id: 'fuegen', title: 'Leicht fügen', levels: [1, 2, 3] },
  { id: 'pokayoke', title: 'Poka Yoke', levels: [1, 2, 3] },
]

// Konstruktion, „Gestaltung spanend gefertigter Teile“ (M15 Schritt 3b)
const spanteileLevels: LevelPreview[] = [
  { level: 1, available: true, title: 'Welle in einer Aufspannung, Tiefe eines Gewindelochs, Zentrierbohrung berechnen, Freistich Form E und F', examples: [] },
  { level: 2, available: true, title: 'Ungünstige Stelle finden und ändern, Späne in Prozent, passt das Loch in die Wand, Ecke zum Schleifen wählen', examples: [] },
  { level: 3, available: true, title: 'Lohnt sich ein eigener Ring, größte Gewindelänge, geänderte Bedingung, alle Freistiche einer Welle', examples: [] },
]
const spanteileParts: CoursePart[] = [
  { id: 'drehteile', title: 'Drehteile und Aufspannung', levels: [1, 2, 3] },
  { id: 'gewinde', title: 'Gewindegrundloch', levels: [1, 2, 3] },
  { id: 'zentrieren', title: 'Zentrierbohrung', levels: [1, 2, 3] },
  { id: 'freistich', title: 'Schleifen und Freistich', levels: [1, 2, 3] },
]

// Konstruktion, „Biegen“ (M15 Schritt 5)
const biegenLevels: LevelPreview[] = [
  { level: 1, available: true, title: 'Was im Bogen passiert, Biegefehler erkennen, kleinster Biegeradius, Winkel am Werkzeug, Länge des Zuschnitts', examples: [] },
  { level: 2, available: true, title: 'Radius passt nicht: Zuschnitt drehen, Winkel und Radius am Werkzeug, reicht der Blechstreifen, Fehler abstellen', examples: [] },
  { level: 3, available: true, title: 'Zwei Kanten über Eck, aus der Probebiegung zum Werkzeug, rückwärts vom Zuschnitt, Innenmaße umrechnen', examples: [] },
]
const biegenParts: CoursePart[] = [
  { id: 'radius', title: 'Biegefehler und kleinster Biegeradius', levels: [1, 2, 3] },
  { id: 'rueckfederung', title: 'Rückfederung', levels: [1, 2, 3] },
  { id: 'zuschnitt', title: 'Gestreckte Länge und Zuschnitt', levels: [1, 2, 3] },
]

// Konstruktion, „Grundlagen der Umformtechnik“ (M15 Schritt 8)
const umformgrundlagenLevels: LevelPreview[] = [
  { level: 1, available: true, title: 'Verfahren nach der Spannung ordnen, kalt oder warm, Walzarten am Bild, Gefüge lesen, Umformgrad und Umformarbeit mit Formel', examples: [] },
  { level: 2, available: true, title: 'Umformgrad beim Draht und in mehreren Stufen, zurück zum Maß, drei Richtungen, mittlere Fließspannung, Textur und Zipfel', examples: [] },
  { level: 3, available: true, title: 'Ohne Formel: vom fertigen Teil zum Rohling, Anzahl der Stufen, Umformarbeit aus den Maßen, Proben deuten, Verfahren begründen', examples: [] },
]
const umformgrundlagenParts: CoursePart[] = [
  { id: 'einteilung', title: 'Einteilung, kalt und warm, Walzarten', levels: [1, 2, 3] },
  { id: 'gefuege', title: 'Anisotropie, Textur und Versetzungen', levels: [1, 2, 3] },
  { id: 'umformgrad', title: 'Umformgrad, Fließspannung und Umformarbeit', levels: [1, 2, 3] },
]

// Konstruktion, „Additive Fertigungsverfahren“ (M15 Schritt 9)
const additivLevels: LevelPreview[] = [
  { level: 1, available: true, title: 'Druckverfahren am Bild erkennen und ordnen, Kunststoffe von PLA bis PEEK, Druckkosten, Schichten zählen, dünner oder dicker drucken', examples: [] },
  { level: 2, available: true, title: 'Welches Verfahren braucht Stützen, Verfahren wählen und begründen, Druckzeit, Schicht und Düse, Toleranz mit Mindestwert, drucken oder spritzgießen', examples: [] },
  { level: 3, available: true, title: 'Verfahren ausschließen und bei geänderter Bedingung neu wählen, Zeitvorgabe mit Grenze der Düse, Stückzahl, ab der sich ein Werkzeug lohnt, Spiel zwischen zwei Teilen', examples: [] },
]
const additivParts: CoursePart[] = [
  { id: 'verfahren', title: 'Verfahren einordnen', levels: [1, 2, 3] },
  { id: 'werkstoffe', title: 'Werkstoffe und Kosten', levels: [1, 2, 3] },
  { id: 'schichten', title: 'Schichten, Druckzeit und Toleranz', levels: [1, 2, 3] },
]

// Konstruktion, „Gestaltung von 3D-Druck-Teilen“ (M15 Schritt 9)
const druckteileLevels: LevelPreview[] = [
  { level: 1, available: true, title: 'Überhang, Brücke und Auskragung erkennen und mit den Grenzen vergleichen, Lage ohne Stützen, Füllung, Löcher, Wand aus ganzen Bahnen', examples: [] },
  { level: 2, available: true, title: 'Winkel aus Höhe und Weite, Stützen vermeiden, Kraft entlang der Schichten, Schichten in zwei Lagen, dünnste Wand, Spalt an Gelenken', examples: [] },
  { level: 3, available: true, title: 'Zweiter Drucker mit anderen Grenzen, Schräge neu auslegen, beste Lage trotz Nachteilen, zwei Düsen vergleichen, Gelenk mit Hülse, zwei ungünstige Stellen', examples: [] },
]
const druckteileParts: CoursePart[] = [
  { id: 'ueberhang', title: 'Überhang, Brücke, Auskragung', levels: [1, 2, 3] },
  { id: 'lage', title: 'Lage auf dem Druckbett', levels: [1, 2, 3] },
  { id: 'details', title: 'Löcher, Spalte, Gewinde', levels: [1, 2, 3] },
]

// Konstruktion, „Gestaltung von Umformteilen“ (M15 Schritt 5: Biegeteile; Schritt 10 ergänzt Tiefziehteile)
const umformteileLevels: LevelPreview[] = [
  { level: 1, available: true, title: 'Loch neben der Biegung, kleinste Stufe und kürzester Schenkel, gut gestaltetes Biegeteil erkennen', examples: [] },
  { level: 2, available: true, title: 'Lochabstand in der Zeichnung prüfen, ungünstige Stelle finden und ändern, Teil mit drei Stellen beurteilen', examples: [] },
  { level: 3, available: true, title: 'Ohne Formel: Zeichnung prüfen, Fehler begründen und abstellen, zwei Schwachstellen zugleich', examples: [] },
]
const umformteileParts: CoursePart[] = [
  { id: 'mindestmasse', title: 'Mindestmaße und Löcher', levels: [1, 2, 3] },
  { id: 'biegeteile', title: 'Biegeteile gestalten', levels: [1, 2, 3] },
  { id: 'beurteilen', title: 'Teil beurteilen', levels: [1, 2, 3] },
]

// Konstruktion, „Gestaltung von Schweißverbindungen“ (M15 Schritt 6)
const schweissteileLevels: LevelPreview[] = [
  { level: 1, available: true, title: 'Gut gestaltetes Schweißteil erkennen, Tragfläche und Schweißgut, Verzug in Bildern ordnen, Ausführungen zuordnen', examples: [] },
  { level: 2, available: true, title: 'Ungünstige Stelle finden und ändern, dicke Naht durch lange dünne ersetzen, Verzug vorhersagen und verringern, ab wann sich ein Werkzeug lohnt', examples: [] },
  { level: 3, available: true, title: 'Ohne Formel: Nahtlänge am Bauteil, Ersparnis in Prozent, Verzug begründen, Ausführung für zwei Lagen wählen', examples: [] },
]
const schweissteileParts: CoursePart[] = [
  { id: 'naehte', title: 'Nähte und Bleche anordnen', levels: [1, 2, 3] },
  { id: 'nahtdicke', title: 'Nahtdicke und Schweißgut', levels: [1, 2, 3] },
  { id: 'verzug', title: 'Schweißverzug', levels: [1, 2, 3] },
  { id: 'vergleich', title: 'Ausführungen vergleichen', levels: [1, 2, 3] },
]

// Konstruktion, „Löten und Kleben“ (M15 Schritt 6: Löten; Schritt 14 ergänzt Kleben)
const loetenLevels: LevelPreview[] = [
  { level: 1, available: true, title: 'Weich, hart oder Hochtemperatur, passendes Lot, löten oder schweißen, der richtige Spalt', examples: [] },
  { level: 2, available: true, title: 'Lot mit Schmelzbereich, geänderte Lage, kleinste Überlappung, misslungene Lötstelle verstehen', examples: [] },
  { level: 3, available: true, title: 'Begründen wie in der Klausur, Lot bei geändertem Einsatz, Fehler abstellen, ungünstige Stellen ändern', examples: [] },
]
const loetenParts: CoursePart[] = [
  { id: 'arten', title: 'Lötarten, Lote und Vergleich', levels: [1, 2, 3] },
  { id: 'gestalten', title: 'Lötteile gestalten', levels: [1, 2, 3] },
]

// Konstruktion, „Einteilung nach DIN 8580“ (M15 Schritt 7)
const din8580Levels: LevelPreview[] = [
  { level: 1, available: true, title: 'Verfahren den sechs Hauptgruppen zuordnen, Zusammenhalt im Teilchenbild lesen, kurze Prozesskette ordnen', examples: [] },
  { level: 2, available: true, title: 'Gruppen beim Umformen, Trennen und Fügen, knifflige Verfahren wie 3D-Druck und Nieten, Fehler in einer Prozesskette finden', examples: [] },
  { level: 3, available: true, title: 'Einordnen und begründen wie in der Klausur, Hauptgruppe und Gruppe, lange Prozessketten, zwei Wege zum selben Teil', examples: [] },
]
const grundsaetzeLevels: LevelPreview[] = [
  { level: 1, available: true, title: 'Anforderungen erkennen, Kostentreppe ablesen, Flächen nach Bearbeitung ordnen, Rangfolge am Lebensende, gute Gestaltung am Bild', examples: [] },
  { level: 2, available: true, title: 'Zielkonflikte abwägen, Zielkosten vom Marktpreis her, Folge einer engeren Toleranz, Varianten vergleichen', examples: [] },
  { level: 3, available: true, title: 'Begründen wie in der Klausur: Maßnahme und Preis dafür, Toleranz festlegen, zwei ungünstige Stellen ändern', examples: [] },
]
const grundsaetzeParts: CoursePart[] = [
  { id: 'gerecht', title: 'Anforderungen und Zielkonflikte', levels: [1, 2, 3] },
  { id: 'kosten', title: 'Kosten festlegen', levels: [1, 2, 3] },
  { id: 'toleranz', title: 'Toleranzen und Flächen', levels: [1, 2, 3] },
  { id: 'nachhaltig', title: 'Nachhaltig gestalten', levels: [1, 2, 3] },
  { id: 'stellen', title: 'Am Bild beurteilen', levels: [1, 2, 3] },
]
const din8580Parts: CoursePart[] = [
  { id: 'hauptgruppen', title: 'Hauptgruppen und Zusammenhalt', levels: [1, 2, 3] },
  { id: 'gruppen', title: 'Umformen, Trennen, Fügen genauer', levels: [1, 2, 3] },
  { id: 'ketten', title: 'Prozessketten', levels: [1, 2, 3] },
]

// Werkstoffkunde, „Werkstoffgruppen“ (M5 Schritt 1a): drei Stufen wie Chemie; Rechnungen als Ergänzung erst ab Vertiefung
const gruppenLevels: LevelPreview[] = [
  {
    level: 1,
    available: true,
    title: 'Baum der Werkstoffgruppen, Leicht- und Schwermetalle, Einsatz, Bronze und Zeitalter',
    examples: [String.raw`5\,\mathrm{g/cm^3} = 5\,\mathrm{kg/dm^3}`],
  },
  {
    level: 2,
    available: true,
    title: 'Drei Einteilungen, Rennofen und Hochofen, Dichte rechnen, Bronze aus dem Massenverhältnis',
    examples: [String.raw`\rho = \frac{m}{V}`, String.raw`w_\text{Sn} = \frac{1}{9 + 1}`],
  },
  {
    level: 3,
    available: true,
    title: 'Werkstoffwahl mit Begründung, Einordnen mit Fallen, Dichte aus den Maßen, Bronze rückwärts',
    examples: [String.raw`V = \frac{\pi}{4}\,d^2\,l`],
  },
]

// Unterthemen der Werkstoffgruppen (Zuordnung der Fragen in engine/wk/bank/gruppen.ts und der Rechnungen, part)
const gruppenParts: CoursePart[] = [
  { id: 'einteilungen', title: 'Einteilungen und Baum', levels: [1, 2, 3] },
  { id: 'leicht-schwer', title: 'Leicht- und Schwermetalle', levels: [1, 2, 3] },
  { id: 'einsatz', title: 'Einsatz und Werkstoffwahl', levels: [1, 2, 3] },
  { id: 'geschichte', title: 'Geschichte und Bronze', levels: [1, 2, 3] },
]

// Zustandsdiagramme lesen (M5 Schritt 2b-1): Ableseaufgaben aus der Engine (engine/wk/generators/zustand.ts) und
// Wissensfragen (engine/wk/bank/zustand.ts)
const zustandLevels: LevelPreview[] = [
  {
    level: 1,
    available: true,
    title: 'Begriffe, Typ eines Diagramms erkennen, Feld im beschrifteten Diagramm ablesen, Kurznamen wie CuNi25, untereutektisch und übereutektisch',
    examples: [String.raw`F = K - P + 1`],
  },
  {
    level: 2,
    available: true,
    title: 'Felder und Linien ohne Namen deuten, Konode ablesen, Abkühlkurve aus dem Diagramm und Diagramm aus Abkühlkurven, Erstarrungsweg, Phasenregel, Peritektikum, Aluminium-Kupfer',
    examples: [String.raw`S + \alpha \to \beta`],
  },
  {
    level: 3,
    available: true,
    title: 'Unbeschriftetes Diagramm deuten wie auf dem Aufgabenblatt: Typ, Feld, Konode oder Abkühlkurve; Erstarrungsintervall, Erstarrungsweg mit Ausscheidung, Atom- und Gewichtsprozent',
    examples: [String.raw`c_0 = 30\,\%\ \mathrm{B}, \quad T = 600\,^\circ\mathrm{C}`, String.raw`\Delta T = T_\text{Liq} - T_\text{Sol}`],
  },
]

// Unterthemen der Zustandsdiagramme (Zuordnung der Fragen und Ableseaufgaben, part)
const zustandParts: CoursePart[] = [
  { id: 'begriffe', title: 'Begriffe und Gültigkeit', levels: [1, 2, 3] },
  { id: 'typen', title: 'Diagrammtypen', levels: [1, 2, 3] },
  { id: 'felder-linien', title: 'Felder und Linien', levels: [1, 2, 3] },
  { id: 'zustand-konode', title: 'Zustand und Konode', levels: [1, 2, 3] },
  { id: 'abkuehlkurven', title: 'Abkühlkurven', levels: [2, 3] },
  { id: 'peritektikum', title: 'Peritektikum und intermetallische Phasen', levels: [1, 2, 3] },
]

// Werkstoffkunde, „Hebelgesetz und Gefüge“ (M5 Schritte 3a-1 und 3a-2): Hebel auf der Konode, Phasen- und Gefügeanteile, Massen,
// Erstarrungsweg in Worten, Gewichts- und Atomprozent
const hebelLevels: LevelPreview[] = [
  {
    level: 1,
    available: true,
    title: 'Hebelarme auf der Konode, Anteil einer Phase über Kreuz, was das Eutektikum im Gefüge ist, Stadien der Erstarrung, Mischkristallverfestigung',
    examples: [String.raw`w_S = \frac{b}{a + b}`],
  },
  {
    level: 2,
    available: true,
    title: 'Verhältnis der Massen, Probe, Grenzfälle auf einer Linie, Anteile von α und β, Gefügeanteile ohne Löslichkeit im Festen, Erstarrungsweg mit Anteilen, Gewichts- in Atomprozent, Verlauf der Festigkeit zum Diagramm wählen',
    examples: [String.raw`\frac{m_S}{m_\alpha} = \frac{b}{a}`],
  },
  {
    level: 3,
    available: true,
    title: 'Gefügeanteile mit Randlöslichkeit, Phase oder Gefüge, Grenze in % A umrechnen, Massen in kg, Konode im unbeschrifteten Diagramm ablesen und rechnen, Erstarrungsweg mit Ausscheidung und im Randfeld, Atomprozent in Gewichtsprozent, intermetallische Phasen, Festigkeit im unbeschrifteten Diagramm begründen',
    examples: [String.raw`w_{\alpha,\text{prim}} = \frac{c_E - c_0}{c_E - c_{\alpha,\max}}`],
  },
]

// Unterthemen des Hebelgesetzes (Zuordnung der Fragen und Rechnungen, part); „Gewichts- und Atomprozent“ seit 3a-2 als eigenes
const hebelParts: CoursePart[] = [
  { id: 'hebel', title: 'Hebelgesetz', levels: [1, 2, 3] },
  { id: 'phasen', title: 'Phasenanteile unter der eutektischen Temperatur', levels: [2, 3] },
  { id: 'gefuege', title: 'Gefügeanteile', levels: [1, 2, 3] },
  { id: 'massen', title: 'Massen der Phasen', levels: [3] },
  { id: 'weg', title: 'Erstarrungsweg beschreiben', levels: [1, 2, 3] },
  { id: 'prozent', title: 'Gewichts- und Atomprozent', levels: [2, 3] },
  { id: 'festigkeit', title: 'Festigkeit über der Zusammensetzung', levels: [1, 2, 3] },
]

// Eigenschaften und Kennwerte (M5 Schritte 5a-1 und 5a-2): Wissensfragen mit dem Bild „Kennwert-Balken“, Rechnungen zu Dichte,
// Wärmeausdehnung, Widerstand und Wärmeleitung mit den Bildern Stab, Leiter und Wand
const eigenschaftenLevels: LevelPreview[] = [
  {
    level: 1,
    available: true,
    title: 'Eigenschaften den vier Gruppen zuordnen, Härte, Zähigkeit und Elastizität, Metalle nach Dichte, Wärmeausdehnung, elektrischer und Wärmeleitfähigkeit ordnen, Leicht- oder Schwermetall, was schwimmt, warum Metall beim Erwärmen wächst, Freileitung und Gleise, Isolatoren, freie Elektronen, Eiswürfel und Kochtopf; rechnen: Masse aus Dichte und Volumen, schwimmt es?, Längenänderung beim Erwärmen, Widerstand eines Drahts, Wärme durch eine Wand',
    examples: [String.raw`\rho = \frac{m}{V}`, String.raw`\kappa = \frac{1}{\rho_\text{el}}`],
  },
  {
    level: 2,
    available: true,
    title: 'Fertigungsverfahren erkennen, Zahnrad mit hartem Rand und zähem Kern, Versagen und Festigkeit, Dichten quer durch Metall, Keramik und Kunststoff, Würfel aus Wolfram und Magnesium, Kunststoffe im Wasser trennen, doppelte Länge und Temperaturänderung in Kelvin, Invar, Querschnitt einer Aluminiumleitung, Widerstand eines Drahts, Wärmestrom durch eine Wand, Edelstahl gegen Eisen; rechnen: Ersparnis mit Umrechnen des Volumens, gleich schwere Teile, neue Länge nach dem Abkühlen, Querschnitt aus dem Durchmesser, Wärmestrom und Wärme über eine Zeit',
    examples: [String.raw`\Delta l = l_0\,\alpha\,\Delta T`, String.raw`R = \rho_\text{el}\,\frac{l}{A}`],
  },
  {
    level: 3,
    available: true,
    title: 'Werkstoff für ein Bauteil wählen, Ersparnis beim Wechsel von Eisen zu Aluminium, Schiff aus Stahl, Titan im Flugzeug, Stahlbolzen in Aluminium, Fugen in Brücken, Freileitung montieren, Querschnitt und Masse beim Leiterwechsel, Einheit des spezifischen Widerstands, Wiedemann-Franz: wofür und mit welcher Temperatur; rechnen: Werkstoff tauschen, leichtester Werkstoff für ein Ziel, Spanne zwischen Sommer und Winter, wann ein Spalt sich schließt, Leiterwechsel mit Masse, Wanddicke rückwärts, gleich gut dämmende Wände, Wiedemann-Franz in beide Richtungen',
    examples: [String.raw`\lambda = L\,\kappa\,T`, String.raw`Q = \lambda\,A\,\frac{\Delta T}{\Delta x}\,t`],
  },
]

// Unterthemen von „Eigenschaften und Kennwerte“: die vier Gruppen von Eigenschaften und die vier physikalischen Größen
const eigenschaftenParts: CoursePart[] = [
  { id: 'gruppen', title: 'Gruppen von Eigenschaften', levels: [1, 2, 3] },
  { id: 'dichte', title: 'Dichte und Leichtbau', levels: [1, 2, 3] },
  { id: 'ausdehnung', title: 'Wärmeausdehnung', levels: [1, 2, 3] },
  { id: 'elektrisch', title: 'Elektrische Leitfähigkeit', levels: [1, 2, 3] },
  { id: 'waerme', title: 'Wärmeleitfähigkeit', levels: [1, 2, 3] },
]

// Zugversuch (M5 Schritt 4a-1): σ-ε-Kurve mit Lupe zum Antippen, Spannung, Dehnung und Hooke
const zugLevels: LevelPreview[] = [
  {
    level: 1,
    available: true,
    title: 'Zugprüfmaschine beschriften und Teile antippen, Ablauf ordnen, Spannung, Dehnung und Hookesches Gesetz mit einer Formel, Kennwerte in der σ-ε-Kurve antippen, Zugfestigkeit und Streckgrenze, Messlänge einer Rundprobe, Schraubenklasse lesen, Kraft oder Verlängerung einer anderen Probe, zwei Kurven: fester oder steifer?, Keramik, Metall und Thermoplast im Diagramm',
    examples: [String.raw`\sigma = \frac{F}{S_0}`, String.raw`L_0 = 5\,d_0`],
  },
  {
    level: 2,
    available: true,
    title: 'Sechs Teile der Maschine beschriften, Teil nach seiner Aufgabe finden, Querschnitt der Rundprobe, Dehnung und Verlängerung aus dem E-Modul, Bedeutung der Stellen und Bereiche der Kurve, Lüdersbereich, Dehngrenze über die Parallele, Streckgrenze, Zugfestigkeit, Bruchdehnung und Brucheinschnürung aus Messwerten, bleibende Dehnung nach dem Entlasten, Messlänge der Flachprobe, Schraubenklasse aus den Kennwerten, Streckgrenzenverhältnis, Kraft und Verlängerung einer Probe mit anderem Querschnitt und anderer Länge, zwei Werkstoffe vergleichen: fester, steifer, besser umformbar, zäher, Eigenschaften der drei Werkstoffklassen, Spröd- und Verformungsbruch',
    examples: [String.raw`\varepsilon = \frac{\sigma}{E}`, String.raw`L_0 = 5{,}65\sqrt{S_0}`,String.raw`Z = \frac{S_0 - S_u}{S_0} \cdot 100\,\%`],
  },
  {
    level: 3,
    available: true,
    title: 'Acht Teile der Maschine beschriften, hervorgehobenes Teil und seine Aufgabe erkennen, Gilt Hooke? Größte Kraft und kleinster Durchmesser ohne bleibende Verformung, Verlängerung in mm, Dehngrenze ohne eingezeichnete Parallele, Bruchdehnung über die Rückfederungsgerade, ganze Messreihe auswerten, Beginn der Parallelen bei 0,2 % der Messlänge, Rückfederung beim Richten und Umformen, Bruchdehnung der Flachprobe, Breite für eine gewünschte Messlänge, größte Kraft einer Schraube, passende Schraubenklasse wählen, zwei Proportionalstäbe umrechnen, Vergleich mit Streckgrenzenverhältnis und Fläche, gleiche Last bei anderem Werkstoff, wahre Spannung in der Einschnürung und beim Bruch',
    examples: [String.raw`d_\text{min} = \sqrt{\frac{4\,F}{\pi\,R_{eH}}}`, String.raw`\varepsilon_\text{ges} = \varepsilon_\text{bl} + \frac{\sigma}{E}`, String.raw`\sigma_w = \frac{F}{S}`],
  },
]

// Unterthemen des Zugversuchs (Maschine und Ablauf seit 4a-2c, Proben und Schraubenklassen seit 4b-1, Werkstoffe vergleichen seit 4b-2)
const zugParts: CoursePart[] = [
  { id: 'maschine', title: 'Maschine und Ablauf', levels: [1, 2, 3] },
  { id: 'hooke', title: 'Spannung, Dehnung und Hooke', levels: [1, 2, 3] },
  { id: 'kennwerte', title: 'Kennwerte aus Kurve und Messwerten', levels: [1, 2, 3] },
  { id: 'proben', title: 'Proben und Schraubenklassen', levels: [1, 2, 3] },
  { id: 'vergleich', title: 'Werkstoffe vergleichen', levels: [1, 2, 3] },
]

// Physik, „Einheiten und Messwerte“ (M10 Schritt 1a): drei Stufen wie Chemie; die Seite der Tätigkeit zieht ein Beispiel
// aus der Auswahl, die Formeln hier zeigt die Galerie
const einheitenLevels: LevelPreview[] = [
  {
    level: 1,
    available: true,
    title: 'ein Faktor zum Kürzen, ein Vorsatz als Zehnerpotenz, Einheit einer einfachen Formel, Kelvin und Fahrenheit, Stellen zählen und runden, Mittelwert, zufällig oder systematisch, Zielscheibe, Gauß-Kurve, Verschiebungen nach Himmelsrichtungen, Weg und Verschiebung',
    examples: [String.raw`72\,\mathrm{km/h} = \;?\;\mathrm{m/s}`, String.raw`4{,}7\,\mathrm{\mu s} = \;?\;\mathrm{s}`],
  },
  {
    level: 2,
    available: true,
    title: 'Flächen, Volumen, Drehzahl und Dichte, Vorsatz wechseln, Einheiten einsetzen, Fahrenheit, Temperaturänderungen, Stellen mit Zehnerpotenz, Standardabweichung, Abhilfe gegen Abweichungen, Anteile auf einer Seite, Richtung einer Verschiebung, Rückweg, fehlende Teilstrecke',
    examples: [String.raw`2{,}5\,\mathrm{cm^2} = \;?\;\mathrm{m^2}`, String.raw`1400\,\mathrm{U/min} = \;?\;\mathrm{rad/s}`],
  },
  {
    level: 3,
    available: true,
    title: 'quadrierte Zeit, alle Faktoren selbst, Vorsätze in Formeln, welche Formel kann stimmen?, Fahrenheit und Kelvin, mit Zwischenergebnis runden, Messreihe auswerten, Wirkung auf Mittelwert und σ, Anteile zwischen beliebigen Grenzen, schräge Teilstrecken, Weg und Verschiebung auf der Kreisbahn',
    examples: [String.raw`19\,440\,\mathrm{km/h^2} = \;?\;\mathrm{m/s^2}`, String.raw`P = \frac{1{,}8\,\mathrm{kJ}}{30\,\mathrm{ms}}`],
  },
]

// Physik, „Bewegungen“ (M10 Schritt 2a): drei Stufen wie Chemie, seit 2a-1 mit der gleichförmigen Bewegung
const bewegungLevels: LevelPreview[] = [
  {
    level: 1,
    available: true,
    title: 'Strecke, Zeit oder Geschwindigkeit mit passenden Einheiten, mittlere Geschwindigkeit, Anfahren aus dem Stand, freier Fall, Treffen und Einholen',
    examples: [String.raw`t = \frac{s}{v}`, String.raw`s = \frac{1}{2}\,a\,t^2`],
  },
  {
    level: 2,
    available: true,
    title: 'erst umstellen, dann in SI einsetzen, Abschnitte mit Pause, Bremsen mit Vorzeichen, Faktorfragen, Wurf mit Achse nach oben, zwei Ortsfunktionen gleichsetzen',
    examples: [String.raw`72\,\mathrm{km/h} = 20\,\mathrm{m/s}`, String.raw`v^2 = v_0^2 + 2\,a\,s`],
  },
  {
    level: 3,
    available: true,
    title: 'Kilometer und Uhrzeiten, Hin- und Rückweg, zwei Größen nacheinander, Anhalteweg, Wurf von einer Höhe mit quadratischer Gleichung, Einholen aus dem Stand, Fahrplan',
    examples: [String.raw`s_A = v_0\,t_R + \frac{v_0^2}{2\,|a|}`, String.raw`0 = z_0 + v_0\,t - \frac{1}{2}\,g\,t^2`],
  },
]

// Physik, „Kräfte“ (M10 Schritt 3a): drei Stufen wie Chemie, seit 3a-1 mit Freikörperbild und Newtons Axiomen, seit 3a-2 mit Kraft und
// Beschleunigung
const kraefteLevels: LevelPreview[] = [
  {
    level: 1,
    available: true,
    title: 'Freikörperbild antippen: Buch auf dem Tisch, Lampe am Kabel, Ball im Flug, Puck auf dem Eis; Trägheitsprinzip, Kraft und Gegenkraft; Kraft, Masse und Beschleunigung, zwei Kräfte längs der Fahrt; Masse und Gewichtskraft, Gravitationsgesetz; zwei Kräfte im rechten Winkel, Kraft in Komponenten zerlegen; Körper über eine Rolle, Seilkraft, Kette von Körpern am Seil; Hookesches Gesetz, Federn parallel und in Reihe; Hangabtrieb und Normalkraft, Grenzwinkel, Haftreibung auf der Schräge; Kraft zum Ziehen mit Gleit- oder Rollreibung, Losreißen, Reibungszahl messen, schräg gezogen oder gedrückt; Waage und Seilkraft im Aufzug, Trägheitskraft im Fahrzeug; Zentripetalbeschleunigung und -kraft, Zentrifugalkraft auf einen Fahrgast, Haftreibung in der Kurve',
    examples: [String.raw`F_\mathrm{G},\ F_\mathrm{N}`, String.raw`\vec F_{1 \to 2} = -\vec F_{2 \to 1}`, String.raw`F = m\,a`],
  },
  {
    level: 2,
    available: true,
    title: 'schiefe Ebene mit Haft- und Gleitreibung, schräg gezogene Kiste, Klotz an der Wand, Lampe an zwei Seilen; resultierende Kraft; Brems- und Antriebskraft aus Weg oder Zeit, Bremsweg aus der Kraft, Faktorfragen; Gewicht auf Mond und Planeten, g aus Masse und Radius, Satelliten in der Höhe; Kräfteparallelogramm unter beliebigem Winkel, Winkel gegen die Senkrechte, Last an zwei gleichen Seilen; Rolle mit Reibung, Seilkraft bei zwei hängenden Körpern, Fallzeit, Seilkraft als Anteil der Zugkraft; Feder mit Last, Länge der Feder, Kennlinie, an beiden Enden gezogen, mehrere gleiche Federn; Neigung aus Höhe und Länge oder Steigung in Prozent, glatt hinab, Rutscht er los?, Beschleunigung beim Gleiten; Reibung bei wachsender Zugkraft, Ausgleiten, beladener Rollwagen, schräg ziehen und beschleunigen; Beschleunigung aus der Anzeige der Waage, Aufzug fährt an oder bremst, Lot im Wagen, rutscht die Ladung?; Umlaufzeit und Drehzahl, größte Geschwindigkeit an der Schnur, Faktorfragen, größte Geschwindigkeit und kleinster Radius einer Kurve, nötige Haftreibungszahl',
    examples: [String.raw`F_\mathrm{G},\ F_\mathrm{N},\ F_\mathrm{RH}`, String.raw`\textstyle\sum \vec F = \vec 0`],
  },
  {
    level: 3,
    available: true,
    title: 'Kiste auf dem anfahrenden Lkw, Stapel, Rolle mit hängendem Körper, Aufzug; Trägheitskraft erkennen, Kräfte vergleichen; Antrieb gegen Fahrwiderstand, Ausrollen, erst allgemein lösen und Grenzfall prüfen; g aus dem Fallversuch, Höhe für einen Bruchteil der Gewichtskraft, Masse eines Himmelskörpers; drei Kräfte und Gleichgewicht mit Quadrant, Umlenkrolle, Last an zwei verschiedenen Seilen, Seil mit Durchhang; Ansatz je Körper an der Rolle, nötige Masse, Haften oder Gleiten, größte Zugkraft einer Kette; Messreihe einer Feder, Kraftmesser zwischen zwei Lasten, gemischte Federn, Feder zerschneiden und auslegen; die schiefe Ebene hinaufziehen, waagerechte Kraft, hinaufrollen und angestoßen hinauf, Gleitreibungszahl messen; Beschleunigung beim Losreißen, Messung im Diagramm, Bremsweg mit und ohne ABS, günstigster Zugwinkel; Aufzug mit Gegengewicht, größte Beschleunigung am Seil, Fangvorrichtung, Bremsweg mit loser Ladung, Fadenkraft eines Lots; kürzeste Umlaufzeit, bevor die Schnur reißt, Zentrifugalkraft im Karussell mitbewegt, Körper auf der Drehscheibe, Kurve bei Nässe oder Schnee',
    examples: [String.raw`\textstyle\sum \vec F = m\,\vec a`, String.raw`F_\mathrm{N} = m\,(g + a)`, String.raw`t = \frac{m\,v}{F_\mathrm{A} - F_\mathrm{W}}`],
  },
]

// Physik, „Diagramme“ (M10 Schritt 4a): drei Stufen wie Chemie, seit 4a-1 mit Steigung und Fläche
const diagrammeLevels: LevelPreview[] = [
  {
    level: 1,
    available: true,
    title: 'Geschwindigkeit als Steigung im x-t-Diagramm, Beschleunigung als Steigung im v-t-Diagramm, Strecke als Fläche unter v(t), Änderung der Geschwindigkeit als Fläche unter a(t), an Kurven Sekante und Tangente',
    examples: [String.raw`v = \frac{\Delta x}{\Delta t}`, String.raw`\Delta x = \tfrac{1}{2}\,v_1\,t_1`, String.raw`\bar v = \frac{x_2 - x_1}{t_2 - t_1}`],
  },
  {
    level: 2,
    available: true,
    title: 'Abschnitte mit Steigungsdreieck, Achsen in km und min oder km/h und s, ganze Strecke aus Teilflächen, mittlere Geschwindigkeit, Geschwindigkeit am Ende aus a(t) und dem Anfangswert, Sekante mit Umkehr, die richtige Tangente finden',
    examples: [String.raw`\Delta x = A_1 + A_2 + A_3`, String.raw`\bar v = \frac{\Delta x}{\Delta t}`],
  },
  {
    level: 3,
    available: true,
    title: 'Flächen unter der Zeitachse, Verschiebung, Weg und Ort am Ende, wann ein Ziel erreicht ist, über das Diagramm hinaus rechnen bis zum Ziel oder Stillstand, Tangente parallel zur Sekante, Beschleunigung aus zwei Tangenten',
    examples: [String.raw`s = |A_1| + |A_2|`, String.raw`0 = v_\mathrm{E} + a\,(t_\mathrm{S} - t_\mathrm{E})`],
  },
]

// Bausteine einer Tätigkeit als Kästchen: je Baustein die Stufen, in denen er in einer Aufgabe vorkommt
function blockParts(blocks: readonly Block[], combos: Readonly<Record<Level, readonly string[]>>): CoursePart[] {
  return blocks.map((block) => ({
    id: block.id,
    title: block.title,
    note: block.note,
    group: block.group,
    levels: LEVELS.filter((level) => combos[level].some((combo) => combo.split('+').includes(block.id))),
  }))
}

const splitCombos = (combos: Readonly<Record<Level, readonly string[]>>) =>
  Object.fromEntries(LEVELS.map((level) => [level, combos[level].map((combo) => combo.split('+'))])) as Record<Level, string[][]>

// Thema aus einem Teil der Bausteine einer Tätigkeit (M14 Schritt 2): Kästchen, Mengen je Stufe und Quelle. Eine Menge zählt nur,
// wenn alle ihre Bausteine zum Thema gehören. Seit M14 Schritt 3 optional die Vorsilben der Nummern (numbers) und eigene Zusätze
// unter den Kästchen (notes), wo ein Baustein in zwei Themen steht und der Zusatz der Tätigkeit beide Themen beschreibt. Seit
// Schritt 5a mit Handwerkszeug (tools, guests): Eine Menge zählt, wenn sie zum Thema passt (fitsSource), und steht nur mit den
// Bausteinen des Themas da (das Handwerkszeug kann man hier nicht ankreuzen).
function fromSource(
  activity: string,
  blocks: readonly Block[],
  combos: Readonly<Record<Level, readonly string[]>>,
  chosen: readonly string[],
  more: {
    readonly numbers?: readonly string[]
    readonly notes?: Readonly<Record<string, string>>
    readonly tools?: readonly string[]
    readonly guests?: Readonly<Record<string, readonly string[]>>
  } = {},
) {
  const source: CourseSource = {
    activity,
    blocks: chosen,
    ...(more.numbers ? { numbers: more.numbers } : {}),
    ...(more.tools ? { tools: more.tools } : {}),
    ...(more.guests ? { guests: more.guests } : {}),
  }
  const all = new Set(chosen)
  const ownOf = (level: Level) => [
    ...new Set(
      combos[level]
        .map((combo) => combo.split('+'))
        .filter((combo) => fitsSource(source, combo, all))
        .map((combo) => combo.filter((id) => all.has(id)).join('+')),
    ),
  ]
  const own = Object.fromEntries(LEVELS.map((level) => [level, ownOf(level)])) as Record<Level, string[]>
  const notes = more.notes ?? {}
  const offered = blocks.filter((block) => chosen.includes(block.id)).map((block) => (notes[block.id] ? { ...block, note: notes[block.id] } : block))
  return { parts: blockParts(offered, own), blockCombos: splitCombos(own), source }
}

// „Terme umformen“ geteilt (M14 Schritt 5a, docs/PLAN-M14.md „Was wohin kommt“): Bausteine je Thema. Die Bruchrechnung ist
// Handwerkszeug für Potenzen und Wurzeln, beides für Logarithmen (eine Aufgabe gehört zum Thema ihres spätesten Stoffs). Bis M14-5b
// stehen Winkel- und Hyperbelfunktionen, Grenzwerte und Differenzenquotienten als Gäste in der Bruchrechnung: Sie gehören zu späteren
// Themen, deshalb sind für sie auch Brüche mit Wurzeln und mit e und ln Handwerkszeug.
const TERM_TOPICS = {
  fractions: ['zahlenbrueche', 'produkte', 'ausklammern', 'zerlegen', 'doppelbrueche', 'dritte', 'winkel', 'hyperbel', 'partialbruch', 'diffquot', 'grenzwert', 'teleskop', 'komplex'],
  powersRoots: [POWER_BLOCK_ID, ROOT_BLOCK_ID, 'wurzeln'],
  logarithms: [LOG_BLOCK_ID, 'expln'],
}
const TERM_GUESTS: Readonly<Record<string, readonly string[]>> = Object.fromEntries(['winkel', 'hyperbel', 'diffquot', 'grenzwert'].map((id) => [id, ['wurzeln', 'expln']]))
// Stoff der Bruchrechnung als Handwerkszeug späterer Themen: ohne die Gäste und ohne die Vorlagen aus späteren Kapiteln
const FRACTION_TOOLS: readonly string[] = ['zahlenbrueche', 'produkte', 'ausklammern', 'zerlegen', 'doppelbrueche', 'dritte']

export const SUBJECTS: readonly Subject[] = [
  {
    id: 'mathe',
    title: 'Mathematik MB1',
    description: 'Algebra, Funktionen, Grenzwerte, Differentialrechnung, lineare Algebra und analytische Geometrie',
    icon: 'derivative',
    tone: 'blue',
    // seit M14 Schritt 1 nach Gebieten wie im Lehrbuch (bis dahin seit M6 Schritt 3 die Tätigkeiten direkt auf der Seite des Fachs)
    outline: true,
    soon: ['Themen mischen'],
    // seit M14 Schritt 3 für Klausuraufgaben über zwei Themen (Aufgabe 7), Kachel „Themen mischen“ erst mit M14-6
    mix: true,
    mixHidden: true,
    examBlocks: {
      minutes: 90,
      points: 100,
      of: 16,
      blocks: [
        // Aufgabe 1: Bausteine seit M13 Schritt 6a-1 in der Tätigkeit „Funktion untersuchen“, seit M14 Schritt 3 im Thema „Polynome
        // und gebrochen-rationale Funktionen“
        { task: 1, title: 'Gebrochen-rationale Funktion untersuchen', count: 16, points: [8, 12], tone: 'fuchsia', icon: 'curve', practice: { course: RATIONAL, parts: ['gebrochen', 'luecken', 'nullstellen', 'vorzeichen', 'asymptoten'] }, where: 'Polynome und gebrochen-rationale Funktionen', ready: true },
        { task: 2, title: 'Funktion aus einem Graphen ablesen', count: 13, points: [3, 5], tone: 'pink', icon: 'oscillation', practice: null, topics: [{ course: TRIG, parts: ['ablesen', 'arkustangens'] }, { course: EXP_LOG, parts: ['exponential'] }], where: 'Trigonometrische, Arkus- und Hyperbelfunktionen sowie Exponential- und Logarithmusfunktionen', ready: true },
        { task: 3, title: 'Umkehrfunktion mit Definitions- und Wertebereich', count: 8, points: [4, 12], tone: 'pink', icon: 'inverse', practice: { course: FUNCTIONS, parts: ['umkehr', 'bereiche'] }, where: 'Umkehrfunktionen', ready: true },
        // „Bausteine üben“: die Bausteine der Klausur (ohne Hyperbelfunktionen, logarithmisch, implizit, zweite Ableitung)
        { task: 4, title: 'Drei verschachtelte Ableitungen', count: 16, points: [5, 11], tone: 'violet', icon: 'slope', practice: { course: DERIVATIVES, parts: ['potenzen', 'exp', 'log', 'winkel', 'arkus', 'produkt', 'quotient', 'kette'] }, where: 'Ableiten', ready: true },
        { task: 5, title: 'Tangenten', count: 15, points: [2, 9], tone: 'violet', icon: 'slope', practice: { course: TANGENTS, parts: ['polynome', 'gebrochen', 'efunktion', 'tangenten'] }, where: 'Tangenten und Linearisierung', ready: true },
        // Aufgabe 6: Bausteine seit M13 Schritt 8a-1 in der Tätigkeit „Funktion untersuchen“, seit M14 Schritt 3 im Thema „Kurvendiskussion“
        { task: 6, title: 'Kurvendiskussion mit e oder ln', count: 16, points: [11, 16], tone: 'violet', icon: 'derivative', practice: { course: CURVE, parts: ['efunktion', 'lnfunktion', 'luecken', 'nullstellen', 'asymptoten', 'monotonie', 'kruemmung', 'wertemenge', 'skizze'] }, where: 'Kurvendiskussion', ready: true },
        // Aufgabe 7 seit M14 Schritt 3 über zwei Themen (erst einsetzen und kürzen, dann L’Hospital): „Bausteine üben“ mischt sie wie in
        // Werkstoffkunde (topics, Stufe 4)
        { task: 7, title: 'Grenzwert mit L’Hospital', count: 15, points: [3, 7], tone: 'sky', icon: 'limit', practice: null, topics: [{ course: LIMITS, parts: ['kuerzen'] }, { course: HOSPITAL, parts: ['hospital', 'umformen'] }], where: 'Grenzwerte von Funktionen und Regel von L’Hospital', ready: true },
        { task: 8, title: 'Inverse einer 3×3-Matrix', count: 16, points: [5, 7], tone: 'rose', icon: 'matrices', practice: { course: MATRICES, parts: ['inverse'] }, where: 'Matrizen, Inverse Matrix', ready: true },
        { task: 9, title: 'Vektoren mit Parameter', count: 15, points: [9, 12], tone: 'cyan', icon: 'vectors', practice: { course: VECTORS, parts: ['skalar', 'projektion', 'kreuz', 'spat'] }, where: 'Vektorrechnung', ready: true },
        { task: 10, title: 'Lineares Gleichungssystem mit Parameter', count: 15, points: [7, 13], tone: 'rose', icon: 'matrices', practice: { course: SYSTEMS, parts: ['gauss', 'cramer', 'lgsparam'] }, where: 'Lineare Gleichungssysteme', ready: true },
        { task: 11, title: 'Geraden und Ebenen', count: 14, points: [5, 12], tone: 'emerald', icon: 'lines', practice: { course: LINES, parts: [] }, where: 'Geraden und Ebenen', ready: true },
        { task: 12, title: 'Matrizen: definierte Ausdrücke und Matrizengleichung', count: 16, points: [5, 12], tone: 'rose', icon: 'matrices', practice: { course: MATRICES, parts: ['matrix', 'inverse', 'matgleichung'] }, where: 'Matrizen', ready: true },
        { task: 13, title: 'Determinante mit Parameter', count: 16, points: [5, 8], tone: 'rose', icon: 'matrices', practice: { course: DETERMINANTS, parts: ['determinante'] }, where: 'Determinanten', ready: true },
      ],
      mocks: [
        // seit M13 Schritt 9: „Graph ablesen“ und „Umkehrfunktion“ kommen so oft wie in den Altklausuren (count von of)
        { key: 'mathe-ganz', label: 'Ganze Klausur', minutes: 90, points: 100, blocks: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13], optional: [2, 3] },
        { key: 'mathe-la', label: 'Nur lineare Algebra', minutes: 45, points: 50, blocks: [8, 9, 10, 11, 12, 13], scope: 'linearen Algebra' },
        { key: 'mathe-an', label: 'Nur Analysis', minutes: 45, points: 50, blocks: [1, 2, 3, 4, 5, 6, 7], scope: 'Analysis' },
      ],
      mockNote:
        'Die ganze Probeklausur ist wie die echte: 90 Minuten, 100 Punkte, alle Bausteine. Die Teil-Probeklausuren üben je eine Hälfte in 45 Minuten.',
    },
    // Gebiete und Themen in der Reihenfolge von Skript und Lehrbuch (M14, docs/PLAN-M14.md „Was wohin kommt“). Seit Schritt 1
    // stehen die neun Tätigkeiten als Themen in ihren Gebieten, die übrigen Themen der Gliederung blass mit „kommt noch“ (mathSoon);
    // die Schritte 2 bis 5b teilen die Tätigkeiten auf diese Themen auf.
    areas: [
      {
        // neues Gebiet (M14 Schritt 1); die Id `grundlagen` gehört seit M13 Schritt 5c-1 zur Algebra
        id: 'mathe-grundlagen',
        title: 'Grundlagen',
        description: 'Mengen und Zahlenbereiche, Summen- und Produktzeichen, Trigonometrie',
        icon: 'sets',
        tone: 'indigo',
        courses: [
          mathSoon('mengen', 'Mengen und Zahlenbereiche', 'Mengen, Zahlenbereiche und Intervalle', 'sets'),
          mathSoon('summen', 'Summen- und Produktzeichen, Fakultät', 'Summen und Produkte mit Laufindex, Index verschieben, Fakultät', 'sets', 'Teleskopsummen bis dahin in Bruchrechnung, Stufe 5'),
          mathSoon('trigonometrie', 'Trigonometrie', 'Grad und Bogenmaß, Winkel im rechtwinkligen Dreieck, Einheitskreis', 'oscillation'),
        ],
      },
      {
        // Gebiet „Algebra“ (Name seit M13 Schritt 5c-1 wie in Skript und Lehrbuch, vorher „Grundlagen“; die Id bleibt)
        id: 'grundlagen',
        title: 'Algebra',
        description: 'Bruchrechnung, Potenzen und Wurzeln, Logarithmen, Termumformungen, Gleichungen, Ungleichungen und Beträge, komplexe Zahlen',
        icon: 'basics',
        tone: 'orange',
        examNote: 'Algebra hat keine eigene Klausuraufgabe, steckt aber in jeder: Kürzen, Umformen und Gleichungen lösen braucht jede der 13.',
        courses: [
          {
            id: FRACTIONS,
            // bis M14 Schritt 5a die Tätigkeit „Terme umformen“ (M6, bis M13 Schritt 5c-1 „Vereinfachen“; die Id bleibt), seither das Thema
            // Bruchrechnung; die Engine von „Terme umformen“ baut die Aufgaben aller drei Themen daraus (Bausteine je Thema: TERM_TOPICS)
            title: 'Bruchrechnung',
            description: 'Zahlenbrüche, Bruchterme mit Produkten und Summen, zerlegen, Doppelbrüche; in Stufe 5 auch Partialbrüche, Teleskopsummen, komplexe Zahlen, Grenzwerte, Differenzenquotienten, Winkel- und Hyperbelfunktionen',
            icon: 'fraction',
            cards: 'brueche',
            levels: fractionLevels,
            free: true,
            focus: true,
            ...fromSource(FRACTIONS, FRACTION_BLOCKS, TERM_COMBOS, TERM_TOPICS.fractions, { guests: TERM_GUESTS }),
            plainNumbers: true,
          },
          {
            // M14 Schritt 5a: aus „Terme umformen“ die Potenz- und Wurzelgesetze (eigene Engines, Nummern mit Baustein wie
            // „potenzgesetze.2-4711“) und die Brüche mit Wurzeln (Stufe 5, Bruch-Engine); die Bruchrechnung ist Handwerkszeug
            id: POWERS_ROOTS,
            title: 'Potenzen und Wurzeln',
            description: 'Potenzgesetze, Wurzelgesetze, Wurzeln als Potenzen, Nenner rational machen, Summen mit Wurzeln; in Stufe 5 Brüche mit Wurzeln',
            icon: 'powers',
            cards: 'brueche',
            levels: powerRootLevels,
            free: true,
            focus: true,
            ...fromSource(FRACTIONS, FRACTION_BLOCKS, TERM_COMBOS, TERM_TOPICS.powersRoots, { tools: FRACTION_TOOLS }),
            plainNumbers: true,
            numberBlocks: [POWER_BLOCK_ID, ROOT_BLOCK_ID],
          },
          {
            // M14 Schritt 5a: aus „Terme umformen“ die Logarithmengesetze (eigene Engine, „logarithmengesetze.2-4711“) und die Brüche mit
            // e und ln (ab Stufe 4, Bruch-Engine); Bruchrechnung, Potenzen und Wurzeln sind Handwerkszeug
            id: LOGARITHMS,
            title: 'Logarithmen',
            description: 'Logarithmengesetze: Werte, zerlegen, zusammenfassen, Basiswechsel, abschätzen; ab Stufe 4 Brüche mit e und ln',
            icon: 'powers',
            cards: 'brueche',
            levels: logLevels,
            free: true,
            focus: true,
            ...fromSource(FRACTIONS, FRACTION_BLOCKS, TERM_COMBOS, TERM_TOPICS.logarithms, { tools: [...FRACTION_TOOLS, ...TERM_TOPICS.powersRoots] }),
            plainNumbers: true,
            numberBlocks: [LOG_BLOCK_ID],
          },
          mathSoon('termumformungen', 'Termumformungen', 'Ausmultiplizieren, binomische Formeln, Faktorisieren, Polynomdivision, Partialbruchzerlegung', 'basics', 'Partialbrüche bis dahin in Bruchrechnung, Stufe 5'),
          {
            id: REARRANGE,
            // bis M13 Schritt 5c-1 „Gleichungen umstellen“, bis M14 Schritt 5a „Gleichungen lösen“ (die Id bleibt); Bausteine seither nach
            // der Art der Gleichung
            title: 'Gleichungen',
            description: 'Nach der Variable auflösen und Formeln umstellen: lineare, Bruch-, Wurzel-, Potenz-, Exponential-, Logarithmus- und quadratische Gleichungen bis quer durch die Mathematik',
            icon: 'rearrange',
            tone: 'blue',
            cards: 'umstellen',
            levels: rearrangeLevels,
            free: true,
            focus: true,
            parts: blockParts(REARRANGE_BLOCKS, REARRANGE_PLAYABLE_COMBOS),
            blockCombos: splitCombos(REARRANGE_PLAYABLE_COMBOS),
          },
          mathSoon('ungleichungen', 'Ungleichungen und Beträge', 'Lineare und quadratische Ungleichungen, Bruchungleichungen, Beträge mit Fallunterscheidung', 'rearrange', 'Ungleichungen für Definitionsbereiche bis dahin in Grundbegriffe'),
          mathSoon('komplexe-zahlen', 'Komplexe Zahlen', 'Normalform und Polarform, rechnen, Betrag und Winkel, Gleichungen', 'basics', 'Erste Aufgaben bis dahin in Bruchrechnung und Gleichungen, Stufe 5'),
        ],
      },
      {
        // Gebiet „Funktionen“ (M13 Schritt 5a-1); die Id unterscheidet sich von der Tätigkeit
        id: 'funktionen-graphen',
        title: 'Funktionen',
        description: 'Grundbegriffe, Umkehrfunktionen, Polynome und gebrochen-rationale Funktionen, Exponential- und Logarithmusfunktionen, trigonometrische Funktionen',
        icon: 'inverse',
        tone: 'pink',
        // Aufgabe 1 seit M14 Schritt 3 im Thema „Polynome und gebrochen-rationale Funktionen“ (vorher in „Funktion untersuchen“)
        examTasks: [1, 2, 3],
        courses: [
          {
            // M14 Schritt 4: aus der Tätigkeit „Funktionen“ der Baustein „Definitionsbereich und Wertemenge“ (auch in
            // „Umkehrfunktionen“)
            id: BASICS,
            title: 'Grundbegriffe',
            description: 'Definitionsbereich und Wertemenge Schritt für Schritt: Bedingungen aufschreiben, Ungleichungen lösen, schneiden, Werte an den Rändern',
            icon: 'inverse',
            tone: 'pink',
            cards: 'funktionen',
            levels: basicsLevels,
            free: false,
            focus: false,
            later: 'Monotonie, Symmetrie, Verkettung, Verschieben und Strecken',
            ...fromSource(FUNCTIONS, FUNCTION_BLOCKS, FUNCTION_PLAYABLE_COMBOS, ['bereiche']),
          },
          {
            // bis M14 Schritt 4 die Tätigkeit „Funktionen“ (Id bleibt, Fortschritt und Adressen auch); Graph ablesen steht seitdem
            // in „Exponential- und Logarithmusfunktionen“ und „Trigonometrische, Arkus- und Hyperbelfunktionen“
            id: FUNCTIONS,
            title: 'Umkehrfunktionen',
            description: 'Umkehrfunktionen Schritt für Schritt: Definitionsbereich, Monotonie, Wertemenge, nach x auflösen, x und y tauschen; dazu Definitionsbereich und Wertemenge allein',
            icon: 'inverse',
            tone: 'pink',
            cards: 'funktionen',
            levels: inverseLevels,
            free: true,
            focus: false,
            ...fromSource(FUNCTIONS, FUNCTION_BLOCKS, FUNCTION_PLAYABLE_COMBOS, ['umkehr', 'bereiche']),
          },
          {
            // M14 Schritt 3: aus „Funktion untersuchen“ die gebrochen-rationalen Funktionen mit ihren Fragen (Nummern beginnen mit
            // der ersten Frage, „luecken.3-4711“)
            id: RATIONAL,
            title: 'Polynome und gebrochen-rationale Funktionen',
            description: 'Gebrochen-rationale Funktionen Schritt für Schritt: Zähler und Nenner zerlegen, Definitionsbereich, kürzen, hebbare Lücken und Pole mit Ordnung, Nullstellen mit Ordnung, Vorzeichenschema, Asymptoten mit Polynomdivision, Skizze',
            icon: 'curve',
            tone: 'fuchsia',
            // Lernkarten bis M14-7 im gemeinsamen Ordner „Funktion untersuchen“
            cards: 'untersuchen',
            levels: rationalLevels,
            free: false,
            focus: false,
            onlyInGroup: true,
            later: 'Polynome allein: Horner-Schema und Linearfaktoren',
            ...fromSource(CURVE, CURVE_BLOCKS, CURVE_PLAYABLE_COMBOS, ['gebrochen', 'luecken', 'nullstellen', 'vorzeichen', 'asymptoten', 'skizze'], {
              numbers: ['luecken', 'nullstellen', 'vorzeichen', 'asymptoten', 'skizze'],
              notes: {
                luecken: 'Definitionsbereich aus dem ungekürzten Bruch, hebbare Lücke oder Pol mit Ordnung, Wert an einer hebbaren Lücke',
                nullstellen: 'aus dem gekürzten Zähler, nur Stellen aus dem Definitionsbereich, Ordnung als Hochzahl des Faktors',
                asymptoten: 'senkrecht an den Polen, waagrecht oder schräg mit Polynomdivision, Annäherung von oben oder unten',
                skizze: 'passenden Graphen aus vier Skizzen wählen: Pole, Nullstellen mit Ordnung, Asymptote und Vorzeichen zusammen',
              },
            }),
          },
          {
            // M14 Schritt 4: aus der Tätigkeit „Funktionen“ der Baustein „Exponentialfunktion ablesen“ (Klausuraufgabe 2)
            id: EXP_LOG,
            title: 'Exponential- und Logarithmusfunktionen',
            description: 'Exponentialfunktion am Graphen ablesen: Asymptote, Wert bei x = 0, Verdopplung oder Halbierung, Umrechnen in die e-Funktion',
            icon: 'inverse',
            tone: 'pink',
            cards: 'funktionen',
            levels: expLogLevels,
            free: true,
            focus: false,
            later: 'weitere Aufgaben zur e- und ln-Funktion',
            ...fromSource(FUNCTIONS, FUNCTION_BLOCKS, FUNCTION_PLAYABLE_COMBOS, ['exponential']),
          },
          {
            // M14 Schritt 4: aus der Tätigkeit „Funktionen“ die Bausteine „Schwingungen ablesen“ und „Arkustangens ablesen“
            // (Klausuraufgabe 2)
            id: TRIG,
            title: 'Trigonometrische, Arkus- und Hyperbelfunktionen',
            description: 'Schwingungen und Arkustangens am Graphen ablesen: Ruhelage, Amplitude, Periode, Kreisfrequenz, Phase, Asymptoten',
            icon: 'oscillation',
            tone: 'pink',
            cards: 'funktionen',
            levels: trigLevels,
            free: true,
            focus: false,
            later: 'Terme und Gleichungen mit Winkel- und Hyperbelfunktionen (bis dahin in Bruchrechnung und Gleichungen)',
            ...fromSource(FUNCTIONS, FUNCTION_BLOCKS, FUNCTION_PLAYABLE_COMBOS, ['ablesen', 'arkustangens']),
          },
        ],
      },
      {
        // neues Gebiet (M14 Schritt 1, Lehrbuch Kapitel 5): die Tätigkeit „Grenzwerte“ zieht aus der Differentialrechnung hierher
        id: 'grenzwerte-stetigkeit',
        title: 'Grenzwerte und Stetigkeit',
        description: 'Grenzwerte von Funktionen, einseitige Grenzwerte und Pole, Stetigkeit',
        icon: 'limit',
        tone: 'sky',
        // Aufgabe 7: erst einsetzen und kürzen, dann L’Hospital (steht auch in der Differentialrechnung)
        examTasks: [7],
        courses: [
          // M14 Schritt 3: Die Tätigkeit „Grenzwerte“ ist geteilt in Grenzwerte von Funktionen (behält Id, Fortschritt und Auswahl),
          // Einseitige Grenzwerte und Pole und die Regel von L’Hospital (Differentialrechnung); alle rechnen mit ihrem Rechenteil
          {
            id: LIMITS,
            title: 'Grenzwerte von Funktionen',
            description: 'Erst einsetzen und die Art bestimmen, Polynome zerlegen und kürzen, mit dem Gegenstück erweitern, Parameter so wählen, dass der Grenzwert existiert',
            icon: 'limit',
            tone: 'sky',
            cards: 'grenzwerte',
            levels: limitLevels,
            free: true,
            focus: false,
            ...fromSource(LIMITS, LIMIT_BLOCKS, LIMIT_PLAYABLE_COMBOS, ['kuerzen']),
          },
          {
            id: ONE_SIDED,
            title: 'Einseitige Grenzwerte und Pole',
            description: 'Grenzwerte von links und von rechts an Polstellen: Vorzeichen von Zähler und Nenner, e-Funktion und Arkustangens an einer Polstelle, existiert oder nicht',
            icon: 'limit',
            tone: 'sky',
            // Lernkarten bis M14-7 im gemeinsamen Ordner „Grenzwerte“
            cards: 'grenzwerte',
            levels: oneSidedLevels,
            free: true,
            focus: false,
            ...fromSource(LIMITS, LIMIT_BLOCKS, LIMIT_PLAYABLE_COMBOS, ['einseitig']),
          },
          mathSoon('stetigkeit', 'Stetigkeit', 'Stetigkeit stückweise definierter Funktionen; später Folgen und Reihen', 'limit'),
        ],
      },
      {
        id: 'differentialrechnung',
        title: 'Differentialrechnung',
        description: 'Ableitungsregeln, Regel von L’Hospital, Tangenten und Linearisierung, Kurvendiskussion',
        icon: 'derivative',
        tone: 'blue',
        examTasks: [4, 5, 6, 7],
        courses: [
          {
            id: DERIVATIVES,
            title: 'Ableiten',
            description: 'Funktionen und Regeln ankreuzen: von Potenzen bis zu Hyperbelfunktionen, Produkt-, Quotienten- und Kettenregel, logarithmisch und implizit ableiten, zweite Ableitung',
            icon: 'slope',
            tone: 'violet',
            cards: 'ableitungen',
            levels: derivativeLevels,
            free: true,
            focus: true,
            parts: blockParts(DERIVATIVE_BLOCKS, DERIVATIVE_PLAYABLE_COMBOS),
            blockCombos: splitCombos(DERIVATIVE_PLAYABLE_COMBOS),
            onlyInGroup: true,
          },
          {
            // M14 Schritt 3: aus der Tätigkeit „Grenzwerte“ die Bausteine „L’Hospital“ und „Produkte, Differenzen, Potenzen“
            id: HOSPITAL,
            title: 'Regel von L’Hospital',
            description: 'Zähler und Nenner getrennt ableiten, auch mehrmals und mit Parameter; null mal unendlich, unendlich minus unendlich und eins hoch unendlich umformen',
            icon: 'limit',
            tone: 'sky',
            cards: 'grenzwerte',
            levels: hospitalLevels,
            free: true,
            focus: false,
            ...fromSource(LIMITS, LIMIT_BLOCKS, LIMIT_PLAYABLE_COMBOS, ['hospital', 'umformen']),
          },
          {
            // M14 Schritt 3: aus „Funktion untersuchen“ die Tangenten (Nummern „tangenten.3-4711“) mit ihren drei Arten von Funktionen
            id: TANGENTS,
            title: 'Tangenten und Linearisierung',
            description: 'Tangenten an Polynome, Brüche und e-Funktionen: an einer Stelle, waagrecht mit Hoch-, Tief- und Sattelpunkten, durch einen Punkt, mit Parameter, parallel zu einer Geraden',
            icon: 'curve',
            tone: 'fuchsia',
            cards: 'untersuchen',
            levels: tangentLevels,
            free: false,
            focus: false,
            onlyInGroup: true,
            later: 'Linearisierung',
            ...fromSource(CURVE, CURVE_BLOCKS, CURVE_PLAYABLE_COMBOS, ['gebrochen', 'polynome', 'efunktion', 'tangenten'], {
              numbers: ['tangenten'],
              notes: {
                gebrochen: 'Zähler und Nenner sind Polynome: Ableitung mit der Quotientenregel',
                polynome: 'ganzrationale Funktionen bis zum fünften Grad: Potenzregel, Nullstellen der Ableitung durch Ausklammern und Zerlegen',
                efunktion: 'Produkt- und Kettenregel mit e hoch kx, ab Stufe 4 auch mal Sinus oder Kosinus; e hoch etwas ist nie 0',
              },
            }),
          },
          {
            // Tätigkeit „Funktion untersuchen“ (M13 Schritt 6a-1), seit M14 Schritt 3 geteilt: hier bleibt die Kurvendiskussion mit e
            // und ln (Nummern „diskussion.3-4711“, M13 Schritt 8) mit Id, Fortschritt und Auswahl; nur geführt
            id: CURVE,
            title: 'Kurvendiskussion',
            description: 'Funktionen mit e und ln Schritt für Schritt: Definitionsbereich, Nullstellen, Randverhalten, Monotonie und Extrema, Krümmung und Wendepunkte, Wertemenge, Skizze',
            icon: 'curve',
            tone: 'fuchsia',
            cards: 'untersuchen',
            levels: curveLevels,
            free: false,
            focus: false,
            onlyInGroup: true,
            ...fromSource(CURVE, CURVE_BLOCKS, CURVE_PLAYABLE_COMBOS, ['efunktion', 'lnfunktion', 'luecken', 'nullstellen', 'asymptoten', 'monotonie', 'kruemmung', 'wertemenge', 'skizze'], {
              numbers: ['diskussion'],
              notes: {
                efunktion: 'Polynom mal e hoch kx, e hoch quadratisch, e hoch kx durch (e hoch kx + 1)²: Produkt-, Quotienten- und Kettenregel, e hoch etwas ist nie 0',
                luecken: 'Definitionsbereich: ln nur für positive Zahlen, Nenner nicht 0; kommt mit den Nullstellen zusammen',
                nullstellen: 'Faktoren einzeln null setzen; e hoch etwas ist nie 0, ln x = c heißt x = e hoch c',
                asymptoten: 'Grenzwerte an den Rändern des Definitionsbereichs mit Begründung (e-Funktion vor Potenz vor ln), waagrechte und senkrechte Asymptoten',
                monotonie: 'Ableitung ausrechnen oder nachweisen, f′(x) = 0 lösen, Vorzeichen von f′: steigend, fallend, Hoch- und Tiefpunkte mit Höhe',
                kruemmung: 'zweite Ableitung ausrechnen oder nachweisen, f″(x) = 0 lösen, Vorzeichen von f″: links- oder rechtsgekrümmt, Wendepunkte mit Höhe',
                wertemenge: 'Hoch- und Tiefpunkte mit den Grenzwerten an den Rändern vergleichen: globales Maximum und Minimum, Wertemenge mit eckiger Klammer an angenommenen Werten und runder an Grenzwerten',
                skizze: 'passenden Graphen aus vier Skizzen wählen: Nullstellen, Hoch- und Tiefpunkte und die Ränder',
              },
            }),
          },
        ],
      },
      {
        // kein Stoff der Klausur MB1; steht an seinem Platz zwischen Differentialrechnung und linearer Algebra (M14 Schritt 1)
        id: 'integralrechnung',
        title: 'Integralrechnung',
        description: 'Stammfunktionen und Integrationsregeln, bestimmte Integrale und Flächen',
        icon: 'integral',
        tone: 'violet',
        courses: [
          mathSoon('stammfunktionen', 'Stammfunktionen und Integrationsregeln', 'Stammfunktionen, partielle Integration, Substitution', 'integral'),
          mathSoon('integrale', 'Bestimmte Integrale und Flächen', 'Hauptsatz, Flächen zwischen Kurven', 'integral'),
        ],
      },
      {
        // bis M13 Schritt 5c-1 „Vektoren und Matrizen“ (die Id bleibt)
        id: 'lineare-algebra',
        title: 'Lineare Algebra und analytische Geometrie',
        description: 'Vektorrechnung, Geraden und Ebenen, Matrizen, Determinanten, lineare Gleichungssysteme',
        icon: 'vectors',
        tone: 'cyan',
        examTasks: [8, 9, 10, 11, 12, 13],
        courses: [
          {
            // bis M14 Schritt 2 „Vektoren“ (die Id bleibt)
            id: VECTORS,
            title: 'Vektorrechnung',
            description: 'Mit Pfeilen rechnen, Längen, Skalarprodukt und Winkel, Projektion und Zerlegung, Kräfte, Kreuzprodukt und Fläche, Spatprodukt und Volumen, Linearkombination und Basis, mit Bildern zum Abspielen und Drehen',
            icon: 'vectors',
            tone: 'cyan',
            cards: 'vektoren',
            levels: vectorLevels,
            free: true,
            focus: false,
            parts: blockParts(VECTOR_BLOCKS, VECTOR_PLAYABLE_COMBOS),
            blockCombos: splitCombos(VECTOR_PLAYABLE_COMBOS),
          },
          {
            id: LINES,
            title: 'Geraden und Ebenen',
            description: 'Parameter-, Normalen- und Koordinatenform, Hessesche Normalform, Punktprobe, Spurpunkte, Lage mit Schnittpunkt, Durchstoßpunkt und Schnittgerade, Abstände und Schnittwinkel, mit Bildern zum Abspielen und Drehen',
            icon: 'lines',
            tone: 'emerald',
            cards: 'geraden',
            levels: lineLevels,
            free: true,
            focus: false,
            parts: blockParts(LINE_BLOCKS, LINE_PLAYABLE_COMBOS),
            blockCombos: splitCombos(LINE_PLAYABLE_COMBOS),
          },
          // M14 Schritt 2: Die Tätigkeit „Matrizen und Gleichungssysteme“ ist geteilt in Matrizen (behält Id, Fortschritt und Auswahl),
          // Determinanten und Lineare Gleichungssysteme; alle drei rechnen mit ihrem Rechenteil (source)
          {
            id: MATRICES,
            title: 'Matrizen',
            description: 'Format, Summe und Vielfache, Transponierte, Produkt mit Falk-Schema, Matrix mal Vektor mit Bild, welcher Ausdruck ist definiert, Inverse mit Formel und Gauß-Jordan, Matrizengleichungen nach X auflösen',
            icon: 'matrices',
            tone: 'rose',
            cards: 'matrizen',
            levels: matrixLevels,
            free: true,
            focus: false,
            ...fromSource(MATRICES, MATRIX_BLOCKS, MATRIX_PLAYABLE_COMBOS, ['matrix', 'inverse', 'matgleichung']),
          },
          {
            id: DETERMINANTS,
            title: 'Determinanten',
            description: 'Determinanten 2 × 2 und mit Sarrus, Fläche und Volumen, Entwickeln mit dem Schachbrett, Umformungen und Regeln, mit Parameter',
            icon: 'matrices',
            tone: 'rose',
            // Lernkarten bis M14-7 im gemeinsamen Ordner „Matrizen und Gleichungssysteme“
            cards: 'matrizen',
            levels: determinantLevels,
            free: true,
            focus: false,
            ...fromSource(MATRICES, MATRIX_BLOCKS, MATRIX_PLAYABLE_COMBOS, ['determinante']),
          },
          {
            id: SYSTEMS,
            title: 'Lineare Gleichungssysteme',
            description: 'Gauß-Verfahren mit Lösung als Vektor, Einsetzen, Gleichsetzen und Addieren, Cramersche Regel, Gleichungssysteme mit Parameter und Rang, mit Bildern der Geraden und Ebenen',
            icon: 'matrices',
            tone: 'rose',
            cards: 'matrizen',
            levels: systemLevels,
            free: true,
            focus: false,
            ...fromSource(MATRICES, MATRIX_BLOCKS, MATRIX_PLAYABLE_COMBOS, ['gauss', 'einsetzen', 'cramer', 'lgsparam']),
          },
        ],
      },
    ],
  },
  {
    id: 'chemie',
    title: 'Chemie 1',
    description: 'Atombau, Periodensystem, Bindung, Stöchiometrie, Gleichgewicht und Energie',
    icon: 'atom',
    tone: 'indigo',
    levelNames: ['Grundlagen', 'Vertiefung', 'Klausurniveau'],
    mix: true,
    mock: { minutes: 45, points: 50, tasks: 5, part: 1 },
    areas: [
      {
        id: 'chem-materie',
        title: 'Aufbau der Materie',
        description: 'Atome, Isotope, Atommodelle und Elektronen',
        icon: 'atom',
        tone: 'indigo',
        exam: { task: 1, points: 8 },
        courses: [
          {
            id: ATOMBAU,
            title: 'Atombau',
            description: 'Stoffe, Elementarteilchen, Kernsymbol, Isotope, Ionen, Atommodelle und Licht',
            icon: 'nucleus',
            cards: 'chem-atombau',
            levels: atombauLevels,
            free: true,
            focus: true,
            parts: atombauParts,
          },
          {
            id: ELEKTRONEN,
            title: 'Elektronen',
            description: 'Quantenzahlen, Orbitale, Pauli und Hund, Elektronenkonfiguration und Valenzelektronen',
            icon: 'orbitals',
            cards: 'chem-elektronen',
            levels: elektronenLevels,
            free: false,
            focus: true,
            parts: elektronenParts,
          },
        ],
      },
      {
        id: 'chem-periodensystem',
        title: 'Periodensystem',
        description: 'Aufbau, Gruppen, Perioden und Trends',
        icon: 'periodic',
        tone: 'sky',
        exam: { task: 2, points: 6 },
        courses: [
          {
            id: PSE,
            title: 'Aufbau des Periodensystems',
            description: 'Perioden, Gruppen, Blöcke, Metalle und Nichtmetalle, Edelgasregel, Ionenladung und Ionisierungsenergie',
            icon: 'periodic',
            cards: 'chem-pse',
            levels: pseLevels,
            free: false,
            focus: true,
            parts: pseParts,
          },
          {
            id: TRENDS,
            title: 'Trends im Periodensystem',
            description: 'Atomradius, Ionisierungsenergie, Elektronegativität, Elektronenaffinität, Metallcharakter und Ionenradien',
            icon: 'periodic',
            cards: 'chem-trends',
            levels: trendsLevels,
            free: false,
            focus: true,
            parts: trendsParts,
          },
        ],
      },
      {
        id: 'chem-bindung',
        title: 'Chemische Bindung',
        description: 'Ionen, Moleküle, Metalle und zwischenmolekulare Kräfte',
        icon: 'bond',
        tone: 'violet',
        exam: { task: 3, points: 12 },
        courses: [
          {
            id: IONEN,
            title: 'Ionenbindung und Salze',
            description: 'Formeln und Namen von Salzen, Ionengitter und ihre Eigenschaften',
            icon: 'bond',
            cards: 'chem-ionen',
            levels: ionenLevels,
            free: true,
            focus: true,
            parts: ionenParts,
          },
          {
            id: MOLEKUELE,
            title: 'Moleküle',
            description: 'Lewis-Formel, räumlicher Bau, Polarität und Namen',
            icon: 'bond',
            cards: 'chem-molekuele',
            levels: molekueleLevels,
            free: false,
            focus: true,
            parts: molekueleParts,
          },
          {
            id: ZMK,
            title: 'Zwischenmolekulare Kräfte',
            description: 'Van-der-Waals-Kräfte, Dipol-Dipol-Wechselwirkungen und Wasserstoffbrückenbindungen, Siedepunkte und Löslichkeit',
            icon: 'bond',
            cards: 'chem-zmk',
            levels: zmkLevels,
            free: false,
            focus: true,
            parts: zmkParts,
          },
          {
            id: METALLE,
            title: 'Metallbindung und Hybridisierung',
            description: 'Elektronengas, Metallgitter, Bändermodell, Halbleiter, Hybridorbitale und Molekülorbitale',
            icon: 'bond',
            cards: 'chem-metalle',
            levels: metalleLevels,
            free: false,
            focus: true,
            parts: metalleParts,
          },
        ],
      },
      {
        id: 'chem-stoechiometrie',
        title: 'Stöchiometrie',
        description: 'Gleichungen, Stoffmenge, Umsatz und Konzentration',
        icon: 'flask',
        tone: 'orange',
        exam: { task: 4, points: 14 },
        courses: [
          {
            id: GLEICHUNGEN,
            title: 'Reaktionsgleichungen',
            description: 'Aufstellen und ausgleichen, auch Verbrennungen',
            icon: 'flask',
            cards: 'chem-gleichungen',
            levels: gleichungenLevels,
            free: false,
            focus: true,
            parts: gleichungenParts,
          },
          {
            id: STOFFMENGE,
            title: 'Stoffmenge und Umsatz',
            description: 'Molare Masse, Stoffmenge, Teilchenzahl und Umsatzrechnung',
            icon: 'flask',
            cards: 'chem-stoffmenge',
            levels: stoffmengeLevels,
            free: true,
            focus: true,
            parts: stoffmengeParts,
          },
          {
            id: LOESUNGEN,
            title: 'Gase und Lösungen',
            description: 'Gasgesetz, molares Volumen, Konzentration und Anteile',
            icon: 'flask',
            cards: 'chem-loesungen',
            levels: loesungenLevels,
            free: true,
            focus: true,
            parts: loesungenParts,
          },
        ],
      },
      {
        id: 'chem-gleichgewicht',
        title: 'Gleichgewicht und Energie',
        description: 'Massenwirkungsgesetz, Le Chatelier, Enthalpie und Entropie',
        icon: 'equilibrium',
        tone: 'fuchsia',
        exam: { task: 5, points: 10 },
        courses: [
          {
            id: MWG,
            title: 'Chemisches Gleichgewicht',
            description: 'Dynamisches Gleichgewicht, Massenwirkungsgesetz, Le Chatelier, Aktivierungsenergie und Katalysator',
            icon: 'equilibrium',
            cards: 'chem-mwg',
            levels: mwgLevels,
            free: true,
            focus: true,
            parts: mwgParts,
          },
          {
            id: ENERGIE,
            title: 'Energie bei Reaktionen',
            description: 'Exotherm und endotherm, Reaktionsenthalpie, Hauptsätze, Entropie und freie Enthalpie',
            icon: 'equilibrium',
            cards: 'chem-energie',
            levels: energieLevels,
            free: true,
            focus: true,
            parts: energieParts,
          },
        ],
      },
      {
        id: 'chem-saeure-base',
        title: 'Säuren und Basen',
        description: 'Brønsted, pH-Wert, Puffer und Titration',
        icon: 'ph',
        tone: 'pink',
        courses: [
          comingSoon('chem-broensted', 'Säuren und Basen nach Brønsted', 'Protonen abgeben und aufnehmen, korrespondierende Paare', 'ph'),
          comingSoon('chem-ph', 'pH-Wert', 'pH-Wert von Säuren und Basen berechnen', 'ph'),
          comingSoon('chem-puffer', 'Puffer und Titration', 'Pufferlösungen, Neutralisation und Äquivalenzpunkt', 'ph'),
        ],
      },
      {
        id: 'chem-redox',
        title: 'Redox und Elektrochemie',
        description: 'Oxidationszahlen, Redoxreaktionen, Zellen und Elektrolyse',
        icon: 'redox',
        tone: 'blue',
        courses: [
          comingSoon('chem-oxidationszahlen', 'Oxidationszahlen', 'Oxidationszahlen in Teilchen und Reaktionen bestimmen', 'redox'),
          comingSoon('chem-redoxreaktionen', 'Redoxreaktionen', 'Oxidation und Reduktion erkennen, Gleichungen aufstellen', 'redox'),
          comingSoon('chem-elektrochemie', 'Galvanische Zelle und Elektrolyse', 'Standardpotentiale, Zellspannung, Anode und Kathode', 'redox'),
        ],
      },
    ],
  },
  {
    // Werkstoffkunde (M5, docs/PLAN-M5.md): wie Chemie Fach → Gebiete → Themen → Unterthemen → drei Stufen; Gebiete ohne
    // spielbares Thema stehen auf der Seite des Fachs unter „Demnächst“
    id: 'werkstoffkunde',
    title: 'Werkstoffkunde',
    description: 'Werkstoffgruppen, Eigenschaften, Zugversuch und Zustandsdiagramme; bald Prüfung, Gefüge und Stahl',
    icon: 'material',
    tone: 'cyan',
    levelNames: ['Grundlagen', 'Vertiefung', 'Klausurniveau'],
    mix: true,
    // Klausur-Karte und Klausur-Überblick seit Schritt 3c: geschätzter Bauplan aus docs/PLAN-M5.md („Klausurmodus“), es gibt keine
    // Altklausuren; 12 bis 17 kommen mit den Kapiteln 8 bis 14
    examBlocks: {
      minutes: 90,
      points: 100,
      reviewQuestions: true,
      mockNote: 'Die Probeklausur „Kapitel 1 bis 7“ (45 Minuten, 50 Punkte) kommt, sobald ihre Klausuraufgaben da sind, die ganze (90 Minuten, 100 Punkte) mit den Kapiteln 8 bis 14.',
      blocks: [
        // Themen seit Schritt 5a-1; spielbar als Klausuraufgabe erst mit 5c
        {
          task: 1,
          title: 'Werkstoffe einordnen und wählen',
          points: [6, 6],
          tone: 'cyan',
          icon: 'materialTree',
          practice: null,
          topics: [
            { course: WK_GRUPPEN, parts: [] },
            { course: WK_EIGENSCHAFTEN, parts: ['gruppen'] },
          ],
          where: 'Kapitel 1 und 2: Werkstoffgruppen, Eigenschaften',
          ready: false,
        },
        {
          task: 2,
          title: 'Kennwerte rechnen',
          points: [8, 8],
          tone: 'cyan',
          icon: 'materialTree',
          practice: null,
          topics: [{ course: WK_EIGENSCHAFTEN, parts: ['dichte', 'ausdehnung', 'elektrisch', 'waerme'] }],
          where: 'Kapitel 2: Eigenschaften und Kennwerte',
          ready: false,
        },
        { task: 3, title: 'Zugversuch', points: [10, 10], tone: 'cyan', icon: 'materialTree', practice: null, topics: [{ course: WK_ZUG, parts: ['hooke', 'kennwerte', 'proben'] }], where: 'Kapitel 2: Zugversuch', ready: true },
        { task: 4, title: 'Härteprüfung', points: [6, 6], tone: 'orange', icon: 'testing', practice: null, where: 'Kapitel 2: Härteprüfung', ready: false },
        { task: 5, title: 'Kerbschlagbiegeversuch', points: [8, 8], tone: 'orange', icon: 'testing', practice: null, where: 'Kapitel 2: Kerbschlagbiegeversuch', ready: false },
        { task: 6, title: 'Schwingfestigkeit und Prüfplan', points: [6, 6], tone: 'orange', icon: 'testing', practice: null, where: 'Kapitel 2: Schwingfestigkeit, zerstörungsfreie Prüfung', ready: false },
        { task: 7, title: 'Aufbau der Metalle', points: [8, 8], tone: 'violet', icon: 'material', practice: null, where: 'Kapitel 3: Kristallgitter, Gitterfehler, Diffusion', ready: false },
        { task: 8, title: 'Erstarrung und Gussgefüge', points: [6, 6], tone: 'rose', icon: 'phaseDiagram', practice: null, where: 'Kapitel 4: Erstarrung', ready: false },
        {
          task: 9,
          title: 'Zustandsdiagramm',
          points: [12, 12],
          tone: 'rose',
          icon: 'phaseDiagram',
          practice: null,
          topics: [
            { course: WK_ZUSTAND, parts: ['typen', 'felder-linien', 'zustand-konode', 'abkuehlkurven', 'peritektikum'] },
            { course: WK_HEBEL, parts: ['hebel', 'phasen', 'gefuege', 'weg'] },
          ],
          where: 'Kapitel 5: Zustandsdiagramme lesen, Hebelgesetz und Gefüge',
          ready: true,
        },
        { task: 10, title: 'Ver- und Entfestigung', points: [10, 10], tone: 'emerald', icon: 'grains', practice: null, where: 'Kapitel 6: Verfestigung, Glühen und Umformen', ready: false },
        { task: 11, title: 'Stahlherstellung', points: [8, 8], tone: 'blue', icon: 'furnace', practice: null, where: 'Kapitel 7: Stahlherstellung', ready: false },
        { task: 12, title: 'Eisen-Kohlenstoff-Diagramm', points: [0, 0], tone: 'blue', icon: 'furnace', practice: null, where: 'Kapitel 8, sobald das Skript da ist', ready: false },
        { task: 13, title: 'Wärmebehandlung', points: [0, 0], tone: 'blue', icon: 'furnace', practice: null, where: 'Kapitel 9, sobald das Skript da ist', ready: false },
        { task: 14, title: 'Stähle bezeichnen', points: [0, 0], tone: 'blue', icon: 'furnace', practice: null, where: 'Kapitel 10, sobald das Skript da ist', ready: false },
        { task: 15, title: 'Stähle anwenden', points: [0, 0], tone: 'blue', icon: 'furnace', practice: null, where: 'Kapitel 11, sobald das Skript da ist', ready: false },
        { task: 16, title: 'Gusseisen und Nichteisenmetalle', points: [0, 0], tone: 'sky', icon: 'polymer', practice: null, where: 'Kapitel 12 und 13, sobald die Skripte da sind', ready: false },
        { task: 17, title: 'Kunststoffe', points: [0, 0], tone: 'sky', icon: 'polymer', practice: null, where: 'Kapitel 14, sobald das Skript da ist', ready: false },
      ],
    },
    areas: [
      {
        id: 'wk-werkstoffe',
        title: 'Werkstoffe und Eigenschaften',
        description: 'Werkstoffgruppen, Kennwerte und Zugversuch',
        icon: 'materialTree',
        tone: 'cyan',
        courses: [
          {
            id: WK_GRUPPEN,
            title: 'Werkstoffgruppen',
            description: 'Baum der Werkstoffgruppen, Einteilungen, Leicht- und Schwermetalle, Bronze, Zeitalter und Werkstoffwahl',
            icon: 'materialTree',
            cards: WK_GRUPPEN,
            levels: gruppenLevels,
            free: false,
            focus: true,
            parts: gruppenParts,
          },
          // spielbar seit Schritt 5a-1 (Wissensfragen), Rechnungen seit 5a-2
          {
            id: WK_EIGENSCHAFTEN,
            title: 'Eigenschaften und Kennwerte',
            description: 'Vier Gruppen von Eigenschaften, Festigkeit, Härte, Elastizität und Zähigkeit, Dichte, Wärmeausdehnung, elektrische Leitfähigkeit und Wärmeleitung mit ihren Reihenfolgen und Rechnungen',
            icon: 'materialTree',
            cards: WK_EIGENSCHAFTEN,
            levels: eigenschaftenLevels,
            free: false,
            focus: true,
            parts: eigenschaftenParts,
          },
          // spielbar seit Schritt 4a-1 (Maschine seit 4a-2c, Proben und Schrauben seit 4b-1, Werkstoffe vergleichen seit 4b-2)
          {
            id: WK_ZUG,
            title: 'Zugversuch',
            description: 'Zugprüfmaschine beschriften, Ablauf ordnen, Spannung, Dehnung und Hookesches Gesetz, Kennwerte und Bereiche der σ-ε-Kurve, Dehngrenze, Proben und Schraubenklassen, Werkstoffe und Werkstoffklassen vergleichen, wahre Spannung',
            icon: 'materialTree',
            cards: WK_ZUG,
            levels: zugLevels,
            free: false,
            focus: true,
            parts: zugParts,
          },
        ],
      },
      {
        id: 'wk-pruefung',
        title: 'Werkstoffprüfung',
        description: 'Härte, Kerbschlag, Schwingfestigkeit und zerstörungsfreie Prüfung',
        icon: 'testing',
        tone: 'orange',
        courses: [
          comingSoon('wk-haerte', 'Härteprüfung', 'Brinell, Vickers, Rockwell', 'testing'),
          comingSoon('wk-kerbschlag', 'Kerbschlagbiegeversuch', 'Kerbschlagarbeit, Hochlage und Tieflage', 'testing'),
          comingSoon('wk-schwingfestigkeit', 'Schwingfestigkeit', 'Schwingspiel und Wöhlerkurve', 'testing'),
          comingSoon('wk-zfp', 'Zerstörungsfreie Prüfung', 'Verfahren und ihre Grenzen', 'testing'),
        ],
      },
      {
        id: 'wk-aufbau',
        title: 'Aufbau der Metalle',
        description: 'Bindung, Kristallgitter, Gitterfehler und Diffusion',
        icon: 'material',
        tone: 'violet',
        courses: [
          comingSoon('wk-gitter', 'Bindung und Kristallgitter', 'Bindungsarten, Elementarzellen, Gleitsysteme', 'material'),
          comingSoon('wk-gitterfehler', 'Gitterfehler und Diffusion', 'Leerstellen, Versetzungen, Korngrenzen, Diffusion', 'material'),
        ],
      },
      {
        id: 'wk-zustand',
        title: 'Erstarrung und Zustandsdiagramme',
        description: 'Erstarrung, Zweistoffsysteme, Hebelgesetz und Gefüge',
        icon: 'phaseDiagram',
        tone: 'rose',
        courses: [
          comingSoon('wk-erstarrung', 'Erstarrung', 'Keimbildung, Gussgefüge, Abkühlkurven', 'phaseDiagram'),
          // spielbar seit Schritt 2b-1 (Lernkarten mit dem Diagramm zum Anfassen seit 2a)
          {
            id: WK_ZUSTAND,
            title: 'Zustandsdiagramme lesen',
            description: 'Typen von Zweistoffsystemen, Felder und Linien ablesen, Konode, Abkühlkurven, Peritektikum',
            icon: 'phaseDiagram',
            cards: WK_ZUSTAND,
            levels: zustandLevels,
            free: false,
            focus: true,
            parts: zustandParts,
          },
          // spielbar seit Schritt 3a-1
          {
            id: WK_HEBEL,
            title: 'Hebelgesetz und Gefüge',
            description: 'Hebelarme und Anteile der Phasen, α und β unter der eutektischen Temperatur, Primärkristalle und Eutektikum, Massen, Erstarrungsweg, Gewichts- und Atomprozent, Festigkeit über der Zusammensetzung',
            icon: 'phaseDiagram',
            cards: WK_HEBEL,
            levels: hebelLevels,
            free: false,
            focus: true,
            parts: hebelParts,
          },
        ],
      },
      {
        id: 'wk-festigkeit',
        title: 'Ver- und Entfestigung',
        description: 'Verfestigung, Glühen und Umformen',
        icon: 'grains',
        tone: 'emerald',
        courses: [
          comingSoon('wk-verfestigung', 'Verfestigung', 'Mischkristalle, Ausscheidungen, Korngröße, Kaltverfestigung', 'grains'),
          comingSoon('wk-gluehen', 'Glühen und Umformen', 'Erholung, Rekristallisation, kalt und warm umformen', 'grains'),
        ],
      },
      {
        id: 'wk-stahl',
        title: 'Stahl',
        description: 'Herstellung, Eisen-Kohlenstoff-Diagramm, Wärmebehandlung, Stähle',
        icon: 'furnace',
        tone: 'blue',
        courses: [
          comingSoon('wk-stahlherstellung', 'Stahlherstellung', 'Hochofen, Konverter, Pfanne und Gießen', 'furnace'),
          comingSoon('wk-eisen-kohlenstoff', 'Eisen-Kohlenstoff-Diagramm', 'sobald das Skript da ist', 'furnace'),
          comingSoon('wk-waermebehandlung', 'Wärmebehandlung', 'sobald das Skript da ist', 'furnace'),
          comingSoon('wk-staehle', 'Stähle bezeichnen und anwenden', 'sobald die Skripte da sind', 'furnace'),
        ],
      },
      {
        id: 'wk-weitere',
        title: 'Weitere Werkstoffe',
        description: 'Gusseisen, Nichteisenmetalle und Kunststoffe',
        icon: 'polymer',
        tone: 'sky',
        courses: [
          comingSoon('wk-gusseisen', 'Gusseisenwerkstoffe', 'sobald das Skript da ist', 'polymer'),
          comingSoon('wk-ne-metalle', 'Nichteisenmetalle', 'sobald das Skript da ist', 'polymer'),
          comingSoon('wk-kunststoffe', 'Kunststoffe', 'sobald das Skript da ist', 'polymer'),
        ],
      },
    ],
  },
  {
    id: 'physik',
    title: 'Physik 1',
    description: 'Einheiten und Messwerte, Bewegungen, Kräfte; bald Würfe und mehr',
    icon: 'units',
    tone: 'pink',
    levelNames: ['Grundlagen', 'Vertiefung', 'Klausurniveau'],
    activities: true,
    byArea: true,
    areas: [
      {
        id: 'phys-grundlagen',
        title: 'Grundlagen',
        description: 'Einheiten, Vorsätze, Messen und Runden',
        icon: 'units',
        tone: 'cyan',
        courses: [
          {
            id: PHYS_EINHEITEN,
            title: 'Einheiten und Messwerte',
            description: 'Einheiten umrechnen, Vorsätze, Einheiten prüfen, Temperatur, signifikante Stellen, Messreihen, Messabweichungen, Skalare und Vektoren',
            icon: 'units',
            tone: 'cyan',
            cards: PHYS_EINHEITEN,
            levels: einheitenLevels,
            // frei (M10 Schritt 1a-3): Ergebnis als Zahl mit Einheit; Rechnungen mit anderem Ergebnis und Wissensfragen geführt
            free: true,
            focus: true,
            parts: blockParts(EINHEITEN_BLOCKS, EINHEITEN_PLAYABLE_COMBOS),
            blockCombos: splitCombos(EINHEITEN_PLAYABLE_COMBOS),
          },
        ],
      },
      {
        id: 'phys-kinematik',
        title: 'Kinematik',
        description: 'Bewegungen, Diagramme, Würfe und Drehbewegungen',
        icon: 'motion',
        tone: 'blue',
        courses: [
          {
            id: PHYS_BEWEGUNG,
            title: 'Bewegungen',
            description: 'Gleichförmige Bewegung, mittlere Geschwindigkeit, Beschleunigen und Bremsen, freier Fall und senkrechter Wurf, Einholen und Treffen, Bewegung in Abschnitten, Bewegungsfunktionen',
            icon: 'motion',
            tone: 'blue',
            cards: PHYS_BEWEGUNG,
            levels: bewegungLevels,
            // frei (M10 Schritt 2a-1): Ergebnis als Zahl mit Einheit, Wissensfragen geführt
            free: true,
            focus: true,
            parts: blockParts(BEWEGUNG_BLOCKS, BEWEGUNG_PLAYABLE_COMBOS),
            blockCombos: splitCombos(BEWEGUNG_PLAYABLE_COMBOS),
          },
          {
            id: PHYS_DIAGRAMME,
            title: 'Diagramme',
            description: 'x-t-, v-t- und a-t-Diagramme lesen: Steigung als Geschwindigkeit oder Beschleunigung, Fläche als Strecke oder Änderung der Geschwindigkeit, mit Steigungsdreieck und Fläche zum Füllen; an gekrümmten Kurven mittlere Werte mit der Sekante und momentane mit der Tangente',
            icon: 'diagram',
            tone: 'sky',
            cards: PHYS_DIAGRAMME,
            levels: diagrammeLevels,
            // frei seit Schritt 4a-1: Ergebnis als Zahl mit Einheit, Wissensfragen geführt
            free: true,
            focus: true,
            parts: blockParts(DIAGRAMME_BLOCKS, DIAGRAMME_PLAYABLE_COMBOS),
            blockCombos: splitCombos(DIAGRAMME_PLAYABLE_COMBOS),
          },
          comingSoon('phys-wurf', 'Würfe', 'waagerecht, schief, andere Landehöhe', 'throw', 'orange'),
          comingSoon('phys-drehung', 'Drehbewegungen', 'Bogenmaß, Drehzahl, Zahnräder, Bahnbeschleunigung', 'rotation', 'violet'),
        ],
      },
      {
        id: 'phys-dynamik',
        title: 'Dynamik',
        description: 'Kräfte, Impuls, Energie und Drehung starrer Körper',
        icon: 'forces',
        tone: 'rose',
        courses: [
          {
            id: PHYS_KRAEFTE,
            title: 'Kräfte',
            description: 'Freikörperbild zum Antippen, Newtons Axiome, Kraft und Gegenkraft, Kraft und Beschleunigung mit Brems- und Antriebskraft, Gewicht und Gravitation, Kräfte addieren und zerlegen, Seile und Rollen, Federn, schiefe Ebene mit Neigungsregler, Reibung mit Zugkraft-Regler, Aufzug und Trägheitskräfte mit Fahrt zum Abspielen, Kreisbewegung mit Kurvenfahrt und Drehscheibe',
            icon: 'forces',
            tone: 'rose',
            cards: PHYS_KRAEFTE,
            levels: kraefteLevels,
            // frei seit Schritt 3a-2 (Kraft und Beschleunigung, Ergebnis als Zahl mit Einheit); Freikörperbild und Axiome bleiben geführt
            free: true,
            focus: true,
            parts: blockParts(KRAEFTE_BLOCKS, KRAEFTE_PLAYABLE_COMBOS),
            blockCombos: splitCombos(KRAEFTE_PLAYABLE_COMBOS),
          },
          comingSoon('phys-impuls', 'Impuls und Stöße', 'Impulserhaltung, Kraftstoß, Rückstoß', 'momentum', 'indigo'),
          comingSoon('phys-energie', 'Arbeit und Energie', 'sobald die Folien da sind', 'energy', 'emerald'),
          comingSoon('phys-starr', 'Drehung starrer Körper', 'sobald die Folien da sind', 'rigid', 'fuchsia'),
        ],
      },
      {
        id: 'phys-schwingungen',
        title: 'Schwingungen',
        description: 'frei, gedämpft, erzwungen',
        icon: 'oscillation',
        tone: 'pink',
        courses: [comingSoon('phys-schwingung', 'Schwingungen', 'sobald die Folien da sind', 'oscillation', 'pink')],
      },
    ],
  },
  {
    id: 'mechanik',
    title: 'Technische Mechanik 1',
    description: 'Statik: Freischneiden, Lagerkräfte und Fachwerke, bald auch Schwerpunkte, Schnittgrößen und Reibung',
    icon: 'statics',
    tone: 'cyan',
    activities: true,
    soon: ['Kräfte und Momente', 'Schwerpunkte', 'Schnittgrößen', 'Reibung', 'Räumliche Statik'],
    // fünf kurze Fragen am Tag (M11 Schritt 4b), Fragen in engine/mech/quickQuestions.ts
    daily: {
      kinds: ['wertigkeit', 'bestimmt', 'gleichung', 'bestimmt', 'gleichung'],
      course: {
        id: MECH_KURZ,
        title: 'Kurze Fragen',
        description: 'Wertigkeit, bestimmt oder nicht, welche Gleichung zuerst',
        icon: 'statics',
        cards: 'mechanik',
        free: false,
        focus: false,
        levels: [{ level: 1, title: 'Fünf kurze Fragen am Tag', examples: [], available: true }],
      },
    },
    // Klausur-Karte und Klausur-Überblick seit M11 Schritt 4a: neun Bausteine nach den Übungsblättern (docs/PLAN-M11.md,
    // „Klausurmodus“), Punkte geschätzt; Altklausuren liegen nicht vor
    examBlocks: {
      minutes: 90,
      points: 98,
      basis: {
        title: 'Bauplan geschätzt: Es liegen keine Altklausuren vor.',
        lead: 'Technische Mechanik 1: 90 Minuten.',
        text: 'Die neun Aufgaben folgen den Übungsblättern 8 bis 19, die Punkte je Aufgabe sind geschätzt. Taschenrechner und Formelsammlung sind erlaubt.',
      },
      mockNote: 'Eine vorläufige Übungsklausur (90 Minuten) kommt, sobald alle neun Aufgaben da sind.',
      blocks: [
        { task: 1, title: 'Zentrales Kräftesystem', sheets: 'wie Übungsblatt 8', points: [8, 8], tone: 'blue', icon: 'forces', practice: null, where: 'kommt mit „Kräfte und Momente“', ready: false },
        { task: 2, title: 'Kräftesystem reduzieren', sheets: 'wie Übungsblatt 9 und 10', points: [8, 8], tone: 'blue', icon: 'vectors', practice: null, where: 'kommt mit „Kräfte und Momente“', ready: false },
        {
          task: 3,
          title: 'Lagerreaktionen',
          sheets: 'wie Übungsblatt 11 und 12',
          points: [10, 10],
          tone: 'cyan',
          icon: 'statics',
          practice: { course: MECH_LAGER, parts: ['einzelkraft', 'einzelmoment', 'streckenlast', 'einspannung', 'schraeglager', 'seil', 'rahmen'] },
          where: 'Lagerkräfte und Freischneiden',
          ready: true,
        },
        {
          task: 4,
          title: 'Mehrteiliges Tragwerk',
          sheets: 'wie Übungsblatt 12',
          points: [12, 12],
          tone: 'cyan',
          icon: 'statics',
          practice: { course: MECH_LAGER, parts: ['bestimmt', 'mehrteilig'] },
          where: 'Lagerkräfte, Bausteine „Statische Bestimmtheit“ und „Mehrteilig mit Gelenk“',
          ready: true,
        },
        { task: 5, title: 'Fachwerk', sheets: 'wie Übungsblatt 13', points: [12, 12], tone: 'emerald', icon: 'truss', practice: null, where: 'Fachwerke (die Klausuraufgabe selbst kommt noch)', ready: false },
        { task: 6, title: 'Räumliche Statik', sheets: 'wie Übungsblatt 14 und 15', points: [12, 12], tone: 'violet', icon: 'vectors', practice: null, where: 'kommt mit „Räumliche Statik“', ready: false },
        { task: 7, title: 'Schwerpunkt', sheets: 'wie Übungsblatt 16', points: [10, 10], tone: 'pink', icon: 'rigid', practice: null, where: 'kommt mit „Schwerpunkte“', ready: false },
        { task: 8, title: 'Schnittgrößen', sheets: 'wie Übungsblatt 17', points: [14, 14], tone: 'fuchsia', icon: 'diagram', practice: null, where: 'kommt mit „Schnittgrößen“', ready: false },
        { task: 9, title: 'Reibung', sheets: 'wie Übungsblatt 18 und 19', points: [12, 12], tone: 'orange', icon: 'forces', practice: null, where: 'kommt mit „Reibung“', ready: false },
      ],
    },
    areas: [
      {
        id: 'statik',
        title: 'Statik',
        description: 'Freischnitt, Gleichgewicht, Lagerkräfte und Fachwerke',
        icon: 'statics',
        tone: 'cyan',
        courses: [
          {
            id: MECH_FREI,
            title: 'Freischneiden',
            description: 'Lager, Seile, Federn und glatte Flächen durch ihre Kräfte ersetzen: welche Kräfte, welche Wertigkeit, welches Freikörperbild ist richtig? Auch zwei Teile mit Gelenk und echte Dinge wie Leiter, Brücke oder Kran als Modell. Mit Bildern zum Auswählen, frei mit selbst gesetzten Pfeilen und bei echten Dingen selbst gewählten Lagern',
            icon: 'freebody',
            tone: 'orange',
            cards: 'mechanik',
            levels: freiLevels,
            // freier Modus seit Schritt 2b-2: Pfeile setzen (engine/mech/arrowFree.ts); echte Dinge seit 2d-2b: erst Lager wählen (thingFree.ts)
            free: true,
            freeHint: 'Pfeile selbst setzen',
            focus: false,
            parts: blockParts(FREI_BLOCKS, FREI_PLAYABLE_COMBOS),
            blockCombos: splitCombos(FREI_PLAYABLE_COMBOS),
          },
          {
            id: MECH_LAGER,
            title: 'Lagerkräfte',
            description: 'Balken, Winkel und Rahmen auf Fest- und Loslager (auch schräg), an Pendelstütze oder Seil oder eingespannt: Momentenpunkt wählen, Gleichungen aufstellen, Lasten aller Art, auch allgemein mit Buchstaben, mit Bild. Dazu statische Bestimmtheit: abzählen und sehen, was trotzdem wackelt. Und Tragwerke aus zwei Teilen mit Gelenk: trennen, geschickt rechnen, Gelenkkräfte',
            icon: 'statics',
            tone: 'cyan',
            cards: 'mechanik',
            levels: lagerLevels,
            // freier Modus seit Schritt 1b-2a: alle gesuchten Größen eintippen
            free: true,
            focus: false,
            parts: blockParts(LAGER_BLOCKS, LAGER_PLAYABLE_COMBOS),
            blockCombos: splitCombos(LAGER_PLAYABLE_COMBOS),
            playground: {
              title: 'Spielwiese: Last verschieben',
              description: 'Kräfte, Momente, Streckenlasten oder ein Lager verschieben und zusehen, wie sich die Lagerkräfte ändern',
            },
          },
          {
            id: MECH_FACHWERK,
            title: 'Fachwerke',
            description: 'Stabwerke aus Dreiecken: abzählen und sehen, was wackelt, Nullstäbe ohne Rechnung im Bild antippen, Knoten für Knoten die Stabkräfte mit Zug und Druck bestimmen',
            icon: 'truss',
            tone: 'indigo',
            cards: 'mechanik',
            levels: fachwerkLevels,
            // frei die Stabkräfte eintippen; Aufbau und Nullstäbe (Antippen) gehen auch frei geführt
            free: true,
            focus: false,
            parts: blockParts(FACHWERK_BLOCKS, FACHWERK_PLAYABLE_COMBOS),
            blockCombos: splitCombos(FACHWERK_PLAYABLE_COMBOS),
          },
        ],
      },
    ],
  },
  {
    // Konstruktion 1 (M15, docs/PLAN-M15.md): Gliederung wie das Buch zur Vorlesung (Kapitel 1 bis 5) mit Zwischenüberschriften, alle
    // Themen von Anfang an sichtbar
    id: 'konstruktion',
    title: 'Konstruktion 1',
    description: 'Fertigungsverfahren und Gestalten: Gießen, Verfahrenswahl und Kosten, Umformen, Trennen und Fügen',
    icon: 'construct',
    tone: 'orange',
    outline: true,
    levelNames: ['Grundlagen', 'Vertiefung', 'Klausurniveau'],
    mix: true,
    // kommende Gebiete stehen blass in der Liste, die Probeklausur auf der Klausur-Karte
    soon: [],
    // Klausur-Karte und Klausur-Überblick seit Schritt 4: Bauplan aus docs/PLAN-M15.md („Klausurmodus“), Nr. 1 bis 6 Teil
    // Fertigungsverfahren, 7 bis 12 Teil Fertigungsgerechte Konstruktion, je 45 Punkte
    examBlocks: {
      minutes: 90,
      points: 90,
      reviewQuestions: true,
      basis: {
        title: 'Bauplan geschätzt: Die Prüfung kann anders aussehen.',
        text: 'Er beruht auf drei älteren Prüfungen, zum Teil von anderen Dozenten. Die Hälfte der Punkte bringen die Fertigungsverfahren (Aufgabe 1 bis 6), die andere Hälfte das fertigungsgerechte Gestalten (Aufgabe 7 bis 12). Manche Antworten schreibst du auf Papier und vergleichst sie danach mit Stichpunkten. Der Taschenrechner ist erlaubt.',
      },
      // seit Schritt 9; die ganze (90 Minuten, zweimal 45 Punkte), sobald alle zwölf Aufgaben da sind (nach Schritt 11)
      mocks: [{ key: 'konstruktion-fv', label: 'Teil Fertigungsverfahren', minutes: 45, points: 45, blocks: [1, 2, 3, 4, 5, 6], scope: 'Fertigungsverfahren' }],
      mockNote: 'Die Probeklausur „Teil Fertigungsverfahren“ ist die erste Hälfte der Klausur (Aufgabe 1 bis 6). Die ganze Probeklausur (90 Minuten, 90 Punkte) kommt, sobald alle zwölf Aufgaben da sind.',
      blocks: [
        {
          task: 1, title: 'Produktion und Verfahrenswahl', points: [11, 11], tone: 'violet', icon: 'stairs', practice: null,
          topics: [{ course: KON_PRODUKTION, parts: [] }, { course: KON_DIN, parts: [] }],
          where: 'Produktion und Verfahrenswahl, Einteilung nach DIN 8580', ready: true,
        },
        { task: 2, title: 'Kostenvergleich', points: [7, 7], tone: 'violet', icon: 'diagram', practice: null, topics: [{ course: KON_KOSTEN, parts: ['arten', 'vergleich'] }], where: 'Kosten und Wirtschaftlichkeit', ready: true },
        { task: 3, title: 'Gusswerkstoffe und Gießbarkeit', points: [7, 7], tone: 'orange', icon: 'casting', practice: null, topics: [{ course: KON_GUSSWERKSTOFFE, parts: [] }], where: 'Gusswerkstoffe und Gießbarkeit', ready: true },
        { task: 4, title: 'Gießverfahren: Ablauf, Form und Kerne', points: [10, 10], tone: 'orange', icon: 'mould', practice: null, topics: [{ course: KON_GIESSVERFAHREN, parts: [] }], where: 'Form- und Gießverfahren', ready: true },
        { task: 5, title: 'Additive Fertigung oder Sintern', points: [5, 5], tone: 'orange', icon: 'grains', practice: null, topics: [{ course: KON_ADDITIV, parts: [] }, { course: KON_DRUCKTEILE, parts: [] }], where: 'Additive Fertigungsverfahren und Gestaltung von 3D-Druck-Teilen, später auch Sintern', ready: true },
        { task: 6, title: 'Umformen', points: [5, 5], tone: 'emerald', icon: 'forming', practice: null, topics: [{ course: KON_UMFORMGRUNDLAGEN, parts: [] }], where: 'Grundlagen der Umformtechnik', ready: true },
        { task: 7, title: 'Grundsätze und Nachhaltigkeit', points: [8, 8], tone: 'violet', icon: 'construct', practice: null, topics: [{ course: KON_GRUNDSAETZE, parts: [] }], where: 'Grundsätze des Gestaltens', ready: true },
        { task: 8, title: 'Guss- und Druckteil gestalten', points: [5, 5], tone: 'orange', icon: 'construct', practice: null, where: 'Gestaltung von Gussteilen und 3D-Druck-Teilen, sobald sie da ist', ready: false },
        {
          task: 9, title: 'Blechteil: Biegen, Zuschnitt und Stanzen', points: [8, 8], tone: 'emerald', icon: 'forming', practice: null,
          topics: [{ course: KON_BIEGEN, parts: [] }, { course: KON_UMFORMTEILE, parts: [] }],
          where: 'Biegen und Gestaltung von Umformteilen', ready: true,
        },
        { task: 10, title: 'Drehen und Schleifen', points: [8, 8], tone: 'rose', icon: 'cutting', practice: null, topics: [{ course: KON_SPANTEILE, parts: [] }], where: 'Gestaltung spanend gefertigter Teile', ready: true },
        { task: 11, title: 'Schweißen und Löten', points: [8, 8], tone: 'blue', icon: 'joining', practice: null, topics: [{ course: KON_SCHWEISSTEILE, parts: [] }, { course: KON_LOETEN, parts: [] }], where: 'Gestaltung von Schweißverbindungen, Löten', ready: true },
        { task: 12, title: 'Montage', points: [8, 8], tone: 'blue', icon: 'joining', practice: null, topics: [{ course: KON_MONTAGE, parts: [] }], where: 'Montagegerecht gestalten', ready: true },
      ],
    },
    areas: [
      {
        id: 'kon-grundlagen',
        title: 'Einteilung und Grundlagen',
        description: 'Fertigungsverfahren einteilen, Produktion, Kosten und Grundsätze des Gestaltens',
        icon: 'families',
        tone: 'violet',
        examTasks: [1, 2, 7],
        courses: [
          {
            id: KON_DIN,
            title: 'Einteilung nach DIN 8580',
            description: 'Sechs Hauptgruppen nach dem Zusammenhalt, Gruppen beim Umformen, Trennen und Fügen, Prozessketten vom Rohstoff zum Teil',
            icon: 'families',
            place: 'Buch 1',
            cards: 'kon-din8580',
            levels: din8580Levels,
            // nur geführt: Hier wird nichts gerechnet
            free: false,
            focus: true,
            parts: din8580Parts,
          },
          {
            id: KON_PRODUKTION,
            title: 'Produktion und Verfahrenswahl',
            description: 'Wert und Durchlaufzeit an der Treppe, Anlässe und Ablauf der Auswahl, Zeit, Kosten und Qualität',
            icon: 'stairs',
            place: 'Vorlesung',
            cards: 'kon-produktion',
            levels: produktionLevels,
            free: false,
            focus: true,
            parts: produktionParts,
          },
          {
            id: KON_KOSTEN,
            title: 'Kosten und Wirtschaftlichkeit',
            // Teil 2 (Maschinenstundensatz, Break-even, Gewinn, Rentabilität, Amortisation) kommt mit Schritt 12
            description: 'Abschreibung und Zins, Kosten je Stück, Kostenvergleich mit Grenzstückzahl und Empfehlung. Maschinenstundensatz und Gewinn folgen später',
            icon: 'diagram',
            place: 'Vorlesung',
            cards: 'kon-kosten',
            levels: kostenLevels,
            free: true,
            focus: true,
            parts: kostenParts,
          },
          {
            id: KON_GRUNDSAETZE,
            title: 'Grundsätze des Gestaltens',
            description: '„Gerechtigkeiten“ und Zielkonflikte, wer die Kosten festlegt, Toleranzen und Flächen, Nachhaltigkeit',
            icon: 'construct',
            place: 'Vorlesung',
            cards: 'kon-grundsaetze',
            levels: grundsaetzeLevels,
            free: false,
            focus: true,
            parts: grundsaetzeParts,
          },
          konSoon('kon-passungen', 'Toleranzen und Passungen', 'Vorlesung', 'Nur, wenn sie in der Klausur drankommen', 'construct'),
        ],
      },
      {
        id: 'kon-urformen',
        title: 'Urformen',
        description: 'Gießen, Pulvermetallurgie und additive Fertigung',
        icon: 'casting',
        tone: 'orange',
        examTasks: [3, 4, 5, 8],
        courses: [
          {
            id: KON_GUSSWERKSTOFFE,
            title: 'Gusswerkstoffe und Gießbarkeit',
            description: 'Eisen- und Nichteisenguss, Fließen und Form füllen, Schwindung und Speisung, Warmrisse, Gase und Gussfehler',
            icon: 'casting',
            place: 'Buch 2.2 bis 2.4',
            section: 'Gießen',
            cards: 'kon-gusswerkstoffe',
            levels: gussLevels,
            free: false,
            focus: true,
            parts: gussParts,
          },
          {
            id: KON_GIESSVERFAHREN,
            title: 'Form- und Gießverfahren',
            description: 'Sandguss in elf Bildern, Kerne, verlorene Formen und Modelle, Dauerformen und welches Verfahren passt',
            icon: 'mould',
            place: 'Buch 2.1 und 2.5',
            section: 'Gießen',
            cards: 'kon-giessverfahren',
            levels: giessLevels,
            free: false,
            focus: true,
            parts: giessParts,
          },
          konSoon('kon-modell', 'Modell, Schwindmaß und Gusstoleranzen', 'Buch 2.1 und Vorlesung', 'Modellmaß, Formschräge, Toleranz und Bearbeitungszugabe, Zeichnungskette', 'mould', { section: 'Gießen' }),
          konSoon('kon-gussteile', 'Gestaltung von Gussteilen', 'Buch 2.8', 'Gießgerecht, beanspruchungsgerecht, fertigungsgerecht', 'construct', { section: 'Gießen' }),
          konSoon('kon-sintern', 'Urformen durch Sintern', 'Buch 2.9 und 2.10', 'Vom Pulver zum Teil, Einsatz und Grenzen, Sintertemperatur', 'grains', { section: 'Pulvermetallurgie' }),
          {
            id: KON_ADDITIV,
            title: 'Additive Fertigungsverfahren',
            description: 'Verfahren einordnen, Werkstoffe und Kosten, Schichten, Druckzeit und Toleranz',
            icon: 'printing',
            place: 'Buch 2.11',
            section: 'Additive Fertigung',
            cards: 'kon-additiv',
            levels: additivLevels,
            free: true,
            focus: true,
            parts: additivParts,
          },
          {
            id: KON_DRUCKTEILE,
            title: 'Gestaltung von 3D-Druck-Teilen',
            description: 'Überhang, Brücke und Auskragung, Lage auf dem Druckbett, Löcher, Spalte und Gewinde',
            icon: 'overhang',
            place: 'Vorlesung',
            section: 'Additive Fertigung',
            cards: 'kon-druckteile',
            levels: druckteileLevels,
            free: true,
            focus: true,
            parts: druckteileParts,
          },
        ],
      },
      {
        id: 'kon-umformen',
        title: 'Umformen',
        description: 'Walzen, Schmieden, Tiefziehen und Biegen',
        icon: 'forming',
        tone: 'emerald',
        examTasks: [6, 9],
        courses: [
          {
            id: KON_UMFORMGRUNDLAGEN,
            title: 'Grundlagen der Umformtechnik',
            description: 'Einteilung, kalt und warm, Walzarten, Anisotropie und Textur, Umformgrad, Fließspannung und Umformarbeit',
            icon: 'forming',
            place: 'Buch 3.1 und 3.2',
            cards: 'kon-umformgrundlagen',
            levels: umformgrundlagenLevels,
            free: true,
            focus: true,
            parts: umformgrundlagenParts,
          },
          konSoon('kon-druckumformen', 'Druckumformen', 'Buch 3.3', 'Walzen, Schmieden, Fließ- und Strangpressen', 'forming'),
          konSoon('kon-zugdruck', 'Zug-Druck- und Zugumformen', 'Buch 3.4 und 3.5', 'Drahtziehen, Tiefziehen mit Ronde und Ziehverhältnis, Drücken, Kragenziehen und Streckziehen', 'forming'),
          {
            id: KON_BIEGEN,
            title: 'Biegen',
            description: 'Biegefehler und kleinster Biegeradius, Rückfederung, gestreckte Länge und Zuschnitt',
            icon: 'forming',
            place: 'Buch 3.6',
            cards: 'kon-biegen',
            levels: biegenLevels,
            // frei wie Kosten: wo gerechnet wird, tippt man die Zahl selbst
            free: true,
            focus: true,
            parts: biegenParts,
          },
          {
            id: KON_UMFORMTEILE,
            title: 'Gestaltung von Umformteilen',
            description: 'Biegeteile gestalten: Löcher, Stufen, Schenkel, Rand und Ecken, Teil beurteilen. Tiefziehteile kommen später',
            icon: 'construct',
            place: 'Buch 3.9',
            cards: 'kon-umformteile',
            levels: umformteileLevels,
            free: true,
            focus: true,
            parts: umformteileParts,
          },
        ],
      },
      {
        id: 'kon-trennen',
        title: 'Trennen',
        description: 'Scherschneiden, Spanen und Abtragen',
        icon: 'cutting',
        tone: 'rose',
        examTasks: [10],
        courses: [
          konSoon('kon-scherschneiden', 'Scherschneiden', 'Buch 4.2', 'Schneidvorgang und Spalt, Feinschneiden', 'cutting', { meanwhile: SLIDES_MISSING }),
          konSoon('kon-spanen', 'Spanen', 'Buch 4.3 bis 4.7', 'Winkel und Schneidstoffe, Drehen, Bohren und Fräsen, Schleifen, Honen und Läppen', 'cutting', { meanwhile: SLIDES_MISSING }),
          konSoon('kon-abtragen', 'Abtragen und Strahlschneiden', 'Buch 4.8 bis 4.10', 'Funkenerosion, Brenn-, Plasma- und Laserschneiden, Wasserstrahl', 'cutting', { meanwhile: SLIDES_MISSING }),
          konSoon('kon-schnittteile', 'Gestaltung von Schnittteilen', 'Buch 4.11', 'Kontur und Ecken, Abwicklung, Teile im Streifen anordnen', 'construct'),
          {
            id: KON_SPANTEILE,
            title: 'Gestaltung spanend gefertigter Teile',
            description: 'Drehteile und Aufspannung, Gewindegrundloch, Zentrierbohrung, Schleifen und Freistich',
            icon: 'construct',
            place: 'Buch 4.12',
            cards: 'kon-spanteile',
            levels: spanteileLevels,
            free: true,
            focus: true,
            parts: spanteileParts,
          },
        ],
      },
      {
        id: 'kon-fuegen',
        title: 'Fügen',
        description: 'Schweißen, Löten, Kleben und Montieren',
        icon: 'joining',
        tone: 'blue',
        examTasks: [11, 12],
        courses: [
          konSoon('kon-schweissen', 'Schweißverfahren', 'Buch 5.1 bis 5.4', 'Einteilung und Wahl, Wärmeeinflusszone, Schutzgas- und Widerstandsschweißen', 'joining', { meanwhile: SLIDES_MISSING }),
          {
            id: KON_SCHWEISSTEILE,
            title: 'Gestaltung von Schweißverbindungen',
            description: 'Nähte anordnen, Nahtdicke und Schweißgut, Schweißverzug, Ausführungen vergleichen',
            icon: 'construct',
            place: 'Buch 5.5',
            cards: 'kon-schweissteile',
            levels: schweissteileLevels,
            free: true,
            focus: true,
            parts: schweissteileParts,
          },
          {
            id: KON_LOETEN,
            title: 'Löten und Kleben',
            description: 'Lötarten, passendes Lot, löten oder schweißen, Lötteile gestalten. Kleben kommt später',
            icon: 'joining',
            place: 'Buch 5.6 bis 5.9',
            cards: 'kon-loeten',
            levels: loetenLevels,
            // nur geführt: Hier wird nichts gerechnet
            free: false,
            focus: true,
            parts: loetenParts,
          },
          {
            id: KON_MONTAGE,
            title: 'Montagegerecht gestalten',
            description: 'Montagekosten und Bauweisen, leicht fügen mit Fase und kurzen Wegen, Poka Yoke: Teile, die nur richtig passen',
            icon: 'construct',
            place: 'Vorlesung',
            cards: 'kon-montage',
            levels: montageLevels,
            free: true,
            focus: true,
            parts: montageParts,
          },
        ],
      },
    ],
  },
]

// Themen unter ihren Zwischenüberschriften (Course.section, Konstruktion seit M15 Schritt 1a), in der Reihenfolge des Katalogs
export function sectionsOf(courses: readonly Course[]): { readonly title?: string; readonly courses: readonly Course[] }[] {
  const sections: { title?: string; courses: Course[] }[] = []
  for (const course of courses) {
    const last = sections.at(-1)
    if (last && last.title === course.section) last.courses.push(course)
    else sections.push({ title: course.section, courses: [course] })
  }
  return sections
}

export const isCourseAvailable = (course: Course) => course.levels.some((l) => l.available)
// Tätigkeit mit Bausteinen (M6): eigene Seite „Was soll drankommen? / Wie verschachtelt?" (ActivityScreen.tsx)
export const hasBlocks = (course: Course) => course.blockCombos !== undefined
// Gibt es Aufgabennummern mit Baustein („exp.1-4711“), bzw. mit diesem Baustein?
export const hasBlockNumbers = (course: Course, block?: string) =>
  hasBlocks(course) && (!course.plainNumbers || (block !== undefined && (course.numberBlocks ?? []).includes(block)))
export const isAreaAvailable = (area: Area) => area.courses.some(isCourseAvailable)
// Fach mit mindestens einem spielbaren Gebiet: eigene Kachel und Seite; sonst „Demnächst"
export const isSubjectAvailable = (subject: Subject) => subject.areas.some(isAreaAvailable)
export const isLevelAvailable = (course: Course, level: Level) => course.levels.some((l) => l.level === level && l.available)

// Gibt es in dieser Stufe den freien Modus?
export const isFreeAt = (course: Course, level: Level) => course.free && (course.levels.find((l) => l.level === level)?.free ?? true)

const AREAS = SUBJECTS.flatMap((subject) => subject.areas.map((area) => ({ subject, area })))
const COURSES = AREAS.flatMap(({ subject, area }) => area.courses.map((course) => ({ subject, area, course })))
// Kurze Fragen für jeden Tag (Subject.daily): stehen in keinem Gebiet, für Farbe und Name zählt das erste des Fachs
const DAILY_COURSES = SUBJECTS.flatMap((subject) => (subject.daily ? [{ subject, area: subject.areas[0], course: subject.daily.course }] : []))

export function areaById(id: string): { subject: Subject; area: Area } | undefined {
  return AREAS.find((entry) => entry.area.id === id)
}

export function courseById(id: string): { subject: Subject; area: Area; course: Course } | undefined {
  return COURSES.find((entry) => entry.course.id === id) ?? DAILY_COURSES.find((entry) => entry.course.id === id)
}

// Ist das Thema die kurzen Fragen für jeden Tag seines Fachs (Subject.daily, M11 Schritt 4b)?
export const isDailyCourse = (id: string): boolean => DAILY_COURSES.some((entry) => entry.course.id === id)

// Farbe eines Themas: seine eigene, sonst die seines Gebiets
export function courseTone(id: string): Tone | undefined {
  const found = courseById(id)
  return found ? (found.course.tone ?? found.area.tone) : undefined
}

// Spielbare Themen eines Fachs mit Gebiet, in der Reihenfolge der Seite des Fachs (Tätigkeiten in Mathe)
export function subjectCourses(subject: Subject): readonly { readonly area: Area; readonly course: Course }[] {
  return subject.areas.flatMap((area) => area.courses.filter(isCourseAvailable).map((course) => ({ area, course })))
}

// Spielbare Themen in der Reihenfolge der Startseite
export const AVAILABLE_COURSES: readonly Course[] = COURSES.map((entry) => entry.course).filter(isCourseAvailable)

// Thema und Gebiet, zu dem ein Lernkarten-Ordner gehört
export function courseOfCards(folder: string): { area: Area; course: Course } | undefined {
  // Teilen sich mehrere Themen einen Ordner (M14 Schritt 2 und 3 bis M14-7), zuerst das Thema mit der Id der Tätigkeit
  // („untersuchen“ ist die Kurvendiskussion, nicht das erste Thema im Gebiet Funktionen)
  return COURSES.find(({ course }) => course.cards === folder && course.id === folder) ?? COURSES.find(({ course }) => course.cards === folder)
}

// Farbe eines Ordners der Lernkarten: die seines Themas; teilen sich mehrere Tätigkeiten einen Ordner (Technische Mechanik
// seit M11 Schritt 2a), die des Gebiets, außer sie haben alle dieselbe Farbe (Matrizen, Determinanten, Lineare
// Gleichungssysteme seit M14 Schritt 2)
export function cardsTone(folder: string): Tone | undefined {
  const all = COURSES.filter(({ course }) => course.cards === folder)
  if (all.length === 0) return undefined
  const tones = new Set(all.map(({ course }) => courseTone(course.id)))
  return tones.size > 1 ? all[0].area.tone : courseTone(all[0].course.id)
}

// Tätigkeit, deren Rechenteil die Aufgaben eines Themas baut (M14 Schritt 2): seine Quelle, sonst das Thema selbst
export const activityOf = (course: Course): string => course.source?.activity ?? course.id

// Vorsilben der Aufgabennummern eines Themas: die seiner Quelle (numbers, M14 Schritt 3), sonst seine Bausteine
const numberPrefixes = (course: Course): readonly string[] => course.source?.numbers ?? (course.parts ?? []).map((part) => part.id)

// Thema zu einer Aufgabennummer mit Baustein (M14 Schritt 2, alte Adressen): gehört die Vorsilbe nicht zum Thema, aber zu einem
// anderen Thema mit derselben Quelle („determinante.4-3“ unter Matrizen gehört seit der Teilung zu den Determinanten,
// „luecken.3-7“ unter „untersuchen“ seit M14 Schritt 3 zu den gebrochen-rationalen Funktionen), dieses; sonst das Thema selbst
export function courseForBlock(courseId: string, block: string): string {
  const found = courseById(courseId)
  if (!found || numberPrefixes(found.course).includes(block)) return courseId
  const activity = activityOf(found.course)
  const other = COURSES.find(({ course }) => activityOf(course) === activity && numberPrefixes(course).includes(block))
  return other?.course.id ?? courseId
}

// Gemerkte Stufe eines Themas; ein neues Thema aus einer Tätigkeit mit anderer Id übernimmt deren Stufe, bis man selbst eine
// wählt (M14 Schritt 2: Determinanten und Lineare Gleichungssysteme die von „Matrizen und Gleichungssysteme“)
export function savedLevel(course: Course, levels: Readonly<Record<string, Level>>): Level | undefined {
  return levels[course.id] ?? (course.source && course.source.activity !== course.id ? levels[course.source.activity] : undefined)
}

// Zahl der Stufen eines Fachs: bei Mathe fünf, bei Chemie drei
export const subjectLevelCount = (subject: Subject): number => subject.levelNames?.length ?? 5

// Name einer Stufe eines Fachs, z. B. „Stufe 3" in Mathe, „Vertiefung" in Chemie
export const subjectLevelName = (subject: Subject, level: Level): string => subject.levelNames?.[level - 1] ?? `Stufe ${level}`

// Zahl der Stufen eines Themas (aus seinem Fach): bei Mathe fünf, bei Chemie drei
export function levelCount(courseId: string): number {
  const found = courseById(courseId)
  return found ? subjectLevelCount(found.subject) : 5
}

// Name einer Stufe, z. B. „Stufe 3" in Mathe, „Vertiefung" in Chemie
export function levelName(courseId: string, level: Level): string {
  const found = courseById(courseId)
  return found ? subjectLevelName(found.subject, level) : `Stufe ${level}`
}

// Hat das Fach des Themas eigene Namen für die Stufen?
export const hasLevelNames = (courseId: string) => courseById(courseId)?.subject.levelNames !== undefined

// Stufe, mit der ein Thema geübt wird: die gemerkte, wenn sie spielbar ist, sonst die erste spielbare
export function playableLevel(course: Course, wanted: Level | undefined): Level {
  if (wanted !== undefined && isLevelAvailable(course, wanted)) return wanted
  return course.levels.find((l) => l.available)?.level ?? 1
}

// Unterthemen eines Themas, zu denen es in der Stufe Aufgaben gibt (Reihenfolge der Anzeige); leer bei
// Themen ohne Unterthemen
export function partsAvailable(course: Course, level: Level): readonly CoursePart[] {
  return (course.parts ?? []).filter((part) => part.levels.includes(level))
}

// Fach zu einer Id
export function subjectById(id: string): Subject | undefined {
  return SUBJECTS.find((subject) => subject.id === id)
}

// Alle Themen eines Fachs mit ihrem Gebiet, in der Reihenfolge der Startseite, auch die, die noch kommen
// (für die Liste der Mischseite)
export function mixCourses(subject: Subject): readonly { readonly area: Area; readonly course: Course }[] {
  return subject.areas.flatMap((area) => area.courses.map((course) => ({ area, course })))
}

// Hat das Fach die Mischung (mix) und mindestens ein spielbares Thema?
export const isMixAvailable = (subject: Subject): boolean => subject.mix === true && subject.areas.some(isAreaAvailable)
// … und dazu die Kachel „Themen mischen" auf der Seite des Fachs (nicht bei mixHidden, Mathe bis M14-6)
export const hasMixTile = (subject: Subject): boolean => isMixAvailable(subject) && !subject.mixHidden
// Fach, dessen spielbare Themen alle aus Bausteinen bestehen (Mathe): in der Mischung „Aufgaben“ und „Bausteine“ statt „Fragen“
// und „Unterthemen“, bei Klausuraufgaben „Bausteine üben“ statt „Themen üben“ (M14 Schritt 3)
export const isBlockSubject = (subject: Subject): boolean => subject.areas.flatMap((area) => area.courses.filter(isCourseAvailable)).every(hasBlocks)

// Gebiet mit der Kachel „Klausuraufgabe N üben" in diesem Fach
export function examAreaOf(subjectId: string, task: number): { subject: Subject; area: Area } | undefined {
  const subject = subjectById(subjectId)
  const area = subject?.areas.find((a) => a.exam?.task === task)
  return subject && area ? { subject, area } : undefined
}

// Eine Probeklausur mit ihrem Fach: Chemie (mock am Fach, Schlüssel = Fach) oder Mathe (examBlocks.mocks, M13)
export type MockInfo = MockSpec & {
  readonly subject: Subject
  // Teil der Klausur (Chemie)
  readonly part?: number
}

export function mocksOf(subject: Subject): MockInfo[] {
  if (subject.mock) {
    const { minutes, points, tasks, part } = subject.mock
    const blocks = Array.from({ length: tasks }, (_, i) => i + 1)
    return [{ key: subject.id, label: `Teil ${part}`, minutes, points, blocks, part, subject }]
  }
  return (subject.examBlocks?.mocks ?? []).map((m) => ({ ...m, subject }))
}

// Probeklausur zum Schlüssel aus der Adresse (#/probeklausur/<key>)
export const mockInfoOf = (key: string): MockInfo | undefined => SUBJECTS.flatMap(mocksOf).find((m) => m.key === key)

// Fach mit Klausur-Karte und Klausur-Überblick: mit Probeklausur (Chemie) oder mit Klausur-Bausteinen (Mathe, M13)
export function examSubjectOf(subjectId: string): Subject | undefined {
  const subject = subjectById(subjectId)
  return subject?.mock || subject?.examBlocks ? subject : undefined
}

// „Klausuraufgabe N üben" in diesem Fach: am Gebiet (Chemie) oder als Klausur-Baustein mit fertiger Klausuraufgabe (Mathe)
export type ExamTaskEntry = { readonly subject: Subject; readonly title: string; readonly tone: Tone; readonly area?: Area; readonly block?: ExamBlock }

export function examTaskOf(subjectId: string, task: number): ExamTaskEntry | undefined {
  const found = examAreaOf(subjectId, task)
  if (found) return { subject: found.subject, title: found.area.title, tone: found.area.tone, area: found.area }
  const subject = subjectById(subjectId)
  const block = subject?.examBlocks?.blocks.find((b) => b.task === task && b.ready)
  return subject && block ? { subject, title: block.title, tone: block.tone, block } : undefined
}

// Klausuraufgaben aus einem Gebiet (examTasks, M14 Schritt 1) mit ihren Bausteinen der Klausur, in der Reihenfolge der Nummern
export function areaExamBlocks(subject: Subject, area: Area): readonly ExamBlock[] {
  const blocks = subject.examBlocks?.blocks ?? []
  return [...(area.examTasks ?? [])].sort((a, b) => a - b).flatMap((task) => blocks.filter((b) => b.task === task))
}

// „Klausuraufgabe 7“, „Klausuraufgaben 1 bis 3“, „Klausuraufgaben 1, 4 und 7“ (Kachel eines Gebiets); leer ohne Aufgaben
export function examTasksText(tasks: readonly number[]): string {
  const sorted = [...tasks].sort((a, b) => a - b)
  if (sorted.length === 0) return ''
  if (sorted.length === 1) return `Klausuraufgabe ${sorted[0]}`
  const consecutive = sorted.every((task, i) => i === 0 || task === sorted[i - 1] + 1)
  if (consecutive && sorted.length > 2) return `Klausuraufgaben ${sorted[0]} bis ${sorted[sorted.length - 1]}`
  return `Klausuraufgaben ${sorted.slice(0, -1).join(', ')} und ${sorted[sorted.length - 1]}`
}

// Spielbare Themen eines Fachs (Ids), z. B. für „Wiederholen" über alle Themen (S11)
export function subjectCourseIds(subject: Subject): string[] {
  return subject.areas.flatMap((area) => area.courses.filter(isCourseAvailable).map((course) => course.id))
}

// … und dazu die kurzen Fragen für jeden Tag (daily)
export const reviewCourseIds = (subject: Subject): string[] => [...(subject.daily ? [subject.daily.course.id] : []), ...subjectCourseIds(subject)]
