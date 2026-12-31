# Orbita

Orbita ist ein Weltraum-Brettspiel für zwei oder drei Spieler. Auf der Startseite wählt ihr pro Platz ein Volk und Mensch oder Bot. Platz 3 ist standardmäßig inaktiv. Eine Steuerung für Platz 3 aktiviert die Dreierpartie. Jede Heimat startet mit zwei Forschungsschiffen, vier Energie, vier Metall, zwei Kultur und vier Geld.

Die bebilderten **Spielregeln** im Hauptmenü führen vom ersten Flug bis zur Krönung und enthalten die Baukosten und Kampfregeln zum Nachschlagen. Neben dem Titel kannst du sie als PDF exportieren.

Unter **Startregeln** kannst du Völkerfähigkeiten deaktivieren, jeder Seite zusätzliches Militär oder doppelte Vorräte geben, die Karte aufdecken und den Startimperator wählen. Aufgedeckte Sektoren zählen erst nach dem ersten Besuch als erkundet. Der Starttitel gilt die ersten drei Runden. Ab vier Kolonien greifen die normalen Bedingungen für den Titelverlust.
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

Das Duell hat 37 Sektoren mit gegenüberliegenden Heimaten. Zu dritt liegen die Heimaten an den Spitzen eines Dreiecks mit 49 Sektoren. Die Galaktische Zentralstation ist in beiden Modi in der Mitte sichtbar. Außerhalb der Heimaten bleiben Planeten bis zur Erkundung verborgen. Je Heimat gibt es drei nahe Planeten, ein Asteroidenfeld und ein Portal. Im Duell gibt es einen zentralen Gasplaneten, zu dritt sind drei symmetrisch um die Mitte verteilt. Beim Anflug auf ein Portal wählt man zu dritt einen der beiden anderen Ausgänge. Im Duell ist der einzige Ausgang vorgegeben. Bei einem feindlichen Orbit muss zuerst der Angriff festgelegt werden. Der Sprung kostet nichts zusätzlich zum Anflug. Nur der gewählte Ausgang wird neu aufgedeckt.

Wer einen Entdeckungssektor zuerst erreicht, birgt einmalig 2 Energie, 2 Metall, 2 Kultur, ein Forschungsschiff oder einen Jäger. Geborgene Schiffe liegen im Fundsektor und sind ab der nächsten Runde einsatzbereit. Am Jägerlimit bringt ein Jägerfund 2 Metall. Für die Gründung von Kolonien braucht ihr Forschungsschiffe.

Auf einem freien Zwergplaneten kannst du wie bei einer gewöhnlichen Landung eine Siedlung gründen. Das Forschungsschiff wird verbraucht. Solange der Orbit frei und die Produktion intakt ist, erhält der Besitzer am Rundenende zwei Kultur. Im Orbit eines unbesiedelten Zwergplaneten kannst du zwei Kultur fördern. Zwergplanetensiedlungen zählen separat von terraformierten Kolonien.

Ziehe am Desktop das Schiffssymbol auf ein markiertes Zielfeld. Auf dem Handy wischst du vom Schiffssymbol zum Ziel. Ein Klick oder Tipp aufs Feld öffnet die Feldaktionen. Flüge kosten eine Energie und Landungen zwei. Kampfschiffe vertreiben feindliche Forschungsschiffe nach dem Sichern des Orbits auf Nachbarfelder. Die Kartenlegende steht im Regelheft. Jäger, Kreuzer und Zerstörer haben Kampfstärke 2, 3 und 4. Infanterie, Drohnenschwarm und Panzer haben ebenfalls Stärke 2, 3 und 4. Der Angreifer ordnet Einheiten zu Duellen zu. Ein Konter gibt +3 Stärke. Die schwächere Einheit fällt aus. Gleichstände und Einheiten ohne Gegner verursachen keine Verluste. Bei der Zielwahl kann der Angreifer einen Störsender im Orbit oder einen Landungsbefehl am Boden einsetzen. Im Orbit kontern Jäger Zerstörer, Zerstörer Kreuzer und Kreuzer Jäger. Am Boden kontern Infanterie Drohnenschwärme, Drohnenschwärme Panzer und Panzer Infanterie.

