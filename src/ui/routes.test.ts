import { describe, expect, it } from 'vitest'
import { ATOMBAU, MECH_KURZ, MECH_LAGER, SUBJECTS, isCourseAvailable } from './catalog.ts'
import { areaHref, cardFolderHref, subjectHref, courseHref, examOverviewHref, examTaskHref, mixHref, mockHref, mixPracticeHref, parseRoute, playgroundHref, practiceHref, reviewHref, sectionOf, taskExitHref, taskHref } from './routes.ts'

describe('parseRoute', () => {
  it('erkennt die Seiten', () => {
    expect(parseRoute('/')).toEqual({ page: 'home' })
    expect(parseRoute('/galerie')).toEqual({ page: 'gallery', course: null })
    expect(parseRoute('/galerie/brueche')).toEqual({ page: 'gallery', course: 'brueche' })
    expect(parseRoute('/galerie/umstellen')).toEqual({ page: 'gallery', course: 'umstellen' })
    expect(parseRoute('/galerie/gibtsnicht')).toEqual({ page: 'gallery', course: null })
    expect(parseRoute('/einstellungen')).toEqual({ page: 'settings' })
    expect(parseRoute('/fortschritt')).toEqual({ page: 'progress' })
    expect(parseRoute('/unbekannt')).toEqual({ page: 'home' })
  })

  // seit M15 Schritt 7 mit Ziffer in der Id („kon-din8580“): vorher führte jede Aufgabe dieses Themas zur Startseite
  it('jedes spielbare Thema: Themenseite, Üben und einzelne Aufgabe öffnen sich', () => {
    for (const { id } of SUBJECTS.flatMap((s) => s.areas.flatMap((a) => a.courses.filter(isCourseAvailable)))) {
      expect(parseRoute(courseHref(id).slice(1)), id).toMatchObject({ page: 'course' })
      expect(parseRoute(practiceHref(id, 1).slice(1)), id).toMatchObject({ page: 'practice', course: id, level: 1 })
      expect(parseRoute(practiceHref(id, 1, 'free').slice(1)), id).toMatchObject({ page: 'practice', course: id, mode: 'free' })
      expect(parseRoute(taskHref(id, { level: 1, seed: 4711 }).slice(1)), id).toMatchObject({ page: 'practice', course: id, seed: 4711 })
    }
  })

  it('kurze Fragen für jeden Tag (M11 Schritt 4b): immer geführt in der Wiederholung des Fachs, keine eigene Themenseite', () => {
    const task = { page: 'practice', course: MECH_KURZ, mode: 'guided', level: 1, seed: 505050, focus: null, mix: null, review: 'mechanik' }
    expect(parseRoute(taskHref(MECH_KURZ, { level: 1, seed: 505050 }, 'guided', null, null, 'mechanik').slice(1))).toEqual(task)
    for (const path of ['/ueben/mech-kurz/1-505050', '/frei/mech-kurz/1-505050', '/ueben/mech-kurz/3-505050?fokus=tm-wertigkeit', '/ueben/mech-kurz/1-505050?mischen=mechanik&wiederholen=chemie'])
      expect(parseRoute(path), path).toEqual(task)
    expect(parseRoute('/ueben/mech-kurz/1')).toEqual({ ...task, seed: null })
    expect(parseRoute('/ueben/mech-kurz/rahmen.1-7')).toEqual({ page: 'home' })
    expect(parseRoute('/thema/mech-kurz')).toEqual({ page: 'subject', id: 'mechanik' })
    expect(taskExitHref(MECH_KURZ, null, 'mechanik')).toBe('#/fach/mechanik')
    expect(taskExitHref(ATOMBAU, null, 'chemie')).toBe('#/')
  })

  it('erkennt Fächer, aber nur solche mit spielbarem Gebiet', () => {
    expect(parseRoute('/fach/mathe')).toEqual({ page: 'subject', id: 'mathe' })
    expect(parseRoute('/fach/chemie')).toEqual({ page: 'subject', id: 'chemie' })
    // Physik seit M10 Schritt 1a mit der Tätigkeit „Einheiten und Messwerte“, Werkstoffkunde seit M5 Schritt 1a mit den
    // Werkstoffgruppen
    expect(parseRoute('/fach/werkstoffkunde')).toEqual({ page: 'subject', id: 'werkstoffkunde' })
    expect(parseRoute('/fach/physik')).toEqual({ page: 'subject', id: 'physik' })
    expect(parseRoute('/fach/gibtsnicht')).toEqual({ page: 'home' })
    expect(subjectHref('chemie')).toBe('#/fach/chemie')
    expect(sectionOf(parseRoute('/fach/mathe'))).toBe('home')
  })

  it('erkennt Gebiete und Themen, aber nur spielbare', () => {
    expect(parseRoute('/gebiet/differentialrechnung')).toEqual({ page: 'area', id: 'differentialrechnung' })
    expect(parseRoute('/gebiet/grundlagen')).toEqual({ page: 'area', id: 'grundlagen' })
    expect(parseRoute('/thema/ableiten')).toEqual({ page: 'course', id: 'ableiten' })
    expect(parseRoute('/thema/brueche')).toEqual({ page: 'course', id: 'brueche' })
    expect(parseRoute('/thema/umstellen')).toEqual({ page: 'course', id: 'umstellen' })
    // Potenzen kommen bald
    expect(parseRoute('/thema/potenzen')).toEqual({ page: 'home' })
    // Integralrechnung kommt bald
    expect(parseRoute('/gebiet/integralrechnung')).toEqual({ page: 'home' })
    // Gliederung von Mathe (M14 Schritt 1): neues Gebiet mit spielbarem Thema, neues Gebiet, das noch kommt
    expect(parseRoute('/gebiet/grenzwerte-stetigkeit')).toEqual({ page: 'area', id: 'grenzwerte-stetigkeit' })
    expect(parseRoute('/gebiet/mathe-grundlagen')).toEqual({ page: 'home' })
    expect(parseRoute('/thema/grenzwerte')).toEqual({ page: 'course', id: 'grenzwerte' })
    // seit M14 Schritt 5a spielbar (aus „Terme umformen“)
    expect(parseRoute('/thema/potenzen-wurzeln')).toEqual({ page: 'course', id: 'potenzen-wurzeln' })
    expect(parseRoute('/thema/logarithmen')).toEqual({ page: 'course', id: 'logarithmen' })
    expect(parseRoute('/thema/termumformungen')).toEqual({ page: 'home' })
    expect(parseRoute('/gebiet/gibt-es-nicht')).toEqual({ page: 'home' })
    expect(parseRoute('/thema/gibt-es-nicht')).toEqual({ page: 'home' })
    expect(areaHref('differentialrechnung')).toBe('#/gebiet/differentialrechnung')
    expect(courseHref('ableiten')).toBe('#/thema/ableiten')
  })

  it('erkennt die Lernkarten-Adressen (welche Karte gemeint ist, klärt cardRoute.ts)', () => {
    expect(parseRoute('/karten')).toEqual({ page: 'cards', folder: null, card: null })
    expect(parseRoute('/karten/ableitungen')).toEqual({ page: 'cards', folder: 'ableitungen', card: null })
    expect(parseRoute('/karten/ableitungen/product')).toEqual({ page: 'cards', folder: 'ableitungen', card: 'product' })
    expect(parseRoute('/karten/a/b/c')).toEqual({ page: 'home' })
    expect(cardFolderHref('ableitungen')).toBe('#/karten/ableitungen')
  })

  it('erkennt Übungsaufgaben mit und ohne Nummer, je Thema', () => {
    expect(parseRoute('/ueben/brueche/1')).toEqual({ page: 'practice', course: 'brueche', mode: 'guided', level: 1, seed: null, focus: null, mix: null, review: null })
    expect(parseRoute('/ueben/brueche/1-4711')).toEqual({ page: 'practice', course: 'brueche', mode: 'guided', level: 1, seed: 4711, focus: null, mix: null, review: null })
    expect(parseRoute('/ueben/ableiten/3-17')).toEqual({ page: 'practice', course: 'ableiten', mode: 'guided', level: 3, seed: 17, focus: null, mix: null, review: null })
    expect(parseRoute('/ueben/brueche/9')).toEqual({ page: 'home' })
    // Terme umformen hat seit M13 Schritt 5c-1 Bausteine, aber keine Nummern mit Baustein
    expect(parseRoute('/ueben/brueche/hyperbel.4-3')).toEqual({ page: 'home' })
    // außer den Potenz-, Wurzel- und Logarithmengesetzen (eigene Engines, M13 Schritt 5c-2a bis 5c-3a); alte Adressen unter
    // „brueche“ führen seit M14 Schritt 5a zu ihren Themen
    expect(parseRoute('/ueben/brueche/potenzgesetze.2-17')).toMatchObject({ page: 'practice', course: 'potenzen-wurzeln', level: 2, seed: 82_000_017 })
    expect(parseRoute('/frei/brueche/wurzelgesetze.3-5')).toMatchObject({ page: 'practice', course: 'potenzen-wurzeln', mode: 'free', level: 3 })
    expect(parseRoute('/ueben/brueche/logarithmengesetze.1-9')).toMatchObject({ page: 'practice', course: 'logarithmen', level: 1 })
    expect(parseRoute('/ueben/potenzen-wurzeln/potenzgesetze.4-2')).toMatchObject({ page: 'practice', course: 'potenzen-wurzeln', level: 4 })
    expect(parseRoute('/ueben/potenzen-wurzeln/5-12')).toMatchObject({ page: 'practice', course: 'potenzen-wurzeln', level: 5, seed: 12 })
    expect(parseRoute('/ueben/logarithmen/potenzgesetze.2-3')).toMatchObject({ page: 'practice', course: 'potenzen-wurzeln' })
    expect(parseRoute('/ueben/logarithmen/hyperbel.5-3')).toEqual({ page: 'home' })
    expect(parseRoute('/ueben/ableiten/exp.1-3')).toMatchObject({ page: 'practice', course: 'ableiten', level: 1 })
    expect(parseRoute('/ueben/gibt-es-nicht/1')).toEqual({ page: 'home' })
    expect(parseRoute('/ueben/umstellen/2-5')).toEqual({ page: 'practice', course: 'umstellen', mode: 'guided', level: 2, seed: 5, focus: null, mix: null, review: null })
    expect(parseRoute('/ueben/potenzen/1')).toEqual({ page: 'home' })
    expect(taskHref('brueche', { level: 1, seed: 4711 })).toBe('#/ueben/brueche/1-4711')
    expect(practiceHref('brueche', 2)).toBe('#/ueben/brueche/2')
  })

  it('führt alte Adressen aus „Matrizen und Gleichungssysteme“ zum Thema ihres Bausteins (M14 Schritt 2)', () => {
    const det = parseRoute('/ueben/matrizen/determinante.4-3')
    expect(det).toMatchObject({ page: 'practice', course: 'determinanten', mode: 'guided', level: 4 })
    expect(taskHref('determinanten', { level: 4, seed: (det as { seed: number }).seed })).toBe('#/ueben/determinanten/determinante.4-3')
    expect(parseRoute('/frei/matrizen/gauss.1-12')).toMatchObject({ page: 'practice', course: 'gleichungssysteme', mode: 'free', level: 1 })
    expect(parseRoute('/ueben/matrizen/lgsparam.5-81?wiederholen=mathe')).toMatchObject({ course: 'gleichungssysteme', review: 'mathe' })
    expect(parseRoute('/ueben/determinanten/inverse.2-1')).toMatchObject({ course: 'matrizen', level: 2 })
    // was im Thema bleibt, bleibt dort; neue Aufgaben ohne Nummer gehören zum genannten Thema
    expect(parseRoute('/ueben/matrizen/matrix.2-1')).toMatchObject({ course: 'matrizen', level: 2 })
    expect(parseRoute('/ueben/matrizen/3')).toMatchObject({ course: 'matrizen', level: 3, seed: null })
    expect(parseRoute('/thema/determinanten')).toEqual({ page: 'course', id: 'determinanten' })
    expect(parseRoute('/thema/gleichungssysteme')).toEqual({ page: 'course', id: 'gleichungssysteme' })
  })

  it('führt alte Adressen aus „Grenzwerte“ und „Funktion untersuchen“ zum neuen Thema (M14 Schritt 3)', () => {
    expect(parseRoute('/ueben/grenzwerte/hospital.1-11')).toMatchObject({ page: 'practice', course: 'hospital', mode: 'guided', level: 1 })
    expect(parseRoute('/ueben/grenzwerte/umformen.5-2')).toMatchObject({ course: 'hospital', level: 5 })
    expect(parseRoute('/frei/grenzwerte/einseitig.1-1')).toMatchObject({ course: 'einseitig', mode: 'free', level: 1 })
    expect(parseRoute('/ueben/grenzwerte/kuerzen.1-3')).toMatchObject({ course: 'grenzwerte', level: 1 })
    // „Funktion untersuchen“: Nummern tragen die erste Frage, „tangenten“ oder „diskussion“
    const rational = parseRoute('/ueben/untersuchen/luecken.4-44')
    expect(rational).toMatchObject({ course: 'rationale-funktionen', level: 4 })
    expect(taskHref('rationale-funktionen', { level: 4, seed: (rational as { seed: number }).seed })).toBe('#/ueben/rationale-funktionen/luecken.4-44')
    expect(parseRoute('/ueben/untersuchen/skizze.1-1')).toMatchObject({ course: 'rationale-funktionen' })
    expect(parseRoute('/ueben/untersuchen/tangenten.3-47')).toMatchObject({ course: 'tangenten', level: 3 })
    expect(parseRoute('/ueben/untersuchen/diskussion.5-304')).toMatchObject({ course: 'untersuchen', level: 5 })
    expect(parseRoute('/ueben/untersuchen/2')).toMatchObject({ course: 'untersuchen', level: 2, seed: null })
    for (const id of ['einseitig', 'hospital', 'rationale-funktionen', 'tangenten']) expect(parseRoute(`/thema/${id}`)).toEqual({ page: 'course', id })
  })

  it('führt ältere Adressen ohne Thema zum Ableiten', () => {
    expect(parseRoute('/ueben/1')).toEqual({ page: 'practice', course: 'ableiten', mode: 'guided', level: 1, seed: null, focus: null, mix: null, review: null })
    expect(parseRoute('/ueben/1-4711')).toEqual({ page: 'practice', course: 'ableiten', mode: 'guided', level: 1, seed: 4711, focus: null, mix: null, review: null })
    expect(parseRoute('/frei/2-17')).toEqual({ page: 'practice', course: 'ableiten', mode: 'free', level: 2, seed: 17, focus: null, mix: null, review: null })
    expect(parseRoute('/ueben/9')).toEqual({ page: 'home' })
  })

  it('unterscheidet geführt und frei', () => {
    expect(parseRoute('/frei/ableiten/2')).toEqual({ page: 'practice', course: 'ableiten', mode: 'free', level: 2, seed: null, focus: null, mix: null, review: null })
    expect(parseRoute('/frei/ableiten/2-17')).toEqual({ page: 'practice', course: 'ableiten', mode: 'free', level: 2, seed: 17, focus: null, mix: null, review: null })
    expect(practiceHref('ableiten', 3, 'free')).toBe('#/frei/ableiten/3')
    expect(taskHref('ableiten', { level: 2, seed: 17 }, 'free')).toBe('#/frei/ableiten/2-17')
  })

  it('liest den Fehler für gezieltes Üben (ob es ihn gibt, prüft die Übungsseite)', () => {
    expect(parseRoute('/ueben/ableiten/2-17?fokus=cos-sign')).toEqual({
      page: 'practice',
      course: 'ableiten',
      mode: 'guided',
      level: 2,
      seed: 17,
      focus: 'cos-sign',
      mix: null,
      review: null,
    })
    expect(parseRoute('/ueben/2-17?fokus=cos-sign')).toMatchObject({ course: 'ableiten', seed: 17, focus: 'cos-sign' })
    expect(parseRoute('/frei/ableiten/3?fokus=')).toEqual({ page: 'practice', course: 'ableiten', mode: 'free', level: 3, seed: null, focus: null, mix: null, review: null })
    expect(practiceHref('ableiten', 2, 'guided', 'cos-sign')).toBe('#/ueben/ableiten/2?fokus=cos-sign')
    expect(taskHref('ableiten', { level: 2, seed: 17 }, 'free', 'cos-sign')).toBe('#/frei/ableiten/2-17?fokus=cos-sign')
  })
})

