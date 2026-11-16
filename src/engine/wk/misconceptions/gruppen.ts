import type { MisconceptionName } from '../../quiz/types.ts'

const T = String.raw

// Typische Denkfehler im Thema „Werkstoffgruppen“ (M5 Schritt 1a, docs/WERKSTOFFKUNDE.md Kapitel 1, „Denkfehler“): Name und
// falsche Aussage (klein, für Fehlerstatistik und Lernkarten). Die Erklärungen stehen in gruppenWhy.ts und laden erst mit
// den Fragen. Vorsilbe „wk-mis-“. Denkfehler stehen nur als falsche Antwort da, nie als Tatsache (Regeln §7).

export const GRUPPEN_MISCONCEPTIONS: readonly MisconceptionName[] = [
  // Einteilungen und Baum
  { id: 'wk-mis-gusseisen-ne', name: 'Gusseisen als Nichteisenmetall', wrongText: 'Gusseisen gehört zu den Nichteisenmetallen.' },
  { id: 'wk-mis-gusseisen-stahl', name: 'Gusseisen als Stahl', wrongText: 'Gusseisen ist eine Stahlsorte.' },
  { id: 'wk-mis-hartmetall-metall', name: 'Hartmetall als Metall', wrongText: 'Hartmetall gehört, wie der Name sagt, zu den Metallen.' },
  { id: 'wk-mis-verbund-kunststoff', name: 'Faserverbund als Kunststoff', wrongText: 'Faserverstärkter Kunststoff gehört zu den Kunststoffen.' },
  { id: 'wk-mis-verbund-bestandteil', name: 'Verbund nach einem Bestandteil eingeordnet', wrongText: 'Ein Verbundwerkstoff gehört zur Gruppe eines seiner Bestandteile.' },
  { id: 'wk-mis-legierung-verbund', name: 'Legierung als Verbundwerkstoff', wrongText: 'Eine Legierung wie Bronze ist ein Verbundwerkstoff.' },
  { id: 'wk-mis-kuenstlich-natur', name: 'Glas oder Keramik als Naturwerkstoff', wrongText: 'Glas und Keramik sind Naturwerkstoffe.' },
  { id: 'wk-mis-natur-kuenstlich', name: 'Holz oder Granit als künstlicher Werkstoff', wrongText: 'Holz und Granit sind künstliche Werkstoffe.' },
  { id: 'wk-mis-kuenstlich-kunststoff', name: 'Künstlich heißt Kunststoff', wrongText: 'Jeder künstlich hergestellte Nichtmetall-Werkstoff ist ein Kunststoff.' },
  { id: 'wk-mis-einteilung-vermischt', name: 'Einteilungen vermischt', wrongText: 'Kovalent gebundene Stoffe sind eine Werkstoffgruppe wie die Metalle.' },
  { id: 'wk-mis-baum-ebene', name: 'Stufen im Baum vermischt', wrongText: 'Kunststoff und Keramik stehen im Baum auf derselben Stufe wie die Metalle.' },
  { id: 'wk-mis-verwendung-vertauscht', name: 'Verwendungsarten verwechselt', wrongText: 'Ein Werkstoff, der eine Last trägt, heißt Funktionswerkstoff.' },
  // Leicht- und Schwermetalle
  { id: 'wk-mis-titan-schwer', name: 'Titan als Schwermetall', wrongText: 'Titan gehört zu den Schwermetallen.' },
  { id: 'wk-mis-zink-leicht', name: 'Schwermetall wie Zink oder Zinn als Leichtmetall', wrongText: 'Zink und Zinn sind Leichtmetalle.' },
  { id: 'wk-mis-dichte-einheit', name: 'Dichte falsch umgerechnet', wrongText: T`Eine Dichte in $\mathrm{g/cm^3}$ hat in $\mathrm{kg/m^3}$ dieselbe Zahl.` },
  { id: 'wk-mis-grenze-eisen', name: 'Grenze bei der Dichte von Eisen', wrongText: 'Schwermetalle sind die Metalle, die schwerer sind als Eisen.' },
  { id: 'wk-mis-masse-statt-dichte', name: 'Masse des Stücks statt Stoff', wrongText: 'Ob ein Metall leicht oder schwer ist, hängt davon ab, wie schwer das Stück ist.' },
  { id: 'wk-mis-leicht-schwimmt', name: 'Leichtmetalle leichter als Wasser', wrongText: 'Leichtmetalle haben eine kleinere Dichte als Wasser.' },
  // Einsatz und Werkstoffwahl
  { id: 'wk-mis-keramik-leiter', name: 'Keramik als Leiter', wrongText: 'Keramik leitet Strom und Wärme gut.' },
  { id: 'wk-mis-metall-isoliert', name: 'Metall als Isolator', wrongText: 'Metalle isolieren gut gegen Strom und Wärme.' },
  { id: 'wk-mis-nebensache', name: 'Nebensache als wichtigste Anforderung', wrongText: 'Was an einem Bauteil auch wünschenswert ist, ist schon die wichtigste Anforderung.' },
  // Geschichte der Werkstoffe
  { id: 'wk-mis-bronze-messing', name: 'Bronze und Messing verwechselt', wrongText: 'Bronze ist eine Legierung aus Kupfer und Zink.' },
  { id: 'wk-mis-legierung-rein', name: 'Legierung als reines Metall', wrongText: 'Bronze ist ein reines Metall.' },
  { id: 'wk-mis-bronze-zinn-haupt', name: 'Zinn als Hauptbestandteil der Bronze', wrongText: 'In Bronze ist Zinn der Hauptbestandteil.' },
  { id: 'wk-mis-eisen-vor-bronze', name: 'Eisenzeit vor der Bronzezeit', wrongText: 'Die Eisenzeit kam vor der Bronzezeit.' },
  { id: 'wk-mis-antike-nach', name: 'Antike erst nach der Eisenzeit', wrongText: 'Die Antike begann erst nach dem Ende der Eisenzeit.' },
  { id: 'wk-mis-epochen-werkstoff', name: 'Alle Epochen nach Werkstoffen benannt', wrongText: 'Auch Antike und Mittelalter sind nach ihrem wichtigsten Werkstoff benannt.' },
  { id: 'wk-mis-zeitalter-ueberall', name: 'Zeitalter überall gleichzeitig', wrongText: 'Die Bronzezeit begann überall auf der Welt zur selben Zeit.' },
  { id: 'wk-mis-erz-selten', name: 'Eisen kam spät, weil Eisenerz selten sei', wrongText: 'Eisen kam erst nach der Bronze, weil es kaum Eisenerz gab.' },
  { id: 'wk-mis-eisen-weich', name: 'Eisen weicher als Bronze', wrongText: 'Eisen ist weicher als Bronze.' },
  { id: 'wk-mis-rennofen-fluessig', name: 'Flüssiges Eisen aus dem Rennofen', wrongText: 'Im Rennofen wird das Eisen flüssig und in Formen gegossen.' },
  { id: 'wk-mis-hochofen-koks', name: 'Hochofen von Anfang an mit Koks', wrongText: 'Hochöfen liefen von Anfang an mit Koks.' },
]
