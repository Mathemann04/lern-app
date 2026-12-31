import { konTopicSuite } from './topicSuite.ts'

// Prüfung des Themas „Gestaltung von 3D-Druck-Teilen“ (M15 Schritt 9); nachgerechnet wird in druckRechnung.test.ts
konTopicSuite({
  course: 'kon-druckteile',
  minCards: 8,
  minQuestions: 10,
  // Antippen zeigt nur die drei Unterseiten des Prüfkörpers
  fewer: { 'dt-antippen': 3 },
  quiet: [],
  forbidden: [
    /zählt von der Senkrechten aus/i,
    /darf genauso lang sein wie eine Brücke/i,
    /Grenzen für Überhänge sind bei jedem Drucker gleich/i,
    /jede Unterseite, die nicht auf dem Druckbett liegt, braucht/i,
    /bleibt auch dann an seinem Platz, wenn unter ihm nichts ist/i,
    /sind Stützen immer die beste Lösung/i,
    /gleicht man aus, indem man langsamer druckt/i,
    /wenn die Kraft die Schichten auseinanderzieht\.$/i,
    /stehend ist ein Teil schneller gedruckt/i,
    /je kleiner die Auflage auf dem Druckbett ist, desto weniger/i,
    /muss innen ganz voll sein/i,
    /bekommt ein genaues Druckteil/i,
    /hat genau den gezeichneten Durchmesser/i,
    /wird rund gezeichnet am genauesten/i,
    /druckt man am besten gleich mit/i,
    /bewegen sich auch ohne Spalt/i,
    /jede Wanddicke lässt sich drucken/i,
    /ist ein Radius günstiger als eine Fase/i,
    /dürfen innere Ecken scharf bleiben/i,
    /braucht keine Öffnung, das Pulver darin/i,
    /Schrift darf beliebig fein sein/i,
  ],
})
