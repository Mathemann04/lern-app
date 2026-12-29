import type { MisconceptionName } from '../../quiz/types.ts'

// Denkfehler „Gestaltung spanend gefertigter Teile“ (M15 Schritt 3b): Name (für den Fehlerkatalog) und die falsche Aussage, abgeleitet aus
// dem Stoff (docs/konstruktion/konstruktion-teil2.md, Abschnitt 5.2). Erklärungen in spanteileWhy.ts, Rechenfehler in errorRulesSpanteile.ts.
export const SPANTEILE_MISCONCEPTIONS: readonly MisconceptionName[] = [
  // Drehteile und Aufspannung
  { id: 'kon-mis-sp-taille', name: 'Dünne Stelle in der Mitte für harmlos gehalten', wrongText: 'Ein dünner Abschnitt zwischen zwei dicken macht beim Drehen keine Mühe.' },
  { id: 'kon-mis-sp-umspannen', name: 'Umspannen für umsonst gehalten', wrongText: 'Umspannen kostet keine Zeit und ändert nichts an der Genauigkeit.' },
  { id: 'kon-mis-sp-seite', name: 'Seite des Meißels verwechselt', wrongText: 'Der Meißel kommt an einem dickeren Abschnitt einfach vorbei.' },
  { id: 'kon-mis-sp-spannflaeche', name: 'Halt im Drehfutter unterschätzt', wrongText: 'Zum Einspannen genügt ein schmaler Rand.' },
  { id: 'kon-mis-sp-vollem', name: 'Großen Bund aus dem Vollen gedreht', wrongText: 'Eine Welle mit großem Bund dreht man am besten ganz aus dem Vollen.' },
  { id: 'kon-mis-sp-aussen-rund', name: 'Außenkante gerundet statt angefast', wrongText: 'Eine runde Außenkante ist beim Drehen schneller gemacht als eine Fase.' },
  { id: 'kon-mis-sp-innen-scharf', name: 'Scharfe Innenecke verlangt', wrongText: 'Eine Innenecke lässt sich beim Drehen genauso leicht scharf herstellen wie eine Außenkante.' },
  { id: 'kon-mis-sp-auslauf', name: 'Auslauf für das Werkzeug vergessen', wrongText: 'Konus und Gewinde dürfen bis direkt an den Bund reichen.' },
  { id: 'kon-mis-sp-verschieden', name: 'Lauter verschiedene Maße für günstig gehalten', wrongText: 'Am besten bekommt jede Stelle ihren eigenen Radius und jede Bohrung ihr eigenes Maß.' },
  { id: 'kon-mis-sp-sorgfalt', name: 'Sorgfalt statt besserer Gestalt', wrongText: 'Eine ungünstige Gestalt gleicht man in der Werkstatt durch sorgfältiges Arbeiten aus.' },
  // Gewindegrundloch
  { id: 'kon-mis-sp-grund', name: 'Gewinde bis zum Grund erwartet', wrongText: 'Das volle Gewinde reicht bis zum Grund des Kernlochs.' },
  { id: 'kon-mis-sp-flach', name: 'Bohrkegel vergessen', wrongText: 'Ein gebohrtes Loch hat unten einen ebenen Boden.' },
  { id: 'kon-mis-sp-tiefer', name: 'Gewinde tiefer als das Kernloch', wrongText: 'Das Gewinde darf tiefer reichen als das Kernloch.' },
  { id: 'kon-mis-sp-durchgang', name: 'Grundloch für einfacher gehalten', wrongText: 'Ein Gewinde in einem Grundloch ist einfacher zu fertigen als in einem Durchgangsloch.' },
  { id: 'kon-mis-sp-kernloch', name: 'Kernloch so groß wie das Gewinde', wrongText: 'Das Kernloch bohrt man mit dem Nenndurchmesser des Gewindes.' },
  { id: 'kon-mis-sp-din76', name: 'Freistich und Gewindefreistich verwechselt', wrongText: 'Freistich und Gewindefreistich sind zwei Namen für dieselbe Rille.' },
  // Zentrierbohrung
  { id: 'kon-mis-sp-zentr-immer', name: 'Zentrierbohrung an jedem Drehteil', wrongText: 'Jedes Drehteil braucht eine Zentrierbohrung.' },
  { id: 'kon-mis-sp-zentr-form', name: 'Formen der Zentrierbohrung vertauscht', wrongText: 'Form A hat eine gewölbte Lauffläche.' },
  { id: 'kon-mis-sp-schutz', name: 'Schutzsenkung für die Führung gehalten', wrongText: 'In der Schutzsenkung läuft die Spitze.' },
  { id: 'kon-mis-sp-zentr-klein', name: 'Größe der Zentrierbohrung für egal gehalten', wrongText: 'Wie groß die Zentrierbohrung ist, spielt für die Last keine Rolle.' },
  { id: 'kon-mis-sp-zentr-last', name: 'Einfluss von Last und Werkstoff vertauscht', wrongText: 'Je fester der Werkstoff, desto größer muss die Zentrierbohrung sein.' },
  // Schleifen und Freistich
  { id: 'kon-mis-sp-ef', name: 'Form E und Form F vertauscht', wrongText: 'Bei Form E werden Mantel und Schulter geschliffen, bei Form F nur der Mantel.' },
  { id: 'kon-mis-sp-ort', name: 'Freistich an der falschen Stelle', wrongText: 'Ein Freistich gehört an die Außenkante der Schulter.' },
  { id: 'kon-mis-sp-schwaecht', name: 'Scharfe Ecke für haltbarer gehalten', wrongText: 'Eine scharfe Ecke hält mehr aus als ein Freistich.' },
  { id: 'kon-mis-sp-rundung', name: 'Rundung statt Freistich', wrongText: 'Eine große Rundung in der Ecke ersetzt den Freistich.' },
  { id: 'kon-mis-sp-zweck', name: 'Zweck der Rille falsch verstanden', wrongText: 'Der Freistich ist dazu da, Öl zu speichern oder Gewicht zu sparen.' },
  { id: 'kon-mis-sp-immer', name: 'Freistich an jedem Absatz', wrongText: 'Jeder Absatz einer Welle bekommt einen Freistich.' },
  { id: 'kon-mis-sp-buendig', name: 'Schleiffläche auf gleicher Höhe', wrongText: 'Eine Schleiffläche liegt am besten auf gleicher Höhe wie die Fläche daneben.' },
  { id: 'kon-mis-sp-zugang', name: 'Platz für die Schleifscheibe vergessen', wrongText: 'Eine Schleifscheibe kommt überall hin.' },
]
