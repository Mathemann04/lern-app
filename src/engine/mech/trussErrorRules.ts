import type { MechErrorRule } from './errorRules.ts'

// Typische Fehler bei Fachwerken (M11 Schritt 5a, Liste in docs/PLAN-M11.md). Vorsilbe „tm-fachwerk-“. In errorRules.ts mit
// allen anderen Fehlern der Mechanik zusammengeführt.

const T = String.raw

export const TRUSS_R = {
  verzaehlt: 'tm-fachwerk-verzaehlt',
  kreuzung: 'tm-fachwerk-kreuzung',
  lager: 'tm-fachwerk-lager',
  formel: 'tm-fachwerk-formel',
  deutung: 'tm-fachwerk-deutung',
  beweglich: 'tm-fachwerk-beweglich',
  grund: 'tm-fachwerk-grund',
  stab: 'tm-fachwerk-stab',
  umbau: 'tm-fachwerk-umbau',
  anschluss: 'tm-fachwerk-anschluss',
  belastet: 'tm-fachwerk-belastet',
  lagerknoten: 'tm-fachwerk-lagerknoten',
  geraten: 'tm-fachwerk-geraten',
  uebersehen: 'tm-fachwerk-uebersehen',
  runde: 'tm-fachwerk-runde',
  regel: 'tm-fachwerk-regel',
  weglassen: 'tm-fachwerk-weglassen',
  lagerkraft: 'tm-fachwerk-lagerkraft',
  knotenwahl: 'tm-fachwerk-knotenwahl',
  pfeil: 'tm-fachwerk-pfeil',
  vergessen: 'tm-fachwerk-vergessen',
  anteil: 'tm-fachwerk-anteil',
  nichtZerlegt: 'tm-fachwerk-nicht-zerlegt',
  vorzeichen: 'tm-fachwerk-vorzeichen',
  umstellen: 'tm-fachwerk-umstellen',
  zugDruck: 'tm-fachwerk-zug-druck',
  aufteilen: 'tm-fachwerk-aufteilen',
  umkehren: 'tm-fachwerk-umkehren',
} as const

