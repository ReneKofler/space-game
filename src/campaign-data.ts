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
  scout: { icon: 'arrow', name: 'Pilotenausbildung', text: 'Start mit der Manöverkarte Manövertriebwerk', card: 'reserve' },
  envoy: { icon: 'orbit', name: 'Handelskontakte', text: 'Start mit der Manöverkarte Marktprämie', card: 'pact' },
  engineers: { icon: 'plus', name: 'Ingenieurteam', text: 'Der erste Außenposten kostet 1 Metall weniger' },
  security: { icon: 'flag', name: 'Heimatgarde', text: 'Eine zusätzliche Bodeneinheit auf dem Heimatplaneten' }
} as const;
export type StartCard = keyof typeof starts;

export const cards = {
  reserve: { name: 'Manövertriebwerk', text: 'Gib deinem Flottenkonto einen verbrauchten Flottenzug zurück.', kind: 'order', exchange:'energy' },
  pact: { name: 'Marktprämie', text: 'Bringt sofort 1 Geld, ohne einen Zug zu kosten.', kind: 'order', exchange:'metal' },
  evacuate: { name: 'Landungsbefehl', text: '+1 Stärke für einen Bodenangriff. Wähle die Angriffsaktion mit Landungsbefehl.', kind: 'order', exchange:'culture' },
  refinery: { name: 'Gasraffinerie', text: '+1 Energie bei der Förderung aus dem Orbit oder beim Rundenertrag eines Außenpostens oder einer Kolonie.', target: 'Eigener Gasplanet',
    kind: 'tech', science:'Physik · Energie', metal: 2, money: 1, exchange:'energy' },
  yard: { name: 'Feldwerft', text: 'Baut auf dieser Welt Forschungsschiffe und Bodeneinheiten.', target: 'Eigener Außenposten außerhalb deiner Heimat',
    kind: 'tech', science:'Ingenieurwesen · Metall', metal: 2, money: 2, exchange:'metal' },
  bastion: { name: 'Orbitalbastion', text: '+1 auf den höchsten Verteidigungswürfel im Orbit (max. 6).', target: 'Eigener Planet, eigenes Raumhabitat oder eigene Raumstation',
    kind: 'tech', science:'Gesellschaft · Kultur', metal: 2, money: 2, exchange:'culture' }
} as const;
export type Card = keyof typeof cards;
export const cardIds = Object.keys(cards) as Card[];
export const cardCopiesPerType = 2;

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
