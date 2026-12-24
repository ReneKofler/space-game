export const resources = ['energy', 'metal', 'culture', 'money'] as const;
export type Resource = typeof resources[number];
export type Balance = Record<Resource, number>;
export const resourceNames: Record<Resource, string> = {
  energy: 'Energie', metal: 'Metall', culture: 'Kultur', money: 'Geld'
};

export const starts = {
  battery: { icon: 'energy', name: 'Reservebatterien', text: '+2 Energie', resource: 'energy', value: 2 },
  ore: { icon: 'metal', name: 'Erzfracht', text: '+2 Metall', resource: 'metal', value: 2 },
  fund: { icon: 'money', name: 'Startkapital', text: '+3 Geld', resource: 'money', value: 3 },
  archive: { icon: 'culture', name: 'Spracharchiv', text: '+2 ausgebbare Kultur', resource: 'culture', value: 2 },
  scout: { icon: 'arrow', name: 'Pilotenausbildung', text: 'Start mit der Manöverkarte Schubreserve', card: 'reserve' },
  envoy: { icon: 'orbit', name: 'Handelskontakte', text: 'Start mit der Manöverkarte Handelsabkommen', card: 'pact' },
  engineers: { icon: 'plus', name: 'Ingenieurteam', text: 'Der erste Außenposten kostet 1 Metall weniger' },
  security: { icon: 'flag', name: 'Heimatgarde', text: 'Eine zusätzliche Bodeneinheit auf dem Heimatplaneten' }
} as const;
export type StartCard = keyof typeof starts;

export const cards = {
  reserve: { name: 'Schubreserve', text: 'Bringt sofort 2 Energie, ohne einen Zug zu kosten.', kind: 'order' },
  pact: { name: 'Handelsabkommen', text: 'Beim Handel erhalten du und ein Mitspieler je 1 Geld.', kind: 'order' },
  evacuate: { name: 'Landungsbefehl', text: '+1 Stärke für einen Bodenangriff. Wähle die Angriffsaktion mit Landungsbefehl.', kind: 'order' },
  refinery: { name: 'Gasraffinerie', text: '+1 Energie bei der Förderung auf diesem Gasriesen.', target: 'Eigener Gasriese', kind: 'tech', metal: 2, money: 1 },
  yard: { name: 'Feldwerft', text: 'Baut auf dieser Welt Erkundungsraketen und Bodeneinheiten.', target: 'Eigener Außenposten außerhalb deiner Heimat', kind: 'tech', metal: 2, money: 2 },
  bastion: { name: 'Orbitalbastion', text: '+1 Stärke bei der Verteidigung des Orbits.', target: 'Eigener Planet oder eigene Raumstation', kind: 'tech', metal: 2, money: 2 }
} as const;
export type Card = keyof typeof cards;

export const colors = ['#60b6ff', '#ff9065', '#55e4bc', '#e597ff', '#ffda67', '#ff719e'];
export const planetKinds = {
  home: { name: 'Heimatplanet', symbol: '⚑' },
  gas: { name: 'Gasriese', symbol: '≋', resource: 'energy' },
  ore: { icon: 'metal', name: 'Erzplanet', symbol: '◆', resource: 'metal' },
  habitat: { name: 'Bewohnbare Welt', symbol: '✦', resource: 'culture' },
  asteroid: { name: 'Asteroidenfeld', symbol: '⬡' },
  void: { name: 'Leerer Sektor', symbol: '·' }
} as const;
export type PlanetKind = keyof typeof planetKinds;
