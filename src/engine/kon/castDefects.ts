// Gussfehler (M15 Schritt 1b): woran man sie erkennt, warum sie entstehen, was in der Fertigung und was beim Konstruieren hilft. Stoff aus
// docs/konstruktion (UF 8, FGK 92, 93, 99, 103 bis 122); Aussehen, Ursachen und Abhilfe geprüft am 28.12.2026 an
// en.wikipedia.org/wiki/Casting_defect und de.wikipedia.org/wiki/Gießbarkeit.

export type DefectId = 'lunker' | 'gas' | 'kaltlauf' | 'warmriss' | 'einschluss'
export type Defect = {
  readonly id: DefectId
  readonly name: string
  readonly seen: string
  readonly sign: string
  readonly cause: string
  readonly causeWhy: string
  readonly make: string
  readonly makeWhy: string
  readonly design: string
  readonly designWhy: string
  // Die Änderung der Gestalt hilft auch gegen diese Fehler: Dann stehen beide nie zusammen zur Wahl
  readonly also?: readonly DefectId[]
  readonly stories: readonly string[]
}
export const DEFECTS: readonly Defect[] = [
  {
    id: 'lunker',
    name: 'Lunker',
    seen: 'Schnitt durch ein Gussteil mit einem zackigen Hohlraum mitten in der dicken Stelle.',
    sign: 'Ein zackiger Hohlraum mitten in einer dicken Stelle.',
    cause: 'Beim Erstarren fehlte Schmelze zum Nachfließen',
    causeWhy: 'Metall wird beim Erstarren kleiner. Die dicke Stelle wird zuletzt fest, und ihr fehlt dann Nachschub.',
    make: 'Einen großen Speiser auf die dicke Stelle setzen',
    makeWhy: 'Der Speiser bleibt am längsten flüssig und liefert nach.',
    design: 'Die dicke Stelle aussparen',
    designWhy: 'Ohne Materialanhäufung gibt es keine Stelle, die viel später fest wird.',
    also: ['warmriss'],
    stories: ['Beim Bohren in die dicke Nabe fällt der Bohrer plötzlich in ein zackiges Loch', 'Im Röntgenbild sieht man mitten im dicken Auge einen zerklüfteten Hohlraum'],
  },
  {
    id: 'gas',
    name: 'Gasporen',
    seen: 'Schnitt durch ein Gussteil mit vielen kleinen runden Blasen, vor allem oben.',
    sign: 'Runde, glatte Bläschen, oft viele auf einmal.',
    cause: 'Die Schmelze gab beim Erstarren gelöstes Gas ab',
    causeWhy: 'Flüssiges Metall kann mehr Gas lösen als festes. Beim Erstarren muss das Gas heraus und bleibt als Bläschen stecken.',
    make: 'Die Schmelze entgasen und Form und Material trocken halten',
    makeWhy: 'Ohne Feuchtigkeit gelangt weniger Wasserstoff in die Schmelze, und was gelöst ist, holt man vor dem Gießen heraus.',
    design: 'Große waagerechte Flächen schräg legen',
    designWhy: 'Unter einer schrägen Fläche steigen Blasen nach oben weg, statt sich zu sammeln.',
    also: ['einschluss'],
    stories: ['Nach dem Fräsen zeigt die Fläche viele kleine, runde, glatte Bläschen', 'Ein Aluminiumteil aus feuchtem Material ist voller kleiner runder Löcher'],
  },
  {
    id: 'kaltlauf',
    name: 'Kaltlauf',
    seen: 'Dünne Wand mit einer Lücke in der Mitte, die beiden Enden sind abgerundet.',
    sign: 'Eine Lücke oder Naht in einer dünnen Wand mit runden Rändern.',
    cause: 'Die Schmelze wurde fest, bevor die Form voll war',
    causeWhy: 'In dünnen Wänden kühlt die Schmelze schnell ab. Zwei Ströme treffen sich dann zu kalt oder gar nicht.',
    make: 'Heißer oder schneller gießen',
    makeWhy: 'Dann bleibt die Schmelze flüssig, bis die dünne Wand voll ist.',
    design: 'Die Wand nicht dünner machen, als das Verfahren füllen kann',
    designWhy: 'In einer dickeren Wand bleibt die Schmelze länger flüssig.',
    stories: ['Eine dünne Rippe ist nur halb da, ihr Rand ist rund und glatt', 'In einer dünnen Wand sieht man eine Naht, dort trafen sich zwei Ströme und verbanden sich nicht'],
  },
  {
    id: 'warmriss',
    name: 'Warmriss',
    seen: 'Gussteil mit einem gezackten, dunklen Riss am Übergang von dünn zu dick.',
    sign: 'Ein gezackter Riss, meist am Übergang von dünn zu dick.',
    cause: 'Das Teil wollte schrumpfen und wurde kurz vor dem Festwerden festgehalten',
    causeWhy: 'Kurz vor dem Ende des Erstarrens hält das Metall fast nichts aus. Halten Form, Kern oder eine schon feste Stelle es fest, reißt es dort.',
    make: 'Form und Kern so bauen, dass sie beim Schrumpfen nachgeben',
    makeWhy: 'Gibt der Sand nach, entsteht kein Zug im fast festen Metall.',
    design: 'Wanddicken angleichen und Übergänge lang und rund gestalten',
    designWhy: 'Dann kühlt alles ähnlich schnell ab, und keine Stelle hält die andere fest.',
    also: ['lunker'],
    stories: ['Am scharfen Übergang vom Flansch zur Wand klafft schon beim Auspacken ein gezackter, angelaufener Riss', 'Ein Ring um einen harten Kern ist schon in der Form eingerissen'],
  },
  {
    id: 'einschluss',
    name: 'Einschluss',
    seen: 'Schnitt durch ein Gussteil mit kantigen fremden Bröckchen nahe der Oberseite.',
    sign: 'Fremde Bröckchen im Metall, zum Beispiel Schlacke oder Sand.',
    cause: 'Schlacke, Oxide oder Sand wurden in die Form gespült',
    causeWhy: 'Wirbelt die Schmelze, reißt sie Sand aus der Form und Oxide von ihrer Oberfläche mit.',
    // „ruhig von unten“ hilft auch gegen Luftblasen, „keine scharfen Sprünge“ gilt für das Eingusssystem (FGK 92, 93), nicht für das
    // Teil: beides hier nicht als Maßnahme. Schräge Wände schonen die Form beim Ziehen (geprüft 28.12.2026, engineersedge.com/sand_cast.htm)
    make: 'Schlacke abziehen und durch einen Filter gießen',
    makeWhy: 'Der Filter hält Fremdes zurück, bevor es in die Form kommt.',
    design: 'Seitenwände leicht schräg machen, damit sich das Modell sauber ziehen lässt',
    designWhy: 'An senkrechten Wänden reibt das Modell beim Ziehen, Sand bricht ab und landet im Gussteil.',
    stories: ['Beim Drehen bricht die Schneide an einem harten Bröckchen, das nicht aus Metall ist', 'In der Bruchfläche stecken Sandkörner und Reste von Schlacke'],
  },
]
export const defectById = (id: string) => DEFECTS.find((d) => d.id === id)
export const defectFigureId = (id: DefectId) => `kon-gussfehler:${id}`

