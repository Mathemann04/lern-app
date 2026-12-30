import { konTopicSuite } from './topicSuite.ts'

// Prüfung des Themas „Löten und Kleben“, Teil Löten (M15 Schritt 6)
konTopicSuite({
  course: 'kon-loeten',
  minCards: 6,
  minQuestions: 10,
  forbidden: [
    /schmelzen auch die Bauteile auf/i,
    /Hartlöten beginnt schon/i,
    /bei der das Lot zu schmelzen beginnt/i,
    /macht die Lötstelle fester/i,
    /im Betrieb jede Hitze/i,
    /weniger als beim Löten/i,
    /nur zwischen zwei gleichen Werkstoffen/i,
    /trägt mehr als Hartlot/i,
    /läuft nur nach unten/i,
    /breiter der Spalt, desto leichter/i,
    /fest ineinandergepresst sind/i,
    /überall gleich breit ist, spielt keine Rolle/i,
    /rettet man mit viel Lot/i,
    /am besten Kante an Kante/i,
    /heißt doppelte Tragkraft/i,
    /dürfen im Sackloch eingesperrt/i,
    /füllt sich beim Löten von selbst/i,
    /von allein an ihrem Platz/i,
  ],
})
