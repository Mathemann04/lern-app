import type { Pt } from './planar.ts'

// Bild eines echten Dings (M11 Schritt 2d-1, „Vom echten Ding zum Modell“): reine Daten in denselben Koordinaten (m) wie das
// Modell, aus dem die Engine die Aufgabe rechnet; ui/draw/ThingFigure.tsx zeichnet es schlicht (Grautöne, Lasten etwas dunkler).
// Die Stellen, an denen das Ding gelagert ist, tragen die Namen der Lager im Modell; Tests prüfen, dass Stellen, Lasten und
// Teile des Bilds zum Modell passen (thingTasks.test.ts).

export type ThingItem =
  // Boden unterhalb von y; rough: rau (Punkte), sonst glatt (heller Glanzstrich)
  | { readonly kind: 'ground'; readonly x1: number; readonly x2: number; readonly y: number; readonly rough: boolean }
  // Wand an der Linie x von y1 bis y2; side: auf welcher Seite der Linie das Mauerwerk liegt; rough wie beim Boden
  | { readonly kind: 'wall'; readonly x: number; readonly y1: number; readonly y2: number; readonly side: 'left' | 'right'; readonly rough: boolean }
  // Leiter von a (Fuß) nach b (oben): zwei Holme mit Sprossen
  | { readonly kind: 'ladder'; readonly a: Pt; readonly b: Pt }
  // Brett, Fahrbahn, Schlagbaum, Ausleger: Streifen längs a → b mit der Dicke thick (m), stripes: rot-weiß (Schranke)
  | { readonly kind: 'board'; readonly a: Pt; readonly b: Pt; readonly thick: number; readonly stripes?: boolean }
  // Tür als Rechteck, Klinke bei handleAt
  | { readonly kind: 'door'; readonly x1: number; readonly x2: number; readonly y1: number; readonly y2: number; readonly handleAt: Pt }
  // Pfosten, Pfeiler, Türzarge: senkrechter Klotz der Breite w um x
  | { readonly kind: 'post'; readonly x: number; readonly y1: number; readonly y2: number; readonly w: number }
  // Gittermast des Turmkrans von a nach b (Breite w)
  | { readonly kind: 'lattice'; readonly a: Pt; readonly b: Pt; readonly w: number }
  // Betonklotz (Fundament, Widerlager), Rechteck mit Mitte oben bei at
  | { readonly kind: 'concrete'; readonly at: Pt; readonly w: number; readonly h: number }
  // Bolzen in einem Lagerbock (Drehpunkt, Achse); base: Richtung, in der der Bock befestigt ist (none: auf einem Pfosten), to:
  // Lage der Fläche, an der er befestigt ist (y bei down, x bei left/right; ohne Angabe gleich unter dem Bolzen)
  | { readonly kind: 'pin'; readonly at: Pt; readonly base: 'down' | 'left' | 'right' | 'none'; readonly to?: number }
  // Rollenlager: Platte auf zwei Rollen unter at, to: Höhe des Bodens darunter
  | { readonly kind: 'rollers'; readonly at: Pt; readonly to?: number }
  // Scharnier an der Kante einer Tür oder eines Bretts
  | { readonly kind: 'hinge'; readonly at: Pt }
  // Gabel, auf der der Schlagbaum liegt (Pfosten mit Kerbe oben bei at)
  | { readonly kind: 'fork'; readonly at: Pt; readonly ground: number }
  // Kette, Seil, Strebe von a nach b (Strebe mit Gelenken an beiden Enden)
  | { readonly kind: 'chain' | 'rope' | 'strut'; readonly a: Pt; readonly b: Pt }
  // Kiste bzw. Gegengewicht (Betonblock), unten in der Mitte bei at
  | { readonly kind: 'box' | 'weight'; readonly at: Pt; readonly w: number; readonly h: number }
  // Person, Füße bei at; hang: hängt mit den Händen bei at an einer Klinke
  | { readonly kind: 'person'; readonly at: Pt; readonly h: number; readonly hang?: boolean }
  // Auto, Räder unten bei at (Mitte), Länge w
  | { readonly kind: 'car'; readonly at: Pt; readonly w: number }
  // Bücher in einer Reihe auf einem Brett von x1 bis x2 in der Höhe y (Oberkante des Bretts)
  | { readonly kind: 'books'; readonly x1: number; readonly x2: number; readonly y: number }
  // Laufkatze mit Haken: Katze am Ausleger bei at, Last (Kiste) hängt drop m tiefer
  | { readonly kind: 'hook'; readonly at: Pt; readonly drop: number; readonly w: number; readonly h: number }
  // Wasser unter einer Brücke von x1 bis x2, Spiegel in der Höhe y
  | { readonly kind: 'water'; readonly x1: number; readonly x2: number; readonly y: number }
  // Turm einer Burg (Zugbrücke), Mauerklotz um x von y1 bis y2
  | { readonly kind: 'tower'; readonly x: number; readonly y1: number; readonly y2: number; readonly w: number }
  // seit Schritt 2d-2a: Rohr im Querschnitt (Mittelpunkt c, Radius r)
  | { readonly kind: 'pipe'; readonly c: Pt; readonly r: number }
  // Wind, der in at gegen ein Teil drückt; toward: Richtung, in die er weht
  | { readonly kind: 'wind'; readonly at: Pt; readonly toward: 'left' | 'right' }

