import type { MultiChoice, Question, QuestionLevel, SingleChoice } from '../../quiz/types.ts'

// Wissensfragen zum Baustein „Reibung“ der Tätigkeit „Kräfte“ (M10 Schritt 3c-2, Id „reibung“, Nummern ab 1121: Tausender 1,
// Hunderter = Stufe). In eigenen Worten nach docs/PHYSIK.md („Kräfte“, Wissensfragen zur Reibung): Auflagefläche, Haft-, Gleit- und
// Rollreibung, Verformung, Reibungszahlen und wovon sie abhängen, Stick-Slip, Stribeck-Kurve, Bremsen mit ABS, schräg ziehen oder
// schieben. Die Fragen stehen in KRAEFTE_BANK (kraefte.ts). Nummern nie neu vergeben.

const T = String.raw

type MultiSpec = Omit<MultiChoice, 'kind' | 'level' | 'correct'> & { correct: readonly string[] }
const multiAt =
  (level: QuestionLevel) =>
  (spec: MultiSpec): MultiChoice => ({ ...spec, kind: 'multi', level, correct: spec.correct.map((text, i) => ({ id: `r${i + 1}`, text })) })
const single = (q: Omit<SingleChoice, 'kind'>): SingleChoice => ({ ...q, kind: 'single' })

const RB = 'reibung'
const CARD = {
  arten: 'phys-reibungsarten',
  zug: 'phys-reibung-zugkraft',
  bremsen: 'phys-reibung-bremsen',
  schraeg: 'phys-reibung-schraeg',
} as const

// ---------------------------------------------------------------- Grundlagen

const RB_FLAECHE = single({
  id: 'ph-k-rb-flaeche',
  no: 1121,
  level: 1,
  fact: 'friction-area',
  part: RB,
  title: 'Flach oder hochkant',
  prompt: 'Ein Ziegelstein wird einmal flach liegend und einmal hochkant stehend gleichförmig über denselben Tisch geschoben. Wie hängen die beiden Reibungskräfte zusammen?',
  correct: { id: 'r', text: 'Sie sind gleich groß, weil die Normalkraft in beiden Fällen gleich ist.' },
  wrong: [
    { id: 'f1', text: 'Flach liegend ist sie größer, weil mehr Fläche den Tisch berührt.', misconception: 'phys-mis-reibung-flaeche', why: { detailed: 'Wovon hängt die Reibungskraft in der Formel ab, und kommt die Fläche darin vor?', short: 'Steht die Fläche in der Formel?' } },
    { id: 'f2', text: 'Hochkant ist sie größer, weil der Stein dort auf kleiner Fläche stärker drückt.', misconception: 'phys-mis-reibung-druck', why: { detailed: 'Er drückt dort stärker je Quadratzentimeter. Wie groß ist aber die ganze Kraft, mit der er auf den Tisch drückt?', short: 'Und die ganze Kraft auf den Tisch?' } },
  ],
  hint: T`Die Gleitreibung ist $\mu_\mathrm{G}\,F_\mathrm{N}$.`,
  explanation: {
    detailed: T`Die Gleitreibung ist $\mu_\mathrm{G}\,F_\mathrm{N}$; die Auflagefläche kommt darin nicht vor. Auf der großen Fläche drückt jedes Stück schwächer, auf der kleinen jedes Stück stärker; zusammen ist die Normalkraft beide Male $m\,g$.`,
    short: 'Gleich groß: Die Fläche zählt nicht.',
  },
  cards: [CARD.arten],
})