Beide Seiten wählen verdeckt einen Befehl. Vorstoß schlägt Präzision, Präzision schlägt Deckung, Deckung schlägt Vorstoß. Der Gewinner erhält +4 Stärke in jedem Duell. Bei gleichem Befehl erhält die Verteidigung +1 Stärke in jedem Duell. Im Ergebnis werden beide Befehle zusammen mit den Zielpaaren aufgedeckt.

Beim ersten Besuch in einem Sektor, beim ersten Außenposten und bei der ersten Eroberung könnt ihr eine Karte wählen. Unter **Volk** kostet Forschung normalerweise zwei Kultur und bietet drei Technologien zur Wahl. Dort könnt ihr Gesetze in drei Stufen ausbauen. Jede Stufe bringt dauerhaft eine zusätzliche Ressource pro Runde. Energiegesetz und Industrieförderung kosten nacheinander 3, 5 und 7 Kultur, das Bildungsprogramm 4, 6 und 8 Kultur. Beim Ziehen könnt ihr eine Karte ersetzen. Das Handkartenlimit von sieben gilt am Zugende. Das Ressourcensymbol oben rechts auf einer Handkarte tauscht sie gegen eine Ressource ein.

Neue Partien beginnen mit 80 Karten aus 20 unterschiedlichen Technologien und Manövern, je vier Exemplare. Ältere Spielstände erhalten die fehlenden Karten beim Laden. Forschung bietet bis zu drei Technologien aus Zieh- und Ablagestapel zur Wahl.

In der Kartenauswahl kannst du eine Karte auf die Hand nehmen, über ihr Ressourcensymbol sofort eintauschen oder sie bei erfüllten Voraussetzungen direkt einsetzen. Eine direkte Installation kostet die üblichen Ressourcen und gehört noch zum laufenden Zug. Wenn du das Handkartenlimit überschreitest, kannst du in der Übersicht reguläre Effekte oder den Ressourcentausch verwenden.

Mit zwei fertigen Kolonien kannst du unter **Volk → Gesetze und Forschung** die Flottenakademie für zwölf Kultur erforschen. Einmal pro Runde darf ein Kampfschiff oder eine Armee mit Trupps an Bord ein benachbartes, aufgedecktes Ziel mit freiem Orbit anfliegen und im selben Zug am Boden angreifen. Die Aktion kostet drei Energie und die üblichen Flottenzüge für den Anflug.

Ihr führt abwechselnd je eine Aktion aus. Jedes Forschungsschiff bringt zwei Flottenzüge pro Runde, jedes Kampfschiff je einen. Alle Schiffe verwenden dasselbe Flottenkonto. Ein einzelnes einsatzbereites Schiff kann bei genug Energie sämtliche Züge darauf nutzen. Unter **Volk** kannst du für zwei Kultur einen zusätzlichen Zug fürs gemeinsame Flottenkonto kaufen. Der Kauf ist eine freie Aktion und gilt für die aktuelle Runde. Fliegen, landen, bombardieren, Bodentruppen einsetzen und Asteroiden abbauen verbrauchen jeweils einen Flottenzug. Wer einen freien Planeten besiedelt oder eine Gasstation errichtet, verbraucht dabei das Forschungsschiff. Ersatz baut ihr in einer Werft. Wenn alle Spieler passen, wird der Ertrag ausgezahlt und die Flottenzüge werden aufgefüllt.

## Planeten und Flotten

