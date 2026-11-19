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
  // Beschleunigen und Bremsen (Schritt 2a-2)
  'phys-mis-a-gross-schnell': {
    detailed: T`Die Beschleunigung sagt, wie schnell sich die Geschwindigkeit ändert, nicht wie groß sie ist. Ein Auto, das an der Ampel anfährt, hat eine große Beschleunigung bei kleiner Geschwindigkeit; ein ICE auf freier Strecke ist sehr schnell, mit $a = 0$.`,
    short: T`$a$ sagt, wie schnell sich $v$ ändert.`,
  },
  'phys-mis-v-null-a-null': {
    detailed: T`$v$ sagt, wie schnell ein Körper gerade ist, $a$, wie schnell sich das ändert. Im Augenblick des Anfahrens oder in einem Umkehrpunkt ist $v = 0$, aber die Geschwindigkeit ändert sich gerade: $a \neq 0$.`,
    short: T`$v = 0$ heißt nicht $a = 0$.`,
  },
  'phys-mis-a-negativ-bremsen': {
    detailed: T`Das Vorzeichen von $a$ sagt nur die Richtung auf der Achse. Langsamer wird ein Körper, wenn $a$ und $v$ entgegengesetzte Vorzeichen haben; haben sie dasselbe Vorzeichen, wird er schneller, auch wenn beide negativ sind.`,
    short: T`Bremsen: $a$ und $v$ mit verschiedenen Vorzeichen.`,
  },
  'phys-mis-a-in-bewegungsrichtung': {
    detailed: 'Die Beschleunigung zeigt in die Richtung, in die sich die Geschwindigkeit ändert. Wird ein Körper schneller, ist das die Bewegungsrichtung; bremst er, zeigt sie gegen die Bewegung; in einer Kurve zeigt sie zur Seite.',
    short: 'Die Beschleunigung zeigt, wohin sich die Geschwindigkeit ändert.',
  },
  'phys-mis-bremsweg-linear': {
    detailed: T`Wer schneller fährt, bremst länger und ist dabei im Mittel auch schneller: Beides verlängert den Bremsweg. Darum steht die Geschwindigkeit im Quadrat in $s_B = \frac{v_0^2}{2\,|a|}$.`,
    short: T`$s_B = \frac{v_0^2}{2\,|a|}$: Die Geschwindigkeit steht im Quadrat.`,
  },
  'phys-mis-bremszeit-quadratisch': {
    detailed: T`Bei gleicher Verzögerung nimmt die Geschwindigkeit in jeder Sekunde um gleich viel ab. Die Bremszeit ist darum $t_B = \frac{v_0}{|a|}$, ohne Quadrat. Ins Quadrat kommt die Geschwindigkeit erst beim Bremsweg.`,
    short: T`$t_B = \frac{v_0}{|a|}$: kein Quadrat.`,
  },
  'phys-mis-bremsweg-nur-v': {
    detailed: T`Der Bremsweg hängt von der Geschwindigkeit und von der Verzögerung ab: $s_B = \frac{v_0^2}{2\,|a|}$. Auf nasser Straße oder mit schwachen Bremsen kann ein langsameres Fahrzeug einen längeren Bremsweg haben als ein schnelleres. Vergleiche $\frac{v_0^2}{2\,|a|}$, nicht nur $v_0$.`,
    short: 'Auch die Verzögerung zählt.',
  },
  'phys-mis-weg-linear-zeit': {
    detailed: T`Beim Beschleunigen wird der Körper immer schneller: In der zweiten Hälfte der Zeit kommt er weiter als in der ersten. Die Strecke wächst darum stärker als die Zeit, $s = \frac{1}{2}\,a\,t^2$.`,
    short: T`Aus dem Stand: $s = \frac{1}{2}\,a\,t^2$.`,
  },
  'phys-mis-mittel-immer': {
    detailed: T`$\bar v = \frac{v_0 + v}{2}$ gilt nur, wenn die Beschleunigung die ganze Zeit gleich bleibt: Dann wächst $v$ gleichmäßig, und die Fläche unter der $v$-$t$-Kurve ist ein Trapez. Mit Pausen oder ungleichmäßigem Beschleunigen gilt allgemein nur $\bar v = \frac{\Delta x}{\Delta t}$.`,
    short: 'Nur bei konstanter Beschleunigung.',
  },
  'phys-mis-stand-a-null': {
    detailed: T`„Aus dem Stand“ sagt etwas über die Geschwindigkeit am Anfang: $v_0 = 0$. Die Beschleunigung ist dabei nicht $0$, sonst käme der Körper nie in Bewegung.`,
    short: T`Aus dem Stand: $v_0 = 0$, nicht $a = 0$.`,
  },
  'phys-mis-anhalteweg-quadratisch': {
    detailed: 'Der Anhalteweg besteht aus Reaktionsweg und Bremsweg. Nur der Bremsweg hängt vom Quadrat der Geschwindigkeit ab; in der Reaktionszeit fährt man gleichförmig, der Reaktionsweg wächst einfach mit der Geschwindigkeit.',
    short: 'Reaktionsweg und Bremsweg wachsen verschieden.',
  },
  'phys-mis-reaktion-fest': {
    detailed: T`Gleich bleibt die Reaktionszeit, nicht der Reaktionsweg. In dieser Zeit fährt man gleichförmig weiter: $s_R = v_0 \cdot t_R$. Wer schneller fährt, kommt in derselben Zeit weiter.`,
    short: T`$s_R = v_0 \cdot t_R$ wächst mit $v_0$.`,
  },
  'phys-mis-kmh-pro-s': {
    detailed: T`$\mathrm{km/h}$ und $\mathrm{m/s}$ sind verschiedene Einheiten: Erst die Geschwindigkeit in $\mathrm{m/s}$ umrechnen, dann durch die Zeit teilen. $1\,\frac{\mathrm{km/h}}{\mathrm{s}}$ sind nur $\frac{1}{3{,}6}\,\mathrm{m/s^2}$.`,
    short: T`Erst $\mathrm{km/h}$ in $\mathrm{m/s}$ umrechnen.`,
  },
}
