import { cards, starts, planetKinds, resourceNames } from './campaign-data.ts';
import type { Balance, Card, PlanetKind, Resource, StartCard } from './campaign-data.ts';

export const strategies = ['balanced', 'industry', 'aggressive'] as const;
export type Strategy = typeof strategies[number];
export type Pilot = 'human' | Strategy;
export type Seat = { name: string; pilot: Pilot };
export type Unit = { id: number; owner: number; at: number; kind: 'rocket' | 'ship'; used: boolean; cargo: boolean };
export type Tile = {
  id: number; q: number; r: number; kind: PlanetKind; name: string; art: number;
  revealed: boolean; visited: boolean; owner: number | null; home: number | null;
  troops: number; outpost: boolean; tech: Card[];
  terraforming: number; terraformPending: boolean; wormholeTo?: number;
};
export type Player = Seat & {
  home: number; balance: Balance;
  startCards: StartCard[]; engineerUsed: boolean; hand: Card[]; techCount: number;
  harvested: number[]; copied: boolean; passed?: true; timedOutWorlds?: number[]; conquestRewarded?: boolean;
};

export type Action =
  | { kind: 'fly'; unit: number; to: number; carry: boolean; viaWormhole?: true }
  | { kind: 'land' | 'unload'; unit: number }
  | { kind: 'invade'; unit: number; order?: true }
  | { kind: 'fuel' }
  | { kind: 'harvest' | 'outpost' | 'terraform' | 'rocket' | 'ship' | 'troop'; tile: number }
  | { kind: 'sell' | 'buy'; resource: Exclude<Resource, 'money'>; quantity: number }
  | { kind: 'tech'; tile: number; card: Card };

export const rewardReasons = {
  discovery: 'Erster Besuch im Sektor',
  outpost: 'Dein erster Außenposten',
  conquest: 'Deine erste Eroberung'
} as const;
type Reward = keyof typeof rewardReasons;
type Offer = { cards: Card[]; action: Action; bonus: boolean; reward: Reward };
export const handLimit = 3;
export const reignRounds = 3;
export const coronationWorlds = 3;
export const victoryWorlds = 4;
export type CampaignState = {
  players: Player[]; tiles: Tile[]; units: Unit[]; deck: Card[]; discard: Card[];
  radius: number; round: number; turn: number; current: number; winner: number | null;
  imperator: { player: number; since: number } | null;
  rng: number; seed: number; nextId: number; offer?: Offer;
  lastCopy?: { kind: 'fly' | 'sell' | 'buy'; actor: number };
  log: string[]; turnsPlayed: number; captures: number;
  coronations: number; dethronements: number; reignTimeouts: number;
  terraformStages: number; colonyCaptures: number; blockedVictory: boolean;
};

const directions = [[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]];
const catalog: Record<'gas' | 'ore' | 'habitat', [string, number][]> = {
  gas: [['Aurelia', 2], ['Solara', 4], ['Ilios', 2], ['Nimbus', 4]],
  ore: [['Pyros', 0], ['Vulkan', 5], ['Kharon', 0], ['Ferrum', 5]],
  habitat: [['Verdia', 1], ['Nivora', 3], ['Thalassa', 6], ['Elysia', 1]]
};
const prices = {
  outpost: { metal: 1, money: 1 }, rocket: { metal: 2, money: 3 },
  ship: { metal: 3, money: 3 }, troop: { metal: 1, money: 1 }
};
const copyKinds = ['fly', 'sell', 'buy'] as const;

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

