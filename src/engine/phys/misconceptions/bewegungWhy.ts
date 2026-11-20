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
    detailed: T`$v$ sagt, wie schnell ein Körper gerade ist, $a$, wie schnell sich das ändert. Auch in einem Augenblick mit $v = 0$ kann sich die Geschwindigkeit gerade ändern.`,
    short: T`$v = 0$ heißt nicht $a = 0$.`,
  },
  'phys-mis-a-negativ-bremsen': {
    detailed: T`Das Vorzeichen von $a$ sagt nur die Richtung auf der Achse. Langsamer wird ein Körper, wenn $a$ und $v$ entgegengesetzte Vorzeichen haben; haben sie dasselbe Vorzeichen, wird er schneller, auch wenn beide negativ sind.`,
    short: T`Bremsen: $a$ und $v$ mit verschiedenen Vorzeichen.`,
  },
  'phys-mis-a-in-bewegungsrichtung': {
    detailed: 'Die Beschleunigung zeigt in die Richtung, in die sich die Geschwindigkeit ändert. Wohin sich der Körper gerade bewegt, entscheidet das nicht allein.',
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
    detailed: T`Beim Beschleunigen wird der Körper immer schneller: In der zweiten Hälfte der Zeit kommt er weiter als in der ersten. Die Strecke wächst darum stärker als die Zeit.`,
    short: 'Die Strecke wächst stärker als die Zeit.',
  },
  'phys-mis-mittel-immer': {
    detailed: T`Der Mittelwert aus Anfangs- und Endgeschwindigkeit ist nicht bei jeder Bewegung die mittlere Geschwindigkeit: Mit einer Pause oder einem ungleichmäßigen Anfahren kommt etwas anderes heraus. Allgemein gilt $\bar v = \frac{\Delta x}{\Delta t}$.`,
    short: T`Allgemein gilt $\bar v = \frac{\Delta x}{\Delta t}$.`,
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
  // Freier Fall und senkrechter Wurf (Schritt 2a-3)
  'phys-mis-schwer-schneller': {
    detailed: T`Ohne Luftwiderstand wird jeder Körper gleich stark beschleunigt, mit $g$. Die Masse kommt in den Formeln des freien Falls gar nicht vor. Dass im Alltag eine Feder langsamer fällt als ein Stein, liegt an der Luft.`,
    short: 'Ohne Luft werden alle Körper gleich beschleunigt.',
  },
  'phys-mis-gipfel-a-null': {
    detailed: 'Wäre die Beschleunigung irgendwo $0$, bliebe die Geschwindigkeit dort gleich: Ein Körper, der im höchsten Punkt kurz ruht, bliebe dann oben hängen. Nach dem Abwurf wirkt die ganze Zeit dieselbe Gewichtskraft.',
    short: 'Mit $a = 0$ bliebe er oben hängen.',
  },
  'phys-mis-wurfkraft': {
    detailed: 'Nach dem Abwurf schiebt nichts mehr in Wurfrichtung. Der Körper bewegt sich weiter, weil er schon eine Geschwindigkeit hat; die Gewichtskraft nach unten ändert sie dabei gleichmäßig.',
    short: 'Nach dem Abwurf wirkt nur die Gewichtskraft.',
  },
  'phys-mis-g-geschwindigkeit': {
    detailed: T`$g$ ist eine Beschleunigung, keine Geschwindigkeit und keine Strecke: Lies die Einheit $\mathrm{m/s^2}$ als $\frac{\mathrm{m/s}}{\mathrm{s}}$. Wie schnell der Körper ist und wie tief er gefallen ist, hängt von der Fallzeit ab.`,
    short: T`$g$ ist eine Beschleunigung.`,
  },
  'phys-mis-unten-positiv': {
    detailed: 'Auf einer Achse sagt das Vorzeichen die Richtung: mit der Achse positiv, gegen sie negativ. Wie schnell der Körper ist, steckt im Betrag, nicht im Vorzeichen.',
    short: 'Das Vorzeichen sagt die Richtung.',
  },
  'phys-mis-geworfen-steiler': {
    detailed: T`Nach dem Abwurf wirkt auf jeden Körper nur die Gewichtskraft, egal wie er losgeflogen ist. Die Steigung der $v$-$t$-Geraden ist die Beschleunigung; der Wurf legt nur den Startwert fest.`,
    short: 'Der Wurf legt nur den Startwert fest.',
  },
  'phys-mis-steigen-kuerzer': {
    detailed: T`Beim Steigen und beim Fallen wirkt dieselbe Beschleunigung. Zeichne die $v$-$t$-Gerade: Sie fällt gleichmäßig, und die Flächen über und unter der $t$-Achse sagen, wann der Körper wieder an der Abwurfstelle ist.`,
    short: 'Steigen und Fallen: dieselbe Beschleunigung.',
  },
  'phys-mis-v-linear-hoehe': {
    detailed: T`Die Aufprallgeschwindigkeit ist $v = \sqrt{2\,g\,h}$: Die Höhe steht unter einer Wurzel. Ein Faktor bei der Höhe wirkt darum nur mit seiner Wurzel auf die Geschwindigkeit.`,
    short: T`$v$ wächst mit $\sqrt{h}$.`,
  },
  'phys-mis-negative-zeit-betrag': {
    detailed: 'Die Uhr startet beim Abwurf. Eine negative Lösung gehört zu einem Zeitpunkt davor, an dem der Körper noch gar nicht auf dieser Bahn war; auch ihr Betrag beschreibt nichts, was bei diesem Wurf passiert.',
    short: 'Negative Zeiten liegen vor dem Start.',
  },
  'phys-mis-zwei-loesungen': {
    detailed: 'Zwei positive Lösungen können beide stimmen, etwa beim Wurf nach oben: Unter dem Gipfel kommt der Körper zweimal durch jede Höhe. Ob eine Lösung zählt, prüft man an der Situation, nicht an ihrer Größe.',
    short: 'Jede Lösung an der Situation prüfen.',
  },
  'phys-mis-unten-schneller': {
    detailed: 'Verfolge den nach oben geworfenen Stein: Wie schnell ist er, wenn er auf dem Rückweg wieder an der Abwurfstelle vorbeikommt? Ab dort unterscheidet sich seine Bewegung nicht mehr von der des anderen.',
    short: 'Was gilt beim Vorbeiflug an der Abwurfstelle?',
  },
  // Einholen und Treffen (Schritt 2b-1)
  'phys-mis-relativ-summe': {
    detailed: 'Fahren beide in dieselbe Richtung, fährt der Vordere ein Stück weg, während der Hintere aufholt. Was der eine gewinnt, verliert er also teilweise wieder an den anderen. Nur wer sich entgegenkommt, verkürzt den Abstand gemeinsam.',
    short: 'In dieselbe Richtung fährt der Vordere davon.',
  },
  'phys-mis-relativ-differenz': {
    detailed: 'Kommen sich zwei Körper entgegen, nimmt jeder dem Abstand ein Stück weg: der eine von vorn, der andere von hinten. Beide Beiträge zählen zusammen.',
    short: 'Entgegen verkürzen beide den Abstand.',
  },
  'phys-mis-relativ-einer': {
    detailed: 'Der Abstand hängt davon ab, wo beide sind. Bewegt sich der zweite Körper, ändert auch er den Abstand, je nach Richtung mehr oder weniger. Beide Bewegungen gehören in die Rechnung.',
    short: 'Beide Bewegungen ändern den Abstand.',
  },
  'phys-mis-treffpunkt-mitte': {
    detailed: 'Bis zum Treffen sind beide gleich lange unterwegs. In derselben Zeit kommt der schnellere weiter; der Treffpunkt liegt darum näher am Start des langsameren. In der Mitte treffen sie sich nur bei gleicher Geschwindigkeit.',
    short: 'Gleiche Zeit, aber verschiedene Wege.',
  },
  'phys-mis-schnittpunkt-geschwindigkeit': {
    detailed: T`Im $x$-$t$-Diagramm ist die Geschwindigkeit die Steigung einer Kurve. Gleich schnell sind zwei Körper dort, wo ihre Kurven gleich steil sind; vergleiche, wie steil sie an einem Schnittpunkt sind.`,
    short: 'Geschwindigkeit ist die Steigung.',
  },
  'phys-mis-spaeter-start-t': {
    detailed: T`Beide Körper brauchen dieselbe Uhr. Wer erst bei $t_0$ startet, ist zur Zeit $t$ noch nicht so lange unterwegs, wie die Uhr anzeigt. Probe: Setze $t = t_0$ ein; dann muss er gerade an seinem Startpunkt sein.`,
    short: T`Probe mit $t = t_0$.`,
  },
  'phys-mis-eigene-uhr': {
    detailed: T`Gleichsetzen heißt: Zur selben Zeit am selben Ort. Das lässt sich nur vergleichen, wenn beide Orte von demselben Nullpunkt aus und beide Zeiten auf derselben Uhr gemessen werden. Ein späterer Start wird darum als $t_0$ eingerechnet, nicht mit einer eigenen Uhr.`,
    short: 'Selbe Zeit, selber Ort: eine Uhr, ein Nullpunkt.',
  },
  'phys-mis-einholen-gleich-schnell': {
    detailed: 'Wer von hinten einholt, ist kurz vorher noch hinten und kurz danach vorn. Das geht nur, wenn er in diesem Augenblick schneller ist. Gleich schnell heißt: Der Abstand ändert sich gerade nicht.',
    short: 'Einholen geht nur, wenn man schneller ist.',
  },
  'phys-mis-abstand-start': {
    detailed: 'Wer aus dem Stand anfährt, ist am Anfang langsamer als der andere, der schon fährt. Solange das so ist, wächst der Abstand weiter. Er schrumpft erst, wenn der Anfahrende schneller geworden ist.',
    short: 'Am Anfang ist der Anfahrende noch langsamer.',
  },
  'phys-mis-parabel-vor-start': {
    detailed: T`Die Formel $x = \frac{1}{2}\,a\,(t - t_0)^2$ beschreibt einen Körper, der bei $t_0$ aus dem Stand losfährt. Vorher steht er. Rechnerisch liefert die Parabel auch für frühere Zeiten Werte, aber zu keiner wirklichen Bewegung.`,
    short: 'Vor dem Start steht der Körper.',
  },
  'phys-mis-bremsen-rueckwaerts': {
    detailed: 'Die Formeln des Bremsens gelten nur bis zum Stillstand. Danach steht das Fahrzeug; die Rechnung ginge dagegen weiter, als ob es mit derselben Beschleunigung rückwärts führe.',
    short: 'Nach dem Stillstand gilt die Formel nicht mehr.',
  },
  // Bewegung in Abschnitten (Schritt 2b-2)
  'phys-mis-startwert-null': {
    detailed: 'Eine Bewegung beginnt an der Grenze zweier Abschnitte nicht von vorn. Frage dich: Wo ist der Körper in diesem Augenblick, und wie schnell ist er da gerade?',
    short: 'An der Grenze beginnt nichts von vorn.',
  },
  'phys-mis-v-springt': {
    detailed: 'Damit die Geschwindigkeit in einem Augenblick springt, bräuchte es einen Stoß. Ohne Stoß ändert sie sich nur allmählich, auch wenn sich die Beschleunigung schlagartig ändert.',
    short: 'Ohne Stoß springt die Geschwindigkeit nicht.',
  },
  'phys-mis-a-stetig': {
    detailed: T`Die Beschleunigung hängt an den Kräften, und die können sich schlagartig ändern: Antrieb aus, Bremse an, Schirm auf. Im $a$-$t$-Diagramm sind die Grenzen der Abschnitte darum oft Stufen.`,
    short: 'Kräfte können sich schlagartig ändern.',
  },
  'phys-mis-at-wie-vt': {
    detailed: T`Das $a$-$t$-Diagramm zeigt, wie schnell sich $v$ ändert, nicht $v$ selbst. Überlege für jeden Abschnitt: Ändert sich $v$ gleichmäßig, gar nicht oder in die andere Richtung?`,
    short: T`$a$ zeigt die Änderung von $v$, nicht $v$.`,
  },
  'phys-mis-bremsen-immer-negativ': {
    detailed: T`Das Vorzeichen von $a$ hängt an der Achse: Zeigt die Änderung der Geschwindigkeit in Achsrichtung, ist $a$ positiv. Langsamer werden heißt nur, dass der Betrag von $v$ kleiner wird. Überlege, in welche Richtung sich $v$ dabei ändert.`,
    short: T`Das Vorzeichen von $a$ richtet sich nach der Achse.`,
  },
  'phys-mis-sinken-beschleunigt': {
    detailed: T`Ob ein Körper beschleunigt wird, siehst du daran, ob sich seine Geschwindigkeit ändert, nicht daran, ob er sich bewegt oder ob die Schwerkraft wirkt. Am offenen Schirm wirkt außer der Schwerkraft auch der Luftwiderstand.`,
    short: 'Beschleunigung heißt: Die Geschwindigkeit ändert sich.',
  },
  'phys-mis-brennschluss-gipfel': {
    detailed: 'Beim Brennschluss bewegt sich die Rakete schnell nach oben. Sie kehrt erst um, wenn die Schwerkraft diese Geschwindigkeit ganz aufgezehrt hat, und das dauert eine Weile.',
    short: 'Beim Brennschluss ist sie noch schnell nach oben unterwegs.',
  },
  'phys-mis-ohne-antrieb-gleichfoermig': {
    detailed: 'Ohne Antrieb fehlt nur eine Kraft. Die Schwerkraft wirkt weiter und ändert die Geschwindigkeit, beim Steigen wie beim Fallen.',
    short: 'Die Schwerkraft wirkt weiter.',
  },
  'phys-mis-aufprall-wie-brennschluss': {
    detailed: 'Ohne Antrieb ist ein Körper beim Fallen nur auf derselben Höhe so schnell wie beim Steigen. Der Brennschluss liegt aber über dem Boden, und bis zum Boden fällt die Rakete weiter.',
    short: 'Der Boden liegt tiefer als der Brennschluss.',
  },
  'phys-mis-groessere-grenze': {
    detailed: 'Zwei Grenzen gelten zugleich, und jede muss eingehalten werden. Die Vorgabe der Strecke sagt, wie schnell man darf, der Höchstwert des Fahrzeugs, wie schnell es kann.',
    short: 'Jede Grenze muss eingehalten werden.',
  },
  'phys-mis-angaben-passen': {
    detailed: 'Eine Aufgabe kann mehr Angaben enthalten, als man braucht, und die können sich widersprechen. Rechne nach, ob sie zusammenpassen, bevor du eine davon benutzt.',
    short: 'Angaben nachprüfen, bevor man sie benutzt.',
  },
  'phys-mis-rampen-ohne-strecke': {
    detailed: T`Auch beim Anfahren und Bremsen bewegt sich das Fahrzeug, nur langsamer als mit voller Geschwindigkeit. Im $v$-$t$-Diagramm sind das Flächen wie alle anderen, und sie zählen zur Strecke.`,
    short: 'Auch Anfahren und Bremsen kommen voran.',
  },
  'phys-mis-grenzen-verrechnet': {
    detailed: 'Eine Grenze ist ein Höchstwert, den man nicht überschreiten darf oder kann. Zwei Grenzen rechnet man nicht zusammen; man prüft jede für sich.',
    short: 'Jede Grenze für sich prüfen.',
  },
  // Bewegungsfunktionen (Schritt 2b-3)
  'phys-mis-mittel-gleich-momentan': {
    detailed: T`Die momentane Geschwindigkeit gilt in einem Augenblick: die Steigung der Tangente im $x$-$t$-Diagramm, der Wert von $v(t)$. Die mittlere fasst eine ganze Zeitspanne zusammen: Verschiebung durch Zeitspanne, die Steigung der Sekante. Nur bei gleichförmiger Bewegung sind beide gleich.`,
    short: 'Tangente und Sekante sind verschieden.',
  },
  'phys-mis-ableitung-a': {
    detailed: T`Einmal abgeleitet gibt der Ort die Geschwindigkeit, $v = \dot x$. Erst die Ableitung der Geschwindigkeit ist die Beschleunigung, $a = \dot v = \ddot x$: zweimal ableiten.`,
    short: T`Einmal ableiten gibt $v$, zweimal $a$.`,
  },
  'phys-mis-ableiten-integrieren': {
    detailed: T`Die Geschwindigkeit ist die Änderungsrate des Orts, also seine Ableitung. Integrieren geht den umgekehrten Weg: von der Geschwindigkeit zurück zum Ort, wie die Fläche unter $v(t)$.`,
    short: T`Von $x$ zu $v$ ableiten, zurück integrieren.`,
  },
  'phys-mis-koeffizient-a': {
    detailed: T`In $x(t) = x_0 + v_0\,t + \frac{1}{2}\,a\,t^2$ steht vor $t^2$ die halbe Beschleunigung. Zweimal ableiten zeigt es: Aus $c\,t^2$ wird $2\,c\,t$, dann $2\,c$.`,
    short: T`Vor $t^2$ steht $\frac{a}{2}$.`,
  },
  'phys-mis-konstante-egal': {
    detailed: 'Die Geschwindigkeit sagt nur, wie sich der Ort ändert. Wo der Körper startet, steckt allein in der Konstante. Ohne sie gälte die Bewegungsgleichung nur für einen Start am Nullpunkt.',
    short: 'Die Konstante ist der Startwert.',
  },
  'phys-mis-startwerte-vertauscht': {
    detailed: T`Die Konstante hat die Einheit der Größe, zu der man integriert: Beim Integrieren von $v(t)$ zum Ort ist das ein Ort, der Startort $x_0$. Die Startgeschwindigkeit $v_0$ kommt beim Integrieren von $a(t)$ zu $v(t)$ dazu.`,
    short: 'Die Konstante hat die Einheit der neuen Größe.',
  },
  'phys-mis-gerade-ursprung': {
    detailed: T`Durch den Nullpunkt geht die Gerade nur, wenn der Körper bei $t = 0$ am Nullpunkt der Achse war. Wo der Nullpunkt liegt, legt man selbst fest; der Körper kann bei $t = 0$ überall sein.`,
    short: 'Der Startort muss nicht 0 sein.',
  },
  'phys-mis-achsenabschnitt-steigung': {
    detailed: T`Im $x$-$t$-Diagramm ist die Steigung der Geraden die Geschwindigkeit und der Achsenabschnitt der Startort bei $t = 0$. Die Einheiten zeigen es: Der Achsenabschnitt hat die Einheit von $x$, also $\mathrm{m}$.`,
    short: 'Steigung = Geschwindigkeit, Achsenabschnitt = Startort.',
  },
  'phys-mis-ort-gleich-tempo': {
    detailed: T`Der Ort sagt, wo ein Körper ist, die Geschwindigkeit, wie schnell sich das ändert. Ein Körper kann weit weg vom Nullpunkt stillstehen. Im $x$-$t$-Diagramm ist die Geschwindigkeit die Steigung, nicht die Höhe der Kurve.`,
    short: 'Geschwindigkeit ist Steigung, nicht Höhe.',
  },
  'phys-mis-a-v-durch-t': {
    detailed: T`$\frac{v}{t}$ ist höchstens die mittlere Beschleunigung seit einem Start aus dem Stand. Ändert sich die Beschleunigung oder war der Körper schon unterwegs, gilt das nicht. Die Beschleunigung zu einer Zeit ist die Ableitung $a(t) = \dot v(t)$.`,
    short: T`$a(t) = \dot v(t)$.`,
  },
  'phys-mis-umkehr-nullpunkt': {
    detailed: T`Den Nullpunkt der Achse legt man selbst fest; der Körper weiß davon nichts. Er kehrt dort um, wo seine Geschwindigkeit das Vorzeichen wechselt: $v = 0$.`,
    short: T`Umkehr heißt $v = 0$, nicht $x = 0$.`,
  },
  'phys-mis-weg-gleich-verschiebung': {
    detailed: 'Die Verschiebung vergleicht nur Anfang und Ende; was ein Körper zurückfährt, zieht sie wieder ab. Der Weg zählt jedes Stück voll. Mit einer Umkehr ist der Weg darum länger als der Betrag der Verschiebung.',
    short: 'Mit Umkehr ist der Weg länger.',
  },
  'phys-mis-flaeche-hoehe': {
    detailed: T`Im $v$-$t$-Diagramm ist die Strecke die Fläche unter der Kurve: in jedem Abschnitt Höhe mal Breite (beim Anfahren und Bremsen ein Dreieck), nicht die Höhe allein.`,
    short: 'Strecke ist Fläche, nicht Höhe.',
  },
}
