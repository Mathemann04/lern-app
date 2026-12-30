import { konTopicSuite } from './topicSuite.ts'

// Prüfung des Themas „Einteilung nach DIN 8580“ (M15 Schritt 7)
konTopicSuite({
  course: 'kon-din8580',
  minCards: 10,
  minQuestions: 15,
  forbidden: [
    /Umformen wird der Zusammenhalt vermindert/i,
    /Fügen wird der Zusammenhalt geschaffen/i,
    /Nur beim Fügen wird der Zusammenhalt vermehrt/i,
    /Schmieden (gehört zum|ist) Urformen/i,
    /Scherschneiden (gehört zum|ist) Umformen/i,
    /Lackieren (gehört zum|ist) Fügen/i,
    /Härten (gehört zum|ist) Umformen/i,
    /3D-Drucken gehört zum Beschichten/i,
    /Nieten (gehört zum|ist) Umformen/i,
    /geben die Reihenfolge in der Fertigung an/i,
    /Tiefziehen (gehört zum|ist) Zugumformen/i,
    /Drehen ist Spanen mit geometrisch unbestimmter/i,
    /Laserschneiden (gehört zum|ist) Spanen/i,
    /Zerlegen bedeuten dasselbe/i,
    /fallen immer Späne an/i,
    /Schrauben gehört zum Fügen durch Umformen/i,
    /ist die Reihenfolge egal/i,
    /Geschliffen wird vor dem Härten/i,
    /auch vor dem Schweißen/i,
    /genau einen richtigen Weg/i,
  ],
})
