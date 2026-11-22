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
]
