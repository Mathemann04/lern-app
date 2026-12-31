import type { MisconceptionName } from '../../quiz/types.ts'

// Denkfehler „Grundlagen der Umformtechnik“ (M15 Schritt 8): Name und falsche Aussage, abgeleitet aus dem Stoff (docs/konstruktion/,
// Umformen). Erklärungen in umformgrundlagenWhy.ts, Rechenfehler in errorRulesUmform.ts.
export const UMFORM_MISCONCEPTIONS: readonly MisconceptionName[] = [
  // Einteilung
  { id: 'kon-mis-um-spannung', name: 'Falsche Spannung zugeordnet', wrongText: 'Beim Umformen wird der Werkstoff immer nur gedrückt.' },
  { id: 'kon-mis-um-ziehen', name: 'Vom Namen auf reinen Zug geschlossen', wrongText: 'Was „Ziehen“ heißt, beansprucht den Werkstoff nur auf Zug.' },
  { id: 'kon-mis-um-massiv', name: 'Massiv- und Blechumformung verwechselt', wrongText: 'Ob massiv oder Blech, entscheidet die Größe des fertigen Teils.' },
  { id: 'kon-mis-um-serie', name: 'Umformen und Spanen falsch verglichen', wrongText: 'Umformen lohnt sich schon für ein einzelnes Teil, denn es braucht kein Werkzeug.' },
  // kalt und warm
  { id: 'kon-mis-um-gekuehlt', name: 'Kalt mit gekühlt verwechselt', wrongText: 'Zum Kaltumformen kühlt man das Teil vorher ab.' },
  { id: 'kon-mis-um-verfestigung', name: 'Verfestigung falsch herum', wrongText: 'Durch Kaltumformen wird der Werkstoff weicher.' },
  { id: 'kon-mis-um-genau', name: 'Zunder und Schwindung vergessen', wrongText: 'Warm umgeformte Teile sind genauer und glatter als kalt umgeformte.' },
  { id: 'kon-mis-um-gluehen', name: 'Zweck des Glühens verwechselt', wrongText: 'Zwischen den Stufen glüht man, damit das Teil härter wird.' },
  { id: 'kon-mis-um-kraft', name: 'Kraft bei Hitze falsch eingeschätzt', wrongText: 'Heißer Stahl braucht zum Umformen mehr Kraft als kalter.' },
  { id: 'kon-mis-um-wahl', name: 'Vorteil genannt, der hier nicht zählt', wrongText: 'Eine Umformtemperatur ist für alle Teile die beste.' },
  // Walzen
  { id: 'kon-mis-um-quer', name: 'Längs- und Querwalzen verwechselt', wrongText: 'Beim Querwalzen läuft das Werkstück gerade durch den Spalt.' },
  { id: 'kon-mis-um-schraeg', name: 'Schrägwalzen nicht erkannt', wrongText: 'Nahtlose Rohre entstehen durch Längswalzen eines Blechs.' },
  { id: 'kon-mis-um-drehsinn', name: 'Drehsinn der Walzen verwechselt', wrongText: 'Alle Walzen drehen sich immer im selben Sinn.' },
  { id: 'kon-mis-um-ballig', name: 'Durchbiegung der Walzen vergessen', wrongText: 'Walzen sind völlig starr, deshalb reicht ein Zylinder.' },
  { id: 'kon-mis-um-faser', name: 'Faserverlauf nicht beachtet', wrongText: 'Ob ein Gewinde gewalzt oder geschnitten ist, macht für die Haltbarkeit keinen Unterschied.' },
  // Gefüge
  { id: 'kon-mis-um-korn', name: 'Einzelnes Korn für richtungsunabhängig gehalten', wrongText: 'Quasi-isotrop heißt, dass jedes einzelne Korn in allen Richtungen gleich ist.' },
  { id: 'kon-mis-um-einkristall', name: 'Einkristall falsch eingeordnet', wrongText: 'Ein Einkristall ist überall gleich, also auch in jeder Richtung gleich fest.' },
  { id: 'kon-mis-um-regellos', name: 'Regellos und ausgerichtet verwechselt', wrongText: 'Ein Vielkristall verhält sich immer in jeder Richtung gleich.' },
  { id: 'kon-mis-um-texturart', name: 'Lage der Gitter und Form der Körner verwechselt', wrongText: 'Textur sieht man immer an lang gestreckten Körnern.' },
  { id: 'kon-mis-um-textur-fest', name: 'Textur mit Verfestigung verwechselt', wrongText: 'Textur bedeutet, dass der Werkstoff fester geworden ist.' },
  { id: 'kon-mis-um-herkunft', name: 'Entstehung des Gefüges verwechselt', wrongText: 'Beim Gießen richten sich die Körner aus, beim Walzen werden sie regellos.' },
  { id: 'kon-mis-um-oberflaeche', name: 'Textur mit der Oberfläche verwechselt', wrongText: 'Die Textur ist das Muster auf der Oberfläche des Blechs.' },
  { id: 'kon-mis-um-zipfel', name: 'Folge der Textur nicht erkannt', wrongText: 'Eine Textur hat auf das Tiefziehen keinen Einfluss.' },
  { id: 'kon-mis-um-versetzung', name: 'Rolle der Versetzungen verwechselt', wrongText: 'Je mehr Versetzungen, desto leichter lässt sich Metall verformen.' },
  // Umformgrad und Arbeit
  { id: 'kon-mis-um-vorzeichen', name: 'Vorzeichen des Umformgrads falsch gedeutet', wrongText: 'Ein Umformgrad ist nie negativ.' },
  { id: 'kon-mis-um-prozent', name: 'Umformgrad mit Prozent verwechselt', wrongText: 'Der Umformgrad ist dasselbe wie die Änderung in Prozent.' },
  { id: 'kon-mis-um-volumen', name: 'Volumen ändert sich', wrongText: 'Beim Umformen wird der Werkstoff zusammengepresst, sein Volumen sinkt.' },
  { id: 'kon-mis-um-richtungen', name: 'Drei Richtungen falsch verknüpft', wrongText: 'Die Umformgrade in den drei Richtungen sind immer gleich groß.' },
  { id: 'kon-mis-um-anfang', name: 'Falsche Fläche zur Fließspannung', wrongText: 'Die Fließspannung bezieht sich auf den Querschnitt am Anfang.' },
  { id: 'kon-mis-um-fliess-gleich', name: 'Fließspannung für fest gehalten', wrongText: 'Die Fließspannung bleibt während des Umformens gleich.' },
  { id: 'kon-mis-um-reibung', name: 'Reibung falsch eingerechnet', wrongText: 'Reibung hilft beim Umformen und spart Arbeit.' },
  { id: 'kon-mis-um-menge', name: 'Einfluss auf die Arbeit falsch eingeschätzt', wrongText: 'Eine stärkere Presse braucht für dasselbe Teil weniger Arbeit.' },
]