// ---------------------------------------------------------------- Schwindung in drei Phasen (FGK 102)

export type PhaseId = 'fluessig' | 'erstarren' | 'fest'
export type ShrinkPhase = { readonly id: PhaseId; readonly name: string; readonly told: string; readonly why: string }
export const SHRINK_PHASES: readonly ShrinkPhase[] = [
  { id: 'fluessig', name: 'Schwindung in der Schmelze', told: 'Alles ist noch flüssig und kühlt ab', why: 'Kühlere Schmelze braucht etwas weniger Platz. Aus Einguss und Speiser läuft Schmelze nach.' },
  { id: 'erstarren', name: 'Schwindung beim Erstarren', told: 'Aus Schmelze werden Kristalle', why: 'Festes Metall ist dichter gepackt. Den fehlenden Raum füllt der Speiser, sonst entsteht ein Lunker.' },
  { id: 'fest', name: 'Schwindung im festen Teil', told: 'Das Teil ist ganz fest und kühlt bis auf Raumtemperatur ab', why: 'Nun wird das ganze Teil kleiner. Kein Speiser hilft mehr, deshalb baut man das Modell um das Schwindmaß größer.' },
]
export const phaseById = (id: PhaseId) => SHRINK_PHASES.find((p) => p.id === id)!
export const shrinkFigureId = (order?: readonly PhaseId[]) => (order ? `kon-schwinden:${order.join('-')}` : 'kon-schwinden')
