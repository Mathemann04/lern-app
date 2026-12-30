import { BEND_FAULTS, bendFaultId } from '../kon/bendFaults.ts'
import { BEND_ZONES, bendHoleId, bendHolePlayId, bendZoneId, flatId, grainId, springId, springPlayId, unfoldId } from '../kon/bendFigures.ts'
import { type BendSpotId, bendSpotById, bendTilesId } from '../kon/bendSpots.ts'
import { type Profile, flatLength, maxThickness, minHole, minHoleCentre, minLeg, minRadius, minStep, tableDeduction, toolAngle, toolRadius } from '../kon/bending.ts'
import { numberTex, withUnit } from '../kon/format.ts'
import { type Rational, rat, ratToNumber } from '../rational.ts'
import type { Card } from './cards.ts'

// Lernkarten „Biegen“ und „Gestaltung von Umformteilen“, Teil Biegeteile (M15 Schritt 5). Radien, Winkel, Längen und Mindestmaße rechnet die
// Engine (kon/bending.ts); alle Zahlen sind erfunden (dieselben wie in kon/errorRulesBiegen.ts und errorRulesUmformteile.ts).

const BIEGEN = 'kon-biegen'
const TEILE = 'kon-umformteile'
const T = String.raw
const num = (x: Rational | number, digits = 2) => numberTex(typeof x === 'number' ? x : ratToNumber(x), digits)
const advice = (id: BendSpotId) => `${bendSpotById(id)!.fix}. ${bendSpotById(id)!.reason}.`
const flawOf = (id: BendSpotId) => `${bendSpotById(id)!.name}: ${bendSpotById(id)!.flaw}. Was ändert man?`

// Kleinster Radius: Blech 3 mm, Faktor 0,8
const [S, C] = [rat(3), rat(8, 10)]
const across = minRadius(C, S, 'quer')
const along = minRadius(C, S, 'laengs')
const TOOL = rat(5)
const thickest = maxThickness(C, TOOL, 'laengs')

// Rückfederung: Blech 2 mm, Teil 90° und 12 mm, Faktor 0,97
const [K, PART_R, SHEET] = [rat(97, 100), rat(12), rat(2)]
const angle = toolAngle(K, rat(90))
const inner = toolRadius(K, PART_R, SHEET)

// U-Profil aus 3 mm Blech
const U: Profile = { s: 3, r: 6, legs: [40, 60, 40], turns: [1, 1] }
const V = tableDeduction(U.r, U.s)
const LENGTH = flatLength(U.legs, 2, V)
const Z: Profile = { s: 3, r: 6, legs: [40, 60, 30], turns: [1, -1] }
const LENGTH_Z = flatLength(Z.legs, 2, V)

// Mindestmaße: Blech 3 mm, Radius 6 mm, Loch 8 mm
const [BS, BR, BD] = [rat(3), rat(6), rat(8)]
const hole = minHole(BR, BS)
const centre = minHoleCentre(BR, BS, BD)
const leg = minLeg(BR)
const step = minStep(BS)

const fault = (id: string) => BEND_FAULTS.find((x) => x.id === id)!

