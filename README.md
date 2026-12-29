# Orbita

Orbita ist ein Weltraum-Brettspiel für zwei Spieler. Auf der Startseite wählt ihr für jeden Platz ein Volk und einen Menschen oder Bot. Jede Heimat startet mit zwei Forschungsschiffen, vier Energie, zwei Metall und einer Kultur.

Die bebilderten **Spielregeln** im Hauptmenü führen vom ersten Flug bis zur Krönung und enthalten die Baukosten und Kampfregeln zum Nachschlagen.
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

Ihr spielt auf 37 Feldern mit gegenüberliegenden Heimatwelten und einer sichtbaren Zentralstation. Planeten außerhalb der Heimaten bleiben bis zur Erkundung verborgen. Je Spieler gibt es drei besiedelbare Planeten, ein Asteroidenfeld und ein Portal. Ein zusätzlicher Gasriese liegt nahe der Mitte. Pulsare, Nebel, Entdeckungen und Zwergzivilisationen füllen die übrigen Sektoren.

Wer einen Entdeckungssektor zuerst erreicht, birgt einmalig 2 Energie, 2 Metall, 2 Kultur, ein Forschungsschiff oder ein Shuttle. Geborgene Schiffe liegen im Fundsektor und sind ab der nächsten Runde einsatzbereit. Sind die vier gemeinsamen Plätze für Forschungsschiffe und Shuttles belegt, bringt ein Schiffsfund 2 Metall. Shuttles transportieren Bodentruppen und tragen einen Flottenzug pro Runde zum Flottenkonto bei. Für die Gründung von Kolonien braucht ihr Forschungsschiffe.

Ziehe am Desktop das Schiffssymbol auf ein markiertes Zielfeld. Auf dem Handy wischst du vom Schiffssymbol zum Ziel. Ein Klick oder Tipp aufs Feld öffnet die Feldaktionen. Flüge kosten eine Energie und Landungen zwei. Im Kampf wirft jede beteiligte Einheit einen normalen W6. Sortiert die Würfe jeder Seite absteigend und vergleicht sie paarweise. Der niedrigere Wurf eines Paares kostet eine Einheit. Gleichstände und Würfel ohne Gegenüber verursachen keine Verluste. Stärkeboni erhöhen den höchsten Wurf bis höchstens 6. Infanterie kontert Drohnenschwärme, Drohnenschwärme kontern Panzer und Panzer kontern Infanterie.

Beim ersten Besuch in einem Sektor, beim ersten Außenposten und bei der ersten Eroberung könnt ihr eine Karte wählen. Unter **Volk** kostet Forschung normalerweise zwei Kultur und bietet drei Technologien zur Wahl. Dort könnt ihr Gesetze in drei Stufen ausbauen. Jede Stufe bringt dauerhaft eine zusätzliche Ressource pro Runde. Energiegesetz und Industrieförderung kosten nacheinander 3, 5 und 7 Kultur, das Bildungsprogramm 4, 6 und 8 Kultur. Beim Ziehen könnt ihr eine Karte ersetzen. Das Handkartenlimit von fünf gilt am Zugende. Das Ressourcensymbol oben rechts auf einer Handkarte tauscht sie gegen eine Ressource ein.

Ihr führt abwechselnd je eine Aktion aus. Jedes Forschungsschiff bringt zwei Flottenzüge pro Runde aufs gemeinsame Flottenkonto. Mit zwei Forschungsschiffen kannst du ein Forschungsschiff viermal bewegen oder die Züge aufteilen. Kampfschiffe haben je einen eigenen Flottenzug. Unter **Volk** kannst du für zwei Kultur einen zusätzlichen Flottenzug für das Flottenkonto oder ein Kampfschiff kaufen. Der Kauf ist eine freie Aktion und gilt für die aktuelle Runde. Fliegen, landen, bombardieren, Bodentruppen einsetzen und Asteroiden abbauen verbrauchen jeweils einen Flottenzug. Wer einen freien Planeten besiedelt oder eine Gasstation errichtet, verbraucht dabei das Forschungsschiff. Ersatz baut ihr in einer Werft. Wenn beide Spieler passen, wird der Ertrag ausgezahlt und die Flottenzüge werden aufgefüllt.

## Planeten und Flotten