const RB_ARTEN = multiAt(1)({
  id: 'ph-k-rb-arten',
  no: 1122,
  fact: 'friction-kinds-order',
  part: RB,
  title: 'Haften, Gleiten, Rollen',
  prompt: 'Was stimmt über Haft-, Gleit- und Rollreibung?',
  correct: ['Einen ruhenden Körper loszureißen braucht meist mehr Kraft, als ihn weitergleiten zu lassen.', 'Einen Körper auf Rädern zu rollen ist meist viel leichter, als ihn gleiten zu lassen.', 'Alle drei Reibungskräfte wachsen mit der Normalkraft.'],
  wrong: [
    { id: 'f1', text: 'Die Gleitreibung ist größer als die Haftreibung, weil sich der Körper dabei bewegt.', misconception: 'phys-mis-reibung-gleit-groesser', why: { detailed: 'Wann muss man stärker drücken, um einen schweren Schrank zu verschieben: zu Beginn oder wenn er schon rutscht?', short: 'Wann muss man stärker drücken?' } },
    { id: 'f2', text: 'Reibungszahlen sind immer kleiner als 1, sonst wäre die Reibung größer als die Normalkraft.', misconception: 'phys-mis-reibung-mu-klein', why: { detailed: 'Spricht ein Naturgesetz dagegen, dass die Reibung größer ist als die Normalkraft? Denk an Gummi auf trockenem Beton.', short: 'Denk an Gummi auf Beton.' } },
  ],
  hint: T`Meist gilt $\mu_\mathrm{H} > \mu_\mathrm{G} > \mu_\mathrm{R}$.`,
  explanation: {
    detailed: T`Für dieselben Stoffe gilt meist $\mu_\mathrm{H} > \mu_\mathrm{G} > \mu_\mathrm{R}$: Losreißen ist am schwersten, Gleiten leichter, Rollen viel leichter. Jede dieser Reibungen ist die Reibungszahl mal der Normalkraft. Reibungszahlen können auch größer als $1$ sein, etwa bei Gummi auf trockenem Beton.`,
    short: T`$\mu_\mathrm{H} > \mu_\mathrm{G} > \mu_\mathrm{R}$, alle mal $F_\mathrm{N}$.`,
  },
  cards: [CARD.arten],
})

const RB_RUHEND = single({
  id: 'ph-k-rb-ruhend',
  no: 1123,
  level: 1,
  fact: 'static-friction-zero',
  part: RB,
  title: 'Schrank ohne Schieben',
  prompt: T`Ein Schrank steht auf einem waagerechten Boden; niemand schiebt ihn. Die Haftreibungszahl ist $\mu_\mathrm{H} = 0{,}4$. Wie groß ist die Haftreibungskraft auf den Schrank?`,
  correct: { id: 'r', text: 'Sie ist 0, weil keine Kraft längs des Bodens an ihm zieht.' },
  wrong: [
    { id: 'f1', text: T`Sie ist $0{,}4\,m\,g$, denn die Haftreibung hält ihn fest.`, misconception: 'phys-mis-reibung-haft-immer-max', why: { detailed: 'Wäre sie so groß, in welche Richtung würde sie den ruhenden Schrank dann beschleunigen?', short: 'Wohin würde sie ihn dann ziehen?' } },
    { id: 'f2', text: 'Sie ist so groß wie bei jeder Berührung zweier Flächen, auch ohne Schieben.', misconception: 'phys-mis-reibung-immer', why: { detailed: 'Wogegen sollte die Reibung arbeiten, wenn nichts längs des Bodens zieht?', short: 'Wogegen arbeitet sie hier?' } },
  ],
  hint: 'Die Haftreibung ist so groß, wie sie sein muss, damit der Körper ruht.',
  explanation: {
    detailed: T`Die Haftreibung passt sich an: Sie ist so groß wie die Kraft, die längs des Bodens zieht, höchstens $\mu_\mathrm{H}\,F_\mathrm{N}$. Zieht nichts, ist sie $0$. Der Höchstwert $0{,}4\,m\,g$ sagt nur, wie stark man drücken müsste, bis der Schrank rutscht.`,
    short: T`$0$: Es zieht nichts.`,
  },
  cards: [CARD.zug],
})

