import type { Explanation } from '../../quiz/types.ts'

// „Warum ist das falsch?“ je Denkfehler der Tätigkeit „Diagramme“ (Ids wie in diagramme.ts). Die Texte nennen die Regel,
// verraten aber nicht die Antwort einer Frage, in der der Denkfehler vorkommt.

const T = String.raw

export const DIAGRAMME_WHY: Readonly<Record<string, Explanation>> = {
  'phys-mis-dia-hoch-schnell': {
    detailed: T`Die Höhe der Kurve im $x$-$t$-Diagramm ist der Ort, also wie weit der Körper vom Nullpunkt entfernt ist. Wie schnell er ist, zeigt erst die Steigung: Ein Körper weit draußen kann stillstehen.`,
    short: 'Höhe ist der Ort, die Steigung das Tempo.',
  },
  'phys-mis-dia-xt-bahn': {
    detailed: T`Ein Diagramm ist kein Bild der Strecke. Die waagerechte Achse ist die Zeit, nicht ein Weg in der Landschaft. Die Kurve sagt nur, zu welcher Zeit der Körper an welchem Ort der Achse ist.`,
    short: 'Waagerecht ist die Zeit, nicht die Landschaft.',
  },
  'phys-mis-dia-fallend-bremst': {
    detailed: T`Im $x$-$t$-Diagramm heißt fallend: Der Ort wird kleiner, der Körper bewegt sich gegen die Achsrichtung. Ob er schneller oder langsamer wird, zeigt erst, ob die Kurve steiler oder flacher wird.`,
    short: 'Fallend heißt zurück, nicht langsamer.',
  },
  'phys-mis-dia-waagerecht-steht': {
    detailed: T`Im $v$-$t$-Diagramm ist die Höhe die Geschwindigkeit. Waagerecht heißt: Sie ändert sich nicht. Stillstand ist nur die Linie auf der Zeitachse selbst, wo $v = 0$ ist.`,
    short: T`Waagerecht im $v$-$t$-Diagramm: $v$ ändert sich nicht.`,
  },
  'phys-mis-dia-steigung-xt-a': {
    detailed: T`Die Steigung ist Änderung durch Zeitspanne. Im $x$-$t$-Diagramm ändert sich der Ort, Ort durch Zeit ist eine Geschwindigkeit. Die Beschleunigung ist die Steigung eine Stufe weiter, im $v$-$t$-Diagramm.`,
    short: 'Ort durch Zeit ist eine Geschwindigkeit.',
  },
  'phys-mis-dia-flaeche-vt-v': {
    detailed: T`Eine Fläche ist Höhe mal Breite. Im $v$-$t$-Diagramm ergibt das Geschwindigkeit mal Zeit, also eine Länge: Einheit $\mathrm{m/s} \cdot \mathrm{s} = \mathrm{m}$.`,
    short: 'Geschwindigkeit mal Zeit ist eine Länge.',
  },
  'phys-mis-dia-flaeche-at-weg': {
    detailed: T`Im $a$-$t$-Diagramm ist die Fläche Beschleunigung mal Zeit: Einheit $\mathrm{m/s^2} \cdot \mathrm{s} = \mathrm{m/s}$. Das ist eine Änderung der Geschwindigkeit, keine Länge.`,
    short: T`Einheit der Fläche: $\mathrm{m/s}$.`,
  },
  'phys-mis-dia-unter-achse-positiv': {
    detailed: T`Unter der Zeitachse ist der Wert negativ, also auch das Produkt mit der Zeit. Im $v$-$t$-Diagramm heißt das: Der Körper bewegt sich dort zurück, diese Strecke zählt für die Verschiebung negativ.`,
    short: 'Unter der Achse ist der Wert negativ.',
  },
  'phys-mis-dia-unter-achse-ort': {
    detailed: T`Das $v$-$t$-Diagramm zeigt die Geschwindigkeit, nicht den Ort. Ein negatives $v$ sagt nur die Richtung der Bewegung, nicht, wo der Körper ist.`,
    short: T`Das Vorzeichen von $v$ ist die Richtung, nicht der Ort.`,
  },
  'phys-mis-dia-schnitt-vt-ort': {
    detailed: T`Im $v$-$t$-Diagramm sind gleiche Höhen gleiche Geschwindigkeiten. Wo sich die Körper befinden, steht dort nicht; dafür braucht man die Flächen bis zu diesem Zeitpunkt oder ein $x$-$t$-Diagramm.`,
    short: 'Gleich hoch heißt gleich schnell, nicht am selben Ort.',
  },
  'phys-mis-dia-achse-steht': {
    detailed: T`Trifft die Kurve im $x$-$t$-Diagramm die Zeitachse, ist $x = 0$: Der Körper ist am Nullpunkt. Ob er steht oder umkehrt, zeigt die Steigung dort; schneidet die Kurve die Achse schräg, fährt er einfach durch.`,
    short: T`Auf der Zeitachse ist $x = 0$, nicht $v = 0$.`,
  },
  'phys-mis-dia-a-negativ-langsamer': {
    detailed: T`Ein negatives $a$ heißt nur: $v$ wird kleiner, also mehr in Richtung negativer Werte. Ist $v$ selbst schon negativ, wird der Betrag dabei größer, der Körper also schneller rückwärts. Langsamer wird er nur, wenn $v$ und $a$ verschiedene Vorzeichen haben.`,
    short: T`Langsamer nur, wenn $v$ und $a$ verschiedene Vorzeichen haben.`,
  },
  'phys-mis-dia-steil-schnell': {
    detailed: T`Im $v$-$t$-Diagramm ist die Höhe die Geschwindigkeit, die Steigung die Beschleunigung. Steil heißt: $v$ ändert sich schnell. Wer schneller ist, zeigt die Höhe.`,
    short: 'Steil heißt starke Beschleunigung, schnell zeigt die Höhe.',
  },
  'phys-mis-dia-kaestchen': {
    detailed: T`Ein Kästchen hat die Einheiten der Achsen: Breite mal Höhe, etwa $5\,\mathrm{s} \cdot 10\,\mathrm{km/h}$. Erst mit diesen Einheiten und dem Umrechnen wird aus der Zahl der Kästchen eine Größe.`,
    short: 'Ein Kästchen ist Breite mal Höhe, mit Einheiten.',
  },
  'phys-mis-dia-ohne-anfang': {
    detailed: T`Eine Fläche unter $a(t)$ gibt nur die Änderung $\Delta v$. Wie schnell der Körper am Ende ist, hängt auch davon ab, wie schnell er am Anfang war: $v = v_0 + \Delta v$.`,
    short: 'Die Fläche gibt nur die Änderung.',
  },
  'phys-mis-dia-weg-gleich-verschiebung': {
    detailed: 'Die Verschiebung ist der Abstand von Anfang und Ende mit Richtung, der Weg die ganze zurückgelegte Strecke. Kehrt ein Körper um, ist der Weg größer als der Betrag der Verschiebung.',
    short: 'Kehrt der Körper um, ist der Weg größer.',
  },
  'phys-mis-dia-umkehr-a-null': {
    detailed: T`Am Umkehrpunkt ist $v = 0$, aber $v$ ändert sich gerade weiter: von positiv nach negativ. Diese Änderung ist die Beschleunigung, sie ist dort nicht $0$. Im $v$-$t$-Diagramm: Die Kurve schneidet die Zeitachse, sie ist dort nicht waagerecht.`,
    short: T`Am Umkehrpunkt ist $v = 0$, $a$ nicht.`,
  },
  // Sekante und Tangente (Schritt 4a-2)
  'phys-mis-sek-sekante-ende': {
    detailed: 'Eine Sekante geht durch zwei Punkte der Kurve. Ihre Steigung gehört zur ganzen Zeitspanne dazwischen, sie ist das Mittel. Den Wert in einem einzelnen Moment gibt erst die Tangente dort. Wird der Körper immer schneller, ist er am Ende schneller als im Mittel.',
    short: 'Sekante: Mittel über die Zeitspanne, nicht der Wert am Ende.',
  },
  'phys-mis-sek-tangente-mittel': {
    detailed: 'Die Tangente berührt die Kurve in einem einzigen Punkt. Ihre Steigung ist der Wert in diesem Moment. Das Mittel seit dem Start ist die Steigung einer anderen Geraden: der Sekante vom Startpunkt zu diesem Punkt.',
    short: 'Tangente: Wert in einem Moment, kein Mittel.',
  },
  'phys-mis-sek-tangente-beliebig': {
    detailed: 'Durch einen Punkt gehen viele Geraden mit verschiedenen Steigungen. Tangente heißt nur die eine, die dort dieselbe Steigung wie die Kurve hat: Sie schmiegt sich an die Kurve an und berührt sie. Die anderen schneiden die Kurve schräg.',
    short: 'Nur eine Gerade hat dort die Steigung der Kurve.',
  },
  'phys-mis-sek-ort-durch-zeit': {
    detailed: T`$\frac{x}{t}$ ist die Steigung der Geraden vom Nullpunkt bis zum Punkt der Kurve, also ein Mittel über die ganze Zeit seit $t = 0$ (und nur, wenn der Körper bei $x = 0$ startet). Die Geschwindigkeit in einem Moment ist die Steigung der Tangente in diesem Punkt.`,
    short: T`$\frac{x}{t}$ ist ein Mittel, die Tangente gibt den Moment.`,
  },
  'phys-mis-sek-grenzwert-null': {
    detailed: T`Rücken die Punkte zusammen, werden $\Delta x$ und $\Delta t$ beide klein, aber im selben Maß. Ihr Verhältnis bleibt die Steigung, es wird nicht $0$. Die Sekante dreht sich dabei in die Lage der Tangente, deren Steigung die momentane Geschwindigkeit ist.`,
    short: 'Beide Teile schrumpfen zusammen, das Verhältnis bleibt.',
  },
  'phys-mis-sek-mittel-zwei-werte': {
    detailed: T`Das Mittel aus Anfangs- und Endgeschwindigkeit stimmt nur, wenn $v(t)$ eine Gerade ist, der Körper also gleichmäßig beschleunigt. Sonst gilt $\bar v = \frac{\Delta x}{\Delta t}$: die Fläche unter $v(t)$ durch die Zeit. Liegt die Kurve über der Geraden vom Anfang zum Ende, ist das Mittel größer.`,
    short: T`Nur bei gerader $v(t)$-Kurve; sonst Fläche durch Zeit.`,
  },
  'phys-mis-sek-steigt-schneller': {
    detailed: T`Steigt die Kurve im $x$-$t$-Diagramm, bewegt sich der Körper vorwärts. Schneller wird er nur, wenn die Kurve dabei steiler wird. Wird sie flacher, wird er langsamer, obwohl der Ort weiter wächst.`,
    short: 'Steigen heißt vorwärts, steiler werden heißt schneller.',
  },
  'phys-mis-sek-nie-gleich': {
    detailed: 'Ist die Kurve am Anfang steiler als die Sekante und am Ende flacher (oder umgekehrt), dann muss die Steigung dazwischen einmal genau die der Sekante sein: Dort ist die Tangente parallel zur Sekante. Ändert sich die Steigung ohne Knick, gibt es diesen Moment immer.',
    short: 'Irgendwo ist die Tangente parallel zur Sekante.',
  },
  'phys-mis-sek-mitte-immer': {
    detailed: T`Genau in der Mitte der Zeitspanne liegt der Moment nur, wenn die Beschleunigung konstant ist: $x(t)$ eine Parabel, $v(t)$ eine Gerade. Ändert sich die Beschleunigung, etwa beim Anfahren, liegt er woanders; man findet ihn dort, wo die Tangente parallel zur Sekante ist.`,
    short: 'Die Mitte stimmt nur bei gleichmäßiger Beschleunigung.',
  },
  'phys-mis-sek-mittel-groesser': {
    detailed: 'Wird ein Körper immer schneller, ist er am Anfang langsamer und am Ende schneller als im Mittel. Das Mittel liegt also unter dem Wert am Ende, nie darüber.',
    short: 'Beim Schneller-Werden liegt das Mittel unter dem Endwert.',
  },
}
