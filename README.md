# Orbita

Orbita ist derzeit ein Weltraum-Brettspiel für zwei Spieler. Über **Neues Spiel** benennt ihr die Heimbasen und wählt für jeden Platz einen Menschen oder Bot.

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

## In Chrome installieren

Starte den Produktionsbuild mit `npm run build` und `npm run serve:app`. Öffne **http://127.0.0.1:4201/** und installiere Orbita über das Chrome-Menü oder das Installationssymbol. Der Service Worker lädt die Spieldateien für den Offline-Betrieb. Spielstände sind an die Browseradresse gebunden.

## Mobilmodus

Das Google Pixel 8 Pro ist das Referenzgerät für Layout und Bedienung des Mobilmodus.

## Erkundung und Bots

Ihr spielt auf 37 Feldern mit gegenüberliegenden Heimatwelten. Zu Beginn sind nur die Heimatwelten sichtbar. Je Spieler gibt es drei besiedelbare Planeten, ein Asteroidenfeld und ein Portal. In der Mitte liegt ein zusätzlicher Gasriese. Asteroiden geben beim einmaligen Abbau drei Metall. Ein Portalsprung kostet eine Energie.

Flüge kosten eine Energie und Landungen zwei. Im Kampf erhält der Angriff den höheren Wurf und die Verteidigung den niedrigeren. Bei einem Gleichstand gibt es für beide Seiten keine Treffer. Einheiten begrenzen die Treffer, und Infanterie kontert Drohnenschwärme, Drohnenschwärme kontern Panzer und Panzer kontern Infanterie.

Die beiden Startkarten liegen offen aus. Beim ersten Besuch in einem Sektor, beim Bau des ersten Außenpostens und bei der ersten Eroberung zieht ihr bis zu zwei Karten und könnt eine davon behalten. Wer bereits fünf Handkarten hat, kann eine davon tauschen.

Ihr führt abwechselnd je eine Aktion aus. Jede Rakete hat zwei Flottenzüge pro Runde, jedes Kampfschiff einen. Fliegen, landen, bombardieren, Bodentruppen einsetzen und Asteroiden abbauen verbrauchen jeweils einen Flottenzug. Bauen kostet einen Zug. Käufe und Verkäufe sind freie Aktionen, und der Markt bleibt für weitere Geschäfte geöffnet. Wenn beide Spieler passen, wird der Ertrag ausgezahlt und die Flottenzüge werden aufgefüllt.

## Planeten und Flotten

1. **Ressourcen sammeln.** Die Heimat liefert pro Runde 1 Metall. Auf Erzplaneten und Asteroidenfeldern kannst du zusätzlich Metall abbauen. Am **Markt** kaufst du eine Ressource für 2 Geld oder verkaufst eine für 1 Geld pro Handel.
2. **Werft finden oder bauen.** Tippe auf deine Heimat und öffne **Planet & Gebäude**. Dort gibt es bereits eine Werft. Für eine Werft auf einem anderen Planeten brauchst du erst einen eigenen Außenposten.
3. **Auftrag wählen.** Wähle **Kampfschiff bauen** oder **Rakete bauen**. Der Bau verbraucht einen Zug. Das neue Schiff kann ab der nächsten Runde fliegen. Pro Spieler sind bis zu vier Raketen und drei Kampfschiffe möglich.

| Bauauftrag | Kosten | Wo? |
|---|---|---|
| Kampfschiff | 3 Metall + 3 Geld | Heimatwerft oder selbst gebaute Werft |
| Rakete | 2 Metall + 3 Geld | Werft oder Feldwerft |
| Außenposten | 1 Metall + 1 Geld + 1 Kultur | Eigener besiedelter Planet |
| Werft | 2 Metall + 2 Geld + 1 Kultur | Eigener Außenposten |
| Bunker | 2 Metall + 1 Geld + 1 Kultur | Eigener Außenposten |
| Infanterie | 1 Metall + 1 Geld | Werft oder Feldwerft |
| Panzer | 2 Metall + 1 Geld | Werft oder Feldwerft |
| Drohnenschwarm | 1 Metall + 2 Geld | Werft oder Feldwerft |
| Raumstation | 2 Metall + 1 Geld | Feldaktionen in einem leeren Sektor mit eigenem Schiff |

Mit dem **Kampfschiff-Symbol** neben den Spielkarten öffnest du die Einheitenübersicht eines Spielers. Sie zeigt Raketen, Kampfschiffe, Raumstationen und alle Bodentrupps, aufgeteilt nach Typ und Einsatzort (Garnison oder an Bord).

Im Produktionsraster unter **Planet & Gebäude** kann deine Heimat oder ein eigener Außenposten je eine Bank, ein Kernkraftwerk, eine Metallraffinerie und eine Universität bauen. Jedes Gebäude kostet zwei Metall, ein Geld und eine Kultur und liefert pro Runde eine Einheit der passenden Ressource. Heimatwelten geben der Bank, Gasriesen dem Kraftwerk, Erzplaneten der Raffinerie und bewohnbare Welten der Universität je einen zusätzlichen Ertrag. Der Rundenertrag in der Spielerleiste berücksichtigt diese Gebäude und Blockaden.

Die **Feldwerft** ist eine Technologiekarte für einen eigenen Außenposten. Sie dient dem Bau von Raketen und Bodentruppen. Kampfschiffe können einen feindlichen Planeten aus dem gesicherten Orbit bombardieren und ein Gebäude zerstören oder eine Terraforming-Stufe entfernen.