const RB_ZAHL = multiAt(1)({
  id: 'ph-k-rb-zahl',
  no: 1124,
  fact: 'friction-coefficient-depends',
  part: RB,
  title: 'Wovon hängt die Reibungszahl ab?',
  prompt: 'In einer Tabelle stehen Reibungszahlen für viele Stoffpaare. Wovon hängt eine Reibungszahl ab?',
  correct: ['Von den beiden Stoffen, die sich berühren.', 'Vom Zustand der Flächen, etwa trocken, nass oder geschmiert.', 'Davon, ob der Körper haftet, gleitet oder rollt.'],
  wrong: [
    { id: 'f1', text: 'Von der Größe der Fläche, mit der der Körper aufliegt.', misconception: 'phys-mis-reibung-flaeche', why: { detailed: 'Schiebt man einen Ziegel flach oder hochkant über den Tisch: Ändert sich dabei etwas an den Stoffen oder an ihrem Zustand?', short: 'Ändert sich etwas an den Stoffen?' } },
    { id: 'f2', text: 'Von der Masse des Körpers: Ein schwerer Körper hat eine größere Reibungszahl.', misconception: 'phys-mis-reibung-mu-masse', why: { detailed: 'Die Reibungskraft eines schweren Körpers ist größer. Steckt seine Masse dafür schon in einem anderen Teil der Formel?', short: 'Wo steckt die Masse schon?' } },
  ],
  hint: T`In $F_\mathrm{R} = \mu\,F_\mathrm{N}$ steckt das Gewicht in $F_\mathrm{N}$, der Rest in $\mu$.`,
  explanation: {
    detailed: T`Die Reibungszahl beschreibt das Stoffpaar und den Zustand der Flächen; für Haften, Gleiten und Rollen gibt es eigene Zahlen. Die Masse steckt in der Normalkraft, nicht in $\mu$, und die Auflagefläche spielt keine Rolle.`,
    short: 'Stoffpaar, Zustand, Art der Reibung.',
  },
  cards: [CARD.arten],
})

// ---------------------------------------------------------------- Vertiefung

const RB_ROLL = single({
  id: 'ph-k-rb-roll',
  no: 1221,
  level: 2,
  fact: 'rolling-deformation',
  part: RB,
  title: 'Woher kommt die Rollreibung?',
  prompt: 'Ein Rad rollt über eine Straße, ohne zu rutschen. Wodurch entsteht die Rollreibung?',
  correct: { id: 'r', text: 'Rad und Straße verformen sich an der Berührstelle, bei jeder Umdrehung neu.' },
  wrong: [
    { id: 'f1', text: 'Das Rad rutscht an der Berührstelle ständig ein kleines Stück über die Straße.', misconception: 'phys-mis-reibung-roll-rutscht', why: { detailed: 'Wenn ein Rad rollt, ohne zu rutschen: Bewegt sich die Stelle des Reifens, die gerade die Straße berührt, gegen die Straße?', short: 'Bewegt sich die Berührstelle?' } },
    { id: 'f2', text: 'Durch dieselben Unebenheiten wie beim Gleiten, darum ist sie etwa gleich groß.', misconception: 'phys-mis-reibung-roll-rau', why: { detailed: 'Wäre Rollen dann viel leichter als Gleiten, wie man es bei jedem Wagen merkt?', short: 'Wäre Rollen dann viel leichter?' } },
  ],
  hint: 'Ein harter Stahlreifen auf einer Schiene rollt viel leichter als ein weicher Reifen auf Sand.',
  explanation: {
    detailed: 'Beim Rollen ruht die Berührstelle; es reiben keine Flächen aneinander. Rad und Unterlage werden aber an der Berührstelle zusammengedrückt und federn danach nicht ganz verlustfrei zurück. Darum rollen harte Räder auf harter Unterlage am leichtesten, und die Rollreibung ist viel kleiner als die Gleitreibung.',
    short: 'Verformung an der Berührstelle.',
  },
  cards: [CARD.arten],
})

