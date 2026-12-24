import { cards, starts, planetKinds, resourceNames, resources } from './campaign-data.ts';
import type { Balance, Card, PlanetKind, Resource, StartCard } from './campaign-data.ts';

export const strategies = ['balanced', 'industry', 'aggressive'] as const;
export type Strategy = typeof strategies[number];
export type Pilot = 'human' | Strategy;
export type Seat = { name: string; pilot: Pilot };
export const troopKinds = ['infantry','tank','swarm'] as const;
export type TroopKind = typeof troopKinds[number];
type Specialist = Exclude<TroopKind, 'infantry'>;
export const troopNames: Record<TroopKind, string> = { infantry:'Infanterie', tank:'Panzer', swarm:'Drohnenschwarm' };
export const unitMoves = { rocket: 2, ship: 1 } as const;
export type Unit = { id: number; owner: number; at: number; kind: keyof typeof unitMoves; moves: number; cargo: boolean; troop?: Specialist };
export const productionBuildings = {
  bank: { name:'Bank', resource:'money', metal:2, money:1, culture:1 },
  plant: { name:'Kernkraftwerk', resource:'energy', metal:2, money:1, culture:1 },
  refinery: { name:'Metallraffinerie', resource:'metal', metal:2, money:1, culture:1 },
  university: { name:'Universität', resource:'culture', metal:2, money:1, culture:1 }
} as const;
export type ProductionBuilding = keyof typeof productionBuildings;
export const productionKinds = Object.keys(productionBuildings) as ProductionBuilding[];
export type Tile = {
  id: number; q: number; r: number; kind: PlanetKind; name: string; art: number;
  revealed: boolean; visited: boolean; owner: number | null; home: number | null;
  troops: number; outpost: boolean; tech: Card[];
  terraforming: number; terraformPending: boolean; wormholeTo?: number;
  specialists?: Partial<Record<Specialist, number>>; shipyard?: true; bunker?: true; stationOwner?: number;
  production?: ProductionBuilding[];
};
export type Player = Seat & {
  home: number; balance: Balance;
  startCards: StartCard[]; engineerUsed: boolean; hand: Card[];
  harvested: number[]; passed?: true; timedOutWorlds?: number[]; conquestRewarded?: boolean;
};

export type Action =
  | { kind: 'fly'; unit: number; to: number; carry: boolean; viaWormhole?: true; troop?: Specialist }
  | { kind: 'land' | 'unload'; unit: number }
  | { kind: 'invade'; unit: number; order?: true }
  | { kind: 'harvest' | 'outpost' | 'terraform' | 'rocket' | 'ship' | 'shipyard' | 'bunker' | 'station'; tile: number }
  | { kind: 'mine'; tile: number; unit: number }
  | { kind: 'buildProduction'; tile: number; building: ProductionBuilding }
  | { kind: 'troop'; tile: number; troop?: Specialist }
  | { kind: 'bombard'; unit: number; target: 'terraform' | 'outpost' | 'shipyard' | 'bunker' | Card | `production:${ProductionBuilding}` }
  | { kind: 'sell' | 'buy'; resource: Exclude<Resource, 'money'>; quantity: 1 }
  | { kind: 'tech'; tile: number; card: Card };

export const rewardReasons = {
  discovery: 'Erster Besuch im Sektor',
  outpost: 'Dein erster Außenposten',
  conquest: 'Deine erste Eroberung'
} as const;
type Reward = keyof typeof rewardReasons;
type Offer = { cards: Card[]; action: Action; reward: Reward; bonus?: boolean };
export type ActionCost = Pick<Balance,'metal' | 'money'> & Partial<Pick<Balance,'energy' | 'culture'>>;
export const handLimit = 5;
export const playerCount = 2;
export const reignRounds = 3;
export const coronationWorlds = 4;
export const victoryWorlds = 5;
export type CampaignState = {
  players: Player[]; tiles: Tile[]; units: Unit[]; deck: Card[]; discard: Card[];
  mapVersion?: 2 | 3; round: number; turn: number; current: number; winner: number | null;
  imperator: { player: number; since: number } | null;
  rng: number; seed: number; nextId: number; offer?: Offer;
  log: string[]; turnsPlayed: number; captures: number;
  coronations: number; dethronements: number; reignTimeouts: number;
  terraformStages: number; colonyCaptures: number; blockedVictory: boolean;
  lastBattle?: { attack: number; defense: number; attackerLosses: number; defenderLosses: number; tied: boolean };
};

const catalog: Record<'gas' | 'ore' | 'habitat', [string, number][]> = {
  gas: [['Aurelia', 2], ['Solara', 4], ['Ilios', 2], ['Nimbus', 4]],
  ore: [['Pyros', 0], ['Vulkan', 5], ['Kharon', 0], ['Ferrum', 5]],
  habitat: [['Verdia', 1], ['Nivora', 3], ['Thalassa', 6], ['Elysia', 1]]
};
export const constructionCosts = {
  outpost: { metal: 1, money: 1, culture: 1 }, rocket: { metal: 2, money: 3 },
  ship: { metal: 3, money: 3 }, troop: { metal: 1, money: 1 },
  tank: { metal: 2, money: 1 }, swarm: { metal: 1, money: 2 },
  shipyard: { metal: 2, money: 2, culture: 1 }, bunker: { metal: 2, money: 1, culture: 1 }, station: { metal: 2, money: 1 }
};
export const finalTerraformCulture = 2;

export function random(state: CampaignState): number {
  state.rng = (Math.imul(state.rng, 1664525) + 1013904223) >>> 0;
  return state.rng / 4294967296;
}

function shuffled<T>(state: CampaignState, values: readonly T[]): T[] {
  const result = Array.from(values);
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random(state) * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function distance(a: Pick<Tile,'q'|'r'>, b: Pick<Tile,'q'|'r'>): number {
  const q = a.q - b.q, r = a.r - b.r;
  return Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r));
}

export function neighbors(state: CampaignState, tile: Tile): Tile[] {
  return state.tiles.filter(other => distance(tile, other) === 1);
}

function addUnit(state: CampaignState, owner: number, at: number, kind: Unit['kind'], moves: number = unitMoves[kind]) {
  state.units.push({ id: state.nextId++, owner, at, kind, moves, cargo: false });
}