export type ThingFigure = {
  readonly kind: 'thing'
  readonly items: readonly ThingItem[]
  // Stellen, an denen das Ding im Modell gelagert ist, mit dem Namen des Lagers (Stufe 1: nur die gefragte)
  readonly spots: readonly { readonly at: Pt; readonly name: string }[]
  // Namen der Lasten im Bild (wie im Modell), an der Stelle, an der sie angreifen
  readonly labels: readonly { readonly at: Pt; readonly tex: string }[]
}

// Punkte, nach denen sich der Ausschnitt richtet (gleich in der Engine und in ui/draw/ThingFigure.tsx)
export function thingExtent(fig: ThingFigure): { readonly x1: number; readonly x2: number; readonly y1: number; readonly y2: number } {
  const xs: number[] = []
  const ys: number[] = []
  const put = (x: number, y: number) => {
    xs.push(x)
    ys.push(y)
  }
  for (const it of fig.items) {
    switch (it.kind) {
      case 'ground':
        put(it.x1, it.y - 0.3)
        put(it.x2, it.y)
        break
      case 'wall':
        put(it.x + (it.side === 'left' ? -0.3 : 0.3), it.y1)
        put(it.x, it.y2)
        break
      case 'water':
        put(it.x1, it.y - 0.4)
        put(it.x2, it.y)
        break
      case 'door':
        put(it.x1, it.y1)
        put(it.x2, it.y2)
        break
      case 'post':
      case 'tower':
        put(it.x - it.w / 2, it.y1)
        put(it.x + it.w / 2, it.y2)
        break
      case 'books':
        put(it.x1, it.y)
        put(it.x2, it.y + 0.3)
        break
      case 'pipe':
        put(it.c.x - it.r, it.c.y - it.r)
        put(it.c.x + it.r, it.c.y + it.r)
        break
      case 'wind':
        put(it.at.x + (it.toward === 'right' ? -1.6 : 1.6), it.at.y - 0.5)
        put(it.at.x, it.at.y + 0.5)
        break
      case 'box':
      case 'weight':
        put(it.at.x - it.w / 2, it.at.y)
        put(it.at.x + it.w / 2, it.at.y + it.h)
        break
      case 'concrete':
        put(it.at.x - it.w / 2, it.at.y - it.h)
        put(it.at.x + it.w / 2, it.at.y)
        break
      case 'person':
        put(it.at.x - it.h * 0.2, it.at.y)
        put(it.at.x + it.h * 0.2, it.at.y + it.h)
        break
      case 'car':
        put(it.at.x - it.w / 2, it.at.y)
        put(it.at.x + it.w / 2, it.at.y + it.w * 0.4)
        break
      case 'hook':
        put(it.at.x - it.w / 2, it.at.y - it.drop - it.h)
        put(it.at.x + it.w / 2, it.at.y)
        break
      case 'fork':
        put(it.at.x, it.ground)
        put(it.at.x, it.at.y)
        break
      case 'pin':
        put(it.at.x, it.at.y)
        if (it.to !== undefined) put(it.base === 'down' ? it.at.x : it.to, it.base === 'down' ? it.to : it.at.y)
        break
      case 'rollers':
        put(it.at.x, it.at.y)
        if (it.to !== undefined) put(it.at.x, it.to)
        break
      case 'hinge':
        put(it.at.x, it.at.y)
        break
      default:
        put(it.a.x, it.a.y)
        put(it.b.x, it.b.y)
    }
  }
  return { x1: Math.min(...xs), x2: Math.max(...xs), y1: Math.min(...ys), y2: Math.max(...ys) }
}