function addUnit(state: CampaignState, owner: number, at: number, kind: Unit['kind'], used = false) {
  state.units.push({ id: state.nextId++, owner, at, kind, used, cargo: false });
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
  if (seats.length < 2 || seats.length > 6) throw new Error('Zwei bis sechs Spieler nötig.');
  const radius = seats.length < 5 ? 3 : 4;
  const state: CampaignState = {
    players: [], tiles: [], units: [], deck: [], discard: [], radius,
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
  const at = (q: number, r: number) => state.tiles.find(tile => tile.q === q && tile.r === r)!;
  const placePlanet = (q: number, r: number, kind: keyof typeof catalog, index: number) => {
    const [name, art] = catalog[kind][index % catalog[kind].length];
    Object.assign(at(q, r), { kind, name, art, revealed: true });
  };
  placePlanet(0, 0, 'gas', Math.floor(random(state) * catalog.gas.length));

  const startingCards = Object.keys(starts) as StartCard[];
  const pairs = shuffled(state,startingCards.flatMap((first,index) =>
    startingCards.slice(index + 1).map(second => [first,second])));
  const corners = seats.map((_, index) => (Math.floor(index * 6 / seats.length) + 4) % 6);
  for (const [index, seat] of seats.entries()) {
    const corner = corners[index];
    const [q, r] = directions[corner];
    const homeQ = q * radius, homeR = r * radius;
    const tile = at(homeQ, homeR);
    Object.assign(tile, { kind: 'home', name: seat.name, art: 1, revealed: true, visited: true, owner: index, home: index, troops: 1 });
    const [inwardQ, inwardR] = directions[(corner + 3) % 6];
    placePlanet(homeQ + inwardQ, homeR + inwardR, 'habitat', index);
    // On the smaller board, that edge is too short if the next corner already has a homeworld.
    const nextCornerOccupied = corners.includes((corner + 1) % 6);
    const edgeDirection = (corner + (radius === 3 && nextCornerOccupied ? 4 : 2)) % 6;
    const [edgeQ, edgeR] = directions[edgeDirection];
    placePlanet(homeQ + 2 * edgeQ, homeR + 2 * edgeR, 'ore', index + 1);
    const startCards = pairs[index];
    const player: Player = {
      ...seat, home: tile.id, balance: { energy: 3, culture: 1, metal: 2, money: 0 },
      startCards, engineerUsed: false, hand: [], techCount: 0, harvested: [], copied: false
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
  placeWormholes(state);
  return state;
}

export function terraformRequirement(tile: Tile): number {
  return tile.kind === 'habitat' ? 1 : tile.kind === 'ore' || tile.kind === 'gas' ? 2 : 0;
}

export function isColony(tile: Tile): boolean {
  const required = terraformRequirement(tile);
  return required > 0 && tile.terraforming >= required;
}

export function isBlockaded(state: CampaignState, tile: Tile): boolean {
  return tile.owner !== null && tile.kind !== 'home' &&
    state.units.some(unit => unit.at === tile.id && unit.kind === 'ship' && unit.owner !== tile.owner);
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
      defense: Math.min(2, state.tiles[unit.at].troops)
    };
  }
  if (unit.kind !== 'ship') return undefined;
  const defendingFleet = state.units.filter(other => other.kind === 'ship' && other.at === action.to &&
    other.owner !== unit.owner).length;
  if (!defendingFleet) return undefined;
  const bastion = state.tiles[action.to];
  return {
    attack: attackPower(state) + nearbyFleet,
    defense: defendingFleet + Number(bastion.owner !== null && bastion.owner !== unit.owner && bastion.tech.includes('bastion'))
  };
}

function active(state: CampaignState) { return state.players[state.current]; }
export function findUnit(state: CampaignState, id: number) { return state.units.find(unit => unit.id === id); }
export function actionTile(state: CampaignState, action: Action): number | undefined {
  if (action.kind === 'fly') return action.to;
  if ('tile' in action) return action.tile;
  if ('unit' in action) return findUnit(state, action.unit)?.at;
  return undefined;
}

function hasHostileShips(state: CampaignState, tile: number) {
  return state.units.some(unit => unit.at === tile && unit.kind === 'ship' &&
    state.current !== unit.owner);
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

export function price(state: CampaignState, action: Action): { metal: number; money: number; energy?: number } | undefined {
  if (action.kind === 'terraform') return { energy: 1, metal: 1, money: 0 };
  if (action.kind === 'tech') {
    const card = cards[action.card];
    return card.kind === 'tech' ? { metal: card.metal, money: card.money } : undefined;
  }
  if (action.kind === 'outpost' && active(state).startCards.includes('engineers') && !active(state).engineerUsed) {
    return { ...prices.outpost, metal: 0 };
  }
  switch (action.kind) {
    case 'outpost': case 'rocket': case 'ship': case 'troop': return prices[action.kind];
    default: return undefined;
  }
}

function affordable(player: Player, cost: { metal: number; money: number; energy?: number }) {
  return player.balance.metal >= cost.metal && player.balance.money >= cost.money &&
    player.balance.energy >= (cost.energy ?? 0);
}

export function available(state: CampaignState): Action[] {
  if (state.winner !== null || state.offer) return [];
  const player = active(state);
  const ownUnits = state.units.filter(unit => unit.owner === state.current);
  const actions: Action[] = [{ kind: 'fuel' }];
  for (const resource of ['energy','metal','culture'] as const) {
    for (const quantity of [1,2]) {
      if (player.balance[resource] >= quantity) actions.push({ kind: 'sell', resource, quantity });
      if (player.balance.money >= 2 * quantity) actions.push({ kind: 'buy', resource, quantity });
    }
  }
  for (const unit of ownUnits) {
    const tile = state.tiles[unit.at];
    if (!unit.used && player.balance.energy >= flightEnergy) {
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
        if (unit.kind === 'rocket' && !unit.cargo && controlled(state, tile) && tile.troops) {
          actions.push({ kind: 'fly', unit: unit.id, to: to.id, carry: true });
        }
      }
    }
    if (unit.kind !== 'rocket' || hasHostileShips(state, tile.id)) continue;
    if (unit.cargo && controlled(state, tile)) actions.push({ kind: 'unload', unit: unit.id });
    if (player.balance.energy < landingEnergy || tile.kind === 'void') continue;
    if (tile.owner === null) actions.push({ kind: 'land', unit: unit.id });
    if (tile.kind !== 'home' && tile.owner !== null && unit.cargo && !controlled(state, tile)) {
      actions.push({ kind: 'invade', unit: unit.id });
      if (player.hand.includes('evacuate')) actions.push({ kind: 'invade', unit: unit.id, order: true });
    }
  }
  for (const tile of state.tiles) {
    const own = controlled(state, tile);
    const inOrbit = ownUnits.some(unit => unit.at === tile.id && unit.kind === 'rocket');
    const blocked = tile.kind !== 'home' && hasHostileShips(state, tile.id);
    if (!blocked && !player.harvested.includes(tile.id) && income(tile.kind) &&
        ((own && (tile.outpost || inOrbit)) || (tile.kind === 'gas' && inOrbit))) {
      actions.push({ kind: 'harvest', tile: tile.id });
    }
    if (!own || blocked) continue;
    if (tile.kind !== 'home' && !tile.outpost) actions.push({ kind: 'outpost', tile: tile.id });
    if (tile.outpost && !tile.terraformPending && tile.terraforming < terraformRequirement(tile)) {
      actions.push({ kind: 'terraform', tile: tile.id });
    }
    const home = tile.kind === 'home';
    const yard = tile.tech.includes('yard');
    if (home || yard) {
      if (ownUnits.filter(unit => unit.kind === 'rocket').length < 4) actions.push({ kind: 'rocket', tile: tile.id });
      if (tile.troops < 3) actions.push({ kind: 'troop', tile: tile.id });
    }
    if (home && ownUnits.filter(unit => unit.kind === 'ship').length < 3) actions.push({ kind: 'ship', tile: tile.id });
    if (player.techCount >= 2) continue;
    for (const card of new Set(player.hand)) {
      if (cards[card].kind !== 'tech' || tile.tech.includes(card)) continue;
      if (card === 'refinery' && tile.kind !== 'gas') continue;
      if (card === 'yard' && (home || !tile.outpost)) continue;
      actions.push({ kind: 'tech', tile: tile.id, card });
    }
  }
  return actions.filter(action => {
    const cost = price(state, action);
    return !cost || affordable(player, cost);
  });
}

export function canCopy(state: CampaignState, action: Action): boolean {
  const source = state.lastCopy;
  return !!source && !active(state).copied && active(state).balance.culture >= 2 &&
    source.actor !== state.current && action.kind === source.kind;
}

function sameAction(one: Action, other: Action) {
  const entries = Object.entries(one);
  const otherEntries = Object.entries(other);
  return entries.length === otherEntries.length && entries.every(([key, value]) =>
    otherEntries.some(([otherKey, otherValue]) => otherKey === key && otherValue === value));
}

export function beginAction(state: CampaignState, action: Action, bonus = false, pactWith?: number): boolean {
  if (!available(state).some(option => sameAction(option, action)) || (bonus && !canCopy(state, action))) return false;
  if (bonus) {
    active(state).copied = true;
    active(state).balance.culture -= 2;
  }
  if ((action.kind === 'buy' || action.kind === 'sell') && pactWith !== undefined) playPact(state, pactWith);
  if (action.kind === 'invade' && action.order) spendCard(state, 'evacuate');
  resolve(state, action, bonus);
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
  finish(state, offer.action, offer.bonus);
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
    state.players[tile.owner].techCount -= tile.tech.length;
    state.discard.push(...tile.tech);
    state.captures++;
    if (isColony(tile)) state.colonyCaptures++;
  }
  tile.tech = [];
  tile.owner = state.current;
  const title = state.imperator;
  if (title && colonies(state, title.player).length < coronationWorlds) {
    growLog(state, state.players[title.player].name + ' verliert den Imperator-Titel.');
    state.imperator = null;
    state.dethronements++;
  }
}

