import type { MisconceptionName } from '../../quiz/types.ts'

const T = String.raw

// Typische Denkfehler im Thema „Zustandsdiagramme lesen“ (M5 Schritt 2b-1, docs/WERKSTOFFKUNDE.md Kapitel 5 „Denkfehler“
// und „Aufgaben“, dazu die Phasenregel aus Kapitel 4): Name und falsche Aussage. Die Erklärungen stehen in zustandWhy.ts.
// Denkfehler stehen nur als falsche Antwort da, nie als Tatsache (Regeln §7).

export const ZUSTAND_MISCONCEPTIONS: readonly MisconceptionName[] = [
  // Begriffe und Gültigkeit
  { id: 'wk-mis-zd-schnell', name: 'Diagramm gilt auch bei schnellem Abkühlen', wrongText: 'Ein Zustandsdiagramm beschreibt das Gefüge auch nach schnellem Abkühlen.' },
  { id: 'wk-mis-zd-gueltigkeit', name: 'Gültigkeit des Diagramms falsch eingeschätzt', wrongText: 'Ein Zustandsdiagramm gilt bei jedem Druck und auch mit Verunreinigungen.' },
  { id: 'wk-mis-zd-phase-korn', name: 'Jedes Korn als eigene Phase', wrongText: 'Jedes Korn im Gefüge ist eine eigene Phase.' },
  { id: 'wk-mis-zd-eutektikum-phase', name: 'Eutektikum als Phase', wrongText: 'Das Eutektikum ist eine Phase.' },
  { id: 'wk-mis-zd-phase-element', name: 'Jedes Element als eigene Phase', wrongText: 'Jedes Element einer Legierung bildet eine eigene Phase.' },
  { id: 'wk-mis-zd-phase-abschnitt', name: 'Phase als Zeitabschnitt', wrongText: 'Eine Phase ist ein Abschnitt der Zeit beim Abkühlen.' },
  { id: 'wk-mis-zd-phasenregel-2', name: 'Phasenregel mit +2 bei konstantem Druck', wrongText: T`Bei konstantem Druck gilt $F = K - P + 2$.` },
  { id: 'wk-mis-zd-phasenregel-linie', name: 'Zweiphasenfeld wie eine Dreiphasen-Waagrechte gezählt', wrongText: 'Ein Feld mit zwei Phasen hat keinen Freiheitsgrad.' },
  { id: 'wk-mis-zd-kurzname', name: 'Zahl im Kurznamen falsch zugeordnet', wrongText: 'AgCu28 enthält 28 % Silber.' },
  // Diagrammtypen
  { id: 'wk-mis-zd-form-typ', name: 'Form des Diagramms und Mischbarkeit falsch zugeordnet', wrongText: 'Vollständig mischbare Stoffe haben ein eutektisches Diagramm.' },
  { id: 'wk-mis-zd-unmischbar-linse', name: 'Unmischbare Stoffe mit Linse', wrongText: 'Auch flüssig unmischbare Stoffe haben eine Linse im Diagramm.' },
  { id: 'wk-mis-zd-gemeinsame-schmelze', name: 'Gemeinsame Schmelze unmischbarer Stoffe', wrongText: 'Eisen und Blei bilden eine gemeinsame Schmelze.' },
  { id: 'wk-mis-zd-gitter-verschieden', name: 'Vollständige Löslichkeit bei verschiedenen Gittern', wrongText: 'Auch Metalle mit verschiedenen Gittern können sich im Festen vollständig lösen.' },
  { id: 'wk-mis-zd-loeslich-schmelzpunkt', name: 'Löslichkeit aus den Schmelztemperaturen begründet', wrongText: 'Ob sich zwei Metalle im Festen lösen, hängt von ihren Schmelztemperaturen ab.' },
  { id: 'wk-mis-zd-metalle-immer', name: 'Metalle lösen sich immer vollständig', wrongText: 'Zwei Metalle lösen sich im Festen immer vollständig ineinander.' },
  { id: 'wk-mis-zd-einlagerung', name: 'Austausch- und Einlagerungsmischkristall verwechselt', wrongText: 'Im Kupfer-Nickel-Mischkristall sitzen die Nickelatome in den Lücken des Gitters.' },
  { id: 'wk-mis-zd-randloeslichkeit', name: 'Randlöslichkeit übersehen', wrongText: 'Endet die eutektische Waagrechte vor den Achsen, sind die Stoffe im Festen trotzdem unlöslich.' },
  { id: 'wk-mis-zd-loeslichkeit-steigt', name: 'Löslichkeit steigt beim Abkühlen', wrongText: 'Die Löslichkeit eines Mischkristalls steigt beim Abkühlen.' },
  // Felder und Linien
  { id: 'wk-mis-zd-achse', name: 'Achsen des Diagramms falsch gelesen', wrongText: 'Die waagrechte Achse zeigt den Anteil des linken Stoffs.' },
  { id: 'wk-mis-zd-liquidus-solidus', name: 'Liquidus und Solidus vertauscht', wrongText: 'Unter der Liquidus ist eine Legierung schon ganz fest.' },
  { id: 'wk-mis-zd-solvus-solidus', name: 'Solvus mit der Solidus verwechselt', wrongText: 'Die Solvus trennt Felder mit Schmelze von ganz festen Feldern.' },
  { id: 'wk-mis-zd-mk-gemisch', name: 'Mischkristall und Kristallgemisch vertauscht', wrongText: 'Ein Mischkristall besteht aus zwei Kristallarten nebeneinander.' },
  { id: 'wk-mis-zd-eutektikum-ohne-waagrechte', name: 'Eutektikum, obwohl die Senkrechte die Waagrechte nicht trifft', wrongText: 'Auch eine Legierung im Randfeld enthält Eutektikum.' },
  { id: 'wk-mis-zd-ausscheidung-weich', name: 'Ausscheidungen machen weicher', wrongText: 'Feine Ausscheidungen machen eine Legierung weicher.' },
  // Zustand und Konode
  { id: 'wk-mis-zd-erste-kristalle', name: 'Erste Kristalle mit der Zusammensetzung der Legierung', wrongText: 'Die ersten Kristalle haben die Zusammensetzung der Legierung.' },
  { id: 'wk-mis-zd-konode-enden', name: 'Enden der Konode vertauscht', wrongText: 'Die Schmelze hat die Zusammensetzung am Ende der Konode auf der Solidus.' },
  { id: 'wk-mis-zd-rein-zuerst', name: 'Erste Kristalle aus dem reinen Stoff', wrongText: 'Bei einer Linse erstarrt zuerst der höher schmelzende Stoff in reiner Form.' },
  { id: 'wk-mis-zd-konode-senkrecht', name: 'Konode senkrecht gezogen', wrongText: 'Die Konode verläuft senkrecht durch den Punkt.' },
  // Abkühlkurven
  { id: 'wk-mis-zd-keine-waerme', name: 'Beim Erstarren keine Wärme frei', wrongText: 'Beim Erstarren wird keine Wärme frei.' },
  { id: 'wk-mis-zd-legierung-intervall', name: 'Jede Legierung erstarrt über einen Bereich', wrongText: 'Jede Legierung erstarrt über einen Temperaturbereich, nie bei einer festen Temperatur.' },
  { id: 'wk-mis-zd-eutektisch-primaer', name: 'Primärkristalle bei eutektischer Zusammensetzung', wrongText: 'Auch bei eutektischer Zusammensetzung wachsen zuerst Primärkristalle.' },
  { id: 'wk-mis-zd-eutektikum-hoch', name: 'Eutektikum als höchster Schmelzpunkt', wrongText: 'Die eutektische Legierung schmilzt bei der höchsten Temperatur des Systems.' },
  // Peritektikum und intermetallische Phasen
  { id: 'wk-mis-zd-peri-unter', name: 'Peritektische Waagrechte unter beiden Schmelztemperaturen', wrongText: 'Die peritektische Waagrechte liegt unter beiden Schmelztemperaturen.' },
  { id: 'wk-mis-zd-eu-peri', name: 'Eutektikum und Peritektikum vertauscht', wrongText: 'Auf der peritektischen Waagrechten zerfällt die Schmelze in zwei feste Phasen.' },
  { id: 'wk-mis-zd-peri-fest', name: 'Peritektikum als Umwandlung ohne Schmelze', wrongText: 'Auf der peritektischen Waagrechten wandelt sich α ohne Schmelze in β um.' },
  { id: 'wk-mis-zd-intermetallisch-duktil', name: 'Intermetallische Phase gut verformbar', wrongText: 'Intermetallische Phasen sind gut verformbar.' },
  { id: 'wk-mis-zd-intermetallisch-beliebig', name: 'Intermetallische Phase beliebig zusammengesetzt', wrongText: 'Intermetallische Phasen können jede Zusammensetzung haben.' },
  // Schritt 2b-2: Begriffe, Erstarrungsweg, Al-Cu
  { id: 'wk-mis-zd-kennwerte', name: 'Festigkeit im Zustandsdiagramm gesucht', wrongText: 'Aus dem Zustandsdiagramm liest man die Festigkeit einer Legierung ab.' },
  { id: 'wk-mis-zd-pb-oben', name: 'Bleischmelze oben', wrongText: 'In einer Schmelze aus Eisen und Blei schwimmt das Blei oben.' },
  { id: 'wk-mis-zd-konode-einphasig', name: 'Konode im Feld mit einer Phase', wrongText: 'Auch in einem Feld mit nur einer Phase braucht man die Konode, um deren Zusammensetzung abzulesen.' },
  { id: 'wk-mis-zd-eutektikum-bereich', name: 'Eutektikum erstarrt über einen Bereich', wrongText: 'Eine Schmelze eutektischer Zusammensetzung erstarrt über einen Temperaturbereich.' },
  { id: 'wk-mis-zd-untereutektisch-temperatur', name: '„Untereutektisch“ als Temperatur gelesen', wrongText: 'Untereutektisch heißt, dass die Legierung unter der eutektischen Temperatur liegt.' },
  { id: 'wk-mis-zd-unter-ueber', name: 'Unter- und übereutektisch vertauscht', wrongText: 'Eine untereutektische Legierung enthält mehr B als die eutektische.' },
  { id: 'wk-mis-zd-restschmelze', name: T`Restschmelze wandert von $c_E$ weg`, wrongText: 'Die Restschmelze entfernt sich beim Abkühlen von der eutektischen Zusammensetzung.' },
  { id: 'wk-mis-zd-primaer-mk', name: 'Primärkristalle trotz Unlöslichkeit als Mischkristalle', wrongText: 'Bei Bismut und Cadmium sind die Primärkristalle Mischkristalle.' },
  { id: 'wk-mis-zd-eutektikum-nur-mk', name: 'Eutektikum nur aus Mischkristallen oder reinen Metallen', wrongText: 'Ein Eutektikum besteht immer aus zwei Mischkristallen oder zwei reinen Metallen.' },
  { id: 'wk-mis-zd-keine-diffusion', name: 'Im Festen wandern keine Atome', wrongText: 'In festen Metallen wandern keine Atome.' },
  { id: 'wk-mis-zd-atomprozent', name: 'Atomprozent und Gewichtsprozent gleichgesetzt', wrongText: 'Der Anteil an den Atomen ist gleich dem Anteil an der Masse.' },
]
