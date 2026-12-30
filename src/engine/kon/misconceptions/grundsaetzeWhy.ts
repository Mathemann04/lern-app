import type { Explanation } from '../../quiz/types.ts'

const ex = (detailed: string, short: string): Explanation => ({ detailed, short })

// „Warum ist das falsch?“ zu den Denkfehlern „Grundsätze des Gestaltens“ (grundsaetze.ts); nennt nie die richtige Antwort.
export const GRUND_WHY: Readonly<Record<string, Explanation>> = {
  'kon-mis-gs-anforderung': ex('Frag dich, wem die Maßnahme hilft und in welchem Abschnitt im Leben des Teils: beim Herstellen, beim Zusammenbauen, im Gebrauch oder am Ende?', 'Wem hilft die Maßnahme, und wann?'),
  'kon-mis-gs-funktion': ex('Damit ist nur ein Wunsch erfüllt. Geh die anderen durch: Was sagen Werkstatt, Monteur und Kunde dazu?', 'Damit ist nur ein Wunsch erfüllt.'),
  'kon-mis-gs-konflikt': ex('Spiel es an einem Beispiel durch: Mach ein Teil leichter und schau, was mit Preis, Haltbarkeit oder Recycling geschieht.', 'Mach ein Teil leichter und schau, was sich noch ändert.'),
  'kon-mis-gs-kosten': ex('Überleg, wer bestimmt, woraus und wie ein Teil gemacht wird, und wer danach nur noch ausführt.', 'Wer bestimmt, woraus und wie das Teil gemacht wird?'),
  'kon-mis-gs-spaet': ex('Stell dir vor, die Gießform ist schon bezahlt und jemand will den Werkstoff wechseln. Wie teuer wird das?', 'Wie teuer wird eine Änderung, wenn die Form schon bezahlt ist?'),
  'kon-mis-gs-preis': ex('Der Käufer weiß nicht, wie viel Arbeit im Teil steckt. Wovon hängt ab, was er bezahlt?', 'Wovon hängt ab, was der Käufer bezahlt?'),
  'kon-mis-gs-stueckzahl': ex('Rechne: Ein Euro weniger je Teil, einmal bei zehn und einmal bei hunderttausend Stück.', 'Was bringt ein gesparter Euro bei zehn, was bei hunderttausend Stück?'),
  'kon-mis-gs-vielfalt': ex('Stell dir vor, du musst jede Sorte einzeln besorgen, wiederfinden und das passende Werkzeug dazu holen.', 'Wer muss jede Sorte einzeln besorgen und wiederfinden?'),
  'kon-mis-gs-feiner': ex('Überleg, was das Teil davon hat und was die Werkstatt dafür zusätzlich tun muss.', 'Was hat das Teil davon, und was kostet es?'),
  'kon-mis-gs-grob': ex('Prüf, ob das Teil dann noch tut, was es soll.', 'Tut das Teil dann noch, was es soll?'),
  'kon-mis-gs-ueberall': ex('Geh die Fläche entlang und frag an jeder Stelle: Sitzt oder reibt hier etwas?', 'Sitzt oder reibt hier überall etwas?'),
  'kon-mis-gs-flaeche': ex('Stell dir den Weg des Fräsers vor und einen Tisch mit vier Beinen: Wie viel Fläche steht dort auf dem Boden?', 'Wie viel Fläche berührt ein Tisch am Boden?'),
  'kon-mis-gs-rauheit': ex('Vergleiche in Gedanken ein Gussteil aus Sand mit einem geschliffenen Lagersitz. Woher kommt der Unterschied?', 'Vergleiche Sandguss mit einer geschliffenen Fläche.'),
  'kon-mis-gs-langloch': ex('Stell dir vor, die beiden Gewinde liegen einen halben Millimeter zu weit auseinander. Was passiert beim Einschrauben?', 'Was passiert, wenn die Gewinde etwas zu weit auseinander liegen?'),
  'kon-mis-gs-verguetung': ex('Beim Vergüten wird das Teil erhitzt und abgeschreckt. Was macht das mit einem genauen Maß?', 'Was macht Hitze mit einem genauen Maß?'),
  'kon-mis-gs-leicht': ex('Ein geringes Gewicht hilft vor allem dem, was bewegt wird. Worum geht es hier?', 'Gewicht zählt vor allem bei dem, was bewegt wird.'),
  'kon-mis-gs-vermeiden': ex('Frag zuerst: Will hier jemand etwas loswerden, oder entsteht gar kein Abfall?', 'Will hier jemand etwas loswerden oder nicht?'),
  'kon-mis-gs-wieder-recyceln': ex('Schau auf die Gestalt: Bleibt der Gegenstand ganz, oder wird er zu Rohstoff?', 'Bleibt der Gegenstand ganz, oder wird er zu Rohstoff?'),
  'kon-mis-gs-verbrennen': ex('Überleg, was nach dem Ofen vom Werkstoff noch übrig ist und wie oft man das wiederholen kann.', 'Was ist nach dem Ofen vom Werkstoff noch übrig?'),
  'kon-mis-gs-rangfolge': ex('Vergleiche, was jeweils erhalten bleibt: das ganze Teil, der Werkstoff, nur Wärme oder gar nichts.', 'Vergleiche, was jeweils erhalten bleibt.'),
  'kon-mis-gs-recyceln': ex('Einsammeln, Einschmelzen und neu Formen verbraucht viel Energie. Geht es noch besser?', 'Einschmelzen braucht viel Energie. Geht es besser?'),
  'kon-mis-gs-prinzip': ex('Lies noch einmal, was die Maßnahme bewirkt: Hält etwas länger, wird etwas gespart, ersetzt oder zurückgewonnen?', 'Lies noch einmal, was die Maßnahme bewirkt.'),
  'kon-mis-gs-mischen': ex('Stell dir vor, du sollst die beiden Stoffe mit der Hand auseinanderbekommen, bevor sie in die Schmelze gehen.', 'Bekäme man die Stoffe vor dem Einschmelzen auseinander?'),
  'kon-mis-gs-kennzeichen': ex('Leg in Gedanken zwei weiße Schalen aus verschiedenen Kunststoffen nebeneinander. Woran unterscheidest du sie?', 'Woran unterscheidest du zwei weiße Schalen?'),
  'kon-mis-gs-neu': ex('Zähl auf, was am alten Gerät noch gut ist und mit in den Müll käme.', 'Was am alten Gerät ist noch gut?'),
  'kon-mis-gs-verschleiss': ex('Wo etwas gleitet, nutzt sich etwas ab. Welches Teil trifft es hier, und was kostet es?', 'Welches Teil nutzt sich hier ab, und was kostet es?'),
  'kon-mis-gs-spaene': ex('Schau unter die Maschine: Wie viel vom Rohteil liegt dort?', 'Wie viel vom Rohteil liegt unter der Maschine?'),
  'kon-mis-gs-nur-herstellung': ex('Geh das ganze Leben des Produkts durch: Rohstoff, Herstellung, Gebrauch, Ende. Was fehlt in dieser Überlegung?', 'Geh das ganze Leben des Produkts durch.'),
  'kon-mis-gs-gift': ex('Von einem Gerät ist es wenig. Rechne mit Millionen Geräten und frag, wo der Stoff am Ende landet.', 'Rechne mit Millionen Geräten.'),
}