1. **Ressourcen sammeln.** Die Grundversorgung liefert pro Runde zwei Energie sowie je ein Metall, eine Kultur und ein Geld. Ein Asteroidenfeld bringt beim Abbau einmalig drei Metall. Zurückbleibende Trümmer senken bei Angriffen auf dieses Feld die Stärke jeder angreifenden Einheit um eins, bis mindestens 1. Öffne den **Galaktischen Markt** über deine Ressourcenanzeige. Der Kaufpreis beginnt bei zwei Geld und der Verkauf bei einem Geld. Nach je zwei Nettokäufen oder -verkäufen bewegt sich der Kaufpreis der betroffenen Ressource um eins. Beim Umkehren eines Handels in derselben Runde gilt der Preis des letzten offenen Gegenhandels als Grenze. Der Rückverkauf bringt höchstens den gezahlten Betrag und der Rückkauf kostet mindestens den erhaltenen Betrag.
2. **Werft finden oder bauen.** Deine Heimat startet mit einer Orbitalwerft. Über einem eigenen Außenposten kannst du unter **Orbit & Aktionen** eine weitere Orbitalwerft bauen. Sie erscheint in der Gebäudeansicht unter **Infrastruktur**, ohne einen Bauplatz zu belegen. Die Karte **Orbitalwerft** baut sie kostenlos.
3. **Auftrag wählen.** Öffne den Reiter **Einheiten** und wähle ein Forschungsschiff, einen Jäger, einen Kreuzer oder einen Zerstörer. Dort kannst du auch Trupps rekrutieren, einladen und absetzen. Der Bau verbraucht einen Zug. Das neue Schiff kann ab der nächsten Runde fliegen. Pro Spieler gelten die Limits von vier Jägern, drei Kreuzern und einem Zerstörer. Forschungsschiffe haben kein Einheitenlimit. Die vier Infanterietrupps, drei Drohnenschwärme und zwei Panzer werden jeweils über alle Garnisonen und Schiffe hinweg gezählt.

| Bauauftrag | Kosten | Wo? |
|---|---|---|
| Jäger | 2 Metall + 3 Geld | Eigene Orbitalwerft |
| Kreuzer | 3 Metall + 3 Geld | Eigene Orbitalwerft |
| Zerstörer | 4 Metall + 3 Geld | Eigene Orbitalwerft |
| Forschungsschiff | 2 Metall + 3 Geld | Eigene Orbitalwerft |
| Außenposten | 1 Metall + 1 Geld + 1 Kultur | Bei der Landung enthalten, Wiederaufbau auf eigenem Planeten |
| Orbitalwerft | 2 Metall + 2 Geld + 1 Kultur | Orbit eines eigenen Außenpostens |
| Bunker | 2 Metall + 1 Geld + 1 Kultur | Eigener Außenposten |
| Infanterie | 1 Metall + 1 Geld | Eigene Orbitalwerft |
| Panzer | 2 Metall + 1 Geld | Eigene Orbitalwerft |
| Drohnenschwarm | 1 Metall + 2 Geld | Eigene Orbitalwerft |
| Raumstation | 2 Metall + 1 Geld | Feldaktionen in einem leeren Sektor mit eigenem Schiff |

Öffne auf einer eigenen Welt **Einheiten → Truppentransfer**, um Bodentrupps zwischen Garnison und einsatzbereiten Kampfschiffen zu verteilen. Du kannst mehrere Schiffe vorbereiten und alle Änderungen mit einer Aktion bestätigen. Der Transfer kostet weder Energie noch Flottenzüge. Ein Jäger fasst einen Trupp, ein Kreuzer zwei und ein Zerstörer drei.

Mit **Einheiten → Schiffe zusammenführen** organisierst du mindestens zwei einsatzbereite Kampfschiffe im selben Sektor als Armee. Ziehe oder wische das Armee-Symbol zum Zielfeld. Der Flug kostet normalerweise eine Energie und je zwei Schiffe einen Flottenzug, aufgerundet. Beim Bodenangriff gilt derselbe Rabatt für die beteiligten Transporter. Eingeschiffte Trupps erhöhen die Kosten nicht. Unter **Einheiten** kannst du den Verband im eigenen Zug auflösen.

