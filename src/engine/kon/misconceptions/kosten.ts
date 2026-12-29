import type { MisconceptionName } from '../../quiz/types.ts'

// Denkfehler „Kosten und Wirtschaftlichkeit“ (M15 Schritt 2): Name (für den Fehlerkatalog) und die falsche Aussage, abgeleitet aus dem
// Stoff (docs/konstruktion/konstruktion-unterlagen.md 6.1, lernaufgaben-konstruktion.md L2). Erklärungen in kostenWhy.ts. Rechenfehler
// stehen in errorRulesKosten.ts.
export const KOSTEN_MISCONCEPTIONS: readonly MisconceptionName[] = [
  // Fixe und variable Kosten
  { id: 'kon-mis-ko-fix-variabel', name: 'Fixkosten für variabel gehalten', wrongText: 'Fixkosten entstehen nur, wenn die Maschine Teile fertigt.' },
  { id: 'kon-mis-ko-variabel-fix', name: 'Variable Kosten für fix gehalten', wrongText: 'Variable Kosten fallen auch an, wenn die Maschine das ganze Jahr stillsteht.' },
  { id: 'kon-mis-ko-fix-sinkt', name: 'Fixkosten im Jahr sinken mit der Menge', wrongText: 'Fertigt man mehr Teile, werden die Fixkosten im Jahr kleiner.' },
  { id: 'kon-mis-ko-var-sinkt', name: 'Variable Kosten je Stück ändern sich mit der Menge', wrongText: 'Fertigt man mehr Teile, braucht jedes Teil weniger Material und Lohn.' },
  { id: 'kon-mis-ko-stueck-fest', name: 'Kosten je Stück immer gleich', wrongText: 'Die Kosten je Stück sind bei jeder Menge gleich hoch.' },
  // Abschreibung und Zins
  { id: 'kon-mis-ko-abschreibung-zahlung', name: 'Abschreibung für eine Zahlung gehalten', wrongText: 'Die Abschreibung ist eine Rechnung, die der Betrieb jedes Jahr an den Hersteller der Maschine bezahlt.' },
  { id: 'kon-mis-ko-dauer', name: 'Wirkung der Nutzungsdauer vertauscht', wrongText: 'Je länger man eine Maschine nutzt, desto höher ist ihre Abschreibung im Jahr.' },
  { id: 'kon-mis-ko-zins-kredit', name: 'Zins nur bei Kredit', wrongText: 'Kalkulatorische Zinsen gibt es nur, wenn die Maschine mit einem Kredit gekauft wurde.' },
  { id: 'kon-mis-ko-wert-bleibt', name: 'Wert der Maschine bleibt gleich', wrongText: 'In der Maschine steckt bis zum letzten Jahr der volle Kaufpreis.' },
  // Kostengeraden
  { id: 'kon-mis-ko-gerade-null', name: 'Kostengerade beginnt bei null', wrongText: 'Ohne ein einziges Teil entstehen keine Kosten. Die Kostengerade beginnt bei null.' },
  { id: 'kon-mis-ko-steigung', name: 'Anfang und Steigung vertauscht', wrongText: 'Eine steile Kostengerade gehört zur Maschine mit den hohen Fixkosten.' },
  { id: 'kon-mis-ko-diagramm', name: 'Stelle im Diagramm verwechselt', wrongText: 'Nach rechts stehen im Diagramm die Kosten, nach oben die Stückzahl.' },
  // Grenzstückzahl und Wahl
  { id: 'kon-mis-ko-seite', name: 'Seiten der Grenzstückzahl vertauscht', wrongText: 'Unter der Grenzstückzahl ist die Maschine mit den kleinen variablen Kosten billiger.' },
  { id: 'kon-mis-ko-gewinn', name: 'Grenzstückzahl für die Gewinnschwelle gehalten', wrongText: 'Ab der Grenzstückzahl macht der Betrieb Gewinn.' },
  { id: 'kon-mis-ko-kaufpreis', name: 'Nur auf den Kaufpreis geschaut', wrongText: 'Die Maschine mit dem kleineren Kaufpreis ist immer die günstigere.' },
  { id: 'kon-mis-ko-automat', name: 'Automatisch lohnt sich immer', wrongText: 'Eine automatisierte Maschine lohnt sich immer, weil sie Lohn spart.' },
  { id: 'kon-mis-ko-knapp', name: 'Knappen Vorsprung für sicher gehalten', wrongText: 'Ist eine Maschine rechnerisch auch nur wenig billiger, ist sie in jedem Fall die richtige Wahl.' },
  { id: 'kon-mis-ko-verschieben', name: 'Verschiebung der Grenzstückzahl vertauscht', wrongText: 'Steigen die Löhne, lohnt sich die automatisierte Maschine erst bei größeren Mengen.' },
  { id: 'kon-mis-ko-gemeinsam', name: 'Gleiche Kosten beider Maschinen mitgezählt', wrongText: 'Wird das Material für beide Maschinen gleich viel teurer, verschiebt sich die Grenzstückzahl.' },
]
