export const resources = ['energy', 'metal', 'culture', 'money'] as const;
export type Resource = typeof resources[number];
export type Balance = Record<Resource, number>;
export const resourceNames: Record<Resource, string> = {
  energy: 'Energie', metal: 'Metall', culture: 'Kultur', money: 'Geld'
};

export const faces = ['thrust', 'scan', 'yield', 'shield', 'aim', 'radio'] as const;
export type Face = typeof faces[number];
export const faceInfo: Record<Face, { symbol: string; name: string; help: string }> = {
  thrust: { symbol: '↟', name: 'Schub', help: 'Der Flug oder die Landung kostet 1 Energie weniger, mindestens 1.' },
  scan: { symbol: '◎', name: 'Scanner', help: 'Deckt ein angrenzendes Feld auf.' },
  yield: { symbol: '+', name: 'Förderung', help: 'Erhöht den Ertrag dieser Aktion um 1.' },
  shield: { symbol: '⬟', name: 'Schild', help: 'Schützt die Bodeneinheit bei einem gescheiterten Angriff.' },
  aim: { symbol: '⊕', name: 'Zielerfassung', help: 'Erhöht die Angriffsstärke um 1.' },
  radio: { symbol: '⌁', name: 'Funk', help: 'Holt eine benachbarte, startbereite Rakete kostenlos auf das eigene Zielfeld.' }
};

export const starts = {
  battery: { name: 'Reservebatterien', text: '+2 Energie', resource: 'energy', value: 2 },
  ore: { name: 'Erzfracht', text: '+2 Metall', resource: 'metal', value: 2 },
  fund: { name: 'Startkapital', text: '+3 Geld', resource: 'money', value: 3 },
  archive: { name: 'Spracharchiv', text: '+2 ausgebbare Kultur', resource: 'culture', value: 2 },
  scout: { name: 'Pilotenausbildung', text: 'Start mit der Manöverkarte Schubreserve', card: 'reserve' },
  envoy: { name: 'Handelskontakte', text: 'Start mit der Manöverkarte Handelsabkommen', card: 'pact' },
  engineers: { name: 'Ingenieurteam', text: 'Der erste Außenposten kostet 1 Metall weniger' },
  security: { name: 'Heimatgarde', text: 'Eine zusätzliche Bodeneinheit auf dem Heimatplaneten' }
} as const;
export type StartCard = keyof typeof starts;

export const cards = {
  reserve: { name: 'Schubreserve', text: 'Dreht nach dem Wurf einen deiner Würfel auf Schub.', kind: 'order' },
  pact: { name: 'Handelsabkommen', text: 'Beim Handel erhalten du und ein Mitspieler je 1 Geld.', kind: 'order' },
  evacuate: { name: 'Notlandesystem', text: 'Bei einem gescheiterten Bodenangriff bleibt die Bodeneinheit an Bord.', kind: 'order' },
  refinery: { name: 'Gasraffinerie', text: '+1 Energie bei der Förderung auf diesem Gasriesen.', kind: 'tech', metal: 2, money: 1 },
  yard: { name: 'Feldwerft', text: 'Baut auf dieser Welt Erkundungsraketen und Bodeneinheiten.', kind: 'tech', metal: 2, money: 2 },
  bastion: { name: 'Orbitalbastion', text: '+1 Stärke bei der Verteidigung des Orbits.', kind: 'tech', metal: 2, money: 2 }
} as const;
export type Card = keyof typeof cards;

export const colors = ['#60b6ff', '#ff9065', '#55e4bc', '#e597ff', '#ffda67', '#ff719e'];
export const planetKinds = {
  home: { name: 'Heimatplanet', symbol: '⚑' },
  gas: { name: 'Gasriese', symbol: '≋', resource: 'energy' },
  ore: { name: 'Erzplanet', symbol: '◆', resource: 'metal' },
  habitat: { name: 'Bewohnbare Welt', symbol: '✦', resource: 'culture' },
  void: { name: 'Leerer Sektor', symbol: '·' }
} as const;
export type PlanetKind = keyof typeof planetKinds;
