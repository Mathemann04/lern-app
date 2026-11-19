import type { Explanation } from '../../quiz/types.ts'

// „Warum ist das falsch?“ je Denkfehler der Tätigkeit „Bewegungen“ (Ids wie in bewegung.ts). Die Texte nennen die Regel,
// verraten aber nicht die Antwort einer Frage, in der der Denkfehler vorkommt.

const T = String.raw

export const BEWEGUNG_WHY: Readonly<Record<string, Explanation>> = {
  'phys-mis-gleichfoermig-beschleunigt': {
    detailed: 'Nimmt die Geschwindigkeit gleichmäßig zu, ist die Bewegung gleichmäßig beschleunigt. Gleichförmig ist enger gefasst: Dort ändert sich die Geschwindigkeit gar nicht, die Beschleunigung ist $0$.',
    short: 'Gleichförmig: Die Geschwindigkeit ändert sich nicht.',
  },
  'phys-mis-mittel-arithmetisch': {
    detailed: T`Die mittlere Geschwindigkeit ist Verschiebung durch Gesamtzeit, $\bar v = \frac{\Delta x}{\Delta t}$. Jeder Abschnitt zählt so viel, wie er dauert. Der einfache Mittelwert der Geschwindigkeiten würde jeden Abschnitt gleich zählen, auch wenn er viel kürzer oder länger dauert.`,
    short: 'Jeder Abschnitt zählt so viel, wie er dauert.',
  },
  'phys-mis-pause-zaehlt-nicht': {
    detailed: 'Die Uhr läuft auch während einer Pause weiter, und die mittlere Geschwindigkeit teilt durch die ganze Zeit vom Start bis zum Ende. Eine Pause verlängert diese Zeit, ohne dass der Körper vorankommt.',
    short: 'Die ganze Zeit vom Start bis zum Ende zählt.',
  },
  'phys-mis-mittel-zwischen': {
    detailed: 'Mit Pausen oder mit einem Rückweg kann die mittlere Geschwindigkeit kleiner sein als jede Geschwindigkeit, mit der der Körper gefahren ist, bis hin zu $0$. Sie misst, wie weit er am Ende vom Start entfernt ist, bezogen auf die ganze Zeit.',
    short: 'Pausen und Rückwege machen sie kleiner, bis $0$.',
  },
  'phys-mis-mittel-weg': {
    detailed: T`Weg durch Zeit ist das mittlere Tempo, ein Skalar. Die mittlere Geschwindigkeit ist ein Vektor: Verschiebung durch Zeit, $\bar v = \frac{\Delta x}{\Delta t}$. Bei einem Rückweg zieht die Verschiebung ab, was der Weg dazuzählt.`,
    short: 'Mittlere Geschwindigkeit: Verschiebung, nicht Weg.',
  },
  'phys-mis-mittel-null-stand': {
    detailed: 'Die mittlere Geschwindigkeit ist $0$, wenn der Körper am Ende wieder am Start ist. Dazwischen kann er weit gefahren sein: Das zeigt erst das mittlere Tempo, Weg durch Zeit.',
    short: 'Null heißt nur: am Ende wieder am Start.',
  },
  'phys-mis-negativ-langsamer': {
    detailed: 'Ob ein Körper schneller oder langsamer wird, sagt die Beschleunigung, nicht das Vorzeichen der Geschwindigkeit. Ein Körper kann mit negativer Geschwindigkeit schneller werden und mit positiver bremsen.',
    short: 'Schneller oder langsamer sagt die Beschleunigung.',
  },
  'phys-mis-v-negativ-ort': {
    detailed: T`Wo der Körper ist, sagt der Ort $x$; wohin er sich bewegt, sagt die Geschwindigkeit $v$. Ein Körper rechts vom Nullpunkt kann sich nach links bewegen und umgekehrt.`,
    short: T`Der Ort sagt $x$, die Richtung sagt $v$.`,
  },
  'phys-mis-ursprung-start': {
    detailed: 'Den Nullpunkt und die Richtung der Achse wählt man frei, zum Beispiel so, dass die Rechnung einfach wird. Wichtig ist nur, sie einmal festzulegen und dann in der ganzen Aufgabe beizubehalten. Liegt der Start woanders, steht er als Startort in der Ortsfunktion.',
    short: 'Nullpunkt frei wählen, dann beibehalten.',
  },
  'phys-mis-proportional-falsch': {
    detailed: T`Aus $s = v \cdot t$ folgt $t = \frac{s}{v}$: Bei gleicher Strecke stehen Zeit und Geschwindigkeit im umgekehrten Verhältnis. Wer schneller fährt, ist früher da.`,
    short: 'Schneller heißt: kürzere Zeit.',
  },
  'phys-mis-quadratisch': {
    detailed: T`In $t = \frac{s}{v}$ steht die Geschwindigkeit ohne Quadrat. Ein Viertel käme nur heraus, wenn $v$ im Quadrat vorkäme, wie beim Bremsweg einer gebremsten Bewegung.`,
    short: T`In $t = \frac{s}{v}$ steht kein Quadrat.`,
  },
  'phys-mis-geschw-zahl': {
    detailed: T`Die Zahl allein sagt nichts, solange die Einheiten verschieden sind: $1\,\mathrm{m/s}$ sind $3{,}6\,\mathrm{km/h}$, eine Zahl in $\mathrm{km/h}$ ist also gut dreimal so groß wie dieselbe Geschwindigkeit in $\mathrm{m/s}$. Rechne zum Vergleichen alles in dieselbe Einheit um.`,
    short: 'Erst in dieselbe Einheit umrechnen, dann vergleichen.',
  },
  'phys-mis-uhrzeit-einsetzen': {
    detailed: T`In der Ortsfunktion zählt $t$ ab dem Zeitpunkt, an dem der Körper am Startort ist. Eingesetzt wird die Zeitspanne seit diesem Zeitpunkt, also Uhrzeit minus Startzeit.`,
    short: 'Die Zeit zählt ab dem Start.',
  },
  'phys-mis-ort-weg': {
    detailed: T`Der Ort $x$ ist der Abstand vom Nullpunkt der Achse, mit Vorzeichen. Wie weit der Körper gefahren ist, hängt davon ab, wo er gestartet ist, und bei einem Rückweg auch davon, wie oft er umgekehrt ist.`,
    short: 'Der Ort zählt vom Nullpunkt, nicht vom Start.',
  },
  'phys-mis-masse-noetig': {
    detailed: T`Für Strecke, Zeit und Geschwindigkeit braucht man keine Masse: $t = \frac{s}{v}$ gilt für ein Blatt Papier wie für einen Güterzug. Die Masse spielt erst eine Rolle, wenn nach Kräften gefragt ist.`,
    short: 'Die Masse kommt erst bei Kräften ins Spiel.',
  },
}