function placeWormholes(state: CampaignState) {
  if (state.tiles.some(tile => tile.wormholeTo !== undefined)) return;
  const empty = state.tiles.filter(tile => tile.kind === 'void');
  if (empty.length < 2) return;

  const pairs = empty.flatMap((first, index) =>
    empty.slice(index + 1).map(second => ({ first, second })));
  const innerPairs = pairs.filter(({ first, second }) =>
    first.q === -second.q && first.r === -second.r && distance(first, second) === 4);
  const candidates = innerPairs.length ? innerPairs : pairs.sort((a, b) =>
    distance(b.first, b.second) - distance(a.first, a.second)).slice(0, 1);
  const { first, second } = candidates[state.seed % candidates.length];
  first.wormholeTo = second.id;
  second.wormholeTo = first.id;
  if (first.revealed || second.revealed) first.revealed = second.revealed = true;
}

export function newCampaign(seats: Seat[], seed: number): CampaignState {
  if (seats.length !== playerCount) throw new Error('Orbita wird derzeit zu zweit gespielt.');
  const radius = 3;
  const state: CampaignState = {
    players: [], tiles: [], units: [], deck: [], discard: [], mapVersion: 3,
    round: 1, turn: 0, current: 0, winner: null, imperator: null, rng: seed >>> 0, seed: seed >>> 0,
    nextId: 1, log: ['Die Expedition beginnt.'], turnsPlayed: 0, captures: 0,
    coronations: 0, dethronements: 0, reignTimeouts: 0,
    terraformStages: 0, colonyCaptures: 0, blockedVictory: false
  };
  state.deck = shuffled(state, (Object.keys(cards) as Card[]).flatMap(card => [card, card]));
  for (let r = -radius; r <= radius; r++) {
    for (let q = -radius; q <= radius; q++) {
      if (Math.abs(q + r) > radius) continue;
      const number = state.tiles.length;
      state.tiles.push({
        id: number, q, r, kind: 'void', name: 'Leerer Sektor', art: -1,
        revealed: false, visited: false, owner: null, home: null, troops: 0, outpost: false, tech: [],
        terraforming: 0, terraformPending: false
      });
    }
  }
  const placePlanet = (tile: Tile, kind: keyof typeof catalog, index: number) => {
    const [name, art] = catalog[kind][index % catalog[kind].length];
    Object.assign(tile, { kind, name, art });
  };
  const center = state.tiles.find(tile => tile.q === 0 && tile.r === 0)!;
  placePlanet(center, 'gas', Math.floor(random(state) * catalog.gas.length));

  const startingCards = Object.keys(starts) as StartCard[];
  const pairs = shuffled(state,startingCards.flatMap((first,index) =>
    startingCards.slice(index + 1).map(second => [first,second])));
  const startsAt = [radius,-radius].map(r => state.tiles.find(tile => tile.q === -r && tile.r === r)!);
  for (const [index, seat] of seats.entries()) {
    const tile = startsAt[index];
    Object.assign(tile, { kind: 'home', name: seat.name, art: 1, revealed: true, visited: true, owner: index, home: index, troops: 1 });
    const startCards = pairs[index];
    const player: Player = {
      ...seat, home: tile.id, balance: { energy: 3, culture: 1, metal: 2, money: 0 },
      startCards, engineerUsed: false, hand: [], harvested: []
    };
    for (const card of startCards) {
      const effect = starts[card];
      if ('resource' in effect) player.balance[effect.resource] += effect.value;
      if ('card' in effect) player.hand.push(effect.card);
      if (card === 'security') tile.troops++;
    }
    state.players.push(player);
    addUnit(state, index, tile.id, 'rocket');
    addUnit(state, index, tile.id, 'rocket');
  }
  const claimed = new Set<number>();
  const near = (home: Tile, steps: number) => {
    const free = shuffled(state,state.tiles.filter(tile => tile.kind === 'void' && !claimed.has(tile.id)));
    free.sort((a,b) => Math.abs(distance(a,home) - steps) - Math.abs(distance(b,home) - steps));
    const tile = free[0];
    claimed.add(tile.id);
    return tile;
  };
  (['habitat','ore','habitat'] as const).forEach((kind, placement) => {
    startsAt.forEach((home,index) => placePlanet(near(home,placement === 0 ? 1 : 2),kind,index + placement));
  });
  startsAt.forEach(home => {
    const field = near(home,2);
    field.kind = 'asteroid';
    field.name = 'Asteroidenfeld';
  });
  const portals = startsAt.map(home => near(home,2));
  portals.forEach((tile,index) => tile.wormholeTo = portals[(index + 1) % portals.length].id);
  return state;
}

export function terraformRequirement(tile: Tile): number {
  return tile.kind === 'habitat' ? 1 : tile.kind === 'ore' || tile.kind === 'gas' ? 2 : 0;
}

export function isColony(tile: Tile): boolean {
  const required = terraformRequirement(tile);
  return required > 0 && tile.terraforming >= required;
}

export function troopCount(tile: Tile, kind?: TroopKind): number {
  if (kind === 'infantry') return tile.troops;
  if (kind) return tile.specialists?.[kind] ?? 0;
  return tile.troops + (tile.specialists?.tank ?? 0) + (tile.specialists?.swarm ?? 0);
}

function adjustTroop(tile: Tile, kind: TroopKind, amount: number) {
  if (kind === 'infantry') tile.troops += amount;
  else {
    tile.specialists ??= {};
    tile.specialists[kind] = troopCount(tile,kind) + amount;
  }
}

const beats: Record<TroopKind, TroopKind> = { infantry:'swarm', swarm:'tank', tank:'infantry' };

export function troopAdvantage(attacker: TroopKind, defender: TroopKind): boolean {
  return beats[attacker] === defender;
}

function clearCargo(unit: Unit) {
  unit.cargo = false;
  delete unit.troop;
}

const combatDie = [0,0,1,1,2,3];

export function assignCombatDice(first: number, second: number) {
  return { attack: Math.max(first,second), defense: Math.min(first,second), tied: first === second };
}