describe('Themen mischen', () => {
  it('erkennt die Mischseite und die gemischte Aufgabe, nur bei Fächern mit Mischung', () => {
    expect(parseRoute('/mischen/chemie')).toEqual({ page: 'mix', subject: 'chemie' })
    expect(parseRoute('/mischen/chemie/1')).toEqual({ page: 'mixPractice', subject: 'chemie', level: 1 })
    expect(parseRoute('/mischen/chemie/3')).toEqual({ page: 'mixPractice', subject: 'chemie', level: 3 })
    // Chemie hat drei Stufen: höhere oder unlesbare Stufen führen zur Auswahl
    expect(parseRoute('/mischen/chemie/4')).toEqual({ page: 'mix', subject: 'chemie' })
    expect(parseRoute('/mischen/chemie/x')).toEqual({ page: 'mix', subject: 'chemie' })
    expect(parseRoute('/mischen/chemie/1-500')).toEqual({ page: 'mix', subject: 'chemie' })
    // Mathe mischt seit M14 Schritt 3 (Klausuraufgabe 7, noch ohne Kachel), Physik (noch) nicht, andere gibt es nicht
    expect(parseRoute('/mischen/mathe')).toEqual({ page: 'mix', subject: 'mathe' })
    expect(parseRoute('/mischen/mathe/4')).toEqual({ page: 'mixPractice', subject: 'mathe', level: 4 })
    expect(parseRoute('/mischen/physik')).toEqual({ page: 'home' })
    expect(parseRoute('/mischen/gibt-es-nicht')).toEqual({ page: 'home' })
    expect(parseRoute('/mischen')).toEqual({ page: 'home' })
    expect(parseRoute('/mischen/chemie/1/2')).toEqual({ page: 'home' })
    expect(mixHref('chemie')).toBe('#/mischen/chemie')
    expect(mixPracticeHref('chemie', 2)).toBe('#/mischen/chemie/2')
  })

  it('liest die Mischung an Aufgaben, nur passend zum Fach des Themas; gezielt üben gewinnt', () => {
    expect(parseRoute(`/ueben/${ATOMBAU}/2-500123?mischen=chemie`)).toEqual({
      page: 'practice',
      course: ATOMBAU,
      mode: 'guided',
      level: 2,
      seed: 500_123,
      focus: null,
      mix: 'chemie',
      review: null,
    })
    expect(parseRoute(`/ueben/${ATOMBAU}/2?mischen=chemie`)).toMatchObject({ page: 'practice', seed: null, mix: 'chemie' })
    expect(parseRoute(`/frei/${ATOMBAU}/1-101?mischen=chemie`)).toMatchObject({ mode: 'free', mix: 'chemie' })
    // falsches Fach, Fach ohne Mischung, unbekannt oder leer: ohne Mischung
    expect(parseRoute('/ueben/brueche/1-4711?mischen=chemie')).toMatchObject({ course: 'brueche', mix: null, review: null })
    expect(parseRoute('/ueben/brueche/1-4711?mischen=physik')).toMatchObject({ course: 'brueche', mix: null, review: null })
    expect(parseRoute('/ueben/grenzwerte/kuerzen.4-7?mischen=mathe')).toMatchObject({ course: 'grenzwerte', mix: 'mathe' })
    expect(parseRoute(`/ueben/${ATOMBAU}/1-101?mischen=gibt-es-nicht`)).toMatchObject({ mix: null, review: null })
    expect(parseRoute(`/ueben/${ATOMBAU}/1-101?mischen=`)).toMatchObject({ mix: null, review: null })
    // gezielt üben und Mischung zusammen: nur gezielt
    expect(parseRoute(`/ueben/${ATOMBAU}/1-101?fokus=chem-mis-x&mischen=chemie`)).toMatchObject({ focus: 'chem-mis-x', mix: null, review: null })
    expect(parseRoute(`/ueben/${ATOMBAU}/1-101?mischen=chemie&fokus=chem-mis-x`)).toMatchObject({ focus: 'chem-mis-x', mix: null, review: null })
  })

  it('schreibt die Mischung in Aufgabenadressen, gezielt üben gewinnt', () => {
    expect(taskHref(ATOMBAU, { level: 2, seed: 500_123 }, 'guided', null, 'chemie')).toBe(`#/ueben/${ATOMBAU}/2-500123?mischen=chemie`)
    expect(practiceHref(ATOMBAU, 3, 'guided', null, 'chemie')).toBe(`#/ueben/${ATOMBAU}/3?mischen=chemie`)
    expect(taskHref(ATOMBAU, { level: 2, seed: 101 }, 'guided', 'chem-mis-x', 'chemie')).toBe(`#/ueben/${ATOMBAU}/2-101?fokus=chem-mis-x`)
    expect(taskHref(ATOMBAU, { level: 2, seed: 101 }, 'guided', null, null)).toBe(`#/ueben/${ATOMBAU}/2-101`)
    // hin und zurück
    const href = taskHref(ATOMBAU, { level: 1, seed: 500_000 + 50 * 101 + 3 }, 'guided', null, 'chemie')
    expect(parseRoute(href.slice(1))).toMatchObject({ course: ATOMBAU, level: 1, seed: 505_053, mix: 'chemie' })
    expect(parseRoute(mixPracticeHref('chemie', 2).slice(1))).toEqual({ page: 'mixPractice', subject: 'chemie', level: 2 })
    expect(parseRoute(mixHref('chemie').slice(1))).toEqual({ page: 'mix', subject: 'chemie' })
  })
})