1. **Ressourcen sammeln.** Die Heimat liefert pro Runde zwei Energie und ein Metall. Ein Asteroidenfeld bringt beim Abbau einmalig drei Metall. Zurückbleibende Trümmer senken bei Angriffen auf dieses Feld jeden Angriffswürfel um eins, bis mindestens 1. Öffne den **Galaktischen Markt** über deine Ressourcenanzeige. Der Kaufpreis beginnt bei zwei Geld und der Verkauf bei einem Geld. Nach je zwei Nettokäufen oder -verkäufen bewegt sich der Kaufpreis der betroffenen Ressource um eins.
2. **Werft finden oder bauen.** Tippe auf deine Heimat und öffne **Planet & Gebäude**. Dort gibt es bereits eine Werft. Für eine Werft auf einem anderen Planeten brauchst du erst einen eigenen Außenposten.
3. **Auftrag wählen.** Wähle ein Forschungsschiff, einen Jäger, einen Kreuzer oder einen Zerstörer. Der Bau verbraucht einen Zug. Das neue Schiff kann ab der nächsten Runde fliegen. Jeder Spieler hat vier gemeinsame Plätze für Forschungsschiffe und Shuttles sowie drei Plätze für eigene Kampfschiffe.

| Bauauftrag | Kosten | Wo? |
|---|---|---|
| Jäger | 2 Metall + 3 Geld | Heimatwerft oder selbst gebaute Werft |
| Kreuzer | 3 Metall + 3 Geld | Heimatwerft oder selbst gebaute Werft |
| Zerstörer | 4 Metall + 3 Geld | Heimatwerft oder selbst gebaute Werft |
| Forschungsschiff | 2 Metall + 3 Geld | Werft oder Feldwerft |
| Außenposten | 1 Metall + 1 Geld + 1 Kultur | Eigener besiedelter Planet |
| Werft | 2 Metall + 2 Geld + 1 Kultur | Eigener Außenposten |
| Bunker | 2 Metall + 1 Geld + 1 Kultur | Eigener Außenposten |
| Infanterie | 1 Metall + 1 Geld | Werft oder Feldwerft |
| Panzer | 2 Metall + 1 Geld | Werft oder Feldwerft |
| Drohnenschwarm | 1 Metall + 2 Geld | Werft oder Feldwerft |
| Raumstation | 2 Metall + 1 Geld | Feldaktionen in einem leeren Sektor mit eigenem Schiff |

Mit dem **Kampfschiff-Symbol** neben den Spielkarten öffnest du die Einheitenübersicht eines Spielers. Sie zeigt Forschungsschiffe, Kampfschiffe, Raumstationen und alle Bodentrupps, aufgeteilt nach Typ und Einsatzort (Garnison oder an Bord).

Öffne auf einer eigenen Welt **Orbit & Aktionen**, um einen Bodentrupp in ein startbereites Kampfschiff oder Shuttle einzuladen. Ein Jäger oder Shuttle fasst einen Trupp, ein Kreuzer zwei und ein Zerstörer drei. Das Einladen kostet einen Flottenzug. Über die Feldaktionen am Ziel kannst du Einladen und Flug auch in einem Flottenzug verbinden. Bei einem Bodenangriff würfelt jeder Trupp an Bord einmal.

Bewohnbare Welten starten mit zwei Bauplätzen, Erzplaneten und Gasriesen mit einem. Jede abgeschlossene Terraforming-Stufe schaltet einen weiteren Platz frei, bis alle drei verfügbar sind. Heimatwelten haben drei und Raumhabitate zwei freigeschaltete Bauplätze. Baue einen Außenposten, eine Werft, einen Bunker oder ein Produktionsgebäude auf einem freien Platz. Produktionsgebäude kosten je zwei Metall, ein Geld und eine Kultur. Heimatwelten geben der Bank, Gasriesen dem Kraftwerk, Erzplaneten der Raffinerie und bewohnbare Welten der Universität je einen zusätzlichen Ertrag. Der Rundenertrag in der Spielerleiste berücksichtigt diese Gebäude und Blockaden.