const RB_GUMMI = single({
  id: 'ph-k-rb-gummi',
  no: 1222,
  level: 2,
  fact: 'friction-above-one',
  part: RB,
  title: 'Reibungszahl größer als 1',
  prompt: T`Für einen Rennreifen auf trockenem Asphalt gibt ein Hersteller $\mu_\mathrm{H} = 1{,}2$ an. Was folgt daraus?`,
  correct: { id: 'r', text: 'Das ist möglich: Die Haftreibung kann dann größer werden als die Normalkraft.' },
  wrong: [
    { id: 'f1', text: 'Das ist ein Fehler, denn die Reibung kann nie größer sein als die Normalkraft.', misconception: 'phys-mis-reibung-mu-klein', why: { detailed: 'Welches Gesetz sollte das verbieten? Die Reibungszahl ist ein Messwert für ein Stoffpaar.', short: 'Welches Gesetz verbietet das?' } },
    { id: 'f2', text: 'Das ist möglich, aber nur, weil breite Rennreifen viel Fläche auf die Straße bringen.', misconception: 'phys-mis-reibung-flaeche', why: { detailed: 'Kommt die Auflagefläche in der Formel für die Reibung überhaupt vor?', short: 'Kommt die Fläche in der Formel vor?' } },
  ],
  hint: T`$F_\mathrm{RH,max} = \mu_\mathrm{H}\,F_\mathrm{N}$.`,
  explanation: {
    detailed: T`Reibungszahlen sind Messwerte für ein Stoffpaar und können größer als $1$ sein, besonders bei weichem Gummi auf rauem, trockenem Untergrund. Mit $\mu_\mathrm{H} = 1{,}2$ kann die Haftreibung bis $1{,}2\,F_\mathrm{N}$ gehen. Die Breite der Reifen ändert an der Formel nichts.`,
    short: T`Möglich: $\mu$ kann größer als $1$ sein.`,
  },
  cards: [CARD.arten],
})

const RB_STICKSLIP = single({
  id: 'ph-k-rb-stickslip',
  no: 1223,
  level: 2,
  fact: 'stick-slip',
  part: RB,
  title: 'Warum quietscht die Tür?',
  prompt: 'Eine Tür quietscht beim langsamen Öffnen, Kreide quietscht an der Tafel. Was passiert dabei an der Berührstelle?',
  correct: { id: 'r', text: 'Sie haftet, rutscht los und haftet wieder, weil die Haftreibung größer ist als die Gleitreibung.' },
  wrong: [
    { id: 'f1', text: 'Unebenheiten der Flächen lassen sie hüpfen; auf ganz glatten Flächen gäbe es das Quietschen nicht.', misconception: 'phys-mis-reibung-stick-uneben', why: { detailed: 'Warum hilft dann ein Tropfen Öl, der die Unebenheiten gar nicht wegnimmt?', short: 'Warum hilft dann Öl?' } },
    { id: 'f2', text: 'Die Gleitreibung wird immer größer, je schneller es geht, bis alles wieder stehen bleibt.', misconception: 'phys-mis-reibung-tempo', why: { detailed: 'Hängt die trockene Gleitreibung $\\mu_\\mathrm{G}\\,F_\\mathrm{N}$ von der Geschwindigkeit ab?', short: 'Steht das Tempo in der Formel?' } },
  ],
  hint: 'Vergleiche, wie viel Kraft das Losreißen braucht und wie viel das Weitergleiten.',
  explanation: {
    detailed: 'Das nennt man Stick-Slip („Haften und Rutschen“). Die Kraft baut sich auf, bis sie die größte Haftreibung erreicht; dann rutscht die Stelle los. Weil die Gleitreibung kleiner ist, schnellt sie vor, die Spannung lässt nach, sie bleibt wieder haften. Das wiederholt sich viele Male in der Sekunde. Schmieren oder ein anderes Stoffpaar mit kleinerem Unterschied hilft.',
    short: 'Haften und Rutschen im Wechsel.',
  },
  cards: [CARD.zug],
})

