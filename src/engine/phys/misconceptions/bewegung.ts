import type { MisconceptionName } from '../../quiz/types.ts'

// Typische Denkfehler der Tätigkeit „Bewegungen“ (M10 Schritt 2a): Name und falsche Aussage (für Fehlerstatistik und
// Lernkarten). Die Erklärungen stehen in bewegungWhy.ts. Vorsilbe „phys-mis-“.

const T = String.raw

export const BEWEGUNG_MISCONCEPTIONS: readonly MisconceptionName[] = [
  // Gleichförmige Bewegung (Schritt 2a-1)
  { id: 'phys-mis-gleichfoermig-beschleunigt', name: 'Gleichförmig mit gleichmäßig beschleunigt verwechselt', wrongText: 'Gleichförmig heißt: Die Geschwindigkeit nimmt gleichmäßig zu.' },
  { id: 'phys-mis-mittel-arithmetisch', name: 'Mittlere Geschwindigkeit als Mittelwert der Geschwindigkeiten', wrongText: 'Die mittlere Geschwindigkeit ist immer der Mittelwert der Geschwindigkeiten.' },
  { id: 'phys-mis-pause-zaehlt-nicht', name: 'Pausen bei der mittleren Geschwindigkeit nicht mitgezählt', wrongText: 'Pausen zählen bei der mittleren Geschwindigkeit nicht mit.' },
  { id: 'phys-mis-mittel-zwischen', name: 'Mittlere Geschwindigkeit immer zwischen kleinster und größter', wrongText: 'Die mittlere Geschwindigkeit liegt immer zwischen der kleinsten und der größten Geschwindigkeit.' },
  { id: 'phys-mis-mittel-weg', name: 'Mittlere Geschwindigkeit als Weg durch Zeit', wrongText: 'Die mittlere Geschwindigkeit ist immer der Weg durch die Zeit, auch bei Hin- und Rückweg.' },
  { id: 'phys-mis-mittel-null-stand', name: 'Mittlere Geschwindigkeit $0$ als Stillstand gelesen', wrongText: 'Ist die mittlere Geschwindigkeit $0$, hat sich der Körper die ganze Zeit nicht bewegt.' },
  { id: 'phys-mis-negativ-langsamer', name: 'Negative Geschwindigkeit als Bremsen gelesen', wrongText: 'Eine negative Geschwindigkeit heißt, dass der Körper langsamer wird.' },
  { id: 'phys-mis-v-negativ-ort', name: 'Negative Geschwindigkeit als Ort links vom Nullpunkt', wrongText: 'Eine negative Geschwindigkeit heißt, dass der Körper links vom Nullpunkt ist.' },
  { id: 'phys-mis-ursprung-start', name: 'Nullpunkt der Achse muss am Start liegen', wrongText: 'Der Nullpunkt der Achse muss dort liegen, wo der Körper startet.' },
  { id: 'phys-mis-proportional-falsch', name: 'Bei doppelter Geschwindigkeit doppelte Zeit', wrongText: 'Bei doppelter Geschwindigkeit braucht man für dieselbe Strecke doppelt so lange.' },
  { id: 'phys-mis-quadratisch', name: 'Bei gleichförmiger Bewegung quadratisch gerechnet', wrongText: 'Bei doppelter Geschwindigkeit braucht man für dieselbe Strecke nur ein Viertel der Zeit.' },
  { id: 'phys-mis-geschw-zahl', name: 'Geschwindigkeiten nur an der Zahl verglichen', wrongText: 'Von zwei Geschwindigkeiten ist die mit der größeren Zahl die größere, egal in welcher Einheit.' },
  { id: 'phys-mis-uhrzeit-einsetzen', name: T`Uhrzeit für $t$ eingesetzt`, wrongText: T`In $x(t) = x_0 + v\,t$ setzt man für $t$ die Uhrzeit ein.` },
  { id: 'phys-mis-ort-weg', name: 'Ort für den zurückgelegten Weg gehalten', wrongText: T`Der Ort $x$ gibt immer an, wie weit der Körper schon gefahren ist.` },
  { id: 'phys-mis-masse-noetig', name: 'Masse für Strecke, Zeit und Geschwindigkeit gebraucht', wrongText: 'Wie lange ein Körper für eine Strecke braucht, hängt bei gleicher Geschwindigkeit von seiner Masse ab.' },
  // Beschleunigen und Bremsen (Schritt 2a-2)
  { id: 'phys-mis-a-gross-schnell', name: 'Große Beschleunigung mit großer Geschwindigkeit verwechselt', wrongText: 'Ein Körper mit großer Beschleunigung ist auch schnell.' },
  { id: 'phys-mis-v-null-a-null', name: T`Wo $v = 0$ ist, auch $a = 0$`, wrongText: 'Wenn die Geschwindigkeit $0$ ist, ist auch die Beschleunigung $0$.' },
  { id: 'phys-mis-a-negativ-bremsen', name: 'Negative Beschleunigung heißt immer langsamer werden', wrongText: 'Eine negative Beschleunigung heißt immer, dass der Körper langsamer wird.' },
  { id: 'phys-mis-a-in-bewegungsrichtung', name: 'Beschleunigung zeigt immer in Bewegungsrichtung', wrongText: 'Die Beschleunigung zeigt immer in die Richtung, in die sich der Körper bewegt.' },
  { id: 'phys-mis-bremsweg-linear', name: 'Bei doppelter Geschwindigkeit doppelter Bremsweg', wrongText: 'Bei doppelter Geschwindigkeit ist der Bremsweg doppelt so lang.' },
  { id: 'phys-mis-bremszeit-quadratisch', name: 'Bremszeit wächst mit dem Quadrat der Geschwindigkeit', wrongText: 'Bei doppelter Geschwindigkeit dauert das Bremsen viermal so lange.' },
  { id: 'phys-mis-bremsweg-nur-v', name: 'Bremsweg nur nach der Geschwindigkeit beurteilt', wrongText: 'Wer schneller fährt, hat immer den längeren Bremsweg.' },
  { id: 'phys-mis-weg-linear-zeit', name: 'Aus dem Stand: doppelte Zeit, doppelter Weg', wrongText: 'Aus dem Stand kommt ein Körper in der doppelten Zeit doppelt so weit.' },
  { id: 'phys-mis-mittel-immer', name: T`$\bar v = \frac{v_0 + v}{2}$ bei jeder Bewegung`, wrongText: 'Die mittlere Geschwindigkeit ist immer der Mittelwert von Anfangs- und Endgeschwindigkeit.' },
  { id: 'phys-mis-stand-a-null', name: T`„Aus dem Stand“ als $a = 0$ gelesen`, wrongText: '„Aus dem Stand“ heißt: Am Anfang ist die Beschleunigung $0$.' },
  { id: 'phys-mis-anhalteweg-quadratisch', name: 'Ganzer Anhalteweg mit dem Quadrat der Geschwindigkeit', wrongText: 'Bei doppelter Geschwindigkeit wird auch der ganze Anhalteweg viermal so lang.' },
  { id: 'phys-mis-reaktion-fest', name: 'Reaktionsweg unabhängig von der Geschwindigkeit', wrongText: 'Der Reaktionsweg ist immer gleich lang, egal wie schnell man fährt.' },
  { id: 'phys-mis-kmh-pro-s', name: T`$\mathrm{km/h}$ pro Sekunde als $\mathrm{m/s^2}$ gelesen`, wrongText: T`$\mathrm{km/h}$ pro Sekunde ist dasselbe wie $\mathrm{m/s^2}$.` },
  // Freier Fall und senkrechter Wurf (Schritt 2a-3)
  { id: 'phys-mis-schwer-schneller', name: 'Schwere Körper fallen schneller', wrongText: 'Ohne Luftwiderstand fällt ein schwerer Körper schneller als ein leichter.' },
  { id: 'phys-mis-gipfel-a-null', name: T`Im höchsten Punkt ist $a = 0$`, wrongText: 'Im höchsten Punkt eines Wurfs ist die Beschleunigung $0$.' },
  { id: 'phys-mis-wurfkraft', name: 'Nach dem Abwurf wirkt eine Kraft in Wurfrichtung', wrongText: 'Solange ein geworfener Körper steigt, wirkt auf ihn eine Kraft nach oben, die nach und nach nachlässt.' },
  { id: 'phys-mis-g-geschwindigkeit', name: T`$g$ als Geschwindigkeit oder Strecke gelesen`, wrongText: T`Im freien Fall ist ein Körper immer $9{,}81\,\mathrm{m/s}$ schnell.` },
  { id: 'phys-mis-unten-positiv', name: 'Geschwindigkeit nach unten positiv (Achse nach oben)', wrongText: 'Auf einer Achse nach oben ist die Geschwindigkeit eines fallenden oder nach unten geworfenen Körpers positiv.' },
  { id: 'phys-mis-geworfen-steiler', name: 'Geworfener Körper wird stärker beschleunigt', wrongText: T`Ein geworfener Körper hat eine steilere $v$-$t$-Gerade als ein fallen gelassener.` },
  { id: 'phys-mis-steigen-kuerzer', name: 'Steigen und Zurückfallen dauern verschieden lang', wrongText: 'Ohne Luftwiderstand dauert das Steigen kürzer als das Zurückfallen zur Abwurfstelle.' },
  { id: 'phys-mis-v-linear-hoehe', name: 'Aufprallgeschwindigkeit wächst wie die Fallhöhe', wrongText: 'Aus doppelter Höhe trifft ein Körper mit doppelter Geschwindigkeit auf.' },
  { id: 'phys-mis-negative-zeit-betrag', name: 'Negative Lösung als Zeit mit Betrag genommen', wrongText: 'Kommt für eine Zeit eine negative Lösung heraus, nimmt man einfach ihren Betrag.' },
  { id: 'phys-mis-zwei-loesungen', name: 'Von zwei positiven Lösungen ist immer eine falsch', wrongText: 'Hat die quadratische Gleichung zwei positive Lösungen, ist eine davon ein Rechenfehler.' },
  { id: 'phys-mis-unten-schneller', name: 'Nach unten geworfen trifft schneller auf als nach oben geworfen', wrongText: 'Von einer Brücke gleich schnell geworfen, trifft ein nach unten geworfener Stein schneller auf als ein nach oben geworfener.' },
  { id: 'phys-mis-bremsen-rueckwaerts', name: 'Formeln des Bremsens auch nach dem Stillstand', wrongText: 'Die Formeln des Bremsens gelten auch nach dem Stillstand weiter.' },
  // Einholen und Treffen (Schritt 2b-1)
  { id: 'phys-mis-relativ-summe', name: 'Hintereinander mit der Summe der Geschwindigkeiten gerechnet', wrongText: 'Auch wenn zwei Körper in dieselbe Richtung fahren, kommen sie sich mit der Summe ihrer Geschwindigkeiten näher.' },
  { id: 'phys-mis-relativ-differenz', name: 'Entgegen mit dem Unterschied der Geschwindigkeiten gerechnet', wrongText: 'Kommen sich zwei Körper entgegen, zählt nur der Unterschied ihrer Geschwindigkeiten.' },
  { id: 'phys-mis-relativ-einer', name: 'Nur die Geschwindigkeit eines Körpers zählt', wrongText: 'Wie schnell sich der Abstand zweier Körper ändert, hängt nur vom schnelleren ab.' },
  { id: 'phys-mis-treffpunkt-mitte', name: 'Treffpunkt immer in der Mitte', wrongText: 'Zwei Körper, die gleichzeitig aufeinander zu starten, treffen sich immer in der Mitte.' },
  { id: 'phys-mis-schnittpunkt-geschwindigkeit', name: T`Schnittpunkt im $x$-$t$-Diagramm als gleiche Geschwindigkeit gelesen`, wrongText: T`Schneiden sich zwei Kurven im $x$-$t$-Diagramm, sind beide dort gleich schnell.` },
  { id: 'phys-mis-spaeter-start-t', name: 'Späterer Start ohne Zeitversatz', wrongText: 'Startet ein Körper später, setzt man in seine Ortsfunktion trotzdem einfach $t$ ein.' },
  { id: 'phys-mis-eigene-uhr', name: 'Für jeden Körper eine eigene Uhr', wrongText: 'Beim Gleichsetzen darf jeder Körper seinen eigenen Nullpunkt und seine eigene Uhr haben.' },
  { id: 'phys-mis-einholen-gleich-schnell', name: 'Beim Einholen sind beide gleich schnell', wrongText: 'In dem Augenblick, in dem einer den anderen einholt, sind beide gleich schnell.' },
  { id: 'phys-mis-abstand-start', name: 'Abstand schrumpft sofort nach dem Anfahren', wrongText: 'Fährt der Verfolger aus dem Stand los, wird der Abstand sofort kleiner.' },
  { id: 'phys-mis-parabel-vor-start', name: 'Ortsfunktion des Anfahrenden auch vor seinem Start benutzt', wrongText: 'Die Ortsfunktion eines Körpers, der aus dem Stand anfährt, gilt auch vor seinem Start.' },
]