function rollCombat(state: CampaignState) {
  const die = () => combatDie[Math.floor(random(state) * combatDie.length)];
  return assignCombatDice(die(),die());
}

function recordBattle(state: CampaignState, roll: ReturnType<typeof rollCombat>, attackerLosses: number, defenderLosses: number) {
  state.lastBattle = { ...roll, attackerLosses, defenderLosses };
  return ' · Würfel ' + roll.attack + ':' + roll.defense +
    (roll.tied ? ' · Gleichstand' : ' · Verluste ' + attackerLosses + ':' + defenderLosses);
}

export function isBlockaded(state: CampaignState, tile: Tile): boolean {
  return tile.owner !== null && tile.kind !== 'home' &&
    state.units.some(unit => unit.at === tile.id && unit.kind === 'ship' && unit.owner !== tile.owner);
}

export function terraformBlocker(state: CampaignState, tile: Tile): string | undefined {
  if (!terraformRequirement(tile)) return 'Dieses Feld kann nicht terraformiert werden.';
  if (isColony(tile)) return 'Dieser Planet ist vollständig terraformiert.';
  if (tile.owner === null) return 'Lande zuerst und baue dann einen Außenposten.';
  if (tile.owner !== state.current) return 'Erobere den Planeten zuerst.';
  if (isBlockaded(state,tile)) return 'Der gegnerische Orbit muss zuerst geräumt werden.';
  if (!tile.outpost) return 'Baue zuerst einen Außenposten unter „Planet & Gebäude“.';
  if (tile.terraformPending) return 'Eine Stufe läuft bereits und schließt am Rundenende ab.';
}

function colonies(state: CampaignState, player: number) {
  return state.tiles.filter(tile => tile.owner === player && isColony(tile));
}

function needsNewWorld(player: Player, worlds: Tile[]): boolean {
  const previous = player.timedOutWorlds;
  return !!previous && worlds.every(tile => previous.includes(tile.id));
}

export function imperialControl(state: CampaignState, player: number) {
  const worlds = colonies(state, player);
  return {
    held: worlds.length,
    active: worlds.filter(tile => !isBlockaded(state, tile)).length,
    needsNewWorld: needsNewWorld(state.players[player], worlds)
  };
}

function attackPower(state: CampaignState) {
  return state.imperator?.player === state.current ? 3 : 2;
}

const flightEnergy = 1;
const landingEnergy = 2;

export function movementCost(action: Action) {
  if (action.kind === 'fly') return flightEnergy;
  if (action.kind === 'bombard') return 1;
  if (action.kind === 'land' || action.kind === 'invade') return landingEnergy;
  return 0;
}

export function battleStrength(state: CampaignState, action: Action) {
  if (action.kind !== 'fly' && action.kind !== 'invade') return undefined;
  const unit = findUnit(state, action.unit)!;
  const nearbyFleet = state.units.filter(other => other.kind === 'ship' && other.at === unit.at &&
    other.owner === unit.owner && other.id !== unit.id).length;
  if (action.kind === 'invade') {
    return {
      attack: attackPower(state) + Number(nearbyFleet > 0) + Number(!!action.order),
      defense: troopCount(state.tiles[unit.at]) + Number(!!state.tiles[unit.at].bunker)
    };
  }
  if (unit.kind !== 'ship') return undefined;
  const defendingFleet = state.units.filter(other => other.kind === 'ship' && other.at === action.to &&
    other.owner !== unit.owner).length;
  const bastion = state.tiles[action.to];
  const station = Number(bastion.stationOwner !== undefined && bastion.stationOwner !== unit.owner);
  if (!defendingFleet && !station) return undefined;
  return {
    attack: attackPower(state) + nearbyFleet,
    defense: defendingFleet + station + Number(hostileBastion(bastion,unit.owner))
  };
}

function hostileBastion(tile: Tile, attacker: number) {
  const owner = tile.stationOwner ?? tile.owner;
  return owner !== null && owner !== attacker && tile.tech.includes('bastion');
}

function active(state: CampaignState) { return state.players[state.current]; }
export function findUnit(state: CampaignState, id: number) { return state.units.find(unit => unit.id === id); }
export function actionTile(state: CampaignState, action: Action): number | undefined {
  if (action.kind === 'fly') return action.to;
  if ('tile' in action) return action.tile;
  if ('unit' in action) return findUnit(state, action.unit)?.at;
  return undefined;
}

export function hasHostileShips(state: CampaignState, tile: number) {
  const station = state.tiles[tile].stationOwner;
  return (station !== undefined && station !== state.current) || state.units.some(unit => unit.at === tile && unit.kind === 'ship' &&
    state.current !== unit.owner);
}

export function flightBlocker(state: CampaignState, target: Tile): string | undefined {
  const blocked = hasHostileShips(state,target.id);
  const inRange = state.units.filter(unit => {
    if (unit.owner !== state.current) return false;
    const origin = state.tiles[unit.at];
    return distance(origin,target) === 1 || origin.wormholeTo === target.id ||
      (unit.at === target.id && unit.kind === 'ship' && target.kind !== 'home' && blocked);
  });
  if (!inRange.length) return 'Du brauchst ein eigenes Schiff in einem Nachbarsektor oder am verbundenen Portal.';
  if (target.kind === 'home' && target.owner !== state.current) return 'Die gegnerische Heimat ist geschützt.';
  const canEnter = blocked ? inRange.filter(unit => unit.kind === 'ship') : inRange;
  if (!canEnter.length) return 'Der Anflug ist blockiert.';
  if (!canEnter.some(unit => unit.moves > 0)) return 'Die Schiffe in Reichweite haben keine Flottenzüge mehr.';
  const missing = flightEnergy - active(state).balance.energy;
  if (missing > 0) return 'Fehlt · ' + missing + ' Energie für den Flug.';
}
function controlled(state: CampaignState, tile: Tile) { return tile.owner === state.current; }
function growLog(state: CampaignState, message: string) {
  state.log.unshift(message);
  if (state.log.length > 25) state.log.length = 25;
}
function income(kind: PlanetKind): Exclude<Resource,'money'> | undefined {
  const details = planetKinds[kind];
  return 'resource' in details ? details.resource : undefined;
}

