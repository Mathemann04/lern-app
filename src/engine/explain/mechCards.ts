import type { Card } from './cards.ts'

// Lernkarten zur Technischen Mechanik (M11) im Ordner „Technische Mechanik“. Beispiele sind Aufgaben des Baukastens
// (mech/lagerTasks.ts: Baustein, Stufe und Startwert); den Rechenweg und das Bild rechnet die Engine. Jeder typische
// Fehler der Aufgaben steht auf einer Karte. Schreibweise wie im Skript; abweichende Schreibweisen des Lehrbuchs stehen
// im Zusatz (docs/MECHANIK.md, „Andere Schreibweisen im Buch“).

const T = String.raw

export const MECH_CARD_LIST: readonly Card[] = [
  {
    id: 'tm-gleichgewicht',
    topic: 'mechanik',
    title: 'Gleichgewicht am Balken',
    level: 1,
    rules: [],
    formulas: [T`\sum F_x = 0,\quad \sum F_y = 0,\quad \sum M^{(A)} = 0`],
    memo: 'Ein Körper ist im Gleichgewicht, wenn sich alle Kräfte in $x$- und in $y$-Richtung aufheben und alle Momente um einen beliebigen Punkt. Das sind drei Gleichungen für höchstens drei Unbekannte. Lege den Momentenpunkt dorthin, wo möglichst viele Unbekannte angreifen: Dann bleibt in der Gleichung nur eine übrig.',
    note: T`Unbekannte Lagerkräfte nimmt man in positiver Achsrichtung an ($x$ nach rechts, $y$ nach oben). Ein negatives Ergebnis heißt nur: Die Kraft zeigt andersherum, und es bleibt mit Vorzeichen stehen. Zur Probe nimmt man eine neue Gleichung, die man noch nicht benutzt hat, zum Beispiel die Momente um das andere Lager. Im Lehrbuch heißen die Lagerkräfte $A_H$, $A_V$ und $B$, und Gleichungen werden mit Pfeilen geschrieben („↑:“ statt $\sum F_y$).`,
    when: 'Bei jeder Aufgabe zu Lagerkräften: erst die Momentengleichung um das Festlager, dann die Kräftegleichungen, zuletzt die Probe.',
    examples: [{ mech: { block: 'einzelkraft', level: 2, seed: 3 } }, { mech: { block: 'einzelmoment', level: 3, seed: 5 } }],
    errors: ['tm-zwei-unbekannte', 'tm-faellt-heraus', 'tm-kommt-nicht-vor', 'tm-aufloesen', 'tm-nicht-geteilt', 'tm-fy-vorzeichen', 'tm-last-vergessen', 'tm-probe-gleiche'],
  },
  {
    id: 'tm-moment',
    topic: 'mechanik',
    title: 'Moment einer Kraft um einen Punkt',
    level: 1,
    rules: [],
    formulas: [T`M^{(A)} = F \cdot h`, T`M^{(A)} = (x - x_A)\,F_y - (y - y_A)\,F_x`],
    memo: 'Das Moment einer Kraft um $A$ ist Kraft mal Hebelarm $h$, dem senkrechten Abstand ihrer Wirkungslinie von $A$. Das Vorzeichen kommt aus dem Drehsinn: gegen den Uhrzeigersinn positiv. Am waagrechten Balken dreht eine Kraft nach unten rechts von $A$ im Uhrzeigersinn, links von $A$ gegen ihn.',
    note: 'Eine Kraft, deren Wirkungslinie durch $A$ geht, hat um $A$ kein Moment. Ein Einzelmoment (Kräftepaar) zählt um jeden Punkt gleich, ohne Hebelarm. Die App schreibt das Moment um einen Punkt als $M^{(A)}$ wie das Lehrbuch, das Einspannmoment im Lager $A$ als $M_A$; im Skript steht für das Moment um $A$ auch $M_A$ oder $M_{iA}$.',
    when: 'In jeder Momentengleichung, für jede Kraft einzeln.',
    examples: [{ mech: { block: 'einzelkraft', level: 1, seed: 4 } }, { mech: { block: 'einzelmoment', level: 1, seed: 2 } }],
    errors: ['tm-drehsinn', 'tm-hebelarm', 'tm-ohne-hebelarm', 'tm-moment-mal-abstand'],
  },
  {
    id: 'tm-lager',
    topic: 'mechanik',
    title: 'Lager: Festlager, Loslager, Einspannung',
    level: 1,
    rules: [],
    formulas: [T`\text{Loslager: } F_B \quad (1)`, T`\text{Festlager: } F_{Ax},\ F_{Ay} \quad (2)`, T`\text{Einspannung: } F_{Ax},\ F_{Ay},\ M_A \quad (3)`],
    memo: 'Ein Lager überträgt genau das, was es verhindert. Das Loslager verhindert nur das Verschieben senkrecht zu seiner Gleitfläche: eine Kraft senkrecht dazu, je nach Last nach oben oder nach unten (Wertigkeit 1). Das Festlager verhindert jedes Verschieben: zwei Kräfte (Wertigkeit 2). Die Einspannung verhindert auch das Drehen: zwei Kräfte und ein Moment (Wertigkeit 3).',
    note: 'Im Bild sitzt das Festlager mit seinem Dreieck direkt auf der Schraffur; beim Loslager liegt zwischen Dreieck und Schraffur ein Strich mit Spalt. Ein Balken auf Fest- und Loslager oder mit einer Einspannung hat genau drei Unbekannte: Er ist statisch bestimmt.',
    when: 'Beim Freischneiden: Jedes Lager wird durch seine Lagerkräfte ersetzt.',
    examples: [{ mech: { block: 'einspannung', level: 1, seed: 3 } }, { mech: { block: 'einspannung', level: 2, seed: 4 } }],
    errors: ['tm-einspannung-ohne-moment'],
  },
  {
    id: 'tm-schraeg',
    topic: 'mechanik',
    title: 'Schräge Kraft zerlegen',
    level: 2,
    rules: [],
    formulas: [T`F_x = F\,\frac{h}{\sqrt{h^2 + v^2}},\quad F_y = F\,\frac{v}{\sqrt{h^2 + v^2}}`, T`F_x = F\cos\alpha,\quad F_y = F\sin\alpha`],
    memo: T`Eine schräge Kraft zerlegst du in einen waagrechten und einen senkrechten Anteil. Mit einem Steigungsdreieck (Seiten $h$ waagrecht und $v$ senkrecht) gehört die waagrechte Seite zum waagrechten Anteil. Bei $h = 3$, $v = 4$ (schräge Seite 5) und $F = 5\,\mathrm{kN}$ ist $F_x = 3\,\mathrm{kN}$ und $F_y = 4\,\mathrm{kN}$.`,
    note: T`Mit Winkeln gilt $F_x = F\cos\alpha$ nur, wenn $\alpha$ von der waagrechten Achse aus gemessen ist. Am waagrechten Balken hat nur der senkrechte Anteil einen Hebelarm; den waagrechten Anteil nimmt das Festlager auf.`,
    when: 'Sobald eine Kraft schräg angreift: vor dem Aufstellen der Gleichungen.',
    examples: [{ mech: { block: 'einzelkraft', level: 2, seed: 7 } }, { mech: { block: 'einzelkraft', level: 3, seed: 2 } }],
    errors: ['tm-nicht-zerlegt', 'tm-komponenten-vertauscht', 'tm-fx-vergessen'],
  },
  {
    id: 'tm-streckenlast',
    topic: 'mechanik',
    title: 'Streckenlast durch eine Einzelkraft ersetzen',
    level: 1,
    rules: [],
    formulas: [T`\text{Rechteck: } F_q = q_0\,l,\ \text{Mitte}`, T`\text{Dreieck: } F_q = \tfrac{1}{2}\,q_0\,l,\ \tfrac{1}{3}\,l\ \text{vom hohen Ende}`],
    memo: 'Für die Lagerkräfte darfst du eine Streckenlast durch ihre Ersatzkraft ersetzen: Sie ist so groß wie die Fläche unter der Last und greift in deren Schwerpunkt an. Beim Rechteck ist das die Mitte, beim Dreieck ein Drittel der Länge vom hohen Ende.',
    note: '$q_0$ ist eine Kraft je Meter (kN/m), noch keine Kraft. Die Ersatzkraft gilt nur für das ganze Teil: Für Schnittgrößen zählt später nur der abgeschnittene Teil der Last.',
    when: 'Bei jeder Streckenlast vor der Momentengleichung.',
    examples: [{ mech: { block: 'streckenlast', level: 1, seed: 3 } }, { mech: { block: 'streckenlast', level: 2, seed: 11 } }],
    errors: ['tm-strecke-q0', 'tm-strecke-ort', 'tm-dreieck-voll', 'tm-dreieck-mitte', 'tm-dreieck-seite'],
  },
]
