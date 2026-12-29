import type { KonErrorRule } from './errorRules.ts'

// Rechenfehler „Kosten und Wirtschaftlichkeit“ (M15 Schritt 2). Katalogbeispiele: Maschine mit 150 000 € Kaufpreis, 8 Jahren und 8 % Zins;
// A mit 10 900 € Fixkosten im Jahr und 2,30 € je Stück, B mit 26 750 € und 1,40 €, 20 000 Stück im Jahr (docs/PLAN-M15.md). Der Test
// kostenRechnung.test.ts rechnet jedes Beispiel nach.

const T = String.raw
const course = 'kon-kosten'
const rule = (id: string, name: string, wrongFormula: string, detailed: string, short: string): KonErrorRule => ({ id, course, name, wrongFormula, why: { detailed, short } })

export const KOSTEN_ERROR_RULES: readonly KonErrorRule[] = [
  // ---------------------------------------------------------------- Abschreibung und Zins
  rule(
    'kon-abschreibung-halb',
    'Abschreibung nur vom halben Kaufpreis',
    T`\frac{150\,000}{2 \cdot 8} = 9375`,
    'Die Hälfte gehört nur zum Zins. Abgeschrieben wird der ganze Kaufpreis, denn am Ende der Nutzungsdauer ist die Maschine nichts mehr wert.',
    'Halbiert wird nur beim Zins, nicht bei der Abschreibung.',
  ),
  rule(
    'kon-abschreibung-zinssatz',
    'Abschreibung mit dem Zinssatz gerechnet',
    T`0{,}08 \cdot 150\,000 = 12\,000`,
    'Der Zinssatz gehört zum Zins. Die Abschreibung fragt: Auf wie viele Jahre verteilt sich der Kaufpreis?',
    'Für die Abschreibung zählt die Nutzungsdauer, nicht der Zinssatz.',
  ),
  rule(
    'kon-anschaffung-ganz',
    'Ganzer Kaufpreis in einem Jahr',
    T`150\,000 + 6000 + 2000 = 158\,000`,
    'Die Maschine arbeitet viele Jahre lang. Ein einzelnes Jahr trägt deshalb nur seinen Teil des Kaufpreises.',
    'Ein Jahr trägt nur seinen Teil des Kaufpreises.',
  ),
  rule(
    'kon-zins-voll',
    'Zins auf den vollen Kaufpreis',
    T`0{,}08 \cdot 150\,000 = 12\,000`,
    'Am Anfang steckt der ganze Kaufpreis in der Maschine, am Ende nichts mehr. Der Zins rechnet deshalb mit dem Wert, der im Mittel gebunden ist.',
    'Zins auf den mittleren Wert, nicht auf den vollen Kaufpreis.',
  ),
  rule(
    'kon-zins-dauer',
    'Zins durch die Nutzungsdauer geteilt',
    T`\frac{0{,}08 \cdot 75\,000}{8} = 750`,
    'Der Zinssatz gilt schon für ein Jahr. Teilt man noch durch die Jahre, wird der Zins viel zu klein. Durch die Nutzungsdauer teilt man nur bei der Abschreibung.',
    'Der Zinssatz gilt schon je Jahr, geteilt wird nur bei der Abschreibung.',
  ),
  rule(
    'kon-zins-abschreibung',
    'Abschreibung statt Zins',
    T`\frac{150\,000}{8} = 18\,750`,
    'Kaufpreis durch Nutzungsdauer ist die Abschreibung. Für den Zins brauchst du den Zinssatz und das Geld, das im Mittel in der Maschine steckt.',
    'Das ist die Abschreibung. Zum Zins gehört der Zinssatz.',
  ),
  // ---------------------------------------------------------------- Fixkosten und variable Kosten zusammenstellen
  rule(
    'kon-fix-teil',
    'Einen Teil der Fixkosten vergessen',
    T`18\,750 + 2000 = 20\,750`,
    'Fixkosten sind alles, was die Maschine im Jahr kostet, auch wenn sie stillsteht. Hake jede Zeile ab: Abschreibung, Zins, sonstige.',
    'Fixkosten: Abschreibung, Zins und sonstige zusammen.',
  ),
  rule(
    'kon-var-teil',
    'Einen Teil der variablen Kosten vergessen',
    T`0{,}60 + 0{,}65 = 1{,}25`,
    'Jedes Stück kostet Lohn, Material und Energie. Fehlt eine Zeile, wirkt die Maschine billiger, als sie ist.',
    'Je Stück zählen Lohn, Material und Energie.',
  ),
  // ---------------------------------------------------------------- Kosten im Jahr und je Stück
  rule(
    'kon-ohne-fix',
    'Fixkosten vergessen',
    T`20\,000 \cdot 2{,}30 = 46\,000`,
    'Das sind nur die variablen Kosten. Die Fixkosten fallen im Jahr zusätzlich an und müssen von allen Stücken mitgetragen werden.',
    'Es fehlen die Fixkosten.',
  ),
  rule(
    'kon-ohne-var',
    'Variable Kosten vergessen',
    T`\frac{10\,900}{20\,000} \approx 0{,}55`,
    'Das ist nur der Anteil der Fixkosten. Jedes Stück braucht außerdem Lohn, Material und Energie.',
    'Es fehlen Lohn, Material und Energie je Stück.',
  ),
  rule(
    'kon-ohne-menge',
    'Variable Kosten nicht mit der Stückzahl malgenommen',
    T`10\,900 + 2{,}30 = 10\,902{,}30`,
    'Die variablen Kosten gelten für ein Stück, die Fixkosten für ein ganzes Jahr. Beides darf man erst addieren, wenn es sich auf dasselbe bezieht.',
    'Je Stück und je Jahr nie direkt addieren.',
  ),
  rule(
    'kon-fix-mal',
    'Fixkosten mit der Stückzahl malgenommen',
    T`20\,000 \cdot (10\,900 + 2{,}30)`,
    'Fixkosten fallen im Jahr einmal an, egal wie viele Teile entstehen. Mit der Stückzahl wachsen nur die variablen Kosten.',
    'Mit der Stückzahl wachsen nur die variablen Kosten.',
  ),
  rule(
    'kon-stueck-kehrwert',
    'Stückzahl durch Kosten statt Kosten durch Stückzahl',
    T`\frac{20\,000}{56\,900} \approx 0{,}35`,
    'Kosten je Stück heißt: Kosten geteilt durch Stück. Andersherum kommt heraus, wie viele Teile man für einen Euro bekommt.',
    'Kosten je Stück: Kosten durch Stückzahl.',
  ),
  rule(
    'kon-stueck-alles-teilt',
    'Alle Kosten je Stück mit der Menge geteilt',
    T`\frac{2{,}845}{2} \approx 1{,}42`,
    'Bei mehr Stück verteilen sich nur die Fixkosten auf mehr Teile. Lohn, Material und Energie bleiben für jedes Stück gleich.',
    'Nur der Anteil der Fixkosten wird kleiner.',
  ),
  // ---------------------------------------------------------------- Grenzstückzahl
  rule(
    'kon-grenz-einheit',
    'Grenzstückzahl in Euro',
    T`S_G = 17\,611\,\text{Euro}`,
    'Euro im Jahr geteilt durch Euro je Stück: Der Euro kürzt sich weg. Übrig bleibt eine Menge, kein Geldbetrag.',
    'Die Einheit prüfen: Der Euro kürzt sich weg.',
  ),
  rule(
    'kon-grenz-summe',
    'Variable Kosten addiert statt abgezogen',
    T`\frac{26\,750 - 10\,900}{2{,}30 + 1{,}40} \approx 4284`,
    'Entscheidend ist, was B je Stück gegenüber A spart. Das ist der Unterschied der variablen Kosten, nicht ihre Summe.',
    'Unten steht der Unterschied der variablen Kosten.',
  ),
  rule(
    'kon-grenz-fixsumme',
    'Fixkosten addiert statt abgezogen',
    T`\frac{26\,750 + 10\,900}{2{,}30 - 1{,}40} \approx 41\,833`,
    'Die Ersparnis je Stück muss nur ausgleichen, was B im Jahr mehr kostet. Gesucht ist also der Unterschied der Fixkosten.',
    'Oben steht der Unterschied der Fixkosten.',
  ),
  rule(
    'kon-grenz-eine',
    'Nur eine Maschine eingesetzt',
    T`\frac{26\,750}{1{,}40} \approx 19\,107`,
    'Die Grenzstückzahl vergleicht zwei Maschinen. Oben und unten steht deshalb jeweils ein Unterschied zwischen beiden.',
    'Beide Maschinen vergleichen, oben und unten.',
  ),
  rule(
    'kon-grenz-vorzeichen',
    'Reihenfolge nur oben getauscht',
    T`\frac{10\,900 - 26\,750}{2{,}30 - 1{,}40} \approx -17\,611`,
    'Eine Menge kann nicht negativ sein. Oben und unten zieht man die Maschinen in umgekehrter Reihenfolge ab: Mehrkosten im Jahr durch Ersparnis je Stück.',
    'Oben und unten umgekehrt abziehen. Eine Menge ist nie negativ.',
  ),
  rule(
    'kon-grenz-mal',
    'Malgenommen statt geteilt',
    T`15\,850 \cdot 0{,}90 = 14\,265`,
    'Frage: Wie oft muss man die Ersparnis je Stück zusammenbekommen, bis die Mehrkosten im Jahr ausgeglichen sind? „Wie oft passt es hinein“ heißt teilen.',
    'Wie oft passt die Ersparnis in die Mehrkosten? Teilen.',
  ),
  rule(
    'kon-rueck-ohne',
    'Fixkosten der anderen Maschine vergessen',
    T`20\,000 \cdot 0{,}90 = 18\,000`,
    'So viel darf B im Jahr mehr kosten als A. Gefragt sind aber die ganzen Fixkosten, und A hat auch schon welche.',
    'Das ist erst der Unterschied zu A.',
  ),
  rule(
    'kon-kapazitaet',
    'Kapazität nicht beachtet',
    T`\text{geplant } 20\,000 > \text{möglich } 15\,000`,
    'Vergleiche die geplante Menge mit der Kapazität. Kleine Kosten helfen nicht, wenn die Maschine die Menge gar nicht schafft.',
    'Schafft die Maschine die geplante Menge?',
  ),
]
