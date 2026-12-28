import type { Card } from './cards.ts'

// Lernkarten Konstruktion 1 (M15), ein Ordner je Thema; seit Schritt 1a „Form- und Gießverfahren“ (kon-giessverfahren). Wissenskarten
// mit Bild und Beispiel als Text; jeder Denkfehler des Themas steht auf einer Karte. In eigenen Worten nach
// docs/konstruktion/konstruktion-unterlagen.md und konstruktion-teil2.md.

const GIESS = 'kon-giessverfahren'

export const KON_CARD_LIST: readonly Card[] = [
  {
    id: 'kon-begriffe',
    topic: GIESS,
    title: 'Form, Modell und Kern',
    level: 1,
    figures: ['kon-form:buchse,z-hohlraum'],
    rules: [],
    formulas: [],
    memo: 'Das Modell sieht aus wie das Teil. Die Form ist der Hohlraum dazu. Der Kern hält innen Platz frei.',
    note: 'Verloren heißt: nur für einen Abguss. Das gilt für Form und Modell getrennt. Eine Sandform ist verloren, ihr Holzmodell nicht. Beim Feingießen und Vollformgießen ist beides verloren. Eine Dauerform aus Metall braucht gar kein Modell.',
    examples: [
      {
        chemTask: 'Eine Buchse wird mit einem Holzmodell in Sand gegossen. Was ist danach verloren?',
        lines: [{ label: 'Form: aus Sand, wird zerschlagen, also verloren' }, { label: 'Kern: aus Sand, wird aus der Bohrung geklopft, also verloren' }, { label: 'Modell: war beim Gießen schon draußen, also Dauermodell' }],
      },
      {
        chemTask: 'Eine Kokille wird nach dem Guss geöffnet und wieder geschlossen. Welche Begriffe passen?',
        lines: [{ label: 'Form: aus Metall, bleibt erhalten, also Dauerform' }, { label: 'Modell: gibt es nicht, der Hohlraum ist in das Metall gearbeitet' }],
      },
    ],
    errors: ['kon-mis-form-modell', 'kon-mis-kern-aussen', 'kon-mis-modell-verloren', 'kon-mis-dauer-modell'],
  },
  {
    id: 'kon-einguss',
    topic: GIESS,
    title: 'Einguss, Speiser und Teilung',
    level: 1,
    figures: ['kon-form:flansch'],
    rules: [],
    formulas: [],
    memo: 'Durch den Einguss kommt die Schmelze hinein. Der Speiser liefert nach, wenn das Teil beim Erstarren schrumpft.',
    note: 'Der Speiser muss deshalb als Letzter erstarren. An der Teilungsebene trennt man die Form, damit das Modell heraus und der Kern hinein kann. Die Kernmarken sind Vertiefungen im Sand, in denen der Kern liegt.',
    examples: [
      {
        chemTask: 'Ein Speiser erstarrt früher als die dicke Nabe daneben. Was passiert?',
        lines: [{ label: 'Die Nabe schrumpft beim Erstarren' }, { label: 'Der Speiser ist schon fest und liefert nichts mehr' }, { label: 'In der Nabe bleibt ein Hohlraum (Lunker)' }],
      },
      {
        chemTask: 'Woran erkennst du im Schnittbild den Speiser?',
        lines: [{ label: 'Er sitzt direkt auf dem Gussteil, am besten über einer dicken Stelle' }, { label: 'Er hat keinen Lauf wie der Einguss, denn durch ihn wird nicht gegossen' }],
      },
    ],
    errors: ['kon-mis-speiser-einguss', 'kon-mis-speiser-zuerst', 'kon-mis-kernmarke', 'kon-mis-teilung', 'kon-mis-teil-verwechselt'],
  },
  {
    id: 'kon-sandguss',
    topic: GIESS,
    title: 'Sandguss von Hand in elf Schritten',
    level: 1,
    figures: ['kon-ablauf:flansch'],
    rules: [],
    formulas: [],
    memo: 'Hälfte für Hälfte formen, trennen, Modell heraus, Kern hinein, schließen, gießen.',
    note: 'Den Kern baut man früh, weil er aushärten muss. In die Form kommt er erst, wenn das Modell draußen ist. Einguss und Speiser werden mit dem Oberkasten eingeformt. Jeden Kasten verdichtet man gleich nach dem Füllen.',
    when: 'Handformen passt zu wenigen Teilen in jeder Größe.',
    examples: [
      {
        chemTask: 'In einer Bilderfolge liegt der Kern schon im Kasten, das Modell steckt noch im Sand. Stimmt die Folge?',
        lines: [{ label: 'Nein: Beide brauchen denselben Platz' }, { label: 'Richtig: erst Kästen trennen und Modell ziehen, dann Kern einlegen' }],
      },
      {
        chemTask: 'Der Unterkasten ist gefüllt. Was fehlt noch, bevor man ihn wendet?',
        lines: [{ label: 'Der Sand muss verdichtet werden, sonst fällt er heraus' }, { label: 'Dann zieht man ihn glatt, damit der Kasten auf dem Rücken sicher steht' }],
      },
    ],
    errors: ['kon-mis-kern-vor-ziehen', 'kon-mis-einguss-spaet', 'kon-mis-verdichten-spaet', 'kon-mis-modell-bleibt', 'kon-mis-ablauf'],
  },
  {
    id: 'kon-kerne',
    topic: GIESS,
    title: 'Kerne herstellen',
    level: 2,
    figures: ['kon-kerne:hot,cold,kalt'],
    rules: [],
    formulas: [],
    memo: 'Hot-Box härtet durch Wärme, Cold-Box durch einen Katalysator als Nebel oder Gas, Kalt-Harz von selbst bei Raumtemperatur.',
    note: 'In allen drei Verfahren verklebt ein Binder die Sandkörner im Kernkasten. Cold heißt nur, dass der Kasten nicht beheizt ist. Gekühlt wird nichts.',
    when: 'Heiße Kästen lohnen sich in Serie, Kalt-Harz passt zu großen Einzelkernen.',
    examples: [
      {
        chemTask: 'Drei Kernkästen stehen kalt da. Bei welchem Verfahren passiert trotzdem etwas?',
        lines: [{ label: 'Hot-Box: nichts, es fehlt die Wärme' }, { label: 'Cold-Box: erst, wenn der Katalysator durch den Sand strömt' }, { label: 'Kalt-Harz: der Sand wird von selbst hart, der Härter ist schon darin' }],
      },
      {
        chemTask: 'Der Kern für ein großes Maschinenbett wird genau einmal gebraucht. Welches Verfahren passt?',
        lines: [{ label: 'Hot-Box: ein riesiger beheizter Kasten aus Metall, viel zu teuer' }, { label: 'Kalt-Harz: ein einfacher Kasten aus Holz genügt, der Kern härtet in Ruhe aus' }],
      },
    ],
    errors: ['kon-mis-hotbox-kalt', 'kon-mis-coldbox-kaelte', 'kon-mis-kaltharz-gas'],
  },
  {
    id: 'kon-maske',
    topic: GIESS,
    title: 'Maschinen- und Maskenformen',
    level: 1,
    figures: ['kon-prinzip:maske'],
    rules: [],
    formulas: [],
    memo: 'Beim Maskenformen backt Sand mit Harz auf einer heißen Modellplatte zu dünnen Schalen. Zwei Schalen ergeben die Form.',
    note: 'Beim Maschinenformen füllt und verdichtet eine Anlage den Sand. Beide Verfahren nutzen ein Dauermodell, das vor dem Gießen weg ist, und lohnen sich für Serien. Ein festes Modell lässt sich nur ziehen, wenn nichts im Sand hängen bleibt.',
    examples: [
      {
        chemTask: 'Warum ist die Modellplatte beim Maskenformen aus Metall?',
        lines: [{ label: 'Sie wird geheizt und härtet das Harz im Sand' }, { label: 'Metall leitet die Wärme und hält das viele Heizen aus' }],
      },
      {
        chemTask: 'Beim Maschinenformen bleibt nach jedem Guss etwas übrig, das man wieder nutzt. Was?',
        lines: [{ label: 'Die Modellplatte: Sie verlässt die Form schon vor dem Gießen' }, { label: 'Der Sand: Er wird aufbereitet und neu verdichtet, die Form selbst ist zerstört' }],
      },
    ],
    errors: ['kon-mis-maske-kalt', 'kon-mis-modell-ziehen'],
  },
  {
    id: 'kon-feinguss',
    topic: GIESS,
    title: 'Feingießen und Vollformgießen',
    level: 1,
    figures: ['kon-prinzip:feinguss', 'kon-prinzip:vollform'],
    rules: [],
    formulas: [],
    memo: 'Beide Verfahren verbrauchen für jedes Teil ein Modell. Wachs schmilzt vor dem Gießen heraus, Schaumstoff vergast erst beim Gießen.',
    note: 'Es muss nichts Festes aus der Form gezogen werden. Deshalb geht es ohne Teilung und mit Hinterschneidungen. Feingießen ist sehr genau und für kleinere Teile da. Vollformgießen eignet sich für große, verwinkelte Einzelteile.',
    examples: [
      {
        chemTask: 'Ist die Form leer, wenn die Schmelze kommt?',
        lines: [{ label: 'Feingießen: ja, das Wachs ist ausgeschmolzen und die Schale gebrannt' }, { label: 'Vollformgießen: nein, das Schaummodell steckt noch darin, daher der Name' }],
      },
      {
        chemTask: 'Hundert Teile werden im Feinguss hergestellt. Wie viele Modelle aus Wachs braucht man?',
        lines: [{ label: 'Hundert, eines je Teil' }, { label: 'Sie entstehen schnell, weil man das Wachs in eine Form aus Metall spritzt' }],
      },
    ],
    errors: ['kon-mis-wachs-dauer', 'kon-mis-fein-geteilt', 'kon-mis-schaum-ziehen', 'kon-mis-fein-gross'],
  },
  {
    id: 'kon-kokille',
    topic: GIESS,
    title: 'Kokillen- und Niederdruckgießen',
    level: 1,
    figures: ['kon-prinzip:kokille', 'kon-prinzip:niederdruck'],
    rules: [],
    formulas: [],
    memo: 'In die Kokille läuft die Schmelze durch ihr Gewicht. Beim Niederdruckgießen schiebt leichter Gasdruck sie langsam von unten hinein.',
    note: 'Beide nutzen eine Form aus Metall und füllen ruhig. In der Kokille halten deshalb auch Sandkerne. Von unten gefüllte Teile schließen kaum Luft ein und werden dicht.',
    when: 'Zylinderköpfe mit Sandkernen, Felgen aus Aluminium.',
    examples: [
      {
        chemTask: 'Welches Verfahren passt zu einer Aluminiumfelge, die dicht und zäh sein muss?',
        lines: [{ label: 'Niederdruckgießen: ruhig von unten gefüllt, kaum Luft' }, { label: 'Der Druck bleibt, bis das Teil fest ist, und schiebt Schmelze nach' }],
      },
      {
        chemTask: 'Ein Zylinderkopf hat innen Kanäle für das Kühlwasser. Warum geht das in der Kokille?',
        lines: [{ label: 'Die Kanäle formen Kerne aus Sand' }, { label: 'Die Schmelze läuft ruhig ein, die Kerne bleiben ganz' }],
      },
    ],
    errors: ['kon-mis-kokille-druck', 'kon-mis-niederdruck-schnell', 'kon-mis-fuellung'],
  },
  {
    id: 'kon-druckguss',
    topic: GIESS,
    title: 'Druckgießen: Warm- und Kaltkammer',
    level: 2,
    figures: ['kon-prinzip:warmkammer', 'kon-prinzip:kaltkammer'],
    rules: [],
    formulas: [],
    memo: 'Ein Kolben schießt die Schmelze mit hohem Druck in eine Form aus Stahl. Das füllt dünne Wände, braucht aber hohe Stückzahlen.',
    note: 'Bei der Warmkammer stehen Kolben und Kammer ständig in der Schmelze. Das geht mit Zink, aber nicht mit Aluminium, denn es löst Eisen aus dem Stahl. Dafür gibt es die Kaltkammer. Stahl und Gusseisen schmelzen für Druckguss zu hoch, und Sandkerne hielten dem Druck nicht stand.',
    examples: [
      {
        chemTask: 'Ein dünnwandiges Gehäuse wird in Großserie gebraucht, einmal aus Zink und einmal aus Aluminium. Welche Kammer passt?',
        lines: [{ label: 'Zink: Warmkammer, sie füllt sich von selbst und ist am schnellsten' }, { label: 'Aluminium: Kaltkammer, die Schmelze berührt den Stahl nur kurz' }],
      },
      {
        chemTask: 'Warum gibt es keinen Druckguss aus Stahl?',
        lines: [{ label: 'Die Form ist selbst aus Stahl' }, { label: 'Flüssiger Stahl wäre für sie viel zu heiß, sie hielte nur kurz' }],
      },
    ],
    errors: ['kon-mis-warmkammer-alu', 'kon-mis-druck-schmelze', 'kon-mis-druck-kern', 'kon-mis-druck-dicht', 'kon-mis-schwerkraft-duenn'],
  },
  {
    id: 'kon-schleuder',
    topic: GIESS,
    title: 'Schleuder- und Stranggießen',
    level: 1,
    figures: ['kon-prinzip:schleuder', 'kon-prinzip:strang'],
    rules: [],
    formulas: [],
    memo: 'Schleudergießen macht runde, hohle Teile ohne Kern. Stranggießen macht endloses Halbzeug mit gleichem Querschnitt.',
    note: 'Beim Schleudern drückt die Fliehkraft die Schmelze an die Wand der drehenden Form. Die Menge der Schmelze bestimmt die Wanddicke. Beim Strang ist die Form unten offen, und das erstarrte Metall wird ständig abgezogen.',
    examples: [
      {
        chemTask: 'Rohr, Gehäuse, Vormaterial für Bleche: Was passt wozu?',
        lines: [{ label: 'Rohr: Schleudergießen, rund und hohl' }, { label: 'Vormaterial: Stranggießen, gleicher Querschnitt' }, { label: 'Gehäuse: keins von beiden, dafür braucht es eine geschlossene Form' }],
      },
      {
        chemTask: 'Ein geschleudertes Rohr soll dicker werden. Was ändert man?',
        lines: [{ label: 'Man gibt mehr Schmelze hinein, der äußere Durchmesser bleibt' }, { label: 'Einen Kern braucht es auch dann nicht' }],
      },
    ],
    errors: ['kon-mis-schleuder-kern', 'kon-mis-schleuder-unrund', 'kon-mis-strang-formteil'],
  },
  {
    id: 'kon-verfahrenswahl',
    topic: GIESS,
    title: 'Gießverfahren wählen',
    level: 2,
    figures: ['kon-baum'],
    rules: [],
    formulas: [],
    memo: 'Prüfe der Reihe nach Werkstoff, Stückzahl, Größe und Gestalt. Was nicht passt, scheidet aus.',
    note: 'Eine teure Form muss sich auf viele Teile verteilen. Beim Handformen ist die Form billig, dafür kostet jedes Teil viel Arbeitszeit. Feine Konturen kann Sand nicht abbilden. Ein Grund gegen ein Verfahren gilt nur, wenn er zu dessen Arbeitsweise passt.',
    examples: [
      {
        chemTask: 'Ein großes Ventilgehäuse aus Stahl wird zweimal gebraucht. Welches Verfahren passt?',
        lines: [{ label: 'Werkstoff: Stahl, Druckguss scheidet aus' }, { label: 'Stückzahl: zwei, jede Dauerform wäre zu teuer' }, { label: 'Größe: zu schwer für Feinguss' }, { label: 'Es bleibt: Sandguss mit Handformen, der Kern formt den Innenraum' }],
      },
      {
        chemTask: 'Ein Gehäuse aus Aluminium mit sehr dünnen Wänden wird $200\\,000$-mal gebraucht. Welches Verfahren passt?',
        lines: [{ label: 'Werkstoff: Aluminium, die Warmkammer scheidet aus' }, { label: 'Gestalt: sehr dünne Wände, ohne Druck erstarrt die Schmelze zu früh' }, { label: 'Stückzahl: hoch, die teure Form lohnt sich' }, { label: 'Es bleibt: Druckgießen mit der Kaltkammer' }],
      },
    ],
    errors: ['kon-mis-form-kleinserie', 'kon-mis-hand-grossserie', 'kon-mis-sand-fein', 'kon-mis-grund-fremd'],
  },
]