Die **Feldwerft** ist eine Technologiekarte für einen eigenen Außenposten. Sie dient dem Bau von Forschungsschiffen und Bodentruppen. Das erste Bombardement legt die Produktion lahm. Das zweite beschädigt ein Gebäude oder setzt Terraforming zurück. Sind keine solchen Ziele vorhanden, kann ein Zerstörer die Oberfläche verwüsten. Solange die Produktion lahmgelegt ist, kann ein Zerstörer den beschädigten Planeten mit einem dritten Angriff dauerhaft zerstören. In den Planetentrümmern kannst du eine Raumstation errichten.

Über **Spielkarten → Installieren** wählst du das Ziel für eine Technologie aus deiner Hand. Die Installation kostet einen Zug und die aufgedruckten Ressourcen. Danach liegt die Karte am Ziel und gibt einen Platz in der Hand frei. Gasraffinerien gehören auf eigene Gasriesen, Feldwerften auf eigene Außenposten und Orbitalbastionen auf eigene Planeten oder Raumstationen. Dieselbe Technologie kann auf mehreren Zielen installiert sein.

**Raumstationen** sperren ihren Sektor für fremde Forschungsschiffe. Sie zählen im Orbitalkampf als Verteidiger und fangen den ersten Treffer ab. Eigene Kreuzer erhalten dort +1 auf ihren Würfel, und der Ausbau auf Stufe 2 stärkt den höchsten Verteidigungswurf. Jäger kontern Zerstörer, Zerstörer kontern Kreuzer und Kreuzer kontern Jäger.

Wer die **Galaktische Zentralstation** mit einem Kampfschiff sichert, kann ihre Flotte pro Runde für zwei Geld übernehmen. Zum Rundenwechsel wird die Stationsflotte neutral und bleibt an ihren Positionen.

## Terraforming, Imperator und Sieg

Baue auf einer besiedelten Welt einen Außenposten, um mit dem Terraforming zu beginnen. Bewohnbare Welten brauchen eine Stufe. Erzplaneten und Gasriesen brauchen zwei. Jede Stufe kostet eine Energie und ein Metall. Die letzte Stufe kostet zusätzlich zwei Kultur und macht die Welt zur Kolonie. Am Rundenende liefern Außenposten automatisch eine und fertige Kolonien zwei Einheiten ihrer Ressource. Für die manuelle Förderung auf Gasriesen und Zwergzivilisationen brauchst du ein Forschungsschiff oder ein Shuttle im Orbit. Kampfschiffe im feindlichen Orbit unterbrechen den Ertrag und pausieren laufende Arbeiten. Eroberte Welten behalten ihren Fortschritt. Die Startheimat ist geschützt.

- Der freie Thron wird am Rundenende vergeben. Wer mindestens vier vollständig terraformierte Welten hat, kann gekrönt werden. Bei mehreren Kandidaten entscheidet die Anzahl terraformierter Welten und bei Gleichstand die Zugreihenfolge der nächsten Runde.
- Der Imperator erhält pro Runde eine zusätzliche Energie und bei Angriffen einen zusätzlichen Stärkepunkt.
- Der Imperator hat nach der Krönung drei Runden Zeit. Er gewinnt am Rundenende mit mindestens fünf vollständig terraformierten Welten ohne Blockade.
- Sinkt sein Besitz auf höchstens drei vollständig terraformierte Welten, verliert er den Titel sofort. Nach Ablauf der Amtsfrist kann er erst wieder gekrönt werden, wenn er eine weitere terraformierte Welt hinzugewinnt.

Vollständig terraformierte Planeten gleichen sich der Heimatwelt ihres Volks an. Alle Völker können mit einem Forschungsschiff in einem geeigneten freien Raumsektor ein Raumhabitat gründen. Die Gründung kostet einen Flottenzug, zwei Energie, zwei Metall und eine Kultur. Astari zahlen für ihr erstes Habitat nur eine Energie und für jedes weitere zusätzlich ein Metall. Habitate liefern Kultur und zählen nach zwei Ausbaustufen als Kolonien. Astari können mit ihrem Forschungsschiff einmal pro Runde auf bewohnbaren Welten ohne Außenposten zwei Kultur und auf Erzplaneten ohne Außenposten zwei Metall direkt aus dem Orbit fördern.