export const KON_BIEGEN_CARDS: readonly Card[] = [
  {
    id: 'kon-bogen',
    topic: BIEGEN,
    title: 'Was im Bogen passiert',
    level: 1,
    figures: [bendZoneId()],
    rules: [],
    formulas: [],
    memo: 'Außen wird das Blech gedehnt, innen gestaucht. Dazwischen liegt die neutrale Faser. In der Mitte bleibt ein Kern, der sich nur elastisch verformt.',
    note: 'Daraus folgt fast alles beim Biegen: Außen kann das Blech reißen, innen drückt es sich zur Seite heraus, und der elastische Kern lässt das Teil nach dem Loslassen zurückfedern.',
    examples: [
      { chemTask: 'Ein Blech ist an einer Biegung gerissen. Auf welcher Seite sieht man nach?', lines: [{ label: 'Reißen kann nur, was gezogen wird' }, { label: `${BEND_ZONES[0].name}: ${BEND_ZONES[0].does}. Also außen` }] },
      { chemTask: 'Warum steht ein dickes Blech an den Enden der Biegekante über?', lines: [{ label: `${BEND_ZONES[2].name}: ${BEND_ZONES[2].does}` }, { label: 'Was dort zu viel ist, weicht zur Seite aus' }] },
    ],
    errors: ['kon-mis-bi-seiten', 'kon-mis-bi-kern', 'kon-mis-bi-neutral'],
  },
  {
    id: 'kon-biegefehler',
    topic: BIEGEN,
    title: 'Biegefehler',
    level: 1,
    figures: (['riss', 'winkel', 'wulst', 'loch'] as const).map(bendFaultId),
    rules: [],
    formulas: [],
    memo: 'Riss: zu enger Bogen. Falscher Winkel und falscher Radius: zurückgefedert. Falsche Schenkellänge: Zuschnitt falsch berechnet. Wulst: innen gestaucht. Verzogenes Loch: zu dicht an der Biegung.',
    note: 'Zu jedem Fehler gehört genau eine Frage: Was ist dort mit dem Blech passiert? Aus der Antwort folgt die Abhilfe.',
    examples: (['riss', 'winkel', 'abdruck'] as const).map((id) => ({ chemTask: `${fault(id).name}. Woher kommt das, und was hilft?`, lines: [{ label: `Ursache: ${fault(id).cause}` }, { label: `Abhilfe: ${fault(id).remedy}` }] })),
    errors: ['kon-mis-bi-fehler'],
  },
  {
    id: 'kon-biegeradius',
    topic: BIEGEN,
    title: 'Kleinster Biegeradius',
    level: 1,
    figures: [grainId('quer'), grainId('laengs')],
    rules: [],
    formulas: [T`r_{i,\text{min}} = c \cdot s_0`, T`r_{i,\text{min}} = (c + 0{,}5) \cdot s_0`],
    memo: 'Kleinster Innenradius gleich Faktor mal Blechdicke. Liegt die Biegekante längs zur Walzrichtung, kommt noch eine halbe Blechdicke dazu.',
    note: 'Die Formeln gibt es in der Prüfung nicht, sie musst du auswendig wissen. Den Faktor $c$ für den Werkstoff nennt die Aufgabe. Ist der Radius zu klein, reißt das Blech außen. Das ungünstige „längs“ kannst du dir mit einem Brett merken: Entlang der Fasern spaltet es leicht.',
    examples: [
      { chemTask: `Blech $${num(S)}\\,\\text{mm}$ dick, $c = ${num(C)}$, Kante quer zur Walzrichtung.`, lines: [{ label: 'Faktor mal Dicke:', latex: T`r_{i,\text{min}} = ${num(C)} \cdot ${num(S)} = ${num(across)}\,\text{mm}` }] },
      { chemTask: 'Dasselbe Blech, Kante längs zur Walzrichtung.', lines: [{ label: 'Eine halbe Dicke mehr:', latex: T`r_{i,\text{min}} = (${num(C)} + 0{,}5) \cdot ${num(S)} = ${num(along)}\,\text{mm}` }] },
      { chemTask: `Das Werkzeug hat ${withUnit(ratToNumber(TOOL), 'mm')} Radius, Kante längs. Wie dick darf das Blech höchstens sein?`, lines: [{ label: 'Nach der Dicke umgestellt:', latex: T`s_0 = \frac{${num(TOOL)}}{${num(C)} + 0{,}5} \approx ${num(thickest)}\,\text{mm}` }] },
    ],
    errors: ['kon-mis-bi-scharf', 'kon-mis-bi-dicke', 'kon-mis-bi-walz', 'kon-mis-bi-laengs', 'kon-radius-walzrichtung', 'kon-radius-zuschlag', 'kon-radius-halb-mm', 'kon-radius-geteilt', 'kon-radius-nur-c'],
  },
  {
    id: 'kon-rueckfederung',
    topic: BIEGEN,
    title: 'Rückfederung',
    level: 1,
    figures: [springPlayId()],
    rules: [],
    formulas: [T`k_R = \frac{\alpha_2}{\alpha_1} < 1`],
    memo: 'Lässt das Werkzeug los, geht das Blech ein Stück zurück: Der Biegewinkel wird kleiner, der Radius größer.',
    note: 'Schuld ist der elastische Kern in der Mitte. Stark federt festes Blech, Werkstoff mit kleinem E-Modul und ein weiter Bogen in dünnem Blech. Der Biegewinkel $\\alpha$ zählt ab der flachen Lage, er ist nicht der Winkel zwischen den Schenkeln.',
    examples: [
      { chemTask: 'Hochfestes statt weiches Stahlblech, gleiches Werkzeug. Was ändert sich am Teil?', lines: [{ label: 'Höhere Streckgrenze, also mehr elastische Verformung' }, { label: 'Es federt mehr zurück: Winkel kleiner, Radius größer als bisher' }] },
      { chemTask: 'Radius und Blechdicke werden beide verdoppelt.', lines: [{ label: 'Es zählt das Verhältnis der beiden, und das ist gleich geblieben' }, { label: 'Die Rückfederung bleibt gleich' }] },
      { chemTask: `Das Werkzeug biegt bis $100^\\circ$, $k_R = ${num(K)}$. Was bleibt am Teil?`, lines: [{ label: 'Winkel am Teil:', latex: T`\alpha_2 = ${num(K)} \cdot 100^\circ = 97^\circ` }] },
    ],
    errors: ['kon-mis-bi-bleibt', 'kon-mis-bi-richtung', 'kon-mis-bi-weich', 'kon-mis-bi-emodul', 'kon-mis-bi-verhaeltnis', 'kon-mis-bi-winkel'],
  },
  {
    id: 'kon-ueberbiegen',
    topic: BIEGEN,
    title: 'Winkel und Radius am Werkzeug',
    level: 2,
    figures: [springId(97, 2, 12)],
    rules: [],
    formulas: [T`\alpha_1 = \frac{\alpha_2}{k_R}`, T`r_{i,1} = k_R \cdot \left(r_{i,2} + \frac{s_0}{2}\right) - \frac{s_0}{2}`],
    memo: 'Das Werkzeug biegt weiter und enger, als das Teil werden soll. Winkel durch den Faktor teilen, Radius in der Blechmitte mit dem Faktor malnehmen.',
    note: `Index 1 steht für das Werkzeug, Index 2 für das fertige Teil. Zur Probe schätzen: $\\alpha_1$ ist größer als $\\alpha_2$, $r_{i,1}$ kleiner als $r_{i,2}$. Die Formel $k_R = \\frac{\\alpha_2}{\\alpha_1} = \\frac{r_{i,1} + s_0/2}{r_{i,2} + s_0/2}$ steht in der Prüfung dabei, umstellen musst du sie selbst.`,
    examples: [
      { chemTask: `Am Teil sollen 90° bleiben, $k_R = ${num(K)}$.`, lines: [{ label: 'Winkel am Werkzeug:', latex: T`\alpha_1 = \frac{90^\circ}{${num(K)}} \approx ${num(angle, 1)}^\circ` }] },
      { chemTask: `Am Teil soll der Innenradius ${withUnit(ratToNumber(PART_R), 'mm')} sein, Blech ${withUnit(ratToNumber(SHEET), 'mm')} dick.`, lines: [{ label: 'Halbe Blechdicke dazu, mal Faktor, halbe Blechdicke wieder weg:', latex: T`r_{i,1} = ${num(K)} \cdot (${num(PART_R)} + 1) - 1 = ${num(inner)}\,\text{mm}` }] },
      { chemTask: 'Der Faktor ist nicht bekannt.', lines: [{ label: 'Ein Probestück biegen, nachmessen und teilen:', latex: T`k_R = \frac{97^\circ}{100^\circ} = 0{,}97` }] },
    ],
    errors: ['kon-mis-bi-werkzeugradius', 'kon-feder-winkel', 'kon-feder-prozent', 'kon-feder-kehrwert', 'kon-feder-anteil', 'kon-feder-ziel', 'kon-feder-radius', 'kon-feder-mitte', 'kon-feder-rest', 'kon-feder-ganz'],
  },
  {
    id: 'kon-zuschnitt',
    topic: BIEGEN,
    title: 'Gestreckte Länge',
    level: 1,
    figures: [unfoldId(U)],
    rules: [],
    formulas: [T`L = a + b + c + \dots - n \cdot v`],
    memo: 'Alle Außenmaße zusammenzählen und für jede Biegung den Ausgleichswert abziehen.',
    note: 'Der Ausgleichswert $v$ steht in einer Tabelle, je nach Innenradius und Blechdicke, und gilt für Biegungen um 90°. Abgezogen wird er, weil das Blech die Ecke im Bogen abkürzt. Stehen Innenmaße in der Zeichnung, kommt vorher an jeder Biegung eine Blechdicke dazu.',
    examples: [
      { chemTask: `U-Profil mit den Außenmaßen 40, 60 und 40 mm, $v = ${num(V)}\\,\\text{mm}$.`, lines: [{ label: 'Zwei Biegungen, also zweimal abziehen:', latex: T`L = 40 + 60 + 40 - 2 \cdot ${num(V)} = ${num(LENGTH)}\,\text{mm}` }] },
      { chemTask: `Aus einem ${withUnit(ratToNumber(LENGTH_Z), 'mm')} langen Streifen wird ein Z-Profil mit 40 und 60 mm. Wie lang wird der dritte Schenkel?`, lines: [{ label: 'Nach dem dritten Schenkel umgestellt:', latex: T`c = ${num(LENGTH_Z)} + 2 \cdot ${num(V)} - (40 + 60) = 30\,\text{mm}` }] },
    ],
    errors: ['kon-mis-bi-summe', 'kon-mis-bi-zugabe', 'kon-zuschnitt-plus', 'kon-zuschnitt-einmal', 'kon-zuschnitt-ohne', 'kon-zuschnitt-schenkel', 'kon-zuschnitt-innen', 'kon-zuschnitt-innenmass'],
  },
  {
    id: 'kon-biegelinien',
    topic: BIEGEN,
    title: 'Zuschnitt lesen',
    level: 1,
    figures: [flatId(Z), unfoldId(Z)],
    rules: [],
    formulas: [],
    memo: 'Gestrichelte Linien zeigen, wo gebogen wird. „Hoch“ und „runter“ sagen, in welche Richtung.',
    note: 'Die Stücke zwischen den Linien werden der Reihe nach zu den Schenkeln. Geh das Blech von einem Ende zum anderen durch, eine Linie nach der anderen. Biegt man alle Linien andersherum, entsteht dasselbe Teil, nur umgedreht.',
    examples: [
      { chemTask: 'Zwei Linien, beide „hoch“.', lines: [{ label: 'Beide äußeren Schenkel zeigen in dieselbe Richtung: U-Profil' }] },
      { chemTask: 'Zwei Linien, erst „hoch“, dann „runter“.', lines: [{ label: 'Die äußeren Schenkel zeigen in verschiedene Richtungen: Z-Profil' }] },
    ],
    errors: ['kon-mis-bi-hoch', 'kon-mis-bi-lage'],
  },
  // ---------------------------------------------------------------- Gestaltung von Umformteilen
  {
    id: 'kon-blech-loch',
    topic: TEILE,
    title: 'Loch neben der Biegung',
    level: 1,
    figures: [bendHoleId(3, 6, 8, 10.5, true), bendHolePlayId()],
    rules: [],
    formulas: [T`x \ge r_i + 1{,}5 \cdot s_0`],
    memo: 'Ein Loch neben der Biegung braucht Abstand, sonst wird es oval. Gemessen wird von der Innenfläche des anderen Schenkels bis zum Lochrand.',
    note: 'Diese Regel musst du auswendig wissen. Passt der Abstand nicht, rückt man das Loch weg. Muss es dort bleiben, bohrt man es erst nach dem Biegen, oder ein Schlitz auf der Biegelinie hält die Dehnung vom Loch fern.',
    examples: [
      { chemTask: 'Blech 3 mm, Innenradius 6 mm. Kleinster Abstand bis zum Lochrand?', lines: [{ label: 'Radius und anderthalb Blechdicken:', latex: T`x = 6 + 1{,}5 \cdot 3 = ${num(hole)}\,\text{mm}` }] },
      { chemTask: 'Das Loch hat 8 mm Durchmesser. Wie weit ist es von der Außenfläche bis zur Lochmitte mindestens?', lines: [{ label: 'Blechdicke und halber Durchmesser kommen dazu:', latex: T`${num(hole)} + 3 + \frac{8}{2} = ${num(centre)}\,\text{mm}` }] },
    ],
    errors: ['kon-mis-ut-loch', 'kon-mis-ut-mitte', 'kon-blechloch-radius', 'kon-blechloch-dicke', 'kon-blechloch-vertauscht', 'kon-blechloch-halb', 'kon-blechloch-ganz', 'kon-blechloch-aussen'],
  },
  {
    id: 'kon-blech-mindestmasse',
    topic: TEILE,
    title: 'Kleinste Stufe, kürzester Schenkel',
    level: 1,
    figures: [bendTilesId([{ id: 'stufe', side: 'schlecht' }, { id: 'stufe', side: 'gut' }, { id: 'schenkel', side: 'schlecht' }, { id: 'schenkel', side: 'gut' }])],
    rules: [],
    formulas: [T`y \ge 1{,}2 \cdot s_0`, T`b \ge 4 \cdot r_i`],
    memo: 'Eine Stufe muss etwas höher sein, als das Blech dick ist. Ein Schenkel muss etwa viermal so lang sein wie der Innenradius.',
    note: 'Eine zu niedrige Stufe federt zurück, ein zu kurzer Schenkel rutscht vom Werkzeug. Die Stufe hängt nur an der Blechdicke, der Schenkel nur am Radius. Kürzere Schenkel gehen in einem Gesenk, das das Blech auf ganzer Fläche stützt.',
    examples: [
      { chemTask: 'Blech 3 mm, Innenradius 6 mm. Kleinste Stufe und kürzester Schenkel?', lines: [{ label: 'Stufe:', latex: T`y = 1{,}2 \cdot 3 = ${num(step)}\,\text{mm}` }, { label: 'Schenkel:', latex: T`b = 4 \cdot 6 = ${num(leg)}\,\text{mm}` }] },
      { chemTask: 'Es ist nur Platz für einen 10 mm langen Schenkel. Welcher Innenradius geht höchstens?', lines: [{ label: 'Nach dem Radius umgestellt:', latex: T`r_i = \frac{10}{4} = 2{,}5\,\text{mm}` }] },
    ],
    errors: ['kon-mis-ut-schenkel', 'kon-mis-ut-stufe', 'kon-schenkel-dicke', 'kon-schenkel-aussen', 'kon-schenkel-faktor', 'kon-stufe-radius', 'kon-stufe-dicke', 'kon-stufe-geteilt', 'kon-masse-verwechselt', 'kon-masse-vergleich'],
  },
  {
    id: 'kon-blech-kanten',
    topic: TEILE,
    title: 'Rand, Ecken und Biegekante',
    level: 1,
    figures: [bendTilesId([{ id: 'absatz', side: 'gut' }, { id: 'kontur', side: 'gut' }, { id: 'ecke', side: 'gut' }, { id: 'spitz', side: 'gut' }])],
    rules: [],
    formulas: [],
    memo: 'Absätze weg von der Biegekante, Rand senkrecht zur Kante, Ecken freischneiden, Schenkel nicht spitz auslaufen lassen, an den Enden Platz für den Wulst.',
    note: 'Alle fünf Regeln schützen die Enden der Biegekante. Dort beginnen Risse, und dort bleibt Blech im Weg. Dazu kommt die Lage auf der Tafel: Mit dem Zuschnitt dreht sich auch jede Biegekante zur Walzrichtung.',
    examples: (['absatz', 'ecke', 'wulst'] as const).map((id) => ({ chemTask: flawOf(id), lines: [{ label: advice(id) }] })),
    errors: ['kon-mis-ut-absatz', 'kon-mis-ut-schraeg', 'kon-mis-ut-spitz', 'kon-mis-ut-ecke', 'kon-mis-ut-wulst', 'kon-mis-ut-walz'],
  },
  {
    id: 'kon-blech-werkzeuge',
    topic: TEILE,
    title: 'Einfach zu biegen',
    level: 1,
    figures: [bendTilesId([{ id: 'biegungen', side: 'schlecht' }, { id: 'biegungen', side: 'gut' }, { id: 'ueberbiegen', side: 'schlecht' }, { id: 'ueberbiegen', side: 'gut' }])],
    rules: [],
    formulas: [],
    memo: 'Wenige Biegungen, überall derselbe Radius, Platz zum Überbiegen. Ein Schenkel darf ein grobes Maß haben.',
    note: 'Jede Biegung kostet Zeit und bringt eine kleine Abweichung mit, jeder andere Radius braucht ein anderes Werkzeug. Die Abweichungen summieren sich. Darum bekommt das Maß, auf das es nicht ankommt, eine grobe Toleranz und nimmt sie auf.',
    examples: (['biegungen', 'radius', 'ueberbiegen'] as const).map((id) => ({ chemTask: flawOf(id), lines: [{ label: advice(id) }] })),
    errors: ['kon-mis-ut-scharf', 'kon-mis-ut-viele', 'kon-mis-ut-werkzeug', 'kon-mis-ut-ueberbiegen', 'kon-mis-ut-eng', 'kon-mis-ut-abhilfe'],
  },
]
