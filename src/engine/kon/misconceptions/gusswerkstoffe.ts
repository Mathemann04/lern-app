import type { MisconceptionName } from '../../quiz/types.ts'

// Denkfehler „Gusswerkstoffe und Gießbarkeit“ (M15 Schritt 1b): Name und falsche Aussage, Erklärungen in gusswerkstoffeWhy.ts
export const GUSS_MISCONCEPTIONS: readonly MisconceptionName[] = [
  // Eisen- und Nichteisenguss (UF 7, 8; FGK 95, 105)
  { id: 'kon-mis-gw-eigenschaft', name: 'Gebrauchs- und Gießeigenschaft verwechselt', wrongText: 'Fließvermögen ist eine Gebrauchseigenschaft, weil man sie beim Gießen braucht.' },
  { id: 'kon-mis-gw-graphit', name: 'Graphitformen verwechselt', wrongText: 'Bei Gusseisen mit Lamellengraphit liegt der Graphit in runden Kugeln im Eisen.' },
  { id: 'kon-mis-gw-lamelle-zaeh', name: 'Spröden Guss für zäh gehalten', wrongText: 'Gusseisen mit Lamellengraphit hält Stöße besonders gut aus.' },
  { id: 'kon-mis-gw-kugel-daempft', name: 'Dämpfung der falschen Sorte zugeschrieben', wrongText: 'Stahlguss dämpft Schwingungen besser als Gusseisen mit Lamellengraphit.' },
  { id: 'kon-mis-gw-gusseisen-schweissen', name: 'Gusseisen wie Stahl geschweißt', wrongText: 'Gusseisen lässt sich so gut schweißen wie Stahl.' },
  { id: 'kon-mis-gw-stahl-giesst-gut', name: 'Stahlguss für leicht gießbar gehalten', wrongText: 'Stahl lässt sich leichter gießen als Gusseisen.' },
  { id: 'kon-mis-gw-stahl-billig', name: 'Billigen Werkstoff übersehen', wrongText: 'Stahlguss ist der billigste Gusswerkstoff.' },
  { id: 'kon-mis-gw-gewicht', name: 'Gewicht nicht beachtet', wrongText: 'Gusseisen ist so leicht wie Aluminium.' },
  { id: 'kon-mis-gw-alu-heiss', name: 'Aluminium für heiße Teile', wrongText: 'Aluminiumguss hält auch Rotglut aus.' },
  { id: 'kon-mis-gw-temper', name: 'Temperguss ohne Glühen', wrongText: 'Temperguss kommt schon zäh aus der Form.' },
  { id: 'kon-mis-gw-kurzzeichen', name: 'Kurzzeichen falsch gelesen', wrongText: 'Die Zahl in EN-GJL-250 ist die Gießtemperatur.' },
  { id: 'kon-mis-gw-nur-legierung', name: 'Nur die Legierung zählt', wrongText: 'Dieselbe Legierung ist in jeder Wanddicke gleich fest.' },
  { id: 'kon-mis-gw-dick-fest', name: 'Dicke Wand für fester gehalten', wrongText: 'Je dicker die Wand, desto fester wird der Guss in ihr.' },
  // Fließen und Form füllen
  { id: 'kon-mis-gw-heiss-kuerzer', name: 'Wirkung der Gießtemperatur umgekehrt', wrongText: 'Heißere Schmelze fließt weniger weit, weil sie mehr Wärme abgibt.' },
  { id: 'kon-mis-gw-form-egal', name: 'Einfluss der Form übersehen', wrongText: 'Wie weit eine Schmelze fließt, hängt nur von der Schmelze ab, nicht von der Form.' },
  { id: 'kon-mis-gw-eutektisch', name: 'Breiter Erstarrungsbereich für günstig gehalten', wrongText: 'Legierungen mit breitem Erstarrungsbereich fließen am weitesten.' },
  { id: 'kon-mis-gw-heiss-besser', name: 'Je heißer, desto besser', wrongText: 'Je heißer man gießt, desto besser wird das Gussteil.' },
  { id: 'kon-mis-gw-fliessen-fuellen', name: 'Fließen und Form füllen verwechselt', wrongText: 'Das Fließvermögen sagt, wie genau die Schmelze Ecken und Kanten abbildet.' },
  { id: 'kon-mis-gw-wild', name: 'Wild statt ruhig füllen', wrongText: 'Je wilder die Schmelze in die Form stürzt, desto besser wird das Teil.' },
  // Schwindung und Speisung (UF 8, FGK 102 bis 111)
  { id: 'kon-mis-gw-schwund', name: 'Schwindung vergessen', wrongText: 'Metall dehnt sich beim Erstarren aus, so wie Wasser zu Eis.' },
  { id: 'kon-mis-gw-phasen', name: 'Phasen der Schwindung verwechselt', wrongText: 'Auch das Schrumpfen des festen Teils gleicht der Speiser aus.' },
  { id: 'kon-mis-gw-lunker-duenn', name: 'Lunker an der dünnen Stelle gesucht', wrongText: 'Lunker entstehen dort, wo die Wand am dünnsten ist.' },
  { id: 'kon-mis-gw-speiser-ort', name: 'Speiser am falschen Ort', wrongText: 'Es ist egal, auf welcher Stelle der Speiser sitzt.' },
  { id: 'kon-mis-gw-speiser-klein', name: 'Speiser zu klein', wrongText: 'Ein dünner Speiser genügt, solange er auf der richtigen Stelle sitzt.' },
  { id: 'kon-mis-gw-dicker-besser', name: 'Dicker statt gleichmäßig', wrongText: 'Dicke Stellen machen ein Gussteil immer sicherer.' },
  // Warmrisse, Gase, Fehler (FGK 92, 93, 99, 119 bis 122)
  { id: 'kon-mis-gw-lunker-pore', name: 'Lunker und Gaspore verwechselt', wrongText: 'Ein Lunker ist eine runde Blase aus Gas.' },
  { id: 'kon-mis-gw-riss-kalt', name: 'Warmriss für Bruch am kalten Teil gehalten', wrongText: 'Warmrisse entstehen erst, wenn das fertige Teil zu stark belastet wird.' },
  { id: 'kon-mis-gw-gas-fest', name: 'Löslichkeit von Gas umgekehrt', wrongText: 'Festes Metall nimmt mehr Gas auf als flüssiges.' },
  { id: 'kon-mis-gw-fehlerbild', name: 'Gussfehler verwechselt', wrongText: 'Kaltläufe und Einschlüsse haben dieselbe Ursache.' },
  { id: 'kon-mis-gw-abhilfe', name: 'Abhilfe passt nicht zur Ursache', wrongText: 'Ein größerer Speiser hilft gegen jeden Gussfehler.' },
  { id: 'kon-mis-gw-massnahme', name: 'Fertigung und Konstruktion verwechselt', wrongText: 'Einen Speiser zu setzen ist eine Aufgabe der Konstruktion.' },
]