Über **Spielkarten → Installieren** wählst du das Ziel für eine Technologie aus deiner Hand. Die Installation kostet einen Zug und die aufgedruckten Ressourcen. Danach liegt die Karte am Ziel und gibt einen Platz in der Hand frei. Gasraffinerien gehören auf eigene Gasriesen, Feldwerften auf eigene Außenposten und Orbitalbastionen auf eigene Planeten oder Raumstationen. Dieselbe Technologie kann auf mehreren Zielen installiert sein.

**Raumstationen** sperren ihren Sektor für fremde Raketen. Du kannst sie mit einem eigenen Schiff in einem leeren Sektor ohne Portal errichten. Bei einem Orbitalangriff zählt die Station als Verteidiger und wird vom ersten Treffer vor den Schiffen ihres Besitzers zerstört.

## Terraforming, Imperator und Sieg

Baue auf einer besiedelten Welt einen Außenposten, um mit dem Terraforming zu beginnen. Bewohnbare Welten brauchen eine Stufe. Erzplaneten und Gasriesen brauchen zwei. Jede Stufe kostet eine Energie und ein Metall. Die letzte Stufe kostet zusätzlich zwei Kultur und macht die Welt zur Kolonie. Vollständig terraformierte Welten liefern pro Runde zwei Einheiten ihrer Planetenressource. Kampfschiffe im feindlichen Orbit unterbrechen den Ertrag und pausieren laufende Arbeiten. Eroberte Welten behalten ihren Fortschritt. Die Startheimat ist geschützt.

- Der freie Thron wird am Rundenende vergeben. Wer mindestens vier vollständig terraformierte Welten hat, kann gekrönt werden. Bei mehreren Kandidaten entscheidet die Anzahl terraformierter Welten und bei Gleichstand die Zugreihenfolge der nächsten Runde.
- Der Imperator erhält pro Runde eine zusätzliche Energie und bei Angriffen einen zusätzlichen Stärkepunkt.
- Der Imperator hat nach der Krönung drei Runden Zeit. Er gewinnt am Rundenende mit mindestens fünf vollständig terraformierten Welten ohne Blockade.
- Sinkt sein Besitz auf höchstens drei vollständig terraformierte Welten, verliert er den Titel sofort. Nach Ablauf der Amtsfrist kann er erst wieder gekrönt werden, wenn er eine weitere terraformierte Welt hinzugewinnt.

**Simulation** lässt Bots dieselben Regeln spielen. Der Startwert macht Läufe bei identischen Einstellungen reproduzierbar. Die Auswertung zeigt Siege nach Position, Bot-Strategie und Startkarte sowie Krönungen, Absetzungen, abgelaufene Amtsfristen und durch Blockaden verhinderte Siege. Siege nach Startkarte zählen pro Einsatz der Karte.

## Illustrationen

Die Illustrationen wurden mit der integrierten Imagegen-Funktion erstellt.

- [Planeten](assets/planets.png) zeigt sechs freigestellte Welten in einem Raster. Der Bildauftrag kombinierte Retro-Science-Fiction-Reiseposter mit sechs Motiven, von einer orangefarbenen Wüstenwelt bis zu einem dunklen Vulkanplaneten.
- [Sternenhintergrund](assets/space.png) zeigt einen dunkelblauen Sternenhimmel mit Nebeln und Asteroiden am Rand. Die Bildmitte bleibt für die Planeten frei.
- [Heimbasis](assets/base.png) zeigt eine futuristische Mondbasis mit beleuchteter Glaskuppel am rechten Rand. Die Oberfläche färbt sie je nach Spielerfarbe ein.
- [Spielkartenmotive](assets/card-illustrations.jpg) enthält die Illustrationen für alle Start-, Manöver- und Technologiekarten in einem gemeinsamen Raster.

<details>
<summary>Imagegen-Prompt für die Spielkartenmotive</summary>

```text
Use case: stylized-concept. A single square sprite atlas of illustrations for a premium original space exploration tabletop deck. Exactly sixteen square edge-to-edge independent pictures in a strict 4 by 4 grid, four equally sized columns and four equally sized rows. The cell edges are at 0, 25, 50, 75 and 100 percent of the canvas on both axes. No gutters, no captions, no typography, no frames, no letters, no watermark. Every picture fills its own area and is entirely independent, with a large distinct subject centered inside it. The game places names and rules separately outside the illustration. Detailed polished hand-painted vintage science-fiction with elegant graphic composition, rich midnight navy shadows and sharp luminous highlights. Strong readable silhouettes even at thumbnail size, varied but harmonious cosmic color palette. Light atmospheric texture.
Row 1 left to right: compact cylindrical battery with a glowing golden core in an equipment bay; metallic ore ingots and jagged raw silver-blue ore on a cargo palette; shiny gold space currency tokens falling through hazy teal light; violet crystal standing above a holographic language archive.
Row 2 left to right: pilot seated at the controls of a spacecraft, looking forward at a starfield; two merchant spacecraft making contact beside a trading station; industrial engineers in a lit space colony workshop; decorative ceremonial shield with silver star emblem above a blue colony.
Row 3 left to right: close-up of a rocket engine firing molten cyan exhaust toward the viewer; two transport pods docking across a commercial station with glowing amber cargo; stylized spacecraft descending through rose colored clouds toward a landing site; elegant gas refinery harvesting a bright lavender ringed gas planet.
Row 4 left to right: orbital shipyard with a partly built silver vessel in suspended assembly scaffolding; hexagonal fortified station orbiting a blue planet; an empty dark star field; a subtle blue nebula.
```

</details>
