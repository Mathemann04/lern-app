import type { Explanation } from '../quiz/types.ts'

// Zwei Ausführungen desselben Schweißteils vergleichen (M15 Schritt 6, Vorlesung FGK-V 242–272; Frageart der Prüfungen mit 4 und 7 Punkten):
// Merkmale, die für die erste, die zweite oder beide gelten, und die Wahl nach der Lage. In der Aufgabe heißen sie A und B, welche von beiden
// A ist, wechselt. Gezeichnet in ui/kon/WeldCaseView.tsx. Alle Teile und Lagen sind eigene.

export type Side2 = 'eins' | 'zwei'
export type Trait = {
  readonly id: string
  // Eigenschaft als Satzteil: „Kommt mit weniger Nähten aus“
  readonly text: string
  readonly holds: Side2 | 'beide'
  readonly why: string
  readonly mis: string
  // ist die Eigenschaft ein Vorteil oder ein Nachteil?
  readonly good: boolean
}
export type WeldChoice = {
  readonly id: string
  // Lage: „Gebraucht werden 5000 Stück im Jahr.“
  readonly when: string
  readonly pick: Side2
  // richtige Begründung; dazu ein falscher Grund für dieselbe und zwei Gründe für die andere Ausführung
  readonly reason: string
  readonly wrongSame: readonly [text: string, mis: string, why: Explanation]
  readonly wrongOther: readonly (readonly [text: string, mis: string, why: Explanation])[]
}
export type WeldCase = {
  readonly id: string
  readonly name: string
  // kurze Beschreibung der beiden Ausführungen
  readonly eins: string
  readonly zwei: string
  readonly traits: readonly Trait[]
  readonly choices: readonly WeldChoice[]
}

const say = (detailed: string, short: string): Explanation => ({ detailed, short })
const t = (id: string, text: string, holds: Trait['holds'], good: boolean, mis: string, why: string): Trait => ({ id, text, holds, why, mis, good })

