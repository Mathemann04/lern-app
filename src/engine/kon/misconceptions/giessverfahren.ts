import type { MisconceptionName } from '../../quiz/types.ts'

// Denkfehler im Thema „Form- und Gießverfahren“ (M15 Schritt 1a): Name und falsche Aussage (klein, für Fehlerstatistik und
// Lernkarten); „Warum ist das falsch?“ in giessverfahrenWhy.ts. Quellen: docs/konstruktion/konstruktion-unterlagen.md 8,
// konstruktion-teil2.md 1.5 und lernaufgaben-konstruktion.md L3. In Konstruktion sind die Fehler der erzeugten Aufgaben dieselben
// Denkfehler (keine eigenen Rechenfehler), solange ein Thema nichts rechnet.

export const GIESS_MISCONCEPTIONS: readonly MisconceptionName[] = [
  // Grundbegriffe
  { id: 'kon-mis-form-modell', name: 'Form und Modell verwechselt', wrongText: 'Das Modell ist die Hohlform, in die man gießt.' },
  { id: 'kon-mis-kern-aussen', name: 'Kern für die Außenseite gehalten', wrongText: 'Der Kern formt die Außenseite des Gussteils.' },
  { id: 'kon-mis-modell-verloren', name: 'Modell beim Sandguss für verloren gehalten', wrongText: 'Bei jeder verlorenen Form geht auch das Modell verloren.' },
  { id: 'kon-mis-dauer-modell', name: 'Dauerform mit Modell', wrongText: 'Auch für eine Dauerform braucht man bei jedem Abguss ein Modell.' },
  { id: 'kon-mis-speiser-einguss', name: 'Speiser und Einguss verwechselt', wrongText: 'Durch den Speiser gießt man die Schmelze in die Form.' },
  { id: 'kon-mis-speiser-zuerst', name: 'Speiser soll zuerst erstarren', wrongText: 'Der Speiser muss vor dem Gussteil fest werden.' },
  { id: 'kon-mis-kernmarke', name: 'Kernmarke für ein Zeichen gehalten', wrongText: 'Eine Kernmarke ist eine aufgemalte Markierung auf dem Kern.' },
  { id: 'kon-mis-teilung', name: 'Zweck der Teilungsebene verkannt', wrongText: 'Die Form ist geteilt, damit die Schmelze leichter hineinfließt.' },
  { id: 'kon-mis-teil-verwechselt', name: 'Teile der Sandform verwechselt', wrongText: 'Ober- und Unterkasten, Lauf und Formsand sind nur verschiedene Namen für die Form.' },
  // Kerne
  { id: 'kon-mis-hotbox-kalt', name: 'Hot-Box ohne Wärme', wrongText: 'Beim Hot-Box-Verfahren härtet der Kern bei Raumtemperatur.' },
  { id: 'kon-mis-coldbox-kaelte', name: 'Cold-Box härtet durch Kälte', wrongText: 'Beim Cold-Box-Verfahren wird der Kern hart, weil man ihn kühlt.' },
  { id: 'kon-mis-kaltharz-gas', name: 'Kalt-Harz mit Gas oder Wärme', wrongText: 'Beim Kalt-Harz-Verfahren braucht der Sand Gas oder Wärme, um hart zu werden.' },
  // Sandguss, Ablauf
  { id: 'kon-mis-kern-vor-ziehen', name: 'Kern vor dem Ziehen des Modells eingelegt', wrongText: 'Der Kern kommt in die Form, solange das Modell noch darin steckt.' },
  { id: 'kon-mis-einguss-spaet', name: 'Einguss erst zum Schluss geformt', wrongText: 'Einguss und Speiser formt man erst, wenn die Kästen geschlossen sind.' },
  { id: 'kon-mis-verdichten-spaet', name: 'Sand erst am Ende verdichtet', wrongText: 'Es genügt, den Sand ganz am Ende einmal zu verdichten.' },
  { id: 'kon-mis-modell-bleibt', name: 'Modell bleibt beim Sandguss in der Form', wrongText: 'Beim Sandguss mit Dauermodell gießt man, während das Modell noch im Sand steckt.' },
  { id: 'kon-mis-ablauf', name: 'Ablauf des Sandgusses vertauscht', wrongText: 'Beim Formen von Hand ist die Reihenfolge der Schritte egal.' },
  { id: 'kon-mis-modell-ziehen', name: 'Dauermodell geht immer heraus', wrongText: 'Ein Dauermodell lässt sich aus jeder Form ziehen, auch bei Hinterschneidungen.' },
  { id: 'kon-mis-maske-kalt', name: 'Maske härtet ohne Wärme', wrongText: 'Beim Maskenformen presst man den Sand kalt um das Modell.' },
  // verlorene Modelle
  { id: 'kon-mis-wachs-dauer', name: 'Wachsmodell mehrfach verwendet', wrongText: 'Ein Wachsmodell lässt sich für viele Abgüsse verwenden.' },
  { id: 'kon-mis-fein-geteilt', name: 'Feingussform muss geteilt sein', wrongText: 'Auch beim Feingießen teilt man die Form, um das Modell herauszunehmen.' },
  { id: 'kon-mis-schaum-ziehen', name: 'Schaummodell wird herausgezogen', wrongText: 'Das Schaummodell zieht man vor dem Gießen aus dem Sand.' },
  // Dauerformen
  { id: 'kon-mis-kokille-druck', name: 'Kokille mit Druck gefüllt', wrongText: 'Beim Kokillengießen presst ein Kolben die Schmelze in die Form.' },
  { id: 'kon-mis-niederdruck-schnell', name: 'Niederdruck wie Druckguss', wrongText: 'Beim Niederdruckgießen schießt die Schmelze schnell in die Form.' },
  { id: 'kon-mis-warmkammer-alu', name: 'Warmkammer für Aluminium', wrongText: 'Aluminium gießt man am besten mit der Warmkammer.' },
  { id: 'kon-mis-druck-schmelze', name: 'Druckguss für Stahl oder Gusseisen', wrongText: 'Druckgießen eignet sich für jedes Metall, auch für Stahl.' },
  { id: 'kon-mis-druck-kern', name: 'Sandkern im Druckguss', wrongText: 'Beim Druckgießen legt man für Hohlräume einfach Sandkerne ein.' },
  { id: 'kon-mis-druck-dicht', name: 'Druckguss schließt keine Luft ein', wrongText: 'Weil der Druck so hoch ist, enthalten Druckgussteile nie Luft.' },
  { id: 'kon-mis-schleuder-kern', name: 'Schleuderguss mit Kern', wrongText: 'Auch beim Schleudergießen formt ein Kern die Bohrung.' },
  { id: 'kon-mis-schleuder-unrund', name: 'Schleuderguss für beliebige Teile', wrongText: 'Schleudergießen eignet sich für Gehäuse jeder Form.' },
  { id: 'kon-mis-strang-formteil', name: 'Stranggießen für Formteile', wrongText: 'Beim Stranggießen entstehen fertig geformte Einzelteile.' },
  { id: 'kon-mis-fuellung', name: 'Gießverfahren verwechselt', wrongText: 'Wie die Schmelze in die Form kommt, ist für den Namen des Verfahrens egal.' },
  // Verfahren wählen
  { id: 'kon-mis-form-kleinserie', name: 'Teure Form für wenige Teile', wrongText: 'Eine teure Dauerform lohnt sich auch für einzelne Teile.' },
  { id: 'kon-mis-hand-grossserie', name: 'Handformen für die Großserie', wrongText: 'Handformen ist immer am billigsten, weil die Form wenig kostet.' },
  { id: 'kon-mis-fein-gross', name: 'Feinguss für große Teile', wrongText: 'Feingießen nimmt man, je größer das Teil, desto lieber.' },
  { id: 'kon-mis-sand-fein', name: 'Sandguss für feine Konturen', wrongText: 'Sandguss von Hand ist so genau und glatt wie Feinguss.' },
  { id: 'kon-mis-schwerkraft-duenn', name: 'Dünne Wände ohne Druck gefüllt', wrongText: 'Auch sehr dünne Wände füllt die Schmelze allein durch ihr Gewicht.' },
  { id: 'kon-mis-grund-fremd', name: 'Grund vom falschen Verfahren', wrongText: 'Was gegen ein Gießverfahren spricht, spricht auch gegen jedes andere.' },
]
