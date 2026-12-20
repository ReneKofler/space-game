# Orbita

Orbita ist ein Weltraum-Brettspiel für zwei bis sechs Personen. Ihr spielt abwechselnd im selben Browser. Über **Neues Spiel** wählt ihr die Spielerzahl und benennt die Heimbasen.

## Lokal starten

Das Projekt verwendet Angular 21 und benötigt Node.js 22 ab Version 22.18 oder Node.js 24.

```sh
npm ci
npm start
```

Das Spiel läuft unter `http://localhost:4200`. Der Browser speichert die Partie auf dem aktuellen Gerät.

```sh
npm test
npm run build
```

Den Produktionsbuild findest du in `dist/orbita/browser`.

## Spielidee

Jede Heimbasis hat eine Farbe, zwei Raketen, zwei Energie und eine Kultur. In der Mitte liegt ein Planet mehr aus, als ihr Spieler seid. Jeder Planet hat eigene Flugkosten.

Für den Prototyp gelten folgende Regeln.

- Ein Orbit bringt Energie. Eine Landung bringt Kultur und belegt den Landeplatz bis zum Ende der Runde.
- Wer auftankt, erhält zwei Energie und verbraucht eine der beiden Aktionen dieser Runde.
- Jede Person ist zweimal pro Runde am Zug. Zum Rundenwechsel kehren die Raketen zurück, jede Basis erhält eine Energie und der nächste Spieler eröffnet die Runde.
- Nach fünf Runden gewinnt, wer die meiste Kultur hat. Bei Gleichstand gibt es einen geteilten Sieg.

## Illustrationen

Die Illustrationen wurden mit der integrierten Imagegen-Funktion erstellt.

- [Planeten](assets/planets.png) zeigt sechs freigestellte Welten in einem Raster. Der Bildauftrag kombinierte Retro-Science-Fiction-Reiseposter mit sechs Motiven, von einer orangefarbenen Wüstenwelt bis zu einem dunklen Vulkanplaneten.
- [Sternenhintergrund](assets/space.png) zeigt einen dunkelblauen Sternenhimmel mit Nebeln und Asteroiden am Rand. Die Bildmitte bleibt für die Planeten frei.
- [Heimbasis](assets/base.png) zeigt eine futuristische Mondbasis mit beleuchteter Glaskuppel am rechten Rand. Die Oberfläche färbt sie je nach Spielerfarbe ein.
