// Gehört eine Bild-Id zur Konstruktion? Eigene Datei, damit Seiten es prüfen können, ohne alle Bilder zu laden (figures.ts)
export const isKonFigureId = (id: string) => id.startsWith('kon-')
