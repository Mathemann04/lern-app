import { describe, expect, it } from 'vitest'
import { STORAGE_KEY } from '../state/storage.ts'
import { SUBJECTS, courseById, isCourseAvailable, isSubjectAvailable, subjectById } from './catalog.ts'
import { parseRoute, playgroundHref, sectionOf, toolHref, toolsHref } from './routes.ts'
import { TOOL_SUBJECTS, simulatorById, simulatorsFor, toolLine, toolSubjectById, toolsOf } from './tools.ts'

// Alle Seiten als Text und die Namen der übrigen Dateien im Ordner (Schrift)
const pages = import.meta.glob<string>('../../public/simulatoren/*.html', { query: '?raw', import: 'default', eager: true })
const fonts = Object.keys(import.meta.glob('../../public/simulatoren/schrift/*.woff2', { query: '?url' })).map((path) => path.replace('../../public/simulatoren/', ''))
const tools = TOOL_SUBJECTS.flatMap(toolsOf)
const simulators = tools.filter((tool) => !tool.playground)
const pageOf = (id: string) => pages[`../../public/simulatoren/${id}.html`]

describe('Werkzeuge', () => {
  it('zeigt jedes Fach der Startseite genau einmal; ohne Werkzeuge steht dort, was kommt', () => {
    const ids = TOOL_SUBJECTS.map((entry) => entry.subject)
    expect([...ids].sort()).toEqual(SUBJECTS.filter(isSubjectAvailable).map((s) => s.id).sort())
    for (const entry of TOOL_SUBJECTS) expect(entry.soon === undefined, entry.subject).toBe(toolsOf(entry).length > 0)
  })

  it('kennt 13 Simulatoren und die Spielwiese der Mechanik', () => {
    expect(simulators).toHaveLength(13)
    expect(new Set(tools.map((tool) => tool.id)).size).toBe(tools.length)
    expect(TOOL_SUBJECTS.filter((entry) => toolsOf(entry).length > 0).map((entry) => `${entry.subject}: ${toolLine(entry)}`)).toEqual([
      'mechanik: Last verschieben',
      'werkstoffkunde: 11 Simulatoren',
      'chemie: 2 Simulatoren',
    ])
  })

  it('jede Spielwiese und jedes Thema gibt es im Katalog, das Thema im selben Fach', () => {
    for (const entry of TOOL_SUBJECTS)
      for (const tool of toolsOf(entry)) {
        if (tool.playground) expect(courseById(tool.playground)?.course.playground, tool.id).toBeDefined()
        for (const topic of tool.topics) expect(courseById(topic)?.subject.id, `${tool.id}: ${topic}`).toBe(entry.subject)
      }
    expect(simulatorsFor('wk-zugversuch').map((tool) => tool.id)).toEqual(['zugversuch'])
    expect(simulatorsFor('chem-mwg').map((tool) => tool.id)).toEqual(['gleichgewicht'])
    expect(simulatorsFor('brueche')).toEqual([])
  })

  it('erkennt die Adressen; Unbekanntes führt zur Übersicht', () => {
    const route = (href: string) => parseRoute(href.slice(1))
    expect(route(toolsHref())).toEqual({ page: 'tools', subject: null })
    for (const { subject } of TOOL_SUBJECTS) expect(route(toolsHref(subject)), subject).toEqual({ page: 'tools', subject: toolSubjectById(subject) ? subject : null })
    for (const { id, topics } of simulators) {
      expect(route(toolHref(id)), id).toEqual({ page: 'tool', id, topic: null })
      for (const topic of topics) expect(route(toolHref(id, topic)), id).toEqual({ page: 'tool', id, topic: isCourseAvailable(courseById(topic)!.course) ? topic : null })
    }
    expect(route('#/werkzeug/zugversuch?thema=brueche')).toEqual({ page: 'tool', id: 'zugversuch', topic: null })
    for (const href of ['#/werkzeuge/gibtsnicht', '#/werkzeug/gibtsnicht', '#/werkzeug/last-verschieben']) expect(route(href), href).toEqual({ page: 'tools', subject: null })
    expect(route(playgroundHref('tm-lager', true))).toEqual({ page: 'playground', course: 'tm-lager', tools: true })
    expect([toolsHref(), toolsHref('chemie'), toolHref('haerte'), playgroundHref('tm-lager', true)].map((href) => sectionOf(route(href)))).toEqual(['tools', 'tools', null, 'tools'])
  })
})

describe('Seiten der Simulatoren (public/simulatoren/)', () => {
  it('jeder Simulator hat eine Seite und jede Seite einen Simulator', () => {
    const files = Object.keys(pages).map((path) => path.split('/').at(-1)!)
    expect(files.sort()).toEqual(simulators.map((tool) => `${tool.id}.html`).sort())
    for (const { id } of simulators) expect(subjectById(simulatorById(id)!.subject), id).toBeDefined()
  })

  // Offline und ohne fremde Server: nichts wird von außen geladen, die Schrift liegt im eigenen Ordner
  it('lädt nichts von außen', () => {
    for (const { id } of simulators) {
      const html = pageOf(id)
      expect(html.match(/(?:https?:)?\/\/[a-z0-9.-]+\.[a-z]{2,}\//gi), id).toBeNull()
      const urls = [...html.matchAll(/url\('([^']+)'\)|<(?:script|link|img|iframe)[^>]*(?:src|href)="([^"]+)"/g)].map((m) => m[1] ?? m[2])
      expect(urls.sort(), id).toEqual([...fonts].sort())
    }
  })

  it('folgt der Einstellung „Hell“ oder „Dunkel“ der App, schon vor dem ersten Bild', () => {
    for (const { id } of simulators) {
      const html = pageOf(id)
      expect(html, id).toContain(`localStorage.getItem('${STORAGE_KEY}')`)
      expect(html.indexOf('dataset.theme = theme'), id).toBeLessThan(html.indexOf('<style>'))
      expect(html, id).toContain(':root[data-theme="dark"]')
    }
  })

  // Das Repo ist öffentlich: keine Aufgaben und Beispiele aus den Unterlagen (docs/konstruktion/simulator-regeln.md)
  it('nennt keine Aufgaben oder Beispiele aus dem Skript', () => {
    for (const { id } of simulators) expect(pageOf(id).match(/(?:Aufgabe|Rechenaufgabe|Beispiel|Fallbeispiel)[a-z]* (?:aus dem|im|des) Skript/gi), id).toBeNull()
  })
})