Kolonisierbare Planeten starten mit zwei Plätzen. Auf Terraforming-Stufe 1, 2 und 3 sind insgesamt drei, vier und fünf Plätze verfügbar. Heimatplaneten haben insgesamt vier Plätze und Raumhabitate drei. Der erste Platz ist für das Hauptquartier oder den Außenposten reserviert. Frei bebaubare Plätze beginnen bei Bauplatz 1. Bauplatz 1 kostet den Grundpreis, jeder weitere kostet eine Kultur mehr als der vorherige. Kernkraftwerke bekommen auf Gasplaneten eine zusätzliche Energie, Metallraffinerien auf Gesteinsplaneten ein zusätzliches Metall und Universitäten auf Gaia- und Ozeanplaneten sowie in Raumhabitaten eine zusätzliche Kultur. Das gilt auch für die entsprechenden Heimatwelten. Der Rundenertrag in der Spielerleiste berücksichtigt Gebäude, Standortboni und Blockaden.

Das erste Bombardement legt die Produktion lahm. Das zweite beschädigt ein Gebäude oder setzt Terraforming zurück. Sind keine solchen Ziele vorhanden, kann ein Zerstörer die Oberfläche verwüsten. Im Duell bleiben diese Planeten besiedelbar. Zu dritt kann ein Zerstörer bei lahmgelegter Produktion einen beschädigten Planeten mit einem weiteren Angriff vernichten. In seinen Trümmern kannst du eine Raumstation errichten.

Jede Spielkarte erhält beim Ziehen zufällig einen Tauscheffekt. Oben rechts zeigt sie von da an ihren festen Ertrag von 2 Energie, Metall, Kultur oder Geld beziehungsweise einem Flottenzug. Die Karten Orbitalwerft und Orbitalbastion kosten keine Ressourcen. Terraforming-Impuls schließt eine Planetenstufe sofort ab. Der Söldnervertrag bringt an einer eigenen Orbitalwerft einen einsatzbereiten Kreuzer mit Infanterie für die nächsten drei eigenen Züge. Die Gasttruppen zählen zum Einheitenlimit und verschwinden auch aus Garnisonen, sobald der Vertrag endet.

**Raumstationen** sperren ihren Sektor für feindliche Forschungsschiffe. Sie verteidigen mit Stärke 2 und werden beim ersten Treffer anstelle eines eigenen Schiffs zerstört. Eigene Kreuzer erhalten dort bei der Verteidigung +1 Stärke. Der Ausbau auf Stufe 2 kostet zwei Metall, ein Geld und eine Kultur und erhöht die Stärke der stärksten verteidigenden Einheit zusätzlich um eins. Jäger kontern Zerstörer, Zerstörer kontern Kreuzer und Kreuzer kontern Jäger.

Die **Galaktische Zentralstation** ist unzerstörbar. Sichere den Orbit und setze Bodentrupps von einem Kampfschiff ab. Eine feindliche Garnison wird im Bodenkampf besiegt. Zu Spielbeginn warten zwei Kreuzer und zwei Jäger neutral auf dem Feld. Der Besitzer übernimmt sie bei mindestens vier Geldproduktion und zahlt vier Geld aus dem Rundenertrag. Bei zu niedriger Produktion oder Verlust des Zentrums parken die Schiffe neutral an ihren aktuellen Standorten. Ein qualifizierter neuer Besitzer übernimmt die verbleibende Flotte dort. Geliehene Schiffe belegen keinen Platz im eigenen Flottenlimit.

## Terraforming, Imperator und Sieg

Mit **Landen und Außenposten gründen** besiedelst du einen freien Planeten und errichtest direkt den Außenposten. Auf Gasplaneten heißt die Aktion **Gasstation errichten**. Sie kostet normalerweise zwei Energie, je ein Metall, Geld und Kultur sowie einen Flottenzug und verbraucht das Forschungsschiff. Fehlt auf einer eigenen Welt der Außenposten, kannst du ihn separat wiedererrichten. Jeder Planet hat zufällig eine bis drei Terraforming-Stufen, unabhängig vom Planetentyp. Die Stufen kosten 2, 3 und 4 Energie sowie 1, 2 und 3 Metall. Die letzte Stufe kostet zusätzlich zwei Kultur und macht die Welt zur Kolonie. Am Rundenende liefern Planeten mit Außenposten oder fertiger Kolonie automatisch eine Einheit ihrer Planetenressource plus eine pro abgeschlossener Terraforming-Stufe. Der Bonus einer gerade fertiggestellten Stufe gilt ab dem nächsten Rundenende und erscheint im Galaktischen Markt als eigene Ertragsquelle. Für die manuelle Förderung auf Gasplaneten und Zwergzivilisationen brauchst du ein Forschungsschiff im Orbit. Kampfschiffe im feindlichen Orbit unterbrechen den Ertrag und pausieren laufende Arbeiten. Eroberte Welten behalten ihren Fortschritt. Die Startheimat ist geschützt.