export const TRUSS_ERROR_RULES: readonly MechErrorRule[] = [
  // ---------------------------------------------------------------- Aufbau und Bestimmtheit
  {
    id: TRUSS_R.verzaehlt,
    name: 'Knoten oder Stäbe verzählt',
    wrongFormula: T`k = 4\ \text{statt}\ 6`,
    why: {
      detailed: T`Zähl der Reihe nach: **jeder** Punkt, an dem Stäbe enden, ist ein Knoten, auch die Knoten an den Lagern. Ein Stab reicht immer nur von einem Knoten zum nächsten; ein durchgehender Gurt besteht darum aus mehreren Stäben.`,
      short: 'Auch die Knoten an den Lagern zählen; ein Stab reicht von Knoten zu Knoten.',
    },
  },
  {
    id: TRUSS_R.kreuzung,
    name: 'Kreuzung zweier Stäbe als Knoten gezählt',
    wrongFormula: T`k = 7\ \text{statt}\ 6`,
    why: {
      detailed: T`Zwei Diagonalen, die sich kreuzen, laufen **aneinander vorbei**. Ein Knoten ist nur dort, wo im Bild ein Ring sitzt und die Stäbe enden. Die Kreuzung ist kein Knoten, und die Diagonalen bleiben zwei Stäbe, nicht vier.`,
      short: 'Eine Kreuzung ohne Ring ist kein Knoten.',
    },
  },
  {
    id: TRUSS_R.lager,
    name: 'Lagerreaktionen falsch gezählt',
    wrongFormula: T`a = 2\ \text{statt}\ 3`,
    why: {
      detailed: T`Gezählt werden nicht die Lager, sondern ihre **Kräfte**: Ein Festlager hält waagrecht und senkrecht, also zwei. Ein Loslager hält nur quer zu seiner Gleitfläche, also eine.`,
      short: 'Festlager zwei Kräfte, Loslager eine.',
    },
  },
  {
    id: TRUSS_R.formel,
    name: 'Falsche Abzählformel für Fachwerke',
    wrongFormula: T`f = 3k - s - a`,
    why: {
      detailed: T`Am Knoten gehen alle Kräfte durch **einen Punkt**. Dort gibt es nur zwei Gleichungen ($\sum F_x = 0$ und $\sum F_y = 0$), keine Momentengleichung: zusammen $2k$. Unbekannt sind die Stabkräfte **und** die Lagerkräfte, also $s + a$.`,
      short: T`Je Knoten zwei Gleichungen; unbekannt sind Stab- und Lagerkräfte: $f = 2k - s - a$.`,
    },
  },
  {
    id: TRUSS_R.deutung,
    name: 'Vorzeichen von f falsch gedeutet',
    wrongFormula: T`f = 1\colon\ \text{statisch unbestimmt}`,
    why: {
      detailed: T`$f$ ist Zahl der Gleichungen **minus** Zahl der Unbekannten. $f > 0$: Es fehlen Stäbe oder Lagerkräfte, das Fachwerk ist verschieblich. $f < 0$: Es gibt mehr Unbekannte als Gleichungen, das Fachwerk ist statisch unbestimmt. Nur bei $f = 0$ passt beides zusammen.`,
      short: T`$f > 0$: verschieblich, $f < 0$: statisch unbestimmt.`,
    },
  },
  {
    id: TRUSS_R.beweglich,
    name: 'Bewegliches Fachwerk nicht erkannt',
    wrongFormula: T`f = 0 \Rightarrow \text{bestimmt}`,
    why: {
      detailed: T`Abzählen allein reicht nicht. Auch wenn die Zahl stimmt, kann ein Stab **an der falschen Stelle** sitzen: Ein Feld ohne Diagonale lässt sich verschieben, ein Knoten an zwei Stäben auf einer Geraden gibt nach, und bei lauter parallelen Lagerkräften rutscht das Ganze. Such im Bild nach solchen Stellen.`,
      short: T`$f = 0$ reicht nicht: Die Stäbe müssen auch richtig sitzen.`,
    },
  },
  {
    id: TRUSS_R.grund,
    name: 'Falscher Grund für die Beweglichkeit',
    wrongFormula: T`\text{Feld ohne Diagonale übersehen}`,
    why: {
      detailed: T`Geh das Fachwerk der Reihe nach durch: Hat jedes viereckige Feld eine Diagonale? Hängt jeder Knoten an mindestens zwei Stäben, die **nicht** auf einer Geraden liegen? Halten die Lager waagrecht und senkrecht? Der genannte Grund passt nicht zu diesem Bild.`,
      short: 'Dieser Grund passt nicht zum Bild: Prüf Felder, Knoten und Lager einzeln.',
    },
  },
  {
    id: TRUSS_R.stab,
    name: 'Stab an der falschen Stelle',
    wrongFormula: T`\text{zweite Diagonale im festen Feld}`,
    why: {
      detailed: T`Ein Stab hilft nur dort, wo sich sonst etwas bewegt, und fehlen darf er nur dort, wo er überflüssig ist. Aus Dreiecken aufgebaute Teile sind schon starr: Ein weiterer Stab darin hält nichts zusätzlich, und nimmst du aus einem einfachen Dreiecksnetz einen Stab heraus, wackelt es.`,
      short: 'Prüf, welcher Teil schon aus Dreiecken besteht und welcher sich noch bewegt.',
    },
  },
  {
    id: TRUSS_R.umbau,
    name: 'Wirkung eines Umbaus falsch gezählt',
    wrongFormula: T`\text{Stab dazu: } f + 1`,
    why: {
      detailed: T`Setz die neuen Zahlen in $f = 2k - s - a$ ein: Jeder Stab und jede Lagerkraft mehr macht $f$ um eins **kleiner**, jeder Knoten mehr macht $f$ um zwei **größer**.`,
      short: T`Stab oder Lagerkraft dazu: $f$ sinkt um 1; Knoten dazu: $f$ steigt um 2.`,
    },
  },
  {
    id: TRUSS_R.anschluss,
    name: 'Knoten mit nur einem Stab angeschlossen',
    wrongFormula: T`\text{neuer Knoten an nur einem festen Stab}`,
    why: {
      detailed: T`Beim einfachen Aufbau kommt jeder neue Knoten mit **zwei** Stäben dazu, und beide führen zu Knoten, die schon stehen. Von diesem Knoten führen nicht zwei Stäbe zum fertigen Teil.`,
      short: 'Von diesem Knoten führen nicht zwei Stäbe zum fertigen Teil.',
    },
  },
  // ---------------------------------------------------------------- Nullstäbe
  {
    id: TRUSS_R.belastet,
    name: 'Nullstab-Regel am belasteten Knoten',
    wrongFormula: T`F\ \text{am Knoten, trotzdem}\ S = 0`,
    why: {
      detailed: T`An diesem Knoten greift eine **Last** an. Die Regeln für zwei Stäbe und für drei Stäbe mit zweien in einer Linie gelten nur am **unbelasteten** Knoten. Hier muss der Stab gerade die Last aufnehmen.`,
      short: 'Am belasteten Knoten gilt die Regel nicht.',
    },
  },
  {
    id: TRUSS_R.lagerknoten,
    name: 'Lagerknoten als unbelastet behandelt',
    wrongFormula: T`F_B\ \text{übersehen, darum}\ S = 0`,
    why: {
      detailed: T`An diesem Knoten sitzt ein **Lager**. Seine Lagerkraft ist eine äußere Kraft wie eine Last, der Knoten ist also nicht unbelastet. Zeichne die Lagerkraft in Gedanken ein und prüf dann noch einmal.`,
      short: 'Auch eine Lagerkraft belastet den Knoten.',
    },
  },
  {
    id: TRUSS_R.geraten,
    name: 'Nullstab ohne Regel angenommen',
    wrongFormula: T`S = 0\ \text{ohne Regel}`,
    why: {
      detailed: T`Für diesen Stab gilt an **keinem** seiner beiden Knoten eine Nullstab-Regel. Prüf beide Enden: Ist der Knoten unbelastet? Wie viele Stäbe treffen sich dort, und liegen zwei davon in einer Linie?`,
      short: 'An keinem Ende dieses Stabs greift eine Regel.',
    },
  },
  {
    id: TRUSS_R.uebersehen,
    name: 'Nullstab übersehen',
    wrongFormula: T`\text{unbelasteter Knoten mit zwei Stäben übersehen}`,
    why: {
      detailed: 'Geh **jeden** Knoten der Reihe nach durch, zuerst die unbelasteten: Zwei Stäbe nicht in einer Linie? Drei Stäbe, zwei davon in einer Linie? So entgeht dir keiner.',
      short: 'Geh jeden unbelasteten Knoten der Reihe nach durch.',
    },
  },
  {
    id: TRUSS_R.runde,
    name: 'Nach der ersten Runde aufgehört',
    wrongFormula: T`\text{nur Runde 1 geprüft}`,
    why: {
      detailed: 'Denk dir die gefundenen Nullstäbe weg. An ihren Enden treffen sich jetzt **weniger** Stäbe, und dort kann eine Regel neu greifen. Prüf diese Knoten noch einmal, so lange, bis nichts mehr dazukommt.',
      short: 'Nullstäbe wegdenken und ihre Endknoten noch einmal prüfen.',
    },
  },
  {
    id: TRUSS_R.regel,
    name: 'Falsche Nullstab-Regel',
    wrongFormula: T`\text{drei Stäbe: alle null}`,
    why: {
      detailed: 'Zähl am Knoten: Wie viele Stäbe sind es, liegen zwei in einer Linie, und greift eine äußere Kraft an (Last oder Lagerkraft)? Erst wenn alle drei Angaben zur Regel passen, darfst du sie anwenden.',
      short: 'Zahl der Stäbe, gemeinsame Linie und äußere Kraft passen nicht zu dieser Regel.',
    },
  },
  {
    id: TRUSS_R.weglassen,
    name: 'Nullstab für überflüssig gehalten',
    wrongFormula: T`S = 0 \Rightarrow \text{Stab weglassen}`,
    why: {
      detailed: 'Ein Nullstab ist nur bei **dieser** Belastung ohne Kraft. Wandert die Last oder kommt Wind dazu, trägt er mit. Außerdem hält er Knoten in ihrer Lage: Ohne ihn fehlt ein Stab, und das Fachwerk wird verschieblich.',
      short: 'Null ist die Kraft nur bei dieser Last; der Stab hält das Fachwerk trotzdem zusammen.',
    },
  },
  // ---------------------------------------------------------------- Knotenpunktverfahren
  {
    id: TRUSS_R.lagerkraft,
    name: 'Lagerkräfte falsch',
    wrongFormula: T`F_{Ay} = F_B = \tfrac{F}{2}\ \text{bei außermittiger Last}`,
    why: {
      detailed: T`Für die Lagerkräfte ist das ganze Fachwerk **ein starrer Körper**, die Stäbe spielen keine Rolle. Stell die Momente um das Festlager auf (mit den richtigen Hebelarmen und Drehsinnen), daraus folgt das Loslager, dann die Kräftesummen. Halbieren darfst du nur, wenn alles symmetrisch ist.`,
      short: 'Momente um das Festlager mit allen Hebelarmen aufstellen, dann die Kräftesummen.',
    },
  },
  {
    id: TRUSS_R.knotenwahl,
    name: 'Knoten mit zu vielen Unbekannten gewählt',
    wrongFormula: T`\text{drei unbekannte Stabkräfte am Knoten}`,
    why: {
      detailed: T`Ein Knoten liefert nur **zwei** Gleichungen. Hier sind noch mehr als zwei Stabkräfte unbekannt, damit kommst du nicht weiter. Such einen Knoten mit höchstens zwei unbekannten Stabkräften.`,
      short: 'An diesem Knoten sind mehr als zwei Stabkräfte unbekannt.',
    },
  },
  {
    id: TRUSS_R.pfeil,
    name: 'Stabkraft nicht als Zug angesetzt',
    wrongFormula: T`\text{Pfeil zeigt auf den Knoten}`,
    why: {
      detailed: 'Setz **jede** Stabkraft als Zug an: Der Pfeil zeigt vom Knoten weg in den Stab hinein. Ob es Druck ist, sagt dir später das Minus im Ergebnis. Mischst du beides, lässt sich das Vorzeichen nicht mehr deuten.',
      short: 'Alle Stabkräfte als Zug ansetzen: Pfeil vom Knoten weg.',
    },
  },
  {
    id: TRUSS_R.vergessen,
    name: 'Kraft am Knoten vergessen',
    wrongFormula: T`\sum F_y = 0\colon\ S_1 = 0\ \text{ohne}\ F`,
    why: {
      detailed: 'Am freigeschnittenen Knoten wirken **alle** Stäbe, die dort enden, dazu jede Last und jede Lagerkraft an diesem Knoten. Geh das Bild rundherum ab: Hier fehlt eine davon.',
      short: 'Am Knoten fehlt eine Kraft: Stäbe, Lasten und Lagerkräfte abgehen.',
    },
  },
  {
    id: TRUSS_R.anteil,
    name: 'Waagrechter und senkrechter Anteil vertauscht',
    wrongFormula: T`\sum F_y = 0\colon\ \tfrac{3}{5}\,S_1 - F = 0`,
    why: {
      detailed: T`Nimm das Steigungsdreieck des Stabs: In $\sum F_x$ gehört die **waagrechte** Kathete geteilt durch die schräge Seite, in $\sum F_y$ die **senkrechte** Kathete geteilt durch die schräge Seite. Hier sind die beiden vertauscht.`,
      short: T`In $\sum F_x$ gehört waagrecht durch schräg, in $\sum F_y$ senkrecht durch schräg.`,
    },
  },
  {
    id: TRUSS_R.nichtZerlegt,
    name: 'Schräge Stabkraft nicht zerlegt',
    wrongFormula: T`\sum F_y = 0\colon\ S_1 - F = 0`,
    why: {
      detailed: 'Der Stab liegt schräg. In einer Kräftesumme zählt nur sein **Anteil** in dieser Richtung, nicht die ganze Stabkraft. Der Anteil ist die Kathete des Steigungsdreiecks geteilt durch die schräge Seite.',
      short: 'Von der schrägen Stabkraft zählt nur der Anteil in dieser Richtung.',
    },
  },
  {
    id: TRUSS_R.vorzeichen,
    name: 'Vorzeichen in der Knotengleichung falsch',
    wrongFormula: T`\sum F_x = 0\colon\ S_1 + S_2 = 0\ \text{statt}\ -S_1 + S_2 = 0`,
    why: {
      detailed: 'Schau auf die Richtung jedes Pfeils am Knoten: nach rechts und nach oben plus, nach links und nach unten minus. Beim Umstellen wechselt jedes Glied, das auf die andere Seite geht, sein Vorzeichen.',
      short: 'Nach rechts und oben plus, nach links und unten minus.',
    },
  },
  {
    id: TRUSS_R.umstellen,
    name: 'Malgenommen statt geteilt',
    wrongFormula: T`\tfrac{4}{5}\,S_1 = F \Rightarrow S_1 = \tfrac{4}{5}\,F`,
    why: {
      detailed: 'Vor der Stabkraft steht ihr Anteil als Faktor. Um nach der Stabkraft aufzulösen, musst du durch ihn **teilen**, also mit dem Kehrbruch malnehmen. Die Stabkraft eines schrägen Stabs ist nie kleiner als ihr Anteil.',
      short: 'Durch den Anteil teilen, nicht mit ihm malnehmen.',
    },
  },
  {
    id: TRUSS_R.zugDruck,
    name: 'Zug und Druck verwechselt',
    wrongFormula: T`S_1 = -5\,\mathrm{kN}\colon\ \text{Zugstab}`,
    why: {
      detailed: 'Alle Stabkräfte sind als **Zug** angesetzt. Ein positives Ergebnis bestätigt das: Zugstab. Ein negatives heißt, dass die Kraft andersherum wirkt: Druckstab.',
      short: 'Plus heißt Zug, minus heißt Druck.',
    },
  },
  {
    id: TRUSS_R.aufteilen,
    name: 'Last zwischen zwei Knoten falsch aufgeteilt',
    wrongFormula: T`\tfrac{F}{2}\ \text{je Knoten, obwohl}\ F\ \text{nicht in der Mitte steht}`,
    why: {
      detailed: 'Im idealen Fachwerk greifen Kräfte nur an **Knoten** an. Verteile die Last auf die beiden Knoten des Stabs wie auf die Lager eines Balkens: Der **nähere** Knoten bekommt mehr, und beide Teile ergeben zusammen die ganze Last. Den Anteil liefert der Abstand zum jeweils **anderen** Knoten.',
      short: 'Wie beim Balken auf zwei Lagern: Der nähere Knoten bekommt den größeren Teil.',
    },
  },
  {
    id: TRUSS_R.umkehren,
    name: 'Vielfaches beim Zurückrechnen falsch herum',
    wrongFormula: T`S = 2F = 20\,\mathrm{kN} \Rightarrow F = 40\,\mathrm{kN}`,
    why: {
      detailed: 'Die Stabkraft ist ein Vielfaches der Last. Kennst du die Stabkraft, musst du durch den Faktor **teilen**, um die Last zu bekommen. Das Vorzeichen sagt nur, ob der Stab zieht oder drückt; für die Größe der Last zählt der Betrag.',
      short: 'Die Stabkraft durch den Faktor teilen.',
    },
  },
]
