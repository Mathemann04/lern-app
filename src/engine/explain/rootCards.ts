import type { Card } from './cards.ts'

// Lernkarten zu den Wurzelgesetzen (M13 Schritt 5c-2b) im Ordner „Terme umformen“. Beispiele sind Aufgaben des Baukastens
// (engine/roots/tasks.ts: Stufe, Familie und Startwert); den Rechenweg rechnet die Engine. Jeder typische Fehler „wg-…“ steht
// auf genau einer Karte; welche Karte ein Schritt zeigt, steht in ROOT_STEP_CARDS (roots/rootEngine.ts).

const r = String.raw

export const ROOT_CARD_LIST: readonly Card[] = [
  {
    id: 'wg-als-potenz',
    topic: 'brueche',
    title: 'Wurzeln als Potenzen',
    level: 1,
    rules: [],
    formulas: [r`\sqrt[n]{a} = a^{\frac{1}{n}}`, r`\sqrt[n]{a^{m}} = a^{\frac{m}{n}}`, r`a^{-\frac{m}{n}} = \frac{1}{\sqrt[n]{a^{m}}}`],
    memo: 'Jede Wurzel ist eine Potenz mit einem Bruch als Hochzahl: Die Hochzahl unter der Wurzel kommt in den Zähler, der Wurzelexponent in den Nenner. Als Potenzen lassen sich auch Wurzeln mit verschiedenen Wurzelexponenten zusammenfassen.',
    note: 'Zurück geht es genauso: Der Nenner wird zum Wurzelexponenten, ganze Faktoren ziehst du vor die Wurzel, z. B. $a^{\\frac{7}{6}} = a \\cdot a^{\\frac{1}{6}} = a\\sqrt[6]{a}$. Alle Buchstaben stehen hier für positive Zahlen; sonst wäre $\\sqrt{a^{2}} = \\lvert a\\rvert$.',
    when: 'Wenn Wurzeln mit verschiedenen Wurzelexponenten oder Wurzeln und Potenzen zusammenkommen, und bei Wurzeln in Wurzeln.',
    examples: [{ wg: { level: 2, family: 'alspotenz', seed: 1 } }, { wg: { level: 4, family: 'wurzelform', seed: 1 } }, { wg: { level: 5, family: 'verschachtelt', seed: 1 } }],
    errors: ['wg-pot-kehrwert', 'wg-pot-minus', 'wg-pot-hoch', 'wg-pot-zahl', 'wg-pot-teil', 'wg-erg-negativ-minus', 'wg-erg-negativ-weg', 'wg-erg-mal-hoch', 'wg-erg-kehrwert', 'wg-erg-hoch-vergessen'],
  },
  {
    id: 'wg-hochzahlen',
    topic: 'brueche',
    title: 'Rechnen mit Bruch-Hochzahlen',
    level: 1,
    rules: [],
    formulas: [r`a^{p} \cdot a^{q} = a^{p + q}`, r`\frac{a^{p}}{a^{q}} = a^{p - q}`, r`\left(a^{p}\right)^{q} = a^{p \cdot q}`],
    memo: 'Für Bruch-Hochzahlen gelten dieselben Potenzgesetze wie für ganze: Bei gleicher Basis addierst du oben und ziehst unten ab, bei einer Klammer mit Hochzahl nimmst du mal. Zum Addieren machst du die Brüche gleichnamig.',
    note: 'Zahlen schreibst du zuerst als Potenz ihrer Primzahl: $8^{\\frac{2}{3}} = \\left(2^{3}\\right)^{\\frac{2}{3}} = 2^{2} = 4$. Beispiel für das Addieren: $\\frac{1}{2} + \\frac{2}{3} = \\frac{3}{6} + \\frac{4}{6} = \\frac{7}{6}$.',
    when: 'Sobald die Wurzeln als Potenzen dastehen und dieselbe Basis mehrmals vorkommt, und bei Zahlen mit Bruch-Hochzahl.',
    examples: [{ wg: { level: 1, family: 'bruchhoch', seed: 1 } }, { wg: { level: 3, family: 'klammer', seed: 1 } }, { wg: { level: 2, family: 'alspotenz', seed: 2 } }],
    errors: ['wg-zus-bruch', 'wg-zus-gleichnamig', 'wg-zus-mal', 'wg-zus-nennerplus', 'wg-klammer-addiert', 'wg-klammer-teil', 'wg-klammer-zahl', 'wg-basis-hoch', 'wg-basis-addiert', 'wg-basis-mal'],
  },
  {
    id: 'wg-malnehmen',
    topic: 'brueche',
    title: 'Wurzeln malnehmen und teilen',
    level: 1,
    rules: [],
    formulas: [r`\sqrt[n]{a} \cdot \sqrt[n]{b} = \sqrt[n]{a \cdot b}`, r`\frac{\sqrt[n]{a}}{\sqrt[n]{b}} = \sqrt[n]{\frac{a}{b}}`],
    memo: 'Wurzeln mit gleichem Wurzelexponenten fasst du unter eine Wurzel: Beim Malnehmen nimmst du die Zahlen darunter mal, beim Teilen teilst du sie. Danach ziehst du die Wurzel, so weit es geht.',
    note: 'Für Summen gibt es kein solches Gesetz: $\\sqrt{a + b} \\ne \\sqrt{a} + \\sqrt{b}$. Eine Zahl vor der Wurzel bleibt davor; unter der Wurzel müsste sie die Hochzahl bekommen, $2\\sqrt{3} = \\sqrt{4 \\cdot 3}$.',
    when: 'Wenn mehrere Wurzeln mit demselben Wurzelexponenten malgenommen oder geteilt werden.',
    examples: [{ wg: { level: 1, family: 'zahlwurzeln', seed: 1 } }, { wg: { level: 2, family: 'buchstabenwurzeln', seed: 1 } }],
    errors: ['wg-eine-plus', 'wg-eine-mal', 'wg-eine-ohne', 'wg-eine-index', 'wg-eine-koeff'],
  },
  {
    id: 'wg-teilweise',
    topic: 'brueche',
    title: 'Teilweise Wurzel ziehen',
    level: 1,
    rules: [],
    formulas: [r`\sqrt[n]{c^{n} \cdot a} = c\sqrt[n]{a}`, r`\sqrt{72} = \sqrt{36 \cdot 2} = 6\sqrt{2}`, r`\sqrt[n]{\frac{a}{b}} = \frac{\sqrt[n]{a}}{\sqrt[n]{b}}`],
    memo: 'Zerlege die Zahl unter der Wurzel in eine möglichst große Potenz (bei der Quadratwurzel eine Quadratzahl) und einen Rest. Aus der Potenz ziehst du die Wurzel und schreibst sie davor, der Rest bleibt unter der Wurzel.',
    note: 'Bei Buchstaben teilst du die Hochzahl durch den Wurzelexponenten: Der ganze Teil kommt vor die Wurzel, der Rest bleibt darunter, $\\sqrt[3]{a^{7}} = a^{2}\\sqrt[3]{a}$.',
    when: 'Am Ende jeder Rechnung mit Wurzeln: Unter der Wurzel soll keine Potenz mehr stecken, aus der sich die Wurzel ziehen lässt.',
    examples: [{ wg: { level: 1, family: 'zahlwurzeln', seed: 2 } }, { wg: { level: 3, family: 'buchstabenwurzeln', seed: 1 } }],
    errors: ['wg-teil-quadrat', 'wg-teil-halbiert', 'wg-teil-rest', 'wg-teil-restweg', 'wg-teil-index', 'wg-teil-bruch'],
  },
  {
    id: 'wg-rational',
    topic: 'brueche',
    title: 'Nenner rational machen',
    level: 1,
    rules: [],
    formulas: [r`\frac{a}{\sqrt{b}} = \frac{a\sqrt{b}}{\sqrt{b} \cdot \sqrt{b}} = \frac{a\sqrt{b}}{b}`, r`\frac{a}{\sqrt[3]{b}} = \frac{a\sqrt[3]{b^{2}}}{b}`],
    memo: 'Im Nenner soll keine Wurzel stehen. Du erweiterst Zähler und Nenner mit einer Wurzel, die unter der Wurzel im Nenner eine volle Potenz ergänzt. Dann verschwindet die Wurzel im Nenner, und du kürzt, was außerhalb der Wurzel steht.',
    note: 'Bei der dritten Wurzel reicht dieselbe Wurzel nicht: $\\sqrt[3]{4} \\cdot \\sqrt[3]{2} = \\sqrt[3]{8} = 2$. Gekürzt wird nie gegen die Zahl unter der Wurzel.',
    when: 'Wenn im Nenner eine Wurzel steht oder unter einer Wurzel ein Bruch.',
    examples: [{ wg: { level: 1, family: 'rational', seed: 1 } }, { wg: { level: 4, family: 'rational', seed: 1 } }],
    errors: ['wg-erw-nurnenner', 'wg-erw-hoch', 'wg-erw-quadrat', 'wg-erw-wieq', 'wg-kuerzen-radikand', 'wg-kuerzen-beide', 'wg-kuerzen-abgezogen'],
  },
]
