import type { Explanation } from '../../quiz/types.ts'

// „Warum ist das falsch?“ je Denkfehler in „Gestaltung von Umformteilen“ (M15 Schritt 5), in zwei Längen: benennt den Fehler und zeigt die
// Regel, nennt aber nicht die richtige Antwort der Frage.
export const UMFORMTEILE_WHY: Readonly<Record<string, Explanation>> = {
  'kon-mis-ut-loch': {
    detailed: 'Neben dem Bogen wird das Blech noch mitgedehnt. Überlege, was dabei mit einem Loch passiert, das dort liegt.',
    short: 'Neben dem Bogen wird das Blech noch mitgedehnt.',
  },
  'kon-mis-ut-mitte': {
    detailed: 'Verformt wird das Blech neben dem Bogen. Welcher Teil des Lochs liegt diesem Bereich am nächsten?',
    short: 'Welcher Teil des Lochs liegt dem Bogen am nächsten?',
  },
  'kon-mis-ut-schenkel': {
    detailed: 'Das Blech muss beim Biegen auf beiden Seiten des Bogens auf dem Werkzeug aufliegen. Überlege, was ein sehr kurzes Stück dabei tut.',
    short: 'Beide Seiten des Bogens müssen auf dem Werkzeug aufliegen.',
  },
  'kon-mis-ut-stufe': {
    detailed: 'Jedes Blech federt nach dem Biegen etwas zurück. Bei einer sehr niedrigen Stufe wird es insgesamt kaum verformt. Was bleibt dann übrig?',
    short: 'Bei einer sehr niedrigen Stufe wird das Blech kaum verformt.',
  },
  'kon-mis-ut-absatz': {
    detailed: 'In den Innenecken eines Absatzes häuft sich die Spannung. Kommt dort noch die Dehnung vom Biegen dazu, reißt das Blech leicht ein.',
    short: 'In den Ecken eines Absatzes häuft sich die Spannung.',
  },
  'kon-mis-ut-schraeg': {
    detailed: 'Schau auf die Enden der Biegekante. Bei schrägem Rand bleibt dort auf einer Seite nur ein spitzer Zipfel stehen.',
    short: 'Schau auf die spitzen Zipfel an den Enden der Kante.',
  },
  'kon-mis-ut-spitz': {
    detailed: 'Das Werkzeug muss den Schenkel auf der ganzen Länge fassen können. Wie viel Blech ist an der spitzen Stelle dafür da?',
    short: 'Wie viel Blech kann das Werkzeug an der Spitze fassen?',
  },
  'kon-mis-ut-ecke': {
    detailed: 'In der Ecke müsste das Blech zwei Biegungen zugleich mitmachen. Es kann dort nirgends hin.',
    short: 'In der Ecke müsste das Blech zwei Biegungen zugleich mitmachen.',
  },
  'kon-mis-ut-wulst': {
    detailed: 'Innen am Bogen wird das Blech gestaucht. Das zusammengedrückte Material muss irgendwohin ausweichen.',
    short: 'Gestauchtes Blech muss irgendwohin ausweichen.',
  },
  'kon-mis-ut-walz': {
    detailed: 'Ein gewalztes Blech verträgt Dehnung nicht in jeder Richtung gleich gut. Mit dem Zuschnitt drehst du auch jede Biegekante.',
    short: 'Mit dem Zuschnitt drehst du auch jede Biegekante.',
  },
  'kon-mis-ut-scharf': {
    detailed: 'Je enger der Bogen, desto stärker wird die Außenseite gedehnt. Irgendwann hält der Werkstoff das nicht mehr aus.',
    short: 'Je enger der Bogen, desto stärker die Dehnung außen.',
  },
  'kon-mis-ut-viele': {
    detailed: 'Für jede Biegung legt man das Teil neu an. Das kostet Zeit, und jede bringt eine kleine Abweichung mit.',
    short: 'Jede Biegung kostet Zeit und bringt eine Abweichung mit.',
  },
  'kon-mis-ut-werkzeug': {
    detailed: 'Zu jedem Radius gehört ein eigenes Werkzeug. Überlege, was das für die Maschine und die Kosten bedeutet.',
    short: 'Zu jedem Radius gehört ein eigenes Werkzeug.',
  },
  'kon-mis-ut-ueberbiegen': {
    detailed: 'Nach dem Loslassen geht jeder Schenkel ein Stück zurück. Im Werkzeug muss er deshalb eine andere Lage erreichen als am fertigen Teil.',
    short: 'Nach dem Loslassen geht jeder Schenkel ein Stück zurück.',
  },
  'kon-mis-ut-eng': {
    detailed: 'Eine enge Toleranz macht das Teil teurer, ändert aber nichts an der Ursache. Such nach einer besseren Gestalt.',
    short: 'Eine enge Toleranz ändert nichts an der Ursache.',
  },
  'kon-mis-ut-abhilfe': {
    detailed: 'Vorsicht und Nacharbeit kosten bei jedem einzelnen Teil Zeit. Besser ändert man einmal die Zeichnung.',
    short: 'Besser einmal die Zeichnung ändern als jedes Teil nacharbeiten.',
  },
}
