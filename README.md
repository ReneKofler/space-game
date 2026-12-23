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

## Erkundung und Bots

An jede Heimatwelt grenzt ein Planet. Ein zweiter Planet liegt zwei Felder entfernt. Ein zusätzlicher Gasriese liegt in der Mitte. Außer den Paaren aus Heimatwelt und Nachbarplanet berühren sich keine Planeten. Die übrigen Sektoren sind leer und können durchflogen werden. Zwei davon enthalten ein verbundenes Wurmlochpaar. Sobald ein Eingang entdeckt ist, zeigt die Karte beide Enden. Ein startbereites Schiff kann für eine Energie durch das Wurmloch fliegen. Über **Neues Spiel** wählt ihr für jede der zwei bis sechs Positionen einen Menschen oder einen Bot. Alle bekommen zwei ausgeloste Startkarten. Erkundung bringt Manöver und Technologien.

Flüge kosten eine Energie und Landungen zwei. Im Kampf gewinnt der Angriff, wenn seine Stärke über der Verteidigung liegt. Kampfschiffe können einen Angriff aus dem Ausgangssektor im Orbit oder im Zielsektor am Boden unterstützen. Für zwei Kultur könnt ihr einmal pro Runde den letzten Flug oder Handel eines Mitspielers kopieren.

Die beiden Startkarten liegen offen aus. Beim ersten Besuch in einem Sektor, beim Bau des ersten Außenpostens und bei der ersten Eroberung zieht ihr bis zu zwei Karten und könnt eine davon behalten. Wer bereits drei Handkarten hat, kann eine davon tauschen.

## Terraforming, Imperator und Sieg

Baue auf einer besiedelten Welt einen Außenposten, um mit dem Terraforming zu beginnen. Bewohnbare Welten brauchen eine Stufe. Erzplaneten und Gasriesen brauchen zwei. Jede Stufe kostet eine Energie und ein Metall und wird am Rundenende fertig. Vollständig terraformierte Welten liefern pro Runde zwei Einheiten ihrer Planetenressource. Kampfschiffe im feindlichen Orbit unterbrechen den Ertrag und pausieren laufende Arbeiten. Eroberte Welten behalten ihren Fortschritt. Die Startheimat ist geschützt.

- Der freie Thron wird am Rundenende vergeben. Wer mindestens drei vollständig terraformierte Welten hat, kann gekrönt werden. Bei mehreren Kandidaten entscheidet die Anzahl terraformierter Welten und bei Gleichstand die Zugreihenfolge der nächsten Runde.
- Der Imperator erhält pro Runde eine zusätzliche Energie und bei Angriffen einen zusätzlichen Stärkepunkt.
- Der Imperator hat nach der Krönung drei Runden Zeit. Er gewinnt am Rundenende mit mindestens vier vollständig terraformierten Welten ohne Blockade.
- Sinkt sein Besitz auf höchstens zwei vollständig terraformierte Welten, verliert er den Titel sofort. Nach Ablauf der Amtsfrist kann er erst wieder gekrönt werden, wenn er eine weitere terraformierte Welt hinzugewinnt.

**Simulation** lässt Bots dieselben Regeln spielen. Der Startwert macht Läufe bei identischen Einstellungen reproduzierbar. Die Auswertung zeigt Siege nach Position, Bot-Strategie und Startkarte sowie Krönungen, Absetzungen, abgelaufene Amtsfristen und durch Blockaden verhinderte Siege. Siege nach Startkarte zählen pro Einsatz der Karte.

## Illustrationen

Die Illustrationen wurden mit der integrierten Imagegen-Funktion erstellt.

- [Planeten](assets/planets.png) zeigt sechs freigestellte Welten in einem Raster. Der Bildauftrag kombinierte Retro-Science-Fiction-Reiseposter mit sechs Motiven, von einer orangefarbenen Wüstenwelt bis zu einem dunklen Vulkanplaneten.
- [Sternenhintergrund](assets/space.png) zeigt einen dunkelblauen Sternenhimmel mit Nebeln und Asteroiden am Rand. Die Bildmitte bleibt für die Planeten frei.
- [Heimbasis](assets/base.png) zeigt eine futuristische Mondbasis mit beleuchteter Glaskuppel am rechten Rand. Die Oberfläche färbt sie je nach Spielerfarbe ein.