describe('sectionOf', () => {
  it('markiert den Bereich im Hauptmenü, Aufgaben und Galerie gehören zu keinem', () => {
    expect(sectionOf(parseRoute('/'))).toBe('home')
    expect(sectionOf(parseRoute('/gebiet/differentialrechnung'))).toBe('home')
    expect(sectionOf(parseRoute('/thema/ableiten'))).toBe('home')
    expect(sectionOf(parseRoute('/karten/ableitungen/product'))).toBe('cards')
    expect(sectionOf(parseRoute('/fortschritt'))).toBe('progress')
    expect(sectionOf(parseRoute('/einstellungen'))).toBe('settings')
    expect(sectionOf(parseRoute('/ueben/2-4'))).toBeNull()
    expect(sectionOf(parseRoute('/ueben/brueche/2-4'))).toBeNull()
    expect(sectionOf(parseRoute('/galerie'))).toBeNull()
    // Mischseite gehört zum Start, die gemischte Aufgabe zu keinem Bereich
    expect(sectionOf(parseRoute('/mischen/chemie'))).toBe('home')
    expect(sectionOf(parseRoute('/mischen/chemie/2'))).toBeNull()
    expect(sectionOf(parseRoute(`/ueben/${ATOMBAU}/2-101?mischen=chemie`))).toBeNull()
  })
})

