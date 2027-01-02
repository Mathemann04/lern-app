// Werkzeuge (docs/simulatoren/STAND.md): Simulatoren und später Rechner und Zeichner je Fach, ohne Aufgaben und Punkte. Nur
// Daten, ohne Engine und ohne catalog.ts; tools.test.ts prüft, dass Fächer und Themen stimmen und jede Seite da ist.

export interface Tool {
  // Simulator: Name der Seite in public/simulatoren/ und Adresse #/werkzeug/<id>; Spielwiese: eigene Id
  readonly id: string
  readonly title: string
  readonly description: string
  // Spielwiese eines Themas (Id des Themas, Course.playground) statt einer Seite aus public/simulatoren/
  readonly playground?: string
  // Themen, auf deren Seite „Im Simulator ausprobieren“ hierher führt (auch kommende: der Link erscheint mit ihrer Seite)
  readonly topics: readonly string[]
}

export interface ToolGroup {
  readonly title: string
  readonly tools: readonly Tool[]
}

export interface ToolSubject {
  // Id des Fachs (catalog.ts)
  readonly subject: string
  readonly groups: readonly ToolGroup[]
  // Was noch dazukommt, steht blass auf der Kachel; leer: nur „kommt noch“. Nur bei Fächern ohne Werkzeuge
  readonly soon?: string
}

// Reihenfolge wie auf der Seite „Werkzeuge“
export const TOOL_SUBJECTS: readonly ToolSubject[] = [
  { subject: 'mathe', groups: [], soon: 'Graphen zeichnen, auch in 3D' },
  {
    subject: 'mechanik',
    groups: [
      {
        title: 'Lagerkräfte',
        tools: [{ id: 'last-verschieben', title: 'Last verschieben', description: 'Kräfte, Momente oder ein Lager verschieben, die Lagerkräfte ändern sich mit', playground: 'tm-lager', topics: [] }],
      },
    ],
  },
  {
    subject: 'werkstoffkunde',
    groups: [
      {
        title: 'Werkstoffprüfung',
        tools: [
          { id: 'zugversuch', title: 'Zugversuch', description: 'Einen Rundstab ziehen, bis er bricht', topics: ['wk-zugversuch'] },
          { id: 'haerte', title: 'Härteprüfung', description: 'Brinell, Vickers und Rockwell', topics: ['wk-haerte'] },
          { id: 'kerbschlag', title: 'Kerbschlagbiegeversuch', description: 'Den Pendelhammer fallen lassen', topics: ['wk-kerbschlag'] },
          { id: 'woehler', title: 'Dauerschwingversuch', description: 'Wöhlerkurve aus vielen Proben', topics: ['wk-schwingfestigkeit'] },
        ],
      },
      {
        title: 'Stahl und Wärmebehandlung',
        tools: [
          { id: 'eisen-kohlenstoff', title: 'Eisen-Kohlenstoff-Diagramm', description: 'Gefüge beim Abkühlen und Glühen', topics: ['wk-eisen-kohlenstoff'] },
          { id: 'haerten', title: 'Härten', description: 'ZTU-Schaubild und Stirnabschreckversuch', topics: ['wk-waermebehandlung'] },
          { id: 'anlassen', title: 'Anlassen und Vergüten', description: 'Härte gegen Zähigkeit tauschen', topics: ['wk-waermebehandlung'] },
          { id: 'bezeichnungen', title: 'Werkstoffbezeichnungen', description: 'Kurznamen zerlegen und bilden', topics: ['wk-staehle'] },
        ],
      },
      {
        title: 'Atome und Kristalle',
        tools: [
          { id: 'bindung', title: 'Bindungskurve', description: 'Was Atome im Metall zusammenhält', topics: ['wk-gitter'] },
          { id: 'kristall', title: 'Kristall unter Schub', description: 'Versetzungen wandern lassen', topics: ['wk-gitterfehler'] },
          { id: 'diffusion', title: 'Diffusion', description: 'Atome auf Wanderschaft', topics: ['wk-gitterfehler'] },
        ],
      },
    ],
  },
  {
    subject: 'chemie',
    groups: [
      {
        title: 'Simulatoren',
        tools: [
          { id: 'saeuren', title: 'Säuren, Basen, Titration', description: 'Was im Becherglas passiert', topics: ['chem-ph', 'chem-puffer'] },
          { id: 'gleichgewicht', title: 'Chemisches Gleichgewicht', description: 'Temperatur, Druck und Mengen ändern', topics: ['chem-mwg'] },
        ],
      },
    ],
  },
  { subject: 'physik', groups: [], soon: '' },
  { subject: 'konstruktion', groups: [], soon: 'Simulatoren und Rechner' },
]

export const toolsOf = (entry: ToolSubject): readonly Tool[] => entry.groups.flatMap((group) => group.tools)

// Fach mit mindestens einem Werkzeug: nur dann hat es eine eigene Seite #/werkzeuge/<fach>
export const toolSubjectById = (subject: string): ToolSubject | undefined => TOOL_SUBJECTS.find((entry) => entry.subject === subject && toolsOf(entry).length > 0)

const SIMULATORS = TOOL_SUBJECTS.flatMap((entry) => toolsOf(entry).map((tool) => ({ subject: entry.subject, tool }))).filter(({ tool }) => !tool.playground)

// Simulator mit eigener Seite und sein Fach
export const simulatorById = (id: string) => SIMULATORS.find(({ tool }) => tool.id === id)

// Simulatoren zu einem Thema, für „Im Simulator ausprobieren“ auf seiner Seite
export const simulatorsFor = (topic: string): readonly Tool[] => SIMULATORS.map(({ tool }) => tool).filter((tool) => tool.topics.includes(topic))

// Zeile auf der Kachel eines Fachs: „11 Simulatoren“, bei einem einzigen sein Name
export function toolLine(entry: ToolSubject): string {
  const tools = toolsOf(entry)
  return tools.length === 1 ? tools[0].title : `${tools.length} Simulatoren`
}
