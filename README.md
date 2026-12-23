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

## Mobilmodus

Das Google Pixel 8 Pro ist das Referenzgerät für Layout und Bedienung des Mobilmodus.

## Kampagne und Bots

Im Kampagnenmodus erkundet ihr eine verdeckte Hexkarte von außen nach innen. Über **Neue Kampagne** wählt ihr für jede der zwei bis sechs Positionen einen Menschen oder einen Bot. Alle bekommen zwei ausgeloste Startkarten. Erkundung bringt Manöver und Technologien.

Flüge und Gefechte verwenden Symbolwürfel. Du darfst bis zu dreimal würfeln und für die Aktion bis zu zwei Symbole nutzen. Erkundete Kultur schaltet dauerhaft zusätzliche Würfel frei. Ausgebbare Kultur erlaubt eine Kopie des letzten Flugs oder Handels eines Mitspielers vor dem eigenen Zug. Handel, Außenposten und Werften finanzieren die Flotte.

## Imperator und Sieg

Am Rundenende kann Imperator werden, wer die eigene Heimat und entweder mindestens eine fremde Heimatwelt oder ein Drittel aller besetzbaren Planeten kontrolliert. Bei mehreren Kandidaten entscheidet die Zahl der gehaltenen Planeten, bei Gleichstand die Zahl der fremden Heimatwelten und danach die nächste Zugreihenfolge.

- Der Imperator erhält pro Runde eine zusätzliche Energie und bei Angriffen einen zusätzlichen Stärkepunkt.
- Die übrigen Spieler halten untereinander Waffenruhe, im Orbit und am Boden. Sie können den Imperator weiterhin angreifen.
- Verliert der Imperator seine ursprüngliche Heimatwelt, fällt der Titel sofort. Ein neuer Titel kann am nächsten Rundenende vergeben werden.
- Der Imperator gewinnt, wenn er am Rundenende mindestens drei volle Runden im Amt war und mindestens zwei Drittel aller besetzbaren Planeten kontrolliert. Leere Sektoren zählen nicht.

**Simulation** lässt Bots dieselben Regeln spielen. Der Startwert macht Läufe bei identischen Einstellungen reproduzierbar. Die Auswertung zeigt Siege nach Position, Bot-Strategie und Startkarte sowie Partien, die das gewählte Rundenlimit erreichen. Zusätzlich zählt sie Krönungen und Absetzungen und zeigt, wie oft jede der beiden Siegbedingungen erreicht wurde. Siege nach Startkarte zählen pro Einsatz der Karte. Diese Quoten messen das Verhalten der gewählten Bots und können gemeinsam mit menschlichen Spieltests für die Balance genutzt werden.

Der Modus **Kurzes Spiel** ist über die Kampagnenansicht erreichbar und speichert seine Partien separat.

## Spielidee

Jede Heimbasis hat eine Farbe, zwei Raketen, zwei Energie und eine Kultur. Metall und Geld starten bei null. In der Mitte liegt ein Planet mehr aus, als ihr Spieler seid. Jeder Planet hat eigene Flugkosten und Erträge.

Für den Prototyp gelten folgende Regeln.

- Ein Orbit bringt Energie und Geld. Eine Landung bringt Kultur und Metall und belegt den Landeplatz bis zum Ende der Runde.
- Wer auftankt, erhält zwei Energie und verbraucht eine der beiden Aktionen dieser Runde.
- Jede Person ist zweimal pro Runde am Zug. Zum Rundenwechsel kehren die Raketen zurück, jede Basis erhält eine Energie und der nächste Spieler eröffnet die Runde.
- Nach fünf Runden gewinnt, wer die meiste Kultur hat. Bei Gleichstand gibt es einen geteilten Sieg.

## Illustrationen

Die Illustrationen wurden mit der integrierten Imagegen-Funktion erstellt.

- [Planeten](assets/planets.png) zeigt sechs freigestellte Welten in einem Raster. Der Bildauftrag kombinierte Retro-Science-Fiction-Reiseposter mit sechs Motiven, von einer orangefarbenen Wüstenwelt bis zu einem dunklen Vulkanplaneten.
- [Sternenhintergrund](assets/space.png) zeigt einen dunkelblauen Sternenhimmel mit Nebeln und Asteroiden am Rand. Die Bildmitte bleibt für die Planeten frei.
- [Heimbasis](assets/base.png) zeigt eine futuristische Mondbasis mit beleuchteter Glaskuppel am rechten Rand. Die Oberfläche färbt sie je nach Spielerfarbe ein.
