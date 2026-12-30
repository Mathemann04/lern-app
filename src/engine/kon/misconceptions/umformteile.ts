import type { MisconceptionName } from '../../quiz/types.ts'

// Denkfehler „Gestaltung von Umformteilen“, Teil Biegeteile (M15 Schritt 5; Schritt 10 ergänzt Tiefziehteile): Name und falsche Aussage,
// abgeleitet aus dem Stoff (docs/konstruktion/, Biegeteile). Erklärungen in umformteileWhy.ts, Rechenfehler in errorRulesUmformteile.ts.
export const UMFORMTEILE_MISCONCEPTIONS: readonly MisconceptionName[] = [
  // Mindestmaße
  { id: 'kon-mis-ut-loch', name: 'Loch dicht an der Biegung für harmlos gehalten', wrongText: 'Ein Loch darf direkt neben der Biegekante liegen.' },
  { id: 'kon-mis-ut-mitte', name: 'Lochabstand falsch gemessen', wrongText: 'Der Abstand des Lochs zählt bis zu seiner Mitte.' },
  { id: 'kon-mis-ut-schenkel', name: 'Zu kurzen Schenkel übersehen', wrongText: 'Ein Schenkel darf so kurz sein, wie man will.' },
  { id: 'kon-mis-ut-stufe', name: 'Zu niedrige Stufe übersehen', wrongText: 'Eine Stufe im Blech darf beliebig niedrig sein.' },
  // Gestalt des Zuschnitts
  { id: 'kon-mis-ut-absatz', name: 'Biegekante in den Absatz gelegt', wrongText: 'Die Biegekante liegt am besten genau dort, wo das Blech schmaler wird.' },
  { id: 'kon-mis-ut-schraeg', name: 'Schräger Rand an der Biegekante', wrongText: 'Der Rand darf unter jedem Winkel auf die Biegekante treffen.' },
  { id: 'kon-mis-ut-spitz', name: 'Spitz auslaufender Schenkel', wrongText: 'Ein Schenkel darf am Ende spitz auslaufen.' },
  { id: 'kon-mis-ut-ecke', name: 'Freischnitt in der Ecke vergessen', wrongText: 'Treffen sich zwei Biegekanten, gibt das Blech in der Ecke von selbst nach.' },
  { id: 'kon-mis-ut-wulst', name: 'Wulst an der Biegekante vergessen', wrongText: 'Das Blech bleibt an der Biegekante überall genau gleich breit.' },
  { id: 'kon-mis-ut-walz', name: 'Walzrichtung beim Zuschnitt vergessen', wrongText: 'Zuschnitte darf man auf der Blechtafel drehen, wie es gerade passt.' },
  // Fertigung
  { id: 'kon-mis-ut-scharf', name: 'Scharfe Biegekante verlangt', wrongText: 'Eine Biegekante kann innen ganz scharf sein.' },
  { id: 'kon-mis-ut-viele', name: 'Viele Biegungen für günstig gehalten', wrongText: 'Zusätzliche Biegungen kosten nichts und machen das Teil genauer.' },
  { id: 'kon-mis-ut-werkzeug', name: 'Für jeden Bogen ein neues Werkzeug', wrongText: 'Am besten bekommt jeder Bogen seinen eigenen Radius.' },
  { id: 'kon-mis-ut-ueberbiegen', name: 'Platz zum Überbiegen vergessen', wrongText: 'Der Schenkel braucht im Werkzeug nur Platz bis zu seinem Zielwinkel.' },
  { id: 'kon-mis-ut-eng', name: 'Mit engen Toleranzen gelöst', wrongText: 'Eine ungünstige Gestalt gleicht man mit engeren Toleranzen aus.' },
  { id: 'kon-mis-ut-abhilfe', name: 'Mit Nacharbeit oder Vorsicht gelöst', wrongText: 'Was beim Biegen schiefgeht, richtet man danach von Hand.' },
]