const RB_BREMSWEG = single({
  id: 'ph-k-rb-bremsweg',
  no: 1224,
  level: 2,
  fact: 'braking-distance-mass',
  part: RB,
  title: 'Leerer und beladener Lkw',
  prompt: 'Ein leerer und ein voll beladener Lkw mit denselben Reifen fahren gleich schnell und bremsen auf derselben Straße mit blockierten Rädern. Wie hängen ihre Bremswege zusammen?',
  correct: { id: 'r', text: T`Sie sind gleich lang, weil die Verzögerung $\mu_\mathrm{G}\,g$ nicht von der Masse abhängt.` },
  wrong: [
    { id: 'f1', text: 'Der beladene braucht länger, weil er träger ist und beim Bremsen viel mehr Schwung hat.', misconception: 'phys-mis-reibung-bremsweg-laenger', why: { detailed: 'Er ist träger. Wächst aber nicht auch die Reibungskraft, die ihn bremst?', short: 'Wächst nicht auch die Reibung?' } },
    { id: 'f2', text: 'Der beladene braucht weniger, weil er stärker auf die Straße drückt.', misconception: 'phys-mis-reibung-bremsweg-kuerzer', why: { detailed: 'Die Reibung wächst. Muss sie aber nicht auch eine größere Masse abbremsen?', short: 'Und die größere Masse?' } },
  ],
  hint: T`Bremskraft $\mu_\mathrm{G}\,m\,g$, Verzögerung nach dem 2. Axiom.`,
  explanation: {
    detailed: T`Die Bremskraft ist $\mu_\mathrm{G}\,m\,g$ und wächst mit der Masse; sie muss aber auch die größere Masse verzögern. Nach dem 2. Axiom ist $a = \mu_\mathrm{G}\,g$, für beide gleich: Mit gleicher Geschwindigkeit sind auch die Bremswege gleich. (In echt bremst der beladene Lkw oft schlechter, weil seine Bremsen an ihre Grenze kommen.)`,
    short: 'Gleich: Die Masse kürzt sich.',
  },
  cards: [CARD.bremsen],
})

// ---------------------------------------------------------------- Klausurniveau

const RB_STRIBECK = single({
  id: 'ph-k-rb-stribeck',
  no: 1321,
  level: 3,
  fact: 'stribeck-curve',
  part: RB,
  title: 'Stribeck-Kurve',
  prompt: 'Ein geschmiertes Gleitlager läuft aus dem Stand an und dreht immer schneller. Wie ändert sich die Reibung (Stribeck-Kurve)?',
  correct: { id: 'r', text: 'Erst fällt sie stark, am kleinsten ist sie, sobald der Schmierfilm trägt, dann steigt sie wieder.' },
  wrong: [
    { id: 'f1', text: 'Sie wird immer kleiner, je schneller das Lager dreht, weil der Schmierfilm die Flächen immer besser trennt.', misconception: 'phys-mis-reibung-stribeck-sinkt', why: { detailed: 'Trennt der Film die Flächen ganz, reibt nur noch der Schmierstoff. Wie hängt die Reibung in einer zähen Flüssigkeit vom Tempo ab?', short: 'Und die Reibung im Schmierstoff?' } },
    { id: 'f2', text: 'Sie bleibt nach dem Anlaufen gleich groß, weil die Gleitreibung nicht vom Tempo abhängt.', misconception: 'phys-mis-reibung-trocken-regel', why: { detailed: 'Diese Regel gilt für trockene Flächen. Gilt sie auch, wenn sich zwischen den Flächen ein Schmierfilm aufbaut?', short: 'Gilt die Regel auch geschmiert?' } },
  ],
  hint: 'Denk an die Bereiche: Haften, trockene Reibung, Mischreibung, Reibung im Schmierstoff.',
  explanation: {
    detailed: 'Im Stand haftet das Lager. Läuft es an, berühren sich die Flächen erst noch (trockene Reibung, dann Mischreibung); mit dem Tempo baut sich ein Schmierfilm auf, und die Reibung fällt. Trennt der Film die Flächen ganz, ist sie am kleinsten. Danach reibt nur noch der Schmierstoff, und diese Reibung wächst mit der Geschwindigkeit wieder an.',
    short: 'Erst fallend, Minimum, dann steigend.',
  },
  cards: [CARD.zug],
})

