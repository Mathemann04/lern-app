import type { Explanation } from '../../quiz/types.ts'

// „Warum ist das falsch?“ je Denkfehler in „Gestaltung spanend gefertigter Teile“ (M15 Schritt 3b), in zwei Längen: benennt den Fehler und
// zeigt die Regel, nennt aber nicht die richtige Antwort der Frage.
export const SPANTEILE_WHY: Readonly<Record<string, Explanation>> = {
  'kon-mis-sp-taille': {
    detailed: 'Stell dir vor, der Meißel fährt von außen auf die dünne Stelle zu. Worauf trifft er vorher?',
    short: 'Worauf trifft der Meißel vor der dünnen Stelle?',
  },
  'kon-mis-sp-umspannen': {
    detailed: 'Jedes Umspannen kostet Zeit, und das Teil sitzt danach nie wieder ganz genau so wie vorher. Beides will man vermeiden.',
    short: 'Umspannen kostet Zeit und Genauigkeit.',
  },
  'kon-mis-sp-seite': {
    detailed: 'Geh den Weg des Meißels vom Ende der Welle aus mit. Steht vor diesem Abschnitt einer, der dicker ist?',
    short: 'Steht auf dem Weg ein dickerer Abschnitt?',
  },
  'kon-mis-sp-spannflaeche': {
    detailed: 'Der Meißel drückt beim Drehen kräftig gegen das Teil. Die Backen müssen es dabei sicher halten.',
    short: 'Die Backen müssen gegen den Druck des Meißels halten.',
  },
  'kon-mis-sp-vollem': {
    detailed: 'Das Rohteil müsste so dick sein wie die dickste Stelle. Überlege, wie viel davon am Ende auf dem Boden liegt.',
    short: 'Wie viel vom Rohteil liegt am Ende auf dem Boden?',
  },
  'kon-mis-sp-aussen-rund': {
    detailed: 'Vergleiche die Bewegungen: Für einen Bogen müssen zwei Richtungen genau zusammenspielen. Geht es an einer Außenkante einfacher?',
    short: 'Für einen Bogen müssen zwei Bewegungen zusammenspielen.',
  },
  'kon-mis-sp-innen-scharf': {
    detailed: 'Schau dir die Spitze eines Drehmeißels unter der Lupe an. Ist sie wirklich ein Punkt?',
    short: 'Ist die Spitze eines Drehmeißels wirklich ein Punkt?',
  },
  'kon-mis-sp-auslauf': {
    detailed: 'Das Werkzeug bleibt am Ende nicht auf der Stelle stehen. Was steht ihm hier im Weg?',
    short: 'Was steht dem Werkzeug am Ende im Weg?',
  },
  'kon-mis-sp-verschieden': {
    detailed: 'Zähl die Werkzeuge: Zu jedem anderen Maß gehört ein anderes, und jeder Wechsel hält die Maschine an.',
    short: 'Zähl die Werkzeuge, die man dafür braucht.',
  },
  'kon-mis-sp-sorgfalt': {
    detailed: 'Wer eine ungünstige Gestalt mit Sorgfalt ausgleicht, braucht bei jedem Stück länger. Ändere die Zeichnung, nicht die Mühe.',
    short: 'Ändere die Zeichnung, nicht die Mühe.',
  },
  'kon-mis-sp-grund': {
    detailed: 'Der Gewindebohrer ist vorn angeschrägt. Schau, was dieses vordere Stück ins Loch schneidet.',
    short: 'Was schneidet das angeschrägte vordere Stück?',
  },
  'kon-mis-sp-flach': {
    detailed: 'Denk an die Spitze eines Spiralbohrers. Welche Form hinterlässt sie unten im Loch?',
    short: 'Welche Form hat die Spitze eines Spiralbohrers?',
  },
  'kon-mis-sp-tiefer': {
    detailed: 'Der Gewindebohrer schneidet nur die Wand eines Lochs. Was passiert, wenn das Loch vorher aufhört?',
    short: 'Was passiert, wenn das Loch vor dem Gewinde aufhört?',
  },
  'kon-mis-sp-durchgang': {
    detailed: 'Wohin fallen die Späne, und wohin fährt die Spitze des Gewindebohrers? Vergleiche beide Löcher.',
    short: 'Wohin fallen die Späne in beiden Löchern?',
  },
  'kon-mis-sp-kernloch': {
    detailed: 'Die Gewindegänge müssen aus der Wand geschnitten werden. Was bliebe dafür übrig, wenn das Loch schon so weit ist?',
    short: 'Woraus sollen die Gewindegänge dann noch entstehen?',
  },
  'kon-mis-sp-din76': {
    detailed: 'Die beiden Rillen haben verschiedene Normen und Maße. Frag dich: Welches Werkzeug soll hier auslaufen, eine Schleifscheibe oder ein Gewindemeißel?',
    short: 'Welches Werkzeug soll hier auslaufen?',
  },
  'kon-mis-sp-zentr-immer': {
    detailed: 'Kurze Teile hält das Drehfutter allein. Frag dich, wer das andere Ende stützen müsste.',
    short: 'Kurze Teile hält das Drehfutter allein.',
  },
  'kon-mis-sp-zentr-form': {
    detailed: 'Ein Tipp zum Merken: Der Buchstabe R steht für Radius. Prüfe damit deine Zuordnung noch einmal.',
    short: 'Der Buchstabe R steht für Radius.',
  },
  'kon-mis-sp-schutz': {
    detailed: 'Die Spitze sitzt auf dem steilen Kegel weiter innen. Die Senkung davor berührt sie gar nicht.',
    short: 'Die Senkung davor berührt die Spitze gar nicht.',
  },
  'kon-mis-sp-zentr-klein': {
    detailed: 'Die ganze Last verteilt sich auf die kleine Kegelfläche. Was heißt das für ein schweres Teil?',
    short: 'Die ganze Last verteilt sich auf die Kegelfläche.',
  },
  'kon-mis-sp-zentr-last': {
    detailed: 'Setz in Gedanken eine Zahl größer in die Formel ein: Steht die Größe oben, unten oder an beiden Stellen im Bruch?',
    short: 'Wo steht diese Größe in der Formel?',
  },
  'kon-mis-sp-ef': {
    detailed: 'Zähl die Flächen, die geschliffen werden. Danach richtet sich der Buchstabe, und deine Wahl passt zum anderen Fall.',
    short: 'Zähl die Flächen, die geschliffen werden.',
  },
  'kon-mis-sp-ort': {
    detailed: 'An dieser Stelle steht der Scheibe nichts im Weg. Such die Ecke, in die sie nicht hineinkommt.',
    short: 'Hier steht der Scheibe nichts im Weg.',
  },
  'kon-mis-sp-schwaecht': {
    detailed: 'In einer scharfen Ecke drängt sich die Spannung auf engstem Raum zusammen. Dort beginnen Risse.',
    short: 'In einer scharfen Ecke beginnen Risse.',
  },
  'kon-mis-sp-rundung': {
    detailed: 'Schieb in Gedanken einen Ring mit kleiner Fase auf. Kommt er an der großen Rundung vorbei?',
    short: 'Kommt ein Ring an der großen Rundung vorbei?',
  },
  'kon-mis-sp-zweck': {
    detailed: 'Dafür wäre die Rille viel zu klein. Überlege, was beim Schleifen und beim Aufschieben in der Ecke stören würde.',
    short: 'Was würde in der Ecke beim Schleifen stören?',
  },
  'kon-mis-sp-immer': {
    detailed: 'Jede Rille kostet einen Arbeitsgang. Frag zuerst: Wird hier überhaupt geschliffen?',
    short: 'Wird hier überhaupt geschliffen?',
  },
  'kon-mis-sp-buendig': {
    detailed: 'Stell dir eine breite Schleifscheibe vor, die etwas über den Sitz hinausragt. Was trifft sie dort?',
    short: 'Was trifft eine breite Scheibe neben dem Sitz?',
  },
  'kon-mis-sp-zugang': {
    detailed: 'Eine Schleifscheibe ist groß, oft größer als das Teil selbst. Passt sie an diese Stelle?',
    short: 'Eine Schleifscheibe ist groß. Passt sie hier hin?',
  },
}