describe('Klausuraufgabe üben (S4c)', () => {
  it('erkennt die Adressen, nur für Aufgaben mit Kachel im Katalog', () => {
    expect(parseRoute('/klausur/chemie/aufgabe/4')).toEqual({ page: 'examTask', subject: 'chemie', task: 4, seed: null })
    expect(parseRoute('/klausur/chemie/aufgabe/4/123')).toEqual({ page: 'examTask', subject: 'chemie', task: 4, seed: 123 })
    expect(parseRoute('/klausur/chemie/aufgabe/9')).toEqual({ page: 'home' })
    // Mathe (M13): nur Bausteine mit fertiger Klausuraufgabe, Nummern bis 13 (seit Schritt 8b-3 alle 13 fertig)
    expect(parseRoute('/klausur/mathe/aufgabe/14')).toEqual({ page: 'home' })
    expect(parseRoute('/klausur/mathe/aufgabe/6/20')).toEqual({ page: 'examTask', subject: 'mathe', task: 6, seed: 20 })
    // seit M13 Schritt 4b-1: Ableitungen
    expect(parseRoute('/klausur/mathe/aufgabe/4')).toEqual({ page: 'examTask', subject: 'mathe', task: 4, seed: null })
    expect(parseRoute('/klausur/mathe/aufgabe/13/55')).toEqual({ page: 'examTask', subject: 'mathe', task: 13, seed: 55 })
    expect(parseRoute('/klausur/mathe/aufgabe/8')).toEqual({ page: 'examTask', subject: 'mathe', task: 8, seed: null })
    expect(parseRoute('/klausur/chemie/aufgabe/4/x')).toEqual({ page: 'home' })
    expect(examTaskHref('chemie', 4)).toBe('#/klausur/chemie/aufgabe/4')
    expect(examTaskHref('chemie', 4, 7)).toBe('#/klausur/chemie/aufgabe/4/7')
    expect(sectionOf({ page: 'examTask', subject: 'chemie', task: 4, seed: 1 })).toBeNull()
  })
})