**Simulation** lässt Bots dieselben Regeln spielen. Im Modus **Alle Völker gegeneinander** umfasst jeder Durchlauf 56 Partien. Jede der 28 Paarungen tritt mit vertauschten Startplätzen und demselben Startwert und Bot-Verhalten zweimal an. Die Auswertung zeigt Siege pro Volk, Startposition, Bot-Strategie und direktem Duell. Der Kurztest erlaubt eine frei wählbare Serienlänge aus den angebotenen Partiezahlen.

Vor Einführung des Verbrauchs von Forschungsschiffen bei der Besiedlung wurden mit den Startwerten 30973, 84217 und 117069 je sechs Durchläufe bis Runde 40 simuliert. Die Startplätze wurden getauscht und die Bot-Strategien variiert. Über insgesamt 1.008 Partien und 252 Einsätze pro Volk lagen die Siegquoten zwischen 44,4 % und 54,4 %. 25 Partien endeten am Rundenlimit. Der Info-Button auf jeder Spielerkarte und in der Simulationsauswertung zeigt beide Fähigkeiten.

## Illustrationen

Die Illustrationen wurden mit der integrierten Imagegen-Funktion erstellt.

- [Planeten](assets/planets.png) zeigt sechs freigestellte Welten in einem Raster. Der Bildauftrag kombinierte Retro-Science-Fiction-Reiseposter mit sechs Motiven, von einer orangefarbenen Wüstenwelt bis zu einem dunklen Vulkanplaneten.
- [Sternenhintergrund](assets/space.png) zeigt einen dunkelblauen Sternenhimmel mit Nebeln und Asteroiden am Rand. Die Bildmitte bleibt für die Planeten frei.
- [Heimbasis](assets/base.png) zeigt eine futuristische Mondbasis mit beleuchteter Glaskuppel am rechten Rand. Die Oberfläche färbt sie je nach Spielerfarbe ein.
- [Spielkartenmotive](assets/card-illustrations.jpg) enthält die Illustrationen für alle Start-, Manöver- und Technologiekarten in einem gemeinsamen Raster.
- [Völker](assets/alienrassen.png) zeigt acht eigenständige Porträts im Raster, darunter humanoide Schildkröten, Steinwesen und Lichtscheinwesen.
- [Sektoren](assets/sector-illustrations.png) zeigt neun freigestellte Sternkartenmotive im 3×3-Raster.

<details>
<summary>ImageGen-Prompt für die Sternkartenmotive</summary>

```text
Create one original game asset: a square 3 by 3 texture atlas of nine distinct transparent-background environment illustrations for an Angular space exploration board game. Exactly three equal columns and three equal rows with cell boundaries at one third and two thirds. Every illustration is centered precisely within its own cell, fills about 78% of the cell width/height, and has generous clear transparent padding on ALL sides. Real alpha outside the isolated illustrations, including throughout gaps between cells. No visible grid lines, no text, no labels, no border, no UI, no hexagon shapes, no full backgrounds or surrounding stars. Match intricately painted vintage sci-fi tabletop planet sprites: atmospheric shadow and tactile detail, a distinct illuminated silhouette, strong simple framing, dark ocean-blue shadows and varied luminous accent colors. These must be extremely legible as tiny silhouettes at 45 pixels against a dark navy board. Row 1 left to right: (1) enormous galactic capital station, spectacular radially symmetrical golden illuminated torus with central tapered ivory spire and four spoked docking rings tilted in perspective, significantly more majestic than #6; (2) brilliantly glowing ice blue-white compact pulsar star with narrow opposing electric cyan beams along a diagonal; (3) recognizable isolated dramatic swirling teal and magenta nebula cloud with irregular nebulous edges and rich luminous highlights. Row 2 left to right: (4) mysterious ancient alien ruins, floating weathered dark-violet stone monoliths with orange illuminated seams and fragments, no crystal; (5) small complete round rocky blue-purple dwarf planet with vivid lilac-lit cities on the night side and a thin blue atmosphere; (6) angular practical silver and navy defensive space station with rectangular solar wings, cool blue-white navigation lights. Row 3 left to right: (7) elegant green-turquoise glass cylinder space habitat with illuminated vegetation, silver framing and a rotating silver band; (8) an isolated group of three recognizable textured burnt-orange and grey metallic asteroids with smaller fragments nearby; (9) striking violet and cyan glowing circular portal with a bright swirling interior and an aged metallic segmented ring viewed at a slight tilt. All nine subjects use cohesive painting and consistent displayed size.
```

</details>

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
