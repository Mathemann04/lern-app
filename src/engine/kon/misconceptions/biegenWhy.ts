import type { Explanation } from '../../quiz/types.ts'

// „Warum ist das falsch?“ je Denkfehler in „Biegen“ (M15 Schritt 5), in zwei Längen: benennt den Fehler und zeigt die Regel, nennt aber
// nicht die richtige Antwort der Frage.
export const BIEGEN_WHY: Readonly<Record<string, Explanation>> = {
  'kon-mis-bi-seiten': {
    detailed: 'Vergleiche die Wege: Der Bogen außen ist länger als der innen. Was muss das Blech auf jeder Seite tun, um den Weg zu füllen?',
    short: 'Der Bogen außen ist länger als der innen.',
  },
  'kon-mis-bi-kern': {
    detailed: 'Die Verformung ist an den Oberflächen am größten und wird zur Mitte hin immer kleiner. Irgendwo reicht sie nicht mehr aus, um zu bleiben.',
    short: 'Zur Mitte hin wird die Verformung immer kleiner.',
  },
  'kon-mis-bi-neutral': {
    detailed: 'Zwischen der gedehnten und der gestauchten Seite gibt es eine Linie, an der beides aufhört. Daher kommt der Name.',
    short: 'Neutral heißt: weder das eine noch das andere.',
  },
  'kon-mis-bi-scharf': {
    detailed: 'Je enger der Bogen, desto stärker wird die Außenseite gedehnt. Jeder Werkstoff hält nur eine bestimmte Dehnung aus.',
    short: 'Enger Bogen heißt starke Dehnung außen.',
  },
  'kon-mis-bi-dicke': {
    detailed: 'Je dicker das Blech, desto weiter liegen Innen- und Außenseite auseinander. Umso größer ist der Unterschied der Wege, den der Werkstoff aushalten muss.',
    short: 'Bei dickem Blech ist der Unterschied zwischen innen und außen größer.',
  },
  'kon-mis-bi-walz': {
    detailed: 'Beim Walzen wird das Gefüge in eine Richtung gestreckt, ähnlich wie Fasern in Holz. Deshalb verträgt das Blech Dehnung nicht in jeder Richtung gleich gut.',
    short: 'Das gewalzte Gefüge hat eine Richtung, ähnlich wie Holz.',
  },
  'kon-mis-bi-laengs': {
    detailed: 'Denk an ein Brett: Entlang der Fasern spaltet es leicht, quer dazu hält es. Die gestreckten Körner im Blech wirken ähnlich.',
    short: 'Denk an ein Brett: In welche Richtung spaltet es leicht?',
  },
  'kon-mis-bi-fehler': {
    detailed: 'Das gehört zu einem anderen Biegefehler. Frag dich, was genau am Teil nicht stimmt und wodurch das entsteht.',
    short: 'Das gehört zu einem anderen Biegefehler.',
  },
  'kon-mis-bi-bleibt': {
    detailed: 'In der Mitte des Blechs bleibt ein Kern, der sich nur elastisch verformt. Er will in seine alte Form zurück, sobald das Werkzeug loslässt.',
    short: 'Der elastische Kern will zurück in seine alte Form.',
  },
  'kon-mis-bi-richtung': {
    detailed: 'Zurückfedern heißt: ein Stück zurück in Richtung des flachen Blechs. Überlege, was das für diese Größe bedeutet.',
    short: 'Zurückfedern heißt: ein Stück zurück zum flachen Blech.',
  },
  'kon-mis-bi-werkzeugradius': {
    detailed: 'Beim Zurückfedern ändert sich nicht nur der Winkel. Der Bogen geht dabei ein Stück auf, also ändert sich auch sein Radius.',
    short: 'Beim Zurückfedern geht auch der Bogen ein Stück auf.',
  },
  'kon-mis-bi-weich': {
    detailed: 'Was zurückfedert, ist der elastische Anteil. Überlege, welches Blech sich weiter elastisch spannen lässt, bevor es nachgibt.',
    short: 'Welches Blech lässt sich weiter elastisch spannen?',
  },
  'kon-mis-bi-emodul': {
    detailed: 'Ein großer E-Modul heißt: Der Werkstoff ist steif und verformt sich bei gleicher Spannung elastisch nur wenig. Was bedeutet das für den Weg zurück?',
    short: 'Großer E-Modul heißt: elastisch nur wenig verformt.',
  },
  'kon-mis-bi-verhaeltnis': {
    detailed: 'Bei engem Bogen in dickem Blech wird fast der ganze Querschnitt bleibend verformt. Vom elastischen Kern ist dann nur wenig übrig. Wie ist es umgekehrt?',
    short: 'Wie dick ist der elastische Kern im Vergleich zum ganzen Blech?',
  },
  'kon-mis-bi-winkel': {
    detailed: 'Der Biegewinkel zählt, wie weit der Schenkel aus der flachen Lage herausgedreht wurde. Der Öffnungswinkel ist der, den beide Schenkel am Ende einschließen. Zusammen ergeben sie $180^\\circ$.',
    short: 'Der Biegewinkel zählt ab der flachen Lage.',
  },
  'kon-mis-bi-summe': {
    detailed: 'Jedes Außenmaß reicht bis an die äußere Ecke. Zählst du zwei zusammen, die sich dort treffen, kommt das Stück an der Ecke zweimal vor.',
    short: 'Das Stück an der Ecke zählt sonst doppelt.',
  },
  'kon-mis-bi-zugabe': {
    detailed: 'Das Blech nimmt an der Ecke die Abkürzung durch den Bogen, die Außenmaße gehen bis in die Ecke hinein. Welcher Weg ist länger?',
    short: 'Der Bogen kürzt die Ecke ab.',
  },
  'kon-mis-bi-hoch': {
    detailed: 'Biegt man die zweite Kante in die andere Richtung, zeigt der Schenkel danach auch in die andere Richtung. Geh das Blech Kante für Kante durch.',
    short: 'Geh das Blech Kante für Kante durch.',
  },
  'kon-mis-bi-lage': {
    detailed: 'Die Stücke zwischen den Biegelinien werden zu den Schenkeln, in derselben Reihenfolge und ungefähr gleich lang. Vergleiche ihre Längen.',
    short: 'Vergleiche die Längen der Stücke zwischen den Linien.',
  },
}
