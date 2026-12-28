import type { Explanation } from '../../quiz/types.ts'

// „Warum ist das falsch?“ je Denkfehler in „Produktion und Verfahrenswahl“ (M15 Schritt 1b), in zwei Längen: benennt den Fehler und
// zeigt die Regel, nennt aber nicht die richtige Antwort der Frage.
export const PRODUKTION_WHY: Readonly<Record<string, Explanation>> = {
  'kon-mis-pr-liegen-faellt': {
    detailed: 'Überlege, was mit dem Teil im Lager geschieht: Niemand nimmt etwas weg. Bohrungen und Flächen, die es schon hat, sind danach noch da.',
    short: 'Im Lager geht am Teil nichts verloren.',
  },
  'kon-mis-pr-liegen-waechst': {
    detailed: 'Zeit allein macht kein Teil wertvoller. Frag dich bei jedem Abschnitt: Ist das Teil danach weiter als vorher?',
    short: 'Zeit allein macht kein Teil wertvoller.',
  },
  'kon-mis-pr-durchlauf-arbeit': {
    detailed: 'Zwischen den Maschinen liegt ein Teil meist viel länger, als daran gearbeitet wird. Auch diese Zeit vergeht, bis das Produkt fertig ist.',
    short: 'Auch zwischen den Arbeitsgängen vergeht Zeit.',
  },
  'kon-mis-pr-durchlauf-teil': {
    detailed: 'Stell dir eine Stoppuhr vor: Sie startet mit dem ersten Arbeitsgang und stoppt, wenn das Produkt fertig ist. Dazwischen hält sie niemand an.',
    short: 'Die Stoppuhr läuft ohne Pause bis zum Schluss.',
  },
  'kon-mis-pr-schneller': {
    detailed: 'An der Maschine verbringt ein Teil meist nur einen kleinen Teil der Zeit. Selbst viel schneller zu bearbeiten spart dann wenig. Schau, was am meisten Zeit frisst.',
    short: 'Bearbeitet wird nur kurz. Was frisst mehr Zeit?',
  },
  'kon-mis-pr-hebel': {
    detailed: 'Rechne für jede Maßnahme aus, wie viele Stunden sie spart. Die Hälfte von wenig ist weniger als ein Viertel von viel.',
    short: 'Rechne die gesparten Stunden aus und vergleiche.',
  },
  'kon-mis-pr-endwert': {
    detailed: 'Beim Liegen kommt nichts zum Wert dazu. Überlege, was fehlt, wenn man diese Zeit weglässt.',
    short: 'Was trägt das Liegen zum Wert bei?',
  },
  'kon-mis-pr-achsen': {
    detailed: 'Lies zuerst die Achsen: Nach rechts läuft die Zeit, nach oben steht der Wert. Eine Dauer ist deshalb immer eine Strecke von links nach rechts.',
    short: 'Eine Dauer liest man von links nach rechts ab.',
  },
  'kon-mis-pr-start-null': {
    detailed: 'Überlege, was vor dem ersten Arbeitsgang schon auf dem Tisch liegt und ob der Betrieb es geschenkt bekommt.',
    short: 'Was liegt vor dem ersten Arbeitsgang schon auf dem Tisch?',
  },
  'kon-mis-pr-anteil': {
    detailed: 'Ein Anteil vergleicht immer einen Teil mit dem Ganzen. Überlege, was hier der Teil ist und was das Ganze.',
    short: 'Ein Anteil ist Teil durch Ganzes.',
  },
  'kon-mis-pr-anlass-verwechselt': {
    detailed: 'Frag der Reihe nach: Gibt es das Produkt schon? Sieht das Teil noch gleich aus? Braucht man mehr davon? Oder ist nur die Technik veraltet?',
    short: 'Neu, geändert, mehr oder veraltet? Prüfe der Reihe nach.',
  },
  'kon-mis-pr-anlass-fremd': {
    detailed: 'Ein Anlass muss etwas an der Fertigung ändern: am Teil selbst, an der Menge oder an der Technik. Prüfe, ob das hier so ist.',
    short: 'Ändert sich etwas an Teil, Menge oder Technik?',
  },
  'kon-mis-pr-nur-neu': {
    detailed: 'Auch bei einem Produkt, das es schon lange gibt, kann sich etwas ändern. Dann passt das alte Verfahren vielleicht nicht mehr.',
    short: 'Auch bei alten Produkten ändert sich etwas.',
  },
  'kon-mis-pr-preis-zuerst': {
    detailed: 'Ein Verfahren, das das Teil gar nicht herstellen kann, ist auch geschenkt zu teuer. Was muss man also vor dem Preis klären?',
    short: 'Was nützt ein billiges Verfahren, das nicht geht?',
  },
  'kon-mis-pr-menge-egal': {
    detailed: 'Werkzeuge und Einrichten bezahlt man einmal, das Bearbeiten bei jedem Stück. Überlege, auf wie viele Teile sich die einmaligen Kosten verteilen.',
    short: 'Einmalige Kosten verteilen sich auf alle Teile.',
  },
  'kon-mis-pr-werkzeug-wenig': {
    detailed: 'Das Werkzeug bezahlt man ganz, auch wenn man nur wenige Teile fertigt. Rechne aus, was davon auf jedes einzelne Teil entfällt.',
    short: 'Wenige Teile müssen das ganze Werkzeug bezahlen.',
  },
  'kon-mis-pr-ablauf': {
    detailed: 'Prüfe bei jedem Schritt, was man dafür schon wissen muss. Vergleichen kann man zum Beispiel nur, was man vorher gesammelt hat.',
    short: 'Was muss man für diesen Schritt schon wissen?',
  },
  'kon-mis-pr-alles-besser': {
    detailed: 'Eine Maßnahme, die überall nur Vorteile bringt, hätte der Betrieb längst umgesetzt. Such, womit man hier bezahlt.',
    short: 'Such, womit man hier bezahlt.',
  },
  'kon-mis-pr-wirkung': {
    detailed: 'Stell dir vor, was die Maßnahme in der Werkstatt ändert: Kommt Arbeit dazu oder fällt welche weg? Wird es feiner oder gröber? Braucht man mehr Geld?',
    short: 'Was ändert sich dadurch in der Werkstatt?',
  },
  'kon-mis-pr-qualitaet-max': {
    detailed: 'Frag dich, was der Kunde vom letzten bisschen Genauigkeit hat und wer dafür bezahlt.',
    short: 'Wer braucht diese Genauigkeit, und wer bezahlt sie?',
  },
}
