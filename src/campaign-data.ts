export const resources = ['energy', 'metal', 'culture', 'money'] as const;
export type Resource = typeof resources[number];
export type Balance = Record<Resource, number>;
export const resourceNames: Record<Resource, string> = {
  energy: 'Energie', metal: 'Metall', culture: 'Kultur', money: 'Geld'
};

export const worldTypes = {
  gaia: {name:'Gaia-Planet',art:1,resource:'culture',building:'Universität'},
  ocean: {name:'Ozeanplanet',art:3,resource:'culture',building:'Universität'},
  rock: {name:'Gesteinsplanet',art:5,resource:'metal',building:'Metallraffinerie'},
  gas: {name:'Gasplanet',art:2,resource:'energy',building:'Kernkraftwerk'},
  habitat: {name:'Raumhabitat',art:-1,resource:'culture',building:'Universität'}
} as const;

export const starts = {
  battery: { icon: 'energy', name: 'Reservebatterien', text: '+2 Energie', resource: 'energy', value: 2 },
  ore: { icon: 'metal', name: 'Erzfracht', text: '+2 Metall', resource: 'metal', value: 2 },
  fund: { icon: 'money', name: 'Startkapital', text: '+3 Geld', resource: 'money', value: 3 },
  archive: { icon: 'culture', name: 'Spracharchiv', text: '+2 ausgebbare Kultur', resource: 'culture', value: 2 },
  scout: { icon: 'arrow', name: 'Pilotenausbildung', text: 'Start mit der Technologie Terraforming-Impuls', card: 'reserve' },
  envoy: { icon: 'orbit', name: 'Handelskontakte', text: 'Start mit dem Manöver Söldnervertrag', card: 'pact' },
  engineers: { icon: 'plus', name: 'Ingenieurteam', text: 'Der erste Außenposten kostet 1 Metall weniger' },
  security: { icon: 'flag', name: 'Heimatgarde', text: 'Eine zusätzliche Bodeneinheit auf dem Heimatplaneten' }
} as const;
export type StartCard = keyof typeof starts;