export function productionYield(tile: Tile, building: ProductionBuilding) {
  const specialty = tile.kind === 'home' ? 'money' : income(tile.kind);
  return specialty === productionBuildings[building].resource ? 2 : 1;
}

export function price(state: CampaignState, action: Action): ActionCost | undefined {
  if (action.kind === 'terraform') {
    const tile = state.tiles[action.tile];
    const finalStage = tile.terraforming + 1 >= terraformRequirement(tile);
    return {energy:1,metal:1,money:0,...(finalStage ? {culture:finalTerraformCulture} : {})};
  }
  if (action.kind === 'buildProduction') return productionBuildings[action.building];
  if (action.kind === 'tech') {
    const card = cards[action.card];
    return card.kind === 'tech' ? { metal: card.metal, money: card.money } : undefined;
  }
  if (action.kind === 'troop' && action.troop) return constructionCosts[action.troop];
  if (action.kind === 'outpost' && active(state).startCards.includes('engineers') && !active(state).engineerUsed) {
    return { ...constructionCosts.outpost, metal: 0 };
  }
  switch (action.kind) {
    case 'outpost': case 'rocket': case 'ship': case 'troop': case 'shipyard': case 'bunker': case 'station': return constructionCosts[action.kind];
    default: return undefined;
  }
}

function affordable(player: Player, cost: ActionCost) {
  return resources.every(resource => player.balance[resource] >= (cost[resource] ?? 0));
}

export function marketMoneyChange(action: Extract<Action,{kind:'buy' | 'sell'}>) {
  return action.kind === 'buy' ? -2 : 1;
}

export function available(state: CampaignState, { showUnaffordableConstruction = false } = {}): Action[] {
  if (state.winner !== null || state.offer || active(state).passed) return [];
  const player = active(state);
  const ownUnits = state.units.filter(unit => unit.owner === state.current);
  const technologies = [...new Set(player.hand)].filter(card => cards[card].kind === 'tech');
  const actions: Action[] = [];
  for (const resource of ['energy','metal','culture'] as const) {
    if (player.balance[resource] >= 1) actions.push({ kind:'sell', resource, quantity:1 });
    const buy = { kind:'buy', resource, quantity:1 } as const;
    if (player.balance.money >= -marketMoneyChange(buy)) actions.push(buy);
  }
  for (const unit of ownUnits) {
    if (unit.moves <= 0) continue;
    const tile = state.tiles[unit.at];
    const cargoOptions = unit.kind === 'rocket' && !unit.cargo && controlled(state,tile)
      ? troopKinds.filter(kind => troopCount(tile,kind) > 0) : [];
    if (player.balance.energy >= flightEnergy) {
      if (unit.kind === 'ship' && tile.kind !== 'home' && hasHostileShips(state, tile.id)) {
        actions.push({ kind: 'fly', unit: unit.id, to: tile.id, carry: false });
      }
      const exit = tile.wormholeTo;
      if (exit !== undefined && (unit.kind === 'ship' || !hasHostileShips(state, exit))) {
        actions.push({ kind: 'fly', unit: unit.id, to: exit, carry: false, viaWormhole: true });
      }
      for (const to of neighbors(state, tile)) {
        if (to.kind === 'home' && !controlled(state, to)) continue;
        if (unit.kind === 'rocket' && hasHostileShips(state, to.id)) continue;
        actions.push({ kind: 'fly', unit: unit.id, to: to.id, carry: false });
        for (const troop of cargoOptions) {
          actions.push({ kind: 'fly', unit: unit.id, to: to.id, carry: true, ...(troop === 'infantry' ? {} : { troop }) });
        }
      }
    }
    if (unit.kind === 'ship' && player.balance.energy >= 1 && tile.kind !== 'home' &&
        tile.owner !== null && !controlled(state,tile) && !hasHostileShips(state,tile.id)) {
      if (tile.terraforming > 0 || tile.terraformPending) actions.push({kind:'bombard',unit:unit.id,target:'terraform'});
      if (tile.outpost) actions.push({kind:'bombard',unit:unit.id,target:'outpost'});
      if (tile.shipyard) actions.push({kind:'bombard',unit:unit.id,target:'shipyard'});
      if (tile.bunker) actions.push({kind:'bombard',unit:unit.id,target:'bunker'});
      for (const card of tile.tech) actions.push({kind:'bombard',unit:unit.id,target:card});
      for (const building of tile.production ?? []) {
        actions.push({kind:'bombard',unit:unit.id,target:`production:${building}`});
      }
    }
    if (unit.kind !== 'rocket' || hasHostileShips(state, tile.id)) continue;
    if (tile.kind === 'asteroid') actions.push({kind:'mine',tile:tile.id,unit:unit.id});
    if (unit.cargo && controlled(state, tile)) actions.push({ kind: 'unload', unit: unit.id });
    if (player.balance.energy < landingEnergy || tile.kind === 'void' || tile.kind === 'asteroid') continue;
    if (tile.owner === null) actions.push({ kind: 'land', unit: unit.id });
    if (tile.kind !== 'home' && tile.owner !== null && unit.cargo && !controlled(state, tile)) {
      actions.push({ kind: 'invade', unit: unit.id });
      if (player.hand.includes('evacuate')) actions.push({ kind: 'invade', unit: unit.id, order: true });
    }
  }
  for (const tile of state.tiles) {
    const own = controlled(state, tile);
    const inOrbit = ownUnits.some(unit => unit.at === tile.id && unit.kind === 'rocket');
    const ownPresence = ownUnits.some(unit => unit.at === tile.id);
    const blocked = tile.kind !== 'home' && hasHostileShips(state, tile.id);
    if (!blocked && !player.harvested.includes(tile.id) && income(tile.kind) &&
        ((own && (tile.outpost || inOrbit)) || (tile.kind === 'gas' && inOrbit))) {
      actions.push({ kind: 'harvest', tile: tile.id });
    }
    if (!blocked && ownPresence && tile.kind === 'void' && tile.wormholeTo === undefined && tile.stationOwner === undefined) {
      actions.push({kind:'station',tile:tile.id});
    }
    if (!blocked && tile.stationOwner === state.current && technologies.includes('bastion') && !tile.tech.includes('bastion')) {
      actions.push({kind:'tech',tile:tile.id,card:'bastion'});
    }
    if (!own || blocked) continue;
    if (tile.kind !== 'home' && !tile.outpost) actions.push({ kind: 'outpost', tile: tile.id });
    if (!terraformBlocker(state,tile)) {
      actions.push({ kind: 'terraform', tile: tile.id });
    }
    const home = tile.kind === 'home';
    if (home || tile.outpost) {
      for (const building of productionKinds) {
        if (!tile.production?.includes(building)) actions.push({kind:'buildProduction',tile:tile.id,building});
      }
    }
    const yard = tile.tech.includes('yard');
    if (!home && tile.outpost && !tile.shipyard) actions.push({kind:'shipyard',tile:tile.id});
    if (!home && tile.outpost && !tile.bunker) actions.push({kind:'bunker',tile:tile.id});
    if (home || yard || tile.shipyard) {
      if (ownUnits.filter(unit => unit.kind === 'rocket').length < 4) actions.push({ kind: 'rocket', tile: tile.id });
      if (troopCount(tile) < 3) {
        actions.push({ kind: 'troop', tile: tile.id });
        actions.push({ kind: 'troop', tile: tile.id, troop:'tank' }, { kind: 'troop', tile: tile.id, troop:'swarm' });
      }
    }
    if ((home || tile.shipyard) && ownUnits.filter(unit => unit.kind === 'ship').length < 3) actions.push({ kind: 'ship', tile: tile.id });
    for (const card of technologies) {
      if (tile.tech.includes(card)) continue;
      if (card === 'refinery' && tile.kind !== 'gas') continue;
      if (card === 'yard' && (home || !tile.outpost)) continue;
      actions.push({ kind: 'tech', tile: tile.id, card });
    }
  }
  if (showUnaffordableConstruction) return actions;
  return actions.filter(action => {
    const cost = price(state, action);
    return !cost || affordable(player, cost);
  });
}