function resolve(state: CampaignState, action: Action, bonus: boolean) {
  const player = active(state);
  const tileId = actionTile(state, action);
  const tile = tileId === undefined ? undefined : state.tiles[tileId];
  let message = '';
  let reward: Reward | undefined;
  const battle = battleStrength(state, action);
  player.balance.energy -= movementCost(action);
  if (action.kind === 'fuel') {
    player.balance.energy += 2;
    message = 'tankt auf · +2 Energie';
  } else if (action.kind === 'buy' || action.kind === 'sell') {
    const quantity = action.quantity;
    player.balance[action.resource] += action.kind === 'buy' ? quantity : -quantity;
    player.balance.money += action.kind === 'buy' ? -quantity * 2 : quantity;
    message = (action.kind === 'buy' ? 'kauft ' : 'verkauft ') + quantity + ' ' + resourceNames[action.resource];
  } else if (action.kind === 'fly') {
    const unit = findUnit(state, action.unit)!;
    const origin = state.tiles[unit.at];
    const target = state.tiles[action.to];
    unit.used = true;
    const enemies = state.units.filter(other => other.at === target.id && other.kind === 'ship' &&
      state.current !== other.owner);
    if (battle && battle.attack <= battle.defense) {
      message = 'scheitert im Orbit bei ' + target.name;
    } else {
      for (const enemy of enemies) {
        const retreat = state.tiles.find(field => field.owner === enemy.owner && field.id !== target.id);
        if (retreat) { enemy.at = retreat.id; enemy.used = true; }
        else state.units.splice(state.units.indexOf(enemy), 1);
      }
      if (action.carry) {
        origin.troops--;
        unit.cargo = true;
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
        message = (enemies.length ? 'sichert den Orbit von ' : 'erreicht ') + target.name;
      }
      if (target.kind === 'gas') message += harvest(state, target, 3);
    }
  } else if (action.kind === 'land' || action.kind === 'invade' || action.kind === 'unload') {
    const unit = findUnit(state, action.unit)!;
    const destination = state.tiles[unit.at];
    if (action.kind === 'unload') {
      unit.cargo = false;
      destination.troops++;
      message = 'verstärkt ' + destination.name;
    } else {
      if (battle && battle.attack <= battle.defense) {
        unit.cargo = false;
        message = 'scheitert bei der Landung auf ' + destination.name;
      } else {
        const hostile = action.kind === 'invade';
        changeOwner(state, destination);
        destination.troops = Number(unit.cargo);
        unit.cargo = false;
        const verb = hostile ? 'erobert ' : destination.kind === 'gas' ? 'errichtet eine Gasstation bei ' : 'besiedelt ';
        message = verb + destination.name;
        message += harvest(state, destination, 2);
        if (hostile && !player.conquestRewarded) {
          player.conquestRewarded = true;
          reward = 'conquest';
        }
      }
    }
  } else if (action.kind === 'harvest' && tile) {
    message = 'fördert auf ' + tile.name + harvest(state, tile, tile.kind === 'gas' ? 3 : 2);
  } else if (tile) {
    const cost = price(state, action)!;
    player.balance.metal -= cost.metal;
    player.balance.money -= cost.money;
    player.balance.energy -= cost.energy ?? 0;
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
      player.techCount++;
      message = 'baut „' + cards[action.card].name + '“ auf ' + tile.name;
    } else if (action.kind === 'troop') {
      tile.troops++;
      message = 'stellt eine Bodeneinheit auf ' + tile.name + ' auf';
    } else if (action.kind === 'rocket' || action.kind === 'ship') {
      addUnit(state, state.current, tile.id, action.kind, true);
      message = 'baut ' + (action.kind === 'ship' ? 'ein Kampfschiff' : 'eine Rakete') + ' auf ' + tile.name;
    }
  }
  growLog(state, player.name + ' ' + message + (bonus ? ' (Kopie)' : ''));
  const selection = reward ? drawOffer(state) : [];
  if (reward && selection.length) state.offer = { cards: selection, action, bonus, reward };
  else finish(state, action, bonus);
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
  }
}

