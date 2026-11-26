import type { MisconceptionName } from '../../quiz/types.ts'

const T = String.raw

// Typische Denkfehler im Thema „Hebelgesetz und Gefüge“ (M5 Schritt 3a-1, docs/WERKSTOFFKUNDE.md Kapitel 5, Schemata 4 bis 6
// und „Denkfehler“): Name und falsche Aussage. Die Erklärungen stehen in hebelWhy.ts. Denkfehler stehen nur als falsche
// Antwort da, nie als Tatsache (Regeln §7).

export const HEBEL_MISCONCEPTIONS: readonly MisconceptionName[] = [
  // Hebelgesetz
  { id: 'wk-mis-hb-zusammensetzung', name: 'Hebelgesetz und Konode verwechselt', wrongText: 'Das Hebelgesetz gibt an, wie viel B in jeder Phase steckt.' },
  { id: 'wk-mis-hb-einphasig', name: 'Hebel in einem Feld mit nur einer Phase', wrongText: 'Auch in einem Feld mit nur einer Phase rechnet man mit dem Hebelgesetz.' },
  { id: 'wk-mis-hb-eigener-arm', name: 'Arm auf der eigenen Seite statt über Kreuz', wrongText: 'Der Arm zum Ende einer Phase gibt ihren Anteil.' },
  { id: 'wk-mis-hb-achse', name: 'Hebelarme bis zu den Achsen gemessen', wrongText: 'Die Hebelarme reichen von der Legierung bis zu den Achsen.' },
  { id: 'wk-mis-hb-temperatur', name: 'Hebel senkrecht gemessen', wrongText: 'Die Hebelarme misst man senkrecht, als Abstände der Temperatur.' },
  { id: 'wk-mis-hb-gleich', name: 'Zwei Phasen immer je zur Hälfte', wrongText: 'In einem Feld mit zwei Phasen liegt von jeder immer die Hälfte vor.' },
  { id: 'wk-mis-hb-anteile-fest', name: 'Anteile bleiben beim Abkühlen gleich', wrongText: T`Beim Abkühlen in einem Zweiphasenfeld ändern sich die Anteile nicht, weil $c_0$ gleich bleibt.` },
  { id: 'wk-mis-hb-probe', name: 'Falsche Probe der Anteile', wrongText: T`Zur Probe müssen die beiden Anteile zusammen $c_0$ ergeben.` },
  { id: 'wk-mis-hb-verhaeltnis-anteil', name: 'Verhältnis und Anteil verwechselt', wrongText: 'Verhältnis der Massen und Anteil einer Phase sind dasselbe.' },
  { id: 'wk-mis-hb-ablesen', name: 'Ablesefehler nahe einer Linie unterschätzt', wrongText: 'Nahe einer Linie wirken sich kleine Ablesefehler kaum auf das Verhältnis der Massen aus.' },
  { id: 'wk-mis-hb-linie-ungueltig', name: 'Hebel auf einer Grenzlinie für ungültig gehalten', wrongText: 'Liegt die Legierung auf einer gebogenen Linie, lässt sich über die Anteile nichts sagen.' },
  { id: 'wk-mis-hb-masse-summe', name: 'Massen der Phasen größer als die Legierung', wrongText: 'Die Massen der beiden Phasen ergeben zusammen mehr als die Masse der Legierung.' },
  // Phasen unter der eutektischen Temperatur
  { id: 'wk-mis-hb-waagrechte', name: 'Eindeutige Anteile auf der Dreiphasen-Waagrechten', wrongText: 'Genau auf der eutektischen Waagrechten liefert der Hebel eindeutige Anteile aller drei Phasen.' },
  { id: 'wk-mis-hb-prozent-a', name: 'Löslichkeit in % A direkt auf der Achse abgetragen', wrongText: 'Löst β höchstens 20 % A, liegt sein Rand bei 20 % B.' },
  // Gefüge
  { id: 'wk-mis-hb-eutektikum-phase', name: 'Eutektikum als Phase', wrongText: 'Das Eutektikum ist eine eigene, dritte Phase.' },
  { id: 'wk-mis-hb-phase-gefuege', name: 'Phasenanteil und Gefügeanteil gleichgesetzt', wrongText: 'Der Anteil der Phase α ist gleich dem Anteil der primären α-Mischkristalle.' },
  { id: 'wk-mis-hb-ce-ende', name: 'Gefügehebel bis zum Rand des Felds', wrongText: 'Für die Gefügeanteile reicht der Hebel bis zur Grenze der anderen Phase.' },
  { id: 'wk-mis-hb-unter-ueber', name: 'Unter- und übereutektisch vertauscht', wrongText: 'Eine untereutektische Legierung scheidet zuerst β-Mischkristalle aus.' },
  { id: 'wk-mis-hb-rest-schmelze', name: 'Unter der eutektischen Temperatur noch Schmelze', wrongText: 'Direkt unter der eutektischen Temperatur ist noch Schmelze übrig.' },
  // seit Schritt 3a-2: Hebelgesetz
  { id: 'wk-mis-hb-summe', name: 'Anteile ergeben nicht 100 %', wrongText: 'Die Anteile der beiden Phasen eines Zweiphasenfelds müssen zusammen nicht 100 % ergeben.' },
  { id: 'wk-mis-hb-arme-seite', name: 'Arme a und b vertauscht', wrongText: T`Der Arm $a$ liegt rechts von der Legierung, der Arm $b$ links.` },
  { id: 'wk-mis-hb-alles-eutektikum', name: 'Unter der eutektischen Temperatur alles Eutektikum', wrongText: 'Unter der eutektischen Temperatur besteht jede Legierung ganz aus Eutektikum.' },
  { id: 'wk-mis-hb-enden-fest', name: 'Enden der Konode bleiben unter der eutektischen Temperatur', wrongText: 'Unter der eutektischen Temperatur bleiben die Enden der Konode bei den größten Löslichkeiten stehen.' },
  { id: 'wk-mis-hb-masse-ganz', name: 'Masse von B mit der ganzen Legierung gerechnet', wrongText: 'Wie viel B in einer Phase steckt, ist die Masse der ganzen Legierung mal die Zusammensetzung der Phase.' },
  // Erstarrungsweg
  { id: 'wk-mis-hb-eutektikum-zuerst', name: 'Eutektikum erstarrt zuerst', wrongText: 'Das Eutektikum erstarrt als Erstes, die Primärkristalle wachsen danach.' },
  { id: 'wk-mis-hb-weg-waagrecht', name: 'Erstarrungsweg nicht auf der Senkrechten gelesen', wrongText: 'Den Erstarrungsweg einer Legierung liest man auf einer Waagrechten oder entlang einer Linie ab.' },
  { id: 'wk-mis-hb-sofort', name: 'Legierung erstarrt bei einer Temperatur', wrongText: 'Jede Legierung erstarrt wie ein reines Metall bei einer einzigen Temperatur.' },
  { id: 'wk-mis-hb-schmelztemperatur', name: 'Legierung erstarrt bei der Schmelztemperatur des Grundmetalls', wrongText: 'Eine Legierung ist bei der Schmelztemperatur ihres Grundmetalls ganz erstarrt.' },
  { id: 'wk-mis-hb-immer-eutektikum', name: 'Eutektikum in jeder Legierung', wrongText: 'Jede Legierung eines eutektischen Systems enthält nach dem Erstarren Eutektikum.' },
  { id: 'wk-mis-hb-loeslich-steigt', name: 'Löslichkeit steigt beim Abkühlen', wrongText: 'Die Löslichkeit im Festen steigt beim Abkühlen.' },
  { id: 'wk-mis-hb-restschmelze-richtung', name: 'Restschmelze reichert den Stoff der Primärkristalle an', wrongText: 'Die Restschmelze wird reicher an dem Stoff, aus dem die Primärkristalle vor allem bestehen.' },
  { id: 'wk-mis-hb-weg-c0', name: 'Schmelze behält die Zusammensetzung der Legierung', wrongText: T`Die Schmelze hat bis zum Schluss die Zusammensetzung $c_0$ der Legierung.` },
  // Gewichts- und Atomprozent
  { id: 'wk-mis-hb-at-gleich', name: 'Gewichts- und Atomprozent gleichgesetzt', wrongText: 'Gewichtsprozent und Atomprozent sind dieselbe Zahl.' },
  { id: 'wk-mis-hb-at-vertauscht', name: 'Gewichts- und Atomprozent vertauscht', wrongText: 'Atomprozent zählen die Masse, Gewichtsprozent die Atome.' },
  { id: 'wk-mis-hb-at-richtung', name: 'Schwerer Stoff mit mehr Atom- als Gewichtsprozent', wrongText: 'Der Stoff mit der größeren Molmasse hat mehr Atomprozent als Gewichtsprozent.' },
  { id: 'wk-mis-hb-at-verhaeltnis', name: 'Atomprozent als Verhältnis der Stoffmengen', wrongText: 'Atomprozent sind die Stoffmenge des einen Stoffs durch die des anderen.' },
  // seit Schritt 3b-2: Festigkeit über der Zusammensetzung
  { id: 'wk-mis-hb-rm-weicher', name: 'Gelöste Fremdatome machen weicher', wrongText: 'Ein gelöster zweiter Stoff macht einen Mischkristall weicher.' },
  { id: 'wk-mis-hb-rm-ohne', name: 'Gelöste Atome ohne Wirkung auf die Festigkeit', wrongText: 'Gelöste Fremdatome ändern die Festigkeit eines Mischkristalls nicht, solange das Gitter gleich bleibt.' },
  { id: 'wk-mis-hb-rm-zwischen', name: 'Legierung höchstens so fest wie das festere Metall', wrongText: 'Eine Legierung ist nie fester als das festere ihrer beiden Metalle.' },
  { id: 'wk-mis-hb-rm-schmelz', name: 'Festigkeit folgt der Schmelztemperatur', wrongText: 'Wo die Schmelztemperatur am tiefsten ist, beim Eutektikum, ist auch die Festigkeit am kleinsten.' },
  { id: 'wk-mis-hb-rm-wie-mk', name: 'Kristallgemisch verfestigt wie ein Mischkristall', wrongText: T`Auch im Feld mit zwei festen Phasen bildet $R_m$ einen Bogen wie beim Mischkristall.` },
  { id: 'wk-mis-hb-rm-fein', name: 'Feinheit des Gefüges ohne Wirkung', wrongText: 'Ob ein Gefüge fein oder grob ist, ändert seine Festigkeit nicht.' },
  { id: 'wk-mis-hb-rm-dehnung', name: 'Festigkeit und Dehnung steigen gemeinsam', wrongText: 'Mit der Festigkeit steigt bei der Mischkristallverfestigung auch die Bruchdehnung.' },
  { id: 'wk-mis-hb-rm-leitung', name: 'Gelöste Atome verbessern die Leitfähigkeit', wrongText: 'Gelöste Fremdatome verbessern die elektrische Leitfähigkeit eines Metalls.' },
  { id: 'wk-mis-hb-rm-anteile', name: 'Im Zweiphasenfeld bleibt die Festigkeit gleich', wrongText: T`Im Feld mit zwei festen Phasen bleibt $R_m$ gleich, weil die beiden Phasen gleich zusammengesetzt bleiben.` },
  { id: 'wk-mis-hb-rm-geloest', name: 'Mehr B heißt immer mehr Gelöstes', wrongText: 'Mehr B bedeutet in jedem Mischkristall mehr gelösten Stoff.' },
  { id: 'wk-mis-hb-rm-phase', name: 'Mischkristall als zwei Phasen gedacht', wrongText: 'In einem Mischkristall liegen die gelösten Atome als eigene Phase neben dem Grundmetall.' },
  { id: 'wk-mis-hb-rm-spitze', name: 'Spitze als Grenze der Löslichkeit gelesen', wrongText: T`Die Spitze von $R_m$ liegt dort, wo der Mischkristall am meisten gelöst hat.` },
]