- Der freie Thron wird am Rundenende vergeben. Wer mindestens vier vollständig terraformierte Welten hat, kann gekrönt werden. Bei mehreren Kandidaten entscheidet die Anzahl terraformierter Welten und bei Gleichstand die Zugreihenfolge der nächsten Runde.
- Der Imperator erhält pro Runde eine zusätzliche Energie und bei Angriffen einen zusätzlichen Stärkepunkt.
- Der Imperator hat nach der Krönung drei Runden Zeit. Er gewinnt am Rundenende mit mindestens fünf vollständig terraformierten Welten ohne Blockade und der Kontrolle über die Galaktische Zentralstation. Zu dritt gilt zwischen den beiden anderen Völkern während seiner Regentschaft Waffenruhe.
- Sinkt sein Besitz auf höchstens drei vollständig terraformierte Welten, verliert er den Titel sofort. Nach Ablauf der Amtsfrist kann er erst wieder gekrönt werden, wenn er eine weitere terraformierte Welt hinzugewinnt.

Vollständig terraformierte Planeten gleichen sich der Heimatwelt ihres Volks an. Alle Völker können in einem geeigneten freien Raumsektor ein Raumhabitat gründen. Die Gründung verbraucht ein Forschungsschiff und kostet normalerweise einen Flottenzug, zwei Energie, zwei Metall und eine Kultur. Ein gegründetes Habitat besitzt einen Außenposten und lässt sich unter **Orbit & Aktionen** ausbauen. Jede Stufe kostet eine Energie und ein Metall, die zweite zusätzlich zwei Kultur. Der Ausbau schließt bei freiem Orbit am Rundenende ab. Alle Habitate liefern automatisch je ein Geld und eine Kultur pro Runde. Nach zwei Ausbaustufen liefert ein gegründetes Habitat zwei Kultur und zählt als Kolonie.

Astari starten in einem Heimathabitat. Sie sparen bei ihren ersten beiden Habitatgründungen je ein Metall und zahlen für die erste Ausbaustufe jedes Habitats nur eine Energie. Ihre Kulturkosten für Habitatgründungen steigen von eins auf zwei, drei und maximal vier. Astari fördern mit einem Forschungsschiff auf Gaia- und Ozeanplaneten ohne Außenposten eine Kultur und auf Gesteinsplaneten ohne Außenposten ein Metall direkt aus dem Orbit. Die erste Förderung aus dem Orbit pro Runde bringt ihnen eine Ressource zusätzlich.

**Simulation** spielt 100, 500, 1.000 oder 2.000 zufällige Partien zu zweit oder zu dritt. Startregeln, Rundenlimit und die Bot-Strategie pro Platz sind einstellbar. Der Startwert macht die Serie reproduzierbar. Die Auswertung zeigt Siege und Einsätze nach Volk, Position und Strategie, Partien am Rundenlimit, Weltraum- und Bodenschlachten nach Ausgang sowie die durchschnittlichen Vorräte am Spielende.

Der optionale Fähigkeitsvergleich verwendet bis zu 200 Partien je Fähigkeit. Jede davon wird mit gleichen Startbedingungen wiederholt, wobei nur die getestete Fähigkeit aussetzt. Angezeigt wird die Differenz der Siegquoten in Prozentpunkten. Die Wiederholungen fließen ausschließlich in den Fähigkeitsvergleich ein.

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