function startRound(state: CampaignState) {
  state.round++;
  state.turn = 0;
  for (const unit of state.units) unit.used = false;
  for (const [index, player] of state.players.entries()) {
    delete player.passed;
    player.copied = false;
    player.harvested = [];
    player.balance.energy += state.imperator?.player === index ? 3 : 2;
    player.balance.metal++;
  }
  growLog(state, 'Runde ' + state.round + ' beginnt.');
}

export function restoreCampaign(state: CampaignState & { pending?: { bonus: boolean } }) {
  if (state.pending?.bonus) {
    active(state).copied = false;
    active(state).balance.culture += 2;
  }
  delete state.pending;
  if (state.offer) state.offer.reward ??= 'discovery';
  placeWormholes(state);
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
        if (tile.owner !== null) state.players[tile.owner].techCount -= tile.tech.length;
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
    state.lastCopy = undefined;
    startRound(state);
    state.current = (state.round - 1) % state.players.length;
  }
  return state;
}

function finish(state: CampaignState, action: Action, bonus: boolean) {
  if (bonus) return;
  state.turnsPlayed++;
  state.lastCopy = copyKinds.some(kind => kind === action.kind)
    ? { kind: action.kind as typeof copyKinds[number], actor: state.current }
    : undefined;
  advanceTurn(state);
}

