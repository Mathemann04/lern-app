import type { MisconceptionName } from '../../quiz/types.ts'

// Typische Denkfehler der Tätigkeit „Diagramme“ (M10 Schritt 4a): Name und falsche Aussage (für Fehlerstatistik und
// Lernkarten). Die Erklärungen stehen in diagrammeWhy.ts. Vorsilbe „phys-mis-dia-“.

const T = String.raw

export const DIAGRAMME_MISCONCEPTIONS: readonly MisconceptionName[] = [
  // Steigung und Fläche (Schritt 4a-1)
  { id: 'phys-mis-dia-hoch-schnell', name: 'Höhe der Kurve statt Steigung gelesen', wrongText: T`Wo die Kurve im $x$-$t$-Diagramm am höchsten liegt, ist der Körper am schnellsten.` },
  { id: 'phys-mis-dia-xt-bahn', name: 'Diagramm als Bild der Bahn gelesen', wrongText: T`Das $x$-$t$-Diagramm ist ein Bild des Wegs, etwa eines Hügels, den der Körper hinauf- und hinabfährt.` },
  { id: 'phys-mis-dia-fallend-bremst', name: T`Fallende Kurve im $x$-$t$-Diagramm als Bremsen gelesen`, wrongText: T`Fällt die Kurve im $x$-$t$-Diagramm, bremst der Körper.` },
  { id: 'phys-mis-dia-waagerecht-steht', name: T`Waagerecht im $v$-$t$-Diagramm als Stillstand gelesen`, wrongText: T`Eine waagerechte Linie im $v$-$t$-Diagramm heißt, dass der Körper steht.` },
  { id: 'phys-mis-dia-steigung-xt-a', name: T`Steigung im $x$-$t$-Diagramm als Beschleunigung`, wrongText: T`Die Steigung im $x$-$t$-Diagramm ist die Beschleunigung.` },
  { id: 'phys-mis-dia-flaeche-vt-v', name: T`Fläche unter $v(t)$ als Geschwindigkeit`, wrongText: T`Die Fläche unter dem $v$-$t$-Diagramm ist eine Geschwindigkeit.` },
  { id: 'phys-mis-dia-flaeche-at-weg', name: T`Fläche unter $a(t)$ als Verschiebung`, wrongText: T`Die Fläche unter dem $a$-$t$-Diagramm ist die Verschiebung.` },
  { id: 'phys-mis-dia-unter-achse-positiv', name: 'Flächen unter der Zeitachse positiv gezählt', wrongText: 'Flächen unter der Zeitachse zählen genauso wie Flächen darüber.' },
  { id: 'phys-mis-dia-unter-achse-ort', name: T`$v(t)$ unter der Achse als Ort links vom Nullpunkt`, wrongText: T`Liegt $v(t)$ unter der Zeitachse, ist der Körper links vom Nullpunkt.` },
  { id: 'phys-mis-dia-schnitt-vt-ort', name: T`Schnittpunkt im $v$-$t$-Diagramm als Treffpunkt`, wrongText: T`Schneiden sich zwei Kurven im $v$-$t$-Diagramm, treffen sich dort die Körper.` },
  { id: 'phys-mis-dia-achse-steht', name: T`Nullpunkt im $x$-$t$-Diagramm als Stillstand`, wrongText: T`Wo die Kurve im $x$-$t$-Diagramm die Zeitachse trifft, steht der Körper oder kehrt um.` },
  { id: 'phys-mis-dia-a-negativ-langsamer', name: 'Negative Beschleunigung heißt immer langsamer', wrongText: 'Ist die Beschleunigung negativ, wird der Körper immer langsamer.' },
  { id: 'phys-mis-dia-steil-schnell', name: T`Steile Kurve im $v$-$t$-Diagramm als schnell gelesen`, wrongText: T`Je steiler die Kurve im $v$-$t$-Diagramm, desto schneller ist der Körper.` },
  { id: 'phys-mis-dia-kaestchen', name: 'Kästchen gezählt ohne Einheiten der Achsen', wrongText: 'Die Fläche ist die Zahl der Kästchen; die Einheiten der Achsen spielen keine Rolle.' },
  { id: 'phys-mis-dia-ohne-anfang', name: 'Wert am Ende ohne den Anfangswert', wrongText: T`Aus der Fläche unter $a(t)$ allein folgt die Geschwindigkeit am Ende.` },
  { id: 'phys-mis-dia-weg-gleich-verschiebung', name: 'Weg und Verschiebung gleichgesetzt', wrongText: 'Weg und Verschiebung sind immer gleich groß.' },
  { id: 'phys-mis-dia-umkehr-a-null', name: T`Am Umkehrpunkt auch $a = 0$`, wrongText: T`Wo ein Körper umkehrt, ist auch seine Beschleunigung $0$.` },
]