describe('Probeklausur (S9)', () => {
  it('erkennt Deckblatt und Klausur, nur für Fächer mit Probeklausur', () => {
    expect(parseRoute('/probeklausur/chemie')).toEqual({ page: 'mock', key: 'chemie', id: null })
    expect(parseRoute('/probeklausur/chemie/4711')).toEqual({ page: 'mock', key: 'chemie', id: 4711 })
    expect(parseRoute('/probeklausur/chemie/0')).toEqual({ page: 'mock', key: 'chemie', id: null })
    expect(parseRoute('/probeklausur/mathe')).toEqual({ page: 'home' })
    expect(parseRoute('/probeklausur/mathe-la')).toEqual({ page: 'mock', key: 'mathe-la', id: null })
    expect(parseRoute('/probeklausur/mathe-la/815')).toEqual({ page: 'mock', key: 'mathe-la', id: 815 })
    expect(parseRoute('/probeklausur/mathe-xy')).toEqual({ page: 'home' })
    expect(parseRoute('/probeklausur/chemie/123456')).toEqual({ page: 'home' })
    expect(parseRoute('/probeklausur/chemie/x')).toEqual({ page: 'home' })
    expect(mockHref('chemie')).toBe('#/probeklausur/chemie')
    expect(mockHref('chemie', 7)).toBe('#/probeklausur/chemie/7')
    expect(sectionOf(parseRoute('/probeklausur/chemie'))).toBe('home')
    expect(sectionOf(parseRoute('/probeklausur/chemie/7'))).toBeNull()
  })
})