const RB_MISCH = multiAt(3)({
  id: 'ph-k-rb-misch',
  no: 1322,
  fact: 'stribeck-regions',
  part: RB,
  title: 'Bereiche der Stribeck-Kurve',
  prompt: 'Was stimmt über die Bereiche der Stribeck-Kurve eines geschmierten Lagers?',
  correct: ['Bei Mischreibung berühren sich die Flächen noch an einzelnen Stellen.', 'Bei Flüssigkeitsreibung trennt ein Schmierfilm die Flächen ganz.', 'Am kleinsten ist die Reibung etwa dort, wo die Flüssigkeitsreibung beginnt.'],
  wrong: [
    { id: 'f1', text: 'Bei Mischreibung trennt der Schmierfilm die Flächen schon ganz.', misconception: 'phys-mis-reibung-misch-getrennt', why: { detailed: 'Was wäre dann an dieser Reibung „gemischt“?', short: 'Was wäre dann gemischt?' } },
    { id: 'f2', text: 'Je schneller das Lager läuft, desto kleiner wird die Reibung immer weiter.', misconception: 'phys-mis-reibung-stribeck-sinkt', why: { detailed: 'Wie hängt die Reibung in einer zähen Flüssigkeit von der Geschwindigkeit ab?', short: 'Und in der Flüssigkeit?' } },
  ],
  hint: 'Mischreibung heißt: Teils reiben die Flächen, teils der Schmierstoff.',
  explanation: {
    detailed: 'Bei Mischreibung trägt der Schmierfilm erst teilweise; an einzelnen Stellen berühren sich die Flächen noch. Bei Flüssigkeitsreibung trennt er sie ganz. Am Übergang ist die Reibung am kleinsten; danach wächst die Reibung im Schmierstoff mit dem Tempo. Darum legt man Lager so aus, dass sie im Betrieb knapp in der Flüssigkeitsreibung laufen.',
    short: 'Misch: teils Berührung; Flüssigkeit: ganz getrennt; Minimum am Übergang.',
  },
  cards: [CARD.zug],
})

const RB_ABS = single({
  id: 'ph-k-rb-abs',
  no: 1323,
  level: 3,
  fact: 'abs-static-friction',
  part: RB,
  title: 'Bremsen mit ABS',
  prompt: 'Warum bremst ein Auto mit ABS auf trockener Straße meist auf kürzerem Weg als mit blockierten Rädern?',
  correct: { id: 'r', text: 'Mit ABS rollen die Räder und haften; Haftreibung kann größer sein als Gleitreibung.' },
  wrong: [
    { id: 'f1', text: 'Das stimmt nicht: Blockierte Räder bremsen am stärksten, weil sie sich gar nicht mehr drehen.', misconception: 'phys-mis-reibung-blockieren', why: { detailed: 'Welche Reibung wirkt zwischen Reifen und Straße, wenn die Reifen über die Straße rutschen?', short: 'Welche Reibung wirkt beim Rutschen?' } },
    { id: 'f2', text: 'Mit ABS wirkt Rollreibung, und die ist die größte der drei Reibungsarten.', misconception: 'phys-mis-reibung-roll-groesser', why: { detailed: 'Rollt man schwere Lasten auf Rädern, weil die Rollreibung so groß ist?', short: 'Warum rollt man Lasten auf Rädern?' } },
  ],
  hint: 'Rollt ein Rad, ohne zu rutschen, ruht der Reifen an der Stelle, die die Straße berührt.',
  explanation: {
    detailed: 'Mit ABS drehen sich die Räder beim Bremsen weiter. An der Berührstelle ruht der Reifen gegen die Straße, dort wirkt Haftreibung bis zu ihrem Höchstwert. Blockierte Räder rutschen; dann wirkt die kleinere Gleitreibung. Dazu bleibt das Auto mit ABS lenkbar.',
    short: 'Haftreibung statt Gleitreibung.',
  },
  cards: [CARD.bremsen],
})