export const cards = {
  reserve: { name: 'Terraforming-Impuls', text: 'Schließt auf einem eigenen Planeten sofort eine Terraforming-Stufe ohne Ressourcenkosten ab.', target: 'Eigener, nicht blockierter Planet mit Außenposten',
    kind: 'tech', science:'Physik · Energie' },
  pact: { name: 'Söldnervertrag', text: 'Heuert einen einsatzbereiten Kreuzer mit einem Infanterietrupp für deine nächsten drei Züge an.', target: 'Eigene, nicht blockierte Orbitalwerft', kind: 'order' },
  evacuate: { name: 'Landungsbefehl', text: 'Die stärkste angreifende Bodeneinheit erhält +1 Stärke. Bei der Zielwahl einsetzbar.', kind: 'order' },
  refinery: { name: 'Gasraffinerie', text: '+1 Energie bei der Förderung aus dem Orbit oder beim Rundenertrag eines Außenpostens oder einer Kolonie.', target: 'Eigener Gasplanet',
    kind: 'tech', science:'Physik · Energie' },
  yard: { name: 'Orbitalwerft', text: 'Errichtet kostenlos eine Orbitalwerft für Schiffbau und Rekrutierung. Belegt keinen Bauplatz.', target: 'Eigener Außenposten ohne Orbitalwerft',
    kind: 'tech', science:'Ingenieurwesen · Metall' },
  bastion: { name: 'Orbitalbastion', text: 'Kostenlose Installation. Die stärkste verteidigende Einheit im Orbit erhält +1 Stärke.', target: 'Eigener Planet, eigenes Raumhabitat oder eigene Raumstation',
    kind: 'tech', science:'Gesellschaft · Kultur' },
  probe: { name:'Sektorsonde', text:'Deckt bis zu drei zufällige unbekannte Nachbarfelder auf. Ihre Erkundungsbelohnungen gibt es beim ersten Besuch.',
    target:'Sektor mit eigenem Schiff und unbekanntem Nachbarfeld', kind:'tech', science:'Physik · Energie' },
  repair: { name:'Feldreparatur', text:'Stellt das zuletzt zerstörte Produktionsgebäude kostenlos wieder her.',
    target:'Eigener Standort mit beschädigtem Produktionsgebäude, freiem Orbit und Bauplatz', kind:'tech', science:'Ingenieurwesen · Metall' },
  jammer: { name:'Störsender', text:'Beim eigenen Orbitangriff verliert die stärkste verteidigende Einheit 2 Stärke, bis mindestens 1. Vorbereitbar oder direkt bei der Zielwahl einsetzbar.',
    target:'Eigene Heimatbasis', kind:'order' },
  industry: { name:'Industrieauftrag', text:'Verdoppelt beim nächsten Rundenende den Ertrag aller Produktionsgebäude an diesem Standort, wenn er produzieren kann.',
    target:'Eigener Standort mit mindestens einem Produktionsgebäude', kind:'tech', science:'Ingenieurwesen · Metall' },
  shield: { name:'Schutzkuppel', text:'Fängt das nächste Bombardement auf dieser Welt vollständig ab und wird dabei verbraucht.',
    target:'Eigener Planet oder eigenes Raumhabitat außerhalb der Heimatbasis', kind:'tech', science:'Physik · Energie' },
  depot: { name:'Versorgungsdepot', text:'Der Außenposten liefert am Rundenende eine zusätzliche Einheit der Standortressource.',
    target:'Eigener Standort mit Außenposten', kind:'tech', science:'Ingenieurwesen · Metall' },
  observatory: { name:'Signalobservatorium', text:'Die Raumstation erzeugt am Rundenende 1 Kultur.',
    target:'Eigene Raumstation', kind:'tech', science:'Gesellschaft · Kultur' },
  salvage: { name:'Bergungsteam', text:'Bergt einmalig 2 Metall aus den Resten eines abgebauten Asteroidenfelds. Die Trümmer bleiben liegen.',
    target:'Asteroidentrümmer mit eigenem Schiff', kind:'order' },
  retreat: { name:'Notfallsprung', text:'Bringt ein eigenes Forschungsschiff sofort zur Heimatbasis zurück. Der Sprung kostet weder Energie noch einen Flottenzug.',
    target:'Sektor außerhalb der eigenen Heimat mit einem eigenen Forschungsschiff', kind:'order' },
  hospital: { name:'Feldlazarett', text:'Verhindert bei der Bodenverteidigung einmalig den Verlust eines eigenen Trupps. Kann zusammen mit einem Bunker wirken.',
    target:'Eigener Planet oder eigenes Raumhabitat mit Garnison', kind:'tech', science:'Gesellschaft · Kultur' },
  pioneers: { name:'Pionierlandung', text:'Besiedelt einen freien Planeten mit Außenposten ohne Ressourcenkosten oder Flottenzug. Verbraucht ein Forschungsschiff.',
    target:'Freier, unbesiedelter Planet mit eigenem Forschungsschiff. Für Völker, die auf Planeten landen können.', kind:'order' },
  tradeRoute: { name:'Handelskorridor', text:'Bei den nächsten drei Einkäufen im Galaktischen Markt zahlst du je 1 Geld. Regeln für Rückkäufe bleiben gültig.',
    target:'Eigene Heimatbasis', kind:'order' },
  stationModule: { name:'Stationsmodul', text:'Baut eine eigene Raumstation kostenlos auf Stufe 2 aus.',
    target:'Eigene Raumstation der Stufe 1', kind:'tech', science:'Ingenieurwesen · Metall' },
  veterans: { name:'Veteranenkader', text:'Wandelt einen regulären Infanterietrupp der Garnison kostenlos in einen Panzertrupp um. Das Panzerlimit gilt.',
    target:'Eigene Garnison mit regulärer Infanterie', kind:'order' },
  convoy: { name:'Blockadekonvoi', text:'Liefert am nächsten Rundenende den Ertrag des Außenpostens samt Terraformingbonus trotz Blockade. Bombardierte Produktion bleibt stillgelegt.',
    target:'Eigener blockierter Außenposten mit intakter Produktion', kind:'order' }
} as const;
export type Card = keyof typeof cards;
export const cardIds = (Object.keys(cards) as Card[]).filter(card => card !== 'refinery');
export const cardCopiesPerType = 4;
export const cardExchangeResources = [...resources,'fleetMove'] as const;
export type CardExchange = typeof cardExchangeResources[number];
export const cardExchangeAmount = 2;
export function cardExchangeLabel(exchange: CardExchange) {
  return exchange === 'fleetMove' ? '+1 Flottenzug' : '+' + cardExchangeAmount + ' ' + resourceNames[exchange];
}

export const colors = ['#60b6ff', '#ff9065', '#55e4bc', '#e597ff', '#ffda67', '#ff719e'];
export const planetKinds = {
  home: { name: 'Heimatbasis', symbol: '⚑' },
  gas: { name: worldTypes.gas.name, symbol: '≋', resource:worldTypes.gas.resource },
  ore: { icon: 'metal', name: worldTypes.rock.name, symbol: '◆', resource:worldTypes.rock.resource },
  habitat: { name: worldTypes.gaia.name, symbol: '✦', resource:worldTypes.gaia.resource },
  asteroid: { name: 'Asteroidenfeld', symbol: '⬡' },
  void: { name: 'Leerer Sektor', symbol: '·' }
} as const;
export type PlanetKind = keyof typeof planetKinds;