describe('Klausur-Start (S11)', () => {
  it('erkennt den Klausur-Überblick, nur für Fächer mit Probeklausur', () => {
    expect(parseRoute('/klausur/chemie')).toEqual({ page: 'examOverview', subject: 'chemie' })
    // Mathe (M13): Klausur-Überblick mit Bausteinen, ohne Probeklausur
    expect(parseRoute('/klausur/mathe')).toEqual({ page: 'examOverview', subject: 'mathe' })
    expect(parseRoute('/klausur/physik')).toEqual({ page: 'home' })
    expect(parseRoute('/klausur/gibtsnicht')).toEqual({ page: 'home' })
    expect(parseRoute('/klausur/chemie/aufgabe')).toEqual({ page: 'home' })
    expect(examOverviewHref('chemie')).toBe('#/klausur/chemie')
    expect(parseRoute(examOverviewHref('chemie').slice(1))).toEqual({ page: 'examOverview', subject: 'chemie' })
    expect(sectionOf(parseRoute('/klausur/chemie'))).toBe('home')
  })

  it('erkennt „Wiederholen" eines Fachs mit spielbaren Themen', () => {
    expect(parseRoute('/wiederholen/chemie')).toEqual({ page: 'review', subject: 'chemie' })
    expect(parseRoute('/wiederholen/mathe')).toEqual({ page: 'review', subject: 'mathe' })
    // Physik seit M10 Schritt 1a mit Wissensfragen, Werkstoffkunde seit M5 Schritt 1a
    expect(parseRoute('/wiederholen/physik')).toEqual({ page: 'review', subject: 'physik' })
    expect(parseRoute('/wiederholen/werkstoffkunde')).toEqual({ page: 'review', subject: 'werkstoffkunde' })
    expect(parseRoute('/wiederholen/gibtsnicht')).toEqual({ page: 'home' })
    expect(parseRoute('/wiederholen')).toEqual({ page: 'home' })
    expect(reviewHref('chemie')).toBe('#/wiederholen/chemie')
    expect(sectionOf(parseRoute('/wiederholen/chemie'))).toBe('home')
  })

  it('liest und schreibt die Wiederholung an Aufgaben, nur passend zum Fach; gezielt üben und Mischung gewinnen', () => {
    const href = taskHref(ATOMBAU, { level: 2, seed: 505_053 }, 'guided', null, null, 'chemie')
    expect(href).toBe(`#/ueben/${ATOMBAU}/2-505053?wiederholen=chemie`)
    expect(parseRoute(href.slice(1))).toEqual({ page: 'practice', course: ATOMBAU, mode: 'guided', level: 2, seed: 505_053, focus: null, mix: null, review: 'chemie' })
    expect(practiceHref(ATOMBAU, 1, 'guided', null, null, 'chemie')).toBe(`#/ueben/${ATOMBAU}/1?wiederholen=chemie`)
    expect(taskHref(ATOMBAU, { level: 2, seed: 101 }, 'guided', null, 'chemie', 'chemie')).toBe(`#/ueben/${ATOMBAU}/2-101?mischen=chemie`)
    expect(parseRoute('/ueben/brueche/1-4711?wiederholen=chemie')).toMatchObject({ review: null })
    expect(parseRoute(`/ueben/${ATOMBAU}/1-101?wiederholen=mathe`)).toMatchObject({ review: null })
    expect(parseRoute(`/ueben/${ATOMBAU}/1-101?wiederholen=chemie&mischen=chemie`)).toMatchObject({ mix: 'chemie', review: null })
    expect(parseRoute(`/ueben/${ATOMBAU}/1-101?wiederholen=chemie&fokus=chem-mis-x`)).toMatchObject({ focus: 'chem-mis-x', review: null })
    expect(sectionOf(parseRoute(href.slice(1)))).toBeNull()
  })
})

describe('Spielwiese (M11 Schritt 1b-3)', () => {
  it('nur Tätigkeiten mit Spielwiese, sonst Startseite; gehört zum Bereich Start', () => {
    expect(playgroundHref(MECH_LAGER)).toBe('#/spielwiese/tm-lager')
    expect(parseRoute(playgroundHref(MECH_LAGER).slice(1))).toEqual({ page: 'playground', course: MECH_LAGER, tools: false })
    expect(parseRoute('/spielwiese/brueche')).toEqual({ page: 'home' })
    expect(parseRoute('/spielwiese/gibt-es-nicht')).toEqual({ page: 'home' })
    expect(parseRoute('/spielwiese/tm-lager/1')).toEqual({ page: 'home' })
    expect(sectionOf({ page: 'playground', course: MECH_LAGER, tools: false })).toBe('home')
  })
})