function sameAction(one: Action, other: Action) {
  const entries = Object.entries(one);
  const otherEntries = Object.entries(other);
  return entries.length === otherEntries.length && entries.every(([key, value]) =>
    otherEntries.some(([otherKey, otherValue]) => otherKey === key && otherValue === value));
}

export function beginAction(state: CampaignState, action: Action, pactWith?: number): boolean {
  if (!available(state).some(option => sameAction(option, action))) return false;
  if ((action.kind === 'buy' || action.kind === 'sell') && pactWith !== undefined) playPact(state, pactWith);
  if (action.kind === 'invade' && action.order) spendCard(state, 'evacuate');
  resolve(state, action);
  return true;
}

function spendCard(state: CampaignState, card: Card) {
  const hand = active(state).hand;
  const index = hand.indexOf(card);
  if (index < 0) return false;
  hand.splice(index, 1);
  state.discard.push(card);
  return true;
}

export function playReserve(state: CampaignState): boolean {
  if (state.winner !== null || state.offer || !spendCard(state, 'reserve')) return false;
  active(state).balance.energy += 2;
  growLog(state, active(state).name + ' nutzt die Schubreserve · +2 Energie');
  return true;
}

function playPact(state: CampaignState, other: number) {
  if (other === state.current || !state.players[other] || state.offer ||
      state.winner !== null || !spendCard(state, 'pact')) return false;
  active(state).balance.money++;
  state.players[other].balance.money++;
  growLog(state, active(state).name + ' schließt einen Pakt mit ' + state.players[other].name + '.');
  return true;
}

function drawOffer(state: CampaignState): Card[] {
  if (state.deck.length < 2 && state.discard.length) {
    state.deck.push(...shuffled(state, state.discard));
    state.discard = [];
  }
  return state.deck.splice(0, 2);
}

export function chooseCard(state: CampaignState, index: number | null, replaceIndex?: number) {
  const offer = state.offer;
  if (!offer) return false;
  if (index !== null) {
    const hand = active(state).hand;
    if (!Number.isInteger(index) || !offer.cards[index]) return false;
    if (hand.length >= handLimit) {
      if (replaceIndex === undefined || !Number.isInteger(replaceIndex) || !hand[replaceIndex]) return false;
      state.discard.push(...hand.splice(replaceIndex, 1));
    }
    hand.push(offer.cards[index]);
    growLog(state, active(state).name + ' nimmt „' + cards[offer.cards[index]].name + '“.');
  }
  state.discard.push(...offer.cards.filter((_, i) => i !== index));
  delete state.offer;
  // A copied flight that already opened a reward in a legacy save has already paid for its bonus turn.
  if (!offer.bonus) finish(state);
  return true;
}

function harvest(state: CampaignState, tile: Tile, base: number) {
  const player = active(state);
  const resource = income(tile.kind);
  if (!resource || player.harvested.includes(tile.id)) return '';
  const count = base + Number(tile.tech.includes('refinery') && tile.owner === state.current);
  player.balance[resource] += count;
  player.harvested.push(tile.id);
  return ' · +' + count + ' ' + resourceNames[resource];
}

function changeOwner(state: CampaignState, tile: Tile) {
  if (tile.owner !== null) {
    state.discard.push(...tile.tech);
    state.captures++;
    if (isColony(tile)) state.colonyCaptures++;
  }
  tile.tech = [];
  tile.owner = state.current;
  checkImperatorHoldings(state);
}

function checkImperatorHoldings(state: CampaignState) {
  const title = state.imperator;
  if (title && colonies(state, title.player).length < coronationWorlds) {
    growLog(state, state.players[title.player].name + ' verliert den Imperator-Titel.');
    state.imperator = null;
    state.dethronements++;
  }
}