export const WELD_CASES: readonly WeldCase[] = [
  {
    id: 'kasten',
    name: 'Rechteckiger Kasten aus Blech',
    eins: 'vier ebene Bleche mit vier Längsnähten',
    zwei: 'zwei gebogene Hälften mit zwei Längsnähten',
    traits: [
      t('naehte', 'Kommt mit weniger Nähten aus', 'zwei', true, 'kon-mis-sn-teile', 'Zwei Kanten sind gebogen, also bleiben nur zwei Nähte'),
      t('verzug', 'Verzieht sich beim Schweißen weniger', 'zwei', true, 'kon-mis-sn-einseitig', 'Jede gesparte Naht spart auch Verzug'),
      t('teile', 'Besteht aus mehr Einzelteilen', 'eins', false, 'kon-mis-sn-teile', 'Vier Bleche stehen gegen zwei Hälften'),
      t('biegen', 'Braucht eine Biegemaschine', 'zwei', false, 'kon-mis-sn-kante', 'Die Hälften müssen erst gebogen werden'),
      t('dick', 'Geht auch mit sehr dickem Blech', 'eins', true, 'kon-mis-sn-kante', 'Sehr dickes Blech lässt sich nicht mehr eng biegen, wohl aber schweißen'),
      t('zusatz', 'Muss vor dem Schweißen ausgerichtet werden', 'beide', false, 'kon-mis-sn-vorteil', 'Zusammengesetzt und ausgerichtet werden muss jedes Schweißteil'),
    ],
    choices: [
      {
        id: 'serie', when: 'Gebraucht werden viele tausend Stück aus dünnem Blech.', pick: 'zwei', reason: 'Bei jedem Stück fallen zwei Nähte weg',
        wrongSame: ['Gebogenes Blech braucht gar keine Naht', 'kon-mis-sn-kante', say('Ganz ohne Naht geht der Kasten auch so nicht zu. Zähle nach.', 'Ganz ohne Naht geht der Kasten nicht zu.')],
        wrongOther: [['Mehr Einzelteile machen das Teil billiger', 'kon-mis-sn-teile', say('Jedes Einzelteil muss zugeschnitten, ausgerichtet und angeschweißt werden.', 'Jedes Einzelteil macht Arbeit.')], ['Mehr Nähte halten immer besser', 'kon-mis-sn-sicher', say('Gefragt ist der Preis bei großer Stückzahl. Was kostet jede Naht?', 'Was kostet jede Naht?')]],
      },
      {
        id: 'dick', when: 'Gebraucht wird ein einziger Kasten aus sehr dickem Blech.', pick: 'eins', reason: 'So dickes Blech lässt sich kaum eng biegen',
        wrongSame: ['Vier Nähte verziehen das Teil weniger als zwei', 'kon-mis-sn-einseitig', say('Mehr Nähte ziehen auch mehr. Lies noch einmal, was für ein Kasten gebraucht wird.', 'Mehr Nähte ziehen auch mehr.')],
        wrongOther: [['Biegen geht bei jeder Blechdicke gleich gut', 'kon-mis-sn-kante', say('Vergleiche in Gedanken ein Blatt Papier mit einem Brett.', 'Vergleiche in Gedanken Papier mit einem Brett.')], ['Bei einem Stück zählt nur die Zahl der Nähte', 'kon-mis-sn-stueck', say('Prüfe zuerst, ob sich dieses Blech überhaupt so herstellen lässt.', 'Lässt sich das Blech überhaupt so herstellen?')]],
      },
    ],
  },
  {
    id: 'flansch',
    name: 'Rohr mit Flansch',
    eins: 'Flansch über das Rohr geschoben, Kehlnaht außen',
    zwei: 'Rohr stumpf an den Flansch gesetzt, beide Kanten angeschrägt',
    traits: [
      t('vorbereitung', 'Kommt ohne schräge Nahtkanten aus', 'eins', true, 'kon-mis-sn-absatz', 'Eine Kehlnaht liegt in der Ecke, die sowieso da ist'),
      t('fraesen', 'Braucht vor dem Schweißen einen Arbeitsgang mehr', 'zwei', false, 'kon-mis-sn-absatz', 'Die Kanten müssen erst angeschrägt werden, und das bei jedem Stück'),
      t('lage', 'Hält das Rohr schon beim Zusammenstecken in der Mitte', 'eins', true, 'kon-mis-sn-absatz', 'Das Rohr steckt in der Bohrung des Flansches'),
      t('vorrichtung', 'Braucht eine Vorrichtung, die das Rohr in der Mitte hält', 'zwei', false, 'kon-mis-sn-absatz', 'Stumpf aufgesetzt kann das Rohr verrutschen'),
      t('aussen', 'Lässt sich von außen schweißen', 'beide', true, 'kon-mis-sn-zugang', 'An beide Nähte kommt der Brenner von außen heran'),
      t('verzug', 'Verzieht sich beim Abkühlen etwas', 'beide', false, 'kon-mis-sn-zurueck', 'Jede Naht zieht sich beim Abkühlen zusammen'),
    ],
    choices: [
      {
        id: 'serie', when: 'Gesucht ist die billigere Lösung für ein Rohr mit wenig Druck.', pick: 'eins', reason: 'Das Anschrägen der Kanten entfällt',
        wrongSame: ['Eine Kehlnaht braucht kein Schweißgut', 'kon-mis-sn-gleich', say('Schweißgut braucht jede Naht. Welcher Arbeitsgang fällt weg?', 'Schweißgut braucht jede Naht.')],
        wrongOther: [['Angeschrägte Kanten sparen einen Arbeitsgang', 'kon-mis-sn-absatz', say('Das Anschrägen ist selbst ein Arbeitsgang, und das bei jedem Stück.', 'Anschrägen ist selbst ein Arbeitsgang.')], ['Stumpf gesetzt richtet sich das Rohr von selbst aus', 'kon-mis-sn-sorgfalt', say('Stumpf aufgesetzt hält das Rohr nichts in der Mitte.', 'Stumpf aufgesetzt kann das Rohr verrutschen.')]],
      },
      {
        id: 'innen', when: 'Innen darf am Übergang keine Kante und keine Fuge sein, weil sich dort Schmutz festsetzt.', pick: 'zwei', reason: 'Rohr und Flansch gehen innen glatt ineinander über',
        wrongSame: ['Diese Naht verzieht das Teil überhaupt nicht', 'kon-mis-sn-zurueck', say('Verzug gibt es bei jeder Naht. Schau dir den Übergang innen an.', 'Verzug gibt es bei jeder Naht.')],
        wrongOther: [['Das Rohrende im Flansch schließt innen bündig und ohne Fuge ab', 'kon-mis-sn-hohl', say('Zwischen Rohr und Bohrung bleibt innen ein Spalt, denn geschweißt ist nur außen.', 'Geschweißt ist nur außen.')], ['Die Kehlnaht läuft auch durch die Fuge innen', 'kon-mis-sn-zugang', say('Die Naht sitzt nur dort, wo der Brenner war.', 'Die Naht sitzt nur dort, wo der Brenner war.')]],
      },
    ],
  },
  {
    id: 'konsole',
    name: 'Konsole für eine Maschine',
    eins: 'zwei Bleche und zwei Rippen verschweißt',
    zwei: 'ein gebogenes Blech mit einer Rippe in der Mitte',
    traits: [
      t('naehte', 'Braucht mehr Schweißnaht', 'eins', false, 'kon-mis-sn-teile', 'Die Ecke und zwei Rippen müssen geschweißt werden'),
      t('teile', 'Besteht aus nur zwei Einzelteilen', 'zwei', true, 'kon-mis-sn-teile', 'Ein gebogenes Blech und eine Rippe'),
      t('ecke', 'Hat in der Ecke gar keine Naht', 'zwei', true, 'kon-mis-sn-haeufen', 'Die Ecke ist gebogen'),
      t('werkzeug', 'Lässt sich ohne Biegen herstellen', 'eins', true, 'kon-mis-sn-kante', 'Alle Teile sind eben'),
      t('steif', 'Wird durch Rippen steif', 'beide', true, 'kon-mis-sn-vorteil', 'In beiden Ausführungen stützt mindestens eine Rippe die Ecke'),
      t('blech', 'Entsteht aus einfachem Blech', 'beide', true, 'kon-mis-sn-guss', 'Beide kommen ohne Guss- oder Drehteile aus'),
    ],
    choices: [
      {
        id: 'serie', when: 'Gebraucht werden mehrere hundert Stück, und im Betrieb steht eine Biegemaschine.', pick: 'zwei', reason: 'Weniger Teile und weniger Naht je Stück',
        wrongSame: ['Ohne Rippe wäre sie noch steifer', 'kon-mis-sn-vorteil', say('Gerade die Rippe macht die Ecke steif. Vergleiche Teile und Nähte.', 'Gerade die Rippe macht die Ecke steif.')],
        wrongOther: [['Zwei Rippen sind in der Herstellung billiger als eine', 'kon-mis-sn-teile', say('Jede Rippe wird zugeschnitten, ausgerichtet und rundum angeschweißt.', 'Jede Rippe macht Arbeit.')], ['Eine geschweißte Ecke verzieht sich nicht', 'kon-mis-sn-zurueck', say('Gerade die Naht in der Ecke zieht die Bleche zusammen.', 'Gerade die Naht zieht die Bleche zusammen.')]],
      },
      {
        id: 'einzel', when: 'Gebraucht wird ein Einzelstück, und eine Biegemaschine gibt es nicht.', pick: 'eins', reason: 'Zuschneiden und Schweißen genügen',
        wrongSame: ['Mehr Nähte machen jedes Teil genauer', 'kon-mis-sn-einseitig', say('Jede Naht bringt Verzug mit. Welche Maschine fehlt im Betrieb?', 'Jede Naht bringt Verzug mit.')],
        wrongOther: [['Die Zahl der Stücke spielt keine Rolle, Biegen ist immer besser', 'kon-mis-sn-stueck', say('Lies die Lage noch einmal: Womit müsste man biegen?', 'Womit müsste man biegen?')], ['Dickes Blech lässt sich von Hand scharf biegen', 'kon-mis-sn-kante', say('Von Hand geht das nicht genau, und scharf biegen kann man Blech nie.', 'Von Hand geht das nicht genau.')]],
      },
    ],
  },
  {
    id: 'boden',
    name: 'Behälter mit Boden',
    eins: 'Boden innen eingesetzt, Naht innen',
    zwei: 'Boden steht außen über, Naht außen',
    traits: [
      t('zugang', 'Die Naht ist mit dem Brenner gut zu erreichen', 'zwei', true, 'kon-mis-sn-zugang', 'Außen ist Platz, innen muss der Brenner tief in den Behälter'),
      t('pruefen', 'Die Naht lässt sich nur mit Mühe ansehen und prüfen', 'eins', false, 'kon-mis-sn-zugang', 'Sie liegt unten im Behälter'),
      t('rand', 'Unten steht nichts über die Wand hinaus', 'eins', true, 'kon-mis-sn-vorteil', 'Der Boden sitzt innerhalb der Wand'),
      t('platz', 'Braucht außen etwas mehr Platz', 'zwei', false, 'kon-mis-sn-vorteil', 'Der Boden steht über die Wand hinaus'),
      t('laenge', 'Die Naht läuft einmal ringsum', 'beide', true, 'kon-mis-sn-gleich', 'Dicht wird der Behälter nur mit einer durchgehenden Naht'),
      t('verzug', 'Die Naht zieht sich beim Abkühlen zusammen', 'beide', false, 'kon-mis-sn-zurueck', 'Das tut jede Naht, egal wo sie liegt'),
    ],
    choices: [
      {
        id: 'tief', when: 'Der Behälter ist schmal und einen Meter tief.', pick: 'zwei', reason: 'Innen kommt der Brenner nicht bis zum Boden',
        wrongSame: ['Außen braucht der Boden gar keine Naht', 'kon-mis-sn-sorgfalt', say('Ohne Naht wäre der Behälter nicht dicht. Denk an den Schweißer und seinen Brenner.', 'Ohne Naht wäre der Behälter nicht dicht.')],
        wrongOther: [['Mit einem langen Draht geht das überall', 'kon-mis-sn-zugang', say('Der Brenner selbst muss nah an die Naht und schräg dazu stehen.', 'Der Brenner selbst muss nah an die Naht.')], ['Ein guter Schweißer sieht die Naht auch so', 'kon-mis-sn-sorgfalt', say('Ob die Naht gut wird, darf nicht an der Mühe des Schweißers hängen.', 'Auf Mühe allein darf man nicht bauen.')]],
      },
      {
        id: 'flach', when: 'Der Behälter ist weit und nur handhoch und muss unten ganz bündig in ein Gestell passen.', pick: 'eins', reason: 'Nichts steht über, und an die Naht kommt man noch heran',
        wrongSame: ['Nähte innen kühlen nicht ab', 'kon-mis-sn-zurueck', say('Abkühlen tut jede Naht. Schau auf den Rand unten und auf den Platz.', 'Abkühlen tut jede Naht.')],
        wrongOther: [['Außen liegende Nähte sind in jedem Fall besser', 'kon-mis-sn-vorteil', say('Prüfe, ob der überstehende Boden in das Gestell passt.', 'Passt der überstehende Boden in das Gestell?')], ['Der Rand lässt sich nach dem Schweißen einfach umklopfen', 'kon-mis-sn-sorgfalt', say('Das wäre Nacharbeit an jedem Teil, und die Naht könnte reißen.', 'Das wäre Nacharbeit an jedem Teil.')]],
      },
    ],
  },
  {
    id: 'hebel',
    name: 'Hebel mit zwei Bohrungen',
    eins: 'aus einem dicken Stück gefräst',
    zwei: 'dünnes Blech mit zwei angeschweißten Rohrstücken',
    traits: [
      t('spaene', 'Macht aus dem meisten Werkstoff Späne', 'eins', false, 'kon-mis-sn-guss', 'Der dicke Klotz wird bis auf den Hebel weggefräst'),
      t('halbzeug', 'Nutzt billiges Blech und Rohr', 'zwei', true, 'kon-mis-sn-guss', 'Blech und Rohr kauft man fertig'),
      t('verzug', 'Kann sich durch Schweißnähte nicht verziehen', 'eins', true, 'kon-mis-sn-zurueck', 'Ohne Naht gibt es keinen Schweißverzug'),
      t('naht', 'Muss ausgerichtet und geschweißt werden', 'zwei', false, 'kon-mis-sn-teile', 'Drei Teile werden zu einem'),
      t('bohrung', 'Die Bohrungen lassen sich zum Schluss genau fertig bohren', 'beide', true, 'kon-mis-sn-flaeche', 'Fertig bearbeitet wird in beiden Fällen am Schluss, neben den Nähten'),
      t('teile', 'Besteht aus einem Stück', 'eins', true, 'kon-mis-sn-teile', 'Nichts muss verbunden werden'),
    ],
    choices: [
      {
        id: 'serie', when: 'Der Hebel ist einen halben Meter lang, und gebraucht werden einige hundert Stück.', pick: 'zwei', reason: 'Fast der ganze Klotz würde sonst zu Spänen',
        wrongSame: ['Angeschweißte Rohre richten sich von selbst aus', 'kon-mis-sn-absatz', say('Ausrichten muss man sie mit einer Vorrichtung. Vergleiche den Werkstoff.', 'Ausrichten muss man sie.')],
        wrongOther: [['Aus dem Vollen gefräst ist es immer am billigsten', 'kon-mis-sn-guss', say('Überlege, wie viel vom Klotz am Ende übrig bleibt.', 'Wie viel vom Klotz bleibt übrig?')], ['Späne kosten nichts, man kann sie ja verkaufen', 'kon-mis-sn-guss', say('Bezahlt hast du den ganzen Klotz und dazu die Zeit zum Fräsen.', 'Bezahlt hast du den ganzen Klotz.')]],
      },
      {
        id: 'klein', when: 'Der Hebel ist fingerlang und muss sehr genau sein. Gebraucht werden drei Stück.', pick: 'eins', reason: 'Kaum Abfall, und keine Naht verzieht das Teil',
        wrongSame: ['Kleine Teile darf man nicht schweißen', 'kon-mis-sn-stueck', say('Erlaubt ist es schon. Was macht die Wärme mit einem kleinen, genauen Teil?', 'Erlaubt ist es schon.')],
        wrongOther: [['Schweißen ist bei jeder Größe und Stückzahl billiger', 'kon-mis-sn-stueck', say('Vergleiche die Arbeit für drei winzige Teile mit dem bisschen Werkstoff, das du sparst.', 'Wie viel Werkstoff sparst du hier?')], ['Nach dem Abkühlen ist ein Schweißteil wieder genau gerade', 'kon-mis-sn-zurueck', say('Die Naht zieht sich weiter zusammen, als sie sich ausgedehnt hat.', 'Die Naht zieht sich zusammen.')]],
      },
    ],
  },
  {
    id: 'traeger',
    name: 'Langer Kastenträger',
    eins: 'vier zugeschnittene Bleche mit vier Längsnähten',
    zwei: 'zwei U-Profile aus dem Handel mit zwei Längsnähten',
    traits: [
      t('mass', 'Breite und Höhe sind frei wählbar', 'eins', true, 'kon-mis-sn-guss', 'Bleche schneidet man auf jedes Maß zu, Profile gibt es nur in festen Größen'),
      t('profil', 'Nutzt fertige Profile', 'zwei', true, 'kon-mis-sn-guss', 'U-Profile kauft man in ganzen Längen'),
      t('naehte', 'Hat die doppelte Nahtlänge', 'eins', false, 'kon-mis-sn-teile', 'Vier Längsnähte stehen gegen zwei'),
      t('verzug', 'Verzieht sich beim Schweißen weniger', 'zwei', true, 'kon-mis-sn-einseitig', 'Weniger Naht zieht weniger'),
      t('symmetrie', 'Die Nähte liegen auf beiden Seiten gleich', 'beide', true, 'kon-mis-sn-einseitig', 'In beiden Fällen gehört zu jeder Naht eine gegenüber'),
      t('zuschnitt', 'Muss vor dem Schweißen aus Tafeln zugeschnitten werden', 'eins', false, 'kon-mis-sn-teile', 'Profile sägt man nur auf Länge'),
    ],
    choices: [
      {
        id: 'normal', when: 'Der Träger darf so groß sein, wie es die Profile im Handel hergeben.', pick: 'zwei', reason: 'Halb so viel Naht und kein Zuschnitt aus Tafeln',
        wrongSame: ['Profile muss man nicht einmal schweißen', 'kon-mis-sn-kante', say('Zwei U-Profile halten nicht von selbst zusammen. Zähle die Nähte.', 'Von selbst halten sie nicht zusammen.')],
        wrongOther: [['Vier Nähte verziehen den Träger weniger als zwei', 'kon-mis-sn-einseitig', say('Jede Naht zieht sich zusammen. Was ist also mit mehr Nähten?', 'Jede Naht zieht sich zusammen.')], ['Aus vielen Einzelteilen wird es immer billiger', 'kon-mis-sn-teile', say('Jedes Teil wird zugeschnitten, ausgerichtet und geschweißt.', 'Jedes Teil macht Arbeit.')]],
      },
      {
        id: 'sonder', when: 'Der Träger braucht ein Maß, das es als Profil nicht gibt.', pick: 'eins', reason: 'Bleche schneidet man auf jedes Maß zu',
        wrongSame: ['Blech lässt sich ohne Verzug schweißen', 'kon-mis-sn-zurueck', say('Verzug gibt es bei jeder Naht. Lies die Lage noch einmal.', 'Verzug gibt es bei jeder Naht.')],
        wrongOther: [['Profile lassen sich beim Schweißen beliebig strecken', 'kon-mis-sn-sorgfalt', say('Durch Schweißen wird ein Profil nicht größer.', 'Durch Schweißen wird ein Profil nicht größer.')], ['Die Größe ist egal, wichtig ist nur die Zahl der Nähte', 'kon-mis-sn-vorteil', say('Erst muss die Ausführung das verlangte Maß überhaupt erreichen.', 'Erst muss das Maß stimmen.')]],
      },
    ],
  },
  {
    id: 'stuetze',
    name: 'Stütze mit Fußplatte',
    eins: 'dünne Fußplatte mit vier Rippen',
    zwei: 'dicke Fußplatte ohne Rippen',
    traits: [
      t('teile', 'Besteht aus mehr Einzelteilen', 'eins', false, 'kon-mis-sn-teile', 'Zu Rohr und Platte kommen vier Rippen'),
      t('naehte', 'Braucht nur eine Naht rund um das Rohr', 'zwei', true, 'kon-mis-sn-teile', 'Ohne Rippen bleibt nur die Naht am Rohr'),
      t('dicke', 'Verbindet sehr verschiedene Dicken miteinander', 'zwei', false, 'kon-mis-sn-dicke', 'Die dicke Platte zieht viel Wärme von der Naht ab, das Rohr ist dünn'),
      t('gewicht', 'Kommt mit weniger Stahl aus', 'eins', true, 'kon-mis-sn-vorteil', 'Rippen machen die dünne Platte steif'),
      t('haeufung', 'Hat Stellen, an denen sich leicht Nähte häufen', 'eins', false, 'kon-mis-sn-haeufen', 'An jeder Rippe treffen sich Nähte in der Ecke, wenn man sie nicht ausspart'),
      t('aussen', 'Lässt sich von außen gut schweißen', 'beide', true, 'kon-mis-sn-zugang', 'Alle Nähte liegen außen am Rohr'),
    ],
    choices: [
      {
        id: 'schnell', when: 'Es kommt vor allem auf wenig Arbeit an, das Gewicht ist egal.', pick: 'zwei', reason: 'Vier Rippen weniger zuschneiden, ausrichten und schweißen',
        wrongSame: ['Dicke Platten verbinden sich am leichtesten mit dünnen Rohren', 'kon-mis-sn-dicke', say('Das ist eher ihr Nachteil: Die dicke Platte zieht Wärme ab.', 'Die dicke Platte zieht Wärme ab.')],
        wrongOther: [['Jede Rippe spart eine Naht', 'kon-mis-sn-teile', say('Eine Rippe bringt eigene Nähte mit, an der Platte und am Rohr.', 'Eine Rippe bringt eigene Nähte mit.')], ['Viele Nähte in der Ecke halten am besten', 'kon-mis-sn-haeufen', say('Wo sich Nähte häufen, entstehen Spannungen und Risse.', 'Wo sich Nähte häufen, entstehen Risse.')]],
      },
      {
        id: 'leicht', when: 'Die Stütze muss möglichst leicht werden, ein paar Arbeitsgänge mehr sind erlaubt.', pick: 'eins', reason: 'Rippen machen auch eine dünne Platte steif',
        wrongSame: ['Rippen kosten gar keine Arbeitszeit', 'kon-mis-sn-teile', say('Arbeit machen sie schon, nur ist sie hier erlaubt. Was bringen sie dafür?', 'Arbeit machen sie schon.')],
        wrongOther: [['Dicke Platten wiegen nach dem Schweißen weniger', 'kon-mis-sn-sorgfalt', say('Am Gewicht der Platte ändert das Schweißen nichts.', 'Am Gewicht ändert das Schweißen nichts.')], ['Weniger Teile sind immer auch leichter', 'kon-mis-sn-vorteil', say('Zähle nicht die Teile, sondern vergleiche die Dicke der Platten.', 'Vergleiche die Dicke der Platten.')]],
      },
    ],
  },
  {
    id: 'zapfen',
    name: 'Zapfen auf einer Platte',
    eins: 'Zapfen mit angedrehtem Absatz, in eine Bohrung gesteckt',
    zwei: 'glatter Zapfen, von einer Vorrichtung gehalten',
    traits: [
      t('lage', 'Sitzt schon beim Zusammenstecken richtig', 'eins', true, 'kon-mis-sn-absatz', 'Der Absatz steckt in der Bohrung'),
      t('vorrichtung', 'Braucht eine eigene Vorrichtung', 'zwei', false, 'kon-mis-sn-absatz', 'Der glatte Zapfen muss beim Schweißen gehalten werden'),
      t('arbeit', 'Braucht an jedem Stück Drehen und Bohren', 'eins', false, 'kon-mis-sn-absatz', 'Absatz und Bohrung entstehen an jedem Teil neu'),
      t('stange', 'Der Zapfen wird nur von der Stange abgesägt', 'zwei', true, 'kon-mis-sn-guss', 'Rundstahl kauft man als Stange'),
      t('naht', 'Wird ringsum mit einer Kehlnaht geschweißt', 'beide', true, 'kon-mis-sn-gleich', 'Die Naht sieht in beiden Fällen gleich aus'),
      t('verzug', 'Zieht sich an der Naht beim Abkühlen zusammen', 'beide', false, 'kon-mis-sn-zurueck', 'Das tut jede Naht'),
    ],
    choices: [
      {
        id: 'serie', when: 'Gebraucht werden zehntausend Stück.', pick: 'zwei', reason: 'Die Vorrichtung bezahlt man nur einmal',
        wrongSame: ['Ein glatter Zapfen braucht keine Naht', 'kon-mis-sn-sorgfalt', say('Geschweißt wird er genauso. Vergleiche, was bei jedem Stück anfällt.', 'Geschweißt wird er genauso.')],
        wrongOther: [['Drehen und Bohren kosten je Stück nichts', 'kon-mis-sn-absatz', say('Zeit auf der Maschine kostet bei jedem einzelnen Stück.', 'Zeit auf der Maschine kostet bei jedem Stück.')], ['Vorrichtungen lohnen sich nie', 'kon-mis-sn-stueck', say('Teile ihren Preis einmal in Gedanken durch die Stückzahl.', 'Teile ihren Preis durch die Stückzahl.')]],
      },
      {
        id: 'einzel', when: 'Gebraucht werden zwei Stück, und zwar morgen.', pick: 'eins', reason: 'Eine Vorrichtung zu bauen lohnt sich für zwei Stück nicht',
        wrongSame: ['Ein Absatz macht die Naht überflüssig', 'kon-mis-sn-absatz', say('Geschweißt wird trotzdem. Der Absatz hält den Zapfen nur an seinem Platz.', 'Geschweißt wird trotzdem.')],
        wrongOther: [['Vorrichtungen sind bei jeder Stückzahl billiger', 'kon-mis-sn-stueck', say('Der Preis der Vorrichtung verteilt sich hier auf sehr wenige Teile.', 'Ihr Preis verteilt sich auf sehr wenige Teile.')], ['Nach Augenmaß sitzt der Zapfen genauso genau', 'kon-mis-sn-sorgfalt', say('Ohne Halt verzieht die Naht den Zapfen leicht zur Seite.', 'Ohne Halt zieht ihn die Naht zur Seite.')]],
      },
    ],
  },
]
export const weldCaseById = (id: string) => WELD_CASES.find((c) => c.id === id)

// A und B vertauscht? Dann ist A die zweite Ausführung
export type Letter = 'A' | 'B'
export const letterOf = (side: Side2, swapped: boolean): Letter => ((side === 'eins') !== swapped ? 'A' : 'B')
export const sideOf = (letter: Letter, swapped: boolean): Side2 => ((letter === 'A') !== swapped ? 'eins' : 'zwei')