export function finishPlayerRound(state: CampaignState): boolean {
  if (state.winner !== null || state.offer || active(state).passed) return false;
  active(state).passed = true;
  state.lastCopy = undefined;
  growLog(state, active(state).name + ' ist für diese Runde fertig.');
  advanceTurn(state);
  return true;
}

function advanceTurn(state: CampaignState) {
  do {
    state.turn++;
    if (state.turn === state.players.length * 3) {
      collectPlanetIncome(state);
      completeTerraforming(state);
      decideEmpire(state);
      if (state.winner !== null) return;
      startRound(state);
    }
    state.current = (state.round - 1 + state.turn) % state.players.length;
  } while (active(state).passed || !isPresent(state, state.current));
}

export function describeAction(state: CampaignState, action: Action): string {
  const position = actionTile(state, action);
  const tile = position === undefined ? undefined : state.tiles[position];
  const unit = 'unit' in action ? findUnit(state, action.unit) : undefined;
  switch (action.kind) {
    case 'fuel': return 'Auftanken · +2 Energie';
    case 'fly': {
      const vessel = unit?.kind === 'ship' ? 'Kampfschiff' : 'Rakete';
      if (action.viaWormhole) return 'Wurmloch durchqueren · ' + vessel;
      if (unit?.at === action.to) return 'Orbit angreifen';
      const origin = state.tiles[unit!.at];
      return vessel + ' aus ' + (origin.wormholeTo !== undefined ? 'Wurmloch' : origin.name) +
        (action.carry ? ' mit Bodentrupp' : '');
    }
    case 'land': return tile?.kind === 'gas' ? 'Gasstation errichten' : 'Landen und besiedeln';
    case 'invade': return action.order ? 'Bodenangriff mit Landungsbefehl' :
      tile?.kind === 'gas' ? 'Gasstation einnehmen' : 'Bodenangriff starten';
    case 'unload': return 'Bodeneinheit absetzen';
    case 'harvest': return 'Fördern · ' + resourceNames[income(tile!.kind)!];
    case 'outpost': return 'Außenposten bauen';
    case 'terraform': return 'Terraforming · Stufe ' + (tile!.terraforming + 1) + ' / ' + terraformRequirement(tile!);
    case 'rocket': return 'Rakete bauen';
    case 'ship': return 'Kampfschiff bauen';
    case 'troop': return 'Bodeneinheit aufstellen';
    case 'sell': return action.quantity + ' ' + resourceNames[action.resource] + ' verkaufen';
    case 'buy': return action.quantity + ' ' + resourceNames[action.resource] + ' kaufen';
    case 'tech': return cards[action.card].name + ' bauen';
  }
}