function orbitCombat(state: CampaignState, ship: Unit, target: Tile, enemies: Unit[]) {
  const support = state.units.filter(unit => unit.owner === ship.owner && unit.kind === 'ship' &&
    unit.at === ship.at && unit.id !== ship.id);
  const station = target.stationOwner !== undefined && target.stationOwner !== ship.owner;
  const bastion = hostileBastion(target,ship.owner);
  const roll = rollCombat(state);
  if (roll.tied) return { advance: false, note: recordBattle(state,roll,0,0) };
  const attackHits = Math.min(roll.attack,1 + support.length + Math.max(0,attackPower(state) - 2));
  const defenseHits = Math.min(roll.defense,enemies.length + Number(station) + Number(bastion));
  const destroyedStation = station && attackHits > 0;
  if (destroyedStation) {
    delete target.stationOwner;
    state.discard.push(...target.tech);
    target.tech = [];
  }
  const defendingLosses = enemies.slice(0,attackHits - Number(destroyedStation));
  const attackingLosses = [...support,ship].slice(0,defenseHits);
  const destroyed = new Set([...attackingLosses,...defendingLosses]);
  state.units = state.units.filter(unit => !destroyed.has(unit));
  return {
    advance: !destroyed.has(ship) && defendingLosses.length === enemies.length && (!station || destroyedStation),
    note: recordBattle(state,roll,attackingLosses.length,defendingLosses.length + Number(destroyedStation)) +
      (destroyedStation ? ' · Raumstation zerstört' : '')
  };
}

function groundCombat(state: CampaignState, unit: Unit, tile: Tile, order: boolean) {
  const defenders = troopKinds.flatMap(kind => Array<TroopKind>(troopCount(tile,kind)).fill(kind));
  if (!defenders.length) return { advance: true, note: '' };
  const roll = rollCombat(state);
  if (roll.tied) return { advance: false, note: recordBattle(state,roll,0,0) };
  const attacker = unit.troop ?? 'infantry';
  const prime = [...troopKinds].sort((a,b) => troopCount(tile,b) - troopCount(tile,a))[0];
  const escort = state.units.some(other => other.at === tile.id && other.owner === unit.owner && other.kind === 'ship');
  const allowance = 1 + Number(escort) + Number(order) + Math.max(0,attackPower(state) - 2);
  const shields = Number(!!tile.bunker) + Number(troopAdvantage(prime,attacker));
  const attackHits = Math.max(0,Math.min(roll.attack,allowance) - shields);
  const defenseHits = Math.max(0,Math.min(roll.defense,defenders.length) - Number(troopAdvantage(attacker,prime)));
  const losses = defenders.slice(0,attackHits);
  for (const kind of losses) adjustTroop(tile,kind,-1);
  if (defenseHits) clearCargo(unit);
  return {
    advance: unit.cargo && losses.length === defenders.length,
    note: recordBattle(state,roll,Number(defenseHits > 0),losses.length)
  };
}

const bombardTargets = { terraform:'Terraforming', outpost:'Außenposten', shipyard:'Werft', bunker:'Bunker' };
type BombardTarget = Extract<Action,{kind:'bombard'}>['target'];

function productionTarget(target: BombardTarget) {
  return target.startsWith('production:') ? target.slice('production:'.length) as ProductionBuilding : undefined;
}

function bombardName(target: BombardTarget) {
  const building = productionTarget(target);
  if (building) return productionBuildings[building].name;
  return target in bombardTargets ? bombardTargets[target as keyof typeof bombardTargets] : cards[target as Card].name;
}