const RB_SCHRAEG = single({
  id: 'ph-k-rb-schraeg',
  no: 1324,
  level: 3,
  fact: 'pull-or-push-slanted',
  part: RB,
  title: 'Schräg ziehen oder schräg schieben',
  prompt: 'Eine Kiste soll gleichförmig über den Boden gleiten. Man kann sie an einem Seil schräg nach oben ziehen oder mit einer Stange unter demselben Winkel schräg von oben schieben. Was braucht weniger Kraft?',
  correct: { id: 'r', text: 'Ziehen: Der Teil der Kraft nach oben entlastet den Boden, die Reibung wird kleiner.' },
  wrong: [
    { id: 'f1', text: 'Beides gleich viel, weil der Winkel und die Kiste dieselben sind.', misconception: 'phys-mis-reibung-ziehen-schieben', why: { detailed: 'Zerlege beide Kräfte: Zeigt ihr Teil quer zum Boden jeweils in dieselbe Richtung?', short: 'Zerlege beide Kräfte.' } },
    { id: 'f2', text: 'Schieben, weil man von oben sein eigenes Gewicht mit einsetzen und so kräftiger drücken kann.', misconception: 'phys-mis-reibung-druecken-hilft', why: { detailed: 'Was passiert mit der Normalkraft, wenn man die Kiste von oben auf den Boden drückt?', short: 'Was passiert mit der Normalkraft?' } },
  ],
  hint: T`Die Normalkraft ist $m\,g \mp F\sin\beta$.`,
  explanation: {
    detailed: T`Beim Ziehen nach oben ist $F_\mathrm{N} = m\,g - F\sin\beta$, beim Schieben von oben $m\,g + F\sin\beta$. Mit der Normalkraft wächst die Reibung: Wer schräg von oben schiebt, drückt die Kiste an den Boden und muss mehr Reibung überwinden.`,
    short: 'Ziehen: kleinere Normalkraft.',
  },
  cards: [CARD.schraeg],
})

const RB_ABHILFE = multiAt(3)({
  id: 'ph-k-rb-abhilfe',
  no: 1325,
  fact: 'stick-slip-remedy',
  part: RB,
  title: 'Was hilft gegen Stick-Slip?',
  prompt: 'Der Schlitten einer Werkzeugmaschine ruckelt bei langsamer Fahrt (Stick-Slip). Was hilft dagegen?',
  correct: ['Die Führung schmieren.', 'Ein Stoffpaar wählen, bei dem sich Haft- und Gleitreibung kaum unterscheiden.'],
  wrong: [
    { id: 'f1', text: 'Die Auflagefläche des Schlittens vergrößern.', misconception: 'phys-mis-reibung-flaeche', why: { detailed: 'Ändert eine größere Fläche etwas an den Reibungszahlen?', short: 'Ändert die Fläche die Reibungszahlen?' } },
    { id: 'f2', text: 'Ein Stoffpaar wählen, bei dem die Haftreibung viel größer ist als die Gleitreibung.', misconception: 'phys-mis-reibung-stick-unterschied', why: { detailed: 'Was passiert beim Losreißen, wenn die Reibung danach plötzlich stark abfällt?', short: 'Was passiert beim Losreißen?' } },
  ],
  hint: 'Stick-Slip kommt vom Sprung der Reibung beim Losreißen.',
  explanation: {
    detailed: 'Stick-Slip entsteht, weil die Reibung beim Losreißen von der Haft- auf die kleinere Gleitreibung springt: Der Schlitten schnellt vor und bleibt wieder haften. Je kleiner dieser Sprung, desto ruhiger läuft er. Schmieren und ein passendes Stoffpaar (etwa mit Kunststoffbelag) verkleinern ihn; die Fläche ändert nichts.',
    short: 'Schmieren, Stoffpaar mit kleinem Sprung.',
  },
  cards: [CARD.zug],
})

export const REIBUNG_QUESTIONS: readonly Question[] = [RB_FLAECHE, RB_ARTEN, RB_RUHEND, RB_ZAHL, RB_ROLL, RB_GUMMI, RB_STICKSLIP, RB_BREMSWEG, RB_STRIBECK, RB_MISCH, RB_ABS, RB_SCHRAEG, RB_ABHILFE]