function resolve(state: CampaignState, action: Action) {
  const player = active(state);
  const tileId = actionTile(state, action);
  const tile = tileId === undefined ? undefined : state.tiles[tileId];
  let message = '';
  let reward: Reward | undefined;
  player.balance.energy -= movementCost(action);
  if ('unit' in action) findUnit(state,action.unit)!.moves--;
  if (action.kind === 'buy' || action.kind === 'sell') {
    const quantity = action.quantity;
    player.balance[action.resource] += action.kind === 'buy' ? quantity : -quantity;
    player.balance.money += marketMoneyChange(action);
    message = (action.kind === 'buy' ? 'kauft ' : 'verkauft ') + quantity + ' ' + resourceNames[action.resource];
  } else if (action.kind === 'fly') {
    const unit = findUnit(state, action.unit)!;
    const origin = state.tiles[unit.at];
    const target = state.tiles[action.to];
    const enemies = state.units.filter(other => other.at === target.id && other.kind === 'ship' &&
      state.current !== other.owner);
    const battle = unit.kind === 'ship' && hasHostileShips(state,target.id) ? orbitCombat(state,unit,target,enemies) : undefined;
    if (battle && !battle.advance) {
      message = 'kommt im Orbit bei ' + target.name + ' nicht durch' + battle.note;
    } else {
      if (action.carry) {
        adjustTroop(origin,action.troop ?? 'infantry',-1);
        unit.cargo = true;
        unit.troop = action.troop;
      }
      unit.at = target.id;
      if (!target.visited) reward = 'discovery';
      target.visited = target.revealed = true;
      if (target.wormholeTo !== undefined) {
        const exit = state.tiles[target.wormholeTo];
        exit.revealed = true;
        const sector = 'Sektor (' + target.q + ', ' + target.r + ')';
        message = action.viaWormhole ? 'springt durch das Wurmloch nach ' + sector :
          (reward ? 'entdeckt ein Wurmloch in ' : 'erreicht das Wurmloch in ') + sector;
      } else {
        message = (battle ? 'sichert den Orbit von ' : 'erreicht ') + target.name;
      }
      if (battle) message += battle.note;
      if (target.kind === 'gas') message += harvest(state, target, 3);
    }
  } else if (action.kind === 'land' || action.kind === 'invade' || action.kind === 'unload') {
    const unit = findUnit(state, action.unit)!;
    const destination = state.tiles[unit.at];
    if (action.kind === 'unload') {
      adjustTroop(destination,unit.troop ?? 'infantry',1);
      clearCargo(unit);
      message = 'verstärkt ' + destination.name;
    } else {
      const battle = action.kind === 'invade' ? groundCombat(state,unit,destination,!!action.order) : undefined;
      if (battle && !battle.advance) {
        message = 'kommt bei der Landung auf ' + destination.name + ' nicht durch' + battle.note;
      } else {
        const hostile = action.kind === 'invade';
        changeOwner(state, destination);
        destination.troops = 0;
        delete destination.specialists;
        if (unit.cargo) adjustTroop(destination,unit.troop ?? 'infantry',1);
        clearCargo(unit);
        const verb = hostile ? 'erobert ' : destination.kind === 'gas' ? 'errichtet eine Gasstation bei ' : 'besiedelt ';
        message = verb + destination.name;
        if (battle) message += battle.note;
        message += harvest(state, destination, 2);
        if (hostile && !player.conquestRewarded) {
          player.conquestRewarded = true;
          reward = 'conquest';
        }
      }
    }
  } else if (action.kind === 'harvest' && tile) {
    message = 'fördert auf ' + tile.name + harvest(state, tile, tile.kind === 'gas' ? 3 : 2);
  } else if (action.kind === 'mine' && tile) {
    player.balance.metal += 3;
    tile.kind = 'void';
    tile.name = 'Leerer Sektor';
    message = 'baut ein Asteroidenfeld ab · +3 Metall';
  } else if (action.kind === 'bombard' && tile) {
    if (action.target === 'terraform') {
      tile.terraforming = Math.max(0,tile.terraforming - 1);
      tile.terraformPending = false;
      checkImperatorHoldings(state);
    } else if (action.target === 'outpost') {
      tile.outpost = false;
      tile.terraformPending = false;
    } else if (action.target === 'shipyard' || action.target === 'bunker') {
      delete tile[action.target];
    } else {
      const building = productionTarget(action.target);
      if (building) {
        tile.production = tile.production?.filter(existing => existing !== building);
      } else {
        const card = action.target as Card;
        tile.tech.splice(tile.tech.indexOf(card),1);
        state.discard.push(card);
      }
    }
    message = 'bombardiert ' + tile.name + ' · ' + bombardName(action.target) + ' getroffen';
  } else if (tile) {
    const cost = price(state, action)!;
    for (const resource of resources) player.balance[resource] -= cost[resource] ?? 0;
    if (action.kind === 'outpost') {
      tile.outpost = true;
      if (!player.engineerUsed) reward = 'outpost';
      player.engineerUsed = true;
      message = 'baut einen Außenposten auf ' + tile.name;
    } else if (action.kind === 'terraform') {
      tile.terraformPending = true;
      message = 'startet Terraforming auf ' + tile.name;
    } else if (action.kind === 'tech') {
      player.hand.splice(player.hand.indexOf(action.card), 1);
      tile.tech.push(action.card);
      const location = tile.stationOwner === undefined ? 'auf ' + tile.name : 'in der Raumstation (' + tile.q + ', ' + tile.r + ')';
      message = 'installiert „' + cards[action.card].name + '“ ' + location;
    } else if (action.kind === 'buildProduction') {
      (tile.production ??= []).push(action.building);
      message = 'baut „' + productionBuildings[action.building].name + '“ auf ' + tile.name;
    } else if (action.kind === 'troop') {
      adjustTroop(tile,action.troop ?? 'infantry',1);
      message = 'rekrutiert ' + troopNames[action.troop ?? 'infantry'] + ' auf ' + tile.name;
    } else if (action.kind === 'shipyard' || action.kind === 'bunker') {
      tile[action.kind] = true;
      message = 'baut ' + (action.kind === 'shipyard' ? 'eine Werft' : 'einen Bunker') + ' auf ' + tile.name;
    } else if (action.kind === 'station') {
      tile.stationOwner = state.current;
      message = 'baut eine Raumstation bei (' + tile.q + ', ' + tile.r + ')';
    } else if (action.kind === 'rocket' || action.kind === 'ship') {
      addUnit(state, state.current, tile.id, action.kind, 0);
      message = 'baut ' + (action.kind === 'ship' ? 'ein Kampfschiff' : 'eine Rakete') + ' auf ' + tile.name;
    }
  }
  growLog(state, player.name + ' ' + message);
  const selection = reward ? drawOffer(state) : [];
  if (reward && selection.length) state.offer = { cards: selection, action, reward };
  else if (action.kind !== 'buy' && action.kind !== 'sell') finish(state);
}

function isPresent(state: CampaignState, index: number) {
  return state.tiles.some(tile => tile.owner === index) || state.units.some(unit => unit.owner === index);
}

function completeTerraforming(state: CampaignState) {
  for (const tile of state.tiles) {
    if (!tile.terraformPending || isBlockaded(state, tile)) continue;
    tile.terraformPending = false;
    tile.terraforming++;
    state.terraformStages++;
    growLog(state, tile.name + (isColony(tile) ? ' ist jetzt vollständig terraformiert.' : ' erreicht Terraforming-Stufe ' + tile.terraforming + '.'));
  }
}

function decideEmpire(state: CampaignState) {
  if (state.imperator) {
    const { player, since } = state.imperator;
    const { held, active } = imperialControl(state, player);
    state.blockedVictory ||= held >= victoryWorlds && active < victoryWorlds;
    if (state.round > since && active >= victoryWorlds) {
      state.winner = player;
      growLog(state, state.players[player].name + ' regiert die Galaxis mit ' + active + ' terraformierten Welten.');
      return;
    }
    if (state.round - since < reignRounds) return;
    state.players[player].timedOutWorlds = colonies(state, player).map(tile => tile.id);
    state.imperator = null;
    state.reignTimeouts++;
    growLog(state, 'Die Amtsfrist von ' + state.players[player].name + ' endet. Der Thron ist frei.');
  }
  // Stable sorting preserves the next round's turn order when colony counts tie.
  const candidates = state.players.map((_, i) => (state.round + i) % state.players.length)
    .map(player => ({ player, worlds: colonies(state, player) }))
    .filter(({ player, worlds }) => worlds.length >= coronationWorlds && !needsNewWorld(state.players[player], worlds))
    .sort((a,b) => b.worlds.length - a.worlds.length);
  if (candidates.length) {
    const player = candidates[0].player;
    state.players[player].timedOutWorlds = undefined;
    state.imperator = { player, since: state.round };
    state.coronations++;
    growLog(state, state.players[player].name + ' wird Imperator und hat ' + reignRounds + ' Runden Zeit.');
  }
}

function collectPlanetIncome(state: CampaignState) {
  for (const [index, player] of state.players.entries()) {
    const worlds = state.tiles.filter(tile => tile.owner === index && !isBlockaded(state, tile) && income(tile.kind));
    const outposts = worlds.filter(tile => tile.outpost && !isColony(tile)).slice(0, 2);
    for (const tile of outposts) player.balance[income(tile.kind)!]++;
    for (const tile of worlds.filter(isColony)) player.balance[income(tile.kind)!] += 2;
    for (const tile of state.tiles) {
      if (tile.owner !== index || !tile.production || isBlockaded(state,tile)) continue;
      for (const building of tile.production) {
        player.balance[productionBuildings[building].resource] += productionYield(tile,building);
      }
    }
  }
}

function startRound(state: CampaignState) {
  state.round++;
  state.turn = 0;
  for (const unit of state.units) unit.moves = unitMoves[unit.kind];
  for (const [index, player] of state.players.entries()) {
    delete player.passed;
    player.harvested = [];
    player.balance.energy += state.imperator?.player === index ? 3 : 2;
    player.balance.metal++;
  }
  growLog(state, 'Runde ' + state.round + ' beginnt.');
}

function settleRound(state: CampaignState) {
  collectPlanetIncome(state);
  completeTerraforming(state);
  decideEmpire(state);
  if (state.winner === null) startRound(state);
}

export function roundIncomeForecast(state: CampaignState): Balance[] | undefined {
  if (state.winner !== null) return undefined;
  const projection = structuredClone(state);
  settleRound(projection);
  return state.players.map(({ balance }, index) => {
    const after = projection.players[index].balance;
    return {
      energy: after.energy - balance.energy,
      metal: after.metal - balance.metal,
      culture: after.culture - balance.culture,
      money: after.money - balance.money
    };
  });
}

export function restoreCampaign(state: CampaignState & { pending?: { bonus: boolean } }) {
  if (state.pending?.bonus) {
    active(state).balance.culture += 2;
  }
  delete state.pending;
  if (state.offer) state.offer.reward ??= 'discovery';
  if (!state.mapVersion) placeWormholes(state);
  for (const unit of state.units) {
    const legacy = unit as Unit & { used?: boolean };
    if (unit.moves === undefined) unit.moves = legacy.used ? 0 : unitMoves[unit.kind];
    delete legacy.used;
  }
  if (typeof state.reignTimeouts === 'number') return state;
  state.imperator = null;
  state.coronations = 0;
  state.dethronements = 0;
  state.reignTimeouts = 0;
  state.terraformStages = 0;
  state.colonyCaptures = 0;
  state.blockedVictory = false;
  for (const tile of state.tiles) {
    tile.terraforming = 0;
    tile.terraformPending = false;
    if (tile.home !== null) {
      if (tile.owner !== tile.home) {
        state.discard.push(...tile.tech);
        tile.tech = [];
        tile.troops = 1;
      }
      tile.owner = tile.home;
    }
  }
  for (const unit of state.units) {
    const home = state.tiles[unit.at].home;
    if (home !== null && unit.owner !== home) unit.at = state.players[unit.owner].home;
  }
  if (state.winner !== null) {
    state.winner = null;
    startRound(state);
    state.current = (state.round - 1) % state.players.length;
  }
  return state;
}

function finish(state: CampaignState) {
  state.turnsPlayed++;
  advanceTurn(state);
}

export function finishPlayerRound(state: CampaignState): boolean {
  if (state.winner !== null || state.offer || active(state).passed) return false;
  active(state).passed = true;
  growLog(state, active(state).name + ' ist für diese Runde fertig.');
  advanceTurn(state);
  return true;
}

function advanceTurn(state: CampaignState) {
  state.turn++;
  if (state.players.every((player,index) => player.passed || !isPresent(state,index))) {
    settleRound(state);
    if (state.winner === null) state.current = (state.round - 1) % state.players.length;
    return;
  }
  do {
    state.current = (state.current + 1) % state.players.length;
  } while (active(state).passed || !isPresent(state, state.current));
}

export function describeAction(state: CampaignState, action: Action): string {
  const position = actionTile(state, action);
  const tile = position === undefined ? undefined : state.tiles[position];
  const unit = 'unit' in action ? findUnit(state, action.unit) : undefined;
  switch (action.kind) {
    case 'fly': {
      const vessel = unit?.kind === 'ship' ? 'Kampfschiff' : 'Rakete';
      if (action.viaWormhole) return 'Portal nutzen · ' + vessel;
      if (unit?.at === action.to) return 'Orbit angreifen';
      const origin = state.tiles[unit!.at];
      return vessel + ' aus ' + (origin.wormholeTo !== undefined ? 'Portal' : origin.name) +
        (action.carry ? ' mit ' + troopNames[action.troop ?? 'infantry'] : '');
    }
    case 'land': return tile?.kind === 'gas' ? 'Gasstation errichten' : 'Landen und besiedeln';
    case 'invade': return action.order ? 'Bodenangriff mit Landungsbefehl' :
      tile?.kind === 'gas' ? 'Gasstation einnehmen' : 'Bodenangriff starten';
    case 'unload': return 'Bodeneinheit absetzen';
    case 'harvest': return 'Fördern · ' + resourceNames[income(tile!.kind)!];
    case 'outpost': return 'Außenposten bauen';
    case 'shipyard': return 'Werft bauen';
    case 'bunker': return 'Bunker bauen';
    case 'buildProduction': return productionBuildings[action.building].name + ' bauen';
    case 'station': return 'Raumstation bauen';
    case 'mine': return 'Asteroiden abbauen · +3 Metall';
    case 'bombard': return 'Bombardieren · ' + bombardName(action.target);
    case 'terraform': return 'Terraforming · Stufe ' + Math.min(tile!.terraforming + 1,terraformRequirement(tile!)) +
      ' / ' + terraformRequirement(tile!);
    case 'rocket': return 'Rakete bauen';
    case 'ship': return 'Kampfschiff bauen';
    case 'troop': return troopNames[action.troop ?? 'infantry'] + ' rekrutieren';
    case 'sell': return action.quantity + ' ' + resourceNames[action.resource] + ' verkaufen';
    case 'buy': return action.quantity + ' ' + resourceNames[action.resource] + ' kaufen';
    case 'tech': return cards[action.card].name + ' bauen';
  }
}
